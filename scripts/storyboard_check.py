"""The shot plan (storyboard.json) checked before a single scene is written.

    python -I -X utf8 scripts\\storyboard_check.py <storyboard.json> --film <film dir> [--research <file> ...] [--fit]

The film dir holds narration\\{lines,words}.json (draft or real timing) and, when there is one, film.json. --fit first writes the pauses the
battle holds and fights need into the storyboard. Exit 1 when there is a problem; each line starts with the name of its check.

Format: agents\\examples\\storyboard-zorawar.json. A shot starts at 0 (the first of its scene) or at "at": {"w": word, "nth": 1, "d": offset}
and lasts until the next shot. A battle is listed once ("battles": id, date, mode map|ground|both, outcome stormed|surrendered|routed, present)
and the shots that show it point at it; a map or board shot also gives the "contact" anchor.

Checks (the names the notes ledger cites): outcome (L06), layers (L19), breaks (L20), adjacent (L27), named entity (L28), ending (L29),
source (L32), symbols (L34); and anchor, length, depth, battle, transition, pace, library (P8), fateh (L31), blocks, cast, sfx.
"""
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import battle_plan as bp
import draft_words as dw

ROOT = Path(__file__).resolve().parent.parent

KINDS = ("scene", "map", "board", "fight")
GROUND = ("scene", "fight")                                 # shots that stand on ground and need depth
IN_SCENE = ("whip", "gust", "flagWipe", "fog", "cut")      # prompts\style\transitions.md; a plain cut is the default
EFFECTS = ("whip", "gust", "flagWipe", "fog")
EFFECT_EVERY = 6.0      # at most one effect transition per 6 s of film: every cut a whip or fog read as too busy (Guru Gobind Singh draft, 77 in 202 s)
SHOTS_PER_10S = 3.5     # the three approved films run 3.0-3.2 shots per 10 s; that draft ran 4.2
MODES = ("map", "ground", "both", "detailed")
OUTCOMES = ("stormed", "surrendered", "routed")
SHOT_MIN, SHOT_MAX, BATTLE_MAP_MAX = 1.2, 5.0, 13.0         # v6's longest board holds 12.9 s (L05)
HOLD, FIGHT = 1.0, 1.5                                      # the battle beat, as kit\build.mjs enforces it
FILM_PER_10 = {"shots": 3.0, "texts": 2.5, "sfx": 5.0}      # L38, the pace of Zorawar v6
SCENE_PER_10 = {"shots": 1.5, "texts": 1.25, "sfx": 2.5}
FIGURE_SHARE = 0.7
STILL = {"", "none", "still", "static", "hold", "no move"}
SYMBOLS = {                                                 # symbol: the first year it could be seen
    "nishan-sahib": 1600, "french-tricolour": 1794, "union-jack": 1801, "qing-dragon-flag": 1862, "snow-lion-flag": 1912,
    "khanda-flag": 1930, "pakistan-flag": 1947, "tiranga": 1947, "modern-tank": 2020,
}
BLOCK_SYMBOLS = {"tiranga": "tiranga", "tank": "modern-tank", "nalwaNishan": "khanda-flag"}
NUMBER_WORDS = ("तीन चार पाँच पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस पच्चीस तीस चालीस पचास "
                "साठ सत्तर अस्सी नब्बे सौ हज़ार लाख करोड़").split()
FLAG_BLOCKS = ("nishanSahib", "nalwaNishan")
GREETING = "वाहेगुरु जी का ख़ालसा"
SIKH_BLOCKS = ("akaliRider", "sikh", "sikhMan", "nihangSikh", "nalwaKhalsaFoot", "nalwaKhalsaRider")   # these draw Sikh riders and soldiers by default
AKALI_BLOCKS = ("akaliElephant", "akaliRiderRj")   # these carry Akali Phula Singh / the Maharaja himself, whoever the film is about
SIKH_WORD = re.compile(r"sikh|khalsa|nihang|akali|banda|jassa|kapur|\bdal\b|सिख|ख़ालसा|खालसा|निहंग|अकाली", re.I)


def nfc(s):
    return unicodedata.normalize("NFC", s or "")


# ---------------- inputs ----------------
def load_film(film_dir):
    d = Path(film_dir)
    lines = json.loads((d / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
    wp = d / "narration" / "words.json"
    words = json.loads(wp.read_text(encoding="utf-8")) if wp.is_file() else {l["id"]: dw.draft_line(l["text"], dw.VOICE_PACE["elevenlabs"]) for l in lines}
    f = d / "film.json"
    conf = json.loads(f.read_text(encoding="utf-8")) if f.is_file() else {}
    return {"dir": d, "lines": {l["id"]: l["text"] for l in lines}, "words": words, "conf": conf}


def kit_blocks(root=ROOT):
    d = json.loads((Path(root) / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]
    return set(d) if isinstance(d, dict) else {b.get("id") or b.get("export") for b in d}


def kit_sounds(root=ROOT):
    text = (Path(root) / "kit" / "sfx-table.mjs").read_text(encoding="utf-8")
    table = text.split("export const SFX = {", 1)[1].split("\n};", 1)[0]
    return set(re.findall(r"([A-Za-z]\w*)\s*:\s*\[", table))


def library_entries(root=ROOT):
    f = Path(root) / "prompts" / "library" / "library.json"
    return json.loads(f.read_text(encoding="utf-8")).get("entries", []) if f.is_file() else []


# A Sahibzada who shares an approved person's name. shortcut: the name alone, with no title and no brother beside it, still matches.
NAMESAKE = re.compile(nfc(r"(?:साहिबज़?ाद\S*(?: बाबा)?|बाबा) ज़?ोरावर सिंह|ज़?ोरावर सिंह(?= (?:और|तथा) (?:बाबा )?फ़?तेह सिंह)"
               r"|(?i:(?:sahibzada(?: baba)?|baba) zorawar singh)"))


def _mentions(text, name):
    text = NAMESAKE.sub(" ", nfc(text))
    if name.isascii():
        return re.search(r"(?<![A-Za-z0-9])" + re.escape(name) + r"(?![A-Za-z0-9])", text, re.IGNORECASE) is not None
    return nfc(name) in text


# The Sahibzade and the Panj Pyare are never drawn as figures (a Guru is: a full figure whose face is the kit's glowFace light,
# Razz 2026-12-11). The first list is matched anywhere in a person's id or names; the second only as a whole name, so other men of the
# same name pass.
SACRED = ("साहिबज़ाद", "साहिबजाद", "पंज प्यार", "पाँच प्यार", "पांच प्यार", "sahibzad", "panj pyar")
SACRED_WHOLE = {"अजीत सिंह", "बाबा अजीत सिंह", "जुझार सिंह", "बाबा जुझार सिंह", "बाबा ज़ोरावर सिंह", "बाबा फ़तेह सिंह", "ajit singh", "jujhar singh"}


def _sacred(pid, person):
    names = [nfc(str(n)).strip().lower() for n in [pid, person.get("name", "")] + person.get("say", [])]
    return any(nfc(s) in n for n in names for s in SACRED) or any(n == nfc(w) for n in names for w in SACRED_WHOLE)


# ---------------- timing ----------------
def words_of(sb, film):
    """The film's words with the storyboard's pauses (lines whose take already has them are left as they are)."""
    out = {}
    for lid, entry in film["words"].items():
        p = sb.get("pauses", {}).get(lid)
        if p and not entry.get("paused"):
            try:
                entry = dw.apply_pauses(entry, p)
            except ValueError:
                pass                                        # reported by check()
        out[lid] = entry
    return out


def _hits(entry, word):
    """Indices of the words of a line equal to `word` (pause marks ignored)."""
    return [i for i, w in enumerate(entry["words"]) if dw.strip(w["w"]) == dw.strip(word)]


def _anchor(entry, spec, lead):
    """(seconds inside the scene, word index) for an anchor {"w", "nth", "d"}; ValueError when the word is not in the line."""
    if isinstance(spec, str):
        spec = {"w": spec}
    word, nth = spec.get("w", ""), int(spec.get("nth", 1))
    hits = _hits(entry, word)
    if len(hits) < nth:
        raise ValueError(f'"{word}" #{nth} is not in the line')
    i = hits[nth - 1]
    return round(lead + entry["words"][i]["t"] + float(spec.get("d", 0.0)), 3), i


def _date(s):
    if s in (None, ""):
        return None
    return tuple(int(x) for x in str(s).split("-"))


def after(a, b):
    """True when date a is later than date b, judged only as precisely as both are known."""
    n = min(len(a), len(b))
    return a[:n] > b[:n]


def _refs(shot):
    return [{"id": b} if isinstance(b, str) else b for b in shot.get("battles", [])]


def timeline(sb, film):
    """The shots in film order with their times: [{scene, shot, id, sc, start, end, anchor_i, line, date}] plus per-scene durations."""
    words = words_of(sb, film)
    conf = dict(film["conf"])
    order = [s["id"] for s in sb["scenes"]]
    line = {s["id"]: s["line"] for s in sb["scenes"]}
    lead = conf.get("lead", dw.LEAD)
    drafted = any(w.get("draft") for w in words.values())
    total = None if drafted or conf.get("order") != order else conf.get("total")
    times = dw.scene_times({**conf, "order": order, "line": line, "total": total}, words)
    battles = {b["id"]: b for b in sb.get("battles", [])}
    out, durs, problems = [], {}, []
    for sc in sb["scenes"]:
        dur = times[sc["id"]][1]
        durs[sc["id"]] = dur
        entry = words[sc["line"]]
        row_list = []
        for i, sh in enumerate(sc["shots"]):
            name = f"{sc['id']} {sh['id']}"
            start, wi = 0.0, -1
            if i == 0:
                if sh.get("at"):
                    problems.append(f"anchor: {name}: the first shot of a scene starts with it; remove \"at\"")
            elif not sh.get("at"):
                problems.append(f"anchor: {name}: no \"at\" word to start on")
                start = None
            else:
                try:
                    start, wi = _anchor(entry, sh["at"], lead)
                except ValueError as e:
                    problems.append(f"anchor: {name}: {e}")
                    start = None
            prev = next((r["start"] for r in reversed(row_list) if r["start"] is not None), None)
            if start is not None and prev is not None and start <= prev:
                problems.append(f"anchor: {name}: starts at {start:.2f} s, not after the shot before it ({prev:.2f} s)")
                start = None
            if start is not None and start >= dur:
                problems.append(f"anchor: {name}: starts at {start:.2f} s, after its scene ends ({dur:.2f} s)")
                start = None
            refs = _refs(sh)
            date = sh["date"] if "date" in sh else (battles.get(refs[0]["id"], {}).get("date") if refs else None) or sc.get("date")
            row_list.append({"scene": sc["id"], "shot": sh, "name": name, "sc": sc, "start": start, "end": None, "anchor_i": wi, "line": sc["line"],
                             "date": _date(date), "lead": lead, "entry": entry, "dur_scene": dur})
        for i, r in enumerate(row_list):
            later = [x["start"] for x in row_list[i + 1:] if x["start"] is not None]
            if r["start"] is not None:
                r["end"] = later[0] if later else dur
        out += row_list
    return out, durs, problems


def _contact(r, ref):
    if not ref.get("contact"):
        return None
    try:
        return _anchor(r["entry"], ref["contact"], r["lead"])
    except ValueError:
        return None


def _phases(battle):
    """A detailed battle's steps, in order: {key: phase}."""
    return {str(p.get("key")): p for p in bp.dicts(bp.as_dict(battle.get("field")).get("phases"))}


def battle_shortfalls(sb, rows):
    """Where a battle beat is too short: [{line, kind, need, next_i, from_i, message}]. next_i is the word the following shot starts on."""
    battles = {b["id"]: b for b in sb.get("battles", [])}
    out = []
    for i, r in enumerate(rows):
        sh = r["shot"]
        if r["start"] is None:
            continue
        nxt = rows[i + 1] if i + 1 < len(rows) and rows[i + 1]["scene"] == r["scene"] else None
        next_i = nxt["anchor_i"] if nxt and nxt["start"] is not None else len(r["entry"]["words"])
        if sh["kind"] == "fight" and r["end"] - r["start"] < FIGHT - 0.005:
            ids = ", ".join(x["id"] for x in _refs(sh))
            out.append({"line": r["line"], "need": FIGHT - (r["end"] - r["start"]), "next_i": next_i, "from_i": r["anchor_i"],
                        "message": f"battle: {r['name']}: the fight for {ids} lasts {r['end'] - r['start']:.2f} s (needs {FIGHT} s)"})
        if sh["kind"] not in ("map", "board"):
            continue
        for ref in _refs(sh):
            b, c = battles.get(ref["id"]), _contact(r, ref)
            if not b or not c:
                continue
            detailed = b.get("mode") == "detailed"
            if detailed and not _phases(b).get(str(ref.get("phase")), {}).get("contact"):
                continue
            t, wi = c
            if b.get("mode") == "map" or (detailed and ref.get("onBoard")):     # fought where it is shown
                if r["end"] - t < HOLD + FIGHT - 0.005:
                    out.append({"line": r["line"], "need": HOLD + FIGHT - (r["end"] - t), "next_i": next_i, "from_i": wi,
                                "message": f"battle: {r['name']}: {b['id']} is fought on the {sh['kind']} for {r['end'] - t:.2f} s after the contact (needs {HOLD + FIGHT} s hold)"})
            elif nxt and nxt["start"] is not None and nxt["start"] - t < HOLD - 0.005:
                out.append({"line": r["line"], "need": HOLD - (nxt["start"] - t), "next_i": next_i, "from_i": wi,
                            "message": f"battle: {r['name']}: {b['id']}: the board is gone {nxt['start'] - t:.2f} s after the contact (hold {HOLD} s)"})
    return out


def fit_pauses(sb, film, limit=40):
    """The voice waits while a battle plays out: adds the pauses the short beats need to sb["pauses"]. Returns {line: [[word, nth, s]]} added."""
    added = {}
    for _ in range(limit):
        rows, _, _ = timeline(sb, film)
        fixable = [s for s in battle_shortfalls(sb, rows) if s["next_i"] - 1 >= s["from_i"] >= -1]
        if not fixable:
            break
        s = fixable[0]
        words = words_of(sb, film)[s["line"]]["words"]
        k = s["next_i"] - 1
        word = dw.strip(words[k]["w"])
        nth = [i for i, w in enumerate(words) if dw.strip(w["w"]) == word].index(k) + 1
        secs = math.ceil((s["need"] + 0.05) * 20) / 20
        if film["words"][s["line"]].get("paused"):
            break                                           # a real take: kit\tools\pauses.py must put the silence in, not the plan
        table = sb.setdefault("pauses", {}).setdefault(s["line"], [])
        old = next((p for p in table if p[0] == word and p[1] == nth), None)
        if old:
            old[2] = round(old[2] + secs, 2)
        else:
            table.append([word, nth, secs])
        added.setdefault(s["line"], []).append([word, nth, secs])
    return added


# ---------------- the checks ----------------
def check(sb, film, research=None, root=ROOT, plan=None):
    """Every problem of a storyboard, as "check: where: what"."""
    out = []
    blocks, sounds, library = kit_blocks(root), kit_sounds(root), library_entries(root)
    people, things = sb.get("people", {}), sb.get("things", {})
    battles = {}
    for b in sb.get("battles", []):
        if b["id"] in battles:
            out.append(f"battle: {b['id']} is listed twice")
        battles[b["id"]] = b
        if b.get("mode") not in MODES:
            out.append(f"battle: {b['id']}: mode must be one of {', '.join(MODES)}")
        if b.get("outcome") not in OUTCOMES:
            out.append(f"battle: {b['id']}: outcome must be one of {', '.join(OUTCOMES)}")
        if b.get("mode") == "detailed":
            out += _check_field(b, people, research)

    # structure
    ids = [s["id"] for s in sb.get("scenes", [])]
    if len(ids) != len(set(ids)):
        out.append("anchor: two scenes have the same id")
    order = film["conf"].get("order")
    if order and [i for i in order if i in ids] != ids:
        out.append(f"anchor: the scenes must follow the film's order {order}")
    for sc in sb.get("scenes", []):
        if sc.get("line") not in film["words"]:
            out.append(f"anchor: {sc['id']}: line {sc.get('line')} is not in narration")
        sids = [s["id"] for s in sc.get("shots", [])]
        if not sids or len(sids) != len(set(sids)):
            out.append(f"anchor: {sc['id']}: needs shots with ids of their own")
        for sh in sc.get("shots", []):
            if sh.get("kind") not in KINDS:
                out.append(f"anchor: {sc['id']} {sh.get('id')}: kind must be one of {', '.join(KINDS)}")
    if out and any("not in narration" in p or "needs shots" in p for p in out):
        return out
    for lid, items in sb.get("pauses", {}).items():
        entry = film["words"].get(lid)
        for word, nth, _ in items:
            if not entry or len(_hits(entry, word)) < nth:
                out.append(f"anchor: pauses: \"{word}\" #{nth} is not in {lid}")

    rows, durs, probs = timeline(sb, film)
    out += probs
    out += _check_names_and_looks(sb, rows, people, library, blocks, sounds)
    out += _check_sides(sb, rows, people)
    out += _check_length(rows)
    out += _check_depth(rows, durs)
    out += _check_layers(rows)
    out += _check_battles(sb, rows, battles)
    out += _check_outcome(rows, battles, people)
    out += _check_symbols(sb, rows, battles)
    out += _check_breaks(rows)
    out += _check_adjacent(rows)
    out += _check_named(sb, rows, people, things, library, film)
    out += _check_source(sb, rows, film, research)
    out += _check_transitions(rows)
    out += _check_pace(rows, durs)
    out += _check_ending(sb, rows)
    if plan is not None:
        out += bp.match(plan, sb)
    return out


def _check_field(battle, people, research):
    """The board of a detailed battle: sides, units, terrain and phases that the kit can draw, every number sourced."""
    out, field = [], battle.get("field")
    bad = lambda msg: out.append(f"battle: {battle['id']}: {msg}")
    if not isinstance(field, dict):
        bad("mode detailed needs its \"field\" (sides, units, terrain, phases)")
        return out
    body = bp.norm(research) if research else None

    def number(where, entry, key):
        if entry.get(key) is None:
            return
        if not entry.get("quote"):
            bad(f"{where}: the number {entry[key]} has no quote")
        elif body is not None and bp.norm(entry["quote"]) not in body:
            bad(f"{where}: the quote \"{entry['quote']}\" is not in the research")

    def point(where, p):
        if not (isinstance(p, list) and len(p) == 2 and all(isinstance(v, (int, float)) and -60 <= v <= 160 for v in p)):
            bad(f"{where}: {p} is not a board point [x, y] in -60..160")
            return False
        return True

    sides, units, phases = bp.dicts(field.get("sides")), bp.dicts(field.get("units")), bp.dicts(field.get("phases"))
    role = {str(s.get("key")): s.get("role") for s in sides}
    if len(sides) < 2 or list(role.values()).count("hero") != 1:
        bad("the field needs at least 2 sides and exactly one hero side")
    for s in sides:
        number(f"side {s.get('key')}", bp.as_dict(s.get("total")), "n")
        if s.get("leader") is not None and str(s["leader"]) not in people:
            bad(f"side {s.get('key')}: leader {s['leader']} is not in the people table")
    keys = set()
    for u in units:
        key, side = str(u.get("key")), str(u.get("side"))
        where = f"unit {key}"
        if key in keys:
            bad(f"{where} is listed twice")
        keys.add(key)
        if side not in role:
            bad(f"{where}: unknown side {side}")
        if u.get("kind") not in bp.UNIT_KINDS:
            bad(f"{where}: unknown kind {u.get('kind')} (one of {', '.join(bp.UNIT_KINDS)})")
        number(where, u, "n")
        if point(where, u.get("at")) and side in role:
            if role[side] == "hero" and u["at"][1] < 55:
                bad(f"{where}: the hero's side lines up at the bottom of the board (y 55 or more)")
            elif role[side] != "hero" and u["at"][1] > 45:
                bad(f"{where}: the other side lines up at the top of the board (y 45 or less)")
    for t in bp.dicts(field.get("terrain")):
        for p in ([t["at"]] if "at" in t else []) + (t["pts"] if isinstance(t.get("pts"), list) else []):
            point(f"terrain {t.get('kind')}", p)
    if len(phases) < 3:
        bad(f"the field needs at least 3 phases, it has {len(phases)}")
    if phases and (phases[0].get("key") != "p0" or phases[0].get("moves") or phases[0].get("contact")):
        bad("the first phase is p0, the lineup: no moves and no contact")
    for p in phases:
        where = f"phase {p.get('key')}"

        def unit(x):
            if str(x) not in keys:
                bad(f"{where}: unknown unit {x}")

        for m in bp.dicts(p.get("moves")):
            unit(m.get("unit"))
            for spot in [m.get("to")] + (m["via"] if isinstance(m.get("via"), list) else []):
                point(where, spot)
            left = m.get("left", 1)
            if not (isinstance(left, (int, float)) and 0.05 <= left <= 1):
                bad(f"{where}: left is the share of the block still standing, 0.05 to 1, not {left}")
        if p.get("contact"):
            contact = bp.as_dict(p["contact"])
            if not (isinstance(contact.get("atk"), list) and isinstance(contact.get("def"), list) and contact["atk"] and contact["def"]):
                bad(f"{where}: a contact is {{\"atk\": [units], \"def\": [units]}}")
            else:
                for x in contact["atk"] + contact["def"]:
                    unit(x)
        for side, loss in bp.as_dict(p.get("losses")).items():
            if side not in role:
                bad(f"{where}: losses name an unknown side {side}")
            number(where, bp.as_dict(loss), "lost")
    return out


def _check_names_and_looks(sb, rows, people, library, blocks, sounds):
    out = []
    cast_lib = {e["id"]: e for e in library}
    for pid, p in people.items():
        if p.get("library") and p["library"] not in cast_lib:
            out.append(f"library: people.{pid}: no library entry {p['library']}")
        names = [p.get("name", "")] + p.get("say", [])
        for e in library:
            if e["kind"] == "cast" and (pid == e["id"] or any(_mentions(n, m) for n in names for m in e["names"])) and p.get("library") != e["id"]:
                out.append(f"library: people.{pid} is an approved look: give it \"library\": \"{e['id']}\" and draw it from that card")
                break
    approved = {e["id"].lower() for e in library if e["kind"] == "cast"} | {n.lower() for e in library if e["kind"] == "cast" for n in e["names"]}
    approved |= {k.lower() for k, p in people.items() if p.get("library")}
    for r in rows:
        sh = r["shot"]
        for b in sh.get("blocks", []):
            if b not in blocks:
                out.append(f"blocks: {r['name']}: unknown block {b}")
        for c in sh.get("cast", []):
            if c not in people:
                out.append(f"cast: {r['name']}: {c} is not in the people table")
            elif _sacred(c, people[c]):
                out.append(f"respect: {r['name']}: {c} is a Sahibzada or one of the Panj Pyare, who are never drawn: "
                           f"take it out of \"cast\" and show what stands for it in \"stands_for\" (the Nishan Sahib, arrows, a kalgi, light on the fort)")
        for n in sh.get("sfx", []):
            if n not in sounds:
                out.append(f"sfx: {r['name']}: unknown sound {n} (the kit has {', '.join(sorted(sounds))})")
        for new in sh.get("new", []):
            nid = str(new.get("id", "?"))
            if nid.lower() in approved or str(new.get("of", "")).lower() in approved:
                out.append(f"library: {r['name']}: new drawing {nid} is an approved library entry: draw it from its card, not new")
            if not new.get("reason"):
                out.append(f"library: {r['name']}: new drawing {nid} has no reason")
    return out


def _shot_text(sh):
    parts = [sh.get("setting", ""), sh.get("shows", ""), (sh.get("figures") or {}).get("doing", ""), *map(str, (sh.get("stands_for") or {}).values())]
    return " ".join(str(p) for p in parts)


def _check_sides(sb, rows, people):
    """A Sikh block draws Sikhs and an Akali block draws Akali himself: neither may stand in for another army or for plain cavalry."""
    out = []
    about_akali = "akali" in (str(sb.get("title", "")) + " ".join(people)).lower()
    for r in rows:
        sh = r["shot"]
        blocks = sh.get("blocks", [])
        if not about_akali:
            for b in blocks:
                if b in AKALI_BLOCKS:
                    out.append(f"side: {r['name']}: {b} draws Akali Phula Singh (a rider, or the one on the elephant): this film is not about him; draw it another way")
        if SIKH_WORD.search(_shot_text(sh)):
            continue
        for b in blocks:
            if b in SIKH_BLOCKS and not (about_akali and b.startswith("akali")):     # in his own film the Akali's blocks need no word
                out.append(f"side: {r['name']}: {b} draws Sikhs but the shot never says Sikhs are in it; for Nadir's, the Persian or Afghan army use nalwaAfghanRider / nalwaAfghanFoot, "
                           f"for the Mughal army use mughal; or say in \"shows\" that these are Sikhs")
    return out


def _check_length(rows):
    out = []
    for r in rows:
        if r["start"] is None:
            continue
        sh, d = r["shot"], r["end"] - r["start"]
        top = BATTLE_MAP_MAX if sh["kind"] in ("map", "board") and _refs(sh) else SHOT_MAX
        if d < SHOT_MIN - 0.05 and not sh.get("flash_reason"):
            out.append(f"length: {r['name']}: {d:.2f} s (a shot lasts {SHOT_MIN} to {SHOT_MAX:.0f} s, or says why in \"flash_reason\")")
        if d > top + 0.005 and not sh.get("length_reason"):
            out.append(f"length: {r['name']}: {d:.2f} s (a shot lasts {SHOT_MIN} to {top:.0f} s, or says why in \"length_reason\")")
    return out


def _check_depth(rows, durs):
    out = []
    count = lambda rs: {"shots": len(rs), "texts": sum(len(r["shot"].get("texts", [])) for r in rs), "sfx": sum(len(r["shot"].get("sfx", [])) for r in rs)}
    for sid, d in durs.items():
        n = count([r for r in rows if r["scene"] == sid])
        for k, v in n.items():
            need = math.ceil(SCENE_PER_10[k] * d / 10 - 1e-9)
            if v < need:
                out.append(f"depth: {sid}: {v} {k} in {d:.1f} s, needs {need}")
    total = sum(durs.values()) or 1
    for k, v in count(rows).items():
        if v / total * 10 < FILM_PER_10[k]:
            out.append(f"depth: the film has {v / total * 10:.2f} {k} per 10 s, needs {FILM_PER_10[k]}")
    for r in rows:
        if str(r["shot"].get("camera", "")).strip().lower() in STILL:
            out.append(f"depth: {r['name']}: no camera move")
    with_figure = sum(1 for r in rows if (r["shot"].get("figures") or {}).get("count", 0) > 0)
    if rows and with_figure / len(rows) < FIGURE_SHARE:
        out.append(f"depth: only {100 * with_figure / len(rows):.0f} % of the shots hold a figure (needs {100 * FIGURE_SHARE:.0f} %)")
    return out


def _check_layers(rows):
    out = []
    for r in rows:
        sh = r["shot"]
        if sh.get("kind") not in GROUND:
            continue
        if len(sh.get("layers", [])) < 3:
            out.append(f"layers: {r['name']}: {len(sh.get('layers', []))} depth layers (a ground shot needs 3 or more)")
        if not sh.get("life"):
            out.append(f"layers: {r['name']}: no ambient life (birds, smoke, water glints, flags, people)")
    return out


def _contact_time(r, ref, bid):
    """The contact word must be said while this shot is up."""
    if r["start"] is None:
        return []
    c = _contact(r, ref)
    if not c:
        return [f"battle: {r['name']}: {bid}: the contact word is not in the line"]
    if not r["start"] - 0.005 <= c[0] < r["end"]:
        return [f"battle: {r['name']}: {bid}: the contact at {c[0]:.2f} s is not while this shot is up"]
    return []


def _detailed_ref(r, ref, b, nxt, first, i):
    """A map or board shot of a detailed battle. first: {(battle, phase): row of its first board shot}."""
    name, bid, phase = r["name"], b["id"], ref.get("phase")
    if r["shot"]["kind"] == "map":
        return [f"battle: {name}: a map shot only shows where {bid} is: no phase and no contact"] if phase or ref.get("contact") else []
    if phase is None:
        return [f"battle: {name}: {bid} is detailed: the board shot names its \"phase\""]
    step = _phases(b).get(str(phase))
    if step is None:
        return []                                             # reported with the unknown phases of every shot
    new = (bid, str(phase)) not in first                      # a later return to the board needs no contact of its own
    first.setdefault((bid, str(phase)), i)
    if not step.get("contact"):
        return [f"battle: {name}: {bid} phase {phase} has no contact: remove \"contact\""] if ref.get("contact") else []
    if not ref.get("contact"):
        return [f"battle: {name}: {bid} phase {phase} needs its \"contact\" anchor"] if new else []
    out = _contact_time(r, ref, bid)
    follows = (nxt and nxt["scene"] == r["scene"] and nxt["shot"].get("kind") == "fight"
               and any(x["id"] == bid and x.get("phase") == phase for x in _refs(nxt["shot"])))
    if not ref.get("onBoard") and not follows:
        out.append(f"battle: {name}: {bid} phase {phase}: no fight follows the contact in this scene (a fight shot carrying the same id and phase, or \"onBoard\": true)")
    return out


def _check_phases(rows, battles, first):
    """Every phase of a detailed battle is on the board, in order, and then on the ground (the mix)."""
    out = []
    for bid, b in battles.items():
        if b.get("mode") != "detailed":
            continue
        keys = list(_phases(b))
        at = {k: first[(bid, k)] for k in keys if (bid, k) in first}
        out += [f"battle: {bid} phase {k}: no board shot shows it" for k in keys if k not in at]
        if sorted(at, key=at.get) != list(at):
            out.append(f"battle: {bid}: the board shots must show the phases in order ({', '.join(keys)})")
        for n, k in enumerate(keys):
            if k not in at:
                continue
            end = min((at[x] for x in keys[n + 1:] if x in at), default=len(rows))
            ground = any(r["shot"].get("kind") in GROUND and any(x["id"] == bid and str(x.get("phase")) == k for x in _refs(r["shot"]))
                         for r in rows[at[k] + 1:end])
            if not ground:
                out.append(f"battle: {bid} phase {k}: no soldiers' view: after the board, show the same moment on the ground "
                           f"(a scene or fight shot carrying {{\"id\", \"phase\"}})")
    return out


def _check_battles(sb, rows, battles):
    out, seen, first = [], set(), {}
    for i, r in enumerate(rows):
        sh = r["shot"]
        refs = _refs(sh)
        for ref in refs:
            if ref["id"] not in battles:
                out.append(f"battle: {r['name']}: unknown battle {ref['id']}")
        refs = [x for x in refs if x["id"] in battles]
        for ref in refs:
            b = battles[ref["id"]]
            if b.get("mode") == "detailed" and ref.get("phase") is not None and str(ref["phase"]) not in _phases(b):
                out.append(f"battle: {r['name']}: {b['id']} has no phase {ref['phase']}")
        if sh.get("kind") == "fight":
            if len(refs) != 1:
                out.append(f"battle: {r['name']}: a fight shot shows exactly one battle")
            for ref in refs:
                seen.add(ref["id"])
                if battles[ref["id"]].get("mode") == "map":
                    out.append(f"battle: {r['name']}: {ref['id']} is fought on the map (mode map): no fight shot may cut away to it")
            continue
        if sh.get("kind") not in ("map", "board"):
            continue
        nxt = rows[i + 1] if i + 1 < len(rows) else None
        for ref in refs:
            b = battles[ref["id"]]
            seen.add(ref["id"])
            if b.get("mode") == "detailed":
                out += _detailed_ref(r, ref, b, nxt, first, i)
                continue
            if not ref.get("contact"):
                out.append(f"battle: {r['name']}: {b['id']} needs its \"contact\" anchor")
            else:
                out += _contact_time(r, ref, b["id"])
            if b.get("mode") in ("map", "both") and sh["kind"] != "map":
                out.append(f"battle: {r['name']}: {b['id']} has mode {b['mode']}: it is fought on a campaign map shot, not a board")
            if b.get("mode") in ("ground", "both"):
                follows = nxt and nxt["shot"].get("kind") == "fight" and any(x["id"] == b["id"] for x in _refs(nxt["shot"]))
                if not follows:
                    out.append(f"battle: {r['name']}: the {sh['kind']} shows {b['id']} but no fight follows it (mode {b['mode']})")
    for bid in battles:
        if bid not in seen:
            out.append(f"battle: {bid} is never shown (no map, board or fight shot carries it)")
    out += _check_phases(rows, battles, first)
    out += [s["message"] for s in battle_shortfalls(sb, rows)]
    return out


def _check_outcome(rows, battles, people):
    """L06: a burn only if stormed; nobody dead (or unborn) appears."""
    out = []
    for r in rows:
        sh = r["shot"]
        refs = [x["id"] for x in _refs(sh) if x["id"] in battles]
        burn = sh.get("burn")
        if burn or "burning" in sh.get("blocks", []):
            which = burn if isinstance(burn, list) else refs
            if not which:
                out.append(f"outcome: {r['name']}: something burns but the shot carries no stormed battle")
            for bid in which:
                o = battles.get(bid, {}).get("outcome")
                if o != "stormed":
                    out.append(f"outcome: {r['name']} burns {bid}, but its outcome is {o or 'unknown'}: a fire only follows a storming")
        date = r["date"]
        for c in sh.get("cast", []):
            p = people.get(c, {})
            died, born = _date(p.get("died")), _date(p.get("born"))
            memory = sh.get("tribute") and not refs and sh.get("kind") == "scene"
            if date and died and after(date, died) and not memory:
                out.append(f"outcome: {r['name']}: {c} died on {p['died']} and cannot appear in {'-'.join(map(str, date))} (a memory shot says \"tribute\": true)")
            if date and born and after(born, date) and not memory:
                out.append(f"outcome: {r['name']}: {c} was born in {p['born']} and cannot appear in {'-'.join(map(str, date))}")
    for b in battles.values():
        date = _date(b.get("date"))
        for c in b.get("present", []):
            p = people.get(c)
            if p is None:
                out.append(f"cast: battle {b['id']}: {c} is not in the people table")
            elif date and _date(p.get("died")) and after(date, _date(p["died"])):
                out.append(f"outcome: battle {b['id']} ({b['date']}): {c} died on {p['died']} and was not there")
    return out


def _check_symbols(sb, rows, battles):
    """L34: only symbols that existed that year. A film may allow one with a written reason (an approved look)."""
    out = []
    allowed = {a["symbol"] for a in sb.get("allow_symbols", []) if a.get("reason")}
    for r in rows:
        sh = r["shot"]
        used = list(sh.get("symbols", [])) + [BLOCK_SYMBOLS[b] for b in sh.get("blocks", []) if b in BLOCK_SYMBOLS]
        for ref in _refs(sh):
            used += battles.get(ref["id"], {}).get("symbols", [])
        for s in dict.fromkeys(used):
            if s not in SYMBOLS:
                out.append(f"symbols: {r['name']}: unknown symbol {s} (known: {', '.join(SYMBOLS)})")
            elif r["date"] and r["date"][0] < SYMBOLS[s] and s not in allowed:
                out.append(f"symbols: {r['name']}: {s} did not exist in {r['date'][0]} (from {SYMBOLS[s]})")
    return out


def _check_breaks(rows):
    """L20: a wall or bridge is whole until the shot that breaks it, breaks after its cause, with a sound."""
    out, whole = [], set()
    for r in rows:
        sh = r["shot"]
        whole |= set(sh.get("intact", []))
        for b in sh.get("breaks", []):
            what = b.get("what", "?")
            if what not in whole:
                out.append(f"breaks: {r['name']}: the {what} is never shown whole before it breaks (\"intact\")")
            if not b.get("cause"):
                out.append(f"breaks: {r['name']}: the {what} breaks with no cause")
            if b.get("sound") not in sh.get("sfx", []):
                out.append(f"breaks: {r['name']}: the {what} breaks with no sound: name one of the shot's sfx")
    return out


def _check_adjacent(rows):
    """L27: no two adjacent shots with the same setting and cast."""
    key = lambda r: (nfc(str(r["shot"].get("setting", ""))).strip().lower(), tuple(sorted(r["shot"].get("cast", []))), r["shot"].get("kind"))
    return [f"adjacent: {a['name']} and {b['name']} have the same setting and cast: show something new"
            for a, b in zip(rows, rows[1:]) if key(a) == key(b) or not key(b)[0]]


def _occurrences(entry, phrase):
    """Word indices at which a name (one or more words) starts in a line."""
    parts = [dw.strip(p) for p in phrase.split()]
    ws = [dw.strip(w["w"]) for w in entry["words"]]
    return [i for i in range(len(ws) - len(parts) + 1) if ws[i:i + len(parts)] == parts]


def _check_named(sb, rows, people, things, library, film):
    """L28 (named entity): the person or thing a line names is on screen while it is said."""
    out = []
    declared = {p.get("library") for p in people.values()}
    for sc in sb["scenes"]:
        text = film["lines"].get(sc["line"], "")
        for e in library:
            if e["kind"] == "cast" and e["id"] not in declared and any(_mentions(text, n) for n in e["names"]):
                out.append(f"named entity: the line {sc['line']} names {e['title']} (library {e['id']}) but people has no entry for it")
        mine = [r for r in rows if r["scene"] == sc["id"] and r["start"] is not None]
        if not mine:
            continue
        entry = mine[0]["entry"]
        for table, kind in ((people, "person"), (things, "thing")):
            for key, spec in table.items():
                for phrase in spec.get("say", []):
                    for i in _occurrences(entry, phrase):
                        t = mine[0]["lead"] + entry["words"][i]["t"]
                        r = [x for x in mine if x["start"] <= t + 0.3][-1]
                        sh = r["shot"]
                        shown = key in sh.get("stands_for", {}) or key in sh.get("cast" if kind == "person" else "things", [])
                        if kind == "thing":
                            shown = shown or any(_mentions(x, phrase) for x in sh.get("texts", []))
                        if not shown:
                            out.append(f"named entity: {r['name']}: the line says \"{phrase}\" ({key}) while this shot is up and it is not shown "
                                       f"(add it to \"{'cast' if kind == 'person' else 'things'}\", or to \"stands_for\" with what shows it)")
    return list(dict.fromkeys(out))


def _check_source(sb, rows, film, research):
    """L32 (source): every number has a source in the research; a tradition is said as one; फ़तेह is written फ़तेह (L31)."""
    out = []
    norm = lambda s: re.sub(r"\s+", " ", nfc(s).replace("*", "")).strip().lower()
    body = norm(research) if research else None
    digits = re.compile(r"[0-9०-९]")
    for r in rows:
        sh = r["shot"]
        if any(digits.search(t) for t in sh.get("texts", [])) and not sh.get("sources"):
            out.append(f"source: {r['name']}: a number on screen with no source")
        for s in sh.get("sources", []):
            if not s.get("claim") or not s.get("quote"):
                out.append(f"source: {r['name']}: a source is {{\"claim\", \"quote\"}}, the quote copied from the research")
            elif body is not None and norm(s["quote"]) not in body:
                out.append(f"source: {r['name']}: the quote \"{s['quote']}\" is not in the research")
        for t in sh.get("texts", []):
            if re.search(nfc("फ़?तह"), nfc(t)):                  # फ़तह or फतह; फ़तेह has a े between त and ह
                out.append(f"fateh: {r['name']}: write फ़तेह on screen, not \"{t}\"")
    numbers = {dw.strip(n) for n in NUMBER_WORDS}
    for sc in sb["scenes"]:
        text = film["lines"].get(sc["line"], "")
        said = [w for w in dw.script_words(text) if dw.strip(w) in numbers or digits.search(w)]
        if said and not any(r["shot"].get("sources") for r in rows if r["scene"] == sc["id"]):
            out.append(f"source: {sc['id']}: the line says a number ({' '.join(said[:4])}) and no shot of the scene gives its source")
        if (sc.get("tradition") or any(s.get("tradition") for s in sc["shots"])) and not re.search("कहते हैं|कहा जाता|मान्यता|परंपरा|साखी|बताया जाता", nfc(text)):
            out.append(f"source: {sc['id']}: a tradition is said as one: the line needs a marker (मान्यता है, परंपरा है, कहा जाता है…)")
    return out


def _check_transitions(rows):
    out = []
    for i, r in enumerate(rows):
        if i == 0:
            continue
        tr = r["shot"].get("transition") or {}
        kind = tr.get("kind")
        first_of_scene = rows[i - 1]["scene"] != r["scene"]
        if not kind:
            out.append(f"transition: {r['name']}: no transition into this shot")
        elif kind == "cut":
            if first_of_scene and not tr.get("reason"):
                out.append(f"transition: {r['name']}: a cut between scenes needs a written reason (inside a scene a plain cut is the default)")
        elif first_of_scene:
            if kind != "haze" or not re.fullmatch(r"#[0-9a-fA-F]{6}", str(tr.get("color", ""))):
                out.append(f"transition: {r['name']}: the first shot of a scene comes in through a haze: {{\"kind\": \"haze\", \"color\": \"#rrggbb\"}}")
        elif kind not in IN_SCENE:
            out.append(f"transition: {r['name']}: {kind} is not a transition the kit has ({', '.join(IN_SCENE)})")
    return out


def _check_pace(rows, durs):
    """Not too many shots, and few effect transitions: a plain cut is the default, an effect marks a change of place, time or a hit."""
    total = sum(durs.values())
    if not total:
        return []
    out = []
    effects = [r["name"] for r in rows if (r["shot"].get("transition") or {}).get("kind") in EFFECTS]
    allowed = max(1, int(total / EFFECT_EVERY))
    if len(effects) > allowed:
        out.append(f"pace: {len(effects)} effect transitions in {total:.0f} s; at most {allowed} (one per {EFFECT_EVERY:.0f} s): "
                   f"make the others plain cuts {{\"kind\": \"cut\"}}, keep an effect where the place or time changes or on a hit")
    if len(rows) > total / 10 * SHOTS_PER_10S + 0.5:
        out.append(f"pace: {len(rows)} shots in {total:.0f} s is {len(rows) / total * 10:.1f} per 10 s; at most {SHOTS_PER_10S} "
                   f"(at most {int(total / 10 * SHOTS_PER_10S + 0.5)} shots): merge shots that show the same thing")
    return out


def _check_ending(sb, rows):
    """L29 (ending): a Sikh-history film ends on the Khalsa greeting with the Nishan Sahib."""
    if sb.get("theme") != "sikh-history" or not rows:
        return []
    last = rows[-1]["shot"]
    texts = nfc(" ".join(last.get("texts", [])))
    if not (set(last.get("blocks", [])) & set(FLAG_BLOCKS)) or nfc(GREETING) not in texts or nfc("फ़तेह") not in texts or _refs(last):
        return [f"ending: a Sikh-history film ends on a flag finale: the Nishan Sahib ({' or '.join(FLAG_BLOCKS)}) with the texts "
                f"\"{GREETING}\" and \"वाहेगुरु जी की फ़तेह\""]
    return []


def main(argv):
    if len(argv) < 3 or "--film" not in argv:
        print(__doc__)
        return 2
    path = Path(argv[0])
    sb = json.loads(path.read_text(encoding="utf-8"))
    film = load_film(argv[argv.index("--film") + 1])
    research = "\n".join(Path(argv[i + 1]).read_text(encoding="utf-8", errors="replace") for i, a in enumerate(argv) if a == "--research") or None
    if "--fit" in argv:
        added = fit_pauses(sb, film)
        if added:
            path.write_text(json.dumps(sb, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print(f"pauses added: {added}")
    plan = json.loads(Path(argv[argv.index("--battles") + 1]).read_text(encoding="utf-8-sig")) if "--battles" in argv else None
    probs = check(sb, film, research=research, plan=plan)
    for p in probs:
        print("PROBLEM", p)
    rows, durs, _ = timeline(sb, film)
    print(f"storyboard check: {len(rows)} shots in {len(durs)} scenes, {sum(durs.values()):.1f} s, {len(probs)} problems")
    return 1 if probs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
