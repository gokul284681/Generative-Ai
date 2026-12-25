import time
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.models.telemetry import AIModelCall, PricingVersion
from app.core.logging import logger

# Default pricing table (USD per 1,000,000 tokens)
DEFAULT_PRICING = {
    "fieldops-reasoner-v1": {"input": 0.50, "output": 1.50, "cached": 0.125},
    "gpt-4o": {"input": 2.50, "output": 10.00, "cached": 1.25},
    "gpt-4o-mini": {"input": 0.15, "output": 0.60, "cached": 0.075},
    "gemini-1.5-flash": {"input": 0.075, "output": 0.30, "cached": 0.01875},
    "gemini-1.5-pro": {"input": 1.25, "output": 5.00, "cached": 0.3125},
    "llama3-local": {"input": 0.0, "output": 0.0, "cached": 0.0}
}

class TelemetryTracker:
    @staticmethod
    def calculate_cost(model: str, input_tokens: int, output_tokens: int, cached_tokens: int = 0) -> Dict[str, float]:
        rates = DEFAULT_PRICING.get(model, {"input": 0.50, "output": 1.50, "cached": 0.125})
        input_cost = (input_tokens / 1_000_000.0) * rates["input"]
        output_cost = (output_tokens / 1_000_000.0) * rates["output"]
        cached_cost = (cached_tokens / 1_000_000.0) * rates.get("cached", 0.0)
        total_cost = input_cost + output_cost + cached_cost
        return {
            "input_cost": round(input_cost, 6),
            "output_cost": round(output_cost, 6),
            "cached_cost": round(cached_cost, 6),
            "total_cost": round(total_cost, 6)
        }

    @staticmethod
    def record_call(
        db: Session,
        workflow_stage: str,
        provider: str,
        model: str,
        operation_type: str,
        input_tokens: int,
        output_tokens: int,
        duration_ms: float,
        request_id: Optional[str] = None,
        agent_run_id: Optional[str] = None,
        cached_tokens: int = 0,
        success: bool = True,
        error_category: Optional[str] = None,
        is_synthetic: bool = False
    ) -> AIModelCall:
        costs = TelemetryTracker.calculate_cost(model, input_tokens, output_tokens, cached_tokens)
        
        call_record = AIModelCall(
            request_id=request_id,
            agent_run_id=agent_run_id,
            workflow_stage=workflow_stage,
            provider=provider,
            model=model,
            operation_type=operation_type,
            duration_ms=duration_ms,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cached_input_tokens=cached_tokens,
            usage_source="SIMULATED" if is_synthetic else "CALCULATED",
            input_cost=costs["input_cost"],
            output_cost=costs["output_cost"],
            total_cost=costs["total_cost"],
            cost_status="CALCULATED",
            success=success,
            error_category=error_category,
            is_synthetic=is_synthetic
        )
        
        db.add(call_record)
        db.commit()
        db.refresh(call_record)
        
        logger.info(
            f"AI Call recorded: {model} [{operation_type}] | {input_tokens} in / {output_tokens} out | ${costs['total_cost']:.6f} | {duration_ms:.1f}ms",
            extra={"correlation_id": request_id, "event_type": "AI_TELEMETRY"}
        )
        return call_record

telemetry_tracker = TelemetryTracker()
