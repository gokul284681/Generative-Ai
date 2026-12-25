from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class ModelCallResponse(BaseModel):
    id: str
    request_id: str
    execution_id: Optional[str]
    workflow_stage: str
    provider: str
    model: str
    model_version: str
    prompt_version: str
    operation_type: str
    started_at: datetime.datetime
    duration_ms: float
    input_tokens: int
    output_tokens: int
    cached_input_tokens: int
    reasoning_tokens: int
    embedding_tokens: int
    total_tokens: int
    input_cost: float
    output_cost: float
    total_cost: float
    cost_status: str
    attempt_number: int
    is_retry: bool
    success: bool
    error_category: Optional[str]

    class Config:
        from_attributes = True

class TokenCostSummaryResponse(BaseModel):
    total_calls: int
    total_input_tokens: int
    total_output_tokens: int
    total_cached_tokens: int
    total_reasoning_tokens: int
    total_tokens: int
    total_cost_usd: float
    cost_by_model: Dict[str, float]
    cost_by_stage: Dict[str, float]
    tokens_by_stage: Dict[str, int]
    average_duration_ms: float

class AuditEventResponse(BaseModel):
    id: str
    tenant_id: str
    actor_id: str
    actor_role: str
    action: str
    resource_type: str
    resource_id: str
    details: Dict[str, Any]
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

class IncidentLogResponse(BaseModel):
    id: str
    severity: str
    component: str
    error_type: str
    message: str
    stack_trace: Optional[str]
    root_cause_analysis: Optional[str]
    recommended_remediation: Optional[str]
    status: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True
