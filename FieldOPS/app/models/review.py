import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class ReviewTask(Base):
    __tablename__ = "review_tasks"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=True)
    agent_run_id = Column(String, ForeignKey("agent_runs.id"), nullable=True)
    entity_type = Column(String(50), nullable=False)  # DOCUMENT, INTEGRATION, DEPLOYMENT, ARCHITECTURE
    entity_id = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    proposed_action = Column(Text, nullable=False)
    risk_level = Column(String(50), default="MEDIUM")  # LOW, MEDIUM, HIGH, CRITICAL
    reason_for_escalation = Column(Text, nullable=False)
    supporting_evidence_json = Column(JSON, nullable=True)
    status = Column(String(50), default="PENDING")  # PENDING, APPROVED, REJECTED, MODIFIED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    problem = relationship("Problem", back_populates="review_tasks")
    agent_run = relationship("AgentRun", back_populates="review_tasks")
    decision = relationship("ReviewDecision", back_populates="review_task", uselist=False, cascade="all, delete-orphan")

class ReviewDecision(Base):
    __tablename__ = "review_decisions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    review_task_id = Column(String, ForeignKey("review_tasks.id"), nullable=False)
    reviewer_id = Column(String(100), nullable=False)
    reviewer_role = Column(String(50), nullable=False)
    decision = Column(String(50), nullable=False)  # APPROVED, REJECTED, CHANGES_REQUESTED
    comments = Column(Text, nullable=True)
    override_payload_json = Column(JSON, nullable=True)
    decided_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    review_task = relationship("ReviewTask", back_populates="decision")
