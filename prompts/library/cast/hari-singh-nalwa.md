# Hari Singh Nalwa (Nalua): cast id `nalwa`

**Approved look: Nalwa v5.** Every film that shows Hari Singh draws him this way, from this code. Razz chose v5 on 05-Dec-2026 ("for hari singh use v5"; earlier, on the Zorawar films: "I want video like version 5").

| | |
|---|---|
| Film | `E:\coding\shorts-github\hari-singh-nalwa\renders\hari-singh-nalwa-v5.mp4` (172.9 s) |
| Frames | `refs\nalwa-v5-close.jpg` (0:00, close-up), `refs\nalwa-v5-full.jpg` (2:44, full figure with talwar and dhal), `refs\nalwa-v5-vs-akbar.jpg` (2:20, beside Akbar Khan), `refs\riders-v5.jpg` (1:36, on his white horse) |
| Code | `tools\nalwa-generator.mjs` (paths from `E:\coding\shorts-github\`) |
| Kit | Port needed: the kit rig has no `hw: 'nalwa'` headwear, no `armor: 'gold'` and no `shawl`. Phase 3 of `TASK-film-builder.md` ports them into `kit\cast\nalwa.mjs`. |
| Other looks of him | Nalwa v6 (reel restyle), Nalwa v7 (painted plates) and Akali v9's Nalua (`rjToon` with `RJ_NALUA`, a red rjToon) are **not** this look. |

## The look (give this to any drawing step)
A Sikh general in his forties, drawn as the flat front-facing puppet with dark outlines.
- **Dastar:** rounded crimson dastar (`#c8283a`) wrapped with one saffron band (`#f0a020`) and one gold band (`#f6c840`); a crimson disc at the front holding a silver Khanda; **three black plumes** on top, the middle one tallest, the side ones tilted out.
- **Chainmail coif** (steel grey `#9aa2ae`) frames the face and falls to the shoulders.
- **Face:** warm brown skin (`#d9a476`); heavy dark brows set in a scowl; hooded lids; **long grey beard** to the chest (`#8a8078`, highlights `#c8c0b8`) and a **long curled moustache**. Fierce at rest.
- **Body:** gold chest armour (char-aina) over a crimson jama with gold border; a cream shawl (`#f2e6c8`) across one shoulder; crimson sleeves with steel arm-guards; steel kara; wide gold-yellow kamarkasa (`#f0c030`); gold-ochre legs (`#c8a040`); crimson juttis (`#a01a2a`).
- **Arms:** a curved talwar in the right hand; a copper-brown dhal (`#b87a4a`) with a Khanda in the left. Usual poses `swordUp()` (talwar raised) and `swordDown()`.
- **Name on screen and in the voice:** नलुआ (Nalua), as in v5.

## Variants (same code, other palettes)
- **Young Hari Singh** (`PAL.young`, the tiger fight): same face with a first beard, crimson dastar with a saffron band, kesari chola, blue gatra, no armour, unarmed. Frame `refs\tiger-v5.jpg` (0:44).
- **Riding:** `heroRide(p, 'nalwa', o)` puts the full puppet on a white horse (s 0.42 with hk 1.1 matches a `sawar` at k 1).
- **Expressions used in v5:** eyes `C` (close-up hook), `O`, mouth `N`. v5 used gold glowing eyes (`G`) in two beats; historical films now keep eyes open and unlit (`people\characters.md` §3).

## Size
He is the hero of his own film: `FIG('hero', k)` in the kit. Beside Ranjit Singh he is the same body height (Akali `HEIGHT`: nalua 0.96 of Akali ji, ranjit 1.0). Check hero, ruler and a soldier in one frame before building scenes (`people\characters.md` §1).

## The code (read these line ranges, checked 05-Dec-2026)
| What | Where in `tools\nalwa-generator.mjs` |
|---|---|
| Palette `PAL.nalwa` (and `PAL.young`) | lines 980-987 (the comment above `nalwa` says "blue dastar"; the colours are crimson, and the colours are right) |
| Headwear `hw === 'nalwa'` (dastar, bands, Khanda disc, three plumes) | inside `head()`, lines 381-391 |
| Chainmail coif behind the head | `head()`, lines 285-288 (`hairBack` uses `mail` when `hw` is `nalwa`) |
| Long beard and curled moustache | `beardType: 'long'` line 350; `stache: 'curl'` line 357 |
| Gold armour, shawl, belt | `toon()`, lines 438-452 (`pal.armor === 'gold'`, `pal.shawl`) |
| The puppet itself | `toon(p, kind, o)` lines 416-472; `head()` 267-294; `arm()` 234-265; `held()` 212, `heldFront()` 224 |
| Poses | `swordUp()` line 1012 (and `swordDown()` near it) |
| On a horse | `heroRide(p, kind, o)` lines 1067-1080; `horse()` 477-492 |
| A scene that uses him | the finale (`hari-singh-nalwa` scene list): `const NA = { X: 540, Y: 1780, s: 1.12, arms: swordUp(), ex: { e: 'O', m: 'N' } }` near line 1568 |

Build v5 again (read-only check): `node tools/nalwa-generator.mjs hari-singh-nalwa` (no `--reel`, no `--audio-only`).

## How to reuse
1. In a kit film: `man(p, CAST.nalwa, 'hero', k, { arms, ex })` once `kit\cast\nalwa.mjs` exists.
2. The port copies the palette and the three drawing branches above **unchanged in look**; only the function shape changes to fit the kit rig. The port is done when its side-by-side sheet (kit drawing beside `refs\nalwa-v5-full.jpg` and `refs\nalwa-v5-close.jpg`) shows the same dastar, plumes, coif, beard, armour and colours.
3. A film never edits this card's look. A change Razz asks for is made here and in `kit\cast\nalwa.mjs`, with a new frame.

## Razz's notes on him
- Follows Razz's reference portrait (look only; the portrait is never copied).
- Spelled Nalua / नलुआ in voice and text.
- Always reads as the commander: his own silhouette (plumes, coif, gold armour); his soldiers never wear them.

## Facts and decisions for films that show him
- He took Peshawar and held the frontier at the Khyber Pass. Never say he "conquered Afghanistan".
