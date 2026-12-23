"""The Take of a Space film (voiced or silent) and timeline.json: the one place that knows when each Scene, sentence and word happens."""
import json
import wave
from pathlib import Path

from book import voice
from book.story import WORDS_PER_SECOND, words

LEAD, TAIL, PAUSE, RATE, SEED = 0.3, 0.8, 0.35, 48000, 11
MAX_SECONDS = 179
TAGS = {"English": {"sizes": "Sizes to scale, distances not", "true": "Sizes and distances to scale", "none": "Not to scale", "what_if": "What if", "illustration": "Illustration"},
        "Hindi": {"sizes": "आकार सही अनुपात में, दूरियाँ नहीं", "true": "आकार और दूरियाँ सही अनुपात में", "none": "अनुपात में नहीं", "what_if": "मान लीजिए", "illustration": "काल्पनिक चित्र"}}


def r3(v):
    return round(v, 3)


def silent_wav(path, seconds):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(bytes(2 * round(seconds * RATE)))


def silent_take(sentences, folder, language="English"):
    """take.wav (silence) and take.json in `folder`, shaped like book.voice.narrate's, with "silent": true."""
    folder, segments, t = Path(folder), [], 0.0
    for i, text in enumerate(sentences, 1):
        seconds = max(2.0, len(words(text)) / WORDS_PER_SECOND[language] + 0.6)
        start = t + (PAUSE if segments else 0)
        t = start + seconds
        segments.append({"id": f"s{i:02d}", "text": text, "start": r3(start), "end": r3(t), "speech": [r3(start), r3(t)]})
    silent_wav(folder / "take.wav", t)
    take = {"file": str(folder / "take.wav"), "duration": r3(t), "language": language, "silent": True, "segments": segments}
    (folder / "take.json").write_text(json.dumps(take, ensure_ascii=False, indent=1), encoding="utf-8")
    return take


def make_take(plan, request, folder, cfg, narrate=voice.narrate):
    """The film's Take in `folder`: VoiceStudio reads each sentence as one segment, so its times are exact; a silent film gets a silent Take."""
    sentences = [s["text"] for scene in plan["scenes"] for s in scene["sentences"]]
    language = request["language"]
    if not request["voice"]:
        return silent_take(sentences, folder, language)
    profile = (cfg.get("book_narrator_profile_hindi") if language == "Hindi" else None) or cfg["book_narrator_profile"]
    try:
        return narrate(sentences, folder, cfg["voicestudio_url"], profile, SEED, language=language)
    except voice.TooLong as e:
        raise RuntimeError(f"{e}: send the plan back with a note to shorten it") from None


def assemble(plan, take, illustrations=()):
    """timeline.json's content from the plan (with scene_id on each Scene) and the Take. `illustrations` are the body ids drawn from imagination."""
    language = take.get("language", "English")
    tags = TAGS[language]
    facts = {f["id"]: f for f in plan.get("facts", [])}
    heard = iter(take["segments"])
    total = r3(LEAD + take["duration"] + TAIL)
    scenes = []
    for i, sc in enumerate(plan["scenes"]):
        sentences = []
        for s in sc["sentences"]:
            h = next(heard)
            sentences.append({"id": h["id"], "text": s["text"], "start": r3(LEAD + h["start"]), "end": r3(LEAD + h["end"]),
                              "speech": [r3(LEAD + x) for x in h["speech"]], "beat": s["beat"], "label": (s.get("label") or {}).get("text")})
        mine = [tags[sc["scale"]]] if sc["scale"] in tags else []
        mine += [tags["what_if"]] if sc.get("what_if") else []
        mine += [tags["illustration"]] if set(sc["bodies"]) & set(illustrations) else []
        scenes.append({"id": sc["scene_id"], "order": i + 1, "start": sentences[0]["start"] if i else 0, "purpose": sc["purpose"], "scale": sc["scale"],
                       "distances": [{"a": d["a"], "b": d["b"], "km": facts[d["fact"]]["value"]} for d in sc.get("distances", [])],
                       **{key: sc[key] for key in ("subject", "bodies", "set", "camera", "transition")}, "tags": mine, "sentences": sentences, "instructions": []})
    for i, s in enumerate(scenes):
        s["end"] = scenes[i + 1]["start"] if i + 1 < len(scenes) else total
        s["duration"] = r3(s["end"] - s["start"])
    return {"workspace": "space", "duration": total, "title": plan["title"], "silent": bool(take.get("silent")), "language": language, "look": plan["look"], "scenes": scenes}


def validate(tl):
    """Everything wrong with a timeline before it is rendered, each as a sentence; [] when it is sound."""
    errs, seen, end = [], set(), 0
    for s in tl["scenes"]:
        if s["end"] - s["start"] <= 0:
            errs.append(f"scene {s['id']} has a zero or negative length")
        if s["start"] > end + 1e-6:
            errs.append(f"gap of {r3(s['start'] - end)} s before scene {s['id']}")
        if s["start"] < end - 1e-6:
            errs.append(f"overlap of {r3(end - s['start'])} s before scene {s['id']}")
        end = s["end"]
        for n in [s, *s["sentences"]]:
            if n["id"] in seen:
                errs.append(f"id {n['id']} appears twice")
            seen.add(n["id"])
        errs += [f"sentence {n['id']} lies outside scene {s['id']}" for n in s["sentences"] if n["start"] < s["start"] - 1e-6 or n["end"] > s["end"] + 1e-6]
    if abs(end - tl["duration"]) > 1e-6:
        errs.append("the scenes do not cover the film to its end")
    if tl["duration"] > MAX_SECONDS:
        errs.append(f"the film is {tl['duration']} s: over the {MAX_SECONDS} s limit")
    return errs
