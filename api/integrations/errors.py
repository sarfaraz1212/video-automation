"""Normalized errors. ``safe_message`` must never contain provider payloads or tokens."""

from datetime import datetime
from enum import StrEnum
from typing import ClassVar


class ErrorCode(StrEnum):
    AUTHORIZATION_REVOKED = "authorization_revoked"
    TOKEN_EXPIRED = "token_expired"  # noqa: S105 - an error code, not a secret
    QUOTA_EXCEEDED = "quota_exceeded"
    UPLOAD_LIMIT_EXCEEDED = "upload_limit_exceeded"
    RATE_LIMITED = "rate_limited"
    VALIDATION_FAILED = "validation_failed"
    PERMISSION_DENIED = "permission_denied"
    MEDIA_REJECTED = "media_rejected"
    PROVIDER_UNAVAILABLE = "provider_unavailable"
    AMBIGUOUS_OUTCOME = "ambiguous_outcome"
    RESOURCE_NOT_FOUND = "resource_not_found"
    CONFIGURATION_ERROR = "configuration_error"
    DECRYPTION_FAILED = "decryption_failed"
    OAUTH_STATE_INVALID = "oauth_state_invalid"
    STORAGE_UNAVAILABLE = "storage_unavailable"
    IDEMPOTENCY_CONFLICT = "idempotency_conflict"
    INVALID_TRANSITION = "invalid_transition"
    ACCOUNT_NOT_ACTIVE = "account_not_active"
    ACCESS_DENIED = "access_denied"
    INTERNAL_ERROR = "internal_error"


class IntegrationError(Exception):
    default_code: ClassVar[ErrorCode] = ErrorCode.PROVIDER_UNAVAILABLE
    default_retryable: ClassVar[bool] = False
    default_message: ClassVar[str] = "The integration request failed."

    def __init__(
        self,
        safe_message: str | None = None,
        *,
        code: ErrorCode | None = None,
        retryable: bool | None = None,
        retry_after: datetime | None = None,
        provider: str | None = None,
    ) -> None:
        self.safe_message = safe_message or self.default_message
        self.code = code or self.default_code
        self.retryable = self.default_retryable if retryable is None else retryable
        self.retry_after = retry_after
        self.provider = provider
        super().__init__(self.safe_message)


class AuthorizationRevoked(IntegrationError):
    default_code = ErrorCode.AUTHORIZATION_REVOKED
    default_message = "Authorization was revoked. Reconnect the account."


class TokenExpired(IntegrationError):
    default_code = ErrorCode.TOKEN_EXPIRED
    default_message = "The access token has expired."


class QuotaExceeded(IntegrationError):
    default_code = ErrorCode.QUOTA_EXCEEDED
    default_retryable = True
    default_message = "The provider quota is used up."


class RateLimited(IntegrationError):
    default_code = ErrorCode.RATE_LIMITED
    default_retryable = True
    default_message = "The provider rate limit was reached."


class ValidationFailed(IntegrationError):
    default_code = ErrorCode.VALIDATION_FAILED
    default_message = "The request is not valid."


class PermissionDenied(IntegrationError):
    default_code = ErrorCode.PERMISSION_DENIED
    default_message = "The account does not have permission for this action."


class MediaRejected(IntegrationError):
    default_code = ErrorCode.MEDIA_REJECTED
    default_message = "The media was rejected."


class ProviderUnavailable(IntegrationError):
    default_code = ErrorCode.PROVIDER_UNAVAILABLE
    default_retryable = True
    default_message = "The provider is temporarily unavailable."


class AmbiguousOutcome(IntegrationError):
    """A post may or may not have been created. Never retried blindly."""

    default_code = ErrorCode.AMBIGUOUS_OUTCOME
    default_message = "The outcome is unknown and needs reconciliation."


class ResourceNotFound(IntegrationError):
    default_code = ErrorCode.RESOURCE_NOT_FOUND
    default_message = "Resource not found."


class ConfigurationError(IntegrationError):
    default_code = ErrorCode.CONFIGURATION_ERROR
    default_message = "The integration is not configured correctly."


class OAuthStateInvalid(IntegrationError):
    default_code = ErrorCode.OAUTH_STATE_INVALID
    default_message = "The authorization request is invalid or has expired."


class StorageError(IntegrationError):
    """A database call failed. A write may or may not have been applied."""

    default_code = ErrorCode.STORAGE_UNAVAILABLE
    default_retryable = True
    default_message = "Storage is temporarily unavailable."


class RequestNotSent(ProviderUnavailable):
    """The request never left this process, so it cannot have had any effect."""


class Conflict(IntegrationError):
    default_code = ErrorCode.INVALID_TRANSITION
    default_message = "The request conflicts with the current state."
