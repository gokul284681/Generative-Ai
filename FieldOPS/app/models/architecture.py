import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Float, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class ArchitectureOption(Base):
    __tablename__ = "architecture_options"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=False)
    title = Column(String(255), nullable=False)
    tier = Column(String(50), nullable=False)  # MVP_LOCAL, HYBRID_CLOUD, ENTERPRISE_SCALE
    description = Column(Text, nullable=False)
    components_json = Column(JSON, nullable=False)
    apis_json = Column(JSON, nullable=False)
    data_stores_json = Column(JSON, nullable=False)
    pros_json = Column(JSON, nullable=False)
    cons_json = Column(JSON, nullable=False)
    cost_estimate_monthly = Column(Float, nullable=False, default=0.0)
    latency_sla_ms = Column(Float, nullable=False, default=500.0)
    is_recommended = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    problem = relationship("Problem", back_populates="architecture_options")

class ArchitecturalDecisionRecord(Base):
    __tablename__ = "architectural_decision_records"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=False)
    adr_number = Column(String(20), nullable=False)  # e.g., ADR-001
    title = Column(String(255), nullable=False)
    status = Column(String(50), default="ACCEPTED")  # PROPOSED, ACCEPTED, SUPERSEDED
    context = Column(Text, nullable=False)
    decision = Column(Text, nullable=False)
    consequences = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
