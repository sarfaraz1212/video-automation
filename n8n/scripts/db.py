#!/usr/bin/env python3
"""The run database: one SQLite file (pipeline/runs.db, or env VP_DB) that lists every video and what was found for it.

Python's built-in sqlite3, nothing to install. The files in pipeline/runs/<id>/ stay the source of truth for the
big text (raw pages, transcripts, the dossier, the script); the database holds the record of each video, its
sources, the facts Qwen read from them, and a log of stages, so the GUI can list and search without opening folders.

Tables: runs, sources, facts, artifacts, events.
"""
import datetime
import json
import os
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY, created TEXT, topic TEXT, refs_json TEXT, length_s INTEGER, platform TEXT, ratio TEXT,
  width INTEGER, height INTEGER, voice TEXT, stage TEXT, status TEXT, folder TEXT, warnings_json TEXT);
CREATE TABLE IF NOT EXISTS sources (
  run_id TEXT, n INTEGER, kind TEXT, url TEXT, title TEXT, credibility TEXT, reason TEXT, file TEXT, chars INTEGER,
  user_reference INTEGER, error TEXT, method TEXT, open_questions_json TEXT, PRIMARY KEY (run_id, n));
CREATE TABLE IF NOT EXISTS facts (
  run_id TEXT, source_n INTEGER, claim TEXT, date TEXT, people TEXT, place TEXT);
CREATE TABLE IF NOT EXISTS artifacts (
  run_id TEXT, kind TEXT, path TEXT, created TEXT, PRIMARY KEY (run_id, kind));
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT, ts TEXT, stage TEXT, message TEXT);
"""


# ---------- loose model output -> plain types ----------
def as_text(v):
    """Any value the model might give for a text field -> one plain string (lists joined with ", ", None -> "")."""
    if v is None:
        return ""
    if isinstance(v, str):
        return v.strip()
    if isinstance(v, (list, tuple, set)):
        return ", ".join(t for t in (as_text(x) for x in v) if t)
    if isinstance(v, dict):
        return ", ".join(t for t in (as_text(x) for x in v.values()) if t)
    return str(v).strip()


def as_text_list(v):
    """A person list from the model: a string becomes one item, non-strings become strings, empties are dropped."""
    if v is None:
        return []
    if isinstance(v, (list, tuple, set)):
        out = []
        for x in v:
            out += as_text_list(x)
        return out
    t = as_text(v)
    return [t] if t else []


def clean_fact(f):
    """One digest fact with date, place and claim as strings and people as a list of strings."""
    if not isinstance(f, dict):
        f = {"claim": f}
    out = {"claim": as_text(f.get("claim")), "date": as_text(f.get("date")),
           "people": as_text_list(f.get("people")), "place": as_text(f.get("place"))}
    if f.get("status"):   # research_agent.grade() marks how well a fact is sourced
        out["status"] = as_text(f["status"])
    return out


def clean_digest(d):
    """A whole digest in safe shape: {"facts": [clean facts], "open_questions": [strings]}."""
    if not isinstance(d, dict):
        d = {}
    facts = d.get("facts")
    facts = [clean_fact(f) for f in facts if f is not None] if isinstance(facts, (list, tuple)) else []
    return {"facts": facts, "open_questions": as_text_list(d.get("open_questions"))}


def default_path():
    if os.environ.get("VP_DB"):
        return Path(os.environ["VP_DB"])
    import vp_common
    return vp_common.PIPE / "runs.db"


def connect(path=None):
    p = Path(path) if path else default_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p, timeout=30)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    return con


def _now():
    return datetime.datetime.now().isoformat(timespec="seconds")


def upsert_run(con, brief):
    with con:
        con.execute(
            "INSERT INTO runs (id, created, topic, refs_json, length_s, platform, ratio, width, height, voice, stage, status, folder, warnings_json)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
            " ON CONFLICT(id) DO UPDATE SET topic=excluded.topic, refs_json=excluded.refs_json, length_s=excluded.length_s,"
            " platform=excluded.platform, ratio=excluded.ratio, width=excluded.width, height=excluded.height, voice=excluded.voice,"
            " folder=excluded.folder, warnings_json=excluded.warnings_json",
            (brief["run_id"], brief.get("created") or _now(), brief.get("topic"), json.dumps(brief.get("references", []), ensure_ascii=False),
             brief.get("length_s"), brief.get("platform"), brief.get("ratio"), brief.get("width"), brief.get("height"), brief.get("voice"),
             "brief saved", "ok", brief.get("folder"), json.dumps(brief.get("warnings", []), ensure_ascii=False)))
        if not con.execute("SELECT 1 FROM events WHERE run_id=?", (brief["run_id"],)).fetchone():
            con.execute("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)",
                        (brief["run_id"], _now(), "brief saved", brief.get("topic")))


def set_stage(con, run_id, stage, status="ok", message=""):
    with con:
        con.execute("UPDATE runs SET stage=?, status=? WHERE id=?", (stage, status, run_id))
        con.execute("INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)", (run_id, _now(), stage, message))
    _usage_checkpoint(con, run_id, stage)


def _usage_checkpoint(con, run_id, stage):
    """At the stages scripts/plan_usage.py names (start, middle, near the end), note Claude's usage in the run folder and start
    the watcher when it is high. Never raises: the pipeline carries on whatever happens here."""
    try:
        import importlib.util

        path = Path(__file__).resolve().parents[2] / "scripts" / "plan_usage.py"
        spec = importlib.util.spec_from_file_location("plan_usage", path)
        plan_usage = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(plan_usage)
        if stage not in plan_usage.POINTS:
            return
        row = con.execute("SELECT folder FROM runs WHERE id=?", (run_id,)).fetchone()
        if row and row[0] and Path(row[0]).is_dir():
            plan_usage.on_stage(run_id, stage, Path(row[0]))
    except Exception as e:
        print(f"usage checkpoint skipped: {e}", file=sys.stderr)


def clear_stopped(con, run_id):
    """A stopped run that is started again: back to 'ok', so the panel stops showing the old error."""
    row = con.execute("SELECT stage, status FROM runs WHERE id=?", (run_id,)).fetchone()
    if row and row[1] == "stopped":
        set_stage(con, run_id, row[0], "ok", "resumed")


def mark_stopped(run_id, why):
    """An agent stopped with an error: keep the stage it reached, status 'stopped', the reason as the last event (the panel shows it). Never raises."""
    try:
        con = connect()
        try:
            row = con.execute("SELECT stage FROM runs WHERE id=?", (run_id,)).fetchone()
            if row:
                set_stage(con, run_id, row[0], "stopped", str(why)[:600])
        finally:
            con.close()
    except Exception:
        pass


def _run(row):
    d = dict(row)
    d["references"] = json.loads(d.pop("refs_json") or "[]")
    d["warnings"] = json.loads(d.pop("warnings_json") or "[]")
    return d


def get_run(con, run_id):
    row = con.execute("SELECT * FROM runs WHERE id=?", (run_id,)).fetchone()
    return _run(row) if row else None


def list_runs(con):
    return [_run(r) for r in con.execute("SELECT * FROM runs ORDER BY created DESC")]


def save_sources(con, run_id, sources):
    """Replace the sources and facts of a run (saving twice never doubles them)."""
    with con:
        con.execute("DELETE FROM sources WHERE run_id=?", (run_id,))
        con.execute("DELETE FROM facts WHERE run_id=?", (run_id,))
        for s in sources:
            d = clean_digest(s.get("digest"))
            con.execute(
                "INSERT INTO sources VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (run_id, s["n"], s.get("kind"), s.get("url"), s.get("title"), s.get("credibility"), s.get("reason"), s.get("file"),
                 s.get("chars"), 1 if s.get("user_reference") else 0, s.get("error"), s.get("method"),
                 json.dumps(d["open_questions"], ensure_ascii=False)))
            for f in d["facts"]:
                con.execute("INSERT INTO facts VALUES (?,?,?,?,?,?)",
                            (run_id, s["n"], f["claim"], f["date"], ", ".join(f["people"]), f["place"]))


def get_sources(con, run_id):
    out = []
    for r in con.execute("SELECT * FROM sources WHERE run_id=? ORDER BY n", (run_id,)):
        d = dict(r)
        d["user_reference"] = bool(d["user_reference"])
        d["open_questions"] = json.loads(d.pop("open_questions_json") or "[]")
        out.append(d)
    return out


def get_facts(con, run_id):
    return [dict(r) for r in con.execute("SELECT * FROM facts WHERE run_id=? ORDER BY source_n, rowid", (run_id,))]


def add_artifact(con, run_id, kind, path):
    """One artifact per kind per run (a newer script replaces the older entry; the old file stays on disk)."""
    with con:
        con.execute("INSERT INTO artifacts VALUES (?,?,?,?) ON CONFLICT(run_id, kind) DO UPDATE SET path=excluded.path, created=excluded.created",
                    (run_id, kind, path, _now()))


def get_artifacts(con, run_id):
    return [dict(r) for r in con.execute("SELECT * FROM artifacts WHERE run_id=? ORDER BY created, kind", (run_id,))]


def get_events(con, run_id):
    return [dict(r) for r in con.execute("SELECT * FROM events WHERE run_id=? ORDER BY id", (run_id,))]
