"""Builds a Book Animation Style clip as a HyperFrames project: one index.html, four Scenes drawn from book/art.py in one of the six styles of book/styles.py,
captions and the narration take. Returns the project's files as {path: text}; render.py writes and renders them. Book-only: knows nothing of any other Workspace.

Timing comes from the take (book/voice.py: segments with start/end in seconds, no gaps to fill). Scene n starts when segment n starts (Scene 1 at 0); the old Scene stays
FADE seconds under the new one while the style's transition (slide, wipe or fade) brings the new one in. Nothing is random, nothing is fetched.
"""
import json

from . import art
from .styles import STYLES

LEAD, TAIL, FADE = 0.4, 0.8, 0.35
KINDS = ("idea", "map", "city", "share")
GSAP = "https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"
SHOULDER = {"transformOrigin": "50% 0%"}


def r3(v):
    return round(v, 3)


def _at(x, y, inner, scale=1.0, flip=False):
    sx = -scale if flip else scale
    return f'<g transform="translate({x} {y}) scale({sx} {scale})">{inner}</g>'


def _walk(js, cid, t0, dur, step=0.45, swing=22):
    """Legs and arms swing while a character moves for `dur` seconds."""
    n = max(1, int(dur / step))
    for k in range(n):
        s = 1 if k % 2 == 0 else -1
        t = t0 + k * step
        js.append(f'tl.to("#{cid}-legL",{{rotation:{s * swing},duration:{step},ease:"sine.inOut",transformOrigin:"50% 0%"}},{r3(t)});'
                  f'tl.to("#{cid}-legR",{{rotation:{-s * swing},duration:{step},ease:"sine.inOut",transformOrigin:"50% 0%"}},{r3(t)});'
                  f'tl.to("#{cid}-armL",{{rotation:{-s * 18},duration:{step},ease:"sine.inOut",transformOrigin:"50% 0%"}},{r3(t)});')


def _life(js, cid, t0, dur):
    """Idle: a nod and a blink so a standing person is never frozen."""
    js.append(f'tl.to("#{cid}-head",{{rotation:4,duration:0.9,ease:"sine.inOut",yoyo:true,repeat:{max(1, int(dur / 1.8))},svgOrigin:"0 -350"}},{r3(t0 + 0.2)});')
    for b in (1.1, 3.0):
        if b + 0.2 < dur:
            js.append(f'tl.to("#{cid}-eyes",{{scaleY:0.1,duration:0.08,yoyo:true,repeat:1,transformOrigin:"50% 50%"}},{r3(t0 + b)});')


# ---------------------------------------------------------------- the four scenes: (svg of the art, GSAP lines)
def scene_idea(S, n, t0, dur):
    a, bub, bulb, tw = f"s{n}a", f"s{n}bub", f"s{n}bulb", f"s{n}tw"
    p, e = S["pal"], S["ease"]
    svg = (_at(380, 1330, art.character(S, a, skin=1, hair=0, cloth=0, glasses=True), 1.05)
           + f'<g id="{bub}"><ellipse cx="700" cy="760" rx="210" ry="150" fill="{p["paper"]}"{art.ink(S)}/>'
             f'<circle cx="560" cy="920" r="26" fill="{p["paper"]}"{art.ink(S)}/><circle cx="500" cy="990" r="16" fill="{p["paper"]}"{art.ink(S)}/></g>'
           + art.tower(S, tw, 700, 840) + art.bulb(S, bulb, 700, 430))
    js = [f'tl.from("#{bub}",{{scale:0,svgOrigin:"560 920",duration:0.6,ease:"back.out(1.6)"}},{r3(t0 + 0.5)});',
          f'tl.from("#{tw}-in",{{scaleY:0,svgOrigin:"700 840",duration:1.4,ease:"{e}"}},{r3(t0 + 1.2)});',
          f'tl.from("#{bulb}",{{scale:0,svgOrigin:"700 460",duration:0.7,ease:"elastic.out(1,0.5)"}},{r3(t0 + 2.4)});',
          f'tl.to("#{bulb}-rays",{{rotation:90,duration:{max(1.0, dur - 2.6):.2f},ease:"none",transformOrigin:"0 -34"}},{r3(t0 + 2.4)});',
          f'tl.to("#{a}-armR",{{rotation:-150,duration:0.8,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 2.0)});']
    _life(js, a, t0, dur)
    return svg, js


def scene_map(S, n, t0, dur):
    a, b, m = f"s{n}a", f"s{n}b", f"s{n}map"
    e = S["ease"]
    crowd = [(f"s{n}c{i}", 1380 + i * 120, 1290 + (i % 2) * 40) for i in range(3)]
    svg = (art.paper_map(S, m, 330, 780, 420, 300)
           + "".join(_at(x, y, art.character(S, c, skin=i, hair=i + 1, cloth=i + 2), 0.55) for i, (c, x, y) in enumerate(crowd))
           + _at(250, 1340, art.character(S, a, skin=0, hair=1, cloth=1, bun=True), 1.05)
           + _at(830, 1340, art.character(S, b, skin=2, hair=0, cloth=3), 1.05, flip=True))
    js = [f'tl.from("#{m}",{{scaleX:0,svgOrigin:"330 930",duration:1.1,ease:"{e}"}},{r3(t0 + 0.4)});',
          f'tl.to("#{a}-armR",{{rotation:-100,duration:0.7,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 1.0)});',
          f'tl.to("#{b}-armR",{{rotation:-100,duration:0.7,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 1.4)});']
    walk = max(1.5, dur - 1.6)
    for i, (c, x, y) in enumerate(crowd):
        d0 = t0 + 1.6 + i * 0.35
        js.append(f'tl.to("#{c}-body",{{x:{-(x - (560 + i * 130)) / 0.55:.0f},duration:{walk:.2f},ease:"none"}},{r3(d0)});')
        _walk(js, c, d0, walk)
    _life(js, a, t0, dur)
    _life(js, b, t0, dur)
    return svg, js


def scene_city(S, n, t0, dur):
    e = S["ease"]
    xs = [(-40, 200, 480), (170, 150, 640), (330, 190, 420), (530, 160, 720), (700, 200, 520), (910, 190, 600)]
    svg = "".join(art.building(S, f"s{n}b{i}", x, w, h, i) for i, (x, w, h) in enumerate(xs))
    road = (f'<path id="s{n}road" d="M-200 1380 C200 1330 600 1430 1300 1360" fill="none" stroke="{S["pal"]["ink"]}" stroke-opacity="0.55" stroke-width="12" stroke-dasharray="40 26" stroke-linecap="round"/>')
    people = [(f"s{n}p{i}", -200 - i * 260, 1450 + (i % 2) * 40) for i in range(2)]
    svg += road + "".join(_at(x, y, art.character(S, c, skin=i + 1, hair=i, cloth=i + 1), 0.8) for i, (c, x, y) in enumerate(people))
    js = []
    for i in range(len(xs)):
        js.append(f'tl.from("#s{n}b{i}",{{scaleY:0,svgOrigin:"{xs[i][0] + xs[i][1] / 2} 1240",duration:0.9,ease:"{e}"}},{r3(t0 + 0.3 + i * 0.4)});')
        js.append(f'tl.from("#s{n}b{i}-win",{{opacity:0,duration:0.2,ease:"steps(3)"}},{r3(t0 + 1.0 + i * 0.4)});')
    js.append(f'tl.from("#s{n}road",{{strokeDashoffset:300,opacity:0,duration:1.2,ease:"none"}},{r3(t0 + 0.8)});')
    for i, (c, x, y) in enumerate(people):
        walk = max(2.0, dur - 0.8)
        js.append(f'tl.to("#{c}-body",{{x:{(1500 + i * 260) / 0.8:.0f},duration:{walk:.2f},ease:"none"}},{r3(t0 + 0.6)});')
        _walk(js, c, t0 + 0.6, walk)
    return svg, js


def scene_share(S, n, t0, dur):
    a, b = f"s{n}a", f"s{n}b"
    e = S["ease"]
    svg = (art.building(S, f"s{n}bg0", -20, 200, 380, 1) + art.building(S, f"s{n}bg1", 860, 220, 460, 2)
           + _at(300, 1340, art.character(S, a, skin=1, hair=0, cloth=2), 1.1)
           + _at(780, 1340, art.character(S, b, skin=0, hair=2, cloth=0, glasses=True), 1.1, flip=True)
           + art.bulb(S, f"s{n}idea", 300, 780)
           + "".join(art.bulb(S, f"s{n}k{i}", 200 + i * 220, 560) for i in range(4)))
    js = [f'tl.from("#s{n}idea",{{scale:0,svgOrigin:"300 800",duration:0.6,ease:"elastic.out(1,0.5)"}},{r3(t0 + 0.4)});',
          f'tl.to("#{a}-armR",{{rotation:-110,duration:0.6,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 0.8)});',
          f'tl.to("#s{n}idea",{{x:480,y:-60,duration:1.2,ease:"{e}"}},{r3(t0 + 1.5)});',
          f'tl.to("#{b}-armR",{{rotation:-110,duration:0.6,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 2.0)});']
    for i in range(4):
        js.append(f'tl.from("#s{n}k{i}",{{scale:0,svgOrigin:"{200 + i * 220} 590",duration:0.5,ease:"back.out(2)"}},{r3(t0 + 2.4 + i * 0.3)});')
    _life(js, a, t0, dur)
    _life(js, b, t0, dur)
    return svg, js


SCENES = {"idea": scene_idea, "map": scene_map, "city": scene_city, "share": scene_share}


# ---------------------------------------------------------------- the project
def _transition(S, sid, t0):
    """The new Scene comes in over the old one during FADE seconds."""
    k = S["transition"]
    if k == "slide":
        return f'tl.from("#{sid}-in",{{x:1080,duration:{FADE},ease:"power2.out"}},{r3(t0)});'
    if k == "wipe":
        return f'tl.from("#{sid}-in",{{clipPath:"inset(0 100% 0 0)",duration:{FADE},ease:"power2.inOut"}},{r3(t0)});'
    return f'tl.from("#{sid}-in",{{opacity:0,duration:{FADE},ease:"none"}},{r3(t0)});'


def build(style, take):
    S = STYLES[style]
    segs = take["segments"]
    total = r3(LEAD + take["duration"] + TAIL)
    starts = [0.0] + [r3(LEAD + s["start"]) for s in segs[1:]]
    ends = starts[1:] + [total]
    cap = S["caption"]
    scenes_html, caps_html, js = [], [], []
    timeline = []
    for i, seg in enumerate(segs):
        n, sid = i + 1, f"sc{i + 1}"
        kind = KINDS[i % len(KINDS)]
        t0, t1 = starts[i], ends[i]
        shown = t1 - t0 + (FADE if i < len(segs) - 1 else 0)
        body, lines = SCENES[kind](S, n, t0, t1 - t0)
        cam = (f'<g id="{sid}-cam">{art.background(S)}<g{art.fx(S)}>{body}</g></g>{art.overlay(S)}')
        scenes_html.append(f'<div id="{sid}" class="clip scene" data-start="{r3(t0)}" data-duration="{r3(shown)}" data-track-index="1" data-track-kind="graphics">'
                           f'<svg id="{sid}-in" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">{cam}</svg></div>')
        js.append(f'tl.fromTo("#{sid}-cam",{{scale:1,x:0}},{{scale:1.07,x:{-24 if i % 2 else 24},svgOrigin:"540 960",duration:{r3(shown)},ease:"none"}},{r3(t0)});')
        js.extend(lines)
        if i:
            js.append(_transition(S, sid, t0))
        cs = r3(LEAD + seg["start"])
        cd = r3(max(seg["end"] - seg["start"], 1.0) + 0.3)
        caps_html.append(f'<div id="cap{n}" class="clip caption" data-start="{cs}" data-duration="{cd}" data-track-index="3" data-track-kind="captions"><span id="cap{n}-t">{_esc(seg["text"])}</span></div>')
        js.append(f'tl.from("#cap{n}-t",{{opacity:0,y:24,duration:0.3,ease:"power2.out"}},{cs});tl.to("#cap{n}-t",{{opacity:0,duration:0.2,ease:"none"}},{r3(cs + cd - 0.25)});')
        timeline.append({"id": sid, "kind": kind, "segment": seg["id"], "start": r3(t0), "end": r3(t1), "text": seg["text"]})
    html = _page(S, style, total, "\n".join(scenes_html), "\n".join(caps_html), take["duration"], "\n".join(js))
    meta = {"id": f"book-style-{style}", "name": f"book-style-{style}", "createdAt": "2026-12-15T00:00:00.000Z"}
    pkg = {"name": f"book-style-{style}", "private": True, "type": "module"}
    return {"index.html": html, "timeline.json": json.dumps({"style": style, "duration": total, "scenes": timeline}, indent=2, ensure_ascii=False),
            "hyperframes.json": json.dumps({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json", "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2),
            "meta.json": json.dumps(meta, indent=2), "package.json": json.dumps(pkg, indent=2)}


def _esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _page(S, style, total, scenes, caps, voice_len, js):
    cap = S["caption"]
    return f"""<!doctype html>
<html lang="en" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="{GSAP}"></script>
<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: {S["pal"]["sky"]}; }}
#root {{ width: 1080px; height: 1920px; position: relative; overflow: hidden; }}
.scene {{ position: absolute; inset: 0; overflow: hidden; }}
.scene svg {{ position: absolute; left: 0; top: 0; }}
.caption {{ position: absolute; left: 108px; right: 108px; bottom: 330px; text-align: center; font-family: "{S["font"]}", sans-serif; font-size: 56px; line-height: 1.22; font-weight: {cap["weight"]}; color: {cap["fill"]}; }}
.caption span {{ display: inline-block; padding: 16px 30px; border-radius: 20px; background: {cap["back"]}; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1080" data-height="1920">
<svg width="0" height="0" style="position:absolute" aria-hidden="true">{art.defs(S)}</svg>
{scenes}
{caps}
<audio id="vo" class="clip" src="assets/voice/take.wav" data-start="{LEAD}" data-duration="{voice_len}" data-track-index="2"></audio>
</div>
<script>
window.__timelines = window.__timelines || {{}};
const tl = gsap.timeline({{ paused: true }});
{js}
window.__timelines["main"] = tl;
</script>
</body>
</html>
"""
