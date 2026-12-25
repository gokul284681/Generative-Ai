from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class ArchitectureOptionResponse(BaseModel):
    id: str
    problem_id: str
    title: str
    tier: str
    description: str
    components_json: List[str]
    apis_json: List[str]
    data_stores_json: List[str]
    pros_json: List[str]
    cons_json: List[str]
    cost_estimate_monthly: float
    latency_sla_ms: float
    is_recommended: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ADRSchema(BaseModel):
    id: str
    problem_id: str
    adr_number: str
    title: str
    status: str
    context: str
    decision: str
    consequences: str
    created_at: datetime

    class Config:
        from_attributes = True
