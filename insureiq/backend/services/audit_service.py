"""Centralized Audit & Monitoring service."""

from __future__ import annotations

import json
import uuid
from typing import Any

from sqlalchemy.orm import Session

from ..database import AuditLog


def record_audit(
    db: Session,
    actor_id: str,
    actor_name: str,
    action: str,
    resource_type: str,
    resource_id: str,
    details: dict[str, Any] | None = None,
    actor_type: str = "human",
) -> AuditLog:
    entry = AuditLog(
        id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_id=actor_id,
        actor_name=actor_name,
        actor_type=actor_type,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details_json=json.dumps(details or {}),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
