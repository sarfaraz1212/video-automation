# Security

## Threats and controls

| Threat | Control |
|---|---|
| Database leak | AES-256-GCM for tokens, PKCE verifiers and checkpoints; keys only in the environment |
| Ciphertext copied to another row or column | AAD binds table, row and field |
| Reading another tenant's data | `user_id` in every request query; not-owned is 404; composite FK from jobs to accounts |
| Publishing another tenant's video | `AssetStore` is called with `user_id` and must enforce ownership (**host's duty**) |
| OAuth CSRF or account-linking attack | One-time hashed state, browser binding cookie, session user match |
| Code interception | PKCE S256 for Google. Instagram Login documents none |
| Open redirect | Redirect targets come only from configuration |
| SSRF | HTTPS only, host allowlist, no IP literals, userinfo or odd ports; upload URIs must be Google's |
| Secrets in logs | Redaction filter; exception messages never logged; httpx URL logging off |
| Secrets in responses | Allowlisted response models; generic 500; input never echoed |
| Duplicate posts | Idempotency key, leases, write-ahead checkpoints, reconciliation |
| Stale token overwrite | `token_version` conditional update |
| Abuse | Per-user token bucket (single instance only) |

## Not covered here

User authentication, CSRF for cookie sessions, request body limits, edge rate limiting, video
content scanning, audit logging, and protection of a host or process that holds the keys.

## Key rotation

1. Generate a new 32-byte key.
2. Add it as the next version: `TOKEN_ENCRYPTION_KEYS=1:<old>,2:<new>`. Keep the active version
   at 1 and restart **all** API and worker processes, so each can read version 2.
3. Set `TOKEN_ENCRYPTION_ACTIVE_VERSION=2` and restart them again.
4. Run `python -m integrations.rotate_keys` until it reports `skipped=0`. Leased jobs are not
   touched, so run it again after they finish; check that it reports `rotated=0`.
5. Wait at least 10 minutes (pending OAuth states), then remove key 1.

Keep old keys with any database backup that still needs them. If a key leaks, rotate, then
revoke and reconnect accounts: re-encryption does not protect tokens already stolen.
