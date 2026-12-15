"""The Book Animation narrator: VoiceStudio over its local HTTP API, one designed (not cloned) male English voice.

    take = voice.narrate(["First segment.", "Second segment."], folder, url="http://127.0.0.1:3900", profile="85a08f9a", seed=11)

Every segment is made with the same profile, seed and settings, then heard back by VoiceStudio's own speech-to-text. A segment with words missing or
repeated is made again with the next seed (up to `tries`) and the best try is kept. The segments are joined with a fixed pause into one Take whose
segment timings are exact, because each segment is its own audio. Nothing here plays audio. Standard library only.
"""
import difflib
import json
import re
import urllib.error
import urllib.request
import uuid
import wave
from pathlib import Path

PAUSE = 0.35        # seconds of silence between segments
TRIES = 3           # attempts per segment (the seed goes up by one each time)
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
    return re.findall(r"[\w']+", text.lower())


def _try(text, url, profile, seed, language, engine):
    audio, _ = _post(f"{url}/generate", {"text": text, "language": language, "profile_id": profile, "seed": seed, "engine": engine})
    heard, _ = _post(f"{url}/transcribe", {}, {"audio": ("segment.wav", audio)})
    heard = json.loads(heard).get("text", "")
    return audio, heard, difflib.SequenceMatcher(None, words(text), words(heard)).ratio()


def narrate(segments, folder, url, profile, seed, language="English", engine="omnivoice", pause=PAUSE, tries=TRIES, limit=LIMIT):
    """Makes the Take for `segments` (a list of texts) in `folder`; returns it as a dict and writes it to take.json too."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    out, frames, params, t = [], [], None, 0.0
    for i, text in enumerate(segments, 1):
        best = None
        for k in range(tries):
            audio, heard, ratio = _try(text, url, profile, seed + k, language, engine)
            if best is None or ratio > best["ratio"]:
                best = {"audio": audio, "heard": heard, "ratio": ratio, "seed": seed + k}
            if ratio == 1.0:
                break
        path = folder / f"seg-{i:02d}.wav"
        path.write_bytes(best["audio"])
        with wave.open(str(path)) as w:
            these = (w.getnchannels(), w.getsampwidth(), w.getframerate())
            if params not in (None, these):
                raise VoiceError(f"segment {i} came back as {these}, the others as {params}")
            params = these
            data, seconds = w.readframes(w.getnframes()), w.getnframes() / w.getframerate()
        if frames:
            frames.append(b"\x00" * (round(pause * params[2]) * params[0] * params[1]))
            t += pause
        out.append({"id": f"s{i:02d}", "text": text, "start": round(t, 3), "end": round(t + seconds, 3), "file": str(path), "seed": best["seed"],
                    "attempts": k + 1, "status": "ok" if best["ratio"] == 1.0 else "mismatch", "heard": best["heard"]})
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
    take = {"file": str(file), "duration": round(t, 3), "provider": "VoiceStudio", "engine": engine, "profile": profile, "language": language,
            "pause": pause, "voice_mark": MARK, "segments": out}
    (folder / "take.json").write_text(json.dumps(take, ensure_ascii=False, indent=1), encoding="utf-8")
    return take
