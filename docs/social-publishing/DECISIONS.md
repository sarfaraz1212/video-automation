# Decisions

## Schema additions
- `social_accounts.account_type`: `ProviderAccount` has it and the UI will need it.
- `publishing_jobs.failure_count`, separate from `attempts`: every worker run (including processing polls) is an attempt, so counting polls against the 5-attempt retry budget would fail healthy Reels.
- `UNIQUE(social_accounts.id, user_id)` plus a composite FK from jobs: the database itself rejects a job that points at another user's account.
- `token_version`, `version`, `attempts`, `failure_count` default to 0; index on `oauth_states.expires_at` for purging.
- `encryption_key_version` is nullable: a disconnected account holds no tokens.

## Security
- `PublishContext` and `AssetStore` carry `user_id`: asset lookups must be tenant-scoped, which the prompt did not state.
- `PublishContext` carries `provider_account_id`: Instagram publish URLs need it.
- OAuth state consumption also matches `provider`: a YouTube state cannot be used on the Instagram callback.
- State is consumed before the binding check: a failed check burns the state.
- Media host allowlist is exact match, no wildcards: simpler and stricter.
- Log redaction treats any 32+ character opaque string as a secret; only `job_id` and `account_id` fields are exempt (Meta app secrets look like our IDs).
- Logged exceptions include type and frames, never the message: messages can carry provider payloads.

## Persistence
- Job creation is one `INSERT ... SELECT ... ON CONFLICT DO NOTHING`: ownership, active status and idempotency are settled atomically, with no error-message parsing.
- `release_lease` expires the lease but keeps `lease_owner`, so the next claim is flagged as a reclaim and reconciled.
- Checkpoint writes and lease renewal require a live lease: a stale worker cannot proceed to publish.
- The SQLite migration runner uses one transaction per file. The "no multi-statement transactions" rule is applied to application state changes.
- `rows_affected` for D1 comes from `meta.changes`; a missing value is an error, never 0.

## Spec conflict
- A revoked grant must fail pending jobs, but the state diagram has no `SCHEDULED → FAILED` or `QUEUED → FAILED`. Decision: allow both, only for `AuthorizationRevoked`. `fail_waiting_for_account` implements it.

## Smaller choices
- Added `timestamps.py`, `repositories/migrate.py`, `shared/key_rotation.py`.
- Added error codes `upload_limit_exceeded`, `decryption_failed`, `storage_unavailable` and a `StorageError` class.
- Key rotation CLI is `integrations/rotate_keys.py`.
- Services depend on `AccountStore`, `JobStore`, `OAuthStateStore` protocols in `contracts.py`.
- App URLs must be https, with http allowed only for localhost.
- No pytest suite, at the user's request. `scripts/smoke_e2e.py` is excluded from lint and type checks.

## Providers
- `get_status` returning QUEUED means "proven not posted".
- YouTube: `final_sent` is saved before the last chunk; only then can a lost session be ambiguous.
- YouTube: the checkpoint is saved before every chunk, which also renews the lease.
- YouTube: `made_for_kids` has no default; it is a legal declaration.
- Instagram: OAuth token endpoints are unversioned, as documented; all Graph calls use `META_GRAPH_API_VERSION`.
- Instagram: an ERROR or EXPIRED container is dropped from the checkpoint so a retry makes a new one.
- Instagram tokens refresh 7 days before expiry, with a worker sweep for idle accounts.

## Orchestration
- Added `services/job_runner.py`, `services/job_queue.py`, `services/state_machine.py`, `shared/checkpoints.py`.
- Retries exhausted while a checkpoint exists go to NEEDS_RECONCILIATION, not FAILED.
- About 1500 worker runs (roughly a day of polling) caps PROCESSING.
- An unexpected exception in a job step counts against the retry budget instead of looping.
- The list cursor is the last job id, looked up per user.
- Shutdown grace is 25 s, a constant.
- The worker refuses to start without an `AssetStore`.
- API docs pages are disabled by default.
