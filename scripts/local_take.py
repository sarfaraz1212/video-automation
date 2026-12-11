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
import importlib.util
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg

SAMPLE_RATE = 24000
SENTENCE_GAP = 0.30
PARAGRAPH_GAP = 1.20
SEED = 1234
GUIDANCE = 3.0
TEXT_NAME = "ELEVENLABS-one-take.txt"
NOTE = ("Local voice (OmniVoice, k2-fsa/OmniVoice, reference clip from the Panj Pyare ElevenLabs take): the model's weights are CC-BY-NC (non-commercial) and the voice\n"
        "is a clone of someone else's. This take is for timing and for comparing films only: never publish a film made with it.\n")


def paragraphs(text):
    """The paragraphs of the one-take text: split at blank lines and <break/> tags, white space made single."""
    text = re.sub(r"<break[^>]*/>", "\n\n", text)
    parts = re.split(r"\n\s*\n", text)
    return [re.sub(r"\s+", " ", p).strip() for p in parts if p.strip()]


def sentences(par):
    out = [s.strip() for s in re.split(r"(?<=[।?!])\s+", par) if s.strip()]
    return out or [par]


def plan_segments(pars):
    """[("say", text) | ("gap", seconds)]: short gaps inside a paragraph, a long one between paragraphs, none at the ends."""
    segs = []
    for pi, par in enumerate(pars):
        if pi:
            segs.append(("gap", PARAGRAPH_GAP))
        for si, s in enumerate(sentences(par)):
            if si:
                segs.append(("gap", SENTENCE_GAP))
            segs.append(("say", s))
    return segs


def assemble(segments, synth, sr):
    """16-bit mono PCM bytes: every "say" is read by synth(text) (which returns such bytes), every "gap" is silence."""
    out = bytearray()
    for kind, v in segments:
        out += synth(v) if kind == "say" else b"\x00\x00" * round(sr * v)
    return bytes(out)


def write_wav(path, pcm, sr):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm)


def make_take(run_dir, synth, sr, to_mp3):
    """voice\\take.mp3 of a run from its one-take text. Raises FileNotFoundError (no text) or FileExistsError (a take is there)."""
    voice = Path(run_dir) / "voice"
    text_file, take = voice / TEXT_NAME, voice / "take.mp3"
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


def main(argv):
    if len(argv) != 2:
        print("usage: local_take.py <run dir>", file=sys.stderr)
        return 2
    cfg = envcfg.load()
    if importlib.util.find_spec("omnivoice") is None:      # not in this Python: run again in the voice-lab venv
        return subprocess.call([cfg["omnivoice_python"], "-X", "utf8", str(Path(__file__).resolve()), argv[1]], env=envcfg.child_env(cfg))
    try:
        take = make_take(argv[1], omnivoice_synth(cfg), SAMPLE_RATE, ffmpeg_mp3(cfg))
    except (FileExistsError, FileNotFoundError, ValueError, RuntimeError) as e:
        print("local_take:", e, file=sys.stderr)
        return 1
    print("take saved:", take)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
