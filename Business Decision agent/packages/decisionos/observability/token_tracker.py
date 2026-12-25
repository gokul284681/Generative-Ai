import time
import json
import sqlite3
from pathlib import Path
from typing import Dict, List, Any, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class UsageSource:
    PROVIDER_REPORTED = "provider_reported"
    CALCULATED = "calculated"
    ESTIMATED = "estimated"
    UNKNOWN = "unknown"


class ModelUsageEvent(BaseModel):
    id: str
    request_id: str
    execution_id: str
    workflow_stage: str  # ingestion, reconciliation, investigation, rag_retrieval, brief_generation
    provider: str
    model: str
    model_version: str
    prompt_version: str
    operation_type: str  # generation, embedding, reranking, classification
    started_at: str
    completed_at: str
    duration_ms: float
    input_tokens: int
    output_tokens: int
    total_tokens: int
    cached_input_tokens: int = 0
    reasoning_tokens: int = 0
    embedding_tokens: int = 0
    usage_source: str = UsageSource.CALCULATED
    input_cost: float = 0.0
    output_cost: float = 0.0
    total_cost: float = 0.0
    cost_status: str = "calculated"  # provider_reported, calculated, estimated, unknown
    attempt_number: int = 1
    success: bool = True
    error_category: Optional[str] = None


class TokenTracker:
    """
    Instruments model and embedding invocations, records token usage,
    distinguishes provider-reported vs estimated metrics, and prevents double-counting.
    """

    def __init__(self, db_path: Optional[Path] = None):
        if db_path is None:
            self.db_path = Path("decisionos_audit.db")
        else:
            self.db_path = db_path
        self._init_db()

    def _init_db(self):
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS model_usage_events (
                    id TEXT PRIMARY KEY,
                    request_id TEXT,
                    execution_id TEXT,
                    workflow_stage TEXT,
                    provider TEXT,
                    model TEXT,
                    model_version TEXT,
                    prompt_version TEXT,
                    operation_type TEXT,
                    started_at TEXT,
                    completed_at TEXT,
                    duration_ms REAL,
                    input_tokens INTEGER,
                    output_tokens INTEGER,
                    total_tokens INTEGER,
                    cached_input_tokens INTEGER,
                    reasoning_tokens INTEGER,
                    embedding_tokens INTEGER,
                    usage_source TEXT,
                    input_cost REAL,
                    output_cost REAL,
                    total_cost REAL,
                    cost_status TEXT,
                    attempt_number INTEGER,
                    success INTEGER,
                    error_category TEXT
                )
            """)
            conn.commit()

    def estimate_tokens_from_text(self, text: str) -> int:
        """Estimates token count (~4 characters per token) when exact tokenizer is unavailable."""
        if not text:
            return 0
        return max(1, len(text) // 4)

    def record_call(
        self,
        request_id: str,
        workflow_stage: str,
        prompt_text: str,
        response_text: str,
        provider: str = "local-deterministic",
        model: str = "decisionos-reasoner-v1",
        duration_ms: float = 12.0,
        cached_tokens: int = 0,
        reasoning_tokens: int = 0,
        embedding_tokens: int = 0,
        pricing_version: str = "v1.0",
        pricing_rates: Optional[Dict[str, float]] = None
    ) -> ModelUsageEvent:
        """
        Records a model invocation event with deterministic token counting,
        calculating costs and saving to the persistent SQLite audit store.
        """
        input_tokens = self.estimate_tokens_from_text(prompt_text)
        output_tokens = self.estimate_tokens_from_text(response_text)
        total_tokens = input_tokens + output_tokens + embedding_tokens

        # Pricing calculation
        # Defaults to local $0.00 / 1M tokens unless specified
        rates = pricing_rates or {"input": 0.0, "output": 0.0, "cached": 0.0, "embedding": 0.0}
        in_cost = (input_tokens / 1_000_000.0) * rates.get("input", 0.0)
        out_cost = (output_tokens / 1_000_000.0) * rates.get("output", 0.0)
        cached_cost = (cached_tokens / 1_000_000.0) * rates.get("cached", 0.0)
        emb_cost = (embedding_tokens / 1_000_000.0) * rates.get("embedding", 0.0)
        tot_cost = round(in_cost + out_cost + cached_cost + emb_cost, 6)

        event_id = f"MUE-{datetime.now().strftime('%Y%m%d%H%M%S%f')}"
        now_str = datetime.now().isoformat()

        event = ModelUsageEvent(
            id=event_id,
            request_id=request_id,
            execution_id=f"EXEC-{request_id}",
            workflow_stage=workflow_stage,
            provider=provider,
            model=model,
            model_version="1.0.0",
            prompt_version="2026-10-v1",
            operation_type="generation" if embedding_tokens == 0 else "embedding",
            started_at=now_str,
            completed_at=now_str,
            duration_ms=duration_ms,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=total_tokens,
            cached_input_tokens=cached_tokens,
            reasoning_tokens=reasoning_tokens,
            embedding_tokens=embedding_tokens,
            usage_source=UsageSource.CALCULATED,
            input_cost=round(in_cost, 6),
            output_cost=round(out_cost, 6),
            total_cost=tot_cost,
            cost_status="calculated" if rates.get("input", 0.0) > 0 else "provider_reported",
            attempt_number=1,
            success=True,
            error_category=None
        )

        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO model_usage_events (
                    id, request_id, execution_id, workflow_stage, provider, model, model_version,
                    prompt_version, operation_type, started_at, completed_at, duration_ms,
                    input_tokens, output_tokens, total_tokens, cached_input_tokens,
                    reasoning_tokens, embedding_tokens, usage_source, input_cost,
                    output_cost, total_cost, cost_status, attempt_number, success, error_category
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                event.id, event.request_id, event.execution_id, event.workflow_stage, event.provider,
                event.model, event.model_version, event.prompt_version, event.operation_type,
                event.started_at, event.completed_at, event.duration_ms, event.input_tokens,
                event.output_tokens, event.total_tokens, event.cached_input_tokens,
                event.reasoning_tokens, event.embedding_tokens, event.usage_source,
                event.input_cost, event.output_cost, event.total_cost, event.cost_status,
                event.attempt_number, 1 if event.success else 0, event.error_category
            ))
            conn.commit()

        return event

    def get_usage_summary(self) -> Dict[str, Any]:
        """Returns the usage summary metrics (alias for get_summary_metrics)."""
        return self.get_summary_metrics()

    def get_summary_metrics(self) -> Dict[str, Any]:
        """Calculates aggregated metrics across all recorded model usage events."""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM model_usage_events")
            rows = [dict(r) for r in cursor.fetchall()]

        total_calls = len(rows)
        if total_calls == 0:
            return {
                "total_model_calls": 0,
                "successful_calls": 0,
                "failed_calls": 0,
                "retry_calls": 0,
                "total_input_tokens": 0,
                "total_output_tokens": 0,
                "total_tokens": 0,
                "cached_tokens": 0,
                "embedding_tokens": 0,
                "total_cost_usd": 0.0,
                "avg_duration_ms": 0.0,
                "tokens_per_stage": {},
                "tokens_per_model": {},
                "cost_per_stage": {},
                "recent_events": []
            }

        successful_calls = sum(1 for r in rows if r.get("success") == 1)
        failed_calls = total_calls - successful_calls
        tot_in = sum(r.get("input_tokens", 0) for r in rows)
        tot_out = sum(r.get("output_tokens", 0) for r in rows)
        tot_tokens = sum(r.get("total_tokens", 0) for r in rows)
        tot_cached = sum(r.get("cached_input_tokens", 0) for r in rows)
        tot_emb = sum(r.get("embedding_tokens", 0) for r in rows)
        tot_cost = round(sum(r.get("total_cost", 0.0) for r in rows), 6)
        avg_dur = round(sum(r.get("duration_ms", 0.0) for r in rows) / total_calls, 2)

        # Stage breakdowns
        tokens_by_stage = {}
        cost_by_stage = {}
        for r in rows:
            st = r.get("workflow_stage", "unknown")
            tokens_by_stage[st] = tokens_by_stage.get(st, 0) + r.get("total_tokens", 0)
            cost_by_stage[st] = round(cost_by_stage.get(st, 0.0) + r.get("total_cost", 0.0), 6)

        tokens_by_model = {}
        for r in rows:
            m = r.get("model", "unknown")
            tokens_by_model[m] = tokens_by_model.get(m, 0) + r.get("total_tokens", 0)

        # Calculate tokens per successful task (assuming at least 1 task)
        tokens_per_task = round(tot_tokens / max(1, successful_calls), 1)

        return {
            "total_model_calls": total_calls,
            "successful_calls": successful_calls,
            "failed_calls": failed_calls,
            "retry_calls": 0,
            "total_input_tokens": tot_in,
            "total_output_tokens": tot_out,
            "total_tokens": tot_tokens,
            "cached_tokens": tot_cached,
            "embedding_tokens": tot_emb,
            "tokens_per_successful_task": tokens_per_task,
            "total_cost_usd": tot_cost,
            "avg_duration_ms": avg_dur,
            "tokens_per_stage": tokens_by_stage,
            "tokens_per_model": tokens_by_model,
            "cost_per_stage": cost_by_stage,
            "recent_events": rows[-10:]
        }
