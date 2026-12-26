"""Which local models the pipeline needs, and which are on this machine: the Ollama models (asked of the Ollama server) and the
Hugging Face weights (looked for in the HF cache). Claude is not here: it is a service, nothing to download.

Settings, as the pipeline reads them: OLLAMA_URL, OLLAMA_MODEL (n8n/scripts/find_sources.py), VP_VISION_OLLAMA
(scripts/vision_review.py), WHISPER_MODEL (n8n/scripts/research_agent.py), env.json omnivoice_model (scripts/local_take.py),
HF_HOME (the environment, else env.json env.HF_HOME, else ~/.cache/huggingface).
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "qwen3.5-9b:q4_k_m"       # the research step's default (find_sources.py)
WHISPER_MODEL = "large-v3"
OMNIVOICE_MODEL = "k2-fsa/OmniVoice"


def _env_json() -> dict:
    try:
        return envcfg.load(ROOT / "env.json")
    except (OSError, ValueError):
        return {}


def _tag(name: str) -> str:
    return name if ":" in name else f"{name}:latest"


def _ollama(path: str, url: str, body: dict | None = None, timeout: float = 3.0) -> dict:
    req = urllib.request.Request(f"{url}{path}", json.dumps(body).encode() if body is not None else None, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def vision_model(env: dict) -> str | None:
    """The local vision model the review asks, or None when the review asks Claude (same rule as vision_review.local_model)."""
    v = (env.get("VP_VISION_OLLAMA") or "").strip()
    if v.lower() in ("", "0", "no", "false"):
        return None
    return env.get("OLLAMA_MODEL") or OLLAMA_MODEL if v.lower() in ("1", "yes", "true") else v


def hf_home(env: dict, conf: dict) -> Path:
    return Path(env.get("HF_HOME") or conf.get("env", {}).get("HF_HOME") or Path.home() / ".cache" / "huggingface")


def _hf_row(rid: str, name: str, used_for: str, repo: str, hub: Path) -> dict:
    snaps = hub / f"models--{repo.replace('/', '--')}" / "snapshots"
    have = snaps.is_dir() and any(p.is_dir() and any(p.iterdir()) for p in snaps.iterdir())
    return {"id": rid, "name": name, "used_for": used_for, "source": "huggingface", "model": repo,
            "status": "available" if have else "missing", "detail": str(snaps.parent), "get": f'hf download {repo} --cache-dir "{hub.as_posix()}"'}


def check(env: dict | None = None, conf: dict | None = None) -> dict:
    env = dict(os.environ) if env is None else env
    conf = _env_json() if conf is None else conf
    url = (env.get("OLLAMA_URL") or OLLAMA_URL).rstrip("/")
    research = env.get("OLLAMA_MODEL") or OLLAMA_MODEL
    vision = None if str(conf.get("vision_model", "")).startswith("claude-") else vision_model(env)   # a Claude review needs no local row
    ollama = {"url": url, "connected": False, "detail": ""}
    have: set[str] = set()
    try:
        have = {_tag(m["name"]) for m in _ollama("/api/tags", url).get("models", [])}
        ollama.update(connected=True, detail=f"{len(have)} model(s) on the server")
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as e:
        ollama["detail"] = f"no answer ({getattr(e, 'reason', e)})"

    def ollama_row(rid: str, name: str, used_for: str, model: str) -> dict:
        row = {"id": rid, "name": name, "used_for": used_for, "source": "ollama", "model": model, "get": f"ollama pull {model}"}
        if not ollama["connected"]:
            return {**row, "status": "unknown", "detail": f"Ollama at {url} did not answer"}
        if _tag(model) not in have:
            return {**row, "status": "missing", "detail": f"not on the Ollama server at {url}"}
        try:
            caps = _ollama("/api/show", url, {"model": model}).get("capabilities") or []
        except (urllib.error.URLError, TimeoutError, OSError, ValueError):
            caps = []
        return {**row, "status": "available", "detail": "", "sees_images": "vision" in caps}

    rows = [ollama_row("research", "Research model", "Research: finding and reading sources", research)]
    if vision and _tag(vision) != _tag(research):
        rows.append(ollama_row("vision", "Vision model (local)", "Vision review of the stills", vision))
    whisper = env.get("WHISPER_MODEL") or WHISPER_MODEL
    hub = hf_home(env, conf) / "hub"
    repo = whisper if "/" in whisper else f"Systran/faster-whisper-{whisper}"
    rows.append(_hf_row("whisper", "Whisper", "Research: transcribing videos with no captions", repo, hub))
    rows.append(_hf_row("omnivoice", "OmniVoice", "Local voice take (drafts only, CC-BY-NC)", conf.get("omnivoice_model") or OMNIVOICE_MODEL, hub))
    return {"ollama": ollama, "vision": {"local": bool(vision), "model": vision}, "models": rows,
            "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
