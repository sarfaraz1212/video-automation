# Step 2: rescan the catalogue, then `promote_blocks.py report`

## Part 1: rescan (its own commit)

`blocks.py check` fails today on one export (`configure (kit/engine.mjs): an export with no card`), and the line numbers of 31 blocks
are stale. A rescan fixes both. This was tested on a copy on 10-Dec: only `lines` changes, and `configure` joins `helpers`.

1. Run `python -I -X utf8 scripts/blocks.py scan`, then `python -I -X utf8 scripts/blocks.py cards`.
2. Compare the old and new `kit/blocks.json` with a short Python snippet (`git show HEAD:kit/blocks.json` against the file).
   - Expected: only the `lines` of some blocks change, and `helpers` gains `configure`.
   - **Stop rule:** any other field or block changes. Restore the file with `git checkout kit/blocks.json kit/blocks/` and ask the user.
3. `python -I -X utf8 scripts/blocks.py check` prints `blocks: all green`.
4. Commit: `shot-groups step 2: blocks rescan (line numbers; configure is a helper)`.

## Part 2: `scripts/promote_blocks.py` with the `report` command

Step 3 adds `apply` and `approve` to the same file. Give every function a `root=ROOT` parameter, as `blocks.py` does, so the tests can run on a temp root.

**Read first:** `scripts/blocks.py` (reuse `exports_of`, `span_of`, `comment_above`, `signature_of`) and `kit/tools/shim.mjs` (the name → module rule).

### Functions

**`kit_exports(root)`** returns `{name: module path}`, built with the shim's rule in Python:
- modules = `blocks.json` `modules`, then the block modules not already in that list
- names: first every block (`blocks[id].module`), then every export of each module in order, where the first module that has a name keeps it

**`candidates(film_dir)`** returns one dict per `export` in `<film>/new/*.mjs` (test files `*.test.mjs` excluded), with:
- `name`, `file` (path relative to the film), `body` (`span_of` text)
- `scene`: the file stem, or for `<sid>-g<number>` the part before `-g`
- `kind`:
  - `drawing` for `export function` and for `export const <name> = (` or `= <param> =>`
  - `constant` for everything else; ALL_CAPS names are always `constant`
- `comment` (`comment_above`)
- `searched`: the text of a `// new: searched ...` line above it, or `""`

**`gate(film_dir, cand)`** returns the list of reasons it fails; empty means it passes:
1. `scene not clean`: `work/<scene>/report.json` is missing, or its `problems` or `fails` is not `[]`.
   (Step 7c adds group reports, `work/<scene>/<gid>/report.json`, for part files.)
2. The test of the file:
   - `no test` when `<stem>.test.mjs` is missing
   - `test fails` when `node --test <stem>.test.mjs`, run with `cwd` = the film's `new/` folder and `cfg["node"]`, exits non-zero
   - Run each test file once and cache the result.
3. `not used`: the name is not in `scenes/<scene>.mjs` or `scenes/<scene>/*.mjs` as a call or a reference (`\bname\b`, outside its own definition file).
4. `not a drawing`: `kind` is `constant`. Constants still travel with their file in step 3.
5. `uses the film cast`: the file imports `../cast.mjs`. This blocks the whole file.
6. Clashes:
   - `clash, same body`: the name is in `kit_exports`, and its source span there is identical.
   - `clash, different body: merge by hand`: the name is in `kit_exports`, and the spans differ.

**`report(film_dir)`** writes `pipeline/tmp/promote-report-<film id>.md` (the film id comes from `film.json` `id`) and prints the same text. It contains:
- **A table:** name, scene, kind, gate result (`passes` or the reasons), and `nearest` (the top 2 `block_search.search(name + " " + comment)` ids, excluding itself).
- **"Written more than once":** each name that appears in two or more `new/` files, with the scenes.
- **Totals:** candidates, drawings, passing.

**CLI:** `python -I -X utf8 scripts/promote_blocks.py report <film dir>`.

### Tests: `scripts/test_promote_blocks.py`

Build a temp root like `make_root` in `scripts/test_blocks.py`: a tiny `kit/rig.mjs`, a `kit/blocks.json` and the files `blocks.py`
needs. Build a temp film with `film.json` (`{"id": "t"}`), `new/s1.mjs`, `new/s1.test.mjs`, `scenes/s1.mjs` and
`work/s1/report.json`.

Use a test that passes: `import { test } from 'node:test'; test('ok', () => {});`. Cases:
- a passing drawing
- a dirty scene report
- a failing test
- a missing test
- an unused name
- an ALL_CAPS constant
- a `../cast.mjs` import
- a clash with the same body, and with a different body
- one name in two scenes
- the `<sid>-g2` scene rule
- the report file is written under `pipeline/tmp`

## Working copy (used here and in step 3)

The run folder is read-only (rule 3). A restored run on another PC also has no `kit.mjs`, no voice clips and no stills, and the
`new/*.test.mjs` files import `../kit.mjs`. So report and apply on a prepared copy, made locally with no Claude:

1. Copy `pipeline/runs/20261209-220500-guru-gobind-singh-ji/video` to `pipeline/tmp/promote-zafarnama` with `shutil.copytree(...,
   ignore=shutil.ignore_patterns("project", "stills", "voice", "takes", "kit.mjs", "*.mp3", "*.png"))`.
   This keeps `work/<sid>/report.json`, which the clean-scene gate reads.
2. Run `scene_agent.setup(Path("pipeline/tmp/promote-zafarnama"))`. It writes `kit.mjs` (the shim) and silent voice clips for draft
   timing; both are local.

If the copy already exists from an earlier session, delete it and make it again.

## Done when
- The tests are OK, and the quick suite is as green as the baseline.
- `python -I -X utf8 scripts/promote_blocks.py report pipeline/tmp/promote-zafarnama` runs.
  - On 10-Dec the run had 116 exports; a live run may have more. Write the number in PROGRESS.
  - The drawings of guru, oath, sarsa and chamkaur pass the clean-scene gate.
- You committed, pushed, and added the PROGRESS row.
- You showed the user the "written more than once" list. The user decides which duplicates to merge by hand later; step 3 does not wait for that.
