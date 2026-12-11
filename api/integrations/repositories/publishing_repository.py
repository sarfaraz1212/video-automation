"""Jobs and attempts. The jobs table is also the durable queue.

Every state change is one conditional statement on ``version``. Which transitions are legal
is decided by the publishing service; this layer only prevents lost updates and stale writers.
Methods that take ``user_id`` serve requests. The rest are for the worker and maintenance.
"""

from datetime import datetime

from integrations.models import (
    AttemptOutcome,
    ClaimedJob,
    JobOutcome,
    NewJob,
    ProviderName,
    PublishingAttempt,
    PublishingJob,
    PublishStatus,
)
from integrations.repositories.base import Repository
from integrations.timestamps import format_optional_ts, format_ts, new_id


class PublishingRepository(Repository):
    async def create(self, new: NewJob, now: datetime) -> tuple[PublishingJob | None, bool]:
        """Return ``(job, created)``. ``(None, False)``: no active account owned by the user.

        Ownership, account status and idempotency are all settled by this one INSERT.
        """
        scheduled = new.scheduled_at is not None and new.scheduled_at > now
        status = PublishStatus.SCHEDULED if scheduled else PublishStatus.QUEUED
        job_id = new_id()
        affected = await self._write(
            "INSERT INTO publishing_jobs (id, user_id, social_account_id, asset_id, provider,"
            " idempotency_key, request_hash, title, caption, options_json, scheduled_at, status,"
            " created_at, updated_at)"
            " SELECT ?, a.user_id, a.id, ?, a.provider, ?, ?, ?, ?, ?, ?, ?, ?, ?"
            " FROM social_accounts AS a"
            " WHERE a.id = ? AND a.user_id = ? AND a.status = 'active'"
            " ON CONFLICT (user_id, idempotency_key) DO NOTHING",
            job_id,
            new.asset_id,
            new.idempotency_key,
            new.request_hash,
            new.title,
            new.caption,
            new.options_json,
            format_optional_ts(new.scheduled_at),
            status.value,
            format_ts(now),
            format_ts(now),
            new.social_account_id,
            new.user_id,
        )
        if affected == 1:
            return await self.get_for_user(new.user_id, job_id), True
        return await self.get_by_idempotency_key(new.user_id, new.idempotency_key), False

    async def get_for_user(self, user_id: str, job_id: str) -> PublishingJob | None:
        return await self._one(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE id = ? AND user_id = ?",
            job_id,
            user_id,
        )

    async def get_by_idempotency_key(self, user_id: str, key: str) -> PublishingJob | None:
        return await self._one(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE user_id = ? AND idempotency_key = ?",
            user_id,
            key,
        )

    async def list_for_user(
        self,
        user_id: str,
        *,
        status: PublishStatus | None = None,
        provider: ProviderName | None = None,
        before: tuple[datetime, str] | None = None,
        limit: int = 50,
    ) -> list[PublishingJob]:
        """Newest first. ``before`` is the ``(created_at, id)`` of the last item seen."""
        status_value = None if status is None else status.value
        provider_value = None if provider is None else provider.value
        created = None if before is None else format_ts(before[0])
        last_id = None if before is None else before[1]
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE user_id = ?"
            " AND (? IS NULL OR status = ?) AND (? IS NULL OR provider = ?)"
            " AND (? IS NULL OR created_at < ? OR (created_at = ? AND id < ?))"
            " ORDER BY created_at DESC, id DESC LIMIT ?",
            user_id,
            status_value,
            status_value,
            provider_value,
            provider_value,
            created,
            created,
            created,
            last_id,
            max(1, min(limit, 100)),
        )

    async def cancel_for_user(self, job: PublishingJob, now: datetime) -> bool:
        affected = await self._write(
            "UPDATE publishing_jobs SET status = 'CANCELLED', next_retry_at = NULL,"
            " version = version + 1, updated_at = ?"
            " WHERE id = ? AND user_id = ? AND version = ? AND status IN ('SCHEDULED', 'QUEUED')",
            format_ts(now),
            job.id,
            job.user_id,
            job.version,
        )
        return affected == 1

    async def retry_for_user(self, job: PublishingJob, now: datetime) -> bool:
        """Manual retry. The checkpoint is kept, so the adapter can reconcile from it."""
        affected = await self._write(
            "UPDATE publishing_jobs SET status = 'QUEUED', failure_count = 0,"
            " next_retry_at = NULL, error_code = NULL, error_message = NULL,"
            " version = version + 1, updated_at = ?"
            " WHERE id = ? AND user_id = ? AND version = ? AND status = 'FAILED'",
            format_ts(now),
            job.id,
            job.user_id,
            job.version,
        )
        return affected == 1

    async def fail_waiting_for_account(
        self, user_id: str, account_id: str, error_code: str, error_message: str, now: datetime
    ) -> int:
        """Fail jobs that have not started. Running jobs may already have posted."""
        return await self._write(
            "UPDATE publishing_jobs SET status = 'FAILED', error_code = ?, error_message = ?,"
            " next_retry_at = NULL, version = version + 1, updated_at = ?"
            " WHERE social_account_id = ? AND user_id = ? AND status IN ('SCHEDULED', 'QUEUED')",
            error_code,
            error_message,
            format_ts(now),
            account_id,
            user_id,
        )

    async def find_due_scheduled(self, now: datetime, limit: int) -> list[PublishingJob]:
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE status = 'SCHEDULED' AND scheduled_at <= ?"
            " ORDER BY scheduled_at LIMIT ?",
            format_ts(now),
            limit,
        )

    async def promote_scheduled(self, job: PublishingJob, now: datetime) -> bool:
        affected = await self._write(
            "UPDATE publishing_jobs SET status = 'QUEUED', version = version + 1, updated_at = ?"
            " WHERE id = ? AND version = ? AND status = 'SCHEDULED' AND scheduled_at <= ?",
            format_ts(now),
            job.id,
            job.version,
            format_ts(now),
        )
        return affected == 1

    async def find_claimable(self, now: datetime, limit: int) -> list[PublishingJob]:
        stamp = format_ts(now)
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs"
            " WHERE status IN ('QUEUED', 'IN_PROGRESS', 'PROCESSING')"
            " AND (next_retry_at IS NULL OR next_retry_at <= ?)"
            " AND (lease_expires_at IS NULL OR lease_expires_at <= ?)"
            " ORDER BY COALESCE(next_retry_at, created_at) LIMIT ?",
            stamp,
            stamp,
            limit,
        )

    async def claim(
        self, job: PublishingJob, owner: str, expires_at: datetime, now: datetime
    ) -> ClaimedJob | None:
        stamp = format_ts(now)
        affected = await self._write(
            "UPDATE publishing_jobs SET"
            " status = CASE WHEN status = 'QUEUED' THEN 'IN_PROGRESS' ELSE status END,"
            " lease_owner = ?, lease_expires_at = ?, next_retry_at = NULL,"
            " attempts = attempts + 1, version = version + 1, updated_at = ?"
            " WHERE id = ? AND version = ?"
            " AND status IN ('QUEUED', 'IN_PROGRESS', 'PROCESSING')"
            " AND (next_retry_at IS NULL OR next_retry_at <= ?)"
            " AND (lease_expires_at IS NULL OR lease_expires_at <= ?)",
            owner,
            format_ts(expires_at),
            stamp,
            job.id,
            job.version,
            stamp,
            stamp,
        )
        if affected != 1:
            return None
        claimed = job.model_copy(
            update={
                "status": PublishStatus.IN_PROGRESS
                if job.status is PublishStatus.QUEUED
                else job.status,
                "lease_owner": owner,
                "lease_expires_at": expires_at,
                "next_retry_at": None,
                "attempts": job.attempts + 1,
                "version": job.version + 1,
                "updated_at": now,
            }
        )
        return ClaimedJob(claimed, reclaimed=job.lease_owner is not None)

    async def renew_lease(
        self, job: PublishingJob, expires_at: datetime, now: datetime
    ) -> PublishingJob | None:
        """``None`` means the lease is lost and the caller must stop."""
        affected = await self._write(
            "UPDATE publishing_jobs SET lease_expires_at = ?, version = version + 1,"
            " updated_at = ?"
            " WHERE id = ? AND version = ? AND lease_owner = ? AND lease_expires_at > ?",
            format_ts(expires_at),
            format_ts(now),
            job.id,
            job.version,
            job.lease_owner,
            format_ts(now),
        )
        if affected != 1:
            return None
        return job.model_copy(
            update={"lease_expires_at": expires_at, "version": job.version + 1, "updated_at": now}
        )

    async def save_checkpoint(
        self,
        job: PublishingJob,
        encrypted_checkpoint: str,
        lease_expires_at: datetime,
        now: datetime,
    ) -> PublishingJob | None:
        """Write-ahead record. ``None`` means the caller must not go on to call the provider."""
        affected = await self._write(
            "UPDATE publishing_jobs SET encrypted_checkpoint = ?, lease_expires_at = ?,"
            " version = version + 1, updated_at = ?"
            " WHERE id = ? AND version = ? AND lease_owner = ? AND lease_expires_at > ?",
            encrypted_checkpoint,
            format_ts(lease_expires_at),
            format_ts(now),
            job.id,
            job.version,
            job.lease_owner,
            format_ts(now),
        )
        if affected != 1:
            return None
        return job.model_copy(
            update={
                "encrypted_checkpoint": encrypted_checkpoint,
                "lease_expires_at": lease_expires_at,
                "version": job.version + 1,
                "updated_at": now,
            }
        )

    async def finish_step(self, job: PublishingJob, outcome: JobOutcome, now: datetime) -> bool:
        """Record a worker step's result and release the lease."""
        return await self._apply_outcome(
            "UPDATE publishing_jobs SET status = ?, failure_count = ?, next_retry_at = ?,"
            " external_post_id = ?, external_url = ?, error_code = ?, error_message = ?,"
            " published_at = ?, encrypted_checkpoint = COALESCE(?, encrypted_checkpoint),"
            " lease_owner = NULL, lease_expires_at = NULL,"
            " version = version + 1, updated_at = ?"
            " WHERE id = ? AND version = ? AND status = ? AND lease_owner = ?",
            job,
            outcome,
            now,
            job.lease_owner,
        )

    async def resolve_unleased(
        self, job: PublishingJob, outcome: JobOutcome, now: datetime
    ) -> bool:
        """For reconciliation: only applies when no worker holds a live lease."""
        return await self._apply_outcome(
            "UPDATE publishing_jobs SET status = ?, failure_count = ?, next_retry_at = ?,"
            " external_post_id = ?, external_url = ?, error_code = ?, error_message = ?,"
            " published_at = ?, encrypted_checkpoint = COALESCE(?, encrypted_checkpoint),"
            " lease_owner = NULL, lease_expires_at = NULL,"
            " version = version + 1, updated_at = ?"
            " WHERE id = ? AND version = ? AND status = ?"
            " AND (lease_expires_at IS NULL OR lease_expires_at <= ?)",
            job,
            outcome,
            now,
            format_ts(now),
        )

    async def _apply_outcome(
        self,
        sql: str,
        job: PublishingJob,
        outcome: JobOutcome,
        now: datetime,
        guard: str | None,
    ) -> bool:
        affected = await self._write(
            sql,
            outcome.status.value,
            outcome.failure_count,
            format_optional_ts(outcome.next_retry_at),
            outcome.external_post_id,
            outcome.external_url,
            outcome.error_code,
            outcome.error_message,
            format_optional_ts(outcome.published_at),
            outcome.encrypted_checkpoint,
            format_ts(now),
            job.id,
            job.version,
            job.status.value,
            guard,
        )
        return affected == 1

    async def release_lease(self, job: PublishingJob, now: datetime) -> bool:
        """For shutdown mid-step. Keeps ``lease_owner`` so the next claim counts as a reclaim."""
        affected = await self._write(
            "UPDATE publishing_jobs SET lease_expires_at = ?, version = version + 1,"
            " updated_at = ? WHERE id = ? AND version = ? AND lease_owner = ?",
            format_ts(now),
            format_ts(now),
            job.id,
            job.version,
            job.lease_owner,
        )
        return affected == 1

    async def find_needing_reconciliation(self, now: datetime, limit: int) -> list[PublishingJob]:
        """``next_retry_at`` NULL means automatic checks have stopped."""
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE status = 'NEEDS_RECONCILIATION'"
            " AND next_retry_at <= ? ORDER BY next_retry_at LIMIT ?",
            format_ts(now),
            limit,
        )

    async def find_stale_processing(
        self, updated_before: datetime, now: datetime, limit: int
    ) -> list[PublishingJob]:
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE status = 'PROCESSING' AND updated_at <= ?"
            " AND (lease_expires_at IS NULL OR lease_expires_at <= ?)"
            " ORDER BY updated_at LIMIT ?",
            format_ts(updated_before),
            format_ts(now),
            limit,
        )

    async def list_checkpoints_not_on_key(
        self, key_prefix: str, after_id: str, now: datetime, limit: int
    ) -> list[PublishingJob]:
        """Skips leased jobs, whose version a rotation would otherwise invalidate."""
        return await self._many(
            PublishingJob,
            "SELECT * FROM publishing_jobs WHERE encrypted_checkpoint IS NOT NULL"
            " AND encrypted_checkpoint NOT LIKE ? AND id > ?"
            " AND (lease_expires_at IS NULL OR lease_expires_at <= ?) ORDER BY id LIMIT ?",
            key_prefix + "%",
            after_id,
            format_ts(now),
            limit,
        )

    async def replace_checkpoint(
        self, job: PublishingJob, encrypted_checkpoint: str, now: datetime
    ) -> bool:
        affected = await self._write(
            "UPDATE publishing_jobs SET encrypted_checkpoint = ?, version = version + 1,"
            " updated_at = ? WHERE id = ? AND version = ?",
            encrypted_checkpoint,
            format_ts(now),
            job.id,
            job.version,
        )
        return affected == 1

    async def start_attempt(self, job: PublishingJob, now: datetime) -> str:
        """``job`` is the claimed job: its ``attempts`` value is this attempt's number."""
        attempt_id = new_id()
        await self._write(
            "INSERT INTO publishing_attempts (id, job_id, attempt_number, started_at, outcome)"
            " VALUES (?, ?, ?, ?, 'in_progress')",
            attempt_id,
            job.id,
            job.attempts,
            format_ts(now),
        )
        return attempt_id

    async def close_attempt(
        self,
        attempt_id: str,
        outcome: AttemptOutcome,
        now: datetime,
        error_code: str | None = None,
        error_message: str | None = None,
    ) -> bool:
        affected = await self._write(
            "UPDATE publishing_attempts SET outcome = ?, completed_at = ?, error_code = ?,"
            " error_message = ? WHERE id = ? AND outcome = 'in_progress'",
            outcome.value,
            format_ts(now),
            error_code,
            error_message,
            attempt_id,
        )
        return affected == 1

    async def close_abandoned_attempts(self, job: PublishingJob, now: datetime) -> int:
        """Mark attempts left open by a crashed worker, before the current one starts."""
        return await self._write(
            "UPDATE publishing_attempts SET outcome = 'ambiguous', completed_at = ?"
            " WHERE job_id = ? AND attempt_number < ? AND outcome = 'in_progress'",
            format_ts(now),
            job.id,
            job.attempts,
        )

    async def list_attempts_for_user(self, user_id: str, job_id: str) -> list[PublishingAttempt]:
        return await self._many(
            PublishingAttempt,
            "SELECT t.* FROM publishing_attempts AS t"
            " JOIN publishing_jobs AS j ON j.id = t.job_id"
            " WHERE t.job_id = ? AND j.user_id = ? ORDER BY t.attempt_number",
            job_id,
            user_id,
        )
