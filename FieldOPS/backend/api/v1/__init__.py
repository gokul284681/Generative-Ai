from fastapi import APIRouter
from backend.api.v1.discovery import router as discovery_router
from backend.api.v1.documents import router as documents_router
from backend.api.v1.workflows import router as workflows_router
from backend.api.v1.reviews import router as reviews_router
from backend.api.v1.integrations import router as integrations_router
from backend.api.v1.telemetry import router as telemetry_router
from backend.api.v1.evaluations import router as evaluations_router
from backend.api.v1.diagnostics import router as diagnostics_router
from backend.api.v1.acceptance import router as acceptance_router

api_v1_router = APIRouter(prefix="/v1")

api_v1_router.include_router(discovery_router)
api_v1_router.include_router(documents_router)
api_v1_router.include_router(workflows_router)
api_v1_router.include_router(reviews_router)
api_v1_router.include_router(integrations_router)
api_v1_router.include_router(telemetry_router)
api_v1_router.include_router(evaluations_router)
api_v1_router.include_router(diagnostics_router)
api_v1_router.include_router(acceptance_router)
