from enum import Enum
from typing import Optional, List
from fastapi import Header, HTTPException, Security, status
from pydantic import BaseModel

class UserRole(str, Enum):
    ADMIN = "admin"
    ENGINEER = "forward_deployed_engineer"
    OPERATIONS_REVIEWER = "operations_reviewer"
    AUDITOR = "auditor"
    READ_ONLY = "read_only"

class CurrentUser(BaseModel):
    user_id: str
    username: str
    role: UserRole
    tenant_id: str = "tenant_fieldops_primary"
    permissions: List[str]

ROLE_PERMISSIONS = {
    UserRole.ADMIN: ["read", "write", "execute", "review", "approve", "sync_erp", "diagnostics", "admin"],
    UserRole.ENGINEER: ["read", "write", "execute", "review", "approve", "sync_erp", "diagnostics"],
    UserRole.OPERATIONS_REVIEWER: ["read", "review", "approve", "sync_erp"],
    UserRole.AUDITOR: ["read", "audit_read"],
    UserRole.READ_ONLY: ["read"]
}

DEFAULT_ACTOR = CurrentUser(
    user_id="usr_fde_01",
    username="lead_forward_engineer",
    role=UserRole.ENGINEER,
    tenant_id="tenant_fieldops_primary",
    permissions=ROLE_PERMISSIONS[UserRole.ENGINEER]
)

def get_current_user(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    x_role: Optional[str] = Header(None, alias="X-User-Role")
) -> CurrentUser:
    if x_role:
        try:
            role_enum = UserRole(x_role)
            return CurrentUser(
                user_id=f"usr_{role_enum.value}",
                username=f"{role_enum.value}_user",
                role=role_enum,
                tenant_id="tenant_fieldops_primary",
                permissions=ROLE_PERMISSIONS.get(role_enum, ["read"])
            )
        except ValueError:
            pass
    return DEFAULT_ACTOR

def require_permission(permission: str):
    def dependency(user: CurrentUser = Security(get_current_user)):
        if permission not in user.permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: action requires '{permission}' privilege."
            )
        return user
    return dependency
