import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import desc
from sqlalchemy.orm import Session

from packages.core.logging import get_logger
from packages.core.security import compute_audit_hash
from packages.db.models import AuditLog, Incident

logger = get_logger("audit.repo")


class AuditRepository:
    def __init__(self, db: Session):
        self.db = db

    def record_event(
        self,
        tenant_id: str,
        user_id: str | None,
        entity_name: str,
        action: str,
        payload: dict[str, Any],
    ) -> AuditLog:
        """
        Record an immutable audit log entry chained to the previous record's SHA-256 hash.
        """
        now_iso = datetime.now(timezone.utc).isoformat()

        # Find latest audit entry for hash chaining
        last_entry = (
            self.db.query(AuditLog)
            .filter(AuditLog.tenant_id == tenant_id)
            .order_by(desc(AuditLog.created_at))
            .first()
        )
        prev_hash = last_entry.hash if last_entry else None

        current_hash = compute_audit_hash(
            prev_hash=prev_hash,
            tenant_id=tenant_id,
            entity_name=entity_name,
            action=action,
            payload=payload,
            timestamp=now_iso,
        )

        entry = AuditLog(
            id=f"audit-{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            user_id=user_id,
            entity_name=entity_name,
            action=action,
            payload=payload,
            previous_hash=prev_hash,
            hash=current_hash,
        )
        self.db.add(entry)
        self.db.commit()
        self.db.refresh(entry)
        return entry

    def get_events(
        self, tenant_id: str, limit: int = 100, entity_name: str | None = None
    ) -> list[AuditLog]:
        query = (
            self.db.query(AuditLog)
            .filter(AuditLog.tenant_id == tenant_id)
            .order_by(desc(AuditLog.created_at))
        )
        if entity_name:
            query = query.filter(AuditLog.entity_name == entity_name)
        return query.limit(limit).all()

    def verify_audit_chain(self, tenant_id: str) -> bool:
        """
        Verify the mathematical integrity of the SHA-256 hash chain for a tenant.
        Returns True if 100% intact, False if tampering is detected.
        """
        records = (
            self.db.query(AuditLog)
            .filter(AuditLog.tenant_id == tenant_id)
            .order_by(AuditLog.created_at.asc())
            .all()
        )
        if not records:
            return True

        expected_prev_hash: str | None = None
        for record in records:
            if record.previous_hash != expected_prev_hash:
                logger.error(
                    "audit_hash_chain_broken_previous_mismatch",
                    record_id=record.id,
                    expected=expected_prev_hash,
                    actual=record.previous_hash,
                )
                self._record_tamper_incident(tenant_id, record.id, "Previous hash mismatch")
                return False

            # Verify current hash recomputation
            ts_str = record.created_at.isoformat()
            recalculated = compute_audit_hash(
                prev_hash=record.previous_hash,
                tenant_id=record.tenant_id,
                entity_name=record.entity_name,
                action=record.action,
                payload=record.payload,
                timestamp=ts_str,
            )
            if recalculated != record.hash:
                logger.error(
                    "audit_hash_chain_broken_payload_tampered",
                    record_id=record.id,
                    expected=record.hash,
                    actual=recalculated,
                )
                self._record_tamper_incident(tenant_id, record.id, "Payload hash mismatch")
                return False

            expected_prev_hash = record.hash

        return True

    def _record_tamper_incident(self, tenant_id: str, record_id: str, reason: str) -> None:
        incident = Incident(
            id=f"inc-{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            severity="CRITICAL",
            category="INTEGRITY_FAIL",
            description=f"Audit chain verification failure on record {record_id}: {reason}",
            resolved=False,
        )
        self.db.add(incident)
        self.db.commit()
