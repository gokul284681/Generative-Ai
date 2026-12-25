# Engineering & UX Specification Addendum

This document expands the baseline product specification with concrete engineering contracts, edge-case handling, RBAC matrices, configurable state machines, and WCAG 2.2 AA verification criteria.

---

## 1. Role-Based Access Control (RBAC) & Data Masking Matrix

| Module / Capability | Customer | Broker | Intake Ops | Processor | QC Reviewer | Underwriter | Approver | Team Lead | Admin | Management |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Home Dashboard | Own | Clients | Intake | Queue | QC | UW | Approvals | Team | System | Executive |
| Submissions | Own | Clients | All | Assigned | Assigned | Assigned | Pending | All | All | Read-only |
| Create Submission | Yes | Yes | Yes | No | No | No | No | Yes | No | No |
| Individual Upload | Yes | Yes | Yes | Yes | No | No | No | Yes | No | No |
| Batch Processing | No | Yes (ZIP) | Yes | Yes | View | No | No | Yes | Yes | Metrics |
| Doc Processing Workspace | View | View | Basic | Full | Read+QC | Read+Notes | Read | Assign | Config | No |
| Quality Control | No | No | No | View | Full | View | View | Escalate | Config | Metrics |
| Underwriting Workspace | No | No | No | No | No | Full | Read | Assign | Config | Metrics |
| Approval Centre | No | No | No | No | No | Recommend | Full | View | Config | Metrics |
| Workflow Designer | No | No | No | No | No | No | No | View | Full | No |
| AI Agent & Exceptions | No | No | Intake | Extraction | QC | Risk | View | Full | Full | Metrics |
| Document Repository | Own | Clients | All | Assigned | Assigned | All | All | All | Full | Read-only |
| Internal-only Comments | Hidden | Hidden | Visible | Visible | Visible | Visible | Visible | Visible | Visible | Visible |
| Sensitive Financials / SSN/EIN | Masked | Partial | Masked | Full* | Full* | Full | Full | Masked | Audit-only | Aggregated |

*\*Subject to case-level assignment and restricted-download policies.*

### Segregation of Duties & Authority Limits
- A user who **processed** or **recommended** a submission cannot **approve** that same submission (`actorId !== recommendedBy && actorId !== processedBy`).
- Approval authority tiers (configurable in Screen 17):
  - **Tier 1 (Underwriter):** Up to \$1,000,000 TIV / Limit
  - **Tier 2 (Senior Approver):** Up to \$10,000,000 TIV / Limit
  - **Tier 3 (Executive / Committee):** > \$10,000,000 or High-Hazard / Referral exceptions

---

## 2. Configurable Submission Lifecycle & Transition Rules

Status transitions are rule-driven per product line and exception state (never a rigid linear chain):

- `Draft` → `Submitted` (when mandatory intake fields + minimum 1 valid document attached)
- `Submitted` → `Intake Review` or directly `AI Processing` (if auto-intake rule enabled for trusted broker API/batch)
- `AI Processing` → `QC Review` (all docs processed; exceptions flagged for QC) OR `Pending Information` (missing mandatory doc detected)
- `QC Review` → `Underwriting Review` (all critical fields verified) OR `AI Processing` (reprocess requested) OR `Pending Information`
- `Underwriting Review` → `Pending Information` | `Referred` | `Approved` (within UW limit) | `Approval Pending` (exceeds limit) | `Declined`
- `Approved` / `Declined` → `Closed` (upon policy issuance/archive & retention lock)

---

## 3. Product-Specific Extraction Schemas & Confidence Rules

| Business Line | Mandatory Documents | Critical Fields (Always Require Human/QC Verification if < Threshold) |
|---|---|---|
| **Commercial Property** | ACORD 125, ACORD 140, Statement of Values (SOV), Loss Runs (5 yr) | Insured Name, Premises Address, Construction Type, TIV, Deductible, Sprinkler Status |
| **General Liability** | ACORD 125, ACORD 126, Financials, Loss Runs | Annual Revenue, Payroll, Classification Code (GL), Occurrence/Aggregate Limits |
| **Cyber Liability** | Cyber Application, Security Questionnaire, Financial Statement | Annual Revenue, Record Count (PII/PHI), MFA Enforced, Backup Cadence, Prior Breaches |
| **Workers' Compensation** | ACORD 130, Experience Mod Worksheet, Payroll Summary | FEIN, Class Codes, Estimated Annual Payroll, EMR (Experience Mod), State Coverage |

### Confidence Policy
- **≥ 92% (Non-critical):** Auto-populated, eligible for straight-through QC sampling.
- **75% – 91% OR Critical Field:** Highlighted for **Processor / QC Review** with mandatory source evidence hover/click.
- **< 75% OR Validation Conflict:** Automatically generates an **Exception** (`Low-confidence extraction` or `Conflicting information`), blocking auto-advancement.
- **Non-overwrite guarantee:** Human edits store `{ aiOriginalValue, humanValue, editedBy, editedAt, editReason }` so the original AI output is never silently lost.

---

## 4. Edge Cases & Error Recovery Matrix

| Scenario | System Behaviour | UX Feedback & Recovery |
|---|---|---|
| **Duplicate Submission** | Match on `FEIN/RegNo + EffectiveDate (±14d) + Product` | Non-blocking warning banner in Screen 03 with link to existing submission |
| **Duplicate File in Upload/Batch** | SHA-256 content hash check against submission & global batch | Flagged as `Duplicate` before OCR cost; option to `Skip`, `Replace Version`, or `Link` |
| **Corrupted / Password-Protected PDF** | Validation fails before OCR stage | Actionable error: *"File is encrypted. Upload an unlocked PDF or request new copy."* |
| **Batch Partial Failure** | Healthy files proceed independently; failed files isolated | Batch shows `Ingestion: 98%`, `AI: 90%`, `QC: 40%`; one-click `Retry Failed (4)` |
| **Cross-Document Conflict** | e.g., ACORD 125 revenue `$12.5M` vs Audited Financials `$14.1M` | Exception card shows side-by-side citations from both documents for resolution |
| **AI Agent Confidence / Authority Guard** | Agent attempts high-impact transition | Blocked by policy engine; routed to Human Approval gate with full trace |

---

## 5. WCAG 2.2 AA & Keyboard Navigation Standard

- **Contrast:** Light (`#20243A` on `#FFFFFF` = 14.8:1; `#555ED6` on `#FFFFFF` = 5.1:1); Dark (`#EDF0FA` on `#191F30` = 13.7:1; `#858BFF` on `#191F30` = 5.6:1).
- **Non-color encoding:** Every status chip, confidence badge, and SLA indicator pairs color with an icon and explicit text label.
- **Document Workspace Keyboard Shortcuts:**
  - `J` / `K`: Next / Previous extracted field
  - `A`: Accept currently focused field
  - `E`: Edit currently focused field
  - `F`: Flag field as Exception
  - `[` / `]`: Previous / Next document page
  - `+` / `-`: Zoom in / out viewer
  - `Ctrl+K`: Global Search command bar
