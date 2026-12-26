# Setup guide for an agent

This repo makes vertical Hindi history videos: an admin panel (`admin/`, :3000) drives an API (`api/`, :8000), which starts an n8n workflow that researches, writes, draws (`kit/`) and renders a film. Set it up in the order below. A step is finished when its **Done** line is true.

Target machine: Windows 11, PowerShell, an NVIDIA GPU with 8 GB VRAM. Run commands from the project folder unless a step says otherwise.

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

The database is a local SQLite file. `seed.py` writes to Cloudflare instead unless `VP_ADMIN_SQLITE` is set, so set it. Ask the person for an email and password; the built-in default must not be used.

```powershell
$env:VP_ADMIN_SQLITE = "$PWD\pipeline\tmp\admin-local.db"
New-Item -ItemType Directory -Force pipeline\tmp | Out-Null
api\.venv\Scripts\python.exe api\seed.py --email <email> --password <password>
```

**Done:** the output says the login was created.

## 6. Start

Three terminals:

```powershell
cd api; .\.venv\Scripts\python.exe run.py                                # API
cd admin; npm run build; npm run start -- --hostname 127.0.0.1           # panel
api\.venv\Scripts\python.exe api\social_host.py                          # upload worker, only with publishing (start-all.cmd starts it)
```

The panel is a production build: run `npm run build` again after changing it. Open it at `localhost:3000` (with `127.0.0.1` the publishing sign-in cookie does not match).

**Done:** the person signs in and the dashboard shows Docker and the research model as connected.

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
