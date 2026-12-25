# InsureIQ Functional and Technical Requirements

## 1. Product Objectives & Target Personas

### 1.1 Target Personas
* **Priya (Account Manager):** Requires fast, error-free loss run summaries for renewal preparation, clear identification of missing values, and traceable loss history figures.
* **Raj (Senior Broker):** Requires strategic renewal insights, explanation of large loss drivers, carrier recommendations backed by specific appetite rules, and quote comparison.
* **Sam (Placement Specialist):** Requires standardized claim formats, automated underwriting exposure extraction (payroll, revenue, vehicle count), and complete submission draft packages.
* **Dana (Compliance Administrator):** Requires strict tenant isolation, immutable audit logging, source evidence lineage for every metric, and adherence to zero-cost/synthetic data policies.

---

## 2. Functional Requirements (FR)

### FR-01: Document Ingestion & Validation
* Support PDF, XLSX, and CSV uploads up to 20 MB and 60 pages.
* Enforce magic-byte content inspection (not just file extensions).
* Safely handle malformed, corrupted, encrypted, or oversized files with clear user-facing errors.

### FR-02: Hybrid Loss Run Extraction
* Support six distinct synthetic loss run layouts (L1 through L6):
  * L1: Clean tabular PDF with US dates.
  * L2: Multiline claims with wrapped incident descriptions.
  * L3: Grouped claims with policy-year subtotals.
  * L4: Landscape PDF with separated paid and reserve columns.
  * L5: Excel workbook with merged header cells.
  * L6: Degraded/rotated scanned PDF processed via OCR.
* Extract normalized claims schema: `claim_number`, `date_of_loss`, `cause`, `status`, `paid`, `reserved`, `total_incurred`, `line_of_business`, `policy_year`, `source_document_id`, `source_page`, `source_region`, `confidence`.
* Preserve page-level evidence and bounding coordinates for all extracted fields.

### FR-03: Rule-Based Data Validation
* Deterministically detect:
  * Duplicate claim numbers within and across policy years.
  * Missing mandatory fields (claim number, date, paid, incurred).
  * Inconsistent financial accounting: `paid + reserved != total_incurred` (accounting for subrogation/recovery conventions).
  * Out-of-bounds dates (dates in the future, dates preceding policy inception).
  * Negative amounts where disallowed.
* Generate typed `ValidationFlag` objects with severity (`BLOCKING`, `WARNING`, `INFO`).

### FR-04: Human Review & Concurrency
* Documents with unresolved `BLOCKING` flags cannot be finalized.
* Reviewers can approve, edit, reject, and undo modifications on flagged fields.
* Maintain complete audit trails: original value, corrected value, reviewer ID, timestamp, and rationale.
* Enforce optimistic locking: stale updates return HTTP 409 Conflict.

### FR-05: Deterministic Analytics & Fact Registry
* Compute: total claims, open claims, total paid, total reserved, total incurred, average severity, large loss count (> $50,000 threshold), and year-over-year frequency/severity trends.
* Register all numbers into an immutable `ComputedFact` registry with explicit calculation formula and contributing claim IDs.
* Numerical summary verifier: reject any drafted renewal summary that cites a number not present in the fact registry.

### FR-06: Carrier Appetite Ingestion & Hybrid RAG
* Ingest six synthetic carrier appetite guides:
  * Northwind Mutual
  * Pinecrest Casualty
  * Harbor Shield
  * Summit Mutual
  * BlueRidge Insurance
  * Orion Specialty
* Chunk documents by logical underwriting sections preserving metadata.
* Generate local embeddings (`all-MiniLM-L6-v2`) and BM25 search indices.
* Execute hybrid search with Reciprocal Rank Fusion (RRF).
* Deliver grounded Q&A with exact guide name, section, and page citations.
* Explicitly abstain with `"Insufficient evidence in the available carrier appetite guides."` when evidence is missing.

### FR-07: Placement & Submission Generation
* Parse client exposures from synthetic submissions (Industry/SIC/NAICS, Annual Revenue, Payroll, Fleet Size, Location Count, Historical Losses).
* Deterministically evaluate carrier eligibility against appetite guidelines (eligible lines, revenue caps, loss history limits, excluded classes).
* Rank eligible carriers and present clear, evidence-cited justifications.
* Generate broker cover email drafts and complete submission packages.
* Require human broker approval before final export.

### FR-08: Audit Lineage & Security
* Append-only audit log with SHA-256 hash chaining.
* Multi-tenant data isolation: cross-tenant access attempts return HTTP 403 / 404 and log a security audit incident.
* Persistent UI demo banner: `"DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA."`

---

## 3. Non-Functional & Technical Requirements (NFR)
* **NFR-01 (Zero Monetary Cost):** $0.00 spent. Runs completely offline or with local open-source models.
* **NFR-02 (Hardware Compatibility):** Must operate smoothly on local workstations (supports 12-32 GB RAM, graceful fallback to deterministic provider when RAM/GPU is constrained).
* **NFR-03 (Code Quality):** 100% passing tests under `pytest`, type validation with `mypy`, linting and formatting with `ruff`.
* **NFR-04 (Traceability):** 100% of summary numerical facts traceable to source claim rows and document pages.
