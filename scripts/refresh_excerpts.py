"""Brings the code excerpts in prompts\\*.md back in line with the kit when its lines moved or changed.

    python -I -X utf8 scripts\\refresh_excerpts.py [--root <dir>]

An excerpt is `<!-- src: kit/file.mjs:a-b -->` followed by a fenced block (see prompts_check.py). When the block no longer matches the source, this finds
where it went (its first and last lines, nearest to the old range), rewrites the marker, the "**Code** (`file:a-b`" mention and the block from the source
(long lines cut the way build_examples.py cuts them). An excerpt it cannot find is reported and left alone. Prints one line per change.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_examples as BE
import prompts_check as PC

ROOT = Path(__file__).resolve().parent.parent


def _find(excerpt, src, old_start):
    """0-based index in src where the excerpt now starts, nearest to old_start, or None."""
    n = len(excerpt)
    first = [i for i in range(len(src) - n + 1) if BE.line_matches(excerpt[0], src[i])]
    both = [i for i in first if BE.line_matches(excerpt[-1], src[i + n - 1])]
    pool = both or first
    return min(pool, key=lambda i: abs(i - old_start)) if pool else None


def refresh(root=ROOT):
    root = Path(root)
    changed = []
    for md in sorted((root / "prompts").rglob("*.md")):
        text = md.read_text(encoding="utf-8")
        out, edited = [], False
        for m in PC.SRC.finditer(text):
            path, a, b = m.group(1), int(m.group(2)), int(m.group(3))
            src_file = root / path
            excerpt = PC._excerpt_after(text, m.end())
            if excerpt is None or not src_file.is_file():
                continue
            src = src_file.read_text(encoding="utf-8").splitlines()
            same = a >= 1 and b <= len(src) and len(excerpt) == b - a + 1 and all(BE.line_matches(e, s) for e, s in zip(excerpt, src[a - 1:b]))
            if same:
                continue
            rel = md.relative_to(root).as_posix()
            start = _find(excerpt, src, a - 1)
            if start is None:
                changed.append(f"{rel}: cannot find the excerpt of {path} {a}-{b} in the source any more")
                continue
            na, nb = start + 1, start + len(excerpt)
            fence_open = text.find(PC.FENCE, m.end())
            body_start = text.find("\n", fence_open) + 1
            body_end = text.find(PC.FENCE, body_start)
            new_body = "\n".join(BE.cut_line(s) for s in src[na - 1:nb]) + "\n"
            marker = f"<!-- src: {path}:{na}-{nb} -->"
            out.append((m.start(), m.end(), marker, body_start, body_end, new_body, f"`{path}:{a}-{b}`", f"`{path}:{na}-{nb}`"))
            changed.append(f"{rel}: {path} {a}-{b} -> {na}-{nb}" if (na, nb) != (a, b) else f"{rel}: {path} {a}-{b} refreshed (the text changed)")
            edited = True
        if not edited:
            continue
        # apply from the end so earlier offsets stay valid
        for ms, me, marker, bs, be, body, old_ref, new_ref in sorted(out, reverse=True):
            text = text[:bs] + body + text[be:]
            text = text[:ms] + marker + text[me:]
            if old_ref != new_ref:
                head = text.rfind("**Code**", 0, ms)
                if head >= 0 and text.find(old_ref, head, ms) >= 0:
                    text = text[:head] + text[head:ms].replace(old_ref, new_ref, 1) + text[ms:]
        md.write_text(text, encoding="utf-8")
    return changed


if __name__ == "__main__":
    args = sys.argv[1:]
    root = Path(args[args.index("--root") + 1]) if "--root" in args else ROOT
    lines = refresh(root)
    print("\n".join(lines) if lines else "every code excerpt is current")
