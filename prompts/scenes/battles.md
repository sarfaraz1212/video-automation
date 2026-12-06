# Scene examples: Battles

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

- [11. campaign battle map](maps.md#11-campaign-battle-map): routes and three clashes on their words, each with a push-back and a stamp

## 12. battle beat, ground

**Shows:** the board holds at least 1.0 s after the push-back; a strong whip-pan hit; the ground fight (2+ falls, leader recoil, punch-in, fire if stormed)

**Source:** zorawar-v6, scene `ladakh`, film time 38.2-39.7 s. Also: ladakh H (338-351, 49.3-50.9 s); baltistan F (463-475, 68.1-69.8 s); tibet D (555-573, 87.4-90.3 s).

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| D | 38.2-39.7 | battle after battle (v6 battle beat): the board held the last clash; a hard whip-pan, and the Dogra ranks run into the Ladakhi line | - | strong whip |

**Blocks:** `banner`, `clash`, `ground`, `groundFight`, `kw`, `sfx`, `shake`, `sky`, `whip`

**Code** (`kit/fixtures/zorawar/scenes.mjs:281-295`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:281-295 -->
```js
    // D — battle after battle (v6 battle beat): the board held the last clash; a hard whip-pan, and the Dogra ranks run into the Ladakhi line
    const D = groundFight(S, 'D', tD, tE, {
      back: [
        [0, himal('l-D', { sky: ['#20407a', '#6a94cc', '#e0d4c0'] })],
        [0.4, range2(111, 1150, { rock: '#9a8270', shade: '#7a6658', line: 0.25 })],
        [0.7, `<path d="M-900,1300 L200,1250 L700,1196 L1300,1230 L2000,1300 L2000,2600 L-900,2600 Z" fill="#b09676"/>${banner('l-lb', 880, 1290, 0.5, true, '#2f7f6f', '#f2c230')}`],
      ],
      ground: { y: 1540, col: '#b89e78', seed: 112 }, atk: { type: 'dogra', weapon: (i) => (i % 2 ? 'sword' : 'spear') }, def: { type: 'ladakhi', weapon: (i) => (i % 2 ? 'spear' : 'sword') },
      hero: true, leader: { pal: LEAD.ladakhi },
    });
    S.J(`wave('#l-lb-flag', ${tD}, ${r2(tE - tD)}, 6);`);
    whip(S, tD, C, D, 'x', 1, { strong: true });
    shake(S, w('जंग'), 14, 6);
    kw(S, 'k4', tD, r2(tE - tD), 'एक के बाद एक जंग');
    sfx(S, 'volley', tD + 0.2, 0.4, { len: 1.4, fout: 0.5 }); sfx(S, 'impact', tD, 0.4);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex12-battle-beat-ground-strip.jpg)

![frame 0038](../refs/frames/zorawar-v6-ex12-battle-beat-ground-0038.jpg)
![frame 0039](../refs/frames/zorawar-v6-ex12-battle-beat-ground-0039.jpg)

**Why it works**

- The board holds past the push-back, so the result is read before the cut.
- A strong whip-pan hit carries the eye from the board down to the ground, where the fight has falls, a leader recoil and a punch-in with blur.
- The fight lasts at least 1.5 s and every blow has a sound.

**Rules it satisfies:** **L02** Every push-back on a board is followed by its fight.; **L03** Advancing armies push the others back:; **L36** Every visible action has a sound, and every sound has an action.; **C07** A key fight uses slow motion, a punch-in or a follow-cam, with a leader recoil;


## 13. fight on the map

**Shows:** the fight on the campaign map itself (14 a side, falls, swords, dust, a rout), with the camp burning; no cut-away

**Source:** zorawar-v6, scene `tibet`, film time 79.0-87.4 s. Also: legacy B (896-920, mapFight at 906; 149.7-155.1 s).

**Served the line:** "अठारह सौ इकतालीस। अब निशाना था… तिब्बत! क़रीब चार हज़ार सैनिक… डोगरा, लद्दाख़ी और बाल्टी, तीन टुकड़ियों में आगे बढ़े। रुदोक… गारतोक… मानसरोवर और कैलाश की धरती। …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 79.0-87.4 | MAP of western Tibet: three columns, one by Rudok, meet at Gartok; on past Manasarovar under Kailash | - | gust |

**Blocks:** `arrow`, `card`, `clash`, `drawArrow`, `label`, `labelIn`, `leh`, `loss`, `man`, `mapFight`, `northArrow`, `place`, `place_`, `pushBack`, `shot`, `unit`

**Code** (`kit/fixtures/zorawar/scenes.mjs:521-545`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:521-545 -->
```js
    const C = shot(S, 'C', tC, tD, { layers: [
      [1, `${M.svg}${label('t-lad', ...M.pt(34.47, 77.78), 'लद्दाख़', 66, { fill: '#e8f6f2' })}${label('t-tib', ...M.pt(32.55, 81.25), 'तिब्बत', 92, { fill: '#e8eefc' })}
        ${kailashMark(ax, ay - 12)}${place_('t-leh', lx, ly, '')}${place_('t-rud', rx, ry, 'रुदोक', { size: 62, dx: 66, dy: -40 })}${place_('t-gar', gx, gy, 'गारतोक', { size: 62, dx: -150, dy: 84 })}$ …
        ${label('t-man', 950, my + 34, 'मानसरोवर', 50, { fill: '#e8f8ff', stroke: '#123a52' })}${label('t-kai', ax + 96, ay - 52, 'कैलाश', 58)}
        ${arrow('t-a1', [[lx + 26, ly - 4], M.pt(33.92, 78.35), M.pt(33.72, 79.0), [rx - 30, ry - 6]], 'us', 28)}${arrow('t-a2', [[rx + 8, ry + 34], M.pt(32.85, 80.0), [gx + 10, gy - 40]], 'us', 28)}
        ${arrow('t-a3', [[lx + 24, ly + 22], M.pt(33.45, 78.45), M.pt(32.75, 79.45), [gx - 32, gy - 30]], 'us', 28)}${arrow('t-a4', [[lx + 4, ly + 34], M.pt(32.95, 78.1), M.pt(32.1, 78.95), M.pt(31.8, …
        ${arrow('t-a5', [[gx + 18, gy + 30], [tx - 6, ty - 4], M.pt(30.9, 80.98), [kx - 18, ky - 26]], 'us', 28)}
        ${unit('t-e1', 'tibet', 'infantry', gx + 26, gy + 4, 36, 0.46)}
        ${unit('t-u1', 'us', 'cavalry', lx + 34, ly - 12, 14, 0.42)}${unit('t-u3', 'us', 'infantry', lx + 40, ly + 30, 34, 0.42)}${unit('t-u4', 'us', 'infantry', lx + 4, ly + 52, 56, 0.42)}
        ${clash(S, gx + 14, gy - 8, tg0, 0.8, ['t-e1'], { silent: true, k: 0.8 })}${clash(S, kx - 26, ky - 8, tk0, 0.8, ['t-e1'], { silent: true, k: 0.8 })}
        ${mapFight(S, 't-mf', { x: gx + 8, y: gy - 4, dir: [0.9, 0.4], t0: r2(tg0 - 0.45), t1: tF1e, rout: 2.25, burn: [[gx + 34, gy - 2, 0.3], [gx - 6, gy + 24, 0.26], [gx + 12, gy - 30, 0.22]], burn …
        ${card('t-cdU', 205, 1190, 'us')}${card('t-cdT', 905, 560, 'tibet')}${northArrow(985, 790)}`],
    ] });
    drift_(C, tC, tD);
    labelIn(S, 't-lad', r2(tC + 0.1)); labelIn(S, 't-tib', r2(tC + 0.35));
    drawArrow(S, 't-a1', r2(tC + 0.1), r2(w('रुदोक') - tC - 0.1)); drawArrow(S, 't-a3', r2(tC + 0.25), r2(w('गारतोक') - tC - 0.25), { silent: true }); drawArrow(S, 't-a4', r2(tC + 0.4), r2(w('गारतोक') …
    place(S, 't-u1', r2(tC + 0.35), r2(w('रुदोक') - tC - 0.3), [rx - 56, ry - 8, 14]); place(S, 't-u3', r2(tC + 0.5), r2(w('गारतोक') - tC - 0.4), [gx - 62, gy - 78, 44]); place(S, 't-u4', r2(tC + 0.65 …
    labelIn(S, 't-rud-t', w('रुदोक'));
    drawArrow(S, 't-a2', r2(w('रुदोक') + 0.2), r2(w('गारतोक') - w('रुदोक') - 0.2));
    place(S, 't-u1', r2(w('रुदोक') + 0.3), r2(w('गारतोक') - w('रुदोक') - 0.15), [gx - 8, gy - 84, 68]);
    labelIn(S, 't-gar-t', w('गारतोक'));
    pushBack(S, ['t-e1'], ['t-u1', 't-u3', 't-u4'], r2(tg0 + 0.05), { dir: [0.3, 0.9], dist: 60, d: 0.4, loss: 0.7, follow: 0.3, silent: true });
    place(S, 't-e1', r2(tg0 + 1.7), 0.9, [tx + 62, ty + 30, 52]); place(S, 't-e1', r2(tg0 + 2.7), 1.2, [kx + 34, ky - 4, 74]);   // v6 (Razz): it stays and fights on the map until the melee breaks
    const tMan = r2(tF1e + 0.05);   // the map comes back after the Gartok fight
    labelIn(S, 't-man', tMan);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex13-fight-on-the-map-strip.jpg)

![frame 0122](../refs/frames/zorawar-v6-ex13-fight-on-the-map-0122.jpg)
![frame 0126](../refs/frames/zorawar-v6-ex13-fight-on-the-map-0126.jpg)

**Why it works**

- The whole battle is fought on the campaign map: 14 men a side, falls, swords, dust and a rout, with no cut-away to a separate fight scene.
- The map shot stays up until the fight ends; fire spreads on the camp because the place was stormed.
- Razz's note: fight only on the map, no dedicated fight scene outside of it.

**Rules it satisfies:** **L01** A battle in mode `map` is fought on the campaign map:; **L06** Each battle's `outcome` decides the picture:; **L36** Every visible action has a sound, and every sound has an action.


## 23. the enemy arrives

**Shows:** a large army crests a ridge at dawn; a long horn at the blower's mouth

**Source:** zorawar-v6, scene `winter`, film time 107.5-112.4 s.

**Served the line:** "पर फिर आई, तिब्बत की सर्दी। बर्फ़ ने सारे दर्रे बंद कर दिए। रसद ख़त्म होने लगी… पाले से सैनिकों की उँगलियाँ जवाब देने लगीं। गर्मी के लिए, उन्होंने अपनी बंदूक़ों…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| F | 107.5-109.8 | MAP: a large army comes from the Lhasa side, east | - | gust |
| G | 109.8-112.4 | they crest the ridge at dawn under plain banners; a long horn sounds | - | whip |

**Blocks:** `arrow`, `card`, `drawArrow`, `formation`, `gust`, `horn`, `label`, `labelIn`, `place`, `place_`, `sfx`, `shot`, `unit`

**Code** (`kit/fixtures/zorawar/scenes.mjs:679-696`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:679-696 -->
```js
    // F — MAP: a large army comes from the Lhasa side, east
    const N = tibetMap('s-map2');
    const east = formation(9, 'line', 1330, 760, { rows: 3, gap: 118, rowGap: 92 });
    const F = shot(S, 'F', tF, tG, { layers: [
      [1, `${N.svg}<rect x="-900" y="-400" width="2900" height="2800" fill="#eef4fc" opacity="0.32"/>${label('s-tib2', ...M.pt(33.85, 80.15), 'तिब्बत', 92, { fill: '#e8eefc' })}
        ${place_('s-gar2', gx, gy, '')}${place_('s-tak2', kx, ky, 'तकलाकोट', { size: 58, dx: -156, dy: 40 })}
        ${label('s-lh', 896, 826, 'ल्हासा से', 62, { fill: '#e8eefc' })}
        ${arrow('s-ae', [[1180, 880], [990, 990], [kx + 76, ky - 96]], 'tibet', 52)}
        ${unit('s-w1', 'us', 'infantry', kx - 20, ky - 6, 60, 0.4)}${unit('s-w2', 'us', 'infantry', tx - 34, ty + 20, 48, 0.36)}
        ${east.map(([x, y], i) => unit(`s-t${i}`, 'tibet', i % 4 === 3 ? 'cavalry' : 'infantry', x, y, 18, 0.62)).join('')}
        ${card('s-cdT', 905, 545, 'tibet', 'तिब्बती फ़ौज')}${card('s-cdU2', 205, 1190, 'us')}`],
    ] });
    drift_(F, tF, tG);
    labelIn(S, 's-tib2', r2(tF + 0.05), 0.2); labelIn(S, 's-tak2-t', r2(tF + 0.1), 0.2); labelIn(S, 's-lh', w('ल्हासा'));
    drawArrow(S, 's-ae', w('ऊपर'), r2(w('एक') - w('ऊपर') + 0.2));
    east.forEach(([x, y], i) => place(S, `s-t${i}`, r2(w('ल्हासा') - 0.1 + (i % 3) * 0.1 + Math.floor(i / 3) * 0.05), r2(tG - w('ल्हासा') - 0.15), [x - 415, y + 190, 22], 'power1.out'));
    gust(S, tF);
    sfx(S, 'horn', w('ल्हासा'), 0.24, { len: 2.4, fout: 0.8 });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex23-the-enemy-arrives-strip.jpg)

![frame 0149](../refs/frames/zorawar-v6-ex23-the-enemy-arrives-0149.jpg)
![frame 0150](../refs/frames/zorawar-v6-ex23-the-enemy-arrives-0150.jpg)

**Why it works**

- A large army crests the ridge rank on rank, back ranks smaller, past both frame edges.
- The long horn is at the blower's mouth and its sound lands on the crest.
- Dawn light and haze give depth behind the ranks.

**Rules it satisfies:** **L08** An army on the ground has:; **L12** Faces are never covered by props or titles.; **L36** Every visible action has a sound, and every sound has an action.


## 35. cavalry charge

**Shows:** a charge from left to right, in depth lanes

**Source:** akali-v9, scene `wins`, film time 165.5-169.8 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| L | 165.5-169.8 | the Akalis charge the broken wall left to right in depth lanes, dust rising, the Akali ji at the front | - | cut |

**Blocks:** `FIG`, `field`, `sky`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1374-1383`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1374-1383 -->
```js
  // ---- L: the charge, left to right, in depth
  const LX = 660, LY = 1230, LS = 0.84;
  const crow = (k, y, s, n, x0, dx, o = {}) => `<g id="wins-c${k}"><g id="wins-cb${k}">${[...Array(n)].map((_, i) => person(`wins-c${k}p${i}`, { x: r1(x0 + i * dx), y: r1(y + (i % 2) * 10), s, pal: 'n …
  c.svg += `<g id="wins-l" opacity="0"><g id="wins-lcam" transform="${camT(1, 540, 1150)}">${sky('skyl', [[0, '#4a2c28'], [0.55, '#cc7640'], [1, '#e8ac70']])}${clouds('wins-lcl', 6, 360, 900, 0.65)}
    ${ART.field(1200, '#a87c48', '#7a562e')}${ART.fort('wins-fl2', LX, LY, LS, { base: '#c4905a', gate: false })}
    ${dusts('wins-ld', [[200, 1300], [520, 1320], [780, 1290], [140, 1480], [520, 1500], [880, 1470], [300, 1740], [760, 1760]], 130)}
    ${nishan(60, 1330, 0.4, 'wins-ln0')}${crow(0, 1318, FIG('sikh', 0.34), 7, -520, 150)}
    ${nishan(330, 1480, 0.55, 'wins-ln1')}${crow(1, 1475, FIG('sikh', 0.47), 6, -600, 210)}
    ${crow(2, 1665, FIG('sikh', 0.63), 4, -640, 300)}
    <g id="wins-lk">${shadow(250, 1900, 170)}${person('wins-lph', { x: 250, y: 1890, s: 0.82, pal: 'phula', item: 'sword', pose: 'swordUp' })}</g></g></g>`;
```

**Frames:**

![strip](../refs/frames/akali-v9-ex35-cavalry-charge-strip.jpg)

![frame 0246](../refs/frames/akali-v9-ex35-cavalry-charge-0246.jpg)
![frame 0248](../refs/frames/akali-v9-ex35-cavalry-charge-0248.jpg)

**Why it works**

- The charge runs in separate depth lanes, nearest figures lowest and largest, so nothing overlaps at random.
- Dust and a shout line on the screen carry the speed.
- A broken wall behind shows what the charge is for.

**Rules it satisfies:** **C08** A charge runs in separate depth lanes, nearest rider lowest and largest, with no random overlap between riders.; **L35** One walk for every walker:; **L08** An army on the ground has:


## 38. full battle

**Shows:** the full battle treatment (Nowshera)

**Source:** akali-v9, scene `nowshera`, film time 226.0-251.0 s. Also: Nalwa v5 nowshera, section 5 (1764-1919, 82.5-102 s).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| guns | 224.0-227.0 | the Ghazi guns on the hill top, a puff of smoke | - | cut |
| council | 227.0-231.0 | the Akali ji and the Maharaja on the plain: 'wait until our guns come' | - | cut |
| anger | 231.0-241.0 | the Akali ji in close-up, red sky and rays: 'get out of the way' | punch-in | cut |
| prayer | 241.0-245.0 | he prays before the line, a blue light around him | - | dissolve |
| charge | 245.0-251.0 | the charge up the hill in depth lanes, dust and the Akali ji on his white horse | - | cut |

**Blocks:** `cam`, `drift`, `puff`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1690-1714`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1690-1714 -->
```js
  // ================ timeline ================
  c.s('wind', 0, 0.12, { bed: 1, dur: hari, fo: 1 }); c.s('drums', 0.1, 0.12, { bed: 1, dur: nm, fo: 1.2 });
  // 1 map
  const brk = r2(Math.max(2.6, pul + 0.3));
  const bw = r2(Math.max(brk + 1.15, tod + 0.4));
  c.cam(0, Math.max(1.4, pul - 0.1), [1.0, 540, 1000], [2.45, ax + 20, ay - 6], 'power2.inOut', '#ns-mcam');
  c.j(`tl.fromTo("#ns-rt",{attr:{"stroke-dashoffset":900}},{attr:{"stroke-dashoffset":0},duration:${r2(Math.max(1.2, pul - 0.5))},ease:"power1.inOut",immediateRender:false},0.35);`);
  c.s('whirr', 0.4, 0.14); c.k('14 मार्च 1823', 0.35, pul - 0.1); c.k('अटक के पुल', pul, bw - 0.08);
  // 2 the bridge breaks
  wipe(c, '#ns-2', brk, 0.45); c.hide('#ns-1', brk + 0.47);
  c.cam(brk, kh - brk, [1.16, 540, 1230], [1.0, 540, 1150], 'sine.inOut', '#ns-2c');
  drift(c, '#ns-2rp', brk, 130, 0, kh - brk, 0, 'none'); drift(c, '#ns-2cl', brk, 60, 0, kh - brk); c.flick('#ns-2t1', brk, kh - brk); c.flick('#ns-2t2', brk + 0.1, kh - brk); c.wave('#ns-2n', brk, kh …
  c.pose('#ns-2afp5', bw - 0.35, 0.2, 'swordUp'); c.pose('#ns-2afp5', bw - 0.1, 0.1, 'swingDown', 'power3.in'); c.pose('#ns-2afp4', bw - 0.2, 0.2, 'swordUp'); c.pose('#ns-2afp4', bw + 0.1, 0.1, 'swing …
  c.fo('#ns-2rope', bw, 0.25);
  // the deck parts in the middle; the freed boats drift downstream (right) and swing round
  BC.forEach((C, i) => { const dx = [8, 40, 110, 235, 330, 250, 130, 55, 12][i], dy = [0, 3, 10, 24, -6, -28, 12, 5, 0][i], rot = [-2, -7, -15, -27, 34, 24, 15, 6, 2][i], t = bw + Math.abs(i - 3.6) * …
    c.at(`#ns-bt${i}`, t, 2.5, `translate(${C.x},${C.y}) rotate(0)`, `translate(${r1(C.x + dx)},${r1(C.y + dy)}) rotate(${rot})`, 'power1.out'); });
  [0, 1, 2].forEach((i) => c.puff(`#ns-2sp${i}`, bw + i * 0.14, 1.2, 1.5, 0.9));
  c.s('slash', bw - 0.1, 0.34); c.s('thud', bw + 0.15, 0.4); c.s('stone', bw + 0.4, 0.2); c.kick(bw, 12);
  c.k('ग़ाज़ियों ने तोड़ दिए', bw, kh - 0.15);
  // 3 Nalua and Sher Singh
  c.cut('#ns-2', '#ns-3', kh - 0.12, { quiet: 1, k: 8 });
  const d3 = jah - kh + 0.2;
  c.cam(kh - 0.12, d3, [1.05, 520, 1200], [1.16, 580, 1250], 'sine.inOut', '#ns-3c');
  c.mv('#ns-3r0', kh - 0.12, d3, [0, 0], [210, 0], 'none'); c.mv('#ns-3sh', kh - 0.12, d3, [-150, 0], [190, 0], 'none'); c.mv('#ns-3nl', kh - 0.12, d3, [-170, 0], [180, 0], 'none');
```

**Frames:**

![strip](../refs/frames/akali-v9-ex38-full-battle-strip.jpg)

![frame 0352](../refs/frames/akali-v9-ex38-full-battle-0352.jpg)
![frame 0407](../refs/frames/akali-v9-ex38-full-battle-0407.jpg)

**Why it works**

- The battle has every beat: guns first, the commander's plan, his anger in close-up, his prayer, then the charge.
- Close-ups and wide charges alternate, so the eye never rests on one scale.
- Each beat has its own sound and its own colour of sky.

**Rules it satisfies:** **L02** Every push-back on a board is followed by its fight.; **L03** Advancing armies push the others back:; **C07** A key fight uses slow motion, a punch-in or a follow-cam, with a leader recoil;; **L36** Every visible action has a sound, and every sound has an action.


Seen in: akali-v9, zorawar-v6.
