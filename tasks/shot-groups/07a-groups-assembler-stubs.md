# Step 7a: groups, the assembler, stubs and the stub filter

New module `scripts/shot_groups.py`, so `scene_agent.py` stays readable. It holds the pure logic of Part B; step 7c wires it in.

**Read first:**
- `kit/build.mjs` lines 84-106: it imports `scenes/<id>.mjs`, calls its default function with `ctx`, and awaits it
- `kit/engine.mjs` lines 39-60: `shot()` returns `{ S, sid, sel, depth, c, off, t0, t1 }`; `cam(sh, t, d, c, ease)`
- `scripts/scene_agent.py` `scene_data()`: shots carry `id, kind, t0, t1, at {w, d}, transition {kind, ...}, blocks, battles?, new?`
- the `Base` class of `scripts/test_scene_agent.py`: how a buildable test film is made from `kit/fixtures/zorawar`

## `make_groups(shots, size=4)`

- **Glue** shot i to shot i+1 when any of these holds:
  - shot i's kind is `board` and shot i+1's kind is `fight`
  - shot i has `battles` and shot i+1's kind is `fight`
  - the two share a battle id (a battle is a string id or a dict with `id`)
- **Pack** the glued runs in order into groups of at most `size` shots. A run longer than `size` is a group on its own.
- **Merge** a final group of 1 shot into the group before it, so groups of `size + 1` are allowed for this. A scene of 1 shot is 1 group.
- **Return** `[{"id": "g1", "shots": ["A", "B", "C"], "t0": <A.t0>, "t1": <C.t1>}, ...]`. It is deterministic.

## `write_assembler(film_dir, sid, groups, written)`

`written` is the set of group ids whose part file `scenes/<sid>/<gid>.mjs` exists. The function writes `scenes/<sid>.mjs` exactly in this form:
```js
// Made by scripts/scene_agent.py from work/<sid>/groups.json. Do not edit: each group's shots are in scenes/<sid>/<gid>.mjs.
import { stubShots } from '<(ROOT / "kit" / "tools" / "stub.mjs").as_uri()>';
import g1 from './<sid>/g1.mjs';
export default async function (ctx) {
  const [S, w] = ctx.open('<sid>');
  let prev = null;
  prev = await g1({ ...ctx, S, w, prev });
  prev = stubShots(S, prev, [["D", 12.48, 15.1], ["E", 15.1, 18.0]]);   // g2, not written yet
  ctx.scenes.push(S);
}
```
- Write one line per group, in order: an `await` line for a written group, a `stubShots` line for an unwritten one.
- Import `stubShots` only when some group is unwritten.
- The times are the group's shot `t0`/`t1`.

## `kit/tools/stub.mjs`

`export function stubShots(S, prev, list)`. For each `[name, t0, t1]`:
- `const sh = shot(S, name, t0, t1, { layers: [[0, '<rect x="-600" y="-900" width="2280" height="3720" fill="#1a1f2e"/>']] });`
- `cam(sh, t0, r2(t1 - t0), [1.04, 540, 960], 'none');`

It imports `shot` and `cam` from `../engine.mjs` and `r2` from `../rig.mjs`, and returns the last shot made (`prev` when the list is empty).

## `drop_stub_problems(problems, sid, stubs, off)`

`stubs` is `[[name, t0, t1], ...]` in scene seconds, and `off` is the scene's film offset (`build-data.json` `scenes[].off`). The
check messages name a shot (`<scene> shot <name>`, `<sid>-<name>`) or a film time (`at 81.20 s`). The function drops a problem when:
1. it contains `shot <name>` or `<sid>-<name>` for a stub name, or
2. a film time `(\d+\.\d+) s` in it falls in a stub window `[off + t0, off + t1]`, or
3. it is a per-scene density problem of this scene (`<sid>: ` and `per 10 s`, or `needs ... (... per 10 s)`), because stubs have no sounds or life.

Keep every other problem, and always keep `the build crashed`.

## The calibration test (this is what proves the filter)

In `scripts/test_shot_groups.py`, make a buildable film the way `test_scene_agent.Base` does. For one scene, write an assembler with
**no** written group, so every shot is a stub. Then:
- `scene_agent.build_scene(film, sid)` returns a non-empty list. This proves the filter is exercised.
- `drop_stub_problems(...)` on that list returns `[]`.
  - If it does not, add the narrowest pattern that matches only the stub problems you see.
  - List every pattern in the function's docstring, with the check it comes from.
- On a synthetic list, a problem naming a non-stub shot, a time outside the stub windows, and a crash are all kept.

## Other tests (same file)
- `make_groups`: the shot counts `[5, 10, 12, 19, 13]` give groups of 2-5 shots and no group of 1; a board shot followed by a fight
  shot is never split; the same input gives the same output.
- `write_assembler`: the exact text for 0, some, and all groups written; no `stubShots` import when all are written.
- A built assembler with all groups written as plain parts (a part that only makes shots like the stub) builds with the same problems
  as an ordinary scene file.

## Done when
- `python -I -X utf8 scripts/test_shot_groups.py` is OK.
- The full suite is green (`kit/` changed).
- You committed, pushed, and added the PROGRESS row, with the patterns the calibration needed.
