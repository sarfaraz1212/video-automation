"""Promote the drawings a film wrote (<film>/new/*.mjs) into the kit's block catalogue.

    python -I -X utf8 scripts\\promote_blocks.py report <film dir>
    python -I -X utf8 scripts\\promote_blocks.py apply  <film dir> [--scenes a,b] [--only x,y] [--group name=Title]
    python -I -X utf8 scripts\\promote_blocks.py approve <name>

report: which drawings pass the gate (clean scene, passing test, used, no clash), and what each one is nearest to.
apply:  copies the passing files to kit\\lib\\promoted\\<film id>-<x>.mjs as "pending approval" blocks (card, reference frame, sheet).
Run both on a copy of the film folder (the run folder is read-only), see tasks\\shot-groups\\02 and 03.
"""
import argparse
import datetime
import io
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import blocks as B
import envcfg

ROOT = B.ROOT
PROMOTED = "kit/lib/promoted"
DRAWING = re.compile(r"^export (?:function\*?|const [A-Za-z0-9_$]+ = (?:async\s+)?(?:\(|[A-Za-z_$][\w$]*\s*=>))")
IMPORT = re.compile(r"import\s*\{([^}]*)\}\s*from\s*['\"]([^'\"]+)['\"];?[ \t]*\n?", re.S)
SHOT = re.compile(r"(?:\bmk\(|\bshot\(\s*\w+\s*,\s*)'([A-Za-z0-9]+)'")
GROUPS = [("Forts and ground", "fort wall tower gate hall arch arcade court house town city palace mosque temple garhi window sill ledge"),
          ("Skies and land", "tree hill river cloud sky field reed mist storm night village land road hillock skyline"),
          ("Armies", "ranks crowd army rows"),
          ("People and rig", "man sikh soldier archer rider person elder figure mughal")]
DEFAULT_GROUP = "Flags and small things"


def _read(p):
    return Path(p).read_text(encoding="utf-8")


def _module_exports(root, data):
    """[(module, source)] in the shim's order: the catalogue's modules, then the modules of blocks not listed."""
    mods = list(data["modules"])
    mods += [b["module"] for b in data["blocks"].values() if b["module"] not in mods]
    return [(m, _read(Path(root) / m)) for m in dict.fromkeys(mods) if (Path(root) / m).is_file()]


def kit_exports(root=ROOT, skip=()):
    """{name: module path}: the shim's rule. Blocks first, then every export of each module; the first module with a name keeps it."""
    root = Path(root)
    data = json.loads(_read(root / "kit" / "blocks.json"))
    mods = [(m, s) for m, s in _module_exports(root, data) if m not in skip]
    keep = {m for m, _ in mods}
    out = {n: b["module"] for n, b in data["blocks"].items() if b["module"] in keep}
    for m, src in mods:
        # `export { SIKH };` too: a scene imports it from the shim like any other name
        listed = [p.split(" as ")[-1].strip() for g in re.findall(r"^export\s*\{([^}]*)\}", src, re.M) for p in g.split(",") if p.strip()]
        for n in B.exports_of(src) + listed:
            out.setdefault(n, m)
    return out


def _src_of(root, module):
    return _read(Path(root) / module)


# ---------------- candidates ----------------
def _scene_of(stem):
    m = re.match(r"(.+)-g\d+$", stem)
    return m.group(1) if m else stem


def candidates(film_dir):
    film_dir = Path(film_dir)
    out = []
    for f in sorted((film_dir / "new").glob("*.mjs")):
        if f.name.endswith(".test.mjs"):
            continue
        src = _read(f)
        lines = src.split("\n")
        for name in B.exports_of(src):
            a, z = B.span_of(src, name)
            kind = "drawing" if DRAWING.match(lines[a - 1]) and not re.fullmatch(r"[A-Z0-9_]+", name) else "constant"
            above, i = [], a - 2
            while i >= 0 and lines[i].startswith("//"):
                above.append(lines[i][2:].strip())
                i -= 1
            above.reverse()
            searched = next((l[len("new: searched"):].strip(" :") for l in above if l.startswith("new: searched")), "")
            out.append({"name": name, "file": f"new/{f.name}", "body": "\n".join(lines[a - 1:z]), "scene": _scene_of(f.stem), "kind": kind,
                        "comment": B.comment_above(src, name), "searched": searched})
    return out


# ---------------- the gate ----------------
def _scene_clean(film_dir, scene):
    p = Path(film_dir) / "work" / scene / "report.json"
    if not p.is_file():
        return False
    r = json.loads(_read(p))
    return r.get("problems") == [] and r.get("fails") == []


def _test_result(film_dir, stem, cache, cfg):
    if stem not in cache:
        t = Path(film_dir) / "new" / f"{stem}.test.mjs"
        if not t.is_file():
            cache[stem] = "no test"
        else:
            r = subprocess.run([cfg["node"], "--test", t.name], cwd=str(t.parent), env=envcfg.child_env(cfg), capture_output=True, text=True, encoding="utf-8", errors="replace")
            cache[stem] = "" if r.returncode == 0 else "test fails"
    return cache[stem]


def _scene_sources(film_dir, scene):
    d = Path(film_dir) / "scenes"
    files = [d / f"{scene}.mjs"] + sorted((d / scene).glob("*.mjs") if (d / scene).is_dir() else [])
    return [(f, _read(f)) for f in files if f.is_file()]


def gate(film_dir, cand, root=ROOT, skip=(), cache=None, cfg=None):
    """The reasons a candidate cannot be promoted; [] means it passes. skip: kit modules to ignore in the clash check (the file's own earlier copy)."""
    film_dir, root = Path(film_dir), Path(root)
    cfg = cfg or envcfg.load()
    cache = {} if cache is None else cache
    why = []
    if not _scene_clean(film_dir, cand["scene"]):
        why.append("scene not clean")
    stem = Path(cand["file"]).stem
    t = _test_result(film_dir, stem, cache, cfg)
    if t:
        why.append(t)
    if not any(re.search(rf"\b{re.escape(cand['name'])}\b", s) for _, s in _scene_sources(film_dir, cand["scene"])):
        why.append("not used")
    if cand["kind"] != "drawing":
        why.append("not a drawing")
    if re.search(r"from\s*['\"]\.\./cast\.mjs['\"]", _read(film_dir / cand["file"])):
        why.append("uses the film cast")
    module = kit_exports(root, skip).get(cand["name"])
    if module:
        src = _src_of(root, module)
        try:
            a, z = B.span_of(src, cand["name"])
            same = "\n".join(src.split("\n")[a - 1:z]) == cand["body"]
        except KeyError:
            same = False
        why.append("clash, same body" if same else "clash, different body: merge by hand")
    return why


# ---------------- report ----------------
def _nearest(cand, root):
    try:
        import block_search
    except ImportError:          # shortcut: the search script is step 1 of the plan; without it the column stays empty
        return ""
    hits = block_search.search(cand["name"] + " " + cand["comment"])
    return ", ".join([h["id"] if isinstance(h, dict) else str(h) for h in hits if (h["id"] if isinstance(h, dict) else str(h)) != cand["name"]][:2])


def report(film_dir, root=ROOT, cfg=None):
    film_dir, root = Path(film_dir), Path(root)
    cfg = cfg or envcfg.load()
    film_id = json.loads(_read(film_dir / "film.json"))["id"]
    cands, cache = candidates(film_dir), {}
    rows, passing = [], 0
    for c in cands:
        why = gate(film_dir, c, root, cache=cache, cfg=cfg)
        passing += not why
        rows.append((c, why))
    lines = [f"# Promote report: {film_id}", "", "| name | scene | kind | gate | nearest |", "|---|---|---|---|---|"]
    for c, why in rows:
        lines.append(f"| {c['name']} | {c['scene']} | {c['kind']} | {'passes' if not why else '; '.join(why)} | {_nearest(c, root)} |")
    seen = {}
    for c in cands:
        seen.setdefault(c["name"], []).append(c["scene"])
    lines += ["", "## Written more than once", ""]
    dups = {n: s for n, s in seen.items() if len(s) > 1}
    lines += [f"- {n}: {', '.join(s)}" for n, s in dups.items()] or ["- none"]
    lines += ["", f"Totals: {len(cands)} candidates, {sum(c['kind'] == 'drawing' for c in cands)} drawings, {passing} passing.", ""]
    text = "\n".join(lines)
    out = root / "pipeline" / "tmp" / f"promote-report-{film_id}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8")
    print(text)
    return text


# ---------------- apply ----------------
def _group_for(name, comment, group_of):
    if group_of and name in group_of:
        return group_of[name]
    words = {w.lower() for w in re.findall(r"[A-Z]?[a-z]+|[A-Z]+(?![a-z])", name)} | {w.lower() for w in re.findall(r"[A-Za-z]+", comment)}
    return next((t for t, ws in GROUPS if words & set(ws.split())), DEFAULT_GROUP)


def _rewrite_imports(src, root, dest_rel):
    """(new source, None) or (None, reason). Every `from '../kit.mjs'` name becomes an import of the module that exports it."""
    exports = kit_exports(root)
    per_module = {}
    for m in IMPORT.finditer(src):
        if m.group(2) != "../kit.mjs":
            return None, f"imports {m.group(2)}"
        for part in filter(None, (p.strip() for p in m.group(1).split(","))):
            name = part.split(" as ")[0].strip()
            if name not in exports:
                return None, f"cannot resolve {name}"
            per_module.setdefault(exports[name], []).append(part)
    base = (Path(root) / dest_rel).parent
    new = []
    for mod, parts in per_module.items():
        rel = Path(os.path.relpath(Path(root) / mod, base)).as_posix()
        new.append(f"import {{ {', '.join(parts)} }} from '{rel if rel.startswith('.') else './' + rel}';")
    first = IMPORT.search(src)
    body = IMPORT.sub("", src)
    if first:
        return body[:first.start()] + "\n".join(new) + "\n" + body[first.start():], None
    return src, None


def _unexport(src, names):
    for n in names:
        src = re.sub(rf"^export ((?:async )?(?:function\*?|const|let|class) {re.escape(n)}\b)", r"\1", src, flags=re.M)
    return src


def _reference(film_dir, scene, name):
    """(t, shot, call line, still path) from the scene source's first call of the name and the stills of the scene, or None."""
    for f, s in _scene_sources(film_dir, scene):
        lines = s.split("\n")
        i = next((k for k, l in enumerate(lines) if re.search(rf"\b{re.escape(name)}\(", l) and not l.lstrip().startswith("//")), None)
        if i is None:
            i = next((k for k, l in enumerate(lines) if re.search(rf"\b{re.escape(name)}\b", l) and not l.lstrip().startswith("//")), None)
        if i is None:
            continue
        shot = next((m.group(1) for l in reversed(lines[:i + 1]) for m in [SHOT.search(l)] if m), None)
        sj = Path(film_dir) / "work" / scene / "stills" / "stills.json"
        if not sj.is_file():
            return None
        stills = json.loads(_read(sj))
        mine = [e for e in stills if e.get("shot") == shot] or stills
        e = next((e for e in mine if e.get("why") == "middle"), mine[0] if mine else None)
        png = Path(film_dir) / "work" / scene / "stills" / e["file"] if e else None
        if not e or not png.is_file():
            return None
        return e["t"], shot, lines[i].strip()[:260], png
    return None


def _jpeg(png):
    from PIL import Image
    im = Image.open(png).convert("RGB")
    im = im.resize((540, round(im.height * 540 / im.width)))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=85)
    return buf.getvalue()


def _write_if_changed(p, data, text=True):
    p = Path(p)
    old = p.read_bytes() if p.exists() else None
    new = data.encode("utf-8") if text else data
    if old != new:
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(new)
    return old != new


def _dump(p, obj):
    _write_if_changed(p, json.dumps(obj, indent=1, ensure_ascii=False) + "\n")


def apply(film_dir, scenes=None, only=None, group_of=None, shim=False, root=ROOT, cfg=None, today=None):
    film_dir, root = Path(film_dir).resolve(), Path(root)
    cfg = cfg or envcfg.load()
    today = today or datetime.date.today().isoformat()
    film_id = json.loads(_read(film_dir / "film.json"))["id"]
    order = [s["id"] for s in json.loads(_read(film_dir / "storyboard.json"))["scenes"]]
    cands = candidates(film_dir)
    files = sorted({c["file"] for c in cands}, key=lambda f: (order.index(_scene_of(Path(f).stem)) if _scene_of(Path(f).stem) in order else len(order), f))
    cache, taken, summary = {}, {}, {"files": [], "blocks": [], "unexported": [], "skipped": []}
    cfgp, overp = root / "kit" / "blocks" / "scan-config.json", root / "kit" / "blocks" / "overrides.json"
    sc = json.loads(_read(cfgp))
    over = json.loads(_read(overp)) if overp.exists() else {}
    for f in files:
        mine = [c for c in cands if c["file"] == f]
        scene = mine[0]["scene"]
        if scenes is not None and scene not in scenes:
            continue
        stem = Path(f).stem
        dest_rel = f"{PROMOTED}/{film_id}-{stem}.mjs"
        passed = [c for c in mine if c["kind"] == "drawing" and not gate(film_dir, c, root, skip={dest_rel}, cache=cache, cfg=cfg)
                  and c["name"] not in taken and (only is None or c["name"] in only)]
        if not passed:
            summary["skipped"].append((f, "no drawing passes"))
            continue
        refs = {}
        for c in list(passed):
            r = _reference(film_dir, c["scene"], c["name"])
            if r:
                refs[c["name"]] = r
            else:
                passed.remove(c)
                summary["skipped"].append((f"{f}:{c['name']}", "no still"))
        if not passed:
            continue
        src, why = _rewrite_imports(_read(film_dir / f), root, dest_rel)
        if why:
            summary["skipped"].append((f, why))
            continue
        keep = {c["name"] for c in passed}
        other = kit_exports(root, {dest_rel})
        drop = [c["name"] for c in mine if c["name"] in taken or c["name"] in other or (c["kind"] == "drawing" and c["name"] not in keep)]
        src = _unexport(src, drop)
        for n in drop:
            summary["unexported"].append((n, dest_rel))
        header = f"// Promoted from {film_id} new/{Path(f).name} on {today} by scripts/promote_blocks.py; pending approval (kit/blocks.json).\n"
        dest = root / dest_rel
        if not (dest.exists() and _read(dest).split("\n", 1)[1] == src):
            _write_if_changed(dest, header + src)
        summary["files"].append(dest_rel)
        for n in B.exports_of(src):
            taken[n] = dest_rel
        if dest_rel not in sc["modules"]:
            sc["modules"].append(dest_rel)
        sc.setdefault("films", {}).setdefault(film_id, {"file": "", "source": f"pipeline run {film_dir.parent.name}"})
        for c in passed:
            t, shot, call, png = refs[c["name"]]
            frame = B.frame_name(film_id, c["name"], t)
            _write_if_changed(root / frame, _jpeg(png), text=False)
            sc.setdefault("extra_groups", {})[c["name"]] = _group_for(c["name"], c["comment"], group_of)
            draws = c["comment"] or f"{c['name']}: drawn for {film_id} {c['scene']}"
            over[c["name"]] = {"status": "pending approval", "draws": draws + (f" ({c['searched']})" if c["searched"] else ""), "usage": call,
                               "reference": {"film": film_id, "time": t, "frame": frame, "scene": c["scene"], "shot": shot}}
            summary["blocks"].append(c["name"])
    _dump(cfgp, sc)
    _dump(overp, over)
    data = B.scan(root)
    B.cards(root)
    for n in summary["blocks"]:
        b = data["blocks"].get(n)
        if b and not (root / b["sheet"]).exists():
            shutil.copyfile(root / b["reference"]["frame"], root / b["sheet"])
    problems = B.check(root)
    if problems:
        print("blocks.check found problems; files left for inspection:")
        print("\n".join(problems))
        summary["problems"] = problems
        return summary
    if shim:
        subprocess.run([cfg["node"], str(root / "kit" / "tools" / "shim.mjs"), str(film_dir)], check=True, env=envcfg.child_env(cfg))
    print(f"files: {len(summary['files'])}, blocks added: {len(summary['blocks'])}")
    for n, d in summary["unexported"]:
        print(f"  un-exported {n} in {d}")
    for f, w in summary["skipped"]:
        print(f"  skipped {f}: {w}")
    return summary


def approve(name, root=ROOT):
    root = Path(root)
    p = root / "kit" / "blocks" / "overrides.json"
    over = json.loads(_read(p))
    over[name]["status"] = "approved"
    _dump(p, over)
    B.scan(root)
    B.cards(root)
    return B.check(root)


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("report").add_argument("film")
    a = sub.add_parser("apply")
    a.add_argument("film")
    a.add_argument("--scenes")
    a.add_argument("--only")
    a.add_argument("--group", action="append", default=[], help="name=Title")
    sub.add_parser("approve").add_argument("name")
    args = ap.parse_args(argv)
    if args.cmd == "report":
        report(args.film)
    elif args.cmd == "apply":
        s = apply(args.film, scenes=args.scenes.split(",") if args.scenes else None, only=args.only.split(",") if args.only else None,
                  group_of=dict(g.split("=", 1) for g in args.group) or None)
        return 1 if s.get("problems") else 0
    else:
        probs = approve(args.name)
        print("\n".join(probs) or "blocks: all green")
        return 1 if probs else 0
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
