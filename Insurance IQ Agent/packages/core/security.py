import hashlib
import json
from contextvars import ContextVar
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt

from packages.core.config import settings
from packages.core.exceptions import AuthenticationError

# Context variables for request-scoped tenant and user isolation
current_tenant_id: ContextVar[str | None] = ContextVar("current_tenant_id", default=None)
current_user_id: ContextVar[str | None] = ContextVar("current_user_id", default=None)
current_user_role: ContextVar[str | None] = ContextVar("current_user_role", default=None)


def hash_password(password: str) -> str:
    """Hash a plaintext password with bcrypt."""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its bcrypt hash."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(data: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    """Create a signed JWT access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a JWT access token."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Token has expired")
    except jwt.InvalidTokenError:
        raise AuthenticationError("Invalid authentication token")


def compute_audit_hash(
    prev_hash: str | None,
    tenant_id: str,
    entity_name: str,
    action: str,
    payload: dict[str, Any],
    timestamp: str,
) -> str:
    """
    Compute a SHA-256 tamper-evident hash chaining the previous audit event
    with current event metadata and payload.
    """
    serialized_payload = json.dumps(payload, sort_keys=True, default=str)
    raw = f"{prev_hash or 'GENESIS'}:{tenant_id}:{entity_name}:{action}:{timestamp}:{serialized_payload}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()
