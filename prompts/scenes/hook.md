# Scene examples: Hooks and name reveals

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 1. hook question

**Shows:** the hero's silhouette against a pale sky in a gust; the question as the title; the first frame is already the picture

**Source:** zorawar-v6, scene `hook`, film time 0.0-3.2 s.

**Served the line:** "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए… ज़ोरावर सिंह जी से।"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 0.0-3.2 | the silhouette against a pale dawn in a snow gust; the first frame is already the picture | [1.2, 540, 1500] | - |

**Blocks:** `P`, `PAL`, `cam`, `field`, `gust`, `man`, `rays`, `sfx`, `shot`, `sky`, `snow`, `title`

**Code** (`kit/fixtures/zorawar/scenes.mjs:57-75`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:57-75 -->
```js
    // A — the silhouette against a pale dawn in a snow gust; the first frame is already the picture
    const A = shot(S, 'A', 0, tB, { cam: [1.2, 540, 1500], layers: [
      [0, `${sky('h-skyA', ['#16243e', '#5a7aa4', '#f6dcae'])}${rays('h-ray', 540, 1230, 26, 1800, '#fff2c8', 0.2)}`],
      [0.3, `${range2(11, 1420, { rock: '#6a7e9c', shade: '#566a88' })}`],
      [0.8, `${field(14, 1700, '#d9d4c8', { amp: 26 })}`],
      [1, `<filter id="h-sil" x="-20%" y="-20%" width="140%" height="140%"><feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.08  0 0 0 0 0.17  0 0 0 1 0"/></filter>
        ${frFlag('h-fr', 150, 1830, 1.0)}
        <g id="h-nap">${man('h-N1', PAL.napoleon, 'man', 1.7, { X: 400, Y: 1820, arms: P.handInCoat() })}</g>
        <g id="h-zs" opacity="0"><g filter="url(#h-sil)">${hero('h-Z1', 1.5, { X: 770, Y: 1810, arms: P.swordDown() })}</g></g>${field(15, 1832, '#e9e4d8', { amp: 12 })}`],
    ] });
    cam(A, 0, tB, [1.34, 540, 1490], 'none');
    // Napoleon stands in colour while the question names him; Zorawar rises beside him as a dark silhouette on "था?"
    const tq = w('था?');
    S.J(`cloak('#h-Z1', 0, ${tB}, 7); rot('#h-ray', 0, 0, 6, ${tB}, 'none'); wave('#h-fr-flag', 0, ${tB}, 5, 0.4); blink('#h-N1', 1.3); nod('#h-N1', ${w('नेपोलियन')}, 0, 4, 0.5);
      tl.fromTo('#h-zs', { y: 260, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', immediateRender: true }, ${r2(tq - 0.2)});`);
    sfx(S, 'swell', r2(tq - 0.2), 0.2);
    gust(S, 0.5);
    title(S, 't1', 0.04, r2(w('था?') + 0.35), 'भारत का नेपोलियन?', { top: 300, size: 104, sweep: 0.5 });
    sfx(S, 'blizzardBed', 0, 0.4, { len: r2(tD + 1), fout: 1.2 }); sfx(S, 'deep', 0.1, 0.4); sfx(S, 'whoosh', 0.02, 0.3);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex01-hook-question-strip.jpg)

![frame 0001](../refs/frames/zorawar-v6-ex01-hook-question-0001.jpg)
![frame 0002](../refs/frames/zorawar-v6-ex01-hook-question-0002.jpg)

**Why it works**

- The first frame already carries the hero (a silhouette), the sky and the title, so it works as a thumbnail and nothing waits to appear.
- A snow gust sweeps the frame, so the picture moves from the first second while the question is spoken.
- The title is the question itself, in the safe zone, held long enough to read.

**Rules it satisfies:** **L26** The first frame works as a thumbnail:; **L28** The person or thing a line names is shown while it is said.; **L30** The hook cuts 0.5–0.9 s after its last word;; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 2. realm map

**Shows:** a parchment map (frame, grid, compass, scale, year ribbon); territories colour in; places appear on their words; a route to the goal

**Source:** zorawar-v6, scene `hook`, film time 3.2-6.4 s.

**Served the line:** "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए… ज़ोरावर सिंह जी से।"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 3.2-6.4 | the Khalsa Raj on the map: colour spreads from Lahore and Jammu through Ladakh and Baltistan; a pale route reaches Tibet | - | whip |

**Blocks:** `PLACES`, `arrow`, `campaignMap`, `jammu`, `kailash`, `label`, `leh`, `mapFrame`, `place_`, `shot`, `skardu`, `taklakot`, `title`

**Code** (`kit/fixtures/zorawar/scenes.mjs:76-100`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:76-100 -->
```js
    // B — the Khalsa Raj on the map: colour spreads from Lahore and Jammu through Ladakh and Baltistan; a pale route reaches Tibet
    const M = campaignMap('h-bm', [73.8, 83.2, 29.1, 36.7], [40, 400, 1000], RIVERS);
    const at = (name) => M.pt(...PLACES[name]);
    const LAH = M.pt(31.55, 74.34), [jx, jy] = at('jammu'), [lx, ly] = at('leh'), [rx, ry] = at('rudok'), [gx, gy] = at('gartok'), [kx, ky] = at('taklakot');
    // territory: a tinted, hatched, dashed-edged polygon that swells out from a city (approximate 1841 extent; no modern borders)
    const terr = (id, o, pts, fill, edge, hatch) => { const Q = pts.map(([la, lo]) => M.pt(la, lo)); const d = `M${Q.map(([x, y]) => `${r1(x - o[0])},${r1(y - o[1])}`).join(' L')} Z`;
      return `<g id="${id}" transform="translate(${o[0]},${o[1]}) scale(0)"><path d="${d}" fill="${fill}" fill-opacity="0.42" stroke="none"/><path d="${d}" fill="url(#${id}-ht)"/><path d="${d}" fill=" …
        + ''; };
    const hatchDef = (id, col) => `<pattern id="${id}-ht" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L0,18" stroke="${col}" stroke-width="4" opaci …
    const RIV = (lat, lon, t, dx = 0, dy = 0) => { const [x, y] = M.pt(lat, lon); return `<text x="${x + dx}" y="${y + dy}" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-style="it …
    const FR = mapFrame(M, 'h-bm', { title: 'ख़ालसा राज · सन् १८४१' });
    const pl = (id, name, size, dx, dy) => { const [x, y] = M.pt(...PLACES[name]); return place_(id, x, y, '', { r: 11 }) + label(`${id}-n`, x + dx, y + dy, PLNAME[name], size, { fill: '#fff4cf', sw: …
    const PLNAME = { kishtwar: 'किश्तवाड़', leh: 'लेह', skardu: 'स्कर्दू', rudok: 'रुदोक', gartok: 'गारतोक', taklakot: 'तकलाकोट', manasarovar: 'मानसरोवर', kailash: 'कैलाश' };
    const SRI = M.pt(34.08, 74.8), AMR = M.pt(31.63, 74.87);
    const dot = (id, [x, y], text, dx, dy, size = 40) => `<g transform="translate(${x},${y})"><circle r="9" fill="#fff8ec" stroke="${OL}" stroke-width="5"/><circle r="3.4" fill="#b8243a"/></g>${label( …
    const B = shot(S, 'B', tB, tD, { layers: [
      [1, `${M.svg}${FR.over}
        <defs>${hatchDef('h-r1', '#a8560a')}${hatchDef('h-r2', '#7a1e2c')}</defs>
        ${terr('h-r1', LAH, [[30.3, 73.8], [30.95, 74.6], [31.17, 74.97], [31.0, 75.8], [30.97, 76.5], [31.6, 77.2], [32.3, 77.3], [32.9, 76.0], [33.4, 75.5], [34.0, 75.4], [34.5, 75.5], [34.8, 74.9], …
        ${terr('h-r2', [jx, jy], [[32.45, 74.55], [33.1, 74.9], [33.6, 75.4], [34.1, 75.6], [34.5, 75.9], [35.0, 75.4], [35.6, 74.9], [36.0, 75.3], [36.0, 76.4], [35.7, 77.2], [35.4, 77.8], [34.8, 78. …
        ${arrow('h-ar', [[lx + 18, ly + 8], M.pt(33.8, 78.7), [rx - 20, ry - 6], M.pt(32.4, 80.0), [gx - 6, gy - 20], M.pt(30.9, 80.9), [kx - 10, ky - 26]], '#ffe49a', 24)}
        ${RIV(31.1, 75.6, 'सतलुज', 0, -22)}${RIV(32.35, 75.6, 'चिनाब', 0, 0)}${RIV(34.0, 77.1, 'सिंधु', 0, -26)}${RIV(33.9, 74.3, 'झेलम', 0, -20)}
        ${label('h-khr', ...M.pt(35.95, 77.9), 'ख़ालसा राज', 84, { fill: '#fff4cf' })}${label('h-tib', ...M.pt(33.9, 81.9), 'तिब्बत', 80, { fill: '#e8eefc' })}
        ${place_('h-lah', LAH[0], LAH[1], 'लाहौर', { size: 50, dx: 6, dy: 56 })}${place_('h-jam', jx, jy, 'जम्मू', { size: 46, dx: 8, dy: 58 })}${dot('h-amr', AMR, 'अमृतसर', 70, -16, 40)}${dot('h-sri' …
        ${pl('h-ksh', 'kishtwar', 38, 12, 56)}${pl('h-leh', 'leh', 44, 4, -28)}${pl('h-skd', 'skardu', 40, -8, -28)}${pl('h-rud', 'rudok', 40, 80, 12)}${pl('h-gar', 'gartok', 38, -92, 12)}${pl('h-tak' …
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex02-realm-map-strip.jpg)

![frame 0004](../refs/frames/zorawar-v6-ex02-realm-map-0004.jpg)
![frame 0005](../refs/frames/zorawar-v6-ex02-realm-map-0005.jpg)

**Why it works**

- A real parchment map with a frame, degree grid, compass, scale and year ribbon says 'period map' before any word is spoken.
- Each territory swells out of its city on the word that names it, so the line and the picture land together.
- No modern borders: only rivers, ranges and the tinted extent of the realm.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L05** Arrows point where the blocks go, with the head on the last segment.; **C10** On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside...


## 3. name reveal

**Shows:** sword raised, both flags beside him, the name title

**Source:** zorawar-v6, scene `hook`, film time 6.4-9.4 s.

**Served the line:** "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए… ज़ोरावर सिंह जी से।"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| D | 6.4-9.4 | मिलिए… ज़ोरावर सिंह जी से: the name reveal, sword raised, the two flags beside him | [1.3, 540, fD + 150] | whip |

**Blocks:** `P`, `cam`, `glow`, `nishanSahib`, `pennant`, `sfx`, `shot`, `sky`, `snow`, `title`, `weather`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:113-129`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:113-129 -->
```js
    // D — मिलिए… ज़ोरावर सिंह जी से: the name reveal, sword raised, the two flags beside him
    const fD = faceY(1780, CU);
    const D = shot(S, 'D', tD, S.dur, { cam: [1.3, 540, fD + 150], layers: [
      [0, `${sky('h-skyD', ['#1a2a50', '#8a5a6a', '#f8b878'])}${glow(S, 540, fD - 40, 560, 'glowGold', [[tz, 0.9, 0.3, 0.8, 0.6]])}${range2(53, 1520, { rock: '#6a6080', shade: '#524a66', snow: '#ffe8d …
      [0.7, `${nishanSahib('h-dn', 270, 1850, 1.05)}${pennant('h-dp', 810, 1850, 1.0, true)}`],
      [1, hero('h-Z4', CU, { X: 540, Y: 1780, arms: P.swordDown() })],
    ] });
    cam(D, tD, r2(S.dur - tD), [1.62, 540, fD + 60], 'power1.out');
    S.J(`brow('#h-Z4', ${tD}, 14, 0.01); cloak('#h-Z4', ${tD}, ${r2(S.dur - tD)}, 6); swing('#h-Z4', ${r2(tz - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); face('#h-Z4', ${tz}, 'O', 'S'); wave('#h-dn-flag …
    whip(S, tD, B, D, 'y', 1);   // v6 note 2: the map cuts straight to the name reveal (the standing-soldiers shot C is gone)
    title(S, 't2', w('मिलिए'), r2(tz - w('मिलिए') - 0.05), 'मिलिए…', { top: 300, size: 104, sweep: 0.4 });
    title(S, 't3', tz, r2(S.dur - tz), 'ज़ोरावर सिंह जी', { top: 300, size: 100, sweep: 0.55, hold: true });
    sfx(S, 'riser', r2(tD), 0.18, { from: 0.4 }); sfx(S, 'unsheath', r2(tz - 0.1), 0.5); sfx(S, 'drum', tz, 0.4); sfx(S, 'impact', tz, 0.5);
    weather.blizzard(S, { t1: tB + 0.2 });
    weather.heavy(S, { t0: 0, t1: tB + 0.2, wind: 420 });
    weather.gold(S, { t0: tz });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex03-name-reveal-strip.jpg)

![frame 0007](../refs/frames/zorawar-v6-ex03-name-reveal-0007.jpg)
![frame 0008](../refs/frames/zorawar-v6-ex03-name-reveal-0008.jpg)

**Why it works**

- The hero is drawn large with his own headgear, a raised sword and a fierce face, so he is read as the person the title names.
- Both flags stand beside him, each period-correct and upright.
- The name title appears on the spoken name, over sky and not over a face, crown or flag.

**Rules it satisfies:** **L09** Every figure follows the one height table (`FIG()`).; **L11** Both eyes are open except where history says otherwise.; **L28** The person or thing a line names is shown while it is said.; **L34** Only symbols that existed that year are shown:; **L24** Nothing important above y 170 or below y 1330, nor in the right rail.


## 41. legend hook

**Shows:** his eyes open; an enemy mother hushes her child with his name

**Source:** nalwa-v5, scene `hook`, film time 0.0-9.5 s. Also: section 1 HOOK (1437-1480).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| close-up | 0.0-2.0 | his eyes open gold in an extreme close-up at the Khyber: the first frame is already a face | - | - |
| hero | 2.0-4.0 | he is shown in full against a sunset gorge, plumes and shield | - | pull-out |
| mother | 4.0-9.5 | an Afghan mother hushes her child with his name under a full moon: 'Hariya aa jaayega!'; a rider silhouette crosses the moon | - | cut |

**Blocks:** `cam`, `camC`, `kw`, `toon`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1437-1461`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1437-1461 -->
```js
// ======================= 1. HOOK: his eyes open gold at the Khyber → an Afghan mother hushes her child: "Hariya aa jaayega!" =======================
{
  const pre = 'h';
  const N = { X: 540, Y: 1720, s: 1.05, arms: swordDown(), ex: { e: 'C', m: 'N' } };
  const faceC = [540, r1(N.Y - 540 * N.s)];
  const [dSvg, dJs] = dust(pre, 6, 11, 4.2, 1150, 1800);
  const [mSvg, mJs] = motes(pre, 10, 13, 8.5, '#ffd9a8');
  const M = { X: 790, Y: 1660, s: 0.8, flip: true, pose: 'seated', arms: { R: [-72, -18], L: [12, -8] }, ex: { e: 'O', m: 'N' } };
  const svg = `
      <filter id="h-dof" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur id="h-dofb" stdDeviation="5"/></filter>
      <g id="h-A"><g id="h-cam" transform="${`translate(${r1(540 - 4 * faceC[0])},${r1(960 - 4 * faceC[1])}) scale(4)`}">
        <g filter="url(#h-dof)">${khyberBg('h')}${nishan('h-ns', 850, 1780, 1.15)}</g>
        ${dSvg}
        ${toon('h-N', 'nalwa', N)}
        ${mSvg}
      </g></g>
      <g id="h-B" opacity="0"><g id="h-camB">
        ${villageNight('h')}
      </g></g>
      ${vignette()}
      <rect id="h-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('h-k1', 5.5, 2.85, 'हरिया आ जाएगा!');
  const js = `
      face('#h-N', 0.45, 'G'); brow('#h-N', 0.45, 14, 0.25);
      camTo('#h-cam', 0.9, 2.7, camC(4, ${faceC[0]}, ${faceC[1]}), camT(1, 540, 960), 'power2.inOut');
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex41-legend-hook-strip.jpg)

![frame 0001](../refs/frames/nalwa-v5-ex41-legend-hook-0001.jpg)
![frame 0007](../refs/frames/nalwa-v5-ex41-legend-hook-0007.jpg)

**Why it works**

- The first frame is a face with open, fierce eyes, so it works as a thumbnail with no title yet.
- A pull-out shows who the eyes belong to; then a night village shows what his name does to the enemy's children.
- The legend is told from the enemy's side, with the same care for them.

**Rules it satisfies:** **L26** The first frame works as a thumbnail:; **L28** The person or thing a line names is shown while it is said.; **L11** Both eyes are open except where history says otherwise.


Seen in: nalwa-v5, zorawar-v6.
