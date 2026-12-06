# Handoff (05-Dec-2026): voice-clone test and the "new video" form in n8n

Razz is changing windows. Two jobs are open. Nothing in the n8n workflow has been edited yet. Reply to Razz in English, a few short plain lines, outcome first. Everything installs on E:, never C:.

## Job 1: voice cloning test (Chatterbox vs IndicF5)
Full record: `E:\voice-lab\SETUP-NOTES.md` (read it first: research, licence warning, commands, test set, judging method, status checklist).

Done: `E:\voice-lab` created; Python 3.10 and 3.11 on E: (uv); venvs `venv-chatterbox` (3.11) and `venv-indicf5` (3.10); reference clips `refs\ref_akali_hook.wav`, `refs\ref_nalwa_peshawar.wav` (Maahir); `scripts\testset.json` (2 refs x 6 test sentences); `scripts\run_chatterbox.py`, `scripts\run_indicf5.py`; `scripts\env.ps1` (dot-source it before every command).

In progress when the window closed: two background installs (torch 2.6.0 cu124, then `chatterbox-tts` into `venv-chatterbox`; torch then `git+https://github.com/ai4bharat/IndicF5.git` and `soundfile` into `venv-indicf5`). Those background tasks belong to the old window, so check the venvs instead:
`E:\voice-lab\venv-chatterbox\Scripts\python.exe -c "import torch, chatterbox; print(torch.__version__, torch.cuda.is_available())"` and the same for `venv-indicf5` with `import torch, transformers, f5_tts` (or whatever IndicF5 installed). If missing or partial, rerun the install commands from SETUP-NOTES.md section 4.4 and 4.5 (use `uv pip install`, `$env:UV_HTTP_TIMEOUT='600'`). If chatterbox-tts fails to build on Windows (pkuseg), see the fallback in SETUP-NOTES.

Next:
1. When Chatterbox is importable, run `scripts\run_chatterbox.py` (no login needed). Check `out\results-chatterbox.json`.
2. IndicF5 weights are gated. Razz must accept the terms at https://huggingface.co/ai4bharat/IndicF5 and run `E:\voice-lab\venv-indicf5\Scripts\hf auth login` himself (HF_HOME=E:\hf-cache via env.ps1). Never ask him to paste a token in chat. Then run `scripts\run_indicf5.py`.
3. Judge: faster-whisper large-v3 on CPU (`HF_HOME=E:\hf-cache`, system Python 3.13 `-I -X utf8`) for missing words and the names; load time, seconds per clip, peak VRAM; Razz listens (never play audio aloud yourself). Write the results and a winner into SETUP-NOTES.md section 7.
4. Licence rule: Maahir looks like a community Voice Library voice (someone else's). Outputs stay local test material; do not use a clone in a published film until the terms are checked or the owner agreed.
5. Leftover on C: from uv: `C:\Users\admin\.local\bin\python3.10.exe` and `python3.11.exe` (tiny launchers). Offer to remove them.

## Job 2: add a "new video" form to the n8n workflow
Razz's request (his words, tidied): after the checks say ready, open a form that asks about the video, and only after it is submitted do the next steps run. Fields:
1. Who or what the video is about.
2. References, if any.
3. Length of the video.
4. Platform / ratio, chosen from a list (Instagram Reel, YouTube Shorts, and similar).
5. Also: does he need a local database (SQLite?), his opinion wanted.

The workflow: `E:\video automation\n8n\video-pipeline.json` (id `videoPipeline01` in the file; Razz's imported copy in n8n is `6dOC4gKPzfsY3C1Q`, URL http://localhost:5678/workflow/6dOC4gKPzfsY3C1Q). The chain ends: `Install & start` (executeCommand) -> `Install status` (Set). Attach the new nodes after `Install status`, positions about x 2020+, y -200 (existing nodes: Start, Run checks, Parse report, If ready?, Dashboard, Open dashboard, Check disk space, Parse space, If enough space?, Space report, Open space report, Install & start, Install status).

### Design (checked against the installed n8n 2.50.6 source)
- Use a **Wait node** (`n8n-nodes-base.wait`, typeVersion 1.1, `"resume": "form"`, needs a `webhookId` UUID), not a Form Trigger, so the form belongs to the same run. Parameters: `formTitle`, `formDescription`, `formFields: {values: [...]}` with `fieldLabel`, `fieldType` (`text`, `textarea`, `number`, `dropdown`, `radio`...), `requiredField`, `placeholder`, `defaultValue`, and for a dropdown `fieldOptions: {values: [{option: "..."}]}`. Optional `options.respondWithOptions.values.formSubmittedText`. Form field keys in the output are the labels.
- The form URL is `$execution.resumeFormUrl` (valid in nodes before the Wait node; page path `/form-waiting/<executionId>`). Add an Execute Command node before the Wait: `="%VP_PYTHON%" -X utf8 -B "scripts\open_page.py" --delay 3 "{{ $execution.resumeFormUrl }}"` (expression, so the command starts with `=`). The Wait only begins after that command returns, so `open_page.py` must open the browser after a delay from a detached child: add `--delay N` (parent spawns itself detached with env `VP_OPEN_AFTER=N`; child sleeps, then opens; `OPEN_REPORTS=0` skips). `vp_common.open_in_chrome()` already handles URLs and OPEN_REPORTS.
- Fields: "Who or what is the video about?" (textarea, required); "References (links, one per line, optional)" (textarea); "Length in seconds (for example 178 for 2:58)" (number, required); "Platform and ratio" (dropdown). Presets: YouTube Shorts 9:16 1080x1920; Instagram Reel 9:16 1080x1920; TikTok 9:16 1080x1920; Instagram post 4:5 1080x1350; Square 1:1 1080x1080; YouTube landscape 16:9 1920x1080. Keep it to these four fields unless Razz adds more (language is the obvious next one; Hindi default).
- Razz wants node code in files, not pasted into nodes. So: `scripts\save_brief.py` takes the form JSON as a base64 argument, maps the labels by keyword (about, reference, length, platform), parses length, maps platform to ratio and size, warns when YouTube Shorts is over 179 s (his upload rule: 2:59 max), makes a run id `YYYYMMDD-HHMMSS-<slug>`, writes `pipeline\runs\<id>\brief.json` and `status.json` (stage "brief saved"), and prints one JSON object on stdout. Pipeline dir: env `VP_PIPELINE_DIR` or `PROJECT.parent / "pipeline"` (same as `PIPE` in `check_prereqs.py` line 27; add it to `vp_common.py` too).
- Node: `Save brief` (executeCommand) `="%VP_PYTHON%" -X utf8 -B "scripts\save_brief.py" "{{ $json.toJsonString().base64Encode() }}"`. Test that `toJsonString()` and `base64Encode()` handle Devanagari (use a temporary workflow with a Set node and `n8n execute`); if not, find another way (argument length limit in cmd.exe is about 8,000 characters, so say in the form hint to keep references short).
- Then `Brief saved` (Set node 3.4, `JSON.parse($json.stdout)`, same pattern as `Parse space`) and a NoOp placeholder `Next: research (not built yet)`.
- Import: edit the JSON file, STOP n8n first (kill the node process listening on 5678 with `taskkill /PID <pid> /T /F`), `n8n import:workflow --input=...` with the same environment as `start-n8n.cmd` (N8N_USER_FOLDER=E:\n8n\data, NODES_EXCLUDE=[], N8N_LISTEN_ADDRESS=127.0.0.1, N8N_RUNNERS_BROKER_PORT=5691), then start n8n again with `start-n8n.cmd` (healthz about 40 s, editor about 2 min) and tell Razz to refresh the page. n8n is running right now from his own window; warn him before stopping it.
- Test with env `DRY_RUN=1`, `OPEN_REPORTS=0`, `OPEN_PROGRESS=0`. A real form submission can be tested by running the workflow (CLI `n8n execute` leaves the execution waiting; the running n8n server may resume it when the form is POSTed to the `/form-waiting/<id>` URL) or in the editor with Razz.
- Update `video-automation-folder` memory and `E:\video automation\n8n` notes afterwards.

### Answer to give Razz on the database question (my recommendation)
Not needed yet. n8n already keeps its own SQLite file (`E:\n8n\data\database.sqlite`) for workflows and executions. For the pipeline, one folder per run with `brief.json` and `status.json` is enough, easy to open and easy to copy. Add a small SQLite file (`runs.db`, Python's built-in `sqlite3`, nothing to install, one `runs` table: id, created, topic, references, length_s, platform, ratio, width, height, stage, status, folder) when there are several videos at once and he wants a list or a status page, or when the later stages (research, script, voice, render) need to be resumed. Saving the brief as JSON now makes that move trivial. Offer to build it only if he says so.

## Standing rules for this session
- English replies only (Razz asked). Short and plain.
- Install and cache everything on E: (uv, pip, HF, temp already set by `E:\voice-lab\scripts\env.ps1`).
- Stop n8n before `n8n import:workflow`. Beware `cd` failing in a chained command: files land in `e:\coding\chathop`.
- Write Devanagari with the Write tool or Python, not shell echo.
- Do not play audio aloud. Do not upload anything.
- Memory notes exist: `voice-lab-cloning-test.md`, `video-automation-folder.md`. The prompt topic files are in `E:\video automation\prompts\` (INDEX.md).
