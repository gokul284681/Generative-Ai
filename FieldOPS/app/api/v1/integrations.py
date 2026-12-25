from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.core.database import get_db
from app.models.integration import MockERPRecord
from app.schemas.integration import MockERPRecordCreate, MockERPRecordResponse
from app.services.integrations.mock_erp import mock_erp_service

router = APIRouter(prefix="/mock-erp", tags=["System Integration"])

@router.get("/records", response_model=List[MockERPRecordResponse])
def list_erp_records(limit: int = 50, db: Session = Depends(get_db)):
    """
    Module 7: System Integration
    Retrieves synchronized records committed to the Mock Enterprise ERP system.
    """
    return mock_erp_service.list_records(db, limit)

@router.post("/records", response_model=Dict[str, Any])
def post_erp_record(record_in: MockERPRecordCreate, db: Session = Depends(get_db)):
    """
    Simulates external enterprise REST endpoint committing operational records.
    """
    try:
        res = mock_erp_service.post_record(
            db=db,
            record_type=record_in.record_type,
            reference_number=record_in.reference_number,
            payload=record_in.payload
        )
        return res
    except TimeoutError as te:
        raise HTTPException(status_code=504, detail=str(te))
    except RuntimeError as re:
        raise HTTPException(status_code=500, detail=str(re))

@router.post("/simulate-failure")
def configure_failure_mode(mode: Optional[str] = Body(None, embed=True)):
    """
    Configures downstream failure mode for incident simulation & RCA testing:
    Options: None, 'TIMEOUT', '500_INTERNAL', 'SCHEMA_MISMATCH'
    """
    mock_erp_service.set_simulation_mode(mode)
    return {
        "message": f"ERP Simulation mode set to '{mode}'",
        "active_mode": mode
    }

@router.get("/spec")
def get_erp_openapi_spec():
    """Returns the OpenAPI 3.0 contract specification for the Enterprise ERP Gateway."""
    return {
        "openapi": "3.0.1",
        "info": {
            "title": "Enterprise Operations ERP Gateway API",
            "version": "v1.4.0",
            "description": "Enterprise Ledger ingestion endpoint for commercial invoices and logistics manifests."
        },
        "paths": {
            "/api/v1/mock-erp/records": {
                "post": {
                    "summary": "Post operational record to ledger",
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["record_type", "reference_number", "payload"],
                                    "properties": {
                                        "record_type": {"type": "string", "enum": ["INVOICE", "WAYBILL", "CLAIM"]},
                                        "reference_number": {"type": "string"},
                                        "payload": {"type": "object"}
                                    }
                                }
                            }
                        }
                    },
                    "responses": {
                        "200": {"description": "Successfully committed"},
                        "500": {"description": "Database lock failure"},
                        "504": {"description": "Gateway timeout"}
                    }
                }
            }
        }
    }
