import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class ModelCallRecord(Base):
    __tablename__ = "model_call_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    request_id = Column(String(36), nullable=False)
    execution_id = Column(String(36), nullable=True)
    workflow_stage = Column(String(100), nullable=False)
    provider = Column(String(50), nullable=False)
    model = Column(String(100), nullable=False)
    model_version = Column(String(50), default="2026-v1")
    prompt_version = Column(String(50), default="v1.2.0")
    operation_type = Column(String(50), default="structured_extraction") # structured_extraction, classification, rag_synthesis
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    duration_ms = Column(Float, default=0.0)
    input_tokens = Column(Integer, default=0)
    output_tokens = Column(Integer, default=0)
    cached_input_tokens = Column(Integer, default=0)
    reasoning_tokens = Column(Integer, default=0)
    embedding_tokens = Column(Integer, default=0)
    total_tokens = Column(Integer, default=0)
    input_cost = Column(Float, default=0.0)
    output_cost = Column(Float, default=0.0)
    total_cost = Column(Float, default=0.0)
    cost_status = Column(String(50), default="CALCULATED") # PROVIDER_REPORTED, CALCULATED, ESTIMATED
    attempt_number = Column(Integer, default=1)
    is_retry = Column(Boolean, default=False)
    success = Column(Boolean, default=True)
    error_category = Column(String(100), nullable=True)

class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    tenant_id = Column(String(50), default="tenant_fieldops_primary")
    actor_id = Column(String(100), nullable=False)
    actor_role = Column(String(50), nullable=False)
    action = Column(String(100), nullable=False) # e.g. "DOCUMENT_UPLOAD", "WORKFLOW_TRIGGER", "HUMAN_APPROVAL", "ERP_SYNC"
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100), nullable=False)
    details = Column(JSON, default=dict)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

class IncidentLog(Base):
    __tablename__ = "incident_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    severity = Column(String(50), default="WARNING") # INFO, WARNING, ERROR, CRITICAL
    component = Column(String(100), nullable=False)
    error_type = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    stack_trace = Column(Text, nullable=True)
    root_cause_analysis = Column(Text, nullable=True)
    recommended_remediation = Column(Text, nullable=True)
    status = Column(String(50), default="OPEN") # OPEN, INVESTIGATING, RESOLVED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
