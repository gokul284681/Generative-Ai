# Phase 1 — Business Alignment and Insurance Domain Assessment

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Scope:** Insurance Domain Logic, Underwriting Workflows, Requirements Validation & Rule Integrity  
**Domain Standards:** Commercial P&C Underwriting, NAIC Regulatory Guidance, ACORD Data Models  

---

## 1. Business Problem & User Personas

Commercial insurance brokerage and underwriting operations suffer from high friction, slow submission turnaround, and dangerous mispricing risks:
1. **Unstructured Loss Runs**: Historical loss runs are delivered as non-standard PDFs, Excel spreadsheets, or scanned faxes. Manual data entry introduces transcription errors and delays intake by days.
2. **Numerical Inconsistencies & Mispricing**: Incurred losses are frequently miscalculated when claims reflect subrogation, salvage recoveries, or reserve adjustments. Undetected variances cause coverage mispricing.
3. **Opaque Carrier Appetite**: Carrier guidelines are lengthy, dense PDF manuals updated frequently. Brokers struggle to identify eligible markets quickly, resulting in rejected submissions.
4. **AI Hallucination Liability**: Unconstrained LLMs frequently hallucinate financial totals or coverage terms, exposing brokers and carriers to regulatory sanctions and errors & omissions (E&O) lawsuits.

### User Personas & Roles (RBAC)

| Persona Name | Role Identifier | Primary Responsibilities in InsureIQ | Required Permissions |
| :--- | :--- | :--- | :--- |
| **Priya Patel** | `broker_admin` | Commercial submission intake, account creation, carrier placement analysis, token usage auditing | Full submission and placement read/write |
| **Raj Underwriter** | `senior_underwriter` | Placement package review, hard exclusion verification, carrier appetite RAG, Human Approval Gate (BR-03) | Exclusive placement approval authority |
| **Dana Analyst** | `claims_analyst` | Loss run document upload, discrepancy investigation, claim field corrections (BR-04) | Claims upload, review queue editing |
| **Carlos Compliance**| `compliance_officer` | Audit trail verification, SHA-256 chain integrity checks, regulatory report export | Read-only claims/placements; full audit verification |

---

## 2. AS-IS vs. TO-BE Commercial Workflow

```mermaid
graph TD
    subgraph "AS-IS Workflow (Manual, Opaque, High Risk)"
        A1[Receive Unstructured Loss Run PDF] --> A2[Manual Re-keying into Excel by Analyst]
        A2 --> A3[Manual Arithmetic - Prone to Float Errors]
        A3 --> A4[Manual Lookup across 20+ Carrier PDF Guides]
        A4 --> A5[Blind Email Blast to 10 Carriers]
        A5 --> A6[High Decline Rate Due to Appetite Mismatch]
    end

    subgraph "TO-BE Workflow (InsureIQ Agentic Platform)"
        B1[Automated Ingestion & OCR Extraction] --> B2[Deterministic Decimal Arithmetic BR-01]
        B2 --> B3[Rule BR-06 Variance Flagging: Paid+Reserve != Incurred]
        B3 --> B4[Grounded Renewal Summary verified against Fact Registry]
        B4 --> B5[Hybrid RAG Appetite Search with Source Page Citations]
        B5 --> B6[Deterministic Hard Exclusions & Ranked Carrier Placement]
        B6 --> B7[Human Underwriter Approval Gate BR-03 with Draft Watermark]
        B7 --> B8[Immutable SHA-256 Hash Chained Audit Log]
    end
```

---

## 3. Core Business Rules Evaluation (BR-01 through BR-07)

| Rule ID | Name & Intent | Implementation Architecture | Evaluation Status |
| :--- | :--- | :--- | :---: |
| **BR-01** | **Deterministic Financial Arithmetic**<br>All financial metrics (paid, reserves, incurred, loss ratios, frequencies, severities) must be computed in deterministic Python code with decimal precision. | Implemented in `packages/analytics/engine.py` using `decimal.Decimal` with `ROUND_HALF_UP`. Zero floating-point drift. | **VERIFIED PASS** |
| **BR-02** | **Review Before Finalization**<br>Loss runs or submissions with unresolved blocking flags cannot be marked final or exported as approved packages. | Enforced in `apps/api/routers/claims.py` and `apps/ui/src/components/LossRunWorkspace.tsx`. Blocks export when flags exist. | **VERIFIED PASS** |
| **BR-03** | **No Autonomous External Actions**<br>Agents create drafts and recommendations. Agents must never autonomously send emails, bind policies, adjust reserves, or make coverage decisions. | Enforced in `apps/api/routers/placement.py`. Watermarked `"DRAFT — PENDING HUMAN APPROVAL"`. Requires human underwriter sign-off. | **VERIFIED PASS** |
| **BR-04** | **Preserve Human Corrections**<br>Edits in Review Queue must preserve original extracted value, corrected value, reviewer ID, timestamp, reason code, and page citation without silent overwrite. | Enforced in `packages/db/repositories/claims_repo.py` (`claim_corrections` table) and `ReviewQueue.tsx`. | **VERIFIED PASS** |
| **BR-05** | **Evidence Preservation**<br>Every extracted claim and carrier appetite recommendation must retain source document ID, page number, and bounding box. | Enforced in `packages/document_processing/parser.py` and `apps/api/routers/carriers.py`. Clickable page citations. | **VERIFIED PASS** |
| **BR-06** | **Explicit Accounting Conventions**<br>The accounting identity `paid + reserved == total_incurred` is strictly evaluated. Inconsistencies must be flagged, not silently adjusted. | Implemented in `packages/validation/engine.py`. $100 discrepancy test scenario generates structured flag. | **VERIFIED PASS** |
| **BR-07** | **Synthetic Data Mandate**<br>Display persistent UI banner: `"DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA."` All entities synthetic. | Implemented in `apps/ui/src/components/Banner.tsx` and validated across test fixtures. | **VERIFIED PASS** |

---

## 4. Insurance Domain Field Traceability

The platform validates and standardizes the following essential commercial insurance fields:

| Field Category | Canonical Field Name | Data Type | Validation Rule | Provenance Captured |
| :--- | :--- | :--- | :--- | :---: |
| **Identification** | `claim_number` | String | Unique within submission; non-empty | File + Row/Page |
| **Identification** | `policy_number` | String | ACORD alphanumeric format | File + Header |
| **Identification** | `claimant_name` | String | Synthetic name sanitization | File + Row |
| **Temporal Dates** | `date_of_loss` | ISO Date | Cannot be in future; $\le$ `report_date` | File + Row |
| **Temporal Dates** | `report_date` | ISO Date | Must be $\ge$ `date_of_loss` | File + Row |
| **Temporal Dates** | `close_date` | ISO Date / Null | If status is `CLOSED`, date required | File + Row |
| **Financial Ledger**| `paid_losses` | Decimal(12,2)| Must be $\ge 0.00$ | File + Row |
| **Financial Ledger**| `outstanding_reserves`| Decimal(12,2)| Must be $\ge 0.00$ | File + Row |
| **Financial Ledger**| `total_incurred` | Decimal(12,2)| Evaluated against BR-06 formula | File + Row |
| **Categorical Meta**| `claim_status` | Enum | `OPEN`, `CLOSED`, `REOPENED` | File + Row |
| **Categorical Meta**| `peril_code` | String | ACORD / ISO peril taxonomy | File + Row |

---

## 5. Domain Assessment Conclusion

**Domain Alignment Verdict:** **100% COMPLIANT & VERIFIED**  
InsureIQ satisfies all commercial underwriting and claims administration requirements without autonomous overreach, guaranteeing mathematical exactness, non-negotiable accounting discrepancy visibility, and audit-proof human governance.
