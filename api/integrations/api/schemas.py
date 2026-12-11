"""Request and response models. Responses are explicit allowlists."""

from datetime import datetime
from typing import Any

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from integrations.capabilities import ProviderCapabilities
from integrations.models import PublishingAttempt, PublishingJob, SocialAccount


class PublishBody(BaseModel):
    # Unknown fields such as user_id are dropped.
    model_config = ConfigDict(extra="ignore", hide_input_in_errors=True)

    social_account_id: str = Field(min_length=1, max_length=64)
    asset_id: str = Field(min_length=1, max_length=512)
    title: str | None = Field(default=None, max_length=1000)
    caption: str | None = Field(default=None, max_length=10_000)
    scheduled_at: AwareDatetime | None = None
    options: dict[str, Any] = Field(default_factory=dict)


class ProviderOut(BaseModel):
    provider: str
    configured: bool
    capabilities: ProviderCapabilities


class ConnectOut(BaseModel):
    authorization_url: str


class AccountOut(BaseModel):
    id: str
    provider: str
    provider_account_id: str
    account_name: str
    account_type: str
    status: str
    granted_scopes: tuple[str, ...]
    created_at: datetime
    updated_at: datetime

    @classmethod
    def of(cls, account: SocialAccount) -> "AccountOut":
        return cls(**{name: getattr(account, name) for name in cls.model_fields})


class ErrorOut(BaseModel):
    code: str
    message: str


class AttemptOut(BaseModel):
    attempt_number: int
    started_at: datetime
    completed_at: datetime | None
    outcome: str
    error_code: str | None
    error_message: str | None

    @classmethod
    def of(cls, attempt: PublishingAttempt) -> "AttemptOut":
        return cls(**{name: getattr(attempt, name) for name in cls.model_fields})


_JOB_FIELDS = (
    "id",
    "social_account_id",
    "asset_id",
    "provider",
    "title",
    "caption",
    "status",
    "scheduled_at",
    "external_post_id",
    "external_url",
    "attempts",
    "next_retry_at",
    "created_at",
    "updated_at",
    "published_at",
)


class JobOut(BaseModel):
    id: str
    social_account_id: str
    asset_id: str
    provider: str
    title: str | None
    caption: str | None
    status: str
    scheduled_at: datetime | None
    external_post_id: str | None
    external_url: str | None
    attempts: int
    next_retry_at: datetime | None
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None
    error: ErrorOut | None

    @classmethod
    def of(cls, job: PublishingJob) -> "JobOut":
        error = None
        if job.error_code:
            error = ErrorOut(code=job.error_code, message=job.error_message or "")
        return cls(error=error, **{name: getattr(job, name) for name in _JOB_FIELDS})


class JobDetailOut(JobOut):
    history: list[AttemptOut]


class JobPageOut(BaseModel):
    items: list[JobOut]
    next_cursor: str | None
