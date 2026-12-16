"""The order of battle (script\\battles.json): which battle is told in detail, and what its numbers rest on.
One module for the research search, the script writer and the storyboard check, so the rules live in one place."""
import json
import re
import unicodedata
from pathlib import Path

UNIT_KINDS = ("infantry", "cavalry", "guns", "elephants", "archers", "light", "supplies")   # kit\battle.mjs has the same list
ROLES = ("hero", "enemy", "ally")
PLACES = ("left", "centre", "right", "front", "rear", "reserve")


def _nfc(s):
    return unicodedata.normalize("NFC", str(s or ""))


BATTLE_WORDS = re.compile(_nfc(r"\b(battles?|wars?|siege|sieges|fight|conquest|invasion|sack of|jang|jung|yudh|yuddh|ladai|larai)\b"
                               r"|युद्ध|जंग|लड़ाई|लडाई|संग्राम|घेराबंदी|ਜੰਗ|ਯੁੱਧ|ਲੜਾਈ"), re.I)


def battle_film(topic):
    return bool(BATTLE_WORDS.search(_nfc(topic)))


def budget(length_s):
    length = length_s or 180
    return {"phases": max(3, min(10, round(length / 30))), "share": 0.4, "detailed_max": max(1, int(length // 180))}


def norm(s):
    return re.sub(r"\s+", " ", _nfc(s).replace("*", "")).strip().lower()


def research_text(run_dir):
    research = Path(run_dir) / "research"
    files = [research / "DOSSIER.md", *sorted(research.glob("raw/*.md")), *sorted(research.glob("transcripts/*.md"))]
    return "\n".join(f.read_text(encoding="utf-8", errors="replace") for f in files if f.is_file())


def dicts(x):
    """The objects of a list the model wrote; anything else is nothing."""
    return [i for i in x if isinstance(i, dict)] if isinstance(x, list) else []


def as_dict(x):
    return x if isinstance(x, dict) else {}


def validate(plan, research=None, topic="", length_s=None):
    """Every problem of the plan, as "battles.json: ..."."""
    battles = as_dict(plan).get("battles")
    if as_dict(plan).get("version") != 1 or not isinstance(battles, list) or len(dicts(battles)) != len(battles):
        return ['battles.json: it must be {"version": 1, "battles": [ ... ]}, every battle an object']
    out, seen, limits = [], set(), budget(length_s)
    body = None if research is None else norm(research)

    def quoted(where, quote):
        if body is not None and norm(quote) not in body:
            out.append(f"battles.json: {where}: the quote \"{quote}\" is not in the research")

    def number(where, entry, key):
        if entry.get(key) is None:
            return
        if not entry.get("quote"):
            out.append(f"battles.json: {where}: the number {entry[key]} has no quote")
        else:
            quoted(where, entry["quote"])

    for b in battles:
        bid = str(b.get("id"))
        missing = [k for k in ("id", "hi", "date", "detail") if not b.get(k)]
        if missing:
            out.append(f"battles.json: {bid}: needs {', '.join(missing)}")
        if b.get("detail") not in ("detailed", "brief"):
            out.append(f"battles.json: {bid}: detail must be detailed or brief")
        if bid in seen:
            out.append(f"battles.json: {bid} is listed twice")
        seen.add(bid)
    detailed = [b for b in battles if b.get("detail") == "detailed"]
    if battle_film(topic) and not detailed:
        out.append("battles.json: this is a battle film: tell the battle the topic names in detail")
    if len(detailed) > limits["detailed_max"]:
        out.append(f"battles.json: {len(detailed)} detailed battles; at most {limits['detailed_max']} in a film this long (the others are brief)")

    for b in detailed:
        bid = str(b.get("id"))
        sides, units, keys = dicts(b.get("sides")), set(), set()
        if len(sides) < 2 or [s.get("role") for s in sides].count("hero") != 1:
            out.append(f"battles.json: {bid}: needs at least 2 sides and exactly one hero side")
        for s in sides:
            keys.add(str(s.get("key")))
            number(f"{bid} side {s.get('key')}", as_dict(s.get("total")), "n")
            for u in dicts(s.get("units")):
                key = str(u.get("key"))
                where = f"{bid} unit {key}"
                if key in units:
                    out.append(f"battles.json: {where} is listed twice")
                units.add(key)
                if u.get("kind") not in UNIT_KINDS:
                    out.append(f"battles.json: {where}: kind must be one of {', '.join(UNIT_KINDS)}")
                if u.get("place") not in PLACES:
                    out.append(f"battles.json: {where}: place must be one of {', '.join(PLACES)}")
                if not u.get("hi"):
                    out.append(f"battles.json: {where}: needs \"hi\", its name in Devanagari")
                number(where, u, "n")
        phases = dicts(b.get("phases"))
        if len(phases) < 3 or len(phases) > limits["phases"]:
            out.append(f"battles.json: {bid}: {len(phases)} phases; it needs at least 3 and at most {limits['phases']} (the lineup included)")
        if phases and (phases[0].get("key") != "p0" or phases[0].get("units") or phases[0].get("contact")):
            out.append(f"battles.json: {bid}: the first phase is p0, the lineup: no units move and no contact")
        if len({str(p.get("key")) for p in phases}) != len(phases):
            out.append(f"battles.json: {bid}: a phase key is used twice")
        for p in phases:
            where = f"{bid} phase {p.get('key')}"
            contact, moved = as_dict(p.get("contact")), p.get("units") or []
            named = [x for part in (moved, contact.get("atk") or [], contact.get("def") or []) for x in (part if isinstance(part, list) else [part])]
            if p.get("contact") and not (contact.get("atk") and contact.get("def")):
                out.append(f"battles.json: {where}: a contact is {{\"atk\": [units], \"def\": [units]}}")
            for x in dict.fromkeys(map(str, named)):
                if x not in units:
                    out.append(f"battles.json: {where}: unknown unit {x}")
            if p.get("losses") and not isinstance(p["losses"], dict):
                out.append(f"battles.json: {where}: losses is {{side: {{\"lost\", \"quote\"}}}}")
            for side, loss in as_dict(p.get("losses")).items():
                if side not in keys:
                    out.append(f"battles.json: {where}: losses name an unknown side {side}")
                number(where, as_dict(loss), "lost")
            if p.get("quote"):
                quoted(where, p["quote"])
            elif p.get("tradition") is not True:
                out.append(f"battles.json: {where}: needs a quote from the research, or \"tradition\": true")
    return out


def check_file(run_dir, brief):
    path = Path(run_dir) / "script" / "battles.json"
    if not path.is_file():
        return ["battles.json: script/battles.json is missing (write it for every film)"]
    try:
        plan = json.loads(path.read_text(encoding="utf-8-sig"))
    except ValueError as e:
        return [f"battles.json: not JSON: {e}"]
    return validate(plan, research=research_text(run_dir), topic=brief.get("topic", ""), length_s=brief.get("length_s"))


def _plan_numbers(b):
    sides = dicts(b.get("sides"))
    return ({str(u.get("key")): u.get("n") for s in sides for u in dicts(s.get("units"))},
            {str(s.get("key")): as_dict(s.get("total")).get("n") for s in sides},
            [p.get("key") for p in dicts(b.get("phases"))])


def _field_numbers(field):
    return ({str(u.get("key")): u.get("n") for u in dicts(field.get("units"))},
            {str(s.get("key")): as_dict(s.get("total")).get("n") for s in dicts(field.get("sides"))},
            [p.get("key") for p in dicts(field.get("phases"))])


def match(plan, storyboard):
    """The storyboard's detailed battles against the plan, as "battle: ..."."""
    out = []
    planned = {b.get("id"): b for b in dicts(as_dict(plan).get("battles")) if b.get("detail") == "detailed"}
    shown = {b.get("id"): b for b in dicts(storyboard.get("battles")) if b.get("mode") == "detailed"}
    for bid in shown.keys() - planned.keys():
        out.append(f"battle: {bid}: mode detailed, but script/battles.json does not tell it in detail")
    for bid, b in planned.items():
        if bid not in shown:
            out.append(f"battle: {bid}: script/battles.json tells it in detail: list it with \"mode\": \"detailed\" and its \"field\"")
            continue
        for what, want, got in zip(("unit keys and numbers", "side totals", "phases, in order"), _plan_numbers(b), _field_numbers(as_dict(shown[bid].get("field")))):
            if want != got:
                out.append(f"battle: {bid}: the field's {what} differ from script/battles.json: it has {want}, the field has {got}")
    return out
