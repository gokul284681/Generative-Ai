import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.security import get_current_user, CurrentUser, require_permission
from backend.models.review import ReviewTask, ReviewDecision
from backend.schemas.review import ReviewTaskResponse, ReviewDecisionRequest, ReviewDecisionResponse
from backend.services.workflow_engine import WorkflowEngine
from backend.services.token_cost_service import TokenCostService

router = APIRouter(prefix="/reviews", tags=["Human Approval Gates"])

@router.get("/tasks", response_model=List[ReviewTaskResponse])
def list_review_tasks(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Lists human review tasks requiring supervisor or specialist approval."""
    query = db.query(ReviewTask)
    if status:
        query = query.filter(ReviewTask.status == status.upper())
    return query.order_by(ReviewTask.created_at.desc()).all()

@router.get("/tasks/{task_id}", response_model=ReviewTaskResponse)
def get_review_task(task_id: str, db: Session = Depends(get_db)):
    """Retrieves a single review task with proposed payload and escalation reason."""
    task = db.query(ReviewTask).filter(ReviewTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Review task not found")
    return task

@router.post("/tasks/{task_id}/decision", response_model=ReviewTaskResponse)
def submit_review_decision(
    task_id: str,
    request: ReviewDecisionRequest,
    db: Session = Depends(get_db),
    user: CurrentUser = Depends(require_permission("review"))
):
    """Submits a human decision (APPROVE, REJECT, OVERRIDE) and resumes execution to ERP sync."""
    task = db.query(ReviewTask).filter(ReviewTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Review task not found")
    if task.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Task already resolved with decision '{task.status}'")

    decision = request.decision.upper()
    if decision not in ["APPROVE", "REJECT", "OVERRIDE"]:
        raise HTTPException(status_code=400, detail="Decision must be APPROVE, REJECT, or OVERRIDE")

    # Record decision object
    rev_dec = ReviewDecision(
        id=str(uuid.uuid4()),
        task_id=task.id,
        reviewer_id=user.user_id,
        reviewer_role=user.role.value,
        decision=decision,
        field_corrections=request.field_corrections,
        reviewer_comments=request.comments
    )
    db.add(rev_dec)
    db.commit()

    # Resume workflow
    WorkflowEngine.resume_after_review(
        db=db,
        review_task_id=task_id,
        decision=decision,
        corrections=request.field_corrections,
        reviewer_id=user.user_id,
        reviewer_role=user.role.value,
        comments=request.comments
    )

    TokenCostService.record_audit_event(
        db=db,
        action=f"HUMAN_REVIEW_{decision}",
        resource_type="ReviewTask",
        resource_id=task.id,
        actor_id=user.user_id,
        actor_role=user.role.value,
        details={"decision": decision, "corrections": request.field_corrections}
    )

    db.refresh(task)
    return task
