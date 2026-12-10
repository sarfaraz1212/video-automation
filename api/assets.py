"""The kit's drawings as the panel's Library: kit/blocks.json grouped by its cards, each with its sheet (kit/blocks/sheets/<id>.jpg) as the preview."""
from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import quote

from fastapi import HTTPException
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parents[1]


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
