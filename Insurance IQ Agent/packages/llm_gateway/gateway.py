import time
import uuid
from decimal import Decimal
from typing import Any, TypeVar

from pydantic import BaseModel

from packages.core.config import settings
from packages.core.logging import get_logger
from packages.db.repositories.llm_usage_repo import LLMUsageRepository
from packages.db.session import SessionLocal
from packages.llm_gateway.cache import LLMCache
from packages.llm_gateway.demo_provider import DeterministicDemoProvider
from packages.llm_gateway.fake_provider import FakeLLMProvider, LLMResponse, ProviderHealth
from packages.llm_gateway.ollama_provider import OllamaProvider

logger = get_logger("llm.gateway")
T = TypeVar("T", bound=BaseModel)


class LLMGateway:
    def __init__(self, provider_type: str | None = None):
        self.provider_type = provider_type or settings.LLM_PROVIDER
        self.cache = LLMCache()

        # Instantiate providers
        self.fake = FakeLLMProvider()
        self.demo = DeterministicDemoProvider()
        self.ollama = OllamaProvider(
            base_url=settings.OLLAMA_BASE_URL,
            model=settings.OLLAMA_MODEL,
        )

        # Lazy-loaded in-process sentence-transformer
        self._st_model: Any = None

    def _get_active_provider(self):
        if self.provider_type == "fake":
            return self.fake
        elif self.provider_type == "ollama":
            return self.ollama
        return self.demo

    def _persist_usage(
        self,
        tenant_id: str,
        request_id: str,
        agent_name: str,
        task_type: str,
        provider_name: str,
        model_name: str,
        prompt_tokens: int,
        completion_tokens: int,
        total_tokens: int,
        cached_input_tokens: int,
        reasoning_tokens: int,
        token_counting_method: str,
        measurement_status: str,
        request_latency_ms: int,
        ttft_ms: int | None,
        retry_attempt: int,
        fallback_status: str,
        request_outcome: str,
        estimated_cost_usd: Decimal,
        cost_calculation_method: str,
        submission_id: str | None = None,
        document_id: str | None = None,
        trace_id: str | None = None,
    ) -> None:
        """Centrally persist token usage record to database without failing parent operations."""
        try:
            with SessionLocal() as db:
                repo = LLMUsageRepository(db)
                repo.record_usage(
                    tenant_id=tenant_id,
                    request_id=request_id,
                    agent_name=agent_name,
                    task_type=task_type,
                    provider_name=provider_name,
                    model_name=model_name,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens,
                    cached_input_tokens=cached_input_tokens,
                    reasoning_tokens=reasoning_tokens,
                    token_counting_method=token_counting_method,
                    measurement_status=measurement_status,
                    request_latency_ms=request_latency_ms,
                    ttft_ms=ttft_ms,
                    retry_attempt=retry_attempt,
                    fallback_status=fallback_status,
                    request_outcome=request_outcome,
                    estimated_cost_usd=estimated_cost_usd,
                    cost_calculation_method=cost_calculation_method,
                    submission_id=submission_id,
                    document_id=document_id,
                    trace_id=trace_id,
                )
        except Exception as e:
            logger.warning("llm_usage_persistence_failed", error=str(e))

    async def generate(
        self,
        prompt: str,
        system: str | None = None,
        temperature: float = 0.0,
        use_cache: bool = True,
        # Centralized Observability & Accounting Context
        request_id: str | None = None,
        tenant_id: str = "tenant-1",
        agent_name: str = "general_llm",
        task_type: str = "generation",
        submission_id: str | None = None,
        document_id: str | None = None,
        trace_id: str | None = None,
        retry_attempt: int = 0,
        record_usage: bool = True,
    ) -> LLMResponse:
        req_id = request_id or f"req-{uuid.uuid4().hex[:12]}"
        active = self._get_active_provider()
        model_name = getattr(active, "model_name", getattr(active, "model", "default"))
        start_time = time.perf_counter()

        if use_cache:
            cached = self.cache.get(prompt, system, model=model_name)
            if cached is not None:
                cached.cached = True
                latency_ms = int((time.perf_counter() - start_time) * 1000)
                if record_usage:
                    self._persist_usage(
                        tenant_id=tenant_id,
                        request_id=req_id,
                        agent_name=agent_name,
                        task_type=task_type,
                        provider_name=cached.provider,
                        model_name=cached.model,
                        prompt_tokens=cached.prompt_tokens,
                        completion_tokens=cached.completion_tokens,
                        total_tokens=cached.total_tokens,
                        cached_input_tokens=cached.prompt_tokens,
                        reasoning_tokens=0,
                        token_counting_method="cache_lookup",
                        measurement_status="locally_counted",
                        request_latency_ms=latency_ms,
                        ttft_ms=1,
                        retry_attempt=retry_attempt,
                        fallback_status="cache_hit",
                        request_outcome="SUCCESS",
                        estimated_cost_usd=Decimal("0.000000"),
                        cost_calculation_method="cached_free",
                        submission_id=submission_id,
                        document_id=document_id,
                        trace_id=trace_id,
                    )
                return cached

        fallback_status = "none"
        outcome = "SUCCESS"
        try:
            res = await active.generate(prompt=prompt, system=system, temperature=temperature)
        except Exception as e:
            logger.warning(
                "provider_failed_falling_back_to_demo",
                provider=self.provider_type,
                error=str(e),
            )
            fallback_status = "fallback_activated"
            try:
                res = await self.demo.generate(prompt=prompt, system=system, temperature=temperature)
            except Exception as inner_e:
                outcome = "FAILED"
                latency_ms = int((time.perf_counter() - start_time) * 1000)
                if record_usage:
                    self._persist_usage(
                        tenant_id=tenant_id,
                        request_id=req_id,
                        agent_name=agent_name,
                        task_type=task_type,
                        provider_name=getattr(active, "provider", self.provider_type),
                        model_name=model_name,
                        prompt_tokens=max(1, len(prompt) // 4),
                        completion_tokens=0,
                        total_tokens=max(1, len(prompt) // 4),
                        cached_input_tokens=0,
                        reasoning_tokens=0,
                        token_counting_method="character_heuristic",
                        measurement_status="estimated",
                        request_latency_ms=latency_ms,
                        ttft_ms=None,
                        retry_attempt=retry_attempt,
                        fallback_status=fallback_status,
                        request_outcome=outcome,
                        estimated_cost_usd=Decimal("0.000000"),
                        cost_calculation_method="free_local_inference",
                        submission_id=submission_id,
                        document_id=document_id,
                        trace_id=trace_id,
                    )
                raise inner_e

        latency_ms = int((time.perf_counter() - start_time) * 1000)
        res.duration_ms = latency_ms

        if use_cache:
            self.cache.set(prompt, system, model=model_name, response=res)

        if record_usage:
            self._persist_usage(
                tenant_id=tenant_id,
                request_id=req_id,
                agent_name=agent_name,
                task_type=task_type,
                provider_name=res.provider,
                model_name=res.model,
                prompt_tokens=res.prompt_tokens,
                completion_tokens=res.completion_tokens,
                total_tokens=res.total_tokens,
                cached_input_tokens=res.cached_tokens,
                reasoning_tokens=res.reasoning_tokens,
                token_counting_method=res.token_counting_method,
                measurement_status=res.measurement_status,
                request_latency_ms=latency_ms,
                ttft_ms=res.duration_ms if res.duration_ms > 0 else latency_ms,
                retry_attempt=retry_attempt,
                fallback_status=fallback_status,
                request_outcome=outcome,
                estimated_cost_usd=res.cost_usd,
                cost_calculation_method=res.cost_calculation_method,
                submission_id=submission_id,
                document_id=document_id,
                trace_id=trace_id,
            )

        return res

    async def generate_structured(
        self,
        prompt: str,
        schema: type[T],
        system: str | None = None,
        # Centralized Observability & Accounting Context
        request_id: str | None = None,
        tenant_id: str = "tenant-1",
        agent_name: str = "structured_output_agent",
        task_type: str = "structured_output",
        submission_id: str | None = None,
        document_id: str | None = None,
        trace_id: str | None = None,
        retry_attempt: int = 0,
        record_usage: bool = True,
    ) -> T:
        req_id = request_id or f"req-{uuid.uuid4().hex[:12]}"
        active = self._get_active_provider()
        model_name = getattr(active, "model_name", getattr(active, "model", "default"))
        start_time = time.perf_counter()
        fallback_status = "none"

        try:
            result = await active.generate_structured(prompt=prompt, schema=schema, system=system)
        except Exception as e:
            logger.warning(
                "structured_generation_failed_falling_back_to_demo",
                provider=self.provider_type,
                error=str(e),
            )
            fallback_status = "fallback_activated"
            result = await self.demo.generate_structured(prompt=prompt, schema=schema, system=system)

        latency_ms = int((time.perf_counter() - start_time) * 1000)

        if record_usage:
            prompt_toks = max(1, (len(prompt) + (len(system) if system else 0)) // 4)
            # Estimate structured output tokens from serialized model
            try:
                comp_str = result.model_dump_json() if hasattr(result, "model_dump_json") else str(result)
                comp_toks = max(1, len(comp_str) // 4)
            except Exception:
                comp_toks = 20

            self._persist_usage(
                tenant_id=tenant_id,
                request_id=req_id,
                agent_name=agent_name,
                task_type=task_type,
                provider_name=getattr(active, "provider", self.provider_type),
                model_name=model_name,
                prompt_tokens=prompt_toks,
                completion_tokens=comp_toks,
                total_tokens=prompt_toks + comp_toks,
                cached_input_tokens=0,
                reasoning_tokens=0,
                token_counting_method="locally_counted_schema",
                measurement_status="locally_counted",
                request_latency_ms=latency_ms,
                ttft_ms=latency_ms,
                retry_attempt=retry_attempt,
                fallback_status=fallback_status,
                request_outcome="SUCCESS",
                estimated_cost_usd=Decimal("0.000000"),
                cost_calculation_method="free_local_inference",
                submission_id=submission_id,
                document_id=document_id,
                trace_id=trace_id,
            )

        return result

    def record_workflow(
        self,
        tenant_id: str,
        workflow_name: str,
        invocations_count: int,
        total_prompt_tokens: int,
        total_completion_tokens: int,
        duration_ms: int,
        total_tokens: int | None = None,
        total_estimated_cost_usd: Decimal = Decimal("0.000000"),
        submission_id: str | None = None,
        document_id: str | None = None,
        status: str = "COMPLETED",
    ) -> None:
        """Centrally record an aggregated multi-step agent workflow execution without double-counting."""
        try:
            with SessionLocal() as db:
                repo = LLMUsageRepository(db)
                repo.record_workflow(
                    tenant_id=tenant_id,
                    workflow_name=workflow_name,
                    invocations_count=invocations_count,
                    total_prompt_tokens=total_prompt_tokens,
                    total_completion_tokens=total_completion_tokens,
                    total_tokens=total_tokens,
                    total_estimated_cost_usd=total_estimated_cost_usd,
                    duration_ms=duration_ms,
                    submission_id=submission_id,
                    document_id=document_id,
                    status=status,
                )
        except Exception as e:
            logger.warning("workflow_usage_persistence_failed", error=str(e))

    async def embed(self, texts: list[str]) -> list[list[float]]:
        # In-process sentence transformer if available
        if settings.EMBEDDING_PROVIDER == "local":
            try:
                if self._st_model is None:
                    from sentence_transformers import SentenceTransformer

                    self._st_model = SentenceTransformer(settings.EMBEDDING_MODEL)
                embeddings = self._st_model.encode(texts, normalize_embeddings=True)
                return [arr.tolist() for arr in embeddings]
            except Exception as e:
                logger.info("local_st_unavailable_using_gateway_demo_embeddings", error=str(e))

        # Fallback to demo/active embedder
        active = self._get_active_provider()
        return await active.embed(texts)

    async def health_check(self) -> ProviderHealth:
        active = self._get_active_provider()
        return await active.health_check()

    async def list_models(self) -> list[str]:
        if hasattr(self.ollama, "list_models"):
            return await self.ollama.list_models()
        return []


gateway = LLMGateway()
