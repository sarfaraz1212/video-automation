"""The interview after research: Opus asks about the story and the look in rounds, the user answers in the panel.

The files live in the run folder (n8n/scripts/interview_agent.py writes the questions, this writes the answers):
  docs/interview/round-NN.json          {"questions": [{"n", "title", "question", "recommended"}], "done"}
  docs/interview/round-NN.answers.json  {"answers": {"1": "yes", ...}}
  docs/SPEC.md                          the spec the interview ends with
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from fastapi import HTTPException


def run_dir(run_id: str) -> Path:
    import bridge

    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id).resolve()
    if folder.parent != runs or not folder.is_dir():
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    return folder


def _rounds(folder: Path) -> list[dict]:
    out = []
    for f in sorted((folder / "docs" / "interview").glob("round-[0-9][0-9].json")):
        n = int(f.stem.split("-")[1])
        a = f.with_name(f"round-{n:02d}.answers.json")
        try:
            body = json.loads(f.read_text(encoding="utf-8"))
            answers = json.loads(a.read_text(encoding="utf-8")).get("answers") if a.is_file() else None
        except (OSError, ValueError):
            continue
        out.append({"n": n, "questions": body.get("questions") or [], "done": bool(body.get("done")), "answers": answers})
    return out


def waiting(folder: Path) -> bool:
    """The last round has questions and no answers yet, and there is no spec."""
    if (folder / "docs" / "SPEC.md").is_file():
        return False
    rounds = _rounds(folder)
    return bool(rounds) and not rounds[-1]["done"] and bool(rounds[-1]["questions"]) and rounds[-1]["answers"] is None


def listing(run_id: str) -> dict:
    """{rounds: [...], waiting, spec: the SPEC.md text or ""}"""
    folder = run_dir(run_id)
    spec = folder / "docs" / "SPEC.md"
    return {"rounds": _rounds(folder), "waiting": waiting(folder), "spec": spec.read_text(encoding="utf-8") if spec.is_file() else ""}


def save(run_id: str, answers: dict) -> int:
    """Answers to the round that waits; returns its number. An empty answer accepts the recommendation."""
    folder = run_dir(run_id)
    if not waiting(folder):
        raise HTTPException(status_code=409, detail="No round is waiting for answers.")
    last = _rounds(folder)[-1]
    asked = {str(q.get("n")) for q in last["questions"]}
    if not isinstance(answers, dict) or not set(map(str, answers)) <= asked or any(not isinstance(v, str) or len(v) > 4000 for v in answers.values()):
        raise HTTPException(status_code=422, detail="Answer the questions of the waiting round, in words (at most 4000 characters each).")
    clean = {k: re.sub(r"\s+\n", "\n", str(answers.get(k, ""))).strip() for k in sorted(asked)}
    f = folder / "docs" / "interview" / f"round-{last['n']:02d}.answers.json"
    f.write_text(json.dumps({"answers": clean}, ensure_ascii=False, indent=1), encoding="utf-8")
    return last["n"]
