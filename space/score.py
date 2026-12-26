"""The soft score of a silent Space film: slow pads and a low drone, and on the travel legs an engine hum with a gentle rising whoosh. No drums, no
percussion, nothing loud. Seeded and computed from the timeline alone, so a film always gets the same sound. render.py sets its loudness.

    python -X utf8 -m space.score timeline.json score.wav
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

RATE, LUFS = 48000, -16.0
# slow open chords (MIDI notes), each held for CHORD seconds and faded into the next
CHORDS = [(38, 50, 57, 64, 65), (34, 46, 53, 57, 62), (41, 53, 60, 64, 67), (36, 48, 55, 62, 64), (43, 50, 58, 62, 69), (33, 45, 52, 60, 64)]
CHORD, FADE = 13.0, 5.0


def _hz(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def _envelope(t, start, end, fade):
    """0 outside, 1 inside, raised-cosine edges `fade` long, centred on start and end."""
    x = np.clip(np.minimum(t - (start - fade / 2), (end + fade / 2) - t) / fade, 0, 1)
    return 0.5 - 0.5 * np.cos(np.pi * x)


def pads(seconds, rng):
    n = int(round(seconds * RATE))
    out = np.zeros((n, 2))
    for i, start in enumerate(np.arange(0, seconds, CHORD)):
        a, b = max(0, int((start - FADE) * RATE)), min(n, int((start + CHORD + FADE) * RATE) + 1)
        t = np.arange(a, b) / RATE
        env = _envelope(t, start, start + CHORD, FADE)
        for j, note in enumerate(CHORDS[i % len(CHORDS)]):
            f = _hz(note)
            level = 0.5 if j == 0 else 1.0 / (1 + 0.25 * j)      # the root is the drone, low and soft
            for side, detune in ((0, -0.0017), (1, 0.0017)):
                phase = rng.uniform(0, 2 * np.pi, 3)
                swell = 0.8 + 0.2 * np.sin(2 * np.pi * rng.uniform(0.04, 0.11) * t + rng.uniform(0, 6.3))
                tone = np.sin(2 * np.pi * f * (1 + detune) * t + phase[0])
                if j:
                    tone += 0.22 * np.sin(2 * np.pi * 2 * f * (1 - detune) * t + phase[1]) + 0.07 * np.sin(2 * np.pi * 3 * f * t + phase[2])
                out[a:b, side] += level * env * swell * tone
    return out


def _band(noise, centre, width):
    """Noise through a soft band (in octaves) whose centre moves: overlapping windows, each filtered in the frequency domain."""
    size, hop = 4096, 1024
    window = np.hanning(size)
    padded = np.concatenate([np.zeros(size), noise, np.zeros(size)])
    out = np.zeros_like(padded)
    freq = np.fft.rfftfreq(size, 1 / RATE)
    freq[0] = 1.0
    for a in range(0, len(padded) - size, hop):
        x = np.clip((a + size / 2 - size) / max(1, len(noise)), 0, 1)
        weight = np.exp(-0.5 * (np.log2(freq / centre(x)) / width) ** 2)
        out[a:a + size] += np.fft.irfft(np.fft.rfft(padded[a:a + size] * window) * weight, size) * window
    return out[size:size + len(noise)] / 1.5


def flight(seconds, rng):
    """One travel leg: a low engine hum and a whoosh that rises and lets go before the arrival."""
    n = int(round(seconds * RATE))
    t = np.arange(n) / RATE
    x = t / seconds
    env = _envelope(t, 0.6, seconds - 0.6, 1.2)
    rise = x ** 1.5 * np.clip((1 - x) / 0.22, 0, 1)
    out = np.zeros((n, 2))
    for side, detune in ((0, 0.999), (1, 1.001)):
        hum = np.sin(2 * np.pi * 55 * detune * t) + 0.45 * np.sin(2 * np.pi * 82.4 * detune * t) + 0.2 * np.sin(2 * np.pi * 110.3 * t)
        hum *= 1 + 0.06 * np.sin(2 * np.pi * 7.3 * t + side)
        noise = rng.standard_normal(n)
        rumble = _band(noise, lambda _: 90.0, 0.8)
        whoosh = _band(noise, lambda q: 180.0 * (2200.0 / 180.0) ** q, 0.65)
        out[:, side] = env * (0.34 * hum + 1.3 * rumble * (0.5 + 0.5 * x) + 1.7 * rise * whoosh)
    return out


def _hall(sound, rng, tail=2.8, wet=0.45):
    """A long soft room: the sound convolved with decaying, darkened noise."""
    m = int(tail * RATE)
    t = np.arange(m) / RATE
    out = np.zeros_like(sound)
    for side in (0, 1):
        ir = np.convolve(rng.standard_normal(m) * np.exp(-t / (tail / 4.5)), np.ones(12) / 12, mode="same")
        ir /= np.sqrt((ir ** 2).sum())
        size = 1 << int(np.ceil(np.log2(len(sound) + m)))
        echo = np.fft.irfft(np.fft.rfft(sound[:, side], size) * np.fft.rfft(ir, size), size)[:len(sound)]
        out[:, side] = (1 - wet) * sound[:, side] + wet * echo
    return out


def compose(tl, path, seed=11):
    """Writes the score of the timeline as a 16-bit stereo WAV, peak 0.5."""
    rng = np.random.default_rng(seed)
    seconds = tl["duration"]
    sound = _hall(pads(seconds, rng), rng)
    sound /= max(1e-9, np.sqrt((sound ** 2).mean())) / 0.06      # the pads set the level; the flights sit on top of them
    for s in tl.get("scenes", []):
        if s["purpose"] != "travel":
            continue
        leg = flight(s["end"] - s["start"], rng)
        a = int(round(s["start"] * RATE))
        leg = leg[:len(sound) - a]
        sound[a:a + len(leg)] += 0.17 * leg
    t = np.arange(len(sound)) / RATE
    sound *= (np.clip(t / 1.5, 0, 1) * np.clip((seconds - t) / 2.5, 0, 1))[:, None]
    sound *= 0.5 / max(0.5, np.abs(sound).max())
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((sound * 32767).astype("<i2").tobytes())
    return path


if __name__ == "__main__":
    compose(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), sys.argv[2])
