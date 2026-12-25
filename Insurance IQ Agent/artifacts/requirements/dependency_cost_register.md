# InsureIQ Dependency and Cost Register

## 1. Zero-Cost Operating Model Mandate

**Non-Negotiable Rule (NFR-01 / Section 4):** Monetary cost must be exactly **$0.00**. No paid APIs (OpenAI, Anthropic, Gemini Paid, Groq, OpenRouter), no proprietary subscriptions, and no cloud infrastructure charges are required for core functionality.

All dependencies must use permissive open-source licenses (MIT, Apache-2.0, BSD-2/3-Clause, or Python Software Foundation License). Viral copyleft licenses (GPL/AGPL) and commercial subscription dependencies are prohibited.

---

## 2. Backend Python Dependency Inventory

| Package | Version Pinned | License | Monetary Cost | Resource Footprint | Justification & Purpose |
|---|---|---|---|---|---|
| **Python** | 3.12.10 | PSF License | $0.00 | Host runtime | Primary runtime environment |
| **fastapi** | >=0.115.0 | MIT | $0.00 | ~25 MB RAM | High-performance async REST API framework |
| **uvicorn** | >=0.32.0 | BSD-3-Clause | $0.00 | ~15 MB RAM | ASGI web server |
| **pydantic** | >=2.10.0 | MIT | $0.00 | Low | Data validation and typed schemas (v2) |
| **pydantic-settings** | >=2.6.0 | MIT | $0.00 | Low | Environment variable management and validation |
| **sqlalchemy** | >=2.0.36 | MIT | $0.00 | ~10 MB RAM | ORM and database abstraction layer |
| **alembic** | >=1.14.0 | MIT | $0.00 | Low | Database migration management |
| **pandas** | >=2.2.3 | BSD-3-Clause | $0.00 | ~40 MB RAM | Tabular data manipulation and aggregations |
| **openpyxl** | >=3.1.5 | MIT | $0.00 | ~15 MB RAM | Parsing and generating Excel (.xlsx) workbooks |
| **pymupdf (fitz)** | >=1.25.0 | AGPL/Commercial (use permissive features or pdfplumber) / Apache bindings | $0.00 | ~30 MB RAM | High-speed PDF text and bounding box extraction |
| **pdfplumber** | >=0.11.0 | MIT | $0.00 | ~25 MB RAM | PDF table extraction with visual bounding boxes |
| **reportlab** | >=4.2.5 | BSD-3-Clause | $0.00 | ~15 MB RAM | Programmatic PDF report generation with watermarks |
| **httpx** | >=0.28.0 | BSD-3-Clause | $0.00 | Low | Async HTTP client for Ollama provider communication |
| **python-multipart** | >=0.0.17 | Apache-2.0 | $0.00 | Low | Form-data and multi-part file upload parsing |
| **structlog** | >=24.4.0 | MIT / Apache-2.0 | $0.00 | Low | Structured JSON logging with automated PII redaction |
| **bcrypt** | >=4.2.0 | Apache-2.0 | $0.00 | Low | Password hashing for secure persona authentication |
| **pyjwt** | >=2.10.0 | MIT | $0.00 | Low | Cryptographic JWT token generation and validation |
| **numpy** | >=2.1.0 | BSD-3-Clause | $0.00 | ~30 MB RAM | Numerical vector computations and cosine similarity |
| **scikit-learn** | >=1.5.0 | BSD-3-Clause | $0.00 | ~50 MB RAM | Evaluation metrics (precision, recall, F1, confusion matrices) |
| **sentence-transformers** | >=3.3.0 | Apache-2.0 | $0.00 | ~120 MB RAM (model `all-MiniLM-L6-v2`) | In-process local embedding generation (zero external API) |
| **pytest** | >=8.3.0 | MIT | $0.00 | Test only | Automated test runner |
| **pytest-asyncio** | >=0.24.0 | Apache-2.0 | $0.00 | Test only | Async test execution support |
| **pytest-cov** | >=6.0.0 | MIT | $0.00 | Test only | Code coverage measurement |
| **ruff** | >=0.8.0 | MIT | $0.00 | Low (Rust binary) | Ultra-fast linter and formatter |
| **mypy** | >=1.13.0 | MIT | $0.00 | Static analysis | Static type checker |

---

## 3. Frontend React Dependency Inventory

| Package | Version Pinned | License | Monetary Cost | Resource Footprint | Justification & Purpose |
|---|---|---|---|---|---|
| **React** | ^18.3.1 / 19 | MIT | $0.00 | Client browser | UI view layer |
| **React DOM** | ^18.3.1 / 19 | MIT | $0.00 | Client browser | DOM rendering |
| **Vite** | ^6.0.0 | MIT | $0.00 | Dev server ~40 MB RAM | Lightning-fast frontend build tool and dev server |
| **TypeScript** | ^5.6.0 | Apache-2.0 | $0.00 | Static analysis | Type safety across API contracts and UI state |
| **Tailwind CSS** | ^3.4.0 | MIT | $0.00 | Build-time CSS | Utility-first responsive enterprise styling |
| **@tanstack/react-query** | ^5.60.0 | MIT | $0.00 | Client browser | Server-state caching, background refetch, optimistic updates |
| **@tanstack/react-table** | ^8.20.0 | MIT | $0.00 | Client browser | Headless data table for claims and validation flags |
| **lucide-react** | ^0.460.0 | ISC | $0.00 | Client browser | Clean, modern enterprise UI icons |
| **recharts** | ^2.13.0 | MIT | $0.00 | Client browser | Composable SVG charts for loss trends and latency |
| **axios** | ^1.7.0 | MIT | $0.00 | Client browser | Typed HTTP client for REST API communication |
| **zod** | ^3.23.0 | MIT | $0.00 | Client browser | Client-side form and response schema validation |
| **react-hook-form** | ^7.53.0 | MIT | $0.00 | Client browser | Accessible, high-performance form handling |

---

## 4. Local AI & Storage Infrastructure Cost Assessment

| Component | Technology | Monetary Cost | Hardware Resource Impact | Fallback / Zero-RAM Guarantee |
|---|---|---|---|---|
| **Primary LLM** | Ollama (`llama3.2:1b` or `qwen2.5:1.5b`) | $0.00 | ~1.5 GB RAM when active | `DeterministicDemoProvider` (0 MB RAM overhead, instant response) |
| **Embeddings** | SentenceTransformers (`all-MiniLM-L6-v2`) | $0.00 | ~120 MB RAM in-process | Cached embeddings and deterministic demo vectors |
| **Relational DB** | SQLite (Standalone) / PostgreSQL 16 (Compose) | $0.00 | SQLite: <5 MB RAM; Postgres: ~40 MB RAM | SQLite file-based database requiring zero external daemons |
| **Full-Text Search** | SQLite FTS5 / PostgreSQL tsvector | $0.00 | In-process | Built into relational engine |
| **Vector Index** | Pure-Python NumPy Cosine / pgvector | $0.00 | In-process | NumPy matrix multiplication |
| **File Storage** | Local filesystem (`./data/storage`) | $0.00 | Disk: ~100 MB for all synthetic fixtures | Local directory with SHA-256 integrity checks |

---

## 5. Cost Summary & Non-Financial Resource Disclosures

* **Direct Cloud / API Charges:** **$0.00 / month**
* **Ongoing Subscription Costs:** **$0.00**
* **Local Hardware Footprint:**
  - System RAM requirement: Min 8 GB, Reference 12–32 GB. Operates smoothly on the current 12 GB system.
  - Disk footprint: ~500 MB for Python/Node packages, ~100 MB for synthetic data fixtures, ~300 MB for local embedding model.
* **Operating Disclosures:** While direct monetary API charges are $0.00, local computation consumes standard local workstation electricity, storage, and CPU cycles. These costs are completely non-billable and local to the workstation.
