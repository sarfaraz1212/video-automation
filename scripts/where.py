"""Where is that? From a time in the film (what Razz writes in a note) to the scene, shot, blocks, words and code.

    python -I -X utf8 scripts\\where.py <film dir> 1:21-1:27 [--project <built project>]
"""
import json
import re
import sys
from pathlib import Path


def seconds(text):
    """'1:21' -> 81.0, '01:21.5' -> 81.5, '81' -> 81.0, '1:02:03' -> 3723.0"""
    total = 0.0
    for part in str(text).strip().split(":"):
        total = total * 60 + float(part)
    return total


def window(text):
    """'1:21-1:27' -> (81.0, 87.0); a single time is the second that starts there."""
    parts = [p for p in re.split(r"\s*(?:-|–|—|\bto\b)\s*", str(text).strip()) if p]
    a = seconds(parts[0])
    b = seconds(parts[1]) if len(parts) > 1 else a + 1.0
    if b <= a:
        raise ValueError(f"the window {text!r} ends before it starts")
    return a, b


def _read(path):
    return json.loads(Path(path).read_text(encoding="utf-8")) if Path(path).is_file() else None


def _code_lines(film_dir, scene, shot):
    """(file, [line numbers]) of the shot in the film's scene code."""
    film_dir = Path(film_dir)
    one = film_dir / "scenes" / f"{scene}.mjs"
    path = one if one.is_file() else film_dir / "scenes.mjs"
    if not path.is_file():
        return None, []
    lines = path.read_text(encoding="utf-8").splitlines()
    start, end = 0, len(lines)
    if path.name == "scenes.mjs":
        opens = [(i, m.group(1)) for i, line in enumerate(lines) for m in [re.search(r"open\('([^']+)'\)", line)] if m]
        for k, (i, name) in enumerate(opens):
            if name == scene:
                start, end = i, opens[k + 1][0] if k + 1 < len(opens) else len(lines)
    hits = [i + 1 for i in range(start, end) if re.search(r"shot\(S,\s*'%s'" % re.escape(shot), lines[i])]
    return path, hits


def look(film_dir, at, project=None):
    """{window, hits: [{scene, shot, t0, t1, kind, overlap, blocks, battles, words, texts, file, lines}]}, the biggest overlap first."""
    film_dir = Path(film_dir)
    a, b = window(at) if isinstance(at, str) else at
    project = Path(project) if project else film_dir / "project"
    build, timing = _read(project / "build-data.json"), _read(project / "timing.json")
    if build is None:
        raise FileNotFoundError(f"{project} has no build-data.json: build the film first")
    board = _read(film_dir / "storyboard.json") or {"scenes": [], "battles": []}
    planned = {(sc["id"], s["id"]): s for sc in board["scenes"] for s in sc["shots"]}
    modes = {x["id"]: x.get("mode") for x in board.get("battles", [])}
    hits = []
    for S in build["scenes"]:
        starts = sorted(sh["t0"] for sh in S["shots"])
        for sh in S["shots"]:
            end = min([sh["t1"]] + [t for t in starts if t > sh["t0"]])      # the next shot is drawn on top
            t0, t1 = round(S["off"] + sh["t0"], 2), round(S["off"] + end, 2)
            overlap = round(min(b, t1) - max(a, t0), 2)
            if overlap <= 0:
                continue
            plan = planned.get((S["id"], sh["name"]), {})
            ids = [x if isinstance(x, str) else x["id"] for x in plan.get("battles", [])]
            path, lines = _code_lines(film_dir, S["id"], sh["name"])
            hits.append({
                "scene": S["id"], "shot": sh["name"], "sid": sh.get("sid"), "t0": t0, "t1": t1, "kind": sh.get("kind") or plan.get("kind"), "overlap": overlap,
                "blocks": plan.get("blocks", []), "battles": [{"id": i, "mode": modes.get(i)} for i in ids],
                "map_fights": [m.get("id") for m in S.get("mapFights", []) if S["off"] + m.get("t0", 0) < t1 and S["off"] + m.get("t1", 0) > t0],
                "words": " ".join(w["w"] for w in (timing or {}).get("WORDS", []) if w["scene"] == S["id"] and w["e"] > max(a, t0) and w["t"] < min(b, t1)),
                "texts": [x["text"] for x in (timing or {}).get("TEXTS", []) if x["scene"] == S["id"] and x["e"] > max(a, t0) and x["t"] < min(b, t1)],
                "file": str(path) if path else None, "lines": lines,
            })
    hits.sort(key=lambda h: (-h["overlap"], h["kind"] != "fight", h["t0"]))
    return {"window": [a, b], "hits": hits}


def _code(h):
    if not h["file"]:
        return ""
    return f"{h['file']} line {', '.join(map(str, h['lines']))}" if h["lines"] else f"{h['file']} (the shot's line was not found)"


def clock(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    project = argv[argv.index("--project") + 1] if "--project" in argv else None
    found = look(argv[0], argv[1], project=project)
    a, b = found["window"]
    print(f"{clock(a)} to {clock(b)}:")
    for h in found["hits"]:
        fights = ", ".join(f"{x['id']} ({x['mode']})" for x in h["battles"])
        print(f"- {h['scene']} shot {h['shot']} [{h['kind']}] {clock(h['t0'])}-{clock(h['t1'])} ({h['overlap']:.1f} s of the window)")
        for label, value in (("blocks", ", ".join(h["blocks"])), ("battles", fights), ("map fight", ", ".join(h["map_fights"])), ("words", h["words"]),
                             ("texts", " | ".join(h["texts"])), ("code", _code(h))):
            if value:
                print(f"    {label}: {value}")
    return 0 if found["hits"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
