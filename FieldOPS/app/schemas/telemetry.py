from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class AIModelCallResponse(BaseModel):
    id: str
    request_id: Optional[str] = None
    agent_run_id: Optional[str] = None
    workflow_stage: str
    provider: str
    model: str
    operation_type: str
    duration_ms: float
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int
    total_tokens: int = 0
    input_cost: float
    output_cost: float
    total_cost: float
    cost_status: str
    success: bool
    is_synthetic: bool
    created_at: datetime

    class Config:
        from_attributes = True

class TelemetrySummary(BaseModel):
    total_calls: int
    successful_calls: int
    failed_calls: int
    total_input_tokens: int
    total_output_tokens: int
    total_tokens: int
    total_cost_usd: float
    avg_latency_ms: float
    cost_by_model: Dict[str, float]
    tokens_by_stage: Dict[str, int]
    usage_source_breakdown: Dict[str, int]
