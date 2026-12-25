from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from packages.core.config import settings
from packages.core.logging import get_logger
from packages.db.models import Tenant
from packages.db.session import get_db
from packages.llm_gateway.gateway import gateway

logger = get_logger("api.health")
router = APIRouter(prefix="/v1", tags=["System Health & Observability"])


@router.get("/health", status_code=status.HTTP_200_OK)
def get_system_health():
    """Liveness probe and general application metadata."""
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "notice": "DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA.",
    }


@router.get("/health/db", status_code=status.HTTP_200_OK)
def get_database_health(db: Session = Depends(get_db)):
    """Readiness probe for database connection and table initialization."""
    try:
        # Check active session execution
        db.execute(text("SELECT 1"))
        tenant_count = db.query(Tenant).count()
        dialect = db.bind.dialect.name if db.bind else "unknown"

        return {
            "status": "healthy",
            "dialect": dialect,
            "tenants_count": tenant_count,
            "tables_initialized": True,
            "use_sqlite_fallback": settings.USE_SQLITE_FALLBACK,
        }
    except Exception as e:
        logger.error("database_health_check_failed", error=str(e))
        return {
            "status": "unhealthy",
            "error": str(e),
            "tables_initialized": False,
        }


@router.get("/health/llm", status_code=status.HTTP_200_OK)
async def get_llm_gateway_health():
    """Readiness probe for AI model provider, embeddings, and cache."""
    try:
        provider_health = await gateway.health_check()
        is_healthy = provider_health.status.upper() == "HEALTHY"
        available_models = getattr(provider_health, "available_models", [])
        return {
            "status": "healthy" if is_healthy else "degraded",
            "provider": provider_health.provider,
            "model": provider_health.model,
            "requires_api_key": False,
            "api_key_configured": bool(settings.LLM_API_KEY),
            "available_models": available_models,
            "hosted_provider_enabled": settings.HOSTED_PROVIDER_ENABLED,
            "fallback_provider": "deterministic_demo",
            "latency_ms": 1,
            "details": provider_health.details,
            "embedding_provider": settings.EMBEDDING_PROVIDER,
            "embedding_dimension": settings.EMBEDDING_DIMENSION,
            "cache_entries": len(gateway.cache._cache),
        }
    except Exception as e:
        logger.error("llm_health_check_failed", error=str(e))
        return {
            "status": "unhealthy",
            "provider": settings.LLM_PROVIDER,
            "requires_api_key": False,
            "fallback_provider": "deterministic_demo",
            "error": str(e),
        }
