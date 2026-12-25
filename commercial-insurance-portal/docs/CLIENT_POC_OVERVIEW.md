# Commercial Insurance Document Processing Portal — Client POC & UI/UX Package

**Product Name:** AegisDocs Commercial Intake AI  
**Design Direction:** Enterprise Minimalism + Swiss Grid + Bento Grid  
**Themes:** Light (`#555ED6`) & Dark (`#858BFF`) | **Standard:** WCAG 2.2 AA  

---

## 1. Executive Summary

This Proof-of-Concept (POC) package provides an end-to-end, client-ready interactive prototype, UI/UX design system, Figma handoff specification, visual workflow charts, and governance documentation for an **Enterprise Commercial Insurance Document Processing Platform**.

The platform unifies the full 11-stage commercial insurance document lifecycle—from submission creation and high-volume ZIP batch ingestion through AI classification, OCR, cross-document validation, human-in-the-loop quality control, underwriting review, authority-gated approval, and immutable archival.

---

## 2. Included Deliverables (Client Share Index)

| Deliverable | File Path | Purpose |
|---|---|---|
| **Interactive Live Prototype** | `src/` (`http://localhost:5173/`) | Working React + TypeScript application covering all 17 screens & 10 user roles |
| **POC Walkthrough Video** | `docs/poc-walkthrough/AegisDocs-POC-Walkthrough.webm` | Recorded live application walkthrough for client stakeholders |
| **Workflow Charts (Markdown + Mermaid)** | `docs/WORKFLOW_DIAGRAMS.md` | Master lifecycle + Workflows A–E + AI governance & RBAC flows |
| **Visual Workflow Diagrams (SVG)** | `docs/diagrams/end-to-end-lifecycle-flowchart.svg` & `batch-and-exception-workflow.svg` | High-resolution diagrams ready for slides, Figma, or browser viewing |
| **UI/UX Design System & Screen Guide** | `docs/UI_UX_DESIGN_SYSTEM_AND_SCREENS.md` | Visual tokens, typography, responsive rules, and all 17 screen blueprints |
| **Figma Handoff Specification** | `docs/FIGMA_HANDOFF_SPEC.md` | 18-page Figma file architecture, frame naming matrix, 8-state variants, 7 prototype flows |
| **Engineering & Edge-Case Spec** | `docs/ENGINEERING_AND_UX_SPEC.md` | Product schemas, confidence thresholds, duplicate/error handling, keyboard shortcuts |
| **Security, RBAC & Audit Governance** | `docs/RBAC_AND_SECURITY_GOVERNANCE.md` | 10-role permission matrix, internal vs customer isolation, segregation of duties |
| **W3C Design Tokens (Figma Variables)** | `tokens/design-tokens.json` & `src/styles/tokens.css` | Light/Dark variables, semantic status colors, spacing, and layout baselines |

---

## 3. Core Operational Capabilities Demonstrated in POC

1. **Flagship Document Processing Workspace (Screen 06 & 07):**
   - `22% / 53% / 25%` three-panel desktop workspace for Document Navigation, Interactive Viewer (zoom, rotate, OCR overlay, version comparison), and AI Classification/Extraction.
   - Selecting any extracted field highlights the source text on the document, navigates to the exact page, displays the evidence snippet, and supports non-destructive inline correction preserving the original AI output.
2. **Batch Processing Centre (Screen 05):**
   - Separately tracks **Ingestion**, **AI Extraction**, and **QC Verification** so batch completion never masks unverified fields or failed encrypted files.
3. **Human-in-the-Loop Quality Control & Underwriting (Screens 08–10):**
   - Mandatory completeness checklists, separation of **Verified Facts**, **Derived Calculations**, and **Advisory AI Recommendations**, plus authority-limit and segregation-of-duties enforcement.
4. **No-Code Workflow Designer & Exception Centre (Screens 11–12):**
   - 15-node visual workflow builder with SLA timers, test-submission simulation, version publish/rollback, and 9 categorized exception workflows.
5. **Explainable RAG Copilot & Audit Trail (Context Panel & Screen 16):**
   - Grounded Q&A with clickable document citations and an append-only audit log capturing every view, field correction, workflow edit, and approval decision.

---

## 4. Recommended POC Validation Metrics (Usability & Accuracy)

| Metric | Measurement Method |
|---|---|
| Time to upload & validate a submission | Timed end-to-end task across Customer & Broker test users |
| Time to verify an extracted field | Processor session timing using mouse vs `J`/`K`/`A`/`E` shortcuts |
| Missing document detection clarity | Task success rate on identifying gaps & issuing secure requests |
| QC correction & exception trace rate | Audit log verification of original AI value preservation |
| Accessibility compliance | Keyboard-only navigation & WCAG 2.2 AA contrast audit |
