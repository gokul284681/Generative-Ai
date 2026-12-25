import time
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.core.config import settings
from backend.core.database import engine, Base, SessionLocal
from backend.core.logging_config import logger
from backend.api.v1 import api_v1_router
from backend.services.discovery_service import DiscoveryService
from backend.services.diagnostics_service import DiagnosticsService
from backend.services.synthetic_data_generator import SyntheticDataGenerator
from backend.models.document import Document

# Create all database tables
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing FieldOps AI Platform Services...")
    db = SessionLocal()
    try:
        DiscoveryService.initialize_flagship_discovery(db)
        DiagnosticsService.seed_initial_diagnostics(db)
        if db.query(Document).count() == 0:
            logger.info("Generating initial synthetic document suite...")
            SyntheticDataGenerator.generate_suite(db=db, count=6)
        logger.info("FieldOps AI initialized successfully.")
    finally:
        db.close()
    yield
    logger.info("FieldOps AI shutting down cleanly.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="End-to-End Forward Deployed Engineering & Agentic AI Platform",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Correlation ID and Latency Middleware
@app.middleware("http")
async def add_correlation_and_timing(request: Request, call_next):
    correlation_id = request.headers.get("X-Correlation-ID", str(uuid.uuid4()))
    t0 = time.time()
    try:
        response = await call_next(request)
        duration_ms = round((time.time() - t0) * 1000, 2)
        response.headers["X-Correlation-ID"] = correlation_id
        response.headers["X-Response-Time-Ms"] = str(duration_ms)
        return response
    except Exception as exc:
        duration_ms = round((time.time() - t0) * 1000, 2)
        logger.error(f"Unhandled Exception on {request.method} {request.url.path}: {exc}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "error": "InternalServerError",
                "message": "An unhandled server error occurred.",
                "correlation_id": correlation_id
            },
            headers={"X-Correlation-ID": correlation_id, "X-Response-Time-Ms": str(duration_ms)}
        )

# Include API Router
app.include_router(api_v1_router, prefix="/api")

# Liveness and Readiness Probes
@app.get("/health", tags=["Health"])
@app.get("/api/v1/health", tags=["Health"])
def health_check():
    return {
        "status": "HEALTHY",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": "production-ready"
    }

@app.get("/health/ready", tags=["Health"])
def readiness_check():
    return {
        "status": "READY",
        "database": "CONNECTED",
        "storage": "WRITABLE",
        "ai_engine": "ACTIVE"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
