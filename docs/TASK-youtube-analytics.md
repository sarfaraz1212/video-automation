# Plan: per-video analytics, re-upload of weak videos, API limits left

Status: BUILT 2026-12-12, not committed. Code: api/integrations/youtube/insights.py, api/integrations/api/insights.py, migration 0002, admin posts/insights.tsx and the limits card on Connections. Checked by api/integrations/smoke_e2e.py (0 failures). Not yet used on the live channel: needs the API restart and a reconnect (new analytics scope), and the YouTube Analytics API enabled in Google Cloud.

## What exists today

- The Connections page connects YouTube (Google OAuth, scopes `youtube.upload` + `youtube.readonly`). `Panjab Animated` is connected and active.
- `api/posts.py` + the Posts page list published posts with views/likes/comments, but they sign in with the OLD env vars `YT_*` / `IG_*`, not with the connected account. Those vars are not set in `api/.env`, so the page is empty for this channel.
- The publish module keeps one `publishing_jobs` row per upload (asset id, title, account, external video id, status). This is the link between a render and its YouTube video.
- `youtube/mapper.py` already has `next_quota_reset` (midnight Pacific). `youtube/capabilities.py` says `daily_publish_limit=None`.

## Facts checked (and not)

- Daily quota resets at midnight Pacific; the default project quota is 10,000 units. Sources: Google "determine quota cost".
- There is NO documented call that returns the quota left. Google shows it only on the API Console Quotas page. So "left" has to be counted here.
- `videos.insert` cost is quoted as 1600 units in the quota calculator but Google's newer pages also mention a separate "100 uploads per day" bucket. Not settled; the number becomes a setting, default 1600.
- `videos.delete` costs 50 units and needs a wider scope than we have (`youtube.force-ssl`).
- NOT confirmed: whether the Analytics API (`reports.query`) returns thumbnail impressions and click-through rate. The Reporting API has them; the search for the query API was inconclusive. Step 2 tests it live before any screen depends on it.

## Build steps (in this order, each one shippable)

1. **Wire Posts to the connected account.** `posts.py` takes its YouTube token from the module (`credentials_for`) instead of `YT_*`. Result: Posts shows Panjab Animated's videos with views, likes, comments. Smallest change, and everything after builds on it.
2. **Per-video analytics.** New scope `yt-analytics.readonly` (reconnect once; the YouTube Analytics API must be enabled in the Google project). New endpoint `GET /api/analytics/youtube/{video_id}` returns, for the video's life so far: views, watch time, average view duration and percentage, likes, comments, shares, subscribers gained, views by day, traffic source (Shorts feed, search, suggested, external), and impressions + CTR if step 2's test shows the API gives them. Page: a per-video panel (click a post) with a daily-views chart and those numbers, plus a "how it compares" line against the channel's median.
3. **Low-views flag.** A video counts as low when it is at least `N` days old and under `V` views (defaults below), or under `P`% of the channel's median for videos of that age. Shown as a badge on the post and on the video's page. No automatic action.
4. **Re-upload.** A "Re-upload" button on a flagged video: pre-fills a new publish job from the SAME render (looked up through `publishing_jobs.asset_id`), with an editable title/description, and links the new job to the old one (`reupload_of`). The old video is left up by default. Optional "delete the old video after the new one is live", which needs the `youtube.force-ssl` scope and a second reconnect, and costs 50 units. Idempotency key stays per job so a double-click cannot upload twice.
5. **API limits left.** A small ledger table (day in Pacific time, units used, uploads done), written by the YouTube client on every call using the unit costs above. A "Limits" card on Connections: YouTube uploads used today, units used of the daily cap, estimated uploads left, time until reset; a warning when a publish would not fit. It also records `uploadLimitExceeded` answers (the per-channel daily upload cap seen on 24 Nov) and shows "blocked until reset". Instagram's real number comes from its `content_publishing_limit` endpoint (used out of 100 in 24 h) once Instagram is connected.

## Decisions for the user (defaults chosen if you just say go)

| Question | Default |
|---|---|
| What is "low views"? | 7 days old and under 100 views, or under 25% of the channel median |
| Re-upload deletes the old video? | No. Old one stays; you can opt in per re-upload (needs the extra scope) |
| Daily quota cap and upload cost | 10,000 units and 1600 per upload (editable in `api/.env`) |

## What you must do

- Enable **YouTube Analytics API** in Google Cloud project `winter-joy-515617-d4`.
- Reconnect YouTube once after step 2 (new scope). Again after step 4 only if you want the delete option.
- The consent screen is in Testing, so Google expires the login every 7 days; publishing the screen removes that.

## Out of scope

Editing a published video's title or thumbnail, comment management, Instagram analytics (waits for the Instagram connection), automatic re-upload without a click.

## Checks per step

- Steps 1-2: call the live channel, compare against Studio numbers.
- Step 4: unit test the job-linking and the double-click case; one real re-upload only after you say go (it publishes on a public channel).
- Step 5: unit test the Pacific-day rollover and the cost table.
