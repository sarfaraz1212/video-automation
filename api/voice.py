"""The real voice: the text to paste into ElevenLabs with each line's time in the current film, and the take the user brings back.

The take is saved as pipeline/runs/<run>/voice/take.mp3 and the run is carried on: the video agent cuts it into lines, times them
and renders the film on it (n8n/scripts/video_agent.py, "a take the user uploaded").
"""
from __future__ import annotations

import json
from datetime import datetime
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
    take = folder / "voice" / "take.mp3"
    info = {}
    if take.is_file():
        try:
            name = json.loads((take.parent / "take.json").read_text(encoding="utf-8")).get("name")
        except (OSError, ValueError):
            name = None
        st = take.stat()
        info = {"take_name": name or "take.mp3", "take_size": st.st_size, "take_time": datetime.fromtimestamp(st.st_mtime).isoformat(timespec="seconds")}
    return {"text": "\n\n".join(ln["text"] for ln in lines) + "\n", "lines": rows, "take": take.is_file(), **info}


def save_take(run_id: str, body: bytes, name: str = "") -> Path:
    """Writes the take as voice/take.mp3 (an earlier take is replaced) and remembers the file's own name. 422 for anything that is not an MP3 of at most 100 MB."""
    out = save_mp3(_run_dir(run_id) / "voice" / "take.mp3", body)
    (out.parent / "take.json").write_text(json.dumps({"name": Path(name).name or "take.mp3"}, ensure_ascii=False), encoding="utf-8")
    return out


def save_choice(run_id: str, choice: str) -> None:
    """voice/choice.json: "local" means the pipeline makes the voice itself with VoiceStudio (video_agent reads it); an uploaded take needs no choice."""
    if choice != "local":
        raise HTTPException(status_code=422, detail="the choice is: local")
    out = _run_dir(run_id) / "voice"
    out.mkdir(exist_ok=True)
    if (out / "take.json").is_file() and (out / "take.mp3").is_file():      # an uploaded (ElevenLabs) take is put aside: the local voice is made instead
        (out / "take.mp3").replace(out / "take-uploaded.mp3")
        (out / "take.json").unlink()
    (out / "choice.json").write_text(json.dumps({"choice": choice}), encoding="utf-8")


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
