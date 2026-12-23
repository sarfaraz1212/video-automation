"""Writes video/project/, the HyperFrames project of a Space film: the 3D page, its library, the Scenes and the text on screen."""
import json
import shutil
import wave
from pathlib import Path

from book.builder import DEVANAGARI, _esc

from . import timeline

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
THREE = HERE / "node_modules" / "three"
ADDONS = ["postprocessing/" + n for n in ("EffectComposer", "Pass", "RenderPass", "ShaderPass", "MaskPass", "UnrealBloomPass", "OutputPass")] + \
         ["shaders/" + n for n in ("CopyShader", "LuminosityHighPassShader", "OutputShader")] + ["loaders/GLTFLoader", "loaders/DRACOLoader", "utils/BufferGeometryUtils", "utils/SkeletonUtils"]


def r3(v):
    return round(v, 3)


def _clip(cls, i, start, end, track, inner):
    return f'<div id="{cls[0]}{i}" class="clip {cls}" data-start="{r3(start)}" data-duration="{r3(end - start)}" data-track-index="{track}" data-track-kind="graphics"><div>{inner}</div></div>'


def overlays(tl):
    """One text per sentence (its headline, the sentence, the tiny scale note), and on a travel leg the next planet and the hint. No captions."""
    words = timeline.TAGS[tl.get("language", "English")]
    says, hints = [], []
    for s in tl["scenes"]:
        note = f"<i>{_esc(' · '.join(s['tags']))}</i>" if s.get("tags") else ""
        for j, n in enumerate(s["sentences"]):
            head = f"<b>{_esc(n['label'])}</b>" if n.get("label") else ""
            until = s["sentences"][j + 1]["start"] if j + 1 < len(s["sentences"]) else s["end"]
            says.append((n["start"], until, f"{head}<span>{_esc(n['text'])}</span>{note}"))
        if s.get("next"):
            says.append((s["start"] + 0.4, s["end"], f"<b>{_esc(words['next'])}: {_esc(s['next'])}</b>"))
            hints.append((s["start"] + 0.6, s["end"] - 0.3, f"<em>&#8250;&#8250;</em>{_esc(words['hold'])}"))
    rows = [("say", 3, says), ("hint", 4, hints)]
    return "\n".join(_clip(cls, i, a, b, track, inner) for cls, track, items in rows for i, (a, b, inner) in enumerate(items))


def page(tl, voice_seconds, custom=()):
    hindi = tl.get("language") == "Hindi"
    serif, sans = ('"EB Garamond", "Noto Sans Devanagari", serif', 'Montserrat, "Noto Sans Devanagari", sans-serif') if hindi else ('"EB Garamond", serif', "Montserrat, sans-serif")
    spaced = "0" if hindi else "0.3em"      # letter spacing breaks Devanagari
    face = f'@font-face {{ font-family: "Noto Sans Devanagari"; src: url("{DEVANAGARI}"); font-weight: 100 900; }}\n' if hindi else ""
    imports = "".join(f"import './scenes/{s['id']}.js';\n" for s in tl["scenes"])
    imports += "".join(f"import b{i} from './bodies/{body}.js';\n" for i, body in enumerate(custom))
    bodies = ", ".join(f"{json.dumps(body)}: b{i}" for i, body in enumerate(custom))
    return f"""<!doctype html>
<html lang="{"hi" if hindi else "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<style>
{face}* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #000; }}
#root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; }}
#gl {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
.say, .hint {{ position: absolute; text-align: center; color: #fff; text-shadow: 0 2px 3px rgba(0,0,0,0.95), 0 0 14px rgba(0,0,0,0.9), 0 0 42px rgba(0,0,0,0.85); }}
.say {{ left: 90px; right: 90px; top: 200px; }}
.say b {{ display: block; font: 700 40px/1.3 {sans}; letter-spacing: {spaced}; text-transform: uppercase; color: #ffd9a0; margin-bottom: 18px; }}
.say span {{ display: block; font: 400 60px/1.24 {serif}; text-wrap: balance; }}
.say i {{ display: block; font: 400 22px/1.3 {sans}; letter-spacing: {spaced}; text-transform: uppercase; color: #c9d2e3; margin-top: 18px; }}
.hint {{ right: 56px; top: 880px; width: 230px; font: 700 26px/1.5 {sans}; letter-spacing: 0.08em; text-transform: uppercase; }}
.hint em {{ display: block; font: 400 84px/0.9 {serif}; color: #ffd9a0; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{tl["duration"]}" data-width="1080" data-height="1920" data-no-timeline>
<canvas id="gl" width="1080" height="1920" data-layout-allow-overflow></canvas>
{overlays(tl)}
<audio id="vo" class="clip" src="assets/voice/take.wav" data-start="0.3" data-duration="{voice_seconds}" data-track-index="2"></audio>
</div>
<script type="importmap">{{"imports":{{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}}}</script>
<script type="module">
import {{ start }} from './lib/director.js';
{imports}window.__hf = window.__hf || {{}};
window.__hf.buildReady = window.__hf.buildReady || {{}};
window.__hf.buildReady.space = start({{{bodies}}});
</script>
</body>
</html>
"""


def build(folder, tl, scenes_dir, assets, voice=None):
    """assets: {"catalogue": {id: entry}, "custom": {body id: path of its module}}. Returns the project folder, written from empty.
    voice: the Take to use when it is not folder/voice/take.wav (a single Scene is probed in a folder of its own)."""
    folder = Path(folder)
    project = folder / "video" / "project"
    shutil.rmtree(project, ignore_errors=True)

    def put(src, dest):
        (project / dest).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, project / dest)

    def write(name, text):
        (project / name).parent.mkdir(parents=True, exist_ok=True)
        (project / name).write_bytes(text.encode("utf-8"))

    for f in (HERE / "lib").glob("*.js"):
        put(f, f"lib/{f.name}")
    for name in ("three.module.js", "three.core.js"):
        put(THREE / "build" / name, f"lib/{name}")
    for name in ADDONS:
        put(THREE / "examples" / "jsm" / f"{name}.js", f"lib/addons/{name}.js")
    for name in ("draco_wasm_wrapper.js", "draco_decoder.wasm"):      # NASA's models are Draco-compressed
        put(THREE / "examples" / "jsm" / "libs" / "draco" / "gltf" / name, f"lib/addons/libs/draco/gltf/{name}")
    for s in tl["scenes"]:
        put(Path(scenes_dir) / f"{s['id']}.js", f"scenes/{s['id']}.js")
    custom = assets.get("custom") or {}
    for body, path in custom.items():
        put(path, f"bodies/{body}.js")
    for entry in assets["catalogue"].values():
        for name in (entry.get("files") or {}).values():
            put(HERE / "assets" / "files" / name, f"assets/files/{name}")
    voice = Path(voice or folder / "voice" / "take.wav")
    put(voice, "assets/voice/take.wav")
    with wave.open(str(voice)) as w:
        voice_seconds = r3(w.getnframes() / w.getframerate())
    if tl.get("language") == "Hindi":
        put(ROOT / "book" / "fonts" / Path(DEVANAGARI).name, DEVANAGARI)

    order = [s["id"] for s in tl["scenes"]]
    name = "space-" + folder.name
    write("index.html", page(tl, voice_seconds, list(custom)))
    write("lib/data.js", "export default " + json.dumps({"timeline": tl, "catalogue": assets["catalogue"]}, ensure_ascii=False) + ";\n")
    write("timeline.json", json.dumps({**tl, "workspace": "space"}, indent=2, ensure_ascii=False))
    write("timing.json", json.dumps({"TOTAL": tl["duration"], "ORDER": order, "OFF": {s["id"]: r3(s["start"]) for s in tl["scenes"]}}))
    write("build-data.json", json.dumps({"scenes": [{"id": i, "shots": []} for i in order]}))
    write("hyperframes.json", json.dumps({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
                                          "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2))
    write("meta.json", json.dumps({"id": name, "name": name, "createdAt": "2026-12-23T00:00:00.000Z"}, indent=2))
    write("package.json", json.dumps({"name": name, "private": True, "type": "module"}, indent=2))
    return project
