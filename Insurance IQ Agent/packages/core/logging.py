import logging
import re
import sys
from typing import Any

import structlog

# Regex patterns for synthetic PII / sensitive data redaction
SSN_PATTERN = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b")
PHONE_PATTERN = re.compile(r"\b(?:\+?1[-. ]?)?\(?\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}\b")
CARD_PATTERN = re.compile(r"\b(?:\d{4}[- ]?){3}\d{4}\b")


def redact_pii_string(value: str) -> str:
    if not isinstance(value, str):
        return value
    val = SSN_PATTERN.sub("[REDACTED_SSN]", value)
    val = EMAIL_PATTERN.sub("[REDACTED_EMAIL]", val)
    val = PHONE_PATTERN.sub("[REDACTED_PHONE]", val)
    val = CARD_PATTERN.sub("[REDACTED_CARD]", val)
    return val


def pii_redaction_processor(
    logger: Any, method_name: str, event_dict: dict[str, Any]
) -> dict[str, Any]:
    """Recursively scrub sensitive PII strings from log event dictionaries."""

    def _scrub(item: Any) -> Any:
        if isinstance(item, str):
            return redact_pii_string(item)
        if isinstance(item, dict):
            return {k: _scrub(v) for k, v in item.items()}
        if isinstance(item, list):
            return [_scrub(v) for v in item]
        return item

    return _scrub(event_dict)


def setup_logging(level: str = "INFO") -> None:
    """Configure structured JSON logging for the application."""
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=getattr(logging, level.upper(), logging.INFO),
    )

    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            pii_redaction_processor,
            structlog.processors.JSONRenderer(),
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )


def get_logger(name: str | None = None) -> structlog.stdlib.BoundLogger:
    return structlog.get_logger(name or "insureiq")
