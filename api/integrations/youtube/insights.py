"""How a YouTube video is doing, which ones are low, re-uploading from the same render, and the API limits left."""

import json
import statistics
import time
from datetime import UTC, datetime, timedelta, tzinfo
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from integrations.bootstrap import Container
from integrations.errors import (
    PermissionDenied,
    ProviderUnavailable,
    QuotaExceeded,
    ResourceNotFound,
    ValidationFailed,
)
from integrations.models import AccountStatus, ProviderName, PublishRequest, SocialAccount
from integrations.timestamps import format_ts
from integrations.youtube.capabilities import SCOPE_ANALYTICS, SCOPE_MANAGE

DATA = "https://www.googleapis.com/youtube/v3"
ANALYTICS = "https://youtubeanalytics.googleapis.com/v2/reports"
DELETE_COST = 50
READ_COST = 1
CACHE_SECONDS = 120
LOW_DAYS, LOW_VIEWS, LOW_PCT = 7, 100, 25
_cache: dict[str, tuple[float, Any]] = {}


def _pacific() -> tzinfo:
    try:
        return ZoneInfo("America/Los_Angeles")
    except ZoneInfoNotFoundError:
        return UTC  # shortcut: no tz database, so the day edge is off by hours; install tzdata


def pacific_day(now: datetime) -> tuple[str, datetime, datetime]:
    """The quota day `now` falls in: its date, when it began and when it ends (UTC). Quota resets at Pacific midnight."""
    tz = _pacific()
    local = now.astimezone(tz)
    start = datetime(local.year, local.month, local.day, tzinfo=tz)
    nxt = local.date() + timedelta(days=1)
    return local.date().isoformat(), start.astimezone(UTC), datetime(nxt.year, nxt.month, nxt.day, tzinfo=tz).astimezone(UTC)


def seconds(iso: str) -> int:
    """PT1H2M3S -> 3723"""
    import re

    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    d, h, mi, s = (int(x or 0) for x in m.groups()) if m else (0, 0, 0, 0)
    return d * 86400 + h * 3600 + mi * 60 + s


def low_verdict(
    age_days: float, views: int, median: float | None, days: int = LOW_DAYS, floor: int = LOW_VIEWS, pct: int = LOW_PCT
) -> list[str]:
    """Why a video counts as low, as plain reasons; empty when it does not (or is too new to say)."""
    if age_days < days:
        return []
    reasons = []
    if views < floor:
        reasons.append(f"under {floor} views after {days}+ days")
    if median and views < median * pct / 100:
        reasons.append(f"under {pct}% of the channel median ({round(median)} views)")
    return reasons


def _table(body: dict[str, Any]) -> list[dict[str, Any]]:
    names = [c["name"] for c in body.get("columnHeaders") or []]
    return [dict(zip(names, row, strict=False)) for row in body.get("rows") or []]


class Insights:
    def __init__(self, container: Container, user_id: str) -> None:
        self._c = container
        self._user = user_id

    # ------------------------------------------------------------------------------------------------------ plumbing

    async def _account(self, provider: ProviderName = ProviderName.YOUTUBE) -> SocialAccount:
        accounts = [
            a for a in await self._c.accounts.list_for_user(self._user)
            if a.provider is provider and a.status is AccountStatus.ACTIVE
        ]
        if not accounts:
            raise ResourceNotFound(f"Connect {provider.value.capitalize()} first (Connections page).")
        return accounts[-1]

    async def _count(self, units: int) -> None:
        day, _, _ = pacific_day(self._c.clock())
        await self._c.db.execute(
            "INSERT INTO api_usage (day, provider, units, calls) VALUES (?, 'youtube', ?, 1) "
            "ON CONFLICT (day, provider) DO UPDATE SET units = units + excluded.units, calls = calls + 1",
            (day, units),
        )

    async def _call(
        self, account: SocialAccount, method: str, url: str, params: dict[str, str], units: int = READ_COST,
        need: str | None = None,
    ) -> dict[str, Any]:
        creds = await self._c.tokens.credentials_for(account)
        if need and need not in creds.scopes:
            raise PermissionDenied(
                "YouTube was connected before this permission existed. Disconnect it and connect it again.",
                provider="youtube",
            )
        resp = await self._c.http.request(
            method, url, params=params, headers={"Authorization": f"Bearer {creds.access_token.get_secret_value()}"}, timeout=30
        )
        if units:
            await self._count(units)
        if resp.status_code in (200, 204):
            return resp.json() if resp.content else {}
        try:
            err = resp.json().get("error") or {}
        except ValueError:
            err = {}
        reason = ((err.get("errors") or [{}])[0]).get("reason", "")
        message = str(err.get("message") or f"YouTube answered {resp.status_code}.")
        if reason in ("quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"):
            raise QuotaExceeded("YouTube's daily quota is used up. It resets at midnight Pacific time.", provider="youtube")
        if resp.status_code == 403:
            raise PermissionDenied(message, provider="youtube")
        if resp.status_code == 404:
            raise ResourceNotFound("That video is not on this channel.", provider="youtube")
        if resp.status_code == 400:
            raise ValidationFailed(message, provider="youtube")
        raise ProviderUnavailable(message, provider="youtube")

    # ------------------------------------------------------------------------------------------------------- videos

    async def videos(self, days: int = LOW_DAYS, floor: int = LOW_VIEWS, pct: int = LOW_PCT) -> dict[str, Any]:
        account = await self._account()
        key = f"videos:{account.id}"
        hit = _cache.get(key)
        if hit and time.time() - hit[0] < CACHE_SECONDS:
            raw = hit[1]
        else:
            ch = await self._call(account, "GET", f"{DATA}/channels", {"part": "contentDetails", "mine": "true"})
            uploads = (ch.get("items") or [{}])[0].get("contentDetails", {}).get("relatedPlaylists", {}).get("uploads")
            raw = []
            token = None
            while uploads and len(raw) < 200:
                page = await self._call(
                    account, "GET", f"{DATA}/playlistItems",
                    {"part": "contentDetails", "playlistId": uploads, "maxResults": "50", **({"pageToken": token} if token else {})},
                )
                ids = [i["contentDetails"]["videoId"] for i in page.get("items") or []]
                if ids:
                    found = await self._call(
                        account, "GET", f"{DATA}/videos", {"part": "snippet,statistics,contentDetails,status", "id": ",".join(ids)}
                    )
                    raw += found.get("items") or []
                token = page.get("nextPageToken")
                if not token:
                    break
            _cache[key] = (time.time(), raw)
        now = self._c.clock()
        rows = []
        for v in raw:
            published = datetime.fromisoformat(v["snippet"]["publishedAt"].replace("Z", "+00:00"))
            stats = v.get("statistics") or {}
            thumbs = v["snippet"].get("thumbnails") or {}
            rows.append({
                "id": v["id"], "title": v["snippet"]["title"], "published_at": published.isoformat(),
                "age_days": round((now - published).total_seconds() / 86400, 1),
                "views": int(stats.get("viewCount") or 0), "likes": int(stats.get("likeCount") or 0),
                "comments": int(stats.get("commentCount") or 0), "duration_s": seconds(v["contentDetails"]["duration"]),
                "privacy": v["status"]["privacyStatus"],
                "thumbnail": next((thumbs[k]["url"] for k in ("medium", "high", "default") if k in thumbs), ""),
            })
        old = [r["views"] for r in rows if r["age_days"] >= days]
        median = statistics.median(old) if len(old) >= 3 else None
        jobs = await self._jobs_by_video()
        for r in rows:
            r["low"] = low_verdict(r["age_days"], r["views"], median, days, floor, pct)
            j = jobs.get(r["id"])
            r["reuploadable"] = j is not None
            r["reupload"] = j["reupload"] if j else None
        return {"items": rows, "median_views": median, "rule": {"days": days, "views": floor, "pct": pct}}

    async def _jobs_by_video(self, provider: ProviderName = ProviderName.YOUTUBE) -> dict[str, dict[str, Any]]:
        res = await self._c.db.execute(
            "SELECT j.external_post_id AS video, j.id AS job FROM publishing_jobs j "
            "WHERE j.user_id = ? AND j.provider = ? AND j.external_post_id IS NOT NULL",
            (self._user, provider.value),
        )
        out: dict[str, dict[str, Any]] = {r["video"]: {"job": r["job"], "reupload": None} for r in res.rows}
        links = await self._c.db.execute(
            "SELECT l.old_post_id AS old, l.job_id AS job, j.status AS status, j.external_post_id AS video, "
            "l.delete_old AS delete_old, l.old_deleted_at AS deleted FROM publish_links l "
            "JOIN publishing_jobs j ON j.id = l.job_id WHERE j.user_id = ? AND j.provider = ? ORDER BY l.created_at",
            (self._user, provider.value),
        )
        for r in links.rows:
            if r["old"] in out:
                out[r["old"]]["reupload"] = {
                    "job_id": r["job"], "status": r["status"], "video_id": r["video"],
                    "delete_old": bool(r["delete_old"]), "old_deleted": r["deleted"] is not None,
                }
        return out

    async def report(self, video_id: str) -> dict[str, Any]:
        account = await self._account()
        listing = await self.videos()
        video = next((v for v in listing["items"] if v["id"] == video_id), None)
        if video is None:
            raise ResourceNotFound("That video is not on this channel.")
        start = video["published_at"][:10]
        end = self._c.clock().date().isoformat()
        base = {"ids": "channel==MINE", "startDate": start, "endDate": end, "filters": f"video=={video_id}"}
        daily = _table(await self._call(
            account, "GET", ANALYTICS,
            {**base, "dimensions": "day", "sort": "day", "metrics":
                "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,shares,"
                "subscribersGained,subscribersLost"},
            units=0, need=SCOPE_ANALYTICS,
        ))
        sources = _table(await self._call(
            account, "GET", ANALYTICS,
            {**base, "dimensions": "insightTrafficSourceType", "sort": "-views", "metrics": "views,estimatedMinutesWatched"},
            units=0, need=SCOPE_ANALYTICS,
        ))
        views = sum(d["views"] for d in daily)

        def weighted(name: str) -> float | None:
            return round(sum(d[name] * d["views"] for d in daily) / views, 1) if views else None

        totals = {
            "views": views,
            "watch_minutes": round(sum(d["estimatedMinutesWatched"] for d in daily), 1),
            "avg_view_seconds": weighted("averageViewDuration"),
            "avg_view_percent": weighted("averageViewPercentage"),
            "likes": sum(d["likes"] for d in daily), "comments": sum(d["comments"] for d in daily),
            "shares": sum(d["shares"] for d in daily),
            "subscribers_gained": sum(d["subscribersGained"] for d in daily),
            "subscribers_lost": sum(d["subscribersLost"] for d in daily),
        }
        impressions: dict[str, Any]
        try:
            row = _table(await self._call(
                account, "GET", ANALYTICS,
                {**base, "metrics": "videoThumbnailImpressions,videoThumbnailImpressionsClickRate"}, units=0, need=SCOPE_ANALYTICS,
            ))
            r = row[0] if row else {}
            impressions = {"supported": True, "count": r.get("videoThumbnailImpressions"), "ctr": r.get("videoThumbnailImpressionsClickRate")}
        except (ValidationFailed, PermissionDenied, ProviderUnavailable) as e:
            impressions = {"supported": False, "reason": e.safe_message}
        return {
            "video": video, "totals": totals, "daily": daily, "sources": sources, "impressions": impressions,
            "note": "YouTube's analytics run about 2 days behind the view count above.",
        }

    # ---------------------------------------------------------------------------------------------- instagram

    async def _ig(self, account: SocialAccount, path: str, params: dict[str, str]) -> dict[str, Any]:
        creds = await self._c.tokens.credentials_for(account)
        host = "https://graph.facebook.com" if self._c.settings.meta.config_id else "https://graph.instagram.com"
        base = f"{host}/{self._c.settings.meta.graph_api_version}"
        resp = await self._c.http.get(
            f"{base}/{path}", params=params, headers={"Authorization": f"Bearer {creds.access_token.get_secret_value()}"}, timeout=30
        )
        if resp.status_code == 200:
            return resp.json()
        try:
            err = resp.json().get("error") or {}
        except ValueError:
            err = {}
        message = str(err.get("message") or f"Instagram answered {resp.status_code}.")
        if err.get("code") in (4, 17, 32, 613):
            raise QuotaExceeded("Instagram's rate limit was reached. Try again in a while.", provider="instagram")
        if resp.status_code in (401, 403) or err.get("code") in (10, 190, 200):
            raise PermissionDenied(message, provider="instagram")
        if err.get("code") == 100:
            raise ValidationFailed(message, provider="instagram")
        raise ProviderUnavailable(message, provider="instagram")

    async def _ig_insights(self, account: SocialAccount, media_id: str, metrics: str) -> dict[str, float]:
        body = await self._ig(account, f"{media_id}/insights", {"metric": metrics})
        return {m["name"]: (m.get("values") or [{}])[0].get("value") or 0 for m in body.get("data") or []}

    async def instagram_videos(self, days: int = LOW_DAYS, floor: int = LOW_VIEWS, pct: int = LOW_PCT) -> dict[str, Any]:
        account = await self._account(ProviderName.INSTAGRAM)
        key = f"ig:{account.id}"
        hit = _cache.get(key)
        if hit and time.time() - hit[0] < CACHE_SECONDS:
            raw = hit[1]
        else:
            page = await self._ig(
                account, f"{account.provider_account_id}/media",
                {"fields": "id,caption,media_product_type,media_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count", "limit": "25"},
            )
            raw = page.get("data") or []
            for m in raw:  # views come from insights, one call each; photos have none
                try:
                    m["_views"] = int((await self._ig_insights(account, m["id"], "views")).get("views") or 0)
                except (ValidationFailed, ProviderUnavailable):
                    m["_views"] = None
            _cache[key] = (time.time(), raw)
        now = self._c.clock()
        rows = []
        for m in raw:
            posted = datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
            rows.append({
                "id": m["id"], "title": (m.get("caption") or "").strip().split("\n", 1)[0], "published_at": posted.isoformat(),
                "age_days": round((now - posted).total_seconds() / 86400, 1), "views": m["_views"],
                "likes": m.get("like_count") or 0, "comments": m.get("comments_count") or 0,
                "kind": m.get("media_product_type"), "thumbnail": m.get("thumbnail_url") or m.get("media_url") or "",
                "url": m.get("permalink", ""),
            })
        old = [r["views"] for r in rows if r["views"] is not None and r["age_days"] >= days]
        median = statistics.median(old) if len(old) >= 3 else None
        jobs = await self._jobs_by_video(ProviderName.INSTAGRAM)
        for r in rows:
            r["low"] = low_verdict(r["age_days"], r["views"], median, days, floor, pct) if r["views"] is not None else []
            j = jobs.get(r["id"])
            r["reuploadable"] = j is not None
            r["reupload"] = j["reupload"] if j else None
        return {"items": rows, "median_views": median, "rule": {"days": days, "views": floor, "pct": pct}}

    async def instagram_report(self, media_id: str) -> dict[str, Any]:
        account = await self._account(ProviderName.INSTAGRAM)
        listing = await self.instagram_videos()
        video = next((v for v in listing["items"] if v["id"] == media_id), None)
        if video is None:
            raise ResourceNotFound("That post is not on this account.")
        reel = video["kind"] == "REELS"
        metrics = "reach,views,likes,comments,shares,saved,total_interactions"
        if reel:
            metrics += ",ig_reels_avg_watch_time,ig_reels_video_view_total_time"
        got = await self._ig_insights(account, media_id, metrics)
        return {
            "video": video,
            "totals": {
                "views": got.get("views"), "reach": got.get("reach"), "likes": got.get("likes"), "comments": got.get("comments"),
                "shares": got.get("shares"), "saves": got.get("saved"), "interactions": got.get("total_interactions"),
                "avg_watch_seconds": round(got["ig_reels_avg_watch_time"] / 1000, 1) if "ig_reels_avg_watch_time" in got else None,
                "watch_minutes": round(got["ig_reels_video_view_total_time"] / 60000, 1) if "ig_reels_video_view_total_time" in got else None,
            },
            "note": "Instagram gives lifetime totals, not a day-by-day chart.",
        }

    # -------------------------------------------------------------------------------------------------- re-upload

    async def reupload(
        self, video_id: str, title: str | None, caption: str | None, delete_old: bool,
        provider: ProviderName = ProviderName.YOUTUBE,
    ) -> dict[str, Any]:
        account = await self._account(provider)
        found = await self._c.db.execute(
            "SELECT asset_id, title, caption, options_json FROM publishing_jobs WHERE user_id = ? AND provider = ? "
            "AND external_post_id = ? ORDER BY created_at DESC LIMIT 1",
            (self._user, provider.value, video_id),
        )
        if not found.rows:
            raise ResourceNotFound("This video was not uploaded from here, so there is no render to upload again.")
        job = found.rows[0]
        if delete_old and provider is ProviderName.INSTAGRAM:
            raise ValidationFailed("Instagram does not let apps delete a post. Remove it in the Instagram app.", provider="instagram")
        if delete_old and SCOPE_MANAGE not in (await self._c.tokens.credentials_for(account)).scopes:
            raise PermissionDenied(
                "Deleting needs one more YouTube permission. Set GOOGLE_ALLOW_DELETE=true in api/.env, restart the API, "
                "disconnect YouTube and connect it again.",
                provider="youtube",
            )
        limits = await self.limits()
        yt, ig = limits["youtube"], limits["instagram"]
        if provider is ProviderName.YOUTUBE and (yt["blocked"] or yt["uploads_left"] < 1):
            raise QuotaExceeded(
                f"No upload left today. YouTube's day ends {yt['resets_at']}.", provider="youtube",
                retry_after=datetime.fromisoformat(yt["resets_at"]),
            )
        if provider is ProviderName.INSTAGRAM and ig and ig["used"] is not None and ig["used"] >= (ig["allowed"] or 0):
            raise QuotaExceeded("Instagram's 24-hour posting limit is used up.", provider="instagram")
        active = await self._c.db.execute(
            "SELECT j.id AS id, j.status AS status FROM publish_links l JOIN publishing_jobs j ON j.id = l.job_id "
            "WHERE l.old_post_id = ? AND j.user_id = ? AND j.provider = '%s' AND j.status IN ('SCHEDULED', 'QUEUED', 'IN_PROGRESS', 'PROCESSING', "
            "'NEEDS_RECONCILIATION') LIMIT 1" % provider.value,
            (video_id, self._user),
        )
        if active.rows:  # one re-upload at a time: a second click returns the one already on its way
            return {"job_id": active.rows[0]["id"], "status": active.rows[0]["status"], "created": False}
        prior = await self._c.db.execute("SELECT COUNT(*) AS n FROM publish_links WHERE old_post_id = ?", (video_id,))
        key = f"reupload-{video_id}-{prior.rows[0]['n']}"  # a double click lands on the same key, so it uploads once
        new, created = await self._c.publishing.create(
            self._user, key, account.id,
            PublishRequest(asset_id=job["asset_id"], title=title or job["title"], caption=caption if caption is not None else job["caption"],
                           options=json.loads(job["options_json"])),
        )
        await self._c.db.execute(
            "INSERT OR IGNORE INTO publish_links (job_id, old_post_id, delete_old, created_at) VALUES (?, ?, ?, ?)",
            (new.id, video_id, int(delete_old), format_ts(self._c.clock())),
        )
        _cache.clear()
        return {"job_id": new.id, "status": new.status.value, "created": created}

    async def sweep(self) -> int:
        """Delete the old video of every re-upload whose new video is live and which asked for it."""
        due = await self._c.db.execute(
            "SELECT l.job_id AS job, l.old_post_id AS old FROM publish_links l JOIN publishing_jobs j ON j.id = l.job_id "
            "WHERE j.user_id = ? AND l.delete_old = 1 AND l.old_deleted_at IS NULL AND j.status = 'PUBLISHED'",
            (self._user,),
        )
        done = 0
        for r in due.rows:
            account = await self._account()
            try:
                await self._call(account, "DELETE", f"{DATA}/videos", {"id": r["old"]}, units=DELETE_COST, need=SCOPE_MANAGE)
            except ResourceNotFound:
                pass  # already gone
            await self._c.db.execute(
                "UPDATE publish_links SET old_deleted_at = ? WHERE job_id = ?", (format_ts(self._c.clock()), r["job"])
            )
            done += 1
        if done:
            _cache.clear()
        return done

    # ---------------------------------------------------------------------------------------------------- limits

    async def limits(self) -> dict[str, Any]:
        now = self._c.clock()
        day, start, end = pacific_day(now)
        g = self._c.settings.google
        db = self._c.db
        used_reads = (await db.execute("SELECT units FROM api_usage WHERE day = ? AND provider = 'youtube'", (day,))).rows
        attempts = (await db.execute(
            "SELECT COUNT(*) AS n FROM publishing_attempts a JOIN publishing_jobs j ON j.id = a.job_id "
            "WHERE j.provider = 'youtube' AND j.user_id = ? AND a.started_at >= ?",
            (self._user, format_ts(start)),
        )).rows[0]["n"]
        queued = (await db.execute(
            "SELECT COUNT(*) AS n FROM publishing_jobs WHERE provider = 'youtube' AND user_id = ? AND status = 'QUEUED' AND attempts = 0",
            (self._user,),
        )).rows[0]["n"]
        deleted = (await db.execute(
            "SELECT COUNT(*) AS n FROM publish_links l JOIN publishing_jobs j ON j.id = l.job_id "
            "WHERE j.user_id = ? AND l.old_deleted_at >= ?", (self._user, format_ts(start)),
        )).rows[0]["n"]
        stopped = (await db.execute(
            "SELECT a.error_code AS code, a.started_at AS at FROM publishing_attempts a JOIN publishing_jobs j ON j.id = a.job_id "
            "WHERE j.provider = 'youtube' AND j.user_id = ? AND a.started_at >= ? "
            "AND a.error_code IN ('quota_exceeded', 'upload_limit_exceeded') ORDER BY a.started_at DESC LIMIT 1",
            (self._user, format_ts(start)),
        )).rows
        units = (used_reads[0]["units"] if used_reads else 0) + (attempts + queued) * g.upload_cost_units + deleted * DELETE_COST
        left = max(g.daily_quota_units - units, 0)
        connected = any(
            a.provider is ProviderName.YOUTUBE and a.status is AccountStatus.ACTIVE
            for a in await self._c.accounts.list_for_user(self._user)
        )
        blocked = None
        if stopped:
            blocked = {
                "code": stopped[0]["code"], "until": end.isoformat(),
                "message": "YouTube's upload limit for this channel was hit; it clears when the day ends."
                if stopped[0]["code"] == "upload_limit_exceeded" else "The API quota was used up; it resets when the day ends.",
            }
        return {
            "youtube": {
                "connected": connected, "day": day, "resets_at": end.isoformat(), "quota_cap": g.daily_quota_units,
                "units_used": units, "units_left": left, "upload_cost": g.upload_cost_units, "uploads_started_today": attempts, "uploads_queued": queued,
                "uploads_left": left // g.upload_cost_units, "blocked": blocked,
                "estimate": "Counted here from our own calls. YouTube gives no figure for this; the API Console's Quotas page has the real one.",
            },
            "instagram": await self._instagram_limit(),
        }

    async def _instagram_limit(self) -> dict[str, Any] | None:
        try:
            account = await self._account(ProviderName.INSTAGRAM)
        except ResourceNotFound:
            return None
        creds = await self._c.tokens.credentials_for(account)
        got = await self._c.registry.get(ProviderName.INSTAGRAM).adapter.publishing_limit(creds, account.provider_account_id)
        return {"connected": True, "used": got[0] if got else None, "allowed": got[1] if got else None}
