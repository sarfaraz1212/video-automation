// Hari Singh Nalwa v5: the props and places of the film (tiger, field cannon, Jamrud fort, the Khyber pass, the Lahore darbar, the jungle clearing,
// the parchment map of the frontier, the Hari Singhi rupee), ported from tools/nalwa-generator.mjs lines 1082-1311. Copied, not imported.
// Changes: the reel restyle hooks (KEEP / MILD) are the identity, tr() returns the Hindi text, khanda() is the kit's, and the blocks are exported at the bottom.
import { OL, rng, r1, r2, khanda } from '../rig.mjs';
import { rays } from '../engine.mjs';
const KBLUE = '#1f3a8a', SAFF = '#f0902a';
const REEL = false;                       // the generator's vertical-reel restyle is not used here
const KEEP = (s) => s, MILD = (s) => s, tr = (s) => s;
const vortex = () => '';                  // reel-only
// the two small helpers the backgrounds use (generator lines 768-778)
function ridge(y, amp, seed, fill, step = 60) {
  const R = rng(seed);
  let d = `M-300,2300 L-300,${y}`;
  for (let x = -300; x <= 1380; x += step) d += ` L${x},${r1(y - R() * amp)}`;
  return `<path d="${d} L1380,2300 Z" fill="${fill}"/>`;
}
function stars(n, seed, yMax) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${r1(R() * 1080)}" cy="${r1(R() * yMax)}" r="${r1(1 + R() * 2.2)}" fill="#ffffff" opacity="${(0.3 + R() * 0.6).toFixed(2)}"/>`;
  return s;
}

function tiger(id, x, y, k, flip) {
  const fur = '#e8862a', dark = '#2b1a14', cream = '#fbe8c8';
  const leg = (lid, lx, back) => `<g transform="translate(${lx},-96)"><g id="${lid}"><rect x="-17" y="0" width="34" height="98" rx="16" fill="${fur}" class="ol"/><ellipse cx="${back ? -4 : 6}" cy="96" rx="24" ry="12" fill="${cream}" class="ol"/></g></g>`;
  const stripes = [-110, -70, -30, 10, 50, 90].map((sx, i) => `<path d="M${sx},-170 Q${sx + 14},-140 ${sx + 4},${-116 + (i % 2) * 8}" fill="none" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`).join('');
  return KEEP(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      <path d="M-150,-130 C-210,-140 -240,-200 -220,-250 C-214,-230 -200,-214 -180,-210" fill="none" stroke="${OL}" stroke-width="22" stroke-linecap="round"/>
      <path d="M-150,-130 C-210,-140 -240,-200 -220,-250 C-214,-230 -200,-214 -180,-210" fill="none" stroke="${fur}" stroke-width="13" stroke-linecap="round"/>
      ${leg(`${id}-lb2`, -96, true)}${leg(`${id}-lf2`, 96, false)}
      <ellipse cx="0" cy="-128" rx="158" ry="62" fill="${fur}" class="ol"/>
      <path d="M-120,-96 Q0,-62 120,-96 Q60,-70 0,-68 Q-60,-70 -120,-96 Z" fill="${cream}"/>
      ${stripes}
      ${leg(`${id}-lb`, -120, true)}${leg(`${id}-lf`, 118, false)}
      <g transform="translate(176,-158)"><g id="${id}-head">
        <path d="M-40,-46 L-30,-80 L-10,-54 Z M24,-54 L40,-80 L48,-44 Z" fill="${fur}" class="ol"/>
        <circle r="62" fill="${fur}" class="ol"/>
        <path d="M-50,-10 L-34,-14 M-54,10 L-36,4 M44,-20 L58,-28" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>
        <path d="M-14,-58 L-8,-36 M4,-60 L6,-38" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="34" cy="14" rx="36" ry="28" fill="${cream}" class="ol" style="stroke-width:3"/>
        <path d="M54,0 L66,6 L56,14 Z" fill="${dark}"/>
        <path d="M-2,-22 L22,-18" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="10" cy="-12" rx="9" ry="6" fill="#f6e04a" class="ol" style="stroke-width:2"/><circle cx="12" cy="-12" r="3.5" fill="${dark}"/>
        <g id="${id}-jaw"><path d="M14,30 Q40,58 68,26 Q46,36 14,30 Z" fill="#7a1a1a" class="ol" style="stroke-width:3"/><path d="M28,32 L32,44 L36,33 M52,32 L55,42 L58,30" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/></g>
      </g></g>
    </g></g>`);
}
// ---- a field cannon facing +x (wheels at 0,0); muzzle near (196,-120) ----
function cannon(id, x, y, k, flip) {
  let spokes = '';
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; spokes += `<line x1="0" y1="0" x2="${r1(Math.cos(a) * 54)}" y2="${r1(Math.sin(a) * 54)}" stroke="${OL}" stroke-width="5"/>`; }
  return MILD(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      <path d="M-150,-10 L-20,-70 L10,-50 L-140,10 Z" fill="#6a3a1e" class="ol"/>
      <g id="${id}-barrel"><g transform="rotate(-12)">
        <rect x="-70" y="-108" width="250" height="44" rx="20" fill="#9a6a2a" class="ol"/>
        <rect x="170" y="-114" width="22" height="56" rx="6" fill="#b8843a" class="ol"/>
        <path d="M-40,-108 L-40,-64 M40,-108 L40,-64 M110,-108 L110,-64" stroke="#e0b040" stroke-width="5"/>
        <circle cx="-74" cy="-86" r="16" fill="#9a6a2a" class="ol"/>
      </g></g>
      <g transform="translate(-10,-36)"><circle r="62" fill="none" stroke="${OL}" stroke-width="14"/><circle r="62" fill="none" stroke="#8a5a2a" stroke-width="7"/>${spokes}<circle r="14" fill="#e0b040" class="ol"/></g>
      <g transform="translate(206,-160)"><g id="${id}-fl" opacity="0"><circle r="70" fill="url(#flashG)"/><path d="M0,-16 L70,0 L0,16 Z" fill="#fff2b0"/></g></g>
    </g></g>`);
}
// world position of a cannon's muzzle
const muzzle = (x, y, k, flip) => [x + (flip ? -1 : 1) * 206 * k, y - 160 * k];
// a smoke cloud of soft puffs, hidden until puffed
function smoke(id, x, y, k, n = 5, seed = 1, grad = 'smokeG') {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${r1((R() - 0.5) * 120)}" cy="${r1((R() - 0.5) * 60)}" r="${r1(50 + R() * 50)}" fill="url(#${grad})"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)})"><g id="${id}" opacity="0"><g transform="scale(${k})">${s}</g></g></g>`;
}
// muzzle flashes (hidden), one per point
const flashes = (pre, pts, r = 34) => pts.map(([x, y], i) => `<g transform="translate(${r1(x)},${r1(y)})"><g id="${pre}${i}" opacity="0"><circle r="${r}" fill="url(#flashG)"/></g></g>`).join('');

// ---- the Nishan Sahib: saffron pennant with a respectfully drawn Khanda, on a tall pole ----
function nishan(id, x, y, k, flip) {
  return KEEP(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})">
      <rect x="-8" y="-640" width="16" height="640" fill="${KBLUE}" class="ol" style="stroke-width:4"/>
      <path d="M0,-640 L-10,-664 L0,-700 L10,-664 Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/>
      <g transform="translate(8,-630)"><g id="${id}-flag">
        <path d="M0,0 Q110,26 240,56 Q120,80 0,128 Z" fill="${SAFF}" class="ol"/>
        <g transform="translate(78,60)">${khanda(0.42)}</g>
      </g></g>
    </g>`);
}
// an Afghan army standard: plain green with a white border, no text
function bannerA(id, x, y, k, flip, col = '#2e6a3a') {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})">
      <rect x="-7" y="-560" width="14" height="560" fill="#5a3a1e" class="ol" style="stroke-width:4"/><circle cx="0" cy="-566" r="12" fill="#e0b040" class="ol" style="stroke-width:3"/>
      <g transform="translate(7,-550)"><g id="${id}-flag"><path d="M0,0 L170,10 L150,60 L170,110 L0,118 Z" fill="${col}" class="ol"/><path d="M10,10 L156,18 L140,60 L156,102 L10,108" fill="none" stroke="#f4f0e4" stroke-width="5"/></g></g>
    </g>`;
}

// ---- Jamrud fort: mud-brick walls, two round bastions, a tall central burj, a gate with doors ----
function fortJamrudDraw(id, x, y, k) {
  const brick = '#b8865a', brickSh = '#946a44', top = '#c89868';
  const merlons = (x0, x1, yy) => { let s = ''; for (let xx = x0; xx < x1; xx += 44) s += `<rect x="${xx}" y="${yy - 26}" width="28" height="28" fill="${top}" class="ol" style="stroke-width:3"/>`; return s; };
  const courses = (x0, x1, y0, y1) => { let s = ''; for (let yy = y0 + 30; yy < y1; yy += 30) s += `<path d="M${x0},${yy} L${x1},${yy}" stroke="${brickSh}" stroke-width="2.5" opacity="0.7"/>`; return s; };
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><g id="${id}">
      <rect x="-90" y="-560" width="180" height="380" fill="${brick}" class="ol"/>${courses(-90, 90, -560, -180)}${merlons(-86, 90, -560)}
      <rect x="-34" y="-500" width="20" height="36" rx="10" fill="#3a2418"/><rect x="14" y="-500" width="20" height="36" rx="10" fill="#3a2418"/>
      <rect x="-420" y="-300" width="840" height="300" fill="${brick}" class="ol"/>${courses(-420, 420, -300, 0)}${merlons(-416, 420, -300)}
      ${[-1, 1].map((sd) => `<path d="M${sd * 420 - 80},0 L${sd * 420 - 70},-360 Q${sd * 420},-384 ${sd * 420 + 70},-360 L${sd * 420 + 80},0 Z" fill="${brick}" class="ol"/>${courses(sd * 420 - 76, sd * 420 + 76, -350, 0)}
        ${merlons(sd * 420 - 70, sd * 420 + 74, -362)}<rect x="${sd * 420 - 10}" y="-260" width="20" height="40" rx="10" fill="#3a2418"/>`).join('')}
      <path d="M-80,0 L-80,-150 Q0,-230 80,-150 L80,0 Z" fill="#3a2418" class="ol"/>
      <g id="${id}-doorL"><path d="M-74,0 L-74,-148 Q-40,-190 0,-196 L0,0 Z" fill="#7a4a24" class="ol" style="stroke-width:4"/>${[-56, -36, -16].map((xx) => `<path d="M${xx},-170 L${xx},0" stroke="#5a3418" stroke-width="3"/>`).join('')}<circle cx="-14" cy="-80" r="6" fill="#e0b040"/></g>
      <g id="${id}-doorR"><path d="M74,0 L74,-148 Q40,-190 0,-196 L0,0 Z" fill="#7a4a24" class="ol" style="stroke-width:4"/>${[56, 36, 16].map((xx) => `<path d="M${xx},-170 L${xx},0" stroke="#5a3418" stroke-width="3"/>`).join('')}<circle cx="14" cy="-80" r="6" fill="#e0b040"/></g>
    </g></g>`;
}

// ---- the map: parchment, mountains, rivers, cities (lon/lat projected into the frame) ----
const MAPP = (lon, lat) => [r1(50 + (lon - 68.5) * 130), r1(360 + (35.5 - lat) * 175)];
const CITY = { kabul: [69.17, 34.53, 'काबुल'], khyber: [71.1, 34.1, 'ख़ैबर'], jamrud: [71.38, 34.0, 'जमरूद'], peshawar: [71.58, 34.01, 'पेशावर'], nowshera: [71.97, 34.0, 'नौशेरा'],
  attock: [72.36, 33.77, 'अटक'], kashmir: [74.8, 34.08, 'कश्मीर'], gujranwala: [74.19, 32.16, 'गुजरांवाला'], lahore: [74.34, 31.55, 'लाहौर'], kasur: [74.45, 31.12, 'क़सूर'], multan: [71.47, 30.2, 'मुल्तान'] };
const cityXY = (c) => MAPP(CITY[c][0], CITY[c][1]);
function mapBase(pre) {
  const R = rng(77);
  let blot = '';
  for (let i = 0; i < 14; i++) blot += `<circle cx="${r1(R() * 1080)}" cy="${r1(300 + R() * 1400)}" r="${r1(60 + R() * 140)}" fill="#c8a46a" opacity="${(0.06 + R() * 0.08).toFixed(2)}"/>`;
  let mts = '';
  for (let i = 0; i < 26; i++) {
    const lon = 68.8 + R() * 7, lat = 34.6 + R() * 0.9 + (lon > 73 ? 0 : -0.1), [mx, my] = MAPP(lon, lat), h = 40 + R() * 40;
    mts += `<path d="M${r1(mx - h * 0.8)},${my} L${mx},${r1(my - h)} L${r1(mx + h * 0.8)},${my} Z" fill="#a88a5a" stroke="#6a4a2a" stroke-width="3"/><path d="M${r1(mx - h * 0.25)},${r1(my - h * 0.7)} L${mx},${r1(my - h)} L${r1(mx + h * 0.25)},${r1(my - h * 0.7)} Z" fill="#f4efe4"/>`;
  }
  const river = (pts) => `<path d="M${pts.map((p) => MAPP(p[0], p[1]).join(',')).join(' L')}" fill="none" stroke="#5a7a9a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>`;
  const rivers = river([[69.17, 34.53], [70.45, 34.42], [71.1, 34.12], [71.58, 34.05], [71.97, 34.02], [72.36, 33.86]]) // Kabul river
    + river([[72.6, 35.4], [72.4, 34.6], [72.36, 33.86], [71.9, 33.0], [71.3, 32.0], [70.9, 30.6], [70.6, 29.6]]) // Indus
    + river([[75.4, 34.2], [74.4, 34.2], [73.6, 33.4], [73.3, 32.6], [72.4, 31.5], [71.8, 30.6]]) // Jhelum
    + river([[75.6, 32.9], [74.6, 32.5], [73.6, 31.6], [72.6, 30.8], [71.8, 30.4]]) // Chenab
    + river([[76.0, 32.6], [74.9, 31.9], [74.34, 31.62], [73.2, 30.8], [72.2, 30.4]]); // Ravi
  const cities = Object.entries(CITY).filter(([c]) => c !== 'khyber').map(([c, [lo, la, nm]]) => {
    const [cx, cy] = MAPP(lo, la);
    const [anc, dx, dy] = { kabul: ['end', -18, 12], jamrud: ['end', -16, 40], peshawar: ['end', -12, -42], nowshera: ['start', 14, -20], attock: ['start', 18, 34],
      kashmir: ['start', 18, -16], gujranwala: ['start', 18, 12], lahore: ['start', 20, 12], kasur: ['start', 18, 16], multan: ['end', -18, 12] }[c];
    return `<g id="${pre}-c-${c}"><circle cx="${cx}" cy="${cy}" r="11" fill="#5a2a14" stroke="#f4e8cc" stroke-width="3"/>
      <text x="${r1(cx + dx)}" y="${r1(cy + dy)}" text-anchor="${anc}" font-family="Mukta" font-weight="600" font-size="34" fill="#4a2410">${nm}</text></g>`;
  }).join('');
  const [kx, ky] = cityXY('khyber');
  return `<rect x="-300" y="-300" width="1680" height="2520" fill="#ead6aa"/>
      ${blot}
      <rect x="30" y="250" width="1020" height="1300" fill="none" stroke="#8a5a2a" stroke-width="6"/><rect x="44" y="264" width="992" height="1272" fill="none" stroke="#8a5a2a" stroke-width="2"/>
      ${mts}${rivers}
      <text x="70" y="820" font-family="Mukta" font-weight="600" font-size="38" fill="#6a4a2a" opacity="0.8">अफ़ग़ानिस्तान</text>
      <text x="560" y="1110" font-family="Mukta" font-weight="600" font-size="44" fill="#6a4a2a" opacity="0.8">पंजाब</text>
      <path d="M${kx - 16},${ky - 10} L${kx + 16},${ky + 10} M${kx - 16},${ky + 10} L${kx + 16},${ky - 10}" stroke="#5a2a14" stroke-width="5"/>
      <text x="${kx - 26}" y="${ky + 16}" text-anchor="end" font-family="Mukta" font-weight="600" font-size="30" fill="#5a2a14">ख़ैबर दर्रा</text>
      ${cities}`;
}
// crossed swords: a victory marker on the map
const swordsMark = (id, x, y, k = 1) => `<g transform="translate(${r1(x)},${r1(y)})"><g id="${id}" opacity="0"><g transform="scale(${k})">
      <circle r="38" fill="${SAFF}" opacity="0.35"/>
      ${[-1, 1].map((sd) => `<g transform="rotate(${sd * 40})"><path d="M-4,-36 L4,-36 L4,24 L0,32 L-4,24 Z" fill="#f4f6fa" stroke="${OL}" stroke-width="3"/><rect x="-12" y="20" width="24" height="6" fill="#e0b040"/></g>`).join('')}
    </g></g></g>`;

// ---- the Hari Singhi rupee (stylised: Persian-style flourishes, no exact replica) ----
function coin(id, x, y, r) {
  const R = rng(5);
  let squig = '';
  for (let i = 0; i < 5; i++) {
    const yy = -r * 0.45 + i * r * 0.22, w = r * (0.75 - Math.abs(i - 2) * 0.12);
    squig += `<path d="M${r1(-w)},${r1(yy)} q${r1(w * 0.25)},${r1(-r * 0.12)} ${r1(w * 0.5)},0 t${r1(w * 0.5)},0 t${r1(w * 0.5)},0 t${r1(w * 0.5)},0" fill="none" stroke="#7a6a3a" stroke-width="${r1(r * 0.03)}" stroke-linecap="round"/>`;
  }
  let dots = '';
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; dots += `<circle cx="${r1(Math.cos(a) * r * 0.86)}" cy="${r1(Math.sin(a) * r * 0.86)}" r="${r1(r * 0.025)}" fill="#8a7a4a"/>`; }
  return KEEP(`<g transform="translate(${r1(x)},${r1(y)})"><g id="${id}" opacity="0"><g id="${id}-flip">
      <circle r="${r * 1.25}" fill="url(#glowL)" opacity="0.6"/>
      <circle r="${r}" fill="#d8d4c4" class="ol"/><circle r="${r * 0.92}" fill="#e8e4d4"/>
      <circle r="${r * 0.92}" fill="none" stroke="#f0c04a" stroke-width="${r1(r * 0.05)}" opacity="0.5"/>
      ${dots}${squig}
      <path d="M${r1(-r * 0.6)},${r1(r * 0.12)} L${r1(r * 0.6)},${r1(r * 0.12)}" stroke="#7a6a3a" stroke-width="${r1(r * 0.025)}"/>
      <ellipse cx="${r1(-r * 0.35)}" cy="${r1(-r * 0.45)}" rx="${r1(r * 0.3)}" ry="${r1(r * 0.12)}" fill="#ffffff" opacity="0.35" transform="rotate(-30 ${r1(-r * 0.35)} ${r1(-r * 0.45)})"/>
    </g></g></g>`);
}

// ---- settings ----
// the Khyber Pass at dusk: violet-orange sky, steep ochre cliffs left and right, a road winding up into the gap
function khyberBg(pre, o = {}) {
  const sky = o.sky || (REEL ? ['#040a1e', '#0c2140', '#1f5a66', '#e0703a'] : ['#2a1a4a', '#7a3a5a', '#e0703a', '#f6b45a']);
  // a cliff wall: a jagged edge from the top outer corner down to the road at (xe, ye), then straight down
  const cliff = (side, xe, ye, col, colSh, seed) => {
    const R = rng(seed), sd = side === 'L' ? 1 : -1, x0 = side === 'L' ? -300 : 1380, y0 = o.cliffTop || 240;
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([r1(x0 + (xe - x0) * t + (i % 2 ? 1 : -1) * sd * R() * 34), r1(y0 + (ye - y0) * Math.pow(t, 1.35) + (R() - 0.5) * 40)]); }
    const d = `M${x0},2300 L${x0},${y0} ` + pts.map((p) => `L${p[0]},${p[1]}`).join(' ') + ` L${r1(xe - sd * 30)},2300 Z`;
    let strata = '';
    for (let i = 0; i < 9; i++) { const yy = y0 + 120 + i * 150; strata += `<path d="M${x0},${yy} L${r1(xe + sd * 40)},${r1(yy + 220 + i * 10)}" stroke="${colSh}" stroke-width="${8 + (i % 3) * 4}" opacity="0.55"/>`; }
    // the face turned toward the gap catches the dusk light
    const litPts = pts.map((p) => [r1(p[0] - sd * 80), r1(p[1] + 30)]).reverse();
    const litD = `M${pts.map((p) => p.join(',')).join(' L')} L${litPts.map((p) => p.join(',')).join(' L')} Z`;
    return `<clipPath id="${pre}-cl${side}"><path d="${d}"/></clipPath>
      <path d="${d}" fill="${col}" class="ol"/>
      <g clip-path="url(#${pre}-cl${side})">${strata}<path d="${litD}" fill="#f6b070" opacity="0.3"/></g>`;
  };
  return `<linearGradient id="${pre}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="0.4" stop-color="${sky[1]}"/><stop offset="0.75" stop-color="${sky[2]}"/><stop offset="1" stop-color="${sky[3]}"/></linearGradient>
      <rect x="-300" y="-300" width="1680" height="2520" fill="url(#${pre}-sky)"/>
      ${REEL ? stars(60, 4011, 900) + vortex(pre + '-vx', 540, o.vxY || 360, 640, { beamTo: o.beamTo }) : ''}
      ${o.sun === false ? '' : `<circle cx="540" cy="${o.sunY || 980}" r="260" fill="url(#sunG)" opacity="0.8"/><circle cx="540" cy="${o.sunY || 980}" r="90" fill="#fff0c0" opacity="0.9"/>`}
      ${o.mid || ''}
      ${ridge(1000, 160, 401, '#8a5a6a', 70)}
      ${ridge(1080, 120, 402, '#a0604a', 60)}
      ${cliff('L', 430, 1240, '#b06a3a', '#8a4a24', 403)}
      ${cliff('R', 650, 1220, '#a85e34', '#7a4020', 404)}
      <path d="M440,2300 C500,1900 380,1700 500,1450 C540,1350 560,1240 540,1120 L560,1120 C590,1250 580,1360 560,1460 C470,1700 620,1900 700,2300 Z" fill="#d8a46a" class="ol"/>
      <ellipse cx="540" cy="1250" rx="700" ry="200" fill="url(#dustG)" opacity="0.6"/>`;
}
// the Lahore darbar: marble floor, cusped gold arches, the throne
function darbarBg(pre) {
  const arch = (cx, w, h, yb) => `<path d="M${cx - w},${yb} L${cx - w},${yb - h * 0.6} Q${cx - w},${yb - h * 0.9} ${cx - w * 0.5},${yb - h * 0.95} Q${cx - w * 0.2},${yb - h} ${cx},${yb - h * 1.12} Q${cx + w * 0.2},${yb - h} ${cx + w * 0.5},${yb - h * 0.95} Q${cx + w},${yb - h * 0.9} ${cx + w},${yb - h * 0.6} L${cx + w},${yb}" fill="#5a2a3a" stroke="#e0b040" stroke-width="14"/>`;
  return `<linearGradient id="${pre}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${REEL ? '#8a8070' : '#f4ead8'}"/><stop offset="1" stop-color="${REEL ? '#b0a080' : '#e0cfae'}"/></linearGradient>
      <rect x="-300" y="-300" width="1680" height="2520" fill="url(#${pre}-wall)"/>
      ${arch(540, 300, 900, 1500)}${arch(70, 170, 640, 1500)}${arch(1010, 170, 640, 1500)}
      <path d="M260,1500 L260,560 M820,1500 L820,560 M-120,1500 L-120,700 M1200,1500 L1200,700" stroke="#e8dcc0" stroke-width="60"/>
      <path d="M260,1500 L260,560 M820,1500 L820,560" stroke="#d4c2a0" stroke-width="60" stroke-dasharray="4 60" opacity="0.5"/>
      ${[260, 820].map((x) => `<rect x="${x - 44}" y="530" width="88" height="40" fill="#e0b040" class="ol"/><rect x="${x - 44}" y="1470" width="88" height="40" fill="#e0b040" class="ol"/>`).join('')}
      <rect x="-300" y="1500" width="1680" height="800" fill="#e8dcc8"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M-300,${1540 + i * 70} L1380,${1540 + i * 70}" stroke="#cdbb98" stroke-width="3"/>`).join('')}
      <path d="M300,2300 L420,1500 L660,1500 L780,2300 Z" fill="#a8243a"/><path d="M330,2300 L440,1500 M750,2300 L640,1500" stroke="#e0b040" stroke-width="8"/>
      <g opacity="0.55">${[[150, 400], [930, 400], [540, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="80" fill="url(#lampG)"/><circle cx="${x}" cy="${y}" r="12" fill="#fff2c0"/>`).join('')}</g>`;
}
// a golden throne with cushion, centred at x, seat at y
const throne = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})">
      <path d="M-210,0 L-210,-470 Q-210,-560 -120,-580 Q0,-640 120,-580 Q210,-560 210,-470 L210,0 Z" fill="#e0b040" class="ol"/>
      <path d="M-170,-40 L-170,-440 Q-170,-520 -100,-536 Q0,-586 100,-536 Q170,-520 170,-440 L170,-40 Z" fill="#a8243a" class="ol" style="stroke-width:4"/>
      ${[-140, 0, 140].map((cx) => `<circle cx="${cx}" cy="-560" r="14" fill="#c8283a" class="ol" style="stroke-width:3"/>`).join('')}
      <path d="M-260,0 L-240,-60 L240,-60 L260,0 Z" fill="#c9962a" class="ol"/><rect x="-250" y="0" width="500" height="60" fill="#e0b040" class="ol"/>
      <ellipse cx="0" cy="-70" rx="230" ry="34" fill="#c8283a" class="ol"/>
    </g>`;
// a jungle clearing for the hunt
function jungleBg(pre) {
  const R = rng(611);
  let grass = '', trunks = '', canopy = '';
  for (let i = 0; i < 9; i++) { const x = r1(-60 + i * 140 + (R() - 0.5) * 60), w = r1(40 + R() * 40); trunks += `<path d="M${x - w / 2},1700 C${x - w / 2 + 10},1200 ${x - w / 3},900 ${x - 10},300 L${x + 10},300 C${x + w / 3},900 ${x + w / 2 - 10},1200 ${x + w / 2},1700 Z" fill="${i % 2 ? '#4a3420' : '#5a4028'}" opacity="${i % 3 === 0 ? 1 : 0.55}"/>`; }
  for (let i = 0; i < 16; i++) canopy += `<circle cx="${r1(R() * 1180 - 50)}" cy="${r1(120 + R() * 380)}" r="${r1(120 + R() * 110)}" fill="${['#2a5a2a', '#3a6a2a', '#1f4a24'][i % 3]}"/>`;
  for (let i = 0; i < 70; i++) { const x = r1(R() * 1180 - 50), h = r1(80 + R() * 140), y = r1(1580 + R() * 360); grass += `<path d="M${x},${y} Q${r1(x + (R() - 0.5) * 50)},${r1(y - h * 0.6)} ${r1(x + (R() - 0.5) * 70)},${r1(y - h)}" fill="none" stroke="${['#6a8a2a', '#8aa03a', '#4a6a24'][i % 3]}" stroke-width="${r1(6 + R() * 6)}" stroke-linecap="round"/>`; }
  return `<linearGradient id="${pre}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ac8a0"/><stop offset="1" stop-color="#e8d8a0"/></linearGradient>
      <rect x="-300" y="-300" width="1680" height="2520" fill="url(#${pre}-sky)"/>
      ${trunks}${canopy}
      <rect x="-300" y="1600" width="1680" height="700" fill="#8a7a3a"/>
      <path d="M-300,1640 Q540,1600 1380,1650 L1380,2300 L-300,2300 Z" fill="#a08a44"/>
      ${grass}
      ${rays(pre + '-sun', 300, -200, 10, 2200, '#fff8d0', 0.12, 0.03)}`;
}


// ======================= the blocks =======================
// the tiger of the hunt, side view facing right, paws at (0,0)
export const nalwaTiger = (id, x, y, k = 1, flip = false) => tiger(id, x, y, k, flip);
// a field cannon facing right, wheels at (0,0), muzzle near (196,-120) at scale 1
export const nalwaCannon = (id, x, y, k = 1, flip = false) => cannon(id, x, y, k, flip);
// the Nishan Sahib of the Nalwa film: saffron pennant with a khanda on a tall blue pole
export const nalwaNishan = (id, x, y, k = 1, flip = false) => nishan(id, x, y, k, flip);
// an Afghan army standard: plain green with a white border, no text
export const afghanBanner = (id, x, y, k = 1, flip = false, col) => bannerA(id, x, y, k, flip, col);
// Jamrud fort: mud-brick walls, two round bastions, a tall central burj and a gate with doors; base at y
export const fortJamrud = (id, x, y, k = 1) => fortJamrudDraw(id, x, y, k);
// the parchment map of the frontier: mountains, the Indus and Kabul rivers, cities (lon/lat projected into the frame); pre = id prefix
export const nalwaMap = (pre) => mapBase(pre);
// crossed swords: a victory marker on the map
export const nalwaSwordsMark = (id, x, y, k = 1) => swordsMark(id, x, y, k);
// the Hari Singhi rupee (stylised): a coin face with Persian-style flourishes
export const hariSinghiRupee = (id, x, y, r) => coin(id, x, y, r);
// the Khyber Pass at dusk: violet-orange sky, steep ochre cliffs left and right, a road winding up into the gap
export const nalwaKhyberBg = (pre, o = {}) => khyberBg(pre, o);
// the Lahore darbar: marble floor, cusped gold arches
export const nalwaDarbarBg = (pre) => darbarBg(pre);
// a golden throne with cushion, centred at x, seat at y
export const nalwaThrone = (x, y, k = 1) => throne(x, y, k);
// a jungle clearing for the hunt: tall trunks, canopy, tall grass and light shafts
export const nalwaJungleBg = (pre) => jungleBg(pre);
