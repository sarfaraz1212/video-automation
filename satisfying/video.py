"""One satisfying video, from request to finished film, as resumable stages.

python -X utf8 -m satisfying.video new --type slice --picture photo.jpg [--seconds 35] [--channel @me] [--top ...] [--end ...] [--model ...] [--effort ...]
    add --no-claude --look molten to use no Claude at all; then --top and --end are needed
python -X utf8 -m satisfying.video run <run_id>
python -X utf8 -m satisfying.video retry <run_id> [stage]
python -X utf8 -m satisfying.video testcard [--type tray]

Films are made one after another: `run` makes its film and then every film that is waiting its turn (runs.status "waiting"; not
"queued", which is the word of the n8n pipeline and would make it start these).

Files of a run: request.json (what was asked, and later edits), plan.json (Claude's reply), picture.jpg, film/ (movement and
sound), video/project (the page), video/renders/final.mp4, warnings.json, post.json.
"""
import argparse
import json
import os
import random
import shutil
import sqlite3
import sys
import time
import uuid
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))

from satisfying import briefs, builder, render  # noqa: E402

NAMES = ["prepare", "words", "simulate", "page", "render", "check", "finalize"]
SECONDS = {"reveal": 35, "tray": 30, "board": 30, "popcorn": 30, "gear": 40, "slice": 35}  # starting length of each type
SHORTEST, LONGEST = 15, 90      # every type works its movement out again for the length: more or fewer bounces, slower or faster splits
MODELS = ("claude-sonnet-5-6", "claude-opus-5-6")
EFFORTS = ("low", "medium", "high", "xhigh", "max")
LOOPS = ("board", "gear")
WAITING = "waiting its turn"
EDITS = ("top", "end", "look", "seconds")


def ask_claude(prompt, folder, request, label):
    import claude_cli
    return claude_cli.run(prompt, role="writer", cwd=str(folder), tools=("Read",), model=request["model"], effort=request["effort"],
                          label=label, timeout=1800)["text"]


@dataclass
class Deps:
    """Everything that reaches outside. Tests pass fakes."""
    ask: Callable = ask_claude
    tools: Callable = render.tools
    shrink: Callable = render.shrink_picture
    make: Callable = render.make
    film: Callable = render.film
    sheet: Callable = render.contact_sheet
    loop: Callable = render.loop_gap


# ---------- files ----------
def runs_dir():
    return Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline") / "runs"


def db_path():
    import render_queue
    return str(render_queue.db_path())


@contextmanager
def connect(db):
    """Commits on success and always closes, so Windows never keeps the file locked."""
    con = sqlite3.connect(db, timeout=30)
    try:
        with con:
            yield con
    finally:
        con.close()


def read(path, default=None):
    path = Path(path)
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else default


def write(path, value):
    path = Path(path)
    part = path.with_name(path.name + ".part")
    part.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf-8")
    part.replace(path)


def film_plan(folder):
    """Claude's plan with the edits from request.json on top."""
    request, plan = read(Path(folder) / "request.json"), read(Path(folder) / "plan.json")
    merged = {**plan, **{k: request[k] for k in EDITS if request.get(k)}}
    return {**merged, "type": request["type"], "mark": request.get("channel") or "", "seed": request["seed"]}


def warn(folder, stage, messages):
    """Replaces this stage's warnings and keeps the others."""
    path = Path(folder) / "warnings.json"
    write(path, [w for w in read(path, []) if w["stage"] != stage] + [{"stage": stage, "message": m} for m in messages])


# ---------- stages ----------
def stage_functions(deps):
    from book import story

    def prepare(ctx):
        folder, request = Path(ctx.folder), read(Path(ctx.folder) / "request.json")
        deps.tools(request.get("claude", True))
        messages = []
        if request["type"] != "gear":
            width, height = deps.shrink(folder / request["upload"], folder / "picture.jpg")
            if min(width, height) < 500:
                messages.append(f"The picture is small ({width} x {height}). It may look soft at the end.")
        warn(folder, "prepare", messages)
        return "picture.jpg" if request["type"] != "gear" else "request.json"

    def words(ctx):
        folder, request = Path(ctx.folder), read(Path(ctx.folder) / "request.json")
        if not request.get("claude", True):  # the typed words, the chosen colours and the middle of the picture
            write(folder / "plan.json", {"top": request["top"], "end": request["end"], "look": request["look"], "focus": [.5, .5], "seconds": request["seconds"],
                                         "youtube_title": request["top"], "youtube_description": "", "instagram_caption": ""})
            return "plan.json"
        prompt = briefs.words_prompt(request, "picture.jpg" if request["type"] != "gear" else None)
        obj, _ = story.ask_json(lambda text: deps.ask(text, folder, request, f"satisfying words {ctx.run_id}"), prompt, briefs.words_check(request))
        write(folder / "plan.json", {**obj, "seconds": request["seconds"]})
        return "plan.json"

    def simulate(ctx):
        plan = film_plan(ctx.folder)
        deps.make(ctx.folder, {"type": plan["type"], "seconds": plan["seconds"], "seed": plan["seed"]})
        return "film/film.json"

    def page(ctx):
        builder.build(ctx.folder, film_plan(ctx.folder))
        return "video/project/index.html"

    def render_film(ctx):
        warn(ctx.folder, "render", deps.film(ctx.folder, film_plan(ctx.folder)["seconds"], ctx.db, ctx.log))
        return "video/renders/final.mp4"

    def check(ctx):
        folder, request, plan = Path(ctx.folder), read(Path(ctx.folder) / "request.json"), film_plan(ctx.folder)
        messages = []
        if plan["type"] in LOOPS:
            alike = deps.loop(folder, plan["seconds"])
            if alike is not None and alike < .9:
                messages.append("The last frame does not match the first, so the replay may show a jump.")
        sheet = deps.sheet(folder, plan["seconds"])
        if request.get("claude", True) and not request.get("edits"):  # a render after an edit uses no Claude
            obj, _ = story.ask_json(lambda text: deps.ask(text, folder, request, f"satisfying check {ctx.run_id}"),
                                    briefs.review_prompt(plan, sheet.relative_to(folder).as_posix()), briefs.review_check)
            messages += obj["problems"]
        warn(folder, "check", messages)
        return "video/check.jpg"

    def finalize(ctx):
        folder, plan = Path(ctx.folder), film_plan(ctx.folder)
        write(folder / "post.json", {"youtube": {"title": plan["youtube_title"], "description": plan["youtube_description"]},
                                     "instagram": {"caption": plan["instagram_caption"]}})
        with connect(ctx.db) as con:      # the Publish dialog opens with this text; text the owner has already saved there is kept
            con.execute("INSERT OR IGNORE INTO publish_drafts (run_id, title, caption, tags, updated) VALUES (?, ?, ?, '', ?)",
                        [ctx.run_id, plan["youtube_title"], plan["youtube_description"], time.strftime("%Y-%m-%dT%H:%M:%S")])
            con.execute("UPDATE runs SET title = ?, length_s = ?, warnings_json = ? WHERE id = ?",
                        [plan["youtube_title"], plan["seconds"], json.dumps([w["message"] for w in read(folder / "warnings.json", [])]), ctx.run_id])
        return "post.json"

    return dict(zip(NAMES, (prepare, words, simulate, page, render_film, check, finalize)))


# ---------- actions, shared by the command line and the API ----------
def new(db, kind, picture=None, seconds=None, channel="", top="", end="", model=MODELS[0], effort="medium", suffix=".jpg", claude=True, look=None, name=""):
    """Creates a waiting run and returns its id. picture: bytes of the image, or None for the gear type. name: what the panel calls it until it has a title."""
    from book import stages

    if kind not in briefs.TYPES:
        raise ValueError(f"Unknown video type: {kind}")
    if (picture is None) != (kind == "gear"):
        raise ValueError("The gear crusher has no picture." if picture else "This video type needs a picture.")
    seconds = seconds or SECONDS[kind]
    if not SHORTEST <= seconds <= LONGEST:
        raise ValueError(f"The length must be {SHORTEST} to {LONGEST} seconds.")
    if model not in MODELS or effort not in EFFORTS:
        raise ValueError("Unknown model or effort.")
    top, end, channel = clean("top", top), clean("end", end), channel.strip()[:30]
    if look and look not in briefs.LOOKS:
        raise ValueError(f"Unknown colours: {look}")
    if not claude and not (top and end and look):
        raise ValueError("Without Claude, type the top text and the ending text, and choose the colours.")
    run_id = "os-" + uuid.uuid4().hex[:8]
    folder = runs_dir() / run_id
    folder.mkdir(parents=True)
    request = {"type": kind, "seconds": seconds, "channel": channel, "top": top, "end": end, "look": look, "claude": claude,
               "model": model, "effort": effort,
               "seed": random.SystemRandom().randrange(1, 1_000_000), "edits": 0}
    if picture is not None:
        request["upload"] = "upload" + suffix
        (folder / request["upload"]).write_bytes(picture)
    write(folder / "request.json", request)
    idea, now = briefs.TYPES[kind][0], time.strftime("%Y-%m-%dT%H:%M:%S")
    with connect(db) as con:
        con.execute("INSERT INTO runs (id, created, topic, title, length_s, platform, ratio, width, height, voice, stage, status, folder, warnings_json, workspace)"
                    " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    [run_id, now, idea, f"{name.strip()[:60]} ({idea})" if name.strip() else idea, None, "satisfying video", "9:16", 1080, 1920, "none", WAITING, "waiting", str(folder), "[]", "satisfying"])
    stages.init(db, run_id, NAMES)
    return run_id


def clean(key, value):
    value = " ".join((value or "").split())
    if len(value) > briefs.LIMITS[key] or not value.isascii():
        raise ValueError(f"The {'top' if key == 'top' else 'ending'} text can have at most {briefs.LIMITS[key]} plain characters.")
    return value


def edit(db, run_id, top=None, end=None, look=None, seconds=None):
    """Changes words, colours or length, then marks everything from the movement on to be made again."""
    path = runs_dir() / run_id / "request.json"
    request = read(path)
    if top:
        request["top"] = clean("top", top)
    if end:
        request["end"] = clean("end", end)
    if look:
        if look not in briefs.LOOKS:
            raise ValueError(f"Unknown colours: {look}")
        request["look"] = look
    if seconds:
        if not SHORTEST <= seconds <= LONGEST:
            raise ValueError(f"The length must be {SHORTEST} to {LONGEST} seconds.")
        request["seconds"] = seconds
    request["edits"] += 1
    write(path, request)
    again(db, run_id, "simulate")


def again(db, run_id, stage):
    """`stage` goes back to pending and everything after it is made again; the run gets in line. Nothing is deleted."""
    from book import stages

    stages.retry(db, run_id, stage, NAMES)
    for row in stages.status(db, run_id, NAMES)[NAMES.index(stage) + 1:]:      # a later stage that failed on the old film must not stay failed
        if row["status"] == "failed":
            stages.retry(db, run_id, row["stage"], NAMES)
    with connect(db) as con:
        con.execute("UPDATE runs SET status = 'waiting', stage = ? WHERE id = ?", [WAITING, run_id])


def claim(db):
    """The film whose turn it is, now marked running; None while one is being made or none is waiting. One transaction, so two callers never get the same film."""
    from book import stages

    with connect(db) as con:
        con.execute("BEGIN IMMEDIATE")
        if con.execute("SELECT 1 FROM runs WHERE workspace = 'satisfying' AND status = 'running'").fetchone():
            return None
        row = con.execute("SELECT id FROM runs WHERE workspace = 'satisfying' AND status = 'waiting' ORDER BY rowid LIMIT 1").fetchone()
        if row:
            stages.beat(runs_dir() / row[0])      # alive from the moment it is running
            con.execute("UPDATE runs SET status = 'running' WHERE id = ?", [row[0]])
        return row[0] if row else None


def run(db, run_id, deps=None, log=print):
    from book import stages

    folder = runs_dir() / run_id
    return stages.run(db, run_id, folder, stage_functions(deps or Deps()), names=NAMES, confirm=True, log=log)      # confirm: what a retry made stale is made again


def testcard(kind="tray", log=print):
    """A short film from fixture files: no Claude, no run row. Proves node, HyperFrames, ffmpeg, fonts and the queue."""
    folder = runs_dir() / "satisfying-testcard" / kind
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    plan = {**read(Path(__file__).parent / "fixtures" / "testcard" / "plan.json"), "type": kind, "seconds": 12, "seed": 7}
    if kind != "gear":
        shutil.copy2(Path(__file__).parent / "fixtures" / "testcard" / "picture.jpg", folder / "picture.jpg")
    render.make(folder, {"type": kind, "seconds": plan["seconds"], "seed": plan["seed"]})
    builder.build(folder, plan)
    for message in render.film(folder, plan["seconds"], db_path(), log):
        log(f"warning: {message}")
    return folder / "video" / "renders" / "final.mp4"


def main(argv=None):
    parser = argparse.ArgumentParser(prog="satisfying.video")
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("new")
    p.add_argument("--type", required=True, choices=list(briefs.TYPES))
    p.add_argument("--picture")
    p.add_argument("--seconds", type=int)
    for name in ("channel", "top", "end"):
        p.add_argument(f"--{name}", default="")
    p.add_argument("--look", choices=list(briefs.LOOKS))
    p.add_argument("--no-claude", action="store_true")
    p.add_argument("--model", default=MODELS[0], choices=MODELS)
    p.add_argument("--effort", default="medium", choices=EFFORTS)
    p = sub.add_parser("run")
    p.add_argument("run_id")
    p.add_argument("--launched", action="store_true", help=argparse.SUPPRESS)      # by the API, which has already beaten for this run
    p = sub.add_parser("retry")
    p.add_argument("run_id")
    p.add_argument("stage", nargs="?", choices=NAMES)
    p = sub.add_parser("testcard")
    p.add_argument("--type", default="tray", choices=list(briefs.TYPES))
    a = parser.parse_args(argv)
    if a.command == "testcard":
        print(testcard(a.type))
        return 0
    db = db_path()
    if a.command == "new":
        picture = Path(a.picture) if a.picture else None
        print(new(db, a.type, picture.read_bytes() if picture else None, a.seconds, a.channel, a.top, a.end, a.model, a.effort,
                  picture.suffix.lower() if picture else ".jpg", not a.no_claude, a.look, picture.stem if picture else ""))
        return 0
    from book import stages
    if not getattr(a, "launched", False) and stages.alive(runs_dir() / a.run_id):
        print("This video is being made already.")
        return 2
    if a.command == "retry":
        stage = a.stage or next((row["stage"] for row in stages.status(db, a.run_id, NAMES) if row["status"] in ("failed", "running")), None)
        if not stage:
            print("No step has failed: name the step to make again.")
            return 2
        again(db, a.run_id, stage)
    out = run(db, a.run_id)
    print(json.dumps(out), flush=True)
    while run_id := claim(db):
        with (runs_dir() / run_id / "pipeline.log").open("a", encoding="utf-8") as own:
            run(db, run_id, log=lambda *text: print(*text, file=own, flush=True))
    return 0 if out["state"] == "done" else 1


if __name__ == "__main__":
    raise SystemExit(main())
