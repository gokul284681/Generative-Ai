from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class MockERPRecordCreate(BaseModel):
    record_type: str = Field(..., description="INVOICE, PURCHASE_ORDER, CLAIM, VENDOR")
    reference_number: str
    payload: Dict[str, Any]

class MockERPRecordResponse(BaseModel):
    id: str
    record_type: str
    reference_number: str
    status: str
    payload_json: Dict[str, Any]
    validation_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class SystemIntegrationResponse(BaseModel):
    id: str
    name: str
    system_type: str
    endpoint_url: str
    auth_type: str
    contract_spec_json: Optional[Dict[str, Any]] = None
    is_active: bool
    last_health_check: Optional[datetime] = None

    class Config:
        from_attributes = True
