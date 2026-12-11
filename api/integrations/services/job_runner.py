"""Runs one claimed job for one step and records the result."""

import json
import logging
import time
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from integrations.contracts import AccountStore, JobStore, PublishContext
from integrations.errors import (
    AmbiguousOutcome,
    AuthorizationRevoked,
    ErrorCode,
    IntegrationError,
    TokenExpired,
)
from integrations.models import (
    AttemptOutcome,
    ClaimedJob,
    JobOutcome,
    OAuthCredentials,
    PublishingJob,
    PublishRequest,
    PublishResult,
    PublishStatus,
    SocialAccount,
)
from integrations.registry import ProviderRegistry, RegisteredProvider
from integrations.services.state_machine import ensure_transition
from integrations.shared.checkpoints import CheckpointCodec
from integrations.shared.token_service import TokenService
from integrations.timestamps import Clock, utc_now

log = logging.getLogger(__name__)
# About a day of one-minute processing polls.
MAX_TOTAL_ATTEMPTS = 1500
DEFAULT_POLL = timedelta(seconds=60)
FIRST_RECONCILE = timedelta(seconds=60)


class LeaseLost(Exception):
    """Another worker may own the job now: stop without touching the provider again."""


@dataclass
class RunningJob:
    """The latest row version, shared with the worker so it can release the lease."""

    job: PublishingJob


class JobRunner:
    def __init__(
        self,
        jobs: JobStore,
        accounts: AccountStore,
        registry: ProviderRegistry,
        tokens: TokenService,
        codec: CheckpointCodec,
        lease: timedelta,
        clock: Clock = utc_now,
    ) -> None:
        self._jobs = jobs
        self._accounts = accounts
        self._registry = registry
        self._tokens = tokens
        self._codec = codec
        self._lease = lease
        self._clock = clock

    async def run(self, claimed: ClaimedJob, running: RunningJob) -> None:
        started = time.monotonic()
        await self._jobs.close_abandoned_attempts(running.job, self._clock())
        attempt = await self._jobs.start_attempt(running.job, self._clock())
        try:
            outcome, kind = await self._step(claimed, running)
        except LeaseLost:
            log.warning("lease lost", extra={"job_id": running.job.id})
            return  # the next claim reconciles and closes this attempt
        job = running.job
        ensure_transition(job.status, outcome.status)
        if not await self._jobs.finish_step(job, outcome, self._clock()):
            log.warning("result not recorded: job changed", extra={"job_id": job.id})
            return
        await self._jobs.close_attempt(
            attempt, kind, self._clock(), outcome.error_code, outcome.error_message
        )
        log.info(
            "job step finished",
            extra={
                "job_id": job.id,
                "account_id": job.social_account_id,
                "provider": job.provider,
                "operation": "publish",
                "duration_ms": int((time.monotonic() - started) * 1000),
                "outcome": outcome.status,
                "error_code": outcome.error_code,
            },
        )

    async def _step(
        self, claimed: ClaimedJob, running: RunningJob
    ) -> tuple[JobOutcome, AttemptOutcome]:
        job = running.job
        provider = self._registry.get(job.provider)
        account: SocialAccount | None = None
        try:
            account = await self._accounts.get_for_user(job.user_id, job.social_account_id)
            if account is None:
                raise AuthorizationRevoked()
            result = await self._call(claimed, running, provider, account)
        except IntegrationError as error:
            if isinstance(error, AuthorizationRevoked) and account is not None:
                await self._tokens.mark_revoked(account)
            return self._failure(running.job, provider, error)
        except LeaseLost:
            raise
        except Exception:
            # A bug must not loop forever: count it against the retry budget. The next run
            # reconciles from the checkpoint before publishing.
            log.exception("unexpected error in job step", extra={"job_id": job.id})
            unexpected = IntegrationError(code=ErrorCode.INTERNAL_ERROR, retryable=True)
            return self._failure(running.job, provider, unexpected)
        return self._success(running.job, result)

    async def _call(
        self,
        claimed: ClaimedJob,
        running: RunningJob,
        provider: RegisteredProvider,
        account: SocialAccount,
    ) -> PublishResult:
        credentials = await self._tokens.credentials_for(account)
        try:
            return await self._provider_step(claimed, running, provider, account, credentials)
        except TokenExpired:  # refresh once, then try once more
            current = await self._accounts.get_for_user(account.user_id, account.id)
            credentials = await self._tokens.refresh(current or account)
            return await self._provider_step(claimed, running, provider, account, credentials)

    async def _provider_step(
        self,
        claimed: ClaimedJob,
        running: RunningJob,
        provider: RegisteredProvider,
        account: SocialAccount,
        credentials: OAuthCredentials,
    ) -> PublishResult:
        job = running.job
        checkpoint = self._codec.open(job)
        # Reconcile before publishing after a crash, a retry or a manual retry.
        retrying = job.status is PublishStatus.IN_PROGRESS and checkpoint is not None
        if claimed.reclaimed or retrying:
            found = await provider.adapter.get_status(credentials, checkpoint, job.external_post_id)
            if found.status is not PublishStatus.QUEUED:
                return found

        async def save(new: dict[str, Any]) -> None:
            now = self._clock()
            saved = await self._jobs.save_checkpoint(
                running.job, self._codec.seal(job.id, new), now + self._lease, now
            )
            if saved is None:
                raise LeaseLost
            running.job = saved

        return await provider.adapter.publish(
            PublishContext(
                user_id=job.user_id,
                provider_account_id=account.provider_account_id,
                credentials=credentials,
                request=PublishRequest(
                    asset_id=job.asset_id,
                    title=job.title,
                    caption=job.caption,
                    scheduled_at=job.scheduled_at,
                    options=json.loads(job.options_json),
                ),
                checkpoint=self._codec.open(running.job),
                save_checkpoint=save,
            )
        )

    def _success(
        self, job: PublishingJob, result: PublishResult
    ) -> tuple[JobOutcome, AttemptOutcome]:
        now = self._clock()
        status, next_at = result.status, None
        kind = AttemptOutcome.SUCCEEDED
        if status is PublishStatus.PROCESSING:
            next_at = result.retry_after or now + DEFAULT_POLL
            if job.attempts >= MAX_TOTAL_ATTEMPTS:
                status = PublishStatus.NEEDS_RECONCILIATION
        if status is PublishStatus.NEEDS_RECONCILIATION:
            next_at, kind = now + FIRST_RECONCILE, AttemptOutcome.AMBIGUOUS
        if status is PublishStatus.FAILED:
            kind = AttemptOutcome.PERMANENT_FAILURE
        outcome = JobOutcome(
            status=status,
            failure_count=0 if kind is AttemptOutcome.SUCCEEDED else job.failure_count,
            next_retry_at=next_at,
            external_post_id=result.external_post_id or job.external_post_id,
            external_url=result.external_url or job.external_url,
            error_code=None if result.error is None else result.error.code,
            error_message=None if result.error is None else result.error.safe_message,
            published_at=now if status is PublishStatus.PUBLISHED else None,
            encrypted_checkpoint=None
            if result.checkpoint is None
            else self._codec.seal(job.id, result.checkpoint),
        )
        return outcome, kind

    def _failure(
        self, job: PublishingJob, provider: RegisteredProvider, error: IntegrationError
    ) -> tuple[JobOutcome, AttemptOutcome]:
        now = self._clock()
        failures = job.failure_count + 1
        processing = job.status is PublishStatus.PROCESSING
        next_at = None
        if isinstance(error, AmbiguousOutcome):
            status, kind = PublishStatus.NEEDS_RECONCILIATION, AttemptOutcome.AMBIGUOUS
            next_at = now + FIRST_RECONCILE
        elif error.retryable and not provider.retry_policy.exhausted(failures):
            status = PublishStatus.PROCESSING if processing else PublishStatus.QUEUED
            kind = AttemptOutcome.RETRYABLE_FAILURE
            next_at = provider.retry_policy.next_attempt_at(error, failures, now)
        elif error.retryable and (processing or job.encrypted_checkpoint is not None):
            # Something may exist at the provider: let reconciliation prove otherwise.
            status, kind = PublishStatus.NEEDS_RECONCILIATION, AttemptOutcome.RETRYABLE_FAILURE
            next_at = now + FIRST_RECONCILE
        else:
            status, kind = PublishStatus.FAILED, AttemptOutcome.PERMANENT_FAILURE
        outcome = JobOutcome(
            status=status,
            failure_count=failures,
            next_retry_at=next_at,
            external_post_id=job.external_post_id,
            external_url=job.external_url,
            error_code=error.code,
            error_message=error.safe_message,
        )
        return outcome, kind
