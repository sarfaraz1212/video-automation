"""Consistency eval of the storyboard agent: plan the same script twice and compare. Rerun it after any change to agents\\storyboard.md.

    python -I -X utf8 scripts\\storyboard_eval.py <film dir> --out <report dir> [--research file ...] [--brief b] [--script s]

Passes when both plans pass the check, they use the same kinds of shot on at least 80 % of the lines, the battles are fought the same way
and every shot has a transition. Each run is a real Claude call (give it a film dir with only narration\\lines.json to plan from draft times).
"""
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import storyboard as st

SHARE = 0.8


def _by_line(sb):
    modes = {b["id"]: b.get("mode") for b in sb.get("battles", [])}
    out = {}
    for scene in sb["scenes"]:
        shown = {(b if isinstance(b, str) else b["id"]) for s in scene["shots"] for b in s.get("battles", [])}
        out[scene["line"]] = {"scene": scene["id"], "kinds": sorted({s["kind"] for s in scene["shots"]}),
                              "modes": sorted(str(modes.get(i)) for i in shown), "shots": len(scene["shots"])}
    return out


def _transitions_ok(sb):
    shots = [s for scene in sb["scenes"] for s in scene["shots"]]
    return all((s.get("transition") or {}).get("kind") for s in shots[1:])


def compare(a, b):
    x, y = _by_line(a), _by_line(b)
    lines = sorted(set(x) | set(y))
    same, differences, modes_match = 0, [], True
    for l in lines:
        p, q = x.get(l, {}), y.get(l, {})
        if p.get("kinds") == q.get("kinds"):
            same += 1
        else:
            differences.append(f"{p.get('scene') or q.get('scene')}: kinds {p.get('kinds')} vs {q.get('kinds')}")
        if p.get("modes") != q.get("modes"):
            modes_match = False
            differences.append(f"{p.get('scene') or q.get('scene')}: battle modes {p.get('modes')} vs {q.get('modes')}")
    share = same / len(lines) if lines else 0.0
    transitions_ok = _transitions_ok(a) and _transitions_ok(b)
    return {"kinds_share": round(share, 3), "modes_match": modes_match, "transitions_ok": transitions_ok, "differences": differences,
            "shots": [sum(v["shots"] for v in x.values()), sum(v["shots"] for v in y.values())],
            "pass": share >= SHARE and modes_match and transitions_ok}


def run(film_dir, out, research=(), brief=None, script=None, env=None, rounds=2):
    film_dir, out = Path(film_dir), Path(out)
    reports, boards = [], []
    for i in (1, 2):
        d = out / f"run{i}" / "film"
        if d.exists():
            shutil.rmtree(d)
        shutil.copytree(film_dir / "narration", d / "narration")
        if (film_dir / "film.json").is_file():
            shutil.copy2(film_dir / "film.json", d / "film.json")
        r = st.make(d, brief=brief, script=script, research=research, env=env, rounds=rounds)
        reports.append(r)
        boards.append(json.loads(Path(r["storyboard"]).read_text(encoding="utf-8")) if Path(r["storyboard"]).is_file() else {"scenes": []})
    result = compare(*boards)
    result["both_pass_check"] = not any(r["problems"] for r in reports)
    result["pass"] = result["pass"] and result["both_pass_check"]
    result["runs"] = reports
    rows = "\n".join(f"| {i} | {r['calls']} | {len(r['problems'])} | {r['cost']} | {r['seconds']} |" for i, r in enumerate(reports, 1))
    probs = "".join(f"\n- run {i}: {p}" for i, r in enumerate(reports, 1) for p in r["problems"][:30])
    out.mkdir(parents=True, exist_ok=True)
    (out / "CONSISTENCY.md").write_text(
        f"# Storyboard consistency eval: {'PASS' if result['pass'] else 'FAIL'}\n\n"
        f"- both pass the check: {result['both_pass_check']}\n- same shot kinds on {100 * result['kinds_share']:.0f} % of the lines (needs {100 * SHARE:.0f} %)\n"
        f"- battle modes match: {result['modes_match']}\n- every shot has a transition: {result['transitions_ok']}\n- shots: {result['shots'][0]} and {result['shots'][1]}\n\n"
        f"| run | calls | problems | USD | s |\n|---|---|---|---|---|\n{rows}\n\n## Differences\n"
        + ("".join(f"\n- {d}" for d in result["differences"]) or "\n- none") + ("\n\n## Problems left" + probs if probs else "") + "\n", encoding="utf-8")
    return result


def main(argv):
    if not argv or "--out" not in argv:
        print(__doc__)
        return 2
    r = run(argv[0], st.options(argv, "--out")[0], research=st.options(argv, "--research"),
            brief=(st.options(argv, "--brief") or [None])[0], script=(st.options(argv, "--script") or [None])[0])
    print(json.dumps({k: v for k, v in r.items() if k != "runs"}, ensure_ascii=False, indent=1))
    return 0 if r["pass"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
