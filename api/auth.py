"""Password hashing, signed session tokens and the default admin. Stdlib only."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_EMAIL = "admin@videoautomation.local"
DEFAULT_PASSWORD = "admin12345"
DEFAULT_NAME = "Admin"
TOKEN_TTL_S = 60 * 60 * 24 * 30
SECRET_FILE = Path(__file__).resolve().parent / ".admin_secret"


def _secret() -> bytes:
    env = os.environ.get("VP_ADMIN_SECRET")
    if env:
        return env.encode("utf-8")
    if not SECRET_FILE.is_file():
        SECRET_FILE.write_text(secrets.token_hex(32), encoding="utf-8")
        SECRET_FILE.chmod(0o600)
    return SECRET_FILE.read_text(encoding="utf-8").strip().encode("utf-8")


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt_hex, digest_hex = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(password.encode("utf-8"), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1)
        return hmac.compare_digest(digest, bytes.fromhex(digest_hex))
    except (ValueError, TypeError):
        return False


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def make_token(user_id: int, ttl_s: int = TOKEN_TTL_S) -> str:
    body = _b64(json.dumps({"uid": user_id, "exp": int(time.time()) + ttl_s}).encode("utf-8"))
    sig = _b64(hmac.new(_secret(), body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{sig}"


def read_token(token: str) -> int | None:
    """User id from a valid, unexpired token, otherwise None."""
    try:
        body, sig = token.split(".")
        want = _b64(hmac.new(_secret(), body.encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, want):
            return None
        data = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if data["exp"] < time.time():
            return None
        return int(data["uid"])
    except (ValueError, KeyError, TypeError):
        return None


def public_user(row: dict) -> dict:
    return {k: row[k] for k in ("id", "email", "name", "role")}


def find_user_by_email(db, email: str) -> dict | None:
    rows = db.query("SELECT * FROM users WHERE email = ?", [email.strip().lower()])
    return rows[0] if rows else None


def find_user(db, user_id: int) -> dict | None:
    rows = db.query("SELECT * FROM users WHERE id = ?", [user_id])
    return rows[0] if rows else None


def upsert_user(db, email: str, password: str, name: str = DEFAULT_NAME, role: str = "admin", reset: bool = False) -> str:
    """Create a login. Returns "created", "reset" (password replaced) or "exists" (left alone)."""
    email = email.strip().lower()
    existing = find_user_by_email(db, email)
    if existing:
        if not reset:
            return "exists"
        db.query("UPDATE users SET password_hash = ?, name = ?, role = ? WHERE id = ?", [hash_password(password), name, role, existing["id"]])
        return "reset"
    db.query(
        "INSERT INTO users (email, name, role, password_hash, created) VALUES (?,?,?,?,?)",
        [email, name, role, hash_password(password), datetime.now(timezone.utc).isoformat(timespec="seconds")],
    )
    return "created"


def ensure_default_admin(db, email: str | None = None, password: str | None = None) -> bool:
    """Insert the default admin unless that email already exists. Returns True if it inserted."""
    email = email or os.environ.get("VP_ADMIN_EMAIL") or DEFAULT_EMAIL
    password = password or os.environ.get("VP_ADMIN_PASSWORD") or DEFAULT_PASSWORD
    return upsert_user(db, email, password) == "created"
