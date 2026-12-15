"""The Render queue: one film renders at a time across every Workspace and every process, and it survives restarts.

Renders run inside the pipeline's own processes, so this is a cross-process ticket lock, not an API worker. Every Render job is a row of
render_jobs in the local admin SQLite file (VP_ADMIN_SQLITE, default pipeline/tmp/admin-local.db: the file the API uses). A render takes a ticket
(enqueue), waits until its ticket is the oldest queued one and no job is running (claimed in one immediate transaction), then holds the lock for
the whole film-making call while a thread heartbeats. Whoever finds a running job whose heartbeat is stale or whose process is gone marks it
failed ("interrupted") first, so a crash never leaves the lock held; interrupted jobs are never started again by themselves.

    with render_queue.lock(str(film_dir), "sikh") as job:
        ...render...
        job["error"] = "why it failed"      # leave it out when the render worked
"""
import ctypes
import os
import sqlite3
import subprocess
import threading
import time
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STALE = 90          # seconds without a heartbeat: the process is taken for dead
BEAT = 5            # seconds between a running job's heartbeats
POLL = 1.0          # seconds between a waiting ticket's looks at the queue
QUEUED = "Queued — waiting for the current render to finish"
ACTIVE = ("queued", "running")
DDL = """
CREATE TABLE IF NOT EXISTS render_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  film TEXT NOT NULL,
  workspace TEXT NOT NULL DEFAULT 'sikh',
  status TEXT NOT NULL DEFAULT 'queued',   -- queued, running, succeeded, failed, cancelled
  owner_pid INTEGER,
  enqueued REAL NOT NULL,
  started REAL,
  finished REAL,
  heartbeat REAL NOT NULL,
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_render_jobs_status ON render_jobs(status, id);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_job_per_film ON render_jobs(film) WHERE status IN ('queued', 'running');
"""
_ready = set()


class Cancelled(Exception):
    """The job was cancelled while it waited."""


class Interrupted(Exception):
    """The job was marked failed while it waited (its heartbeat went stale)."""


class AlreadyQueued(Exception):
    """The film already has a queued or running job: a repeated request does not make a second render."""

    def __init__(self, job):
        super().__init__(f"this film already has render job {job['id']} ({job['status']})")
        self.job = job


def db_path():
    return os.environ.get("VP_ADMIN_SQLITE") or str(ROOT / "pipeline" / "tmp" / "admin-local.db")


@contextmanager
def _tx(db=None):
    """One immediate (write-locked) transaction on the queue's file: what makes a claim atomic across processes."""
    path = str(db or db_path())
    if path not in _ready:
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        boot = sqlite3.connect(path, timeout=30)
        boot.executescript(DDL)
        boot.close()
        _ready.add(path)
    con = sqlite3.connect(path, timeout=30, isolation_level=None)
    con.row_factory = sqlite3.Row
    try:
        con.execute("BEGIN IMMEDIATE")
        yield con
        con.execute("COMMIT")
    except BaseException:
        if con.in_transaction:
            con.execute("ROLLBACK")
        raise
    finally:
        con.close()


def _alive(pid):
    if os.name != "nt":
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False
    k = ctypes.windll.kernel32            # os.kill(pid, 0) would end the process on Windows
    k.OpenProcess.restype = ctypes.c_void_p
    h = k.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
    if not h:
        return False
    code = ctypes.c_ulong()
    ok = k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(code))
    k.CloseHandle(ctypes.c_void_p(h))
    return bool(ok) and code.value == 259  # STILL_ACTIVE


def _reap(con, stale=STALE):
    """Marks every active job whose process is gone or whose heartbeat is stale as failed. Queued jobs keep their place."""
    now = time.time()
    for r in con.execute("SELECT id, status, owner_pid, heartbeat FROM render_jobs WHERE status IN ('queued', 'running')").fetchall():
        if (r["owner_pid"] and not _alive(r["owner_pid"])) or now - r["heartbeat"] > stale:
            why = "interrupted: the render stopped without finishing" if r["status"] == "running" else "interrupted: its process ended while it waited in the queue"
            con.execute("UPDATE render_jobs SET status = 'failed', finished = ?, error = ? WHERE id = ?", [now, why, r["id"]])


def enqueue(film, workspace="sikh", db=None):
    """Takes a ticket for `film`: (job, True), or (the film's queued or running job, False) when it already has one."""
    with _tx(db) as con:
        _reap(con)
        row = con.execute("SELECT * FROM render_jobs WHERE film = ? AND status IN ('queued', 'running')", [film]).fetchone()
        if row:
            return dict(row), False
        now = time.time()
        cur = con.execute("INSERT INTO render_jobs (film, workspace, owner_pid, enqueued, heartbeat) VALUES (?,?,?,?,?)", [film, workspace, os.getpid(), now, now])
        return dict(con.execute("SELECT * FROM render_jobs WHERE id = ?", [cur.lastrowid]).fetchone()), True


def wait(job_id, db=None, poll=None, stale=STALE):
    """Blocks until the ticket is the oldest queued one and nothing runs, then marks it running (owned by this process)."""
    while True:
        with _tx(db) as con:
            _reap(con, stale)
            job = con.execute("SELECT * FROM render_jobs WHERE id = ?", [job_id]).fetchone()
            if job["status"] == "cancelled":
                raise Cancelled(f"render job {job_id} was cancelled")
            if job["status"] != "queued":
                raise Interrupted(job["error"] or f"render job {job_id} is {job['status']}")
            running = con.execute("SELECT 1 FROM render_jobs WHERE status = 'running'").fetchone()
            first = con.execute("SELECT MIN(id) FROM render_jobs WHERE status = 'queued'").fetchone()[0]
            now = time.time()
            if not running and first == job_id:
                con.execute("UPDATE render_jobs SET status = 'running', started = ?, heartbeat = ?, owner_pid = ? WHERE id = ?", [now, now, os.getpid(), job_id])
                return
            con.execute("UPDATE render_jobs SET heartbeat = ? WHERE id = ?", [now, job_id])   # still waiting, still alive
        time.sleep(POLL if poll is None else poll)


def finish(job_id, db=None, error=None):
    with _tx(db) as con:
        con.execute("UPDATE render_jobs SET status = ?, finished = ?, error = ? WHERE id = ? AND status = 'running'",
                    ["failed" if error else "succeeded", time.time(), error, job_id])


def _beat(db, job_id, stop):
    while not stop.wait(BEAT):
        try:
            with _tx(db) as con:
                if not con.execute("UPDATE render_jobs SET heartbeat = ? WHERE id = ? AND status = 'running'", [time.time(), job_id]).rowcount:
                    return                       # cancelled or marked interrupted: nothing to keep alive
        except sqlite3.Error:
            pass                                 # a busy file: the next beat tries again


@contextmanager
def lock(film, workspace="sikh", db=None, log=print):
    """Takes a ticket, waits for the turn, holds the lock for the body. Raises AlreadyQueued, Cancelled or Interrupted before the body runs;
    a body that raises, or sets job["error"], ends the job as failed."""
    job, created = enqueue(film, workspace, db)
    if not created:
        raise AlreadyQueued(job)
    log(f"[queue] render job {job['id']}: {QUEUED}" if _position(job["id"], db) else f"[queue] render job {job['id']} starts")
    wait(job["id"], db)
    stop = threading.Event()
    threading.Thread(target=_beat, args=(db, job["id"], stop), daemon=True).start()
    try:
        yield job
    except BaseException as e:
        job["error"] = job.get("error") or f"{type(e).__name__}: {e}"
        raise
    finally:
        stop.set()
        finish(job["id"], db, job.get("error"))


def _position(job_id, db=None):
    """0 when nothing is ahead of the job, else how many queued or running jobs are."""
    with _tx(db) as con:
        return con.execute("SELECT COUNT(*) FROM render_jobs WHERE status IN ('queued', 'running') AND id < ?", [job_id]).fetchone()[0]


def snapshot(db=None, recent=10):
    """What the panel shows: {running: job|None, queued: [job + position + message], recent: [finished jobs, newest first]}."""
    with _tx(db) as con:
        _reap(con)
        rows = [dict(r) for r in con.execute("SELECT * FROM render_jobs ORDER BY id").fetchall()]
    queued = [{**r, "position": i + 1, "message": QUEUED} for i, r in enumerate(r for r in rows if r["status"] == "queued")]
    done = [r for r in rows if r["status"] not in ACTIVE][::-1][:recent]
    return {"running": next((r for r in rows if r["status"] == "running"), None), "queued": queued, "recent": done}


def cancel(job_id, db=None):
    """Cancels a queued job (its waiter exits) or the running one (its process tree is stopped, the lock is free). Returns the job, or None if unknown."""
    with _tx(db) as con:
        _reap(con)
        job = con.execute("SELECT * FROM render_jobs WHERE id = ?", [job_id]).fetchone()
        if job and job["status"] in ACTIVE:
            con.execute("UPDATE render_jobs SET status = 'cancelled', finished = ?, error = 'cancelled' WHERE id = ?", [time.time(), job_id])
        job = con.execute("SELECT * FROM render_jobs WHERE id = ?", [job_id]).fetchone()
    was_running = bool(job) and job["status"] == "cancelled" and job["started"] is not None
    if was_running and job["owner_pid"] and job["owner_pid"] != os.getpid():
        # shortcut: Windows only, like the rest of the project (bridge.kill does the same); a POSIX port needs killpg
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(job["owner_pid"])], capture_output=True)
    return dict(job) if job else None
