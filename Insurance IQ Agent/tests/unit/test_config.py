from packages.core.config import settings
from packages.llm_gateway.gateway import LLMGateway
from packages.llm_gateway.ollama_provider import OllamaProvider


def test_settings_defaults():
    assert settings.APP_NAME == "InsureIQ"
    assert settings.APP_VERSION == "0.1.0"
    assert settings.MAX_FILE_SIZE_BYTES == 20 * 1024 * 1024  # 20 MB
    assert settings.MAX_PDF_PAGES == 60
    assert ".pdf" in settings.ALLOWED_EXTENSIONS
    assert ".xlsx" in settings.ALLOWED_EXTENSIONS
    assert ".csv" in settings.ALLOWED_EXTENSIONS


def test_storage_directories_exist():
    assert settings.STORAGE_DIR.exists()
    assert settings.SYNTHETIC_DATA_DIR.exists()
    assert settings.ARTIFACTS_DIR.exists()


def test_llm_zero_cost_and_ollama_defaults():
    """Verify Ollama is default, no API key required, zero external costs."""
    assert settings.LLM_PROVIDER == "ollama"
    assert settings.LLM_API_KEY is None
    assert settings.HOSTED_PROVIDER_ENABLED is False
    assert settings.OLLAMA_BASE_URL == "http://localhost:11434"
    assert settings.OLLAMA_MODEL == "llama3.2:1b"
    assert settings.USE_SQLITE_FALLBACK is True


async def test_ollama_provider_offline_handling():
    """Verify Ollama provider health check and model discovery handle offline state gracefully."""
    provider = OllamaProvider(base_url="http://127.0.0.1:59999", model="llama3.2:1b")
    health = await provider.health_check()
    assert health.provider == "ollama"
    assert health.status == "UNAVAILABLE"
    assert "fallback" in health.details.lower()
    assert health.available_models == []

    models = await provider.list_models()
    assert isinstance(models, list)
    assert len(models) == 0


async def test_gateway_graceful_fallback_to_demo():
    """Verify LLM gateway falls back to DeterministicDemoProvider if Ollama is unreachable."""
    gw = LLMGateway(provider_type="ollama")
    # Point to unreachable port to simulate offline Ollama
    gw.ollama.base_url = "http://127.0.0.1:59999"

    res = await gw.generate("Test prompt for claims summary", use_cache=False)
    assert res is not None
    assert res.provider == "deterministic_demo"
    assert res.cost_usd == 0
    assert len(res.content) > 0
