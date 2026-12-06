"""Read one-go\\LEDGER-SEED.md (the answer key) into rows. ledger_build.py adds where, prompts_file and the extra rows and writes prompts\\notes-ledger.json."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MONTHS = {"Nov": 11, "Dec": 12, "Oct": 10}
DEFAULT_DATE = "2026-12-05"


def _rule(cell):
    """One line: the head, then the "- " bullets joined with "; ", then any plain sentence that follows them."""
    parts = [p.strip() for p in cell.split("<br>")]
    head, raw = parts[0], parts[1:]
    listed = [re.sub(r"^-\s*", "", p).rstrip(";").rstrip(".") for p in raw if p.startswith("-")]
    tail = [p for p in raw if p and not p.startswith("-")]
    text = head + " " + "; ".join(listed) if listed else head
    if listed and not text.endswith("."):
        text += "."
    return " ".join([text] + tail).strip()


def _film(said):
    m = re.search(r"\b(Zorawar|Akali|Nalwa)\b(?:\s+(v\d+))?", said)
    if not m:
        return "all"
    name = {"Zorawar": "zorawar", "Akali": "akali", "Nalwa": "nalwa"}[m.group(1)]
    return f"{name}-{m.group(2)}" if m.group(2) else name


def _date(said):
    m = re.search(r"\b(\d{1,2})-(Nov|Dec|Oct)\b", said)
    return f"2026-{MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}" if m else DEFAULT_DATE


def _enforce(cell):
    got = [k for k in ("default", "check", "vision") if re.search(r"\b" + k + r"\b", cell)]
    return got or ["open"]


def parse_seed(text):
    rows = []
    for line in text.splitlines():
        if not re.match(r"^\|\s*[LPC]\d+\s*\|", line):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 4:
            continue
        has_proof = len(cells) >= 5
        rows.append({"id": cells[0], "said": cells[1], "rule": _rule(cells[2]), "enforce": _enforce(cells[3]),
                     "proof": cells[4] if has_proof else "", "film": _film(cells[1]), "date": _date(cells[1])})
    return rows


def load_seed(root=ROOT):
    return parse_seed((Path(root) / "one-go" / "LEDGER-SEED.md").read_text(encoding="utf-8"))
