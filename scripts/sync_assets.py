"""Move the drawings past videos made into the shared kit, one file each in kit\\assets\\<category>\\ (docs\\TASK-asset-library.md).

    python -I -X utf8 scripts\\sync_assets.py list              # JSON: every drawing of every run and whether it can be added
    python -I -X utf8 scripts\\sync_assets.py add <id> [<id>...]  # add the chosen ones

Nothing in a run folder is changed. The gate, the import rewriting and the registration are promote_blocks.py's.
"""
import datetime
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import blocks as B
import envcfg
import promote_blocks as P

ROOT = B.ROOT
CATEGORIES = {
    "animals": "animal horse camel dog elephant tiger lion bird crow hawk cow goat sheep yak snake deer moth peacock",
    "weapons": "weapon sword talwar spear bow arrow gun cannon musket shield dhal kirpan khanda",
    "flags": "flag nishan banner pennant",
    "vehicles": "cart boat palanquin chariot",
    "buildings": "building fort house gate wall tent palace mosque temple gurdwara tower bridge hall village",
    "people": "person guru man woman boy child soldier sikh king mata bibi figure rider crowd",
    "nature": "tree river hill mountain cloud sky sun moon rain snow field",
}
NEVER_DRAWN = re.compile(r"sahibzad|panj_?pyar", re.I)
CONFIRMABLE = {"scene not clean", "no test"}


def run_folders(root=ROOT):
    root = Path(root)
    found = sorted(root.glob("pipeline/runs/*/video")) + sorted(root.glob("backup/*/run/video"))
    return [d for d in found if (d / "film.json").is_file() and (d / "storyboard.json").is_file()]


def video_name(film):
    return film.parent.name if film.parent.name != "run" else film.parent.parent.name


def category(name, comment):
    tag = re.search(r"\((%s|props)\)" % "|".join(CATEGORIES), comment)
    if tag:
        return tag.group(1)
    split = lambda s: {w.lower() for w in re.findall(r"[A-Z]?[a-z]+|[A-Z]+(?![a-z])", s)}
    for words in (split(name), split(comment)):
        for cat, ws in CATEGORIES.items():
            if words & set(ws.split()):
                return cat
    return "props"


def _cast_candidates(film):
    """The drawings of <film>\\cast.mjs, in the shape of promote_blocks.candidates; the scene is one that uses the drawing."""
    f = film / "cast.mjs"
    if not f.is_file():
        return []
    src, out = f.read_text(encoding="utf-8"), []
    order = [s["id"] for s in json.loads((film / "storyboard.json").read_text(encoding="utf-8"))["scenes"]]
    lines = src.split("\n")
    for name in B.exports_of(src):
        a, z = B.span_of(src, name)
        if not P.DRAWING.match(lines[a - 1]) or "`" not in "\n".join(lines[a - 1:z]) or re.fullmatch(r"[A-Z0-9_]+", name):
            continue
        uses = [s for s in order if any(re.search(rf"\b{re.escape(name)}\b", t) for _, t in P._scene_sources(film, s))]
        scene = next((s for s in uses if P._scene_clean(film, s)), uses[0] if uses else "cast")
        out.append({"name": name, "file": "cast.mjs", "body": "\n".join(lines[a - 1:z]), "scene": scene, "kind": "drawing",
                    "comment": B.comment_above(src, name), "searched": ""})
    return out


def entries(root=ROOT, cfg=None):
    """[{id, name, video, category, state, reason, ...}] for every drawing of every run."""
    cfg = cfg or envcfg.load()
    out = []
    for film in run_folders(root):
        # a drawing builds its SVG in a template string; position helpers do not
        cands = [c for c in P.candidates(film) if c["kind"] == "drawing" and "`" in c["body"]] + _cast_candidates(film)
        cache = {}
        if any(c["file"] == "cast.mjs" for c in cands):      # gate() looks for new\cast.test.mjs; the cast's test sits beside it
            t = film / "cast.test.mjs"
            cache["cast"] = "no test" if not t.is_file() else "" if subprocess.run(
                [cfg["node"], "--test", t.name], cwd=str(film), env=envcfg.child_env(cfg), capture_output=True).returncode == 0 else "test fails"
        for c in cands:
            why = P.gate(film, c, root, cache=cache, cfg=cfg)
            ref = None
            if "clash, same body" in why:
                state, why = "in-library", ["already in the kit"]
            elif NEVER_DRAWN.search(c["name"]):
                state, why = "blocked", ["a Sahibzada or one of the Panj Pyare is never drawn"]
            elif set(why) - CONFIRMABLE:
                state = "blocked"
            else:
                ref = P._reference(film, c["scene"], c["name"])
                state = "blocked" if not ref else "needs-confirm" if why else "new"
                why = why if ref else why + ["no still image"]
            out.append({**c, "id": f"{video_name(film)}:{c['file']}:{c['name']}", "video": video_name(film), "film": str(film),
                        "category": category(c["name"], c["comment"]), "state": state, "reason": ", ".join(why),
                        "still": str(ref[3]) if ref else None, "ref": ref})
    return out


PUBLIC = ("id", "name", "video", "category", "state", "reason", "still")


def listing(root=ROOT, cfg=None):
    return [{k: e[k] for k in PUBLIC} for e in entries(root, cfg)]


# ---------------- the local model: extra body-part options ----------------
ASK = """You edit one JavaScript function that returns an SVG string. Add optional settings to its options object `o`:
o.headScale (number, default 1): scales only the head, about the neck.
o.legSwing (number of degrees, default 0): rotates the legs, about the hips.
RULES: with no new settings given, the function must return EXACTLY the same string as before, character for character
(add a transform only when the setting differs from its default). Change nothing else. Add only the settings that make sense
for this drawing.
Reply as JSON: {"code": "<the whole new function>", "options": ["headScale"]}
FUNCTION:
"""
SAMPLES = {"headScale": 1.3, "legSwing": 12}
ARGS = {"id": "t", "x": 540, "y": 1500, "k": 1, "s": 1, "flip": False, "n": 3, "i": 0, "seed": 1, "w": 400, "h": 300, "t": 0}
FORBIDDEN = re.compile(r"\b(process|require|import|fetch|eval|Function|globalThis|constructor|WebSocket)\b")


def ask_local(prompt, cfg, temperature=0):
    env = {**(cfg.get("env") or {}), **os.environ}
    model = env.get("VP_VISION_OLLAMA") or env.get("OLLAMA_MODEL") or "qwen3.5:9b"
    body = {"model": model, "stream": False, "think": False, "format": "json", "keep_alive": "5m", "options": {"temperature": temperature, "num_ctx": 16384},
            "messages": [{"role": "user", "content": prompt}]}
    req = urllib.request.Request(env.get("OLLAMA_URL", "http://localhost:11434").rstrip("/") + "/api/chat",
                                 json.dumps(body).encode("utf-8"), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as resp:
        return json.loads(resp.read().decode("utf-8"))["message"]["content"]


def _run_drawing(module, name, args, cfg):
    """The SVG the drawing returns, in a fresh node that may only read files (the code under test came from a model)."""
    js = f"const m = await import({json.dumps(module.as_uri())}); process.stdout.write(String(m[{json.dumps(name)}](...{json.dumps(args)})));"
    r = subprocess.run([cfg["node"], "--permission", "--allow-fs-read=*", "--input-type=module", "-e", js], env=envcfg.child_env(cfg),
                       capture_output=True, text=True, encoding="utf-8", timeout=60)
    return r.stdout if r.returncode == 0 else None


def add_options(dest, name, cfg, ask=ask_local):
    """Let the local model add options to kit\\assets\\...\\<name>.mjs. Kept only if the plain drawing is byte-identical. -> (options, why not)"""
    src = dest.read_text(encoding="utf-8")
    a, z = B.span_of(src, name)
    lines = src.split("\n")
    old = "\n".join(lines[a - 1:z])
    params = re.search(r"\(([^()]*?)\bo\s*=\s*\{\}\s*\)", lines[a - 1])
    if not params:
        return [], "no options object to extend"
    names = [p.split("=")[0].strip() for p in params.group(1).split(",") if p.strip()]
    if not all(n.lower() in ARGS for n in names):
        return [], "cannot call it to check an edit"
    args = [ARGS[n.lower()] for n in names]
    if len(old) > 20000:
        return [], "too long for the local model"
    try:
        reply = json.loads(ask(ASK + old, cfg))
        code, options = reply["code"].strip("\n"), [o for o in reply["options"] if o in SAMPLES]
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as e:
        return [], f"the local model did not answer usably ({type(e).__name__})"
    head = re.match(rf"export (?:async )?(?:function\*? |const ){re.escape(name)}\b", code)
    top = {l for l in old.split("\n")[1:] if l and not l[0].isspace()}
    if not options or not head or B.exports_of(code) != [name] or FORBIDDEN.search(code) \
            or any(l and not l[0].isspace() and l not in top and l[0] not in "})" for l in code.split("\n")[1:]):
        return [], "the edit changed more than the function"
    trial = dest.with_name(f"_try-{dest.name}")
    try:
        trial.write_text("\n".join(lines[:a - 1] + code.split("\n") + lines[z:]), encoding="utf-8")
        before, after = _run_drawing(dest, name, args, cfg), _run_drawing(trial, name, args, cfg)
        if not before or "<" not in before or before != after:
            return [], "the edit changed the plain drawing"
        for o in options:
            changed = _run_drawing(trial, name, args + [{o: SAMPLES[o]}], cfg)
            if not changed or changed == before:
                return [], f"o.{o} does nothing"
        os.replace(trial, dest)
        return options, ""
    finally:
        trial.unlink(missing_ok=True)


# ---------------- add ----------------
def _asset_source(e, root, dest_rel):
    """The drawing's source file with only this drawing exported, or (None, why)."""
    src = (Path(e["film"]) / e["file"]).read_text(encoding="utf-8")
    if e["file"] == "cast.mjs":
        src = src.replace("'./kit.mjs'", "'../kit.mjs'")
    src = re.sub(r"^export\s*\{[^}]*\};?[ \t]*\n", "", src, flags=re.M)
    src, why = P._rewrite_imports(src, root, dest_rel)
    return (None, why) if why else (P._unexport(src, [n for n in B.exports_of(src) if n != e["name"]]), "")


def add_one(e, root, cfg, ask=ask_local, today=None):
    """-> (ok, message). Writes the file, registers it as "pending approval"; puts everything back if the catalog check fails."""
    root = Path(root)
    name, cat = e["name"], e["category"]
    if name in P.kit_exports(root):
        return False, "a drawing of this name is already in the kit"
    dest_rel = f"kit/assets/{cat}/{name}.mjs"
    src, why = _asset_source(e, root, dest_rel)
    if why:
        return False, why
    cfgp, overp = root / "kit" / "blocks" / "scan-config.json", root / "kit" / "blocks" / "overrides.json"
    before = {p: p.read_bytes() for p in (cfgp, overp)}
    frame = root / B.frame_name(e["video"], name, e["ref"][0])
    made = [root / dest_rel, frame, root / "kit" / "blocks" / "sheets" / f"{name}.jpg"]
    made = [p for p in made if not p.exists()]
    try:
        today = today or datetime.date.today().isoformat()
        P._write_if_changed(root / dest_rel, f"// Synced from {e['video']} {e['file']} on {today} by scripts/sync_assets.py; pending approval.\n" + src)
        options, note = add_options(root / dest_rel, name, cfg, ask)
        t, shot, call, png = e["ref"]
        P._write_if_changed(frame, P._jpeg(png), text=False)
        sc, over = json.loads(before[cfgp]), json.loads(before[overp])
        sc["modules"].append(dest_rel)
        sc.setdefault("films", {}).setdefault(e["video"], {"file": "", "source": f"pipeline run {e['video']}"})
        sc.setdefault("extra_groups", {})[name] = cat.capitalize()
        draws = e["comment"] or f"{name}: drawn for {e['video']}"
        if options:
            draws += " Options: " + ", ".join(f"o.{o}" for o in options) + "."
        over[name] = {"status": "pending approval", "draws": draws, "usage": call,
                      "reference": {"film": e["video"], "time": t, "frame": frame.relative_to(root).as_posix(), "scene": e["scene"], "shot": shot}}
        P._dump(cfgp, sc)
        P._dump(overp, over)
        data = B.scan(root)
        B.cards(root)
        sheet = root / data["blocks"][name]["sheet"]
        if not sheet.exists():
            shutil.copyfile(frame, sheet)
        problems = B.check(root)
        if problems:
            raise RuntimeError(problems[0])
    except Exception as err:      # anything half-registered would break the catalog for every later video
        for p, b in before.items():
            p.write_bytes(b)
        for p in made:
            p.unlink(missing_ok=True)
        B.scan(root)
        B.cards(root)
        return False, f"not added: {err}"
    return True, f"added to kit/assets/{cat}" + (f" with {', '.join(options)}" if options else f" (no body-part options: {note})")


def add(ids, root=ROOT, cfg=None, ask=ask_local, progress=None):
    cfg = cfg or envcfg.load()
    state = {"running": True, "done": 0, "total": len(ids), "results": []}
    save = lambda: progress and P._write_if_changed(progress, json.dumps(state))
    save()
    try:
        known = {e["id"]: e for e in entries(root, cfg)}
        for i in ids:
            e = known.get(i)
            if not e or e["state"] not in ("new", "needs-confirm"):
                ok, msg = (True, "already in the kit") if e and e["state"] == "in-library" else (False, e["reason"] if e else "unknown id")
            else:
                ok, msg = add_one(e, root, cfg, ask)
            state["results"].append({"id": i, "ok": ok, "message": msg})
            state["done"] += 1
            save()
    finally:
        state["running"] = False
        save()
    return state["results"]


def main(argv):
    if argv[:1] == ["list"]:
        print(json.dumps(listing(), ensure_ascii=False))
        return 0
    if argv[:1] == ["add"] and argv[1:]:
        cfg = envcfg.load()
        results = add(argv[1:], cfg=cfg, progress=Path(cfg["env"]["TMP"]) / "asset-sync.json")
        for r in results:
            print(("added " if r["ok"] else "FAILED ") + r["id"] + ": " + r["message"])
        return 0 if all(r["ok"] for r in results) else 1
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
