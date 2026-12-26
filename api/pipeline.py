"""What the admin panel reads about a video's pipeline run.

The real pipeline (n8n, the Python agents under n8n/scripts, the kit renderer) runs on the Windows PC and is not connected to
this API yet. Nothing here plays or fakes a run: the page shows only what is in D1 (run_steps, run_videos, run_research,
sources, facts, the run's stage and status). Starting, continuing, stopping and approving need the real pipeline, so they
raise NotConnected until it is wired in; the route turns that into a plain 503.

When the real pipeline is connected, start(), continue_run(), kill() and approve() become calls to n8n (start the workflow,
stop the execution, send the approval). The endpoints and the page read only what is in D1 and do not change.

Run statuses:  ok (saved, never started) | running | done | failed | killed | interrupted
Step statuses: pending | running | waiting (for you) | paused (usage limit) | done | failed | killed | interrupted

Several platforms with different lengths make several videos, one per distinct length (platforms of the same length share one
video). The longest is the master; each video keeps its script in run_videos (brief.videos_for names them).
"""
from __future__ import annotations

import json
from datetime import datetime

import bridge
from brief import make_summary, videos_for
from store import get_facts, get_run, get_sources

TERMINAL = ("done", "failed", "killed", "interrupted")
WORDS_PER_SECOND = 2.45   # the figure the real script writer aims for (n8n/scripts/script_agent.py VOICE_WPS)
VOICE_WPS = {"elevenlabs": 2.45, "scratch": 2.1}

# name shown, id the Claude CLI is given (VP_CLAUDE_MODEL)
MODELS = {
    "sonnet": ("Claude Sonnet 5.6", "claude-sonnet-5-6"),
    "opus": ("Claude Opus 5.6", "claude-opus-5-6"),
}


class NotConnected(RuntimeError):
    """The real pipeline is not connected to this API yet."""


def start(db, run_id: str) -> str:
    """Fire the real pipeline through n8n (see bridge.py): "started", or "queued" while another video has the turn."""
    if not bridge.enabled():
        raise NotConnected("the pipeline is not connected yet")
    try:
        return bridge.start(db, get_run(db, run_id))
    except bridge.NotStarted as e:
        raise NotConnected(str(e))


def restart(db, run_id: str) -> str:
    """Start over from the first step; the old run folder is kept in runs/_old (see bridge.restart)."""
    if not bridge.enabled():
        raise NotConnected("the pipeline is not connected yet")
    try:
        return bridge.restart(db, get_run(db, run_id))
    except bridge.NotStarted as e:
        raise NotConnected(str(e))


def continue_run(db, run_id: str) -> None:
    """Carry a stopped or stuck run on from where it left off (see bridge.resume)."""
    if not bridge.enabled():
        raise NotConnected("the pipeline is not connected yet")
    run = get_run(db, run_id)
    run["stalled"] = bridge.is_stalled(db, run_id)
    try:
        bridge.resume(db, run)
    except bridge.NotStarted as e:
        raise NotConnected(str(e))


def kill(db, run_id: str) -> bool:
    """Stop the run's agents now (see bridge.kill). Continue carries on from what they had saved."""
    if not bridge.enabled():
        raise NotConnected("the pipeline is not connected yet")
    return bridge.kill(db, get_run(db, run_id))


def approve(db, run_id: str, edited: dict | None = None, video: str | None = None) -> None:
    raise NotConnected("the pipeline is not connected yet")


# ---------------------------------------------------------------- scripts kept in D1

def words(script: dict) -> int:
    return len((script["hooks"][script["pick"]]["text"] + " " + " ".join(script["paragraphs"])).split())


def get_script(db, run_id: str, video: str | None = None) -> dict | None:
    """The script of one video: the master when `video` is left out, otherwise the video with that key (its length in seconds)."""
    run = get_run(db, run_id) or {}
    vids = videos_for(run)
    meta = next((v for v in vids if v["key"] == video), None) if video else (vids[0] if vids else None)
    if meta is None:
        return None
    rows = db.query("SELECT * FROM run_videos WHERE run_id = ? AND key = ?", [run_id, meta["key"]])
    if not rows:
        return None
    script = json.loads(rows[0]["script_json"])
    return {
        "script": script,
        "approved": bool(rows[0]["approved"]),
        "editable": False,
        "video": meta["key"],
        "role": meta["role"],
        "status": rows[0]["status"],
        "length_s": meta["length_s"],
        "platforms": meta["platforms"],
        "target_words": round(meta["length_s"] * VOICE_WPS.get(run.get("voice") or "elevenlabs", WORDS_PER_SECOND)) or None,
        "words": words(script),
    }


# ---------------------------------------------------------------- research kept in D1

def get_research(db, run_id: str) -> dict | None:
    rows = db.query("SELECT * FROM run_research WHERE run_id = ?", [run_id])
    if not rows:
        return None
    return {
        "dossier": rows[0]["dossier"], "length_s": rows[0]["length_s"],
        "open_questions": json.loads(rows[0].get("open_questions_json") or "[]"),
        "sources": get_sources(db, run_id), "facts": get_facts(db, run_id),
    }


# ---------------------------------------------------------------- what the page shows

def _span(start: str, end: str | None) -> int:
    """Whole seconds between two of our timestamps; `end` None means now."""
    a = datetime.fromisoformat(start)
    b = datetime.fromisoformat(end) if end else datetime.now()
    return max(0, int((b - a).total_seconds()))


def _wait_left(until: str | None) -> int:
    """Seconds still to wait on a usage-limit pause."""
    if not until:
        return 0
    return max(0, int((datetime.fromisoformat(until) - datetime.now()).total_seconds()))


def snapshot(db, run_id: str) -> dict | None:
    """Everything the page needs: the run, its steps with their items, and times. All of it is read from D1."""
    run = get_run(db, run_id)
    if run is None:
        return None
    rows = db.query("SELECT * FROM run_steps WHERE run_id = ? ORDER BY n", [run_id])
    steps = [
        {
            "n": r["n"], "key": r["key"], "label": r["label"], "blurb": r["blurb"], "status": r["status"], "note": r["note"],
            "started": r["started"], "finished": r["finished"], "items": json.loads(r["items_json"] or "[]"),
            "wait_s": _wait_left(r.get("until")),
            "seconds": _span(r["started"], r["finished"]) if r["started"] and r["finished"] else None,
        }
        for r in rows
    ]
    folder = bridge.pipeline_dir() / "runs" / run_id
    learned = bridge.learned_typical(db)
    for x in steps:
        elapsed = _span(x["started"], datetime.now().isoformat(timespec="seconds")) if x["started"] and x["status"] != "pending" else 0
        x["progress"], x["eta_s"] = bridge.progress(folder, x["key"], x["status"], elapsed, x["wait_s"], learned)
    started = next((s["started"] for s in steps if s["started"]), None)
    finished = max((s["finished"] for s in steps if s["finished"]), default=None) if run["status"] in TERMINAL else None
    model = run.get("model") or "sonnet"
    saved = {r["key"]: r["status"] for r in db.query("SELECT key, status FROM run_videos WHERE run_id = ?", [run_id])}
    videos = [{**v, "status": saved.get(v["key"], "pending")} for v in videos_for(run)]
    unfinished = next((x for x in steps if x["status"] != "done"), None)
    stopped = run["status"] in ("failed", "killed", "interrupted") or (run["status"] == "running" and bridge.is_stalled(db, run_id))
    can_continue = bool(bridge.enabled() and steps and unfinished and (stopped or run["status"] == "ok") and (unfinished["status"] != "waiting" or unfinished["key"] == "voice"))   # a take is optional: Continue makes the voice itself
    resume_from = unfinished["key"] if can_continue and unfinished else None
    return {
        "connected": bridge.enabled(),
        "can_continue": can_continue,
        "resume_from": resume_from,
        "run_id": run_id, "topic": run.get("topic"), "status": "interrupted" if stopped and run["status"] == "running" else run["status"], "stage": run["stage"],
        "videos": videos, "summary": make_summary(videos),
        "model": model, "model_name": MODELS.get(model, MODELS["sonnet"])[0],
        "platforms": run.get("platforms") or [], "platform_lengths": run.get("platform_lengths") or {},
        "started": started, "finished": finished,
        "elapsed_s": _span(started, finished) if started else 0, "steps": steps,
        "eta_s": None if run["status"] in TERMINAL else sum(x["eta_s"] or 0 for x in steps),
    }
