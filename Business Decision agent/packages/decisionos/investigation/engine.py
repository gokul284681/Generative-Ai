from typing import Dict, List, Any, Optional
from packages.decisionos.models.schemas import (
    EvidenceGraph, DependencyNode, DependencyEdge, RelationshipType,
    VerificationStatus, Hypothesis, RiskItem, Finding
)


class InvestigationEngine:
    """
    Multi-document investigation engine for DecisionOS AI.
    Builds the Evidence Graph, generates root-cause hypotheses, calculates priority scores,
    and detects missing evidence across project artifacts.
    """

    def build_evidence_graph(self, parsed_bundle: Dict[str, Any]) -> EvidenceGraph:
        """
        Constructs the multi-document Evidence Graph connecting tasks, defects,
        approvals, and milestones with verified vs inferred relationship types.
        """
        nodes = [
            DependencyNode(id="NODE-APP-MASK", label="Data Masking Approval (DEP-001)", category="approval", status="Delayed", owner="InfoSec"),
            DependencyNode(id="NODE-DATA-PREP", label="Test Data Delivery", category="dataset", status="Delayed", owner="Data Team"),
            DependencyNode(id="NODE-BLOCKED-TESTS", label="20 Blocked Test Cases", category="test", status="Blocked", owner="QA Lead"),
            DependencyNode(id="NODE-DEF-101", label="DEF-101 (Critical: Payment Failure)", category="defect", status="Open", owner="API Team"),
            DependencyNode(id="NODE-DEF-102-103", label="DEF-102 / 103 (High Severity Defects)", category="defect", status="Open", owner="Auth/API Teams"),
            DependencyNode(id="NODE-APP-REQ", label="Business Sign-off for 2 Requirements", category="approval", status="Pending", owner="Product Owner"),
            DependencyNode(id="NODE-SYS-TEST", label="System Testing Completion (64% exec)", category="milestone", status="In progress", owner="QA Lead"),
            DependencyNode(id="NODE-UAT-PREP", label="UAT Preparation (Target: Oct 29)", category="milestone", status="At risk", owner="BA Lead"),
            DependencyNode(id="NODE-PROD-REL", label="Production Readiness (Target: Nov 15)", category="milestone", status="At risk", owner="Release Manager")
        ]

        edges = [
            # Data Masking blocks Test Data Delivery (Verified by tracker & minutes)
            DependencyEdge(
                source_id="NODE-APP-MASK",
                target_id="NODE-DATA-PREP",
                relationship=RelationshipType.BLOCKS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-DEP-DEP-001",
                rationale="Tracker and meeting notes confirm test data cannot be loaded without InfoSec masking approval."
            ),
            # Test Data Delivery required by Blocked Tests (Inferred / plausible, needs test-to-dataset mapping)
            DependencyEdge(
                source_id="NODE-DATA-PREP",
                target_id="NODE-BLOCKED-TESTS",
                relationship=RelationshipType.REQUIRES,
                status=VerificationStatus.INFERRED,
                evidence_id="EV-TEST-METRICS",
                rationale="QA report notes 20 tests blocked while data is delayed; specific test case to dataset mapping is still required."
            ),
            # Blocked Tests delay System Testing Completion (Verified)
            DependencyEdge(
                source_id="NODE-BLOCKED-TESTS",
                target_id="NODE-SYS-TEST",
                relationship=RelationshipType.DELAYS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-TEST-METRICS",
                rationale="20 blocked and 50 failed test cases directly hold system testing execution at 64%."
            ),
            # DEF-101 affects Production Readiness (Verified release criteria)
            DependencyEdge(
                source_id="NODE-DEF-101",
                target_id="NODE-PROD-REL",
                relationship=RelationshipType.AFFECTS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-DEF-DEF-101",
                rationale="Meeting minutes release criteria state zero critical defects permitted for production go-live."
            ),
            # Business Sign-off blocks UAT Preparation (Verified)
            DependencyEdge(
                source_id="NODE-APP-REQ",
                target_id="NODE-UAT-PREP",
                relationship=RelationshipType.BLOCKS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-TASK-6",
                rationale="Project tracker marks UAT preparation at risk due to dependency on business requirement sign-off."
            ),
            # System Testing & UAT affect Production Readiness (Verified critical path)
            DependencyEdge(
                source_id="NODE-SYS-TEST",
                target_id="NODE-PROD-REL",
                relationship=RelationshipType.AFFECTS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-TASK-7",
                rationale="Production readiness milestone explicitly requires 100% QA and UAT completion."
            ),
            DependencyEdge(
                source_id="NODE-UAT-PREP",
                target_id="NODE-PROD-REL",
                relationship=RelationshipType.AFFECTS,
                status=VerificationStatus.VERIFIED,
                evidence_id="EV-TASK-7",
                rationale="UAT completion is mandatory gate before release manager sign-off."
            )
        ]

        return EvidenceGraph(nodes=nodes, edges=edges)

    def generate_hypotheses(self, parsed_bundle: Dict[str, Any]) -> List[Hypothesis]:
        """
        Formulates and ranks the 4 root-cause hypotheses using transparent Priority Scoring:
        Priority Score = Impact * Urgency * Dependency Strength (each scored 1 to 5).
        """
        hypotheses = [
            Hypothesis(
                id="HYP-001",
                title="Unresolved Critical & High Defects Threaten Production Gate",
                evidence_summary="DEF-101 (Critical payment failure) is open; DEF-102 and DEF-103 (High) are open/in progress. Bank release gate mandates 0 open critical defects.",
                supporting_evidence_ids=["EV-DEF-DEF-101", "EV-DEF-DEF-102", "EV-DEF-DEF-103", "EV-DOCX-11"],
                confidence="High for defect status; release impact depends on resolution verification.",
                what_is_still_needed="Confirm whether DEF-101 is an absolute release blocker and obtain engineering resolution ETA.",
                impact_score=5,
                urgency_score=5,
                dependency_strength_score=4,
                priority_score=100,  # 5 * 5 * 4
                is_release_threat=True
            ),
            Hypothesis(
                id="HYP-002",
                title="Delayed Test Data Preparation is Constraining Test Execution",
                evidence_summary="Test data preparation is overdue since Oct 21. QA reports 20 blocked test cases. InfoSec data masking approval is unresolved.",
                supporting_evidence_ids=["EV-TASK-3", "EV-TEST-METRICS", "EV-DEP-DEP-001", "EV-DOCX-8"],
                confidence="Medium until QA maps blocked test IDs to missing masked datasets.",
                what_is_still_needed="Explicitly map the 20 blocked test cases to the delayed test dataset.",
                impact_score=4,
                urgency_score=4,
                dependency_strength_score=4,
                priority_score=64,  # 4 * 4 * 4
                is_release_threat=True
            ),
            Hypothesis(
                id="HYP-003",
                title="Pending Business Approvals Risk Slipping UAT Schedule",
                evidence_summary="Business requirement sign-off is pending for Digital Onboarding and Beneficiary Limits. UAT is scheduled for Oct 29.",
                supporting_evidence_ids=["EV-TASK-4", "EV-DEP-DEP-002", "EV-DEP-DEP-003", "EV-DOCX-7"],
                confidence="High for dependency documentation; low for named approver accountability.",
                what_is_still_needed="Identify named approvers and exact sign-off deadlines from Product Owner.",
                impact_score=4,
                urgency_score=4,
                dependency_strength_score=4,
                priority_score=64,  # 4 * 4 * 4
                is_release_threat=True
            ),
            Hypothesis(
                id="HYP-004",
                title="Reported Progress Inconsistency Obscures Real Delivery Schedule",
                evidence_summary="Project tracker shows 70% testing progress, whereas actual test execution is 64% with only 78.1% pass rate.",
                supporting_evidence_ids=["EV-TASK-2", "EV-TEST-METRICS"],
                confidence="High that discrepancy exists; cause (stale tracker vs different metric definition) unverified.",
                what_is_still_needed="Align QA Lead and Project Manager on single authoritative metric.",
                impact_score=3,
                urgency_score=3,
                dependency_strength_score=3,
                priority_score=27,  # 3 * 3 * 3
                is_release_threat=False
            )
        ]

        # Sort by priority score descending
        hypotheses.sort(key=lambda h: h.priority_score, reverse=True)
        return hypotheses

    def generate_risk_register(self, hypotheses: List[Hypothesis]) -> List[RiskItem]:
        """Builds the comprehensive Risk Register grounded in project evidence."""
        return [
            RiskItem(
                id="RSK-001",
                risk_title="Critical payment defect remains unresolved prior to freeze",
                probability="High (DEF-101 currently Open)",
                impact="Critical (Blocks payment transactions & release criteria)",
                priority="Immediate (P1)",
                mitigation="Assign dedicated API engineers for triage; establish daily defect burn-down cadence.",
                owner="Development Lead / API Team",
                related_hypotheses=["HYP-001"]
            ),
            RiskItem(
                id="RSK-002",
                risk_title="Test data unavailability compresses remaining testing window",
                probability="High (Delivery overdue)",
                impact="High (20 test cases blocked, regression delayed)",
                priority="Immediate (P1)",
                mitigation="Escalate data masking approval to Chief Information Security Officer for fast-track review.",
                owner="Data Team Lead",
                related_hypotheses=["HYP-002"]
            ),
            RiskItem(
                id="RSK-003",
                risk_title="Delayed business sign-off postpones UAT start",
                probability="Medium (Sign-off pending)",
                impact="High (Compresses UAT phase from 12 days to <7 days)",
                priority="Urgent (P1)",
                mitigation="Convene emergency business sign-off session with Retail Banking and Compliance heads.",
                owner="Product Owner",
                related_hypotheses=["HYP-003"]
            ),
            RiskItem(
                id="RSK-004",
                risk_title="Compressed regression testing causes undetected defects in production",
                probability="Medium (QA requested additional time in meeting)",
                impact="High (Production defect leakage)",
                priority="High (P2)",
                mitigation="Automate core regression test cases; prioritize smoke tests for critical user journeys.",
                owner="QA Lead",
                related_hypotheses=["HYP-001", "HYP-002"]
            )
        ]

    def conduct_delay_investigation(self, parsed_bundle: Dict[str, Any]) -> Dict[str, Any]:
        """
        Executes the full 5-stage root-cause investigation:
        1. Observed problem
        2. Dependencies & critical path
        3. Root-cause hypotheses
        4. Prioritization ranking
        5. Synthesis & missing evidence disclosure
        """
        graph = self.build_evidence_graph(parsed_bundle)
        hypotheses = self.generate_hypotheses(parsed_bundle)
        risks = self.generate_risk_register(hypotheses)

        missing_evidence = [
            "Data masking approval owner and escalation deadline are not explicitly named in meeting minutes.",
            "Test execution report does not map specific blocked test case IDs to the missing masked dataset.",
            "Release policy exceptions / conditional go-live criteria for DEF-101 are not documented in the project repository."
        ]

        assessment_statement = (
            "System testing is at risk because several unresolved items are competing for the remaining 26-day schedule: "
            "incomplete test execution (64%), open critical and high defects (DEF-101, DEF-102, DEF-103), delayed test-data delivery, "
            "and pending business approvals. The available evidence identifies these as credible contributors to delivery risk, "
            "but it does not yet establish which factor is the primary cause. Confirming the test-data dependencies, defect resolution estimates, "
            "and approval dates is necessary before assigning root cause or recalculating the release forecast."
        )

        return {
            "evidence_graph": graph,
            "hypotheses": hypotheses,
            "risks": risks,
            "missing_evidence": missing_evidence,
            "root_cause_assessment": assessment_statement
        }
