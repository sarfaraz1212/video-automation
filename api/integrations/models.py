"""Internal models shared by the core, the repositories and the providers."""

import json
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum
from typing import Any

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, SecretStr, field_validator

from integrations.errors import ErrorCode


class ProviderName(StrEnum):
    YOUTUBE = "youtube"
    INSTAGRAM = "instagram"


class PublishStatus(StrEnum):
    SCHEDULED = "SCHEDULED"
    QUEUED = "QUEUED"
    IN_PROGRESS = "IN_PROGRESS"
    PROCESSING = "PROCESSING"
    PUBLISHED = "PUBLISHED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"
    NEEDS_RECONCILIATION = "NEEDS_RECONCILIATION"


class AccountStatus(StrEnum):
    ACTIVE = "active"
    REAUTH_REQUIRED = "reauth_required"
    DISCONNECTED = "disconnected"


class AttemptOutcome(StrEnum):
    SUCCEEDED = "succeeded"
    RETRYABLE_FAILURE = "retryable_failure"
    PERMANENT_FAILURE = "permanent_failure"
    AMBIGUOUS = "ambiguous"
    IN_PROGRESS = "in_progress"


class FrozenModel(BaseModel):
    # hide_input_in_errors keeps token values out of validation error text.
    model_config = ConfigDict(frozen=True, hide_input_in_errors=True)


class ProviderAccount(FrozenModel):
    provider_account_id: str = Field(min_length=1)
    account_name: str
    account_type: str
    granted_scopes: tuple[str, ...] = ()


class OAuthCredentials(FrozenModel):
    access_token: SecretStr
    refresh_token: SecretStr | None = None
    expires_at: AwareDatetime | None = None
    scopes: tuple[str, ...] = ()


class PublishRequest(FrozenModel):
    asset_id: str = Field(min_length=1, max_length=512)
    title: str | None = None
    caption: str | None = None
    scheduled_at: AwareDatetime | None = None
    options: dict[str, Any] = Field(default_factory=dict)


class NormalizedError(FrozenModel):
    code: ErrorCode
    safe_message: str
    retryable: bool = False


class PublishResult(FrozenModel):
    status: PublishStatus
    external_post_id: str | None = None
    external_url: str | None = None
    checkpoint: dict[str, Any] | None = Field(default=None, repr=False)
    error: NormalizedError | None = None
    retry_after: AwareDatetime | None = None


# Persistence records. These hold ciphertext and are never returned by the API as they are.


class SocialAccount(FrozenModel):
    id: str
    user_id: str
    provider: ProviderName
    provider_account_id: str
    account_name: str
    account_type: str
    encrypted_access_token: str | None = Field(default=None, repr=False)
    encrypted_refresh_token: str | None = Field(default=None, repr=False)
    token_expires_at: datetime | None = None
    granted_scopes: tuple[str, ...] = ()
    encryption_key_version: int | None = None
    status: AccountStatus
    token_version: int
    created_at: datetime
    updated_at: datetime

    @field_validator("granted_scopes", mode="before")
    @classmethod
    def _parse_scopes(cls, value: object) -> object:
        return json.loads(value) if isinstance(value, str) else value


class OAuthStateRecord(FrozenModel):
    id: str
    user_id: str
    provider: ProviderName
    state_hash: str
    browser_binding_hash: str
    encrypted_code_verifier: str = Field(repr=False)
    expires_at: datetime
    consumed_at: datetime | None = None
    created_at: datetime


class PublishingJob(FrozenModel):
    id: str
    user_id: str
    social_account_id: str
    asset_id: str
    provider: ProviderName
    idempotency_key: str
    request_hash: str
    title: str | None = None
    caption: str | None = None
    options_json: str
    scheduled_at: datetime | None = None
    status: PublishStatus
    external_post_id: str | None = None
    external_url: str | None = None
    attempts: int
    failure_count: int
    next_retry_at: datetime | None = None
    error_code: str | None = None
    error_message: str | None = None
    encrypted_checkpoint: str | None = Field(default=None, repr=False)
    version: int
    lease_owner: str | None = None
    lease_expires_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None = None


class PublishingAttempt(FrozenModel):
    id: str
    job_id: str
    attempt_number: int
    started_at: datetime
    completed_at: datetime | None = None
    outcome: AttemptOutcome
    error_code: str | None = None
    error_message: str | None = None


# Values exchanged between the services and the stores.


@dataclass(frozen=True)
class SealedTokens:
    """Token ciphertexts bound to one account row id."""

    access_token: str = field(repr=False)
    refresh_token: str | None = field(repr=False)
    key_version: int


# Called with the row id, because the id is part of the encryption AAD.
Sealer = Callable[[str], SealedTokens]


@dataclass(frozen=True)
class NewJob:
    user_id: str
    social_account_id: str
    asset_id: str
    idempotency_key: str
    request_hash: str
    title: str | None
    caption: str | None
    options_json: str
    scheduled_at: datetime | None


@dataclass(frozen=True)
class JobOutcome:
    """The result columns written when a step ends."""

    status: PublishStatus
    failure_count: int
    next_retry_at: datetime | None = None
    external_post_id: str | None = None
    external_url: str | None = None
    error_code: str | None = None
    error_message: str | None = None
    published_at: datetime | None = None
    encrypted_checkpoint: str | None = field(default=None, repr=False)  # None keeps it


@dataclass(frozen=True)
class ClaimedJob:
    job: PublishingJob
    reclaimed: bool  # the previous holder did not finish: reconcile before publishing
