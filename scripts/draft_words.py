"""Timing from the script, before any voice exists: narration\\words.json at the voice's usual pace.

    python -I -X utf8 scripts\\draft_words.py <film dir> [--voice elevenlabs|scratch] [--silence]

The film's scenes anchor on words (w('word', nth)), so when Whisper times the real take (kit\\tools\\film_words.py) the same scenes
re-flow with no edits. --silence also writes silent voice clips of the draft lengths (marked with voice\\<id>.draft), so the build runs.
film.json "pauses" (the voice waits while a battle plays out) are applied as pauses.py would apply them to a real take.
Real timing and real voice clips are never overwritten.
"""
import copy
import json
import math
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

VOICE_PACE = {"elevenlabs": 2.45, "scratch": 2.0}          # words per second, pauses included (Zorawar v6's take: 2.38)
PAUSE = {",": 0.25, ";": 0.3, ":": 0.3, "…": 0.5, "।": 0.55, ".": 0.5, "?": 0.6, "!": 0.55}
ONSET, TRAIL = 0.25, 0.3
LEAST = 0.16                                               # no word gets less speech than this on average
LEAD, ENDING_HOLD, TAIL, HOOK_TAIL = 0.3, 1.5, 0.9, 0.6    # film.json defaults for a film that has none yet
CLIP_QUIET, TAIL_RANGE = 0.35, (0.4, 1.6)                  # the silence a cut take keeps at its end; the kit's limits for a cut after the last word
MIN_TAIL = 0.3                                              # kit/build.mjs rejects a clip that ends less than 0.25 s before its scene does ("does not fit"); a whole frame of margin


def strip(w):
    """The same word key the kit uses (film.mjs): no pause marks."""
    return re.sub(r"[…।,!?.]", "", unicodedata.normalize("NFC", w))


def _letters(w):
    return len(re.sub(r"[…।,!?.\-\"'“”‘’:;]", "", w))


def script_words(text):
    """The script's words, split the way film_words.py splits them."""
    return [w for w in re.split(r"\s+", text.replace("…", "… ").strip()) if _letters(w)]


def draft_line(text, pace):
    words = script_words(text)
    n = len(words)
    gaps = [PAUSE.get(w.rstrip("\"'”’")[-1:], 0.0) for w in words[:-1]] + [0.0]
    dur = n / pace
    speech = dur - ONSET - TRAIL - sum(gaps)
    if speech < LEAST * n:
        speech = LEAST * n
        dur = ONSET + TRAIL + sum(gaps) + speech
    weights = [_letters(w) + 1.5 for w in words]
    at, out = ONSET, []
    for w, g, k in zip(words, gaps, weights):
        d = speech * k / sum(weights)
        out.append({"w": w, "t": round(at, 3), "e": round(at + d, 3)})
        at += d + g
    return {"dur": round(dur, 3), "onset": ONSET, "words": out, "draft": True, "source": f"draft at {pace} words/s (no voice yet)"}


def apply_pauses(entry, items):
    """A copy of a words.json entry with silence put in after named words: [[word, nth, seconds]] (film.json "pauses")."""
    d = copy.deepcopy(entry)
    plain = entry["words"]
    cuts = []
    for word, nth, secs in items:
        hits = [i for i, w in enumerate(plain) if strip(w["w"]) == strip(word)]
        if len(hits) < nth:
            raise ValueError(f'"{word}" #{nth} is not in the line')
        cuts.append((hits[nth - 1], float(secs)))
    for i, w in enumerate(d["words"]):
        add = sum(secs for at, secs in cuts if i > at)
        w["t"], w["e"] = round(w["t"] + add, 3), round(w["e"] + add, 3)
    d["dur"] = round(d["dur"] + sum(s for _, s in cuts), 3)
    d["paused"] = [{"word": w, "nth": n, "seconds": float(s)} for w, n, s in items]
    return d


def scene_times(film, words):
    """{scene: (start, length)} as the kit's film.mjs computes them: lead + line + tail in whole frames, the last scene takes the rest.
    A film with no total gets the next whole second that leaves the ending its hold."""
    fps, lead, hold = film.get("fps", 30), film.get("lead", LEAD), film.get("endingHold", ENDING_HOLD)
    order, line, tail = film["order"], film["line"], film.get("tail", {})
    frames = {}
    for sid in order[:-1]:
        t = tail.get(sid, HOOK_TAIL if sid == order[0] else TAIL)
        frames[sid] = round((lead + words[line[sid]]["dur"] + t) * fps)
    last = order[-1]
    used = sum(frames.values())
    total = film.get("total") or math.ceil((used / fps) + lead + words[line[last]]["dur"] + hold - 1e-9)
    frames[last] = total * fps - used
    out, at = {}, 0
    for sid in order:
        start = round(at / fps, 3)
        at += frames[sid]
        out[sid] = (start, round(round(at / fps, 3) - start, 3))
    return out


def _film(film_dir):
    f = Path(film_dir) / "film.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.is_file() else {}


def fit_tails(film, words):
    """The tails again, for these clips. A voice that ends in silence (edge-tts: about 1 s) would make the scene hang on after its
    last word, so a normal tail gives up what the clip already has; a tail set by hand stays unless the cut leaves the kit's range."""
    order, tail, fitted = film["order"], dict(film.get("tail", {})), set(film.get("tailFit", []))
    ranges = film.get("tailRange", {})
    for i, sid in enumerate(order[:-1]):
        line = words.get(film["line"][sid]) or {}
        if not line.get("words"):
            continue
        quiet = max(0.0, line["dur"] - line["words"][-1]["e"])
        normal = HOOK_TAIL if i == 0 else TAIL
        before = tail.get(sid, normal)
        ours = sid in fitted or before == normal
        now = round(max(0.0, normal - max(0.0, quiet - CLIP_QUIET)), 3) if ours else before
        low, high = ranges.get(sid) or ranges.get("default") or TAIL_RANGE
        if not low + 0.04 <= now + quiet <= high - 0.04:
            now = round(max(0.0, min(max(normal + CLIP_QUIET, low + 0.05), high - 0.05) - quiet), 3)
        if now < MIN_TAIL:   # a clip that ends in a long silence would otherwise get a tail the build cannot fit; widen this scene's range for it instead
            now = MIN_TAIL
            if now + quiet > high - 0.04:
                ranges = {"default": list(TAIL_RANGE), **ranges}
                ranges[sid] = [low, math.ceil((now + quiet + 0.05) * 10) / 10]
                film["tailRange"] = ranges
        tail[sid] = now
        if now == normal:
            fitted.discard(sid)
        elif ours or now != before:
            fitted.add(sid)
    if tail:
        film["tail"] = tail
    film.pop("tailFit", None)
    if fitted:
        film["tailFit"] = sorted(fitted)
    return film


def fit_total(film_dir, words=None):
    """Fits the tails to the current lines (draft or real), then writes film.json "total" = the whole second they need.
    Returns it, or None without a film.json."""
    film = _film(film_dir)
    if not film.get("order"):
        return None
    words = words or json.loads((Path(film_dir) / "narration" / "words.json").read_text(encoding="utf-8"))
    film = fit_tails(film, words)
    times = scene_times({**film, "total": None}, words)
    last = film["order"][-1]
    film["total"] = int(round(times[last][0] + times[last][1]))
    (Path(film_dir) / "film.json").write_text(json.dumps(film, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return film["total"]


def _silent_clip(path, seconds, cfg):
    subprocess.run([cfg["ffmpeg"], "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{seconds:.3f}",
                    "-c:a", "libmp3lame", "-b:a", "64k", str(path)], check=True)


def silence(film_dir, words, cfg=None):
    """Silent clips the length of `words` for every line that has no real take. Returns the line ids made."""
    cfg = cfg or envcfg.load()
    voice = Path(film_dir) / "voice"
    voice.mkdir(exist_ok=True)
    made = []
    for lid, d in words.items():
        clip, mark = voice / f"{lid}.mp3", voice / f"{lid}.draft"
        if clip.exists() and not mark.exists():
            continue                                        # a real take: keep it
        _silent_clip(clip, d["dur"], cfg)
        mark.write_text("silent draft clip written by scripts/draft_words.py\n", encoding="utf-8")
        made.append(lid)
    return made


_silences = silence                                         # write() has an argument named silence


def write(film_dir, voice="elevenlabs", silence=False, cfg=None):
    """Writes narration\\words.json (and silent clips). Returns {line id: seconds}. Raises RuntimeError over real timing."""
    film_dir = Path(film_dir)
    lines = json.loads((film_dir / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
    wp = film_dir / "narration" / "words.json"
    if wp.is_file():
        old = json.loads(wp.read_text(encoding="utf-8"))
        real = [k for k, v in old.items() if not v.get("draft")]
        if real:
            raise RuntimeError(f"{wp} holds real timing ({', '.join(real[:3])}); delete it first if you really want a draft")
    pauses = _film(film_dir).get("pauses", {})
    out = {}
    for l in lines:
        d = draft_line(l["text"], VOICE_PACE[voice])
        if l["id"] in pauses:
            d = apply_pauses(d, pauses[l["id"]])
        out[l["id"]] = d
    wp.parent.mkdir(parents=True, exist_ok=True)
    wp.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    fit_total(film_dir, out)
    if silence:
        _silences(film_dir, out, cfg=cfg)
    return {k: v["dur"] for k, v in out.items()}


def main(argv):
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 2
    voice = argv[argv.index("--voice") + 1] if "--voice" in argv else "elevenlabs"
    durs = write(argv[0], voice, silence="--silence" in argv)
    print(f"{len(durs)} lines, {sum(durs.values()):.1f} s of draft voice ({voice})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
