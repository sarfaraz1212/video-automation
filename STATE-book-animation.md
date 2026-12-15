# STATE: Book Animation workspace (spec: docs/SPEC-book-animation-workspace.md)

## Done
- Baseline before any change (2026-12-15): API tests 88 OK (run with `api\.venv\Scripts\python.exe -I -X utf8 api\test_api.py`; the system Python lacks pydantic_settings and fails on import), scripts 463, n8n 160, kit/tools 57, all green.

- Step 1 DONE: Render queue. `scripts/render_queue.py` (ticket lock in the admin SQLite file, heartbeat, stale/dead reaping, cancel), wired into `make_film()` (outside its 7 steps; failed = "queue" when cancelled or already queued; `edit_agent` and `video_agent` treat "queue" as no film), API `GET /render-queue` and `POST /render-queue/{id}/cancel`. Tests: `scripts/test_render_queue.py` (real worker processes, 16 tests) and `RenderQueueTests` in api/test_api.py (4). After step 1: API 92 OK, scripts 479, n8n 160, kit/tools 57, all green; no Sikh test writes to the queue.

- Step 2 DONE: `runs.workspace` (default 'sikh', added by `ensure_schema` at startup, safe to repeat), Book tables (`books`, `book_chapters`, `chapter_videos`, `chapter_video_stages`), `GET /videos` and `GET /stats` take `?workspace=` (default sikh), `GET /books`; panel: workspace cookie + switcher in the sidebar header, Book sidebar/Overview/Books pages, Render queue status in the sidebar (polls the API, Cancel). Tests: `WorkspaceTests` in api/test_api.py (5). The panel was typechecked (tsc) and linted (biome) but NOT built or opened in a browser: `npm run build` in admin would overwrite the .next the running panel serves, so run it yourself when ready.

## In progress
- Step 3: narrator voice candidates made; waiting for the user's pick (see below). No profile has been created in VoiceStudio yet. The six Style clips come after the pick.

## Next
- Step 4: stop until the user names a style.
- Steps 5 and 6 after that.

## Waiting for the user
- GATE (step 3, voice): VoiceStudio is up at http://127.0.0.1:3900 (OmniVoice 0.6.1, RTX 4060). Three candidate narrator samples are in `pipeline\tmp\book-voice\`: `narrator-a-seed11.wav`, `narrator-b-seed23.wav`, `narrator-c-seed37.wav`. Same sentence, same design (`male, middle-aged, low pitch, american accent`, English, from POST /design/describe), different seeds, so only the timbre differs. Each is about 7.7 s, 24 kHz mono, and VoiceStudio's speech-to-text read back the whole sentence for all three. Nothing was played. Listen and tell me which one (a, b or c) is the narrator. Then I create the designed profile with that seed (kind=design, not a clone, Maahir and Demo Voice untouched), check it regenerates the same words, lock it, put its profile id in env.json, and build the six Style clips.
- GATE (step 4): after the clips, stop until you name a style.

## Notes
- Many files in the working tree were already modified by the user before this work (some with CRLF line endings, `.gitattributes` has `-text`). Each step's commit holds only this work's hunks; the user's other changes stay uncommitted.
- Queue lock lives in the local admin SQLite file (`VP_ADMIN_SQLITE` or `pipeline/tmp/admin-local.db`). A film inside the TMP folder is scratch (tests) and takes no ticket.
- PyMuPDF is installed for the system Python only, not in `api\.venv` (matters for step 5: run extraction with the `python` from env.json).

## Review of steps 1-2 (code-review, 2026-12-15): open points, not fixed
- Fixed: a repeated request for a queued film no longer overwrites that film's make-film.json.
- Cancelling the running job kills the whole owner process (video_agent or edit_agent), and an edit's status.json is not updated, so it shows "rendering" until its 2 h stale limit. Needs a decision: stop only the render children, or also write the edit/run status.
- A live holder frozen longer than 90 s (sleep, hibernate) is marked failed while its render may continue, so a second render can start. Raise STALE or kill the process on reaping if this matters.
- An edit re-render of a film whose first render is still queued or running fails with "stopped at its queue step" (spec: one job per film).
- No Retry button yet (failed jobs only appear in `recent` of GET /render-queue); no queue message on the run page; `render_jobs` DDL lives in render_queue.py, not schema.sql.
- The TMP-folder scratch exemption in make_film is mine (keeps test fakes out of the real queue); real renders inside pipeline/tmp would skip the lock.
- Book videos can still be opened at /dashboard/videos/<id> and /new from the Book workspace (lists are filtered, direct pages are not).
- Docs not updated: prompts/process/reusable-code.md and build-and-render.md do not yet mention render_queue.py.
