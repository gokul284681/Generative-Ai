import re
import os
from pathlib import Path
from typing import Dict, List, Any, Optional
from datetime import datetime


class UserRole:
    VIEWER = "Viewer"
    ANALYST = "Business Analyst"
    PROJECT_MANAGER = "Project Manager"
    DELIVERY_DIRECTOR = "Delivery Director"
    ADMIN = "Admin"


ROLE_PERMISSIONS: Dict[str, List[str]] = {
    UserRole.VIEWER: ["read_overview", "read_data", "run_investigation"],
    UserRole.ANALYST: ["read_overview", "read_data", "run_investigation", "export_brief"],
    UserRole.PROJECT_MANAGER: ["read_overview", "read_data", "run_investigation", "approve_action", "export_brief"],
    UserRole.DELIVERY_DIRECTOR: ["read_overview", "read_data", "run_investigation", "approve_action", "export_brief", "manage_policy"],
    UserRole.ADMIN: ["read_overview", "read_data", "run_investigation", "approve_action", "export_brief", "manage_policy", "backup_restore"]
}


class SecurityService:
    """
    Security and Access Control Service for DecisionOS AI.
    Implements Role-Based Access Control (RBAC), Path Traversal Prevention,
    File Validation, and Spreadsheet Formula Injection Sanitization.
    """

    ALLOWED_EXTENSIONS = {".xlsx", ".docx", ".csv", ".txt", ".json"}
    MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB

    def check_permission(self, role: str, required_permission: str) -> bool:
        """Enforces server-side authorization check."""
        perms = ROLE_PERMISSIONS.get(role, ROLE_PERMISSIONS[UserRole.VIEWER])
        return required_permission in perms

    def sanitize_filename(self, filename: str) -> str:
        """Prevents path traversal and unsafe character injection."""
        # Strip path characters
        base = os.path.basename(filename)
        # Remove any null bytes or path separators
        clean = re.sub(r"[^\w\.\-\_]", "_", base)
        return clean

    def validate_upload(self, filename: str, file_size_bytes: int) -> Dict[str, Any]:
        """Validates file extension and size constraints."""
        ext = Path(filename).suffix.lower()
        if ext not in self.ALLOWED_EXTENSIONS:
            return {
                "valid": False,
                "error": f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(self.ALLOWED_EXTENSIONS))}"
            }

        if file_size_bytes > self.MAX_FILE_SIZE_BYTES:
            return {
                "valid": False,
                "error": f"File size ({round(file_size_bytes / (1024*1024), 2)}MB) exceeds limit of 25MB."
            }

        return {"valid": True, "error": None}

    def sanitize_formula_injection(self, value: Any) -> Any:
        """
        Protects against CSV / Excel Formula Injection (CSV Injection / DDE).
        Prefixes a single quote if string begins with '=', '+', '-', '@', '\t', '\r'.
        """
        if isinstance(value, str):
            stripped = value.strip()
            if stripped and stripped[0] in ("=", "+", "-", "@", "\t", "\r"):
                return f"'{value}"
        return value

    def sanitize_tabular_data(self, rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Sanitizes all cells in a table before export."""
        sanitized_rows = []
        for r in rows:
            sanitized_row = {k: self.sanitize_formula_injection(v) for k, v in r.items()}
            sanitized_rows.append(sanitized_row)
        return sanitized_rows
