# Build, check, render, deliver: the production pipeline and its traps

For every new film. The tools are on Razz's PC; paths below are his.

## 1. Setup on this PC
| Tool | Where | Use |
|---|---|---|
| HyperFrames | `npx hyperframes@0.9.37 ...` (the version the films use; the `vp-hyperframes` container has 0.10.11) | animation, check, snapshots, render. Zorawar: `node C:/Users/admin/AppData/Local/npm-cache/_npx/73fa6bf2cf9cb1a9/node_modules/hyperframes/dist/cli.js`, run inside the project's `v4/` |
| ffmpeg / ffprobe | `C:\Users\admin\AppData\Local\hermes\tools\ffmpeg-9.0.1-win32-x64\bin` (add to PATH) | audio and video probing, levelling |
| Python | `C:\Users\admin\AppData\Local\Programs\Python\Python313\python.exe -I -X utf8` (`py -3.13` is broken) | faster-whisper, edge-tts |
| Whisper models | `HF_HOME=E:\hf-cache` | transcripts |
| yt-dlp | `C:\Users\admin\AppData\Local\Programs\Python\Python313\Scripts\yt-dlp.exe` | reference downloads |
| Generators | `tools\*-generator.mjs`, `zorawar-singh\gen-v3\` | build every scene |
| Voice | ElevenLabs in Razz's Chrome (`audio\voice.md`) | main narration |
| R2 upload | `E:\clipper\deliver.py` | after Razz's go only |

Refresh PATH in PowerShell before tools: `$env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")`.

## 2. The steps
1. **Research and script** (`story\script.md`). Razz approves the text.
2. **Voice** (`audio\voice.md`): scratch voice for timing or the ElevenLabs take; cut into lines; transcripts checked.
3. **Build the scenes.** Clone the generator, edit scene blocks. Each scene has a design length and keyword timings; the build stretches each scene to its voice lines, places the voice and remaps sound cues. Build command examples: `node tools/akali-generator.mjs akali-phula-singh`, `node zorawar-singh/gen-v3/build.mjs zorawar-singh`.
4. **Audit and fix.** Start a new version by auditing the last one: snapshot every scene, check against these files and write each finding into `STATE-<film>.md` with its timestamp, the rule broken and the planned fix. It is done when every scene has a snapshot and every finding has a verdict.
5. **Check:** `npx hyperframes@0.9.37 check` must report **0 errors**; scan warnings for dead GSAP targets and "title overlap".
6. **Look:** `npx hyperframes@0.9.37 snapshot --at t1,t2,... --no-end -o <new folder>` and **read the frames**. A passing check does not show how it looks. Look at every new or changed moment, plus frames around the hero beats, at phone scale.
7. **Render:** `npx hyperframes@0.9.37 render -q delivery -o <path>`. A 3-minute film took 4-5 minutes (Zorawar v3: 4 min 9 s); a 5:05 film about 12 minutes. A render uses about 9 GB of temp space; set TMP/TEMP to E:. Run it in the background and wait for the notification.
8. **Level the audio** (`audio\sound.md` §4): `-c:v copy`, keep the un-gained render in `work/`.
9. **Verify:** `ffprobe` both streams (exact length: for Zorawar 178.000 s and 5340 frames), loudness, **frames at every scene change** from the final file (zoom crossfade seams in VLC for blotchy macroblocks), the word-sync check.
10. **Update `CREDITS.txt` and the report.** Write `RESULT-<film>.md` and `STATE-<film>.md`.
11. **Hand over locally.** Path, length, what to listen for, credits to paste. **No upload until his go.**
12. **Final cut:** small trims (like removing 1:25-1:33) can be done straight on the mp4 with ffmpeg. Snap each cut to a **pause in the voice** (`silencedetect` plus Whisper timings) and add a 0.25 s `xfade` + `acrossfade`. Save as `renders/<project>.mp4`; delete the old versions only when Razz says so.

## 3. Exact length (Zorawar)
The build sums scene durations; **the last scene absorbs the remainder to make exactly 178.000 s; the build refuses any other total.** Pauses and held shots fill the time; the voice keeps its natural speed. After the render, `ffprobe` both streams and confirm 178.000. Add a pre-render check, not only a post-render one.

## 4. Upload copy
x264 **CRF 18, preset slow, tune animation**, SSIM >= 0.99, **under 300 MiB** (wrangler limit). A file of 329 MiB (Akali v7) could not be uploaded.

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

## 7. Per-film files to keep
`TASK-<film>.md` (the brief), `RESEARCH.md` (facts), `STATE-<film>.md` (handoff, approvals, checklist results), `RESULT-<film>.md` (report), `CREDITS.txt`, `narration/` (`lines.json`, `words.json`, scripts, takes), `renders/`, `work/<version>/`.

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
