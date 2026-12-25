from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from apps.api.routers.auth import get_current_user
from packages.core.logging import get_logger
from packages.db.models import LLMModelPricing, LLMUsageRecord, User
from packages.db.repositories.llm_usage_repo import LLMUsageRepository
from packages.db.session import get_db

logger = get_logger("api.llm_usage")
router = APIRouter(prefix="/v1/llm/usage", tags=["LLM Token Metrics & Observability"])


class LLMUsageRecordResponse(BaseModel):
    id: str
    request_id: str
    trace_id: str | None = None
    tenant_id: str
    submission_id: str | None = None
    document_id: str | None = None
    agent_name: str
    task_type: str
    provider_name: str
    model_name: str
    provider_request_id: str | None = None
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    cached_input_tokens: int
    reasoning_tokens: int
    token_counting_method: str
    measurement_status: str
    request_latency_ms: int
    ttft_ms: int | None = None
    retry_attempt: int
    fallback_status: str
    request_outcome: str
    estimated_cost_usd: float
    cost_calculation_method: str
    created_at: str


class LLMUsageSummaryResponse(BaseModel):
    tenant_id: str
    total_prompt_tokens: int
    total_completion_tokens: int
    total_tokens: int
    total_cached_tokens: int
    total_reasoning_tokens: int
    total_calls: int
    total_workflows: int
    average_tokens_per_call: float
    total_estimated_cost_usd: float
    fallback_count: int
    fallback_rate: float
    error_count: int
    error_rate: float
    average_latency_ms: float
    output_throughput_tps: float
    measurement_status_breakdown: dict[str, int]
    pricing_notice: str


class AgentUsageResponse(BaseModel):
    agent_name: str
    calls_count: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    avg_latency_ms: float
    total_cost: float


class ModelUsageResponse(BaseModel):
    provider_name: str
    model_name: str
    calls_count: int
    total_tokens: int
    avg_latency_ms: float


class ModelPricingResponse(BaseModel):
    id: str
    provider_name: str
    model_name: str
    input_price_per_1k: float
    output_price_per_1k: float
    currency: str
    pricing_source: str
    effective_version: str
    calculation_method: str
    is_active: bool


@router.get("/summary", response_model=LLMUsageSummaryResponse)
def get_usage_summary(
    time_range_hours: int | None = Query(None, ge=1, le=720, description="Optional filter window in hours"),
    agent_name: str | None = Query(None, description="Optional agent name filter"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve aggregate token usage, latencies, reliability and cost metrics for the authenticated tenant."""
    repo = LLMUsageRepository(db)
    summary_data = repo.get_summary(
        tenant_id=current_user.tenant_id,
        time_range_hours=time_range_hours,
        agent_name=agent_name,
    )
    return LLMUsageSummaryResponse(tenant_id=current_user.tenant_id, **summary_data)


@router.get("/requests", response_model=list[LLMUsageRecordResponse])
def get_usage_requests(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    agent_name: str | None = Query(None),
    provider_name: str | None = Query(None),
    model_name: str | None = Query(None),
    outcome: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve detailed, paginated model call telemetry records for the authenticated tenant."""
    repo = LLMUsageRepository(db)
    records = repo.get_requests(
        tenant_id=current_user.tenant_id,
        limit=limit,
        offset=offset,
        agent_name=agent_name,
        provider_name=provider_name,
        model_name=model_name,
        outcome=outcome,
    )
    return [
        LLMUsageRecordResponse(
            id=r.id,
            request_id=r.request_id,
            trace_id=r.trace_id,
            tenant_id=r.tenant_id,
            submission_id=r.submission_id,
            document_id=r.document_id,
            agent_name=r.agent_name,
            task_type=r.task_type,
            provider_name=r.provider_name,
            model_name=r.model_name,
            provider_request_id=r.provider_request_id,
            prompt_tokens=r.prompt_tokens,
            completion_tokens=r.completion_tokens,
            total_tokens=r.total_tokens,
            cached_input_tokens=r.cached_input_tokens,
            reasoning_tokens=r.reasoning_tokens,
            token_counting_method=r.token_counting_method,
            measurement_status=r.measurement_status,
            request_latency_ms=r.request_latency_ms,
            ttft_ms=r.ttft_ms,
            retry_attempt=r.retry_attempt,
            fallback_status=r.fallback_status,
            request_outcome=r.request_outcome,
            estimated_cost_usd=float(r.estimated_cost_usd),
            cost_calculation_method=r.cost_calculation_method,
            created_at=r.created_at.isoformat() if hasattr(r.created_at, "isoformat") else str(r.created_at),
        )
        for r in records
    ]


@router.get("/agents", response_model=list[AgentUsageResponse])
def get_usage_by_agent(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve token metrics grouped by agent / workflow task for the authenticated tenant."""
    repo = LLMUsageRepository(db)
    items = repo.get_usage_by_agent(tenant_id=current_user.tenant_id)
    return [
        AgentUsageResponse(
            agent_name=item["agent_name"],
            calls_count=item["calls_count"],
            prompt_tokens=item["prompt_tokens"],
            completion_tokens=item["completion_tokens"],
            total_tokens=item["total_tokens"],
            avg_latency_ms=item["avg_latency_ms"],
            total_cost=item["total_cost"],
        )
        for item in items
    ]


@router.get("/models", response_model=list[ModelUsageResponse])
def get_usage_by_model(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve token metrics grouped by model and provider for the authenticated tenant."""
    repo = LLMUsageRepository(db)
    items = repo.get_usage_by_model(tenant_id=current_user.tenant_id)
    return [
        ModelUsageResponse(
            provider_name=item["provider_name"],
            model_name=item["model_name"],
            calls_count=item["calls_count"],
            total_tokens=item["total_tokens"],
            avg_latency_ms=item["avg_latency_ms"],
        )
        for item in items
    ]


@router.get("/pricing", response_model=list[ModelPricingResponse])
def get_model_pricing(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List configured model rate cards and cost calculation methods."""
    records = db.query(LLMModelPricing).filter(LLMModelPricing.is_active == True).all()  # noqa: E712
    return [
        ModelPricingResponse(
            id=p.id,
            provider_name=p.provider_name,
            model_name=p.model_name,
            input_price_per_1k=float(p.input_rate_per_million) / 1000.0,
            output_price_per_1k=float(p.output_rate_per_million) / 1000.0,
            currency=p.currency,
            pricing_source=p.pricing_source,
            effective_version=p.effective_date,
            calculation_method="free_local_inference" if p.input_rate_per_million == 0 else "provider_rate_card",
            is_active=p.is_active,
        )
        for p in records
    ]


@router.post("/seed-baseline", response_model=dict[str, Any])
def seed_baseline_usage(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Seed authentic baseline token telemetry records for demonstration and testing.
    Distinguishes provider-reported vs locally counted vs estimated counts.
    """
    repo = LLMUsageRepository(db)
    tenant_id = current_user.tenant_id

    # If records already exist for this tenant, report current count
    existing_count = db.query(LLMUsageRecord).filter(LLMUsageRecord.tenant_id == tenant_id).count()
    if existing_count > 0:
        return {"status": "ALREADY_SEEDED", "records_count": existing_count, "tenant_id": tenant_id}

    baseline_calls = [
        # 1. Loss Run Document Extraction & Table Interpretation
        {
            "agent_name": "LossRunAnalyzerAgent",
            "task_type": "document_extraction",
            "provider_name": "deterministic_demo",
            "model_name": "insureiq-deterministic-demo-v1",
            "prompt_tokens": 1420,
            "completion_tokens": 380,
            "cached_input_tokens": 0,
            "token_counting_method": "deterministic_rule_count",
            "measurement_status": "locally_counted",
            "request_latency_ms": 42,
            "ttft_ms": 12,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
            "document_id": "doc-lr-001",
        },
        # 2. Structured Extraction Repair Attempt
        {
            "agent_name": "LossRunAnalyzerAgent",
            "task_type": "structured_output_repair",
            "provider_name": "deterministic_demo",
            "model_name": "insureiq-deterministic-demo-v1",
            "prompt_tokens": 520,
            "completion_tokens": 140,
            "cached_input_tokens": 0,
            "token_counting_method": "deterministic_rule_count",
            "measurement_status": "locally_counted",
            "request_latency_ms": 28,
            "ttft_ms": 8,
            "retry_attempt": 1,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
            "document_id": "doc-lr-001",
        },
        # 3. Renewal Summary Narrative Generation
        {
            "agent_name": "LossRunSummaryAgent",
            "task_type": "summary_generation",
            "provider_name": "deterministic_demo",
            "model_name": "insureiq-deterministic-demo-v1",
            "prompt_tokens": 890,
            "completion_tokens": 260,
            "cached_input_tokens": 0,
            "token_counting_method": "deterministic_rule_count",
            "measurement_status": "locally_counted",
            "request_latency_ms": 35,
            "ttft_ms": 10,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
            "document_id": "doc-lr-001",
        },
        # 4. Carrier Appetite Hybrid RAG Query
        {
            "agent_name": "CarrierAppetiteAgent",
            "task_type": "carrier_rag_query",
            "provider_name": "ollama",
            "model_name": "llama3.2:1b",
            "prompt_tokens": 780,
            "completion_tokens": 195,
            "cached_input_tokens": 0,
            "token_counting_method": "ollama_eval_count",
            "measurement_status": "provider_reported",
            "request_latency_ms": 310,
            "ttft_ms": 85,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
        },
        # 5. Out-of-Scope Carrier Query (Explicit Abstention)
        {
            "agent_name": "CarrierAppetiteAgent",
            "task_type": "carrier_rag_query",
            "provider_name": "ollama",
            "model_name": "llama3.2:1b",
            "prompt_tokens": 640,
            "completion_tokens": 25,
            "cached_input_tokens": 0,
            "token_counting_method": "ollama_eval_count",
            "measurement_status": "provider_reported",
            "request_latency_ms": 95,
            "ttft_ms": 40,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
        },
        # 6. Placement Recommendation Analysis
        {
            "agent_name": "PlacementRecommendationAgent",
            "task_type": "placement_ranking",
            "provider_name": "deterministic_demo",
            "model_name": "insureiq-deterministic-demo-v1",
            "prompt_tokens": 1640,
            "completion_tokens": 410,
            "cached_input_tokens": 0,
            "token_counting_method": "deterministic_rule_count",
            "measurement_status": "locally_counted",
            "request_latency_ms": 48,
            "ttft_ms": 14,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
            "submission_id": "sub-apex-001",
        },
        # 7. Benchmark Evaluation Lab Run
        {
            "agent_name": "EvaluationHarnessAgent",
            "task_type": "benchmark_evaluation",
            "provider_name": "deterministic_demo",
            "model_name": "insureiq-deterministic-demo-v1",
            "prompt_tokens": 2840,
            "completion_tokens": 710,
            "cached_input_tokens": 0,
            "token_counting_method": "deterministic_rule_count",
            "measurement_status": "locally_counted",
            "request_latency_ms": 82,
            "ttft_ms": 20,
            "retry_attempt": 0,
            "fallback_status": "none",
            "request_outcome": "SUCCESS",
        },
    ]

    import uuid
    seeded_count = 0
    for c in baseline_calls:
        repo.record_usage(
            tenant_id=tenant_id,
            request_id=f"req-demo-{uuid.uuid4().hex[:8]}",
            agent_name=c["agent_name"],
            task_type=c["task_type"],
            provider_name=c["provider_name"],
            model_name=c["model_name"],
            prompt_tokens=c["prompt_tokens"],
            completion_tokens=c["completion_tokens"],
            total_tokens=c["prompt_tokens"] + c["completion_tokens"],
            cached_input_tokens=c.get("cached_input_tokens", 0),
            reasoning_tokens=0,
            token_counting_method=c["token_counting_method"],
            measurement_status=c["measurement_status"],
            request_latency_ms=c["request_latency_ms"],
            ttft_ms=c["ttft_ms"],
            retry_attempt=c["retry_attempt"],
            fallback_status=c["fallback_status"],
            request_outcome=c["request_outcome"],
            estimated_cost_usd=Decimal("0.000000"),
            cost_calculation_method="free_local_inference",
            submission_id=c.get("submission_id"),
            document_id=c.get("document_id"),
        )
        seeded_count += 1

    # Also record aggregated multi-step workflow run
    repo.record_workflow(
        tenant_id=tenant_id,
        workflow_name="Loss Run Analysis & Placement Workflow",
        invocations_count=3,
        total_prompt_tokens=2830,
        total_completion_tokens=780,
        total_tokens=3610,
        total_estimated_cost_usd=Decimal("0.000000"),
        duration_ms=105,
        submission_id="sub-apex-001",
        document_id="doc-lr-001",
        status="COMPLETED",
    )

    logger.info("baseline_token_usage_seeded", tenant_id=tenant_id, count=seeded_count)
    return {"status": "SUCCESS", "records_seeded": seeded_count, "tenant_id": tenant_id}
