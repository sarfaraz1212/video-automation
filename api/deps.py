"""Are Docker (SearXNG search) and Ollama (installed on Windows) running? A run does not start or resume without them."""
from __future__ import annotations

import os
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_BIN = str(Path(__file__).resolve().parents[2] / "Docker/DockerDesktop/resources/bin/docker.exe")  # beside the project, when not on PATH


def docker_check(timeout: float = 6.0) -> dict:
    exe = os.environ.get("DOCKER_BIN") or shutil.which("docker") or DEFAULT_BIN
    out = {"connected": False, "detail": "", "containers": [], "checked_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    try:
        done = subprocess.run([exe, "ps", "--format", "{{.Names}}"], capture_output=True, text=True, timeout=timeout, stdin=subprocess.DEVNULL)
    except (OSError, subprocess.TimeoutExpired) as e:
        out["detail"] = f"Docker did not answer ({type(e).__name__})"
        return out
    if done.returncode != 0:
        out["detail"] = "Docker Desktop is not running"
        return out
    out.update(connected=True, containers=done.stdout.split(), detail="Docker is running")
    return out


def missing() -> str | None:
    """Words saying what is not running, or None when the pipeline can start."""
    import models  # here, not at the top: models is only needed for this check

    if not docker_check()["connected"]:
        return "Docker Desktop is not running. Start it, wait until it says Engine running, then try again."
    ollama = models.check()["ollama"]
    if not ollama["connected"]:
        return f"Ollama is not answering at {ollama['url']}: start the Ollama app, then try again."
    return None
