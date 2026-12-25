import pytest
from app.services.telemetry.tracker import TelemetryTracker

def test_calculate_cost_exact():
    # 1,000,000 in tokens at $0.50/M + 1,000,000 out tokens at $1.50/M = $2.00
    res = TelemetryTracker.calculate_cost("fieldops-reasoner-v1", 1_000_000, 1_000_000)
    assert res["input_cost"] == 0.50
    assert res["output_cost"] == 1.50
    assert res["total_cost"] == 2.00

def test_calculate_cost_zero():
    res = TelemetryTracker.calculate_cost("fieldops-reasoner-v1", 0, 0)
    assert res["total_cost"] == 0.0

def test_calculate_cost_local_free():
    res = TelemetryTracker.calculate_cost("llama3-local", 5000, 2000)
    assert res["total_cost"] == 0.0
