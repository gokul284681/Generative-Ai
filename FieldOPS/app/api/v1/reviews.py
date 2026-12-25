import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.models.review import ReviewTask, ReviewDecision
from app.models.agent import AgentRun, AgentStep
from app.models.audit import AuditEvent
from app.schemas.review import ReviewTaskResponse, ReviewDecisionRequest, ReviewDecisionResponse
from app.services.integrations.mock_erp import mock_erp_service

router = APIRouter(prefix="/reviews", tags=["Human Approval Gates"])

@router.get("/pending", response_model=List[ReviewTaskResponse])
def list_pending_reviews(problem_id: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Lists all pending review tasks requiring human operator/reviewer decision.
    """
    query = db.query(ReviewTask).filter(ReviewTask.status == "PENDING")
    if problem_id:
        query = query.filter(ReviewTask.problem_id == problem_id)
    return query.order_by(ReviewTask.created_at.desc()).all()

@router.get("/all", response_model=List[ReviewTaskResponse])
def list_all_reviews(db: Session = Depends(get_db)):
    return db.query(ReviewTask).order_by(ReviewTask.created_at.desc()).all()

@router.post("/{task_id}/decision", response_model=ReviewDecisionResponse)
def submit_review_decision(task_id: str, decision_in: ReviewDecisionRequest, db: Session = Depends(get_db)):
    """
    Records human decision (APPROVED, REJECTED, CHANGES_REQUESTED).
    If approved, unpauses workflow and executes ERP synchronization.
    """
    task = db.query(ReviewTask).filter(ReviewTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Review task not found")
    if task.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Task has already been decided ({task.status})")

    # Record Decision
    decision = ReviewDecision(
        review_task_id=task.id,
        reviewer_id="lead_operator_01",
        reviewer_role=decision_in.reviewer_role or "reviewer",
        decision=decision_in.decision,
        comments=decision_in.comments,
        override_payload_json=decision_in.override_payload,
        decided_at=datetime.now(timezone.utc)
    )
    db.add(decision)
    task.status = decision_in.decision

    # If linked to an Agent Run and approved, resume execution
    if task.agent_run_id and decision_in.decision == "APPROVED":
        agent_run = db.query(AgentRun).filter(AgentRun.id == task.agent_run_id).first()
        if agent_run and agent_run.status == "AWAITING_APPROVAL":
            payload = decision_in.override_payload or (task.supporting_evidence_json or {}).get("extracted_fields", {})
            ref_no = payload.get("invoice_number", f"REV-APP-{uuid.uuid4().hex[:6].upper()}")
            
            # Dispatch to ERP
            erp_res = mock_erp_service.post_record(
                db=db,
                record_type="INVOICE",
                reference_number=ref_no,
                payload=payload
            )

            # Record resumed step
            step_count = len(agent_run.steps) + 1
            resumed_step = AgentStep(
                agent_run_id=agent_run.id,
                step_index=step_count,
                state="RESUMED_AFTER_APPROVAL",
                thought=f"Human reviewer '{decision.reviewer_id}' APPROVED transaction with comment: '{decision.comments or 'No comment'}'. Dispatched to ERP.",
                tool_name="mock_erp_dispatcher",
                tool_output_json=erp_res,
                status="SUCCESS"
            )
            db.add(resumed_step)
            agent_run.status = "COMPLETED"
            agent_run.current_state = "DONE"
            agent_run.completed_at = datetime.now(timezone.utc)
            agent_run.result_summary = f"Human approved and synchronized to ERP under ref #{ref_no}."

    # Audit log
    audit = AuditEvent(
        actor=decision.reviewer_id,
        role=decision.reviewer_role,
        action=f"REVIEW_{decision_in.decision}",
        resource_type="REVIEW_TASK",
        resource_id=task.id,
        details_json={"decision": decision_in.decision, "comments": decision_in.comments}
    )
    db.add(audit)

    db.commit()
    db.refresh(decision)
    return decision
