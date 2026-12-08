#!/usr/bin/env python3
"""Findings GUI: a small local web page that shows every video run, what the research found, and the script draft.

Usage: gui_server.py [--port 8765] [--no-open] [--run <run id>]
Reads pipeline/runs.db and the run folders (pipeline/runs/<id>/). Stdlib only, listens on 127.0.0.1 only.
Pages:  /                list of runs
        /run/<id>        brief, stage log, sources (credibility), facts, script draft, approve button
        /file/<id>/<rel> a file from inside that run's folder (raw pages, transcripts, DOSSIER.md, script files)
        POST /shutdown   stops the server
        POST /run/<id>/approve   sets the stage "script approved" and starts the video agent in the background
        POST /run/<id>/note      a note from Razz (words + time) goes to scripts/note.py
        POST /run/<id>/go        scripts/deliver_film.py --go (Razz's go: the film to Google Drive)
"""
import argparse
import html
import json
import os
import re
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db

ROOT = Path(__file__).resolve().parents[2]
PY = [sys.executable, "-X", "utf8", "-B"]
PYI = [sys.executable, "-I", "-X", "utf8", "-B"]

CSS = """
body{font:15px/1.5 system-ui,Segoe UI,sans-serif;margin:0;background:#f6f5f2;color:#222}
header{background:#1f2a44;color:#fff;padding:12px 24px}header a{color:#fff;text-decoration:none;font-weight:600}
main{max-width:1000px;margin:0 auto;padding:16px 24px 48px}
h2{margin-top:32px;border-bottom:2px solid #ddd;padding-bottom:4px}
table{border-collapse:collapse;width:100%;background:#fff}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#eee}pre{background:#fff;border:1px solid #ddd;padding:12px;white-space:pre-wrap;font:15px/1.6 Nirmala UI,Mangal,system-ui,sans-serif}
.tag{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;background:#ddd}
.high{background:#c8ecc8}.medium{background:#fbe9a8}.low{background:#f6c4c4}
.warn{background:#fff3cd;border:1px solid #e0c36a;padding:6px 10px;margin:4px 0}
button{font-size:16px;padding:8px 18px;background:#1f7a3c;color:#fff;border:0;border-radius:4px;cursor:pointer}
.muted{color:#777;font-size:13px}
"""

TEXT_TYPES = {".md": "text/plain", ".txt": "text/plain", ".json": "application/json", ".vtt": "text/plain",
              ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg"}
TIME = re.compile(r"^\s*\d+(?::\d{1,2}){0,2}(?:\.\d+)?\s*(?:(?:-|\u2013|\u2014|to)\s*\d+(?::\d{1,2}){0,2}(?:\.\d+)?\s*)?$")


def command(kind, run_id, args, run_dir):
    """The command line of one thing the page can start: video (the agent), note (a note into the ledger), deliver (Drive, on go)."""
    film = Path(run_dir) / "video"
    if kind == "video":
        return PY + [str(Path(__file__).resolve().parent / "video_agent.py"), run_id]
    if kind == "note":
        words, at = args
        return PYI + [str(ROOT / "scripts" / "note.py"), words, "--at", at, "--film", str(film)]
    if kind == "deliver":
        return PYI + [str(ROOT / "scripts" / "deliver_film.py"), str(film), *args]
    raise ValueError(kind)


def spawn(kind, run_id, args, root):
    """Starts it. The agent and the delivery run in the background with a log in the video folder; a note is quick, so its answer is kept."""
    run_dir = Path(root) / "runs" / run_id
    film = run_dir / "video"
    film.mkdir(parents=True, exist_ok=True)
    cmd = command(kind, run_id, args, run_dir)
    env = dict(os.environ, VP_PIPELINE_DIR=str(Path(root)))
    log = film / {"video": "video-agent.log", "note": "note-last.txt", "deliver": "deliver.log"}[kind]
    if kind == "note":
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, timeout=300)
        log.write_text((r.stdout or "") + (r.stderr or ""), encoding="utf-8")
        return log.read_text(encoding="utf-8")
    with open(log, "ab") as f:
        subprocess.Popen(cmd, stdout=f, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, env=env, cwd=str(ROOT))
    return f"started: {kind}"


def e(x):
    return html.escape("" if x is None else str(x))


def shell(title, body):
    return (f'<!doctype html><html><head><meta charset="utf-8"><title>{e(title)}</title><style>{CSS}</style></head><body>'
            f'<header><a href="/">Video pipeline: findings</a></header><main>{body}</main></body></html>')


def page_index(con):
    rows = []
    for r in db.list_runs(con):
        rows.append(f'<tr><td><a href="/run/{e(r["id"])}">{e(r["topic"])}</a></td><td>{e(r["created"])}</td>'
                    f'<td>{e(r["length_s"])} s</td><td>{e(r["platform"])}</td><td>{e(r["voice"])}</td>'
                    f'<td><span class="tag">{e(r["stage"])}</span></td></tr>')
    table = ('<table><tr><th>Video</th><th>Made</th><th>Length</th><th>Platform</th><th>Voice</th><th>Stage</th></tr>' + "".join(rows) + "</table>"
             if rows else "<p>No videos yet. Submit the form in n8n to start one.</p>")
    return shell("Videos", "<h1>Videos</h1>" + table)


def _read(path, limit=200_000):
    try:
        return path.read_text(encoding="utf-8", errors="replace")[:limit]
    except OSError:
        return None


def page_run(con, run_id, root):
    r = db.get_run(con, run_id)
    if not r:
        return None
    run_dir = Path(root) / "runs" / run_id
    out = [f'<p><a href="/">&larr; all videos</a></p><h1>{e(r["topic"])}</h1>',
           f'<p>{e(r["length_s"])} s &middot; {e(r["platform"])} ({e(r["ratio"])}, {e(r["width"])}x{e(r["height"])}) &middot; voice: {e(r["voice"])}'
           f' &middot; stage: <span class="tag">{e(r["stage"])}</span></p>']
    for w in r["warnings"]:
        out.append(f'<div class="warn">{e(w)}</div>')
    if r["references"]:
        out.append("<p>Links given: " + ", ".join(f'<a href="{e(u)}">{e(u)}</a>' for u in r["references"]) + "</p>")

    arts = {a["kind"]: a["path"] for a in db.get_artifacts(con, run_id)}
    out.append("<h2>Script draft</h2>")
    nar = _read(safe_path(run_dir, arts["narration"])) if "narration" in arts and safe_path(run_dir, arts["narration"]) else None
    if nar is not None:
        out.append(f'<h3>Narration (what the voice reads)</h3><pre>{e(nar)}</pre>')
        out.append(f'<p class="muted"><a href="/file/{e(run_id)}/{e(arts["narration"])}">open narration.txt</a></p>')
    scr = _read(safe_path(run_dir, arts["script"])) if "script" in arts and safe_path(run_dir, arts["script"]) else None
    if scr is not None:
        out.append(f'<h3>Beats, sources and open doubts</h3><pre>{e(scr)}</pre>')
    if nar is None and scr is None:
        out.append("<p>No script yet.</p>")
    else:
        out.append(f'<form method="post" action="/run/{e(run_id)}/approve"><button>Approve this script</button> '
                   f'<span class="muted">Nothing is built from the script until you approve it. Edit script/narration.txt first if you want changes.</span></form>')

    out.append(film_section(run_id, run_dir / "video"))

    sources = db.get_sources(con, run_id)
    out.append(f"<h2>Sources ({len(sources)})</h2>")
    if "dossier" in arts:
        out.append(f'<p><a href="/file/{e(run_id)}/{e(arts["dossier"])}">Open DOSSIER.md</a> (the index the script writer read)</p>')
    rows = []
    for s in sources:
        link = f'<a href="/file/{e(run_id)}/{e(s["file"])}">saved text</a>' if s.get("file") else e(s.get("error") or "not saved")
        mine = " (your link)" if s["user_reference"] else ""
        rows.append(f'<tr><td>{e(s["n"])}</td><td>{e(s["kind"])}</td><td><a href="{e(s["url"])}">{e(s["title"] or s["url"])}</a>{mine}<br>'
                    f'<span class="muted">{e(s["url"])}</span></td><td><span class="tag {e(s["credibility"])}">{e(s["credibility"])}</span><br>'
                    f'<span class="muted">{e(s["reason"])}</span></td><td>{e(s["method"])}</td><td>{link}</td></tr>')
    if rows:
        out.append('<table><tr><th>#</th><th>Kind</th><th>Source</th><th>Credibility</th><th>How</th><th>Text</th></tr>' + "".join(rows) + "</table>")

    facts = db.get_facts(con, run_id)
    out.append(f"<h2>Facts found ({len(facts)})</h2>")
    if facts:
        out.append("<table><tr><th>Source #</th><th>Claim</th><th>Date</th><th>People</th><th>Place</th></tr>" + "".join(
            f'<tr><td>{e(f["source_n"])}</td><td>{e(f["claim"])}</td><td>{e(f["date"])}</td><td>{e(f["people"])}</td><td>{e(f["place"])}</td></tr>'
            for f in facts) + "</table>")
    qs = [(s["n"], q) for s in sources for q in s["open_questions"]]
    if qs:
        out.append("<h3>Open questions</h3><ul>" + "".join(f"<li>#{n}: {e(q)}</li>" for n, q in qs) + "</ul>")

    out.append("<h2>Log</h2><table><tr><th>When</th><th>Stage</th><th>Note</th></tr>" + "".join(
        f'<tr><td>{e(ev["ts"])}</td><td>{e(ev["stage"])}</td><td>{e(ev["message"])}</td></tr>' for ev in db.get_events(con, run_id)) + "</table>")
    return shell(r["topic"] or run_id, "".join(out))


def film_section(run_id, film):
    """What the video agent made: the stage log is above; here the shot plan, the stills, the verdicts, the self-review and the film's path. Nothing plays."""
    film = Path(film)
    if not film.is_dir():
        return ""
    r = e(run_id)
    out = ["<h2>The film</h2>"]
    board = _read(film / "storyboard.json")
    try:
        scenes = json.loads(board)["scenes"] if board else []
    except (ValueError, KeyError, TypeError):
        scenes = []
    if scenes:
        rows = []
        for sc in scenes:
            for sh in sc.get("shots", []):
                rows.append(f'<tr><td>{e(sc.get("id"))}</td><td>{e(sh.get("id"))}</td><td>{e(sh.get("kind"))}</td><td>{e(sh.get("setting"))}</td>'
                            f'<td>{e(sh.get("shows"))}</td><td>{e(sh.get("camera"))}</td><td>{e(" / ".join(sh.get("texts") or []))}</td></tr>')
        out.append("<h3>Storyboard</h3><table><tr><th>Scene</th><th>Shot</th><th>Kind</th><th>Setting</th><th>Shows</th><th>Camera</th><th>Text</th></tr>" + "".join(rows) + "</table>")
    stills = sorted((film / "work").glob("*/stills/*.png")) if (film / "work").is_dir() else []
    if stills:
        out.append(f"<h3>Stills ({len(stills)})</h3><p>" + " ".join(
            f'<a href="/file/{r}/video/{e(p.relative_to(film).as_posix())}"><img src="/file/{r}/video/{e(p.relative_to(film).as_posix())}" height="240" loading="lazy" title="{e(p.name)}"></a>'
            for p in stills[:120]) + "</p>")
    for title, path in (("What the vision model found (fixes for this film)", next(iter(sorted((film / "review").glob("FIXES-*.md"))), None) if (film / "review").is_dir() else None),
                        ("Self-review", film / "review" / "SELF-REVIEW.md")):
        text = _read(path) if path else None
        if text:
            out.append(f"<h3>{e(title)}</h3><pre>{e(text)}</pre>")
    made = _read(film / "make-film.json")
    try:
        path = json.loads(made).get("film") if made else None
    except ValueError:
        path = None
    if path:
        out.append(f"<h3>The film</h3><p><code>{e(path)}</code> (open it in VLC; nothing plays here)</p>")
    notes = _read(film / "NOTES.md")
    if notes:
        out.append(f"<h3>Notes so far</h3><pre>{e(notes)}</pre>")
    last = _read(film / "note-last.txt")
    if last:
        out.append(f'<p class="muted">Last note: {e(last.strip())}</p>')
    out.append(f'<h3>A note on the film</h3><form method="post" action="/run/{r}/note">'
               f'<p>Time (for example 1:21 or 1:21-1:27): <input name="at" size="12"></p>'
               f'<p><textarea name="words" rows="3" cols="70" placeholder="What is wrong, in your words"></textarea></p>'
               f'<button>Send the note</button> <span class="muted">It becomes a draft rule, a failing test and a row in NOTES.md.</span></form>')
    if path:
        out.append(f'<h3>Go</h3><form method="post" action="/run/{r}/go"><button>Go: deliver to Google Drive</button> '
                   f'<span class="muted">Only press this when you have watched the film and want it uploaded. A scratch-voice or draft film is refused.</span></form>')
    return "".join(out)


def safe_path(run_dir, rel):
    """The file inside run_dir that rel names, or None (outside the folder, absolute, or missing)."""
    try:
        base = Path(run_dir).resolve()
        p = (base / rel).resolve()
        p.relative_to(base)
    except (ValueError, OSError):
        return None
    return p if p.is_file() else None


def make_server(root, port=8765, runner=None):
    """runner(kind, run_id, args) starts the video agent, a note or the delivery; tests give a stand-in."""
    root = Path(root)
    runner = runner or (lambda kind, run_id, args: spawn(kind, run_id, args, root))

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _send(self, code, body, ctype="text/html; charset=utf-8", headers=None):
            data = body.encode("utf-8") if isinstance(body, str) else body
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            for k, v in (headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(data)

        def _parts(self):
            return [unquote(p) for p in self.path.split("?")[0].split("/") if p != ""]

        def do_GET(self):
            parts = self._parts()
            con = db.connect(root / "runs.db")
            try:
                if not parts:
                    return self._send(200, page_index(con))
                if parts[0] == "run" and len(parts) == 2:
                    h = page_run(con, parts[1], root)
                    return self._send(200, h) if h else self._send(404, shell("Not found", "<p>No such video.</p>"))
                if parts[0] == "file" and len(parts) >= 3:
                    rel = "/".join(parts[2:])
                    if ".." in parts[2:] or parts[1] in ("", ".", ".."):
                        return self._send(400, "bad path", "text/plain")
                    p = safe_path(root / "runs" / parts[1], rel)
                    if not p:
                        return self._send(404, "not found", "text/plain")
                    ctype = TEXT_TYPES.get(p.suffix.lower(), "text/plain")
                    return self._send(200, p.read_bytes(), ctype if ctype.startswith("image/") else ctype + "; charset=utf-8")
                return self._send(404, shell("Not found", "<p>Not found.</p>"))
            finally:
                con.close()

        def do_POST(self):
            parts = self._parts()
            if len(parts) == 3 and parts[0] == "run" and parts[2] in ("approve", "note", "go"):
                run_id, action = parts[1], parts[2]
                con = db.connect(root / "runs.db")
                try:
                    if not db.get_run(con, run_id) or ".." in run_id:
                        return self._send(404, "not found", "text/plain")
                    form = parse_qs(self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode("utf-8", "replace"))
                    field = lambda k: (form.get(k) or [""])[0].strip()
                    film = root / "runs" / run_id / "video"
                    if action == "approve":
                        db.set_stage(con, run_id, "script approved", "ok", "approved in the findings page")
                        args = None
                    elif action == "note":
                        if not field("words") or not TIME.match(field("at")):
                            return self._send(400, "a note needs your words and a time such as 1:21 or 1:21-1:27", "text/plain")
                        if not film.is_dir():
                            return self._send(409, "there is no film to note yet", "text/plain")
                        args = [field("words"), field("at")]
                    else:
                        if not (film / "make-film.json").is_file():
                            return self._send(409, "there is no film to deliver yet", "text/plain")
                        db.set_stage(con, run_id, "delivery started", "ok", "Go pressed in the findings page")
                        args = ["--go"]
                finally:
                    con.close()
                kind = {"approve": "video", "note": "note", "go": "deliver"}[action]
                try:
                    runner(kind, run_id, [] if action == "approve" else args)
                except Exception as err:      # the page must still answer; the log has the rest
                    return self._send(500, f"could not start: {err}", "text/plain")
                return self._send(303, "", "text/plain", {"Location": f"/run/{run_id}"})
            if parts == ["shutdown"]:
                self._send(200, "bye", "text/plain")
                threading.Thread(target=self.server.shutdown, daemon=True).start()
                return
            return self._send(404, "not found", "text/plain")

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


def main():
    import vp_common
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=int(os.environ.get("VP_GUI_PORT", 8765)))
    ap.add_argument("--no-open", action="store_true")
    ap.add_argument("--run", help="open this run's page")
    a = ap.parse_args()
    srv = make_server(vp_common.PIPE, a.port)
    url = f"http://127.0.0.1:{a.port}/" + (f"run/{a.run}" if a.run else "")
    print(json.dumps({"url": url}), flush=True)
    if not a.no_open:
        threading.Timer(0.5, webbrowser.open, args=(url,)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
