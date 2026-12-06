"""Reads env.json, the one place that names tool and cache paths. Every script in scripts/ goes through here.

    import envcfg
    cfg = envcfg.load()
    subprocess.run([cfg["ffmpeg"], ...], env=envcfg.child_env(cfg))
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_JSON = ROOT / "env.json"


def load(path=None):
    return json.loads(Path(path or ENV_JSON).read_text(encoding="utf-8"))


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


def tool(cfg, name):
    return cfg[name]
