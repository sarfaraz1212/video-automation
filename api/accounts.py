"""Are the YouTube and Instagram accounts connected for uploads? Each check asks the platform itself, so "connected" means the
saved login works right now, not just that something is saved.

Set these for the API (the same values the n8n upload workflow uses):
  YouTube    YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN      (Google Cloud OAuth client, YouTube Data API v3)
  Instagram  IG_ACCESS_TOKEN, IG_USER_ID                           (Instagram Graph API, Business or Creator account)
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

GRAPH = "https://graph.facebook.com/v21.0"
TOKEN_URL = "https://oauth2.googleapis.com/token"
YT_CHANNELS = "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true"


def _request(url: str, data: dict | None = None, headers: dict | None = None, timeout: float = 5.0) -> dict:
    """GET (or POST form data) and decode the JSON answer. Raises RuntimeError with the platform's own message."""
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read() or b"{}")
        except ValueError:
            err = {}
        inner = err.get("error")
        message = (inner.get("message") if isinstance(inner, dict) else None) or err.get("error_description") or inner
        raise RuntimeError(str(message or f"HTTP {e.code}")) from None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise RuntimeError(f"no answer ({getattr(e, 'reason', e)})") from None


def _result(connected: bool, account: str = "", detail: str = "", hint: str = "") -> dict:
    return {
        "connected": connected, "account": account, "detail": detail, "hint": hint,
        "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def _missing(names: list[str]) -> list[str]:
    return [n for n in names if not os.environ.get(n)]


def check_youtube() -> dict:
    hint = "Set YT_CLIENT_ID, YT_CLIENT_SECRET and YT_REFRESH_TOKEN for the API (a Google OAuth client with the YouTube Data API on)."
    missing = _missing(["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"])
    if missing:
        return _result(False, detail=f"Not set up: {', '.join(missing)} missing", hint=hint)
    try:
        token = _request(TOKEN_URL, {
            "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
            "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token",
        })["access_token"]
        items = _request(YT_CHANNELS, headers={"Authorization": f"Bearer {token}"}).get("items") or []
    except (RuntimeError, KeyError) as e:
        return _result(False, detail=f"Google refused the login: {e}", hint="Sign in to Google again and save a new refresh token.")
    if not items:
        return _result(False, detail="Signed in, but this Google account has no YouTube channel", hint="Create a channel first.")
    return _result(True, account=items[0]["snippet"]["title"], detail="Signed in")


def check_instagram() -> dict:
    hint = "Set IG_ACCESS_TOKEN and IG_USER_ID for the API (Instagram Graph API, Business or Creator account linked to a Facebook Page)."
    missing = _missing(["IG_ACCESS_TOKEN", "IG_USER_ID"])
    if missing:
        return _result(False, detail=f"Not set up: {', '.join(missing)} missing", hint=hint)
    query = urllib.parse.urlencode({"fields": "username", "access_token": os.environ["IG_ACCESS_TOKEN"]})
    try:
        got = _request(f"{GRAPH}/{urllib.parse.quote(os.environ['IG_USER_ID'])}?{query}")
    except RuntimeError as e:
        return _result(False, detail=f"Instagram refused the login: {e}", hint="The token may have expired (they last 60 days). Make a new one.")
    return _result(True, account="@" + got["username"] if got.get("username") else "", detail="Signed in")


def check_all() -> dict:
    """Both checks at once, so a slow platform does not hold up the other."""
    with ThreadPoolExecutor(max_workers=2) as pool:
        yt, ig = pool.submit(check_youtube), pool.submit(check_instagram)
        return {"youtube": yt.result(), "instagram": ig.result()}
