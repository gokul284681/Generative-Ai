import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class Problem(Base):
    __tablename__ = "problems"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    domain = Column(String(100), default="Operations")
    status = Column(String(50), default="DISCOVERY")  # DISCOVERY, ANALYZED, ARCHITECTED, BUILT, INTEGRATED, EVALUATED, ACCEPTED
    target_users = Column(Text, nullable=True)
    business_impact = Column(Text, nullable=True)
    constraints = Column(Text, nullable=True)
    success_criteria = Column(Text, nullable=True)
    expected_outcomes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    clarification_questions = relationship("ClarificationQuestion", back_populates="problem", cascade="all, delete-orphan")
    baseline_metrics = relationship("BaselineMetric", back_populates="problem", cascade="all, delete-orphan")
    workflows = relationship("Workflow", back_populates="problem", cascade="all, delete-orphan")
    architecture_options = relationship("ArchitectureOption", back_populates="problem", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="problem", cascade="all, delete-orphan")
    agent_runs = relationship("AgentRun", back_populates="problem", cascade="all, delete-orphan")
    review_tasks = relationship("ReviewTask", back_populates="problem", cascade="all, delete-orphan")
    evaluation_runs = relationship("EvaluationRun", back_populates="problem", cascade="all, delete-orphan")

class ClarificationQuestion(Base):
    __tablename__ = "clarification_questions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=False)
    category = Column(String(50), nullable=False)  # Business, Technical, Integration, Security, Data
    question = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)
    answer = Column(Text, nullable=True)
    status = Column(String(50), default="PENDING")  # PENDING, ANSWERED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    problem = relationship("Problem", back_populates="clarification_questions")

class BaselineMetric(Base):
    __tablename__ = "baseline_metrics"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=False)
    metric_name = Column(String(100), nullable=False)
    current_value = Column(Float, nullable=False)
    target_value = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    annual_financial_cost = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)

    problem = relationship("Problem", back_populates="baseline_metrics")
