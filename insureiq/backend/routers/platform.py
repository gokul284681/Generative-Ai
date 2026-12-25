"""Notifications, Audit Trail, Administration & System Health routes."""

from __future__ import annotations

import json
import httpx
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..config import settings
from ..database import AuditLog, NotificationItem, User, get_db
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus

router = APIRouter(prefix="/platform", tags=["Platform & Governance"])


@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rows = db.query(NotificationItem).order_by(NotificationItem.created_at.desc()).all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "severity": n.severity,
            "character_name": n.character_name,
            "is_read": n.is_read,
            "link_route": n.link_route,
            "created_at": n.created_at.isoformat() if n.created_at else "",
        }
        for n in rows
    ]


@router.patch("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    n = db.query(NotificationItem).filter(NotificationItem.id == notif_id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"id": notif_id, "is_read": True}


@router.get("/audit")
def list_audit_logs(limit: int = 100, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": a.id,
            "actor_id": a.actor_id,
            "actor_name": a.actor_name,
            "actor_type": a.actor_type,
            "action": a.action,
            "resource_type": a.resource_type,
            "resource_id": a.resource_id,
            "details": json.loads(a.details_json or "{}"),
            "created_at": a.created_at.isoformat() if a.created_at else "",
        }
        for a in rows
    ]


@router.get("/events/recent")
def recent_character_events(_: User = Depends(get_current_user)):
    return event_bus.recent()


@router.get("/admin/status")
async def admin_system_status(_: User = Depends(get_current_user)):
    ollama_reachable = False
    try:
        async with httpx.AsyncClient(timeout=1.2) as client:
            r = await client.get(f"{settings.ollama_base_url}/api/tags")
            ollama_reachable = r.status_code == 200
    except Exception:
        ollama_reachable = False

    return {
        "database_backend": "postgresql" if settings.database_url.startswith("postgres") else "sqlite_local",
        "ai_provider": settings.ai_provider,
        "ollama_base_url": settings.ollama_base_url,
        "ollama_model": settings.ollama_model,
        "ollama_reachable": ollama_reachable,
        "gemini_configured": bool(settings.gemini_api_key),
        "storage_dir": str(settings.storage_dir),
        "guardrail_human_approval_enforced": True,
    }
