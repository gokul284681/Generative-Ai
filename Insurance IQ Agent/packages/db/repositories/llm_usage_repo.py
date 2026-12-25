import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from packages.core.logging import get_logger
from packages.db.models import LLMModelPricing, LLMUsageRecord, LLMWorkflowRun

logger = get_logger("db.llm_usage_repo")


class LLMUsageRepository:
    def __init__(self, db: Session):
        self.db = db

    def record_usage(
        self,
        tenant_id: str,
        request_id: str,
        agent_name: str,
        task_type: str,
        provider_name: str,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
        total_tokens: int | None = None,
        cached_input_tokens: int = 0,
        reasoning_tokens: int = 0,
        token_counting_method: str = "provider_reported",
        measurement_status: str = "provider_reported",
        request_latency_ms: int = 0,
        ttft_ms: int | None = None,
        retry_attempt: int = 0,
        fallback_status: str = "none",
        request_outcome: str = "SUCCESS",
        estimated_cost_usd: Decimal = Decimal("0.000000"),
        cost_calculation_method: str = "free_local_inference",
        submission_id: str | None = None,
        document_id: str | None = None,
        trace_id: str | None = None,
        provider_request_id: str | None = None,
    ) -> LLMUsageRecord:
        """Record an individual model invocation token usage record."""
        computed_total = total_tokens if total_tokens is not None else (prompt_tokens + completion_tokens)
        record = LLMUsageRecord(
            id=f"usg-{uuid.uuid4().hex[:12]}",
            request_id=request_id,
            trace_id=trace_id,
            tenant_id=tenant_id,
            submission_id=submission_id,
            document_id=document_id,
            agent_name=agent_name,
            task_type=task_type,
            provider_name=provider_name,
            model_name=model_name,
            provider_request_id=provider_request_id,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=computed_total,
            cached_input_tokens=cached_input_tokens,
            reasoning_tokens=reasoning_tokens,
            token_counting_method=token_counting_method,
            measurement_status=measurement_status,
            request_latency_ms=request_latency_ms,
            ttft_ms=ttft_ms,
            retry_attempt=retry_attempt,
            fallback_status=fallback_status,
            request_outcome=request_outcome,
            estimated_cost_usd=estimated_cost_usd,
            cost_calculation_method=cost_calculation_method,
            created_at=datetime.now(timezone.utc),
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def record_workflow(
        self,
        tenant_id: str,
        workflow_name: str,
        invocations_count: int,
        total_prompt_tokens: int,
        total_completion_tokens: int,
        duration_ms: int,
        total_tokens: int | None = None,
        total_estimated_cost_usd: Decimal = Decimal("0.000000"),
        submission_id: str | None = None,
        document_id: str | None = None,
        status: str = "COMPLETED",
    ) -> LLMWorkflowRun:
        """Record an aggregate multi-step agent workflow execution."""
        computed_total = total_tokens if total_tokens is not None else (total_prompt_tokens + total_completion_tokens)
        wf = LLMWorkflowRun(
            id=f"wf-{uuid.uuid4().hex[:12]}",
            workflow_name=workflow_name,
            tenant_id=tenant_id,
            submission_id=submission_id,
            document_id=document_id,
            invocations_count=invocations_count,
            total_prompt_tokens=total_prompt_tokens,
            total_completion_tokens=total_completion_tokens,
            total_tokens=computed_total,
            total_estimated_cost_usd=total_estimated_cost_usd,
            duration_ms=duration_ms,
            status=status,
            created_at=datetime.now(timezone.utc),
        )
        self.db.add(wf)
        self.db.commit()
        self.db.refresh(wf)
        return wf

    def get_summary(
        self,
        tenant_id: str,
        time_range_hours: int | None = None,
        agent_name: str | None = None,
    ) -> dict[str, Any]:
        """Calculate overall aggregated token and latency metrics for the tenant."""
        q = self.db.query(LLMUsageRecord).filter(LLMUsageRecord.tenant_id == tenant_id)
        if time_range_hours:
            since = datetime.now(timezone.utc) - timedelta(hours=time_range_hours)
            q = q.filter(LLMUsageRecord.created_at >= since)
        if agent_name:
            q = q.filter(LLMUsageRecord.agent_name == agent_name)

        records = q.all()
        total_calls = len(records)
        if total_calls == 0:
            return {
                "total_prompt_tokens": 0,
                "total_completion_tokens": 0,
                "total_tokens": 0,
                "total_cached_tokens": 0,
                "total_reasoning_tokens": 0,
                "total_calls": 0,
                "total_workflows": 0,
                "average_tokens_per_call": 0.0,
                "total_estimated_cost_usd": 0.0,
                "fallback_count": 0,
                "fallback_rate": 0.0,
                "error_count": 0,
                "error_rate": 0.0,
                "average_latency_ms": 0.0,
                "output_throughput_tps": 0.0,
                "measurement_status_breakdown": {},
                "pricing_notice": "Zero monetary cost ($0.00). In-process local inference active.",
            }

        prompt_toks = sum(r.prompt_tokens for r in records)
        comp_toks = sum(r.completion_tokens for r in records)
        tot_toks = sum(r.total_tokens for r in records)
        cached_toks = sum(r.cached_input_tokens for r in records)
        reason_toks = sum(r.reasoning_tokens for r in records)
        cost_sum = sum(float(r.estimated_cost_usd) for r in records)
        fallbacks = sum(1 for r in records if r.fallback_status in ("fallback_activated", "fallback"))
        errors = sum(1 for r in records if r.request_outcome != "SUCCESS")
        total_latency = sum(r.request_latency_ms for r in records)
        total_gen_sec = sum(max(1, r.request_latency_ms) for r in records) / 1000.0

        # Status breakdown
        status_map: dict[str, int] = {}
        for r in records:
            status_map[r.measurement_status] = status_map.get(r.measurement_status, 0) + 1

        # Workflows count
        wf_q = self.db.query(LLMWorkflowRun).filter(LLMWorkflowRun.tenant_id == tenant_id)
        if time_range_hours:
            since = datetime.now(timezone.utc) - timedelta(hours=time_range_hours)
            wf_q = wf_q.filter(LLMWorkflowRun.created_at >= since)
        total_workflows = wf_q.count()

        throughput = round(comp_toks / total_gen_sec, 2) if total_gen_sec > 0 else 0.0

        return {
            "total_prompt_tokens": prompt_toks,
            "total_completion_tokens": comp_toks,
            "total_tokens": tot_toks,
            "total_cached_tokens": cached_toks,
            "total_reasoning_tokens": reason_toks,
            "total_calls": total_calls,
            "total_workflows": total_workflows,
            "average_tokens_per_call": round(tot_toks / total_calls, 1),
            "total_estimated_cost_usd": round(cost_sum, 6),
            "fallback_count": fallbacks,
            "fallback_rate": round((fallbacks / total_calls) * 100, 1),
            "error_count": errors,
            "error_rate": round((errors / total_calls) * 100, 1),
            "average_latency_ms": round(total_latency / total_calls, 1),
            "output_throughput_tps": throughput,
            "measurement_status_breakdown": status_map,
            "pricing_notice": "Zero monetary cost ($0.00). In-process local inference active.",
        }

    def get_requests(
        self,
        tenant_id: str,
        limit: int = 50,
        offset: int = 0,
        agent_name: str | None = None,
        provider_name: str | None = None,
        model_name: str | None = None,
        outcome: str | None = None,
    ) -> list[LLMUsageRecord]:
        """Fetch paginated, filtered request records for the current tenant."""
        q = (
            self.db.query(LLMUsageRecord)
            .filter(LLMUsageRecord.tenant_id == tenant_id)
            .order_by(desc(LLMUsageRecord.created_at))
        )
        if agent_name:
            q = q.filter(LLMUsageRecord.agent_name == agent_name)
        if provider_name:
            q = q.filter(LLMUsageRecord.provider_name == provider_name)
        if model_name:
            q = q.filter(LLMUsageRecord.model_name == model_name)
        if outcome:
            q = q.filter(LLMUsageRecord.request_outcome == outcome)

        return q.offset(offset).limit(limit).all()

    def get_usage_by_agent(self, tenant_id: str) -> list[dict[str, Any]]:
        """Group and aggregate token usage by agent / workflow task."""
        results = (
            self.db.query(
                LLMUsageRecord.agent_name,
                func.count(LLMUsageRecord.id).label("calls_count"),
                func.sum(LLMUsageRecord.prompt_tokens).label("prompt_tokens"),
                func.sum(LLMUsageRecord.completion_tokens).label("completion_tokens"),
                func.sum(LLMUsageRecord.total_tokens).label("total_tokens"),
                func.avg(LLMUsageRecord.request_latency_ms).label("avg_latency_ms"),
                func.sum(LLMUsageRecord.estimated_cost_usd).label("total_cost"),
            )
            .filter(LLMUsageRecord.tenant_id == tenant_id)
            .group_by(LLMUsageRecord.agent_name)
            .all()
        )

        return [
            {
                "agent_name": r.agent_name,
                "calls_count": r.calls_count,
                "prompt_tokens": int(r.prompt_tokens or 0),
                "completion_tokens": int(r.completion_tokens or 0),
                "total_tokens": int(r.total_tokens or 0),
                "avg_latency_ms": round(float(r.avg_latency_ms or 0.0), 1),
                "total_cost": float(r.total_cost or 0.0),
                "total_cost_usd": float(r.total_cost or 0.0),
            }
            for r in results
        ]

    def get_usage_by_model(self, tenant_id: str) -> list[dict[str, Any]]:
        """Group and aggregate token usage by provider and model."""
        results = (
            self.db.query(
                LLMUsageRecord.provider_name,
                LLMUsageRecord.model_name,
                func.count(LLMUsageRecord.id).label("calls_count"),
                func.sum(LLMUsageRecord.prompt_tokens).label("prompt_tokens"),
                func.sum(LLMUsageRecord.completion_tokens).label("completion_tokens"),
                func.sum(LLMUsageRecord.total_tokens).label("total_tokens"),
                func.avg(LLMUsageRecord.request_latency_ms).label("avg_latency_ms"),
            )
            .filter(LLMUsageRecord.tenant_id == tenant_id)
            .group_by(LLMUsageRecord.provider_name, LLMUsageRecord.model_name)
            .all()
        )

        return [
            {
                "provider_name": r.provider_name,
                "model_name": r.model_name,
                "calls_count": r.calls_count,
                "prompt_tokens": int(r.prompt_tokens or 0),
                "completion_tokens": int(r.completion_tokens or 0),
                "total_tokens": int(r.total_tokens or 0),
                "avg_latency_ms": round(float(r.avg_latency_ms or 0.0), 1),
            }
            for r in results
        ]

    def seed_default_pricing(self) -> None:
        """Seed baseline model pricing cards."""
        default_pricing = [
            {
                "id": "price-ollama-local",
                "provider_name": "ollama",
                "model_name": "llama3.2:1b",
                "input_rate_per_million": Decimal("0.0000"),
                "output_rate_per_million": Decimal("0.0000"),
                "currency": "USD",
                "pricing_source": "Local Hardware In-Process (Zero API Charge)",
                "effective_date": "2026-01-01",
            },
            {
                "id": "price-demo-deterministic",
                "provider_name": "deterministic_demo",
                "model_name": "insureiq-deterministic-demo-v1",
                "input_rate_per_million": Decimal("0.0000"),
                "output_rate_per_million": Decimal("0.0000"),
                "currency": "USD",
                "pricing_source": "In-Process Deterministic Rules ($0.00)",
                "effective_date": "2026-01-01",
            },
            {
                "id": "price-ref-llama32-cloud",
                "provider_name": "cloud_reference",
                "model_name": "llama3.2:1b (cloud estimate)",
                "input_rate_per_million": Decimal("0.1500"),
                "output_rate_per_million": Decimal("0.6000"),
                "currency": "USD",
                "pricing_source": "Cloud Hosted Rate Card Reference (Comparison)",
                "effective_date": "2026-01-01",
            },
        ]

        for p in default_pricing:
            existing = self.db.query(LLMModelPricing).filter(LLMModelPricing.id == p["id"]).first()
            if not existing:
                self.db.add(LLMModelPricing(**p))
        self.db.commit()
