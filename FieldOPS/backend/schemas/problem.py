from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class ProblemCreate(BaseModel):
    title: str = Field(..., example="Automated Document Ingestion & ERP Data Entry Pipeline")
    business_unit: str = Field(..., example="Field Operations & Claims Processing")
    summary: str = Field(..., example="Operations receives thousands of documents and manually processes missing info and ERP updates.")
    users_affected: str = Field(..., example="45 Operations Specialists and 8 Lead Reviewers")
    business_impact: str = Field(..., example="Delayed cash collections, 48hr turnaround latency, 3.8% manual entry error rate.")
    annual_operational_cost: float = Field(320000.0, description="Annual manual labor cost in USD")
    current_turnaround_hours: float = Field(48.0, description="Current turnaround time in hours")
    manual_error_rate: float = Field(0.038, description="Current manual error rate")
    target_sla_minutes: float = Field(3.0, description="Target automated SLA in minutes")
    target_accuracy: float = Field(0.98, description="Target automated extraction accuracy")
    constraints: List[str] = Field(default_factory=list)
    success_criteria: List[str] = Field(default_factory=list)

class ProblemResponse(BaseModel):
    id: str
    title: str
    business_unit: str
    summary: str
    users_affected: str
    business_impact: str
    annual_operational_cost: float
    current_turnaround_hours: float
    manual_error_rate: float
    target_sla_minutes: float
    target_accuracy: float
    constraints: List[str]
    success_criteria: List[str]
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class WorkflowStep(BaseModel):
    step_id: str
    name: str
    role: str
    duration_minutes: float
    is_manual: bool
    failure_risk: str
    description: str

class WorkflowAnalysisResponse(BaseModel):
    id: str
    problem_id: str
    as_is_workflow: List[WorkflowStep]
    to_be_workflow: List[WorkflowStep]
    bottlenecks: List[Dict[str, Any]]
    failure_points: List[Dict[str, Any]]
    manual_touchpoints: int
    automated_touchpoints: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class ArchitectureOption(BaseModel):
    option_id: str
    name: str
    pattern: str
    pros: List[str]
    cons: List[str]
    estimated_cost_per_month: float
    complexity_score: int # 1 to 10
    scalability_rating: str

class SolutionArchitectureResponse(BaseModel):
    id: str
    problem_id: str
    title: str
    architecture_options: List[ArchitectureOption]
    selected_option: str
    components: List[Dict[str, Any]]
    tradeoffs: List[Dict[str, Any]]
    data_stores: List[Dict[str, Any]]
    deployment_spec: Dict[str, Any]
    created_at: datetime.datetime

    class Config:
        from_attributes = True
