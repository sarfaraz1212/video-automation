"""Imports the Zorawar Singh v6 film (kit/fixtures/zorawar) as a pipeline run, so the panel's Film editor can edit it (user, 2026-12-11).

    python -I -X utf8 scripts\\import_zorawar.py              # make the run folder and prove the split changed nothing
    python -I -X utf8 scripts\\import_zorawar.py --register   # also list it in the panel (the admin database)

The fixture keeps every scene in one scenes.mjs; the edit agent edits video/scenes/<id>.mjs, so the file is split: the shared
helpers go to video/new/zorawar.mjs and each `{ open('<id>') ... }` block moves, unchanged, into its own scene file. The split
build must match the monolith build file for file, else the run folder is removed again.
"""
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
FIX = ROOT / "kit" / "fixtures" / "zorawar"
SRC = Path(envcfg.load()["shorts_repo"]) / "zorawar-singh"
RUN_ID = "20261211-zorawar-singh-v6"
RUN = Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline") / "runs" / RUN_ID
SHARED = "new/zorawar.mjs"


def split(src, base=FIX):
    """(shared module, {scene id: scene module}) from the monolith's text. `base` resolves its relative kit imports."""
    lines = src.splitlines(keepends=True)
    start = next(i for i, l in enumerate(lines) if l.startswith("export function SCENES("))
    end = max(i for i, l in enumerate(lines) if l.rstrip() == "}")
    head, body = lines[:start], lines[start + 1:end]
    shared, names = [], []
    for l in head:
        m = re.match(r"import \{([^}]*)\} from '([^']+)';", l)
        if m:
            url = (base / m.group(2)).resolve().as_uri()
            shared.append(l.replace(m.group(2), url))
            shared.append(f"export {{{m.group(1)}}} from '{url}';\n")
            names += [n.strip() for n in m.group(1).split(",") if n.strip()]
            continue
        c = re.match(r"const (\w+) =", l)
        if c:
            names.append(c.group(1))
            l = "export " + l
        shared.append(l)
    first = next(i for i, l in enumerate(body) if re.match(r"  // =+ ", l))
    pre = {m.group(1): l for l in body[:first] if (m := re.match(r"  const (\w+) =", l)) and m.group(1) != "open"}   # open comes from the build
    cuts = [i for i, l in enumerate(body) if re.match(r"  // =+ ", l)] + [len(body)]
    scenes = {}
    for a, b in zip(cuts, cuts[1:]):
        block = "".join(body[a:b]).rstrip() + "\n"
        sid = re.search(r"open\('(\w+)'\)", block).group(1)
        local = "".join(l for n, l in pre.items() if re.search(rf"\b{n}\b", block))
        text = local + block
        used = [n for n in dict.fromkeys(names) if re.search(rf"(?<![\w$]){re.escape(n)}\b", text)]
        scenes[sid] = (f"// Zorawar Singh v6, scene {sid}: moved unchanged from kit/fixtures/zorawar/scenes.mjs (import, 2026-12-11).\n"
                       f"import {{ {', '.join(used)} }} from '../{SHARED}';\n\n"
                       f"export default function ({{ open, sfx, scenes, DUR, W, RIVERS }}) {{\n{text}}}\n")
    return "".join(shared), scenes


def stage_split(dest, src_text):
    shared, scenes = split(src_text)
    for name in ("narration", "voice", "plain", "takes"):     # plain/ (the unpaused clips) goes to work/, where pauses.py and cut_take.py look
        shutil.copytree(FIX / name, dest / ("work" if name == "plain" else name), dirs_exist_ok=True)
    film = json.loads((FIX / "film.json").read_text(encoding="utf-8"))
    (dest / "film.json").write_text(json.dumps(film, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (dest / "new").mkdir(parents=True, exist_ok=True)
    (dest / SHARED).write_text(shared, encoding="utf-8")
    (dest / "scenes").mkdir(exist_ok=True)
    for sid, text in scenes.items():
        (dest / "scenes" / f"{sid}.mjs").write_text(text, encoding="utf-8")
    if list(scenes) != film["order"]:
        raise SystemExit(f"split scenes {list(scenes)} differ from the film's order {film['order']}")


def build(film_dir, out):
    import envcfg
    import scene_agent as sa
    r = sa._node(envcfg.load(), [ROOT / "kit" / "build.mjs", film_dir, "--out", out])
    if r.returncode:
        raise SystemExit(f"build of {film_dir} failed:\n{(r.stdout or '')[-2000:]}\n{(r.stderr or '')[-2000:]}")


def outputs(project, film_dir):
    """{file: text} of a build, with the film folder's own path taken out (the two builds live in different folders)."""
    files = ["index.html", "timing.json"] + [f"compositions/{p.name}" for p in sorted((project / "compositions").glob("*.html"))]
    marks = {str(film_dir), film_dir.as_posix(), film_dir.as_uri()}
    out = {}
    for f in files:
        t = (project / f).read_text(encoding="utf-8")
        for m in sorted(marks, key=len, reverse=True):
            t = t.replace(m, "<FILM>")
        out[f] = t
    return out


def make():
    import fixture_film
    if RUN.exists():
        raise SystemExit(f"{RUN} exists already: remove it first to import again")
    with tempfile.TemporaryDirectory() as tmp:
        mono, cut = Path(tmp) / "mono", Path(tmp) / "split"
        fixture_film.stage(mono)
        cut.mkdir()
        stage_split(cut, (FIX / "scenes.mjs").read_text(encoding="utf-8"))
        build(mono, mono / "project")
        build(cut, cut / "project")
        a, b = outputs(mono / "project", mono), outputs(cut / "project", cut)
        bad = [f for f in a if a[f] != b.get(f)] + [f for f in b if f not in a]
        if bad:
            raise SystemExit(f"the split build differs from the monolith in {len(bad)} files: {bad[:5]}")
        print(f"split checked: {len(a)} build files identical to the monolith build")
    video = RUN / "video"
    video.mkdir(parents=True)
    try:
        stage_split(video, (FIX / "scenes.mjs").read_text(encoding="utf-8"))
        film = json.loads((video / "film.json").read_text(encoding="utf-8"))
        film["id"] = RUN_ID
        (video / "film.json").write_text(json.dumps(film, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        import envcfg
        import scene_agent as sa
        if sa._node(envcfg.load(), [ROOT / "kit" / "tools" / "shim.mjs", video]).returncode:
            raise SystemExit("the kit shim (kit.mjs) could not be written")
        build(video, video / "project")
        (video / "renders").mkdir()
        shutil.copy2(SRC / "renders" / "zorawar-singh-v6.mp4", video / "renders" / "zorawar-singh-v6.mp4")
        (RUN / "research").mkdir()
        shutil.copy2(SRC / "RESEARCH.md", RUN / "research" / "DOSSIER.md")
        (RUN / "script").mkdir()
        lines = json.loads((FIX / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
        (RUN / "script" / "narration.txt").write_text("\n\n".join(l["text"] for l in lines) + "\n", encoding="utf-8")
        (RUN / "brief.json").write_text(json.dumps(brief(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (RUN / "status.json").write_text(json.dumps({"run_id": RUN_ID, "stage": "film ready", "updated": "2026-12-11T12:00:00"}, indent=2) + "\n", encoding="utf-8")
    except BaseException:
        shutil.rmtree(RUN, ignore_errors=True)
        raise
    print(f"imported: {RUN}")


def brief():
    return {"run_id": RUN_ID, "id": RUN_ID, "created": "2026-12-11T12:00:00",
            "topic": "General Zorawar Singh Kahluria: Jammu, Ladakh, Baltistan, western Tibet, To-yo 1841 (Zorawar Singh v6, imported for edits)",
            "references": [], "length_s": 178, "platform": "YouTube Shorts", "ratio": "9:16", "width": 1080, "height": 1920,
            "voice": "elevenlabs", "model": "sonnet", "warnings": [], "folder": str(RUN), "stage": "film ready", "status": "done"}


def register():
    sys.path.insert(0, str(ROOT / "api"))
    from sqlite_db import admin_db
    from store import ensure_schema, upsert_run
    db = admin_db()
    ensure_schema(db)
    upsert_run(db, brief())
    db.query("UPDATE runs SET stage = 'film ready', status = 'done' WHERE id = ?", [RUN_ID])
    import bridge
    bridge._make_steps(db, RUN_ID)   # the panel shows every step done, as for a finished run
    db.query("UPDATE run_steps SET status = 'done', note = 'imported', finished = started WHERE run_id = ?", [RUN_ID])
    print(f"registered {RUN_ID} in the admin database")


if __name__ == "__main__":
    if not RUN.exists():
        make()
    if "--register" in sys.argv:
        register()
