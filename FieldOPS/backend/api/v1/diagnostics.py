from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.telemetry import IncidentLog
from backend.schemas.telemetry import IncidentLogResponse
from backend.services.diagnostics_service import DiagnosticsService

router = APIRouter(prefix="/diagnostics", tags=["Engineering Diagnostics"])

@router.get("/health")
def get_system_health(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Inspects database, file storage, security layers, and runtime environment."""
    return DiagnosticsService.inspect_system_health(db)

@router.get("/incidents", response_model=List[IncidentLogResponse])
def list_incidents(db: Session = Depends(get_db)):
    """Lists logged operational incidents, error categories, stack traces, and Root Cause Analyses."""
    DiagnosticsService.seed_initial_diagnostics(db)
    return db.query(IncidentLog).order_by(IncidentLog.created_at.desc()).all()
