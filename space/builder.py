"""Writes video/project/, the HyperFrames project of a Space film: the 3D page, its library, the Scenes and the words on screen."""
import json
import shutil
import wave
from pathlib import Path

from book import captions
from book.builder import DEVANAGARI, _esc

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
THREE = HERE / "node_modules" / "three"
ADDONS = ["postprocessing/" + n for n in ("EffectComposer", "Pass", "RenderPass", "ShaderPass", "MaskPass", "UnrealBloomPass", "OutputPass")] + \
         ["shaders/" + n for n in ("CopyShader", "LuminosityHighPassShader", "OutputShader")] + ["loaders/GLTFLoader", "loaders/DRACOLoader", "utils/BufferGeometryUtils", "utils/SkeletonUtils"]
PER_GROUP = 5      # words on screen at once in a silent film


def r3(v):
    return round(v, 3)


def _clip(cls, i, start, end, track, kind, text):
    return f'<div id="{cls[0]}{i}" class="clip {cls}" data-start="{r3(start)}" data-duration="{r3(end - start)}" data-track-index="{track}" data-track-kind="{kind}"><span>{_esc(text)}</span></div>'


def overlays(tl):
    """The words, labels and tags as HTML elements over the canvas."""
    words, labels, tags = [], [], []
    for s in tl["scenes"]:
        if s.get("tags"):
            tags.append((s["start"], s["end"], " · ".join(s["tags"])))
        named = [n for n in s["sentences"] if n.get("label")]
        labels += [(n["start"], named[j + 1]["start"] if j + 1 < len(named) else s["end"], n["label"]) for j, n in enumerate(named)]
        for n in s["sentences"]:
            said = captions.times(n["text"], *n["speech"])
            if tl["silent"]:
                said = [(" ".join(w for w, _, _ in g), g[0][1], g[-1][2]) for g in (said[i:i + PER_GROUP] for i in range(0, len(said), PER_GROUP))]
            words += [(a, b, w) for w, a, b in said]
    rows = [("word", 3, "captions", words), ("label", 4, "graphics", labels), ("tag", 5, "graphics", tags)]
    return "\n".join(_clip(cls, i, a, b, track, kind, text) for cls, track, kind, items in rows for i, (a, b, text) in enumerate(items))


def page(tl, voice_seconds, custom=()):
    hindi = tl.get("language") == "Hindi"
    font = 'Inter, "Noto Sans Devanagari", sans-serif' if hindi else "Inter, sans-serif"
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
.word, .label, .tag {{ position: absolute; left: 60px; right: 60px; text-align: center; font-family: {font}; font-weight: 700; color: #fff; }}
.word {{ bottom: 600px; font-size: 84px; line-height: 1.15; }}
.label {{ bottom: 1600px; font-size: 76px; line-height: 1.15; }}
.tag {{ top: 340px; font-size: 34px; }}
.word span, .label span, .tag span {{ display: inline-block; padding: 12px 36px; border-radius: 24px; background: #0b1020; }}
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


def build(folder, timeline, scenes_dir, assets, voice=None):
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
    for s in timeline["scenes"]:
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
    if timeline.get("language") == "Hindi":
        put(ROOT / "book" / "fonts" / Path(DEVANAGARI).name, DEVANAGARI)

    order = [s["id"] for s in timeline["scenes"]]
    name = "space-" + folder.name
    write("index.html", page(timeline, voice_seconds, list(custom)))
    write("lib/data.js", "export default " + json.dumps({"timeline": timeline, "catalogue": assets["catalogue"]}, ensure_ascii=False) + ";\n")
    write("timeline.json", json.dumps({**timeline, "workspace": "space"}, indent=2, ensure_ascii=False))
    write("timing.json", json.dumps({"TOTAL": timeline["duration"], "ORDER": order, "OFF": {s["id"]: r3(s["start"]) for s in timeline["scenes"]}}))
    write("build-data.json", json.dumps({"scenes": [{"id": i, "shots": []} for i in order]}))
    write("hyperframes.json", json.dumps({"$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
                                          "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2))
    write("meta.json", json.dumps({"id": name, "name": name, "createdAt": "2026-12-23T00:00:00.000Z"}, indent=2))
    write("package.json", json.dumps({"name": name, "private": True, "type": "module"}, indent=2))
    return project
