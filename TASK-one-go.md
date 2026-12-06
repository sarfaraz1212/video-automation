# TASK: Upgrade the pipeline so it makes films at the level of Zorawar v6, Akali v9 and Nalwa v5, in one go

Asked by Razz on 06-Dec-2026. Planned by Opus 5.5; executed by **Sonnet 5.5, effort high**. This replaces `TASK-film-builder.md`, which is kept for its history only.

Start a session in `E:\video automation`:
```
claude --model claude-sonnet-5-5 --effort high "Read TASK-one-go.md and complete it. Read STATE-one-go.md if it exists to resume. Write the report to RESULT-one-go.md and the handoff to STATE-one-go.md"
```
The same command resumes after a context or 5-hour limit, because every phase ends by writing `STATE-one-go.md`.

## What Razz wants, in his words
- "I tell a video idea, it generates a video like this, refined." The bar is three films: **Zorawar Singh v6**, **Akali Phula Singh v9** and **Hari Singh Nalwa v5**.
- "The prompts folder is what the agent uses. It will have .md files made from the 3 videos. Nothing static."
- "The style should be the same, all the transitions smooth. New code is no problem."
- "Better prompts, plus reusable code blocks and their references: compile both into one."
- "Minimal revisions, and a vision model for verification."
- "The changes I suggested, I want them automated so I don't have to keep going back and forth."

## Why the pipeline makes bad films today, and the fix
The three films are good for three reasons. The pipeline has none of them.

| The films had | The pipeline today | The fix (this task) |
|---|---|---|
| A **drawing kit** built over many rounds: how a person, an army, a fort, a map, a sky, a camera move and a transition are drawn. That kit *is* the style. | `n8n\scripts\video_agent.py` asks Claude to draw every scene from a blank page, in raw HTML, all at once. The Khyber test (a 30 s brief) came out as 41 s of 3 flat scenes with no people. | **Code blocks with references:** the kit's drawing functions from all 3 films, each with a card naming its source film, file, lines and a reference frame. The agent writes every scene fresh, drawing with these blocks. |
| **Razz's notes**, about 40, each fixed by hand. | Notes are prose in `prompts\`; nothing checks them. | **Better prompts:** `prompts\` rebuilt from the 3 films, each topic file holding the rules, how the films drew it (code), and good and bad frames. Every note also becomes an **automatic check**. |
| **Someone looking** at every frame and fixing it. | The agent never looks at what it made. | **A vision model** looks at every scene's stills against the rules and the reference frames, and the agent fixes what fails, scene by scene, before Razz sees anything. |

The scenes are never static. Each film gets a new shot plan and new scene code. What stays the same is the **style** (the blocks), the **rules** (`prompts\` plus the checks) and the **bar** (the reference frames and the vision model). New drawings are welcome; one that Razz approves becomes a block for the next film.

## Your cheat codes: you start with the answers
1. **The golden film.** Zorawar v6: source `E:\coding\shorts-github\zorawar-singh\gen-v6\`, output `zorawar-singh\v6\`, film `zorawar-singh\renders\zorawar-singh-v6.mp4`. The kit is proved by rebuilding it **byte-identical**.
2. **The answer key.** `one-go\LEDGER-SEED.md` lists every note Razz has given, written as a general rule. For each it gives the enforcement and its proof: a mutant of v6, an old build, or an old frame that must fail.
3. **The block list.** `one-go\BLOCKS.md` names every reusable drawing function in the 3 films, with its file and lines.
4. **The example list.** `one-go\EXAMPLES.md` names 49 scenes from the 3 films (hook, realm map, march, campaign battle, map fight, ground fight, cannon siege, cavalry charge, bridge of boats, sacred place, tiger, elephant, fort rising, last stand, treaty, flag ending…), each with its exact lines. These become the worked examples in `prompts\scenes\`.
5. **Free red fixtures.**
   - Old builds: `zorawar-singh\v3\`, `v4\` and `v5\`.
   - Old renders: in `zorawar-singh\renders\` and `work\v6\zorawar-singh-v6-round1.mp4`.
   - A flat film: the Khyber test run (`pipeline\runs\20261205-201146-hari-singh-nalwa-and-the-khyber-pass\video\`).
6. **Traps.** `one-go\GOTCHAS.md`. **Read it before phase 0.**

## How the finished pipeline makes a film
1. Razz fills the n8n form. Research and script run as today, and he approves the script on the findings page.
2. **Shot plan** (`storyboard.json`): for every line, the shots, what each shows, the blocks it draws with, its camera move, its transition, its texts and its sounds. Battles carry a mode (on the map, or on the ground) and the story facts (who was alive, burned or surrendered, which flags existed that year). A program checks it.
3. **Scenes, one at a time:**
   1. A fresh Sonnet session writes the scene's code. It reads the scene's plan, the `prompts\` files for that kind of scene (rules, worked example, frames) and the block cards.
   2. The build runs the automatic checks.
   3. Stills are made.
   4. The vision model judges them against the rules and the reference frames.
   5. Up to 3 fix rounds, then the next scene.
4. **Whole film:** checks at every half second, the vision model on the contact sheets and every scene change, and a self-review report. Then the render, the volume, the sync check and a scratch voice until Razz's take arrives.
5. Razz watches it locally. His notes go into the notes box. Each note fixes this film **and** becomes a new rule and check, so it never comes back.
6. On his go: the upload, then an email with the link, a bio, sources, a description and hashtags.

## Rules for this session
- **Red/green.** Every slice starts with a failing test, then the code.
  - Python: `python -I -X utf8 scripts\test_<name>.py` in `n8n\`.
  - Kit: `node --test kit\test`.
  - Every test file is green at the end of every phase.
- **E: only.** Nothing is installed on C:. GOTCHAS has the env vars.
- **The films are read-only.** Copy from `E:\coding\shorts-github\`. All new code lives in `E:\video automation\`.
- **Approved looks are kept.** A person, animal, building or map with a card in `prompts\library\` is drawn with that card's block: Hari Singh in the **Nalwa v5** look, Akali Phula Singh from Akali v9, Zorawar from the kit rig. Everything else may be drawn new.
- **Local and silent.**
  - Audio is checked with ffprobe and Whisper, never played.
  - Nothing goes to R2, YouTube or Drive without Razz's go.
  - A scratch-voice render ends in `-scratch.mp4`.
- **Big files:** grep for the function, then read its line range. Never read a whole generator (Akali is 2,315 lines, Nalwa 2,373, Zorawar's scenes 1,022).
- **Devanagari** is written with the Write tool or Python, never through a shell.
- **One session.** Renders, Whisper and Claude calls run in the background; wait for the notification. The scene writer and the vision model are pipeline steps run by scripts, not helpers for you.
- **STATE** at the end of every phase: the phase, its done-when result, the test counts, the next step. **Commit** at the end of every phase.
- **Gates** (record in STATE and carry on with the rest):
  - a login, a payment or credits;
  - anything that would land on C:;
  - an n8n import;
  - R2 while Cloudflare says it is not enabled.
- **Replies to Razz:** a few short plain lines, outcome first, no jargon.

## Phases

### 0. Start: history, environment, baseline
1. **Git.** Run `git init` in `E:\video automation` with the `.gitignore` in GOTCHAS, and make the first commit. Then run `gh repo create video-automation --private --source . --push` (`gh` is signed in as sarfaraz1212).
2. **`env.json` and `scripts\preflight.py`.** `env.json` holds one entry for each of these:
   - node;
   - HyperFrames 0.9.37, pinned in `kit\package.json` and installed with the npm cache on E:;
   - ffmpeg and ffprobe;
   - python;
   - `HF_HOME`, `TMP`/`TEMP`;
   - Chrome for puppeteer-core;
   - claude;
   - rclone.

   The preflight prints each with OK or the fix. Every script reads paths only from `env.json`.
3. Run every `n8n\scripts\test_*.py` and write the counts in STATE. On 06-Dec there were 11 files and 107 tests, all passing.

**Done when:** the repo has its first push; the preflight prints all OK; STATE has the baseline.

### 1. The style kit, proved by the golden film
1. **Copy into `kit\`.**
   - From `gen-v6\`: `engine`, `rig`, `settings`, `war`, `fight`, `mapfight`, `words`, `build`, `measure`.
   - From `lib\`: `forts.mjs` and `armies.mjs`.
   - The sfx (out of git; see GOTCHAS) with their `CREDITS.txt` lines.
   - The fonts and the rivers file.
   - From `tools\`: `film-words.py`, `zorawar-splice-v6.py`, `zorawar-pauses-v6.py`, `zorawar-verify-v6.py`, under general names.
2. **Write `kit\build.mjs <film dir>`.** Film constants come from `<film dir>\film.json`: order, line per scene, tails, total, seam haze, battles. The film supplies `scenes\*.mjs` and `cast.mjs`. Keep every v6 check: battle hold, tails, hook tail, unique ids, NaN, overlaps, voice fit, exact total.
3. **Fixture.** `kit\fixtures\zorawar\` holds the v6 scenes with imports pointed at the kit, plus `film.json`, narration and voice.
4. **Golden test.** The fixture builds `index.html` and `compositions\*.html` byte-identical to `zorawar-singh\v6\`.
   - Also keep a **stripped-golden** test: later phases may only add `data-k="…"` attributes, and with them stripped the output stays byte-identical.

**Done when:** `node --test kit\test` is green with both golden tests, and the fixture prints `178.000 s, 5340 frames, 0 problems`.

### 2. The finish in one command
`python scripts\make_film.py <film dir> [--draft]` runs these steps and stops on the first failure:
1. Build.
2. `hyperframes check --at <every shot start + 0.3 s, every seam, every whip midpoint> --json`, stopping on errors.
3. Render (`-q delivery`, or `draft`).
4. Loudness: measure, gain, limiter; `-c:v copy -t <total>`; -14.5 ±0.5 LUFS, true peak ≤ -1 dBTP. The raw file is kept in `work\`.
5. Sync verify (own-cut fallback below 0.9).
6. A 1 s and a 2 s contact sheet with the time burned in.
7. A `RESULT` draft with the numbers.

**Done when:** the fixture goes from source to a levelled, verified film with one command, and a forced contrast error stops it before the render (a stand-in for the render in the test).

### 3. Code blocks with their references
1. **Port the blocks in `one-go\BLOCKS.md` from Akali v9 and Nalwa v5 into the kit**, beside the Zorawar ones.
   - **People** (PAL entries): Nalwa v5, Akali, Ranjit Singh, Akbar Khan, Azim Khan, Mahan Singh, the Ghazi, Sher Singh, Naina.
   - **Animals:** the elephant, the tiger, the horses and riders.
   - **Buildings:** Jamrud fort, Harmandir Sahib, the Akal Takht, the Khyber and darbar backgrounds.
   - **Maps:** the parchment map and its marks.
   - **Props:** the cannon with its crew and muzzle, the boat of the bridge of boats.

   Keep each look exactly; change only the shape of the code (the kit's `toon()`, `FIG()`, ids, ground contact).
2. **For each block, write its card** in `kit\blocks\<group>.md`, and an entry in `kit\blocks.json`. A card holds:
   - the signature, and what it draws;
   - where its feet or base are, and its size against `FIG()`;
   - its options;
   - one usage line;
   - **its reference:** the source film, file and lines, and a reference frame in `prompts\refs\frames\` cut from the film at the moment it is on screen;
   - the library card, if any;
   - its status (`approved` or `pending approval`).
3. **Side-by-side sheets.** `kit\blocks\sheets\<id>.jpg` shows the block drawn alone by the kit beside the reference frame. Look at each one and note it in STATE (dastar, plumes, beard, dress, colours, proportions the same).
4. **Tests.**
   - `scripts\blocks.py check` fails when an export has no card, a card has no reference frame, or a module is missing.
   - One kit test per ported block: it builds alone with 0 problems and stands on its ground.

**Done when:** every block in BLOCKS.md is in the kit with a card, a reference frame and a matching sheet; `blocks.py check` is green; the stripped golden is still byte-identical.

### 4. The prompts folder, rebuilt from the 3 films
`prompts\` is what the agents read. Make it complete, exact and illustrated.
1. **Topic files.** Every file under `prompts\` (style, motion, text and framing, people, soldiers, castles, places and props, animals, weapons, maps and battles, script, respect, voice, sound) gets three things:
   - **Rules:** each as the target ("every standing figure upright, 0°"), with its reason in a clause, and the ledger id from phase 5.
   - **How the films drew it:** the block names, and one short code excerpt (≤25 lines) from the film that did it best, with the file and lines.
   - **Frames:** a good frame from the 3 films and, where a note came from a bad one, the bad frame beside it. Both live in `prompts\refs\frames\`, with the film time in the file name.
2. **New `prompts\style\transitions.md`.** It covers every transition the films use:
   - the whip-pan hit;
   - the snow gust;
   - the prayer-flag wipe;
   - fog;
   - the crane up and the pull out;
   - the iris;
   - the crossfade (≤0.3 s);
   - the punch-in.

   For each: which block makes it, when to use it (board to ground, ground to board, scene to scene, time passing), its timing, and a frame strip. **The rule:** every seam uses one of these, with no black frame, no hard jump between unrelated shots, and no crossfade over 0.3 s.
3. **New `prompts\scenes\`.** One worked example per scene in `one-go\EXAMPLES.md`, 49 in all, grouped by kind (`hook.md`, `maps.md`, `battles.md`, `sieges.md`, `court.md`, `journey.md`, `death-and-honour.md`, `legacy-and-endings.md`, `animals.md`). Each example gives:
   - what it shows and the line it served;
   - the shot list, with times;
   - the code excerpt;
   - a 6-frame strip;
   - why it works, in 3 lines;
   - which rules it satisfies.

   These are for learning, not for copying whole: the agent writes new code for every film.
4. **Sync the v6 rules into `prompts\`.** The battle beat, the fight on the map, the hat, the hook tail, फ़तेह and the edge sweep exist only in `E:\coding\shorts-github\WAR-SCENES-GUIDE.md` §12+ and `REVIEW-CHECKLIST.md`. Also pull in what `FORTS-GUIDE.md`, `ARMIES-GUIDE.md` and `CHARACTER-BIBLE.md` hold that `prompts\` lacks. Each file ends with "Seen in".
5. **`prompts\INDEX.md` becomes a routing table:** for each scene kind, the files to read, in order (its `scenes\` example, its topic files, `transitions.md`, the block cards). The scene writer reads only its row, so its context stays small.
6. **`scripts\prompts_check.py`** fails when:
   - a frame or code path in `prompts\` does not exist;
   - a block named is not in `kit\blocks.json`;
   - a rule has no ledger id;
   - a scene kind has no row.

**Done when:** `prompts_check.py` is green; every topic file has rules, code and frames; `transitions.md` and the 49 examples exist; INDEX routes every kind.

### 5. The ledger: every note as a rule
1. Write `prompts\notes-ledger.json` from `one-go\LEDGER-SEED.md`, plus every row of `prompts\process\review-checklist.md` and `E:\coding\shorts-github\REVIEW-CHECKLIST.md` not yet covered. Each entry holds:
   - `id`, `said`, `date`, `film`;
   - `rule`, `scope`;
   - `enforce` (`default` | `check` | `vision` | `open`);
   - `where`, `proof`, `prompts_file`.
2. `scripts\ledger.py` checks the ledger: every entry has an enforcement and a proof, every `check` or `vision` entry names something that exists, and every rule appears in its `prompts_file`.

**Done when:** `test_ledger.py` is green, all seed entries are in, and `ledger.py report` prints the count per enforcement.

### 6. Automatic checks in the build
1. **Tags.** Kit blocks mark what they draw with `data-k`: `flag`, `pole`, `prop`, `fig`, `fort`, `tree`, `text`, `blade`, `board`, `fight`, `mapfight`, `seam`, plus `cut-ok` for big grounded things. The stripped golden stays green.
2. **`kit\probe.mjs <out dir>`.** It loads the built project in headless Chrome (puppeteer-core is in the HyperFrames CLI's `node_modules`) and seeks every 0.5 s plus each shot start + 0.3 s. For every tagged element it records the bounding box, rotation and opacity into `out\probe.json`. At each seam it also records the mean brightness, which is how black frames are found.
3. **`kit\checks\*.mjs`.** One check per ledger `check` entry, on `probe.json` and the build data (shots, beats, mapFights, words, cues, seams). This includes the **transition checks**: every seam has a transition from `transitions.md`, no black frame, crossfades ≤0.3 s.
4. Each check is red on its LEDGER-SEED proof and green on v6. Failures go into `build-report.json` and the build's problem list.

**Done when:** every `check` entry is red on its proof and green on v6, and the fixture build reports 0 problems.

### 7. The vision model, calibrated
It judges what code cannot measure:
- the level and polish against the reference films;
- a fort that looks European;
- a hat that does not sit on the head;
- faces covered;
- the picture not showing its line;
- a fight that is not on the map;
- an empty background;
- a rough transition.
1. **`scripts\claude_cli.py`** is the only code that starts Claude.
   - It sets `--model`, `--effort`, `--output-format json`, the allowed tools and the add-dirs.
   - Values come from `env.json`, overridable by `VP_CLAUDE_MODEL`, `VP_VISION_MODEL` and `VP_CLAUDE_EFFORT`. The vision default is `claude-sonnet-5-5`.
   - `VP_CLAUDE_CMD` is the test stand-in.
   - It logs `usage` and `total_cost_usd` per call to `logs\claude-usage.jsonl`.
   - `script_agent.py` and `video_agent.py` switch to it.
2. **`agents\vision-items.json`.** One item per ledger `vision` entry, plus a **level item**: "Is this shot at the level of the reference frames for its kind (people, depth, detail, polish)?" Each item holds the question, what pass looks like, what fail looks like, and the ledger id.
3. **`scripts\vision_review.py --frames <png...> --items <ids> --context <shot json> --refs <frames>`** runs a fresh, read-only session (the Read tool only) through the prompt `agents\vision-review.md`.
   - It returns `review.json`: per frame and item, `pass` | `fail` | `unsure`, with a one-line note, the region and a suggested fix.
   - The model gets the frames (540×960, time burned in), the line in Hindi and English, the shot's plan, the rules, and 2–3 reference frames of the same kind from `prompts\scenes\`. It never sees the code.
   - For seams, it gets a strip of 6 frames across the cut.
4. **Calibration set `one-go\calibration\`.**
   - **Bad frames:** those LEDGER-SEED lists, plus 6 frames of the flat Khyber test (each must fail the level item).
   - **Good frames:** 20 or more from the 3 films (they must pass).

   Tune `vision-review.md` until it meets the bars below. If Sonnet misses an item, try Opus for that item only and record the cost.

**Done when:**
- `test_vision_review.py` (stand-in) is green;
- on the real calibration set every bad frame fails its item, and there is at most 1 false fail per 20 good frames;
- the accuracy and the cost per film are in STATE.

### 8. The shot plan: storyboard, story facts, timing without the voice
1. **`video\storyboard.json`.** It has one scene per line, and for each shot:
   - the word anchors (`w('word', nth)`) and the kind;
   - the blocks and cast ids, plus anything new to draw, with a reason;
   - the layers in depth;
   - the figures (how many, what they do);
   - the camera move;
   - the transition in (from `transitions.md`);
   - the texts and sound cues;
   - the source.

   Each battle carries:
   - `mode`: `map` | `ground` | `both`;
   - `outcome`: `stormed` | `surrendered` | `routed`;
   - `present`: people with their dates;
   - `symbols`: allowed for the year.

   The default `mode` is `map` for a campaign-map battle and `ground` for the film's set-piece battle (Razz, 06-Dec).
2. Write **`agents\examples\storyboard-zorawar.json`** by hand from v6, all 10 scenes, as the format and density reference. Add an Akali v9 and a Nalwa v5 storyboard for 2 scenes each.
3. **`agents\storyboard.md`** (the prompt). Its inputs are:
   - the brief and the script;
   - the lines and words;
   - the dossier;
   - `prompts\INDEX.md` and the files it routes to;
   - `kit\blocks.json` with its cards;
   - the example storyboards.
4. **`scripts\storyboard_check.py`** refuses:
   - unknown blocks or cast;
   - anchors not in the line;
   - shots under 1.2 s or over 5 s;
   - the depth bar not met (per 10 s: 3+ shots, 2.5+ texts, 5+ sound cues; a camera move in every shot; a figure in 70%+ of the shots);
   - a board with no fight after it;
   - an approved look drawn new;
   - a burn after a surrender;
   - a dead person present;
   - a symbol before its time;
   - adjacent shots with the same setting and cast;
   - a line's named person or thing not shown;
   - a seam with no transition.
5. **Draft timing.** `scripts\draft_words.py` writes `words.json` from the script at `VOICE_PACE = {"elevenlabs": 2.45, "scratch": 2.0}` words per second. When Whisper times the real take, the same scenes re-flow. Battle holds are paid from tails and the ending hold (as `zorawar-pauses-v6.py` did).
6. **Consistency eval.** Run the storyboard agent twice on the Zorawar script.
   - Both pass the check.
   - They use the same kinds of shot for ≥80% of the lines.
   - Battle modes match.
   - Every shot has a transition.

   Rerun it after any prompt change.

**Done when:**
- the hand-made storyboards pass;
- four mutants fail (Zorawar at Chushul, fire at Skardu, a Khanda in 1841, a board with no fight);
- the fixture builds from draft timings and from the real words with no scene edits;
- the consistency eval passes.

### 9. Scenes: write fresh, check, look, fix; then the whole film
For each scene in order:
1. **Write** (`agents\scene-writer.md`, a fresh Sonnet session). It reads, in this order:
   1. the scene's storyboard and words;
   2. its row in `prompts\INDEX.md` and the files there (the closest worked example, the topic rules, `transitions.md`);
   3. the cards of the blocks and cast it uses;
   4. `film.json`.

   It writes **new** code in `film\scenes\<id>.mjs`, drawing with the blocks. A new drawing goes in `film\cast.mjs` or `film\new-blocks.mjs` with its own test (ground contact, proportions against `FIG()`).
2. **Build** with all checks: 0 problems.
3. **Look.** Stills of every shot at +0.3 s and at its middle, plus a 6-frame strip across each seam.
4. **Vision review** with the items for the scene's kinds, the level item, and the reference frames from its `prompts\scenes\` example.
5. **Fix.** The writer gets the problems and the review back. Up to 3 rounds, then list what is left.

**After all scenes:**
- the probe at every 0.5 s over the whole film;
- the vision review on the 2 s sheets and every seam strip;
- the depth bar per scene;
- `make_film.py --draft`.

**Self-review gate.** `video\review\SELF-REVIEW.md` lists every ledger entry as pass, fail or not applicable, with its evidence (a check output or a frame). The film goes to Razz only when it has no fail, or with each fail under "Waiting on Razz".

**Promotion.** A new drawing Razz approves gets a card, a reference frame and a `blocks.json` entry (phase 3 steps), so the next film can use it.

**Done when:** a scene seeded with three faults (a flag off the edge, a fort lifted 40 px, a 0.8 s crossfade) is fixed by the loop without a person, and SELF-REVIEW exists for the test film.

### 10. Notes in, film out
1. **`scripts\where.py <film dir> 1:21-1:27`** prints, for the window: the scene, the shots with their film times, the blocks, the words, the battle mode, and the scene file's lines.
2. **`scripts\note.py "<Razz's words>" --at 1:21-1:27`** does three things:
   - writes a draft ledger entry and the rule into its `prompts\` file;
   - writes a failing test from the template (the shape of `tools\test-zorawar-mapfights-v6.mjs`, with ids from `where.py`);
   - adds a row to `video\NOTES.md`.

   The fix goes into the block, the prompts rule or the storyboard default where possible, not only into this film.
3. **`scripts\deliver_film.py <film dir> --go`** runs only on Razz's go.
   - It makes an upload copy if the film is over 300 MiB.
   - It HEADs the R2 key first and never overwrites silently.
   - It uploads with `E:\clipper\deliver.py upload()` to `clips/<film>/<file>`, then HEADs again. If R2 is off, it uses rclone to `gdrive:YouTube Shorts/` and says so.
   - It writes `video\DELIVERY.md`: the link, a bio, sources from the dossier, a description in Hindi and in English, hashtags and the CC BY credits. Use the shape of `E:\coding\shorts-github\zorawar-singh\DELIVERY-v6.md`.
   - It emails that text to Razz when the Gmail connector is signed in; otherwise it leaves the file and says so.

**Done when:**
- `where.py` maps "1:21-1:27" and "2:31-2:35" (v6-round-1 timing) to tibet F1 and legacy B2, red then green;
- `note.py` makes a red test from that note;
- `deliver_film.py --dry-run` reproduces the v6 DELIVERY text.

### 11. Wire it into the pipeline (n8n, the findings page, the voice)
What exists today (checked on 06-Dec-2026):
- The n8n workflow `n8n\video-pipeline.json` runs: checks → form → save brief → disk-space check → install & start → research → script → show findings. It ends there.
- The findings page's **Approve** button (`gui_server.py`) only sets the stage "script approved". Nothing starts the video.
- The video step runs only by hand (`run_all.py --approve`, `video_agent.py <run> --approve`).
- `pipeline\make_video.py` is an older orchestrator that n8n does not call.

Steps:
1. **`video_agent.py`** keeps its command line, its approval gate and its output JSON. Inside, it runs phases 8–9, then `make_film.py --draft` with the scratch voice. The blank-page scene prompt goes.

   New stages: `storyboard ready`, `scenes built`, `self-review passed` (or `self-review: N open`), `waiting for voice`, `film ready`.
2. **The findings page:**
   - **Approve** starts the video agent in the background.
   - The run page shows the stage log, the storyboard table, the stills, the vision verdicts, SELF-REVIEW and the film's path. Nothing plays by itself.
   - A **notes box** runs `note.py`.
   - A **Go** button runs `deliver_film.py --go`.
3. **The voice.** When the brief's voice is ElevenLabs:
   1. The agent writes the one-take text (`prompts\audio\voice.md`), sets `waiting for voice` and stops.
   2. When `voice\take.mp3` appears, the next run cuts it into lines, times the words, splices the फ़तेह take where the script has it, rebuilds with the real timing and renders.
4. **n8n** stays as it is, except that the form's "OmniVoice" option is renamed "Scratch voice (edge-tts; drafts and timing only)", with `save_brief.py` mapping old briefs. The import replaces the workflow n8n holds, so it is a gate: ask Razz, then follow the import steps in `TASK-film-builder.md` "Where things are".
5. **`pipeline\make_video.py`:** grep that nothing calls it, then move it to `pipeline\old\` with a one-line note.

**Done when:** with stand-ins, Approve starts the video agent, the notes box makes a draft ledger entry and a failing test, and Go runs the delivery dry run; the 107 old tests and all new tests are green.

### 12. Acceptance
1. **Zorawar from its script.** Build from `narration` + `RESEARCH.md` + `words.json` through phases 8–9, with no hand edits. It passes when:
   - every check is green;
   - the vision review passes, including the level item;
   - the depth bar is met;
   - the 2 s sheet beside v6's sheet shows the same kinds of things (people, armies, forts, maps, fights) at the same quality.
2. **A new film of 2:30**, started the way Razz will start it: the n8n form, then Approve, with the scratch voice. Use the topic Razz names; if none, "Maharaja Ranjit Singh and the capture of Multan". Then rerun the Khyber test and put its sheet beside the old flat one.
3. RESULT gets, for each film:
   - the per-scene numbers;
   - checks, ledger and vision results;
   - the fix rounds used;
   - length and loudness;
   - Claude calls and cost;
   - the local path.

**Done when:** RESULT has both runs, and Razz has the paths to watch in VLC. The aim: one round of notes from Razz on the new film, all of them taste, none that a rule should have caught. Then stop.

## Prompt shape (every file in `agents\`)
1. Role and result, in two lines.
2. Inputs, as numbered paths in reading order (files, not pasted text).
3. The output contract, with a small filled-in example.
4. Steps, each ending on its done-when.
5. The bar: the rules that apply, each as the target with its reason, and the reference frames to match.
6. A self-check list to tick before replying.
7. The reply: `DONE`, or one JSON line.

Placeholders are `{{name}}`, filled by Python. Each prompt stays under about 150 lines and points to `prompts\`, the block cards and the examples. Prompts live in git, and the consistency eval reruns after any change to them.

## Where things are
| What | Where |
|---|---|
| Pipeline code and tests | `n8n\scripts\` (`video_agent.py`, `script_agent.py`, `run_all.py`, `research_agent.py`, `gui_server.py`, `library.py`) |
| Runs | `pipeline\runs\<run id>\`; database `pipeline\runs.db` |
| Razz's taste | `prompts\` (INDEX.md first); ledger `prompts\notes-ledger.json` (phase 5) |
| Zorawar v6 (golden) | `E:\coding\shorts-github\zorawar-singh\` (`gen-v6\`, `v6\`, `renders\zorawar-singh-v6.mp4`, `RESEARCH.md`, `DELIVERY-v6.md`) |
| Akali Phula Singh v9 | `E:\coding\shorts-github\tools\akali-generator.mjs`, `tools\akali-assets.mjs`; film `akali-phula-singh\renders\akali-phula-singh-v9.mp4` |
| Hari Singh Nalwa v5 | `E:\coding\shorts-github\tools\nalwa-generator.mjs`; film `hari-singh-nalwa\renders\hari-singh-nalwa-v5.mp4` |
| Old builds and renders (fixtures) | `zorawar-singh\v3\`, `v4\`, `v5\`; `renders\zorawar-singh-v3-scratch.mp4`, `-v4-scratch.mp4`, `-v5.mp4`; `work\v6\zorawar-singh-v6-round1.mp4` |
| Guides not yet in `prompts\` | `E:\coding\shorts-github\WAR-SCENES-GUIDE.md`, `FORTS-GUIDE.md`, `ARMIES-GUIDE.md`, `CHARACTER-BIBLE.md`, `REVIEW-CHECKLIST.md` |
| Notes by round | `E:\coding\shorts-github\RESULT-zorawar-v3.md` … `v6.md`, `RESULT-akali-v4.md` … `v9.md`, `RESULT-nalwa-*.md` |
| Answer key, blocks, examples, traps | `one-go\LEDGER-SEED.md`, `one-go\BLOCKS.md`, `one-go\EXAMPLES.md`, `one-go\GOTCHAS.md` |
