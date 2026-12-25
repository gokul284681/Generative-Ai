import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from apps.api.routers.audit import router as audit_router
from apps.api.routers.auth import router as auth_router
from apps.api.routers.carriers import router as carriers_router
from apps.api.routers.claims import router as claims_router
from apps.api.routers.evaluations import router as evaluations_router
from apps.api.routers.health import router as health_router
from apps.api.routers.llm_usage import router as llm_usage_router
from apps.api.routers.placement import router as placement_router
from packages.core.config import settings
from packages.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    DocumentValidationError,
    FactVerificationError,
    InsureIQError,
    OptimisticLockError,
    TenantIsolationError,
    ValidationFlagBlockingError,
)
from packages.core.logging import get_logger, setup_logging
from packages.db.session import init_db

setup_logging("DEBUG" if settings.DEBUG else "INFO")
logger = get_logger("api.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown events."""
    logger.info("insureiq_api_starting", version=settings.APP_VERSION, env=settings.ENVIRONMENT)
    try:
        init_db()
        logger.info("database_tables_and_seeds_ready")
    except Exception as e:
        logger.critical("database_initialization_failed", error=str(e))
    yield
    logger.info("insureiq_api_shutdown")


app = FastAPI(
    title=f"{settings.APP_NAME} Platform API",
    version=settings.APP_VERSION,
    description=(
        "Agentic B2B Insurance Broker & Claims-Administration Platform REST API.\n\n"
        "**DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA.**"
    ),
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permits local React Vite frontend on port 5173 / localhost
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def correlation_and_timing_middleware(request: Request, call_next):
    """Attach correlation ID and track request duration."""
    correlation_id = request.headers.get("X-Correlation-ID") or f"req-{uuid.uuid4().hex[:12]}"
    start_time = time.perf_counter()

    response = await call_next(request)

    duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
    response.headers["X-Correlation-ID"] = correlation_id
    response.headers["X-Response-Time-MS"] = str(duration_ms)

    logger.info(
        "http_request_completed",
        path=request.url.path,
        method=request.method,
        status_code=response.status_code,
        duration_ms=duration_ms,
        correlation_id=correlation_id,
    )
    return response


# Domain Exception Handlers
@app.exception_handler(TenantIsolationError)
async def tenant_isolation_handler(request: Request, exc: TenantIsolationError):
    logger.error("tenant_isolation_violation", path=request.url.path, error=exc.message)
    return JSONResponse(
        status_code=status.HTTP_403_FORBIDDEN,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(OptimisticLockError)
async def optimistic_lock_handler(request: Request, exc: OptimisticLockError):
    logger.warning("optimistic_lock_conflict", path=request.url.path, error=exc.message)
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(ValidationFlagBlockingError)
async def validation_blocking_handler(request: Request, exc: ValidationFlagBlockingError):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(FactVerificationError)
async def fact_verification_handler(request: Request, exc: FactVerificationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(AuthenticationError)
async def auth_error_handler(request: Request, exc: AuthenticationError):
    return JSONResponse(
        status_code=status.HTTP_401_UNAUTHORIZED,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(AuthorizationError)
async def authorization_error_handler(request: Request, exc: AuthorizationError):
    return JSONResponse(
        status_code=status.HTTP_403_FORBIDDEN,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(DocumentValidationError)
async def doc_validation_handler(request: Request, exc: DocumentValidationError):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


@app.exception_handler(InsureIQError)
async def general_domain_error_handler(request: Request, exc: InsureIQError):
    logger.error("domain_error", path=request.url.path, code=exc.code, error=exc.message)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"error": exc.code, "message": exc.message, "details": exc.details},
    )


# Mount versioned API routers
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(claims_router)
app.include_router(carriers_router)
app.include_router(placement_router)
app.include_router(evaluations_router)
app.include_router(audit_router)
app.include_router(llm_usage_router)

# Mount static React UI if built
ui_dist = Path(__file__).resolve().parent.parent / "ui" / "dist"
if ui_dist.exists():
    from fastapi.staticfiles import StaticFiles
    app.mount("/", StaticFiles(directory=str(ui_dist), html=True), name="ui")

