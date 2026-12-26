"""Edits of a rendered film: the panel sends a note and captured frames, edit_agent.py (scripts/) changes the scenes and renders a new draft.

Each edit is a folder, pipeline/runs/<run>/video/edits/<id>/ (request.json, status.json, frame-<n>.jpg|png): see tasks/edit-flow/PLAN.md.
"""
from __future__ import annotations

import base64
import binascii
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

from fastapi import HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

import bridge
from store import get_run

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))   # the way bridge.py's pipeline reaches the scripts
import edit_agent  # noqa: E402
import envcfg  # noqa: E402

MAX_IMAGE = 3 * 1024 * 1024
IMAGE = re.compile(r"data:image/(?:jpeg|png);base64,(.+)", re.S)
MAGIC = ((b"\xff\xd8\xff", "jpg"), (b"\x89PNG\r\n\x1a\n", "png"))
ACTIVE = ("queued", "running")
STALE = 2 * 3600   # longer than one scene session (claude_cli timeout 3600 s) or one render; the agent rewrites status.json at every step


class RefIn(BaseModel):
    n: int = Field(ge=1)
    t: float = Field(ge=0)
    image: str
    note: str = Field(default="", max_length=1000)   # this frame's own instruction; the edit's text stays the note for the whole edit


class EditIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    render: str | None = Field(default=None, max_length=300)
    refs: list[RefIn] = Field(default_factory=list)   # any number of frames (user, 2026-12-16)


def film_dir(run_id: str) -> Path:
    """The run's video folder; 404 when the run has no built project, and for any id that points outside the runs folder."""
    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id / "video").resolve()
    if folder.parents[1] != runs or not (folder / "project" / "timing.json").is_file():
        raise HTTPException(status_code=404, detail="this video has no film to edit yet")
    return folder


def _json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _write(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def _status(folder: Path) -> dict:
    """The edit's status. One that has said nothing for STALE seconds was killed (a reboot, a hard kill): it is shown failed, so it no longer blocks new edits."""
    status = _json(folder / "status.json") or {"status": "queued"}
    try:
        quiet = time.time() - (folder / "status.json").stat().st_mtime
    except OSError:
        quiet = 0
    if status["status"] in ACTIVE and quiet > STALE:
        status = {**status, "status": "failed", "message": "the edit stopped without finishing (no word from it for 2 hours)"}
    return status


def decode_image(image: str) -> tuple[bytes, str]:
    """(bytes, extension) of a data: URL holding a real JPEG or PNG of at most 3 MB; 422 for anything else."""
    m = IMAGE.fullmatch(image)
    try:
        raw = base64.b64decode(m.group(1), validate=True) if m else b""
    except (binascii.Error, ValueError):
        raw = b""
    ext = next((e for magic, e in MAGIC if raw.startswith(magic)), None)
    if not ext:
        raise HTTPException(status_code=422, detail="a captured frame is not a JPEG or PNG image")
    if len(raw) > MAX_IMAGE:
        raise HTTPException(status_code=422, detail="a captured frame is over 3 MB")
    return raw, ext


def launch(video: Path, edit_id: str) -> None:
    """Starts the edit agent detached from the API, so a restart of the API does not stop it."""
    # CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW: a hidden console its children (claude, node, ffmpeg) share; DETACHED_PROCESS would give each child a window of its own
    flags = 0x00000200 | 0x08000000 if os.name == "nt" else 0
    # a Book or Space project has a timeline.json of its own: it is edited by its own agent, never by the one with the Sikh prompts
    agent = [str(ROOT / "scripts" / "edit_agent.py")]
    if (video / "project" / "timeline.json").is_file():
        agent = ["-m", "space.edit_agent" if _json(video / "project" / "timeline.json").get("workspace") == "space" else "book.edit_agent"]
    with (video / "edits" / edit_id / "edit.log").open("ab") as log:
        subprocess.Popen([envcfg.load()["python"], "-X", "utf8", "-B", *agent, str(video), edit_id],
                         cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, creationflags=flags)


def _view(run_id: str, folder: Path) -> dict:
    """One edit as the panel shows it: the request and the status (`render` is the new film, `watched` the one the user was watching), URLs for the frames and the render, no image bytes."""
    base = f"/api/videos/{quote(run_id)}"
    request, status = _json(folder / "request.json"), _status(folder)
    refs = [{**r, "url": f"{base}/edits/{folder.name}/frames/{quote(r['image'])}"} for r in request.get("refs", [])]
    render = status.get("render")
    return {**request, **status, "id": folder.name, "watched": request.get("render"), "refs": refs, "render_url": f"{base}/renders/{quote(render)}" if render else None}


def _free(db, run_id: str) -> tuple[Path, list[Path]]:
    """(video folder, edit folders) of a video an edit may start on now; 404 or 409 otherwise."""
    run = get_run(db, run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    if run.get("workspace") == "satisfying":      # its page changes the words, colours and length; no edit agent knows these films
        raise HTTPException(status_code=409, detail="Change this video on its own page.")
    video = film_dir(run_id)
    if run["status"] == "running":
        raise HTTPException(status_code=409, detail="This video's pipeline is running. Edit it when it has finished.")
    edits = video / "edits"
    folders = sorted(p for p in edits.glob("*") if re.fullmatch(r"\d{3}", p.name)) if edits.is_dir() else []
    if any(_status(p)["status"] in ACTIVE for p in folders):
        raise HTTPException(status_code=409, detail="Another edit of this video is queued or running.")
    return video, folders


def create(db, run_id: str, body: EditIn) -> dict:
    video, folders = _free(db, run_id)
    edits = video / "edits"
    if len({r.n for r in body.refs}) != len(body.refs):
        raise HTTPException(status_code=422, detail="two captured frames have the same number")
    images = [decode_image(r.image) for r in body.refs]
    waiting = next((p for p in folders if _status(p)["status"] == "waiting"), None)
    if waiting:   # an edit waits for the user's take: the new note joins it, so one render carries every change (user, 2026-12-24)
        return _join(run_id, video, waiting, body, images)
    edit_id = f"{int(folders[-1].name) + 1:03d}" if folders else "001"
    folder = edits / edit_id
    folder.mkdir(parents=True)
    refs = []
    for r, (raw, ext) in zip(body.refs, images):
        scene, scene_t, shot = edit_agent.locate(video, r.t)
        (folder / f"frame-{r.n}.{ext}").write_bytes(raw)
        refs.append({"n": r.n, "t": r.t, "scene": scene, "scene_t": scene_t, "shot": shot, "image": f"frame-{r.n}.{ext}", **({"note": r.note.strip()} if r.note.strip() else {})})
    _write(folder / "request.json", {"id": edit_id, "text": body.text, "created": datetime.now().isoformat(timespec="seconds"), "render": body.render, "refs": refs})
    _write(folder / "status.json", {"status": "queued", "step": "queued", "message": "", "scenes": [], "render": None, "started": None, "finished": None})
    try:
        launch(video, edit_id)
    except Exception as e:  # noqa: BLE001
        _write(folder / "status.json", {**_status(folder), "status": "failed", "message": f"the edit agent did not start: {e}"})
    return _view(run_id, folder)


def _join(run_id: str, video: Path, folder: Path, body: EditIn, images: list) -> dict:
    """Adds a note and its frames to the waiting edit: frames numbered after its own ([1] in the note follows), then it plans again."""
    request = _json(folder / "request.json")
    shift = max((r["n"] for r in request.get("refs", [])), default=0)
    numbers = {r.n for r in body.refs}
    text = re.sub(r"\[(\d+)\]", lambda m: f"[{int(m.group(1)) + shift}]" if int(m.group(1)) in numbers else m.group(0), body.text)
    for r, (raw, ext) in zip(body.refs, images):
        scene, scene_t, shot = edit_agent.locate(video, r.t)
        n = r.n + shift
        (folder / f"frame-{n}.{ext}").write_bytes(raw)
        request.setdefault("refs", []).append({"n": n, "t": r.t, "scene": scene, "scene_t": scene_t, "shot": shot, "image": f"frame-{n}.{ext}",
                                               **({"note": r.note.strip()} if r.note.strip() else {})})
    request["text"] = f"{request['text']}\n\nAlso: {text}"
    _write(folder / "request.json", request)
    (folder / "words-plan.json").unlink(missing_ok=True)   # edit_agent reuses its word plan after a take: plan again with the whole note
    return _requeue(run_id, video, folder)


def listing(run_id: str) -> dict:
    video = film_dir(run_id)
    renders = sorted((p for p in (video / "renders").glob("*.mp4") if not p.stem.endswith("-thumb-upload")), key=lambda p: p.stat().st_mtime, reverse=True) if (video / "renders").is_dir() else []
    folders = sorted((p for p in (video / "edits").glob("*") if re.fullmatch(r"\d{3}", p.name)), reverse=True) if (video / "edits").is_dir() else []
    return {"renders": [{"name": p.name, "url": f"/api/videos/{quote(run_id)}/renders/{quote(p.name)}", "size": p.stat().st_size, "mtime": p.stat().st_mtime} for p in renders],
            "edits": [_view(run_id, p) for p in folders]}


def save_voice(run_id: str, edit_id: str, body: bytes) -> dict:
    """The user's take of the new lines an edit waits for (a film with a recorded voice): saved as edits/<id>/take.mp3, then the same edit
    goes on (edit_agent cuts the take into the lines, times them, fits the scenes and renders)."""
    import voice
    video = film_dir(run_id)
    folder = video / "edits" / edit_id if re.fullmatch(r"\d{3}", edit_id) else None
    if not folder or not folder.is_dir():
        raise HTTPException(status_code=404, detail="no such edit")
    if _status(folder)["status"] != "waiting":
        raise HTTPException(status_code=409, detail="This edit is not waiting for a voice.")
    voice.save_mp3(folder / "take.mp3", body)
    return _requeue(run_id, video, folder)


def rerun(db, run_id: str, edit_id: str) -> dict:
    """A failed edit (a usage limit, a crash) again: the same folder, so the note and the frames are not captured twice."""
    video, folders = _free(db, run_id)
    folder = next((p for p in folders if p.name == edit_id), None)
    if not folder:
        raise HTTPException(status_code=404, detail="no such edit")
    if _status(folder)["status"] != "failed":
        raise HTTPException(status_code=409, detail="Only a failed edit can be run again.")
    return _requeue(run_id, video, folder)


def _requeue(run_id: str, video: Path, folder: Path) -> dict:
    _write(folder / "status.json", {**_status(folder), "status": "queued", "step": "queued", "message": ""})
    try:
        launch(video, folder.name)
    except Exception as e:  # noqa: BLE001
        _write(folder / "status.json", {**_status(folder), "status": "failed", "message": f"the edit agent did not start: {e}"})
    return _view(run_id, folder)


def frame(run_id: str, edit_id: str, name: str) -> FileResponse:
    """A captured frame. Only edits/<3 digits>/frame-<n>.jpg|png inside the run's video folder."""
    folder = (film_dir(run_id) / "edits" / edit_id).resolve() if re.fullmatch(r"\d{3}", edit_id) else None
    path = (folder / name).resolve() if folder and re.fullmatch(r"frame-\d+\.(jpg|png)", name) else None
    if not path or path.parent != folder or not path.is_file():
        raise HTTPException(status_code=404, detail="no such frame")
    return FileResponse(path)
