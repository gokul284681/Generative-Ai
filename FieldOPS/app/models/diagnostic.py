import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Boolean, JSON
from app.core.database import Base

class EngineeringIncident(Base):
    __tablename__ = "engineering_incidents"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_number = Column(String(50), nullable=False, unique=True)  # e.g., INC-4021
    title = Column(String(255), nullable=False)
    error_category = Column(String(100), nullable=False)  # API_TIMEOUT, SCHEMA_MISMATCH, CONFIG_ERROR, DEPENDENCY_CONFLICT
    severity = Column(String(50), default="HIGH")  # LOW, MEDIUM, HIGH, CRITICAL
    affected_component = Column(String(100), nullable=False)
    stack_trace = Column(Text, nullable=True)
    root_cause_analysis = Column(Text, nullable=True)
    remediation_steps = Column(Text, nullable=True)
    is_resolved = Column(Boolean, default=False)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime, nullable=True)
