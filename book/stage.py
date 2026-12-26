"""The stage of the shadow-puppet theatre: what a Scene's plan may say, and how it becomes animation that goes with the words.

A Scene's `stage` (written by the scene plan, checked here, shown to the person in the editor) is

    {"set": "palace",
     "actors": [{"id": "king", "role": "king", "at": "center-right", "face": "left"}, {"id": "noble", "role": "noble", "at": "offstage-left"}],
     "props": [{"id": "throne", "kind": "throne", "at": "right"}, {"id": "feast", "kind": "feast", "at": "center", "scale": 0.8}],
     "beats": [{"at": "guests", "who": "noble", "do": "enter", "to": "left"}, {"at": "feast", "who": "feast", "do": "appear"}]}

Each beat happens when its word `at` is spoken (the first time it occurs in the Scene's narration), so the picture does what the voice says, when it says it.
scene() turns a stage into SVG plus GSAP lines; the lines go on a timeline of the Scene's own, starting at 0 = the Scene's start. Book-only.
"""
import re

from . import puppet_art as art
from .voice import words

SLOTS = {"offstage-left": -170, "far-left": 150, "left": 300, "center-left": 420, "center": 540, "center-right": 660, "right": 780, "far-right": 930, "offstage-right": 1250}
ACTOR_VERBS = ("enter", "exit", "walk", "bow", "point", "raise", "speak", "kneel", "fall", "grow", "shrink", "jump", "shake", "turn", "give", "hide")
PROP_VERBS = ("appear", "vanish", "move", "glow", "shake", "rise", "drop", "spin")
NEEDS_SLOT = ("enter", "walk", "move")            # the verbs that need a place to go to
NEEDS_TARGET = ("point", "give")                  # the verbs that need somebody (an actor or a prop) to face
SKY_Y = {"sun": 600, "moon": 620, "stars": 540, "lantern": 700}
FLOOR = art.FLOOR
MAX_ACTORS, MAX_PROPS, MIN_BEATS, MAX_BEATS = 4, 5, 2, 8
LEAD_IN = 0.2                                     # a beat starts this long before its word, so the action is there when the word is heard
VOCABULARY = (f"set: {', '.join(art.BACKDROPS)}\nactor roles: {', '.join(art.ROLES)}\nprops: {', '.join(art.PROPS)}\nplaces: {', '.join(SLOTS)}\n"
              f"actor verbs: {', '.join(ACTOR_VERBS)}\nprop verbs: {', '.join(PROP_VERBS)}")


def r3(v):
    return round(v, 3)


def check_stage(stage, narration):
    """Everything wrong with one Scene's stage, as sentences; [] when it can be drawn."""
    if not isinstance(stage, dict):
        return ["stage must be an object with set, actors, props and beats"]
    errs = []
    if stage.get("set") not in art.BACKDROPS:
        errs.append(f"set {stage.get('set')!r} is not one of {', '.join(art.BACKDROPS)}")
    actors, props = stage.get("actors"), stage.get("props", [])
    if not (isinstance(actors, list) and 1 <= len(actors) <= MAX_ACTORS and all(isinstance(a, dict) for a in actors)):
        return errs + [f"actors must be a list of 1 to {MAX_ACTORS} actors"]
    if not (isinstance(props, list) and len(props) <= MAX_PROPS and all(isinstance(p, dict) for p in props)):
        return errs + [f"props must be a list of at most {MAX_PROPS} props"]
    ids = {}
    for a in actors:
        if a.get("role") not in art.ROLES:
            errs.append(f"actor {a.get('id')!r}: role must be one of {', '.join(art.ROLES)}")
        if a.get("at") not in SLOTS:
            errs.append(f"actor {a.get('id')!r}: at must be one of {', '.join(SLOTS)}")
        if a.get("face") not in (None, "left", "right"):
            errs.append(f"actor {a.get('id')!r}: face is left or right")
        ids[a.get("id")] = "actor"
    for p in props:
        if p.get("kind") not in art.PROPS:
            errs.append(f"prop {p.get('id')!r}: kind must be one of {', '.join(art.PROPS)}")
        if p.get("at") not in SLOTS:
            errs.append(f"prop {p.get('id')!r}: at must be one of {', '.join(SLOTS)}")
        ids[p.get("id")] = "prop"
    if len(ids) != len(actors) + len(props) or not all(isinstance(i, str) and re.fullmatch(r"[a-z][a-z0-9_]*", i) for i in ids):
        errs.append("every actor and prop needs its own id of lower-case letters, digits and _")
    beats = stage.get("beats")
    if not (isinstance(beats, list) and MIN_BEATS <= len(beats) <= MAX_BEATS and all(isinstance(b, dict) for b in beats)):
        return errs + [f"beats must be a list of {MIN_BEATS} to {MAX_BEATS} things that happen"]
    spoken = set(words(narration))
    for i, b in enumerate(beats, 1):
        who, verb, kind = b.get("who"), b.get("do"), ids.get(b.get("who"))
        if kind is None:
            errs.append(f"beat {i}: who {who!r} is not an actor or prop of the scene")
            continue
        if verb not in (ACTOR_VERBS if kind == "actor" else PROP_VERBS):
            errs.append(f"beat {i}: {who} is {'an actor' if kind == 'actor' else 'a prop'}: do must be one of {', '.join(ACTOR_VERBS if kind == 'actor' else PROP_VERBS)}")
        if verb in NEEDS_SLOT and (b.get("to") not in SLOTS and not (kind == "prop" and b.get("to") in ids)):
            errs.append(f"beat {i}: {verb} needs `to` (one of {', '.join(SLOTS)})")
        if verb in NEEDS_TARGET and b.get("to") not in ids:
            errs.append(f"beat {i}: {verb} needs `to` (the id of an actor or prop of the scene)")
        first = (words(str(b.get("at") or "")) or [None])[0]
        if first not in spoken:
            errs.append(f"beat {i}: at {b.get('at')!r} is not a word of the narration (use one word exactly as it is spoken)")
    return errs


# ---------------------------------------------------------------- the animation
def scene(n, stage, spoken, dur, T=None):
    """(svg, setup, lines): the Scene's picture, the gsap.set lines that place everything before anything moves, and the timeline lines for timeline `T`.
    `spoken` is [(word, seconds from the Scene's start)] of the Scene's narration; `dur` is the Scene's length."""
    T = T or f"st{n}"
    pid = lambda i: f"s{n}-{i}"
    actors = {a["id"]: a for a in stage["actors"]}
    props = {p["id"]: p for p in stage.get("props", [])}
    setup, tl = [], []
    pos, face, size = {}, {}, {}
    svg = [art.backdrop(stage["set"])]
    behind = [p for p in props.values() if p["kind"] in art.BEHIND]
    front = [p for p in props.values() if p["kind"] not in art.BEHIND]
    first = {}
    for b in stage["beats"]:
        first.setdefault(b["who"], b["do"])

    def place_prop(p):
        i, k = p["id"], p["kind"]
        x, y = SLOTS[p["at"]], SKY_Y.get(k, FLOOR)
        pos[i], size[i] = (x, y), float(p.get("scale", 1.0))
        svg.append(art.prop(pid(i), k))
        hide = first.get(i) in ("appear", "rise", "drop")
        setup.append(f'gsap.set("#{pid(i)}",{{transformOrigin:"340px 580px",x:{x},y:{y},scale:{size[i]}{",opacity:0" if hide else ""}}});')
        if k == "sun":
            tl.append(f'{T}.to("#{pid(i)}-rays",{{rotation:120,duration:{r3(dur)},ease:"none",transformOrigin:"50% 50%"}},0);')
        if k == "torch":
            tl.append(f'{T}.to("#{pid(i)}-fire",{{scaleY:1.15,scaleX:0.92,duration:0.35,ease:"sine.inOut",yoyo:true,repeat:{max(1, int(dur / 0.35))},transformOrigin:"50% 100%"}},0);')

    for p in behind:
        place_prop(p)
    for a in actors.values():
        i = a["id"]
        x = SLOTS[a["at"]]
        pos[i] = x
        face[i] = {"left": -1, "right": 1}.get(a.get("face")) or (-1 if x > 540 else 1)
        size[i] = float(a.get("scale", 1.0))
        svg.append(art.puppet(pid(i), a["role"], a.get("color")))
        setup.append(f'gsap.set("#{pid(i)}",{{transformOrigin:"300px 800px",x:{x},y:{FLOOR},scaleX:{face[i] * size[i]},scaleY:{size[i]}}});')
        setup += [f'gsap.set("{sel}",{{transformOrigin:"{o}"}});' for sel, o in art.pivots(pid(i)).items() if sel != f"#{pid(i)}"]
        tl.append(f'{T}.to("#{pid(i)}-up",{{y:-5,rotation:1.4,duration:1.3,ease:"sine.inOut",yoyo:true,repeat:{max(1, int(dur / 1.3))}}},0);')
    for p in front:
        place_prop(p)

    def part(i, name, to, t, d=0.5, ease="power2.inOut", extra=""):
        tl.append(f'{T}.to("#{pid(i)}{name}",{{{to},duration:{r3(d)},ease:"{ease}"{extra}}},{r3(t)});')

    def turn(i, direction, t):
        if direction != face[i]:
            tl.append(f'{T}.set("#{pid(i)}",{{scaleX:{direction * size[i]}}},{r3(t)});')
            face[i] = direction

    def walk(i, x, t, d):
        turn(i, 1 if x > pos[i] else -1, t)
        tl.append(f'{T}.to("#{pid(i)}",{{x:{x},duration:{r3(d)},ease:"none"}},{r3(t)});')
        step = 0.5
        for k in range(max(1, int(d / step))):
            s, tt = (1 if k % 2 == 0 else -1), t + k * step
            part(i, "-legL", f"rotation:{s * 26}", tt, step, "sine.inOut")
            part(i, "-legR", f"rotation:{-s * 26}", tt, step, "sine.inOut")
            part(i, "-shinL", f"rotation:{30 if s > 0 else 4}", tt, step, "sine.inOut")
            part(i, "-shinR", f"rotation:{30 if s < 0 else 4}", tt, step, "sine.inOut")
            part(i, "-armL", f"rotation:{-s * 22}", tt, step, "sine.inOut")
            part(i, "-armR", f"rotation:{s * 22}", tt, step, "sine.inOut")
        for name in ("-legL", "-legR", "-shinL", "-shinR", "-armL", "-armR"):
            part(i, name, "rotation:0", t + d, 0.3)
        pos[i] = x

    def where(target):
        v = pos[target]
        return v[0] if isinstance(v, tuple) else v

    times = []
    for b in stage["beats"]:
        w = (words(b["at"]) or [""])[0]
        t = next((ts for sw, ts in spoken if (words(sw) or [""])[0] == w), None)
        times.append((max(0.15, (t if t is not None else 0.2 * dur) - LEAD_IN), b))
    for t, b in sorted(times, key=lambda x: x[0]):
        t = min(t, max(0.15, dur - 0.8))
        i, verb, to = b["who"], b["do"], b.get("to")
        if i in actors:
            s = size[i]
            if verb in ("enter", "walk"):
                x = SLOTS[to]
                walk(i, x, t, max(1.2, min(4.5, abs(x - pos[i]) / 150)))
            elif verb == "exit":
                x = SLOTS[to] if to in SLOTS else (SLOTS["offstage-left"] if pos[i] < 540 else SLOTS["offstage-right"])
                walk(i, x, t, max(1.2, min(4.5, abs(x - pos[i]) / 150)))
            elif verb == "bow":
                part(i, "-up", "rotation:38", t, 0.5)
                part(i, "-up", "rotation:0", t + 1.2, 0.5)
            elif verb in ("point", "give"):
                turn(i, 1 if where(to) >= pos[i] else -1, t)
                part(i, "-armR", "rotation:-88", t, 0.45)
                part(i, "-foreR", "rotation:-6", t, 0.45)
                part(i, "-armR", "rotation:0", t + 1.8, 0.5)
                part(i, "-foreR", "rotation:0", t + 1.8, 0.5)
            elif verb == "raise":
                for side in ("L", "R"):
                    part(i, f"-arm{side}", "rotation:-165", t, 0.5, "back.out(1.6)")
                    part(i, f"-arm{side}", "rotation:-150", t + 0.6, 0.18, "sine.inOut", ',yoyo:true,repeat:5')
                    part(i, f"-arm{side}", "rotation:0", t + 2.4, 0.6)
            elif verb == "speak":
                part(i, "-armR", "rotation:-55", t, 0.4)
                part(i, "-foreR", "rotation:-35", t + 0.4, 0.35, "sine.inOut", ',yoyo:true,repeat:5')
                part(i, "-head", "rotation:4", t, 0.3, "sine.inOut", ',yoyo:true,repeat:6')
                part(i, "-armR", "rotation:0", t + 2.6, 0.5)
                part(i, "-foreR", "rotation:0", t + 2.6, 0.3)
            elif verb == "kneel":
                part(i, "", f"y:{FLOOR + 80}", t, 0.6)
                part(i, "-legR", "rotation:-70", t, 0.6)
                part(i, "-shinR", "rotation:100", t, 0.6)
                part(i, "-legL", "rotation:-10", t, 0.6)
                part(i, "-up", "rotation:12", t, 0.6)
            elif verb == "fall":
                part(i, "", f"rotation:{-86 * face[i]},y:{FLOOR + 110}", t, 0.9, "bounce.out")
            elif verb == "grow":
                tl.append(f'{T}.to("#{pid(i)}",{{scaleX:{face[i] * s * 1.45},scaleY:{s * 1.45},duration:1.2,ease:"back.out(1.5)"}},{r3(t)});')
                size[i] = s * 1.45
            elif verb == "shrink":
                tl.append(f'{T}.to("#{pid(i)}",{{scaleX:{face[i] * s * 0.7},scaleY:{s * 0.7},duration:0.8,ease:"power2.inOut"}},{r3(t)});')
                size[i] = s * 0.7
            elif verb == "jump":
                part(i, "", f"y:{FLOOR - 170}", t, 0.4, "power2.out")
                part(i, "", f"y:{FLOOR}", t + 0.4, 0.45, "bounce.out")
                for side in ("L", "R"):
                    part(i, f"-arm{side}", "rotation:-160", t, 0.35)
                    part(i, f"-arm{side}", "rotation:0", t + 1.3, 0.5)
            elif verb == "shake":
                part(i, "", "x:" + str(pos[i] + 9), t, 0.06, "none", f',yoyo:true,repeat:9')
            elif verb == "turn":
                turn(i, -face[i], t)
            elif verb == "hide":
                part(i, "", "opacity:0", t, 0.6, "none")
        else:
            k, s = props[i]["kind"], size[i]
            x0, y0 = pos[i]
            if verb in ("appear", "rise", "drop"):
                dy = {"appear": 0, "rise": 260, "drop": -520}[verb]
                tl.append(f'{T}.fromTo("#{pid(i)}",{{opacity:0,scale:{0 if verb == "appear" else s},y:{y0 + dy}}},{{opacity:1,scale:{s},y:{y0},duration:{0.7 if verb != "drop" else 0.9},ease:"{"back.out(1.8)" if verb == "appear" else "bounce.out" if verb == "drop" else "power2.out"}",immediateRender:false}},{r3(t)});')
            elif verb == "vanish":
                tl.append(f'{T}.to("#{pid(i)}",{{opacity:0,scale:{r3(s * 0.6)},duration:0.5,ease:"power2.in"}},{r3(t)});')
            elif verb == "move":
                if to in SLOTS:
                    x1, y1 = SLOTS[to], y0
                else:
                    x1, y1 = where(to), (FLOOR - 300 if to in actors else pos[to][1])
                tl.append(f'{T}.to("#{pid(i)}",{{x:{x1},y:{y1},duration:1.3,ease:"power2.inOut"}},{r3(t)});')
                pos[i] = (x1, y1)
            elif verb == "glow":
                tl.append(f'{T}.to("#{pid(i)}",{{scale:{r3(s * 1.22)},duration:0.35,ease:"sine.inOut",yoyo:true,repeat:5}},{r3(t)});')
            elif verb == "shake":
                tl.append(f'{T}.to("#{pid(i)}",{{x:{x0 + 9},duration:0.06,ease:"none",yoyo:true,repeat:9}},{r3(t)});')
            elif verb == "spin":
                tl.append(f'{T}.to("#{pid(i)}",{{rotation:360,duration:1.4,ease:"power2.inOut"}},{r3(t)});')
    return "".join(svg), setup, tl
