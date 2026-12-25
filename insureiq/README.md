# INSUREIQ — Unified Character-Driven AI Commercial Insurance Platform

**InsureIQ** is a single, unified enterprise commercial insurance platform combining submission lifecycle management, intelligent document processing (OCR, classification, bounding-box extraction, deduplication), quality control, human-governed underwriting, multi-agent orchestration, evidence-grounded RAG, analytics, gamification, and a centralized 9-universe Character Experience Engine.

## Key Architectural Guarantees

1. **One Unified Application**: Single authentication system, single Next.js application shell, 23 unified navigation modules, one FastAPI backend, one shared relational database, one Character Experience Engine, and one immutable audit trail.
2. **Human-Governed AI**: AI agents and the InsureIQ Assistant operate strictly in an **advisory** capacity. Automated systems can never approve, decline, or bind commercial coverage; all binding decisions require an authenticated human `underwriter` or `admin` and are blocked when high/critical QC exceptions remain open.
3. **Honest Licensing & Asset Readiness**: All **331 characters** across 9 franchises (plus 12 separately classified Zodiac Talismans) are catalogued with animation state machines and drop-in integration points under `shared-assets/licensed-characters/`. Every character explicitly reports `licence_status = requires_authorized_asset` and `availability = pending_asset` using interactive placeholder companions until licensed artwork/Rive/Lottie/glTF files are supplied.

---

## Quickstart (Local Zero-Dependency Mode)

### 1. Backend (FastAPI + SQLite local-first)
```bash
cd insureiq
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```
The backend automatically initializes the database (`backend/insureiq_local.db`), generates sample commercial insurance PDFs (`ACORD 125`, `SOV`, `Loss Run`), and seeds demo users, submissions, QC exceptions, AI agents, and RAG knowledge chunks.

### 2. Frontend (Next.js 14 + Tailwind + Framer Motion + Three.js)
```bash
cd insureiq/frontend
npm install
npm run dev
```
Open **http://localhost:3000** (redirects to `/login`).

### Demo Accounts (Password: `InsureIQ!2026`)
| Role | Email | Capabilities |
|---|---|---|
| Underwriter | `alex.morgan@insureiq.io` | Full underwriting workspace + human approval/bind decisions |
| QC Analyst | `priya.nair@insureiq.io` | Document verification, field corrections, exception resolution |
| Broker Ops | `marcus.chen@insureiq.io` | Submission creation, document intake, batch ZIP upload |
| Auditor | `elena.rostova@insureiq.io` | Read-only audit trail, user roster, compliance inspection |
| Admin | `admin@insureiq.io` | All modules + screen-to-character mapping configuration |

---

## Automated Testing
```bash
cd insureiq
pytest tests -v
```
Frontend verification:
```bash
cd insureiq/frontend
npm run typecheck
npm run build
```

## Docker Compose Deployment (PostgreSQL + pgvector + Redis + MinIO + Ollama)
```bash
cd insureiq
cp .env.example .env
docker compose up --build -d
```
