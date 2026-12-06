# Weapons and held objects

For every new film. Razz on the earlier ones: "the sword looks trash", "shit canons", "is the sword reversed?", "the musket is broken at shoulder height".

## 1. Swords
- **The blade is widest near the guard and tapers to the point.** Zorawar v3 `plantedTalwar()` drew it widest at the snow (y -30) and narrowing to a point at y -420, right under the guard, so the blade was upside down. Razz: "is the sword reversed?" It was.
  - A talwar: a **curved blade** with an edge highlight, a disc pommel, a knuckle guard and a scabbard.
  - A sword stuck in the ground points **down**, buried point first.
  - When one sword is found wrong, **check every sword in the film** (hero, jawan weapons, close-ups).
- **A thin straight stick is not a sword.** Akali v7 "the sword looks trash": fixed with a proper curved talwar with edge, pommel, guard and scabbard, held by the hilt.
- **A relic is the sword alone** (Akali v9: remove the turban, keep the blue cloth and the talwar).
- A sword is gripped by the hilt in the hand, never hovering beside it. In the rig: `held()` / `heldFront()`, or an arm value with `'sword'` as the third item.

## 2. Cannons
- **A real cannon**: barrel, trunnions, carriage with wheels, a crew of 3-5 with rammers and linstocks. Barrel group `<id>-br` so it can recoil.
- **Fire correctly:** flash, smoke, recoil, then the sound. Never a silent flash (Akali v9 removed silent guns under a quiet speech).
- **A wall breaks after the shot, not before** (`buildings\castles.md`).
- **One cannon sound is enough:** no layered boom after it (Akali v7 note 21: "the first is ok"). No cannon sounds under a quiet, personal dialogue (Akali v8 3:56).
- A cannon that only one group could fire properly is told as "कहते हैं" (tradition).

## 3. Muskets, matchlocks, jezails
- Raised and aimed correctly, with a flash and smoke per shot; **one musket sound per flash** (seven shots means seven sounds).
- Show the **shooters only**. Never show the hero taking the bullets (Akali v8: "only show the shooter shooting the bullets, don't show Akali ji taking them").
- A musket stock burnt for warmth is shown over a raised knee, not broken at shoulder height.
- Powder flasks and match cords on the belts of period soldiers; matchlock for Dogra and Khalsa infantry in 1830s-40s; check the period.

## 4. Spears, lances, bows
- Spears do not tangle: climbers hold them one way, tips up, at one angle.
- A **spear in flight** then the cut is how a death by spear is shown (`story\respect.md`).
- **Bows (mythology):** arrows leave **in line with the bow**; re-aim before a new target (`aimTo()`); arrows never pass through the hero's face unless it is a hit on purpose; astras are sized to the bow.
- Divine arrows: drawn shaft, coloured head, fletching, glowing aura, energy rings, sparkles; gold for heroes, violet for rivals. Always show the hit: the arrow flies in and strikes.

## 5. Shields, armour, horns, trays, other props
- Shields and armour follow the period (`people\soldiers.md`).
- Hand-held props sit **in the hands**: a tribute tray in both hands (the Gyalpo's tray floated in v2), a long horn at the blower's mouth, a banner on a pole with the pole in the hand.
- A prop never hides what a character holds (the bow is in front of the chariot).

## 6. Checks
- [ ] Every blade tapers away from the guard; curved talwar; edge, pommel, guard.
- [ ] Planted swords point down.
- [ ] Every cannon has a crew, recoil and one sound; a wall falls after the shot.
- [ ] Every flash has a sound; every sound has a flash.
- [ ] Shooters shown, hero not hit; spear in flight, not impact.
- [ ] Props in hands, not floating.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `plantedTalwar`, `akaliTalwar`, `akaliCannon`, `nalwaCannon`, `khanda`

**Code** (`kit/settings.mjs:284-293`, zorawar-v6): a planted sword points down; the blade is widest under the guard and tapers to the point

<!-- src: kit/settings.mjs:284-293 -->
```js
export function plantedTalwar(x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})">
      <ellipse cx="6" cy="8" rx="190" ry="30" fill="rgba(60,80,120,0.32)"/>
      <g transform="rotate(-7)"><path d="M-17,-424 C-18,-300 -14,-130 4,-24 C30,-130 34,-300 22,-424 Z" fill="#e8edf4" class="ol"/><path d="M3,-408 C7,-300 8,-150 4,-52" fill="none" stroke="#9aa6b8" s …
        <rect x="-48" y="-446" width="104" height="22" rx="10" fill="#e0b040" class="ol"/><rect x="-10" y="-520" width="28" height="76" rx="10" fill="#6a3a1e" class="ol"/><path d="M-30,-512 Q4,-556 38 …
        <path d="M18,-430 C80,-400 76,-320 112,-286 L88,-282 C56,-320 54,-380 18,-406 Z" fill="#f0962a" class="ol" style="stroke-width:3"/></g>
      <g transform="translate(104,-76) rotate(18)"><circle r="104" fill="#1e1a1a" class="ol"/><circle r="84" fill="none" stroke="#c9a040" stroke-width="9"/>${[0, 1, 2, 3].map((i) => `<circle cx="${r1( …
      <path d="M-170,0 Q-90,-44 -10,-24 Q80,-6 150,-30 Q210,-34 240,12 Q40,44 -190,26 Z" fill="#f4f8fd"/>
    </g>`;
}
```

## Frames

**Good**

![a cannon with its crew, a flash at the muzzle and a recoil](../refs/frames/akali-v9-weapons-good-0244.jpg)
a cannon with its crew, a flash at the muzzle and a recoil (akali-v9 at 164.0 s)

**Bad** (the frames the notes came from)

![a sword drawn reversed](../refs/frames/zorawar-v3-weapons-bad-0216.jpg)
a sword drawn reversed (zorawar-v3 at 136.0 s; rule L17)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L17** Every blade is widest under the guard and tapers to the point. A planted sword points down. Talwars are curved.  
  _(enforced by: default, vision; said in zorawar-v4, 2026-12-05)_
- **C04** A cannon has a crew of at least two, a recoil on the shot and exactly one sound per shot; no silent flashes and no layered boom.  
  _(enforced by: check, vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 10, 12, 21; v8 images 4, 7, 9; Zorawar v3 audit rows 7, 21; Zorawar v4 image 7; Lakshmana STYLE-GUIDE §3.
