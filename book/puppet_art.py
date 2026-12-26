"""The art of the shadow-puppet theatre: jointed cut-out puppets, props and backdrops, drawn as SVG strings for a 1080x1920 frame.

A puppet has its feet at (0, 0), is about 580 units tall and faces right (+x). Everything is drawn in the puppet's own coordinates (no transform attributes), in parts
that the timeline turns by id around a joint: `<id>` (the whole puppet), `<id>-up` (body, head and arms: the hip), `<id>-head` (the neck), `<id>-armL` / `<id>-armR`
(the shoulder) with `<id>-foreL` / `<id>-foreR` (the elbow), `<id>-legL` / `<id>-legR` (the hip) with `<id>-shinL` / `<id>-shinR` (the knee).
A positive rotation turns clockwise: a leg or an arm swings backwards, a negative one swings it forwards and up.
Each moving group holds an invisible "ghost" rectangle, so that its bounding box is known and its joint sits at a fixed offset from the box's top-left corner
(PIVOTS lists them as GSAP transformOrigin values). Book-only: nothing here knows any other Workspace's art.
"""

INK = "#24150f"
CREAM = "#fff0c8"
GOLD = "#f2c14e"
SKINS = ("#e9a964", "#d98c50", "#f1c07f")
# main colour, accent, trim: the colours of a cut-out costume
COSTUMES = (("#c8362b", "#1f8a82", GOLD), ("#1f8a82", "#c8362b", GOLD), ("#5a9a3c", "#c8362b", GOLD), ("#e0812a", "#1f4f7a", CREAM),
            ("#7b3f8c", GOLD, CREAM), ("#2f5f9e", "#e0812a", GOLD), ("#3a2a22", "#8a7a5a", "#c8362b"))
ROLES = {   # role: (costume, pattern, robe hem y: -120 is knee length, -40 to the ground)
    "king": (0, "scales", -40), "noble": (1, "florets", -120), "soldier": (5, "lattice", -120), "commoner": (3, "dots", -120),
    "merchant": (2, "florets", -120), "scholar": (4, "dots", -40), "woman": (0, "florets", -40), "sage": (6, "dots", -40),
}


def pattern_defs():
    """The four cut-out patterns, to put once in the frame's <defs>."""
    c = f'fill="{CREAM}" fill-opacity="0.9"'
    return (f'<pattern id="pat-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="4.2" {c}/></pattern>'
            f'<pattern id="pat-lattice" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 0 L26 26 M26 0 L0 26" stroke="{CREAM}" stroke-opacity="0.85" stroke-width="3" fill="none"/></pattern>'
            f'<pattern id="pat-scales" width="28" height="20" patternUnits="userSpaceOnUse"><path d="M0 20 A14 14 0 0 1 28 20 M-14 10 A14 14 0 0 1 14 10 M14 10 A14 14 0 0 1 42 10" stroke="{CREAM}" stroke-opacity="0.85" stroke-width="3" fill="none"/></pattern>'
            f'<pattern id="pat-florets" width="34" height="34" patternUnits="userSpaceOnUse"><g {c}><circle cx="17" cy="17" r="3.5"/><circle cx="17" cy="8" r="3"/><circle cx="17" cy="26" r="3"/><circle cx="8" cy="17" r="3"/><circle cx="26" cy="17" r="3"/></g></pattern>')


def ghost(x0, y0, x1, y1):
    return f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="none" stroke="none"/>'


def cut(d, fill, pat=None, w=5, extra=""):
    """A cut-out piece: its colour, the pattern punched over it, a dark edge."""
    out = f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"{extra}/>'
    return out + (f'<path d="{d}" fill="url(#pat-{pat})" stroke="none"/>' if pat else "")


# ---------------------------------------------------------------- the puppet
HIP, SHOULDER, NECK = -250, -455, -470
JOINTS = {   # part: (ghost box x0 y0 x1 y1, joint x y): the transformOrigin is the joint's offset from the box's top-left corner
    "": ((-300, -800, 300, 60), (0, 0)), "-up": ((-150, -720, 150, HIP), (0, HIP)), "-head": ((-100, -720, 100, NECK), (0, NECK)),
    "-armL": ((-46, SHOULDER, 34, SHOULDER + 2), (-6, SHOULDER)), "-armR": ((-34, SHOULDER, 46, SHOULDER + 2), (6, SHOULDER)),
    "-foreL": ((-46, -360, 34, -358), (-6, -360)), "-foreR": ((-34, -360, 46, -358), (6, -360)),
    "-legL": ((-54, HIP, 26, HIP + 2), (-14, HIP)), "-legR": ((-26, HIP, 54, HIP + 2), (14, HIP)),
    "-shinL": ((-54, -122, 26, -120), (-14, -122)), "-shinR": ((-26, -122, 54, -120), (14, -122)),
}


def pivots(pid):
    """{selector: 'Npx Mpx'} for gsap.set(): the joint of every moving part of puppet `pid`."""
    out = {}
    for part, ((x0, y0, _, _), (jx, jy)) in JOINTS.items():
        out[f"#{pid}{part}"] = f"{jx - x0}px {jy - y0}px"
    return out


def _leg(pid, side, x, main, accent, trim, pat):
    knee = -122
    thigh = cut(f"M{x - 19} {HIP} L{x + 19} {HIP} L{x + 16} {knee} L{x - 16} {knee} Z", main, pat)
    shin = (cut(f"M{x - 16} {knee} L{x + 16} {knee} L{x + 12} -22 L{x - 12} -22 Z", INK, "dots")
            + cut(f"M{x - 14} -26 L{x + 12} -26 L{x + 12} -14 Q{x + 44} -14 {x + 50} -4 L{x + 50} 0 L{x - 14} 0 Z", INK, None, 4)
            + f'<circle cx="{x}" cy="{knee + 4}" r="7" fill="{trim}" stroke="{INK}" stroke-width="3"/>')
    j, js = JOINTS[f"-leg{side}"][0], JOINTS[f"-shin{side}"][0]
    return (f'<g id="{pid}-leg{side}">{ghost(*j)}{thigh}<g id="{pid}-shin{side}">{ghost(*js)}{shin}</g></g>')


def _arm(pid, side, dx, main, accent, trim, pat, skin):
    y0, elbow = SHOULDER, SHOULDER + 95
    upper = cut(f"M{dx - 15} {y0} L{dx + 15} {y0} L{dx + 13} {elbow} L{dx - 13} {elbow} Z", main, pat)
    fore = (cut(f"M{dx - 13} {elbow} L{dx + 13} {elbow} L{dx + 11} {elbow + 70} L{dx - 11} {elbow + 70} Z", accent, "dots")
            + f'<rect x="{dx - 14}" y="{elbow + 62}" width="28" height="12" rx="3" fill="{trim}" stroke="{INK}" stroke-width="3"/>'
            + cut(f"M{dx - 11} {elbow + 72} Q{dx - 16} {elbow + 96} {dx - 4} {elbow + 100} Q{dx + 14} {elbow + 100} {dx + 13} {elbow + 76} Z", skin, None, 4)
            + f'<path d="M{dx + 3} {elbow + 76} L{dx + 3} {elbow + 96}" stroke="{INK}" stroke-width="2.5"/>')
    j, jf = JOINTS[f"-arm{side}"][0], JOINTS[f"-fore{side}"][0]
    return f'<g id="{pid}-arm{side}">{ghost(*j)}{upper}<g id="{pid}-fore{side}">{ghost(*jf)}{fore}</g></g>'


def _head(pid, role, skin, main, accent, trim):
    n = NECK
    face = (f"M-26 {n - 22} Q-34 {n - 50} -22 {n - 84} Q-2 {n - 108} 24 {n - 92} Q38 {n - 80} 38 {n - 62} L46 {n - 48} L40 {n - 44} L40 {n - 36} "
            f"Q42 {n - 30} 36 {n - 26} L36 {n - 20} Q32 {n - 6} 16 {n} L-4 {n} L-10 {n - 8} Z")
    hair = f"M-26 {n - 22} Q-36 {n - 60} -24 {n - 88} Q-4 {n - 112} 24 {n - 94} L12 {n - 70} Q-4 {n - 80} -14 {n - 50} Z"
    parts = [cut(face, skin, None, 5),
             cut(hair, INK, None, 3),
             f'<ellipse cx="22" cy="{n - 58}" rx="5.5" ry="3" fill="{INK}"/>',
             f'<path d="M14 {n - 69} Q26 {n - 74} 35 {n - 66}" stroke="{INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
             f'<path d="M34 {n - 33} L41 {n - 34}" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>',
             f'<circle cx="-4" cy="{n - 50}" r="7" fill="{skin}" stroke="{INK}" stroke-width="3"/>']
    top = n - 100
    if role == "king":
        parts += [cut(f"M-24 {top} L30 {top} L34 {top - 16} L-28 {top - 16} Z", GOLD, "dots", 4),
                  cut(f"M-26 {top - 16} L-18 {top - 46} L-10 {top - 16} Z M-8 {top - 16} L2 {top - 52} L12 {top - 16} Z M10 {top - 16} L22 {top - 46} L32 {top - 16} Z", GOLD, None, 4),
                  f'<circle cx="2" cy="{top - 52}" r="6" fill="{accent}" stroke="{INK}" stroke-width="3"/>',
                  f'<path d="M4 {top - 40} Q-30 {top - 110} -86 {top - 70}" stroke="{GOLD}" stroke-width="7" fill="none" stroke-linecap="round"/>',
                  f'<path d="M0 {top - 36} Q-20 {top - 130} -64 {top - 118}" stroke="{accent}" stroke-width="6" fill="none" stroke-linecap="round"/>']
    elif role == "noble":
        parts += [cut(f"M-30 {top} L34 {top} L30 {top - 16} L-26 {top - 16} Z", main, "lattice", 4),
                  cut(f"M-26 {top - 6} L-74 {top - 12} L-74 {top - 2} L-26 {top + 4} Z", accent, "dots", 4),
                  f'<circle cx="4" cy="{top - 8}" r="5" fill="{trim}" stroke="{INK}" stroke-width="2.5"/>']
    elif role == "soldier":
        parts += [cut(f"M-28 {top + 8} Q-30 {top - 34} 2 {top - 38} Q34 {top - 34} 32 {top + 8} Z", INK, "dots", 4),
                  cut(f"M2 {top - 38} Q-12 {top - 82} -40 {top - 74} Q-12 {top - 64} 2 {top - 38} Z", "#c8362b", None, 3),
                  f'<path d="M2 {top - 38} L2 {top - 58}" stroke="{INK}" stroke-width="5"/>']
    elif role == "commoner":
        parts += [cut(f"M-32 {top + 4} Q2 {top - 40} 36 {top + 4} Q2 {top + 12} -32 {top + 4} Z", accent, "lattice", 4),
                  cut(f"M-30 {top} Q-58 {top + 8} -62 {top + 38} L-48 {top + 36} Q-44 {top + 14} -26 {top + 6} Z", accent, None, 3)]
    elif role == "merchant":
        parts += [cut(f"M-28 {top + 4} Q2 {top - 40} 34 {top + 4} Z", main, "florets", 4),
                  f'<circle cx="3" cy="{top - 30}" r="6" fill="{trim}" stroke="{INK}" stroke-width="3"/>',
                  f'<path d="M-34 {top + 4} L40 {top + 4}" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>']
    elif role == "scholar":
        parts += [cut(f"M-26 {top + 2} L30 {top + 2} L30 {top - 22} L-26 {top - 22} Z", INK, "dots", 4),
                  cut(f"M-36 {top - 22} L40 {top - 22} L34 {top - 30} L-30 {top - 30} Z", main, None, 3),
                  f'<path d="M-28 {top - 10} Q-52 {top + 20} -48 {top + 60}" stroke="{accent}" stroke-width="6" fill="none" stroke-linecap="round"/>']
        parts.append(f'<path d="M34 {n - 26} Q44 {n + 6} 20 {n + 24} Q-6 {n + 8} 0 {n - 12} Z" fill="{INK}" stroke="{INK}" stroke-width="2"/>')
    elif role == "woman":
        parts += [cut(f"M-34 {top + 10} Q-44 {top + 60} -30 {top + 100} L-16 {top + 96} Q-26 {top + 50} -14 {top + 10} Z", INK, None, 3),
                  f'<circle cx="-22" cy="{top - 12}" r="19" fill="{INK}" stroke="{INK}" stroke-width="3"/>',
                  f'<circle cx="-22" cy="{top - 12}" r="8" fill="{trim}" stroke="{INK}" stroke-width="2.5"/>',
                  f'<path d="M0 {top + 2} L30 {top + 2}" stroke="{trim}" stroke-width="7" stroke-linecap="round"/>']
    elif role == "sage":
        parts += [f'<circle cx="-4" cy="{top - 18}" r="15" fill="{INK}" stroke="{INK}" stroke-width="3"/>',
                  f'<path d="M-22 {top + 2} L22 {top + 2}" stroke="{trim}" stroke-width="7" stroke-linecap="round"/>',
                  f'<path d="M34 {n - 28} Q46 {n + 8} 20 {n + 40} Q-8 {n + 12} -2 {n - 12} Z" fill="{INK}" stroke="{INK}" stroke-width="2"/>']
    neck = cut(f"M-10 {n - 10} L14 {n - 10} L12 {n + 16} L-8 {n + 16} Z", skin, None, 4)
    j = JOINTS["-head"][0]
    return neck + f'<g id="{pid}-head">{ghost(*j)}{"".join(parts)}</g>'


def puppet(pid, role="commoner", color=None):
    """The SVG of one puppet, at its own origin; the stage engine places, scales and flips it."""
    ci, pat, hem = ROLES[role]
    main, accent, trim = COSTUMES[ci if color is None else color % len(COSTUMES)]
    skin = SKINS[(len(pid) + ci) % 3]
    w = 66 if hem == -120 else 84
    robe = cut(f"M-44 {SHOULDER} Q-50 -420 -46 -380 L-42 -300 L-40 {HIP} L40 {HIP} L44 -300 Q52 -400 48 {SHOULDER} Z", main, pat)
    skirt = cut(f"M-42 -276 L42 -276 L{w} {hem} L-{w} {hem} Z", main, pat)
    hem_band = cut(f"M-{w} {hem} L{w} {hem} L{w} {hem + 14} L-{w} {hem + 14} Z", accent, "dots", 4)
    sash = cut(f"M-41 -300 L43 -300 L43 -270 L-41 -270 Z", trim, "dots", 4)
    collar = cut(f"M-26 {SHOULDER} L30 {SHOULDER} L2 -420 Z", accent, None, 3)
    up = (f'<g id="{pid}-up">{ghost(*JOINTS["-up"][0])}'
          + _arm(pid, "L", -6, main, accent, trim, pat, skin) + skirt + hem_band + robe + sash + collar
          + _head(pid, role, skin, main, accent, trim)
          + _arm(pid, "R", 6, main, accent, trim, pat, skin) + "</g>")
    legs = _leg(pid, "L", -14, main, accent, trim, pat) + _leg(pid, "R", 14, main, accent, trim, pat)
    return f'<g id="{pid}">{ghost(*JOINTS[""][0])}{legs}{up}</g>'


# ---------------------------------------------------------------- props: drawn at their own origin (the foot of the thing, or its centre for sky things)
def _post(x0, y0, x1, y1, main, trim=GOLD):
    return cut(f"M{x0} {y0} L{x1} {y0} L{x1} {y1} L{x0} {y1} Z", main, "dots", 4)


def _roof(x0, x1, y, h, main, accent):
    return cut(f"M{x0 - 18} {y} Q{(x0 + x1) / 2} {y - h * 1.3} {x1 + 18} {y} L{x1} {y + 14} L{x0} {y + 14} Z", main, "scales", 4)


def p_throne(c=("#c8362b", "#1f8a82")):
    m, a = c
    return (cut("M-110 0 L110 0 L110 -40 L-110 -40 Z", INK, "dots", 5) + cut("M-90 -40 L90 -40 L90 -230 L-90 -230 Z", m, "lattice", 5)
            + cut("M-100 -230 L100 -230 L70 -330 L-70 -330 Z", a, "scales", 5) + cut("M-120 -170 L-90 -170 L-90 -240 L-120 -240 Z M90 -170 L120 -170 L120 -240 L90 -240 Z", INK, None, 4)
            + f'<circle cx="0" cy="-290" r="26" fill="{GOLD}" stroke="{INK}" stroke-width="4"/><circle cx="0" cy="-290" r="11" fill="{m}"/>')


def p_feast():
    return (cut("M-190 -150 L190 -150 L210 -118 L-210 -118 Z", "#c8362b", "lattice", 5) + _post(-170, -118, -140, 0, INK) + _post(140, -118, 170, 0, INK)
            + cut("M-110 -150 Q-110 -200 -60 -200 Q-10 -200 -10 -150 Z", GOLD, "dots", 4) + cut("M40 -150 L40 -210 L120 -210 L120 -150 Z", "#1f8a82", "florets", 4)
            + f'<circle cx="-60" cy="-218" r="12" fill="#c8362b" stroke="{INK}" stroke-width="3"/><path d="M80 -210 L80 -250 M100 -210 L100 -240" stroke="{INK}" stroke-width="4"/>')


def p_crown():
    return (cut("M-70 0 L70 0 L78 -50 L-78 -50 Z", GOLD, "dots", 5) + cut("M-78 -50 L-58 -120 L-34 -50 L-8 -130 L18 -50 L42 -120 L78 -50 Z", GOLD, "scales", 5)
            + "".join(f'<circle cx="{x}" cy="{y}" r="9" fill="#c8362b" stroke="{INK}" stroke-width="3"/>' for x, y in ((-58, -124), (-8, -134), (42, -124))))


def p_scroll():
    return (cut("M-120 -30 L120 -30 L120 -190 L-120 -190 Z", CREAM, None, 5) + cut("M-130 -200 L130 -200 L130 -170 L-130 -170 Z M-130 -50 L130 -50 L130 -20 L-130 -20 Z", "#c8362b", "dots", 4)
            + "".join(f'<path d="M-90 {y} L{x} {y}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>' for y, x in ((-150, 90), (-118, 60), (-86, 80))))


def p_tent():
    return (cut("M-220 0 L0 -300 L220 0 Z", "#c8362b", "scales", 6) + cut("M-60 0 L0 -130 L60 0 Z", INK, "dots", 4) + cut("M0 -300 L0 -360 L60 -340 L0 -320 Z", "#1f8a82", None, 3)
            + f'<path d="M0 -300 L0 -370" stroke="{INK}" stroke-width="5"/>')


def p_castle():
    out = cut("M-250 0 L250 0 L250 -260 L-250 -260 Z", "#8a5a3a", "lattice", 6)
    out += "".join(cut(f"M{x} -260 L{x + 38} -260 L{x + 38} -300 L{x} -300 Z", "#8a5a3a", None, 4) for x in range(-250, 250, 76))
    out += cut("M-70 0 L70 0 L70 -150 Q0 -220 -70 -150 Z", INK, "dots", 5)
    out += "".join(cut(f"M{x - 70} -260 L{x + 70} -260 L{x + 70} -400 L{x - 70} -400 Z", "#a3704a", "florets", 6) + cut(f"M{x - 84} -400 L{x} -490 L{x + 84} -400 Z", "#c8362b", "scales", 5) for x in (-180, 180))
    return out


def p_house():
    return (cut("M-110 0 L110 0 L110 -150 L-110 -150 Z", "#d98c50", "lattice", 5) + _roof(-110, 110, -150, 100, "#1f8a82", "#c8362b")
            + cut("M-24 0 L24 0 L24 -80 L-24 -80 Z", INK, "dots", 4) + cut("M52 -60 L90 -60 L90 -110 L52 -110 Z", CREAM, None, 4))


def p_ship():
    return (cut("M-220 -40 L220 -40 L160 40 L-160 40 Z", "#7a3a22", "lattice", 6) + f'<path d="M0 -40 L0 -330" stroke="{INK}" stroke-width="10"/>'
            + cut("M-14 -320 L-170 -90 L-14 -90 Z", CREAM, "dots", 5) + cut("M14 -300 L140 -100 L14 -100 Z", "#c8362b", "scales", 5) + cut("M0 -330 L50 -314 L0 -298 Z", GOLD, None, 3))


def p_sun():
    rays = "".join(f'<path d="M0 -118 L12 -168 L-12 -168 Z" fill="{GOLD}" stroke="{INK}" stroke-width="3" transform="rotate({a})"/>' for a in range(0, 360, 30))
    return f'<g id="@-rays">{rays}</g>' + cut("M-90 0 A90 90 0 1 0 90 0 A90 90 0 1 0 -90 0 Z", "#e0812a", "scales", 6) + f'<circle r="38" fill="{GOLD}" stroke="{INK}" stroke-width="4"/>'


def p_moon():
    return (cut("M30 -110 A110 110 0 1 0 30 110 A84 84 0 1 1 30 -110 Z", CREAM, None, 6)
            + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{GOLD}" stroke="{INK}" stroke-width="2.5"/>' for x, y, r in ((-78, -30, 5), (-60, 40, 7), (-10, -60, 4))))


def p_stars():
    star = lambda x, y, r: cut(f"M{x} {y - r} L{x + r * .3} {y - r * .3} L{x + r} {y} L{x + r * .3} {y + r * .3} L{x} {y + r} L{x - r * .3} {y + r * .3} L{x - r} {y} L{x - r * .3} {y - r * .3} Z", GOLD, None, 3)
    return "".join(star(x, y, r) for x, y, r in ((-300, -40, 30), (-120, 60, 22), (60, -70, 34), (230, 30, 26), (380, -60, 20)))


def p_tree():
    return (cut("M-24 0 L24 0 L16 -200 L-16 -200 Z", "#7a3a22", "lattice", 5)
            + cut("M-150 -190 Q-170 -300 -90 -330 Q-60 -420 20 -390 Q120 -420 150 -320 Q190 -230 120 -190 Z", "#5a9a3c", "florets", 6)
            + f'<circle cx="-50" cy="-280" r="10" fill="#c8362b" stroke="{INK}" stroke-width="3"/><circle cx="60" cy="-310" r="10" fill="#c8362b" stroke="{INK}" stroke-width="3"/>')


def p_mountain():
    return (cut("M-300 0 L-90 -330 L40 -170 L120 -290 L320 0 Z", "#2f5f9e", "scales", 6) + cut("M-90 -330 L-130 -250 L-90 -270 L-60 -240 Z M120 -290 L90 -240 L122 -258 L150 -236 Z", CREAM, None, 4))


def p_sword():
    return (cut("M-9 0 L9 0 L9 -300 L0 -330 L-9 -300 Z", "#d8d8d0", None, 4) + cut("M-50 0 L50 0 L50 14 L-50 14 Z", GOLD, "dots", 4) + cut("M-9 14 L9 14 L9 80 L-9 80 Z", "#c8362b", "dots", 4)
            + f'<circle cx="0" cy="90" r="12" fill="{GOLD}" stroke="{INK}" stroke-width="3"/>')


def p_shield():
    return cut("M-80 -190 L80 -190 L80 -80 Q80 0 0 40 Q-80 0 -80 -80 Z", "#c8362b", "lattice", 6) + f'<circle cx="0" cy="-110" r="30" fill="{GOLD}" stroke="{INK}" stroke-width="4"/>'


def p_flag():
    return (f'<path d="M0 0 L0 -480" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>' + cut("M0 -470 L170 -440 L150 -400 L170 -360 L0 -330 Z", "#c8362b", "scales", 5)
            + f'<circle cx="0" cy="-486" r="12" fill="{GOLD}" stroke="{INK}" stroke-width="3"/>')


def p_torch():
    return (cut("M-12 0 L12 0 L9 -150 L-9 -150 Z", "#7a3a22", "dots", 4)
            + f'<g id="@-fire"><path d="M-30 -150 Q-44 -210 -8 -250 Q-4 -216 14 -236 Q40 -200 30 -150 Z" fill="#e0812a" stroke="{INK}" stroke-width="4"/><path d="M-14 -152 Q-18 -190 0 -208 Q16 -184 12 -152 Z" fill="{GOLD}"/></g>')


def p_gate():
    return (cut("M-190 0 L-150 0 L-150 -330 L-190 -330 Z M150 0 L190 0 L190 -330 L150 -330 Z", "#c8362b", "dots", 5) + cut("M-150 -300 L150 -300 L150 -50 L-150 -50 Z", "#e9b45a", "lattice", 5)
            + cut("M-230 -330 L230 -330 L190 -380 L-190 -380 Z", INK, "scales", 5) + cut("M-200 -380 Q0 -470 200 -380 Z", "#1f8a82", "dots", 5)
            + f'<circle cx="0" cy="-175" r="52" fill="{GOLD}" stroke="{INK}" stroke-width="5"/><circle cx="0" cy="-175" r="22" fill="#c8362b" stroke="{INK}" stroke-width="3"/>')


def p_bars():
    bars = "".join(cut(f"M{x - 11} 0 L{x + 11} 0 L{x + 11} -520 L{x - 11} -520 Z", INK, None, 3) for x in range(-300, 301, 75))
    return bars + cut("M-320 -480 L320 -480 L320 -450 L-320 -450 Z M-320 -80 L320 -80 L320 -50 L-320 -50 Z", INK, "dots", 4)


def p_chest():
    return (cut("M-120 0 L120 0 L120 -110 L-120 -110 Z", "#7a3a22", "lattice", 5) + cut("M-130 -110 Q0 -200 130 -110 Z", "#a3541f", "scales", 5)
            + f'<rect x="-14" y="-124" width="28" height="40" rx="5" fill="{GOLD}" stroke="{INK}" stroke-width="3"/>' + "".join(f'<circle cx="{x}" cy="-132" r="10" fill="{GOLD}" stroke="{INK}" stroke-width="2.5"/>' for x in (-50, -10, 36, 70)))


def p_telescope():
    return (cut("M-170 -20 L120 -130 L136 -96 L-150 20 Z", "#7a3a22", "dots", 5) + cut("M100 -138 L180 -170 L196 -134 L116 -102 Z", GOLD, None, 4)
            + f'<path d="M-30 -40 L-70 80 M-70 80 L-110 80 M-70 80 L-30 80" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>')


def p_lantern():
    return (f'<path d="M0 -300 L0 -200" stroke="{INK}" stroke-width="4"/>' + cut("M-46 -200 Q-62 -110 -46 -30 L46 -30 Q62 -110 46 -200 Z", "#c8362b", "lattice", 5)
            + cut("M-30 -204 L30 -204 L30 -216 L-30 -216 Z M-26 -30 L26 -30 L26 -18 L-26 -18 Z", GOLD, None, 3) + f'<path d="M0 -18 L0 30 M-8 30 L8 30" stroke="{GOLD}" stroke-width="5"/>')


def p_ladder():
    rungs = "".join(f'<path d="M-40 {-60 - 70 * i} L40 {-60 - 70 * i}" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>' for i in range(6))
    return cut("M-48 0 L-34 0 L-34 -460 L-48 -460 Z M34 0 L48 0 L48 -460 L34 -460 Z", "#a3541f", "dots", 4) + rungs


def p_key():
    return (f'<circle cx="0" cy="-60" r="40" fill="{GOLD}" stroke="{INK}" stroke-width="6"/><circle cx="0" cy="-60" r="16" fill="#f4e3a8" stroke="{INK}" stroke-width="4"/>'
            + cut("M-9 -20 L9 -20 L9 140 L-9 140 Z", GOLD, None, 5) + cut("M9 100 L44 100 L44 124 L9 124 Z M9 60 L32 60 L32 80 L9 80 Z", GOLD, None, 4))


def p_tower():
    return (cut("M-90 0 L90 0 L70 -420 L-70 -420 Z", "#a3704a", "lattice", 6) + cut("M-96 -420 L96 -420 L0 -560 Z", "#1f8a82", "scales", 6)
            + cut("M-24 -280 L24 -280 L24 -200 Q0 -170 -24 -200 Z", INK, None, 4))


def p_coins():
    return "".join(f'<ellipse cx="{x}" cy="{y}" rx="46" ry="14" fill="{GOLD}" stroke="{INK}" stroke-width="4"/>' for x, y in ((-30, -12), (34, -12), (0, -34), (-30, -56), (30, -56), (0, -78)))


PROPS = {"throne": p_throne, "feast": p_feast, "crown": p_crown, "scroll": p_scroll, "tent": p_tent, "castle": p_castle, "house": p_house, "ship": p_ship, "sun": p_sun,
         "moon": p_moon, "stars": p_stars, "tree": p_tree, "mountain": p_mountain, "sword": p_sword, "shield": p_shield, "flag": p_flag, "torch": p_torch, "gate": p_gate,
         "bars": p_bars, "chest": p_chest, "telescope": p_telescope, "lantern": p_lantern, "ladder": p_ladder, "key": p_key, "tower": p_tower, "coins": p_coins}
SKY = {"sun", "moon", "stars", "lantern"}                       # drawn around their centre and hung in the upper part of the screen
BEHIND = {"throne", "tent", "castle", "house", "ship", "tree", "mountain", "gate", "bars", "tower", "flag", "ladder", "sun", "moon", "stars", "lantern", "feast", "chest"}
PROP_BOX = (-340, -580, 340, 150)                              # every prop fits in this box around its origin


def prop(pid, kind):
    """The SVG of prop `kind`, at its own origin, in a group `pid` with a ghost box so that scaling turns about the origin."""
    body = PROPS[kind]().replace("@-", f"{pid}-")
    x0, y0, x1, y1 = PROP_BOX
    return f'<g id="{pid}">{ghost(x0, y0, x1, y1)}{body}</g>'


# ---------------------------------------------------------------- backdrops (the part of the screen behind the people)
SX0, SX1, SY0, SY1, FLOOR = 50, 1030, 330, 1390, 1300      # the screen window and the floor line the puppets stand on


def _row(items, fn):
    return "".join(fn(*i) for i in items)


def backdrop(kind):
    """A backdrop: layers of cut-out scenery in the window. All backdrops stand on the floor line."""
    f = FLOOR
    if kind == "palace":
        cols = _row((x for x in ((130,), (950,))), lambda x: cut(f"M{x - 46} {f} L{x + 46} {f} L{x + 38} 470 L{x - 38} 470 Z", "#c8362b", "dots", 6) + cut(f"M{x - 70} 470 L{x + 70} 470 L{x + 60} 430 L{x - 60} 430 Z", GOLD, "dots", 5))
        return (cols + cut(f"M110 430 Q540 300 970 430 L970 400 Q540 250 110 400 Z", "#1f8a82", "scales", 6)
                + _row(((x,) for x in (300, 540, 780)), lambda x: f'<path d="M{x} 360 L{x} 450" stroke="{INK}" stroke-width="4"/>' + cut(f"M{x - 34} 450 Q{x - 44} 520 {x - 30} 570 L{x + 30} 570 Q{x + 44} 520 {x + 34} 450 Z", "#c8362b", "lattice", 5))
                + cut(f"M330 {f} L750 {f} L750 1180 L330 1180 Z", "#e9b45a", "lattice", 5))
    if kind == "street":
        return (_row(((x, h, c) for x, h, c in ((60, 380, "#1f8a82"), (330, 470, "#c8362b"), (610, 400, "#5a9a3c"), (870, 450, "#e0812a"))),
                     lambda x, h, c: cut(f"M{x} {f} L{x + 190} {f} L{x + 190} {f - h} L{x} {f - h} Z", "#d98c50", "lattice", 5) + _roof(x, x + 190, f - h, 110, c, "#c8362b")
                     + cut(f"M{x + 60} {f - h + 80} L{x + 130} {f - h + 80} L{x + 130} {f - h + 160} L{x + 60} {f - h + 160} Z", CREAM, None, 4)))
    if kind == "field":
        return (cut(f"M50 {f} L50 1010 Q300 900 540 1000 Q800 900 1030 1010 L1030 {f} Z", "#5a9a3c", "scales", 6)
                + _row(((x, y, s) for x, y, s in ((220, 1060, 0.7), (850, 1040, 0.8))), lambda x, y, s: f'<g transform="translate({x} {y}) scale({s})">{p_tent()}</g>')
                + f'<g transform="translate(540 1000) scale(0.6)">{p_flag()}</g>')
    if kind == "sea":
        waves = "".join(cut(f"M50 {y} Q150 {y - 40} 250 {y} T450 {y} T650 {y} T850 {y} T1050 {y} L1050 {y + 90} L50 {y + 90} Z", c, "scales", 5) for y, c in ((1010, "#2f5f9e"), (1110, "#1f8a82"), (1210, "#2f5f9e")))
        return f'<g transform="translate(800 560) scale(0.9)">{p_sun().replace("@-", "bd-")}</g>' + waves
    if kind == "night":
        return (f'<g transform="translate(780 560) scale(1.1)">{p_moon()}</g><g transform="translate(540 480)">{p_stars()}</g>'
                + cut(f"M50 {f} L50 1080 L300 940 L520 1090 L760 930 L1030 1080 L1030 {f} Z", "#2f5f9e", "scales", 6))
    if kind == "interior":
        return (cut("M110 420 L970 420 L970 1230 L110 1230 Z", "#e9b45a", "lattice", 5) + cut("M110 420 L970 420 L970 480 L110 480 Z", "#c8362b", "dots", 5)
                + cut("M380 600 L700 600 L700 960 L380 960 Z", "#1f8a82", "florets", 6) + f'<path d="M540 600 L540 960 M380 780 L700 780" stroke="{INK}" stroke-width="8"/>'
                + cut("M130 700 L330 700 L330 720 L130 720 Z M130 880 L330 880 L330 900 L130 900 Z", "#7a3a22", "dots", 4))
    if kind == "garden":
        return (_row(((x, s) for x, s in ((190, 0.9), (880, 1.0))), lambda x, s: f'<g transform="translate({x} {f}) scale({s})">{p_tree()}</g>')
                + cut(f"M50 {f} Q300 1190 540 1260 Q800 1190 1030 {f} Z", "#5a9a3c", "dots", 5) + f'<g transform="translate(540 700) scale(0.9)">{p_lantern()}</g>')
    if kind == "prison":
        return f'<g transform="translate(540 {f}) scale(1.4)">{p_bars()}</g>' + cut(f"M50 {f} L50 1200 L1030 1200 L1030 {f} Z", "#3a2a22", "dots", 5)
    if kind == "temple":
        return (cut(f"M200 {f} L880 {f} L880 1230 L200 1230 Z M270 1230 L810 1230 L810 1160 L270 1160 Z", "#a3704a", "lattice", 5)
                + f'<g transform="translate(540 1160)">{p_gate()}</g>')
    return ""     # "plain": the bare screen


BACKDROPS = ("palace", "street", "field", "sea", "night", "interior", "garden", "prison", "temple", "plain")
