from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.models.telemetry import ModelCallRecord, AuditEvent
from backend.schemas.telemetry import ModelCallResponse, TokenCostSummaryResponse, AuditEventResponse
from backend.services.token_cost_service import TokenCostService

router = APIRouter(prefix="/telemetry", tags=["Token Metrics & Observability"])

@router.get("/summary", response_model=TokenCostSummaryResponse)
def get_telemetry_summary(db: Session = Depends(get_db)):
    """Provides aggregated token metrics, costs by model and stage, and average latencies."""
    return TokenCostService.get_summary(db)

@router.get("/model-calls", response_model=List[ModelCallResponse])
def list_model_calls(limit: int = 50, db: Session = Depends(get_db)):
    """Lists granular model invocations with exact input/output/cached token breakdowns."""
    return db.query(ModelCallRecord).order_by(ModelCallRecord.started_at.desc()).limit(limit).all()

@router.get("/audit-events", response_model=List[AuditEventResponse])
def list_audit_events(limit: int = 50, db: Session = Depends(get_db)):
    """Lists security and compliance audit events."""
    return db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(limit).all()
