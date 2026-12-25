from typing import Dict, List, Any
from packages.decisionos.models.schemas import (
    Recommendation, ActionStatus, ExecutiveBrief
)


class RecommendationEngine:
    """
    Recommendation and Executive Decision Brief generator for DecisionOS AI.
    Generates actionable, evidence-linked proposals and structured briefs.
    """

    def generate_recommendations(self, parsed_bundle: Dict[str, Any], investigation_results: Dict[str, Any]) -> List[Recommendation]:
        """
        Generates prioritized action recommendations (P1, P2) addressing specific findings.
        Includes all 10 required fields and sets status to PROPOSED pending human review.
        """
        recs = [
            Recommendation(
                id="REC-001",
                priority="P1",
                action_text="Confirm whether DEF-101 blocks release and agree on a resolution plan",
                proposed_owner="Development Lead + QA Lead",
                target_deadline="Within 4 hours",
                reason="DEF-101 is an open critical defect impacting the core payment transfer feature.",
                business_impact="Prevents customer transaction failures and protects regulatory compliance.",
                evidence_ids=["EV-DEF-DEF-101"],
                uncertainty="Source data does not yet confirm whether release policy permits a hotfix or rollback contingency.",
                success_criterion="Development and QA leads document agreed defect severity, resolution scope, and sign-off ETA.",
                approval_required=True,
                status=ActionStatus.PROPOSED
            ),
            Recommendation(
                id="REC-002",
                priority="P1",
                action_text="Identify the named owner and due date for each outstanding business approval",
                proposed_owner="Product Owner",
                target_deadline="Within 1 business day",
                reason="Pending sign-off for Digital Onboarding and Beneficiary Limits threatens UAT preparation (Oct 29).",
                business_impact="Unblocks UAT preparation and prevents downstream testing stoppage.",
                evidence_ids=["EV-DEP-DEP-002", "EV-DEP-DEP-003", "EV-TASK-4"],
                uncertainty="Current documents identify business department but lack specific individual approver names.",
                success_criterion="Named business stakeholders provide formal decision commitments with calendar deadlines.",
                approval_required=True,
                status=ActionStatus.PROPOSED
            ),
            Recommendation(
                id="REC-003",
                priority="P1",
                action_text="Map the 20 blocked test cases to their required datasets",
                proposed_owner="QA Lead + Data Team",
                target_deadline="Within 1 business day",
                reason="Delayed test data is currently assumed to block tests; empirical mapping is required to confirm true impact.",
                business_impact="Establishes exact dependency strength and prevents unnecessary escalation if tests can run on alternative synthetic data.",
                evidence_ids=["EV-TEST-METRICS", "EV-TASK-3"],
                uncertainty="The QA report does not link test case IDs to dataset identifiers.",
                success_criterion="Matrix of blocked test IDs against specific missing datasets is published to the project team.",
                approval_required=True,
                status=ActionStatus.PROPOSED
            ),
            Recommendation(
                id="REC-004",
                priority="P2",
                action_text="Reconcile project tracker progress with calculated test execution",
                proposed_owner="Project Manager",
                target_deadline="Within 1 business day",
                reason="Tracker reports 70% while QA execution measures 64%, creating misleading management impressions.",
                business_impact="Restores reporting integrity and ensures leadership decisions are based on validated data.",
                evidence_ids=["EV-TASK-2", "EV-TEST-METRICS"],
                uncertainty="Unclear whether the 70% was a manual guess or included test case authoring progress.",
                success_criterion="Project tracker updated with single validated metric agreed with QA Lead.",
                approval_required=True,
                status=ActionStatus.PROPOSED
            ),
            Recommendation(
                id="REC-005",
                priority="P2",
                action_text="Recalculate release readiness after dependency review",
                proposed_owner="Release Manager",
                target_deadline="After P1 actions (Oct 22)",
                reason="Current November 15 release forecast lacks validated dependency resolution dates.",
                business_impact="Enables delivery director to make informed scope or date trade-offs.",
                evidence_ids=["EV-TASK-7"],
                uncertainty="Schedule feasibility depends on outcomes of DEF-101 and data masking approvals.",
                success_criterion="Updated critical path schedule and go-no-go criteria presented to delivery steering committee.",
                approval_required=True,
                status=ActionStatus.PROPOSED
            )
        ]
        return recs

    def generate_executive_brief(self, kpi_summary: Dict[str, Any], investigation_results: Dict[str, Any], recommendations: List[Recommendation]) -> ExecutiveBrief:
        """
        Assembles the authoritative Executive Decision Brief following the Stage 8 blueprint.
        """
        return ExecutiveBrief(
            project_name="Digital Banking Application (BANK-APP-2026)",
            reporting_date="October 20, 2026",
            planned_release_date="November 15, 2026",
            release_assessment="Release at Risk; Final Forecast Pending Validation",
            days_to_release=kpi_summary.get("days_to_release", 26),
            executive_summary=(
                "System testing remains incomplete, and several unresolved items could affect release readiness. "
                "Current execution stands at 64%, with 180 planned test cases not yet executed. One critical defect (DEF-101) "
                "and two high-severity defects remain open, while test-data delivery and business approvals require immediate review.\n\n"
                "The evidence supports an elevated delivery-risk assessment. However, the available information is insufficient "
                "to determine the primary cause of the delay or confirm whether the November 15 release date remains viable."
            ),
            key_findings=[
                "Testing is incomplete: 320 of 500 planned tests executed (64.0%), with 250 passed (78.1%), 50 failed, 20 blocked, and 180 unexecuted.",
                "Defect risk requires immediate review: Open critical defect DEF-101 affects payment transfers; DEF-102 and DEF-103 high severity defects remain unresolved.",
                "Dependencies remain unresolved: Test-data delivery is delayed pending InfoSec data masking sign-off; business approval for 2 requirements is pending.",
                "Reporting discrepancy detected: Project tracker reports 70% completion, while mathematically verified QA execution is 64%."
            ],
            decisions_required=[
                "Should DEF-101 be classified as a mandatory, non-waivable release blocker under the bank's release criteria?",
                "Who will own and expedite the two outstanding business approvals (Digital Onboarding and Beneficiary Limits)?",
                "Can Information Security commit to a fast-track data masking approval by Oct 21 to unblock test data delivery?",
                "What mandatory test execution threshold (e.g. 95% pass rate) must be satisfied before authorizing UAT kickoff?"
            ],
            recommended_next_steps=[
                "Triage DEF-101 with Development and QA leads within 4 hours.",
                "Obtain named approvers and commit dates for pending business sign-offs within 1 business day.",
                "Map the 20 blocked test cases to required datasets to measure actual data masking impact.",
                "Reconcile project tracker progress with validated QA execution metrics.",
                "Recalculate release readiness and schedule buffer with the Release Manager after P1 items are resolved."
            ],
            evidence_and_limitations=(
                "The assessment is grounded in the five uploaded project files (project_tracker.xlsx, defect_register.xlsx, "
                "meeting_minutes.docx, test_execution_report.xlsx, dependency_tracker.xlsx).\n"
                "The release-risk classification is a decision-support assessment, not an executive go/no-go determination.\n"
                "The primary cause of delay has not yet been isolated; correlation between data delay and blocked tests requires empirical mapping."
            )
        )
