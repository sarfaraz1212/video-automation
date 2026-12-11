# Plan: publish finished films to YouTube and Instagram from the panel

Status: built 2026-12-11 (steps 1–4 and 6). YouTube still needs a Google OAuth client in `api/.env`. Step 5 (Instagram) and step 7 (live checks) are still to do. Source: `social-publishing.zip` (Downloads), a separate module of about 5.4k lines.

## Context
Today nothing uploads. `api/accounts.py` only checks that the env tokens (`YT_*`, `IG_*`) work, and `api/posts.py` only lists posts that are already up. The zip is a finished publishing module: OAuth connect, encrypted tokens, a job queue with idempotency, scheduling, retries, reconciliation and a worker, for YouTube (Shorts) and Instagram (Reels).
**It has never been run against Google, Meta or Cloudflare and has no test suite** (its own `docs/LIMITATIONS.md`). So the plan treats it as untrusted until a private YouTube upload works end to end.

## What the module needs from us (its two ports)
- `AuthProvider.authenticate(request) -> AuthenticatedUser | None`: who is calling.
- `AssetStore.describe / read(offset, length) / public_url`: the video bytes, and an https URL Meta can fetch.
Everything else (DB, worker, routes, providers) ships with it. `bootstrap.build_container(auth=, assets=)` wires it.

## How it fits what we have
- **Panel → API:** the panel forwards `/api/integrations`, `/api/social-accounts` and `/api/publish` to the API's `/social` mount under the same names (`admin/src/lib/social-proxy.ts`). So the OAuth binding cookie and the callback land on the panel's own origin. The names must stay the same, because that cookie is scoped to `/api/integrations/<provider>/callback`.
- **Auth:** bearer tokens from `auth.read_token` (no cookies), so the module's CSRF warning does not apply.
- **Films:** `pipeline/runs/<run_id>/video/renders/<name>`, already served with a path guard by `video_render` in `api/app.py`.
- **DB:** the module keeps its own SQLite file. It stays out of the admin DB and off D1, so it never touches the D1 free-tier write limit.
- **Deps:** Python 3.13 already has fastapi, pydantic, httpx and cryptography. Only `pydantic-settings` is missing.

## Steps

### 1. Bring the module in
- Delete the untracked stub `api/integrations/` (`error.py`, `contracts.py`, empty `youtube/` and `instagram/`). It is an earlier start with a different, synchronous contract, and the zip's package replaces it.
- Copy the zip's `integrations/` package to `api/integrations/`. It imports itself as `integrations.*`, and the API runs from `api/`, so the imports work unchanged.
- Copy `migrations/0001_initial.sql` to `api/integrations/migrations/` and point the migrate call at it. Add `scripts/smoke_e2e.py` as `api/integrations/smoke_e2e.py`. Its docs go to `docs/social-publishing/`.
- Add `pydantic-settings>=2.3` and `cryptography>=42` to `api/requirements.txt`.
- Check: `python -I integrations/smoke_e2e.py` passes (fake providers, no network).

### 2. Host glue: one new file, `api/social_host.py` (~60 lines)
- `PanelAuth`: reads the bearer token with `auth.read_token` + `auth.find_user` (the same check as `require_user`) and returns `AuthenticatedUser("channel")`.
  **Decision:** every panel user is one tenant, because there is one channel. Then any admin sees and uses the same connected accounts. Per-user tenants would mean each admin connects their own YouTube.
- `RenderAssets`: `asset_id` = `"<run_id>/<render name>"`. It resolves the path with the same guard as `video_render` (move that guard into one small helper that both use). `describe` returns size and mime type, `read` does a ranged read in `asyncio.to_thread`, and `public_url` = `SOCIAL_MEDIA_BASE_URL + "/" + asset_id` (step 5).
- `container()` = `build_container(auth=PanelAuth(), assets=RenderAssets())`. `if __name__ == "__main__": asyncio.run(worker.run(container()))` starts the worker.

### 3. Mount it in the API
- In `api/app.py`: `app.mount("/social", create_app(social_host.container()))`. The module keeps its own error format and middleware. Its routes become `/social/api/...`. Without a complete `api/.env` nothing is mounted, and the API prints which settings are missing.
- Starlette does not run a mounted app's lifespan, so the container's httpx client is never closed on shutdown. That is harmless for a dev server.
- `run.py` must not log access lines, because the OAuth callback URL carries the code: `uvicorn.run(..., access_log=False)`.
- Config goes in `.env` (template from the zip's `.env.example`): `SQLITE_PATH=<repo>/pipeline/data/publishing.db` (gitignored), `TOKEN_ENCRYPTION_KEYS`, `GOOGLE_*`, `FRONTEND_CALLBACK_URL=http://localhost:3000/dashboard/connections`. Leave `META_*` empty until step 5. The redirect URI to register with Google is `http://localhost:3000/api/integrations/youtube/callback`. Open the panel at `localhost`, not `127.0.0.1`, or the cookies do not match. Google allows `http://localhost` for a Web client.

### 4. Worker process
- `python api/social_host.py` runs the worker as its own process, next to the API. Start it the same way the API is started (hidden window), and add it to the startup notes in memory.
- It must be running for anything to publish. Jobs only wait in `QUEUED` while it is down, so nothing is lost.

### 5. Instagram (later, blocked on a public https host)
Meta needs an **https** redirect URI and fetches the Reel from a **public https URL**. Neither works on localhost. Options, in order of preference:
1. A Cloudflare Tunnel (we already use Cloudflare) to a tiny route that serves only `renders/` files, plus the callback. Set `SOCIAL_MEDIA_BASE_URL` and `ALLOWED_MEDIA_HOSTS` to the tunnel host.
2. An R2 bucket with a public URL: copy the render there before the job runs. This means more code and a storage bill.
Plus Meta app setup and App Review (`docs/social-publishing/PROVIDER_SETUP.md`). Until then, Instagram simply shows as "not configured".

### 6. Panel
- **Connections page** (`/dashboard/connections`, also the OAuth return page): calls `GET /api/integrations` (providers + configured), `GET /api/social-accounts`, Connect (gets `authorization_url`, then `window.location`) and Disconnect. It shows `?status=&error=` after the return.
  It replaces the env-based "connected" check (`/connections/status`) once YouTube connects here. `posts.py` keeps its env tokens for now.
- **Publish card on the video page** (`videos/[id]`), shown only when a render exists. It holds the account, the render, the title (default: run topic), the caption, YouTube `made_for_kids` (required, no default: it is a legal declaration), privacy (**default `private`**), and optional schedule time.
  It POSTs `/api/publish` with `Idempotency-Key: <run_id>/<render>/<account_id>`, so a double click cannot post twice.
- **Job list**: on the same card, `GET /api/publish?limit=99` filtered to this run's asset ids, with status, link, Retry and Cancel.
- New calls go into `admin/src/lib/api.ts` next to the existing ones.

### 7. Prove it live before trusting it
1. Connect the real YouTube channel, then publish one existing render as **private**. Check it appears, the link works, and the job is `PUBLISHED`.
2. Stop the worker mid-upload and start it again: it resumes and does not make a second video.
3. Disconnect: pending jobs go `FAILED`, and the token is revoked at Google.
4. Only then use `public` or schedule a real post.

## Not doing (now)
- No auto-publish from n8n after a render. Publishing stays a person's click (films render regardless of problems, see memory).
- No D1 backend for the module, no multi-tenant users, no pytest suite beyond the smoke run and the live checks above.
- No video probing before upload (duration, codec, aspect ratio). YouTube decides "Short" from vertical and ≤3 min itself.

## Risks
- Unverified against live APIs. Step 7 is where bugs will show.
- A Google project that is not verified may lock uploads to private until Google's audit.
- `NEEDS_RECONCILIATION` jobs have no manual resolve endpoint. Check them by hand on the channel.
- The rate limiter is per process. That is fine for one API process.
