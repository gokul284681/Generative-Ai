import time
import uuid
import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.logging import setup_logging, logger
from app.models import *  # Ensure all models are registered
from app.api.v1 import (
    problems,
    workflows,
    architecture,
    documents,
    rag,
    agent,
    reviews,
    integrations,
    diagnostics,
    evaluations,
    telemetry,
    exports,
    health
)
from app.services.synthetic.generator import synthetic_generator

# Initialize Logging
setup_logging()

# Create Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="End-to-End Forward Deployed Engineering & Agentic AI Platform"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Correlation ID & Performance Middleware
@app.middleware("http")
async def correlation_id_middleware(request: Request, call_next):
    corr_id = request.headers.get("X-Correlation-ID", f"corr-{uuid.uuid4().hex[:8]}")
    start = time.time()
    
    response = await call_next(request)
    
    duration = (time.time() - start) * 1000
    response.headers["X-Correlation-ID"] = corr_id
    response.headers["X-Response-Time-Ms"] = f"{duration:.2f}"
    return response

# Include API Routers
api_v1 = settings.API_V1_STR
app.include_router(problems.router, prefix=api_v1)
app.include_router(workflows.router, prefix=api_v1)
app.include_router(architecture.router, prefix=api_v1)
app.include_router(documents.router, prefix=api_v1)
app.include_router(rag.router, prefix=api_v1)
app.include_router(agent.router, prefix=api_v1)
app.include_router(reviews.router, prefix=api_v1)
app.include_router(integrations.router, prefix=api_v1)
app.include_router(diagnostics.router, prefix=api_v1)
app.include_router(evaluations.router, prefix=api_v1)
app.include_router(telemetry.router, prefix=api_v1)
app.include_router(exports.router, prefix=api_v1)
app.include_router(health.router)

# Mount Static Files
os.makedirs("app/frontend/static", exist_ok=True)
os.makedirs("app/frontend/static/css", exist_ok=True)
os.makedirs("app/frontend/static/js", exist_ok=True)
app.mount("/static", StaticFiles(directory="app/frontend/static"), name="static")

@app.get("/")
def serve_index():
    index_path = os.path.join("app", "frontend", "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs": "/docs",
        "api_v1": api_v1
    }

from contextlib import asynccontextmanager
import hashlib

def seed_initial_state():
    db = SessionLocal()
    try:
        from app.models.problem import Problem
        from app.models.document import Document, DocumentChunk
        from app.schemas.problem import ProblemCreate
        from app.services.rag.chunker import chunk_text
        from app.services.ai.provider import get_ai_provider

        existing_problem = db.query(Problem).first()
        if not existing_problem:
            logger.info("Initializing baseline Customer Problem and Synthetic Data Suite...")
            suite = synthetic_generator.generate_dataset_suite(count=6)
            
            p_in = ProblemCreate(
                title="Automated Operations Document Processing & ERP Synchronization",
                description="Our operations team receives thousands of complex supplier documents, waybills, and invoices monthly, and manually identifies missing information, classifies documents, and keystrokes updates into an internal ERP system. This creates severe backlog delays, a 12.4% error rate, and SLA compliance penalties.",
                domain="Enterprise Logistics & Accounts Payable",
                target_users="Field Operations Leads, AP Specialists, Logistics Schedulers",
                business_impact="Over $180,000 in annual labor costs lost to manual triage and rework; average processing latency exceeds 45 minutes per document.",
                constraints="Must integrate with internal REST ERP gateway, maintain air-gap security with zero external data leakage, and require human approval for invoices > $10,000.",
                success_criteria="Achieve >92% automated classification and extraction, reduce processing cycle time to <2 minutes, and eliminate Keystroke errors.",
                expected_outcomes="85% cycle time reduction, $148,500 annual net savings, zero compliance breach penalties."
            )
            created_prob = problems.create_problem(p_in, db)

            ai_prov = get_ai_provider()
            for item in suite:
                d_info = item["invoice_data"]
                file_path = item["file_path"]
                filename = os.path.basename(file_path)

                content_text = (
                    f"COMMERCIAL INVOICE\nInvoice #: {d_info['invoice_number']}\n"
                    f"Supplier: {d_info['vendor_name']} ({d_info['vendor_city']})\n"
                    f"Tax ID: {d_info.get('tax_id') or 'NOT PROVIDED'}\n"
                    f"Invoice Date: {d_info['invoice_date']}\n"
                    f"Due Date: {d_info['due_date']}\n"
                    f"Total Amount: ${d_info['total_amount']:,.2f}\n"
                    f"Subtotal: ${d_info['subtotal']:,.2f}\n"
                    f"Tax: ${d_info['tax']:,.2f}\n"
                    f"Notes: {d_info['notes']}\n"
                )
                for it in d_info.get("items", []):
                    content_text += f"- {it['description']}: {it['quantity']} x ${it['unit_price']:,.2f} = ${it['line_total']:,.2f}\n"

                doc = Document(
                    problem_id=created_prob.id,
                    filename=filename,
                    file_path=file_path,
                    file_size_bytes=os.path.getsize(file_path) if os.path.exists(file_path) else 2048,
                    mime_type="application/pdf",
                    checksum_sha256=hashlib.sha256(content_text.encode()).hexdigest(),
                    document_type="INVOICE",
                    status="INDEXED",
                    extracted_fields=d_info,
                    metadata_json={"raw_text_preview": content_text}
                )
                db.add(doc)
                db.flush()

                chunks_data = chunk_text(content_text)
                for c_data in chunks_data:
                    emb = ai_prov.get_embedding(c_data["content"])
                    chunk = DocumentChunk(
                        document_id=doc.id,
                        chunk_index=c_data["chunk_index"],
                        content=c_data["content"],
                        page_number=c_data["page_number"],
                        section_heading=c_data["section_heading"],
                        token_count=c_data["token_count"],
                        embedding_json=emb
                    )
                    db.add(chunk)
            db.commit()
    finally:
        db.close()

# Seed baseline database immediately
seed_initial_state()

