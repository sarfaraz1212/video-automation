// Zorawar Singh v3: the puppet rig (copied from gen-v2/rig.mjs, then: one height table FIG/RIDER, contact shadows,
// lean groups for jog(), horses to scale, no gold-eye use).
// v2 notes: the puppet rig. The toon() body, head, arm IK and horse follow the Nalua v5 generator
// (tools/nalwa-generator.mjs, copied here, not imported, so the Nalua project is untouched) and are extended for this film:
// walking legs (<p>-lgL / <p>-lgR), a nodding head (<p>-nod), a kneeling pose, the Dogra pagri, a chainmail coif, a fur
// cloak (<p>-cloak), and new soldiers (jawan: Dogra, Ladakhi, Balti, Tibetan, French 1812) whose legs and weapon arms are
// classed for walk cycles and fights, plus yaks, Himalayan forts, chortens and prayer flags.
export const OL = '#2b1a14';
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;
export const r3 = (n) => Math.round(n * 1000) / 1000;
export const deg = (a) => (a * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;
export const norm = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
const thetaOf = (vx, vy) => deg(Math.atan2(-vx, vy));
export const seedOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// the Sikh khanda (two swords, a circle and a double-edged blade), scale k: on the dastar, shield and flags of the Nalwa and Akali films
export function khanda(k, col = '#1f3a8a') {
  return `<g transform="scale(${k})">
      <circle r="34" fill="none" stroke="${col}" stroke-width="9"/>
      <path d="M0,-64 L7,-44 L6,30 L0,40 L-6,30 L-7,-44 Z" fill="${col}"/>
      <rect x="-14" y="30" width="28" height="7" rx="3" fill="${col}"/><rect x="-4" y="36" width="8" height="18" rx="3" fill="${col}"/>
      <path d="M-26,52 C-64,40 -70,-6 -50,-34 C-58,-4 -50,26 -20,40 Z" fill="${col}"/>
      <path d="M26,52 C64,40 70,-6 50,-34 C58,-4 50,26 20,40 Z" fill="${col}"/>
    </g>`;
}

// ---------------- the toon rig (after nalwa-generator.mjs) ----------------
export const SH = { R: [74, -430], L: [-74, -430] };
const L1 = 105, L2 = 105, ARM = L1 + L2;
export function ik(S, T, pick) {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d = Math.min(Math.hypot(dx, dy), ARM - 0.5);
  const phi = Math.atan2(dy, dx);
  const al = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const c = [phi + al, phi - al].map((a) => ({ a, E: [S[0] + L1 * Math.cos(a), S[1] + L1 * Math.sin(a)] }));
  const p = pick(c[0].E, c[1].E) ? c[0] : c[1];
  const a1 = thetaOf(Math.cos(p.a), Math.sin(p.a));
  const a2 = thetaOf(T[0] - p.E[0], T[1] - p.E[1]) - a1;
  return [r1(a1), r1(norm(a2))];
}
export function fk(side, a1, a2) {
  const S = SH[side], t1 = rad(a1), t2 = rad(a1 + a2);
  return [S[0] - L1 * Math.sin(t1) - L2 * Math.sin(t2), S[1] + L1 * Math.cos(t1) + L2 * Math.cos(t2)];
}
// poses: arms are [shoulder, elbow, held item]
export const P = {
  rest: () => ({ R: [-10, 6], L: [10, -6] }),
  swordDown: () => ({ R: [-14, 8, 'sword'], L: [12, -10, 'shield'] }),
  swordUp: () => ({ R: [-150, -24, 'sword'], L: [28, -40, 'shield'] }),
  swordHigh: () => ({ R: [-168, -8, 'sword'], L: [34, -50, 'shield'] }),
  swordGuard: () => ({ R: [-96, -30, 'sword'], L: [44, -64, 'shield'] }),
  swordPlant: () => ({ R: [-34, 30, 'sword'], L: [-20, 40] }),
  offer: () => ({ R: ik(SH.R, [50, -300], (a, b) => a[1] > b[1]), L: ik(SH.L, [-50, -300], (a, b) => a[1] > b[1]) }),
  bless: () => ({ R: [-120, -30], L: [10, -6] }),
  point: () => ({ R: [-100, -6], L: [10, -6] }),
  ledger: () => ({ R: [-118, -20, 'ledger'], L: [10, -6] }),
  // Napoleon: one hand inside the waistcoat, the other at his side
  handInCoat: () => ({ L: ik(SH.L, [-14, -356], (a, b) => a[0] < b[0]), R: [-8, 4] }),
};

function held(p, item) {
  if (item === 'sword') return `<g id="${p}-sword">
            <path d="M-8,124 C-12,230 -4,330 30,410 C16,330 10,230 9,124 Z" fill="#e8edf4" class="ol"/>
            <path d="M0,130 C-2,230 4,320 22,392" fill="none" stroke="#aab4c4" stroke-width="3"/>
            <rect x="-26" y="112" width="52" height="11" rx="5" fill="#e0b040" class="ol" style="stroke-width:3"/>
            <circle cx="0" cy="80" r="10" fill="#e0b040" class="ol" style="stroke-width:3"/>
          </g>`;
  if (item === 'ledger') return `<g transform="translate(0,130) rotate(90)"><rect x="-60" y="-44" width="120" height="88" rx="6" fill="#7a3a1e" class="ol"/><rect x="-52" y="-38" width="104" height="76" fill="#f4e8cc"/>
            <path d="M-44,-24 L-6,-24 M-44,-8 L-6,-8 M-44,8 L-6,8 M6,-24 L44,-24 M6,-8 L44,-8 M6,8 L44,8 M6,24 L30,24" stroke="#8a6a4a" stroke-width="4"/><path d="M0,-40 L0,40" stroke="${OL}" stroke-width="3"/></g>`;
  if (item === 'khata') return `<path d="M-6,100 C-30,180 20,240 -10,330 L14,330 C40,240 -6,180 18,100 Z" fill="#f8f6ee" class="ol" style="stroke-width:3"/>`;
  return '';
}
function heldFront(p, item, pal = {}) {
  if (item === 'shield' && pal.shieldCol) return `<g id="${p}-shield" transform="translate(0,105)">
            <circle r="68" fill="${pal.shieldCol}" class="ol"/><circle r="60" fill="none" stroke="#8a5a2a" stroke-width="4"/>
            <g stroke="#5a5f6a" stroke-width="3">${khanda(0.62, '#e8ecf2')}</g></g>`;
  if (item === 'shield') return `<g id="${p}-shield" transform="translate(0,105)">
            <circle r="70" fill="#1e1a1a" class="ol"/><circle r="60" fill="none" stroke="#c9a040" stroke-width="5"/>
            ${[[-26, -24], [26, -24], [-26, 24], [26, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#e0b040" class="ol" style="stroke-width:2"/>`).join('')}
            <circle r="13" fill="#c9ccd6" class="ol" style="stroke-width:2"/></g>`;
  return '';
}
function arm(p, side, pal, a1, a2, item) {
  const [sx, sy] = SH[side];
  const hand = pal.glove ? `<circle cx="0" cy="105" r="19" fill="${pal.glove}" class="ol"/>` : `<circle cx="0" cy="105" r="17" fill="${pal.skin}" class="ol"/>`;
  const slv = pal.sleeve || pal.skin;
  const band = pal.band || '#f0c04a';
  return `<g transform="translate(${sx},${sy}) rotate(${a1})"><g id="${p}-${side}A">
        <rect x="-15" y="-8" width="30" height="${L1 + 16}" rx="15" fill="${slv}" class="ol"/>
        ${pal.quilt ? `<path d="M-12,20 L12,20 M-12,50 L12,50 M-12,80 L12,80" stroke="${pal.clothSh}" stroke-width="3"/>` : ''}
        ${pal.armband === false ? '' : `<rect x="-17" y="34" width="34" height="11" rx="4" fill="#f0c04a" class="ol" style="stroke-width:3"/>`}
        <g transform="translate(0,${L1}) rotate(${a2})"><g id="${p}-${side}F">
          <rect x="-14" y="-8" width="28" height="${L2 + 8}" rx="14" fill="${slv}" class="ol"/>
          ${pal.vambrace === true ? `<rect x="-18" y="12" width="36" height="62" rx="9" fill="#d8a830" class="ol" style="stroke-width:3"/><path d="M-10,30 Q0,22 10,30 M-10,52 Q0,44 10,52" fill="none" stroke="#8a6a20" stroke-width="3"/><rect x="-15" y="72" width="30" height="9" rx="4" fill="${band}" class="ol" style="stroke-width:3"/>` : pal.vambrace ? `<rect x="-18" y="18" width="36" height="66" rx="9" fill="${pal.vambrace}" class="ol" style="stroke-width:3"/><path d="M-12,36 L12,36 M-12,56 L12,56" stroke="${OL}" stroke-width="2" opacity="0.5"/>` : `<rect x="-15" y="72" width="30" height="9" rx="4" fill="${band}" class="ol" style="stroke-width:3"/>`}
          ${held(p, item)}
          ${hand}
          ${heldFront(p, item, pal)}
        </g></g>
      </g></g>`;
}

function head(p, pal, ex) {
  const look = 3;
  const eye = (x, inner) => `<g transform="translate(${x},-530) scale(1.15)">${inner}</g>`;
  const almond = (fill, k = 1) => `<path d="M${-17 * k},0 Q0,${-13 * k} ${17 * k},0 Q0,${10 * k} ${-17 * k},0 Z" fill="${fill}" class="ol" style="stroke-width:3"/>`;
  const lid = (k = 1) => `<path d="M${-19 * k},-1 Q0,${-15 * k} ${19 * k},-1" fill="none" stroke="${OL}" stroke-width="${pal.lid || 5}" stroke-linecap="round"/>`;
  const hood = (x) => { const i = x < 0 ? 1 : -1; return `<path d="M${-24 * i},-18 L${24 * i},-18 L${24 * i},-1 L${-24 * i},-10 Z" fill="${pal.skin}"/><path d="M${-21 * i},-10 L${20 * i},-1.5" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`; };
  const eO = [-27, 27].map((x) => eye(x, `${almond('#ffffff')}<circle cx="${look}" cy="1" r="6.5" fill="${OL}"/><circle cx="${look + 2}" cy="-1.5" r="2" fill="#ffffff"/>${pal.angry ? hood(x) : lid()}`)).join('');
  const eC = [-27, 27].map((x) => eye(x, `<path d="M-17,-2 Q0,9 17,-2" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`)).join('');
  const iris = pal.eg === 'amb' ? '#a8401a' : '#c8820a';
  const eG = [-27, 27].map((x) => eye(x, `<circle r="40" fill="url(#eg-${pal.eg || 'lak'})"/>${almond(pal.glow || '#fff3b0')}<circle cx="${look}" cy="1" r="7.5" fill="${iris}"/><circle cx="${look}" cy="1" r="3.6" fill="${OL}"/><circle cx="${look + 2.5}" cy="-2" r="2.2" fill="#ffffff"/>${pal.angry ? hood(x).replace(`fill="${pal.skin}"`, `fill="${pal.skin}" opacity="0.92"`) : lid()}`)).join('');
  const eW = [-27, 27].map((x) => eye(x, `${almond('#ffffff', 1.3)}<circle cx="0" cy="1" r="4" fill="${OL}"/>${lid(1.3)}`)).join('');
  const st = (k) => (ex.e === k ? '' : ' opacity="0"');
  const sm = (k) => (ex.m === k ? '' : ' opacity="0"');
  const ba = pal.angry ? 16 : 0;
  const brows = `<g transform="translate(-28,-556)"><g id="${p}-bL"><path transform="rotate(${ba})" d="M-21,5 Q0,-8 21,2" fill="none" stroke="${pal.browCol || OL}" stroke-width="${pal.browW || 7}" stroke-linecap="round"/></g></g>
        <g transform="translate(28,-556)"><g id="${p}-bR"><path transform="rotate(${-ba})" d="M-21,2 Q0,-8 21,5" fill="none" stroke="${pal.browCol || OL}" stroke-width="${pal.browW || 7}" stroke-linecap="round"/></g></g>`;
  // chainmail coif: frames the face and covers the neck and chin sides (Zorawar)
  const coif = `<path d="M-92,-600 Q-112,-470 -84,-410 Q0,-372 84,-410 Q112,-470 92,-600 Z" fill="#9aa2ae" class="ol"/>
      <path d="M-92,-600 Q-112,-470 -84,-410 Q0,-372 84,-410 Q112,-470 92,-600 Z" fill="none" stroke="#d4d8e0" stroke-width="5" stroke-dasharray="3 7"/>
      ${[-570, -540, -510, -480, -450, -420].map((y) => `<path d="M-100,${y} L100,${y}" stroke="#6a7280" stroke-width="2.5" stroke-dasharray="4 6"/>`).join('')}`;
  const braid = pal.braid ? `<path d="M52,-520 C70,-470 64,-420 74,-360" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M52,-520 C70,-470 64,-420 74,-360" fill="none" stroke="${pal.hair}" stroke-width="12" stroke-linecap="round" stroke-dasharray="10 4"/>` : '';
  const mailN = `<path d="M-88,-600 Q-104,-470 -74,-404 L74,-404 Q104,-470 88,-600 Z" fill="#9aa2ae" class="ol"/>
      <path d="M-88,-600 Q-104,-470 -74,-404 L74,-404 Q104,-470 88,-600 Z" fill="none" stroke="#c9ccd6" stroke-width="5" stroke-dasharray="3 7"/>
      ${[-560, -530, -500, -470, -440].map((y) => `<path d="M-96,${y} L96,${y}" stroke="#6a7280" stroke-width="2.5" stroke-dasharray="4 6"/>`).join('')}`;
  const hairBack = (pal.hw === 'nalwa' ? mailN : pal.hw === 'chadar' ? `<path d="M-94,-560 Q-104,-664 0,-672 Q104,-664 94,-560 L116,-418 Q0,-396 -116,-418 Z" fill="${pal.crown}" class="ol"/>` : pal.mail === 'coif' ? coif : pal.hairLong ? `<path d="M-70,-560 Q-92,-470 -64,-438 L64,-438 Q92,-470 70,-560 Z" fill="${pal.hair}" class="ol"/>` : '') + braid;
  const side = pal.sideHair ? `<path d="M-70,-560 C-88,-540 -90,-500 -76,-478 L-66,-500 Z M70,-560 C88,-540 90,-500 76,-478 L66,-500 Z" fill="${pal.sideHair}" class="ol" style="stroke-width:3"/>` : '';
  const ear = pal.earring ? `<circle cx="-68" cy="-494" r="8" fill="${pal.earring}" class="ol" style="stroke-width:2"/><circle cx="68" cy="-494" r="8" fill="${pal.earring}" class="ol" style="stroke-width:2"/>` : '';
  const oneEyeSvg = pal.oneEye ? `<g transform="translate(27,-530) scale(1.15)"><path d="M-19,-2 Q0,-15 19,-2 Q0,12 -19,-2 Z" fill="${pal.skin}"/><path d="M-17,0 Q0,3 17,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><path d="M-15,-3 Q0,-7 15,-3" fill="none" stroke="${pal.skinSh}" stroke-width="3" stroke-linecap="round"/></g>` : '';
  const crown = ex.crown === false ? '' : headwear(p, pal);
  return `<g transform="translate(0,0)"><g id="${p}-nod">
      ${hairBack}
      <rect x="-19" y="-466" width="38" height="28" fill="${pal.skin}" class="ol"/>
      <circle cx="-66" cy="-524" r="13" fill="${pal.skin}" class="ol"/><circle cx="66" cy="-524" r="13" fill="${pal.skin}" class="ol"/>
      <ellipse cx="0" cy="-532" rx="68" ry="84" fill="${pal.skin}" class="ol"/>
      <path d="M-60,-494 Q0,-444 60,-494 Q42,-456 0,-452 Q-42,-456 -60,-494 Z" fill="${pal.skinSh}" opacity="0.45"/>
      <ellipse cx="-44" cy="-500" rx="14" ry="8" fill="#e8707a" opacity="${pal.cheek || 0.28}"/><ellipse cx="44" cy="-500" rx="13" ry="8" fill="#e8707a" opacity="${pal.cheek || 0.28}"/>
      ${pal.bald ? '' : `<path d="M-66,-566 Q0,-616 66,-566 L66,-588 Q0,-630 -66,-588 Z" fill="${pal.hair}" class="ol"/>`}
      ${side}${ear}
      <path d="M-2,-522 L-9,-497 Q0,-491 7,-496" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <g id="${p}-eO"${st('O')}>${eO}</g>
      <g id="${p}-eC"${st('C')}>${eC}</g>
      <g id="${p}-eG"${st('G')}>${eG}</g>
      <g id="${p}-eW"${st('W')}>${eW}</g>${oneEyeSvg}
      ${brows}
      ${pal.beard ? beardSvg(pal) : ''}
      <g transform="translate(0,-473)">
        <g id="${p}-mN"${sm('N')}><path d="${pal.angry ? 'M-15,4 Q0,-4 15,4' : 'M-13,0 Q0,6 13,0'}" fill="none" stroke="${OL}" stroke-width="${pal.angry ? 5 : 4}" stroke-linecap="round"/></g>
        <g id="${p}-mS"${sm('S')}><path d="M-18,-3 Q0,14 18,-3" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
        <g id="${p}-mO"${sm('O')}><path d="M-17,-4 Q0,-8 17,-4 Q15,20 0,22 Q-15,20 -17,-4 Z" fill="#5a1418" class="ol" style="stroke-width:3"/><path d="M-13,-3 Q0,-6 13,-3 L12,3 Q0,1 -12,3 Z" fill="#ffffff"/></g>
        <g id="${p}-mC"${sm('C')}><ellipse cx="0" cy="1" rx="6" ry="8" fill="#5a1418" class="ol" style="stroke-width:2"/></g>
      </g>
      ${pal.stache ? stacheSvg(pal) : ''}
      ${crown}
    </g></g>`;
}
function beardSvg(pal) {
  const end = pal.beardType === 'young' ? -446 : pal.beardType === 'trim' ? -414 : pal.beardType === 'long' ? -350 : -386;
  return `<path d="M-69,-548 C-76,-480 -60,${end + 40} 0,${end} C60,${end + 40} 76,-480 69,-548 L58,-546 C56,-506 44,-488 26,-486 Q0,-494 -26,-486 C-44,-488 -56,-506 -58,-546 Z" fill="${pal.beard}" class="ol"${pal.beardType === 'young' ? ' opacity="0.9"' : ''}/>
      ${pal.beardType === 'young' ? '' : `<path d="M-34,-452 Q-30,${r1((end - 452) / 2)} -18,${end + 26} M0,-446 Q4,${r1((end - 446) / 2)} 0,${end + 12} M34,-452 Q30,${r1((end - 452) / 2)} 18,${end + 26}" fill="none" stroke="${pal.beardHi || '#3a2a22'}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`}
      <ellipse cx="0" cy="-470" rx="24" ry="13" fill="${pal.skin}"/>`;
}
function stacheSvg(pal) {
  const col = pal.stacheCol || pal.beard || '#1a1410';
  if (pal.stache === 'curl') {
    const k = pal.stacheK || 1;
    return `<g transform="translate(0,-486) scale(${k}) translate(0,486)">${[1, -1].map((s) => `<path transform="scale(${s},1)" d="M-2,-486 C-24,-502 -54,-496 -74,-480 C-90,-468 -96,-490 -84,-504 C-92,-486 -80,-476 -68,-488 C-50,-500 -24,-490 -2,-476 Z" fill="${col}" class="ol" style="stroke-width:2.5"/>`).join('')}</g>`;
  }
  if (pal.stache === 'young') return `<path d="M-26,-484 Q0,-494 26,-484 Q14,-479 0,-481 Q-14,-479 -26,-484 Z" fill="${pal.beard}" opacity="0.85"/>`;
  if (pal.stache === 'thin') return `<path d="M-30,-484 Q0,-494 30,-484 Q16,-480 0,-482 Q-16,-480 -30,-484 Z" fill="${col}" opacity="0.9"/>`;
  return `<path d="M-44,-474 Q-30,-500 0,-489 Q30,-500 44,-474 Q48,-462 38,-468 Q20,-484 0,-479 Q-20,-484 -38,-468 Q-48,-462 -44,-474 Z" fill="${col}" class="ol" style="stroke-width:2.5"/>`;
}
// headwear: the Dogra pagri (saffron wraps over a crimson crown, gold sarpech, saffron plume), a plain pagri, the royal
// turban with a jewelled sarpech and white plume, the Ladakhi royal hat, the Tibetan fur-brimmed hat
function headwear(p, pal) {
  const hw = pal.hw, c = pal.crown, cs = pal.crownSh;
  if (hw === 'pagri' || hw === 'pagriPlain') {
    const top = pal.pagriTop || c;
    return `<g id="${p}-crown">
        ${hw === 'pagri' ? `<g id="${p}-plume"><path d="M30,-700 C40,-760 70,-790 92,-786 C76,-770 60,-748 50,-704 Z" fill="#f6b23a" class="ol" style="stroke-width:3"/><path d="M42,-706 C54,-746 70,-770 84,-778" fill="none" stroke="#c8701a" stroke-width="3"/></g>` : ''}
        <path d="M-70,-600 C-74,-676 -40,-714 0,-716 C40,-714 74,-676 70,-600 Z" fill="${top}" class="ol"/>
        <path d="M-40,-690 Q0,-704 40,-690" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="5"/>
        <path d="M-88,-566 C-108,-620 -96,-664 -60,-676 Q0,-628 60,-676 C96,-664 108,-620 88,-566 Q0,-592 -88,-566 Z" fill="${c}" class="ol"/>
        <path d="M-90,-600 Q-20,-612 58,-668 M-84,-632 Q-30,-640 20,-672 M90,-600 Q30,-614 -40,-664" fill="none" stroke="${cs}" stroke-width="7" stroke-linecap="round"/>
        <path d="M-86,-570 Q0,-596 86,-570" fill="none" stroke="${cs}" stroke-width="8"/>
        ${hw === 'pagri' ? `<g transform="translate(0,-640)"><path d="M0,-34 C14,-18 16,6 0,24 C-16,6 -14,-18 0,-34 Z" fill="#e8b840" class="ol" style="stroke-width:3"/><circle cy="-4" r="7" fill="${pal.gem}" class="ol" style="stroke-width:2"/><path d="M0,-34 L0,-52" stroke="#e8b840" stroke-width="5"/></g>` : ''}
      </g>`;
  }
  if (hw === 'dastar' || hw === 'dastarYoung') {
    const top = hw === 'dastar' ? -730 : -700;
    return `<g id="${p}-crown">
        <path d="M-76,-566 C-94,-640 -66,${top + 18} 0,${top} C66,${top + 18} 94,-640 76,-566 Q0,-590 -76,-566 Z" fill="${c}" class="ol"/>
        <path d="M-74,-600 Q-10,-628 62,-664 M-68,-634 Q-6,-662 48,-700 M74,-600 Q30,-622 10,-640" fill="none" stroke="${cs}" stroke-width="6" stroke-linecap="round"/>
        <path d="M-76,-566 Q-34,-584 0,-612 Q34,-584 76,-566" fill="none" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M-70,-570 Q-32,-586 0,-606 Q32,-586 70,-570 L74,-578 Q36,-596 0,-620 Q-36,-596 -74,-578 Z" fill="${pal.dastarBand || cs}" opacity="0.8"/>
        ${hw === 'dastar' ? `
        <path d="M-70,-650 Q0,-622 70,-650" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/>
        <path d="M-70,-650 Q0,-622 70,-650" fill="none" stroke="#c9ccd6" stroke-width="7" stroke-linecap="round"/>
        <path d="M0,${top + 8} L0,${top - 46}" stroke="${OL}" stroke-width="7"/><path d="M0,${top + 8} L0,${top - 46}" stroke="#e0b040" stroke-width="3.5"/>
        <path d="M0,${top - 44} C30,${top - 96} 66,${top - 92} 84,${top - 60} C60,${top - 74} 32,${top - 70} 6,${top - 36} Z" fill="#fff6e8" class="ol" style="stroke-width:3"/>
        <ellipse cx="0" cy="-640" rx="11" ry="14" fill="${pal.gem}" class="ol" style="stroke-width:3"/>
        <circle cx="0" cy="${top - 40}" r="7" fill="${pal.gem}" class="ol" style="stroke-width:2"/>` : ''}
      </g>`;
  }
  if (hw === 'nalwa') {
    const plume = (x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})"><path d="M0,0 L0,-34" stroke="#7a4a24" stroke-width="5"/><path d="M0,-30 C-20,-46 -16,-84 -4,-104 C-2,-86 4,-70 8,-60 C10,-78 14,-90 20,-96 C24,-66 16,-40 0,-30 Z" fill="#1a1210" class="ol" style="stroke-width:2.5"/></g>`;
    return `<g id="${p}-crown">
        ${plume(-46, -684, -16)}${plume(46, -684, 16)}${plume(0, -704, 0)}
        <path d="M-82,-566 C-100,-632 -72,-704 0,-710 C72,-704 100,-632 82,-566 Q0,-590 -82,-566 Z" fill="${c}" class="ol"/>
        <path d="M-88,-596 Q0,-640 86,-600" fill="none" stroke="${OL}" stroke-width="24" stroke-linecap="round"/><path d="M-88,-596 Q0,-640 86,-600" fill="none" stroke="#f0a020" stroke-width="16" stroke-linecap="round"/>
        <path d="M-80,-640 Q0,-676 78,-646" fill="none" stroke="${OL}" stroke-width="18" stroke-linecap="round"/><path d="M-80,-640 Q0,-676 78,-646" fill="none" stroke="#f6c840" stroke-width="11" stroke-linecap="round"/>
        <path d="M-80,-570 Q0,-592 80,-570" fill="none" stroke="${cs}" stroke-width="7"/>
        <g transform="translate(0,-628)"><circle r="27" fill="${c}"/><g stroke="#5a5f6a" stroke-width="3">${khanda(0.36, '#eef1f6')}</g></g>
      </g>`;
  }
  if (hw === 'royalN') return `<g id="${p}-crown">
        <path d="M-80,-566 C-100,-630 -70,-702 0,-708 C70,-702 100,-630 80,-566 Q0,-588 -80,-566 Z" fill="${c}" class="ol"/>
        <path d="M-78,-604 Q0,-636 72,-604 M-70,-642 Q0,-670 64,-646" fill="none" stroke="${cs}" stroke-width="6" stroke-linecap="round"/>
        <path d="M-60,-596 Q0,-612 60,-596" fill="none" stroke="#f6f0e0" stroke-width="5" stroke-dasharray="1 10" stroke-linecap="round"/>
        <path d="M0,-650 L0,-744" stroke="${OL}" stroke-width="7"/><path d="M0,-650 L0,-744" stroke="#e0b040" stroke-width="3.5"/>
        <path d="M0,-742 C34,-790 70,-782 86,-748 C62,-762 34,-758 6,-732 Z" fill="#ffffff" class="ol" style="stroke-width:3"/>
        <path d="M-22,-664 L0,-690 L22,-664 L0,-620 Z" fill="#e0b040" class="ol" style="stroke-width:3"/>
        <ellipse cx="0" cy="-656" rx="9" ry="12" fill="${pal.gem}" class="ol" style="stroke-width:2"/>
      </g>`;
  if (hw === 'afghan') return `<g id="${p}-crown">
        <path d="M70,-604 Q114,-560 100,-470 L82,-478 Q92,-556 58,-596 Z" fill="${c}" class="ol"/>
        <path d="M-40,-612 L-28,-724 Q0,-744 28,-724 L40,-612 Z" fill="${pal.kulla}" class="ol"/>
        <path d="M-34,-660 L34,-660 M-31,-694 L31,-694" stroke="#e0b040" stroke-width="5"/>
        <path d="M-84,-560 C-108,-616 -70,-664 0,-662 C70,-664 108,-616 84,-560 Q0,-588 -84,-560 Z" fill="${c}" class="ol"/>
        <path d="M-90,-592 Q0,-626 90,-592 M-84,-622 Q0,-652 80,-626" fill="none" stroke="${cs}" stroke-width="6" stroke-linecap="round"/>
      </g>`;
  if (hw === 'chadar') return `<g id="${p}-crown">
        <path d="M-80,-560 Q-74,-646 0,-652 Q74,-646 80,-560 L66,-562 Q60,-628 0,-632 Q-60,-628 -66,-562 Z" fill="${cs}" class="ol"/>
        <path d="M-70,-580 Q-62,-636 0,-640 Q62,-636 70,-580" fill="none" stroke="#e0b040" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
      </g>`;
  if (hw === 'royal') return `<g id="${p}-crown">
        <path d="M-84,-566 C-104,-630 -74,-704 0,-710 C74,-704 104,-630 84,-566 Q0,-588 -84,-566 Z" fill="${c}" class="ol"/>
        <path d="M-82,-604 Q0,-638 76,-604 M-74,-644 Q0,-672 68,-648" fill="none" stroke="${cs}" stroke-width="7" stroke-linecap="round"/>
        <path d="M-64,-596 Q0,-612 64,-596" fill="none" stroke="#f6f0e0" stroke-width="6" stroke-dasharray="1 10" stroke-linecap="round"/>
        <path d="M0,-652 L0,-746" stroke="${OL}" stroke-width="7"/><path d="M0,-652 L0,-746" stroke="#e0b040" stroke-width="3.5"/>
        <path d="M0,-744 C-30,-800 4,-840 30,-830 C10,-812 8,-780 6,-736 Z" fill="#ffffff" class="ol" style="stroke-width:3"/>
        <path d="M-24,-666 L0,-694 L24,-666 L0,-618 Z" fill="#e0b040" class="ol" style="stroke-width:3"/>
        <ellipse cx="0" cy="-658" rx="9" ry="12" fill="${pal.gem}" class="ol" style="stroke-width:2"/>
        <path d="M-50,-600 Q-58,-560 -46,-540 M50,-600 Q58,-560 46,-540" fill="none" stroke="#f6f0e0" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"/>
      </g>`;
  // v6 (Razz's note 1): the bicorne worn sideways, en bataille (Delaroche, Napoleon Crossing the Alps, 1850; Meissonier, 1814). From the
  // front it is a broad black arch: the lower edge is nearly straight across the brow (-588 at the centre, -572 at the horns) so the hat
  // sits ON the head and covers the top of the skull (hair shows only at the sides); the upper edge is a rounded arch peaking near -720;
  // the horns point out over the shoulders at x = +-165. Plain black felt with a thin black braid edge (no gold lace); the tricolour
  // cockade sits on the left near the upper edge, with a small black loop. Checked by tools/test-zorawar-hat-v6.mjs.
  if (hw === 'bicorne') return `<g id="${p}-crown">
        <path d="M-165,-570 C-128,-640 -84,-722 0,-722 C84,-722 128,-640 165,-570 Q0,-606 -165,-570 Z" fill="${c}" class="ol"/>
        <path d="M-142,-596 C-112,-648 -76,-706 0,-706 C76,-706 112,-648 142,-596" fill="none" stroke="${cs}" stroke-width="6" stroke-linecap="round"/>
        <path d="M-158,-574 Q0,-609 158,-574" fill="none" stroke="${cs}" stroke-width="5" stroke-linecap="round"/>
        <path d="M-96,-626 Q0,-664 96,-626" fill="none" stroke="${cs}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
        <path d="M-92,-668 C-84,-704 -118,-708 -110,-672" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M-92,-668 C-84,-704 -118,-708 -110,-672" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="-96" cy="-652" r="18" fill="#c8283a" class="ol" style="stroke-width:3"/><circle cx="-96" cy="-652" r="12" fill="#f4f2ea"/><circle cx="-96" cy="-652" r="5.5" fill="#1e3a8a"/>
      </g>`;
  if (hw === 'gyalpo') return `<g id="${p}-crown">
        <path d="M-80,-574 C-90,-650 -50,-720 0,-724 C50,-720 90,-650 80,-574 Z" fill="${c}" class="ol"/>
        <path d="M-60,-620 Q0,-646 60,-620 M-44,-672 Q0,-690 44,-672" fill="none" stroke="#e0b040" stroke-width="7"/>
        <path d="M-96,-560 Q-112,-610 -82,-622 L-74,-578 Z M96,-560 Q112,-610 82,-622 L74,-578 Z" fill="${cs}" class="ol" style="stroke-width:3"/>
        <path d="M-88,-560 Q0,-590 88,-560 L84,-582 Q0,-610 -84,-582 Z" fill="${cs}" class="ol" style="stroke-width:3"/>
        <circle cx="0" cy="-728" r="12" fill="#e0b040" class="ol" style="stroke-width:3"/><circle cx="0" cy="-650" r="10" fill="#30b0a8" class="ol" style="stroke-width:2"/>
      </g>`;
  if (hw === 'tibFur') return `<g id="${p}-crown">
        <path d="M-56,-590 C-60,-664 -30,-700 0,-702 C30,-700 60,-664 56,-590 Z" fill="${c}" class="ol"/>
        <path d="M0,-702 C-10,-668 -20,-640 -30,-600 M0,-702 C10,-668 20,-640 30,-600 M0,-702 L0,-596" fill="none" stroke="${cs}" stroke-width="5"/>
        <circle cx="0" cy="-706" r="10" fill="#e0b040" class="ol" style="stroke-width:3"/>
        <path d="M-92,-560 C-110,-590 -100,-626 -70,-628 Q0,-600 70,-628 C100,-626 110,-590 92,-560 Q0,-584 -92,-560 Z" fill="${pal.fur || '#7a5a3a'}" class="ol"/>
        <path d="M-84,-580 L-80,-600 M-60,-590 L-58,-608 M-36,-596 L-34,-612 M0,-598 L0,-614 M36,-596 L34,-612 M60,-590 L58,-608 M84,-580 L80,-600" stroke="#5a3e24" stroke-width="4" stroke-linecap="round"/>
      </g>`;
  return '';
}

// the character: o = { X, Y, s, flip, pose: 'stand'|'seated'|'kneel', arms: { R, L }, ex: { e, m } }
export function toon(p, pal, o) {
  const s = o.s, sx = o.flip ? -s : s, ex = { e: 'O', m: 'N', ...(o.ex || {}) };
  const A = o.arms || P.rest();
  const pose = o.pose || 'stand';
  const boot = (x) => `<ellipse cx="${x}" cy="-8" rx="27" ry="12" fill="${pal.shoe || pal.skin}" class="ol"/>`;
  const legG = (side, x) => `<g transform="translate(${x},-80)"><g id="${p}-lg${side}"><rect x="-15" y="-2" width="30" height="74" rx="15" fill="${pal.legs || pal.skin}" class="ol"/><ellipse cx="0" cy="72" rx="27" ry="12" fill="${pal.shoe || pal.skin}" class="ol"/>${pal.bootTop ? `<rect x="-17" y="34" width="34" height="34" rx="8" fill="${pal.shoe}" class="ol" style="stroke-width:3"/>` : ''}</g></g>`;
  let lower, skirt, dy = 0;
  if (pose === 'seated') {
    dy = 230;
    lower = `<path d="M-160,-8 Q-166,-92 -66,-104 L66,-104 Q166,-92 160,-8 Q0,18 -160,-8 Z" fill="${pal.cloth}" class="ol"/>
       <path d="M-150,-24 Q0,-2 150,-24" fill="none" stroke="${pal.border}" stroke-width="9"/>${boot(-70).replace('cy="-8"', 'cy="-30"')}${boot(70).replace('cy="-8"', 'cy="-30"')}`;
    skirt = '';
  } else if (pose === 'kneel') {
    dy = 120;
    lower = `<ellipse cx="-118" cy="-10" rx="30" ry="12" fill="${pal.shoe || pal.skin}" class="ol"/>
       <path d="M30,-150 L96,-120 L96,-14" fill="none" stroke="${OL}" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/><path d="M30,-150 L96,-120 L96,-14" fill="none" stroke="${pal.legs || pal.skin}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
       ${boot(108)}`;
    skirt = `<path d="M-64,-186 L64,-186 L110,-12 Q0,4 -130,-12 Z" fill="${pal.cloth}" class="ol"/>
       <path d="M-120,-30 Q0,-14 104,-30 L110,-12 Q0,4 -130,-12 Z" fill="${pal.border}" class="ol" style="stroke-width:3"/>`;
  } else {
    lower = legG('L', -27) + legG('R', 27);
    skirt = pal.breeches ? [-1, 1].map((i) => `<path d="M${64 * i},-306 L${3 * i},-306 L${9 * i},-70 L${55 * i},-70 Z" fill="${pal.cloth}" class="ol"/><path d="M${58 * i},-170 L${10 * i},-170 L${9 * i},-14 L${54 * i},-14 Z" fill="${pal.shoe}" class="ol"/><path d="M${58 * i},-170 L${10 * i},-170" stroke="#d8a830" stroke-width="6"/>`).join('') + `<path d="M-66,-318 L-96,-214 L-30,-262 Z M66,-318 L96,-214 L30,-262 Z" fill="${pal.torso}" class="ol" style="stroke-width:3"/>` : `<path d="M-64,-306 L64,-306 L92,-60 Q0,-48 -92,-60 Z" fill="${pal.cloth}" class="ol"/>
       <path d="M-22,-292 L-30,-62 M0,-292 L0,-56 M22,-292 L30,-62" stroke="${pal.clothSh}" stroke-width="4" fill="none"/>
       <path d="M-90,-80 Q0,-68 90,-80 L92,-60 Q0,-48 -92,-60 Z" fill="${pal.border}" class="ol" style="stroke-width:3"/>
       ${pal.sash ? `<path d="M-50,-300 L-64,-176 L-40,-176 L-32,-300 Z" fill="${pal.sash}" class="ol" style="stroke-width:3"/>` : ''}`;
  }
  const quilt = pal.quilt ? `<path d="M-60,-430 L60,-340 M-60,-390 L10,-330 M-30,-446 L62,-376 M60,-430 L-60,-340 M60,-390 L-10,-330 M30,-446 L-62,-376" stroke="${pal.clothSh}" stroke-width="3" opacity="0.8"/>` : '';
  const pauld = pal.pauldron ? `<path d="M-74,-452 Q-104,-440 -100,-396 L-62,-404 Z M74,-452 Q104,-440 100,-396 L62,-404 Z" fill="#c4ccd8" class="ol" style="stroke-width:4"/><path d="M-88,-436 Q-80,-424 -70,-418 M88,-436 Q80,-424 70,-418" stroke="#8a94a4" stroke-width="3" fill="none"/>` : '';
  const epau = pal.epaulet ? [-1, 1].map((i) => `<path d="M${74 * i},-456 Q${108 * i},-448 ${104 * i},-404 L${64 * i},-412 Z" fill="${pal.epaulet}" class="ol" style="stroke-width:4"/><path d="M${100 * i},-410 L${102 * i},-380 M${88 * i},-408 L${90 * i},-376 M${76 * i},-410 L${78 * i},-380" stroke="${pal.epaulet}" stroke-width="5" stroke-linecap="round"/>`).join('') : '';
  const strap = pal.strap ? `<path d="M-62,-446 L54,-326" stroke="${OL}" stroke-width="16"/><path d="M-62,-446 L54,-326" stroke="${pal.strap}" stroke-width="10"/>` : '';
  const pearls = pal.pearls ? `<path d="M-46,-452 Q0,-380 46,-452" fill="none" stroke="#f6f2e8" stroke-width="7" stroke-dasharray="1 9" stroke-linecap="round"/><path d="M-52,-452 Q0,-350 52,-452" fill="none" stroke="#f6f2e8" stroke-width="7" stroke-dasharray="1 9" stroke-linecap="round"/>` : '';
  const collar = pal.cloak ? `<path d="M-96,-446 Q-60,-480 0,-470 Q60,-480 96,-446 Q100,-410 70,-404 Q40,-440 0,-440 Q-40,-440 -70,-404 Q-100,-410 -96,-446 Z" fill="${pal.cloakHi}" class="ol"/>
      <path d="M-84,-440 L-80,-420 M-60,-452 L-56,-432 M-30,-458 L-28,-440 M30,-458 L28,-440 M60,-452 L56,-432 M84,-440 L80,-420" stroke="${pal.cloak}" stroke-width="4" stroke-linecap="round"/>` : '';
  const armorSvg = pal.armor === 'gold' ? `<g id="${p}-armor">
        <path d="M-60,-444 L60,-444 L64,-322 L-64,-322 Z" fill="#d8a830" class="ol"/>
        <path d="M-46,-430 L-6,-430 L-6,-336 L-48,-336 Z M6,-430 L46,-430 L48,-336 L6,-336 Z" fill="#2e2418" stroke="#8a6a20" stroke-width="3"/>
        <path d="M-40,-410 Q-26,-396 -12,-410 M-40,-376 Q-26,-362 -12,-376 M12,-410 Q26,-396 40,-410 M12,-376 Q26,-362 40,-376" fill="none" stroke="#e0b040" stroke-width="3"/>
        <path d="M-74,-446 Q-92,-430 -86,-400 L-62,-408 Z M74,-446 Q92,-430 86,-400 L62,-408 Z" fill="#d8a830" class="ol" style="stroke-width:3"/>
      </g>` : pal.armor ? `<g id="${p}-armor">
        <path d="M-50,-436 L50,-436 L54,-344 L-54,-344 Z" fill="#b8c0cc" class="ol"/>
        <path d="M-40,-426 L40,-426 L43,-354 L-43,-354 Z" fill="#dde3ec" stroke="#8a94a4" stroke-width="3"/>
        <circle cx="0" cy="-390" r="20" fill="#e0b040" class="ol" style="stroke-width:3"/><circle cx="0" cy="-390" r="9" fill="${pal.gem}" class="ol" style="stroke-width:2"/>
        ${[[-44, -428], [44, -428], [-47, -352], [47, -352]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e0b040" class="ol" style="stroke-width:2"/>`).join('')}
        <path d="M-74,-446 Q-90,-430 -84,-404 L-64,-410 Z M74,-446 Q90,-430 84,-404 L64,-410 Z" fill="#b8c0cc" class="ol" style="stroke-width:3"/>
      </g>` : '';
  const shawlSvg = pal.shawl ? `<path d="M-84,-452 Q-30,-474 26,-452 L72,-332 L40,-318 Q2,-392 -64,-396 Q-88,-410 -84,-452 Z" fill="${pal.shawl}" class="ol"/><path d="M-60,-440 Q-20,-450 14,-440 M-40,-414 Q-4,-420 30,-404" fill="none" stroke="#d8c8a0" stroke-width="4"/>` : '';
  const upper = `
      <path d="M-74,-448 Q-84,-380 -62,-318 L62,-318 Q84,-380 74,-448 Q0,-470 -74,-448 Z" fill="${pal.torso || pal.skin}" class="ol"/>
      ${quilt}
      ${pal.vest ? `<path d="M-34,-452 L34,-452 L24,-322 L-24,-322 Z" fill="${pal.vest}" class="ol" style="stroke-width:3"/><path d="M0,-440 L0,-324" stroke="#c8c4b4" stroke-width="3"/>${[-420, -392, -364].map((y) => `<circle cx="0" cy="${y}" r="5" fill="#d8a830" class="ol" style="stroke-width:2"/>`).join('')}` : ''}
      ${pal.lapel ? `<path d="M-34,-452 L-72,-440 L-60,-330 L-26,-322 Z M34,-452 L72,-440 L60,-330 L26,-322 Z" fill="${pal.lapel}" class="ol" style="stroke-width:3"/>${[[-48, -400], [-44, -366], [48, -400], [44, -366]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#d8a830" class="ol" style="stroke-width:2"/>`).join('')}` : ''}
      ${pal.robe ? `<path d="M-74,-448 Q-86,-380 -72,-318 L-102,-44 L-56,-38 L-26,-452 Z" fill="${pal.robe}" class="ol"/><path d="M74,-448 Q86,-380 72,-318 L102,-44 L56,-38 L26,-452 Z" fill="${pal.robe}" class="ol"/>${pal.robeStripe ? `<path d="M-50,-440 L-80,-50 M50,-440 L80,-50" stroke="${pal.robeStripe}" stroke-width="5"/>` : ''}<path d="M-30,-448 L-58,-42 M30,-448 L58,-42" stroke="${pal.border}" stroke-width="7"/>` : ''}
      ${pal.sash && pose !== 'kneel' ? `<path d="M-70,-446 L-48,-452 L66,-330 L44,-322 Z" fill="${pal.sash}" class="ol" style="stroke-width:3"/>` : ''}
      ${strap}${pauld}${epau}${pearls}${armorSvg}${shawlSvg}
      ${pal.neck ? `<path d="M-40,-452 Q0,-404 40,-452" fill="none" stroke="#f0c04a" stroke-width="7"/><circle cx="0" cy="-420" r="8" fill="#f0c04a" class="ol" style="stroke-width:2"/>` : ''}
      <rect x="-66" y="-322" width="132" height="${pal.beltH || 24}" rx="6" fill="${pal.belt || '#f0c04a'}" class="ol" style="stroke-width:3"/>
      ${pal.buckle ? `<rect x="-14" y="-324" width="28" height="28" rx="5" fill="#d8a830" class="ol" style="stroke-width:3"/>` : ''}
      ${collar}
      ${head(p, pal, ex)}
      ${arm(p, 'L', pal, A.L[0], A.L[1], A.L[2])}
      ${arm(p, 'R', pal, A.R[0], A.R[1], A.R[2])}`;
  // the fur cloak hangs behind the body from the shoulders; its group <p>-cloak can be rippled (skew)
  const cloakBack = pal.cloak ? `<g transform="translate(0,-450)"><g id="${p}-cloak"><path d="M-92,4 C-150,140 -170,300 -150,${pose === 'kneel' ? 310 : 400} Q0,${pose === 'kneel' ? 330 : 430} 150,${pose === 'kneel' ? 310 : 400} C170,300 150,140 92,4 Q0,-14 -92,4 Z" fill="${pal.cloak}" class="ol"/>
      <path d="M-120,120 L-130,260 M-90,140 L-96,330 M110,120 L124,260 M80,150 L90,330" stroke="${pal.cloakHi}" stroke-width="5" stroke-linecap="round" opacity="0.6"/></g></g>` : '';
  const at = `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${r2(sx)},${r2(s)})">`;
  const up = dy ? `<g transform="translate(0,${dy})">${upper}</g>` : upper;
  const backT = dy ? `<g transform="translate(0,${dy})">${cloakBack}</g>` : cloakBack;
  const shadow = o.noShadow ? '' : `<ellipse cx="0" cy="2" rx="${pose === 'seated' ? 175 : 132}" ry="22" fill="rgba(30,20,24,0.28)"/>`;
  if (pose === 'stand') return `${at}${shadow}<g id="${p}-fig" data-k="fig named">
      <g id="${p}-back">${backT}</g>
      ${lower}
      <g id="${p}-upper">${skirt}
      ${up}</g>
    </g></g>`;
  return `${at}${shadow}<g id="${p}-fig" data-k="fig named">
      ${backT}
      ${pose === 'kneel' ? skirt + lower : lower + skirt}
      ${up}
    </g></g>`;
}

// ---------------- palettes ----------------
export const PAL = {
  // General Zorawar Singh: saffron pagri over a crimson crown, gold sarpech, saffron plume; chainmail coif; upturned black
  // moustache with grey side-hair (no beard, as in v1); maroon quilted coat with steel pauldrons; brown fur cloak; leather
  // gauntlets; dark boots; talwar and a black shield with gold bosses. Fierce at rest.
  zorawar: { skin: '#c98e64', skinSh: '#a8704a', cloth: '#7a1e2c', clothSh: '#5a1420', border: '#c9a040', torso: '#7a1e2c', quilt: true, sleeve: '#7a1e2c',
    armband: false, vambrace: '#6a4428', glove: '#6a4428', legs: '#4a1a20', shoe: '#3a2618', bootTop: true, belt: '#5a3a22', buckle: true, pauldron: true, strap: '#5a3a22',
    cloak: '#7a5434', cloakHi: '#b08a5e', hw: 'pagri', crown: '#f0962a', crownSh: '#c8701a', pagriTop: '#b8243a', gem: '#c8283a', mail: 'coif', hair: '#2a2420',
    sideHair: '#b8b0a8', stache: 'curl', stacheCol: '#1a1410', stacheK: 1.2, angry: true, eg: 'lak', glow: '#fff3b0', lid: 5, browW: 11 },
  // young Zorawar, a new soldier at Reasi: plain saffron pagri, off-white angarkha, smaller moustache
  young: { skin: '#c98e64', skinSh: '#a8704a', cloth: '#efe4cc', clothSh: '#d4c4a4', border: '#b8243a', torso: '#efe4cc', sleeve: '#efe4cc', armband: false, band: '#c9ccd6',
    legs: '#efe4cc', shoe: '#5a3418', belt: '#b8243a', hw: 'pagriPlain', crown: '#f0962a', crownSh: '#c8701a', gem: '#c8283a', hair: '#1d1410',
    stache: 'thin', stacheCol: '#1a1410', eg: 'lak', lid: 5, browW: 8 },
  // Raja Gulab Singh of Jammu: white-and-gold royal turban with sarpech and white plume, full black beard, maroon robe, pearls
  gulab: { skin: '#d09a70', skinSh: '#b07a50', cloth: '#8a1e30', clothSh: '#6a1424', border: '#e0b040', torso: '#8a1e30', sleeve: '#8a1e30', armband: false, band: '#e0b040',
    legs: '#8a1e30', shoe: '#5a2a14', belt: '#e0b040', pearls: true, hw: 'royal', crown: '#f6f0e0', crownSh: '#d8b860', gem: '#2f8a4a', hair: '#141010',
    beard: '#141010', beardHi: '#3a3030', beardType: 'full', stache: 'curl', stacheCol: '#141010', lid: 5, browW: 8 },
  // the Gyalpo of Ladakh (Tsepal Namgyal): brocade hat, deep-red goncha with gold borders, turquoise earrings
  gyalpo: { skin: '#c4885e', skinSh: '#a46a44', cloth: '#8a2030', clothSh: '#6a1424', border: '#e0b040', torso: '#8a2030', sleeve: '#8a2030', armband: false, band: '#e0b040',
    legs: '#8a2030', shoe: '#5a2a14', belt: '#e0b040', sash: '#e0b040', hw: 'gyalpo', crown: '#c8a040', crownSh: '#8a2030', hair: '#141010', braid: true,
    earring: '#30b0a8', stache: 'curl', stacheK: 0.82, stacheCol: '#2a1a14', cheek: 0.4, lid: 5, browW: 7 },
  // a Tibetan commander / envoy: fur-brimmed hat, dark chuba with fur trim, turquoise earring, braid
  tibet: { skin: '#bf8660', skinSh: '#9f6640', cloth: '#5a2a2a', clothSh: '#3e1c1c', border: '#a8805a', torso: '#5a2a2a', sleeve: '#5a2a2a', armband: false, band: '#a8805a',
    legs: '#3a2a22', shoe: '#2a1a12', belt: '#c89a3a', hw: 'tibFur', crown: '#a82a2a', crownSh: '#7a1a1a', fur: '#7a5a3a', hair: '#141010', braid: true,
    earring: '#30b0a8', cheek: 0.45, lid: 5, browW: 8 },
  // a Dogra envoy at the 1842 treaty: crimson pagri, cream robe, full beard
  envoy: { skin: '#cf9870', skinSh: '#af7850', cloth: '#efe6d0', clothSh: '#d6c8a8', border: '#b8243a', torso: '#efe6d0', sleeve: '#efe6d0', armband: false, band: '#e0b040',
    legs: '#efe6d0', shoe: '#5a2a14', belt: '#b8243a', hw: 'pagriPlain', crown: '#b8243a', crownSh: '#8a1a2a', gem: '#e0b040', hair: '#1d1410',
    beard: '#2a1e18', beardType: 'full', stache: 'curl', stacheCol: '#2a1e18', lid: 5, browW: 8 },
  // a Tibetan lama (chorten scene): maroon and saffron robes, shaven head
  lama: { skin: '#c08a62', skinSh: '#a06a44', cloth: '#7a1a24', clothSh: '#5a1018', border: '#e8a030', torso: '#e8a030', sleeve: '#7a1a24', armband: false, band: '#7a1a24',
    legs: '#7a1a24', shoe: '#5a2a14', belt: '#7a1a24', sash: '#7a1a24', bald: true, hair: '#c08a62', cheek: 0.4, lid: 5, browW: 6 },
};
// Napoleon Bonaparte, the figure of the hook's question (respectful, not a caricature): black bicorne worn sideways with a tricolour
// cockade, dark-blue coat with red facings and gold epaulettes, white waistcoat and breeches, black boots, one hand in the waistcoat
PAL.napoleon = { breeches: true, skin: '#e2bc96', skinSh: '#c29a74', cloth: '#f0ede2', clothSh: '#cfcab8', border: '#17171c', torso: '#1f3a7a', sleeve: '#1f3a7a', armband: false, band: '#b8242c',
  legs: '#f0ede2', shoe: '#17171c', bootTop: true, belt: '#efece0', hw: 'bicorne', crown: '#17171e', crownSh: '#3a3a46', hair: '#4a3426', sideHair: '#4a3426',
  vest: '#f4f2ea', lapel: '#b8242c', epaulet: '#d8a830', cheek: 0.22, lid: 5, browW: 7 };
PAL.zorawarGhost = { ...PAL.zorawar };

// ---------------- the Nalwa film's cast (hari-singh-nalwa v5): ported from nalwa-generator.mjs PAL, lines 979-1011 ----------------
const SAFF = '#f0902a', KBLUE = '#1f3a8a';
Object.assign(PAL, {
  // Sardar Hari Singh Nalwa: blue-and-red dastar with a saffron band, chakar and kalgi plumes; kesari chola under a char-aina plate; steel kara; full grey beard over a chainmail coif
  nalwa: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#c8283a', clothSh: '#9a1c2a', border: '#e0b040', sash: null, torso: '#c8283a', sleeve: '#c8283a', band: '#c9ccd6', armband: false,
    vambrace: true, shawl: '#f2e6c8', legs: '#c8a040', shoe: '#a01a2a', belt: '#f0c030', beltH: 34, neck: false, armor: 'gold', gem: '#c8283a', shieldCol: '#b87a4a',
    crown: '#c8283a', crownSh: '#9a1c2a', hw: 'nalwa', hair: '#1d1410', beard: '#8a8078', beardHi: '#c8c0b8', beardType: 'long', stache: 'curl',
    glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 10, angry: true },
  // the young Hari Singh: same face, first beard, a plain dastar, no armour
  nalwaYoung: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#eea040', clothSh: '#c8801a', border: KBLUE, sash: KBLUE, torso: '#eea040', sleeve: '#eea040', band: '#c9ccd6', armband: false,
    legs: '#f4ead8', shoe: '#5a2a14', belt: '#f4ead8', beltH: 22, neck: false, gem: '#c8283a', crown: '#c8283a', crownSh: '#9a1c2a', dastarBand: '#f0a020', hw: 'dastarYoung',
    hair: '#1d1410', beard: '#2a1a12', beardType: 'young', stache: 'young', glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 8 },
  // Maharaja Ranjit Singh: white beard, cream attire, jewelled royal turban; blind in one eye (drawn closed, with dignity)
  ranjit: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#f6f0e0', clothSh: '#e0d6c0', border: '#e0b040', sash: '#e0b040', torso: '#f6f0e0', sleeve: '#f6f0e0', band: '#e0b040', armband: false,
    legs: '#f6f0e0', shoe: '#8a2a1a', belt: '#e0b040', beltH: 22, neck: true, gem: '#2f8a4a', crown: '#f6f0e0', crownSh: '#d8ccb0', hw: 'royalN',
    hair: '#f2eee6', beard: '#f2eee6', beardHi: '#c8c0b0', beardType: 'full', stache: 'plain', oneEye: true, glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 7 },
  // Sardar Akbar Khan: white turban over a maroon kulla, green chapan robe, trimmed dark beard; eyes glow amber
  akbar: { skin: '#d6a07a', skinSh: '#b8805a', cloth: '#2e5a3a', clothSh: '#1f4028', border: '#e0b040', sash: null, torso: '#e8dcc4', sleeve: '#2e5a3a', robe: '#2e5a3a', robeStripe: '#7a2a2a',
    band: '#e0b040', armband: false, legs: '#e8dcc4', shoe: '#4a2a14', belt: '#7a2a2a', beltH: 22, neck: false, gem: '#2f8a4a', crown: '#ece6d8', crownSh: '#c8c0b0', kulla: '#7a2a2a', hw: 'afghan',
    hair: '#1a1210', beard: '#1a1210', beardType: 'trim', stache: 'plain', glow: '#fff0d0', eg: 'amb', lid: 6, browW: 9 },
  // Sardar Azim Khan (Nowshera): grey-blue turban over a green kulla, slate chapan, greying beard
  azim: { skin: '#d6a07a', skinSh: '#b8805a', cloth: '#3a4a5a', clothSh: '#2a3644', border: '#e0b040', sash: null, torso: '#e8dcc4', sleeve: '#3a4a5a', robe: '#3a4a5a', robeStripe: '#5a7a8a',
    band: '#e0b040', armband: false, legs: '#e8dcc4', shoe: '#4a2a14', belt: '#2e5a3a', beltH: 22, neck: false, gem: '#2f8a4a', crown: '#d8dce4', crownSh: '#a8b0bc', kulla: '#2e5a3a', hw: 'afghan',
    hair: '#2a2420', beard: '#4a4440', beardHi: '#8a8480', beardType: 'trim', stache: 'plain', glow: '#fff0d0', eg: 'amb', lid: 6, browW: 9 },
  // an Afghan mother in a chadar
  mother: { skin: '#e0b088', skinSh: '#c08a68', cloth: '#8a2a3a', clothSh: '#6a1a2a', border: '#e0b040', sash: null, torso: '#8a2a3a', sleeve: '#8a2a3a', band: '#e0b040', armband: false,
    legs: '#8a2a3a', shoe: '#4a2a14', belt: '#8a2a3a', beltH: 22, neck: false, gem: '#c8283a', crown: '#d8c8a8', crownSh: '#b8a888', hw: 'chadar', hair: '#1a1210', glow: '#fff3b0', lid: 5, browW: 6 },
  // Mahan Singh, commander of the Jamrud garrison
  mahan: { skin: '#c8946a', skinSh: '#a8744a', cloth: '#2a4a8a', clothSh: '#1f3a6a', border: SAFF, sash: SAFF, torso: '#2a4a8a', sleeve: '#2a4a8a', band: '#c9ccd6', armband: false,
    legs: '#f4ead8', shoe: '#5a2a14', belt: SAFF, beltH: 22, neck: false, gem: '#2f6fd6', crown: SAFF, crownSh: '#c8701a', dastarBand: '#2a4a8a', hw: 'dastarYoung',
    hair: '#1d1410', beard: '#2a1e18', beardType: 'full', stache: 'plain', glow: '#fff3b0', eg: 'lak', lid: 5, browW: 8 },
});
// a generic Afghan horseman / swordsman (unnamed; the rival army, drawn with respect)
PAL.ghazi = { ...PAL.akbar, robe: '#5a4a3a', sleeve: '#5a4a3a', cloth: '#5a4a3a', clothSh: '#3e3226', robeStripe: '#2e5a3a', kulla: '#2e5a3a', crown: '#e0d8c8', beard: '#2a1e18' };

// ---------------- the height table (LESSONS-FROM-AKALI §3) ----------------
// Measured at k = 1 with gen-v3/measure.mjs (feet bottom +4): skull top toon -616 (620 tall), jawan -250 (254 tall);
// headgear top jawan -308, toon up to -832 (plume / royal turban); horse back -178, head -266; yak hump about -190.
// k is the jawan scale at a given depth. Scenes never choose a rig scale by hand: they ask FIG(kind, k).
export const RIG = { toonH: 620, jawanH: 254, horse: 1.21 };  // horse shoulder = 0.85 of a man (216 / 178)
const TALL = { hero: 1.14, man: 1.05, young: 1.0, raja: 1.05 };
export function FIG(kind, k = 1) {
  if (kind === 'jawan') return r3(k);
  if (kind === 'horse') return r3(k * RIG.horse);
  if (kind === 'yak') return r3(k * 0.96);                     // yak shoulder about 0.7 of a man
  if (!TALL[kind]) throw new Error('FIG: unknown kind ' + kind);
  return r3((k * TALL[kind] * RIG.jawanH) / RIG.toonH);
}
// riders: the horse under a man or the hero at depth k (see sawar() and heroRide())
export const RIDER = { horse: (k) => FIG('horse', k), rider: (k) => FIG('jawan', k), hero: (k) => FIG('hero', k), saddle: (k) => r1(172 * FIG('horse', k)) };
// a toon placed by depth: close-ups pass a large k
export const man = (p, pal, kind, k, o) => toon(p, pal, { ...o, s: FIG(kind, k) });

// ---------------- soldiers: legs (classes la / lb) swing for walk cycles, the weapon arm (class wa) swings ----------------
// type: dogra | dograW (winter fur collar) | ladakhi | balti | tibet | french;  weapon: sword | musket | spear | none | torch | horn
// o.phase flips the leg classes so neighbours step out of phase; o.pose: arm angle in degrees (0 = hanging); o.id for the root
const JT = {
  dogra: { coat: ['#7a3a2c', '#5a4a2a', '#8a5a2a'], cap: 'pagri', capCol: ['#f0962a', '#b8243a', '#e8c040'], trou: '#e8dcc4', skin: '#c48a62', face: 'stache', wrap: '#8a7a5a' },   // v4: no uniform (Datta scroll): muted layers + a blanket wrap
  dograW: { coat: ['#6a3a30', '#4a3a2a', '#5a4030'], cap: 'pagri', capCol: ['#f0962a', '#b8243a', '#d8a030'], trou: '#5a4a3a', skin: '#c48a62', face: 'stache', fur: '#a8865a', wrap: '#9a8a6a' },   // v4: wool wrap + sheepskin collar
  ladakhi: { coat: ['#8a2a30', '#6a2a3a', '#7a3a2a'], cap: 'ladakh', capCol: ['#3a2a22', '#2a2a3a', '#4a2a22'], trou: '#4a3a30', skin: '#c08860', face: 'none', sash: '#d8a030' },
  balti: { coat: ['#8a7058', '#6a5a48', '#9a8068'], cap: 'balti', capCol: ['#e8e0d0', '#c8b8a0', '#d8ccb8'], trou: '#6a5a48', skin: '#c89468', face: 'beard' },
  tibet: { coat: ['#5a2a2a', '#3a3040', '#6a3a24'], cap: 'tibFur', capCol: ['#a82a2a', '#a82a2a', '#2a4a7a'], trou: '#3a2a22', skin: '#bf8660', face: 'none', fur: '#8a6a44', sash: '#c89a3a' },
  khalsa: { coat: ['#c42a22', '#b8241e', '#c42a22'], cap: 'pagri', capCol: ['#d83030', '#f0c030', '#b8243a'], trou: '#f4f0e8', skin: '#c48a62', face: 'stache', xbelt: '#1a1412' },   // v4: Khalsa regular, 1838-44 (RESEARCH.md v4 additions D)
  french: { coat: ['#2a3a6a', '#3a4a6a', '#4a4a5a'], cap: 'shako', capCol: ['#1a1a1e', '#1a1a1e', '#2a2a30'], trou: '#a8a8b0', skin: '#e0b898', face: 'stacheS', scarf: '#8a2a2a' },
};
export function jawan(id, x, y, k, flip, type, weapon = 'sword', o = {}) {
  const T = JT[type];
  const v = Math.abs(Math.round(x * 3 + y)) % 3;
  const coat = o.coat || T.coat[v], capCol = o.capCol || T.capCol[(v + 1) % 3], skin = T.skin;
  const [la, lb] = o.phase ? ['lb', 'la'] : ['la', 'lb'];
  const leg = (cls, lx) => `<g transform="translate(${lx},-74)"><g class="${cls}"><rect x="-11" y="0" width="22" height="70" rx="10" fill="${T.trou}" class="ol"/><ellipse cx="4" cy="70" rx="16" ry="8" fill="#3a2418" class="ol" style="stroke-width:3"/></g></g>`;
  let cap = '';
  if (T.cap === 'pagri') cap = `<path d="M-42,-232 C-52,-276 -32,-304 0,-308 C32,-304 52,-276 42,-232 Q0,-246 -42,-232 Z" fill="${capCol}" class="ol" style="stroke-width:4"/><path d="M-40,-250 Q0,-262 34,-286 M-36,-268 Q0,-276 22,-296" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="4"/>`;
  if (T.cap === 'ladakh') cap = `<path d="M-34,-238 C-36,-276 -16,-290 0,-290 C16,-290 36,-276 34,-238 Z" fill="${capCol}" class="ol" style="stroke-width:4"/><path d="M-46,-236 Q-50,-258 -34,-256 L34,-256 Q50,-258 46,-236 Q0,-228 -46,-236 Z" fill="#8a2a30" class="ol" style="stroke-width:3"/>`;
  if (T.cap === 'balti') cap = `<path d="M-38,-236 L-36,-272 Q0,-282 36,-272 L38,-236 Z" fill="${capCol}" class="ol" style="stroke-width:4"/><path d="M-40,-240 Q0,-226 40,-240 L40,-226 Q0,-212 -40,-226 Z" fill="${capCol}" class="ol" style="stroke-width:3"/>`;
  if (T.cap === 'tibFur') cap = `<path d="M-30,-250 C-30,-290 -12,-300 0,-300 C12,-300 30,-290 30,-250 Z" fill="${capCol}" class="ol" style="stroke-width:4"/><circle cx="0" cy="-302" r="6" fill="#e0b040"/><path d="M-46,-232 C-52,-252 -42,-264 -30,-262 Q0,-246 30,-262 C42,-264 52,-252 46,-232 Q0,-246 -46,-232 Z" fill="${T.fur}" class="ol" style="stroke-width:4"/>`;
  if (T.cap === 'shako') cap = `<path d="M-30,-238 L-34,-306 L34,-306 L30,-238 Z" fill="${capCol}" class="ol" style="stroke-width:4"/><rect x="-36" y="-246" width="72" height="10" fill="#1a1a1e" class="ol" style="stroke-width:2"/><path d="M-20,-290 L20,-290" stroke="#c8a040" stroke-width="4"/><path d="M0,-306 L0,-326" stroke="#c83a3a" stroke-width="8" stroke-linecap="round"/>`;
  const face = T.face === 'stache' ? `<path d="M-24,-198 C-12,-208 -4,-204 0,-200 C4,-204 12,-208 24,-198 C30,-196 32,-206 30,-210" fill="none" stroke="#1a1410" stroke-width="6" stroke-linecap="round"/>`
    : T.face === 'beard' ? `<path d="M-34,-214 C-38,-178 -18,-160 0,-158 C18,-160 38,-178 34,-214 L26,-212 C24,-196 12,-190 0,-192 C-12,-190 -24,-196 -26,-212 Z" fill="#3a2a1e"/><path d="M-16,-198 Q0,-206 16,-198" fill="none" stroke="#3a2a1e" stroke-width="6" stroke-linecap="round"/>`
    : T.face === 'stacheS' ? `<path d="M-14,-199 Q0,-205 14,-199" fill="none" stroke="#5a3a22" stroke-width="5" stroke-linecap="round"/>`
    : `<path d="M-8,-194 Q0,-190 8,-194" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`;
  const braid = type === 'tibet' || type === 'ladakhi' ? `<path d="M26,-226 C38,-200 34,-170 40,-140" fill="none" stroke="#141010" stroke-width="9" stroke-linecap="round"/>` : '';
  const brows = o.fear ? `<path d="M-20,-226 L-6,-232 M20,-226 L6,-232" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>` : `<path d="M-18,-230 L-5,-224 M18,-230 L5,-224" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`;
  const fur = T.fur ? `<path d="M-48,-182 Q0,-204 48,-182 Q50,-166 36,-162 Q0,-178 -36,-162 Q-50,-166 -48,-182 Z" fill="${T.fur}" class="ol" style="stroke-width:3"/>` : '';
  const scarf = T.scarf ? `<path d="M-30,-180 Q0,-168 30,-180 L26,-166 Q0,-156 -26,-166 Z" fill="${T.scarf}" class="ol" style="stroke-width:2"/><path d="M14,-166 L22,-120 L8,-122 Z" fill="${T.scarf}" class="ol" style="stroke-width:2"/>` : '';
  const wrapSvg = T.wrap ? `<path d="M-46,-176 Q-6,-196 30,-176 L50,-70 L18,-62 Z" fill="${T.wrap}" class="ol" style="stroke-width:3"/><path d="M-30,-168 L36,-84 M-12,-176 L42,-100" stroke="rgba(0,0,0,.2)" stroke-width="3"/>` : '';
  const belts = type === 'khalsa' ? `<path d="M-40,-172 L36,-58 M40,-172 L-36,-58" stroke="${T.xbelt}" stroke-width="9"/><rect x="-16" y="-96" width="30" height="20" rx="3" fill="${T.xbelt}"/>` : type === 'french' ? `<path d="M-38,-172 L36,-60 M38,-172 L-36,-60" stroke="#f0ece4" stroke-width="8"/>` : '';
  // weapon arm (in the arm's frame: shoulder at 0,0, hand at 0,80, arm hanging along +y)
  const hand = `<circle cx="0" cy="80" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>`;
  const armR = `<rect x="-10" y="-6" width="20" height="86" rx="10" fill="${coat}" class="ol"/>`;
  let wpn = '';
  if (weapon === 'sword') wpn = `<path d="M-6,92 C-10,150 -4,200 20,250 C10,200 6,150 7,92 Z" fill="#e8edf4" class="ol" style="stroke-width:3"/><rect x="-14" y="86" width="28" height="7" rx="3" fill="#e0b040" class="ol" style="stroke-width:2"/>`;
  // musket carried upright (muzzle up past the head) or 'aim': levelled along the arm, muzzle forward
  if (weapon === 'musket') wpn = `<g><rect x="-5" y="-170" width="10" height="250" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/><rect x="-4" y="-200" width="8" height="40" fill="#8a92a0" class="ol" style="stroke-width:2"/><path d="M-6,96 L8,96 L14,150 L-12,146 Z" fill="#7a4a24" class="ol" style="stroke-width:3"/></g>`;
  if (weapon === 'aim') wpn = `<g><path d="M-10,-10 L12,-10 L16,40 L-12,36 Z" fill="#7a4a24" class="ol" style="stroke-width:3"/><rect x="-5" y="30" width="10" height="230" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/><rect x="-4" y="230" width="8" height="44" fill="#8a92a0" class="ol" style="stroke-width:2"/>${type === 'tibet' ? `<path d="M0,200 L-50,236 M0,200 L-40,250" stroke="#7a5a3a" stroke-width="5"/>` : ''}<path d="M6,60 Q20,50 16,40" stroke="#ff9a3a" stroke-width="3" fill="none"/></g><g id="${id}-mz" opacity="0"><circle cx="0" cy="290" r="46" fill="url(#flashG)"/></g>`;
  if (weapon === 'spear') wpn = `<path d="M0,170 L0,-330" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M0,170 L0,-330" stroke="#8a5a2a" stroke-width="5"/><path d="M-9,-326 L0,-372 L9,-326 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/>${type === 'tibet' ? `<path d="M-7,-318 Q0,-300 7,-318" stroke="#c83a3a" stroke-width="7" fill="none"/>` : ''}`;
  // torch along the arm beyond the hand; the flame is counter-rotated to stand upright when the arm is raised (pose -150)
  if (weapon === 'torch') wpn = `<path d="M0,60 L0,220" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M0,60 L0,220" stroke="#7a4a24" stroke-width="7"/><g transform="translate(0,226) rotate(150) scale(0.45)"><circle cx="0" cy="-60" r="160" fill="url(#lampG)" opacity="0.8"/><g class="fl"><path d="M-60,0 C-80,-60 -30,-90 -40,-170 C-10,-120 10,-130 10,-200 C40,-140 60,-110 60,0 Z" fill="url(#flameG)"/><path d="M-30,0 C-36,-40 -10,-60 -4,-100 C14,-66 30,-46 30,0 Z" fill="#fff1c2"/></g></g>`;
  if (weapon === 'khata') wpn = `<path d="M-6,80 C-24,140 16,180 -8,250 L10,250 C30,180 -4,140 14,80 Z" fill="#f8f6ee" class="ol" style="stroke-width:3"/>`;
  if (weapon === 'axe') wpn = `<path d="M0,56 L0,196" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M0,56 L0,196" stroke="#8a5a2a" stroke-width="7"/><path d="M0,164 L-6,200 Q-34,206 -52,192 Q-40,176 -50,158 Q-30,150 0,164 Z" fill="#c9ced8" class="ol" style="stroke-width:3"/>`;
  if (weapon === 'sack') wpn =`<path d="M-40,60 Q-50,20 -10,10 L30,14 Q56,30 44,80 Q0,100 -40,60 Z" fill="#c8a878" class="ol"/>`;
  const pose = o.pose !== undefined ? o.pose : weapon === 'aim' ? -88 : weapon === 'musket' ? 8 : weapon === 'spear' ? 8 : weapon === 'torch' ? -150 : weapon === 'sword' ? 14 : 8;
  const sh = (type === 'tibet' || type === 'ladakhi') && weapon === 'none' ? '' : '';
  const shield = o.shield ? `<circle cx="-50" cy="-120" r="30" fill="#1e1a1a" class="ol" style="stroke-width:4"/><circle cx="-50" cy="-120" r="23" fill="none" stroke="#c9a040" stroke-width="4"/><circle cx="-50" cy="-120" r="6" fill="#e0b040"/>` : '';
  const lean = o.lean ? ` rotate(${o.lean} 0 -40)` : '';
  const shadow = o.noShadow ? '' : '<ellipse cx="2" cy="4" rx="56" ry="11" fill="rgba(30,20,24,0.30)"/>';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})"><g id="${id}" class="jw" data-k="fig">${shadow}<g class="bb"><g class="ln"><g transform="translate(0,0)${lean}">
      ${leg(la, -16)}${leg(lb, 16)}
      <g transform="translate(-44,-170) rotate(${o.poseL !== undefined ? o.poseL : 12})"><g class="sa"><rect x="-10" y="-6" width="20" height="82" rx="10" fill="${coat}" class="ol"/><circle cx="0" cy="78" r="11" fill="${skin}" class="ol" style="stroke-width:3"/></g></g>
      <path d="M-44,-180 Q-54,-124 -50,-44 L50,-44 Q54,-124 44,-180 Q0,-194 -44,-180 Z" fill="${coat}" class="ol"/>
      ${T.sash ? `<path d="M-46,-110 L46,-110 L46,-94 L-46,-94 Z" fill="${T.sash}" class="ol" style="stroke-width:3"/>` : `<rect x="-46" y="-108" width="92" height="12" rx="4" fill="${type === 'french' ? '#f0ece4' : '#5a3a22'}" class="ol" style="stroke-width:3"/>`}
      ${type === 'dogra' || type === 'dograW' ? `<path d="M-26,-176 L26,-176 L24,-128 L-24,-128 Z" fill="none" stroke="${OL}" stroke-width="2" opacity="0.4"/><path d="M-24,-160 L24,-140 M24,-160 L-24,-140" stroke="rgba(0,0,0,.18)" stroke-width="3"/>` : ''}
      ${wrapSvg}${belts}${fur}${scarf}
      ${braid}
      <circle cx="0" cy="-214" r="36" fill="${skin}" class="ol"/>
      <ellipse cx="-20" cy="-200" rx="7" ry="4" fill="#e8707a" opacity="${type === 'tibet' || type === 'ladakhi' ? 0.45 : 0.2}"/><ellipse cx="20" cy="-200" rx="7" ry="4" fill="#e8707a" opacity="${type === 'tibet' || type === 'ladakhi' ? 0.45 : 0.2}"/>
      ${brows}
      <ellipse cx="-11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/><ellipse cx="11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/>
      <circle cx="-9" cy="-213" r="3.4" fill="${OL}"/><circle cx="13" cy="-213" r="3.4" fill="${OL}"/>
      ${face}
      ${cap}
      ${shield}
      <g transform="translate(44,-170) rotate(${pose})"><g class="wa${weapon === 'spear' || weapon === 'musket' ? ' long' : ''}" id="${id}-wa">${armR}${wpn}${hand}</g></g>${sh}
    </g></g></g></g></g>`;
}

// ---------------- animals ----------------
// a horse facing +x, hooves near 0,0; leg groups <id>-lf / <id>-lb (after nalwa-generator.mjs)
export function horse(id, x, y, k, coat = '#2a1a14', mane = '#0f0a08', tack = '#b8243a') {
  const leg = (lid, lx) => `<g transform="translate(${lx},-92)"><g id="${lid}" class="${lid.endsWith('lf') ? 'hf' : 'hb'}"><rect x="-11" y="0" width="22" height="92" rx="10" fill="${coat}" class="ol"/><rect x="-12" y="84" width="24" height="14" rx="4" fill="#3a2a1e" class="ol" style="stroke-width:3"/></g></g>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})"><g id="${id}" data-k="fig">
      <ellipse cx="6" cy="6" rx="158" ry="18" fill="rgba(30,20,24,0.28)"/>
      <path d="M-116,-128 C-170,-118 -184,-60 -152,-26 C-154,-70 -138,-100 -110,-112 Z" fill="${mane}" class="ol"/>
      ${leg(`${id}-lb`, -78)}${leg(`${id}-lf`, 72)}
      <ellipse cx="0" cy="-124" rx="122" ry="54" fill="${coat}" class="ol"/>
      <path d="M68,-146 L118,-236 L160,-220 L112,-120 Z" fill="${coat}" class="ol"/>
      <path d="M116,-238 L192,-204 Q208,-192 198,-178 L150,-180 L122,-202 Z" fill="${coat}" class="ol"/>
      <path d="M124,-238 L130,-266 L142,-236 Z" fill="${coat}" class="ol"/>
      <path d="M110,-240 C88,-212 78,-172 70,-142 L88,-148 C96,-178 108,-208 124,-228 Z" fill="${mane}" class="ol"/>
      <circle cx="152" cy="-210" r="5" fill="#ffffff"/><circle cx="153" cy="-210" r="2.5" fill="${OL}"/>
      <path d="M118,-206 L190,-190" stroke="#5a3a22" stroke-width="5"/>
      <path d="M-60,-178 Q-10,-196 50,-180 L44,-150 Q-10,-164 -56,-150 Z" fill="${tack}" class="ol" style="stroke-width:3"/>
      <path d="M-50,-170 Q0,-182 44,-170" fill="none" stroke="#e0b040" stroke-width="4" stroke-dasharray="2 10"/>
    </g></g>`;
}
// a soldier on horseback (horse id <id>-h): k is the rider's jawan scale; the horse follows the height table
export function sawar(id, x, y, k, flip, type, weapon = 'sword', coat) {
  const c = coat || ['#f2eee6', '#6a4a2a', '#3a2418'][Math.abs(Math.round(x)) % 3];
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})"><g id="${id}">
      <g id="${id}-r">${jawan(`${id}-j`, -12, -147, 1, false, type, weapon, { pose: weapon === 'sword' ? -150 : undefined, noShadow: true })}</g>
      ${horse(`${id}-h`, 0, 0, RIG.horse, c, c === '#f2eee6' ? '#c8c0b0' : '#0f0a08')}
      <path d="M0,-214 L42,-146 L28,-78" fill="none" stroke="${OL}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,-214 L42,-146 L28,-78" fill="none" stroke="${JT[type].trou}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="40" cy="-70" rx="19" ry="9" fill="#3a2418" class="ol" style="stroke-width:3"/>
    </g></g>`;
}
// the hero on horseback (scales from the RIDER table): o = { X, Y, k, flip, arms, ex }
export function heroRide(p, pal, o) {
  const s = FIG(o.kind || 'hero', o.k), hk = RIG.horse * o.k, fl = o.flip ? -1 : 1;
  const tX = o.X + fl * -10 * hk, tY = o.Y - 172 * hk + 300 * s;
  const hip = [tX + fl * 26 * s, tY - 300 * s], knee = [tX + fl * 70 * s, o.Y - 118 * hk], foot = [tX + fl * 54 * s, o.Y - 52 * hk];
  const leg = `<path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${OL}" stroke-width="${r1(44 * s)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${pal.legs || pal.skin}" stroke-width="${r1(32 * s)}" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="${r1(foot[0] + fl * 16 * s)}" cy="${r1(foot[1] + 6 * s)}" rx="${r1(30 * s)}" ry="${r1(13 * s)}" fill="${pal.shoe || pal.skin}" class="ol"/>`;
  const skirt = `<g transform="translate(${r1(tX)},${r1(tY)}) scale(${r3(fl * s)},${r3(s)})"><path d="M-70,-306 L70,-306 L104,-200 Q0,-180 -104,-200 Z" fill="${pal.cloth}" class="ol"/><path d="M-102,-214 Q0,-196 102,-214" stroke="${pal.border}" stroke-width="8" fill="none"/></g>`;
  const horseSvg = `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${fl},1)">${horse(`${p}-h1`, 0, 0, hk, o.coat || '#f2eee6', o.mane || '#c8c0b0')}</g>`;
  return `<g id="${p}-ride">${horseSvg}${skirt}${toon(p, pal, { X: tX, Y: tY, s, flip: o.flip, arms: o.arms, ex: o.ex, noShadow: true })}${leg}</g>`.replace(`<g id="${p}-lgL">`, `<g id="${p}-lgL" opacity="0">`).replace(`<g id="${p}-lgR">`, `<g id="${p}-lgR" opacity="0">`);
}
// a yak facing +x, hooves at 0,0; shaggy skirt, horns; legs <id>-lf / <id>-lb; optional pack load
export function yak(id, x, y, k, flip, load = true, coat = '#2e2420') {
  const leg = (lid, lx, cls) => `<g transform="translate(${lx},-70)"><g id="${lid}" class="${cls}"><rect x="-12" y="0" width="24" height="70" rx="10" fill="${coat}" class="ol"/><rect x="-13" y="62" width="26" height="12" rx="4" fill="#1a1410" class="ol" style="stroke-width:3"/></g></g>`;
  let fringe = '';
  for (let i = -130; i <= 110; i += 20) fringe += `L${i + 10},${-40 + (i % 40 === 0 ? 10 : 0)} L${i + 20},-56 `;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(flip ? -k : k)},${r2(k)})"><g id="${id}" data-k="fig">
      <ellipse cx="0" cy="4" rx="165" ry="17" fill="rgba(30,20,24,0.28)"/>
      ${leg(`${id}-lb`, -86, 'hb')}${leg(`${id}-lf`, 80, 'hf')}
      <path d="M-140,-60 C-160,-120 -120,-180 -40,-176 C20,-210 100,-200 130,-150 C150,-110 140,-70 120,-56 ${fringe}L-140,-60 Z" fill="${coat}" class="ol"/>
      <path d="M-120,-120 Q-60,-150 0,-150 M-110,-96 Q-40,-120 40,-120" fill="none" stroke="#4a3a30" stroke-width="5"/>
      <path d="M-140,-120 C-170,-100 -176,-60 -160,-40" fill="none" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M-140,-120 C-170,-100 -176,-60 -160,-40" fill="none" stroke="${coat}" stroke-width="9" stroke-linecap="round"/>
      <g transform="translate(150,-122)"><g id="${id}-hd">
        <path d="M-6,-30 C-30,-64 -10,-90 10,-86 C-6,-72 -10,-54 4,-36 Z M30,-30 C40,-66 66,-80 80,-70 C60,-64 46,-50 40,-30 Z" fill="#e8e0cc" class="ol" style="stroke-width:3"/>
        <ellipse cx="18" cy="0" rx="44" ry="40" fill="${coat}" class="ol"/>
        <path d="M18,-30 Q30,0 22,30" fill="none" stroke="#f0ece4" stroke-width="14" stroke-linecap="round" opacity="0.85"/>
        <circle cx="38" cy="-8" r="5" fill="#ffffff"/><circle cx="39" cy="-8" r="2.5" fill="${OL}"/>
        <ellipse cx="50" cy="22" rx="12" ry="8" fill="#4a3a34"/>
      </g></g>
      ${load ? `<path d="M-90,-176 Q-40,-210 30,-196 L36,-150 Q-30,-160 -86,-140 Z" fill="#b8865a" class="ol"/><path d="M-60,-190 L-52,-146 M-10,-198 L-6,-150" stroke="#7a4a24" stroke-width="5"/><path d="M-96,-176 L40,-190" stroke="#b8243a" stroke-width="6"/>` : ''}
    </g></g>`;
}

// ---------------- props ----------------
export const FLAGC = ['#2a6fd0', '#f4f2ea', '#d23a2a', '#2f9a4a', '#f2c230'];
// a string of prayer flags from a to b (sagging), each flag in group class "pf" for fluttering
export function prayerFlags(id, a, b, n, size = 36, sag = 40) {
  let s = `<path d="M${a[0]},${a[1]} Q${r1((a[0] + b[0]) / 2)},${r1((a[1] + b[1]) / 2 + sag * 2)} ${b[0]},${b[1]}" fill="none" stroke="#5a4a3a" stroke-width="3"/>`;
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * ((a[0] + b[0]) / 2) + t * t * b[0];
    const y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ((a[1] + b[1]) / 2 + sag * 2) + t * t * b[1];
    s += `<g transform="translate(${r1(x)},${r1(y)})"><g class="pf"><rect x="${-size / 2}" y="0" width="${size}" height="${r1(size * 1.15)}" fill="${FLAGC[i % 5]}" stroke="#3a2a22" stroke-width="1.5"/><path d="M${-size * 0.3},${r1(size * 0.35)} L${size * 0.3},${r1(size * 0.35)} M${-size * 0.3},${r1(size * 0.6)} L${size * 0.3},${r1(size * 0.6)}" stroke="rgba(0,0,0,.25)" stroke-width="2"/></g></g>`;
  }
  return `<g id="${id}">${s}</g>`;
}
// a lapse (stone cairn with prayer flags) on a pass
export function cairn(id, x, y, k) {
  let st = '';
  const R = rng(seedOf(id));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5 - r; c++) st += `<ellipse cx="${r1(-80 + r * 18 + c * 36 + (R() - 0.5) * 8)}" cy="${-r * 26 - 12}" rx="${r1(20 + R() * 6)}" ry="14" fill="${['#8a8478', '#a8a090', '#6a6458'][Math.floor(R() * 3)]}" class="ol" style="stroke-width:3"/>`;
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="prop">${st}<path d="M0,-130 L0,-330" stroke="${OL}" stroke-width="9"/><path d="M0,-130 L0,-330" stroke="#8a5a2a" stroke-width="5"/>
    ${prayerFlags(`${id}-f1`, [0, -326], [420, -120], 9, 34, 30)}${prayerFlags(`${id}-f2`, [0, -320], [-400, -110], 9, 34, 30)}</g>`;
}
// a white chorten: stepped base, dome, thirteen-ringed spire, gold finial
export function chorten(id, x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}" data-k="prop cut-ok">
      <rect x="-150" y="-60" width="300" height="60" fill="#f4f2ec" class="ol"/><rect x="-124" y="-110" width="248" height="50" fill="#f4f2ec" class="ol"/><rect x="-100" y="-150" width="200" height="40" fill="#f4f2ec" class="ol"/>
      <path d="M-150,-30 L150,-30 M-124,-84 L124,-84" stroke="#c8c0b0" stroke-width="4"/>
      <path d="M-90,-150 C-96,-250 96,-250 90,-150 Z" fill="#f8f6f0" class="ol"/>
      <rect x="-40" y="-262" width="80" height="30" fill="#f4f2ec" class="ol"/>
      <path d="M-30,-262 L-14,-400 L14,-400 L30,-262 Z" fill="#d8b040" class="ol"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M${r1(-28 + i * 1.7)},${-275 - i * 14} L${r1(28 - i * 1.7)},${-275 - i * 14}" stroke="#8a6a20" stroke-width="3"/>`).join('')}
      <path d="M-30,-404 Q0,-430 30,-404 Z" fill="#e8c050" class="ol" style="stroke-width:3"/>
      <circle cx="0" cy="-430" r="12" fill="#f0d060" class="ol" style="stroke-width:3"/><path d="M0,-442 L0,-470" stroke="#e8c050" stroke-width="6"/>
      <rect x="-22" y="-200" width="44" height="40" rx="18" fill="#3a2a22" opacity="0.5"/>
    </g></g>`;
}
// a pennant on a pole: Dogra saffron/crimson swallow-tail (no text, no emblem), or a plain Tibetan banner
export function pennant(id, x, y, k, flip, col = '#f0962a', col2 = '#b8243a', h = 520) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(flip ? -k : k)},${r2(k)})" data-k="pole">
      <rect x="-6" y="${-h}" width="12" height="${h}" fill="#5a3a1e" class="ol" style="stroke-width:3"/><path d="M0,${-h - 30} L-9,${-h} L9,${-h} Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/>
      <g transform="translate(6,${-h + 6})"><g id="${id}-flag" data-k="flag"><path d="M0,0 L210,30 L160,70 L210,110 L0,124 Z" fill="${col}" class="ol"/><path d="M0,40 L150,58 L120,70 L150,82 L0,90 Z" fill="${col2}"/></g></g>
    </g>`;
}
export function banner(id, x, y, k, flip, col = '#2a4a7a', edge = '#e8e0d0', h = 520) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(flip ? -k : k)},${r2(k)})" data-k="pole">
      <rect x="-6" y="${-h}" width="12" height="${h}" fill="#4a2e1a" class="ol" style="stroke-width:3"/><circle cx="0" cy="${-h - 10}" r="12" fill="#e0b040" class="ol" style="stroke-width:3"/>
      <g transform="translate(6,${-h + 6})"><g id="${id}-flag" data-k="flag"><path d="M0,0 L150,6 L150,170 L0,176 Z" fill="${col}" class="ol"/><path d="M0,150 L150,146 L150,170 L0,176 Z M0,0 L150,6 L150,26 L0,22 Z" fill="${edge}"/>
        ${[20, 50, 80, 110, 140].map((xx, i) => `<path d="M${xx},170 L${xx + 15},214 L${xx + 30},170 Z" fill="${i % 2 ? edge : col}" class="ol" style="stroke-width:2"/>`).join('')}</g></g>
    </g>`;
}
export function flames(id, x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}" class="fl">
      <path d="M-110,0 C-130,-80 -70,-120 -80,-210 C-40,-150 -20,-170 -20,-260 C20,-190 50,-170 40,-240 C100,-170 110,-90 110,0 Z" fill="url(#flameG)"/>
      <path d="M-70,0 C-80,-60 -40,-90 -40,-150 C-10,-110 10,-120 10,-180 C40,-130 70,-90 70,0 Z" fill="#ffb84a"/>
      <path d="M-36,0 C-40,-40 -16,-60 -10,-100 C6,-70 30,-50 34,0 Z" fill="#fff1c2"/>
    </g></g>`;
}
export function campfire(id, x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="prop">
      <circle cx="0" cy="-60" r="260" fill="url(#lampG)" opacity="0.7" id="${id}-glow"/>
      <path d="M-120,0 L110,-40 M-110,-40 L120,0 M-60,10 L60,-60" stroke="${OL}" stroke-width="26" stroke-linecap="round"/><path d="M-120,0 L110,-40 M-110,-40 L120,0 M-60,10 L60,-60" stroke="#5a3418" stroke-width="16" stroke-linecap="round"/>
      ${flames(`${id}-f`, 0, -10, 0.8)}
      ${[[-150, 4], [-100, 18], [100, 18], [150, 4], [-40, 24], [40, 24]].map(([sx, sy]) => `<ellipse cx="${sx}" cy="${sy}" rx="30" ry="18" fill="#6a6458" class="ol" style="stroke-width:3"/>`).join('')}
    </g>`;
}
export function tent(x, y, k, col = '#d8ccb0', col2 = '#b8243a', flip = false, id = '') {
  return `<g transform="translate(${x},${y}) scale(${r2(flip ? -k : k)},${r2(k)})" data-k="prop cut-ok"><g ${id ? `id="${id}"` : ''}>
      <path d="M-180,0 L0,-230 L180,0 Z" fill="${col}" class="ol"/><path d="M0,-230 L-40,0 L40,0 Z" fill="#2a1e1a" class="ol"/>
      <path d="M-180,0 L0,-230 L-90,0 Z" fill="rgba(0,0,0,.12)"/>
      <path d="M-150,-36 L150,-36" stroke="${col2}" stroke-width="10"/><path d="M0,-230 L0,-270" stroke="#5a3a1e" stroke-width="7"/>
      <path d="M0,-270 L40,-260 L0,-250 Z" fill="${col2}"/>
      <path d="M-180,0 L-240,30 M180,0 L240,30" stroke="#5a4a3a" stroke-width="3"/>
    </g></g>`;
}
// grain sacks; `bad` sacks are split, with dark spoiled grain spilling out
export function sack(x, y, k, bad = false, id = '') {
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="prop cut-ok"><g ${id ? `id="${id}"` : ''}>
      <path d="M-60,0 C-80,-60 -66,-130 -40,-150 Q0,-170 40,-150 C66,-130 80,-60 60,0 Q0,12 -60,0 Z" fill="${bad ? '#a8906a' : '#c8a878'}" class="ol"/>
      <path d="M-30,-156 Q0,-176 30,-156 L22,-176 Q0,-190 -22,-176 Z" fill="#b8986a" class="ol" style="stroke-width:3"/>
      ${bad ? `<path d="M20,-60 L46,-30 L30,-20 Z" fill="#3a2e1e" class="ol" style="stroke-width:3"/><ellipse cx="70" cy="-4" rx="50" ry="12" fill="#5a4a2e"/><circle cx="56" cy="-10" r="4" fill="#3a2a1a"/><circle cx="84" cy="-8" r="4" fill="#3a2a1a"/><path d="M-40,-90 Q-20,-80 -30,-60" stroke="#6a7a3a" stroke-width="6" fill="none"/>` : `<path d="M-40,-100 Q0,-90 40,-100" stroke="#a8885a" stroke-width="4" fill="none"/>`}
    </g></g>`;
}
// the Indian national flag (saffron, white with the 24-spoke navy Ashoka Chakra, green) on a pole
export function tiranga(id, x, y, k, h = 620) {
  let spokes = '';
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; spokes += `<line x1="0" y1="0" x2="${r1(Math.cos(a) * 24)}" y2="${r1(Math.sin(a) * 24)}" stroke="#0a2a7a" stroke-width="2"/>`; }
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="pole">
      <rect x="-6" y="${-h}" width="12" height="${h}" fill="#d8dce4" class="ol" style="stroke-width:3"/><circle cx="0" cy="${-h - 8}" r="11" fill="#e0b040" class="ol" style="stroke-width:3"/>
      <g transform="translate(6,${-h + 6})"><g id="${id}-flag" data-k="flag">
        <rect x="0" y="0" width="240" height="160" fill="#f4f4f0" class="ol"/><rect x="0" y="0" width="240" height="53.3" fill="#ff9933"/><rect x="0" y="106.7" width="240" height="53.3" fill="#138808"/>
        <rect x="0" y="0" width="240" height="160" fill="none" class="ol" style="stroke-width:3"/>
        <g transform="translate(120,80)"><circle r="25" fill="none" stroke="#0a2a7a" stroke-width="3"/>${spokes}<circle r="5" fill="#0a2a7a"/></g>
      </g></g>
    </g>`;
}
// a modern light tank, side view facing +x (a generic design, not the real vehicle): low sloped hull with side skirts, a faceted
// turret with a bustle, a thick gun with thermal sleeve and muzzle brake, commander's MG, road wheels, drive sprocket and idler.
// Wheels carry class "tw" (spin them), the track run <id>-trk (animate stroke-dashoffset), the tricolour is painted on the turret.
export function tank(id, x, y, k) {
  const spokes = (r) => `<path d="M${-r + 6},0 L${r - 6},0 M0,${-r + 6} L0,${r - 6} M${-r * 0.7},${-r * 0.7} L${r * 0.7},${r * 0.7} M${-r * 0.7},${r * 0.7} L${r * 0.7},${-r * 0.7}" stroke="#4a4a40" stroke-width="4"/>`;
  let wh = '';
  for (let i = 0; i < 6; i++) wh += `<g transform="translate(${-200 + i * 80},-44)"><g class="tw"><circle r="31" fill="#2e2e28" class="ol"/><circle r="22" fill="#4a4a40"/>${spokes(22)}<circle r="8" fill="#8a8a78"/></g></g>`;
  const sprocket = `<g transform="translate(-282,-52)"><g class="tw"><circle r="38" fill="#2e2e28" class="ol"/><circle r="26" fill="#4a4a40"/>${spokes(26)}<circle r="9" fill="#8a8a78"/></g></g>`;
  const idler = `<g transform="translate(284,-50)"><g class="tw"><circle r="34" fill="#2e2e28" class="ol"/><circle r="24" fill="#4a4a40"/>${spokes(24)}<circle r="8" fill="#8a8a78"/></g></g>`;
  const rollers = [-130, -20, 90, 200].map((rx) => `<circle cx="${rx}" cy="-92" r="13" fill="#3a3a32" class="ol" style="stroke-width:3"/>`).join('');
  const skirts = [0, 1, 2, 3, 4].map((i) => `<path d="M${-250 + i * 104},-84 L${-250 + i * 104 + 98},-84 L${-250 + i * 104 + 98},-112 L${-250 + i * 104},-118 Z" fill="${i % 2 ? '#56653a' : '#5c6c40'}" class="ol" style="stroke-width:3"/>`).join('');
  const smoke = [0, 1, 2].map((i) => `<rect x="${112 + i * 14}" y="-248" width="9" height="30" rx="3" fill="#3e4a2c" class="ol" style="stroke-width:2"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="prop"><g id="${id}">
      <ellipse cx="10" cy="2" rx="350" ry="13" fill="rgba(0,0,0,.3)"/>
      <rect x="-326" y="-100" width="652" height="96" rx="46" fill="#23231e" class="ol"/>
      <path id="${id}-trk" d="M-290,-6 L290,-6" stroke="#5e5e4c" stroke-width="9" stroke-dasharray="16 10" fill="none"/>
      <path d="M-290,-98 L290,-98" stroke="#5e5e4c" stroke-width="7" stroke-dasharray="16 10" fill="none" opacity="0.8"/>
      ${wh}${sprocket}${idler}${rollers}
      <path d="M-316,-92 L-304,-142 L248,-144 L350,-104 L338,-90 Z" fill="#5f6e42" class="ol"/>
      ${skirts}
      <path d="M-298,-142 L-286,-156 L236,-158 L322,-124" fill="none" stroke="#8a9a64" stroke-width="5" stroke-linecap="round"/>
      <path d="M248,-144 L350,-104" stroke="#4a5834" stroke-width="5"/>
      <path d="M-120,-150 Q-60,-136 10,-150 Q70,-136 130,-150" stroke="#46543a" stroke-width="4" fill="none" opacity="0.7"/>
      <path d="M-260,-132 q40,-14 80,0 q-20,16 -60,14 Z M60,-132 q50,-14 100,2 q-30,14 -80,12 Z" fill="#4a5834" opacity="0.75"/>
      <path d="M-244,-218 L-248,-160 L-160,-156 L-152,-218 Z" fill="#56653a" class="ol"/>
      <path d="M-236,-206 L-160,-206 M-238,-190 L-158,-190" stroke="#46543a" stroke-width="4"/>
      <path d="M-186,-156 L-166,-214 L-86,-258 L50,-262 L142,-228 L192,-182 L200,-156 Z" fill="#66764a" class="ol"/>
      <path d="M-156,-210 L-84,-250 L48,-254 L138,-224" fill="none" stroke="#9aaa72" stroke-width="5" stroke-linecap="round"/>
      <path d="M-70,-236 q40,-10 80,0 q-26,16 -70,12 Z" fill="#56653a" opacity="0.8"/>
      <path d="M186,-222 L224,-226 L230,-172 L194,-164 Z" fill="#3e4a2c" class="ol"/>
      <g id="${id}-gun">
        <rect x="224" y="-212" width="150" height="26" rx="9" fill="#4a5638" class="ol"/>
        <rect x="372" y="-209" width="170" height="20" rx="7" fill="#58664a" class="ol"/>
        <path d="M400,-208 L400,-190 M440,-208 L440,-190 M480,-208 L480,-190" stroke="#3a4630" stroke-width="5"/>
        <rect x="360" y="-216" width="30" height="32" rx="8" fill="#46523a" class="ol" style="stroke-width:3"/>
        <rect x="536" y="-218" width="38" height="36" rx="7" fill="#2e3826" class="ol"/><path d="M548,-216 L548,-184 M560,-216 L560,-184" stroke="#161a12" stroke-width="4"/>
        <rect x="226" y="-178" width="96" height="9" rx="4" fill="#2a3022" class="ol" style="stroke-width:3"/>
      </g>
      <rect x="60" y="-282" width="62" height="30" rx="7" fill="#46523a" class="ol"/><circle cx="104" cy="-268" r="7" fill="#7aa8c8"/>
      <g transform="translate(-80,-262)"><rect x="-26" y="-26" width="58" height="30" rx="8" fill="#56653a" class="ol"/><rect x="-14" y="-40" width="34" height="16" rx="5" fill="#46523a" class="ol" style="stroke-width:3"/><path d="M6,-34 L58,-40" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M6,-34 L58,-40" stroke="#2a3022" stroke-width="5" stroke-linecap="round"/></g>
      ${smoke}
      <g transform="translate(-140,-206)"><rect width="48" height="9" fill="#ff9933"/><rect y="9" width="48" height="9" fill="#f4f4f0"/><rect y="18" width="48" height="9" fill="#138808"/><rect width="48" height="27" fill="none" class="ol" style="stroke-width:3"/><circle cx="24" cy="13.5" r="3.4" fill="none" stroke="#0a2a7a" stroke-width="1.4"/></g>
      <path d="M-214,-216 L-232,-430" stroke="#3a3a32" stroke-width="4"/>
    </g></g>`;
}
export function lamp(x, y, k = 1) { // a butter lamp
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="prop cut-ok"><circle cx="0" cy="-40" r="90" fill="url(#lampG)" class="lmp"/><path d="M-22,0 L22,0 L16,-22 L-16,-22 Z" fill="#d8a830" class="ol" style="stroke-width:3"/><path d="M0,-24 C-10,-40 -4,-56 0,-64 C4,-56 10,-40 0,-24 Z" fill="#ffd36a"/></g>`;
}
export function horn(x, y, k, flip) { // a Tibetan long horn (dungchen) resting on the ground, blown by a figure at its mouthpiece
  return `<g transform="translate(${x},${y}) scale(${r2(flip ? -k : k)},${r2(k)})" data-k="prop"><path d="M0,0 L420,90" stroke="${OL}" stroke-width="26" stroke-linecap="round"/><path d="M0,0 L420,90" stroke="#c8a040" stroke-width="16" stroke-linecap="round"/>
    <path d="M100,22 L110,24 M220,48 L230,50 M330,72 L340,74" stroke="#8a6a20" stroke-width="20"/><ellipse cx="430" cy="92" rx="18" ry="40" transform="rotate(12 430 92)" fill="#e0b850" class="ol"/></g>`;
}
