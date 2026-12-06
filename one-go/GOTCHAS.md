# Gotchas: traps that have cost hours (read before phase 0)

Each one was hit for real while making Zorawar v1–v6 or the pipeline. They were checked on 06-Dec-2026.

## Paths and environment
- **ffmpeg and ffprobe are not on PATH in a fresh shell.** They live in `C:\Users\admin\AppData\Local\hermes\tools\ffmpeg-9.0.1-win32-x64\bin`.
  - In bash: `export PATH="/c/Users/admin/AppData/Local/hermes/tools/ffmpeg-9.0.1-win32-x64/bin:$PATH"`.
  - The build calls `ffprobe` and `ffmpeg` by name, so set PATH before every build. `env.json` fixes this for good.
- **Python is `python`** (3.13, with faster-whisper and edge-tts). `python3` does not exist, and `py -3.13` is broken.
- **HyperFrames 0.9.37** is today borrowed from `E:\coding\shorts-github\hari-singh-nalwa\node_modules\hyperframes\dist\cli.js`. Pin it in `kit\package.json`.
  - Install with `npm_config_cache=E:\video automation\pipeline\tmp\npm-cache`; the default npm cache is on C:.
  - `puppeteer-core` comes with it, for the probe.
  - `hyperframes browser` manages the Chrome it uses.
- **Everything on E:.** Set these for every run:
  - `TMP` and `TEMP` = `E:\video automation\pipeline\tmp`;
  - `HF_HOME` = `E:\hf-cache`;
  - yt-dlp with `--no-cache-dir`.
- **The Bash tool's working directory resets** after each call: use absolute paths. Write Python longer than one line into a `.py` file under `pipeline\tmp`; quoting inside `bash -c "python -c ..."` breaks on backslashes and Devanagari.
- **Devanagari** goes through the Write tool or Python files, never `echo` or PowerShell `Set-Content` (it uses the ANSI codepage).
- **The v6 build runs from the shorts repo root:** `node zorawar-singh/gen-v6/build.mjs zorawar-singh`, because the rivers path is relative. Your kit takes absolute paths from `env.json`.

## HyperFrames
- **`check` samples only 9 midpoints by default**, so it misses most problems.
  - Always pass `--at <list>`: every shot start + 0.3 s, every shot middle, every seam and every whip midpoint. Add `--at-transitions` as well.
  - The contrast failure in v6 ("फिर लेह में", 2.87:1 at 49.444 s) was caught only because a sample happened to fall inside a whip.
- `check --json`'s report is in `<project>\.hyperframes\artifacts\checks\<id>.json` (fg, bg, ratio, selector, time). Read it rather than the console.
- **Known warnings that do not block:** large files; 3 GSAP targets; `line_unread` on short titles (L25 is meant to remove those).
- **`check` cannot see a flag off the edge** or a floating fort. That is why the probe (phase 6) exists. `inspect` covers text and container overflow only.
- **Render `-q delivery`** takes about 6 minutes for 178 s (hardware GPU; about 4.5 min of that is capture) and makes about 229 MB. Run it in the background and wait for the notification.
- **The raw render comes out at about -13.1 LUFS, -0.4 to -1.1 dBTP.** Measure first (`ebur128=peak=true`), then gain to -14.5 with `-c:v copy -c:a aac -b:a 192k -t <total>`. In v6, -1.4 dB gave -14.5 LUFS and -2.2 dBTP. Keep the raw file in `work\`.

## The generator (gen-v6) and its build
- **`sfx(S, name, t)` throws** if t is outside the scene. Drum and yell bursts take an offset (`BURST`), or their first seconds play about 7 s early.
- **The battle-beat check** pairs each `pushBack` with what follows.
  - **Mode map:** the `mapFight` must start within b.t−0.7 to b.t+1.0 of the push-back, and the map shot must stay up to the fight's end. Start a map fight 0.4–0.45 s *before* contact, so the soldiers meet on the contact.
  - **Mode ground:** the board holds ≥1.0 s, then a `groundFight` ≥1.5 s.
- **Holds cost time inside a fixed total.** v6 paid for fight holds with silence inserted between words (`zorawar-pauses-v6.py`), taken from scene tails and the ending hold (5.98 → 2.48 s), so the total stayed 178.000 s. A total that drifts means a tail or a pause did not balance.
- **The `jog()` lean must be reset.** In v4 a 7° lean set with `immediateRender: true` stayed on every rank that had walked.
- **Small soldiers vanish on a phone.** Map-fight figures at r 18 were too small; r 23 reads.
- **Contrast on dawn skies:** to fix a title on an orange gradient, deepen the gradient's middle stop (`#d87a5a` → `#bf6a52`). Do not add a backing box.
- **Ids:** two pennants with one id broke a test; ids must be unique per composition.

## Voice and sync
- **Word anchors are `w('word', nth)`.** The word must be in that line's `words.json`; use `nth` for repeats. A missing word throws at build time.
- **Whisper writes फ़तेह as "फतह"** (its phrase prior: "किला फतह", "वाहेगुरु जी की फतह"). This is not an error in the take. Razz's own one-word take is spliced in by `zorawar-splice-v6.py` (cut 20 ms before the word, level matched, safe to run twice).
- **Verify sync:** numerals ("1834", "5000") and the short ending lines often go unmatched; that is expected.
  - The verify falls back to the line's own cut when the whole-film match is below **0.9**. It was 0.8, which let n08 match one word 13 s away.
  - v6 numbers: 362/383 words, median 0.027 s, p95 0.557 s.
- **ElevenLabs** takes are made by Razz in his logged-in Chrome (see memory and `prompts\audio\voice.md`). The pipeline stops at "waiting for voice".

## Delivery
- **R2 is off as of 06-Dec-2026.** wrangler is signed in to account `3c8c827c…`, and every R2 call answers "Please enable R2 through the Cloudflare Dashboard" (code 10042). The public `pub-53a6382cd07143209ae4a8f8522a8173.r2.dev` URL gives 403 even for old files. This is a gate: Razz must turn R2 back on.
- **wrangler `r2 object put` has a 300 MiB limit.** Akali v7 at 329 MiB failed; above that, make an upload copy (re-encode the video at a lower CRF; the audio stays as it is).
- **Drive works through rclone:** remote `gdrive:`, folder `YouTube Shorts/`. The upload of 229 MiB took a few minutes. The remote uses rclone's shared client id, which Google is retiring in 2026; a NOTICE says so. If uploads start failing, Razz needs his own client id.
- **The claude.ai Drive connector caps uploads at 10 MB.** Use rclone for video.
- **The Gmail connector** sometimes needs Razz to sign in again (06-Dec). Keep the email text in `DELIVERY.md` so nothing is lost; send it once the connector is back.

## Claude calls (scene writer, reviewer, vision)
- `video_agent.py` calls `claude -p` with `--permission-mode acceptEdits` and `CLAUDE_MODEL` (default `sonnet`). Phase 7 moves this into `claude_cli.py`.
- The vision reviewer sees images through the Read tool. Give it PNG paths at 540×960 (phone scale; a full 1080×1920 costs more and does not judge better). Burn the film time into each frame (`drawtext`).
- Contact sheets: `ffmpeg -ss <t> -t <d> -i film.mp4 -vf "fps=2,scale=270:-1,tile=7x2" -frames:v 1 out.jpg`.

## Git (`.gitignore` for `E:\video automation`)
```
node_modules/
pipeline/tmp/
pipeline/runs/
pipeline/runs.db
**/renders/
**/work/
*.mp4
*.mp3
*.wav
**/assets/sfx/
**/assets/voice/
.env*
*.local.json
__pycache__/
.hyperframes/
```
The sfx are Pixabay and Freesound files, kept out of git. `kit\assets\sfx\CREDITS.txt` stays in, with a `fetch_sfx.py` that copies them from `E:\coding\shorts-github\zorawar-singh\.media\audio\sfx\`.
