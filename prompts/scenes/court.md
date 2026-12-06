# Scene examples: Courts, drills and objects

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 5. drill yard

**Shows:** ranks drill before a palace; the hero marches in; the ruler watches

**Source:** zorawar-v6, scene `wazir`, film time 14.2-18.6 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 14.2-18.6 | Jammu: ranks drill before the palace; the young man marches in and takes his place; Gulab Singh watches | [1.1, 400, 1300] | whip |

**Blocks:** `P`, `PAL`, `cam`, `denseRanks`, `jammu`, `kw`, `man`, `pennant`, `place`, `sfx`, `shot`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:160-173`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:160-173 -->
```js
    // C — Jammu: ranks drill before the palace; the young man marches in and takes his place; Gulab Singh watches
    const drill = ranks('w-r', denseRanks({ y0: 1600, y1: 1790, k0: 0.58, k1: 0.84, rows: 5, xL: -100, xR: 1180, fit: 0.7 }), 'dogra', (i) => (i % 3 === 1 ? 'spear' : 'musket'), false, {}, 3);
    const tIn = r2(w('सिपाही') + 0.1);
    const C = shot(S, 'C', tC, tD, { cam: [1.1, 400, 1300], layers: [
      [0.5, jammu('w-jm')],
      [0.5, man('w-G1', PAL.gulab, 'raja', 0.75, { X: 540, Y: 1088, pose: 'seated', arms: { R: [-40, -40], L: [30, 30] } })],
      [1, `<g id="w-rk">${drill}</g><g id="w-yc">${man('w-Y2', PAL.young, 'young', 1.04, { X: -110, Y: 1860, arms: P.rest() })}</g>${pennant('w-pn1', 130, 1700, 0.9)}${pennant('w-pn2', 840, 1700, 0.9, …
    ] });
    cam(C, tC, 2.2, [1.1, 540, 1320], 'none'); cam(C, r2(tC + 2.2), r2(tD - tC - 2.2), [1.0, 540, 1120], 'power1.inOut');
    S.J(`jog('#w-rk', ${tC}, 2.4, 0.4, 11); jogT('#w-Y2', ${tC}, ${r2(tIn - tC)}, 0.36); move('#w-yc', ${tC}, ${r2(tIn - tC)}, { x: 0 }, { x: 650 }, 'sine.out');
      wave('#w-pn1-flag', ${tC}, ${r2(tD - tC)}, 6); wave('#w-pn2-flag', ${tC + 0.1}, ${r2(tD - tC - 0.1)}, 6); swing('#w-Y2', ${w('आए')}, 0, -112, 0.3, 'power2.out'); face('#w-Y2', ${w('आए')}, 'O', ' …
    whip(S, tC, B, C, 'x', 1);
    kw(S, 'k2', w('जम्मू'), r2(tD - w('जम्मू')), 'राजा गुलाब सिंह · जम्मू', { dark: true });
    sfx(S, 'whoosh', tC - 0.05, 0.35); sfx(S, 'drumBed', tC, 0.2, { len: r2(tD - tC), fout: 1 });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex05-drill-yard-strip.jpg)

![frame 0015](../refs/frames/zorawar-v6-ex05-drill-yard-0015.jpg)
![frame 0017](../refs/frames/zorawar-v6-ex05-drill-yard-0017.jpg)

**Why it works**

- Dense ranks stretch past both frame edges and shrink with depth, so a handful of men reads as an army.
- Everyone stands upright at rest and marches with the one walk; feet sit on contact shadows.
- The ruler watches from the palace steps at the same body height as the others; only his headgear is taller.

**Rules it satisfies:** **L08** An army on the ground has:; **L07** Standing figures are upright (0°) when not moving;; **L09** Every figure follows the one height table (`FIG()`).; **L13** Feet are on the ground with contact shadows.


## 7. object insert

**Shows:** a close-up of the object the line names (a ledger on a spoiled sack)

**Source:** zorawar-v6, scene `wazir`, film time 20.3-22.6 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 20.3-22.6 | the storeroom: the ledger comes down on a split sack of spoiled grain | - | fog |

**Blocks:** `P`, `PAL`, `cam`, `fog`, `kw`, `lamp`, `man`, `puff`, `sack`, `sfx`, `shake`, `shot`

**Code** (`kit/fixtures/zorawar/scenes.mjs:186-197`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:186-197 -->
```js
    // E — the storeroom: the ledger comes down on a split sack of spoiled grain
    const tS = w('बर्बादी');
    const E = shot(S, 'E', tE, tF, { layers: [
      [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#4a3428"/>${[...Array(12)].map((_, i) => `<path d="M${-900 + i * 260},400 L${-900 + i * 260},1700" stroke="#3a281e" stroke-width="8 …
      [1, `${sack(-80, 1640, 1.3)}${sack(120, 1660, 1.2)}${sack(980, 1650, 1.25, true)}${sack(1180, 1640, 1.3)}${sack(700, 1735, 1.5, true)}${man('w-Y3', PAL.young, 'young', 1.9, { X: 390, Y: 1800, ar …
    ] });
    cam(E, tE, r2(tS - tE), [1.0, 540, 1150], 'none'); cam(E, tS, 0.3, [1.35, 600, 1300], 'power3.out'); cam(E, r2(tS + 0.3), r2(tF - tS - 0.3), [1.42, 600, 1320], 'none');
    S.J(`swing('#w-Y3', ${r2(tS - 0.4)}, 0, 30, 0.4, 'power3.in'); brow('#w-Y3', ${tS}, 16, 0.15); face('#w-Y3', ${r2(tS + 0.6)}, 'O', 'N'); tl.to('#w-Y3-RA', { attr: { transform: 'rotate(-55)' }, dur …
    fog(S, tE, 600, 1300, '#f4e4c8');
    shake(S, tS, 12, 6);
    kw(S, 'k4', w('राशन'), r2(tF - w('राशन')), 'राशन की बर्बादी');
    sfx(S, 'thud', tS, 0.65); sfx(S, 'whoosh', tS - 0.35, 0.25);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex07-object-insert-strip.jpg)

![frame 0021](../refs/frames/zorawar-v6-ex07-object-insert-0021.jpg)
![frame 0021](../refs/frames/zorawar-v6-ex07-object-insert-0021.jpg)

**Why it works**

- The line names a ledger and a sack, so the shot is the ledger coming down on the split sack.
- A close shot with a push-in and a hit sound on the slam keeps the beat physical.
- Nothing else competes: one prop, one gesture, one sound.

**Rules it satisfies:** **L28** The person or thing a line names is shown while it is said.; **L12** Faces are never covered by props or titles.; **L36** Every visible action has a sound, and every sound has an action.


## 8. court approval

**Shows:** the ruler approves; face to face

**Source:** zorawar-v6, scene `wazir`, film time 22.6-24.5 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| F | 22.6-24.5 | the Raja approves | [1.25, 540, 1250] | fog |

**Blocks:** `PAL`, `cam`, `fog`, `glow`, `hall`, `kw`, `man`, `sfx`, `shot`

**Code** (`kit/fixtures/zorawar/scenes.mjs:198-207`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:198-207 -->
```js
    // F — the Raja approves
    const F = shot(S, 'F', tF, tG, { cam: [1.25, 540, 1250], layers: [
      [0, `${hall('w-hl', { wall: '#6a2a24', hang: '#c8a040', floor: '#7a4a2e' })}${glow(S, 540, 1100, 520, 'glowL', [[tF, 0.5, 0.3, 0.8, 0.5]])}`],
      [1, `<path d="M200,1820 L200,1480 Q540,1360 880,1480 L880,1820 Z" fill="#c89a3a" class="ol"/><rect x="160" y="1700" width="760" height="140" rx="20" fill="#8a1e30" class="ol"/>${man('w-G2', PAL. …
    ] });
    cam(F, tF, r2(tG - tF), [1.34, 540, 1200], 'none');
    S.J(`face('#w-G2', ${r2(tF + 0.3)}, 'O', 'S'); swing('#w-G2', ${w('सूझबूझ')}, 0, -70, 0.45, 'power2.out'); nod('#w-G2', ${w('बन')}, 0, 6, 0.35);`);
    fog(S, tF, 540, 1200, '#f8e8c8');
    kw(S, 'k5', w('सूझबूझ'), r2(tG - w('सूझबूझ')), 'अपनी सूझबूझ से');
    sfx(S, 'swell', w('सूझबूझ'), 0.2);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex08-court-approval-strip.jpg)

![frame 0023](../refs/frames/zorawar-v6-ex08-court-approval-0023.jpg)
![frame 0023](../refs/frames/zorawar-v6-ex08-court-approval-0023.jpg)

**Why it works**

- Two figures face each other on one ground line, close enough to read as one exchange.
- Eyes are open and readable; the ruler's expression changes on the word 'approves'.
- A slow push-in toward the ruler holds the face at phone size.

**Rules it satisfies:** **C01** Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange.; **L11** Both eyes are open except where history says otherwise.; **L09** Every figure follows the one height table (`FIG()`).


## 14. tribute

**Shows:** the defeated ruler holds a tray and a white khata in both hands; the general bows his head

**Source:** zorawar-v6, scene `ladakh`, film time 39.7-44.9 s.

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 39.7-44.9 | the tribute: the Gyalpo holds the silver tray and white khata in both hands; the general bows his head | [1.4, 530, 1470] | fog |

**Blocks:** `FIG`, `P`, `PAL`, `cam`, `fog`, `hall`, `kw`, `lamp`, `man`, `sfx`, `shot`

**Code** (`kit/fixtures/zorawar/scenes.mjs:296-309`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:296-309 -->
```js
    // E — the tribute: the Gyalpo holds the silver tray and white khata in both hands; the general bows his head
    const gs = FIG('man', 1.46), GX = 770, GY = 1800;
    const tray = `<g transform="translate(${GX},${GY}) scale(${r2(-gs)},${r2(gs)})"><g transform="translate(0,-312)"><ellipse rx="92" ry="20" fill="#c8ccd6" class="ol"/><ellipse rx="74" ry="13" fill=" …
    const E = shot(S, 'E', tE, tF, { cam: [1.4, 530, 1470], layers: [
      [0, `${hall('l-hl')}${lamp(-80, 1680, 1.3)}${lamp(1160, 1680, 1.3)}`],
      [1, `<g id="l-Kg">${man('l-K', PAL.gyalpo, 'man', 1.46, { X: GX, Y: GY, flip: true, arms: { R: P.offer().R.concat('khata'), L: P.offer().L }, ex: { e: 'O', m: 'N' } })}${tray}</g>${hero('l-Z3', …
    ] });
    cam(E, tE, r2(tF - tE), [1.54, 525, 1480], 'none');
    S.J(`tl.fromTo('#l-Kg', { x: 0 }, { x: -40, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, ${w('राजा')}); nod('#l-K', ${w('क़बूल')}, 0, 10, 0.6); nod('#l-Z3', ${w('किया')}, 0, 6, 0 …
      tl.to('#l-E .lmp', { opacity: 0.7, duration: 0.2, yoyo: true, repeat: ${Math.round((tF - tE) / 0.2)}, ease: 'sine.inOut' }, ${tE});`);
    fog(S, tE, 540, 1300, '#f8e8c8');
    kw(S, 'k5', w('लद्दाख़', 2), r2(w('जम्मू') - w('लद्दाख़', 2) - 0.05), 'लद्दाख़ के राजा');
    kw(S, 'k6', w('जम्मू'), r2(tF - w('जम्मू')), 'जम्मू को सालाना ख़िराज');
    sfx(S, 'swell', w('सालाना'), 0.25); sfx(S, 'whoosh', tE, 0.2);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex14-tribute-strip.jpg)

![frame 0041](../refs/frames/zorawar-v6-ex14-tribute-0041.jpg)
![frame 0043](../refs/frames/zorawar-v6-ex14-tribute-0043.jpg)

**Why it works**

- The tray sits in both hands and the khata is white, so the gesture is read as respect from both sides.
- The general bows his head; faces stay readable and uncovered.
- The slow push-in lets the line finish before the cut.

**Rules it satisfies:** **L12** Faces are never covered by props or titles.; **L11** Both eyes are open except where history says otherwise.; **L33** Death is non-graphic:; **C01** Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange.


## 26. treaty

**Shows:** notes across a low table; the seal comes down; the seal on the map

**Source:** zorawar-v6, scene `legacy`, film time 155.1-160.2 s.

**Served the line:** "पर कहानी यहाँ ख़त्म नहीं हुई। अगले ही साल, डोगरा फ़ौज ने पलटवार किया, चुशूल में जीत हासिल की… और फिर संधि हुई। ज़ोरावर का जीता हुआ लद्दाख़, हाथ से नहीं गया। आज …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 155.1-156.8 | the treaty: notes pass across the low table, the seal comes down | - | fog |
| D | 156.8-160.2 | MAP: the seal on the map; Ladakh stays | - | whip |

**Blocks:** `PLACES`, `card`, `glow`, `kw`, `label`, `labelIn`, `leh`, `northArrow`, `place_`, `sfx`, `shot`, `stamp`, `stampIn`, `unit`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:935-951`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:935-951 -->
```js
    // D — MAP: the seal on the map; Ladakh stays
    const N = map9('g-map2');
    const ladakh = [[34.62, 76.1], [34.66, 77.2], [34.38, 78.3], [34.05, 78.85], [33.62, 78.82], [33.18, 78.78], [32.96, 78.2], [33.2, 77.4], [33.7, 76.7], [34.15, 75.98]].map(([la, lo]) => N.pt(la, l …
    const D = shot(S, 'D', tD, tE, { layers: [
      [1, `${N.svg}<polygon id="g-glow" points="${ladakh}" fill="#f0962a" stroke="#fff0b0" stroke-width="16" stroke-linejoin="round" opacity="0"/>${label('g-reg2', ...N.pt(34.34, 77.94), 'लद्दाख़', 12 …
        ${place_('g-leh2', ...N.pt(...PLACES.leh), 'लेह', { size: 66, dy: 84, r: 19 })}${place_('g-chu2', ...N.pt(...PLACES.chushul), 'चुशूल', { size: 62, dx: 30, dy: 84, r: 17 })}
        ${unit('g-v1', 'us', 'infantry', ...N.pt(33.62, 78.35), 10, 0.54)}${unit('g-v2', 'us', 'cavalry', ...N.pt(33.65, 77.55), 0, 0.54)}
        ${stamp('g-tr', ...N.pt(33.5, 79.42), 'seal', 1.1)}${card('g-cdU2', 190, 1180, 'us')}${northArrow(110, 640)}`],
    ] });
    drift_(D, tD, tE);
    labelIn(S, 'g-leh2-t', r2(tD + 0.1), 0.2); labelIn(S, 'g-chu2-t', r2(tD + 0.15), 0.2);
    stampIn(S, 'g-tr', r2(tD + 0.3), { vol: 0.5 });
    labelIn(S, 'g-reg2', w('लद्दाख़'), 0.35);
    S.J(`tl.fromTo('#g-glow', { opacity: 0 }, { opacity: 0.6, duration: 0.45, ease: 'power2.out', immediateRender: false }, ${w('लद्दाख़')}); tl.fromTo('#g-glow', { opacity: 0.6 }, { opacity: 0.36, du …
    whip(S, tD, C, D, 'x', -1);
    kw(S, 'k5', w('हाथ'), r2(tE - w('हाथ')), 'लद्दाख़ हाथ से नहीं गया', { dark: true });
    sfx(S, 'swell', w('लद्दाख़'), 0.3);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex26-treaty-strip.jpg)

![frame 0236](../refs/frames/zorawar-v6-ex26-treaty-0236.jpg)
![frame 0238](../refs/frames/zorawar-v6-ex26-treaty-0238.jpg)

**Why it works**

- Papers cross a low table and the seal comes down with a hit and a sound.
- The seal then lands on the map, so the treaty is shown as a place, not a modern border.
- Each prop is in a hand or on the table, never floating.

**Rules it satisfies:** **L12** Faces are never covered by props or titles.; **L28** The person or thing a line names is shown while it is said.; **L23** Text contrast ≥3:1 on every sampled frame, including inside whips and crossfades.


## 40. summons at court

**Shows:** a summons; the ruler and the hero face to face

**Source:** akali-v9, scene `summons`, film time 82.0-98.0 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| summons | 82.0-88.0 | 'Lion of Punjab, you are summoned to the Akal Takht': the Akali ji points, torches burn in the court | - | cut |
| bow | 88.0-92.0 | the Maharaja bows his head before the Takht | slow push-in | cut |
| sentence | 92.0-98.0 | twenty-one lashes: the number rises over the Takht and the Maharaja accepts | - | cut |

**Blocks:** `FIG`, `cam`, `lamp`, `shot`, `sky`, `stars`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1038-1062`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1038-1062 -->
```js
SC.summons = (c) => {
  // v8 tankhah: the court wedding -> the summons at Akal Takht (angry brows) -> the head bows -> इक्कीस कोड़े -> a new सोचिए beat staged
  // on the Takht steps -> the रौब hero shot -> the sangat's plea -> twenty-one days of seva. Heights from FIG(); everyone stands.
  const W = c.W;
  const jb = W('जब महाराजा'), mo = W('मोरां'), br = W('मर्यादा तोड़ी'), to = W('तो अकाली'), kd2 = W('ख़ुद शेर'), tl8 = W('तलब'), kh = W('कहते हैं'), bw = W('सिर झुकाया'),
    ps = W('फूला सिंह ने'), kd = W('कोड़ों'), sw = W('स्वीकार'), so = W('सोचिए'), ej = W('एक जत्थेदार'), ap = W('अपने ही'), nm = W('नम्रता'), qb = W('क़बूल'),
    ks = W('कैसा'), rb = W('रौब'), bn = W('संगत की'), gh = W('घटाकर'), id2 = W('इक्कीस दिन'), sv = W('बर्तन');
  const RS = (H) => FIG('ranjit', H);
  // ---- s1: the court at Lahore
  const arch = (x, k = '#4a2a5a') => `<path d="M${x - 140},1420 L${x - 140},860 Q${x - 140},700 ${x},620 Q${x + 140},700 ${x + 140},860 L${x + 140},1420Z" fill="#e8d6b4" class="ol"/><path d="M${x - 10 …
  const gar = (x0, y0, x1, y1) => [...Array(17)].map((_, i) => { const t = i / 16, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 90; return `<circle cx="${r1(x)}" cy="${r1(y …
  const lamp = (x, y) => `<path d="M${x},-200 L${x},${y}" stroke="#c9962a" stroke-width="5"/><circle cx="${x}" cy="${y + 34}" r="150" fill="${u('lamp')}" opacity="0.8"/><path d="M${x - 34},${y} L${x + …
  c.svg += `<g id="summons-s1"><g id="summons-s1c" transform="${camT(1, 540, 1060)}">${sky('c1', [[0, '#1c0f2e'], [0.6, '#4a2448'], [1, '#6a3440']])}
    ${arch(130)}${arch(480)}${arch(850, '#f0a850')}
    <g transform="translate(850,0)"><path d="M-106,1420 L-106,872 Q-106,736 0,668 Q106,736 106,872 L106,1420Z" fill="${u('lamp')}"/><g id="summons-mor"><path d="M-62,1180 C-70,1060 -44,1010 -30,980 C- …
      <path d="M-118,1180 L118,1180 L100,1222 L-100,1222Z" fill="#c9962a" class="ol"/></g>
    ${plaza(1420, '#8a5a52', '#6a3e40')}${lamp(300, 500)}${lamp(700, 470)}
    ${row('summons-ct1', 2, 70, 96, 1462, FIG('sikh', 0.68), 'sardar', { item: 'chob' })}${row('summons-ct2', 2, 904, 96, 1462, FIG('sikh', 0.68), 'sardar', { item: 'chob' })}
    ${shadow(470, 1608, 160)}${rjToon('summons-rj1', { x: 470, y: 1600, s: RS(1.16), look: 3 })}
    <g id="summons-gl1" transform="rotate(0,-60,620)">${gar(-60, 620, 540, 640)}</g><g id="summons-gl2" transform="rotate(0,1140,620)">${gar(540, 640, 1140, 620)}</g>
    ${petals('summons-pf', 30, 60, 1020, -260, 420)}
    <rect id="summons-red" x="-400" y="-300" width="1880" height="2600" fill="#2a0408" opacity="0"/></g></g>`;
  // ---- s2: the summons at the Akal Takht (night, torches)
  const night = (n) => `${sky(n, [[0, '#14122e'], [0.55, '#55305a'], [1, '#c87a58']])}${stars(36, 640)}<circle cx="170" cy="560" r="64" fill="#f4eee0"/><circle cx="196" cy="544" r="56" fill="#2a1e44"/ …
  c.svg += `<g id="summons-shk" opacity="0"><g id="summons-cam" transform="${camT(1, 540, 1060)}">${night('sk2')}${ART.bungas(1230, { k: 1.2 })}${takht(540, 1236, 1.14)}${plaza(1236, '#b8a896', '#9686 …
```

**Frames:**

![strip](../refs/frames/akali-v9-ex40-summons-at-court-strip.jpg)

![frame 0126](../refs/frames/akali-v9-ex40-summons-at-court-0126.jpg)
![frame 0132](../refs/frames/akali-v9-ex40-summons-at-court-0132.jpg)

**Why it works**

- The two men face each other on one ground line, eyes open, with the Takht behind them.
- The number 21 appears over the Takht as the sentence is spoken.
- Torches and a night sky give the court a place and a mood.

**Rules it satisfies:** **C01** Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange.; **L11** Both eyes are open except where history says otherwise.; **L33** Death is non-graphic:


Seen in: akali-v9, zorawar-v6.
