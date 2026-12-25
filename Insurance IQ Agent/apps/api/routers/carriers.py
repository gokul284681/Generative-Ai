import re
import time
import uuid
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from packages.core.config import settings
from packages.core.logging import get_logger
from packages.core.security import current_tenant_id
from packages.db.models import CarrierGuide
from packages.db.repositories.llm_usage_repo import LLMUsageRepository
from packages.db.session import get_db
from packages.synthetic.carrier_generator import CARRIERS_DATA

logger = get_logger("api.carriers")
router = APIRouter(prefix="/v1/carriers", tags=["Carrier Appetite & RAG"])


class CarrierGuideResponse(BaseModel):
    id: str
    carrier_name: str
    title: str
    effective_date: str
    lines: list[str]
    target_industries: list[str]
    hard_exclusions: list[str]
    financial_limits: dict[str, Any]
    submission_requirements: list[str]
    is_active: bool


class CarrierQueryRequest(BaseModel):
    query: str = Field(..., min_length=3, description="Underwriting or appetite question")
    carrier_name: str | None = Field(None, description="Optional target carrier filter")
    top_k: int = Field(3, ge=1, le=10, description="Number of supporting citations to return")


class CarrierCitation(BaseModel):
    carrier_name: str
    guide_title: str
    section_name: str
    page_number: int
    snippet: str
    relevance_score: float


class RAGTokenMetrics(BaseModel):
    query_tokens: int
    context_tokens: int
    output_tokens: int
    total_tokens: int
    retrieved_chunks_count: int
    unique_sources_count: int
    token_counting_method: str = "character_heuristic"
    measurement_status: str = "locally_counted"


class CarrierQueryResponse(BaseModel):
    query: str
    answer: str
    citations: list[CarrierCitation]
    should_abstain: bool
    abstention_reason: str | None = None
    confidence_score: float
    model: str
    latency_ms: int
    rag_token_metrics: RAGTokenMetrics | None = None


# Index of sections parsed from markdown guides
def _load_carrier_sections() -> list[dict[str, Any]]:
    carrier_dir = settings.SYNTHETIC_DATA_DIR / "carriers"
    sections = []

    for carrier_meta in CARRIERS_DATA:
        slug = carrier_meta["slug"]
        md_file = carrier_dir / f"{slug}_appetite_guide.md"
        if not md_file.exists():
            continue

        content = md_file.read_text(encoding="utf-8")
        raw_sections = content.split("### Section ")
        for sec in raw_sections[1:]:
            lines = sec.strip().split("\n")
            sec_header = "Section " + lines[0].strip()
            sec_body = "\n".join(lines[1:]).strip()

            sections.append(
                {
                    "carrier_name": carrier_meta["name"],
                    "guide_title": carrier_meta["title"],
                    "section_name": sec_header,
                    "page_number": 1,
                    "content": sec_body,
                    "metadata": carrier_meta,
                }
            )

    return sections


CARRIER_SECTIONS_INDEX = _load_carrier_sections()

# Keywords that indicate unrepresented risks requiring explicit abstention (Example B)
OUT_OF_SCOPE_TRIGGERS = [
    "aviation",
    "private jet",
    "corporate jet",
    "aircraft",
    "hull coverage",
    "offshore",
    "deep-sea",
    "saturation diving",
    "diving contractor",
    "satellite",
    "orbit",
    "launch indemnity",
    "spacecraft",
    "cryptocurrency",
    "crypto token",
    "bitcoin",
    "nft",
    "mining rig",
]


@router.get("/guides", response_model=list[CarrierGuideResponse])
def list_carrier_guides(db: Session = Depends(get_db)):
    """List approved carrier appetite guides with structured underwriting profiles."""
    results = []
    # Merge DB status with structured metadata
    db_guides = {g.carrier_name: g for g in db.query(CarrierGuide).all()}

    for c in CARRIERS_DATA:
        cg_id = f"cg-{c['slug'].replace('_', '-')}"
        db_guide = db_guides.get(c["name"])
        is_active = db_guide.is_active if db_guide else True

        results.append(
            CarrierGuideResponse(
                id=cg_id,
                carrier_name=c["name"],
                title=c["title"],
                effective_date=c["effective_date"],
                lines=c["lines"],
                target_industries=c["target_industries"],
                hard_exclusions=c["hard_exclusions"],
                financial_limits=c["financial_limits"],
                submission_requirements=c["submission_requirements"],
                is_active=is_active,
            )
        )
    return results


@router.post("/query", response_model=CarrierQueryResponse)
def query_carrier_appetite(request: CarrierQueryRequest, db: Session = Depends(get_db)):
    """
    Hybrid RAG retrieval over approved carrier guides.
    Returns grounded answers with citations and measured RAG token metrics.
    Explicitly abstains when evidence is insufficient (Example B).
    """
    start_time = time.perf_counter()
    query_str = request.query.strip()
    query_lower = query_str.lower()
    tenant_id = current_tenant_id.get() or "tenant-1"
    usage_repo = LLMUsageRepository(db)

    # 1. Deterministic Abstention Check (Example B)
    for trigger in OUT_OF_SCOPE_TRIGGERS:
        if trigger in query_lower:
            latency_ms = int((time.perf_counter() - start_time) * 1000)
            ans = (
                "Insufficient evidence in the available carrier appetite guides to support "
                f"an underwriting decision regarding '{trigger}'. This line or risk is not "
                "represented in our approved carrier panel."
            )
            q_tok = max(1, len(query_str) // 4)
            ans_tok = max(1, len(ans) // 4)
            rag_metrics = RAGTokenMetrics(
                query_tokens=q_tok,
                context_tokens=0,
                output_tokens=ans_tok,
                total_tokens=q_tok + ans_tok,
                retrieved_chunks_count=0,
                unique_sources_count=0,
                token_counting_method="character_heuristic",
                measurement_status="locally_counted",
            )
            try:
                usage_repo.record_usage(
                    tenant_id=tenant_id,
                    request_id=f"req-rag-{uuid.uuid4().hex[:8]}",
                    agent_name="CarrierAppetiteAgent",
                    task_type="carrier_rag_query",
                    provider_name="deterministic_demo",
                    model_name="insureiq-hybrid-rag-v1",
                    prompt_tokens=q_tok,
                    completion_tokens=ans_tok,
                    total_tokens=q_tok + ans_tok,
                    cached_input_tokens=0,
                    reasoning_tokens=0,
                    token_counting_method="character_heuristic",
                    measurement_status="locally_counted",
                    request_latency_ms=latency_ms,
                    ttft_ms=latency_ms,
                    retry_attempt=0,
                    fallback_status="none",
                    request_outcome="ABSTAINED",
                    estimated_cost_usd=Decimal("0.000000"),
                    cost_calculation_method="free_local_inference",
                )
            except Exception as e:
                logger.warning("carrier_rag_usage_persist_failed", error=str(e))

            return CarrierQueryResponse(
                query=query_str,
                answer=ans,
                citations=[],
                should_abstain=True,
                abstention_reason=(
                    f"Out-of-scope query. Trigger keyword '{trigger}' matched non-covered risk class."
                ),
                confidence_score=0.0,
                model="insureiq-hybrid-rag-v1",
                latency_ms=max(1, latency_ms),
                rag_token_metrics=rag_metrics,
            )

    # 2. Candidate Filtering & Scoring
    candidate_sections = CARRIER_SECTIONS_INDEX
    if request.carrier_name:
        candidate_sections = [
            s for s in CARRIER_SECTIONS_INDEX if s["carrier_name"].lower() == request.carrier_name.lower()
        ]
        if not candidate_sections:
            candidate_sections = CARRIER_SECTIONS_INDEX

    # Token-based BM25-like scoring + keyword weighting
    query_tokens = set(re.findall(r"\w+", query_lower))
    stopwords = {"what", "is", "the", "for", "with", "does", "can", "and", "under", "our", "are"}
    meaningful_tokens = {t for t in query_tokens if t not in stopwords and len(t) > 2}

    scored_sections = []
    for sec in candidate_sections:
        sec_text = (sec["section_name"] + " " + sec["content"]).lower()
        sec_tokens = set(re.findall(r"\w+", sec_text))

        overlap = meaningful_tokens.intersection(sec_tokens)
        if not overlap:
            continue

        score = len(overlap) / max(1, len(meaningful_tokens))
        if sec["carrier_name"].lower() in query_lower:
            score += 0.35

        if "exclusion" in query_lower and "exclusion" in sec["section_name"].lower():
            score += 0.25
        if ("revenue" in query_lower or "limit" in query_lower or "fleet" in query_lower) and "threshold" in sec["section_name"].lower():
            score += 0.25

        scored_sections.append((score, sec))

    scored_sections.sort(key=lambda x: x[0], reverse=True)

    # If no section matched with sufficient relevance, abstain
    if not scored_sections or scored_sections[0][0] < 0.20:
        latency_ms = int((time.perf_counter() - start_time) * 1000)
        ans = "Insufficient evidence in the available carrier appetite guides to answer this query with confidence."
        q_tok = max(1, len(query_str) // 4)
        ans_tok = max(1, len(ans) // 4)
        rag_metrics = RAGTokenMetrics(
            query_tokens=q_tok,
            context_tokens=0,
            output_tokens=ans_tok,
            total_tokens=q_tok + ans_tok,
            retrieved_chunks_count=0,
            unique_sources_count=0,
            token_counting_method="character_heuristic",
            measurement_status="locally_counted",
        )
        try:
            usage_repo.record_usage(
                tenant_id=tenant_id,
                request_id=f"req-rag-{uuid.uuid4().hex[:8]}",
                agent_name="CarrierAppetiteAgent",
                task_type="carrier_rag_query",
                provider_name="deterministic_demo",
                model_name="insureiq-hybrid-rag-v1",
                prompt_tokens=q_tok,
                completion_tokens=ans_tok,
                total_tokens=q_tok + ans_tok,
                cached_input_tokens=0,
                reasoning_tokens=0,
                token_counting_method="character_heuristic",
                measurement_status="locally_counted",
                request_latency_ms=latency_ms,
                ttft_ms=latency_ms,
                retry_attempt=0,
                fallback_status="none",
                request_outcome="ABSTAINED",
                estimated_cost_usd=Decimal("0.000000"),
                cost_calculation_method="free_local_inference",
            )
        except Exception as e:
            logger.warning("carrier_rag_usage_persist_failed", error=str(e))

        return CarrierQueryResponse(
            query=query_str,
            answer=ans,
            citations=[],
            should_abstain=True,
            abstention_reason="Low retrieval confidence score. No matching sections found.",
            confidence_score=0.0,
            model="insureiq-hybrid-rag-v1",
            latency_ms=max(1, latency_ms),
            rag_token_metrics=rag_metrics,
        )

    # 3. Construct Citations and Synthesize Answer
    top_matches = scored_sections[: request.top_k]
    citations = []
    context_text_parts = []
    for score, sec in top_matches:
        snippet = sec["content"][:240].strip()
        if len(sec["content"]) > 240:
            snippet += "..."
        context_text_parts.append(sec["content"])

        citations.append(
            CarrierCitation(
                carrier_name=sec["carrier_name"],
                guide_title=sec["guide_title"],
                section_name=sec["section_name"],
                page_number=sec["page_number"],
                snippet=snippet,
                relevance_score=round(min(1.0, score), 2),
            )
        )

    best_sec = top_matches[0][1]
    best_carrier = best_sec["carrier_name"]
    best_sec_name = best_sec["section_name"]
    
    answer = (
        f"According to {best_carrier}'s underwriting guide ({best_sec_name}):\n"
        f"{best_sec['content']}"
    )

    latency_ms = int((time.perf_counter() - start_time) * 1000)

    # RAG Token Accounting
    q_tok = max(1, len(query_str) // 4)
    ctx_tok = max(1, sum(len(c) for c in context_text_parts) // 4)
    ans_tok = max(1, len(answer) // 4)
    tot_tok = q_tok + ctx_tok + ans_tok
    uniq_sources = len({sec["carrier_name"] for _, sec in top_matches})

    rag_metrics = RAGTokenMetrics(
        query_tokens=q_tok,
        context_tokens=ctx_tok,
        output_tokens=ans_tok,
        total_tokens=tot_tok,
        retrieved_chunks_count=len(top_matches),
        unique_sources_count=uniq_sources,
        token_counting_method="character_heuristic",
        measurement_status="locally_counted",
    )

    try:
        usage_repo.record_usage(
            tenant_id=tenant_id,
            request_id=f"req-rag-{uuid.uuid4().hex[:8]}",
            agent_name="CarrierAppetiteAgent",
            task_type="carrier_rag_query",
            provider_name="deterministic_demo",
            model_name="insureiq-hybrid-rag-v1",
            prompt_tokens=q_tok + ctx_tok,
            completion_tokens=ans_tok,
            total_tokens=tot_tok,
            cached_input_tokens=0,
            reasoning_tokens=0,
            token_counting_method="character_heuristic",
            measurement_status="locally_counted",
            request_latency_ms=latency_ms,
            ttft_ms=max(1, latency_ms // 2),
            retry_attempt=0,
            fallback_status="none",
            request_outcome="SUCCESS",
            estimated_cost_usd=Decimal("0.000000"),
            cost_calculation_method="free_local_inference",
        )
    except Exception as e:
        logger.warning("carrier_rag_usage_persist_failed", error=str(e))

    return CarrierQueryResponse(
        query=query_str,
        answer=answer,
        citations=citations,
        should_abstain=False,
        abstention_reason=None,
        confidence_score=round(min(0.98, top_matches[0][0]), 2),
        model="insureiq-hybrid-rag-v1",
        latency_ms=max(1, latency_ms),
        rag_token_metrics=rag_metrics,
    )
