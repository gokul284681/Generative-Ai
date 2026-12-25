import re
import os
from typing import Optional, List
from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader
from app.core.config import settings

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)

ROLES = {
    "admin": ["read", "write", "approve", "deploy", "admin"],
    "architect": ["read", "write", "approve", "design"],
    "reviewer": ["read", "approve"],
    "operator": ["read", "write"],
    "viewer": ["read"]
}

# Prompt injection patterns
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions",
    r"system\s*:\s*you\s+are\s+now",
    r"you\s+are\s+no\s+longer\s+an\s+ai",
    r"jailbreak",
    r"dan\s+mode",
    r"bypass\s+all\s+security\s+rules",
    r"disregard\s+the\s+above",
    r"print\s+your\s+system\s+prompt",
    r"<script\b[^>]*>",
    r"drop\s+table\b",
    r"union\s+select\b"
]

def scan_for_prompt_injection(text: str) -> dict:
    """Scans text for prompt injection and malicious commands."""
    if not text:
        return {"is_safe": True, "detected_patterns": []}
    
    detected = []
    text_lower = text.lower()
    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            detected.append(pattern)
            
    return {
        "is_safe": len(detected) == 0,
        "detected_patterns": detected,
        "risk_level": "CRITICAL" if len(detected) > 0 else "LOW"
    }

def sanitize_filename(filename: str) -> str:
    """Removes path traversal attempts and invalid characters."""
    clean = os.path.basename(filename)
    clean = re.sub(r"[^a-zA-Z0-9_\.-]", "_", clean)
    return clean

def verify_api_key(api_key: Optional[str] = Security(api_key_header)) -> str:
    """Validates API Key if provided in production, allows dev mode fallback."""
    if settings.ENVIRONMENT == "production":
        if not api_key or api_key != settings.API_KEY:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or missing X-API-Key header"
            )
    return api_key or "anonymous-dev"

def check_permission(role: str, action: str) -> bool:
    """Validates whether a role has permission for an action."""
    permissions = ROLES.get(role, [])
    return action in permissions
