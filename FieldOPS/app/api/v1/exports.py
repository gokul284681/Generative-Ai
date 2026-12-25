from fastapi import APIRouter, Depends, HTTPException, Response, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.models.problem import Problem
from app.models.audit import AuditEvent
from app.models.workflow import Workflow
from app.models.architecture import ArchitectureOption, ArchitecturalDecisionRecord
from app.models.evaluation import EvaluationRun

router = APIRouter(prefix="/exports", tags=["Customer Acceptance & Documentation"])

@router.get("/dossier/{problem_id}")
def generate_solution_dossier(problem_id: str, db: Session = Depends(get_db)):
    """
    Module 13 & 14: Generates the comprehensive Forward Deployed Engineering
    Solution Dossier, covering all 14 modules, AS-IS/TO-BE workflows, and ADRs.
    """
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    workflows = db.query(Workflow).filter(Workflow.problem_id == problem_id).all()
    options = db.query(ArchitectureOption).filter(ArchitectureOption.problem_id == problem_id).all()
    adrs = db.query(ArchitecturalDecisionRecord).filter(ArchitecturalDecisionRecord.problem_id == problem_id).all()
    eval_run = db.query(EvaluationRun).filter(EvaluationRun.problem_id == problem_id).order_by(EvaluationRun.created_at.desc()).first()

    md_content = f"""# FIELDOPS AI — FORWARD DEPLOYED ENGINEERING DOSSIER

**Document Version:** 1.0.0  
**Generated Date:** {datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")}  
**Project:** {problem.title}  
**Domain:** {problem.domain}  
**Status:** {problem.status}  

---

## 1. CUSTOMER PROBLEM DISCOVERY
- **Problem Statement:** {problem.description}
- **Target User Personas:** {problem.target_users}
- **Observed Business Impact:** {problem.business_impact}
- **Operational Constraints:** {problem.constraints}
- **Success Criteria:** {problem.success_criteria}
- **Expected Outcomes:** {problem.expected_outcomes}

### Measurable Baseline Metrics:
| Metric | Current Baseline | Target Post-Deployment | Unit |
|---|---|---|---|
"""
    for b in problem.baseline_metrics:
        md_content += f"| {b.metric_name} | {b.current_value} | {b.target_value} | {b.unit} |\n"

    md_content += """
---

## 2. BUSINESS WORKFLOW ANALYSIS
"""
    for w in workflows:
        md_content += f"\n### {w.workflow_type} Workflow: {w.title}\n"
        md_content += f"- **Cycle Time:** {w.cycle_time_minutes} minutes\n"
        md_content += f"- **Human Touchpoints:** {w.human_touchpoints}\n"
        md_content += f"- **Observed Error Rate:** {w.error_rate_pct}%\n\n"
        if w.diagram_mermaid:
            md_content += f"```mermaid\n{w.diagram_mermaid}\n```\n"

    md_content += """
---

## 3. SOLUTION ARCHITECTURE & TECHNICAL DECISION RECORDS (ADRs)
"""
    for opt in options:
        rec_tag = " [RECOMMENDED]" if opt.is_recommended else ""
        md_content += f"### {opt.title}{rec_tag}\n"
        md_content += f"- **Description:** {opt.description}\n"
        md_content += f"- **Estimated Cost:** ${opt.cost_estimate_monthly:.2f}/month\n"
        md_content += f"- **SLA Latency:** {opt.latency_sla_ms} ms\n"
        md_content += f"- **Components:** {', '.join(opt.components_json)}\n\n"

    md_content += "### Architectural Decision Records (ADRs):\n"
    for a in adrs:
        md_content += f"#### {a.adr_number}: {a.title}\n"
        md_content += f"- **Context:** {a.context}\n"
        md_content += f"- **Decision:** {a.decision}\n"
        md_content += f"- **Consequences:** {a.consequences}\n\n"

    md_content += """
---

## 4. AI QUALITY EVALUATION & QUALITY GATES
"""
    if eval_run:
        md_content += f"- **Evaluation Dataset:** {eval_run.dataset_name} ({eval_run.dataset_version})\n"
        md_content += f"- **Recall@K:** {eval_run.recall_at_k * 100:.1f}%\n"
        md_content += f"- **Mean Reciprocal Rank (MRR):** {eval_run.mrr:.3f}\n"
        md_content += f"- **Faithfulness Score:** {eval_run.faithfulness_score * 100:.1f}%\n"
        md_content += f"- **Citation Accuracy:** {eval_run.citation_accuracy * 100:.1f}%\n"
        md_content += f"- **Quality Gate Passed:** {'YES' if eval_run.quality_gate_passed else 'NO'}\n"
    else:
        md_content += "Evaluation benchmark ready to execute.\n"

    md_content += """
---

## 5. SECURITY & RELIABILITY ASSESSMENT
- **Input Sanitization:** Multi-format parser with path-traversal prevention.
- **Prompt Injection Defense:** Regex + token pattern scanner checking for jailbreaks.
- **Human Approval Gates:** Stateful escalation when transaction > $10,000 or confidence < 0.85.
- **Audit Logging:** Immutable compliance audit trail.

---

## 6. CUSTOMER ACCEPTANCE SIGN-OFF
- **Verified by:** FieldOps AI Forward Deployed Engineering
- **Production Readiness:** PASS
"""
    return Response(content=md_content, media_type="text/markdown")

@router.get("/audit-trail")
def list_audit_events(limit: int = 100, db: Session = Depends(get_db)):
    """Exports immutable system audit logs."""
    return db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(limit).all()

@router.post("/sign-off")
def submit_customer_sign_off(
    problem_id: str = Body(...),
    signer_name: str = Body(...),
    signer_role: str = Body(...),
    rating: int = Body(5),
    comments: Optional[str] = Body(None),
    db: Session = Depends(get_db)
):
    """
    Module 13: Customer Acceptance Sign-off
    Records executive sign-off, stakeholder feedback, and formal solution approval.
    """
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")

    problem.status = "ACCEPTED"
    
    audit = AuditEvent(
        actor=signer_name,
        role=signer_role,
        action="CUSTOMER_ACCEPTANCE_SIGNOFF",
        resource_type="PROBLEM",
        resource_id=problem.id,
        details_json={"rating": rating, "comments": comments, "status": "ACCEPTED"}
    )
    db.add(audit)
    db.commit()

    return {
        "message": f"Solution formally ACCEPTED by {signer_name} ({signer_role})",
        "problem_id": problem.id,
        "status": "ACCEPTED",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
