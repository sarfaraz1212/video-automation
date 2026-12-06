"""Build prompts\\scenes\\<group>.md from the films' own sources: the 49 worked examples of one-go\\EXAMPLES.md.

    python -I -X utf8 scripts\\build_examples.py [--frames]      # --frames also cuts the strips and single frames from the films (ffmpeg)

Data: prompts\\scenes\\examples-*.json (one file per film batch). Per example: title, scene, shots, film time, why (3 lines), ledger rules; for
a Zorawar example the shot list, the camera, the transition in, the code excerpt and the line served come from the source, the build data and the narration;
for an Akali or Nalwa example the shot list and the code range are given in the data (their generators keep the timeline in variables).
Every excerpt is written under `<!-- src: file:first-last -->`; prompts_check.py compares it with the source lines.
"""
import glob
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

ROOT = Path(__file__).resolve().parent.parent
MAX_LINES, MAX_WIDTH = 25, 200
FRAMES = "prompts/refs/frames"
FONT = "C\\:/Windows/Fonts/arialbd.ttf"
GROUP_TITLES = {
    "hook": "Hooks and name reveals", "journey": "Journeys and marches", "court": "Courts, drills and objects",
    "places": "Places and props", "maps": "Maps", "battles": "Battles", "sieges": "Sieges and forts",
    "animals": "Animals and riders", "death-and-honour": "Death and honour", "legacy-and-endings": "Legacy and endings",
}


# ---------------- pure helpers (tested) ----------------
def shot_ranges(src):
    """{scene: {shot: {first, last, comment, cam}}} from a scenes file: a shot runs from its `// X —` comment to the line before the next shot's comment (or the scene's closing brace)."""
    lines = src.splitlines()
    out, scene, order, lines_of_shots, scene_open = {}, None, [], [], 0
    for i, line in enumerate(lines, 1):
        m = re.search(r"open\('(\w+)'\)", line)
        if m:
            scene, scene_open, lines_of_shots = m.group(1), i, []
            out[scene] = {}
            continue
        m = re.match(r"\s*const (\w+) = \w+\(S, '(\w+)'", line)
        if m and scene:
            name = m.group(2)
            # the shot's own comment `// X — ...` is the nearest one above, back to the previous shot or the scene's open(); code may sit between it and the call
            floor = max((lines_of_shots[-1] if lines_of_shots else 0), scene_open)
            first, comment = i, ""
            for j in range(i - 1, floor, -1):
                text = lines[j - 1].lstrip()
                if text.startswith("//") and re.match(rf"{re.escape(name)}\s*[—-]", text[2:].strip()):
                    first = j
                    comment = re.sub(rf"^{re.escape(name)}\s*[—-]\s*", "", text[2:].strip())
                    break
            lines_of_shots.append(i)
            cam = re.search(r"cam:\s*(\[[^\]]*\])", line)
            out[scene][name] = {"first": first, "last": None, "comment": comment, "cam": cam.group(1) if cam else "", "_line": i}
            order.append((scene, name))
    scene_end = {}
    cur = None
    for i, line in enumerate(lines, 1):
        m = re.search(r"open\('(\w+)'\)", line)
        if m:
            cur = m.group(1)
        elif cur and re.match(r"^  \}\s*$", line):
            scene_end[cur] = i
            cur = None
    for sc, shots in out.items():
        names = sorted(shots, key=lambda n: shots[n]["first"])
        for k, n in enumerate(names):
            end = (shots[names[k + 1]]["first"] - 1) if k + 1 < len(names) else scene_end.get(sc, len(lines) + 1) - 1
            while end > shots[n]["first"] and not lines[end - 1].strip():
                end -= 1
            shots[n]["last"] = end
            shots[n].pop("_line", None)
    return out


def clip_range(first, last, n=MAX_LINES):
    return first, min(last, first + n - 1)


def cut_line(line, width=MAX_WIDTH):
    line = line.rstrip()
    return line if len(line) <= width else line[:width].rstrip() + " …"


def line_matches(excerpt_line, source_line):
    e, s = excerpt_line.rstrip(), source_line.rstrip()
    if e.endswith(" …"):
        return s.startswith(e[:-2].rstrip())
    return e == s


def blocks_in(code, names):
    return sorted({t for t in re.findall(r"[A-Za-z_]\w*", code) if t in names})


def _mmss(t):
    return f"{int(t) // 60:02d}{int(t) % 60:02d}"


def frame_name(film, n, slug, t):
    return f"{FRAMES}/{film}-ex{n:02d}-{slug}-{_mmss(t)}.jpg"


def strip_name(film, n, slug):
    return f"{FRAMES}/{film}-ex{n:02d}-{slug}-strip.jpg"


def strip_times(t0, t1, n=6):
    return [round(t0 + (i + 0.5) * (t1 - t0) / n, 2) for i in range(n)]


def single_times(ex):
    if ex.get("frames"):
        return list(ex["frames"])
    t0, t1 = ex["t"]
    return [round(t0 + (t1 - t0) / 3, 1), round(t0 + 2 * (t1 - t0) / 3, 1)]


def _rel(path):
    return "../" + path[len("prompts/"):] if path.startswith("prompts/") else path


def _fmt(t):
    return f"{t:.1f}"


def example_md(ex, rule_texts):
    code = ex["code"]
    src = f"{code['file']}:{code['first']}-{code['last']}"
    L = [f"## {ex['n']}. {ex['title']}", "",
         f"**Shows:** {ex['shows']}", "",
         f"**Source:** {ex['film']}, scene `{ex['scene']}`, film time {_fmt(ex['t'][0])}-{_fmt(ex['t'][1])} s." + (f" Also: {'; '.join(ex['also'])}." if ex.get("also") else ""), ""]
    if ex.get("served"):
        L += [f"**Served the line:** {ex['served']}", ""]
    L += ["**Shot list**", "", "| shot | film time (s) | what it shows | camera | transition in |", "|---|---|---|---|---|"]
    for s in ex["shots"]:
        L.append(f"| {s['name']} | {_fmt(s['t0'])}-{_fmt(s['t1'])} | {s['text']} | {s.get('cam') or '-'} | {s.get('transition') or '-'} |")
    L += ["", "**Blocks:** " + (", ".join(f"`{b}`" for b in ex["blocks"]) if ex.get("blocks") else "-"), "",
          f"**Code** (`{src}`):", "", f"<!-- src: {src} -->", "```js", *ex["code"]["lines"], "```", "",
          "**Frames:**", "", f"![strip]({_rel(ex['strip'])})", ""]
    for s in ex["singles"]:
        L.append(f"![frame {s.rsplit('-', 1)[1][:4]}]({_rel(s)})")
    L += ["", "**Why it works**", ""] + [f"- {w}" for w in ex["why"]]
    L += ["", "**Rules it satisfies:** " + "; ".join(f"**{r}** {rule_texts.get(r, '')}".strip() for r in ex["rules"]), ""]
    return "\n".join(L)


def link_md(ex, home_file):
    return f"- [{ex['n']}. {ex['title']}]({home_file}#{ex['n']}-{re.sub(r'[^a-z0-9]+', '-', ex['title'].lower()).strip('-')}): {ex['shows']}"


# ---------------- building ----------------
def _short(rule):
    s = re.split(r"(?<=[.;:])\s", rule.strip(), maxsplit=1)[0]
    return s if len(s) <= 120 else s[:117].rstrip() + "..."


def _fill_zorawar(batch, root, build_data, lines_json, ranges, blocks):
    src_path = root / batch["source"]
    src_lines = src_path.read_text(encoding="utf-8").splitlines()
    scenes = {s["id"]: s for s in build_data["scenes"]}
    narr = {l["scene"]: l["text"] for l in lines_json["lines"]}
    for ex in batch["examples"]:
        sc, rng = ex["scene"], ranges[ex["scene"]]
        bd = scenes[sc]
        ex["film"] = batch["film"]
        shots = []
        for name in ex["shots"]:
            sh = next(s for s in bd["shots"] if s["name"] == name)
            tr = next((t for t in bd.get("transitions", []) if t.get("to") == sh["sid"]), None)
            if tr is None:
                tr = next((t for t in bd.get("transitions", []) if abs(t["t"] - sh["t0"]) < 0.06), None)
            tname = (("strong " if tr.get("strong") else "") + tr["kind"]) if tr else ""
            shots.append({"name": name, "t0": round(bd["off"] + sh["t0"], 2), "t1": round(bd["off"] + sh["t1"], 2), "text": rng[name]["comment"] or "-", "cam": rng[name]["cam"], "transition": tname})
        ex["shots"] = shots
        ex["served"] = f"\"{narr[sc][:160]}{'…' if len(narr[sc]) > 160 else ''}\"" if sc in narr else ""
        pick = ex.get("excerpt_shot") or shots[0]["name"]
        a, b = ex["excerpt"] if ex.get("excerpt") else clip_range(rng[pick]["first"], rng[pick]["last"])
        text = "\n".join(src_lines[a - 1:b])
        ex["code"] = {"file": batch["source"], "first": a, "last": b, "lines": [cut_line(l) for l in src_lines[a - 1:b]]}
        ex["blocks"] = blocks_in(text, blocks)


def _fill_manual(batch, root, blocks):
    """Akali / Nalwa examples: shot list and code range are in the data; the code text is read from the reference copy of the generator."""
    for ex in batch["examples"]:
        ex["film"] = batch["film"]
        f = root / ex["code"]["file"]
        src = f.read_text(encoding="utf-8").splitlines()
        a, b = clip_range(*ex["code"]["range"])
        ex["code"] = {"file": ex["code"]["file"], "first": a, "last": b, "lines": [cut_line(l) for l in src[a - 1:b]]}
        ex["shots"] = [{"name": s[0], "t0": s[1], "t1": s[2], "text": s[3], "cam": s[4] if len(s) > 4 else "", "transition": s[5] if len(s) > 5 else ""} for s in ex["shots"]]
        ex["blocks"] = blocks_in("\n".join(src[a - 1:b]), blocks)


def cut_frames(ex, video, root, cfg, force=False):
    ff, env = cfg["ffmpeg"], envcfg.child_env(cfg)
    outs = []
    for t in single_times(ex):
        out = root / frame_name(ex["film"], ex["n"], ex["slug"], t)
        if force or not out.exists():
            out.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", "-vf", "scale=540:960", "-q:v", "3", str(out)], check=True, env=env)
        outs.append(frame_name(ex["film"], ex["n"], ex["slug"], t))
    strip = root / strip_name(ex["film"], ex["n"], ex["slug"])
    if force or not strip.exists():
        times = strip_times(*ex["t"])
        cmd = [ff, "-hide_banner", "-loglevel", "error", "-y"]
        for t in times:
            cmd += ["-ss", str(t), "-i", video]
        parts = [f"[{i}:v]scale=270:480,drawtext=fontfile='{FONT}':text='{t:.1f} s':x=6:y=6:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6[v{i}]" for i, t in enumerate(times)]
        fc = ";".join(parts) + ";" + "".join(f"[v{i}]" for i in range(len(times))) + f"hstack=inputs={len(times)}"
        cmd += ["-filter_complex", fc, "-frames:v", "1", "-q:v", "3", str(strip)]
        subprocess.run(cmd, check=True, env=env)
    ex["strip"] = strip_name(ex["film"], ex["n"], ex["slug"])
    ex["singles"] = outs


def build(root=ROOT, frames=False, cfg=None):
    root = Path(root)
    cfg = cfg or envcfg.load()
    blocks = set(json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]) | {"shot", "cam", "whip", "gust", "kw", "title", "sfx", "burst", "hit", "puff", "shake", "fog", "snow"}
    rules = {e["id"]: _short(e["rule"]) for e in json.loads((root / "prompts" / "notes-ledger.json").read_text(encoding="utf-8"))["entries"]}
    batches = []
    for f in sorted(glob.glob(str(root / "prompts" / "scenes" / "examples-*.json"))):
        batches.append(json.loads(Path(f).read_text(encoding="utf-8")))
    allex = []
    for b in batches:
        if "source" in b and "build_data" in b:
            tmp = root / "pipeline" / "tmp" / "examples-build"
            subprocess.run([cfg["node"], str(root / "kit" / "build.mjs"), str(root / "kit" / "fixtures" / "zorawar"), "--out", str(tmp)], check=True, capture_output=True, env=envcfg.child_env(cfg), cwd=str(root))
            bd = json.loads((tmp / "build-data.json").read_text(encoding="utf-8"))
            lines = json.loads((root / b["narration"]).read_text(encoding="utf-8"))
            ranges = shot_ranges((root / b["source"]).read_text(encoding="utf-8"))
            _fill_zorawar(b, root, bd, lines, ranges, blocks)
        else:
            _fill_manual(b, root, blocks)
        for ex in b["examples"]:
            if frames:
                cut_frames(ex, b["video"], root, cfg)
            else:
                ex["strip"] = strip_name(ex["film"], ex["n"], ex["slug"])
                ex["singles"] = [frame_name(ex["film"], ex["n"], ex["slug"], t) for t in single_times(ex)]
            allex.append(ex)
    allex.sort(key=lambda e: e["n"])
    groups = {}
    for ex in allex:
        for i, g in enumerate(ex["groups"]):
            groups.setdefault(g, []).append((ex, i == 0))
    out = []
    for g, items in sorted(groups.items()):
        L = [f"# Scene examples: {GROUP_TITLES.get(g, g)}", "",
             "Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.", ""]
        for ex, home in items:
            L.append(example_md(ex, rules) if home else link_md(ex, next(f"{h}.md" for h in ex["groups"][:1])))
            L.append("")
        L += ["Seen in: " + ", ".join(sorted({ex["film"] for ex, _ in items})) + ".", ""]
        p = root / "prompts" / "scenes" / f"{g}.md"
        p.write_text("\n".join(L), encoding="utf-8")
        out.append(str(p))
    return out


if __name__ == "__main__":
    files = build(ROOT, frames="--frames" in sys.argv)
    print(f"{len(files)} files written")
    for f in files:
        print(" ", f)
