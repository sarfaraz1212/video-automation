"""Renders a Book Animation film: writes the HyperFrames project, checks it, renders it, brings the voice to -14.5 LUFS and validates the file.
Every render takes a "book" ticket in the global Render queue and holds the lock for all of it, so a Book film never renders beside another Workspace's film.
The checks look at numbers only (ffprobe, ffmpeg statistics): nobody and nothing views frames or plays audio.
"""
import json
import subprocess
import sys
from pathlib import Path

from . import builder

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import make_film  # noqa: E402  (its loudness helpers: one target for every film)
import render_queue  # noqa: E402

MAX_SECONDS = 179
BLANK_BELOW = 20        # a picture whose darkest and brightest pixel differ by less than this, in every sampled frame, is blank
LENGTH_TOLERANCE = 0.15
MARK = "non-commercial voice"


def _write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.encode("utf-8"))      # bytes: the files keep LF on Windows


def inspect(path, cfg=None):
    """{duration, audio, spread}: length and audio stream from ffprobe, and the widest light-to-dark range of one frame in five a second, from ffmpeg's statistics."""
    cfg = cfg or envcfg.load()
    env = envcfg.child_env(cfg)
    p = subprocess.run([cfg["ffprobe"], "-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", str(path)], capture_output=True, text=True, env=env)
    info = json.loads(p.stdout or "{}")
    stats = subprocess.run([cfg["ffmpeg"], "-hide_banner", "-nostats", "-i", str(path), "-vf", "fps=0.5,signalstats,metadata=print:file=-", "-an", "-f", "null", "-"],
                           capture_output=True, text=True, env=env)
    lo, hi, spread = None, None, 0.0
    for line in stats.stdout.splitlines():
        if line.startswith("lavfi.signalstats.YMIN="):
            lo = float(line.split("=")[1])
        elif line.startswith("lavfi.signalstats.YMAX=") and lo is not None:
            hi = float(line.split("=")[1])
            spread = max(spread, hi - lo)
    return {"duration": float((info.get("format") or {}).get("duration") or 0),
            "audio": any(s.get("codec_type") == "audio" for s in info.get("streams", [])), "spread": spread}


def validate(found, total):
    """The first thing wrong with the finished file, or None."""
    if found["duration"] > MAX_SECONDS:
        return f"the film is {found['duration']:.1f} s: over the {MAX_SECONDS} s limit"
    if abs(found["duration"] - total) > LENGTH_TOLERANCE:
        return f"the film's length is {found['duration']:.2f} s, the project's is {total} s"
    if not found["audio"]:
        return "the film has no audio stream"
    if found["spread"] < BLANK_BELOW:
        return "the picture is blank (no frame has any light and dark in it)"
    return None


def render_clip(folder, files, wav, cfg=None, runner=make_film.run_cmd, inspect=inspect, measure=None, db=None, log=print, draft=False, final_name="final.mp4"):
    """One clip from its project files and its narration take. Returns {ok, failed, error, final, voice_mark, ...}; never raises for a failed step."""
    cfg = cfg or envcfg.load()
    folder = Path(folder).resolve()      # the CLI runs with the project as its working folder: a relative path would not find itself
    project, renders = folder / "video" / "project", folder / "video" / "renders"
    raw, final = renders / final_name.replace("final", "raw", 1), renders / final_name       # an edit renders to a new file of its own: the film it changes stays
    env = envcfg.child_env(cfg)
    measure = measure or (lambda p: make_film.measure_loudness(p, cfg))
    res = {"ok": False, "failed": None, "error": None, "final": str(final), "voice_mark": MARK}

    def fail(step, error):
        res.update(failed=step, error=error)
        return res

    for name, text in files.items():
        _write(project / name, text)
    (project / "assets" / "voice").mkdir(parents=True, exist_ok=True)
    (project / "assets" / "voice" / "take.wav").write_bytes(Path(wav).read_bytes())
    if builder.DEVANAGARI in files["index.html"]:
        (project / "assets" / "fonts").mkdir(parents=True, exist_ok=True)
        (project / "assets" / "fonts" / Path(builder.DEVANAGARI).name).write_bytes((Path(__file__).parent / "fonts" / Path(builder.DEVANAGARI).name).read_bytes())
    _write(folder / "NON-COMMERCIAL-VOICE.txt", f"The narration of this film is a {MARK}: VoiceStudio's voice model is licensed for non-commercial use only. Do not publish this film.\n")
    total = json.loads(files["timeline.json"])["duration"]

    try:
        with render_queue.lock(str(folder), "book", db, log) as job:
            def stop(step, error):
                job["error"] = f"{step}: {error}"
                return fail(step, error)

            rc, out = runner([cfg["node"], cfg["hyperframes"], "check", project, "--json"], cwd=str(project), env=env)
            try:
                report, _ = json.JSONDecoder().raw_decode(out[out.index("{"):])
            except Exception:  # noqa: BLE001
                return stop("check", "the check printed no JSON: " + out[-300:])
            errors, _, _ = make_film.check_findings(report)
            (folder / "check-report.json").write_bytes(json.dumps(report, ensure_ascii=False)[:2_000_000].encode("utf-8"))
            if errors:
                return stop("check", json.dumps(errors[:5], ensure_ascii=False))

            renders.mkdir(parents=True, exist_ok=True)
            rc, out = runner([cfg["node"], cfg["hyperframes"], "render", project, "-q", "draft" if draft else "delivery", "-o", raw, "--quiet"], cwd=str(project), env=env)
            if rc != 0 or not raw.exists():
                return stop("render", out[-300:] or "no output file")

            before = measure(raw)
            gain, limit = make_film.plan_gain(*before)
            # the limiter ceiling is 0.84 (-1.5 dB), not 0.891: the true peak of its output overshoots the sample peak by ~0.2 dB
            af = f"volume={gain}dB" + (",alimiter=limit=0.84:level=disabled" if limit else "")
            rc, out = runner([cfg["ffmpeg"], "-hide_banner", "-y", "-i", raw, "-af", af, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", total, final], cwd=str(folder), env=env)
            if rc != 0 or not final.exists():
                return stop("loudness", out[-300:])
            after = measure(final)
            res["loudness"] = {"before": list(before), "gain_db": gain, "after": list(after)}
            if not make_film.loudness_ok(*after):
                return stop("loudness", f"after the gain the film measures {after[0]} LUFS, true peak {after[1]}: wanted {make_film.TARGET_LUFS} LUFS")

            found = inspect(final)
            res["found"] = found
            problem = validate(found, total)
            if problem:
                return stop("validate", problem)
            res["ok"] = True
            return res
    except (render_queue.AlreadyQueued, render_queue.Cancelled, render_queue.Interrupted) as e:
        return fail("queue", f"{type(e).__name__}: {e}")
