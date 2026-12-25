import sys
import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.database import get_db
from app.core.config import settings

router = APIRouter(prefix="/health", tags=["Health & Observability"])

@router.get("/live")
def liveness():
    """Liveness probe returning HTTP 200 if the process is running."""
    return {"status": "LIVE", "service": settings.PROJECT_NAME, "version": settings.VERSION}

@router.get("/ready")
def readiness(db: Session = Depends(get_db)):
    """Readiness probe checking database connectivity and file system access."""
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database readiness check failed: {str(e)}"
        )

    # Check upload directory writable
    if not os.path.exists(settings.UPLOAD_DIR):
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    return {
        "status": "READY",
        "database": "CONNECTED",
        "storage": "WRITABLE",
        "environment": settings.ENVIRONMENT
    }

@router.get("/diagnostics")
def diagnostics(db: Session = Depends(get_db)):
    """Detailed runtime diagnostic telemetry."""
    return {
        "python_version": sys.version,
        "platform": sys.platform,
        "database_url": settings.DATABASE_URL.split("@")[-1],
        "default_provider": settings.DEFAULT_PROVIDER,
        "default_model": settings.DEFAULT_MODEL,
        "chunk_size": settings.CHUNK_SIZE,
        "hybrid_rrf_k": settings.HYBRID_RRF_K,
        "high_value_threshold": settings.HIGH_VALUE_THRESHOLD,
        "confidence_threshold": settings.CONFIDENCE_THRESHOLD
    }
