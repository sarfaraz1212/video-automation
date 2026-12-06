# TASK: Film builder v2: every video with the depth of Akali v9 and Zorawar v3

> **Superseded on 06-Dec-2026 by `TASK-one-go.md`.** The new plan builds on gen-v6 (not gen-v4) and adds templates, the notes ledger and a vision reviewer. This file is kept for its history only; do not run it.

Asked by Razz on 05-Dec-2026, after the pipeline's first test video (3 flat scenes: a canyon, a map, a lamp; no people) was compared with Akali Phula Singh v9 (riders, the Akal Takht, a siege with cannons, a boat bridge, a title bar on every shot). Planned by Opus; executed by **Sonnet 5.5, effort high**.

Start a session in `E:\video automation`:
```
claude --model claude-sonnet-5-5 --effort high "Read TASK-film-builder.md and complete it. Read STATE-film-builder.md if it exists to resume. Write the report to RESULT-film-builder.md and the handoff to STATE-film-builder.md"
```
The same command resumes after a context or 5-hour limit: every phase ends by writing `STATE-film-builder.md`.

## Why the test video was flat, and the fix
`n8n\scripts\video_agent.py` asks Claude to draw every scene from a blank page, so it draws canyons and lamps. Razz's real films come from a **generator**: a rig with a cast (PAL entries in `rig.mjs`), settings (skies, peaks, forts, palaces), a war kit (ranks, boards, clashes), an engine (shots, camera, parallax, keyword strips, effects) and a build that times every move to a word of the voice. This task turns the Zorawar v4 generator into a shared **kit**, and makes the video agent build films with it: a **storyboard** first, then each scene as kit code, then a review of its own snapshots.

## The depth bar
Measured on Zorawar v3 (178 s: 56 shots, 62 titles and keywords, 116 sound cues, 68 camera moves). Every film meets it, scene by scene:

| Per 10 s of film | At least |
|---|---|
| shots | 3 (one every 3.3 s or faster) |
| on-screen texts (keyword, title, label) | 2.5 |
| sound cues | 5 |

And in every scene: every shot has a camera move (cam or truck); every ground shot has 3 or more depth layers; a figure (a character, soldiers, animals) is in 70% or more of the shots; every map board is followed by a ground shot or close-up; one Devanagari keyword per beat; the picture shows what its line says.

## Rules
- **Test-first:** each slice starts with a failing test (red), then the code (green). Python tests: `python -I -X utf8 scripts\test_<name>.py` in `n8n\`. Kit tests: `node --test kit\test` (built into Node; nothing to install). Every test file is green at the end of every phase.
- **E: only.** Nothing new is installed on C:. Renders set `TMP`/`TEMP` to `E:\video automation\pipeline\tmp`.
- **The films are read-only.** Copy from `E:\coding\shorts-github\`; all new code lives in `E:\video automation\`.
- **Reuse first.** A person, animal, building or map with a card in `prompts\library\` (`LIBRARY.md`, `library.json`) is drawn with that card's look and code in every film: Hari Singh Nalwa from **Nalwa v5**, Akali Phula Singh from Akali v9, Maharaja Ranjit Singh from Nalwa v5 (unchanged in Akali v9), Zorawar Singh from the kit rig, the elephant from Akali v9, forts, maps and props as their cards say. A port changes the code's shape, never the look. Only someone or something with no card is designed new, and it then gets a card (`LIBRARY.md`, "Adding an entry"). `scripts\library.py` finds the entries a text mentions.
- **Local and silent.** Audio is checked with ffprobe and Whisper, never played aloud. Films stay on this PC: nothing goes to R2, YouTube or Drive. A render made with the scratch voice ends in `-scratch.mp4`.
- **Big files:** grep for the function, then read its line range. `scenes.mjs` is 110 KB, `rig.mjs` 60 KB; `KIT.md` (phase 3) is how later sessions learn the kit.
- **Devanagari** is written with the Write tool or Python.
- **One session, no sub-agents.** Renders and Whisper run in the background; wait for the notification.
- **STATE** at the end of every phase: the phase, its done-when result, the test count, the next step.
- **Replies to Razz:** a few short plain lines, outcome first.

## Phases

### 0. Start
1. Check that `E:\coding\shorts-github\RESULT-zorawar-v4.md` exists (the v4 session finishes `gen-v4\` and the shared `lib\forts.mjs`, `lib\armies.mjs`). If it does not, do phase 1 only, write "waiting for Zorawar v4" in STATE, and stop.
2. Run every `scripts\test_*.py`; write the counts in STATE.

**Done when:** STATE has one row per phase 1-9 and the baseline test counts.

### 1. One place for the Claude model; the voice pace
1. New `scripts\claude_cli.py`, the only code that starts Claude: `claude_args(prompt, tools, add_dirs)` and `run_claude(prompt, cwd, tools, add_dirs, timeout)`. Defaults: `--model claude-sonnet-5-5 --effort high --permission-mode acceptEdits --output-format json`; env `VP_CLAUDE_MODEL` and `VP_CLAUDE_EFFORT` override; `VP_CLAUDE_CMD` stays the test stand-in (prompt on stdin, no Claude flags), as today. `script_agent.py` and `video_agent.py` use it and lose their own copies. Record the result JSON's `usage` and `total_cost_usd` per call in the run's `logs\claude-usage.jsonl`.
2. Move the script writer's prompt out of `script_agent.py` into `agents\script.md`, in the prompt shape below.
3. Voice pace: one table `VOICE_PACE = {"elevenlabs": 2.45, "scratch": 2.0}` (words per second; Maahir measured on Zorawar; edge-tts hi-IN-MadhurNeural measured 05-Dec: 78 words in 38.2 s). The script's word target uses the brief's voice.
4. The form's "OmniVoice" choice: OmniVoice is non-commercial and the pipeline never uses it; its draft voice is edge-tts. Rename the option to "Scratch voice (edge-tts; drafts and timing only)" in `n8n\video-pipeline.json`; `save_brief.py` maps it to `voice: "scratch"` and reads old "omnivoice" briefs as scratch. Importing into n8n replaces the workflow it holds, so ask Razz first (commands under "Where things are").

**Done when:** tests show (a) the default args hold `--model claude-sonnet-5-5 --effort high` and the env overrides them; (b) a 30 s scratch brief targets 60 words and a 30 s ElevenLabs brief 74; (c) every prompt in `agents\` renders with fixture values and no `{{` left; (d) the form maps to scratch.

### 2. The kit
1. Make `kit\` from copies: `gen-v4\engine.mjs`, `rig.mjs`, `settings.mjs`, `war.mjs`; `lib\forts.mjs`, `lib\armies.mjs`; the sounds `zorawar-singh\.media\audio\sfx\*.mp3` into `kit\assets\sfx\` with their lines from `zorawar-singh\CREDITS.txt` in `kit\assets\sfx\CREDITS.txt`; the fonts `Mukta-Deva.woff2`, `Inter-700.woff2`, `OFL-inter.txt`; the rivers file.
2. `kit\build.mjs <film dir>`: the v4 `build.mjs` and `words.mjs`, with the film-specific constants read from `<film dir>\film.json`: scene order, the line of each scene, the tail of each scene, the total (a fixed length, or null for the sum of the scenes), the haze colour of each seam. It reads `narration\lines.json`, `narration\words.json`, `assets\voice\`, `cast.mjs` (extra PAL entries) and `scenes.mjs` (the film's scene code, importing from the kit), and writes the HyperFrames project to `<film dir>\out\`. It keeps every check v4 has: duplicate ids, NaN, negative timing, text overlap, a voice clip that does not fit its scene, the exact total.
3. `out\build-report.json`: per scene the depth-bar counts (shots, texts, sound cues, camera moves, layers per shot, figure calls). The kit counts them as `shot()`, `kw()`, `title()`, `label()`, `sfx()`, `cam()`, `truck()`, `man()`, `jawan()`, `ranks()` run.
4. **Golden test**, the proof that the kit is the real engine: a fixture film made from Zorawar v4 (its scenes with imports pointed at the kit, its film.json, narration and voice) builds `index.html` and `compositions\*.html` byte-identical to `E:\coding\shorts-github\zorawar-singh\v4\`. Any difference is a bug in the port.

**Done when:** `node --test kit\test` is green with the golden test; the fixture build prints 178.000.

### 3. Make the kit readable: catalog, gallery, cast, examples
1. `kit\KIT.md`, the reference later sessions read instead of the source. It opens with "How a scene is written" (the pattern of the Zorawar hook: `open(id)`; `w('word')` anchors; `shot(S, name, t0, t1, { cam, layers })`; `cam`/`truck`; `S.J()` with the GSAP helpers; `kw`/`title`; `sfx`). Then one entry per exported function, grouped (engine, rig, settings, forts, armies, war): signature; what it draws; where its feet or base are; its size against `FIG()`; the options that matter; one usage line copied from a real scene.
2. `kit\catalog.json`: every exported name with its group (generated from the modules; the storyboard check reads it). A test fails when an export has no KIT.md entry.
3. `kit\gallery\`: a script that draws each function alone (one small HyperFrames scene per group), snapshots it, and writes a labelled contact sheet `gallery\<group>.jpg`. KIT.md links each sheet.
4. `kit\cast\`: one module per entry of `prompts\library\library.json` whose `kit` field says "port needed" (`nalwa`, `phula`, `ranjit`, `akbar`, `azim`, `mahan`, `ghazi`, `sher`, `naina`, `elephant`, and the Nalwa and Akali forts, the parchment map, tiger and cannons into `kit\settings\`). Each card names the source functions and line ranges: copy them, keep the look, change only the shape to fit the kit (the kit's `toon()`, `FIG()` and ids). Hari Singh is the **Nalwa v5** look (`tools\nalwa-generator.mjs`), not v6, v7 or Akali v9's red Nalua. For each, a side-by-side sheet `kit\cast\sheets\<id>.jpg`: the kit drawing beside the card's frames from `prompts\library\refs\`. Then set the entry's `kit` field to the module path and keep `library.py check` green. A new film's new people go in its own `cast.mjs` and get a card when Razz approves them; KIT.md says how.
5. `kit\examples\`: 8-12 real scenes cut from Zorawar v4 `scenes.mjs`, each with a 3-line header: its tag (hook, court, march, siege, map board, battle, camp at night, ending), what it shows, why it works.

**Done when:** the KIT.md test is green; every gallery sheet exists; every ported library entry has a kit module and a side-by-side sheet that matches its frames (dastar, plumes, beard, dress and colours the same), looked at and noted in STATE; 8 or more tagged examples exist.

### 4. Voice and word times
1. Lines: one per paragraph of `script\narration.txt`, ids `n01`, `n02`, …; one scene per line.
2. Scratch voice: the video agent's edge-tts step (with its retries) stays.
3. Word times: port `E:\coding\shorts-github\tools\film-words.py` to `scripts\word_times.py` (same method; paths from the run; `HF_HOME=E:\hf-cache`; CPU). It writes `video\film\narration\words.json` in the kit's format and `words-report.txt`. Unit-test the pure parts (numbers spelled out, word matching); one slow test `test_word_times_slow.py` runs Whisper on a short fixture clip.
4. ElevenLabs: when the brief's voice is elevenlabs, the agent writes `voice\ELEVENLABS-one-take.txt` (the format in `prompts\audio\voice.md` for the model in use), sets the stage "waiting for voice" and stops; Razz makes the take in his browser. When `voice\take.mp3` is there, the next run cuts it into `voice\nNN.mp3` at real pauses (the method of `tools\akali-cut-v8full.py`: Whisper alignment, pre-roll 0.30 s or less, tail 0.35 s or less, 10 ms fade in, 80 ms fade out, each piece re-transcribed and checked against its line).

**Done when:** tests green; on the Khyber test run (below) the words report lists every script word as matched, or names each one that is not.

### 5. Storyboard
1. Write two storyboards by hand from Zorawar v4 (the hook, and one battle scene) as `agents\examples\storyboard-*.json`: the agent's reference for the format and the density.
2. `agents\storyboard.md`. Inputs: the brief; `script\script.md` (beats); the lines and their word times; `research\DOSSIER.md` and the database tool (`research_db.py`); the rule files in `prompts\` (INDEX.md first); KIT.md and the gallery sheets; `prompts\library\LIBRARY.md` and the cards of every entry the script mentions (`library.match()` on the script and lines); the two example storyboards.
3. Output `video\storyboard.json`: the scenes in order, one per line. A scene: id, line id, tag, setting. A shot: name; from and to (a word as it appears in words.json, or "start" / "end"); kind (ground, close-up, board, insert); layers (depth, and what is drawn, in kit names); figures (cast id or soldier type, how many, pose or action); the camera move; texts (keyword or title, Devanagari); sound cues (name, at which word); the transition; and which words of the line and which dossier source it shows.
4. `scripts\storyboard_check.py` (tested): the JSON shape; every kit name is in `catalog.json`; every anchor is in that line's words and the anchors run forward; every shot lasts 1.2-5 s; the depth bar, computed on the plan; boards are followed by a ground shot or close-up; every scene has a keyword; every cast id exists; **every person or thing a line names that has a library entry is drawn with that entry's id** (a figure for Nalua must be cast `nalwa`, an elephant `elephant`), never a new design; a shot that shows a number or a date names its dossier source.
5. The agent writes the storyboard, the check runs, and the agent gets the problems back, up to 2 more times. Then `video\review\storyboard.md`, a readable table for Razz (he may read it; the build does not wait).

**Done when:** tests green; on the Khyber test run the storyboard passes the check and meets the depth bar.

### 6. Scenes: write, build, look, fix
For each scene, one fresh Sonnet session per step, so each context stays small:
1. **Write** (`agents\scene-writer.md`). Inputs: that scene's storyboard and words; KIT.md; the gallery sheets it needs; the library card and frames of every cast id and asset in the scene; the 2 examples with the closest tags; `film.json`; the rule files `style\style.md`, `style\motion.md`, `style\text-and-framing.md`, `people\characters.md`, `people\soldiers.md`, `buildings\castles.md`, `battles\maps-and-battles.md`, `process\review-checklist.md`. Output `video\film\scenes\<id>.mjs`, exporting `scene(ctx)`; the film's `scenes.mjs` imports the scenes in order.
2. **Build** with `kit\build.mjs`, then `hyperframes check`: 0 errors, and the scene meets the depth bar in `build-report.json`.
3. **Look:** snapshots of every shot at 0.3 s after its start and at its middle, plus the seams, into `video\review\<id>\`.
4. **Review** (`agents\scene-review.md`): a fresh session looks at the snapshots with the storyboard and returns `review.json`: for each shot, pass or fail on each item (buildings on their ground; standing figures upright at 0°; army density; texts inside the safe zone and apart; blades widest under the guard; faces readable; the picture shows its line; something moves at every moment), with a fix note for each fail.
5. **Fix:** the writer again, with the code and the review, up to 2 rounds. Then the next scene.

**Done when:** the Khyber test film builds with 0 check errors; every review item passes or is listed in RESULT; every scene meets the depth bar.

### 7. Sound, render, verify
1. Sound: the cues come from the scene code; the kit sets each voice clip to -15.5 LUFS. After the render, level the audio only (`-c:v copy`, two-pass loudnorm) to -14.5 LUFS ±0.5, true peak -1 dBTP or lower; keep the unlevelled file in `video\work\`.
2. Render `-q delivery` (tests use `-q draft`).
3. Verify: ffprobe length equals the planned total within one frame; frames at every seam into `video\review\seams.jpg`; `video\review\vs-akali.jpg`: 4 frames of the new film beside Akali v9 at 6, 60, 120 and 180 s (`E:\coding\shorts-github\akali-phula-singh\renders\akali-phula-singh-v9.mp4`).
4. `video\CREDITS.txt`: the credit lines of every sound used.

**Done when:** the numbers are in RESULT and both sheets exist.

### 8. Wire it in
1. `video_agent.py` keeps its command line, its approval gate, its database stage ("video drafted") and its output JSON; inside, it now runs phases 4-7. The blank-page scene prompt goes.
2. `run_all.py` is used as before.
3. The findings page (`gui_server.py`): the run page shows the video stage, the storyboard table, the review sheets and the video's path (a link to the folder; nothing plays by itself). The Approve button starts the video agent in the background.
4. n8n is unchanged (its chain ends at "Show findings").

**Done when:** tests green, including Approve starting the build (with stand-ins).

### 9. Acceptance
1. The Khyber test again: `python -X utf8 scripts\video_agent.py 20261205-201146-hari-singh-nalwa-and-the-khyber-pass`.
2. A new film of 2:30 through the whole pipeline: `python -X utf8 scripts\run_all.py "<topic Razz names; if he has not, Maharaja Ranjit Singh and the capture of Multan>" --length 150 --approve`.
3. For each: the depth-bar numbers per scene, check errors, review results, length, loudness, the vs-akali sheet, Claude calls and cost, and the local path.

**Done when:** RESULT-film-builder.md has both runs' numbers and sheets, and Razz has the two paths to watch in VLC. Then stop.

## Prompt shape (every file in `agents\`)
Sonnet 5.5 does exactly what the prompt says, and fills any gap with its own defaults. So each prompt is built the same way:
1. **Role and result**, in two lines.
2. **Inputs:** a numbered list of paths in reading order (files, not pasted text).
3. **Output contract:** the exact files and their format, with a small filled-in example.
4. **Steps:** numbered actions, each ending on its done-when.
5. **The bar:** the depth-bar numbers and the checklist items that apply, each said as the target ("every standing figure upright, 0°"), with its reason in a clause.
6. **Self-check:** the list to tick before replying.
7. **Reply:** one word (DONE) or one JSON line.

Placeholders are `{{name}}`, filled by Python. Each prompt stays under about 150 lines: the knowledge lives in KIT.md, the guides and the examples, and the prompt points to them.

## Where things are
| What | Where |
|---|---|
| Pipeline code and tests | `E:\video automation\n8n\scripts\` (`video_agent.py`, `script_agent.py`, `run_all.py`, `research_agent.py`, `research_db.py`, `gui_server.py`, `db.py`, `save_brief.py`) |
| Runs | `E:\video automation\pipeline\runs\<run id>\` (brief, research, script, video); database `pipeline\runs.db` |
| Rule files (Razz's taste) | `E:\video automation\prompts\` (INDEX.md first) |
| Approved cast and assets | `E:\video automation\prompts\library\` (`LIBRARY.md`, `library.json`, `cast\`, `assets\`, `refs\`); `scripts\library.py` (`match`, `check`), tests `test_library.py` |
| Zorawar generator | `E:\coding\shorts-github\zorawar-singh\gen-v4\` (build, engine, rig, settings, war, scenes, words); output `zorawar-singh\v4\` |
| Shared helpers | `E:\coding\shorts-github\lib\forts.mjs`, `lib\armies.mjs`; guides `FORTS-GUIDE.md`, `ARMIES-GUIDE.md`, `WAR-SCENES-GUIDE.md`, `CHARACTER-BIBLE.md` |
| Rivers data | `E:\coding\shorts-github\akali-phula-singh\work\v8\ref-dl\ne_10m_rivers.geojson` |
| Word times, take cutting | `E:\coding\shorts-github\tools\film-words.py`, `tools\akali-cut-v8full.py` |
| HyperFrames 0.9.37 | `node E:\coding\shorts-github\hari-singh-nalwa\node_modules\hyperframes\dist\cli.js` |
| Python | `python` on PATH (Python 3.13; has faster-whisper and edge-tts). `py -3.13` is broken |
| ffmpeg / ffprobe | `C:\Users\admin\AppData\Local\hermes\tools\ffmpeg-9.0.1-win32-x64\bin` (add to PATH) |
| Whisper models | `HF_HOME=E:\hf-cache` |
| The Khyber test run | `20261205-201146-hari-singh-nalwa-and-the-khyber-pass` (30 s; research, script and scratch voice done) |
| n8n | runs from `E:\video automation\n8n\start-n8n.cmd`; data `E:\n8n\data`. Import: stop n8n (`taskkill /PID <pid on port 5678> /T /F`), back up with `E:\n8n\node_modules\.bin\n8n.cmd export:workflow --id=6dOC4gKPzfsY3C1Q --output=<backup>`, `n8n.cmd import:workflow --input=video-pipeline.json` (with `N8N_USER_FOLDER=E:\n8n\data`), start it again |
