# STATE: Book Animation workspace (spec: docs/SPEC-book-animation-workspace.md)

## Done
- Baseline before any change (2026-12-15): API tests 88 OK (run with `api\.venv\Scripts\python.exe -I -X utf8 api\test_api.py`; the system Python lacks pydantic_settings and fails on import), scripts 463, n8n 160, kit/tools 57, all green.

- Step 1 DONE: Render queue. `scripts/render_queue.py` (ticket lock in the admin SQLite file, heartbeat, stale/dead reaping, cancel), wired into `make_film()` (outside its 7 steps; failed = "queue" when cancelled or already queued; `edit_agent` and `video_agent` treat "queue" as no film), API `GET /render-queue` and `POST /render-queue/{id}/cancel`. Tests: `scripts/test_render_queue.py` (real worker processes, 16 tests) and `RenderQueueTests` in api/test_api.py (4). After step 1: API 92 OK, scripts 479, n8n 160, kit/tools 57, all green; no Sikh test writes to the queue.

- Step 2 DONE: `runs.workspace` (default 'sikh', added by `ensure_schema` at startup, safe to repeat), Book tables (`books`, `book_chapters`, `chapter_videos`, `chapter_video_stages`), `GET /videos` and `GET /stats` take `?workspace=` (default sikh), `GET /books`; panel: workspace cookie + switcher in the sidebar header, Book sidebar/Overview/Books pages, Render queue status in the sidebar (polls the API, Cancel). Tests: `WorkspaceTests` in api/test_api.py (5). The panel was typechecked (tsc) and linted (biome) but NOT built or opened in a browser: `npm run build` in admin would overwrite the .next the running panel serves, so run it yourself when ready.

- Step 3 DONE: narrator = VoiceStudio designed voice (not a clone), profile `85a08f9a` (seed 11, locked), in env.json as `book_narrator_profile` (+ `voicestudio_url`). The user said "pick any"; I took sample a (seed 11). Package `book/`: `voice.py` (narration through VoiceStudio, each segment read back by its speech-to-text, retried on a new seed), `styles.py` (six styles as data), `art.py` (SVG characters with faces/hands/clothes, buildings, map, bulb), `builder.py` (HyperFrames project from the take and a style: 4 Scenes, captions, audio, `timeline.json`), `render.py` (a "book" ticket in the Render queue, check, render, loudness -14.5 LUFS, validation), `clips.py` (run: `python -X utf8 -m book.clips [style ...]`). Tests: `scripts/test_book_voice.py` (7), `test_book_builder.py` (8), `test_book_render.py` (9), `test_book_clips.py` (6), `test_book_isolation.py` (1: nothing under book/ names Sikh material). After step 3: API 97 OK, scripts 510, n8n 160, kit/tools 57, all green (kit node suite skipped with --quick); the suites did not touch the queue file.
- The six Style clips are in `pipeline/runs/book-style-<style>/video/renders/final.mp4` (flat-vector, paper-cut, graphic-novel, watercolour, woodblock, low-poly), each 19.7 s, 1080x1920, -14.7 LUFS / true peak -1.3, with the shared sample narration (`pipeline/tmp/book-styles/take.wav`). Each is registered as a run in workspace book (status ok) and has `NON-COMMERCIAL-VOICE.txt`: the voice is a non-commercial voice, so none of them may be published. Checked with numbers only (hyperframes check, ffprobe, frame statistics: frames differ between scenes and between styles); I did not look at any frame or play any audio.

## In progress
- Nothing. Stopped at step 4.

## Next
- Step 5 (PDF upload, extraction, Chapter table), then step 6, once a style is named.

## Waiting for the user
- GATE (step 4): watch the six clips and name one style: flat-vector, paper-cut, graphic-novel, watercolour, woodblock or low-poly. Steps 5 and 6 do not start before that.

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
