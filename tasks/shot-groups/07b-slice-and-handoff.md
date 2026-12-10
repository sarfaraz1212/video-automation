# Step 7b: the slice and the handoff

Both go in `scripts/shot_groups.py`, and both are written by scripts.

**Read first:**
- `kit/film.mjs` lines 40-47: how `W(line, word, nth)` finds a word, and how it counts `nth` (1-based, over the line's words)
- `scripts/scene_agent.py` `scene_data()`
- `scripts/block_search.py` (step 1)
- `scripts/shot_library.py` `search()` and `query_for()` (step 3b)
- `scripts/vision_review.py` `local_model()` and `_ollama()`

## `group_slice(film_dir, data, groups, gid, handoff=None)` writes `work/<sid>/<gid>/group.json`

`data` is `scene_agent.scene_data(film_dir, sid)`.

| Key | Content |
|---|---|
| `scene` | `id, kind, date, dur, line_id, line` from `data` |
| `group` | `id`, `n` and `of` (for example 3 of 6), `t0`, `t1`, and `shots`: the group's full shot dicts from `data["shots"]` |
| `neighbours` | `before` and `after`: the shot just outside the group on each side, as `{id, kind, shows, at, transition, t0, t1}`, or `null` |
| `words` | the entries of `data["words"]` with `t` in `[t0 - 0.5, t1 + 0.5]`, each with `w`, `t` and `nth` (count each word in the whole line, in order, the way `film.mjs` `find` counts) |
| `battles`, `people` | only those the group's shots use (battle ids from shot `battles`; people from shot `cast`) |
| `blocks` | for each id in the group's shots' `blocks`: `{id, signature, card}`. `card` is only that block's section, cut from its group card file (`kit/blocks.json` `groups[group].card`) from the line `## <id>` up to the next `## ` line |
| `search` | for each shot: `block_search.search(shows + " " + setting + " " + " ".join(life) + " " + figures.doing + " " + new names, n=8)`, without the ids already in `blocks`; the top 5 as `{id, signature, draws}` |
| `film_new` | every export of the film's `new/*.mjs` (not `*.test.mjs`): `{name, signature, import: "../../new/<file>"}` |
| `nearest` | finished shots to start from (step 3b). For each group shot, `shot_library.search(shot_library.query_for(shot), n=2, exclude=(film id, sid))`. Take them round-robin (each shot's best first, then each shot's second), skipping repeats, up to 3 entries. Each entry is `{id, for, shows, still, code}`: `for` names the group shot it was found for, `still` is an absolute path or `null`, and `code` is the text of its `.js.txt` file. Stop adding when the codes reach 12 KB together |
| `handoff` | the previous group's handoff dict, or the last handoff of the previous scene for `g1`, or `null` |

**Size limit: 36 KB** (UTF-8 bytes of the JSON). Over it, cut in this order until it fits:
1. Each `card` to its first 15 lines.
2. `search` to 3 per shot.
3. `nearest` to 1 entry.
4. Still over: set `"over": <bytes>` and keep the file. Step 7c puts that in the group report.

## `handoff(film_dir, sid, group, env=None)` writes `work/<sid>/<gid>/handoff.json`

Run it after the group's scene build and stills, from `work/<sid>/project/build-data.json`, `timing.json`,
`work/<sid>/stills/stills.json`, the part `scenes/<sid>/<gid>.mjs` and `new/<sid>-<gid>.mjs`. `off` is
`build-data.json` `scenes[sid].off`; `t1` is the group's `t1`.

| Key | Content |
|---|---|
| `scene`, `group`, `t1` | ids and the end time (scene seconds) |
| `last_shot` | from `build-data.json`, the group's last shot: `name, t0, t1, kind, depth, fade` |
| `transitions_at_end` | `build-data.json` `transitions` of the scene with `abs(t - t1) <= 0.05` |
| `texts_on_screen` | `timing.json` `TEXTS` of the scene with `t < off + t1 < e`, as `{text, top, h, until}` (`until = e - off`) |
| `sounds_running` | `timing.json` `CUES` of the scene with `start < off + t1 < start + len`, as `{name, t, len}` |
| `last_still` | absolute path of the `stills.json` entry of the last shot with `why == "end"`, else the latest `t` of that shot |
| `camera_end` | the last line of the part source containing `cam(` or `truck(`, stripped, at most 200 characters, or `null` |
| `sky` | the `#rrggbb` colours inside the part's last `sky(` call |
| `imports` | sorted names from the part's `import { ... }` statements |
| `ids` | sorted distinct prefixes matching `<sid>-[a-z0-9]+-` in the part |
| `new` | export names of `new/<sid>-<gid>.mjs`, or `[]` |
| `look` | `null`, unless the env has `VP_HANDOFF_LOOK=1` and `vision_review.local_model(env)` is set; then the text of `vision_review._ollama("Describe this frame in at most 3 sentences: what is on screen, where the camera is, the light and the colours.", [Path(last_still)], model, env, 120)`. Any exception gives `null` |

## Tests (`scripts/test_shot_groups.py`)
- **Slice:**
  - On the storyboard fixture used by `test_scene_agent` (`BOARD`), with a film made like `Base`: only the group's words, with `nth` right for a word that appears twice.
  - `blocks` holds sections, not whole cards; the JSON is 36 KB or less.
  - `film_new` lists a test `new/` file's exports.
  - `nearest`, on a temp shot library:
    - round-robin order, no repeats, at most 3
    - the 12 KB cap
    - no shot of the scene being written
    - cut to 1 when the slice is over the limit
  - `neighbours` is right at the first and last group.
- **Handoff:** on synthetic `build-data.json`, `timing.json`, `stills.json` and part source in a temp film:
  - every key, including a text that crosses `t1` and one that ends before it
  - `look` is `null` without the flag
  - with the flag and a patched `_ollama`, `look` is its text; with a patched `_ollama` that raises, it is `null`

## Done when
- The tests are OK, and the quick suite is as green as the baseline.
- You committed, pushed, and added the PROGRESS row.
