# InsureIQ Inflow & Outflow Data Specification

This document maps every **Inflow**, **Processing / Governance Transformation**, **Outflow**, and **Character Engine Reaction** across the unified InsureIQ platform.

## 1. End-to-End Module Inflow / Outflow Matrix

| Module | Primary Inflow (Inputs) | Processing & Governance | Primary Outflow (Outputs) | Character Reaction |
|---|---|---|---|---|
| **Authentication & RBAC** (`/login`) | Corporate `email`, `password` (`POST /api/v1/auth/login`) | PBKDF2-SHA256 verification; HMAC bearer token issuance; active-account check | Signed JWT-style token, user profile, preferences, `user_login` audit log | `user_logged_in` → **Mickey Mouse** (`welcome`) |
| **Submission Management** (`/submissions`, `/submissions/create`) | Insured info, FEIN, broker agency, LoB, effective/expiration dates, TIV, requested limit | Zod schema validation; auto-assigns `SUB-YYYY-NNNN`; initializes 48h SLA clock | Persisted `Submission` record, voyage stage state, `submission_created` audit entry | `submission_milestone_reached` → **Sinbad** (`celebration`) |
| **Document Intake & Batch ZIP** (`/documents/intake`, `/documents/batch`) | Single PDF/TXT/CSV/PNG or `.zip` archives (`multipart/form-data`) | ZIP unpacking; SHA-256 duplicate detection; keyword/layout classifier; OCR extraction; bounding-box coordinate mapping; chunking | Stored files (`storage/<sub_id>/`), `Document` + `ExtractedField` + `KnowledgeChunk` records, automatic `ExceptionItem` on duplicate or >8% TIV variance | `document_uploaded` → **Jerry**; `batch_upload_started` → **Tom**; `extraction_completed` → **Jerry** (`celebration`) |
| **Document Processing 3-Panel** (`/documents/processing`) | Document selection, field click, zoom/rotate, inline correction text | Links `ExtractedField.bbox` (`x,y,w,h`) to document viewer overlay; logs human edits | Highlighted visual evidence box, updated `qc_status` (`verified`/`corrected`), audit log | `classification_started` → **Tom** (`searching`); `evidence_verified` → **Tom/Jerry** (`success`) |
| **Quality Control & Exceptions** (`/quality-control`, `/exceptions`) | Field verification actions, manual exception reports, resolution rationale | Validates discrepancy resolution; updates `ExceptionItem.status` & `resolved_at` | Cleared QC queue, resolved exception log, unlocked underwriting eligibility | `qc_exception_detected` → **Jackie Chan** (`searching`); `evidence_verified` → **Uncle** (`success`) |
| **Underwriting & Approvals** (`/underwriting`, `/approvals`) | Submission dossier + human decision (`approved_to_quote`, `referred`, `declined`, `bound`), rationale, conditions | **Governance Lock**: enforces `underwriter`/`admin` RBAC (`403`) and blocks quote/bind if high/critical exceptions remain open (`409`) | Immutable `UnderwritingDecision` (`ai_advisory_only=true`), updated submission status, audit entry | `risk_analysis_started` → **Iron Man** (`thinking`); `submission_milestone_reached` → **Captain America** (`success`) |
| **AI Agent Command Centre** (`/ai-agents`, `/workflows`) | Agent selection, target `submission_id`, confidence threshold, workflow SLA hours | Executes specialized Omnitrix agent pipeline nodes (`load_context` → domain step → `governance_checkpoint`) | Persisted `AgentRun` with latency & step trace, updated `WorkflowDefinition`, `ai_agent` audit entry | `agent_activated` → **Ben Tennyson** (`processing`); `agent_configured` → **Gwen**; `workflow_integration_started` → **Kevin** |
| **InsureIQ AI Assistant & RAG** (`/assistant`) | Natural-language question + optional `submission_id` scope | Tokenizes query, cosine-ranks `KnowledgeChunk` passages, invokes local Ollama or deterministic grounded synthesizer | Cited answer, confidence score, uncertainty note, page-numbered excerpts, `rag_assistant_query` audit log | `ai_question_submitted` → **Genie** (`thinking`); `evidence_retrieved` → **Carpet** (`discovering`) |
| **Analytics & Reports** (`/analytics`) | Portfolio DB aggregation (`GET /analytics/overview`) | Computes total TIV, premium, extraction confidence %, LoB concentration, SLA breakdown | Interactive KPI cards, exposure charts, downloadable `insureiq_submissions_report.csv` | **Pink Panther** & **The Inspector** (`idle`/`searching`) |
| **Gamification & Learning** (`/gamification`) | Quiz option selection (`POST /gamification/missions/{id}/complete`) | Checks ethical quality/compliance answer; prevents duplicate XP farming | Updated user `xp` and `level`, unlocked badges, leaderboard ranking | `learning_mission_completed` → **Pikachu** (`celebration`) |
| **Character Gallery & Registry** (`/characters`) | Franchise/category/search filters; mapping overrides (`PUT /characters/mappings/{screen_id}`) | Serves 331 characters + 12 Zodiac Talismans; merges DB screen overrides; tracks `requires_authorized_asset` | Filtered character cards, downloadable `character_inventory.csv`, `.json`, and `character_completeness_report.md` | Dynamic per-character preview (`idle`/`celebration`) |

---

## 2. Real-Time Event Bus Inflow / Outflow (`WS /ws/events`)

Every mutating backend endpoint publishes an event frame to connected frontend clients:

```json
{
  "event": "extraction_completed",
  "character": "Jerry Mouse",
  "state": "celebration",
  "message": "Jerry completed extraction for ACORD_140_Test.txt (6 fields).",
  "metadata": { "document_id": "doc_...", "submission_id": "sub_002" },
  "timestamp": "2026-12-06T16:33:12.000000+00:00"
}
```

The frontend `CharacterExperienceEngine` consumes this stream and updates the floating/contextual companion in real time without blocking user interactions.
