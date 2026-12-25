# InsureIQ System Architecture

## 1. Unified Platform Overview

InsureIQ consolidates all commercial insurance operations and all nine character universes into a single application:

- **Frontend (`frontend/`)**: Next.js 14 App Router, TypeScript, Tailwind CSS, Zustand state store, TanStack Query, React Hook Form + Zod, Framer Motion, Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Rive (`@rive-app/react-canvas`), and Lottie (`lottie-react`).
- **Centralized Character Experience Engine (`frontend/character-engine/`)**:
  - Reads screen mappings from `/api/v1/characters/mappings` (configurable at runtime).
  - Subscribes to real-time backend WebSocket events (`/ws/events`) to trigger state-machine transitions across 12 states (`idle`, `welcome`, `thinking`, `searching`, `processing`, `discovering`, `success`, `warning`, `error`, `assistance`, `celebration`, `inactive`).
  - Supports reduced-motion accessibility and WebGL fallbacks.
- **Backend (`backend/`)**: Modular FastAPI monolith with RBAC auth (`PBKDF2-SHA256` + HMAC-signed bearer tokens), SQLAlchemy 2 ORM (SQLite local default, PostgreSQL + pgvector schema in `database/schemas/001_initial_schema.sql`), document ingestion/ZIP unpacking/SHA-256 deduplication, agent orchestration, TF-IDF/vector RAG with optional Ollama LLM synthesis, and immutable audit logging.

## 2. Nine-Universe Domain Mapping

| Universe | Business Domain | Lead Characters |
|---|---|---|
| Mickey Mouse & Friends | Login, Welcome, Dashboard, Profile, Help, Notifications | Mickey, Minnie, Donald, Goofy, Pluto |
| Sinbad | Submission Lifecycle, Journey, Workflow Tracking, SLA | Sinbad, Marina, Proteus, Eris, Spike |
| Tom & Jerry | Document Intake, Batch/ZIP, OCR, Extraction, Repository | Tom, Jerry, Spike, Tyke, Tuffy |
| Jackie Chan Adventures | Quality Control, Exceptions, Evidence Audit | Jackie, Jade, Uncle, Tohru, Captain Black |
| Marvel | Underwriting Intelligence, Risk Assessment, Human Approval | Iron Man, Doctor Strange, Black Panther, Captain America, Spider-Man, Hulk, Thor |
| Ben 10 | AI Agent Command Centre, Configuration, Workflows, Execution | Ben, Gwen, Kevin, Grandpa Max, Rook, Omnitrix Aliens |
| Aladdin | InsureIQ AI Assistant, RAG Search, Evidence Retrieval | Genie, Aladdin, Jasmine, Carpet, Abu |
| Pink Panther | Analytics, KPIs, Management Reports | Pink Panther, The Inspector, The Little Man |
| Pokémon | Gamification, Quality Learning Missions, Collaboration | Pikachu, Eevee, Charizard, Bulbasaur, Squirtle, Lucario, Snorlax |
