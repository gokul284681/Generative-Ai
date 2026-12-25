import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Float, Integer, Boolean
from app.core.database import Base

class AIModelCall(Base):
    __tablename__ = "ai_model_calls"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    request_id = Column(String(100), nullable=True)
    agent_run_id = Column(String(100), nullable=True)
    workflow_stage = Column(String(100), nullable=False, default="GENERAL")
    provider = Column(String(50), nullable=False)
    model = Column(String(100), nullable=False)
    model_version = Column(String(50), default="1.0")
    prompt_version = Column(String(50), default="v1.0")
    operation_type = Column(String(50), nullable=False)  # COMPLETION, CHAT, EMBEDDING, CLASSIFICATION, EXTRACTION
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    duration_ms = Column(Float, default=0.0)
    input_tokens = Column(Integer, default=0)
    output_tokens = Column(Integer, default=0)
    cached_input_tokens = Column(Integer, default=0)
    reasoning_tokens = Column(Integer, default=0)
    embedding_tokens = Column(Integer, default=0)
    usage_source = Column(String(50), default="CALCULATED")  # PROVIDER_REPORTED, CALCULATED, ESTIMATED, SIMULATED
    input_cost = Column(Float, default=0.0)
    output_cost = Column(Float, default=0.0)
    total_cost = Column(Float, default=0.0)
    cost_status = Column(String(50), default="CALCULATED")
    attempt_number = Column(Integer, default=1)
    success = Column(Boolean, default=True)
    error_category = Column(String(100), nullable=True)
    is_synthetic = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class PricingVersion(Base):
    __tablename__ = "pricing_versions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    version = Column(String(50), nullable=False)  # e.g., "2026-Q1"
    provider = Column(String(50), nullable=False)
    model = Column(String(100), nullable=False)
    input_price_per_million = Column(Float, nullable=False)
    output_price_per_million = Column(Float, nullable=False)
    cached_input_price_per_million = Column(Float, default=0.0)
    embedding_price_per_million = Column(Float, default=0.0)
    currency = Column(String(10), default="USD")
    effective_date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
