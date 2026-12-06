# Castles, forts, palaces, bridges: how to draw them so they never float

For every new film with a fort, palace, temple or bridge. Razz on the earlier ones: "castle is shit", "castle is split into 2 before the cannon", "check castle floating", "floating castle", "attock bridge needs better..."

## 1. Never floating
- **The footing reaches the lowest ground under the footprint.** Draw the fort and its rock as **one drawing**, or cut the fort's base into the rock; add a contact shadow and a soil or stone skirt where they meet.
- **Never draw a flat-based fort on a spur and leave a gap.** Zorawar v3 `skardu()` drew `hillFort(400, 860, 0.7, { rock: 'none' })`, a flat base at about y 811, on a spur that started at y 880 and fell to 920-960 at the sides, so the walls hung over empty air.
- **Never pass `rock: 'none'` without the same ground profile**: `rock: 'none'` plus `profile: toLocal(worldProfile, x, y, k)` draws the fort on a hill you drew; `spurFort()` does it for you.
- Check the fort against the ground at **every x** of its base (`groundAt(profile, x)`, `lowestGround(profile, x0, x1)`), not only at the middle.
- The same holds for houses, tents and trees: their base sits on the terrain, with a contact shadow (`contactShadow(x, y, w, o)`), and every tree and house is placed at `ground(x) + depth` from the same ground line. Soldiers stand at or below the ground line at their x.
- **Draw the ground first as a profile** (a polyline `[[x, y], ...]`, y grows down); the rock, the footing and the shadow all read it. Give the footprint a **flat top** at least as wide as the widest tower (`dograFort` 765 px each side of its centre, `spurFort` 480 x k).
- **`footing(profile, x0, x1, yBase, o)`** goes under every wall block: a plinth fills any gap down to the ground, a terrace ledge sits under the base, a soft contact shadow runs along the foot. Never rotate a fort.

## 2. Scale
- Scale against the height table (`FIG()`). Start values: a **gate about 1.6 men tall**, a **wall 3-4 men tall**, a tower a little more. These are starting values, not measurements; check a man standing at the gate in the same frame.
- A fort in the far distance can be small, but it must still show gate, towers and parapet.

## 3. What a fort has (Akali v7 fix list)
- Round corner bastions and towers, merlons (crenels) along the parapet, a wall-walk.
- An arched gate with iron studs, in a gatehouse.
- Stone or brick texture (courses, a few cracks), a small keep or tower, a flag on top.
- Drawn in **depth**: the besiegers in front, at the sides and behind.
- **Intact until the shot that breaks it.** A wall that breaks in a later shot is one wall, whole, before. Do not draw it as two blocks from the start (Akali v7 note 21: "castle is split into 2 before the cannon") and do not show the break before the cause (note 15).
- A break shows: cannon fires, flash and recoil, then cracks, then the wall falls. Never silent.

## 4. A siege and a fall
- **Show only the besieging side the line names**, around the fort on all sides. "The Afghans surrounded the fort" means Afghans only.
- A defending garrison is shown **inside** when the line says so (Akali note 24: "show they are surrounded inside the castle").
- A siege that took about 15 days shows a day counter or a sun-and-moon cycle, a ring or swarm, and a **flag change on the fall line** (the defenders' banner becomes the winner's pennant), not ladders if the sources say it surrendered (Zorawar v3 removed the ladders at Skardu).
- A fort changes hands with a flag, not a Nishan Sahib thrown down (`story\respect.md`).

## 5. Regional types (references first, then draw)
Find a public-domain reference photo or engraving, trace the outline, then simplify to the flat style. Ask Razz before downloading images.

| Region and type | Use for | Notes |
|---|---|---|
| Dogra hill fort (Reasi / Bhimgarh, Kishtwar, Bahu) | Jammu, Reasi, Kishtwar | `dograFort(x, y, k, o)` (Zorawar v6): a long curtain wall of small dressed sandstone stones that steps down with the hilltop; tall round burj with a string course, loopholes and rounded kangura merlons on a whitewashed crest; one square gate tower with an arched studded gate, a jharokha and a small chhatri; on a wooded hill (`dograHill`). No keep, no pointed roofs. References: https://en.wikipedia.org/wiki/Reasi_Fort and Wikimedia Commons "Bhimgarh Fort, Reasi.jpg" |
| Old Dogra hill fort (Zorawar v2-v5 only) | nothing new | `hillFort()`: a European-looking block with a central keep. **Kept unchanged so v4 and v5 rebuild the same; never use it in a new film** (Razz, v5: Reasi looked like a European castle) |
| Balti fort (Kharpocho, Skardu) | Skardu and Baltistan | on a rocky spur above the Indus, "on a design similar to Leh Palace"; its own footing; `spurFort(fx, k, worldProfile, o)` returns `{ rock, fort, y, profile }`: draw the rock, then the fort |
| Tibetan dzong (Taklakot, Rudok) | western Tibet | whitewashed walls, flat roofs, sloping towers; **each dzong its own drawing** (Rudok and Taklakot shared one in v2: fixed); `dzong()`, `taklakot()` |
| Leh Palace | Ladakh | tall stepped palace above the town; draw it from a reference |
| Mud-brick frontier fort (Jamrud) | Khyber | mud brick, bastions, a burj, gate doors; `fortJamrud()` |
| Attock fort and bridge of boats | Indus, Akali v8 | see §6 |
| Multan fort | Multan siege | walls, gate, keep |
| Harmandir Sahib (Golden Temple) | Amritsar | **as close to real as possible** (Akali v7 note 18). Trace public-domain engravings and photos with `vtracer`, then hand-correct to the flat style. Gold leaf spreads through a clip rect (`harmandir()`); respectful, accurate shape |
| Akal Takht | Amritsar | the court with the platform and throne |

For a new region (Maratha, Rajput, Mughal, South Indian...), add its row here: find 2-3 references, list the features (walls, gates, domes, roofs), name the draw function, and note the traps.

## 6. Bridges
- A **pontoon bridge**: 8-10 boats side by side across the river with their bows upstream, a plank deck with a rail along the boats, ropes to stakes on both banks, a few anchors, the fort on the far bank.
- Show it **whole** long enough to read it as a bridge (Akali v8 image 3: four loose boats were not a bridge) before it is cut: the ropes are cut, the deck breaks in the middle, the boats drift and turn downstream.
- A **broken bridge and log crossing** (Baltistan): the Indus bridge intact, then broken; trees fall, the blocks narrow into a column and cross. Soldiers on logs, water below, icy.
- Water is drawn over the legs of anyone fording it.

## 7. Flags on forts and buildings
- The **hero's flag** goes up on the fall, planted upright.
- **Opponents' banners** are plain colours (Afghan green, Tibetan plain coloured banners and prayer flags); no text; none that did not exist at the time (Qing dragon flags (1862/1889) and the Tibetan snow-lion flag (1910s) did not exist in 1841).
- A title never covers the thing the line names (the Darbar Sahib, the hilltop guns).

## 8. Reusable code
All of it is in the kit (`kit/lib/forts.mjs`, `kit/settings.mjs`). The blocks, each with a card and a reference frame in `kit/blocks.json`: `groundAt`, `toLocal`, `toWorld`, `footing`, `dograFort`, `dograHill`, `spurFort`, `dzong`, `taklakot`, `contactShadow`, `akaliFort`, `fortJamrud`. Plain exports without a block: `lowestGround`, `DOGRA` (sizes in local px: man 100, gate 1.6 men, wall 3.3, burj 4, gate tower 5.2) and the default crags `HILL_PROFILE`, `DZONG_PROFILE`, `TAKLA_PROFILE`.
Scale: a fort seen on a crag at distance k = 0.4-0.7 fills a third of the frame width; its gate is never taller than the men in front of it at the same depth.
Flags: a pennant goes on the keep (`o.flag` is the id of the cloth group, and the engine waves it). The change of flag is the fall: the old banner drops, the new one rises on the spoken word (the siege examples in `scenes/sieges.md` show it). Do not storm with ladders unless the sources say so.
Fort shapes are an artist's reading, not surveys: say so when asked.

## 9. Checks (every fort and building, every shot)
- [ ] The base is on the ground at every x; no gap, no hard flat line over the slope.
- [ ] A man next to the gate looks the right size.
- [ ] Bastions, merlons, gate, texture, a keep, and a flag.
- [ ] Wall intact until the shot that breaks it; the break follows the cause, with a sound.
- [ ] Besiegers shown on all sides, in depth; only the side the line names.
- [ ] Not hidden by a title or a figure.
- [ ] It is *the* real place (traced from references), not a generic fort. Different places do not reuse one drawing.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `footing`, `dograFort`, `reasi`, `skardu`, `fortJamrud`, `akaliFort`

**Code** (`kit/lib/forts.mjs:41-55`, zorawar-v6): every building stands on its ground: a footing at every x of its base, no gap and no hard flat line

<!-- src: kit/lib/forts.mjs:41-55 -->
```js
export function footing(profile, x0, x1, yBase, o = {}) {
  const wall = o.wall || '#a88e6a', dark = o.dark || '#7a664a', sink = o.sink ?? 8, ledge = o.ledge ?? 22;
  const id = o.id || `fp${uid++}`;
  const pts = [];
  for (let x = x1; x >= x0 - 0.01; x -= 20) pts.push([r1(x), r1(Math.max(groundAt(profile, x), yBase) + sink)]);
  pts.push([r1(x0), r1(Math.max(groundAt(profile, x0), yBase) + sink)]);
  const poly = `M${x0},${yBase - 2} L${x1},${yBase - 2} L${pts.map((p) => p.join(',')).join(' L')} Z`;
  const low = lowestGround(profile, x0, x1) + sink;
  // stone courses clipped to the plinth
  let courses = '';
  for (let yy = yBase + 26; yy < low + 40; yy += 26) courses += `<path d="M${x0 - 4},${yy} L${x1 + 4},${yy}" stroke="${dark}" stroke-width="4" opacity="0.55"/>`;
  const shadow = `<path d="M${x0 - 36},${r1(groundAt(profile, x0 - 36) + 10)} ${[...Array(Math.max(2, Math.round((x1 - x0 + 72) / 40)))].map((_, i, a) => { const x = x0 - 36 + ((x1 - x0 + 72) * (i + 1 …
  const slab = ledge > 0 ? `<path d="M${x0 - 18},${yBase - 2} L${x1 + 18},${yBase - 2} L${x1 + 8},${yBase + ledge} L${x0 - 8},${yBase + ledge} Z" fill="${o.ledgeCol || dark}" class="ol" style="stroke- …
  return `${shadow}<clipPath id="${id}"><path d="${poly}"/></clipPath><path d="${poly}" fill="${wall}" class="ol" style="stroke-width:3"/><g clip-path="url(#${id})">${courses}</g>${slab}`;
}
```

## Frames

**Good**

![Reasi: a Dogra fort of dressed stone on its hill, terraces and a footing](../refs/frames/zorawar-v6-castles-good-0019.jpg)
Reasi: a Dogra fort of dressed stone on its hill, terraces and a footing (zorawar-v6 at 19.4 s)

![Jamrud rising at the mouth of the pass](../refs/frames/nalwa-v5-castles-good-0201.jpg)
Jamrud rising at the mouth of the pass (nalwa-v5 at 121.0 s)

**Bad** (the frames the notes came from)

![a floating fort with a gap under it](../refs/frames/zorawar-v3-castles-bad-0028.jpg)
a floating fort with a gap under it (zorawar-v3 at 28.0 s; rule L15)

![Reasi drawn in a European castle look](../refs/frames/zorawar-v5-castles-bad-0020.jpg)
Reasi drawn in a European castle look (zorawar-v5 at 20.5 s; rule L16)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L15** Every building stands on its ground at every x of its base: footing, plinth and shadow, with no gap and no hard flat line.  
  _(enforced by: default, vision; said in zorawar-v4, 2026-12-05)_
- **L16** A named place is drawn in its regional type, from a reference. For a Dogra fort: dressed stone, round burj, a kangura crest, an arched studded gate, a jharokha, a chhatri and the flag. Different places do not share one drawing.  
  _(enforced by: default, vision; said in zorawar-v6, 2026-12-05)_
- **L20** A wall is intact until the shot that breaks it, breaks after its cause, and has a sound. A bridge is shown whole before it breaks.  
  _(enforced by: check, vision; said in akali, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 10, 12, 18, 21, 22, 24; v8 images 3, 5, 6; Zorawar v3 audit row 5; Zorawar v4 images 2, 5, 6 (floating).
