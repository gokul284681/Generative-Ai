from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.core.database import get_db
from app.core.security import get_current_user, require_roles, safe_storage_path
from app.document_intelligence.processor import process_document_pipeline
from app.models.domain import (
    Document,
    DuplicateCandidate,
    ExceptionRecord,
    ExtractedField,
    HumanReview,
    QCReview,
    Submission,
    User,
    ValidationResult,
)
from app.services.event_bus import event_bus

router = APIRouter(tags=["Governance, QC, Underwriting & Review"])


class DuplicateResolveRequest(BaseModel):
    resolution_status: str  # confirmed_duplicate, false_positive


class QCUpdateRequest(BaseModel):
    outcome: str  # passed, failed, remediated
    notes: str = ""
    discrepancy_count: int = 0


class HumanReviewDecisionRequest(BaseModel):
    status: str  # approved, rejected, info_requested
    reason: str
    comments: str = ""


class ExceptionActionRequest(BaseModel):
    action: str  # assign, comment, escalate, resolve, retry_stage
    assigned_user_id: Optional[str] = None
    comment: Optional[str] = None
    resolution_notes: Optional[str] = None


class UnderwritingDecisionRequest(BaseModel):
    decision: str  # approve, refer, decline, bind
    notes: str = ""
    actor_type: str = "human"


@router.get("/duplicates")
def list_duplicates(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(DuplicateCandidate).filter(DuplicateCandidate.tenant_id == current_user.tenant_id).all()
    docs = {d.id: d for d in db.query(Document).filter(Document.tenant_id == current_user.tenant_id).all()}
    return {
        "items": [
            {
                "id": r.id,
                "source_document_id": r.source_document_id,
                "source_filename": docs[r.source_document_id].original_filename if r.source_document_id in docs else r.source_document_id,
                "target_document_id": r.target_document_id,
                "target_filename": docs[r.target_document_id].original_filename if r.target_document_id in docs else r.target_document_id,
                "match_type": r.match_type,
                "similarity_score": r.similarity_score,
                "explanation": r.explanation,
                "resolution_status": r.resolution_status,
            }
            for r in rows
        ]
    }


@router.post("/duplicates/{dup_id}/resolve")
def resolve_duplicate(
    dup_id: str,
    payload: DuplicateResolveRequest,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter")),
    db: Session = Depends(get_db),
):
    if payload.resolution_status not in {"confirmed_duplicate", "false_positive"}:
        raise HTTPException(status_code=400, detail="Invalid resolution status")
    row = db.query(DuplicateCandidate).filter(DuplicateCandidate.id == dup_id, DuplicateCandidate.tenant_id == current_user.tenant_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Duplicate candidate not found")
    prev = row.resolution_status
    row.resolution_status = payload.resolution_status
    row.resolved_by_user_id = current_user.id
    row.resolved_at = datetime.now(timezone.utc)
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="duplicate.resolved",
        resource_type="duplicate_candidate",
        resource_id=row.id,
        action="resolve_duplicate",
        before={"status": prev},
        after={"status": row.resolution_status},
    )
    db.commit()
    return {"id": row.id, "resolution_status": row.resolution_status}


@router.get("/qc/reviews")
def list_qc_reviews(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(QCReview).filter(QCReview.tenant_id == current_user.tenant_id).order_by(QCReview.created_at.desc()).all()
    docs = {d.id: d.original_filename for d in db.query(Document).filter(Document.tenant_id == current_user.tenant_id).all()}
    return {
        "items": [
            {
                "id": r.id,
                "document_id": r.document_id,
                "document_name": docs.get(r.document_id, r.document_id),
                "submission_id": r.submission_id,
                "sampling_reason": r.sampling_reason,
                "discrepancy_count": r.discrepancy_count,
                "outcome": r.outcome,
                "notes": r.notes,
                "checklist": r.checklist_json or [],
            }
            for r in rows
        ]
    }


@router.post("/qc/reviews/{qc_id}/complete")
def complete_qc_review(
    qc_id: str,
    payload: QCUpdateRequest,
    current_user: User = Depends(require_roles("admin", "qc_analyst")),
    db: Session = Depends(get_db),
):
    qc = db.query(QCReview).filter(QCReview.id == qc_id, QCReview.tenant_id == current_user.tenant_id).first()
    if not qc:
        raise HTTPException(status_code=404, detail="QC review not found")
    prev = qc.outcome
    qc.outcome = payload.outcome
    qc.notes = payload.notes
    qc.discrepancy_count = payload.discrepancy_count
    qc.completed_at = datetime.now(timezone.utc)
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="qc.completed",
        resource_type="qc_review",
        resource_id=qc.id,
        action="complete_qc",
        before={"outcome": prev},
        after={"outcome": qc.outcome, "notes": qc.notes},
    )
    db.commit()
    return {"id": qc.id, "outcome": qc.outcome}


@router.get("/reviews")
def list_human_reviews(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(HumanReview).filter(HumanReview.tenant_id == current_user.tenant_id).order_by(HumanReview.created_at.desc()).all()
    docs = {d.id: d.original_filename for d in db.query(Document).filter(Document.tenant_id == current_user.tenant_id).all()}
    return {
        "items": [
            {
                "id": r.id,
                "document_id": r.document_id,
                "document_name": docs.get(r.document_id, r.document_id),
                "submission_id": r.submission_id,
                "status": r.status,
                "decision_reason": r.decision_reason,
                "comments": r.comments,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.post("/reviews/{review_id}/decide")
def decide_human_review(
    review_id: str,
    payload: HumanReviewDecisionRequest,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter")),
    db: Session = Depends(get_db),
):
    hr = db.query(HumanReview).filter(HumanReview.id == review_id, HumanReview.tenant_id == current_user.tenant_id).first()
    if not hr:
        raise HTTPException(status_code=404, detail="Human review item not found")
    prev = hr.status
    hr.status = payload.status
    hr.decision_reason = payload.reason
    hr.comments = payload.comments
    hr.reviewer_user_id = current_user.id
    hr.completed_at = datetime.now(timezone.utc)

    doc = db.query(Document).filter(Document.id == hr.document_id).first()
    if doc:
        doc.review_status = payload.status

    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="human_review.decided",
        resource_type="human_review",
        resource_id=hr.id,
        action=f"review_{payload.status}",
        before={"status": prev},
        after={"status": hr.status, "reason": payload.reason},
    )
    event_bus.publish("HUMAN_REVIEW_COMPLETED", current_user.tenant_id, {"review_id": hr.id, "status": hr.status})
    db.commit()
    return {"id": hr.id, "status": hr.status}


@router.get("/exceptions")
def list_exceptions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ExceptionRecord).filter(ExceptionRecord.tenant_id == current_user.tenant_id).order_by(ExceptionRecord.created_at.desc()).all()
    return {
        "items": [
            {
                "id": e.id,
                "submission_id": e.submission_id,
                "document_id": e.document_id,
                "category": e.category,
                "severity": e.severity,
                "title": e.title,
                "root_cause": e.root_cause,
                "status": e.status,
                "assigned_user_id": e.assigned_user_id,
                "sla_due_at": e.sla_due_at.isoformat() if e.sla_due_at else None,
                "resolution_notes": e.resolution_notes,
                "comments": e.comments_json or [],
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in rows
        ]
    }


@router.post("/exceptions/{exc_id}/action")
def act_on_exception(
    exc_id: str,
    payload: ExceptionActionRequest,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter")),
    db: Session = Depends(get_db),
):
    exc = db.query(ExceptionRecord).filter(ExceptionRecord.id == exc_id, ExceptionRecord.tenant_id == current_user.tenant_id).first()
    if not exc:
        raise HTTPException(status_code=404, detail="Exception not found")
    prev_status = exc.status

    if payload.action == "assign" and payload.assigned_user_id:
        exc.assigned_user_id = payload.assigned_user_id
        exc.status = "investigating"
    elif payload.action == "comment" and payload.comment:
        comments = list(exc.comments_json or [])
        comments.append({"author": current_user.email, "body": payload.comment, "at": datetime.now(timezone.utc).isoformat()})
        exc.comments_json = comments
    elif payload.action == "escalate":
        exc.status = "escalated"
        exc.severity = "critical"
    elif payload.action == "resolve":
        exc.status = "resolved"
        exc.resolution_notes = payload.resolution_notes or "Resolved by authorized reviewer."
        exc.resolved_at = datetime.now(timezone.utc)
    elif payload.action == "retry_stage":
        if exc.document_id:
            doc = db.query(Document).filter(Document.id == exc.document_id).first()
            if doc:
                fpath = safe_storage_path(doc.storage_path)
                if fpath.exists():
                    process_document_pipeline(db, doc, fpath, actor_user_id=current_user.id, actor_email=current_user.email)
        exc.status = "resolved"
        exc.resolution_notes = payload.resolution_notes or "Reprocessed affected document stage."
        exc.resolved_at = datetime.now(timezone.utc)
    else:
        raise HTTPException(status_code=400, detail="Unsupported exception action")

    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="exception.updated",
        resource_type="exception",
        resource_id=exc.id,
        action=payload.action,
        before={"status": prev_status},
        after={"status": exc.status, "notes": exc.resolution_notes},
    )
    db.commit()
    return {"id": exc.id, "status": exc.status}


@router.get("/underwriting/submissions/{submission_id}")
def get_underwriting_packet(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    docs = db.query(Document).filter(Document.submission_id == sub.id).all()
    fields = db.query(ExtractedField).filter(ExtractedField.submission_id == sub.id).all()
    validations = db.query(ValidationResult).filter(ValidationResult.submission_id == sub.id).all()
    open_exceptions = (
        db.query(ExceptionRecord)
        .filter(ExceptionRecord.submission_id == sub.id, ExceptionRecord.status != "resolved")
        .all()
    )

    failed_vals = [v for v in validations if v.status == "failed"]
    blocking_exceptions = [e for e in open_exceptions if e.severity in {"high", "critical"}]
    ai_observations = [
        f"Submission {sub.submission_number} for {sub.insured_name} covers {sub.line_of_business} with completeness {sub.completeness_score or 0}%.",
        f"{len(failed_vals)} validation alert(s) and {len(open_exceptions)} open exception(s) detected.",
    ]
    if blocking_exceptions:
        ai_observations.append(
            f"Binding Guardrail Active: {len(blocking_exceptions)} high/critical exception(s) must be resolved before human bind authorization."
        )

    return {
        "submission": {
            "id": sub.id,
            "submission_number": sub.submission_number,
            "insured_name": sub.insured_name,
            "line_of_business": sub.line_of_business,
            "effective_date": sub.effective_date,
            "expiration_date": sub.expiration_date,
            "total_insured_value": sub.total_insured_value,
            "completeness_score": sub.completeness_score,
            "underwriting_decision": sub.underwriting_decision,
            "decision_notes": sub.decision_notes,
        },
        "can_bind": len(blocking_exceptions) == 0,
        "blocking_exceptions": [{"id": e.id, "title": e.title, "severity": e.severity, "status": e.status} for e in blocking_exceptions],
        "ai_observations": ai_observations,
        "ai_governance_notice": "AI observations are advisory only. Underwriting approval, declination, and binding remain strictly under human authority.",
        "extracted_summary": [{"field": f.field_label, "value": f.field_value, "confidence": f.confidence, "page": f.source_page} for f in fields[:18]],
        "document_count": len(docs),
    }


@router.post("/underwriting/submissions/{submission_id}/decision")
def record_underwriting_decision(
    submission_id: str,
    payload: UnderwritingDecisionRequest,
    current_user: User = Depends(require_roles("admin", "underwriter")),
    db: Session = Depends(get_db),
):
    if payload.actor_type.lower() != "human":
        raise HTTPException(
            status_code=403,
            detail="Governance Violation: AI agents cannot autonomously approve, decline, or bind coverage.",
        )
    if payload.decision not in {"approve", "refer", "decline", "bind"}:
        raise HTTPException(status_code=400, detail="Decision must be one of: approve, refer, decline, bind.")

    sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    if payload.decision == "bind":
        blocking = (
            db.query(ExceptionRecord)
            .filter(
                ExceptionRecord.submission_id == sub.id,
                ExceptionRecord.tenant_id == current_user.tenant_id,
                ExceptionRecord.status != "resolved",
                ExceptionRecord.severity.in_(["high", "critical"]),
            )
            .count()
        )
        if blocking > 0:
            raise HTTPException(
                status_code=409,
                detail=f"Cannot bind coverage while {blocking} high/critical exception(s) remain unresolved in Lanka.",
            )

    prev = sub.underwriting_decision
    sub.underwriting_decision = f"human_{payload.decision}"
    sub.decision_by_user_id = current_user.id
    sub.decision_notes = payload.notes
    sub.decision_at = datetime.now(timezone.utc)
    if payload.decision == "bind":
        sub.status = "bound"
    elif payload.decision == "decline":
        sub.status = "declined"

    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="underwriting.decision",
        resource_type="submission",
        resource_id=sub.id,
        action=f"underwriting_{payload.decision}",
        before={"decision": prev},
        after={"decision": sub.underwriting_decision, "notes": payload.notes},
    )
    event_bus.publish("UNDERWRITING_DECISION_RECORDED", current_user.tenant_id, {"submission_id": sub.id, "decision": sub.underwriting_decision})
    db.commit()
    return {"submission_id": sub.id, "underwriting_decision": sub.underwriting_decision, "status": sub.status}
