"""Writes the HyperFrames project of one film: the page, the scripts, the fonts and the film's own data."""
import json
import shutil
from pathlib import Path

from . import fetch_assets

HERE = Path(__file__).resolve().parent
FONTS = {"Archivo Black": "ArchivoBlack-Regular.ttf", "Unbounded": "Unbounded.ttf"}

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Satisfying film</title>
<style>
@font-face { font-family: "Archivo Black"; src: url("assets/ArchivoBlack-Regular.ttf"); }
@font-face { font-family: "Unbounded"; src: url("assets/Unbounded.ttf"); font-weight: 200 900; }
html, body { margin: 0; background: #000; }
#root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
#gl { position: absolute; inset: 0; width: 1080px; height: 1920px; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="__SECONDS__" data-width="1080" data-height="1920" data-no-timeline>
  <canvas id="gl" width="1080" height="1920" data-layout-allow-overflow></canvas>
  <audio class="clip" id="a1" src="assets/sound.wav" data-start="0" data-duration="__SECONDS__" data-track-index="2"></audio>
</div>
<script type="module">
import { scene } from './lib/draw.js';
let draw = null;
async function start() {
  const get = (file, kind) => fetch('assets/' + file).then(r => { if (!r.ok) throw new Error(file + ' did not load'); return r[kind](); });
  const plan = await get('plan.json', 'json');
  const [film, bin] = await Promise.all([get('film.json', 'json'), get('frames.bin', 'arrayBuffer'),
    ...['800 40px "Unbounded"', '40px "Archivo Black"'].map(f => document.fonts.load(f))]);
  let picture = null;
  if (plan.picture) { picture = new Image(); picture.src = 'assets/' + plan.picture; await picture.decode(); }
  draw = scene(document.getElementById('gl'), plan, film, bin, picture);
  draw(window.__hfThreeTime || 0);
}
window.addEventListener('hf-seek', e => { if (draw) draw(e.detail.time); });
window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.satisfying = start();
</script>
</body>
</html>
"""


def build(folder, plan):
    """folder: the run folder, holding film/ (from make.js) and, for picture types, picture.jpg. Returns the project folder."""
    folder = Path(folder)
    if not all((HERE / "assets" / f).is_file() for f in FONTS.values()):
        fetch_assets.main()      # the first film on a PC: about 0.9 MB
    project = folder / "video" / "project"
    shutil.rmtree(project, ignore_errors=True)
    assets = project / "assets"
    assets.mkdir(parents=True)
    (project / "lib").mkdir()
    for name in ("sim.js", "draw.js"):
        shutil.copy2(HERE / "lib" / name, project / "lib" / name)
    for name in ("film.json", "frames.bin", "sound.wav"):
        shutil.copy2(folder / "film" / name, assets / name)
    for name in FONTS.values():
        shutil.copy2(HERE / "assets" / name, assets / name)
    page_plan = {k: plan[k] for k in ("type", "top", "end", "mark", "look", "focus")}
    page_plan["picture"] = None
    if plan["type"] != "gear":
        shutil.copy2(folder / "picture.jpg", assets / "picture.jpg")
        page_plan["picture"] = "picture.jpg"
    _json(assets / "plan.json", page_plan)
    _json(project / "timing.json", {"TOTAL": plan["seconds"], "ORDER": ["film"], "OFF": {"film": 0}})      # what the panel's Publish button and Preview look for
    _json(project / "hyperframes.json", {"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json", "paths": {"assets": "assets"}})
    _json(project / "meta.json", {"id": folder.name, "name": folder.name})
    _json(project / "package.json", {"name": "satisfying-film", "private": True, "type": "module"})
    (project / "index.html").write_text(PAGE.replace("__SECONDS__", f"{plan['seconds']:g}"), encoding="utf-8")
    return project


def _json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1), encoding="utf-8")
