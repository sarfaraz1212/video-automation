"""The Book-owned timeline of a Chapter video, saved in the run folder (timeline.json): one entry per Scene, in order, each with its permanent Scene ID, its times,
the narration segment and audio it plays, who is in it, the camera and the transition. assemble() derives it from the script, the scene plan and the narration take;
validate() is the check that runs before anything is rendered. The editor's own screens need only a time-to-Scene map, which builder.py writes as timing.json.
"""
from .builder import FADE, LEAD, TAIL  # noqa: F401  (FADE: a Scene stays that long under the next one while it comes in)

TOLERANCE = 0.15
AUDIO = "assets/voice/take.wav"


def r3(v):
    return round(v, 3)


def assemble(script, plan, take):
    chars = {c["id"]: {"skin": c["skin"], "hair": c["hair"], "cloth": c["cloth"], "glasses": bool(c.get("glasses", False)), "bun": bool(c.get("bun", False))} for c in plan.get("characters", [])}
    heard = {s["id"]: s for s in take["segments"]}
    by_seg = {s["segment"]: s for s in plan["scenes"]}
    total = r3(LEAD + take["duration"] + TAIL)
    segs = script["segments"]
    starts = [0.0] + [r3(LEAD + heard[g["id"]]["start"]) for g in segs[1:]]
    ends = starts[1:] + [total]
    scenes = []
    for i, g in enumerate(segs):
        sc, h = by_seg[g["id"]], heard[g["id"]]
        scenes.append({"id": g["scene_id"], "order": i + 1, "segment": g["id"], "start": starts[i], "end": ends[i], "duration": r3(ends[i] - starts[i]),
                       "audio": {"file": AUDIO, "start": r3(LEAD + h["start"]), "end": r3(LEAD + h["end"])}, "text": g["narration"], "layout": sc.get("layout", "stage"),
                       "cast": {role: chars[cid] for role, cid in sc.get("cast", {}).items()}, "camera": sc["camera"], "transition": sc.get("transition"),
                       "note": sc.get("note", ""), "instructions": [], **({"stage": sc["stage"]} if "stage" in sc else {})})
    return {"duration": total, "title": script.get("title"), "scenes": scenes}


def validate(tl, take, script, exists, tolerance=TOLERANCE):
    """Everything wrong with a timeline before it is rendered, each as a sentence; [] when it is sound."""
    errs = []
    scenes = tl["scenes"]
    heard = {s["id"] for s in take["segments"]}
    want = {g["id"]: g["scene_id"] for g in script["segments"]}
    seen = set()
    for i, s in enumerate(scenes):
        if s["end"] - s["start"] <= 0 or s.get("duration", 1) <= 0:
            errs.append(f"scene {s['id']} has a negative or zero duration")
        if s["id"] in seen:
            errs.append(f"scene id {s['id']} appears twice")
        seen.add(s["id"])
        if s["segment"] not in heard:
            errs.append(f"scene {s['id']} refers to segment {s['segment']}, which is not in the narration")
        elif want.get(s["segment"]) != s["id"]:
            errs.append(f"scene id {s['id']} is not the Scene ID of {s['segment']} ({want.get(s['segment'])})")
        a = s.get("audio") or {}
        if not exists(a.get("file", "")):
            errs.append(f"the audio file {a.get('file')} of scene {s['id']} is missing")
        if a.get("end", 0) > s["end"] + tolerance:
            errs.append(f"the voice of scene {s['id']} runs past its scene")
        if i and scenes[i - 1]["end"] < s["start"] - 1e-6:
            errs.append(f"gap of {r3(s['start'] - scenes[i - 1]['end'])} s before scene {s['id']}")
        if i and scenes[i - 1]["end"] > s["start"] + 1e-6:
            errs.append(f"overlap of {r3(scenes[i - 1]['end'] - s['start'])} s before scene {s['id']}")
    if scenes and (scenes[0]["start"] != 0 or abs(scenes[-1]["end"] - tl["duration"]) > 1e-6):
        errs.append("the scenes do not cover the film from 0 s to its end (gap)")
    audio_len = LEAD + take["duration"] + TAIL
    if abs(tl["duration"] - audio_len) > tolerance:
        errs.append(f"the film is {tl['duration']} s and its audio {r3(audio_len)} s: more than {tolerance} s of tolerance apart")
    return errs
