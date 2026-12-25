from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


class UnderwritingExposure(BaseModel):
    client_name: str
    industry: str
    sic_code: str | None = None
    naics_code: str | None = None
    operations_description: str
    annual_revenue: Decimal
    annual_payroll: Decimal
    employee_count: int
    locations_count: int
    vehicle_fleet_size: int
    prior_5yr_losses_count: int
    prior_5yr_losses_total: Decimal
    requested_lines: list[str]
    effective_date: str
    missing_fields: list[str] = Field(default_factory=list)


class CarrierCitation(BaseModel):
    carrier_name: str
    guide_title: str
    section_name: str
    page_number: int
    extracted_text: str
    relevance_score: float = 1.0


class CarrierEligibilityResult(BaseModel):
    carrier_name: str
    status: Literal["ELIGIBLE", "INELIGIBLE", "INSUFFICIENT_INFO"]
    rank: int = 1
    match_score: float = 0.0
    passed_rules: list[str] = Field(default_factory=list)
    failed_rules: list[str] = Field(default_factory=list)
    missing_data_items: list[str] = Field(default_factory=list)
    citations: list[CarrierCitation] = Field(default_factory=list)
    underwriting_notes: str = ""


class SubmissionPackage(BaseModel):
    package_id: str
    tenant_id: str
    client_name: str
    created_at: str
    exposures: UnderwritingExposure
    recommendations: list[CarrierEligibilityResult]
    broker_email_drafts: dict[str, str] = Field(default_factory=dict)
    approval_status: Literal["DRAFT", "APPROVED", "REJECTED"] = "DRAFT"
    approved_by: str | None = None
    approved_at: str | None = None
    audit_notes: str | None = None
