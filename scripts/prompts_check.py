"""Check the prompts folder against the files it points at.

    python -I -X utf8 scripts\\prompts_check.py [root]

Fails (exit 1, one line per problem) when
  - a frame (an image link in a prompts file) does not exist;
  - a code excerpt (`<!-- src: file:a-b -->` and the fenced block after it) names a file or lines that do not exist, or no longer matches them;
  - a block named on a `**Blocks:**` line is not in kit\\blocks.json (a block or a helper there);
  - a rule has no ledger id: a ledger entry without an id, a ledger rule missing from its prompts file, or a rule id in a prompts file that the ledger does not have;
  - a scene kind (a file in prompts\\scenes) has no row in prompts\\INDEX.md, or its row names a file or block group that does not exist.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_examples as BE

ROOT = Path(__file__).resolve().parent.parent
IMG = re.compile(r"!\[[^\]]*\]\(([^)\s]+)\)")
SRC = re.compile(r"<!--\s*src:\s*(\S+?):(\d+)-(\d+)\s*-->")
BLOCKS_LINE = re.compile(r"^\*\*Blocks:\*\*[ \t]*(.+)$", re.M)
RULE_ID = re.compile(r"\*\*([A-Z]\d{1,3})\*\*")
RULE_CITED = re.compile(r"\brule\s+([A-Z]\d{1,3})\b")
ID_SHAPE = re.compile(r"^[LCTPN]\d{1,3}$")
BUILD_CONTEXT = {"sfx"}      # the one name kit/build.mjs hands to every scene that is not a block
FENCE = "```"


def _read(p):
    return Path(p).read_text(encoding="utf-8")


def _excerpt_after(text, pos):
    """The lines of the first fenced block that starts after `pos`, or None."""
    a = text.find(FENCE, pos)
    if a < 0:
        return None
    start = text.find("\n", a) + 1
    end = text.find(FENCE, start)
    if end < 0:
        return None
    body = text[start:end]
    return (body[:-1] if body.endswith("\n") else body).split("\n")


def check_frames(root, md_files):
    out = []
    for md in md_files:
        text = _read(md)
        rel = md.relative_to(root).as_posix()
        for link in IMG.findall(text):
            if re.match(r"^[a-z]+://", link) or link.startswith("data:"):
                continue
            if not (md.parent / link.split("#")[0]).resolve().exists():
                out.append(f"{rel}: frame {link} does not exist")
    return out


def check_code(root, md_files):
    out = []
    for md in md_files:
        text = _read(md)
        rel = md.relative_to(root).as_posix()
        for m in SRC.finditer(text):
            path, a, b = m.group(1), int(m.group(2)), int(m.group(3))
            where = f"{rel}: code {path}:{a}-{b}"
            src_file = root / path
            if not src_file.is_file():
                out.append(f"{where}: {path} does not exist")
                continue
            src = _read(src_file).splitlines()
            if a < 1 or b < a or b > len(src):
                out.append(f"{where}: the range is past the end of {path} ({len(src)} lines)")
                continue
            excerpt = _excerpt_after(text, m.end())
            if excerpt is None:
                out.append(f"{where}: no fenced code block follows the marker")
                continue
            want = src[a - 1:b]
            if len(excerpt) != len(want):
                out.append(f"{where}: the excerpt has {len(excerpt)} lines, the source range {len(want)}: differs")
                continue
            for i, (e, s) in enumerate(zip(excerpt, want)):
                if not BE.line_matches(e, s):
                    out.append(f"{where}: differs from the source at line {a + i}")
                    break
    return out


def check_blocks(root, md_files):
    out = []
    bj = root / "kit" / "blocks.json"
    if not bj.is_file():
        return [f"kit/blocks.json does not exist"]
    data = json.loads(_read(bj))
    known = set(data.get("blocks", {})) | set(data.get("helpers", [])) | BUILD_CONTEXT
    for md in md_files:
        rel = md.relative_to(root).as_posix()
        for m in BLOCKS_LINE.finditer(_read(md)):
            for name in re.findall(r"`([^`]+)`", m.group(1)):
                if name not in known:
                    out.append(f"{rel}: block {name} is not in kit/blocks.json")
    return out


def check_rules(root, md_files):
    out = []
    lp = root / "prompts" / "notes-ledger.json"
    if not lp.is_file():
        return ["prompts/notes-ledger.json does not exist"]
    entries = json.loads(_read(lp)).get("entries", [])
    ids = set()
    for e in entries:
        i = e.get("id")
        if not i or not ID_SHAPE.match(str(i)):
            out.append(f"ledger: a rule has no id (or a bad one): {str(e.get('rule', ''))[:60]!r}")
            continue
        ids.add(i)
    texts = {md.relative_to(root).as_posix(): _read(md) for md in md_files}
    for e in entries:
        i, pf = e.get("id"), e.get("prompts_file")
        if i not in ids:
            continue
        key = f"prompts/{pf}" if pf else None
        if not key or key not in texts:
            out.append(f"ledger {i}: its prompts file {pf} does not exist")
        elif f"**{i}**" not in texts[key]:
            out.append(f"ledger {i}: missing from {pf}")
    for rel, text in texts.items():
        for i in set(RULE_ID.findall(text)) | set(RULE_CITED.findall(text)):
            if i not in ids:
                out.append(f"{rel}: rule {i} is not in the ledger")
    return out


def check_scene_kinds(root):
    out = []
    scenes = sorted(p.stem for p in (root / "prompts" / "scenes").glob("*.md"))
    idx = root / "prompts" / "INDEX.md"
    if not idx.is_file():
        return ["prompts/INDEX.md does not exist"]
    groups = set()
    bj = root / "kit" / "blocks.json"
    if bj.is_file():
        groups = set(json.loads(_read(bj)).get("groups", {}))
    rows = {}
    for line in _read(idx).splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if cells and cells[0] and not set(cells[0]) <= set("-: "):
            rows[cells[0]] = cells
    for kind in scenes:
        if kind not in rows:
            out.append(f"INDEX.md: scene kind {kind} has no row")
            continue
        for cell in rows[kind][1:]:
            for tok in re.findall(r"`([^`]+)`", cell):
                if tok.endswith(".md"):
                    if not (root / "prompts" / tok.replace("\\", "/")).is_file():
                        out.append(f"INDEX.md: row {kind} names {tok}, which does not exist")
                elif tok not in groups:
                    out.append(f"INDEX.md: row {kind} names block group {tok}, which is not in kit/blocks.json")
    return out


def check(root=ROOT):
    root = Path(root)
    md_files = sorted(p for p in (root / "prompts").rglob("*.md"))
    return (check_frames(root, md_files) + check_code(root, md_files) + check_blocks(root, md_files)
            + check_rules(root, md_files) + check_scene_kinds(root))


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    root = Path(argv[0]) if argv else ROOT
    problems = check(root)
    for p in problems:
        print(p)
    print(f"prompts_check: {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
