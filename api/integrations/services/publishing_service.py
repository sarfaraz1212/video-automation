"""Creating, reading, cancelling and retrying jobs."""

import hashlib
import json
import re

from integrations.capabilities import ProviderCapabilities
from integrations.contracts import AccountStore, JobStore
from integrations.errors import (
    ConfigurationError,
    Conflict,
    ErrorCode,
    MediaRejected,
    ResourceNotFound,
    ValidationFailed,
)
from integrations.models import (
    AccountStatus,
    NewJob,
    ProviderName,
    PublishingAttempt,
    PublishingJob,
    PublishRequest,
    PublishStatus,
)
from integrations.registry import ProviderRegistry
from integrations.services.state_machine import ensure_transition
from integrations.shared.assets import AssetStore
from integrations.timestamps import Clock, format_optional_ts, utc_now

_KEY = re.compile(r"[\x21-\x7e]{1,200}")
MAX_OPTIONS_BYTES = 10_000


def request_hash(social_account_id: str, request: PublishRequest) -> str:
    canonical = json.dumps(
        {
            "social_account_id": social_account_id,
            "asset_id": request.asset_id,
            "title": request.title,
            "caption": request.caption,
            "scheduled_at": format_optional_ts(request.scheduled_at),
            "options": request.options,
        },
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(canonical.encode()).hexdigest()


def _check_text(request: PublishRequest, caps: ProviderCapabilities) -> None:
    title, caption = request.title or "", request.caption or ""
    if caps.title_required and not title.strip():
        raise ValidationFailed("A title is required.")
    if title and not caps.supports_title:
        raise ValidationFailed("This provider does not support titles.")
    if caps.title_max_length is not None and len(title) > caps.title_max_length:
        raise ValidationFailed("The title is too long.")
    if len(caption) > caps.caption_max_length:
        raise ValidationFailed("The caption is too long.")
    if any(c in title or c in caption for c in caps.forbidden_text_characters):
        raise ValidationFailed("The title or caption has characters the provider rejects.")


class PublishingService:
    def __init__(
        self,
        jobs: JobStore,
        accounts: AccountStore,
        registry: ProviderRegistry,
        assets: AssetStore,
        clock: Clock = utc_now,
    ) -> None:
        self._jobs = jobs
        self._accounts = accounts
        self._registry = registry
        self._assets = assets
        self._clock = clock

    async def create(
        self,
        user_id: str,
        idempotency_key: str,
        social_account_id: str,
        request: PublishRequest,
    ) -> tuple[PublishingJob, bool]:
        """Return ``(job, created)``. The same key and payload returns the first job."""
        if not _KEY.fullmatch(idempotency_key):
            raise ValidationFailed("A valid Idempotency-Key header is required.")
        try:
            digest = request_hash(social_account_id, request)
        except (UnicodeError, TypeError, ValueError):
            raise ValidationFailed("The request contains invalid values.") from None
        existing = await self._jobs.get_by_idempotency_key(user_id, idempotency_key)
        if existing is not None:
            return self._replay(existing, digest), False
        options_json = await self._validate(user_id, social_account_id, request)
        job, created = await self._jobs.create(
            NewJob(
                user_id=user_id,
                social_account_id=social_account_id,
                asset_id=request.asset_id,
                idempotency_key=idempotency_key,
                request_hash=digest,
                title=request.title,
                caption=request.caption,
                options_json=options_json,
                scheduled_at=request.scheduled_at,
            ),
            self._clock(),
        )
        if job is None:
            raise ResourceNotFound("Social account not found.")
        return (job if created else self._replay(job, digest)), created

    def _replay(self, job: PublishingJob, digest: str) -> PublishingJob:
        if job.request_hash != digest:
            raise Conflict(
                "This Idempotency-Key was used for a different request.",
                code=ErrorCode.IDEMPOTENCY_CONFLICT,
            )
        return job

    async def _validate(self, user_id: str, social_account_id: str, request: PublishRequest) -> str:
        account = await self._accounts.get_for_user(user_id, social_account_id)
        if account is None:
            raise ResourceNotFound("Social account not found.")
        if account.status is not AccountStatus.ACTIVE:
            raise Conflict("Reconnect this account first.", code=ErrorCode.ACCOUNT_NOT_ACTIVE)
        provider = self._registry.get(account.provider)
        if not provider.configured:
            raise ConfigurationError("This provider is not configured.")
        options = self._registry.validate_options(account.provider, request.options)
        _check_text(request, provider.capabilities)
        # Raises ResourceNotFound for an asset the user does not own.
        asset = await self._assets.describe(user_id, request.asset_id)
        if asset.size_bytes > provider.capabilities.max_file_size_bytes:
            raise MediaRejected("The video is too large for this provider.")
        if asset.mime_type not in provider.capabilities.accepted_containers:
            raise MediaRejected("The video format is not accepted by this provider.")
        options_json = options.model_dump_json()
        if len(options_json) > MAX_OPTIONS_BYTES:
            raise ValidationFailed("The options are too large.")
        return options_json

    async def get(self, user_id: str, job_id: str) -> tuple[PublishingJob, list[PublishingAttempt]]:
        job = await self._require(user_id, job_id)
        return job, await self._jobs.list_attempts_for_user(user_id, job_id)

    async def list_jobs(
        self,
        user_id: str,
        *,
        status: PublishStatus | None,
        provider: ProviderName | None,
        after_job_id: str | None,
        limit: int,
    ) -> tuple[list[PublishingJob], PublishingJob | None]:
        """Return a page and, if there are more, the job to continue after."""
        anchor = None
        if after_job_id is not None:
            # The cursor names a job; looking it up for this user supplies the timestamp.
            job = await self._require(user_id, after_job_id)
            anchor = (job.created_at, job.id)
        limit = max(1, min(limit, 99))
        jobs = await self._jobs.list_for_user(
            user_id, status=status, provider=provider, before=anchor, limit=limit + 1
        )
        page = jobs[:limit]
        return page, page[-1] if len(jobs) > limit else None

    async def cancel(self, user_id: str, job_id: str) -> PublishingJob:
        job = await self._require(user_id, job_id)
        ensure_transition(job.status, PublishStatus.CANCELLED)
        if not await self._jobs.cancel_for_user(job, self._clock()):
            raise Conflict("The job changed. Try again.")
        return await self._require(user_id, job_id)

    async def retry(self, user_id: str, job_id: str) -> PublishingJob:
        job = await self._require(user_id, job_id)
        if job.status is not PublishStatus.FAILED:
            raise Conflict("Only a failed job can be retried.")
        account = await self._accounts.get_for_user(user_id, job.social_account_id)
        if account is None or account.status is not AccountStatus.ACTIVE:
            raise Conflict("Reconnect this account first.", code=ErrorCode.ACCOUNT_NOT_ACTIVE)
        if not await self._jobs.retry_for_user(job, self._clock()):
            raise Conflict("The job changed. Try again.")
        return await self._require(user_id, job_id)

    async def _require(self, user_id: str, job_id: str) -> PublishingJob:
        job = await self._jobs.get_for_user(user_id, job_id)
        if job is None:
            raise ResourceNotFound("Job not found.")
        return job
