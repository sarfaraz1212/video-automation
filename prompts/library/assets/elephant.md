# Elephant (war elephant with howdah): id `elephant`

**Approved: Akali v9** ("हाथी पर सवार", Akali ji on the elephant at Nowshera). Nalwa v5 and the Zorawar films have no elephant, so this is the one to reuse.

| | |
|---|---|
| Film | `akali-phula-singh\renders\akali-phula-singh-v9.mp4`, about 4:24-4:27 |
| Frame | `refs\elephant-v9.jpg` |
| Code | `tools\akali-generator.mjs` `elephant(o)` lines 388-403; the scene `SC.elephant` from line 1845 (use at lines 1903 and 1910) |
| Kit | Port needed: copy `elephant()` into `kit\cast\elephant.mjs` (it calls `person()` for the rider, so the rider comes through the cast port). |

## The look
Side view, facing right, flat with dark outlines:
- grey body (`#8c8a92`, legs and ear `#6e6c76`), a big round head, a large ear flap, a trunk curving down to the ground, one white tusk, a small black eye;
- a **navy jhool** (caparison, `#1f3f9a`) with a gold band along its lower edge, and a gold-and-red forehead plate with a red jewel;
- a **red howdah** (`#b8282e`) with gold rails; the rider sits in it, upper body only (lower body hidden).
- `o.sil: true` draws it as a night silhouette (dark blue with a light outline, no howdah colours).

## Use
`elephant({ x, y, s, rider: '<id>', rs, ry, riderPose, riderEyes, sil })`. The legs carry the classes `elA` and `elB`, so a walk swings `elA` and `elB` in turn. To face left, wrap it in `<g transform="scale(-1,1)">` at its x.
Akali v9 values: `elephant({ x: 510, y: 1560, s: 0.6, rider: 'elephant-6er', rs: 0.56, ry: -356 })` with a contact shadow under it, soldiers in front and around.

## Rules (from `animals\animals.md`)
- Shoulder about **1.8x a standing man at the same depth**, in the **middle depth**, soldiers in front partly covering its legs, around it and behind it. Akali v8: "why are the elephant and Phoola Singh so big".
- **No elephant sound**, ever: drums, dust and a low footfall.
- A real animal, never cute or comic. The rider is a man sitting on its back, scaled to it.
