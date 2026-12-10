# Edit flow: watch the film in the panel, point at frames, ask for changes

The user's request: play the rendered film inside the run page, not in a new tab. Under the player, a small prompt box for edit notes. A "Capture frame" button takes the current frame, adds it to the note as a numbered reference ([1], [2] …) and shows the thumbnail. Sending the note starts an edit pipeline: it changes the scenes, rebuilds and re-renders, and the new render appears in the same player.

## What exists (reuse it, do not rebuild it)

- Renders are served by `GET /videos/{run_id}/renders/{name}` in [api/app.py](../../api/app.py) and proxied by the panel at `admin/src/app/api/videos/[id]/renders/[name]/route.ts`. The proxy turns the session cookie into a bearer token and passes Range through. The player uses that same-origin URL, so drawing a frame on a canvas does not taint it.
- The run folder is `pipeline/runs/<run_id>/video/`. It holds:
  - `project/timing.json`: `ORDER` (scene ids in order), `OFF` (each scene's start in film **seconds**), `DUR` (seconds) and `TOTAL`;
  - `project/build-data.json`: `scenes[].id`, and `scenes[].shots[]` with `name`, `t0` and `t1` in **scene** seconds;
  - `scenes/<sid>.mjs`: one scene's code;
  - `work/<sid>/scene.json`: the scene's plan;
  - `renders/*.mp4` and `film.json`.
  - A 16:9 film also has `project-landscape/`, but the times are the same.
- [scripts/scene_agent.py](../../scripts/scene_agent.py) has the scene functions to reuse:
  - `fix_prompt(film_dir, sid, problems, fails, cfg)`: the model for the edit prompt;
  - `_session(prompt, film_dir, sid, env, cfg)`: one Claude session that may edit the scene file and run its build and stills commands;
  - `commands(film_dir, sid, cfg)`, `build_film(film_dir, cfg)` (returns a list of problems) and `whole()`, which shows how a final-check problem goes back to the scene writer for one round.
- [scripts/make_film.py](../../scripts/make_film.py) `make_film(film_dir, draft, runner, cfg, skip_sync, log, …)` runs build, check, render, loudness, sync, sheets and result.
  - The `check` step takes about 25 minutes, and its budget ran out on the last film. An edit render skips it, because the build's `--probe` already ran every kit check. The proven way to skip it is a runner that answers the `check` command with `0, '{"ok": true}'` and passes every other command to `make_film.run_cmd`.
  - The output name is `meta["id"] + "-draft" + "-scratch" + "-landscape"`. As it stands, an edit render would **overwrite** the render the user watched. Add one keyword, `suffix=""`, to `make_film` and append it to `name`, so the edit writes `…-edit-<edit_id>.mp4` and the old render stays. Before adding it, check that nothing else (the sync, sheets and result steps, film.json, api/bridge.py) assumes the fixed name. Pass `skip_sync=True` when `voice/*.draft` exists, the same as `whole()` does.
- The panel's Python interpreter for pipeline scripts is `envcfg.load()["python"]` (n8n uses `%VP_PYTHON%`). Tests stand in for Claude with `VP_CLAUDE_CMD`; see `scripts/test_scene_agent.py` `Base.setUp`.
- House UI components are in `admin/src/components/ui/` (button, textarea, badge, card, native-select, spinner, sonner). The run page is `admin/src/app/(main)/dashboard/videos/[id]/page.tsx` (a server component). Client components sit beside `_components/pipeline-panel.tsx`. The API helpers and `API_URL` are in `admin/src/lib/api.ts`.

## Storage: one folder per edit

`pipeline/runs/<run_id>/video/edits/<edit_id>/`, where `edit_id` is `001`, `002`, … (the next free number):

- `request.json` holds `{id, text, created, render, refs: [{n, t, scene, scene_t, shot, image}]}`.
  - `t` is the time in the film, in seconds.
  - `scene` is the scene id, `scene_t` the time inside the scene, and `shot` the shot name or null.
  - `image` is `frame-<n>.jpg`.
  - `render` is the file name of the render the user was watching.
- `frame-<n>.jpg` is the captured frame.
- `status.json` holds `{status: queued|running|done|failed, step, message, scenes: [...], render: <new file name or null>, started, finished}`.
- `before/<sid>.mjs` is a copy of each scene file before the edit touches it, so an edit can be undone by hand.
- `edit.log` holds the agent's stdout and stderr.

## 1. scripts/edit_agent.py (new)

Usage: `python scripts/edit_agent.py <film_dir> <edit_id> [--no-render]`. `film_dir` is the run's `video/` folder.

Stdlib only, like the scripts around it. Write `status.json` at every step, so the panel can show progress. Use `try`/`finally` so that any crash ends in `failed` with the error in `message`, never in a status stuck at `running`.

1. **Find the scenes.**
   - `locate(film_dir, t)` returns `(scene, scene_t, shot)` from timing.json and build-data.json. Clamp `t` into the film.
   - Each ref's scene is the scene to edit.
   - Times written in the text (`0:42`, `1:05.5`, `at 42s`) also count, through `times_in(text)`.
   - If there are no refs and no times, make one cheap Claude call with **no tools**: send the note and the scene list (id, start to end, the narration text from storyboard.json or scene.json, and the shot names), and ask for JSON `{"scenes": [ids]}`. Keep only known ids. If none come back, fail with "say which moment: capture a frame or write a time".
2. **For each scene, in order, one at a time:**
   - copy the scene file to `before/`;
   - build the prompt with `edit_prompt(film_dir, sid, text, refs_for_scene, cfg)`, modelled on `fix_prompt`. The prompt:
     - quotes the user's note word for word;
     - lists each ref of this scene as `[n] at film time 1:12.4 (scene time 3.1 s, shot C): the frame they captured is <absolute path>; Read it`;
     - says that other refs in the note belong to other scenes and that this session changes only this scene;
     - gives the rule: the voice and timing are fixed, so do not change the scene's length or its cue times;
     - says to change what the note asks and nothing else;
     - asks it to build until 0 problems, take stills, read the stills of the shots it changed, and reply DONE with one line.
   - Run it through `scene_agent._session(...)`.
3. **Rebuild** with `scene_agent.build_film`. If problems remain, give each edited scene one fix round with `fix_prompt` and its problems, then build again. If problems still remain, set the status to `failed` with the problems and do not render.
4. **Render** (unless `--no-render`) with `make_film.make_film(film_dir, draft=True, suffix=f"-edit-{edit_id}", runner=<no-check runner>, skip_sync=<silent>, cfg=cfg, log=…)`. If a step fails, set `failed` and name the step.
5. **Finish** with `done`: `render` is the new file name, and `message` is one line per scene taken from the session replies.

Lock: if any other `edits/*/status.json` shows `running`, exit with failed "another edit is running".

## 2. API

Put the logic in a new `api/edits.py`. `api/app.py` only gets thin routes under `protected`.

- `POST /videos/{run_id}/edits`
  - Body: `{text: str (1–4000 chars), render: str | null, refs: [{n: int 1–50, t: float ≥ 0, image: str}]}`, with at most 12 refs. `image` is a `data:image/jpeg;base64,…` or `data:image/png;base64,…` URL.
  - Validate at this boundary:
    - the base64 decodes;
    - the image is at most 3 MB decoded;
    - the first bytes are a real JPEG (`FF D8 FF`) or PNG signature;
    - the `n` values are unique.
  - Return 404 for an unknown run, or a run with no `video/project/timing.json`.
  - Return 409 when an edit of this run is already queued or running, or when the run's own pipeline is running (`runs.status == 'running'`).
  - Write the folder, with `status` set to `queued`, and fill `scene`, `scene_t` and `shot` for each ref (reuse `locate` from edit_agent; import it through `sys.path`, the way bridge.py reaches scripts).
  - Launch `edits.launch(film_dir, edit_id)`, a single function that tests patch out. It is `subprocess.Popen([python, "-X", "utf8", "-B", ROOT/"scripts"/"edit_agent.py", film_dir, edit_id], cwd=ROOT, stdout=<edit.log>, stderr=STDOUT, creationflags=DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW on Windows)`.
  - Return 202 with the edit.
- `GET /videos/{run_id}/edits` returns `{renders: [{name, url, size, mtime}] newest first, edits: [...] newest first}`.
  - Each edit is request plus status, with no image bytes. Each ref gets a `url` to its frame.
  - A `done` edit gets the render `url`.
  - Render URLs use the same `/api/videos/{id}/renders/{name}` form that bridge.py writes.
- `GET /videos/{run_id}/edits/{edit_id}/frames/{name}` serves a frame. Guard it the same way as `video_render`:
  - `edit_id` must match `^\d{3}$`;
  - `name` must match `^frame-\d+\.(jpg|png)$`;
  - the resolved path must stay inside the edit folder.

Check `bridge.agents_busy` and `bridge.doing`. They find processes by the run id on the command line, and the edit agent's command line contains it. Make sure a running edit cannot flip a finished run back to running, or mark it stalled, in a way that breaks the run page. If it does, the smallest fix is to exclude `edit_agent.py` from the busy and doing queries.

## 3. Panel

- Next proxy routes, the same pattern as the renders route (cookie to bearer, 502 on a fetch failure):
  - `admin/src/app/api/videos/[id]/edits/route.ts` with GET and POST (forward the JSON body and the status code);
  - `admin/src/app/api/videos/[id]/edits/[edit]/frames/[name]/route.ts` with GET.
- `admin/src/app/(main)/dashboard/videos/_components/film-editor.tsx` (`"use client"`), placed on the run page above the pipeline panel. It renders nothing until there is at least one render.
  - Player: `<video controls playsInline>` on the chosen render, plus a native select of the renders, newest first by default. Height-limited (`max-h-[70vh]`) so a 9:16 film fits the screen.
  - **Capture frame**:
    - pause the video;
    - draw it on a canvas with the long side scaled to at most 960 px, then `toDataURL("image/jpeg", 0.85)`;
    - add `{n, t: currentTime, image}`, where `n` is one more than the highest number used in this draft;
    - insert ` [n] ` into the textarea at the cursor.
    - Shortcut: the `c` key while the player has focus.
  - Under the textarea, a row of thumbnails, each labelled `[n] m:ss.s`. Clicking one seeks the player to that time. An × removes it; numbers are not renumbered.
  - **Send edit** posts `{text, render, refs}`. It is disabled while the text is empty or an edit is queued or running. On success, clear the draft and refresh. Show an error toast (sonner) when the POST fails, and show the 409 message.
  - Edit history, newest first. Each entry shows:
    - a status badge and the step or message;
    - the text;
    - its refs as small thumbnails from the frames route, with time and scene;
    - when done, a **Watch** button that switches the player to that render.
  - Poll `GET …/edits` every 4 s while an edit is queued or running. Otherwise fetch once on load and after each send.
- Keep the Film item's "open in new tab" link in pipeline-panel as it is.

## 4. Tests (no real Claude, no n8n webhook, nothing installed)

- `scripts/test_edit_agent.py`, run by `scripts/run_all_tests.py` (check how that file finds tests):
  - `locate` at a scene start, inside a shot, at the very end, and past the end (clamped);
  - `times_in` with `0:42`, `1:05.5`, `at 42s`, and text with no time;
  - grouping refs by scene;
  - `edit_prompt` contains the note, each ref's absolute frame path, and the timing rule, and leaves out other scenes' refs;
  - a full `run()` with `_session`, `build_film` and `make_film` patched: status ends `done`, `before/<sid>.mjs` exists, and the render name has `-edit-001`;
  - a build-problems path that ends `failed` without rendering;
  - an exception path that ends `failed`, never `running`;
  - the lock when another edit is running;
  - the planner path (no refs, no times) with the planner call patched.
- `api/test_api.py`:
  - POST happy path, with `edits.launch` patched; the files are written and the scene and shot filled;
  - a bad base64, a non-image, an oversized image, more than 12 refs, and duplicate `n` each return 422 or 400;
  - an unknown run returns 404, a running edit 409, and no sign-in 401;
  - GET lists renders and edits;
  - the frames route serves a frame, and 404s on traversal and a bad name.
- `scripts/test_make_film.py` (or wherever make_film is tested): `suffix` changes the output name.
- `make_film`'s new `suffix` keyword defaults to `""`, so every existing caller is unchanged.

## Done when

- `python -I -X utf8 scripts/run_all_tests.py` (the full suite) is all green. The quick run is `--quick`.
- From `api/`, `.venv/Scripts/python -X utf8 -m unittest test_api` is green.
- In `admin/`: `npx tsc --noEmit` is clean, and `npx biome check` reports nothing new on the changed files.
- It is committed on `main`, one commit per part (backend, panel). Keep each file's line endings: CRLF stays CRLF. Do not commit `pipeline/`, `one-go/`, or any run folder.
