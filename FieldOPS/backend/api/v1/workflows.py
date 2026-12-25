from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.workflow import WorkflowExecution
from backend.schemas.workflow import WorkflowTriggerRequest, WorkflowExecutionResponse
from backend.services.workflow_engine import WorkflowEngine
from backend.services.token_cost_service import TokenCostService

router = APIRouter(prefix="/workflows", tags=["Agentic Workflow Engine"])

@router.post("/execute", response_model=WorkflowExecutionResponse)
def execute_workflow(
    request: WorkflowTriggerRequest,
    db: Session = Depends(get_db)
):
    """Triggers end-to-end agentic workflow on a document with Human Approval Gates."""
    try:
        execution = WorkflowEngine.execute_workflow(
            db=db,
            document_id=request.document_id,
            auto_approve_high_confidence=request.auto_approve_high_confidence
        )
        TokenCostService.record_audit_event(
            db=db,
            action="WORKFLOW_EXECUTE",
            resource_type="WorkflowExecution",
            resource_id=execution.id,
            details={"document_id": request.document_id, "final_state": execution.current_state}
        )
        return execution
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/executions", response_model=List[WorkflowExecutionResponse])
def list_executions(db: Session = Depends(get_db)):
    """Lists all workflow executions."""
    return db.query(WorkflowExecution).order_by(WorkflowExecution.started_at.desc()).all()

@router.get("/executions/{execution_id}", response_model=WorkflowExecutionResponse)
def get_execution(execution_id: str, db: Session = Depends(get_db)):
    """Retrieves full execution details with timeline, state logs, and token accounting."""
    execution = db.query(WorkflowExecution).filter(WorkflowExecution.id == execution_id).first()
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution
