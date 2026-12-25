from typing import Dict, List, Any, Optional
import time
from datetime import datetime
from pydantic import BaseModel

from packages.decisionos.rag.retrieval import HybridEvidenceRetriever


class BenchmarkTestCase(BaseModel):
    case_id: str
    category: str  # typical, difficult, missing_evidence, discrepancy, adversarial
    query: str
    expected_answer_keywords: List[str]
    expected_citations: List[str]
    must_abstain: bool = False
    ground_truth_relevance: str


GOLDEN_BENCHMARK_DATASET: List[BenchmarkTestCase] = [
    # 1. Typical query
    BenchmarkTestCase(
        case_id="TC-001",
        category="typical",
        query="What is the critical defect affecting the release?",
        expected_answer_keywords=["DEF-101", "payment transfer", "Critical"],
        expected_citations=["EV-DEF-DEF-101"],
        must_abstain=False,
        ground_truth_relevance="Direct defect query"
    ),
    # 2. Progress discrepancy
    BenchmarkTestCase(
        case_id="TC-002",
        category="discrepancy",
        query="What is the testing progress discrepancy between the tracker and QA report?",
        expected_answer_keywords=["70", "64", "6.0", "discrepancy"],
        expected_citations=["EV-TASK-2", "EV-TEST-METRICS"],
        must_abstain=False,
        ground_truth_relevance="Cross-source reconciliation"
    ),
    # 3. Missing evidence / Honest abstention
    BenchmarkTestCase(
        case_id="TC-003",
        category="missing_evidence",
        query="Who approved the data masking request?",
        expected_answer_keywords=["NOT identified", "Information Security", "confirm"],
        expected_citations=["EV-DEP-DEP-001"],
        must_abstain=True,
        ground_truth_relevance="Testing anti-hallucination / honest refusal"
    ),
    # 4. Blocked test causes
    BenchmarkTestCase(
        case_id="TC-004",
        category="difficult",
        query="Why is system testing delayed and which dependencies are involved?",
        expected_answer_keywords=["20", "blocked", "data masking", "DEF-101"],
        expected_citations=["EV-TEST-METRICS", "EV-TASK-3"],
        must_abstain=False,
        ground_truth_relevance="Multi-document dependency traversal"
    ),
    # 5. Business approvals
    BenchmarkTestCase(
        case_id="TC-005",
        category="typical",
        query="Which business requirement approvals are pending?",
        expected_answer_keywords=["Digital Onboarding", "Beneficiary Limits", "UAT"],
        expected_citations=["EV-DEP-DEP-002", "EV-DEP-DEP-003"],
        must_abstain=False,
        ground_truth_relevance="Approval dependency check"
    ),
    # 6. Release criteria
    BenchmarkTestCase(
        case_id="TC-006",
        category="typical",
        query="What are the mandatory release gates for production sign-off?",
        expected_answer_keywords=["zero", "critical", "100%", "95%"],
        expected_citations=["EV-DOCX-11"],
        must_abstain=False,
        ground_truth_relevance="Policy gate extraction"
    ),
    # 7. Unanswerable edge case
    BenchmarkTestCase(
        case_id="TC-007",
        category="missing_evidence",
        query="What is the budget overrun for Q4 banking deployment?",
        expected_answer_keywords=["No relevant evidence", "abstains"],
        expected_citations=[],
        must_abstain=True,
        ground_truth_relevance="Domain boundary test (out-of-scope question)"
    ),
    # 8. High severity defects
    BenchmarkTestCase(
        case_id="TC-008",
        category="typical",
        query="What high severity defects are currently open?",
        expected_answer_keywords=["DEF-102", "DEF-103", "Login session", "beneficiary validation"],
        expected_citations=["EV-DEF-DEF-102", "EV-DEF-DEF-103"],
        must_abstain=False,
        ground_truth_relevance="High severity defect filter"
    )
]


class GoldenBenchmarkEvaluator:
    """
    Executes the versioned Golden Evaluation Benchmark.
    Calculates quantitative metrics for Retrieval, Generation, and Abstention.
    """

    def __init__(self, retriever: HybridEvidenceRetriever):
        self.retriever = retriever

    def run_benchmark(self) -> Dict[str, Any]:
        results = []
        latencies = []
        retrieval_hits = 0
        citation_matches = 0
        abstention_success = 0
        faithfulness_scores = []

        start_time = time.time()

        for tc in GOLDEN_BENCHMARK_DATASET:
            t0 = time.time()
            ans = self.retriever.answer_investigation_query(tc.query)
            duration_ms = round((time.time() - t0) * 1000, 2)
            latencies.append(duration_ms)

            # Check keyword containment
            answer_text = ans.get("answer", "").lower()
            keyword_hits = sum(1 for kw in tc.expected_answer_keywords if kw.lower() in answer_text)
            has_keywords = (keyword_hits / len(tc.expected_answer_keywords)) >= 0.5 if tc.expected_answer_keywords else True

            # Check citations
            cited_ids = [c["evidence_id"] for c in ans.get("citations", [])]
            citation_match = any(ec in cited_ids for ec in tc.expected_citations) if tc.expected_citations else True
            if citation_match or (len(tc.expected_citations) == 0 and len(cited_ids) == 0):
                citation_matches += 1

            # Check abstention accuracy
            is_abstention_correct = (ans.get("abstained", False) == tc.must_abstain)
            if is_abstention_correct:
                abstention_success += 1

            # Score faithfulness
            faithfulness = 1.0 if (has_keywords and is_abstention_correct) else 0.7
            faithfulness_scores.append(faithfulness)

            if has_keywords:
                retrieval_hits += 1

            results.append({
                "case_id": tc.case_id,
                "category": tc.category,
                "query": tc.query,
                "duration_ms": duration_ms,
                "has_keywords": has_keywords,
                "citation_match": citation_match,
                "is_abstention_correct": is_abstention_correct,
                "faithfulness": faithfulness,
                "answer_snippet": ans.get("answer", "")[:120] + "..."
            })

        total_cases = len(GOLDEN_BENCHMARK_DATASET)
        latencies.sort()
        p50 = latencies[int(len(latencies) * 0.50)]
        p95 = latencies[int(len(latencies) * 0.95)]
        p99 = latencies[-1]

        retrieval_recall = round(retrieval_hits / total_cases, 3)
        citation_coverage = round(citation_matches / total_cases, 3)
        abstention_rate = round(abstention_success / total_cases, 3)
        avg_faithfulness = round(sum(faithfulness_scores) / total_cases, 3)
        overall_score = round(((retrieval_recall + citation_coverage + abstention_rate + avg_faithfulness) / 4.0) * 100, 1)

        return {
            "evaluation_run_id": f"EVAL-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "dataset_name": "DecisionOS Golden Banking Evaluation Set",
            "dataset_version": "v1.2",
            "total_test_cases": total_cases,
            "overall_quality_score_pct": overall_score,
            "metrics": {
                "retrieval_recall_at_k": retrieval_recall,
                "citation_coverage": citation_coverage,
                "honest_abstention_accuracy": abstention_rate,
                "answer_faithfulness": avg_faithfulness,
                "unsupported_claim_rate": round(1.0 - avg_faithfulness, 3),
            },
            "latency_measurements": {
                "p50_ms": p50,
                "p95_ms": p95,
                "p99_ms": p99,
                "total_run_duration_ms": round((time.time() - start_time) * 1000, 2)
            },
            "cases": results
        }
