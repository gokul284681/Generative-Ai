import pytest
from backend.services.pricing_matrix import calculate_model_cost
from backend.services.token_cost_service import TokenCostService

def test_pricing_calculation():
    # 1,000,000 input tokens at $2.50, 1,000,000 output at $10.00
    cost = calculate_model_cost("gpt-4o", 1_000_000, 1_000_000)
    assert cost["input_cost"] == 2.50
    assert cost["output_cost"] == 10.00
    assert cost["total_cost"] == 12.50

def test_token_cost_recording_and_summary(db_session):
    record = TokenCostService.record_model_call(
        db=db_session,
        request_id="req_test_01",
        workflow_stage="EXTRACTING",
        provider="OpenAI",
        model="gpt-4o",
        input_tokens=1000,
        output_tokens=200,
        duration_ms=85.0
    )
    assert record.id is not None
    assert record.total_tokens == 1200
    assert record.total_cost > 0.0

    summary = TokenCostService.get_summary(db_session)
    assert summary["total_calls"] >= 1
    assert summary["total_input_tokens"] >= 1000
    assert summary["total_output_tokens"] >= 200
    assert "gpt-4o" in summary["cost_by_model"]
