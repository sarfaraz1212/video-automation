# Scene examples: Places and props

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 6. crane to the fort

**Shows:** a crane up from the river to a regional fort on its hill, 5 depth layers

**Source:** zorawar-v6, scene `wazir`, film time 18.6-20.3 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| D | 18.6-20.3 | crane up from the Chenab to Reasi fort on its hill (v6, note 3: Bhimgarh-style Dogra fort, dawn sky with clouds and a low sun, | - | whip |

**Blocks:** `glints`, `kw`, `reasi`, `sfx`, `shot`, `sky`, `sun`, `truck`, `truckSet`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:174-185`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:174-185 -->
```js
    // D — crane up from the Chenab to Reasi fort on its hill (v6, note 3: Bhimgarh-style Dogra fort, dawn sky with clouds and a low sun,
    // the Pir Panjal in haze, wooded hills, the fort hill with terraces, a zigzag path, houses at its foot, the Chenab with glints, birds)
    const RS = reasi('w-rs'), dD = r2(tE - tD);
    const D = shot(S, 'D', tD, tE, { layers: RS.layers });
    truckSet(D, 0, 380); truck(D, tD, dD, 0, -380, 'power2.out');
    S.J(`wave('#${RS.ids.flag}', ${tD}, ${dD}, 6);
      ${RS.ids.flaps.map((id, i) => `tl.fromTo('#${id}', { scaleY: 1 }, { scaleY: 0.25, duration: 0.22, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(dD / 0.22) + 1}, svgOrigin: '0 0', immediate …
      move('#${RS.ids.birds}', ${tD}, ${dD}, { x: 0 }, { x: 150 }, 'none'); move('#${RS.ids.clouds}', ${tD}, ${dD}, { x: 0 }, { x: 36 }, 'none');
      tl.fromTo('#${RS.ids.glints}', { opacity: 1 }, { opacity: 0.55, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(dD / 0.4) + 1}, immediateRender: false }, ${tD});`);
    whip(S, tD, C, D, 'y', -1);
    kw(S, 'k3', w('रियासी'), r2(tE - w('रियासी')), 'रियासी का क़िला', { dark: true });
    sfx(S, 'whoosh', tD - 0.05, 0.3);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex06-crane-to-fort-strip.jpg)

![frame 0019](../refs/frames/zorawar-v6-ex06-crane-to-fort-0019.jpg)
![frame 0019](../refs/frames/zorawar-v6-ex06-crane-to-fort-0019.jpg)

**Why it works**

- The camera cranes up from the river past terraces and houses to the fort, so depth is felt, not told.
- The fort is a Dogra fort of dressed stone with round burjs and kangura, standing on terraces with a footing, not a flat line.
- Dawn sky, clouds, hazy ranges, birds and water glints give five layers and life.

**Rules it satisfies:** **L15** Every building stands on its ground at every x of its base:; **L16** A named place is drawn in its regional type, from a reference.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 9. fort in its valley

**Shows:** the valley and its fort; the men raise their weapons

**Source:** zorawar-v6, scene `wazir`, film time 24.5-27.1 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| G | 24.5-27.1 | Kishtwar: the valley and fort; the Wazir, his men raise their weapons | - | whip |

**Blocks:** `P`, `deodar`, `dograHill`, `field`, `glow`, `sfx`, `shot`, `sky`, `title`, `truck`, `truckSet`, `weather`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:208-222`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:208-222 -->
```js
    // G — Kishtwar: the valley and fort; the Wazir, his men raise their weapons
    const tv = w('वज़ीर');
    const G = shot(S, 'G', tG, S.dur, { layers: [
      [0, himal('w-G', { sky: ['#1a3a7a', '#5a8ad0', '#f0d098'] })],
      [0.35, `${range1(81, 1150, { hMin: 300, hMax: 640 })}${dograHill(770, 1190, 0.34, { flag: 'w-kfl' })}`],
      [0.7, `${field(82, 1350, '#3e6a44', { amp: 40 })}${[-400, -200, 60, 980, 1200, 1400].map((x, i) => deodar(x, 1420 + (i % 2) * 30, 0.9 + (i % 3) * 0.1)).join('')}`],
      [1, `${field(83, 1560, '#5a7a4a', { amp: 20 })}${ranks('w-m', [[1590, 0.82, -90, 4, 132], [1690, 0.98, -40, 3, 150]], 'dogra', (i) => (i % 2 ? 'spear' : 'sword'), false, {}, 7)}${ranks('w-n', [[ …
    ] });
    truckSet(G, 0, 480); truck(G, tG, 0.75, 0, -480, 'power2.out'); truck(G, r2(tG + 0.75), r2(S.dur - tG - 0.75), 0, -34, 'none');
    S.J(`cloak('#w-Z2', ${tG}, ${r2(S.dur - tG)}, 5); wave('#w-kfl', ${tG}, ${r2(S.dur - tG)}, 6); cheer('#w-G', ${tv}, 0.6); swing('#w-Z2', ${r2(tv - 0.1)}, 0, -138, 0.35, 'back.out(1.4)'); brow('#w- …
    whip(S, tG, F, G, 'y', -1);
    title(S, 't2', w('किश्तवाड़'), r2(S.dur - w('किश्तवाड़')), 'किश्तवाड़ के वज़ीर', { top: 320, size: 100, hold: true });
    sfx(S, 'yell', tv, 0.18, { from: 2.6, len: 1.5, fout: 0.5 }); sfx(S, 'impact', w('किश्तवाड़'), 0.4);
    weather.gold(S, { t0: tG });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex09-fort-in-valley-strip.jpg)

![frame 0025](../refs/frames/zorawar-v6-ex09-fort-in-valley-0025.jpg)
![frame 0026](../refs/frames/zorawar-v6-ex09-fort-in-valley-0026.jpg)

**Why it works**

- The fort stands in its own valley with a footing at every x of its base and a regional look (Kishtwar, not a generic castle).
- The men in front raise their weapons together on the spoken word.
- Ridges, haze and birds give depth behind the fort.

**Rules it satisfies:** **L15** Every building stands on its ground at every x of its base:; **L16** A named place is drawn in its regional type, from a reference.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 15. night revolt

**Shows:** torches along a wall at night

**Source:** zorawar-v6, scene `ladakh`, film time 44.9-46.0 s.

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| F | 44.9-46.0 | revolt: torches along the wall at night | - | gust |

**Blocks:** `cam`, `gust`, `horn`, `moon`, `peaks`, `sfx`, `shot`, `sky`, `snow`, `stars`, `title`

**Code** (`kit/fixtures/zorawar/scenes.mjs:310-321`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:310-321 -->
```js
    // F — revolt: torches along the wall at night
    const torches = ranks('l-t', [[1500, 0.6, 40, 8, 138], [1640, 0.76, -20, 7, 176]], 'ladakhi', 'torch', (i) => i % 2 === 1, { poseL: 20 }, 9);
    const F = shot(S, 'F', tF, tG, { layers: [
      [0, `${sky('l-skyF', ['#040a1e', '#14204a', '#3a3460'])}${stars(90, 21, 900)}${moon(820, 620, 54)}`],
      [0.4, `${peaks(121, 1200, { rock: '#1e2640', shade: '#141a30', snow: '#8a9ac0', snowS: '#6a7aa0', hMin: 300, hMax: 560 })}`],
      [1, `<rect x="-900" y="1420" width="2900" height="1200" fill="#3a3044"/><path d="M-900,1420 L2000,1420" stroke="#1a1424" stroke-width="10"/>${[...Array(30)].map((_, i) => `<rect x="${-900 + i * …
    ] });
    cam(F, tF, r2(tG - tF), [1.14, 540, 1300], 'power1.out');
    S.J(`flick('#l-F', ${tF}, ${r2(tG - tF)}); arms('#l-F', ${r2(tF + 0.15)}, 0, -16, 0.3, 'sine.inOut'); arms('#l-F', ${r2(tF + 0.5)}, -16, 6, 0.3, 'sine.inOut');`);
    gust(S, tF);
    title(S, 't1', w('बग़ावत'), r2(tG - w('बग़ावत')), 'बग़ावत!', { top: 330, size: 130, sweep: 0.22 });
    sfx(S, 'horn', tF, 0.2, { len: 1.2, fout: 0.4 }); sfx(S, 'fireBed', tF, 0.35, { len: r2(tG - tF), fout: 0.3 }); sfx(S, 'yell', tF + 0.05, 0.18, { from: 2.6, len: 0.9, fout: 0.3 });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex15-night-revolt-strip.jpg)

![frame 0045](../refs/frames/zorawar-v6-ex15-night-revolt-0045.jpg)
![frame 0045](../refs/frames/zorawar-v6-ex15-night-revolt-0045.jpg)

**Why it works**

- Night has a real sky: stars and a low moon over a wall, not a dark rectangle.
- Torches flicker in a row along the wall and sparks rise, so the light is the story.
- One sound bed and one flare keep a 1-second shot alive.

**Rules it satisfies:** **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **L36** Every visible action has a sound, and every sound has an action.


## 27. today

**Shows:** the place today (the tricolour over Leh) and the modern namesake (a light tank)

**Source:** zorawar-v6, scene `legacy`, film time 160.2-166.2 s.

**Served the line:** "पर कहानी यहाँ ख़त्म नहीं हुई। अगले ही साल, डोगरा फ़ौज ने पलटवार किया, चुशूल में जीत हासिल की… और फिर संधि हुई। ज़ोरावर का जीता हुआ लद्दाख़, हाथ से नहीं गया। आज …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 160.2-162.3 | Ladakh today: the tricolour over Leh | - | flagWipe |
| F | 162.3-166.2 | the light tank named Zorawar on a Ladakh plain | - | fog |

**Blocks:** `contactShadow`, `flagWipe`, `kw`, `leh`, `prayerFlags`, `sfx`, `shot`, `sky`, `sun`, `tiranga`, `truck`

**Code** (`kit/fixtures/zorawar/scenes.mjs:952-961`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:952-961 -->
```js
    // E — Ladakh today: the tricolour over Leh
    const E = shot(S, 'E', tE, tF, { layers: [
      [0.5, leh('g-lh2', { sky: ['#0a4ab0', '#3a8ae8', '#c8e6fa'], sun: [250, 700] })],
      [1.2, `${tiranga('g-tg', 670, 1850, 1.4, 593)}${contactShadow(670, 1852, 150)}<path d="M590,1852 Q670,1816 750,1852 Z" fill="#9a8a68" class="ol" style="stroke-width:3"/>${prayerFlags('g-pf2', [- …
    ] });
    truck(E, tE, r2(tF - tE), -60, -30, 'none');
    S.J(`wave('#g-tg-flag', ${tE}, ${r2(tF - tE)}, 5, 0.6); flutter('#g-E', ${tE}, ${r2(tF - tE)}, 14);`);
    flagWipe(S, tE, D, E);
    kw(S, 'k6', w('आज'), r2(tF - w('आज')), 'आज · भारत का लद्दाख़');
    sfx(S, 'whoosh', tE, 0.3);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex27-today-strip.jpg)

![frame 0242](../refs/frames/zorawar-v6-ex27-today-0242.jpg)
![frame 0244](../refs/frames/zorawar-v6-ex27-today-0244.jpg)

**Why it works**

- The place today is shown by its flag over its town; the modern namesake by a tank that reads as a tank.
- Real parts are present: sloped hull, skirts, turret, gun with muzzle brake, road wheels.
- A change of light and flags tells 'today' without any caption.

**Rules it satisfies:** **L18** A modern prop reads as the real thing:; **L28** The person or thing a line names is shown while it is said.


## 42. the gateway

**Shows:** a thousand years of invasions through one gate, then the gate is locked

**Source:** nalwa-v5, scene `khyber`, film time 11.0-30.0 s. Also: section 2 KHYBER (1481-1562).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| pass | 10.6-14.0 | the Khyber pass seen from its mouth: an empty road between walls of rock | - | scene cut |
| invaders | 14.0-23.0 | dusk silhouettes of Mahmud 1001, Babur 1526, Nadir 1739 and Abdali 1761 ride through one after another, each dated | - | dissolve |
| hero | 23.0-27.5 | the Sikh general walks up the road between the walls, sword raised | push-in | dissolve |
| lock | 27.5-30.0 | a padlock locks the gate; he stands before it with the Nishan Sahibs behind him | - | cut |

**Blocks:** `sawar`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1481-1505`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1481-1505 -->
```js
// ======================= 2. KHYBER: a thousand years of invasions through one gate — then a Sikh general locks it =======================
{
  const pre = 'k';
  const T0 = OFF.khyber;
  // an invading host, drawn as a dusk silhouette, centred on 0,0 (front row on y=0)
  const host = (i) => {
    const R = rng(900 + i);
    let s = '';
    for (let r = 2; r >= 0; r--) for (let c = 0; c < 6 - r; c++) {
      const x = -520 + (c + 0.5) * (1040 / (6 - r)) + (R() - 0.5) * 40, y = -r * 70;
      s += r === 0 ? sawar(`k-w${i}-${r}-${c}`, x, y, 0.75, R() < 0.3, 'a', 'lance') : sipahi(`k-w${i}-${r}-${c}`, x, y, 0.6 - r * 0.05, R() < 0.5, 'a', 'lance');
    }
    s += bannerA(`k-wb${i}`, -300, -150, 0.8, false, '#3a2030') + bannerA(`k-wc${i}`, 320, -150, 0.8, true, '#3a2030');
    return `<g id="k-w${i}" opacity="0" transform="translate(540,1230) scale(0.18)"><ellipse cx="0" cy="-60" rx="700" ry="160" fill="url(#dustG)" opacity="0.8"/><g filter="url(#k-sil)">${s}</g></g>`;
  };
  const N = { X: 400, Y: 1660, s: 0.62, arms: swordUp(), ex: { e: 'G', m: 'N' } };
  const door = (side) => {
    const x0 = side < 0 ? -490 : 0;
    let planks = '';
    for (let i = 0; i < 7; i++) planks += `<rect x="${x0 + i * 70}" y="0" width="70" height="900" fill="${i % 2 ? '#7a4a24' : '#6a3e1e'}"/>`;
    return `<g id="k-door${side < 0 ? 'L' : 'R'}"><g transform="translate(540,760)">${planks}
        <rect x="${x0}" y="0" width="490" height="900" fill="none" class="ol"/>
        ${[160, 450, 740].map((y) => `<rect x="${x0}" y="${y}" width="490" height="26" fill="#3a3a44" class="ol" style="stroke-width:3"/>${[0.15, 0.4, 0.65, 0.9].map((f) => `<circle cx="${r1(side * 49 …
      </g></g>`;
  };
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex42-the-gateway-strip.jpg)

![frame 0017](../refs/frames/nalwa-v5-ex42-the-gateway-0017.jpg)
![frame 0028](../refs/frames/nalwa-v5-ex42-the-gateway-0028.jpg)

**Why it works**

- One road and one gorge carry a thousand years: each invader rides the same road, dated on screen.
- The hero walks up the same road, so the answer to the history is in the same picture.
- The lock closing is the turn: a single object says the gate is shut.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **T01** Every seam uses a transition from prompts/style/transitions.md (whip-pan hit, snow gust, prayer-flag wipe, fog, crane...


## 46. a fort rises

**Shows:** a time-lapse: walls rise, the flag goes up, the gate shuts

**Source:** nalwa-v5, scene `fort`, film time 113.0-124.0 s. Also: section 7 JAMRUD (1955-2009).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| time-lapse | 112.7-124.9 | at the mouth of the pass the fort rises course by course: a plinth, the walls, the towers, the flag on the keep, then the gate closes | - | cut |

**Blocks:** `cam`, `fortJamrud`, `kw`, `moon`, `shake`, `sky`, `stars`, `sun`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1955-1979`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1955-1979 -->
```js
// ======================= 7. JAMRUD FORT: time-lapse, the walls rise; the flag goes up; the gate shuts =======================
{
  const pre = 'f';
  const T0 = OFF.fort;
  const FX = 540, FY = 1580, FK = 0.82;
  const steps = 12, top = FY - 560 * FK - 40;
  const [dS, dJ] = dust(pre, 5, 91, 9.5, 1350, 1800);
  const svg = `
      <g id="f-shake"><g id="f-cam">
        ${khyberBg('f', { sun: false, sky: ['#3a6ab0', '#7aa8d8', '#e8c890', '#f0d8a8'] })}
        <g id="f-stars" opacity="0">${stars(60, 93, 900)}</g>
        <circle id="f-sun" cx="0" cy="0" r="70" fill="#fff4c0" opacity="0"/><circle id="f-sunG" cx="0" cy="0" r="180" fill="url(#sunG)" opacity="0"/>
        <g id="f-moon" opacity="0">${moon('f-mn', 0, 0, 50)}</g>
        <rect id="f-night" x="-300" y="-300" width="1680" height="2520" fill="#0c0c34" opacity="0"/>
        <g transform="translate(0,0)"><g id="f-nsW">${nishan('f-ns', FX, FY - 560 * FK + 8, 0.62)}</g></g>
        <clipPath id="f-clip"><rect id="f-clipr" x="-300" y="${FY + 4}" width="1680" height="0"/></clipPath>
        <g clip-path="url(#f-clip)">${fortJamrud('f-fort', FX, FY, FK)}</g>
        ${smoke('f-dust', FX, FY - 60, 1.6, 6, 95, 'dustG')}
        ${dS}
      </g></g>
      ${vignette()}
      <rect id="f-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('f-k1', 0.4, 2.8, 'जमरूद का क़िला');
  let js = `
      ${dJ}
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex46-a-fort-rises-strip.jpg)

![frame 0156](../refs/frames/nalwa-v5-ex46-a-fort-rises-0156.jpg)
![frame 0202](../refs/frames/nalwa-v5-ex46-a-fort-rises-0202.jpg)

**Why it works**

- The fort is built in front of the viewer: plinth, walls, towers, flag, gate, so its weight is felt.
- It stands on the road in the gorge with a footing at its base, not a flat line.
- Two days and two nights pass: the sun arcs, then the moon, so time passing is shown.

**Rules it satisfies:** **L15** Every building stands on its ground at every x of its base:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


Seen in: nalwa-v5, zorawar-v6.
