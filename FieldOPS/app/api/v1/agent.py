from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.models.agent import AgentRun
from app.schemas.agent import AgentRunRequest, AgentRunResponse
from app.services.engine.workflow_engine import workflow_engine

router = APIRouter(prefix="/agent", tags=["Agentic Workflow Engine"])

@router.post("/run", response_model=AgentRunResponse, status_code=status.HTTP_201_CREATED)
def trigger_agent_run(request: AgentRunRequest, db: Session = Depends(get_db)):
    """
    Module 6: Agentic Workflow Engine
    Executes multi-step state machine with dynamic tool selection and human approval gates.
    """
    run = workflow_engine.execute_workflow(
        db=db,
        goal=request.goal,
        problem_id=request.problem_id,
        target_document_id=request.target_document_id,
        auto_escalate=request.auto_escalate_uncertain
    )
    return run

@router.get("/runs", response_model=List[AgentRunResponse])
def list_agent_runs(problem_id: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(AgentRun)
    if problem_id:
        query = query.filter(AgentRun.problem_id == problem_id)
    return query.order_by(AgentRun.started_at.desc()).all()

@router.get("/runs/{run_id}", response_model=AgentRunResponse)
def get_agent_run(run_id: str, db: Session = Depends(get_db)):
    run = db.query(AgentRun).filter(AgentRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Agent run not found")
    return run
