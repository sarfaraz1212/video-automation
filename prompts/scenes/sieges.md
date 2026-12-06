# Scene examples: Sieges and forts

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 18. siege board

**Shows:** the fort ringed; the days pass; the banner changes; a surrender, so no fire

**Source:** zorawar-v6, scene `baltistan`, film time 63.7-68.1 s.

**Served the line:** "फिर आई बाल्टिस्तान की बारी। सामने सिंधु नदी… और उसका पुल, दुश्मन तोड़ चुका था। पर ज़ोरावर के सैनिकों ने, पेड़ काटकर, उस जमा देने वाले पानी पर नया रास्ता बना लिय…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 63.7-68.1 | BOARD: across the river; Skardu on its crag is ringed; about fifteen days; the banner changes | - | fog |

**Blocks:** `banner`, `card`, `dayWheel`, `fog`, `formation`, `ground`, `hillFort`, `kw`, `label`, `labelIn`, `loss`, `northArrow`, `place`, `pushBack`, `ridge`, `ring`, `shot`, `unit`, `water`

**Code** (`kit/fixtures/zorawar/scenes.mjs:436-460`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:436-460 -->
```js
    // E — BOARD: across the river; Skardu on its crag is ringed; about fifteen days; the banner changes
    const fort = [540, 790];
    const ringPts = formation(7, 'ring', fort[0], fort[1] + 30, { r: 292, a0: 15, a1: 345, squash: 0.86 });
    const E = shot(S, 'E', tE, tF, { layers: [
      [1, `${ground(441, 'plateau')}${ridge(442, [[60, 590], [200, 540]], 1.2)}${ridge(443, [[880, 540], [1030, 620]], 1.2)}${ridge(444, [[120, 1260], [330, 1360]], 1.1)}
        ${water([[1400, 1430], [900, 1330], [540, 1265], [160, 1150], [-300, 1010]], 92)}
        <g transform="translate(${fort[0]},${fort[1]})"><path d="M-190,130 L-130,10 L-60,-36 L70,-40 L150,20 L200,130 Q0,170 -190,130 Z" fill="#7a6a5c" stroke="${OL}" stroke-width="6"/></g>
        ${hillFort(fort[0], fort[1] + 20, 0.34, { wall: '#c8b494', top: '#dcc8a8', rock: 'none' })}
        <path d="M${fort[0]},${fort[1] - 122} L${fort[0]},${fort[1] - 250}" stroke="${OL}" stroke-width="8"/>
        <g id="b-flagE"><path d="M${fort[0] + 4},${fort[1] - 250} l96,6 l0,62 l-96,6 Z" fill="#7a7a3a" stroke="${OL}" stroke-width="5"/></g>
        <g id="b-flagU"><path d="M${fort[0] + 4},${fort[1] - 252} L${fort[0] + 124},${fort[1] - 234} L${fort[0] + 94},${fort[1] - 212} L${fort[0] + 124},${fort[1] - 188} L${fort[0] + 4},${fort[1] - 17 …
        ${label('b-sk', fort[0], fort[1] + 222, 'स्कर्दू', 82)}
        ${ringPts.map(([x, y, r], i) => unit(`b-r${i}`, 'us', 'light', 540 + (i % 3 - 1) * 74, 1420 + Math.floor(i / 3) * 76, 0, 1.25)).join('')}
        ${unit('b-g1', 'balti', 'infantry', fort[0] - 8, fort[1] + 108, 0, 0.5)}
        ${dayWheel(S, 'b-day', 890, 1200, 15, w('क़रीब') - 0.05, r2(w('बाद') - w('क़रीब') + 0.25))}
        ${card('b-cdB2', 880, 600, 'balti')}${card('b-cdU3', 150, 1000, 'us')}${northArrow(120, 700)}`],
    ] });
    drift_(E, tE, tF);
    labelIn(S, 'b-sk', w('स्कर्दू'));
    ringPts.forEach(([x, y, r], i) => place(S, `b-r${i}`, r2(w('स्कर्दू') + 0.1 + i * 0.07), 0.75, [x, y, r + 90]));
    ringPts.forEach((_, i) => S.J(`tl.fromTo('#b-r${i}-sh', { x: -4 }, { x: 4, duration: 0.07, yoyo: true, repeat: 5, immediateRender: false }, ${r2(w('घेरा') + 0.55 + i * 0.03)});`));
    pushBack(S, ['b-g1'], [], r2(w('बाद') - 0.1), { dir: [0, -1], dist: 60, d: 0.9, loss: 0.4, silent: true });
    raise(S, 'b-flagU', w('क़िला', 2) + 0.12, 0.3, 90); fall(S, 'b-flagE', w('क़िला', 2), 0.25);
    fog(S, tE, 540, 1100, '#f0e8d8');
    kw(S, 'k5', w('घेरा'), r2(w('क़रीब') - w('घेरा') - 0.05), 'क़िला घेर लिया', { dark: true });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex18-siege-board-strip.jpg)

![frame 0105](../refs/frames/zorawar-v6-ex18-siege-board-0105.jpg)
![frame 0106](../refs/frames/zorawar-v6-ex18-siege-board-0106.jpg)

**Why it works**

- The ring closes round the crag on the spoken 'about fifteen days', and the banner changes to show who holds the fort.
- The outcome decides the picture: a surrender, so there is no fire and no ladders.
- The board stays under 8 seconds and is followed by a ground shot.

**Rules it satisfies:** **L06** Each battle's `outcome` decides the picture:; **L05** Arrows point where the blocks go, with the head on the last segment.; **L34** Only symbols that existed that year are shown:


## 30. cannon siege

**Shows:** a fort besieged by cannon: crews, recoil, one sound per shot, the wall breaking after the hit

**Source:** akali-v9, scene `wins`, film time 113.0-125.0 s. Also: wins K, the Akali gun (1361-1373, 162-165.5 s).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 113.0-125.0 | the siege: guns on both flanks fire in turn at the walls, defenders fire back, the camera eases in | [1.12, 540, 1000] to [1.0, 540, 1090] | scene cut |
| K | 162.0-165.5 | the Akali gun: the Akali ji stands beside the gun, a flash at the muzzle, then the wall cracks | - | wipe |

**Blocks:** `FIG`, `field`, `hit`, `sky`, `sun`, `tent`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1285-1296`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1285-1296 -->
```js
  // ---- A: the siege
  c.svg += `<g id="wins-a"><g id="wins-acam" transform="${camT(1, 540, 1060)}">${sky('sky', [[0, '#4a3440'], [0.5, '#c07c4c'], [0.65, '#e8b880'], [1, '#c89464']])}<circle cx="190" cy="720" r="230" fil …
    ${clouds('wins-acl', 5, 360, 700, 0.55)}${ART.mountains(1160, 90, '#a07458')}${ART.field(1170, '#b48a54', '#86623a')}
    ${defenders('wins-def', 985, [225, 320, 430, 545, 660, 775, 862], 0.22)}${ART.fort('wins-fa', 540, 1200, 0.8, { base: '#c4905a' })}
    ${[290, 520, 780].map((x, i) => flashM(`wins-wf${i}`, x, 950, 34) + puffM(`wins-wp${i}`, x, 945, 70)).join('')}
    ${ART.throng(-60, 1150, 1285, 2, 38, '#34222a')}${[150, 480, 930].map((x, i) => nishan(x, 1345, 0.34, `wins-an${i}`)).join('')}
    ${row('wins-ar', 6, 110, 172, 1440, FIG('sikh', 0.4), 'nihang', { item: 'spear' })}
    ${tent(80, 1500, 0.55)}${tent(1010, 1480, 0.5, '#e8f0f8')}
    ${shadow(250, 1632, 220)}${cannon('wins-kc1', 250, 1620, 0.78, false)}${shadow(850, 1802, 250)}${cannon('wins-kc2', 850, 1788, 0.9, true)}
    ${person('wins-g1', { x: 70, y: 1668, s: FIG('sikh', 0.76), pal: 'nihang', item: 'stick', pose: 'point' })}${person('wins-g2', { x: 1040, y: 1850, s: FIG('sikh', 0.88), pal: 'nihang', item: 'stick …
    ${ART.balls(520, 1790, 0.85)}${flashM('wins-kf1', 445, 1483, 80)}${flashM('wins-kf2', 659, 1630, 90)}${puffM('wins-kp1', 460, 1480, 120)}${puffM('wins-kp2', 645, 1626, 140)}
    ${[0, 1, 2].map((i) => puffM(`wins-hit${i}`, 340 + i * 200, 1080, 110, 'dust')).join('')}</g></g>`;
```

**Frames:**

![strip](../refs/frames/akali-v9-ex30-cannon-siege-strip.jpg)

![frame 0157](../refs/frames/akali-v9-ex30-cannon-siege-0157.jpg)
![frame 0244](../refs/frames/akali-v9-ex30-cannon-siege-0244.jpg)

**Why it works**

- Each gun has a crew, recoils on its shot and fires with one cue, so every flash is heard once.
- The wall stays whole until a shot lands; after the hit a dust puff and a stone sound mark the cause, then the wall breaks.
- Guns, tents, flags and a thronged army give a deep ground; the camera drifts in.

**Rules it satisfies:** **C04** A cannon has a crew of at least two, a recoil on the shot and exactly one sound per shot;; **L36** Every visible action has a sound, and every sound has an action.; **L20** A wall is intact until the shot that breaks it, breaks after its cause, and has a sound.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 32. time passes

**Shows:** sickness in the camp; months pass and the fort still stands

**Source:** akali-v9, scene `wins`, film time 129.5-134.5 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 129.5-132.0 | sick camp: a fire, flies, a man laid out and a soldier who points; the camp is quiet | [1.02, 540, 1160] to [1.14, 520, 1220] | wipe |
| D | 132.0-134.5 | months pass: a sun-and-moon wheel turns over the standing fort while the title says it did not fall | [1.0, 540, 1050] to [1.13, 540, 1010] | cut |

**Blocks:** `FIG`, `field`, `sky`, `stars`, `sun`, `tent`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1313-1332`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1313-1332 -->
```js
  // ---- C: the sickness in the camp
  const flies = (id) => `<g id="${id}">${[...Array(12)].map((_, i) => `<g transform="translate(${120 + i * 78},${1440 + (i % 5) * 80})"><g class="wfl" transform="rotate(0)"><circle cx="${14 + (i % 3) …
  c.svg += `<g id="wins-c" opacity="0"><g id="wins-ccam" transform="${camT(1, 540, 1150)}">${sky('skyc', [[0, '#5c6c66'], [0.55, '#a8b090'], [1, '#c4bc8c']])}${clouds('wins-ccl', 4, 360, 760, 0.5)}
    ${ART.field(1160, '#a89262', '#7e6a42')}${[60, 280, 520, 760, 990].map((x, i) => tent(x, 1240 + (i % 2) * 14, 0.5, i % 2 ? '#d8d4c0' : '#e8e0cc')).join('')}
    ${tent(180, 1470, 1.05, '#e4dcc4')}${tent(900, 1450, 1.1, '#d8d4c0')}
    ${cot(430, 1410, 0.62)}${cot(670, 1420, 0.62)}
    ${person('wins-att2', { x: 560, y: 1520, s: FIG('sikh', 0.56), pal: 'nihang', item: 'none', pose: 'rest' })}
    ${cot(270, 1660, 0.95)}${cot(840, 1690, 1.0)}
    ${person('wins-att', { x: 560, y: 1790, s: FIG('sikh', 0.86), pal: 'sardar', item: 'none', pose: 'point', flip: true })}${brass(462, 1520, 'lota', 0.62, 1)}
    <g transform="translate(120,1860)"><path d="M-70,0 L70,0 M-50,-16 L50,16 M-50,16 L50,-16" stroke="#4a2a14" stroke-width="16" stroke-linecap="round"/><g id="wins-fire" class="x" transform="scale(1, …
    ${cot(620, 1960, 1.2)}${flies('wins-fly')}<rect x="-400" y="-300" width="1880" height="2600" fill="#8a9a40" opacity="0.12"/></g></g>`;
  // ---- D: months pass, the fort still stands
  c.svg += `<g id="wins-d" opacity="0"><g id="wins-dcam" transform="${camT(1, 540, 1050)}">${sky('skyd', [[0, '#6c9cc8'], [0.55, '#e8d0a0'], [0.66, '#e8c890'], [1, '#c89c68']])}
    <g id="wins-dn" opacity="0">${sky('skyn', [[0, '#0a0e28'], [0.6, '#283058'], [1, '#1c1c34']])}${stars(50, 900)}</g>
    <g id="wins-wheel" transform="rotate(0,540,1500)"><circle cx="540" cy="520" r="150" fill="${u('sun')}"/><circle cx="540" cy="520" r="60" fill="#fff2c0"/><circle cx="540" cy="2480" r="56" fill="#ee …
    ${clouds('wins-dcl', 5, 380, 760, 0.65)}${ART.mountains(1160, 90, '#9a7a68')}${ART.field(1170, '#b48a54', '#86623a')}
    ${defenders('wins-def2', 928, [210, 340, 470, 610, 740, 880], 0.26)}${ART.fort('wins-fd', 540, 1190, 0.94, { base: '#c4905a' })}
    ${ART.throng(-60, 1150, 1290, 2, 38, '#34222a')}${tent(150, 1500, 0.8)}${tent(470, 1470, 0.7, '#e8f0f8')}${tent(920, 1520, 0.9)}
    ${nishan(720, 1620, 0.6, 'wins-dn1')}${row('wins-dr', 3, 150, 190, 1760, FIG('sikh', 0.74), 'nihang', { item: 'spear' })}
    <rect id="wins-dsh" x="-400" y="880" width="1880" height="1500" fill="#101430" opacity="0"/></g></g>`;
```

**Frames:**

![strip](../refs/frames/akali-v9-ex32-time-passes-strip.jpg)

![frame 0210](../refs/frames/akali-v9-ex32-time-passes-0210.jpg)
![frame 0213](../refs/frames/akali-v9-ex32-time-passes-0213.jpg)

**Why it works**

- A wheel of sun and moon turns over the fort, so time passing is drawn, not just said.
- Sickness is shown by the camp fire, flies and a lying man, again without a wound.
- The fort stays the same on every turn, so 'it did not fall' is felt.

**Rules it satisfies:** **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **L38** Per 10 s:; **L33** Death is non-graphic:


## 36. fort fateh

**Shows:** the fort is taken; the flag goes up

**Source:** akali-v9, scene `wins`, film time 169.8-172.4 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| M | 169.8-172.4 | the fort is taken: the Nishan Sahib goes up over the broken wall, leaves blow, the ranks raise their swords | - | cut |

**Blocks:** `FIG`, `field`, `sky`, `sun`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1384-1392`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1384-1392 -->
```js
  // ---- M: Multan fateh
  c.svg += `<g id="wins-m" opacity="0"><g id="wins-mcam" transform="${camT(1, 540, 1000)}">${sky('skym', [[0, '#35509a'], [0.5, '#f0a860'], [1, '#f8d494']])}<circle cx="540" cy="900" r="620" fill="${u …
    ${clouds('wins-mcl', 5, 340, 640, 0.6)}${ART.field(1260, '#a87c48', '#7a562e')}${ART.fort('wins-fm', 320, 1300, 1.04, { base: '#c4905a' })}
    <g id="wins-nsr">${nishan(518, 1252, 0.88, 'wins-ns2')}</g>
    ${ART.throng(-60, 1150, 1360, 2, 40, '#2a1c2a')}
    ${row('wins-ch1', 6, 80, 186, 1560, FIG('sikh', 0.52), 'nihang', { pose: 'swordUp' })}
    ${row('wins-ch2', 4, 120, 280, 1810, FIG('sikh', 0.74), 'nihang', { pose: 'swordUp' })}
    ${petals('wins-mpt', 40, 0, 1080, -600, 200)}</g></g>`;

```

**Frames:**

![strip](../refs/frames/akali-v9-ex36-fort-fateh-strip.jpg)

![frame 0250](../refs/frames/akali-v9-ex36-fort-fateh-0250.jpg)
![frame 0251](../refs/frames/akali-v9-ex36-fort-fateh-0251.jpg)

**Why it works**

- The flag goes up over the taken wall in the light of dawn, so the title is shown before it is read.
- This film spells the title फ़तह; since Razz's note every film writes and speaks फ़तेह (L31).
- The ranks raise their swords together on the word.

**Rules it satisfies:** **L31** Every "victory" in a Sikh or conquest sense is written फ़तेह on screen and in the script.; **L34** Only symbols that existed that year are shown:; **L21** Every flag, pole and prop is fully inside 0–1080 × 0–1920 on every sampled frame, unless it is tagged `cut-ok` (big g...


## 47. fort under siege

**Shows:** an army surrounds a small fort; the hero rides to its relief

**Source:** nalwa-v5, scene `siege`, film time 125.0-139.0 s. Also: section 8 SIEGE (2010-2122).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 124.9-129.0 | Akbar Khan in close-up, drawing his sword | punch-in | scene cut |
| B | 129.0-131.5 | the siege, wide: the army rings the fort, flags of both sides | - | cut |
| C | 131.5-134.5 | the rampart: Mahan Singh and a handful of men hold the wall | - | cut |
| D | 134.5-139.3 | the charge: a follow-cam, the world scrolls past Nalwa as he rides to the relief | follow-cam | cut |

**Blocks:** `cam`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:2010-2034`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:2010-2034 -->
```js
// ======================= 8. SIEGE 1837: Akbar Khan's army surrounds Jamrud; a few hundred inside; Nalwa rides to the rescue =======================
{
  const pre = 's';
  const T0 = OFF.siege;
  const NIGHT = ['#1a0e2a', '#4a1a3a', '#a0402a', '#d8703a'];
  // A: Akbar Khan close-up, drawing his sword
  const AK = { X: 540, Y: 1990, s: 1.95, flip: true, arms: { R: [-30, 20, 'sword'], L: [14, -10] }, ex: { e: 'O', m: 'N' } };
  // B: the siege, wide
  const FX = 540, FY = 1420, FK = 0.5;
  let rows = '';
  const R = rng(3001);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    rows += sipahi(`s-l${r}${c}`, 30 + c * 85 + r * 30, 1560 + r * 120, 0.5 + r * 0.12, false, 'a', (r + c) % 2 ? 'jezail' : 'sword');
    rows += sipahi(`s-r${r}${c}`, 1050 - c * 85 - r * 30, 1560 + r * 120, 0.5 + r * 0.12, true, 'a', (r + c) % 2 ? 'sword' : 'jezail');
  }
  let farRow = '';
  for (let i = 0; i < 10; i++) farRow += sipahi(`s-fr${i}`, 360 + i * 38 + (R() - 0.5) * 10, 1240 + (i % 2) * 14, 0.22, i % 2 === 0, 'a', 'jezail');
  const cL = [190, 1530, 0.45], cR = [890, 1530, 0.45, true];
  const hits = [[400, 1290], [690, 1270], [470, 1220], [610, 1300]];
  // C: the rampart: Mahan Singh and a handful of men
  const MS = { X: 540, Y: 1700, s: 0.95, ex: { e: 'O', m: 'N' } };
  // D: the charge (follow-cam: the world scrolls past Nalwa)
  const ND = { X: 540, Y: 1700, s: 0.44, hk: 1.1, arms: swordHigh(), ex: { e: 'O', m: 'O' } };
  const RID = [];
  let rowF = '', rowM = '', rowN = '', tufts = '';
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex47-fort-under-siege-strip.jpg)

![frame 0210](../refs/frames/nalwa-v5-ex47-fort-under-siege-0210.jpg)
![frame 0216](../refs/frames/nalwa-v5-ex47-fort-under-siege-0216.jpg)

**Why it works**

- The enemy chief is given a face and a flag, drawn with the same care as the hero's side.
- The ring, then the handful on the rampart: the danger and the numbers are shown before the relief is told.
- The charge is a follow-cam with the world scrolling past, so help is felt as it comes.

**Rules it satisfies:** **L06** Each battle's `outcome` decides the picture:; **L05** Arrows point where the blocks go, with the head on the last segment.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **C10** On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside...


Seen in: akali-v9, nalwa-v5, zorawar-v6.
