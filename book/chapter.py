"""A Chapter video, start to finish: the stages of book/stages.py wired to the Chapter text, the model (three calls: analysis, script, scene plan), the narrator, the
timeline and the Render queue. A Chapter video is a run of the Book workspace in pipeline/runs/<run>/ with its own versions; nothing is overwritten.
    python -X utf8 -m book.chapter run <run_id> [--confirm]       (what the API starts, detached)
"""
import json
import os
import shutil
import sqlite3
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import render_queue  # noqa: E402

from . import briefs, builder, stage, stages, story, timeline, voice
from . import render as rendering  # noqa: E402
from .styles import STYLES  # noqa: E402

NAMES = stages.STAGES
SEED = 11
MIN_WORDS = 250                       # a "chapter" with less text than this is not worth a video
MAKEABLE = ("chapter", "intro", "appendix")
MARK = rendering.MARK


def claude_ask(label, cwd):
    """The model, through the one Claude wrapper (Sonnet 5.5, medium effort, one session at a time)."""
    import claude_cli

    def ask(prompt):
        return claude_cli.run(prompt, role="writer", cwd=str(cwd), tools=("Read",), effort="medium", label=f"book {label}", timeout=1800)["text"]
    return ask


@dataclass
class Deps:
    """What the pipeline reaches outside itself for; tests hand in fakes."""
    ask: Callable = None
    narrate: Callable = voice.narrate
    render: Callable = rendering.render_clip
    inspect: Callable = rendering.inspect
    cfg: dict = field(default_factory=dict)

    def __post_init__(self):
        self.cfg = self.cfg or envcfg.load()
        self.ask = self.ask or (lambda label: claude_ask(label, ROOT))


def _con(db):
    con = sqlite3.connect(db or render_queue.db_path(), timeout=30)
    con.row_factory = sqlite3.Row
    return con


def _json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _save(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(json.dumps(data, ensure_ascii=False, indent=1).encode("utf-8"))


LANGUAGE_RULE = {"English": "Write in plain spoken English.",
                 "Hindi": "Write in natural spoken Hindi in Devanagari script, in simple everyday words (not bookish Sanskritised Hindi). No Latin letters except where a name has no Devanagari form; write numbers in words."}


def runs_dir():
    return Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline") / "runs"


# ---------------------------------------------------------------- a new Chapter video (a new version; the old ones stay)
def check(db, book_id, n):
    """ValueError unless chapter n of the book exists and is one a video can be made of."""
    con = _con(db)
    try:
        book = con.execute("SELECT * FROM books WHERE id = ?", [book_id]).fetchone()
        ch = con.execute("SELECT * FROM book_chapters WHERE book_id = ? AND extraction_version = ? AND n = ?", [book_id, book["extraction_version"], n]).fetchone() if book else None
    finally:
        con.close()
    if not ch:
        raise ValueError(f"no chapter {n} in book {book_id}")
    if ch["kind"] not in MAKEABLE:
        raise ValueError(f"chapter {n} ({ch['title']}) is {ch['kind']} matter: no video is made of it")


def create(db, book_id, n, runs=None, style=None, language="English"):
    if language not in story.LANGUAGES:
        raise ValueError(f"unknown language {language!r}: {', '.join(story.LANGUAGES)}")
    if not style:
        raise ValueError("no style is chosen yet: choose one from the six Style clips (env.json book_style)")
    if style not in STYLES:
        raise ValueError(f"unknown style {style!r}")
    runs = Path(runs or runs_dir())
    con = _con(db)
    try:
        with con:
            book = con.execute("SELECT * FROM books WHERE id = ?", [book_id]).fetchone()
            ch = con.execute("SELECT * FROM book_chapters WHERE book_id = ? AND extraction_version = ? AND n = ?", [book_id, book["extraction_version"], n]).fetchone() if book else None
            if not ch:
                raise ValueError(f"no chapter {n} in book {book_id}")
            if ch["kind"] not in MAKEABLE:
                raise ValueError(f"chapter {n} ({ch['title']}) is {ch['kind']} matter: no video is made of it")
            version = (con.execute("SELECT COALESCE(MAX(version), 0) AS v FROM chapter_videos WHERE book_id = ? AND chapter_n = ?", [book_id, n]).fetchone()["v"]) + 1
            run_id = f"bk-{book_id}-c{n}-v{version}"
            title = f"{book['title']}: {ch['title']}" + (f" ({ch['subtitle']})" if ch["subtitle"] else "")
            now = time.strftime("%Y-%m-%dT%H:%M:%S")
            con.execute("INSERT INTO runs (id, created, topic, title, length_s, platform, ratio, width, height, voice, stage, status, folder, warnings_json, workspace) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                        [run_id, now, title, title, None, "chapter video", "9:16", 1080, 1920, "Book narrator (VoiceStudio)", "queued", "running", str(runs / run_id), json.dumps([MARK]), "book"])
            con.execute("INSERT INTO chapter_videos (run_id, book_id, chapter_n, extraction_version, version, created) VALUES (?,?,?,?,?,?)", [run_id, book_id, n, book["extraction_version"], version, now])
    finally:
        con.close()
    stages.init(db, run_id, NAMES)
    _save(runs / run_id / "request.json", {"run_id": run_id, "book_id": book_id, "chapter_n": n, "version": version, "style": style, "language": language, "created": now})
    return run_id


def approve(folder, approved=True):
    """The user's answer at the script gate."""
    _save(Path(folder) / "approval.json", {"approved": bool(approved), "at": time.strftime("%Y-%m-%dT%H:%M:%S")})


# ---------------------------------------------------------------- the stages
def build_stages(db, run_id, folder, deps):
    folder = Path(folder)
    cfg = deps.cfg
    req = lambda: _json(folder / "request.json")
    chap = lambda: _json(folder / "chapter.json")
    script = lambda: _json(folder / "script.json")
    lang = lambda: req().get("language") or "English"
    voice_dir = folder / "voice"

    def load(ctx):
        r = req()
        con = _con(db)
        try:
            ch = con.execute("SELECT c.*, b.title AS book FROM book_chapters c JOIN books b ON b.id = c.book_id WHERE c.book_id = ? AND c.extraction_version = ? AND c.n = ?",
                             [r["book_id"], r["extraction_version"] if "extraction_version" in r else con.execute("SELECT extraction_version FROM chapter_videos WHERE run_id = ?", [run_id]).fetchone()[0], r["chapter_n"]]).fetchone()
        finally:
            con.close()
        if not ch or len(story.words(ch["text"])) < MIN_WORDS:
            raise ValueError(f"the chapter has too little text for a video (under {MIN_WORDS} words)")
        _save(folder / "chapter.json", {"book": ch["book"], "n": ch["n"], "title": ch["title"], "subtitle": ch["subtitle"], "pages": [ch["page_from"], ch["page_to"]], "words": len(story.words(ch["text"])), "text": ch["text"], "style": r["style"]})
        return "chapter.json"

    def analysis(ctx):
        c = chap()
        obj, tries = story.ask_json(deps.ask("analysis"), briefs.ANALYSIS.format(title=f"{c['title']} {c['subtitle']}".strip(), text=c["text"]), story.check_analysis)
        _save(folder / "analysis.json", {**obj, "attempts": tries})
        return "analysis.json"

    def script_stage(ctx):
        c, a = chap(), _json(folder / "analysis.json")
        a.pop("attempts", None)
        prompt = briefs.SCRIPT.format(seconds=story.TARGET_SECONDS, words=story.target_words(lang()), language=lang(), language_rule=LANGUAGE_RULE[lang()], copy=story.COPY_WORDS, lo=story.MIN_SEGMENTS, hi=story.MAX_SEGMENTS,
                                      analysis=json.dumps(a, ensure_ascii=False, indent=1), title=f"{c['title']} {c['subtitle']}".strip(), text=c["text"])
        obj, tries = story.ask_json(deps.ask("script"), prompt, lambda o: story.check_script(o, c["text"], lang()))
        obj = story.assign_ids(obj)
        _save(folder / "script.json", {**obj, "estimate_s": story.estimate_seconds(obj, lang()), "attempts": tries, "language": lang()})
        return "script.json"

    def script_check(ctx):
        s, c = script(), chap()
        errs = story.check_script(s, c["text"], lang())
        _save(folder / "script-check.json", {"ok": not errs, "errors": errs, "estimate_s": story.estimate_seconds(s, lang()), "limit_s": story.HARD_LIMIT})
        if errs:
            raise ValueError("the script fails its check: " + "; ".join(errs))
        return "script-check.json"

    def approval(ctx):
        try:
            if _json(folder / "approval.json").get("approved"):
                return "approval.json"
        except OSError:
            pass
        raise stages.Gate("the script is ready: read it and approve it before voice and animation work starts")

    def voice_stage(ctx):
        s = script()
        for attempt in (1, 2):
            try:
                take = deps.narrate([g["narration"] for g in s["segments"]], voice_dir, cfg["voicestudio_url"], (cfg.get("book_narrator_profile_hindi") if lang() == "Hindi" else None) or cfg["book_narrator_profile"], SEED, language=lang())
                break
            except voice.TooLong as e:
                if attempt == 2:
                    raise RuntimeError(f"the narration is still over {story.HARD_LIMIT} s after one trim: {e}") from None
                fit = story.estimate_seconds(s, lang()) * story.HARD_LIMIT / e.seconds * 0.97
                cut = story.trim(s, fit)
                if cut is None:
                    raise RuntimeError(f"the narration is {e.seconds:.0f} s, over {story.HARD_LIMIT} s, and no example segment is left to drop: shorten the script") from None
                shutil.copyfile(folder / "script.json", folder / "script.before-trim.json")
                for i, g in enumerate(cut["segments"], 1):
                    g["id"] = f"s{i:02d}"                                 # the ids run on again; each Scene ID stays with its segment
                _save(folder / "script.json", {**cut, "estimate_s": story.estimate_seconds(cut, lang()), "trimmed": True})
                s = script()
        bad = [g["id"] for g in take["segments"] if g.get("status") == "mismatch"]
        _save(voice_dir / "take.json", {**take, "unmatched_segments": bad})
        return "voice/take.json"

    def plan_stage(ctx):
        s = script()
        segs = "\n".join(f"{g['id']} [{g['purpose']}] visual: {g['visual']} | narration: {g['narration']}" for g in s["segments"])
        theatre = bool(STYLES[req()["style"]].get("theatre"))
        prompt = briefs.STAGE_PLAN.format(segments=segs, vocabulary=stage.VOCABULARY) if theatre else briefs.PLAN.format(segments=segs)
        obj, tries = story.ask_json(deps.ask("scene-plan"), prompt, lambda o: story.check_plan(o, s, theatre), tries=3 if theatre else 2)
        _save(folder / "plan.json", {**obj, "attempts": tries})
        return "plan.json"

    def assets(ctx):
        """The per-video kit: the characters and the look, drawn the same way in every scene they appear in."""
        p, style = _json(folder / "plan.json"), req()["style"]
        if STYLES[style].get("theatre"):      # the theatre's kit: the sets, the puppets (a role each) and the props this film uses
            st = [sc["stage"] for sc in p["scenes"]]
            _save(folder / "looks.json", {"style": style, "label": STYLES[style]["label"], "sets": sorted({x["set"] for x in st}), "roles": sorted({a["role"] for x in st for a in x["actors"]}),
                                          "props": sorted({q["kind"] for x in st for q in x.get("props", [])})})
            return "looks.json"
        used = sorted({r for sc in p["scenes"] for r in [sc["cast"].get("a"), sc["cast"].get("b")] if r})
        _save(folder / "looks.json", {"style": style, "label": STYLES[style]["label"], "palette": STYLES[style]["pal"], "characters": [c for c in p["characters"] if c["id"] in used], "layouts": sorted({sc["layout"] for sc in p["scenes"]})})
        return "looks.json"

    def timeline_stage(ctx):
        tl = timeline.assemble(script(), _json(folder / "plan.json"), _json(voice_dir / "take.json"))
        _save(folder / "timeline.json", {**tl, "style": req()["style"]})
        return "timeline.json"

    def timeline_check(ctx):
        errs = timeline.validate(_json(folder / "timeline.json"), _json(voice_dir / "take.json"), script(), exists=lambda f: f == timeline.AUDIO and (voice_dir / "take.wav").exists())
        if errs:
            raise ValueError("the timeline fails its check: " + "; ".join(errs))
        return "timeline.json"

    def render_stage(ctx):
        tl, take = _json(folder / "timeline.json"), _json(voice_dir / "take.json")
        files = builder.build(tl["style"], take, tl)
        res = deps.render(folder, files, voice_dir / "take.wav", cfg=cfg, db=db, log=ctx.log)
        _save(folder / "render.json", res)
        if not res["ok"]:
            raise RuntimeError(f"{res['failed']}: {res['error']}")
        return "video/renders/final.mp4"

    def output_check(ctx):
        tl, s = _json(folder / "timeline.json"), script()
        found = deps.inspect(folder / "video" / "renders" / "final.mp4")
        errs = [e for e in [rendering.validate(found, tl["duration"])] if e]
        if [x["segment"] for x in tl["scenes"]] != [g["id"] for g in s["segments"]]:
            errs.append("the scenes are not in the order of the script")
        _save(folder / "output-check.json", {"ok": not errs, "errors": errs, "found": found})
        if errs:
            raise ValueError("the finished film fails its check: " + "; ".join(errs))
        return "output-check.json"

    def finalize(ctx):
        tl, s, r = _json(folder / "timeline.json"), script(), req()
        _save(folder / "result.json", {"run_id": run_id, "book_id": r["book_id"], "chapter_n": r["chapter_n"], "version": r["version"], "style": tl["style"], "title": s["title"], "duration": tl["duration"],
                                       "final": "video/renders/final.mp4", "voice_mark": MARK, "scenes": [{"id": x["id"], "start": x["start"], "end": x["end"]} for x in tl["scenes"]]})
        con = _con(db)
        try:
            with con:
                con.execute("UPDATE runs SET length_s = ?, title = COALESCE(NULLIF(title, ''), ?) WHERE id = ?", [round(tl["duration"]), s["title"], run_id])
        finally:
            con.close()
        return "result.json"

    return {"load": load, "analysis": analysis, "script": script_stage, "script-check": script_check, "approval": approval, "voice": voice_stage, "scene-plan": plan_stage,
            "assets": assets, "timeline": timeline_stage, "timeline-check": timeline_check, "render": render_stage, "output-check": output_check, "finalize": finalize}


def run(db, run_id, runs=None, deps=None, confirm=False, log=print):
    folder = Path(runs or runs_dir()) / run_id
    deps = deps or Deps()
    return stages.run(db, run_id, folder, build_stages(db, run_id, folder, deps), names=NAMES, confirm=confirm, log=log)


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "run":
        out = run(None, sys.argv[2], confirm="--confirm" in sys.argv)
        print(out)
        sys.exit(0 if out["state"] in ("done", "waiting", "stale") else 1)
    sys.exit("usage: python -X utf8 -m book.chapter run <run_id> [--confirm]")
