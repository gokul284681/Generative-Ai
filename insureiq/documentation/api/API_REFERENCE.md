# InsureIQ REST & WebSocket API Reference

Base URL: `/api/v1` (Health: `GET /health`, WebSocket: `WS /ws/events`)

## Authentication
- `POST /auth/login` — Exchange email/password for Bearer JWT-style token and user profile.
- `GET /auth/me` — Current authenticated user session.
- `PATCH /auth/me/preferences` — Persist theme, reduced-motion, and character companion visibility.
- `GET /auth/users` — List platform users (Admin/Auditor only).

## Submissions
- `GET /submissions` — List submissions (`?status_filter=`).
- `POST /submissions` — Create a new commercial submission.
- `GET /submissions/{id}` — Submission details, document counts, exceptions, decisions.
- `PATCH /submissions/{id}/stage` — Advance submission status and voyage stage.

## Documents & OCR Processing
- `GET /documents` — List documents (`?submission_id=&category=`).
- `POST /documents/upload` — Multipart single, batch, or `.zip` upload; unpacks ZIPs, hashes SHA-256, flags duplicates, classifies, extracts fields + bounding boxes, indexes RAG chunks.
- `GET /documents/{id}` — Document metadata + extracted fields.
- `GET /documents/{id}/content` — Stream stored document binary/PDF.

## Quality Control & Exceptions
- `GET /qc/queue` — List extracted fields requiring verification/review.
- `PATCH /qc/fields/{id}` — Verify or correct an extracted field with audit logging.
- `GET /qc/exceptions` — List QC exceptions (`?status=`).
- `POST /qc/exceptions` — Create manual QC exception.
- `PATCH /qc/exceptions/{id}` — Update or resolve exception.

## Underwriting & Human-Only Approvals
- `GET /underwriting/workspace/{submission_id}` — Advisory underwriting dossier.
- `POST /underwriting/decide` — Record human decision (`approved_to_quote`, `referred`, `declined`, `bound`). Requires `underwriter` or `admin` role and blocks quote/bind when high/critical exceptions remain open.

## AI Agents & Workflows
- `GET /agents` — List all 8 Omnitrix-mapped AI agents.
- `PATCH /agents/{id}` — Configure agent model, threshold, or Omnitrix alien mapping.
- `POST /agents/{id}/run` — Execute agent run against a submission and persist step trace.
- `GET /agents/runs/history` — Recent agent execution history.
- `GET /agents/workflows` & `PUT /agents/workflows/{id}` — Retrieve and save workflow topology & SLA hours.

## Evidence-Grounded RAG Assistant
- `POST /rag/query` — Retrieve evidence passages and synthesize grounded advisory answer.
- `GET /rag/evidence?q=...` — Direct semantic/lexical passage search.

## Analytics, Gamification, Characters & Platform
- `GET /analytics/overview` & `GET /analytics/export/submissions.csv`
- `GET /gamification/dashboard` & `POST /gamification/missions/{id}/complete`
- `GET /characters`, `GET /characters/talismans`, `GET /characters/mappings`, `PUT /characters/mappings/{screen_id}`, `GET /characters/export/{artifact_name}`
- `GET /platform/notifications`, `PATCH /platform/notifications/{id}/read`, `GET /platform/audit`, `GET /platform/admin/status`
