# Step 4: the prompts search the library instead of reading it

This step works on the current one-call scene path. It can be measured on its own in step 8 (variant A).

**Read first:**
- `agents/scene-writer.md` (70 lines)
- `scripts/scene_agent.py` `write_prompt()` and `_session()` (lines 247-308)
- `agents/storyboard.md` lines 1-15 and 55-70
- `scripts/storyboard.py` lines 95-175 (`fill()`, the values, the `tools` list at line 161)
- `scripts/claude_cli.py` `command()` and `run()`
- `scripts/blocks.py` `cards()` and `check()`
- `scripts/shot_library.py` `nearest()` (step 3b)

## Why a system file

`claude_cli` sends the whole prompt as one `-p` message. The prompt cache reuses a prefix only up to a cache breakpoint, and a split
inside one message is not one. So a part of the prompt that is the same for every call is not read from cache by the next call. The
system prompt is: the usage log shows about 6.4k tokens of it read from cache on every vision call. Text the same for every call goes
in a file appended to the system prompt. The first call writes it to the cache; the calls within the next hour read it at a tenth of the price.

## A. `kit/API.md`: the kit on one page

Add `api(root=ROOT) -> str` to `scripts/blocks.py`. It returns the page; `cards()` writes it to `kit/API.md` after the cards.
```
# Kit API (written by scripts/blocks.py; do not edit)
Every name imports from ../kit.mjs. Cards with drawings and usage: kit/blocks/<group>.md.

## <group title>                       (the groups in blocks.json order)
- `name(args)`: draws                  (one line per block of the group, by name)

## Helpers                             (blocks.json "helpers")
- `name(args)`

## Motion inside S.J(...) (kit/engine.mjs PRELUDE)
show hide kwIn kwOut face brow blink rot swing swingL elbow nod jog leg jogT turn arms cheer gallop bob wave flutter flick cloak fire move

## Arm poses (man(..., { arms: ... }))
P.rest() P.swordDown() P.swordUp() P.swordHigh() P.swordGuard() P.swordPlant() P.offer() P.bless() P.point() P.ledger() P.handInCoat()
```
- `name(args)` comes from `signature`:
  - drop a leading `export`, `function`, `const` or `async`
  - `const x = (a, b) =>` becomes `x(a, b)`
  - a signature with no parentheses (`const FONTS = ...`) gives the bare name
- `draws` is the first sentence of `draws`, at most 90 characters. Leave it out when it ends with `see its source`.
- A block whose status is not `approved` ends its line with ` (pending)`.
- **Size:** at most 24 KB. **Stop rule:** over that, tell the user the size and do not cut it yourself.
- `check()` reports `kit/API.md is stale` when the file differs from `api()`. `promote_blocks.apply` already runs `cards()`, so a promote
  refreshes the page.

## B. `claude_cli`: a system file

- `command()` and `run()` get `system_file=None`.
  - With a path, the real CLI gets `--append-system-prompt-file <path>`.
  - The stand-in ignores it: its stdin stays the prompt, so no existing test changes.
- **Check the flag first** with `claude --help` (no usage).
  - If `--append-system-prompt-file` is missing and `--append-system-prompt` exists, pass the file's text with that flag.
    Windows caps a command line at 32,767 characters, so then raise `RuntimeError` when prompt plus system text pass 30,000.
  - If neither flag exists, stop and ask the user.
- The usage log entry gets `"system_file": <file name>` when one is used.

## C. The nearest shots

- `scene_agent.one_scene()` writes `work/<sid>/nearest.json` = `shot_library.nearest(film_dir, sid)` before the first writer call.
- `write_prompt()` gets the value `"nearest": <its absolute path>`.
- If the library is empty, the file is `{}`, and the prompt line below still holds.

## Changes

**The search command**, built the same way in both scripts:
- Value: `search = f'"{Path(cfg["python"]).as_posix()}" "{(ROOT / "scripts" / "block_search.py").as_posix()}"'`
- Tool: `f"Bash({search}:*)"`
- In `scene_agent.write_prompt()`, add the value `"search": search`. In `_session()`, add the tool to `tools`.
- In `storyboard.py`, add the value `search` to the values that `fill()` gets, and the tool to `tools`.
- `scene_agent.fix_prompt()` gets no search: fixes edit an existing scene.

**System file:**
- `scene_agent._session()` gets `system_file=None` and passes it to `claude_cli.run`.
- `one_scene()`'s write and fix calls pass `ROOT / "kit" / "API.md"`, and so does the storyboard session (the page from section A).

**`agents/scene-writer.md`:**
- Replace input 6 with:
  `6. The kit's API is at the end of your instructions: every block with its signature. For a thing it does not name, run {{search}} "<words>". Every block imports from ../kit.mjs.`
  Format it as a code span, as in the other inputs.
- Add input 7:
  `7. Nearest finished shots: {{nearest}}. For each of your shots, the approved shots most like it, with the paths of their code and still.`
- Replace the line `Open no other film's scene files or test fixtures: write this scene new.` with:
  `Start each shot from its nearest finished shot when one fits: read its code and still, copy it, then change ids, times, words, colours and blocks to fit your shot. Open no other scene files or test fixtures.`
  Keep `Change no file outside {{film}}.` after it.
- In step 1 of `# Steps`, replace `which worked example it is closest to` with
  `which nearest shot (input 7) or worked-example shot it starts from`.
- In the output contract, replace the `new/{{scene}}.mjs` bullet with:
  - A new drawing the kit lacks goes in `{{film}}/new/{{scene}}.mjs` (import it from `../new/{{scene}}.mjs`), with a test
    `{{film}}/new/{{scene}}.test.mjs` (feet or base on the ground line, sizes against `FIG()`).
  - Search first: `{{search}} "<words>"`. Write a new drawing only when no result fits, and put this line above it:
    `// new: searched "<words>": <why the results do not fit>`.
- After the motion bullet, add:
  `- Arm poses (in man(..., { arms: ... })): P.rest() P.swordDown() P.swordUp() P.swordHigh() P.swordGuard() P.swordPlant() P.offer() P.bless() P.point() P.ledger() P.handInCoat().`
  Again as code spans.

**`agents/storyboard.md`:**
- Item 7 keeps the cards. Add: "Find a block by what it shows: `{{search}} "<words>"`."
- Replace the rule at line 68 with:
  "Name blocks exactly as the catalogue does; search before you decide something is missing. Every drawing the kit lacks goes in
  `new` with a reason: scene writers draw only what `new` names, and the cast step draws once what two scenes share."

## Tests
- **`scripts/test_blocks.py`:**
  - `api()` on a small temp catalogue gives the expected lines: a function, an arrow `const`, a bare `const`, a pending block, and a
    `see its source` draws left out.
  - `check()` reports a stale `API.md`.
- **`scripts/test_claude_cli.py`:** `command(..., system_file=p)` puts the flag and the path in the real
  CLI's args, and leaves them out for the stand-in.
- **`scripts/test_scene_agent.py`**, extending the prompt test (or adding one):
  - The write prompt contains `block_search.py`, the `// new: searched` rule and the `nearest.json` path.
  - `nearest.json` exists before the writer call.
  - It no longer contains `kit/blocks.json` or `write this scene new`.
  - `_session` passes `system_file` ending in `API.md` (patch `claude_cli.run` and record its arguments).
  - The stand-in session's tools include the `block_search.py` Bash permission. Find how the existing tests see the tools: the stand-in
    gets the prompt only, so test `_session`'s tool list by patching `claude_cli.run` and recording its `tools` argument.
- Do the same for the storyboard prompt, in the storyboard tests (`scripts/test_storyboard*.py`).

## Done when
- The tests are OK, and the full suite is green (`kit/API.md` is new).
- `kit/API.md` is committed and at most 24 KB. Put its size in the PROGRESS row.
- A real prompt, printed without calling Claude, carries `block_search.py` and the `nearest.json` path, and no `kit/blocks.json`:
  `scene_agent.write_prompt(Path("pipeline/tmp/promote-zafarnama"), "chamkaur", scene_agent.scene_data(Path("pipeline/tmp/promote-zafarnama"), "chamkaur"), cfg)`
- You committed, pushed, and added the PROGRESS row.
