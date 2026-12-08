"""A writer session may edit its own film folder only. snapshot() the shared folders before it runs, changed() after.

    before = guard.snapshot([ROOT / "kit", ROOT / "prompts"])
    ...
    guard.changed(before)   # ['kit/build.mjs changed', 'prompts/x.md added']
"""
import hashlib
from pathlib import Path

SKIP = {"node_modules", "__pycache__", ".git"}


def _files(root):
    for p in root.iterdir():
        if p.name in SKIP:
            continue
        if p.is_dir():
            yield from _files(p)
        elif p.suffix != ".pyc":
            yield p


def snapshot(roots, skip=()):
    """{root: {relative path: digest}}. `skip`: folders inside a root that the writer may change (the film itself)."""
    skip = [Path(s).resolve() for s in skip]
    out = {}
    for root in roots:
        root = Path(root).resolve()
        out[root] = {} if not root.is_dir() else {
            p.relative_to(root).as_posix(): hashlib.sha1(p.read_bytes()).hexdigest()
            for p in _files(root) if not any(p.is_relative_to(s) for s in skip)}
    return out


def changed(before, skip=()):
    now = snapshot(before, skip)
    out = []
    for root, old in before.items():
        new = now[root]
        for name in sorted(set(old) | set(new)):
            if old.get(name) != new.get(name):
                out.append(f"{root.name}/{name} {'added' if name not in old else 'removed' if name not in new else 'changed'}")
    return out
