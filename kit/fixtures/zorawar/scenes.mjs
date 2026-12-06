// Zorawar Singh v4 (from v3): the nine scenes. Times are real seconds inside each scene; w('word') is the moment that word is
// spoken (gen-v3/words.mjs), so every move, label and title lands on its word. Sizes come from the height table
// (rig.mjs FIG): hero(k) and man(k) take the jawan scale k of their depth. Walking is jog()/jogT() only. Eyes stay
// open (no gold eyes). War beats follow WAR-SCENES-GUIDE.md §9; every board is followed by a ground shot or close-up.
import { toon, PAL, P, jawan, heroRide, yak, prayerFlags, cairn, chorten, pennant, banner, campfire, tent, sack, tiranga, tank, lamp, man, FIG, r1, r2, rng, OL } from '../../rig.mjs';
import { sky, stars, sun, moon, peaks, field, crevasses, rocks, poplar, deodar, kahlur, jammu, hillFort, leh, skardu, kailash, lake, hall, taklakot, brokenBridge, logBeam, plantedTalwar, reasi, dograHill, contactShadow } from '../../settings.mjs';
import { Scene, shot, cam, truck, truckSet, gust, flagWipe, fog, whip, snow, weather, frost, frostOff, pop, goldIn, shake, sparks, burst, hit, puff, breath, glow, rays, kw, title } from '../../engine.mjs';
import { unit, place, formation, clash, loss, arrow, drawArrow, label, labelIn, card, ground, ridge, water, northArrow, campaignMap, mapFrame, PLACES, place_, stamp, stampIn, dayWheel, pushBack, recoil } from '../../war.mjs';
import { nishanSahib, denseRanks, headCount, gapCheck } from '../../lib/armies.mjs';
import { groundFight } from '../../fight.mjs';
import { mapFight } from '../../mapfight.mjs';

// the French tricolour (blue, white, red verticals) on a pole, for the Napoleon shot
const frFlag = (id, x, y, k, h = 660) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-5" y="${-h}" width="10" height="${h}" fill="#d8dce4" class="ol" style="stroke-width:3"/><circle cx="0" cy="${-h - 6}" r="10" fill="#e0b040" class="ol" style="stroke-width:3"/><g transform="translate(5,${-h + 6})"><g id="${id}-flag"><rect width="66" height="100" fill="#1e3a8a"/><rect x="66" width="66" height="100" fill="#f4f4f0"/><rect x="132" width="66" height="100" fill="#c8283a"/><rect width="198" height="100" fill="none" class="ol" style="stroke-width:3"/></g></g></g>`;
// v6: the losing leaders of the ground fights (toons, fighting on foot): a Ladakhi commander, a Balti commander, a Tibetan commander
const LEAD = {
  ladakhi: { ...PAL.tibet, cloth: '#8a2a30', clothSh: '#6a1a24', torso: '#8a2a30', sleeve: '#8a2a30', sash: '#d8a030', crown: '#2a2a3a', crownSh: '#1a1a2a' },
  balti: { ...PAL.envoy, skin: '#c89468', skinSh: '#a87448', cloth: '#8a7058', clothSh: '#6a5a48', torso: '#8a7058', sleeve: '#8a7058', legs: '#6a5a48', crown: '#e8e0d0', crownSh: '#c8b8a0', beard: '#3a2a1e', border: '#6a5a48' },
  tibet: { ...PAL.tibet },
};
const CU = 2.14;   // hero close-up depth (toon scale 1.0)
const hero = (p, k, o) => man(p, PAL.zorawar, 'hero', k, o);
const faceY = (Y, k, kind = 'hero') => r1(Y - 532 * FIG(kind, k));
// world position of a jawan's muzzle when aiming (arm pose -88)
const muzzleW = (x, y, k, flip) => [r1(x + (flip ? -1 : 1) * 334 * k), r1(y - 160 * k)];
// a row of soldiers: pts [[x, y, k, flip], ...]
const squad = (pre, pts, type, weapon, o = {}) => pts.map(([x, y, k, fl], i) => jawan(`${pre}${i}`, x, y, k, fl, type, typeof weapon === 'function' ? weapon(i) : weapon, { ...o, phase: i % 2 === 1, shield: o.shield && i % 2 === 0 })).join('');
const line = (n, x0, dx, y0, dy, k, flip, jit = 0, seed = 1) => { const R = rng(seed); return [...Array(n)].map((_, i) => [r1(x0 + i * dx + (R() - 0.5) * jit), r1(y0 + i * dy + (R() - 0.5) * jit * 0.3), k, typeof flip === 'function' ? flip(i) : flip]); };
// several ranks, back to front: rows [[y, k, x0, n, dx], ...]
const ranks = (pre, rows, type, weapon, flip, o = {}, seed = 11) => rows.map(([y, k, x0, n, dx], j) => squad(`${pre}${j}-`, line(n, x0, dx, y, 0, k, flip, dx * 0.24, seed + j * 3), type, weapon, o)).join('');
const slung = (x, y, k, tip = '#dfe4ee') => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><path d="M30,-40 L-46,-300" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M30,-40 L-46,-300" stroke="#8a5a2a" stroke-width="5"/><path d="M-52,-292 L-60,-352 L-34,-298 Z" fill="${tip}" class="ol" style="stroke-width:3"/></g>`;
const himal = (pre, o = {}) => `${sky(`${pre}-sky`, o.sky || ['#0e2350', '#2e5aa0', '#a8c8ec'])}${o.stars ? stars(o.stars, 7, 700) : ''}${o.sunAt ? sun(o.sunAt[0], o.sunAt[1], o.sunR || 90) : ''}`;
const range1 = (seed, base, o = {}) => peaks(seed, base, { rock: '#4a5a7a', shade: '#33425e', hMin: 380, hMax: 760, n: 6, ...o });
const range2 = (seed, base, o = {}) => peaks(seed, base, { rock: '#6a7a98', shade: '#4e5e7c', hMin: 220, hMax: 480, n: 7, snowS: '#d4e2f4', ...o });
const storm = { sky: ['#2a3450', '#5a6a88', '#a8b4c8'], rock: '#6a7488', shade: '#566074' };
const stormBack = (pre, seed, base) => `${sky(`${pre}-sky`, storm.sky)}${range2(seed, base, { rock: storm.rock, shade: storm.shade })}`;
// a pennant or banner that goes up on its word (group starts hidden below its pole foot)
const raise = (S, id, t, d = 0.35, from = 150) => S.J(`tl.fromTo('#${id}', { y: ${from}, opacity: 0 }, { y: 0, opacity: 1, duration: ${d}, ease: 'back.out(1.5)', immediateRender: true }, ${r2(t)});`);
const fall = (S, id, t, d = 0.35) => S.J(`tl.fromTo('#${id}', { y: 0, opacity: 1 }, { y: 120, opacity: 0, duration: ${d}, ease: 'power2.in', immediateRender: false }, ${r2(t)});`);
// slow push on a board so it never sits dead still
const drift_ = (sh, t0, t1) => cam(sh, t0, r2(t1 - t0), [1.045, 540, 940], 'none');

export function SCENES({ sfx, scenes, DUR, W, RIVERS }) {
  const open = (id) => { const S = new Scene(id, DUR[id]); S.sfx = (name, t, vol, o) => sfx(S, name, t, vol, o); return [S, (word, nth) => W(id, word, nth)]; };
  // the campaign maps of western Tibet (scenes 5 and 6) and of Chushul (scene 9)
  const tibetMap = (id) => campaignMap(id, [77.0, 82.3, 29.8, 34.6], [90, 420, 900], RIVERS);
  const kailashMark = (x, y) => `<g transform="translate(${x},${y}) scale(0.13)">${kailash(0, 150, 1)}</g>`;

  // ======================= 1. HOOK (v4) =======================
  // Razz's new opening (05-Dec-2026): "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए…
  // ज़ोरावर सिंह जी से।"  A: his silhouette in a snow gust with the question → B: the Khalsa Raj colour spreads from Lahore and
  // Jammu through Ladakh and Baltistan, then a pale route into western Tibet ends on the flag (the Nishan Sahib goes up on the map
  // at "तक") → D: the name reveal (sword raised) → straight into the Jammu intro. v6 note 2: the standing-soldiers shot C is gone.
  {
    const [S, w] = open('hook');
    const tB = r2(w('कौन') - 0.14), tD = r2(w('मिलिए') - 0.2), tz = w('ज़ोरावर');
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
    // B — the Khalsa Raj on the map: colour spreads from Lahore and Jammu through Ladakh and Baltistan; a pale route reaches Tibet
    const M = campaignMap('h-bm', [73.8, 83.2, 29.1, 36.7], [40, 400, 1000], RIVERS);
    const at = (name) => M.pt(...PLACES[name]);
    const LAH = M.pt(31.55, 74.34), [jx, jy] = at('jammu'), [lx, ly] = at('leh'), [rx, ry] = at('rudok'), [gx, gy] = at('gartok'), [kx, ky] = at('taklakot');
    // territory: a tinted, hatched, dashed-edged polygon that swells out from a city (approximate 1841 extent; no modern borders)
    const terr = (id, o, pts, fill, edge, hatch) => { const Q = pts.map(([la, lo]) => M.pt(la, lo)); const d = `M${Q.map(([x, y]) => `${r1(x - o[0])},${r1(y - o[1])}`).join(' L')} Z`;
      return `<g id="${id}" transform="translate(${o[0]},${o[1]}) scale(0)"><path d="${d}" fill="${fill}" fill-opacity="0.42" stroke="none"/><path d="${d}" fill="url(#${id}-ht)"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="8" stroke-dasharray="26 12" stroke-linejoin="round"/></g>`
        + ''; };
    const hatchDef = (id, col) => `<pattern id="${id}-ht" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L0,18" stroke="${col}" stroke-width="4" opacity="0.55"/></pattern>`;
    const RIV = (lat, lon, t, dx = 0, dy = 0) => { const [x, y] = M.pt(lat, lon); return `<text x="${x + dx}" y="${y + dy}" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-style="italic" font-weight="600" font-size="30" fill="#f2f8fc" stroke="#1e4a68" stroke-width="7" paint-order="stroke" stroke-linejoin="round" transform="rotate(-24 ${x + dx} ${y + dy})">${t}</text>`; };
    const FR = mapFrame(M, 'h-bm', { title: 'ख़ालसा राज · सन् १८४१' });
    const pl = (id, name, size, dx, dy) => { const [x, y] = M.pt(...PLACES[name]); return place_(id, x, y, '', { r: 11 }) + label(`${id}-n`, x + dx, y + dy, PLNAME[name], size, { fill: '#fff4cf', sw: 9 }); };
    const PLNAME = { kishtwar: 'किश्तवाड़', leh: 'लेह', skardu: 'स्कर्दू', rudok: 'रुदोक', gartok: 'गारतोक', taklakot: 'तकलाकोट', manasarovar: 'मानसरोवर', kailash: 'कैलाश' };
    const SRI = M.pt(34.08, 74.8), AMR = M.pt(31.63, 74.87);
    const dot = (id, [x, y], text, dx, dy, size = 40) => `<g transform="translate(${x},${y})"><circle r="9" fill="#fff8ec" stroke="${OL}" stroke-width="5"/><circle r="3.4" fill="#b8243a"/></g>${label(id, x + dx, y + dy, text, size, { fill: '#fff4cf', sw: 9 })}`;
    const B = shot(S, 'B', tB, tD, { layers: [
      [1, `${M.svg}${FR.over}
        <defs>${hatchDef('h-r1', '#a8560a')}${hatchDef('h-r2', '#7a1e2c')}</defs>
        ${terr('h-r1', LAH, [[30.3, 73.8], [30.95, 74.6], [31.17, 74.97], [31.0, 75.8], [30.97, 76.5], [31.6, 77.2], [32.3, 77.3], [32.9, 76.0], [33.4, 75.5], [34.0, 75.4], [34.5, 75.5], [34.8, 74.9], [35.0, 73.8]], '#f2a81c', '#a8560a')}
        ${terr('h-r2', [jx, jy], [[32.45, 74.55], [33.1, 74.9], [33.6, 75.4], [34.1, 75.6], [34.5, 75.9], [35.0, 75.4], [35.6, 74.9], [36.0, 75.3], [36.0, 76.4], [35.7, 77.2], [35.4, 77.8], [34.8, 78.5], [34.0, 79.1], [33.2, 79.3], [32.7, 79.4], [32.5, 78.6], [32.4, 78.0], [32.7, 77.2], [33.0, 76.6], [33.0, 75.9], [32.7, 75.2]], '#c8283a', '#7a1e2c')}
        ${arrow('h-ar', [[lx + 18, ly + 8], M.pt(33.8, 78.7), [rx - 20, ry - 6], M.pt(32.4, 80.0), [gx - 6, gy - 20], M.pt(30.9, 80.9), [kx - 10, ky - 26]], '#ffe49a', 24)}
        ${RIV(31.1, 75.6, 'सतलुज', 0, -22)}${RIV(32.35, 75.6, 'चिनाब', 0, 0)}${RIV(34.0, 77.1, 'सिंधु', 0, -26)}${RIV(33.9, 74.3, 'झेलम', 0, -20)}
        ${label('h-khr', ...M.pt(35.95, 77.9), 'ख़ालसा राज', 84, { fill: '#fff4cf' })}${label('h-tib', ...M.pt(33.9, 81.9), 'तिब्बत', 80, { fill: '#e8eefc' })}
        ${place_('h-lah', LAH[0], LAH[1], 'लाहौर', { size: 50, dx: 6, dy: 56 })}${place_('h-jam', jx, jy, 'जम्मू', { size: 46, dx: 8, dy: 58 })}${dot('h-amr', AMR, 'अमृतसर', 70, -16, 40)}${dot('h-sri', SRI, 'श्रीनगर', -10, -26, 40)}
        ${pl('h-ksh', 'kishtwar', 38, 12, 56)}${pl('h-leh', 'leh', 44, 4, -28)}${pl('h-skd', 'skardu', 40, -8, -28)}${pl('h-rud', 'rudok', 40, 80, 12)}${pl('h-gar', 'gartok', 38, -92, 12)}${pl('h-tak', 'taklakot', 36, 0, 58)}${pl('h-mns', 'manasarovar', 33, 108, 12)}${pl('h-kai', 'kailash', 36, 78, 12)}
        <g id="h-nsw" opacity="0">${nishanSahib('h-ns', kx, ky + 8, 0.3)}</g>`],
    ] });
    drift_(B, tB, tD);
    S.J(`tl.fromTo('#h-r1', { attr: { transform: 'translate(${LAH[0]},${LAH[1]}) scale(0)' } }, { attr: { transform: 'translate(${LAH[0]},${LAH[1]}) scale(1)' }, duration: 0.8, ease: 'power2.out', immediateRender: false }, ${r2(w('ख़ालसा') - 0.05)});
      tl.fromTo('#h-r2', { attr: { transform: 'translate(${jx},${jy}) scale(0)' } }, { attr: { transform: 'translate(${jx},${jy}) scale(1)' }, duration: 0.8, ease: 'power2.out', immediateRender: false }, ${r2(w('सीमा') - 0.15)});
      tl.fromTo('#h-nsw', { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.6)', immediateRender: false }, ${r2(w('तक') - 0.1)}); wave('#h-ns-flag', ${r2(w('तक'))}, 2, 7, 0.35);`);
    labelIn(S, 'h-lah-t', r2(tB + 0.15)); labelIn(S, 'h-amr', r2(tB + 0.3)); labelIn(S, 'h-sri', r2(tB + 0.45)); labelIn(S, 'h-jam-t', r2(w('ख़ालसा') + 0.15)); labelIn(S, 'h-khr', w('राज'));
    labelIn(S, 'h-ksh-n', r2(w('की') + 0.05)); labelIn(S, 'h-leh-n', r2(w('सीमा') + 0.05)); labelIn(S, 'h-skd-n', r2(w('सीमा') + 0.2)); labelIn(S, 'h-tib', r2(w('तिब्बत') - 0.05));
    labelIn(S, 'h-rud-n', r2(w('तिब्बत') - 0.05)); labelIn(S, 'h-gar-n', r2(w('तिब्बत') + 0.1)); labelIn(S, 'h-mns-n', r2(w('तिब्बत') + 0.25)); labelIn(S, 'h-kai-n', r2(w('तिब्बत') + 0.4)); labelIn(S, 'h-tak-n', r2(w('तक') - 0.05));
    drawArrow(S, 'h-ar', r2(w('तिब्बत') - 0.25), r2(w('तक') - w('तिब्बत') + 0.45), { silent: true });
    sfx(S, 'drumBed', tB, 0.26, { len: r2(tD - tB), fout: 0.5 }); sfx(S, 'whoosh', w('ख़ालसा') - 0.05, 0.3); sfx(S, 'whoosh', r2(w('सीमा') - 0.15), 0.3); sfx(S, 'thud', w('तक') + 0.1, 0.5);
    whip(S, tB, A, B, 'y', 1);
    // D — मिलिए… ज़ोरावर सिंह जी से: the name reveal, sword raised, the two flags beside him
    const fD = faceY(1780, CU);
    const D = shot(S, 'D', tD, S.dur, { cam: [1.3, 540, fD + 150], layers: [
      [0, `${sky('h-skyD', ['#1a2a50', '#8a5a6a', '#f8b878'])}${glow(S, 540, fD - 40, 560, 'glowGold', [[tz, 0.9, 0.3, 0.8, 0.6]])}${range2(53, 1520, { rock: '#6a6080', shade: '#524a66', snow: '#ffe8d0', snowS: '#f0c8b8' })}`],
      [0.7, `${nishanSahib('h-dn', 270, 1850, 1.05)}${pennant('h-dp', 810, 1850, 1.0, true)}`],
      [1, hero('h-Z4', CU, { X: 540, Y: 1780, arms: P.swordDown() })],
    ] });
    cam(D, tD, r2(S.dur - tD), [1.62, 540, fD + 60], 'power1.out');
    S.J(`brow('#h-Z4', ${tD}, 14, 0.01); cloak('#h-Z4', ${tD}, ${r2(S.dur - tD)}, 6); swing('#h-Z4', ${r2(tz - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); face('#h-Z4', ${tz}, 'O', 'S'); wave('#h-dn-flag', ${tD}, ${r2(S.dur - tD)}, 6, 0.4); wave('#h-dp-flag', ${tD}, ${r2(S.dur - tD)}, 6, 0.4); blink('#h-Z4', ${r2(S.dur - 0.9)});`);
    whip(S, tD, B, D, 'y', 1);   // v6 note 2: the map cuts straight to the name reveal (the standing-soldiers shot C is gone)
    title(S, 't2', w('मिलिए'), r2(tz - w('मिलिए') - 0.05), 'मिलिए…', { top: 300, size: 104, sweep: 0.4 });
    title(S, 't3', tz, r2(S.dur - tz), 'ज़ोरावर सिंह जी', { top: 300, size: 100, sweep: 0.55, hold: true });
    sfx(S, 'riser', r2(tD), 0.18, { from: 0.4 }); sfx(S, 'unsheath', r2(tz - 0.1), 0.5); sfx(S, 'drum', tz, 0.4); sfx(S, 'impact', tz, 0.5);
    weather.blizzard(S, { t1: tB + 0.2 });
    weather.heavy(S, { t0: 0, t1: tB + 0.2, wind: 420 });
    weather.gold(S, { t0: tz });
    scenes.push(S);
  }

  // ======================= 2. WAZIR =======================
  // the sword raised (name) → Kahlur: the young man leaves home → Jammu: he joins Gulab Singh's ranks → Reasi fort →
  // the storeroom: the ledger slammed on spoiled grain → the Raja approves → Kishtwar: वज़ीर
  {
    const [S, w] = open('wazir');
    // v5: the hook already named him, so the scene opens straight on Kahlur ("कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया"):
    // the place label on "कहलूर", the name title on his name, then Jammu on "और".
    const tB = 0, tC = r2(w('और') - 0.1), tD = r2(w('रियासी') - 0.1), tE = r2(w('फ़ौज', 2) - 0.2), tF = r2(w('और', 2) - 0.12), tG = r2(w('किश्तवाड़') - 0.25);
    const tn = w('ज़ोरावर');
    title(S, 't1', tn, r2(tC - tn - 0.05), 'ज़ोरावर सिंह कहलूरिया', { top: 330, size: 92 });
    sfx(S, 'drum', tn, 0.4); sfx(S, 'impact', tn, 0.3);
    // B — Kahlur: bundle on a stick behind his shoulder, he walks away from the stone house
    const ys = FIG('young', 1.35), YX = 640, YY = 1800;
    const stick = `<path d="M${r1(YX + 60 * ys)},${r1(YY - 420 * ys)} L${r1(YX + 262 * ys)},${r1(YY - 626 * ys)}" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M${r1(YX + 60 * ys)},${r1(YY - 420 * ys)} L${r1(YX + 262 * ys)},${r1(YY - 626 * ys)}" stroke="#8a5a2a" stroke-width="5"/>
      <g transform="translate(${r1(YX + 280 * ys)},${r1(YY - 640 * ys)}) scale(${r2(ys * 1.9)})"><path d="M-40,2 Q-30,-40 18,-34 Q56,-12 36,28 Q-6,52 -36,30 Z" fill="#c8a878" class="ol"/><path d="M-14,-30 L-2,-48 L14,-34" fill="#c8a878" class="ol" style="stroke-width:3"/></g>`;
    const B = shot(S, 'B', tB, tD, { cam: [1.15, 540, 1500], layers: [
      [0.4, kahlur('w-kh')],
      [1, `<g id="w-yb">${stick}${man('w-Y1', PAL.young, 'young', 1.35, { X: YX, Y: YY, flip: true, arms: { R: [-10, 8], L: [118, 40] }, ex: { e: 'O', m: 'S' } })}</g>`],
      [1.4, `<path d="M-900,2020 Q540,1890 2000,2020 L2000,2600 L-900,2600 Z" fill="#4a7a3a"/>`],
    ] });
    truck(B, tB, r2(tC - tB), -r1(31 * tC), 0, 'none');
    S.J(`tl.fromTo('#w-Y1-lgL', { attr: { transform: 'rotate(-13)' } }, { attr: { transform: 'rotate(13)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1}, immediateRender: true }, ${tB});
      tl.fromTo('#w-Y1-lgR', { attr: { transform: 'rotate(13)' } }, { attr: { transform: 'rotate(-13)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1}, immediateRender: true }, ${tB});
      tl.fromTo('#w-Y1-upper', { attr: { transform: 'rotate(6.5 0 -80)' } }, { attr: { transform: 'rotate(6 0 -80)' }, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.4) + 1}, immediateRender: true }, ${tB});
      tl.fromTo('#w-yb', { y: 0 }, { y: -7, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tC / 0.2) + 1}, immediateRender: false }, ${tB});
      move('#w-yb', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: -${r1(66 * tC)} });`);
    kw(S, 'k1', w('कहलूर'), r2(tn - w('कहलूर') - 0.1), 'कहलूर (बिलासपुर)', { dark: true });
    sfx(S, 'whoosh', 0.1, 0.3); sfx(S, 'swell', 0.3, 0.14);
    // C — Jammu: ranks drill before the palace; the young man marches in and takes his place; Gulab Singh watches
    const drill = ranks('w-r', denseRanks({ y0: 1600, y1: 1790, k0: 0.58, k1: 0.84, rows: 5, xL: -100, xR: 1180, fit: 0.7 }), 'dogra', (i) => (i % 3 === 1 ? 'spear' : 'musket'), false, {}, 3);
    const tIn = r2(w('सिपाही') + 0.1);
    const C = shot(S, 'C', tC, tD, { cam: [1.1, 400, 1300], layers: [
      [0.5, jammu('w-jm')],
      [0.5, man('w-G1', PAL.gulab, 'raja', 0.75, { X: 540, Y: 1088, pose: 'seated', arms: { R: [-40, -40], L: [30, 30] } })],
      [1, `<g id="w-rk">${drill}</g><g id="w-yc">${man('w-Y2', PAL.young, 'young', 1.04, { X: -110, Y: 1860, arms: P.rest() })}</g>${pennant('w-pn1', 130, 1700, 0.9)}${pennant('w-pn2', 840, 1700, 0.9, true)}`],
    ] });
    cam(C, tC, 2.2, [1.1, 540, 1320], 'none'); cam(C, r2(tC + 2.2), r2(tD - tC - 2.2), [1.0, 540, 1120], 'power1.inOut');
    S.J(`jog('#w-rk', ${tC}, 2.4, 0.4, 11); jogT('#w-Y2', ${tC}, ${r2(tIn - tC)}, 0.36); move('#w-yc', ${tC}, ${r2(tIn - tC)}, { x: 0 }, { x: 650 }, 'sine.out');
      wave('#w-pn1-flag', ${tC}, ${r2(tD - tC)}, 6); wave('#w-pn2-flag', ${tC + 0.1}, ${r2(tD - tC - 0.1)}, 6); swing('#w-Y2', ${w('आए')}, 0, -112, 0.3, 'power2.out'); face('#w-Y2', ${w('आए')}, 'O', 'S');`);
    whip(S, tC, B, C, 'x', 1);
    kw(S, 'k2', w('जम्मू'), r2(tD - w('जम्मू')), 'राजा गुलाब सिंह · जम्मू', { dark: true });
    sfx(S, 'whoosh', tC - 0.05, 0.35); sfx(S, 'drumBed', tC, 0.2, { len: r2(tD - tC), fout: 1 });
    // D — crane up from the Chenab to Reasi fort on its hill (v6, note 3: Bhimgarh-style Dogra fort, dawn sky with clouds and a low sun,
    // the Pir Panjal in haze, wooded hills, the fort hill with terraces, a zigzag path, houses at its foot, the Chenab with glints, birds)
    const RS = reasi('w-rs'), dD = r2(tE - tD);
    const D = shot(S, 'D', tD, tE, { layers: RS.layers });
    truckSet(D, 0, 380); truck(D, tD, dD, 0, -380, 'power2.out');
    S.J(`wave('#${RS.ids.flag}', ${tD}, ${dD}, 6);
      ${RS.ids.flaps.map((id, i) => `tl.fromTo('#${id}', { scaleY: 1 }, { scaleY: 0.25, duration: 0.22, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(dD / 0.22) + 1}, svgOrigin: '0 0', immediateRender: false }, ${r2(tD + i * 0.05)});`).join('\n      ')}
      move('#${RS.ids.birds}', ${tD}, ${dD}, { x: 0 }, { x: 150 }, 'none'); move('#${RS.ids.clouds}', ${tD}, ${dD}, { x: 0 }, { x: 36 }, 'none');
      tl.fromTo('#${RS.ids.glints}', { opacity: 1 }, { opacity: 0.55, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(dD / 0.4) + 1}, immediateRender: false }, ${tD});`);
    whip(S, tD, C, D, 'y', -1);
    kw(S, 'k3', w('रियासी'), r2(tE - w('रियासी')), 'रियासी का क़िला', { dark: true });
    sfx(S, 'whoosh', tD - 0.05, 0.3);
    // E — the storeroom: the ledger comes down on a split sack of spoiled grain
    const tS = w('बर्बादी');
    const E = shot(S, 'E', tE, tF, { layers: [
      [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#4a3428"/>${[...Array(12)].map((_, i) => `<path d="M${-900 + i * 260},400 L${-900 + i * 260},1700" stroke="#3a281e" stroke-width="8"/>`).join('')}<path d="M-200,1100 L-200,700 Q100,480 400,700 L400,1100 Z" fill="#2a1a14"/><path d="M700,1100 L700,700 Q1000,480 1300,700 L1300,1100 Z" fill="#2a1a14"/>${lamp(100, 980, 1.2)}${lamp(1000, 980, 1.2)}<rect x="-900" y="1600" width="2900" height="1000" fill="#5a4030"/>`],
      [1, `${sack(-80, 1640, 1.3)}${sack(120, 1660, 1.2)}${sack(980, 1650, 1.25, true)}${sack(1180, 1640, 1.3)}${sack(700, 1735, 1.5, true)}${man('w-Y3', PAL.young, 'young', 1.9, { X: 390, Y: 1800, arms: P.ledger() })}${puff(S, 680, 1490, tS, 1.2, 1.2, 'smokeG')}`],
    ] });
    cam(E, tE, r2(tS - tE), [1.0, 540, 1150], 'none'); cam(E, tS, 0.3, [1.35, 600, 1300], 'power3.out'); cam(E, r2(tS + 0.3), r2(tF - tS - 0.3), [1.42, 600, 1320], 'none');
    S.J(`swing('#w-Y3', ${r2(tS - 0.4)}, 0, 30, 0.4, 'power3.in'); brow('#w-Y3', ${tS}, 16, 0.15); face('#w-Y3', ${r2(tS + 0.6)}, 'O', 'N'); tl.to('#w-Y3-RA', { attr: { transform: 'rotate(-55)' }, duration: 0.5, ease: 'power2.out' }, ${r2(tS + 0.75)});`);
    fog(S, tE, 600, 1300, '#f4e4c8');
    shake(S, tS, 12, 6);
    kw(S, 'k4', w('राशन'), r2(tF - w('राशन')), 'राशन की बर्बादी');
    sfx(S, 'thud', tS, 0.65); sfx(S, 'whoosh', tS - 0.35, 0.25);
    // F — the Raja approves
    const F = shot(S, 'F', tF, tG, { cam: [1.25, 540, 1250], layers: [
      [0, `${hall('w-hl', { wall: '#6a2a24', hang: '#c8a040', floor: '#7a4a2e' })}${glow(S, 540, 1100, 520, 'glowL', [[tF, 0.5, 0.3, 0.8, 0.5]])}`],
      [1, `<path d="M200,1820 L200,1480 Q540,1360 880,1480 L880,1820 Z" fill="#c89a3a" class="ol"/><rect x="160" y="1700" width="760" height="140" rx="20" fill="#8a1e30" class="ol"/>${man('w-G2', PAL.gulab, 'raja', 2.32, { X: 540, Y: 1820, pose: 'seated', arms: { R: [-40, -40], L: [30, 30] } })}`],
    ] });
    cam(F, tF, r2(tG - tF), [1.34, 540, 1200], 'none');
    S.J(`face('#w-G2', ${r2(tF + 0.3)}, 'O', 'S'); swing('#w-G2', ${w('सूझबूझ')}, 0, -70, 0.45, 'power2.out'); nod('#w-G2', ${w('बन')}, 0, 6, 0.35);`);
    fog(S, tF, 540, 1200, '#f8e8c8');
    kw(S, 'k5', w('सूझबूझ'), r2(tG - w('सूझबूझ')), 'अपनी सूझबूझ से');
    sfx(S, 'swell', w('सूझबूझ'), 0.2);
    // G — Kishtwar: the valley and fort; the Wazir, his men raise their weapons
    const tv = w('वज़ीर');
    const G = shot(S, 'G', tG, S.dur, { layers: [
      [0, himal('w-G', { sky: ['#1a3a7a', '#5a8ad0', '#f0d098'] })],
      [0.35, `${range1(81, 1150, { hMin: 300, hMax: 640 })}${dograHill(770, 1190, 0.34, { flag: 'w-kfl' })}`],
      [0.7, `${field(82, 1350, '#3e6a44', { amp: 40 })}${[-400, -200, 60, 980, 1200, 1400].map((x, i) => deodar(x, 1420 + (i % 2) * 30, 0.9 + (i % 3) * 0.1)).join('')}`],
      [1, `${field(83, 1560, '#5a7a4a', { amp: 20 })}${ranks('w-m', [[1590, 0.82, -90, 4, 132], [1690, 0.98, -40, 3, 150]], 'dogra', (i) => (i % 2 ? 'spear' : 'sword'), false, {}, 7)}${ranks('w-n', [[1590, 0.82, 760, 4, 132], [1690, 0.98, 800, 3, 150]], 'dogra', (i) => (i % 2 ? 'spear' : 'sword'), true, {}, 9)}${glow(S, 540, faceY(1800, 1.6), 380, 'glowGold', [[tv, 0.9, 0.3, 0.6, 0.8]])}${hero('w-Z2', 1.6, { X: 540, Y: 1800, arms: P.swordDown() })}`],
    ] });
    truckSet(G, 0, 480); truck(G, tG, 0.75, 0, -480, 'power2.out'); truck(G, r2(tG + 0.75), r2(S.dur - tG - 0.75), 0, -34, 'none');
    S.J(`cloak('#w-Z2', ${tG}, ${r2(S.dur - tG)}, 5); wave('#w-kfl', ${tG}, ${r2(S.dur - tG)}, 6); cheer('#w-G', ${tv}, 0.6); swing('#w-Z2', ${r2(tv - 0.1)}, 0, -138, 0.35, 'back.out(1.4)'); brow('#w-Z2', ${tv}, 14, 0.2); face('#w-Z2', ${tv}, 'O', 'S');`);
    whip(S, tG, F, G, 'y', -1);
    title(S, 't2', w('किश्तवाड़'), r2(S.dur - w('किश्तवाड़')), 'किश्तवाड़ के वज़ीर', { top: 320, size: 100, hold: true });
    sfx(S, 'yell', tv, 0.18, { from: 2.6, len: 1.5, fout: 0.5 }); sfx(S, 'impact', w('किश्तवाड़'), 0.4);
    weather.gold(S, { t0: tG });
    scenes.push(S);
  }

  // ======================= 3. LADAKH 1834 =======================
  // the column with the general at its head → roped over the glacier pass → MAP: Kishtwar → passes → Suru → Leh → battle
  // ranks → the tribute → torches: revolt → MAP: ten days back over the mountains → Leh at dawn
  {
    const [S, w] = open('ladakh');
    const tB = r2(w('ज़ोरावर') - 0.1), tC = r2(w('लद्दाख़') - 0.1), tD = r2(w('के') - 0.03), tE = r2(w('और') - 0.08), tF = r2(w('बग़ावत') - 0.1), tG = r2(w('सिर्फ़') - 0.1), tHit = r2(w('वो') - 0.05), tH = r2(tHit + 0.05 + 1.0);   // v6 battle beat: contact at Leh when the column arrives, the board holds 1.0 s, then the fight
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, himal('l-A', { sky: ['#123a7a', '#4a86d0', '#d8e8f8'] })],
      [0.25, range1(91, 1150, { rock: '#8a7468', shade: '#6a5650' })],
      [0.55, `${range2(92, 1330, { rock: '#a08a72', shade: '#806c5a', line: 0.3 })}<path d="M-900,1420 Q540,1370 2000,1420 L2000,1470 Q540,1440 -900,1470 Z" fill="#5a9ad0"/>${[-300, 120, 900, 1300].map((x) => poplar(x, 1440, 0.55)).join('')}`],
      [1, `${field(93, 1480, '#c8b08a', { amp: 16 })}<g id="l-colA">${ranks('l-a', denseRanks({ y0: 1500, y1: 1700, k0: 0.38, k1: 0.68, rows: 8, xL: -1000, xR: 1250, fit: 0.66 }), 'dogra', (i) => (i % 3 ? 'musket' : 'spear'), false, {}, 4)}${yak('l-y1', -300, 1700, FIG('yak', 0.7), false)}<g id="l-ride">${heroRide('l-Z1', PAL.zorawar, { X: 770, Y: 1730, k: 0.86, arms: P.swordDown(), ex: { e: 'O' }, coat: '#f2eee6' })}</g>${pennant('l-pn', 960, 1640, 0.72, true)}${ranks('l-b', denseRanks({ y0: 1860, y1: 1860, k0: 0.92, k1: 0.92, rows: 1, xL: -1000, xR: 1250, fit: 0.85 }), 'dogra', (i) => (i % 3 === 1 ? 'spear' : 'musket'), false, {}, 15)}</g>`],
      [1.4, rocks(94, [[-100, 1990, 1.4], [1150, 1970, 1.6]], '#7a6a5a', false)],
    ] });
    truck(A, 0, tB, 220, 0, 'none');
    S.J(`jog('#l-A', 0, ${tB}, 0.36); gallop('#l-A', 0, ${tB}, 0.36, 14); move('#l-colA', 0, ${tB}, { x: 0 }, { x: 300 }); wave('#l-pn-flag', 0, ${tB}, 6); bob('#l-Z1-ride', 0, ${tB}, 6, 0.36);`);
    kw(S, 'k1', w('साल'), r2(w('पाँच') - w('साल') - 0.1), 'लद्दाख़ · 1834');
    kw(S, 'k2', w('पाँच'), r2(tB - w('पाँच')), 'क़रीब 5,000 सैनिक');
    sfx(S, 'drumBed', 0, 0.3, { len: tB, fout: 1 }); sfx(S, 'gallop', 1.2, 0.2, { len: 3, fout: 1 });
    // B — the pass: a roped climb up the ice, spears slung; one man slips and is hauled back
    const sl = (x) => r1(2300 - 1.05 * (x + 200)), bp = [-80, 80, 240, 400, 560, 720, 880];
    const climbers = bp.map((x, i) => `<g id="l-c${i}">${slung(x - 14, sl(x) + 8, 0.7)}${jawan(`l-cj${i}`, x, sl(x), 0.7, false, 'dograW', 'none', { lean: 16, phase: i % 2, pose: -35 })}</g>`).join('');
    const B = shot(S, 'B', tB, tD, { layers: [
      [0, sky('l-skyB', ['#3a4e70', '#7a90b4', '#c8d6ea'])],
      [0.3, range2(101, 1000, { rock: '#7a8aa8', shade: '#62729a' })],
      [1, `<path d="M-900,2600 L-200,2300 L1300,720 L2000,560 L2000,2600 Z" fill="#e8f0f8"/><path d="M-200,2300 L1300,720 L1500,1100 L300,2600 Z" fill="#c8daf0"/>${crevasses(102, 1300, 2200, 6)}<g id="l-climb"><polyline points="${bp.map((x) => `${x},${r1(sl(x) - 80)}`).join(' ')}" fill="none" stroke="#c8a878" stroke-width="5"/>${climbers}</g>`],
    ] });
    truckSet(B, 0, 200); truck(B, tB, r2(tC - tB), 150, -160, 'sine.inOut');
    const tSl = r2(w('दर्रे') + 0.05);
    S.J(`jog('#l-B', ${tB}, ${r2(tC - tB)}, 0.46, 12); move('#l-climb', ${tB}, ${r2(tC - tB)}, { x: 0, y: 0 }, { x: 120, y: -126 });
      tl.fromTo('#l-c3', { y: 0 }, { y: 64, duration: 0.22, ease: 'power2.in', immediateRender: false }, ${tSl}); tl.to('#l-c3', { y: 0, duration: 0.45, ease: 'power2.out' }, ${r2(tSl + 0.32)});
      arms('#l-cj2', ${r2(tSl + 0.1)}, 0, -75, 0.22, 'power2.out'); arms('#l-cj4', ${r2(tSl + 0.1)}, 0, -75, 0.22, 'power2.out'); arms('#l-cj2', ${r2(tSl + 0.6)}, -75, 0, 0.3); arms('#l-cj4', ${r2(tSl + 0.6)}, -75, 0, 0.3);`);
    gust(S, tB);
    kw(S, 'k3', w('बर्फ़ीले'), r2(tC - w('बर्फ़ीले')), 'बर्फ़ीले दर्रे पार');
    sfx(S, 'stormBed', tB, 0.25, { len: r2(tC - tB), fin: 0.2, fout: 0.5 }); sfx(S, 'snowBed', tB + 0.2, 0.4, { len: 1.8, fout: 0.5 }); sfx(S, 'whoosh', tSl, 0.35);
    // C — MAP: over the passes into the Suru valley and on to Leh, three clashes on the way
    const M = campaignMap('l-map', [74.9, 78.2, 32.9, 35.25], [40, 520, 1000], RIVERS);
    const at = (name) => M.pt(...PLACES[name]);
    const [kx, ky] = at('kishtwar'), [sx, sy] = at('suru'), [lx, ly] = at('leh');
    const C = shot(S, 'C', tC, tD, { layers: [
      [1, `${M.svg}${label('l-reg', ...M.pt(34.78, 76.95), 'लद्दाख़', 96, { fill: '#e8f6f2' })}${place_('l-kw', kx, ky, '')}${place_('l-leh', lx, ly, 'लेह', { size: 84, dy: -40, r: 20 })}
        ${arrow('l-ar1', [[kx, ky - 20], M.pt(33.8, 75.72), [sx - 8, sy + 28]], 'us', 34)}${arrow('l-ar2', [[sx + 24, sy - 6], M.pt(34.47, 76.4), M.pt(34.24, 76.95), [lx - 48, ly + 12]], 'us', 34)}
        ${unit('l-l1', 'ladakh', 'infantry', ...M.pt(34.55, 76.2), 20, 0.56)}${unit('l-l2', 'ladakh', 'infantry', ...M.pt(34.45, 76.85), -12, 0.56)}${unit('l-l3', 'ladakh', 'infantry', ...M.pt(34.06, 77.42), 24, 0.56)}
        ${unit('l-u1', 'us', 'infantry', kx + 34, ky + 6, -74, 0.6)}${unit('l-u2', 'us', 'infantry', kx - 4, ky + 74, -74, 0.54)}${unit('l-u3', 'us', 'cavalry', kx + 100, ky + 66, -74, 0.5)}
        ${stamp('l-s1', ...M.pt(34.42, 76.06), 'clash', 1)}${stamp('l-s2', ...M.pt(34.36, 76.66), 'clash', 1)}${stamp('l-s3', ...M.pt(34.13, 77.22), 'clash', 1)}
        ${card('l-cdU', 800, 1180, 'us')}${card('l-cdL', 900, 600, 'ladakh')}${northArrow(120, 620)}`],
    ] });
    drift_(C, tC, tD);
    labelIn(S, 'l-reg', r2(tC + 0.15)); drawArrow(S, 'l-ar1', r2(tC + 0.05), r2(w('उतरे') - tC - 0.05));
    place(S, 'l-u1', r2(tC + 0.25), 1.2, [sx - 20, sy + 80, -80]); place(S, 'l-u2', r2(tC + 0.4), 1.3, [sx - 70, sy + 160, -78]); place(S, 'l-u3', r2(tC + 0.5), 1.35, [sx + 50, sy + 165, -70]);
    drawArrow(S, 'l-ar2', w('सुरु'), 0.9);
    stampIn(S, 'l-s1', w('सुरु') + 0.12); pushBack(S, ['l-l1'], ['l-u1'], r2(w('सुरु') + 0.1), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l1', w('सुरु') + 0.2, 0.55, 0.4);
    place(S, 'l-u1', w('घाटी'), 0.75, [...M.pt(34.42, 76.6), -8]); place(S, 'l-u2', w('घाटी') + 0.05, 0.8, [...M.pt(34.34, 76.3), -20]); place(S, 'l-u3', w('घाटी') + 0.1, 0.8, [...M.pt(34.2, 76.55), -6]);
    stampIn(S, 'l-s2', w('से') + 0.08); pushBack(S, ['l-l2'], ['l-u2'], r2(w('से') + 0.04), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l2', w('से') + 0.15, 0.55, 0.4);
    stampIn(S, 'l-s3', w('तक') + 0.1); pushBack(S, ['l-l3'], ['l-u3'], r2(w('तक') + 0.06), { dir: [1, -0.3], dist: 85, silent: true }); loss(S, 'l-l3', w('तक') + 0.18, 0.55, 0.35); labelIn(S, 'l-leh-t', w('लेह') - 0.1);
    gust(S, tC);
    sfx(S, 'drum', tC + 0.05, 0.3, { len: 2.4, fout: 0.8 });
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
    // E — the tribute: the Gyalpo holds the silver tray and white khata in both hands; the general bows his head
    const gs = FIG('man', 1.46), GX = 770, GY = 1800;
    const tray = `<g transform="translate(${GX},${GY}) scale(${r2(-gs)},${r2(gs)})"><g transform="translate(0,-312)"><ellipse rx="92" ry="20" fill="#c8ccd6" class="ol"/><ellipse rx="74" ry="13" fill="#aab0bc"/>${[[-38, -14], [-6, -19], [30, -13], [-18, -30], [14, -30], [46, -16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#e8ecf2" class="ol" style="stroke-width:3"/>`).join('')}</g>${[-82, 82].map((x) => `<circle cx="${x}" cy="-302" r="17" fill="${PAL.gyalpo.skin}" class="ol"/>`).join('')}</g>`;
    const E = shot(S, 'E', tE, tF, { cam: [1.4, 530, 1470], layers: [
      [0, `${hall('l-hl')}${lamp(-80, 1680, 1.3)}${lamp(1160, 1680, 1.3)}`],
      [1, `<g id="l-Kg">${man('l-K', PAL.gyalpo, 'man', 1.46, { X: GX, Y: GY, flip: true, arms: { R: P.offer().R.concat('khata'), L: P.offer().L }, ex: { e: 'O', m: 'N' } })}${tray}</g>${hero('l-Z3', 1.38, { X: 300, Y: 1800, arms: P.swordDown() })}`],
    ] });
    cam(E, tE, r2(tF - tE), [1.54, 525, 1480], 'none');
    S.J(`tl.fromTo('#l-Kg', { x: 0 }, { x: -40, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, ${w('राजा')}); nod('#l-K', ${w('क़बूल')}, 0, 10, 0.6); nod('#l-Z3', ${w('किया')}, 0, 6, 0.4); cloak('#l-Z3', ${tE}, ${r2(tF - tE)}, 2);
      tl.to('#l-E .lmp', { opacity: 0.7, duration: 0.2, yoyo: true, repeat: ${Math.round((tF - tE) / 0.2)}, ease: 'sine.inOut' }, ${tE});`);
    fog(S, tE, 540, 1300, '#f8e8c8');
    kw(S, 'k5', w('लद्दाख़', 2), r2(w('जम्मू') - w('लद्दाख़', 2) - 0.05), 'लद्दाख़ के राजा');
    kw(S, 'k6', w('जम्मू'), r2(tF - w('जम्मू')), 'जम्मू को सालाना ख़िराज');
    sfx(S, 'swell', w('सालाना'), 0.25); sfx(S, 'whoosh', tE, 0.2);
    // F — revolt: torches along the wall at night
    const torches = ranks('l-t', [[1500, 0.6, 40, 8, 138], [1640, 0.76, -20, 7, 176]], 'ladakhi', 'torch', (i) => i % 2 === 1, { poseL: 20 }, 9);
    const F = shot(S, 'F', tF, tG, { layers: [
      [0, `${sky('l-skyF', ['#040a1e', '#14204a', '#3a3460'])}${stars(90, 21, 900)}${moon(820, 620, 54)}`],
      [0.4, `${peaks(121, 1200, { rock: '#1e2640', shade: '#141a30', snow: '#8a9ac0', snowS: '#6a7aa0', hMin: 300, hMax: 560 })}`],
      [1, `<rect x="-900" y="1420" width="2900" height="1200" fill="#3a3044"/><path d="M-900,1420 L2000,1420" stroke="#1a1424" stroke-width="10"/>${[...Array(30)].map((_, i) => `<rect x="${-900 + i * 100}" y="1390" width="60" height="34" fill="#3a3044" class="ol" style="stroke-width:3"/>`).join('')}${torches}`],
    ] });
    cam(F, tF, r2(tG - tF), [1.14, 540, 1300], 'power1.out');
    S.J(`flick('#l-F', ${tF}, ${r2(tG - tF)}); arms('#l-F', ${r2(tF + 0.15)}, 0, -16, 0.3, 'sine.inOut'); arms('#l-F', ${r2(tF + 0.5)}, -16, 6, 0.3, 'sine.inOut');`);
    gust(S, tF);
    title(S, 't1', w('बग़ावत'), r2(tG - w('बग़ावत')), 'बग़ावत!', { top: 330, size: 130, sweep: 0.22 });
    sfx(S, 'horn', tF, 0.2, { len: 1.2, fout: 0.4 }); sfx(S, 'fireBed', tF, 0.35, { len: r2(tG - tF), fout: 0.3 }); sfx(S, 'yell', tF + 0.05, 0.18, { from: 2.6, len: 0.9, fout: 0.3 });
    // G — MAP: the fast march back over the mountains, ten days
    const N = campaignMap('l-map2', [74.9, 78.2, 32.9, 35.25], [40, 520, 1000], RIVERS);
    const G = shot(S, 'G', tG, tH, { layers: [
      [1, `${N.svg}${label('l-reg2', ...N.pt(34.78, 76.95), 'लद्दाख़', 96, { fill: '#e8f6f2' })}${place_('l-kw2', kx, ky, '')}${place_('l-leh2', lx, ly, 'लेह', { size: 84, dy: -40, r: 20 })}
        ${arrow('l-ar3', [[kx + 18, ky - 4], N.pt(33.6, 76.28), N.pt(33.46, 76.86), N.pt(33.74, 77.2), [lx - 16, ly + 52]], 'us', 38)}
        ${unit('l-r1', 'ladakh', 'infantry', lx - 96, ly - 8, 10, 0.52)}${unit('l-r2', 'ladakh', 'infantry', lx + 96, ly - 20, -14, 0.52)}${unit('l-v1', 'us', 'cavalry', kx + 40, ky + 10, -30, 0.62)}${unit('l-v2', 'us', 'infantry', kx - 10, ky + 84, -30, 0.52)}
        ${clash(S, lx - 20, ly + 6, tHit, 0.7, ['l-r1', 'l-r2'], { silent: true })}${dayWheel(S, 'l-day', 860, 1230, 10, w('दस') - 0.2, r2(tHit - w('दस') + 0.2))}${card('l-cdU2', 200, 930, 'us')}${card('l-cdL2', 900, 600, 'ladakh')}${northArrow(120, 620)}`],
    ] });
    labelIn(S, 'l-reg2', r2(tG + 0.05), 0.2); labelIn(S, 'l-leh2-t', r2(tG + 0.1), 0.2);
    drawArrow(S, 'l-ar3', r2(tG + 0.1), r2(tHit - tG - 0.1), { ease: 'sine.inOut' });
    place(S, 'l-v1', r2(tG + 0.25), 0.7, [...N.pt(33.6, 76.35), 10], 'none'); place(S, 'l-v1', r2(tG + 0.95), 0.75, [...N.pt(33.5, 76.9), -14], 'none'); place(S, 'l-v1', r2(tG + 1.7), r2(tHit - tG - 1.7), [lx - 40, ly + 105, -62], 'power1.out');
    place(S, 'l-v2', r2(tG + 0.4), 0.8, [...N.pt(33.46, 76.15), 5], 'none'); place(S, 'l-v2', r2(tG + 1.2), 0.75, [...N.pt(33.42, 76.72), 0], 'none'); place(S, 'l-v2', r2(tG + 1.95), r2(tHit - tG - 1.85), [lx - 150, ly + 150, -55], 'power1.out');
    pushBack(S, ['l-r1', 'l-r2'], ['l-v1', 'l-v2'], r2(tHit + 0.05), { dir: [0.6, -0.8], dist: 110, silent: true, d: 0.8 }); loss(S, 'l-r1', tHit + 0.18, 0.5, 0.4); loss(S, 'l-r2', tHit + 0.23, 0.5, 0.4);
    whip(S, tG, F, G, 'x', -1);
    kw(S, 'k7', w('पहाड़'), r2(tH - w('पहाड़')), 'पहाड़ लाँघकर', { dark: true });
    sfx(S, 'gallopBed', tG, 0.28, { len: r2(tH - tG), fout: 0.4 }); sfx(S, 'slash', tHit + 0.05, 0.45);
    // H — he is in Leh again (v6 battle beat): the revolt is put down at dawn below the palace; he raises his sword on "गए"
    const H = groundFight(S, 'H', tH, S.dur, {
      back: [[0.5, leh('l-lh', { sky: ['#2a3a7a', '#bf6a52', '#f8d090'], sun: [250, 760] })]],   // middle stop a little deeper than v5 (#d87a5a): the cream title "फिर लेह में" had only 2.9:1 on it, the check wants 3:1
      ground: { y: 1600, col: '#8a7458', seed: 141 }, atk: { type: 'dogra', weapon: (i) => (i % 2 ? 'spear' : 'sword') }, def: { type: 'ladakhi', weapon: (i) => (i % 2 ? 'sword' : 'spear') },
      hero: true, raise: r2(tH + 1.05), leader: { pal: LEAD.ladakhi }, cy: 1150,
    });
    whip(S, tH, G, H, 'x', 1, { strong: true });
    S.J(`brow('#l-H-H', ${w('गए')}, 14, 0.2);`);
    kw(S, 'k8', r2(tH + 0.06), r2(S.dur - tH - 0.06), 'फिर लेह में', { hold: true });
    sfx(S, 'impact', w('गए'), 0.45);
    weather.light(S, { t1: tB + 0.1, wind: 40 });
    weather.blizzard(S, { t0: tB, t1: tC + 0.1 });
    weather.embers(S, { t0: tF, t1: tG + 0.1 });
    weather.light(S, { t0: tH });
    scenes.push(S);
  }

  // ======================= 4. BALTISTAN =======================
  // Baltistan → BOARD: the Indus, its bridge broken, the column stalls → trees come down → logs over icy water → BOARD:
  // across, Skardu ringed, about 15 days, the banner changes → the Dogra lines before the fort: क़िला फ़तह
  {
    const [S, w] = open('baltistan');
    const tB = r2(w('सामने') - 0.12), tC = r2(w('पेड़') - 0.28), tD = r2(w('उस') - 0.08), tE = r2(w('स्कर्दू') - 0.15), tF = r2(w('फ़तह') - 0.06);
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, himal('b-A', { sky: ['#14305e', '#4a72ac', '#d8d8e0'] })],
      [0.3, peaks(401, 1150, { rock: '#6e6260', shade: '#524846', hMin: 440, hMax: 820, n: 5 })],
      [0.6, peaks(402, 1360, { rock: '#8a7a6c', shade: '#6a5c50', hMin: 220, hMax: 460, n: 6, line: 0.3 })],
      [1, `${field(403, 1500, '#b8a48a', { amp: 20 })}<g id="b-colA">${ranks('b-a', denseRanks({ y0: 1520, y1: 1850, k0: 0.45, k1: 0.86, rows: 8, xL: -800, xR: 1200, fit: 0.66 }), 'dogra', (i) => (i % 3 ? 'musket' : 'spear'), false, {}, 41)}</g>${rocks(404, [[1060, 1900, 1.7]], '#6a5a4e', false)}`],
    ] });
    truck(A, 0, tB, 120, 0, 'none');
    S.J(`jog('#b-colA', 0, ${tB}, 0.36); move('#b-colA', 0, ${tB}, { x: 0 }, { x: 190 });`);
    title(S, 't1', w('बाल्टिस्तान'), r2(tB - w('बाल्टिस्तान')), 'बाल्टिस्तान', { top: 330, size: 130 });
    sfx(S, 'drumBed', 0, 0.28, { len: tB, fout: 0.8 }); sfx(S, 'impact', w('बाल्टिस्तान'), 0.3);
    // B — BOARD: the Indus flows north-west; the wooden bridge is broken before them
    const riv = [[1500, 1370], [1120, 1235], [860, 1125], [600, 975], [350, 862], [80, 745], [-300, 600]];
    const mid = [586, 968], ux = 0.46, uy = -0.888;   // the crossing, and the unit vector toward the far bank
    const bAng = r1((Math.atan2(uy, ux) * 180) / Math.PI);
    const half = (id, sgn) => `<g transform="translate(${r1(mid[0] + sgn * ux * 54)},${r1(mid[1] + sgn * uy * 54)}) rotate(${bAng})"><g id="${id}"><rect x="-58" y="-24" width="116" height="48" fill="#8a5a2e" stroke="${OL}" stroke-width="5"/>${[-36, -12, 12, 36].map((x) => `<path d="M${x},-24 L${x},24" stroke="#5a3a1c" stroke-width="5"/>`).join('')}</g></g>`;
    const flow = `<path id="b-flow" d="M1500,1370 L1120,1235 L860,1125 L600,975 L350,862 L80,745 L-300,600" fill="none" stroke="#e8f8ff" stroke-width="9" stroke-linecap="round" stroke-dasharray="46 120" opacity="0.75"/>`;
    const Bs = shot(S, 'B', tB, tC, { layers: [
      [1, `${ground(411, 'plateau')}${ridge(412, [[40, 520], [330, 560], [560, 600]], 1.25)}${ridge(413, [[820, 900], [960, 940], [1120, 1020]], 1.1)}${ridge(414, [[60, 1000], [190, 1080]], 1)}${ridge(415, [[620, 1330], [900, 1390]], 1.15)}
        ${water(riv, 118)}${flow}${half('b-br1', -1)}${half('b-br2', 1)}
        ${label('b-ind', 905, 1262, 'सिंधु', 78, { fill: '#e8f8ff', stroke: '#123a52' })}
        ${arrow('b-ar1', [[150, 1330], [330, 1245], [470, 1140]], 'us', 34)}
        ${unit('b-u1', 'us', 'infantry', 140, 1380, -28, 0.66)}${unit('b-u2', 'us', 'infantry', 20, 1450, -28, 0.6)}${unit('b-u3', 'us', 'cavalry', 255, 1450, -28, 0.58)}
        ${unit('b-e1', 'balti', 'infantry', 730, 790, 28, 0.62)}${unit('b-e2', 'balti', 'infantry', 905, 875, 28, 0.56)}
        ${puff(S, mid[0], mid[1], r2(w('तोड़') + 0.05), 1.2, 1.1, 'snowDustG', 7)}
        ${card('b-cdU', 200, 1030, 'us')}${card('b-cdB', 880, 600, 'balti')}${northArrow(120, 700)}`],
    ] });
    drift_(Bs, tB, tC);
    S.J(`tl.fromTo('#b-flow', { attr: { 'stroke-dashoffset': 0 } }, { attr: { 'stroke-dashoffset': ${-166 * 9} }, duration: ${r2(tC - tB)}, ease: 'none', immediateRender: false }, ${tB});`);
    labelIn(S, 'b-ind', w('सिंधु'));
    drawArrow(S, 'b-ar1', r2(tB + 0.25), 1.0);
    place(S, 'b-u1', r2(tB + 0.45), 1.7, [470, 1135, -34]); place(S, 'b-u2', r2(tB + 0.6), 1.75, [330, 1220, -30]); place(S, 'b-u3', r2(tB + 0.7), 1.75, [540, 1235, -42]);
    const tk = w('तोड़');
    S.J(`tl.fromTo('#b-br1', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(-34,30) rotate(26)' }, duration: 0.3, ease: 'power3.in', immediateRender: false }, ${tk});
      tl.fromTo('#b-br2', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(-70,4) rotate(-38)' }, duration: 0.36, ease: 'power3.in', immediateRender: false }, ${r2(tk + 0.04)});
      tl.to(['#b-br1', '#b-br2'], { opacity: 0.35, duration: 0.8 }, ${r2(tk + 0.4)});`);
    place(S, 'b-e1', w('चुका'), 0.6, [760, 760, 28]); place(S, 'b-u1', w('पर', 1), 0.35, [452, 1155, -34]);
    gust(S, tB);
    kw(S, 'k1', tk, r2(w('पर', 1) - tk - 0.05), 'पुल टूट चुका था', { dark: true });
    kw(S, 'k2', w('ज़ोरावर'), r2(tC - w('ज़ोरावर')), 'ज़ोरावर के सैनिक', { dark: true });
    sfx(S, 'drum', tB + 0.2, 0.28, { len: 2.6, fout: 0.8 }); sfx(S, 'snap', tk + 0.05, 0.8); sfx(S, 'thud', tk + 0.3, 0.4);
    // C — pines are felled on the bank
    const pine = (id, x, y, k) => `<g transform="translate(${x},${y})"><g id="${id}">${deodar(0, 0, k)}</g></g><path d="M${x - 26},${y} L${x - 20},${y - 24} L${x + 20},${y - 24} L${x + 26},${y} Z" fill="#7a4e28" class="ol"/>`;
    const C = shot(S, 'C', tC, tD, { layers: [
      [0, himal('b-C', { sky: ['#20406e', '#6a8cbc', '#d8dce6'] })],
      [0.35, peaks(421, 1200, { rock: '#7a6c66', shade: '#5a504c', hMin: 340, hMax: 620 })],
      [0.7, `${field(422, 1380, '#c8bca8', { amp: 20 })}${[-160, 40, 980, 1180].map((x, i) => deodar(x, 1430 + (i % 2) * 40, 1.0)).join('')}`],
      [1, `${field(423, 1640, '#e4e8f0', { amp: 20 })}${pine('b-p1', 330, 1700, 1.35)}${pine('b-p2', 760, 1730, 1.45)}${jawan('b-x1', 170, 1760, 1.35, false, 'dograW', 'axe', { pose: -70 })}${jawan('b-x2', 960, 1790, 1.4, true, 'dograW', 'axe', { pose: -70 })}${jawan('b-x3', 540, 1860, 1.2, false, 'balti', 'axe', { pose: -140 })}${sparks(S, 322, 1670, r2(w('पेड़') + 0.02), 10, 110, ['#c8a060', '#e8d0a0'])}${sparks(S, 752, 1695, r2(w('पेड़') + 0.22), 10, 110, ['#c8a060', '#e8d0a0'])}`],
    ] });
    cam(C, tC, r2(tD - tC), [1.1, 540, 1450], 'none');
    S.J(`arms('#b-x1', ${r2(tC + 0.02)}, 0, -75, 0.22, 'power2.out'); arms('#b-x1', ${r2(w('पेड़') - 0.1)}, -75, 22, 0.13, 'power3.in'); arms('#b-x2', ${r2(tC + 0.2)}, 0, -75, 0.22, 'power2.out'); arms('#b-x2', ${r2(w('पेड़') + 0.1)}, -75, 22, 0.13, 'power3.in');
      tl.fromTo('#b-p1', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(82)' }, duration: ${r2(tD - w('काटकर'))}, ease: 'power2.in', immediateRender: false }, ${w('काटकर')});
      tl.fromTo('#b-p2', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-80)' }, duration: ${r2(tD - w('काटकर') - 0.15)}, ease: 'power2.in', immediateRender: false }, ${r2(w('काटकर') + 0.15)});`);
    whip(S, tC, Bs, C, 'x', 1);
    kw(S, 'k3', r2(tC + 0.05), r2(tD - tC - 0.05), 'पेड़ काटे');
    sfx(S, 'thud', w('पेड़') + 0.02, 0.45); sfx(S, 'thud', w('पेड़') + 0.22, 0.4); sfx(S, 'snap', w('काटकर') + 0.15, 0.55);
    // D — logs laid over the icy water; the men cross in single file
    const floes = [...Array(11)].map((_, i) => `<path d="M${-500 + i * 210},${1640 + (i % 3) * 90} l70,-16 l62,14 l-30,26 l-74,4 Z" fill="#dff2ff" stroke="#7aa8c8" stroke-width="4"/>`).join('');
    const crossers = [-40, 130, 300, 470].map((x, i) => jawan(`b-cr${i}`, x, 1508, 0.86, false, i === 2 ? 'balti' : 'dograW', 'none', { lean: 4, phase: i % 2, pose: -48, poseL: 56, noShadow: true })).join('');
    const D = shot(S, 'D', tD, tE, { layers: [
      [0, himal('b-D', { sky: ['#20406e', '#6a8cbc', '#d8dce6'] })],
      [0.35, peaks(431, 1150, { rock: '#7a6c66', shade: '#5a504c', hMin: 340, hMax: 620 })],
      [1, `<path d="M-900,1330 L2000,1330 L2000,2600 L-900,2600 Z" fill="#2f6f96"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M-900,${1390 + i * 120} q180,-26 360,0 t360,0 t360,0 t360,0 t360,0 t360,0 t360,0 t360,0" fill="none" stroke="#7ab4d4" stroke-width="7" opacity="0.7"/>`).join('')}<g id="b-floes">${floes}</g>
        <g id="b-log1">${logBeam(60, 1536, 960)}</g><g id="b-log2">${logBeam(100, 1508, 900)}</g><g id="b-men">${crossers}</g>
        <path d="M-900,1400 L40,1440 L140,1520 L170,1640 L60,1830 L-40,2600 L-900,2600 Z" fill="#a89c8a" class="ol"/><path d="M2000,1400 L1040,1440 L940,1520 L910,1640 L1020,1830 L1110,2600 L2000,2600 Z" fill="#948878" class="ol"/>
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
        <g id="b-flagU"><path d="M${fort[0] + 4},${fort[1] - 252} L${fort[0] + 124},${fort[1] - 234} L${fort[0] + 94},${fort[1] - 212} L${fort[0] + 124},${fort[1] - 188} L${fort[0] + 4},${fort[1] - 176} Z" fill="#f0962a" stroke="${OL}" stroke-width="5"/><path d="M${fort[0] + 4},${fort[1] - 226} L${fort[0] + 84},${fort[1] - 214} L${fort[0] + 4},${fort[1] - 202} Z" fill="#b8243a"/></g>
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
    kw(S, 'k6', w('क़रीब'), r2(tF - w('क़रीब')), 'क़रीब 15 दिन', { dark: true });
    sfx(S, 'drum', tE + 0.1, 0.3, { len: 2.4, fout: 0.8 }); sfx(S, 'whoosh', w('स्कर्दू') + 0.1, 0.3); sfx(S, 'swell', w('क़िला', 2), 0.25);
    // F — Skardu falls (v6 battle beat): after the board holds the ring, a hard whip-pan: the Dogra storm the gate under the fort and the garrison gives way
    const F = groundFight(S, 'F', tF, S.dur, {
      back: [[0.5, `<g transform="translate(0,250)">${skardu('b-sk2', { sky: ['#3a3a7a', '#c87a5a', '#f8d090'], flag: 'b-skf' })}</g>`]],
      ground: { y: 1610, col: '#b8a68c', seed: 451 }, atk: { type: 'dogra', weapon: (i) => (i % 2 ? 'spear' : 'sword') }, def: { type: 'balti', weapon: (i) => (i % 2 ? 'sword' : 'spear') },
      hero: true, raise: r2(tF + 1.05), leader: { pal: LEAD.balti }, cy: 1150,
    });
    S.J(`wave('#b-skf', ${tF}, ${r2(S.dur - tF)}, 7);`);
    whip(S, tF, E, F, 'x', 1, { strong: true });
    title(S, 't2', w('फ़तह'), r2(S.dur - w('फ़तह')), 'क़िला फ़तेह!', { top: 320, size: 120, sweep: 0.3, hold: true });
    sfx(S, 'impact', w('फ़तह'), 0.5);
    weather.light(S, { t1: tB + 0.1, wind: 60 });
    weather.light(S, { t0: tC, t1: tE + 0.1, speed: 60, wind: -30 });
    weather.flags(S, { t0: tF, alpha: 0.7 });
    scenes.push(S);
  }

  // ======================= 5. TIBET 1841 =======================
  // the column crests the pass: तिब्बत → the general before the mixed army, Kailash behind → MAP: three columns to
  // Gartok, past Manasarovar and Kailash → Taklakot stormed → तिब्बत… फ़तह!
  {
    const [S, w] = open('tibet');
    // v6 battle beats: Gartok (the board holds 1.0 s after the contact, then a 1.5 s fight under the map) and Taklakot (board 1.0 s, then the fight and the burning fort)
    const tg0 = r2(w('गारतोक') + 0.05), tF1 = r2(tg0 + 0.05 + 1.0), tF1e = r2(tF1 + 1.5), tk0 = r2(w('धरती') + 0.45);
    const tB = r2(w('क़रीब') - 0.12), tC = r2(w('तीन') - 0.1), tD = r2(tk0 + 0.05 + 1.0), tE = r2(w('तिब्बत', 2) - 0.1);
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, sky('t-skyA', ['#06143a', '#1e4a9a', '#9ac0ea', '#f4e8d0'])],
      [0.2, `${range2(151, 1350, { hMin: 120, hMax: 260, n: 10, rock: '#9a8a8a', shade: '#7a6c6c' })}${kailash(830, 1500, 0.62)}`],
      [0.6, `<path d="M-900,1560 L-200,1500 L300,1470 L800,1480 L1300,1510 L2000,1560 L2000,2600 L-900,2600 Z" fill="#e8eef6"/><g id="t-crest">${ranks('t-c', denseRanks({ y0: 1480, y1: 1700, k0: 0.34, k1: 0.62, rows: 7, xL: -700, xR: 1250, fit: 0.7 }), 'dograW', (i) => (i % 3 ? 'musket' : 'spear'), false, {}, 61)}${ranks('t-ck', [[1735, 0.66, 100, 4, 290]], 'khalsa', 'musket', false, {}, 64)}${nishanSahib('t-cn', 420, 1745, 0.8)}</g>`],
      // v6 (note 8): the cairn that stood at the left edge of this foreground layer (half outside the frame, its flag strings ending in the air) is gone
      [1.3, `<path d="M-900,2600 L-900,1900 Q540,1800 2000,1900 L2000,2600 Z" fill="#f4f8fc"/>`],
    ] });
    const tT = w('तिब्बत');
    cam(A, 0, tT, [1.0, 540, 1100], 'none'); cam(A, tT, 0.7, [1.12, 600, 1120], 'power3.out');
    truck(A, 0, tB, 130, 0, 'none');
    S.J(`jog('#t-crest', 0, ${tB}, 0.38); move('#t-crest', 0, ${tB}, { x: 0 }, { x: 230 }); flutter('#t-A', 0, ${tB}, 16); wave('#t-cn-flag', 0, ${tB}, 7, 0.35);`);
    kw(S, 'k1', w('अठारह'), r2(tT - w('अठारह') - 0.2), '1841');
    title(S, 't1', tT, r2(tB - tT), 'तिब्बत!', { top: 330, size: 150, sweep: 0.25 });
    sfx(S, 'riser', tT, 0.25, { from: 0.6 }); sfx(S, 'impact', tT, 0.5); sfx(S, 'stormBed', 0, 0.12, { len: tB, fout: 1 });
    // B — the frame of the film: the general on horseback before Dogra, Ladakhi and Balti ranks, Kailash behind
    const block = (pre, x0, type, wpn, n) => ranks(pre, [[1452, 0.5, x0, n, 74], [1530, 0.62, x0 - 14, n - 1, 96], [1636, 0.76, x0 + 4, n - 2, 128]], type, wpn, false, {}, x0 + 70);
    const B = shot(S, 'B', tB, tD, { layers: [
      [0, `${sky('t-skyB', ['#0a2050', '#2e64b8', '#c8dcf2'])}`],
      [0.25, `${range2(161, 1390, { rock: '#9a8a8a', shade: '#7a6c6c', hMin: 110, hMax: 230, n: 10 })}${kailash(540, 1385, 0.9)}`],
      [0.8, `${field(162, 1400, '#d8cbb0', { amp: 14 })}${banner('t-bl', 600, 1460, 0.5, false, '#2f7f6f', '#f2c230')}${block('t-g', -60, 'dogra', (i) => (i % 2 ? 'musket' : 'spear'), 6)}${block('t-l', 390, 'ladakhi', (i) => (i % 2 ? 'spear' : 'sword'), 5)}${block('t-b', 800, 'balti', (i) => (i % 2 ? 'sword' : 'spear'), 5)}${pennant('t-p1', 190, 1520, 0.75)}${banner('t-bb', 900, 1500, 0.48, true, '#7a7a3a', '#e8e0d0')}`],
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
    // C — MAP of western Tibet: three columns, one by Rudok, meet at Gartok; on past Manasarovar under Kailash
    const M = tibetMap('t-map');
    const at = (name) => M.pt(...PLACES[name]);
    const [lx, ly] = at('leh'), [rx, ry] = at('rudok'), [gx, gy] = at('gartok'), [tx, ty] = at('tirthapuri'), [ax, ay] = at('kailash'), [mx, my] = at('manasarovar'), [kx, ky] = at('taklakot');
    const C = shot(S, 'C', tC, tD, { layers: [
      [1, `${M.svg}${label('t-lad', ...M.pt(34.47, 77.78), 'लद्दाख़', 66, { fill: '#e8f6f2' })}${label('t-tib', ...M.pt(32.55, 81.25), 'तिब्बत', 92, { fill: '#e8eefc' })}
        ${kailashMark(ax, ay - 12)}${place_('t-leh', lx, ly, '')}${place_('t-rud', rx, ry, 'रुदोक', { size: 62, dx: 66, dy: -40 })}${place_('t-gar', gx, gy, 'गारतोक', { size: 62, dx: -150, dy: 84 })}${place_('t-tak', kx, ky, 'तकलाकोट', { size: 58, dx: -156, dy: 40 })}
        ${label('t-man', 950, my + 34, 'मानसरोवर', 50, { fill: '#e8f8ff', stroke: '#123a52' })}${label('t-kai', ax + 96, ay - 52, 'कैलाश', 58)}
        ${arrow('t-a1', [[lx + 26, ly - 4], M.pt(33.92, 78.35), M.pt(33.72, 79.0), [rx - 30, ry - 6]], 'us', 28)}${arrow('t-a2', [[rx + 8, ry + 34], M.pt(32.85, 80.0), [gx + 10, gy - 40]], 'us', 28)}
        ${arrow('t-a3', [[lx + 24, ly + 22], M.pt(33.45, 78.45), M.pt(32.75, 79.45), [gx - 32, gy - 30]], 'us', 28)}${arrow('t-a4', [[lx + 4, ly + 34], M.pt(32.95, 78.1), M.pt(32.1, 78.95), M.pt(31.8, 79.75), [gx - 42, gy + 4]], 'us', 28)}
        ${arrow('t-a5', [[gx + 18, gy + 30], [tx - 6, ty - 4], M.pt(30.9, 80.98), [kx - 18, ky - 26]], 'us', 28)}
        ${unit('t-e1', 'tibet', 'infantry', gx + 26, gy + 4, 36, 0.46)}
        ${unit('t-u1', 'us', 'cavalry', lx + 34, ly - 12, 14, 0.42)}${unit('t-u3', 'us', 'infantry', lx + 40, ly + 30, 34, 0.42)}${unit('t-u4', 'us', 'infantry', lx + 4, ly + 52, 56, 0.42)}
        ${clash(S, gx + 14, gy - 8, tg0, 0.8, ['t-e1'], { silent: true, k: 0.8 })}${clash(S, kx - 26, ky - 8, tk0, 0.8, ['t-e1'], { silent: true, k: 0.8 })}
        ${mapFight(S, 't-mf', { x: gx + 8, y: gy - 4, dir: [0.9, 0.4], t0: r2(tg0 - 0.45), t1: tF1e, rout: 2.25, burn: [[gx + 34, gy - 2, 0.3], [gx - 6, gy + 24, 0.26], [gx + 12, gy - 30, 0.22]], burnAt: r2(tg0 + 1.6) })}
        ${card('t-cdU', 205, 1190, 'us')}${card('t-cdT', 905, 560, 'tibet')}${northArrow(985, 790)}`],
    ] });
    drift_(C, tC, tD);
    labelIn(S, 't-lad', r2(tC + 0.1)); labelIn(S, 't-tib', r2(tC + 0.35));
    drawArrow(S, 't-a1', r2(tC + 0.1), r2(w('रुदोक') - tC - 0.1)); drawArrow(S, 't-a3', r2(tC + 0.25), r2(w('गारतोक') - tC - 0.25), { silent: true }); drawArrow(S, 't-a4', r2(tC + 0.4), r2(w('गारतोक') - tC - 0.35), { silent: true });
    place(S, 't-u1', r2(tC + 0.35), r2(w('रुदोक') - tC - 0.3), [rx - 56, ry - 8, 14]); place(S, 't-u3', r2(tC + 0.5), r2(w('गारतोक') - tC - 0.4), [gx - 62, gy - 78, 44]); place(S, 't-u4', r2(tC + 0.65), r2(w('गारतोक') - tC - 0.5), [gx - 98, gy - 4, 12]);
    labelIn(S, 't-rud-t', w('रुदोक'));
    drawArrow(S, 't-a2', r2(w('रुदोक') + 0.2), r2(w('गारतोक') - w('रुदोक') - 0.2));
    place(S, 't-u1', r2(w('रुदोक') + 0.3), r2(w('गारतोक') - w('रुदोक') - 0.15), [gx - 8, gy - 84, 68]);
    labelIn(S, 't-gar-t', w('गारतोक'));
    pushBack(S, ['t-e1'], ['t-u1', 't-u3', 't-u4'], r2(tg0 + 0.05), { dir: [0.3, 0.9], dist: 60, d: 0.4, loss: 0.7, follow: 0.3, silent: true });
    place(S, 't-e1', r2(tg0 + 1.7), 0.9, [tx + 62, ty + 30, 52]); place(S, 't-e1', r2(tg0 + 2.7), 1.2, [kx + 34, ky - 4, 74]);   // v6 (Razz): it stays and fights on the map until the melee breaks
    const tMan = r2(tF1e + 0.05);   // the map comes back after the Gartok fight
    labelIn(S, 't-man', tMan);
    drawArrow(S, 't-a5', tMan, r2(w('धरती') + 0.5 - tMan));
    place(S, 't-u1', tMan + 0.1, 1.2, [tx - 20, ty - 14, 60]); place(S, 't-u3', tMan + 0.2, 1.25, [gx - 4, gy - 16, 60]);
    labelIn(S, 't-kai', w('कैलाश')); labelIn(S, 't-tak-t', w('धरती'));
    // Taklakot: the columns reach the fort; contact, push-back, a 1.0 s hold, then the fight
    place(S, 't-u1', r2(w('धरती') - 0.1), r2(tk0 - w('धरती') + 0.1), [kx - 84, ky - 12, 72]); place(S, 't-u3', r2(w('धरती') - 0.1), r2(tk0 - w('धरती') + 0.1), [kx - 66, ky + 38, 66]);
    pushBack(S, ['t-e1'], ['t-u1', 't-u3'], r2(tk0 + 0.05), { dir: [1, 0.2], dist: 70, d: 0.5, loss: 0.6, follow: 0.3, silent: true });
    gust(S, tC);
    sfx(S, 'drum', tC + 0.1, 0.28, { len: 3, fout: 1 }); sfx(S, 'slash', w('गारतोक') + 0.15, 0.35); sfx(S, 'bell', w('कैलाश'), 0.16, { len: 1.8, fout: 0.8 });
    // (v6, Razz's second notes: the Gartok fight is ON the map above, t-mf from the contact to tF1e; there is no cut-away ground fight scene here)
    // D — Taklakot, 6 September (v6 battle beat): the charge at the gate; the fort falls on "गिर" and burns
    const tg = w('गिर');
    const D = groundFight(S, 'D', tD, tE, {
      back: [
        [0, sky('t-skyD', ['#1a2a6a', '#6a8ad0', '#f0d8b0'])],
        [0.35, range2(191, 1180, { rock: '#9a8a8a', shade: '#7a6c6c' })],
        [0.7, `<g id="t-tkE">${taklakot(580, 1280, 0.82, { flag: 't-tkf' })}</g><g id="t-tkU">${pennant('t-tkp', 580, 968, 0.5)}</g>`],
      ],
      ground: { y: 1510, col: '#c8b48e', seed: 192 }, atk: { type: 'dogra', weapon: (i) => (i % 2 ? 'sword' : 'spear') }, def: { type: 'tibet', weapon: (i) => (i % 2 ? 'sword' : 'spear') },
      hero: true, leader: { pal: LEAD.tibet }, raise: r2(tg + 0.2), burnNeeded: true, punchAt: 1.0,
      burn: { t: r2(tg - 0.1), flames: [[440, 1300, 0.7], [580, 1250, 0.95], [730, 1300, 0.78]], smoke: [[470, 1210], [620, 1130], [750, 1220]], glow: [580, 1240, 560] },
    });
    S.J(`wave('#t-tkf', ${tD}, ${r2(tg - tD)}, 6);
      tl.fromTo('#t-tkf', { opacity: 1 }, { opacity: 0, duration: 0.2, immediateRender: false }, ${tg}); wave('#t-tkp-flag', ${tg}, ${r2(tE - tg)}, 7);`);
    raise(S, 't-tkU', tg + 0.05, 0.35, 130);
    whip(S, tD, C, D, 'x', 1, { strong: true });
    shake(S, tg, 12, 6);
    kw(S, 'k4', w('सितंबर'), r2(tE - w('सितंबर')), 'तकलाकोट · 6 सितंबर');
    sfx(S, 'volley', tD + 0.1, 0.35, { len: 1.6 }); sfx(S, 'musket', tD + 1.5, 0.3); sfx(S, 'thud', tg, 0.4); sfx(S, 'deep', tg, 0.4);
    // E — तिब्बत… फ़तह!
    const E = shot(S, 'E', tE, S.dur, { layers: [
      [0, `${sky('t-skyE', ['#2a2a6a', '#c87a5a', '#f8d898'])}${sun(250, 980, 100)}`],
      [0.4, `${range2(193, 1250, { rock: '#9a7a7a', shade: '#7a5c5c' })}${kailash(880, 1530, 0.58)}`],
      [1, `<path d="M-900,1520 L2000,1520 L2000,2600 L-900,2600 Z" fill="#c9ad82" class="ol"/><path d="M-900,1520 L2000,1520 L2000,1568 L-900,1568 Z" fill="#7a2a22"/>${pennant('t-pf', 800, 1520, 1.05)}${ranks('t-f', [[1660, 0.9, -40, 3, 150]], 'dogra', 'sword', false, {}, 71)}${ranks('t-h', [[1690, 0.94, 780, 3, 150]], 'dogra', 'sword', true, {}, 74)}${hero('t-Z2', 1.65, { X: 520, Y: 1700, arms: P.swordDown() })}`],
    ] });
    cam(E, tE, r2(S.dur - tE), [1.1, 540, 1180], 'none');
    const tf = w('फ़तह');
    S.J(`wave('#t-pf-flag', ${tE}, ${r2(S.dur - tE)}, 7); swing('#t-Z2', ${r2(tf - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); face('#t-Z2', ${tf}, 'O', 'O'); brow('#t-Z2', ${tf}, 15, 0.2); cheer('#t-E', ${tf}, 0.4); cloak('#t-Z2', ${tE}, ${r2(S.dur - tE)}, 6);`);
    flagWipe(S, tE, D, E);
    title(S, 't2', w('तिब्बत', 2), r2(S.dur - w('तिब्बत', 2)), 'तिब्बत… फ़तेह!', { top: 320, size: 120, sweep: 0.3, hold: true });
    sfx(S, 'yell', tf, 0.24, { from: 2.6, len: 1.5, fout: 0.5 }); sfx(S, 'impact', tf, 0.5);
    weather.flags(S, { t1: tB + 0.1 });
    weather.light(S, { t0: tB, t1: tC + 0.1, wind: 120 });
    weather.light(S, { t0: tD });
    scenes.push(S);
  }

  // ======================= 6. WINTER =======================
  // the camp flattened → MAP: snow takes the passes, the supply line breaks → the last sack → frost → stocks broken
  // over the knee into the fire → MAP: the army from Lhasa → it crests the ridge, horns blowing
  {
    const [S, w] = open('winter');
    const tB = r2(w('बर्फ़') - 0.1), tC = r2(w('रसद') - 0.1), tD = r2(w('पाले') - 0.1), tE = r2(w('गर्मी') - 0.1), tF = r2(w('और') - 0.1), tG = r2(w('तिब्बती') - 0.05);
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, sky('s-skyA', ['#040a1e', '#16264e', '#3e5480'])],
      [0.4, range1(201, 1300, { rock: '#26324e', shade: '#1a2440', snow: '#a8b8d8', snowS: '#8898bc' })],
      [1, `${field(202, 1540, '#c8d4e8', { amp: 30 })}${tent(150, 1630, 0.92, '#b8b0a0', '#8a2a2a', false, 's-tn1')}${tent(560, 1590, 0.8, '#a8a090', '#8a2a2a', true, 's-tn2')}${tent(930, 1650, 0.95, '#b8b0a0', '#8a2a2a', false, 's-tn3')}${ranks('s-a', [[1700, 0.66, 300, 3, 270], [1830, 0.84, 160, 4, 262]], 'dograW', 'musket', false, {}, 83)}`],
    ] });
    cam(A, 0, tB, [1.12, 540, 1330], 'none');
    S.J(`['#s-tn1', '#s-tn2', '#s-tn3'].forEach((s, i) => tl.fromTo(s, { attr: { transform: 'skewX(0)' } }, { attr: { transform: 'skewX(-7)' }, duration: 0.18 + i * 0.03, ease: 'sine.inOut', yoyo: true, repeat: 13, immediateRender: true }, 0));`);
    kw(S, 'k1', w('तिब्बत'), r2(tB - w('तिब्बत')), 'तिब्बत की सर्दी');
    sfx(S, 'blizzardBed', 0, 0.5, { len: 15, fin: 0.4, fout: 2 });
    // B — MAP: snow over the passes; the supply line from Ladakh greys and breaks
    const M = tibetMap('s-map');
    const at = (name) => M.pt(...PLACES[name]);
    const [lx, ly] = at('leh'), [gx, gy] = at('gartok'), [kx, ky] = at('taklakot'), [tx, ty] = at('tirthapuri');
    const supply = [[lx + 22, ly + 16], M.pt(33.35, 78.5), M.pt(32.55, 79.55), [gx - 8, gy - 6], [tx - 4, ty + 6], [kx - 22, ky - 24]];
    const ice = [[33.95, 79.15], [33.7, 78.35], [33.05, 77.9], [32.5, 78.75], [31.95, 79.35], [30.95, 80.15], [32.75, 80.2], [31.55, 80.9]].map(([la, lo], i) => { const [x, y] = M.pt(la, lo); return `<g transform="translate(${x},${y})"><g id="s-ic${i}" opacity="0"><ellipse rx="${96 + (i % 3) * 24}" ry="${58 + (i % 2) * 16}" fill="#f6faff" opacity="0.93"/><ellipse cx="${34 - (i % 2) * 70}" cy="26" rx="62" ry="38" fill="#e4eefa" opacity="0.95"/><path d="M-30,0 L30,0 M0,-30 L0,30 M-21,-21 L21,21 M21,-21 L-21,21" stroke="#7aa8d8" stroke-width="7" stroke-linecap="round"/></g></g>`; }).join('');
    const B = shot(S, 'B', tB, tD, { layers: [
      [1, `${M.svg}<rect id="s-white" x="-900" y="-400" width="2900" height="2800" fill="#eef4fc" opacity="0"/>
        
        <g id="s-supG">${arrow('s-sup', supply, '#8a8a92', 28)}</g><g id="s-supO">${arrow('s-sup2', supply, 'us', 28)}</g>
        ${unit('s-u1', 'us', 'infantry', kx - 6, ky - 4, 60, 0.5)}${unit('s-u2', 'us', 'infantry', tx - 14, ty + 24, 48, 0.46)}${unit('s-u3', 'us', 'cavalry', gx + 4, gy + 22, 20, 0.44)}
        ${ice}
        ${label('s-lad', ...M.pt(34.47, 77.78), 'लद्दाख़', 66, { fill: '#e8f6f2' })}${label('s-tib', ...M.pt(32.55, 81.25), 'तिब्बत', 92, { fill: '#e8eefc' })}${place_('s-leh', lx, ly, '')}${place_('s-tak', kx, ky, 'तकलाकोट', { size: 58, dx: -156, dy: 40 })}
        <g id="s-brk" transform="translate(${r1((gx + M.pt(32.55, 79.55)[0]) / 2)},${r1((gy + M.pt(32.55, 79.55)[1]) / 2)})"><g id="s-x" opacity="0"><circle r="58" fill="#fff6dc" stroke="${OL}" stroke-width="6"/><path d="M-28,-28 L28,28 M28,-28 L-28,28" stroke="#b8243a" stroke-width="17" stroke-linecap="round"/></g></g>
        ${card('s-cdU', 205, 1190, 'us')}`],
    ] });
    drift_(B, tB, tD);
    labelIn(S, 's-lad', r2(tB + 0.05), 0.2); labelIn(S, 's-tib', r2(tB + 0.1), 0.2); labelIn(S, 's-tak-t', r2(tB + 0.15), 0.2);
    drawArrow(S, 's-sup', r2(tB + 0.02), 0.05, { silent: true }); drawArrow(S, 's-sup2', r2(tB + 0.02), 0.05, { silent: true });
    S.J(`tl.fromTo('#s-white', { opacity: 0 }, { opacity: 0.4, duration: ${r2(tC - tB)}, ease: 'power1.in', immediateRender: false }, ${tB});
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `tl.fromTo('#s-ic${i}', { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)', immediateRender: false }, ${r2(w('ने') + i * 0.13)});`).join(' ')}
      tl.fromTo('#s-supO', { opacity: 1 }, { opacity: 0, duration: 0.4, immediateRender: false }, ${w('बंद')});
      tl.fromTo('#s-x', { attr: { transform: 'scale(2.2)' }, opacity: 0 }, { attr: { transform: 'scale(1)' }, opacity: 1, duration: 0.2, ease: 'power3.in', immediateRender: false }, ${r2(w('कर') - 0.1)});`);
    loss(S, 's-u1', w('कर') + 0.2, 0.74, 0.5); loss(S, 's-u2', w('दिए') + 0.1, 0.74, 0.5); loss(S, 's-u3', w('दिए') + 0.2, 0.74, 0.4);
    gust(S, tB);
    kw(S, 'k2', w('दर्रे'), r2(tC - w('दर्रे')), 'सारे दर्रे बंद', { dark: true });
    sfx(S, 'avalanche', w('दर्रे'), 0.4); sfx(S, 'snap', w('कर') + 0.1, 0.6); sfx(S, 'stormBed', tB, 0.2, { len: r2(tC - tB), fout: 0.5 });
    // C — the stores: the last sack turned upside down; a few grains
    const C = shot(S, 'C', tC, tD, { cam: [1.3, 540, 1380], layers: [
      [0, `${sky('s-skyC', ['#1a2440', '#2e3e62', '#4a5a7e'])}${range1(206, 1450, { rock: '#26324e', shade: '#1a2440', snow: '#a8b8d8', snowS: '#8898bc' })}`],
      [0.8, `${field(207, 1560, '#a8b4cc', { amp: 10 })}${tent(330, 1640, 1.5, '#8a8070', '#6a2a2a')}`],
      [1, `${field(211, 1760, '#b8c4d8', { amp: 10 })}${sack(190, 1830, 0.82)}<g opacity="0.75">${sack(320, 1840, 0.74)}</g>${jawan('s-c0', 640, 1840, 1.55, true, 'dograW', 'sack', { pose: -106 })}<g id="s-gr">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${440 + i * 9}" cy="${1562 + i * 7}" r="6" fill="#c8a060"/>`).join('')}</g>`],
    ] });
    cam(C, tC, r2(tD - tC), [1.42, 540, 1400], 'none');
    S.J(`move('#s-gr', ${r2(w('ख़त्म'))}, 0.75, { y: 0, opacity: 1 }, { y: 330, opacity: 0.55 }, 'power2.in'); arms('#s-c0', ${r2(w('ख़त्म') - 0.2)}, 0, -18, 0.2); arms('#s-c0', ${w('ख़त्म')}, -18, 0, 0.2); arms('#s-c0', ${w('लगी')}, 0, -14, 0.18); arms('#s-c0', ${r2(w('लगी') + 0.2)}, -14, 0, 0.2);`);
    fog(S, tC, 540, 1300, '#dde8f4');
    kw(S, 'k3', w('ख़त्म'), r2(tD - w('ख़त्म')), 'रसद ख़त्म');
    sfx(S, 'deep', w('ख़त्म'), 0.35);
    // D — frost: the men huddle at a dying fire, blowing on their fingers
    const hud = squad('s-h', [[200, 1770, 1.2, false], [410, 1850, 1.28, false], [720, 1860, 1.28, true], [930, 1770, 1.2, true]], 'dograW', 'none', { pose: 38, poseL: -38, fear: true });
    const D = shot(S, 'D', tD, tE, { layers: [
      [0, `${sky('s-skyD', ['#050c22', '#142246', '#2a3c68'])}${stars(40, 41, 800)}`],
      [0.5, range1(221, 1350, { rock: '#1e2846', shade: '#141c38', snow: '#9aaacc', snowS: '#7a8ab0' })],
      [1, `${field(222, 1620, '#9aa8c4', { amp: 20 })}${campfire('s-cf', 560, 1850, 0.55)}<g id="s-hud">${hud}</g>${[[245, 1520], [458, 1585], [672, 1595], [885, 1520]].map(([x, y], i) => breath(S, x, y, r2(tD + 0.3 + i * 0.45), 0.7, i < 2 ? 1 : -1) + breath(S, x, y, r2(tD + 1.8 + i * 0.35), 0.7, i < 2 ? 1 : -1)).join('')}`],
    ] });
    cam(D, tD, r2(tE - tD), [1.25, 560, 1560], 'none');
    S.J(`flick('#s-D', ${tD}, ${r2(tE - tD)}); tl.fromTo('#s-hud .bb', { x: -3 }, { x: 3, duration: 0.06, yoyo: true, repeat: ${Math.round((tE - tD - 0.4) / 0.06)}, ease: 'none', immediateRender: false }, ${r2(tD + 0.35)});`);
    gust(S, tD);
    frost(S, r2(tD + 0.15), 2.6, 0.82); frostOff(S, r2(tE - 0.2), 0.3);
    kw(S, 'k4', w('उँगलियाँ'), r2(tE - w('उँगलियाँ')), 'पाले से जमती उँगलियाँ');
    sfx(S, 'fireBed', tD, 0.3, { len: r2(tF - tD), fout: 1 });
    // E — he breaks the wooden stock over his raised knee and feeds it to the fire; the general watches
    const tsn = w('कुंदे'), tin = w('जला');
    const k = 1.6, SX = 290, SY = 1850, J = (x, y) => [r1(SX + x * k), r1(SY + y * k)];
    const thigh = (pts, col, wd) => `<path d="M${pts.map((p) => J(...p).join(',')).join(' L')}" fill="none" stroke="${OL}" stroke-width="${r1((wd + 8) * k)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${pts.map((p) => J(...p).join(',')).join(' L')}" fill="none" stroke="${col}" stroke-width="${r1(wd * k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const [kx2, ky2] = J(66, -112), [fx, fy] = J(64, -46);
    const stock = `<g transform="translate(${kx2},${r1(ky2 - 22)})"><g id="s-stock"><g id="s-st1"><rect x="-96" y="-13" width="96" height="26" rx="5" fill="#5a3a1e" class="ol" style="stroke-width:4"/></g><g id="s-st2"><rect x="0" y="-13" width="86" height="26" rx="5" fill="#7a4a24" class="ol" style="stroke-width:4"/><path d="M86,-15 L132,-22 L132,24 L86,15 Z" fill="#7a4a24" class="ol" style="stroke-width:4"/></g></g></g>`;
    const hands = [[-56, -92], [118, -92]].map(([dx, dy]) => `<circle cx="${r1(kx2 + dx * 1)}" cy="${r1(ky2 - 22)}" r="${r1(11 * k)}" fill="#c48a62" class="ol"/>`).join('');
    const armTo = (shoulder, hx) => thigh([shoulder, [(shoulder[0] + hx) / 2 + (hx < 40 ? -14 : 14), -128], [hx, -126]], '#6a2a2a', 18);
    const E = shot(S, 'E', tE, tF, { cam: [1.12, 520, 1450], layers: [
      [0, `${sky('s-skyE', ['#050c22', '#142246', '#2a3c68'])}${range1(226, 1450, { rock: '#1e2846', shade: '#141c38', snow: '#9aaacc', snowS: '#7a8ab0' })}`],
      [1, `${field(231, 1640, '#8a98b4', { amp: 16 })}${campfire('s-cf2', 790, 1830, 0.85)}${hero('s-Z1', 1.15, { X: 735, Y: 1652, flip: true, arms: P.swordDown() })}
        ${jawan('s-e0', SX, SY, k, false, 'dograW', 'none', {}).replace('class="lb"', 'class="lb" opacity="0"').replace('class="sa"', 'class="sa" opacity="0"').replace('class="wa"', 'class="wa" opacity="0"')}${thigh([[16, -70], [66, -112], [64, -46]], '#5a4a3a', 20)}<ellipse cx="${r1(fx + 8 * k)}" cy="${fy}" rx="${r1(17 * k)}" ry="${r1(9 * k)}" fill="#3a2418" class="ol"/>
        ${armTo([-40, -168], 31)}${armTo([40, -168], 140)}<g id="s-hands">${stock}${hands}</g>${sparks(S, kx2, ky2 - 24, tsn, 14, 200, ['#e8d0a0', '#c8a060'])}${sparks(S, 790, 1700, r2(tin + 0.35), 16, 240, ['#ffb054', '#ffe2a6'])}`],
    ] });
    cam(E, tE, r2(tsn - tE), [1.22, 500, 1500], 'none'); cam(E, tsn, 0.25, [1.34, 480, 1540], 'power3.out'); cam(E, r2(tsn + 0.6), r2(tF - tsn - 0.6), [1.14, 560, 1480], 'power1.inOut');
    S.J(`tl.fromTo('#s-st1', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-14)' }, duration: 0.12, ease: 'power3.in', immediateRender: false }, ${r2(tsn - 0.1)}); tl.fromTo('#s-st2', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(14)' }, duration: 0.12, ease: 'power3.in', immediateRender: false }, ${r2(tsn - 0.1)});
      tl.fromTo('#s-stock', { x: 0, y: 0, opacity: 1 }, { x: ${r1(790 - kx2)}, y: ${r1(1760 - ky2)}, opacity: 0, duration: 0.5, ease: 'power2.in', immediateRender: false }, ${tin}); flick('#s-E', ${tE}, ${r2(tF - tE)});
      tl.fromTo('#s-cf2-glow', { opacity: 0.7 }, { opacity: 1, duration: 0.3, yoyo: true, repeat: 1, immediateRender: false }, ${r2(tin + 0.4)}); nod('#s-Z1', ${r2(tsn + 0.2)}, 0, 6, 0.5); cloak('#s-Z1', ${tE}, ${r2(tF - tE)}, 4);`);
    fog(S, tE, 480, 1700, '#dde8f4');
    kw(S, 'k5', w('बंदूक़ों'), r2(tF - w('बंदूक़ों')), 'बंदूक़ों के कुंदे भी आग में', { size: 60 });
    sfx(S, 'snap', tsn - 0.02, 0.9); sfx(S, 'whoosh', tin, 0.25);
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
    // G — they crest the ridge at dawn under plain banners; a long horn sounds
    const mouth = [168, 1560];
    const tib = ranks('s-tb', [[1262, 0.34, -300, 22, 80], [1322, 0.42, -330, 18, 100], [1402, 0.52, -350, 15, 122]], 'tibet', (i) => (i % 3 ? 'spear' : 'musket'), true, {}, 25);
    const hk = 1.2, bx = mouth[0] - 8 * hk, by = mouth[1] + 194 * hk;
    const longHorn = `<path d="M${mouth[0] + 6},${mouth[1]} L${mouth[0] + 300},${r1(by - 22)}" stroke="${OL}" stroke-width="30" stroke-linecap="round"/><path d="M${mouth[0] + 6},${mouth[1]} L${mouth[0] + 300},${r1(by - 22)}" stroke="#c8a040" stroke-width="19" stroke-linecap="round"/>${[0.3, 0.62].map((f) => `<circle cx="${r1(mouth[0] + 6 + 294 * f)}" cy="${r1(mouth[1] + (by - 22 - mouth[1]) * f)}" r="15" fill="#e0b850" class="ol" style="stroke-width:3"/>`).join('')}<ellipse cx="${mouth[0] + 316}" cy="${r1(by - 14)}" rx="20" ry="46" transform="rotate(-48 ${mouth[0] + 316} ${r1(by - 14)})" fill="#e0b850" class="ol"/>`;
    const G = shot(S, 'G', tG, S.dur, { layers: [
      [0, sky('s-skyG', ['#141c40', '#5a5a8a', '#e8a888'])],
      [0.4, range2(241, 1130, { rock: '#5a5a7a', shade: '#44445e' })],
      [1, `<path d="M-900,1270 Q540,1190 2000,1270 L2000,2600 L-900,2600 Z" fill="#dde4f0"/><g id="s-tibG">${tib}${banner('s-b1', 220, 1290, 0.55, true, '#2a4a7a')}${banner('s-b2', 760, 1285, 0.55, true, '#8a2a2a', '#e8e0d0')}${banner('s-b3', 1010, 1310, 0.5, true, '#4a6a9a', '#e8e0d0')}</g>${jawan('s-hb', bx, by, hk, false, 'tibet', 'none', { pose: -62, poseL: -70 })}${longHorn}`],
    ] });
    truck(G, tG, r2(S.dur - tG), -130, 0, 'none'); cam(G, tG, r2(S.dur - tG), [1.12, 500, 1360], 'power1.in');
    S.J(`jog('#s-tibG', ${tG}, ${r2(S.dur - tG)}, 0.36); move('#s-tibG', ${tG}, ${r2(S.dur - tG)}, { x: 130, y: -40 }, { x: -70, y: 26 }); wave('#s-b1-flag', ${tG}, ${r2(S.dur - tG)}, 5); wave('#s-b2-flag', ${r2(tG + 0.1)}, ${r2(S.dur - tG - 0.1)}, 5); wave('#s-b3-flag', ${tG}, ${r2(S.dur - tG)}, 5);`);
    // (v6: the push-back that stood here ran after map F was already gone, so it was never seen; the army's arrival is not a battle)
    whip(S, tG, F, G, 'x', 1);
    kw(S, 'k6', w('फ़ौज'), r2(S.dur - w('फ़ौज')), 'एक बड़ी तिब्बती फ़ौज', { hold: true });
    sfx(S, 'horn', tG + 0.1, 0.34, { len: r2(S.dur - tG - 0.1), fout: 0.8 }); sfx(S, 'drumBed', tG, 0.3, { len: r2(S.dur - tG), fout: 0.8 });
    weather.blizzard(S, { t1: tB + 0.1 });
    weather.light(S, { t0: tC, t1: tF + 0.1, speed: 60, wind: 12 });
    weather.embers(S, { t0: tE, t1: tF });
    weather.heavy(S, { t0: tG, wind: -200 });
    scenes.push(S);
  }

  // ======================= 7. TO-YO, December 1841 =======================
  // the lines in the storm → BOARD: few against many → a matchlock fires, the ball takes his shoulder, he fights on →
  // sword against sword → the spear in flight, cut to gold → हिमालय का शेर → the talwar planted in the snow
  {
    const [S, w] = open('toyo');
    // v6 battle beat: contact in the storm, the board holds 1.0 s, a 1.5 s ground fight, then the matchlock (the voice waits after "लड़ाई में", see the pauses tool)
    const tK = r2(w('तूफ़ान') + 0.6), tFt = r2(tK + 0.05 + 1.0), tC1 = r2(tFt + 1.5);
    const tB = r2(w('बर्फ़ीला') - 0.1), tC2 = r2(w('ज़ोरावर') - 0.1), tD = r2(w('तलवार') - 0.1), tE = r2(w('भाला') - 0.12), tF = r2(w('पहुँचा') + 0.5), tG = r2(w('बर्फ़') - 0.15);
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, sky('x-skyA', storm.sky)],
      [0.3, range2(251, 1200, { rock: storm.rock, shade: storm.shade })],
      [0.7, `${field(252, 1290, '#e4eaf2', { amp: 18 })}<g id="x-tl">${ranks('x-t', [[1310, 0.36, -200, 18, 84], [1375, 0.45, -180, 14, 108], [1450, 0.56, -160, 11, 136]], 'tibet', (i) => (i % 3 ? 'spear' : 'musket'), true, {}, 32)}${banner('x-b1', 300, 1330, 0.45, true, '#2a4a7a')}${banner('x-b2', 830, 1330, 0.45, true, '#8a2a2a')}</g>`],
      [1, `${field(253, 1690, '#f2f6fa', { amp: 20 })}${ranks('x-d', [[1790, 0.84, -80, 7, 176]], 'dograW', (i) => (i % 2 ? 'musket' : 'sword'), false, {}, 31)}${pennant('x-pn', 990, 1870, 1.1, true)}`],
    ] });
    cam(A, 0, tB, [1.18, 540, 1250], 'power1.in');
    S.J(`jog('#x-tl', ${w('तोयो')}, ${r2(tB - w('तोयो'))}, 0.4); move('#x-tl', ${w('तोयो')}, ${r2(tB - w('तोयो'))}, { y: 0 }, { y: 46 }); wave('#x-pn-flag', 0, ${tB}, 7); wave('#x-b1-flag', 0, ${tB}, 6); wave('#x-b2-flag', 0.1, ${r2(tB - 0.1)}, 6);`);
    kw(S, 'k1', w('दिसंबर'), r2(w('तोयो') - w('दिसंबर') - 0.15), 'दिसंबर 1841');
    title(S, 't1', w('तोयो'), r2(tB - w('तोयो')), 'तोयो का मैदान', { top: 330, size: 116 });
    sfx(S, 'blizzardBed', 0, 0.45, { len: 19, fin: 0.3, fout: 3 }); sfx(S, 'horn', w('तोयो'), 0.26, { len: 2, fout: 0.8 }); sfx(S, 'impact', w('तोयो'), 0.3);
    // B — BOARD in the snowstorm: a few against many
    const ours = formation(3, 'line', 540, 1215, { gap: 190 });
    const theirs = formation(10, 'line', 540, 560, { rows: 2, gap: 186, rowGap: 120 });
    const B = shot(S, 'B', tB, tFt, { layers: [
      [1, `${ground(261, 'snow')}${ridge(262, [[40, 880], [170, 940]], 1.0, { rock: '#8a96a8', shade: '#707c90' })}${ridge(263, [[930, 1010], [1070, 960]], 1.0, { rock: '#8a96a8', shade: '#707c90' })}
        ${arrow('x-a1', [[350, 760], [400, 900], [440, 1030]], 'tibet', 46)}${arrow('x-a2', [[740, 760], [690, 900], [645, 1030]], 'tibet', 46)}${arrow('x-a3', [[540, 1130], [540, 1075]], 'us', 30)}
        ${theirs.map(([x, y], i) => unit(`x-e${i}`, 'tibet', i % 5 === 4 ? 'cavalry' : 'infantry', x, y, 0, 0.78)).join('')}
        ${ours.map(([x, y], i) => unit(`x-u${i}`, 'us', 'infantry', x, y, 0, 0.62)).join('')}
        ${clash(S, 540, 1070, tK, 0.9, ['x-u1', 'x-e6', 'x-e7', 'x-e8'], { k: 1.15 })}
        ${card('x-cdU', 170, 1185, 'us')}${card('x-cdT', 870, 1185, 'tibet', 'तिब्बती फ़ौज')}`],
    ] });
    drift_(B, tB, tFt);
    drawArrow(S, 'x-a1', r2(tB + 0.1), 0.7); drawArrow(S, 'x-a2', r2(tB + 0.2), 0.7, { silent: true }); drawArrow(S, 'x-a3', r2(w('तूफ़ान')), 0.4, { silent: true });
    theirs.forEach(([x, y], i) => place(S, `x-e${i}`, r2(w('तूफ़ान') + (i % 5) * 0.05), r2(tK - w('तूफ़ान') - 0.2), [r1(540 + (x - 540) * 0.78), r1(y + (i < 5 ? 190 : 235)), r1((540 - x) / 26)]));
    ours.forEach(([x, y], i) => place(S, `x-u${i}`, r2(w('तूफ़ान') + 0.1), r2(tK - w('तूफ़ान') - 0.2), [x, y - (i === 1 ? 78 : 35), 0]));
    pushBack(S, ours.map((_, i) => `x-u${i}`), theirs.slice(3, 8).map((_, i) => `x-e${i + 3}`), r2(tK + 0.05), { dir: [0, 1], dist: 95, d: 0.8, follow: 0.35, silent: true }); loss(S, 'x-u0', tK + 0.1, 0.8, 0.4); loss(S, 'x-u2', tK + 0.2, 0.8, 0.4);
    gust(S, tB);
    sfx(S, 'stormBed', tB, 0.3, { len: r2(tC1 - tB), fin: 0.2, fout: 0.4 }); sfx(S, 'drum', tB + 0.2, 0.3, { len: 1.8, fout: 0.5 });
    // B2 — the ground fight in the storm (v6 battle beat): a few Dogra against many; they are pressed, but give no ground
    const B2 = groundFight(S, 'B2', tFt, tC1, {
      back: [[0, stormBack('x-B2', 270, 1300)]],
      ground: { y: 1540, col: '#e4eaf2', seed: 271 }, atk: { type: 'dograW', weapon: 'sword' }, def: { type: 'tibet', weapon: (i) => (i % 2 ? 'sword' : 'spear') },
      hero: true, leader: { pal: LEAD.tibet },
    });
    whip(S, tFt, B, B2, 'x', 1, { strong: true });
    // C1 — a Tibetan matchlock fires from its forked rest
    const gun = w('गोली');
    const C1 = shot(S, 'C1', tC1, tC2, { cam: [1.5, 660, 1420], layers: [
      [0, `${stormBack('x-C1', 255, 1400)}${field(256, 1700, '#e8eef4', { amp: 16 })}`],
      [1, `${jawan('x-m', 880, 1830, 1.4, true, 'tibet', 'aim')}${puff(S, ...muzzleW(880, 1830, 1.4, true), gun, 1.5)}`],
    ] });
    cam(C1, tC1, r2(tC2 - tC1), [1.62, 620, 1420], 'none');
    S.J(`fire('#x-m', ${gun});`);
    whip(S, tC1, B2, C1, 'x', -1);
    sfx(S, 'musket', gun, 0.65); shake(S, gun, 10, 5);
    // C2 — the ball takes his shoulder: a jolt (no blood); he does not stop
    const sk = FIG('hero', CU), jx = r1(540 - 74 * sk), jy = r1(1890 - 430 * sk), hitT = w('कंधे'), up = w('रुके');
    const C2 = shot(S, 'C2', tC2, tD, { cam: [1.45, 540, 1390], layers: [
      [0, stormBack('x-C2', 257, 1500)],
      [1, `${hero('x-Z2', CU, { X: 540, Y: 1890, arms: P.swordDown() })}${burst(S, jx, jy, hitT, 120, 'flashG', 0.35)}${sparks(S, jx, jy, hitT, 10, 110, ['#ffe2a6', '#ffffff'])}${puff(S, jx, jy, r2(hitT + 0.02), 0.5, 0.8, 'snowDustG')}`],
    ] });
    cam(C2, tC2, r2(hitT - tC2), [1.55, 540, 1380], 'none'); cam(C2, hitT, 0.22, [1.66, 520, 1350], 'power3.out'); cam(C2, up, r2(tD - up), [1.38, 540, 1330], 'power1.inOut');
    S.J(`cloak('#x-Z2', ${tC2}, ${r2(tD - tC2)}, 7); tl.fromTo('#x-Z2-fig', { x: 0 }, { x: 30, duration: 0.08, ease: 'power3.out', immediateRender: false }, ${hitT}); tl.to('#x-Z2-fig', { x: 0, duration: 0.55, ease: 'power2.out' }, ${r2(hitT + 0.1)});
      swingL('#x-Z2', ${hitT}, 0, -24, 0.1); swingL('#x-Z2', ${r2(hitT + 0.25)}, -24, 0, 0.5); face('#x-Z2', ${hitT}, 'W', 'C'); brow('#x-Z2', ${hitT}, -8, 0.08); nod('#x-Z2', ${hitT}, 0, 9, 0.15); nod('#x-Z2', ${r2(up - 0.2)}, 9, 0, 0.3);
      face('#x-Z2', ${r2(up - 0.1)}, 'O', 'O'); brow('#x-Z2', ${r2(up - 0.1)}, 20, 0.2); swing('#x-Z2', ${up}, 0, -136, 0.35, 'back.out(1.3)'); face('#x-Z2', ${r2(up + 0.8)}, 'O', 'N');`);
    whip(S, tC2, C1, C2, 'x', -1);
    shake(S, hitT, 18, 8); pop(S, hitT, 0.5, 0.3);
    kw(S, 'k2', w('कंधे'), r2(w('पर', 2) - w('कंधे') - 0.05), 'कंधे पर गोली');
    kw(S, 'k3', w('पर', 2), r2(tD + 0.9 - w('पर', 2)), 'पर वो रुके नहीं');
    sfx(S, 'thud', hitT, 0.55); sfx(S, 'unsheath', up, 0.45); sfx(S, 'yell', up + 0.1, 0.2, { from: 3.6, len: 0.9, fout: 0.3 });
    // D — sword in hand he fights on
    const MP = [548, 1360], tcl = w('लड़ते');
    const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1180], layers: [
      [0, stormBack('x-D', 258, 1300)],
      [0.6, `${field(259, 1390, '#e4eaf2', { amp: 16 })}${ranks('x-bg', [[1430, 0.42, -160, 12, 122]], 'tibet', 'spear', (i) => i % 3 === 0, {}, 34)}${ranks('x-bg2', [[1500, 0.5, -80, 4, 190]], 'dograW', 'sword', false, {}, 36)}`],
      [1, `${field(260, 1770, '#f2f6fa', { amp: 16 })}<g id="x-zd">${hero('x-Z3', 1.8, { X: 320, Y: 1830, arms: P.swordUp(), ex: { e: 'O', m: 'O' } })}</g><g id="x-td">${man('x-T1', { ...PAL.tibet, crown: '#2a4a7a', crownSh: '#1a3a6a' }, 'man', 1.9, { X: 780, Y: 1830, flip: true, arms: P.swordUp(), ex: { e: 'O', m: 'O' } })}</g>${hit(S, MP[0], MP[1], tcl, 1.0)}${hit(S, MP[0] - 20, MP[1] - 60, r2(w('रहे') + 0.2), 0.8)}`],
    ] });
    S.J(`move('#x-zd', ${tD}, ${r2(tcl - tD)}, { x: -250 }, { x: -10 }, 'power1.in'); move('#x-td', ${tD}, ${r2(tcl - tD)}, { x: 250 }, { x: 10 }, 'power1.in'); jogT('#x-Z3', ${tD}, ${r2(tcl - tD)}, 0.2); jogT('#x-T1', ${tD}, ${r2(tcl - tD)}, 0.2);
      swing('#x-Z3', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-T1', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-Z3', ${r2(tcl + 0.15)}, 46, -6, 0.3, 'power2.out'); swing('#x-T1', ${r2(tcl + 0.15)}, 46, 0, 0.3, 'power2.out');
      swing('#x-Z3', ${r2(w('रहे'))}, -6, 60, 0.2, 'power3.in'); face('#x-T1', ${r2(w('रहे') + 0.2)}, 'W', 'O'); brow('#x-T1', ${r2(w('रहे') + 0.2)}, -10, 0.1); cloak('#x-Z3', ${tD}, ${r2(tE - tD)}, 6);
      tl.fromTo('#x-td', { x: 10, opacity: 1 }, { x: 430, opacity: 0, duration: 0.55, ease: 'power2.in', immediateRender: false }, ${r2(w('रहे') + 0.35)}); swing('#x-Z3', ${r2(w('रहे') + 0.5)}, 60, 0, 0.4, 'power2.out');`);
    cam(D, tD, r2(tcl - tD), [1.3, MP[0], MP[1] + 40], 'power1.in'); cam(D, tcl, r2(tE - tcl), [1.08, 520, 1220], 'power1.out');
    gust(S, tD);
    shake(S, tcl, 18, 8); shake(S, w('रहे') + 0.2, 14, 6); pop(S, tcl, 0.4, 0.4);
    sfx(S, 'clash', tcl, 0.7); sfx(S, 'clang', w('रहे') + 0.2, 0.45); sfx(S, 'slash', w('रहे') + 0.4, 0.4);
    // E — one spear: the camera rides it through the snow, and the screen goes gold before it lands
    const fly = r2(w('उन') - 0.2), land = r2(w('पहुँचा') + 0.35);
    const E = shot(S, 'E', tE, tF, { layers: [
      [0, sky('x-skyF', storm.sky)],
      [0.4, range2(261, 1300, { x1: 3000, n: 10, rock: storm.rock, shade: storm.shade })],
      [1, `${field(262, 1520, '#e8eef4', { amp: 16 }).replace('L2000', 'L3200')}${ranks('x-lb', [[1560, 0.6, 1240, 6, 190]], 'tibet', 'spear', true, {}, 37)}<g id="x-th1">${jawan('x-l', 1580, 1700, 1.15, true, 'tibet', 'spear', { pose: 112 })}</g><g id="x-th2" opacity="0">${jawan('x-l2', 1580, 1700, 1.15, true, 'tibet', 'none', { pose: -96, lean: 10 })}</g>
        <g id="x-spear" opacity="0"><g transform="translate(1330,1478) rotate(8)"><path d="M0,0 L480,0" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M0,0 L480,0" stroke="#8a5a2a" stroke-width="7"/><path d="M0,-14 L-70,0 L0,14 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/><path d="M16,-9 Q4,0 16,9" stroke="#c83a3a" stroke-width="7" fill="none"/><rect x="46" y="-16" width="430" height="32" rx="16" fill="#ffffff" opacity="0.22"/></g></g>`],
    ] });
    truckSet(E, 920, 0);
    S.J(`arms('#x-l', ${r2(fly - 0.3)}, 0, -34, 0.3, 'power3.in'); hide('#x-th1', ${fly}); show('#x-th2', ${fly}); show('#x-spear', ${fly}); move('#x-spear', ${fly}, ${r2(tF - fly)}, { x: 0, y: 0 }, { x: -1130, y: -170 }, 'power1.out');`);
    truck(E, fly, r2(tF - fly), -1010, 0, 'power1.out');
    whip(S, tE, D, E, 'x', 1);
    sfx(S, 'whoosh', fly, 0.65); sfx(S, 'deep', land, 0.45);
    goldIn(S, tF, 1, r2(tF - land), 0.9);
    sfx(S, 'swell', tF, 0.3);
    // F — हिमालय का शेर: on one knee, sword planted, in gold light; his eyes close
    const kn = 1.9;
    const F = shot(S, 'F', tF, tG, { cam: [1.28, 540, 1380], layers: [
      [0, `${sky('x-skyG', ['#3a2a3a', '#b8705a', '#f8d898'])}${rays('x-ray', 540, 1150, 28, 1700, '#fff4d0', 0.14)}${glow(S, 540, 1150, 700, 'glowGold', [[tF, 0.9, 0.2, 2.4, 0.6]])}`],
      [0.4, range2(263, 1480, { rock: '#8a6a6a', shade: '#6a5050', snow: '#fff0d8', snowS: '#f0d0b0' })],
      [1, `${field(264, 1760, '#fff4e4', { amp: 16 })}${hero('x-Z4', kn, { X: 540, Y: 1820, pose: 'kneel', arms: P.swordPlant() })}`],
    ] });
    cam(F, tF, r2(tG - tF), [1.1, 540, 1360], 'power1.out');
    S.J(`rot('#x-ray', ${tF}, 0, 7, ${r2(tG - tF)}, 'none'); nod('#x-Z4', ${w('शेर')}, 0, 8, 0.8); face('#x-Z4', ${r2(w('शेर') + 0.35)}, 'C', 'N'); cloak('#x-Z4', ${tF}, ${r2(tG - tF)}, 3);`);
    kw(S, 'k4', w('बारह'), r2(w('हिमालय') - w('बारह') - 0.05), '12 दिसंबर');
    title(S, 't2', w('हिमालय'), r2(S.dur - 0.25 - w('हिमालय')), 'हिमालय का शेर', { top: 320, size: 112 });
    // G — the snow takes the field: his talwar planted, the shield against it
    const G = shot(S, 'G', tG, S.dur, { fade: 0.5, cam: [1.06, 540, 1300], layers: [
      [0, `${sky('x-skyH', ['#2a2c44', '#7a6a7e', '#e8c4a8'])}${glow(S, 540, 1220, 520, 'glowGold', [[tG, 0.4, 0.6, 1.2, 0.8]])}`],
      [0.4, range2(266, 1420, { rock: '#6a647a', shade: '#524c62', snow: '#f4e8ee', snowS: '#cfc4d8' })],
      [1, `${field(267, 1560, '#e4e8f2', { amp: 16 })}${plantedTalwar(520, 1660, 1.05)}${field(268, 1840, '#f4f7fc', { amp: 12 })}`],
    ] });
    cam(G, tG, r2(S.dur - tG), [1.2, 540, 1380], 'none');
    sfx(S, 'bell', w('पड़ा') + 0.1, 0.22, { len: 2, fout: 1 });
    weather.blizzard(S, { t1: tF + 0.1 });
    weather.gold(S, { t0: tF, t1: tG + 0.6 });
    weather.light(S, { t0: tG, speed: 55, wind: 14 });
    scenes.push(S);
  }

  // ======================= 8. THE CHORTEN (tradition: कहते हैं) =======================
  {
    const [S, w] = open('chorten');
    const tB = r2(w('दुश्मन') - 0.12), tch = w('छोरतेन');
    const stoneIn = (id, x, y, k, flip) => jawan(id, x, y, k, flip, 'tibet', 'none', { pose: -64, poseL: -58, lean: 9 }) + `<ellipse cx="${r1(x + (flip ? -1 : 1) * 78 * k)}" cy="${r1(y - 128 * k)}" rx="${r1(30 * k)}" ry="${r1(21 * k)}" fill="#a8a090" class="ol"/>`;
    const A = shot(S, 'A', 0, tB, { layers: [
      [0, `${sky('c-skyA', ['#1a2450', '#8a6a9a', '#f8c8a0', '#fff0d8'], -1600, 1500)}${stars(50, 51, -300, -1400)}`],
      [0.4, range2(271, 1250, { rock: '#9a8aa0', shade: '#7a6c84', snowS: '#f0d8d8' })],
      [1, `<path d="M-900,2600 L-900,1500 Q100,1320 540,1290 Q980,1320 2000,1500 L2000,2600 Z" fill="#f4f0f2"/>${chorten('c-ch', 540, 1360, 0.95)}${prayerFlags('c-pf1', [540, 940], [-300, 1430], 14, 40, 40)}${prayerFlags('c-pf2', [540, 940], [1400, 1450], 14, 40, 40)}${glow(S, 540, 1000, 270, 'glowGold', [[tch, 0.85, 0.4, 0.6, 1.0]])}
        <g id="c-s1">${stoneIn('c-m1', 255, 1500, 0.72, false)}</g><g id="c-s2">${stoneIn('c-m2', 835, 1520, 0.76, true)}</g>${jawan('c-m3', 110, 1640, 0.9, false, 'tibet', 'none', { pose: -30 })}${jawan('c-m4', 985, 1660, 0.92, true, 'tibet', 'none', { pose: -30 })}`],
    ] });
    truckSet(A, 0, -860); truck(A, 0, r2(w('तोयो') + 0.2), 0, 860, 'power2.inOut'); truck(A, r2(w('तोयो') + 0.2), r2(tB - w('तोयो') - 0.2), 0, 40, 'none');
    S.J(`flutter('#c-A', 0, ${tB}, 14); jog('#c-s1', ${w('उन्होंने')}, 1.6, 0.5, 9); move('#c-s1', ${w('उन्होंने')}, 1.6, { x: -150, y: 24 }, { x: 0, y: 0 }, 'sine.out'); jog('#c-s2', ${r2(w('उन्होंने') + 0.3)}, 1.5, 0.5, 9); move('#c-s2', ${r2(w('उन्होंने') + 0.3)}, 1.5, { x: 150, y: 24 }, { x: 0, y: 0 }, 'sine.out');`);
    kw(S, 'k1', w('कहते'), r2(w('उन्होंने') - w('कहते') - 0.1), 'कहते हैं…', { dark: true });
    kw(S, 'k2', w('तोयो'), r2(tB - w('तोयो')), 'तोयो का छोरतेन', { dark: true });
    sfx(S, 'bell', tch, 0.4, { len: 3.5, fout: 1.5 }); sfx(S, 'stormBed', 0, 0.06, { len: S.dur, fin: 1, fout: 2 });
    // B — they honour him: white khatas at the chorten, heads bowed, eyes open
    const khata = (arms) => ({ R: arms.R.concat('khata'), L: arms.L });
    const B = shot(S, 'B', tB, S.dur, { layers: [
      [0, sky('c-skyB', ['#3a3a6a', '#d89a8a', '#fff0d8'])],
      [0.5, range2(272, 1300, { rock: '#9a8aa0', shade: '#7a6c84', snowS: '#f0d8d8' })],
      [1, `${field(273, 1500, '#f4f0f2', { amp: 10 })}${chorten('c-ch2', 540, 1560, 0.9)}${prayerFlags('c-pf3', [540, 1140], [-200, 1500], 10, 36, 30)}${prayerFlags('c-pf4', [540, 1140], [1300, 1500], 10, 36, 30)}
        ${ranks('c-r', [[1580, 0.56, -90, 3, 104]], 'tibet', 'khata', false, { pose: -50 }, 91)}${ranks('c-q', [[1590, 0.56, 920, 3, 104]], 'tibet', 'khata', true, { pose: -50 }, 94)}${man('c-T1', PAL.tibet, 'man', 1.34, { X: 270, Y: 1830, arms: khata(P.offer()), ex: { e: 'O', m: 'N' } })}${man('c-L1', PAL.lama, 'man', 1.3, { X: 800, Y: 1840, flip: true, arms: khata(P.offer()), ex: { e: 'O', m: 'N' } })}${lamp(460, 1580, 0.7)}${lamp(620, 1580, 0.7)}`],
    ] });
    truck(B, tB, r2(S.dur - tB), -50, 0, 'none'); cam(B, tB, r2(S.dur - tB), [1.1, 540, 1420], 'none');
    S.J(`nod('#c-T1', ${w('बहादुरी')}, 0, 11, 0.8); nod('#c-L1', ${r2(w('बहादुरी') + 0.15)}, 0, 11, 0.8); blink('#c-T1', ${r2(tB + 0.5)}); blink('#c-L1', ${r2(tB + 0.8)}); flutter('#c-B', ${tB}, ${r2(S.dur - tB)}, 12); tl.to('#c-B .lmp', { opacity: 0.7, duration: 0.2, yoyo: true, repeat: ${Math.round((S.dur - tB) / 0.2)} }, ${tB});
      rot('#c-B .jw', ${w('सलाम')}, 0, 7, 0.6);`);
    fog(S, tB, 540, 1100, '#fff0e0');
    kw(S, 'k3', w('सलाम'), r2(S.dur - w('सलाम')), 'दुश्मन का सलाम', { hold: true });
    sfx(S, 'swell', w('सलाम'), 0.2);
    weather.light(S, { speed: 50, wind: 20 });
    weather.flags(S, { alpha: 0.8 });
    scenes.push(S);
  }

  // ======================= 9. LEGACY =======================
  // reinforcements at Leh → MAP: the relief column to Chushul drives them back → the treaty → MAP: the seal, Ladakh
  // stays → Leh today under the tricolour → the Zorawar tank → sunrise above Leh: भारत का नेपोलियन, जनरल ज़ोरावर सिंह
  {
    const [S, w] = open('legacy');
    const tB = r2(w('डोगरा') - 0.15), tC = r2(w('फिर') - 0.2), tD = r2(w('ज़ोरावर', 1) - 0.12), tE = r2(w('आज') - 0.15), tF = r2(w('और', 2) - 0.1), tG = r2(w('ये') - 0.15);
    // v6 (Razz, second notes): the Chushul fight is ON the map, from the contact to the treaty (the voice waits after "जीत हासिल की"); no cut-away fight scene
    const tM0 = r2(w('चुशूल') - 0.4), tRt = r2(tM0 + 2.05), tWin = r2(tM0 + 2.5);   // the soldiers run in and meet (contact = tM0 + 0.5) just as the voice says Chushul
    const A = shot(S, 'A', 0, tB, { layers: [
      [0.5, leh('g-lh', { sky: ['#1a3a7a', '#6a8ac8', '#e8d0b8'] })],
      [1, `${field(281, 1730, '#b8a07a', { amp: 16 })}<g id="g-col">${ranks('g-a', [[1760, 0.56, -420, 12, 126], [1890, 0.74, -460, 10, 158]], 'dogra', (i) => (i % 3 ? 'musket' : 'spear'), false, {}, 41)}</g>${pennant('g-pa', 900, 1800, 0.9, true)}`],
    ] });
    truck(A, 0, tB, 70, 0, 'none');
    S.J(`jog('#g-col', 0, ${tB}, 0.36); move('#g-col', 0, ${tB}, { x: 0 }, { x: 230 }); wave('#g-pa-flag', 0, ${tB}, 6);`);
    kw(S, 'k1', w('कहानी'), r2(w('अगले') - w('कहानी') - 0.1), 'कहानी ख़त्म नहीं हुई');
    kw(S, 'k2', w('डोगरा'), r2(w('चुशूल') - w('डोगरा') - 0.1), 'अगले साल · 1842', { dark: true });
    sfx(S, 'drumBed', 0, 0.28, { len: tB, fout: 0.6 }); sfx(S, 'riser', tB, 0.2, { from: 1 });
    // B — MAP: the relief column runs to Chushul by Pangong and pushes them back east
    const map9 = (id) => campaignMap(id, [76.8, 79.9, 32.9, 34.7], [40, 560, 1000], RIVERS);
    const M = map9('g-map');
    const [lx, ly] = M.pt(...PLACES.leh), [cx, cy] = M.pt(...PLACES.chushul);
    const B = shot(S, 'B', tB, tC, { layers: [
      [1, `${M.svg}${label('g-reg', ...M.pt(34.62, 77.78), 'लद्दाख़', 96, { fill: '#e8f6f2' })}${label('g-pan', ...M.pt(33.98, 79.12), 'पांगोंग', 50, { fill: '#e8f8ff', stroke: '#123a52' })}
        ${place_('g-leh', lx, ly, 'लेह', { size: 76, dy: -38, r: 19 })}${place_('g-chu', cx, cy, 'चुशूल', { size: 76, dx: -6, dy: 148, r: 19 })}
        ${arrow('g-ar', [[lx + 26, ly + 22], M.pt(33.9, 77.95), M.pt(33.63, 78.25), [cx - 40, cy + 6]], 'us', 40)}
        ${unit('g-t1', 'tibet', 'infantry', cx + 6, cy - 54, 18, 0.58)}${unit('g-t2', 'tibet', 'infantry', cx - 14, cy + 36, 6, 0.54)}
        ${unit('g-u1', 'us', 'infantry', lx + 20, ly + 40, 34, 0.62)}${unit('g-u2', 'us', 'cavalry', lx - 66, ly + 8, 34, 0.54)}
        ${mapFight(S, 'g-mf', { x: cx - 24, y: cy - 6, dir: [0.95, -0.25], t0: tM0, t1: tC, rout: 2.05 })}${clash(S, cx - 40, cy - 8, w('चुशूल'), 1.0, ['g-t1', 'g-t2', 'g-u1'], { k: 1.0 })}${stamp('g-win', cx + 6, cy - 156, 'clash', 0.9)}
        ${card('g-cdU', 190, 1180, 'us')}${card('g-cdT', 900, 600, 'tibet', 'तिब्बती फ़ौज')}${northArrow(110, 640)}`],
    ] });
    drift_(B, tB, tC);
    labelIn(S, 'g-reg', r2(tB + 0.1)); labelIn(S, 'g-leh-t', r2(tB + 0.15)); labelIn(S, 'g-pan', r2(w('पलटवार')));
    drawArrow(S, 'g-ar', w('फ़ौज'), r2(w('चुशूल') - w('फ़ौज')));
    place(S, 'g-u1', w('फ़ौज') + 0.15, r2(w('चुशूल') - w('फ़ौज') - 0.1), [cx - 112, cy + 14, 14]); place(S, 'g-u2', w('फ़ौज') + 0.3, r2(w('चुशूल') - w('फ़ौज') - 0.15), [cx - 190, cy + 82, 22]);
    labelIn(S, 'g-chu-t', w('चुशूल'));
    pushBack(S, ['g-t1', 'g-t2'], ['g-u1', 'g-u2'], r2(w('चुशूल') + 0.18), { dir: [0.8, -0.25], dist: 70, d: 0.5, silent: true }); place(S, 'g-t1', tRt, 0.9, [...M.pt(33.62, 79.36), 22], 'power1.out'); place(S, 'g-t2', r2(tRt + 0.1), 0.9, [...M.pt(33.33, 79.28), 30], 'power1.out');
    loss(S, 'g-t1', r2(tRt + 0.2), 0.7, 0.6); loss(S, 'g-t2', r2(tRt + 0.3), 0.7, 0.6);
    place(S, 'g-u1', r2(tRt + 0.1), 0.9, [cx + 20, cy + 6, 10]);
    stampIn(S, 'g-win', tWin, { sound: 'thud', vol: 0.35 });
    gust(S, tB);
    kw(S, 'k3', w('चुशूल'), r2(tC - w('चुशूल') + 0.05), 'चुशूल में जीत', { dark: true, inD: 0.2 });
    sfx(S, 'impact', tWin, 0.3);
    // C — the treaty: notes pass across the low table, the seal comes down
    const seal = w('हुई', 2);
    const C = shot(S, 'C', tC, tD, { layers: [
      [0, `${hall('g-hl', { wall: '#4a2a26' })}<rect x="372" y="936" width="336" height="308" fill="#c89a3a" class="ol"/><linearGradient id="g-wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101c48"/><stop offset="0.4" stop-color="#2a3a78"/><stop offset="0.75" stop-color="#a85a50"/><stop offset="1" stop-color="#f0a860"/></linearGradient><rect x="390" y="954" width="300" height="282" fill="url(#g-wsky)"/><path d="M390,1234 L390,1170 L452,1102 L496,1150 L566,1060 L630,1146 L690,1112 L690,1234 Z" fill="#4a3a52"/><path d="M566,1060 L536,1098 L556,1090 L570,1106 L588,1088 L598,1103 Z" fill="#ffe8d8"/><path d="M540,954 L540,1234 M390,1030 L690,1030" stroke="#8a3a2a" stroke-width="12"/><rect x="352" y="1236" width="376" height="26" fill="#8a3a2a" class="ol"/>${lamp(540, 1240, 1.2)}`],
      [1, `${man('g-D', PAL.envoy, 'man', 1.54, { X: 270, Y: 1800, arms: { R: [-70, -30], L: [10, -6] } })}${man('g-T', { ...PAL.tibet, cloth: '#3a4a6a', clothSh: '#2a3a5a', torso: '#3a4a6a', sleeve: '#3a4a6a' }, 'man', 1.54, { X: 810, Y: 1800, flip: true, arms: { R: [-40, -50], L: [10, -6] } })}
        <rect x="300" y="1560" width="480" height="40" rx="8" fill="#8a3a2a" class="ol"/><rect x="330" y="1600" width="30" height="200" fill="#6a2a1e" class="ol"/><rect x="720" y="1600" width="30" height="200" fill="#6a2a1e" class="ol"/>
        <g id="g-doc"><g transform="translate(480,1540)"><rect x="-70" y="-14" width="140" height="28" rx="12" fill="#f4e8cc" class="ol" style="stroke-width:3"/><circle cx="-70" r="14" fill="#e0d0a8" class="ol" style="stroke-width:3"/><circle cx="70" r="14" fill="#e0d0a8" class="ol" style="stroke-width:3"/></g></g>
        <g id="g-seal" opacity="0"><circle cx="610" cy="1540" r="18" fill="#b8243a" class="ol" style="stroke-width:3"/></g>${puff(S, 610, 1540, seal, 0.5, 0.9)}`],
    ] });
    cam(C, tC, 0.01, [1.3, 540, 1390], 'none'); cam(C, r2(tC + 0.01), r2(tD - tC - 0.01), [1.45, 540, 1420], 'none');
    S.J(`move('#g-doc', ${r2(tC + 0.1)}, 0.55, { x: -60 }, { x: 80 }, 'power2.inOut'); swing('#g-D', ${r2(tC + 0.1)}, 0, -20, 0.55, 'power2.inOut'); swing('#g-T', ${r2(seal - 0.55)}, 0, 30, 0.25, 'power2.out'); swing('#g-T', ${r2(seal - 0.28)}, 30, 60, 0.28, 'power3.in'); show('#g-seal', ${seal}); nod('#g-D', ${r2(seal + 0.1)}, 0, 6, 0.35); nod('#g-T', ${r2(seal + 0.18)}, 0, 6, 0.35); swing('#g-T', ${r2(seal + 0.15)}, 60, 0, 0.45);`);
    fog(S, tC, 540, 1300, '#f8e8c8');
    kw(S, 'k4', w('संधि'), r2(tD - w('संधि')), 'संधि · 1842');
    sfx(S, 'thud', seal, 0.45);
    // D — MAP: the seal on the map; Ladakh stays
    const N = map9('g-map2');
    const ladakh = [[34.62, 76.1], [34.66, 77.2], [34.38, 78.3], [34.05, 78.85], [33.62, 78.82], [33.18, 78.78], [32.96, 78.2], [33.2, 77.4], [33.7, 76.7], [34.15, 75.98]].map(([la, lo]) => N.pt(la, lo).join(',')).join(' ');
    const D = shot(S, 'D', tD, tE, { layers: [
      [1, `${N.svg}<polygon id="g-glow" points="${ladakh}" fill="#f0962a" stroke="#fff0b0" stroke-width="16" stroke-linejoin="round" opacity="0"/>${label('g-reg2', ...N.pt(34.34, 77.94), 'लद्दाख़', 128, { fill: '#fff6d8' })}
        ${place_('g-leh2', ...N.pt(...PLACES.leh), 'लेह', { size: 66, dy: 84, r: 19 })}${place_('g-chu2', ...N.pt(...PLACES.chushul), 'चुशूल', { size: 62, dx: 30, dy: 84, r: 17 })}
        ${unit('g-v1', 'us', 'infantry', ...N.pt(33.62, 78.35), 10, 0.54)}${unit('g-v2', 'us', 'cavalry', ...N.pt(33.65, 77.55), 0, 0.54)}
        ${stamp('g-tr', ...N.pt(33.5, 79.42), 'seal', 1.1)}${card('g-cdU2', 190, 1180, 'us')}${northArrow(110, 640)}`],
    ] });
    drift_(D, tD, tE);
    labelIn(S, 'g-leh2-t', r2(tD + 0.1), 0.2); labelIn(S, 'g-chu2-t', r2(tD + 0.15), 0.2);
    stampIn(S, 'g-tr', r2(tD + 0.3), { vol: 0.5 });
    labelIn(S, 'g-reg2', w('लद्दाख़'), 0.35);
    S.J(`tl.fromTo('#g-glow', { opacity: 0 }, { opacity: 0.6, duration: 0.45, ease: 'power2.out', immediateRender: false }, ${w('लद्दाख़')}); tl.fromTo('#g-glow', { opacity: 0.6 }, { opacity: 0.36, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: false }, ${r2(w('लद्दाख़') + 0.5)});`);
    whip(S, tD, C, D, 'x', -1);
    kw(S, 'k5', w('हाथ'), r2(tE - w('हाथ')), 'लद्दाख़ हाथ से नहीं गया', { dark: true });
    sfx(S, 'swell', w('लद्दाख़'), 0.3);
    // E — Ladakh today: the tricolour over Leh
    const E = shot(S, 'E', tE, tF, { layers: [
      [0.5, leh('g-lh2', { sky: ['#0a4ab0', '#3a8ae8', '#c8e6fa'], sun: [250, 700] })],
      [1.2, `${tiranga('g-tg', 670, 1850, 1.4, 593)}${contactShadow(670, 1852, 150)}<path d="M590,1852 Q670,1816 750,1852 Z" fill="#9a8a68" class="ol" style="stroke-width:3"/>${prayerFlags('g-pf2', [-300, 1200], [800, 1060], 14, 46, 40)}`],
    ] });
    truck(E, tE, r2(tF - tE), -60, -30, 'none');
    S.J(`wave('#g-tg-flag', ${tE}, ${r2(tF - tE)}, 5, 0.6); flutter('#g-E', ${tE}, ${r2(tF - tE)}, 14);`);
    flagWipe(S, tE, D, E);
    kw(S, 'k6', w('आज'), r2(tF - w('आज')), 'आज · भारत का लद्दाख़');
    sfx(S, 'whoosh', tE, 0.3);
    // F — the light tank named Zorawar on a Ladakh plain
    const tn = w('ज़ोरावर', 2);
    const F = shot(S, 'F', tF, tG, { layers: [
      [0, sky('g-skyF', ['#0a3a9a', '#4a8ae0', '#e0eef8'])],
      [0.3, peaks(291, 1250, { rock: '#9a7a6a', shade: '#7a5e52', hMin: 260, hMax: 600 })],
      [1, `${field(292, 1500, '#c8a87a', { amp: 16 })}<g id="g-tank">${tank('g-tk', 290, 1700, 1.0)}${[0, 1, 2, 3].map((i) => puff(S, -10, 1680, r2(tF + 0.2 + i * 0.95), 1.0, 1.4, 'smokeG')).join('')}</g>${field(293, 1880, '#b89a6a', { amp: 10 })}`],
    ] });
    truck(F, tF, r2(tG - tF), 300, 0, 'none');
    S.J(`move('#g-tank', ${tF}, ${r2(tG - tF)}, { x: 0 }, { x: 360 }); rot('#g-F .tw', ${tF}, 0, 720, ${r2(tG - tF)}, 'none'); tl.fromTo('#g-tk-trk', { attr: { 'stroke-dashoffset': 0 } }, { attr: { 'stroke-dashoffset': 240 }, duration: ${r2(tG - tF)}, ease: 'none', immediateRender: false }, ${tF});`);
    cam(F, tF, r2(tn - tF), [1.0, 540, 1300], 'none'); cam(F, tn, 0.3, [1.22, 480, 1540], 'power3.out'); cam(F, r2(tn + 0.3), r2(tG - tn - 0.3), [1.25, 500, 1540], 'none');
    fog(S, tF, 540, 1500);
    kw(S, 'k7', w('हल्के'), r2(tn - w('हल्के') - 0.05), 'भारत का नया हल्का टैंक', { dark: false });
    title(S, 't1', tn, r2(tG - tn), '‘ज़ोरावर’ टैंक', { top: 330, size: 112, sweep: 0.3 });
    sfx(S, 'impact', tn, 0.45); shake(S, tn, 10, 5); sfx(S, 'quake', tF, 0.12, { len: r2(tG - tF), fout: 0.8 });
    // G — sunrise above Leh; the general on the ridge: भारत का नेपोलियन → जनरल ज़ोरावर सिंह
    const na = w('भारत', 3), je = w('जनरल');
    const G = shot(S, 'G', tG, S.dur, { layers: [
      [0, `${sky('g-skyG', ['#2a1a4a', '#c8604a', '#f8b060', '#fff0c0'])}<g id="g-sun">${rays('g-ray', 300, 1120, 30, 1800, '#fff4d0', 0.15)}<circle cx="300" cy="1120" r="420" fill="url(#sunG)"/><circle cx="300" cy="1120" r="150" fill="#fff6dc"/></g>`],
      [0.35, `${range2(311, 1330, { rock: '#6a4a5a', shade: '#523a48', snow: '#ffe8d0', snowS: '#f0c0a8', hMin: 150, hMax: 320 })}`],
      [0.65, `<g transform="translate(540,1330) scale(0.62) translate(-540,-1080)">${leh('g-lh3', { sky: ['#00000000', '#00000000'] }).replace(/<linearGradient[\s\S]*?<rect x="-900" y="-1400" width="2900" height="4200" fill="url\(#g-lh3-sky\)"\/>/, '')}</g>`],
      [1, `<path d="M-900,2600 L-900,1900 L250,1830 L520,1740 L1060,1720 L2000,1800 L2000,2600 Z" fill="#5a4238" class="ol"/><path d="M520,1740 L1060,1720 L2000,1800 L2000,2600 L700,2600 Z" fill="rgba(0,0,0,.18)"/>${pennant('g-p1', 880, 1735, 0.72, false)}${hero('g-Z2', 1.62, { X: 690, Y: 1750, arms: P.swordDown() })}`],
    ] });
    truckSet(G, 0, 140); truck(G, tG, 2.6, 0, -140, 'power1.out'); cam(G, r2(tG + 2.6), r2(S.dur - tG - 2.6), [1.07, 580, 1300], 'none');
    S.J(`tl.fromTo('#g-sun', { y: 240 }, { y: 0, duration: ${r2(S.dur - tG)}, ease: 'power1.out', immediateRender: true }, ${tG}); rot('#g-ray', ${tG}, 0, 9, ${r2(S.dur - tG)}, 'none'); wave('#g-p1-flag', ${tG}, ${r2(S.dur - tG)}, 6); cloak('#g-Z2', ${tG}, ${r2(S.dur - tG)}, 5);
      swing('#g-Z2', ${r2(w('ज़ोरावर', 3) - 0.12)}, 0, -138, 0.35, 'back.out(1.4)'); brow('#g-Z2', ${w('ज़ोरावर', 3)}, 14, 0.2); face('#g-Z2', ${w('ज़ोरावर', 3)}, 'O', 'S'); blink('#g-Z2', ${r2(S.dur - 1.3)});`);
    whip(S, tG, F, G, 'y', 1);
    title(S, 't2', na, r2(je - na), 'भारत का नेपोलियन', { top: 320, size: 110, blow: je });
    title(S, 't3', je, r2(S.dur - je), 'जनरल ज़ोरावर सिंह', { top: 320, size: 112, sweep: 0.6, hold: true });
    pop(S, je, 0.45, 0.6, 'gold2', '#ffe6a0');
    sfx(S, 'whoosh', je - 0.15, 0.4); sfx(S, 'impact', je, 0.55); sfx(S, 'drum', je + 0.05, 0.4); sfx(S, 'unsheath', w('ज़ोरावर', 3) - 0.1, 0.3);
    weather.light(S, { t1: tB + 0.1 });
    weather.flags(S, { t0: tE, t1: tF + 0.1 });
    weather.gold(S, { t0: tG });
    scenes.push(S);
  }

  // ======================= 10. ENDING (v5): वाहेगुरु जी का ख़ालसा… वाहेगुरु जी की फ़तेह! =======================
  // Razz (05-Dec-2026): the film closes on the Sikh greeting. The Nishan Sahib stands on the roof of the world at sunrise, the Khalsa
  // regulars and the Dogra column in front of it cheer on the words; the two phrases are the titles.
  {
    const [S, w] = open('ending');
    const t1 = w('वाहेगुरु', 1), t2 = w('वाहेगुरु', 2), tf = w('फ़तेह');
    const rowsE = denseRanks({ y0: 1560, y1: 1840, k0: 0.46, k1: 0.9, rows: 6, xL: -120, xR: 1200, fit: 0.7 });
    const A = shot(S, 'A', 0, S.dur, { cam: [1.0, 540, 1120], layers: [
      [0, `${sky('e-sky', ['#2a1a4a', '#c8604a', '#f8b060', '#fff0c0'])}<g id="e-sun">${rays('e-ray', 540, 1190, 30, 1800, '#fff4d0', 0.18)}<circle cx="540" cy="1190" r="460" fill="url(#sunG)"/><circle cx="540" cy="1190" r="160" fill="#fff6dc"/></g>`],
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
  }
}
