"""One take of the whole script (Razz's ElevenLabs recording) into voice\\<line id>.mp3, cut only in the pauses.

    python -I -X utf8 scripts\\cut_take.py <film dir> <take.mp3>

The whole take is heard with Whisper, its words are matched to the script's, and each line is cut from 0.30 s before its first
word to 0.35 s after its last, never past the middle of the pause to its neighbour (prompts\\audio\\voice.md section 4).
If a line is not found in the take nothing is changed. The old clips' splice and pause backups are removed, so they cannot come back.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "kit" / "tools"))
import envcfg
import film_words as fw

PRE, POST, FADE_IN, FADE_OUT = 0.30, 0.35, 0.01, 0.08
FOUND = 0.6          # the share of a line's words that must be heard


def plan_cuts(lines, heard, silences, dur):
    """[{id, start, end, heard}] and the problems. `heard` is [(word, start, end)] of the whole take."""
    script = [(i, w) for i, line in enumerate(lines) for w in fw.script_words(line["text"])]
    matched = fw.align([w for _, w in script], fw.expand(list(heard)))
    spans, counts, totals = {}, {}, {}
    for (i, _), m in zip(script, matched):
        totals[i] = totals.get(i, 0) + 1
        if m is None or m[1] < 0.5:
            continue
        counts[i] = counts.get(i, 0) + 1
        t, e = m[0][1], m[0][2]
        a, b = spans.get(i, (t, e))
        spans[i] = (min(a, t), max(b, e))
    problems = [f"{line['id']}: only {counts.get(i, 0)} of its {totals.get(i, 0)} words are heard in the take" for i, line in enumerate(lines)
                if counts.get(i, 0) < max(1, int(FOUND * totals.get(i, 1)))]
    if problems:
        return [], problems
    bounds = [0.0]
    starts = [spans[i][0] for i in range(len(lines))]      # where each line's speech begins and ends: the audio's word over Whisper's
    ends = [spans[i][1] for i in range(len(lines))]
    for i in range(len(lines) - 1):
        last, first = spans[i][1], spans[i + 1][0]
        inside = [(a, b) for a, b in silences if b > last - 0.2 and a < first + 0.3]
        a, b = max(inside, key=lambda s: s[1] - s[0]) if inside else (last, first)
        if inside:
            ends[i], starts[i + 1] = max(last, a), min(first, b)
        bounds.append(round((a + b) / 2, 3))
    bounds.append(dur)
    return [{"id": line["id"], "start": round(max(bounds[i], starts[i] - PRE), 3), "end": round(min(bounds[i + 1], ends[i] + POST), 3),
             "heard": f"{counts[i]}/{totals[i]}"} for i, line in enumerate(lines)], []


def _whisper(path, db, dur, want=20.0):
    """The words of the take, heard in pieces cut at its pauses (a long pass drops tails)."""
    model, device = fw.load()
    print("whisper large-v3 on", device, flush=True)
    tmp = ROOT / "pipeline" / "tmp" / "cut-take.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    out = []
    for a, b in fw.chunks(db, dur, want=want):
        subprocess.run([fw.FFMPEG, "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(path),
                        "-af", "adelay=200,apad=pad_dur=1.5", "-ar", "16000", "-ac", "1", str(tmp)], check=True)
        segs, _ = model.transcribe(str(tmp), language="hi", beam_size=5, word_timestamps=True, condition_on_previous_text=False)
        out += [(w.word.strip(), round(min(b, a + max(0.0, w.start - 0.2)), 3), round(min(b, a + max(0.0, w.end - 0.2)), 3)) for s in segs for w in s.words]
    tmp.unlink(missing_ok=True)
    return out


def cut(film_dir, take, transcribe=None, cfg=None):
    cfg = cfg or envcfg.load()
    film_dir, take = Path(film_dir), Path(take)
    lines = json.loads((film_dir / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
    db, dur = fw.envelope(str(take))
    for want in (20.0, 10.0):   # a long piece can come back with a stretch of it unheard: hear it again in shorter pieces
        heard = transcribe(str(take), db, dur) if transcribe else _whisper(str(take), db, dur, want)
        plan, problems = plan_cuts(lines, heard, fw.pauses(db, -45, 18), dur)
        if not problems or transcribe:
            break
    if problems:
        return {"problems": problems, "lines": [], "heard": " ".join(h[0] for h in heard)}
    (film_dir / "voice").mkdir(exist_ok=True)
    for p in plan:
        lid, length = p["id"], p["end"] - p["start"]
        subprocess.run([cfg["ffmpeg"], "-v", "error", "-y", "-ss", f"{p['start']:.3f}", "-t", f"{length:.3f}", "-i", str(take),
                        "-af", f"afade=t=in:st=0:d={FADE_IN},afade=t=out:st={max(0.0, length - FADE_OUT):.3f}:d={FADE_OUT}",
                        "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k", str(film_dir / "voice" / f"{lid}.mp3")], check=True)
        for old in [film_dir / "voice" / f"{lid}.draft", film_dir / "voice" / f"{lid}.scratch",
                    film_dir / "work" / f"{lid}.cut.mp3", film_dir / "work" / f"{lid}.nopause.mp3"]:
            old.unlink(missing_ok=True)
    return {"problems": [], "lines": plan, "heard": " ".join(h[0] for h in heard)}


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    r = cut(sys.argv[1], sys.argv[2])
    for p in r["lines"]:
        print(f"{p['id']}: {p['start']:.2f}-{p['end']:.2f} s, {p['heard']} words heard")
    for p in r["problems"]:
        print("PROBLEM", p)
    sys.exit(1 if r["problems"] else 0)
