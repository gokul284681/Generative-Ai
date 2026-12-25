from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class EvaluationRunRequest(BaseModel):
    dataset_name: str = Field(..., example="FieldOps_Synthetic_Gold_V1")
    dataset_version: str = Field("v1.0.0", example="v1.0.0")
    sample_size: int = Field(50, ge=5, le=500)
    retrieval_k: int = Field(5, ge=1, le=20)

class EvaluationDetailResponse(BaseModel):
    id: str
    query_id: str
    query_text: str
    expected_doc_ids: List[str]
    retrieved_doc_ids: List[str]
    is_hit: bool
    rank_of_first_hit: int
    groundedness_score: float

    class Config:
        from_attributes = True

class EvaluationRunResponse(BaseModel):
    id: str
    dataset_name: str
    dataset_version: str
    sample_size: int
    recall_at_k: float
    mrr: float
    faithfulness: float
    citation_accuracy: float
    schema_validity: float
    p50_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    total_cost_usd: float
    quality_gate_passed: bool
    notes: Optional[str]
    created_at: datetime.datetime
    details: List[EvaluationDetailResponse] = []

    class Config:
        from_attributes = True
