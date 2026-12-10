# Step 3b: the shot library (copy the nearest finished shot, then edit it)

Writers today get one worked-example file per scene kind and are told to write every shot new. Editing a finished shot costs far
fewer output tokens than writing one, and keeps the quality of approved work. This step stores every finished shot of approved
scenes in the kit, with tags, and finds the nearest ones for a planned shot. Steps 4 and 7b hand them to the writers.

**Read first:**
- `scripts/block_search.py` (step 1): its normalisation, synonyms and BM25
- `scripts/promote_blocks.py` `kit_exports()` (step 2)
- `kit/fixtures/zorawar/scenes.mjs` lines 43-80, and `prompts/scenes/examples-zorawar.json` (its `examples` list: `scene`, `shots`, `shows`)
- `pipeline/tmp/promote-zafarnama/scenes/chamkaur.mjs` lines 1-62 (how a run's scene file lays out its shots)

## 1. Share the scoring code

`shot_library.py` uses step 1's scoring.
- If `block_search.py` does not already have them as functions, move the code into `normalise(text) -> list[str]`,
  `expand(tokens) -> list[str]` (the synonyms) and `bm25(docs: list[list[str]], query: list[str], k1=1.2, b=0.75) -> list[float]`.
- Import them; do not copy them. Step 1's tests stay green.

## 2. Split a scene file into shots: `split_shots(text) -> list[dict]`

Both layouts are the same at shot level: each shot is one statement `const X = shot(S, 'X', ...)`.
- A **scene** starts at a line containing `open('<sid>')`. It ends at the next `scenes.push(S)` line, the next `open(` line, or the end of the
  enclosing function, whichever comes first.
- A shot's **lead-in** is the run of lines directly above its `shot(` line that are blank, comments, or start with `const ` / `let `.
- Shot k **starts** at its lead-in and **ends** on the line before shot k+1's lead-in. The last shot ends on the line before the scene's end.
- The **head** is the part of the scene from its `open(` line to the first shot's lead-in. **File helpers** are the top-level `function`
  and `const` definitions outside the scene functions (for example `function SIKHP()` at the end of `chamkaur.mjs`).
- Each shot gives `{sid, letter, code, lead}`. `lead` is the text of the lead-in's comment lines, without `//`, `=` runs and the letter prefix
  (`A 0 - tB:` or `A —`).

## 3. Admit a shot: the gate

A shot's **helpers** are the definitions from the head and the file helpers whose names its code calls. Collect them transitively,
3 levels deep. A definition is its whole statement: a one-line `const`, or a `function`/arrow body up to its matching closing brace
(count braces outside strings).

The shot is admitted when all of these hold:
1. Its code holds exactly one `shot(` call.
2. Every called name resolves. The names are those matched by `(?<![\w.$])([A-Za-z_$][\w$]*)\s*\(` in the code and its helpers.
   A name resolves when it is one of:
   - a key of `kit_exports()`
   - a name defined in the code or its helpers (`const`, `let`, `function`, arrow parameters)
   - a motion name of `block_search.MOTION`
   - one of `w sfx S open String Number Array Object Math JSON parseInt parseFloat isNaN`
3. Code plus helpers are 7 KB or less (UTF-8).

A rejected shot is listed in the build report with its reason: `two shots`, `cannot resolve <name>`, or `too long (<bytes>)`.

## 4. The library on disk (committed; it works on any PC)

```
kit/shots/index.json         {"version": 1, "shots": [entry, ...]}
kit/shots/code/<id>.js.txt   helpers, a blank line, then the shot code
kit/shots/stills/<id>.jpg    540 px wide, or none
kit/shots/sources.json       what build() reads
```
- The `.js.txt` extension keeps every kit tool (scan, shim, build) from loading the code.
- `id` = `<film id>-<sid>-<letter lower case>`.
- Entry: `{id, film, scene, shot, status, kind, shows, setting, camera, transition, calls, helpers, bytes, still, code}`.
  - `calls` lists the called names that are `blocks.json` blocks.
  - `code` and `still` are paths relative to the root.

`kit/shots/sources.json` starts as:
```json
{
 "note": "Finished scenes the shot library is built from. chamkaur joins after the step 8 trial: it is the trial scene.",
 "sources": [
  {"film": "zorawar-v6", "status": "approved", "file": "kit/fixtures/zorawar/scenes.mjs", "examples": "prompts/scenes/examples-zorawar.json"},
  {"film": "<film id from pipeline/tmp/promote-zafarnama/film.json>", "status": "pending approval", "dir": "pipeline/tmp/promote-zafarnama",
   "scenes": ["guru", "oath", "sarsa"]}
 ]
}
```

**Tags per source:**
- **`dir` source** (a run film):
  - `code` comes from `scenes/<sid>.mjs`.
  - `shows`, `setting`, `kind`, `camera` and `transition` (its `kind`) come from that shot in `storyboard.json`.
  - The still is the `work/<sid>/stills/stills.json` entry of the shot with `why == "middle"`, else its first entry, saved with Pillow.
- **`file` source:**
  - `shows`: the `examples` entry whose `scene` matches and whose `shots` holds the letter, else `lead`.
  - `kind`: the example's first group, else `"scene"`.
  - `setting`: `lead`.
  - `camera`: the shot's `cam(`/`truck(` lines, stripped.
  - `transition`: `whip`, `fog`, `gust`, `flagWipe` or `cut`, from the first transition call in the code.
  - `still`: `null`.

## 5. `scripts/shot_library.py`

- `build(root=ROOT) -> dict`
  - Writes everything under `kit/shots/` from `sources.json`, replacing entries of the same `film`.
  - Returns `{admitted, rejected: [{id, reason}]}`.
  - Running it twice gives byte-identical files.
- `query_for(shot: dict) -> str`: the storyboard shot's `shows`, `setting`, `camera`, `transition.kind`, its `blocks`, `figures.doing`
  and its `life`, joined by spaces.
- `search(query, n=2, exclude=None, root=ROOT) -> list[dict]`
  - BM25 over these document fields: `calls` x2, `shows` x2, `setting` x1, `camera` x1, `transition` x1, `kind` x1.
  - Multiply by 1.1 when `approved`.
  - `exclude=(film, scene)` drops that scene's own shots.
  - It also drops entries whose id starts with any comma-separated prefix in the env value `VP_SHOT_EXCLUDE`. Trials set it, because
    a trial copy has a new film id but the same scenes as a library film.
  - Results: entries plus `score`; score 0 is dropped; ties are broken by id.
- `nearest(film_dir, sid, n=2, root=ROOT) -> dict`
  - For each shot of `scene_data(film_dir, sid)`: `search(query_for(shot), n, exclude=(film id, sid))`, as
    `{shot id: [{id, film, scene, shot, shows, score, still, code}]}`.
  - `still` and `code` are absolute paths.
- CLI:
  - `python -I -X utf8 scripts/shot_library.py build` prints the counts and the rejected list.
  - `... search "<words>" [--n 2] [--json]`.

## Tests (`scripts/test_shot_library.py`, temp root)
- **`split_shots`**, on two synthetic sources, one in each layout:
  - shot spans
  - lead-in comments
  - a head helper and a file helper carried with their transitive helper
- **The gate:** one rejected shot for each of the three reasons.
- **`build` twice:** identical bytes; replacing a film's entries.
- **`search`:**
  - a battle query ranks the synthetic battle shot first
  - `exclude` drops the scene's own shots, and `VP_SHOT_EXCLUDE` drops entries by id prefix
  - an approved shot beats an equal pending one
- **`nearest`**, on a temp film made like `test_scene_agent`'s `Base`: the shape of the result.

## On the real repo (local, no Claude)
1. `python -I -X utf8 scripts/shot_library.py build`. **Stop rule:** fewer than 40 shots admitted; tell the user the rejected reasons.
2. `shot_library.py search "mud fort on a hill at dusk, flag on the roof"` lists a fort shot first.
3. `kit/shots/index.json` has no `chamkaur` entry.
4. `blocks.py check` is still green; the full suite is green (`kit/` changed).

## Done when
- The tests are OK, and checks 1-4 pass.
- You committed, pushed, and added the PROGRESS row with admitted and rejected counts.
