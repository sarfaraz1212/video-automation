#!/usr/bin/env python3
"""Orchestrator for the video steps (PIPELINE.md sections 5 and 6).

  python make_video.py "<topic>" [--until draft]        start (or resume) a run for a topic
  python make_video.py --run <id> [--until draft]       resume a run: steps in steps_done are skipped
  python make_video.py --run <id> --revise "<notes>"    apply review notes, then redo the checks and QA
  python make_video.py --run <id> --render              final 1080x1920 render of an approved draft

n8n passes free text as --topic-b64=<base64> and --notes-b64=<base64>, so quotes or & in a topic never
reach cmd.exe. Each run lives in runs/<id>/ with state.json (PIPELINE.md 7.1). Each step calls its own
script or Claude skill; when that does not exist yet the run stops and says
"step <n> <name> not built yet". One JSON object is printed on stdout and the exit code is 0, so the
workflow reads "ok" instead of failing.
"""
import argparse
import base64
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(os.environ.get("VIDEO_PIPELINE_DIR") or Path(__file__).resolve().parent)
RUNS = ROOT / "runs"
HF_HOME = os.environ.get("HF_HOME") or str(Path(ROOT.anchor) / "hf-cache")
STEP_TIMEOUT = 3 * 3600


class Stop(Exception):
    """The run cannot go further; the message goes into state.json."""

    def __init__(self, message, status="stopped"):
        super().__init__(message)
        self.status = status


def fwd(p):
    return str(p).replace("\\", "/")


def slugify(topic):
    s = re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")[:40].strip("-")
    if not s:  # a topic written only in Devanagari
        s = "video-" + hashlib.sha1(topic.encode("utf-8")).hexdigest()[:6]
    return s


# ── state ─────────────────────────────────────────────────────────────────
def state_path(run_id):
    return RUNS / run_id / "state.json"


def load(run_id):
    return json.loads(state_path(run_id).read_text(encoding="utf-8"))


def save(st):
    st["updated"] = datetime.datetime.now().isoformat(timespec="seconds")
    p = state_path(st["id"])
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(st, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, p)


def new_run(topic):
    """Today's run for this topic: resumed when it is unfinished, otherwise a new folder."""
    base = f"{datetime.date.today():%Y-%m-%d}-{slugify(topic)}"
    run_id, n = base, 1
    while state_path(run_id).exists():
        st = load(run_id)
        if st["topic"] == topic and st["status"] != "done":
            return st
        n += 1
        run_id = f"{base}-{n}"
    st = {"id": run_id, "topic": topic, "steps_done": [], "sessions": {}, "flags": {},
          "redo_rounds": {"audio": 0, "qa": 0}, "open_issues": [], "status": "in_progress", "message": ""}
    save(st)
    return st


# ── running one command ───────────────────────────────────────────────────
def call(st, label, cmd):
    """Run a command in the pipeline folder; its output goes to runs/<id>/logs/<label>.log."""
    logs = RUNS / st["id"] / "logs"
    logs.mkdir(parents=True, exist_ok=True)
    try:
        p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace",
                           stdin=subprocess.DEVNULL, timeout=STEP_TIMEOUT)
    except FileNotFoundError:
        raise Stop(f"{label}: {cmd[0]} not found", "failed")
    except subprocess.TimeoutExpired:
        raise Stop(f"{label}: timed out", "failed")
    with open(logs / f"{label}.log", "a", encoding="utf-8") as f:
        f.write(f"$ {subprocess.list2cmdline(cmd)}\n{p.stdout}\n{p.stderr}\n[exit {p.returncode}]\n")
    if p.returncode != 0:
        raise Stop(f"{label} failed (exit {p.returncode}); see runs/{st['id']}/logs/{label}.log", "failed")
    return p.stdout


def ml_container(st, label, script, *args):
    return call(st, label, ["docker", "run", "--rm", "--gpus", "all", "--add-host", "host.docker.internal:host-gateway",
                            "-v", f"{fwd(ROOT)}:/work", "-v", f"{fwd(HF_HOME)}:/models/hf", "-w", "/work",
                            "vp-ml:local", "python", script, *args])


def claude(st, label, args):
    exe = shutil.which("claude") or str(Path.home() / ".local" / "bin" / "claude.exe")
    out = call(st, label, [exe, *args, "--output-format", "json"])
    try:
        d = json.loads(out)
    except json.JSONDecodeError:
        raise Stop(f"{label}: Claude did not return JSON; see runs/{st['id']}/logs/{label}.log", "failed")
    if d.get("is_error"):
        raise Stop(f"{label}: Claude reported an error: {str(d.get('result'))[:200]}", "failed")
    return d


def git_bash():
    for p in (os.environ.get("VP_BASH"), Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Git" / "bin" / "bash.exe",
              Path(ROOT.anchor) / "Git" / "bin" / "bash.exe"):
        if p and Path(p).exists():
            return str(p)
    raise Stop("Git Bash not found", "failed")


# ── the steps (PIPELINE.md 6.0) ───────────────────────────────────────────
def step_research(st):
    ml_container(st, "research", "scripts/research.py", st["topic"], f"runs/{st['id']}")


def step_script(st):
    d = claude(st, "script", ["-p", f"/scriptwriter runs/{st['id']}"])
    st["sessions"]["script"] = d.get("session_id")


def step_voice(st):
    claude(st, "voice", ["--chrome", "-p", f"/elevenlabs-voice runs/{st['id']}"])


def step_audio_check(st):
    ml_container(st, "audio_check", "scripts/check_audio.py", f"runs/{st['id']}")


def step_build(st):
    d = claude(st, "build", ["-p", f"/scene-builder runs/{st['id']}"])
    st["sessions"]["build"] = d.get("session_id")


def step_qa(st):
    call(st, "qa", [git_bash(), "scripts/qa.sh", f"runs/{st['id']}"])
    report = RUNS / st["id"] / "qa" / "report.json"
    if report.exists() and json.loads(report.read_text(encoding="utf-8")).get("flagged"):
        claude(st, "qa_review", ["-p", f"/video-qa runs/{st['id']}"])
    if not (RUNS / st["id"] / "draft.mp4").exists():
        raise Stop("qa finished without draft.mp4", "failed")


def skill(name):
    return f".claude/skills/{name}/SKILL.md"


STEPS = [  # number, key, name, files it needs, function
    (1, "research", "research", ["scripts/research.py", "scripts/rank.py"], step_research),
    (2, "script", "script", [skill("scriptwriter")], step_script),
    (3, "voice", "voice", [skill("elevenlabs-voice")], step_voice),
    (4, "audio_check", "audio check", ["scripts/check_audio.py"], step_audio_check),
    (5, "build", "assets and build", [skill("scene-builder")], step_build),
    (6, "qa", "QA", ["scripts/qa.sh"], step_qa),
]


def require(number, name, files):
    missing = [f for f in files if not (ROOT / f).exists()]
    if missing:
        raise Stop(f"step {number} {name} not built yet")


def run_until(st, until):
    keys = [s[1] for s in STEPS]
    last = len(keys) - 1 if until == "draft" else keys.index(until)
    for number, key, name, files, fn in STEPS[: last + 1]:
        if key in st["steps_done"]:
            continue
        st.update(status="in_progress", message=f"running step {number} {name}")
        save(st)
        require(number, name, files)
        fn(st)
        st["steps_done"].append(key)
        save(st)
    if "qa" in st["steps_done"]:
        st.update(status="waiting_review", message="draft ready for review")
    else:
        st.update(status="in_progress", message=f"stopped after {until} as asked")


def revise(st, notes):
    if not notes.strip():
        raise Stop("revise: no revision notes were given", "waiting_review")
    require(5, "assets and build", [skill("scene-builder")])
    session = st["sessions"].get("build")
    if not session:
        raise Stop("revise: this run has no build session yet (run it to a draft first)")
    claude(st, "revise", ["--resume", session, "-p", notes])
    st["flags"]["revisions"] = st["flags"].get("revisions", 0) + 1
    st["steps_done"] = [k for k in st["steps_done"] if k != "qa"]
    save(st)
    run_until(st, "draft")  # 5.4 to 6 again


def render(st):
    if "qa" not in st["steps_done"] or not (RUNS / st["id"] / "draft.mp4").exists():
        raise Stop("step 7 review and render: there is no finished draft to render")
    require(7, "review and render", [f"runs/{st['id']}/index.html"])
    work = f"/work/runs/{st['id']}"
    call(st, "render", ["docker", "exec", "-w", work, "vp-hyperframes", "hyperframes", "render", "-o", "final.mp4", "."])
    final = RUNS / st["id"] / "final.mp4"
    if not final.exists():
        raise Stop("render finished without final.mp4", "failed")
    st["steps_done"].append("render")
    st.update(status="done", message=f"final render: {fwd(final)}")


def decode(b64):
    return base64.b64decode(b64).decode("utf-8")


def report(st, ok):
    draft = RUNS / st["id"] / "draft.mp4" if st.get("id") else None
    return {"ok": ok, "id": st.get("id", ""), "topic": st.get("topic", ""), "status": st["status"],
            "message": st["message"], "steps_done": st.get("steps_done", []),
            "open_issues": st.get("open_issues", []),
            "run_dir": fwd(RUNS / st["id"]) if st.get("id") else "",
            "draft": fwd(draft) if draft and draft.exists() else ""}


def main(argv=None):
    ap = argparse.ArgumentParser(description="Run the video steps for one topic.")
    ap.add_argument("topic", nargs="?")
    ap.add_argument("--topic-b64")
    ap.add_argument("--run", help="id of an existing run (folder name under runs/)")
    ap.add_argument("--until", choices=["draft"] + [s[1] for s in STEPS], default="draft")
    ap.add_argument("--revise", metavar="NOTES")
    ap.add_argument("--notes-b64")
    ap.add_argument("--render", action="store_true")
    a = ap.parse_args(argv)
    sys.stdout.reconfigure(encoding="utf-8")

    st = {"status": "failed", "message": ""}
    try:
        topic = decode(a.topic_b64) if a.topic_b64 is not None else a.topic
        notes = decode(a.notes_b64) if a.notes_b64 is not None else a.revise
        if a.run:
            if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", a.run) or not state_path(a.run).exists():
                raise Stop(f"no run called {a.run}", "failed")
            st = load(a.run)
        else:
            if notes is not None or a.render:
                raise Stop("--revise and --render need --run <id>", "failed")
            if not (topic or "").strip():
                raise Stop("no topic given", "failed")
            st = new_run(topic.strip())
        if notes is not None:
            revise(st, notes)
        elif a.render:
            render(st)
        else:
            run_until(st, a.until)
        ok = True
    except Stop as e:
        st.update(status=e.status, message=str(e))
        ok = False
    except Exception as e:  # keep the workflow readable: record what broke
        st.update(status="failed", message=f"{type(e).__name__}: {e}")
        ok = False
    if st.get("id"):
        save(st)
    print(json.dumps(report(st, ok), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
