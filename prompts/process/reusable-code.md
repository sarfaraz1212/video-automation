# Reusable code: what exists, where, and what is planned

Paths are relative to `E:\coding\shorts-github` unless noted. Checked against the files on 05-Dec-2026. When a film's code is cloned for a new film, import these instead of rewriting them. For the approved people, elephants, forts, maps and props, the cards in `library\` give the exact functions and line ranges to reuse.

## 1. Where the generators live
| Film | Generator |
|---|---|
| Lakshmana vs Indrajit | `tools/shorts-generator.mjs` (one rig builds every scene; `toon()`, `rider()`, `chariot()`, `divine()`...) |
| Hari Singh Nalwa | `tools/nalwa-generator.mjs` (same `toon()` rig, palette flags), `tools/nalwa-v7.mjs` (painted-plate build, `--audio-only` flag on the generator) |
| Akali Phula Singh | `tools/akali-generator.mjs` (`person()`, `rjToon()`, `SC.<scene>`), `tools/akali-assets.mjs` (`FIG`, `HEIGHT`, `ART.*`) |
| Zorawar Singh | `zorawar-singh/gen-v3/`: `engine.mjs`, `rig.mjs`, `settings.mjs`, `war.mjs`, `scenes.mjs`, `words.mjs`, `measure.mjs`, `build.mjs`. `tools/zorawar-generator.mjs` (v1) |
| Jassa | `tools/jassa-generator.mjs` |

A `lib/` folder with shared modules does not exist yet (checked: no `lib/*.mjs`).

## 2. Height table and walking
- `FIG(kind, k)` and `RIDER` in `zorawar-singh/gen-v3/rig.mjs` (lines about 305-313); `HEIGHT` and `FIG(kind, H)` in `tools/akali-assets.mjs` (lines 8-10). `HEIGHT` in Akali: akali 1.0, ranjit 1.0, nalua 0.96, sher 0.9, sikh/afghan/sangat 0.84.
- `jog(sc, t, d, per, a)` in `zorawar-singh/gen-v3/engine.mjs` (defined at line about 308; default period 0.34 s, amplitude 13 degrees). `jogT` for tilted walkers. `gallop()`, `bob()`, `wave()`, `move()`.
- A generic version belongs in a shared module; the film's own engine owns the scene tweens.

## 3. Castles, forts, bridges and props
- Zorawar (`gen-v3/settings.mjs`): `hillFort(x, y, k, o)` (line 108), `dzong(x, y, k, o)` (123), `skardu(pre, o)` (167), `taklakot(x, y, k, o)` (218), `plantedTalwar(x, y, k)` (248).
- Akali: `ART.fort`, `ART.water`, `ART.mounted`, `ART.mountedRj`, `ART.map()`, `ART.akaliDumala`, `ART.angryEye`, `harmandir(pfx, x, y, s)`, `brass`, `river`, `torch`, `boat`, `morcha`.
- Nalwa: `fortJamrud()`, `khyberBg()`, `courtyardBg()`, `villageNight()`, `cannon()`, `tiger()`, `nishan()`, `khanda()`, `bannerA()`.
- Lakshmana: `chariot()`, `kund()`, `flames()`, `divine()`, `moon()`, `garland()`, `samidha()`.

## 4. War and maps (`zorawar-singh/gen-v3/war.mjs`)
`unit(id, side, kind, x, y, rot, k)`, `place(S, id, t, d, to, ease)`, `formation(n, shape, cx, cy, o)`, `arrow(id, pts, side, w)`, `drawArrow(S, id, t, d, o)`, `label(id, x, y, text, size, o)`, `labelIn(S, id, t, d)`, `card(id, x, y, side, name)`, `clash(S, x, y, t, dur, ids, o)`, `loss(S, id, t, k, d)`, `swarm(id, side, n, shape, seed, o)`, `squeeze(S, id, t, d, k, o)`, `campaignMap(id, box, rect, file, o)`.

## 5. Planned (Zorawar v4, not built when this file was written)
- `lib/forts.mjs` and `lib/armies.mjs` (shared by later films); `footing()` and `groundAt()` helpers so any building or figure sits on the terrain; `pushBack()` for boards, next to `clash()` and `squeeze()`.
- Two guides at the repo root: `FORTS-GUIDE.md` and `ARMIES-GUIDE.md` (neither exists yet; `STATE-zorawar-v4.md` does not exist either, so the v4 task has not run). When they exist, merge what they say into `buildings\castles.md` and `people\soldiers.md` here.
- A `twoEyes` option on the rig palette (done in Akali v9).

## 6. Generator API (Akali)
`SC.<name> = (c) => {...}`; `c.svg`, `c.defs`, `c.ov`, `c.line`, `c.D`, `c.W('word')` (time of a word from `words.json`), `c.at(sel,t,d,from,to,ease)`, `c.cam(...)`, `c.mv(...)`, `c.fi/fo/show/hide`, `c.face(sel,t,'O'|'C'|'G')`, `c.mouth`, `c.pose`, `c.cycle/run/gallop/bob/wave/flick`, `c.ring`, `c.tint`, `c.kick/hold/shake`, `c.iris(...)` (chakkar iris), `c.cut(...)` (nagara cut), `c.freeze`, `c.puff`, `c.pop` (scale about the origin: wrap in a translate, use `puffM()`/`flashM()`), `c.k(text,t0,t1,opts)` (keyword strip), `c.s(sfxName,t,vol,opts)` (SFX), `c.j(rawGsap)`.
Builders: `person`, `rjToon`, `horse`, `horseRider`, `elephant`, `takht`, `cannon`, `row`, `nishan`, `banner`, `tent`, `diya`, `pyre`, `samadh`, `nagaraDrum`, `medal`, `stars`, `ridge`, `sky`, palettes `PAL.*`.

## 7. Tools and scripts
All exist under `tools/` (checked 05-Dec-2026):
- `identify_takes.py` (Whisper matches takes to the script).
- Cutting a take into lines: `akali-cut-v4take.py`, `akali-cut-v7take.py`, `akali-cut-v8take.py`, `akali-cut-v8full.py`, `akali-cut-v9.py` (copy the newest and adapt the take path and line ids).
- Sync check after the render: `akali-verify-v4.py`, `zorawar-verify-v3.py`, `chamkaur-verify.py`.
- Scratch voice: `zorawar-tts.py` (edge-tts), `akali-tts.py`.
- Contact sheets of frames: `frame-sheet.py`, `png-sheet.py`, `v7/sheet.py`, `v7/grid.py`.
- Word lists and text: `film-words.py`, `film-lines.py`, `page-text.py`.
- R2 upload: `E:\clipper\deliver.py`.
Splicing a scene: `node akali-phula-singh/work/v7/splice.mjs <scene> <file.js> <nextScene>`.

## 8. When you add a helper
- Put it where the next film will import it (a `lib/` module), document its API here, and record a line in the film's STATE.
- Ids are unique inside each composition. A scene-local name must not shadow a helper (`const row` broke `row()`). Declare timing constants before first use. `motes()` works once per scene.
