import random
import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from app.core.database import get_db
from app.models.telemetry import AIModelCall
from app.schemas.telemetry import TelemetrySummary, AIModelCallResponse
from app.services.telemetry.tracker import telemetry_tracker, DEFAULT_PRICING

router = APIRouter(prefix="/telemetry", tags=["Token Metrics & Cost Observability"])

@router.get("/summary", response_model=TelemetrySummary)
def get_telemetry_summary(db: Session = Depends(get_db)):
    """
    Returns aggregated token metrics, cost totals, and model breakdown.
    """
    calls = db.query(AIModelCall).all()
    if not calls:
        # Seed realistic baseline calls if empty
        seed_synthetic_telemetry(db, count=25)
        calls = db.query(AIModelCall).all()

    total_calls = len(calls)
    successful_calls = sum(1 for c in calls if c.success)
    failed_calls = total_calls - successful_calls
    
    total_in = sum(c.input_tokens for c in calls)
    total_out = sum(c.output_tokens for c in calls)
    total_tokens = total_in + total_out
    total_cost = sum(c.total_cost for c in calls)
    avg_latency = (sum(c.duration_ms for c in calls) / total_calls) if total_calls else 0.0

    cost_by_model: Dict[str, float] = {}
    tokens_by_stage: Dict[str, int] = {}
    source_breakdown: Dict[str, int] = {}

    for c in calls:
        cost_by_model[c.model] = round(cost_by_model.get(c.model, 0.0) + c.total_cost, 6)
        tokens_by_stage[c.workflow_stage] = tokens_by_stage.get(c.workflow_stage, 0) + (c.input_tokens + c.output_tokens)
        source_breakdown[c.usage_source] = source_breakdown.get(c.usage_source, 0) + 1

    return TelemetrySummary(
        total_calls=total_calls,
        successful_calls=successful_calls,
        failed_calls=failed_calls,
        total_input_tokens=total_in,
        total_output_tokens=total_out,
        total_tokens=total_tokens,
        total_cost_usd=round(total_cost, 6),
        avg_latency_ms=round(avg_latency, 1),
        cost_by_model=cost_by_model,
        tokens_by_stage=tokens_by_stage,
        usage_source_breakdown=source_breakdown
    )

@router.get("/calls", response_model=List[AIModelCallResponse])
def list_model_calls(limit: int = 50, db: Session = Depends(get_db)):
    calls = db.query(AIModelCall).order_by(AIModelCall.created_at.desc()).limit(limit).all()
    # Enrich total_tokens on response
    for c in calls:
        c.total_tokens = c.input_tokens + c.output_tokens
    return calls

@router.post("/seed")
def seed_synthetic_telemetry_endpoint(count: int = 25, db: Session = Depends(get_db)):
    """Generates realistic synthetic model telemetry for dashboard testing."""
    seed_synthetic_telemetry(db, count)
    return {"message": f"Seeded {count} realistic operational telemetry records"}

def seed_synthetic_telemetry(db: Session, count: int = 25):
    stages = ["PROBLEM_DISCOVERY", "EXTRACTION", "RAG_SYNTHESIS", "POLICY_VALIDATION", "AGENT_REASONING"]
    models = ["fieldops-reasoner-v1", "gpt-4o-mini", "llama3-local"]

    for i in range(count):
        stage = random.choice(stages)
        model = random.choice(models)
        
        # Realistic token variation
        if stage == "EXTRACTION":
            in_tok = random.randint(350, 950)
            out_tok = random.randint(120, 300)
            duration = random.uniform(65.0, 180.0)
        elif stage == "RAG_SYNTHESIS":
            in_tok = random.randint(600, 1800)
            out_tok = random.randint(180, 450)
            duration = random.uniform(120.0, 350.0)
        else:
            in_tok = random.randint(150, 450)
            out_tok = random.randint(60, 220)
            duration = random.uniform(40.0, 120.0)

        costs = telemetry_tracker.calculate_cost(model, in_tok, out_tok)
        dt = datetime.now(timezone.utc) - timedelta(hours=random.uniform(0.1, 72.0))

        call = AIModelCall(
            request_id=f"REQ-{uuid.uuid4().hex[:8].upper()}",
            workflow_stage=stage,
            provider="deterministic" if "fieldops" in model else ("ollama" if "llama" in model else "openai"),
            model=model,
            operation_type="EXTRACTION" if stage == "EXTRACTION" else "GENERATION",
            started_at=dt,
            completed_at=dt + timedelta(milliseconds=duration),
            duration_ms=round(duration, 1),
            input_tokens=in_tok,
            output_tokens=out_tok,
            cached_input_tokens=int(in_tok * 0.15),
            usage_source="SIMULATED",
            input_cost=costs["input_cost"],
            output_cost=costs["output_cost"],
            total_cost=costs["total_cost"],
            cost_status="CALCULATED",
            success=True if random.random() > 0.04 else False,
            is_synthetic=True,
            created_at=dt
        )
        db.add(call)

    db.commit()
