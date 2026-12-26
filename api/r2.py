"""Cloudflare R2 as the temporary public home of a render, so Instagram can fetch it.

Plain S3 signing (SigV4) over httpx: no boto3. Set in api/.env:
  R2_BUCKET  R2_PUBLIC_BASE_URL                              (the public temp bucket)
  R2_ARCHIVE_BUCKET                                         (optional, private: keeps panjabanimated/<video>/<render>)
  R2_ACCOUNT_ID  R2_ACCESS_KEY_ID  R2_SECRET_ACCESS_KEY      (optional S3 keys; without them wrangler, already signed in, uploads)
Add the public host to ALLOWED_MEDIA_HOSTS, and give the bucket a lifecycle rule that deletes objects after 1 day
(shortcut: nothing here deletes them, so the rule is the cleanup).
"""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import mimetypes
from pathlib import Path
from urllib.parse import quote

import httpx

NAMES = ("R2_BUCKET", "R2_PUBLIC_BASE_URL")  # the rest is optional
REGION, SERVICE = "auto", "s3"


def _hmac(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode(), hashlib.sha256).digest()


def sign(method: str, host: str, path: str, access_key: str, secret: str, now: dt.datetime) -> dict[str, str]:
    """SigV4 headers for a request with no query string and an unsigned payload (allowed over https)."""
    amz, day = now.strftime("%Y%m%dT%H%M%SZ"), now.strftime("%Y%m%d")
    headers = {"host": host, "x-amz-content-sha256": "UNSIGNED-PAYLOAD", "x-amz-date": amz}
    names = ";".join(sorted(headers))
    canonical = "\n".join([
        method, quote(path, safe="/-_.~"), "",
        "".join(f"{k}:{headers[k]}\n" for k in sorted(headers)), names, "UNSIGNED-PAYLOAD",
    ])
    scope = f"{day}/{REGION}/{SERVICE}/aws4_request"
    to_sign = "\n".join(["AWS4-HMAC-SHA256", amz, scope, hashlib.sha256(canonical.encode()).hexdigest()])
    key = _hmac(_hmac(_hmac(_hmac(("AWS4" + secret).encode(), day), REGION), SERVICE), "aws4_request")
    signature = hmac.new(key, to_sign.encode(), hashlib.sha256).hexdigest()
    return {
        "x-amz-content-sha256": "UNSIGNED-PAYLOAD", "x-amz-date": amz,
        "Authorization": f"AWS4-HMAC-SHA256 Credential={access_key}/{scope}, SignedHeaders={names}, Signature={signature}",
    }


class R2:
    def __init__(self, env: dict[str, str], client: httpx.Client | None = None) -> None:
        self.account, self.key_id, self.secret = env["R2_ACCOUNT_ID"], env["R2_ACCESS_KEY_ID"], env["R2_SECRET_ACCESS_KEY"]
        self.bucket, self.base = env["R2_BUCKET"], env["R2_PUBLIC_BASE_URL"].rstrip("/")
        self.host = f"{self.account}.r2.cloudflarestorage.com"
        self._http = client or httpx.Client(timeout=httpx.Timeout(600, connect=30))

    def object_name(self, asset_id: str, size: int) -> str:
        # Unguessable (keyed by the secret) and stable, so the same render is uploaded once.
        digest = hmac.new(self.secret.encode(), f"{asset_id}:{size}".encode(), hashlib.sha256).hexdigest()[:32]
        return f"{digest}.mp4"

    def _path(self, name: str) -> str:
        return f"/{self.bucket}/{name}"

    def exists(self, name: str) -> bool:
        path = self._path(name)
        head = sign("HEAD", self.host, path, self.key_id, self.secret, dt.datetime.now(dt.UTC))
        return self._http.head(f"https://{self.host}{quote(path, safe='/-_.~')}", headers=head).status_code == 200

    def put_file(self, name: str, file: Path) -> None:
        path = self._path(name)
        headers = sign("PUT", self.host, path, self.key_id, self.secret, dt.datetime.now(dt.UTC))
        headers["Content-Type"] = mimetypes.guess_type(file.name)[0] or "video/mp4"
        with file.open("rb") as f:
            r = self._http.put(f"https://{self.host}{quote(path, safe='/-_.~')}", headers=headers, content=f)
        if r.status_code not in (200, 201):
            raise RuntimeError(f"R2 refused the upload ({r.status_code}).")

    def publish(self, asset_id: str, file: Path) -> str:
        """Upload `file` unless it is already there; return its public address."""
        name = self.object_name(asset_id, file.stat().st_size)
        if not self.exists(name):
            self.put_file(name, file)
        return f"{self.base}/{name}"


MANIFEST = Path(__file__).with_name("r2_uploaded.json")


class WranglerR2:
    """Uploads with `wrangler r2 object put` (the Cloudflare login already on this PC), so no S3 keys are needed.
    shortcut: wrangler takes files up to about 300 MB and starts a process per upload; use the S3 keys beyond that."""

    def __init__(self, env: dict[str, str], run=None) -> None:
        self.bucket, self.base = env["R2_BUCKET"], env["R2_PUBLIC_BASE_URL"].rstrip("/")
        self.archive = env.get("R2_ARCHIVE_BUCKET") or ""
        self.secret = env.get("R2_SECRET_ACCESS_KEY") or env["R2_PUBLIC_BASE_URL"]  # only to make the public name unguessable
        self._run = run or self._wrangler

    @staticmethod
    def _wrangler(args: list[str]) -> None:
        import os
        import shutil
        import subprocess

        exe = shutil.which("wrangler") or shutil.which("npx")
        cmd = ([exe] if exe and "wrangler" in exe.lower() else [exe, "wrangler"]) + args
        done = subprocess.run(cmd, capture_output=True, text=True, timeout=1800, env={**os.environ, "WRANGLER_HIDE_BANNER": "true"})
        if done.returncode != 0:
            raise RuntimeError("wrangler could not upload: " + (done.stderr or done.stdout).strip()[-300:])

    def _seen(self) -> set[str]:
        import json
        try:
            return set(json.loads(MANIFEST.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            return set()

    def _put(self, bucket: str, key: str, file: Path) -> None:
        import json
        tag = f"{bucket}/{key}:{file.stat().st_size}"
        seen = self._seen()
        if tag in seen:
            return
        self._run(["r2", "object", "put", f"{bucket}/{key}", "--file", str(file), "--content-type",
                   mimetypes.guess_type(file.name)[0] or "video/mp4", "--remote"])
        MANIFEST.write_text(json.dumps(sorted(seen | {tag})), encoding="utf-8")

    def publish(self, asset_id: str, file: Path) -> str:
        """Archive under panjabanimated/<video>/<render> (private), then the public temp copy; return its address."""
        if self.archive:
            folder = asset_id.partition("/")[0] or "other"
            self._put(self.archive, f"panjabanimated/{folder}/{file.name}", file)
        name = hmac.new(self.secret.encode(), f"{asset_id}:{file.stat().st_size}".encode(), hashlib.sha256).hexdigest()[:32] + ".mp4"
        self._put(self.bucket, name, file)
        return f"{self.base}/{name}"


def make(env: dict[str, str]):
    """S3-signed upload when the three keys are set, else wrangler."""
    keys = ("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY")
    return R2(env) if all(env.get(k) for k in keys) else WranglerR2(env)
