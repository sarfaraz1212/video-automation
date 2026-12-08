"""The self-review gate: every rule of the notes ledger as pass, fail or not applicable for one film, with its evidence.

    python -I -X utf8 scripts\\self_review.py <film dir>        # writes <film dir>\\review\\SELF-REVIEW.md

Evidence comes from the storyboard check, the kit checks and build (project\\build-report.json), the vision review (review\\fixes.json,
work\\*\\asked.json) and the finish (make-film.json). The film goes to Razz only with no fail, or with each fail under "Waiting on Razz".
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ledger

ROOT = Path(__file__).resolve().parent.parent
MAKE_STEP = {"contrast": "check", "waive": "check", "loudness": "loudness", "ebur128": "loudness", "length": "loudness", "sync": "sync", "sheets": "sheets"}


def _check_verdict(target, checks, build_problems, storyboard_problems, make):
    path, _, symbol = target.partition("#")
    if path.startswith("kit/checks/"):
        cid = Path(path).stem
        c = next((x for x in checks if x["id"] == cid), None)
        if c is None or c.get("skipped"):
            return "not applicable", f"check {cid} did not run"
        bad = c["problems"]
        return ("fail", f"check {cid}: {bad[0]}") if bad else ("pass", f"check {cid}: 0 problems")
    if path == "kit/build.mjs":
        if build_problems is None:
            return "not applicable", "the film was not built"
        bad = [p for p in build_problems if symbol in p]
        return ("fail", f"build: {bad[0]}") if bad else ("pass", f"build: no '{symbol}' problem")
    if path == "scripts/storyboard_check.py":
        if storyboard_problems is None:
            return "not applicable", "the storyboard was not checked"
        key = symbol.split()[0]
        bad = [p for p in storyboard_problems if p.startswith(f"{key}:") or p.startswith(f"{symbol}:")]
        return ("fail", f"storyboard: {bad[0]}") if bad else ("pass", f"storyboard check '{symbol}': 0 problems")
    if path == "scripts/make_film.py":
        name = MAKE_STEP.get(symbol)
        step = next((s for s in (make or {}).get("steps", []) if s["name"] == name), None)
        if step is None:
            return "not applicable", "the film was not rendered yet"
        return ("pass" if step["ok"] else "fail"), f"make_film step {name}: {'ok' if step['ok'] else 'FAILED'}"
    return "not applicable", f"applies at delivery or when a note comes in ({path})"


def judge(entry, checks, vision_asked, open_rows, storyboard_problems, build_problems, make):
    """(verdict, evidence) of one ledger entry."""
    found = []
    for kind in entry["enforce"]:
        for target in ledger._targets(entry, kind):
            if kind == "check":
                found.append(_check_verdict(target, checks, build_problems, storyboard_problems, make))
            elif kind == "vision":
                rows = [r for r in open_rows if r["item"] == target]
                if rows:
                    found.append(("fail", f"vision {target}: {rows[0]['what']} ({rows[0]['id']})"))
                elif vision_asked.get(target):
                    found.append(("pass", f"vision {target}: {vision_asked[target]} frames, no open finding"))
                else:
                    found.append(("not applicable", f"vision {target}: no shot of this kind"))
            elif kind == "default":
                path = target.partition("#")[0]
                if path.startswith("kit/") or path.startswith("agents/"):
                    found.append(("pass", f"built in: {target}"))
                elif path in ("scripts/make_film.py", "scripts/vision_review.py"):
                    found.append(("pass" if make or vision_asked else "not applicable", f"done by {target}"))
                else:
                    found.append(("not applicable", f"applies at delivery or when a note comes in ({path})"))
    for r in open_rows:
        if entry["id"] in r.get("ledger", []):
            found.append(("fail", f"vision {r['item']}: {r['what']} ({r['id']})"))
    for verdict in ("fail", "pass"):
        hits = [e for v, e in found if v == verdict]
        if hits:
            return verdict, hits[0]
    return "not applicable", found[0][1] if found else "not enforced by code: check by eye"


def render(film_id, checks=(), vision_asked=None, fixes=(), storyboard_problems=None, build_problems=None, make=None):
    open_rows = [r for r in fixes if r["status"] == "open"]
    vision_asked = vision_asked or {}
    rows = [(e, *judge(e, list(checks), vision_asked, open_rows, storyboard_problems, build_problems, make)) for e in ledger.load()]
    count = {v: sum(1 for _, x, _ in rows if x == v) for v in ("pass", "fail", "not applicable")}
    cell = lambda s: str(s).replace("|", "/").replace("\n", " ")
    out = [f"# Self-review: {film_id}", "", f"{count['pass']} pass, {count['fail']} fail, {count['not applicable']} not applicable. {len(open_rows)} open finding(s).", "",
           "| rule | verdict | evidence | what the rule says |", "|---|---|---|---|"]
    out += [f"| {e['id']} | {v} | {cell(ev)[:220]} | {cell(e['rule'])[:160]} |" for e, v, ev in rows]
    out += ["", "## Waiting on Razz", ""]
    waiting = [f"- {r['id']} {r.get('scene')} shot {r.get('shot')}" + (f" at {r['t']:.1f} s" if isinstance(r.get("t"), (int, float)) else "") + f": {cell(r['what'])} ({r['item']})" for r in open_rows]
    covered = {r["item"] for r in open_rows}
    waiting += [f"- {e['id']}: {cell(ev)}" for e, v, ev in rows if v == "fail" and not any(f"vision {i}:" in ev for i in covered)]
    out += waiting or ["Nothing: no rule fails."]
    return "\n".join(out) + "\n"


def _read(path, default=None):
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else default


def write(film_dir, storyboard_problems=None):
    film_dir = Path(film_dir)
    conf = _read(film_dir / "film.json", {})
    report = _read(film_dir / "project" / "build-report.json", {})
    kit = _read(film_dir / "project" / "checks.json")
    if kit is None:                                              # build-report has counts only: run the checks again for their words
        kit = []
        build_problems = report.get("problems", [])
        for c in report.get("checks", []):
            kit.append({"id": c["id"], "skipped": c.get("skipped"), "problems": [p for p in build_problems if p.startswith(f"[{c['id']}]")]})
    asked = {}
    for f in film_dir.glob("work/*/asked.json"):
        for k, n in json.loads(f.read_text(encoding="utf-8")).items():
            asked[k] = asked.get(k, 0) + n
    for k, n in (_read(film_dir / "review" / "asked-film.json", {})).items():
        asked[k] = asked.get(k, 0) + n
    if storyboard_problems is None:
        storyboard_problems = (_read(film_dir / "storyboard-report.json", {}) or {}).get("problems")
    text = render(conf.get("id", film_dir.name), checks=kit, vision_asked=asked, fixes=(_read(film_dir / "review" / "fixes.json", {}) or {}).get("rows", []),
                  storyboard_problems=storyboard_problems, build_problems=report.get("problems"), make=_read(film_dir / "make-film.json"))
    out = film_dir / "review" / "SELF-REVIEW.md"
    out.parent.mkdir(exist_ok=True)
    out.write_text(text, encoding="utf-8")
    fails = sum(1 for line in text.splitlines() if "| fail |" in line)
    return {"file": str(out), "fails": fails}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    r = write(sys.argv[1])
    print(f"self-review: {r['fails']} fail -> {r['file']}")
    sys.exit(1 if r["fails"] else 0)
