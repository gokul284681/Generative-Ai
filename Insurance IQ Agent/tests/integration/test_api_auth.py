def test_system_health(client):
    response = client.get("/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app_name"] == "InsureIQ"
    assert "DEMO / POC — SYNTHETIC DATA ONLY" in data["notice"]


def test_database_health(client):
    response = client.get("/v1/health/db")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["tables_initialized"] is True
    assert data["tenants_count"] >= 2


def test_llm_gateway_health(client):
    response = client.get("/v1/health/llm")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("healthy", "degraded")
    assert data["provider"] in ("demo", "fake", "ollama", "deterministic_demo")


def test_login_successful(client):
    response = client.post(
        "/v1/auth/token",
        data={"username": "priya@insureiq.local", "password": "demo1234"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["tenant_id"] == "tenant-1"
    assert data["role_id"] == "account_manager"
    assert data["user_name"] == "Priya Sharma"


def test_login_invalid_password(client):
    response = client.post(
        "/v1/auth/token",
        data={"username": "priya@insureiq.local", "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_get_current_user_profile(client, priya_headers):
    response = client.get("/v1/me", headers=priya_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == "u-priya-1"
    assert data["email"] == "priya@insureiq.local"
    assert data["role_id"] == "account_manager"
    assert data["tenant_id"] == "tenant-1"


def test_get_profile_unauthorized(client):
    response = client.get("/v1/me")
    assert response.status_code == 401


def test_demo_switch_user(client):
    response = client.post(
        "/v1/auth/demo-switch",
        json={"persona": "raj", "tenant_id": "tenant-1"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role_id"] == "broker"
    assert data["user_name"] == "Raj Patel"
