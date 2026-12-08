#!/usr/bin/env python3
"""Prerequisite checker for the video pipeline on this Windows PC (see PIPELINE.md section 3).

Usage (python = the full path of python.exe):
  python check_prereqs.py              # table in a terminal, JSON when piped (n8n)
  python check_prereqs.py --json       # force JSON on stdout
  python check_prereqs.py --html       # also write the dashboard to <pipeline>\\logs\\prereq-report.html
  python check_prereqs.py --html --open  # ...and open it in Chrome
  python check_prereqs.py --html-stdout  # print only the dashboard HTML (n8n webhook)
  python check_prereqs.py --json --embed-html  # JSON with the dashboard in "page" (n8n HTML node)
  python check_prereqs.py --deep       # also sends one tiny prompt to Claude to prove login

Always exits 0; read "ok" in the JSON (false if any check has status "fail").
Statuses: pass | warn (works, fix soon / later phase) | fail (blocks the pipeline)
          | install (Install & start will do it) | optional | manual (check by hand).
"""
import ctypes, datetime, glob, html, json, os, re, shutil, socket, subprocess, sys
import urllib.error, urllib.request
from pathlib import Path

import vp_common as vp

PROJECT = vp.PROJECT
DRIVE = vp.DRIVE                  # the drive everything installs on (where this project folder is)
SYS = vp.SYSTEM_DRIVE             # the system drive nothing new may land on
# the pipeline folder (PIPELINE.md, make_video.py, style, library) sits next to this n8n folder; override with VP_PIPELINE_DIR
PIPE = Path(os.environ.get("VP_PIPELINE_DIR") or PROJECT.parent / "pipeline")
FACTS = {"os": "Windows", "gpu": "no NVIDIA GPU found"}   # filled in by the checks, used in the LLM prompt
HOME = vp.HOME
DEEP = "--deep" in sys.argv
AS_JSON = "--json" in sys.argv or not sys.stdout.isatty()
WANT_HTML = "--html" in sys.argv
OPEN_HTML = "--open" in sys.argv
PYEXE = sys.executable
SCRIPT = Path(__file__).resolve()
checks = []


def add(group, name, status, detail="", fix="", **extra):
    checks.append({"group": group, "name": name, "status": status, "detail": detail, "fix": fix, **extra})


def run(cmd, timeout=30, cwd=None):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace",
                           timeout=timeout, cwd=cwd, stdin=subprocess.DEVNULL)
        return p.returncode, (p.stdout + p.stderr).strip()
    except (FileNotFoundError, OSError):
        return 127, "not found"
    except subprocess.TimeoutExpired:
        return 124, "timed out"


def http(url, timeout=5):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "video-pipeline-checker/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read(2_000_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return 0, str(e)


def ver(s):
    m = re.search(r"(\d+)\.(\d+)(?:\.(\d+))?", s or "")
    return tuple(int(x or 0) for x in m.groups()) if m else (0, 0, 0)


def which(*names):
    for n in names:
        p = shutil.which(n)
        if p:
            return p
    return None


def human(n):
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if n < 1024:
            return f"{n:.1f} {unit}" if unit in ("GB", "TB") else f"{n:.0f} {unit}"
        n /= 1024
    return f"{n:.1f} PB"


def dir_size(path):
    p = Path(path)
    if p.is_file():
        return p.stat().st_size
    total = 0
    for dp, _, files in os.walk(p):
        for f in files:
            fp = os.path.join(dp, f)
            if not os.path.islink(fp):
                total += os.path.getsize(fp)
    return total


def on_system_drive(path):
    return str(path).upper().startswith(vp.SYSTEM_DRIVE)


# ── System ────────────────────────────────────────────────────────────────
def check_system():
    g = "system"
    w = sys.getwindowsversion()
    FACTS["os"] = f"Windows {'11' if w.build >= 22000 else '10'}"
    add(g, "Operating system", "pass", f"{FACTS['os']} (build {w.build})")

    if which("nvidia-smi"):
        rc, out = run([which("nvidia-smi"), "--query-gpu=name,memory.total,driver_version",
                       "--format=csv,noheader,nounits"])
        if rc == 0 and out:
            name, mem, drv = [x.strip() for x in out.splitlines()[0].split(",")]
            _, hdr = run([which("nvidia-smi")])
            cuda = re.search(r"CUDA(?: UMD)? Version:\s*([\d.]+)", hdr)
            cuda = cuda.group(1) if cuda else "?"
            ok = int(float(mem)) >= 7500
            FACTS["gpu"] = f"{name}, {round(float(mem) / 1024)} GB"
            add(g, "NVIDIA GPU", "pass" if ok else "warn",
                f"{name}, {int(float(mem))} MiB, driver {drv}, CUDA {cuda}",
                "" if ok else f"Pipeline is sized for 8 GB VRAM; this GPU has {int(float(mem))} MiB")
        else:
            add(g, "NVIDIA GPU", "fail", out[:200], "Update or reinstall the NVIDIA driver (NVIDIA App)")
    else:
        add(g, "NVIDIA GPU", "fail", "nvidia-smi not found",
            "Run the pipeline on a PC with an NVIDIA GPU (8 GB VRAM), or install the NVIDIA driver (NVIDIA App)")

    class MemoryStatus(ctypes.Structure):
        _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong)] + [
            (n, ctypes.c_ulonglong) for n in ("ullTotalPhys", "ullAvailPhys", "ullTotalPageFile",
                                              "ullAvailPageFile", "ullTotalVirtual", "ullAvailVirtual",
                                              "ullAvailExtendedVirtual")]

    m = MemoryStatus()
    m.dwLength = ctypes.sizeof(m)
    if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)):
        gb = m.ullTotalPhys / 1024 ** 3
        add(g, "System RAM", "pass" if gb >= 15 else "warn", f"{gb:.0f} GB",
            "" if gb >= 15 else "16 GB+ recommended")
    else:
        add(g, "System RAM", "warn", "could not read")

    free = shutil.disk_usage(PROJECT).free / 1e9
    st = "pass" if free >= 35 else "warn"
    add(g, f"Free disk (pipeline drive {PROJECT.drive})", st, f"{free:.0f} GB free",
        "" if st == "pass" else "~35 GB recommended; the Disk space check node decides before anything downloads")

    d = vp.docker_disk_dir()
    if d is None:
        add(g, "Docker disk image location", "warn", "no Docker disk image found",
            "Start Docker Desktop once, then set Settings > Resources > Advanced > Disk image location to a folder on {DRIVE}")
    elif on_system_drive(d):
        add(g, "Docker disk image location", "fail", f"{d} is on the system drive",
            "Docker Desktop > Settings > Resources > Advanced > Disk image location: choose a folder on {DRIVE}, "
            f"then Apply & restart (nothing new may land on {SYS})")
    else:
        add(g, "Docker disk image location", "pass",
            f"{d} · {shutil.disk_usage(d).free / 1e9:.0f} GB free on {d.drive}")


# ── Command-line tools ────────────────────────────────────────────────────
def find_ffmpeg(name):
    p = which(name)
    if p:
        return p, True
    for pat in (str(vp.DRIVE_ROOT / "ffmpeg" / "bin"), str(vp.DRIVE_ROOT / "tools" / "ffmpeg*" / "bin"), str(vp.LOCALAPPDATA / "hermes" / "tools" / "ffmpeg*" / "bin")):
        for d in sorted(glob.glob(pat), reverse=True):
            f = Path(d) / f"{name}.exe"
            if f.exists():
                return str(f), False
    return None, False


def git_bash():
    for p in (os.environ.get("VP_BASH"), Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Git" / "bin" / "bash.exe",
              vp.DRIVE_ROOT / "Git" / "bin" / "bash.exe"):
        if p and Path(p).exists():
            return str(p)
    return None


def check_tools():
    g = "tools"
    nvm = Path(os.environ.get("NVM_SYMLINK") or "nvm-not-installed") / "node.exe"
    node = which("node") or (str(nvm) if nvm.exists() else None)
    rc, out = run([node, "-v"]) if node else (127, "not found")
    ok = rc == 0 and ver(out) >= (22, 19, 0)
    add(g, "Node.js >= 22.19", "pass" if ok else "fail", f"{out} ({node})" if node else "not found",
        "" if ok else "nvm install 22  then  nvm use 22  (nvm for Windows)")

    v = sys.version_info
    ok = v[:2] >= (3, 10)
    add(g, "Python 3.10+", "pass" if ok else "fail",
        f"{v.major}.{v.minor}.{v.micro} ({PYEXE}); runs the workflow's own scripts only, ML code runs in Docker",
        "" if ok else f"Install Python 3.12 on {DRIVE}")

    for name in ("ffmpeg", "ffprobe"):
        p, in_path = find_ffmpeg(name)
        if p and in_path:
            add(g, name, "pass", p)
        elif p:
            add(g, name, "warn", f"found at {p}, but its folder is not on PATH",
                f"Add {Path(p).parent} to your user PATH (Windows: Edit environment variables), then restart n8n")
        else:
            add(g, name, "fail", "not found", f"Download an FFmpeg build to {vp.DRIVE_ROOT / 'ffmpeg'} and add {vp.DRIVE_ROOT / 'ffmpeg' / 'bin'} to PATH")

    for name, fix in [("git", "Install Git for Windows"), ("curl", "curl.exe ships with Windows"),
                      ("docker", f"Install Docker Desktop on {DRIVE}"), ("npx", "comes with Node.js")]:
        p = which(name)
        add(g, name, "pass" if p else "fail", p or "not found", "" if p else fix)

    b = git_bash()
    add(g, "Git Bash (runs Install & start)", "pass" if b else "fail", b or "not found",
        "" if b else "Install Git for Windows")

    d = vp.docker_desktop_exe()
    add(g, "Docker Desktop", "pass" if d else "fail", str(d) if d else "not found",
        "" if d else f"Install Docker Desktop on {DRIVE}")

    chrome = vp.chrome_exe()
    add(g, "Google Chrome", "pass" if chrome else "fail", str(chrome) if chrome else "not found",
        "" if chrome else "Install Google Chrome + the Claude in Chrome extension")
    check_chrome_downloads(g)


def check_chrome_downloads(g):
    """Reads only the download folder and the 'ask where to save' switch of the last used Chrome profile."""
    root = vp.LOCALAPPDATA / "Google" / "Chrome" / "User Data"
    want = str(PROJECT / "downloads")
    fix = f"Chrome Settings > Downloads: location {want}, turn off 'Ask where to save each file'"
    try:
        state = json.loads((root / "Local State").read_text(encoding="utf-8"))
        profile = state.get("profile", {}).get("last_used") or "Default"
        d = json.loads((root / profile / "Preferences").read_text(encoding="utf-8")).get("download", {})
    except Exception as e:
        add(g, "Chrome download settings", "warn", f"could not read the Chrome profile: {type(e).__name__}", fix)
        return
    folder = d.get("default_directory")
    dirok = bool(folder) and os.path.normcase(os.path.normpath(folder)) == os.path.normcase(os.path.normpath(want))
    noask = d.get("prompt_for_download") is False
    add(g, "Chrome download settings", "pass" if dirok and noask else "warn",
        f"last used profile '{profile}': folder={folder or 'default'}, ask={d.get('prompt_for_download', 'default')}",
        "" if dirok and noask else fix + " (in the profile that has Claude in Chrome)")


# ── Local services ────────────────────────────────────────────────────────
def docker_start_fix():
    exe = vp.docker_desktop_exe()
    return f'Start Docker Desktop ("{exe}") and wait until it says "Engine running"' if exe else f"Install Docker Desktop on {DRIVE}"


def check_services():
    g = "services"
    up, info = vp.docker_up()
    add(g, "Docker daemon", "pass" if up else "fail", f"running (engine {info})" if up else info[:200],
        "" if up else docker_start_fix())

    searx = PROJECT / "searxng"
    settings_fix = f"Add json to search.formats in {searx}\\settings.yml, then: docker restart searxng"
    code, body = http("http://127.0.0.1:8080/search?q=test&format=json")
    if code == 200:
        try:
            n = len(json.loads(body).get("results", []))
            add(g, "SearXNG (JSON API)", "pass", f"{n} results for 'test'")
        except Exception:
            add(g, "SearXNG (JSON API)", "fail", "returned non-JSON (is something else on :8080?)", settings_fix)
    elif code == 403:
        add(g, "SearXNG (JSON API)", "fail", "403: JSON format disabled", settings_fix)
    else:
        add(g, "SearXNG (JSON API)", "fail", f"not reachable on :8080 {body[:80]}".strip(),
            f'docker run -d --name searxng --restart unless-stopped -p 127.0.0.1:8080:8080 -v "{searx}:/etc/searxng" '
            f"searxng/searxng   (then add 'json' to search.formats in {searx}\\settings.yml and: docker restart searxng)")

    code, _ = http("http://127.0.0.1:5678/healthz")
    add(g, "n8n", "pass" if code == 200 else "warn",
        "running on :5678" if code == 200 else "not running", "" if code == 200 else f"Run {vp.N8N_START}")

    text = vp.N8N_START.read_text(encoding="utf-8", errors="replace") if vp.N8N_START.exists() else ""
    enabled = re.search(r'^\s*set\s+"?NODES_EXCLUDE=\[\]', text, re.I | re.M)
    if os.environ.get("NODES_EXCLUDE") == "[]":
        add(g, "n8n Execute Command enabled", "pass", "NODES_EXCLUDE=[] in the process running this check")
    elif enabled:
        add(g, "n8n Execute Command enabled", "pass",
            f"NODES_EXCLUDE=[] set in {vp.N8N_START} (an n8n that was already running needs a restart)")
    else:
        add(g, "n8n Execute Command enabled", "fail", f"NODES_EXCLUDE=[] missing in {vp.N8N_START}",
            f"Add the line  set NODES_EXCLUDE=[]  to {vp.N8N_START} and restart n8n")

    rc, out = run(["netstat", "-ano", "-p", "tcp"])
    listen = [ln.split()[1] for ln in out.splitlines()
              if "LISTENING" in ln and len(ln.split()) > 1 and ln.split()[1].endswith(":5678")]
    if listen:
        local = all(a.startswith(("127.", "[::1]")) for a in listen)
        add(g, "n8n listens only on this PC", "pass" if local else "fail", "listening on " + ", ".join(listen),
            "" if local else f"Add  set N8N_LISTEN_ADDRESS=127.0.0.1  to {vp.N8N_START} and restart n8n")
    else:
        ok = re.search(r'^\s*set\s+"?N8N_LISTEN_ADDRESS=127\.0\.0\.1', text, re.I | re.M)
        add(g, "n8n listens only on this PC", "pass" if ok else "warn",
            "n8n not running; start-n8n.cmd " + ("binds 127.0.0.1" if ok else "does not set N8N_LISTEN_ADDRESS"),
            "" if ok else f"Add  set N8N_LISTEN_ADDRESS=127.0.0.1  to {vp.N8N_START}")


# ── Model runtimes + repo images (Docker) ─────────────────────────────────
INSTALL_FIX = "Nothing to do: the 'Install & start' step builds/creates this (after the disk space check)"


def image_exists(name):
    return run([vp.docker_exe() or "docker", "image", "inspect", name], timeout=20)[0] == 0


def check_runtimes():
    g = "runtimes"
    up, _ = vp.docker_up()
    names = [(n, label) for n, _, _, label in vp.IMAGES]
    if not up:
        why = "cannot be checked while Docker Desktop is not running"
        for label in ["Docker can use the NVIDIA GPU"] + [lb for _, lb in names] + ["Ollama container (vp-ollama, :11435)"]:
            add(g, label, "warn", why, docker_start_fix())
        return
    docker = vp.docker_exe()
    _, out = run([docker, "info", "--format", "{{json .Runtimes}}"], timeout=20)
    if "nvidia" in out:
        add(g, "Docker can use the NVIDIA GPU", "pass", "nvidia runtime registered in Docker")
    elif image_exists("ollama/ollama:latest"):
        rc, out = run([docker, "run", "--rm", "--gpus", "all", "--entrypoint", "nvidia-smi",
                       "ollama/ollama:latest", "-L"], timeout=90)
        add(g, "Docker can use the NVIDIA GPU", "pass" if rc == 0 else "fail",
            out.splitlines()[0][:160] if out else f"exit {rc}",
            "" if rc == 0 else "Update the NVIDIA driver and Docker Desktop (WSL 2 engine)")
    else:
        add(g, "Docker can use the NVIDIA GPU", "manual",
            "no nvidia runtime listed; proven once the Ollama image is on this PC (re-run the checks then)")
    for name, label in names:
        ok = image_exists(name)
        add(g, label, "pass" if ok else "install", f"{name} · {'present, reused' if ok else 'not on this PC yet'}",
            "" if ok else INSTALL_FIX, download=not ok)
    rc, st = run([docker, "inspect", "-f", "{{.State.Status}}", "vp-ollama"], timeout=20)
    st = st.strip() if rc == 0 else ""
    add(g, "Ollama container (vp-ollama, :11435)", "pass" if st == "running" else "install",
        st if st else "not created yet", "" if st == "running" else "Nothing to do: 'Install & start' starts it")


# ── Models (read from the Hugging Face cache, HF_HOME) ───────────────────────
COMFY = Path(os.environ.get("COMFYUI_DIR") or vp.DRIVE_ROOT / "ComfyUI")
OPTIONAL_MODELS = [  # not downloaded automatically
    ("FLUX.2 klein 4B or Z-Image-Turbo", ["*[Ff][Ll][Uu][Xx]*2*[Kk]lein*", "*[Kk]lein*4[Bb]*", "*[Zz]*[Ii]mage*[Tt]urbo*"],
     "2–8 GB", "Detailed backgrounds (optional)",
     f"Download a GGUF from huggingface.co/unsloth/FLUX.2-klein-4B-GGUF into {COMFY / 'models' / 'diffusion_models'}"),
    ("ACE-Step 1.5", ["models--ACE-*"], "several GB", "Background music (optional)",
     "Ask Claude to add ACE-Music/Ace-Step1.5 to the model list"),
    ("Stable Audio Open Small", ["models--stabilityai--stable-audio-open-small"], "~1–2 GB",
     "Sound effects (optional; licence + Hugging Face login needed)",
     "Accept the licence on huggingface.co/stabilityai/stable-audio-open-small and log in BEFORE adding it"),
]


def check_models():
    g = "models"
    for m in vp.MODELS:
        st, where = vp.hf_state(m)
        meta = dict(kind="model", required=True, purpose=m["purpose"], expected=m["size"],
                    where=str(vp.HF_HUB), model_id=m["repo"])
        if st != "present":
            add(g, m["label"], "install",
                f"{m['repo']} · {'half-downloaded: will resume' if st == 'partial' else 'not downloaded yet'}",
                INSTALL_FIX, download=True, **meta)
            continue
        size = human(vp.weight_bytes(m))
        if m["kind"] != "gguf":
            add(g, m["label"], "pass", f"{m['repo']} · weights {size} on disk", **meta)
        elif vp.ollama_manifest(m["ollama"]):
            add(g, m["label"], "pass", f"GGUF {size} on disk · Ollama model {m['ollama']} created", **meta)
        else:
            add(g, m["label"], "install",
                f"GGUF {size} on disk · Ollama model {m['ollama']} not created yet (nothing to download)",
                "Nothing to do: 'Install & start' creates it from the GGUF", download=False, **meta)
    for name, patterns, size, purpose, fix in OPTIONAL_MODELS:
        hit = None
        for root in (PROJECT / "models", vp.HF_HUB, COMFY / "models"):
            for pat in patterns:
                found = glob.glob(str(root / "**" / pat), recursive=True) if root.exists() else []
                if found:
                    hit = found[0]
                    break
            if hit:
                break
        meta = dict(kind="model", required=False, purpose=purpose, expected=size, where=f"{vp.HF_HUB} or {COMFY}")
        if hit:
            add(g, name, "pass", f"{hit} · {human(dir_size(hit))}", **meta)
        else:
            add(g, name, "optional", "not installed (optional, not downloaded automatically)", fix, **meta)
    comfy_ok = (COMFY / "main.py").exists()
    add(g, "ComfyUI (for image models)", "pass" if comfy_ok else "optional",
        str(COMFY) if comfy_ok else "not installed (optional)",
        "" if comfy_ok else f"Only needed for FLUX.2 klein / Z-Image: git clone https://github.com/comfyanonymous/ComfyUI {COMFY}",
        kind="tool", required=False)


# ── Access & logins: everything the install will download must work WITHOUT a login prompt ──
def check_access():
    """Runs before the install. Anything that would stop at a login/OAuth/licence prompt fails HERE,
    so the unattended Install & start step is never interrupted."""
    g = "access"
    todo = [c for c in checks if c["status"] == "install" and c.get("download")]
    if not todo:
        add(g, "Downloads needed", "pass", "nothing to download, no logins needed")
        return
    if any(c["group"] == "runtimes" for c in todo):
        code, _ = http("https://hub.docker.com/v2/repositories/ollama/ollama/", timeout=10)
        add(g, "Docker Hub: base images (anonymous)", "pass" if code == 200 else "fail",
            "reachable without login" if code == 200 else f"HTTP {code or 'no connection'}",
            "" if code == 200 else "Check internet access to hub.docker.com (no Docker login is used)")
        code, _ = http("https://pypi.org/simple/whisperx/", timeout=10)
        add(g, "PyPI: Python packages for the ML image", "pass" if code == 200 else "fail",
            "reachable without login" if code == 200 else f"HTTP {code or 'no connection'}",
            "" if code == 200 else "Check internet access to pypi.org")
    for c in todo:
        if c["group"] != "models":
            continue
        repo = c["model_id"]
        code, body = http(f"https://huggingface.co/api/models/{repo}", timeout=10)
        try:
            gated = json.loads(body).get("gated", False) if code == 200 else None
        except Exception:
            gated = None
        if code == 200 and not gated:
            add(g, f"Hugging Face: {repo}", "pass", "public: downloads without login")
        elif code == 200:
            add(g, f"Hugging Face: {repo}", "fail", f"gated ({gated}): needs licence acceptance + login",
                f"Before installing: accept the licence at https://huggingface.co/{repo}, or pick a public model")
        else:
            add(g, f"Hugging Face: {repo}", "fail", f"HTTP {code or 'no connection'}: not downloadable without login",
                "Check internet access to huggingface.co and the model name")
    if not any(c["status"] == "fail" for c in checks if c["group"] == g):
        add(g, "Logins needed during install", "pass", "none: every source above is public; prompts are disabled")


# ── Claude Code ───────────────────────────────────────────────────────────
def check_claude():
    g = "claude"
    local = HOME / ".local" / "bin" / "claude.exe"
    exe = which("claude") or (str(local) if local.exists() else None)
    if not exe:
        add(g, "Claude Code CLI", "fail", "not found", "Install Claude Code and log in")
        return
    rc, out = run([exe, "--version"])
    add(g, "Claude Code CLI", "pass" if rc == 0 else "fail", out.splitlines()[0] if out else exe)
    creds = HOME / ".claude" / ".credentials.json"
    add(g, "Claude login", "pass" if creds.exists() else "fail",
        "credentials file present" if creds.exists() else "no credentials file found",
        "" if creds.exists() else "Run `claude` once in a terminal and log in")
    if DEEP:
        rc, out = run([exe, "-p", "Reply with exactly: OK", "--output-format", "json"], timeout=180)
        good = rc == 0 and '"OK' in out.replace(" ", "")
        add(g, "Claude -p round trip", "pass" if good else "fail", out[:200],
            "" if good else "Run `claude` in a terminal to check login / usage limits")
    add(g, "Claude in Chrome: one browser connected", "manual", "Cannot be checked from a script",
        "Remove the extension from every browser except the pipeline PC's Chrome")


# ── Project files ─────────────────────────────────────────────────────────
def check_project():
    g = "project"
    add(g, "Project folder", "pass" if PROJECT.exists() else "fail", str(PROJECT),
        "" if PROJECT.exists() else f'mkdir "{PROJECT}"')
    scripts = ["check_prereqs.py", "space_check.py", "progress_page.py", "install_and_start.sh", "vp_common.py"]
    gone = [s for s in scripts if not (PROJECT / "scripts" / s).exists()]
    add(g, "Workflow scripts", "pass" if not gone else "fail",
        "all present in scripts\\" if not gone else "missing: " + ", ".join(gone),
        "" if not gone else "Restore the pipeline\\scripts folder")
    items = [("PIPELINE.md", PIPE / "PIPELINE.md", f"Copy PIPELINE.md into {PIPE}"),
             ("downloads\\ folder", PROJECT / "downloads", f'mkdir "{PROJECT / "downloads"}"'),
             ("style\\frame.md (Phase 1)", PIPE / "style" / "frame.md", "Created in Phase 1"),
             ("library\\ (Phase 1)", PIPE / "library", "Created in Phase 1")]
    for label, path, fix in items:
        add(g, label, "pass" if path.exists() else "warn", "found" if path.exists() else "missing",
            "" if path.exists() else fix)


def check_manual():
    g = "manual"
    add(g, "ElevenLabs logged in, Hindi voice set as default", "manual", "Open elevenlabs.io in the pipeline Chrome")
    add(g, "ElevenLabs credits left this month", "manual", "Check your ElevenLabs subscription page")


# ── HTML dashboard (rendered in Python; JS only adds filters/search/copy) ──
CSS = r"""
.pr{--bg:#f6f7f9;--card:#fff;--ink:#16181d;--muted:#5d6470;--line:#e3e6eb;--chip:#eef0f3;
--pass:#1f8a4c;--pass-bg:#e6f4ec;--fail:#c4322b;--fail-bg:#fbe9e8;--warn:#a86400;--warn-bg:#fdf1dc;
--opt:#5b5fc7;--opt-bg:#ecedfb;--man:#4d5866;--man-bg:#eceff2;--inst:#0b7285;--inst-bg:#e3f6f8;
background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,"Segoe UI",Roboto,sans-serif;
padding:24px 16px 48px;min-height:100vh;box-sizing:border-box}
@media (prefers-color-scheme:dark){.pr{--bg:#0f1115;--card:#171a20;--ink:#e8eaee;--muted:#9aa3af;--line:#262a32;
--chip:#20242c;--pass:#4cc282;--pass-bg:#12291d;--fail:#ff6b63;--fail-bg:#311614;--warn:#f0b24a;--warn-bg:#2f2410;
--opt:#9a9dff;--opt-bg:#1d1e3a;--man:#aab4c0;--man-bg:#1f242b;--inst:#5fd0e0;--inst-bg:#10282c}}
.pr *{box-sizing:border-box}.pr .wrap{max-width:1100px;margin:0 auto}
.pr header{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;margin-bottom:20px}
.pr h1{font-size:20px;margin:0}.pr .sub{color:var(--muted);font-size:12.5px}
.pr .verdict{font-weight:700;font-size:15px;padding:8px 14px;border-radius:999px}
.pr .verdict.ok{background:var(--pass-bg);color:var(--pass)}.pr .verdict.no{background:var(--fail-bg);color:var(--fail)}
.pr .summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:18px}
.pr .stat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.pr .stat b{display:block;font-size:22px}.pr .stat span{color:var(--muted);font-size:12.5px}
.pr .bar{height:8px;background:var(--chip);border-radius:99px;overflow:hidden;margin-top:8px}
.pr .bar i{display:block;height:100%;background:var(--pass)}
.pr .controls{display:none;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 18px}
.pr.js .controls{display:flex}
.pr .tab{border:1px solid var(--line);background:var(--card);color:var(--ink);padding:6px 12px;border-radius:999px;cursor:pointer;font:inherit}
.pr .tab.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.pr input[type=search]{flex:1;min-width:180px;border:1px solid var(--line);background:var(--card);color:var(--ink);
padding:7px 12px;border-radius:999px;font:inherit}
.pr section{margin-bottom:22px}.pr h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);
margin:0 0 8px;display:flex;gap:10px;align-items:center}.pr h2 small{font-weight:500;text-transform:none;letter-spacing:0}
.pr .list{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.pr .row{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;padding:10px 14px;border-top:1px solid var(--line);align-items:start}
.pr .row:first-child{border-top:0}
.pr .ic{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700}
.pr .name{font-weight:600;overflow-wrap:anywhere}.pr .detail{color:var(--muted);font-size:12.5px;overflow-wrap:anywhere}
.pr .pill{font-size:11.5px;font-weight:600;padding:3px 9px;border-radius:999px;white-space:nowrap}
.pr .pass .ic,.pr .pill.pass{background:var(--pass-bg);color:var(--pass)}
.pr .fail .ic,.pr .pill.fail{background:var(--fail-bg);color:var(--fail)}
.pr .warn .ic,.pr .pill.warn{background:var(--warn-bg);color:var(--warn)}
.pr .optional .ic,.pr .pill.optional{background:var(--opt-bg);color:var(--opt)}
.pr .install .ic,.pr .pill.install{background:var(--inst-bg);color:var(--inst)}
.pr .manual .ic,.pr .pill.manual{background:var(--man-bg);color:var(--man)}
.pr .fix{margin-top:6px;display:flex;flex-direction:column;gap:6px}
.pr .actions{display:flex;gap:6px;flex-wrap:wrap}
.pr .copy.llm{border-color:var(--opt);color:var(--opt)}
.pr .llm-all{font-size:13px;padding:7px 12px}
.pr .fix code{background:var(--chip);padding:6px 8px;border-radius:8px;font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;
overflow-wrap:anywhere;white-space:pre-wrap;user-select:all}
.pr .copy{display:none;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:5px 9px;cursor:pointer;font:12px system-ui}
.pr.js .copy{display:inline-block}
.pr .models{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.pr .mcard{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.pr .mcard.fail{border-color:var(--fail)}.pr .mtop{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.pr .tag{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:1px 6px;margin-right:4px}
.pr .hide{display:none!important}.pr footer{color:var(--muted);font-size:12px;margin-top:28px}
"""

JS = r"""
(()=>{const root=document.querySelector('.pr');if(!root)return;root.classList.add('js');
let filt='all';const match=s=>filt==='all'||(filt==='have'&&s==='pass')||(filt==='manual'&&s==='manual')||
(filt==='missing'&&['fail','warn','install','optional'].includes(s));
function apply(){const q=root.querySelector('input[type=search]').value.toLowerCase();
root.querySelectorAll('[data-status]').forEach(n=>n.classList.toggle('hide',!(match(n.dataset.status)&&n.textContent.toLowerCase().includes(q))));
root.querySelectorAll('section').forEach(s=>s.classList.toggle('hide',!s.querySelector('[data-status]:not(.hide)')))}
root.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{root.querySelectorAll('.tab').forEach(x=>x.classList.remove('on'));
t.classList.add('on');filt=t.dataset.f;apply()});root.querySelector('input[type=search]').oninput=apply;
root.querySelectorAll('.copy').forEach(b=>{const orig=b.textContent;b.onclick=async()=>{const text=b.dataset.copy;
try{await navigator.clipboard.writeText(text)}catch(e){const t=document.createElement('textarea');t.value=text;
document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}
b.textContent='Copied ✓';setTimeout(()=>b.textContent=orig,1400)}});})();
"""

LABEL = {"pass": "Have", "fail": "Failing", "warn": "Needs attention", "install": "Will be installed",
         "optional": "Optional · not installed", "manual": "Check by hand"}
ICON = {"pass": "✓", "fail": "✕", "warn": "!", "install": "↓", "optional": "○", "manual": "?"}
GROUPS = {"system": "System", "tools": "Tools", "services": "Services", "runtimes": "Model runtimes & repo images (Docker)",
          "access": "Access & logins (checked before anything downloads)",
          "claude": "Claude", "project": "Project files", "manual": "Check by hand"}


def esc(s):
    return html.escape(str(s if s is not None else ""))


LLM_CONTEXT = ("I'm setting up a local video-making pipeline on {os} (Claude Code + n8n + Docker Desktop + "
               "Ollama + Python + HyperFrames; design in PIPELINE.md). "
               "GPU: {gpu}. Rule: everything is installed on {drive}, nothing new on {system_drive}. "
               "Machine: {host}. Project folder: {project}. Checker script: {script}")


def llm_context(report):
    f = report.get("facts", {})
    return LLM_CONTEXT.format(os=f.get("os", "Windows"), gpu=f.get("gpu", "unknown"), drive=f.get("drive", DRIVE),
                              system_drive=f.get("system_drive", SYS), host=report["host"],
                              project=report["project"], script=SCRIPT)


LLM_ASK_ONE = ("Give me the exact Windows commands or clicks to fix this, a one-line explanation of each, and how to "
               "verify it (re-run the checker script with Python).")
LLM_GUIDE = """How I want you to help — act as my step-by-step setup guide and keep a checklist:

1. First, show me the full checklist as Markdown checkboxes ("- [ ]"), using the sections below
   (Required, Recommended, Optional, By hand). Inside each section, order the items so that
   dependencies come first (e.g. Docker Desktop before services that run in Docker, the Ollama
   container before its model). Put a one-line reason next to any item you moved.
2. Then guide me through ONE item at a time:
   - one line on what it is and why the pipeline needs it,
   - the exact commands for my machine (use my real paths above, no placeholders),
   - warn me first if it needs administrator rights, a reboot, or a big download (give the size),
   - what success looks like and one command to verify it.
   Then STOP and wait for me to run it and paste the output.
3. When I paste the output: if it worked, reprint the checklist with that item ticked ("- [x]") and
   move to the next one. If it failed, troubleshoot that item before moving on.
4. For Optional items, ask me whether I want each one; mark skipped ones "- [~] skipped".
5. For By-hand items, walk me through the clicks in the app or website.
6. At the end, have me re-run the checker script named above with Python
   and paste the summary line; tick anything that now passes and continue with whatever is left.

Start now with step 1 (the checklist only), then begin with the first item."""

CHECKLIST_SECTIONS = [("fail", "Required (blocks the pipeline)"), ("warn", "Recommended (works, but fix soon)"),
                      ("install", "Installed automatically by the workflow (no action, just confirm there is enough disk space)"),
                      ("optional", "Optional (only if I want the feature)"), ("manual", "By hand (cannot be checked by a script)")]


def llm_facts(c):
    lines = [f"Check: {c['name']} (group: {c['group']})", f"Status: {LABEL[c['status']]}",
             f"What the checker found: {c['detail']}"]
    if c.get("kind") == "model":
        lines += [f"Model purpose: {c.get('purpose')}",
                  f"Required: {'yes' if c.get('required') else 'no (optional)'}",
                  f"Expected size: {c.get('expected')}", f"Where the checker looks: {c.get('where')}"]
    if c.get("fix"):
        lines.append(f"Suggested fix from the checker: {c['fix']}")
    return "\n".join(lines)


def llm_one(c, report):
    ctx = llm_context(report)
    return f"{ctx}\n\nThis prerequisite check needs fixing:\n\n{llm_facts(c)}\n\n{LLM_ASK_ONE}"


def llm_all(report):
    """One prompt that turns the LLM into a checklist-driven setup guide for every unfinished item."""
    cs = report["checks"]
    todo = [c for c in cs if c["status"] != "pass"]
    if not todo:
        return ""
    ctx = llm_context(report)
    done = [c["name"] for c in cs if c["status"] == "pass"]
    parts = [ctx, "",
             f"My prerequisite check ({report['generated']}) found {len(todo)} item(s) still to do. "
             f"Already done ({len(done)}), don't touch these: {', '.join(done) or 'none'}.", ""]
    n = 0
    for status, title in CHECKLIST_SECTIONS:
        items = [c for c in todo if c["status"] == status]
        if not items:
            continue
        parts.append(f"## {title}")
        for c in items:
            n += 1
            parts.append(f"- [ ] {n}. {c['name']}\n      " + llm_facts(c).replace("\n", "\n      "))
        parts.append("")
    parts.append(LLM_GUIDE)
    return "\n".join(parts)


def fix_html(c, report):
    if c["status"] == "pass":
        return ""
    code = f'<code>{esc(c["fix"])}</code>' if c.get("fix") else ""
    btns = (f'<button class="copy" data-copy="{esc(c["fix"])}">Copy fix</button>' if c.get("fix") else "") + \
           f'<button class="copy llm" data-copy="{esc(llm_one(c, report))}">Copy for LLM</button>'
    return f'<div class="fix">{code}<div class="actions">{btns}</div></div>'


def render_html(report, fragment=False):
    cs, counts = report["checks"], report["counts"]
    req = [c for c in cs if c["status"] not in ("manual", "optional")]  # "install" counts as not-yet-have
    have = sum(c["status"] == "pass" for c in req)
    pct = int(100 * have / len(req)) if req else 0
    verdict = ('<div class="verdict ok">✓ Ready to run</div>' if report["ok"]
               else f'<div class="verdict no">✕ Not ready · {counts["fail"]} failing</div>')
    all_text = llm_all(report)
    if all_text:
        verdict = (f'<div class="actions"><button class="copy llm llm-all" data-copy="{esc(all_text)}">'
                   f'Copy setup checklist for LLM</button>{verdict}</div>')

    stats = [(f"{have}/{len(req)}", "required items you have", pct), (counts["fail"], "failing (blocks the pipeline)", None),
             (counts["warn"], "need attention", None), (counts.get("install", 0), "will be installed automatically", None),
             (counts.get("optional", 0), "optional, not installed", None),
             (counts["manual"], "check by hand", None)]
    summary = "".join(
        f'<div class="stat"><b>{esc(n)}</b><span>{esc(l)}</span>'
        + (f'<div class="bar"><i style="width:{p}%"></i></div>' if p is not None else "") + "</div>"
        for n, l, p in stats)

    models = [c for c in cs if c["group"] == "models"]
    mcards = []
    for m in models:
        label = "Missing" if m["status"] == "fail" else LABEL[m["status"]]
        tags = "".join(f'<span class="tag">{esc(t)}</span>' for t in
                       [("required" if m.get("required") else "optional") if "required" in m else None,
                        m.get("expected"), m.get("where")] if t)
        mcards.append(
            f'<div class="mcard {m["status"]}" data-status="{m["status"]}">'
            f'<div class="mtop"><div class="name">{esc(m["name"])}</div><span class="pill {m["status"]}">{label}</span></div>'
            + (f'<div class="detail">{esc(m.get("purpose"))}</div>' if m.get("purpose") else "")
            + f'<div>{tags}</div><div class="detail">{esc(m["detail"])}</div>{fix_html(m, report)}</div>')
    m_ok = sum(m["status"] == "pass" for m in models)

    sections = []
    for g, title in GROUPS.items():
        items = [c for c in cs if c["group"] == g]
        if not items:
            continue
        ok = sum(c["status"] == "pass" for c in items)
        rows = "".join(
            f'<div class="row {c["status"]}" data-status="{c["status"]}"><div class="ic">{ICON[c["status"]]}</div>'
            f'<div><div class="name">{esc(c["name"])}</div><div class="detail">{esc(c["detail"])}</div>{fix_html(c, report)}</div>'
            f'<span class="pill {c["status"]}">{LABEL[c["status"]]}</span></div>' for c in items)
        sections.append(f'<section><h2>{esc(title)} <small>{ok}/{len(items)} have</small></h2>'
                        f'<div class="list">{rows}</div></section>')

    body = (f'<div class="pr"><div class="wrap">'
            f'<header><div><h1>Video pipeline readiness</h1><div class="sub">{esc(report["host"])} · '
            f'{esc(report["generated"])} · project {esc(report["project"])}</div></div>{verdict}</header>'
            f'<div class="summary">{summary}</div>'
            f'<div class="controls"><button class="tab on" data-f="all">All</button>'
            f'<button class="tab" data-f="missing">Missing / needs fixing</button>'
            f'<button class="tab" data-f="have">Have</button><button class="tab" data-f="manual">Check by hand</button>'
            f'<input type="search" placeholder="Search checks…"></div>'
            f'<section><h2>Models <small>{m_ok} of {len(models)} installed</small></h2>'
            f'<div class="models">{"".join(mcards)}</div></section>'
            f'{"".join(sections)}<footer>Re-run the workflow (or refresh the dashboard URL) to check again.</footer>'
            f'</div></div>')
    if fragment:
        return f"<style>{CSS}</style>{body}<script>{JS}</script>"
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Pipeline Readiness</title>'
            f'<style>body{{margin:0}}{CSS}</style></head><body>{body}<script>{JS}</script></body></html>')


def write_html(report):
    vp.LOGS.mkdir(parents=True, exist_ok=True)
    out = vp.LOGS / "prereq-report.html"
    out.write_text(render_html(report), encoding="utf-8")
    return out


def main():
    for fn in (check_system, check_tools, check_services, check_runtimes, check_models,
               check_claude, check_project, check_access, check_manual):
        try:
            fn()
        except Exception as e:
            add(fn.__name__.replace("check_", ""), "checker error", "warn", f"{type(e).__name__}: {e}"[:200])

    counts = {s: sum(c["status"] == s for c in checks) for s in ("pass", "warn", "fail", "install", "optional", "manual")}
    report = {"ok": counts["fail"] == 0, "counts": counts, "project": str(PROJECT),
              "host": socket.gethostname(),
              "facts": {**FACTS, "drive": DRIVE, "system_drive": SYS},
              "generated": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), "checks": checks}

    if "--html-stdout" in sys.argv:   # n8n webhook: print the dashboard page itself
        print(render_html(report))
        return
    if "--embed-html" in sys.argv:    # n8n HTML node: put the dashboard inside the JSON as "page"
        report["page"] = render_html(report, fragment=True)

    open_on_fail = "--open-on-fail" in sys.argv and not report["ok"]
    if WANT_HTML or open_on_fail:
        path = write_html(report)
        report["html"] = str(path)
        if OPEN_HTML or open_on_fail:   # open in Chrome (the system default for .html may be another app)
            vp.open_in_chrome(path)

    if AS_JSON:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return
    icon = {"pass": "✅", "warn": "⚠️ ", "fail": "❌", "optional": "○ ", "manual": "👤"}
    group = None
    for c in checks:
        if c["group"] != group:
            group = c["group"]; print(f"\n── {group.upper()} ──")
        print(f"{icon[c['status']]} {c['name']}: {c['detail']}")
        if c["fix"] and c["status"] != "pass":
            print(f"     fix: {c['fix']}")
    print(f"\n{'READY' if report['ok'] else 'NOT READY'}  —  {counts['pass']} pass, {counts['warn']} warn, "
          f"{counts['fail']} fail, {counts['optional']} optional missing, {counts['manual']} manual")
    if WANT_HTML:
        print(f"Dashboard: {report['html']}")


if __name__ == "__main__":
    main()

