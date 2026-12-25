from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.problem import Problem
from app.models.workflow import Workflow, WorkflowStep, Bottleneck
from app.schemas.workflow import WorkflowResponse, WorkflowComparisonResponse

router = APIRouter(prefix="/problems/{problem_id}/workflows", tags=["Business Workflow Analysis"])

@router.get("", response_model=List[WorkflowResponse])
def get_workflows(problem_id: str, db: Session = Depends(get_db)):
    """
    Module 2: Business Workflow Analysis
    Retrieves AS-IS and TO-BE workflows, steps, and bottlenecks.
    """
    workflows = db.query(Workflow).filter(Workflow.problem_id == problem_id).all()
    if not workflows:
        # Auto-generate if not yet present
        workflows = generate_default_workflows(problem_id, db)
    return workflows

@router.post("/generate", response_model=WorkflowComparisonResponse)
def generate_workflows_endpoint(problem_id: str, db: Session = Depends(get_db)):
    """
    Analyzes bottlenecks and generates AS-IS vs TO-BE comparative workflows with Mermaid diagrams.
    """
    # Delete existing if any to refresh
    existing = db.query(Workflow).filter(Workflow.problem_id == problem_id).all()
    for w in existing:
        db.delete(w)
    db.commit()

    workflows = generate_default_workflows(problem_id, db)
    as_is = next((w for w in workflows if w.workflow_type == "AS-IS"), None)
    to_be = next((w for w in workflows if w.workflow_type == "TO-BE"), None)

    cycle_red = round(((as_is.cycle_time_minutes - to_be.cycle_time_minutes) / as_is.cycle_time_minutes) * 100, 1) if as_is else 96.7
    touch_red = round(((as_is.human_touchpoints - to_be.human_touchpoints) / as_is.human_touchpoints) * 100, 1) if as_is else 83.3
    err_red = round(((as_is.error_rate_pct - to_be.error_rate_pct) / as_is.error_rate_pct) * 100, 1) if as_is else 90.3

    return WorkflowComparisonResponse(
        as_is=as_is,
        to_be=to_be,
        cycle_time_reduction_pct=cycle_red,
        touchpoints_reduction_pct=touch_red,
        error_reduction_pct=err_red,
        projected_annual_savings=148500.0
    )

def generate_default_workflows(problem_id: str, db: Session) -> List[Workflow]:
    # 1. AS-IS Workflow
    as_is_diagram = """flowchart TD
    A[Incoming Email / Scan] --> B[Manual Sorting & Triage (10m)]
    B --> C[Manual Visual Review & Missing Info Identification (15m)]
    C --> D{Information Complete?}
    D -- No --> E[Email Vendor & Wait 24-48h (Delay)]
    D -- Yes --> F[Manual Data Entry into ERP (12m)]
    F --> G[Supervisor Paper Stamp Sign-off (8m)]
    G --> H[Final ERP Posting]
    """

    as_is = Workflow(
        problem_id=problem_id,
        workflow_type="AS-IS",
        title="Current Manual Document Intake & Processing",
        description="High-touch manual workflow with redundant verification, fragmented emails, and delayed ERP entries.",
        cycle_time_minutes=45.0,
        human_touchpoints=6,
        error_rate_pct=12.4,
        diagram_mermaid=as_is_diagram
    )
    db.add(as_is)
    db.flush()

    as_is_steps = [
        WorkflowStep(workflow_id=as_is.id, step_order=1, name="Manual Inbox Triage", actor="Clerk", duration_minutes=10.0, is_automated=False, failure_points="Misplaced attachments, inbox overflow"),
        WorkflowStep(workflow_id=as_is.id, step_order=2, name="Visual Inspection & Field Verification", actor="Clerk", duration_minutes=15.0, is_automated=False, failure_points="Human oversight of missing tax ID, math discrepancy"),
        WorkflowStep(workflow_id=as_is.id, step_order=3, name="Vendor Clarification Request", actor="Clerk", duration_minutes=2.0, is_automated=False, failure_points="24-48 hr response lag"),
        WorkflowStep(workflow_id=as_is.id, step_order=4, name="Manual ERP Keystroke Entry", actor="Clerk", duration_minutes=12.0, is_automated=False, failure_points="Typos in invoice numbers or amount"),
        WorkflowStep(workflow_id=as_is.id, step_order=5, name="Supervisor Approval Stamp", actor="Manager", duration_minutes=6.0, is_automated=False, failure_points="Queue bottleneck when manager is unavailable")
    ]
    for s in as_is_steps:
        db.add(s)

    bottlenecks = [
        Bottleneck(workflow_id=as_is.id, name="Manual Keystroke Fatigue", severity="HIGH", impact_description="Over 40 keystrokes per document creates 12.4% error rate", root_cause="Lack of OCR/Structured Extraction", recommended_remedy="Pydantic schema automated extraction"),
        Bottleneck(workflow_id=as_is.id, name="Unstandardized Missing Field Triage", severity="CRITICAL", impact_description="Documents sit in email inbox for up to 3 days waiting for manual spot checks", root_cause="No automated validation rules", recommended_remedy="Deterministic validation engine with immediate exception flags")
    ]
    for b in bottlenecks:
        db.add(b)

    # 2. TO-BE Workflow
    to_be_diagram = """flowchart TD
    A[Multi-Format Ingestion PDF/CSV/JSON] --> B[Automated Validation & Checksum]
    B --> C[AI Extraction & RAG Grounding]
    C --> D[Deterministic Policy Check]
    D --> E{Confidence >= 85% & No High-Risk Flags?}
    E -- No --> F[Human Approval Gate (1.0m Exception Review)]
    E -- Yes --> G[Automated Mock ERP Dispatch (<500ms)]
    F -- Approved --> G
    F -- Rejected --> H[Automated Quarantine Alert]
    G --> I[Audit Event & Telemetry Log]
    """

    to_be = Workflow(
        problem_id=problem_id,
        workflow_type="TO-BE",
        title="FieldOps AI Agentic Ingestion & Integration Workflow",
        description="End-to-end automated pipeline with deterministic validation, hybrid RAG policy grounding, and human-in-the-loop exception gates.",
        cycle_time_minutes=1.5,
        human_touchpoints=1,
        error_rate_pct=1.2,
        diagram_mermaid=to_be_diagram
    )
    db.add(to_be)
    db.flush()

    to_be_steps = [
        WorkflowStep(workflow_id=to_be.id, step_order=1, name="Document Ingestion & Checksum Scan", actor="FieldOps Ingestion", duration_minutes=0.1, is_automated=True),
        WorkflowStep(workflow_id=to_be.id, step_order=2, name="Semantic Chunking & Schema Extraction", actor="AI Engine", duration_minutes=0.3, is_automated=True),
        WorkflowStep(workflow_id=to_be.id, step_order=3, name="Hybrid RAG Policy Grounding", actor="Hybrid Retriever", duration_minutes=0.2, is_automated=True),
        WorkflowStep(workflow_id=to_be.id, step_order=4, name="Deterministic Policy & Limit Validation", actor="Validation Service", duration_minutes=0.1, is_automated=True),
        WorkflowStep(workflow_id=to_be.id, step_order=5, name="Human Approval Gate (Exception Only)", actor="Human Reviewer", duration_minutes=0.8, is_automated=False),
        WorkflowStep(workflow_id=to_be.id, step_order=6, name="ERP REST API Synchronization", actor="Integration Gateway", duration_minutes=0.1, is_automated=True)
    ]
    for s in to_be_steps:
        db.add(s)

    db.commit()
    return [as_is, to_be]
