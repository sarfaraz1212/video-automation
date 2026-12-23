"""The film plan (plan.json): the rules a plan must pass before anything is made of it, and the permanent Scene IDs."""
import re
import uuid
from pathlib import Path

from book.story import WORDS_PER_SECOND, words

from . import assets

BODIES_DIR = Path(__file__).resolve().parent / "assets" / "bodies"      # custom Bodies of earlier films
BUILDERS = {"star": "a glowing boiling star that lights the Scene (the id sun uses the real surface)", "blackhole": "a black hole with its bright ring and disc",
            "nebula": "soft glowing clouds of gas", "galaxy": "a spiral of stars", "belt": "a belt of rocks around the origin", "orbit": "a thin circle: an orbit line",
            "comet": "a small core with tails pointing away from the sun"}
PURPOSES = ("hook", "context", "point", "comparison", "what-if", "conclusion")
SCALES = ("single", "sizes", "true", "none")
KINDS = ("measured", "estimate", "debated", "computed", "what-if")
NUMBER_WORDS = set("""two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty
sixty seventy eighty ninety hundred thousand million billion trillion hundreds thousands millions billions dozen
दो तीन चार पांच पाँच छह सात आठ नौ दस बीस तीस चालीस पचास सौ हज़ार हजार लाख करोड़ अरब""".split())
TIMES = {"thousand": 1e3, "million": 1e6, "billion": 1e9, "trillion": 1e12, "हज़ार": 1e3, "हजार": 1e3, "लाख": 1e5, "करोड़": 1e7, "अरब": 1e9}


def known(bodies_dir=None, catalogue=None):
    """{id: {what, ...catalogue entry}}: the catalogue without the sky, and the custom Bodies of earlier films (their first line says what each is)."""
    out = {i: e for i, e in (catalogue or assets.catalogue()).items() if e.get("kind") != "sky"}
    for f in sorted(Path(bodies_dir or BODIES_DIR).glob("*.js")):
        first = f.read_text(encoding="utf-8").split("\n")[0]
        out.setdefault(f.stem, {"id": f.stem, "what": first.lstrip("/ *").rstrip(" */"), "kind": "custom", "module": str(f)})
    return out


def radius_km(body, catalogue):
    """The real mean radius of a plan body, or None when it has none."""
    entry = catalogue.get(body["id"], {})
    size = body.get("size_km")
    return entry.get("radius_km") or (size / 2 if _number(size) and size > 0 else None)


def _number(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _text(v):
    return isinstance(v, str) and bool(v.strip())


def _dicts(v):
    return isinstance(v, list) and all(isinstance(x, dict) for x in v)


def _shape(p):
    """The faults that would stop the rules from being read at all."""
    if not isinstance(p, dict):
        return ["the plan is not a JSON object"]
    errs = [f"{key} is missing or is not a list of objects" for key in ("bodies", "facts", "scenes", "questions") if not _dicts(p.get(key))]
    errs += [f"{key} is missing" for key in ("title", "promise") if not _text(p.get(key))]
    if not isinstance(p.get("look"), dict):
        errs.append("look is missing")
    if errs:
        return errs
    for i, s in enumerate(p["scenes"], 1):
        if not _dicts(s.get("sentences")):
            errs.append(f"scene {i}: sentences is missing or is not a list of objects")
        elif not (isinstance(s.get("bodies"), list) and all(isinstance(b, str) for b in s["bodies"])):
            errs.append(f"scene {i}: bodies must be a list of body ids")
        elif not _dicts(s.get("distances") or []):
            errs.append(f"scene {i}: distances must be a list of objects")
        elif any(not (isinstance(x.get("facts", []), list) and all(isinstance(f, str) for f in x.get("facts", [])) and isinstance(x.get("label") or {}, dict)) for x in s["sentences"]):
            errs.append(f"scene {i}: a sentence's facts must be a list of fact ids, and its label an object or null")
    return errs


def _label_numbers(text):
    """Each number of a label, as written ("4.5 billion" -> 4.5e9)."""
    out = []
    for n, word in re.findall(r"(\d[\d,]*(?:\.\d+)?)\s*([^\W\d_]+[\u0900-\u097F]*)?", text):
        out.append(float(n.replace(",", "")) * TIMES.get(word.lower(), 1))
    return out


def _close(a, b, tolerance=0.02):
    return abs(abs(a) - abs(b)) <= tolerance * abs(b)


def check_plan(plan, request, catalogue=None):
    """Every rule of the film plan; each fault names its Scene and sentence. [] when the plan may be built."""
    catalogue = known() if catalogue is None else catalogue
    errs = _shape(plan)
    if errs:
        return errs
    look, scenes, facts = plan["look"], plan["scenes"], {f.get("id"): f for f in plan["facts"]}
    bodies = {b.get("id"): b for b in plan["bodies"]}

    # story
    if len(plan["title"]) > 60:
        errs.append("the title is over 60 characters")
    if not (_number(look.get("stars")) and 0 <= look["stars"] <= 1):
        errs.append("look.stars must be 0 to 1")
    if not (_number(look.get("bloom")) and 0 <= look["bloom"] <= 0.8):
        errs.append("look.bloom must be 0 to 0.8")
    if not _text(look.get("mood")) or not (isinstance(look.get("palette"), list) and look["palette"] and all(isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in look["palette"])):
        errs.append("look needs a mood and a palette of #rrggbb colours")
    if not 2 <= len(scenes) <= 20:
        errs.append(f"the film has {len(scenes)} scenes: 2 to 20 are wanted")
    if [s.get("scene") for s in scenes] != list(range(1, len(scenes) + 1)):
        errs.append("the scenes must be numbered 1, 2, 3 in order")
    said = sum(len(words(str(x.get("text") or ""))) for s in scenes for x in s["sentences"])
    want = request["seconds"] * WORDS_PER_SECOND[request["language"]]
    if not 0.8 * want <= said <= 1.15 * want:
        errs.append(f"the narration has {said} words: {round(0.8 * want)} to {round(1.15 * want)} are wanted for {request['seconds']} seconds")

    for i, b in bodies.items():
        if not (isinstance(i, str) and re.fullmatch(r"[a-z][a-z0-9-]{0,30}", i)):      # the id becomes a file name
            errs.append(f"body {i!r}: an id is lower-case letters, digits and hyphens")
        source = b.get("source")
        if source == "known" and i not in catalogue:
            errs.append(f"body {i}: there is no known body with this id")
        elif source == "builder" and b.get("builder") not in BUILDERS:
            errs.append(f"body {i}: builder must be one of {', '.join(BUILDERS)}")
        elif source == "custom" and not _text(b.get("build")):
            errs.append(f"body {i}: a custom body needs a build text")
        elif source == "custom" and i in catalogue and catalogue[i].get("kind") != "custom":
            errs.append(f"body {i}: a custom body may not take the id of a known body")
        elif source not in ("known", "builder", "custom"):
            errs.append(f"body {i}: source must be known, builder or custom")

    used, beats = set(), set()
    for number, s in enumerate(scenes, 1):
        here = f"scene {number}"
        if not 1 <= len(s["sentences"]) <= 3:
            errs.append(f"{here}: 1 to 3 sentences, not {len(s['sentences'])}")
        for key, allowed in (("purpose", PURPOSES), ("scale", SCALES), ("transition", ("cut", "dip"))):
            if s.get(key) not in allowed:
                errs.append(f"{here}: {key} must be one of {', '.join(allowed)}")
        errs += [f"{here}: {key} is empty" for key in ("set", "camera") if not _text(s.get(key))]
        if s.get("subject") not in s["bodies"]:
            errs.append(f"{here}: the subject {s.get('subject')!r} is not one of the Scene's bodies")
        errs += [f"{here}: the body {b!r} is not in the film's bodies" for b in s["bodies"] if b not in bodies]
        sized = [b for b in s["bodies"] if b in bodies and radius_km(bodies[b], catalogue)]
        if len(sized) >= 2 and s.get("scale") == "single":
            errs.append(f"{here}: {' and '.join(sized)} both have a size, so scale must be sizes, true or none")
        distances = s.get("distances") or []
        if s.get("scale") == "true" and not distances:
            errs.append(f"{here}: scale true needs a distances entry for each pair the camera compares")
        for d in distances:
            used.add(d.get("fact"))
            if d.get("a") not in s["bodies"] or d.get("b") not in s["bodies"] or not _number((facts.get(d.get("fact")) or {}).get("value")):
                errs.append(f"{here}: a distance names two of the Scene's bodies and a fact with a value in km")

        for j, x in enumerate(s["sentences"], 1):
            at, text = f"{here}, sentence {j}", str(x.get("text") or "").strip()
            plain = re.sub(r"(?<=\d)\.(?=\d)", "", text)
            if len(re.findall(r"[.?!।]", plain)) != 1 or plain.rstrip("\"'”’")[-1:] not in tuple(".?!।"):
                errs.append(f"{at}: text must be exactly one sentence with one closing . ? ! or । at its end")
            if len(text.split()) > 22:
                errs.append(f"{at}: {len(text.split())} words, at most 22")
            if number == 1 and j == 1 and len(text.split()) > 14:
                errs.append(f"{at}: the hook's first sentence has at most 14 words")
            beat = " ".join(str(x.get("beat") or "").lower().split())
            if len(beat.split()) < 6:
                errs.append(f"{at}: the beat needs at least 6 words")
            elif beat in beats:
                errs.append(f"{at}: the beat is the same as another sentence's")
            beats.add(beat)
            cited, label = x.get("facts") or [], x.get("label") or {}
            used.update(cited)
            if not cited and 1 < number < len(scenes):
                errs.append(f"{at}: a sentence between the hook and the conclusion cites at least one fact")
            elif not cited and (re.search(r"\d", text) or set(words(text)) & NUMBER_WORDS):
                errs.append(f"{at}: a sentence with a number cites a fact")
            if label:
                if not _text(label.get("text")) or len(label["text"].split()) > 5:
                    errs.append(f"{at}: a label has a text of at most 5 words")
                else:
                    if label.get("fact"):
                        used.add(label["fact"])
                    numbers = _label_numbers(label["text"])
                    value = (facts.get(label.get("fact")) or {}).get("value")
                    if numbers and not (_number(value) and any(_close(n, value) or ("%" in label["text"] and _close(n / 100, value)) for n in numbers)):
                        errs.append(f"{at}: the number in the label {label['text']!r} must equal the value of the fact it names")
            if not s.get("what_if"):
                errs += [f"{at}: the what-if fact {f} belongs in a Scene with what_if true" for f in cited if (facts.get(f) or {}).get("kind") == "what-if"]
    if scenes and scenes[0].get("purpose") != "hook":
        errs.append("scene 1: the first Scene is the hook")
    if scenes and scenes[-1].get("purpose") != "conclusion":
        errs.append(f"scene {len(scenes)}: the last Scene is the conclusion")

    # facts
    if len(facts) != len(plan["facts"]) or not all(_text(i) for i in facts):
        errs.append("every fact needs its own id")
    for i, f in facts.items():
        used.update(x for x in re.findall(r"[A-Za-z_]\w*", str(f.get("formula") or "")) if x != i)
        if not _text(f.get("claim")):
            errs.append(f"fact {i}: the claim is empty")
        if f.get("kind") not in KINDS:
            errs.append(f"fact {i}: kind must be one of {', '.join(KINDS)}")
        if f.get("value") is not None and not _number(f["value"]):
            errs.append(f"fact {i}: value is a number or null")
        if f.get("kind") == "computed" or (f.get("kind") == "what-if" and f.get("value") is not None):
            if not _text(f.get("formula")):
                errs.append(f"fact {i}: a {f['kind']} value needs a formula")
        elif f.get("kind") != "what-if":
            sources = f.get("sources")
            if not (_dicts(sources) and sources and all(_text(x.get(k)) for x in sources for k in ("url", "printed", "near"))):
                errs.append(f"fact {i}: it needs at least one source with url, printed and near")
    errs += [f"fact {i} is used but not listed" for i in sorted(x for x in used if isinstance(x, str) and x not in facts)]
    errs += [f"fact {i} is listed but never used" for i in facts if i not in used]
    for q in plan["questions"]:
        if not (_text(q.get("id")) and _text(q.get("question")) and not str(q["id"]).startswith("fact-")):
            errs.append("every question needs an id (not starting with fact-) and a question")
    return errs


def assign_ids(plan, previous=None):
    """Every Scene gets a permanent scene_id; a revised plan keeps the ID of a Scene whose subject and first sentence are unchanged."""
    key = lambda s: (s.get("subject"), s["sentences"][0]["text"])
    old = {key(s): s["scene_id"] for s in (previous or {}).get("scenes", [])}
    for s in plan["scenes"]:
        s["scene_id"] = old.pop(key(s), None) or "sc-" + uuid.uuid4().hex[:8]
    return plan
