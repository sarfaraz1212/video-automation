"""Mic voiceover -> clean cinematic voice, one level for every clip. Originals are never touched.

usage: python cinematic.py OUT_DIR [--lufs -15.5] FILE[:in:out] [FILE[:in:out] ...]
in/out (seconds) = the part used on the timeline; the level is measured on that part only.
Chain: breaths -15 dB -> 75 Hz high-pass -> de-ess -> compressor -> warmth/presence EQ -> small room -> level -> limiter.
"""
import argparse, os, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from pedalboard import Pedalboard, HighpassFilter, Compressor, PeakFilter, HighShelfFilter, Reverb

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import debreath


def deess(x, sr, lo=5500, hi=9500, max_red_db=6.0):
    """Split-band de-esser: only the 5.5-9.5 kHz band is turned down, and only when it spikes."""
    sos = butter(4, [lo, hi], btype="band", fs=sr, output="sos")
    s = sosfilt(sos, x, axis=0)
    n = sr // 200  # 5 ms blocks
    blocks = np.abs(s.mean(axis=1))[: len(s) // n * n].reshape(-1, n)
    env_db = 20 * np.log10(blocks.mean(axis=1) + 1e-9)
    speech = env_db > np.percentile(env_db, 40)
    thr = np.percentile(env_db[speech], 85)
    red = np.clip(env_db - thr, 0, max_red_db / 0.7) * 0.7  # dB to remove per block
    g = 10 ** (-red / 20)
    # smooth: fast attack, slower release, then spread over samples
    sm = np.empty_like(g); prev = 1.0
    for i, v in enumerate(g):
        prev = v if v < prev else prev + (v - prev) * 0.25
        sm[i] = prev
    gs = np.interp(np.arange(len(x)), (np.arange(len(sm)) + 0.5) * n, sm)
    return x - s + s * gs[:, None]


board = Pedalboard([
    HighpassFilter(75), HighpassFilter(75),  # two 6 dB/oct stages = 12 dB/oct
    Compressor(threshold_db=-21, ratio=3.0, attack_ms=20, release_ms=210),
    PeakFilter(150, 2.5, 0.8),    # warmth
    PeakFilter(350, -2.5, 1.0),   # mud
    PeakFilter(3200, 1.5, 0.9),   # presence
    HighShelfFilter(9000, 1.0),   # a little air
    Reverb(room_size=0.22, damping=0.6, wet_level=0.08, dry_level=0.92, width=1.0),
])


def limit(y, sr, ceil_db=-1.5):
    """Look-ahead peak limiter (pedalboard's Limiter adds make-up gain, so it is not used)."""
    g = np.minimum(1.0, 10 ** (ceil_db / 20) / np.maximum(np.abs(y).max(axis=1), 1e-9))
    w = int(0.005 * sr) | 1
    g = uniform_filter1d(minimum_filter1d(g, 2 * w - 1), w)
    return y * g[:, None]


def process(x, sr, lufs_target, seg, breath_db):
    if breath_db > 0:
        db, peak, hop = debreath.analyse(x.mean(axis=1), sr)
        segs, _, _ = debreath.find_breaths(db, peak, hop, sr)
        y = debreath.apply(x, segs, hop, sr, breath_db)
    else:  # synthetic voices: the "breath" finder cuts holes into real words
        segs, y = [], x
    y = deess(y, sr)
    y = board(y.T.astype(np.float32), sr).T
    a, b = (int(seg[0] * sr), int(seg[1] * sr)) if seg else (0, len(y))
    m = pyln.Meter(sr)
    for _ in range(2):  # second pass fixes what the limiter shaved
        cur = m.integrated_loudness(y[a:b])
        y = limit(y * 10 ** ((lufs_target - cur) / 20), sr)
    return y, len(segs), m.integrated_loudness(y[a:b])


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out"), p.add_argument("files", nargs="+")
    p.add_argument("--lufs", type=float, default=-15.5)
    p.add_argument("--breath-db", type=float, default=15)
    p.add_argument("--dry", action="store_true", help="no room reverb at all (for cloned voices)")
    a = p.parse_args()
    if a.dry:
        global board
        board = Pedalboard(list(board)[:-1])  # the reverb is the last plugin
    os.makedirs(a.out, exist_ok=True)
    for spec in a.files:
        path, *rest = spec.split("|")
        seg = (float(rest[0]), float(rest[1])) if rest else None
        x, sr = debreath.load(path)
        m = pyln.Meter(sr)
        before = m.integrated_loudness(x[int(seg[0] * sr): int(seg[1] * sr)] if seg else x)
        y, nb, after = process(x, sr, a.lufs, seg, a.breath_db)
        assert len(y) == len(x)
        out = os.path.join(a.out, os.path.splitext(os.path.basename(path))[0] + "-cinematic.flac")
        sf.write(out, y, sr, subtype="PCM_24")
        print(f"{os.path.basename(path)}: breaths {nb}, {before:.1f} -> {after:.1f} LUFS, peak {20*np.log10(np.abs(y).max()):.1f} dBFS, {len(y)/sr:.3f}s")


if __name__ == "__main__":
    sys.exit(main())
