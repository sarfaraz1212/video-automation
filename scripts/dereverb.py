"""Take room echo out of a voice recording (single-channel WPE dereverberation). Originals are never touched.

usage: python dereverb.py OUT_DIR FILE [FILE ...]      -> OUT_DIR/<name>-dry.wav (same length, same rate)
Needs: numpy scipy soundfile nara_wpe click (+ imageio-ffmpeg via debreath.load).
"""
import os, sys
import numpy as np, soundfile as sf
from nara_wpe.wpe import wpe_v8
from scipy.signal import stft, istft

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import debreath


def wpe_mono(x, sr, taps=14, delay=2, iters=3):
    n = 2048 if sr >= 32000 else 1024
    _, _, Z = stft(x, sr, nperseg=n, noverlap=n * 3 // 4)           # (F, T)
    Y = wpe_v8(Z[:, None, :].astype(np.complex128), taps=taps, delay=delay, iterations=iters, statistics_mode="full")
    _, y = istft(Y[:, 0, :], sr, nperseg=n, noverlap=n * 3 // 4)
    y = y[: len(x)]
    return np.pad(y, (0, len(x) - len(y)))


def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for path in sys.argv[2:]:
        x, sr = debreath.load(path)                                    # (n, ch)
        same = x.shape[1] == 1 or np.allclose(x[:, 0], x[:, 1], atol=1e-4)
        y = wpe_mono(x[:, 0], sr)[:, None] if same else np.stack([wpe_mono(x[:, c], sr) for c in range(x.shape[1])], 1)
        if same and x.shape[1] == 2: y = np.repeat(y, 2, axis=1)
        o = os.path.join(out, os.path.splitext(os.path.basename(path))[0] + "-dry.wav")
        sf.write(o, y, sr, subtype="PCM_24"); print(o, f"{len(y)/sr:.2f}s")


if __name__ == "__main__":
    main()
