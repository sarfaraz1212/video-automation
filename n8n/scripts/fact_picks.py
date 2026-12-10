"""Facts where the user's video and a written source disagree, and which side the user picked (✓ in the panel).

research_agent lists them in research/dossier.json ("conflicts"); the script agent waits until every one is picked; the API saves
the picks and rewrites their section of DOSSIER.md, which the script writer and the shot plan's source check read.
Stdlib only: the API imports this file too.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

START, END = "<!-- facts that disagree -->", "<!-- /facts that disagree -->"
SIDES = ("video", "source")


def section(conflicts) -> str:
    """The DOSSIER.md section: the picked side to use, the other never; "" when nothing disagrees."""
    if not conflicts:
        return ""
    L = [START, "## Facts that disagree: the user's pick", "",
         "The user's video and a written source say different things here. The user picked one side: use only the USE line, never the NOT line.", ""]
    for c in conflicts:
        if c.get("pick") in SIDES:
            use, drop = (c["video"], c["source"]) if c["pick"] == "video" else (c["source"], c["video"])
            L += [f"- USE: {use}", f"  - NOT: {drop}"]
        else:
            L.append(f"- not picked yet. Video: {c['video']} | source {c.get('source_n')}: {c['source']}")
    return "\n".join(L + ["", END])


def _manifest(folder: Path) -> dict:
    return json.loads((Path(folder) / "research" / "dossier.json").read_text(encoding="utf-8"))


def conflicts(folder) -> list[dict]:
    try:
        return list(_manifest(folder).get("conflicts") or [])
    except (OSError, ValueError):
        return []


def unpicked(folder) -> list[dict]:
    return [c for c in conflicts(folder) if c.get("pick") not in SIDES]


def pick(folder, picks: dict) -> list[dict]:
    """Save {conflict id: "video" | "source"} and rewrite the DOSSIER.md section. Unknown ids and sides are ignored."""
    res = Path(folder) / "research"
    m = _manifest(folder)
    for c in m.get("conflicts") or []:
        if picks.get(c["id"]) in SIDES:
            c["pick"] = picks[c["id"]]
    (res / "dossier.json").write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    md = res / "DOSSIER.md"
    text, new = md.read_text(encoding="utf-8"), section(m.get("conflicts"))
    if START in text:
        text = re.sub(re.escape(START) + ".*?" + re.escape(END), lambda _: new, text, flags=re.S)
    else:
        text = text.rstrip() + "\n\n" + new + "\n"
    md.write_text(text, encoding="utf-8")
    return m.get("conflicts") or []
