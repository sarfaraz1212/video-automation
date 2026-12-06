# Maps and battles: boards, campaign maps, ground shots, swarms

For every film that shows a war, siege, march or campaign. Distilled from `E:\coding\shorts-github\prompts\shared\WAR-SCENES-GUIDE.md` (written for Zorawar v3) with the film-specific beat table left in `E:\coding\shorts-github\prompts\zorawar-singh\TASK-zorawar-v3.md`.

Reference: Razz sent four frames of OverSimplified, *The Second Punic War (Part 2)* (https://www.youtube.com/watch?v=Q-nWA0WeF98) as the way he wants wars shown. Borrow the **grammar** only: top-down blocks, arrows, emblem cards, the cut to the ground, the swarm. Draw every asset ourselves. Our tone is heroic and serious, never comic.

## 1. Four shot types and the rhythm
- **Campaign map:** geography; routes that take days or months.
- **Battle board:** one battlefield with unit blocks that manoeuvre.
- **Ground shot:** puppets at human scale, commanders and ranks.
- **Swarm:** dots for an encirclement, a siege ring or a crush.
- The film's own **puppet close-ups** (faces, the shot, the fall) sit between these.

**Rhythm:** each beat goes map or board, then ground shot, then close-up. A board holds at most 8 s. Two boards never come back to back. Every battle gets at least one board and one ground shot. The map tells *where and how*, the ground shot *who and how many*, the close-up *the moment*. Zorawar v3 used about 6 boards of 5-8 s, roughly 40 s of 178 s.

## 2. What the four frames teach
1. **The arrow shows intent first and the blocks follow it.** Who moves where reads in one second.
2. **Draw only the terrain the story uses and label it big.** An emblem card tells who is who without narration.
3. **After a board, drop to the ground** so the numbers and faces are felt. Ordered repetition reads as an army.
4. **When a fight becomes a crush or a siege, swap blocks for dots.**

## 3. Battle board
**Frame:** 1080x1920. Action band **y 500-1330** (keyword strips use y 262-470; the Shorts UI covers above 170 and below 1330). Orient armies to face each other **vertically**: ours at the bottom moving up, the enemy at the top. The board may be bigger than the frame; the camera follows. A small north arrow only when geography matters.

**Ground:** flat painted terrain, not parchment. Colour from the setting: plateau `#c9b48a`, snow `#e8eef5` with blue-grey shadows `#b8c6d6`, valley `#8fa08a`; rivers `#3d7ca0` with a lighter edge; ridges soft brown with white caps; a few rocks and 100-150 faint grain dots. Draw only the terrain the narration or the manoeuvre uses.

**Units:**
- **Block** 150x96 with a 6 px `#2b1a14` outline and a symbol: infantry X, cavalry one diagonal (bottom-left to top-right), guns a filled circle, supplies one horizontal bar, light troops a 60x60 square with an X.
- **Legend:** one set of colours for the whole film, so the viewer learns it once. The hero's side is one warm colour (saffron `#f0902a` with a crimson `#b8243a` inner edge in Zorawar); each opponent one cool colour (teal `#2f7f6f`, olive `#7a7a3a`, slate blue `#4a6a9a` in Zorawar). Draw opponents with the same care.
- **Strength** follows the sources; with no number, show only relative size.
- **Emblem cards** behind each army at the board edge: the general's face in a round medallion beside his pennant; opponents a plain banner in their colour; the name under each in Devanagari.
- **Place labels:** Mukta 600, 70-110 px, white fill, 10 px dark stroke with `paint-order="stroke"`; each pops in on its spoken word.

**Motion:**
- Each block is `<g id=… transform="translate(x,y) rotate(a)">`, tweened with attribute transforms (same string structure from and to). Scale only inside a translate wrapper.
- **Arrow first:** draw it over 0.5-0.8 s with `stroke-dashoffset`; head pops at the end; blocks start along it 0.2 s later. Chunky: 34 px stroke over a 46 px dark outline, in the side's colour.
- **Formations:** line, column, wedge, ring (siege), horseshoe (envelopment). Move each block to its slot, staggered 0.03-0.06 s; rotate the short way.
- **Contact:** dust puff, crossed-swords icon, shake both blocks 4-8 px while fighting, a sound.
- **Push-back:** the side that is advanced upon recoils, gives ground along the arrow, shrinks or breaks (`people\soldiers.md` §6).
- **Losses:** a block shrinks to about 0.7 and pales to 0.6 opacity; a destroyed block fades; routed blocks slide away behind a short arrow in their colour.
- **Weather:** overlay snow, rain or dust (`engine.mjs`); winter fades a snow layer over the ground and the supply arrow greys and breaks.
- **Camera:** start wide, push in to the contact point on the decisive word, end on the result.

## 4. Campaign map
- **Data:** Natural Earth 10 m rivers (public domain) in `akali-phula-singh/work/v8/ref-dl/ne_10m_rivers.geojson`. Lakes are not in that file; draw by hand or ask Razz before downloading Natural Earth lakes. `ART.map()` in `tools/akali-assets.mjs` draws rivers into a rectangle.
- **Projection:** x = (lon - lon0) x cos(lat_mid), y = -lat, then scale (`ART.map` skips the cosine and stretches shapes east-west).
- **Vertical frame:** if the route is wider than tall, draw the map about 1.6x the frame width and let the camera follow the head of the route arrow. Keep north up.
- **Style:** painted relief, ochre plateau, snow ranges as ridged bands with white caps, blue rivers. Routes use the board legend.
- **Borders:** draw only rivers, lakes, ranges and places. Name regions with soft labels or tints. **No modern international lines, no LAC or LoC.** Show a treaty as a region glowing, not as a border drawn today.
- **Time:** a day counter or the sun-and-moon wheel in a corner.
- **Place coordinates** (approximate; confirm on Wikipedia): in `E:\coding\shorts-github\prompts\zorawar-singh\TASK-zorawar-v3.md`. A new film adds its own table.
- Skardu question from Razz: Skardu is in Gilgit-Baltistan (administered by Pakistan, claimed by India as part of Ladakh), not Tibet; in 1840 it was the capital of Ahmad Shah's Balti kingdom. Keep maps free of modern borders and ask Razz before adding a "today" label.

## 5. Ground shot
- **Commanders** ride in the near foreground, filling about a third of the frame, faces readable at phone size, expression fits the beat.
- **Ranks:** 4-6 ranks of one rig recede diagonally; each rank back x0.85, 40-60 px higher, shifted half a soldier; weapons at one angle; clean grid.
- **Scale** follows the one height table.
- **Background:** hills and peaks, the same time of day and weather as the board before it.
- **Motion:** breathing bob, plume and pennant flutter, a horse shifting weight, ranks marching in step with the natural walk.

## 6. Swarm
- A siege ring, a crush or a rout. **Dots** radius 7-9, in the side's colour with a 2 px outline; 250-400 dots by a seeded `rng()`; grouped into 12-16 cluster `<g>`s, animated as clusters (squeeze, drift) to keep rendering fast. The surrounding side stays as blocks. The hero is always a puppet, never a dot.

## 7. Moving between shot types
- **Board to ground:** push into one block until it fills the frame, then the film's own transition (snow gust, prayer-flag wipe, whip pan). Keep any crossfade at 0.3 s or less.
- **Ground to board:** crane up, pull out or whip pan.
- **Colour continuity:** the board's saffron matches the pennants on the ground.

## 8. Sound
Every visible action gets a sound, ducked under the voice at 0.25-0.4:

| Action | Sound |
|---|---|
| Arrow draws | soft whoosh |
| A column sets off | horn or drum roll |
| Contact | slash, volley low |
| Days ticking in a siege | drum taps |
| Snow over the map | wind |

Quiet dialogue keeps a quiet bed. Check the film's `CREDITS.txt` for what each `sfx_0xx` is.

## 9. Push-back and close fights
Razz asked Zorawar v4 to study https://www.youtube.com/watch?v=1BVJzaXv3rk at 6:35-7:00 (how a line knocks back the Carthaginian army, and where the close fights happen). Download only that section to E:, make a contact sheet, and write what it teaches here. **Status: not yet studied** (the v4 task had not run when this file was written). Until then the rule is in §3 (push-back) and `people\soldiers.md` §6.

## 10. Code
`zorawar-singh/gen-v3/war.mjs`: `unit()`, `place()`, `formation()`, `arrow()`, `drawArrow()`, `label()`, `labelIn()`, `card()`, `clash()`, `loss()`, `swarm()`, `squeeze()`, `campaignMap()`. Planned: `pushBack()`. See `process\reusable-code.md`.

## 11. Done when (every board)
- [ ] Arrows point where the blocks go; each head sits on the last segment.
- [ ] Every move and label lands on its spoken word (+/- 0.15 s).
- [ ] Colours match the legend on every board; emblem cards are present.
- [ ] Action stays inside y 500-1330; titles leave arrows, labels and forts visible.
- [ ] Blocks overlap only in contact; every move has an arrow or a cause.
- [ ] A board lasts 8 s or less and is followed by a ground shot or close-up.
- [ ] Geography is right (rivers, positions).
- [ ] Every move and clash has a sound.
- [ ] Every movement shown is supported by the film's research file.

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L01** A battle in mode `map` is fought on the campaign map: 10+ soldiers a side, 4+ falls, swords, dust, a rout; it lasts 2.0 s or more; fire on the map if the place burns; the map shot stays up until it ends; no fight shot overlaps it. Campaign-map battles default to mode `map`.  
  _(enforced by: default, check, vision; said in zorawar-v6, 2026-12-06)_
- **L02** Every push-back on a board is followed by its fight. The board holds ≥1.0 s after the push-back lands. Then: **mode ground:** a strong whip-pan hit into a ground fight ≥1.5 s with 2+ falls, a leader recoil, a punch-in with blur, and fire where the place is stormed; **mode map:** L01.  
  _(enforced by: check; said in zorawar-v6, 2026-12-05)_
- **L03** Advancing armies push the others back: the defender jolts, gives ground along the arrow and may shrink.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L04** A campaign map is a parchment map with: frame, degree grid, compass and km scale; a year ribbon; territories and named real rivers; places appearing on their words. No modern borders.  
  _(enforced by: default, vision; said in zorawar-v5, 2026-12-05)_
- **L05** Arrows point where the blocks go, with the head on the last segment. A board lasts ≤8 s. Moves and labels land on their word ±0.15 s.  
  _(enforced by: check; said in akali, 2026-12-05)_
- **L06** Each battle's `outcome` decides the picture: a burn only if stormed; a dead person never appears after their death; every movement shown is in the research file.  
  _(enforced by: check; said in zorawar-v3, 2026-12-05)_
- **C10** On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside y 500-1330.  
  _(enforced by: default, vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Zorawar v3 (all boards), Zorawar v4 image 4 (push-back), Akali v8 image 5 (only the Afghans surround).
