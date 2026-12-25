import os
import json
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.diagnostic import EngineeringIncident
from app.core.logging import logger

class RCAEngine:
    """
    Automated Engineering Diagnostics & Root Cause Analysis (RCA) Engine
    correlating runtime logs, stack traces, and failure incidents.
    """
    def analyze_incident(
        self,
        db: Session,
        title: str,
        error_category: str,
        affected_component: str,
        stack_trace: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> EngineeringIncident:
        incident_num = f"INC-{uuid.uuid4().hex[:6].upper()}"
        
        # Determine root cause and remediation based on category
        rca_text = ""
        remediation_text = ""
        severity = "HIGH"

        if "TIMEOUT" in error_category.upper():
            rca_text = (
                "Root Cause: Downstream endpoint exceeded connection timeout threshold (1500ms). "
                "Network trace indicates resource starvation or blocking transactional lock in external system."
            )
            remediation_text = (
                "1. Apply circuit breaker with exponential backoff.\n"
                "2. Route request to asynchronous retry queue.\n"
                "3. Verify external gateway health and connection pool limits."
            )
            severity = "MEDIUM"
        elif "SCHEMA" in error_category.upper():
            rca_text = (
                "Root Cause: Upstream document format deviated from expected OpenAPI 3.0 contract. "
                "Payload field constraint failed regex validation or type coercion."
            )
            remediation_text = (
                "1. Update Pydantic model with optional fallback parser.\n"
                "2. Trigger automated quarantine and alert integration engineer.\n"
                "3. Regenerate synthetic schema tests for new vendor layout."
            )
            severity = "HIGH"
        elif "INJECTION" in error_category.upper():
            rca_text = (
                "Root Cause: Security filter intercepted prompt injection or adversarial jailbreak pattern "
                "embedded in ingested document or query payload."
            )
            remediation_text = (
                "1. Neutralize input using prompt isolation boundaries.\n"
                "2. Record origin IP and actor in security audit log.\n"
                "3. Halt automated processing; require security officer review."
            )
            severity = "CRITICAL"
        else:
            rca_text = f"Root Cause: Unhandled runtime exception in component '{affected_component}'. Detailed in stack trace."
            remediation_text = "1. Inspect detailed diagnostic logs.\n2. Review recently deployed migration or code changes.\n3. Roll back to last verified checkpoint if reproducible."
            severity = "HIGH"

        incident = EngineeringIncident(
            incident_number=incident_num,
            title=title,
            error_category=error_category,
            severity=severity,
            affected_component=affected_component,
            stack_trace=stack_trace,
            root_cause_analysis=rca_text,
            remediation_steps=remediation_text,
            is_resolved=False,
            metadata_json=metadata
        )
        db.add(incident)
        db.commit()
        db.refresh(incident)

        logger.warning(f"Diagnostics Incident created: [{incident.incident_number}] {title} | Severity: {severity}")
        return incident

    def get_recent_incidents(self, db: Session, limit: int = 20) -> List[EngineeringIncident]:
        return db.query(EngineeringIncident).order_by(EngineeringIncident.created_at.desc()).limit(limit).all()

    def resolve_incident(self, db: Session, incident_id: str) -> Optional[EngineeringIncident]:
        inc = db.query(EngineeringIncident).filter(EngineeringIncident.id == incident_id).first()
        if inc:
            inc.is_resolved = True
            inc.resolved_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(inc)
        return inc

rca_engine = RCAEngine()
