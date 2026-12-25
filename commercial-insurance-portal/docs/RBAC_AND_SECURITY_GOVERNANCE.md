# Security, RBAC & Audit Governance Specification

This document defines the role-based access controls, sensitive data isolation, approval segregation, and audit traceability standards for client security & compliance review.

---

## 1. Ten-Role Permission Summary

| Role | Primary Responsibility | Key Permitted Modules |
|---|---|---|
| **Customer / Insured** | Submit applications, track status, upload missing docs | Home, Submissions, Create Submission, Upload, Communication (Customer-Visible), Repository (Own) |
| **Broker / Agent** | Manage client submissions & batch packets | Home, Submissions, Create Submission, Upload, Batch, Communication (Customer-Visible), Repository (Clients) |
| **Intake Operations** | Register, validate, route incoming packages | Home, Submissions, Create, Upload, Batch, Work Queue, AI & Exceptions, Repository, Communication |
| **Document Processor** | Verify AI classification & extraction evidence | Home, Submissions, Work Queue, Doc Processing, Batch, Upload, AI & Exceptions, Repository, Communication |
| **QC Reviewer** | Verify critical fields & completeness checklists | Home, Submissions, Work Queue, Doc Processing, Quality Control, AI & Exceptions, Repository, Communication |
| **Underwriter** | Assess risk, request info, recommend decision | Home, Submissions, Work Queue, Doc Processing, Underwriting, AI & Exceptions, Repository, Communication |
| **Underwriting Approver** | Authorize binding decisions & referrals | Home, Submissions, Work Queue, Approval Centre, Underwriting, Repository, Audit Trail |
| **Team Lead** | Balance queues, prioritize, escalate SLAs | Home, Submissions, Work Queue, Batch, QC, Underwriting, Approval, Exceptions, Analytics, Repository, Communication |
| **Administrator** | Configure rules, schemas, workflows, users | All Operational + Workflow Designer, Analytics, Audit Trail, Administration |
| **Management** | Monitor KPIs, throughput, AI accuracy, SLAs | Home, Submissions, Analytics, Repository, Audit Trail |

---

## 2. Mandatory Governance Controls

1. **Channel Isolation (Customer-Visible vs Internal-Only):**
   - Internal underwriting and processor comments are tagged `Internal-Only` and strictly filtered out of API responses and UI views for `Customer` and `Broker` roles.
2. **Segregation of Duties & Authority Limits:**
   - The platform enforces `approverId !== processorId && approverId !== recommenderId`.
   - Underwriter limit: up to `$10,000,000`; Senior/Executive Approver limit: up to `$25,000,000+`. High-impact decisions require explicit modal confirmation and rationale.
3. **Non-Destructive Human Corrections:**
   - Editing an AI-extracted field retains `aiOriginalValue`, `humanValue`, `reviewer`, `reviewedAt`, and `editReason`. Original uploaded binaries are preserved alongside versioned updates.
4. **AI Decision Boundary:**
   - AI agents cannot silently approve or decline an insurance submission; low-confidence (`<75%`) or conflicting results automatically generate human-gated exceptions.
5. **Immutable Audit Trail (WORM):**
   - Captures `Timestamp`, `Actor`, `Role`, `Event`, `Entity`, `Previous Value -> New Value`, `Reason`, `Source`, and `Correlation ID` across views, edits, downloads, workflow publishes, and approvals.
6. **Retention & Legal Hold:**
   - Retention categories (`7 Years — Underwriting Active`, `10 Years — Financial Record`) are enforced automatically, with `Legal Hold` flags overriding purge schedules.
