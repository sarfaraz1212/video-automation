"""Is n8n reachable? Probes its /healthz endpoint. Set N8N_URL for the API to point at another machine."""
from __future__ import annotations

import os
import urllib.error
import urllib.request
from datetime import datetime, timezone

DEFAULT_URL = "http://127.0.0.1:5678"


def n8n_url() -> str:
    return (os.environ.get("N8N_URL") or DEFAULT_URL).rstrip("/")


def check(timeout: float = 3.0) -> dict:
    url = n8n_url()
    result = {"url": url, "connected": False, "detail": "", "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    try:
        with urllib.request.urlopen(f"{url}/healthz", timeout=timeout) as resp:
            result["connected"] = resp.status == 200
            result["detail"] = "n8n answered" if resp.status == 200 else f"n8n answered HTTP {resp.status}"
    except urllib.error.HTTPError as e:
        result["detail"] = f"n8n answered HTTP {e.code}"
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        reason = getattr(e, "reason", e)
        result["detail"] = f"no answer ({reason})"
    return result
