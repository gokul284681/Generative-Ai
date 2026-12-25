"""Underwriting Intelligence & Human-Only Approval Governance routes."""

from __future__ import annotations

import uuid
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import Document, ExceptionItem, ExtractedField, Submission, UnderwritingDecision, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user, require_roles
from ..services.event_bus import event_bus

router = APIRouter(prefix="/underwriting", tags=["Underwriting & Approvals"])


class DecisionRequest(BaseModel):
    submission_id: str
    decision: str  # approved_to_quote, referred, declined, bound
    rationale: str
    conditions: str = ""


@router.get("/workspace/{submission_id}")
def get_underwriting_brief(submission_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")
    docs = db.query(Document).filter(Document.submission_id == submission_id).all()
    fields = db.query(ExtractedField).filter(ExtractedField.submission_id == submission_id).all()
    excs = db.query(ExceptionItem).filter(ExceptionItem.submission_id == submission_id).all()
    decisions = db.query(UnderwritingDecision).filter(UnderwritingDecision.submission_id == submission_id).order_by(UnderwritingDecision.created_at.desc()).all()

    open_excs = [e for e in excs if e.status != "resolved"]
    event_bus.publish_sync(
        "risk_analysis_started",
        "Iron Man (Tony Stark)",
        "thinking",
        f"Iron Man assembled advisory underwriting dossier for {sub.submission_number}.",
        {"submission_id": sub.id},
    )

    risk_observations = [
        {
            "dimension": "Total Insured Value & Concentration",
            "character": "Hulk",
            "signal": "warning" if any(f.validation_status == "discrepancy" for f in fields) else "positive",
            "detail": f"Declared TIV ${sub.tiv_amount:,.0f} | Requested Limit ${sub.requested_limit:,.0f}.",
        },
        {
            "dimension": "Evidence & Document Completeness",
            "character": "Spider-Man",
            "signal": "warning" if len(docs) < 2 else "positive",
            "detail": f"{len(docs)} documents indexed; {len(open_excs)} open QC exception(s).",
        },
        {
            "dimension": "Strategic Hazard & Loss Profile",
            "character": "Black Panther",
            "signal": "warning" if sub.risk_score >= 65 else "positive",
            "detail": f"Composite advisory risk score {sub.risk_score}/100 for {sub.insured_industry}.",
        },
    ]

    return {
        "submission": {
            "id": sub.id,
            "submission_number": sub.submission_number,
            "insured_name": sub.insured_name,
            "insured_industry": sub.insured_industry,
            "line_of_business": sub.line_of_business,
            "tiv_amount": sub.tiv_amount,
            "requested_limit": sub.requested_limit,
            "premium_estimate": sub.premium_estimate,
            "risk_score": sub.risk_score,
            "status": sub.status,
            "stage": sub.stage,
            "ai_summary": sub.ai_summary,
        },
        "advisory_only_notice": "AI insights are strictly advisory. Only an authorized human underwriter may approve, refer, decline, or bind.",
        "risk_observations": risk_observations,
        "open_exceptions_count": len(open_excs),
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
    }


@router.post("/decide", status_code=201)
def record_human_decision(
    body: DecisionRequest,
    user: User = Depends(require_roles("underwriter", "admin")),
    db: Session = Depends(get_db),
):
    allowed = {"approved_to_quote", "referred", "declined", "bound"}
    if body.decision not in allowed:
        raise HTTPException(status_code=400, detail=f"Decision must be one of {sorted(allowed)}")

    sub = db.query(Submission).filter(Submission.id == body.submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    if body.decision in ("approved_to_quote", "bound"):
        open_critical = db.query(ExceptionItem).filter(
            ExceptionItem.submission_id == sub.id,
            ExceptionItem.status == "open",
            ExceptionItem.severity.in_(["high", "critical"]),
        ).count()
        if open_critical > 0:
            raise HTTPException(
                status_code=409,
                detail=f"Cannot {body.decision} while {open_critical} high/critical QC exception(s) remain unresolved.",
            )

    decision = UnderwritingDecision(
        id=f"dec_{uuid.uuid4().hex[:12]}",
        submission_id=sub.id,
        decision=body.decision,
        rationale=body.rationale,
        conditions=body.conditions,
        decided_by_user_id=user.id,
        decided_by_name=user.full_name,
        ai_advisory_only=True,
    )
    sub.status = body.decision
    sub.stage = f"Human Decision: {body.decision.replace('_', ' ').title()}"
    db.add(decision)
    db.commit()

    record_audit(
        db, user.id, user.full_name, f"underwriting_decision_{body.decision}", "submission", sub.id,
        {"rationale": body.rationale, "conditions": body.conditions, "human_authorized": True},
    )
    event_bus.publish_sync(
        "submission_milestone_reached",
        "Captain America (Steve Rogers)",
        "success",
        f"{user.full_name} recorded human decision '{body.decision}' on {sub.submission_number}.",
        {"submission_id": sub.id},
    )
    return {
        "id": decision.id,
        "submission_id": sub.id,
        "decision": decision.decision,
        "decided_by_name": decision.decided_by_name,
        "ai_advisory_only": True,
    }
