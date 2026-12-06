"""Add "How the films drew it" (blocks, one code excerpt) and "Frames" (good and bad) to every prompts topic file, from prompts\\topics.json.

    python -I -X utf8 scripts\\build_topics.py [--frames]      # --frames also cuts the frames from the films (ffmpeg)

The block sits between <!-- topic:begin --> and <!-- topic:end --> (before the ledger block and the "Seen in" line); running it again replaces it.
prompts\\topics.json: {"films": {film: video path}, "topics": [{file, blocks[], code{file, symbol | lines[a,b], film, note}, good[{film,t,caption}], bad[{film,t,caption,ledger}], frames_none}]}
"""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import build_examples as BE

ROOT = Path(__file__).resolve().parent.parent
BEGIN, END = "<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->", "<!-- topic:end -->"
LEDGER_BEGIN = "<!-- ledger:begin"
SEEN_IN = re.compile(r"^(#{1,6}\s*)?\**\s*Seen in\b", re.IGNORECASE)


def symbol_range(text, name, max_lines=25):
    lines = text.splitlines()
    py = next((i for i, l in enumerate(lines, 1) if re.match(rf"^\s*(async\s+)?def\s+{re.escape(name)}\b", l)), None)
    if py is not None:                                   # Python: the def and everything indented under it
        indent = len(lines[py - 1]) - len(lines[py - 1].lstrip())
        last = py
        for i in range(py + 1, len(lines) + 1):
            l = lines[i - 1]
            if l.strip() and len(l) - len(l.lstrip()) <= indent:
                break
            if l.strip():
                last = i
        return py, min(last, py + max_lines - 1)
    pat = re.compile(rf"^\s*(export\s+)?(default\s+)?(async\s+)?(function\s*\*?\s+{re.escape(name)}\b|(const|let|var)\s+{re.escape(name)}\s*=|class\s+{re.escape(name)}\b)")
    first = next((i for i, l in enumerate(lines, 1) if pat.match(l)), None)
    if first is None:
        raise KeyError(name)
    depth, seen = 0, False
    last = first
    for i in range(first, len(lines) + 1):
        l = lines[i - 1]
        depth += l.count("{") - l.count("}")
        seen = seen or "{" in l
        last = i
        if depth <= 0 and (seen or l.rstrip().endswith(";")):
            break
    return first, min(last, first + max_lines - 1)


def frame_name(film, topic, kind, t):
    return f"{BE.FRAMES}/{film}-{topic}-{kind}-{BE._mmss(t)}.jpg"


def unique_frame_names(frames, topic, kind):
    """The file name of each frame; two frames of one film in the same second get the tenths of a second added."""
    plain = [frame_name(f["film"], topic, kind, f["t"]) for f in frames]
    return [n if plain.count(n) == 1 else n[:-4] + f"-t{round(f['t'] * 10)}.jpg" for n, f in zip(plain, frames)]


def topic_md(t):
    code = t["code"]
    src = f"{code['file']}:{code['first']}-{code['last']}"
    L = ["## How the films drew it", "",
         "**Blocks:** " + ", ".join(f"`{b}`" for b in t["blocks"]), "",
         f"**Code** (`{src}`" + (f", {code['film']}" if code.get("film") else "") + ")" + (f": {code['note']}" if code.get("note") else "") + "", "",
         f"<!-- src: {src} -->", "```js", *code["lines"], "```", "", "## Frames", ""]
    if t.get("frames_none"):
        L += [f"<!-- frames: none ({t['frames_none']}) -->", f"No frames: {t['frames_none']}.", ""]
    else:
        L.append("**Good**")
        L.append("")
        for g in t.get("good", []):
            L += [f"![{g['caption']}]({BE._rel(g['path'])})", f"{g['caption']} ({g['film']} at {g['t']:.1f} s)", ""]
        if t.get("bad"):
            L.append("**Bad** (the frames the notes came from)")
            L.append("")
            for b in t["bad"]:
                L += [f"![{b['caption']}]({BE._rel(b['path'])})", f"{b['caption']} ({b['film']} at {b['t']:.1f} s; rule {b['ledger']})", ""]
    return "\n".join([BEGIN] + L + [END])


def with_topic_block(text, block):
    pat = re.compile(re.escape("<!-- topic:begin") + r".*?" + re.escape(END), re.DOTALL)
    if pat.search(text):
        return pat.sub(lambda m: block, text, count=1)
    lines = text.rstrip("\n").split("\n")
    at = next((i for i, l in enumerate(lines) if l.startswith(LEDGER_BEGIN)), None)
    if at is None:
        at = next((i for i in range(len(lines) - 1, -1, -1) if SEEN_IN.match(lines[i])), None)
    if at is None:
        return "\n".join(lines) + "\n\n" + block + "\n"
    return "\n".join(lines[:at] + [block, ""] + lines[at:]) + "\n"


def cut_frame(video, t, out, cfg, force=False):
    if out.exists() and not force:
        return
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([cfg["ffmpeg"], "-hide_banner", "-loglevel", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", "-vf", "scale=540:960", "-q:v", "3", str(out)], check=True, env=envcfg.child_env(cfg))


def build(root=ROOT, frames=False, cfg=None):
    root = Path(root)
    cfg = cfg or envcfg.load()
    data = json.loads((root / "prompts" / "topics.json").read_text(encoding="utf-8"))
    changed = []
    for t in data["topics"]:
        topic = Path(t["file"]).stem
        code = dict(t["code"])
        src = (root / code["file"]).read_text(encoding="utf-8").splitlines()
        a, b = (symbol_range("\n".join(src), code["symbol"]) if "symbol" in code else BE.clip_range(*code["lines"]))
        t["code"] = {"file": code["file"], "first": a, "last": b, "lines": [BE.cut_line(l) for l in src[a - 1:b]], "film": code.get("film"), "note": code.get("note", "")}
        for kind in ("good", "bad"):
            for f, name in zip(t.get(kind, []), unique_frame_names(t.get(kind, []), topic, kind)):
                f["path"] = name
                if frames:
                    cut_frame(data["films"][f["film"]], f["t"], root / f["path"], cfg)
        p = root / "prompts" / t["file"]
        old = p.read_text(encoding="utf-8")
        new = with_topic_block(old, topic_md(t))
        if new != old:
            p.write_text(new, encoding="utf-8")
            changed.append(t["file"])
    return changed


if __name__ == "__main__":
    ch = build(ROOT, frames="--frames" in sys.argv)
    print(f"build_topics: {len(ch)} files changed")
    for c in ch:
        print(" ", c)
