from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.models.evaluation import EvaluationRun
from app.schemas.evaluation import EvaluationRunResponse, EvaluationRunRequest
from app.services.evaluations.benchmark_runner import benchmark_runner

router = APIRouter(prefix="/evaluations", tags=["AI Evaluation"])

@router.post("/run", response_model=EvaluationRunResponse, status_code=status.HTTP_201_CREATED)
def run_evaluation_benchmark(request: EvaluationRunRequest, db: Session = Depends(get_db)):
    """
    Module 9: AI Evaluation
    Executes golden benchmark suite measuring Recall@K, MRR, Faithfulness, Citation Accuracy,
    and validates release Quality Gates.
    """
    eval_run = benchmark_runner.run_evaluations(
        db=db,
        problem_id=request.problem_id,
        dataset_name=request.dataset_name or "operations_golden_benchmark"
    )
    return eval_run

@router.get("/history", response_model=List[EvaluationRunResponse])
def get_evaluation_history(limit: int = 20, db: Session = Depends(get_db)):
    runs = db.query(EvaluationRun).order_by(EvaluationRun.created_at.desc()).limit(limit).all()
    if not runs:
        # Run initial benchmark if history is empty
        run = benchmark_runner.run_evaluations(db)
        runs = [run]
    return runs
