"""InsureIQ Unified FastAPI Backend Entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import SessionLocal, init_db
from .routers import (
    agents,
    analytics,
    auth,
    characters,
    documents,
    gamification,
    platform,
    quality_control,
    rag,
    submissions,
    underwriting,
)
from .seed import seed_database
from .services.event_bus import event_bus


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Unified enterprise commercial insurance, document intelligence, agentic AI, RAG, and character experience API.",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (
    auth.router,
    submissions.router,
    documents.router,
    quality_control.router,
    underwriting.router,
    agents.router,
    rag.router,
    analytics.router,
    gamification.router,
    characters.router,
    platform.router,
):
    app.include_router(router, prefix=settings.api_prefix)


@app.get("/health")
def health():
    return {"status": "healthy", "service": "insureiq-backend", "version": settings.app_version}


@app.websocket("/ws/events")
async def websocket_events(ws: WebSocket):
    await event_bus.connect(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        event_bus.disconnect(ws)
