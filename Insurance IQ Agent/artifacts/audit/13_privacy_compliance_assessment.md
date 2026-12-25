# Phase 5 — Privacy, Regulatory and Insurance Compliance Assessment

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Regulatory Standards:** GLBA Safeguards Rule, NAIC Model AI Bulletin (2023), State Unfair Claims Settlement Practices Acts, CCPA/CPRA, GDPR  
**Evaluator:** Principal Compliance Counsel & Regulatory Assurance Specialist  

---

## 1. Regulatory Landscape for Insurance AI Systems

Commercial insurance AI platforms are subject to stringent regulatory oversight from federal and state bodies. The primary regulatory mandates governing InsureIQ include:
1. **NAIC Model Bulletin on the Use of Artificial Intelligence Systems by Insurers (Dec 2023)**:
   - Mandates governance, risk management, and testing to prevent unfair discrimination, opaque underwriting decisions, and hallucinated coverage terms.
   - Requires insurers and brokers to maintain an inventory of AI models, explainability for AI-driven outcomes, and robust human oversight.
2. **Gramm-Leach-Bliley Act (GLBA) Safeguards Rule (16 CFR Part 314)**:
   - Requires administrative, technical, and physical safeguards to protect nonpublic personal information (NPI).
   - Enforces role-based access control, encryption in transit and at rest, and audit logging.
3. **State Unfair Claims Settlement Practices Acts (Model Act #900)**:
   - Prohibits misrepresenting insurance policy provisions or coverage facts.
   - Forbids automated, unreviewed coverage denials or arbitrary reserve changes.
4. **Synthetic Data Mandate (Rule BR-07)**:
   - InsureIQ strictly prohibits the upload of real client or policyholder data in POC/demo environments.

---

## 2. Regulatory Compliance Matrix

| Regulatory Requirement | Mandating Body | InsureIQ Architectural Defense | Compliance Status |
| :--- | :--- | :--- | :---: |
| **Human-in-the-Loop Oversight** | NAIC AI Bulletin Sec. 3 | **Rule BR-03**: Agents cannot autonomously bind policies, issue quotes, or deny coverage. Placement packages carry a mandatory `"DRAFT — PENDING APPROVAL"` watermark and require licensed underwriter sign-off. | **COMPLIANT** |
| **AI Explainability & Grounding** | NAIC AI Bulletin Sec. 4 | **Rule BR-05**: Every carrier appetite recommendation and extracted claim references specific document IDs, page numbers, and bounding box coordinates. Zero ungrounded recommendations. | **COMPLIANT** |
| **Prevention of Numerical Hallucination** | State Claims Regs | **Rule BR-01 & BR-06**: All financial totals computed via deterministic Python Decimal code. LLMs are prohibited from creating authoritative numbers; narrative text is verified against the `FactRegistry`. | **COMPLIANT** |
| **Audit Lineage & Non-Repudiation** | GLBA Sec. 314.4 | **Rule FR-08**: Append-only audit ledger with cryptographic SHA-256 hash chaining. Chain integrity is mathematically verifiable via `GET /v1/audit/verify-chain`. | **COMPLIANT** |
| **Preservation of Adjustments** | NAIC Market Conduct | **Rule BR-04**: Human edits in the Review Queue preserve raw extracted values, corrected values, reviewer IDs, timestamps, reason codes, and source citations without silent overwriting. | **COMPLIANT** |
| **Multi-Tenant NPI Isolation** | GLBA / CCPA | Repository-level SQL predicates filter on `tenant_id`. Cross-tenant data leakage is physically impossible without violating SQL WHERE clauses. | **COMPLIANT** |
| **Data Minimization & Local AI** | GDPR Art. 5 / GLBA | Local-First Zero-Cost Mandate: Inference executed in-process or via local Ollama. Zero policyholder data transmitted to external commercial AI APIs. | **COMPLIANT** |

---

## 3. Privacy Assessment Conclusion

**Compliance Verdict:** **APPROVED & AUDIT-READY**  
InsureIQ conforms to all applicable NAIC AI governance guidelines and GLBA safeguards, ensuring complete auditability, transparent decision support, and strict human accountability.
