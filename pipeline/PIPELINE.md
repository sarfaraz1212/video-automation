# Video Pipeline — Design, Prerequisites and Build Plan

One topic in → one finished 9:16 Hindi history explainer out, made almost entirely on a local PC.

This document is the **single source of truth** for the pipeline. It has two readers:

- **The human builder** — sections 1–5 (what was chosen, what to install, the order to build it).
- **The AI model running or building the pipeline (Claude Code)** — sections 6–9 (what each step does, its inputs, outputs and completion criteria, the file contracts, and the operating rules). If you are the model, read sections 6–9 before touching any step.

---

## 1. Goal and target format

**Input:** a topic (e.g. "Hari Singh Nalwa").
**Output:** `final.mp4` — vertical 1080×1920, roughly 2:30–3:00, Hindi narration, ready to post on Instagram Reels / YouTube Shorts.

**Reference format** (studied from a Sikh-history reel): a flat 2D vector cartoon told as a sequence of story beats.

| Element | What it looks like |
|---|---|
| Art style | Thick dark outlines, flat colours, warm sunset palettes (orange, maroon, purple dusk) |
| Characters | Recurring, identical across scenes; simple puppet motion — blink, sword raise, gesture, head tilt, mouth movement |
| Scene types | (1) character in front of light-ray backdrop, (2) silhouette against night sky / moon, (3) animated map — routes drawing in, battle markers, city labels, count-up numbers ("20+"), (4) armies built from one repeated soldier, (5) torch-lit interior with two characters talking |
| Text | Hindi (Devanagari) section titles, e.g. "घेराबंदी", "आख़िरी हुक्म"; Hindi place names on maps |
| Ending | Strong final beat; caption ends with "Watch till the end" style hook |

**Our own designs:** the reference sets the *format and pacing*. Every character design, palette and illustration in this pipeline is original to this channel.

---

## 2. What was chosen for what

### 2.1 Decisions

| Job | Choice | Why |
|---|---|---|
| Running the steps in order | **n8n workflow "Video pipeline"** (`~/video-pipeline/n8n/video-pipeline.json`), code embedded in its nodes; a Python orchestrator `make_video.py` for the video steps later | Step order is fixed; code is more reliable than an AI orchestrator |
| Setup, installs, starting services | **Same n8n workflow**: checks → disk space check → Install & start, with a live progress page | One click; reuses everything that exists |
| Model runtimes | **Docker**: `vp-ml:local` (Python, PyTorch, transformers, WhisperX) and `ollama/ollama` as container `vp-ollama` on **:11435** | No Python environments to manage; GPU via NVIDIA Container Toolkit |
| Where model files live | **On the PC** in `~/video-pipeline/models` (mounted into the runtimes) | Deleting a container never deletes a model; never downloaded twice |
| Triggers, approval, notifications | **n8n** (local, npm install) | Forms and Wait nodes for approval; Telegram later |
| Trigger (later) | **Telegram** via n8n + Cloudflare Tunnel | Needs a public HTTPS URL for the webhook |
| Web search | **SearXNG** (self-hosted, Docker) | Free, no API key |
| YouTube search + transcripts | **yt-dlp** | Free, no key |
| Page text extraction | **trafilatura**; **Playwright** for JavaScript-heavy pages | Clean main text |
| Picking relevant research | **Qwen3-Embedding-0.6B** → **Qwen3-Reranker-0.6B**, run in `vp-ml` | Cuts hundreds of chunks to the best ~15 |
| Condensing research, titles, tags | **Qwen3.5-9B** (Q4_K_M) via **Ollama in Docker** (`vp-ollama`, :11435) | Best local LLM that fits 8 GB VRAM |
| Angle + script + scene list | **Claude Code** (`claude -p`) | Hardest creative step |
| Voice | **ElevenLabs website, driven by Claude in Chrome** (`claude --chrome -p`) | User's decision |
| Pronunciation + word timing check | **WhisperX** (Whisper large-v3 + Hindi wav2vec2 alignment), run in `vp-ml` | Supports Hindi |
| Video engine | **HyperFrames** (HTML/SVG + GSAP → MP4), in toolbox container `vp-hyperframes` (:3002) | CLI rendering, ~450 ready-made blocks (`npx hyperframes catalog` / `add`) |
| Characters | **Layered SVG puppets** in a reusable library, built by Claude | Image models cannot keep characters consistent or animate parts |
| Backgrounds | **SVG written by Claude**; image model only for detailed scenes | Flat style = simple shapes |
| Detailed images (optional) | **FLUX.2 klein 4B** or **Z-Image-Turbo** via **ComfyUI** | Fit 8 GB, Apache 2.0 |
| Maps | **SVG map kit**: route draw-in, markers, counters | Reused every history video |
| Music (optional) | **ACE-Step 1.5** | MIT per model card; commercial use allowed |
| Sound effects (optional) | **Stable Audio Open Small** | Check Stability licence before monetising |
| Icons | **Lucide / Iconify** | Free, clean |
| Hindi font | **Mukta** or **Noto Sans Devanagari** | Devanagari support |
| Automatic QA | **ffmpeg** (black/freeze/silence detect) + **HyperFrames lint + frame check** | Free |
| Final visual judgment | **Claude**, flagged frames only | Small Claude cost |
| Approval | **Human**, via n8n Wait node → `claude --resume` | Human check before final render |
| X/Twitter research (optional) | **Grok** | Small key limit — use sparingly |

### 2.2 Where Claude is used (and only here)

1. Step 2 — angle, script, scene list.
2. Step 3 — driving ElevenLabs in Chrome.
3. Step 5 — building missing library assets and composing the video.
4. Step 6 — judging and fixing flagged frames.
5. Step 7 — applying the human's revision notes.

Everything else runs in local code or local models.

### 2.3 Dropped options (and why)

| Dropped | Reason |
|---|---|
| Parakeet TDT 0.6B v3 | No Hindi support |
| Local TTS (Kokoro, Chatterbox, Qwen3-TTS) | Voice stays on ElevenLabs |
| AI video generators (Wan 2.2, LTX) | Not needed for flat cartoon style |
| RMBG-2.0 background removal | CC BY-NC (non-commercial) |
| Local LLM as orchestrator | Unreliable over long multi-step runs |
| 12–14B models squeezed to 2–3 bit | Quality loss, no VRAM left for other tools |
| OpenMotion (Studio, MCP, skill, cloud generators), GitHub repo `nexu-io/openmotion` | Not needed: the films are built with HyperFrames alone. Dropping it removes the only cloned repo and a ~6 GB Docker stack |
| HyperFrames skills pack, GitHub repo `heygen-com/hyperframes` (`npx skills add`) | Not needed: the HyperFrames CLI itself comes from npm, and the pipeline's own skills (section 4) carry what the films need |
| Python virtual environments (`.venv-rank`, `.venv-whisper`) | Replaced by the `vp-ml` Docker image |
| Ollama installed on the PC for the pipeline | Replaced by the `vp-ollama` container (the PC's own Ollama on :11434 is left untouched) |

---

## 3. Prerequisites

### 3.1 Hardware

| Item | Minimum | Notes |
|---|---|---|
| GPU | NVIDIA RTX 4060, **8 GB VRAM** | Only one model loaded at a time |
| System RAM | 16 GB (32 GB comfortable) | |
| Free disk | ~35 GB | First install peaks at ~30 GB (images ~13 GB + models ~13 GB + build cache, cleared after each build); ~26 GB stays. The **Check disk space** node verifies this before anything downloads |
| OS | Linux (the pipeline PC) | Windows works with path changes |

### 3.2 Accounts

| Account | Needed for | Notes |
|---|---|---|
| Claude subscription, logged in to Claude Code in the terminal | Steps 2, 3, 5, 6, 7 | No API key; usage limits apply — Max plan recommended for daily videos |
| Claude in Chrome extension, connected in **one** browser only | Step 3 | Two connected browsers trigger a "which browser?" prompt that stalls unattended runs |
| ElevenLabs | Step 3 | Plan with enough characters per month; Hindi voice chosen and set as default |
| Grok (optional) | X/Twitter research | Small limit |

### 3.3 Software

| Software | Version | Install |
|---|---|---|
| NVIDIA driver | Supports CUDA 12.x | `nvidia-smi` to check |
| Node.js | **22.19+** (HyperFrames requirement) | `nvm install 22` |
| Python | 3.10–3.12 | system package manager (only runs the workflow's own check/progress scripts; ML code runs in Docker) |
| ffmpeg / ffprobe | recent | `sudo apt install ffmpeg` |
| git | any | `sudo apt install git` |
| Docker + Compose v2 | any | docs.docker.com (SearXNG, HyperFrames, model runtimes) |
| NVIDIA Container Toolkit | current | lets Docker use the GPU: `sudo apt-get install -y nvidia-container-toolkit && sudo nvidia-ctk runtime configure --runtime=docker && sudo systemctl restart docker` (add NVIDIA's apt repo first) |
| Google Chrome | current | with Claude in Chrome extension |
| Claude Code | current | already installed and logged in |
| Ollama | — | **not needed on the PC**: runs in Docker as `vp-ollama` (installed by the workflow) |
| n8n | 2.x (npm) | `nvm install 22 && nvm use 22 && npm install -g n8n`; start with the Desktop **n8n** icon (`~/n8n-start.sh`, sets `NODES_EXCLUDE="[]"`) |
| HyperFrames | current | `npx hyperframes …` (no global install needed) |
| ComfyUI (optional) | current | only if image generation is used |

### 3.4 Local models

**Core — downloaded automatically by the workflow into `~/video-pipeline/models`:**

| # | Model | Job | Download | Runs in |
|---|---|---|---|---|
| 1 | Qwen3.5-9B Q4_K_M (`hf.co/bartowski/Qwen_Qwen3.5-9B-GGUF:Q4_K_M`) | Condense research, metadata, first-pass frame look | ~6.2 GB | `vp-ollama` |
| 2 | Qwen3-Embedding-0.6B | Embedding filter | ~1.2 GB | `vp-ml` |
| 3 | Qwen3-Reranker-0.6B | Precise rerank | ~1.2 GB | `vp-ml` |
| 4 | Whisper large-v3 (`Systran/faster-whisper-large-v3`) | Hindi transcript + word timings | ~3.1 GB | `vp-ml` |
| 5 | Hindi alignment (`theainerd/Wav2Vec2-large-xlsr-hindi`) | WhisperX word alignment | ~1.3 GB | `vp-ml` |

All five are public on Hugging Face: no login. The checker's **Access & logins** group confirms this before the install starts.

**Optional (add only when a video needs them):**

| # | Model | Job | Free alternative |
|---|---|---|---|
| 5 | FLUX.2 klein 4B **or** Z-Image-Turbo (GGUF) | Detailed backgrounds | Claude-written SVG |
| 6 | ACE-Step 1.5 | Background music | Royalty-free music library |
| 7 | Stable Audio Open Small | Sound effects | Free SFX libraries (check licences) |

Optional models are **not** downloaded automatically. Stable Audio Open Small is gated: accept its licence and log in to Hugging Face **before** adding it to the install, so the unattended install never stops at a login.

### 3.5 Model runtimes (Docker) — installed by the workflow

| Runtime | What's inside | How it's used |
|---|---|---|
| `vp-ml:local` (built once from `~/video-pipeline/docker/ml.Dockerfile`) | Python 3.11, PyTorch (CUDA), transformers ≥ 4.51, sentence-transformers, WhisperX, huggingface_hub, trafilatura, yt-dlp | `docker run --rm --gpus all -v ~/video-pipeline/models/hf:/models/hf -v ~/video-pipeline:/work vp-ml:local python ...` |
| `vp-ollama` (image `ollama/ollama:latest`) | Ollama server, `OLLAMA_KEEP_ALIVE=0` (frees GPU memory after each call) | HTTP API at `http://127.0.0.1:11435` |

Model files are mounted from `~/video-pipeline/models` (`hf/` and `ollama/`), never stored inside an image.

### 3.6 Services

```bash
# SearXNG
mkdir -p ~/searxng
docker run -d --name searxng -p 8080:8080 -v ~/searxng:/etc/searxng searxng/searxng
# edit ~/searxng/settings.yml:
#   search:
#     formats: [html, json]
#   server:
#     limiter: false
docker restart searxng
curl "http://localhost:8080/search?q=test&format=json"   # must return JSON, not 403

# n8n: double-click the Desktop "n8n" icon (starts it with the Execute Command node enabled)
# then import ~/video-pipeline/n8n/video-pipeline.json  (⋯ → Import from File)

# HyperFrames, model runtimes and models: installed by the n8n workflow (section 3.7)
```

### 3.7 Prerequisite check + install: the n8n workflow "Video pipeline"

```
Start → Run checks → If ready? ──false─► Dashboard → Open dashboard (Chrome)
                        │true
                        ▼
              Check disk space → If enough space? ──false─► Space report → Open space report (Chrome)
                                        │true
                                        ▼
                         Install & start → Install status   (live progress page opens in Chrome)
```

| Node | What it does |
|---|---|
| **Run checks** | ~45 checks in groups: System, Tools, Services, Model runtimes & repo images, Models, Access & logins, Claude, Project, By hand. Status per item: **Have / Failing / Needs attention / Will be installed / Optional / Check by hand**. Only **Failing** blocks. |
| **Dashboard** | Opens when something fails: every item, its fix with **Copy fix**, **Copy for LLM**, and **Copy setup checklist for LLM** (turns any LLM into a step-by-step setup guide with a ticking checklist) |
| **Access & logins** (inside Run checks) | Confirms every download source (Docker Hub, PyPI, each Hugging Face model) works **without a login**, so the unattended install is never interrupted |
| **Check disk space** | Sums what is still missing + build-cache peak + 3 GB margin vs free disk; opens a Space report if it doesn't fit |
| **Install & start** | Installs only what's missing, then starts everything: ML image → Ollama image + `vp-ollama` → 5 models → HyperFrames container. Progress page: overall bar + ETA, per-model bytes/speed/ETA, live log |

**Strict reuse (hard requirement):** an image that exists is never rebuilt or re-downloaded; a model that exists is never downloaded again (partial downloads resume); running containers are left alone, stopped ones started, missing ones created once. Build cache is cleared right after each build. **Install status** reports `created_this_run` and `downloaded_this_run_gb` — both 0 on every run after the first.

**Still by hand:** NVIDIA driver + Container Toolkit, Docker, Chrome + Claude in Chrome (one browser connected), Claude Code login, SearXNG, ElevenLabs login + Hindi voice, Chrome download folder (`~/video-pipeline/downloads`, "Ask where to save" off).

Code lives in `~/video-pipeline/scripts/` (`check_prereqs.py`, `space_check.py`, `install_and_start.sh`, `progress_page.py`); the workflow JSON embeds copies. Logs: `~/video-pipeline/logs/`.

---

## 4. Project layout

```
~/video-pipeline/
├─ PIPELINE.md                 this document
├─ CLAUDE.md                   short pointer to this document + operating rules (section 9)
├─ make_video.py               orchestrator for the video steps (Phase 3)
├─ n8n/video-pipeline.json     the n8n workflow (checks → disk space → install & start)
├─ models/                     ALL model files (hf/ for Hugging Face, ollama/ for Ollama), mounted into Docker
├─ docker/                     ml.Dockerfile, hyperframes.Dockerfile
├─ logs/                       start-services.log, progress.html, prereq-report.html, space-report.html, step-history.json
├─ .claude/skills/
│  ├─ scriptwriter/            step 2
│  ├─ elevenlabs-voice/        step 3
│  ├─ scene-builder/           step 5
│  ├─ asset-builder/           step 5 (new characters/backgrounds/maps)
│  └─ video-qa/                step 6
├─ style/
│  └─ frame.md                 style bible: palette hex codes, outline width, proportions, fonts, motion rules
├─ library/
│  ├─ characters/<id>/         character.svg, rig.json, preview.mp4, notes.md
│  ├─ backgrounds/             <id>.svg (+ layers for parallax)
│  ├─ maps/                    <id>.svg + cities.json
│  ├─ props/                   swords, shields, flags, torches
│  └─ fonts/                   Mukta / Noto Sans Devanagari
├─ scripts/
│  ├─ check_prereqs.py         prerequisite checks + dashboard (embedded in the workflow)
│  ├─ space_check.py           disk space check + install plan (embedded)
│  ├─ install_and_start.sh     installs runtimes/models/images, starts services (embedded)
│  ├─ progress_page.py         live progress page (embedded)
│  ├─ research.py              step 1
│  ├─ rank.py                  step 1c
│  ├─ check_audio.py           step 4
│  ├─ join_audio.sh            step 3 tail
│  └─ qa.sh                    step 6a
├─ downloads/                  Chrome download folder
└─ runs/<YYYY-MM-DD>-<slug>/   one folder per video (section 7)
```

---

## 5. Plan of attack

Build in phases. **Each phase has a done-criterion; the next phase starts only when it is met.** Do everything by hand in interactive Claude Code first, then automate.

### Phase 0 — Install
Install the by-hand items in section 3, then run the n8n workflow (3.7) until it ends at **Install status** with `"ok": true`.
**Done when:** a second run finishes in seconds with `created_this_run` 0/0 and `downloaded_this_run_gb` 0.

### Phase 1 — Lock the style (one 15-second test)
Interactive Claude Code session in `~/video-pipeline`.
1. Write `style/frame.md` — palette (hex), 4px dark outlines, rounded proportions, light-ray backdrops, Mukta Bold for Devanagari titles, motion rules (easing, timing).
2. Build the first character puppet in `library/characters/<id>/` (rig spec in 7.4) with a 5-second preview of every motion.
3. Build one background, one map scene (route draw-in + marker + counter), one Hindi section title.
4. Generate one short Hindi line in ElevenLabs, sync mouth movement to it, render 15 seconds.

**Done when:** you would post that 15-second clip as-is.

### Phase 2 — One full video by hand
Pick a topic. Run all seven steps of section 6 manually in an interactive session. Keep a notes file of every correction you make.
Turn the notes into the stage skills: `scriptwriter`, `elevenlabs-voice`, `scene-builder`, `asset-builder`, `video-qa`.

**Done when:** a full video is finished and every correction is captured in a skill.

### Phase 3 — Automate step by step
Write each step as a script/command that runs alone (table in 6.0). Test each in isolation on the Phase 2 topic. Then write `make_video.py` to chain them with `state.json`.

**Done when:** `python make_video.py "new topic" --until draft` produces a draft with no human input.

### Phase 4 — n8n
```
Form Trigger (topic)
 → Execute Command: python make_video.py "<topic>" --until draft
 → Wait node (form: Approve / Revision notes)
     ├─ Revise  → Execute Command: python make_video.py --run <id> --revise "<notes>" → back to Wait
     └─ Approve → Execute Command: python make_video.py --run <id> --render
 → notify (later: Telegram)
```
**Done when:** a video goes from form submission to `final.mp4` with only the approval click.

### Phase 5 — Later
Telegram trigger + approval buttons (Cloudflare Tunnel), auto-upload to YouTube/Instagram, topic queue from a Sheet.

### Rules of thumb
- Library first: videos 1–3 are expensive; by video 10 most characters, backgrounds and maps exist.
- Interactive Claude for design, `claude -p` for production.
- Drafts at 540×960, final at 1080×1920.

---

## 6. The pipeline, step by step

> **For the model:** each step lists its purpose, inputs, outputs, tools, procedure, completion criterion and failure handling. A step is finished only when its completion criterion is met. Write every output into the run folder `runs/<id>/` and update `state.json` (7.1) when the step completes.

### 6.0 Overview

| Step | Name | Done by | Command |
|---|---|---|---|
| 1 | Research | code + local models | `docker run --rm --gpus all -v ~/video-pipeline:/work -v ~/video-pipeline/models/hf:/models/hf vp-ml:local python scripts/research.py "<topic>" runs/<id>` |
| 2 | Script | **Claude** | `claude -p "/scriptwriter runs/<id>" --output-format json` |
| 3 | Voice | **Claude in Chrome** | `claude --chrome -p "/elevenlabs-voice runs/<id>" --output-format json` |
| 4 | Audio check | local model + code | `docker run --rm --gpus all -v ~/video-pipeline:/work -v ~/video-pipeline/models/hf:/models/hf vp-ml:local python scripts/check_audio.py runs/<id>` |
| 5 | Assets + build | **Claude** + HyperFrames | `claude -p "/scene-builder runs/<id>" --output-format json` |
| 6 | QA | code + local model + **Claude** | `bash scripts/qa.sh runs/<id>` then `claude -p "/video-qa runs/<id>"` if flagged |
| 7 | Review + render | **human** + Claude | n8n Wait node → `claude --resume <session> -p "<notes>"` → `npx hyperframes render` |

GPU order within a run (one model at a time):
`Embedding → Reranker → Qwen3.5-9B → (Claude) → (ElevenLabs) → Whisper → (optional image/music) → HyperFrames render`

---

### Step 1 — Research

**Purpose:** turn a bare topic into compact, sourced notes so Claude reads ~2–4k words of facts instead of hours of transcripts.

**Inputs:** topic string.

**Outputs:**
- `research/sources.json` — every URL/video found, with title and type
- `research/raw/` — extracted text and transcripts, one file per source
- `research/chunks.json` — list of `{id, source_id, text}`, 300–500 words each
- `research/top_chunks.json` — the ~15 best chunks
- `research/notes.md` — condensed notes, every fact tagged with its source id

**Procedure:**
1. **Search** — query SearXNG (`/search?q=…&format=json`) with 3–5 query variants (English + Hindi, e.g. "<topic> history", "<topic> battles", "<topic> इतिहास"). 10–20 searches maximum per topic.
2. **YouTube** — `yt-dlp "ytsearch15:<topic>"` for candidates, then `yt-dlp --write-auto-subs --sub-langs "hi,en" --skip-download` for transcripts.
3. **Extract** — trafilatura for each web URL; Playwright fallback for pages that return empty text.
4. **Chunk** — split all text into 300–500-word chunks along paragraph boundaries.
5. **Rank** — `scripts/rank.py`: embedding filter to top 50, reranker to top 15. Unload each model after use.
6. **Condense** — Qwen3.5-9B via `vp-ollama` at `http://127.0.0.1:11435` (`keep_alive: 0`) turns the top chunks into `notes.md`: key facts, dates, names, numbers, vivid anecdotes, conflicting claims flagged, each line tagged `[S3]` etc.

**Completion criterion:** `notes.md` exists, every fact line carries a source tag, and it covers at least 8 distinct sources.

**Failure handling:** SearXNG blocked or empty → retry with other engines enabled, then continue with YouTube sources only and note it in `state.json`. Fewer than 8 sources → proceed, but mark `research.thin = true` so step 2 is cautious with claims.

---

### Step 2 — Script (Claude)

**Purpose:** pick the most gripping angle and write a Hindi narration plus a scene list that step 5 can build without guessing.

**Inputs:** `research/notes.md`, `style/frame.md`, list of existing library assets (`library/**`).

**Outputs:**
- `script.md` — Hindi narration, split into numbered sections
- `scenes.json` — scene list (schema 7.2), one entry per beat, each with its narration line
- `pronunciations.json` — names/places with phonetic respellings (schema 7.3)
- `meta.json` — title, description, hashtags (generated afterwards by Qwen3.5-9B from `script.md`)

**Procedure (skill `scriptwriter`):**
1. Read `notes.md`. Choose one angle — the single story thread with the strongest hook and payoff.
2. Write the script: hook in the first 3 seconds, 2:30–3:00 spoken length (~380–450 Hindi words), rising stakes, a final beat that pays off the hook, closing line that rewards watching till the end.
3. Use only facts present in `notes.md`. Where sources conflict, use the safer claim.
4. Break into scenes; for each choose a scene type from the five in section 1, the characters, background, map beats and section title.
5. Prefer assets that already exist in `library/`; list any missing asset in `scenes.json` with `"new": true`.
6. Write `pronunciations.json` for every proper noun.

**Completion criterion:** every sentence of `script.md` appears in exactly one scene's `line`; every scene validates against schema 7.2; every proper noun in the script has an entry in `pronunciations.json`.

**Failure handling:** `research.thin = true` → shorter script (~2:00) built on the best-sourced facts only.

---

### Step 3 — Voice (Claude in Chrome → ElevenLabs)

**Purpose:** produce the Hindi narration audio from the ElevenLabs website.

**Inputs:** `script.md` (sections), `pronunciations.json`, optionally `audio_report.json` from step 4 (lines to redo).

**Outputs:** `voice/part-NN.mp3` (one per script section), `voice.mp3` (joined).

**Procedure (skill `elevenlabs-voice`):**
1. Open the ElevenLabs text-to-speech page in the connected Chrome. Confirm the default Hindi voice and model are selected.
2. For each script section: fill the text box using `find` / `form_input` (or JavaScript), click generate, download, move the file from `downloads/` to `voice/part-NN.mp3`.
3. Work from the page structure (`read_page`, `find`); take a screenshot only to confirm a result.
4. On a redo request from step 4: regenerate only the listed sections, applying the respellings from `pronunciations.json`.
5. `scripts/join_audio.sh` joins parts into `voice.mp3` with ffmpeg.

**Completion criterion:** one mp3 per script section exists, each longer than 1 second, and `voice.mp3` duration is within ±15% of the expected spoken length.

**Failure handling — stop and report, then exit:** login page, CAPTCHA, out-of-credits message, unknown dialog, or a browser-selection prompt. These need the human; the orchestrator notifies via n8n. Credentials and CAPTCHAs are always left to the human.

---

### Step 4 — Audio check (WhisperX)

**Purpose:** confirm the audio says what the script says, catch mispronounced names, and produce word timings for animation and captions.

**Inputs:** `voice/part-NN.mp3`, `script.md`, `pronunciations.json`.

**Outputs:**
- `audio/transcript.json` — WhisperX output (language `hi`)
- `audio/timings.json` — word-level `{word, start, end, section}`
- `audio/audio_report.json` — per section: match score, missing/extra words, suspect proper nouns, verdict `ok` / `redo`

**Procedure:**
1. Transcribe each part with WhisperX, language forced to Hindi, with word alignment.
2. Normalise both texts (punctuation, nukta variants, numerals) and diff transcript vs script per section.
3. Mark a section `redo` when its word match is below the threshold (start at 90%, tune in Phase 2) or any `pronunciations.json` entry is missing from the transcript.
4. Concatenate word timings with each part's offset into `timings.json`.

**Completion criterion:** every section has a verdict; `timings.json` covers the full `voice.mp3` duration.

**Failure handling:** sections marked `redo` go back to step 3 (redo mode). Maximum 2 redo rounds; after that, keep the best take and flag the section for human review in step 7.

> Whisper can mishear correct audio. Treat a `redo` on a proper noun as "likely wrong", and let the human confirm at step 7 if it persists after 2 rounds.

---

### Step 5 — Assets and build (Claude + HyperFrames)

**Purpose:** turn `scenes.json` + `voice.mp3` + `timings.json` into a HyperFrames composition and a draft render.

**Inputs:** `scenes.json`, `voice.mp3`, `audio/timings.json`, `style/frame.md`, `library/**`.

**Outputs:**
- new library assets (if any) in `library/…`, each with a preview
- `video/` — the HyperFrames project for this run
- `draft.mp4` — 540×960

**Procedure:**
1. **Asset check** — list every asset `scenes.json` references; split into "exists" and "missing".
2. **Build missing assets** (skill `asset-builder`) — characters as layered SVG puppets (rig spec 7.4), backgrounds as SVG (image model via ComfyUI only for detailed scenes), maps as SVG + `cities.json`. Each new asset follows `style/frame.md` and gets a short preview render. New assets go into `library/` so later videos reuse them.
3. **Compose** (skill `scene-builder`; ready-made HyperFrames blocks via `npx hyperframes catalog` and `npx hyperframes add`):
   - one clip per scene, timed from `timings.json` (scene starts at its first word, ends at the next scene's first word)
   - mouth movement driven by word timings; blinks and idle breathing on every visible character
   - section titles in Mukta/Noto Devanagari
   - map beats: routes draw in on the word that names the destination; counters count up on the number word
   - audio: `voice.mp3` as main track; music (if any) ducked under narration
4. **Lint** — run the HyperFrames linter (`npx hyperframes --help` lists the exact command) and fix every error.
5. **Draft render** at 540×960.

**Completion criterion:** linter reports zero errors, `draft.mp4` exists, and its duration matches `voice.mp3` within 0.5 seconds.

**Failure handling:** render failure → read the CLI's JSON error output, fix, re-render (max 3 attempts), then stop and report.

---

### Step 6 — QA

**Purpose:** catch broken frames before a human sees the draft, while spending as little Claude as possible.

**Inputs:** `draft.mp4`, `video/`, `scenes.json`.

**Outputs:** `qa/report.json` (issues with timestamps), `qa/frames/` (sampled frames and 4×4 grids), fixed `video/` and re-rendered `draft.mp4` if needed.

**Procedure:**
1. **Automatic checks** (`scripts/qa.sh`):
   - `ffmpeg -vf blackdetect` — black frames
   - `ffmpeg -vf freezedetect` — frozen video longer than 2 seconds
   - `ffmpeg -af silencedetect` — silence longer than 1.5 seconds
   - HyperFrames frame check / text-overflow check in the page before rendering
2. **Sample frames** — every scene boundary + 1 per second; tile into 4×4 grids.
3. **Local first look** — Qwen3.5-9B (vision) reviews each grid and flags suspicious frames: overlapping elements, cut-off text, empty scenes, characters off-screen, wrong-language text.
4. **Claude on flagged items only** (skill `video-qa`) — inspect flagged frames, fix the composition, re-render the affected range.

**Completion criterion:** `qa/report.json` shows zero open issues, or the run has done 3 fix rounds.

**Failure handling:** issues still open after 3 rounds are listed in the report for the human at step 7.

---

### Step 7 — Human review and final render

**Purpose:** a human approves or requests changes; then the final high-quality render.

**Inputs:** `draft.mp4`, `qa/report.json`, `audio/audio_report.json` (unresolved items).

**Outputs:** `final.mp4` (1080×1920), `meta.json` finalised.

**Procedure:**
1. n8n Wait node shows the draft plus any open QA/audio issues; the human chooses **Approve** or writes revision notes.
2. **Revise** → `claude --resume <build_session_id> -p "<notes>"` applies the changes, then steps 5.4–6 re-run, and the loop returns to the Wait node.
3. **Approve** → `npx hyperframes render` at 1080×1920 → `final.mp4`.

**Completion criterion:** `final.mp4` exists at 1080×1920, its duration matches the approved draft, and `state.json` marks the run `done`.

---

## 7. File contracts

### 7.1 `runs/<id>/state.json`

```json
{
  "id": "2026-12-01-hari-singh-nalwa",
  "topic": "Hari Singh Nalwa",
  "steps_done": ["research", "script"],
  "sessions": { "script": "<claude session id>", "build": "<claude session id>" },
  "flags": { "research_thin": false },
  "redo_rounds": { "audio": 0, "qa": 0 },
  "open_issues": [],
  "status": "in_progress"
}
```
The orchestrator skips any step listed in `steps_done`, so a crashed run resumes where it stopped.

### 7.2 `scenes.json`

```json
[
  {
    "id": 1,
    "type": "character",
    "characters": ["general-1"],
    "background": "desert-pass",
    "title": "हरि सिंह नलुआ",
    "motions": ["raise_sword", "blink"],
    "line": "<exact narration sentence(s) for this scene>",
    "new": false
  },
  {
    "id": 2,
    "type": "map",
    "map": "punjab-1830",
    "route": ["lahore", "attock", "peshawar"],
    "markers": ["attock", "multan", "kashmir"],
    "counter": "20+",
    "line": "…",
    "new": false
  },
  {
    "id": 3,
    "type": "silhouette",
    "background": "night-village",
    "title": null,
    "line": "…",
    "new": true
  }
]
```
`type` ∈ `character | silhouette | map | army | interior`. `new: true` marks scenes needing at least one asset not yet in `library/`.

### 7.3 `pronunciations.json`

```json
{
  "Jamrud":   { "hi": "जमरूद",  "respell": "जम-रूद" },
  "Attock":   { "hi": "अटक",    "respell": "अ-टक" },
  "Nalwa":    { "hi": "नलुआ",   "respell": "नल-वा" }
}
```
`hi` is the spelling used in the script; `respell` is what step 3 sends to ElevenLabs on a redo.

### 7.4 Character rig — `library/characters/<id>/rig.json`

```json
{
  "id": "general-1",
  "svg": "character.svg",
  "parts": {
    "head":  { "selector": "#head",  "origin": "50% 90%" },
    "eye-l": { "selector": "#eye-l" },
    "eye-r": { "selector": "#eye-r" },
    "mouth": { "selector": "#mouth", "states": ["closed", "open-small", "open-wide"] },
    "arm-l": { "selector": "#arm-l", "origin": "20% 10%" },
    "arm-r": { "selector": "#arm-r", "origin": "80% 10%" },
    "sword": { "selector": "#sword", "parent": "arm-r" },
    "body":  { "selector": "#body" }
  },
  "motions": ["blink", "talk", "raise_sword", "gesture", "idle_breathe", "head_tilt"]
}
```
Every part is its own SVG group with an id; pivot points (`origin`) are set so GSAP rotations look natural.

---

## 8. Licences

| Component | Licence | Commercial use |
|---|---|---|
| HyperFrames | Apache 2.0 | Yes |
| Qwen3.5-9B, Qwen3-Embedding, Qwen3-Reranker | Apache 2.0 | Yes |
| FLUX.2 klein 4B | Apache 2.0 | Yes |
| Z-Image-Turbo | check base repo | Verify |
| ACE-Step 1.5 | MIT (per model card) | Yes per card |
| Stable Audio Open Small | Stability Community Licence | Needs Stability licence — verify |
| Whisper / WhisperX | MIT / BSD | Yes |
| ElevenLabs output | per your ElevenLabs plan | Check plan terms |
| Lucide icons | ISC | Yes |
| Mukta / Noto Sans Devanagari | OFL | Yes |

Verify each licence on its repository before monetising.

---

## 9. Operating rules for the model

These hold in every step.

1. **Claude budget.** Claude works on steps 2, 3, 5, 6 (flagged items) and 7 (revisions). Every other step runs as code or a local model. When a task can be done by a script, write or run the script.
2. **One GPU model at a time.** Unload after each use: `vp-ollama` runs with `OLLAMA_KEEP_ALIVE=0`, `vp-ml` containers are `--rm` (memory freed when they exit), ComfyUI `/free`. Check `nvidia-smi` before loading a model if a previous step crashed.
3. **Library first.** Before building any asset, search `library/` for one that fits. Every new asset goes into `library/` with a preview so it is reused next time.
4. **Style bible is law.** Every visual follows `style/frame.md`. Original designs only.
5. **Facts come from notes.** Script claims must trace to a source tag in `research/notes.md`.
6. **Human-only actions.** Logins, passwords, CAPTCHAs, payments and publishing are done by the human. On meeting one, stop the step and report.
7. **Bounded loops.** Audio redo max 2 rounds, render retries max 3, QA fix rounds max 3. When a bound is hit, record open issues in `state.json` and hand over to step 7.
8. **Environment over memory.** For exact CLI flags (HyperFrames, WhisperX, yt-dlp), run `--help` rather than relying on this document.
9. **Record state.** Update `state.json` at the end of every step, including Claude session ids for later `--resume`.

---

## 10. Items to verify during Phase 0–1

| Item | Why it is uncertain |
|---|---|
| `claude --chrome -p` runs headless and reaches the extension | Not yet tested on the pipeline PC |
| WhisperX Hindi word alignment quality | Hindi alignment model quality unknown on ElevenLabs audio |
| ACE-Step 1.5 fits 8 GB VRAM | Only RTX 3090 figures published |
| HyperFrames lint / frame-check command names | Read from `npx hyperframes --help` |
| ElevenLabs per-generation character limit on your plan | Decides section length in step 3 |
| Qwen3.5-9B summary quality on Hindi + English sources | No independent benchmark; test on real transcripts |
| Reranker prompt format after `transformers` updates | Follows the Qwen model card |
| `vp-ml` build: WhisperX + transformers ≥ 4.51 in one image | Not built yet; if pip reports a conflict, split into two images on the same base |
| GPU inside Docker on the RTX 4060 PC | Needs the NVIDIA Container Toolkit; the checker verifies Docker has the `nvidia` runtime |
| First full Install & start on the RTX 4060 PC | Only dry-run + tiny real downloads tested so far; check `created_this_run` is 0/0 on the second run |
