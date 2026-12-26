"""Claude usage during a video (2026-12-24). At its start, middle and near its end the pipeline notes how much of the Claude plan
is used and what this video has cost so far (runs/<run>/usage.json); the end point also says what the video took. When the plan
is 60 or 80 percent used, the watcher is started (n8n/scripts/watch_pipeline.py --keep): if the limit is hit mid-video, it
resumes the run after the reset and starts the next queued video, without anyone pressing Continue.

The plan percentages are read from pipeline/plan-usage.json ({session_pct, session_resets_at, week_pct, week_resets_at, at}).
shortcut: nothing writes that file yet (reading Claude's own figures needs the user's permission); until then only the spend,
summed from logs/claude-usage.jsonl, is recorded and no watcher is started by usage."""
import json
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / "logs" / "claude-usage.jsonl"
PLAN_FILE = ROOT / "pipeline" / "plan-usage.json"
WATCHER = ROOT / "pipeline" / "watcher.json"           # the watcher's heartbeat: {"pid", "beat"}
POINTS = {"research done": "start", "voice ready": "middle", "scenes built": "end"}   # research uses local models only, so "research done" is before the Claude work
LEVELS = (80, 60)                                       # percent used at which the watcher is started
FRESH = timedelta(minutes=30)                           # an older plan figure is not trusted


def plan_used(path: Path = PLAN_FILE, now: datetime | None = None) -> dict | None:
    """The plan's used percentages, or None when they are unknown or older than FRESH."""
    try:
        got = json.loads(Path(path).read_text(encoding="utf-8"))
        if (now or datetime.now()) - datetime.fromisoformat(got["at"]) > FRESH:
            return None
        return got
    except (OSError, ValueError, KeyError, TypeError):
        return None


def spent(run_id: str, log: Path = LOG) -> float:
    """What this video's Claude calls have cost so far (API-price dollars): every logged call whose label names the run."""
    total = 0.0
    try:
        lines = Path(log).read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return 0
    for line in lines:
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        if run_id in str(entry.get("label", "")):
            total += entry.get("total_cost_usd") or 0
    return round(total, 4)


def checkpoint(run_id: str, point: str, folder: Path, *, now: datetime | None = None, used=plan_used, log: Path = LOG,
               arm=None) -> dict:
    """Notes the usage at `point` (start, middle or end) in folder/usage.json and returns the note. The end note carries
    `effect`: how much the plan and the spend moved since the start. At 60 or 80 percent the watcher is started."""
    now = now or datetime.now()
    plan = used() or {}
    note = {"point": point, "at": now.isoformat(timespec="seconds"), "session_pct": plan.get("session_pct"),
            "week_pct": plan.get("week_pct"), "spent_usd": spent(run_id, log)}
    high = max((plan.get("session_pct") or 0, plan.get("session_resets_at")), (plan.get("week_pct") or 0, plan.get("week_resets_at")),
               key=lambda x: x[0])
    note["level"] = next((lv for lv in LEVELS if high[0] >= lv), None)
    path = Path(folder) / "usage.json"
    try:
        notes = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        notes = []
    start = next((n for n in notes if n["point"] == "start"), None)
    if point == "end" and start:
        diff = lambda k: None if note[k] is None or start[k] is None else round(note[k] - start[k], 4)  # noqa: E731
        note["effect"] = {"session_pct": diff("session_pct"), "week_pct": diff("week_pct"), "spent_usd": diff("spent_usd")}
    path.write_text(json.dumps(notes + [note], indent=1), encoding="utf-8")
    if note["level"]:
        (arm or start_watcher)(high[1])
    return note


def on_stage(run_id: str, stage: str, folder: Path) -> dict | None:
    """The checkpoint for a stage, if it is one; never raises, so the pipeline carries on whatever happens here."""
    point = POINTS.get(stage)
    if point is None:
        return None
    try:
        return checkpoint(run_id, point, folder)
    except Exception as e:  # noqa: BLE001
        print(f"usage checkpoint failed: {e}", file=sys.stderr)
        return None


def watcher_alive(now: datetime | None = None) -> bool:
    try:
        beat = json.loads(WATCHER.read_text(encoding="utf-8"))["beat"]
        return (now or datetime.now()) - datetime.fromisoformat(beat) < timedelta(minutes=25)
    except (OSError, ValueError, KeyError):
        return False


def start_watcher(until: str | None = None) -> bool:
    """Starts the watcher in the background unless one is alive. True when one was started."""
    if watcher_alive():
        return False
    script = ROOT / "n8n" / "scripts" / "watch_pipeline.py"
    pythonw = Path(sys.executable).with_name("pythonw.exe")
    exe = str(pythonw if pythonw.is_file() else sys.executable)
    flags = 0x00000008 | 0x00000200 if sys.platform == "win32" else 0   # DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
    subprocess.Popen([exe, str(script), "--keep"], cwd=str(ROOT), creationflags=flags, stdin=subprocess.DEVNULL,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
    return True
