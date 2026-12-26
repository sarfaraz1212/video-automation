"""The Publish card's saved title, description and hashtags, and "Create with AI": the local model writes them from the run's script.
Never Claude: one Claude session at a time, and this is a button press."""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import envcfg  # noqa: E402
import sync_assets  # noqa: E402

from store import get_run  # noqa: E402

PROMPT = """You write the upload text for a short vertical history film in Hindi.
Use only what the script below says: add no dates, names, numbers or claims of your own. Keep the respectful forms of address the script uses.
Answer with JSON only: {{"title": "Hindi title in Devanagari, under 90 characters, no hashtags",
"description": "3 to 5 short Hindi sentences in Devanagari saying what the film shows",
"tags": "8 to 12 English hashtag words without #, separated by commas",
"thumbnail": "2 to 4 Hindi words in Devanagari, a headline for the thumbnail"}}

Topic: {topic}

Script:
{script}
"""


def get(db, run_id: str) -> dict:
    rows = db.query("SELECT title, caption, tags, thumb_text, thumb_at FROM publish_drafts WHERE run_id = ?", [run_id])
    return dict(rows[0]) if rows else {}


def save(db, run_id: str, title: str, caption: str, tags: str, thumb_text: str | None = None, thumb_at: float | None = None) -> dict:
    """thumb_text / thumb_at left as None keep what is saved."""
    if not get_run(db, run_id):
        raise HTTPException(status_code=404, detail="no such video")
    kept = get(db, run_id)
    thumb_text = kept.get("thumb_text", "") if thumb_text is None else thumb_text
    thumb_at = kept.get("thumb_at", 0) if thumb_at is None else thumb_at
    db.query("INSERT INTO publish_drafts (run_id, title, caption, tags, thumb_text, thumb_at, updated) VALUES (?, ?, ?, ?, ?, ?, ?) "
             "ON CONFLICT(run_id) DO UPDATE SET title = excluded.title, caption = excluded.caption, tags = excluded.tags, "
             "thumb_text = excluded.thumb_text, thumb_at = excluded.thumb_at, updated = excluded.updated",
             [run_id, title, caption, tags, thumb_text, thumb_at, datetime.now(timezone.utc).isoformat()])
    return get(db, run_id)


def _ask(prompt: str) -> str:
    return sync_assets.ask_local(prompt, envcfg.load(), temperature=0.6)


def generate(db, run_id: str, ask=None) -> dict:
    run = get_run(db, run_id)
    rows = db.query("SELECT script_json FROM run_videos WHERE run_id = ? ORDER BY role = 'master' DESC, length_s DESC", [run_id])
    if not run or not rows:
        raise HTTPException(status_code=404, detail="This video has no script to write from yet.")
    script = json.loads(rows[0]["script_json"])
    text = "\n".join(p if isinstance(p, str) else str(p.get("text", "")) for p in script.get("paragraphs", []))
    if not text.strip():
        raise HTTPException(status_code=404, detail="This video's script has no text.")
    try:
        got = json.loads((ask or _ask)(PROMPT.format(topic=run.get("title") or run.get("topic") or "", script=text[:12000])))
        title = str(got["title"]).strip()[:100]
        caption = str(got["description"]).strip()
        raw = got.get("tags") or ""
    except OSError:
        raise HTTPException(status_code=502, detail="The local model did not answer. Start the Ollama app.")
    except (ValueError, KeyError, TypeError, AttributeError):
        raise HTTPException(status_code=502, detail="The local model's answer was not usable. Try again.")
    tags = ", ".join(str(t).strip().lstrip("#") for t in (raw if isinstance(raw, list) else str(raw).split(",")) if str(t).strip())
    if not title or not caption:
        raise HTTPException(status_code=502, detail="The local model's answer was empty. Try again.")
    return save(db, run_id, title, caption, tags, str(got.get("thumbnail") or "").strip()[:60] or None)
