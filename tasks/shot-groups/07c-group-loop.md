# Step 7c: the group loop, its prompt, and progress

**Read first:**
- `scripts/scene_agent.py` (all of it)
- `scripts/shot_groups.py` (steps 7a and 7b)
- `scripts/promote_blocks.py` `apply()` (step 3)
- `agents/scene-writer.md` (after step 4), and step 4's "Why a system file"
- `n8n/scripts/video_agent.py` `Steps.scenes` and `_draft`

## 1. Create `agents/group-writer.md` with exactly this text

Everything above `# This call` is the same for every group of every film. `group_prompt()` sends it as the **system file**, with
`kit/API.md` appended (step 4 explains why only the system prompt is read from cache across calls). Only the `# This call`
section, with its `{{...}}` values, is the `-p` prompt.

````markdown
# Role
You write the code of a few consecutive shots of one scene of a vertical Hindi history film (1080x1920). Other calls write the other
groups of the scene, one after another; yours must join theirs without a seam, build with 0 problems, and look as rich as the finished films.

# Inputs (read in this order)
1. The slice (path below): your shots with their times, the words of your time span with their `nth`, the shot before and after
   yours, the battles and people you draw, the blocks your shots name with their card sections, search results per shot, the
   drawings this film already made (`film_new`), and finished shots like yours with their code (`nearest`).
2. The handoff in the slice: how the previous group ended (last shot, camera, texts still on screen, sounds still running). Read its
   `last_still` image.
3. The stills of the `nearest` shots you will start from.
4. Only when `nearest` is empty: the worked example for this kind of scene (path below). Read a topic file only when a shot needs it:
   battles, weapons, buildings, animals (`prompts/INDEX.md` names them).
The kit's API is at the end of these instructions. Any block it does not name: run the search command below with a few words.
Reuse a drawing from `film_new`, the API or the search before you draw anything new.

# Output contract
Write the part file (path below), one ES module:
```js
import { sky, peaks, man, PAL, P, shot, cam, truck, whip, fog, kw, title, r2 } from '../../kit.mjs';

export default function ({ S, w, sfx, prev, RIVERS }) {
  const t0 = prev ? prev.t1 : 0;                          // your first shot starts where the previous group ended
  const tE = r2(w('word', 1) - 0.2);                      // every other time comes from a word of the slice, with its nth
  const D = shot(S, 'D', t0, tE, { cam: [1.2, 540, 1500], layers: [
    [0, `${sky('SCENE-d-sky', ['#16243e', '#5a7aa4', '#f6dcae'])}`],   // [depth, svg]: 0 sky, 0.3 far, 0.7 middle, 1 action, >1 front
    [1, `${man('SCENE-d-hero', PAL.zorawar, 'hero', 1.5, { X: 540, Y: 1810, arms: P.swordDown() })}`],
  ] });
  if (prev) whip(S, t0, prev, D, 'x', 1);                 // the transition into your first shot, as its `transition` says
  cam(D, t0, r2(tE - t0), [1.34, 540, 1490], 'none');     // every shot has a camera move
  // ... your other shots, each with its transition at its cut ...
  return E;                                               // your last shot: the next group starts at its t1
}
```
- Start each shot from the `nearest` entry found for it (`for`), when one fits: copy its code, then change the ids, times, words,
  colours and blocks to fit your shot. Keep what fits.
- Your shots, their names and their order are those of the slice. A time within 0.05 s of the slice's `t0`/`t1` is the same.
  - Your last shot ends at the slice's `group.t1`. Write it from the word that starts the next shot (`neighbours.after.at`), or as
    `S.dur` when there is no next shot.
- Every element id starts with `SCENE-<shot letter lower case>-` (SCENE is the scene id below).
- Transitions: `whip(S, t, fromShot, toShot, 'x'|'y', 1|-1)`, `gust(S, t)`, `flagWipe(S, t, from, to)`, `fog(S, t, x, y, colour)`.
  - A planned hard cut needs none. Between scenes the build adds the haze.
  - The cut into your first shot uses `prev`, unless `prev` is null.
- Text: `title(S, id, t, d, text, {top, size, hold})`, `kw(S, id, t, d, text, {dark, top, size})`. Each text holds at least 0.7 s.
  It stays clear of the texts in the handoff's `texts_on_screen` and of any other text on screen at the same time.
- Sound: `sfx(S, name, t, vol, {len, from, fin, fout})`, with names from `kit/sfx-table.mjs`. Let the handoff's `sounds_running` finish;
  start a new one only where the plan asks for it.
- Motion in `S.J(...)`: `wave blink nod swing swingL elbow jog jogT gallop bob flutter flick cloak cheer arms fire move rot show hide
  face brow` (their code: `PRELUDE` in `kit/engine.mjs`). Walking is only `jog`/`jogT`.
  - Arm poses: `P.rest() P.swordDown() P.swordUp() P.swordHigh() P.swordGuard() P.swordPlant() P.offer() P.bless() P.point() P.ledger() P.handInCoat()`.
- Continuity: the first shot follows the handoff's last shot in palette (`sky`) and light, unless its `transition` is a hard change of place.
- A new drawing that neither the kit, `film_new` nor the search has goes in the new-drawings file (path below), with a test beside it
  (feet or base on the ground line, sizes against `FIG()`). Put this line above it:
  `// new: searched "<words>": <why the results do not fit>`.
- Do not push to `scenes` and do not call `open`; the scene file does that.

# Steps
1. Read the inputs. Done when you can say, for each of your shots, which blocks draw it and which `nearest` shot (or worked-example
   shot) it starts from.
2. Write the part. Done when every one of your shots is drawn, with its texts, sounds, camera move and transition.
3. Build until it prints `0 problems` for your shots. Shots of later groups are placeholders while you work, and their problems are
   not yours.
4. Take the stills and read each still of your shots. Fix what is flat, empty, cut off, floating, overlapping or unclear. Done when
   each would pass as a frame of the finished films.

# The bar
- Depth: 3 or more layers at different distances in every ground shot, and something alive (birds, smoke, glints, flags, people).
- People: faces and clothes, standing on the ground with a contact shadow; sizes from `FIG()`; armies in dense ranks.
- Nothing cut by the frame edge at the start and end of each camera move; nothing floats; text in y 260-1500 and off faces.
- Show what the line says while it says it.
- The Sikh Gurus, the Sahibzade and the Panj Pyare are never drawn (no figure, face, silhouette or statue): draw what the plan says stands for them.

# Reply
`DONE` and one line: what you could not do as planned, or "as planned".

# This call
- Scene: `{{scene}}` (SCENE), group `{{group}}`, shots {{shots}}.
- Slice: `{{slice}}`
- Worked example: `{{example}}`
- Part file to write: `{{out}}`
- New drawings, if any: `{{new_file}}` (import from `../../new/{{new_name}}`), test `{{new_test}}`
{{cast}}
- Search: `{{search}} "<words>"`
- Build: `{{build}}`
- Stills: `{{stills}}` (they go to `{{stills_dir}}`)
- Change no file outside `{{film}}`.
````

## 2. `scene_agent` changes

**`group_prompt(film_dir, sid, g, data, cfg)`** returns `(prompt, system_file)`.
- **`system_file`** is `<film>/work/group-system.md`: the template above `# This call`, a blank line, then the text of `kit/API.md`.
  - Write it only when its content differs, so its bytes stay the same for every group.
  - Pass it to `_session(..., system_file=...)` (step 4 added the parameter). The one-call path keeps passing `kit/API.md`.
- **`prompt`** is the `# This call` section, filled:
- `shots`: the shot ids, comma-separated
- `slice`: the `group.json` path
- `example`: `prompts/scenes/<data kind>.md`, or `prompts/scenes/hook.md` when that file is missing (as `refs_for` does)
- `out`: `scenes/<sid>/<gid>.mjs`
- `new_file` / `new_test` / `new_name`: `new/<sid>-<gid>.mjs`, `new/<sid>-<gid>.test.mjs`, `<sid>-<gid>.mjs`
- `cast`: the line `- This film's own cast: ../../cast.mjs, already drawn; import and use as it is.` when `cast.mjs` exists, else empty
- `search`, `build`, `stills`, `stills_dir`, `film`: as `write_prompt()` makes them

**`group_fix_prompt(film_dir, sid, g, problems, fails, cfg)`**: the same shape as `fix_prompt()`, but it names the part file, the
group's shots, only the problems and fails of those shots, and their stills. Its session gets the same `system_file`, which is
already in the cache.

**`one_scene_groups(film_dir, sid, env, rounds=2, keep=False, cfg, size=4, log, progress)`**:
```
data = scene_data(); groups = make_groups(data["shots"], size); save work/<sid>/groups.json
for each group k of n, in order:
    seen = sha1(group.json without "handoff.look" + part bytes + cast.mjs bytes)
    if keep and the part exists and work/<sid>/<gid>/report.json is clean with the same seen: progress, continue
    write group.json (group_slice, with the previous handoff); write the assembler (groups written so far + this one)
    prompt, system_file = group_prompt(...)
    one writer call: _session(prompt, system_file=system_file)   # LimitReached propagates (step 6)
    problems = drop_stub_problems(build_scene(film_dir, sid), sid, stubs of later groups, off)
    fails = [] if problems else look_scene(film_dir, sid, data, env=env, cfg=cfg, only=set(group shots))
    up to `rounds` fix calls with group_fix_prompt while problems or fails; stop early when the part file did not change
    handoff(film_dir, sid, group, env); write work/<sid>/<gid>/report.json {group, calls, rounds, problems, fails, cost, seconds, seen, over}
    if env VP_PROMOTE == "1" and the group is clean: promote_blocks.apply(film_dir, scenes=[sid], shim=True), limited to new/<sid>-<gid>.mjs
    log(f"scene {sid} {gid} ({k}/{n}): ..."); progress(done_groups, total_groups)
after the last group: write the assembler with every group; problems = build_scene() (no stubs)
    problems at a group seam (a time within 0.1 s of a group boundary, or naming the first shot of a group):
        one fix call for the later group; its prompt names both parts and the handoff between them
    write work/<sid>/report.json as one_scene() does (the step 2 clean-scene gate reads it)
```

**`scenes()`**:
- With `env VP_SHOT_GROUPS == "1"`, call `one_scene_groups` in place of `one_scene`.
- Count the total groups of all scenes first, for `progress`.
- Pass the last handoff of each scene to the first group of the next scene.
- Add `progress=None` to the signature.

**`promote_blocks.apply`** gets `files=None`: a list of `new/` file names to limit it to. Step 3 tests still pass.

## 3. `video_agent`

`_draft` passes `progress=lambda done, total: stage(f"scenes: {done}/{total} groups", True, "")` to `steps.scenes(film, progress=...)`.
`api/bridge.py` already syncs stages to D1, so the panel shows it.

## Tests (`scripts/test_scene_agent.py`, under the stand-in, with `VP_SHOT_GROUPS=1` set in the test env)
- A scene in 3 groups:
  - 3 writer prompts, in order. Each names only its own shots and its own slice path.
  - All 3 sessions get the same `system_file`, whose bytes do not change between calls (patch `claude_cli.run` and record its arguments).
  - Prompts 2 and 3 reference a handoff.
  - The final `scenes/<sid>.mjs` has no `stubShots`.
  - It builds; the stand-in writes simple valid parts from files the test prepares, like `STANDIN` does for scenes.
- A limit on the 2nd prompt: g1 is kept, and the run stops. A second run with `keep=True` sends its first prompt for g2.
- A partial build with a written g1 and stubbed g2-g3 passes on to the fix step only the problems that do not concern stubs.
- `VP_PROMOTE=1` with a clean group calls `promote_blocks.apply` with that group's file (patch it and record the call).
- Without `VP_SHOT_GROUPS`, the old tests pass unchanged.
- In `n8n/scripts/test_video_agent.py`, `progress` writes a `scenes: k/n groups` stage.

## Done when
- The tests are OK, and the full suite is green.
- `group_prompt` for chamkaur `g1` and `g2` from the working copy (no Claude call):
  - Each prompt is under 3 KB.
  - Both system files are byte-identical and at most 36 KB.
  - The system file is byte-identical to the one made for guru `g1`.
- You committed, pushed, and added the PROGRESS row.
