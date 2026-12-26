"""The one-take text read aloud by a LOCAL model (OmniVoice) instead of an ElevenLabs take made in the browser.

    python -I -X utf8 scripts\\local_take.py <run dir>

Reads <run>\\voice\\ELEVENLABS-one-take.txt (what the video agent writes while it waits for a voice) and saves <run>\\voice\\take.mp3.
After that the video agent carries on exactly as with Razz's own take: it cuts the take into lines, times them, splices his
फ़तेह and renders. Nothing else in the pipeline changes.

How it reads (the recipe of E:\\voice-lab, "omnivoice2" in make_narration.py): Hindi, the reference clip of env.json with its text (since 2026-12-11 line n06 of
the Panj Pyare ElevenLabs take, E:\\voice-lab\\elevenlabs-panj-pyare: the user's base voice for every script),
guidance 3.0, seed 1234, each paragraph sentence by sentence, 0.30 s between sentences and 1.20 s between paragraphs.
A paragraph is a blank line or a <break/> tag in the text. The model runs on the GPU in its own venv (env.json: omnivoice_python);
this file starts itself there when the model is not importable.

Never overwrites a take that is already there. Writes voice\\LOCAL-VOICE.txt: OmniVoice's weights are CC-BY-NC and the voice is a clone
of someone else's, so a film made with it is for timing and comparing only and is never published.
"""
import array
import difflib
import importlib.util
import io
import json
import re
import subprocess
import sys
import unicodedata
import urllib.error
import urllib.request
import uuid
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg

SAMPLE_RATE = 24000
CLAUSE_GAP = 0.18       # between the pieces of one long sentence
SENTENCE_GAP = 0.35     # ElevenLabs' take of the Nadir script: pauses of 0.25 s and more average 0.39 s, never above 0.9 s
PARAGRAPH_GAP = 0.90
MAX_WORDS = 14          # a longer piece is cut at its commas: a local model skips or repeats words in long pieces
SEEDS = (1234, 7, 99, 2024, 31337)
ACCEPT = 0.85           # a piece whose words, heard back by speech-to-text, match the text this well is kept
WORDS_PER_SECOND = 2.5  # the length asked of the model for a piece (the ElevenLabs take of the same script reads 2.50 words a second)
SEED = 1234
GUIDANCE = 3.0
TEXT_NAME = "ELEVENLABS-one-take.txt"
NOTE = ("Local voice (VoiceStudio / OmniVoice, k2-fsa/OmniVoice): the model's weights are CC-BY-NC (non-commercial) and the voice\n"
        "is a clone of someone else's. This take is for timing and for comparing films only: never publish a film made with it.\n")


def paragraphs(text):
    """The paragraphs of the one-take text: split at blank lines and <break/> tags, white space made single."""
    text = re.sub(r"<break[^>]*/>", "\n\n", text)
    parts = re.split(r"\n\s*\n", text)
    return [re.sub(r"\s+", " ", p).strip() for p in parts if p.strip()]


def sentences(par):
    out = [s.strip() for s in re.split(r"(?<=[।?!])\s+", par) if s.strip()]
    return out or [par]


def pieces(sentence):
    """The sentence in pieces of at most MAX_WORDS words, cut at its commas (a piece with no comma stays whole)."""
    parts = [x.strip() for x in re.split(r"(?<=[,;،])\s+", sentence) if x.strip()]
    out = []
    for part in parts:
        if out and len(out[-1].split()) + len(part.split()) <= MAX_WORDS:
            out[-1] += " " + part
        else:
            out.append(part)
    return out or [sentence]


def plan_segments(pars):
    """[("say", text) | ("gap", seconds)]: a short gap between the pieces of a sentence, a longer one between sentences, the longest
    between paragraphs, none at the ends. Every piece is one call to the voice."""
    segs = []
    for pi, par in enumerate(pars):
        if pi:
            segs.append(("gap", PARAGRAPH_GAP))
        for si, s in enumerate(sentences(par)):
            if si:
                segs.append(("gap", SENTENCE_GAP))
            for ci, piece in enumerate(pieces(s)):
                if ci:
                    segs.append(("gap", CLAUSE_GAP))
                segs.append(("say", piece))
    return segs


def _words(text):
    """The words of a text as speech-to-text and the script would agree on them: no marks, no nukta, one case."""
    text = unicodedata.normalize("NFD", text).replace("\u093c", "")
    text = re.sub(r"[^\w\s]|_", " ", unicodedata.normalize("NFC", text))
    return text.lower().split()


def match(said, heard):
    """0..1: how much of the script's wording came back (order kept), less words heard that the script never said (repeats)."""
    a, b = _words(said), _words(heard)
    if not a:
        return 1.0
    got = sum(m.size for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks())
    return max(0.0, got / len(a) - 0.5 * max(0, len(b) - len(a)) / len(a))


def assemble(segments, synth, sr):
    """16-bit mono PCM bytes: every "say" is read by synth(text) (which returns such bytes), every "gap" is silence."""
    out = bytearray()
    for kind, v in segments:
        out += synth(v) if kind == "say" else b"\x00\x00" * round(sr * v)
    return bytes(out)


def write_wav_to(target, pcm, sr):
    with wave.open(target, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm)


def write_wav(path, pcm, sr):
    write_wav_to(str(path), pcm, sr)


def make_take(run_dir, synth, sr, to_mp3, name="take.mp3"):
    """voice\\take.mp3 of a run from its one-take text. Raises FileNotFoundError (no text) or FileExistsError (a take is there)."""
    voice = Path(run_dir) / "voice"
    text_file, take = voice / TEXT_NAME, voice / name
    if take.exists():
        raise FileExistsError(f"{take} is already there: not overwritten")
    if not text_file.is_file():
        raise FileNotFoundError(f"{text_file} is missing: the video agent writes it when it waits for the voice")
    segs = plan_segments(paragraphs(text_file.read_text(encoding="utf-8")))
    if not segs:
        raise ValueError(f"{text_file} has nothing to read")
    wav = voice / "take-local.wav"
    write_wav(wav, assemble(segs, synth, sr), sr)
    to_mp3(wav, take)
    wav.unlink()
    (voice / "LOCAL-VOICE.txt").write_text(NOTE, encoding="utf-8")
    if REPORT:
        weak = [r for r in REPORT if r["score"] < ACCEPT]
        (voice / "voicestudio-report.json").write_text(json.dumps({"pieces": len(REPORT), "weak": len(weak), "rows": REPORT}, ensure_ascii=False, indent=1), encoding="utf-8")
    return take


def ffmpeg_mp3(cfg):
    def to_mp3(wav, mp3):
        r = subprocess.run([cfg["ffmpeg"], "-y", "-loglevel", "error", "-i", str(wav), "-codec:a", "libmp3lame", "-q:a", "2", str(mp3)],
                           capture_output=True, text=True, env=envcfg.child_env(cfg))
        if r.returncode:
            raise RuntimeError("ffmpeg failed: " + (r.stderr or r.stdout).strip()[-300:])
    return to_mp3


def reference(cfg):
    """(reference clip, the words said in it) from env.json."""
    src = cfg["voice_ref_text_from"]
    data = json.loads(Path(src["file"]).read_text(encoding="utf-8"))
    lines = data["lines"] if isinstance(data, dict) else data
    return cfg["voice_ref_audio"], next(l["text"] for l in lines if l["id"] == src["id"])


def omnivoice_synth(cfg):
    """The real voice: synth(text) -> 16-bit PCM bytes at SAMPLE_RATE. Needs torch and omnivoice (the voice-lab venv)."""
    import numpy as np
    import torch
    from omnivoice import OmniVoice
    ref_audio, ref_text = reference(cfg)
    model = OmniVoice.from_pretrained(cfg.get("omnivoice_model", "k2-fsa/OmniVoice"), device_map="cuda:0", dtype=torch.float16)

    def synth(text):
        torch.manual_seed(SEED)
        a = model.generate(text=text, language="hi", ref_audio=ref_audio, ref_text=ref_text, guidance_scale=GUIDANCE)
        wav = np.clip(np.asarray(a[0], dtype=np.float32), -1.0, 1.0)
        return (wav * 32767).astype("<i2").tobytes()
    return synth


REPORT = []   # one row per piece: text, the score of the kept take, the tries it needed


def trim(pcm, sr=SAMPLE_RATE, keep=0.04, floor=0.02):
    """Cut the silence the model leaves at both ends of a piece (it pads to the asked length); the planned gaps are the only pauses."""
    a = array.array("h", pcm)
    lim = max(map(abs, a), default=0) * floor
    loud = [i for i, v in enumerate(a) if abs(v) > lim]
    if not loud:
        return pcm
    k = int(sr * keep)
    return a[max(0, loud[0] - k):loud[-1] + k].tobytes()


def _multipart(fields, files=None):
    boundary = "----vp" + uuid.uuid4().hex
    body = b"".join(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode("utf-8") for k, v in fields.items())
    for k, (name, data) in (files or {}).items():
        body += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + data + b"\r\n"
    return body + f"--{boundary}--\r\n".encode(), f"multipart/form-data; boundary={boundary}"


def voicestudio_synth(cfg, verify=True):
    """synth(text) -> 16-bit PCM bytes at SAMPLE_RATE, read by the VoiceStudio profile of env.json (voicestudio_profile; voicestudio_url,
    default the local app). Each piece is asked for a length (WORDS_PER_SECOND), heard back by VoiceStudio's own speech-to-text and read
    again with another seed when words went missing or came twice, up to len(SEEDS) tries; the best try is kept and written to REPORT."""
    base = cfg.get("voicestudio_url", "http://127.0.0.1:3900").rstrip("/")
    profile = cfg["voicestudio_profile"]

    def post(path, fields, files=None, timeout=900):
        body, ctype = _multipart(fields, files)
        try:
            return urllib.request.urlopen(urllib.request.Request(base + path, body, {"Content-Type": ctype}), timeout=timeout).read()
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"VoiceStudio said: {e.read()[:300].decode('utf-8', 'replace')}")
        except OSError as e:
            raise RuntimeError(f"VoiceStudio is not reachable at {base}: {e}")

    def once(text, seed):
        fields = {"text": text, "profile_id": profile, "language": "Hindi", "seed": str(seed), "num_step": "48", "guidance_scale": "3.0",
                  "duration": f"{max(1.0, len(text.split()) / WORDS_PER_SECOND):.2f}"}
        with wave.open(io.BytesIO(post("/generate", fields))) as w:
            if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SAMPLE_RATE, 1, 2):
                raise RuntimeError(f"VoiceStudio sent {w.getframerate()} Hz, {w.getnchannels()} ch, {w.getsampwidth() * 8} bit: expected {SAMPLE_RATE} Hz mono 16 bit")
            return trim(w.readframes(w.getnframes()))

    def heard(pcm):
        buf = io.BytesIO()
        write_wav_to(buf, pcm, SAMPLE_RATE)
        out = post("/v1/audio/transcriptions", {"model": "whisper-1", "language": "hi"}, {"file": ("piece.wav", buf.getvalue())}, timeout=300)
        return json.loads(out).get("text", "")

    def synth(text):
        best = None
        for tries, seed in enumerate(SEEDS, 1):
            pcm = once(text, seed)
            score = match(text, heard(pcm)) if verify and len(text.split()) >= 4 else 1.0   # speech-to-text writes a short "सत्रह सौ उनतालीस" as 1739: no fair match
            if best is None or score > best[0]:
                best = (score, pcm)
            if score >= ACCEPT:
                break
        REPORT.append({"text": text, "score": round(best[0], 2), "tries": tries})
        return best[1]
    return synth


def main(argv):
    name = "take.mp3"
    if "--out" in argv:                      # --out compare.mp3: a take beside the real one, to listen and compare
        name = argv[argv.index("--out") + 1]
        argv = [a for i, a in enumerate(argv) if a != "--out" and (i == 0 or argv[i - 1] != "--out")]
    if len(argv) != 2:
        print("usage: local_take.py <run dir> [--out name.mp3]", file=sys.stderr)
        return 2
    cfg = envcfg.load()
    synth = None
    if cfg.get("voicestudio_profile"):
        synth = voicestudio_synth(cfg)
    elif importlib.util.find_spec("omnivoice") is None:      # not in this Python: run again in the voice-lab venv
        return subprocess.call([cfg["omnivoice_python"], "-X", "utf8", str(Path(__file__).resolve()), argv[1]], env=envcfg.child_env(cfg))
    try:
        take = make_take(argv[1], synth or omnivoice_synth(cfg), SAMPLE_RATE, ffmpeg_mp3(cfg), name)
    except (FileExistsError, FileNotFoundError, ValueError, RuntimeError) as e:
        print("local_take:", e, file=sys.stderr)
        return 1
    print("take saved:", take)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
