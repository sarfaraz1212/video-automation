"""Instagram analytics (2026-12-24): Sync reads Instagram once into the database; the dashboard reads only the database.

Few calls, on purpose (Instagram blocks apps that call too much): one sync is about 15 calls plus one per post whose
numbers are due, a sync cannot start within MIN_GAP of the last one, only one runs at a time, and it stops early, keeping
what it has, as soon as Instagram's X-Business-Use-Case-Usage header shows any figure at STOP_AT percent or more.
Which metrics exist was checked against the live account on 2026-12-24 (Graph API v25, Facebook Login for Business)."""

import asyncio
import base64
import binascii
import json
import statistics
import subprocess
from datetime import UTC, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from integrations.bootstrap import Container
from integrations.errors import (
    Conflict,
    IntegrationError,
    PermissionDenied,
    ProviderUnavailable,
    ResourceNotFound,
    ValidationFailed,
)
from integrations.models import ProviderName, SocialAccount
from integrations.timestamps import format_ts
from integrations.youtube.insights import Insights, pacific_day

MIN_GAP = timedelta(minutes=15)
STOP_AT = 75                       # percent of any figure in the usage header
MAX_MEDIA_CALLS = 60               # post insight calls in one sync
FRESH_DAYS = 60                    # posts younger than this get new numbers at every sync
OLD_EVERY = timedelta(days=7)      # older posts at most once a week
TOTALS = ("views,reach,profile_views,accounts_engaged,total_interactions,likes,comments,shares,saves,replies,"
          "profile_links_taps,website_clicks")
SERIES = "reach,follower_count"    # the two Instagram gives day by day
AUDIENCES = (("followers", "follower_demographics"), ("engaged", "engaged_audience_demographics"))
BREAKDOWNS = ("age", "gender", "country", "city")
REEL = ("views,reach,likes,comments,shares,saved,total_interactions,ig_reels_avg_watch_time,"
        "ig_reels_video_view_total_time,reels_skip_rate")
FEED = "views,reach,likes,comments,shares,saved,total_interactions"
FIELDS = "id,caption,media_product_type,media_type,permalink,thumbnail_url,media_url,timestamp"
PROFILE = "username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website"
PACIFIC, IST = ZoneInfo("America/Los_Angeles"), ZoneInfo("Asia/Kolkata")
RATE_CODES = (4, 17, 32, 613, 80002)
_lock = asyncio.Lock()


WINDOWS = (("Morning", 6, 12), ("Afternoon", 12, 17), ("Evening", 17, 21), ("Night", 21, 30))   # IST hours; night runs past midnight
RETENTION_MAX = 4_000_000          # bytes; a phone screenshot is well under this
FEW_REELS = 8                      # below this, timing advice is a hint, not a pattern
COMPARE = ("views", "reach", "likes", "comments", "shares", "saves", "avg_watch_s", "watch_pct", "skip_rate",
           "engagement_rate", "share_rate", "save_rate")


def probe_duration(url: str) -> float | None:
    """A video's length from its file on Instagram's CDN (ffprobe reads only the header). Not an API call."""
    try:
        import envcfg  # scripts/envcfg.py, on sys.path once the API has started

        out = subprocess.run([envcfg.load()["ffprobe"], "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", url],
                             capture_output=True, text=True, timeout=45)
        return round(float(out.stdout.strip()), 1)
    except Exception:  # noqa: BLE001 - a length we cannot read is shown as unknown
        return None


def image_type(raw: bytes) -> str | None:
    """The image's type from its first bytes, not from what the browser claims."""
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


def ist(iso: str) -> datetime:
    return _ts(iso).astimezone(IST)


ADVICE_STALE = timedelta(minutes=40)   # a "running" row older than this was cut off (the API restarted): write again
ADVICE_PROMPT = """You review the Instagram reels of a Sikh history channel (animated reels with a voice-over) and write suggestions
for the owner's next videos.

The numbers are lifetime numbers from Instagram's API as of the last sync. skip_rate is the share of views that swiped away
in the first 3 seconds (lower is better: it measures the hook). watch_pct is the average watch time as a share of the reel's
length. engagement_rate, share_rate and save_rate are per account reached. Older reels have had longer to collect views, so
compare rates, not raw views, between reels of different ages (age_days). Times are Indian time.

Where a reel has a run_id, its pipeline folder is ./<run_id>/ in this directory: the script is script/script.md, with the hook
at the start. Read those files when it helps to see what a reel opened with. Some run_ids have no folder; skip those.

Rules:
- Name a problem only when the numbers show it against this account's own other reels, and say which reel and which number.
  If nothing is clearly wrong, leave "fix" empty. Do not invent mistakes or pad any list to fill it.
- Say how sure you are. One reel is not a pattern; with few reels, call a finding a hint.
- Plain, short English, no marketing jargon. Suggest only what the data supports.

Answer with one JSON object and nothing else:
{"summary": "two sentences", "working": [{"point": "...", "evidence": "..."}],
 "fix": [{"point": "...", "evidence": "...", "reels": ["<post id>"]}], "try_next": ["..."], "confidence": "low|medium|high"}

DATA:
"""


def ask_claude(prompt: str) -> str:
    """One Claude session with the pipeline's writer model; it waits its turn (one Claude session at a time on this PC)."""
    import claude_cli  # scripts/claude_cli.py, on sys.path once the API has started

    runs = claude_cli.ROOT / "pipeline" / "runs"
    return claude_cli.run(prompt, role="writer", cwd=runs, tools=("Read",), add_dirs=(runs,), timeout=900,
                          label="instagram-advice")["text"]


def advice_facts(page: dict[str, Any]) -> dict[str, Any]:
    """What Claude is shown: every measured reel and the account's context, nothing it cannot use."""
    keep = ("id", "title", "run_id", "age_days", "duration_s", "views", "reach", "likes", "comments", "shares", "saves",
            "skip_rate", "avg_watch_s", "watch_pct", "engagement_rate", "share_rate", "save_rate")
    posted = {r["id"]: r["posted_ist"] for r in page["timing"]["reels"]}
    audience = (page.get("audience") or {}).get("followers") or {}
    return {
        "reels": [{k: p[k] for k in keep} | {"posted_ist": posted.get(p["id"])}
                  for p in page["posts"] if p["kind"] == "REELS" and p["views"] is not None],
        "followers": (page.get("profile") or {}).get("followers_count"),
        "last_30_days": page.get("totals_30d"),
        "posting_windows": page["timing"]["windows"], "followers_online_peak_hours_ist": page["timing"]["peak_hours"],
        "audience": {k: (audience.get(k) or [])[:4] for k in ("age", "gender", "country")},
    }


def parse_advice(text: str) -> dict[str, Any]:
    """The JSON object in Claude's answer, with every list present. Raises ValueError when there is none."""
    start, end = text.find("{"), text.rfind("}")
    data = json.loads(text[start:end + 1]) if start >= 0 < end else None
    if not isinstance(data, dict) or not isinstance(data.get("summary"), str):
        raise ValueError("Claude's answer had no suggestions in it.")
    for k in ("working", "fix", "try_next"):
        data[k] = data.get(k) if isinstance(data.get(k), list) else []
    return data


def ampm(hour: int) -> str:
    return f"{hour % 12 or 12} {'AM' if hour < 12 else 'PM'}"


def clock(t: datetime) -> str:
    return t.strftime("%I:%M %p").lstrip("0")


def window(hour: int) -> str:
    return next(name for name, a, b in WINDOWS if a <= hour < b or a <= hour + 24 < b)


def median(values: list[float | None]) -> float | None:
    got = [v for v in values if v is not None]
    return round(statistics.median(got), 2) if got else None


def timing(posts: list[dict[str, Any]], online: list[dict[str, int]] | None) -> dict[str, Any]:
    """When to post: the reels' posting times in Indian time against their results, and when followers are online."""
    reels = [p for p in posts if p["kind"] == "REELS" and p["views"] is not None]
    rows = []
    for name, _, _ in WINDOWS:
        group = [p for p in reels if window(ist(p["posted_at"]).hour) == name]
        rows.append({"window": name, "reels": len(group), "median_views": median([p["views"] for p in group]),
                     "median_engagement": median([p["engagement_rate"] for p in group])})
    tried = [r for r in rows if r["reels"]]
    best_window = max(tried, key=lambda r: r["median_views"] or 0)["window"] if tried else None
    top = sorted(online or [], key=lambda h: -h["value"])[:3]
    peak = sorted(h["hour"] for h in top if h["value"])
    best = max(reels, key=lambda p: p["views"]) if reels else None
    parts = []
    if peak:
        parts.append(f"Your followers are most online around {', '.join(ampm(h) for h in peak)} IST.")
    if best:
        t = ist(best["posted_at"])
        parts.append(f"Your most-viewed reel went up on a {t:%A} at {clock(t)} IST.")
    if best_window:
        parts.append(f"Reels posted in the {best_window.lower()} have done best so far.")
    if len(reels) < FEW_REELS:
        parts.append(f"With {len(reels)} reels this is a hint, not a pattern yet: older reels have also had longer to collect views.")
    return {"windows": rows, "best_window": best_window, "peak_hours": peak, "advice": " ".join(parts),
            "reels": [{"id": p["id"], "title": p["title"], "posted_ist": f"{ist(p['posted_at']):%a %d %b}, {clock(ist(p['posted_at']))}",
                       "window": window(ist(p["posted_at"]).hour), "views": p["views"], "engagement_rate": p["engagement_rate"],
                       "age_days": p["age_days"]} for p in reels]}


class Stop(Exception):
    """Instagram said slow down, or its usage header passed STOP_AT: keep what was read and end the sync."""


def usage_pct(header: str | None) -> int:
    """The highest figure in X-Business-Use-Case-Usage; 100 while Instagram says access must be regained."""
    try:
        groups = json.loads(header or "{}")
    except ValueError:
        return 0
    top = 0
    for entries in groups.values():
        for e in entries:
            if (e.get("estimated_time_to_regain_access") or 0) > 0:
                return 100
            top = max(top, *(int(e.get(k) or 0) for k in ("call_count", "total_cputime", "total_time")))
    return top


def breakdown(body: dict[str, Any]) -> list[dict[str, Any]]:
    """[{key, value}] from a total_value breakdown, largest first."""
    data = body.get("data") or [{}]
    groups = ((data[0].get("total_value") or {}).get("breakdowns") or [{}])[0].get("results") or []
    rows = [{"key": " / ".join(r.get("dimension_values") or []), "value": int(r.get("value") or 0)} for r in groups]
    return sorted(rows, key=lambda r: -r["value"])


def ist_hours(values: dict[str, int], today: datetime) -> list[dict[str, int]]:
    """Followers online by hour: Instagram keys them by Pacific hour; the dashboard shows Indian hours."""
    day = today.astimezone(PACIFIC).date()
    out = {}
    for hour, n in values.items():
        at = datetime(day.year, day.month, day.day, int(hour), tzinfo=PACIFIC).astimezone(IST)
        out[at.hour] = int(n or 0)
    return [{"hour": h, "value": out.get(h, 0)} for h in range(24)]


def series_day(end_time: str) -> str:
    """A day value's end_time is the following midnight, Pacific: the day it counts is the date before."""
    end = datetime.strptime(end_time, "%Y-%m-%dT%H:%M:%S%z").astimezone(PACIFIC)
    return (end - timedelta(days=1)).date().isoformat()


def _ts(text: str) -> datetime:
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def _pct(part: float | None, whole: float | None) -> float | None:
    return round(100 * part / whole, 2) if part is not None and whole else None


class InstagramAnalytics:
    def __init__(self, container: Container, user_id: str) -> None:
        self._c = container
        self._user = user_id
        self.calls = 0
        self.usage = 0
        self._account: SocialAccount | None = None

    async def _acct(self) -> SocialAccount:
        if self._account is None:
            self._account = await Insights(self._c, self._user)._account(ProviderName.INSTAGRAM)
        return self._account

    async def _db(self, sql: str, params: tuple = ()) -> list[dict[str, Any]]:
        return (await self._c.db.execute(sql, params)).rows

    # ------------------------------------------------------------------------------------------------ calls

    async def _get(self, path: str, params: dict[str, str]) -> dict[str, Any]:
        if self.usage >= STOP_AT:
            raise Stop(f"Instagram's usage reached {self.usage}%, so the sync stopped early to stay safe. Try later.")
        account = await self._acct()
        creds = await self._c.tokens.credentials_for(account)
        host = "https://graph.facebook.com" if self._c.settings.meta.config_id else "https://graph.instagram.com"
        resp = await self._c.http.get(
            f"{host}/{self._c.settings.meta.graph_api_version}/{path}", params=params,
            headers={"Authorization": f"Bearer {creds.access_token.get_secret_value()}"}, timeout=30,
        )
        self.calls += 1
        self.usage = max(self.usage, usage_pct(resp.headers.get("x-business-use-case-usage")))
        day, _, _ = pacific_day(self._c.clock())
        await self._c.db.execute(
            "INSERT INTO api_usage (day, provider, units, calls) VALUES (?, 'instagram', 1, 1) "
            "ON CONFLICT (day, provider) DO UPDATE SET units = units + 1, calls = calls + 1", (day,),
        )
        if resp.status_code == 200:
            return resp.json()
        try:
            err = resp.json().get("error") or {}
        except ValueError:
            err = {}
        message = str(err.get("message") or f"Instagram answered {resp.status_code}.")
        if err.get("code") in RATE_CODES:
            self.usage = 100
            raise Stop("Instagram asked us to slow down, so the sync stopped. Wait an hour before the next one.")
        if resp.status_code in (401, 403) or err.get("code") in (10, 190, 200):
            raise PermissionDenied(message, provider="instagram")
        if err.get("code") == 100:
            raise ValidationFailed(message, provider="instagram")
        raise ProviderUnavailable(message, provider="instagram")

    async def _totals(self, since: int, until: int) -> dict[str, Any]:
        acct = (await self._acct()).provider_account_id
        body = await self._get(f"{acct}/insights", {
            "metric": TOTALS, "period": "day", "metric_type": "total_value", "since": str(since), "until": str(until)})
        out: dict[str, Any] = {d["name"]: (d.get("total_value") or {}).get("value") for d in body.get("data") or []}
        follows = await self._get(f"{acct}/insights", {
            "metric": "follows_and_unfollows", "period": "day", "metric_type": "total_value", "breakdown": "follow_type",
            "since": str(since), "until": str(until)})
        out["follows"] = {r["key"]: r["value"] for r in breakdown(follows)}
        return out

    # ------------------------------------------------------------------------------------------------- sync

    async def sync(self) -> dict[str, Any]:
        if _lock.locked():
            raise Conflict("A sync is already running.")
        async with _lock:
            account = await self._acct()
            now = self._c.clock()
            last = await self._db("SELECT started_at FROM ig_syncs WHERE account_id = ? ORDER BY id DESC LIMIT 1", (account.id,))
            if last and _ts(last[0]["started_at"]) > now - MIN_GAP:
                wait = int((_ts(last[0]["started_at"]) + MIN_GAP - now).total_seconds() // 60) + 1
                raise Conflict(f"Synced a moment ago. The next sync is allowed in {wait} min, to keep Instagram happy.")
            await self._c.db.execute(
                "INSERT INTO ig_syncs (account_id, started_at, status) VALUES (?, ?, 'running')", (account.id, format_ts(now)))
            sync_id = (await self._db("SELECT MAX(id) AS id FROM ig_syncs WHERE account_id = ?", (account.id,)))[0]["id"]
            status, message = "done", None
            try:
                await self._run(sync_id, now)
            except Stop as e:
                status, message = "partial", str(e)
            except IntegrationError as e:
                status, message = "failed", e.safe_message
            await self._c.db.execute(
                "UPDATE ig_syncs SET finished_at = ?, status = ?, calls = ?, usage_pct = ?, message = ? WHERE id = ?",
                (format_ts(self._c.clock()), status, self.calls, self.usage, message, sync_id))
        return await self.dashboard()

    async def _run(self, sync_id: int, now: datetime) -> None:
        account = await self._acct()
        acct, ts, until = account.provider_account_id, format_ts(now), int(now.timestamp())
        profile = await self._get(acct, {"fields": PROFILE})
        await self._c.db.execute(
            "INSERT INTO ig_snapshots (sync_id, account_id, taken_at, profile) VALUES (?, ?, ?, ?)",
            (sync_id, account.id, ts, json.dumps(profile, ensure_ascii=False)))

        week, month = await self._totals(until - 7 * 86400 + 60, until), await self._totals(until - 30 * 86400 + 60, until)
        await self._c.db.execute("UPDATE ig_snapshots SET totals_7d = ?, totals_30d = ? WHERE sync_id = ?",
                                 (json.dumps(week), json.dumps(month), sync_id))

        series = await self._get(f"{acct}/insights", {"metric": SERIES, "period": "day", "since": str(until - 30 * 86400 + 60), "until": str(until)})
        for d in series.get("data") or []:
            for v in d.get("values") or []:
                await self._c.db.execute(
                    "INSERT INTO ig_days (account_id, day, metric, value) VALUES (?, ?, ?, ?) "
                    "ON CONFLICT (account_id, day, metric) DO UPDATE SET value = excluded.value",
                    (account.id, series_day(v["end_time"]), d["name"], int(v.get("value") or 0)))

        online = await self._get(f"{acct}/insights", {"metric": "online_followers", "period": "lifetime"})
        hours = ((online.get("data") or [{}])[0].get("values") or [{}])[0].get("value") or {}
        await self._c.db.execute("UPDATE ig_snapshots SET online = ? WHERE sync_id = ?",
                                 (json.dumps(ist_hours(hours, now) if hours else []), sync_id))

        audience: dict[str, dict[str, Any]] = {}
        for key, metric in AUDIENCES:
            audience[key] = {}
            for b in BREAKDOWNS:
                body = await self._get(f"{acct}/insights", {
                    "metric": metric, "period": "lifetime", "metric_type": "total_value", "timeframe": "this_month", "breakdown": b})
                audience[key][b] = breakdown(body)
            await self._c.db.execute("UPDATE ig_snapshots SET demographics = ? WHERE sync_id = ?",
                                     (json.dumps(audience, ensure_ascii=False), sync_id))

        await self._media(sync_id, now)

    async def _media(self, sync_id: int, now: datetime) -> None:
        account = await self._acct()
        posts: list[dict[str, Any]] = []
        after = None
        while len(posts) < 500:
            params = {"fields": FIELDS, "limit": "50"}
            if after:
                params["after"] = after
            page = await self._get(f"{account.provider_account_id}/media", params)
            posts += page.get("data") or []
            paging = page.get("paging") or {}
            after = (paging.get("cursors") or {}).get("after") if paging.get("next") else None
            if not after:
                break
        for m in posts:
            await self._c.db.execute(
                "INSERT INTO ig_media (media_id, account_id, caption, product, media_type, permalink, thumbnail, posted_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (media_id) DO UPDATE SET caption = excluded.caption, "
                "permalink = excluded.permalink, thumbnail = excluded.thumbnail",
                (m["id"], account.id, m.get("caption") or "", m.get("media_product_type"), m.get("media_type"),
                 m.get("permalink") or "", m.get("thumbnail_url") or m.get("media_url") or "", m["timestamp"]))
        lengths = {r["media_id"]: r["duration_s"] for r in await self._db(
            "SELECT media_id, duration_s FROM ig_media WHERE account_id = ?", (account.id,))}
        for m in posts:
            if m.get("media_type") == "VIDEO" and lengths.get(m["id"]) is None and m.get("media_url"):
                length = await asyncio.to_thread(probe_duration, m["media_url"])
                if length:
                    await self._c.db.execute("UPDATE ig_media SET duration_s = ? WHERE media_id = ?", (length, m["id"]))
        seen = {r["media_id"]: r["last_stat_at"] for r in await self._db(
            "SELECT media_id, last_stat_at FROM ig_media WHERE account_id = ?", (account.id,))}

        def due(m: dict[str, Any]) -> bool:
            last = seen.get(m["id"])
            young = _ts(m["timestamp"]) > now - timedelta(days=FRESH_DAYS)
            return young or not last or _ts(last) < now - OLD_EVERY

        for m in [p for p in posts if due(p)][:MAX_MEDIA_CALLS]:
            try:
                body = await self._get(f"{m['id']}/insights", {"metric": REEL if m.get("media_product_type") == "REELS" else FEED})
            except ValidationFailed:
                continue  # a post Instagram has no insights for (too old, or a kind it does not measure)
            v = {d["name"]: (d.get("values") or [{}])[0].get("value") for d in body.get("data") or []}
            ts = format_ts(self._c.clock())
            await self._c.db.execute(
                "INSERT INTO ig_media_stats (media_id, sync_id, taken_at, views, reach, likes, comments, shares, saves, "
                "interactions, avg_watch_ms, watch_ms, skip_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (m["id"], sync_id, ts, v.get("views"), v.get("reach"), v.get("likes"), v.get("comments"), v.get("shares"),
                 v.get("saved"), v.get("total_interactions"), v.get("ig_reels_avg_watch_time"),
                 v.get("ig_reels_video_view_total_time"), v.get("reels_skip_rate")))
            await self._c.db.execute("UPDATE ig_media SET last_stat_at = ? WHERE media_id = ?", (ts, m["id"]))

    # -------------------------------------------------------------------------------------------- dashboard

    async def dashboard(self) -> dict[str, Any]:
        """Everything the Instagram page shows, from the database only."""
        account = await self._acct()
        aid = account.id
        last = await self._db("SELECT * FROM ig_syncs WHERE account_id = ? ORDER BY id DESC LIMIT 1", (aid,))
        snap = await self._db("SELECT * FROM ig_snapshots WHERE account_id = ? ORDER BY sync_id DESC LIMIT 1", (aid,))
        load = lambda row, k: json.loads(row[k]) if row and row.get(k) else None  # noqa: E731
        s = snap[0] if snap else None
        followers = [
            {"at": r["taken_at"], "followers": json.loads(r["profile"]).get("followers_count")}
            for r in await self._db("SELECT taken_at, profile FROM ig_snapshots WHERE account_id = ? ORDER BY sync_id", (aid,))
        ]
        days: dict[str, dict[str, Any]] = {}
        for r in await self._db("SELECT day, metric, value FROM ig_days WHERE account_id = ? ORDER BY day", (aid,)):
            days.setdefault(r["day"], {"day": r["day"]})[r["metric"]] = r["value"]
        rows = await self._db(
            "SELECT m.media_id, m.caption, m.product, m.media_type, m.permalink, m.thumbnail, m.posted_at, m.duration_s, l.run_id, s.taken_at, s.views, "
            "s.reach, s.likes, s.comments, s.shares, s.saves, s.interactions, s.avg_watch_ms, s.watch_ms, s.skip_rate "
            "FROM ig_media m LEFT JOIN ig_links l ON l.media_id = m.media_id LEFT JOIN ig_media_stats s ON s.media_id = m.media_id AND s.sync_id = "
            "(SELECT MAX(sync_id) FROM ig_media_stats WHERE media_id = m.media_id) WHERE m.account_id = ? ORDER BY m.posted_at DESC",
            (aid,))
        history: dict[str, list[dict[str, Any]]] = {}
        for h in await self._db(
            "SELECT s.media_id, s.taken_at, s.views FROM ig_media_stats s JOIN ig_media m ON m.media_id = s.media_id "
            "WHERE m.account_id = ? ORDER BY s.taken_at", (aid,)):
            history.setdefault(h["media_id"], []).append({"at": h["taken_at"], "views": h["views"]})
        posts = []
        now = self._c.clock()
        for r in rows:
            avg_s = round(r["avg_watch_ms"] / 1000, 1) if r["avg_watch_ms"] is not None else None
            posts.append({
                "id": r["media_id"], "title": (r["caption"] or "").strip().split("\n", 1)[0][:120], "kind": r["product"],
                "run_id": r["run_id"], "url": r["permalink"], "thumbnail": r["thumbnail"], "posted_at": r["posted_at"], "measured_at": r["taken_at"],
                "views": r["views"], "reach": r["reach"], "likes": r["likes"], "comments": r["comments"], "shares": r["shares"],
                "saves": r["saves"], "interactions": r["interactions"],
                "avg_watch_s": avg_s, "duration_s": r["duration_s"], "watch_pct": _pct(avg_s, r["duration_s"]),
                "posted_day": _ts(r["posted_at"]).astimezone(PACIFIC).date().isoformat(),  # the day it counts in Instagram's daily series
                "age_days": round((now - _ts(r["posted_at"])).total_seconds() / 86400, 1),
                "watch_hours": round(r["watch_ms"] / 3_600_000, 1) if r["watch_ms"] is not None else None,
                "skip_rate": r["skip_rate"],
                "engagement_rate": _pct(r["interactions"], r["reach"]), "share_rate": _pct(r["shares"], r["reach"]),
                "save_rate": _pct(r["saves"], r["reach"]), "history": history.get(r["media_id"], []),
            })
        advice = await self._db("SELECT * FROM ig_advice WHERE account_id = ? ORDER BY id DESC LIMIT 1", (aid,))
        if advice:
            advice[0]["data"] = load(advice[0], "data")
        next_at = _ts(last[0]["started_at"]) + MIN_GAP if last else None
        online = load(s, "online")
        return {
            "synced": last[0] if last else None,
            "next_sync_at": next_at.astimezone(UTC).isoformat() if next_at else None,
            "profile": load(s, "profile"), "totals_7d": load(s, "totals_7d"), "totals_30d": load(s, "totals_30d"),
            "audience": load(s, "demographics"), "online": online, "timing": timing(posts, online),
            "advice": advice[0] if advice else None,
            "days": list(days.values())[-90:], "followers": followers, "posts": posts,
        }

    async def reel(self, media_id: str) -> dict[str, Any]:
        """One reel's page, from the database only: its numbers against the median of the others, how its views grew
        between syncs, and the account's daily reach around the day it went up."""
        page = await self.dashboard()
        post = next((p for p in page["posts"] if p["id"] == media_id), None)
        if post is None:
            raise ResourceNotFound("That post is not in the synced data. Sync first.")
        others = [p for p in page["posts"] if p["id"] != media_id and p["kind"] == post["kind"]]
        typical = {k: median([p[k] for p in others]) for k in COMPARE}
        ranked = sorted((p for p in page["posts"] if p["kind"] == post["kind"] and p["views"] is not None), key=lambda p: -p["views"])
        posted = _ts(post["posted_at"])
        growth = [{"hours": round((_ts(h["at"]) - posted).total_seconds() / 3600, 1), "views": h["views"]} for h in post["history"]]
        day = datetime.fromisoformat(post["posted_day"]).date()
        around = [d for d in page["days"] if -3 <= (datetime.fromisoformat(d["day"]).date() - day).days <= 10]
        return {
            "post": post | {"posted_ist": f"{ist(post['posted_at']):%A %d %B %Y}, {clock(ist(post['posted_at']))} IST"},
            "rank": next((i + 1 for i, p in enumerate(ranked) if p["id"] == media_id), None), "of": len(ranked),
            "typical": typical, "compared_with": len(others), "growth": growth, "around": around,
            "profile": page["profile"], "retention": await self._retention(media_id),
        }

    async def _retention(self, media_id: str) -> dict[str, str] | None:
        rows = await self._db("SELECT image, taken_at FROM ig_retention WHERE media_id = ?", (media_id,))
        return rows[0] if rows else None

    async def save_retention(self, media_id: str, data_url: str) -> dict[str, str] | None:
        """Keeps the screenshot of the reel's retention graph from the Instagram app; a new one replaces the old."""
        account = await self._acct()
        if not await self._db("SELECT 1 FROM ig_media WHERE media_id = ? AND account_id = ?", (media_id, account.id)):
            raise ResourceNotFound("That post is not in the synced data. Sync first.")
        try:
            raw = base64.b64decode(data_url.split(",", 1)[-1], validate=True)
        except (binascii.Error, ValueError):
            raw = b""
        kind = image_type(raw)
        if kind is None or len(raw) > RETENTION_MAX:
            raise ValidationFailed("Upload a PNG, JPEG or WebP screenshot under 4 MB.")
        await self._c.db.execute(
            "INSERT INTO ig_retention (media_id, image, taken_at) VALUES (?, ?, ?) "
            "ON CONFLICT (media_id) DO UPDATE SET image = excluded.image, taken_at = excluded.taken_at",
            (media_id, f"data:{kind};base64,{base64.b64encode(raw).decode()}", format_ts(self._c.clock())))
        return await self._retention(media_id)

    async def link(self, media_id: str, run_id: str | None) -> None:
        """Sets, or with None clears, the pipeline video a post was made from."""
        account = await self._acct()
        if not await self._db("SELECT 1 FROM ig_media WHERE media_id = ? AND account_id = ?", (media_id, account.id)):
            raise ResourceNotFound("That post is not in the synced data. Sync first.")
        if run_id is None:
            await self._c.db.execute("DELETE FROM ig_links WHERE media_id = ?", (media_id,))
            return
        await self._c.db.execute(
            "INSERT INTO ig_links (media_id, run_id, linked_at) VALUES (?, ?, ?) "
            "ON CONFLICT (media_id) DO UPDATE SET run_id = excluded.run_id, linked_at = excluded.linked_at",
            (media_id, run_id, format_ts(self._c.clock())))

    async def start_advice(self) -> int | None:
        """Marks suggestions as being written for the latest sync; None when there are no reels or a writer is already at it."""
        account = await self._acct()
        now = self._c.clock()
        if await self._db("SELECT 1 FROM ig_advice WHERE account_id = ? AND status = 'running' AND created_at > ?",
                          (account.id, format_ts(now - ADVICE_STALE))):
            return None
        if not await self._db("SELECT 1 FROM ig_media_stats s JOIN ig_media m ON m.media_id = s.media_id "
                              "WHERE m.account_id = ? AND m.product = 'REELS' LIMIT 1", (account.id,)):
            return None
        last = await self._db("SELECT MAX(id) AS id FROM ig_syncs WHERE account_id = ?", (account.id,))
        await self._c.db.execute("INSERT INTO ig_advice (account_id, sync_id, created_at, status) VALUES (?, ?, ?, 'running')",
                                 (account.id, last[0]["id"], format_ts(now)))
        return (await self._db("SELECT MAX(id) AS id FROM ig_advice WHERE account_id = ?", (account.id,)))[0]["id"]

    async def write_advice(self, advice_id: int) -> None:
        """Asks Claude for suggestions from the stored numbers (no Instagram calls) and keeps the answer, or why it failed."""
        try:
            prompt = ADVICE_PROMPT + json.dumps(advice_facts(await self.dashboard()), ensure_ascii=False, indent=1)
            data = parse_advice(await asyncio.to_thread(ask_claude, prompt))
            status, body, message = "done", json.dumps(data, ensure_ascii=False), None
        except Exception as e:  # noqa: BLE001 - any failure is shown on the page; the next sync tries again
            status, body, message = "failed", None, str(e)[:300]
        await self._c.db.execute("UPDATE ig_advice SET status = ?, data = ?, message = ?, finished_at = ? WHERE id = ?",
                                 (status, body, message, format_ts(self._c.clock()), advice_id))
