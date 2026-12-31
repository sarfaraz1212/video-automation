"""Reads env.json, the one place that names tool and cache paths. Every script in scripts/ goes through here.

No machine path is written in env.json: ${ROOT} is the project folder, ~ the home folder, a bare tool name is looked up on PATH and
a * picks the newest match. A PC that keeps something elsewhere names it in env.local.json (not in git), which wins. kit/envcfg.mjs does the same.

    import envcfg
    cfg = envcfg.load()
    subprocess.run([cfg["ffmpeg"], ...], env=envcfg.child_env(cfg))
"""
import glob
import json
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_JSON = ROOT / "env.json"


TOOLS = ("node", "ffmpeg", "ffprobe", "python", "chrome", "claude", "rclone", "omnivoice_python")


def expand(value):
    """${ROOT}, ~ and * in one string, or in every string inside a dict or list."""
    if isinstance(value, dict):
        return {k: expand(v) for k, v in value.items()}
    if isinstance(value, list):
        return [expand(v) for v in value]
    if not isinstance(value, str) or not (value.startswith("~") or "${ROOT}" in value):
        return value
    path = os.path.normpath(os.path.expanduser(value.replace("${ROOT}", str(ROOT))))
    if "*" in path:
        path = max(glob.glob(path), default=path)
    return Path(path).as_posix()


def _find(name, value):
    if "/" in value or "\\" in value:
        return value
    if value == "python":
        return Path(sys.executable).as_posix()
    found = shutil.which(value)
    return Path(found).as_posix() if found else value


def load(path=None):
    path = Path(path or ENV_JSON)
    cfg = json.loads(path.read_text(encoding="utf-8"))
    local = path.with_name("env.local.json")
    if local.is_file():
        mine = json.loads(local.read_text(encoding="utf-8"))
        cfg = {**cfg, **mine, "env": {**cfg.get("env", {}), **mine.get("env", {})}}
    cfg = expand(cfg)
    return {k: _find(k, v) if k in TOOLS else v for k, v in cfg.items()}


def _native(p):
    return str(Path(p))


def child_env(cfg, base=None):
    """The environment to hand to every child process: ffmpeg and node on PATH, temp and caches on E:."""
    env = dict(os.environ if base is None else base)
    front = []
    for key in ("ffmpeg", "node"):
        d = _native(Path(cfg[key]).parent) if key in cfg else None
        if d and d not in front:
            front.append(d)
    env["PATH"] = os.pathsep.join(front + [env.get("PATH", "")])
    for k, v in cfg.get("env", {}).items():
        env[k] = _native(v)
    return env


def script_only(cfg):
    """True while a run stops after its script and nothing local (voice, Whisper) is started: env.json script_only, or VP_SCRIPT_ONLY=1/0."""
    asked = os.environ.get("VP_SCRIPT_ONLY")
    return asked == "1" if asked else cfg.get("script_only") is True


def tool(cfg, name):
    return cfg[name]
