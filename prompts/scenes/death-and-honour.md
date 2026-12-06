# Scene examples: Death and honour

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 22. hardship

**Shows:** the last sack upturned; men at a dying fire; a musket stock broken for fuel

**Source:** zorawar-v6, scene `winter`, film time 98.6-107.5 s.

**Served the line:** "पर फिर आई, तिब्बत की सर्दी। बर्फ़ ने सारे दर्रे बंद कर दिए। रसद ख़त्म होने लगी… पाले से सैनिकों की उँगलियाँ जवाब देने लगीं। गर्मी के लिए, उन्होंने अपनी बंदूक़ों…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| C | 98.6-100.4 | the stores: the last sack turned upside down; a few grains | [1.3, 540, 1380] | fog |
| D | 100.4-103.5 | frost: the men huddle at a dying fire, blowing on their fingers | - | gust |
| E | 103.5-107.5 | he breaks the wooden stock over his raised knee and feeds it to the fire; the general watches | [1.12, 520, 1450] | fog |

**Blocks:** `cam`, `field`, `fog`, `jawan`, `kw`, `sack`, `sfx`, `shot`, `sky`, `snow`, `tent`

**Code** (`kit/fixtures/zorawar/scenes.mjs:634-644`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:634-644 -->
```js
    // C — the stores: the last sack turned upside down; a few grains
    const C = shot(S, 'C', tC, tD, { cam: [1.3, 540, 1380], layers: [
      [0, `${sky('s-skyC', ['#1a2440', '#2e3e62', '#4a5a7e'])}${range1(206, 1450, { rock: '#26324e', shade: '#1a2440', snow: '#a8b8d8', snowS: '#8898bc' })}`],
      [0.8, `${field(207, 1560, '#a8b4cc', { amp: 10 })}${tent(330, 1640, 1.5, '#8a8070', '#6a2a2a')}`],
      [1, `${field(211, 1760, '#b8c4d8', { amp: 10 })}${sack(190, 1830, 0.82)}<g opacity="0.75">${sack(320, 1840, 0.74)}</g>${jawan('s-c0', 640, 1840, 1.55, true, 'dograW', 'sack', { pose: -106 })}<g …
    ] });
    cam(C, tC, r2(tD - tC), [1.42, 540, 1400], 'none');
    S.J(`move('#s-gr', ${r2(w('ख़त्म'))}, 0.75, { y: 0, opacity: 1 }, { y: 330, opacity: 0.55 }, 'power2.in'); arms('#s-c0', ${r2(w('ख़त्म') - 0.2)}, 0, -18, 0.2); arms('#s-c0', ${w('ख़त्म')}, -18, 0, …
    fog(S, tC, 540, 1300, '#dde8f4');
    kw(S, 'k3', w('ख़त्म'), r2(tD - w('ख़त्म')), 'रसद ख़त्म');
    sfx(S, 'deep', w('ख़त्म'), 0.35);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex22-hardship-strip.jpg)

![frame 0141](../refs/frames/zorawar-v6-ex22-hardship-0141.jpg)
![frame 0144](../refs/frames/zorawar-v6-ex22-hardship-0144.jpg)

**Why it works**

- Three small beats (the empty sack, the dying fire, the broken stock) tell the hardship without a wound.
- Props sit in hands and on the ground; faces stay readable.
- Fire, snow and breath give each close shot its own atmosphere.

**Rules it satisfies:** **L33** Death is non-graphic:; **L12** Faces are never covered by props or titles.; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 24. last stand

**Shows:** a board in a snowstorm; the ground fight; the matchlock shot (a jolt, no blood); he fights on; a spear ride into gold; on one knee; the snow takes the field

**Source:** zorawar-v6, scene `toyo`, film time 116.7-134.9 s.

**Served the line:** "दिसंबर, अठारह सौ इकतालीस। तोयो का मैदान… बर्फ़ीला तूफ़ान। लड़ाई में एक गोली, ज़ोरावर के कंधे पर लगी… पर वो रुके नहीं। तलवार लेकर लड़ते रहे… जब तक एक भाला, उन तक…"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 116.7-119.0 | BOARD in the snowstorm: a few against many | - | gust |
| B2 | 119.0-120.5 | the ground fight in the storm (v6 battle beat): a few Dogra against many; they are pressed, but give no ground | - | strong whip |
| C1 | 120.5-121.3 | a Tibetan matchlock fires from its forked rest | [1.5, 660, 1420] | whip |
| C2 | 121.3-124.8 | the ball takes his shoulder: a jolt (no blood); he does not stop | [1.45, 540, 1390] | whip |
| D | 124.8-127.5 | sword in hand he fights on | [1.0, 540, 1180] | gust |
| E | 127.5-129.3 | one spear: the camera rides it through the snow, and the screen goes gold before it lands | - | whip |
| F | 129.3-132.3 | हिमालय का शेर: on one knee, sword planted, in gold light; his eyes close | [1.28, 540, 1380] | - |
| G | 132.3-134.9 | the snow takes the field: his talwar planted, the shield against it | [1.06, 540, 1300] | - |

**Blocks:** `P`, `PAL`, `cam`, `clash`, `field`, `gust`, `hit`, `man`, `pop`, `sfx`, `shake`, `shot`

**Code** (`kit/fixtures/zorawar/scenes.mjs:789-803`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:789-803 -->
```js
    // D — sword in hand he fights on
    const MP = [548, 1360], tcl = w('लड़ते');
    const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1180], layers: [
      [0, stormBack('x-D', 258, 1300)],
      [0.6, `${field(259, 1390, '#e4eaf2', { amp: 16 })}${ranks('x-bg', [[1430, 0.42, -160, 12, 122]], 'tibet', 'spear', (i) => i % 3 === 0, {}, 34)}${ranks('x-bg2', [[1500, 0.5, -80, 4, 190]], 'dogra …
      [1, `${field(260, 1770, '#f2f6fa', { amp: 16 })}<g id="x-zd">${hero('x-Z3', 1.8, { X: 320, Y: 1830, arms: P.swordUp(), ex: { e: 'O', m: 'O' } })}</g><g id="x-td">${man('x-T1', { ...PAL.tibet, cr …
    ] });
    S.J(`move('#x-zd', ${tD}, ${r2(tcl - tD)}, { x: -250 }, { x: -10 }, 'power1.in'); move('#x-td', ${tD}, ${r2(tcl - tD)}, { x: 250 }, { x: 10 }, 'power1.in'); jogT('#x-Z3', ${tD}, ${r2(tcl - tD)}, 0 …
      swing('#x-Z3', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-T1', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-Z3', ${r2(tcl + 0.15)}, 46, -6, 0.3, 'power2.out'); swing('#x-T1', …
      swing('#x-Z3', ${r2(w('रहे'))}, -6, 60, 0.2, 'power3.in'); face('#x-T1', ${r2(w('रहे') + 0.2)}, 'W', 'O'); brow('#x-T1', ${r2(w('रहे') + 0.2)}, -10, 0.1); cloak('#x-Z3', ${tD}, ${r2(tE - tD)}, 6 …
      tl.fromTo('#x-td', { x: 10, opacity: 1 }, { x: 430, opacity: 0, duration: 0.55, ease: 'power2.in', immediateRender: false }, ${r2(w('रहे') + 0.35)}); swing('#x-Z3', ${r2(w('रहे') + 0.5)}, 60, 0, …
    cam(D, tD, r2(tcl - tD), [1.3, MP[0], MP[1] + 40], 'power1.in'); cam(D, tcl, r2(tE - tcl), [1.08, 520, 1220], 'power1.out');
    gust(S, tD);
    shake(S, tcl, 18, 8); shake(S, w('रहे') + 0.2, 14, 6); pop(S, tcl, 0.4, 0.4);
    sfx(S, 'clash', tcl, 0.7); sfx(S, 'clang', w('रहे') + 0.2, 0.45); sfx(S, 'slash', w('रहे') + 0.4, 0.4);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex24-last-stand-strip.jpg)

![frame 0202](../refs/frames/zorawar-v6-ex24-last-stand-0202.jpg)
![frame 0208](../refs/frames/zorawar-v6-ex24-last-stand-0208.jpg)

**Why it works**

- The hero is never shown taking the hit: the matchlock shot is a jolt and a flash, with no blood.
- He fights on, then rides a spear into gold light and ends on one knee; the snow takes the field.
- No pyre, no samadh, no fallen flag: the death is told with dignity.

**Rules it satisfies:** **L33** Death is non-graphic:; **L36** Every visible action has a sound, and every sound has an action.; **C06** A hit is seen before it is heard:; **L02** Every push-back on a board is followed by its fight.


## 25. honour by the enemy

**Shows:** khatas at the chorten, heads bowed, eyes open

**Source:** zorawar-v6, scene `chorten`, film time 142.1-146.4 s.

**Served the line:** "कहते हैं, जिन तिब्बतियों से वो लड़े थे… उन्होंने ही तोयो में, उनकी याद में एक छोरतेन बनाया। दुश्मन ने भी, उनकी बहादुरी को सलाम किया।"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 142.1-146.4 | they honour him: white khatas at the chorten, heads bowed, eyes open | - | fog |

**Blocks:** `P`, `PAL`, `cam`, `chorten`, `field`, `fog`, `kw`, `lamp`, `man`, `prayerFlags`, `sfx`, `shot`, `sky`, `truck`, `weather`

**Code** (`kit/fixtures/zorawar/scenes.mjs:860-876`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:860-876 -->
```js
    // B — they honour him: white khatas at the chorten, heads bowed, eyes open
    const khata = (arms) => ({ R: arms.R.concat('khata'), L: arms.L });
    const B = shot(S, 'B', tB, S.dur, { layers: [
      [0, sky('c-skyB', ['#3a3a6a', '#d89a8a', '#fff0d8'])],
      [0.5, range2(272, 1300, { rock: '#9a8aa0', shade: '#7a6c84', snowS: '#f0d8d8' })],
      [1, `${field(273, 1500, '#f4f0f2', { amp: 10 })}${chorten('c-ch2', 540, 1560, 0.9)}${prayerFlags('c-pf3', [540, 1140], [-200, 1500], 10, 36, 30)}${prayerFlags('c-pf4', [540, 1140], [1300, 1500], …
        ${ranks('c-r', [[1580, 0.56, -90, 3, 104]], 'tibet', 'khata', false, { pose: -50 }, 91)}${ranks('c-q', [[1590, 0.56, 920, 3, 104]], 'tibet', 'khata', true, { pose: -50 }, 94)}${man('c-T1', PAL …
    ] });
    truck(B, tB, r2(S.dur - tB), -50, 0, 'none'); cam(B, tB, r2(S.dur - tB), [1.1, 540, 1420], 'none');
    S.J(`nod('#c-T1', ${w('बहादुरी')}, 0, 11, 0.8); nod('#c-L1', ${r2(w('बहादुरी') + 0.15)}, 0, 11, 0.8); blink('#c-T1', ${r2(tB + 0.5)}); blink('#c-L1', ${r2(tB + 0.8)}); flutter('#c-B', ${tB}, ${r2( …
      rot('#c-B .jw', ${w('सलाम')}, 0, 7, 0.6);`);
    fog(S, tB, 540, 1100, '#fff0e0');
    kw(S, 'k3', w('सलाम'), r2(S.dur - w('सलाम')), 'दुश्मन का सलाम', { hold: true });
    sfx(S, 'swell', w('सलाम'), 0.2);
    weather.light(S, { speed: 50, wind: 20 });
    weather.flags(S, { alpha: 0.8 });
    scenes.push(S);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex25-honour-by-the-enemy-strip.jpg)

![frame 0223](../refs/frames/zorawar-v6-ex25-honour-by-the-enemy-0223.jpg)
![frame 0225](../refs/frames/zorawar-v6-ex25-honour-by-the-enemy-0225.jpg)

**Why it works**

- The opponents honour him with white khatas at the chorten, heads bowed, eyes open and dignified.
- Both sides are shown with the same care; nobody is caricatured.
- The slow camera and the quiet sound bed let the moment stand.

**Rules it satisfies:** **L33** Death is non-graphic:; **C03** Show only the side the line names.


## 31. quiet aftermath

**Shows:** the aftermath in three depths: silhouettes and dropped gear, no wounds

**Source:** akali-v9, scene `wins`, film time 125.5-129.0 s.

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 125.5-129.0 | aftermath in three depths: crows, scattered shields, spears and wheels in front; walking silhouettes in the middle; smoke and haze behind | [1.14, 460, 1180] to [1.04, 620, 1200] | wipe |

**Blocks:** `FIG`, `field`, `sky`, `sun`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1297-1312`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1297-1312 -->
```js
  // ---- B: aftermath, in three depths (silhouettes and abandoned gear; no wounds)
  const crows = (id, n, x, y) => `<g id="${id}">${[...Array(n)].map((_, i) => `<g transform="translate(${x + i * 150 + (i % 2) * 40},${y + (i % 3) * 70})"><g class="bw" transform="scale(1,1)"><path d= …
  const gear = (x, y, k, r) => `<g transform="translate(${x},${y}) scale(${k}) rotate(${r})"><circle r="78" fill="none" stroke="#4a2e18" stroke-width="15"/><path d="M-78,0 L78,0 M0,-78 L0,78 M-55,-55 …
  const spear = (x, y, r, k = 1) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${k})"><path d="M0,0 L0,-250" stroke="#4a3018" stroke-width="9"/><path d="M0,-296 l11,46 l-11,10 l-11,-10Z" f …
  const shield = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><ellipse rx="66" ry="30" fill="#5a3a24" class="ol" style="stroke-width:5"/>${[-26, 0, 26].map((d) => `<circle cx="${d}" c …
  c.svg += `<g id="wins-b" opacity="0"><g id="wins-bcam" transform="${camT(1, 540, 1150)}">${sky('skyb', [[0, '#5a4432'], [0.5, '#b08a5c'], [0.66, '#d4b482'], [1, '#a07e54']])}<circle cx="820" cy="640 …
    ${ART.fort('wins-fb', 700, 1105, 0.42, { base: '#a8805a', dark: '#6a4a30' })}${clouds('wins-bsm', 6, 760, 1060, 0.55)}
    ${ART.field(1115, '#9a7a4e', '#6e5230')}
    ${lyingHorse(190, 1218, 0.42, '#5a4432')}${lyingCamel(560, 1205, 0.4, '#66503a')}${lyingHorse(930, 1240, 0.46, '#55402e', true)}${spear(380, 1230, -14, 0.45)}${spear(760, 1250, 20, 0.4)}
    ${clouds('wins-bhz1', 4, 1220, 1300, 0.5, 'dust')}
    <g id="wins-str">${person('wins-s1', { x: 300, y: 1420, s: FIG('sikh', 0.44), pal: 'nihang', item: 'none' })}<g transform="translate(420,1352) scale(0.6)">${cot(0, 0, 1)}</g>${person('wins-s2', { …
    ${lyingCamel(860, 1500, 0.82, '#4e3a2a')}${lyingHorse(250, 1610, 0.9, '#3a2a20')}${shield(620, 1540, 0.8)}${gear(650, 1670, 0.8, 18)}
    ${person('wins-wk1', { x: 740, y: 1750, s: FIG('sikh', 0.74), pal: 'nihang', item: 'spear' })}
    ${gear(140, 1830, 1.15, -22)}${spear(430, 1890, -26)}${spear(985, 1930, 18)}${shield(790, 1890, 1.2)}${spear(560, 1900, 8, 0.8)}
    <path d="M300,1850 q100,-40 220,12 l-14,48 q-100,-42 -214,-8Z" fill="#c8741f" class="ol" style="stroke-width:4"/>
    ${clouds('wins-bhz2', 4, 1560, 1860, 0.35, 'dust')}${crows('wins-cr', 6, 120, 600)}</g></g>`;
```

**Frames:**

![strip](../refs/frames/akali-v9-ex31-quiet-aftermath-strip.jpg)

![frame 0206](../refs/frames/akali-v9-ex31-quiet-aftermath-0206.jpg)
![frame 0208](../refs/frames/akali-v9-ex31-quiet-aftermath-0208.jpg)

**Why it works**

- Loss is told with dropped gear, crows and silhouettes, so the shot is quiet and non-graphic.
- Three depths drift at three speeds, so the stillness still moves.
- A low sound bed and the line carry the grief; nothing shows a wound.

**Rules it satisfies:** **L33** Death is non-graphic:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).


## 33. sacred place

**Shows:** Darbar Sahib, face to face; gold leaf rising over Harmandir Sahib; the Akal Takht

**Source:** akali-v9, scene `wins`, film time 134.0-154.0 s. Also: takht scene (872-1037, 40.5-76.5 s).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| E | 134.0-146.0 | Darbar Sahib across the water; the Akali ji and the Maharaja stand face to face | slow push-in | cut |
| G | 146.0-154.0 | gold leaf rises over Harmandir Sahib and the dome turns gold on the spoken words | - | dissolve |

**Blocks:** `FIG`, `glow`, `sky`, `sun`

**Code** (`prompts/refs/src/akali-generator-v9.mjs:1333-1348`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:1333-1348 -->
```js
  // ---- E: Darbar Sahib, face to face
  const ripples = (y0, n, step) => [...Array(n)].map((_, i) => `<path d="M${r1(rr(-80, 1100))},${r1(y0 + i * step)} q22,-9 44,0 q22,9 44,0" fill="none" stroke="#f4fbff" stroke-width="4" stroke-linecap …
  const refl = (cx, y, w, col) => [...Array(9)].map((_, i) => `<path d="M${r1(cx - w / 2 + rr(-20, 20) + i * 4)},${y + 14 + i * 15} L${r1(cx + w / 2 + rr(-20, 20) - i * 4)},${y + 14 + i * 15}" stroke= …
  c.svg += `<g id="wins-e" opacity="0"><g id="wins-ecam" transform="${camT(1, 540, 900)}">${sky('skye', [[0, '#7cbcea'], [0.5, '#f4e2bc'], [1, '#f6dca4']])}<circle cx="150" cy="420" r="250" fill="${u( …
    ${clouds('wins-ecl', 4, 340, 600, 0.6)}${ART.bungas(1150, { k: 1.0 })}<rect x="-400" y="1150" width="1880" height="260" fill="#5f95b8"/>${ripples(1180, 14, 16)}
    ${refl(540, 1296, 520, '#e8dcc0')}<g id="wins-erg" opacity="0">${refl(540, 1296, 440, '#ffcc50')}</g>${harmandir('wins-h1', 540, 1296, 0.76)}
    ${plaza(1408, '#eee6d4', '#d2c6ac')}${ART.cypress(40, 1420, 0.9)}${ART.cypress(1042, 1420, 0.9)}
    ${nishan(130, 1470, 0.78, 'wins-nsa')}${nishan(958, 1470, 0.78, 'wins-nsb')}
    <g id="wins-phw">${shadow(330, 1690, 160)}${person('wins-ph', { x: 330, y: 1682, s: 1.08, pal: 'phula', itemA: 'sword', look: [3, 0] })}</g>
    <g id="wins-rjw">${shadow(752, 1690, 160)}${rjToon('wins-rj', { x: 752, y: 1682, s: FIG('ranjit', 1.08), look: -3 })}</g>
    ${birds('wins-ebd', 7, 150, 520, 0.6)}</g></g>`;
  // ---- G: the gold leaf rises over Harmandir Sahib
  const specks = [...Array(26)].map((_, i) => `<circle id="wins-sk${i}" cx="${220 + i * 26}" cy="${1530 - (i % 5) * 50}" r="${3 + (i % 3) * 2}" fill="#ffe08a" opacity="0"/>`).join('');
  c.svg += `<g id="wins-g" opacity="0"><g id="wins-gcam" transform="${camT(1, 540, 1150)}">${sky('skyg', [[0, '#4a6aa4'], [0.45, '#f2cc94'], [1, '#f8e4b8']])}<circle cx="540" cy="900" r="620" fill="${ …
    ${clouds('wins-gcl', 4, 340, 600, 0.55)}${ART.bungas(1380, { k: 0.9 })}<rect x="-400" y="1380" width="1880" height="900" fill="#4f86ac"/>${ripples(1420, 20, 30)}
    ${refl(540, 1560, 760, '#efe4c8')}<g id="wins-grg" opacity="0">${refl(540, 1560, 660, '#ffc844')}</g>${harmandir('wins-h2', 540, 1560, 1.14)}${specks}${sparkle('wins-gs0', 540, 640, 1.2)}${sparkle …
```

**Frames:**

![strip](../refs/frames/akali-v9-ex33-sacred-place-strip.jpg)

![frame 0218](../refs/frames/akali-v9-ex33-sacred-place-0218.jpg)
![frame 0230](../refs/frames/akali-v9-ex33-sacred-place-0230.jpg)

**Why it works**

- The sacred place is drawn with respect: whole, upright, in warm light, with nothing covering it.
- The gold leaf rises on the spoken words, so the line and the picture land together.
- The two men stand face to face on one ground, eyes open, faces uncovered.

**Rules it satisfies:** **L33** Death is non-graphic:; **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).; **L24** Nothing important above y 170 or below y 1330, nor in the right rail.


## 48. the last order

**Shows:** the duel, the wound (non-graphic), the last order; the fort does not fall

**Source:** nalwa-v5, scene `secret`, film time 140.0-156.0 s. Also: section 9 (2123-2216).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 139.3-143.5 | the duel: two quick exchanges, then the big clash | - | scene cut |
| B | 143.5-146.0 | a musket flashes from the smoke; he is struck (non-graphic): eyes wide, he sways | - | cut |
| C | 146.0-152.0 | the courtyard at night by torchlight: the last order | - | cut |
| D | 152.0-156.0 | dawn: the fort stands, the flag flies, the attackers fall back | - | dissolve |

**Blocks:** `shake`, `sky`, `sun`, `toon`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:2123-2147`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:2123-2147 -->
```js
// ======================= 9. THE SECRET: the duel, the wound, the last order; the fort does not fall =======================
{
  const pre = 'x';
  const T0 = OFF.secret;
  const NA = { X: 320, Y: 1740, s: 0.86, arms: { R: [-118, -28, 'sword'], L: [34, -66, 'shield'] }, ex: { e: 'G', m: 'O' } };
  const AA = { X: 770, Y: 1740, s: 0.86, flip: true, arms: { R: [-118, -28, 'sword'], L: [14, -10] }, ex: { e: 'G', m: 'O' } };
  const MP = [548, 1215];
  const [spS, spJ] = sparksAt('x-sp', MP[0], MP[1], 14, 1.5, 0.8, 4001);
  const NC = { X: 380, Y: 1720, s: 0.9, pose: 'seated', arms: { R: [-96, -46], L: [12, -8] }, ex: { e: 'O', m: 'N' } };
  const MC = { X: 780, Y: 1740, s: 0.9, flip: true, pose: 'seated', arms: { R: [-60, -30], L: [12, -8] }, ex: { e: 'W', m: 'N' } };
  const [eS, eJ] = motes('xe', 18, 4011, 5.2, '#ffd36a');
  const [dS, dJ] = dust(pre, 5, 4021, 12.5, 1350, 1800);
  let retreat = '';
  for (let i = 0; i < 9; i++) retreat += sipahi(`x-rt${i}`, 430 + i * 26, 1235 + (i % 2) * 10, 0.16, i % 2 === 0, 'a', 'jezail');
  const svg = `
      <g id="x-shake">
      <g id="x-A"><g id="x-camA">
        ${khyberBg('xa', { sky: ['#140a22', '#3a1430', '#7a2a2a', '#a0402a'], sun: false })}
        <ellipse cx="540" cy="1300" rx="800" ry="260" fill="url(#smokeG)" opacity="0.4"/>
        ${toon('x-AA', 'akbar', AA)}
        <g id="x-NAf">${toon('x-NA', 'nalwa', NA)}</g>
        ${clashFx('x-hx', MP[0], MP[1], 'W', 110)}
        ${spS}
        ${flashes('x-mf', [[-10, 1260], [40, 1300]], 60)}
        ${smoke('x-smk', 300, 1300, 2.2, 6, 4031)}
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex48-the-last-order-strip.jpg)

![frame 0228](../refs/frames/nalwa-v5-ex48-the-last-order-0228.jpg)
![frame 0233](../refs/frames/nalwa-v5-ex48-the-last-order-0233.jpg)

**Why it works**

- The wound is never drawn: a musket flashes from the smoke and he sways with his eyes wide, with no blood.
- The last order is a quiet two-shot by torchlight; faces are readable and both men are calm.
- The flag is still up at dawn, so the result is the fort holding.

**Rules it satisfies:** **L33** Death is non-graphic:; **L36** Every visible action has a sound, and every sound has an action.; **C03** Show only the side the line names.


Seen in: akali-v9, nalwa-v5, zorawar-v6.
