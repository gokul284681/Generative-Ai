from __future__ import annotations

import uuid
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.document_intelligence.processor import (
    run_completeness_gates,
    run_submission_validation,
)
from app.models.domain import (
    CompletenessResult,
    Document,
    ExtractedField,
    Submission,
    User,
    ValidationResult,
    Workspace,
)

router = APIRouter(prefix="/submissions", tags=["Submissions"])


class SubmissionCreateRequest(BaseModel):
    insured_name: str
    line_of_business: str = "Commercial Property"
    effective_date: str = "2026-09-01"
    expiration_date: str = "2027-09-01"
    total_insured_value: float = 5000000.0
    workspace_id: str = ""


def _sub_dict(s: Submission) -> dict:
    return {
        "id": s.id,
        "submission_number": s.submission_number,
        "insured_name": s.insured_name,
        "line_of_business": s.line_of_business,
        "effective_date": s.effective_date,
        "expiration_date": s.expiration_date,
        "total_insured_value": s.total_insured_value,
        "status": s.status,
        "underwriting_decision": s.underwriting_decision,
        "decision_notes": s.decision_notes,
        "completeness_score": s.completeness_score,
        "is_demo": s.is_demo,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


@router.get("")
def list_submissions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    subs = (
        db.query(Submission)
        .filter(Submission.tenant_id == current_user.tenant_id)
        .order_by(Submission.created_at.desc())
        .all()
    )
    return {"items": [_sub_dict(s) for s in subs]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreateRequest,
    current_user: User = Depends(require_roles("admin", "broker_ops", "underwriter")),
    db: Session = Depends(get_db),
):
    ws = None
    if payload.workspace_id:
        ws = db.query(Workspace).filter(Workspace.id == payload.workspace_id, Workspace.tenant_id == current_user.tenant_id).first()
    if not ws:
        ws = db.query(Workspace).filter(Workspace.tenant_id == current_user.tenant_id).first()
    if not ws:
        raise HTTPException(status_code=400, detail="No workspace found for tenant")

    sub = Submission(
        tenant_id=current_user.tenant_id,
        workspace_id=ws.id,
        submission_number=f"SUB-2026-{uuid.uuid4().hex[:5].upper()}",
        insured_name=payload.insured_name,
        line_of_business=payload.line_of_business,
        effective_date=payload.effective_date,
        expiration_date=payload.expiration_date,
        total_insured_value=payload.total_insured_value,
        status="intake",
        is_demo=ws.is_demo,
    )
    db.add(sub)
    db.flush()
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="submission.created",
        resource_type="submission",
        resource_id=sub.id,
        action="create_submission",
        after={"submission_number": sub.submission_number, "insured_name": sub.insured_name},
    )
    db.commit()
    return {"submission": _sub_dict(sub)}


@router.get("/{submission_id}/compare")
def compare_submission_documents(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    docs = db.query(Document).filter(Document.submission_id == sub.id, Document.tenant_id == current_user.tenant_id).all()
    fields = db.query(ExtractedField).filter(ExtractedField.submission_id == sub.id, ExtractedField.tenant_id == current_user.tenant_id).all()

    doc_map = {d.id: d.original_filename for d in docs}
    grouped: Dict[str, List[dict]] = {}
    for f in fields:
        grouped.setdefault(f.field_key, []).append({
            "document_id": f.document_id,
            "document_name": doc_map.get(f.document_id, f.document_id),
            "field_label": f.field_label,
            "value": f.field_value,
            "normalized_value": f.normalized_value,
            "source_page": f.source_page,
            "evidence_text": f.evidence_text,
        })

    rows = []
    for key, occurrences in grouped.items():
        distinct = {o["normalized_value"].lower() for o in occurrences if o["normalized_value"]}
        status_flag = "match" if len(distinct) <= 1 and len(occurrences) > 0 else "conflict"
        if len(occurrences) < len(docs) and len(docs) > 1:
            status_flag = "conflict" if len(distinct) > 1 else "partial_missing"
        rows.append({
            "field_key": key,
            "field_label": occurrences[0]["field_label"],
            "comparison_status": status_flag,
            "occurrences": occurrences,
        })

    return {
        "submission": _sub_dict(sub),
        "documents": [{"id": d.id, "filename": d.original_filename, "category": d.category_code} for d in docs],
        "comparisons": rows,
    }


@router.post("/{submission_id}/validate")
def validate_submission(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    rows = run_submission_validation(db, current_user.tenant_id, sub.id)
    db.commit()
    return {
        "submission_id": sub.id,
        "results": [
            {
                "id": r.id,
                "rule_code": r.rule_code,
                "rule_name": r.rule_name,
                "field_key": r.field_key,
                "status": r.status,
                "severity": r.severity,
                "message": r.message,
                "evidence_ref": r.evidence_ref,
                "document_id": r.document_id,
            }
            for r in rows
        ],
    }


@router.get("/{submission_id}/validate")
def get_submission_validations(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ValidationResult)
        .filter(ValidationResult.submission_id == submission_id, ValidationResult.tenant_id == current_user.tenant_id)
        .all()
    )
    if not rows:
        sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
        if sub:
            rows = run_submission_validation(db, current_user.tenant_id, sub.id)
            db.commit()
    return {
        "results": [
            {
                "id": r.id,
                "rule_code": r.rule_code,
                "rule_name": r.rule_name,
                "field_key": r.field_key,
                "status": r.status,
                "severity": r.severity,
                "message": r.message,
                "evidence_ref": r.evidence_ref,
                "document_id": r.document_id,
            }
            for r in rows
        ]
    }


@router.post("/{submission_id}/completeness")
@router.get("/{submission_id}/completeness")
def check_submission_completeness(
    submission_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == current_user.tenant_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    gates = run_completeness_gates(db, current_user.tenant_id, sub.id)
    db.commit()
    return {
        "submission_id": sub.id,
        "completeness_score": sub.completeness_score,
        "gates": [
            {
                "id": g.id,
                "gate_number": g.gate_number,
                "gate_code": g.gate_code,
                "gate_name": g.gate_name,
                "is_satisfied": g.is_satisfied,
                "missing_items": g.missing_items_json or [],
                "details": g.details,
            }
            for g in gates
        ],
    }
