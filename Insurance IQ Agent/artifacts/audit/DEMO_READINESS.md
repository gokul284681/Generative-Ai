# Phase 17 — Stakeholder Demonstration Readiness & Execution Runbook

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Demonstration Target:** Executive Leadership, Chief Underwriting Officer, Chief Risk Officer & Engineering Leads  
**Demo Status:** **100% DEMONSTRATION READY**  
**Verified Video Artifact:** [artifacts/stakeholder_demo/insureiq_full_walkthrough.mp4](file:///c:/Users/Admin/Desktop/Insurance%20IQ%20Agent/artifacts/stakeholder_demo/insureiq_full_walkthrough.mp4) (6.88 MB, 1087 frames, 90.58s)  

---

## 1. Demonstration Environment Pre-Flight Checklist

Before launching the stakeholder demonstration, verify that:
- [x] Python 3.12 virtual environment is active.
- [x] FastAPI backend is running on `http://127.0.0.1:8000` (responds HTTP 200 at `/v1/health`).
- [x] Vite dev server is running on `http://127.0.0.1:5173`.
- [x] SQLite database `insureiq.db` is populated with seed tenants (`tenant-1`, `tenant-2`), personas, and 6 carrier guides.
- [x] Persistent BR-07 banner is displayed: `"DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA."`
- [x] Zero external API keys or cloud connections required ($0.00 expenditure).

---

## 2. Step-by-Step Live Demonstration Script

| Demo Step | Screen / View | Exact Actions to Perform | What to Highlight to Stakeholders |
| :---: | :--- | :--- | :--- |
| **1** | **Overview Dashboard** | Open `http://127.0.0.1:5173/`. Switch persona from `Priya Patel (Broker Admin)` to `Raj Underwriter (Senior Underwriter)`. | Highlight multi-role RBAC, portfolio metrics ($3.84M incurred, 42.5% loss ratio), and active discrepancy alert badge. |
| **2** | **Submissions Workspace** | Click **Submissions** in sidebar. Type `"Acme"` in search bar, then clear search. | Highlight the 8-stage visual lifecycle stepper and instant in-memory filtering. |
| **3** | **Loss Run Intelligence** | Click **Loss Run Intelligence**. Scroll down to claims table. Click claim row `CLM-2023-0042`. | **Critical WOW Moment**: Slide-over drawer opens showing the **Rule BR-06** discrepancy formula: `Paid ($1,200.25) + Reserve ($300.10) != Incurred ($1,600.35) | Variance: $100.00`. Point out the Fact Registry grounded verification badge. |
| **4** | **Review Queue** | Click **Review Queue** in sidebar. | Highlight Optimistic Concurrency Control (OCC) badge and reason code dropdowns. Explain that human edits preserve raw extracted values per Rule BR-04. |
| **5** | **Carrier Intelligence (RAG)** | Click **Carrier Intelligence**. Ask in-scope: *"What is Northwind Mutual windstorm deductible?"* Then ask out-of-scope: *"Does any carrier cover commercial spaceflight rocket launches?"* | **Critical WOW Moment**: Show the grounded response with clickable citation `[Northwind Mutual Page 4]`. Then show the **Anti-Hallucination Explicit Abstention Banner** for spaceflight risks, proving the model refuses to hallucinate uninsurable coverage. |
| **6** | **Placement Studio** | Click **Placement Studio**. Select account *Acme Industrial Logistics*. Scroll to approval button. | Show deterministic hard exclusions (disqualifying HazMat carriers). Highlight the draft watermark `"PENDING HUMAN APPROVAL"`. Click **Approve Placement Package** to demonstrate Rule BR-03 compliance. |
| **7** | **Evaluation Lab** | Click **Evaluation Lab**. Review benchmark KPIs. Click **Run Evaluation Suite**. | Highlight scientific benchmarks (Recall@3: 96.7%, MRR: 0.940, Abstention: 100%). Observe live test execution and persisted run ID. |
| **8** | **LLM Observability** | Click **Token Observability** (Token Metrics). Click **Rate Cards** modal. | Show 4 KPI cards, $0.00 cumulative cost, and granular request log with provenance tags (`provider_reported`, `locally_counted`). |
| **9** | **Audit Trail & Lineage** | Click **Audit & Lineage**. Click **Verify Cryptographic Chain**. | **Critical WOW Moment**: Show instantaneous mathematical verification of the SHA-256 hash chain: `"Chain Cryptographically Valid — 0 Compromised Blocks"`. |
| **10** | **System Health** | Click **System Health**. | Show runtime diagnostics: SQLite WAL mode, probed local LLM provider, memory footprint (<200MB), and Rule BR-01 to BR-07 compliance checklist. |

---

## 3. Demonstration Fallback & Troubleshooting Runbook

1. **What if the browser dev server disconnects?**  
   Restart with: `cd apps/ui && npm run dev` (reconnects in 1 second).
2. **What if local Ollama is stopped?**  
   The application automatically engages `DeterministicDemoProvider` with tag `locally_counted`. All 10 views continue functioning seamlessly with zero errors or disruption.
3. **What if the stakeholder asks for a video recording?**  
   Provide the pre-rendered high-definition MP4 video: `artifacts/stakeholder_demo/insureiq_full_walkthrough.mp4`.

---

## 4. Demonstration Readiness Verdict

**Verdict:** **100% READY FOR LIVE STAKEHOLDER DEMONSTRATION**  
All 10 views are verified, all interactive buttons execute correctly, and zero cloud costs are incurred.
