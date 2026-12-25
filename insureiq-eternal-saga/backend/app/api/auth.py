from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.core.database import get_db
from app.core.security import (
    compute_totp,
    create_access_token,
    decode_access_token,
    generate_totp_secret,
    get_current_user,
    rate_limiter,
    verify_password,
    verify_totp,
)
from app.models.domain import User, Workspace

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=180)
    password: str = Field(..., min_length=1, max_length=200)
    remember_me: bool = False


class MfaVerifyRequest(BaseModel):
    challenge_token: str
    code: str = Field(..., min_length=6, max_length=6)


class ForgotPasswordRequest(BaseModel):
    email: str


class PreferencesUpdateRequest(BaseModel):
    experience_mode: Optional[str] = None
    theme: Optional[str] = None
    quality_profile: Optional[str] = None
    sound_enabled: Optional[bool] = None
    reduced_motion: Optional[bool] = None


def _user_summary(user: User) -> dict:
    return {
        "id": user.id,
        "tenant_id": user.tenant_id,
        "workspace_id": user.workspace_id,
        "email": user.email,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role_name,
        "mfa_enabled": user.mfa_enabled,
        "preferences": user.preferences_json or {},
    }


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(f"login:{client_ip}")

    ident = payload.identifier.strip().lower()
    user = (
        db.query(User)
        .filter((User.email == ident) | (User.username == ident))
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please verify your identifier and password.",
        )
    if user.is_locked:
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account is temporarily locked due to repeated failed attempts. Contact Governance Admin.",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled.")

    if not verify_password(payload.password, user.password_hash):
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= 8:
            user.is_locked = True
        record_audit_event(
            db,
            tenant_id=user.tenant_id,
            actor_user_id=user.id,
            actor_email=user.email,
            event_type="auth.login_failed",
            resource_type="user",
            resource_id=user.id,
            action="login_rejected",
            ip_address=client_ip,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please verify your identifier and password.",
        )

    user.failed_login_attempts = 0

    if user.mfa_enabled and user.mfa_secret:
        challenge_token = create_access_token(
            {"sub": user.id, "tenant_id": user.tenant_id, "mfa_pending": True},
            expires_minutes=10,
        )
        db.commit()
        return {
            "status": "mfa_required",
            "mfa_required": True,
            "challenge_token": challenge_token,
            "message": "Multi-factor authentication code required to open the Royal Gateway.",
        }

    user.last_login_at = datetime.now(timezone.utc)
    expires = 60 * 24 * 7 if payload.remember_me else None
    token = create_access_token(
        {"sub": user.id, "tenant_id": user.tenant_id, "role": user.role_name},
        expires_minutes=expires,
    )
    record_audit_event(
        db,
        tenant_id=user.tenant_id,
        actor_user_id=user.id,
        actor_email=user.email,
        event_type="auth.login_success",
        resource_type="user",
        resource_id=user.id,
        action="login",
        ip_address=client_ip,
    )
    db.commit()
    return {
        "status": "authenticated",
        "mfa_required": False,
        "access_token": token,
        "token_type": "bearer",
        "user": _user_summary(user),
    }


@router.post("/mfa/verify")
def verify_mfa(payload: MfaVerifyRequest, request: Request, db: Session = Depends(get_db)):
    decoded = decode_access_token(payload.challenge_token)
    if not decoded.get("mfa_pending"):
        raise HTTPException(status_code=400, detail="Invalid MFA challenge token.")
    user = db.query(User).filter(User.id == decoded.get("sub")).first()
    if not user or not user.mfa_secret:
        raise HTTPException(status_code=401, detail="MFA session invalid.")
    if not verify_totp(user.mfa_secret, payload.code):
        raise HTTPException(status_code=401, detail="Invalid MFA verification code.")

    user.last_login_at = datetime.now(timezone.utc)
    token = create_access_token({"sub": user.id, "tenant_id": user.tenant_id, "role": user.role_name})
    record_audit_event(
        db,
        tenant_id=user.tenant_id,
        actor_user_id=user.id,
        actor_email=user.email,
        event_type="auth.mfa_verified",
        resource_type="user",
        resource_id=user.id,
        action="mfa_login",
        ip_address=request.client.host if request.client else "",
    )
    db.commit()
    return {
        "status": "authenticated",
        "access_token": token,
        "token_type": "bearer",
        "user": _user_summary(user),
    }


@router.post("/mfa/setup")
def setup_mfa(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    secret = generate_totp_secret()
    current_user.mfa_secret = secret
    current_user.mfa_enabled = True
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="auth.mfa_enabled",
        resource_type="user",
        resource_id=current_user.id,
        action="enable_mfa",
    )
    db.commit()
    return {
        "mfa_enabled": True,
        "secret": secret,
        "current_totp_preview": compute_totp(secret),
        "otpauth_uri": f"otpauth://totp/INSUREIQ:{current_user.email}?secret={secret}&issuer=INSUREIQ",
    }


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    # Intentionally returns a generic response to prevent account enumeration
    return {
        "accepted": True,
        "message": "If an active account matches that email, password recovery instructions have been queued by Governance Security.",
    }


@router.get("/me")
def me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workspaces = db.query(Workspace).filter(Workspace.tenant_id == current_user.tenant_id).all()
    return {
        "user": _user_summary(current_user),
        "workspaces": [
            {"id": w.id, "name": w.name, "code": w.code, "is_demo": w.is_demo}
            for w in workspaces
        ],
    }


@router.patch("/preferences")
def update_preferences(
    payload: PreferencesUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = dict(current_user.preferences_json or {})
    for k, v in payload.model_dump(exclude_none=True).items():
        prefs[k] = v
    current_user.preferences_json = prefs
    db.commit()
    return {"preferences": prefs}
