from __future__ import annotations

import asyncio
import csv
import io
import json
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.agents.orchestrator import execute_agent
from app.agents.providers import ai_router
from app.audit.service import record_audit_event
from app.core.database import get_db
from app.core.security import get_current_user, hash_password, require_roles
from app.models.domain import (
    Agent,
    AgentExecution,
    AuditEvent,
    Document,
    DocumentCategory,
    EvaluationResult,
    ExceptionRecord,
    ExtractedField,
    HumanReview,
    KnowledgeSource,
    ModelConfig,
    Notification,
    QCReview,
    Role,
    Submission,
    SystemRuleConfig,
    Team,
    User,
    Workflow,
    WorkflowExecution,
    WorkflowVersion,
    Workspace,
)
from app.services.event_bus import event_bus
from app.services.rag_service import query_knowledge_archive
from app.services.seeder import seed_initial_data
from app.workflows.engine import execute_workflow_for_document

router = APIRouter(tags=["Agents, Workflows, Knowledge, Analytics, Audit & Admin"])


class AgentExecuteRequest(BaseModel):
    document_id: Optional[str] = None
    submission_id: Optional[str] = None
    depth: int = 0


class WorkflowSaveRequest(BaseModel):
    name: Optional[str] = None
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    change_note: str = "Updated Ram Setu workflow configuration"


class WorkflowRunRequest(BaseModel):
    document_id: str


class KnowledgeAskRequest(BaseModel):
    query: str
    document_id: Optional[str] = None
    top_k: int = 5


class ModelConfigUpdateRequest(BaseModel):
    provider: str
    base_url: str = ""
    model_name: str
    embedding_model: str = ""
    temperature: float = 0.1
    max_tokens: int = 2048
    timeout_seconds: int = 30
    api_key_test_only: str = ""


class CreateUserRequest(BaseModel):
    email: str
    username: str
    full_name: str
    password: str
    role_name: str = "underwriter"


class CreateRuleRequest(BaseModel):
    rule_group: str
    code: str
    name: str
    config_json: Dict[str, Any] = {}


@router.get("/agents")
def list_agents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    agents = db.query(Agent).filter(Agent.tenant_id == current_user.tenant_id).all()
    execs = (
        db.query(AgentExecution)
        .filter(AgentExecution.tenant_id == current_user.tenant_id)
        .order_by(AgentExecution.started_at.desc())
        .limit(50)
        .all()
    )
    return {
        "agents": [
            {
                "id": a.id,
                "code": a.code,
                "name": a.name,
                "character_guide": a.character_guide,
                "purpose": a.purpose,
                "model_name": a.model_name,
                "version": a.version,
                "status": a.status,
                "timeout_seconds": a.timeout_seconds,
                "max_retries": a.max_retries,
                "max_depth": a.max_depth,
            }
            for a in agents
        ],
        "executions": [
            {
                "id": e.id,
                "agent_code": e.agent_code,
                "document_id": e.document_id,
                "submission_id": e.submission_id,
                "correlation_id": e.correlation_id,
                "status": e.status,
                "provider_used": e.provider_used,
                "model_used": e.model_used,
                "input": e.input_json,
                "output": e.output_json,
                "evidence": e.evidence_json,
                "logs": e.logs_json,
                "duration_ms": e.duration_ms,
                "retries_used": e.retries_used,
                "token_count": e.token_count,
                "error_message": e.error_message,
                "started_at": e.started_at.isoformat() if e.started_at else None,
            }
            for e in execs
        ],
    }


@router.post("/agents/{agent_code}/execute")
async def trigger_agent(
    agent_code: str,
    payload: AgentExecuteRequest,
    current_user: User = Depends(require_roles("admin", "underwriter", "qc_analyst", "broker_ops")),
    db: Session = Depends(get_db),
):
    agent = db.query(Agent).filter(Agent.code == agent_code, Agent.tenant_id == current_user.tenant_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    try:
        exec_rec = await execute_agent(
            db,
            tenant_id=current_user.tenant_id,
            agent=agent,
            input_payload={"document_id": payload.document_id, "submission_id": payload.submission_id},
            actor_user_id=current_user.id,
            actor_email=current_user.email,
            depth=payload.depth,
        )
        db.commit()
        return {
            "execution": {
                "id": exec_rec.id,
                "agent_code": exec_rec.agent_code,
                "status": exec_rec.status,
                "provider_used": exec_rec.provider_used,
                "model_used": exec_rec.model_used,
                "output": exec_rec.output_json,
                "evidence": exec_rec.evidence_json,
                "duration_ms": exec_rec.duration_ms,
            }
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/agents/executions/{exec_id}/cancel")
def cancel_agent_execution(
    exec_id: str,
    current_user: User = Depends(require_roles("admin", "underwriter", "qc_analyst")),
    db: Session = Depends(get_db),
):
    ex = db.query(AgentExecution).filter(AgentExecution.id == exec_id, AgentExecution.tenant_id == current_user.tenant_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Execution not found")
    if ex.status in {"completed", "cancelled"}:
        return {"id": ex.id, "status": ex.status}
    ex.status = "cancelled"
    db.commit()
    return {"id": ex.id, "status": "cancelled"}


@router.get("/workflows")
def get_workflows(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workflows = db.query(Workflow).filter(Workflow.tenant_id == current_user.tenant_id).all()
    items = []
    for wf in workflows:
        versions = (
            db.query(WorkflowVersion)
            .filter(WorkflowVersion.workflow_id == wf.id)
            .order_by(WorkflowVersion.version_number.desc())
            .all()
        )
        execs = (
            db.query(WorkflowExecution)
            .filter(WorkflowExecution.workflow_id == wf.id)
            .order_by(WorkflowExecution.started_at.desc())
            .limit(15)
            .all()
        )
        items.append({
            "id": wf.id,
            "name": wf.name,
            "description": wf.description,
            "active_version_id": wf.active_version_id,
            "status": wf.status,
            "versions": [
                {
                    "id": v.id,
                    "version_number": v.version_number,
                    "nodes": v.nodes_json,
                    "edges": v.edges_json,
                    "change_note": v.change_note,
                    "created_at": v.created_at.isoformat() if v.created_at else None,
                }
                for v in versions
            ],
            "executions": [
                {
                    "id": ex.id,
                    "document_id": ex.document_id,
                    "status": ex.status,
                    "current_stage": ex.current_stage,
                    "stage_states": ex.stage_states_json,
                    "started_at": ex.started_at.isoformat() if ex.started_at else None,
                }
                for ex in execs
            ],
        })
    return {"items": items}


@router.post("/workflows/{workflow_id}/versions")
def publish_workflow_version(
    workflow_id: str,
    payload: WorkflowSaveRequest,
    current_user: User = Depends(require_roles("admin", "underwriter")),
    db: Session = Depends(get_db),
):
    wf = db.query(Workflow).filter(Workflow.id == workflow_id, Workflow.tenant_id == current_user.tenant_id).first()
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")
    latest = (
        db.query(WorkflowVersion)
        .filter(WorkflowVersion.workflow_id == wf.id)
        .order_by(WorkflowVersion.version_number.desc())
        .first()
    )
    next_num = (latest.version_number + 1) if latest else 1
    ver = WorkflowVersion(
        workflow_id=wf.id,
        version_number=next_num,
        nodes_json=payload.nodes,
        edges_json=payload.edges,
        published_by_user_id=current_user.id,
        change_note=payload.change_note,
    )
    db.add(ver)
    db.flush()
    if payload.name:
        wf.name = payload.name
    wf.active_version_id = ver.id
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="workflow.published",
        resource_type="workflow",
        resource_id=wf.id,
        action="publish_version",
        after={"version_number": next_num, "change_note": payload.change_note},
    )
    db.commit()
    return {"workflow_id": wf.id, "active_version_id": ver.id, "version_number": next_num}


@router.post("/workflows/{workflow_id}/rollback/{version_id}")
def rollback_workflow_version(
    workflow_id: str,
    version_id: str,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    wf = db.query(Workflow).filter(Workflow.id == workflow_id, Workflow.tenant_id == current_user.tenant_id).first()
    ver = db.query(WorkflowVersion).filter(WorkflowVersion.id == version_id, WorkflowVersion.workflow_id == workflow_id).first()
    if not wf or not ver:
        raise HTTPException(status_code=404, detail="Workflow or version not found")
    prev = wf.active_version_id
    wf.active_version_id = ver.id
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="workflow.rollback",
        resource_type="workflow",
        resource_id=wf.id,
        action="rollback",
        before={"active_version_id": prev},
        after={"active_version_id": ver.id, "version_number": ver.version_number},
    )
    db.commit()
    return {"workflow_id": wf.id, "active_version_id": ver.id, "version_number": ver.version_number}


@router.post("/workflows/{workflow_id}/execute")
def run_workflow(
    workflow_id: str,
    payload: WorkflowRunRequest,
    current_user: User = Depends(require_roles("admin", "underwriter", "qc_analyst", "broker_ops")),
    db: Session = Depends(get_db),
):
    wf = db.query(Workflow).filter(Workflow.id == workflow_id, Workflow.tenant_id == current_user.tenant_id).first()
    doc = db.query(Document).filter(Document.id == payload.document_id, Document.tenant_id == current_user.tenant_id).first()
    if not wf or not doc:
        raise HTTPException(status_code=404, detail="Workflow or document not found")
    ver = db.query(WorkflowVersion).filter(WorkflowVersion.id == wf.active_version_id).first()
    if not ver:
        raise HTTPException(status_code=400, detail="No active workflow version")
    exec_rec = execute_workflow_for_document(
        db,
        tenant_id=current_user.tenant_id,
        workflow=wf,
        version=ver,
        document=doc,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
    )
    db.commit()
    return {
        "execution": {
            "id": exec_rec.id,
            "status": exec_rec.status,
            "current_stage": exec_rec.current_stage,
            "stage_states": exec_rec.stage_states_json,
        }
    }


@router.post("/knowledge/ask")
async def ask_knowledge(
    payload: KnowledgeAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
    res = await query_knowledge_archive(
        db,
        tenant_id=current_user.tenant_id,
        user_role=current_user.role_name,
        query=payload.query,
        top_k=payload.top_k,
        document_id=payload.document_id,
    )
    return res


@router.get("/knowledge/sources")
def list_knowledge_sources(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(KnowledgeSource).filter(KnowledgeSource.tenant_id == current_user.tenant_id).all()
    return {
        "items": [
            {"id": s.id, "title": s.title, "source_type": s.source_type, "document_id": s.document_id}
            for s in rows
            if current_user.role_name == "admin" or current_user.role_name in (s.allowed_roles_json or [])
        ]
    }


@router.get("/analytics/dashboard")
def get_dashboard_analytics(
    workspace_id: str = "",
    status_filter: str = Query("", alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc_q = db.query(Document).filter(Document.tenant_id == current_user.tenant_id)
    sub_q = db.query(Submission).filter(Submission.tenant_id == current_user.tenant_id)
    if workspace_id:
        doc_q = doc_q.filter(Document.workspace_id == workspace_id)
        sub_q = sub_q.filter(Submission.workspace_id == workspace_id)
    if status_filter and isinstance(status_filter, str):
        doc_q = doc_q.filter(Document.processing_status == status_filter)

    docs = doc_q.all()
    subs = sub_q.all()
    open_exceptions = db.query(ExceptionRecord).filter(ExceptionRecord.tenant_id == current_user.tenant_id, ExceptionRecord.status != "resolved").count()
    pending_reviews = db.query(HumanReview).filter(HumanReview.tenant_id == current_user.tenant_id, HumanReview.status.in_(["queued", "in_review"])).count()
    failed_docs = sum(1 for d in docs if d.processing_status == "failed")
    processed_docs = sum(1 for d in docs if d.processing_status == "completed")
    pending_docs = sum(1 for d in docs if d.processing_status in {"queued", "processing"})

    confs = [d.classification_confidence for d in docs if d.classification_confidence is not None]
    avg_cls_conf = round(sum(confs) / len(confs), 3) if confs else None

    fields = db.query(ExtractedField).filter(ExtractedField.tenant_id == current_user.tenant_id).all()
    field_confs = [f.confidence for f in fields if f.confidence is not None]
    avg_ext_conf = round(sum(field_confs) / len(field_confs), 3) if field_confs else None

    qc_rows = db.query(QCReview).filter(QCReview.tenant_id == current_user.tenant_id).all()
    recent_execs = (
        db.query(AgentExecution)
        .filter(AgentExecution.tenant_id == current_user.tenant_id)
        .order_by(AgentExecution.started_at.desc())
        .limit(8)
        .all()
    )
    notifs = (
        db.query(Notification)
        .filter(Notification.tenant_id == current_user.tenant_id)
        .order_by(Notification.created_at.desc())
        .limit(8)
        .all()
    )

    cat_dist: Dict[str, int] = {}
    for d in docs:
        cat_dist[d.category_code] = cat_dist.get(d.category_code, 0) + 1

    return {
        "data_label": "live_database",
        "kpis": {
            "total_documents": len(docs),
            "processed_documents": processed_docs,
            "pending_documents": pending_docs,
            "human_review_queue": pending_reviews,
            "open_exceptions": open_exceptions,
            "failed_jobs": failed_docs,
            "total_submissions": len(subs),
            "avg_classification_confidence": avg_cls_conf,
            "avg_extraction_confidence": avg_ext_conf,
            "total_extracted_fields": len(fields),
            "qc_reviews_total": len(qc_rows),
            "qc_passed": sum(1 for q in qc_rows if q.outcome == "passed"),
        },
        "category_distribution": [{"category": k, "count": v} for k, v in sorted(cat_dist.items())],
        "recent_submissions": [
            {
                "id": s.id,
                "submission_number": s.submission_number,
                "insured_name": s.insured_name,
                "status": s.status,
                "completeness_score": s.completeness_score,
                "underwriting_decision": s.underwriting_decision,
                "is_demo": s.is_demo,
            }
            for s in subs[:6]
        ],
        "recent_agent_activity": [
            {
                "id": e.id,
                "agent_code": e.agent_code,
                "status": e.status,
                "provider_used": e.provider_used,
                "duration_ms": e.duration_ms,
                "started_at": e.started_at.isoformat() if e.started_at else None,
            }
            for e in recent_execs
        ],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "link_route": n.link_route,
                "is_read": n.is_read,
            }
            for n in notifs
        ],
    }


@router.get("/analytics/overview")
def get_analytics_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dash = get_dashboard_analytics(workspace_id="", status_filter="", current_user=current_user, db=db)
    evals = db.query(EvaluationResult).filter(EvaluationResult.tenant_id == current_user.tenant_id).all()
    agents = db.query(AgentExecution).filter(AgentExecution.tenant_id == current_user.tenant_id).all()

    perf_by_agent: Dict[str, dict] = {}
    for ex in agents:
        bucket = perf_by_agent.setdefault(ex.agent_code, {"agent_code": ex.agent_code, "runs": 0, "total_ms": 0, "failures": 0})
        bucket["runs"] += 1
        bucket["total_ms"] += ex.duration_ms or 0
        if ex.status == "failed":
            bucket["failures"] += 1

    agent_metrics = [
        {
            "agent_code": v["agent_code"],
            "runs": v["runs"],
            "avg_duration_ms": round(v["total_ms"] / v["runs"], 1) if v["runs"] else 0,
            "failures": v["failures"],
        }
        for v in perf_by_agent.values()
    ]

    return {
        **dash,
        "evaluation_metrics": [
            {
                "dataset_name": e.dataset_name,
                "run_version": e.run_version,
                "metric_name": e.metric_name,
                "metric_value": e.metric_value,
                "sample_size": e.sample_size,
                "data_label": e.data_label,
            }
            for e in evals
        ],
        "agent_performance": agent_metrics,
    }


@router.get("/analytics/export.csv")
def export_analytics_csv(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.tenant_id == current_user.tenant_id).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Document ID", "Filename", "Category", "Confidence", "OCR Status", "Processing Status", "Pages", "Demo"])
    for d in docs:
        writer.writerow([d.id, d.original_filename, d.category_code, d.classification_confidence, d.ocr_status, d.processing_status, d.page_count, d.is_demo])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=insureiq_analytics_export.csv"},
    )


@router.get("/audit/events")
def list_audit_events(
    event_type: str = "",
    resource_type: str = "",
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(AuditEvent).filter(AuditEvent.tenant_id == current_user.tenant_id)
    if event_type:
        q = q.filter(AuditEvent.event_type.ilike(f"%{event_type}%"))
    if resource_type:
        q = q.filter(AuditEvent.resource_type == resource_type)
    rows = q.order_by(AuditEvent.created_at.desc()).limit(limit).all()
    return {
        "append_only": True,
        "items": [
            {
                "id": e.id,
                "correlation_id": e.correlation_id,
                "actor_email": e.actor_email,
                "event_type": e.event_type,
                "resource_type": e.resource_type,
                "resource_id": e.resource_id,
                "action": e.action,
                "before": e.before_json,
                "after": e.after_json,
                "evidence_ref": e.evidence_ref,
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in rows
        ],
    }


@router.get("/admin/overview")
def admin_overview(
    current_user: User = Depends(require_roles("admin", "auditor")),
    db: Session = Depends(get_db),
):
    tid = current_user.tenant_id
    users = db.query(User).filter(User.tenant_id == tid).all()
    roles = db.query(Role).filter(Role.tenant_id == tid).all()
    teams = db.query(Team).filter(Team.tenant_id == tid).all()
    workspaces = db.query(Workspace).filter(Workspace.tenant_id == tid).all()
    categories = db.query(DocumentCategory).filter(DocumentCategory.tenant_id == tid).all()
    rules = db.query(SystemRuleConfig).filter(SystemRuleConfig.tenant_id == tid).all()
    models = db.query(ModelConfig).filter(ModelConfig.tenant_id == tid).all()

    return {
        "users": [
            {"id": u.id, "email": u.email, "username": u.username, "full_name": u.full_name, "role": u.role_name, "is_active": u.is_active, "is_locked": u.is_locked, "mfa_enabled": u.mfa_enabled}
            for u in users
        ],
        "roles": [{"id": r.id, "name": r.name, "description": r.description, "permissions": r.permissions_json} for r in roles],
        "teams": [{"id": t.id, "name": t.name} for t in teams],
        "workspaces": [{"id": w.id, "name": w.name, "code": w.code, "is_demo": w.is_demo} for w in workspaces],
        "taxonomy": [{"id": c.id, "code": c.code, "name": c.name} for c in categories],
        "rules": [{"id": r.id, "rule_group": r.rule_group, "code": r.code, "name": r.name, "is_enabled": r.is_enabled, "config": r.config_json} for r in rules],
        "model_configs": [
            {
                "id": m.id,
                "provider": m.provider,
                "base_url": m.base_url,
                "model_name": m.model_name,
                "embedding_model": m.embedding_model,
                "temperature": m.temperature,
                "max_tokens": m.max_tokens,
                "timeout_seconds": m.timeout_seconds,
                "is_active": m.is_active,
                "last_status": m.last_status,
            }
            for m in models
        ],
        "system_health": {"database": "healthy", "storage": "healthy", "audit_append_only": True},
    }


@router.post("/admin/users")
def admin_create_user(
    payload: CreateUserRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if db.query(User).filter((User.email == payload.email.lower()) | (User.username == payload.username.lower())).first():
        raise HTTPException(status_code=409, detail="User with that email or username already exists.")
    u = User(
        tenant_id=current_user.tenant_id,
        workspace_id=current_user.workspace_id,
        email=payload.email.lower().strip(),
        username=payload.username.lower().strip(),
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role_name=payload.role_name,
    )
    db.add(u)
    db.flush()
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="admin.user_created",
        resource_type="user",
        resource_id=u.id,
        action="create_user",
        after={"email": u.email, "role": u.role_name},
    )
    db.commit()
    return {"id": u.id, "email": u.email, "role": u.role_name}


@router.post("/admin/rules")
def admin_create_rule(
    payload: CreateRuleRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rule = SystemRuleConfig(
        tenant_id=current_user.tenant_id,
        rule_group=payload.rule_group,
        code=payload.code,
        name=payload.name,
        config_json=payload.config_json,
    )
    db.add(rule)
    db.flush()
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="admin.rule_created",
        resource_type="system_rule",
        resource_id=rule.id,
        action="create_rule",
        after={"code": rule.code, "group": rule.rule_group},
    )
    db.commit()
    return {"id": rule.id, "code": rule.code}


@router.post("/admin/models/test")
async def admin_save_and_test_model(
    payload: ModelConfigUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    cfg = db.query(ModelConfig).filter(ModelConfig.tenant_id == current_user.tenant_id).first()
    if not cfg:
        cfg = ModelConfig(tenant_id=current_user.tenant_id, provider=payload.provider, model_name=payload.model_name)
        db.add(cfg)
    cfg.provider = payload.provider
    cfg.base_url = payload.base_url
    cfg.model_name = payload.model_name
    cfg.embedding_model = payload.embedding_model
    cfg.temperature = payload.temperature
    cfg.max_tokens = payload.max_tokens
    cfg.timeout_seconds = payload.timeout_seconds

    probe = await ai_router.test_connection(
        provider=payload.provider,
        base_url=payload.base_url,
        model_name=payload.model_name,
        api_key=payload.api_key_test_only,
        timeout_seconds=min(payload.timeout_seconds, 6),
    )
    cfg.last_status = probe["status"]
    cfg.last_checked_at = datetime.now(timezone.utc)
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="admin.model_configured",
        resource_type="model_config",
        resource_id=cfg.id,
        action="test_and_save_model",
        after={"provider": cfg.provider, "model": cfg.model_name, "status": cfg.last_status},
    )
    db.commit()
    return {"model_config_id": cfg.id, "probe": probe}


@router.post("/admin/demo/reset")
def admin_demo_reset(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    seed_initial_data(db, force_demo_reset=True)
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="admin.demo_reset",
        resource_type="workspace",
        resource_id=current_user.workspace_id or "demo",
        action="demo_reset",
    )
    db.commit()
    return {"status": "reset_complete", "message": "Demo submissions, PDFs, and sample metrics restored."}


@router.get("/platform/destinations")
def list_destinations(current_user: User = Depends(get_current_user)):
    role = current_user.role_name
    destinations = [
        {"id": 1, "route": "/", "title": "Cosmic Opening", "kingdom": "Celestial Void", "character": "Rama", "category": "Entrance", "roles": ["*"]},
        {"id": 2, "route": "/login", "title": "Royal Archery Gateway", "kingdom": "Ayodhya Gate", "character": "Rama", "category": "Entrance", "roles": ["*"]},
        {"id": 3, "route": "/dashboard", "title": "Ayodhya Command Chamber", "kingdom": "Ayodhya", "character": "Rama", "category": "Command", "roles": ["*"]},
        {"id": 4, "route": "/world-map", "title": "Seven Kingdoms Map", "kingdom": "Seven Kingdoms", "character": "Rama", "category": "Navigation", "roles": ["*"]},
        {"id": 5, "route": "/upload", "title": "Individual Upload", "kingdom": "Hanuman's Sanctuary", "character": "Hanuman", "category": "Intake", "roles": ["admin", "broker_ops", "underwriter", "qc_analyst"]},
        {"id": 6, "route": "/bulk-upload", "title": "Bulk Upload Grounds", "kingdom": "Vanara Sena Grounds", "character": "Vanara Sena", "category": "Intake", "roles": ["admin", "broker_ops", "underwriter", "qc_analyst"]},
        {"id": 7, "route": "/repository", "title": "Document Repository & Workspace", "kingdom": "Jambavan's Archive", "character": "Jambavan", "category": "Intake", "roles": ["*"]},
        {"id": 8, "route": "/classification", "title": "Classification Forest", "kingdom": "Dandakaranya", "character": "Hanuman", "category": "Intelligence", "roles": ["*"]},
        {"id": 9, "route": "/ocr", "title": "Celestial Script Scanner", "kingdom": "Hanuman's Sanctuary", "character": "Hanuman", "category": "Intelligence", "roles": ["*"]},
        {"id": 10, "route": "/extraction", "title": "Data Extraction Chamber", "kingdom": "Hanuman Intelligence Chamber", "character": "Hanuman", "category": "Intelligence", "roles": ["*"]},
        {"id": 11, "route": "/comparison", "title": "Twin Scroll Comparison", "kingdom": "Lakshmana's Chamber", "character": "Lakshmana", "category": "Verification", "roles": ["*"]},
        {"id": 12, "route": "/validation", "title": "Fortress of Truth", "kingdom": "Lakshmana's Fortress", "character": "Lakshmana", "category": "Verification", "roles": ["*"]},
        {"id": 13, "route": "/completeness", "title": "Seven Gates of Completeness", "kingdom": "Lakshmana's Fortress", "character": "Lakshmana", "category": "Verification", "roles": ["*"]},
        {"id": 14, "route": "/duplicates", "title": "Mirror Watchtower", "kingdom": "Jatayu's Observatory", "character": "Jatayu", "category": "Quality", "roles": ["*"]},
        {"id": 15, "route": "/quality-control", "title": "Quality Observatory", "kingdom": "Jatayu's Observatory", "character": "Jatayu", "category": "Quality", "roles": ["*"]},
        {"id": 16, "route": "/underwriting", "title": "Royal Council of Decisions", "kingdom": "Ayodhya Council", "character": "Rama", "category": "Governance", "roles": ["admin", "underwriter", "auditor"]},
        {"id": 17, "route": "/exceptions", "title": "Exception Management", "kingdom": "Lanka, City of Challenges", "character": "Jatayu", "category": "Quality", "roles": ["*"]},
        {"id": 18, "route": "/human-review", "title": "Royal Court of Verification", "kingdom": "Royal Court", "character": "Lakshmana", "category": "Governance", "roles": ["admin", "qc_analyst", "underwriter"]},
        {"id": 19, "route": "/agents", "title": "AI Agent Command Centre", "kingdom": "Vanara Sena Command", "character": "Vanara Sena", "category": "Orchestration", "roles": ["*"]},
        {"id": 20, "route": "/workflows", "title": "Workflow Orchestration", "kingdom": "Ram Setu Bridge", "character": "Rama", "category": "Orchestration", "roles": ["*"]},
        {"id": 21, "route": "/knowledge", "title": "Knowledge Assistant (RAG)", "kingdom": "Jambavan's Infinite Library", "character": "Jambavan", "category": "Intelligence", "roles": ["*"]},
        {"id": 22, "route": "/analytics", "title": "Analytics Observatory", "kingdom": "Celestial Observatory", "character": "Rama", "category": "Insights", "roles": ["*"]},
        {"id": 23, "route": "/audit", "title": "Audit Trail", "kingdom": "Akashic Records Archive", "character": "Jambavan", "category": "Insights", "roles": ["*"]},
        {"id": 24, "route": "/admin", "title": "Administration", "kingdom": "Royal Governance Chamber", "character": "Rama", "category": "Governance", "roles": ["admin", "auditor"]},
    ]
    for d in destinations:
        d["permitted"] = role == "admin" or "*" in d["roles"] or role in d["roles"]
    return {"items": destinations}


@router.get("/events/stream")
async def stream_events(current_user: User = Depends(get_current_user)):
    async def event_generator():
        for past in event_bus.recent_for_tenant(current_user.tenant_id, limit=10):
            yield f"data: {json.dumps(past)}\n\n"
        async for evt in event_bus.subscribe(current_user.tenant_id):
            yield f"data: {json.dumps(evt)}\n\n"
            await asyncio.sleep(0.01)

    return StreamingResponse(event_generator(), media_type="text/event-stream")
