import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Boolean, JSON
from app.core.database import Base

class SystemIntegration(Base):
    __tablename__ = "system_integrations"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)  # e.g., "Enterprise ERP Gateway", "Customer CRM"
    system_type = Column(String(50), nullable=False)  # ERP, CRM, DOCUMENT_STORE
    endpoint_url = Column(String(512), nullable=False)
    auth_type = Column(String(50), default="BEARER_TOKEN")
    contract_spec_json = Column(JSON, nullable=True)  # OpenAPI / JSON Schema definition
    is_active = Column(Boolean, default=True)
    last_health_check = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class MockERPRecord(Base):
    __tablename__ = "mock_erp_records"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    record_type = Column(String(50), nullable=False)  # INVOICE, PURCHASE_ORDER, CLAIM, VENDOR
    reference_number = Column(String(100), nullable=False, unique=True)
    status = Column(String(50), default="POSTED")  # POSTED, PENDING_REVIEW, REJECTED
    payload_json = Column(JSON, nullable=False)
    validation_status = Column(String(50), default="VALID")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
