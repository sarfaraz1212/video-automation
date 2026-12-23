"""The fact check: each fact of a plan against the known numbers, its own formula, or the pages it names; and the questions that stay open for the user."""
import ast
import html
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

BODIES = Path(__file__).resolve().parent / "assets" / "bodies.json"
TRUSTED = ("nasa.gov", "esa.int", "eso.org", "iau.org", "noirlab.edu", "stsci.edu", "usgs.gov", "nature.com", "science.org", "arxiv.org", "iop.org")
NEAR, TOLERANCE, MOST = 600, 0.01, 4_000_000
OPTIONS = ["Keep it", "Say it without the number", "Leave it out"]


def bodies(path=BODIES):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def fetch_page(url):
    """The page's text. Nothing about the user or the project goes into the request."""
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20) as r:
        data = r.read(MOST)
    if data.startswith(b"%PDF"):
        raise ValueError("a PDF is not read")
    return data.decode("utf-8", "replace")


def _plain(text):
    return " ".join(re.sub(r"(?<=\d),(?=\d{3})", "", text).lower().split())


def page_text(page):
    page = re.sub(r"(?is)<(script|style)\b.*?</\1\s*>", " ", page)
    return _plain(html.unescape(re.sub(r"<[^>]*>", " ", page)))


def _spots(text, what):
    what = _plain(what)
    if not what:
        return []
    pattern = (r"(?<![\d.])" if what[0].isdigit() else "") + re.escape(what) + (r"(?!\d)" if what[-1].isdigit() else "")
    return [m.start() for m in re.finditer(pattern, text)]


def found(text, printed, near):
    """`printed` and `near` stand within NEAR characters of each other."""
    around = _spots(text, near)
    return any(abs(a - b) <= NEAR for a in _spots(text, printed) for b in around)


def _trusted(host):
    return any(host == d or host.endswith("." + d) for d in TRUSTED)


def _agree(a, b):
    return abs(abs(a) - abs(b)) <= TOLERANCE * abs(b)


def work_out(formula, values):
    """The formula's result: numbers, fact ids, + - * / **, brackets and unary minus. Anything else raises ValueError."""
    ops = {ast.Add: lambda a, b: a + b, ast.Sub: lambda a, b: a - b, ast.Mult: lambda a, b: a * b, ast.Div: lambda a, b: a / b, ast.Pow: lambda a, b: a ** b}

    def walk(n):
        if isinstance(n, ast.Constant) and type(n.value) in (int, float):
            return float(n.value)
        if isinstance(n, ast.Name) and isinstance(values.get(n.id), (int, float)):
            return float(values[n.id])
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.USub):
            return -walk(n.operand)
        if isinstance(n, ast.BinOp) and type(n.op) in ops:
            return ops[type(n.op)](walk(n.left), walk(n.right))
        raise ValueError(f"not allowed in a formula: {ast.dump(n)[:60]}")

    try:
        result = walk(ast.parse(formula, mode="eval").body)
    except (SyntaxError, ZeroDivisionError, OverflowError, TypeError, RecursionError) as e:
        raise ValueError(f"the formula cannot be worked out: {type(e).__name__}") from None
    if not isinstance(result, float):      # a negative number to a fractional power is complex
        raise ValueError("the formula does not give a real number")
    return result


def verify(plan, accepted=(), numbers=None, fetch=fetch_page):
    """{facts: [{id, claim, status, detail, sources}], open: [questions]}. status: accepted, verified, conflict or unverified."""
    numbers = bodies() if numbers is None else numbers
    facts, pages, done = {f["id"]: f for f in plan["facts"]}, {}, {}
    values = {i: f.get("value") for i, f in facts.items()}

    def sourced(f):
        others = set()
        for s in f.get("sources") or []:
            url = str(s.get("url"))
            parts = urllib.parse.urlsplit(url)
            if parts.scheme not in ("http", "https") or not parts.hostname:      # the model wrote the address: never a local file
                continue
            if url not in pages:
                try:
                    pages[url] = page_text(fetch(url))
                except Exception:  # noqa: BLE001  a page that refuses, times out or is not text counts as not found
                    pages[url] = ""
            if not found(pages[url], str(s.get("printed", "")), str(s.get("near", ""))):
                continue
            host = parts.hostname.lower().removeprefix("www.")
            if _trusted(host):
                return "verified", f"found on {host}"
            others.add(host)
        if len(others) >= 2:
            return "verified", "found on " + " and ".join(sorted(others))
        return "unverified", "found on one other site only" if others else "not found on the pages named"

    def check(i, seen=()):
        if i in done:
            return done[i]
        f = facts[i]
        value = f.get("value")
        real = (numbers.get(f.get("body")) or {}).get(f.get("field"))
        if f["claim"] in accepted:
            result = "accepted", "the user decided"
        elif real is not None and value is not None:
            ok = _agree(value, real["value"])
            result = ("verified", f"{real['source']} has {real['value']}") if ok else ("conflict", f"the plan says {value}, {real['source']} has {real['value']}")
        elif f.get("formula"):
            try:
                out = work_out(f["formula"], values)
            except ValueError as e:
                result = "unverified", str(e)
            else:
                parts = [x for x in facts if x != i and re.search(rf"\b{re.escape(x)}\b", f["formula"])]
                weak = [x for x in parts if x in seen or check(x, (*seen, i))[0] not in ("verified", "accepted")]
                if value is None or not _agree(value, out):
                    result = "conflict", f"the plan says {value}, the formula {f['formula']} gives {out:g}"
                elif weak:
                    result = "unverified", f"the formula agrees, but {', '.join(weak)} is not verified"
                else:
                    result = "verified", f"{f['formula']} = {out:g}"
        else:
            result = sourced(f)
        done[i] = result
        return result

    report, asked = [], [dict(q) for q in plan.get("questions", [])]
    for i, f in facts.items():
        status, detail = check(i)
        report.append({"id": i, "claim": f["claim"], "status": status, "detail": detail, "sources": [s.get("url") for s in f.get("sources") or []]})
        if status in ("conflict", "unverified"):
            uses = [s["scene"] for s in plan["scenes"]
                    if any(i in (x.get("facts") or []) or (x.get("label") or {}).get("fact") == i for x in s["sentences"]) or any(d.get("fact") == i for d in s.get("distances") or [])]
            asked.append({"id": f"fact-{i}", "question": f"I could not confirm: {f['claim']}. {detail}", "options": OPTIONS, "scenes": uses})
    return {"facts": report, "open": asked}
