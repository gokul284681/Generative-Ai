import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Float, Integer, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class Workflow(Base):
    __tablename__ = "workflows"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=False)
    workflow_type = Column(String(50), nullable=False)  # AS-IS or TO-BE
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    cycle_time_minutes = Column(Float, nullable=False, default=0.0)
    human_touchpoints = Column(Integer, nullable=False, default=0)
    error_rate_pct = Column(Float, nullable=False, default=0.0)
    diagram_mermaid = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    problem = relationship("Problem", back_populates="workflows")
    steps = relationship("WorkflowStep", back_populates="workflow", cascade="all, delete-orphan", order_by="WorkflowStep.step_order")
    bottlenecks = relationship("Bottleneck", back_populates="workflow", cascade="all, delete-orphan")

class WorkflowStep(Base):
    __tablename__ = "workflow_steps"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String, ForeignKey("workflows.id"), nullable=False)
    step_order = Column(Integer, nullable=False)
    name = Column(String(255), nullable=False)
    actor = Column(String(100), nullable=False)  # Operator, AI Agent, Integration Gateway, System
    duration_minutes = Column(Float, nullable=False, default=1.0)
    is_automated = Column(Boolean, default=False)
    failure_points = Column(Text, nullable=True)
    input_artifact = Column(String(255), nullable=True)
    output_artifact = Column(String(255), nullable=True)

    workflow = relationship("Workflow", back_populates="steps")

class Bottleneck(Base):
    __tablename__ = "bottlenecks"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String, ForeignKey("workflows.id"), nullable=False)
    name = Column(String(255), nullable=False)
    severity = Column(String(50), default="MEDIUM")  # LOW, MEDIUM, HIGH, CRITICAL
    impact_description = Column(Text, nullable=False)
    root_cause = Column(Text, nullable=True)
    recommended_remedy = Column(Text, nullable=True)

    workflow = relationship("Workflow", back_populates="bottlenecks")
