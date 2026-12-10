# Step 3: `promote_blocks.py apply` and `approve`, then backfill four scenes

**Read first:**
- `scripts/blocks.py` `scan()`. Note how `extra_groups`, `overrides.json` (`status`, `draws`, `usage`, `reference`) and `films` feed a block.
- `kit/blocks/scan-config.json`.
- `blocks.frame_name()`.

## The danger to design around

`scan()` keys blocks by name. If a promoted module exports a name an existing module also exports, and that name has a group, the
promoted entry **overwrites** the original block's entry. The shim has the same issue, and there the first module wins. So
**promoted files export no clashing name.** For every clash, the copy loses its `export` keyword: `export function x(` becomes
`function x(`, and `export const x =` becomes `const x =`. The file still uses its own copy internally, and nothing else sees it.

## `apply(film_dir, scenes=None, only=None, group_of=None, shim=False, root=ROOT)`

1. **Choose files.** Take each `new/<x>.mjs` whose scene is in `scenes` (all scenes when `None`) and that has at least one drawing
   passing the gate. Skip a file blocked as a whole (`uses the film cast`, or an import that is not `../kit.mjs`; see 2).
   - Work in storyboard scene order, then by file name. So the first file to export a name keeps it, and later files un-export it as a clash.
2. **Copy** to `kit/lib/promoted/<film id>-<x>.mjs`:
   - First line: `// Promoted from <film id> new/<x>.mjs on <YYYY-MM-DD> by scripts/promote_blocks.py; pending approval (kit/blocks.json).`
   - **Rewrite imports.** Read `import { a, b as c } from '../kit.mjs';`, which may span lines. Look up each name in `kit_exports()`.
     Write one `import { ... } from '<path>';` per module, with the path relative to `kit/lib/promoted/` (`../../rig.mjs`,
     `../forts.mjs`, `../../akali/index.mjs`).
     - An import from any other path blocks the file, with the reason `imports <path>`.
     - So does a name with no module, with the reason `cannot resolve <name>`.
   - **Un-export** every clash (see above), and every drawing listed in `only`'s complement when `only` is given.
   - If the destination exists with the same content, leave it (idempotent).
3. **Catalogue**, for each exported drawing that passed:
   - **`scan-config.json`:**
     - Append the module path to `modules`, after all existing ones, if it is missing.
     - Add the film to `films` as `{"<film id>": {"file": "", "source": "pipeline run <run folder name>"}}` if it is missing.
     - `extra_groups[name]` = a group title: `group_of[name]` if given, else the first row of this table whose words appear in the name
       (camelCase split) or its comment:
       | Group title | Words |
       |---|---|
       | Forts and ground | fort wall tower gate hall arch arcade court house town city palace mosque temple garhi window sill ledge |
       | Skies and land | tree hill river cloud sky field reed mist storm night village land road hillock skyline |
       | Armies | ranks crowd army rows |
       | People and rig | man sikh soldier archer rider person elder figure mughal |
       | Flags and small things | (everything else) |
   - **`kit/blocks/overrides.json`**, an entry `name`:
     - `"status": "pending approval"`
     - `"draws"`: the comment above the export, then its `// new: searched` text, else `"<name>: drawn for <film id> <scene>"`
     - `"usage"`: the first line of the film's scene or part code that calls it, stripped, at most 260 characters
     - `"reference"`: `{"film": <film id>, "time": t, "frame": <frame path>, "scene": sid, "shot": shot}`
   - **Reference frame:**
     - The shot is the nearest `shot(S, '<letter>'` above the first call in the scene or part source.
     - The still is the entry of `work/<sid>/stills/stills.json` with that `shot` and `why` `middle` (else the first entry of the shot,
       else the first entry of the scene). `t` is the entry's `t`.
     - Save it with Pillow as a JPEG 540 px wide at `blocks.frame_name(film_id, name, t)`.
     - No still at all: un-export the drawing and report `no still`.
4. **Rebuild:**
   - Run `blocks.scan(root)` and `blocks.cards(root)`.
   - For every promoted block whose sheet file is missing, write a reference-only sheet: copy its reference JPEG to its `sheet` path.
     This is what `blocks.sheets()` makes for a block it cannot draw; it saves running `sheets()` over all 166 blocks.
   - `blocks.check(root)` must return `[]`. If it does not, print the problems and stop, leaving the files for inspection.
5. **`shim=True`** runs `node kit/tools/shim.mjs <film dir>`. Only `scene_agent` passes it (step 7c), because `pipeline/runs/` is read-only for you.
6. **Return and print** a summary: files copied, blocks added, names un-exported (clashes) with their files, skipped files with reasons.

## `approve(name, root=ROOT)`

Sets `overrides[name]["status"] = "approved"`, then runs scan, cards and check.

## CLI

- `python -I -X utf8 scripts/promote_blocks.py apply <film dir> [--scenes a,b] [--only x,y] [--group name=Title]`
- `python -I -X utf8 scripts/promote_blocks.py approve <name>`

## Tests (add to `scripts/test_promote_blocks.py`, temp root and temp film)

- The copy and its header.
- The import rewrite: a name resolved to a relative path; a foreign import blocks the file; an unresolvable name blocks the file.
- Clashes are un-exported, and the first of two films' same-name drawings keeps the export.
- The `extra_groups` rule and `group_of`.
- The `overrides.json` entry and the reference JPEG (create a small PNG still in the temp film).
- The reference-only sheet exists, and `blocks.check(temp root)` returns `[]`.
- `apply` twice changes no file the second time (compare contents).
- `approve` flips the status.

## Backfill and checks on the real repo

1. Stills for the reference frames, in the step 2 working copy `pipeline/tmp/promote-zafarnama`. These are local commands, with no Claude.
   - For each of guru, oath, sarsa and chamkaur: run `scene_agent.build_scene(copy, sid)`, which must return `[]`, then
     `scene_agent.take_stills(copy, sid)`.
   - **Stop rule:** a scene that does not build clean. Leave it out of `--scenes` and tell the user.
2. Run `python -I -X utf8 scripts/promote_blocks.py apply pipeline/tmp/promote-zafarnama --scenes guru,oath,sarsa,chamkaur`.
   It writes only under `kit/` and `prompts/refs/frames/`.
3. `python -I -X utf8 scripts/blocks.py check` prints `blocks: all green`.
4. Write a shim into a scratch film folder: `mkdir pipeline/tmp/shimcheck`, then `node kit/tools/shim.mjs pipeline/tmp/shimcheck`.
   - Its `kit.mjs` re-exports the promoted names.
   - `lamp`, `man` and `jawan` still come from `kit/rig.mjs`.
5. Every promoted module imports cleanly: `node -e "import('<file URL>')"` for each.
6. Run the full suite (`kit/` changed).

## Done when

- The tests are OK, and checks 1-6 pass.
- You committed, pushed, and added the PROGRESS row with the numbers.
- You gave the user two lists: the promoted blocks with their sheet paths (for `approve`), and the un-exported duplicates.
  Leave approval to the user.
