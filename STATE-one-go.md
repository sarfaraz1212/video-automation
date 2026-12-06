# STATE: one-go pipeline (resume here)

Resume: `claude --model claude-sonnet-5-5 --effort high "Read TASK-one-go.md and complete it. Read STATE-one-go.md if it exists to resume. Write the report to RESULT-one-go.md and the handoff to STATE-one-go.md"`

Updated: 06-Dec-2026 (session 1)

## Where I am
- **Phase 0: DONE.** **Phase 1: DONE.**
- **Next: phase 2** (`scripts\make_film.py`: build, check at every shot start + 0.3 s, render, loudness, sync verify, contact sheets, RESULT draft). Then phase 3 (blocks), 4 (prompts), 5 (ledger), 6 (checks/probe), 7 (vision), 8 (shot plan), 9 (scenes), 10 (notes/deliver), 11 (wire n8n/gui), 12 (acceptance).

## Phase log
| Phase | Result |
|---|---|
| 0 | Repo https://github.com/sarfaraz1212/video-automation (private, main, pushed). `env.json` + `scripts\envcfg.py` + `scripts\preflight.py`; preflight prints all OK. HyperFrames 0.9.37 pinned in `kit\package.json`, installed in `kit\node_modules` (npm cache on E:). Baseline 107 old tests green. |
| 1 | Kit in `kit\`: `engine rig settings war fight mapfight measure` verbatim (only `settings.mjs` import path changed to `./lib/forts.mjs`), `lib\forts.mjs armies.mjs`, `film.mjs` (= words.mjs generalised), `sfx-table.mjs`, `build.mjs <film dir> [--out dir]` with every v6 check. Fixture `kit\fixtures\zorawar\` (v6 scenes.mjs with imports into the kit, film.json, narration, voice, plain originals, fateh take, golden hashes). **Golden: index.html + timing.json + 10 compositions byte-identical to `zorawar-singh\v6\`** (sha256 in `golden\golden.json`, plus a direct byte compare with the source when present); stripped-golden test (data-k removed) also identical. Fixture prints `total 178.000 s, 5340 frames at 30 fps` and `0 problems`. Tools in `kit\tools\`: `film_words.py`, `splice_fateh.py`, `pauses.py`, `verify_sync.py` (+ `fetch_sfx.py`, `golden_hashes.mjs`), with ported tests. |

## Test counts (run `python -I -X utf8 scripts\run_all_tests.py`)
| Suite | Files | Tests |
|---|---|---|
| n8n\scripts (old) | 11 | 107 |
| scripts\ | 1 (test_preflight) | 9 |
| kit\tools | 2 (splice 18 checks + pauses 32 checks) | 50 |
| kit node (`node --test "kit/test/*.test.mjs"`) | 2 (golden 5 + build-checks 7) | 12 |
| **Total** | 16 | **178, all green** |

## How things work now (read before editing)
- **Film dir layout** (what `kit\build.mjs` reads): `film.json`, `narration\{words,lines}.json`, `voice\<line id>.mp3`, `scenes.mjs` (one `SCENES(ctx)`) **or** `scenes\<id>.mjs` (default export `fn(ctx)`), optional `cast.mjs`. ctx = `{sfx, scenes, DUR, W, RIVERS, open, film, OFF}`; `open(id)` returns `[Scene, w(word, nth)]`. Output goes to `<film dir>\project\` (or `--out`): `index.html`, `compositions\`, `assets\`, `timing.json`, `build-report.json`, `hyperframes.json`, `package.json`, `meta.json`.
- `film.json` keys: id, createdAt, fps, total, lead, order, line, tail, endingHold, tailRange{default,<scene>}, expectShots, battle{hold,fight}, voiceLufs, haze{"a|b"}, pauses{line:[[word,nth,secs]]}, fatehLines.
- **Per-scene files import the kit** by relative path. For films outside `kit\`, phase 9 must generate a `kit.mjs` shim in the film dir that re-exports the kit by absolute file URL (same module identity as the build's own imports).
- Kit test command on **Node 24: `node --test "kit/test/*.test.mjs"`** (a bare directory `kit\test` fails: it is treated as a file). `kit\package.json` has a `test` script but it uses the bare form; fix it if used.
- sfx files are not in git: `python -I -X utf8 kit\tools\fetch_sfx.py` copies them from the shorts repo (27 files). The build refuses to run without them.
- Tools' CLI: `splice_fateh.py <film> <line> [--take x.mp3]`, `pauses.py <film> <line> <word> <nth> <secs> | --all | <line> --undo`, `film_words.py <film> [line...]` (needs the Whisper GPU model), `verify_sync.py <film> <render.mp4> <out.json>` (`analyze()` is pure and testable; wire its test in phase 2).
- Every Python script reads tool paths from `env.json` via `scripts\envcfg.py`. Set `TMP`/`TEMP` to `E:\video automation\pipeline\tmp` in the shell for tests (`child_env()` does it for children).

## Decisions and deviations (so the next session does not redo them)
- `.gitignore` = GOTCHAS list + `n8n/searxng/settings.yml` (holds a local `secret_key`), `n8n/logs/`, `n8n/downloads/`; `**/assets/sfx/*.*` with `!CREDITS.txt`; `!kit/fixtures/**/*.mp3` so the fixture voice clips (Razz's, private repo) are tracked.
- `.gitattributes` is `* -text`: no line-ending conversion (golden bytes).
- Chrome for the probe: HyperFrames' headless shell already sits in `C:\Users\admin\.cache\hyperframes\chrome\...` (a cache from before this task); `env.json` points at it. Nothing new was installed on C:.
- Rivers file (7 MB, public domain) is committed at `kit\assets\rivers\`.
- The golden covers `index.html`, `timing.json` and `compositions\*.html`. `hyperframes.json` is copied from `kit\template\`, `package.json` is generated from the template (name = film id), `meta.json` from film.json.
- Bash tool resets its cwd each call: use absolute paths and `cd` inside each command. A `python` heredoc through Bash loses doubled backslashes: write helper scripts with the Write tool (scratchpad: `C:\Users\admin\AppData\Local\Temp\claude\s\634518351860\scratchpad\`).

## Gates hit (waiting on Razz)
- none yet. Known ahead: R2 is off (Cloudflare 10042) so delivery uses rclone to `gdrive:YouTube Shorts/`; the n8n import in phase 11 needs his go.

## Open questions
- none.
