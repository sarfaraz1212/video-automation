"""The real voice: the text to paste into ElevenLabs with each line's time in the current film, and the take the user brings back.

The take is saved as pipeline/runs/<run>/voice/take.mp3 and the run is carried on: the video agent cuts it into lines, times them
and renders the film on it (n8n/scripts/video_agent.py, "a take the user uploaded").
"""
from __future__ import annotations

import json
from pathlib import Path

from fastapi import HTTPException

import bridge

MAX_TAKE = 100 * 1024 * 1024


def _run_dir(run_id: str) -> Path:
    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id).resolve()
    if folder.parent != runs or not (folder / "video" / "narration" / "lines.json").is_file():
        raise HTTPException(status_code=404, detail="this video has no narration lines yet")
    return folder


def script(run_id: str) -> dict:
    """{text: what to paste (the lines a blank line apart, as video_agent.one_take), lines: [{id, start, end, text}], take: bool}.
    start and end are the line's seconds in the current film; null before the film is built."""
    folder = _run_dir(run_id)
    lines = json.loads((folder / "video" / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
    try:
        voice = {v["id"]: v for v in json.loads((folder / "video" / "project" / "timing.json").read_text(encoding="utf-8")).get("VOICE", [])}
    except (OSError, ValueError):
        voice = {}
    rows = []
    for ln in lines:
        v = voice.get(ln["id"])
        rows.append({"id": ln["id"], "text": ln["text"], "start": round(v["start"], 1) if v else None, "end": round(v["start"] + v["len"], 1) if v else None})
    return {"text": "\n\n".join(ln["text"] for ln in lines) + "\n", "lines": rows, "take": (folder / "voice" / "take.mp3").is_file()}


def save_take(run_id: str, body: bytes) -> Path:
    """Writes the take as voice/take.mp3 (an earlier take is replaced). 422 for anything that is not an MP3 of at most 100 MB."""
    return save_mp3(_run_dir(run_id) / "voice" / "take.mp3", body)


def save_mp3(out: Path, body: bytes) -> Path:
    """Writes an MP3 upload to `out` in one step (an earlier file is replaced). 422 for anything that is not an MP3 of at most 100 MB."""
    mp3 = body[:3] == b"ID3" or (len(body) > 1 and body[0] == 0xFF and body[1] & 0xE0 == 0xE0)
    if not body or not mp3:
        raise HTTPException(status_code=422, detail="the take is not an MP3 file")
    if len(body) > MAX_TAKE:
        raise HTTPException(status_code=422, detail="the take is over 100 MB")
    out.parent.mkdir(exist_ok=True)
    tmp = out.with_suffix(".part")
    tmp.write_bytes(body)
    tmp.replace(out)
    return out
