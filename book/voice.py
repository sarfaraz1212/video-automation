"""The Book Animation narrator: VoiceStudio over its local HTTP API, one designed (not cloned) male English voice.

    take = voice.narrate(["First segment.", "Second segment."], folder, url="http://127.0.0.1:3900", profile="85a08f9a", seed=11)

Every segment is made with the same profile, seed and settings, then heard back by VoiceStudio's own speech-to-text. A segment with words missing or
repeated is made again with the next seed (up to `tries`) and the best try is kept. The segments are joined with a fixed pause into one Take whose
segment timings are exact, because each segment is its own audio. Nothing here plays audio. Standard library only.
"""
import array
import difflib
import json
import re
import unicodedata
import urllib.error
import urllib.request
import uuid
import wave
from pathlib import Path

PAUSE = 0.35        # seconds of silence between segments
TRIES = 3           # attempts per segment (the seed goes up by one each time)
ACCEPT = {"English": 1.0, "Hindi": 0.8}   # how much of the words the speech-to-text must hear back: Hindi has several spellings of one word, so it hears it a little differently
SPEED = {"English": 0.95, "Hindi": 0.85}   # a calm explainer pace: the first films were too fast
CODE = {"English": "en", "Hindi": "hi"}  # the language hint VoiceStudio's speech-to-text gets (without it a Hindi take is sometimes written back in Urdu script)
LIMIT = 179         # the hard length limit of a film, in seconds
MARK = "non-commercial voice"   # VoiceStudio's OmniVoice weights are CC-BY-NC: a film voiced with it is not for publishing yet (spec Q25)


class VoiceError(RuntimeError):
    pass


class TooLong(VoiceError):
    pass


def _post(url, fields, files=None, timeout=300):
    """POST multipart/form-data; returns (body, headers). Raises VoiceError with a message that says what to do."""
    boundary = uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode("utf-8"))
    for k, (name, data) in (files or {}).items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + data + b"\r\n")
    body = b"".join(parts) + f"--{boundary}--\r\n".encode()
    req = urllib.request.Request(url, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read(), r.headers
    except urllib.error.HTTPError as e:
        raise VoiceError(f"VoiceStudio refused {url} ({e.code}): {e.read()[:200].decode('utf-8', 'replace')}") from e
    except (urllib.error.URLError, OSError) as e:
        raise VoiceError(f"VoiceStudio is not running at {url.rsplit('/', 1)[0]}: open the app, wait until it says it is ready, then press Retry ({e})") from e


def words(text):
    """Comparable words: letters, digits and Devanagari signs only; case, punctuation and the dot under a Hindi letter (the speech-to-text drops it) do not count."""
    return re.findall(r"[\w\u0900-\u0963\u0966-\u097F']+", unicodedata.normalize("NFC", text.lower()).replace("\u093c", ""))


def speech_span(path, floor=0.02, window=0.02):
    """(first, last) seconds of 16-bit audio in `path` that are louder than `floor` of full scale: where the words really are, inside the segment's silence."""
    with wave.open(str(path)) as w:
        rate, ch, data = w.getframerate(), w.getnchannels(), array.array("h", w.readframes(w.getnframes()))
    step = max(1, int(rate * window)) * ch
    loud = [i for i in range(0, len(data), step) if max(abs(x) for x in data[i:i + step]) > floor * 32768]
    if not loud:
        return 0.0, len(data) / ch / rate
    return round(loud[0] / ch / rate, 3), round(min(len(data), loud[-1] + step) / ch / rate, 3)


def _try(text, url, profile, seed, language, engine, speed=1.0):
    audio, _ = _post(f"{url}/generate", {"text": text, "language": language, "profile_id": profile, "seed": seed, "engine": engine, "speed": speed})
    heard, _ = _post(f"{url}/transcribe", {"language": CODE[language]} if language in CODE else {}, {"audio": ("segment.wav", audio)})
    heard = json.loads(heard).get("text", "")
    if language == "Hindi" and not re.search(r"[\u0900-\u097F]", heard):
        return audio, heard, None        # heard back in Urdu script (spoken Hindi and Urdu are the same words): it cannot be compared with Devanagari
    return audio, heard, difflib.SequenceMatcher(None, words(text), words(heard)).ratio()


def narrate(segments, folder, url, profile, seed, language="English", engine="omnivoice", pause=PAUSE, tries=TRIES, limit=LIMIT, speed=None):
    speed = SPEED.get(language, 1.0) if speed is None else speed
    """Makes the Take for `segments` (a list of texts) in `folder`; returns it as a dict and writes it to take.json too."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    out, frames, params, t = [], [], None, 0.0
    for i, text in enumerate(segments, 1):
        best = None
        for k in range(tries):
            audio, heard, ratio = _try(text, url, profile, seed + k, language, engine, speed)
            if ratio is None:
                best = {"audio": audio, "heard": heard, "ratio": None, "seed": seed + k}
                break
            if best is None or ratio > best["ratio"]:
                best = {"audio": audio, "heard": heard, "ratio": ratio, "seed": seed + k}
            if ratio >= ACCEPT.get(language, 1.0):
                break
        path = folder / f"seg-{i:02d}.wav"
        path.write_bytes(best["audio"])
        with wave.open(str(path)) as w:
            these = (w.getnchannels(), w.getsampwidth(), w.getframerate())
            if params not in (None, these):
                raise VoiceError(f"segment {i} came back as {these}, the others as {params}")
            params = these
            data, seconds = w.readframes(w.getnframes()), w.getnframes() / w.getframerate()
        said = speech_span(path)
        if frames:
            frames.append(b"\x00" * (round(pause * params[2]) * params[0] * params[1]))
            t += pause
        out.append({"id": f"s{i:02d}", "text": text, "start": round(t, 3), "end": round(t + seconds, 3), "speech": [round(t + said[0], 3), round(t + said[1], 3)], "file": str(path), "seed": best["seed"],
                    "attempts": k + 1, "status": "unchecked" if best["ratio"] is None else "ok" if best["ratio"] >= ACCEPT.get(language, 1.0) else "mismatch", "heard": best["heard"]})
        frames.append(data)
        t += seconds
    if t > limit:
        e = TooLong(f"the narration is {t:.1f} s long: the limit is {limit} s")
        e.seconds = round(t, 3)
        raise e
    file = folder / "take.wav"
    with wave.open(str(file), "wb") as w:
        w.setnchannels(params[0])
        w.setsampwidth(params[1])
        w.setframerate(params[2])
        w.writeframes(b"".join(frames))
    take = {"file": str(file), "duration": round(t, 3), "provider": "VoiceStudio", "engine": engine, "profile": profile, "language": language, "speed": speed,
            "pause": pause, "voice_mark": MARK, "segments": out}
    (folder / "take.json").write_text(json.dumps(take, ensure_ascii=False, indent=1), encoding="utf-8")
    return take
