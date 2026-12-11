"""Resolves uncertain and stale jobs using only read-only provider calls."""

import logging
from datetime import timedelta

from integrations.contracts import AccountStore, JobStore
from integrations.errors import IntegrationError
from integrations.models import JobOutcome, PublishingJob, PublishResult, PublishStatus
from integrations.registry import ProviderRegistry
from integrations.services.state_machine import ensure_transition
from integrations.shared.checkpoints import CheckpointCodec
from integrations.shared.token_service import TokenService
from integrations.timestamps import Clock, utc_now

log = logging.getLogger(__name__)
RECHECK = timedelta(minutes=15)
STALE_AFTER = timedelta(hours=1)
GIVE_UP_AFTER = timedelta(days=7)
BATCH = 20


class ReconciliationService:
    def __init__(
        self,
        jobs: JobStore,
        accounts: AccountStore,
        registry: ProviderRegistry,
        tokens: TokenService,
        codec: CheckpointCodec,
        clock: Clock = utc_now,
    ) -> None:
        self._jobs = jobs
        self._accounts = accounts
        self._registry = registry
        self._tokens = tokens
        self._codec = codec
        self._clock = clock

    async def run_once(self) -> int:
        now = self._clock()
        due = await self._jobs.find_needing_reconciliation(now, BATCH)
        due += await self._jobs.find_stale_processing(now - STALE_AFTER, now, BATCH)
        resolved = 0
        for job in due:
            try:
                resolved += await self.reconcile(job)
            except IntegrationError as error:
                log.warning(
                    "reconciliation failed",
                    extra={"job_id": job.id, "error_code": error.code},
                )
        return resolved

    async def reconcile(self, job: PublishingJob) -> bool:
        """True when the job left its uncertain state."""
        try:
            result = await self._check(job)
        except IntegrationError:
            if job.status is PublishStatus.NEEDS_RECONCILIATION:
                # Push the next check back; a PROCESSING job is left to the worker.
                await self._apply(job, PublishResult(status=PublishStatus.NEEDS_RECONCILIATION))
            raise
        return await self._apply(job, result)

    async def _check(self, job: PublishingJob) -> PublishResult:
        account = await self._accounts.get_for_user(job.user_id, job.social_account_id)
        if account is None:
            return PublishResult(status=PublishStatus.NEEDS_RECONCILIATION)
        credentials = await self._tokens.credentials_for(account)
        adapter = self._registry.get(job.provider).adapter
        return await adapter.get_status(credentials, self._codec.open(job), job.external_post_id)

    async def _apply(self, job: PublishingJob, result: PublishResult) -> bool:
        now = self._clock()
        status = result.status
        failures = job.failure_count
        if job.status is PublishStatus.PROCESSING:
            # Still going (or safe to continue): the worker keeps polling it.
            if status in (PublishStatus.PROCESSING, PublishStatus.QUEUED):
                return False
        elif status is PublishStatus.PROCESSING:
            status = PublishStatus.NEEDS_RECONCILIATION  # check again until it settles
        elif status is PublishStatus.QUEUED:
            failures += 1
            if self._registry.get(job.provider).retry_policy.exhausted(failures):
                status = PublishStatus.FAILED
        next_at = None
        if status is PublishStatus.NEEDS_RECONCILIATION and now - job.created_at < GIVE_UP_AFTER:
            next_at = now + RECHECK  # NULL afterwards: surfaced to the user, no more checks
        ensure_transition(job.status, status)
        error = result.error
        applied = await self._jobs.resolve_unleased(
            job,
            JobOutcome(
                status=status,
                failure_count=failures,
                next_retry_at=next_at,
                external_post_id=result.external_post_id or job.external_post_id,
                external_url=result.external_url or job.external_url,
                error_code=error.code if error else job.error_code,
                error_message=error.safe_message if error else job.error_message,
                published_at=now if status is PublishStatus.PUBLISHED else None,
                encrypted_checkpoint=None
                if result.checkpoint is None
                else self._codec.seal(job.id, result.checkpoint),
            ),
            now,
        )
        return applied and status is not PublishStatus.NEEDS_RECONCILIATION
