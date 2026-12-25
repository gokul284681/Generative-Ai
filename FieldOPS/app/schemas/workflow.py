from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel

class WorkflowStepSchema(BaseModel):
    id: str
    step_order: int
    name: str
    actor: str
    duration_minutes: float
    is_automated: bool
    failure_points: Optional[str] = None
    input_artifact: Optional[str] = None
    output_artifact: Optional[str] = None

    class Config:
        from_attributes = True

class BottleneckSchema(BaseModel):
    id: str
    name: str
    severity: str
    impact_description: str
    root_cause: Optional[str] = None
    recommended_remedy: Optional[str] = None

    class Config:
        from_attributes = True

class WorkflowResponse(BaseModel):
    id: str
    problem_id: str
    workflow_type: str
    title: str
    description: Optional[str] = None
    cycle_time_minutes: float
    human_touchpoints: int
    error_rate_pct: float
    diagram_mermaid: Optional[str] = None
    created_at: datetime
    steps: List[WorkflowStepSchema] = []
    bottlenecks: List[BottleneckSchema] = []

    class Config:
        from_attributes = True

class WorkflowComparisonResponse(BaseModel):
    as_is: Optional[WorkflowResponse] = None
    to_be: Optional[WorkflowResponse] = None
    cycle_time_reduction_pct: float
    touchpoints_reduction_pct: float
    error_reduction_pct: float
    projected_annual_savings: float
