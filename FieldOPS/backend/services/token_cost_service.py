import uuid
import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.models.telemetry import ModelCallRecord, AuditEvent, IncidentLog
from backend.services.pricing_matrix import calculate_model_cost

class TokenCostService:
    @staticmethod
    def record_model_call(
        db: Session,
        request_id: str,
        workflow_stage: str,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        duration_ms: float,
        execution_id: Optional[str] = None,
        cached_input_tokens: int = 0,
        reasoning_tokens: int = 0,
        embedding_tokens: int = 0,
        operation_type: str = "structured_extraction",
        success: bool = True,
        is_retry: bool = False,
        error_category: Optional[str] = None
    ) -> ModelCallRecord:
        costs = calculate_model_cost(
            model_name=model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_tokens=cached_input_tokens,
            embedding_tokens=embedding_tokens
        )
        total_tokens = input_tokens + output_tokens + cached_input_tokens + reasoning_tokens + embedding_tokens

        record = ModelCallRecord(
            id=str(uuid.uuid4()),
            request_id=request_id,
            execution_id=execution_id,
            workflow_stage=workflow_stage,
            provider=provider,
            model=model,
            operation_type=operation_type,
            started_at=datetime.datetime.utcnow(),
            duration_ms=duration_ms,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_input_tokens=cached_input_tokens,
            reasoning_tokens=reasoning_tokens,
            embedding_tokens=embedding_tokens,
            total_tokens=total_tokens,
            input_cost=costs["input_cost"],
            output_cost=costs["output_cost"],
            total_cost=costs["total_cost"],
            cost_status="CALCULATED",
            is_retry=is_retry,
            success=success,
            error_category=error_category
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    @staticmethod
    def record_audit_event(
        db: Session,
        action: str,
        resource_type: str,
        resource_id: str,
        actor_id: str = "usr_fde_01",
        actor_role: str = "forward_deployed_engineer",
        details: Optional[Dict[str, Any]] = None,
        tenant_id: str = "tenant_fieldops_primary"
    ) -> AuditEvent:
        event = AuditEvent(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            actor_id=actor_id,
            actor_role=actor_role,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details or {},
            timestamp=datetime.datetime.utcnow()
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def get_summary(db: Session) -> Dict[str, Any]:
        calls = db.query(ModelCallRecord).all()
        total_calls = len(calls)
        total_in = sum(c.input_tokens for c in calls)
        total_out = sum(c.output_tokens for c in calls)
        total_cached = sum(c.cached_input_tokens for c in calls)
        total_reasoning = sum(c.reasoning_tokens for c in calls)
        total_tokens = sum(c.total_tokens for c in calls)
        total_cost = sum(c.total_cost for c in calls)
        
        cost_by_model: Dict[str, float] = {}
        cost_by_stage: Dict[str, float] = {}
        tokens_by_stage: Dict[str, int] = {}
        total_duration = 0.0

        for c in calls:
            cost_by_model[c.model] = round(cost_by_model.get(c.model, 0.0) + c.total_cost, 6)
            cost_by_stage[c.workflow_stage] = round(cost_by_stage.get(c.workflow_stage, 0.0) + c.total_cost, 6)
            tokens_by_stage[c.workflow_stage] = tokens_by_stage.get(c.workflow_stage, 0) + c.total_tokens
            total_duration += c.duration_ms

        avg_duration = round(total_duration / max(1, total_calls), 2)

        return {
            "total_calls": total_calls,
            "total_input_tokens": total_in,
            "total_output_tokens": total_out,
            "total_cached_tokens": total_cached,
            "total_reasoning_tokens": total_reasoning,
            "total_tokens": total_tokens,
            "total_cost_usd": round(total_cost, 6),
            "cost_by_model": cost_by_model,
            "cost_by_stage": cost_by_stage,
            "tokens_by_stage": tokens_by_stage,
            "average_duration_ms": avg_duration
        }
