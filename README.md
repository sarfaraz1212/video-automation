# Setup guide for an agent

This repo makes vertical Hindi history videos: an admin panel (`admin/`, :3000) drives an API (`api/`, :8000), which starts an n8n workflow that researches, writes, draws (`kit/`) and renders a film. Set it up in the order below. A step is finished when its **Done** line is true.

Target machine: Windows 11, PowerShell, an NVIDIA GPU with 8 GB VRAM. Run commands from the project folder unless a step says otherwise.

The panel has four Workspaces. Each one's Overview lists what it needs on this PC and what is missing; every Workspace can be opened either way.

## Only Oddly Satisfying videos

That Workspace turns one picture into a short film and needs no local model, Docker, n8n, Ollama or API key. On a new PC:

1. Install Node.js 22 or newer, Python 3.13 and ffmpeg: `winget install OpenJS.NodeJS.LTS Python.Python.3.13 Gyan.FFmpeg`, then open a new window.
2. `npm start` in the project folder. The first time it installs the packages (a few minutes), asks the person to type an email and a password for the panel, and builds the panel.
3. Open `localhost:3000`, choose **Oddly Satisfying** and press **New video**. The first film also downloads two fonts (0.9 MB).

The length is 15 to 90 seconds; the movement and the sound are worked out again to fit it. Up to 20 pictures can be added at once, with one style for all or one for each. Each picture becomes its own video; they are made one after another, also with the panel closed, and one that fails does not stop the rest. A video made while another is running waits in the same line.

Claude Code is optional there: without it, switch **Use Claude** off in the form and type the words. Check the renderer on its own with `python -X utf8 -m satisfying.video testcard --type popcorn` (12 seconds, no Claude).

The steps below are for the other Workspaces.

## Rules for the whole session

- A film run spends the person's paid Claude usage. Start one only when they ask; setup is complete without one. The webhook `/webhook/make-video` starts a real run, so test n8n by opening its editor.
- Run one Claude session at a time.
- The person types every password, sign-in and API key. Generate new secrets on this machine.
- Keep tools' caches and models on the project's drive (preflight enforces it).

## 0. Get from the owner

Git does not carry these. Ask for them first and carry on with what you can:

| Item | Goes to | Without it |
|---|---|---|
| Sound effects (`*.mp3`) | `kit/assets/sfx/` | films cannot be rendered with sound |
| Voice reference clip and `lines.json` | `..\voice-lab\elevenlabs-panj-pyare\` | no local voice; upload a take per video in the panel |
| Finished reference films | `..\coding\shorts-github\` | writer gets no old scripts as examples; everything else runs |

`..` means the folder beside the project folder.

## 1. Tools

Install what is missing: Git for Windows, Node 22 or newer, Python 3.13, ffmpeg (with ffprobe), Docker Desktop, Claude Code (the person signs in), rclone.

```powershell
npm ci --prefix kit
npm ci --prefix admin
node kit/node_modules/hyperframes/dist/cli.js browser ensure
python -m pip install faster-whisper edge-tts yt-dlp pymupdf pillow
python -m venv api\.venv
api\.venv\Scripts\python.exe -m pip install -r api\requirements.txt
```

## 2. Paths

`env.json` is shared and holds no machine paths. For a tool that is not on PATH, create `env.local.json` (ignored by git) with just that key, for example `{"ffmpeg": "D:/tools/ffmpeg/bin/ffmpeg.exe"}`.

**Done:** `python -I -X utf8 scripts/preflight.py` prints `preflight: all OK`.

## 3. Models

Start Docker Desktop, then:

```powershell
& "C:\Program Files\Git\bin\bash.exe" n8n/scripts/install_and_start.sh   # DRY_RUN=1 reports first; downloads many GB
ollama pull qwen3.5:9b                                                   # used by "Create with AI" and "Sync assets"
python -m pip install --target ..\hf-cache\cuda-libs nvidia-cublas-cu12 nvidia-cudnn-cu12   # Whisper is GPU only
```

The script prints one JSON object and always exits 0, so read its `ok` field.

**Done:** `ok` is true and `ollama list` shows `qwen3.5:9b`.

## 4. n8n

n8n lives outside the repo, in `\n8n` on the project's drive.

```powershell
$n8n = "$((Get-Location).Drive.Name):\n8n"; npm install n8n --prefix $n8n
$env:N8N_USER_FOLDER = "$n8n\data"; $env:NODES_EXCLUDE = '[]'        # both, or publishing fails on the Execute Command node
& "$n8n\node_modules\.bin\n8n.cmd" import:workflow --input=n8n\video-pipeline-admin.json
& "$n8n\node_modules\.bin\n8n.cmd" publish:workflow --id=vpAdminPipeline01
```

Import with n8n stopped. Start it afterwards with `n8n\start-n8n.cmd`.

**Done:** http://localhost:5678 shows the workflow "Video pipeline (admin)" as published.

## 5. Login and database

The database is a local SQLite file, `pipeline/tmp/admin-local.db`. `npm start` asks for a login when there is none; `npm run login` makes another one or a new password. The person types it.

**Done:** the output says the login was created.

## 6. Start

```powershell
npm start
```

It starts the API, the panel and whatever this PC has of Ollama, n8n, Docker with SearXNG and the upload worker. Something that is not here or fails is named and left out; the rest runs. Ctrl+C stops everything it started, so do not press it while a film is being made (an Oddly Satisfying film goes on by itself). Each service writes to `pipeline/tmp/logs/`. Double-clicking `start-all.cmd` does the same. VoiceStudio is an app: open it yourself.

The panel is a production build; `npm start` builds it again when its code has changed. `npm run dev` runs only the API and the panel, in development mode. Open the panel at `localhost:3000` (with `127.0.0.1` the publishing sign-in cookie does not match).

**Done:** the person signs in and the dashboard shows Docker as connected.

## Script only (no local model)

`"script_only": true` in `env.json` stops every history film after its script: no local voice, no Whisper, no film. Research uses Claude Opus at medium effort and never Ollama. A film whose voice is already cut and timed still goes on to its render, without the Whisper sync check. Set it to `false` and press Continue on a video to go on to its voice and film.

## 7. Verify

```powershell
python -I -X utf8 scripts/run_all_tests.py
api\.venv\Scripts\python.exe -I -X utf8 api\test_api.py
```

**Done:** `ALL GREEN` and `OK`. These failures are expected while a step 0 item is missing; report any other by name:

- No sound effects: about 30 tests fail with `missing sound file`.
- No reference films: one test each in `test_library.py`, `test_deliver_film.py` and `test_storyboard_check.py`.

## Optional: publishing to YouTube or Instagram

Copy `docs/social-publishing/env.example` to `api\.env` and follow `docs/social-publishing/PROVIDER_SETUP.md`. The person creates the Google or Meta app and enters its ids. The custom YouTube thumbnail needs a phone-verified channel.
