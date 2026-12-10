# Step 11 (Part C): regular shots as a spec, compiled to code

**Start only after step 9 is done and the user says "start part C".**
- Step 11a spends nothing.
- 11b needs the user's yes on 11a's numbers.
- 11c spends Claude usage and needs a "go".

**The idea, from a template-based animation repo:** the model writes a few lines of JSON, and a fixed program turns them into the
animation. Our storyboard is regular:
- 81 of 85 shots are ground scenes, and 83 of 85 use only catalogue blocks.
- About 45 cameras are a plain push or pull.
- There are only 4 transition kinds.

So many shots need no free code. A spec is far fewer output tokens than code, and a script checks it before any build.

**Read first:**
- `kit/engine.mjs`: `shot`, `cam`, `truck`, `whip`, `gust`, `fog`, `flagWipe`, `kw`, `title`, `S.J`, `PRELUDE`
- `kit/rig.mjs` `man` and `P`
- three admitted shots in `kit/shots/code/`
- `scripts/shot_library.py`

## 11a. Measure (local, no Claude)

1. **`scripts/spec_report.py`** reads `kit/shots/index.json` and calls a shot **regular** when its code (helpers included) has only:
   - one `shot(` with `layers`, whose template strings hold only `${name(...)}` calls of kit exports, `.map(...).join('')` over such
     calls, and plain SVG of at most 300 characters per layer
   - at most one `cam(` and one `truck(`
   - transitions from `whip gust fog flagWipe`
   - texts from `title kw`
   - `sfx(` calls
   - `S.J(` strings that call only `PRELUDE` motions or one `tl.fromTo`/`tl.to`
   - helpers that are kit exports

   It prints the share of regular shots, overall and per film, and the mean code bytes of the regular ones.
2. **Write specs by hand** (you, in files; this is not a pipeline call) in the schema below for 3 regular library shots. Compare their
   bytes with their code bytes.
3. Write the numbers in PROGRESS and **stop and ask**. Propose 11b only when at least 40 % of shots are regular and the specs are at
   most half the bytes of their code.

## 11b. Build (only on the user's yes)

**The schema** (`kit/tools/spec.md` documents it; a spec file is an ES module `export default { A: {...}, B: {...} }`):
```js
{
  t0: 'start' | { word: 'चालीस', nth: 1, off: -0.1 },          // 'start' = prev ? prev.t1 : 0
  t1: 'end' | { word: 'सामने', nth: 1, off: -0.1 },             // 'end' = S.dur
  kind: 'scene',                                                // or 'board', 'map', as shot() takes it
  cam: [1.0, 540, 1190],                                        // the start camera, as shot() takes it
  move: { to: [1.2, 540, 1130], ease: 'none', truck: [0, -110, 'power1.inOut'] },   // cam(), and truck() when given
  layers: [[0, [['sky', 'sc-a-sky', ['#2b3a5c', '#9a5a7c', '#f2ae70']], ['sun', 780, 1290, 70]]],
           [1, [['nishanSahib', 'sc-a-ns', 540, 1019, 0.62], { svg: '<path .../>' }]]],
  people: [['man', 'sc-a-hero', 'PAL.zorawar', 'hero', 1.5, { X: 540, Y: 1810, arms: 'P.swordDown' }, 1]],   // last item: depth
  motion: [['wave', '#sc-a-ns-flag', 't0', 't1', 7], ['blink', '#sc-a-hero', 1.3]],   // 't0'/'t1'/{word...} or seconds
  texts: [['title', 't1', 0.4, 2.55, 'चमकौर की कच्ची गढ़ी', { top: 300, size: 88 }]],
  sfx: [['deep', 0.05, 0.5, { len: 2.6, fout: 0.8 }]],
  transition: { kind: 'whip', axis: 'x', dir: 1 }               // or gust, fog {x, y, colour}, flagWipe, cut
}
```
- **Strings** `'PAL.<x>'` and `'P.<x>'` resolve to `K.PAL[x]` and `K.P[x]()`.
- **`{ svg }`** is raw SVG of at most 300 characters.
- **Ids** start with `<sid>-<letter lower case>-`, as in code.

**`kit/tools/spec.mjs`:**
- **`fromSpec(S, w, prev, spec, K)`** builds the shot with the same kit calls a writer would make, and returns what `shot()` returns.
  `K` is the kit namespace (`import * as K from '../../kit.mjs'`).
- **`check(spec, names, words)`** returns problems, before any build:
  - an unknown function name
  - a word missing from the line, or an `nth` past its count
  - `t1 <= t0`
  - a text `top` outside 260-1500
  - an unknown transition kind
  - an id without the shot's prefix
  - an `svg` over 300 characters
- **CLI:** `node kit/tools/spec.mjs check <film dir> <sid>` checks every `*.spec.mjs` of the scene. `scene_agent.build_scene()` runs it
  first, and returns its problems without building when there are any.

**How a part uses it:**
```js
import * as K from '../../kit.mjs'; import SPEC from './g2.spec.mjs';
const B = fromSpec(S, w, prev, SPEC.B, K);
```
Code shots and spec shots mix in any order.

**Tests:**
- `kit/test/spec.test.mjs`: for 2 admitted library shots, the hand-written spec of 11a compiles to the same `S` state (layers SVG,
  `S.J` text, texts, cues) as their code, within rounding. Plus one test per `check` problem.
- `scripts/test_scene_agent.py`: `build_scene` stops on a bad spec, with the problem text.

## 11c. Writers emit specs, and the trial (spends Claude usage: the user says "go")

- With `VP_SHOT_SPEC=1`, the group writer's output contract (system file) gets one rule. A shot that needs only blocks, people, motion,
  texts, sounds, one camera move and a transition goes in `scenes/<sid>/<gid>.spec.mjs` in the schema of `kit/tools/spec.md`, and the
  part calls `fromSpec` for it. Every other shot stays code.
- Append `kit/tools/spec.md` to the system file after `kit/API.md`.
- Trial: variant **f** = the step 8 winner with `VP_SHOT_SPEC=1`, on chamkaur as in step 8. Chamkaur joined the library after step 8,
  so set `VP_SHOT_EXCLUDE=<zafarnama film id>-chamkaur`. Measure as step 8 does, and add the share
  of shots written as specs.
- If the user accepts, add `"VP_SHOT_SPEC": "1"` to `env.json`, commit, push.
