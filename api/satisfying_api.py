"""Oddly Satisfying Videos on the API side, like spaces.py: the pipeline (satisfying/video.py) is a detached process; its stage rows and its run folder are
what the panel reads. Named satisfying_api.py so that it does not hide the `satisfying` package."""
from __future__ import annotations

import base64
import binascii
import subprocess
import sys
from pathlib import Path

from fastapi import HTTPException

import bridge

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT))
import envcfg  # noqa: E402
from book import stages  # noqa: E402
from satisfying import video  # noqa: E402

MAX_PICTURE = 12 * 1024 * 1024


def _folder(run_id: str) -> Path:
    return bridge.pipeline_dir() / "runs" / run_id


def launch(run_id: str) -> None:
    """Starts the pipeline detached from the API, so a restart of the API does not stop it. It makes this film and then every waiting one.
    --launched: the beat claim() wrote is ours."""
    flags = 0x00000200 | 0x08000000 if sys.platform == "win32" else 0
    with (_folder(run_id) / "pipeline.log").open("ab") as log:
        subprocess.Popen([envcfg.load()["python"], "-X", "utf8", "-B", "-m", "satisfying.video", "run", run_id, "--launched"],
                         cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, creationflags=flags, start_new_session=sys.platform != "win32")


def _heal(db, run_id: str) -> None:
    """A run still marked running whose process has stopped beating died: its running stage is failed as interrupted, with its Retry."""
    run = db.query("SELECT status FROM runs WHERE id = ?", [run_id])
    if run and run[0]["status"] == "running" and not stages.alive(_folder(run_id)):
        stages.recover(video.db_path(), run_id)
        rows = stages.status(video.db_path(), run_id, video.NAMES)
        stopped = next((r["stage"] for r in rows if r["status"] != "done"), "interrupted")
        if not any(r["status"] == "failed" for r in rows):      # it died before or between stages: the next one carries the error and the Retry
            db.query("UPDATE chapter_video_stages SET status = 'failed', error = 'interrupted: the pipeline process stopped before this stage' WHERE run_id = ? AND stage = ?",
                     [run_id, stopped])
        db.query("UPDATE runs SET status = 'failed', stage = ? WHERE id = ?", [stopped, run_id])


def wake(db) -> None:
    """Starts the next waiting film when none is being made. The pipeline process goes through the line by itself; this starts it, and starts it again
    when that process has died (a cancelled render, a PC that was switched off)."""
    if not db.query("SELECT 1 AS x FROM runs WHERE workspace = 'satisfying' AND status = 'waiting' LIMIT 1"):
        return
    for r in db.query("SELECT id FROM runs WHERE workspace = 'satisfying' AND status = 'running'"):
        _heal(db, r["id"])
    if run_id := video.claim(video.db_path()):
        launch(run_id)


def _run(db, run_id: str) -> dict:
    if not db.query("SELECT 1 AS x FROM runs WHERE id = ? AND workspace = 'satisfying'", [run_id]):
        raise HTTPException(status_code=404, detail=f"no satisfying video {run_id}")
    _heal(db, run_id)
    return db.query("SELECT id, title, status, stage, length_s, created FROM runs WHERE id = ?", [run_id])[0]


def _picture(data: str | None) -> tuple[bytes | None, str]:
    """The bytes and the file ending of a base64 picture."""
    if not data:
        return None, ".jpg"
    if len(data) > MAX_PICTURE * 4 // 3 + 4:
        raise HTTPException(status_code=422, detail="The picture is too large. The most is 12 MB.")
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=422, detail="The picture did not arrive correctly. Choose it again.") from None
    for start, suffix in ((b"\xff\xd8\xff", ".jpg"), (b"\x89PNG", ".png")):
        if raw.startswith(start):
            return raw, suffix
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return raw, ".webp"
    raise HTTPException(status_code=422, detail="Use a JPG, PNG or WebP picture.")


def create(db, picture: str | None, **options) -> dict:
    """The film gets in line: it starts now, or when the ones before it are done."""
    data, suffix = _picture(picture)
    try:
        run_id = video.new(video.db_path(), picture=data, suffix=suffix, **options)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    wake(db)
    return {"run_id": run_id}


def _state(run: dict, rows: list[dict]) -> str:
    if run["status"] == "waiting":
        return "waiting"
    states = {r["status"] for r in rows}
    if "failed" in states:
        return "failed"
    if run["status"] == "running":
        return "running"
    return "stale" if "stale" in states else "done" if states == {"done"} else "idle"


def detail(db, run_id: str) -> dict:
    run, folder = _run(db, run_id), _folder(run_id)
    rows = stages.status(video.db_path(), run_id, video.NAMES)
    return {"run": run, "state": _state(run, rows), "stages": rows, "request": video.read(folder / "request.json"),
            "plan": video.film_plan(folder) if (folder / "plan.json").is_file() else None,
            "warnings": video.read(folder / "warnings.json", []), "post": video.read(folder / "post.json"),
            "credits": video.read(ROOT / "satisfying" / "assets" / "credits.json", []),
            "render_url": f"/api/videos/{run_id}/renders/final.mp4" if (folder / "video" / "renders" / "final.mp4").is_file() else None}


def _idle(db, run_id: str) -> None:
    if (status := _run(db, run_id)["status"]) in ("running", "waiting"):
        raise HTTPException(status_code=409, detail="This video is being made already." if status == "running" else "This video is waiting its turn.")


def retry_stage(db, run_id: str, stage: str) -> dict:
    """The stage and everything after it are made again."""
    _idle(db, run_id)
    if stage not in video.NAMES:
        raise HTTPException(status_code=404, detail=f"no stage {stage}")
    video.again(video.db_path(), run_id, stage)
    wake(db)
    return {"ok": True}


def edit(db, run_id: str, **changes) -> dict:
    _idle(db, run_id)
    if not (_folder(run_id) / "plan.json").is_file():
        raise HTTPException(status_code=409, detail="This video has no plan yet, so there is nothing to change.")
    try:
        video.edit(video.db_path(), run_id, **changes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    wake(db)
    return {"ok": True}
