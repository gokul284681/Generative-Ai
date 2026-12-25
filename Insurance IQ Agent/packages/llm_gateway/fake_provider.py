import json
from decimal import Decimal
from typing import Any, TypeVar

from pydantic import BaseModel, model_validator

T = TypeVar("T", bound=BaseModel)


class LLMResponse(BaseModel):
    content: str
    model: str
    provider: str
    tokens_in: int = 0
    tokens_out: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    cached_tokens: int = 0
    reasoning_tokens: int = 0
    token_counting_method: str = "locally_counted"
    measurement_status: str = "locally_counted"  # provider_reported, locally_counted, estimated, unavailable
    duration_ms: int = 0
    cost_usd: Decimal = Decimal("0.0000")
    cost_calculation_method: str = "free_local_inference"
    cached: bool = False

    @model_validator(mode="before")
    @classmethod
    def harmonize_token_counts(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "tokens_in" in data and "prompt_tokens" not in data:
                data["prompt_tokens"] = data["tokens_in"]
            elif "prompt_tokens" in data and "tokens_in" not in data:
                data["tokens_in"] = data["prompt_tokens"]

            if "tokens_out" in data and "completion_tokens" not in data:
                data["completion_tokens"] = data["tokens_out"]
            elif "completion_tokens" in data and "tokens_out" not in data:
                data["tokens_out"] = data["completion_tokens"]

            p = data.get("prompt_tokens") or data.get("tokens_in") or 0
            c = data.get("completion_tokens") or data.get("tokens_out") or 0
            if "total_tokens" not in data or data["total_tokens"] == 0:
                data["total_tokens"] = p + c
        return data


class ProviderHealth(BaseModel):
    provider: str
    status: str  # HEALTHY, DEGRADED, UNAVAILABLE
    details: str
    model: str
    available_models: list[str] = []


class FakeLLMProvider:
    def __init__(self, model_name: str = "fake-deterministic-v1"):
        self.model_name = model_name
        self.custom_responses: dict[str, str] = {}
        self.call_count = 0

    def set_response(self, prompt_substring: str, response: str) -> None:
        self.custom_responses[prompt_substring] = response

    async def generate(
        self, prompt: str, system: str | None = None, temperature: float = 0.0
    ) -> LLMResponse:
        self.call_count += 1
        for substr, resp in self.custom_responses.items():
            if substr in prompt:
                p_tokens = max(1, len(prompt) // 4)
                c_tokens = max(1, len(resp) // 4)
                return LLMResponse(
                    content=resp,
                    model=self.model_name,
                    provider="fake",
                    tokens_in=p_tokens,
                    tokens_out=c_tokens,
                    prompt_tokens=p_tokens,
                    completion_tokens=c_tokens,
                    total_tokens=p_tokens + c_tokens,
                    token_counting_method="deterministic_rule_count",
                    measurement_status="locally_counted",
                    duration_ms=1,
                    cost_usd=Decimal("0.000000"),
                    cost_calculation_method="free_local_inference",
                )

        default_text = "This is a deterministic test response from FakeLLMProvider."
        p_tokens = max(1, len(prompt) // 4)
        c_tokens = max(1, len(default_text) // 4)
        return LLMResponse(
            content=default_text,
            model=self.model_name,
            provider="fake",
            tokens_in=p_tokens,
            tokens_out=c_tokens,
            prompt_tokens=p_tokens,
            completion_tokens=c_tokens,
            total_tokens=p_tokens + c_tokens,
            token_counting_method="deterministic_rule_count",
            measurement_status="locally_counted",
            duration_ms=1,
            cost_usd=Decimal("0.000000"),
            cost_calculation_method="free_local_inference",
        )

    async def generate_structured(
        self, prompt: str, schema: type[T], system: str | None = None
    ) -> T:
        self.call_count += 1
        # If response exists in custom_responses, parse it
        for substr, resp in self.custom_responses.items():
            if substr in prompt:
                try:
                    data = json.loads(resp)
                    return schema.model_validate(data)
                except Exception:
                    pass

        # Return a valid default instance from schema
        fields = schema.model_fields
        mock_data: dict[str, Any] = {}
        for f_name, f_info in fields.items():
            mock_data[f_name] = f_info.default if f_info.default is not None else "mock_val"
        return schema.model_validate(mock_data)

    async def embed(self, texts: list[str]) -> list[list[float]]:
        # Return deterministic dummy 384-dimensional unit vector
        dummy = [0.0] * 384
        dummy[0] = 1.0
        return [dummy for _ in texts]

    async def health_check(self) -> ProviderHealth:
        return ProviderHealth(
            provider="fake",
            status="HEALTHY",
            details="Fake provider ready for zero-cost unit testing",
            model=self.model_name,
        )
