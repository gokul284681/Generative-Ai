# Insurance Intelligence Universe (IIU)

**3D Animated and Gamified Commercial Insurance Document Processing Platform**

Insurance Intelligence Universe transforms complex commercial insurance operations—from guided broker intake and 7-stage AI batch processing to evidence-pinned OCR extraction, QC auditing, underwriting, and authority approval—into a cohesive, high-trust enterprise SaaS platform powered by selective 3D WebGL visuals, Aria AI, and ethical gamification.

## Key Capabilities & Flagship Screens
1. **3D Gamified Home Dashboard**: Role-adaptive Bento Grid across **10 roles**, live Three.js Aria AI Companion, daily progress rings, protected quality streaks, daily missions, and collaborative team challenges.
2. **Batch Processing Command Centre**: Interactive Three.js AI Processing Core, animated 7-stage pipeline (`Upload → Classification → OCR → Extraction → Validation → QC → Completion`), independent per-document execution states, and 3D Bulk Drop.
3. **AI Document Processing Workspace**: High-contrast 3-panel workspace featuring Document List, interactive multi-page PDF Viewer with synchronized bounding-box evidence highlights, Cross-Document Comparison (`ACORD 125` vs `Carrier Loss Run`), and reason-coded field editing.
4. **Gamified QC Review Workspace**: Side-by-side Original vs. AI Proposed values, source citations, mandatory audit commentary gate, and quality milestones—never rewarding unverified approvals.
5. **Aria AI Assistant & Achievements Centre**: Evidence-cited conversational AI respecting document-level RBAC + 5-Level Roadmap (`Explorer → Master`), all **12 3D Achievement Badges**, XP ledger, and learning micro-modules.
6. **Complete Lifecycle & Governance**: Guided 4-Step Submission Wizard, 3D Upload Centre, Exception Management, Underwriting Workspace, Approval Centre (celebrations muted), 11-Node Visual AI Workflow Designer, Management Analytics, and Admin & Audit Ledger.

## Architecture Diagrams & Documentation
- [Design System & 3D Visual Language](docs/DESIGN_SYSTEM.md)
- [Gamification & Compliance Framework](docs/GAMIFICATION_FRAMEWORK.md)
- [23-Page Figma Architecture](docs/FIGMA_ARCHITECTURE.md)
- [Engineering & Architecture Spec](docs/ENGINEERING_AND_ARCHITECTURE.md)
- [10-Role Experience Matrix](docs/ROLE_EXPERIENCE_MATRIX.md)
- [Walkthrough Video Guide](docs/WALKTHROUGH_GUIDE.md)
- **Diagrams** (`docs/diagrams/`):
  - `end-to-end-commercial-lifecycle.svg`
  - `batch-pipeline-and-exception-routing.svg`
  - `ethical-gamification-and-rbac-architecture.svg`
  - `3d-ui-and-threejs-system-architecture.svg`
- **Walkthrough Videos** (`docs/videos/`):
  - `IIU-Platform-Walkthrough.webm`
  - `IIU-AI-Workspace-and-QC-DeepDive.webm`

## Quick Start
```bash
npm install
npm run dev
```

### Build & Lint
```bash
npm run build
npm run lint
```
