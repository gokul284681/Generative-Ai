"""AI Agent Command Centre & Workflow Designer routes."""

from __future__ import annotations

import json
import uuid
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import AIAgentRecord, AgentRun, User, WorkflowDefinition, get_db
from ..services.agent_service import execute_agent_run
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus

router = APIRouter(prefix="/agents", tags=["AI Agents & Workflows"])


class AgentConfigUpdate(BaseModel):
    model_provider: str | None = None
    model_name: str | None = None
    confidence_threshold: float | None = None
    assigned_alien: str | None = None
    alien_id: str | None = None


class AgentExecuteRequest(BaseModel):
    submission_id: str | None = None
    input_notes: str = ""


class WorkflowUpdateRequest(BaseModel):
    name: str
    description: str
    sla_hours: int
    nodes: list[dict]
    edges: list[dict]


@router.get("")
def list_agents(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    agents = db.query(AIAgentRecord).all()
    return [
        {
            "id": a.id,
            "name": a.name,
            "role_type": a.role_type,
            "assigned_alien": a.assigned_alien,
            "alien_id": a.alien_id,
            "supervisor_character": a.supervisor_character,
            "model_provider": a.model_provider,
            "model_name": a.model_name,
            "status": a.status,
            "description": a.description,
            "confidence_threshold": a.confidence_threshold,
            "human_approval_required": a.human_approval_required,
            "total_runs": a.total_runs,
            "avg_latency_ms": a.avg_latency_ms,
        }
        for a in agents
    ]


@router.patch("/{agent_id}")
def update_agent_config(agent_id: str, body: AgentConfigUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    agent = db.query(AIAgentRecord).filter(AIAgentRecord.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if body.model_provider is not None:
        agent.model_provider = body.model_provider
    if body.model_name is not None:
        agent.model_name = body.model_name
    if body.confidence_threshold is not None:
        agent.confidence_threshold = body.confidence_threshold
    if body.assigned_alien is not None:
        agent.assigned_alien = body.assigned_alien
    if body.alien_id is not None:
        agent.alien_id = body.alien_id
    db.commit()

    record_audit(db, user.id, user.full_name, "agent_configured", "ai_agent", agent.id, {"alien": agent.assigned_alien})
    event_bus.publish_sync(
        "agent_configured",
        "Gwen Tennyson",
        "assistance",
        f"Gwen updated configuration for {agent.name} ({agent.assigned_alien}).",
        {"agent_id": agent.id},
    )
    return {"id": agent.id, "assigned_alien": agent.assigned_alien, "confidence_threshold": agent.confidence_threshold}


@router.post("/{agent_id}/run")
def run_agent(agent_id: str, body: AgentExecuteRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    agent = db.query(AIAgentRecord).filter(AIAgentRecord.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    run = execute_agent_run(db, agent, user.id, user.full_name, body.submission_id, body.input_notes)
    return {
        "id": run.id,
        "agent_id": run.agent_id,
        "submission_id": run.submission_id,
        "status": run.status,
        "output_summary": run.output_summary,
        "steps": json.loads(run.steps_json),
        "latency_ms": run.latency_ms,
        "created_at": run.created_at.isoformat(),
    }


@router.get("/runs/history")
def list_runs(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    runs = db.query(AgentRun).order_by(AgentRun.created_at.desc()).limit(40).all()
    return [
        {
            "id": r.id,
            "agent_id": r.agent_id,
            "submission_id": r.submission_id,
            "triggered_by": r.triggered_by,
            "status": r.status,
            "input_summary": r.input_summary,
            "output_summary": r.output_summary,
            "steps": json.loads(r.steps_json or "[]"),
            "latency_ms": r.latency_ms,
            "created_at": r.created_at.isoformat(),
        }
        for r in runs
    ]


@router.get("/workflows")
def list_workflows(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    wfs = db.query(WorkflowDefinition).all()
    return [
        {
            "id": w.id,
            "name": w.name,
            "description": w.description,
            "status": w.status,
            "sla_hours": w.sla_hours,
            "nodes": json.loads(w.nodes_json or "[]"),
            "edges": json.loads(w.edges_json or "[]"),
            "updated_at": w.updated_at.isoformat() if w.updated_at else "",
        }
        for w in wfs
    ]


@router.put("/workflows/{workflow_id}")
def save_workflow(workflow_id: str, body: WorkflowUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    wf = db.query(WorkflowDefinition).filter(WorkflowDefinition.id == workflow_id).first()
    if not wf:
        wf = WorkflowDefinition(id=workflow_id or f"wf_{uuid.uuid4().hex[:8]}", name=body.name, description=body.description)
        db.add(wf)
    wf.name = body.name
    wf.description = body.description
    wf.sla_hours = body.sla_hours
    wf.nodes_json = json.dumps(body.nodes)
    wf.edges_json = json.dumps(body.edges)
    db.commit()

    record_audit(db, user.id, user.full_name, "workflow_saved", "workflow", wf.id, {"nodes": len(body.nodes)})
    event_bus.publish_sync(
        "workflow_integration_started",
        "Kevin Levin",
        "processing",
        f"Kevin synchronized workflow '{wf.name}' ({len(body.nodes)} nodes).",
        {"workflow_id": wf.id},
    )
    return {"id": wf.id, "name": wf.name, "nodes": body.nodes, "edges": body.edges}
