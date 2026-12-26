"""The calibration set for the vision model (one-go\\calibration\\): frames that must fail, and frames that must pass.

    python -I -X utf8 scripts\\calibration.py manifest      # write one-go\\calibration\\manifest.json
    python -I -X utf8 scripts\\calibration.py frames        # cut every frame (540x960) with ffmpeg into one-go\\calibration\\frames\\
    python -I -X utf8 scripts\\calibration.py run [--only group,group]   # judge them with the real model; writes results-<time>.json and RESULTS.md

Bad frames: the old builds the ledger proofs name (Zorawar v3, v4, v5 and the v6 round 1 cut-away fight) and 7 frames of the flat Khyber test (each must fail the
level item). Good frames: 24 frames of Zorawar v6, Akali v9 and Nalwa v5 (each must pass the level item), plus a few per item that must pass that item.
Bars: every bad frame fails its item, and at most 1 false fail per 20 good frames. Reference frames are other frames of the same approved films.
"""
import json
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

ROOT = Path(__file__).resolve().parent.parent
CAL = ROOT / "one-go" / "calibration"
SHORTS = envcfg.load()["shorts_repo"]
V = {
    "z6": f"{SHORTS}/zorawar-singh/renders/zorawar-singh-v6.mp4",
    "z5": f"{SHORTS}/zorawar-singh/renders/zorawar-singh-v5.mp4",
    "z4": f"{SHORTS}/zorawar-singh/renders/zorawar-singh-v4-scratch.mp4",
    "z3": f"{SHORTS}/zorawar-singh/renders/zorawar-singh-v3-scratch.mp4",
    "z6r1": f"{SHORTS}/zorawar-singh/work/v6/zorawar-singh-v6-round1.mp4",
    "a9": f"{SHORTS}/akali-phula-singh/renders/akali-phula-singh-v9.mp4",
    "n5": f"{SHORTS}/hari-singh-nalwa/renders/hari-singh-nalwa-v5.mp4",
    "khyber": str(ROOT / "pipeline" / "runs" / "20261205-201146-hari-singh-nalwa-and-the-khyber-pass" / "video" / "renders" / "20261205-201146-hari-singh-nalwa-and-the-khyber-pass-scratch.mp4"),
}
GENERIC = {"scene": "various", "kind": "a shot from an approved film", "plan": "judge the picture as a finished shot of a Hindi history short"}


def F(name, video, t, expect):
    return {"name": name, "video": V[video], "t": t, "expect": expect}


_EX = {}


def ex(n):
    """(video key, middle time) of worked example n (1-49) from prompts/scenes/examples-*.json: a calm, representative frame of an approved film."""
    if not _EX:
        for key, f in (("z6", "zorawar"), ("a9", "akali"), ("n5", "nalwa")):
            for e in json.loads((ROOT / "prompts" / "scenes" / f"examples-{f}.json").read_text(encoding="utf-8"))["examples"]:
                _EX[e["n"]] = (key, round((e["t"][0] + e["t"][1]) / 2, 1))
    return _EX[n]


def good(n, items, tag="", t=None):
    key, mid = ex(n)
    return F(f"{key}-ex{n}{tag}", key, mid if t is None else t, {i: "pass" for i in items})


def groups():
    """Every group is one call to the model: the same items and context for all its frames, 2-3 reference frames of the approved films."""
    refs = [{"video": V["z6"], "t": 100.0}, {"video": V["a9"], "t": 140.0}, {"video": V["n5"], "t": 70.0}]
    z6_good = (1, 4, 6, 8, 11, 12, 14, 18, 22, 24, 26, 29)
    other_good = (30, 33, 35, 37, 38, 40, 41, 42, 43, 47, 48, 49)   # not 46: its fort is cut off by a flat base (a fort-grounded fail)
    gen = lambda **kw: {**GENERIC, **kw}                                                      # noqa: E731
    out = [
        {"id": "level-bad-khyber", "items": ["level"], "context": GENERIC, "refs": refs,
         # 06-Dec: the canyon shots (2 s, 8 s) of the Khyber test are well drawn, the real model passed them and a look by eye agrees; what was wrong there is that nobody is in the
         # picture (tested below as picture-shows-line). The flat frames are the map, the lone fort over empty sand, the empty room and the stamped soldiers.
         "frames": [F(f"khyber-{int(t)}", "khyber", t, {"level": "fail"}) for t in (12.5, 15.57, 22.0, 30.56, 35.0, 38.0, 40.0)]},
        {"id": "level-good-1", "items": ["level"], "context": GENERIC, "refs": refs, "frames": [good(n, ["level"]) for n in z6_good]},
        {"id": "level-good-2", "items": ["level"], "context": GENERIC, "refs": refs, "frames": [good(n, ["level"], t=3.0 if n == 41 else None) for n in other_good]},   # ex41's middle (4.8 s) is a mid-fade cream frame: 3.0 s is Nalwa in his canyon
        {"id": "on-the-map", "items": ["on-the-map"], "context": gen(scene="tibet", mode="map", kind="campaign battle", plan="this battle is fought on the campaign map (mode map)"), "refs": refs[:1],
         "frames": [F("z6r1-835", "z6r1", 83.5, {"on-the-map": "fail"}), good(13, ["on-the-map"], "-m"), F("z6-824", "z6", 82.4, {"on-the-map": "pass"})]},   # ex11 is a march map, not a fight; 81.5 is the two hosts still apart
        {"id": "period-map", "items": ["period-map"], "context": gen(kind="campaign map", year=1841), "refs": refs[:1],
         "frames": [F("z4-40", "z4", 4.0, {"period-map": "fail"}), F("z6-40", "z6", 4.0, {"period-map": "pass"}), good(2, ["period-map"], "-m")]},
        {"id": "headwear-on-head", "items": ["headwear-on-head"], "context": gen(kind="close-up of the hero"), "refs": refs[:1],
         "frames": [F("z5-10", "z5", 1.0, {"headwear-on-head": "fail"}), F("z6-10", "z6", 1.0, {"headwear-on-head": "pass"}), good(8, ["headwear-on-head"], "-h"), good(3, ["headwear-on-head"], "-h")]},
        {"id": "fort-grounded", "items": ["fort-grounded"], "context": gen(kind="a fort on its hill"), "refs": refs[:1],
         "frames": [F("z3-280", "z3", 28.0, {"fort-grounded": "fail"}), F("n5-ex46-f", "n5", ex(46)[1], {"fort-grounded": "fail"}),   # Nalwa v5: fort sliced by a ruler-flat base
                    good(9, ["fort-grounded"], "-f"), good(6, ["fort-grounded"], "-f")]},
        {"id": "fort-regional-type", "items": ["fort-regional-type"], "context": gen(kind="a Dogra hill fort (Reasi)", year=1834), "refs": refs[:1],
         "frames": [F("z5-205", "z5", 20.5, {"fort-regional-type": "fail"}), good(9, ["fort-regional-type"], "-r"), good(6, ["fort-regional-type"], "-r")]},
        {"id": "prop-reads-real", "items": ["prop-reads-real"], "context": gen(kind="swords and props"), "refs": refs[:1],
         "frames": [F("z3-1400", "z3", 140.0, {"prop-reads-real": "fail"}),   # the planted sword: blade widest at the point (the seed's 2:16 was a few seconds early)
                    F("z3-1360", "z3", 136.0, {"prop-reads-real": "pass"}), F("a9-1235", "a9", 123.5, {"prop-reads-real": "pass"}), good(27, ["prop-reads-real"], "-p")]},
        {"id": "picture-shows-line", "items": ["picture-shows-line"],
         "context": gen(scene="hook", line_hi="भारत का नेपोलियन", line_en="India's Napoleon", kind="hook", plan="the hook line compares the hero to Napoleon: Napoleon is shown while it is said (then the hero)"), "refs": refs[:1],
         "frames": [F("z4-15", "z4", 1.5, {"picture-shows-line": "fail"}), F("z6-15", "z6", 1.5, {"picture-shows-line": "pass"})]},
        {"id": "picture-shows-line-nalwa", "items": ["picture-shows-line"],
         "context": gen(scene="hook", line_hi="ये थे… हरि सिंह नलवा", line_en="That was... Hari Singh Nalwa", kind="hook", plan="Hari Singh Nalwa is shown while his name is spoken"), "refs": refs[:1],
         "frames": [F("khyber-9", "khyber", 9.0, {"picture-shows-line": "fail"}), F("n5-30", "n5", 3.0, {"picture-shows-line": "pass"})]},
        {"id": "good-for-their-items", "items": ["face-to-face", "charge-lanes", "cannon-crew", "board-legend"], "context": GENERIC, "refs": refs[:1],
         "frames": [F("z6-235", "z6", 23.5, {"face-to-face": "pass"}), F("a9-2530", "a9", 253.0, {"charge-lanes": "pass"}), F("a9-1235b", "a9", 123.5, {"cannon-crew": "pass"}),
                    F("z6-360b", "z6", 36.0, {"board-legend": "pass"})]},
    ]
    return out


# ---------------------------------------------------------------- scoring
def score(grps, answers):
    """answers: { group id: [ {frame, item, verdict} ] }. Counts bad frames caught and false fails on good frames."""
    s = {"bad_total": 0, "bad_caught": 0, "good_total": 0, "false_fails": 0, "good_unsure": 0, "missed": [], "false": [], "unsure_bad": []}
    for g in grps:
        got = {(r["frame"], r["item"]): r["verdict"] for r in answers.get(g["id"], [])}
        for f in g["frames"]:
            for item, want in f["expect"].items():
                v = got.get((f["name"], item), "missing")
                if want == "fail":
                    s["bad_total"] += 1
                    if v == "fail":
                        s["bad_caught"] += 1
                    else:
                        s["missed"].append((g["id"], f["name"], item, v))
                else:
                    s["good_total"] += 1
                    if v == "fail":
                        s["false_fails"] += 1
                        s["false"].append((g["id"], f["name"], item))
                    elif v != "pass":
                        s["good_unsure"] += 1
    return s


def meets_bars(s):
    return s["bad_caught"] == s["bad_total"] and s["false_fails"] <= s["good_total"] / 20


# ---------------------------------------------------------------- files
def write_manifest():
    CAL.mkdir(parents=True, exist_ok=True)
    (CAL / "manifest.json").write_text(json.dumps({"note": "built by scripts/calibration.py; the bars: every bad frame fails its item, at most 1 false fail per 20 good frames", "groups": groups()},
                                                  ensure_ascii=False, indent=1).replace(SHORTS, "<shorts_repo>") + "\n", encoding="utf-8")


def cut_frame(video, t, out, cfg):
    out.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([cfg["ffmpeg"], "-y", "-v", "error", "-ss", f"{t}", "-i", video, "-frames:v", "1", "-vf", "scale=540:960", str(out)], capture_output=True, text=True)
    if r.returncode != 0 or not out.is_file():
        raise RuntimeError(f"ffmpeg could not cut {video} at {t}: {r.stderr[-200:]}")


def cut_all(cfg, grps=None):
    n = 0
    for g in grps or groups():
        for i, r in enumerate(g["refs"]):
            p = CAL / "refs" / f"{Path(r['video']).stem[:24]}-{int(r['t'] * 10)}.png"
            if not p.is_file():
                cut_frame(r["video"], r["t"], p, cfg)
            r["file"] = str(p)
        for f in g["frames"]:
            p = CAL / "frames" / f"{f['name']}.png"
            if not p.is_file():
                cut_frame(f["video"], f["t"], p, cfg)
                n += 1
    return n


def group_detail(rv):
    """Cost, seconds and every model that answered one group (an item with its own model is asked in its own call, so a group can have more than one)."""
    return {"cost": rv.get("cost"), "seconds": rv.get("seconds"), "models": rv.get("models") or [rv.get("model")]}


def run(only=None, cfg=None):
    import vision_review as vr
    cfg = cfg or envcfg.load()
    grps = [g for g in groups() if not only or g["id"] in only]
    cut_all(cfg, grps)
    answers, cost, t0 = {}, 0.0, time.time()
    detail = {}
    for g in grps:
        ctx = {**g["context"], "film": "calibration", "frames": {f"{f['name']}.png": {"t": f["t"]} for f in g["frames"]}}
        rv = vr.review([CAL / "frames" / f"{f['name']}.png" for f in g["frames"]], g["items"], ctx, [r["file"] for r in g["refs"]], cfg=cfg)
        for x in rv["results"]:
            x["frame"] = x["frame"][:-4] if x["frame"].endswith(".png") else x["frame"]
        answers[g["id"]] = rv["results"]
        cost += rv.get("cost") or 0.0
        detail[g["id"]] = group_detail(rv)
        print(f"{g['id']}: {sum(1 for x in rv['results'] if x['verdict'] == 'fail')} fail of {len(rv['results'])}, cost {rv.get('cost')}", flush=True)
    s = score(grps, answers)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    (CAL / f"results-{stamp}.json").write_text(json.dumps({"score": s, "answers": answers, "detail": detail, "cost": cost}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    lines = [f"# Vision calibration {stamp}", "", f"Bad frames caught {s['bad_caught']}/{s['bad_total']}; false fails {s['false_fails']}/{s['good_total']} good verdicts ({s['good_unsure']} unsure); cost ${cost:.2f}; {time.time() - t0:.0f} s.",
             f"Bars {'MET' if meets_bars(s) else 'NOT met'}: every bad frame fails, at most 1 false fail per 20 good.", ""]
    if s["missed"]:
        lines += ["## Missed (bad frames that did not fail)"] + [f"- {g}: {n} on {i} -> {v}" for g, n, i, v in s["missed"]] + [""]
    if s["false"]:
        lines += ["## False fails (good frames that failed)"] + [f"- {g}: {n} on {i}" for g, n, i in s["false"]] + [""]
    (CAL / "RESULTS.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    return s


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "manifest"
    if cmd == "manifest":
        write_manifest()
        print(f"{sum(len(g['frames']) for g in groups())} frames in {len(groups())} groups -> {CAL / 'manifest.json'}")
    elif cmd == "frames":
        print(f"cut {cut_all(envcfg.load())} new frames")
    elif cmd == "run":
        only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
        sys.exit(0 if meets_bars(run(only)) else 1)
    else:
        sys.exit(f"unknown command {cmd}")
