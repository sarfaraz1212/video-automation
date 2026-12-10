# Characters: how people are built, sized and shown

**People the kit already has** (card `kit/blocks/characters.md`, one folder per person in `kit/characters/`, each with `look.mjs` and, where they have one, `index.mjs`; look in the panel's Library):
Phula Singh (and the young Phula), Naina Singh, Sher Singh, Hari Singh Nalwa (the Nalwa toon, the young Nalwa, the Akali film's Nalua), Ranjit Singh, Akbar Khan, Azim Khan, Mahan Singh,
Zorawar Singh (and the young Zorawar: `toon(id, PAL.zorawar)`), Gulab Singh (`PAL.gulab`), the Gyalpo Tsepal Namgyal (`PAL.gyalpo`), Napoleon (`PAL.napoleon`).
Use them as they are. A new named person gets their own folder `kit/characters/<name>/`.

For every new film. This file holds the rules. A person who already has an approved look (Hari Singh Nalwa from Nalwa v5, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh and the others in `library\cast\`) is drawn from their card in `library\`, never redesigned. Older notes on the Lakshmana and Nalwa casts: `E:\coding\shorts-github\prompts\shared\CHARACTER-BIBLE.md`.

## 1. One height table (the biggest repeat mistake)
- **Rule:** every rig is scaled by one helper, `FIG(kind, k)`, to a **target height in px**. No scene picks a scale by hand. Riders have their own table (`RIDER`).
- **Why:** Akali v7 had two rigs with different native heights (`rjToon` about 745 px, `person()` about 600 px), each hand-scaled, so the Maharaja loomed and the army looked like children. Razz: "why u made Ranjit Singh massive and others midget."
- **How:**
  1. Measure each rig at k=1 (feet to crown or turban top).
  2. Write the table: hero 1.00, other principals 0.90-0.96, soldiers and crowd 0.84. A ruler who is the *same body size* as the hero differs only by headgear (the Maharaja is the same body as Akali ji; only the dumala stands higher).
  3. Check hero + ruler + one soldier **in one frame** before building scenes.
- **Rulers and heroes stand on the same ground.** Two people who talk or meet stand **face to face on one plane**, never one above the other (Akali v7 hook had them stacked).
- **The hero is only slightly taller than men at the same depth.** Far figures are smaller by depth, not by importance.
- **Small background figures** are scaled up when they share a shot with a main character.
- **A young hero** (a child, a young Zorawar among ranks) must stay readable: inside the frame, not cut at the edge, and not tiny among the ranks.

## 2. Distinctive hero, distinct from his men
- The hero has **his own silhouette and palette**: Akali ji needed a tall layered blue dumala with chakkars, a fuller white beard and steel armlets, so he did not look like a Nihang soldier. Zorawar's saffron pagri, chainmail and fur cloak must not appear on his soldiers.
- **Historical figures follow a reference portrait** when Razz gives one (Nalwa: red dastar with saffron and gold wraps, silver Khanda, three black plumes, chainmail, long grey beard, curled moustache, gold armour). Use it for the look only; never copy the image. If he has not given one, **ask once**, else design from period paintings and say it is an artist's reading.
- **Age shows.** A baby has a baby face (round, chubby, one curl, no jewellery). An elder has a white or grey beard.

## 3. Eyes and faces
- **Both eyes open** on everyone unless history says otherwise. Only Ranjit Singh has a closed, relaxed blind eye (never a wink). Nalua and Sher Singh had inherited his closed eye from the shared rig; fix with a rig option (`twoEyes`).
- **Angry means angry eyes and angry brows**, plus a red light when it is a rage. Neutral eyes in an angry line were rejected twice.
- **A warrior hero is fierce at rest** (scowl, hooded lids, grim mouth) and the expression changes on the beats.
- **Glowing eyes (mythology only)** keep an iris, a pupil and a highlight inside the glow; blank glowing eyes were flagged. Gold for heroes and gods, violet or amber for rivals. Historical films do not use glowing eyes (Zorawar and Akali removed them).
- **Faces are not covered** by crowns, plumes, flames, bundles or titles.
- **Defeated or reverent people** keep eyes open with heads bowed (not closed eyes that read as dead).

## 4. Held objects, bodies and limbs
- Held objects are drawn **in the hands**: a tray is held with both hands, a horn at the blower's mouth, a talwar by its hilt (`weapons\weapons.md`).
- Limbs never snap; rotations take the short way (`style\motion.md`).
- **Long robes on grown figures** can read as stilts if the legs are thin and the robe short.
- **Nobody floats, hangs upside down or stands on a drawn line** (`style\motion.md` §3).

## 5. Rig basics (the generators)
- `toon()` is the front-facing puppet (about 790 units with crown at k=1). Palette flags cover headwear (`hw`), beard, moustache, armour, shawl, vambrace, kara, robe, `oneEye`/`twoEyes`, `angry`, glow colour `eg`.
- Arms take a held item as a third value: `[shoulder, elbow, 'sword' | 'shield' | 'lance']`.
- Expression codes: eyes `O` open, `C` closed, `G` glowing, `W` wide; mouth `N`, `S`, `O` shout, `C` chant; brows by angle (+ angry, - fear).
- Soldier rigs: `jawan()`, `sipahi()`, `person()`; riders `sawar()`, `heroRide()`. Measure each against the table before scenes.
- Details in `process\reusable-code.md`.

## 6. Checks (before render)
- [ ] Hero, ruler and soldier in one frame are at table heights.
- [ ] Talking people face each other on one ground.
- [ ] The hero is the only one with his own look; angry means angry eyes and brows.
- [ ] Both eyes open, except where history says otherwise.
- [ ] No one is covered by a title, plume or prop.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `FIG`, `toon`, `PAL`, `hariSinghNalwa`, `ranjitSingh`, `akaliPhulaSingh`

**Code** (`kit/rig.mjs:420-426`, zorawar-v6): the one height table: every figure is sized from it, a ruler has the same body and only a taller headgear

<!-- src: kit/rig.mjs:420-426 -->
```js
export function FIG(kind, k = 1) {
  if (kind === 'jawan') return r3(k);
  if (kind === 'horse') return r3(k * RIG.horse);
  if (kind === 'yak') return r3(k * 0.96);                     // yak shoulder about 0.7 of a man
  if (!TALL[kind]) throw new Error('FIG: unknown kind ' + kind);
  return r3((k * TALL[kind] * RIG.jawanH) / RIG.toonH);
}
```

## Frames

**Good**

![the name reveal: his own headgear, a raised sword, a fierce face](../refs/frames/zorawar-v6-characters-good-0007.jpg)
the name reveal: his own headgear, a raised sword, a fierce face (zorawar-v6 at 7.4 s)

![two people who meet stand face to face on one ground line](../refs/frames/zorawar-v6-characters-good-0023.jpg)
two people who meet stand face to face on one ground line (zorawar-v6 at 23.5 s)

**Bad** (the frames the notes came from)

![a gap between the hat and the head on Napoleon](../refs/frames/zorawar-v5-characters-bad-0001.jpg)
a gap between the hat and the head on Napoleon (zorawar-v5 at 1.0 s; rule L10)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L09** Every figure follows the one height table (`FIG()`). A ruler is the same body size; only the headgear is taller. Background figures sharing a shot with a main character are scaled up.  
  _(enforced by: default; said in zorawar, 2026-12-05)_
- **L10** Headwear sits on the head: its lower edge is on the brow, with no gap to the skull.  
  _(enforced by: default, vision; said in zorawar-v6, 2026-12-05)_
- **L11** Both eyes are open except where history says otherwise. The hero is fierce at rest and angry in a fight.  
  _(enforced by: default, vision; said in all, 2026-12-05)_
- **L12** Faces are never covered by props or titles. Held things sit in the hands (both hands for a tray). A horn is at the mouth.  
  _(enforced by: default, vision; said in all, 2026-12-05)_
- **C01** Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange.  
  _(enforced by: vision; said in all, 2026-12-05)_
- **C02** A baby has a baby face, an old man looks old, and a long robe never reads as stilts: the hem ends above the feet.  
  _(enforced by: vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 2, 8, 17, 29; v8 images 4 and 7; Nalwa PROJECT notes; Zorawar v3 audit rows 1, 12, 13, 23; Lakshmana review (baby face, glowing eyes).
