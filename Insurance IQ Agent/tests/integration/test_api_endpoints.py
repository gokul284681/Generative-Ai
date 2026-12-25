from fastapi.testclient import TestClient

from apps.api.main import app

client = TestClient(app)


def test_carrier_guides_list():
    """Verify listing approved carrier guides returns all 6 carriers."""
    response = client.get("/v1/carriers/guides")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 6
    carrier_names = {c["carrier_name"] for c in data}
    assert "Northwind Mutual" in carrier_names
    assert "Pinecrest Casualty" in carrier_names
    assert "Harbor Shield" in carrier_names
    assert "Summit Mutual" in carrier_names
    assert "BlueRidge Insurance" in carrier_names
    assert "Orion Specialty" in carrier_names


def test_carrier_rag_grounded_query():
    """Verify RAG query returns grounded answer with citations."""
    response = client.post(
        "/v1/carriers/query",
        json={
            "query": "What is Northwind Mutual maximum annual revenue limit?",
            "carrier_name": "Northwind Mutual",
            "top_k": 3,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["should_abstain"] is False
    assert len(data["citations"]) > 0
    assert "Northwind Mutual" in data["answer"]
    assert "$50,000,000" in data["answer"]


def test_carrier_rag_explicit_abstention_example_b():
    """
    Verify Example B: Out-of-scope query without supporting evidence
    explicitly abstains rather than hallucinating answers.
    """
    response = client.post(
        "/v1/carriers/query",
        json={
            "query": "Which carrier writes commercial aviation hull coverage for private corporate jets?",
            "top_k": 3,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["should_abstain"] is True
    assert "Insufficient evidence" in data["answer"]
    assert data["abstention_reason"] is not None
    assert len(data["citations"]) == 0


def test_placement_submissions_list():
    """Verify submissions are listed with exposures and candidate recommendations."""
    response = client.get("/v1/placement/submissions")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 8  # 8 synthetic client submissions
    sub1 = next(s for s in data if s["id"] == "sub-01")
    assert sub1["client_name"] == "Apex Precision Logistics Inc."
    assert len(sub1["recommendations"]) == 6
    # Northwind is eligible for Apex Precision Logistics
    northwind = next(r for r in sub1["recommendations"] if r["carrier_name"] == "Northwind Mutual")
    assert northwind["status"] == "ELIGIBLE"
    assert northwind["rank"] == 1


def test_placement_hard_exclusion_enforcement():
    """Verify deterministic hard exclusion blocks ineligible carriers without LLM override."""
    # SUB-03 is Trans-Continental Interstate Haulers (850 mile long-haul trucking)
    response = client.get("/v1/placement/submissions/sub-03")
    assert response.status_code == 200
    data = response.json()
    pinecrest = next(r for r in data["recommendations"] if r["carrier_name"] == "Pinecrest Casualty")
    assert pinecrest["status"] == "INELIGIBLE"
    assert any("250-mile" in he or "exceeds" in he for he in pinecrest["hard_exclusions"])


def test_placement_human_approval_gate():
    """Verify human broker approval gate registers approval and enforces BR-03."""
    response = client.post(
        "/v1/placement/submissions/sub-01/approve",
        json={"reviewer_id": "u-raj-1", "notes": "Approved for marketing package generation"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "APPROVED"
    assert data["approved_by"] == "u-raj-1"
    assert "BR-03" in data["compliance_notice"]


def test_evaluation_metrics():
    """Verify evaluation metrics return denominators, dataset version, and unmeasured labels."""
    response = client.get("/v1/evaluations/metrics")
    assert response.status_code == 200
    data = response.json()
    assert data["dataset_version"] == "v1.0-synthetic-seed42"
    assert data["total_metrics_count"] > 5
    assert data["measured_count"] > 0
    # Check that unmeasured metrics are explicitly marked as NOT_RUN or NA with reasons
    unmeasured = [m for m in data["metrics"] if m["status"] in ("NOT_RUN", "NA")]
    assert len(unmeasured) > 0
    for m in unmeasured:
        assert m["reason"] is not None


def test_llm_gateway_health_endpoint():
    """Verify /v1/health/llm reports local Ollama with zero mandatory API key and active fallback."""
    response = client.get("/v1/health/llm")
    assert response.status_code == 200
    data = response.json()
    assert data["provider"] == "ollama"
    assert data["requires_api_key"] is False
    assert data["hosted_provider_enabled"] is False
    assert data["fallback_provider"] == "deterministic_demo"
    assert isinstance(data["available_models"], list)
    assert data["status"] in ("healthy", "degraded")
