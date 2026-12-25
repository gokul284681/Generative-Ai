"""Authentication, user profile, and RBAC routes."""

from __future__ import annotations

import json
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import create_access_token, get_current_user, require_roles, verify_password
from ..services.event_bus import event_bus

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    email: str
    password: str


class PreferencesUpdate(BaseModel):
    theme: str | None = None
    reduced_motion: bool | None = None
    character_companions: bool | None = None


@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account disabled")

    token = create_access_token(user)
    record_audit(db, user.id, user.full_name, "user_login", "session", user.id, {"role": user.role})
    event_bus.publish_sync(
        "user_logged_in",
        "Mickey Mouse",
        "welcome",
        f"Welcome back, {user.full_name}! Mickey has prepared your {user.role.replace('_', ' ')} workspace.",
        {"user_id": user.id},
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "department": user.department,
            "xp": user.xp,
            "level": user.level,
            "preferences": json.loads(user.preferences_json or "{}"),
        },
    }


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department": user.department,
        "xp": user.xp,
        "level": user.level,
        "preferences": json.loads(user.preferences_json or "{}"),
    }


@router.patch("/me/preferences")
def update_preferences(body: PreferencesUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = json.loads(user.preferences_json or "{}")
    if body.theme is not None:
        prefs["theme"] = body.theme
    if body.reduced_motion is not None:
        prefs["reduced_motion"] = body.reduced_motion
    if body.character_companions is not None:
        prefs["character_companions"] = body.character_companions
    user.preferences_json = json.dumps(prefs)
    db.commit()
    return {"preferences": prefs}


@router.get("/users")
def list_users(user: User = Depends(require_roles("admin", "auditor")), db: Session = Depends(get_db)):
    rows = db.query(User).order_by(User.full_name).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "department": u.department,
            "is_active": u.is_active,
            "xp": u.xp,
            "level": u.level,
        }
        for u in rows
    ]
