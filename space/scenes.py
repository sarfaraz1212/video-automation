"""The Scene writer: one Sonnet call per Scene and per custom Body, each reply checked and, when it fails, sent back with its faults.
`ask(prompt) -> text` is the model; a Scene or Body whose inputs have not changed is not asked for again."""
import hashlib
import json
import re
from pathlib import Path

from . import briefs, builder, check

HERE = Path(__file__).resolve().parent
EXAMPLE = HERE / "fixtures" / "testcard" / "scenes" / "sc-00000002.js"
TURNTABLE = "sc-00000000"
# what a planet close-up may not do: its camera is k.shot's (reading k.camera is fine)
MOVES_CAMERA = (r"\bk\.view\(|\bk\.camera\.(lookAt|setViewOffset|translate\w*|rotate\w*)\s*\(|\bk\.camera\.(position|quaternion|rotation|up)\.(set\w*|copy|add\w*|sub\w*|lerp\w*|slerp\w*|multiply\w*|apply\w*)\s*\(|"
                r"\bk\.camera\.(position|rotation|fov|zoom)(\.[xyzw])?\s*[-+*/]?=(?!=)")
JOIN = {"saturn": "az 0, el 19.3, size 0.8", "uranus": "az 40.9, el 8.6, size 0.8", "other": "az 0, el 0, size 0.62"}      # as lib/frame.js: where a travel leg leaves the camera
# Where the named places are on the pictures of space/assets (latitude, longitude east), for k.over.
PLACES = {"jupiter": "the Great Red Spot is at lat -19, lon -49",
          "mars": "Valles Marineris runs from lat -6, lon -95 to lat -13, lon -45 (middle: -10, -72); Olympus Mons is at lat 19, lon -134",
          "earth": "India is at lat 22, lon 80; the middle of the Pacific at lat 0, lon -150",
          "saturn": "with the tilt as built, k.shot at az 0, el 0 is exactly in the ring plane: the rings are a line"}
RINGED = {"saturn": "its rings are seen well from el 20 to 40",
          "uranus": "it lies on its side: its rings are seen well from az 30 to 60 (or 120 to 150); from az 0 they are a line"}


def api_text():
    return (HERE / "lib" / "API.md").read_text(encoding="utf-8")


def _sha(*parts):
    return hashlib.sha256(json.dumps(parts, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def _json(path):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _write(path, text):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(text.encode("utf-8"))


def ask_code(ask, prompt, run_checks, tries=3):
    """(code, attempts, warnings). `run_checks(code)` gives (hard faults, soft faults) as sentences. A faulty reply is asked for again with its code and
    faults; after `tries` a hard fault raises ValueError, and a reply with only soft faults is kept."""
    text, kept, hard, soft = prompt, None, [], []
    for n in range(1, tries + 1):
        reply = ask(text)
        blocks = re.findall(r"```(?:js|javascript)?[ \t]*\r?\n(.*?)```", reply, re.S)
        code = blocks[0] if len(blocks) == 1 else reply
        hard, soft = run_checks(code) if len(blocks) == 1 else (["the reply must hold exactly one ```js block"], [])
        if not hard:
            if not soft:
                return code, n, []
            kept = code, n, soft
        text = f"{prompt}\n\nYour previous code was rejected for these reasons:\n- " + "\n- ".join(hard + soft) + f"\n\nThe previous code:\n```js\n{code}\n```\nReply with the complete corrected module."
    if kept:
        return kept
    raise ValueError(f"still faulty after {tries} tries: " + "; ".join(hard + soft))


def _split(faults):
    return [f["message"] for f in faults if f["kind"] == "hard"], [f["message"] for f in faults if f["kind"] != "hard"]


def _try_out(work, tl, code, assets, km, cfg, probe):
    """A project that holds only this one Scene, with its real film times, probed and judged."""
    scene = tl["scenes"][0]
    _write(work / "scenes" / f"{scene['id']}.js", code)
    project = builder.build(work, tl, work / "scenes", assets, voice=assets["voice"])
    result = probe(project, scene["start"], scene["end"], cfg)
    return _split(check.judge(result, tl, km)), result


def body_line(body_id, plan_bodies, assets):
    """What the writer is told about one body: what it is and the call that makes it."""
    if body_id == "ship":
        return "- ship: the film's spaceship. Fly it with k.chase(path), which makes it, registers it and owns the camera; you only choose the path."
    body = plan_bodies[body_id]
    entry = assets["catalogue"].get(body_id, {})
    radius = entry.get("radius_km") or (body.get("size_km") or 0) / 2
    size = f"; radius_km {radius}" if radius else ""
    if body_id in assets["custom"]:
        first = Path(assets["custom"][body_id]).read_text(encoding="utf-8").split("\n")[0].lstrip("/ *")
        return (f"- {body_id}: a Body made for this film: {body.get('build') or first}. Make it with k.custom('{body_id}', {{ size }}), size being its longest side in your units; "
                f"its front points along +x, its top along +y. It registers itself{size}.")
    if body_id == "sun":
        return f"- sun: the Sun. Make it with k.star('sun', {{ radius }}); it lights the Scene from where it stands. {body.get('options') or ''}{size}"
    if entry.get("kind") == "model":
        return f"- {body_id}: {entry['what']}. Make it with k.model('{body_id}', {{ size }}); give it light from near the camera{size}."
    if entry:
        extra = f" Then k.rings('{body_id}'); {RINGED[body_id]}." if body_id in RINGED else ""
        if body_id in PLACES:
            extra += f" On it, {PLACES[body_id]}."
        return f"- {body_id}: {entry['what']}. Make it with k.planet('{body_id}', {{ radius }}){size}.{extra}"
    kind = body["builder"]
    call = f"k.body('{body_id}', k.{kind}({{ ... }}), radius)" if kind in ("belt", "orbit") else f"k.{kind}('{body_id}', {{ ... }})"
    return f"- {body_id}: {kind}. Make it with {call}. {body.get('options') or ''}"


def _neighbour(tl, i):
    if not 0 <= i < len(tl["scenes"]):
        return "none"
    s = tl["scenes"][i]
    return json.dumps({"set": s["set"], "camera": s["camera"], "beats": [n["beat"] for n in s["sentences"]]}, ensure_ascii=False)


def travel_code(s):
    return f"""import {{ scene }} from '../lib/director.js';
scene('{s['id']}', (k) => {{
  const go = k.cruise('{s['subject']}');
  return {{ update(t) {{ go(t / k.duration, t); }} }};
}});
"""


def joins(tl, i):
    """What a planet close-up is told: how to film it, and where the travel flights before and after leave the camera."""
    s = tl["scenes"][i]
    if not s.get("close"):
        return ""
    out = [briefs.CLOSE]
    if s.get("arrive"):
        out.append(f"ARRIVAL: a travel flight hands over to this Scene in one unbroken shot. At t = 0 the picture is exactly as the flight left it: {s['subject']} with radius 1 at [0, 0, 0], "
                   f"its rotation.y 0 and its tilt as built, k.sunlight() with its defaults, k.stars(), and nothing else in view (other things fade or grow in later). "
                   f"The program puts the first key of k.shot (t = 0) there itself ({JOIN.get(s['subject'], JOIN['other'])}), and your path starts from rest: give the next key at least 2 seconds later. "
                   f"The light may turn afterwards, gently.")
    else:
        out.append("THE FIRST FRAME: no flight comes before. The planet is whole, large (size at least 0.8) and lit in the first frame, and the camera moves from t = 0.")
    if i + 1 < len(tl["scenes"]) and tl["scenes"][i + 1]["purpose"] == "travel":
        out.append("DEPARTURE: a short dip to black follows, then a travel flight. End on the planet.")
    return "\n".join(out)


def scene_prompt(tl, i, plan_bodies, assets):
    s = tl["scenes"][i]
    mine = {k: s[k] for k in ("id", "purpose", "scale", "distances", "subject", "bodies", "set", "camera", "start", "end")}
    mine["sentences"] = [{"n": n, "text": x["text"], "start": x["start"], "end": x["end"], "beat": x["beat"], "label": x["label"]} for n, x in enumerate(s["sentences"])]
    return briefs.fill(briefs.SCENE, API=api_text(), EXAMPLE=EXAMPLE.read_text(encoding="utf-8"), LOOK=json.dumps(tl["look"], ensure_ascii=False),
                       BEFORE=_neighbour(tl, i - 1), AFTER=_neighbour(tl, i + 1), SCENE=json.dumps(mine, ensure_ascii=False, indent=1),
                       JOINS=joins(tl, i), BODIES="\n".join(body_line(b, plan_bodies, assets) for b in s["bodies"]))


def scene_key(tl, i, plan_bodies, assets):
    near = [{k: tl["scenes"][j][k] for k in ("set", "camera")} if 0 <= j < len(tl["scenes"]) else None for j in (i - 1, i + 1)]
    s = tl["scenes"][i]
    mine = [(plan_bodies[b], assets["catalogue"].get(b), Path(assets["custom"][b]).read_text(encoding="utf-8") if b in assets["custom"] else None) for b in s["bodies"]]
    return _sha(s, near, tl["look"], mine, api_text(), briefs.SCENE)


def checker(folder, tl, i, assets, km, cfg, probe, seen):
    """What `ask_code` asks of Scene i's code: the static rules, then a probe of this Scene alone. seen[code] keeps what the probe measured."""
    s = tl["scenes"][i]

    def run_checks(code):
        static = check.static_errors(code, s["id"], cfg)
        if s.get("close"):
            if re.search(r"\bk\.(chase|cruise|ship)\(|\bk\.custom\(\s*['\"]ship", code):
                static.append("a planet close-up has no spaceship: move the camera round the planet with k.shot")
            if not re.search(r"\bk\.(shot|frame)\(", code) or re.search(MOVES_CAMERA, code):
                static.append("a planet close-up is filmed only with k.shot (or k.frame), which keeps the whole planet in the frame: do not use k.view and do not move or aim k.camera yourself")
        if static:
            return static, []
        faults, seen[code] = _try_out(Path(folder) / "try" / s["id"], {**tl, "scenes": [s]}, code, assets, km, cfg, probe)
        return faults

    return run_checks


def write_scene(folder, tl, i, plan_bodies, assets, km, ask, cfg, probe=check.probe):
    """scenes/<id>.js and .json of Scene i. assets: {"catalogue", "custom", "voice": path of take.wav}. Returns the .json's content."""
    folder, s = Path(folder), tl["scenes"][i]
    js, record = folder / "scenes" / f"{s['id']}.js", folder / "scenes" / f"{s['id']}.json"
    if s["purpose"] == "travel":      # the program writes it: no model call
        result = {"ok": True, "attempts": 0, "warnings": []}
        _write(js, travel_code(s))
        _write(record, json.dumps(result, ensure_ascii=False, indent=1))
        return result
    key, old = scene_key(tl, i, plan_bodies, assets), _json(record)
    if old.get("key") == key and old.get("ok") and js.is_file():
        return old
    seen = {}
    run_checks = checker(folder, tl, i, assets, km, cfg, probe, seen)
    record.unlink(missing_ok=True)
    code, attempts, warnings = ask_code(ask, scene_prompt(tl, i, plan_bodies, assets), run_checks)
    _write(js, code)
    result = {"key": key, "ok": True, "attempts": attempts, "warnings": warnings, "probe": seen.get(code)}
    _write(record, json.dumps(result, ensure_ascii=False, indent=1))
    return result


def turntable(body_id):
    """A 4 second Scene with the camera circling the Body, the light going round with it."""
    return f"""import {{ scene }} from '../lib/director.js';
scene('{TURNTABLE}', (k) => {{
  k.stars();
  const sun = k.sunlight();
  k.custom('{body_id}', {{ size: 2 }});
  return {{
    update(t) {{
      const a = (t * Math.PI) / 2;
      k.camera.position.set(7 * Math.sin(a), 2, 7 * Math.cos(a));
      k.camera.lookAt(0, 0, 0);
      sun.position.set(7 * Math.sin(a + 0.7), 3, 7 * Math.cos(a + 0.7));
    }},
  }};
}});
"""


def write_body(folder, body_id, build, look, assets, ask, cfg, probe=check.probe):
    """bodies/<id>.js: the custom Body every Scene of the film shares, checked on a turntable."""
    folder = Path(folder)
    js, record = folder / "bodies" / f"{body_id}.js", folder / "bodies" / f"{body_id}.json"
    key = _sha(build, look, api_text(), briefs.BODY)
    old = _json(record)
    if old.get("key") == key and old.get("ok") and js.is_file():
        return old
    tl = {"workspace": "space", "duration": 4, "title": body_id, "silent": True, "language": "English", "look": look, "scenes": [
        {"id": TURNTABLE, "order": 1, "start": 0, "end": 4, "duration": 4, "purpose": "point", "scale": "single", "distances": [], "subject": body_id, "bodies": [body_id],
         "transition": "cut", "tags": [], "sentences": [{"id": "s01", "text": "", "start": 0.2, "end": 3.8, "speech": [0.2, 3.8], "label": None}]}]}

    def run_checks(code):
        static = check.static_errors(code, None, cfg)
        if static:
            return static, []
        work = folder / "try" / f"body-{body_id}"
        _write(work / "bodies" / f"{body_id}.js", code)
        its = {**assets, "custom": {body_id: work / "bodies" / f"{body_id}.js"}}
        return _try_out(work, tl, turntable(body_id), its, {}, cfg, probe)[0]

    record.unlink(missing_ok=True)
    prompt = briefs.fill(briefs.BODY, API=api_text(), LOOK=json.dumps(look, ensure_ascii=False), BUILD=build)
    code, attempts, warnings = ask_code(ask, prompt, run_checks)
    _write(js, code)
    result = {"key": key, "ok": True, "attempts": attempts, "warnings": warnings}
    _write(record, json.dumps(result, ensure_ascii=False, indent=1))
    return result
