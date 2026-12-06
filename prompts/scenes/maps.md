# Scene examples: Maps

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

- [2. realm map](hook.md#2-realm-map): a parchment map (frame, grid, compass, scale, year ribbon); territories colour in; places appear on their words; a route to the goal

## 11. campaign battle map

**Shows:** routes and three clashes on their words, each with a push-back and a stamp

**Source:** zorawar-v6, scene `ladakh`, film time 34.2-38.2 s.

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 34.2-38.2 | MAP: over the passes into the Suru valley and on to Leh, three clashes on the way | - | gust |

**Blocks:** `PLACES`, `arrow`, `campaignMap`, `card`, `clash`, `drawArrow`, `gust`, `kw`, `label`, `labelIn`, `leh`, `loss`, `northArrow`, `place`, `place_`, `pushBack`, `sfx`, `shot`, `stamp`, `stampIn`, `unit`

**Code** (`kit/fixtures/zorawar/scenes.mjs:259-280`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:259-280 -->
```js
    // C — MAP: over the passes into the Suru valley and on to Leh, three clashes on the way
    const M = campaignMap('l-map', [74.9, 78.2, 32.9, 35.25], [40, 520, 1000], RIVERS);
    const at = (name) => M.pt(...PLACES[name]);
    const [kx, ky] = at('kishtwar'), [sx, sy] = at('suru'), [lx, ly] = at('leh');
    const C = shot(S, 'C', tC, tD, { layers: [
      [1, `${M.svg}${label('l-reg', ...M.pt(34.78, 76.95), 'लद्दाख़', 96, { fill: '#e8f6f2' })}${place_('l-kw', kx, ky, '')}${place_('l-leh', lx, ly, 'लेह', { size: 84, dy: -40, r: 20 })}
        ${arrow('l-ar1', [[kx, ky - 20], M.pt(33.8, 75.72), [sx - 8, sy + 28]], 'us', 34)}${arrow('l-ar2', [[sx + 24, sy - 6], M.pt(34.47, 76.4), M.pt(34.24, 76.95), [lx - 48, ly + 12]], 'us', 34)}
        ${unit('l-l1', 'ladakh', 'infantry', ...M.pt(34.55, 76.2), 20, 0.56)}${unit('l-l2', 'ladakh', 'infantry', ...M.pt(34.45, 76.85), -12, 0.56)}${unit('l-l3', 'ladakh', 'infantry', ...M.pt(34.06, …
        ${unit('l-u1', 'us', 'infantry', kx + 34, ky + 6, -74, 0.6)}${unit('l-u2', 'us', 'infantry', kx - 4, ky + 74, -74, 0.54)}${unit('l-u3', 'us', 'cavalry', kx + 100, ky + 66, -74, 0.5)}
        ${stamp('l-s1', ...M.pt(34.42, 76.06), 'clash', 1)}${stamp('l-s2', ...M.pt(34.36, 76.66), 'clash', 1)}${stamp('l-s3', ...M.pt(34.13, 77.22), 'clash', 1)}
        ${card('l-cdU', 800, 1180, 'us')}${card('l-cdL', 900, 600, 'ladakh')}${northArrow(120, 620)}`],
    ] });
    drift_(C, tC, tD);
    labelIn(S, 'l-reg', r2(tC + 0.15)); drawArrow(S, 'l-ar1', r2(tC + 0.05), r2(w('उतरे') - tC - 0.05));
    place(S, 'l-u1', r2(tC + 0.25), 1.2, [sx - 20, sy + 80, -80]); place(S, 'l-u2', r2(tC + 0.4), 1.3, [sx - 70, sy + 160, -78]); place(S, 'l-u3', r2(tC + 0.5), 1.35, [sx + 50, sy + 165, -70]);
    drawArrow(S, 'l-ar2', w('सुरु'), 0.9);
    stampIn(S, 'l-s1', w('सुरु') + 0.12); pushBack(S, ['l-l1'], ['l-u1'], r2(w('सुरु') + 0.1), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l1', w('सुरु') + 0.2, 0.55, 0.4);
    place(S, 'l-u1', w('घाटी'), 0.75, [...M.pt(34.42, 76.6), -8]); place(S, 'l-u2', w('घाटी') + 0.05, 0.8, [...M.pt(34.34, 76.3), -20]); place(S, 'l-u3', w('घाटी') + 0.1, 0.8, [...M.pt(34.2, 76.55), - …
    stampIn(S, 'l-s2', w('से') + 0.08); pushBack(S, ['l-l2'], ['l-u2'], r2(w('से') + 0.04), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l2', w('से') + 0.15, 0.55, 0.4);
    stampIn(S, 'l-s3', w('तक') + 0.1); pushBack(S, ['l-l3'], ['l-u3'], r2(w('तक') + 0.06), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l3', w('तक') + 0.18, 0.55, 0.35); labelIn(S, 'l-leh-t …
    gust(S, tC);
    sfx(S, 'drum', tC + 0.05, 0.3, { len: 2.4, fout: 0.8 });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex11-campaign-battle-map-strip.jpg)

![frame 0035](../refs/frames/zorawar-v6-ex11-campaign-battle-map-0035.jpg)
![frame 0036](../refs/frames/zorawar-v6-ex11-campaign-battle-map-0036.jpg)

**Why it works**

- The route draws first and the blocks follow it, so who moves where reads in a second.
- Each clash pushes the defender back along the arrow and ends in a stamp; every move lands on its spoken word.
- The board uses the film's one legend of colours and stays inside the action band.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L05** Arrows point where the blocks go, with the head on the last segment.; **L03** Advancing armies push the others back:; **C10** On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside...


## 16. march on the map

**Shows:** a fast march with a day counter

**Source:** zorawar-v6, scene `ladakh`, film time 46.0-49.3 s.

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| G | 46.0-49.3 | MAP: the fast march back over the mountains, ten days | - | whip |

**Blocks:** `arrow`, `campaignMap`, `card`, `clash`, `dayWheel`, `drawArrow`, `kw`, `label`, `labelIn`, `loss`, `northArrow`, `place`, `place_`, `pushBack`, `sfx`, `shot`, `unit`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:322-337`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:322-337 -->
```js
    // G — MAP: the fast march back over the mountains, ten days
    const N = campaignMap('l-map2', [74.9, 78.2, 32.9, 35.25], [40, 520, 1000], RIVERS);
    const G = shot(S, 'G', tG, tH, { layers: [
      [1, `${N.svg}${label('l-reg2', ...N.pt(34.78, 76.95), 'लद्दाख़', 96, { fill: '#e8f6f2' })}${place_('l-kw2', kx, ky, '')}${place_('l-leh2', lx, ly, 'लेह', { size: 84, dy: -40, r: 20 })}
        ${arrow('l-ar3', [[kx + 18, ky - 4], N.pt(33.6, 76.28), N.pt(33.46, 76.86), N.pt(33.74, 77.2), [lx - 16, ly + 52]], 'us', 38)}
        ${unit('l-r1', 'ladakh', 'infantry', lx - 96, ly - 8, 10, 0.52)}${unit('l-r2', 'ladakh', 'infantry', lx + 96, ly - 20, -14, 0.52)}${unit('l-v1', 'us', 'cavalry', kx + 40, ky + 10, -30, 0.62)}$ …
        ${clash(S, lx - 20, ly + 6, tHit, 0.7, ['l-r1', 'l-r2'], { silent: true })}${dayWheel(S, 'l-day', 860, 1230, 10, w('दस') - 0.2, r2(tHit - w('दस') + 0.2))}${card('l-cdU2', 200, 930, 'us')}${car …
    ] });
    labelIn(S, 'l-reg2', r2(tG + 0.05), 0.2); labelIn(S, 'l-leh2-t', r2(tG + 0.1), 0.2);
    drawArrow(S, 'l-ar3', r2(tG + 0.1), r2(tHit - tG - 0.1), { ease: 'sine.inOut' });
    place(S, 'l-v1', r2(tG + 0.25), 0.7, [...N.pt(33.6, 76.35), 10], 'none'); place(S, 'l-v1', r2(tG + 0.95), 0.75, [...N.pt(33.5, 76.9), -14], 'none'); place(S, 'l-v1', r2(tG + 1.7), r2(tHit - tG - 1 …
    place(S, 'l-v2', r2(tG + 0.4), 0.8, [...N.pt(33.46, 76.15), 5], 'none'); place(S, 'l-v2', r2(tG + 1.2), 0.75, [...N.pt(33.42, 76.72), 0], 'none'); place(S, 'l-v2', r2(tG + 1.95), r2(tHit - tG - 1. …
    pushBack(S, ['l-r1', 'l-r2'], ['l-v1', 'l-v2'], r2(tHit + 0.05), { dir: [0.6, -0.8], dist: 110, silent: true, d: 0.8 }); loss(S, 'l-r1', tHit + 0.18, 0.5, 0.4); loss(S, 'l-r2', tHit + 0.23, 0.5, 0 …
    whip(S, tG, F, G, 'x', -1);
    kw(S, 'k7', w('पहाड़'), r2(tH - w('पहाड़')), 'पहाड़ लाँघकर', { dark: true });
    sfx(S, 'gallopBed', tG, 0.28, { len: r2(tH - tG), fout: 0.4 }); sfx(S, 'slash', tHit + 0.05, 0.45);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex16-march-on-the-map-strip.jpg)

![frame 0047](../refs/frames/zorawar-v6-ex16-march-on-the-map-0047.jpg)
![frame 0048](../refs/frames/zorawar-v6-ex16-march-on-the-map-0048.jpg)

**Why it works**

- A route arrow draws across the map and the army marker runs along it while a day counter counts up.
- The map is the same parchment as before, so the viewer already knows how to read it.
- The counter renders on every frame and lands on the spoken number of days.

**Rules it satisfies:** **L05** Arrows point where the blocks go, with the head on the last segment.; **L04** A campaign map is a parchment map with:; **C05** Every counter, number and label the script shows has a box with width and height at its time;


## 21. supply line breaks

**Shows:** a map: snow over the passes; the supply line greys and breaks

**Source:** zorawar-v6, scene `winter`, film time 96.0-98.6 s.

**Served the line:** "पर फिर आई, तिब्बत की सर्दी। बर्फ़ ने सारे दर्रे बंद कर दिए। रसद ख़त्म होने लगी… पाले से सैनिकों की उँगलियाँ जवाब देने लगीं। गर्मी के लिए, उन्होंने अपनी बंदूक़ों…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 96.0-100.4 | MAP: snow over the passes; the supply line from Ladakh greys and breaks | - | gust |

**Blocks:** `PLACES`, `arrow`, `card`, `drawArrow`, `gust`, `label`, `labelIn`, `leh`, `loss`, `place_`, `shot`, `snow`, `taklakot`, `unit`

**Code** (`kit/fixtures/zorawar/scenes.mjs:607-631`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:607-631 -->
```js
    // B — MAP: snow over the passes; the supply line from Ladakh greys and breaks
    const M = tibetMap('s-map');
    const at = (name) => M.pt(...PLACES[name]);
    const [lx, ly] = at('leh'), [gx, gy] = at('gartok'), [kx, ky] = at('taklakot'), [tx, ty] = at('tirthapuri');
    const supply = [[lx + 22, ly + 16], M.pt(33.35, 78.5), M.pt(32.55, 79.55), [gx - 8, gy - 6], [tx - 4, ty + 6], [kx - 22, ky - 24]];
    const ice = [[33.95, 79.15], [33.7, 78.35], [33.05, 77.9], [32.5, 78.75], [31.95, 79.35], [30.95, 80.15], [32.75, 80.2], [31.55, 80.9]].map(([la, lo], i) => { const [x, y] = M.pt(la, lo); return ` …
    const B = shot(S, 'B', tB, tD, { layers: [
      [1, `${M.svg}<rect id="s-white" x="-900" y="-400" width="2900" height="2800" fill="#eef4fc" opacity="0"/>

        <g id="s-supG">${arrow('s-sup', supply, '#8a8a92', 28)}</g><g id="s-supO">${arrow('s-sup2', supply, 'us', 28)}</g>
        ${unit('s-u1', 'us', 'infantry', kx - 6, ky - 4, 60, 0.5)}${unit('s-u2', 'us', 'infantry', tx - 14, ty + 24, 48, 0.46)}${unit('s-u3', 'us', 'cavalry', gx + 4, gy + 22, 20, 0.44)}
        ${ice}
        ${label('s-lad', ...M.pt(34.47, 77.78), 'लद्दाख़', 66, { fill: '#e8f6f2' })}${label('s-tib', ...M.pt(32.55, 81.25), 'तिब्बत', 92, { fill: '#e8eefc' })}${place_('s-leh', lx, ly, '')}${place_('s …
        <g id="s-brk" transform="translate(${r1((gx + M.pt(32.55, 79.55)[0]) / 2)},${r1((gy + M.pt(32.55, 79.55)[1]) / 2)})"><g id="s-x" opacity="0"><circle r="58" fill="#fff6dc" stroke="${OL}" stroke …
        ${card('s-cdU', 205, 1190, 'us')}`],
    ] });
    drift_(B, tB, tD);
    labelIn(S, 's-lad', r2(tB + 0.05), 0.2); labelIn(S, 's-tib', r2(tB + 0.1), 0.2); labelIn(S, 's-tak-t', r2(tB + 0.15), 0.2);
    drawArrow(S, 's-sup', r2(tB + 0.02), 0.05, { silent: true }); drawArrow(S, 's-sup2', r2(tB + 0.02), 0.05, { silent: true });
    S.J(`tl.fromTo('#s-white', { opacity: 0 }, { opacity: 0.4, duration: ${r2(tC - tB)}, ease: 'power1.in', immediateRender: false }, ${tB});
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `tl.fromTo('#s-ic${i}', { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)', immediateRender: false }, ${r2(w('ने') + …
      tl.fromTo('#s-supO', { opacity: 1 }, { opacity: 0, duration: 0.4, immediateRender: false }, ${w('बंद')});
      tl.fromTo('#s-x', { attr: { transform: 'scale(2.2)' }, opacity: 0 }, { attr: { transform: 'scale(1)' }, opacity: 1, duration: 0.2, ease: 'power3.in', immediateRender: false }, ${r2(w('कर') - 0.1 …
    loss(S, 's-u1', w('कर') + 0.2, 0.74, 0.5); loss(S, 's-u2', w('दिए') + 0.1, 0.74, 0.5); loss(S, 's-u3', w('दिए') + 0.2, 0.74, 0.4);
    gust(S, tB);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex21-supply-line-breaks-strip.jpg)

![frame 0136](../refs/frames/zorawar-v6-ex21-supply-line-breaks-0136.jpg)
![frame 0137](../refs/frames/zorawar-v6-ex21-supply-line-breaks-0137.jpg)

**Why it works**

- Snow fades over the passes on the map, so winter is shown as a change of the same map.
- The supply arrow greys and breaks, so the cause of the hardship is drawn before it is told.
- The route and labels keep the film's legend.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L05** Arrows point where the blocks go, with the head on the last segment.; **L06** Each battle's `outcome` decides the picture:


- [42. the gateway](places.md#42-the-gateway): a thousand years of invasions through one gate, then the gate is locked

## 44. the rise on the map

**Shows:** a map of the rise: battle after battle, a counter

**Source:** nalwa-v5, scene `rise`, film time 60.0-78.0 s. Also: section 4 RISE (1690-1763).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| throne | 59.4-62.0 | the throne room: his name appears over the darbar | - | scene cut |
| map | 62.0-82.0 | a parchment map of Punjab: Kasur at fifteen (1807), then Attock, Multan and Kashmir taken in their years, a counter that runs to 20+ battles, and the Hari Singhi rupee at the end | - | cut |

**Blocks:** `P`, `counter`, `pop`, `sfx`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1690-1714`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1690-1714 -->
```js
// ======================= 4. RISE: the map — Kasur at fifteen; Attock, Multan, Kashmir; 20+ battles; the Hari Singhi rupee =======================
{
  const pre = 'r';
  const T0 = OFF.rise;
  const D = DUR.rise;
  const L = cityXY('lahore');
  // [city, year, design time the city is taken]
  const legs = [['kasur', 1807, 4.4], ['attock', 1813, 9.1], ['multan', 1818, 9.7], ['kashmir', 1819, 10.6]];
  const T_COUNT = 12.6, T_COIN = 18.2;
  let routes = '', marks = '', years = '', rj = '';
  legs.forEach(([c, y, t], i) => {
    const P = cityXY(c);
    const mid = [r1((L[0] + P[0]) / 2 + (P[1] - L[1]) * 0.12), r1((L[1] + P[1]) / 2 - (P[0] - L[0]) * 0.12)];
    const len = Math.round(Math.hypot(P[0] - L[0], P[1] - L[1]) * 1.08);
    routes += `<path id="r-rt${i}" d="M${L[0]},${L[1]} Q${mid[0]},${mid[1]} ${P[0]},${P[1]}" fill="none" stroke="${SAFF}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${len}" stroke-dasho …
    marks += swordsMark(`r-m${i}`, P[0], P[1] - 4, 1.1);
    years += `<g transform="translate(540,1400)"><text id="r-y${i}" x="0" y="40" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="120" fill="#7a2a10" opacity="0">${y}</text></g>` …
    rj += `tl.fromTo('#r-rt${i}', { attr: { 'stroke-dashoffset': ${len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.45, ease: 'power2.inOut', immediateRender: false }, ${r1(t - 0.45)});
      pop('#r-m${i}', ${t}, 1.3); tl.set('#r-m${i}', { opacity: 1 }, ${r1(t + 0.25)}); grow('#r-m${i}', ${r1(t + 0.2)}, 1.3, 1, 0.2, 'power2.out');
      ${i ? `hide('#r-y${i - 1}', ${t});` : `tl.fromTo('#r-ybox', { opacity: 0 }, { opacity: 0.92, duration: 0.2, immediateRender: false }, ${t});`} show('#r-y${i}', ${t}); grow('#r-y${i}', ${t}, 1.25 …
      `;
    sfx(i % 2 ? 'drum' : 'boom', T0 + t, i % 2 ? 0.5 : 0.65);
    sfx('whoosh', T0 + t - 0.4, 0.35);
  });
  // 20+ battles: the counter runs up while battle markers light up across the frontier
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex44-the-rise-on-the-map-strip.jpg)

![frame 0106](../refs/frames/nalwa-v5-ex44-the-rise-on-the-map-0106.jpg)
![frame 0114](../refs/frames/nalwa-v5-ex44-the-rise-on-the-map-0114.jpg)

**Why it works**

- A year counter and a battle counter turn on the spoken numbers, so the rise is counted on the map.
- Each battle lands on its place with a mark, in the same legend as the rest of the film.
- The map is a period parchment with rivers and ranges and no modern borders.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L05** Arrows point where the blocks go, with the head on the last segment.; **C05** Every counter, number and label the script shows has a box with width and height at its time;


## 45. frontier sweep

**Shows:** the frontier line sweeps west to the mouth of the pass

**Source:** nalwa-v5, scene `peshawar`, film time 102.0-112.0 s. Also: section 6 PESHAWAR (1920-1954).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| map | 102.0-112.7 | a close map of Attock, Nowshera and Peshawar; an orange frontier line sweeps west and a fort mark appears at the mouth of the Khyber | - | cut |

**Blocks:** `P`, `cam`, `camC`, `kw`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1920-1944`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1920-1944 -->
```js
// ======================= 6. PESHAWAR 1834: the frontier line sweeps west to the mouth of the Khyber =======================
{
  const pre = 'p';
  const T0 = OFF.peshawar;
  const pts = ['kashmir', 'attock', 'nowshera', 'peshawar', 'jamrud'].map(cityXY);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  len = Math.round(len + 10);
  const P = cityXY('peshawar'), J = cityXY('jamrud'), A = cityXY('attock');
  const fortIcon = `<g transform="translate(${P[0]},${P[1] + 6}) scale(0.32)">
      <rect x="-120" y="-120" width="240" height="120" fill="#b8865a" class="ol"/>${[-120, -60, 0, 60].map((x) => `<rect x="${x + 6}" y="-146" width="40" height="28" fill="#c89868" class="ol" style="s …
      <path d="M-40,0 L-40,-60 Q0,-100 40,-60 L40,0 Z" fill="#3a2418"/></g>`;
  const svg = `
      <g id="p-cam">
        ${mapBase('p')}
        <path id="p-line" d="M${pts.map((p) => p.join(',')).join(' L')}" fill="none" stroke="${SAFF}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len}" stroke- …
        ${fortIcon}
        <g transform="translate(${P[0] - 2},${P[1] - 40})"><g id="p-flag" opacity="0">${nishan('p-ns', 0, 0, 0.16)}</g></g>
        <g transform="translate(${J[0]},${J[1]})"><circle id="p-pulse" r="40" fill="url(#glowL)" opacity="0"/></g>
      </g>
      ${vignette()}
      <rect id="p-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('p-k1', 0.3, 3.0, 'पेशावर · 1834', 0, true).replace('<span class="ln">', '<span class="ln" style="display:inline-block;background:rgba(240,222,180,.96);border:4px solid #8a5a2a;borde …
  const js = `
      camTo('#p-cam', 0, 3.4, camC(1.7, ${A[0]}, ${A[1]}), camC(1.9, ${P[0]}, ${P[1] + 40}), 'power1.inOut');
      tl.fromTo('#p-line', { attr: { 'stroke-dashoffset': ${len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: 2.6, ease: 'power1.inOut', immediateRender: false }, 0.6);
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex45-frontier-sweep-strip.jpg)

![frame 0144](../refs/frames/nalwa-v5-ex45-frontier-sweep-0144.jpg)
![frame 0149](../refs/frames/nalwa-v5-ex45-frontier-sweep-0149.jpg)

**Why it works**

- One line sweeping west makes a political change readable in a second.
- The place names appear as the line reaches them.
- The same map style as before, so the viewer already knows how to read it.

**Rules it satisfies:** **L04** A campaign map is a parchment map with:; **L05** Arrows point where the blocks go, with the head on the last segment.


Seen in: nalwa-v5, zorawar-v6.
