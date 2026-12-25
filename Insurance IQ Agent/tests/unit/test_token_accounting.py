import uuid
from decimal import Decimal

import pytest

from packages.db.repositories.llm_usage_repo import LLMUsageRepository
from packages.db.session import SessionLocal
from packages.llm_gateway.demo_provider import DeterministicDemoProvider
from packages.llm_gateway.fake_provider import FakeLLMProvider, LLMResponse
from packages.llm_gateway.gateway import LLMGateway


def test_llm_response_token_harmonization():
    """Verify LLMResponse harmonizes prompt_tokens, completion_tokens, and total_tokens."""
    res = LLMResponse(
        content="Test content",
        model="demo-model",
        provider="test_provider",
        tokens_in=100,
        tokens_out=25,
        token_counting_method="locally_counted",
        measurement_status="locally_counted",
    )
    assert res.prompt_tokens == 100
    assert res.completion_tokens == 25
    assert res.total_tokens == 125
    assert res.tokens_in == 100
    assert res.tokens_out == 25


def test_deterministic_provider_token_metrics():
    """Verify deterministic provider reports locally_counted with zero cost."""
    provider = DeterministicDemoProvider()
    import asyncio
    res = asyncio.run(provider.generate("Provide analysis for Commercial Auto fleet"))
    assert res.tokens_in > 0
    assert res.tokens_out > 0
    assert res.total_tokens == res.tokens_in + res.tokens_out
    assert res.measurement_status == "locally_counted"
    assert res.token_counting_method == "deterministic_rule_count"
    assert res.cost_usd == Decimal("0.000000")
    assert res.cost_calculation_method == "free_local_inference"


def test_fake_provider_token_metrics():
    """Verify fake provider reports locally counted with deterministic counts."""
    provider = FakeLLMProvider()
    import asyncio
    res = asyncio.run(provider.generate("Hello world test"))
    assert res.prompt_tokens > 0
    assert res.completion_tokens > 0
    assert res.total_tokens == res.prompt_tokens + res.completion_tokens
    assert res.measurement_status == "locally_counted"
    assert res.token_counting_method == "deterministic_rule_count"


def test_repository_usage_recording_and_summary():
    """Verify repository correctly stores and aggregates token usage records."""
    with SessionLocal() as db:
        repo = LLMUsageRepository(db)
        test_tenant = f"tenant-unit-{uuid.uuid4().hex[:8]}"

        rec1 = repo.record_usage(
            tenant_id=test_tenant,
            request_id="req-test-1",
            agent_name="TestLossRunAgent",
            task_type="extraction",
            provider_name="deterministic_demo",
            model_name="demo-v1",
            prompt_tokens=500,
            completion_tokens=150,
            total_tokens=650,
            token_counting_method="deterministic_rule_count",
            measurement_status="locally_counted",
            request_latency_ms=45,
            ttft_ms=10,
            retry_attempt=0,
            fallback_status="none",
            request_outcome="SUCCESS",
            estimated_cost_usd=Decimal("0.000000"),
            cost_calculation_method="free_local_inference",
        )
        assert rec1.id.startswith("usg-")
        assert rec1.total_tokens == 650

        # Record second call with retry
        rec2 = repo.record_usage(
            tenant_id=test_tenant,
            request_id="req-test-2",
            agent_name="TestLossRunAgent",
            task_type="repair",
            provider_name="deterministic_demo",
            model_name="demo-v1",
            prompt_tokens=200,
            completion_tokens=50,
            total_tokens=250,
            token_counting_method="deterministic_rule_count",
            measurement_status="locally_counted",
            request_latency_ms=20,
            ttft_ms=5,
            retry_attempt=1,
            fallback_status="none",
            request_outcome="SUCCESS",
            estimated_cost_usd=Decimal("0.000000"),
            cost_calculation_method="free_local_inference",
        )
        assert rec2.retry_attempt == 1

        # Summary check
        summary = repo.get_summary(tenant_id=test_tenant)
        assert summary["total_prompt_tokens"] == 700
        assert summary["total_completion_tokens"] == 200
        assert summary["total_tokens"] == 900
        assert summary["total_calls"] == 2
        assert summary["average_tokens_per_call"] == 450.0
        assert summary["error_count"] == 0
        assert summary["fallback_count"] == 0

        # Verify agent groupings
        agent_metrics = repo.get_usage_by_agent(tenant_id=test_tenant)
        assert len(agent_metrics) == 1
        assert agent_metrics[0]["agent_name"] == "TestLossRunAgent"
        assert agent_metrics[0]["calls_count"] == 2
        assert agent_metrics[0]["total_tokens"] == 900


def test_workflow_aggregation_without_double_counting():
    """Verify multi-step workflow run is tracked separately without double-counting individual calls."""
    with SessionLocal() as db:
        repo = LLMUsageRepository(db)
        test_tenant = f"tenant-wf-{uuid.uuid4().hex[:8]}"

        wf = repo.record_workflow(
            tenant_id=test_tenant,
            workflow_name="Full Underwriting Analysis Workflow",
            invocations_count=3,
            total_prompt_tokens=1500,
            total_completion_tokens=400,
            total_tokens=1900,
            total_estimated_cost_usd=Decimal("0.000000"),
            duration_ms=120,
            status="COMPLETED",
        )
        assert wf.id.startswith("wf-")
        assert wf.total_tokens == 1900
        assert wf.invocations_count == 3


@pytest.mark.asyncio
async def test_gateway_centralized_generation_tracking():
    """Verify LLMGateway.generate records usage in DB automatically."""
    gw = LLMGateway(provider_type="demo")
    gw_tenant = f"tenant-gw-{uuid.uuid4().hex[:8]}"
    res = await gw.generate(
        prompt="Synthesize 3-year loss history for artisan plumbing contractor",
        tenant_id=gw_tenant,
        agent_name="GatewayTestAgent",
        task_type="test_generation",
        record_usage=True,
    )
    assert res.tokens_in > 0
    assert res.tokens_out > 0

    with SessionLocal() as db:
        repo = LLMUsageRepository(db)
        requests = repo.get_requests(tenant_id=gw_tenant, limit=5)
        assert len(requests) >= 1
        latest = requests[0]
        assert latest.agent_name == "GatewayTestAgent"
        assert latest.task_type == "test_generation"
        assert latest.total_tokens == res.total_tokens
        assert latest.measurement_status == "locally_counted"
