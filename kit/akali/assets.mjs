// Akali Phula Singh v8 asset library: the drawings Razz rejected in v7, rebuilt once and reused by every scene.
// Used by tools/akali-generator.mjs through makeAssets(env); env supplies the generator's helpers so ids stay per scene.
import fs from 'node:fs';

// ---------------- height table (TASK v8 section 4) ----------------
// A scene gives H = the scale of Akali ji in that depth plane; every other figure is derived from it. Heights are compared at
// eye level: person() (extended legs) has its head centre at 482, the Maharaja's rjToon rig at 532.
export const HEIGHT = { akali: 1.0, nalua: 0.96, sher: 0.9, ranjit: 1.0, sikh: 0.84, afghan: 0.84, sangat: 0.84 };
const RJ_RIGS = new Set(['nalua', 'sher', 'ranjit']);
export const FIG = (kind, H = 1) => {
  if (!(kind in HEIGHT)) throw new Error('FIG: unknown figure ' + kind);
  return Math.round(H * HEIGHT[kind] * (RJ_RIGS.has(kind) ? 482 / 532 : 1) * 1000) / 1000;
};

// v9: rider scales inside the horse's own space (every horse uses the same coordinates)
const RIDER = { akali: 0.9, sikh: 0.84, afghan: 0.84 };

export function makeAssets(env) {
  const { OL, u, khanda, rr, r1, r2, person, rjToon, cur } = env;
  const st = (w) => `class="ol" style="stroke-width:${w}"`;

  // ---------------- the talwar ----------------
  // drawn in forearm space: the fist is at (0,76); disc pommel above it, knuckle guard, quillons, a curved blade with a bright edge
  function talwar() {
    return `<g><circle cy="46" r="15" fill="#e8b84a" ${st(3)}/><circle cy="46" r="6" fill="#8a1a2a"/><path d="M0,31 L0,22" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>
      <path d="M-7,56 L7,56 L8,96 L-8,96Z" fill="#6a1520" ${st(3)}/><path d="M-7,66 L7,72 M-7,78 L7,84" stroke="#e8b84a" stroke-width="3"/>
      <path d="M12,52 Q44,72 18,100" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M12,52 Q44,72 18,100" fill="none" stroke="#e8b84a" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M-30,98 Q-34,90 -24,94 L24,94 Q34,90 30,98 L22,108 L-22,108Z" fill="#e8b84a" ${st(3)}/>
      <path d="M-13,108 C-12,170 -4,236 24,292 C34,312 52,330 70,336 C62,306 56,292 44,274 C22,232 12,176 12,108Z" fill="#c4ccda" ${st(3.5)}/>
      <path d="M-8,112 C-7,170 1,234 28,290 C38,308 50,322 62,329" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M5,114 C6,170 16,226 37,268" fill="none" stroke="#7a8498" stroke-width="3" stroke-linecap="round"/></g>`;
  }

  // ---------------- Akali ji's own headgear: a three-tier dumala with steel and gold chakkars ----------------
  function akaliDumala(P) {
    const ring = (y, rx, ry, col) => `<path d="M${-rx},${y} A${rx},${ry} 0 0 0 ${rx},${y}" fill="none" stroke="${OL}" stroke-width="14"/><path d="M${-rx},${y} A${rx},${ry} 0 0 0 ${rx},${y}" fill="none" stroke="${col}" stroke-width="8"/><path d="M${-rx},${y} A${rx},${ry} 0 0 0 ${rx},${y}" fill="none" stroke="#fff" stroke-width="2" opacity="0.7"/>`;
    return `<path d="M-8,-252 Q14,-312 66,-322 Q42,-292 12,-250Z" fill="${P.farla}" ${st(3.5)}/>
      <path d="M-76,-8 Q-86,-56 -70,-100 Q-66,-122 -56,-130 Q-62,-156 -44,-186 Q-46,-210 -30,-232 Q-16,-268 0,-272 Q16,-268 30,-232 Q46,-210 44,-186 Q62,-156 56,-130 Q66,-122 70,-100 Q86,-56 76,-8 Q38,-38 0,-36 Q-38,-38 -76,-8Z" fill="${P.turban}" class="ol"/>
      <path d="M-74,-48 Q0,-88 74,-48 M-70,-76 Q0,-114 70,-76 M-58,-130 Q0,-152 58,-130 M-54,-156 Q0,-180 54,-156 M-44,-188 Q0,-206 44,-188 M-34,-214 Q0,-230 34,-214 M-66,-92 Q-14,-140 50,-176" stroke="${P.turbanD}" stroke-width="4.5" fill="none"/>
      ${ring(-60, 80, 21, '#e8bc50')}${ring(-108, 68, 17, '#dfe3ea')}${ring(-172, 49, 13, '#e8bc50')}${ring(-222, 32, 9, '#dfe3ea')}
      <g transform="translate(0,-142) scale(0.34)">${khanda('#f4f6fb')}</g>
      <g transform="translate(-64,-104) rotate(-18)"><ellipse rx="15" ry="22" fill="none" stroke="${OL}" stroke-width="11"/><ellipse rx="15" ry="22" fill="none" stroke="#dfe3ea" stroke-width="6"/></g>
      <path d="M0,-270 L0,-298" stroke="${OL}" stroke-width="8"/><path d="M0,-270 L0,-298" stroke="#e8bc50" stroke-width="4"/><circle cy="-304" r="8" fill="#e8bc50" ${st(2.5)}/>`;
  }
  // regalia drawn over the torso of person() when the palette has hero:true (coordinates of the person rig: chest -300..-200)
  function heroTorso() {
    return `<path d="M-48,-300 L62,-212" stroke="${OL}" stroke-width="18"/><path d="M-48,-300 L62,-212" stroke="#f0902a" stroke-width="11"/>
      <circle cx="0" cy="-262" r="21" fill="none" stroke="${OL}" stroke-width="11"/><circle cx="0" cy="-262" r="21" fill="none" stroke="#dfe3ea" stroke-width="6"/><circle cx="0" cy="-262" r="8" fill="#e8bc50" ${st(2)}/>
      <path d="M-66,-296 Q-40,-318 -18,-306 M66,-296 Q40,-318 18,-306" stroke="#e8bc50" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  }
  function heroBelt() {
    const ch = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${OL}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#dfe3ea" stroke-width="4.5"/>`;
    return `${ch(-58, -190, 17)}${ch(-44, -182, 13)}
      <g transform="translate(30,-212) rotate(24)"><path d="M-9,0 L9,0 L9,26 L-9,26Z" fill="#e8bc50" ${st(3)}/><path d="M-7,10 L7,10 M-7,18 L7,18" stroke="${OL}" stroke-width="3"/><path d="M-8,26 L8,26 L0,62Z" fill="#dfe3ea" ${st(3)}/></g>`;
  }
  // the sheathed talwar behind the hip (drawn before the chola so only the scabbard shows)
  function heroScabbard() {
    return `<path d="M-52,-204 C-110,-170 -148,-124 -190,-62 C-170,-66 -156,-74 -144,-86 C-110,-132 -80,-166 -36,-190Z" fill="#7a1a2a" ${st(4)}/>
      <path d="M-86,-182 L-72,-160 M-130,-130 L-116,-114" stroke="#e8bc50" stroke-width="8"/><path d="M-190,-62 L-172,-84 L-160,-70Z" fill="#e8bc50" ${st(2.5)}/>`;
  }
  const armlet = () => `<rect x="-19" y="26" width="38" height="13" rx="5" fill="#dfe3ea" ${st(2.5)}/><path d="M-17,32 L17,32" stroke="#8a93a8" stroke-width="2.5"/>`;

  // angry eye: the upper lid cuts across the iris and slopes down to the nose, a red lower rim. x < 0 = viewer-left eye
  function angryEye(x) {
    const k = x < 0 ? 1 : -1;
    return `<g transform="translate(${x},-3) scale(${k},1)"><path d="M-15,-9 L14,1 Q11,12 -1,12 Q-14,11 -15,-9Z" fill="#fff" ${st(3)}/>
      <circle cx="1" cy="3" r="6" fill="#1a0705"/><circle cx="3" cy="1" r="1.7" fill="#fff"/><path d="M-17,-11 L16,2" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>
      <path d="M-12,12 Q0,17 10,11" fill="none" stroke="#b83a24" stroke-width="3" stroke-linecap="round"/></g>`;
  }
  function angryBrows(col) {
    const b = (x, k) => `<g transform="translate(${x},-24) scale(${k},1)"><path d="M-21,-15 Q-4,-12 17,6" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M-21,-15 Q-4,-12 17,6" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round"/></g>`;
    return b(-25, 1) + b(25, -1) + `<path d="M-6,-30 L-3,-14 M6,-30 L3,-14" stroke="#4a2414" stroke-width="3" stroke-linecap="round"/>`;
  }

  // ---------------- horses ----------------
  // side view facing right, hooves at y=0. Legs: .hlf / .hlb groups pivot at the shoulder / hip.
  function horseParts(o = {}) {
    const c = o.coat || '#6b4226', cd = o.coatD || '#4a2c18', m = o.mane || '#22150e';
    const fore = (x, col) => `<g transform="translate(${x},-168)"><g class="hlf" transform="rotate(0)"><path d="M-20,-18 Q-24,34 -11,72 L-9,138 L-14,150 L14,150 L9,138 L9,76 Q22,36 22,-18Z" fill="${col}" ${st(4)}/><path d="M-14,150 L14,150 L17,168 L-17,168Z" fill="#1e140e" ${st(3)}/></g></g>`;
    const hind = (x, col) => `<g transform="translate(${x},-172)"><g class="hlb" transform="rotate(0)"><path d="M-34,-24 Q-46,30 -22,66 L-34,88 L-14,142 L-18,154 L10,154 L4,140 L-12,90 L8,66 Q38,36 28,-22Z" fill="${col}" ${st(4)}/><path d="M-18,154 L10,154 L14,172 L-22,172Z" fill="#1e140e" ${st(3)}/></g></g>`;
    const far = `${hind(-96, cd)}${fore(72, cd)}`;
    const body = `<g><path d="M-138,-236 C-182,-250 -214,-206 -208,-148 C-206,-118 -196,-96 -184,-84 C-190,-128 -172,-176 -132,-196Z" fill="${m}" ${st(4)}/>
      <path d="M-146,-222 C-134,-262 -86,-262 -44,-244 C-4,-230 40,-242 72,-256 C94,-300 124,-346 166,-366 L190,-372 L196,-402 L212,-374 C238,-366 262,-336 284,-308 C294,-292 288,-276 270,-274 C254,-272 240,-290 220,-296 C206,-300 196,-306 190,-316 C180,-282 164,-250 152,-224 C158,-190 146,-150 108,-138 C70,-128 40,-126 -4,-130 C-44,-134 -74,-124 -104,-130 C-146,-136 -162,-184 -146,-222Z" fill="${c}" class="ol"/>
      <path d="M-100,-146 C-60,-136 20,-138 84,-142" fill="none" stroke="${cd}" stroke-width="12" stroke-linecap="round" opacity="0.75"/><path d="M-128,-222 C-104,-244 -76,-244 -52,-234" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.16"/>
      <path d="M72,-256 C92,-300 124,-346 166,-368 L188,-372 C168,-352 160,-336 158,-318 C146,-330 142,-308 138,-290 C124,-296 118,-272 114,-258 C100,-266 92,-248 88,-240Z" fill="${m}" ${st(3)}/>
      <path d="M190,-370 Q170,-378 176,-352 Q190,-358 204,-366" fill="${m}"/><ellipse cx="226" cy="-340" rx="6" ry="7" fill="#120a06"/><circle cx="228" cy="-342" r="2" fill="#fff"/><ellipse cx="274" cy="-290" rx="5" ry="4" fill="#120a06"/>
      <path d="M198,-362 L228,-292 L276,-300 M228,-292 L256,-338" fill="none" stroke="#8a1a22" stroke-width="5"/><circle cx="228" cy="-292" r="5" fill="#e8bc50"/></g>`;
    const near = `${hind(-120, c)}${fore(106, c)}`;
    return { far, body, near };
  }
  // a mounted figure. pal = person palette; H = Akali scale of the plane. The rider's upper body sits on the saddle and the near
  // leg hangs to a stirrup; far horse legs go behind. o = { coat, pose, item, eyes, cloth, flip, rider (id), p (palette patch) }
  function mounted(id, x, y, s, o = {}) {
    const pal = o.pal || 'nihang', P = env.PAL[pal], h = horseParts(o);
    // v9: one height table for riders: everyone sits at the soldier scale, the hero only a little bigger
    const rs = o.rs || (o.kind === 'akali' || pal === 'phula' ? RIDER.akali : o.kind ? FIG(o.kind, 1) : RIDER[pal === 'afghan' ? 'afghan' : 'sikh']);
    const rider = o.custom != null ? o.custom : person(o.rider || (id ? id + '-p' : null), { x: -22, y: -236 + 168 * rs, s: rs, pal, pose: o.pose || 'reins', item: o.item === undefined ? 'sword' : o.item, eyes: o.eyes, legs: false, ext: 0, p: o.p });
    const cloth = o.cloth || (pal === 'afghan' ? '#6a3a2a' : '#1f3f9a');
    const saddle = `<path d="M-82,-252 Q-30,-270 36,-248 L52,-166 Q-20,-150 -96,-168Z" fill="${cloth}" ${st(4)}/><path d="M-94,-180 Q-20,-162 50,-178" fill="none" stroke="#e8bc50" stroke-width="8"/>`;
    // v9: the thigh lies along the saddle and the lower leg hangs down the horse's side, the foot below the belly line
    const lp = 'M-46,-240 Q-18,-214 10,-196 Q0,-148 -12,-96';
    const leg = o.leg ?? `<path d="${lp}" fill="none" stroke="${OL}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><path d="${lp}" fill="none" stroke="${o.legs || P.legs}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-24,-100 Q-4,-108 20,-86 L-20,-80Z" fill="#2a1a12" ${st(3)}/><path d="M-20,-78 L18,-80" stroke="#e8bc50" stroke-width="6"/><path d="M-6,-186 L-14,-102" stroke="#e8bc50" stroke-width="4" opacity="0.8"/>`;
    // the rider ends at the saddle (no robe hem or scabbard hanging over the horse's shoulder); the hero's scabbard trails behind the saddle
    let seat = rider;
    if (id && o.custom == null) {
      const cl = id + '-cl';
      seat = `${pal === 'phula' ? '<path d="M-60,-214 C-104,-196 -132,-172 -166,-132 C-148,-136 -136,-142 -126,-150 C-104,-176 -84,-192 -48,-202Z" fill="#7a1a2a" class="ol" style="stroke-width:4"/><path d="M-166,-132 L-152,-150 L-142,-140Z" fill="#e8bc50" class="ol" style="stroke-width:2.5"/>' : ''}<clipPath id="${cl}"><rect x="-460" y="-1500" width="920" height="1290"/></clipPath><g clip-path="url(#${cl})">${rider}</g>`;
    }
    return `<g${id ? ` id="${id}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}><g transform="translate(${r1(x)},${r1(y)}) scale(${o.flip ? -s : s},${s})">${h.far}${h.body}${seat}${saddle}${leg}${h.near}</g></g>`;
  }

  // the Maharaja / Nalua / Sher Singh (rjToon rig) on horseback: the rider is clipped at the saddle, one leg hangs to the stirrup
  function mountedRj(id, x, y, s, o = {}) {
    const h = horseParts(o), rs = FIG(o.kind || 'ranjit', 1) * 1.04, cl = id + '-cl';
    const rider = `<clipPath id="${cl}"><rect x="-420" y="-1500" width="840" height="1282"/></clipPath><g clip-path="url(#${cl})">${rjToon(id + '-p', { x: -22, y: -236 + 292 * rs, s: rs, pal: o.pal, look: o.look ?? 3, pose: o.pose || 'rest', eyes: o.eyes })}</g>`;
    const cloth = o.cloth || '#8a1a2a', legs = (o.pal && o.pal.legs) || '#f6f0e0';
    const saddle = `<path d="M-90,-254 Q-30,-274 44,-250 L62,-160 Q-20,-142 -108,-162Z" fill="${cloth}" ${st(4)}/><path d="M-106,-176 Q-20,-156 60,-174" fill="none" stroke="#e8bc50" stroke-width="10"/>`;
    const leg = `<path d="M-34,-244 Q14,-232 22,-204 L8,-112" fill="none" stroke="${OL}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M-34,-244 Q14,-232 22,-204 L8,-112" fill="none" stroke="${legs}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2,-114 Q16,-122 34,-102 L2,-96Z" fill="#8a2a1a" ${st(3)}/>`;
    return `<g id="${id}"><g transform="translate(${r1(x)},${r1(y)}) scale(${o.flip ? -s : s},${s})">${h.far}${h.body}${rider}${saddle}${leg}${h.near}</g></g>`;
  }
  // a band of river drawn IN FRONT of a rank of riders: its wavy top is the waterline over the horses' legs
  function water(id, wl, bottom, col = '#3f7694', foam = '#dff0f6') {
    let d = 'M-320,' + wl; for (let x = -320; x < 1400; x += 120) d += ' q30,-17 60,0 q30,17 60,0';
    let rip = ''; for (let i = 0; i < 16; i++) { const x = r1(rr(-250, 1300)), y = r1(rr(wl + 22, Math.max(wl + 30, bottom - 8))); rip += `<path d="M${x},${y} q18,-9 36,0 q18,9 36,0" fill="none" stroke="${foam}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>`; }
    return `<g id="${id}"><path d="${d} L1420,${bottom} L-320,${bottom}Z" fill="${col}"/><path d="${d}" fill="none" stroke="${foam}" stroke-width="7" opacity="0.85"/>${rip}</g>`;
  }

  // ---------------- crowds ----------------
  // rows back-to-front: each row = [y, s, n, x0, dx]; returns one <g id="pfx-rK"> per row so a scene can march them separately.
  // o.mounted draws horse riders; o.alt = palette patches used every third figure; o.banner adds standards to a row
  function army(pfx, rows, o = {}) {
    return rows.map(([y, s, n, x0, dx], k) => {
      let g = `<g id="${pfx}-r${k}"><g id="${pfx}-b${k}">`;
      for (let i = 0; i < n; i++) {
        const x = r1(x0 + i * dx + rr(-0.18, 0.18) * Math.abs(dx)), yy = r1(y + rr(-9, 9));
        const p = i % 3 === 1 && (o.pal || 'nihang') === 'nihang' ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' }
          : i % 3 === 2 && o.pal === 'afghan' ? { turban: '#e8e0d0', turbanD: '#bcb09a', robe: '#6a4a30' } : undefined;
        const item = o.item === undefined ? (i % 2 ? 'spear' : 'sword') : o.item;
        const pose = o.pose || (item === 'sword' && i % 4 === 0 ? 'swordUp' : 'rest');
        if (o.mounted) g += mounted(null, x, yy, s, { pal: o.pal || 'nihang', flip: o.flip, item, eyes: o.eyes, pose: o.pose || (i % 4 === 0 ? 'swordUp' : 'reins'), coat: ['#6b4226', '#3a2a22', '#8a6a4a', '#d8cfc0'][(i * 7 + k) % 4], p });
        else g += person(null, { x, y: yy, s, pal: o.pal || 'nihang', item, pose, eyes: o.eyes, flip: o.flip, p });
      }
      return g + '</g></g>';
    }).join('');
  }
  // a far column or host as small silhouettes (dozens of heads, cheap to draw): turbans and spear tips
  function throng(x0, x1, y, rows, step, col, tip = '#c9ccd6') {
    let g = '';
    for (let r = 0; r < rows; r++) {
      for (let x = x0 + (r % 2) * step * 0.5; x < x1; x += step) {
        const xx = r1(x + rr(-5, 5)), yy = r1(y + r * 26 + rr(-5, 5));
        g += `<path d="M${xx - 13},${yy + 34} Q${xx - 13},${yy + 4} ${xx},${yy + 2} Q${xx + 13},${yy + 4} ${xx + 13},${yy + 34}Z M${xx - 9},${yy} a9,11 0 1 1 18,0 a9,9 0 1 1 -18,0Z" fill="${col}"/>`;
        if (rr(0, 1) > 0.55) g += `<path d="M${xx + 12},${yy + 22} L${xx + 17},${yy - 44}" stroke="${col}" stroke-width="3"/><path d="M${xx + 17},${yy - 58} l5,14 l-9,1Z" fill="${tip}"/>`;
      }
    }
    return `<g>${g}</g>`;
  }

  // ---------------- the cannon ----------------
  function wheel(x, y, R, rim = '#5a3a1e') {
    const sp = [...Array(10)].map((_, i) => { const a = (i * Math.PI) / 5; return `M${x},${y} L${r1(x + Math.cos(a) * (R - 9))},${r1(y + Math.sin(a) * (R - 9))}`; }).join(' ');
    return `<path d="${sp}" stroke="${OL}" stroke-width="13"/><path d="${sp}" stroke="#a8763e" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${OL}" stroke-width="24"/><circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${rim}" stroke-width="16"/><circle cx="${x}" cy="${y}" r="${R + 8}" fill="none" stroke="#3a3a42" stroke-width="5"/><circle cx="${x}" cy="${y}" r="17" fill="#c9962a" ${st(4)}/><circle cx="${x}" cy="${y}" r="5" fill="${OL}"/>`;
  }
  // facing right, wheels on y=0. barrel group "<id>-br" (slide it for recoil); the muzzle is at (250,-176) at scale 1
  function cannon(id, x, y, s, flip, bronze) {
    const m = bronze ? ['#b8863a', '#e8c070', '#7a5420'] : ['#454650', '#8a8c9a', '#26262e'];
    return `<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -s : s},${s})">${wheel(38, -96, 82, '#4a2e16')}
      <path d="M-262,-6 L-246,-30 L-40,-130 L76,-134 L84,-86 L-30,-70 L-222,2Z" fill="#7a4e28" class="ol"/><path d="M-230,-14 L-36,-102 L70,-108" fill="none" stroke="#4a2e16" stroke-width="7"/>
      <g id="${id}-br"><g transform="translate(20,-132) rotate(-11)">
        <circle cx="-122" cy="0" r="16" fill="${m[0]}" ${st(4)}/><path d="M-106,-44 Q-122,0 -106,44 L40,38 L206,27 L206,-27 L40,-38Z" fill="${m[0]}" class="ol"/>
        <path d="M-96,-27 L204,-17" stroke="${m[1]}" stroke-width="10" stroke-linecap="round"/><path d="M-100,31 L200,19" stroke="${m[2]}" stroke-width="12" stroke-linecap="round"/>
        ${[[-84, 46], [-20, 42], [62, 36], [140, 31]].map(([bx, h]) => `<rect x="${bx}" y="${-h}" width="15" height="${2 * h}" rx="5" fill="${m[2]}" ${st(3)}/><path d="M${bx + 4},${-h + 6} L${bx + 4},${-h + 24}" stroke="${m[1]}" stroke-width="4"/>`).join('')}
        <path d="M202,-34 L236,-37 L236,37 L202,34Z" fill="${m[0]}" ${st(4)}/><ellipse cx="236" cy="0" rx="9" ry="22" fill="#0c0a0a"/>
        ${bronze ? `<g transform="translate(24,0) rotate(90) scale(0.27)">${khanda('#fff0c0')}</g>` : ''}
        <circle cx="-2" cy="4" r="15" fill="${m[2]}" ${st(3)}/></g></g>
      ${wheel(-12, -90, 90)}</g>`;
  }
  const balls = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${[[-44, -20], [0, -20], [44, -20], [-22, -56], [22, -56], [0, -92]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="23" fill="#3a3a44" ${st(3.5)}/><circle cx="${cx - 7}" cy="${cy - 8}" r="6" fill="#8a8c9a"/>`).join('')}</g>`;

  // ---------------- the fort ----------------
  // a brick curtain wall between two round bastions with an arched gate tower, ground line at y = 0, about 1240 wide x 520 high.
  // Group "<id>-ok" is the INTACT wall (one outline, no seam). "<id>-br" (hidden) is the same wall with a breach, the loose blocks
  // "<id>-ch0..8" and the rubble. A scene shows -br at the shot and tweens the blocks; nothing is split before that.
  function fort(id, x, y, s, o = {}) {
    const pat = `${id}-bk`, bx = o.bx ?? 190, base = o.base || '#bd8552', dark = o.dark || '#8a5a34';
    const merl = (x0, x1, yy, w = 34, h = 42, gap = 24) => { let g = ''; for (let mx = x0; mx + w <= x1 + 2; mx += w + gap) g += `<path d="M${mx},${yy} L${mx},${yy - h + 12} Q${mx + w / 2},${yy - h - 8} ${mx + w},${yy - h + 12} L${mx + w},${yy}Z" fill="url(#${pat})" ${st(4)}/>`; return g; };
    const slits = (x0, x1, yy, step) => { let g = ''; for (let mx = x0; mx <= x1; mx += step) g += `<path d="M${mx},${yy} l0,-24 q6,-10 12,0 l0,24Z" fill="#2a160c"/>`; return g; };
    const corn = (x0, x1, yy) => `<rect x="${x0 - 8}" y="${yy}" width="${x1 - x0 + 16}" height="20" fill="#d8a870" ${st(3.5)}/><path d="M${x0},${yy + 30} L${x1},${yy + 30}" stroke="${dark}" stroke-width="8" stroke-dasharray="12 12"/>`;
    const tower = (cx, w, h) => `<g><path d="M${cx - w / 2 - 22},0 L${cx - w / 2},${-h} L${cx + w / 2},${-h} L${cx + w / 2 + 22},0Z" fill="url(#${pat})" class="ol"/>
      <path d="M${cx - w / 2 - 22},0 L${cx - w / 2},${-h} L${cx - w / 6},${-h} L${cx - w / 5},0Z" fill="#fff0d0" opacity="0.13"/><path d="M${cx + w / 2 + 22},0 L${cx + w / 2},${-h} L${cx + w / 8},${-h} L${cx + w / 7},0Z" fill="#2a1206" opacity="0.28"/>
      ${corn(cx - w / 2, cx + w / 2, -h - 4)}${merl(cx - w / 2 + 2, cx + w / 2 - 2, -h - 2, 30, 40, 19)}${slits(cx - 38, cx + 28, -h + 120, 60)}${slits(cx - 8, cx - 8, -h + 220, 60)}</g>`;
    const gate = (cx) => `<g><rect x="${cx - 128}" y="-420" width="256" height="420" fill="url(#${pat})" class="ol"/>${corn(cx - 128, cx + 128, -424)}${merl(cx - 126, cx + 126, -422, 34, 42, 20)}
      <path d="M${cx - 92},0 L${cx - 92},-196 Q${cx},-330 ${cx + 92},-196 L${cx + 92},0Z" fill="#d8a870" ${st(4)}/><path d="M${cx - 66},0 L${cx - 66},-184 Q${cx},-286 ${cx + 66},-184 L${cx + 66},0Z" fill="#4a2a14" ${st(4)}/>
      <path d="M${cx},0 L${cx},-234 M${cx - 44},0 L${cx - 44},-208 M${cx - 22},0 L${cx - 22},-228 M${cx + 22},0 L${cx + 22},-228 M${cx + 44},0 L${cx + 44},-208" stroke="#2a160a" stroke-width="4"/>
      <path d="M${cx - 64},-60 L${cx + 64},-60 M${cx - 64},-140 L${cx + 64},-140" stroke="#26262e" stroke-width="11"/>${[-52, -33, -11, 11, 33, 52].map((d) => `<circle cx="${cx + d}" cy="-60" r="4" fill="#c9ccd6"/><circle cx="${cx + d}" cy="-140" r="4" fill="#c9ccd6"/>`).join('')}
      ${slits(cx - 80, cx + 70, -352, 70)}</g>`;
    const wallBody = (d) => `<path d="${d}" fill="url(#${pat})" class="ol"/>`;
    const L = -480, R = 480, top = -300;
    const intact = `${wallBody(`M${L},0 L${L},${top} L${R},${top} L${R},0Z`)}${corn(L, R, top - 4)}${merl(L + 6, R - 6, top - 2)}${slits(L + 50, R - 60, -190, 104)}
      <rect x="${L}" y="-46" width="${R - L}" height="46" fill="${dark}" opacity="0.55"/>`;
    // the breach: a jagged V between bx-105 and bx+105
    const edgeL = [[bx - 118, top], [bx - 86, -262], [bx - 96, -214], [bx - 52, -176], [bx - 62, -118], [bx - 30, -72]];
    const edgeR = [[bx + 30, -62], [bx + 60, -108], [bx + 48, -168], [bx + 92, -210], [bx + 80, -258], [bx + 122, top]];
    const pts = (a) => a.map((p) => 'L' + p.join(',')).join(' ');
    const broken = `${wallBody(`M${L},0 L${L},${top} ${pts(edgeL)} ${pts(edgeR)} L${R},${top} L${R},0Z`)}${corn(L, bx - 124, top - 4)}${corn(bx + 128, R, top - 4)}
      ${merl(L + 6, bx - 130, top - 2)}${merl(bx + 136, R - 6, top - 2)}${slits(L + 50, bx - 190, -190, 104)}${slits(bx + 140, R - 60, -190, 104)}
      <rect x="${L}" y="-46" width="${R - L}" height="46" fill="${dark}" opacity="0.55"/>
      <path d="M${edgeL[0]} ${pts(edgeL.slice(1))} M${edgeR[0]} ${pts(edgeR.slice(1))}" fill="none" stroke="#f0c48a" stroke-width="7" opacity="0.7"/>`;
    const chunk = [[-66, -272, 64, 52], [4, -280, 70, 44], [66, -262, 46, 54], [-48, -214, 78, 56], [34, -216, 62, 60], [-22, -158, 66, 58], [30, -150, 44, 52], [-6, -102, 56, 46], [-4, -250, 44, 40]]
      .map(([dx, cy, w, h], i) => `<g transform="translate(${bx + dx},${cy})"><g id="${id}-ch${i}" transform="translate(0,0) rotate(0)"><path d="M${-w / 2},${-h / 2 + 6} L${w / 2 - 8},${-h / 2} L${w / 2},${h / 2 - 8} L${-w / 2 + 10},${h / 2}Z" fill="url(#${pat})" ${st(4)}/></g></g>`).join('');
    let rub = '';
    for (let i = 0; i < 34; i++) { const cx = bx + rr(-170, 170), cy = rr(-8, 12) - Math.max(0, 92 - Math.abs(cx - bx) * 0.6) * rr(0.1, 1), w = rr(22, 54); rub += `<path d="M${r1(cx - w / 2)},${r1(cy)} L${r1(cx - w / 4)},${r1(cy - w * 0.55)} L${r1(cx + w / 2)},${r1(cy - w * 0.3)} L${r1(cx + w / 3)},${r1(cy + w * 0.2)}Z" fill="${['#bd8552', '#a06c42', '#d09a66'][i % 3]}" ${st(3)}/>`; }
    return `<defs><pattern id="${pat}" width="72" height="36" patternUnits="userSpaceOnUse"><rect width="72" height="36" fill="${base}"/><rect x="2" y="2" width="32" height="14" fill="#c8905c"/><rect x="38" y="20" width="30" height="14" fill="#b07848"/><path d="M0,18 L72,18 M0,36 L72,36 M18,0 L18,18 M54,18 L54,36" stroke="${dark}" stroke-width="2.5"/></pattern></defs>
      <g transform="translate(${r1(x)},${r1(y)}) scale(${s})"><ellipse cy="14" rx="690" ry="42" fill="#3a2010" opacity="0.3"/>
      ${o.keep === false ? '' : `<g opacity="1">${tower(-300, 96, 440)}<path d="M120,-300 L120,-452 L330,-452 L330,-300Z" fill="url(#${pat})" class="ol"/>${corn(120, 330, -456)}${merl(124, 326, -454, 30, 36, 20)}<path d="M180,-452 Q184,-548 225,-566 Q266,-548 270,-452Z" fill="#d8a870" class="ol"/><path d="M225,-566 L225,-606" stroke="${OL}" stroke-width="7"/></g>`}
      <g id="${id}-ok">${intact}</g><g id="${id}-br" opacity="0">${broken}${chunk}<g id="${id}-rub" opacity="0">${rub}</g></g>
      ${o.gate === false ? '' : gate(o.gx ?? -190)}${tower(-540, 168, 392)}${tower(540, 168, 392)}</g>`;
  }
  // v9: a stone hill fort drawn in depth (seen from slightly above): back wall and small back bastions, side walls, courtyard, a keep
  // with a chhatri, a front wall with merlons and an arched iron-studded gate, round corner bastions. Front base at y = 0, about 880 x 600.
  function hillFort(id, x, y, s) {
    const pat = `${id}-st`;
    const merl = (x0, x1, yy, w, h, gap) => { let g = ''; const n = Math.floor((x1 - x0 + gap) / (w + gap)), off = (x1 - x0 - (n * (w + gap) - gap)) / 2; for (let i = 0; i < n; i++) { const mx = r1(x0 + off + i * (w + gap)); g += `<path d="M${mx},${yy} L${mx},${yy - h + 10} Q${r1(mx + w / 2)},${yy - h - 8} ${r1(mx + w)},${yy - h + 10} L${r1(mx + w)},${yy}Z" fill="url(#${pat})" ${st(3.5)}/>`; } return g; };
    const slit = (sx, sy, k = 1) => `<path d="M${sx - 6 * k},${sy} l0,${-22 * k} q${6 * k},${-11 * k} ${12 * k},0 l0,${22 * k}Z" fill="#241208"/>`;
    const band = (x0, x1, yy) => `<rect x="${x0}" y="${yy}" width="${x1 - x0}" height="14" fill="#e0b883" ${st(3)}/>`;
    const tower = (cx, base, w, h) => { const t = base - h, rw = w / 2, bw = rw + w * 0.1, ry = w * 0.15; let m = '';
      for (const a of [168, 140, 112, 90, 68, 40, 12]) { const mx = cx + Math.cos((a * Math.PI) / 180) * rw * 0.94, my = t + Math.sin((a * Math.PI) / 180) * ry, mw = r1(w * 0.12 * (0.45 + 0.55 * Math.sin((a * Math.PI) / 180))), mh = r1(w * 0.2); m += `<path d="M${r1(mx - mw / 2)},${r1(my)} L${r1(mx - mw / 2)},${r1(my - mh + 6)} Q${r1(mx)},${r1(my - mh - 6)} ${r1(mx + mw / 2)},${r1(my - mh + 6)} L${r1(mx + mw / 2)},${r1(my)}Z" fill="url(#${pat})" ${st(3)}/>`; }
      return `<g><path d="M${cx - bw},${base} L${cx - rw},${t} A${rw},${ry} 0 0 0 ${cx + rw},${t} L${cx + bw},${base} A${bw},${ry} 0 0 1 ${cx - bw},${base}Z" fill="url(#${pat})" class="ol"/><path d="M${cx - bw},${base} L${cx - rw},${t} L${cx - rw * 0.45},${t + ry * 0.9} L${cx - bw * 0.45},${base + ry * 0.9}Z" fill="#fff0d0" opacity="0.17"/><path d="M${cx + bw},${base} L${cx + rw},${t} L${cx + rw * 0.35},${t + ry * 0.95} L${cx + bw * 0.35},${base + ry * 0.95}Z" fill="#241004" opacity="0.33"/>
        <path d="M${cx - rw - 4},${t + 26} A${rw + 4},${ry} 0 0 0 ${cx + rw + 4},${t + 26}" fill="none" stroke="#e0b883" stroke-width="12"/><ellipse cx="${cx}" cy="${t}" rx="${rw}" ry="${ry}" fill="#7a5a3c" ${st(3.5)}/>${m}${slit(cx - w * 0.2, t + h * 0.45, w / 140)}${slit(cx + w * 0.2, t + h * 0.45, w / 140)}${slit(cx, t + h * 0.72, w / 140)}</g>`; };
    const studs = [-44, -26, -8, 8, 26, 44].map((dx) => [-34, -62, -90, -118].map((dy) => `<circle cx="${dx}" cy="${dy}" r="4.5" fill="#d4d8e2" ${st(1.5)}/>`).join('')).join('');
    const gate = `<path d="M-108,0 L-108,-150 Q-100,-224 0,-238 Q100,-224 108,-150 L108,0Z" fill="#e0b883" class="ol"/><path d="M-84,0 L-84,-134 Q-70,-196 0,-208 Q70,-196 84,-134 L84,0Z" fill="#7a5a3c" ${st(3)}/>
      <path d="M-62,0 L-62,-122 Q-50,-168 0,-180 Q50,-168 62,-122 L62,0Z" fill="#5a3416" class="ol"/><path d="M0,0 L0,-180 M-32,0 L-32,-162 M32,0 L32,-162" stroke="#2a1608" stroke-width="5"/><path d="M-60,-48 L60,-48 M-60,-104 L60,-104" stroke="#2c2c36" stroke-width="12"/>${studs}
      <circle cx="-14" cy="-76" r="9" fill="none" stroke="#d4d8e2" stroke-width="4"/><circle cx="14" cy="-76" r="9" fill="none" stroke="#d4d8e2" stroke-width="4"/>`;
    const keep = `<path d="M-112,-228 L-104,-452 L104,-452 L112,-228Z" fill="url(#${pat})" class="ol"/><path d="M30,-228 L28,-452 L104,-452 L112,-228Z" fill="#241004" opacity="0.28"/>${band(-114, 114, -460)}${merl(-108, 108, -460, 26, 34, 16)}
      ${[-62, 0, 62].map((k) => `<path d="M${k - 16},-330 L${k - 16},-372 Q${k},-398 ${k + 16},-372 L${k + 16},-330Z" fill="#241208" ${st(3)}/>`).join('')}
      <rect x="-48" y="-536" width="96" height="14" fill="#e0b883" ${st(3)}/><path d="M-40,-492 L-40,-524 M0,-492 L0,-524 M40,-492 L40,-524" stroke="#e0b883" stroke-width="11"/><path d="M-44,-536 Q-40,-592 0,-604 Q40,-592 44,-536Z" fill="#d9a870" class="ol"/><path d="M0,-604 L0,-626" stroke="${OL}" stroke-width="6"/>`;
    return `<defs><pattern id="${pat}" width="88" height="48" patternUnits="userSpaceOnUse"><rect width="88" height="48" fill="#6e4c2e"/><rect x="2" y="2" width="40" height="20" rx="4" fill="#c29262"/><rect x="45" y="2" width="41" height="20" rx="4" fill="#b2825a"/><rect x="-20" y="26" width="40" height="20" rx="4" fill="#a9794c"/><rect x="23" y="26" width="40" height="20" rx="4" fill="#bd8e5e"/><rect x="66" y="26" width="40" height="20" rx="4" fill="#a9794c"/></pattern></defs>
      <g transform="translate(${r1(x)},${r1(y)}) scale(${s})"><path d="M-520,60 Q-420,-30 -300,-10 L300,-10 Q430,-30 530,60Z" fill="#8a6a46" class="ol"/><ellipse cy="26" rx="500" ry="34" fill="#2a1608" opacity="0.3"/>
      <path d="M-262,-190 L-262,-336 L262,-336 L262,-190Z" fill="url(#${pat})" class="ol"/>${band(-262, 262, -346)}${merl(-224, 224, -346, 30, 36, 20)}${[-170, -70, 70, 170].map((k) => slit(k, -276, 0.8)).join('')}
      ${tower(-268, -176, 100, 220)}${tower(268, -176, 100, 220)}
      <path d="M-262,-296 L262,-296 L338,-218 L-338,-218Z" fill="#8f6d48" ${st(3)}/>${keep}
      <path d="M-352,0 L-342,-226 L-270,-340 L-262,-184Z" fill="url(#${pat})" class="ol"/><path d="M352,0 L342,-226 L270,-340 L262,-184Z" fill="url(#${pat})" class="ol"/><path d="M352,0 L342,-226 L270,-340 L262,-184Z" fill="#241004" opacity="0.26"/>
      <path d="M-340,0 L-340,-220 L340,-220 L340,0Z" fill="url(#${pat})" class="ol"/>${band(-340, 340, -232)}${merl(-290, 290, -232, 36, 46, 22)}${[-222, -160, 160, 222].map((k) => slit(k, -118)).join('')}<rect x="-340" y="-34" width="680" height="34" fill="#4a2e18" opacity="0.5"/>
      ${gate}${tower(-352, 6, 158, 292)}${tower(352, 6, 158, 292)}</g>`;
  }
  // timeline: the wall breaks at time t (fall of the loose blocks, then the rubble)
  function fortBreak(c, id, t) {
    c.j(`tl.set("#${id}-ok",{opacity:0},${r2(t)});tl.set("#${id}-br",{opacity:1},${r2(t)});`);
    const fall = [[-150, 230, -80], [-20, 262, 40], [150, 220, 95], [-120, 170, -55], [96, 188, 70], [-80, 120, -35], [130, 112, 48], [-30, 74, 22], [40, 232, -120]];
    fall.forEach(([dx, dy, a], i) => { c.at(`#${id}-ch${i}`, t + 0.03 * (i % 4), 0.5 + (i % 3) * 0.14, 'translate(0,0) rotate(0)', `translate(${dx},${dy}) rotate(${a})`, 'power2.in'); });
    c.fi(`#${id}-rub`, t + 0.35, 0.35);
  }

  // ---------------- Harmandir Sahib ----------------
  // proportions after the public-domain 19th-century watercolour on Wikimedia Commons: platform on the sarovar, white inlaid
  // marble lower storey, gilded upper storey full of jharokha bays, a deep eave, a parapet of small gold cupolas, four corner
  // kiosks, and the top pavilion under the broad fluted dome. The gilding is a gold clone revealed by rect #<pfx>-gc (bottom-up).
  // base (water line) at y = 0, about 720 wide and 810 high.
  function harmandir(pfx, x, y, s) {
    const cup = (cx, cy, w, c0, c1) => `<path d="M${cx - w / 2},${cy} C${cx - w * 0.72},${cy - w * 0.62} ${cx - w * 0.2},${cy - w * 0.72} ${cx},${cy - w} C${cx + w * 0.2},${cy - w * 0.72} ${cx + w * 0.72},${cy - w * 0.62} ${cx + w / 2},${cy}Z" fill="${c0}" ${st(2.5)}/><path d="M${cx},${cy - w} l0,${-w * 0.3}" stroke="${c1}" stroke-width="4" stroke-linecap="round"/>`;
    const kiosk = (cx, cy, w, G) => `<rect x="${cx - w / 2 - 5}" y="${cy - 8}" width="${w + 10}" height="10" fill="${G.b}" ${st(2.5)}/><rect x="${cx - w / 2}" y="${cy - 52}" width="${w}" height="44" fill="${G.a}" ${st(2.5)}/>
      <path d="M${cx - w / 2 + 6},${cy - 10} L${cx - w / 2 + 6},${cy - 34} Q${cx - w / 4},${cy - 52} ${cx - 3},${cy - 34} L${cx - 3},${cy - 10}Z M${cx + 3},${cy - 10} L${cx + 3},${cy - 34} Q${cx + w / 4},${cy - 52} ${cx + w / 2 - 6},${cy - 34} L${cx + w / 2 - 6},${cy - 10}Z" fill="${G.d}"/>
      <path d="M${cx - w / 2 - 10},${cy - 50} L${cx + w / 2 + 10},${cy - 50} L${cx + w / 2},${cy - 60} L${cx - w / 2},${cy - 60}Z" fill="${G.b}" ${st(2.5)}/>${cup(cx, cy - 60, w * 0.96, G.c, G.b)}`;
    const upper = (G) => {
      let g = `<rect x="-262" y="-318" width="524" height="184" fill="${G.a}" ${st(4)}/><path d="M-262,-226 L262,-226" stroke="${G.b}" stroke-width="7"/>`;
      for (let i = 0; i < 9; i++) { const cx = -232 + i * 58; g += `<rect x="${cx - 22}" y="-308" width="44" height="70" fill="none" stroke="${G.b}" stroke-width="3"/><path d="M${cx - 13},-240 L${cx - 13},-274 Q${cx},-298 ${cx + 13},-274 L${cx + 13},-240Z" fill="${G.d}"/>`; }
      for (const cx of [-190, -66, 66, 190]) g += `<rect x="${cx - 36}" y="-200" width="72" height="52" fill="${G.c}" ${st(3)}/><path d="M${cx - 24},-150 L${cx - 24},-178 Q${cx - 12},-196 ${cx - 2},-178 L${cx - 2},-150Z M${cx + 2},-150 L${cx + 2},-178 Q${cx + 12},-196 ${cx + 24},-178 L${cx + 24},-150Z" fill="${G.d}"/><path d="M${cx - 46},-200 Q${cx},-236 ${cx + 46},-200Z" fill="${G.b}" ${st(3)}/><path d="M${cx - 40},-146 L${cx - 28},-130 L${cx + 28},-130 L${cx + 40},-146Z" fill="${G.b}" ${st(3)}/>`;
      for (const cx of [-250, -128, 0, 128, 250]) g += `<path d="M${cx},-316 L${cx},-136" stroke="${G.b}" stroke-width="6"/>`;
      g += `<rect x="-270" y="-136" width="540" height="12" fill="${G.b}" ${st(3)}/>`;
      // eave, frieze and parapet
      g += `<path d="M-292,-318 L292,-318 L274,-342 L-274,-342Z" fill="${G.b}" ${st(4)}/><rect x="-268" y="-376" width="536" height="34" fill="${G.a}" ${st(3.5)}/>`;
      for (let i = 0; i < 27; i++) { const cx = -250 + i * 19.2; g += `<path d="M${cx - 6},-346 L${cx - 6},-364 Q${cx},-376 ${cx + 6},-364 L${cx + 6},-346Z" fill="${G.d}" opacity="0.7"/>`; }
      for (let i = 0; i < 19; i++) g += cup(-234 + i * 26, -376, 20, G.c, G.b);
      // top pavilion
      g += `<rect x="-132" y="-474" width="264" height="98" fill="${G.a}" ${st(4)}/>`;
      for (let i = 0; i < 5; i++) { const cx = -100 + i * 50; g += `<path d="M${cx - 17},-384 L${cx - 17},-434 Q${cx},-466 ${cx + 17},-434 L${cx + 17},-384Z" fill="${G.d}" ${st(2.5)}/>`; }
      g += `<path d="M-156,-474 L156,-474 L138,-494 L-138,-494Z" fill="${G.b}" ${st(3.5)}/>`;
      for (let i = 0; i < 11; i++) g += cup(-125 + i * 25, -494, 20, G.c, G.b);
      // the great dome: drum, petal skirt, ribbed lotus, inverted lotus, kalash
      g += `<rect x="-108" y="-530" width="216" height="36" fill="${G.a}" ${st(3.5)}/>
        <path d="M-122,-528 C-150,-620 -86,-672 -34,-690 L34,-690 C86,-672 150,-620 122,-528Z" fill="${G.c}" ${st(4.5)}/>
        <path d="M-92,-530 C-112,-608 -64,-662 -22,-690 M-56,-530 C-68,-604 -40,-660 -12,-690 M-18,-530 C-22,-608 -12,-664 -4,-690 M18,-530 C22,-608 12,-664 4,-690 M56,-530 C68,-604 40,-660 12,-690 M92,-530 C112,-608 64,-662 22,-690" fill="none" stroke="${G.b}" stroke-width="5"/>
        <path d="M-124,-526 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0 q15,-30 31,0Z" fill="${G.b}" ${st(2.5)}/>
        <path d="M-52,-688 Q-30,-714 0,-712 Q30,-714 52,-688Z" fill="${G.b}" ${st(3.5)}/>${cup(0, -708, 46, G.c, G.b)}
        <path d="M0,-752 L0,-808" stroke="${OL}" stroke-width="11"/><path d="M0,-752 L0,-808" stroke="${G.c}" stroke-width="6"/><circle cy="-768" r="11" fill="${G.c}" ${st(2.5)}/><circle cy="-790" r="7" fill="${G.c}" ${st(2)}/>
        <path d="M0,-808 L0,-828" stroke="${OL}" stroke-width="7"/><path d="M0,-828 L124,-784 L0,-740Z" fill="#f0902a" ${st(3)}/>
        <g transform="translate(38,-784) scale(0.5)">${khanda('#1f2f6b')}</g>`;
      // corner kiosks
      g += kiosk(-236, -376, 68, G) + kiosk(236, -376, 68, G) + kiosk(-150, -494, 44, G) + kiosk(150, -494, 44, G);
      return g;
    };
    const white = { a: '#f2ece0', b: '#cfc3a8', c: '#e9e1cf', d: '#8a7a60' };
    const gold = { a: '#e8b440', b: '#b07a1c', c: '#f6cc58', d: '#6a420c' };
    let low = `<rect x="-290" y="-134" width="580" height="98" fill="#f8f4ea" ${st(4)}/>`;
    for (let i = 0; i < 10; i++) { const cx = -261 + i * 58; if (Math.abs(cx) < 80) continue; low += `<rect x="${cx - 23}" y="-122" width="46" height="74" fill="#f1e9d8" stroke="#c8b890" stroke-width="3"/><path d="M${cx},-62 q-14,-14 0,-26 q14,12 0,26 M${cx},-62 L${cx},-52 M${cx - 10},-98 q10,-10 20,0" fill="none" stroke="#b8604a" stroke-width="3"/><circle cx="${cx}" cy="-102" r="4" fill="#4a7a4a"/>`; }
    low += `<path d="M-66,-36 L-66,-100 Q0,-150 66,-100 L66,-36Z" fill="#7a4a1c" ${st(4)}/><path d="M0,-36 L0,-124" stroke="#e8b440" stroke-width="5"/><path d="M-80,-116 L80,-116 L66,-94 Q44,-104 22,-94 Q0,-104 -22,-94 Q-44,-104 -66,-94Z" fill="#a8202c" ${st(3)}/>`;
    let plat = `<path d="M-352,0 L-340,-36 L340,-36 L352,0Z" fill="#efe8d8" ${st(4)}/><path d="M-346,-18 L346,-18" stroke="#c8bc9e" stroke-width="3"/><path d="M-338,-44 L338,-44" stroke="#f8f4ea" stroke-width="5"/><path d="M-338,-40 L338,-40" stroke="#b8ac8e" stroke-width="9" stroke-dasharray="4 14"/>`;
    for (const cx of [-326, -214, -104, 104, 214, 326]) plat += `<rect x="${cx - 6}" y="-92" width="12" height="58" fill="#f8f4ea" ${st(2.5)}/><rect x="${cx - 12}" y="-104" width="24" height="16" fill="#ffd36a" ${st(2.5)}/>${cup(cx, -104, 24, '#f6cc58', '#b07a1c')}`;
    return `<g transform="translate(${r1(x)},${r1(y)}) scale(${s})">
      <clipPath id="${pfx}-gcp"><rect id="${pfx}-gc" x="-300" y="-300" width="600" height="0"/></clipPath>
      ${upper(white)}<g id="${pfx}-gold" clip-path="url(#${pfx}-gcp)">${upper(gold)}</g>${low}${plat}</g>`;
  }
  // the buildings round the sarovar: white bungas with arcades, domes, trees; ground line at y
  function bungas(y, o = {}) {
    let g = '';
    for (let x = -80, i = 0; x < 1180; i++) {
      const w = rr(100, 190), h = rr(90, 190) * (o.k || 1), c = ['#e8e0d0', '#d8ccb8', '#f0e8da'][i % 3];
      g += `<rect x="${r1(x)}" y="${r1(y - h)}" width="${r1(w)}" height="${r1(h)}" fill="${c}" ${st(3)}/>`;
      for (let rw = 0; rw < Math.floor(h / 62); rw++) for (let k = 0; k < Math.floor(w / 42); k++) g += `<path d="M${r1(x + 14 + k * 42)},${r1(y - 18 - rw * 58)} l0,-22 q9,-14 18,0 l0,22Z" fill="#8a7660"/>`;
      g += `<rect x="${r1(x - 5)}" y="${r1(y - h - 10)}" width="${r1(w + 10)}" height="10" fill="#c8b898" ${st(2.5)}/>`;
      if (i % 3 === 1) g += `<path d="M${r1(x + w / 2 - 28)},${r1(y - h - 10)} q-8,-44 28,-54 q36,10 28,54Z" fill="${i % 2 ? '#e8c060' : '#f4eee2'}" ${st(3)}/><path d="M${r1(x + w / 2)},${r1(y - h - 64)} l0,-18" stroke="${OL}" stroke-width="4"/>`;
      if (i % 4 === 2) g += `<circle cx="${r1(x + w + 14)}" cy="${r1(y - 46)}" r="38" fill="#5f7a44" ${st(3)}/><circle cx="${r1(x + w - 8)}" cy="${r1(y - 28)}" r="28" fill="#4f6a38"/>`;
      x += w + rr(-6, 16);
    }
    return `<g>${g}</g>`;
  }

  // ---------------- scenery ----------------
  const cypress = (x, y, s = 1, c = '#3f5a38') => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 L0,-30" stroke="#4a2e16" stroke-width="10"/><path d="M0,-210 Q38,-150 30,-70 Q24,-24 0,-22 Q-24,-24 -30,-70 Q-38,-150 0,-210Z" fill="${c}" ${st(3.5)}/></g>`;
  const palm = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 Q-14,-110 8,-220" fill="none" stroke="#6a4a2a" stroke-width="15"/>${[-160, -125, -90, -55, -20].map((a) => `<path transform="translate(8,-220) rotate(${a + 90})" d="M0,0 Q26,-76 96,-52 Q48,-44 0,0Z" fill="#5f7a34" ${st(2.5)}/>`).join('')}</g>`;
  const mountains = (y, h, col, snow) => { let g = '', x = -200; while (x < 1300) { const w = rr(240, 420), ph = rr(h * 0.5, h); g += `<path d="M${r1(x)},${y} L${r1(x + w * 0.42)},${r1(y - ph)} L${r1(x + w * 0.52)},${r1(y - ph * 0.86)} L${r1(x + w * 0.62)},${r1(y - ph * 0.93)} L${r1(x + w)},${y}Z" fill="${col}"/>`; if (snow) g += `<path d="M${r1(x + w * 0.42)},${r1(y - ph)} l${r1(w * 0.1)},${r1(ph * 0.14)} l${r1(-w * 0.05)},${r1(ph * 0.03)} l${r1(-w * 0.06)},${r1(-ph * 0.04)} l${r1(-w * 0.07)},${r1(ph * 0.1)}Z" fill="${snow}"/>`; x += w * rr(0.55, 0.8); } return `<g>${g}<rect x="-300" y="${y - 2}" width="1700" height="40" fill="${col}"/></g>`; };
  // a ground plane with receding furrows, stones and grass tufts so no field is ever flat colour
  function field(y, c0, c1, o = {}) {
    let g = `<path d="M-300,${y} Q270,${y - 18} 540,${y} T1380,${y} L1380,2400 L-300,2400Z" fill="${c0}"/>`;
    for (let i = 0; i < 6; i++) { const yy = y + 36 + i * i * 22 + i * 20; if (yy > 1960) break; g += `<path d="M-200,${r1(yy)} Q300,${r1(yy - rr(10, 46))} 620,${r1(yy + rr(-16, 16))} T1300,${r1(yy - rr(0, 30))}" fill="none" stroke="${c1}" stroke-width="${6 + i * 3}" stroke-linecap="round" opacity="0.55"/>`; }
    for (let i = 0; i < (o.n ?? 46); i++) { const yy = rr(y + 24, 1900), k = 0.4 + ((yy - y) / (1900 - y)) * 1.1, x = rr(-60, 1140); g += i % 3 ? `<path d="M${r1(x)},${r1(yy)} l${r1(-9 * k)},${r1(-20 * k)} M${r1(x)},${r1(yy)} l${r1(2 * k)},${r1(-26 * k)} M${r1(x)},${r1(yy)} l${r1(12 * k)},${r1(-17 * k)}" stroke="${o.tuft || c1}" stroke-width="${r1(3.5 * k)}" stroke-linecap="round"/>` : `<ellipse cx="${r1(x)}" cy="${r1(yy)}" rx="${r1(16 * k)}" ry="${r1(8 * k)}" fill="${c1}"/>`; }
    return `<g>${g}</g>`;
  }

  // ---------------- the map (Natural Earth 10m rivers, CC0) ----------------
  // box = [lon0, lon1, lat0, lat1] drawn into rect [x, y, w, h]; returns { svg, pt(lon,lat) }
  function map(pfx, file, box, rect, names) {
    const [lo0, lo1, la0, la1] = box, [x, y, w, h] = rect;
    const pt = (lon, lat) => [r1(x + ((lon - lo0) / (lo1 - lo0)) * w), r1(y + ((la1 - lat) / (la1 - la0)) * h)];
    const gj = JSON.parse(fs.readFileSync(file, 'utf8'));
    const inBox = ([lon, lat]) => lon > lo0 - 0.6 && lon < lo1 + 0.6 && lat > la0 - 0.6 && lat < la1 + 0.6;
    let rivers = '';
    for (const f of gj.features) {
      const nm = f.properties.name || '', want = names[nm];
      if (!want || !f.geometry) continue;
      const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const ln of lines) {
        const keep = ln.filter(inBox);
        if (keep.length < 2) continue;
        const d = 'M' + keep.map((p) => pt(...p).join(',')).join(' L');
        rivers += `<path d="${d}" fill="none" stroke="#7a5a30" stroke-width="${want + 7}" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/><path d="${d}" fill="none" stroke="#3d7ca0" stroke-width="${want}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#a8d4e4" stroke-width="${Math.max(2, want * 0.3)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`;
      }
    }
    if (!rivers) throw new Error('map: no rivers matched in ' + file);
    let relief = '';
    const peak = (cx, cy, k) => `<path d="M${r1(cx - 30 * k)},${r1(cy)} L${r1(cx)},${r1(cy - 42 * k)} L${r1(cx + 30 * k)},${r1(cy)}" fill="#cfae74" stroke="#7a5a30" stroke-width="3.5" stroke-linejoin="round"/><path d="M${r1(cx)},${r1(cy - 42 * k)} L${r1(cx + 8 * k)},${r1(cy - 12 * k)} L${r1(cx + 30 * k)},${r1(cy)}Z" fill="#a8844c" opacity="0.8"/>`;
    const spots = [];
    for (let i = 0; i < 90; i++) { const lon = rr(lo0 + 0.1, lo1 - 0.1), lat = rr(la0 + 0.1, la1 - 0.1); const north = lat - (33.2 + (lon - 71) * 0.28), west = (70.9 + (lat - 32) * 0.1) - lon; if (north > 0.25 || west > 0) spots.push([...pt(lon, lat), rr(0.6, 1.25)]); }
    spots.sort((a, b) => a[1] - b[1]); for (const [cx, cy, k] of spots) relief += peak(cx, cy, k);
    let grain = '';
    for (let i = 0; i < 150; i++) grain += `<circle cx="${r1(rr(x, x + w))}" cy="${r1(rr(y, y + h))}" r="${r1(rr(1.5, 5))}" fill="#8a6a3a" opacity="${r2(rr(0.07, 0.2))}"/>`;
    const rose = (cx, cy) => `<g transform="translate(${cx},${cy})"><circle r="56" fill="#efdcb0" stroke="#7a5a30" stroke-width="4"/><circle r="44" fill="none" stroke="#7a5a30" stroke-width="1.5" stroke-dasharray="3 6"/><path d="M0,-70 L12,-12 L70,0 L12,12 L0,70 L-12,12 L-70,0 L-12,-12Z" fill="#8a2a1a" stroke="${OL}" stroke-width="3"/><path d="M0,-70 L12,-12 L0,0Z M70,0 L12,12 L0,0Z M0,70 L-12,12 L0,0Z M-70,0 L-12,-12 L0,0Z" fill="#e8bc50"/><circle r="8" fill="#1f3a8a" stroke="${OL}" stroke-width="2"/></g>`;
    const frame = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#5a3a1a" stroke-width="12"/><rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="${h - 32}" fill="none" stroke="#8a6a3a" stroke-width="4"/>${[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="24" fill="#e8bc50" ${st(4)}/><circle cx="${cx}" cy="${cy}" r="8" fill="#8a2a1a"/>`).join('')}`;
    const svg = `<defs><radialGradient id="${pfx}-pg" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#f6e8c2"/><stop offset="0.7" stop-color="#e8d09a"/><stop offset="1" stop-color="#c8a468"/></radialGradient><clipPath id="${pfx}-cp"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>
      <rect x="${x - 14}" y="${y - 6}" width="${w + 28}" height="${h + 30}" fill="#000" opacity="0.3"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${pfx}-pg)"/>
      <g clip-path="url(#${pfx}-cp)">${grain}${relief}${rivers}</g>${rose(x + 104, y + h - 112)}${frame}`;
    return { svg, pt };
  }

  return { hillFort, mountedRj, water, talwar, akaliDumala, heroTorso, heroBelt, heroScabbard, armlet, angryEye, angryBrows, horseParts, mounted, army, throng, wheel, cannon, balls, fort, fortBreak, harmandir, bungas, cypress, palm, mountains, field, map };
}
