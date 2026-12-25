import pytest
from fastapi.testclient import TestClient

from apps.api.main import app
from packages.core.security import create_access_token
from packages.db.session import init_db

# Ensure database is initialized with seed data
init_db()


@pytest.fixture(scope="session")
def client():
    """FastAPI TestClient fixture."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def priya_token():
    """JWT token for Priya (tenant-1, account_manager)."""
    return create_access_token(
        data={"sub": "u-priya-1", "tenant_id": "tenant-1", "role_id": "account_manager"}
    )


@pytest.fixture(scope="session")
def priya_headers(priya_token):
    return {"Authorization": f"Bearer {priya_token}"}


@pytest.fixture(scope="session")
def raj_token():
    """JWT token for Raj (tenant-1, broker)."""
    return create_access_token(
        data={"sub": "u-raj-1", "tenant_id": "tenant-1", "role_id": "broker"}
    )


@pytest.fixture(scope="session")
def raj_headers(raj_token):
    return {"Authorization": f"Bearer {raj_token}"}


@pytest.fixture(scope="session")
def dana_token():
    """JWT token for Dana (tenant-1, compliance_reviewer)."""
    return create_access_token(
        data={"sub": "u-dana-1", "tenant_id": "tenant-1", "role_id": "compliance_reviewer"}
    )


@pytest.fixture(scope="session")
def dana_headers(dana_token):
    return {"Authorization": f"Bearer {dana_token}"}


@pytest.fixture(scope="session")
def priya2_token():
    """JWT token for Priya (tenant-2, account_manager) - for cross-tenant isolation testing."""
    return create_access_token(
        data={"sub": "u-priya-2", "tenant_id": "tenant-2", "role_id": "account_manager"}
    )


@pytest.fixture(scope="session")
def priya2_headers(priya2_token):
    return {"Authorization": f"Bearer {priya2_token}"}
