from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.evaluation import EvaluationRun
from backend.schemas.evaluation import EvaluationRunRequest, EvaluationRunResponse
from backend.services.ai_evaluation_service import AIEvaluationService
from backend.services.token_cost_service import TokenCostService

router = APIRouter(prefix="/evaluations", tags=["AI Quality Evaluation"])

@router.post("/benchmark", response_model=EvaluationRunResponse)
def run_evaluation_benchmark(
    request: EvaluationRunRequest,
    db: Session = Depends(get_db)
):
    """Executes repeatable evaluation measuring Recall@K, MRR, Faithfulness, Citation correctness."""
    eval_run = AIEvaluationService.run_benchmark(
        db=db,
        dataset_name=request.dataset_name,
        dataset_version=request.dataset_version,
        sample_size=request.sample_size,
        retrieval_k=request.retrieval_k
    )
    TokenCostService.record_audit_event(
        db=db,
        action="EVALUATION_RUN",
        resource_type="EvaluationRun",
        resource_id=eval_run.id,
        details={
            "dataset": request.dataset_name,
            "recall_at_k": eval_run.recall_at_k,
            "mrr": eval_run.mrr,
            "gate_passed": eval_run.quality_gate_passed
        }
    )
    return eval_run

@router.get("/runs", response_model=List[EvaluationRunResponse])
def list_evaluation_runs(db: Session = Depends(get_db)):
    """Lists past AI evaluation runs and regression scores."""
    return db.query(EvaluationRun).order_by(EvaluationRun.created_at.desc()).all()
