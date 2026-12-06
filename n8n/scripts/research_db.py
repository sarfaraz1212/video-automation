#!/usr/bin/env python3
"""Read-only lookup tool over the run database (pipeline/runs.db), for the script writer (and for you).

Usage: research_db.py <command> [args]
  runs                                  every video: id, topic, stage
  sources <run id>                      the sources of a run: number, kind, credibility, title, url, file to open, problems
  facts <run id> [--source N]           the facts Qwen read from the sources (claim | date | people | place), source number first
  questions <run id>                    what the sources raise but do not answer
  search <text> [--run <run id>]        words in a fact, a person, a place, a source title: in one run, or across all runs

The database only holds a digest. For the real wording open the file named in "sources" (paths are relative to
pipeline/runs/<run id>/research/). Nothing here can change the database (it is opened read-only).
Env: VP_DB (default pipeline/runs.db).
"""
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db


def ro_connect(path=None):
    p = Path(path) if path else db.default_path()
    con = sqlite3.connect(f"file:{p.as_posix()}?mode=ro", uri=True, timeout=30)
    con.row_factory = sqlite3.Row
    return con


def _has_run(con, run_id):
    return con.execute("SELECT 1 FROM runs WHERE id=?", (run_id,)).fetchone() is not None


def _no_run(run_id):
    return f"(no run with id {run_id}; try the 'runs' command)"


def _fact_line(r):
    bits = [b for b in (r["date"], r["people"], r["place"]) if b]
    return f"[{r['run_id']} #{r['source_n']}] {r['claim']}" + (f"  ({' | '.join(bits)})" if bits else "")


def cmd_runs(con):
    rows = con.execute("SELECT id, topic, stage, status FROM runs ORDER BY created DESC").fetchall()
    return "\n".join(f"{r['id']} | {r['topic']} | {r['stage']} ({r['status']})" for r in rows) or "(no runs)"


def cmd_sources(con, run_id):
    if not _has_run(con, run_id):
        return _no_run(run_id)
    out = []
    for s in con.execute("SELECT * FROM sources WHERE run_id=? ORDER BY n", (run_id,)):
        line = f"#{s['n']} {s['kind']} | credibility: {s['credibility']} | {s['title'] or s['url']} | {s['url']}"
        if s["file"]:
            line += f"\n    file: {s['file']} ({s['chars'] or 0} characters)" + (f" | {s['method']}" if s["method"] else "")
        if s["error"]:
            line += f"\n    problem: {s['error']}"
        if s["user_reference"]:
            line += "\n    given by the user in the form"
        out.append(line)
    return "\n".join(out) or "(no sources)"


def cmd_facts(con, run_id, source=None):
    if not _has_run(con, run_id):
        return _no_run(run_id)
    q, a = "SELECT * FROM facts WHERE run_id=?", [run_id]
    if source is not None:
        q, a = q + " AND source_n=?", a + [source]
    rows = con.execute(q + " ORDER BY source_n, rowid", a).fetchall()
    return "\n".join(_fact_line(r) for r in rows) or "(no facts)"


def cmd_questions(con, run_id):
    if not _has_run(con, run_id):
        return _no_run(run_id)
    import json
    out = [f"#{s['n']}: {q}" for s in con.execute("SELECT n, open_questions_json FROM sources WHERE run_id=? ORDER BY n", (run_id,))
           for q in json.loads(s["open_questions_json"] or "[]")]
    return "\n".join(out) or "(no open questions)"


def cmd_search(con, text, run_id=None):
    like = f"%{text.lower()}%"
    where = "(lower(claim) LIKE ? OR lower(date) LIKE ? OR lower(people) LIKE ? OR lower(place) LIKE ?)"
    args = [like] * 4
    if run_id:
        where, args = where + " AND run_id=?", args + [run_id]
    out = [_fact_line(r) for r in con.execute(f"SELECT * FROM facts WHERE {where} ORDER BY run_id, source_n, rowid", args)]
    swhere, sargs = "(lower(title) LIKE ? OR lower(reason) LIKE ?)", [like] * 2
    if run_id:
        swhere, sargs = swhere + " AND run_id=?", sargs + [run_id]
    out += [f"[{s['run_id']} #{s['n']}] source: {s['title'] or s['url']} | {s['url']}" + (f" | file: {s['file']}" if s["file"] else "")
            for s in con.execute(f"SELECT * FROM sources WHERE {swhere} ORDER BY run_id, n", sargs)]
    return "\n".join(out) or f"(no match for {text!r})"


def main(argv):
    if not argv or argv[0] not in ("runs", "sources", "facts", "questions", "search"):
        print(__doc__, file=sys.stderr)
        return 2
    cmd, rest = argv[0], argv[1:]
    opts = {}
    for flag in ("--source", "--run"):
        if flag in rest:
            i = rest.index(flag)
            opts[flag] = rest[i + 1] if i + 1 < len(rest) else ""
            del rest[i:i + 2]
    if cmd != "runs" and not rest:
        print(f"{cmd} needs an argument (see usage)", file=sys.stderr)
        return 2
    try:
        con = ro_connect()
    except sqlite3.Error as e:
        print(f"database not found or not readable: {e}", file=sys.stderr)
        return 1
    try:
        if cmd == "runs":
            print(cmd_runs(con))
        elif cmd == "sources":
            print(cmd_sources(con, rest[0]))
        elif cmd == "facts":
            print(cmd_facts(con, rest[0], int(opts["--source"]) if opts.get("--source") else None))
        elif cmd == "questions":
            print(cmd_questions(con, rest[0]))
        else:
            print(cmd_search(con, " ".join(rest), opts.get("--run")))
    finally:
        con.close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
