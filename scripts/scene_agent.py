"""Scenes: a fresh Claude session writes each scene from the storyboard, the kit builds and checks it, a vision session looks at it,
and the writer fixes it, 1 round (the usage limit: one fix, then what is left is listed). Then the whole film is looked at, rendered as a draft and self-reviewed.

    python -I -X utf8 scripts\\scene_agent.py <film dir> [--only id,id] [--rounds 2] [--jobs 1] [--keep] [--no-render]

<film dir> holds storyboard.json, film.json, narration/. Writes scenes/<id>.mjs, work/<id>/, review/ and scene-report.json.
--keep: a scene file that is already there is not rewritten, only checked and fixed.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blocks import reference as kit_page
import claude_cli
import spec
import draft_words as dw
import envcfg
import guard
import storyboard_check as sc
import scene_lint
import vision_check as vc
import vision_review as vr

ROOT = Path(__file__).resolve().parent.parent
PROMPT = ROOT / "agents" / "scene-writer.md"
ROUNDS = 2   # fix sessions per scene; the writer no longer builds and fixes in its own big session
INDEX = ROOT / "prompts" / "INDEX.md"
SHARED = [ROOT / "kit", ROOT / "prompts", ROOT / "agents", ROOT / "scripts"]

ITEMS = {
    "scene": ["level", "background-depth", "picture-shows-line", "feet-on-ground", "faces-readable", "figures-natural", "headwear-on-head", "props-in-hands", "flags-in-year", "respect"],
    "map": ["period-map", "picture-shows-line", "flags-in-year"],
    "board": ["board-legend", "picture-shows-line"],
    "fight": ["level", "fight-not-flat", "feet-on-ground", "faces-readable", "figures-natural", "picture-shows-line", "flags-in-year", "respect"],
}
EXTRA = [
    (r"fort|reasi|leh$|skardu|jammu|kahlur|taklakot|dzong|dograHill|gate|wall|akalTakht|mosque|temple", ["fort-grounded", "fort-regional-type"]),
    (r"rider|horse|heroRide|elephant|cavalry|mount", ["riders-seated"]),
    (r"cannon|gun$|zamzama", ["cannon-crew"]),
    (r"talwar|sword|tank|blade|khanda", ["prop-reads-real"]),
    (r"jog|march|column", ["walk-natural"]),
    (r"wall|bridge|breach", ["wall-breaks-after-cause"]),
    (r"charge", ["charge-lanes"]),
    (r"arrow|spear|volley", ["hit-seen"]),
]


# ---------------------------------------------------------------- what a scene needs
def row_for(kind):
    """The files of the scene kind's row in prompts\\INDEX.md: {files: [paths], cards: [paths]}."""
    for line in INDEX.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 5 and cells[0] == kind:
            paths = lambda cell: [str(ROOT / "prompts" / Path(p.replace("\\", "/"))) for p in re.findall(r"`([^`]+\.md)`", cell)]
            cards = [str(ROOT / "kit" / "blocks" / f"{g}.md") for g in re.findall(r"`([a-z-]+)`", cells[4])]
            return {"files": paths(cells[1]) + paths(cells[2]) + paths(cells[3]), "cards": cards}
    raise ValueError(f"prompts\\INDEX.md has no row for the scene kind {kind!r}")


def refs_for(kind, n=3):
    """Up to n frames of the finished films for this kind of scene, from the worked examples file."""
    f = ROOT / "prompts" / "scenes" / f"{kind}.md"
    if not f.is_file():
        f = ROOT / "prompts" / "scenes" / "hook.md"
    found = [ROOT / "prompts" / p for p in re.findall(r"!\[frame[^\]]*\]\(\.\./([^)]+)\)", f.read_text(encoding="utf-8"))]
    found = [p for p in found if p.is_file()]
    if len(found) <= n:
        return [str(p) for p in found]
    if n < 2:
        return [str(found[len(found) // 2])] if n == 1 else []
    return [str(found[round(i * (len(found) - 1) / (n - 1))]) for i in range(n)]


def block_index():
    return json.loads((ROOT / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]


def building_shots(shots):
    """The ids of the shots that draw a fort or another building on its ground."""
    blocks = block_index()
    return [s["id"] for s in shots if any(blocks.get(b, {}).get("group") == "forts-and-ground" for b in s.get("blocks", []))]


def references(kind, shots):
    """(reference frames, a note for the reviewer): the approved drawing of each building the shots use, then frames of the kind."""
    blocks = block_index()
    named, seen = [], set()
    for s in shots:
        for b in s.get("blocks", []):
            entry = blocks.get(b, {})
            frame = (entry.get("reference") or {}).get("frame")
            if entry.get("group") == "forts-and-ground" and frame and frame not in seen and (ROOT / frame).is_file() and len(named) < 3:
                seen.add(frame)
                named.append((b, s["id"], str(ROOT / frame)))
    refs = [p for _, _, p in named] + refs_for(kind, 2 if named else 3)
    note = "".join(f" Reference r{i:02d}.jpg is the approved drawing of {b} (shot {sid}): it must meet its ground as it does there." for i, (b, sid, _) in enumerate(named, 1))
    return refs, note.strip()


def storyboard(film_dir):
    return json.loads((Path(film_dir) / "storyboard.json").read_text(encoding="utf-8"))


def film_conf(film_dir):
    return json.loads((Path(film_dir) / "film.json").read_text(encoding="utf-8"))


def scene_data(film_dir, sid):
    """The one scene as the writer needs it: shots with their times in scene seconds, the words, the battles."""
    sb = storyboard(film_dir)
    film = sc.load_film(film_dir)
    rows, durs, problems = sc.timeline(sb, film)
    scene = next(s for s in sb["scenes"] if s["id"] == sid)
    lead = film["conf"].get("lead", dw.LEAD)
    words = sc.words_of(sb, film)[scene["line"]]["words"]
    shots = []
    for row in (r for r in rows if r["scene"] == sid):
        if row["start"] is None:
            raise RuntimeError(f"the storyboard's times are wrong: {'; '.join(p for p in problems if row['name'] in p)}")
        shots.append({**row["shot"], "t0": round(row["start"], 2), "t1": round(row["end"], 2)})
    used = {(b if isinstance(b, str) else b["id"]) for s in scene["shots"] for b in s.get("battles", [])}
    return {"scene": sid, "kind": scene["kind"], "date": scene.get("date"), "dur": durs[sid], "line_id": scene["line"],
            "line": film["lines"][scene["line"]],
            "words": [{"w": w["w"], "t": round(lead + w["t"], 2)} for w in words], "shots": shots,
            "battles": [b for b in sb.get("battles", []) if b["id"] in used],
            "people": {k: v for k, v in sb.get("people", {}).items() if any(k in s.get("cast", []) for s in scene["shots"])}}


def items_for(shot, modes=None):
    """The vision items of one shot: those of its kind, those its blocks bring, and on-the-map for a battle fought on the map."""
    out = list(ITEMS[shot["kind"]])
    for pattern, items in EXTRA:
        if any(re.search(pattern, b, re.I) for b in list(shot.get("blocks", [])) + [n if isinstance(n, str) else str(n.get("name", n.get("what", ""))) for n in shot.get("new", [])]):
            out += items
    ids = [(b if isinstance(b, str) else b["id"]) for b in shot.get("battles", [])]
    if shot["kind"] == "map" and any((modes or {}).get(i) in ("map", "both") for i in ids):
        out.append("on-the-map")
    return list(dict.fromkeys(out))


# ---------------------------------------------------------------- the film folder
def _node(cfg, args, cwd=ROOT):
    return subprocess.run([cfg["node"], *[str(a) for a in args]], cwd=str(cwd), env=envcfg.child_env(cfg), capture_output=True, text=True, encoding="utf-8", errors="replace")


def setup(film_dir, cfg=None):
    """kit.mjs (the shim) and silent voice clips for draft timings. Real voice clips are never touched."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    r = _node(cfg, [ROOT / "kit" / "tools" / "shim.mjs", film_dir])
    if r.returncode:
        raise RuntimeError(f"the kit shim could not be written: {r.stderr[-400:]}")
    lines = [l["id"] for l in json.loads((film_dir / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]]
    if any(not (film_dir / "voice" / f"{i}.mp3").is_file() for i in lines):
        words = json.loads((film_dir / "narration" / "words.json").read_text(encoding="utf-8"))
        dw.silence(film_dir, words, cfg=cfg)


def build_scene(film_dir, sid, cfg=None):
    """Builds one scene alone with every check; returns the problems."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    out = film_dir / "work" / sid / "project"
    report = out / "build-report.json"
    report.unlink(missing_ok=True)
    r = _node(cfg, [ROOT / "kit" / "build.mjs", film_dir, "--only", sid, "--out", out, "--probe"])
    if not report.is_file():
        return [f"the build crashed:\n{(r.stderr or r.stdout)[-2500:]}"]
    return json.loads(report.read_text(encoding="utf-8"))["problems"]


def take_stills(film_dir, sid, cfg=None, seams=False, zoom=()):
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    out = film_dir / "work" / sid / "stills"
    r = _node(cfg, [ROOT / "kit" / "stills.mjs", film_dir / "work" / sid / "project", "--scene", sid, "--out", out, *(["--seams"] if seams else []), *(["--zoom", ",".join(zoom)] if zoom else [])])
    if r.returncode:
        raise RuntimeError(f"stills of {sid} failed: {r.stderr[-800:]}")
    return json.loads((out / "stills.json").read_text(encoding="utf-8"))


# ---------------------------------------------------------------- looking
ZOOM_VIEW = "a 2x view of the lower middle of the same moment: judge the foot of the building in it"


def _context(film_dir, data, shots, frames):
    conf = film_conf(film_dir)
    plan = " | ".join(f"shot {s['id']} ({s['kind']}): {s.get('shows') or s.get('setting')}" for s in shots)
    return {"film": conf.get("id"), "scene": data["scene"], "shot": ", ".join(s["id"] for s in shots), "year": data.get("date"), "kind": data["kind"],
            "line_hi": data["line"], "plan": plan,
            "frames": {f["file"]: {"t": f["t"], "scene": f["scene"], "shot": f["shot"], **({"view": ZOOM_VIEW} if f.get("why") == "zoom" else {})} for f in frames}}


FOOT = "fort-grounded"


def look_foot(film_dir, sid, data, shots, stills, env=None, cfg=None):
    """Does each building stand on its ground? A question of its own, with no approved drawing beside it: asked among the others, or
    next to the approved drawing, the reviewer passed a fort lifted 40 px (it saw a match instead of the gap)."""
    frames = [f for f in stills if f["shot"] in {s["id"] for s in shots} and f.get("why") in ("middle", "zoom")]
    context = _context(film_dir, data, shots, frames)
    context["plan"] = "Judge only where the walls meet the ground, in each frame and in its 2x view. Fail a building when background shows between its base and the ground (it hovers). A straight base that touches the ground is how this art is drawn: pass it."
    rv = vr.review([Path(film_dir) / "work" / sid / "stills" / f["file"] for f in frames], [FOOT], context, (),
                   env=env, cfg=cfg, out=Path(film_dir) / "work" / sid / "review-foot.json")
    return rv["results"], len(frames)


def look_scene_fast(film_dir, sid, data, env=None, cfg=None, only=None):
    """The narrow per-shot look (vision_check): the middle still of each shot, a few yes/no questions of its own. Returns the fails."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    folder = film_dir / "work" / sid / "stills"
    mids = {f["shot"]: f for f in take_stills(film_dir, sid, cfg) if f.get("why") == "middle"}
    fails = []
    for s in data["shots"]:
        if (not only or s["id"] in only) and s["id"] in mids:
            fails += vc.check_shot(folder / mids[s["id"]]["file"], s, env)
    (film_dir / "work" / sid / "review-fast.json").write_text(json.dumps(fails, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    # 3 of 3 good control frames drew a false alarm (2026-12-15), so a finding is a suspect shown at the user's look, not a rewrite; VP_VISION_FIX=1 sends it to the writer
    return fails if (env or os.environ).get("VP_VISION_FIX") == "1" else []


def look_scene(film_dir, sid, data, env=None, cfg=None, only=None):
    """The vision review of one scene: one call for each kind of shot in it. Returns the fails; keeps the film's FIXES file.
    With `only` (shot ids) just those shots are looked at: the ones that failed, after a fix."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    stills = take_stills(film_dir, sid, cfg, zoom=building_shots(data["shots"]))
    folder = film_dir / "work" / sid / "stills"
    modes = {b["id"]: b.get("mode") for b in data["battles"]}
    fails, asked = [], {}
    looked = [s for s in data["shots"] if not only or s["id"] in only]
    for kind in dict.fromkeys(s["kind"] for s in looked):
        shots = [s for s in looked if s["kind"] == kind]
        frames = [f for f in stills if f["shot"] in {s["id"] for s in shots} and f.get("why") != "start"]   # a start still is mid-entrance, and costs tokens
        if not frames:
            continue
        items = list(dict.fromkeys(i for s in shots for i in items_for(s, modes) if i != FOOT))
        refs, note = references(data["kind"], shots)
        context = _context(film_dir, data, shots, frames)
        context["plan"] = f"{context['plan']}. {note}".strip(". ") if note else context["plan"]
        rv = vr.review([folder / f["file"] for f in frames], items, context, refs,
                       env=env, cfg=cfg, out=film_dir / "work" / sid / f"review-{kind}.json")
        vr.update_fixes(film_dir, film_conf(film_dir).get("id"), rv["results"])
        for i in items:
            asked[i] = asked.get(i, 0) + len(frames)
        fails += [x for x in rv["results"] if x["verdict"] == "fail"]
    standing = [s for s in looked if s["id"] in building_shots(looked) and FOOT in items_for(s, modes)]
    if standing:
        results, count = look_foot(film_dir, sid, data, standing, stills, env=env, cfg=cfg)
        vr.update_fixes(film_dir, film_conf(film_dir).get("id"), results)
        asked[FOOT] = asked.get(FOOT, 0) + count
        fails += [x for x in results if x["verdict"] == "fail"]
    if not only:                                          # a second look adds nothing to what the scene was asked
        (film_dir / "work" / sid / "asked.json").write_text(json.dumps(asked) + "\n", encoding="utf-8")
    (film_dir / "work" / sid / "review-fast.json").write_text(json.dumps(fails, ensure_ascii=False) + "\n", encoding="utf-8")   # suspects at the frames look
    return fails


# ---------------------------------------------------------------- the user's look before the render
def review_frames(film_dir, out, cfg=None):
    """One still of every shot for the user to look at before the render: out/<scene>-<shot>.jpg and out/frames.json. Returns the list."""
    from PIL import Image
    cfg = cfg or envcfg.load()
    film_dir, out = Path(film_dir).resolve(), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for scene in storyboard(film_dir)["scenes"]:
        sid = scene["id"]
        try:
            stills = {f["shot"]: f for f in take_stills(film_dir, sid, cfg) if f.get("why") == "middle"}
        except RuntimeError as e:
            print(f"frames: {sid}: {e}")
            continue
        for sh in scene["shots"]:
            f = stills.get(sh["id"])
            if f:
                name = f"{sid}-{sh['id']}.jpg"
                im = Image.open(film_dir / "work" / sid / "stills" / f["file"]).convert("RGB")
                im.thumbnail((540, 960))
                im.save(out / name, quality=85)
                try:
                    seen = json.loads((film_dir / "work" / sid / "review-fast.json").read_text(encoding="utf-8"))
                except (OSError, ValueError):
                    seen = []
                rows.append({"id": f"{sid}-{sh['id']}", "scene": sid, "shot": sh["id"], "file": name, "t": f.get("t"), "shows": sh.get("shows") or sh.get("setting") or "",
                             "suspects": [x["item"] for x in seen if x.get("shot") == sh["id"]]})
                rows[-1]["suggest"] = "; ".join(vc.FIX[i] for i in rows[-1]["suspects"] if i in vc.FIX) if cfg.get("VP_VISION_SUGGEST") == "1" else ""      # shortcut: autofill is off, the 9b model false-alarms ~all frames; on only with VP_VISION_SUGGEST=1
    (out / "frames.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return rows


def apply_feedback(film_dir, notes, env=None, cfg=None):
    """The user's note on a frame ("s02-B": text) goes to that scene's writer as a fix, then the scene is built again. Returns the problems left."""
    env = os.environ if env is None else env
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    by_scene = {}
    for fid, text in notes.items():
        sid, _, shot = fid.rpartition("-")
        by_scene.setdefault(sid, []).append({"shot": shot, "item": "the user's note", "note": text.strip(), "fix": "do what the user asks; the user has seen this frame"})
    problems = []
    for sid, fails in by_scene.items():
        _session(fix_prompt(film_dir, sid, [], fails, cfg), film_dir, sid, env, cfg)
        problems += [f"{sid}: {p}" for p in build_scene(film_dir, sid, cfg)]
    return problems


# ---------------------------------------------------------------- writing
def _library(data):
    lib = sc.library_entries()
    ids = {v.get("library") for v in data["people"].values() if v.get("library")}
    names = " ".join(str(s.get("shows", "")) + " " + str(s.get("setting", "")) for s in data["shots"]) + " " + data["line"]
    hits = [e for e in lib if e["id"] in ids or any(sc._mentions(names, n) for n in e["names"])]
    return ", ".join(f"`{(ROOT / 'prompts' / 'library' / e['card']).as_posix()}`" for e in hits) or "none"


def commands(film_dir, sid, cfg):
    """The two commands the writer may run: (prefix, full command) for the build and for the stills."""
    node = f'"{Path(cfg["node"]).as_posix()}"'
    film = Path(film_dir).as_posix()
    build = f'{node} "{(ROOT / "kit" / "build.mjs").as_posix()}"'
    shoot = f'{node} "{(ROOT / "kit" / "stills.mjs").as_posix()}"'
    return ((build, f'{build} "{film}" --only {sid} --out "{film}/work/{sid}/project" --probe'),
            (shoot, f'{shoot} "{film}/work/{sid}/project" --scene {sid} --out "{film}/work/{sid}/stills"'))


def notes_line(film_dir):
    """What the user wrote about the video in the form (the run's brief), as context for the scene writer; "" without a brief."""
    try:
        topic = json.loads((Path(film_dir).parent / "brief.json").read_text(encoding="utf-8")).get("topic", "").strip()
    except (OSError, ValueError):
        return ""
    return f"8. What the user wrote about this video (context for the mood and what matters; the rules above still hold): {topic}" if topic else ""


EVERY_SCENE = ("Camera and transitions", "Text", "Sounds", "What the build checks")   # sections of kit/REFERENCE.md every scene uses


def kit_lines(blocks, root=ROOT):
    """The part of kit/REFERENCE.md one scene needs: its plan's blocks and the sections every scene uses (about 3k tokens, not the 35 KB page and its cards)."""
    out = []
    for sec in re.split(r"\n(?=## )", kit_page(root).read_text(encoding="utf-8"))[1:]:
        head, *rest = sec.strip().splitlines()
        if head[3:].startswith(EVERY_SCENE):
            out.append(sec.strip())
        elif keep := [line for line in rest if (m := re.match(r"- `(?:const )?(\w+)", line)) and m.group(1) in blocks]:
            out.append("\n".join([head, ""] + keep))
    return "\n\n".join(out)


# ---------------------------------------------------------------- on hand: what the writer used to dig for
# Writers spent ~40% of their turns grepping kit/rig.mjs, kit/engine.mjs and this film's earlier files for names and arguments (audit,
# 2026-12-15). Both are extracted here, from the files themselves, so the page is never out of date.
VERBS = "wave blink nod swing swingL elbow jog jogT gallop bob flutter flick cloak cheer arms fire move rot show hide face brow".split()   # as in agents/scene-writer.md
RIG_BLOCKS = ("toon", "man", "heroRide", "jawan")
DIGEST_MAX = 24000      # characters; the biggest film on this PC needs 16.4k
MARK = "# Output contract"


def rig_sheet(root=ROOT):
    """The rig on one page: poses, figure kinds, palette keys, headwear, glowFace and the motion verbs with their arguments."""
    rig = (root / "kit" / "rig.mjs").read_text(encoding="utf-8")
    engine = (root / "kit" / "engine.mjs").read_text(encoding="utf-8")
    poses = re.findall(r"^\s+(\w+): \(\) =>", re.search(r"export const P = \{(.*?)\n\};", rig, re.S).group(1), re.M)
    kinds = re.findall(r"(\w+):", re.search(r"const TALL = \{([^}]*)\}", rig).group(1)) + re.findall(r"kind === '(\w+)'", rig)
    sizes = re.search(r"export const RIG = \{[^}]*\}", rig).group(0)
    glow = re.search(r"export function glowFace\(([^)]*)\)\s*\{\s*//\s*(.*)", rig)
    verbs = []
    for v in VERBS:
        m = re.search(r"const " + v + r" = \(([^)]*)\) =>(.*)", engine)
        if not m:
            raise ValueError(f"kit/engine.mjs has no motion verb {v}: update VERBS in scene_agent.py")
        moves = re.search(r"\+ '([-. ][\w.]+)'", m.group(2))
        verbs.append(f"  - `{v}({m.group(1)})`" + (f" moves `<id>{moves.group(1)}`" if moves else ""))
    ref = [l for l in kit_page(root).read_text(encoding="utf-8").splitlines() if (m := re.match(r"- `(?:const )?(\w+)", l)) and m.group(1) in RIG_BLOCKS]
    keys = ", ".join(sorted(set(re.findall(r"\bpal\.(\w+)", rig))))
    hw = ", ".join(sorted(set(re.findall(r"hw === '(\w+)'", rig))))
    beard = ", ".join(sorted(set(re.findall(r"beardType === '(\w+)'", rig)))) or "see PAL"
    return "\n".join([
        "## The rig (from kit/rig.mjs and kit/engine.mjs)",
        *ref,
        *([f"- `glowFace({glow.group(1)})`: {glow.group(2).strip()}"] if glow else []),
        f"- Poses `P.<name>()` (arms are [shoulder, elbow, held item]): {', '.join(poses)}",
        f"- `FIG(kind, k)` kinds: {', '.join(dict.fromkeys(kinds))}. Sizes: `{sizes}`",
        f"- Keys a person's palette may set: {keys}",
        f"- `hw` (headwear) the rig draws: {hw}; `beardType`: {beard}",
        "- Motion verbs in `S.J(...)` (t is scene time, d a duration, p / sc / sel a selector such as '#s01-z'):",
        *verbs,
    ])


def _file_digest(path, rel, head_max=20):
    """A file of this film as the writer needs it: its leading // comment (what it draws, its ids, its call shape) and its exports."""
    text = path.read_text(encoding="utf-8")
    head = []
    for line in text.splitlines():
        if line.startswith("//"):
            head.append(line)
            if len(head) >= head_max:
                head.append("// … (more in the file)")
                break
        elif line.strip() and not line.startswith("import"):
            break
    calls = []
    for m in re.finditer(r"^export (?:function (\w+)\s*\(([^)]*)\)|const (\w+) = (?:\(([^)]*)\)|(\w+)) =>|const (\w+)\s*=|\{([^}]*)\})", text, re.M):
        if m.group(1):
            calls.append(f"`{m.group(1)}({m.group(2)})`")
        elif m.group(3):
            calls.append(f"`{m.group(3)}({m.group(4) if m.group(4) is not None else m.group(5)})`")
        elif m.group(6):
            calls.append(f"`const {m.group(6)}`")
        else:
            calls += [f"`{n.strip()}`" for n in m.group(7).split(",") if n.strip()]
    return "\n".join([f"### `{rel}`", *head, "Exports: " + (", ".join(calls) or "none")])


def film_digest(film_dir, sid):
    """This film's own drawings (cast.mjs, the other scenes' new/*.mjs) and what each scene written so far imports; "" when there are none."""
    film_dir = Path(film_dir)
    parts = []
    if (film_dir / "cast.mjs").is_file():
        parts.append(_file_digest(film_dir / "cast.mjs", "../cast.mjs", head_max=40))
    for f in sorted((film_dir / "new").glob("*.mjs")):
        if not f.name.endswith(".test.mjs") and f.stem != sid:
            parts.append(_file_digest(f, f"../new/{f.name}"))
    used = []
    for f in sorted((film_dir / "scenes").glob("*.mjs")):
        if f.stem != sid:
            imports = re.findall(r"^import \{([^}]*)\} from '([^']+)'", f.read_text(encoding="utf-8"), re.M)
            used.append(f"- `scenes/{f.name}`: " + "; ".join(f"{src}: {', '.join(n.strip() for n in names.split(',') if n.strip())}" for names, src in imports))
    if used:
        parts.append("### What the scenes written so far import\n" + "\n".join(used))
    text = "\n\n".join(parts)
    return text if len(text) <= DIGEST_MAX else text[:DIGEST_MAX].rsplit("\n", 1)[0] + "\n… (cut here: Grep `export` in the film's new/ folder for the rest)"


def on_hand(film_dir, sid, root=ROOT):
    """The section put before the output contract: the film so far and the rig, so the writer need not open those files."""
    digest = film_digest(film_dir, sid)
    return "\n\n".join([
        "# On hand: this film so far and the rig (read this instead of opening those files)",
        "Extracted from the files themselves just before this session. It replaces opening `cast.mjs`, the other scenes' `new/*.mjs` and "
        "`scenes/*.mjs`, `kit/rig.mjs` and `kit/engine.mjs` to learn what exists and how to call it: reuse what is listed by importing it by name. "
        "Open one of them only to copy a detail this page does not give (for example the exact view of an earlier map shot), and then Grep for "
        "the name and Read only those lines (offset and limit), never the whole file.",
        "## This film's own drawings so far",
        digest or "None yet: this scene is the first to add any.",
        rig_sheet(root),
    ])


def write_prompt(film_dir, sid, data, cfg):
    film_dir = Path(film_dir).resolve()
    row = row_for(data["kind"])
    (_, build), _ = commands(film_dir, sid, cfg)
    blocks = {b for s in data["shots"] for b in s.get("blocks", [])}
    index = json.loads((ROOT / "kit" / "blocks.json").read_text(encoding="utf-8"))
    cards = list(row["cards"]) + [str(ROOT / index["groups"][index["blocks"][b]["group"]]["card"]) for b in blocks if b in index["blocks"]]
    show = lambda ps: ", ".join(f"`{Path(p).as_posix()}`" for p in dict.fromkeys(ps))
    cast = film_dir / "cast.mjs"
    values = {
        "scene": sid, "out": (film_dir / "scenes" / f"{sid}.mjs").as_posix(), "film": film_dir.as_posix(), "root": ROOT.as_posix(),
        "scene_json": (film_dir / "work" / sid / "scene.json").as_posix(), "row": show(row["files"]), "cards": show(cards), "library": _library(data),
        "new_cast": f"7. `{cast.as_posix()}`: this film's own people and places, already drawn; import them from `../cast.mjs` and use them as they are." if cast.is_file() else "",
        "build": build, "notes": notes_line(film_dir), "reference": (ROOT / "kit" / "REFERENCE.md").as_posix(), "kit": kit_lines(blocks),
    }
    text = PROMPT.read_text(encoding="utf-8")
    for k, v in values.items():
        text = text.replace("{{" + k + "}}", str(v))
    if MARK not in text:
        raise RuntimeError(f"agents/scene-writer.md lost its '{MARK}' heading: the on-hand section has nowhere to go")
    text = text.replace(MARK, on_hand(film_dir, sid) + "\n\n" + MARK, 1)
    return spec.spec_block(film_dir.parent) + text


def fix_prompt(film_dir, sid, problems, fails, cfg):
    film_dir = Path(film_dir).resolve()
    (_, build), _ = commands(film_dir, sid, cfg)
    found = "".join(f"\n- {p}" for p in problems[:40])
    seen = "".join(f"\n- shot {f.get('shot')}, {f['item']}: {f.get('note', '')}" + (f" Fix: {f['fix']}" if f.get("fix") else "") for f in fails[:40])
    return f"""You are fixing one scene of a vertical history film: fix the scene file `{(film_dir / 'scenes' / f'{sid}.mjs').as_posix()}` (edit it in place).
The contract and the bar are in `{PROMPT.as_posix()}`; the plan is `{(film_dir / 'work' / sid / 'scene.json').as_posix()}`.
{f'The build and its checks found:{found}' if problems else ''}
{f'A vision model looked at the frames and found:{seen}' if fails else ''}

The scene's length and its word times come from the voice, and a new take (the ElevenLabs voice after the scratch one, or changed words) reads
at its own pace: the scene may now be shorter or longer than when it was written. Fit every shot to the new words and S.dur; a time typed
for the old length is a bug, so tie it to a word or to S.dur instead.
Fix the cause of each one without removing a shot, a person, a text or a sound to get green. Then build until it prints 0 problems: `{build}`
Do not render or open still images.
Change no file outside `{film_dir.as_posix()}`. Reply DONE and one line."""


def drift(film_dir, tol=0.5):
    """After a build: {scene: {shot or "end" or "plan": what is off}} for shots that do not start where the plan's word now is, a last shot
    that does not end with its scene, and a plan that no longer fits the voice. A new take reads at its own pace: code tied to w() and
    S.dur follows it, a typed time does not. Built times are project/build-data.json; {} when there is no plan or build."""
    film_dir = Path(film_dir)
    try:
        built = {s["id"]: s for s in json.loads((film_dir / "project" / "build-data.json").read_text(encoding="utf-8"))["scenes"]}
        order = [s["id"] for s in storyboard(film_dir)["scenes"]]
    except (OSError, ValueError, KeyError, TypeError):
        return {}
    out = {}
    for sid in order:
        b = built.get(sid)
        if not b or not b.get("shots"):
            continue
        try:
            plan = scene_data(film_dir, sid)
        except (RuntimeError, ValueError, KeyError, StopIteration) as e:
            out[sid] = {"plan": f"the plan does not fit the voice: {e}"}
            continue
        shots = {x["name"]: x for x in b["shots"]}
        for p in plan["shots"]:
            x = shots.get(p.get("id"))
            if x and abs(x["t0"] - p["t0"]) > tol:
                out.setdefault(sid, {})[p["id"]] = f"shot {p['id']} starts at {x['t0']:.2f} s; its word is now at {p['t0']:.2f} s"
        end = b["shots"][-1]["t1"]
        if abs(end - plan["dur"]) > tol:
            out.setdefault(sid, {})["end"] = f"the last shot ends at {end:.2f} s; the scene is now {plan['dur']:.2f} s long"
    return out


def _session(prompt, film_dir, sid, env, cfg, build=True):
    """build=False for the writer: it writes and replies; building and fixing happen in fresh, small fix sessions, not at the writer's 250k context."""
    (cmd, _), _ = commands(film_dir, sid, cfg)
    tools = ["Read", "Write", "Edit", "Glob", "Grep"] + ([f"Bash({cmd}:*)"] if build else [])
    return claude_cli.run(prompt, role="writer", cwd=film_dir, tools=tools, add_dirs=[ROOT / "kit", ROOT / "prompts", ROOT / "agents"],
                          permission_mode="acceptEdits", timeout=3600, label=f"scene {film_conf(film_dir).get('id', '')} {sid}",
                          env=envcfg.child_env(cfg, base=env), cfg=cfg)


def _seen(film_dir, target, data):
    """A mark of what was judged: the scene file, the film's cast and the shot times. The same mark means nothing changed."""
    h = hashlib.sha1(json.dumps(data, ensure_ascii=False, sort_keys=True).encode("utf-8"))
    for f in (target, Path(film_dir) / "cast.mjs"):
        h.update(f.read_bytes() if f.is_file() else b"-")
    return h.hexdigest()


def _lint(film_dir, target):
    sb = storyboard(film_dir)
    about = "akali" in (str(sb.get("title", "")) + " ".join(sb.get("people", {}))).lower()
    return scene_lint.lint(target.read_text(encoding="utf-8"), about)


def one_scene(film_dir, sid, env=None, rounds=ROUNDS, keep=False, build=None, look=None, cfg=None):
    """Write, build, look, fix. Returns {scene, calls, rounds, problems, fails, cost, seconds}; `problems` is what is left."""
    env = os.environ if env is None else env
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    build = build or (lambda f, s, **kw: build_scene(f, s, cfg))
    if not look:   # a Claude vision_model looks and its fails are fixed; else the local model only marks suspects. VP_VISION=0: no look
        look = (lambda *a, **kw: []) if env.get("VP_VISION") == "0" else look_scene if vr.claude_model(env, cfg) else look_scene_fast
    t0, calls, cost, used = time.time(), 0, 0.0, 0
    data = scene_data(film_dir, sid)
    work = film_dir / "work" / sid
    work.mkdir(parents=True, exist_ok=True)
    (work / "scene.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    target = film_dir / "scenes" / f"{sid}.mjs"
    target.parent.mkdir(exist_ok=True)
    last = work / "report.json"
    if keep and target.is_file() and last.is_file():
        before = json.loads(last.read_text(encoding="utf-8"))
        if before.get("problems") == [] and before.get("seen") == _seen(film_dir, target, data):
            return {**before, "calls": 0, "rounds": 0, "cost": 0.0, "seconds": round(time.time() - t0, 1)}
        if before.get("seen") == _seen(film_dir, target, data):
            used = before.get("rounds", 0)               # a resume does not pay again for the fix rounds this same scene file already had
    problems, fails, only = [], [], None
    try:
        if not (keep and target.is_file()):
            r = _session(write_prompt(film_dir, sid, data, cfg), film_dir, sid, env, cfg, build=False)
            calls, cost = 1, r.get("cost") or 0.0
        while True:
            problems = (build(film_dir, sid) + _lint(film_dir, target)) if target.is_file() else ["the writer wrote no scene file"]
            fails = [] if problems else look(film_dir, sid, data, only=only)
            if not (problems or fails) or used >= rounds:
                break
            if fails:
                shots = {f.get("shot") for f in fails}
                only = None if None in shots else shots
            mark = _seen(film_dir, target, data)
            r = _session(fix_prompt(film_dir, sid, problems, fails, cfg), film_dir, sid, env, cfg)
            used, calls, cost = used + 1, calls + 1, cost + (r.get("cost") or 0.0)
            if _seen(film_dir, target, data) == mark:      # the writer changed nothing: the same prompt would get the same answer, so stop paying
                break
    except claude_cli.LimitReached:
        raise                                            # no scene can be written until the limit resets: stop the run here
    except RuntimeError as e:
        problems = problems + [f"stopped: {e}"]
    left = list(problems) + [f"vision: {sid} shot {f.get('shot')}: {f['item']}: {f.get('note', '')}" for f in fails]
    report = {"scene": sid, "calls": calls, "rounds": used, "problems": left, "fails": fails, "cost": round(cost, 3), "seconds": round(time.time() - t0, 1),
              "seen": _seen(film_dir, target, data)}
    (work / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return report


# ---------------------------------------------------------------- the film's own cast, drawn once
def shared_new(sb):
    """The people and drawings this film needs that the kit and library lack and that two or more scenes show."""
    scenes_of = {}
    for scene in sb["scenes"]:
        for s in scene["shots"]:
            for p in s.get("cast", []):
                person = sb.get("people", {}).get(p, {})
                if not person.get("library"):
                    scenes_of.setdefault(("person", p, person.get("name", p)), set()).add(scene["id"])
            for n in s.get("new", []):
                name = n if isinstance(n, str) else str(n.get("name") or n.get("what") or n)
                scenes_of.setdefault(("drawing", name, name if isinstance(n, str) else n.get("reason", name)), set()).add(scene["id"])
    return [{"kind": k, "id": i, "note": note, "scenes": sorted(v)} for (k, i, note), v in sorted(scenes_of.items()) if len(v) > 1]


def draw_cast(film_dir, env=None, cfg=None):
    """One session draws the shared people and places into film/cast.mjs before any scene, so every scene shows the same ones."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    need = shared_new(storyboard(film_dir))
    if not need or (film_dir / "cast.mjs").is_file():
        return {"calls": 0, "cost": 0.0, "need": need, "problems": []}
    text = (ROOT / "agents" / "cast-writer.md").read_text(encoding="utf-8")
    values = {"film": film_dir.as_posix(), "root": ROOT.as_posix(), "out": (film_dir / "cast.mjs").as_posix(),
              "need": "\n".join(f"- {n['kind']} `{n['id']}`: {n['note']} (scenes {', '.join(n['scenes'])})" for n in need)}
    for k, v in values.items():
        text = text.replace("{{" + k + "}}", v)
    text += "\n\n" + rig_sheet()   # the rig on one page: the cast writer grepped kit/rig.mjs for these
    node = f'"{Path(cfg["node"]).as_posix()}"'
    r = claude_cli.run(text, role="writer", cwd=film_dir, tools=["Read", "Write", "Edit", "Glob", "Grep", f"Bash({node} --test:*)"],
                       add_dirs=[ROOT / "kit", ROOT / "prompts", ROOT / "agents"], permission_mode="acceptEdits", timeout=3600,
                       label=f"cast {film_conf(film_dir).get('id', '')}", env=envcfg.child_env(cfg, base=env), cfg=cfg)
    problems = []
    if not (film_dir / "cast.mjs").is_file():
        problems.append("cast: the writer wrote no cast.mjs")
    else:
        load = _node(cfg, ["-e", f"import({json.dumps((film_dir / 'cast.mjs').as_uri())}).then(()=>0).catch((e)=>{{console.error(e.message);process.exit(1)}})"])
        if load.returncode:
            problems.append(f"cast: cast.mjs does not load: {load.stderr[-300:]}")
    return {"calls": 1, "cost": r.get("cost") or 0.0, "need": need, "problems": problems}


def scenes(film_dir, only=None, rounds=ROUNDS, jobs=1, keep=False, env=None, cfg=None, log=print):
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    setup(film_dir, cfg)
    order = [s["id"] for s in storyboard(film_dir)["scenes"]]
    todo = [s for s in order if not only or s in only]
    shared = guard.snapshot(SHARED, skip=[film_dir])
    cast = draw_cast(film_dir, env=env, cfg=cfg)
    if cast["calls"]:
        log(f"cast: {len(cast['need'])} drawn for {film_conf(film_dir).get('id')}, {cast['cost']} USD")

    limit = []                                           # the LimitReached of the first scene that hit it

    def go(sid):
        if limit:                                        # a queued scene would only be refused too: start no call
            raise limit[0]
        try:
            r = one_scene(film_dir, sid, env=env, rounds=rounds, keep=keep, cfg=cfg)
        except claude_cli.LimitReached as e:
            limit.append(e)
            raise
        log(f"scene {sid}: {r['calls']} call(s), {r['rounds']} fix round(s), {len(r['problems'])} left, {r['cost']} USD, {r['seconds']:.0f} s")
        return r

    with ThreadPoolExecutor(max_workers=max(1, jobs)) as pool:
        reports = list(pool.map(go, todo))
    touched = [f"guard: a writer touched a shared file: {c}" for c in guard.changed(shared, skip=[film_dir])]
    return {"scenes": reports, "cast": cast, "problems": cast["problems"] + touched + [p for r in reports for p in r["problems"]]}


# ---------------------------------------------------------------- the whole film
def build_film(film_dir, cfg=None):
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    report = film_dir / "project" / "build-report.json"
    report.unlink(missing_ok=True)
    r = _node(cfg, [ROOT / "kit" / "build.mjs", film_dir, "--out", film_dir / "project", "--probe"])
    if not report.is_file():
        return [f"the build crashed:\n{(r.stderr or r.stdout)[-2500:]}"]
    return json.loads(report.read_text(encoding="utf-8"))["problems"]


def sheets(stills, folder, out, columns=4, rows=3):
    """Contact sheets of stills, each labelled with its film time."""
    from PIL import Image
    made = []
    per = columns * rows
    for i in range(0, len(stills), per):
        sheet = Image.new("RGB", (270 * columns, 480 * rows), (0, 0, 0))
        for k, s in enumerate(stills[i:i + per]):
            tile = vr._burn(Image.open(folder / s["file"]).convert("RGB").resize((270, 480), Image.LANCZOS), f"{int(s['t'] // 60)}:{s['t'] % 60:04.1f}")
            sheet.paste(tile, ((k % columns) * 270, (k // columns) * 480))
        path = out / f"look-2s-{i // per + 1:02d}.png"
        sheet.save(path)
        made.append(path)
    return made


def look_film(film_dir, env=None, cfg=None, log=print):
    """The vision review of the whole film: the first frame, the 2 s sheets and a strip across every seam. Returns the fails."""
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    conf, sb = film_conf(film_dir), storyboard(film_dir)
    review = film_dir / "review"
    review.mkdir(exist_ok=True)
    fails, asked = [], {}

    def ask(frames, items, ctx, refs=(), **kw):
        rv = vr.review(frames, items, ctx, refs, env=env, cfg=cfg, **kw)
        vr.update_fixes(film_dir, conf.get("id"), rv["results"])
        for i in items:
            asked[i] = asked.get(i, 0) + len(frames)
        fails.extend(x for x in rv["results"] if x["verdict"] == "fail")

    every, seams = review / "stills-2s", review / "stills-seams"
    for folder, args in ((every, ["--every", "2"]), (seams, ["--seams"])):
        r = _node(cfg, [ROOT / "kit" / "stills.mjs", film_dir / "project", "--out", folder, *args])
        if r.returncode:
            raise RuntimeError(f"stills failed: {r.stderr[-800:]}")
    two = json.loads((every / "stills.json").read_text(encoding="utf-8"))
    first = two[0]
    ask([every / first["file"]], ["thumbnail"], {"film": conf.get("id"), "scene": first["scene"], "shot": first["shot"], "plan": "the first frame of the film",
                                              "frames": {first["file"]: {"t": first["t"], "scene": first["scene"], "shot": first["shot"]}}})
    for path in sheets(two, every, review):
        ask([path], ["level"], {"film": conf.get("id"), "scene": "whole film", "shot": path.stem, "plan": "a contact sheet: one frame every 2 seconds, in order; judge whether any tile is flat, empty or unfinished and say which"},
            refs_for("battles", 2) + refs_for("places", 1))
    strips = {}
    for s in json.loads((seams / "stills.json").read_text(encoding="utf-8")):
        if s["why"] in ("seam", "bound"):
            strips.setdefault(s["file"].rsplit("-", 1)[0], []).append(s)
    titles = {s["id"]: s for s in sb["scenes"]}
    for name, frames in sorted(strips.items()):
        if len(frames) != 6:
            continue
        frames.sort(key=lambda f: f["t"])
        scene = frames[-1]["scene"]
        ask([seams / f["file"] for f in frames], ["transition-smooth"], {"film": conf.get("id"), "scene": scene, "shot": frames[-1]["shot"], "t": frames[2]["t"],
                                                                        "plan": f"a cut in {titles.get(scene, {}).get('id', scene)}"}, strip_labels=[f"{f['t']:.2f} s" for f in frames])
    (review / "asked-film.json").write_text(json.dumps(asked) + "\n", encoding="utf-8")
    log(f"whole film: {sum(asked.values())} frame checks, {len(fails)} fail")
    return fails


def check_problems(film_dir, made):
    """{scene id: [problem]} from the errors that stopped the render at `hyperframes check`, placed by their time in the film."""
    errors = [e for step in made.get("steps", []) if step.get("name") == "check" and not step.get("ok") for e in step.get("detail", {}).get("errors", [])]
    if not errors:
        return {}
    spans = json.loads((Path(film_dir) / "project" / "build-data.json").read_text(encoding="utf-8"))["scenes"]
    out = {}
    for e in errors:
        at = e.get("time") or 0
        scene = next((s for s in spans if s["off"] <= at < s["off"] + s["dur"]), spans[-1])
        out.setdefault(scene["id"], []).append(
            f"[final check: {e.get('code')}] at {at - scene['off']:.2f} s of the scene: {e.get('message')} Text \"{e.get('text', '')}\" ({e.get('selector', '')})")
    return out


def whole(film_dir, env=None, cfg=None, render=True, look=False, draft=True, log=print):   # vision review of the film off (user, 2026-12-11)
    """After the scenes: the whole build with the probe, the vision review of the film, the render (a draft unless draft=False) and the self-review."""
    import make_film
    import self_review
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    problems = build_film(film_dir, cfg)
    log(f"whole film build: {len(problems)} problems")
    fails = look_film(film_dir, env=env, cfg=cfg, log=log) if look and not any("crashed" in p for p in problems) else []
    film = None
    if render and not any("crashed" in p for p in problems):   # the film is made whatever the checks say (user, 2026-12-11); problems are still reported
        from edit_agent import no_check
        silent = any(film_dir.glob("voice/*.draft")) or envcfg.script_only(cfg)   # the sync check is Whisper
        film = make_film.make_film(film_dir, draft=draft, skip_sync=silent, cfg=cfg, log=log, runner=no_check)
        found = check_problems(film_dir, film) if film.get("failed") == "check" else {}
        if found:                                         # one fix round for what only the final check sees
            for sid, wrong in found.items():
                log(f"final check: {len(wrong)} problem(s) back to the writer of {sid}")
                _session(fix_prompt(film_dir, sid, wrong, [], cfg), film_dir, sid, env, cfg)
            problems = build_film(film_dir, cfg)
            if not problems:
                film = make_film.make_film(film_dir, draft=draft, skip_sync=silent, cfg=cfg, log=log)
    review = self_review.write(film_dir)
    return {"problems": problems, "fails": fails, "film": film and film.get("film"), "failed_step": film and film.get("failed"), "self_review": review}


def main(argv):
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 2
    val = lambda n, d: argv[argv.index(n) + 1] if n in argv else d
    only = val("--only", None)
    film_dir = Path(argv[0]).resolve()
    t0 = time.time()
    report = {"scenes": scenes(film_dir, only=only and only.split(","), rounds=int(val("--rounds", ROUNDS)), jobs=int(val("--jobs", 1)), keep="--keep" in argv)}
    if not only:
        report["whole"] = whole(film_dir, render="--no-render" not in argv)
    report["seconds"] = round(time.time() - t0)
    (film_dir / "scene-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    left = report["scenes"]["problems"] + report.get("whole", {}).get("problems", [])
    for p in left:
        print("LEFT", p)
    print(f"scenes: {len(report['scenes']['scenes'])}, left {len(left)}, {report['seconds']} s")
    return 1 if left else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
