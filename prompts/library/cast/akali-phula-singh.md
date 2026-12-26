# Akali Phula Singh: cast id `phula`

**Approved look: Akali v9.** Every film that shows Akali ji draws him this way, from this code.

| | |
|---|---|
| Film | `E:\coding\shorts-github\akali-phula-singh\renders\akali-phula-singh-v9.mp4` (305.4 s) |
| Frames | `refs\akali-v9-close.jpg` (0:35, close-up), `refs\akali-v9-full.jpg` (1:00, full figure at the Akal Takht), `refs\akali-ranjit-v9.jpg` (1:13, beside the Maharaja: the two heights), `refs\elephant-v9.jpg` (4:25, in the howdah) |
| Code | `tools\akali-generator.mjs` and `tools\akali-assets.mjs` (paths from `E:\coding\shorts-github\`) |
| Kit | Port needed: he is drawn by Akali's own puppet `person()`, not the kit's `toon()`. Phase 3 of `TASK-film-builder.md` ports `person()` with his palette and headgear into `kit\cast\phula.mjs`, keeping the look. |

## The look (give this to any drawing step)
The Nihang leader, an elder, drawn as the flat front-facing puppet with dark outlines.
- **Dumala:** a tall three-tier navy-blue dumala (`#182a7a`, folds `#0c1850`), taller than any other turban on screen; **four chakkar rings** around it from bottom to top, gold (`#e8bc50`), steel (`#dfe3ea`), gold, steel; a steel Khanda badge at the front; a saffron farla (`#f0902a`) rising from the top.
- **Face:** dark brown skin (`#8a5636`); a **full white beard** in the hero shape (`#ece8e0`); thick white brows (`#e4dfd4`); large open eyes.
- **Body:** a deep navy chola (`#17276c`, shade `#0b1544`) to below the knee; saffron kamarkasa (`#f0902a`); gold gatra strap (`#e8b04a`); steel armlets; navy legs (`#0f1a4a`).
- **Arms:** a talwar with a gold hilt; its red scabbard at the hip.
- **Never** gold or glowing eyes, bloom, motes or white flashes in his scenes (Akali v9's own film language uses the chakkar iris and the nagara cut).

## Variants
- **Young Phula Singh** (`PAL.young`): no beard, a smaller dumala (`dumalaS`) without chakkars, royal-blue chola.
- **Akali Naina Singh**, his teacher (`PAL.naina`): long white beard, a dumala with one chakkar ring.
- **His Nihangs** (`PAL.nihang`, in rows with `row()`): royal-blue chola, small dumala with one ring, black beards; every third one with a saffron dastar. They never wear his tall dumala.
- **Poses** (`POSES` in `akali-generator.mjs` line 103): `rest`, `namaste`, `swordUp`, `swingDown`, `point`, `guard`, `reins`.

## Size
Akali's height table (`tools\akali-assets.mjs` lines 8-14): `HEIGHT = { akali 1.0, ranjit 1.0, nalua 0.96, sher 0.9, sikh 0.84, afghan 0.84, sangat 0.84 }` and `FIG(kind, H)`. He and the Maharaja are the **same body**; only his dumala stands higher. In a kit film he is `FIG('hero', k)` when the film is his, else `FIG('man', k)`.

## The code (checked 05-Dec-2026)
| What | Where |
|---|---|
| Palette `PAL.phula` (and `young`, `naina`, `nihang`) | `akali-generator.mjs` lines 82-91 |
| The puppet | `person(id, o)` lines 178-215 (`o = { x, y, s, pal: 'phula', pose, item, itemA, flip, look, eyes, mouth }`); the hero beard `bt === 'hero'` line 199 |
| His dumala | `if (P.hw === 'akali') return ART.akaliDumala(P)` line 217; `akaliDumala(P)` in `akali-assets.mjs` lines 35-44 |
| His talwar | `talwar()` in `akali-assets.mjs` lines 24-32 |
| Rows of Nihangs | `row(id, n, x0, dx, y, s, pal, o)` line 438 |
| A scene that uses him | `person('hook-ph', { x: AX, y: G, s: H, pal: 'phula', itemA: 'sword', flip: true, look: [3, 2] })` near line 733 |

`akali-generator.mjs` reads the film's narration files when it loads, so it cannot be imported by another film; the port copies the functions.

## How to reuse
1. In a kit film: `CAST.phula(p, x, y, k, o)` once `kit\cast\phula.mjs` exists.
2. The port is done when its side-by-side sheet (kit drawing beside `refs\akali-v9-full.jpg` and `refs\akali-v9-close.jpg`) shows the same dumala tiers and rings, farla, beard, chola and colours.
3. A change Razz asks for is made here and in the kit, with a new frame.

## Razz's notes on him
- He needed his **own silhouette** (tall layered dumala with chakkars, fuller white beard, steel armlets) so he never reads as one of his Nihangs (Akali v7).
- Angry means angry eyes and brows plus a red light (Akali v9 "गुस्से से लाल").
- On the elephant: in the middle depth with soldiers in front, never filling the frame (`animals\animals.md` §1).

## Facts and decisions for films that show him
- **A relic** (his talwar) is shown as the sword and the blue cloth; **without the turban** (Akali v9).
- **The tankhah at the Akal Takht:** the Maharaja bows; it is historical, not humiliation. Akali ji is a dignified jathedar, not a caricature. Show the Maharaja's acceptance as humility.
