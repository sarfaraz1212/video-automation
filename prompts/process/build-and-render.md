# Build, check, render, deliver: the production pipeline and its traps

For every new film. Everything lives in `E:\video automation`; `env.json` holds the tool paths (node, ffmpeg, python, chrome, hyperframes, rclone).

## 1. Where things are
| Part | Where | Does |
|---|---|---|
| Kit | `kit\` | `build.mjs` (scenes to a project, with every check), `stills.mjs`, `checks\`, `blocks.json`, `tools\` (word times, फ़तेह splice, pauses, shim) |
| Plan | `scripts\storyboard.py` | the shot plan from script and research, checked |
| Scenes | `scripts\scene_agent.py` | one writer per scene: write, build, look, fix (3 rounds), then the whole film |
| Finish | `scripts\make_film.py`, `scripts\self_review.py` | render, level, sync check, contact sheets, every ledger rule judged |
| Notes and delivery | `scripts\where.py`, `note.py`, `deliver_film.py` | a time to the shot; a note to a rule and a red test; upload on Razz's go |
| One command per video | `n8n\scripts\video_agent.py <run id>` | all of the above for a pipeline run; the findings page's **Approve** starts it |

Every Claude session is started by `scripts\claude_cli.py` and logged in `logs\claude-usage.jsonl`. Whisper models: `HF_HOME=E:\hf-cache`. Set TMP and TEMP to `E:\video automation\pipeline\tmp`.

## 2. The steps
1. **Research and script.** Razz approves the text on the findings page.
2. **Voice** (`audio\voice.md`). Scratch voice (edge-tts) for drafts and timing only; the film is named `-scratch.mp4` and is never published. For ElevenLabs the agent writes the one-take text, waits for `voice\take.mp3`, then cuts it into lines (`scripts\cut_take.py`), times the words and splices the फ़तेह take.
3. **Plan:** `python -I -X utf8 scripts\storyboard.py <film> --research <file>`. A plan that fails its check stops here.
4. **Scenes:** `python -I -X utf8 scripts\scene_agent.py <film> [--only id] [--keep]`. `--keep` fixes the scene files that exist.
5. **Build one scene while fixing:** `node kit\build.mjs <film> --only <id> --out <dir> --probe`, then `node kit\stills.mjs <dir> --scene <id> [--zoom D]`. **Read the frames**: a passing check does not show how it looks. Look at buildings' feet zoomed.
6. **Finish:** `python -I -X utf8 scripts\make_film.py <film> [--draft]` (build, `hyperframes check` with 0 errors, render, level, verify length and sync, sheets). A 3-minute film renders in 4 to 5 minutes and uses about 9 GB of temp space; run it in the background.
7. **Self-review:** `<film>\review\SELF-REVIEW.md` lists every ledger rule as pass, fail or not applicable. Anything open goes under "Waiting on Razz".
8. **Hand over locally:** path, length, what to listen for, credits. **No upload until his go.**
9. **A note from Razz:** `python -I -X utf8 scripts\note.py "<his words>" --at 1:21-1:27 --film <film>`. Fix it in the block, the prompts rule or the storyboard default where possible, so no later film repeats it.
10. **Final cut:** small trims can be done on the mp4 with ffmpeg. Snap each cut to a **pause in the voice** and add a 0.25 s `xfade` + `acrossfade`.

## 3. Exact length
The build sums scene durations and **the last scene absorbs the remainder**. `draft_words.fit_total` sets `total` in `film.json` from the voice and gives a clip that ends in silence a shorter tail. After the render, `ffprobe` both streams and confirm the length.

## 4. Upload copy
`deliver_film.py --go` uploads to `gdrive:YouTube Shorts/` with rclone, refuses a draft or scratch render, and makes a smaller copy of a film over 300 MiB. A YouTube Short is at most 2:59.

## 5. Code traps (HyperFrames + GSAP)
- **Never use GSAP `svgOrigin`, or `transformOrigin` + `scale`, on SVG groups** (things drift off-centre). Use attribute transforms (`camTo`/`camC`/`camT` for cameras, `grow()` for scale, `aimTo()` for limb rotation). Scale inside a translate wrapper.
- **Rotation deltas must be normalised** (`norm()`), or limbs spin 360 degrees.
- **Ids are unique inside each composition.** A scene-local name must never shadow a helper (`const row` broke `row()`).
- **Declare every timing constant before first use**, or you get "Cannot access before initialization". Constants used by an earlier scene must be **function declarations**, not `const`.
- **`motes()` works once per scene;** use `dots()` for more.
- **`W('word')` anchors are text lookups.** Every script edit can break one, so rebuild and check after each edit. Avoid nukta words as anchors; use a regex over the recorded spelling.
- `rr()` is a seeded random; adding a call shifts later values.
- **Audio clips on the same track must not overlap;** the generator packs lanes.
- **`hyperframes check` needs `ffprobe` on PATH.**
- Constants and helpers with unique scene-prefixed ids; raw GSAP through `S.J()`; limb and rotation tweens as deltas.

## 6. Files and shell traps (Windows)
- **Write Devanagari and Gurmukhi with the Write tool or Python.** Shell `echo` and PowerShell `Set-Content` corrupt them (`[IO.File]::WriteAllText(..., UTF8 without BOM)` if you must).
- **Edit big files with small patch scripts that assert exactly one match.** The Bash tool collapses double backslashes inside heredocs and chokes on mixed quotes and Devanagari: write patch files with the Write tool.
- **Write snapshots to a new folder each time;** the harness blocks `rm` on a glob inside a folder.
- **Stopping a background task does not kill its child processes.** Use `taskkill /PID <pid> /T /F` and confirm nothing is left. Never move or rebuild files a running render is using.
- A failed `cd` before a `cp` lands the file in the current folder: check the target exists first.
- Hindi tokenizers need `protobuf>=5.28`; faster-whisper needs `os.add_dll_directory(torch\lib)` on Windows.
- Docker Desktop, Ollama and n8n may be running from another session; leave them alone.

## 7. The film folder
`film.json`, `storyboard.json`, `narration\` (`lines.json`, `words.json`), `voice\`, `takes\`, `scenes\`, `cast.mjs`, `work\`, `project\` (built), `renders\`, `review\` (sheets, FIXES, SELF-REVIEW), `NOTES.md`, `DELIVERY.md`.

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L22** Every id is unique per composition.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C18** `hyperframes check` on the built project reports 0 errors; a waiver needs a code, a text and a reason in film.json.  
  _(enforced by: default; said in all, 2026-12-05)_
- **C19** The exact length is verified on the final file (ffprobe); an upload copy is at most 2:59.  
  _(enforced by: default; said in all, 2026-12-05)_
- **C20** Frames at every scene change are pulled from the final file and looked at; crossfade seams show no blotches.  
  _(enforced by: default; said in all, 2026-12-05)_
- **P6** While iterating, each render is a new version (vN); once final, one file only, and only after Razz says so.  
  _(enforced by: default; said in all, 2026-12-05)_
- **P9** Cloudflare R2 is disabled (code 10042): a delivery uploads to Drive with rclone (gdrive:YouTube Shorts/); nothing goes to R2.  
  _(enforced by: default; said in all, 2026-12-06)_

<!-- ledger:end -->

## Seen in
Lakshmana WORKFLOW; Akali v7, v8, v9; Zorawar v3 and v4; Nalwa v7 RESULT.
