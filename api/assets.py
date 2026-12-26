"""The kit's drawings as the panel's Library: kit/blocks.json grouped by its cards, each with its sheet (kit/blocks/sheets/<id>.jpg) as the preview."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote

from fastapi import HTTPException
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402

SYNC = ROOT / "scripts" / "sync_assets.py"
_pending: dict[str, dict] = {}   # the last listing: the only ids and stills a request may name
_job: subprocess.Popen | None = None


def _blocks() -> dict:
    return json.loads((ROOT / "kit" / "blocks.json").read_text(encoding="utf-8"))


def listing() -> dict:
    """{groups: [{id, title, blocks: [{id, draws, where, signature, status, preview}]}]}, groups and blocks by name."""
    data = _blocks()
    groups = {gid: {"id": gid, "title": g["title"], "blocks": []} for gid, g in data["groups"].items()}
    for bid, b in data["blocks"].items():
        sheet = ROOT / b.get("sheet", "")
        groups.setdefault(b["group"], {"id": b["group"], "title": b["group"], "blocks": []})["blocks"].append({
            "id": bid, "draws": b.get("draws", ""), "where": b.get("module", ""), "signature": b.get("signature", ""), "status": b.get("status", ""),
            "preview": f"/api/assets/{quote(bid)}/preview" if b.get("sheet") and sheet.is_file() else None})
    return {"groups": sorted((g for g in groups.values() if g["blocks"]), key=lambda g: g["title"])}


def preview(block_id: str) -> FileResponse:
    """A block's sheet. Only the sheet blocks.json names for a block it lists, inside kit/blocks/sheets."""
    b = _blocks()["blocks"].get(block_id)
    folder = (ROOT / "kit" / "blocks" / "sheets").resolve()
    path = (ROOT / b["sheet"]).resolve() if b and b.get("sheet") else None
    if not path or path.parent != folder or not path.is_file():
        raise HTTPException(status_code=404, detail="no preview for this block")
    return FileResponse(path, headers={"cache-control": "private, max-age=3600"})


def _command(*args: str) -> tuple[list[str], dict]:
    cfg = envcfg.load()
    return [cfg["python"], "-I", "-X", "utf8", str(SYNC), *args], cfg


def pending() -> dict:
    """{items: [{id, name, video, category, state, reason, preview}]} for every drawing the past videos made."""
    cmd, _ = _command("list")
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=600)
    if r.returncode != 0:
        raise HTTPException(status_code=500, detail="could not list the new drawings: " + r.stderr[-400:])
    _pending.clear()
    _pending.update({e["id"]: e for e in json.loads(r.stdout)})
    return {"items": [{**{k: v for k, v in e.items() if k != "still"},
                       "preview": f"/api/assets/pending-preview?id={quote(e['id'])}" if e.get("still") else None} for e in _pending.values()]}


def pending_preview(asset_id: str) -> FileResponse:
    still = (_pending.get(asset_id) or {}).get("still")
    if not still or not Path(still).is_file():
        raise HTTPException(status_code=404, detail="no preview for this drawing")
    return FileResponse(still, headers={"cache-control": "private, max-age=600"})


def _progress() -> Path:
    return Path(envcfg.load()["env"]["TMP"]) / "asset-sync.json"


def sync_status() -> dict:
    running = _job is not None and _job.poll() is None
    try:
        state = json.loads(_progress().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        state = {"done": 0, "total": 0, "results": []}
    return {**state, "running": running}


def start_sync(ids: list[str]) -> dict:
    global _job
    if sync_status()["running"]:
        raise HTTPException(status_code=409, detail="A sync is already running.")
    bad = [i for i in ids if (_pending.get(i) or {}).get("state") not in ("new", "needs-confirm")]
    if not ids or bad:
        raise HTTPException(status_code=422, detail="Refresh the list and choose again.")
    _progress().unlink(missing_ok=True)
    cmd, cfg = _command("add", *ids)
    _job = subprocess.Popen(cmd, env=envcfg.child_env(cfg), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return {"running": True, "done": 0, "total": len(ids), "results": []}
