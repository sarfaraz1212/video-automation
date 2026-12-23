"""Space Videos on the API side, like the Chapter video half of books.py: the pipeline (space/video.py) is a detached process; its stage rows and its
run folder are what the panel reads. Named spaces.py so that it does not hide the `space` package."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from fastapi import HTTPException

import bridge

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT))
import envcfg  # noqa: E402
import render_queue  # noqa: E402
from book import stages  # noqa: E402
from space import video  # noqa: E402


def _runs() -> Path:
    return bridge.pipeline_dir() / "runs"


def _dbfile() -> str:
    """The admin SQLite file, the one the pipeline processes write their stage rows to."""
    return render_queue.db_path()


def launch(run_id: str, confirm: bool = False) -> None:
    """Starts the pipeline detached from the API, so a restart of the API does not stop it. --launched: the beat written by _start is ours."""
    flags = 0x00000200 | 0x08000000 if sys.platform == "win32" else 0
    with (_runs() / run_id / "pipeline.log").open("ab") as log:
        subprocess.Popen([envcfg.load()["python"], "-X", "utf8", "-B", "-m", "space.video", "run", run_id, "--launched", *(["--confirm"] if confirm else [])],
                         cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, creationflags=flags)


def _heal(db, run_id: str) -> None:
    """A run still marked running whose process has stopped beating died: its running stage is failed as interrupted (with its Retry) and the run is failed."""
    run = db.query("SELECT status FROM runs WHERE id = ?", [run_id])
    if run and run[0]["status"] == "running" and not stages.alive(_runs() / run_id):
        stages.recover(_dbfile(), run_id)
        failed = next((r["stage"] for r in stages.status(_dbfile(), run_id, video.NAMES) if r["status"] == "failed"), "interrupted")
        db.query("UPDATE runs SET status = 'failed', stage = ? WHERE id = ?", [failed, run_id])


def _one_at_a_time(db) -> None:
    for r in db.query("SELECT id FROM runs WHERE workspace = 'space' AND status = 'running'"):
        _heal(db, r["id"])
    if db.query("SELECT 1 AS x FROM runs WHERE workspace = 'space' AND status = 'running'"):
        raise HTTPException(status_code=409, detail="A Space video is being made. They are made one at a time.")


def _start(db, run_id: str, confirm: bool = False) -> None:
    db.query("UPDATE runs SET status = 'running' WHERE id = ?", [run_id])
    stages.beat(_runs() / run_id, True)      # alive from the moment it is launched: the process takes a second to write its own beat
    launch(run_id, confirm)


def _run(db, run_id: str) -> dict:
    if not db.query("SELECT 1 AS x FROM runs WHERE id = ? AND workspace = 'space'", [run_id]):
        raise HTTPException(status_code=404, detail=f"no Space video {run_id}")
    _heal(db, run_id)
    return db.query("SELECT id, title, status, stage, length_s, created FROM runs WHERE id = ?", [run_id])[0]


def create(db, idea: str, voice: bool, language: str, seconds: int) -> dict:
    _one_at_a_time(db)
    try:
        run_id = video.create(_dbfile(), idea, voice, language, seconds, runs=_runs())
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    _start(db, run_id)
    return {"run_id": run_id}


def _read(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def _state(run: dict, rows: list[dict]) -> str:
    states = {r["status"] for r in rows}
    if "failed" in states:
        return "failed"
    if run["status"] == "running":      # before "waiting": the gate's row still says so while an answered run works
        return "running"
    return next((s for s in ("waiting", "stale") if s in states), "done" if states == {"done"} else "idle")


def detail(db, run_id: str) -> dict:
    run = _run(db, run_id)
    folder = _runs() / run_id
    rows = stages.status(_dbfile(), run_id, video.NAMES)
    warnings = {**((_read(folder / "assets.json") or {}).get("warnings") or {}),
                **{p.stem: w for p in sorted((folder / "scenes").glob("*.json")) if (w := (_read(p) or {}).get("warnings"))}}
    request = _read(folder / "request.json") or {}
    credits = folder / "credits.txt"
    return {"run": run, "state": _state(run, rows), "stages": rows, "request": request, "plan": _read(folder / "plan.json"), "facts": _read(folder / "facts.json"),
            "warnings": warnings, "credits": credits.read_text(encoding="utf-8") if credits.is_file() else None,
            "render_url": f"/api/videos/{run_id}/renders/final.mp4" if (folder / "video" / "renders" / "final.mp4").is_file() else None,
            "voice_mark": video.MARK if request.get("voice") else None}


def _idle(db, run_id: str) -> dict:
    """The run, when it is not working and no other Space video is."""
    run = _run(db, run_id)
    if run["status"] == "running":
        raise HTTPException(status_code=409, detail="This video's pipeline is running.")
    _one_at_a_time(db)
    return run


def feedback(db, run_id: str, answers: dict[str, str], note: str) -> dict:
    _idle(db, run_id)
    if _state({"status": "ok"}, stages.status(_dbfile(), run_id, video.NAMES)) == "done":
        raise HTTPException(status_code=409, detail="This film is finished. Change it in its editor, or make a new video.")
    try:
        video.feedback(_dbfile(), run_id, answers, note, runs=_runs())
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    _start(db, run_id, confirm=True)
    return {"ok": True}


def approve(db, run_id: str) -> dict:
    _idle(db, run_id)
    try:
        video.approve(run_id, runs=_runs())
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e)) from None
    _start(db, run_id)
    return {"ok": True}


def retry_stage(db, run_id: str, stage: str) -> dict:
    _idle(db, run_id)
    if stage not in video.NAMES:
        raise HTTPException(status_code=404, detail=f"no stage {stage}")
    video.retry(_dbfile(), run_id, stage, runs=_runs())
    _start(db, run_id)
    return {"ok": True}


def confirm(db, run_id: str) -> dict:
    _idle(db, run_id)
    _start(db, run_id, confirm=True)
    return {"ok": True}
