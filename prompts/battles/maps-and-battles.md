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
Razz asked Zorawar v4 to study OverSimplified, *The Second Punic War (Part 3)*, 6:35-7:00 (https://www.youtube.com/watch?v=1BVJzaXv3rk): how a line knocks back an army, and where the close fights happen. Reference only: draw every asset ourselves, in our own heroic tone.

**What the frames show:**
- On the map, **territory colour is the army**: one colour swells over the other as the markers advance, each city the colour reaches flips to the winner's, and a small starburst marks every contact. "Who gave ground" is read from the colour as well as from the arrows.
- One marker can **split** into several that fan out (a column that splits into three).
- A ground fight is **two dense masses that meet along a diagonal**: the front rank of the attackers leans into the line, the defenders hold shields up and give a step, the rear ranks stay upright and packed. Close fighting is ranks in contact, not a duel.

**What the kit does with it:**

| Grammar | Block |
|---|---|
| the defender recoils at contact (a jolt), then gives ground along the advance and twists a little | `pushBack(S, defenders, attackers, t, o)` |
| the attacker takes the ground the defender leaves | `pushBack` option `follow` |
| a losing block shrinks and pales, or turns and runs | `loss`, `flee` |
| a ground rank rocks back and stands upright again | `recoil(S, selector, t, dx, o)` |
| the front rank leans into the line while it walks; standing rows stay upright | `jog()` in `kit/rig.mjs` |

**Rule:** an arrow never just arrives at a marker that does not move. Every board where one side advances into another uses `pushBack`, and every ground shot of a contact uses `recoil`.

### The battle beat (every battle, in this order)
1. **The board holds the contact and the push-back for at least 1.0 s** after the last one; the shot that holds the beat must not end sooner. Where the next words still fit the picture the board stays under them; where they do not, the voice waits (a silence after a named word, with every later word time moved by exactly that much).
2. **A harder whip-pan** cuts to the ground: `whip(..., { strong: true })` (blur std 96 instead of 46, a longer run-out).
3. **A ground fight of at least 1.5 s** (`groundFight()`): the attackers run in about 0.4 s and hit; the defenders are shoved back and lean away; at least two men fall and drop their weapons (no blood); the **losing leader recoils** (head snaps back, body leans back about 10 degrees, one step back); about 1 s in the **camera punches in** from 1.0 to 1.06 with a 0.1 s blur (`punch()`).
4. **A fort or camp that fell by force burns behind**, with flames and black smoke (`burning()`), only where the story says it fell by force (Gartok's camp, Taklakot's fort). A place that surrendered does not burn (Skardu surrendered after about 15 days). A fight that needs the fire is declared `burnNeeded: true` and the build refuses it without the fire.
5. **The hero fights in the front rank** until the story takes him out of the fight. A battle fought without him is fought without him.

The build check `battle hold` reads it: every `pushBack` and `clash` registers a beat; the board that holds a beat stays up 1.0 s; the next shot to start after the beat is a `kind: 'fight'` shot of 1.5 s or more; every fight registers 2 fallen men, the leader's recoil, the punch-in with its blur and the fire where `burnNeeded`. A board that is only an arrival (an army coming from far away) is not a battle and registers no beat.

### The fight on the map
Where the storyboard says the fight is on the map (mode `map`), `groundFight()` is replaced by `mapFight()`: the map shot stays up from the contact to the end, and the fight is drawn on it with little soldiers (the hero's side in its map colour, the enemy in its own). They run in about 0.5 s, meet, swing swords in a melee with dust and sparks; 7 enemy and 2 of the hero's men fall and lie pale; the enemy breaks and runs along the push direction; the survivors fade. A camp that fell by force burns on the map, over the place, to the end of the shot. The `pushBack` and `loss` tokens are timed to the melee: they break and leave when it breaks, not before.
- The build checks: a beat covered by a `mapFight` (it starts from 0.7 s before to 1.0 s after the contact) needs the same map shot up until the fight ends; the fight ends at least 2.5 s after the contact; 4+ fallen men, 10+ soldiers a side; no `kind: 'fight'` shot cuts away during it.
- The other battles keep their ground fight until Razz says otherwise.

## 10. Code
The kit has it all: `kit/war.mjs` (`unit`, `place`, `formation`, `arrow`, `drawArrow`, `label`, `labelIn`, `card`, `clash`, `loss`, `swarm`, `squeeze`, `campaignMap`, `mapFrame`, `stamp`, `stampIn`, `dayWheel`, `pushBack`, `recoil`), `kit/fight.mjs` (`groundFight`, `burning`), `kit/mapfight.mjs` (`mapFight`) and `kit/battle.mjs` (`battleBoard`, `boardStill`, `tally`, `fieldAt`, `fieldFocus`; section 12). Each is a block in `kit/blocks.json`, with a card and a reference frame; the scene writer reads the card, not the source.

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

## 12. A detailed battle, step by step
The battle the film is about is told in 3 to 10 steps (phases). `p0` is always the lineup. `script/battles.json` says which battle is `detailed` and holds its sides, units, terrain, steps and numbers.

**The grammar:**
- **One top-down board for the whole battle.** Blocks keep their places from shot to shot; the camera pans and zooms over it.
- **The board builds up:** bare terrain, then the blocks fade in, then a bracket with each army's size.
- **Per-unit tags** name a contingent and its size.
- **Move and counter-move:** an arrow, the blocks follow, an impact at contact, the losers shrink or run.
- **Units leave the board:** cavalry chases off the field, the camera follows, then they come back.
- **Counters tick** while two lines grind.
- **The mix:** after a board move, the film cuts to the same moment on the ground.

**The step loop:** board (the arrow, the blocks follow, the contact, the losses) → **the same moment on the ground** → a close-up of the commander who moves next.

**The lineup:** a title over the board, the units popping in, the brackets with their sourced totals, each tag on its word. Then a ground lineup: the commander in front of his ranks, small tags with arrows naming the contingents.

**Ground shots by the type of step:**

| Step | On the ground |
|---|---|
| charge | riders or elephants at a line that recoils |
| melee | `groundFight` |
| volley | guns or archers with smoke |
| pursuit | riders galloping off |
| encirclement | ranks from two sides, or `swarm` dots |
| a leader falls | non-graphic (`story/respect.md`) |
| the toll | the field after: dropped weapons and standards, no gore |

**Camera:** it follows the moving blocks (`fieldFocus`), pulls out for the whole picture and pushes in on the contact. Units may leave the board and come back.

**Numbers:** only sourced ones. With none, block sizes only. A counter ticks only between sourced numbers.

**Share of the battle's time:** about 60 % on the board, 25 % on the ground, 15 % on close-ups of the commanders.

**Kit:** `battleBoard` (a board shot), `boardStill` (the board without animation), `tally`, `fieldAt`, `fieldFocus`, `mughalRider`, `warElephant`, and the existing `groundFight`, `mapFight`, `denseRanks`, `swarm`.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `campaignMap`, `mapFrame`, `clash`, `pushBack`, `groundFight`, `mapFight`, `drawArrow`, `stamp`

**Code** (`kit/war.mjs:295-314`, zorawar-v6): advancing armies push the others back: the defender jolts and gives ground along the arrow

<!-- src: kit/war.mjs:295-314 -->
```js
export function pushBack(S, defenders, attackers, t, o = {}) {
  const at = (ids) => { const p = ids.map((id) => REG.get(id)); return [p.reduce((a, f) => a + f.x, 0) / p.length, p.reduce((a, f) => a + f.y, 0) / p.length]; };
  let [dx, dy] = o.dir || (attackers.length ? (() => { const a = at(attackers), b = at(defenders); return [b[0] - a[0], b[1] - a[1]]; })() : [0, -1]);
  const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const dist = (o.dist || 120) * (o.flee ? 1.6 : 1), d = o.d || 0.7, tw = o.twist ?? 9;
  if (S.beats && o.beat !== false) S.beats.push({ kind: 'pushBack', t: r2(t), ids: defenders.concat(attackers), silent: !!o.silent });   // v6: battle hold check
  defenders.forEach((id, i) => {
    const f = REG.get(id), j = 0.85 + (((i * 37) % 10) / 10) * 0.3, side = i % 2 ? 1 : -1;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;                       // a block faces along its own advance; turn away on a rout
    const r1_ = o.flee ? ang : f.rot;
    place(S, id, t, 0.14, [f.x + dx * dist * 0.3, f.y + dy * dist * 0.3, f.rot + side * tw], 'power2.out');      // the jolt on contact
    place(S, id, t + 0.14, d - 0.14, [f.x + dx * dist * j, f.y + dy * dist * j, o.flee ? r1_ : f.rot + side * tw * 0.3], 'power1.out'); // then gives ground
    if (o.loss) loss(S, id, t + 0.1, o.loss, 0.4);
  });
  attackers.forEach((id, i) => {
    const f = REG.get(id), j = (o.follow ?? 0.55) * (0.9 + (i % 3) * 0.1);
    place(S, id, t + 0.12, d, [f.x + dx * dist * j, f.y + dy * dist * j, f.rot], 'power2.out');
  });
  if (S.sfx && !o.silent) S.sfx('thud', t, 0.3);
}
```

## Frames

**Good**

![the campaign map: routes first, clashes on their words, stamps](../refs/frames/zorawar-v6-maps-and-battles-good-0036.jpg)
the campaign map: routes first, clashes on their words, stamps (zorawar-v6 at 36.2 s)

![the fight on the map itself, with the camp burning](../refs/frames/zorawar-v6-maps-and-battles-good-0123.jpg)
the fight on the map itself, with the camp burning (zorawar-v6 at 83.9 s)

![the ground fight after the whip-pan: falls, a recoil, a punch-in](../refs/frames/zorawar-v6-maps-and-battles-good-0039.jpg)
the ground fight after the whip-pan: falls, a recoil, a punch-in (zorawar-v6 at 39.1 s)

**Bad** (the frames the notes came from)

![a weak map: no frame, grid or ribbon](../refs/frames/zorawar-v4-maps-and-battles-bad-0004.jpg)
a weak map: no frame, grid or ribbon (zorawar-v4 at 4.0 s; rule L04)

![a cut-away fight where the storyboard says the fight is on the map](../refs/frames/zorawar-v6-round1-maps-and-battles-bad-0123.jpg)
a cut-away fight where the storyboard says the fight is on the map (zorawar-v6-round1 at 83.5 s; rule L01)

<!-- topic:end -->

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
- **L05** Arrows point where the blocks go, with the head on the last segment. A board lasts only as long as its lines need (v6's longest holds 12.9 s). Moves and labels land on their word ±0.15 s.  
  _(enforced by: default, vision; said in akali, 2026-12-05)_
- **L06** Each battle's `outcome` decides the picture: a burn only if stormed; a dead person never appears after their death; every movement shown is in the research file.  
  _(enforced by: check; said in zorawar-v3, 2026-12-05)_
- **C10** On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside y 500-1330.  
  _(enforced by: default, vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Zorawar v3 (all boards), Zorawar v4 image 4 (push-back), Akali v8 image 5 (only the Afghans surround).
