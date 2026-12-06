#!/usr/bin/env python3
"""Shared settings of the video pipeline on this Windows PC: paths, the model list, and how to find
Docker, Docker's disk image and Chrome. Used by check_prereqs.py, space_check.py, open_page.py and
install_and_start.sh (which asks for the model list through the command line below).

Command line:
  python vp_common.py models            one line per model: key|kind|repo|bytes|label
  python vp_common.py present <key>     exit 0 when that model's files are on disk
  python vp_common.py ollama <key>      exit 0 when the Ollama model made from that GGUF exists
  python vp_common.py ollama-name <key> the Ollama model name
  python vp_common.py gguf <key>        the GGUF's real file, relative to HF_HOME (forward slashes)
  python vp_common.py docker-disk       the folder that holds Docker Desktop's disk image
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

HOME = Path.home()
LOCALAPPDATA = Path(os.environ.get("LOCALAPPDATA") or HOME / "AppData" / "Local")
APPDATA = Path(os.environ.get("APPDATA") or HOME / "AppData" / "Roaming")
PROJECT = Path(os.environ.get("VIDEO_PIPELINE_DIR") or Path(__file__).resolve().parent.parent)
SCRIPTS = PROJECT / "scripts"
LOGS = PROJECT / "logs"
# the pipeline folder (runs, PIPELINE.md, make_video.py) sits next to this n8n folder; override with VP_PIPELINE_DIR
PIPE = Path(os.environ.get("VP_PIPELINE_DIR") or PROJECT.parent / "pipeline")
DRIVE = PROJECT.drive or "E:"                     # the drive this project lives on; everything installs here
DRIVE_ROOT = Path(PROJECT.anchor or "E:\\")
HF_HOME = Path(os.environ.get("HF_HOME") or DRIVE_ROOT / "hf-cache")
HF_HUB = HF_HOME / "hub"
OLLAMA_STORE = Path(os.environ.get("OLLAMA_STORE") or HF_HOME / "ollama")
N8N_START = Path(os.environ.get("N8N_START_CMD") or PROJECT / "start-n8n.cmd")   # next to the scripts folder
SYSTEM_DRIVE = (os.environ.get("SystemDrive") or "C:").upper()

# name, how it gets onto the PC, expected size of what gets built or pulled, label
IMAGES = [
    ("vp-ml:local", "build", 7.0, "ML runtime image (Python, PyTorch, transformers, WhisperX)"),
    ("ollama/ollama:latest", "pull", 3.5, "Ollama runtime image"),
    ("vp-hyperframes:local", "build", 1.5, "HyperFrames toolbox image"),
]

# kind "gguf": the file is read from the Hugging Face cache and registered in Ollama with a Modelfile
# (FROM <file>), so nothing is pulled. kind "hf": used straight from the cache.
MODELS = [
    {"key": "dl_qwen35", "kind": "gguf", "label": "Qwen3.5-9B (Q4_K_M)",
     "repo": "bartowski/Qwen_Qwen3.5-9B-GGUF", "file": "Qwen_Qwen3.5-9B-Q4_K_M.gguf",
     "ollama": "qwen3.5-9b:q4_k_m", "bytes": 6_200_000_000, "size": "~6.2 GB",
     "purpose": "Condense research, titles/tags, first look at frames"},
    {"key": "dl_emb", "kind": "hf", "label": "Qwen3-Embedding-0.6B", "repo": "Qwen/Qwen3-Embedding-0.6B",
     "bytes": 1_200_000_000, "size": "~1.2 GB", "purpose": "Research: fast relevance filter"},
    {"key": "dl_rerank", "kind": "hf", "label": "Qwen3-Reranker-0.6B", "repo": "Qwen/Qwen3-Reranker-0.6B",
     "bytes": 1_200_000_000, "size": "~1.2 GB", "purpose": "Research: pick the best ~15 chunks"},
    {"key": "dl_whisper", "kind": "hf", "label": "Whisper large-v3", "repo": "Systran/faster-whisper-large-v3",
     "bytes": 3_100_000_000, "size": "~3.1 GB", "purpose": "Transcribe Hindi voiceover, word timings"},
    {"key": "dl_hindi", "kind": "hf", "label": "Hindi alignment model (wav2vec2)",
     "repo": "theainerd/Wav2Vec2-large-xlsr-hindi", "bytes": 1_300_000_000, "size": "~1.3 GB",
     "purpose": "WhisperX word-level alignment for Hindi"},
]


def model(key):
    return next(m for m in MODELS if m["key"] == key)


def repo_dir(repo):
    return HF_HUB / ("models--" + repo.replace("/", "--"))


def _weights(d, name=None):
    """Weight files of a cached repo that resolve to real data (snapshot entries are links)."""
    pats = [name] if name else ["*.safetensors", "*.bin", "*.gguf"]
    out = []
    for pat in pats:
        for f in d.glob(f"snapshots/*/{pat}"):
            try:
                if f.stat().st_size > 50_000_000:
                    out.append(f)
            except OSError:
                pass
    return out


def hf_state(m):
    """'present', 'partial' or 'missing', and the repo's cache folder."""
    d = repo_dir(m["repo"])
    good = _weights(d, m.get("file"))
    partial = list(d.glob("blobs/*.incomplete")) if d.exists() else []
    if good and not partial:
        return "present", d
    return ("partial" if good or partial else "missing"), d


def gguf_real(m):
    good = _weights(repo_dir(m["repo"]), m["file"])
    return Path(os.path.realpath(good[0])) if good else None


def weight_bytes(m):
    return sum(os.path.getsize(os.path.realpath(f)) for f in _weights(repo_dir(m["repo"]), m.get("file")))


def ollama_manifest(name):
    """The manifest file Ollama writes for a locally created model, or None.

    Current Ollama writes manifests-v2/ollama.com/library/<name>/<tag>. Older builds used
    manifests/registry.ollama.ai/library/<name>/<tag>. On this PC the manifest is a symlink,
    which Windows shows as an empty file, so a symlink counts.
    """
    model_name, _, tag = name.partition(":")
    tag = (tag or "latest").lower()
    model_name = model_name.lower()
    suffixes = (
        f"registry.ollama.ai/library/{model_name}/{tag}",
        f"ollama.com/library/{model_name}/{tag}",
    )
    roots = (
        OLLAMA_STORE / "models" / "manifests",
        OLLAMA_STORE / "models" / "manifests-v2",
    )
    for root in roots:
        if not root.exists():
            continue
        for f in root.rglob("*"):
            if not (f.is_file() or f.is_symlink()):
                continue
            if f.relative_to(root).as_posix().lower() in suffixes:
                return f
    return None


def docker_exe():
    return shutil.which("docker")


def docker_up(timeout=20):
    exe = docker_exe()
    if not exe:
        return False, "docker command not found"
    try:
        p = subprocess.run([exe, "info", "--format", "{{.ServerVersion}}"], capture_output=True,
                           text=True, encoding="utf-8", errors="replace", timeout=timeout)
    except subprocess.TimeoutExpired:
        return False, "docker info timed out"
    out = (p.stdout or "").strip()
    return (p.returncode == 0 and bool(out)), (out if p.returncode == 0 and out else (p.stderr or out).strip())


def docker_desktop_exe():
    for p in (DRIVE_ROOT / "Docker" / "DockerDesktop" / "Docker Desktop.exe",
              Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Docker" / "Docker" / "Docker Desktop.exe"):
        if p.exists():
            return p
    return None


def docker_disk_dir():
    """Folder with Docker Desktop's data disk (docker_data.vhdx). Looks at the setting, then at where the
    docker-desktop WSL distribution is registered, then at the default folder on C:."""
    candidates = []
    for name in ("settings-store.json", "settings.json"):
        f = APPDATA / "Docker" / name
        if f.exists():
            try:
                import json
                d = json.loads(f.read_text(encoding="utf-8"))
                for key in ("CustomWslDistroDir", "customWslDistroDir", "DataFolder", "dataFolder"):
                    if d.get(key):
                        candidates += [Path(d[key]) / "disk", Path(d[key])]
            except Exception:
                pass
    try:
        import winreg
        base = r"Software\Microsoft\Windows\CurrentVersion\Lxss"
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, base) as root:
            for i in range(winreg.QueryInfoKey(root)[0]):
                with winreg.OpenKey(root, winreg.EnumKey(root, i)) as k:
                    if winreg.QueryValueEx(k, "DistributionName")[0].startswith("docker-desktop"):
                        p = Path(winreg.QueryValueEx(k, "BasePath")[0].replace("\\\\?\\", ""))
                        candidates += [p.parent / "disk", p.parent / "data", p]
    except (ImportError, OSError):
        pass
    candidates += [LOCALAPPDATA / "Docker" / "wsl" / "disk", LOCALAPPDATA / "Docker" / "wsl" / "data"]
    for c in candidates:
        if any((c / n).exists() for n in ("docker_data.vhdx", "ext4.vhdx")):
            return c
    return None


def chrome_exe():
    roots = [os.environ.get("ProgramFiles", r"C:\Program Files"),
             os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"), str(LOCALAPPDATA)]
    for r in roots:
        p = Path(r) / "Google" / "Chrome" / "Application" / "chrome.exe"
        if p.exists():
            return p
    return None


def open_in_chrome(target):
    """Open a file or URL in Chrome without waiting for it. OPEN_REPORTS=0 switches this off (test runs)."""
    if os.environ.get("OPEN_REPORTS") == "0":
        return "skipped (OPEN_REPORTS=0)"
    flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    exe = chrome_exe()
    if exe is None:
        os.startfile(target)  # the default app for .html
        return "opened with the default app"
    subprocess.Popen([str(exe), str(target)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                     stderr=subprocess.DEVNULL, creationflags=flags, close_fds=True)
    return "opened in Chrome"


def _main(argv):
    cmd = argv[0] if argv else ""
    if cmd == "models":
        for m in MODELS:
            print("|".join([m["key"], m["kind"], m["repo"], str(m["bytes"]), m["label"]]))
        return 0
    if cmd == "present":
        return 0 if hf_state(model(argv[1]))[0] == "present" else 1
    if cmd == "ollama":
        return 0 if ollama_manifest(model(argv[1])["ollama"]) else 1
    if cmd == "ollama-name":
        print(model(argv[1])["ollama"])
        return 0
    if cmd == "file":
        print(model(argv[1]).get("file", ""))
        return 0
    if cmd == "gguf":
        p = gguf_real(model(argv[1]))
        if p is None:
            return 1
        print(p.relative_to(Path(os.path.realpath(HF_HOME))).as_posix())
        return 0
    if cmd == "docker-disk":
        d = docker_disk_dir()
        if d is None:
            return 1
        print(d.as_posix())
        return 0
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(_main(sys.argv[1:]))
