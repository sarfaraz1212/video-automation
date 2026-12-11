"""Structured JSON logging with secret redaction."""

import json
import logging
import re
import sys
import traceback
from datetime import UTC, datetime
from typing import Any

from pydantic import SecretBytes, SecretStr

from integrations.timestamps import format_ts

REDACTED = "[REDACTED]"

_SECRET_KEYS = frozenset(
    {
        "access_token", "refresh_token", "code", "client_secret", "code_verifier",
        "authorization", "upload_url", "upload_id", "state", "api_token", "app_secret",
        "cookie", "set-cookie", "password", "checkpoint", "fb_exchange_token",
    }
)  # fmt: skip
# Our own identifiers look like opaque tokens, so they are exempt only under these names.
_ID_FIELDS = frozenset({"job_id", "account_id"})
_ID_VALUE = re.compile(r"[0-9a-f]{32}")

_KEY_NAMES = "|".join(sorted((re.escape(k) for k in _SECRET_KEYS), key=len, reverse=True))
_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"(?i)\bbearer\s+[A-Za-z0-9._~+/=-]+"), f"Bearer {REDACTED}"),
    (re.compile(r"\bBasic\s+[A-Za-z0-9+/=]{8,}"), f"Basic {REDACTED}"),
    # key=value, key: value and "key": "value"
    (
        re.compile(rf"""(?i)(?<![A-Za-z_])((?:{_KEY_NAMES})["']?\s*[=:]\s*["']?)[^\s"'&,;}}]+"""),
        rf"\g<1>{REDACTED}",
    ),
    (re.compile(r"ya29\.[A-Za-z0-9._-]+"), REDACTED),
    (re.compile(r"1//[A-Za-z0-9_-]+"), REDACTED),
    (re.compile(r"[A-Za-z0-9_-]{32,}"), REDACTED),
)

_STANDARD_ATTRS = frozenset(vars(logging.makeLogRecord({}))) | {"message", "asctime", "taskName"}


def redact_text(text: str) -> str:
    for pattern, replacement in _PATTERNS:
        text = pattern.sub(replacement, text)
    return text


def redact_value(key: str, value: Any) -> Any:
    name = key.lower()
    if name in _SECRET_KEYS or isinstance(value, SecretStr | SecretBytes | bytes):
        return REDACTED
    if value is None or isinstance(value, bool | int | float):
        return value
    if isinstance(value, dict):
        return {redact_text(str(k)): redact_value(str(k), v) for k, v in value.items()}
    if isinstance(value, list | tuple | set):
        return [redact_value(key, item) for item in value]
    text = str(value)
    if name in _ID_FIELDS and _ID_VALUE.fullmatch(text):
        return text
    return redact_text(text)


class RedactionFilter(logging.Filter):
    """Attach to handlers, so that records from every logger pass through it."""

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            message = record.getMessage()
        except (TypeError, ValueError, KeyError):
            message = "<unformattable log message>"
        record.msg = redact_text(message)
        record.args = ()
        for key in set(vars(record)) - _STANDARD_ATTRS:
            setattr(record, key, redact_value(key, getattr(record, key)))
        return True


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "ts": format_ts(datetime.fromtimestamp(record.created, UTC)),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        payload.update({k: v for k, v in vars(record).items() if k not in _STANDARD_ATTRS})
        if record.exc_info and record.exc_info[0] is not None:
            # Exception messages can carry provider payloads: log the type and frames only.
            payload["exc_type"] = record.exc_info[0].__name__
            payload["exc_frames"] = [
                f"{f.filename}:{f.lineno}:{f.name}"
                for f in traceback.extract_tb(record.exc_info[2])
            ]
        return json.dumps(payload, default=str)


def configure_logging(level: str = "INFO") -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.addFilter(RedactionFilter())
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger()
    root.handlers = [handler]
    root.setLevel(level.upper())
    # These log full request URLs at INFO and DEBUG, which can carry credentials.
    for name in ("httpx", "httpcore"):
        logging.getLogger(name).setLevel(logging.WARNING)
