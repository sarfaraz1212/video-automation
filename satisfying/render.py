"""Renders one film through the shared queue and brings it to the platform's loudness."""
import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(ROOT / "scripts"))


def tools(claude):
    """Raises before anything is made (or any Claude use is spent) when a program this film needs is not on the PC."""
    import envcfg

    cfg = envcfg.load()
    names = {"node": "Node.js", "hyperframes": "HyperFrames", "chrome": "The HyperFrames browser", "ffmpeg": "ffmpeg", "ffprobe": "ffprobe"}
    for key, name in names.items():
        if not Path(cfg[key]).is_file():
            raise RuntimeError(f"{name} is not on this PC. The Overview page shows how to get it.")
    if claude and not Path(cfg["claude"]).is_file():
        raise RuntimeError("Claude Code is not on this PC. Install it (see the Overview page), or make the video again with Use Claude switched off.")


def film(folder, seconds, db, log):
    """project -> raw.mp4 -> renders/final.mp4. Raises RuntimeError with a plain reason when the film is not usable."""
    import envcfg
    import make_film
    import render_queue
    from book.render import inspect, validate

    folder = Path(folder)
    cfg = envcfg.load()
    env = envcfg.child_env(cfg)
    project = folder / "video" / "project"
    raw, final = folder / "video" / "raw.mp4", folder / "video" / "renders" / "final.mp4"
    final.parent.mkdir(parents=True, exist_ok=True)
    fresh = final.with_name("final.part.mp4")  # the old film stays playable until the new one passes
    problem = None
    env["HYPERFRAMES_RENDER_DETACHED"] = "1"      # else HyperFrames stops the render when the API that started this process restarts
    with render_queue.lock(str(folder), "satisfying", db, log) as job:
        rc, out = make_film.run_cmd([cfg["node"], cfg["hyperframes"], "render", str(project), "-q", "delivery", "-f", "30", "-w", "4",
                                     "--browser-gpu", "--no-best-effort", "-o", str(raw), "--quiet"], cwd=str(project), env=env)
        if rc or not raw.is_file():
            problem = f"The renderer failed: {tail(out)}"
        else:
            lufs, peak = make_film.measure_loudness(str(raw), cfg)
            gain, limit = make_film.plan_gain(lufs, peak)
            sound = f"volume={gain}dB" + (",alimiter=limit=0.84:level=disabled" if limit else "")
            rc, out = make_film.run_cmd([cfg["ffmpeg"], "-y", "-v", "error", "-i", str(raw), "-map", "0:v", "-map", "0:a", "-c:v", "copy", "-af", sound,
                                         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(fresh)], cwd=str(folder), env=env)
            if rc or not fresh.is_file():
                problem = f"Setting the loudness failed: {tail(out)}"
            else:
                problem = validate(inspect(str(fresh)), seconds)
        if problem:
            job["error"] = problem
        else:
            loud = make_film.measure_loudness(str(fresh), cfg)
            swap(fresh, final)
            raw.unlink(missing_ok=True)
    if problem:
        raise RuntimeError(problem)
    return [] if make_film.loudness_ok(*loud) else [f"Loudness is {loud[0]} LUFS with a true peak of {loud[1]} dBTP, outside the target."]


def swap(fresh, final, tries=20):
    """Windows refuses to replace a film that is being played, so wait a little for the player to let go."""
    for left in range(tries, 0, -1):
        try:
            return fresh.replace(final)
        except PermissionError:
            if left == 1:
                raise RuntimeError("The old film is still open in a player. Close it and retry this step.") from None
            time.sleep(.5)


def tail(out, most=400):
    return re.sub(r"\s+", " ", str(out or "no message")).strip()[-most:]


def contact_sheet(folder, seconds):
    """Six frames from start to end in one picture, for the visual check."""
    import envcfg
    import make_film

    folder = Path(folder)
    cfg, sheet = envcfg.load(), folder / "video" / "check.jpg"
    times = [seconds * p for p in (.03, .25, .5, .7, .82)] + [seconds - 1.9 if seconds > 8 else seconds * .95]
    cmd = [cfg["ffmpeg"], "-y", "-v", "error"]
    for t in sorted(times):
        cmd += ["-ss", f"{t:.2f}", "-i", str(folder / "video" / "renders" / "final.mp4")]
    parts = "".join(f"[{i}:v]trim=end_frame=1,scale=480:-2[v{i}];" for i in range(6))
    cmd += ["-filter_complex", f"{parts}[v0][v1][v2]hstack=3[a];[v3][v4][v5]hstack=3[b];[a][b]vstack=2", "-frames:v", "1", "-q:v", "3", str(sheet)]
    rc, out = make_film.run_cmd(cmd, cwd=str(folder), env=envcfg.child_env(cfg))
    if rc or not sheet.is_file():
        raise RuntimeError(f"Could not read frames from the film: {tail(out)}")
    return sheet


def loop_gap(folder, seconds):
    """How alike the first and last frames are (SSIM, 1 = identical). None when ffmpeg gives no number."""
    import envcfg
    import make_film

    cfg, final = envcfg.load(), str(Path(folder) / "video" / "renders" / "final.mp4")
    rc, out = make_film.run_cmd([cfg["ffmpeg"], "-v", "error", "-i", final, "-ss", f"{seconds - 1 / 30 - .005:.3f}", "-i", final, "-filter_complex",
                                 "[0:v]trim=end_frame=1,setpts=0[a];[1:v]trim=end_frame=1,setpts=0[b];[a][b]ssim=stats_file=-", "-f", "null", "-"],
                                cwd=str(folder), env=envcfg.child_env(cfg))
    found = re.search(r"All:([0-9.]+)", str(out))
    return float(found.group(1)) if found else None


def make(folder, spec):
    """Runs lib/make.js: the movement table and the sound."""
    import envcfg
    import make_film

    folder = Path(folder)
    cfg, out_dir = envcfg.load(), folder / "film"
    out_dir.mkdir(exist_ok=True)
    (out_dir / "spec.json").write_text(json.dumps(spec), encoding="utf-8")
    rc, out = make_film.run_cmd([cfg["node"], str(Path(__file__).parent / "lib" / "make.js"), str(out_dir / "spec.json"), str(out_dir)],
                                cwd=str(folder), env=envcfg.child_env(cfg))
    if rc or not (out_dir / "sound.wav").is_file():
        raise RuntimeError(f"Working out the movement failed: {tail(out)}")


def shrink_picture(source, target):
    """Any image -> JPEG, longest side at most 1600. Returns (width, height)."""
    import envcfg
    import make_film

    cfg = envcfg.load()
    env = envcfg.child_env(cfg)
    rc, out = make_film.run_cmd([cfg["ffmpeg"], "-y", "-v", "error", "-i", str(source), "-frames:v", "1", "-vf",
                                 "scale='min(1600,iw)':'min(1600,ih)':force_original_aspect_ratio=decrease", "-q:v", "2", str(target)],
                                cwd=str(Path(target).parent), env=env)
    if rc or not Path(target).is_file():
        raise RuntimeError("That picture could not be opened. Use a JPG, PNG or WebP file.")
    rc, out = make_film.run_cmd([cfg["ffprobe"], "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", str(target)],
                                cwd=str(Path(target).parent), env=env)
    size = re.search(r'"width":\s*(\d+).*?"height":\s*(\d+)', str(out), re.S)
    if not size:
        raise RuntimeError("The size of the picture could not be read.")
    return int(size.group(1)), int(size.group(2))
