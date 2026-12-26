"""Checks of a scene's code that the kit's build cannot make: a block's defaults that put the wrong side on screen (the Nadir film of 2026-12-15).
Each finding is a plain sentence for the scene writer's fix session."""
import re

RIDERS = ("akaliRider", "akaliRiderRj")


def _calls(text, name):
    """Yield the argument text of every `name(...)` call (balanced parentheses)."""
    for m in re.finditer(rf"\b{name}\s*\(", text):
        depth, i = 1, m.end()
        while i < len(text) and depth:
            depth += {"(": 1, ")": -1}.get(text[i], 0)
            i += 1
        yield text[m.end():i - 1]


def lint(text, about_akali=False):
    out = []
    for name in RIDERS:
        for args in _calls(text, name):
            if not re.search(r"\bpal\s*:", args):
                hint = " (you passed `p:`, which only patches colours: the palette is `pal:`)" if re.search(r"\bp\s*:", args) else ""
                out.append(f"{name}(...) has no `pal`, so it draws a Nihang Sikh{hint}: pass the palette of the army it belongs to (`pal: 'afghan'` for Nadir's or an Afghan army)")
    for name in ("nishanSahib", "khalsaFlag"):
        for args in _calls(text, name):
            if re.search(r"\bemblem\s*:\s*(false|0|null)", args):
                out.append(f"{name}(... emblem: false ...): a Sikh flag always has the khanda on its cloth (hard rule): remove it")
    if not about_akali:
        for args in _calls(text, "akaliElephant"):
            if re.search(r"\brider\s*:", args) and not re.search(r"\briderPal\s*:", args):
                out.append("akaliElephant(... rider ...) draws Akali Phula Singh on the elephant: this film is not about him; pass `riderPal` (the army's palette, e.g. 'afghan'), or draw the elephant without `rider`")
    return out
