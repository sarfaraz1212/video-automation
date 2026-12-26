"""End-to-end smoke run against fake Google and Instagram servers. Not a test suite.

Run from the project root after `pip install -e .`: python scripts/smoke_e2e.py
"""
import asyncio, base64, io, json, logging, os, re, tempfile
from datetime import timedelta
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import httpx
from integrations.api.app import create_app
from integrations.api.rate_limit import InMemoryRateLimiter
from integrations.api.auth import AuthenticatedUser
from integrations.bootstrap import build_container
from integrations.config import load_settings
from integrations.errors import ResourceNotFound
from integrations.logging import JsonFormatter, RedactionFilter
from integrations.repositories.migrate import apply_migrations
from integrations.shared.assets import AssetInfo
from integrations.timestamps import utc_now, format_ts
from integrations.worker import Worker

FAILS = []
def check(name, cond, extra=""):
    print(("ok   " if cond else "FAIL ") + name, "" if cond else extra)
    if not cond: FAILS.append(name)

SIZE = 3 * 256 * 1024 + 1000
SECRETS = ["ya29.PLANTEDACCESS", "1//PLANTEDREFRESH", "IGPLANTEDSHORT", "IGPLANTEDLONG", "PLANTEDCODE", "upload_id=PLANTEDSESSION", "client-secret-PLANTED"]

class Clock:
    offset = timedelta()
    def __call__(self): return utc_now() + self.offset
clock = Clock()

class Fake:
    def __init__(self):
        self.reset_yt(); self.reset_ig()
    def reset_yt(self):
        self.stored = 0; self.sessions = 0; self.videos = 0; self.fail_chunk = None; self.lose_final = False
        self.yt_mode = None; self.processed = True; self.session_down = False; self.deleted = None
    def reset_ig(self):
        self.container = ["IN_PROGRESS", "FINISHED"]; self.publishes = 0; self.publish_mode = None; self.published = False
        self.caption = ""; self.containers = 0
    def handler(self, r):
        h, p = r.url.host, r.url.path
        if h == "oauth2.googleapis.com":
            if p == "/revoke": return httpx.Response(200)
            if self.yt_mode == "revoked": return httpx.Response(400, json={"error": "invalid_grant"})
            return httpx.Response(200, json={"access_token": SECRETS[0], "refresh_token": SECRETS[1], "expires_in": 3600,
                "scope": "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly"})
        if h == "www.googleapis.com":
            if p.endswith("/channels"): return httpx.Response(200, json={"items": [{"id": "UC1", "snippet": {"title": "Chan"}, "contentDetails": {"relatedPlaylists": {"uploads": "UU1"}}}]})
            if p.endswith("/playlistItems"): return httpx.Response(200, json={"items": [{"contentDetails": {"videoId": "vid1"}}]})
            if p == "/youtube/v3/videos" and r.method == "DELETE": self.deleted = r.url.params["id"]; return httpx.Response(204)
            if p == "/youtube/v3/videos" and "snippet" in r.url.params.get("part", ""):
                when = (clock() - timedelta(days=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
                return httpx.Response(200, json={"items": [{"id": "vid1", "snippet": {"title": "Hi", "publishedAt": when}, "statistics": {"viewCount": "40", "likeCount": "3"},
                    "contentDetails": {"duration": "PT30S"}, "status": {"privacyStatus": "public"}}]})
            if p == "/upload/youtube/v3/videos" and r.method == "POST":
                if self.yt_mode == "quota": return httpx.Response(403, json={"error": {"errors": [{"reason": "quotaExceeded"}]}})
                self.sessions += 1; self.stored = 0
                return httpx.Response(200, headers={"Location": "https://www.googleapis.com/upload/youtube/v3/videos?" + SECRETS[5]})
            if p == "/upload/youtube/v3/videos" and r.method == "PUT":
                rng = r.headers["Content-Range"]
                if rng.startswith("bytes */"):
                    if self.session_down: return httpx.Response(503)
                    if self.stored >= SIZE: return httpx.Response(201, json={"id": "vid1"})
                    return httpx.Response(308, headers={"Range": f"bytes=0-{self.stored-1}"} if self.stored else {})
                start, end = map(int, re.match(r"bytes (\d+)-(\d+)/", rng).groups())
                assert start == self.stored and len(r.content) == end - start + 1, (start, self.stored)
                if self.fail_chunk == start: self.fail_chunk = None; return httpx.Response(503)
                self.stored = end + 1
                if self.stored >= SIZE:
                    self.videos += 1
                    if self.lose_final: self.lose_final = False; raise httpx.ReadTimeout("lost", request=r)
                    return httpx.Response(201, json={"id": "vid1"})
                return httpx.Response(308, headers={"Range": f"bytes=0-{self.stored-1}"})
            if p.endswith("/videos"):
                return httpx.Response(200, json={"items": [{"status": {"uploadStatus": "processed" if self.processed else "uploaded"}}]})
        if h == "youtubeanalytics.googleapis.com":
            m = r.url.params["metrics"]
            if "Impressions" in m: return httpx.Response(400, json={"error": {"message": "unsupported metric"}})
            if r.url.params.get("dimensions") == "day":
                return httpx.Response(200, json={"columnHeaders": [{"name": n} for n in ["day"] + m.split(",")],
                    "rows": [["2026-12-01", 10, 5.0, 20.0, 60.0, 1, 0, 0, 1, 0], ["2026-12-02", 30, 20.0, 40.0, 80.0, 2, 1, 1, 0, 0]]})
            return httpx.Response(200, json={"columnHeaders": [{"name": "insightTrafficSourceType"}, {"name": "views"}, {"name": "estimatedMinutesWatched"}], "rows": [["SHORTS", 38, 24.0]]})
        if h == "api.instagram.com":
            return httpx.Response(200, json={"data": [{"access_token": SECRETS[2], "user_id": "99", "permissions": "instagram_business_basic,instagram_business_content_publish"}]})
        if h == "graph.instagram.com":
            if p in ("/access_token", "/refresh_access_token"):
                return httpx.Response(200, json={"access_token": SECRETS[3], "expires_in": 5183944})
            assert p.startswith("/v99.0/"), p
            p = p.removeprefix("/v99.0/")
            if p == "me": return httpx.Response(200, json={"user_id": "1784", "username": "ig", "account_type": "BUSINESS"})
            if p.endswith("content_publishing_limit"): return httpx.Response(200, json={"data": [{"quota_usage": 0, "config": {"quota_total": 50}}]})
            if p == "1784/media" and r.method == "GET":
                ts = clock().strftime("%Y-%m-%dT%H:%M:%S+0000")
                return httpx.Response(200, json={"data": [{"id": "777", "caption": self.caption, "timestamp": ts}]})
            if p == "1784/media":
                self.containers += 1; self.caption = parse_qs(r.content.decode()).get("caption", [""])[0]
                return httpx.Response(200, json={"id": "555"})
            if p == "555":
                if self.published: return httpx.Response(200, json={"status_code": "PUBLISHED"})
                s = self.container.pop(0) if len(self.container) > 1 else self.container[0]
                return httpx.Response(200, json={"status_code": s})
            if p == "1784/media_publish":
                self.publishes += 1
                if self.publish_mode == "timeout_after_publish":
                    self.published = True; raise httpx.ReadTimeout("lost", request=r)
                self.published = True
                return httpx.Response(200, json={"id": "777"})
            if p.endswith("/insights"):
                return httpx.Response(200, json={"data": [{"name": n, "values": [{"value": v}]} for n, v in
                    (("views", 40), ("reach", 30), ("likes", 3), ("comments", 1), ("shares", 0), ("saved", 2), ("total_interactions", 6), ("ig_reels_avg_watch_time", 4500), ("ig_reels_video_view_total_time", 120000))]})
            if p == "777": return httpx.Response(200, json={"permalink": "https://www.instagram.com/reel/abc/"})
        return httpx.Response(404, json={})

class Auth:
    async def authenticate(self, request):
        u = request.headers.get("X-Test-User"); return AuthenticatedUser(u) if u else None
class Assets:
    async def describe(self, user_id, asset_id):
        if not asset_id.startswith(user_id + "-"): raise ResourceNotFound("Asset not found.")
        return AssetInfo(size_bytes=SIZE, mime_type="video/mp4")
    async def read(self, user_id, asset_id, offset, length): return b"x" * length
    async def public_url(self, user_id, asset_id): return f"https://media.example.com/{asset_id}.mp4"

async def main():
    tmp = Path(tempfile.mkdtemp()); db = tmp / "e.db"; apply_migrations(db)
    os.environ.update(SQLITE_PATH=str(db), ALLOWED_MEDIA_HOSTS="media.example.com", FRONTEND_CALLBACK_URL="https://app.example.com/cb",
        TOKEN_ENCRYPTION_KEYS="1:" + base64.b64encode(os.urandom(32)).decode(), TOKEN_ENCRYPTION_ACTIVE_VERSION="1",
        GOOGLE_CLIENT_ID="gid", GOOGLE_CLIENT_SECRET=SECRETS[6], GOOGLE_REDIRECT_URI="https://api.example.com/api/integrations/youtube/callback",
        META_APP_ID="mid", META_APP_SECRET=SECRETS[6], META_REDIRECT_URI="https://api.example.com/api/integrations/instagram/callback", META_GRAPH_API_VERSION="v99.0")
    logs = io.StringIO(); handler = logging.StreamHandler(logs); handler.addFilter(RedactionFilter()); handler.setFormatter(JsonFormatter())
    logging.getLogger().handlers = [handler]; logging.getLogger().setLevel(logging.DEBUG)
    for n in ("httpx", "httpcore"): logging.getLogger(n).setLevel(logging.WARNING)
    fake = Fake()
    c = build_container(load_settings(None), auth=Auth(), assets=Assets(), rate_limiter=InMemoryRateLimiter(capacity=100, refill_per_second=0), transport=httpx.MockTransport(fake.handler), clock=clock)
    c.registry.get("youtube").adapter._publisher._chunk = 256 * 1024
    app = create_app(c); worker = Worker(c)
    bodies = []
    async def capture(r): await r.aread(); bodies.append(r.text + str(r.headers))
    api = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://api.example.com", event_hooks={"response": [capture]})
    A, B = {"X-Test-User": "alice"}, {"X-Test-User": "bob"}

    async def tick(advance=0):
        clock.offset += timedelta(seconds=advance)
        worker._maintenance_due = None
        await worker.tick()
        while worker._running: await asyncio.sleep(0.01)

    async def connect(provider, headers):
        r = await api.get(f"/api/integrations/{provider}/connect", headers=headers)
        q = parse_qs(urlsplit(r.json()["authorization_url"]).query)
        cookie = r.headers["set-cookie"]; nonce = cookie.split("oauth_binding=")[1].split(";")[0]
        return q, nonce, cookie
    async def callback(provider, state, nonce, headers=None, **extra):
        api.cookies.clear()
        h = dict(headers or {}); 
        if nonce: h["Cookie"] = f"oauth_binding={nonce}"
        return await api.get(f"/api/integrations/{provider}/callback", params={"state": state, "code": SECRETS[4], **extra}, headers=h)

    check("unauthenticated is 401", (await api.get("/api/social-accounts")).status_code == 401)
    q, nonce, cookie = await connect("youtube", A)
    check("pkce S256 + offline", q["code_challenge_method"] == ["S256"] and q["access_type"] == ["offline"])
    check("cookie flags", all(x in cookie.lower() for x in ("httponly", "secure", "samesite=lax")))
    r = await callback("youtube", q["state"][0], "A" * 43)
    check("wrong binding cookie rejected", "error=oauth_state_invalid" in r.headers["location"], r.headers["location"])
    q, nonce, _ = await connect("youtube", A)
    r = await callback("youtube", q["state"][0], nonce, B)
    check("other session user rejected", "oauth_state_invalid" in r.headers["location"])
    q, nonce, _ = await connect("youtube", A)
    r = await callback("youtube", q["state"][0], nonce, redirect_uri="https://evil.example", next="https://evil.example")
    check("youtube callback ok, no open redirect", r.headers["location"] == "https://app.example.com/cb?status=success&provider=youtube", r.headers["location"])
    r = await callback("youtube", q["state"][0], nonce)
    check("replayed state rejected", "oauth_state_invalid" in r.headers["location"])
    q, nonce, _ = await connect("youtube", A)
    r = await callback("youtube", q["state"][0], nonce, error="access_denied")
    check("denial handled", "error=access_denied" in r.headers["location"])
    q, nonce, _ = await connect("instagram", A)
    r = await callback("instagram", q["state"][0], nonce)
    check("instagram callback ok", "status=success" in r.headers["location"], r.headers["location"] + logs.getvalue()[-600:])
    accounts = {a["provider"]: a["id"] for a in (await api.get("/api/social-accounts", headers=A)).json()}
    yt, ig = accounts["youtube"], accounts["instagram"]
    check("bob sees no accounts", (await api.get("/api/social-accounts", headers=B)).json() == [])
    check("bob cannot delete", (await api.delete(f"/api/social-accounts/{yt}", headers=B)).status_code == 404)

    def body(account, **kw):
        base = {"social_account_id": account, "asset_id": "alice-1", "title": "Hi", "caption": "cap", "options": {"made_for_kids": False}}
        if account == ig: base.update(title=None, options={})
        return {**base, **kw}
    async def post(key, b, headers=A): return await api.post("/api/publish", json=b, headers={**headers, "Idempotency-Key": key})
    async def job(i): return (await api.get(f"/api/publish/{i}", headers=A)).json()

    check("bob cannot publish to alice account", (await post("b1", body(yt, asset_id="bob-1"), B)).status_code == 404)
    check("alice cannot use bob asset", (await post("a0", body(yt, asset_id="bob-1"))).status_code == 404)
    check("unknown option rejected", (await post("a0", body(yt, options={"made_for_kids": False, "x": 1}))).status_code == 422)
    check("missing key rejected", (await api.post("/api/publish", json=body(yt), headers=A)).status_code == 422)
    inj = "' OR 1=1; DROP TABLE publishing_jobs;--"
    check("sql injection inert", (await post("i1", body(inj))).status_code == 404 and (await post("'--;DROP", body(yt, asset_id=inj))).status_code == 404 and (await api.get(f"/api/publish/{inj}", headers=A)).status_code == 404)
    rs = await asyncio.gather(*(post("same", body(yt, user_id="bob")) for _ in range(5)))
    ids = {r.json()["id"] for r in rs}
    check("concurrent identical requests make one job", len(ids) == 1 and sorted(r.status_code for r in rs) == [200, 200, 200, 200, 201], [r.status_code for r in rs])
    j1 = ids.pop()
    check("user_id in body ignored", (await api.get(f"/api/publish/{j1}", headers=B)).status_code == 404)
    check("same key new body 409", (await post("same", body(yt, title="Other"))).status_code == 409)
    check("bob cannot cancel/retry", (await api.post(f"/api/publish/{j1}/cancel", headers=B)).status_code == 404 and (await api.post(f"/api/publish/{j1}/retry", headers=B)).status_code == 404)

    fake.fail_chunk = 256 * 1024; fake.processed = False
    await tick()
    j = await job(j1)
    check("upload with 5xx mid-chunk resumes", j["status"] == "PROCESSING" and fake.sessions == 1 and fake.videos == 1, (j, fake.sessions, logs.getvalue()[-900:]))
    fake.processed = True; await tick(120)
    j = await job(j1)
    check("processing -> published", j["status"] == "PUBLISHED" and j["external_url"].endswith("/shorts/vid1"), j)
    check("attempt history", [a["outcome"] for a in j["history"]] == ["succeeded", "succeeded"], j["history"])
    # ---- Instagram through Unified Login (Facebook Login for Business)
    from integrations.instagram.oauth import InstagramOAuth
    from integrations.instagram.adapter import InstagramAdapter
    from integrations.instagram.client import InstagramClient
    from pydantic import SecretStr
    seen = []
    def fb(r):
        seen.append((r.url.host, r.url.path, dict(r.url.params), r.headers.get("authorization")))
        if r.url.path.endswith("/oauth/access_token"): return httpx.Response(200, json={"access_token": "FBTOKEN"})
        if r.url.path.endswith("/debug_token"): return httpx.Response(200, json={"data": {"scopes": ["instagram_basic", "instagram_content_publish"], "expires_at": 0}})
        if r.url.path.endswith("/me/assigned_instagram_accounts"): return httpx.Response(200, json={"data": [{"id": "1784", "username": "ig"}]})
        return httpx.Response(404, json={})
    uh = httpx.AsyncClient(transport=httpx.MockTransport(fb))
    uo = InstagramOAuth(uh, "mid", SecretStr("sec"), config_id="CFG", graph_version="v99.0")
    url = uo.authorization_url("st", "https://api.example.com/cb")
    check("unified: dialog url carries config_id and state", url.startswith("https://www.facebook.com/v99.0/dialog/oauth?") and "config_id=CFG" in url and "state=st" in url and "scope=" not in url, url)
    cred = await uo.exchange_code(SecretStr("code"), "https://api.example.com/cb")
    check("unified: token never expires, permissions read from debug_token", cred.expires_at is None and "instagram_content_publish" in cred.scopes and cred.access_token.get_secret_value() == "FBTOKEN")
    ad = InstagramAdapter(uo, InstagramClient(uh, "v99.0", host="https://graph.facebook.com"), None, True)
    info = await ad.get_account_info(cred)
    check("unified: account comes from assigned_instagram_accounts", info.provider_account_id == "1784" and info.account_name == "ig" and seen[-1][3] == "Bearer FBTOKEN", seen[-1])
    try: await uo.refresh(cred); refreshed = True
    except Exception: refreshed = False
    check("unified: no refresh, reconnect instead", not refreshed)
    cred2 = await ad.credentials_from_token(SecretStr("FBTOKEN-pasted-0123456789"))
    check("unified: a pasted token is checked with debug_token", "instagram_basic" in cred2.scopes and cred2.expires_at is None)
    r = await api.post("/api/integrations/instagram/token", json={"token": "x" * 30}, headers=A)
    check("pasted token refused when Unified Login is off", r.status_code == 403 and "x" * 30 not in r.text, r.text)
    check("pasted token: too short is 422", (await api.post("/api/integrations/instagram/token", json={"token": "x"}, headers=A)).status_code == 422)
    await uh.aclose()
    # ---- insights: performance, low flag, re-upload, limits
    r = await api.get("/api/insights/youtube/videos", headers=A); v = r.json()["items"][0]
    check("insights: video listed, low flagged, reuploadable", v["id"] == "vid1" and v["low"] and v["reuploadable"], r.text)
    r = await api.get("/api/insights/youtube/videos/vid1", headers=A); rep = r.json()
    check("insights: totals add up, weighted average", rep["totals"]["views"] == 40 and rep["totals"]["avg_view_seconds"] == 35.0 and rep["sources"][0]["insightTrafficSourceType"] == "SHORTS", r.text)
    check("insights: impressions unsupported is reported, not fatal", rep["impressions"]["supported"] is False)
    from integrations.youtube.insights import low_verdict, pacific_day
    check("low: too new is never low; old and small is", low_verdict(3, 5, None) == [] and low_verdict(10, 40, None) != [] and low_verdict(10, 500, None) == [])
    check("low: well under the channel median", low_verdict(10, 150, 1000) != [] and low_verdict(10, 400, 1000) == [])
    d, start, end = pacific_day(__import__("datetime").datetime(2026, 12, 12, 7, 30, tzinfo=__import__("datetime").UTC))
    check("quota day is Pacific", d == "2026-12-11" and end.isoformat() == "2026-12-12T08:00:00+00:00", (d, end))
    r = await api.get("/api/insights/instagram/videos", headers=A)
    check("instagram insights: list with views", r.status_code == 200 and r.json()["items"] and r.json()["items"][0]["views"] == 40, r.text)
    r = await api.get(f"/api/insights/instagram/videos/{r.json()['items'][0]['id']}", headers=A)
    check("instagram insights: reel totals, watch time in seconds", r.status_code == 200 and r.json()["totals"]["avg_watch_seconds"] == 4.5 and r.json()["totals"]["saves"] == 2, r.text)
    lim0 = (await api.get("/api/insights/limits", headers=A)).json()["youtube"]
    r1 = await api.post("/api/insights/youtube/videos/vid1/reupload", json={"title": "Again"}, headers=A)
    r2 = await api.post("/api/insights/youtube/videos/vid1/reupload", json={"title": "Again"}, headers=A)
    check("reupload: double click makes one job", r1.status_code == 201 and r1.json()["created"] and not r2.json()["created"] and r1.json()["job_id"] == r2.json()["job_id"], (r1.text, r2.text))
    check("reupload: the same render, new title", (await job(r1.json()["job_id"]))["title"] == "Again")
    check("reupload: bob has no such video", (await api.post("/api/insights/youtube/videos/vid1/reupload", json={}, headers=B)).status_code == 404)
    check("reupload: delete needs the delete permission", (await api.post("/api/insights/youtube/videos/vid1/reupload", json={"delete_old": True}, headers=A)).status_code == 403)
    lim1 = (await api.get("/api/insights/limits", headers=A)).json()["youtube"]
    check("limits: a started upload uses 1600 units", lim1["units_used"] - lim0["units_used"] >= 1600 and lim1["uploads_left"] < lim0["uploads_left"] + 1, (lim0, lim1))
    check("limits: nothing blocked yet", lim1["blocked"] is None and lim1["resets_at"] > "2")
    await api.post(f"/api/publish/{r1.json()['job_id']}/cancel", headers=A)  # keep it out of the later worker runs


    fake.reset_yt(); fake.lose_final = True
    j2 = (await post("k2", body(yt))).json()["id"]; await tick()
    j = await job(j2)
    check("lost final response recovered by session query", j["status"] == "PUBLISHED" and fake.videos == 1, j)

    fake.reset_yt(); fake.lose_final = True; fake.session_down = True
    j3 = (await post("k3", body(yt))).json()["id"]; await tick()
    j = await job(j3)
    check("unqueryable after final -> NEEDS_RECONCILIATION", j["status"] == "NEEDS_RECONCILIATION", j)
    fake.session_down = False; await tick(120)
    j = await job(j3)
    check("reconciled to PUBLISHED without re-upload", j["status"] == "PUBLISHED" and fake.videos == 1 and fake.sessions == 1, (j, fake.videos))

    fake.reset_yt(); fake.yt_mode = "quota"
    j4 = (await post("k4", body(yt))).json()["id"]; await tick()
    j = await job(j4)
    check("quota -> queued until reset", j["status"] == "QUEUED" and j["error"]["code"] == "quota_exceeded" and j["next_retry_at"][14:19] == "00:00", j)
    check("cancel queued", (await api.post(f"/api/publish/{j4}/cancel", headers=A)).json()["status"] == "CANCELLED")
    check("cancel published 409", (await api.post(f"/api/publish/{j1}/cancel", headers=A)).status_code == 409)

    j5 = (await post("k5", body(ig))).json()["id"]; await tick()
    check("instagram processing", (await job(j5))["status"] == "PROCESSING")
    await tick(90); j = await job(j5)
    check("instagram published with permalink", j["status"] == "PUBLISHED" and j["external_url"].endswith("/reel/abc/") and fake.publishes == 1, j)

    fake.reset_ig(); fake.container = ["FINISHED"]; fake.publish_mode = "timeout_after_publish"
    j6 = (await post("k6", body(ig, caption="unique six"))).json()["id"]; await tick()
    check("publish timeout -> NEEDS_RECONCILIATION", (await job(j6))["status"] == "NEEDS_RECONCILIATION", await job(j6))
    await tick(120); j = await job(j6)
    check("reconciled, published exactly once", j["status"] == "PUBLISHED" and fake.publishes == 1 and j["external_post_id"] == "777", (j, fake.publishes))

    fake.reset_ig(); fake.container = ["ERROR"]
    j7 = (await post("k7", body(ig))).json()["id"]; await tick()
    check("container ERROR -> FAILED", (await job(j7))["status"] == "FAILED", await job(j7))
    fake.container = ["FINISHED"]
    check("manual retry", (await api.post(f"/api/publish/{j7}/retry", headers=A)).json()["status"] == "QUEUED")
    await tick(); j = await job(j7)
    check("retry uses a new container", j["status"] == "PUBLISHED" and fake.containers == 2, (j, fake.containers))

    fake.reset_ig(); fake.container = ["EXPIRED", "FINISHED"]
    j8 = (await post("k8", body(ig))).json()["id"]; await tick(); j = await job(j8)
    check("container EXPIRED -> retried", j["status"] == "QUEUED", j)
    await tick(4000); j = await job(j8)
    check("new container after expiry publishes", j["status"] == "PUBLISHED" and fake.containers == 2, (j, fake.containers))

    later = format_ts(clock() + timedelta(hours=1))
    fake.reset_ig(); fake.container = ["FINISHED"]
    j9 = (await post("k9", body(ig, scheduled_at=later))).json()["id"]
    await tick(); check("scheduled waits", (await job(j9))["status"] == "SCHEDULED")
    await tick(3700); check("scheduled publishes when due", (await job(j9))["status"] == "PUBLISHED", await job(j9))

    page = (await api.get("/api/publish", params={"limit": 3}, headers=A)).json()
    page2 = (await api.get("/api/publish", params={"limit": 3, "cursor": page["next_cursor"]}, headers=A)).json()
    check("pagination", len(page["items"]) == 3 and not {i["id"] for i in page["items"]} & {i["id"] for i in page2["items"]})
    check("filters", all(i["provider"] == "youtube" for i in (await api.get("/api/publish", params={"provider": "youtube"}, headers=A)).json()["items"]))

    # Lease expiry and reclaim: a worker dies mid-upload.
    fake.reset_yt()
    j10 = (await post("k10", body(yt))).json()["id"]
    claimed = await c.queue.claim(5)
    check("claim once", len(claimed) == 1 and await c.queue.claim(5) == [])
    clock.offset += timedelta(seconds=400); await tick()
    j = await job(j10)
    check("expired lease reclaimed and published", j["status"] == "PUBLISHED" and fake.videos == 1, j)

    # Token refresh: concurrent refreshes leave one consistent row.
    acct = await c.accounts.get_for_user("alice", yt)
    tokens = c.connections._tokens
    await asyncio.gather(tokens.refresh(acct), tokens.refresh(acct))
    after = await c.accounts.get_for_user("alice", yt)
    check("concurrent refresh: one write wins", after.token_version == acct.token_version + 1, (acct.token_version, after.token_version))

    fake.reset_yt(); fake.yt_mode = "revoked"
    s1 = (await post("s1", body(yt, scheduled_at=format_ts(clock() + timedelta(days=30))))).json()["id"]
    j11 = (await post("k11", body(yt))).json()["id"]
    clock.offset += timedelta(hours=2); await tick()
    acct_status = {a["id"]: a["status"] for a in (await api.get("/api/social-accounts", headers=A)).json()}[yt]
    check("revoked grant -> reauth_required", acct_status == "reauth_required", acct_status)
    check("revoked: running and pending jobs fail", (await job(j11))["status"] == "FAILED" and (await job(s1))["status"] == "FAILED")

    check("disconnect", (await api.delete(f"/api/social-accounts/{ig}", headers=A)).status_code == 204)
    row = await c.accounts.get_for_user("alice", ig)
    check("tokens wiped", row.status == "disconnected" and row.encrypted_access_token is None)
    check("unknown provider 404", (await api.get("/api/integrations/tiktok/connect", headers=A)).status_code == 404)
    async def boom(*a, **k): raise RuntimeError("secret internal detail " + SECRETS[0])
    original = c.connections.list_accounts; c.connections.list_accounts = boom
    r = await api.get("/api/social-accounts", headers=A); c.connections.list_accounts = original
    check("unexpected error is generic 500", r.status_code == 500 and "secret" not in r.text, r.text)
    codes = [(await api.get("/api/integrations/youtube/connect", headers=B)).status_code for _ in range(150)]
    check("rate limited", 429 in codes)

    everything = "".join(bodies) + logs.getvalue()
    leaked = [s for s in SECRETS if s in everything and s != "PLANTEDCODE"] + (["code"] if "PLANTEDCODE" in everything else [])
    check("no secrets in responses or logs", not leaked, leaked)
    check("no ciphertext or checkpoint in responses", not re.search(r"encrypted_|checkpoint|v1:[A-Za-z0-9_-]{10}", "".join(bodies)))
    raw = db.read_bytes() + (Path(str(db) + "-wal").read_bytes() if Path(str(db) + "-wal").exists() else b"")
    check("no plaintext tokens in database", not any(s.encode() in raw for s in SECRETS))
    bad = [l for l in logs.getvalue().splitlines() if '"exc_type"' in l and "RuntimeError" not in l]
    check("no unexpected exceptions logged", not bad, bad[:3])
    await api.aclose(); await c.aclose()
    print("\nFAILURES:", len(FAILS), FAILS)
    if FAILS: raise SystemExit(1)

asyncio.run(main())
