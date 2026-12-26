"""A Space film, start to finish: the stages of book/stages.py wired to the film plan, its fact check, the one approval, the Take, the Scene writer and the render.
    python -X utf8 -m space.video new "<idea>" [--no-voice] [--language Hindi] [--seconds 60]     makes the plan and stops for approval
    python -X utf8 -m space.video approve <run_id>
    python -X utf8 -m space.video feedback <run_id> [--answer q1="..."]... [--note "..."]
    python -X utf8 -m space.video run <run_id> [--confirm]
    python -X utf8 -m space.video retry <run_id> [stage]
    python -X utf8 -m space.video testcard
"""
import argparse
import hashlib
import json
import os
import shutil
import sqlite3
import sys
import time
import uuid
from contextlib import contextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

from book import stages, story, voice
from book import render as booking
from book.chapter import LANGUAGE_RULE

from . import assets, briefs, builder, check, facts, plan, scenes, timeline
from . import render as rendering

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import render_queue  # noqa: E402

FIXTURE = Path(__file__).resolve().parent / "fixtures" / "testcard"
NAMES = ["plan", "fact-check", "approval", "voice", "timeline", "assets", "scenes", "film-check", "render", "output-check", "finalize"]
PLAN_MODEL, PLAN_EFFORT = "claude-opus-5-6", "xhigh"
WRITER_MODEL, WRITER_EFFORT = "claude-sonnet-5-6", "xhigh"
MARK = booking.MARK
DRAWN = ("blackhole", "nebula", "galaxy", "comet")       # builders that draw from imagination: their Scenes are tagged "Illustration"


def claude(prompt, *, cwd, label, model, effort, tools=("Read",), timeout=1800):
    """The model, through the one Claude wrapper (one session at a time on this PC)."""
    import claude_cli
    return claude_cli.run(prompt, role="writer", cwd=str(cwd), tools=tools, model=model, effort=effort, label=label, timeout=timeout)["text"]


@dataclass
class Deps:
    """What the pipeline reaches outside itself for; tests hand in fakes."""
    ask: Callable = claude
    narrate: Callable = voice.narrate
    render: Callable = rendering.render_film
    inspect: Callable = booking.inspect
    size: Callable = rendering.size
    probe: Callable = check.probe
    film_check: Callable = check.film_check
    page: Callable = facts.fetch_page
    fetch: Callable = assets.fetch
    catalogue: dict = None
    bodies_dir: Path = plan.BODIES_DIR
    cfg: dict = field(default_factory=dict)

    def __post_init__(self):
        self.cfg = self.cfg or envcfg.load()
        self.catalogue = self.catalogue or assets.catalogue()


@contextmanager
def _con(db):
    con = sqlite3.connect(db or render_queue.db_path(), timeout=30)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()


def _json(path, default=None):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except OSError:
        if default is None:
            raise
        return default


def _save(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(json.dumps(data, ensure_ascii=False, indent=1).encode("utf-8"))


def _sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def runs_dir():
    return Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline") / "runs"


def _now():
    return time.strftime("%Y-%m-%dT%H:%M:%S")


# ---------------------------------------------------------------- what the user does
def create(db, idea, voiced=True, language="English", seconds=60, runs=None):
    idea = " ".join((idea or "").split())
    if not 10 <= len(idea) <= 1000:
        raise ValueError("the idea is 10 to 1000 characters")
    if language not in story.LANGUAGES:
        raise ValueError(f"unknown language {language!r}: {', '.join(story.LANGUAGES)}")
    if not 15 <= seconds <= 150:
        raise ValueError("the length is 15 to 150 seconds")
    run_id = f"sp-{uuid.uuid4().hex[:8]}"
    folder = Path(runs or runs_dir()) / run_id
    now = _now()
    _save(folder / "request.json", {"run_id": run_id, "idea": idea, "voice": bool(voiced), "language": language, "seconds": seconds, "created": now})
    with _con(db) as con:
        con.execute("INSERT INTO runs (id, created, topic, title, length_s, platform, ratio, width, height, voice, stage, status, folder, warnings_json, workspace) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    [run_id, now, idea, idea[:60], None, "space video", "9:16", 1080, 1920, "Space narrator (VoiceStudio)" if voiced else "none", "queued", "running", str(folder),
                     json.dumps([MARK] if voiced else []), "space"])
    stages.init(db, run_id, NAMES)
    return run_id


def _folder(run_id, runs):
    folder = Path(runs or runs_dir()) / run_id
    if not (folder / "request.json").is_file():
        raise ValueError(f"no Space run {run_id}")
    return folder


def _idle(folder):
    if stages.alive(folder):
        raise ValueError("the run is working: wait until it stops")


def approve(run_id, runs=None):
    """The user's yes to the plan as it is now. Refused while a question is open."""
    folder = _folder(run_id, runs)
    _idle(folder)
    report = _json(folder / "facts.json", {})
    if report.get("plan_sha") != (_sha(folder / "plan.json") if (folder / "plan.json").is_file() else ""):
        raise ValueError("there is no checked plan to approve yet: run it first")
    if report["open"]:
        raise ValueError(f"{len(report['open'])} questions are open: answer them first ({', '.join(q['id'] for q in report['open'])})")
    _save(folder / "approval.json", {"plan_sha": report["plan_sha"], "at": _now()})


def feedback(db, run_id, answers=None, note="", runs=None):
    """Answers and a note from the gate. Returns the stage that runs again; start the run with confirm=True."""
    folder = _folder(run_id, runs)
    _idle(folder)
    answers = {k: str(v).strip() for k, v in (answers or {}).items() if str(v).strip()}
    note = (note or "").strip()
    if not answers and not note:
        raise ValueError("give an answer or a note")
    if not (folder / "plan.json").is_file():
        raise ValueError("there is no plan to change yet: retry the plan stage")
    report = _json(folder / "facts.json", {})
    asked = {q["id"]: q for q in report.get("open", [])}
    if unknown := [k for k in answers if k not in asked]:
        raise ValueError(f"no open question {', '.join(unknown)}: the open ones are {', '.join(asked) or 'none'}")
    claims = {f"fact-{f['id']}": f["claim"] for f in report["facts"]}
    kept = [claims[k] for k, v in answers.items() if k in claims and v == "Keep it"]
    if kept:
        _save(folder / "accepted.json", sorted({*_json(folder / "accepted.json", []), *kept}))
    stage = "fact-check"
    if note or len(kept) != len(answers):
        stage = "plan"
        _save(folder / "feedback.json", [*_json(folder / "feedback.json", []), {"at": _now(), "answers": [{"id": k, "question": asked[k]["question"], "answer": v} for k, v in answers.items()], "note": note}])
    stages.retry(db, run_id, stage, NAMES)
    for row in stages.status(db, run_id, NAMES)[NAMES.index(stage) + 1:]:      # a stage that failed on the old plan must not stay failed
        if row["status"] == "failed":
            stages.retry(db, run_id, row["stage"], NAMES)
    return stage


def retry(db, run_id, stage=None, runs=None):
    """A failed (or interrupted) stage back to pending; start the run with confirm=True."""
    _idle(_folder(run_id, runs))
    stage = stage or next((r["stage"] for r in stages.status(db, run_id, NAMES) if r["status"] in ("failed", "running")), None)
    if not stage:
        raise ValueError("no stage has failed: name the stage to make again")
    stages.retry(db, run_id, stage, NAMES)
    return stage


# ---------------------------------------------------------------- the stages
def film_assets(folder):
    """What builder.build and the Scene writer need of a run's assets.json."""
    a = _json(folder / "assets.json")
    return {"catalogue": a["catalogue"], "custom": {i: folder / f for i, f in a["custom"].items()}, "voice": folder / "voice" / "take.wav"}


def sizes(film, known):
    """{body id: real mean radius in km} of the plan's bodies that have one."""
    return {b["id"]: r for b in film["bodies"] if (r := plan.radius_km(b, known))}


def build_stages(db, run_id, folder, deps):
    folder = Path(folder)
    cfg = deps.cfg
    req = lambda: _json(folder / "request.json")
    film = lambda: _json(folder / "plan.json")
    tl_ = lambda: _json(folder / "timeline.json")
    final = folder / "video" / "renders" / "final.mp4"

    def writer(label):
        return lambda prompt: deps.ask(prompt, cwd=folder, label=f"space {label}", model=WRITER_MODEL, effort=WRITER_EFFORT)

    def known():
        return plan.known(deps.bodies_dir, deps.catalogue)

    def plan_stage(ctx):
        r, rounds = req(), _json(folder / "feedback.json", [])
        previous = _json(folder / "plan.json", {})
        cat, numbers = known(), facts.bodies()
        want = r["seconds"] * story.WORDS_PER_SECOND[r["language"]]
        fields = dict(IDEA=r["idea"], SECONDS=r["seconds"], WORDS=round(want * (1 if r["voice"] else briefs.SILENT_SHARE)), LANGUAGE=r["language"], LANGUAGE_RULE=LANGUAGE_RULE[r["language"]],
                      VOICE=briefs.VOICED if r["voice"] else briefs.SILENT,
                      BODIES_JSON=json.dumps({b: {k: v["value"] for k, v in f.items()} for b, f in numbers.items()}, separators=(",", ":")),
                      CATALOGUE="\n".join(f"{i}: {e['what']}" for i, e in cat.items()), BUILDERS="\n".join(f"{k}: {v}" for k, v in plan.BUILDERS.items()),
                      TEMPLATE=briefs.fill(briefs.TEMPLATE, MIN_WORDS=round(0.8 * want), MAX_WORDS=int(1.15 * want)))
        if previous and rounds:
            last, report = rounds[-1], _json(folder / "facts.json", {}).get("facts", [])
            old = {**previous, "scenes": [{k: v for k, v in s.items() if k != "scene_id"} for s in previous["scenes"]]}
            prompt = briefs.fill(briefs.REVISE, **fields, PLAN=json.dumps(old, ensure_ascii=False, indent=1),
                                 ANSWERS="\n".join(f"{a['id']}: {a['question']} -> {a['answer']}" for a in last["answers"]) or "(nothing)", NOTE=last["note"] or "(none)",
                                 FACT_REPORT="\n".join(f"{f['id']} [{f['status']}] {f['claim']}: {f['detail']}" for f in report))
        else:
            prompt = briefs.fill(briefs.PLAN, **fields)
        def ask(text):      # the reply is kept: a plan refused twice can still be read
            reply = deps.ask(text, cwd=folder, label="space plan", model=PLAN_MODEL, effort=PLAN_EFFORT, tools=("WebSearch", "WebFetch"), timeout=3600)
            (folder / "plan.reply.txt").write_text(reply, encoding="utf-8")
            return reply
        obj, _ = story.ask_json(ask, prompt, lambda o: plan.check_plan(o, r, cat))
        plan.assign_ids(obj, previous)
        if previous:
            n = 1
            while (folder / f"plan.v{n}.json").exists():
                n += 1
            (folder / "plan.json").replace(folder / f"plan.v{n}.json")
        _save(folder / "plan.json", obj)
        with _con(db) as con:
            con.execute("UPDATE runs SET title = ? WHERE id = ?", [obj["title"], run_id])
        return "plan.json"

    def fact_check(ctx):
        report = facts.verify(film(), _json(folder / "accepted.json", []), fetch=deps.page)
        _save(folder / "facts.json", {**report, "plan_sha": _sha(folder / "plan.json")})
        return "facts.json"

    def approval(ctx):
        open_ = _json(folder / "facts.json")["open"]
        if not open_ and _json(folder / "approval.json", {}).get("plan_sha") == _sha(folder / "plan.json"):
            return "approval.json"
        raise stages.Gate(f"{len(open_)} open questions to answer" if open_ else "the plan is ready: read it and approve it")

    def voice_stage(ctx):
        take = timeline.make_take(film(), req(), folder / "voice", cfg, deps.narrate)
        bad = [s["id"] for s in take["segments"] if s.get("status") == "mismatch"]
        _save(folder / "voice" / "take.json", {**take, "unmatched_segments": bad})
        return "voice/take.json"

    def timeline_stage(ctx):
        p, cat = film(), known()
        drawn = {b["id"] for b in p["bodies"] if (b["source"] == "builder" and b["builder"] in DRAWN) or cat.get(b["id"], {}).get("illustration")}
        tl = timeline.assemble(p, _json(folder / "voice" / "take.json"), drawn)
        _save(folder / "timeline.json", tl)
        if errs := timeline.validate(tl):
            raise ValueError("the timeline fails its check: " + "; ".join(errs))
        return "timeline.json"

    def plan_bodies():
        return {b["id"]: b for b in film()["bodies"]}

    def assets_stage(ctx):
        tl, mine, cat = tl_(), plan_bodies(), known()
        used = sorted({b for s in tl["scenes"] for b in s["bodies"]})
        entries = {i: cat[i] for i in used if i in cat and cat[i].get("kind") != "custom"}
        entries.update({i: e for i, e in deps.catalogue.items() if e.get("kind") == "sky"})      # every Scene's sky
        deps.fetch(list(entries.values()), log=ctx.log)
        out = {"catalogue": entries, "custom": {}, "warnings": {}}
        have = {"catalogue": entries, "custom": {}, "voice": folder / "voice" / "take.wav"}
        for i in used:
            if mine[i]["source"] == "custom":
                got = scenes.write_body(folder, i, mine[i]["build"], tl["look"], have, writer(f"body {i}"), cfg, deps.probe)
                if got["warnings"]:
                    out["warnings"][i] = got["warnings"]
            elif i not in entries and cat.get(i, {}).get("kind") == "custom":      # made for an earlier film
                (folder / "bodies").mkdir(exist_ok=True)
                shutil.copyfile(cat[i]["module"], folder / "bodies" / f"{i}.js")
            else:
                continue
            out["custom"][i] = f"bodies/{i}.js"
        (folder / "credits.txt").write_text(assets.credits(entries.values()), encoding="utf-8")
        _save(folder / "assets.json", out)
        return "assets.json"

    def scenes_stage(ctx):
        tl, have, mine, km = tl_(), film_assets(folder), plan_bodies(), sizes(film(), known())
        for i, s in enumerate(tl["scenes"]):
            ctx.log(f"[scenes] {i + 1} of {len(tl['scenes'])}: {s['id']}")
            scenes.write_scene(folder, tl, i, mine, have, km, writer(f"scene {s['id']}"), cfg, deps.probe)
        return "scenes"

    def film_check_stage(ctx):
        tl = tl_()
        project = builder.build(folder, tl, folder / "scenes", film_assets(folder))
        found = deps.film_check(project, tl, sizes(film(), known()), cfg)
        _save(folder / "film-check.json", found)
        if not found["ok"]:
            hard = [f for f in found["faults"] if f["kind"] == "hard"]
            for f in hard:      # a Scene at fault is written again when `scenes` is retried
                if f["scene"].startswith("sc-") and "," not in f["scene"]:
                    (folder / "scenes" / f"{f['scene']}.json").unlink(missing_ok=True)
            raise ValueError("the film fails its check (retry the scenes stage to rewrite a named Scene): " + "; ".join([f["message"] for f in hard] + [json.dumps(e, ensure_ascii=False) for e in found["errors"]]))
        return "film-check.json"

    def render_stage(ctx):
        res = deps.render(folder, tl_(), cfg=cfg, db=db, log=ctx.log)
        _save(folder / "render.json", res)
        if not res["ok"]:
            raise RuntimeError(f"{res['failed']}: {res['error']}")
        return "video/renders/final.mp4"

    def output_check(ctx):
        tl = tl_()
        found, size = deps.inspect(final), tuple(deps.size(final))
        errs = [e for e in [booking.validate(found, tl["duration"])] if e]
        if size != (1080, 1920, 30):
            errs.append(f"the film is {size[0]}x{size[1]} at {size[2]} fps, not 1080x1920 at 30")
        if [s["id"] for s in tl["scenes"] if s["purpose"] != "travel"] != [s["scene_id"] for s in film()["scenes"]]:
            errs.append("the scenes are not in the order of the plan")
        _save(folder / "output-check.json", {"ok": not errs, "errors": errs, "found": found, "size": size})
        if errs:
            raise ValueError("the finished film fails its check: " + "; ".join(errs))
        return "output-check.json"

    def finalize(ctx):
        tl, r = tl_(), req()
        warnings = {s["id"]: w for s in tl["scenes"] if (w := _json(folder / "scenes" / f"{s['id']}.json", {}).get("warnings"))}
        _save(folder / "result.json", {"run_id": run_id, "title": tl["title"], "duration": tl["duration"], "final": "video/renders/final.mp4", "voice_mark": MARK if r["voice"] else None,
                                       "scenes": [{"id": s["id"], "start": s["start"], "end": s["end"]} for s in tl["scenes"]], "warnings": warnings})
        for i, b in plan_bodies().items():      # a custom Body becomes a known one for later films
            made, keep = folder / "bodies" / f"{i}.js", Path(deps.bodies_dir) / f"{i}.js"
            if b["source"] == "custom" and made.is_file() and not keep.exists():
                keep.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(made, keep)
        with _con(db) as con:
            con.execute("UPDATE runs SET length_s = ?, title = ? WHERE id = ?", [round(tl["duration"]), tl["title"], run_id])
        return "result.json"

    return {"plan": plan_stage, "fact-check": fact_check, "approval": approval, "voice": voice_stage, "timeline": timeline_stage, "assets": assets_stage, "scenes": scenes_stage,
            "film-check": film_check_stage, "render": render_stage, "output-check": output_check, "finalize": finalize}


def run(db, run_id, runs=None, deps=None, confirm=False, log=print):
    folder = _folder(run_id, runs)
    deps = deps or Deps()
    return stages.run(db, run_id, folder, build_stages(db, run_id, folder, deps), names=NAMES, confirm=confirm, log=log)


# ---------------------------------------------------------------- the terminal
def summary(db, run_id, out, runs=None):
    """What the user needs to read after a run has stopped."""
    folder = _folder(run_id, runs)
    lines = [f"run {run_id}: {out['state']}" + (f" at {out['stage']}" if out["stage"] else ""), f"folder {folder}"]
    cli = "python -X utf8 -m space.video"
    if out["state"] == "failed":
        row = next(r for r in stages.status(db, run_id, NAMES) if r["stage"] == out["stage"])
        lines += [row["error"] or "", f"next: {cli} retry {run_id}"]
    elif out["state"] == "waiting":
        film, report = _json(folder / "plan.json"), _json(folder / "facts.json")
        lines.append(f"\n{film['title']}")
        for s in film["scenes"]:
            lines.append(f"\nScene {s['scene']} ({s['purpose']}, scale {s['scale']}): {', '.join(s['bodies'])}")
            lines += [f"  {x['text']}\n      beat: {x['beat']}" + (f"\n      label: {x['label']['text']}" if x.get("label") else "") for x in s["sentences"]]
        lines.append("\nFacts")
        lines += [f"  {f['id']} [{f['status']}] {f['claim']}" for f in report["facts"]]
        if report["open"]:
            lines.append("\nOpen questions")
            lines += [f"  {q['id']}: {q['question']}\n      options: {' | '.join(q.get('options') or [])}" for q in report["open"]]
            lines.append(f'\nnext: {cli} feedback {run_id} --answer ID="..." [--note "..."]')
        else:
            lines.append(f"\nnext: {cli} approve {run_id}, then {cli} run {run_id}")
    elif out["state"] == "stale":
        lines.append(f"next: {cli} run {run_id} --confirm")
    else:
        lines.append(str(folder / "video" / "renders" / "final.mp4"))
    return "\n".join(lines)


def testcard(folder=ROOT / "pipeline" / "runs" / "space-testcard"):
    """Fixture files in, a 6 second silent MP4 out."""
    tl = _json(FIXTURE / "timeline.json")
    used = _json(FIXTURE / "assets.json")
    assets.fetch(used["catalogue"].values())
    errors = timeline.validate(tl)
    if errors:
        raise SystemExit("; ".join(errors))
    timeline.silent_wav(folder / "voice" / "take.wav", tl["scenes"][-1]["sentences"][-1]["end"] - timeline.LEAD)
    project = builder.build(folder, tl, FIXTURE / "scenes", used)
    found = check.film_check(project, tl, {i: e["radius_km"] for i, e in used["catalogue"].items() if "radius_km" in e})
    if not found["ok"]:
        raise SystemExit("film check: " + json.dumps([f for f in found["faults"] if f["kind"] == "hard"] + found["errors"], ensure_ascii=False))
    for f in found["faults"]:
        print("warning:", f["message"])
    res = rendering.render_film(folder, tl)
    if not res["ok"]:
        raise SystemExit(f"{res['failed']}: {res['error']}")
    print(res["final"])
    return res


def main(argv, db=None):
    ap = argparse.ArgumentParser(prog="python -X utf8 -m space.video")
    sub = ap.add_subparsers(dest="command", required=True)
    new = sub.add_parser("new")
    new.add_argument("idea")
    new.add_argument("--no-voice", action="store_true")
    new.add_argument("--language", default="English")
    new.add_argument("--seconds", type=int, default=60)
    for name in ("run", "approve", "feedback", "retry"):
        sub.add_parser(name).add_argument("run_id")
    sub.choices["run"].add_argument("--confirm", action="store_true")
    sub.choices["run"].add_argument("--launched", action="store_true", help=argparse.SUPPRESS)      # by the API, which has already beaten for this run
    sub.choices["retry"].add_argument("stage", nargs="?", choices=NAMES)
    sub.choices["feedback"].add_argument("--answer", action="append", default=[], metavar="ID=TEXT")
    sub.choices["feedback"].add_argument("--note", default="")
    sub.add_parser("testcard")
    a = ap.parse_args(argv)
    if a.command == "testcard":
        testcard()
        return 0
    try:
        if a.command == "new":
            run_id, confirm = create(db, a.idea, not a.no_voice, a.language, a.seconds), False
            print(f"run {run_id}", flush=True)
        else:
            run_id, confirm = a.run_id, a.command != "run" or a.confirm
        if a.command == "approve":
            approve(run_id)
            print(f"approved. next: python -X utf8 -m space.video run {run_id}")
            return 0
        if a.command == "feedback":
            if bad := [x for x in a.answer if "=" not in x]:
                raise ValueError(f"an answer is ID=TEXT, not {bad[0]!r}")
            feedback(db, run_id, dict(x.split("=", 1) for x in a.answer), a.note)
        if a.command == "retry":
            retry(db, run_id, a.stage)
        if not getattr(a, "launched", False):
            _idle(_folder(run_id, None))
        out = run(db, run_id, confirm=confirm)
    except ValueError as e:
        print(e)
        return 2
    print(summary(db, run_id, out))
    return 0 if out["state"] in ("done", "waiting", "stale") else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
