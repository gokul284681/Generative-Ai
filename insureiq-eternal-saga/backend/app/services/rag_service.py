from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.agents.providers import ai_router
from app.models.domain import KnowledgeChunk, KnowledgeSource

TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> List[str]:
    return [t for t in TOKEN_RE.findall(text.lower()) if len(t) > 1]


def _score_chunk(query_tokens: List[str], chunk_text: str) -> float:
    if not query_tokens:
        return 0.0
    chunk_tokens = _tokenize(chunk_text)
    if not chunk_tokens:
        return 0.0
    q_counts = Counter(query_tokens)
    c_counts = Counter(chunk_tokens)
    overlap = set(q_counts) & set(c_counts)
    if not overlap:
        return 0.0
    dot = sum(q_counts[t] * c_counts[t] for t in overlap)
    q_norm = math.sqrt(sum(v * v for v in q_counts.values()))
    c_norm = math.sqrt(sum(v * v for v in c_counts.values()))
    cosine = dot / (q_norm * c_norm) if q_norm and c_norm else 0.0
    coverage_bonus = len(overlap) / max(1, len(set(query_tokens)))
    return round(0.65 * cosine + 0.35 * coverage_bonus, 4)


async def query_knowledge_archive(
    db: Session,
    *,
    tenant_id: str,
    user_role: str,
    query: str,
    top_k: int = 5,
    document_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Permission-aware RAG retrieval returning strictly verified citations or explicit absence."""
    sources = db.query(KnowledgeSource).filter(KnowledgeSource.tenant_id == tenant_id).all()
    allowed_source_ids = {
        s.id
        for s in sources
        if user_role.lower() == "admin"
        or user_role.lower() in {r.lower() for r in (s.allowed_roles_json or [])}
    }
    source_map = {s.id: s for s in sources}

    if not allowed_source_ids:
        return {
            "answer": "No authorized knowledge sources are accessible for your role.",
            "evidence_found": False,
            "citations": [],
            "diagnostics": {"chunks_scanned": 0, "authorized_sources": 0, "provider": "deterministic_rag"},
        }

    q = db.query(KnowledgeChunk).filter(
        KnowledgeChunk.tenant_id == tenant_id,
        KnowledgeChunk.source_id.in_(allowed_source_ids),
    )
    if document_id:
        q = q.filter(KnowledgeChunk.document_id == document_id)
    chunks = q.all()

    q_tokens = _tokenize(query)
    scored = []
    for ch in chunks:
        score = _score_chunk(q_tokens, ch.content)
        if score >= 0.08:
            scored.append((score, ch))
    scored.sort(key=lambda item: item[0], reverse=True)
    top_hits = scored[:top_k]

    if not top_hits:
        return {
            "answer": "Evidence could not be found in the authorized INSUREIQ knowledge archive for this query. Try broadening your terms or uploading the supporting document.",
            "evidence_found": False,
            "citations": [],
            "diagnostics": {
                "chunks_scanned": len(chunks),
                "authorized_sources": len(allowed_source_ids),
                "matched_chunks": 0,
                "provider": "deterministic_rag",
            },
        }

    citations = []
    context_blocks = []
    for score, ch in top_hits:
        src = source_map.get(ch.source_id)
        snippet = ch.content.strip()[:420]
        citations.append({
            "chunk_id": ch.id,
            "source_id": ch.source_id,
            "source_title": src.title if src else "Unknown Source",
            "source_type": src.source_type if src else "document",
            "document_id": ch.document_id,
            "page_number": ch.page_number,
            "score": score,
            "snippet": snippet,
        })
        context_blocks.append(f"[{src.title if src else 'Source'} p.{ch.page_number}]: {snippet}")

    prompt = (
        "Answer the commercial insurance question using ONLY the cited context below. "
        "Cite source titles and page numbers. Never fabricate facts.\n\n"
        f"Question: {query}\n\nContext:\n" + "\n".join(context_blocks)
    )
    llm_res = await ai_router.generate(prompt, timeout_seconds=5)

    if llm_res.text:
        answer = llm_res.text.strip()
    else:
        summary_lines = [
            f"- **{c['source_title']}** (Page {c['page_number']}, relevance {c['score']:.2f}): {c['snippet'][:220]}..."
            for c in citations[:3]
        ]
        answer = (
            "Grounded evidence retrieved from the authorized Jambavan Knowledge Archive:\n\n"
            + "\n".join(summary_lines)
        )

    return {
        "answer": answer,
        "evidence_found": True,
        "citations": citations,
        "diagnostics": {
            "chunks_scanned": len(chunks),
            "authorized_sources": len(allowed_source_ids),
            "matched_chunks": len(top_hits),
            "provider": llm_res.provider,
            "model": llm_res.model,
            "is_fallback": llm_res.is_fallback,
        },
    }
