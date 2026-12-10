"""Search the kit's blocks, motions, arm poses and library entries, so a writer asks for what it needs instead of reading all of kit/blocks.json.

    python -I -X utf8 scripts\\block_search.py "<words>" [--n 8] [--group <gid>] [--json]

Scoring is BM25 over normalised words (camelCase split, stop words dropped, simple stemming), with the query widened by the
synonym groups in kit/blocks/synonyms.json. A query that is exactly a block's id puts that block first.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import storyboard_check

ROOT = Path(__file__).resolve().parent.parent
K1, B = 1.2, 0.75
STOP = set("the a an of in on at to and with for from by its is it as or see source".split())

# One line for each helper of kit/engine.mjs PRELUDE, written from its source.
MOTION = {
    "show": "show an element at a time: opacity to 1",
    "hide": "hide an element at a time: opacity to 0",
    "kwIn": "fade a text keyword's lines in from a blur",
    "kwOut": "fade a text keyword's lines out",
    "face": "set a figure's eyes and mouth: open closed glare wide, neutral smile open clenched",
    "brow": "tilt a figure's two eyebrows, frown or raise",
    "blink": "blink a figure's eyes closed and open again",
    "rot": "rotate an element between two angles over a duration",
    "swing": "swing a toon figure's right arm about the shoulder, a sword stroke",
    "swingL": "swing a toon figure's left arm about the shoulder",
    "elbow": "bend a toon figure's right forearm at the elbow",
    "nod": "nod a figure's head forward and back",
    "jog": "walk or march a soldier group: legs swing, body bobs and leans, stands upright at the end",
    "jogT": "walk a toon figure: legs, arms and upper body swing, body bobs, stands upright at the end",
    "turn": "rock one limb of a walking toon figure (part of jogT)",
    "leg": "swing one leg of a walking soldier (part of jog)",
    "arms": "rotate a soldier group's weapon arms together",
    "cheer": "soldiers raise blades and hands, spears and muskets thrust up, a victory cheer",
    "gallop": "gallop a horse or yak: front and back legs swing",
    "bob": "bob an element up and down, riding or floating",
    "wave": "wave a flag or cloth with a skew",
    "flutter": "flutter a pennant's cloth fast",
    "flick": "flicker a flame: lamp, torch or fire",
    "cloak": "sway a figure's cloak in the wind",
    "fire": "fire a musket or cannon: muzzle flash and recoil",
    "move": "move or tween any element from one state to another over a duration",
}
POSES = ("rest", "swordDown", "swordUp", "swordHigh", "swordGuard", "swordPlant", "offer", "bless", "point", "ledger", "handInCoat")

_INDEX = {}   # root -> (entries, synonym groups); built once per process


def _stem(w):
    for suf in ("ing", "ed", "es", "s"):
        if w.endswith(suf) and len(w) - len(suf) >= 3:
            return w[: -len(suf)]
    return w


def words(text):
    """The normalised words of a text: camelCase and non-alphanumerics split, lower case, stop words dropped, stemmed."""
    text = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", str(text or ""))
    text = re.sub(r"([A-Z]+)([A-Z][a-z])", r"\1 \2", text)
    return [_stem(w) for w in re.split(r"[^0-9a-zA-Z]+|_", text.lower()) if w and w not in STOP]


def _synonyms(root):
    f = Path(root) / "kit" / "blocks" / "synonyms.json"
    groups = json.loads(f.read_text(encoding="utf-8"))["groups"] if f.is_file() else []
    return [{t for w in g for t in words(w)} for g in groups]


def _entry(kind, eid, group, status, signature, draws, module, lines, card, fields):
    """One index entry. `fields` are (text, weight) pairs; the weight repeats the field in the document."""
    doc = [t for text, weight in fields for t in words(text) * weight]
    return {"id": eid, "kind": kind, "group": group, "status": status, "signature": signature, "draws": draws,
            "module": module, "lines": lines, "card": card, "norm_id": " ".join(words(eid)), "doc": doc}


def index(root=ROOT):
    """Every searchable thing: blocks of kit/blocks.json, the PRELUDE motions, the rig's arm poses and the approved library."""
    root = Path(root)
    if root in _INDEX:
        return _INDEX[root][0]
    cat = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
    groups = cat.get("groups", {})
    out = []
    for bid, b in cat.get("blocks", {}).items():
        g = b.get("group")
        title = groups.get(g, {}).get("title", "")
        other = [b.get("signature"), b.get("usage"), b.get("base"), json.dumps(b["options"]) if b.get("options") else "", b.get("draws_note"), title]
        out.append(_entry("block", bid, g, b.get("status"), b.get("signature"), b.get("draws"), b.get("module"), b.get("lines"),
                          f"{groups.get(g, {}).get('card', '')}#{bid}", [(bid, 3), (b.get("draws"), 2)] + [(t, 1) for t in other if t]))
    for name, desc in MOTION.items():
        out.append(_entry("motion", name, None, "approved", None, desc, "kit/engine.mjs", None, "kit/engine.mjs PRELUDE",
                          [(name, 3), (desc, 2)]))
    for name in POSES:
        desc = "arm pose: " + " ".join(re.sub(r"([a-z])([A-Z])", r"\1 \2", name).lower().split())
        out.append(_entry("pose", f"P.{name}", None, "approved", None, desc, "kit/rig.mjs", None, "kit/rig.mjs P",
                          [(name, 3), (desc, 2)]))
    for e in storyboard_check.library_entries(root):
        names = [str(n) for n in e.get("names", [])]
        out.append(_entry("library", e["id"], None, "approved", None, e.get("title") or ", ".join(names[:3]), None, None,
                          f"prompts/library/{e.get('card', '')}", [(e["id"], 3)] + [(n, 1) for n in names]))
    _INDEX[root] = (out, _synonyms(root))
    return out


def search(query, n=8, group=None, root=ROOT):
    """The best `n` hits for a query, best first, as dicts with id, kind, group, status, signature, draws, module, lines, card, score."""
    entries = index(root)
    syn = _INDEX[Path(root)][1]
    q = words(query)
    terms = list(dict.fromkeys(q + [w for t in q for g in syn if t in g for w in sorted(g) if w != t]))
    pool = [e for e in entries if group is None or e["group"] == group]
    if not terms or not pool:
        return []
    avg = sum(len(e["doc"]) for e in pool) / len(pool) or 1.0
    df = {t: sum(1 for e in pool if t in e["doc"]) for t in terms}
    exact = " ".join(q)
    hits = []
    for e in pool:
        score = 0.0
        for t in terms:
            tf = e["doc"].count(t)
            if tf:
                idf = math.log(1 + (len(pool) - df[t] + 0.5) / (df[t] + 0.5))
                score += idf * tf * (K1 + 1) / (tf + K1 * (1 - B + B * len(e["doc"]) / avg))
        if score <= 0:
            continue
        if e["status"] == "approved":
            score *= 1.1
        # the literal id beats an id that only normalises to the query (stampIn and stamp both normalise to "stamp")
        hits.append(((e["id"] == query.strip(), e["norm_id"] == exact), score, e))
    hits.sort(key=lambda h: (not h[0][0], not h[0][1], -h[1], h[2]["id"]))
    keys = ("id", "kind", "group", "status", "signature", "draws", "module", "lines", "card")
    return [{**{k: e[k] for k in keys}, "score": round(s, 4)} for _, s, e in hits[:n]]


def main(argv=None):
    ap = argparse.ArgumentParser(description="Search the kit's blocks, motions, poses and library entries.")
    ap.add_argument("query")
    ap.add_argument("--n", type=int, default=8)
    ap.add_argument("--group")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    hits = search(a.query, n=a.n, group=a.group)
    if a.json:
        print(json.dumps(hits, ensure_ascii=False, indent=1))
        return 0
    for h in hits:
        print(f"{h['id']}  [{h['group'] or h['kind']}, {h['status']}]  {h['signature'] or ''}")
        print(f"    {(h['draws'] or '')[:120]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
