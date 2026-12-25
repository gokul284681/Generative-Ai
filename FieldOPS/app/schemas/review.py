from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class ReviewDecisionRequest(BaseModel):
    decision: str  # APPROVED, REJECTED, CHANGES_REQUESTED
    comments: Optional[str] = None
    override_payload: Optional[Dict[str, Any]] = None
    reviewer_role: Optional[str] = "reviewer"

class ReviewDecisionResponse(BaseModel):
    id: str
    reviewer_id: str
    reviewer_role: str
    decision: str
    comments: Optional[str] = None
    override_payload_json: Optional[Dict[str, Any]] = None
    decided_at: datetime

    class Config:
        from_attributes = True

class ReviewTaskResponse(BaseModel):
    id: str
    problem_id: Optional[str] = None
    agent_run_id: Optional[str] = None
    entity_type: str
    entity_id: str
    title: str
    proposed_action: str
    risk_level: str
    reason_for_escalation: str
    supporting_evidence_json: Optional[Dict[str, Any]] = None
    status: str
    created_at: datetime
    decision: Optional[ReviewDecisionResponse] = None

    class Config:
        from_attributes = True
