"""Turn down inhale breaths in voice recordings. Originals are never touched.

usage: python debreath.py OUT_DIR [--db 12] [--report-only] FILE [FILE...]
A breath = 140-1000 ms of unvoiced (no pitch), quiet-but-not-silent sound.
It is lowered by --db with 25 ms fades, not cut, so the pause stays natural.
"""
import argparse, os, subprocess, sys
import numpy as np, soundfile as sf
import imageio_ffmpeg

HOP_MS, WIN_MS = 10, 30


def load(path):
    tmp = path + ".tmp.wav"
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-i", path, "-c:a", "pcm_f32le", tmp], check=True)
    x, sr = sf.read(tmp, dtype="float32", always_2d=True)
    os.remove(tmp)
    return x, sr


def frames(m, sr):
    hop, win = sr * HOP_MS // 1000, sr * WIN_MS // 1000
    n = max(0, (len(m) - win) // hop + 1)
    idx = np.arange(win)[None, :] + hop * np.arange(n)[:, None]
    return m[idx] * np.hanning(win), hop


def analyse(m, sr):
    f, hop = frames(m, sr)
    db = 10 * np.log10(np.mean(f**2, axis=1) + 1e-12)
    # pitch strength: peak of normalised autocorrelation in the 70-400 Hz lag range
    spec = np.fft.rfft(f, 2 * f.shape[1], axis=1)
    ac = np.fft.irfft(np.abs(spec) ** 2, axis=1)[:, : f.shape[1]]
    lo, hi = sr // 400, sr // 70
    peak = ac[:, lo:hi].max(axis=1) / (ac[:, 0] + 1e-12)
    return db, peak, hop


def find_breaths(db, peak, hop, sr):
    floor = np.percentile(db, 10)
    voiced = peak > 0.45
    speech = np.percentile(db[voiced], 90) if voiced.any() else np.percentile(db, 90)
    cand = (~voiced) & (db > floor + 6) & (db < speech - 9)
    # bridge gaps up to 3 frames, then keep runs of the right length
    segs, start, gap = [], None, 0
    for i, c in enumerate(cand):
        if c:
            start = i if start is None else start
            gap = 0
        elif start is not None:
            gap += 1
            if gap > 3:
                segs.append((start, i - gap + 1))
                start = None
    if start is not None:
        segs.append((start, len(cand)))
    ms = HOP_MS
    return [(a, b, db[a:b].mean() - speech) for a, b in segs if 140 <= (b - a) * ms <= 1000], floor, speech


def apply(x, segs, hop, sr, gain_db):
    g = np.ones(len(x), dtype=np.float32)
    for a, b, _ in segs:
        off = sr * (WIN_MS - HOP_MS) // 2000  # frame i is centred 10 ms after i*hop
        g[a * hop + off : b * hop + off] = 10 ** (-gain_db / 20)
    k = np.hanning(sr * 25 // 1000 * 2 + 1)
    g = np.convolve(g, k / k.sum(), mode="same")
    return x * np.minimum(g, 1.0)[:, None]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out"), p.add_argument("files", nargs="+")
    p.add_argument("--db", type=float, default=12)
    p.add_argument("--report-only", action="store_true")
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True)
    for path in a.files:
        x, sr = load(path)
        db, peak, hop = analyse(x.mean(axis=1), sr)
        segs, floor, speech = find_breaths(db, peak, hop, sr)
        name = os.path.basename(path)
        print(f"{name}: {len(segs)} breaths (floor {floor:.0f} dB, speech {speech:.0f} dB)")
        for s, e, rel in segs:
            print(f"   {(s * HOP_MS + 10) / 1000:7.2f}s  {(e - s) * HOP_MS:4d} ms  {rel:+.0f} dB vs speech")
        if not a.report_only:
            out = os.path.join(a.out, os.path.splitext(name)[0] + "-nobreath.flac")
            sf.write(out, apply(x, segs, hop, sr, a.db), sr, subtype="PCM_24")


if __name__ == "__main__":
    sys.exit(main())
