import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class MockErpRecord(Base):
    __tablename__ = "mock_erp_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    entity_type = Column(String(50), nullable=False) # INVOICE, SERVICE_ORDER, COMPLIANCE_CERT, CLAIM
    external_reference = Column(String(100), unique=True, nullable=False)
    payload = Column(JSON, nullable=False)
    idempotency_key = Column(String(100), unique=True, nullable=False)
    sync_status = Column(String(50), default="COMMITTED")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class IntegrationSyncEvent(Base):
    __tablename__ = "integration_sync_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    execution_id = Column(String(36), nullable=False)
    document_id = Column(String(36), nullable=False)
    endpoint = Column(String(255), nullable=False)
    http_method = Column(String(10), default="POST")
    request_headers = Column(JSON, default=dict)
    request_payload = Column(JSON, nullable=False)
    response_status_code = Column(Integer, nullable=False)
    response_payload = Column(JSON, nullable=False)
    duration_ms = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
