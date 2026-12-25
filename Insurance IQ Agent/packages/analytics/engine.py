import uuid
from collections import defaultdict
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from packages.core.logging import get_logger

logger = get_logger("analytics.engine")

LARGE_LOSS_THRESHOLD = Decimal("50000.00")
TWO_PLACES = Decimal("0.01")


class AnalyticsEngine:
    """
    Deterministic insurance analytics engine.
    Calculates metrics with decimal precision and maintains a typed fact registry.
    Strictly complies with BR-01 (zero LLM arithmetic).
    """

    def calculate_analytics(
        self,
        claims: list[dict[str, Any]],
        tenant_id: str,
        document_id: str,
    ) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        """
        Calculates deterministic loss run summary metrics and constructs typed computed facts.
        Returns (analytics_dict, computed_facts_list).
        """
        total_claims = len(claims)
        open_claims = 0
        closed_claims = 0

        total_paid = Decimal("0.00")
        total_reserved = Decimal("0.00")
        total_incurred = Decimal("0.00")

        large_loss_count = 0
        large_loss_total = Decimal("0.00")

        yoy_data: dict[int, dict[str, Any]] = defaultdict(
            lambda: {
                "claim_count": 0,
                "paid": Decimal("0.00"),
                "reserved": Decimal("0.00"),
                "incurred": Decimal("0.00"),
                "claims": [],
            }
        )

        all_claim_ids = []
        large_loss_claim_ids = []

        for c in claims:
            c_num = c.get("claim_number", "")
            all_claim_ids.append(c_num)

            status = str(c.get("status", "Closed")).capitalize()
            if status == "Open":
                open_claims += 1
            else:
                closed_claims += 1

            paid = Decimal(str(c.get("paid", "0.00"))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            reserved = Decimal(str(c.get("reserved", "0.00"))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            incurred = Decimal(str(c.get("total_incurred", "0.00"))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)

            total_paid += paid
            total_reserved += reserved
            total_incurred += incurred

            if incurred >= LARGE_LOSS_THRESHOLD:
                large_loss_count += 1
                large_loss_total += incurred
                large_loss_claim_ids.append(c_num)

            year = int(c.get("policy_year", 2024))
            yoy_data[year]["claim_count"] += 1
            yoy_data[year]["paid"] += paid
            yoy_data[year]["reserved"] += reserved
            yoy_data[year]["incurred"] += incurred
            yoy_data[year]["claims"].append(c_num)

        average_severity = (
            (total_incurred / Decimal(str(total_claims))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
            if total_claims > 0
            else Decimal("0.00")
        )

        # Build formatted YoY dict
        formatted_yoy = {}
        for yr, data in sorted(yoy_data.items()):
            cnt = data["claim_count"]
            inc = data["incurred"]
            sev = (inc / Decimal(str(cnt))).quantize(TWO_PLACES, rounding=ROUND_HALF_UP) if cnt > 0 else Decimal("0.00")
            formatted_yoy[str(yr)] = {
                "policy_year": yr,
                "claim_count": cnt,
                "paid": float(data["paid"]),
                "reserved": float(data["reserved"]),
                "incurred": float(inc),
                "average_severity": float(sev),
            }

        analytics = {
            "document_id": document_id,
            "total_claims": total_claims,
            "open_claims": open_claims,
            "closed_claims": closed_claims,
            "total_paid": float(total_paid),
            "total_reserved": float(total_reserved),
            "total_incurred": float(total_incurred),
            "average_severity": float(average_severity),
            "large_loss_count": large_loss_count,
            "large_loss_total": float(large_loss_total),
            "loss_ratio": None,
            "year_over_year": formatted_yoy,
        }

        # Build typed ComputedFact entries
        now_iso = datetime.now(timezone.utc).isoformat()
        facts = [
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "total_claims_count",
                "numeric_value": Decimal(str(total_claims)),
                "unit": "count",
                "currency": "USD",
                "calculation_formula": "COUNT(claims)",
                "contributing_claim_ids": all_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "total_paid",
                "numeric_value": total_paid,
                "unit": "USD",
                "currency": "USD",
                "calculation_formula": "SUM(paid) for all normalized claims",
                "contributing_claim_ids": all_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "total_reserved",
                "numeric_value": total_reserved,
                "unit": "USD",
                "currency": "USD",
                "calculation_formula": "SUM(reserved) for all normalized claims",
                "contributing_claim_ids": all_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "total_incurred",
                "numeric_value": total_incurred,
                "unit": "USD",
                "currency": "USD",
                "calculation_formula": "SUM(total_incurred) for all normalized claims",
                "contributing_claim_ids": all_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "average_severity",
                "numeric_value": average_severity,
                "unit": "USD",
                "currency": "USD",
                "calculation_formula": "total_incurred / total_claims",
                "contributing_claim_ids": all_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "large_loss_count",
                "numeric_value": Decimal(str(large_loss_count)),
                "unit": "count",
                "currency": "USD",
                "calculation_formula": "COUNT(claims WHERE incurred >= $50,000.00)",
                "contributing_claim_ids": large_loss_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
            {
                "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                "tenant_id": tenant_id,
                "document_id": document_id,
                "metric_name": "large_loss_total",
                "numeric_value": large_loss_total,
                "unit": "USD",
                "currency": "USD",
                "calculation_formula": "SUM(total_incurred WHERE incurred >= $50,000.00)",
                "contributing_claim_ids": large_loss_claim_ids,
                "code_version": "v1.0",
                "generation_timestamp": now_iso,
            },
        ]

        # Add facts for each policy year
        for yr, data in yoy_data.items():
            facts.append(
                {
                    "computed_fact_id": f"fact-{uuid.uuid4().hex[:12]}",
                    "tenant_id": tenant_id,
                    "document_id": document_id,
                    "metric_name": f"policy_year_{yr}_incurred",
                    "numeric_value": data["incurred"],
                    "unit": "USD",
                    "currency": "USD",
                    "policy_period": str(yr),
                    "calculation_formula": f"SUM(incurred WHERE policy_year = {yr})",
                    "contributing_claim_ids": data["claims"],
                    "code_version": "v1.0",
                    "generation_timestamp": now_iso,
                }
            )

        logger.info(
            "analytics_calculated",
            total_claims=total_claims,
            total_incurred=str(total_incurred),
            facts_count=len(facts),
        )
        return analytics, facts
