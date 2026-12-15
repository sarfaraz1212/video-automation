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
import envcfg  # noqa: E402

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
