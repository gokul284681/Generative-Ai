class InsureIQError(Exception):
    """Base exception for all InsureIQ platform errors."""

    def __init__(self, message: str, code: str = "INTERNAL_ERROR", details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.code = code
        self.details = details or {}


class AuthenticationError(InsureIQError):
    def __init__(
        self, message: str = "Invalid authentication credentials", details: dict | None = None
    ):
        super().__init__(message, code="UNAUTHENTICATED", details=details)


class AuthorizationError(InsureIQError):
    def __init__(
        self, message: str = "Access denied: insufficient permissions", details: dict | None = None
    ):
        super().__init__(message, code="UNAUTHORIZED", details=details)


class TenantIsolationError(InsureIQError):
    def __init__(
        self,
        message: str = "Tenant access violation: cross-tenant access prohibited",
        details: dict | None = None,
    ):
        super().__init__(message, code="TENANT_VIOLATION", details=details)


class OptimisticLockError(InsureIQError):
    def __init__(
        self,
        message: str = "Conflict: the record has been modified by another transaction",
        details: dict | None = None,
    ):
        super().__init__(message, code="OPTIMISTIC_LOCK_CONFLICT", details=details)


class DocumentValidationError(InsureIQError):
    def __init__(self, message: str, details: dict | None = None):
        super().__init__(message, code="INVALID_DOCUMENT", details=details)


class ValidationFlagBlockingError(InsureIQError):
    def __init__(
        self,
        message: str = "Cannot finalize: unresolved blocking validation flags exist",
        details: dict | None = None,
    ):
        super().__init__(message, code="BLOCKING_FLAGS_UNRESOLVED", details=details)


class FactVerificationError(InsureIQError):
    def __init__(
        self,
        message: str = "Summary claims failed mathematical verification against fact registry",
        details: dict | None = None,
    ):
        super().__init__(message, code="FACT_VERIFICATION_FAILED", details=details)


class ProviderError(InsureIQError):
    def __init__(self, message: str, details: dict | None = None):
        super().__init__(message, code="PROVIDER_ERROR", details=details)
