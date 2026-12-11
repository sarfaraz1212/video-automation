# Limitations

**Nothing in this build has been verified against a live API.** Items marked "docs" were read in
official documentation during the build but never exercised.

## Unverified details (`# VERIFY` in code)

| Area | To check |
|---|---|
| D1 | JSON numbers and `null` are accepted in `params` (the API reference types them as strings) |
| D1 | Response shape `{success, result:[{success, results, meta:{changes}}]}` |
| D1 | **`meta.changes` is exact** for conditional writes. Documented only as a rough indication; claiming, refresh and OAuth state depend on it |
| YouTube | Error `reason` strings |
| YouTube | `/shorts/{id}` URL form (`watch?v=` is the safe fallback) |
| YouTube | Description limit (5000 bytes; the code counts characters) and tag limit (500) |
| Instagram | Bearer header accepted on all `graph.instagram.com` calls used |
| Instagram | Error codes and subcodes |
| Instagram | `account_type` values for professional accounts |
| Instagram | 60 s container polling interval |
| Instagram | No token revocation endpoint known: disconnect deletes tokens locally only |
| Instagram | Finding the media id after a lost publish response: matched by caption and time in `/me/media` |
| Instagram | **A container still `FINISHED` 10 minutes after `media_publish` is treated as not published.** This is a judgment call, not a documented guarantee |

## Provider limits

**YouTube**
- There is no "Shorts" flag. YouTube classes square or vertical videos up to 3 minutes as Shorts
  (docs). An upload is never guaranteed to become a Short.
- Uploads from unverified API projects may be locked to private until Google's audit.
- Quota costs and limits belong to your project; none are hardcoded.

**Instagram**
- Reels (docs): MP4 or MOV, H.264 or HEVC, AAC, 3 s to 15 min, up to 300 MB, caption 2200
  characters, 30 hashtags, 20 mentions.
- Daily publish limit: official pages say both 50 and 100, so it is read from
  `content_publishing_limit` at publish time.
- Refresh needs a token at least 24 hours old and not expired (docs).
- No PKCE is documented, so none is sent.
- A timed-out container creation is retried and can leave an orphaned, unpublished container.

## This module

- No pytest suite. `scripts/smoke_e2e.py` is a single scripted run against fakes.
- Videos are not probed: duration, codecs and aspect ratio are not checked before upload.
- A job whose worker process dies on every run is reclaimed repeatedly without using up retries.
- A job in `NEEDS_RECONCILIATION` is rechecked for 7 days, then stays there. There is no
  endpoint to resolve it by hand.
- The rate limiter works per process only.
- A lost D1 response may hide a write that applied; it is not retried.
- `validate_fetch_url` is not used by the providers (the server fetches no media URL). If you add
  such a fetch, connect to the returned address to prevent DNS rebinding.
