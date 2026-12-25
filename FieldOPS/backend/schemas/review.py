from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class ReviewDecisionRequest(BaseModel):
    decision: str = Field(..., example="APPROVE", description="APPROVE, REJECT, or OVERRIDE")
    field_corrections: Dict[str, Any] = Field(default_factory=dict, description="Corrected field values if overriding")
    comments: Optional[str] = Field(None, description="Reviewer feedback and reasoning")

class ReviewDecisionResponse(BaseModel):
    id: str
    task_id: str
    reviewer_id: str
    reviewer_role: str
    decision: str
    field_corrections: Dict[str, Any]
    reviewer_comments: Optional[str]
    decision_timestamp: datetime.datetime

    class Config:
        from_attributes = True

class ReviewTaskResponse(BaseModel):
    id: str
    execution_id: str
    document_id: str
    trigger_reason: str
    status: str
    assigned_role: str
    proposed_payload: Dict[str, Any]
    created_at: datetime.datetime
    resolved_at: Optional[datetime.datetime]
    decisions: List[ReviewDecisionResponse] = []

    class Config:
        from_attributes = True
