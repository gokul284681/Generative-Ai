from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class EvaluationItemResultResponse(BaseModel):
    id: str
    test_id: str
    test_category: str
    query_or_input: str
    expected_output: str
    actual_output: str
    is_passed: bool
    score: float
    latency_ms: float
    tokens_used: int
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class EvaluationRunResponse(BaseModel):
    id: str
    problem_id: Optional[str] = None
    dataset_name: str
    dataset_version: str
    total_samples: int
    passed_samples: int
    recall_at_k: float
    precision_at_k: float
    mrr: float
    ndcg_at_k: float
    faithfulness_score: float
    citation_accuracy: float
    unsupported_claim_rate: float
    structured_validity_rate: float
    latency_p50_ms: float
    latency_p95_ms: float
    total_tokens: int
    total_cost: float
    quality_gate_passed: bool
    created_at: datetime
    item_results: List[EvaluationItemResultResponse] = []

    class Config:
        from_attributes = True

class EvaluationRunRequest(BaseModel):
    problem_id: Optional[str] = None
    dataset_name: Optional[str] = "operations_golden_benchmark"
    include_adversarial: bool = True
