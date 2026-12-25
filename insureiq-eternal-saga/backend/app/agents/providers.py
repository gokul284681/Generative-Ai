from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, Optional
import httpx

from app.core.config import get_settings

settings = get_settings()


@dataclass
class ProviderCallResult:
    provider: str
    model: str
    text: str
    available: bool
    is_fallback: bool
    token_count: int = 0
    error: str = ""


class AIProviderRouter:
    """Local-first AI provider abstraction (Ollama primary, optional OpenAI/Gemini, honest fallback)."""

    async def test_connection(
        self,
        provider: str,
        base_url: str = "",
        model_name: str = "",
        api_key: str = "",
        timeout_seconds: int = 5,
    ) -> Dict[str, Any]:
        provider = provider.lower().strip()
        try:
            async with httpx.AsyncClient(timeout=timeout_seconds) as client:
                if provider == "ollama":
                    target = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
                    resp = await client.get(f"{target}/api/tags")
                    if resp.status_code == 200:
                        models = [m.get("name") for m in resp.json().get("models", [])]
                        return {
                            "available": True,
                            "provider": "ollama",
                            "status": "connected",
                            "models_detected": models,
                            "message": f"Ollama reachable at {target} ({len(models)} models).",
                        }
                    return {
                        "available": False,
                        "provider": "ollama",
                        "status": "error",
                        "models_detected": [],
                        "message": f"Ollama returned HTTP {resp.status_code}.",
                    }
                if provider == "openai":
                    if not api_key:
                        return {
                            "available": False,
                            "provider": "openai",
                            "status": "unconfigured",
                            "models_detected": [],
                            "message": "OpenAI API key not configured.",
                        }
                    target = (base_url or settings.OPENAI_BASE_URL).rstrip("/")
                    resp = await client.get(
                        f"{target}/models",
                        headers={"Authorization": f"Bearer {api_key}"},
                    )
                    return {
                        "available": resp.status_code == 200,
                        "provider": "openai",
                        "status": "connected" if resp.status_code == 200 else "error",
                        "models_detected": [model_name or settings.OPENAI_MODEL] if resp.status_code == 200 else [],
                        "message": f"OpenAI-compatible endpoint status HTTP {resp.status_code}.",
                    }
                if provider == "gemini":
                    if not api_key:
                        return {
                            "available": False,
                            "provider": "gemini",
                            "status": "unconfigured",
                            "models_detected": [],
                            "message": "Gemini API key not configured.",
                        }
                    resp = await client.get(
                        f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
                    )
                    return {
                        "available": resp.status_code == 200,
                        "provider": "gemini",
                        "status": "connected" if resp.status_code == 200 else "error",
                        "models_detected": [model_name or settings.GEMINI_MODEL] if resp.status_code == 200 else [],
                        "message": f"Gemini API status HTTP {resp.status_code}.",
                    }
        except Exception as exc:
            return {
                "available": False,
                "provider": provider,
                "status": "unreachable",
                "models_detected": [],
                "message": f"{provider} unreachable: {exc.__class__.__name__}. Local deterministic pipeline remains active.",
            }
        return {
            "available": False,
            "provider": provider,
            "status": "unsupported",
            "models_detected": [],
            "message": f"Unsupported provider '{provider}'.",
        }

    async def generate(
        self,
        prompt: str,
        *,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        base_url: Optional[str] = None,
        temperature: float = 0.1,
        timeout_seconds: int = 12,
    ) -> ProviderCallResult:
        chosen_provider = (provider or settings.AI_DEFAULT_PROVIDER).lower()
        chosen_model = model or settings.OLLAMA_MODEL

        if chosen_provider == "ollama":
            target = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
            try:
                async with httpx.AsyncClient(timeout=timeout_seconds) as client:
                    resp = await client.post(
                        f"{target}/api/generate",
                        json={
                            "model": chosen_model,
                            "prompt": prompt,
                            "stream": False,
                            "options": {"temperature": temperature},
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        return ProviderCallResult(
                            provider="ollama",
                            model=chosen_model,
                            text=data.get("response", ""),
                            available=True,
                            is_fallback=False,
                            token_count=int(data.get("eval_count", 0) or 0),
                        )
            except Exception as exc:
                return ProviderCallResult(
                    provider="heuristic_fallback",
                    model="deterministic-rules-v1",
                    text="",
                    available=False,
                    is_fallback=True,
                    error=f"Ollama unavailable ({exc.__class__.__name__}); using deterministic grounded pipeline.",
                )

        return ProviderCallResult(
            provider="heuristic_fallback",
            model="deterministic-rules-v1",
            text="",
            available=False,
            is_fallback=True,
            error="No external LLM configured; deterministic evidence-grounded engine used.",
        )


ai_router = AIProviderRouter()
