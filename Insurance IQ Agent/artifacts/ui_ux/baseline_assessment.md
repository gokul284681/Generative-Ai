# InsureIQ UI/UX Baseline Assessment Report

**Date:** 2026-10-20  
**Assessment Team:** Principal Product Designer, Senior UI/UX Designer, Insurance Product Manager, Lead React/TS Engineer  
**Product:** InsureIQ — Agentic B2B Insurance Broker & Claims-Administration Platform  
**Target Quality Score:** 9.0+/10  
**Current Baseline State:** Functional Modular Monolith with 9 Working Views  

---

## 1. Executive Summary & Objective

The objective of this assessment is to establish a rigorous, objective baseline of the InsureIQ interface before executing the Ultimate UI/UX Transformation. While the platform currently features a working, verified architecture across 9 screens with deterministic Python financial calculations, hybrid RAG appetite search, and cryptographic audit chaining, an honest heuristic evaluation reveals key usability, visual hierarchy, and interaction design gaps that prevent it from achieving an elite 9.0+/10 enterprise rating.

This assessment identifies the exact strengths to preserve, the technical constraints, the API mappings, and the specific gaps across all 9 UI/UX evaluation categories.

---

## 2. Technology Stack & Constraints Inventory

| Layer | Implementation | Constraints & Governance |
|---|---|---|
| **Frontend Framework** | React 18 + TypeScript + Vite (`apps/ui`) | Retain React & Vite. No secondary frontend framework. Build fast (<6s). Zero external CDNs. |
| **Styling & Design Tokens** | Vanilla CSS (`apps/ui/src/index.css`) + Tailwind utility conventions | Complete standalone design system tokens. High contrast, WCAG 2.2 AA compliant. No bloated node toolchains. |
| **Icons & Micro-UI** | Lucide React | Semantic, consistent icon system. All interactive controls have accessible names. |
| **Backend Framework** | Python 3.12 + FastAPI + Pydantic v2 | Strict OpenAPI schemas, structured logging with correlation IDs (`req-*`). |
| **Persistence** | SQLite with WAL mode / PostgreSQL pgvector fallback | Multi-tenant isolation at repository level (`tenant_id`). Optimistic Concurrency Control (`version`). |
| **LLM Gateway** | Ollama local daemon (`localhost:11434`) + `DeterministicDemoProvider` fallback | Strict $0.00 zero-cost mandate. Fallback outputs must be transparently labeled; never disguised as live LLM responses. |
| **Vector Retrieval** | `SentenceTransformers` (`all-MiniLM-L6-v2`) in-process | 384-dimensional dense vectors + BM25 keyword search + Reciprocal Rank Fusion (RRF). |
| **Business Rules** | Deterministic Python Decimal arithmetic | Non-negotiable: BR-01 to BR-07. No LLM financial halluncinations or hard exclusion overrides. |

---

## 3. Screen-by-Screen Inventory & Baseline Heuristic Evaluation

### Screen 1: Overview Dashboard (`dashboard`)
* **Current State:** 4 KPI cards (Submissions, Documents, Audits, Review Gate), active documents table, discrepancy banner, quick actions, recent audit stream.
* **Strengths:** Loads real persisted data from `listDocuments`, `listSubmissions`, `getAuditEvents`. Clear entry points.
* **Identified Gaps (Pre-Transformation):**
  * Visual hierarchy between primary portfolio KPIs and secondary audit feeds needs higher contrast and clearer typographic rhythm.
  * Empty states for submissions or zero-document scenarios need actionable onboarding prompts.
  * Lack of clear visual cues for "what should I do next?".

### Screen 2: Submission Workspace (`submissions`)
* **Current State:** 8-stage interactive workflow stepper, submission selector card list, company exposure breakdown, broker approval status.
* **Strengths:** Clickable stage buttons navigate to detail contexts. Real submission records (SUB-01 through SUB-08).
* **Identified Gaps (Pre-Transformation):**
  * Search and status filtering (Draft vs. Approved vs. Exported) could be more streamlined with immediate keyboard accessibility.
  * Drag-and-drop file ingestion needs interactive drop-zone styling with explicit file-size/type validation feedback.
  * Stage statuses (completed, in-progress, blocked) require higher distinctiveness beyond simple colors.

### Screen 3: Loss Run Intelligence (`workspace`)
* **Current State:** 3-column / responsive document workspace with document selector, financial KPI cards, claims table, and slide-over evidence drawer.
* **Strengths:** Deterministic calculations (`paid + reserved = incurred`). Discrepancy flagging on worked example. Bounding box coordinates displayed in drawer.
* **Identified Gaps (Pre-Transformation):**
  * Wide table scrolling on medium viewports can cause slight column squishing.
  * Evidence inspector drawer needs direct highlighting of the exact accounting discrepancy formula (`BR-VAL-01`).
  * Currency numbers should be strictly right-aligned with monospace font for rapid optical scanning.

### Screen 4: Human Review Queue (`review`)
* **Current State:** Flag list with severity badges, OCC version tracking, action modal for APPROVE / EDIT / REJECT with mandatory reason.
* **Strengths:** Fully implements BR-04 (human correction preservation) and OCC conflict detection.
* **Identified Gaps (Pre-Transformation):**
  * Needs clearer visual side-by-side comparison between the original extracted value and the human-corrected value.
  * Filter toolbar could benefit from quick-filter pills (All, Blocking, Resolved).

### Screen 5: Carrier Intelligence (`rag`)
* **Current State:** Search input, 6 carrier guides selector, 7 benchmark verification chips, answer panel with citations, explicit abstention banner.
* **Strengths:** Instant execution of Example B (Aviation, Deep-Sea Diving) proving 100% explicit abstention. Exact page citations.
* **Identified Gaps (Pre-Transformation):**
  * Visual distinction between "Evidence Retrieved", "Evidence Supporting Answer", and "Model Explanation" needs clear panel demarcation.
  * Citation cards should allow expanding/collapsing snippets smoothly.

### Screen 6: Placement Studio (`placement`)
* **Current State:** Submission selector, carrier comparison cards, eligibility badges, hard exclusions list, matching score, broker approval gate.
* **Strengths:** Hard exclusions are prominent and deterministically enforced. Broker approval notes persist with timestamp.
* **Identified Gaps (Pre-Transformation):**
  * Side-by-side comparison across all 6 carriers could be presented in a more compact comparative matrix.
  * Explanation of match scoring formula vs. deterministic eligibility must be crystal clear to avoid confusion.

### Screen 7: Evaluation Lab (`evaluation`)
* **Current State:** Metrics list with category filter, numerator/denominator, target threshold, pass/fail badge, re-run button.
* **Strengths:** Zero fabrication. Honest reporting of measured vs. unmeasured metrics.
* **Identified Gaps (Pre-Transformation):**
  * Category grouping tabs should show visual progress meters (e.g. 11/11 targets passed).
  * Tabular view could include search/filter by metric name.

### Screen 8: Audit & Lineage (`audit`)
* **Current State:** Cryptographic SHA-256 verification card, verify button, event stream, JSON payload viewer.
* **Strengths:** Verifies contiguous cryptographic hash chain live via `/v1/audit/verify`.
* **Identified Gaps (Pre-Transformation):**
  * JSON diffs inside expanded drawers should have copy-to-clipboard functionality and collapsible keys.
  * Entity type filtering and user search should be instantaneous.

### Screen 9: System Health (`health`)
* **Current State:** Diagnostics cards for Frontend, FastAPI, Database, AI Gateway, Fallback Transparency Notice.
* **Strengths:** Transparently explains `DeterministicDemoProvider` fallback without pretending local Ollama is connected.
* **Identified Gaps (Pre-Transformation):**
  * Probing action needs tactile visual feedback.
  * Diagnostic latency measurements could be displayed with color-coded health thresholds.

---

## 4. Baseline Category Scoring (Target: 9.0+/10)

| Category | Weight | Baseline Score | Primary Deficiencies |
|---|---:|---:|---|
| 1. Visual design and consistency | 15% | 8.2 | Surface contrast and card padding can be tightened; typographic scale needs refined weight balance. |
| 2. Navigation and information architecture | 15% | 8.5 | Sidebar is clean, but breadcrumbs, keyboard shortcuts, and deep links can be enhanced. |
| 3. Workflow efficiency and usability | 20% | 8.4 | Cross-screen transitions (e.g., clicking a discrepancy taking you directly to the review modal) can be shortened. |
| 4. Clarity of data presentation | 10% | 8.3 | Numeric alignment in tables, currency decimals, and visual difference highlighting can be crisper. |
| 5. AI explainability and evidence usability | 10% | 8.8 | RAG abstention and citations are great; visual demarcation of retrieved vs. generated content can be sharper. |
| 6. Interaction feedback and error recovery | 10% | 8.1 | Form inputs need smoother inline validation feedback, copy buttons, and clearer loading skeletons. |
| 7. Responsive design | 8% | 8.2 | Mobile view is functional, but complex data tables need responsive card transformations. |
| 8. Accessibility | 7% | 7.9 | Focus rings, ARIA landmark regions, and table headers need complete WCAG 2.2 AA audit. |
| 9. Perceived and actual performance | 5% | 9.0 | Fast Vite build (<6s), instantaneous in-process filtering and tab transitions. |
| **Weighted Overall Baseline** | **100%** | **8.34 / 10** | **Requires systematic elevation to exceed 9.0 / 10 target.** |

---

## 5. Non-Negotiable Rules to Preserve
1. Maintain Python Decimal precision (`BR-01`).
2. Retain blocking validation gate before final export (`BR-02`).
3. Keep agents advisory; no autonomous external binding or messaging (`BR-03`).
4. Preserve original extracted values upon human edit (`BR-04`).
5. Retain bounding box and page source citations (`BR-05`).
6. Explicitly flag accounting discrepancies (`BR-06`).
7. Persistent synthetic demo banner (`BR-07`).
8. Append-only SHA-256 hash chaining (`FR-08`).
9. Local-first $0.00 zero-cost mandate.
