"""Evidence-grounded RAG search & AI Assistant service (local-first Ollama + optional Gemini)."""

from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any

import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..database import KnowledgeChunk
from .event_bus import event_bus

STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "in", "on", "at", "of", "for", "to",
    "and", "or", "with", "what", "which", "who", "how", "when", "where", "does", "do",
    "this", "that", "these", "those", "be", "by", "from", "as", "it", "its", "can",
}


def _tokenize(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in STOPWORDS and len(t) > 1]


def retrieve_evidence(db: Session, query: str, submission_id: str | None = None, top_k: int = 5) -> list[dict[str, Any]]:
    q_tokens = _tokenize(query)
    if not q_tokens:
        q_tokens = re.findall(r"[a-z0-9]+", query.lower())

    q_set = Counter(q_tokens)
    q_norm = math.sqrt(sum(v * v for v in q_set.values())) or 1.0

    q_obj = db.query(KnowledgeChunk)
    if submission_id:
        # Include both submission-specific chunks and global underwriting guideline chunks
        chunks = q_obj.filter((KnowledgeChunk.submission_id == submission_id) | (KnowledgeChunk.submission_id.is_(None))).all()
    else:
        chunks = q_obj.all()

    scored: list[tuple[float, KnowledgeChunk]] = []
    for chk in chunks:
        c_tokens = _tokenize(f"{chk.source_title} {chk.content}")
        if not c_tokens:
            continue
        c_counts = Counter(c_tokens)
        dot = sum(q_set[t] * c_counts[t] for t in q_set)
        if dot == 0:
            continue
        c_norm = math.sqrt(sum(v * v for v in c_counts.values())) or 1.0
        sim = dot / (q_norm * c_norm)
        # Boost submission-specific evidence when scoped
        if submission_id and chk.submission_id == submission_id:
            sim *= 1.25
        scored.append((round(min(0.99, sim), 4), chk))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    results = []
    for score, chk in scored[:top_k]:
        results.append(
            {
                "chunk_id": chk.id,
                "submission_id": chk.submission_id,
                "document_id": chk.document_id,
                "source_title": chk.source_title,
                "page_number": chk.page_number,
                "category": chk.category,
                "relevance_score": score,
                "excerpt": chk.content,
            }
        )
    return results


async def _try_ollama(prompt: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=0.45) as client:
            resp = await client.post(
                f"{settings.ollama_base_url}/api/generate",
                json={"model": settings.ollama_model, "prompt": prompt, "stream": False},
            )
            if resp.status_code == 200:
                data = resp.json()
                return data.get("response")
    except Exception:
        return None
    return None


async def answer_with_rag(db: Session, query: str, submission_id: str | None = None) -> dict[str, Any]:
    event_bus.publish_sync(
        "ai_question_submitted",
        "Genie",
        "thinking",
        "Genie is querying indexed submission documents and guidelines.",
        {"submission_id": submission_id},
    )

    citations = retrieve_evidence(db, query, submission_id=submission_id, top_k=4)

    if not citations:
        return {
            "answer": (
                "Insufficient indexed evidence was found to answer this question reliably. "
                "Per InsureIQ AI governance rules, I will not fabricate facts or coverage terms. "
                "Please upload or select a submission document, or refine your query."
            ),
            "confidence": 0.15,
            "uncertainty_note": "No matching source passages retrieved from the knowledge index.",
            "provider": "deterministic-rag-guardrail",
            "citations": [],
            "advisory_only": True,
        }

    event_bus.publish_sync(
        "evidence_retrieved",
        "Carpet",
        "discovering",
        f"Carpet retrieved {len(citations)} supporting source passage(s).",
        {"citation_count": len(citations)},
    )

    context_block = "\n\n".join(
        f"[Source {i + 1}: {c['source_title']}, Page {c['page_number']}]\n{c['excerpt']}"
        for i, c in enumerate(citations)
    )
    prompt = (
        "You are InsureIQ AI Assistant (advisory only). Answer ONLY using the cited sources below. "
        "State uncertainties clearly and cite [Source N]. Never approve, decline, or bind coverage.\n\n"
        f"Question: {query}\n\nSources:\n{context_block}"
    )

    llm_answer = None
    provider_used = "evidence-grounded-synthesizer"
    if settings.ai_provider == "ollama":
        llm_answer = await _try_ollama(prompt)
        if llm_answer:
            provider_used = f"ollama/{settings.ollama_model}"

    if not llm_answer:
        bullets = [
            f"- **[{c['source_title']} — p.{c['page_number']}]** (relevance {int(c['relevance_score'] * 100)}%): {c['excerpt'][:280].strip()}"
            for c in citations
        ]
        avg_rel = sum(c["relevance_score"] for c in citations) / len(citations)
        uncertainty = (
            "High evidence alignment across retrieved passages."
            if avg_rel >= 0.45
            else "Moderate lexical overlap—human verification of primary PDF pages is recommended."
        )
        llm_answer = (
            f"Based on the retrieved commercial insurance evidence for your query *\"{query}\"*:\n\n"
            + "\n".join(bullets)
            + f"\n\n**Governance & Uncertainty Note:** {uncertainty} Final underwriting decisions remain strictly human-authorized."
        )

    top_conf = round(min(0.95, max(0.35, citations[0]["relevance_score"] + 0.25)), 2)
    return {
        "answer": llm_answer,
        "confidence": top_conf,
        "uncertainty_note": "Grounded strictly in retrieved repository chunks; advisory assistance only.",
        "provider": provider_used,
        "citations": citations,
        "advisory_only": True,
    }
