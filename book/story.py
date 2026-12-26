"""The Chapter video's three model outputs (analysis, script, scene plan): their shapes, the checks that guard every later stage, and the ask-validate-correct loop.
Everything here is plain code, so each check is tested without a model; the model is a function `ask(prompt) -> text` handed in by the caller.
"""
import json
import re
import uuid

from . import stage

LANGUAGES = ("English", "Hindi")
WORDS_PER_SECOND = {"English": 2.5, "Hindi": 2.3}   # measured on the narrator's takes with a margin: a script that fits by this count fits the real audio
PAUSE = 0.35                # fixed pause between segments (book/voice.py)
TARGET_SECONDS, HARD_LIMIT = 150, 179
HOOK_WORDS = 18             # the hook is one punchy opening sentence


def target_words(language="English"):
    return round(TARGET_SECONDS * WORDS_PER_SECOND[language])
MIN_SEGMENTS, MAX_SEGMENTS = 6, 16
COPY_WORDS = 12             # a run this long copied word for word from the chapter is a large verbatim passage
PURPOSES = ("hook", "context", "point", "example", "takeaway", "conclusion")
LAYOUTS = ("idea", "map", "city", "share", "talk", "walk")
CAMERAS = ("push", "pull", "pan-left", "pan-right")
TRANSITIONS = ("slide", "wipe", "fade")


def words(text):
    return re.findall(r"[\w\u0900-\u0963\u0966-\u097F']+", (text or "").lower())


def estimate_seconds(script, language=None):
    segs = script["segments"]
    return round(sum(len(words(s.get("narration"))) for s in segs) / WORDS_PER_SECOND[language or script.get("language") or "English"] + PAUSE * max(0, len(segs) - 1), 2)


def parse_json(text):
    try:
        return json.loads(text[text.index("{"):text.rindex("}") + 1])
    except ValueError as e:
        raise ValueError(f"no JSON object in the reply ({e})") from None


def _copied(narration, source_grams):
    w = words(narration)
    return any(tuple(w[i:i + COPY_WORDS]) in source_grams for i in range(0, max(0, len(w) - COPY_WORDS + 1)))


def check_analysis(a):
    errs = []
    if not isinstance(a, dict):
        return ["the analysis is not a JSON object"]
    if not str(a.get("central_idea") or "").strip():
        errs.append("central_idea is empty")
    if not (isinstance(a.get("concepts"), list) and 2 <= len(a["concepts"]) <= 8 and all(isinstance(c, str) and c.strip() for c in a["concepts"])):
        errs.append("concepts must be a list of 2 to 8 non-empty strings")
    ex = a.get("examples")
    if not (isinstance(ex, list) and all(isinstance(e, dict) and str(e.get("text") or "").strip() and isinstance(e.get("illustrative"), bool) for e in ex)):
        errs.append("examples must be a list of {text, illustrative: true or false}")
    if not (isinstance(a.get("takeaways"), list) and a["takeaways"] and all(isinstance(t, str) and t.strip() for t in a["takeaways"])):
        errs.append("takeaways must be a non-empty list of strings")
    return errs


def check_script(s, chapter_text, language="English"):
    errs = []
    segs = s.get("segments") if isinstance(s, dict) else None
    if not isinstance(segs, list) or not str(s.get("title") or "").strip():
        return ["the script needs a title and a list of segments"]
    if not MIN_SEGMENTS <= len(segs) <= MAX_SEGMENTS:
        errs.append(f"the script has {len(segs)} segments: {MIN_SEGMENTS} to {MAX_SEGMENTS} are wanted")
    w = words(chapter_text)
    grams = {tuple(w[i:i + COPY_WORDS]) for i in range(0, max(0, len(w) - COPY_WORDS + 1))}
    for i, g in enumerate(segs, 1):
        sid = g.get("id") or f"segment {i}"
        if g.get("id") != f"s{i:02d}":
            errs.append(f"{sid}: segment ids run s01, s02, ... in order")
        if not str(g.get("narration") or "").strip():
            errs.append(f"{sid}: narration is empty")
        elif _copied(g["narration"], grams):
            errs.append(f"{sid}: narration copies {COPY_WORDS} or more words in a row from the chapter: say it in your own words")
        if g.get("purpose") not in PURPOSES:
            errs.append(f"{sid}: purpose must be one of {', '.join(PURPOSES)}")
        if not str(g.get("visual") or "").strip():
            errs.append(f"{sid}: visual is missing")
    if segs and isinstance(segs[0], dict) and segs[0].get("purpose") != "hook":
        errs.append("the first segment must be the hook")
    elif segs and isinstance(segs[0], dict) and len(words(re.split(r"(?<=[.?!।])\s", str(segs[0].get("narration") or "").strip())[0])) > HOOK_WORDS:
        errs.append(f"the hook's first sentence is over {HOOK_WORDS} words: make it one short punchy line")
    if segs and isinstance(segs[-1], dict) and segs[-1].get("purpose") not in ("conclusion", "takeaway"):
        errs.append("the last segment must be the conclusion")
    if all(isinstance(g, dict) for g in segs) and estimate_seconds(s, language) > HARD_LIMIT:
        errs.append(f"the script runs about {estimate_seconds(s, language):.0f} s: the limit is {HARD_LIMIT} s, aim for {TARGET_SECONDS} s ({target_words(language)} words)")
    return errs


def assign_ids(script):
    """A permanent Scene ID per segment, made once: it never changes with the order and is kept when the script is read again."""
    for g in script["segments"]:
        g.setdefault("scene_id", "sc-" + uuid.uuid4().hex[:8])
    return script


def trim(script, limit=HARD_LIMIT, language=None):
    """The script without its last example segments until it fits `limit` seconds; None when it still does not fit, or there is nothing to drop."""
    segs = list(script["segments"])
    while estimate_seconds({"segments": segs}, language or script.get("language")) > limit:
        drop = next((i for i in range(len(segs) - 1, -1, -1) if segs[i]["purpose"] == "example"), None)
        if drop is None:
            return None
        del segs[drop]
    return {**script, "segments": segs}


def check_plan(p, script, theatre=False):
    """theatre: the plan is for the shadow-puppet theatre: every scene has a stage (book/stage.py) instead of a layout and a cast."""
    errs = []
    if not isinstance(p, dict):
        return ["the plan is not a JSON object"]
    chars = {c.get("id"): c for c in p.get("characters") or [] if isinstance(c, dict)}
    if not chars and not theatre:
        errs.append("the plan needs a list of characters")
    for cid, c in ({} if theatre else chars).items():
        if not (isinstance(c.get("skin"), int) and isinstance(c.get("hair"), int) and isinstance(c.get("cloth"), int)):
            errs.append(f"character {cid}: skin, hair and cloth are numbers")
    scenes = p.get("scenes") or []
    ids = [g["id"] for g in script["segments"]]
    seen = [s.get("segment") for s in scenes if isinstance(s, dict)]
    errs += [f"{sid}: no scene for this segment" for sid in ids if sid not in seen]
    errs += [f"{x}: a scene for a segment that does not exist" for x in seen if x not in ids]
    if not errs and seen != ids:
        errs.append("the scenes must follow the order of the segments")
    for s in scenes:
        if not isinstance(s, dict):
            continue
        sid = s.get("segment")
        if theatre:
            narration = next((g["narration"] for g in script["segments"] if g["id"] == sid), "")
            errs += [f"{sid}: {e}" for e in stage.check_stage(s.get("stage"), narration)]
        elif s.get("layout") not in LAYOUTS:
            errs.append(f"{sid}: layout {s.get('layout')!r} is not one of {', '.join(LAYOUTS)}")
        if s.get("camera") not in CAMERAS:
            errs.append(f"{sid}: camera must be one of {', '.join(CAMERAS)}")
        if s.get("transition") not in (None, *TRANSITIONS):
            errs.append(f"{sid}: transition must be null or one of {', '.join(TRANSITIONS)}")
        if theatre:
            continue
        cast = s.get("cast") or {}
        for role in ("a", "b"):
            if role in cast and cast[role] not in chars:
                errs.append(f"{sid}: cast {role} is {cast[role]!r}, which is not in characters")
        if "a" not in cast:
            errs.append(f"{sid}: cast needs role a")
    return errs


def ask_json(ask, prompt, check, tries=2):
    """(object, attempts): asks, validates with `check` (a list of error strings), and on an invalid reply asks once more with the errors named. Raises ValueError with them if still invalid."""
    errors, text = [], prompt
    for n in range(1, tries + 1):
        try:
            obj = parse_json(ask(text))
            errors = check(obj)
        except ValueError as e:
            obj, errors = None, [str(e)]
        if not errors:
            return obj, n
        text = prompt + "\n\nYour previous reply was rejected for these reasons:\n- " + "\n- ".join(errors) + "\nReply again with the complete corrected JSON object only."
    raise ValueError("invalid after a correction: " + "; ".join(errors))
