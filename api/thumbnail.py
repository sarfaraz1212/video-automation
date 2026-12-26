"""The YouTube Shorts thumbnail: three pictures to choose from (the main figure over a scene, under a big Hindi headline), and the upload copy that starts with it."""
from __future__ import annotations

import hashlib
import html
import json
import re
import subprocess
import tempfile
from pathlib import Path

from fastapi import HTTPException

import drafts
import envcfg
import social_host

KIT = Path(__file__).resolve().parents[1] / "kit"
FONTS = KIT / "assets" / "fonts"
TOP = 90   # pixels from the top of the 1080x1920 picture to the headline; the panel lets the user drag it
SECONDS = 0.2   # how long the upload copy holds the thumbnail before the film starts
SUFFIX = "-thumb-upload"   # ends in -upload, which deliver_film already skips; edits.listing hides it too
# the hero's face on each of the three: stern, shouting, smiling (eye and mouth keys of the kit's rig; brow in degrees, + is angrier)
FACES = ({"eyes": "O", "mouth": "N", "brow": 8}, {"eyes": "O", "mouth": "O", "brow": 14}, {"eyes": "O", "mouth": "S", "brow": -8})

PAGE = """<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:Mukta;src:url('{deva}')}} @font-face{{font-family:Inter;src:url('{latin}')}}
html,body{{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}}
.bg{{position:absolute;width:1080px;height:1920px;filter:brightness(.82)}}
.hero{{position:absolute;left:0;bottom:30px;width:1080px;height:1270px;object-fit:contain;object-position:bottom;
filter:drop-shadow(0 0 30px rgba(0,0,0,.6))}}
.s{{position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.75),rgba(0,0,0,.4) 24%,transparent 36%)}}
h1{{position:absolute;left:40px;right:40px;top:{top}px;margin:0;text-align:center;font:900 {size}px/1.2 Mukta,Inter,sans-serif;color:#fff;
-webkit-text-stroke:22px #140a05;paint-order:stroke fill;text-shadow:0 14px 30px rgba(0,0,0,.7);overflow-wrap:break-word;text-wrap:balance}}
b{{display:block;font-size:1.3em;color:#ff9d1c}}
</style>"""
ART = PAGE + '<img class="bg" src="{back}">{hero}'   # the picture without words or shade: the panel draws the headline live over it
TEXT = PAGE + '<img class="bg" src="{back}" style="filter:none"><div class="s"></div><h1>{headline}</h1>'


def _run(cmd: list[str], cfg) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=900, env=envcfg.child_env(cfg))
    if r.returncode != 0:
        raise HTTPException(status_code=502, detail=f"Could not make it: {r.stderr.strip()[-300:]}")
    return r.stdout


def _render(run_id: str, name: str) -> Path:
    path = social_host.render_path(run_id, name)
    if path is None or path.suffix != ".mp4":
        raise HTTPException(status_code=404, detail="no such render")
    return path


def _ffprobe(cfg, film: Path, *args: str) -> str:
    probe = Path(cfg["ffmpeg"]).with_name("ffprobe" + Path(cfg["ffmpeg"]).suffix)
    return _run([str(probe), "-v", "error", *args, "-of", "csv=p=0", str(film)], cfg).strip()


def is_short(run_id: str, render: str) -> bool:
    """A YouTube Short: vertical and at most 3 minutes."""
    out = _ffprobe(envcfg.load(), _render(run_id, render), "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration")
    size, length = out.splitlines()[:2]
    width, height = size.split(",")[:2]
    return int(height) > int(width) and float(length) <= 180


def image_path(run_id: str) -> Path | None:
    path = social_host.bridge.pipeline_dir() / "runs" / run_id / "video" / "thumbnail.jpg"
    return path if path.resolve().is_relative_to((social_host.bridge.pipeline_dir() / "runs").resolve()) and path.parent.is_dir() else None


def who(el: dict) -> str:
    return re.sub(r"\d*-fig$", "", el.get("id", "").split("-", 1)[-1])   # "h-Z0-fig" -> "Z"


def cast(probe: dict) -> dict:
    """The named figures and the scenes a thumbnail can be made from, for a note to choose among."""
    figures = {who(e) for els in probe.get("els", {}).values() for e in els if "fig" in e.get("k", []) and "named" in e.get("k", [])}
    return {"figures": sorted(figures), "scenes": sorted(probe.get("scenes") or probe.get("els", {}))}


def read_choice(text: str, options: dict) -> dict:
    """{text, hero, scenes} from Claude's answer to a note, keeping only figures and scenes the film has."""
    start, end = text.find("{"), text.rfind("}")
    try:
        got = json.loads(text[start:end + 1]) if 0 <= start < end else {}
    except ValueError:
        got = {}
    words = got.get("text") if isinstance(got.get("text"), str) and got["text"].strip() else None
    hero = got.get("hero") if got.get("hero") in options["figures"] else None
    scenes = [x for x in got.get("scenes") or [] if x in options["scenes"]][:3] if isinstance(got.get("scenes"), list) else []
    return {"text": words.strip()[:60] if words else None, "hero": hero, "scenes": scenes}


NOTE = """You set up a YouTube Shorts thumbnail for an animated Sikh history film. The person's note on the last thumbnails:
{note}

The thumbnail is one named figure drawn large over a background frame from a scene, under a short headline (Hindi or English,
at most 6 words; now: "{text}"). Figures you can choose: {figures}. Scenes: {scenes}. The film's files are in this folder
(script/script.md, video/scenes/<scene>.mjs) if you need to see who or what a scene shows.
Answer with one JSON object and nothing else: {{"text": "headline", "hero": "figure", "scenes": ["up to 3 scenes, best first"]}}
Leave a field out to keep it as it is."""


def steer(run_id: str, note: str, text: str, options: dict) -> dict:
    """Claude turns the person's note into choices (one Claude session; it waits its turn)."""
    import claude_cli

    prompt = NOTE.format(note=note, text=text, figures=", ".join(options["figures"]) or "none named", scenes=", ".join(options["scenes"]))
    folder = social_host.bridge.pipeline_dir() / "runs" / run_id
    return read_choice(claude_cli.run(prompt, role="writer", cwd=folder, tools=("Read",), timeout=600, label=f"thumbnail-note {run_id}")["text"], options)


def picks(probe: dict, count: int = 3, hero: str | None = None, scenes: list[str] | tuple = ()) -> tuple[list[dict], dict | None]:
    """(backgrounds, hero), read from the kit's probe.json so no vision model looks at anything. The hero is the film's main figure
    where it is drawn biggest; the backgrounds are frames around that figure, without on-screen text if possible, one per scene,
    each with the ids to hide so the hero is not in it twice. A note can name the hero and the scenes to put first."""

    found = []
    samples, scenes = probe.get("samples", []), probe.get("scenes", {})
    cuts = [s["t"] for s in samples if s["why"] == "seam"] + [t for v in scenes.values() for t in (v["off"], v["off"] + v["dur"])]
    for s in samples:
        if any(abs(s["t"] - c) < 0.8 for c in cuts):   # a transition blurs the frame
            continue
        els = probe["els"][s["scene"]]
        shown = [(els[r[0]]["k"], r) for r in s["rows"] if r[5] >= 90]
        text = sum(1 for k, _ in shown if "text" in k)
        for k, r in shown:
            x0, y0, x1, y1 = r[1:5]
            if "fig" in k and "named" in k and y1 - y0 >= 300 and x0 >= 0 and x1 <= 1080:
                middle = 1 - abs((x0 + x1) / 2 - 540) / 540
                score = (not text, min(y1 - y0, 900) * middle)
                found.append((score, s["t"], s["scene"], (x0, y0, x1, y1), who(els[r[0]]), els[r[0]].get("id", "")))
    tallest: dict = {}
    for _, _, scene, box, name, _ in found:
        tallest.setdefault(name, {})[scene] = max(box[3] - box[1], tallest.get(name, {}).get(scene, 0))
    # the film's main figure is the one that is big in the most scenes; others only fill what it cannot
    # shortcut: a figure is known by the name part of its id; if a film names two people alike, tag the lead in the kit instead
    main = hero if hero in tallest else max(tallest, key=lambda name: sum(tallest[name].values()), default=None)

    def at(t: float, scene: str) -> dict:
        return {"t": t, "scene": scene, "ts": round(t - scenes.get(scene, {}).get("off", 0), 2)}

    backs, used = [], set()
    for _, t, scene, *_ in sorted(found, key=lambda f: (f[2] in scenes, f[4] == main, f[0], f[1]), reverse=True):
        if scene not in used and len(backs) < count:
            used.add(scene)
            backs.append({**at(t, scene), "hide": [e["id"] for e in probe["els"][scene] if "fig" in e["k"] and who(e) == main]})
    big = max((f for f in found if f[4] == main), key=lambda f: (f[3][3] - f[3][1], f[0]), default=None)
    return backs, None if big is None else {**at(big[1], big[2]), "only": big[5]}


def headline(text: str) -> tuple[str, int]:
    """(HTML, font size): the first half of the words in white, the rest bigger in orange on its own line."""
    words = text.split()
    cut = (len(words) + 1) // 2 if len(words) > 1 else 0
    top, big = " ".join(words[:cut]), " ".join(words[cut:])
    longest = max(len(top), len(big) * 1.3)
    return f"{html.escape(top)}<b>{html.escape(big)}</b>", 180 if longest <= 11 else 140 if longest <= 18 else 105


def layers(cfg, project: Path, tmp: Path, hero: str | None = None, scenes: list[str] | tuple = ()) -> tuple[list[Path], list[Path]]:
    """The backgrounds and the hero with each face, drawn from the built scenes. ([], []) when the run has no built project to draw from."""
    try:
        backs, hero = picks(json.loads((project / "probe.json").read_text(encoding="utf-8")), hero=hero, scenes=scenes)
    except (OSError, ValueError, KeyError, IndexError):
        return [], []
    if hero is None:
        return [], []
    spec = [{**b, "file": str(tmp / f"back{n}.png")} for n, b in enumerate(backs)]
    spec += [{**hero, "face": face, "file": str(tmp / f"hero{n}.png")} for n, face in enumerate(FACES)]
    (tmp / "spec.json").write_text(json.dumps(spec), encoding="utf-8")
    _run([cfg["node"], str(KIT / "thumb_layers.mjs"), str(project), str(tmp / "spec.json")], cfg)
    files = [Path(s["file"]) for s in spec]
    return files[:len(backs)], files[len(backs):]


def make(db, run_id: str, render: str, text: str, y: int = TOP, note: str = "") -> dict:
    """Three thumbnails, each the main figure large over a different scene, under the headline
    -> runs/<run>/video/thumbnail-1..3.jpg; the first is chosen. A note ("show Fateh Singh, at the fort") is turned into
    the headline, the figure and the scenes by Claude first."""
    film = _render(run_id, render)
    out = image_path(run_id)
    cfg = envcfg.load()
    choice = {"hero": None, "scenes": []}
    if note.strip():
        try:
            options = cast(json.loads((out.parent / "project" / "probe.json").read_text(encoding="utf-8")))
        except (OSError, ValueError):
            options = {"figures": [], "scenes": []}
        choice = steer(run_id, note.strip(), text, options)
        text = choice["text"] or text
    title, size = headline(text)
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        backs, heroes = layers(cfg, out.parent / "project", tmp, choice["hero"], choice["scenes"])
        if len(backs) < 3:   # too little to draw from: plain frames spread over the film
            length = float(_ffprobe(cfg, film, "-show_entries", "format=duration"))
            for n, part in enumerate((0.15, 0.5, 0.8)[len(backs):], len(backs)):
                frame = tmp / f"back{n}.png"
                _run([cfg["ffmpeg"], "-v", "error", "-y", "-ss", f"{length * part:.2f}", "-i", str(film), "-frames:v", "1", str(frame)], cfg)
                backs.append(frame)
        for n, back in enumerate(backs, 1):
            if not back.is_file():
                raise HTTPException(status_code=502, detail="Could not draw the picture.")
            hero = f'<img class="hero" src="{heroes[n - 1].as_uri()}">' if heroes else ""
            _shoot(cfg, tmp, ART.format(**_fonts(), size=0, top=0, back=back.as_uri(), hero=hero), option_path(run_id, n, art=True))
    for n in (1, 2, 3):
        _bake(cfg, run_id, n, text, y)
    pick(run_id, 1)
    kept = drafts.get(db, run_id)
    return drafts.save(db, run_id, kept.get("title", ""), kept.get("caption", ""), kept.get("tags", ""), text)


def option_path(run_id: str, n: int, art: bool = False) -> Path | None:
    path = image_path(run_id)
    return None if path is None else path.with_name(f"thumbnail-{n}{'-art' if art else ''}.jpg")


def _fonts() -> dict:
    return {"deva": (FONTS / "Mukta-Deva.woff2").as_uri(), "latin": (FONTS / "Inter-700.woff2").as_uri()}


def _shoot(cfg, tmp: Path, page: str, out: Path) -> None:
    """A 1080x1920 page -> a JPEG."""
    (tmp / "t.html").write_text(page, encoding="utf-8")
    _run([cfg["chrome"], "--headless", "--no-sandbox", "--allow-file-access-from-files", "--hide-scrollbars", "--window-size=1080,1920",
          "--virtual-time-budget=3000", f"--screenshot={tmp / 'shot.png'}", (tmp / "t.html").as_uri()], cfg)
    _run([cfg["ffmpeg"], "-v", "error", "-y", "-i", str(tmp / "shot.png"), "-q:v", "2", str(out)], cfg)


def _bake(cfg, run_id: str, n: int, text: str, y: int = TOP) -> None:
    """The headline, y pixels from the top, on the picture -> thumbnail-<n>.jpg, the file that is uploaded."""
    art = option_path(run_id, n, art=True)
    if art is None or not art.is_file():
        raise HTTPException(status_code=404, detail="Create the thumbnails first.")
    title, size = headline(text)
    with tempfile.TemporaryDirectory() as d:
        _shoot(cfg, Path(d), TEXT.format(**_fonts(), back=art.as_uri(), size=size, top=y, headline=title), option_path(run_id, n))


def pick(run_id: str, n: int) -> None:
    option = option_path(run_id, n)
    if option is None or not option.is_file():
        raise HTTPException(status_code=404, detail="Create the thumbnails first.")
    image_path(run_id).write_bytes(option.read_bytes())


def chosen(run_id: str) -> int:
    """Which of the three is the thumbnail now; 0 when none is."""
    path = image_path(run_id)
    if path is None or not path.is_file():
        return 0
    now = path.read_bytes()
    return next((n for n in (1, 2, 3) if option_path(run_id, n).is_file() and option_path(run_id, n).read_bytes() == now), 0)


def upload_copy(run_id: str, render: str, text: str, y: int = TOP) -> str:
    """The render with the thumbnail held for SECONDS in front of it. A new thumbnail is a new file, so an upload in flight never changes.
    The words are put on the chosen picture now, so they are the ones in the box at the moment of upload."""
    film, image = _render(run_id, render), image_path(run_id)
    if (n := chosen(run_id)) and option_path(run_id, n, art=True).is_file():
        _bake(envcfg.load(), run_id, n, text, y)
        pick(run_id, n)
    if image is None or not image.is_file():
        raise HTTPException(status_code=404, detail="Create the thumbnail first.")
    stem = f"{film.stem}-{hashlib.sha1(image.read_bytes()).hexdigest()[:8]}{SUFFIX}"
    out = film.with_name(stem + ".mp4")
    cfg = envcfg.load()
    if not out.is_file() or out.stat().st_mtime < film.stat().st_mtime:
        w, h, fps = _ffprobe(cfg, film, "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate").split(",")[:3]
        part = film.with_name(stem + ".part")
        graph = (f"[0:v]scale={w}:{h},setsar=1,fps={fps},format=yuv420p[v0];[2:v]setsar=1,fps={fps},format=yuv420p[v1];"
                 "[2:a]aformat=sample_rates=48000:channel_layouts=stereo[a1];[v0][1:a][v1][a1]concat=n=2:v=1:a=1[v][a]")
        _run([cfg["ffmpeg"], "-v", "error", "-y", "-loop", "1", "-framerate", fps, "-t", str(SECONDS), "-i", str(image),
              "-f", "lavfi", "-t", str(SECONDS), "-i", "anullsrc=r=48000:cl=stereo", "-i", str(film), "-filter_complex", graph,
              "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
              "-f", "mp4", str(part)], cfg)
        part.replace(out)
    out.with_suffix(".jpg").write_bytes(image.read_bytes())   # the uploader sends this as the official thumbnail
    return out.name
