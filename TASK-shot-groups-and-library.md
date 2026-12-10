# Task: a growing block library, and scenes written in shot groups

Written 10-Dec-2026 from the Guru Gobind Singh run (`20261209-220500-guru-gobind-singh-ji`). Nothing here is built yet.
Two parts, built in this order:

- **Part A, the library.** Search the catalogue before drawing anything, and copy every new drawing that passed into the kit and the
  catalogue, so the next scene or film imports it instead of writing it again. Uses no Claude tokens.
- **Part B, shot groups.** Write each scene in calls of 3 or 4 shots, one call after another, with a small context slice per call. A
  file written by a script (not a model) carries the end state of one group to the next.

Part C lists three small fixes these two parts need.

---------------------------------------------------------------------------------------------------------------------------------------

## 0. Why: what the last run spent (facts from `logs/claude-usage.jsonl` and the run folder)

| | |
|---|---|
| Whole run, Claude | 42.23 USD; 40 successful calls, 6 failed on the 5-hour limit |
| Scene writers | **34.87 USD (83 %)**, 119 M cache-read tokens, 1.10 M output tokens (0.64 M of it thinking) |
| Shot plan / vision / script | 3.42 / 2.56 / 1.38 USD (vision is now local: `VP_VISION_OLLAMA=1` in `env.json`) |
| Biggest single calls | zafarnama 7.00 USD (30 min, 28.5 M cache read, 227 k output), guru 5.50, chamkaur 5.48, oath 5.17, sirhind 4.47 |

Per scene (all calls of the scene, from the log): zafarnama 19 shots 7.37 USD 32 min; chamkaur 12 shots 6.79 USD 38 min; oath 10 shots
5.73 USD; guru 10 shots 5.72 USD; sirhind 10 shots 4.70 USD; hook 5 shots 3.65 USD; sarsa 6 shots 0.90 USD (+ a failed 17-min call);
end 13 shots, never finished (two calls lost to the limit, one after 24 min and 107 turns).

Three causes, in order of size:

1. **Every scene writer starts by reading 270-310 KB.** `agents/scene-writer.md` tells it to read the 6-7 worked-example and topic
   files of the scene kind (55-79 KB), 6-8 whole block cards (71-92 KB) and all of `kit/blocks.json` (140 KB), then `scene.json`.
   The first turn of a call is about 136 k tokens, and the agent re-reads the whole context on every later turn. A call of 100+ turns
   averages about 2x that context. That is where the 16-28 M cache-read tokens per scene call come from.
2. **New drawings are written again and again, and never kept.** The storyboard declared only 2 new items in 85 shots (`kalgi`,
   `scroll`), and it named 59 existing blocks 532 times, so the plan reuses blocks well. But the scene writers wrote **116 exported
   helpers** in `video/new/<scene>.mjs` (184 KB), none of which reached the kit. Several were written twice or more, because one scene
   cannot see another's `new/` file:
   - the scroll family 6 times (`scroll`, `scrollSpec`, `scrollSheet`, `rolledScroll`, `deskScroll`, `scrollDesk`)
   - `kalgi` 3 times (hook, zafarnama, plus `kalgiStaff` in chamkaur)
   - twice each: `dais`, `lampStand` (sirhind, zafarnama), `mudWall` (chamkaur, zafarnama), `archer` (oath, chamkaur), `reedPen` (zafarnama, end)
   - Sikh figure variants: `SIKH`, `sikh`, `sikhMan`, `SIKHP` (oath, sarsa, chamkaur)
   - inside scene files: `tufts` (3 scenes), `haze`, `crowd` (2 each), `armTo` (sarsa)
   Motion is already reused: walking (`jog`, `jogT`), `swing`, `arms`, `wave`, `cheer` and the transitions (`whip`, `truck`, `flagWipe`,
   `fog`) come from `kit/engine.mjs` and its `PRELUDE`, and no scene hand-writes a walk cycle.
3. **Long parallel calls die on the usage limit.** `scene_agent.scenes()` runs 3 scenes at once (`jobs=3`). When the limit hits, the
   whole call is lost (24 min for `end`), and the other running calls fail too.

Target: the scene step at **half today's cost or less**, with the same build and vision results. The trial in B9 measures this. The
numbers above are the baseline.

---------------------------------------------------------------------------------------------------------------------------------------

## Part A: the block library

### A1. `scripts/block_search.py`: search the catalogue (new file)

What it searches:
- every block in `kit/blocks.json`: id, group, signature, `draws`, `usage`, `base`, `options`, `draws_note`, status, reference film
- the motion helpers of the engine `PRELUDE` (the list in `agents/scene-writer.md`: `wave blink nod swing swingL elbow jog jogT gallop bob
  flutter flick cloak cheer arms fire move rot show hide face brow`) as a pseudo-group `motion`, each with a one-line description
- the pose presets `P.*` of `kit/rig.mjs` (`P.rest()`, `P.swordDown()`, ...) as a pseudo-group `poses`, so "raise sword" finds them
- the approved library people and things (`storyboard_check.library_entries()`, cards under `prompts/library/`)
- the blocks promoted by A2 (status `pending approval`), marked as such

How:
- Tokens: lower case, split camelCase and non-letters (`hillFort` = `hill fort`), drop stop words, light stemming (`-s`, `-es`, `-ing`, `-ed`).
- Synonyms from a new `kit/blocks/synonyms.json`, seeded from this run: talwar = sword = blade; takht = gaddi = throne = seat = dais;
  diya = lamp = lampStand; nishan = flag = banner = pennant; qila = fort = garhi; farman = letter = scroll = zafarnama;
  kalgi = plume; jawan = soldier = sikh.
- Score: BM25 (standard library only), with field weights id x3, `draws` x2, signature and usage x1, and a small boost for `approved`.
- Output: top N with id, group, status, signature, the one-line `draws`, module and lines, and the card file plus `## <id>` anchor.

Interface:
- `python -I -X utf8 scripts/block_search.py "raised talwar" [--n 8] [--group forts-and-ground] [--json]`, exit 0, and an empty result for no match (not an error)
- `import block_search; block_search.search("lamp", n=8)` returns a list of dicts. The index is built once per process.

Tests (`scripts/test_block_search.py`):
- each block id ranks itself first
- `"hill fort"` finds `hillFort`
- `"throne"` finds `nalwaThrone`, and after A2 `dais`
- `"sword up"` finds the `P` pose and `swing`
- an unknown word returns `[]`
- `--json` parses

**Done when** the tests pass and the search answers in well under a second on the full catalogue.

### A2. `scripts/promote_blocks.py`: copy new drawings into the kit (new file)

Commands:
- `report <film dir>`: a dry run that changes nothing. It prints each candidate with its gate result, exact-name duplicates, and
  near-duplicates (block_search score above a threshold against an existing block).
- `apply <film dir> [--only a,b] [--group name=Group]`: copies, updates the catalogue, rebuilds cards and sheets, runs `blocks.py check`.
- `approve <block id>`: sets the status to `approved` in `kit/blocks/overrides.json`, then scan and cards.

Candidates: every `export` in `<film>/new/<scene>.mjs` (and in Part B, `<film>/new/<scene>-<group>.mjs`).

The gate (all must hold, or the item is reported and skipped):
1. Its scene (in Part B, its group) is clean: `work/<sid>/report.json` has `problems: []` and `fails: []`.
2. Its test passes: `node --test new/<scene>.test.mjs`, run in the film folder.
3. A shot of the film calls it (the name appears in `scenes/<sid>.mjs` or a group part).
4. It is a drawing, meaning an `export function` or an arrow-function `const`. ALL_CAPS constants (`DIM`, `MAN`, `SIZES`, `SEAL_AT`,
   `SIKH`) move with their file but are listed under `helpers` in `blocks.json`, not as blocks, so `blocks.py check` needs no card for them.
5. Its file does not import `../cast.mjs` (this film's own cast stays in the film).

How it copies:
- **Copy whole files, never move.** The film keeps its own `new/` file, so it still builds exactly as it was judged.
- The file goes to `kit/lib/promoted/<film id>-<scene>.mjs`. Copying the whole file keeps the internal dependencies (`DIM`, `MAN`, small
  helpers) intact, and needs no JavaScript parser.
- Its `import { ... } from '../kit.mjs'` is rewritten as imports from the real kit modules. For each name, look up the module that
  exports it, the same way `kit/tools/shim.mjs` does (blocks of `blocks.json` first, then the module exports in `modules` order), then
  write relative imports (`../../rig.mjs`, `../../engine.mjs`, ...). If a name cannot be resolved, the file is skipped and reported.
- Name clashes:
  - The shim gives a name to the first module that has it, and promoted modules are appended **last** to `modules`, so an existing kit
    block always wins.
  - The promoted file still uses its own copy internally (module scope), so nothing breaks.
  - `report` lists every clash with a different body as "merge by hand". An identical body counts as already present and is skipped.
- Catalogue (`blocks.py scan` builds `blocks.json` from `kit/blocks/scan-config.json`, `one-go/BLOCKS.md` and `overrides.json`):
  - `scan-config.json` → append the module to `modules`, and the film to `films` (`file`: its draft render if any, `source`: `pipeline run <id>`).
  - `scan-config.json` → `extra_groups`: block → group, by keyword rules on the name and `draws`, with `--group` to override:
    - fort, wall, tower, gate, hall, arch → Forts and ground
    - tree, hill, river, cloud, sky → Skies and land
    - man, sikh, soldier, archer, rider → People and rig, or Armies for ranks
    - anything else → Flags and small things
  - `overrides.json` → one entry per block:
    - `draws`: the comment above the export, plus the `// new: searched ...` note (A3), or the storyboard `new.reason`
    - `status`: `pending approval`
    - `usage`: the first line of the film's scene code that calls it
    - `reference`: a still of the first shot that calls it, from `work/<sid>/stills/`, copied as a 540-wide JPEG to
      `prompts/refs/frames/<film>-<block>-<mmss>.jpg` (the name `blocks.frame_name()` makes). `blocks.py frames` skips it because it exists.
  - Then `blocks.py scan`, `blocks.py cards` and `blocks.py sheets` (a promoted block with no draw arguments gets a reference-only
    sheet, which `sheets()` already supports), then `blocks.py check`, which must say all green.
- Re-run the shim (`node kit/tools/shim.mjs <film dir>`) for the film in progress, so its next calls can import the new blocks from `../kit.mjs`.

Idempotent: running `apply` twice changes nothing the second time.

Tests (`scripts/test_promote_blocks.py`, on a temp copy of a tiny kit, as `test_blocks.py` does):
- each gate case
- the import rewrite (a resolved name, an unresolvable name)
- an ALL_CAPS helper
- a clash with the same body and with a different body
- apply twice gives the same result
- `blocks.py check` is green afterwards
- the shim exports the promoted names, and the existing names still come from their old module

**Done when** the tests pass, `report` on this run lists the 116 helpers with their gate results, and `apply` on the four clean scenes
(guru, oath, sarsa, chamkaur) leaves `blocks.py check` green.

### A3. The prompts use the library

`agents/scene-writer.md` (and the group prompt of B5):
- Remove input 6 ("read `kit/blocks.json`", 140 KB). The blocks a group needs are already in its `group.json` (B3).
- Add: "To find any other block, run `python -I -X utf8 <root>/scripts/block_search.py "<words>"`." Allow exactly that command in
  `scene_agent._session()` tools: `Bash(<python> "<root>/scripts/block_search.py":*)`.
- Add a rule: "Before you write a new drawing, search for it. Write one only when no result fits, and put above it
  `// new: searched "<words>": <why the results do not fit>`." `promote_blocks.py` reads that line.
- Add the `P.*` pose presets next to the motion list.

`agents/storyboard.md`:
- The same search command. The rule "`new` lists every drawing the kit lacks" becomes a hard rule, so `scene_agent.shared_new()` (the
  cast step) sees the drawings two scenes share and draws them once in `cast.mjs`.

**Done when** a scene written with the old one-call path (no Part B yet) does not read `kit/blocks.json` (check its session log), and
every export in its `new/` file carries a `// new: searched` line. This alone can be measured: compare its cost with the baseline.

### A4. Backfill from this run

1. `promote_blocks.py report` on `pipeline/runs/20261209-220500-guru-gobind-singh-ji/video`.
2. Merge the duplicate families by hand into one version each: the scroll family, `kalgi`, `dais`, `lampStand`, `mudWall`, `archer`,
   `reedPen`, and the Sikh figure helpers. Pick the version from the clean scene, with the better test.
3. `apply` the four clean scenes now. Apply hook, sirhind, zafarnama and end after they pass (they are blocked by C1 and by the usage limit).
4. Look at the sheets and `approve` what reads well.

---------------------------------------------------------------------------------------------------------------------------------------

## Part B: scenes written in shot groups

### B1. Groups (`scene_agent.make_groups(data, size=4)`)

- Target 3-4 shots a group, at least 2. A scene of 4 shots or fewer is one group.
- Never split:
  - a board shot with a battle beat from the ground-fight shot after it (the build's battle-hold checks need both)
  - a map shot from its `mapFight`
  - shots that share one `battles` entry
- Deterministic. Saved to `work/<sid>/groups.json`.
- For this film, groups of 3-4 make about 25-32 calls instead of 8. Zafarnama (19 shots) becomes 5-7 groups.

### B2. A scene becomes an assembler plus one part per group

`kit/build.mjs` stays unchanged: it imports `scenes/<sid>.mjs`, calls its default function with `ctx` and awaits it.

`scenes/<sid>.mjs` is written by `scene_agent`, not by Claude:
```js
// Made by scripts/scene_agent.py from work/<sid>/groups.json. Do not edit: edit scenes/<sid>/<group>.mjs.
import g1 from './<sid>/g1.mjs';
import g2 from './<sid>/g2.mjs';
import { stubShots } from '../kit.mjs';
export default async function (ctx) {
  const [S, w] = ctx.open('<sid>');
  let prev = null;
  prev = await g1({ ...ctx, S, w, prev });
  prev = await g2({ ...ctx, S, w, prev });
  prev = stubShots(S, prev, [['F', 31.2, 36.0], ['G', 36.0, 41.5]]);   // groups not written yet
  ctx.scenes.push(S);
}
```

The contract of a part, `scenes/<sid>/<gid>.mjs` (written by Claude):
- `export default function ({ S, w, sfx, prev, RIVERS, film }) { ...; return lastShot; }`
- It draws exactly its shots, with the names and times of `group.json`.
- It makes the transition into its first shot from `prev`, unless `prev` is null (the first group) or the plan has a hard cut.
- Every element id starts with `<sid>-<shot letter lower case>-`, so two groups can never clash. The build's duplicate-id check stays the backstop.
- It does not push to `scenes`, and returns its last shot.

`stubShots(S, prev, list)` (new, in `kit/engine.mjs` or `kit/tools/stub.mjs`, exported through the shim):
- For each missing shot it makes a plain `shot()` with the real name and times, one dark layer, a small `cam` move and a hard cut.
- So `film.expectShots` and the shot-time continuity check (`build.mjs` lines 127-131) pass while later groups are not written yet.

Stub problems:
- Some checks will complain about stubs (likely `depth-bar`, `edges`, `seam-transition`, `first-frame`).
- **Decide after one test:** build a scene of stubs only and list the problem strings.
  - If the checks name the shot, tag stub shots (`{ stub: true }` in `build-data.json`) and drop their problems in one place,
    `kit/checks/index.mjs`.
  - If not, filter in `scene_agent` by shot name and time window.
- Either way, the last full build of a scene has no stubs, so nothing is hidden at the end.

### B3. The slice: `work/<sid>/<gid>/group.json` (written by `scene_agent`, target 25 KB or less)

- `scene`: id, kind, date, dur, `line_id`, the full line (it is short)
- `group`: id, number and count (`3 of 6`), t0, t1, and its shots: the full storyboard entries with `t0`/`t1` from `scene_data()`
- `neighbours`: the shot just before and just after the group (id, kind, `shows`, `transition`), one line each
- `words`: only the words with `t` in [t0 - 0.5, t1 + 0.5], each with its `nth` (so `w('word', nth)` is right)
- `battles`, `people`: only those the group's shots use
- `blocks`: for each block the group's shots name, its signature plus **only its own `## <id>` section** cut from the card file, instead of whole cards
- `search`: for each shot, `block_search` over `shows + setting + life + figures.doing` and its `new` items. Top 5 not already in `blocks`, signature only.
- `film_new`: names, signatures and import paths of helpers written earlier in this film (`new/*.mjs`, all scenes and groups), so a
  later group reuses an earlier group's drawing even before promotion
- `handoff`: the previous group's `handoff.json` (B4)

Worked examples and rules:
- **Inline** the parts every call needs (contract, the bar, motion list, transitions, text and sound rules) in the static part of the prompt.
- Give **one** worked-example file, the kind's `prompts/scenes/<kind>.md`.
- Name the topic files as "read only if a shot needs it" (battles, weapons, buildings), instead of all six up front.
- This is the main quality risk of the plan. The B9 trial checks it.

### B4. The end-state handoff: `work/<sid>/<gid>/handoff.json` (written by a script, no model)

Written after the group builds, from files the build and stills already make:
- **`build-data.json`**, the group's last shot: name, t0, t1, kind, layers, depth, fade, and the camera at its end (the last entry of `moves`).
- **`timing.json`**: the texts still on screen at t1 (text, top, h, end), and the sound cues that run past t1 (name, at, len). The
  next group must not put a text in the same space at the same time, or restart the same sound.
- **`stills.json`**: the path of the last still of the group's last shot. The next writer is told to read that one image.
- **The part's source:**
  - the names it imported
  - the id prefixes it used
  - the sky colours of its last shot (the colour list of its `sky(...)` call)
  - the `PAL` entries it used
- **`new/`**: the helper names it created.

Optional, off by default: `VP_HANDOFF_LOOK=1` asks the local Ollama vision model for three sentences on the last still (what is on
screen, where the camera is, the light). Keep it off until it has been compared on about 10 seams. A wrong description would mislead
the next writer, and the still itself is the ground truth.

Chain scope:
- Each group gets only the previous group's handoff, not the whole history.
- The first group of a scene gets the last handoff of the scene before it. The build adds the haze between scenes, so this is for colour and continuity only.

### B5. The group loop (replaces the single write in `scene_agent.one_scene()`)

```
groups = make_groups(scene_data)                         # B1, saved
for each group, in order:
    skip it if --keep, its part exists, its report is clean and its seen-mark is unchanged
    write group.json (B3) and the assembler (B2: written groups + stubs)
    1 Claude call with the group prompt (agents/group-writer.md, new)
    build the scene (--only sid), drop stub problems
    vision on this group's shots only: look_scene(..., only=group shot ids)   # local model now
    up to 2 fix rounds for this group: the fix prompt names its part file, its shots, its problems and their stills
    write handoff.json (B4) and work/<sid>/<gid>/report.json
    if VP_PROMOTE=1 and the group is clean: promote_blocks apply (A2), re-run the shim, refresh the guard (C2)
after the last group: build the scene once more (no stubs). Problems at a seam between two groups go to one fix call that names both
parts and the handoff between them.
```

The group prompt is `agents/group-writer.md`, made from `scene-writer.md`. To be cached across calls, its **first part is byte-identical
for every group call**: role, contract, rules, motion, the bar, steps. Everything that changes (paths, scene, group, commands) comes
last. The tool list of `_session()` is already the same for every call (the node and build-script paths only). `claude_cli` writes the
cache with a 1-hour lifetime, so sequential calls less than an hour apart read the fixed part from cache.

### B6. Stop cleanly on the usage limit, and resume

- `claude_cli.run()`: when the CLI's JSON result has `api_error: usage_limit_reached`, raise a new `claude_cli.LimitReached(reset_at)`.
  Parse the reset time from "You've hit your 5-hour limit · resets 10:30am (Asia/Kolkata)".
- `scene_agent`: on `LimitReached`, stop the whole run at once (no more calls), and write `work/limit.json` with `reset_at`.
- `video_agent`: set the stage to `waiting for Claude usage until <time>`.
- `n8n/scripts/watch_pipeline.py`: for that stage, resume after `reset_at` plus 2 minutes, instead of 20 minutes after the last file change.
- Resume is `keep=True`: it continues at the next unwritten group. At most one group's work is lost, instead of a whole scene.

### B7. One after another

- `scenes(jobs=1)` is the default when groups are on, and `video_agent` passes nothing.
- Promotion between groups needs this, because parallel writers would race on the kit.

### B8. Progress in the admin panel

`scene_agent` logs one line per group: `scene zafarnama g3/6: 1 call, 1 fix, 0 left, 0.41 USD`. `video_agent` records it as an event,
so `api/bridge.py` syncs it to D1, and the panel shows `scenes: 14/27 groups`.

### B9. Trial before switching on (this spends Claude usage: you choose when)

- **Which scene:** use **chamkaur**. It is clean today (0 problems, 0 vision fails), 12 shots, a battle scene, with a known baseline
  of 6.79 USD and about 38 minutes. Zafarnama cannot be judged until C1 is fixed.
- **Where:** a copy of the run's `video/` folder in `pipeline/tmp/trial-chamkaur/`. Voice is not needed, because `setup()` writes silent clips for draft timing.
- **Run it three ways:**
  1. Part A prompts only (old one-call path)
  2. Part A and Part B
  3. the same with effort `medium`

  Change one thing at a time.
- **Compare from `claude-usage.jsonl`** (sum by label):
  - USD, cache-read, output and thinking tokens, wall time
  - build problems, vision fails, number of new helpers
  - a contact sheet of the stills (`scene_agent.sheets()`) side by side, for you to judge
- **Accept when:**
  - cost is no more than 60 % of the baseline
  - 0 build problems
  - vision fails no more than the baseline
  - you approve the look

### B10. Switches

- `VP_SHOT_GROUPS=1`, `VP_PROMOTE=1` and `VP_HANDOFF_LOOK=0` in the `env` block of `env.json` (it reaches every child process through
  `envcfg.child_env()`, the same as `VP_VISION_OLLAMA`).
- The old one-call path stays as the fallback while the flags are off.
- A scene without a `scenes/<sid>/` folder is an old monolith scene and is handled as before.
- `--group-size N` on `scene_agent.py` (default 4).

---------------------------------------------------------------------------------------------------------------------------------------

## Part C: three fixes the parts above need

- **C1. Check the timing fit before any scene is written (no tokens).**
  - This run crashed in `kit/build.mjs:61` (`LEAD + clip length > scene length - 0.25`) for `n01_hook` (hook 11.033 s), `n06_sirhind`
    (21.2 s) and `n07_zafarnama` (44.167 s). The film total is 202 s.
  - The check is pure timing, so run it right after the voice and the storyboard: `film.mjs timing()` plus the same comparison, for every line.
  - Stop with a clear message before scene writing starts. The scenes of this run were written and fixed against slots their voice clips do not fit.
- **C2. Guard per writer call.**
  - `scenes()` takes one `guard.snapshot(SHARED)` before all writers, and blames them for any change to `kit/`.
  - Promotion changes `kit/` on purpose. Take the snapshot before each writer call, compare right after it, and let promotion run outside writer calls.
- **C3. `jobs=1`**, as in B7.

---------------------------------------------------------------------------------------------------------------------------------------

## Order of work

| # | Step | Size | Spends Claude? | Done when |
|---|---|---|---|---|
| 1 | A1 `block_search.py` + tests + `synonyms.json` | S | no | tests green |
| 2 | A2 `promote_blocks.py report` + tests | M | no | report on this run lists the 116 helpers with gate results |
| 3 | A2 `apply` / `approve` + tests; A4 backfill of the 4 clean scenes, duplicates merged | M | no | `blocks.py check` green, shim exports the new names |
| 4 | A3 prompt changes (no `blocks.json` read, search rule, `P.*` list) | S | no | prompt tests updated |
| 5 | C1 timing-fit check; fix this film's timing | S | no | this run's three lines fit or are reported before scenes |
| 6 | B6 `LimitReached`, stop and resume, watchdog wait; C2; B7/C3 | S-M | no | tests with the `VP_CLAUDE_CMD` stand-in simulate a 429 |
| 7 | B1-B5 groups, slice, assembler, `stubShots`, handoff, loop, group fix prompt | L | no | stand-in tests: a 3-group scene builds, resumes after a fake 429, stub problems dropped, final build has no stubs |
| 8 | B8 progress events | S | no | the panel shows group progress |
| 9 | B9 trial on chamkaur (three variants) | - | **yes** | numbers in a table here, your verdict on the look |
| 10 | B10 flags on in `env.json` | S | no | next film runs with groups and promotion |

Tests go next to the existing ones (`scripts/test_scene_agent.py`, `scripts/test_blocks.py`, `kit/test/*.test.mjs`) and run from
`scripts/run_all_tests.py`.

## Files

- **New:**
  - `scripts/block_search.py`, `scripts/test_block_search.py`
  - `scripts/promote_blocks.py`, `scripts/test_promote_blocks.py`
  - `kit/blocks/synonyms.json`
  - `kit/lib/promoted/` (made by promote)
  - `agents/group-writer.md`
  - a `kit/test/` test for `stubShots` and the assembler
- **Changed:**
  - `scripts/scene_agent.py`: groups, slice, handoff, loop, promotion hook, per-call guard, `jobs` default
  - `scripts/claude_cli.py`: `LimitReached`
  - `agents/scene-writer.md`, `agents/storyboard.md`
  - `kit/engine.mjs` (or `kit/tools/stub.mjs`): `stubShots`
  - `kit/checks/index.mjs`: maybe, per the B2 decision
  - `kit/blocks/scan-config.json`, `kit/blocks/overrides.json`, `kit/blocks.json`, the cards and sheets (by promote)
  - `n8n/scripts/video_agent.py`: progress, the limit stage
  - `n8n/scripts/watch_pipeline.py`: wait for the reset
  - `env.json`: flags

## Risks

- **Less context can mean weaker scenes.** The worked examples are what made scenes look like the finished films. The B9 trial, vision
  and your eye decide. If it drops, give two worked examples instead of one, before anything else.
- **Seams between groups are written by different calls.** Covered by `prev`, the handoff, the build's seam checks, and the vision item
  `transition-smooth` on the whole film.
- **Promoted code is only as good as one scene.** It comes only from clean scenes, enters as `pending approval`, and duplicates are
  merged by hand.
- **More calls, more fixed overhead.** Group size is a setting; the trial says whether 3, 4 or 5 is best.
- **Hidden problems behind stubs.** Stubs exist only until a scene's last group, and the last build has none.
- **Calls more than an hour apart** (waiting for the limit) lose the cache. That is expected and costs little.
