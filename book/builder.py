"""Builds a Book Animation Style clip as a HyperFrames project: one index.html, four Scenes drawn from book/art.py in one of the six styles of book/styles.py,
captions and the narration take. Returns the project's files as {path: text}; render.py writes and renders them. Book-only: knows nothing of any other Workspace.

Timing comes from the take (book/voice.py: segments with start/end in seconds, no gaps to fill). Scene n starts when segment n starts (Scene 1 at 0); the old Scene stays
FADE seconds under the new one while the style's transition (slide, wipe or fade) brings the new one in. Nothing is random, nothing is fetched.
"""
import json
import re

from . import art, captions
from .styles import STYLES

LEAD, TAIL, FADE = 0.4, 0.8, 0.35
KINDS = ("idea", "map", "city", "share")
GSAP = "https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"
DEVANAGARI = "assets/fonts/NotoSansDevanagari.ttf"   # Noto Sans Devanagari (SIL Open Font Licence), shipped in book/fonts: the renderer has no Hindi font of its own
SHOULDER = {"transformOrigin": "50% 0%"}
SPEAKERS = {"idea": ("a",), "map": ("a",), "city": ("p0",), "share": ("a",), "talk": ("a", "b"), "walk": ("a",)}   # who moves with the words, by layout
CHOREOGRAPHY = 7.0     # seconds a layout's own animation is written for; a longer Scene stretches it (by 2.2 at most) so it goes on as long as the voice does


def r3(v):
    return round(v, 3)


def look(cast, role, **default):
    """The look of a role in a scene: the plan's character when there is one, else the default of the layout."""
    got = (cast or {}).get(role) or {}
    return {**default, **{k: got[k] for k in ("skin", "hair", "cloth", "glasses", "bun") if k in got}}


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
def scene_idea(S, n, t0, dur, cast=None):
    a, bub, bulb, tw = f"s{n}a", f"s{n}bub", f"s{n}bulb", f"s{n}tw"
    p, e = S["pal"], S["ease"]
    svg = (_at(380, 1330, art.character(S, a, **look(cast, "a", skin=1, hair=0, cloth=0, glasses=True)), 1.05)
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


def scene_map(S, n, t0, dur, cast=None):
    a, b, m = f"s{n}a", f"s{n}b", f"s{n}map"
    e = S["ease"]
    crowd = [(f"s{n}c{i}", 1380 + i * 120, 1290 + (i % 2) * 40) for i in range(3)]
    svg = (art.paper_map(S, m, 330, 780, 420, 300)
           + "".join(_at(x, y, art.character(S, c, skin=i, hair=i + 1, cloth=i + 2), 0.55) for i, (c, x, y) in enumerate(crowd))
           + _at(250, 1340, art.character(S, a, **look(cast, "a", skin=0, hair=1, cloth=1, bun=True)), 1.05)
           + _at(830, 1340, art.character(S, b, **look(cast, "b", skin=2, hair=0, cloth=3)), 1.05, flip=True))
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


def scene_city(S, n, t0, dur, cast=None):
    e = S["ease"]
    xs = [(-40, 200, 480), (170, 150, 640), (330, 190, 420), (530, 160, 720), (700, 200, 520), (910, 190, 600)]
    svg = "".join(art.building(S, f"s{n}b{i}", x, w, h, i) for i, (x, w, h) in enumerate(xs))
    road = (f'<path id="s{n}road" d="M-200 1380 C200 1330 600 1430 1300 1360" fill="none" stroke="{S["pal"]["ink"]}" stroke-opacity="0.55" stroke-width="12" stroke-dasharray="40 26" stroke-linecap="round"/>')
    people = [(f"s{n}p{i}", -200 - i * 260, 1450 + (i % 2) * 40) for i in range(2)]
    svg += road + "".join(_at(x, y, art.character(S, c, **look(cast, "a" if i == 0 else "b", skin=i + 1, hair=i, cloth=i + 1)), 0.8) for i, (c, x, y) in enumerate(people))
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


def scene_share(S, n, t0, dur, cast=None):
    a, b = f"s{n}a", f"s{n}b"
    e = S["ease"]
    svg = (art.building(S, f"s{n}bg0", -20, 200, 380, 1) + art.building(S, f"s{n}bg1", 860, 220, 460, 2)
           + _at(300, 1340, art.character(S, a, **look(cast, "a", skin=1, hair=0, cloth=2)), 1.1)
           + _at(780, 1340, art.character(S, b, **look(cast, "b", skin=0, hair=2, cloth=0, glasses=True)), 1.1, flip=True)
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


def scene_talk(S, n, t0, dur, cast=None):
    """Two people facing each other; each in turn gestures and a speech bubble opens above the one speaking."""
    a, b = f"s{n}a", f"s{n}b"
    e, p = S["ease"], S["pal"]
    bub = lambda i, x: (f'<g id="s{n}t{i}"><ellipse cx="{x}" cy="700" rx="130" ry="84" fill="{p["paper"]}"{art.ink(S)}/>'
                        f'<circle cx="{x - 44}" cy="700" r="11" fill="{p["ink"]}"/><circle cx="{x}" cy="700" r="11" fill="{p["ink"]}"/><circle cx="{x + 44}" cy="700" r="11" fill="{p["ink"]}"/></g>')
    svg = (art.building(S, f"s{n}bg", 380, 320, 520, 3)
           + _at(270, 1340, art.character(S, a, **look(cast, "a", skin=1, hair=0, cloth=0, glasses=True)), 1.1)
           + _at(810, 1340, art.character(S, b, **look(cast, "b", skin=0, hair=1, cloth=1)), 1.1, flip=True)
           + bub(0, 300) + bub(1, 780))
    js = []
    half = max(1.2, dur / 2)
    for i, (who, x) in enumerate(((a, 300), (b, 780))):
        t = t0 + 0.4 + i * half
        js.append(f'tl.from("#s{n}t{i}",{{scale:0,svgOrigin:"{x} 760",duration:0.4,ease:"back.out(1.7)"}},{r3(t)});'
                  f'tl.to("#s{n}t{i}",{{opacity:0,duration:0.25,ease:"none"}},{r3(t + half - 0.45)});'
                  f'tl.to("#{who}-armR",{{rotation:-95,duration:0.5,ease:"{e}",yoyo:true,repeat:3,transformOrigin:"50% 0%"}},{r3(t + 0.2)});')
    _life(js, a, t0, dur)
    _life(js, b, t0, dur)
    return svg, js


def scene_walk(S, n, t0, dur, cast=None):
    """One person walks in front of a skyline and stops, hand raised, at a glowing idea."""
    a = f"s{n}a"
    e = S["ease"]
    xs = [(60, 180, 520), (300, 160, 380), (520, 200, 600), (760, 170, 440)]
    svg = ("".join(art.building(S, f"s{n}k{i}", x, w, h, i) for i, (x, w, h) in enumerate(xs))
           + _at(-80, 1400, art.character(S, a, **look(cast, "a", skin=2, hair=1, cloth=2)), 1.1)
           + art.bulb(S, f"s{n}idea", 800, 760))
    go = max(1.5, dur - 2.2)
    js = [f'tl.to("#{a}-body",{{x:{(560 + 80) / 1.1:.0f},duration:{go:.2f},ease:"none"}},{r3(t0 + 0.2)});']
    _walk(js, a, t0 + 0.2, go)
    js += [f'tl.from("#s{n}idea",{{scale:0,svgOrigin:"800 790",duration:0.7,ease:"elastic.out(1,0.5)"}},{r3(t0 + 0.2 + go)});',
           f'tl.to("#{a}-armR",{{rotation:-140,duration:0.7,ease:"{e}",transformOrigin:"50% 0%"}},{r3(t0 + 0.4 + go)});']
    return svg, js


SCENES = {"idea": scene_idea, "map": scene_map, "city": scene_city, "share": scene_share, "talk": scene_talk, "walk": scene_walk}


# ---------------------------------------------------------------- the project
DRAWABLE = re.compile(r'<(path|rect|circle|ellipse|polygon|polyline|line)\b(?![^>]*stroke-dasharray)([^>]*\sstroke="[^"]+"[^>]*)>')   # a dashed line (a route, a road) keeps its dashes


def _drawable(svg, n):
    return DRAWABLE.sub(lambda m: f'<{m.group(1)} class="dr{n}"{m.group(2)}>', svg)


def _draw_on(n, dur):
    """Every inked line of Scene n is drawn by a pen, one after the other over the first part of the Scene, and its colour washes in just after the pen."""
    span = r3(min(3.6, 0.45 * dur))
    return [f'document.querySelectorAll(".dr{n}").forEach((e) => {{ const L = e.getTotalLength(); e.style.strokeDasharray = L; e.dataset.len = L; }});',
            f'{{ const q = gsap.utils.toArray(".dr{n}"), each = {span} / Math.max(1, q.length);'
            f'st{n}.fromTo(q, {{strokeDashoffset: (i, e) => +e.dataset.len}}, {{strokeDashoffset: 0, duration: 0.7, ease: "none", stagger: each}}, 0.2);'
            f'st{n}.fromTo(q, {{fillOpacity: 0}}, {{fillOpacity: 1, duration: 0.6, ease: "none", stagger: each}}, 0.55); }}']


def _transition(S, sid, t0, kind=None):
    """The new Scene comes in over the old one during FADE seconds."""
    k = kind or S["transition"]
    if k == "slide":
        return f'tl.from("#{sid}-in",{{x:1080,duration:{FADE},ease:"power2.out"}},{r3(t0)});'
    if k == "wipe":
        return f'tl.from("#{sid}-in",{{clipPath:"inset(0 100% 0 0)",duration:{FADE},ease:"power2.inOut"}},{r3(t0)});'
    return f'tl.from("#{sid}-in",{{opacity:0,duration:{FADE},ease:"none"}},{r3(t0)});'


def _camera(kind, i, shown, sid):
    """The camera of a Scene: (from, to) vars of the tween on its camera group."""
    if kind is None:      # the Style clips: a slow push that drifts left and right in turn
        a, b = {"scale": 1, "x": 0}, {"scale": 1.07, "x": -24 if i % 2 else 24}
    elif kind == "pull":
        a, b = {"scale": 1.1, "x": 0}, {"scale": 1, "x": 0}
    elif kind == "pan-left":
        a, b = {"scale": 1.06, "x": 40}, {"scale": 1.06, "x": -40}
    elif kind == "pan-right":
        a, b = {"scale": 1.06, "x": -40}, {"scale": 1.06, "x": 40}
    else:
        a, b = {"scale": 1, "x": 0}, {"scale": 1.08, "x": 0}
    f = lambda d: ",".join(f"{k}:{v}" for k, v in d.items())
    return f'{{{f(a)}}},{{{f(b)},svgOrigin:"540 960",duration:{r3(shown)},ease:"none"}}'


def _default_spec(take):
    """The Style clips: Scene n starts when segment n does, and the layouts follow each other in turn."""
    segs = take["segments"]
    total = r3(LEAD + take["duration"] + TAIL)
    starts = [0.0] + [r3(LEAD + s["start"]) for s in segs[1:]]
    ends = starts[1:] + [total]
    return total, [{"id": f"sc{i + 1}", "layout": KINDS[i % len(KINDS)], "segment": seg["id"], "start": starts[i], "end": ends[i], "text": seg["text"], "cast": None, "camera": None, "transition": None}
                   for i, seg in enumerate(segs)]


def build(style, take, tl=None):
    """tl: a timeline from timeline.assemble (a Chapter video); None builds the Style clip from the take alone."""
    S = STYLES[style]
    if S.get("theatre"):          # the shadow-puppet theatre draws and acts its Scenes itself (book/theatre.py)
        from . import theatre
        return theatre.build(style, take, tl)
    segs = take["segments"]
    total, spec = (tl["duration"], [{**sc, "text": sc.get("text", "")} for sc in tl["scenes"]]) if tl else _default_spec(take)
    scenes_html, caps_html, js = [], [], []
    spoken = _spoken(segs)
    for i, sc in enumerate(spec):
        n, sid = i + 1, sc["id"]
        t0, t1 = sc["start"], sc["end"]
        shown = t1 - t0 + (FADE if i < len(spec) - 1 else 0)
        k = min(2.2, max(1.0, (t1 - t0) / CHOREOGRAPHY))
        body, lines = SCENES[sc["layout"]](S, n, 0, (t1 - t0) / k, sc.get("cast"))
        if S.get("draw"):
            body = _drawable(body, n)
        cam = f'<g id="{sid}-cam">{art.background(S)}<g{art.fx(S)}>{body}</g></g>{art.overlay(S)}'
        scenes_html.append(f'<div id="{sid}" class="clip scene" data-start="{r3(t0)}" data-duration="{r3(shown)}" data-track-index="1" data-track-kind="graphics">'
                           f'<svg id="{sid}-in" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">{cam}</svg></div>')
        js.append(f'tl.fromTo("#{sid}-cam",{_camera(sc.get("camera"), i, shown, sid)},{r3(t0)});')
        js.append(f"const st{n} = gsap.timeline();")           # the layout's animation, written from 0 and stretched to the Scene, then placed where the Scene starts
        js.extend(re.sub(r"\btl\.", f"st{n}.", line) for line in lines)
        if S.get("draw"):
            js.extend(_draw_on(n, (t1 - t0) / k))
        js.append(f"st{n}.timeScale({r3(1 / k)});tl.add(st{n}, {r3(t0)});")
        js.extend(_pulses(n, sc["layout"], [(w, a) for w, a, _ in spoken if t0 <= a < t1]))
        if i:
            js.append(_transition(S, sid, t0, sc.get("transition")))
    for k, (word, a, b) in enumerate(spoken):
        caps_html.append(f'<div id="w{k}" class="clip word" data-start="{a}" data-duration="{r3(b - a)}" data-track-index="3" data-track-kind="captions"><span>{_esc(word)}</span></div>')
        js.append(f'tl.from("#w{k} span",{{opacity:0,scale:0.7,duration:0.12,ease:"back.out(2.2)"}},{a});')
    if segs:
        h0, h1 = LEAD, r3(LEAD + (segs[0].get("speech") or [0, segs[0]["end"]])[1] + 0.25)
        caps_html.append(f'<div id="hook" class="clip hook" data-start="{h0}" data-duration="{r3(h1 - h0)}" data-track-index="4" data-track-kind="graphics"><span>{_esc(captions.hook(segs[0]["text"]))}</span></div>')
        js.append(f'tl.from("#hook span",{{opacity:0,y:-50,duration:0.5,ease:"power3.out"}},{h0});')
    html = _page(S, style, total, "\n".join(scenes_html), "\n".join(caps_html), take["duration"], "\n".join(js), take.get("language", "English"))
    meta = {"id": f"book-style-{style}", "name": f"book-style-{style}", "createdAt": "2026-12-15T00:00:00.000Z"}
    pkg = {"name": f"book-style-{style}", "private": True, "type": "module"}
    scenes_json = tl["scenes"] if tl else [{"id": sc["id"], "kind": sc["layout"], "segment": sc["segment"], "start": r3(sc["start"]), "end": r3(sc["end"]), "text": sc["text"]} for sc in spec]
    files = {"index.html": html, "timeline.json": json.dumps({"style": style, "duration": total, "scenes": scenes_json}, indent=2, ensure_ascii=False),
             "hyperframes.json": json.dumps({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json", "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2),
             "meta.json": json.dumps(meta, indent=2), "package.json": json.dumps(pkg, indent=2)}
    if tl:   # what the editor reads to turn a time into a Scene: the same files it reads for any film
        files["timing.json"] = json.dumps({"TOTAL": total, "ORDER": [sc["id"] for sc in spec], "OFF": {sc["id"]: r3(sc["start"]) for sc in spec}})
        files["build-data.json"] = json.dumps({"scenes": [{"id": sc["id"], "shots": []} for sc in spec]})
    return files


def _spoken(segs):
    """Every spoken word with the film time it starts and ends: [(word, start, end)], from where each segment's speech really is."""
    out = []
    for seg in segs:
        a, b = seg.get("speech") or (seg["start"], seg["end"])
        out += [(w, r3(LEAD + s), r3(LEAD + e)) for w, s, e in captions.times(seg["text"], a, b)]
    return out


def _pulses(n, layout, words):
    """The speaking person gives a small beat on each word: the animation goes with the voice. In a talk the second half belongs to the second person."""
    who = SPEAKERS[layout]
    out = []
    for j, (_, a) in enumerate(words):
        who_now = who[min(len(who) - 1, j * len(who) // len(words))]
        out.append(f'tl.fromTo("#s{n}{who_now}-body",{{scaleY:1}},{{scaleY:1.022,duration:0.09,yoyo:true,repeat:1,ease:"sine.inOut",transformOrigin:"50% 100%",immediateRender:false}},{a});')
    return out


def _esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _page(S, style, total, scenes, caps, voice_len, js, language="English"):
    cap = S["caption"]
    hindi = language == "Hindi"
    font = f'"{S["font"]}", "Noto Sans Devanagari", sans-serif' if hindi else f'"{S["font"]}", sans-serif'
    face = f'@font-face {{{{ font-family: "Noto Sans Devanagari"; src: url("{DEVANAGARI}"); font-weight: 100 900; }}}}' if hindi else ""
    return f"""<!doctype html>
<html lang="{"hi" if language == "Hindi" else "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="{GSAP}"></script>
<style>
{face}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: {S["pal"]["sky"]}; }}
#root {{ width: 1080px; height: 1920px; position: relative; overflow: hidden; }}
.scene {{ position: absolute; inset: 0; overflow: hidden; }}
.scene svg {{ position: absolute; left: 0; top: 0; }}
.word {{ position: absolute; left: 60px; right: 60px; bottom: 330px; text-align: center; font-family: {font}; font-size: 124px; line-height: 1.1; font-weight: {cap["weight"]}; color: {cap["fill"]}; }}
.word span {{ display: inline-block; padding: 14px 44px; border-radius: 26px; background: {cap["back"]}; }}
.hook {{ position: absolute; left: 70px; right: 70px; top: 190px; text-align: center; font-family: {font}; font-size: 66px; line-height: 1.18; font-weight: {cap["weight"]}; color: {cap["fill"]}; }}
.hook span {{ display: inline-block; padding: 22px 36px; border-radius: 30px; background: {cap["back"]}; border-bottom: 10px solid {S["pal"]["accent"]}; }}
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
