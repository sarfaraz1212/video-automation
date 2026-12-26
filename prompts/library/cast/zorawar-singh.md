# General Zorawar Singh: cast id `zorawar`

**Approved look: Zorawar v3 (the kit's own rig).** He is already a kit character: `PAL.zorawar` in the rig the kit is copied from. Use it unchanged.

| | |
|---|---|
| Film | `E:\coding\shorts-github\zorawar-singh\renders\zorawar-singh-v3-scratch.mp4` (178 s; v4 is being made, same hero) |
| Frames | `refs\zorawar-v3-close.jpg` (0:01, close-up in the frost), `refs\zorawar-v3-full.jpg` (0:12, full figure), `refs\zorawar-v3-tribute.jpg` (0:50, beside the Gyalpo of Ladakh) |
| Code | `zorawar-singh\gen-v4\rig.mjs` (paths from `E:\coding\shorts-github\`) |
| Kit | Native: `kit\rig.mjs` is a copy of this file (phase 2), so `PAL.zorawar` and `PAL.young` come with it. When Zorawar v4 is approved, take new frames from the v4 render. |

## The look (give this to any drawing step)
The Dogra general, drawn as the flat front-facing puppet with dark outlines.
- **Pagri:** saffron (`#f0962a`, shade `#c8701a`) over a crimson crown (`#b8243a`); a gold sarpech with a red gem (`#c8283a`); a saffron plume curving up.
- **Steel chainmail coif** framing the face.
- **Face:** warm brown skin (`#c98e64`); **no beard**; a bold **upturned black moustache** (curl, 1.2x size); grey side-hair (`#b8b0a8`); angry brows. Fierce at rest.
- **Body:** a maroon **quilted** coat (`#7a1e2c`, quilt lines `#5a1420`) with gold border; **steel pauldrons**; a leather strap across the chest; a **brown fur cloak** (`#7a5434`, collar `#b08a5e`) hanging from the shoulders; leather gauntlets and vambraces (`#6a4428`); dark maroon trousers; dark boots with tops; a leather belt with a buckle.
- **Arms:** a talwar and a **black round dhal with four gold bosses**.

## Variants
- **Young Zorawar** at Reasi (`PAL.young`): plain saffron pagri, off-white angarkha, a thin moustache.
- **Zorawar's ghost** (`PAL.zorawarGhost`, the ending).
- People of his films, all in the same rig: Raja Gulab Singh (`gulab`), the Gyalpo of Ladakh (`gyalpo`), a Tibetan commander (`tibet`), a Dogra envoy (`envoy`), a lama (`lama`); soldiers by `jawan(id, x, y, k, flip, type, weapon)` with types `dogra`, `dograW`, `ladakhi`, `balti`, `tibet`, `khalsa`, `french`.

## Size
`FIG('hero', k)` (the kit's height table: hero 1.14, man 1.05, young 1.0, raja 1.05 of a jawan at the same depth; `RIG` and `FIG` in `rig.mjs` lines 303-311).

## The code (checked 05-Dec-2026; v4 may move lines, search by name)
| What | Where in `zorawar-singh\gen-v4\rig.mjs` |
|---|---|
| Palette `PAL.zorawar`, `PAL.young`, `PAL.gulab`, ... | lines 265-297 |
| The puppet | `toon(p, pal, o)` lines 199-262; `head()` 89-139 (pagri branch line 159, coif line 110) |
| Placing by depth | `man(p, pal, kind, k, o)` line 315 |
| On a horse | `heroRide(p, pal, o)` lines 420-430 |
| Soldiers | `jawan()` lines 329-388, outfits `JT` lines 320-328 |
| A scene that uses him | the hook in `zorawar-singh\gen-v4\scenes.mjs` (search `PAL.zorawar`) |

## How to reuse
`man('zs', PAL.zorawar, 'hero', k, { X, Y, arms, ex })` inside a kit scene. Nothing to port.

## Razz's notes on him
- His saffron pagri, chainmail and fur cloak are his alone; his soldiers never wear them (`people\characters.md` §2).
- Historical film: eyes open, never glowing.
- Every standing figure upright at 0°; lean only when moving (Zorawar v3 audit).

## Facts and decisions for films that show him
- **Dogra and Jammu troops** (Zorawar) were soldiers of a vassal state; v1 research said "no Sikh Nishan Sahib." Razz overrode this in Zorawar v4 and asked for the Khalsa flag with the advancing army. If the research contradicts his ask, do what he asked and put the finding first under "Waiting on Razz."
- The research file lists what is **not** shown on purpose: the Tibetans beheaded Zorawar and sent his head, hands and ears to Lhasa (sources 1 and 2). It is neither shown nor said.
- Skardu question from Razz: Skardu is in Gilgit-Baltistan (administered by Pakistan, claimed by India as part of Ladakh), not Tibet; in 1840 it was the capital of Ahmad Shah's Balti kingdom. Keep maps free of modern borders and ask Razz before adding a "today" label.
