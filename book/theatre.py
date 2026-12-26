"""The shadow-puppet theatre as a HyperFrames project: a dark wooden stage front with a title plaque and lanterns, a backlit cloth screen, and on it the puppets and props of
each Scene (book/stage.py), acting out what the narration says when it says it. The word being spoken is shown alone, in gold, on the plaque under the screen; the
opening hook is shown on the title plaque while it is spoken. Returns the project's files as {path: text}, like builder.build. Book-only.

Layers, back to front: the lit cloth (z 0), the Scenes (z 1, clipped to the screen window), the wooden front with its window (z 2), the plaque texts (z 3).
"""
import json

from . import captions, puppet_art as art, stage
from .builder import FADE, GSAP, LEAD, _esc, _spoken, r3

WIN = (art.SX0, art.SY0, art.SX1 - art.SX0, art.SY1 - art.SY0)        # the screen window: x, y, width, height
GOLD_TEXT = "#f6d26b"
DEVANAGARI = "assets/fonts/NotoSansDevanagari.ttf"


def _defs():
    return (art.pattern_defs()
            + '<radialGradient id="lit" cx="50%" cy="46%" r="72%"><stop offset="0" stop-color="#fff3c4"/><stop offset="0.55" stop-color="#f0c968"/><stop offset="1" stop-color="#b8782c"/></radialGradient>'
            + '<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb347" stop-opacity="0.95"/><stop offset="1" stop-color="#ff7b2a" stop-opacity="0"/></radialGradient>'
            + '<filter id="cloth"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.5" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.12  0 0 0 0.5 -0.12"/></filter>'
            + '<pattern id="key" width="44" height="30" patternUnits="userSpaceOnUse"><path d="M3 27 V3 H41 V21 H15 V11 H31" fill="none" stroke="#1f8a82" stroke-width="5" stroke-linejoin="miter"/></pattern>'
            + '<pattern id="grain" width="120" height="14" patternUnits="userSpaceOnUse"><path d="M0 4 H120 M0 10 H120" stroke="#4a2a18" stroke-opacity="0.5" stroke-width="2"/></pattern>'
            + f'<clipPath id="win"><rect x="{WIN[0]}" y="{WIN[1]}" width="{WIN[2]}" height="{WIN[3]}"/></clipPath>')


def _lantern(i, x):
    return (f'<g id="lantern{i}"><rect x="{x - 3}" y="330" width="6" height="40" fill="{art.INK}"/>'
            f'<ellipse cx="{x}" cy="440" rx="120" ry="120" fill="url(#glow)" opacity="0.85"/>'
            f'<ellipse cx="{x}" cy="440" rx="46" ry="58" fill="#c8362b" stroke="{art.INK}" stroke-width="5"/><ellipse cx="{x}" cy="440" rx="46" ry="58" fill="url(#pat-lattice)"/>'
            f'<rect x="{x - 22}" y="372" width="44" height="14" rx="4" fill="{art.GOLD}" stroke="{art.INK}" stroke-width="3"/>'
            f'<rect x="{x - 22}" y="494" width="44" height="14" rx="4" fill="{art.GOLD}" stroke="{art.INK}" stroke-width="3"/>'
            f'<path d="M{x} 508 L{x} 560 M{x - 8} 560 L{x} 600 L{x + 8} 560" stroke="#c8362b" stroke-width="6" stroke-linecap="round" fill="none"/></g>')


def _front():
    x, y, w, h = WIN
    return (f'<svg id="front" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">'
            f'<path fill-rule="evenodd" d="M0 0 H1080 V1920 H0 Z M{x} {y} H{x + w} V{y + h} H{x} Z" fill="#2b1810"/>'
            f'<path fill-rule="evenodd" d="M0 0 H1080 V1920 H0 Z M{x} {y} H{x + w} V{y + h} H{x} Z" fill="url(#grain)"/>'
            f'<rect x="0" y="262" width="1080" height="68" fill="#3a2013"/><rect x="0" y="262" width="1080" height="68" fill="url(#key)" opacity="0.35"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{art.GOLD}" stroke-width="7"/>'
            f'<rect x="{x}" y="{art.FLOOR}" width="{w}" height="{y + h - art.FLOOR}" fill="#7a1519"/><rect x="{x}" y="{art.FLOOR + 14}" width="{w}" height="{y + h - art.FLOOR - 28}" fill="url(#key)"/>'
            f'<rect x="{x}" y="{art.FLOOR}" width="{w}" height="6" fill="{art.GOLD}"/>'
            f'<rect x="150" y="70" width="780" height="190" rx="16" fill="#7a1519" stroke="{art.GOLD}" stroke-width="7"/>'
            f'<rect x="164" y="84" width="752" height="162" rx="10" fill="none" stroke="{art.GOLD}" stroke-opacity="0.7" stroke-width="2.5"/>'
            f'<rect x="90" y="1490" width="900" height="230" rx="22" fill="#7a1519" stroke="{art.GOLD}" stroke-width="7"/>'
            f'<rect x="106" y="1506" width="868" height="198" rx="14" fill="none" stroke="{art.GOLD}" stroke-opacity="0.7" stroke-width="2.5"/>'
            f'<rect x="0" y="1780" width="1080" height="140" fill="#3a2013"/><rect x="0" y="1780" width="1080" height="140" fill="url(#key)" opacity="0.3"/>'
            + _lantern(0, 130) + _lantern(1, 950) + "</svg>")


def _spoken_by_segment(segs):
    out = {}
    for seg in segs:
        a, b = seg.get("speech") or (seg["start"], seg["end"])
        out[seg["id"]] = [(w, r3(LEAD + s), r3(LEAD + e)) for w, s, e in captions.times(seg["text"], a, b)]
    return out


def build(style, take, tl):
    """tl: the timeline of a Chapter video (scenes with a `stage`); take: the narration take."""
    from .styles import STYLES
    S = STYLES[style]
    segs = take["segments"]
    total, scenes = tl["duration"], tl["scenes"]
    by_seg = _spoken_by_segment(segs)
    spoken = _spoken(segs)
    divs, setup, js = [], [], []
    for i, sc in enumerate(scenes):
        n, sid, t0, t1 = i + 1, sc["id"], sc["start"], sc["end"]
        shown = t1 - t0 + (FADE if i < len(scenes) - 1 else 0)
        local = [(w, r3(a - t0)) for w, a, _ in by_seg.get(sc["segment"], [])]
        body, st_setup, lines = stage.scene(n, sc["stage"], local, t1 - t0)
        divs.append(f'<div id="{sid}" class="clip scene" data-start="{r3(t0)}" data-duration="{r3(shown)}" data-track-index="1" data-track-kind="graphics">'
                    f'<svg id="{sid}-in" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg"><g clip-path="url(#win)"><g id="{sid}-cam">{body}</g></g></svg></div>')
        setup += st_setup
        pan = {"pan-left": 18, "pan-right": -18}.get(sc.get("camera"), 0)
        scale = {"pull": (1.07, 1.0), "push": (1.0, 1.07)}.get(sc.get("camera"), (1.0, 1.04))
        js.append(f"const st{n} = gsap.timeline();")
        js += lines
        js.append(f"tl.add(st{n}, {r3(t0)});")
        js.append(f'tl.fromTo("#{sid}-cam",{{scale:{scale[0]},x:0}},{{scale:{scale[1]},x:{pan},svgOrigin:"540 860",duration:{r3(shown)},ease:"none"}},{r3(t0)});')
        if i:
            js.append(f'tl.from("#{sid}-in",{{opacity:0,duration:{FADE},ease:"none"}},{r3(t0)});')
    words = []
    for k, (w, a, b) in enumerate(spoken):
        words.append(f'<div id="w{k}" class="clip word" data-start="{a}" data-duration="{r3(b - a)}" data-track-index="3" data-track-kind="captions"><span>{_esc(w)}</span></div>')
        js.append(f'tl.from("#w{k} span",{{opacity:0,scale:0.7,duration:0.12,ease:"back.out(2.2)"}},{a});')
    head = ""
    if segs:
        h1 = r3(LEAD + (segs[0].get("speech") or [0, segs[0]["end"]])[1] + 0.25)
        head = (f'<div id="hook" class="clip plaque" data-start="{LEAD}" data-duration="{r3(h1 - LEAD)}" data-track-index="4" data-track-kind="graphics"><span>{_esc(captions.hook(segs[0]["text"]))}</span></div>')
        js.append(f'tl.from("#hook span",{{opacity:0,y:-30,duration:0.5,ease:"power3.out"}},{LEAD});')
        if tl.get("title") and total - h1 > 0.5:
            head += (f'<div id="title" class="clip plaque small" data-start="{h1}" data-duration="{r3(total - h1)}" data-track-index="4" data-track-kind="graphics"><span>{_esc(tl["title"])}</span></div>')
            js.append(f'tl.from("#title span",{{opacity:0,duration:0.5,ease:"none"}},{h1});')
    js.append(f'tl.to("#light",{{opacity:0.5,duration:1.1,ease:"sine.inOut",yoyo:true,repeat:{max(1, int(total / 1.1))}}},0);')
    for i in (0, 1):
        js.append(f'tl.to("#lantern{i}",{{rotation:{3 if i else -3},duration:1.6,ease:"sine.inOut",yoyo:true,repeat:{max(1, int(total / 1.6))},transformOrigin:"50% 0%"}},0);')
    hindi = take.get("language") == "Hindi"
    font = '"Noto Sans Devanagari", "EB Garamond", serif' if hindi else '"EB Garamond", serif'      # the Devanagari file is added to the project by book/render.py
    face = f'@font-face {{ font-family: "Noto Sans Devanagari"; src: url("{DEVANAGARI}"); font-weight: 100 900; }}' if hindi else ""
    cx, cy, cw, ch = WIN
    html = f"""<!doctype html>
<html lang="{"hi" if hindi else "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="{GSAP}"></script>
<style>
{face}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #2b1810; }}
#root {{ width: 1080px; height: 1920px; position: relative; overflow: hidden; }}
#root > svg, .scene {{ position: absolute; left: 0; top: 0; }}
#back {{ z-index: 0; }} .scene {{ z-index: 1; inset: 0; overflow: hidden; }} #front {{ z-index: 2; }}
.scene svg {{ position: absolute; left: 0; top: 0; }}
.word {{ position: absolute; z-index: 3; left: 90px; width: 900px; top: 1490px; height: 230px; display: flex; align-items: center; justify-content: center; text-align: center;
  font-family: {font}; font-size: 132px; line-height: 1.1; font-weight: 800; color: {GOLD_TEXT}; text-shadow: 0 4px 0 #3a0c0e; }}
.plaque {{ position: absolute; z-index: 3; left: 170px; width: 740px; top: 84px; height: 162px; display: flex; align-items: center; justify-content: center; text-align: center;
  font-family: {font}; font-size: 60px; line-height: 1.16; font-weight: 800; color: {GOLD_TEXT}; text-shadow: 0 3px 0 #3a0c0e; }}
.plaque.small {{ font-size: 50px; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1080" data-height="1920">
<svg id="back" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg"><defs>{_defs()}</defs>
<rect x="0" y="0" width="1080" height="1920" fill="#2b1810"/><rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" fill="url(#lit)"/>
<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" filter="url(#cloth)" opacity="0.55" style="mix-blend-mode:multiply"/>
<rect id="light" x="{cx}" y="{cy}" width="{cw}" height="{ch}" fill="#ffd27a" opacity="0.12" style="mix-blend-mode:screen"/></svg>
{chr(10).join(divs)}
{_front()}
{head}
{chr(10).join(words)}
<audio id="vo" class="clip" src="assets/voice/take.wav" data-start="{LEAD}" data-duration="{take["duration"]}" data-track-index="2"></audio>
</div>
<script>
window.__timelines = window.__timelines || {{}};
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(setup)}
{chr(10).join(js)}
window.__timelines["main"] = tl;
</script>
</body>
</html>
"""
    scenes_json = [{k: v for k, v in sc.items() if k != "instructions" or v} for sc in scenes]
    meta = {"id": f"book-{style}", "name": f"book-{style}", "createdAt": "2026-12-15T00:00:00.000Z"}
    return {"index.html": html,
            "timeline.json": json.dumps({"style": style, "duration": total, "scenes": scenes_json}, indent=2, ensure_ascii=False),
            "hyperframes.json": json.dumps({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json", "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2),
            "meta.json": json.dumps(meta, indent=2), "package.json": json.dumps({"name": f"book-{style}", "private": True, "type": "module"}, indent=2),
            "timing.json": json.dumps({"TOTAL": total, "ORDER": [sc["id"] for sc in scenes], "OFF": {sc["id"]: r3(sc["start"]) for sc in scenes}}),
            "build-data.json": json.dumps({"scenes": [{"id": sc["id"], "shots": []} for sc in scenes]})}
