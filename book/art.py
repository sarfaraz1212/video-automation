"""SVG drawing for the Book Animation clips: characters (faces, hands, clothing; never stick figures), buildings, backgrounds, filters and texture.

Everything is a string of SVG for a 1080x1920 canvas. A character is drawn with its feet at (0, 0), about 430 units tall, facing right, in parts the timeline
moves by id: `<id>-body` (bobs), `<id>-head`, `<id>-eyes` (blink), `<id>-armL`, `<id>-armR` (swing from the shoulder: transform-origin 50% 0%), `<id>-legL`, `<id>-legR`.
Styles (styles.py) change the look, never the drawing code's structure. Book-only: nothing here knows any other Workspace's art.
"""

W, H, GROUND = 1080, 1920, 1240


def shade(hex_color, f):
    """Lighter (f > 0) or darker (f < 0) by a fraction."""
    h = hex_color.lstrip("#")
    c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    c = [round(v + (255 - v) * f) if f > 0 else round(v * (1 + f)) for v in c]
    return "#" + "".join(f"{max(0, min(255, v)):02x}" for v in c)


def ink(S, extra=""):
    """Outline attributes of the style (none for flat styles)."""
    s = S["stroke"]
    return f' stroke="{s["color"]}" stroke-width="{s["w"]}" stroke-linejoin="round" stroke-linecap="round"{extra}' if s else extra


def fx(S):
    return f' filter="url(#fx)"' if S["filter"] else ""


# ---------------------------------------------------------------- defs and overlays
def defs(S):
    p = S["pal"]
    out = [f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["sky"]}"/><stop offset="1" stop-color="{p["sky2"]}"/></linearGradient>',
           f'<linearGradient id="gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["ground"]}"/><stop offset="1" stop-color="{p["ground2"]}"/></linearGradient>']
    f = S["filter"]
    if f == "paper":      # cut edges, a soft shadow under every shape: layers of card
        out.append('<filter id="fx" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="3" result="n"/>'
                   '<feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feDropShadow in="d" dx="6" dy="9" stdDeviation="5" flood-color="#000" flood-opacity="0.38"/></filter>')
    elif f == "ink":      # a hand-inked, slightly shaky line
        out.append('<filter id="fx" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="n"/>'
                   '<feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>')
    elif f == "wash":     # pigment that bleeds past its edge
        out.append('<filter id="fx" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="5" result="n"/>'
                   '<feDisplacementMap in="SourceGraphic" in2="n" scale="26" result="d"/><feGaussianBlur in="d" stdDeviation="2.2"/></filter>')
    elif f == "brush":    # a brush line that wavers a little and bleeds a little
        out.append('<filter id="fx" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="9" result="n"/>'
                   '<feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d"/><feGaussianBlur in="d" stdDeviation="0.9"/></filter>')
    elif f == "carve":    # rough edges cut with a knife
        out.append('<filter id="fx" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="11" result="n"/>'
                   '<feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>')
    t = S["texture"]
    if t in ("paper", "paper-soft"):
        out.append('<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.9 -0.25"/></filter>')
    if t == "wood":
        out.append('<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.28" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 1.1 -0.45"/></filter>')
    if t == "halftone":
        out.append('<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="8" cy="8" r="3.4" fill="#111"/></pattern>'
                   '<linearGradient id="fade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>'
                   '<mask id="dotmask"><rect width="1080" height="1920" fill="url(#fade)"/></mask>')
    return "<defs>" + "".join(out) + "</defs>"


def overlay(S):
    """The texture drawn over the whole frame."""
    t = S["texture"]
    if t == "paper":
        return f'<rect width="{W}" height="{H}" filter="url(#grain)" opacity="0.5" style="mix-blend-mode:multiply"/>'
    if t == "paper-soft":
        return (f'<rect width="{W}" height="{H}" filter="url(#grain)" opacity="0.32" style="mix-blend-mode:multiply"/>'
                f'<rect width="{W}" height="{H}" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="46" style="mix-blend-mode:screen"/>')
    if t == "wood":
        return f'<rect width="{W}" height="{H}" filter="url(#grain)" opacity="0.55" style="mix-blend-mode:multiply"/>'
    if t == "halftone":
        return f'<rect width="{W}" height="{H}" fill="url(#dots)" mask="url(#dotmask)" opacity="0.26" style="mix-blend-mode:multiply"/>'
    return ""


# ---------------------------------------------------------------- background
def background(S):
    p = S["pal"]
    out = [f'<rect x="-300" width="{W + 600}" height="{GROUND + 5}" fill="url(#sky)"/>']   # wider than the frame: the camera pans
    if S["shape"] == "poly":
        out += [f'<polygon points="800,260 880,300 880,380 800,420 720,380 720,300" fill="{p["sun"]}"/>',
                f'<polygon points="800,260 880,300 800,340" fill="{shade(p["sun"], 0.35)}"/>']
        out += [f'<polygon points="{x},{y} {x + 14},{y + 14} {x},{y + 28} {x - 14},{y + 14}" fill="#fff" opacity="0.7"/>' for x, y in ((150, 280), (330, 200), (560, 330), (980, 560), (90, 640))]
        out += [f'<polygon points="0,{GROUND} 200,1010 380,1130 560,950 760,1100 940,990 1080,1080 1080,{GROUND}" fill="{p["bld"][3]}" opacity="0.35"/>',
                f'<polygon points="0,{GROUND} 150,1090 330,1180 520,1060 700,1190 900,1100 1080,1190 1080,{GROUND}" fill="{p["bld"][4]}" opacity="0.25"/>']
    else:
        out += [f'<circle cx="800" cy="340" r="110" fill="{p["sun"]}" opacity="0.9"/>',
                f'<ellipse cx="260" cy="380" rx="150" ry="46" fill="#fff" opacity="0.6"/><ellipse cx="350" cy="350" rx="110" ry="42" fill="#fff" opacity="0.6"/>',
                f'<ellipse cx="900" cy="640" rx="140" ry="40" fill="#fff" opacity="0.5"/>',
                f'<path d="M0 {GROUND} C150 1060 300 1060 450 1150 C600 1030 800 1030 1080 1160 L1080 {GROUND} Z" fill="{p["bld"][3]}" opacity="0.28"/>']
    out.append(f'<rect x="-300" y="{GROUND}" width="{W + 600}" height="{H - GROUND}" fill="url(#gnd)"/>')
    out.append(f'<path d="M-300 {GROUND} H{W + 300}" stroke="{p["ink"]}" stroke-opacity="0.25" stroke-width="4"/>')
    return "".join(out)


# ---------------------------------------------------------------- characters
def character(S, cid, skin=0, hair=0, cloth=0, accent=None, glasses=False, bun=False):
    """A person, feet at (0, 0): head with face, neck, torso in clothing with a collar, two arms ending in hands, two legs ending in shoes."""
    p = S["pal"]
    sk, hr, cl = p["skins"][skin % 3], p["hair"][hair % 3], p["cloth"][cloth % 4]
    ac = accent or p["cloth"][(cloth + 1) % 4]
    dark, pants, line = shade(cl, -0.25), shade(p["ink"], 0.1), p["ink"]
    o = ink(S)
    if S["shape"] == "poly":
        return _character_poly(S, cid, sk, hr, cl, ac, glasses, bun)
    gl = (f'<circle cx="-18" cy="-86" r="19" fill="none" stroke="{line}" stroke-width="5"/><circle cx="26" cy="-86" r="19" fill="none" stroke="{line}" stroke-width="5"/>'
          f'<path d="M1 -86 H7" stroke="{line}" stroke-width="5"/>') if glasses else ""
    hair_extra = f'<circle cx="-4" cy="-152" r="26" fill="{hr}"{o}/>' if bun else ""
    return (
        f'<g id="{cid}-body">'
        f'<g id="{cid}-legL"><rect x="-40" y="-170" width="32" height="160" rx="15" fill="{pants}"{o}/><ellipse cx="-14" cy="-8" rx="34" ry="15" fill="{line}"{o}/></g>'
        f'<g id="{cid}-legR"><rect x="8" y="-170" width="32" height="160" rx="15" fill="{pants}"{o}/><ellipse cx="34" cy="-8" rx="34" ry="15" fill="{line}"{o}/></g>'
        f'<g transform="translate(-52 -318)"><g id="{cid}-armL"><rect x="-14" y="0" width="28" height="124" rx="14" fill="{dark}"{o}/><circle cx="0" cy="134" r="19" fill="{sk}"{o}/></g></g>'
        f'<rect x="-60" y="-356" width="120" height="212" rx="46" fill="{cl}"{o}/>'
        f'<rect x="-60" y="-356" width="120" height="36" rx="18" fill="{ac}"{o}/>'
        f'<rect x="-60" y="-190" width="120" height="18" fill="{shade(cl, -0.2)}" opacity="0.8"/>'
        f'<g transform="translate(52 -318)"><g id="{cid}-armR"><rect x="-14" y="0" width="28" height="124" rx="14" fill="{cl}"{o}/><circle cx="0" cy="134" r="19" fill="{sk}"{o}/>'
        f'<ellipse cx="14" cy="126" rx="9" ry="12" fill="{sk}"{o}/></g></g>'
        f'<g transform="translate(0 -350)"><g id="{cid}-head">'
        f'<rect x="-17" y="-34" width="34" height="42" rx="12" fill="{shade(sk, -0.12)}"{o}/>'
        f'<circle cx="-54" cy="-86" r="12" fill="{sk}"{o}/><circle cx="54" cy="-86" r="12" fill="{sk}"{o}/>'
        f'<ellipse cx="0" cy="-90" rx="56" ry="62" fill="{sk}"{o}/>'
        f'<path d="M-60 -92 C-64 -164 64 -164 60 -92 C46 -128 -34 -130 -60 -92 Z" fill="{hr}"{o}/>{hair_extra}'
        f'<g id="{cid}-eyes"><ellipse cx="-18" cy="-86" rx="11" ry="13" fill="#fff"/><ellipse cx="26" cy="-86" rx="11" ry="13" fill="#fff"/>'
        f'<circle cx="-14" cy="-85" r="6.5" fill="{line}"/><circle cx="30" cy="-85" r="6.5" fill="{line}"/>'
        f'<circle cx="-12" cy="-88" r="2" fill="#fff"/><circle cx="32" cy="-88" r="2" fill="#fff"/></g>{gl}'
        f'<path d="M-32 -108 Q-18 -118 -4 -109" fill="none" stroke="{hr}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M12 -109 Q26 -118 40 -108" fill="none" stroke="{hr}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M4 -80 Q14 -66 4 -62" fill="none" stroke="{shade(sk, -0.3)}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M-14 -46 Q8 -30 30 -48" fill="none" stroke="{line}" stroke-width="5" stroke-linecap="round"/>'
        f'</g></g></g>')


def _character_poly(S, cid, sk, hr, cl, ac, glasses, bun):
    """The same person in flat-shaded facets: hexagon head, trapezoid torso, diamond hands."""
    line = S["pal"]["ink"]
    lt, dk = shade(cl, 0.18), shade(cl, -0.25)
    pants = shade(line, 0.15)
    gl = '<polygon points="-30,-96 -8,-96 -8,-76 -30,-76" fill="none" stroke="#fff" stroke-width="4"/><polygon points="14,-96 36,-96 36,-76 14,-76" fill="none" stroke="#fff" stroke-width="4"/>' if glasses else ""
    bn = f'<polygon points="-18,-160 8,-160 14,-140 -24,-140" fill="{hr}"/>' if bun else ""
    return (
        f'<g id="{cid}-body">'
        f'<g id="{cid}-legL"><polygon points="-42,-170 -8,-170 -10,-12 -40,-12" fill="{pants}"/><polygon points="-42,-14 -4,-14 -2,6 -50,6" fill="{line}"/></g>'
        f'<g id="{cid}-legR"><polygon points="8,-170 42,-170 40,-12 10,-12" fill="{shade(pants, -0.2)}"/><polygon points="6,-14 44,-14 52,6 4,6" fill="{line}"/></g>'
        f'<g transform="translate(-52 -318)"><g id="{cid}-armL"><polygon points="-14,0 14,0 12,124 -12,124" fill="{dk}"/><polygon points="0,112 18,134 0,156 -18,134" fill="{sk}"/></g></g>'
        f'<polygon points="-62,-356 62,-356 50,-146 -50,-146" fill="{cl}"/><polygon points="-62,-356 0,-356 0,-146 -50,-146" fill="{lt}"/>'
        f'<polygon points="-62,-356 62,-356 58,-322 -58,-322" fill="{ac}"/>'
        f'<g transform="translate(52 -318)"><g id="{cid}-armR"><polygon points="-14,0 14,0 12,124 -12,124" fill="{cl}"/><polygon points="0,112 18,134 0,156 -18,134" fill="{sk}"/>'
        f'<polygon points="14,122 26,130 14,142" fill="{shade(sk, -0.2)}"/></g></g>'
        f'<g transform="translate(0 -350)"><g id="{cid}-head">'
        f'<polygon points="-16,-34 16,-34 18,8 -18,8" fill="{shade(sk, -0.2)}"/>'
        f'<polygon points="0,-152 52,-122 52,-58 0,-28 -52,-58 -52,-122" fill="{sk}"/><polygon points="0,-152 -52,-122 -52,-58 0,-28" fill="{shade(sk, 0.14)}"/>'
        f'<polygon points="-56,-100 0,-156 56,-100 36,-122 -30,-124" fill="{hr}"/>{bn}'
        f'<g id="{cid}-eyes"><polygon points="-30,-90 -10,-96 -6,-82 -26,-78" fill="#fff"/><polygon points="14,-96 34,-90 30,-78 10,-82" fill="#fff"/>'
        f'<polygon points="-20,-90 -12,-91 -12,-82 -20,-82" fill="{line}"/><polygon points="22,-91 30,-90 30,-82 22,-82" fill="{line}"/></g>{gl}'
        f'<polygon points="2,-84 12,-64 0,-62" fill="{shade(sk, -0.28)}"/>'
        f'<polygon points="-18,-50 0,-42 22,-52 20,-46 0,-36 -16,-44" fill="{line}"/>'
        f'</g></g></g>')


# ---------------------------------------------------------------- buildings and props
def building(S, bid, x, w, h, i=0):
    """A building standing on the ground line at x (its left edge), w wide, h tall. Windows are `<bid>-win` (they light up)."""
    p = S["pal"]
    c = p["bld"][i % len(p["bld"])]
    y = GROUND
    rows, cols = max(2, h // 90), max(2, w // 70)
    if S["shape"] == "poly":
        d = 46      # isometric depth
        wins = "".join(f'<polygon points="{x + 14 + cx * (w - 28) / cols},{y - 30 - ry * 84} {x + 14 + cx * (w - 28) / cols + 22},{y - 30 - ry * 84} {x + 14 + cx * (w - 28) / cols + 22},{y - 56 - ry * 84} {x + 14 + cx * (w - 28) / cols},{y - 56 - ry * 84}" fill="{p["win"]}"/>'
                       for ry in range(rows - 1) for cx in range(cols) if (ry + cx + i) % 3)
        return (f'<g id="{bid}"><polygon points="{x},{y} {x + w},{y} {x + w},{y - h} {x},{y - h}" fill="{c}"/>'
                f'<polygon points="{x + w},{y} {x + w + d},{y - d // 2} {x + w + d},{y - h - d // 2} {x + w},{y - h}" fill="{shade(c, -0.3)}"/>'
                f'<polygon points="{x},{y - h} {x + w},{y - h} {x + w + d},{y - h - d // 2} {x + d},{y - h - d // 2}" fill="{shade(c, 0.3)}"/>'
                f'<g id="{bid}-win">{wins}</g></g>')
    o = ink(S)
    wins = "".join(f'<rect x="{x + 14 + cx * (w - 28) / cols:.0f}" y="{y - h + 24 + ry * 84}" width="26" height="34" rx="4" fill="{p["win"]}"/>' for ry in range(rows - 1) for cx in range(cols) if (ry + cx + i) % 3)
    roof = f'<path d="M{x - 6} {y - h} L{x + w / 2} {y - h - 54} L{x + w + 6} {y - h} Z" fill="{shade(c, -0.2)}"{o}/>' if i % 2 else f'<rect x="{x - 6}" y="{y - h - 18}" width="{w + 12}" height="22" rx="6" fill="{shade(c, -0.2)}"{o}/>'
    return f'<g id="{bid}"><rect x="{x}" y="{y - h}" width="{w}" height="{h}" fill="{c}"{o}/>{roof}<g id="{bid}-win">{wins}</g></g>'


def paper_map(S, mid, x, y, w=330, h=240):
    """A map on a sheet: x, y is its top-left corner; the sheet is `<mid>` (it unrolls by scaleX from the left)."""
    p = S["pal"]
    o = ink(S)
    if S["shape"] == "poly":
        body = f'<polygon points="{x},{y} {x + w},{y + 14} {x + w - 16},{y + h} {x - 10},{y + h - 14}" fill="{p["paper"]}"/><polygon points="{x},{y} {x + w},{y + 14} {x + w - 6},{y + 60} {x},{y + 50}" fill="{shade(p["paper"], -0.08)}"/>'
    else:
        body = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{p["paper"]}"{o}/>'
    marks = (f'<path d="M{x + 30} {y + h - 50} C{x + 90} {y + 60} {x + 170} {y + 200} {x + w - 50} {y + 70}" fill="none" stroke="{p["ink"]}" stroke-width="5" stroke-dasharray="14 12" stroke-linecap="round"/>'
             f'<path d="M{x + w - 78} {y + 44} l36 36 M{x + w - 42} {y + 44} l-36 36" stroke="{p["accent"]}" stroke-width="9" stroke-linecap="round"/>'
             f'<circle cx="{x + 50}" cy="{y + h - 50}" r="13" fill="{p["accent"]}"/>')
    return f'<g id="{mid}">{body}{marks}</g>'


def bulb(S, bid, x, y):
    """A glowing idea: a bulb (circle or hexagon) with a cap and rays. `<bid>` pulses, `<bid>-rays` spins."""
    p = S["pal"]
    o = ink(S)
    rays = "".join(f'<path d="M0 -118 V-158" stroke="{p["sun"]}" stroke-width="10" stroke-linecap="round" transform="rotate({a})"/>' for a in range(0, 360, 45))
    if S["shape"] == "poly":
        glass = f'<polygon points="0,-92 54,-62 54,-8 0,24 -54,-8 -54,-62" fill="{p["sun"]}"/><polygon points="0,-92 -54,-62 -54,-8 0,24" fill="{shade(p["sun"], 0.35)}"/>'
    else:
        glass = f'<circle cx="0" cy="-34" r="58" fill="{p["sun"]}"{o}/>'
    return (f'<g id="{bid}" transform="translate({x} {y})"><g id="{bid}-rays">{rays}</g>{glass}'
            f'<rect x="-26" y="22" width="52" height="34" rx="8" fill="{p["ink"]}"{o}/></g>')


def tower(S, tid, x, y):
    """A small tower icon (the idea, in the thought bubble): `<tid>` grows from its base."""
    p = S["pal"]
    o = ink(S)
    rows = [(0, 120, 36, p["bld"][0]), (-36, 96, 36, p["bld"][1]), (-72, 72, 36, p["bld"][2]), (-108, 48, 36, p["bld"][3])]
    parts = "".join(f'<rect x="{-w / 2}" y="{oy - h}" width="{w}" height="{h}" fill="{c}"{o}/>' for oy, w, h, c in rows)
    return f'<g id="{tid}" transform="translate({x} {y})"><g id="{tid}-in">{parts}<path d="M0 -144 V-186 l34 12 l-34 12" fill="{p["accent"]}"{o}/></g></g>'
