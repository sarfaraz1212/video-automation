# Soldiers and armies: density, ranks, stance, flags, outfits

For every new film that shows an army, a march, a charge or a defending garrison.

**Soldiers the kit already has** (card `kit/blocks/soldiers.md`, one folder per type in `kit/soldiers/`; look in the panel's Library):
- Foot soldiers are one body, `jawan(id, x, y, k, flip, type, weapon)`, riders `sawar(...)`; `type` picks the look in `kit/soldiers/<type>/look.mjs`:
  `dogra` and `dograW` (Zorawar's army, winter), `khalsa` (the Khalsa regulars, 1838-44), `ladakhi`, `balti`, `tibet`, `french`.
- Ready-made: `nihangSikh()` (the Akali film's Nihangs), `sikh()` and `sikhMan()` (the Sikhs of Chamkaur), `mughal()`, `ghazi()` (Afghan).
- A new soldier type gets its own folder `kit/soldiers/<type>/` with a `look.mjs`, never a copy of another type's colours inside a scene.

## 1. Armies are many
- **At least three ranks and dozens of men**, filling the frame to its edges. Razz, over and over: "add more soldiers", "need denser soldiers", "the jatha dispatching is just a handful."
- **Start values** (check by eye at phone size):

| Shot | Minimum |
|---|---|
| Ground shot of an army | 4-6 ranks of one rig, identical weapon angle, to both frame edges |
| March in a pass ("5,000 men") | many tight ranks, back ranks smaller and receding into the pass; no bare ground between ranks |
| Sally or ride-out (jatha) | 40+ riders, flags, dust, a gate |
| Defenders on a wall | a full line along the parapet plus a second row behind |
| Hilltop guns | crew of 3-5 per gun, several guns |
| Survivors of a rout | at least 8-10 men, walking naturally, not five sideways |

- Neat overlap **inside ranks** reads as an army. Random pile-ups in a charge do not (`style\motion.md`).
- Ranks recede: each rank back is about x0.85 smaller, 40-60 px higher, shifted sideways by half a man.
- **How many read as "5,000":** no film draws 5,000 men; the picture says "thousands" at phone size. A march or victory shot uses **7-8 ranks** and **150-550 figures** (`headCount(rows)`); a patrol or court guard can be 3-5 ranks and 100-140 men (Zorawar v4, kept in v6: Ladakh march 8 rows 547 men, Baltistan march 8 rows 401, Skardu victory 8 rows 255, Tibet crest 7 rows 434, the court drill 5 rows 139).
- Ranks run **past both frame edges** (`xL` about -140, `xR` about 1220; a marching group that moves 300 px needs 300 px more on the side it leaves). **No bare ground between ranks**: the y gap between ranks stays below the torso height at that depth (`gapCheck(rows)` returns the ranks that fail). Spacing, centre to centre, is 0.66-0.72 of a man's width (0.62 packs tight, 1.0 leaves air).
- `denseRanks({ y0, y1, k0, k1, rows, xL, xR, fit })` returns the rows `[[y, k, x0, n, dx], ...]` that the rig's `ranks(...)` takes; a scene never picks spacing by hand. Each figure costs about 3 KB of SVG: stay under about 600 figures per shot, and animate a column as one group (`jog('#group', ...)`).
- Add near, middle and far groups so the army has depth. Do not leave a row of loose silhouettes in the near foreground with no ground contact; they read as floating pawns.

## 2. Upright when standing, lean only when moving
- A **standing** soldier is upright (0 degrees). Zorawar v3's court soldiers leaned because a walking lean or a rotated group was applied to standing ranks (Razz: "figures are tilted"). Lean only while walking or running, and only towards the direction of travel.
- **Walking and running:** one helper for everyone (`jog()`): legs +/-12-14 degrees, 6-8 px bob at half the step period, 6-8 degrees forward lean, the free arm swings against the legs. See `style\motion.md`.
- **Why v3 leaned:** `jog()` set its body lean and leg swing and never took them off, so a rank that marched for 2 s stood tilted for the rest of the scene. Now `jog()` and `jogT()` start untilted and, at the end of the walk, put lean, legs, arms and bob back to 0. A static `lean` option on a standing figure (frozen men, a camp guard) does the same harm: the `lean` option is for climbers, runners and crossers only. A hit may rock a rank back for a moment (`recoil()`); it returns to upright. In a frame the spears of a standing rank are parallel and vertical.
- Everyone faces the way the column moves.
- **Everyone who rides is on a horse.** Fording horses have water over their legs; nobody walks on water.

## 3. Feet and ground
- Feet stand on the ground **at their x**. On a slope or hilltop each man follows the curve (`groundAt()`), with a contact shadow. Akali's hill had men at one y across a curved top, so some floated.
- Nobody stands on a drawn line; the line is the ground edge, not a floor.

## 4. Two sides, two looks
- **Each side has one colour set for the whole film** (see `battles\maps-and-battles.md` §3), and each opponent is drawn with the same care as the hero's side.
- **Show only the side the line names.** "Afghans surrounded the fort" means Afghans only, on all sides, in depth. Remove the hero's soldiers from that shot.
- Opponents are never caricatured.

## 5. Flags and outfits
- **Flags per side, period-correct.** The hero's side carries its own flag with the army, planted upright. A Sikh **Nishan Sahib** is saffron (a plain saffron flag with a dark-blue Khanda in Nalwa and Akali; see `story\respect.md` for the rule that it is always upright and never on the ground, trampled or falling). Afghan banners were plain green, with no text. Tibetans carried plain coloured banners and prayer flags. The Khanda emblem and any other emblem must exist in the period shown: check before drawing.
- **Flags of the Zorawar films (the research of Zorawar v4):**

| Side | Flag | Notes |
|---|---|---|
| Khalsa Raj (Lahore Darbar) | triangular saffron-yellow **Nishan Sahib** on a tall pole, with a khanda-shaped **finial** on the pole | `nishanSahib(id, x, y, k, o)`. **No Khanda on the cloth**: it is not established for 1841 (`o.emblem` exists if Razz wants it). Always upright; never on the ground, trampled or falling |
| Jammu / Dogra | saffron and crimson swallow-tail pennant | an artist's choice, no source describes it: `pennant()` |
| Ladakh | teal banner | `banner()` |
| Balti | olive banner | `banner()` |
| Tibet | plain coloured banners and prayer flags | no Qing dragon, no snow-lion flag: they did not exist in 1841 |

  The Khalsa flag goes with the **advancing and winning** army: the hook, the Skardu victory, the Tibet march and Taklakot. It is not drawn at To-yo or in a defeat.
- **Outfits follow research.** Dogra and Khalsa soldiers differ, and a viewer tells them apart at a glance:
  - **Dogra men** (`dogra`): no uniform; muted layered coats, a blanket wrap over one shoulder, a pagri in saffron, crimson or yellow, matchlock or spear, talwar, round shield. `dograW` = the same with a sheepskin collar and a heavier wrap, for the Tibet march.
  - **Khalsa regulars** (`khalsa`): scarlet coat, white trousers, **black cross-belts**, a red, crimson or yellow turban (never a shako), musket. A small detachment carries the Raj's flag; the army stays mostly Dogra, Ladakhi and Balti.
  - **Ladakhi / Balti / Tibetan**: `ladakhi`, `balti`, `tibet`.
  - Winter campaign gear (sheepskin, fur, wool) belongs only to a snow scene.
- The hero's special items stay with him: his men do not carry his plume, cloak or chainmail.

## 6. Push-back: an advancing army moves the other back
Razz, Zorawar v3 image 4: "when the army is advancing, show them moving the other army back." The grammar is in `battles\maps-and-battles.md` §9 (the colour of the land is the army; a ground rank rocks back and stands upright).
- On **every board** where one side advances into another, the other side's blocks recoil on contact, give ground along the arrow, shrink or break. An arrow must never just arrive at a marker that does not move.
- `pushBack(S, defenderIds, attackerIds, t, o)`: on contact the defender (1) takes a quick jolt back along the advance, (2) gives ground over about 0.7 s, (3) twists a few degrees, (4) may shrink and pale (`loss`) or turn and run (`flee`). The attacker then takes the vacated ground (`follow`, default 0.55 of the distance). Call it for each id in time order (`place()` remembers the last spot). Options: `dir`, `dist`, `d`, `twist`, `loss`, `follow`, `flee`, `silent`.
- On a **ground shot**, the attackers step forward and the defenders step back or stumble in a line, with a dust puff on contact: `recoil(S, selector, t, dx, o)` rocks a rank back, and it stands upright again.

## 7. Riders and cavalry
- Riders on one height table (`RIDER`): the hero only a little bigger at the same depth.
- Leg placement: thigh along the saddle, lower leg hanging down the horse's side, foot below the belly line. Akali's leg poked forward over the horse's chest (Razz: "his leg placement is off").
- Charges are staged in depth lanes with dust and flags.

## 8. Checks
- [ ] Reads as "many": 3+ ranks, edges of the frame filled, depth.
- [ ] No tilted standing figures.
- [ ] Every walker uses the one natural walk.
- [ ] Feet on the ground (shadows), none floating on slopes.
- [ ] Only the named side is shown.
- [ ] The hero's side has its flag; opponents have period-correct banners; no emblems that did not exist.
- [ ] Advancing armies push the others back.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `denseRanks`, `formation`, `unit`, `contactShadow`, `squeeze`, `swarm`

**Code** (`kit/lib/armies.mjs:15-24`, zorawar-v6): ranks recede in depth, each rank smaller and higher, reaching past both frame edges

<!-- src: kit/lib/armies.mjs:15-24 -->
```js
export function denseRanks(o) {
  const { y0, y1, k0, k1, rows, xL = -140, xR = 1220, fit = 0.66, width = 100 } = o;
  const out = [];
  for (let i = 0; i < rows; i++) {
    const t = rows === 1 ? 1 : i / (rows - 1), k = k0 + (k1 - k0) * t, dx = width * k * fit;
    const x0 = xL - (i % 2 ? dx / 2 : 0) - (o.shift || 0) * t;
    out.push([r1(y0 + (y1 - y0) * t), Math.round(k * 1000) / 1000, r1(x0), Math.ceil((xR - x0) / dx) + 1, r1(dx)]);
  }
  return out;
}
```

## Frames

**Good**

![dense ranks drilling before a palace, upright at rest](../refs/frames/zorawar-v6-soldiers-good-0016.jpg)
dense ranks drilling before a palace, upright at rest (zorawar-v6 at 16.4 s)

![riders on horses to scale in depth lanes, Nishan Sahibs upright](../refs/frames/akali-v9-soldiers-good-0237.jpg)
riders on horses to scale in depth lanes, Nishan Sahibs upright (akali-v9 at 157.0 s)

**Bad** (the frames the notes came from)

![tilted standing figures](../refs/frames/zorawar-v3-soldiers-bad-0018.jpg)
tilted standing figures (zorawar-v3 at 18.0 s; rule L07)

![a thin army: a handful of men stand for the whole force](../refs/frames/zorawar-v3-soldiers-bad-0034.jpg)
a thin army: a handful of men stand for the whole force (zorawar-v3 at 34.0 s; rule L08)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L07** Standing figures are upright (0°) when not moving; they lean only while walking or running.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L08** An army on the ground has: 3+ ranks reaching past both frame edges; back ranks smaller (depth); at least 40 figures in a march shot.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L13** Feet are on the ground with contact shadows. Mist and fog never cover feet so that they look like floating.  
  _(enforced by: default, vision; said in all, 2026-12-05)_
- **L14** Everyone who rides is on a horse, seated correctly. Animals are to scale with men at the same depth. No elephant sound.  
  _(enforced by: check, vision; said in akali, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 19, 25; v8 images 4, 6, 7; Zorawar v3 audit row 10; Zorawar v4 notes (images 1, 3, 4, 5, 6).
