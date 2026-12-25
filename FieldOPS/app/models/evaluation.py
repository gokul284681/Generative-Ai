import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, Float, Integer, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class EvaluationRun(Base):
    __tablename__ = "evaluation_runs"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    problem_id = Column(String, ForeignKey("problems.id"), nullable=True)
    dataset_name = Column(String(100), nullable=False)
    dataset_version = Column(String(50), nullable=False, default="v1.0")
    total_samples = Column(Integer, default=0)
    passed_samples = Column(Integer, default=0)
    
    # Retrieval Metrics
    recall_at_k = Column(Float, default=0.0)
    precision_at_k = Column(Float, default=0.0)
    mrr = Column(Float, default=0.0)
    ndcg_at_k = Column(Float, default=0.0)
    
    # Generation & Grounding Metrics
    faithfulness_score = Column(Float, default=0.0)
    citation_accuracy = Column(Float, default=0.0)
    unsupported_claim_rate = Column(Float, default=0.0)
    structured_validity_rate = Column(Float, default=0.0)
    
    # Performance & Cost
    latency_p50_ms = Column(Float, default=0.0)
    latency_p95_ms = Column(Float, default=0.0)
    total_tokens = Column(Integer, default=0)
    total_cost = Column(Float, default=0.0)
    
    # Gate Decision
    quality_gate_passed = Column(Boolean, default=False)
    gate_details_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    problem = relationship("Problem", back_populates="evaluation_runs")
    item_results = relationship("EvaluationItemResult", back_populates="evaluation_run", cascade="all, delete-orphan")

class EvaluationItemResult(Base):
    __tablename__ = "evaluation_item_results"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    evaluation_run_id = Column(String, ForeignKey("evaluation_runs.id"), nullable=False)
    test_id = Column(String(100), nullable=False)
    test_category = Column(String(50), nullable=False)  # RETRIEVAL, EXTRACTION, GROUNDING, ADVERSARIAL
    query_or_input = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)
    actual_output = Column(Text, nullable=False)
    is_passed = Column(Boolean, default=True)
    score = Column(Float, default=1.0)
    latency_ms = Column(Float, default=0.0)
    tokens_used = Column(Integer, default=0)
    notes = Column(Text, nullable=True)

    evaluation_run = relationship("EvaluationRun", back_populates="item_results")
