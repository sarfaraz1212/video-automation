"""python test_r2.py: signing shape and the upload flow against a fake R2."""
import datetime as dt, hashlib, tempfile
from pathlib import Path
import httpx, r2

ENV = dict(R2_ACCOUNT_ID="acc", R2_ACCESS_KEY_ID="KEY", R2_SECRET_ACCESS_KEY="SEC", R2_BUCKET="bkt", R2_PUBLIC_BASE_URL="https://pub.example.com/")
seen = []
stored = set()
def handler(req: httpx.Request):
    seen.append((req.method, req.url.path, req.headers.get("authorization", "")))
    if req.method == "HEAD": return httpx.Response(200 if req.url.path in stored else 404)
    if req.method == "PUT": stored.add(req.url.path); req.read(); return httpx.Response(200)
    return httpx.Response(405)

h = r2.sign("PUT", "acc.r2.cloudflarestorage.com", "/bkt/a.mp4", "KEY", "SEC", dt.datetime(2026, 12, 12, 8, 0, 0))
assert h["Authorization"].startswith("AWS4-HMAC-SHA256 Credential=KEY/20261212/auto/s3/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=")
assert r2.sign("PUT", "h", "/b/a", "K", "S", dt.datetime(2026, 12, 12)) == r2.sign("PUT", "h", "/b/a", "K", "S", dt.datetime(2026, 12, 12))
assert r2.sign("PUT", "h", "/b/a", "K", "S", dt.datetime(2026, 12, 12))["Authorization"] != r2.sign("PUT", "h", "/b/a", "K", "T", dt.datetime(2026, 12, 12))["Authorization"]

f = Path(tempfile.mkdtemp()) / "film.mp4"; f.write_bytes(b"x" * 1000)
c = r2.R2(ENV, httpx.Client(transport=httpx.MockTransport(handler)))
url = c.publish("run/film.mp4", f)
assert url.startswith("https://pub.example.com/") and url.endswith(".mp4") and "SEC" not in url
assert [m for m, *_ in seen] == ["HEAD", "PUT"], seen
seen.clear(); assert c.publish("run/film.mp4", f) == url and [m for m, *_ in seen] == ["HEAD"], seen  # not uploaded twice
assert c.object_name("run/other.mp4", 1000) != c.object_name("run/film.mp4", 1000)

# wrangler backend: archive folder layout, public name, no second upload
calls = []
r2.MANIFEST = Path(tempfile.mkdtemp()) / "m.json"
w = r2.WranglerR2({"R2_BUCKET": "pub", "R2_PUBLIC_BASE_URL": "https://pub.example.com/", "R2_ARCHIVE_BUCKET": "arch"}, run=calls.append)
u = w.publish("20261212-nadir/film.mp4", f)
assert u.startswith("https://pub.example.com/") and u.endswith(".mp4")
assert [c[3] for c in calls] == ["arch/panjabanimated/20261212-nadir/film.mp4", "pub/" + u.rsplit("/", 1)[1]], calls
calls.clear(); assert w.publish("20261212-nadir/film.mp4", f) == u and calls == []
assert isinstance(r2.make({"R2_BUCKET": "b", "R2_PUBLIC_BASE_URL": "https://x"}), r2.WranglerR2)
assert isinstance(r2.make({**ENV, "R2_BUCKET": "b"}), r2.R2)
print("ok")
