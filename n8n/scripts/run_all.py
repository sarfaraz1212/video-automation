#!/usr/bin/env python3
"""Runs the whole pipeline for one topic, one step after the other, and stops at the first problem.

Usage: run_all.py "<topic>" [--length 30] [--platform "YouTube Shorts"] [--approve]
  brief (save_brief.py) -> research (research_agent.py) -> script (script_agent.py) -> video (video_agent.py --approve)
The video step needs the script approved. Without --approve the chain stops after the script, and Razz approves it on the
findings page. --approve approves it for him: only for tests of the pipeline. Prints one JSON summary at the end.
Env: all the steps' own variables (MAX_VIDEO_MIN, VP_CLAUDE_CMD, VP_TTS_CMD, ...).
"""
import base64
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PY = [sys.executable, "-X", "utf8", "-B"]


def steps(topic, length, platform, approve):
    fields = {"about": topic, "references": "", "length": length, "platform": platform, "voice": "Scratch voice"}
    arg = base64.b64encode(json.dumps(fields, ensure_ascii=False).encode("utf-8")).decode()
    out = [
        {"name": "brief", "cmd": lambda rid: PY + [str(HERE / "save_brief.py"), arg]},
        {"name": "research", "cmd": lambda rid: PY + [str(HERE / "research_agent.py"), rid]},
        {"name": "script", "cmd": lambda rid: PY + [str(HERE / "script_agent.py"), rid]},
    ]
    if approve:
        out.append({"name": "video", "cmd": lambda rid: PY + [str(HERE / "video_agent.py"), rid, "--approve"]})
    return out


def run_command(cmd, env):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, stdin=subprocess.DEVNULL)
    if r.stderr.strip():
        print(r.stderr.strip()[-1500:], file=sys.stderr)
    return r.returncode, r.stdout


def last_json(text):
    for line in reversed(text.strip().splitlines()):
        try:
            return json.loads(line)
        except ValueError:
            continue
    return {}


def drive(plan, runner=run_command, env=None):
    env = env or os.environ.copy()
    run_id, done, failed = None, [], None
    for step in plan:
        code, out = runner(step["cmd"](run_id), env)
        res = last_json(out)
        run_id = res.get("run_id") or run_id
        bad = code != 0 or res.get("status") in ("needs review", "failed", "stopped") or bool(res.get("problems") and step["name"] != "research")
        done.append({"name": step["name"], **{k: v for k, v in res.items() if k != "run_id"}})
        print(f"[{step['name']}] {'FAILED' if bad else 'ok'}", file=sys.stderr)
        if bad:
            failed = step["name"]
            break
    return {"run_id": run_id, "done": done if not failed else done[:-1], "failed": failed,
            "failed_detail": done[-1] if failed else None}


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0].startswith("--"):
        print(__doc__, file=sys.stderr)
        sys.exit(2)
    def opt(flag, default):
        return a[a.index(flag) + 1] if flag in a else default
    result = drive(steps(a[0], int(opt("--length", 30)), opt("--platform", "YouTube Shorts"), "--approve" in a))
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(1 if result["failed"] else 0)
