#!/usr/bin/env python3
"""The approved cast and assets that every film reuses: prompts/library/library.json plus one card per entry.

A person, animal, building or map that has an entry is drawn with that entry's look and code, never redesigned.
This module finds the entries a brief or script mentions, writes the block a prompt shows, and checks the library.

Usage: library.py check            (prints the problems, exit 1 if any)
       library.py match "<text>"   (prints the ids the text mentions)
Env: VP_LIBRARY_DIR (default <prompts>/library, where prompts is VP_PROMPTS_DIR or <project>/prompts).
"""
import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vp_common as vp

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import envcfg  # noqa: E402

FIELDS = ("id", "kind", "title", "names", "card", "approved_in", "refs", "source", "kit")


def library_dir(prompts=None):
    if os.environ.get("VP_LIBRARY_DIR"):
        return Path(os.environ["VP_LIBRARY_DIR"])
    prompts = prompts or Path(os.environ.get("VP_PROMPTS_DIR") or vp.PROJECT.parent / "prompts")
    return Path(prompts) / "library"


def load(lib_dir):
    f = Path(lib_dir) / "library.json"
    if not f.is_file():
        return []
    return json.loads(f.read_text(encoding="utf-8")).get("entries", [])


def source_root(lib_dir):
    """The folder the cards' source files are relative to (the finished films), or None when it is not on this machine."""
    f = Path(lib_dir) / "library.json"
    root = json.loads(f.read_text(encoding="utf-8")).get("source_root") if f.is_file() else None
    root = envcfg.expand(root)
    return Path(root) if root and Path(root).is_dir() else None


def _pattern(name):
    """English names match as whole words, any case; Devanagari names match as written (word edges are unreliable there)."""
    if name.isascii():
        return re.compile(r"(?<![A-Za-z0-9])" + re.escape(name) + r"(?![A-Za-z0-9])", re.IGNORECASE)
    return re.compile(re.escape(name))


def match(text, entries):
    """The entries the text mentions, in order of first mention, each once."""
    hits = []
    for e in entries:
        pos = [m.start() for n in e.get("names", []) for m in [_pattern(n).search(text or "")] if m]
        if pos:
            hits.append((min(pos), e))
    return [e for _, e in sorted(hits, key=lambda h: h[0])]


def prompt_block(entries, lib_dir):
    """Lines for a prompt: each matched entry with its card, frames and the film it was approved in."""
    root = Path(lib_dir).as_posix()
    out = []
    for e in entries:
        frames = ", ".join(f"{root}/{r}" for r in e.get("refs", [])) or "(no frame yet)"
        out.append(f"- {e['title']} ({e['kind']}, id {e['id']}), approved in {e['approved_in']}.\n"
                   f"    called: {', '.join(e.get('names', []))}\n"
                   f"    card: {root}/{e['card']}\n    frames: {frames}")
    return "\n".join(out)


def problems(lib_dir):
    lib_dir = Path(lib_dir)
    found, seen_ids, seen_names = [], set(), {}
    for e in load(lib_dir):
        eid = e.get("id", "?")
        missing = [k for k in FIELDS if k not in e]
        if missing:
            found.append(f"{eid}: missing {', '.join(missing)}")
            continue
        if eid in seen_ids:
            found.append(f"duplicate id {eid}")
        seen_ids.add(eid)
        if not (lib_dir / e["card"]).is_file():
            found.append(f"{eid}: card {e['card']} not found")
        for r in e["refs"]:
            if not (lib_dir / r).is_file():
                found.append(f"{eid}: frame {r} not found")
        for n in e["names"]:
            key = n.casefold()
            if key in seen_names and seen_names[key] != eid:
                found.append(f"{eid}: name {n!r} is also used by {seen_names[key]}")
            seen_names[key] = eid
    return found


def main(argv):
    lib_dir = library_dir()
    if argv[:1] == ["check"]:
        p = problems(lib_dir)
        print("\n".join(p) or f"ok: {len(load(lib_dir))} entries in {lib_dir}")
        return 1 if p else 0
    if argv[:1] == ["match"] and len(argv) > 1:
        print(" ".join(e["id"] for e in match(" ".join(argv[1:]), load(lib_dir))))
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
