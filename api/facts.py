"""Facts where the user's video and a written source disagree: the panel shows both sides, the user ticks one.

The picks go into research/dossier.json and DOSSIER.md (n8n/scripts/fact_picks.py); when none is left the run carries on and
the script is written from the picked facts.
"""
from __future__ import annotations

import json
from pathlib import Path

from fastapi import HTTPException

import bridge


def _run_dir(run_id: str) -> Path:
    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id).resolve()
    if folder.parent != runs or not (folder / "research" / "dossier.json").is_file():
        raise HTTPException(status_code=404, detail="this video has no research yet")
    return folder


def listing(run_id: str) -> dict:
    """{conflicts: [{id, video, source, source_n, source_title, pick}], left: how many are not picked}"""
    folder = _run_dir(run_id)
    sources = {s["n"]: s.get("title") or s.get("url") or "" for s in json.loads((folder / "research" / "dossier.json").read_text(encoding="utf-8")).get("sources", [])}
    items = [{**c, "source_title": sources.get(c.get("source_n"), "")} for c in bridge.fact_picks.conflicts(folder)]
    return {"conflicts": items, "left": sum(c.get("pick") not in bridge.fact_picks.SIDES for c in items)}


def save(run_id: str, picks: dict) -> int:
    """Save {id: "video" | "source"}; returns how many are still not picked."""
    folder = _run_dir(run_id)
    if not isinstance(picks, dict) or any(v not in bridge.fact_picks.SIDES for v in picks.values()):
        raise HTTPException(status_code=422, detail='each pick is "video" or "source"')
    bridge.fact_picks.pick(folder, {str(k): v for k, v in picks.items()})
    return len(bridge.fact_picks.unpicked(folder))


def note(db, run_id: str, left: int) -> None:
    """Keep the waiting Script step's note in step with the picks (the panel stops syncing a run that waits for the user)."""
    text = f"Pick the facts that disagree ({left} left); the interview starts after"
    db.query("UPDATE run_steps SET note = ? WHERE run_id = ? AND key = 'interview' AND status = 'waiting' AND note != ?", [text, run_id, text])
