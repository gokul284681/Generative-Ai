"""Commercial Insurance Submission Lifecycle routes."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import Document, ExceptionItem, Submission, UnderwritingDecision, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus

router = APIRouter(prefix="/submissions", tags=["Submissions"])


class SubmissionCreate(BaseModel):
    insured_name: str
    insured_industry: str
    insured_fein: str = ""
    insured_address: str = ""
    broker_name: str
    broker_agency: str
    broker_email: str = ""
    line_of_business: str
    effective_date: str
    expiration_date: str
    tiv_amount: float = 0.0
    requested_limit: float = 0.0
    premium_estimate: float = 0.0


class SubmissionStageUpdate(BaseModel):
    status: str
    stage: str
    assigned_owner: str | None = None


def _serialize_sub(s: Submission, db: Session) -> dict:
    doc_count = db.query(Document).filter(Document.submission_id == s.id).count()
    open_excs = db.query(ExceptionItem).filter(ExceptionItem.submission_id == s.id, ExceptionItem.status == "open").count()
    decisions = db.query(UnderwritingDecision).filter(UnderwritingDecision.submission_id == s.id).order_by(UnderwritingDecision.created_at.desc()).all()
    return {
        "id": s.id,
        "submission_number": s.submission_number,
        "insured_name": s.insured_name,
        "insured_industry": s.insured_industry,
        "insured_fein": s.insured_fein,
        "insured_address": s.insured_address,
        "broker_name": s.broker_name,
        "broker_agency": s.broker_agency,
        "broker_email": s.broker_email,
        "line_of_business": s.line_of_business,
        "effective_date": s.effective_date,
        "expiration_date": s.expiration_date,
        "tiv_amount": s.tiv_amount,
        "requested_limit": s.requested_limit,
        "premium_estimate": s.premium_estimate,
        "status": s.status,
        "stage": s.stage,
        "assigned_owner": s.assigned_owner,
        "sla_due_at": s.sla_due_at,
        "sla_status": s.sla_status,
        "risk_score": s.risk_score,
        "ai_summary": s.ai_summary,
        "document_count": doc_count,
        "open_exceptions": open_excs,
        "decisions": [
            {
                "id": d.id,
                "decision": d.decision,
                "rationale": d.rationale,
                "conditions": d.conditions,
                "decided_by_name": d.decided_by_name,
                "created_at": d.created_at.isoformat(),
            }
            for d in decisions
        ],
        "created_at": s.created_at.isoformat() if s.created_at else "",
    }


@router.get("")
def list_submissions(status_filter: str | None = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Submission)
    if status_filter and status_filter != "all":
        q = q.filter(Submission.status == status_filter)
    rows = q.order_by(Submission.created_at.desc()).all()
    return [_serialize_sub(s, db) for s in rows]


@router.post("", status_code=201)
def create_submission(body: SubmissionCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sub_id = f"sub_{uuid.uuid4().hex[:8]}"
    count = db.query(Submission).count() + 1042
    sub = Submission(
        id=sub_id,
        submission_number=f"SUB-2026-{count}",
        insured_name=body.insured_name,
        insured_industry=body.insured_industry,
        insured_fein=body.insured_fein,
        insured_address=body.insured_address,
        broker_name=body.broker_name,
        broker_agency=body.broker_agency,
        broker_email=body.broker_email,
        line_of_business=body.line_of_business,
        effective_date=body.effective_date,
        expiration_date=body.expiration_date,
        tiv_amount=body.tiv_amount,
        requested_limit=body.requested_limit,
        premium_estimate=body.premium_estimate,
        status="intake",
        stage="Document Intake & Triage",
        assigned_owner=user.full_name,
        sla_due_at=(datetime.now(timezone.utc) + timedelta(hours=48)).isoformat(),
        sla_status="on_track",
        risk_score=45.0,
        ai_summary=f"New {body.line_of_business} submission registered for {body.insured_name}. Ready for document intake.",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    record_audit(db, user.id, user.full_name, "submission_created", "submission", sub.id, {"submission_number": sub.submission_number})
    event_bus.publish_sync(
        "submission_milestone_reached",
        "Sinbad",
        "celebration",
        f"Sinbad charted new submission {sub.submission_number} for {sub.insured_name}.",
        {"submission_id": sub.id},
    )
    return _serialize_sub(sub, db)


@router.get("/{submission_id}")
def get_submission(submission_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    return _serialize_sub(sub, db)


@router.patch("/{submission_id}/stage")
def update_stage(submission_id: str, body: SubmissionStageUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    sub.status = body.status
    sub.stage = body.stage
    if body.assigned_owner:
        sub.assigned_owner = body.assigned_owner
    db.commit()
    record_audit(db, user.id, user.full_name, "submission_stage_updated", "submission", sub.id, {"status": body.status, "stage": body.stage})
    event_bus.publish_sync(
        "submission_milestone_reached",
        "Sinbad",
        "success",
        f"Submission {sub.submission_number} advanced to {body.stage}.",
        {"submission_id": sub.id},
    )
    return _serialize_sub(sub, db)
