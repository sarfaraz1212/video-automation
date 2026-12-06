# Soldiers and armies: density, ranks, stance, flags, outfits

For every new film that shows an army, a march, a charge or a defending garrison.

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
- Add near, middle and far groups so the army has depth. Do not leave a row of loose silhouettes in the near foreground with no ground contact; they read as floating pawns.

## 2. Upright when standing, lean only when moving
- A **standing** soldier is upright (0 degrees). Zorawar v3's court soldiers leaned because a walking lean or a rotated group was applied to standing ranks (Razz: "figures are tilted"). Lean only while walking or running, and only towards the direction of travel.
- **Walking and running:** one helper for everyone (`jog()`): legs +/-12-14 degrees, 6-8 px bob at half the step period, 6-8 degrees forward lean, the free arm swings against the legs. See `style\motion.md`.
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
- **Zorawar v4 open question:** whether the Khalsa flag goes with Zorawar's Dogra troops, and what Dogra and Sikh soldiers wore in 1834-1841 (turbans, coat colours, sashes, matchlocks, dhal and talwar, winter gear). Razz asked for it; the research is the Zorawar v4 task (`E:\coding\shorts-github\prompts\zorawar-singh\TASK-zorawar-v4.md` §D). Add the findings to this file when they exist.
- **Outfits follow research.** Dogra and Khalsa soldiers differ. Winter campaign gear (sheepskin, fur, wool) belongs only to a snow scene.
- The hero's special items stay with him: his men do not carry his plume, cloak or chainmail.

## 6. Push-back: an advancing army moves the other back
Razz, Zorawar v3 image 4: "when the army is advancing, show them moving the other army back." Check https://www.youtube.com/watch?v=1BVJzaXv3rk at 6:44 and 6:51 for how a line is knocked back (the study is part of Zorawar v4 §C and is not yet in a frame file).
- On **every board** where one side advances into another, the other side's blocks recoil on contact, give ground along the arrow, shrink or break. An arrow must never just arrive at a marker that does not move.
- On a **ground shot**, the attackers step forward and the defenders step back or stumble in a line, with a dust puff on contact.
- A planned `pushBack()` helper sits next to `clash()` and `squeeze()` in the war code (`process\reusable-code.md`).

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

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L07** Standing figures are upright (0°) when not moving; they lean only while walking or running.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L08** An army on the ground has: 3+ ranks reaching past both frame edges; back ranks smaller (depth); at least 40 figures in a march shot.  
  _(enforced by: default, check; said in zorawar-v4, 2026-12-05)_
- **L13** Feet are on the ground with contact shadows. Mist and fog never cover feet so that they look like floating.  
  _(enforced by: default, check; said in all, 2026-12-05)_
- **L14** Everyone who rides is on a horse, seated correctly. Animals are to scale with men at the same depth. No elephant sound.  
  _(enforced by: check, vision; said in akali, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 19, 25; v8 images 4, 6, 7; Zorawar v3 audit row 10; Zorawar v4 notes (images 1, 3, 4, 5, 6).
