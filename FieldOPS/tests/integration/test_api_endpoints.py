import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_live():
    res = client.get("/health/live")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "LIVE"
    assert "version" in data

def test_health_ready():
    res = client.get("/health/ready")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "READY"
    assert data["database"] == "CONNECTED"

def test_list_problems():
    res = client.get("/api/v1/problems")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) >= 1

def test_mock_erp_records():
    res = client.get("/api/v1/mock-erp/records")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)

def test_telemetry_summary():
    res = client.get("/api/v1/telemetry/summary")
    assert res.status_code == 200
    data = res.json()
    assert "total_tokens" in data
    assert "total_cost_usd" in data
