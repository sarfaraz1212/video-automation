"""Delivery, only on Razz's go: the film to Google Drive (rclone, 'gdrive:YouTube Shorts/') and <film dir>\\DELIVERY.md with the
link, the descriptions in Hindi and English, the hashtags, a short bio, the sources and the CC BY credits.

    python -I -X utf8 scripts\\deliver_film.py <film dir> --dry-run        # writes DELIVERY.md, uploads nothing
    python -I -X utf8 scripts\\deliver_film.py <film dir> --go             # Razz has said go

Nothing is uploaded without --go. A draft or scratch-voice render is refused. A film over 300 MiB gets a smaller upload copy first.
R2 is off on the account, so there is no R2 code here. The text parts come from <film dir>\\delivery.json; when it is missing a
writer session makes it from the script and the research.
"""
import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import claude_cli
import envcfg

ROOT = Path(__file__).resolve().parent.parent
REMOTE = "gdrive:YouTube Shorts"
LIMIT = 300 * 1024 * 1024
LICENSE = "https://creativecommons.org/licenses/by/3.0/"
CC_BY = {   # the kit's sound files that need credit (kit\assets\sfx\CREDITS.txt)
    "sfx_012": ("Sword Clash 2", "CTCollab", "https://freesound.org/people/CTCollab/sounds/223632"),
    "sfx_014": ("Dart-Thud-1", "CosmicEmbers", "https://freesound.org/people/CosmicEmbers/sounds/387478"),
}


def credits_for(timing):
    used = {c.get("file") for c in (timing or {}).get("CUES", [])}
    return [CC_BY[f] for f in sorted(CC_BY) if f in used]


def render(text, facts, credits):
    secs = facts["seconds"]
    out = [f"# {text['title']}: delivery text", "", f"**Film:** {facts['link']}", f"- {facts['where']}",
           f"- {int(secs // 60)}:{int(secs % 60):02d} ({secs:.3f} s), {facts['size']}, {facts['lufs']} LUFS, {facts['bytes']:,} bytes ({round(facts['bytes'] / 1048576)} MiB).",
           f"- Local copy: `{facts['local']}`.", "", f"**Email:** {facts['email']}", "",
           "## Description (paste)", text["description_hi"].strip(), "", "## Description (English, paste)", text["description_en"].strip()]
    if credits:
        out += ["", "Sound: " + "\n".join(f'"{n}" by {a} (CC BY 3.0) {u}' for n, a, u in credits), LICENSE]
    out += ["", "## Hashtags", " ".join(text["hashtags"]), "", "## Bio (short, English)", text["bio"].strip(), "", "## Sources"]
    out += [f"{i}. {s}" for i, s in enumerate(text["sources"], 1)]
    if credits:
        out += ["", "## Sound credits (CC BY, keep in the description)"] + [f'- "{n}" by {a}, CC BY 3.0: {u}' for n, a, u in credits] + [f"- License: {LICENSE}"]
    if text.get("check_by_ear"):
        out += ["", "## Check by ear", text["check_by_ear"].strip()]
    return "\n".join(out) + "\n"


def find_video(film_dir):
    made = film_dir / "make-film.json"
    if made.is_file():
        path = Path(json.loads(made.read_text(encoding="utf-8")).get("film", ""))
        if path.is_file():
            return path
    finals = [p for p in (film_dir / "renders").glob("*.mp4") if not p.stem.endswith("-upload")] if (film_dir / "renders").is_dir() else []
    if not finals:
        raise FileNotFoundError(f"no film in {film_dir / 'renders'}: render it first")
    return max(finals, key=lambda p: p.stat().st_mtime)


def _run(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def probe(video, cfg, run=_run):
    r = run([cfg["ffprobe"], "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", video])
    d = json.loads(r.stdout)
    return {"seconds": float(d["format"]["duration"]), "size": f"{d['streams'][0]['width']}x{d['streams'][0]['height']}", "bytes": video.stat().st_size}


def upload_copy(video, seconds, cfg, run=_run, limit=LIMIT):
    """The film itself, or a smaller copy when it is over the limit."""
    if video.stat().st_size <= limit:
        return video
    out = video.with_name(video.stem + "-upload.mp4")
    rate = int(limit * 0.94 * 8 / seconds) - 192_000
    r = run([cfg["ffmpeg"], "-hide_banner", "-y", "-i", video, "-c:v", "libx264", "-preset", "slow", "-b:v", rate, "-maxrate", int(rate * 1.2), "-bufsize", rate * 2,
             "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", out])
    if r.returncode or not out.is_file() or out.stat().st_size > limit:
        raise RuntimeError(f"the upload copy could not be made under {limit} bytes: {r.stderr[-300:]}")
    return out


def _listing(cfg, remote, run):
    r = run([cfg["rclone"], "lsjson", remote, "--files-only"])
    if r.returncode:
        raise RuntimeError(f"rclone cannot list {remote}: {r.stderr[-300:]}")
    return {x["Name"]: x for x in json.loads(r.stdout)}


def upload(video, cfg, run=_run, remote=REMOTE, replace=False):
    """rclone to Drive; never over an existing file unless asked. Returns the Drive link (private to the account: no share is made)."""
    if video.name in _listing(cfg, remote, run) and not replace:
        raise RuntimeError(f"{remote}/{video.name} is already there; nothing was overwritten (use --replace to replace it)")
    r = run([cfg["rclone"], "copyto", video, f"{remote}/{video.name}"])
    if r.returncode:
        raise RuntimeError(f"the upload failed: {r.stderr[-300:]}")
    there = _listing(cfg, remote, run).get(video.name)
    if not there or there.get("Size") != video.stat().st_size:
        raise RuntimeError(f"the upload could not be verified: {there}")
    return f"https://drive.google.com/file/d/{there['ID']}/view"


def write_text(film_dir, cfg, env=None, research=()):
    """delivery.json from a writer session when the film has none."""
    target = film_dir / "delivery.json"
    prompt = (ROOT / "agents" / "delivery.md").read_text(encoding="utf-8")
    for k, v in {"film": film_dir.as_posix(), "out": target.as_posix(),
                 "research": ", ".join(f"`{Path(r).as_posix()}`" for r in research) or "(none: state nothing the narration does not say)"}.items():
        prompt = prompt.replace("{{" + k + "}}", v)
    claude_cli.run(prompt, role="writer", cwd=film_dir, tools=["Read", "Write", "Glob", "Grep"], add_dirs=[Path(r).parent for r in research],
                   permission_mode="acceptEdits", timeout=1800, label=f"delivery {film_dir.name}", env=env, cfg=cfg)
    if not target.is_file():
        raise RuntimeError("the writer wrote no delivery.json")
    return json.loads(target.read_text(encoding="utf-8"))


def deliver(film_dir, go=False, replace=False, env=None, cfg=None, run=_run, research=()):
    cfg = cfg or envcfg.load()
    film_dir = Path(film_dir).resolve()
    video = find_video(film_dir)
    if go and re.search(r"-(draft|scratch)\b", video.stem):
        raise RuntimeError(f"{video.name} is a draft or scratch-voice render, for timing only: it is not delivered. Render the final with the real voice first.")
    text_file = film_dir / "delivery.json"
    text = json.loads(text_file.read_text(encoding="utf-8")) if text_file.is_file() else write_text(film_dir, cfg, env=env, research=research)
    facts = probe(video, cfg, run=run)
    made = json.loads((film_dir / "make-film.json").read_text(encoding="utf-8")) if (film_dir / "make-film.json").is_file() else {}
    facts["lufs"] = (made.get("loudness") or {}).get("after", ["not measured"])[0]
    facts["local"] = str(video)
    today = date.today().strftime("%d-%b-%Y")
    if go:
        copy = upload_copy(video, facts["seconds"], cfg, run=run)
        facts["link"] = upload(copy, cfg, run=run, replace=replace)
        facts["where"] = f'On Google Drive, in "YouTube Shorts", private to Razz\'s account; uploaded with rclone on {today}.'
        facts["bytes"] = copy.stat().st_size
    else:
        facts["link"] = "(not uploaded yet)"
        facts["where"] = "Not uploaded: waiting for Razz's go (`deliver_film.py <film> --go`)."
    facts["email"] = "not sent. Send this file's text from a session with the Gmail connector signed in."
    timing = film_dir / "project" / "timing.json"
    credits = credits_for(json.loads(timing.read_text(encoding="utf-8")) if timing.is_file() else None)
    out = film_dir / "DELIVERY.md"
    out.write_text(render(text, facts, credits), encoding="utf-8")
    return {"file": str(out), "link": facts["link"], "video": str(video), "uploaded": go}


def main(argv):
    if not argv or argv[0].startswith("-") or not ({"--go", "--dry-run"} & set(argv)):
        print(__doc__)
        return 2
    research = [argv[i + 1] for i, a in enumerate(argv[:-1]) if a == "--research"]
    try:
        r = deliver(argv[0], go="--go" in argv and "--dry-run" not in argv, replace="--replace" in argv, research=research)
    except (RuntimeError, FileNotFoundError) as e:
        print(f"NOT DELIVERED: {e}")
        return 1
    print(f"{'uploaded: ' + r['link'] if r['uploaded'] else 'dry run, nothing uploaded'} -> {r['file']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
