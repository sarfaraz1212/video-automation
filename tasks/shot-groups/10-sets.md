# Step 10 (Part C): sets drawn once per film

**Start only after step 9 is done and the user says "start part C".** Step 10a spends nothing. Step 10b needs the user's yes
on 10a's numbers. Its trial spends Claude usage and needs a "go".

The idea comes from a stick-figure engine that draws one background function (a ship deck) and reuses it for every shot in that place.
Our writers rebuild the same things scene by scene:
- `tufts`, `flap`, `loopMove`, `wv` and `dustDrift` are scene-head helpers in `chamkaur.mjs`, and other scenes write their own.
- Places come back: the Mughal hall in hook and guru, and Anandpur several times.

Each of the run's 85 storyboard `setting` lines is worded differently, though. So measure first.

**Read first:** `scripts/scene_agent.py` `draw_cast()` and how the cast reaches prompts (`cast.mjs`, the `{{cast}}` line);
`scripts/shot_library.py` `split_shots()` (its head); `scripts/block_search.py` `normalise()`.

## 10a. Measure: `scripts/sets_report.py <film dir>` (local, no Claude)

1. **Places.** For every storyboard shot, collect `normalise()` tokens of:
   - `setting` and `things`
   - the shot's `blocks` whose group is `Forts and ground` or `Skies and land`
   - `kind`

   Then link two shots when the Jaccard of their token sets is at least 0.35, and take the connected groups (single link).
   - Report every group of 3 or more shots that spans 2 or more scenes: its shots, and the tokens most of them share.
2. **Helpers.** For every scene file in `scenes/`, take the head's `const <name> =` definitions (`split_shots`).
   - Report the names that appear in 2 or more scenes.
   - For each, say whether the bodies are identical after collapsing whitespace.
   - Say whether a body uses only its own parameters and kit exports, or also uses `S`, `w` or another scene name (a **closure**).
3. Write `pipeline/tmp/sets-report-<film id>.md` and print its summary.

Run it on `pipeline/tmp/promote-zafarnama`. Write the counts in PROGRESS, then **stop and ask**. Propose 10b only when there are at least
3 place groups or at least 5 recurring helpers; otherwise say the step is not worth it for films like this one.

## 10b. Build (only on the user's yes)

1. **Helpers, by script.** Recurring helpers with identical bodies and no closure go to `kit/lib/promoted/<film id>-helpers.mjs`.
   - Add `apply_helpers(film_dir, names)` to `promote_blocks.py`. It reuses `apply()`'s copy, import-rewrite, clash and catalogue code;
     the catalogue entry is a `helpers` entry, not a block.
   - Leave helpers with a closure where they are, and list them in the report.
2. **Sets, one Claude call per film.** `scene_agent.draw_sets(film_dir, env, cfg)` runs after `draw_cast()` when `VP_SETS=1` and 10a
   finds a place group.
   - It mirrors `draw_cast()`: its prompt `agents/set-writer.md`, its tools, its checks, and its guard of shared folders.
   - It writes `<film>/sets.mjs`: one export per place group, `set<Name>(id, opts) -> {sky, far, mid, front}` (SVG strings for
     depths 0, 0.3, 0.6 and 1.25). `opts` holds `{seed, light: 'dawn'|'day'|'dusk'|'night'}`.
   - It also writes `sets.test.mjs`, and a still of every set.
   - Write `agents/set-writer.md` in the style of the cast prompt. Its bar: depth, something alive, ground line, no figures.
3. **Writers use them.**
   - The slice (7b) gets a key `sets`: for each group shot in a place group, `{name, signature, import: "../../sets.mjs", still}`.
   - The one-call prompt gets the line `- This film's sets: ../sets.mjs, already drawn; start a shot of that place from its set.`
     when `sets.mjs` exists.
4. **Tests,** under the stand-in:
   - `sets_report` on a synthetic storyboard: grouping, the 3-shot/2-scene rule, identical and closure helpers.
   - `apply_helpers`: copy, catalogue, check green.
   - `draw_sets`: called only with the flag and a place group; the slice and prompt lines appear only when `sets.mjs` exists.

## 10c. Trial (spends Claude usage: the user says "go")

- Use copies of the working copy as in step 8, with guru, oath and sarsa (baseline 5.72 + 5.73 + 0.90 USD).
- These scenes are in the shot library, so set `VP_SHOT_EXCLUDE=<zafarnama film id>-guru,<zafarnama film id>-oath,<zafarnama film id>-sarsa`
  for every variant.
- Variant **d**: the step 8 winner with `VP_SETS=1`. Compare it with the baseline, and with the winner on the same three scenes
  (variant **e**) if the user wants that run as well.
- Measure as step 8 does. Add the rows to PROGRESS; the user decides.
- If accepted, add `"VP_SETS": "1"` to `env.json`, commit, push.
