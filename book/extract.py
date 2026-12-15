"""Book PDF to Chapters, once: deterministic first (the PDF's text layer and its table of contents), a local model only for boundaries and only when the
table of contents is missing or fails validation. Nothing is summarised or invented. Needs PyMuPDF, so the API runs it as a child process with the python of env.json:
    python -X utf8 -m book.extract <pdf> <result.json>
The result: {ok, method ("toc" or "model"), pages, chapters: [{n, title, subtitle, page_from, page_to, kind, text, status, note}], errors}.
Every page belongs to exactly one segment: front matter, a chapter (or intro, appendix) or back matter. No OCR: a PDF without a text layer is rejected.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

# matched at the start of the title only: "Discover Each Man's Thumbscrew" contains "cover" and is a chapter
FRONT = re.compile(r"^\W*(front cover|cover|acknowledg|contents|copyright|title page|dedication|about the author|half.?title)", re.I)
INTRO = re.compile(r"^\W*(preface|introduction|foreword|prologue)", re.I)
BACK = re.compile(r"^\W*(selected )?(bibliograph|index|notes|glossary|references|back cover|colophon)", re.I)
APPENDIX = re.compile(r"^\W*appendi", re.I)
MIN_TEXT_PAGES = 0.1        # a book where fewer than this share of pages has any text has no text layer
OCR = "this PDF has no text layer (it looks scanned) and OCR is not installed, so no Chapters can be extracted"


def kind_of(title):
    for kind, rx in (("appendix", APPENDIX), ("front", FRONT), ("intro", INTRO), ("back", BACK)):
        if rx.search(title):
            return kind
    return "chapter"


def split_title(full):
    """'Law 1 - Never Outshine The Master' -> ('Law 1', 'Never Outshine The Master'); a title with no short heading before a dash stays whole."""
    m = re.match(r"^(.{1,24}?)\s+[-–—:]\s+(.+)$", full.strip())
    return (m.group(1), m.group(2)) if m else (full.strip(), "")


def validate(chapters, pages):
    """Errors in a split: a page in no segment (gap) or in two (overlap), an empty segment, segments out of order. [] when sound."""
    errors, owner = [], {}
    prev = 0
    for c in chapters:
        a, b = c["page_from"], c["page_to"]
        if b < a:
            errors.append(f"chapter {c['n']} is empty (pages {a}-{b})")
            continue
        if a < prev:
            errors.append(f"chapter {c['n']} is out of order (starts on page {a}, after page {prev})")
        prev = max(prev, a)
        if c["kind"] in ("chapter", "intro", "appendix") and not (c.get("text") or "").strip():
            errors.append(f"chapter {c['n']} is empty (no text on pages {a}-{b})")
        for p in range(a, b + 1):
            if p in owner:
                errors.append(f"overlap: page {p} is in chapters {owner[p]} and {c['n']}")
            owner[p] = c["n"]
    errors += [f"gap: page {p} is in no chapter" for p in range(1, pages + 1) if p not in owner]
    return errors


def _segments(starts, pages):
    """[(title, start_page, uncertain)] to contiguous segments; pages before the first start are front matter."""
    out = []
    if not starts or starts[0][1] > 1:
        out.append({"title": "Front matter", "page_from": 1, "page_to": (starts[0][1] - 1) if starts else pages, "kind": "front", "status": "ok", "note": ""})
    for i, (title, start, unsure) in enumerate(starts):
        end = (starts[i + 1][1] - 1) if i + 1 < len(starts) else pages
        t, sub = split_title(title)
        out.append({"title": t, "subtitle": sub, "page_from": start, "page_to": end, "kind": kind_of(title), "status": "uncertain" if unsure else "ok",
                    "note": "the model was unsure of this boundary: check it against the PDF" if unsure else ""})
    return out


def _finish(doc, segs):
    for n, c in enumerate(segs, 1):
        c["n"] = n
        c.setdefault("subtitle", "")
        c["text"] = "\n".join(doc[p - 1].get_text() for p in range(c["page_from"], min(c["page_to"], len(doc)) + 1) if p >= 1)
    return segs


def ollama_ask(prompt, model=None, url="http://127.0.0.1:11434"):
    import envcfg
    model = model or envcfg.load()["env"].get("VP_VISION_OLLAMA", "qwen3.5:9b")
    req = urllib.request.Request(f"{url}/api/generate", data=json.dumps({"model": model, "prompt": prompt, "stream": False, "format": "json"}).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        return json.loads(r.read())["response"]


def _model_starts(doc, ask, tries):
    """Boundaries from the model: (starts, error). The model sees only the first words of each page and returns {"chapters": [{"title", "start_page", "uncertain"}]}."""
    pages = len(doc)
    digest = "\n".join(f"{i + 1}: {' '.join(doc[i].get_text().split())[:90]}" for i in range(pages))
    prompt = ("Below is the first words of every page of a book. Return ONLY the boundaries of its chapters as JSON: "
              '{"chapters": [{"title": "...", "start_page": 1, "uncertain": false}]}. Titles are copied from the text, never invented; start pages are increasing '
              "page numbers from the list; set uncertain to true when you are not sure. Do not summarise.\n\n" + digest)
    last = "no reply"
    for k in range(tries):
        try:
            raw = ask(prompt if k == 0 else prompt + f"\n\nYour previous reply was rejected ({last}). Reply with valid JSON only.")
        except Exception as e:  # noqa: BLE001  the model is down or errored: say so, never crash the book
            return None, f"the local model could not be asked ({e})"
        try:
            items = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])["chapters"]
            starts = [(str(i["title"]), int(i["start_page"]), bool(i.get("uncertain", False))) for i in items]
            if not starts or any(not 1 <= s[1] <= pages for s in starts) or any(a[1] >= b[1] for a, b in zip(starts, starts[1:])):
                raise ValueError("start pages must be inside the book and increasing")
            return starts, None
        except (ValueError, KeyError, TypeError) as e:
            last = str(e)
    return None, f"the local model returned no usable boundaries after {tries} tries ({last})"


def extract(pdf, ask=None, tries=2):
    import fitz
    doc = fitz.open(str(pdf))
    pages = len(doc)
    res = {"ok": False, "method": None, "pages": pages, "chapters": [], "errors": []}
    if sum(1 for p in doc if p.get_text().strip()) < max(1, pages * MIN_TEXT_PAGES):
        res["errors"] = [OCR]
        return res
    toc = [(t.strip(), p, False) for lvl, t, p in doc.get_toc() if lvl == 1 and p >= 1]
    problems = ["no table of contents"]
    if toc:
        segs = _finish(doc, _segments(toc, pages))
        problems = validate(segs, pages)
        if not problems:
            return {**res, "ok": True, "method": "toc", "chapters": segs}
    starts, err = _model_starts(doc, ask or ollama_ask, tries)
    if starts:
        segs = _finish(doc, _segments(starts, pages))
        bad = validate(segs, pages)
        if not bad:
            return {**res, "ok": True, "method": "model", "chapters": segs}
        problems += [f"the model's boundaries fail validation: {e}" for e in bad[:5]]
    else:
        problems.append(err)
    res["errors"] = ["no table of contents, or it fails validation, and no usable boundaries came from the model: " + "; ".join(problems)]
    return res


if __name__ == "__main__":
    out = extract(sys.argv[1])
    Path(sys.argv[2]).write_bytes(json.dumps(out, ensure_ascii=False).encode("utf-8"))
