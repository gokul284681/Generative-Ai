from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class WorkflowTriggerRequest(BaseModel):
    document_id: str
    target_erp_endpoint: Optional[str] = "/api/v1/integrations/mock-erp/sync"
    auto_approve_high_confidence: bool = True
    confidence_threshold: float = 0.85

class WorkflowStageLogResponse(BaseModel):
    id: str
    stage_name: str
    status: str
    input_payload: Dict[str, Any]
    output_payload: Dict[str, Any]
    tool_invoked: Optional[str] = None
    tool_arguments: Optional[Dict[str, Any]] = None
    duration_ms: float
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

class WorkflowExecutionResponse(BaseModel):
    id: str
    document_id: str
    current_state: str
    status: str
    started_at: datetime.datetime
    completed_at: Optional[datetime.datetime] = None
    duration_ms: float
    total_input_tokens: int
    total_output_tokens: int
    total_cached_tokens: int
    total_tokens: int
    total_cost_usd: float
    retry_count: int
    error_message: Optional[str] = None
    stage_logs: List[WorkflowStageLogResponse] = []

    class Config:
        from_attributes = True
