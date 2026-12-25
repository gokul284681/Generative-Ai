import time
import uuid
import datetime
from typing import Dict, Any, Tuple
from sqlalchemy.orm import Session
from backend.models.integration import MockErpRecord, IntegrationSyncEvent
from backend.models.telemetry import AuditEvent

class SystemIntegrationService:
    @staticmethod
    def sync_to_mock_erp(
        db: Session,
        execution_id: str,
        document_id: str,
        entity_type: str,
        external_reference: str,
        payload: Dict[str, Any],
        idempotency_key: str
    ) -> Tuple[bool, Dict[str, Any], int]:
        """
        Synchronizes extracted and verified payload to the mock ERP system.
        Enforces idempotency, records integration audit events, and returns transaction receipt.
        """
        t0 = time.time()
        endpoint = f"/api/v1/integrations/mock-erp/entities/{entity_type.lower()}"

        # 1. Idempotency Check
        existing = db.query(MockErpRecord).filter(
            MockErpRecord.idempotency_key == idempotency_key
        ).first()

        if existing:
            duration_ms = round((time.time() - t0) * 1000 + 15.0, 2)
            response_payload = {
                "status": "ALREADY_COMMITTED",
                "erp_transaction_id": existing.id,
                "external_reference": existing.external_reference,
                "committed_at": existing.created_at.isoformat(),
                "message": f"Idempotent response: Record '{external_reference}' was already synced to ERP."
            }
            # Record audit event
            SystemIntegrationService._record_event(
                db, execution_id, document_id, endpoint, "POST",
                {"idempotency_key": idempotency_key, "payload": payload},
                200, response_payload, duration_ms
            )
            return True, response_payload, 200

        # 2. Schema / Field Contract Validation
        if not external_reference:
            duration_ms = round((time.time() - t0) * 1000 + 10.0, 2)
            err_payload = {
                "status": "VALIDATION_ERROR",
                "error": "external_reference is mandatory for ERP sync"
            }
            SystemIntegrationService._record_event(
                db, execution_id, document_id, endpoint, "POST",
                payload, 422, err_payload, duration_ms
            )
            return False, err_payload, 422

        # 3. Simulate ERP Transaction Commit
        new_record = MockErpRecord(
            id=str(uuid.uuid4()),
            entity_type=entity_type.upper(),
            external_reference=external_reference,
            payload=payload,
            idempotency_key=idempotency_key,
            sync_status="COMMITTED",
            created_at=datetime.datetime.utcnow()
        )
        db.add(new_record)
        db.commit()
        db.refresh(new_record)

        duration_ms = round((time.time() - t0) * 1000 + 45.0, 2)
        response_payload = {
            "status": "COMMITTED",
            "erp_transaction_id": new_record.id,
            "external_reference": new_record.external_reference,
            "committed_at": new_record.created_at.isoformat(),
            "message": f"Successfully synchronized {entity_type} '{external_reference}' into ERP system of record."
        }

        SystemIntegrationService._record_event(
            db, execution_id, document_id, endpoint, "POST",
            {"idempotency_key": idempotency_key, "payload": payload},
            201, response_payload, duration_ms
        )

        return True, response_payload, 201

    @staticmethod
    def _record_event(
        db: Session,
        execution_id: str,
        document_id: str,
        endpoint: str,
        method: str,
        req_payload: Dict[str, Any],
        status_code: int,
        resp_payload: Dict[str, Any],
        duration_ms: float
    ):
        event = IntegrationSyncEvent(
            id=str(uuid.uuid4()),
            execution_id=execution_id,
            document_id=document_id,
            endpoint=endpoint,
            http_method=method,
            request_headers={"Authorization": "Bearer [REDACTED_MOCK_ERP_TOKEN]", "X-Idempotency-Key": "[IDEMPOTENT]"},
            request_payload=req_payload,
            response_status_code=status_code,
            response_payload=resp_payload,
            duration_ms=duration_ms,
            timestamp=datetime.datetime.utcnow()
        )
        db.add(event)
        db.commit()
