#!/usr/bin/env python3
"""Interview agent: after research, Opus asks Razz about the story and the look in rounds; his answers become docs/SPEC.md.

Usage: interview_agent.py <run id>

One Claude session, resumed every round (claude_cli.run(resume=...)), so it keeps its design tree and the whole conversation.
Between rounds no process runs and no Claude lock is held: the run waits (exit 3) until the panel saves the answers and continues it.
  docs/interview/session.json          {"session_id"}
  docs/interview/round-NN.json         the questions (written by Claude)
  docs/interview/round-NN.answers.json {"answers": {"1": "yes", ...}} (written by the API)
  docs/SPEC.md                         the spec: when it exists this step is done
The prompt is agents/interviewer.md.
"""
import json
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import claude_cli
import db
import fact_picks
import spec
import vp_common as vp

ROOT = Path(__file__).resolve().parents[2]
MODEL = "claude-opus-5-6"


class Waiting(RuntimeError):
    """The run waits for the user (fact picks or interview answers); exit 3 stops n8n here."""


def folder(run_dir):
    return Path(run_dir) / "docs" / "interview"


def rounds(run_dir):
    """[(n, questions dict, answers dict or None)] in order."""
    out = []
    for f in sorted(folder(run_dir).glob("round-[0-9][0-9].json")):
        n = int(f.stem.split("-")[1])
        a = f.with_name(f"round-{n:02d}.answers.json")
        out.append((n, json.loads(f.read_text(encoding="utf-8")), json.loads(a.read_text(encoding="utf-8")).get("answers", {}) if a.is_file() else None))
    return out


def waiting_for_answers(run_dir):
    """The last round has questions and no answers yet (the API and the bridge use this too)."""
    if spec.path(run_dir).is_file():
        return False
    try:
        got = rounds(run_dir)
    except (OSError, ValueError):
        return False
    return bool(got) and not got[-1][1].get("done") and bool(got[-1][1].get("questions")) and got[-1][2] is None


def answers_message(n, questions, answers):
    lines = [f"Answers to round {n:02d}:"]
    for q in questions.get("questions", []):
        said = str(answers.get(str(q["n"])) or "").strip()
        if not said or said.lower() in ("y", "yes", "ok"):
            lines.append(f"Q{q['n']}: yes (accepted: {q.get('recommended', '')})")
        else:
            lines.append(f"Q{q['n']}: {said}")
    lines.append("Recompute the frontier and write the next round file, then reply ROUND.")
    return "\n".join(lines)


def first_prompt(brief, run_dir):
    prompts = ROOT / "prompts"
    told = "\n".join(f"- {k}: {brief.get(k)}" for k in ("topic", "length_s", "platform", "voice") if brief.get(k))
    fill = {"brief": told + "\n- links: " + (", ".join(brief.get("references") or []) or "none"), "run_dir": Path(run_dir).as_posix(),
            "channel": (prompts / "style" / "channel-decisions.md").as_posix(), "reference": (ROOT / "kit" / "REFERENCE.md").as_posix(),
            "library": (prompts / "library" / "LIBRARY.md").as_posix(), "style": (prompts / "style" / "style.md").as_posix()}
    text = (ROOT / "agents" / "interviewer.md").read_text(encoding="utf-8")
    for k, v in fill.items():
        text = text.replace("{{" + k + "}}", v)
    return text + "\n\nStart: read what is listed, then write docs/interview/round-01.json and reply ROUND."


def call(prompt, run_dir, session=None):
    effort = json.loads((Path(run_dir) / "brief.json").read_text(encoding="utf-8")).get("effort") or "high"
    r = claude_cli.run(prompt, role="writer", cwd=run_dir, tools=["Read,Write,Edit,Glob,Grep"], add_dirs=[ROOT / "prompts", ROOT / "kit"],
                       permission_mode="acceptEdits", timeout=1800, label=f"interview {Path(run_dir).name}", model=MODEL, effort=effort, resume=session)
    sid = r.get("session_id") or session
    if sid:
        folder(run_dir).mkdir(parents=True, exist_ok=True)
        (folder(run_dir) / "session.json").write_text(json.dumps({"session_id": sid}), encoding="utf-8")
    return sid


def _stage(run_id, stage, note):
    con = db.connect()
    try:
        db.set_stage(con, run_id, stage, "ok", note)
    finally:
        con.close()


def run(run_id):
    run_dir = vp.PIPE / "runs" / run_id
    if spec.path(run_dir).is_file():
        return {"run_id": run_id, "status": "already written"}
    if (run_dir / "script" / "narration.txt").is_file():   # a run from before the interview existed: its script needs no spec
        return {"run_id": run_id, "status": "skipped: the script was written before the interview existed"}
    if fact_picks.unpicked(run_dir):   # the interview starts from settled facts
        raise Waiting(f"{len(fact_picks.unpicked(run_dir))} facts disagree between the video and the sources; pick them in the panel")
    brief = json.loads((run_dir / "brief.json").read_text(encoding="utf-8"))
    con = db.connect()
    try:
        db.clear_stopped(con, run_id)
    finally:
        con.close()
    f = folder(run_dir) / "session.json"
    session = json.loads(f.read_text(encoding="utf-8")).get("session_id") if f.is_file() else None
    got = rounds(run_dir)
    if got and not got[-1][1].get("done"):
        n, questions, answers = got[-1]
        if answers is None:
            raise Waiting(f"round {n} waits for your answers in the panel")
        if not session:
            raise RuntimeError("the interview's Claude session is not recorded (docs/interview/session.json)")
        _stage(run_id, "interviewing", f"Claude reads your answers to round {n}")
        call(answers_message(n, questions, answers), run_dir, session)
        if len(rounds(run_dir)) == len(got):
            raise RuntimeError(f"the interviewer did not write round {n + 1}")
    elif not got:
        _stage(run_id, "interviewing", "Claude reads the research and writes the first questions")
        session = call(first_prompt(brief, run_dir), run_dir)
        if not rounds(run_dir):
            raise RuntimeError("the interviewer did not write round 01")
    got = rounds(run_dir)
    if not got[-1][1].get("done"):
        _stage(run_id, "interviewing", f"Round {got[-1][0]}: waiting for your answers")
        raise Waiting(f"round {got[-1][0]} waits for your answers in the panel")
    call(f"Razz confirmed: write the spec now (today is {date.today().isoformat()}).", run_dir, session)
    if not spec.path(run_dir).is_file():
        raise RuntimeError("the interviewer did not write docs/SPEC.md")
    _stage(run_id, "spec written", f"{len(spec.spec_text(run_dir).split())} words (docs/SPEC.md)")
    return {"run_id": run_id, "status": "spec written", "rounds": len(got) - 1, "spec": str(spec.path(run_dir))}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("usage: interview_agent.py <run id>", file=sys.stderr)
        sys.exit(2)
    try:
        print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
    except Waiting as e:
        print(json.dumps({"run_id": sys.argv[1], "status": "waiting", "problems": [str(e)]}, ensure_ascii=False))
        sys.exit(3)
    except Exception as e:   # the panel shows why it stopped
        db.mark_stopped(sys.argv[1], f"interview: {e}")
        raise
