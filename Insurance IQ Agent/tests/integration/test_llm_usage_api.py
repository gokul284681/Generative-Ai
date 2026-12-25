from fastapi.testclient import TestClient


def test_usage_summary_unauthorized(client: TestClient):
    """Verify usage summary endpoint rejects unauthenticated requests."""
    res = client.get("/v1/llm/usage/summary")
    assert res.status_code == 401


def test_seed_baseline_and_retrieve_summary(client: TestClient, priya_headers):
    """Verify seeding baseline usage records and retrieving summary KPIs."""
    # Seed baseline
    seed_res = client.post("/v1/llm/usage/seed-baseline", headers=priya_headers)
    assert seed_res.status_code == 200
    seed_data = seed_res.json()
    assert seed_data["status"] in ("SUCCESS", "ALREADY_SEEDED")

    # Retrieve summary
    res = client.get("/v1/llm/usage/summary", headers=priya_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["tenant_id"] == "tenant-1"
    assert data["total_tokens"] > 0
    assert data["total_calls"] > 0
    assert data["average_tokens_per_call"] > 0
    assert "measurement_status_breakdown" in data
    assert "pricing_notice" in data


def test_get_usage_requests_pagination_and_filters(client: TestClient, priya_headers):
    """Verify request telemetry log retrieval and filters."""
    res = client.get("/v1/llm/usage/requests?limit=10&offset=0", headers=priya_headers)
    assert res.status_code == 200
    items = res.json()
    assert isinstance(items, list)
    assert len(items) > 0

    first = items[0]
    assert "request_id" in first
    assert "agent_name" in first
    assert "prompt_tokens" in first
    assert "completion_tokens" in first
    assert "total_tokens" in first
    assert "measurement_status" in first
    assert "token_counting_method" in first
    assert "estimated_cost_usd" in first


def test_get_agent_and_model_usage(client: TestClient, priya_headers):
    """Verify agent and model grouping aggregations."""
    # Agents
    res_agents = client.get("/v1/llm/usage/agents", headers=priya_headers)
    assert res_agents.status_code == 200
    agents = res_agents.json()
    assert isinstance(agents, list)
    assert len(agents) > 0
    assert "agent_name" in agents[0]
    assert "total_tokens" in agents[0]

    # Models
    res_models = client.get("/v1/llm/usage/models", headers=priya_headers)
    assert res_models.status_code == 200
    models = res_models.json()
    assert isinstance(models, list)
    assert len(models) > 0
    assert "model_name" in models[0]


def test_get_pricing_rate_cards(client: TestClient, priya_headers):
    """Verify configured model pricing rate cards."""
    res = client.get("/v1/llm/usage/pricing", headers=priya_headers)
    assert res.status_code == 200
    rate_cards = res.json()
    assert isinstance(rate_cards, list)
    assert len(rate_cards) >= 1
    # Check that free local inference rate cards are present
    model_names = [rc["model_name"] for rc in rate_cards]
    assert any("llama" in m or "*" in m for m in model_names)


def test_multi_tenant_usage_isolation(client: TestClient, priya_headers, priya2_headers):
    """Verify tenant isolation on token metrics: tenant-2 cannot see tenant-1 records."""
    # Fetch summary for tenant-1 (seeded)
    t1_res = client.get("/v1/llm/usage/summary", headers=priya_headers)
    assert t1_res.status_code == 200
    t1_data = t1_res.json()
    assert t1_data["total_calls"] > 0

    # Fetch summary for tenant-2 (empty before seeding)
    t2_res = client.get("/v1/llm/usage/summary", headers=priya2_headers)
    assert t2_res.status_code == 200
    t2_data = t2_res.json()
    assert t2_data["tenant_id"] == "tenant-2"
    # Should not include tenant-1's records
    t2_requests = client.get("/v1/llm/usage/requests", headers=priya2_headers).json()
    for req in t2_requests:
        assert req["tenant_id"] == "tenant-2"


def test_carrier_rag_returns_token_metrics(client: TestClient, priya_headers):
    """Verify Carrier RAG query endpoint returns measured RAG token metrics."""
    res = client.post(
        "/v1/carriers/query",
        json={"query": "What are Northwind Mutual vehicle fleet limits for commercial auto?"},
        headers=priya_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert "rag_token_metrics" in data
    metrics = data["rag_token_metrics"]
    assert metrics is not None
    assert metrics["query_tokens"] > 0
    assert metrics["context_tokens"] > 0
    assert metrics["total_tokens"] > 0
    assert metrics["token_counting_method"] == "character_heuristic"
    assert metrics["measurement_status"] == "locally_counted"


def test_carrier_rag_abstention_returns_token_metrics(client: TestClient, priya_headers):
    """Verify Carrier RAG out-of-scope query measures abstention tokens."""
    res = client.post(
        "/v1/carriers/query",
        json={"query": "What is carrier appetite for deep-sea diving risk?"},
        headers=priya_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["should_abstain"] is True
    assert "rag_token_metrics" in data
    assert data["rag_token_metrics"]["total_tokens"] > 0


def test_evaluation_metrics_includes_token_efficiency(client: TestClient):
    """Verify Evaluation Lab metrics response includes token efficiency summary."""
    res = client.get("/v1/evaluations/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "token_efficiency" in data
    eff = data["token_efficiency"]
    assert eff is not None
    assert eff["cases_evaluated"] == 62
    assert eff["total_tokens"] > 0
    assert eff["estimated_cost_usd"] == 0.00
    assert eff["measurement_status"] == "locally_counted"
