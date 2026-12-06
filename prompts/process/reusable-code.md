# Reusable code: the kit, where each helper lives

Paths are relative to `E:\video automation` unless noted. Checked against the files on 06-Dec-2026.

## 1. The kit is the one place new films draw from
`kit\` holds everything a scene calls. A scene file imports from it; it never copies a drawing into the scene. The proof that the kit is faithful: `kit\fixtures\zorawar\` rebuilds Zorawar v6 byte for byte (`kit\fixtures\zorawar\golden\golden.json`), and the tests keep it so.

| Module | What is in it |
|---|---|
| `kit/engine.mjs` | `Scene`, `shot` (a stack of parallax layers with a camera), `cam`, `truck`, `truckSet`, the transitions (`whip`, `gust`, `flagWipe`, `fog`), `punch`, `shake`, `snow`, titles and keywords, `jog` (the one walk) |
| `kit/rig.mjs` | `FIG` (the one height table), `RIDER`, `toon` (the puppet), palettes, `heroRide`, `horse`, `sawar`, `yak`, `pennant`, `campfire`, `lamp`, `tank` |
| `kit/settings.mjs` | skies, peaks, ridges, fields, water, birch, the Reasi and Skardu views, `plantedTalwar` |
| `kit/war.mjs` | campaign maps, boards, units, arrows, labels, `clash`, `loss`, `pushBack`, `recoil`, stamps |
| `kit/fight.mjs`, `kit/mapfight.mjs` | `groundFight`, `burning`, `mapFight` |
| `kit/lib/forts.mjs` | ground profiles, `footing`, `dograFort`, `spurFort`, `dzong`, `taklakot`, `contactShadow` |
| `kit/lib/armies.mjs` | `denseRanks`, `headCount`, `gapCheck`, `nishanSahib`, `OUTFITS` |
| `kit/cast.mjs` | the approved cast (Hari Singh Nalwa, Ranjit Singh, Akali Phula Singh and others) |
| `kit/akali/index.mjs`, `kit/nalwa/props.mjs` | Akali v9's and Nalwa v5's own pieces (`akaliFort`, `akaliTalwar`, `akaliCannon`, `fortJamrud`, `nalwaCannon`, ...) |
| `kit/film.mjs`, `kit/build.mjs` | the film description (`film.json`, `scenes.mjs`) and the build that turns it into a HyperFrames project |

## 2. Find a block: `kit\blocks.json`
`kit\blocks.json` lists 166 blocks in 9 groups. Each has its module and lines, its signature, what it draws, a status (`approved` or `pending approval`), a reference frame from the film that drew it best, a sheet of it, and the scenes that use it. The group cards (`kit\blocks\<group>.md`) are what a scene writer reads.

| Group | Blocks | Card |
|---|---|---|
| people and rig | 32 | `kit/blocks/people-and-rig.md` |
| forts and ground | 28 | `kit/blocks/forts-and-ground.md` |
| flags and small things | 24 | `kit/blocks/flags-and-small-things.md` |
| maps and battles | 23 | `kit/blocks/maps-and-battles.md` |
| skies and land | 19 | `kit/blocks/skies-and-land.md` |
| effects | 16 | `kit/blocks/effects.md` |
| camera and transitions | 11 | `kit/blocks/camera-and-transitions.md` |
| armies | 9 | `kit/blocks/armies.md` |
| text | 4 | `kit/blocks/text.md` |

`python -I -X utf8 scripts\blocks.py check` fails when an export has no card, a card has no reference frame or sheet, or a module is missing. A drawing that is not a block yet is not used in a scene: it is ported into the kit first (and the findings page says so).

## 3. What is not in the kit
- Akali v9's chakkar iris, nagara cut, dusk fade and light leak (`prompts/refs/src/akali-generator-v9.mjs`; see `style\transitions.md`).
- Anything only the Lakshmana vs Indrajit film drew (`tools/shorts-generator.mjs` in `E:\coding\shorts-github`): `chariot`, `kund`, `divine`, `moon`.

## 4. The scripts (`scripts\`)
| Script | What it does |
|---|---|
| `make_film.py <film dir> [--draft]` | build, check, render, loudness, sync, sheets, result: the whole finish in one command |
| `blocks.py` | cards and references for the kit's blocks (`check`, `scan`, `frames`, `cards`) |
| `ledger.py`, `ledger_build.py`, `ledger_seed.py` | the notes ledger (`prompts\notes-ledger.json`): every note as a rule with its enforcement and proof |
| `build_examples.py`, `build_topics.py` | write the worked scene examples (`prompts\scenes\`) and the topic blocks and frames from the films |
| `envcfg.py`, `preflight.py`, `fixture_film.py`, `run_all_tests.py` | environment, checks before a run, the Zorawar fixture, all tests |

## 5. The Akali generator's own API (legacy; the kit's scenes do not use it)
`SC.<name> = (c) => {...}`; `c.svg`, `c.defs`, `c.ov`, `c.line`, `c.D`, `c.W('word')` (time of a word from `words.json`), `c.at(sel,t,d,from,to,ease)`, `c.cam(...)`, `c.mv(...)`, `c.fi/fo/show/hide`, `c.face(sel,t,'O'|'C'|'G')`, `c.mouth`, `c.pose`, `c.cycle/run/gallop/bob/wave/flick`, `c.ring`, `c.tint`, `c.kick/hold/shake`, `c.iris(...)` (chakkar iris), `c.cut(...)` (nagara cut), `c.freeze`, `c.puff`, `c.pop` (scale about the origin: wrap in a translate, use `puffM()`/`flashM()`), `c.k(text,t0,t1,opts)` (keyword strip), `c.s(sfxName,t,vol,opts)` (SFX), `c.j(rawGsap)`.
Builders: `person`, `rjToon`, `horse`, `horseRider`, `elephant`, `takht`, `cannon`, `row`, `nishan`, `banner`, `tent`, `diya`, `pyre`, `samadh`, `nagaraDrum`, `medal`, `stars`, `ridge`, `sky`, palettes `PAL.*`.

## 6. Older tools (`E:\coding\shorts-github\tools`, checked 05-Dec-2026)
- `identify_takes.py` (Whisper matches takes to the script).
- Cutting a take into lines: `akali-cut-v4take.py`, `akali-cut-v7take.py`, `akali-cut-v8take.py`, `akali-cut-v8full.py`, `akali-cut-v9.py` (copy the newest and adapt the take path and line ids).
- Sync check after the render: `akali-verify-v4.py`, `zorawar-verify-v3.py`, `chamkaur-verify.py`.
- Scratch voice: `zorawar-tts.py` (edge-tts), `akali-tts.py`.
- Contact sheets of frames: `frame-sheet.py`, `png-sheet.py`, `v7/sheet.py`, `v7/grid.py`.
- Word lists and text: `film-words.py`, `film-lines.py`, `page-text.py`.
- Delivery: R2 is disabled; a film goes to Drive with rclone (`gdrive:YouTube Shorts/`), after Razz's go.
Splicing a scene: `node akali-phula-singh/work/v7/splice.mjs <scene> <file.js> <nextScene>`.

## 7. When you add a helper
- Put it in the kit (`kit/`, or `kit/lib/` for a shared module), run `python -I -X utf8 scripts\blocks.py scan` and `cards` so it has a block card, add its reference frame (`blocks.py frames`), and keep the Zorawar golden test green.
- Ids are unique inside each composition. A scene-local name must not shadow a helper (`const row` broke `row()`). Declare timing constants before first use. `motes()` works once per scene.
