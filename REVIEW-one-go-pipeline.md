# Can the pipeline make a film like Zorawar v6 in one go (voice excluded)? Findings and fixes

> These findings are turned into a plan in `TASK-one-go.md` (06-Dec-2026). That file is the one to run.

Written 06-Dec-2026 by Opus, at Razz's request, after Zorawar v6 was finished by hand. It looks at what the pipeline does today, what it actually took to make Zorawar v1-v6, and what has to change. It amends `TASK-film-builder.md`; it does not replace it.

## The goal, in Razz's words
"I tell a video idea, it generates a video like this, refined." And: "the changes I suggested, I want them automated so I don't have to keep going back and forth."
So the bar is not "a draft". It is a film at Zorawar v6 quality where **every note Razz has ever given is already applied** before he sees it. His time goes only on new taste and the voice.

## How his notes stop coming back: the notes ledger
1. **One ledger of every note**, across all films (Zorawar v1-v6, Akali, Nalwa): `prompts\notes-ledger.json`. Each entry holds what he said, when, the general rule ("every flag and pole inside the frame", not "move pennant g-p1"), its scope (all films, battles, maps, people, text), how it is enforced, and its test.
2. **Enforced in three ways, strongest first:**
   - **Kit default:** the right thing happens without anyone remembering. Examples: a flag near an edge flips its cloth inward by itself; a fort is always drawn with its footing; every move ends with figures upright; a campaign-map battle uses the on-map fight.
   - **Build check:** the build refuses the film (F4 table below).
   - **Review item:** only for what needs eyes, judged by the reviewer from snapshots, pass or fail.
3. **Self-review before he sees it.** The agent runs every ledger check and fixes the film itself. A film goes to Razz only when the ledger is all green, or with the open items listed.
4. **Every new note feeds the ledger.** When he says "1:21-1:27 fight only on map", the system finds the shots (`where.py`), fixes this film, and writes the general rule plus its test into the ledger. The next film cannot repeat it. This is the back-and-forth he wants gone.
5. **Seeding it:** the ~40 Zorawar notes listed below, `REVIEW-CHECKLIST.md` (75 items), `prompts\process\review-checklist.md`, and the Akali and Nalwa notes. Each becomes a ledger entry, with its enforcement marked "default", "check", "review" or "not yet".

## Verdict
**No, not today.** The finishing steps are scripted, but the film itself is not. Every Zorawar scene was written by hand as generator code, over six versions and about 40 of Razz's notes. The pipeline's video agent writes raw HTML from a blank page, which produced the flat Khyber test. `TASK-film-builder.md` points the right way (kit, storyboard, scene loop), but it has not started (no `STATE-film-builder.md`). It also copies the **v4** generator, which is now two versions and many rules behind.

## What exists and what is missing
| Step | Today | One go needs |
|---|---|---|
| Research, script | `research_agent.py`, `script_agent.py` (pipeline) | OK; the storyboard also needs per-battle story facts (below) |
| Voice | ElevenLabs by hand; edge-tts scratch; Whisper words | Out of scope. Needed: draft timing without a voice, and automatic re-timing when the take arrives |
| Storyboard | none | `storyboard.json` plus a checker (plan phase 5) |
| Scenes | `video_agent.py`: one Claude session writes `compositions/nNN.html` from a blank page (3 scenes, 65 KB of HTML on the Khyber run) | Kit code per scene, written, built, looked at and fixed one scene at a time (plan phase 6) |
| Kit | Zorawar `gen-v6/`: 3,181 lines (scenes 1,022, rig 620, engine 409, war 320, settings 293, build 208, fight 127, mapfight 116) plus `lib/forts.mjs`, `lib/armies.mjs` | Shared, documented, tested; the plan copies gen-v4 (2,660 lines) |
| Taste checks | 20 problem checks in `build.mjs` and 6 Zorawar-only tests; `REVIEW-CHECKLIST.md` has **75** items, most checked by eye | Most of the 75 as machine checks in the kit build |
| Finish | build, check, render, level, verify all exist but are run by hand, one at a time | One command, stopping on the first failure |
| Delivery | R2 by `E:\clipper\deliver.py upload()` (300 MiB wrangler limit); email by hand | Same, only after Razz's go, with the email text generated |

## Why one go fails today (with evidence)
1. **Blank-page scenes.** `video_agent.py` `build_scene_prompt()` asks for raw `<template>` HTML. Razz's films are generator code (rig, settings, war kit, engine, word-timed build). This is the cause of the flat test, and the plan already says so.
2. **The plan's kit is stale.** Built after v4 and missing from the plan: `fight.mjs` (`groundFight`, `burning`), `mapfight.mjs`, `dograFort` / `toWorld` in `lib/forts.mjs`, `punch`, the strong `whip`, the battle-hold and tail checks in `build.mjs`, `tools/zorawar-splice-v6.py`, `tools/zorawar-pauses-v6.py`, the contrast fix, and the edge rules.
3. **Razz's taste lives in prose, not checks.** Notes by version: v1 painted plates rejected ("like version 5" puppets wanted); v4 tilted men (a `jog()` lean never reset), floating forts, thin march, no push-back, a reversed sword; v5 thin map, the intro said twice, Napoleon missing, a poor tank, no Waheguru ending; v6 the hat gap, a redundant hook shot, a European-looking fort, battles never seen, the hook running long, फ़तेह said wrong, a cairn half outside the frame, 12 flags cut by the edge; round 2, fights at Gartok and Chushul on the map only. Most are **geometry or grammar** rules a build can check. Each was caught by Razz watching, which is why each film took several rounds.
4. **The existing tests are tied to one film.** `test-zorawar-edges-v6.mjs` reads `pennant('id', x, …)` calls out of `scenes.mjs` with a regex. `test-zorawar-mapfights-v6.mjs` knows the ids `t-mf` and `g-mf`. They protect Zorawar, not the next film.
5. **Battle grammar now has two modes and no switch.** The v6 rule "board, then a cut-away ground fight" and Razz's later "fight only on the map" (Gartok, Chushul) both exist. Nothing in the data says which battle gets which, so an agent cannot know.
6. **Story facts decide the picture, and they sit in RESEARCH.md prose.** No fire at Skardu (it surrendered), Zorawar absent at Chushul (dead by 1842), no Khanda on 1841 flags, the Nishan Sahib always upright, "कहते हैं" for tradition. They were applied by hand.
7. **New cast and buildings need a design loop.** Napoleon's hat and the Dogra fort each took a reference lookup (Commons), a drawing, a test, a side-by-side, and Razz's approval before a library card. The pipeline has no step for "the library has no card for this".
8. **Timing needs the voice.** Scenes anchor on `w('word')` from Whisper on the real take. Holds for fights were made by inserting silence (the pauses tool) and paying for it from tails, inside a fixed 178.000 s. None of this runs without a person deciding.
9. **The whole-film look is checked by eye.** This session: a contact sheet of every second, then every 2 s. `hyperframes check` samples only 5-9 frames: it caught one contrast failure by luck (mid-whip at 49.4 s) and cannot see a flag off the edge.
10. **Notes arrive as timestamps.** "01:21 1:27 … fight only on map" was mapped to tibet shot F1 and legacy B2 by hand from `timing.json`.
11. **Paths are fixed to one PC layout.** The HyperFrames CLI is borrowed from `hari-singh-nalwa\node_modules`, ffmpeg from the hermes folder, `py -3.13` is broken; each task file repeats them.

## Fixes, in order
Every fix is test-first (red, then green), as in the plan.

**F1. One command for the finish** (small; do first).
`make_film.py <film dir>` runs build → `hyperframes check` (stops on errors) → `render -q delivery` → loudness (measures, then gain plus a limiter to -14.5 LUFS and true peak at -1 dBTP or lower, `-c:v copy -t <total>`) → the sync verify (own-cut fallback below 0.9 matched, as fixed in v6) → 1 s and 2 s contact sheets → a RESULT draft with the numbers.
*Done when:* Zorawar v6 goes from source to a levelled, verified film with one command, and a forced check error stops it before the render.

**F2. One environment file.** `env.json`: the HyperFrames CLI pinned at 0.9.37 in `E:\video automation\kit\node_modules`, ffmpeg, python, `HF_HOME`, `TMP`; a preflight prints what is missing. *Done when:* the task files stop repeating paths.

**F3. Rebase the kit on gen-v6, not gen-v4.** Change plan phase 2: copy `gen-v6` (engine, rig, settings, war, fight, mapfight, words, build), `lib/forts.mjs`, `lib/armies.mjs`, and the splice, pauses and verify tools. The golden test builds byte-identical to `zorawar-singh\v6\` (178.000 s). *Done when:* golden green.

**F4. Razz's notes become kit checks** (the core fix). Generalise into `build-report.json` and the build's problem list, measured on the built DOM at 1 s steps (headless, using the HyperFrames page) instead of regexes on one film's code:
| Check | From note |
|---|---|
| Every building, figure, tree, flag pole and prop with a base stands on its ground line (no gap, no float) | floating forts v4, hat gap v6 |
| Standing figures end each move upright (0°) | tilted men v4 |
| Flags, poles and props inside 0-1080 px unless tagged `cut-ok` (big grounded things) | cairn, 12 flags v6 |
| Every id unique per composition | v6 edges |
| Text contrast at least 3:1 on every sampled frame; hold at least 0.5 s + 0.3 s per word | contrast v6, 7 line_unread warnings |
| Army density per frame (men per rank, ranks per march) | thin march v4 |
| Blades widest at the guard (a rig assertion) | reversed sword v4 |
| No two adjacent shots with the same setting and cast | intro twice v5, hook shot C v6 |
| Each scene cuts 0.4-1.6 s after its last word; exact total | hook tail v6 (exists) |
| Battle grammar per battle mode (F5); hold at least 1.0 s; fight at least 1.5 s; falls, recoil, burn when stormed | battles v6 (exists, Zorawar ids) |

*Done when:* each check is red on the Zorawar version that had the problem (v4, v5 or v6 source) and green on v6.

**F5. Story facts and battle mode in the storyboard.** Each battle in `storyboard.json` carries `mode` (`map`, `ground`, `both`), `outcome` (`stormed`, `surrendered`, `routed`), who is present (dated, so a dead leader cannot appear), and the flags and symbols allowed for the year. The checker refuses a burn after a surrender, a dead man in a fight, or a Khanda before its time. Default `mode` per Razz: `map` for campaign-map battles, unless he says otherwise. *Done when:* the Zorawar storyboard (written by hand as the example) passes, and a copy with Zorawar at Chushul or fire at Skardu fails.

**F6. The "no card yet" step.** When the storyboard names someone or something with no library card, the agent finds references (Wikimedia Commons), draws a kit function, writes its test (proportions, ground, parts), makes a side-by-side sheet, marks it `pending approval` and carries on using it. Razz's approval writes the card. *Done when:* Napoleon and the Dogra fort could have been made this way (redo one as the test).

**F7. Timing without the voice, and re-timing with it.** Draft word times from the script at `VOICE_PACE` (plan phase 1). Scenes keep anchoring on words, so they re-flow when Whisper times the real take. The build plans a silence budget for battle holds and pays it from tails and the ending hold inside the fixed total, as the v6 pauses tool did by hand. *Done when:* Zorawar builds at 178.000 s from draft timings, and again from the real `words.json` with no scene edits.

**F8. The per-scene loop, plus a whole-film sweep.** Plan phase 6, using the F4 checks before any look by eye, then the reviewer with `REVIEW-CHECKLIST.md` as pass or fail items. After all scenes: the 1 s sweep and the depth bar for the whole film. *Done when:* a scene that breaks a rule is fixed by the loop without a person.

**F9. Notes intake.** `where.py 1:21-1:27` lists the scene, shots, words and generator lines in that window. A note becomes a failing test from a template (the `test-zorawar-mapfights-v6.mjs` shape). *Done when:* Razz's round-2 note maps to `tibet F1` and `legacy B2` automatically.

**F10. Delivery after the go.** `deliver_film.py`: size check (over 300 MiB makes an upload copy, as Akali v9), `deliver.py upload()` to `clips/<film>/<file>`, a HEAD check, and the email text (bio, sources, description, hashtags) built from the dossier and script. It runs only when Razz says go. *Done when:* the v6 delivery could be done by it.

## Acceptance: make Zorawar again from its script
The strongest proof is to rebuild Zorawar from `narration` + `RESEARCH.md` + the existing `words.json`, with no hand edits to scenes. Pass when:
- every v6 test and kit check is green, and the depth bar is met in each scene (Zorawar v3: 56 shots, 62 texts, 116 sound cues, 68 camera moves in 178 s);
- the 2 s sheet beside v6's sheet looks the same in kind: people, armies, forts, maps and fights in the same places;
- then a new topic (the plan's acceptance film), where Razz's notes on the first draft are counted. The aim is one round of taste notes, and none that an existing check should have caught.

## What stays with Razz
The voice take; approving new cast and buildings before they become cards; taste notes (each one then becomes a check, so it is not repeated); the go before anything reaches R2.

## Suggested order
0. **Version control first.** Neither `E:\video automation` nor `E:\coding\shorts-github` is a git repository today (checked 06-Dec). Put `E:\video automation` (pipeline, kit, ledger, tests) in a **private** GitHub repo. Renders, voice takes, Pixabay sounds and third-party references stay out (`.gitignore`). Each rule and test then has a history, a bad change can be rolled back, and CI can run the kit tests and the golden test on every change.
1. F1, F2 (immediate use).
2. F3 (the kit on v6, golden).
3. **Seed the ledger** and F4 (the checks it needs), then F9 (notes intake that writes new ledger entries).
4. F5 + F7, then F6, then F8.
5. F10, then acceptance.

Update `TASK-film-builder.md` phases 2, 5, 6 and 7 to match before a session starts on it.
