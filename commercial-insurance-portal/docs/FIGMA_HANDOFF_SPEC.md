# Figma File Architecture & Handoff Specification

**Product:** Commercial Insurance Document Processing Portal  
**Design System:** Enterprise Minimalism + Swiss Grid + Bento Grid  
**Themes:** Light & Dark (Figma Variable Modes)  
**Target Standard:** WCAG 2.2 AA  

---

## 1. Figma Page Structure (18 Pages)

| # | Page Name | Primary Contents |
|---:|---|---|
| 00 | `00 — Cover and Product Overview` | Cover thumbnail, product vision, 10 user roles, lifecycle diagram, status & version log |
| 01 | `01 — Foundations` | 8px Swiss Grid rules, breakpoints (Desktop 1440px, Tablet 1024px, Mobile 390px), Manrope/DM Sans/Mono type ramp, iconography, elevation |
| 02 | `02 — Design Tokens` | Figma Variable collections (`color/light`, `color/dark`, `semantic`, `spacing`, `radius`, `layout`), contrast verification matrix |
| 03 | `03 — Components` | Atomic & composite component library with 8 required state variants (`Default`, `Hover`, `Focus`, `Active`, `Disabled`, `Loading`, `Error`, `Success`) |
| 04 | `04 — Navigation and App Shell` | 64px top bar, 248px/72px collapsible sidebar, role-based menu states, right contextual AI/summary drawer |
| 05 | `05 — Customer and Broker` | Screen 01 (Customer/Broker home), Screen 02 (Submissions), Screen 03 (Multi-step Create), Screen 04 (Upload), Screen 14 (Communication) |
| 06 | `06 — Operations` | Intake Operations home, Screen 05 (Batch Processing Centre + Drill-down), assignment queues |
| 07 | `07 — Document Processing` | Screen 06 (Three-panel 22%/53%/25% Workspace), Screen 07 (AI Classification & Extraction), evidence bounding-box overlays |
| 08 | `08 — QC and Exceptions` | Screen 08 (QC Dashboard & Review Workspace), Screen 12 (AI Agent & Exception Centre) |
| 09 | `09 — Underwriting` | Screen 09 (Underwriting Review Workspace: Extracted Facts vs Derived Metrics vs AI Recommendations) |
| 10 | `10 — Approval` | Screen 10 (Approval Centre, authority limits, segregation-of-duties banners, high-impact confirmation modals) |
| 11 | `11 — Workflow Designer` | Screen 11 (Node library, visual canvas, condition branches, SLA timers, simulation & version rollback) |
| 12 | `12 — AI and Automation` | Contextual RAG AI Assistant, agentic execution logs, confidence threshold visualizers, explainability cards |
| 13 | `13 — Analytics and Management` | Screen 15 (Volume, Efficiency, AI Performance, Quality, SLA heatmap, metric definition popovers) |
| 14 | `14 — Administration and Audit` | Screen 13 (Document Repository), Screen 16 (Audit Trail), Screen 17 (Configuration, schemas, thresholds, retention) |
| 15 | `15 — Responsive Layouts` | Tablet 2-panel workspace + drawer; Mobile upload/camera/status/missing-info flows |
| 16 | `16 — Prototypes and Flows` | 7 end-to-end interactive Figma prototype flows with transition specs |
| 17 | `17 — Developer Handoff` | Annotated specs, spacing redlines, keyboard shortcut map, ARIA landmarks, CSS/JSON token links |

---

## 2. Frame Naming Convention & Inventory

Pattern: **`[Role] / [Module] / [Screen] / [State] / [Theme]`**

| Frame Name | Viewport | Key States Covered |
|---|---|---|
| `Processor / Documents / Workspace / Default / Light` | 1440×900 | 3-panel layout, field selected, bounding-box highlight active |
| `Processor / Documents / Workspace / EditingField / Dark` | 1440×900 | Inline field correction with original AI value preserved |
| `QC / Review / Exception / Critical / Light` | 1440×900 | Critical field lock, audit reason modal, error categorization |
| `Underwriter / Submission / Overview / Default / Dark` | 1440×900 | Facts vs Derived vs AI Recommendations, missing-info request |
| `Broker / Submission / Create / Step2-Coverage / Light` | 1440×900 | Dynamic business-line fields, duplicate warning banner |
| `Broker / Submission / Upload / Uploading / Light` | 1440×900 | Multi-file progress (`Queued → Processing`), retry action |
| `Operations / Batch / Centre / DrillDown / Light` | 1440×900 | File-level Ingestion/AI/QC/UW split statuses, ZIP validation |
| `Approver / Approval / Decision / ConfirmModal / Dark` | 1440×900 | Segregation-of-duties badge, limit check, confirmation gate |
| `Admin / Workflow / Designer / Simulating / Light` | 1440×900 | 15 node types, edge conditions, live test-run trace |
| `Management / Analytics / Overview / Default / Light` | 1440×900 | Bento KPIs, SLA heatmap, documented metric definitions |
| `Customer / Mobile / MissingInfo / Upload / Light` | 390×844 | Mobile-first upload, camera capture, status timeline |

---

## 3. Component Variant Matrix (Auto Layout + Properties)

Every interactive component in `03 — Components` must expose Figma Component Properties (`state`, `size`, `theme`, `iconLeft`, `iconRight`, `disabled`) across the 8 required states:

| Component | Variants & States | Accessibility & Behaviour Notes |
|---|---|---|
| **Button** | `Primary`, `Secondary`, `Tertiary`, `Destructive` × 8 states | Min 44×36px hit target; 2px `#555ED6`/`#858BFF` outer focus ring |
| **Input / Select** | `Default`, `Hover`, `Focus`, `Filled`, `Disabled`, `ReadOnly`, `Error`, `Success` | Inline validation message linked via `aria-describedby` |
| **Status Chip** | `Success`, `Warning`, `Error`, `Info`, `Neutral` | Mandatory leading icon + text label (never color-only) |
| **Confidence Badge** | `High (≥90%)`, `Medium (75–89%)`, `Low (<75%)`, `HumanVerified` | Displays numeric % in `tabular-nums` + verification indicator |
| **Data Table** | `Default`, `Loading (Skeleton)`, `Empty`, `BulkSelected`, `RowExpanded` | 48–56px row height, sortable headers, sticky action column |
| **Modal / Drawer** | `Standard`, `DestructiveConfirm`, `ContextualRightDrawer` | Focus-trapped, Esc-to-close, explicit reason field for overrides |
| **Toast / Banner** | `Success`, `Warning`, `Error`, `Info` | `role="status"` / `role="alert"`, retry action for upload/AI failures |

---

## 4. Prototype Flows (Page 16)

1. **Flow 1 — Customer Application Submission:** Home → Create Submission (Steps 1–4 + Autosave + Duplicate Check) → Upload → Confirmation & Tracking.
2. **Flow 2 — Broker Batch Upload:** Batch Centre → Create Batch (ZIP + Mapping Rules) → Live Progress → Drill-down & Retry Failed File.
3. **Flow 3 — Processor AI Classification & Extraction Review:** Work Queue → Doc Workspace → Select Extracted Field → Highlight Source Bounding Box → Accept / Correct (`A`/`E` shortcuts).
4. **Flow 4 — QC Critical Field Correction:** QC Queue → Review Workspace → Unlock Critical Field → Enter Correction + Reason → Audit Event Logged → Return or Accept.
5. **Flow 5 — Underwriter Missing Information Request:** Underwriting Workspace → Flag Gap → Communication Drawer (Customer-visible request) → Status moves to `Pending Information`.
6. **Flow 6 — Approver Authorization Decision:** Approval Centre → Authority Limit & Segregation Check → Approve with Conditions → Confirmation Modal → Archived.
7. **Flow 7 — Admin Workflow Modification:** Workflow Designer → Drag Node (`Duplicate Detection`) → Set SLA Timer → Simulate Test Submission → Publish v2.4 (or Rollback).
