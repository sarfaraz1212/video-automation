# Handoff: social publishing, analytics and R2 (2026-12-12)

For the next session. Read this, then `docs/TASK-youtube-analytics.md` and `docs/social-publishing/PROVIDER_SETUP.md`.
Nothing from this work is committed yet. Run `git status` first, then ask Razz whether to commit on main.

## State

| Piece | State |
|---|---|
| YouTube connection | Connected as Panjab Animated (`@panjabanimated`) through the panel. Google client reused from the old clipper project (`E:\clipper\secrets`, Google project `winter-joy-515617-d4`). Granted scopes are still upload + readonly: **the analytics permission needs a disconnect and reconnect**. |
| YouTube analytics, low-views flag, re-upload, limits card | Built (`api/integrations/youtube/insights.py`, `api/integrations/api/insights.py`, migration 0002, admin `posts/_components/insights.tsx`, limits card in `connections.tsx`). Smoke-tested with fakes only. The Analytics API must be enabled in Google Cloud (Razz said done). |
| Instagram connection | Connected as `panjabanimated` (Business) by pasting a Unified Login token (`INSTAGRAM_ACCESS_TOKEN` in `api/.env`, now also encrypted in the database). Permissions include `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`. |
| Instagram analytics | Built and verified live: two Reels with about 105k and 118k views. Lifetime totals only. |
| Instagram posting | Code path exists. **Never run for real.** Needs the R2 flow below. |
| R2 flow | Built (`api/r2.py`, `api/test_r2.py`, `social_host.RenderAssets.public_url`). Bucket `reels-temp` created with wrangler, public dev URL `https://pub-ea4fe2ae1cb04b71a2c63ef4daddaa7d.r2.dev`, 1-day expiry rule `expire-temp-videos`. `api/.env` has `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`, and `ALLOWED_MEDIA_HOSTS` set to the r2.dev host. **`R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are blank**: wrangler cannot make S3 keys; Razz must create them in the dashboard (R2 > Manage API tokens, Object Read & Write on `reels-temp`) and paste them into `api/.env`. The signature has never been checked against real R2. |
| R2 via wrangler (no S3 keys needed) | `api/r2.py` `WranglerR2` is used when the three S3 keys are blank: it runs `wrangler r2 object put --remote` with the Cloudflare login already on this PC. It archives every render privately at `video-animation/panjabanimated/<run id>/<render>` (`R2_ARCHIVE_BUCKET`) and puts a hashed public copy in `reels-temp`. A text probe through wrangler was fetched back from the public URL (works). The last self-test with a fake mp4 was interrupted mid-run: **check for and delete** `reels-temp/<hash>.mp4` and `video-animation/panjabanimated/selftest-run/selftest.mp4` and `reels-temp/probe/r2probe.txt` (`wrangler r2 object list/delete ... --remote`). The S3 keys in the row above are now optional. |
| Posts page | Lists YouTube and Instagram from the connected accounts (`posts.py` falls back to `social_host.youtube_login()/instagram_login()`). Analytics button on every post. |

## Next steps, in order

1. Razz: restart the API (`cd api; .\.venv\Scripts\python.exe run.py`), reconnect YouTube, fill the two R2 keys.
2. Check YouTube analytics live: run `Insights.report("9oC_J_74IAY")` (script pattern in the scratchpad `ins_check.py`) and compare with Studio. Confirm whether `videoThumbnailImpressions` is accepted; if not, drop it from the panel and say so.
3. Real R2 test: upload one small file with `r2.R2(env).publish(...)`; fix signing if R2 answers 403 (check path-style URL, `UNSIGNED-PAYLOAD`, region `auto`).
4. One real Reel from a render through the panel, only after Razz says go (it publishes publicly). Watch `publishing_jobs`, the worker (`api\.venv\Scripts\python.exe api\social_host.py`) must be running.
5. Click through the Analytics panel in a browser (never done), fix what is off.
6. Commit and push to main when Razz says so (trailer: Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>).

## Open decisions for Razz

- Move secrets out of `api/.env` into a profile folder (`%APPDATA%\video-automation\secrets.env`) with the token encryption key in Windows Credential Manager. Cloudflare cannot serve secrets to local programs, so not Cloudflare. Razz said "nvm for now".
- Publish the Google consent screen so the YouTube login stops expiring every 7 days (Testing mode).
- Instagram app is unpublished (development mode): works for Razz's own account only; public use needs Meta review.

## Gotchas

- `api/.env` is read only by the module's pydantic settings, not put in `os.environ`. Use `social_host.env_value(name)` for anything else.
- Run Python for the API with `api\.venv\Scripts\python.exe`; add `-X utf8` for Hindi/emoji output; `-I` ignores `PYTHONIOENCODING`.
- Tests: `cd api; .\.venv\Scripts\python.exe -X utf8 -m integrations.smoke_e2e` (expect `FAILURES: 0`), `python test_r2.py`.
- Admin: `npx tsc --noEmit` and `npx biome check --write <paths>`; the panel is a production build, so `npm run build` and restart (`cmd /c npm run start`) after panel changes.
- The Nadir Shah run (`pipeline/runs/20261212-121813-...`) was stuck in Research because Docker Desktop was not running (Ollama on :11435 down). The 10 Gurus run (`20261211-103554-...`) still needs n8n up and "Continue from Scenes"; it uses the scratch voice.
- YouTube quota left cannot be read from YouTube; the limits card counts our own calls (default 10,000 units, 1,600 per upload, `GOOGLE_DAILY_QUOTA_UNITS` / `GOOGLE_UPLOAD_COST_UNITS`).
- The one video on the channel went out through the old clipper, so it has no render and cannot be re-uploaded from the panel. The same is true of both Instagram Reels.
- Meta Graph version `v25.0` in `META_GRAPH_API_VERSION` came from a search result, not from Meta's docs. Check the app dashboard.
- Never print or paste tokens, `api/.env` values, or the Meta app secret into chat or logs.
