# INSUREIQ – THE ETERNAL SAGA: 24-DESTINATION SCENARIO CATALOGUE

Every route implements a formal scenario in `ScenarioRegistry` tied to `ScenarioStateMachine` (`IDLE`, `WELCOME`, `READY`, `ACTION_STARTED`, `PROCESSING`, `SUCCESS`, `PARTIAL_SUCCESS`, `WARNING`, `FAILURE`, `RETRY`, `COMPLETED`, `CANCELLED`).

| # | Route | Destination | Environment | Character | Primary Backend Operation & Verification |
|---|---|---|---|---|---|
| 1 | `/` | Cosmic Opening | Celestial Universe | Rama | 4-scene reveal; checks session; Skip/Enter without auth block |
| 2 | `/login` | Login Gateway | Rama's Royal Archery Gateway | Rama | `POST /api/v1/auth/login` + MFA + Forgot Password; arrow hits only on HTTP 200 |
| 3 | `/dashboard` | Command Chamber | Ayodhya Royal Command Chamber | Rama | `GET /api/v1/analytics/dashboard` live DB KPIs & filters |
| 4 | `/world-map` | Mission World Map | Seven Kingdoms | Rama | `GET /api/v1/platform/destinations` role-aware portals & search |
| 5 | `/upload` | Individual Upload | Hanuman's Reception Sanctuary | Hanuman | `POST /api/v1/documents/upload` validation, SHA-256 check, job queue |
| 6 | `/bulk-upload` | Bulk Upload | Vanara Sena Processing Grounds | Vanara Sena | `POST /api/v1/documents/bulk-upload` per-file jobs, partial success, retry/cancel |
| 7 | `/repository` | Document Repository & 3-Panel Workspace | Jambavan's Royal Archive | Jambavan | `GET /api/v1/documents`, `/workspace/{id}` PDF/text viewer + coordinate highlight |
| 8 | `/classification` | Classification | Dandakaranya Forest | Hanuman | `POST /api/v1/documents/{id}/classify` 12 categories + low-confidence review |
| 9 | `/ocr` | OCR Scanner | Celestial Script Scanner | Hanuman | `POST /api/v1/documents/{id}/ocr` page-by-page text, confidence, search, retry |
| 10 | `/extraction` | Data Extraction | Hanuman Intelligence Chamber | Hanuman | `POST /api/v1/documents/{id}/extract` 17 fields + page/coords/evidence |
| 11 | `/comparison` | Cross-Document Comparison | Lakshmana's Twin Scroll Chamber | Lakshmana | `POST /api/v1/submissions/{id}/compare` conflict & missing detection |
| 12 | `/validation` | Validation | Lakshmana's Fortress of Truth | Lakshmana | `POST /api/v1/submissions/{id}/validate` rule execution & inline fix |
| 13 | `/completeness` | Completeness | Seven Gates of Completeness | Lakshmana | `GET/POST /api/v1/submissions/{id}/completeness` 7 configurable gates |
| 14 | `/duplicates` | Duplicate Detection | Jatayu's Mirror Watchtower | Jatayu | `GET/POST /api/v1/duplicates` exact hash & similarity confirmation |
| 15 | `/quality-control` | Quality Control | Jatayu's Quality Observatory | Jatayu | `GET/POST /api/v1/qc/reviews` sampling, field QC, outcomes |
| 16 | `/underwriting` | Underwriting Assistance | Royal Council of Decisions | Rama & Jatayu | `GET/POST /api/v1/underwriting/decisions` human-only bind/decline/refer |
| 17 | `/exceptions` | Exception Management | Lanka, City of Challenges | Jatayu | `GET/POST /api/v1/exceptions` SLA, root cause, resolve, retry stage |
| 18 | `/human-review` | Human Review | Royal Court of Verification | Lakshmana | `GET/POST /api/v1/reviews` accept/reject/correct with before/after audit |
| 19 | `/agents` | AI Agent Command Centre | Vanara Sena Command Station | Rama & Vanara Sena | `GET/POST /api/v1/agents` 13 agents execute/retry/cancel/inspect |
| 20 | `/workflows` | Workflow Orchestration | Ram Setu Bridge | Rama | `GET/POST /api/v1/workflows` 13-stage visual builder, publish, rollback, run |
| 21 | `/knowledge` | Knowledge Assistant | Jambavan's Infinite Library | Jambavan | `POST /api/v1/knowledge/ask` RAG with verified citations & diagnostics |
| 22 | `/analytics` | Analytics | Celestial Observatory | Rama | `GET /api/v1/analytics/overview` live vs demo metrics, drill-down, CSV export |
| 23 | `/audit` | Audit Trail | Akashic Records Archive | Jambavan | `GET /api/v1/audit/events` append-only immutable trail |
| 24 | `/admin` | Administration | Royal Governance Chamber | Rama | `GET/POST/PATCH /api/v1/admin/*` users, taxonomy, rules, AI models, demo reset |
