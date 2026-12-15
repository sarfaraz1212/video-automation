"""The six Style clips: one shared ~20 s sample narration (the approved narrator), drawn and rendered once in each visual style, so the user can pick a style.
    python -X utf8 -m book.clips [style ...]       (from E:\\video automation; VoiceStudio must be running)
Each clip is a run of the Book Animation Workspace in pipeline/runs/book-style-<style>/, rendered through the Render queue. Nothing is published or uploaded.
"""
import json
import sqlite3
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import render_queue  # noqa: E402

from . import builder, render, voice  # noqa: E402
from .styles import ORDER, STYLES  # noqa: E402

SAMPLE = ["Every city begins as a quiet idea, somewhere inside one person's mind, long before a single stone is laid.",
          "Then someone draws a map, and slowly a crowd arrives to build it.",
          "Walls rise. Roads connect. Strangers become friends, and friends become a whole community.",
          "Ideas, like cities, only grow when people take them up and share them."]
SEED = 11


def register(db, run_id, style, folder, seconds, ok):
    """The clip's row in the admin database (the local SQLite file the API uses), in the Book workspace, carrying the non-commercial voice mark."""
    con = sqlite3.connect(db)
    try:
        cols = [r[1] for r in con.execute("PRAGMA table_info(runs)")]
        if not cols:         # the API has not made the database yet
            con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8"))
        elif "workspace" not in cols:      # made before the Workspace column: the API's startup migration adds the same one
            con.execute("ALTER TABLE runs ADD COLUMN workspace TEXT NOT NULL DEFAULT 'sikh'")
        con.execute("INSERT OR REPLACE INTO runs (id, created, topic, title, length_s, platform, width, height, voice, stage, status, folder, warnings_json, workspace) "
                    "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    [run_id, time.strftime("%Y-%m-%dT%H:%M:%S"), "Style clip: " + STYLES[style]["label"], STYLES[style]["label"], round(seconds) if seconds else None, "style clip",
                     1080, 1920, "Book narrator (VoiceStudio)", "style clip made" if ok else "style clip failed", "ok" if ok else "failed", folder,
                     json.dumps([render.MARK], ensure_ascii=False), "book"])
        con.commit()
    finally:
        con.close()


def make_take(cfg, folder):
    return voice.narrate(SAMPLE, folder, cfg["voicestudio_url"], cfg["book_narrator_profile"], SEED)


def run(styles=None, runs=None, db=None, cfg=None, log=print):
    """Narrates once, then builds, renders and registers one clip per style. Returns {style: result}."""
    cfg = cfg or envcfg.load()
    runs = Path(runs or ROOT / "pipeline" / "runs")
    db = db or render_queue.db_path()
    take_dir = ROOT / "pipeline" / "tmp" / "book-styles"
    take = make_take(cfg, take_dir)
    bad = [s for s in take["segments"] if s["status"] != "ok"]
    log(f"narration: {take['duration']} s, {len(bad)} segment(s) the speech-to-text did not read back exactly")
    out = {}
    for style in styles or ORDER:
        run_id = f"book-style-{style}"
        folder = runs / run_id
        log(f"[{style}] building and rendering")
        res = render.render_clip(folder, builder.build(style, take), take["file"], cfg=cfg, db=db, log=log)
        register(db, run_id, style, str(folder), res.get("found", {}).get("duration"), res["ok"])
        (folder / "result.json").write_bytes(json.dumps(res, ensure_ascii=False, indent=1).encode("utf-8"))
        out[style] = res
        log(f"[{style}] {'ok' if res['ok'] else 'FAILED at ' + str(res['failed']) + ': ' + str(res['error'])}")
    (take_dir / "summary.json").write_bytes(json.dumps({"take": take, "clips": out}, ensure_ascii=False, indent=1).encode("utf-8"))
    return out


if __name__ == "__main__":
    results = run(sys.argv[1:] or None)
    sys.exit(0 if all(r["ok"] for r in results.values()) else 1)
