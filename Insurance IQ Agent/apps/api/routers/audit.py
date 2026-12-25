from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from apps.api.routers.auth import get_current_user
from packages.core.logging import get_logger
from packages.db.models import User
from packages.db.repositories.audit_repo import AuditRepository
from packages.db.session import get_db

logger = get_logger("api.audit")
router = APIRouter(prefix="/v1/audit", tags=["Audit & Activity Lineage"])


class AuditEventResponse(BaseModel):
    id: str
    tenant_id: str
    user_id: str | None = None
    entity_name: str
    action: str
    payload: dict[str, Any] | None = None
    previous_hash: str | None = None
    hash: str
    created_at: str


class AuditChainVerificationResponse(BaseModel):
    tenant_id: str
    is_valid: bool
    total_events_checked: int
    latest_hash: str | None = None
    timestamp: str
    verification_algorithm: str = "SHA-256 Hash Chaining"


@router.get("/events", response_model=list[AuditEventResponse])
def get_audit_events(
    limit: int = Query(50, ge=1, le=200),
    entity: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve immutable audit events for the current tenant."""
    repo = AuditRepository(db)
    records = repo.get_events(tenant_id=current_user.tenant_id, limit=limit, entity_name=entity)
    return [
        AuditEventResponse(
            id=r.id,
            tenant_id=r.tenant_id,
            user_id=r.user_id,
            entity_name=r.entity_name,
            action=r.action,
            payload=r.payload,
            previous_hash=r.previous_hash,
            hash=r.hash,
            created_at=r.created_at.isoformat() if hasattr(r.created_at, "isoformat") else str(r.created_at),
        )
        for r in records
    ]


@router.get("/verify", response_model=AuditChainVerificationResponse)
def verify_audit_lineage(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Verify cryptographic SHA-256 hash chain integrity for the tenant's audit trail."""
    repo = AuditRepository(db)
    is_valid = repo.verify_audit_chain(tenant_id=current_user.tenant_id)
    events = repo.get_events(tenant_id=current_user.tenant_id, limit=1)
    latest_hash = events[0].hash if events else None

    return AuditChainVerificationResponse(
        tenant_id=current_user.tenant_id,
        is_valid=is_valid,
        total_events_checked=len(repo.get_events(tenant_id=current_user.tenant_id, limit=500)),
        latest_hash=latest_hash,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
