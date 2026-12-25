import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_ai_benchmark_evaluation():
    res = client.post("/api/v1/evaluations/run", json={"dataset_name": "operations_golden_benchmark"})
    assert res.status_code == 201
    data = res.json()
    assert data["total_samples"] >= 5
    assert data["recall_at_k"] >= 0.70
    assert data["faithfulness_score"] >= 0.75
    assert data["citation_accuracy"] >= 0.75
    assert "latency_p50_ms" in data
    assert "quality_gate_passed" in data
