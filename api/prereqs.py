"""What each Workspace needs on this PC, and what is missing. Only shown: nothing here stops anyone from opening a Workspace.

Each item: required (a video cannot be made without it) or not, status ready / missing (not on this PC) / off (here but not answering), and how to get it."""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import deps
import models
import n8n

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg  # noqa: E402
import preflight  # noqa: E402

GET = {
    "node": "winget install OpenJS.NodeJS.LTS",
    "hyperframes": "npm ci --prefix kit",
    "chrome": "node kit/node_modules/hyperframes/dist/cli.js browser ensure",
    "ffmpeg": "winget install Gyan.FFmpeg",
    "ffprobe": "winget install Gyan.FFmpeg",
    "claude": "winget install Anthropic.ClaudeCode",
}
NAMES = {"node": "Node.js", "hyperframes": "HyperFrames", "chrome": "HyperFrames browser", "ffmpeg": "ffmpeg", "ffprobe": "ffprobe", "claude": "Claude Code"}
USED_FOR = {
    "node": "Runs the renderer",
    "hyperframes": "Turns the page into a film",
    "chrome": "Draws every frame of the film",
    "ffmpeg": "Encodes the film and sets its loudness",
    "ffprobe": "Checks the finished film",
}


def _item(id_: str, name: str, used_for: str, status: str, detail: str = "", get: str = "", required: bool = True) -> dict:
    return {"id": id_, "name": name, "used_for": used_for, "required": required, "status": status, "detail": detail, "get": get}


def _answers(url: str) -> bool:
    try:
        with urllib.request.urlopen(url, timeout=3):
            return True
    except urllib.error.HTTPError:      # it said something, so it is running
        return True
    except (urllib.error.URLError, OSError, ValueError):
        return False


def _tool(name: str, used_for: str = "", required: bool = True):
    def check(cfg):
        found = preflight._check_tool(cfg, name, subprocess.run)
        return _item(name, NAMES[name], used_for or USED_FOR[name], "ready" if found["ok"] else "missing", found["detail"] if found["ok"] else "", GET[name], required)
    return check


def _claude(used_for: str, required: bool = True):
    return _tool("claude", used_for, required)


def _voicestudio(used_for: str, required: bool):
    def check(cfg):
        url = cfg.get("voicestudio_url") or "http://127.0.0.1:3900"
        up = _answers(url)
        return _item("voicestudio", "VoiceStudio", used_for, "ready" if up else "off", url if up else f"No answer at {url}", "Open the VoiceStudio app", required)
    return check


def _modules(id_: str, name: str, used_for: str, wanted: dict[str, str], python=lambda cfg: cfg["python"], required: bool = True):
    """Python packages: {import name: pip name}, looked for in the Python that runs them."""
    def check(cfg):
        exe = python(cfg)
        code = "import sys, importlib.util as u; print(*[m for m in sys.argv[1:] if u.find_spec(m) is None])"
        try:
            done = subprocess.run([exe, "-c", code, *wanted], capture_output=True, text=True, timeout=30)
            lacking = done.stdout.split() if done.returncode == 0 else list(wanted)
        except (OSError, TypeError, subprocess.TimeoutExpired):
            lacking = list(wanted)
        path = Path(exe or "python")
        short = str(path.relative_to(ROOT) if path.is_relative_to(ROOT) else path)      # the project folder may have a space in its name
        get = f"{short} -m pip install {' '.join(wanted[m] for m in lacking)}"
        return _item(id_, name, used_for, "missing" if lacking else "ready", f"Not installed: {', '.join(lacking)}" if lacking else str(exe), get, required)
    return check


def _docker(cfg):
    d = deps.docker_check()
    here = shutil.which("docker") or Path(deps.DEFAULT_BIN).is_file()
    return _item("docker", "Docker Desktop", "Runs the search engine (SearXNG)", "ready" if d["connected"] else "off" if here else "missing",
                 "" if d["connected"] else "Installed, but not running" if here else "", "Start Docker Desktop" if here else "winget install Docker.DockerDesktop")


def _searxng(cfg):
    url = (os.environ.get("SEARXNG_URL") or "http://localhost:8080").rstrip("/")
    up = _answers(url)
    return _item("searxng", "SearXNG", "Finds the sources of a script", "ready" if up else "off", url if up else f"No answer at {url}", "docker start searxng (first time: README, step 3)")


def _ollama(name: str, used_for: str, required: bool = True):
    """Ollama and the local models of the Sikh History pipeline; the Overview lists each model."""
    def check(cfg):
        found = models.check()
        if not found["ollama"]["connected"]:
            here = shutil.which("ollama")
            return _item("ollama", name, used_for, "off" if here else "missing", f"No answer at {found['ollama']['url']}", "ollama serve" if here else "winget install Ollama.Ollama", required)
        lacking = [m for m in found["models"] if m["status"] != "available"]
        return _item("ollama", name, used_for, "missing" if lacking else "ready", f"Not downloaded: {', '.join(m['name'] for m in lacking)}" if lacking else "",
                     lacking[0]["get"] if lacking else "", required)
    return check


def _book_model(cfg):
    model, url = cfg.get("env", {}).get("VP_VISION_OLLAMA") or "qwen3.5:9b", "http://127.0.0.1:11434"      # as book/extract.py asks it
    used_for = "Finds the chapters of a book that has no table of contents"
    try:
        have = {models._tag(m["name"]) for m in models._ollama("/api/tags", url).get("models", [])}
    except (urllib.error.URLError, OSError, ValueError):
        here = shutil.which("ollama")
        return _item("ollama", f"Ollama with {model}", used_for, "off" if here else "missing", f"No answer at {url}", "ollama serve" if here else "winget install Ollama.Ollama", False)
    return _item("ollama", f"Ollama with {model}", used_for, "ready" if models._tag(model) in have else "missing", "", f"ollama pull {model}", False)


def _n8n(cfg):
    d = n8n.check()
    return _item("n8n", "n8n", "Runs the steps of the pipeline", "ready" if d["connected"] else "off", d["url"] if d["connected"] else f"No answer at {d['url']}",
                 "npm start (first time: README, step 4)")


def _bash(cfg):
    drive = Path(ROOT.anchor or "/")
    places = [os.environ.get("VP_BASH"), Path(os.environ.get("ProgramFiles") or r"C:\Program Files") / "Git/bin/bash.exe", drive / "Git/bin/bash.exe"]
    found = next((str(p) for p in places if p and Path(p).is_file()), None) or (None if sys.platform == "win32" else shutil.which("bash"))
    return _item("bash", "Git Bash", "Runs the commands of the workflow", "ready" if found else "missing", found or "", "winget install Git.Git")


def _files(id_: str, name: str, used_for: str, folder: str, pattern: str, get: str, required: bool = True):
    def check(cfg):
        found = any((ROOT / folder).glob(pattern))
        return _item(id_, name, used_for, "ready" if found else "missing", "" if found else f"Nothing in {folder}", get, required)
    return check


def _fonts(cfg):
    ready = all((ROOT / "satisfying" / "assets" / f).is_file() for f in ("ArchivoBlack-Regular.ttf", "Unbounded.ttf"))
    return _item("fonts", "Two fonts", "The text in the film", "ready" if ready else "missing", "" if ready else "They download by themselves with the first video (0.9 MB)", "", False)


def _pipeline_python(cfg):
    """The Python the n8n workflow calls (start-n8n.cmd): VP_PYTHON, else the one on PATH."""
    return os.environ.get("VP_PYTHON") or shutil.which("python") or shutil.which("python3")


FILM = [_tool(n) for n in ("node", "hyperframes", "chrome", "ffmpeg", "ffprobe")]
NEEDS = {
    "satisfying": [*FILM, _fonts, _claude("Writes the words and looks at the finished film. Not needed when Use Claude is off", required=False)],
    "space": [*FILM, _claude("Plans the film and writes its scenes"),
              _files("three", "three.js", "Draws the planets in 3D", "space/node_modules/three", "package.json", "npm ci --prefix space"),
              _files("space-assets", "Space pictures", "The surfaces of planets and moons", "space/assets/files", "*",
                     "python -X utf8 -m space.assets fetch (or let the first film do it: 43 MB)", required=False),
              _voicestudio("The narrator. Not needed for a film without a voice", required=False)],
    "book": [*FILM, _claude("Writes the script and plans the scenes"), _modules("pymupdf", "PyMuPDF", "Reads the PDF", {"fitz": "pymupdf"}),
             _voicestudio("The narrator", required=True), _book_model],
    "sikh": [*FILM, _claude("Writes and draws the film"), _n8n, _bash, _docker, _searxng, _ollama("Ollama and the local models", "Create with AI, Sync assets, voice and Whisper. Not needed to write a script", required=False),
             _modules("research-python", "Research packages for Python", "Reads videos and PDFs for the research",
                      {"faster_whisper": "faster-whisper", "yt_dlp": "yt-dlp", "fitz": "pymupdf", "PIL": "pillow"}, _pipeline_python),
             _files("sfx", "Sound effects", "The sound of the film", "kit/assets/sfx", "*.mp3", "Ask the owner of the project: git does not carry them")],
}


def check(workspace: str) -> dict:
    cfg = envcfg.load()
    with ThreadPoolExecutor(max_workers=8) as pool:      # together, so one service that does not answer costs a few seconds, not a minute
        items = list(pool.map(lambda c: c(cfg), NEEDS[workspace]))
    return {"workspace": workspace, "ready": all(i["status"] == "ready" for i in items if i["required"]), "items": items,
            "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
