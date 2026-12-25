from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class MockErpSyncRequest(BaseModel):
    execution_id: str
    document_id: str
    entity_type: str = Field(..., example="INVOICE")
    external_reference: str = Field(..., example="INV-2026-9041")
    idempotency_key: str = Field(..., example="idemp_inv_9041_v1")
    payload: Dict[str, Any]

class MockErpSyncResponse(BaseModel):
    status: str
    erp_transaction_id: str
    external_reference: str
    committed_at: datetime.datetime
    message: str

class IntegrationEventResponse(BaseModel):
    id: str
    execution_id: str
    document_id: str
    endpoint: str
    http_method: str
    request_headers: Dict[str, Any]
    request_payload: Dict[str, Any]
    response_status_code: int
    response_payload: Dict[str, Any]
    duration_ms: float
    timestamp: datetime.datetime

    class Config:
        from_attributes = True
