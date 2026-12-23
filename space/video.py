"""The Space film commands. For now: `python -X utf8 -m space.video testcard`."""
import json
import sys
from pathlib import Path

from . import assets, builder, check, render, timeline

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = Path(__file__).resolve().parent / "fixtures" / "testcard"


def testcard(folder=ROOT / "pipeline" / "runs" / "space-testcard"):
    """Fixture files in, a 6 second silent MP4 out."""
    tl = json.loads((FIXTURE / "timeline.json").read_text(encoding="utf-8"))
    used = json.loads((FIXTURE / "assets.json").read_text(encoding="utf-8"))
    assets.fetch(used["catalogue"].values())
    errors = timeline.validate(tl)
    if errors:
        raise SystemExit("; ".join(errors))
    timeline.silent_wav(folder / "voice" / "take.wav", tl["scenes"][-1]["sentences"][-1]["end"] - timeline.LEAD)
    project = builder.build(folder, tl, FIXTURE / "scenes", used)
    found = check.film_check(project, tl, {i: e["radius_km"] for i, e in used["catalogue"].items() if "radius_km" in e})
    if not found["ok"]:
        raise SystemExit("film check: " + json.dumps([f for f in found["faults"] if f["kind"] == "hard"] + found["errors"], ensure_ascii=False))
    for f in found["faults"]:
        print("warning:", f["message"])
    res = render.render_film(folder, tl)
    if not res["ok"]:
        raise SystemExit(f"{res['failed']}: {res['error']}")
    print(res["final"])
    return res


if __name__ == "__main__":
    if sys.argv[1:] != ["testcard"]:
        raise SystemExit("usage: python -X utf8 -m space.video testcard")
    testcard()
