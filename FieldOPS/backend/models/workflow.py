import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class WorkflowExecution(Base):
    __tablename__ = "workflow_executions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    current_state = Column(String(50), default="RECEIVED") # RECEIVED, VALIDATING, EXTRACTING, EVALUATING_CONFIDENCE, PENDING_HUMAN_REVIEW, INTEGRATING_ERP, COMPLETED, FAILED
    status = Column(String(50), default="RUNNING") # RUNNING, PAUSED_REVIEW, SUCCESS, FAILED
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    duration_ms = Column(Float, default=0.0)
    total_input_tokens = Column(Integer, default=0)
    total_output_tokens = Column(Integer, default=0)
    total_cached_tokens = Column(Integer, default=0)
    total_tokens = Column(Integer, default=0)
    total_cost_usd = Column(Float, default=0.0)
    retry_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)

    stage_logs = relationship("WorkflowStageLog", back_populates="execution", cascade="all, delete-orphan")

class WorkflowStageLog(Base):
    __tablename__ = "workflow_stage_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    execution_id = Column(String(36), ForeignKey("workflow_executions.id", ondelete="CASCADE"), nullable=False)
    stage_name = Column(String(100), nullable=False)
    status = Column(String(50), default="SUCCESS") # SUCCESS, FAILED, RETRY, ESCALATED
    input_payload = Column(JSON, default=dict)
    output_payload = Column(JSON, default=dict)
    tool_invoked = Column(String(100), nullable=True)
    tool_arguments = Column(JSON, nullable=True)
    duration_ms = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    execution = relationship("WorkflowExecution", back_populates="stage_logs")
