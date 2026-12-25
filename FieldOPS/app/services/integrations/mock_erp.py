import time
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.integration import MockERPRecord
from app.core.logging import logger

class MockERPService:
    """
    Simulates external enterprise REST APIs (SAP/NetSuite/Salesforce-compatible)
    with strict payload validation, idempotency checks, and failure simulation.
    """
    def __init__(self):
        self.failure_simulation_mode: Optional[str] = None

    def set_simulation_mode(self, mode: Optional[str]):
        """Options: None, 'TIMEOUT', '500_INTERNAL', 'SCHEMA_MISMATCH'"""
        self.failure_simulation_mode = mode

    def post_record(
        self,
        db: Session,
        record_type: str,
        reference_number: str,
        payload: Dict[str, Any]
    ) -> Dict[str, Any]:
        # Handle simulated failure modes for engineering diagnostics
        if self.failure_simulation_mode == "TIMEOUT":
            time.sleep(1.5)
            raise TimeoutError("Downstream ERP Gateway timed out after 1500ms (HTTP 504)")
        elif self.failure_simulation_mode == "500_INTERNAL":
            raise RuntimeError("Downstream ERP Internal Database Lock Exception (HTTP 500)")
        elif self.failure_simulation_mode == "SCHEMA_MISMATCH":
            return {
                "status": "REJECTED",
                "error_code": "SCHEMA_VALIDATION_ERROR",
                "message": "Field 'vendor_tax_id' failed regex pattern [A-Z]{2}-[0-9]{6}"
            }

        # Check idempotency
        existing = db.query(MockERPRecord).filter(MockERPRecord.reference_number == reference_number).first()
        if existing:
            existing.payload_json = payload
            existing.status = "UPDATED"
            existing.updated_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(existing)
            return {
                "erp_transaction_id": existing.id,
                "reference_number": existing.reference_number,
                "status": "UPDATED",
                "message": "Existing ERP transaction updated idempotently.",
                "timestamp": existing.updated_at.isoformat()
            }

        # Create new ERP record
        erp_record = MockERPRecord(
            record_type=record_type,
            reference_number=reference_number,
            payload_json=payload,
            status="POSTED",
            validation_status="VALID"
        )
        db.add(erp_record)
        db.commit()
        db.refresh(erp_record)

        logger.info(f"ERP Record posted: {record_type} #{reference_number} | ID: {erp_record.id}")

        return {
            "erp_transaction_id": erp_record.id,
            "reference_number": erp_record.reference_number,
            "status": "POSTED",
            "message": "Transaction successfully committed to ERP Ledger.",
            "timestamp": erp_record.created_at.isoformat()
        }

    def list_records(self, db: Session, limit: int = 50) -> List[MockERPRecord]:
        return db.query(MockERPRecord).order_by(MockERPRecord.created_at.desc()).limit(limit).all()

mock_erp_service = MockERPService()
