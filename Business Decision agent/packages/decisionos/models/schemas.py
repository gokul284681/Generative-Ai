from typing import List, Dict, Optional, Any, Union
from pydantic import BaseModel, Field
from datetime import datetime
from enum import Enum


class SeverityLevel(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TaskStatus(str, Enum):
    COMPLETED = "Completed"
    IN_PROGRESS = "In progress"
    DELAYED = "Delayed"
    AT_RISK = "At risk"
    PENDING = "Pending"
    NOT_STARTED = "Not started"


class ActionStatus(str, Enum):
    PROPOSED = "Proposed"
    APPROVED = "Approved"
    REJECTED = "Rejected"
    MODIFIED = "Modified"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


class RelationshipType(str, Enum):
    BLOCKS = "blocks"
    REQUIRES = "requires"
    DELAYS = "delays"
    AFFECTS = "affects"
    CONTRADICTS = "contradicts"


class VerificationStatus(str, Enum):
    VERIFIED = "verified"
    INFERRED = "inferred"
    UNCONFIRMED = "unconfirmed"


class Evidence(BaseModel):
    id: str = Field(..., description="Unique evidence ID e.g. EV-001")
    filename: str
    sheet_or_section: str
    row_or_item: Optional[Union[int, str]] = None
    data_snippet: Dict[str, Any]
    verbatim_text: Optional[str] = None
    confidence: float = 1.0


class Discrepancy(BaseModel):
    id: str
    metric: str
    source_a: str
    value_a: Any
    source_b: str
    value_b: Any
    discrepancy_description: str
    interpretation: str
    recommended_action: str
    confidence: str = "High"
    evidence_ids: List[str] = []


class ProjectTask(BaseModel):
    task_id: str
    task_name: str
    owner: str
    planned_completion: str
    actual_completion: Optional[str] = None
    current_status: str
    dependency: Optional[str] = None
    reported_progress_pct: Optional[float] = None
    source_evidence: Optional[Evidence] = None


class Defect(BaseModel):
    defect_id: str
    severity: SeverityLevel
    status: str
    owner: str
    impact: str
    release_blocking: Optional[bool] = None
    source_evidence: Optional[Evidence] = None


class MeetingItem(BaseModel):
    item_id: str
    statement: str
    category: str  # blocker, decision, request, commitment
    owner: Optional[str] = None
    status: Optional[str] = None
    source_evidence: Optional[Evidence] = None


class TestExecutionMetrics(BaseModel):
    total_planned: int = 500
    executed: int = 320
    passed: int = 250
    failed: int = 50
    blocked: int = 20
    not_executed: int = 180
    execution_rate_pct: float = 64.0
    pass_rate_among_executed_pct: float = 78.125
    failure_rate_among_executed_pct: float = 15.625
    blocked_rate_among_executed_pct: float = 6.25


class DependencyItem(BaseModel):
    dep_id: str
    dependency_name: str
    required_for_task: str
    owner: str
    due_date: str
    status: str
    is_critical_path: bool = False
    source_evidence: Optional[Evidence] = None


class DependencyNode(BaseModel):
    id: str
    label: str
    category: str  # approval, dataset, defect, test, milestone
    status: str
    owner: Optional[str] = None


class DependencyEdge(BaseModel):
    source_id: str
    target_id: str
    relationship: RelationshipType
    status: VerificationStatus
    evidence_id: Optional[str] = None
    rationale: str


class EvidenceGraph(BaseModel):
    nodes: List[DependencyNode]
    edges: List[DependencyEdge]


class Finding(BaseModel):
    id: str
    title: str
    finding_type: str  # data_discrepancy, testing_incomplete, defect_risk, dependency_delay
    status: VerificationStatus
    observed_values: Dict[str, Any]
    evidence_ids: List[str]
    interpretation: str
    root_cause_status: str
    recommended_action: str


class Hypothesis(BaseModel):
    id: str
    title: str
    evidence_summary: str
    supporting_evidence_ids: List[str]
    confidence: str  # High, Medium, Low
    what_is_still_needed: str
    impact_score: int = Field(ge=1, le=5)
    urgency_score: int = Field(ge=1, le=5)
    dependency_strength_score: int = Field(ge=1, le=5)
    priority_score: int = 0  # Impact * Urgency * DependencyStrength
    is_release_threat: bool = True


class RiskItem(BaseModel):
    id: str
    risk_title: str
    probability: str  # e.g., "Medium (estimated)", "To be assessed"
    impact: str  # "Potentially Critical", "High"
    priority: str
    mitigation: str
    owner: Optional[str] = None
    related_hypotheses: List[str] = []


class Recommendation(BaseModel):
    id: str
    priority: str  # P1, P2, P3
    action_text: str
    proposed_owner: str
    target_deadline: str
    reason: str
    business_impact: str
    evidence_ids: List[str]
    uncertainty: str
    success_criterion: str
    approval_required: bool = True
    status: ActionStatus = ActionStatus.PROPOSED
    approved_by: Optional[str] = None
    approval_timestamp: Optional[str] = None
    rejection_reason: Optional[str] = None


class ApprovedAction(BaseModel):
    action_id: str
    recommendation_id: str
    action: str
    owner: str
    status: ActionStatus
    due_date: str
    approved_by: str
    approval_timestamp: str
    comments: Optional[str] = None


class AuditEvent(BaseModel):
    id: str
    timestamp: str
    actor: str
    action_type: str  # APPROVE, REJECT, EDIT, INGEST, INVESTIGATE, EXPORT
    target_entity: str
    details: Dict[str, Any]


class ExecutiveBrief(BaseModel):
    project_name: str
    reporting_date: str
    planned_release_date: str
    release_assessment: str
    days_to_release: int
    executive_summary: str
    key_findings: List[str]
    decisions_required: List[str]
    recommended_next_steps: List[str]
    evidence_and_limitations: str


class SnapshotComparison(BaseModel):
    snapshot_1_date: str
    snapshot_2_date: str
    kpi_deltas: Dict[str, Dict[str, Any]]
    action_outcomes: List[Dict[str, Any]]
    causality_analysis: str
