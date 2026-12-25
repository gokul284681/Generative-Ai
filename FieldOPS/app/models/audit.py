import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, JSON
from app.core.database import Base

class AuditEvent(Base):
    __tablename__ = "audit_events"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    actor = Column(String(100), nullable=False, default="system")
    role = Column(String(50), nullable=False, default="operator")
    action = Column(String(100), nullable=False)  # CREATE_PROBLEM, UPLOAD_DOC, RUN_AGENT, APPROVE_GATE, EXPORT
    resource_type = Column(String(50), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details_json = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
