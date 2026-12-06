# Scene examples: Legacy and endings

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 20. victory title

**Shows:** the victory line over the taken place (फ़तेह)

**Source:** zorawar-v6, scene `tibet`, film time 90.3-93.0 s.

**Served the line:** "अठारह सौ इकतालीस। अब निशाना था… तिब्बत! क़रीब चार हज़ार सैनिक… डोगरा, लद्दाख़ी और बाल्टी, तीन टुकड़ियों में आगे बढ़े। रुदोक… गारतोक… मानसरोवर और कैलाश की धरती। …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 90.3-93.0 | तिब्बत… फ़तह! | - | flagWipe |

**Blocks:** `P`, `cam`, `flagWipe`, `kailash`, `pennant`, `sfx`, `shot`, `sky`, `sun`, `title`, `weather`

**Code** (`kit/fixtures/zorawar/scenes.mjs:574-589`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:574-589 -->
```js
    // E — तिब्बत… फ़तह!
    const E = shot(S, 'E', tE, S.dur, { layers: [
      [0, `${sky('t-skyE', ['#2a2a6a', '#c87a5a', '#f8d898'])}${sun(250, 980, 100)}`],
      [0.4, `${range2(193, 1250, { rock: '#9a7a7a', shade: '#7a5c5c' })}${kailash(880, 1530, 0.58)}`],
      [1, `<path d="M-900,1520 L2000,1520 L2000,2600 L-900,2600 Z" fill="#c9ad82" class="ol"/><path d="M-900,1520 L2000,1520 L2000,1568 L-900,1568 Z" fill="#7a2a22"/>${pennant('t-pf', 800, 1520, 1.05) …
    ] });
    cam(E, tE, r2(S.dur - tE), [1.1, 540, 1180], 'none');
    const tf = w('फ़तह');
    S.J(`wave('#t-pf-flag', ${tE}, ${r2(S.dur - tE)}, 7); swing('#t-Z2', ${r2(tf - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); face('#t-Z2', ${tf}, 'O', 'O'); brow('#t-Z2', ${tf}, 15, 0.2); cheer('#t-E', …
    flagWipe(S, tE, D, E);
    title(S, 't2', w('तिब्बत', 2), r2(S.dur - w('तिब्बत', 2)), 'तिब्बत… फ़तेह!', { top: 320, size: 120, sweep: 0.3, hold: true });
    sfx(S, 'yell', tf, 0.24, { from: 2.6, len: 1.5, fout: 0.5 }); sfx(S, 'impact', tf, 0.5);
    weather.flags(S, { t1: tB + 0.1 });
    weather.light(S, { t0: tB, t1: tC + 0.1, wind: 120 });
    weather.light(S, { t0: tD });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex20-victory-title-strip.jpg)

![frame 0131](../refs/frames/zorawar-v6-ex20-victory-title-0131.jpg)
![frame 0132](../refs/frames/zorawar-v6-ex20-victory-title-0132.jpg)

**Why it works**

- The victory word is written फ़तेह, the way Razz says it, and spoken with his own take.
- The title sits in the safe zone over the taken fort, not over a face or a flag.
- It holds long enough to read: 0.5 s plus 0.3 s a word.

**Rules it satisfies:** **L31** Every "victory" in a Sikh or conquest sense is written फ़तेह on screen and in the script.; **L24** Nothing important above y 170 or below y 1330, nor in the right rail.; **L25** Each text holds ≥0.5 s + 0.3 s per word.


## 28. sunrise title

**Shows:** sunrise; the hero on a ridge; the epithet becomes the name

**Source:** zorawar-v6, scene `legacy`, film time 166.2-171.5 s.

**Served the line:** "पर कहानी यहाँ ख़त्म नहीं हुई। अगले ही साल, डोगरा फ़ौज ने पलटवार किया, चुशूल में जीत हासिल की… और फिर संधि हुई। ज़ोरावर का जीता हुआ लद्दाख़, हाथ से नहीं गया। आज …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| G | 166.2-171.5 | sunrise above Leh; the general on the ridge: भारत का नेपोलियन → जनरल ज़ोरावर सिंह | - | whip |

**Blocks:** `P`, `cam`, `leh`, `pennant`, `pop`, `rays`, `ridge`, `sfx`, `shot`, `sky`, `snow`, `sun`, `title`, `truck`, `truckSet`, `weather`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:976-995`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:976-995 -->
```js
    // G — sunrise above Leh; the general on the ridge: भारत का नेपोलियन → जनरल ज़ोरावर सिंह
    const na = w('भारत', 3), je = w('जनरल');
    const G = shot(S, 'G', tG, S.dur, { layers: [
      [0, `${sky('g-skyG', ['#2a1a4a', '#c8604a', '#f8b060', '#fff0c0'])}<g id="g-sun">${rays('g-ray', 300, 1120, 30, 1800, '#fff4d0', 0.15)}<circle cx="300" cy="1120" r="420" fill="url(#sunG)"/><circ …
      [0.35, `${range2(311, 1330, { rock: '#6a4a5a', shade: '#523a48', snow: '#ffe8d0', snowS: '#f0c0a8', hMin: 150, hMax: 320 })}`],
      [0.65, `<g transform="translate(540,1330) scale(0.62) translate(-540,-1080)">${leh('g-lh3', { sky: ['#00000000', '#00000000'] }).replace(/<linearGradient[\s\S]*?<rect x="-900" y="-1400" width="2 …
      [1, `<path d="M-900,2600 L-900,1900 L250,1830 L520,1740 L1060,1720 L2000,1800 L2000,2600 Z" fill="#5a4238" class="ol"/><path d="M520,1740 L1060,1720 L2000,1800 L2000,2600 L700,2600 Z" fill="rgba …
    ] });
    truckSet(G, 0, 140); truck(G, tG, 2.6, 0, -140, 'power1.out'); cam(G, r2(tG + 2.6), r2(S.dur - tG - 2.6), [1.07, 580, 1300], 'none');
    S.J(`tl.fromTo('#g-sun', { y: 240 }, { y: 0, duration: ${r2(S.dur - tG)}, ease: 'power1.out', immediateRender: true }, ${tG}); rot('#g-ray', ${tG}, 0, 9, ${r2(S.dur - tG)}, 'none'); wave('#g-p1-fl …
      swing('#g-Z2', ${r2(w('ज़ोरावर', 3) - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); brow('#g-Z2', ${w('ज़ोरावर', 3)}, 14, 0.2); face('#g-Z2', ${w('ज़ोरावर', 3)}, 'O', 'S'); blink('#g-Z2', ${r2(S.dur …
    whip(S, tG, F, G, 'y', 1);
    title(S, 't2', na, r2(je - na), 'भारत का नेपोलियन', { top: 320, size: 110, blow: je });
    title(S, 't3', je, r2(S.dur - je), 'जनरल ज़ोरावर सिंह', { top: 320, size: 112, sweep: 0.6, hold: true });
    pop(S, je, 0.45, 0.6, 'gold2', '#ffe6a0');
    sfx(S, 'whoosh', je - 0.15, 0.4); sfx(S, 'impact', je, 0.55); sfx(S, 'drum', je + 0.05, 0.4); sfx(S, 'unsheath', w('ज़ोरावर', 3) - 0.1, 0.3);
    weather.light(S, { t1: tB + 0.1 });
    weather.flags(S, { t0: tE, t1: tF + 0.1 });
    weather.gold(S, { t0: tG });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex28-sunrise-title-strip.jpg)

![frame 0248](../refs/frames/zorawar-v6-ex28-sunrise-title-0248.jpg)
![frame 0249](../refs/frames/zorawar-v6-ex28-sunrise-title-0249.jpg)

**Why it works**

- Sunrise fills the frame behind the hero on a ridge, so the light carries the ending.
- The epithet turns into his name on the last words, in the safe zone.
- Rays, birds and haze keep the picture alive while the title holds.

**Rules it satisfies:** **L24** Nothing important above y 170 or below y 1330, nor in the right rail.; **L26** The first frame works as a thumbnail:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 29. flag finale

**Shows:** the Nishan Sahib at sunrise, ranks around it; the Khalsa greeting

**Source:** zorawar-v6, scene `ending`, film time 171.5-178.0 s.

**Served the line:** "वाहेगुरु जी का ख़ालसा… वाहेगुरु जी की फ़तेह!"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 171.5-178.0 | - | [1.0, 540, 1120] | - |

**Blocks:** `cam`, `field`, `goldIn`, `nishanSahib`, `pennant`, `pop`, `rays`, `sfx`, `shake`, `shot`, `sky`, `snow`, `sun`, `title`, `weather`

**Code** (`kit/fixtures/zorawar/scenes.mjs:1005-1020`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:1005-1020 -->
```js
    const A = shot(S, 'A', 0, S.dur, { cam: [1.0, 540, 1120], layers: [
      [0, `${sky('e-sky', ['#2a1a4a', '#c8604a', '#f8b060', '#fff0c0'])}<g id="e-sun">${rays('e-ray', 540, 1190, 30, 1800, '#fff4d0', 0.18)}<circle cx="540" cy="1190" r="460" fill="url(#sunG)"/><circl …
      [0.35, `${range2(331, 1400, { rock: '#6a4a5a', shade: '#523a48', snow: '#ffe8d0', snowS: '#f0c0a8', hMin: 160, hMax: 340 })}`],
      [1, `${field(332, 1560, '#f0dcd0', { amp: 18 })}<g id="e-ns">${nishanSahib('e-nsf', 540, 1700, 1.3)}</g>${pennant('e-pl', 150, 1760, 1.0, false)}${pennant('e-pr', 930, 1760, 1.0, true)}
          ${ranks('e-cb', rowsE, 'dograW', (i) => (i % 3 ? 'musket' : 'spear'), false, {}, 17)}${ranks('e-ck', [[1830, 0.92, 90, 5, 190]], 'khalsa', 'musket', false, {}, 9)}`],
    ] });
    cam(A, 0.01, r2(S.dur - 0.01), [1.14, 540, 1220], 'none');
    S.J(`tl.fromTo('#e-sun', { y: 260 }, { y: 0, duration: ${r2(S.dur)}, ease: 'power1.out', immediateRender: true }, 0); rot('#e-ray', 0, 0, 9, ${r2(S.dur)}, 'none');
      wave('#e-nsf-flag', 0, ${r2(S.dur)}, 6, 0.45); wave('#e-pl-flag', 0, ${r2(S.dur)}, 6, 0.4); wave('#e-pr-flag', 0, ${r2(S.dur)}, 6, 0.4);
      cheer('#e-A', ${r2(t1 + 0.1)}, 0.5); cheer('#e-A', ${r2(t2 + 0.1)}, 0.5);`);
    title(S, 't1', t1, r2(t2 - t1 - 0.1), 'वाहेगुरु जी का ख़ालसा', { top: 300, size: 100, sweep: 0.5 });
    title(S, 't2', t2, r2(S.dur - t2), 'वाहेगुरु जी की फ़तेह!', { top: 300, size: 100, sweep: 0.5, hold: true });
    pop(S, tf, 0.45, 0.6, 'gold2', '#ffe6a0'); goldIn(S, tf - 0.1, 0.5, 0.2, 0.9);
    sfx(S, 'swell', 0.05, 0.3); sfx(S, 'whoosh', t1 - 0.1, 0.3); sfx(S, 'drum', t2, 0.35); sfx(S, 'impact', tf, 0.5); shake(S, tf, 10, 5);
    weather.gold(S, { t0: 0 }); weather.flags(S, { t0: t1, t1: S.dur });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex29-flag-finale-strip.jpg)

![frame 0253](../refs/frames/zorawar-v6-ex29-flag-finale-0253.jpg)
![frame 0255](../refs/frames/zorawar-v6-ex29-flag-finale-0255.jpg)

**Why it works**

- A Sikh-history film ends on the Nishan Sahib at sunrise with ranks around it and the Khalsa greeting.
- The flag is upright and never covered by a title.
- The hold is long enough for the last word and the last sound to finish.

**Rules it satisfies:** **L29** A Sikh-history film ends on the Khalsa greeting with the Nishan Sahib (`flagFinale`).; **L33** Death is non-graphic:; **L34** Only symbols that existed that year are shown:


## 49. legend shadow

**Shows:** his shadow over the land; the child under the quilt; the name

**Source:** nalwa-v5, scene `legend`, film time 156.0-168.0 s. Also: section 10 LEGEND (2217-2279).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| shadow | 155.9-159.0 | his shadow rises over the Khyber above the gorge and the clouds | - | scene cut |
| child | 159.0-162.0 | the night village under the moon with a rider across it: the child under the quilt hears his name | - | cut |
| name | 162.0-168.4 | he stands in a burst of light between two Nishan Sahibs; the name is written: Haria, then his full name | - | cut |

**Blocks:** `LEGEND`, `camC`, `cloudBank`, `rays`, `ridge`, `sky`, `toon`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:2217-2241`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:2217-2241 -->
```js
// ======================= 10. LEGEND: his shadow over the Khyber; the child under the quilt; हरिया → हरि सिंह नलवा =======================
{
  const pre = 'g';
  const T0 = OFF.legend;
  const GH = { X: 540, Y: 1320, s: 1.4, arms: swordUp(), ex: { e: 'G', m: 'N' } };
  const M = { X: 790, Y: 1660, s: 0.8, flip: true, pose: 'seated', arms: { R: [-72, -18], L: [12, -8] }, ex: { e: 'C', m: 'S' } };
  const NC = { X: 540, Y: 1780, s: 1.1, arms: swordDown(), ex: { e: 'O', m: 'N' } };
  const sunC = [540, r1(NC.Y - 540 * NC.s)];
  const [mSvg, mJs] = motes(pre, 16, 5011, 10, '#fff3c8');
  const svg = `
      <g id="g-A"><g id="g-camA">
        ${khyberBg('ga', { sky: ['#2a1a4a', '#8a3a5a', '#e8783a', '#f8c060'], sunY: 1160, mid: `<g id="g-ghost" opacity="0" filter="url(#ghostGold)">${toon('g-GH', 'nalwa', GH)}</g>${cloudBank(-200, 1 …
        ${[[470, 1700], [600, 1640], [700, 1760], [380, 1800]].map(([x, y]) => `<rect x="${x - 40}" y="${y - 56}" width="80" height="56" fill="#6a3a2a" class="ol" style="stroke-width:3"/><path d="M${x …
      </g></g>
      <g id="g-B" opacity="0"><g id="g-camB">
        ${villageNight('g', true)}
      </g></g>
      <g id="g-C" opacity="0"><g id="g-camC">
        <radialGradient id="g-sky" cx="0.5" cy="0.55" r="0.8"><stop offset="0" stop-color="#ffe08a"/><stop offset="0.5" stop-color="#f08a3a"/><stop offset="1" stop-color="#6a1a3a"/></radialGradient>
        <rect x="-300" y="-300" width="1680" height="2520" fill="url(#g-sky)"/>
        ${rays('g-rays', sunC[0], sunC[1], 28, 1700, '#fff6d0', 0.2)}
        <circle cx="${sunC[0]}" cy="${sunC[1]}" r="340" fill="url(#sunG)"/><circle cx="${sunC[0]}" cy="${sunC[1]}" r="175" fill="#fff6dc"/>
        ${ridge(1560, 140, 5031, '#7a3a2a', 70)}
        <rect x="-300" y="1720" width="1680" height="700" fill="#4a2420"/>
        ${nishan('g-ns1', 160, 1800, 1.2)}${nishan('g-ns2', 920, 1800, 1.2, true)}
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex49-legend-shadow-strip.jpg)

![frame 0237](../refs/frames/nalwa-v5-ex49-legend-shadow-0237.jpg)
![frame 0244](../refs/frames/nalwa-v5-ex49-legend-shadow-0244.jpg)

**Why it works**

- The film ends where it began: the same village, the same name whispered, so the legend closes as a circle.
- His shadow over the land says what he became without a word.
- The name is written last, in the safe zone, over light and not over a face.

**Rules it satisfies:** **L26** The first frame works as a thumbnail:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **L28** The person or thing a line names is shown while it is said.


Seen in: nalwa-v5, zorawar-v6.
