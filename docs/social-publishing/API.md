# API

All routes except the OAuth callback require the host's authentication. `user_id` comes only
from the `AuthProvider`. Something you do not own is a 404. Interactive docs are disabled.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/integrations` | Providers, capabilities, `configured` |
| GET | `/api/integrations/{provider}/connect` | `{authorization_url}` plus binding cookie. Rate limited |
| GET | `/api/integrations/{provider}/callback` | 303 to `FRONTEND_CALLBACK_URL?status=…&provider=…[&error=…]` |
| GET | `/api/social-accounts` | Your accounts |
| DELETE | `/api/social-accounts/{id}` | 204. Revokes where possible, wipes tokens, fails waiting jobs |
| POST | `/api/publish` | `Idempotency-Key` header required. Rate limited |
| GET | `/api/publish/{id}` | Job and `history` |
| GET | `/api/publish` | `status`, `provider`, `limit` (1-99), `cursor` |
| POST | `/api/publish/{id}/retry` | From FAILED. Rate limited |
| POST | `/api/publish/{id}/cancel` | From SCHEDULED or QUEUED |

## Create a job

```http
POST /api/publish
Idempotency-Key: 7f1c0b2e-upload-42

{
  "social_account_id": "6c2fe01ff5194c5a919b0861d6340415",
  "asset_id": "demo",
  "title": "My clip",
  "caption": "Description",
  "scheduled_at": "2027-01-05T10:00:00Z",
  "options": {"made_for_kids": false, "privacy_status": "private", "tags": ["demo"]}
}
```

201 for a new job, 200 for a repeat of the same key and body, 409 for the same key with a
different body.

```json
{
  "id": "…", "social_account_id": "…", "asset_id": "demo", "provider": "youtube",
  "title": "My clip", "caption": "Description", "status": "SCHEDULED",
  "scheduled_at": "2027-01-05T10:00:00Z", "external_post_id": null, "external_url": null,
  "attempts": 0, "next_retry_at": null, "created_at": "…", "updated_at": "…",
  "published_at": null, "error": null
}
```

YouTube options: `made_for_kids` (required), `privacy_status`, `category_id`, `tags`.
YouTube needs a `title`. Instagram options: `share_to_feed`, `thumb_offset_ms`; no `title`.

## Errors

```json
{"error": {"code": "validation_failed", "message": "The title is too long."}}
```

| Status | Codes |
|---|---|
| 400 | `oauth_state_invalid` |
| 401 | `unauthorized` |
| 403 | `permission_denied` |
| 404 | `resource_not_found` |
| 409 | `idempotency_conflict`, `invalid_transition`, `account_not_active` |
| 422 | `validation_failed`, `media_rejected` |
| 429 | `rate_limited` |
| 500 | `internal_error`, `decryption_failed` |
| 503 | `configuration_error`, `storage_unavailable` |

Job `error.code` can also be: `authorization_revoked`, `token_expired`, `quota_exceeded`,
`upload_limit_exceeded`, `provider_unavailable`, `ambiguous_outcome`.
