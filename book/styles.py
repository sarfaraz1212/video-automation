"""The six visual styles of the Book Animation Style clips. A style is data: the art code (art.py) reads it, so every clip draws the same scenes the same way and
only the look changes. `shape` is "round" (soft, drawn shapes) or "poly" (faceted polygons); `filter` is an SVG filter applied to every drawn group;
`texture` is an overlay drawn over the whole frame; `ease` is how the characters move ("steps" is a stop-motion cut-out feel).
"""

STYLES = {
    "flat-vector": {
        "transition": "slide",
        "label": "Flat-vector editorial",
        "shape": "round", "stroke": None, "filter": None, "texture": "none", "ease": "power2.inOut",
        "font": "Montserrat", "caption": {"fill": "#14213d", "weight": 800, "back": "rgba(255,255,255,0.88)"},
        "pal": {"sky": "#f4e9d8", "sky2": "#fbf4e8", "ground": "#e9c46a", "ground2": "#f4a261", "sun": "#e76f51", "ink": "#14213d",
                "skins": ["#f2c9a0", "#c68642", "#8d5524"], "hair": ["#14213d", "#5a3825", "#2b2b2b"], "cloth": ["#2a9d8f", "#e76f51", "#264653", "#e9c46a"],
                "bld": ["#264653", "#2a9d8f", "#e76f51", "#457b9d", "#f4a261"], "win": "#fbf4e8", "paper": "#fff8e7", "accent": "#e76f51"},
    },
    "paper-cut": {
        "transition": "slide",
        "label": "Paper-cut diorama",
        "shape": "round", "stroke": None, "filter": "paper", "texture": "paper", "ease": "steps(10)",
        "font": "Nunito", "caption": {"fill": "#3b2a20", "weight": 900, "back": "rgba(255,244,222,0.92)"},
        "pal": {"sky": "#bfd8d2", "sky2": "#e3efe9", "ground": "#8fb996", "ground2": "#6a994e", "sun": "#f6bd60", "ink": "#3b2a20",
                "skins": ["#f5cba7", "#d59a6a", "#9c6644"], "hair": ["#3b2a20", "#7f5539", "#1b1b1b"], "cloth": ["#e07a5f", "#3d405b", "#81b29a", "#f2cc8f"],
                "bld": ["#e07a5f", "#f2cc8f", "#3d405b", "#81b29a", "#c97b84"], "win": "#fff3d6", "paper": "#fff3d6", "accent": "#e07a5f"},
    },
    "graphic-novel": {
        "transition": "wipe",
        "label": "Graphic-novel ink with halftone",
        "shape": "round", "stroke": {"w": 7, "color": "#111111"}, "filter": "ink", "texture": "halftone", "ease": "power3.out",
        "font": "Oswald", "caption": {"fill": "#111111", "weight": 700, "back": "rgba(255,226,89,0.96)"},
        "pal": {"sky": "#f1ede4", "sky2": "#ffffff", "ground": "#d9d4c7", "ground2": "#b9b3a2", "sun": "#e63946", "ink": "#111111",
                "skins": ["#f0d9c2", "#d4a882", "#a97c5a"], "hair": ["#111111", "#111111", "#2b2b2b"], "cloth": ["#e63946", "#1d3557", "#f1c453", "#457b9d"],
                "bld": ["#1d3557", "#e63946", "#457b9d", "#f1c453", "#a8dadc"], "win": "#f1c453", "paper": "#ffffff", "accent": "#e63946"},
    },
    "watercolour": {
        "transition": "fade",
        "label": "Painterly watercolour",
        "shape": "round", "stroke": None, "filter": "wash", "texture": "paper-soft", "ease": "sine.inOut",
        "font": "EB Garamond", "caption": {"fill": "#33405a", "weight": 600, "back": "rgba(250,246,238,0.85)"},
        "pal": {"sky": "#cfe0ea", "sky2": "#f5ede0", "ground": "#b7c9a8", "ground2": "#98b08a", "sun": "#f2b38c", "ink": "#33405a",
                "skins": ["#efc9ae", "#cf9d7c", "#a37556"], "hair": ["#4a3b52", "#6b4f3b", "#2e2e3a"], "cloth": ["#7aa6c2", "#d98880", "#9ab97a", "#e5c07b"],
                "bld": ["#8aa6c1", "#d9a7a0", "#b3c49a", "#e0c48f", "#9c8fb5"], "win": "#fbf3e3", "paper": "#f7efe0", "accent": "#d98880"},
    },
    "woodblock": {
        "transition": "wipe",
        "label": "Woodblock print",
        "shape": "round", "stroke": {"w": 9, "color": "#1b2a41"}, "filter": "carve", "texture": "wood", "ease": "steps(8)",
        "font": "Playfair Display", "caption": {"fill": "#1b2a41", "weight": 800, "back": "rgba(239,226,196,0.94)"},
        "pal": {"sky": "#efe2c4", "sky2": "#f6edd5", "ground": "#d9b982", "ground2": "#b8935a", "sun": "#c8412b", "ink": "#1b2a41",
                "skins": ["#e8c9a0", "#d1a273", "#b07d4f"], "hair": ["#1b2a41", "#1b2a41", "#3b2f2f"], "cloth": ["#c8412b", "#1b2a41", "#e0a526", "#3f6c8a"],
                "bld": ["#1b2a41", "#c8412b", "#3f6c8a", "#e0a526", "#7a5c3a"], "win": "#efe2c4", "paper": "#f6edd5", "accent": "#c8412b"},
    },
    "low-poly": {
        "transition": "slide",
        "label": "Low-poly isometric",
        "shape": "poly", "stroke": None, "filter": None, "texture": "none", "ease": "power2.inOut",
        "font": "Outfit", "caption": {"fill": "#ffffff", "weight": 700, "back": "rgba(32,30,66,0.82)"},
        "pal": {"sky": "#3a2e6d", "sky2": "#7b5ea7", "ground": "#2d6a6a", "ground2": "#1f4e5f", "sun": "#ffd166", "ink": "#201e42",
                "skins": ["#f4c7a1", "#d49a6a", "#9a6b45"], "hair": ["#201e42", "#5b3a29", "#111111"], "cloth": ["#ef476f", "#06d6a0", "#118ab2", "#ffd166"],
                "bld": ["#118ab2", "#ef476f", "#06d6a0", "#8d6ccf", "#ffd166"], "win": "#ffe9a8", "paper": "#f3eefc", "accent": "#ffd166"},
    },
    "ink-wash": {
        "transition": "fade",
        "label": "Ink wash, drawn stroke by stroke",
        "draw": True,
        "shape": "round", "stroke": {"w": 6, "color": "#1c1a18"}, "filter": "brush", "texture": "paper-soft", "ease": "sine.inOut",
        "font": "EB Garamond", "caption": {"fill": "#1c1a18", "weight": 800, "back": "rgba(244,239,228,0.92)"},
        "pal": {"sky": "#f4efe4", "sky2": "#faf7f0", "ground": "#e2dccd", "ground2": "#d3ccba", "sun": "#b3282d", "ink": "#1c1a18",
                "skins": ["#efe3d0", "#d8c7ac", "#b9a68b"], "hair": ["#1c1a18", "#3a3733", "#55504a"], "cloth": ["#6b6862", "#9a958b", "#3a3733", "#b3282d"],
                "bld": ["#8a867d", "#b4afa4", "#5f5c56", "#a19c91", "#c9c4b8"], "win": "#f4efe4", "paper": "#faf7f0", "accent": "#b3282d"},
    },
    "shadow-puppet": {
        "transition": "fade",
        "label": "Shadow-puppet theatre",
        "theatre": True,
        "shape": "round", "stroke": None, "filter": None, "texture": "none", "ease": "power2.inOut",
        "font": "EB Garamond", "caption": {"fill": "#f6d26b", "weight": 800, "back": "#7a1519"},
        "pal": {"sky": "#f0c968", "sky2": "#fff3c4", "ground": "#7a1519", "ground2": "#7a1519", "sun": "#e0812a", "ink": "#24150f",
                "skins": ["#e9a964", "#d98c50", "#f1c07f"], "hair": ["#24150f"], "cloth": ["#c8362b", "#1f8a82", "#5a9a3c", "#e0812a"],
                "bld": ["#c8362b", "#1f8a82", "#5a9a3c"], "win": "#fff3c4", "paper": "#fff0c8", "accent": "#c8362b"},
    },
}

ORDER = [k for k in STYLES if k not in ("ink-wash", "shadow-puppet")]
