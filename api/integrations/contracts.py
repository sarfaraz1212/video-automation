"""Ports implemented by the adapters. This module imports no provider, web or HTTP code."""

from collections.abc import Awaitable, Callable, Mapping
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Protocol

from pydantic import SecretStr

from integrations.models import (
    AttemptOutcome,
    ClaimedJob,
    JobOutcome,
    NewJob,
    OAuthCredentials,
    OAuthStateRecord,
    ProviderAccount,
    ProviderName,
    PublishingAttempt,
    PublishingJob,
    PublishRequest,
    PublishResult,
    PublishStatus,
    SealedTokens,
    Sealer,
    SocialAccount,
)

CheckpointSaver = Callable[[dict[str, Any]], Awaitable[None]]


@dataclass(frozen=True)
class PublishContext:
    """Everything an adapter needs to move one publish forward.

    ``user_id`` scopes asset lookups to the tenant that owns the job.
    """

    user_id: str
    provider_account_id: str
    credentials: OAuthCredentials
    request: PublishRequest
    checkpoint: Mapping[str, Any] | None
    save_checkpoint: CheckpointSaver


class SocialProvider(Protocol):
    def get_authorization_url(self, state: str, code_challenge: str, redirect_uri: str) -> str: ...

    async def exchange_code(
        self, code: SecretStr, code_verifier: SecretStr, redirect_uri: str
    ) -> OAuthCredentials: ...

    async def refresh_token(self, credentials: OAuthCredentials) -> OAuthCredentials: ...

    async def get_account_info(self, credentials: OAuthCredentials) -> ProviderAccount: ...

    async def publish(self, ctx: PublishContext) -> PublishResult:
        """Resumable. Must save a checkpoint before any call that might create a post."""
        ...

    async def get_status(
        self,
        credentials: OAuthCredentials,
        checkpoint: Mapping[str, Any] | None,
        external_post_id: str | None,
    ) -> PublishResult:
        """Read-only. Must never create, upload or publish anything.

        PUBLISHED, PROCESSING and FAILED describe an existing post or upload.
        QUEUED means it is proven that nothing was posted, so ``publish`` may run again.
        NEEDS_RECONCILIATION means that cannot be determined.
        """
        ...

    async def revoke_access(self, credentials: OAuthCredentials) -> None: ...


class OAuthStateStore(Protocol):
    async def add(self, record: OAuthStateRecord) -> None: ...

    async def consume(
        self, state_hash: str, provider: ProviderName, now: datetime
    ) -> OAuthStateRecord | None:
        """Atomically mark an unused, unexpired state as used. At most one caller wins."""
        ...


class AccountStore(Protocol):
    async def get_for_user(self, user_id: str, account_id: str) -> SocialAccount | None: ...

    async def list_for_user(self, user_id: str) -> list[SocialAccount]: ...

    async def connect(
        self,
        user_id: str,
        provider: ProviderName,
        account: ProviderAccount,
        token_expires_at: datetime | None,
        seal: Sealer,
        now: datetime,
    ) -> SocialAccount: ...

    async def update_tokens(
        self,
        user_id: str,
        account_id: str,
        expected_token_version: int,
        tokens: SealedTokens,
        token_expires_at: datetime | None,
        scopes: tuple[str, ...],
        now: datetime,
    ) -> bool: ...

    async def mark_reauth_required(
        self, user_id: str, account_id: str, expected_token_version: int, now: datetime
    ) -> bool: ...

    async def disconnect(self, user_id: str, account_id: str, now: datetime) -> bool: ...

    async def list_expiring(
        self, provider: ProviderName, before: datetime, limit: int
    ) -> list[SocialAccount]: ...

    async def list_not_on_key(
        self, key_version: int, after_id: str, limit: int
    ) -> list[SocialAccount]: ...

    async def replace_ciphertexts(
        self, account: SocialAccount, tokens: SealedTokens, now: datetime
    ) -> bool: ...


class JobStore(Protocol):
    async def create(self, new: NewJob, now: datetime) -> tuple[PublishingJob | None, bool]: ...

    async def get_for_user(self, user_id: str, job_id: str) -> PublishingJob | None: ...

    async def get_by_idempotency_key(self, user_id: str, key: str) -> PublishingJob | None: ...

    async def list_for_user(
        self,
        user_id: str,
        *,
        status: PublishStatus | None = None,
        provider: ProviderName | None = None,
        before: tuple[datetime, str] | None = None,
        limit: int = 50,
    ) -> list[PublishingJob]: ...

    async def cancel_for_user(self, job: PublishingJob, now: datetime) -> bool: ...

    async def retry_for_user(self, job: PublishingJob, now: datetime) -> bool: ...

    async def fail_waiting_for_account(
        self, user_id: str, account_id: str, error_code: str, error_message: str, now: datetime
    ) -> int: ...

    async def find_due_scheduled(self, now: datetime, limit: int) -> list[PublishingJob]: ...

    async def promote_scheduled(self, job: PublishingJob, now: datetime) -> bool: ...

    async def find_claimable(self, now: datetime, limit: int) -> list[PublishingJob]: ...

    async def claim(
        self, job: PublishingJob, owner: str, expires_at: datetime, now: datetime
    ) -> ClaimedJob | None: ...

    async def renew_lease(
        self, job: PublishingJob, expires_at: datetime, now: datetime
    ) -> PublishingJob | None: ...

    async def save_checkpoint(
        self,
        job: PublishingJob,
        encrypted_checkpoint: str,
        lease_expires_at: datetime,
        now: datetime,
    ) -> PublishingJob | None: ...

    async def finish_step(self, job: PublishingJob, outcome: JobOutcome, now: datetime) -> bool: ...

    async def resolve_unleased(
        self, job: PublishingJob, outcome: JobOutcome, now: datetime
    ) -> bool: ...

    async def release_lease(self, job: PublishingJob, now: datetime) -> bool: ...

    async def find_needing_reconciliation(
        self, now: datetime, limit: int
    ) -> list[PublishingJob]: ...

    async def find_stale_processing(
        self, updated_before: datetime, now: datetime, limit: int
    ) -> list[PublishingJob]: ...

    async def list_checkpoints_not_on_key(
        self, key_prefix: str, after_id: str, now: datetime, limit: int
    ) -> list[PublishingJob]: ...

    async def replace_checkpoint(
        self, job: PublishingJob, encrypted_checkpoint: str, now: datetime
    ) -> bool: ...

    async def start_attempt(self, job: PublishingJob, now: datetime) -> str: ...

    async def close_attempt(
        self,
        attempt_id: str,
        outcome: AttemptOutcome,
        now: datetime,
        error_code: str | None = None,
        error_message: str | None = None,
    ) -> bool: ...

    async def close_abandoned_attempts(self, job: PublishingJob, now: datetime) -> int: ...

    async def list_attempts_for_user(
        self, user_id: str, job_id: str
    ) -> list[PublishingAttempt]: ...


class JobQueue(Protocol):
    """Hands out leased work. Replaceable by Cloudflare Queues, SQS or Celery."""

    async def claim(self, limit: int) -> list[ClaimedJob]: ...

    async def release(self, job: PublishingJob) -> None: ...
