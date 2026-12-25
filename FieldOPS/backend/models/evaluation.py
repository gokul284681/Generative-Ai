import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class EvaluationRun(Base):
    __tablename__ = "evaluation_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_name = Column(String(100), nullable=False)
    dataset_version = Column(String(50), nullable=False)
    sample_size = Column(Integer, nullable=False)
    recall_at_k = Column(Float, nullable=False)
    mrr = Column(Float, nullable=False)
    faithfulness = Column(Float, nullable=False)
    citation_accuracy = Column(Float, nullable=False)
    schema_validity = Column(Float, nullable=False)
    p50_latency_ms = Column(Float, nullable=False)
    p95_latency_ms = Column(Float, nullable=False)
    p99_latency_ms = Column(Float, nullable=False)
    total_cost_usd = Column(Float, nullable=False)
    quality_gate_passed = Column(Boolean, default=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class EvaluationDetail(Base):
    __tablename__ = "evaluation_details"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    run_id = Column(String(36), ForeignKey("evaluation_runs.id", ondelete="CASCADE"), nullable=False)
    query_id = Column(String(100), nullable=False)
    query_text = Column(Text, nullable=False)
    expected_doc_ids = Column(JSON, default=list)
    retrieved_doc_ids = Column(JSON, default=list)
    is_hit = Column(Boolean, default=True)
    rank_of_first_hit = Column(Integer, default=1)
    groundedness_score = Column(Float, default=1.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
