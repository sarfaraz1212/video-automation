#!/usr/bin/env python3
"""FastAPI backend for the admin panel. Reads and writes the admin database (sqlite_db.admin_db: the local SQLite file; D1 only with VP_ADMIN_D1=1)."""
from __future__ import annotations

import json
import os
import urllib.parse
from typing import Any

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from typing import Literal

from pydantic import BaseModel, Field

import accounts
import assets
import auth
import books
import bridge
import edits
import facts
import interview
import models
import deps
import drafts
import n8n
import pipeline
import voice
import posts
import prereqs
import render_queue   # scripts/ is on sys.path since edits was imported
import satisfying_api
import social_host
import spaces
import thumbnail
from brief import DEFAULT_LENGTH_S, FALLBACK_LENGTH_S, PLATFORMS, build_brief
from store import delete_run, ensure_schema, get_events, get_facts, get_library, get_run, get_sources, list_books, list_library, list_runs, stats, upsert_run

Workspace = Literal["sikh", "book", "space", "satisfying"]

app = FastAPI(title="video-automation admin", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "http://127.0.0.1:3001",
        "http://localhost:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_db = None


def get_db():
    global _db
    if _db is None:
        from sqlite_db import admin_db

        _db = admin_db()   # the local SQLite file; D1 only with VP_ADMIN_D1=1
        ensure_schema(_db)  # tables added after the first seed (run_steps) appear on their own
    return _db


def set_db(db) -> None:
    global _db
    _db = db


class LoginIn(BaseModel):
    email: str
    password: str


def require_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    token = authorization[7:] if authorization and authorization.lower().startswith("bearer ") else ""
    uid = auth.read_token(token) if token else None
    user = auth.find_user(get_db(), uid) if uid is not None else None
    if not user:
        raise HTTPException(status_code=401, detail="not signed in")
    return auth.public_user(user)


protected = APIRouter(dependencies=[Depends(require_user)])


class BriefIn(BaseModel):
    topic: str = Field(min_length=1)
    references: str | list[str] = ""
    hours: int = 0
    minutes: int = 0
    seconds: int = 0
    length_s: int | None = None
    platform: str | None = None
    platforms: list[str] = Field(default_factory=list)
    platform_lengths: dict[str, int] = Field(default_factory=dict)
    model: Literal["sonnet", "opus"] = "sonnet"
    effort: Literal["", "low", "medium", "high", "xhigh", "max"] = ""
    voice: str


@app.get("/health")
def health() -> dict[str, Any]:
    return {"ok": True}


@app.post("/auth/login")
def login(body: LoginIn) -> dict[str, Any]:
    user = auth.find_user_by_email(get_db(), body.email)
    if not user or not auth.verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    return {"token": auth.make_token(user["id"]), "user": auth.public_user(user)}


@protected.get("/auth/me")
def me(user: dict[str, Any] = Depends(require_user)) -> dict[str, Any]:
    return user


@protected.get("/connections/status")
def connections_status() -> dict[str, Any]:
    return accounts.check_all()


@protected.get("/posts")
def get_posts(
    platform: str = "all",
    type: str = "",
    q: str = "",
    from_: str | None = Query(default=None, alias="from"),
    to: str | None = None,
    sort: str = "newest",
    cursor: str | None = None,
) -> dict[str, Any]:
    """Posts on YouTube and Instagram. `type` takes several values separated by commas. A platform that says no is
    reported in `errors`; the other one still shows."""
    try:
        return posts.list_posts(platform, [t.strip() for t in type.split(",")], q, from_, to, sort, cursor)
    except posts.BadRequest as e:
        raise HTTPException(status_code=422, detail=str(e))


@protected.get("/docker/status")
def docker_status() -> dict[str, Any]:
    return deps.docker_check()


@protected.get("/n8n/status")
def n8n_status() -> dict[str, Any]:
    return n8n.check()


@protected.get("/models/status")
def models_status() -> dict[str, Any]:
    return models.check()


@protected.get("/workspaces/{workspace}/prerequisites")
def prerequisites(workspace: Workspace) -> dict[str, Any]:
    """What this Workspace needs on this PC and what is missing. It only informs: every Workspace can always be opened."""
    return prereqs.check(workspace)


@protected.get("/stats")
def get_stats(workspace: Workspace = "sikh") -> dict[str, Any]:
    return stats(get_db(), workspace)


@protected.get("/videos")
def videos(workspace: Workspace = "sikh") -> list[dict[str, Any]]:
    return [{**r, "steps_done": bridge.steps_done(r["stage"]), "steps_total": len(bridge.KEYS)} for r in list_runs(get_db(), workspace)]


@protected.get("/books")
def book_library() -> list[dict[str, Any]]:
    """The Book Animation workspace's library: every uploaded Book."""
    return list_books(get_db())


@protected.post("/books")
async def upload_book(request: Request, filename: str = Query(min_length=1, max_length=300)) -> dict[str, Any]:
    """A Book PDF as the raw request body (no multipart: the panel posts it as application/pdf). The Chapters are extracted in the background."""
    return books.upload(get_db(), filename, await request.body())


@protected.get("/books/{book_id}")
def book(book_id: str) -> dict[str, Any]:
    return books.get(get_db(), book_id)


@protected.get("/books/{book_id}/chapters")
def book_chapters(book_id: str) -> list[dict[str, Any]]:
    return books.chapters(get_db(), book_id)


@protected.get("/books/{book_id}/pdf")
def book_pdf(book_id: str) -> FileResponse:
    return FileResponse(books.get(get_db(), book_id)["pdf_path"], media_type="application/pdf")


@protected.post("/books/{book_id}/reprocess", status_code=202)
def reprocess_book(book_id: str) -> dict[str, Any]:
    return books.reprocess(get_db(), book_id)


@protected.delete("/books/{book_id}")
def delete_book(book_id: str, videos: bool = False) -> dict[str, Any]:
    books.remove(get_db(), book_id, videos)
    return {"ok": True}


class GenerateIn(BaseModel):
    language: str = "English"


@protected.post("/books/{book_id}/chapters/{n}/video", status_code=202)
def generate_chapter_video(book_id: str, n: int, body: GenerateIn | None = None) -> dict[str, Any]:
    """Makes a new version of this Chapter's video (nothing is made unless asked). Needs a chosen style; one Chapter video is made at a time."""
    return books.generate(get_db(), book_id, n, body.language if body else "English")


class ApprovalIn(BaseModel):
    approved: bool


@protected.get("/chapter-videos/{run_id}")
def chapter_video(run_id: str) -> dict[str, Any]:
    return books.video_detail(get_db(), run_id)


@protected.post("/chapter-videos/{run_id}/approval")
def approve_script(run_id: str, body: ApprovalIn) -> dict[str, Any]:
    """The one pause: approve the validated script (voice and animation work starts) or reject it (the run stays waiting)."""
    return books.approval(get_db(), run_id, body.approved)


@protected.post("/chapter-videos/{run_id}/stages/{stage}/retry", status_code=202)
def retry_chapter_stage(run_id: str, stage: str) -> dict[str, Any]:
    return books.retry_stage(get_db(), run_id, stage)


@protected.post("/chapter-videos/{run_id}/confirm", status_code=202)
def confirm_chapter_video(run_id: str) -> dict[str, Any]:
    """Runs the stages a retry marked stale."""
    return books.confirm(get_db(), run_id)


class SpaceVideoIn(BaseModel):
    idea: str = Field(min_length=10, max_length=1000)
    voice: bool = True
    language: Literal["English", "Hindi"] = "English"
    seconds: int = Field(default=60, ge=15, le=150)


class SpaceFeedbackIn(BaseModel):
    answers: dict[str, str] = Field(default_factory=dict)
    note: str = Field(default="", max_length=4000)


@protected.post("/space-videos", status_code=202)
def create_space_video(body: SpaceVideoIn) -> dict[str, Any]:
    return spaces.create(get_db(), body.idea, body.voice, body.language, body.seconds)


@protected.get("/space-videos/{run_id}")
def space_video(run_id: str) -> dict[str, Any]:
    return spaces.detail(get_db(), run_id)


@protected.post("/space-videos/{run_id}/feedback")
def space_feedback(run_id: str, body: SpaceFeedbackIn) -> dict[str, Any]:
    """Answers and a note from the gate: the plan (or only its fact check) is made again."""
    return spaces.feedback(get_db(), run_id, body.answers, body.note)


@protected.post("/space-videos/{run_id}/approval")
def approve_space_plan(run_id: str) -> dict[str, Any]:
    return spaces.approve(get_db(), run_id)


@protected.post("/space-videos/{run_id}/stages/{stage}/retry", status_code=202)
def retry_space_stage(run_id: str, stage: str) -> dict[str, Any]:
    return spaces.retry_stage(get_db(), run_id, stage)


@protected.post("/space-videos/{run_id}/confirm", status_code=202)
def confirm_space_video(run_id: str) -> dict[str, Any]:
    """Runs the stages a retry marked stale."""
    return spaces.confirm(get_db(), run_id)


class SatisfyingVideoIn(BaseModel):
    type: str
    name: str = ""      # of the picture: tells the waiting films apart
    picture: str | None = None      # base64, without a data: prefix
    seconds: int | None = None
    channel: str = ""
    top: str = ""
    end: str = ""
    look: str | None = None
    claude: bool = True      # False: no Claude call at all; top, end and look are then required
    model: str = "claude-sonnet-5-6"
    effort: str = "medium"


class SatisfyingEditIn(BaseModel):
    top: str | None = None
    end: str | None = None
    look: str | None = None
    seconds: int | None = None


@protected.post("/satisfying-videos", status_code=202)
def create_satisfying_video(body: SatisfyingVideoIn) -> dict[str, Any]:
    options = body.model_dump(exclude={"type"})
    return satisfying_api.create(get_db(), kind=body.type, **options)


@protected.get("/satisfying-videos/{run_id}")
def satisfying_video(run_id: str) -> dict[str, Any]:
    return satisfying_api.detail(get_db(), run_id)


@protected.post("/satisfying-videos/{run_id}/edit", status_code=202)
def edit_satisfying_video(run_id: str, body: SatisfyingEditIn) -> dict[str, Any]:
    """New words, colours or length: the film is made again without Claude."""
    return satisfying_api.edit(get_db(), run_id, **body.model_dump())


@protected.post("/satisfying-videos/{run_id}/stages/{stage}/retry", status_code=202)
def retry_satisfying_stage(run_id: str, stage: str) -> dict[str, Any]:
    return satisfying_api.retry_stage(get_db(), run_id, stage)


@protected.get("/book-style")
def book_style() -> dict[str, Any]:
    """The Style the Chapter videos use, chosen from the six Style clips; null disables Generate."""
    return {"style": books.chosen_style()}


@protected.get("/videos/{run_id}")
def video(run_id: str) -> dict[str, Any]:
    db = get_db()
    run = get_run(db, run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    run["sources"] = get_sources(db, run_id)
    run["facts"] = get_facts(db, run_id)
    run["events"] = get_events(db, run_id)
    return run


@protected.post("/videos", status_code=201)
def create_video(body: BriefIn) -> dict[str, Any]:
    brief = build_brief(
        topic=body.topic,
        references=body.references,
        platform=body.platform,
        platforms=body.platforms,
        platform_lengths=body.platform_lengths,
        model=body.model,
        effort=body.effort,
        voice=body.voice,
        hours=body.hours,
        minutes=body.minutes,
        seconds=body.seconds,
        length_s=body.length_s,
    )
    return upsert_run(get_db(), brief)


@protected.delete("/videos/{run_id}")
def delete_video(run_id: str) -> dict[str, Any]:
    db = get_db()
    run = get_run(db, run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    if run["status"] == "running":
        raise HTTPException(status_code=409, detail="This video is running. Stop it first.")
    delete_run(db, run_id)
    return {"ok": True}


@protected.post("/videos/{run_id}/start", status_code=202)
def start_pipeline(run_id: str) -> dict[str, Any]:
    if get_run(get_db(), run_id) is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    try:
        status = pipeline.start(get_db(), run_id)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"ok": True, "status": status}


@protected.post("/videos/{run_id}/restart", status_code=202)
def restart_pipeline(run_id: str) -> dict[str, Any]:
    if get_run(get_db(), run_id) is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    try:
        status = pipeline.restart(get_db(), run_id)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"ok": True, "status": status}


@protected.post("/videos/{run_id}/continue", status_code=202)
def continue_pipeline(run_id: str) -> dict[str, Any]:
    if get_run(get_db(), run_id) is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    try:
        pipeline.continue_run(get_db(), run_id)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"ok": True}


def _frames_dir(run_id: str):
    """runs/<run_id>/video/frames: the stills the user looks at before the render. Nothing outside the runs folder."""
    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id / "video" / "frames").resolve()
    if folder.parents[2] != runs:
        raise HTTPException(status_code=404, detail="no such video")
    return folder


class FramesIn(BaseModel):
    feedback: dict[str, str] = Field(default_factory=dict)   # frame id ("s02-B") -> what is wrong with it
    approve: bool = False


@protected.get("/videos/{run_id}/frames")
def video_frames(run_id: str) -> dict[str, Any]:
    folder = _frames_dir(run_id)
    try:
        frames = json.loads((folder / "frames.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        frames = []
    try:
        state = json.loads((folder / "approved.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        state = {}
    return {"frames": frames, "approved": bool(state.get("approved")), "feedback": state.get("feedback", {}), "done": state.get("done", [])}


@protected.get("/videos/{run_id}/frames/{name}")
def video_frame(run_id: str, name: str) -> FileResponse:
    folder = _frames_dir(run_id)
    path = (folder / name).resolve()
    if path.parent != folder or path.suffix != ".jpg" or not path.is_file():
        raise HTTPException(status_code=404, detail="no such frame")
    return FileResponse(path)


@protected.post("/videos/{run_id}/frames", status_code=202)
def send_frames(run_id: str, body: FramesIn) -> dict[str, Any]:
    """The user's look: notes on frames, and approval to render. The pipeline carries on from here."""
    if get_run(get_db(), run_id) is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    folder = _frames_dir(run_id)
    try:
        before = json.loads((folder / "approved.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        before = {}
    notes = {**before.get("feedback", {}), **{k: v for k, v in body.feedback.items() if v.strip()}}
    changed = {k for k, v in notes.items() if v != before.get("feedback", {}).get(k)}   # a new note on a redrawn frame must be redrawn again
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "approved.json").write_text(json.dumps({"approved": body.approve, "feedback": notes, "done": [d for d in before.get("done", []) if d not in changed]}, ensure_ascii=False, indent=1), encoding="utf-8")
    try:
        pipeline.continue_run(get_db(), run_id)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"ok": True}


@protected.post("/videos/{run_id}/kill")
def kill_pipeline(run_id: str) -> dict[str, Any]:
    if get_run(get_db(), run_id) is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    try:
        return {"ok": True, "killed": pipeline.kill(get_db(), run_id)}
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))


class HookIn(BaseModel):
    kind: str = ""
    text: str = Field(max_length=2000)


class ScriptIn(BaseModel):
    hooks: list[HookIn]
    pick: int
    paragraphs: list[str]


class ApproveIn(BaseModel):
    script: ScriptIn | None = None
    video: str | None = None  # key of a shorter version; leave out for the main script


@protected.get("/videos/{run_id}/script")
def video_script(run_id: str, video: str | None = None) -> dict[str, Any]:
    got = pipeline.get_script(get_db(), run_id, video)
    if got is None:
        raise HTTPException(status_code=404, detail="no script yet")
    return got


@protected.post("/videos/{run_id}/approve")
def approve_script(run_id: str, body: ApproveIn) -> dict[str, Any]:
    script = None
    if body.script is not None:  # pydantic 2 has model_dump, pydantic 1 has dict
        script = body.script.model_dump() if hasattr(body.script, "model_dump") else body.script.dict()
    try:
        pipeline.approve(get_db(), run_id, script, body.video)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"ok": True}


@protected.get("/videos/{run_id}/research")
def video_research(run_id: str) -> dict[str, Any]:
    got = pipeline.get_research(get_db(), run_id)
    if got is None:
        raise HTTPException(status_code=404, detail="no research yet")
    return got


@protected.get("/videos/{run_id}/pipeline")
def video_pipeline(run_id: str) -> dict[str, Any]:
    bridge.sync(get_db(), run_id)   # copy what the pipeline has done since the last look into the admin database
    snap = pipeline.snapshot(get_db(), run_id)
    if snap is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    return snap


@protected.get("/videos/{run_id}/renders/{name}")
def video_render(run_id: str, name: str) -> FileResponse:
    """A rendered film from the run's video/renders folder, so the panel can play it. Nothing outside that folder."""
    path = social_host.render_path(run_id, name)
    if path is None:
        raise HTTPException(status_code=404, detail="no such render")
    return FileResponse(path)


@protected.post("/videos/{run_id}/edits", status_code=202)
def create_edit(run_id: str, body: edits.EditIn) -> dict[str, Any]:
    return edits.create(get_db(), run_id, body)


class DraftIn(BaseModel):
    title: str = Field(default="", max_length=100)
    caption: str = Field(default="", max_length=5000)
    tags: str = Field(default="", max_length=1000)
    thumb_text: str | None = Field(default=None, max_length=60)


@protected.get("/videos/{run_id}/draft")
def get_draft(run_id: str) -> dict[str, Any]:
    return drafts.get(get_db(), run_id)


@protected.put("/videos/{run_id}/draft")
def save_draft(run_id: str, body: DraftIn) -> dict[str, Any]:
    return drafts.save(get_db(), run_id, body.title, body.caption, body.tags, body.thumb_text)


@protected.post("/videos/{run_id}/draft")
def generate_draft(run_id: str) -> dict[str, Any]:
    return drafts.generate(get_db(), run_id)


class ThumbIn(BaseModel):
    render: str = Field(min_length=1, max_length=300)
    text: str = Field(default="", max_length=60)
    y: int = Field(default=thumbnail.TOP, ge=0, le=1700)
    note: str = Field(default="", max_length=500)   # what to change, in the person's words: Claude turns it into choices


@protected.get("/videos/{run_id}/thumbnail")
def thumbnail_image(run_id: str, n: int = Query(default=0, ge=0, le=3), art: bool = False) -> FileResponse:
    path = thumbnail.option_path(run_id, n, art) if n else thumbnail.image_path(run_id)
    if path is None or not path.is_file():
        raise HTTPException(status_code=404, detail="no thumbnail yet")
    return FileResponse(path, headers={"cache-control": "no-store"})


@protected.post("/videos/{run_id}/thumbnail")
def make_thumbnail(run_id: str, body: ThumbIn) -> dict[str, Any]:
    return thumbnail.make(get_db(), run_id, body.render, body.text.strip(), body.y, body.note)


@protected.get("/videos/{run_id}/thumbnail/chosen")
def chosen_thumbnail(run_id: str, render: str = Query(min_length=1, max_length=300)) -> dict[str, Any]:
    return {"n": thumbnail.chosen(run_id), "short": thumbnail.is_short(run_id, render)}


@protected.post("/videos/{run_id}/thumbnail/chosen")
def choose_thumbnail(run_id: str, n: int = Query(ge=1, le=3)) -> dict[str, int]:
    thumbnail.pick(run_id, n)
    return {"n": n}


@protected.post("/videos/{run_id}/thumbnail/upload-copy")
def thumbnail_upload_copy(run_id: str, body: ThumbIn) -> dict[str, str]:
    return {"name": thumbnail.upload_copy(run_id, body.render, body.text.strip(), body.y)}


@protected.get("/videos/{run_id}/edits")
def list_edits(run_id: str) -> dict[str, Any]:
    return edits.listing(run_id)


@protected.post("/videos/{run_id}/edits/{edit_id}/voice", status_code=202)
async def edit_voice(run_id: str, edit_id: str, request: Request) -> dict[str, Any]:
    """The take of the new lines an edit waits for (the MP3 as the body); the edit then goes on."""
    return edits.save_voice(run_id, edit_id, await request.body())


@protected.post("/videos/{run_id}/edits/{edit_id}/rerun", status_code=202)
def rerun_edit(run_id: str, edit_id: str) -> dict[str, Any]:
    return edits.rerun(get_db(), run_id, edit_id)


@protected.get("/videos/{run_id}/edits/{edit_id}/frames/{name}")
def edit_frame(run_id: str, edit_id: str, name: str) -> FileResponse:
    return edits.frame(run_id, edit_id, name)


@protected.get("/assets")
def asset_list() -> dict[str, Any]:
    return assets.listing()


# before /assets/{block_id}/preview, which would otherwise take "pending" for a block
@protected.get("/assets/pending")
def asset_pending() -> dict[str, Any]:
    return assets.pending()


@protected.get("/assets/pending/preview")
def asset_pending_preview(id: str) -> FileResponse:
    return assets.pending_preview(id)


class SyncIn(BaseModel):
    ids: list[str] = Field(max_length=500)


@protected.get("/assets/sync")
def asset_sync_status() -> dict[str, Any]:
    return assets.sync_status()


@protected.post("/assets/sync", status_code=202)
def asset_sync(body: SyncIn) -> dict[str, Any]:
    if any(r["status"] == "running" for r in list_runs(get_db())):
        raise HTTPException(status_code=409, detail="A video is running. Sync when it has stopped.")
    return assets.start_sync(body.ids)


@protected.get("/assets/{block_id}/preview")
def asset_preview(block_id: str) -> FileResponse:
    return assets.preview(block_id)


@protected.get("/videos/{run_id}/voice")
def voice_script(run_id: str) -> dict[str, Any]:
    return voice.script(run_id)


@protected.post("/videos/{run_id}/voice", status_code=202)
async def voice_take(run_id: str, request: Request) -> dict[str, Any]:
    """The ElevenLabs take (the MP3 as the body): saved as voice/take.mp3. The user then clicks Continue: the run cuts it and goes on."""
    run = get_run(get_db(), run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    if run["status"] == "running":
        raise HTTPException(status_code=409, detail="This video is running. Upload the take when it has stopped.")
    voice.save_take(run_id, await request.body(), urllib.parse.unquote(request.headers.get("x-filename", "")))
    return {"ok": True}


class VoiceChoiceIn(BaseModel):
    choice: str


@protected.post("/videos/{run_id}/voice/choice", status_code=202)
def voice_choice(run_id: str, body: VoiceChoiceIn) -> dict[str, Any]:
    """"Make it with the local model": the run makes the voice with VoiceStudio and carries on."""
    run = get_run(get_db(), run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    if run["status"] == "running":
        raise HTTPException(status_code=409, detail="This video is running.")
    voice.save_choice(run_id, body.choice)
    try:
        pipeline.continue_run(get_db(), run_id)
    except pipeline.NotConnected as e:
        raise HTTPException(status_code=503, detail=f"Saved, but the run did not start: {e}. Press Continue when n8n is up.")
    return {"ok": True}


class AnswersIn(BaseModel):
    answers: dict[str, str]


class PicksIn(BaseModel):
    picks: dict[str, str]


@protected.get("/videos/{run_id}/facts")
def fact_conflicts(run_id: str) -> dict[str, Any]:
    got = facts.listing(run_id)
    if got["left"]:
        facts.note(get_db(), run_id, got["left"])
    return got


@protected.post("/videos/{run_id}/facts")
def pick_facts(run_id: str, body: PicksIn) -> dict[str, Any]:
    """Save which side of each disagreeing fact the user ticked; with none left, the run carries on and the script is written."""
    run = get_run(get_db(), run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    left = facts.save(run_id, body.picks)
    if left:
        facts.note(get_db(), run_id, left)
    started = False
    if not left and run["status"] != "running" and run["stage"] in ("research done", "research"):
        try:
            pipeline.continue_run(get_db(), run_id)
            started = True
        except pipeline.NotConnected as e:
            raise HTTPException(status_code=503, detail=f"The picks are saved, but the run did not start: {e}. Press Continue when n8n is up.")
    return {"ok": True, "left": left, "started": started}


@protected.get("/videos/{run_id}/interview")
def interview_rounds(run_id: str) -> dict[str, Any]:
    return interview.listing(run_id)


@protected.post("/videos/{run_id}/interview")
def answer_interview(run_id: str, body: AnswersIn) -> dict[str, Any]:
    """Save the answers to the round that waits; the run carries on and Claude asks the next round (or writes the spec)."""
    run = get_run(get_db(), run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"no video {run_id}")
    n = interview.save(run_id, body.answers)
    started = False
    if run["status"] != "running":
        try:
            pipeline.continue_run(get_db(), run_id)
            started = True
        except pipeline.NotConnected as e:
            raise HTTPException(status_code=503, detail=f"The answers are saved, but the run did not start: {e}. Press Continue when n8n is up.")
    return {"ok": True, "round": n, "started": started}


@protected.get("/render-queue")
def render_queue_state() -> dict[str, Any]:
    """The one Render queue (both Workspaces): the running job, the queued ones with their position, and the last finished."""
    satisfying_api.wake(get_db())      # the panel asks this every few seconds: a line of films whose process died goes on
    return render_queue.snapshot()


@protected.post("/render-queue/{job_id}/cancel")
def render_queue_cancel(job_id: int) -> dict[str, Any]:
    job = render_queue.cancel(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail=f"no render job {job_id}")
    return job


@protected.get("/platforms")
def platforms() -> dict[str, tuple[str, int, int, int]]:
    """name -> (ratio, width, height, default length in seconds)"""
    return {k: (*v, DEFAULT_LENGTH_S.get(k, FALLBACK_LENGTH_S)) for k, v in PLATFORMS.items()}


@protected.get("/library")
def library(kind: str | None = None) -> list[dict[str, Any]]:
    return list_library(get_db(), kind)


@protected.get("/library/{entry_id}")
def library_entry(entry_id: str) -> dict[str, Any]:
    row = get_library(get_db(), entry_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"no library entry {entry_id}")
    return row


app.include_router(protected)


def _mount_social() -> None:
    """YouTube/Instagram publishing (api/integrations) at /social. Without a complete api/.env it stays off and the API runs as before."""
    from integrations.api.app import create_app
    from integrations.errors import ConfigurationError

    try:
        app.mount("/social", create_app(social_host.container(get_db)))
    except ConfigurationError as e:
        print(f"social publishing is off: {e}")  # names settings only, never values


_mount_social()
