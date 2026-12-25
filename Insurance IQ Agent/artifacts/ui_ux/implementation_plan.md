# InsureIQ UI/UX Transformation Implementation Plan

**Product:** InsureIQ — Agentic B2B Insurance Intelligence Platform  
**Target Quality Score:** 9.2+ / 10  
**Authors:** Senior Product Team (Design Systems Architect, Principal Designer, Lead React Engineer)  
**Deliverable Path:** `artifacts/ui_ux/implementation_plan.md`  

---

## 1. Information Architecture & Navigation Model

The application architecture centers around the daily workflow of commercial insurance analysts, brokers, and underwriters.

### Primary Workflow Navigation Hierarchy

```
[PERSISTENT SYNTHETIC DEMO BANNER (BR-07)]
├── GLOBAL HEADER (Breadcrumb / Architecture Badges / Tenant Indicator / Persona Switcher)
└── APP BODY (Sidebar + Main Viewport)
    ├── SIDEBAR (Grouped Navigation with Real-Time Counters)
    │   ├── CORE WORKFLOW
    │   │   ├── Overview [dashboard] ─────────────── Portfolio KPIs, Action Required, System Status
    │   │   ├── Submission Workspace [submissions] ── 8-Stage Stepper, Intake, Exposure Breakdown
    │   │   ├── Loss Run Intelligence [workspace] ── Document Viewer, Claims Table, Evidence Drawer
    │   │   └── Review Queue [review] ────────────── Human-in-the-Loop Anomaly Resolution (BR-04, OCC)
    │   ├── INTELLIGENCE & PLACEMENT
    │   │   ├── Carrier Intelligence [rag] ──────── Evidence-Grounded Appetite Search & Abstention
    │   │   └── Placement Studio [placement] ────── Hard Exclusion Gating, Carrier Comparison & Approval
    │   └── ASSURANCE & GOVERNANCE
    │       ├── Evaluation Lab [evaluation] ──────── Measurable QA Benchmarks & Ground-Truth Scoring
    │       ├── Audit & Lineage [audit] ──────────── Tamper-Evident SHA-256 Hash Lineage Trail
    │       └── System Health [health] ───────────── Operational Diagnostics & Gateway Transparency
    └── FOOTER (Deterministic Decimal Precision & Local-First Mandate)
```

---

## 2. Design System Tokens & Surface Treatments

To achieve a consistent, premium enterprise aesthetic, the design tokens in `index.css` will be upgraded with precise semantic tokens:

### A. Color Tokens
* **Canvas Primary:** `#070B14` (Deep obsidian navy)
* **Canvas Secondary:** `#0D1424` (Midnight blue surface)
* **Canvas Elevated:** `#141F36` (Card and modal surfaces)
* **Border Subtle:** `#1E293B` (1px structure)
* **Border Focused:** `#6366F1` (Indigo accent ring)
* **Text Primary:** `#F8FAFC` (High-contrast pure text)
* **Text Muted:** `#94A3B8` (Readable slate)
* **Text Dim:** `#64748B` (Subtle captions and timestamps)
* **Interactive Accents:**
  * Action Primary: `#6366F1` (Indigo-600) with hover `#4F46E5`
  * Action Teal: `#0D9488` (Teal-600)
  * Action Cyan: `#06B6D4` (Cyan-500)
* **Semantic Statuses:**
  * Blocking / Error: `#F43F5E` (Rose-500), bg `rgba(244, 63, 94, 0.12)`, border `rgba(244, 63, 94, 0.3)`
  * Warning / Review: `#F59E0B` (Amber-500), bg `rgba(245, 158, 11, 0.12)`, border `rgba(245, 158, 11, 0.3)`
  * Success / Verified: `#10B981` (Emerald-500), bg `rgba(16, 185, 129, 0.12)`, border `rgba(16, 185, 129, 0.3)`
  * Neutral / Info: `#64748B` (Slate-500), bg `rgba(100, 116, 139, 0.15)`, border `rgba(100, 116, 139, 0.3)`

### B. Typography & Numeric Formatting
* **Headings:** `Plus Jakarta Sans`, 700/800 font weight, `-0.025em` tracking.
* **Body:** `Plus Jakarta Sans`, 400/500 font weight, high contrast on dark backgrounds.
* **Monospace Figures:** `JetBrains Mono` for currency values, claim numbers, hash strings, and coordinates.
* **Alignment Rule:** Right-align all currency and numeric table columns for instantaneous visual comparison.

---

## 3. Reusable Component Enhancements

| Component | Upgrades Planned | Usability Impact |
|---|---|---|
| **`Data Table`** | Sticky headers, column sorting, right-aligned monetary values, row highlight on hover, keyboard navigation. | Prevents loss of context in large claim tables; rapid optical scanning. |
| **`Evidence Drawer`** | High-contrast side-by-side display of reported vs. expected values with formula breakdown (`BR-VAL-01`) and source page/box coords. | Eliminates ambiguity during discrepancy investigation. |
| **`Quick Action Hub`** | Distinct primary vs. secondary action buttons with tactile active states and tooltips. | Clarifies next action immediately for underwriters. |
| **`Stepper Component`** | Status indicators with checkmarks, pulse animations for active stages, and clickable navigation links. | Complete transparency on workflow progress. |
| **`Hash Lineage Viewer`** | Copy-to-clipboard for SHA-256 hashes, formatted JSON diffs, and visual chain link indicators. | Verifiable proof of audit integrity. |
| **`Abstention Banner`** | Prominent warning callout distinguishing lack of evidence from engine errors. | Establishes trust by preventing LLM hallucinations. |

---

## 4. Screen-by-Screen Implementation Sequence

### Step 1: Design System & Styling (`apps/ui/src/index.css`)
- Enhance numeric utility classes (`.text-right-mono`, `.financial-cell`, `.badge-blocking`, `.badge-warning`, `.badge-success`).
- Ensure accessible focus rings (`:focus-visible`).
- Add responsive table scroll wrappers and smooth drawer animations.

### Step 2: Overview Dashboard (`OverviewView.tsx`)
- Enhance Action Required section with direct deep links to the Review Queue and Claims Drawer.
- Add clear metric tooltips explaining the data source and period.
- Polish recent activity stream with actor badges and time-ago formatting.

### Step 3: Submission Workspace (`SubmissionWorkspaceView.tsx`)
- Add search by submission ID or client name.
- Add status filter pills (`All`, `Draft`, `Approved`).
- Provide interactive drag-and-drop file upload zone with file-size and type validation feedback.

### Step 4: Loss Run Intelligence (`LossRunWorkspace.tsx`)
- Enhance claims table with right-aligned monospace currency columns (`Paid`, `Reserve`, `Total Incurred`).
- Highlight discrepancy rows with a distinct left border alert.
- In the slide-over evidence drawer, display the explicit calculation:
  `Reported Incurred ($16,500.00) != Paid ($12,000.00) + Reserve ($3,500.00) = Expected ($15,500.00) | Diff: +$1,000.00`.
- Display source document page and bounding box coordinates (`x0, y0, x1, y1`).

### Step 5: Carrier Intelligence (`CarrierKnowledgeView.tsx`)
- Visually partition the query result into:
  1. *Retrieval Status & Latency*
  2. *Retrieved Evidence Excerpts (with page references)*
  3. *Grounded Underwriting Answer*
  4. *Anti-Hallucination Abstention Banner (for out-of-scope queries)*
- Provide collapsible guide summary cards for all 6 carriers.

### Step 6: Placement Studio (`PlacementView.tsx`)
- Prominently feature the deterministic Hard Exclusions panel at the top of carrier evaluation cards.
- Clearly differentiate between deterministic eligibility (`ELIGIBLE` vs. `INELIGIBLE`) and match fit scores.
- Enhance broker approval dialog with required notes and confirmation.

### Step 7: Audit & Activity (`AuditActivityView.tsx`)
- Add copy-to-clipboard for SHA-256 hashes.
- Add live chain verification status with verified timestamp.
- Add expandable JSON diff with formatted key-value rendering.

### Step 8: System Health (`SystemHealthView.tsx`)
- Polish the LLM Gateway Inference Transparency Notice.
- Display probe latency, database dialect, tables initialized, and active carrier guide count.

---

## 5. Responsive & Accessibility Strategy

* **Responsive Viewports Tested:**
  * Desktop: `1440 × 900`
  * Laptop: `1280 × 800`
  * Tablet: `768 × 1024`
  * Mobile: `390 × 844`
* **Accessibility (WCAG 2.2 AA):**
  * Semantic HTML elements (`<header>`, `<nav>`, `<aside>`, `<main>`, `<footer>`, `<button>`, `<table>`, `<th>`, `<td>`).
  * Contrast ratio > 4.5:1 for normal text, > 3:1 for large text and UI components.
  * Visible focus rings on all interactive elements.
  * Screen-reader accessible names on icon-only buttons.
  * Never communicate status exclusively through color; always include text labels or distinct icons.

---

## 6. Execution Milestones & Target Scoring

| Phase | Focus | Target Score |
|---|---|---:|
| Baseline Assessment | Gap analysis & inventory | 8.34 |
| Phase 3: Design System & Styling | Tokens, typography, layout, focus states | 8.70 |
| Phase 4: Core Workflows | Overview, Submissions, Loss Runs, Review Queue | 9.05 |
| Phase 5: Intelligence & Governance | Carrier RAG, Placement, Evals, Audit, Health | 9.25 |
| Phase 6: Responsive & Accessibility | Viewports 390x844 to 1440x900, WCAG 2.2 AA | 9.35 |
| Phase 7: Verification & Browser E2E | 33/33 tests, build 0 errors, live browser audit | 9.40 |
