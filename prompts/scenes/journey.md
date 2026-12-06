# Scene examples: Journeys and marches

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 4. origin walk

**Shows:** he walks away from home, a bundle on a stick

**Source:** zorawar-v6, scene `wazir`, film time 11.0-14.2 s.

**Served the line:** "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन क…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 9.4-18.6 | Kahlur: bundle on a stick behind his shoulder, he walks away from the stone house | [1.15, 540, 1500] | - |

**Blocks:** `FIG`, `PAL`, `cam`, `kahlur`, `kw`, `man`, `sfx`, `shot`, `truck`

**Code** (`kit/fixtures/zorawar/scenes.mjs:143-159`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:143-159 -->
```js
    // B — Kahlur: bundle on a stick behind his shoulder, he walks away from the stone house
    const ys = FIG('young', 1.35), YX = 640, YY = 1800;
    const stick = `<path d="M${r1(YX + 60 * ys)},${r1(YY - 420 * ys)} L${r1(YX + 262 * ys)},${r1(YY - 626 * ys)}" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M${r1(YX + 60 * ys)} …
      <g transform="translate(${r1(YX + 280 * ys)},${r1(YY - 640 * ys)}) scale(${r2(ys * 1.9)})"><path d="M-40,2 Q-30,-40 18,-34 Q56,-12 36,28 Q-6,52 -36,30 Z" fill="#c8a878" class="ol"/><path d="M-14 …
    const B = shot(S, 'B', tB, tD, { cam: [1.15, 540, 1500], layers: [
      [0.4, kahlur('w-kh')],
      [1, `<g id="w-yb">${stick}${man('w-Y1', PAL.young, 'young', 1.35, { X: YX, Y: YY, flip: true, arms: { R: [-10, 8], L: [118, 40] }, ex: { e: 'O', m: 'S' } })}</g>`],
      [1.4, `<path d="M-900,2020 Q540,1890 2000,2020 L2000,2600 L-900,2600 Z" fill="#4a7a3a"/>`],
    ] });
    truck(B, tB, r2(tC - tB), -r1(31 * tC), 0, 'none');
    S.J(`tl.fromTo('#w-Y1-lgL', { attr: { transform: 'rotate(-13)' } }, { attr: { transform: 'rotate(13)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1}, immediat …
      tl.fromTo('#w-Y1-lgR', { attr: { transform: 'rotate(13)' } }, { attr: { transform: 'rotate(-13)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1}, immediateRe …
      tl.fromTo('#w-Y1-upper', { attr: { transform: 'rotate(6.5 0 -80)' } }, { attr: { transform: 'rotate(6 0 -80)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1} …
      tl.fromTo('#w-yb', { y: 0 }, { y: -7, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.2) + 1}, immediateRender: false }, ${tB});
      move('#w-yb', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: -${r1(66 * tC)} });`);
    kw(S, 'k1', w('कहलूर'), r2(tn - w('कहलूर') - 0.1), 'कहलूर (बिलासपुर)', { dark: true });
    sfx(S, 'whoosh', 0.1, 0.3); sfx(S, 'swell', 0.3, 0.14);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex04-origin-walk-strip.jpg)

![frame 0012](../refs/frames/zorawar-v6-ex04-origin-walk-0012.jpg)
![frame 0013](../refs/frames/zorawar-v6-ex04-origin-walk-0013.jpg)

**Why it works**

- One natural walk (small bob, slight lean, legs swinging) carries the young man across the frame with the camera pushing in.
- The bundle sits on a stick behind his shoulder, so no prop covers his face.
- Three depth layers (house, field, hills) and ambient birds keep the ground alive.

**Rules it satisfies:** **L35** One walk for every walker:; **L13** Feet are on the ground with contact shadows.; **L07** Standing figures are upright (0°) when not moving;; **L12** Faces are never covered by props or titles.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 10. mountain climb

**Shows:** a roped climb on ice; one man slips and is hauled back

**Source:** zorawar-v6, scene `ladakh`, film time 32.1-34.2 s.

**Served the line:** "साल अठारह सौ चौंतीस। क़रीब पाँच हज़ार सैनिक लेकर, ज़ोरावर बर्फ़ीले दर्रे पार करके, लद्दाख़ में उतरे। सुरु घाटी से लेह तक, एक के बाद एक जंग… और आख़िर लद्दाख़ के …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 32.1-38.2 | the pass: a roped climb up the ice, spears slung; one man slips and is hauled back | - | gust |

**Blocks:** `crevasses`, `gust`, `jawan`, `kw`, `man`, `sfx`, `shot`, `sky`, `truck`, `truckSet`

**Code** (`kit/fixtures/zorawar/scenes.mjs:243-258`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:243-258 -->
```js
    // B — the pass: a roped climb up the ice, spears slung; one man slips and is hauled back
    const sl = (x) => r1(2300 - 1.05 * (x + 200)), bp = [-80, 80, 240, 400, 560, 720, 880];
    const climbers = bp.map((x, i) => `<g id="l-c${i}">${slung(x - 14, sl(x) + 8, 0.7)}${jawan(`l-cj${i}`, x, sl(x), 0.7, false, 'dograW', 'none', { lean: 16, phase: i % 2, pose: -35 })}</g>`).join('' …
    const B = shot(S, 'B', tB, tD, { layers: [
      [0, sky('l-skyB', ['#3a4e70', '#7a90b4', '#c8d6ea'])],
      [0.3, range2(101, 1000, { rock: '#7a8aa8', shade: '#62729a' })],
      [1, `<path d="M-900,2600 L-200,2300 L1300,720 L2000,560 L2000,2600 Z" fill="#e8f0f8"/><path d="M-200,2300 L1300,720 L1500,1100 L300,2600 Z" fill="#c8daf0"/>${crevasses(102, 1300, 2200, 6)}<g id= …
    ] });
    truckSet(B, 0, 200); truck(B, tB, r2(tC - tB), 150, -160, 'sine.inOut');
    const tSl = r2(w('दर्रे') + 0.05);
    S.J(`jog('#l-B', ${tB}, ${r2(tC - tB)}, 0.46, 12); move('#l-climb', ${tB}, ${r2(tC - tB)}, { x: 0, y: 0 }, { x: 120, y: -126 });
      tl.fromTo('#l-c3', { y: 0 }, { y: 64, duration: 0.22, ease: 'power2.in', immediateRender: false }, ${tSl}); tl.to('#l-c3', { y: 0, duration: 0.45, ease: 'power2.out' }, ${r2(tSl + 0.32)});
      arms('#l-cj2', ${r2(tSl + 0.1)}, 0, -75, 0.22, 'power2.out'); arms('#l-cj4', ${r2(tSl + 0.1)}, 0, -75, 0.22, 'power2.out'); arms('#l-cj2', ${r2(tSl + 0.6)}, -75, 0, 0.3); arms('#l-cj4', ${r2(tSl …
    gust(S, tB);
    kw(S, 'k3', w('बर्फ़ीले'), r2(tC - w('बर्फ़ीले')), 'बर्फ़ीले दर्रे पार');
    sfx(S, 'stormBed', tB, 0.25, { len: r2(tC - tB), fin: 0.2, fout: 0.5 }); sfx(S, 'snowBed', tB + 0.2, 0.4, { len: 1.8, fout: 0.5 }); sfx(S, 'whoosh', tSl, 0.35);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex10-mountain-climb-strip.jpg)

![frame 0032](../refs/frames/zorawar-v6-ex10-mountain-climb-0032.jpg)
![frame 0033](../refs/frames/zorawar-v6-ex10-mountain-climb-0033.jpg)

**Why it works**

- A roped line of men climbs with the natural walk adapted to the slope; the slip and the haul-back make a small story in two seconds.
- Wind, snow and crevasses carry the place; the camera follows the climb.
- Each action has a sound: the slip, the rope pull, the gust.

**Rules it satisfies:** **L35** One walk for every walker:; **L36** Every visible action has a sound, and every sound has an action.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


- [16. march on the map](maps.md#16-march-on-the-map): a fast march with a day counter

## 17. river crossing

**Shows:** a board: the broken bridge; trees felled; logs laid; a crossing in single file

**Source:** zorawar-v6, scene `baltistan`, film time 53.5-63.7 s.

**Served the line:** "फिर आई बाल्टिस्तान की बारी। सामने सिंधु नदी… और उसका पुल, दुश्मन तोड़ चुका था। पर ज़ोरावर के सैनिकों ने, पेड़ काटकर, उस जमा देने वाले पानी पर नया रास्ता बना लिय…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 53.5-59.3 | BOARD: the Indus flows north-west; the wooden bridge is broken before them | - | gust |
| C | 59.3-60.3 | pines are felled on the bank | - | whip |
| D | 60.3-63.7 | logs laid over the icy water; the men cross in single file | - | fog |

**Blocks:** `cam`, `fog`, `jawan`, `kw`, `logBeam`, `peaks`, `rocks`, `sfx`, `shot`, `sky`, `water`

**Code** (`kit/fixtures/zorawar/scenes.mjs:416-435`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:416-435 -->
```js
    // D — logs laid over the icy water; the men cross in single file
    const floes = [...Array(11)].map((_, i) => `<path d="M${-500 + i * 210},${1640 + (i % 3) * 90} l70,-16 l62,14 l-30,26 l-74,4 Z" fill="#dff2ff" stroke="#7aa8c8" stroke-width="4"/>`).join('');
    const crossers = [-40, 130, 300, 470].map((x, i) => jawan(`b-cr${i}`, x, 1508, 0.86, false, i === 2 ? 'balti' : 'dograW', 'none', { lean: 4, phase: i % 2, pose: -48, poseL: 56, noShadow: true })). …
    const D = shot(S, 'D', tD, tE, { layers: [
      [0, himal('b-D', { sky: ['#20406e', '#6a8cbc', '#d8dce6'] })],
      [0.35, peaks(431, 1150, { rock: '#7a6c66', shade: '#5a504c', hMin: 340, hMax: 620 })],
      [1, `<path d="M-900,1330 L2000,1330 L2000,2600 L-900,2600 Z" fill="#2f6f96"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M-900,${1390 + i * 120} q180,-26 360,0 t360,0 t360,0 t360,0 t360,0 t360,0 t360 …
        <g id="b-log1">${logBeam(60, 1536, 960)}</g><g id="b-log2">${logBeam(100, 1508, 900)}</g><g id="b-men">${crossers}</g>
        <path d="M-900,1400 L40,1440 L140,1520 L170,1640 L60,1830 L-40,2600 L-900,2600 Z" fill="#a89c8a" class="ol"/><path d="M2000,1400 L1040,1440 L940,1520 L910,1640 L1020,1830 L1110,2600 L2000,2600 …
        ${rocks(432, [[40, 1520, 0.8], [1060, 1530, 0.9]], '#7a6e60')}`],
    ] });
    cam(D, tD, r2(tE - tD), [1.1, 540, 1420], 'none');
    S.J(`tl.fromTo('#b-log1', { x: -820, y: -50, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', immediateRender: true }, ${r2(tD + 0.1)});
      tl.fromTo('#b-log2', { x: -820, y: -80, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.6, ease: 'power2.out', immediateRender: true }, ${r2(w('पानी') - 0.35)});
      move('#b-floes', ${tD}, ${r2(tE - tD)}, { x: 0 }, { x: -230 });
      tl.fromTo('#b-men', { opacity: 0 }, { opacity: 1, duration: 0.25, immediateRender: true }, ${r2(w('पर', 2) - 0.1)});
      jog('#b-men', ${r2(w('पर', 2) - 0.1)}, ${r2(tE - w('पर', 2) + 0.1)}, 0.4, 11); move('#b-men', ${r2(w('पर', 2) - 0.1)}, ${r2(tE - w('पर', 2) + 0.1)}, { x: -120 }, { x: 330 });`);
    fog(S, tD, 540, 1500, '#dde8f4');
    kw(S, 'k4', w('नया'), r2(tE - w('नया')), 'पानी पर नया रास्ता', { dark: true });
    sfx(S, 'thud', tD + 0.7, 0.45); sfx(S, 'thud', w('पानी') + 0.25, 0.45); sfx(S, 'snowBed', w('पर', 2), 0.35, { len: 2.4, fout: 0.8 });
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex17-river-crossing-strip.jpg)

![frame 0056](../refs/frames/zorawar-v6-ex17-river-crossing-0056.jpg)
![frame 0100](../refs/frames/zorawar-v6-ex17-river-crossing-0100.jpg)

**Why it works**

- The bridge is shown whole in the story, then broken, so the stall is understood.
- The cause comes before the effect: trees fall, logs are laid, then the men cross in single file with water over their legs.
- Every action (axe, crash, step on ice) has its own sound.

**Rules it satisfies:** **L20** A wall is intact until the shot that breaks it, breaks after its cause, and has a sound.; **L35** One walk for every walker:; **L36** Every visible action has a sound, and every sound has an action.


- [19. hero on horseback](animals.md#19-hero-on-horseback): the frame of the campaign: the general on his horse before mixed ranks, the sacred mountain behind

## 34. the jatha rides out

**Shows:** 43 riders out of a city gate, Nishan Sahibs, a gun among them

**Source:** akali-v9, scene `wins`, film time 155.5-161.5 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| R | 155.5-161.5 | 43 riders stream out of the city gate in depth lanes, Nishan Sahibs above them, a gun among them | - | wipe |

**Blocks:** `field`, `sky`, `sun`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1349-1360`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1349-1360 -->
```js
  // ---- R: the jatha rides out of the city gate (43 riders), Nishan Sahibs, the bronze gun among them
  const rrow = (k, y, s, n, x0, dx, extra = '') => `<g id="wins-r${k}">${[0.12, 0.45, 0.78].map((q, i) => nishan(r1(x0 + q * n * dx + dx * 0.5), y - 4, s * 1.15, `wins-rn${k}${i}`)).join('')}${extra}$ …
  const cityGate = `<g><rect x="-140" y="700" width="470" height="580" fill="url(#${c.id}-brick)" class="ol"/><path d="M20,1280 L20,990 Q100,860 180,990 L180,1280Z" fill="#2a160c" class="ol"/><path d= …
    ${[...Array(5)].map((_, i) => `<path d="M${-130 + i * 94},700 l0,-42 q27,-30 54,0 l0,42Z" fill="url(#${c.id}-brick)" class="ol" style="stroke-width:4"/>`).join('')}</g>`;
  c.svg += `<g id="wins-r" opacity="0"><g id="wins-rcam" transform="${camT(1, 540, 1250)}">${sky('skyr', [[0, '#6ca4d8'], [0.55, '#f2dcac'], [1, '#e8c488']])}<circle cx="900" cy="520" r="260" fill="${ …
    ${clouds('wins-rcl', 4, 340, 640, 0.55)}${ART.bungas(1120, { k: 0.8 })}${ART.field(1170, '#c29c62', '#94743e')}${cityGate}${nishan(330, 1200, 0.5, 'wins-rgn')}
    ${rrow(0, 1252, 0.27, 13, -1000, 150)}${clouds('wins-rd0', 4, 1240, 1280, 0.55, 'dust')}
    ${rrow(1, 1370, 0.36, 11, -1150, 200)}${clouds('wins-rd1', 4, 1360, 1400, 0.5, 'dust')}
    ${rrow(2, 1520, 0.47, 10, -1350, 265)}
    ${rrow(3, 1730, 0.62, 8, -1500, 345)}
    <g id="wins-rl">${flank('wins-rfk', [[20, 1850, 0.68], [940, 1860, 0.7]])}${nishan(150, 1900, 0.95, 'wins-rln')}${ART.mounted('wins-rak', 470, 1925, 0.78, { pal: 'phula', pose: 'swordUp', coat: '# …
    ${dusts('wins-rp', [[120, 1760], [420, 1900], [760, 1750], [960, 1900], [260, 1560], [800, 1540]], 130)}</g></g>`;
```

**Frames:**

![strip](../refs/frames/akali-v9-ex34-the-jatha-rides-out-strip.jpg)

![frame 0237](../refs/frames/akali-v9-ex34-the-jatha-rides-out-0237.jpg)
![frame 0240](../refs/frames/akali-v9-ex34-the-jatha-rides-out-0240.jpg)

**Why it works**

- The riders are on horses to scale, seated, in lanes of different depth, so the column reads as a troop.
- Nishan Sahibs stay upright and fully inside the frame as the column moves.
- Dust, flags and the gate give the move a place.

**Rules it satisfies:** **L14** Everyone who rides is on a horse, seated correctly.; **L08** An army on the ground has:; **L21** Every flag, pole and prop is fully inside 0–1080 × 0–1920 on every sampled frame, unless it is tagged `cut-ok` (big g...


## 37. bridge of boats

**Shows:** a real map, then the broken bridge of boats, then riders crossing, then a small fort ringed

**Source:** akali-v9, scene `nowshera`, film time 173.0-190.0 s. Also: boat() at line 637.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| map | 172.5-175.5 | a real river map, dated 14 March 1823, with the route to Attock | - | scene cut |
| bridge | 175.5-180.0 | the bridge of boats stands whole, then the Ghazis break it | - | cut |
| crossing | 180.0-185.5 | the riders ford the river, water over the horses' legs, the commanders named | - | cut |
| fort | 185.5-190.0 | a small fort is ringed by the army, a red line closing round it | - | cut |

**Blocks:** `ring`, `water`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1538-1562`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1538-1562 -->
```js
SC.nowshera = (c) => {
  // v8: a real map -> the broken bridge of boats -> Nalua and Sher Singh cross on horseback -> the small fort of Jahangira ringed on
  // ALL sides -> 500 Akalis cross, everyone mounted, water over the horses' legs -> the Maharaja with the army -> the ring breaks ->
  // the Ghazi gun position -> the night council -> the ardas -> the advance -> guns on the hilltop -> the plea -> the anger ->
  // faith in the ardas -> he rides.
  const W = c.W;
  const pul = W('पुल'), tod = W('तोड़ दिए'), kh = W('कहते हैं'), hari = W('हरि सिंह'), dar = W('दरिया पार'), jah = W('जहांगीरा'), sie = W('अफ़ग़ानों ने क़िला'), news = W('ख़बर'),
    five = W('पाँच'), mr = W('महाराजा रणजीत सिंह समेत'), flee = W('और ग़ाज़ी भाग'), nm = W('ग़ाज़ियों ने नौशेरा'), sk = W('सिखों के'), sug = W('सुझाव'), raat = W('आज रात'),
    war = W('वरना'), sab = W('सबने'), gk = W('अकाली जी ने गुरु'), after = W('अरदास के बाद'), tab = W('तभी'), choti = W('पहाड़ी'), bin = W('महाराजा ने बिनती'), ruko = W('हमारा तोपख़ाना'),
    laal = W('अकाली जी ग़ुस्से'), dur = W('ਦੂਰ'), sham = W('ਸ਼ਮਸ਼ੀਰ'), main = W('मैं अरदास करके'), tpz = W('तोपों से ज़्यादा'), be = W('इस अरदास की'), jeet = W('अब जीतकर');
  const AFP = (i) => (i % 3 === 2 ? { turban: '#e8e0d0', turbanD: '#bcb09a', robe: '#6a4a30' } : i % 3 === 1 ? { turban: '#4a5a6a', turbanD: '#2a3a4a', robe: '#55604a' } : undefined);
  const afg = (id, xs, y, s, o = {}) => `<g id="${id}"><g id="${id}b">${xs.map((x, i) => person(`${id}p${i}`, { x, y: y + (i % 2) * 9, s, pal: 'afghan', item: o.item || (i % 2 ? 'gun' : 'sword'), pose …
  const ripples = (y0, n, step) => [...Array(n)].map((_, i) => `<path d="M${r1(rr(-100, 1100))},${r1(y0 + i * step)} q22,-10 44,0 q22,10 44,0" fill="none" stroke="#e8f4f8" stroke-width="4" stroke-line …
  const hills = (n, y) => `${ART.mountains(y - 40, 300, '#8e90ac', '#eef0f6')}${ART.mountains(y + 20, 170, '#8a6e5c')}`;
  // ---- 1: the map
  const M = ART.map('ns-mp', PROJ + '/work/v8/ref-dl/ne_10m_rivers.geojson', [70.6, 75.4, 30.7, 34.9], [60, 500, 960, 1000], { Indus: 16, Kabul: 10, Jhelum: 8, Chenab: 8, Ravi: 7, Sutlej: 8, Beas: 5, …
  const pin = (id, lon, lat, name, dx, dy, k = 27) => { const [x, y] = M.pt(lon, lat); return `<g id="${id}"><circle cx="${x}" cy="${y}" r="9" fill="#a8141c" stroke="${OL}" stroke-width="3"/><circle c …
  const [ax, ay] = M.pt(72.24, 33.86), [lx, ly] = M.pt(74.31, 31.55), [nx, ny] = M.pt(71.98, 34.01);
  const mboats = [...Array(6)].map((_, i) => { const x = r1(ax - 40 + i * 16), y = r1(ay + 6 - i * 2.4); return `<g id="ns-mb${i}" transform="translate(${x},${y}) rotate(0)"><path d="M-8,-12 L8,-12 L6 …
  const route = `M${lx},${ly} C${r1(lx - 130)},${r1(ly - 130)} ${r1(ax + 260)},${r1(ay + 200)} ${r1(ax + 66)},${r1(ay + 22)}`;
  c.svg += `<g id="ns-1"><rect width="1080" height="1920" fill="#2a1a12"/>${[...Array(13)].map((_, i) => `<path d="M-100,${i * 160} Q540,${i * 160 + 30} 1180,${i * 160 - 10}" stroke="#3a261a" stroke-w …
    <g id="ns-mcam" transform="${camT(1, 540, 1000)}">${M.svg}
    <path id="ns-rt" d="${route}" fill="none" stroke="#1f3a9a" stroke-width="12" stroke-linecap="round" stroke-dasharray="900" stroke-dashoffset="900"/>
    ${mboats}${pin('ns-p5', 74.87, 31.63, 'अमृतसर', -34, -22, 34)}${pin('ns-p4', 74.31, 31.55, 'लाहौर', -50, 42, 34)}${pin('ns-p1', 71.58, 34.01, 'पेशावर', -22, -20)}${pin('ns-p2', 71.98, 34.01, 'नौशे …
  // ---- 2: the bridge of boats is cut
```

**Frames:**

![strip](../refs/frames/akali-v9-ex37-bridge-of-boats-strip.jpg)

![frame 0258](../refs/frames/akali-v9-ex37-bridge-of-boats-0258.jpg)
![frame 0307](../refs/frames/akali-v9-ex37-bridge-of-boats-0307.jpg)

**Why it works**

- The bridge is shown whole before it breaks, so the break is a cause the viewer sees.
- A real map first, then the ground, then the crossing: where, who, how many.
- The ford has water over the legs and horses to scale.

**Rules it satisfies:** **L20** A wall is intact until the shot that breaks it, breaks after its cause, and has a sound.; **L05** Arrows point where the blocks go, with the head on the last segment.; **L04** A campaign map is a parchment map with:; **L36** Every visible action has a sound, and every sound has an action.


Seen in: akali-v9, zorawar-v6.
