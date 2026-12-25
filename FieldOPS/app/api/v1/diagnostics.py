from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.core.database import get_db
from app.models.diagnostic import EngineeringIncident
from app.services.diagnostics.rca_engine import rca_engine

router = APIRouter(prefix="/diagnostics", tags=["Engineering Diagnostics"])

@router.get("/incidents")
def list_incidents(limit: int = 50, db: Session = Depends(get_db)):
    """
    Module 8: Engineering Diagnostics
    Retrieves recorded engineering incidents, root causes, and remediation runbooks.
    """
    incidents = rca_engine.get_recent_incidents(db, limit)
    if not incidents:
        # Seed an initial incident if empty
        inc = rca_engine.analyze_incident(
            db=db,
            title="Downstream ERP Gateway Socket Timeout",
            error_category="API_TIMEOUT",
            affected_component="Enterprise ERP Connector",
            stack_trace="TimeoutError: Downstream ERP Gateway timed out after 1500ms (HTTP 504)\n  at mock_erp_service.post_record (line 28)",
            metadata={"endpoint": "/api/v1/mock-erp/records", "threshold_ms": 1500}
        )
        incidents = [inc]
    return incidents

@router.post("/analyze")
def analyze_error(
    title: str = Body(...),
    error_category: str = Body(...),
    affected_component: str = Body(...),
    stack_trace: str = Body(...),
    metadata: Optional[Dict[str, Any]] = Body(None),
    db: Session = Depends(get_db)
):
    """
    Ingests runtime error traces and generates Root Cause Analysis (RCA) with remediation steps.
    """
    incident = rca_engine.analyze_incident(
        db=db,
        title=title,
        error_category=error_category,
        affected_component=affected_component,
        stack_trace=stack_trace,
        metadata=metadata
    )
    return incident

@router.post("/incidents/{incident_id}/resolve")
def resolve_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = rca_engine.resolve_incident(db, incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return {"message": f"Incident {inc.incident_number} marked as resolved", "resolved": True}
