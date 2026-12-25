from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.integration import MockErpRecord, IntegrationSyncEvent
from backend.schemas.integration import MockErpSyncRequest, MockErpSyncResponse, IntegrationEventResponse
from backend.services.system_integration import SystemIntegrationService

router = APIRouter(prefix="/integrations", tags=["System Integration & ERP"])

@router.post("/mock-erp/sync", response_model=MockErpSyncResponse)
def sync_to_erp(
    request: MockErpSyncRequest,
    db: Session = Depends(get_db)
):
    """Direct or automated synchronization to the mock ERP system of record."""
    success, payload, status_code = SystemIntegrationService.sync_to_mock_erp(
        db=db,
        execution_id=request.execution_id,
        document_id=request.document_id,
        entity_type=request.entity_type,
        external_reference=request.external_reference,
        payload=request.payload,
        idempotency_key=request.idempotency_key
    )
    if not success:
        raise HTTPException(status_code=status_code, detail=payload.get("error", "Sync failed"))

    return MockErpSyncResponse(
        status=payload["status"],
        erp_transaction_id=payload["erp_transaction_id"],
        external_reference=payload["external_reference"],
        committed_at=payload["committed_at"],
        message=payload["message"]
    )

@router.get("/mock-erp/records")
def list_erp_records(
    entity_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Lists committed mock ERP records."""
    q = db.query(MockErpRecord)
    if entity_type:
        q = q.filter(MockErpRecord.entity_type == entity_type.upper())
    return q.order_by(MockErpRecord.created_at.desc()).all()

@router.get("/events", response_model=List[IntegrationEventResponse])
def list_integration_events(db: Session = Depends(get_db)):
    """Lists all integration HTTP events and latency logs."""
    return db.query(IntegrationSyncEvent).order_by(IntegrationSyncEvent.timestamp.desc()).all()
