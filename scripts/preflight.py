"""Checks every tool the pipeline needs, using only env.json. Prints OK or FIX for each; exits 1 on any FIX.

    python -I -X utf8 scripts\\preflight.py
"""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

VERSION_ARGS = {
    "node": ["--version"],
    "hyperframes": ["--version"],
    "ffmpeg": ["-version"],
    "ffprobe": ["-version"],
    "python": ["--version"],
    "claude": ["--version"],
    "rclone": ["version"],
}
FIX = {
    "node": "install Node 20+ (nvm) and set 'node' in env.json",
    "hyperframes": "cd kit; set npm_config_cache to the E: cache; npm install  (pinned in kit/package.json)",
    "ffmpeg": "ffmpeg is not on PATH in a fresh shell; set 'ffmpeg' in env.json to the hermes tools folder (see one-go/GOTCHAS.md)",
    "ffprobe": "put 'ffprobe' on PATH, or name it in env.local.json",
    "python": "use 'python' 3.13 with faster-whisper and edge-tts; 'python3' and 'py -3.13' do not work here",
    "chrome": "run: node kit/node_modules/hyperframes/dist/cli.js browser ensure, then put its 'browser path' in env.local.json",
    "claude": "put 'claude' on PATH, or name it in env.local.json",
    "rclone": "set 'rclone' in env.json (WinGet Links) and sign in the 'gdrive:' remote",
}


def _res(name, ok, detail="", fix=""):
    return {"name": name, "ok": ok, "detail": detail, "fix": fix}


def _on_project_drive(p):
    return Path(p).drive.upper() == envcfg.ROOT.drive.upper()


def _check_tool(cfg, name, runner):
    p = cfg.get(name)
    if not p or not Path(p).exists():
        return _res(name, False, str(p), FIX[name])
    if name == "chrome":
        return _res(name, True, str(p))
    args = VERSION_ARGS[name]
    cmd = [cfg["node"], p] + args if name == "hyperframes" else [p] + args
    try:
        r = runner(cmd, capture_output=True, text=True, timeout=60, env=envcfg.child_env(cfg))
    except Exception as e:  # noqa: BLE001
        return _res(name, False, str(e), FIX[name])
    if r.returncode != 0:
        return _res(name, False, (r.stderr or "").strip()[:120], FIX[name])
    first = (r.stdout or r.stderr or "").strip().splitlines()[0] if (r.stdout or r.stderr or "").strip() else ""
    if name == "hyperframes":
        want = cfg["hyperframes_version"]
        if want not in first:
            return _res(name, False, first, f"hyperframes must be {want} (pinned in kit/package.json); found '{first}'")
    return _res(name, True, first)


def check(cfg, runner=subprocess.run):
    out = []
    for name in ("node", "hyperframes", "ffmpeg", "ffprobe", "python", "chrome", "claude", "rclone"):
        out.append(_check_tool(cfg, name, runner))
    for k in ("HF_HOME", "TMP", "TEMP", "npm_config_cache"):
        v = cfg.get("env", {}).get(k)
        if not v:
            out.append(_res(k, False, "", f"set {k} in env.json under 'env', on the project's drive"))
        elif not _on_project_drive(v):
            out.append(_res(k, False, v, f"{k} must be on {envcfg.ROOT.drive} with the project, got {v}"))
        else:
            out.append(_res(k, True, v))
    return out


def report(results, out=print):
    bad = 0
    for r in results:
        if r["ok"]:
            out(f"OK   {r['name']}: {r['detail']}")
        else:
            bad += 1
            out(f"FIX  {r['name']}: {r['fix']}")
    out("preflight: all OK" if not bad else f"preflight: {bad} to fix")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(report(check(envcfg.load())))
