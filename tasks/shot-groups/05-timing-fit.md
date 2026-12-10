# Step 5: check that every voice clip fits its scene, before any scene is written

The last run crashed in `kit/build.mjs:61` for `n01_hook` (hook, 11.033 s), `n06_sirhind` (21.2 s) and `n07_zafarnama` (44.167 s),
because `LEAD + clip length > scene length - 0.25`. That is pure timing, known before any scene exists. Yet the scene writers were paid,
and fix rounds ran, against slots the clips cannot fit.

**Read first:**
- `kit/build.mjs` lines 38-66 (the film, the timing, the voice loop with the rule at line 61)
- `kit/film.mjs` (`loadFilm`, `timing`)
- `scripts/scene_agent.py` `scenes()`

## Build `kit/tools/fit.mjs`

- `node kit/tools/fit.mjs <film dir>` prints JSON `{"problems": [...], "scenes": {sid: {"dur", "need"}}}` and exits 1 when there are problems.
- It loads the film with `loadFilm` and `timing` exactly as `build.mjs` does.
- For each scene id in `ORDER`, with `id = LINE[scene]`:
  - Use the clip length `words[id].dur` from the timing, not ffprobe. The voice files may not exist yet, and `build.mjs` line 60 holds
    them to within 0.1 s of it anyway.
  - `need = LEAD + dur + 0.25`.
  - If `need > DUR[scene]`, add the problem
    `` `${id} does not fit ${scene}: needs ${need.toFixed(2)} s, has ${DUR[scene]} s` ``.
- It writes no file.

## Use it in `scene_agent.scenes()`

- Right after `setup()`, and before the cast step and any writer, run `fit.mjs` through `_node()`.
- If it exits 1, return at once:
  `{"scenes": [], "cast": {"calls": 0, "cost": 0.0, "need": [], "problems": []}, "problems": ["timing: " + p for p in problems]}`.
  `video_agent` then shows them in the stage `scenes built`, with no Claude call made.

## Tests
- Node: `kit/test/fit.test.mjs`.
  - On a temp copy of `kit/fixtures/zorawar`, fit exits 0.
  - With one entry of the copy's `narration/words.json` made 3 s longer (its `dur` and last word end), it exits 1 and names that line.
  - Follow the existing `kit/test/*.test.mjs` for setup (`_env.mjs`).
- Python: in `scripts/test_scene_agent.py`, `scenes()` on a film whose clip does not fit returns the `timing:` problem, and the
  stand-in received **0** prompts.

## On the real run (read-only)

Run `node kit/tools/fit.mjs pipeline/tmp/promote-zafarnama`. Expect exactly `n01_hook`, `n06_sirhind` and `n07_zafarnama`, each with
its need and length. Write the three lines in PROGRESS and tell the user.

**Stop rule:** how to fix this film's timing is the user's decision. Options are a longer `total` or other tail settings in `film.json`,
or shorter lines. Edit no `film.json` of a run.

## Done when
- The tests are OK, and the full suite is green (`kit/` changed).
- The fit output for the run is in PROGRESS, and the user has it.
- You committed and pushed.
