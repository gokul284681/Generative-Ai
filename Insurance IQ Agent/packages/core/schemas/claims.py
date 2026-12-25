from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, Field


class SourceEvidence(BaseModel):
    document_id: str
    page_number: int
    bounding_box: dict[str, float] | None = None
    snippet: str | None = None
    extraction_method: str = "native_pdf"
    confidence_score: float = Field(default=1.0, ge=0.0, le=1.0)


class NormalizedClaim(BaseModel):
    claim_number: str
    date_of_loss: str
    cause: str
    status: Literal["Open", "Closed", "Pending"] = "Closed"
    paid: Decimal = Field(default=Decimal("0.00"))
    reserved: Decimal = Field(default=Decimal("0.00"))
    total_incurred: Decimal = Field(default=Decimal("0.00"))
    line_of_business: str = "General Liability"
    policy_year: int
    source_document_id: str
    source_page: int = 1
    source_region: dict[str, float] | None = None
    extraction_method: str = "native_pdf"
    confidence: float = 1.0
    validation_status: Literal["VALID", "FLAGGED", "RESOLVED"] = "VALID"
    version: int = 1


class ValidationFlag(BaseModel):
    flag_id: str
    claim_number: str
    rule_code: str  # e.g. BR-VAL-01, BR-VAL-02
    severity: Literal["BLOCKING", "WARNING", "INFO"]
    field: str
    observed_value: Any
    expected_condition: str
    explanation: str
    resolution_status: Literal["PENDING", "APPROVED", "EDITED", "REJECTED"] = "PENDING"
    resolved_by: str | None = None
    resolved_at: str | None = None
    correction_note: str | None = None


class ReviewActionRequest(BaseModel):
    flag_id: str
    action: Literal["APPROVE", "EDIT", "REJECT", "UNDO"]
    corrected_value: Any = None
    reason: str
    version: int


class ComputedFact(BaseModel):
    computed_fact_id: str
    tenant_id: str
    document_id: str
    metric_name: str
    numeric_value: Decimal
    unit: str = "USD"
    currency: str = "USD"
    policy_period: str | None = None
    calculation_formula: str
    contributing_claim_ids: list[str] = Field(default_factory=list)
    code_version: str = "v1.0"
    generation_timestamp: str


class LossRunAnalytics(BaseModel):
    document_id: str
    total_claims: int
    open_claims: int
    closed_claims: int
    total_paid: Decimal
    total_reserved: Decimal
    total_incurred: Decimal
    average_severity: Decimal
    large_loss_count: int  # Claims with incurred >= $50,000
    large_loss_total: Decimal
    loss_ratio: Decimal | None = None
    year_over_year: dict[str, Any] = Field(default_factory=dict)
    facts: list[ComputedFact] = Field(default_factory=list)


class RenewalSummary(BaseModel):
    summary_id: str
    document_id: str
    executive_summary: str
    key_talking_points: list[str]
    large_loss_narrative: str
    cited_fact_ids: list[str]
    verification_status: Literal["PASSED", "FLAGGED_FOR_REVIEW", "REJECTED"]
    unsupported_numbers: list[str] = Field(default_factory=list)
    generation_timestamp: str
