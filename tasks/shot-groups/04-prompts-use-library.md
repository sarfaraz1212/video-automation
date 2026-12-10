# Step 4: the prompts search the library instead of reading it

This step works on the current one-call scene path. It can be measured on its own in step 8 (variant A).

**Read first:**
- `agents/scene-writer.md` (70 lines)
- `scripts/scene_agent.py` `write_prompt()` and `_session()` (lines 247-308)
- `agents/storyboard.md` lines 1-15 and 55-70
- `scripts/storyboard.py` lines 95-175 (`fill()`, the values, the `tools` list at line 161)

## Changes

**The search command**, built the same way in both scripts:
- Value: `search = f'"{Path(cfg["python"]).as_posix()}" "{(ROOT / "scripts" / "block_search.py").as_posix()}"'`
- Tool: `f"Bash({search}:*)"`
- In `scene_agent.write_prompt()`, add the value `"search": search`. In `_session()`, add the tool to `tools`.
- In `storyboard.py`, add the value `search` to the values that `fill()` gets, and the tool to `tools`.
- `scene_agent.fix_prompt()` gets no search: fixes edit an existing scene.

**`agents/scene-writer.md`:**
- Replace input 6 with:
  `6. Any other block: run {{search}} "<words>" (best matches with their signatures). Every block imports from ../kit.mjs.`
  Format it as a code span, as in the other inputs.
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
- In `scripts/test_scene_agent.py`, extend the prompt test (or add one):
  - The write prompt contains `block_search.py` and the `// new: searched` rule.
  - It no longer contains `kit/blocks.json`.
  - The stand-in session's tools include the `block_search.py` Bash permission. Find how the existing tests see the tools: the stand-in
    gets the prompt only, so test `_session`'s tool list by patching `claude_cli.run` and recording its `tools` argument.
- Do the same for the storyboard prompt, in the storyboard tests (`scripts/test_storyboard*.py`).

## Done when
- The tests are OK, and the quick suite is as green as the baseline.
- A real prompt, printed without calling Claude, carries `block_search.py` and no `kit/blocks.json`:
  `scene_agent.write_prompt(Path("pipeline/tmp/promote-zafarnama"), "chamkaur", scene_agent.scene_data(Path("pipeline/tmp/promote-zafarnama"), "chamkaur"), cfg)`
- You committed, pushed, and added the PROGRESS row.
