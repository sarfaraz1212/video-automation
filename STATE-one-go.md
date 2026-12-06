# STATE: one-go pipeline (resume here)

Resume: `claude --model claude-sonnet-5-5 --effort high "Read TASK-one-go.md and complete it. Read STATE-one-go.md if it exists to resume. Write the report to RESULT-one-go.md and the handoff to STATE-one-go.md"`

Updated: 06-Dec-2026 (session 1, after phase 3)

## Where I am
- **Phases 0, 1 and 3: DONE.** **Phase 2: built and unit-tested; the real run on the fixture is not proved yet** (see "Open in phase 2").
- **Next: finish phase 2** (decide the check settings from the timing run in `pipeline\tmp\check-timing.log`, then one real `make_film.py --draft` on `pipeline\tmp\fx-film` and the forced-contrast-error demo), then phase 4 (prompts), 5 (ledger), 6 (checks/probe), 7 (vision), 8 (shot plan), 9 (scenes), 10 (notes/deliver), 11 (wire n8n/gui), 12 (acceptance).

## Phase log
| Phase | Result |
|---|---|
| 0 | Repo https://github.com/sarfaraz1212/video-automation (private, main, pushed). `env.json` + `scripts\envcfg.py` + `scripts\preflight.py`; preflight prints all OK. HyperFrames 0.9.37 pinned in `kit\package.json`, installed in `kit\node_modules` (npm cache on E:). Baseline 107 old tests green. |
| 1 | Kit in `kit\`: `engine rig settings war fight mapfight measure` verbatim (only `settings.mjs` import path changed to `./lib/forts.mjs`), `lib\forts.mjs armies.mjs`, `film.mjs` (= words.mjs generalised), `sfx-table.mjs`, `build.mjs <film dir> [--out dir]` with every v6 check. Fixture `kit\fixtures\zorawar\` (v6 scenes.mjs with imports into the kit, film.json, narration, voice, plain originals, fateh take, golden hashes). **Golden: index.html + timing.json + 10 compositions byte-identical to `zorawar-singh\v6\`** (sha256 in `golden\golden.json`, plus a direct byte compare with the source when present); stripped-golden test (data-k removed) also identical. Fixture prints `total 178.000 s, 5340 frames at 30 fps` and `0 problems`. Tools in `kit\tools\`: `film_words.py`, `splice_fateh.py`, `pauses.py`, `verify_sync.py` (+ `fetch_sfx.py`, `golden_hashes.mjs`), with ported tests. |
| 2 | `scripts\make_film.py <film dir> [--draft]`: build, check, render, loudness (plan_gain to -14.5 LUFS, true peak <= -1, alimiter only if needed), sync (>=70% words timed, median <= 0.15 s, p95 <= 1.0 s), review sheets (1 s and 2 s), `RESULT-draft.md`, `make-film.json`. Pure helpers `at_list parse_ebur128 plan_gain loudness_ok check_findings sync_ok` and the whole flow with a fake runner are tested (`test_make_film.py`, 15). `scripts\fixture_film.py stage(dest)` stages a runnable copy of the Zorawar fixture. Also built: `kit\build.mjs` writes `build-data.json` (seams) and the engine records transitions (golden unchanged); `kit\tools\usage.mjs` (which blocks each shot uses, with first-call args) and `kit\tools\draw_block.mjs` (draw a block alone). |
| 3 | 166 blocks (124 from Zorawar v6 + 42 ported) in `kit\blocks.json`, 9 group cards `kit\blocks\<group>.md`, 166 reference frames `prompts\refs\frames\<film>-<block>-<mmss>.jpg`, 166 sheets `kit\blocks\sheets\<id>.jpg` (88 drawn beside the reference, 78 reference only: Scene-takers, data, animated-in or hidden blocks). `python -I -X utf8 scripts\blocks.py check` is green. Ported from Nalwa v5: the cast (nalwa, nalwaYoung, ranjit, akbar, azim, mahan, ghazi, mother) as palettes in `kit\rig.mjs` plus Nalwa headwear (dastar, nalwa, royalN, afghan, chadar), gold armour, shawl, robe stripe, painted dhal, gold vambrace, blind eye, young beard and `khanda()` (all additive: golden still byte-identical); wrappers in `kit\cast.mjs`; props in `kit\nalwa\props.mjs` (tiger, cannon, nishan, Afghan banner, Jamrud fort, parchment map, swords mark, rupee, Khyber / darbar / jungle backgrounds, throne). Ported from Akali v9: `kit\akali\index.mjs` + `assets.mjs` copied from the generator (its own `person()` rig: Akali ji, young Phula, Naina, nihang, Sher Singh and Nalwa in `rjToon`, riders, army, throng, elephant, Akal Takht, Harmandir Sahib, bungas, forts, cannon, boat, water, dumala, talwar). |

## Test counts (run `python -I -X utf8 scripts\run_all_tests.py`; `--quick` skips node)
| Suite | Files | Tests |
|---|---|---|
| n8n\scripts (old) | 11 | 107 |
| scripts\ (preflight 9, make_film 15, blocks 18) | 3 | 42 |
| kit\tools (splice, pauses, verify_sync) | 3 | 57 |
| kit node (golden 5, build-checks 7, build-data 5, usage 5, draw-block 7, ported 6) | 6 | 35 |
| **Total** | 23 | **241, all green** |

## How things work now (read before editing)
- **Film dir layout** (what `kit\build.mjs` reads): `film.json`, `narration\{words,lines}.json`, `voice\<line id>.mp3`, `scenes.mjs` (one `SCENES(ctx)`) **or** `scenes\<id>.mjs` (default export `fn(ctx)`), optional `cast.mjs`. ctx = `{sfx, scenes, DUR, W, RIVERS, open, film, OFF}`; `open(id)` returns `[Scene, w(word, nth)]`. Output goes to `<film dir>\project\` (or `--out`): `index.html`, `compositions\`, `assets\`, `timing.json`, `build-report.json`, `build-data.json`, `hyperframes.json`, `package.json`, `meta.json`.
- `film.json` keys: id, createdAt, fps, total, lead, order, line, tail, endingHold, tailRange{default,<scene>}, expectShots, battle{hold,fight}, voiceLufs, haze{"a|b"}, pauses{line:[[word,nth,secs]]}, fatehLines.
- **Per-scene files import the kit** by relative path. For films outside `kit\`, phase 9 must generate a `kit.mjs` shim in the film dir that re-exports the kit by absolute file URL (same module identity as the build's own imports).
- Kit test command on **Node 24: `node --test "kit/test/*.test.mjs"`** (a bare directory `kit\test` fails: it is treated as a file). `kit\package.json` has a `test` script but it uses the bare form; fix it if used.
- sfx files are not in git: `python -I -X utf8 kit\tools\fetch_sfx.py` copies them from the shorts repo (27 files). The build refuses to run without them.
- Tools' CLI: `splice_fateh.py <film> <line> [--take x.mp3]`, `pauses.py <film> <line> <word> <nth> <secs> | --all | <line> --undo`, `film_words.py <film> [line...]` (needs the Whisper GPU model), `verify_sync.py <film> <render.mp4> <out.json>`.
- Blocks: `blocks.py scan|frames|cards|sheets|check`. `kit\blocks.json` is generated from the kit modules listed in `kit\blocks\scan-config.json`, the group table in `one-go\BLOCKS.md`, `extra_groups` (ported blocks), the usage map `usage-zorawar.json` and `overrides.json` (hand-written text, references of the other films: `reference: {film, time, scene}`). Blocks of the other films are drawn with `kit\blocks\draw-args.json` (the scan does not treat it as usage). To add a block: export it from a listed module with a comment above it, give it a group in `extra_groups`, a reference in `overrides.json`, args in `draw-args.json`, then `scan`, `frames`, `cards`, `sheets`, `check`.
- Every Python script reads tool paths from `env.json` via `scripts\envcfg.py`. Set `TMP`/`TEMP` to `E:\video automation\pipeline\tmp` in the shell for tests (`child_env()` does it for children).

## Open in phase 2
- `hyperframes check` is very slow on the 178 s fixture: the first real run (craft pass on, `--at-transitions`, 171+ samples) did not finish in 11+ minutes and was killed by a session restart. `check --help` shows `--no-craft` (skips the craft pass) and `--budget <ms>` (stop and report what it found). A timing run without craft is in `pipeline\tmp\check-timing.log` (293 samples). Decide: default `--no-craft` plus `--budget 8m`, craft only for delivery (our own phase 6 checks cover dead stretches). Then run `make_film.py pipeline\tmp\fx-film --draft` once for real (log to a file; run it in the background) and the forced contrast error (a pale text on a pale sky in the staged copy: the run must stop at `check` before `render`).

## Phase 3 notes
- Reference times were read off contact sheets; the tile labels run about 1 s behind the real frame, so a few were moved by +1.5 s. Weak references (cannon in Nalwa, hill fort not on screen in v9, Afghan mother not on screen) are said so in the card note.
- Visual comparison of the ported people against the film frames: Nalwa (dastar with three plumes, grey beard over the coif, red chola, gold plate), young Nalwa, Ranjit (royal turban with kalgi, left eye closed), Akbar, Azim, Mahan and the ghazi match the film's frames; Akali ji, young Phula, Naina, nihang, Sher Singh and Nalwa-in-Akali match v9. Known small differences: toon boots are the kit's ellipses, not Nalwa's turned toe; the Afghan mother has no film frame.
- `draw_block.mjs` moves a block drawn off-frame into view for its picture, reports `ink` (share of non-background pixels), skips non-markup returns. `blocks.py sheets` shows the reference alone when the drawing is blank (arrow, label, stamp, stars, contactShadow, swords mark, rupee, which draw nothing at rest).

## Decisions and deviations (so the next session does not redo them)
- `.gitignore` = GOTCHAS list + `n8n/searxng/settings.yml` (holds a local `secret_key`), `n8n/logs/`, `n8n/downloads/`; `**/assets/sfx/*.*` with `!CREDITS.txt`; `!kit/fixtures/**/*.mp3` so the fixture voice clips (Razz's, private repo) are tracked.
- `.gitattributes` is `* -text`: no line-ending conversion (golden bytes).
- Chrome for the probe: HyperFrames' headless shell already sits in `C:\Users\admin\.cache\hyperframes\chrome\...` (a cache from before this task); `env.json` points at it. Nothing new was installed on C:.
- Rivers file (7 MB, public domain) is committed at `kit\assets\rivers\`.
- The golden covers `index.html`, `timing.json` and `compositions\*.html`. `hyperframes.json` is copied from `kit\template\`, `package.json` is generated from the template (name = film id), `meta.json` from film.json. Any change to `kit\rig.mjs` and the other kit modules must keep the golden green: new template pieces go inline (`${x}` that is an empty string) so no whitespace is added.
- Bash tool resets its cwd each call: use absolute paths and `cd` inside each command. **A `python` heredoc through Bash turns `\\` into `\` and so `\t` into a tab: write text with Windows paths using the Write or Edit tools, never in a heredoc.** Scratchpad: `C:\Users\admin\AppData\Local\Temp\claude\s\634518351860\scratchpad\` (`montage.py <out> <cols> <cw> <ch> imgs...` tiles images).

## Requests from Razz added mid-task (must be built)
- **Per-film fixes file from the vision model (asked 06-Dec, during phase 2).** Whenever the vision model reports anything, write a `.md` of fixes **for that film only**, not the overall notes ledger: `<film dir>\review\FIXES-<film id>.md`, one row per finding (time, scene, shot, what is wrong, which rule or ledger id, the fix to make, status open/fixed). Re-running the vision review updates it (rows already fixed stay, new ones are added, gone ones are marked fixed). Build it in phase 7 (`vision_review.py`) with a test first; the scene loop in phase 9 reads it and the self-review gate (phase 9) must show it empty or each open row under "Waiting on Razz". The global ledger (`prompts\notes-ledger.json`) stays for rules that apply to every film; a finding that is a new general rule goes to the ledger through `note.py`, not into this file.

## Gates hit (waiting on Razz)
- none yet. Known ahead: R2 is off (Cloudflare 10042) so delivery uses rclone to `gdrive:YouTube Shorts/`; the n8n import in phase 11 needs his go.

## Open questions
- none.
