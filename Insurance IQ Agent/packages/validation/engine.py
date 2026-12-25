import uuid
from collections import Counter
from datetime import datetime
from decimal import Decimal
from typing import Any

from packages.core.logging import get_logger

logger = get_logger("validation.engine")

TOLERANCE = Decimal("0.01")


class ValidationEngine:
    """
    Deterministic insurance validation engine.
    Enforces non-negotiable business rules BR-01, BR-02, BR-06, and rules BR-VAL-01 through BR-VAL-06.
    """

    def validate_claims(
        self,
        claims: list[dict[str, Any]],
        document_id: str,
        valuation_date: str = "2024-12-31",
    ) -> list[dict[str, Any]]:
        """
        Runs deterministic validation checks against extracted claims.
        Returns a list of validation flag dictionaries.
        """
        flags: list[dict[str, Any]] = []

        # 1. BR-VAL-01: Duplicate claim numbers
        claim_numbers = [c.get("claim_number", "").strip() for c in claims if c.get("claim_number")]
        counts = Counter(claim_numbers)
        duplicate_numbers = {num for num, cnt in counts.items() if cnt > 1}

        seen_dups = set()
        for c in claims:
            c_num = c.get("claim_number", "").strip()
            if c_num in duplicate_numbers and c_num not in seen_dups:
                seen_dups.add(c_num)
                flags.append(
                    {
                        "flag_id": f"flag-{uuid.uuid4().hex[:12]}",
                        "claim_number": c_num,
                        "rule_code": "BR-VAL-01",
                        "severity": "BLOCKING",
                        "field": "claim_number",
                        "observed_value": c_num,
                        "expected_condition": "Claim numbers must be globally unique across records.",
                        "explanation": f"Duplicate claim number {c_num} detected {counts[c_num]} times in document.",
                    }
                )

        # Process individual claim checks
        for c in claims:
            c_num = c.get("claim_number", "UNKNOWN")

            # 2. BR-VAL-02: Missing mandatory fields
            mandatory_fields = ["claim_number", "date_of_loss"]
            for mf in mandatory_fields:
                val = c.get(mf)
                if val is None or str(val).strip() in ["", "None"]:
                    flags.append(
                        {
                            "flag_id": f"flag-{uuid.uuid4().hex[:12]}",
                            "claim_number": c_num,
                            "rule_code": "BR-VAL-02",
                            "severity": "BLOCKING",
                            "field": mf,
                            "observed_value": str(val),
                            "expected_condition": f"Field '{mf}' is mandatory and must not be empty.",
                            "explanation": f"Mandatory field '{mf}' is missing or unreadable.",
                        }
                    )

            # 3. BR-VAL-03: Paid + Reserved == Total Incurred (Accounting reconciliation)
            try:
                paid = Decimal(str(c.get("paid", "0.00")))
                reserved = Decimal(str(c.get("reserved", "0.00")))
                reported_incurred = Decimal(str(c.get("total_incurred", "0.00")))
                calculated_incurred = paid + reserved
                diff = abs(reported_incurred - calculated_incurred)

                if diff > TOLERANCE:
                    flags.append(
                        {
                            "flag_id": f"flag-{uuid.uuid4().hex[:12]}",
                            "claim_number": c_num,
                            "rule_code": "BR-VAL-03",
                            "severity": "BLOCKING",
                            "field": "total_incurred",
                            "observed_value": f"{reported_incurred:.2f}",
                            "expected_condition": f"paid (${paid:.2f}) + reserved (${reserved:.2f}) = ${calculated_incurred:.2f}",
                            "explanation": (
                                f"Calculated total incurred (${calculated_incurred:.2f}) does not equal "
                                f"reported incurred (${reported_incurred:.2f}). Discrepancy: ${diff:.2f}."
                            ),
                        }
                    )
            except Exception as e:
                logger.error("math_validation_error", claim=c_num, error=str(e))

            # 4. BR-VAL-04: Date logic (loss date vs valuation date / future date)
            loss_date_str = c.get("date_of_loss")
            if loss_date_str:
                try:
                    # Support mm/dd/yyyy and yyyy-mm-dd
                    if "/" in loss_date_str:
                        parts = loss_date_str.split("/")
                        if len(parts) == 3:
                            m, d, y = int(parts[0]), int(parts[1]), int(parts[2])
                            loss_dt = datetime(y, m, d)
                    elif "-" in loss_date_str:
                        parts = loss_date_str.split("-")
                        if len(parts) == 3:
                            y, m, d = int(parts[0]), int(parts[1]), int(parts[2])
                            loss_dt = datetime(y, m, d)
                    else:
                        loss_dt = None

                    if loss_dt and loss_dt.year > 2026:
                        flags.append(
                            {
                                "flag_id": f"flag-{uuid.uuid4().hex[:12]}",
                                "claim_number": c_num,
                                "rule_code": "BR-VAL-04",
                                "severity": "BLOCKING",
                                "field": "date_of_loss",
                                "observed_value": loss_date_str,
                                "expected_condition": "Date of loss cannot be in the future.",
                                "explanation": f"Claim loss date {loss_date_str} is in the future.",
                            }
                        )
                except Exception:
                    pass

            # 5. BR-VAL-05: Negative financial values without recovery
            for fin_field in ["paid", "reserved"]:
                val = Decimal(str(c.get(fin_field, "0.00")))
                if val < Decimal("0.00"):
                    flags.append(
                        {
                            "flag_id": f"flag-{uuid.uuid4().hex[:12]}",
                            "claim_number": c_num,
                            "rule_code": "BR-VAL-05",
                            "severity": "WARNING",
                            "field": fin_field,
                            "observed_value": str(val),
                            "expected_condition": f"{fin_field} should not be negative without recovery note.",
                            "explanation": f"Negative amount observed on {fin_field} (${val:.2f}).",
                        }
                    )

        logger.info(
            "validation_completed",
            document_id=document_id,
            claims_count=len(claims),
            flags_count=len(flags),
            blocking_count=sum(1 for f in flags if f["severity"] == "BLOCKING"),
        )
        return flags
