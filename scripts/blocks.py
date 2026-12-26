"""Cards and references for the kit's drawing blocks (phase 3).

    python -I -X utf8 scripts\\blocks.py check      every export has a card, every card a reference frame and a sheet, every module exists
    python -I -X utf8 scripts\\blocks.py scan       rebuild kit\\blocks.json from the kit sources, the usage maps and kit\\blocks\\overrides.json
    python -I -X utf8 scripts\\blocks.py frames     cut the missing reference frames from the films
    python -I -X utf8 scripts\\blocks.py cards      write kit\\blocks\\<group>.md from blocks.json

kit\\blocks.json is generated; hand-written text (what a block draws, its base, options, a different reference) goes in
kit\\blocks\\overrides.json, keyed by block id, and wins over what scan finds.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

ROOT = Path(__file__).resolve().parent.parent
STATUSES = ("approved", "pending approval")
DECL = re.compile(r"^export (?:async )?(?:function\*?|const|let|class) ([A-Za-z0-9_$]+)", re.M)
TOP = re.compile(r"^(export |function |async function |const |let |class )")


# ---------------- reading the sources ----------------
def exports_of(src):
    return DECL.findall(src)


def _lines(src):
    return src.split("\n")


def span_of(src, name):
    """(first line, last line), 1-based, of the declaration of an exported name, without the comment above or the blank lines after it."""
    lines = _lines(src)
    start = next((i for i, l in enumerate(lines) if re.match(rf"^export (?:async )?(?:function\*?|const|let|class) {re.escape(name)}\b", l)), None)
    if start is None:
        raise KeyError(name)
    end = len(lines) - 1
    for j in range(start + 1, len(lines)):
        if TOP.match(lines[j]) or re.match(r"^//\s*[-=]{3,}", lines[j]):
            end = j - 1
            break
    while end > start and (not lines[end].strip() or lines[end].lstrip().startswith("//")) and not lines[end].startswith((" ", "\t", "}")):
        end -= 1
    return start + 1, end + 1


def comment_above(src, name):
    lines = _lines(src)
    start = span_of(src, name)[0] - 1
    out, i = [], start - 1
    while i >= 0 and lines[i].startswith("//"):
        out.append(lines[i][2:].strip())
        i -= 1
    return " ".join(reversed(out)).strip()


def signature_of(src, name):
    lines = _lines(src)
    s = lines[span_of(src, name)[0] - 1]
    s = re.sub(r"^export (?:async )?", "", s)
    depth, start = 0, s.find("(") if re.match(r"(?:async )?function\*? *[\w$]+ *\(|(?:const|let) [\w$]+ = (?:async )?\(", s) else -1
    for i in range(start, len(s)) if start >= 0 else ():   # a function: cut at its parameters' closing paren, so `o = {}` stays
        depth += {"(": 1, ")": -1}.get(s[i], 0)
        if depth == 0:
            return s[:i + 1][:200]
    s = re.split(r"\s*(?:\{|=>)\s*", s, maxsplit=1)[0].rstrip(" =")   # parameters run over several lines
    return s[:200]


# ---------------- check ----------------
def check(root=ROOT):
    root = Path(root)
    problems = []
    bj = root / "kit" / "blocks.json"
    if not bj.exists():
        return [f"{bj} is missing (run: blocks.py scan)"]
    data = json.loads(bj.read_text(encoding="utf-8"))
    helpers = set(data.get("helpers", []))
    covered = {}
    mod_exports = {}
    for m in data.get("modules", []):
        p = root / m
        if not p.exists():
            problems.append(f"{m}: module missing")
            continue
        mod_exports[m] = exports_of(p.read_text(encoding="utf-8"))
    for bid, b in data.get("blocks", {}).items():
        covered.setdefault(b["module"], set()).add(b["export"])
    for m, names in mod_exports.items():
        for n in names:
            if n not in helpers and n not in covered.get(m, set()):
                problems.append(f"{n} ({m}): an export with no card (add a block for it, or list it under helpers)")
    cards = {}
    for gid, g in data.get("groups", {}).items():
        cp = root / g["card"]
        if not cp.exists():
            problems.append(f"{g['card']}: card file missing (run: blocks.py cards)")
            cards[gid] = None
        else:
            cards[gid] = cp.read_text(encoding="utf-8")
    for bid, b in data.get("blocks", {}).items():
        if b["module"] not in mod_exports:
            problems.append(f"{bid}: module {b['module']} is missing")
        elif b["export"] not in mod_exports[b["module"]]:
            problems.append(f"{bid}: export '{b['export']}' is not in {b['module']}")
        if b.get("status") not in STATUSES:
            problems.append(f"{bid}: status must be one of {STATUSES}, got {b.get('status')!r}")
        ref = b.get("reference") or {}
        if not ref.get("frame") or not (root / ref["frame"]).exists():
            problems.append(f"{bid}: reference frame {ref.get('frame')} is missing")
        if not b.get("sheet") or not (root / b["sheet"]).exists():
            problems.append(f"{bid}: sheet {b.get('sheet')} is missing")
        card = cards.get(b.get("group"))
        if card is not None and not re.search(rf"^## {re.escape(bid)}\s*$", card, re.M):
            problems.append(f"{bid}: no card section in {data['groups'][b['group']]['card']}")
    return problems


# ---------------- scan ----------------
def _group_table(bl_md):
    """{block name: group} from the 'Already in the kit' table of one-go/BLOCKS.md (backticked identifiers in each row)."""
    out = {}
    sect = bl_md.split("## Already in the kit")[1].split("## To port")[0] if "## Already in the kit" in bl_md else bl_md
    for row in sect.splitlines():
        if not row.startswith("|") or row.startswith("|---") or row.startswith("| Group"):
            continue
        cells = [c.strip() for c in row.strip("|").split("|")]
        if len(cells) < 2:
            continue
        group = cells[0]
        for tok in re.findall(r"`([A-Za-z_][A-Za-z0-9_]*)`", cells[1]):
            out.setdefault(tok, group)
    return out


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def frame_name(film, block, t):
    return f"prompts/refs/frames/{film}-{block}-{int(t // 60):02d}{int(t % 60):02d}.jpg"


def scan(root=ROOT):
    root = Path(root)
    cfgp = root / "kit" / "blocks" / "scan-config.json"
    cfg = json.loads(cfgp.read_text(encoding="utf-8"))
    over = json.loads((root / "kit" / "blocks" / "overrides.json").read_text(encoding="utf-8")) if (root / "kit" / "blocks" / "overrides.json").exists() else {}
    table = _group_table((root / "one-go" / "BLOCKS.md").read_text(encoding="utf-8"))
    table.update(cfg.get("extra_groups", {}))
    usage = {}
    for up, film in cfg.get("usage", {}).items():
        u = json.loads((root / up).read_text(encoding="utf-8"))
        for name, e in u["blocks"].items():
            usage.setdefault(name, (film, e))
    scene_src = {film: (root / p).read_text(encoding="utf-8") for film, p in cfg.get("scene_sources", {}).items()}
    blocks, helpers, all_exports = {}, [], {}
    for m in cfg["modules"]:
        src = (root / m).read_text(encoding="utf-8")
        for n in exports_of(src):
            all_exports[(m, n)] = src
    groups = {}
    for (m, n), src in all_exports.items():
        group = table.get(n)
        if not group:
            helpers.append(n)
            continue
        gid = _slug(group)
        groups[gid] = {"title": group, "card": f"kit/blocks/{gid}.md"}
        a, z = span_of(src, n)
        b = {"group": gid, "module": m, "export": n, "lines": [a, z], "signature": signature_of(src, n), "draws": comment_above(src, n) or f"{n}: see its source",
             "status": "approved", "sheet": f"kit/blocks/sheets/{n}.jpg", "library_card": None}
        film, e = usage.get(n, (None, None))
        o = over.get(n, {})
        if e or o.get("ref_like"):
            like = o.get("ref_like")
            film, e = (usage[like] if like in usage else (film, e))
        if e:
            t = o.get("time", e["first"]["film_t"])
            b["reference"] = {"film": film, "source": cfg["films"][film]["source"], "film_file": cfg["films"][film]["file"], "time": t,
                              "frame": frame_name(film, n, t), "scene": e["first"]["scene"], "shot": e["first"]["shot"], "shots_using": e["shots"]}
            call = next((l.strip() for l in scene_src.get(film, "").splitlines() if re.search(rf"\b{re.escape(n)}\(", l) and not l.lstrip().startswith("//")), "")
            if call:
                b["usage"] = call[:260]
        b.update({k: v for k, v in o.items() if k not in ("time", "ref_like")})
        if "reference" in o and isinstance(o["reference"], dict):
            ref = {**b.get("reference", {}), **o["reference"]}
            film_cfg = cfg["films"].get(ref.get("film"), {})
            ref.setdefault("film_file", film_cfg.get("file"))      # a block from another film names it in the override; the file and source come from the config
            ref.setdefault("source", film_cfg.get("source"))
            if "time" in ref and "frame" not in o["reference"]:
                ref["frame"] = frame_name(ref["film"], n, ref["time"])
            b["reference"] = ref
        blocks[n] = b
    for extra in cfg.get("ported", []):                 # blocks ported from the other films are listed by hand in overrides
        pass
    data = {"version": 1, "films": cfg["films"], "modules": cfg["modules"], "groups": dict(sorted(groups.items())), "helpers": sorted(set(helpers)), "blocks": dict(sorted(blocks.items()))}
    (root / "kit" / "blocks.json").write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return data


def frames(root=ROOT, cfg=None):
    root = Path(root)
    cfg = cfg or envcfg.load()
    data = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
    made, failed = 0, []
    for bid, b in data["blocks"].items():
        ref = b.get("reference") or {}
        out = root / ref.get("frame", "")
        if not ref.get("frame") or out.exists():
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        r = subprocess.run([cfg["ffmpeg"], "-hide_banner", "-loglevel", "error", "-y", "-ss", str(ref["time"]), "-i", envcfg.expand(ref["film_file"]), "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "3", str(out)],
                           capture_output=True, text=True, env=envcfg.child_env(cfg))
        if r.returncode == 0 and out.exists():
            made += 1
        else:
            failed.append(bid)
    return made, failed


def cards(root=ROOT):
    root = Path(root)
    data = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
    for gid, g in data["groups"].items():
        lines = [f"# {g['title']}", "", "Generated by `scripts\\blocks.py cards` from `kit\\blocks.json`; edit `kit\\blocks\\overrides.json`, not this file.", ""]
        for bid, b in data["blocks"].items():
            if b["group"] != gid:
                continue
            ref = b.get("reference") or {}
            lines += [f"## {bid}", "", f"- **Signature:** `{b['signature']}`", f"- **Draws:** {b['draws']}"]
            if b.get("base"):
                lines.append(f"- **Base:** {b['base']}")
            if b.get("size"):
                lines.append(f"- **Size:** {b['size']}")
            if b.get("options"):
                lines.append(f"- **Options:** {b['options']}")
            if b.get("draws_note"):
                lines.append(f"- **Note:** {b['draws_note']}")
            if b.get("usage"):
                lines.append(f"- **Usage:** `{b['usage']}`")
            lines.append(f"- **Where:** `{b['module']}` lines {b['lines'][0]}-{b['lines'][1]}")
            if ref:
                lines.append(f"- **Reference:** {ref.get('film')}, `{ref.get('source')}`, on screen at {ref.get('time')} s ({ref.get('scene', '')} {ref.get('shot', '')}); frame `{ref.get('frame')}`")
            lines.append(f"- **Library card:** {b.get('library_card') or 'none'}")
            lines.append(f"- **Status:** {b['status']}")
            lines.append(f"- **Sheet:** `{b['sheet']}`")
            lines.append("")
        (root / g["card"]).parent.mkdir(parents=True, exist_ok=True)
        (root / g["card"]).write_text("\n".join(lines), encoding="utf-8")
    reference(root)
    return len(data["groups"])


def _call(sig):
    """`function f(a, o = {})` and `const f = (a, o = {})` read as `f(a, o = {})`."""
    return re.sub(r"^(?:async )?function\*? *([\w$]+) *\(|^(?:const|let) ([\w$]+) = (?:async )?\(", lambda m: (m[1] or m[2]) + "(", sig)


def _short(text, n=240):
    text = re.sub(r"\s+", " ", re.sub(r"-{4,}", "", text)).strip()
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0] + " … (more in its card)"


def reference(root=ROOT):
    """kit/REFERENCE.md: one page a scene writer reads instead of exploring the kit. Every block's call and what it draws,
    the sound names and what each build check fails on. Returns its path."""
    root = Path(root)
    kit = root / "kit"
    data = json.loads((kit / "blocks.json").read_text(encoding="utf-8"))
    out = ["# The kit on one page", "", "Generated by `scripts\\blocks.py` from `kit\\blocks.json`, `kit\\sfx-table.mjs` and `kit\\checks\\`; do not edit.",
           "Every block is imported from `../kit.mjs`. A block's card (`kit/blocks/<group>.md`) has a worked usage line; open it only for a block you use.", ""]
    for gid, g in data["groups"].items():
        rows = [(bid, b) for bid, b in data["blocks"].items() if b["group"] == gid]
        if rows:
            out += [f"## {g['title']}", ""]
            out += [f"- `{_call(b['signature'])}`: {_short(b['draws'])}" + ("" if b["status"] == "approved" else " (pending approval)") for bid, b in rows]
            out.append("")
    sfx = re.search(r"export const SFX = \{(.*?)\n\};", (kit / "sfx-table.mjs").read_text(encoding="utf-8"), re.S)
    out += ["## Sounds", "", "`sfx(S, name, t, vol, {len, from, fin, fout})` with name one of: " + ", ".join(re.findall(r"(\w+): \[", sfx.group(1) if sfx else "")), ""]
    out += ["## What the build checks (a failure names the check)", ""]
    for f in sorted((kit / "checks").glob("*.mjs")):
        if f.stem in ("index", "lib"):
            continue
        head = []
        for line in f.read_text(encoding="utf-8").splitlines():
            if not line.startswith("//"):
                break
            head.append(line[2:].strip())
        out.append(f"- **{f.stem}**: " + re.sub(r"\s*\(Calibrated on[^)]*\)", "", " ".join(head)))
    path = kit / "REFERENCE.md"
    path.write_text("\n".join(out) + "\n", encoding="utf-8")
    return path


# ---------------- sheets ----------------
MIN_INK = 0.002   # a drawing whose picture is less than 0.2% ink is blank (animated in, or off the stage): the reference alone is shown
def sheet_plan(ids, report, pngs):
    """'drawn' (the block alone beside its reference frame) or 'reference-only' (it takes a Scene, is data, or could not be drawn)."""
    def drawn(i):
        r = report.get(i) or {}
        return i in pngs and not r.get("problems") and bool(r.get("bbox")) and r.get("ink", 1) >= MIN_INK
    return {i: ("drawn" if drawn(i) else "reference-only") for i in ids}


def sheets(root=ROOT, cfg=None):
    """Draws every block alone (kit/tools/draw_block.mjs), then writes kit/blocks/sheets/<id>.jpg: the drawing beside the reference frame."""
    root = Path(root)
    cfg = cfg or envcfg.load()
    env = envcfg.child_env(cfg)
    data = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
    scan_cfg = json.loads((root / "kit" / "blocks" / "scan-config.json").read_text(encoding="utf-8"))
    merged = {"blocks": {}}
    for up in scan_cfg.get("usage", {}):
        for k, v in json.loads((root / up).read_text(encoding="utf-8"))["blocks"].items():
            merged["blocks"].setdefault(k, v)
    for dp in scan_cfg.get("draw_args", []):                     # blocks of the other films: hand-written arguments, no usage file
        for k, v in json.loads((root / dp).read_text(encoding="utf-8"))["blocks"].items():
            merged["blocks"].setdefault(k, v)
    tmp = Path(cfg["env"]["TMP"]) / "block-sheets"
    tmp.mkdir(parents=True, exist_ok=True)
    (tmp / "usage-merged.json").write_text(json.dumps(merged), encoding="utf-8")
    r = subprocess.run([cfg["node"], str(root / "kit" / "tools" / "draw_block.mjs"), str(root / "kit" / "blocks.json"), str(tmp / "usage-merged.json"), str(tmp / "out")],
                       capture_output=True, text=True, encoding="utf-8", env=env, cwd=str(root))
    if r.returncode != 0:
        raise RuntimeError("draw_block failed: " + (r.stdout + r.stderr)[-800:])
    report = json.loads((tmp / "out" / "report.json").read_text(encoding="utf-8"))
    pngs = {p.stem for p in (tmp / "out").glob("*.png")}
    plan = sheet_plan(list(data["blocks"]), report, pngs)
    (root / "kit" / "blocks" / "sheets").mkdir(parents=True, exist_ok=True)
    for bid, kind in plan.items():
        b = data["blocks"][bid]
        ref = root / (b.get("reference") or {}).get("frame", "")
        out = root / b["sheet"]
        if not ref.exists():
            continue
        if kind == "drawn":
            fc = "[0:v]scale=-2:960:force_original_aspect_ratio=decrease,pad=w=iw+24:h=960:x=12:y=(oh-ih)/2:color=0xb9c6d6[a];[1:v]scale=540:960[b];[a][b]hstack=inputs=2"
            cmd = [cfg["ffmpeg"], "-hide_banner", "-loglevel", "error", "-y", "-i", str(tmp / "out" / f"{bid}.png"), "-i", str(ref), "-filter_complex", fc, "-frames:v", "1", "-q:v", "3", str(out)]
        else:
            cmd = [cfg["ffmpeg"], "-hide_banner", "-loglevel", "error", "-y", "-i", str(ref), "-frames:v", "1", "-q:v", "3", str(out)]
        subprocess.run(cmd, check=True, env=env)
    data_kinds = {bid: kind for bid, kind in plan.items()}
    (root / "kit" / "blocks" / "sheet-kinds.json").write_text(json.dumps(data_kinds, indent=1), encoding="utf-8")
    return plan


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "check":
        ps = check()
        print("\n".join(ps) if ps else "blocks: all green")
        print(f"{len(ps)} problems")
        sys.exit(1 if ps else 0)
    elif cmd == "scan":
        d = scan()
        print(f"scan: {len(d['blocks'])} blocks in {len(d['groups'])} groups, {len(d['helpers'])} helpers")
    elif cmd == "frames":
        made, failed = frames()
        print(f"frames: cut {made}, failed {failed}")
        sys.exit(1 if failed else 0)
    elif cmd == "sheets":
        plan = sheets()
        print(f"sheets: {sum(1 for v in plan.values() if v == 'drawn')} drawn beside the reference, {sum(1 for v in plan.values() if v == 'reference-only')} reference only")
    elif cmd == "cards":
        print(f"cards: wrote {cards()} files")
    else:
        sys.exit(__doc__)
