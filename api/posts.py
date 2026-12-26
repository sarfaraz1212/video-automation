"""The posts already published on YouTube and Instagram, with filters.

Signs in the same way accounts.py does (same helpers, same env names):
  YouTube    YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN      (YouTube Data API v3)
  Instagram  IG_ACCESS_TOKEN, IG_USER_ID                           (Instagram Graph API)

Neither platform filters by date or text, so pages are fetched and filtered here. Newest first reads page by page
until the requested page is full. Any other sort needs every post, so the whole list is read once and kept for a
short while, which makes "Load more" cheap.
"""
from __future__ import annotations

import base64
import binascii
import json
import os
import re
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Callable

from accounts import GRAPH, TOKEN_URL, _missing, _request

PAGE_SIZE = 12
YT_API = "https://www.googleapis.com/youtube/v3"
SHORT_MAX_S = 180  # Shorts may run up to 3 minutes
CACHE_S = 120

PLATFORMS = ("youtube", "instagram")
TYPES = {"youtube": ("video", "short"), "instagram": ("reel", "photo", "carousel")}
SORTS = ("newest", "oldest", "most_views", "most_likes", "most_comments")
_METRIC = {"most_views": "views", "most_likes": "likes", "most_comments": "comments"}

YT_ENV = ["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"]
IG_ENV = ["IG_ACCESS_TOKEN", "IG_USER_ID"]
IG_FIELDS = "caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count"

_lock = threading.Lock()
_yt_login: dict = {}  # refresh token -> {"token", "expires", "uploads"}
_everything: dict = {}  # platform -> (time read, every post)


class BadRequest(ValueError):
    """The caller asked for something that makes no sense (a bad date, an unknown type, a cursor that is not ours)."""


class PlatformError(Exception):
    """A platform could not give its posts. The message is plain words for the person using the admin."""


def reset_cache() -> None:
    with _lock:
        _yt_login.clear()
        _everything.clear()


# ---------------------------------------------------------------------------------------------------------------- YouTube


def _yt_session() -> dict:
    missing = _missing(YT_ENV)
    if missing:  # no old-style keys: use the account connected on the Connections page
        with _lock:
            got = _yt_login.get("connected")
        if got and got["expires"] > time.time() + 30:
            return got
        try:
            import social_host
            token, expires = social_host.youtube_login()
        except Exception as e:  # noqa: BLE001 - whatever is wrong is shown as words
            raise PlatformError(getattr(e, "safe_message", None) or "YouTube is not connected. Use the Connections page.") from None
        got = {"token": token, "expires": expires, "uploads": (got or {}).get("uploads")}
        with _lock:
            _yt_login["connected"] = got
        return got
    refresh = os.environ["YT_REFRESH_TOKEN"]
    with _lock:
        got = _yt_login.get(refresh)
    if got and got["expires"] > time.time() + 30:
        return got
    try:
        token = _request(TOKEN_URL, {
            "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
            "refresh_token": refresh, "grant_type": "refresh_token",
        })
        got = {"token": token["access_token"], "expires": time.time() + float(token.get("expires_in") or 3000), "uploads": (got or {}).get("uploads")}
    except (RuntimeError, KeyError) as e:
        raise PlatformError(f"YouTube login failed: {e}. Make a new refresh token.") from None
    with _lock:
        _yt_login[refresh] = got
    return got


def _yt_get(path: str, params: dict) -> dict:
    session = _yt_session()
    try:
        return _request(f"{YT_API}/{path}?{urllib.parse.urlencode(params)}", headers={"Authorization": f"Bearer {session['token']}"})
    except RuntimeError as e:
        raise PlatformError("YouTube did not answer." if str(e).startswith("no answer") else f"YouTube said no: {e}") from None


def _yt_uploads_playlist() -> str:
    session = _yt_session()
    if not session.get("uploads"):
        items = _yt_get("channels", {"part": "contentDetails", "mine": "true"}).get("items") or []
        if not items:
            raise PlatformError("This Google account has no YouTube channel.")
        session["uploads"] = items[0]["contentDetails"]["relatedPlaylists"]["uploads"]
    return session["uploads"]


def _seconds(iso: str) -> int:
    """PT1H2M3S -> 3723"""
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    d, h, mi, s = (int(x or 0) for x in m.groups()) if m else (0, 0, 0, 0)
    return d * 86400 + h * 3600 + mi * 60 + s


def _count(value) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _yt_post(v: dict) -> dict:
    snip, stats = v.get("snippet") or {}, v.get("statistics") or {}
    short = 0 < _seconds((v.get("contentDetails") or {}).get("duration", "")) <= SHORT_MAX_S
    thumbs = snip.get("thumbnails") or {}
    thumb = next((thumbs[k]["url"] for k in ("high", "medium", "standard", "default") if k in thumbs), "")
    return {
        "platform": "youtube", "id": v["id"], "type": "short" if short else "video", "title": snip.get("title", ""),
        "thumbnail": thumb,
        "url": f"https://www.youtube.com/shorts/{v['id']}" if short else f"https://www.youtube.com/watch?v={v['id']}",
        "posted_at": _iso(snip.get("publishedAt")), "views": _count(stats.get("viewCount")),
        "likes": _count(stats.get("likeCount")), "comments": _count(stats.get("commentCount")),
        "_text": snip.get("title", ""),
    }


def _yt_page(token: str | None) -> tuple[list[dict], str | None]:
    """One page of the uploads playlist, with each video's counts. Not the search endpoint: that costs 100 units a call."""
    params = {"part": "contentDetails", "playlistId": _yt_uploads_playlist(), "maxResults": 50}
    if token:
        params["pageToken"] = token
    page = _yt_get("playlistItems", params)
    ids = [i["contentDetails"]["videoId"] for i in page.get("items") or [] if (i.get("contentDetails") or {}).get("videoId")]
    if not ids:
        return [], page.get("nextPageToken")
    found = _yt_get("videos", {"part": "snippet,statistics,contentDetails", "id": ",".join(ids)}).get("items") or []
    by_id = {v["id"]: v for v in found}
    return [_yt_post(by_id[i]) for i in ids if i in by_id], page.get("nextPageToken")


# -------------------------------------------------------------------------------------------------------------- Instagram


def _ig_post(m: dict) -> dict:
    kind = m.get("media_product_type") == "REELS" or m.get("media_type") == "VIDEO"
    caption = m.get("caption") or ""
    return {
        "platform": "instagram", "id": m["id"],
        "type": "reel" if kind else "carousel" if m.get("media_type") == "CAROUSEL_ALBUM" else "photo",
        "title": caption.strip().split("\n", 1)[0].strip(),
        "thumbnail": m.get("thumbnail_url") or m.get("media_url") or "", "url": m.get("permalink", ""),
        "posted_at": _iso(m.get("timestamp")), "likes": _count(m.get("like_count")), "comments": _count(m.get("comments_count")),
        "_text": caption,
    }


def _ig_page(token: str | None) -> tuple[list[dict], str | None]:
    missing = _missing(IG_ENV)
    if missing:  # no old-style keys: use the account connected on the Connections page
        try:
            import social_host
            access, user, base = social_host.instagram_login()
        except Exception as e:  # noqa: BLE001 - whatever is wrong is shown as words
            raise PlatformError(getattr(e, "safe_message", None) or "Instagram is not connected. Use the Connections page.") from None
    else:
        access, user, base = os.environ["IG_ACCESS_TOKEN"], os.environ["IG_USER_ID"], GRAPH
    params = {"fields": IG_FIELDS, "limit": 50, "access_token": access}
    if token:
        params["after"] = token
    try:
        page = _request(f"{base}/{urllib.parse.quote(user)}/media?{urllib.parse.urlencode(params)}")
    except RuntimeError as e:
        text = str(e)
        if text.startswith("no answer"):
            raise PlatformError("Instagram did not answer.") from None
        if re.search(r"token|session|expired", text, re.I):
            raise PlatformError(f"Instagram login has expired: {text}. Make a new access token.") from None
        raise PlatformError(f"Instagram said no: {text}") from None
    after = ((page.get("paging") or {}).get("cursors") or {}).get("after") if (page.get("paging") or {}).get("next") else None
    return [_ig_post(m) for m in page.get("data") or []], after


_PAGES: dict[str, Callable[[str | None], tuple[list[dict], str | None]]] = {"youtube": _yt_page, "instagram": _ig_page}


# --------------------------------------------------------------------------------------------------------------- filtering


def _iso(value: str | None) -> str:
    """Both platforms' timestamps as one ISO form in UTC."""
    try:
        when = datetime.fromisoformat((value or "").replace("Z", "+00:00"))
    except ValueError:
        return ""
    return (when if when.tzinfo else when.replace(tzinfo=timezone.utc)).astimezone(timezone.utc).isoformat(timespec="seconds")


def _day(value: str | None, end: bool) -> str | None:
    """A date such as 2026-12-31 as the first (or last) moment of that day, in UTC."""
    if not value:
        return None
    try:
        when = datetime.fromisoformat(value)
    except ValueError:
        raise BadRequest(f"'{value}' is not a date. Use YYYY-MM-DD.") from None
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    if end and len(value) <= 10:
        when += timedelta(days=1) - timedelta(seconds=1)
    return when.astimezone(timezone.utc).isoformat(timespec="seconds")


def _matcher(types: list[str], q: str, since: str | None, until: str | None) -> Callable[[dict], bool]:
    needle = q.strip().lower()

    def match(p: dict) -> bool:
        return (
            (not types or p["type"] in types)
            and (not needle or needle in p["_text"].lower())
            and (not since or p["posted_at"] >= since)
            and (not until or p["posted_at"] <= until)
        )
    return match


def _order(posts: list[dict], sort: str) -> list[dict]:
    posts = sorted(posts, key=lambda p: p["posted_at"], reverse=sort != "oldest")
    metric = _METRIC.get(sort)
    if metric:  # a count the platform hides goes last; the stable sort keeps newest first among equals
        posts.sort(key=lambda p: p.get(metric) if p.get(metric) is not None else -1, reverse=True)
    return posts


def _public(p: dict) -> dict:
    return {k: v for k, v in p.items() if not k.startswith("_") and v is not None}


# ------------------------------------------------------------------------------------------------------- cursor and paging
# The cursor is opaque to the page: base64 of {"s": sort, ...}. Newest first keeps, for each platform, the page token it
# stopped in and how many posts of that page it used ({"t", "i"}, or {"done": true}). Other sorts keep an offset "o".


def _encode(body: dict) -> str:
    return base64.urlsafe_b64encode(json.dumps(body, separators=(",", ":")).encode()).decode().rstrip("=")


def _decode(cursor: str, sort: str) -> dict:
    try:
        body = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        if not isinstance(body, dict) or body.get("s") != sort:
            raise ValueError
        return body
    except (ValueError, binascii.Error):
        raise BadRequest("That cursor is not valid for these filters. Start again without one.") from None


def _after(token: str | None, i: int, count: int, nxt: str | None) -> dict:
    if i + 1 < count:
        return {"t": token, "i": i + 1}
    return {"t": nxt, "i": 0} if nxt else {"done": True}


def _problem(platform: str, e: Exception) -> str:
    """A plain sentence for whatever went wrong with one platform."""
    if isinstance(e, PlatformError):
        return str(e)
    return f"{'YouTube' if platform == 'youtube' else 'Instagram'} sent something unexpected."  # a reply we did not expect


def _walk(platform: str, start: dict, match: Callable[[dict], bool], since: str | None, want: int) -> tuple[list[tuple[dict, dict]], bool, str | None]:
    """Newest first from `start`: read pages until `want` posts match or the posts run out.
    Returns [(post, where to carry on after it)], whether nothing is left after them, and the problem if a page failed
    (the posts found before it are still good)."""
    page, token, skip = _PAGES[platform], start.get("t"), start.get("i", 0)
    found: list[tuple[dict, dict]] = []
    while True:
        try:
            posts, nxt = page(token)
        except Exception as e:
            return found, True, _problem(platform, e)
        for i in range(skip, len(posts)):
            if since and posts[i]["posted_at"] < since:  # newest first: everything after this is older still
                return found, True, None
            if match(posts[i]):
                found.append((posts[i], _after(token, i, len(posts), nxt)))
                if len(found) >= want:
                    return found, False, None
        if not nxt:
            return found, True, None
        token, skip = nxt, 0


def _read_all(platform: str) -> list[dict]:
    with _lock:
        got = _everything.get(platform)
    if got and time.time() - got[0] < CACHE_S:
        return got[1]
    page, token, posts = _PAGES[platform], None, []
    while True:
        batch, token = page(token)
        posts += batch
        if not token:
            break
    with _lock:
        _everything[platform] = (time.time(), posts)
    return posts


def _guard(platform: str, work: Callable):
    """Run one platform's work. Whatever goes wrong comes back as a plain message, never as an exception."""
    try:
        return work(), None
    except Exception as e:
        return None, _problem(platform, e)


def list_posts(platform: str = "all", types: list[str] | None = None, q: str = "", since: str | None = None,
               until: str | None = None, sort: str = "newest", cursor: str | None = None) -> dict:
    """since/until are ISO dates (or datetimes). Raises BadRequest for values that make no sense."""
    if platform != "all" and platform not in PLATFORMS:
        raise BadRequest(f"Unknown platform '{platform}'.")
    if sort not in SORTS:
        raise BadRequest(f"Unknown sort '{sort}'.")
    types = [t for t in (types or []) if t]
    unknown = [t for t in types if not any(t in kinds for kinds in TYPES.values())]
    if unknown:
        raise BadRequest(f"Unknown type '{unknown[0]}'.")
    since, until = _day(since, False), _day(until, True)
    # A type that only exists on one platform means the other is not asked at all.
    names = [p for p in PLATFORMS if platform in ("all", p) and (not types or any(t in TYPES[p] for t in types))]
    match = _matcher(types, q, since, until)
    state = _decode(cursor, sort) if cursor else {"s": sort}
    errors: dict[str, str] = {}

    if sort != "newest":
        offset = state.get("o", 0)
        if not isinstance(offset, int) or offset < 0:
            raise BadRequest("That cursor is not valid for these filters. Start again without one.")
        with ThreadPoolExecutor(max_workers=2) as pool:
            jobs = {p: pool.submit(_guard, p, lambda p=p: _read_all(p)) for p in names}
            posts: list[dict] = []
            for p, job in jobs.items():
                got, err = job.result()
                if err:
                    errors[p] = err
                else:
                    posts += [x for x in got if match(x)]
        posts = _order(posts, sort)
        more = offset + PAGE_SIZE < len(posts)
        return {
            "items": [_public(p) for p in posts[offset:offset + PAGE_SIZE]],
            "next_cursor": _encode({"s": sort, "o": offset + PAGE_SIZE}) if more else None, "errors": errors,
        }

    # Newest first. Each platform reads ahead until it has one more than a page of matches, so the merge is exact and
    # we know for certain whether "Load more" has anything behind it.
    where = {p: state.get(p) or {} for p in names}
    live = [p for p in names if not where[p].get("done")]
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs = {p: pool.submit(_walk, p, where[p], match, since, PAGE_SIZE + 1) for p in live}
        results = {p: job.result() for p, job in jobs.items()}
    candidates: list[tuple[dict, str, dict]] = []
    ended: dict[str, bool] = {}
    for p, (found, exhausted, err) in results.items():
        if err:
            errors[p] = err
        ended[p] = exhausted
        candidates += [(post, p, resume) for post, resume in found]
    candidates.sort(key=lambda c: c[0]["posted_at"], reverse=True)
    page, rest = candidates[:PAGE_SIZE], candidates[PAGE_SIZE:]

    resume: dict[str, dict] = {}
    for p in names:
        if p not in results or (p in errors and not any(c[1] == p for c in rest)):
            resume[p] = {"done": True}
            continue
        taken = [c for c in page if c[1] == p]
        left = [c for c in rest if c[1] == p]
        if taken and (left or not ended[p]):
            resume[p] = taken[-1][2]
        elif left:
            resume[p] = where[p]  # the other platform filled this page; start here again next time
        else:
            resume[p] = {"done": True}
    more = any(not r.get("done") for r in resume.values())
    return {
        "items": [_public(c[0]) for c in page],
        "next_cursor": _encode({"s": sort, **resume}) if more else None, "errors": errors,
    }
