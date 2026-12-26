"""The shot plan: a fresh Claude session writes <film dir>\\storyboard.json from the script, the research and the prompts folder.

    python -I -X utf8 scripts\\storyboard.py <film dir> [--brief brief.json] [--script script.md] [--research file ...] [--rounds 1]

The film dir needs narration\\lines.json ({"lines": [{"id", "scene", "text"}]}); film.json and draft word times are made when missing.
The writer may run the check itself. Whatever it still gets wrong goes back to a new session, up to `rounds` times; what is left is
reported, never hidden. Then film.json gets what the plan decides (pauses, haze colours, chosen cuts, the shot names).
"""
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import claude_cli
import spec
import draft_words as dw
import envcfg
import guard
import storyboard_check as sc

ROOT = Path(__file__).resolve().parent.parent
PROMPT = ROOT / "agents" / "storyboard.md"
EXAMPLES = (("storyboard-zorawar.json", ROOT / "kit" / "fixtures" / "zorawar"),
            ("storyboard-akali.json", ROOT / "agents" / "examples" / "akali"),
            ("storyboard-nalwa.json", ROOT / "agents" / "examples" / "nalwa"))


def read_lines(film_dir):
    return json.loads((Path(film_dir) / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]


def setup(film_dir, voice="elevenlabs", film_id=None):
    """film.json (the order and the line of each scene) and draft word times, only where there is none."""
    film_dir = Path(film_dir)
    lines = read_lines(film_dir)
    f = film_dir / "film.json"
    conf = json.loads(f.read_text(encoding="utf-8")) if f.is_file() else {}
    if not conf.get("order"):
        order = [l["scene"] for l in lines]
        conf = {"id": film_id or conf.get("id") or film_dir.resolve().parent.name, "createdAt": time.strftime("%Y-%m-%dT00:00:00.000Z"), "fps": 30,
                "order": order, "line": {l["scene"]: l["id"] for l in lines}, "lead": dw.LEAD, "endingHold": dw.ENDING_HOLD,
                "tail": {s: dw.HOOK_TAIL if i == 0 else dw.TAIL for i, s in enumerate(order[:-1])}, **conf}
        f.write_text(json.dumps(conf, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if not (film_dir / "narration" / "words.json").is_file():
        dw.write(film_dir, voice)
    return conf


def apply_plan(film_dir, sb, voice="elevenlabs"):
    """What the plan decides, written into film.json; draft word times are redrawn with the plan's pauses."""
    film_dir = Path(film_dir)
    f = film_dir / "film.json"
    conf = json.loads(f.read_text(encoding="utf-8"))
    haze, cuts, waive, shots = {}, [], [], {}
    previous = None
    for scene in sb["scenes"]:
        shots[scene["id"]] = " ".join(s["id"] for s in scene["shots"])
        for i, s in enumerate(scene["shots"]):
            tr = s.get("transition") or {}
            if i == 0 and previous:
                if tr.get("kind") == "haze":
                    haze[f"{previous}|{scene['id']}"] = tr["color"]
                elif tr.get("kind") == "cut" and tr.get("reason"):
                    waive.append({"check": "seam-transition", "match": f"{previous} to {scene['id']}", "reason": tr["reason"]})
            elif i and tr.get("kind") == "cut":   # a plain cut inside a scene is the default; the kit's seam check reads this list
                cuts.append({"scene": scene["id"], "from": scene["shots"][i - 1]["id"], "to": s["id"], "reason": tr.get("reason") or "a plain cut"})
        previous = scene["id"]
    kit = dict(conf.get("kitChecks", {}))
    kit["hardCuts"] = cuts
    kit["waive"] = [w for w in kit.get("waive", []) if w.get("check") != "seam-transition"] + waive
    kit["march"] = [{"scene": scene["id"], "shot": s["id"]} for scene in sb["scenes"] for s in scene["shots"] if s.get("march")]
    texts = {l["id"]: l["text"] for l in read_lines(film_dir)}
    conf.update(haze=haze, kitChecks=kit, expectShots=shots, pauses=sb.get("pauses", {}),
                fatehLines=[i for i, t in texts.items() if "फ़तेह" in sc.nfc(t) or sc.nfc("फ़तह") in sc.nfc(t)])
    f.write_text(json.dumps(conf, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    words = json.loads((film_dir / "narration" / "words.json").read_text(encoding="utf-8"))
    if all(w.get("draft") for w in words.values()):
        dw.write(film_dir, voice, silence=(film_dir / "voice").is_dir())
    return conf


def examples_for(film_dir):
    """The example storyboards to show, never one that plans this very script."""
    mine = {sc.nfc(l["text"]) for l in read_lines(film_dir)}
    out = []
    for name, folder in EXAMPLES:
        theirs = [sc.nfc(l["text"]) for l in read_lines(folder)]
        if sum(t in mine for t in theirs) <= len(theirs) / 2:
            out.append((ROOT / "agents" / "examples" / name, folder))
    return out


def plan_file(script):
    """The order of battle the script writer wrote beside the script, or None."""
    p = Path(script).parent / "battles.json" if script else None
    return p if p and p.is_file() else None


def check_command(film_dir, out, research, cfg, plan_path=None):
    prefix = f'"{Path(cfg["python"]).as_posix()}" -X utf8 "{(ROOT / "scripts" / "storyboard_check.py").as_posix()}"'
    extra = "".join(f' --research "{Path(r).as_posix()}"' for r in research)
    if plan_path:
        extra += f' --battles "{Path(plan_path).as_posix()}"'
    return prefix, f'{prefix} "{Path(out).as_posix()}" --film "{Path(film_dir).as_posix()}"{extra} --fit'


def fill(template, values):
    for k, v in values.items():
        template = template.replace("{{" + k + "}}", str(v))
    return template


MARK = "# Output contract"


def words_table(film_dir):
    """Every line's words with their times, its scene, where the scene starts and its length: the planner worked these out with Bash scripts
    (~10 turns) before the audit of 2026-12-15. "" when the film has no film.json or words.json yet."""
    film_dir = Path(film_dir)
    try:
        film = json.loads((film_dir / "film.json").read_text(encoding="utf-8"))
        words = json.loads((film_dir / "narration" / "words.json").read_text(encoding="utf-8"))
        times = dw.scene_times(film, words)
        rows = []
        for sid in film["order"]:
            lid = film["line"][sid]
            start, length = times[sid]
            said = " ".join(f"{w['w']}@{w['t']:.2f}" for w in words[lid]["words"])
            rows.append(f"- `{lid}` (scene `{sid}`, starts at {start:.2f} s of the film, {length:.2f} s long): {said}")
        return "\n".join(rows)
    except (OSError, ValueError, KeyError, TypeError):
        return ""


def blocks_table(root=ROOT):
    """The kit's blocks by group, each with what it draws (cut to about 90 characters), from kit/blocks.json: the planner read the whole 44k file."""
    by = {}
    for name, e in json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"].items():
        d = " ".join(re.sub(r"[-=]{3,}", " ", e.get("draws") or "").split())     # no comment dividers from the sources
        if d.endswith("see its source"):
            d = ""
        elif len(d) > 90:
            d = d[:90].rsplit(" ", 1)[0] + "…"
        pending = " (pending approval)" if e.get("status") not in (None, "approved") else ""
        by.setdefault(e.get("group", "other"), []).append(f"`{name}`" + (f" {d}" if d else "") + pending)
    return "\n".join(f"- {g}: " + "; ".join(v) for g, v in sorted(by.items()))


def on_hand(film_dir):
    """The section put before the output contract: what the planner used to compute or dig out itself."""
    table = words_table(film_dir)
    return "\n\n".join([
        "# On hand (computed by the pipeline from the inputs above: use these, do not work them out again)",
        "## Word times (input 3)",
        "Each line: its id, its scene, where the scene starts in the film and its length, then every word as word@seconds into the line's own "
        "voice clip. A shot's `at` names one of these words. Do not open words.json or write a script to read it."
        if table else "No word times yet: read input 3.",
        table,
        "## The kit's blocks (input 7), by group: the name, then what it draws",
        "Name blocks exactly as written here. Open a block card only to settle what a block can show; never read `kit/blocks.json` whole.",
        blocks_table(),
        "## The check",
        "Run the check command (step 5): it prints each problem and what is wrong. Do not open `storyboard_check.py` or any other script to learn "
        "the rules; they are in The bar.",
    ])


def build_prompt(film_dir, out, brief=None, script=None, research=(), cfg=None, film_id="film"):
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir)
    lib = sc.library_entries()
    said = " ".join(l["text"] for l in read_lines(film_dir))
    cards = ", ".join(f"`{(ROOT / 'prompts' / 'library' / e['card']).as_posix()}`" for e in lib if any(sc._mentions(said, n) for n in e["names"])) or "none match"
    examples = "; ".join(f"`{a.as_posix()}` (its lines: `{b.as_posix()}/narration/lines.json`)" for a, b in examples_for(film_dir))
    none = lambda v, why: f"`{Path(v).as_posix()}`" if v else why
    text = fill(PROMPT.read_text(encoding="utf-8"), {
        "brief": none(brief, "(none)"), "script": none(script, "(none: plan from the lines)"),
        "research": ", ".join(f"`{Path(r).as_posix()}`" for r in research) or "(none: claim nothing the lines do not say)",
        "film": film_dir.as_posix(), "root": ROOT.as_posix(), "cards": cards, "examples": examples, "out": Path(out).as_posix(),
        "film_id": film_id, "check": check_command(film_dir, out, research, cfg, plan_file(script))[1], "notes": notes(brief)})
    if MARK not in text:
        raise RuntimeError(f"agents/storyboard.md lost its '{MARK}' heading: the on-hand section has nowhere to go")
    return spec.spec_block(film_dir.parent) + text.replace(MARK, on_hand(film_dir) + "\n\n" + MARK, 1)


def notes(brief):
    """The user's own words about the video (the brief's topic field), quoted for the planner; "(none)" without a brief."""
    try:
        topic = json.loads(Path(brief).read_text(encoding="utf-8")).get("topic", "").strip() if brief else ""
    except (OSError, ValueError):
        topic = ""
    return f'"{topic}"' if topic else "(none)"


def fix_prompt(film_dir, out, problems, research, cfg, brief=None, plan_path=None):
    listed = "\n".join(f"- {p}" for p in problems[:80])
    return f"""You are fixing a film's shot plan: fix the storyboard at `{Path(out).as_posix()}` (edit it in place).
The contract and the rules are in `{(ROOT / 'agents' / 'storyboard.md').as_posix()}`. The lines and word times are in `{Path(film_dir).as_posix()}/narration/`.
Research: {', '.join(f'`{Path(r).as_posix()}`' for r in research) or '(none)'}.

The check found:
{listed}

Fix every one without weakening a fact, dropping a battle or deleting a number. Then run until it prints 0 problems:
`{check_command(film_dir, out, research, cfg, plan_path)[1]}`
Reply DONE and one line."""


def _judge(film_dir, out, research_text, plan=None):
    try:
        sb = json.loads(out.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None, ["the writer wrote no storyboard"]
    except ValueError as e:
        return None, [f"the storyboard is not valid JSON: {e}"]
    try:
        film = sc.load_film(film_dir)
        if sc.fit_pauses(sb, film):
            out.write_text(json.dumps(sb, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        return sb, sc.check(sb, film, research=research_text, plan=plan)
    except (KeyError, TypeError, AttributeError) as e:
        return None, [f"the storyboard does not have the shape in agents/storyboard.md: {type(e).__name__} {e}"]


def make(film_dir, brief=None, script=None, research=(), rounds=1, env=None, voice="elevenlabs", out=None, protect=None):
    """Writes and checks the plan. Returns {storyboard, problems, calls, cost, seconds}."""
    import os
    env = os.environ if env is None else env
    cfg = envcfg.load()
    film_dir = Path(film_dir).resolve()
    out = Path(out).resolve() if out else film_dir / "storyboard.json"
    conf = setup(film_dir, voice)
    research = [Path(r).resolve() for r in research]
    research_text = "\n".join(r.read_text(encoding="utf-8", errors="replace") for r in research) or None
    prefix, _ = check_command(film_dir, out, research, cfg)
    plan_path, plan = plan_file(script), None
    if plan_path:
        try:
            plan = json.loads(plan_path.read_text(encoding="utf-8-sig"))
        except ValueError:
            plan_path = None                                # the script step reports a broken battles.json
    tools = ["Read", "Write", "Edit", "Glob", "Grep", f"Bash({prefix}:*)"]
    dirs = [ROOT / "prompts", ROOT / "kit", ROOT / "agents", film_dir] + sorted({r.parent for r in research} | {Path(x).resolve().parent for x in (brief, script) if x})
    prompt = build_prompt(film_dir, out, brief, script, research, cfg, conf.get("id", "film"))
    t0, calls, cost, sb, problems = time.time(), 0, 0.0, None, []
    out.unlink(missing_ok=True)
    shared = guard.snapshot(protect if protect is not None else [ROOT / "kit", ROOT / "prompts", ROOT / "agents", ROOT / "scripts"], skip=[film_dir])
    while calls <= rounds:
        r = claude_cli.run(prompt, role="writer", cwd=film_dir, tools=tools, add_dirs=dirs, permission_mode="acceptEdits",
                           timeout=3600, label=f"storyboard {conf.get('id', '')}", env=env, cfg=cfg,
                           effort=(cfg or {}).get("claude_effort_storyboard", "high"))   # the plan decides every scene after it: the one step that thinks hard
        calls += 1
        cost += r.get("cost") or 0.0
        sb, problems = _judge(film_dir, out, research_text, plan)
        if not problems:
            break
        prompt = fix_prompt(film_dir, out, problems, research, cfg, brief, plan_path) if sb is not None else build_prompt(film_dir, out, brief, script, research, cfg, conf.get("id", "film"))
    if sb is not None:
        try:
            apply_plan(film_dir, sb, voice)
        except (KeyError, TypeError, ValueError, RuntimeError) as e:
            problems = problems + [f"the plan could not be written into film.json: {e}"]
    problems = problems + [f"guard: the writer touched a shared file: {c}" for c in guard.changed(shared, skip=[film_dir])]
    report ={"storyboard": str(out), "problems": problems, "calls": calls, "cost": round(cost, 3), "seconds": round(time.time() - t0, 1)}
    (film_dir / "storyboard-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return report


def options(argv, name):
    return [argv[i + 1] for i, a in enumerate(argv[:-1]) if a == name]


def main(argv):
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 2
    r = make(argv[0], brief=(options(argv, "--brief") or [None])[0], script=(options(argv, "--script") or [None])[0],
             research=options(argv, "--research"), rounds=int((options(argv, "--rounds") or [1])[0]))
    for p in r["problems"]:
        print("PROBLEM", p)
    print(f"storyboard: {r['calls']} Claude call(s), {r['cost']} USD, {r['seconds']} s, {len(r['problems'])} problems -> {r['storyboard']}")
    return 1 if r["problems"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
