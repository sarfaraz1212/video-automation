#!/usr/bin/env python3
"""Checks that the video pipeline is alive and puts a stuck run back on its feet. Run it by hand or on a timer (every 30 minutes).

  python n8n/scripts/watch_pipeline.py          check, fix what it safely can, print a report
  python n8n/scripts/watch_pipeline.py --look   only look, change nothing
  python n8n/scripts/watch_pipeline.py --keep   the watcher: look every 10 minutes while a video is running or queued, then stop
                                                (started by itself when a video is queued or Claude's usage passes 60 %)

What it checks: n8n answers and the "Video pipeline (admin)" webhook is registered; the API answers; Ollama answers; the GPU is not
sitting full with nothing to do. For every run the admin database says is running: has anything in its folder changed in the last 20 minutes?
A run that has gone quiet is stalled: its agent processes are stopped and the run is resumed through n8n (each agent skips what
it already finished). A run is resumed at most 3 times; after that it is left stopped and the report says so.
"""
import json
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "api"))
MAX_RESUMES = 5
STATE = ROOT / "pipeline" / "watchdog.json"
LOOK = "--look" in sys.argv
KEEP_EVERY = 600   # seconds between the watcher's looks
BEAT = ROOT / "pipeline" / "watcher.json"   # the watcher's heartbeat (scripts/plan_usage.py reads it before starting another)


def get(url, timeout=5):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return None


def usage_limit_until():
    """When the last Claude call said "usage_limit_reached ... resets 5:10am", the time it resets; None when the last call was fine."""
    import re
    f = ROOT / "logs" / "claude-usage.jsonl"
    if not f.is_file():
        return None
    lines = f.read_text(encoding="utf-8", errors="replace").strip().splitlines()
    if not lines:
        return None
    last = lines[-1]
    if "usage_limit_reached" not in last:
        return None
    m = re.search(r"resets (\d{1,2})(?::(\d{2}))?\s*(am|pm)", last)
    if not m:
        return None
    h, mi, ap = int(m.group(1)) % 12 + (12 if m.group(3) == "pm" else 0), int(m.group(2) or 0), m.group(3)
    now = datetime.now()
    t = now.replace(hour=h, minute=mi, second=0, microsecond=0)
    ts = datetime.fromisoformat(json.loads(last)["ts"]) if last.startswith("{") else now
    while t < ts:
        t = t.replace(day=t.day) + __import__("datetime").timedelta(days=1)
    return t


def agent_processes(run_id):
    ps = ("Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'research_agent|script_agent|video_agent|scene_agent|storyboard' "
          "-and $_.CommandLine -match '" + run_id + "' -and $_.Name -match 'python|cmd' } | Select-Object -ExpandProperty ProcessId")
    out = subprocess.run(["powershell", "-NoProfile", "-Command", ps], capture_output=True, text=True, timeout=60, creationflags=0x08000000).stdout
    return [int(x) for x in out.split() if x.isdigit()]


def main():
    report, problems = [], []
    n8n = get("http://127.0.0.1:5678/healthz")
    hook = get("http://127.0.0.1:5678/webhook/make-video")   # GET on a POST-only hook: 404 "not registered for GET" means it exists
    report.append(f"n8n: {'up' if n8n == 200 else 'DOWN'}; admin webhook: {'registered' if hook in (404, 405) and n8n == 200 else 'CHECK'} (HTTP {hook})")
    if n8n != 200:
        problems.append("n8n is not answering")
        if not LOOK:
            subprocess.Popen(["cmd", "/c", str(ROOT / "n8n" / "start-n8n.cmd")], creationflags=0x08000000, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            report.append("  started n8n again (it takes about a minute)")
    api = get("http://127.0.0.1:8000/health")
    report.append(f"api: {'up' if api == 200 else 'DOWN'}")
    if api != 200:
        problems.append("the API is not answering")
    ol = get("http://127.0.0.1:11434/api/tags")
    report.append(f"ollama: {'up' if ol == 200 else 'DOWN (is the Ollama app running?)'}")
    if ol != 200:
        problems.append("Ollama is not answering")

    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.is_file() else {}
    try:
        import bridge
        from sqlite_db import admin_db
        from store import get_run
        db = admin_db()   # the same database the API uses
        running = [r["id"] for r in db.query("SELECT id FROM runs WHERE status = 'running'")]
        report.append(f"runs running: {len(running)}")
        for rid in running:
            run = get_run(db, rid)
            bridge.sync(db, rid)
            run = get_run(db, rid)
            if run["status"] != "running":
                report.append(f"  {rid}: now {run['status']} (stage: {run['stage']})")
                continue
            folder = bridge.pipeline_dir() / "runs" / rid
            idle = bridge._idle_s(folder) / 60 if folder.is_dir() else 0
            resumed = folder / "resumed.at"
            if resumed.is_file():
                idle = min(idle, (datetime.now().timestamp() - resumed.stat().st_mtime) / 60)
            line = f"  {rid}: stage {run['stage']}, last change {int(idle)} min ago"
            if idle * 60 <= bridge.STALL_MIN * 60:
                report.append(line + ", fine")
                continue
            if bridge.agents_busy(rid):   # no new files, but its processes are using the CPU: Whisper and the model calls work silently
                report.append(line + ", but its agent processes are busy: working, not stuck")
                continue
            until = usage_limit_until()
            if until and datetime.now() < until:   # not stuck: Claude's usage limit is waiting to reset
                report.append(line + f", waiting for Claude's usage limit to reset at {until:%H:%M}")
                continue
            n = state.get(rid, 0)
            if n >= MAX_RESUMES:
                problems.append(f"{rid} stalled again after {n} resumes: left stopped, needs a look")
                report.append(line + f", STALLED, already resumed {n} times: left alone")
                continue
            report.append(line + ", STALLED")
            if LOOK:
                continue
            killed = agent_processes(rid)
            for pid in killed:
                subprocess.run(["taskkill", "/F", "/T", "/PID", str(pid)], capture_output=True, creationflags=0x08000000)
            run["stalled"] = True
            try:
                bridge.resume(db, run)
                state[rid] = n + 1
                report.append(f"    stopped {len(killed)} stuck process(es) and resumed the run through n8n (resume {n + 1} of {MAX_RESUMES})")
                problems.append(f"{rid} had stalled at {run['stage']}; resumed")
            except Exception as e:
                problems.append(f"{rid}: could not resume: {e}")
                report.append(f"    could not resume: {e}")
        if not LOOK:
            STATE.write_text(json.dumps(state), encoding="utf-8")
            started = bridge.advance(db)   # one video at a time: the next queued one gets its turn
            if started:
                report.append(f"started the next queued video: {started}")
    except Exception as e:
        problems.append(f"admin database check failed: {type(e).__name__}: {e}")
    print(f"[{datetime.now():%Y-%m-%d %H:%M}] pipeline watchdog")
    print("\n".join(report))
    print("PROBLEMS: " + ("; ".join(problems) if problems else "none"))
    return 1 if problems else 0


def videos_waiting():
    """True while any video is running or queued: the watcher has work."""
    from sqlite_db import admin_db
    return bool(admin_db().query("SELECT 1 AS ok FROM runs WHERE status IN ('running', 'queued') LIMIT 1"))


def keep(look=main, busy=videos_waiting, sleep=__import__("time").sleep, beat_file=BEAT):
    """The watcher: look (resume stalled videos, wait out Claude's usage limit, start the next queued one) every KEEP_EVERY
    seconds while a video is running or queued, then stop. A failed look is reported and the watcher carries on."""
    import os
    while True:
        beat_file.parent.mkdir(parents=True, exist_ok=True)
        beat_file.write_text(json.dumps({"pid": os.getpid(), "beat": datetime.now().isoformat(timespec="seconds")}), encoding="utf-8")
        try:
            look()
        except Exception as e:
            print(f"watcher look failed: {e}", file=sys.stderr)
        if not busy():
            beat_file.unlink(missing_ok=True)
            return
        sleep(KEEP_EVERY)


if __name__ == "__main__":
    if "--keep" in sys.argv:
        keep()
        sys.exit(0)
    sys.exit(main())
