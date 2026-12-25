# UI/UX Design System & Screen-Level Specification

**Design Direction:** Enterprise Minimalism + Swiss Grid + Bento Grid  
**Themes:** Light & Dark (`#555ED6` / `#858BFF`)  
**Accessibility Target:** WCAG 2.2 AA  

---

## 1. Visual Design Tokens

### Colour Palette
| Token | Light Theme | Dark Theme | Usage |
|---|---|---|---|
| `--color-primary` | `#555ED6` | `#858BFF` | Primary CTAs, active nav, evidence bounding-box focus |
| `--color-primary-hover` | `#444CC0` | `#9AA0FF` | Interactive hover state |
| `--color-app-bg` | `#F6F7FB` | `#111522` | Application canvas background |
| `--color-surface` | `#FFFFFF` | `#191F30` | Cards, panels, tables, topbar, sidebar |
| `--color-secondary-surface` | `#EEF1F7` | `#222A3D` | Table headers, secondary containers, panel headers |
| `--color-main-text` | `#20243A` | `#EDF0FA` | Primary headings and body copy |
| `--color-secondary-text` | `#667085` | `#A4ADC1` | Metadata, labels, captions |
| `--color-border` | `#E2E6EF` | `#303A50` | Hairline Swiss-grid dividers and card borders |

### Semantic Status Colours (Always Paired with Icon + Text Label)
- **Success:** `#16865B` (Accepted fields, Verified, On Track SLA, Approved)
- **Warning:** `#C78B20` (Medium confidence `75–89%`, Pending QC, SLA At Risk, Internal-Only notes)
- **Error:** `#CF4545` (Low confidence `<75%`, Conflicts, Failed uploads, SLA Breached, Legal Hold)
- **Info:** `#3678C8` (AI Processing, High confidence `≥90%`, Customer-Visible messages)

### Typography & Spacing
- **Headings:** `Manrope` (600–800) | **Body:** `DM Sans` (400–600) | **Identifiers:** `JetBrains Mono` | **Numbers:** `tabular-nums`
- **8px Base Grid:** `4px` compact, `8px` standard, `16px` component, `24px` card/page padding, `32px` major sections, `48px` page separation.
- **Layout Measurements:** Sidebar `248px` expanded / `72px` collapsed; Top Header `64px`; Table Row Height `48–56px`; Document Processing Workspace `22% / 53% / 25%` (responsive `minmax` tracks).

---

## 2. Information Architecture & Global Shell

- **Top Navigation (`64px`):** Organization/workspace selector, Global Search (`Ctrl+K`), Create Submission CTA, Notifications, Help, Light/Dark theme switcher, Role & Profile selector.
- **Left Navigation (`248px` / `72px`):** Collapsible, permission-aware menu across 13 core modules, live queue counters, and Saved Views.
- **Right Contextual Panel (`340px`):** RAG AI Assistant (with clickable evidence links), Case Summary, Activity timeline, Customer-Visible vs Internal-Only Notes, and Keyboard Shortcuts Help.

---

## 3. Screen-by-Screen UI/UX Blueprint (Screens 01–17)

| Screen | Title | Primary UX Objective & Key Components |
|---|---|---|
| **01** | Role-Based Home Dashboard | Bento Grid KPIs tailored to all 10 roles, clickable queue filters, AI priority alerts, stage progress bars |
| **02** | Submission Management | Multi-filter sortable table, missing-doc & exception indicators, bulk status/reminder actions, CSV export |
| **03** | Create Submission | 4-step wizard (`Customer`, `Coverage`, `Broker`, `Docs`), draft autosave, dynamic product fields, live FEIN duplicate warning |
| **04** | Individual Document Upload | Drag-and-drop multi-file zone, SHA-256 duplicate alert, actionable error messages (e.g., encrypted PDF), retry/remove |
| **05** | Batch Processing Centre | High-volume metrics, ZIP batch creator, independent **Ingestion / AI / QC** % columns, file-level drill-down & retry |
| **06** | Document Processing Workspace | Flagship 3-panel split: Left doc list, Centre PDF/image viewer (zoom, rotate, OCR overlay, version compare, bounding boxes), Right extraction editor |
| **07** | AI Classification & Extraction | Predicted document type + alternatives, confidence badges, non-overwrite correction preserving original AI value, shortcuts `J/K/A/E/F` |
| **08** | Quality Control Dashboard | Pending/Overdue/Returned KPIs, mandatory 4-point completeness checklist, critical field audit table, Return/Reprocess/Accept |
| **09** | Underwriting Review Workspace | Strict visual separation of **Verified Facts**, **Derived Calculations**, and **Advisory AI Summary**; policy conditions & referrals |
| **10** | Approval Centre | Authority tier enforcement (`$10M` / `$25M`), segregation-of-duties guard, explicit high-impact confirmation modal |
| **11** | Workflow Designer | 15-node drag/click library, interactive canvas, SLA & retry inspector, live test-submission simulation, version publish/rollback |
| **12** | AI Agent & Exception Centre | Agent action feed, 9 standard exception categories, human-approval gate badge, mandatory justification for overrides |
| **13** | Document Repository | Full-text OCR + metadata search, version tracking, retention category, Legal Hold badge, permission-gated download |
| **14** | Communication Centre | Color-coded channel isolation (`Customer-Visible` vs `Internal-Only`), secure missing-document request composer |
| **15** | Analytics & Management | Volume, Efficiency, AI Performance, Quality, and SLA tabs; documented metric definitions; business-line breakdown & SLA heatmap |
| **16** | Audit Trail | Append-only WORM event table with Timestamp, Actor, Event, Previous → New Value, Reason, Source, Correlation ID |
| **17** | Administration & Configuration | No-code sliders for AI confidence thresholds, Document Catalogue schemas, SLA/Retention rules, Role authority limits |

---

## 4. Responsive Adaptation Strategy

- **Desktop (`> 1200px`):** Full three-panel Document Processing Workspace, multi-column Bento dashboards, visual Workflow Designer, and pinned Right Contextual Copilot.
- **Tablet (`820px – 1200px`):** Collapsible sidebar, two-panel workspace with extracted fields stacked cleanly below the viewer, responsive data tables.
- **Mobile (`< 820px`):** Slide-out navigation drawer, single-column stacked cards optimized for Customer & Broker document upload, photo capture, submission tracking, and responding to missing-information requests.
