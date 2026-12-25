import json
import time
from decimal import Decimal
from typing import TypeVar

import httpx
from pydantic import BaseModel

from packages.core.exceptions import ProviderError
from packages.core.logging import get_logger
from packages.llm_gateway.fake_provider import LLMResponse, ProviderHealth

logger = get_logger("llm.ollama")
T = TypeVar("T", bound=BaseModel)


class OllamaProvider:
    def __init__(self, base_url: str = "http://localhost:11434", model: str = "llama3.2:1b"):
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = httpx.Timeout(connect=3.0, read=30.0, write=5.0, pool=5.0)
        self.circuit_broken = False
        self.consecutive_failures = 0

    async def generate(
        self, prompt: str, system: str | None = None, temperature: float = 0.0
    ) -> LLMResponse:
        if self.circuit_broken:
            raise ProviderError(
                "Ollama provider circuit breaker open due to prior connection failures"
            )

        start_time = time.perf_counter()
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system or "",
            "stream": False,
            "options": {"temperature": temperature},
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.post(f"{self.base_url}/api/generate", json=payload)
                if res.status_code != 200:
                    self.consecutive_failures += 1
                    raise ProviderError(f"Ollama API returned status {res.status_code}: {res.text}")

                data = res.json()
                self.consecutive_failures = 0
                duration_ms = int((time.perf_counter() - start_time) * 1000)

                prompt_eval_count = data.get("prompt_eval_count")
                eval_count = data.get("eval_count")
                if prompt_eval_count is not None and eval_count is not None:
                    p_tokens = int(prompt_eval_count)
                    c_tokens = int(eval_count)
                    status = "provider_reported"
                    method = "ollama_eval_count"
                else:
                    p_tokens = max(1, len(prompt) // 4)
                    c_tokens = max(1, len(data.get("response", "")) // 4)
                    status = "estimated"
                    method = "character_heuristic"

                return LLMResponse(
                    content=data.get("response", ""),
                    model=self.model,
                    provider="ollama",
                    tokens_in=p_tokens,
                    tokens_out=c_tokens,
                    prompt_tokens=p_tokens,
                    completion_tokens=c_tokens,
                    total_tokens=p_tokens + c_tokens,
                    token_counting_method=method,
                    measurement_status=status,
                    duration_ms=duration_ms,
                    cost_usd=Decimal("0.000000"),
                    cost_calculation_method="free_local_inference",
                )
        except Exception as e:
            self.consecutive_failures += 1
            if self.consecutive_failures >= 3:
                self.circuit_broken = True
                logger.error("ollama_circuit_breaker_opened", error=str(e))
            raise ProviderError(f"Ollama connection error: {str(e)}") from e

    async def generate_structured(
        self, prompt: str, schema: type[T], system: str | None = None
    ) -> T:
        schema_json = json.dumps(schema.model_json_schema())
        augmented_system = f"{system or ''}\nYou must output strictly valid JSON conforming to this schema:\n{schema_json}"
        response = await self.generate(prompt=prompt, system=augmented_system, temperature=0.0)

        # Attempt to parse
        cleaned_text = response.content.strip()
        if cleaned_text.startswith("```json"):
            cleaned_text = cleaned_text[7:]
        if cleaned_text.startswith("```"):
            cleaned_text = cleaned_text[3:]
        if cleaned_text.endswith("```"):
            cleaned_text = cleaned_text[:-3]

        try:
            data = json.loads(cleaned_text.strip())
            return schema.model_validate(data)
        except Exception as e:
            logger.warning("structured_parse_failed_retrying", error=str(e))
            # 1 repair retry
            repair_prompt = (
                f"Fix this invalid JSON to match the schema:\n{cleaned_text}\nError: {str(e)}"
            )
            repair_res = await self.generate(
                repair_prompt, system=augmented_system, temperature=0.0
            )
            data = json.loads(repair_res.content.strip())
            return schema.model_validate(data)

    async def embed(self, texts: list[str]) -> list[list[float]]:
        embeddings = []
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for text in texts:
                res = await client.post(
                    f"{self.base_url}/api/embeddings",
                    json={"model": self.model, "prompt": text},
                )
                if res.status_code == 200:
                    embeddings.append(res.json().get("embedding", [0.0] * 384))
                else:
                    embeddings.append([0.0] * 384)
        return embeddings

    async def list_models(self) -> list[str]:
        """Discover installed Ollama models via /api/tags."""
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(2.0)) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    models_data = res.json().get("models", [])
                    return [m.get("name") for m in models_data if "name" in m]
        except Exception as e:
            logger.debug("ollama_list_models_failed", error=str(e))
        return []

    async def health_check(self) -> ProviderHealth:
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(2.0)) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    models_data = res.json().get("models", [])
                    available_models = [m.get("name") for m in models_data if "name" in m]
                    return ProviderHealth(
                        provider="ollama",
                        status="HEALTHY",
                        details=f"Ollama daemon reachable (no API key required). {len(available_models)} model(s) discovered.",
                        model=self.model,
                        available_models=available_models,
                    )
        except Exception as e:
            return ProviderHealth(
                provider="ollama",
                status="UNAVAILABLE",
                details=f"Ollama daemon unreachable: {str(e)}. Zero-cost DeterministicDemoProvider fallback active.",
                model=self.model,
                available_models=[],
            )
        return ProviderHealth(
            provider="ollama",
            status="UNAVAILABLE",
            details="Ollama returned non-200 status. Fallback active.",
            model=self.model,
            available_models=[],
        )
