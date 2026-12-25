from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class ClarificationQuestionSchema(BaseModel):
    id: str
    category: str
    question: str
    options: Optional[List[str]] = None
    answer: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class BaselineMetricSchema(BaseModel):
    id: str
    metric_name: str
    current_value: float
    target_value: float
    unit: str
    annual_financial_cost: Optional[float] = None
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class ProblemCreate(BaseModel):
    title: str = Field(..., description="Problem title")
    description: str = Field(..., description="Detailed description of the business problem")
    domain: Optional[str] = Field("Operations", description="Domain: Operations, Logistics, Claims, Procurement")
    target_users: Optional[str] = None
    business_impact: Optional[str] = None
    constraints: Optional[str] = None
    success_criteria: Optional[str] = None
    expected_outcomes: Optional[str] = None

class ClarificationAnswer(BaseModel):
    question_id: str
    answer: str

class ProblemResponse(BaseModel):
    id: str
    title: str
    description: str
    domain: str
    status: str
    target_users: Optional[str] = None
    business_impact: Optional[str] = None
    constraints: Optional[str] = None
    success_criteria: Optional[str] = None
    expected_outcomes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    clarification_questions: List[ClarificationQuestionSchema] = []
    baseline_metrics: List[BaselineMetricSchema] = []

    class Config:
        from_attributes = True
