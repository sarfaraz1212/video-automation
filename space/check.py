"""Automatic checks of a Space film, all numbers: the Scene's code (no browser), then what the drawn frames measure (lib/probe.mjs).
A fault is {"kind": "hard" | "soft", "scene": id, "message": ...}. A hard one stops the film; a soft one is a warning."""
import json
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import make_film  # noqa: E402

PROBE = Path(__file__).resolve().parent / "lib" / "probe.mjs"
BLANK, BLOWN, STILL, SMALL, TOLERANCE = 40, 200, 1.0, 0.03, 0.05      # the limits of reference J
# a planet close-up: the box the whole planet (with rings) stays in (pixels of 1080x1920), its least size in it, the camera's most degrees off the
# planet's centre (farther off, a sphere is drawn egg-shaped), and the share of white pixels that is hard or soft
BOX, FILL, OFF, BURNT = (54, 560, 1026, 1800), 0.55, 6, (0.03, 0.004)
FLIGHT = (30, 270, 1050, 1890)      # the box of a travel leg's planet, where the words are one short line
BANNED = [r"Math\s*\.\s*random", r"\bDate\b", r"\bperformance\b", r"\brequestAnimationFrame\b", r"\bsetTimeout\b", r"\bsetInterval\b", r"\bfetch\b", r"\bXMLHttpRequest\b",
          r"\bimport\s*\(", r"\beval\b", r"\bFunction\s*\(", r"\bdocument\b", r"\bwindow\b", r"\bglobalThis\b", r"\bawait\b"]
TOKEN = re.compile(r"""//[^\n]*|/\*.*?\*/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*\"""", re.S)


def static_errors(code, scene_id, cfg=None):
    """What is wrong with a Scene module before it is ever run, each as a sentence; [] when it may be run. scene_id None: a custom Body module."""
    cfg = cfg or envcfg.load()
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "scene.mjs"
        f.write_text(code, encoding="utf-8")
        r = subprocess.run([cfg["node"], "--check", str(f)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    errs = [] if r.returncode == 0 else ["it is not valid JavaScript: " + " ".join(r.stderr.split("\n")[1:5])[-300:]]
    plain = TOKEN.sub(lambda m: " " if m[0].startswith("/") else m[0], code)        # no comments
    bare = TOKEN.sub(" ", code)                                                     # no comments, no strings
    if scene_id is None:
        if not re.search(r"^\s*export\s+default\b", plain, re.M):
            errs.append("it must be a module with `export default (k) => object`")
    else:
        calls = re.findall(r"(?<![\w.])scene\s*\(\s*(['\"`])(.*?)\1", plain)
        if [c[1] for c in calls] != [scene_id]:
            errs.append(f"it must call scene('{scene_id}', ...) exactly once")
    imports = re.findall(r"^\s*(?:import|export)\b[^;\n]*?\bfrom\s*['\"]([^'\"]*)['\"]|^\s*import\s*['\"]([^'\"]*)['\"]", plain, re.M)
    allowed = None if scene_id is None else "../lib/director.js"
    errs += [f"it may import {'only ' + allowed if allowed else 'nothing'}, not {a or b}" for a, b in imports if (a or b) != allowed]
    errs += [f"it may not use {m[0].strip()}" for p in BANNED if (m := re.search(p, bare))]
    return errs


def probe(project, start, end, cfg=None, samples=12):
    """What lib/probe.mjs measures of the project between two film times."""
    cfg = cfg or envcfg.load()
    puppeteer = Path(cfg["hyperframes"]).parents[2] / "puppeteer-core/lib/puppeteer/puppeteer-core.js"
    try:
        r = subprocess.run([cfg["node"], str(PROBE), str(puppeteer), cfg["chrome"], str(project), str(start), str(end), str(samples)],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", env=envcfg.child_env(cfg), timeout=600)
        return json.loads(r.stdout)
    except subprocess.TimeoutExpired:
        return {"errors": ["the probe did not finish in 600 s"], "sentences": [], "differ": []}
    except ValueError:
        return {"errors": ["the probe printed no result: " + (r.stderr or r.stdout)[-400:]], "sentences": [], "differ": []}


def judge(result, timeline, km=None):
    """The faults of a probed film or Scene. km: {body id: real mean radius in km}."""
    km, faults = km or {}, []
    scenes = {s["id"]: s for s in timeline["scenes"]}

    def fault(scene, message, kind="hard"):
        f = {"kind": kind, "scene": scene, "message": f"scene {scene}: {message}"}
        if f not in faults:
            faults.append(f)

    for e in result["errors"]:
        named = re.search(r"scene (sc-[\w-]+): (.*)", e, re.S)
        sid, said = named.groups() if named else (", ".join(scenes), e)
        fault(sid, said.split("\n")[0])
    for t in result.get("differ", []):
        sid = [s["id"] for s in scenes.values() if s["start"] <= t][-1]
        fault(sid, "the same time draws a different picture: something depends on earlier frames or on chance")
    if not result["errors"] and (result.get("sameInAnyOrder") is not True or len(result["sentences"]) != sum(len(s["sentences"]) for s in scenes.values())):
        if not result.get("differ"):
            fault(", ".join(scenes), "the probe did not measure every sentence")
    for m in result["sentences"]:
        s, sid, at = scenes[m["scene"]], m["scene"], f"during {m['sentence']}"
        bodies = m["bodies"]
        if m["bright"] - m["dark"] < BLANK:
            fault(sid, f"the picture is blank {at}")
        b = bodies.get(s["subject"])
        if not b:
            fault(sid, f"the subject {s['subject']} is not drawn: no body is registered under that id")
        else:
            dx, dy = max(0, -b["x"], b["x"] - 1), max(0, -b["y"], b["y"] - 1) * 1920 / 1080
            if not b["front"] or math.hypot(dx, dy) > b["r"]:
                fault(sid, f"the subject {s['subject']} is outside the frame {at}")
            elif b["r"] < SMALL:
                fault(sid, f"the subject {s['subject']} is too small to see {at}: radius {b['r']:.3f} of the width, at least {SMALL}")
        if s["scale"] in ("sizes", "true"):
            known = [i for i in bodies if km.get(i)]
            for i, a in enumerate(known):
                for c in known[i + 1:]:
                    drawn, real = bodies[a]["radius"] / bodies[c]["radius"], km[a] / km[c]
                    if abs(drawn / real - 1) > TOLERANCE:
                        fault(sid, f"the sizes are not to scale: {a} is drawn {drawn:.3f} times as wide as {c}, really {real:.3f}")
        if s["scale"] == "true":
            for d in s.get("distances", []):
                a, c = bodies.get(d["a"]), bodies.get(d["b"])
                ref = next((i for i in (d["a"], d["b"]) if km.get(i) and bodies.get(i)), None)
                if not (a and c and ref):
                    fault(sid, f"the distance from {d['a']} to {d['b']} cannot be measured: both must be drawn")
                    continue
                drawn, real = math.dist(a["at"], c["at"]) / bodies[ref]["radius"], d["km"] / km[ref]
                if abs(drawn / real - 1) > TOLERANCE:
                    fault(sid, f"the distance from {d['a']} to {d['b']} is {drawn:.2f} radii of {ref}, really {real:.2f}")
        if m.get("clipped", 0) > BURNT[1]:
            fault(sid, f"part of the picture is burnt to white {at}: {m['clipped']:.1%} of it", "hard" if m["clipped"] > BURNT[0] else "soft")
        if m["mean"] > BLOWN:
            fault(sid, f"the picture is blown out {at}: mean brightness {m['mean']:.0f}", "soft")
        if m["motion"] < STILL:
            fault(sid, f"the picture hardly moves {at}: motion {m['motion']:.2f}", "soft")
    for f in result.get("framing", []):
        _framed(f, scenes[f["scene"]], result["sentences"], fault)
    for j in result.get("jumps", []):
        fault(j["scene"], f"the camera jumps at {j['t']:.1f} s of the film: move it smoothly")
    return faults


def _framed(f, s, sentences, fault):
    """One Scene's planet as the probe's framing() measured it, every tenth of a second."""
    sid, planet, close = s["id"], s["subject"], s.get("close")
    box = BOX if close else FLIGHT
    outline = f"at {f['at']:.1f} s its outline runs from x {f['x0']:.0f} to {f['x1']:.0f}, y {f['y0']:.0f} to {f['y1']:.0f}"
    if f["behind"] or f["x0"] < box[0] or f["y0"] < box[1] or f["x1"] > box[2] or f["y1"] > box[3]:
        fault(sid, f"the whole planet {planet}, rings included, must stay inside x {box[0]} to {box[2]}, y {box[1]} to {box[3]}: {outline}; film it with k.shot",
              "hard" if close else "soft")
    if not close:
        return
    words = max((m.get("textBottom", 0) for m in sentences if m["scene"] == sid), default=0)
    if words + 16 > f["y0"] >= box[1]:
        fault(sid, f"the words reach down to y {words:.0f} and lie over {planet}, which starts at y {f['y0']:.0f}: give its k.shot keys a larger `at`")
    if f["fill"] < FILL:
        fault(sid, f"{planet} is too small in a close-up: it fills {f['fill']:.0%} of the frame's free room, at least {FILL:.0%}; use size 0.7 to 1")
    if f["off"] > OFF:
        fault(sid, f"the camera looks {f['off']:.0f} degrees past {planet}'s centre, so it is drawn egg-shaped: film it with k.shot")
    if f["night"] > 0.5:
        fault(sid, f"{planet} is mostly seen from its night side: keep the sunlight 30 to 80 degrees from the camera unless the words are about night", "soft")


def film_check(project, timeline, km=None, cfg=None, runner=make_film.run_cmd):
    """The whole built film: the probe, then `hyperframes check`. Returns {ok, faults, errors, probe}; ok is False for a hard fault or a HyperFrames error."""
    cfg = cfg or envcfg.load()
    result = probe(project, 0, timeline["duration"], cfg, samples=max(12, 3 * len(timeline["scenes"])))
    faults = judge(result, timeline, km)
    _, out = runner([cfg["node"], cfg["hyperframes"], "check", project, "--json", "--browser-gpu"], cwd=str(project), env=envcfg.child_env(cfg))
    try:
        report, _ = json.JSONDecoder().raw_decode(out[out.index("{"):])
        errors = make_film.check_findings(report)[0]
    except ValueError:
        errors = [{"code": "no_report", "message": "hyperframes check printed no JSON: " + out[-300:]}]
    return {"ok": not errors and not any(f["kind"] == "hard" for f in faults), "faults": faults, "errors": errors, "probe": result}
