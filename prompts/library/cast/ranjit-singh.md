# Maharaja Ranjit Singh: cast id `ranjit`

**Approved look: Nalwa v5, kept unchanged in Akali v9.** The Maharaja first appeared in Nalwa v5 (`PAL.ranjit`); Akali v9 copied the same palette into its `RJ` and drew him with `rjToon`, so both films show one look. Use it in every film.

| | |
|---|---|
| Films | `hari-singh-nalwa\renders\hari-singh-nalwa-v5.mp4` (on the throne); `akali-phula-singh\renders\akali-phula-singh-v9.mp4` (standing, walking, namaste) |
| Frames | `refs\ranjit-v5-throne.jpg` (Nalwa v5 0:56, seated on the gold throne in the darbar), `refs\ranjit-v9-full.jpg` (Akali v9 1:17, standing in the palace), `refs\akali-ranjit-v9.jpg` (Akali v9 1:13, beside Akali ji: same body height) |
| Code | `tools\nalwa-generator.mjs` (`PAL.ranjit`, `toon()`, `hw: 'royal'`, `oneEye`); `tools\akali-generator.mjs` (`RJ`, `rjToon()`) |
| Kit | Partly there: the kit rig has `hw: 'royal'` (Raja Gulab Singh uses it) but not `oneEye`. Phase 3 ports `oneEye` and his palette into `kit\cast\ranjit.mjs`. |

## The look (give this to any drawing step)
The Maharaja in his later years, drawn as the flat front-facing puppet with dark outlines.
- **Royal turban:** cream (`#f6f0e0`, shade `#d8ccb0`) with gold bands (`#e0b040`) and a row of pearls; a gold **sarpech** (diamond shape) holding a **green gem** (`#2f8a4a`); a **white plume** on a gold stem, curling to one side.
- **Face:** warm brown skin (`#d9a476`); a **full white beard** and white brows (`#f2eee6`); **one eye drawn closed and relaxed** (the eye he lost to smallpox), the other open. Calm and dignified.
- **Body:** cream jama, sleeves and legs (`#f6f0e0`) with gold border, gold sash and gold belt; a cream shawl (`#efe2c4`) in Akali v9; dark red shoes (`#8a2a1a`); pearl strings at the neck (Akali v9).
- **Setting:** seated on the gold throne in the Lahore darbar (arches, red carpet) or standing; in Akali v9 also with hands in namaste before the Akal Takht.

## Variants and limits
- **Seated:** `pose: 'seated'` on `throne()` in `darbarBg()` (Nalwa v5).
- **Standing, namaste, walking:** `rjToon(id, { x, y, s, pose: 'rest' | 'namaste', eyes, mouth, look })` (Akali v9).
- **The young Maharaja** (before about 1815, a black beard) has **no approved look**. Ask Razz once before drawing him; then add a variant here.

## Size
The same body as Akali ji and the hero (Akali `HEIGHT.ranjit = 1.0`; the rjToon rig is converted by 482 / 532 inside `FIG`). In a kit film: `FIG('raja', k)`, or `FIG('hero', k)` when the film is about him. Rulers and heroes stand on one ground, face to face (`people\characters.md` §1).

## The code (checked 05-Dec-2026)
| What | Where |
|---|---|
| Palette `PAL.ranjit` | `nalwa-generator.mjs` lines 989-991 |
| One closed eye (`pal.oneEye`) | `nalwa-generator.mjs` `head()`, line 334 |
| Royal turban `hw === 'royal'` (sarpech, gem, plume) | `nalwa-generator.mjs` lines 392-400; the kit's own `royal` branch is in `zorawar-singh\gen-v4\rig.mjs` line 171 |
| The puppet | `toon()` `nalwa-generator.mjs` lines 416-472 |
| Throne and darbar | `throne` line 1290, `darbarBg(pre)` lines 1276-1288 |
| Scene that uses him | `toon('b-RJ', 'ranjit', RJ)` near line 1600 |
| Akali v9 copy | `const RJ` `akali-generator.mjs` lines 250-252; `rjToon(id, o)` lines 334-339 and `rjToonRaw()` 340-377; e.g. `rjToon('takht-rjp', { x: 742, y: 1642, s: FIG('ranjit', 1.1), look: -3 })` near line 950 |

## How to reuse
1. In a kit film: `man(p, CAST.ranjit, 'raja', k, o)` once `kit\cast\ranjit.mjs` exists.
2. The port is done when its side-by-side sheet (kit drawing beside `refs\ranjit-v5-throne.jpg` and `refs\ranjit-v9-full.jpg`) shows the same turban, sarpech, plume, closed eye, beard and cream dress.

## Razz's notes on him
- The closed eye is calm and relaxed, **never a wink**. Only he has it: Nalua and Sher Singh had inherited it from the shared rig in Akali v7 and it was removed (`twoEyes`).
- He was drawn **massive** once ("why u made Ranjit Singh massive and others midget", Akali v7): his size comes from the height table only.
