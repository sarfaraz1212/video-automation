# Scene examples: Animals and riders

Worked examples from the three films, for learning and not for copying: the scene writer writes new code for every film. Each example gives the shot list with times, the camera and the transition in, the blocks used, one code excerpt (with its file and lines), a 6-frame strip, why it works and the ledger rules it satisfies.

## 19. hero on horseback

**Shows:** the frame of the campaign: the general on his horse before mixed ranks, the sacred mountain behind

**Source:** zorawar-v6, scene `tibet`, film time 74.4-79.0 s.

**Served the line:** "अठारह सौ इकतालीस। अब निशाना था… तिब्बत! क़रीब चार हज़ार सैनिक… डोगरा, लद्दाख़ी और बाल्टी, तीन टुकड़ियों में आगे बढ़े। रुदोक… गारतोक… मानसरोवर और कैलाश की धरती। …"

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| B | 74.4-87.4 | the frame of the film: the general on horseback before Dogra, Ladakhi and Balti ranks, Kailash behind | - | flagWipe |

**Blocks:** `P`, `PAL`, `banner`, `cam`, `field`, `flagWipe`, `heroRide`, `kailash`, `kw`, `pennant`, `sfx`, `shot`, `sky`, `truck`, `truckSet`

**Code** (`kit/fixtures/zorawar/scenes.mjs:501-516`):

<!-- src: kit/fixtures/zorawar/scenes.mjs:501-516 -->
```js
    // B — the frame of the film: the general on horseback before Dogra, Ladakhi and Balti ranks, Kailash behind
    const block = (pre, x0, type, wpn, n) => ranks(pre, [[1452, 0.5, x0, n, 74], [1530, 0.62, x0 - 14, n - 1, 96], [1636, 0.76, x0 + 4, n - 2, 128]], type, wpn, false, {}, x0 + 70);
    const B = shot(S, 'B', tB, tD, { layers: [
      [0, `${sky('t-skyB', ['#0a2050', '#2e64b8', '#c8dcf2'])}`],
      [0.25, `${range2(161, 1390, { rock: '#9a8a8a', shade: '#7a6c6c', hMin: 110, hMax: 230, n: 10 })}${kailash(540, 1385, 0.9)}`],
      [0.8, `${field(162, 1400, '#d8cbb0', { amp: 14 })}${banner('t-bl', 600, 1460, 0.5, false, '#2f7f6f', '#f2c230')}${block('t-g', -60, 'dogra', (i) => (i % 2 ? 'musket' : 'spear'), 6)}${block('t-l' …
      [1, `${field(163, 1790, '#e8dcc0', { amp: 14 })}<g id="t-zr">${heroRide('t-Z1', PAL.zorawar, { X: 510, Y: 1850, k: 1.18, arms: P.swordDown(), ex: { e: 'O' }, coat: '#f2eee6' })}</g>`],
    ] });
    truckSet(B, 0, 130); truck(B, tB, r2(tC - tB), 0, -130, 'power1.out'); cam(B, tB, r2(tC - tB), [1.06, 540, 1200], 'none');
    S.J(`wave('#t-p1-flag', ${tB}, ${r2(tC - tB)}, 6); wave('#t-bl-flag', ${tB + 0.1}, ${r2(tC - tB - 0.1)}, 5); wave('#t-bb-flag', ${tB}, ${r2(tC - tB)}, 5); cloak('#t-Z1', ${tB}, ${r2(tC - tB)}, 6);
      swing('#t-Z1', ${w('डोगरा')}, 0, -136, 0.35, 'back.out(1.4)'); face('#t-Z1', ${w('डोगरा')}, 'O', 'S'); cheer('#t-B', ${w('बाल्टी') + 0.15}, 0.45);
      tl.fromTo('#t-Z1-h1 .hf', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-14)' }, duration: 0.3, yoyo: true, repeat: 3, immediateRender: false }, ${r2(w('डोगरा') + 0.3)});`);
    flagWipe(S, tB, A, B);
    kw(S, 'k2', w('चार'), r2(w('डोगरा') - w('चार') - 0.05), 'क़रीब 4,000 सैनिक');
    kw(S, 'k3', w('डोगरा'), r2(tC - w('डोगरा')), 'डोगरा · लद्दाख़ी · बाल्टी', { size: 60 });
    sfx(S, 'drumBed', tB, 0.28, { len: r2(tC - tB), fout: 0.8 }); sfx(S, 'yell', w('बाल्टी') + 0.15, 0.2, { from: 2.6, len: 1.2, fout: 0.4 }); sfx(S, 'unsheath', w('डोगरा'), 0.35);
```

**Frames:**

![strip](../refs/frames/zorawar-v6-ex19-hero-on-horseback-strip.jpg)

![frame 0115](../refs/frames/zorawar-v6-ex19-hero-on-horseback-0115.jpg)
![frame 0117](../refs/frames/zorawar-v6-ex19-hero-on-horseback-0117.jpg)

**Why it works**

- The hero rides a horse drawn to scale, seated correctly, with the mixed ranks behind him at smaller scale.
- The sacred mountain fills the background, so the place is named by the picture.
- The camera stays low and wide, so the hero reads as the frame of the campaign.

**Rules it satisfies:** **L14** Everyone who rides is on a horse, seated correctly.; **L09** Every figure follows the one height table (`FIG()`).; **L08** An army on the ground has:


## 39. the elephant (last stand)

**Shows:** the Akali ji's last stand: the charge into the morcha, the melee, on foot, on an elephant (picture only, no elephant call), seven shots and their smoke; he is never shown hit

**Source:** akali-v9, scene `elephant`, film time 252.0-275.0 s. Also: SC.elephant (1845-2014).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| 1 | 252.0-254.5 | the charge into the morcha: riders at the stakes, the whole army behind them | [1.1, 520, 1300] | scene cut |
| 2 | 254.5-259.0 | the melee in ranks: clang, slash and clash in rotation, dust loops | - | cut |
| 3 | 259.0-262.5 | the horse is shot (a jolt and a thud, no blood); he goes on on foot, unstopped | - | cut |
| 4 | 262.5-267.5 | on an elephant, picture only: no elephant call, a stomp on each step and a kick of the camera | - | cut |
| 5 | 267.5-275.5 | Azim Khan's marksmen: seven shots and their smoke; he is never shown hit | - | dissolve |

**Blocks:** -

**Code** (`prompts/refs/src/akali-generator-v9.mjs:388-403`):

<!-- src: prompts/refs/src/akali-generator-v9.mjs:388-403 -->
```js
function elephant(o) {
  const g = o.sil ? '#121834' : '#8c8a92', gd = o.sil ? '#0c1028' : '#6e6c76', st = o.sil ? '#5a78e0' : OL;
  const leg = (x, cls) => `<g transform="translate(${x},-210)"><g class="${cls}" transform="rotate(0)"><rect x="-34" y="0" width="68" height="206" rx="14" fill="${gd}" stroke="${st}" stroke-width="5"/ …
  const rider = o.rider ? person(o.rider, { x: -30, y: o.ry ?? -336, s: o.rs ?? 0.95, pal: 'phula', pose: o.riderPose || 'swordUp', item: 'sword', eyes: o.riderEyes || 'O' }) : '';
  return `<g transform="translate(${o.x},${o.y}) scale(${o.s})">${leg(-170, 'elA')}${leg(80, 'elB')}${rider}
    <path d="M-246,-300 Q-282,-250 -270,-180" stroke="${st}" stroke-width="10" fill="none"/>
    <ellipse cx="-30" cy="-310" rx="236" ry="160" fill="${g}" stroke="${st}" stroke-width="6"/>
    <path d="M250,-300 Q300,-200 290,-90 Q286,-50 306,-36 L276,-30 Q258,-60 262,-110 Q262,-200 220,-250Z" fill="${g}" stroke="${st}" stroke-width="6"/>
    <circle cx="190" cy="-340" r="104" fill="${g}" stroke="${st}" stroke-width="6"/>
    ${o.sil ? '' : `<path d="M150,-440 Q200,-400 230,-330 L200,-300 Q170,-360 130,-410Z" fill="#f0c04a" opacity="0.85"/><circle cx="214" cy="-380" r="12" fill="#c0283a"/>`}
    <path d="M140,-400 Q70,-400 66,-310 Q72,-230 150,-250 Q120,-320 140,-400Z" fill="${gd}" stroke="${st}" stroke-width="5"/>
    <path d="M232,-262 Q290,-250 318,-206 Q284,-226 236,-238Z" fill="#f8f2e2" stroke="${st}" stroke-width="4"/><circle cx="214" cy="-362" r="7" fill="#120a06"/>
    ${o.sil ? '' : `<path d="M-200,-440 L120,-440 L150,-230 L-236,-230Z" fill="#1f3f9a" class="ol"/><path d="M-236,-250 L150,-250" stroke="#f0c04a" stroke-width="14"/>`}
    ${o.sil ? '' : `<path d="M-130,-520 L70,-520 L84,-430 L-144,-430Z" fill="#b8282e" class="ol"/><path d="M-138,-500 L78,-500 M-140,-470 L80,-470" stroke="#f0c04a" stroke-width="7"/>`}
    ${leg(-120, 'elB')}${leg(130, 'elA')}</g>`;
}
```

**Frames:**

![strip](../refs/frames/akali-v9-ex39-the-elephant-strip.jpg)

![frame 0423](../refs/frames/akali-v9-ex39-the-elephant-0423.jpg)
![frame 0430](../refs/frames/akali-v9-ex39-the-elephant-0430.jpg)

**Why it works**

- The elephant is a picture only, drawn to scale among the men, and each step is a stomp, never an elephant call.
- The hero is never shown hit: the horse's fall is a jolt and a thud, and the end is seven shots and their smoke.
- Five short shots (charge, melee, horse, on foot, elephant) keep a long last stand moving, each with its own sound.

**Rules it satisfies:** **L14** Everyone who rides is on a horse, seated correctly.; **L33** Death is non-graphic:; **C12** Never an elephant sound;; **L36** Every visible action has a sound, and every sound has an action.


## 43. tiger fight

**Shows:** the boy at court, the tiger, the title given

**Source:** nalwa-v5, scene `baghmar`, film time 34.0-56.0 s. Also: section 3 BAGHMAR (1563-1689).

**Shot list**

| shot | film time (s) | what it shows | camera | transition in |
|---|---|---|---|---|
| A | 30.1-34.0 | the hero, the sun behind his head | - | scene cut |
| B | 34.0-40.0 | the darbar: the Maharaja on his throne, the young man at his side | - | cut |
| C | 40.0-51.0 | the hunt in the jungle: the tiger stalks in from the right, pounces and hangs in the air in slow motion; he meets it unarmed, both hands on its jaws, then it tumbles away after the strike | - | cut |
| D | 51.0-59.4 | back in the darbar: 'Raja Nal!', and the title बाघमार is written over the court | - | cut |

**Blocks:** `hit`, `ik`, `shake`, `sun`, `toLocal`

**Code** (`prompts/refs/src/nalwa-generator-v5.mjs:1563-1587`):

<!-- src: prompts/refs/src/nalwa-generator-v5.mjs:1563-1587 -->
```js
// ======================= 3. BAGHMAR: the hero → the boy at Ranjit Singh's court → the tiger → "Raja Nal!" → बाघमार / नलवा =======================
{
  const pre = 'b';
  const T0 = OFF.baghmar;
  // A: the hero, sun behind his head
  const NA = { X: 540, Y: 1780, s: 1.12, arms: swordUp(), ex: { e: 'O', m: 'N' } };
  const sunA = [540, r1(NA.Y - 540 * NA.s)];
  // B / D: the darbar
  const RJ = { X: 380, Y: 1400, s: 0.74, pose: 'seated', arms: { R: [-10, 6], L: [10, -6] }, ex: { e: 'O', m: 'N' } };
  const RJ2 = { ...RJ, arms: { R: [-128, -20], L: [10, -6] }, ex: { e: 'O', m: 'S' } };
  const YB = { X: 820, Y: 1600, s: 0.74, flip: true, ex: { e: 'O', m: 'N' } };
  const YBn = { ...YB, arms: namastePose(), ex: { e: 'C', m: 'S' } };
  // C: the hunt (he faces right; the tiger comes from the right)
  // unarmed: fists up, then both hands on the tiger's jaws (upper and lower), forcing them apart
  const YHo = { X: 420, Y: 1720, s: 0.86 };
  const reach = (side, x, y) => ik(SH[side], toLocal(YHo, x, y), (e0, e1) => e0[1] > e1[1]);
  const YH = { ...YHo, arms: { R: reach('R', 560, 1380), L: reach('L', 500, 1450) }, ex: { e: 'O', m: 'N' } };
  const YH2 = { ...YHo, arms: { R: reach('R', 508, 1268), L: reach('L', 512, 1318) }, ex: { e: 'O', m: 'O' } };
  const YH3 = { ...YHo, arms: { R: [-165, -10], L: [10, -6] }, ex: { e: 'G', m: 'S' } };
  const hit = [510, 1292];
  const [spS, spJ] = sparksAt('b-sp', hit[0], hit[1], 16, 13.0, 0.9, 61);
  const [mSvg, mJs] = motes(pre, 12, 63, 22, '#fff3c8');
  const svg = `
      <g id="b-shake">
      <g id="b-A"><g id="b-camA">
```

**Frames:**

![strip](../refs/frames/nalwa-v5-ex43-tiger-fight-strip.jpg)

![frame 0046](../refs/frames/nalwa-v5-ex43-tiger-fight-0046.jpg)
![frame 0054](../refs/frames/nalwa-v5-ex43-tiger-fight-0054.jpg)

**Why it works**

- The tiger is drawn to scale beside the man, and the fight is one clear exchange: stalk, pounce (slow motion), both hands on the jaws, tumble away.
- The jungle has trunks, light shafts and grass at three depths, so the fight has a place.
- The title is given back at court, so the story comes full circle.

**Rules it satisfies:** **L14** Everyone who rides is on a horse, seated correctly.; **L35** One walk for every walker:; **L28** The person or thing a line names is shown while it is said.


Seen in: akali-v9, nalwa-v5, zorawar-v6.
