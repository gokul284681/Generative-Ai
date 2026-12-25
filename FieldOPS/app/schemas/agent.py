from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class AgentStepResponse(BaseModel):
    id: str
    step_index: int
    state: str
    thought: Optional[str] = None
    tool_name: Optional[str] = None
    tool_input_json: Optional[Dict[str, Any]] = None
    tool_output_json: Optional[Dict[str, Any]] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class AgentRunRequest(BaseModel):
    problem_id: Optional[str] = None
    goal: str
    target_document_id: Optional[str] = None
    auto_escalate_uncertain: bool = True

class AgentRunResponse(BaseModel):
    id: str
    problem_id: Optional[str] = None
    goal: str
    current_state: str
    status: str
    result_summary: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    steps: List[AgentStepResponse] = []

    class Config:
        from_attributes = True
