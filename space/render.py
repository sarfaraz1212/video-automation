"""Renders a built Space film through the Render queue, sets its loudness (a silent film gets the soft score of space/score.py), and validates the file.
Follows book/render.py."""
import json
import subprocess
import sys
import time
from pathlib import Path

from book.render import MARK, inspect, validate

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import make_film  # noqa: E402
import render_queue  # noqa: E402

from . import score  # noqa: E402


def size(path, cfg=None):
    """(width, height, frames a second) of the film's video stream."""
    cfg = cfg or envcfg.load()
    p = subprocess.run([cfg["ffprobe"], "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", str(path)],
                       capture_output=True, text=True, env=envcfg.child_env(cfg))
    s = (json.loads(p.stdout or "{}").get("streams") or [{}])[0]
    num, _, den = str(s.get("r_frame_rate", "0/1")).partition("/")
    return s.get("width"), s.get("height"), round(int(num) / int(den or 1), 3)


def render_film(folder, timeline, cfg=None, runner=make_film.run_cmd, inspect=inspect, measure=None, db=None, log=print, final_name="final.mp4"):
    """Returns {ok, failed, error, final, found, voice_mark, seconds}; a failed step is reported, not raised."""
    cfg = cfg or envcfg.load()
    folder = Path(folder).resolve()      # the CLI runs with the project as its working folder
    project, renders = folder / "video" / "project", folder / "video" / "renders"
    raw, final = renders / final_name.replace("final", "raw", 1), renders / final_name
    env = envcfg.child_env(cfg)
    measure = measure or (lambda p: make_film.measure_loudness(p, cfg))
    silent, total, t0 = timeline["silent"], timeline["duration"], time.time()
    res = {"ok": False, "failed": None, "error": None, "final": str(final), "found": None, "voice_mark": None if silent else MARK, "seconds": 0}
    if not silent:
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "NON-COMMERCIAL-VOICE.txt").write_text(
            f"The narration of this film is a {MARK}: VoiceStudio's voice model is licensed for non-commercial use only. Do not publish this film.\n", encoding="utf-8")

    def fail(step, error):
        res.update(failed=step, error=error, seconds=round(time.time() - t0, 1))
        return res

    try:
        with render_queue.lock(str(folder), "space", db, log) as job:
            def stop(step, error):
                job["error"] = f"{step}: {error}"
                return fail(step, error)

            renders.mkdir(parents=True, exist_ok=True)
            raw.unlink(missing_ok=True)
            final.unlink(missing_ok=True)
            rc, out = runner([cfg["node"], cfg["hyperframes"], "render", project, "-q", "delivery", "-f", "30", "-w", "4", "--browser-gpu", "--no-best-effort", "-o", raw, "--quiet"],
                             cwd=str(project), env=env)
            if rc != 0 or not raw.exists():
                return stop("render", out[-300:] or "no output file")
            if silent:      # no narration: the soft score in place of the silent track
                music = score.compose(timeline, renders / "score.wav")
                before = measure(music)
                gain, _ = make_film.plan_gain(*before, target=score.LUFS)
                rc, out = runner([cfg["ffmpeg"], "-hide_banner", "-y", "-i", raw, "-i", music, "-map", "0:v", "-map", "1:a", "-af", f"volume={gain}dB,alimiter=limit=0.84:level=disabled",
                                  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", total, final], cwd=str(folder), env=env)
                if rc != 0 or not final.exists():
                    return stop("score", out[-300:])
                res["loudness"] = {"before": list(before), "gain_db": gain}
            else:
                before = measure(raw)
                gain, limit = make_film.plan_gain(*before)
                af = f"volume={gain}dB" + (",alimiter=limit=0.84:level=disabled" if limit else "")
                rc, out = runner([cfg["ffmpeg"], "-hide_banner", "-y", "-i", raw, "-af", af, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", total, final], cwd=str(folder), env=env)
                if rc != 0 or not final.exists():
                    return stop("loudness", out[-300:])
                after = measure(final)
                res["loudness"] = {"before": list(before), "gain_db": gain, "after": list(after)}
                if not make_film.loudness_ok(*after):
                    return stop("loudness", f"after the gain the film measures {after[0]} LUFS, true peak {after[1]}: wanted {make_film.TARGET_LUFS} LUFS")
            res["found"] = inspect(final)
            problem = validate(res["found"], total)
            if problem:
                return stop("validate", problem)
            res.update(ok=True, seconds=round(time.time() - t0, 1))
            return res
    except (render_queue.AlreadyQueued, render_queue.Cancelled, render_queue.Interrupted) as e:
        return fail("queue", f"{type(e).__name__}: {e}")
