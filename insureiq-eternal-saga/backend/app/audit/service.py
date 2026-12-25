from __future__ import annotations

import uuid
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.domain import AuditEvent


def record_audit_event(
    db: Session,
    *,
    tenant_id: str,
    event_type: str,
    resource_type: str,
    resource_id: str,
    action: str,
    actor_user_id: Optional[str] = None,
    actor_email: str = "system",
    correlation_id: Optional[str] = None,
    before: Optional[dict[str, Any]] = None,
    after: Optional[dict[str, Any]] = None,
    evidence_ref: str = "",
    ip_address: str = "",
) -> AuditEvent:
    """Append an immutable audit record. Never mutates or deletes prior audit entries."""
    evt = AuditEvent(
        tenant_id=tenant_id,
        correlation_id=correlation_id or str(uuid.uuid4()),
        actor_user_id=actor_user_id,
        actor_email=actor_email,
        event_type=event_type,
        resource_type=resource_type,
        resource_id=resource_id,
        action=action,
        before_json=before,
        after_json=after,
        evidence_ref=evidence_ref,
        ip_address=ip_address,
    )
    db.add(evt)
    return evt
