# Castles, forts, palaces, bridges: how to draw them so they never float

For every new film with a fort, palace, temple or bridge. Razz on the earlier ones: "castle is shit", "castle is split into 2 before the cannon", "check castle floating", "floating castle", "attock bridge needs better..."

## 1. Never floating
- **The footing reaches the lowest ground under the footprint.** Draw the fort and its rock as **one drawing**, or cut the fort's base into the rock; add a contact shadow and a soil or stone skirt where they meet.
- **Never draw a flat-based fort on a spur and leave a gap.** Zorawar v3 `skardu()` drew `hillFort(400, 860, 0.7, { rock: 'none' })`, a flat base at about y 811, on a spur that started at y 880 and fell to 920-960 at the sides, so the walls hung over empty air.
- **Never use `rock: 'none'` on a separately drawn crag** unless the fort has its own footing (`footing()`, planned).
- Check the fort against the ground at **every x** of its base (`groundAt(x)`, planned), not only at the middle.
- The same holds for houses, tents and trees: their base sits on the terrain, with a contact shadow.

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
| Dogra hill fort (Reasi / Bhimgarh, Bahu) | Jammu, Reasi, Kishtwar | stone on a green hill; fort base sits **in** the hill; function `hillFort()` |
| Balti fort (Kharpocho, Skardu) | Skardu and Baltistan | on a crag over the Indus; its own footing; function `skardu()` |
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
Zorawar v3: `hillFort(x, y, k, opts)`, `skardu()`, `dzong()`, `taklakot()`, `plantedTalwar()` in `zorawar-singh/gen-v3/settings.mjs`.
Akali: `ART.fort`, `ART.water`, `ART.map()`, `harmandir()` in `tools/akali-assets.mjs`.
Nalwa: `fortJamrud()`, `khyberBg()`, `courtyardBg()`, `villageNight()` in `tools/nalwa-generator.mjs`.
Planned in Zorawar v4 (check whether it exists): `lib/forts.mjs`, with `footing()` and `groundAt()` helpers. See `process\reusable-code.md`.

## 9. Checks (every fort and building, every shot)
- [ ] The base is on the ground at every x; no gap, no hard flat line over the slope.
- [ ] A man next to the gate looks the right size.
- [ ] Bastions, merlons, gate, texture, a keep, and a flag.
- [ ] Wall intact until the shot that breaks it; the break follows the cause, with a sound.
- [ ] Besiegers shown on all sides, in depth; only the side the line names.
- [ ] Not hidden by a title or a figure.
- [ ] It is *the* real place (traced from references), not a generic fort. Different places do not reuse one drawing.

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L15** Every building stands on its ground at every x of its base: footing, plinth and shadow, with no gap and no hard flat line.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L16** A named place is drawn in its regional type, from a reference. For a Dogra fort: dressed stone, round burj, a kangura crest, an arched studded gate, a jharokha, a chhatri and the flag. Different places do not share one drawing.  
  _(enforced by: default, vision; said in zorawar-v6, 2026-12-05)_
- **L20** A wall is intact until the shot that breaks it, breaks after its cause, and has a sound. A bridge is shown whole before it breaks.  
  _(enforced by: check, vision; said in akali, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 10, 12, 18, 21, 22, 24; v8 images 3, 5, 6; Zorawar v3 audit row 5; Zorawar v4 images 2, 5, 6 (floating).
