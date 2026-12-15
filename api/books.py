"""Book Animation: uploading a Book PDF, extracting its Chapters once, listing them. The PDF stays on disk (pipeline/books/<id>/book.pdf); the database keeps its path and hash.
Extraction needs PyMuPDF, which is not in this API's environment, so it runs as a child process with the python of env.json (book/extract.py); tests replace EXTRACT."""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import HTTPException

import bridge
from store import delete_run

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT))
import envcfg  # noqa: E402
import render_queue  # noqa: E402
from book import chapter, stages  # noqa: E402

MAX_PDF = 300 * 1024 * 1024


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def books_dir() -> Path:
    return bridge.pipeline_dir() / "books"


def extract_with_python(pdf) -> dict:
    """book/extract.py in a child process (the python of env.json has PyMuPDF); its result as a dict."""
    out = Path(tempfile.mkdtemp(prefix="extract-", dir=(envcfg.load().get("env") or {}).get("TMP"))) / "result.json"
    try:
        r = subprocess.run([envcfg.load()["python"], "-X", "utf8", "-m", "book.extract", str(pdf), str(out)], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1800)
        if r.returncode != 0 or not out.exists():
            return {"ok": False, "pages": None, "chapters": [], "errors": ["extraction crashed: " + (r.stderr or r.stdout)[-300:]]}
        return json.loads(out.read_text(encoding="utf-8"))
    finally:
        shutil.rmtree(out.parent, ignore_errors=True)


EXTRACT = extract_with_python


def spawn(fn) -> None:
    """Runs fn in the background (extraction can take a while); the tests run it inline."""
    threading.Thread(target=fn, daemon=True).start()


def chosen_style() -> str | None:
    return envcfg.load().get("book_style")


def title_of(filename: str) -> str:
    t = re.sub(r"\.pdf$", "", filename, flags=re.I)
    t = re.sub(r"\(\s*PDFDrive[^)]*\)", "", t, flags=re.I)
    return re.sub(r"\s+", " ", t).strip() or "Untitled book"


def get(db, book_id: str) -> dict:
    rows = db.query("SELECT * FROM books WHERE id = ?", [book_id])
    if not rows:
        raise HTTPException(status_code=404, detail=f"no book {book_id}")
    return rows[0]


def process(db, book_id: str) -> None:
    """Extracts the Book's Chapters as a new extraction version. A failure leaves the book failed, with the extractor's message, and every earlier version in place."""
    book = get(db, book_id)
    version = (book["extraction_version"] or 0) + 1
    try:
        res = EXTRACT(book["pdf_path"])
    except Exception as e:  # noqa: BLE001
        res = {"ok": False, "pages": None, "chapters": [], "errors": [f"extraction crashed: {e}"]}
    if not res.get("ok"):
        db.query("UPDATE books SET status = 'failed', error = ?, pages = COALESCE(?, pages), updated = ? WHERE id = ?", [" ".join(res.get("errors") or ["extraction failed"]), res.get("pages"), _now(), book_id])
        return
    for c in res["chapters"]:
        db.query("INSERT INTO book_chapters (book_id, extraction_version, n, title, subtitle, page_from, page_to, kind, text, status, note) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                 [book_id, version, c["n"], c["title"], c.get("subtitle", ""), c["page_from"], c["page_to"], c["kind"], c["text"], c.get("status", "ok"), c.get("note", "")])
    db.query("UPDATE books SET status = 'ready', error = NULL, pages = ?, extraction_version = ?, updated = ? WHERE id = ?", [res["pages"], version, _now(), book_id])


def upload(db, filename: str, data: bytes) -> dict:
    if not filename.lower().endswith(".pdf") or not data.startswith(b"%PDF-"):
        raise HTTPException(status_code=422, detail="this is not a PDF file")
    if len(data) > MAX_PDF:
        raise HTTPException(status_code=422, detail="this PDF is over 300 MB")
    digest = hashlib.sha256(data).hexdigest()
    same = db.query("SELECT * FROM books WHERE pdf_hash = ?", [digest])
    if same:
        return same[0]
    book_id = uuid.uuid4().hex[:8]
    folder = books_dir() / book_id
    folder.mkdir(parents=True)
    (folder / "book.pdf").write_bytes(data)
    now = _now()
    db.query("INSERT INTO books (id, title, filename, pdf_path, pdf_hash, status, extraction_version, created, updated) VALUES (?,?,?,?,?,?,?,?,?)",
             [book_id, title_of(filename), filename, str(folder / "book.pdf"), digest, "processing", 0, now, now])
    spawn(lambda: process(db, book_id))
    return get(db, book_id)


def reprocess(db, book_id: str) -> dict:
    book = get(db, book_id)
    if book["status"] == "processing":
        raise HTTPException(status_code=409, detail="this book is being processed")
    db.query("UPDATE books SET status = 'processing', updated = ? WHERE id = ?", [_now(), book_id])
    spawn(lambda: process(db, book_id))
    return get(db, book_id)


def chapters(db, book_id: str) -> list[dict]:
    """The current extraction version's Chapters, without their text, each with its latest video (if any)."""
    book = get(db, book_id)
    rows = db.query("SELECT n, title, subtitle, page_from, page_to, kind, status, note, LENGTH(text) AS chars FROM book_chapters WHERE book_id = ? AND extraction_version = ? ORDER BY n",
                    [book_id, book["extraction_version"]])
    for r in rows:
        vids = db.query("SELECT cv.run_id, cv.version, r.status, r.stage FROM chapter_videos cv LEFT JOIN runs r ON r.id = cv.run_id WHERE cv.book_id = ? AND cv.chapter_n = ? ORDER BY cv.version DESC", [book_id, r["n"]])
        r["video"] = {**vids[0], "versions": len(vids)} if vids else None
    return rows


def remove(db, book_id: str, videos: bool) -> None:
    get(db, book_id)
    for v in db.query("SELECT run_id FROM chapter_videos WHERE book_id = ?", [book_id]):
        if videos:
            delete_run(db, v["run_id"])
        else:
            db.query("UPDATE chapter_videos SET book_id = NULL WHERE run_id = ?", [v["run_id"]])   # detached: the video stays
    db.query("DELETE FROM book_chapters WHERE book_id = ?", [book_id])
    db.query("DELETE FROM books WHERE id = ?", [book_id])
    shutil.rmtree(books_dir() / book_id, ignore_errors=True)



# ---------------------------------------------------------------- Chapter videos
def _runs() -> Path:
    return bridge.pipeline_dir() / "runs"


def _dbfile() -> str:
    """The admin SQLite file, the one the pipeline processes write their stage rows to."""
    return render_queue.db_path()


def launch(run_id: str, confirm: bool = False) -> None:
    """Starts the Chapter video's pipeline detached from the API, like an edit: a restart of the API does not stop it."""
    flags = 0x00000200 | 0x08000000 if sys.platform == "win32" else 0     # a hidden console its children (claude, node, ffmpeg) share
    folder = _runs() / run_id
    with (folder / "pipeline.log").open("ab") as log:
        subprocess.Popen([envcfg.load()["python"], "-X", "utf8", "-B", "-m", "book.chapter", "run", run_id, *(["--confirm"] if confirm else [])],
                         cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, creationflags=flags)


def _folder(run_id: str) -> Path:
    return _runs() / run_id


def _heal(db, run_id: str) -> None:
    """A run still marked running whose process has stopped beating died: its running stage is failed as interrupted (with its Retry) and the run is failed."""
    run = db.query("SELECT status FROM runs WHERE id = ?", [run_id])
    if run and run[0]["status"] == "running" and not stages.alive(_folder(run_id)):
        stages.recover(_dbfile(), run_id)
        failed = next((r["stage"] for r in stages.status(_dbfile(), run_id) if r["status"] == "failed"), "interrupted")
        db.query("UPDATE runs SET status = 'failed', stage = ? WHERE id = ?", [failed, run_id])


def _start(db, run_id: str, confirm: bool = False) -> None:
    db.query("UPDATE runs SET status = 'running' WHERE id = ?", [run_id])
    stages.beat(_folder(run_id), True)      # alive from the moment it is launched: the process takes a second to write its own beat
    launch(run_id, confirm)


def _owned(db, run_id: str) -> dict:
    rows = db.query("SELECT cv.*, r.status AS run_status FROM chapter_videos cv JOIN runs r ON r.id = cv.run_id WHERE cv.run_id = ?", [run_id])
    if not rows:
        raise HTTPException(status_code=404, detail=f"no chapter video {run_id}")
    _heal(db, run_id)
    return {**rows[0], "run_status": db.query("SELECT status FROM runs WHERE id = ?", [run_id])[0]["status"]}


def generate(db, book_id: str, n: int, language: str = "English") -> dict:
    get(db, book_id)
    style = chosen_style()
    if not style:
        raise HTTPException(status_code=409, detail="Chapter videos are off until a style is chosen from the six Style clips (set book_style in env.json).")
    try:
        chapter.check(_dbfile(), book_id, n)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    for r in db.query("SELECT id FROM runs WHERE workspace = 'book' AND status = 'running'"):
        _heal(db, r["id"])
    if db.query("SELECT 1 AS x FROM runs WHERE workspace = 'book' AND status = 'running'"):
        raise HTTPException(status_code=409, detail="Another Chapter video is being made. Chapters are made one at a time.")
    try:
        run_id = chapter.create(_dbfile(), book_id, n, runs=_runs(), style=style, language=language)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e)) from None
    _start(db, run_id)
    return {"run_id": run_id}


def _read(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def video_detail(db, run_id: str) -> dict:
    cv = _owned(db, run_id)
    folder = _folder(run_id)
    rows = stages.status(_dbfile(), run_id)
    states = {r["status"] for r in rows}
    state = "failed" if "failed" in states else "waiting" if "waiting" in states else "running" if cv["run_status"] == "running" else "stale" if "stale" in states else "done" if states == {"done"} else "idle"
    chap = _read(folder / "chapter.json") or {}
    run = db.query("SELECT id, title, status, stage, length_s, created FROM runs WHERE id = ?", [run_id])[0]
    final = folder / "video" / "renders" / "final.mp4"
    return {"run": run, "book_id": cv["book_id"], "chapter_n": cv["chapter_n"], "version": cv["version"], "state": state, "stages": rows,
            "chapter": {k: chap.get(k) for k in ("book", "n", "title", "subtitle", "pages", "words")} if chap else {"title": db.query("SELECT title FROM book_chapters WHERE book_id = ? AND n = ? AND extraction_version = ?", [cv["book_id"], cv["chapter_n"], cv["extraction_version"]])[0]["title"] if cv["book_id"] else None},
            "analysis": _read(folder / "analysis.json"), "script": _read(folder / "script.json"), "plan": _read(folder / "plan.json"), "approval": _read(folder / "approval.json"),
            "render_url": f"/api/videos/{run_id}/renders/final.mp4" if final.exists() else None, "voice_mark": chapter.MARK}


def approval(db, run_id: str, approved: bool) -> dict:
    cv = _owned(db, run_id)
    if cv["run_status"] == "running":
        raise HTTPException(status_code=409, detail="This video's pipeline is running.")
    chapter.approve(_folder(run_id), approved)
    if approved:
        _start(db, run_id)
    return {"ok": True}


def retry_stage(db, run_id: str, stage: str) -> dict:
    cv = _owned(db, run_id)
    if stage not in stages.STAGES:
        raise HTTPException(status_code=404, detail=f"no stage {stage}")
    if cv["run_status"] == "running":
        raise HTTPException(status_code=409, detail="This video's pipeline is running.")
    stages.retry(_dbfile(), run_id, stage)
    _start(db, run_id)
    return {"ok": True}


def confirm(db, run_id: str) -> dict:
    cv = _owned(db, run_id)
    if cv["run_status"] == "running":
        raise HTTPException(status_code=409, detail="This video's pipeline is running.")
    _start(db, run_id, confirm=True)
    return {"ok": True}
