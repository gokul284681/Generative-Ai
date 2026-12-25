import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class ReviewTask(Base):
    __tablename__ = "review_tasks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    execution_id = Column(String(36), ForeignKey("workflow_executions.id", ondelete="CASCADE"), nullable=False)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    trigger_reason = Column(String(255), nullable=False) # e.g. "Low confidence field (tax_amount: 0.62)", "Missing vendor_id"
    status = Column(String(50), default="PENDING") # PENDING, APPROVED, REJECTED, OVERRIDDEN
    assigned_role = Column(String(50), default="operations_reviewer")
    proposed_payload = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    decisions = relationship("ReviewDecision", back_populates="task", cascade="all, delete-orphan")

class ReviewDecision(Base):
    __tablename__ = "review_decisions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    task_id = Column(String(36), ForeignKey("review_tasks.id", ondelete="CASCADE"), nullable=False)
    reviewer_id = Column(String(100), nullable=False)
    reviewer_role = Column(String(50), nullable=False)
    decision = Column(String(50), nullable=False) # APPROVE, REJECT, OVERRIDE
    field_corrections = Column(JSON, default=dict)
    reviewer_comments = Column(Text, nullable=True)
    decision_timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    task = relationship("ReviewTask", back_populates="decisions")
