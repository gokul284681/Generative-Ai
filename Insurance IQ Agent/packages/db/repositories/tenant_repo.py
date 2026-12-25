import uuid

from sqlalchemy.orm import Session

from packages.core.exceptions import AuthenticationError, TenantIsolationError
from packages.core.logging import get_logger
from packages.core.security import verify_password
from packages.db.models import Incident, Tenant, User

logger = get_logger("tenant.repo")


class TenantRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_tenant(self, tenant_id: str) -> Tenant | None:
        return self.db.query(Tenant).filter(Tenant.id == tenant_id).first()

    def authenticate_user(self, email: str, plain_password: str) -> User:
        user = self.db.query(User).filter(User.email == email, User.is_active.is_(True)).first()
        if not user or not verify_password(plain_password, user.hashed_password):
            raise AuthenticationError("Invalid email or password")
        return user

    def validate_tenant_access(self, target_tenant_id: str, current_tenant_id: str) -> None:
        """Enforce strict tenant isolation. Prohibit cross-tenant data access."""
        if target_tenant_id != current_tenant_id:
            logger.error(
                "tenant_isolation_breach_prevented",
                target_tenant=target_tenant_id,
                current_tenant=current_tenant_id,
            )
            # Record security incident
            incident = Incident(
                id=f"inc-{uuid.uuid4().hex[:12]}",
                tenant_id=current_tenant_id,
                severity="CRITICAL",
                category="SECURITY_VIOLATION",
                description=f"Attempted cross-tenant access to tenant {target_tenant_id} from {current_tenant_id}",
                resolved=False,
            )
            self.db.add(incident)
            self.db.commit()
            raise TenantIsolationError(
                f"Unauthorized cross-tenant access: target {target_tenant_id} does not match active tenant {current_tenant_id}"
            )
