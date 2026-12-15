"""The staged, resumable Chapter video pipeline engine. Each stage is a function `fn(ctx) -> artifact path`; its status row (chapter_video_stages in the admin
SQLite file) and artifact survive a restart. A run starts at the first stage that is not done; a failed stage stays failed until retry(); a retry marks the
stages after it that were done as stale and keeps their artifacts, and the run stops at the first stale stage until the user confirms.
A stage that raises Gate pauses the run (the script's approval). The process writes pipeline.json (pid, heartbeat) so the API can tell a dead run from a live one.
"""
import json
import os
import sqlite3
import sys
import threading
import time
from contextlib import contextmanager
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import render_queue  # noqa: E402

STAGES = ["load", "analysis", "script", "script-check", "approval", "voice", "scene-plan", "assets", "timeline", "timeline-check", "render", "output-check", "finalize"]
BEAT = 5


class Gate(Exception):
    """Raised by a stage that needs the user: the run pauses at it (status waiting) and resumes there."""


@contextmanager
def _con(db):
    con = sqlite3.connect(db or render_queue.db_path(), timeout=30)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA synchronous = NORMAL")      # a status row lost to a power cut is shown as interrupted and retried; many fsyncs a second are not worth it
    try:
        with con:       # one transaction: committed on success, rolled back on an error
            yield con
    finally:
        con.close()


def _now():
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def init(db, run_id, names=STAGES):
    with _con(db) as con:
        for n in names:
            con.execute("INSERT OR IGNORE INTO chapter_video_stages (run_id, stage) VALUES (?, ?)", [run_id, n])


def status(db, run_id, names=STAGES):
    init(db, run_id, names)
    with _con(db) as con:
        rows = {r["stage"]: dict(r) for r in con.execute("SELECT * FROM chapter_video_stages WHERE run_id = ?", [run_id])}
    return [rows[n] for n in names]


def _set(db, run_id, stage, **cols):
    with _con(db) as con:
        con.execute(f"UPDATE chapter_video_stages SET {', '.join(f'{k} = ?' for k in cols)} WHERE run_id = ? AND stage = ?", [*cols.values(), run_id, stage])


def _mirror(db, run_id, state, stage):
    """The run row the panel lists: running; ok while waiting at a gate or for a confirmation; failed at a stage; ok when done."""
    status_, label = {"running": ("running", stage), "waiting": ("ok", "waiting at gate"), "stale": ("ok", "stale: confirm to continue"), "failed": ("failed", stage), "done": ("ok", "done")}[state]
    with _con(db) as con:
        con.execute("UPDATE runs SET status = ?, stage = ? WHERE id = ?", [status_, label, run_id])


def recover(db, run_id):
    """A stage still 'running' belongs to a process that died: it is failed as interrupted (and keeps its Retry)."""
    with _con(db) as con:
        con.execute("UPDATE chapter_video_stages SET status = 'failed', error = 'interrupted: the pipeline process stopped while this stage was running' WHERE run_id = ? AND status = 'running'", [run_id])


def retry(db, run_id, stage, names=STAGES):
    """Puts one stage back to pending (its error cleared, retries + 1) and marks the later stages that were done as stale; nothing is deleted."""
    rows = {r["stage"]: r for r in status(db, run_id, names)}
    if stage not in rows:
        raise KeyError(stage)
    _set(db, run_id, stage, status="pending", error=None, retries=rows[stage]["retries"] + 1)
    for n in names[names.index(stage) + 1:]:
        if rows[n]["status"] == "done":
            _set(db, run_id, n, status="stale")


# ---------------------------------------------------------------- liveness
def beat(folder, running=True):
    p = Path(folder) / "pipeline.json"
    tmp = p.with_suffix(".tmp")
    tmp.write_bytes(json.dumps({"pid": os.getpid(), "beat": time.time(), "running": running}).encode())
    os.replace(tmp, p)


def alive(folder, stale=90):
    try:
        b = json.loads((Path(folder) / "pipeline.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return bool(b.get("running")) and time.time() - b.get("beat", 0) < stale


# ---------------------------------------------------------------- the run
class Ctx:
    def __init__(self, db, run_id, folder, log):
        self.db, self.run_id, self.folder, self.log = db, run_id, Path(folder), log


def run(db, run_id, folder, fns, names=STAGES, confirm=False, log=print, ctx=None):
    """Runs the stages from the first one that is not done. Returns {state: done|waiting|failed|stale, stage}."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    recover(db, run_id)
    ctx = ctx or Ctx(db, run_id, folder, log)
    stop = threading.Event()

    def pulse():
        while not stop.wait(BEAT):
            beat(folder, True)
    beat(folder, True)
    threading.Thread(target=pulse, daemon=True).start()
    try:
        for row in status(db, run_id, names):
            name = row["stage"]
            if row["status"] == "done":
                continue
            if row["status"] == "failed":
                _mirror(db, run_id, "failed", name)
                return {"state": "failed", "stage": name}
            if row["status"] == "stale" and not confirm:
                _mirror(db, run_id, "stale", name)
                return {"state": "stale", "stage": name}
            _set(db, run_id, name, status="running", started=_now(), finished=None, error=None)
            _mirror(db, run_id, "running", name)
            t0 = time.monotonic()
            try:
                artifact = fns[name](ctx)
            except Gate as g:
                _set(db, run_id, name, status="waiting", error=str(g), seconds=round(time.monotonic() - t0, 2))
                _mirror(db, run_id, "waiting", name)
                return {"state": "waiting", "stage": name}
            except Exception as e:  # noqa: BLE001  every failure is kept on the stage with its Retry
                _set(db, run_id, name, status="failed", error=f"{type(e).__name__}: {e}"[:1500], finished=_now(), seconds=round(time.monotonic() - t0, 2))
                _mirror(db, run_id, "failed", name)
                log(f"[{name}] failed: {e}")
                return {"state": "failed", "stage": name}
            _set(db, run_id, name, status="done", artifact=artifact, finished=_now(), seconds=round(time.monotonic() - t0, 2), error=None)
        _mirror(db, run_id, "done", names[-1])
        return {"state": "done", "stage": None}
    finally:
        stop.set()
        beat(folder, False)
