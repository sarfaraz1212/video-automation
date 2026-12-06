"""The notes ledger: every note Razz has given as a rule for every film, with how it is enforced and how to prove it.

    python -I -X utf8 scripts\\ledger.py check [--strict]   # structure always; with --strict also that every named check, kit symbol and vision item exists
    python -I -X utf8 scripts\\ledger.py report              # entries per enforcement, and what is still planned

File: prompts\\notes-ledger.json = {"version": 1, "entries": [ {id, said, date, film, rule, scope, enforce[], where{}, proof, prompts_file} ]}
Ids: L (the seed notes), C (the review checklist rows the seed does not cover), P (process), N (new notes added by note.py).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER = Path("prompts") / "notes-ledger.json"
FIELDS = ("id", "said", "date", "film", "rule", "scope", "enforce", "where", "proof", "prompts_file")
KINDS = ("default", "check", "vision", "open")      # strongest first
NO_PROOF = {"", "-", "—", "–", "none", "n/a", "tbd"}


def load(root=ROOT):
    return json.loads((Path(root) / LEDGER).read_text(encoding="utf-8"))["entries"]


def _targets(entry, kind):
    w = entry.get("where", {}).get(kind)
    return [] if not w else [w] if isinstance(w, str) else list(w)


def _target_missing(root, kind, target):
    """Why a named target does not exist, or None."""
    root = Path(root)
    if kind == "vision":
        f = root / "agents" / "vision-items.json"
        if not f.exists():
            return "agents/vision-items.json does not exist"
        ids = {i.get("id") for i in json.loads(f.read_text(encoding="utf-8")).get("items", [])}
        return None if target in ids else f"vision item {target} is not in agents/vision-items.json"
    path, _, symbol = target.partition("#")
    f = root / path
    if not f.is_file():
        return f"{path} does not exist"
    if symbol and symbol not in f.read_text(encoding="utf-8", errors="replace"):
        return f"{symbol} is not in {path}"
    return None


def check(root=ROOT, strict=False):
    root = Path(root)
    entries = load(root)
    problems, seen = [], set()
    for e in entries:
        i = e.get("id", "?")
        for f in FIELDS:
            if f not in e or e[f] in ("", None, [], {}) and f not in ("where",):
                problems.append(f"{i}: missing field {f}")
        if i in seen:
            problems.append(f"{i}: duplicate id")
        seen.add(i)
        enforce = e.get("enforce") or []
        if not enforce or any(k not in KINDS for k in enforce):
            problems.append(f"{i}: enforce must be a list of {', '.join(KINDS)}; got {enforce}")
            continue
        if str(e.get("proof", "")).strip().lower() in NO_PROOF:
            problems.append(f"{i}: no proof (name a mutant, an old build or a frame; for an open note say why none exists yet)")
        for kind in ("default", "check", "vision"):
            if kind in enforce and not _targets(e, kind):
                problems.append(f"{i}: enforce has {kind} but where has no {kind} entry")
        pf = e.get("prompts_file")
        if pf:
            p = root / "prompts" / pf
            if not p.is_file():
                problems.append(f"{i}: prompts_file {pf} does not exist")
            elif not re.search(r"\*\*" + re.escape(i) + r"\*\*", p.read_text(encoding="utf-8")):
                problems.append(f"{i}: the rule is not in prompts/{pf} (write it there as a line starting **{i}**)")
        if strict:
            for kind in ("default", "check", "vision"):
                for t in _targets(e, kind):
                    why = _target_missing(root, kind, t)
                    if why:
                        problems.append(f"{i}: {kind} target missing: {why}")
    return problems


BEGIN, END = "<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->", "<!-- ledger:end -->"
SEEN_IN = re.compile(r"^(#{1,6}\s*)?\**\s*Seen in\b", re.IGNORECASE)


def _block(entries):
    lines = [BEGIN, "", "## Rules (ledger)", ""]
    for e in entries:
        lines.append(f"- **{e['id']}** {e['rule'].strip()}  ")
        lines.append(f"  _(enforced by: {', '.join(e['enforce'])}; said in {e['film']}, {e['date']})_")
    lines += ["", END]
    return "\n".join(lines)


def _with_block(text, block):
    pat = re.compile(re.escape("<!-- ledger:begin") + r".*?" + re.escape(END), re.DOTALL)
    if pat.search(text):
        return pat.sub(lambda m: block, text, count=1)
    lines = text.rstrip("\n").split("\n")
    at = next((i for i in range(len(lines) - 1, -1, -1) if SEEN_IN.match(lines[i])), None)
    if at is None:
        return "\n".join(lines) + "\n\n" + block + "\n"
    return "\n".join(lines[:at] + [block, ""] + lines[at:]) + "\n"


def sync_prompts(root=ROOT):
    """Write every entry's rule into its prompts file (one managed block per file). Returns the files that changed."""
    root = Path(root)
    by_file = {}
    for e in load(root):
        by_file.setdefault(e["prompts_file"], []).append(e)
    changed = []
    for pf, entries in sorted(by_file.items()):
        p = root / "prompts" / pf
        old = p.read_text(encoding="utf-8") if p.exists() else f"# {Path(pf).stem}\n"
        new = _with_block(old, _block(entries))
        if new != old:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(new, encoding="utf-8")
            changed.append(pf)
    return changed


def planned(root=ROOT):
    """(id, kind, target) for every check, kit symbol or vision item the ledger names that does not exist yet."""
    out = []
    for e in load(root):
        for kind in ("default", "check", "vision"):
            for t in _targets(e, kind):
                if kind in e.get("enforce", []) and _target_missing(root, kind, t):
                    out.append((e["id"], kind, t))
    return out


def report(entries):
    by = {k: 0 for k in KINDS}
    strongest = {}
    for e in entries:
        for k in e.get("enforce", []):
            by[k] += 1
        top = next((k for k in KINDS if k in e.get("enforce", [])), None)
        if top:
            strongest[top] = strongest.get(top, 0) + 1
    return {"entries": len(entries), "by_enforce": {k: v for k, v in by.items() if v}, "strongest": strongest}


def next_id(entries, prefix):
    n = 0
    for e in entries:
        m = re.fullmatch(re.escape(prefix) + r"(\d+)", e.get("id", ""))
        if m:
            n = max(n, int(m.group(1)))
    return f"{prefix}{n + 1:02d}"


def main(argv):
    cmd = argv[0] if argv else "check"
    if cmd == "check":
        probs = check(ROOT, strict="--strict" in argv)
        for p in probs:
            print("PROBLEM", p)
        print(f"ledger check: {len(probs)} problems" + (" (strict)" if "--strict" in argv else ""))
        return 1 if probs else 0
    if cmd == "sync-prompts":
        changed = sync_prompts(ROOT)
        print(f"sync-prompts: {len(changed)} files changed" + ("".join(f"\n  {c}" for c in changed)))
        return 0
    if cmd == "report":
        entries = load(ROOT)
        r = report(entries)
        print(f"{r['entries']} entries")
        for k in KINDS:
            if k in r["by_enforce"]:
                print(f"  {k}: {r['by_enforce'][k]} (strongest for {r['strongest'].get(k, 0)})")
        pl = planned(ROOT)
        print(f"planned (named but not built yet): {len(pl)}")
        for i, k, t in pl[:200]:
            print(f"  {i} {k} {t}")
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
