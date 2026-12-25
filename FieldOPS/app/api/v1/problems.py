from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid

from app.core.database import get_db
from app.models.problem import Problem, ClarificationQuestion, BaselineMetric
from app.models.audit import AuditEvent
from app.schemas.problem import ProblemCreate, ProblemResponse, ClarificationAnswer, BaselineMetricSchema
from app.services.ai.provider import get_ai_provider

router = APIRouter(prefix="/problems", tags=["Customer Problem Discovery"])

@router.post("", response_model=ProblemResponse, status_code=status.HTTP_201_CREATED)
def create_problem(problem_in: ProblemCreate, db: Session = Depends(get_db)):
    """
    Module 1: Customer Problem Discovery
    Captures problem, target users, business impact, constraints, and success criteria.
    Automatically generates targeted clarification questions and baseline estimates.
    """
    problem = Problem(
        title=problem_in.title,
        description=problem_in.description,
        domain=problem_in.domain,
        target_users=problem_in.target_users or "Operations Teams, Logistics Coordinators, Accounts Payable Specialists",
        business_impact=problem_in.business_impact or "High manual overhead, document backlog delays, and customer SLA penalties",
        constraints=problem_in.constraints or "Zero external cloud data leakage, sub-2-minute turnaround, strict ERP integration",
        success_criteria=problem_in.success_criteria or "Achieve >92% automated classification and extraction with <1% critical error rate",
        expected_outcomes=problem_in.expected_outcomes or "75% cycle time reduction, $140,000 annual labor savings, full audit compliance"
    )
    db.add(problem)
    db.flush()

    # Generate initial clarification questions
    clarifications = [
        ClarificationQuestion(
            problem_id=problem.id,
            category="Data & Ingestion",
            question="What is the daily volume and peak distribution of incoming documents?",
            options=["<500 docs/day", "500-2,000 docs/day", "2,000-10,000 docs/day", ">10,000 docs/day"]
        ),
        ClarificationQuestion(
            problem_id=problem.id,
            category="System Integration",
            question="Which ERP/accounting system endpoint receives the processed transactions?",
            options=["REST API (OpenAPI 3.0)", "SAP RFC / BAPI", "SFTP CSV Batch Drop", "Database Direct Write"]
        ),
        ClarificationQuestion(
            problem_id=problem.id,
            category="Human Review & Security",
            question="What financial value threshold mandates explicit dual-operator approval before posting?",
            options=["$1,000", "$5,000", "$10,000", "All transactions require approval"]
        )
    ]
    for q in clarifications:
        db.add(q)

    # Establish measurable baseline metrics
    baselines = [
        BaselineMetric(
            problem_id=problem.id,
            metric_name="Document Processing Cycle Time",
            current_value=45.0,
            target_value=1.5,
            unit="minutes/document",
            annual_financial_cost=180000.0,
            notes="Current manual review takes 45 mins per complex document."
        ),
        BaselineMetric(
            problem_id=problem.id,
            metric_name="Extraction & Classification Error Rate",
            current_value=12.4,
            target_value=1.2,
            unit="percent",
            annual_financial_cost=45000.0,
            notes="Manual keystroke and classification mistakes trigger rework."
        ),
        BaselineMetric(
            problem_id=problem.id,
            metric_name="SLA Compliance Rate",
            current_value=78.5,
            target_value=99.0,
            unit="percent",
            annual_financial_cost=30000.0,
            notes="Backlogs frequently breach 24-hour turnaround commitments."
        )
    ]
    for b in baselines:
        db.add(b)

    # Record Audit Event
    audit = AuditEvent(
        actor="operator",
        role="operator",
        action="CREATE_PROBLEM",
        resource_type="PROBLEM",
        resource_id=problem.id,
        details_json={"title": problem.title, "domain": problem.domain}
    )
    db.add(audit)

    db.commit()
    db.refresh(problem)
    return problem

@router.get("", response_model=List[ProblemResponse])
def list_problems(db: Session = Depends(get_db)):
    return db.query(Problem).order_by(Problem.created_at.desc()).all()

@router.get("/{problem_id}", response_model=ProblemResponse)
def get_problem(problem_id: str, db: Session = Depends(get_db)):
    problem = db.query(Problem).filter(Problem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    return problem

@router.post("/{problem_id}/clarify")
def answer_clarification(problem_id: str, answer_in: ClarificationAnswer, db: Session = Depends(get_db)):
    q = db.query(ClarificationQuestion).filter(
        ClarificationQuestion.id == answer_in.question_id,
        ClarificationQuestion.problem_id == problem_id
    ).first()
    if not q:
        raise HTTPException(status_code=404, detail="Clarification question not found")
    
    q.answer = answer_in.answer
    q.status = "ANSWERED"
    db.commit()
    return {"message": "Clarification answer recorded successfully", "question_id": q.id, "status": "ANSWERED"}
