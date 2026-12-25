# InsureIQ Enterprise User Guide

## 1. Getting Started & Roles
1. Launch the backend (`uvicorn backend.main:app --port 8000`) and frontend (`npm run dev` or `npm run start` in `frontend/`).
2. Open `http://localhost:3000/login`.
3. Sign in with any of the seeded enterprise roles (password: `InsureIQ!2026`):
   - **Underwriter** (`alex.morgan@insureiq.io`): Full access to Underwriting Workspace and Human Approval Centre.
   - **QC Analyst** (`priya.nair@insureiq.io`): Field verification, inline corrections, and Exception Management.
   - **Broker Ops** (`marcus.chen@insureiq.io`): Submission creation, single/batch ZIP document intake.
   - **Auditor** (`elena.rostova@insureiq.io`): Compliance review across Audit Trail and User Directory.
   - **Admin** (`admin@insureiq.io`): Full access plus screen-to-character mapping customization.

## 2. Core Operational Workflows

### A. Creating & Tracking Submissions (Sinbad & Marina)
- Navigate to **Create Submission** (`/submissions/create`) to register a new commercial risk with insured details (Mickey) and broker info (Goofy).
- Track milestone progress and SLA indicators (`on_track`, `at_risk`, `breached`) in **Submission Management** (`/submissions`).

### B. Document Intake, ZIP Upload & 3-Panel Evidence Workspace (Tom & Jerry)
- Upload single files in **Document Intake** (`/documents/intake`) or multi-file / `.zip` bundles in **Batch Upload** (`/documents/batch`).
- Open **Document Processing** (`/documents/processing`) to inspect:
  - **Left Panel**: Document queue with category and duplicate flags.
  - **Centre Panel**: Interactive Evidence Overlay with zoom, rotation, OCR text search, and Native PDF toggle.
  - **Right Panel**: Extracted fields with confidence percentages. Click any field to highlight its bounding box on the page, or click **Correct** / **Verify** to record a QC action.

### C. Quality Control & Exception Resolution (Jackie Chan, Jade Chan, Uncle)
- Review flagged TIV variances or missing NFPA inspections in **Quality Control** (`/quality-control`) and **Exception Management** (`/exceptions`).
- High/critical open exceptions intentionally block quoting or binding in the Approval Centre until a human resolves and documents them.

### D. Underwriting & Human Approval Centre (Marvel)
- Review the advisory risk brief in **Underwriting Workspace** (`/underwriting`).
- Record final **Approved to Quote**, **Referred**, **Declined**, or **Bound** decisions in **Approval Centre** (`/approvals`).

### E. AI Agent Command Centre (Ben 10) & RAG Assistant (Aladdin)
- Execute any of the 8 Omnitrix-mapped agents in **AI Agent Command Centre** (`/ai-agents`) against a live submission and inspect the step-by-step execution trace.
- Ask questions in **InsureIQ AI Assistant** (`/assistant`) to receive strictly evidence-grounded answers with page-level citations and uncertainty notes.

### F. Analytics, Gamification, Character Gallery & Accessibility
- Export management CSV reports in **Analytics and Reports** (`/analytics`).
- Complete quality & compliance quizzes in **Gamification and Learning** (`/gamification`).
- Browse all **331 characters** and **12 Chinese Zodiac Talismans** or download inventory CSV/JSON/Markdown reports in **Character Gallery** (`/characters`).
- Toggle **Dark/Light Theme**, **Reduced Motion**, or **Character Companions** anytime in **User Profile** (`/profile`) or the top header bar.
