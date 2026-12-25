from datetime import timedelta

import pytest

from packages.core.exceptions import AuthenticationError
from packages.core.security import (
    compute_audit_hash,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_hashing():
    plain = "SuperSecret123!"
    hashed = hash_password(plain)
    assert hashed != plain
    assert verify_password(plain, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_token_lifecycle():
    data = {"sub": "u-user-123", "tenant_id": "tenant-1", "role_id": "broker"}
    token = create_access_token(data)
    decoded = decode_access_token(token)

    assert decoded["sub"] == "u-user-123"
    assert decoded["tenant_id"] == "tenant-1"
    assert decoded["role_id"] == "broker"
    assert "exp" in decoded


def test_jwt_expired_token():
    data = {"sub": "u-expired-user", "tenant_id": "tenant-1", "role_id": "admin"}
    token = create_access_token(data, expires_delta=timedelta(seconds=-10))

    with pytest.raises(AuthenticationError, match="Token has expired"):
        decode_access_token(token)


def test_jwt_invalid_token():
    with pytest.raises(AuthenticationError, match="Invalid authentication token"):
        decode_access_token("completely-invalid-jwt-token-string")


def test_audit_hash_chain_genesis_and_chaining():
    ts1 = "2026-10-20T10:00:00Z"
    payload1 = {"document_id": "doc-001", "action": "UPLOAD"}
    hash1 = compute_audit_hash(
        prev_hash=None,
        tenant_id="tenant-1",
        entity_name="Document",
        action="UPLOAD",
        payload=payload1,
        timestamp=ts1,
    )
    assert len(hash1) == 64  # SHA-256 length

    ts2 = "2026-10-20T10:05:00Z"
    payload2 = {"document_id": "doc-001", "claims_extracted": 12}
    hash2 = compute_audit_hash(
        prev_hash=hash1,
        tenant_id="tenant-1",
        entity_name="Document",
        action="EXTRACT",
        payload=payload2,
        timestamp=ts2,
    )
    assert len(hash2) == 64
    assert hash1 != hash2

    # Tampering test: changing payload produces completely different hash
    tampered_payload = {"document_id": "doc-001", "claims_extracted": 999}
    tampered_hash = compute_audit_hash(
        prev_hash=hash1,
        tenant_id="tenant-1",
        entity_name="Document",
        action="EXTRACT",
        payload=tampered_payload,
        timestamp=ts2,
    )
    assert tampered_hash != hash2
