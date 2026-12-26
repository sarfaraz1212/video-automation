"""SQL against D1 or in-memory SQLite. Same shape as n8n/scripts/db.py."""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Protocol

from brief import make_summary, videos_for


class QueryDB(Protocol):
    def query(self, sql: str, params: list | None = None) -> list[dict]: ...


def _now_from(row_created: str | None) -> str:
    return row_created or ""


def decode_run(row: dict) -> dict:
    d = dict(row)
    d["references"] = json.loads(d.pop("refs_json") or "[]")
    d["warnings"] = json.loads(d.pop("warnings_json") or "[]")
    saved = json.loads(d.pop("platforms_json", None) or "[]")
    # rows are {"name", "length_s"}; older rows are plain names and take the run's length
    items = [x if isinstance(x, dict) else {"name": x, "length_s": d.get("length_s")} for x in saved]
    if not items and d.get("platform"):
        items = [{"name": d["platform"], "length_s": d.get("length_s")}]
    d["platforms"] = [x["name"] for x in items]
    d["platform_lengths"] = {x["name"]: x.get("length_s") for x in items}
    d["videos"] = videos_for(d)
    d["summary"] = make_summary(d["videos"])
    return d


def decode_source(row: dict) -> dict:
    d = dict(row)
    d["user_reference"] = bool(d.get("user_reference"))
    d["open_questions"] = json.loads(d.pop("open_questions_json") or "[]")
    return d


def decode_library(row: dict) -> dict:
    d = dict(row)
    d["names"] = json.loads(d.pop("names_json") or "[]")
    d["refs"] = json.loads(d.pop("refs_json") or "[]")
    return d


def list_runs(db: QueryDB, workspace: str = "sikh") -> list[dict]:
    return [decode_run(r) for r in db.query("SELECT * FROM runs WHERE workspace = ? ORDER BY created DESC", [workspace])]


def list_books(db: QueryDB) -> list[dict]:
    return list(db.query("SELECT * FROM books ORDER BY created DESC"))


def get_run(db: QueryDB, run_id: str) -> dict | None:
    rows = db.query("SELECT * FROM runs WHERE id = ?", [run_id])
    return decode_run(rows[0]) if rows else None


# every table that holds rows for one run; usage_log is left alone, it is the record of what the plan was charged
RUN_TABLES = ("sources", "facts", "artifacts", "events", "run_steps", "run_scripts", "run_research", "run_cuts", "run_videos", "publish_drafts", "chapter_videos", "chapter_video_stages")


def delete_run(db: QueryDB, run_id: str) -> bool:
    """Remove a run and everything saved for it. False when there is no such run."""
    if not db.query("SELECT 1 AS ok FROM runs WHERE id = ?", [run_id]):
        return False
    for table in RUN_TABLES:
        db.query(f"DELETE FROM {table} WHERE run_id = ?", [run_id])
    db.query("DELETE FROM runs WHERE id = ?", [run_id])
    return True


def get_sources(db: QueryDB, run_id: str) -> list[dict]:
    return [decode_source(r) for r in db.query("SELECT * FROM sources WHERE run_id = ? ORDER BY n", [run_id])]


def get_facts(db: QueryDB, run_id: str) -> list[dict]:
    return list(db.query("SELECT * FROM facts WHERE run_id = ? ORDER BY source_n, rowid", [run_id]))


def get_events(db: QueryDB, run_id: str) -> list[dict]:
    return list(db.query("SELECT * FROM events WHERE run_id = ? ORDER BY id", [run_id]))


def get_artifacts(db: QueryDB, run_id: str) -> list[dict]:
    return list(db.query("SELECT * FROM artifacts WHERE run_id = ? ORDER BY created, kind", [run_id]))


def short_title(topic: str, limit: int = 70) -> str:
    """A name from the topic: up to the first : | ( or full stop (a comma stays, it often carries the date), cut at a word. shortcut: no AI, edit runs.title to rename."""
    head = re.split(r"\s[|(]|:|\.\s", topic or "")[0].strip()
    return head if len(head) <= limit else head[:limit].rsplit(" ", 1)[0].rstrip(",;-") + "…"


# names for the videos that already existed when `title` was added (the automatic cut was too long or in Punjabi)
TITLES = {
    "20261209-220500-guru-gobind-singh-ji": "Zafarnama letter",
    "20261211-103554-the-10-sikh-gurus-and-their-lives-from-g": "The 10 Sikh Gurus",
    "20261211-zorawar-singh-v6": "Zorawar Singh v6",
    "20261212-121813-nadir-shah-s-loot-of-delhi-in-1739-and-h": "Nadir Shah's loot of Delhi",
}


def upsert_run(db: QueryDB, brief: dict) -> dict:
    refs = json.dumps(brief.get("references", []), ensure_ascii=False)
    warnings = json.dumps(brief.get("warnings", []), ensure_ascii=False)
    names = brief.get("platforms") or ([brief["platform"]] if brief.get("platform") else [])
    lengths = brief.get("platform_lengths") or {}
    platforms = json.dumps(
        [{"name": n, "length_s": lengths.get(n, brief.get("length_s"))} for n in names], ensure_ascii=False
    )
    db.query(
        "INSERT INTO runs (id, created, topic, title, refs_json, length_s, platform, platforms_json, model, effort, ratio, width, height, voice, stage, status, folder, warnings_json, workspace)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
        " ON CONFLICT(id) DO UPDATE SET topic=excluded.topic, title=COALESCE(runs.title, excluded.title), refs_json=excluded.refs_json, length_s=excluded.length_s,"
        " platform=excluded.platform, platforms_json=excluded.platforms_json, model=excluded.model, effort=excluded.effort, ratio=excluded.ratio, width=excluded.width, height=excluded.height, voice=excluded.voice,"
        " folder=excluded.folder, warnings_json=excluded.warnings_json",
        [
            brief["id"],
            brief.get("created"),
            brief.get("topic"),
            brief.get("title") or short_title(brief.get("topic") or ""),
            refs,
            brief.get("length_s"),
            brief.get("platform"),
            platforms,
            brief.get("model") or "sonnet",
            brief.get("effort") or "",
            brief.get("ratio"),
            brief.get("width"),
            brief.get("height"),
            brief.get("voice"),
            brief.get("stage") or "brief saved",
            brief.get("status") or "ok",
            brief.get("folder") or "",
            warnings,
            brief.get("workspace") or "sikh",
        ],
    )
    existing = db.query("SELECT 1 AS ok FROM events WHERE run_id = ?", [brief["id"]])
    if not existing:
        db.query(
            "INSERT INTO events (run_id, ts, stage, message) VALUES (?,?,?,?)",
            [brief["id"], _now_from(brief.get("created")), brief.get("stage") or "brief saved", brief.get("topic") or ""],
        )
    return get_run(db, brief["id"])  # type: ignore[return-value]


def list_library(db: QueryDB, kind: str | None = None) -> list[dict]:
    if kind:
        rows = db.query("SELECT * FROM library_entries WHERE kind = ? ORDER BY title", [kind])
    else:
        rows = db.query("SELECT * FROM library_entries ORDER BY kind, title")
    return [decode_library(r) for r in rows]


def get_library(db: QueryDB, entry_id: str) -> dict | None:
    rows = db.query("SELECT * FROM library_entries WHERE id = ?", [entry_id])
    return decode_library(rows[0]) if rows else None


def upsert_library(db: QueryDB, entry: dict) -> None:
    db.query(
        "INSERT INTO library_entries (id, kind, title, names_json, card, approved_in, refs_json, kit, updated)"
        " VALUES (?,?,?,?,?,?,?,?,?)"
        " ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, title=excluded.title, names_json=excluded.names_json,"
        " card=excluded.card, approved_in=excluded.approved_in, refs_json=excluded.refs_json, kit=excluded.kit,"
        " updated=excluded.updated",
        [
            entry["id"],
            entry.get("kind"),
            entry.get("title"),
            json.dumps(entry.get("names", []), ensure_ascii=False),
            entry.get("card"),
            entry.get("approved_in"),
            json.dumps(entry.get("refs", []), ensure_ascii=False),
            entry.get("kit"),
            entry.get("updated") or "",
        ],
    )


def stats(db: QueryDB, workspace: str = "sikh") -> dict:
    runs = db.query("SELECT COUNT(*) AS n FROM runs WHERE workspace = ?", [workspace])[0]["n"]
    table = {"sikh": "library_entries", "book": "books"}.get(workspace)   # a Workspace's library: Sikh cards, or Books; Space has none
    library = db.query(f"SELECT COUNT(*) AS n FROM {table}")[0]["n"] if table else 0
    stages = db.query("SELECT stage, COUNT(*) AS n FROM runs WHERE workspace = ? GROUP BY stage ORDER BY n DESC", [workspace])
    recent = db.query(
        "SELECT e.run_id, e.ts, e.stage, e.message, r.topic FROM events e"
        " LEFT JOIN runs r ON r.id = e.run_id WHERE COALESCE(r.workspace, 'sikh') = ? ORDER BY e.id DESC LIMIT 8", [workspace]
    )
    return {
        "runs": runs,
        "library": library,
        "by_stage": {row["stage"] or "unknown": row["n"] for row in stages},
        "recent": recent,
    }


def ensure_schema(db: QueryDB) -> None:
    """Create any missing table and add columns that older tables lack. Safe to repeat."""
    schema = (Path(__file__).resolve().parent / "schema.sql").read_text(encoding="utf-8")
    for stmt in schema.split(";"):
        if stmt.strip():
            db.query(stmt.strip())
    have = {r["name"] for r in db.query("PRAGMA table_info(runs)")}
    if "platforms_json" not in have:
        db.query("ALTER TABLE runs ADD COLUMN platforms_json TEXT NOT NULL DEFAULT '[]'")
    if "model" not in have:
        db.query("ALTER TABLE runs ADD COLUMN model TEXT NOT NULL DEFAULT 'sonnet'")
    if "effort" not in have:
        db.query("ALTER TABLE runs ADD COLUMN effort TEXT NOT NULL DEFAULT ''")
    if "workspace" not in have:   # every video made before the Book Animation workspace is Sikh History
        db.query("ALTER TABLE runs ADD COLUMN workspace TEXT NOT NULL DEFAULT 'sikh'")
    if "until" not in {r["name"] for r in db.query("PRAGMA table_info(run_steps)")}:
        db.query("ALTER TABLE run_steps ADD COLUMN until TEXT")
    if "open_questions_json" not in {r["name"] for r in db.query("PRAGMA table_info(run_research)")}:
        db.query("ALTER TABLE run_research ADD COLUMN open_questions_json TEXT NOT NULL DEFAULT '[]'")
    if "title" not in have:
        db.query("ALTER TABLE runs ADD COLUMN title TEXT")
    for r in db.query("SELECT id, topic FROM runs WHERE title IS NULL OR title = ''"):
        db.query("UPDATE runs SET title = ? WHERE id = ?", [TITLES.get(r["id"]) or short_title(r["topic"] or r["id"]), r["id"]])
    migrate_videos(db)


def migrate_videos(db: QueryDB) -> None:
    """Copy scripts saved the old way (run_scripts: the master, run_cuts: the shorter ones) into run_videos, once per video.
    The old tables are left as they were. Safe to repeat: a video already in run_videos is never overwritten."""
    for r in db.query("SELECT * FROM run_scripts s WHERE NOT EXISTS (SELECT 1 FROM run_videos v WHERE v.run_id = s.run_id)"):
        run = get_run(db, r["run_id"])
        if run is None:
            continue
        master = run["videos"][0]
        db.query(
            "INSERT INTO run_videos (run_id, key, length_s, role, platforms_json, script_json, approved, status, updated)"
            " VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(run_id, key) DO NOTHING",
            [r["run_id"], master["key"], master["length_s"], "master", json.dumps(master["platforms"], ensure_ascii=False),
             r["script_json"], r["approved"], "approved" if r["approved"] else "drafted", r["updated"]],
        )
    for c in db.query("SELECT * FROM run_cuts c WHERE NOT EXISTS (SELECT 1 FROM run_videos v WHERE v.run_id = c.run_id AND v.key = c.key)"):
        if not db.query("SELECT 1 AS ok FROM run_videos WHERE run_id = ? AND role = 'master'", [c["run_id"]]):
            continue  # a shorter version without its master script cannot be used
        db.query(
            "INSERT INTO run_videos (run_id, key, length_s, role, platforms_json, script_json, approved, status, updated)"
            " VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(run_id, key) DO NOTHING",
            [c["run_id"], c["key"], c["length_s"], "cut", c["platforms_json"], c["script_json"], c["approved"],
             "approved" if c["approved"] else "drafted", c["updated"]],
        )
