import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Integer, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class AgentRun(Base):
    __tablename__ = "agent_runs"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=True)
    goal = Column(Text, nullable=False)
    current_state = Column(String(50), default="INIT")
    status = Column(String(50), default="RUNNING")  # RUNNING, AWAITING_APPROVAL, COMPLETED, FAILED
    result_summary = Column(Text, nullable=True)
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, nullable=True)

    problem = relationship("Problem", back_populates="agent_runs")
    steps = relationship("AgentStep", back_populates="agent_run", cascade="all, delete-orphan", order_by="AgentStep.step_index")
    review_tasks = relationship("ReviewTask", back_populates="agent_run", cascade="all, delete-orphan")

class AgentStep(Base):
    __tablename__ = "agent_steps"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_run_id = Column(String, ForeignKey("agent_runs.id"), nullable=False)
    step_index = Column(Integer, nullable=False)
    state = Column(String(50), nullable=False)
    thought = Column(Text, nullable=True)
    tool_name = Column(String(100), nullable=True)
    tool_input_json = Column(JSON, nullable=True)
    tool_output_json = Column(JSON, nullable=True)
    status = Column(String(50), default="SUCCESS")  # SUCCESS, RETRY, ESCALATED, FAILED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    agent_run = relationship("AgentRun", back_populates="steps")
