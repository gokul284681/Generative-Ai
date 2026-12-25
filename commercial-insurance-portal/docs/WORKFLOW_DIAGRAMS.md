# Commercial Insurance Document Processing Portal — Workflow Charts

This document provides visual workflow charts (Mermaid diagrams) for every core business, AI, exception, and governance process in the platform.

---

## 1. Master End-to-End Commercial Insurance Lifecycle

```mermaid
flowchart LR
    S1["1. Submission Created\n(Customer / Broker / Intake)"] --> S2["2. Document Upload & Ingestion\n(Individual or Batch ZIP)"]
    S2 --> S3{"3. File Validation &\nSHA-256 Duplicate Check"}
    S3 -- "Invalid / Encrypted" --> E1["Exception Queue\n& Secure Re-Upload Request"]
    S3 -- "Valid" --> S4["4. AI Classification &\nOCR Layout Parsing"]
    S4 --> S5["5. Schema Extraction &\nCross-Doc Validation"]
    S5 --> S6{"Confidence >= Threshold\n& Zero Conflicts?"}
    S6 -- "No / Critical Field" --> S7["6. Document Processor Review\n(Evidence Highlighting)"]
    S6 -- "Yes" --> S8["7. Quality Control (QC)\nCompleteness Checklist"]
    S7 --> S8
    S8 -- "Defect / Missing Doc" --> E2["Return to Processor or\nRequest Missing Info"]
    S8 -- "QC Passed" --> S9["8. Underwriting Review\n(Facts vs Derived vs AI)"]
    S9 -- "Needs Info" --> E2
    S9 --> S10{"9. Within Authority\n& Segregation Valid?"}
    S10 -- "Exceeds Limit / Referral" --> S11["10. Approval Centre\n(Senior / Executive Gate)"]
    S10 -- "Within Limit" --> S12["11. Decision Issued\n(Approved / Declined)"]
    S11 --> S12
    S12 --> S13["12. Governed Archive &\nImmutable WORM Audit Trail"]
```

---

## 2. Workflow A — Individual Submission Processing

```mermaid
sequenceDiagram
    actor Broker as Customer / Broker
    participant Portal as Intake & Validation
    participant AI as AI Classification & OCR
    participant Proc as Document Processor
    participant QC as QC Reviewer
    participant UW as Underwriter / Approver

    Broker->>Portal: Create Submission (Autosave + FEIN Duplicate Check)
    Broker->>Portal: Upload ACORD 125/140, SOV, Loss Runs
    Portal->>Portal: Virus Scan, Format Check, SHA-256 Hash
    Portal->>AI: Run Classification + OCR + Field Extraction
    AI-->>Proc: Flag Low-Confidence (<75%) & Cross-Doc Conflicts
    Proc->>Proc: Verify Bounding-Box Evidence & Correct Fields (Preserves AI Value)
    Proc->>QC: Submit for Quality Control
    QC->>QC: Verify Critical Fields & Completeness Checklist
    QC->>UW: Route Verified Package to Underwriting
    UW->>UW: Review Facts, Calculations & Advisory AI Summary
    UW->>Broker: Issue Decision / Conditions & Archive Audit Log
```

---

## 3. Workflow B — High-Volume Batch Processing

```mermaid
flowchart TD
    B1["Operations / Broker Creates Batch\n(ZIP / SFTP + Mapping Rules)"] --> B2["Validate & Register Individual Files\n(Preserve Original Binaries)"]
    B2 --> B3{"Duplicate SHA-256\nor Corrupt File?"}
    B3 -- "Corrupt / Encrypted" --> B4["Isolate Failed File\n(Actionable Error + Retry Control)"]
    B3 -- "Duplicate" --> B5["Flag Duplicate Before OCR Cost\n(Skip or Replace Version)"]
    B3 -- "Valid" --> B6["Map Files to Submissions &\nRun Parallel AI Classification + OCR"]
    B6 --> B7["Independent Stage Progress Tracking\n(Ingestion % | AI % | QC %)"]
    B7 --> B8{"AI Confidence &\nRule Check"}
    B8 -- "Exceptions" --> B9["Route Exceptions to\nProcessor & AI Exception Centre"]
    B8 -- "Extracted" --> B10["QC Verification Queue"]
    B9 --> B10
    B10 --> B11["Generate Batch Report &\nRelease Verified Cases to Underwriting"]
```

---

## 4. Workflow C — Missing Information Loop

```mermaid
flowchart LR
    M1["Completeness Agent or Reviewer\nDetects Missing Mandatory Document"] --> M2["Processor / Underwriter\nValidates Gap"]
    M2 --> M3["Generate Customer-Visible\nSecure Document Request"]
    M3 --> M4["Case Status ->\nPending Information"]
    M4 --> M5["Customer / Broker Uploads\nRequested File via Secure Link"]
    M5 --> M6["System Links File to Submission\n& Re-runs Targeted AI Extraction"]
    M6 --> M7["Case Automatically Resumes\nat Prior Review Stage"]
```

---

## 5. Workflow D — AI Exception Handling & Non-Destructive Override

```mermaid
flowchart TD
    X1["AI Detects Low Confidence (<75%),\nConflict, or Unreadable File"] --> X2["Create Categorized Exception\n(1 of 9 Standard Categories)"]
    X2 --> X3["Assign Priority & Route to\nProcessor / Exception Centre"]
    X3 --> X4["Reviewer Opens Split Workspace\n(Source PDF + Bounding Box + Snippet)"]
    X4 --> X5{"Reviewer Decision"}
    X5 -- "Accept AI" --> X6["Mark Verified\n(Record Reviewer + Timestamp)"]
    X5 -- "Correct Value" --> X7["Store Human Value + Reason\n(Preserve Original AI Value)"]
    X5 -- "Escalate / Reprocess" --> X8["Route to Senior QC or\nRe-run OCR Engine"]
    X6 --> X9["Emit Immutable Audit Event &\nResume Workflow"]
    X7 --> X9
```

---

## 6. Workflow E — Underwriting & Authority-Gated Approval

```mermaid
flowchart TD
    U1["QC-Approved Submission\nEnters Underwriting"] --> U2["Inspect Verified Facts, Derived\nCalculations & Advisory AI Summary"]
    U2 --> U3{"Need Additional\nInformation?"}
    U3 -- "Yes" --> U4["Trigger Workflow C\n(Customer-Visible Request)"]
    U3 -- "No" --> U5["Underwriter Records Recommendation\n& Policy Conditions"]
    U5 --> U6{"Check Authority Tier &\nSegregation of Duties"}
    U6 -- "Actor == Processor OR\nLimit > Tier Authority" --> U7["Block Self-Approval;\nRoute to Authorized Approver"]
    U6 -- "Authorized" --> U8["High-Impact Confirmation Modal\n(Mandatory Rationale)"]
    U7 --> U8
    U8 --> U9["Issue Binding Decision\n(Approved / Declined / Referred)"]
    U9 --> U10["Notify Stakeholders & Lock\nRetention + Audit Record"]
```
