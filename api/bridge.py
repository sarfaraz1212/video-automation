"""Fires the real pipeline from the admin panel, and copies what it has done back into D1.

start:  POST the brief to the n8n workflow "Video pipeline (admin)" (webhook /webhook/make-video). n8n saves the brief in the run
        folder (pipeline/runs/<run id>, the same id the panel gave it), then runs the research agent and the script agent.
sync:   reads that run folder and the pipeline's own runs.db and writes the stage, steps, sources, facts, dossier and script
        into D1, which is all the panel reads. The panel calls it every time it asks for the run's pipeline.

Off switch: VP_PIPELINE_BRIDGE=0 (the tests). Settings: N8N_URL (default http://127.0.0.1:5678), VP_PIPELINE_DIR.
"""
from __future__ import annotations

import json
import os
import sqlite3
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

import deps
import interview
from brief import videos_for

ROOT = Path(__file__).resolve().parents[1]


def _load(name: str, path: Path):
    """A pipeline module by its file, without putting n8n/scripts on the import path (its db.py would shadow ours)."""
    import importlib.util

    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


fact_picks = _load("fact_picks", ROOT / "n8n" / "scripts" / "fact_picks.py")
watchdog = _load("watch_pipeline", ROOT / "n8n" / "scripts" / "watch_pipeline.py")
plan_usage = _load("plan_usage", ROOT / "scripts" / "plan_usage.py")
envcfg = _load("envcfg", ROOT / "scripts" / "envcfg.py")
WEBHOOK_PATH = "/webhook/make-video"

# the platform names n8n/scripts/save_brief.py knows; the rest of the panel's list is sent as the one with the same ratio
KNOWN = ("YouTube Shorts", "Instagram Reel", "TikTok", "Instagram post", "Square", "YouTube landscape")
BY_RATIO = {"9:16": "TikTok", "16:9": "YouTube landscape", "4:5": "Instagram post", "1:1": "Square"}

# the steps the panel shows, in order: key, label, what it is
STEPS = [
    ("research", "Research", "Finds sources, Claude Opus reads them and writes the dossier"),
    ("interview", "Interview", "Opus asks about the story and the look; your answers become the video's spec"),
    ("script", "Script", "Claude writes the hooks and the narration from the dossier and your spec"),
    ("approval", "Script approval", "Approved automatically: the film carries on without waiting for you"),
    ("voice", "Voice", "The narration is read aloud by the local VoiceStudio voice, or waits for your ElevenLabs take; every later step is timed by it"),
    ("storyboard", "Shot plan", "Claude plans every shot and checks the plan against the rules"),
    ("scenes", "Scenes", "Claude draws each scene; the local vision model looks at one frame of every shot; a shot that fails is drawn again"),
    ("film", "Film", "Renders the video, checks loudness and word timing"),
]
KEYS = [k for k, _, _ in STEPS]
# the step each pipeline stage is in the middle of (None: everything is done)
STAGE_STEP = {
    "brief saved": "research", "research": "research", "research done": "interview", "interviewing": "interview",
    "spec written": "script", "script drafted": "approval",
    "script approved": "voice", "waiting for voice": "voice", "voice ready": "storyboard", "storyboard ready": "scenes", "scenes built": "film", "assets ready": "scenes",
    "film ready": None, "video drafted": None,
}


def steps_done(stage: str) -> int:
    """How many of STEPS a run at this stage has finished, for the Videos list's progress bar."""
    step = STAGE_STEP.get(stage, "research")
    return len(KEYS) if step is None else KEYS.index(step)


STALL_MIN = 40   # a running step whose folder has not changed for this long (and whose processes are idle) is called stalled; Claude calls can be quiet for 10-20 min


class NotStarted(RuntimeError):
    """n8n could not be asked to start the run."""


def enabled() -> bool:
    return os.environ.get("VP_PIPELINE_BRIDGE", "1") != "0"


def n8n_url() -> str:
    return (os.environ.get("N8N_URL") or "http://127.0.0.1:5678").rstrip("/")


def pipeline_dir() -> Path:
    return Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline")


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def payload_for(run: dict) -> dict:
    """The form fields save_brief.py reads, from a saved run. Several videos make one film for now: the longest, on the first platform."""
    vids = videos_for(run)
    master = vids[0] if vids else {"length_s": run.get("length_s"), "platforms": run.get("platforms") or []}
    names = master.get("platforms") or run.get("platforms") or []
    first = names[0] if names else (run.get("platform") or "")
    platform = first if first in KNOWN else BY_RATIO.get(run.get("ratio") or "", "YouTube Shorts")
    return {
        "run_id": run["id"],
        "about": run.get("topic") or "",
        "references": "\n".join(run.get("references") or []),
        "length": master.get("length_s") or run.get("length_s"),
        "platform": platform,
        "voice": {"elevenlabs": "ElevenLabs", "voicestudio": "VoiceStudio clone"}.get(run.get("voice"), "Scratch voice"),
        "model": run.get("model") or "sonnet",
        "effort": run.get("effort") or "",
    }


def fire(payload: dict, timeout: float = 20.0) -> None:
    problem = deps.missing()   # a run started without Docker would sit in Research for hours
    if problem:
        raise NotStarted(problem)
    req = urllib.request.Request(
        n8n_url() + WEBHOOK_PATH, data=json.dumps(payload, ensure_ascii=False).encode("utf-8"), method="POST",
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status >= 300:
                raise NotStarted(f"n8n answered HTTP {resp.status}")
    except urllib.error.HTTPError as e:
        hint = " The workflow 'Video pipeline (admin)' is not active in n8n." if e.code == 404 else ""
        raise NotStarted(f"n8n answered HTTP {e.code}.{hint}") from e
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise NotStarted(f"n8n is not answering at {n8n_url()}: {getattr(e, 'reason', e)}") from e


def _make_steps(db, run_id: str, current: str = "research") -> None:
    db.query("DELETE FROM run_steps WHERE run_id = ?", [run_id])
    now = _now()
    for n, (key, label, blurb) in enumerate(STEPS, 1):
        db.query(
            "INSERT INTO run_steps (run_id, n, key, label, blurb, status, note, items_json, started, finished) VALUES (?,?,?,?,?,?,?,?,?,?)",
            [run_id, n, key, label, blurb, "running" if key == current else "pending", "", "[]", now if key == current else None, None],
        )


def resume(db, run: dict) -> None:
    """Start a stopped or stuck run again from where it left off: n8n re-enters the same run folder and each agent skips what it already did."""
    if run["status"] == "running" and not run.get("stalled"):
        raise NotStarted("this video is already running")
    report = pipeline_dir() / "runs" / run["id"] / "video" / "storyboard-report.json"
    if _plan_stopped(run["id"]):   # Continue on a plan that stopped for review keeps that plan: the video agent goes on to the scenes
        report.write_text(json.dumps({**_json(report), "accepted": True}, ensure_ascii=False, indent=1), encoding="utf-8")
    fire({**payload_for(run), "resume": True})
    try:   # the stall clock starts again now, not at the last file the stopped run wrote
        (pipeline_dir() / "runs" / run["id"] / "resumed.at").write_text(_now(), encoding="utf-8")
    except OSError:
        pass
    db.query("UPDATE runs SET status = 'running' WHERE id = ?", [run["id"]])
    have = [r["key"] for r in db.query("SELECT key FROM run_steps WHERE run_id = ? ORDER BY n", [run["id"]])]
    if have != KEYS:   # a run started before the step list grew gets the full list; the next look sets each step from the stage
        _make_steps(db, run["id"])
    db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run["id"], _now(), run["stage"], "Resumed: carrying on from where it stopped"])


def kill(db, run: dict) -> bool:
    """Stop a run now: end its agent processes and everything they started (Claude sessions, Whisper, renders), then mark it killed.
    n8n stops its workflow when an agent exits with an error, so nothing starts the next step. True when a process was ended."""
    import subprocess

    pids = watchdog.agent_processes(run["id"])
    for pid in pids:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], capture_output=True)
    db.query("UPDATE runs SET status = 'killed' WHERE id = ?", [run["id"]])
    db.query("UPDATE run_steps SET status = 'killed', until = NULL WHERE run_id = ? AND status IN ('running', 'paused', 'waiting')", [run["id"]])
    db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run["id"], _now(), run["stage"], "Stopped by you"])
    advance(db)   # the next queued video gets its turn
    return bool(pids)


def start(db, run: dict) -> str:
    """Ask n8n to run the pipeline for this saved run, then mark it running; "started". One video runs at a time: while
    another has the turn, this one is marked queued instead ("queued") and advance() starts it later. Raises NotStarted
    when n8n cannot be reached."""
    if run["status"] in ("running", "queued") or db.query("SELECT 1 AS ok FROM run_steps WHERE run_id = ?", [run["id"]]):
        raise NotStarted("this video was already started")
    ahead = holder(db, but=run["id"])
    if ahead:
        db.query("UPDATE runs SET status = 'queued' WHERE id = ?", [run["id"]])
        db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)",
                 [run["id"], _now(), run["stage"], f"Queued: starts when {ahead} is done (one video at a time)"])
        start_watcher()   # it starts this one when the running video finishes, even with the panel closed
        return "queued"
    fire(payload_for(run))
    db.query("UPDATE runs SET status = 'running', stage = 'research' WHERE id = ?", [run["id"]])
    _make_steps(db, run["id"])
    now = _now()
    db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run["id"], now, "research", "Started from the admin panel"])
    return "started"


def restart(db, run: dict) -> str:
    """Start over: stop its agents, move the run folder to runs/_old/<id>-<time> (kept, never deleted; the pipeline needs a
    fresh folder), forget the saved progress and start it as a new video. "started" or "queued", like start()."""
    import shutil
    import subprocess

    for pid in watchdog.agent_processes(run["id"]):
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], capture_output=True)
    folder = pipeline_dir() / "runs" / run["id"]
    if folder.exists():
        old = pipeline_dir() / "runs" / "_old"
        old.mkdir(parents=True, exist_ok=True)
        shutil.move(str(folder), str(old / f"{run['id']}-{datetime.now():%Y%m%d-%H%M%S}"))
    local = pipeline_dir() / "runs.db"
    if local.is_file():   # save_brief keeps an existing row's stage, so the pipeline's record is reset here
        con = sqlite3.connect(local, timeout=30)
        try:
            with con:
                con.execute("UPDATE runs SET stage = 'brief saved', status = 'ok' WHERE id = ?", [run["id"]])
                for table in ("sources", "facts"):   # the old research would be copied back into the panel
                    try:
                        con.execute(f"DELETE FROM {table} WHERE run_id = ?", [run["id"]])
                    except sqlite3.OperationalError:   # an older runs.db without that table
                        pass
        finally:
            con.close()
    for table in ("run_steps", "run_videos", "run_research", "run_scripts", "sources", "facts"):
        db.query(f"DELETE FROM {table} WHERE run_id = ?", [run["id"]])
    db.query("UPDATE runs SET status = 'ok', stage = 'brief saved' WHERE id = ?", [run["id"]])
    db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run["id"], _now(), "brief saved", "Start over: the old work is in runs/_old"])
    return start(db, {**run, "status": "ok", "stage": "brief saved"})


def holder(db, but: str | None = None) -> str | None:
    """The video that has the pipeline's turn: running and not stalled (a stalled one is the watchdog's to resume). A video
    waiting for the person (status ok) or finished does not hold it."""
    for r in db.query("SELECT id FROM runs WHERE status = 'running' ORDER BY created"):
        if r["id"] != but and not is_stalled(db, r["id"]):
            return r["id"]
    return None


def advance(db) -> str | None:
    """Starts the oldest queued video when none has the turn; its id, or None. If n8n does not answer it stays queued
    and the next look tries again."""
    if holder(db):
        return None
    rows = db.query("SELECT id FROM runs WHERE status = 'queued' ORDER BY created LIMIT 1")
    if not rows:
        return None
    run = {**db_run(db, rows[0]["id"]), "status": "ok"}
    try:
        start(db, run)
    except NotStarted:
        return None
    return run["id"]


def start_watcher() -> None:
    """The background watcher (n8n/scripts/watch_pipeline.py --keep) resumes stalled videos and starts queued ones."""
    try:
        plan_usage.start_watcher()
    except Exception:
        pass


# ------------------------------------------------------------------ coming back

def _local_runs(run_id: str) -> dict | None:
    path = pipeline_dir() / "runs.db"
    if not path.is_file():
        return None
    con = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    try:
        row = con.execute("SELECT stage, status FROM runs WHERE id = ?", [run_id]).fetchone()
        if row is None:
            return None
        try:
            last = con.execute("SELECT message FROM events WHERE run_id = ? ORDER BY id DESC LIMIT 1", [run_id]).fetchone()
        except sqlite3.Error:   # an older runs.db without events
            last = None
        return {
            "stage": row["stage"], "status": row["status"], "message": (last["message"] if last else "") or "",
            "sources": [dict(r) for r in con.execute("SELECT * FROM sources WHERE run_id = ? ORDER BY n", [run_id])],
            "facts": [dict(r) for r in con.execute("SELECT * FROM facts WHERE run_id = ?", [run_id])],
        }
    finally:
        con.close()


def _plan_stopped(run_id: str) -> list[str]:
    """The problems a shot plan stopped on (the video agent waits for review then), or [] when it did not stop there or was accepted."""
    try:
        local = _local_runs(run_id)
        report = json.loads((pipeline_dir() / "runs" / run_id / "video" / "storyboard-report.json").read_text(encoding="utf-8"))
    except (OSError, ValueError, sqlite3.Error):
        return []
    if not local or (local["stage"], local["status"]) != ("storyboard ready", "check") or report.get("accepted") is True:
        return []
    return [str(p) for p in report.get("problems") or []]


def _copy_rows(db, table: str, run_id: str, rows: list[dict]) -> None:
    if db.query(f"SELECT count(*) AS n FROM {table} WHERE run_id = ?", [run_id])[0]["n"] == len(rows):
        return   # nothing new: the panel asks every second, and D1's free tier allows 100,000 row writes a day
    have = {r["name"] for r in db.query(f"PRAGMA table_info({table})")}
    db.query(f"DELETE FROM {table} WHERE run_id = ?", [run_id])
    for row in rows:
        cols = [c for c in row if c in have and c != "id"]
        db.query(f"INSERT INTO {table} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", [row[c] for c in cols])


def _script_from_disk(folder: Path) -> dict | None:
    f = folder / "script" / "narration.txt"
    if not f.is_file():
        return None
    paras = [p.replace("{BREAK}", "").replace('<break time="1.5s" />', "").strip() for p in f.read_text(encoding="utf-8").split("\n\n")]
    paras = [p for p in paras if p]
    if not paras:
        return None
    return {"hooks": [{"kind": "Opening", "text": paras[0]}], "pick": 0, "paragraphs": paras[1:], "beats": [], "doubts": []}


def _apply_steps(db, run_id: str, current: str | None, waiting: bool, items: dict, notes: dict, state: str = "", until: str | None = None) -> None:
    """Steps before `current` are done, `current` is running (or waiting, or `state`: paused / failed), the rest pending. Everything done when `current` is None."""
    now = _now()
    reached = KEYS.index(current) if current else len(KEYS)
    for i, key in enumerate(KEYS):
        status = "done" if i < reached else (state or ("waiting" if waiting else "running")) if i == reached else "pending"
        rows = db.query("SELECT started, finished, status, note, items_json, until FROM run_steps WHERE run_id = ? AND key = ?", [run_id, key])
        if not rows:
            continue
        started = rows[0]["started"] or (now if status != "pending" else None)
        finished = (rows[0]["finished"] or now) if status == "done" else None
        note, items_json = notes.get(key, ""), json.dumps(items.get(key, []), ensure_ascii=False)
        wait = until if i == reached else None
        if (rows[0]["status"], rows[0]["note"], rows[0]["items_json"], rows[0]["started"], rows[0]["finished"], rows[0].get("until")) == (status, note, items_json, started, finished, wait):
            continue   # unchanged: write only what moved (see _copy_rows)
        db.query(
            "UPDATE run_steps SET status = ?, note = ?, items_json = ?, started = ?, finished = ?, until = ? WHERE run_id = ? AND key = ?",
            [status, note, items_json, started, finished, wait, run_id, key],
        )


def _head(path: Path) -> tuple[str, str]:
    """Title and link of a saved source page: its first heading and the first line that holds a link."""
    try:
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()[:12]
    except OSError:
        return path.stem, ""
    title = next((ln.lstrip("# ").strip() for ln in lines if ln.strip()), path.stem)
    url = next((ln.split(":", 1)[1].strip() if ln.lower().startswith(("url:", "source:")) else ln.strip() for ln in lines if "http" in ln), "")
    return title[:100], url[:140]


def _ago(seconds: float) -> str:
    m = int(seconds // 60)
    return "just now" if m < 1 else f"{m} min ago"


def _just_resumed(folder: Path, within: int = 600) -> bool:
    """Continue on a finished film: the saved stage still says "film ready" until the video agent writes its next one."""
    try:
        return datetime.now().timestamp() - (folder / "resumed.at").stat().st_mtime < within
    except OSError:
        return False


def _idle_s(folder: Path) -> float:
    """Seconds since anything in the run folder last changed."""
    latest = 0.0
    for p in folder.rglob("*"):
        try:
            if p.is_file() and p.name != "video-agent.lock":
                latest = max(latest, p.stat().st_mtime)
        except OSError:
            continue
    return max(0.0, datetime.now().timestamp() - latest) if latest else 0.0


_busy_cache: dict[str, tuple[float, bool]] = {}

BUSY_PS = """
$rid = '%s'
$all = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'research_agent|script_agent|video_agent|scene_agent|storyboard' -and $_.CommandLine -match $rid }).ProcessId
if (-not $all) { 'none'; exit }
$procs = Get-CimInstance Win32_Process
do { $before = $all.Count; $all = @($all + ($procs | Where-Object { $_.ParentProcessId -in $all }).ProcessId | Select-Object -Unique) } while ($all.Count -gt $before)
$a = (Get-Process -Id $all -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum
Start-Sleep -Seconds 4
$b = (Get-Process -Id $all -ErrorAction SilentlyContinue | Measure-Object CPU -Sum).Sum
[math]::Round($b - $a, 2)
"""


def agents_busy(run_id: str) -> bool:
    """True when the run's agent processes (and what they started, Whisper for one) used CPU in the last few seconds. Cached for a minute."""
    import re
    import subprocess
    import time

    if not re.fullmatch(r"[A-Za-z0-9._-]+", run_id):
        return False
    hit = _busy_cache.get(run_id)
    if hit and time.time() - hit[0] < 60:
        return hit[1]
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-Command", BUSY_PS % run_id], capture_output=True, text=True, timeout=60).stdout.strip()
        busy = out != "none" and float(out.splitlines()[-1]) > 1.0
    except Exception:
        busy = False
    _busy_cache[run_id] = (time.time(), busy)
    return busy


# What a run's live process is doing, most specific first: (a pattern on its command line, the step it belongs to, the label).
CLAUDE = r"\bclaude\b"
DOING = [
    (r"hyperframes.*\brender\b", "film", "Rendering the film"),
    (r"hyperframes.*\bcheck\b", "film", "Checking the built project"),
    (r"ffmpeg", "film", "Encoding video and levelling the sound"),
    (r"build\.mjs", "scenes", "Building the scenes and probing each one in a browser"),
    (r"whisper|verify_sync|time_words", "film", "Timing the words with Whisper"),
    (CLAUDE, None, "Claude is writing or fixing"),
    (r"make_film", "film", "Finishing the film: build, check, render, sound"),
    (r"scene_agent", "scenes", "Scenes: writing, building and looking"),
    (r"storyboard", "storyboard", "Planning the shots"),
    (r"script_agent", "script", "Writing the script"),
    (r"interview_agent", "interview", "Claude reads your answers and writes the next questions"),
    (r"research_agent", "research", "Researching"),
]

OWNERS = [(r"make_film", "film"), (r"scene_agent|edit_agent", "scenes"), (r"storyboard", "storyboard"), (r"script_agent", "script"),
          (r"interview_agent", "interview"), (r"research_agent", "research")]

DOING_PS = """
$rid = '%s'
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.Name -match '^(python|node|ffmpeg|claude)' -and $_.CommandLine.Contains($rid) } |
  ForEach-Object { '{0}|{1}' -f [int]((Get-Date) - $_.CreationDate).TotalSeconds, $_.CommandLine }
"""

_doing_cache: dict[str, tuple[float, dict | None]] = {}


def label_for(rows: list[tuple[int, str]]) -> dict | None:
    """{step, label, note} for the most specific task among (seconds running, command line) rows; None when none is known.
    Anything under a make_film process belongs to the Film step, even a build."""
    import re

    in_film = any(re.search(r"make_film", cmd) for _, cmd in rows)
    # the agent that runs: a claude process belongs to its step (the script writer's Claude is the Script step, not Scenes)
    owner = next((step for pattern, step in OWNERS if any(re.search(pattern, cmd) for _, cmd in rows)), None)
    for pattern, step, label in DOING:
        hit = [s for s, cmd in rows if re.search(pattern, cmd)]
        if hit:
            secs = max(hit)
            if pattern == CLAUDE:
                step = owner        # None: no agent says whose Claude it is, so the panel keeps the saved step
            return {"step": "film" if in_film else step, "label": label, "note": f"running for {secs // 60} min" if secs >= 60 else f"running for {secs} s"}
    return None


def doing(run_id: str) -> dict | None:
    """What the run's processes are doing right now, read from their command lines. Cached for 5 s: the panel asks every second."""
    import re
    import subprocess
    import time

    if not re.fullmatch(r"[A-Za-z0-9._-]+", run_id):
        return None
    hit = _doing_cache.get(run_id)
    if hit and time.time() - hit[0] < 5:
        return hit[1]
    try:
        out = subprocess.run(["powershell", "-NoProfile", "-Command", DOING_PS % run_id], capture_output=True, text=True, timeout=20).stdout
        rows = [(int(a), b) for a, _, b in (ln.partition("|") for ln in out.splitlines()) if a.strip().isdigit()]
        got = label_for(rows)
    except Exception:
        got = None
    _doing_cache[run_id] = (time.time(), got)
    return got


def details(folder: Path, key: str, local: dict | None) -> list[dict]:
    """What a step has done so far, read from the run folder. Each item: label, status, note."""
    items: list[dict] = []
    now = datetime.now().timestamp()
    if key == "research":
        saved = [f for d in ("raw", "transcripts") if (folder / "research" / d).is_dir() for f in (folder / "research" / d).glob("*.md")]
        for f in sorted(saved, key=lambda f: (f.stat().st_mtime, f.name)):   # in the order they were saved: the user's video comes first
            if f.parent.name == "raw":
                title, url = _head(f)
                items.append({"label": f"Read: {title}", "status": "done", "note": f"{url}  ·  {f.stat().st_size // 1024} KB".strip(" ·")})
            else:
                items.append({"label": f"Transcript saved: {_head(f)[0]}", "status": "done", "note": f"{f.stat().st_size // 1024} KB"})
        work = folder / "research" / "work"
        for f in sorted(work.glob("*")) if work.is_dir() else []:
            if f.suffix.lower() in (".webm", ".m4a", ".mp3", ".mp4", ".opus"):
                saved = datetime.fromtimestamp(f.stat().st_mtime).strftime("%H:%M")
                items.append({"label": f"Turning a video's speech into text with Whisper ({f.stem})", "status": "running",
                              "note": f"{f.stat().st_size // 1024 // 1024} MB of audio (saved {saved}). Works silently: about 15-30 min on the CPU, 1-3 min on the GPU"})
        if local and local.get("facts"):
            items.append({"label": f"{len(local['facts'])} facts read out of the sources by the local model", "status": "done", "note": ""})
    elif key == "interview":
        for r in interview._rounds(folder):
            if r["questions"]:
                items.append({"label": f"Round {r['n']}: {len(r['questions'])} questions", "status": "done" if r["answers"] is not None else "waiting",
                              "note": "answered" if r["answers"] is not None else "waiting for your answers"})
        if (folder / "docs" / "SPEC.md").is_file():
            items.append({"label": "Spec written", "status": "done", "note": "docs/SPEC.md"})
    elif key == "script":
        n = folder / "script" / "narration.txt"
        if n.is_file():
            words = len(n.read_text(encoding="utf-8").split())
            items.append({"label": "Narration written", "status": "done", "note": f"{words} words (script/narration.txt)"})
        if (folder / "script" / "script.md").is_file():
            items.append({"label": "Hook options and beat list written", "status": "done", "note": "script/script.md"})
    elif key == "storyboard":
        report = folder / "video" / "storyboard-report.json"
        if (folder / "video" / "storyboard.json").is_file():
            try:
                data = json.loads((folder / "video" / "storyboard.json").read_text(encoding="utf-8"))
                shots = sum(len(s.get("shots", [])) for s in data.get("scenes", [])) if isinstance(data, dict) else 0
                items.append({"label": "Shot plan written", "status": "done", "note": f"{shots} shots" if shots else "video/storyboard.json"})
            except (OSError, ValueError):
                items.append({"label": "Shot plan written", "status": "done", "note": "video/storyboard.json"})
        if report.is_file():
            items.append({"label": "Shot plan checked against the rules", "status": "done", "note": "storyboard-report.json"})
    elif key == "scenes":
        scenes = folder / "video" / "scenes"
        for f in sorted(scenes.glob("*")) if scenes.is_dir() else []:
            items.append({"label": f"Scene file: {f.name}", "status": "done", "note": f"{f.stat().st_size // 1024} KB"})
        review = folder / "video" / "review"
        if review.is_dir():
            items.append({"label": "Review notes and stills saved", "status": "done", "note": f"{len(list(review.glob('*')))} files in video/review"})
    elif key == "voice":
        voice = folder / "video" / "voice"
        for f in sorted(voice.glob("*")) if voice.is_dir() else []:
            items.append({"label": f"Voice file: {f.name}", "status": "done", "note": f"{f.stat().st_size // 1024} KB"})
    elif key == "film":
        renders = folder / "video" / "renders"
        for f in sorted(renders.glob("*")) if renders.is_dir() else []:
            items.append({"label": f"Rendered: {f.name}", "status": "done", "note": f"{f.stat().st_size // 1024 // 1024} MB",
                          "url": f"/api/videos/{quote(folder.name)}/renders/{quote(f.name)}"})   # the panel's proxy route, which adds the sign-in
    log = folder / "video" / "video-agent.log"
    if key in ("storyboard", "scenes", "voice", "film") and log.is_file():
        for ln in log.read_text(encoding="utf-8", errors="replace").splitlines()[-4:]:
            if ln.strip() and not ln.lstrip().startswith("{"):
                items.append({"label": ln.strip()[:140], "status": "done", "note": "video agent log"})
    return items[-40:]


# Typical seconds of each step on this PC before any run has finished it (measured on the Zafarnama run); learned_typical replaces them.
TYPICAL_S = {"research": 4200, "interview": 300, "script": 360, "approval": 0, "storyboard": 1100, "scenes": 2100, "voice": 120, "film": 2400}
FILM_PHASES = (("build", 100), ("check", 1500), ("render", 600), ("loudness", 60), ("sync", 120), ("sheets", 60))   # make_film's phases, in order


def _json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


# research takes minutes from a video or for a short, hours for a long film with web search (research_agent.research_profile)
RESEARCH_S = {"video": 720, "short": 420, "full": 9000}   # until this PC has finished runs of that kind
SHORT_MAX_S = 120                                         # research_agent.SHORT_MAX_S
_research_cache: dict = {}


def _research_mode(folder: Path) -> str:
    try:
        b = _json(folder / "brief.json")
    except (OSError, ValueError):
        return "full"
    if any("youtu" in str(u) for u in b.get("references") or []):
        return "video"
    return "short" if 0 < (b.get("length_s") or 0) <= SHORT_MAX_S else "full"


def research_typical(folder: Path) -> int:
    """Seconds research takes for a run like this one: the median of past runs of the same kind on this PC."""
    import statistics
    import time

    mode = _research_mode(folder)
    key = (str(folder.parent), folder.name, mode, int(time.time() // 300))
    if key not in _research_cache:
        took = []
        for d in folder.parent.iterdir() if folder.parent.is_dir() else []:
            try:
                m = _json(d / "research" / "dossier.json")
                t = datetime.fromisoformat(m["created"]).timestamp() - (d / "brief.json").stat().st_mtime
            except (OSError, ValueError, KeyError, TypeError):
                continue
            if d != folder and m.get("research_mode", "full") == mode and 0 < t < 8 * 3600:
                took.append(t)
        _research_cache.clear()
        _research_cache[key] = int(statistics.median(took)) if took else RESEARCH_S[mode]
    return _research_cache[key]


def measure(folder: Path, key: str) -> float | None:
    """The share (0..1) of a step already done, counted from what is in the run folder; None when the folder cannot say."""
    video = folder / "video"
    try:
        if key == "research" and _research_mode(folder) == "video":   # only the user's links are read: count them
            given = len(_json(folder / "brief.json").get("references") or [])
            read = sum(len(list((folder / "research" / d).glob("*.md"))) for d in ("raw", "transcripts") if (folder / "research" / d).is_dir())
            return min(read / given, 0.9) if given else None   # then digests and checks are left: never full before the dossier
        if key == "scenes":
            n = len(_json(video / "storyboard.json")["scenes"])
            return len(list((video / "scenes").glob("*.mjs"))) / n if n else None
        if key == "voice":
            ids = [x["id"] for x in _json(video / "narration" / "lines.json")["lines"]]
            return sum((video / "voice" / f"{i}.mp3").is_file() for i in ids) / len(ids) if ids else None
        if key == "film":
            ok = {x["name"] for x in _json(video / "make-film.json")["steps"] if x["ok"]}
            return sum(t for n, t in FILM_PHASES if n in ok) / sum(t for _, t in FILM_PHASES)
    except (OSError, ValueError, KeyError, TypeError):
        return None
    return None


_learned_cache: dict = {}


def learned_typical(db) -> dict[str, int]:
    """Seconds each step took on this PC: the median of finished runs' steps (from run_steps). Under 30 s or over 6 h is left out:
    a step marked done in one go with the next, or a run that sat waiting for the user. Cached for 5 minutes."""
    import statistics
    import time

    key = int(time.time() // 300)
    if key not in _learned_cache:
        took: dict[str, list[float]] = {}
        for r in db.query("SELECT key, started, finished FROM run_steps WHERE status = 'done' AND started IS NOT NULL AND finished IS NOT NULL"):
            try:
                t = (datetime.fromisoformat(r["finished"]) - datetime.fromisoformat(r["started"])).total_seconds()
            except (TypeError, ValueError):
                continue
            if 30 <= t <= 6 * 3600:
                took.setdefault(r["key"], []).append(t)
        _learned_cache.clear()
        _learned_cache[key] = {k: int(statistics.median(v)) for k, v in took.items()}
    return _learned_cache[key]


def progress(folder: Path, key: str, status: str, elapsed_s: int, wait_s: int = 0, learned: dict | None = None) -> tuple[int | None, int | None]:
    """(percent 0..100, seconds left or None) of one step. A step that is not done never shows 100.
    The percent is only what the run folder counts (files made, phases passed); None when it cannot say, never a guess from the clock.
    The time left is against how long the step took before on this PC (learned_typical; research by its own kind of run)."""
    typical = research_typical(folder) if key == "research" else (learned or {}).get(key) or TYPICAL_S.get(key, 600)
    if status == "done":
        return 100, 0
    if status == "pending":
        return 0, typical
    share = measure(folder, key)
    if share is None:
        left = max(0, typical - elapsed_s) or None   # past the usual time: no honest guess
    else:
        left = round(typical * (1 - min(share, 0.95)))
    if status == "paused":
        left = wait_s
    elif status != "running":
        left = None
    return (None if share is None else round(min(share, 0.95) * 100)), left


def sync(db, run_id: str) -> bool:
    """Copy what the pipeline has done for a started run into D1. True when something changed. Never raises: the page must still load."""
    try:
        rows = db.query("SELECT id, status, stage, length_s FROM runs WHERE id = ?", [run_id])
        if not rows or rows[0]["status"] != "running":
            return False
        run = rows[0]
        folder = pipeline_dir() / "runs" / run_id
        local = _local_runs(run_id)
        stage = local["stage"] if local else None
        if not stage and (folder / "status.json").is_file():
            stage = json.loads((folder / "status.json").read_text(encoding="utf-8")).get("stage")
        if not stage:
            return False
        if stage.startswith("self-review"):
            stage = "scenes built"
        if local and (local["sources"] or local["facts"]):
            _copy_rows(db, "sources", run_id, local["sources"])
            _copy_rows(db, "facts", run_id, local["facts"])
        dossier = folder / "research" / "DOSSIER.md"
        if stage not in ("brief saved", "research") and dossier.is_file() and not db.query("SELECT 1 AS ok FROM run_research WHERE run_id = ?", [run_id]):
            db.query("INSERT INTO run_research (run_id, dossier, length_s, open_questions_json, created) VALUES (?,?,?,?,?)",
                     [run_id, dossier.read_text(encoding="utf-8"), run["length_s"], "[]", _now()])
        if stage not in ("brief saved", "research", "research done", "interviewing", "spec written"):
            script = _script_from_disk(folder)
            if script and not db.query("SELECT 1 AS ok FROM run_videos WHERE run_id = ?", [run_id]):
                vids = videos_for(db_run(db, run_id))
                key = vids[0]["key"] if vids else "0"
                db.query(
                    "INSERT INTO run_videos (run_id, key, length_s, role, platforms_json, script_json, approved, status, updated) VALUES (?,?,?,?,?,?,?,?,?)",
                    [run_id, key, vids[0]["length_s"] if vids else 0, "master", json.dumps(vids[0]["platforms"] if vids else []),
                     json.dumps(script, ensure_ascii=False), 1, "drafted", _now()],
                )
        held = _plan_stopped(run_id)
        if held and not doing(run_id) and not agents_busy(run_id):   # the video agent stopped at the plan for review: say so, do not show the scenes running
            items = {key: details(folder, key, local) for key in KEYS}
            items["storyboard"] = items.get("storyboard", []) + [{"label": p, "status": "failed"} for p in held]
            note = f"Stopped for review: {len(held)} problem{'s' * (len(held) != 1)}. Continue keeps this plan; Start over makes a new one."
            _apply_steps(db, run_id, "storyboard", False, items, {"storyboard": note})
            db.query("UPDATE run_steps SET status = 'failed' WHERE run_id = ? AND key = 'storyboard'", [run_id])
            db.query("UPDATE runs SET status = 'failed', stage = ? WHERE id = ?", [stage, run_id])
            db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run_id, _now(), stage, "The shot plan stopped for review"])
            return True
        why = local["message"] if local and local["status"] == "stopped" else ""
        if why and not doing(run_id) and not agents_busy(run_id):   # an agent stopped with an error (db.mark_stopped): show it on its step
            return _show_stop(db, run_id, folder, local, stage, why)
        current = STAGE_STEP.get(stage, "research")
        picking = len(fact_picks.unpicked(folder)) if stage == "research done" else 0   # the interview waits for the user's picks
        asking = stage in ("research done", "interviewing") and interview.waiting(folder)   # a round of questions waits for the user's answers
        waiting = stage in ("waiting for voice", "assets ready") or bool(picking) or asking
        if current == "voice" and not waiting and measure(folder, "voice") == 1.0:   # every line has its voice file (scratch or real): the pipeline stage lags behind
            current = "film"
        # just after Continue or Approve the saved stage is still the old "waiting" one; calling that waiting froze the panel for good
        if stage in ("waiting for voice", "assets ready") and (_just_resumed(folder, 60) or doing(run_id)):
            waiting = False
        current = _unfinished(folder, current)
        live = doing(run_id) if current and not waiting else None
        if live and live["step"] and KEYS.index(live["step"]) > KEYS.index(current):   # a process is already past the saved stage (a render started by hand, say)
            current = live["step"]
        items = {key: details(folder, key, local) for key in KEYS}
        if live:
            items.setdefault(current, []).append({"label": live["label"], "status": "running", "note": live["note"]})
        for note in (folder / "waiting-for-claude.txt", folder / "video" / "waiting-for-claude.txt"):   # claude_cli: one Claude session at a time
            if note.is_file() and current:
                items.setdefault(current, []).append({"label": "Waiting its turn: another Claude session is running (one at a time)", "status": "running",
                                                      "note": note.read_text(encoding="utf-8", errors="replace").strip()[-60:]})
        notes: dict[str, str] = {}
        idle = _idle_s(folder) if folder.is_dir() else 0
        if current and not waiting and not live and idle > STALL_MIN * 60 and not agents_busy(run_id):
            items.setdefault(current, []).append({"label": f"No progress for {int(idle // 60)} min", "status": "failed",
                                                  "note": "It may be stuck. The watchdog restarts it from where it stopped."})
            notes[current] = f"No change for {int(idle // 60)} min"
        if current == "film" and not live:
            try:
                failed = _json(folder / "video" / "make-film.json").get("failed")
            except (OSError, ValueError):
                failed = None
            if failed:
                items.setdefault("film", []).append({"label": f"The last draft stopped at its {failed} step", "status": "failed", "note": "see video/make-film.json"})
                notes["film"] = f"Stopped at {failed}"
        if stage == "assets ready" and waiting:
            notes["scenes"] = "Look at every frame, write a note under any that is wrong, then approve to render"
        if stage == "waiting for voice" and waiting:
            notes["voice"] = ("The script is ready. Voice and film are off (script_only in env.json)" if envcfg.script_only(envcfg.load())
                              else "Save your ElevenLabs take as voice/take.mp3, then continue")
        if picking:
            notes["interview"] = f"Pick the facts that disagree ({picking} left); the interview starts after"
        elif asking:
            notes["interview"] = "Answer this round of questions; Claude asks the next or writes the spec"
        _apply_steps(db, run_id, current, waiting, items, notes)
        if stage != run["stage"]:
            db.query("UPDATE runs SET stage = ? WHERE id = ?", [stage, run_id])
            db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run_id, _now(), stage, "From the pipeline"])
        if current is None and not _just_resumed(folder) and not doing(run_id):
            db.query("UPDATE runs SET status = 'done' WHERE id = ?", [run_id])
            advance(db)
        elif waiting:
            db.query("UPDATE runs SET status = 'ok' WHERE id = ?", [run_id])
        return True
    except Exception:
        return False


def _unfinished(folder: Path, key: str | None) -> str | None:
    """`key`, or an earlier step whose files are not all there. A resumed run keeps the stage of its last attempt, which can lie past the work."""
    for k in KEYS[:KEYS.index(key) if key else len(KEYS)]:
        if k in ("scenes", "voice") and measure(folder, k) not in (None, 1.0):
            return k
    return key


def _show_stop(db, run_id: str, folder: Path, local: dict, stage: str, why: str) -> bool:
    """The step that stopped is the first whose output is not all there (not the stage's next step, which may lie past it)."""
    key = _unfinished(folder, STAGE_STEP.get(stage, "research") or "film")
    items = {k: details(folder, k, local) for k in KEYS}
    items[key] = items.get(key, []) + [{"label": why[:300], "status": "failed", "note": "why it stopped"}]
    if "usage limit" in why:   # the run stays running so the watchdog resumes it after the reset; the step waits for it
        until = watchdog.usage_limit_until()
        _apply_steps(db, run_id, key, False, items, {key: "Claude usage limit"}, "paused", until.isoformat(timespec="seconds") if until else None)
        return True
    _apply_steps(db, run_id, key, False, items, {key: f"Stopped: {why[:120]}"}, "failed")
    db.query("UPDATE runs SET status = 'failed', stage = ? WHERE id = ?", [stage, run_id])
    db.query("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", [run_id, _now(), stage, f"Stopped: {why[:300]}"])
    advance(db)
    return True


def is_stalled(db, run_id: str) -> bool:
    """A running run whose folder has not changed for STALL_MIN minutes."""
    rows = db.query("SELECT status, stage FROM runs WHERE id = ?", [run_id])
    if not rows or rows[0]["status"] != "running":
        return False
    if any(r["until"] and r["until"] > _now() for r in db.query("SELECT until FROM run_steps WHERE run_id = ? AND status = 'paused'", [run_id])):
        return False   # waiting for Claude's usage limit to reset, not stuck
    folder = pipeline_dir() / "runs" / run_id
    return folder.is_dir() and _idle_s(folder) > STALL_MIN * 60 and not agents_busy(run_id)


def db_run(db, run_id: str) -> dict:
    from store import get_run

    return get_run(db, run_id) or {}
