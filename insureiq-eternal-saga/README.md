# INSUREIQ – THE ETERNAL SAGA

**A Kingdom of Intelligence. An Epic of Discovery. A New Era of Insurance.**

INSUREIQ – The Eternal Saga is a unified, full-stack, AI-powered commercial insurance document intelligence, quality control, underwriting assistance, and workflow orchestration platform set inside a cohesive, respectful Ramayana-inspired 3D cinematic universe with 24 connected destinations.

---

## Key Architectural Guarantees

1. **One Unified Application**: Single Next.js 14 App Router shell, 24 connected destinations + flagship 3-panel document workspace, single FastAPI backend, single relational database, unified Scenario & Animatronic 3D Engine, and append-only audit trail.
2. **Evidence-Grounded & Human-Controlled AI**: AI agents extract, classify, compare, validate, summarize, and retrieve citations grounded in real page text & coordinates. AI **never** autonomously approves, declines, or binds commercial insurance coverage; binding requires an authorized human `underwriter` or `admin` and is strictly blocked while high/critical exceptions remain open.
3. **Real Compiled 3D `.glb` Assets & Animatronic Rigs**: Every principal character (`Rama`, `Hanuman`, `Lakshmana`, `Jatayu`, `Jambavan`, `Vanara Sena`) has a distinct articulated `.glb` 3D model under `frontend/public/assets/exports/characters/` with named facial/body nodes (`head`, `jaw`, `left_eye`, `right_eye`, `left_eyelid`, `right_eyelid`, `left_eyebrow`, `right_eyebrow`, `left_shoulder`, `right_shoulder`, `left_wing`, `right_wing`, `tail_base`, `astrolabe_ring`, etc.) animated using Disney's 12 Principles of Animation.
4. **Honest Local-First AI**: Ollama is the primary local inference provider (`http://localhost:11434`), with optional OpenAI-compatible and Gemini support. If no LLM daemon is running, the deterministic evidence pipeline operates cleanly and reports `provider_used = "heuristic_fallback"` honestly.

---

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS, Zustand, TanStack Query, Three.js, React Three Fiber, Drei, GSAP, Framer Motion, Lucide Icons, Web Audio API.
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, pypdf, ReportLab, Pillow, NumPy.
- **Database & Infra**: SQLite zero-dependency local mode OR PostgreSQL 16 + `pgvector`, Redis, MinIO, Ollama via `docker-compose.yml`.

---

## Quickstart (Local Zero-Dependency Mode)

### 1. Backend
```powershell
cd insureiq-eternal-saga
python -m venv .venv
.\.venv\Scripts\pip.exe install -r backend\requirements.txt
$env:PYTHONPATH="backend"
.\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --reload --port 8000
```
On first startup, the backend automatically initializes `backend/insureiq_eternal_saga.db`, generates sample commercial insurance PDFs (`ACORD 125`, `SOV`, `Loss Runs`, `ACORD 140`, `Policy Declarations`), runs the full extraction/validation/completeness pipeline, and seeds 5 demo personas.

### 2. Frontend
```powershell
cd insureiq-eternal-saga\frontend
npm install
npm run dev
```
Open `http://localhost:3000` (starts on `/` Cosmic Opening; click **Enter the Kingdom** or visit `/login`).

### Demo Accounts (Password: `InsureIQ!2026`)
| Role | Email | Capabilities |
|---|---|---|
| Admin | `rama.admin@insureiq.io` | Full governance, model config, user creation, demo reset |
| Underwriter | `alex.morgan@insureiq.io` | Submission analysis, human-only approval/bind decisions |
| QC Analyst | `priya.nair@insureiq.io` | Field corrections, duplicate resolution, exception resolution |
| Broker Ops | `marcus.chen@insureiq.io` | Submission intake, individual & bulk uploads |
| Auditor | `elena.rostova@insureiq.io` | Read-only Akashic audit trail, analytics, admin inspection |

---

## All 24 Destinations
1. `/` — Cosmic Opening (Celestial Void)
2. `/login` — Royal Archery Gateway (Rama)
3. `/dashboard` — Ayodhya Royal Command Chamber
4. `/world-map` — Seven Kingdoms Mission World Map
5. `/upload` — Individual Upload (Hanuman's Reception Sanctuary)
6. `/bulk-upload` — Bulk Upload (Vanara Sena Processing Grounds)
7. `/repository` & `/workspace/[docId]` — Jambavan's Archive & Flagship Three-Panel Workspace
8. `/classification` — Dandakaranya Classification Forest
9. `/ocr` — Celestial Script Scanner
10. `/extraction` — Hanuman Intelligence Chamber
11. `/comparison` — Lakshmana's Twin Scroll Chamber
12. `/validation` — Lakshmana's Fortress of Truth
13. `/completeness` — Seven Gates of Completeness
14. `/duplicates` — Jatayu's Mirror Watchtower
15. `/quality-control` — Jatayu's Quality Observatory
16. `/underwriting` — Royal Council of Decisions
17. `/exceptions` — Lanka, City of Challenges
18. `/human-review` — Royal Court of Verification
19. `/agents` — Vanara Sena Command Station (13 Agents)
20. `/workflows` — Ram Setu Bridge (13-Stage Workflow Builder)
21. `/knowledge` — Jambavan's Infinite Library (RAG)
22. `/analytics` — Celestial Observatory
23. `/audit` — Akashic Records Archive
24. `/admin` — Royal Governance Chamber

---

## Automated Testing
```powershell
# Backend API & governance tests
.\.venv\Scripts\pytest.exe backend\tests -v

# Frontend typecheck, lint & production build
cd frontend
npm run typecheck
npm run lint
npm run build
```

## 3D & Blender Assets
See [docs/BLENDER_SETUP.md](docs/BLENDER_SETUP.md) for Blender script execution and `.glb` asset generation details.
