// Hari Singh Nalwa — flat cartoon "puppet" style, same engine as Lakshmana vs Indrajit (shorts-generator.mjs).
// Usage: node nalwa-generator.mjs <projectDir> [hi|en]
import { writeFileSync, mkdirSync, readdirSync, unlinkSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const OUT = process.argv[2];
const LANG = process.argv.slice(3).find((a) => !a.startsWith('--')) || 'hi';
// --reel: the painterly night restyle after the Instagram reference reel (dark blue + teal-green, vortex skies, mist,
// rim-lit characters, warm fires against a cool world). Without the flag the generator builds the flat puppet cut (v5).
const REEL = process.argv.includes('--reel');
const EN = {
  'हरिया आ जाएगा!': 'Hariya is coming!', 'ख़ैबर दर्रा': 'The Khyber Pass', 'शेर-ए-पंजाब का दरबार': 'Court of the Lion of Punjab', 'बाघमार': 'Tiger-killer',
  'हरि सिंह नलुआ': 'Hari Singh Nalua', 'जीत का सिलसिला': 'Victory after victory', 'हरि सिंही रुपैया': 'The Hari Singhi rupee', 'नौशेरा · 1823': 'Nowshera · 1823',
  'पेशावर · 1834': 'Peshawar · 1834', 'उम्र सिर्फ़ 15 साल': 'Only 15 years old', '20+ बड़ी जंगें': '20+ major battles', 'जमरूद का क़िला': 'Jamrud Fort', 'घेराबंदी': 'The siege', 'आख़िरी हुक्म': 'The last order', 'हरिया': 'Hariya',
  'वाहेगुरु जी का ख़ालसा': 'Waheguru Ji Ka Khalsa', 'महमूद ग़ज़नवी · 1001': 'Mahmud of Ghazni · 1001', 'बाबर · 1526': 'Babur · 1526',
  'नादिर शाह · 1739': 'Nadir Shah · 1739', 'अहमद शाह अब्दाली · 1761': 'Ahmad Shah Abdali · 1761', 'वाहेगुरु जी की फ़तह': 'Waheguru Ji Ki Fateh', 'क़िला नहीं गिरा': 'The fort held',
};
const tr = (s) => (LANG === 'en' ? EN[s] ?? s : s);
// --audio-only: write the timing, voice and sound-effect tracks to <project>/v7work/audio.json and touch nothing else
// (tools/nalwa-v7.mjs builds the painted v7 cut on exactly this audio)
const AUDIO_ONLY = process.argv.includes('--audio-only');
mkdirSync(join(OUT, 'compositions'), { recursive: true });
if (!AUDIO_ONLY) for (const f of readdirSync(join(OUT, 'compositions'))) if (f.endsWith('.html')) unlinkSync(join(OUT, 'compositions', f));

// ---------------- utils ----------------
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const r1 = (n) => Math.round(n * 10) / 10;
const deg = (a) => (a * 180) / Math.PI;
const rad = (d) => (d * Math.PI) / 180;
const norm = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
const thetaOf = (vx, vy) => deg(Math.atan2(-vx, vy)); // rig angle: 0 = arm hanging down
const OL = '#2b1a14';

// ---------------- reel restyle: colour remap ----------------
// Environments are remapped to the reel's night palette (indigo shadows -> teal mids -> mint highlights, greens -> vivid
// teal-green); warm light sources (fire, lamps, saffron, gold) keep their colour so they glow against the cool world.
// Characters and sacred symbols are wrapped in <!--K--> (keep) and soldiers/horses in <!--M--> (mild remap).
const KEEP = (s) => (REEL ? `<!--K-->${s}<!--/K-->` : s);
const MILD = (s) => (REEL ? `<!--M-->${s}<!--/M-->` : s);
function hex2rgb(h) { h = h.slice(1); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); }
const rgb2hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
function rgb2hsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function hsl2rgb([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r + m, g + m, b + m];
}
function reelColor(hex, k = 1) {
  const rgb = hex2rgb(hex), [h, s, l] = rgb2hsl(rgb);
  if (h >= 12 && h <= 62 && s >= 0.7 && l >= 0.5) return hex; // fire, lamplight, saffron, gold
  const green = h >= 70 && h <= 175 && s > 0.15;
  const H = green ? 152 + (h - 120) * 0.15 : 228 - 60 * l;    // dark -> indigo, light -> mint
  // light surfaces (parchment, marble) go misty grey-teal rather than bright cyan
  const S = green ? Math.min(0.9, s * 0.9 + 0.25) : Math.min(0.75, s * 0.55 + 0.18) * (1 - 0.45 * l);
  const L = Math.pow(l, 1.4) * 0.72 + 0.03;                    // deeper shadows, dimmer highlights
  const n = hsl2rgb([H, S, L]);
  return rgb2hex(rgb.map((v, i) => v + (n[i] - v) * k));
}
// remap every colour literal in an svg string, honouring the K / M markers (nestable)
function reelRemap(svg) {
  if (!REEL) return svg;
  const parts = svg.split(/(<!--\/?[KM]-->)/);
  const stack = ['E'];
  return parts.map((p) => {
    const m = p.match(/^<!--(\/?)([KM])-->$/);
    if (m) { if (m[1]) stack.pop(); else stack.push(m[2]); return ''; }
    const mode = stack[stack.length - 1];
    if (mode === 'K') return p;
    return p.replace(/(?<=["': ,=])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])/g, (c) => reelColor(c, mode === 'M' ? 0.45 : 1));
  }).join('');
}

// ---------------- sound cues (absolute film time) ----------------
// [file, peak time inside the file, file duration]
const SFX = {
  whoosh: ['sfx_001', 0.162, 0.575], bow: ['sfx_002', 0.103, 1.0], energy: ['sfx_003', 0.722, 1.821], thunder: ['sfx_005', 1.294, 13.466],
  glow: ['sfx_007', 0.027, 1.802], riser: ['sfx_008', 3.472, 10.032], quake: ['sfx_009', 1.839, 7.24], deep: ['sfx_011', 0.649, 3.156],
  clash: ['sfx_012', 0.012, 0.729], thud: ['sfx_014', 0.052, 0.554], clang: ['sfx_015', 0.039, 1.387], shatter: ['sfx_016', 0.039, 0.436],
  swell: ['sfx_017', 1.986, 2.592], baby: ['sfx_019', 7.031, 10.837], chain: ['sfx_020', 2.12, 2.517], volley: ['sfx_022', 2.511, 9.437],
  spell: ['sfx_023', 0.175, 0.857], charge: ['sfx_024', 0.282, 1.1], monkey: ['sfx_025', 0.867, 4.62],
  sparkle: ['sfx_007', 0.027, 1.802], fire: ['sfx_006', 2.066, 5.559],
  // Hari Singh Nalwa (all CC0, see CREDITS.txt); beds (gallopBed, drumBed, windBed, yellBed) start at the cue instead of peaking on it
  gallop: ['nw_gallop', 1.627, 16.514], gallopBed: ['nw_gallop', 0, 16.514], neigh: ['sfx_028', 0.995, 2.276],
  volley: ['nw_volley', 1.32, 10.121], musket: ['nw_musket', 0.721, 2.4], cannon: ['nw_cannon', 0.014, 1.622], cannon2: ['nw_cannon2', 0.508, 8.42],
  boom: ['sfx_030', 0.1, 0.8], drum: ['nw_drums', 7.197, 18.692], drumBed: ['nw_drums', 0, 18.692], tiger: ['nw_tiger', 1.589, 11.355],
  yell: ['nw_yell', 3.816, 15.743], yellBed: ['nw_yell', 0, 15.743], windBed: ['nw_wind', 0, 19.974], stone: ['nw_stone', 0.002, 1.493],
  brick: ['nw_brick', 0.816, 3.429], slash: ['nw_slash', 0.077, 0.325], coin: ['sfx_033', 0.039, 0.801], unsheath: ['sfx_034', 0.186, 1.013],
  gate: ['sfx_035', 0.059, 2.116],
};
// scene order and lengths; OFF (absolute start of each scene) is derived from them
// the closing "Waheguru Ji Ka Khalsa" card (n11) is the owner's call: set FATEH = false to end on the name reveal
const FATEH = true;
const ORDER = ['hook', 'khyber', 'baghmar', 'rise', 'nowshera', 'peshawar', 'fort', 'siege', 'secret', 'legend', ...(FATEH ? ['finale'] : [])];
const DUR = { hook: 8.5, khyber: 13, baghmar: 22, rise: 22, nowshera: 15, peshawar: 8, fort: 9.5, siege: 11, secret: 12.5, legend: 10, finale: 4 };
const LAST = ORDER[ORDER.length - 1];
const OFF = {};
ORDER.reduce((t, id) => { OFF[id] = Math.round(t * 1000) / 1000; return t + DUR[id]; }, 0);
// narration: each scene stretches to fit its voice lines; all of a scene's timing scales with it
const NARR = existsSync(join(OUT, 'narration', 'lines.json')) ? JSON.parse(readFileSync(join(OUT, 'narration', 'lines.json'), 'utf8')) : { lines: [] };
const VDUR = existsSync(join(OUT, 'narration', 'durations.json')) ? JSON.parse(readFileSync(join(OUT, 'narration', 'durations.json'), 'utf8')) : {};
// a recorded take (e.g. from ElevenLabs) saved as assets/voice/<id>.mp3 replaces the generated .wav
const VFILE = {};
for (const l of NARR.lines) {
  const mp3 = join(OUT, 'assets', 'voice', `${l.id}.mp3`);
  if (existsSync(mp3)) {
    VFILE[l.id] = `${l.id}.mp3`;
    VDUR[l.id] = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString().trim());
  }
}
const LINES = NARR.lines.filter((l) => VDUR[l.id]);
const DURR = {}, OFFR = {};
// each scene stretches by the smallest factor f >= 1 at which every line fits and no two lines overlap;
// 'at' is real seconds into the scene, 'atD' is a design-time moment that moves with the stretch
const FACT = {};
const lineStart = (l, f) => (l.atD !== undefined ? l.atD * f : l.at);
for (const id of ORDER) {
  const ls = LINES.filter((l) => l.scene === id);
  let f = 1;
  for (let k = 0; k < 1000; k++, f += 0.01) {
    const sorted = ls.slice().sort((a, b) => lineStart(a, f) - lineStart(b, f));
    const ok = sorted.every((l, i) => {
      const end = lineStart(l, f) + VDUR[l.id];
      return end + 0.5 <= DUR[id] * f && (i === sorted.length - 1 || end + 0.25 <= lineStart(sorted[i + 1], f));
    });
    if (ok) break;
  }
  DURR[id] = Math.round(DUR[id] * f * 10) / 10;
  FACT[id] = DURR[id] / DUR[id];
}
ORDER.reduce((t, id) => { OFFR[id] = Math.round(t * 1000) / 1000; return t + DURR[id]; }, 0);
// design time (absolute) -> real time (absolute)
function realT(t) { for (const id of ORDER) if (t >= OFF[id] - 1e-6 && t <= OFF[id] + DUR[id] + 1e-6) return OFFR[id] + (t - OFF[id]) * DURR[id] / DUR[id]; return t; }
const CUES = [];
const VOICE_GAIN = 1.2;   // narration measured around -19 LUFS per line
const SFX_DUCK = 0.45;    // effects that play under the voice
// place a sound so its peak lands one frame after the picture event at absolute time `at`
// 'glow' (eyes lighting up, magic charging) rotates through three sounds; the sparkle is kept for one moment only
const GLOW_ROT = [['spell', 2.2], ['charge', 0.8], ['swell', 0.22]];
let glowN = 0;
function sfx(name, at, vol, o = {}) {
  if (name === 'glow') { const [n, g] = GLOW_ROT[glowN++ % GLOW_ROT.length]; name = n; vol = Math.min(3.5, r1(g * vol / 0.5)); }
  at = realT(at);
  const [file, peak, dur] = SFX[name];
  const ms = o.from || 0;
  let start = at + 1 / 30 - (peak - ms);
  let mediaStart = ms;
  if (start < 0) { mediaStart -= start; start = 0; }
  const len = Math.min(o.len || dur - mediaStart, dur - mediaStart);
  CUES.push({ file, start: Math.round(start * 1000) / 1000, mediaStart: Math.round(mediaStart * 1000) / 1000, len: Math.round(len * 1000) / 1000, vol, fin: o.fin || 0, fout: o.fout || 0 });
}

// ---------------- rig ----------------
const SH = { R: [74, -430], L: [-74, -430] };
const L1 = 105, L2 = 105, ARM = L1 + L2;
const STR_REST = '-150,-5 0,-5 150,-5';
const STR_DRAWN = '-150,-5 0,-200 150,-5';

const PAL = {
  lak: { skin: '#f2c493', skinSh: '#d9a271', cloth: '#f5c33b', clothSh: '#d39a1c', border: '#c8283a', sash: '#e8742a', torso: null,
    crown: '#f0c04a', crownSh: '#c9962a', gem: '#2f6fd6', hair: '#1d1410', glow: '#fff3b0', glowHalo: '#ffc64a', lid: 5, browW: 7 },
  ind: { skin: '#b07a5e', skinSh: '#8f5c44', cloth: '#7a1f3d', clothSh: '#5a1530', border: '#e0b040', sash: '#2b1840', torso: '#4b2a6b',
    crown: '#d2a232', crownSh: '#a77a1e', gem: '#9b4dff', hair: '#140c0a', cape: '#35184d', glow: '#f1e4ff', glowHalo: '#a463ff', lid: 6, browW: 9 },
  indra: { skin: '#f6cfa0', skinSh: '#dca878', cloth: '#3b6fd8', clothSh: '#2a55b0', border: '#f0c04a', sash: '#f0c04a', torso: null,
    crown: '#f6d060', crownSh: '#d0a030', gem: '#ffffff', hair: '#1d1410', glow: '#fff3b0', glowHalo: '#ffc64a', lid: 5, browW: 7 },
  ram: { skin: '#5b8fd6', skinSh: '#4a74b0', cloth: '#f5c33b', clothSh: '#d39a1c', border: '#c8283a', sash: '#e8742a', torso: null,
    crown: '#f0c04a', crownSh: '#c9962a', gem: '#c8283a', hair: '#1d1410', glow: '#fff3b0', glowHalo: '#ffc64a', lid: 5, browW: 7 },
  vib: { skin: '#9a6a52', skinSh: '#7a5040', cloth: '#2a6a52', clothSh: '#1e5040', border: '#e0b040', sash: '#e0b040', torso: '#24443a',
    crown: '#e0c050', crownSh: '#b8962a', gem: '#3ad08a', hair: '#1a1210', glow: '#fff3b0', glowHalo: '#ffc64a', lid: 5, browW: 8 },
  baby: { skin: '#b07a5e', skinSh: '#8f5c44', cloth: '#f0c04a', clothSh: '#c9962a', border: '#c8283a', sash: '#c8283a', torso: null,
    crown: '#f0c04a', crownSh: '#c9962a', gem: '#9b4dff', hair: '#140c0a', glow: '#f1e4ff', glowHalo: '#a463ff', lid: 4, browW: 5 },
};

// Indrajit in the red robes of the yagya (Valmiki)
const RED_PAL = { ...PAL.ind, cloth: '#c8283a', clothSh: '#9a1c2a', torso: '#a82030', cape: '#7a1424', sash: '#e0b040' };
function ik(S, T, pick) {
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
const toLocal = (o, x, y) => [(x - o.X) / (o.flip ? -o.s : o.s), (y - o.Y) / o.s];
const toWorld = (o, lx, ly) => [o.X + (o.flip ? -o.s : o.s) * lx, o.Y + o.s * ly];

// bow pose aimed at a world point; returns pose + arrow tip / direction in world
function bowPose(o, tx, ty) {
  const t = toLocal(o, tx, ty);
  let v = [t[0] - SH.R[0], t[1] - SH.R[1]]; const n = Math.hypot(v[0], v[1]); v = [v[0] / n, v[1] / n];
  const a1 = r1(thetaOf(v[0], v[1]));
  const drawPt = [SH.R[0] + 10 * v[0], SH.R[1] + 10 * v[1]];
  const L = ik(SH.L, drawPt, (e0, e1) => e0[1] > e1[1]);
  const tipL = [SH.R[0] + (ARM + 92) * v[0], SH.R[1] + (ARM + 92) * v[1]];
  return { R: [a1, 0], L, bow: { rot: 0, drawn: true }, tip: toWorld(o, tipL[0], tipL[1]), dirLocal: v };
}
const restPose = (bowDown = false) => ({ R: [-10, 6], L: [10, -6], bow: bowDown ? { rot: 90, drawn: false } : null });
function namastePose() {
  return { R: ik(SH.R, [8, -392], (e0, e1) => e0[0] > e1[0]), L: ik(SH.L, [-8, -392], (e0, e1) => e0[0] < e1[0]), bow: null };
}

// what a hand holds, in forearm coordinates (hand at 0,105, the forearm points along +y)
function held(p, item) {
  if (item === 'sword') return `<g id="${p}-sword">
            <path d="M-8,124 C-12,230 -4,330 30,410 C16,330 10,230 9,124 Z" fill="#e8edf4" class="ol"/>
            <path d="M0,130 C-2,230 4,320 22,392" fill="none" stroke="#aab4c4" stroke-width="3"/>
            <circle id="${p}-swordglow" cx="10" cy="300" r="120" fill="url(#glowL)" opacity="0"/>
            <rect x="-26" y="112" width="52" height="11" rx="5" fill="#e0b040" class="ol" style="stroke-width:3"/>
            <circle cx="0" cy="80" r="10" fill="#e0b040" class="ol" style="stroke-width:3"/>
          </g>`;
  if (item === 'lance') return `<g id="${p}-lance"><path d="M0,-170 L0,420" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M0,-170 L0,420" stroke="#8a5a2a" stroke-width="6" stroke-linecap="round"/>
            <path d="M-11,420 L0,476 L11,420 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/><path d="M2,392 L44,404 L2,416 Z" fill="#f0902a" class="ol" style="stroke-width:2"/></g>`;
  return '';
}
function heldFront(p, item, pal = {}) {
  if (item === 'shield' && pal.shieldCol) return `<g id="${p}-shield" transform="translate(0,105)">
            <circle r="68" fill="${pal.shieldCol}" class="ol"/><circle r="60" fill="none" stroke="#8a5a2a" stroke-width="4"/>
            <g stroke="#5a5f6a" stroke-width="3">${khanda(0.62, '#e8ecf2')}</g></g>`;
  if (item === 'shield') return `<g id="${p}-shield" transform="translate(0,105)">
            <circle r="68" fill="#3a2418" class="ol"/><circle r="58" fill="none" stroke="#e0b040" stroke-width="6"/>
            ${[[-22, -22], [22, -22], [-22, 22], [22, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#e0b040" class="ol" style="stroke-width:2"/>`).join('')}
            <circle r="12" fill="#c9ccd6" class="ol" style="stroke-width:2"/></g>`;
  return '';
}
function arm(p, side, pal, a1, a2, bow, item) {
  const [sx, sy] = SH[side];
  const bowSvg = bow ? `<g transform="translate(0,105) rotate(${bow.rot})">
            <path d="M-150,-5 Q0,70 150,-5" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/>
            <path d="M-150,-5 Q0,70 150,-5" fill="none" stroke="#8a4a1e" stroke-width="7" stroke-linecap="round"/>
            <circle cx="-150" cy="-5" r="7" fill="#f0c04a" class="ol" style="stroke-width:3"/><circle cx="150" cy="-5" r="7" fill="#f0c04a" class="ol" style="stroke-width:3"/>
            <polyline id="${p}-string" points="${bow.drawn ? STR_DRAWN : STR_REST}" fill="none" stroke="#f6e7c8" stroke-width="2.5"/>
            <g id="${p}-nock"${bow.drawn ? '' : ' opacity="0"'}>
              <line x1="0" y1="-200" x2="0" y2="70" stroke="${OL}" stroke-width="7"/><line x1="0" y1="-200" x2="0" y2="70" stroke="#c98a3a" stroke-width="3.5"/>
              <path d="M-10,62 L0,94 L10,62 Z" fill="#e8eef5" class="ol" style="stroke-width:3"/>
              <path d="M0,-200 L-9,-176 L0,-184 L9,-176 Z" fill="#c8283a"/>
              <circle id="${p}-tipglow" cx="0" cy="86" r="16" fill="url(#tipglow)" opacity="0"/>
            </g>
            ${bow.astra ? astraGlyph(p) : ''}
          </g>` : '';
  const hand = `<circle cx="0" cy="105" r="17" fill="${pal.skin}" class="ol"/>`;
  // clothed warriors: sleeves in cloth (pal.sleeve), a steel kara or gold cuff on the wrist (pal.band), no armband when pal.armband === false
  const slv = pal.sleeve || pal.skin;
  const band = pal.band || '#f0c04a';
  return `<g transform="translate(${sx},${sy}) rotate(${a1})"><g id="${p}-${side}A">
        <rect x="-15" y="-8" width="30" height="${L1 + 16}" rx="15" fill="${slv}" class="ol"/>
        ${pal.armband === false ? '' : `<rect x="-17" y="34" width="34" height="11" rx="4" fill="#f0c04a" class="ol" style="stroke-width:3"/>`}
        <g transform="translate(0,${L1}) rotate(${a2})"><g id="${p}-${side}F">
          <rect x="-14" y="-8" width="28" height="${L2 + 8}" rx="14" fill="${slv}" class="ol"/>
          ${pal.vambrace ? `<rect x="-18" y="12" width="36" height="62" rx="9" fill="#d8a830" class="ol" style="stroke-width:3"/><path d="M-10,30 Q0,22 10,30 M-10,52 Q0,44 10,52" fill="none" stroke="#8a6a20" stroke-width="3"/>` : ''}
          <rect x="-15" y="72" width="30" height="9" rx="4" fill="${band}" class="ol" style="stroke-width:3"/>
          ${held(p, item)}
          ${side === 'R' ? bowSvg + hand : hand + bowSvg}
          ${heldFront(p, item, pal)}
        </g></g>
      </g></g>`;
}

function head(p, kind, pal, ex) {
  const look = 3;
  const eye = (x, inner) => `<g transform="translate(${x},-530) scale(1.15)">${inner}</g>`;
  const almond = (fill, k = 1) => `<path d="M${-17 * k},0 Q0,${-13 * k} ${17 * k},0 Q0,${10 * k} ${-17 * k},0 Z" fill="${fill}" class="ol" style="stroke-width:3"/>`;
  const lid = (k = 1) => `<path d="M${-19 * k},-1 Q0,${-15 * k} ${19 * k},-1" fill="none" stroke="${OL}" stroke-width="${pal.lid}" stroke-linecap="round"/>`;
  // hooded lid: the inner corner (toward the nose) sits lower; drawn over the eye in skin colour with a heavy lash line
  const hood = (x) => { if (!pal.angry) return ''; const i = x < 0 ? 1 : -1; return `<path d="M${-24 * i},-18 L${24 * i},-18 L${24 * i},-1 L${-24 * i},-10 Z" fill="${pal.skin}"/><path d="M${-21 * i},-10 L${20 * i},-1.5" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`; };
  const eO = [-27, 27].map((x) => eye(x, `${almond('#ffffff')}<circle cx="${look}" cy="1" r="6.5" fill="${OL}"/><circle cx="${look + 2}" cy="-1.5" r="2" fill="#ffffff"/>${pal.angry ? hood(x) : lid()}`)).join('');
  const eC = [-27, 27].map((x) => eye(x, `<path d="M-17,-2 Q0,9 17,-2" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`)).join('');
  const iris = pal.eg === 'amb' ? '#a8401a' : '#c8820a';
  const eG = [-27, 27].map((x) => eye(x, `<circle r="40" fill="url(#eg-${pal.eg || kind})"/>${almond(pal.glow)}<circle cx="${look}" cy="1" r="7.5" fill="${iris}"/><circle cx="${look}" cy="1" r="3.6" fill="${OL}"/><circle cx="${look + 2.5}" cy="-2" r="2.2" fill="#ffffff"/>${pal.angry ? hood(x).replace(`fill="${pal.skin}"`, `fill="${pal.skin}" opacity="0.92"`) : lid()}`)).join('');
  const eW = [-27, 27].map((x) => eye(x, `${almond('#ffffff', 1.3)}<circle cx="0" cy="1" r="4" fill="${OL}"/>${lid(1.3)}`)).join('');
  const st = (k) => (ex.e === k ? '' : ' opacity="0"');
  const sm = (k) => (ex.m === k ? '' : ' opacity="0"');
  const my = kind === 'ind' ? -461 : -473;
  const ba = pal.angry ? 16 : 0;
  const brows = `<g transform="translate(-28,-556)"><g id="${p}-bL"><path transform="rotate(${ba})" d="M-21,5 Q0,-8 21,2" fill="none" stroke="${OL}" stroke-width="${pal.browW}" stroke-linecap="round"/></g></g>
        <g transform="translate(28,-556)"><g id="${p}-bR"><path transform="rotate(${-ba})" d="M-21,2 Q0,-8 21,5" fill="none" stroke="${OL}" stroke-width="${pal.browW}" stroke-linecap="round"/></g></g>`;
  const mail = `<path d="M-88,-600 Q-104,-470 -74,-404 L74,-404 Q104,-470 88,-600 Z" fill="#9aa2ae" class="ol"/>
      <path d="M-88,-600 Q-104,-470 -74,-404 L74,-404 Q104,-470 88,-600 Z" fill="none" stroke="#c9ccd6" stroke-width="5" stroke-dasharray="3 7"/>
      ${[-560, -530, -500, -470, -440].map((y) => `<path d="M-96,${y} L96,${y}" stroke="#6a7280" stroke-width="2.5" stroke-dasharray="4 6"/>`).join('')}`;
  const hairBack = pal.hw === 'nalwa' ? mail : pal.hw ? (pal.hw === 'chadar' ? `<path d="M-94,-560 Q-104,-664 0,-672 Q104,-664 94,-560 L116,-418 Q0,-396 -116,-418 Z" fill="${pal.crown}" class="ol"/>` : '')
    : kind !== 'ind'
    ? `<path d="M-70,-560 Q-92,-470 -64,-438 L64,-438 Q92,-470 70,-560 Z" fill="${pal.hair}" class="ol"/>`
    : `<path d="M-76,-560 Q-118,-420 -88,-366 L88,-366 Q118,-420 76,-560 Z" fill="${pal.hair}" class="ol"/>`;
  const crown = ex.crown === false ? '' : pal.hw ? headwear(p, pal) : crownSvg(p, kind, pal);
  return headBody(p, kind, pal, ex, crown, look, eO, eC, eG, eW, st, sm, my, brows, hairBack);
}
function crownSvg(p, kind, pal) {
  return (kind !== 'ind'
    ? `<g id="${p}-crown">
        <path d="M-70,-600 L-94,-626 L-66,-614 Z" fill="${pal.crown}" class="ol"/><path d="M70,-600 L94,-626 L66,-614 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-18,-718 L0,-762 L18,-718 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-40,-668 L40,-668 L22,-720 L-22,-720 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-60,-608 L60,-608 L44,-670 L-44,-670 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-60,-608 L-44,-670 L-30,-670 L-42,-608 Z" fill="${pal.crownSh}"/>
        <path d="M-70,-574 L70,-574 L66,-610 L-66,-610 Z" fill="${pal.crown}" class="ol"/>
        <ellipse cx="0" cy="-640" rx="13" ry="17" fill="${pal.gem}" class="ol" style="stroke-width:3"/>
        <circle cx="-40" cy="-592" r="6" fill="${pal.gem}" class="ol" style="stroke-width:2"/><circle cx="40" cy="-592" r="6" fill="${pal.gem}" class="ol" style="stroke-width:2"/>
        <circle cx="0" cy="-592" r="7" fill="#c8283a" class="ol" style="stroke-width:2"/>
      </g>`
    : `<g id="${p}-crown">
        <path d="M-70,-590 Q-124,-620 -112,-688 Q-98,-632 -64,-608 Z" fill="${pal.crown}" class="ol"/>
        <path d="M70,-590 Q124,-620 112,-688 Q98,-632 64,-608 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-64,-606 L-86,-700 L-46,-652 L-30,-742 L-12,-662 L0,-792 L12,-662 L30,-742 L46,-652 L86,-700 L64,-606 Z" fill="${pal.crown}" class="ol"/>
        <path d="M-64,-606 L-86,-700 L-46,-652 L-40,-606 Z" fill="${pal.crownSh}"/>
        <path d="M-72,-572 L72,-572 L68,-610 L-68,-610 Z" fill="${pal.crown}" class="ol"/>
        <ellipse cx="0" cy="-648" rx="14" ry="19" fill="${pal.gem}" class="ol" style="stroke-width:3"/>
        <circle cx="-40" cy="-591" r="6" fill="${pal.gem}" class="ol" style="stroke-width:2"/><circle cx="40" cy="-591" r="6" fill="${pal.gem}" class="ol" style="stroke-width:2"/>
      </g>`);
}
function headBody(p, kind, pal, ex, crown, look, eO, eC, eG, eW, st, sm, my, brows, hairBack) {
  return `<g id="${p}-head">
      ${hairBack}
      <rect x="-19" y="-466" width="38" height="28" fill="${pal.skin}" class="ol"/>
      <circle cx="-66" cy="-524" r="13" fill="${pal.skin}" class="ol"/><circle cx="66" cy="-524" r="13" fill="${pal.skin}" class="ol"/>
      <ellipse cx="0" cy="-532" rx="68" ry="84" fill="${pal.skin}" class="ol"/>
      <path d="M-60,-494 Q0,-444 60,-494 Q42,-456 0,-452 Q-42,-456 -60,-494 Z" fill="${pal.skinSh}" opacity="0.45"/>
      <ellipse cx="-44" cy="-500" rx="14" ry="8" fill="#e8707a" opacity="0.28"/><ellipse cx="44" cy="-500" rx="13" ry="8" fill="#e8707a" opacity="0.28"/>
      <path d="M-66,-566 Q0,-616 66,-566 L66,-588 Q0,-630 -66,-588 Z" fill="${pal.hair}" class="ol"/>
      ${pal.hw ? '' : kind !== 'ind' ? `<path d="M-6,-570 L0,-551 L6,-570" fill="none" stroke="#d8281e" stroke-width="4" stroke-linecap="round"/>` : `<path d="M-9,-566 L9,-566 M-8,-560 L8,-560" stroke="#e8e0d0" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-563" r="3.5" fill="#c8283a"/>`}
      ${pal.hw ? '' : `<circle cx="-68" cy="-498" r="8" fill="#f0c04a" class="ol" style="stroke-width:3"/><circle cx="68" cy="-498" r="8" fill="#f0c04a" class="ol" style="stroke-width:3"/>`}
      <path d="M-2,-522 L-9,-497 Q0,-491 7,-496" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <g id="${p}-eO"${st('O')}>${eO}</g>
      <g id="${p}-eC"${st('C')}>${eC}</g>
      <g id="${p}-eG"${st('G')}>${eG}</g>
      <g id="${p}-eW"${st('W')}>${eW}</g>
      ${pal.oneEye ? `<g transform="translate(27,-530) scale(1.15)"><path d="M-19,-2 Q0,-15 19,-2 Q0,12 -19,-2 Z" fill="${pal.skin}"/><path d="M-17,0 Q0,3 17,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><path d="M-15,-3 Q0,-7 15,-3" fill="none" stroke="${pal.skinSh}" stroke-width="3" stroke-linecap="round"/></g>` : ''}
      ${brows}
      ${kind === 'ind' || kind === 'vib' ? `<path d="M-34,-480 Q-16,-495 0,-486 Q16,-495 34,-480 Q38,-469 28,-472 Q14,-481 0,-477 Q-14,-481 -28,-472 Q-38,-469 -34,-480 Z" fill="${pal.hair}" class="ol" style="stroke-width:2"/>` : ''}
      ${pal.beard ? beardSvg(pal) : ''}
      <g transform="translate(0,${my})">
        <g id="${p}-mN"${sm('N')}><path d="${pal.angry ? 'M-15,4 Q0,-4 15,4' : 'M-13,0 Q0,6 13,0'}" fill="none" stroke="${OL}" stroke-width="${pal.angry ? 5 : 4}" stroke-linecap="round"/></g>
        <g id="${p}-mS"${sm('S')}><path d="M-18,-3 Q0,14 18,-3" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
        <g id="${p}-mO"${sm('O')}><path d="M-17,-4 Q0,-8 17,-4 Q15,20 0,22 Q-15,20 -17,-4 Z" fill="#5a1418" class="ol" style="stroke-width:3"/><path d="M-13,-3 Q0,-6 13,-3 L12,3 Q0,1 -12,3 Z" fill="#ffffff"/></g>
        <g id="${p}-mC"${sm('C')}><ellipse cx="0" cy="1" rx="6" ry="8" fill="#5a1418" class="ol" style="stroke-width:2"/></g>
      </g>
      ${pal.beard ? stacheSvg(pal) : ''}
      ${crown}
    </g>`;
}
// a full Sikh / Afghan beard (long = 'full', trimmed = 'trim', a youth's first beard = 'young'), with a skin patch so the mouth reads through it
function beardSvg(pal) {
  const end = pal.beardType === 'young' ? -446 : pal.beardType === 'trim' ? -414 : pal.beardType === 'long' ? -350 : -386;
  const op = pal.beardType === 'young' ? 0.9 : 1;
  return `<path d="M-69,-548 C-76,-480 -60,${end + 40} 0,${end} C60,${end + 40} 76,-480 69,-548 L58,-546 C56,-506 44,-488 26,-486 Q0,-494 -26,-486 C-44,-488 -56,-506 -58,-546 Z" fill="${pal.beard}" class="ol" opacity="${op}"/>
      ${pal.beardType === 'young' ? '' : `<path d="M-34,-452 Q-30,${r1((end - 452) / 2)} -18,${end + 26} M0,-446 Q4,${r1((end - 446) / 2)} 0,${end + 12} M34,-452 Q30,${r1((end - 452) / 2)} 18,${end + 26}" fill="none" stroke="${pal.beardHi || '#3a2a22'}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`}
      <ellipse cx="0" cy="-470" rx="24" ry="13" fill="${pal.skin}"/>`;
}
function stacheSvg(pal) {
  if (pal.stache === 'curl') return [1, -1].map((k) => `<path transform="scale(${k},1)" d="M-2,-486 C-24,-502 -54,-496 -74,-480 C-90,-468 -96,-490 -84,-504 C-92,-486 -80,-476 -68,-488 C-50,-500 -24,-490 -2,-476 Z" fill="${pal.beard}" class="ol" style="stroke-width:2.5"/>`).join('');
  if (pal.beardType === 'young') return `<path d="M-26,-484 Q0,-494 26,-484 Q14,-479 0,-481 Q-14,-479 -26,-484 Z" fill="${pal.beard}" opacity="0.85"/>`;
  return `<path d="M-44,-474 Q-30,-500 0,-489 Q30,-500 44,-474 Q48,-462 38,-468 Q20,-484 0,-479 Q-20,-484 -38,-468 Q-48,-462 -44,-474 Z" fill="${pal.beard}" class="ol" style="stroke-width:2.5"/>`;
}
// headwear in place of a crown: the Sikh dastar (with chakar and kalgi), a youth's plain dastar, the royal turban with a jewelled sarpech,
// the Afghan turban wound over a kulla cap (with a hanging shamla), or a woman's chadar
function headwear(p, pal) {
  const hw = pal.hw, c = pal.crown, cs = pal.crownSh;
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
  if (hw === 'royal') return `<g id="${p}-crown">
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
  return '';
}

// the character: o = {X,Y,s,flip,pose:'stand'|'seated', arms:{R,L,bow}, ex:{e,m,crown}}
function toon(p, kind, o) {
  const pal = o.pal || PAL[kind], s = o.s, sx = o.flip ? -s : s, ex = { e: 'O', m: 'N', ...(o.ex || {}) };
  const A = o.arms || restPose();
  const seated = o.pose === 'seated';
  const lower = seated
    ? `<path d="M-160,-8 Q-166,-92 -66,-104 L66,-104 Q166,-92 160,-8 Q0,18 -160,-8 Z" fill="${pal.cloth}" class="ol"/>
       <path d="M-150,-24 Q0,-2 150,-24" fill="none" stroke="${pal.border}" stroke-width="9"/>
       <ellipse cx="-70" cy="-30" rx="26" ry="12" fill="${pal.shoe || pal.skin}" class="ol"/><ellipse cx="70" cy="-30" rx="26" ry="12" fill="${pal.shoe || pal.skin}" class="ol"/>`
    : `<rect x="-42" y="-82" width="30" height="74" rx="15" fill="${pal.legs || pal.skin}" class="ol"/><rect x="12" y="-82" width="30" height="74" rx="15" fill="${pal.legs || pal.skin}" class="ol"/>
       <ellipse cx="-30" cy="-8" rx="25" ry="11" fill="${pal.shoe || pal.skin}" class="ol"/><ellipse cx="30" cy="-8" rx="25" ry="11" fill="${pal.shoe || pal.skin}" class="ol"/>
       ${pal.shoe ? `<path d="M-56,-10 Q-62,-22 -50,-18 M56,-10 Q62,-22 50,-18" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>` : ''}`;
  const skirt = seated ? '' : `<path d="M-64,-306 L64,-306 L92,-60 Q0,-48 -92,-60 Z" fill="${pal.cloth}" class="ol"/>
       <path d="M-22,-292 L-30,-62 M0,-292 L0,-56 M22,-292 L30,-62" stroke="${pal.clothSh}" stroke-width="4" fill="none"/>
       <path d="M-90,-80 Q0,-68 90,-80 L92,-60 Q0,-48 -92,-60 Z" fill="${pal.border}" class="ol" style="stroke-width:3"/>
       ${pal.sash ? `<path d="M-50,-300 L-64,-176 L-40,-176 L-32,-300 Z" fill="${pal.sash}" class="ol" style="stroke-width:3"/>` : ''}`;
  const torsoFill = pal.torso || pal.skin;
  const upper = `
      <path d="M-74,-448 Q-84,-380 -62,-318 L62,-318 Q84,-380 74,-448 Q0,-470 -74,-448 Z" fill="${torsoFill}" class="ol"/>
      ${kind === 'ind' ? `<path d="M-62,-436 Q0,-396 62,-436" fill="none" stroke="#e0b040" stroke-width="7"/><path d="M-58,-350 L58,-350" stroke="#e0b040" stroke-width="5"/><circle cx="0" cy="-392" r="13" fill="${pal.gem}" class="ol" style="stroke-width:3"/>` : ''}
      ${pal.robe ? `<path d="M-74,-448 Q-86,-380 -72,-318 L-102,-44 L-56,-38 L-26,-452 Z" fill="${pal.robe}" class="ol"/><path d="M74,-448 Q86,-380 72,-318 L102,-44 L56,-38 L26,-452 Z" fill="${pal.robe}" class="ol"/>
      <path d="M-50,-440 L-80,-50 M50,-440 L80,-50" stroke="${pal.robeStripe || pal.clothSh}" stroke-width="5"/><path d="M-30,-448 L-58,-42 M30,-448 L58,-42" stroke="${pal.border}" stroke-width="6"/>` : ''}
      ${pal.sash ? `<path d="M-70,-446 L-48,-452 L66,-330 L44,-322 Z" fill="${pal.sash}" class="ol" style="stroke-width:3"/>` : ''}
      ${pal.armor === 'gold' ? `<g id="${p}-armor">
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
      </g>` : ''}
      ${pal.shawl ? `<path d="M-84,-452 Q-30,-474 26,-452 L72,-332 L40,-318 Q2,-392 -64,-396 Q-88,-410 -84,-452 Z" fill="${pal.shawl}" class="ol"/><path d="M-60,-440 Q-20,-450 14,-440 M-40,-414 Q-4,-420 30,-404" fill="none" stroke="#d8c8a0" stroke-width="4"/>` : ''}
      ${pal.neck === false ? '' : `<path d="M-40,-452 Q0,-404 40,-452" fill="none" stroke="#f0c04a" stroke-width="7"/><circle cx="0" cy="-420" r="8" fill="#f0c04a" class="ol" style="stroke-width:2"/>`}
      <rect x="-66" y="-322" width="132" height="${pal.shawl ? 34 : 22}" rx="6" fill="${pal.belt || '#f0c04a'}" class="ol" style="stroke-width:3"/>
      ${head(p, kind, pal, ex)}
      ${arm(p, 'L', pal, A.L[0], A.L[1], A.bow && A.bowSide === 'L' ? A.bow : null, A.L[2])}
      ${arm(p, 'R', pal, A.R[0], A.R[1], A.bow && A.bowSide !== 'L' ? A.bow : null, A.R[2])}`;
  const back = kind === 'ind'
    ? `<path d="${seated ? 'M-70,-222 Q-150,-130 -152,-12 L152,-12 Q150,-130 70,-222 Z' : 'M-70,-452 Q-156,-220 -132,-44 L132,-44 Q156,-220 70,-452 Z'}" fill="${pal.cape}" class="ol" />`
    : kind !== 'lak' ? '' : `<g transform="translate(0,${seated ? 230 : 0})"><path d="M30,-520 L96,-330 L72,-322 L8,-512 Z" fill="#8a4a1e" class="ol"/><path d="M18,-530 L8,-570 L26,-540 Z M30,-528 L28,-572 L40,-536 Z" fill="#c8283a" class="ol" style="stroke-width:2"/></g>`;
  const at = `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${sx},${s})">`;
  const up = seated ? `<g transform="translate(0,230)">${upper}</g>` : upper;
  // a chariot rider is drawn in two layers: legs and robe behind the chariot, torso, arms and bow in front of it
  // reel look: characters keep their colours and get a teal rim light + soft halo (filter #rim)
  const lit = (s) => KEEP(REEL && o.rim !== false ? `<g filter="url(#rim)">${s}</g>` : s);
  if (o.layer === 'lower') return lit(`${at}<g id="${p}-figL">${back}${lower}${skirt}</g></g>`);
  if (o.layer === 'upper') return lit(`${at}<g id="${p}-fig">${up}</g></g>`);
  return lit(`${at}<g id="${p}-fig">
      ${back}
      ${lower}
      ${skirt}
      ${up}
    </g></g>`);
}
// a warrior standing in his chariot: lower body behind the chariot box, upper body (and the bow) in front
const rider = (p, kind, o) => toon(p, kind, { ...o, layer: 'lower' }) + chariot(p, o) + toon(p, kind, { ...o, layer: 'upper' });

// a flying horse in gold harness, facing +x, hooves near 0,0; legs swing in groups <id>-lf / <id>-lb
function horse(id, x, y, k, coat = '#2a1a14', mane = '#0f0a08') {
  const leg = (lid, lx) => `<g transform="translate(${lx},-92)"><g id="${lid}"><rect x="-11" y="0" width="22" height="92" rx="10" fill="${coat}" class="ol"/><rect x="-12" y="84" width="24" height="14" rx="4" fill="#e0b040" class="ol" style="stroke-width:3"/></g></g>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><g id="${id}">
      <path d="M-116,-128 C-170,-118 -184,-60 -152,-26 C-154,-70 -138,-100 -110,-112 Z" fill="${mane}" class="ol"/>
      ${leg(`${id}-lb`, -78)}${leg(`${id}-lf`, 72)}
      <ellipse cx="0" cy="-124" rx="122" ry="54" fill="${coat}" class="ol"/>
      <path d="M68,-146 L118,-236 L160,-220 L112,-120 Z" fill="${coat}" class="ol"/>
      <path d="M116,-238 L192,-204 Q208,-192 198,-178 L150,-180 L122,-202 Z" fill="${coat}" class="ol"/>
      <path d="M124,-238 L130,-266 L142,-236 Z" fill="${coat}" class="ol"/>
      <path d="M110,-240 C88,-212 78,-172 70,-142 L88,-148 C96,-178 108,-208 124,-228 Z" fill="${mane}" class="ol"/>
      <circle cx="152" cy="-210" r="5" fill="#ffffff"/><circle cx="153" cy="-210" r="2.5" fill="${OL}"/>
      <path d="M-14,-176 L-14,-70 M40,-176 L40,-72" stroke="#e0b040" stroke-width="9"/>
      <path d="M118,-206 L190,-190" stroke="#e0b040" stroke-width="5"/>
      <path d="M128,-240 C120,-280 150,-292 160,-270 Z" fill="#c8283a" class="ol" style="stroke-width:3"/>
    </g></g>`;
}
// a loop of interlocking steel chain links around a body, with a magic glow behind it
function chainLoop(id, cx, cy, rx, ry, glow = '#9b4dff', vis = 0) {
  let links = '';
  const N = 18;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = r1(Math.cos(a) * rx), y = r1(Math.sin(a) * ry);
    const ang = r1(deg(Math.atan2(ry * Math.cos(a), -rx * Math.sin(a))));
    links += i % 2 === 0
      ? `<ellipse cx="${x}" cy="${y}" rx="15" ry="8.5" transform="rotate(${ang} ${x} ${y})" fill="none" stroke="${OL}" stroke-width="10"/><ellipse cx="${x}" cy="${y}" rx="15" ry="8.5" transform="rotate(${ang} ${x} ${y})" fill="none" stroke="#c9ccd6" stroke-width="4.5"/>`
      : `<rect x="${r1(x - 14)}" y="${r1(y - 4)}" width="28" height="8" rx="4" transform="rotate(${ang} ${x} ${y})" fill="#aeb2bf" stroke="${OL}" stroke-width="3"/>`;
  }
  return `<g transform="translate(${r1(cx)},${r1(cy)})"><g id="${id}" opacity="${vis}"><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${glow}" stroke-width="22" opacity="0.4" filter="url(#blur8)"/>${links}</g></g>`;
}
function chariot(p, o) {
  const sx = o.flip ? -o.s : o.s;
  let spokes = '';
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; spokes += `<line x1="0" y1="0" x2="${r1(Math.cos(a) * 84)}" y2="${r1(Math.sin(a) * 84)}" stroke="${OL}" stroke-width="7"/>`; }
  return `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${sx},${o.s})"><g id="${p}-chariot">
      <path d="M-160,-200 L-178,-560" stroke="${OL}" stroke-width="9"/>
      <path d="M-178,-560 C-236,-556 -276,-530 -316,-536 C-276,-510 -236,-496 -174,-496 Z" fill="#9b4dff" class="ol" style="stroke-width:3"/>
      ${horse(`${p}-h2`, 600, -36, 0.82, '#3a241a')}${horse(`${p}-h1`, 680, 0, 0.9)}
      <path d="M180,-70 Q360,-60 620,-110" fill="none" stroke="${OL}" stroke-width="13"/><path d="M180,-70 Q360,-60 620,-110" fill="none" stroke="#e0b040" stroke-width="6"/>
      <path d="M-166,-262 L178,-262 L198,-196 L182,-12 L-170,-12 L-186,-196 Z" fill="#7a1f3d" class="ol"/>
      <path d="M-176,-196 L192,-196" stroke="#e0b040" stroke-width="8"/><path d="M-172,-96 L186,-96" stroke="#e0b040" stroke-width="6"/>
      <path d="M-194,-266 Q-206,-296 -168,-282 L178,-282 Q214,-298 206,-264 Z" fill="#e0b040" class="ol"/>
      ${[-110, -40, 30, 100].map((x) => `<circle cx="${x}" cy="-146" r="12" fill="#e0b040" class="ol" style="stroke-width:3"/>`).join('')}
      <g transform="translate(-20,-12)"><g id="${p}-wheel"><circle r="94" fill="none" stroke="${OL}" stroke-width="20"/><circle r="94" fill="none" stroke="#c98a3a" stroke-width="11"/>${spokes}<circle r="22" fill="#e0b040" class="ol"/></g></g>
    </g></g>`;
}

// a newborn's head, centred on 0,0: round and chubby, a single curl, no jewellery; same expression ids as head()
function babyHead(p, ex) {
  const st = (k) => (ex.e === k ? '' : ' opacity="0"');
  const sm = (k) => (ex.m === k ? '' : ' opacity="0"');
  const skin = '#b07a5e', blush = '#e8707a';
  return `<g id="${p}-head">
      <circle cx="-76" cy="4" r="14" fill="${skin}" class="ol"/><circle cx="76" cy="4" r="14" fill="${skin}" class="ol"/>
      <circle r="80" fill="${skin}" class="ol"/>
      <path d="M-4,-80 C-22,-104 12,-118 16,-96 C18,-86 6,-84 4,-90" fill="none" stroke="#140c0a" stroke-width="6" stroke-linecap="round"/>
      <path d="M-30,-74 Q-18,-86 -6,-78 M8,-79 Q20,-88 32,-74" fill="none" stroke="#140c0a" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-46" cy="22" rx="19" ry="12" fill="${blush}" opacity="0.5"/><ellipse cx="46" cy="22" rx="19" ry="12" fill="${blush}" opacity="0.5"/>
      <g id="${p}-eO"${st('O')}><circle cx="-28" cy="-4" r="11" fill="${OL}"/><circle cx="-24" cy="-8" r="3.5" fill="#fff"/><circle cx="28" cy="-4" r="11" fill="${OL}"/><circle cx="32" cy="-8" r="3.5" fill="#fff"/></g>
      <g id="${p}-eC"${st('C')}><path d="M-42,-2 Q-28,-14 -14,-2 M14,-2 Q28,-14 42,-2" fill="none" stroke="${OL}" stroke-width="6" stroke-linecap="round"/>
        <path d="M-40,6 Q-44,18 -40,24 Q-36,18 -40,6 Z M40,6 Q36,18 40,24 Q44,18 40,6 Z" fill="#9fd6ff" class="ol" style="stroke-width:2"/></g>
      <g id="${p}-eG" opacity="0"></g><g id="${p}-eW" opacity="0"></g>
      <path d="M-4,12 Q0,17 4,12" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(0,40)">
        <g id="${p}-mN"${sm('N')}><path d="M-10,0 Q0,7 10,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
        <g id="${p}-mO"${sm('O')}><ellipse cx="0" cy="2" rx="17" ry="14" fill="#5a1418" class="ol" style="stroke-width:3"/><ellipse cx="0" cy="9" rx="9" ry="5" fill="#e86a7a"/></g>
        <g id="${p}-mS" opacity="0"></g><g id="${p}-mC" opacity="0"></g>
      </g>
    </g>`;
}
// an armoured vanara warrior with helmet, chest plate and a raised mace (feet at 0,0)
function vanara(id, x, y, k, flip) {
  const fur = '#8a5a3a', face = '#e8bc8a';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      <path d="M24,-62 C82,-72 98,-144 64,-172" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M24,-62 C82,-72 98,-144 64,-172" fill="none" stroke="#7a4a2a" stroke-width="9" stroke-linecap="round"/>
      <rect x="-28" y="-74" width="22" height="74" rx="10" fill="${fur}" class="ol"/><rect x="6" y="-74" width="22" height="74" rx="10" fill="${fur}" class="ol"/>
      <path d="M-36,-94 L36,-94 L44,-48 Q0,-40 -44,-48 Z" fill="#c8283a" class="ol"/>
      <path d="M-40,-176 Q-50,-124 -36,-92 L36,-92 Q50,-124 40,-176 Q0,-190 -40,-176 Z" fill="${fur}" class="ol"/>
      <path d="M-32,-172 L32,-172 L28,-112 Q0,-102 -28,-112 Z" fill="#c98a3a" class="ol"/><path d="M-26,-150 L26,-150 M-22,-130 L22,-130" stroke="#f0c04a" stroke-width="4"/>
      <rect x="-56" y="-172" width="20" height="78" rx="10" fill="${fur}" class="ol" transform="rotate(12 -46 -172)"/>
      <g transform="rotate(-38 40 -168)"><rect x="30" y="-246" width="20" height="82" rx="10" fill="${fur}" class="ol"/>
        <path d="M40,-246 L40,-330" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M40,-246 L40,-330" stroke="#8a5a2a" stroke-width="6" stroke-linecap="round"/>
        <circle cx="40" cy="-340" r="22" fill="#f0c04a" class="ol"/><path d="M40,-366 L40,-374 M16,-340 L8,-340 M64,-340 L72,-340" stroke="${OL}" stroke-width="5"/></g>
      <circle cx="-33" cy="-218" r="10" fill="${face}" class="ol"/><circle cx="33" cy="-218" r="10" fill="${face}" class="ol"/>
      <circle cx="0" cy="-214" r="36" fill="${fur}" class="ol"/>
      <ellipse cx="0" cy="-205" rx="25" ry="22" fill="${face}"/>
      <path d="M-38,-222 Q0,-276 38,-222 Z" fill="#d8a43a" class="ol"/><path d="M-6,-258 L2,-292 L12,-256 Z" fill="#c8283a" class="ol" style="stroke-width:3"/>
      <path d="M-18,-216 L-5,-209 M18,-216 L5,-209" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-10" cy="-204" r="3.8" fill="${OL}"/><circle cx="10" cy="-204" r="3.8" fill="${OL}"/>
      <path d="M-10,-191 Q0,-186 10,-191 Q0,-178 -10,-191 Z" fill="#5a1418" class="ol" style="stroke-width:2"/>
    </g></g>`;
}
// hand position (body coords) from shoulder angles, matching arm()
function fk(side, a1, a2) {
  const S = SH[side], t1 = rad(a1), t2 = rad(a1 + a2);
  return [S[0] - L1 * Math.sin(t1) - L2 * Math.sin(t2), S[1] + L1 * Math.cos(t1) + L2 * Math.cos(t2)];
}
// Brahma: seated on a lotus, three visible heads with white beards, four arms (blessing, kamandalu, Vedas, rosary)
const BRAHMA_PAL = { skin: '#f6c27a', skinSh: '#d9a056', cloth: '#fff3dc', clothSh: '#e8d6b0', border: '#e0a020', sash: '#e8742a', hair: '#f2eee6',
  crown: '#f0c04a', crownSh: '#c9962a', gem: '#c8283a', glow: '#fff3b0', lid: 5, browW: 6 };
const BEARD = `<path d="M-54,-494 Q-64,-418 0,-368 Q64,-418 54,-494 Q30,-466 0,-466 Q-30,-466 -54,-494 Z" fill="#f4f1ea" class="ol"/>
      <path d="M-32,-488 Q-14,-500 0,-492 Q14,-500 32,-488 Q16,-482 0,-485 Q-16,-482 -32,-488 Z" fill="#f4f1ea" class="ol" style="stroke-width:3"/>`;
function brahma(p, o) {
  const pal = BRAHMA_PAL;
  const pose = { bkR: [-140, -15], bkL: [140, 15], R: ik(SH.R, [126, -478], (e0, e1) => e0[1] > e1[1]), L: [20, -75] };
  const hBkR = fk('R', ...pose.bkR), hBkL = fk('L', ...pose.bkL), hR = fk('R', ...pose.R), hL = fk('L', ...pose.L);
  const beads = [...Array(10)].map((_, i) => { const a = (i / 10) * Math.PI * 2; return `<circle cx="${r1(hBkR[0] + Math.cos(a) * 24)}" cy="${r1(hBkR[1] + 30 + Math.sin(a) * 24)}" r="6" fill="#c8283a" class="ol" style="stroke-width:2"/>`; }).join('');
  const sideHead = (dx, id) => `<g transform="translate(${dx},16) scale(0.8)">${head(id, 'lak', pal, { e: 'C', m: 'N' })}${BEARD}</g>`;
  const upper = `
      ${arm(p + '-bk', 'R', pal, ...pose.bkR, null)}${arm(p + '-bk', 'L', pal, ...pose.bkL, null)}
      ${beads}
      <g transform="translate(${r1(hBkL[0])},${r1(hBkL[1])}) rotate(-12)"><rect x="-34" y="-46" width="68" height="50" rx="5" fill="#8a3a1e" class="ol"/><path d="M0,-46 L0,4" stroke="#f0c04a" stroke-width="4"/><path d="M-26,-34 L-6,-34 M-26,-24 L-6,-24 M6,-34 L26,-34 M6,-24 L26,-24" stroke="#f0c04a" stroke-width="2"/></g>
      <path d="M-74,-448 Q-84,-380 -62,-318 L62,-318 Q84,-380 74,-448 Q0,-470 -74,-448 Z" fill="${pal.skin}" class="ol"/>
      <path d="M-70,-446 L-48,-452 L66,-330 L44,-322 Z" fill="${pal.sash}" class="ol" style="stroke-width:3"/>
      <path d="M-40,-452 Q0,-404 40,-452" fill="none" stroke="#f0c04a" stroke-width="7"/><circle cx="0" cy="-420" r="8" fill="#f0c04a" class="ol" style="stroke-width:2"/>
      <rect x="-66" y="-322" width="132" height="22" rx="6" fill="#f0c04a" class="ol" style="stroke-width:3"/>
      ${sideHead(-92, p + '-hl')}${sideHead(92, p + '-hr')}
      ${head(p, 'lak', pal, { e: 'C', m: 'N' })}${BEARD}
      ${arm(p, 'L', pal, ...pose.L, null)}
      <g transform="translate(${r1(hL[0])},${r1(hL[1] + 24)})"><path d="M-30,0 Q-34,40 0,46 Q34,40 30,0 Q20,-10 0,-10 Q-20,-10 -30,0 Z" fill="#b8742a" class="ol"/><path d="M28,6 Q52,-4 56,-24" fill="none" stroke="${OL}" stroke-width="8"/><rect x="-12" y="-24" width="24" height="16" rx="4" fill="#b8742a" class="ol" style="stroke-width:3"/></g>
      ${arm(p, 'R', pal, ...pose.R, null)}
      <ellipse id="${p}-palm" cx="${r1(hR[0])}" cy="${r1(hR[1] - 16)}" rx="17" ry="24" fill="${pal.skin}" class="ol"/>`;
  return `<g transform="translate(${o.X},${o.Y}) scale(${o.s})"><g id="${p}-fig">
      <path d="M-160,-8 Q-166,-92 -66,-104 L66,-104 Q166,-92 160,-8 Q0,18 -160,-8 Z" fill="${pal.cloth}" class="ol"/>
      <path d="M-150,-24 Q0,-2 150,-24" fill="none" stroke="${pal.border}" stroke-width="9"/>
      <g transform="translate(0,230)">${upper}</g>
    </g></g>`;
}
// world position of Brahma's blessing palm
const brahmaPalm = (o) => { const h = fk('R', ...ik(SH.R, [126, -478], (e0, e1) => e0[1] > e1[1])); return [o.X + o.s * h[0], o.Y + o.s * (h[1] - 16 + 230)]; };
// a full moon with maria (dark seas), craters and limb shading, clipped to the disc
function moon(id, x, y, r) {
  const R = rng(17);
  const maria = [[-0.32, -0.28, 0.34, 0.26], [0.12, -0.38, 0.22, 0.17], [0.28, -0.05, 0.27, 0.22], [-0.05, 0.18, 0.2, 0.15], [-0.38, 0.22, 0.17, 0.2], [0.18, 0.35, 0.14, 0.1]]
    .map(([cx, cy, rx, ry]) => `<ellipse cx="${r1(cx * r)}" cy="${r1(cy * r)}" rx="${r1(rx * r)}" ry="${r1(ry * r)}" transform="rotate(${r1((R() - 0.5) * 50)} ${r1(cx * r)} ${r1(cy * r)})" fill="#9a9aa8" opacity="${(0.35 + R() * 0.2).toFixed(2)}"/>`).join('');
  let craters = '';
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.82 * r, cr = (0.03 + R() * 0.07) * r;
    const cx = r1(Math.cos(a) * d), cy = r1(Math.sin(a) * d);
    craters += `<circle cx="${cx}" cy="${cy}" r="${r1(cr)}" fill="#b8b8c4" opacity="0.55"/><path d="M${r1(cx - cr)},${cy} A${r1(cr)},${r1(cr)} 0 0 1 ${r1(cx + cr)},${cy}" fill="none" stroke="#7e7e8c" stroke-width="${r1(Math.max(1, cr * 0.25))}" opacity="0.6"/>`;
  }
  return `<g transform="translate(${x},${y})">
      <circle r="${r * 3.2}" fill="url(#moonG)"/>
      <clipPath id="${id}-clip"><circle r="${r}"/></clipPath>
      <g clip-path="url(#${id}-clip)">
        <circle r="${r}" fill="url(#${id}-base)"/>
        <radialGradient id="${id}-base" cx="0.42" cy="0.4" r="0.65"><stop offset="0" stop-color="#fbfaf2"/><stop offset="0.7" stop-color="#e6e4dc"/><stop offset="1" stop-color="#c6c4c4"/></radialGradient>
        <g filter="url(#${id}-soft)">${maria}</g>
        <filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${r1(r * 0.05)}"/></filter>
        ${craters}
        <circle r="${r}" fill="none" stroke="#a8a6b0" stroke-width="${r1(r * 0.12)}" opacity="0.35"/>
      </g>
    </g>`;
}
function lotus(x, y, k) {
  let pet = '';
  [-80, -55, -30, 0, 30, 55, 80].forEach((a, i) => { pet += `<path d="M0,0 C-34,-40 -26,-120 0,-150 C26,-120 34,-40 0,0 Z" transform="rotate(${a})" fill="${i % 2 ? '#f7a8c4' : '#f48fb1'}" class="ol"/>`; });
  return `<g transform="translate(${x},${y}) scale(${k})">${pet}<path d="M-190,0 Q0,60 190,0 Q160,40 0,52 Q-160,40 -190,0 Z" fill="#7fbf6a" class="ol"/></g>`;
}

// ---------------- v7 shared pieces ----------------
// the Aindrastra, drawn along the bow's arrow axis (+y), tip near y=168
function astraGlyph(p) {
  const bolt = (id, x0, sg) => `<path id="${id}" d="M${x0},-190 l${8 * sg},26 l${-10 * sg},20 l${12 * sg},24 l${-12 * sg},22 l${10 * sg},26 l${-10 * sg},24 l${12 * sg},22 l${-8 * sg},26 l${10 * sg},24" fill="none" stroke="#eaf6ff" stroke-width="4" stroke-linejoin="round" opacity="0" filter="url(#zap)"/>`;
  // drawn large for detail, then slimmed to sit on the bow: 55% width, 75% length (fletching stays at the string, tip just past the grip)
  return `<g id="${p}-astra" opacity="0"><g transform="translate(0,-47) scale(0.55,0.75)">
      <circle id="${p}-aglow" cx="0" cy="100" r="96" fill="url(#glowL)"/>
      <path d="M-30,80 C-46,20 -22,-60 -36,-130 C-14,-100 -10,-150 -4,-206 C8,-150 16,-110 32,-142 C20,-60 46,20 30,80 Z" fill="url(#flameG)" opacity="0.88"/>
      <rect x="-8" y="-206" width="16" height="292" rx="6" fill="#f0c04a" class="ol"/>
      <path d="M-8,-170 L8,-170 M-8,-120 L8,-120 M-8,-70 L8,-70 M-8,-20 L8,-20" stroke="#c8283a" stroke-width="4"/>
      <path d="M0,-204 L-28,-236 L-10,-216 L0,-246 L10,-216 L28,-236 Z" fill="#c8283a" class="ol"/>
      <path d="M0,170 L-40,80 L-16,96 L-25,44 L0,72 L25,44 L16,96 L40,80 Z" fill="#fff4c8" class="ol"/>
      <circle cx="0" cy="88" r="11" fill="#ff7a2a" class="ol" style="stroke-width:3"/>
      ${bolt(p + '-z1', -24, 1)}${bolt(p + '-z2', 24, -1)}${bolt(p + '-z3', 2, 1)}
    </g></g>`;
}
// the Aindrastra in flight from a to b (k = size)
function astraProj(id, a, b, k = 1) {
  const ang = deg(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [`<g transform="translate(${r1(a[0])},${r1(a[1])}) rotate(${r1(ang)}) scale(${k})"><g id="${id}" opacity="0">
      <rect x="-700" y="-34" width="700" height="68" rx="34" fill="url(#auraL)" filter="url(#blur8)"/>
      <g transform="rotate(-90)">${astraGlyph(id).replace(`id="${id}-astra" opacity="0"`, `id="${id}-astra"`)}</g>
    </g></g>`, r1(L / k)];
}
// a garland of red flowers hanging from x=-w..w, dipping to depth h
function garland(cx, cy, w, h, n = 13) {
  let fl = '';
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = -w + 2 * w * u, y = h * (1 - Math.pow(2 * u - 1, 2));
    fl += `<circle cx="${r1(x)}" cy="${r1(y)}" r="11" fill="${i % 2 ? '#e8283a' : '#ff6a2a'}" class="ol" style="stroke-width:3"/>`;
  }
  return `<g transform="translate(${r1(cx)},${r1(cy)})">${fl}</g>`;
}
// weapons laid out as samidha (sacrificial wood) in front of the fire
function samidha(cx, cy) {
  const sword = (x, y, rot) => `<g transform="translate(${x},${y}) rotate(${rot})"><path d="M-6,-120 L6,-120 L8,10 L0,26 L-8,10 Z" fill="#dfe4ee" class="ol"/><rect x="-26" y="10" width="52" height="10" rx="4" fill="#e0b040" class="ol"/><rect x="-6" y="20" width="12" height="34" rx="5" fill="#7a3a1e" class="ol"/></g>`;
  const arrow = (x, y, rot) => `<g transform="translate(${x},${y}) rotate(${rot})"><path d="M0,-110 L0,110" stroke="${OL}" stroke-width="8"/><path d="M0,-110 L0,110" stroke="#c98a3a" stroke-width="4"/><path d="M-9,-104 L0,-130 L9,-104 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/></g>`;
  const mace = (x, y, rot) => `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="-6" y="-90" width="12" height="120" rx="5" fill="#7a3a1e" class="ol"/><circle cx="0" cy="-104" r="24" fill="#e0b040" class="ol"/></g>`;
  return `<g transform="translate(${cx},${cy})">${sword(-160, 10, -64)}${arrow(-70, 20, 72)}${mace(170, 6, 60)}${arrow(80, 24, -70)}${sword(150, 30, 66)}${arrow(-140, 36, -80)}</g>`;
}
// ---------------- scene pieces ----------------
function defs() {
  return `<defs>
      <radialGradient id="eg-lak"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffc64a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
      <radialGradient id="eg-ind"><stop offset="0" stop-color="#f4eaff" stop-opacity="0.95"/><stop offset="0.45" stop-color="#b57bff" stop-opacity="0.65"/><stop offset="1" stop-color="#8a3dff" stop-opacity="0"/></radialGradient>
      <radialGradient id="tipglow"><stop offset="0" stop-color="#ffffff"/><stop offset="0.4" stop-color="#ffe29a"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="${REEL ? 0.45 : 0.55}" stop-color="${REEL ? '#020814' : '#000'}" stop-opacity="0"/><stop offset="1" stop-color="${REEL ? '#020814' : '#000'}" stop-opacity="${REEL ? 0.75 : 0.55}"/></radialGradient>
      <radialGradient id="glowW"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#fff1c8"/><stop offset="0.7" stop-color="#ffb84a" stop-opacity="0.45"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowL"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.3" stop-color="#ffe2a6"/><stop offset="0.65" stop-color="#ffb547" stop-opacity="0.5"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowI"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#ead9ff"/><stop offset="0.65" stop-color="#b57bff" stop-opacity="0.5"/><stop offset="1" stop-color="#b57bff" stop-opacity="0"/></radialGradient>
      <radialGradient id="sunG"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.5" stop-color="#fff0b0"/><stop offset="0.8" stop-color="#ffd36a" stop-opacity="0.7"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
      <radialGradient id="moonG"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.35" stop-color="#dfe6ff" stop-opacity="0.35"/><stop offset="1" stop-color="#b8c4ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="trailL" x1="0" x2="1"><stop offset="0" stop-color="#ffb547" stop-opacity="0"/><stop offset="0.7" stop-color="#ffb547"/><stop offset="1" stop-color="#fff4d6"/></linearGradient>
      <linearGradient id="trailI" x1="0" x2="1"><stop offset="0" stop-color="#b57bff" stop-opacity="0"/><stop offset="0.7" stop-color="#b57bff"/><stop offset="1" stop-color="#f4eaff"/></linearGradient>
      <linearGradient id="auraL" x1="0" x2="1"><stop offset="0" stop-color="#ffb547" stop-opacity="0"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0.75"/></linearGradient>
      <linearGradient id="auraZ" x1="0" x2="1"><stop offset="0" stop-color="#9fd0ff" stop-opacity="0"/><stop offset="1" stop-color="#e6f4ff" stop-opacity="0.75"/></linearGradient>
      <linearGradient id="auraI" x1="0" x2="1"><stop offset="0" stop-color="#3a1458" stop-opacity="0"/><stop offset="1" stop-color="#9b4dff" stop-opacity="0.75"/></linearGradient>
      <linearGradient id="flameG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a1a"/><stop offset="0.6" stop-color="#ff9a2a"/><stop offset="1" stop-color="#ffd36a"/></linearGradient>
      <linearGradient id="beamG" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#ffe9b0"/><stop offset="1" stop-color="#ffb547" stop-opacity="0.6"/></linearGradient>
      <filter id="ghostGold" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
        <feFlood flood-color="#ffd36a"/><feComposite in2="SourceAlpha" operator="in" result="gold"/>
        <feGaussianBlur in="gold" stdDeviation="10" result="halo"/>
        <feMerge><feMergeNode in="halo"/><feMergeNode in="gold"/></feMerge>
      </filter>
      <filter id="zap" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b"/><feFlood flood-color="#9fd0ff"/><feComposite in2="b" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
      <filter id="blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
      <radialGradient id="eg-amb"><stop offset="0" stop-color="#fff0d0" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ff9a3a" stop-opacity="0.65"/><stop offset="1" stop-color="#e05a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowA"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#ffd9b0"/><stop offset="0.65" stop-color="#ff8a3a" stop-opacity="0.5"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowW2"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#fff6e0"/><stop offset="1" stop-color="#fff6e0" stop-opacity="0"/></radialGradient>
      ${REEL ? `<radialGradient id="smokeG"><stop offset="0" stop-color="#9ab8bc" stop-opacity="0.9"/><stop offset="0.6" stop-color="#5a8088" stop-opacity="0.55"/><stop offset="1" stop-color="#2a4a5a" stop-opacity="0"/></radialGradient>
      <radialGradient id="dustG"><stop offset="0" stop-color="#5ac0a8" stop-opacity="0.55"/><stop offset="0.6" stop-color="#2a7a7a" stop-opacity="0.35"/><stop offset="1" stop-color="#1a4a5a" stop-opacity="0"/></radialGradient>
      <filter id="rim" x="-25%" y="-15%" width="150%" height="130%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="dil"/><feGaussianBlur in="dil" stdDeviation="10" result="hb"/>
        <feFlood flood-color="#3cf0b8" flood-opacity="0.42"/><feComposite in2="hb" operator="in" result="halo"/>
        <feOffset in="SourceAlpha" dx="-7" dy="6" result="off"/><feComposite in="SourceAlpha" in2="off" operator="out" result="edge"/>
        <feGaussianBlur in="edge" stdDeviation="1.4" result="eb"/><feFlood flood-color="#9affdf" flood-opacity="0.9"/><feComposite in2="eb" operator="in" result="rimc"/>
        <feMerge><feMergeNode in="halo"/><feMergeNode in="SourceGraphic"/><feMergeNode in="rimc"/></feMerge>
      </filter>
      <radialGradient id="vtxCore"><stop offset="0" stop-color="#ffffff"/><stop offset="0.25" stop-color="#e4fff4"/><stop offset="0.55" stop-color="#7affd0" stop-opacity="0.7"/><stop offset="1" stop-color="#20c090" stop-opacity="0"/></radialGradient>
      <radialGradient id="vtxHalo"><stop offset="0" stop-color="#9affd8" stop-opacity="0.85"/><stop offset="0.3" stop-color="#2fb894" stop-opacity="0.55"/><stop offset="0.65" stop-color="#0f4a52" stop-opacity="0.45"/><stop offset="1" stop-color="#06182a" stop-opacity="0"/></radialGradient>
      <radialGradient id="mistG"><stop offset="0" stop-color="#7fd8c4" stop-opacity="0.32"/><stop offset="0.5" stop-color="#2f7a80" stop-opacity="0.18"/><stop offset="1" stop-color="#0c2a3a" stop-opacity="0"/></radialGradient>
      <radialGradient id="moteG"><stop offset="0" stop-color="#eafff6"/><stop offset="0.3" stop-color="#7affc8" stop-opacity="0.8"/><stop offset="1" stop-color="#20c890" stop-opacity="0"/></radialGradient>
      <linearGradient id="shadeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030a18" stop-opacity="0.6"/><stop offset="0.2" stop-color="#030a18" stop-opacity="0"/><stop offset="0.72" stop-color="#030a18" stop-opacity="0"/><stop offset="1" stop-color="#030a18" stop-opacity="0.7"/></linearGradient>`
      : `<radialGradient id="smokeG"><stop offset="0" stop-color="#e8e0d4" stop-opacity="0.9"/><stop offset="0.6" stop-color="#c8bcae" stop-opacity="0.55"/><stop offset="1" stop-color="#a89a8a" stop-opacity="0"/></radialGradient>
      <radialGradient id="dustG"><stop offset="0" stop-color="#d8b48a" stop-opacity="0.8"/><stop offset="0.6" stop-color="#c49a6a" stop-opacity="0.45"/><stop offset="1" stop-color="#b08050" stop-opacity="0"/></radialGradient>`}
      <radialGradient id="flashG"><stop offset="0" stop-color="#ffffff"/><stop offset="0.25" stop-color="#fff2b0"/><stop offset="0.6" stop-color="#ff9a2a" stop-opacity="0.7"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="lampG"><stop offset="0" stop-color="#fff2c0" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffb84a" stop-opacity="0.45"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
    </defs>`;
}
const vignette = () => `<rect width="1080" height="1920" fill="url(#vig)" pointer-events="none"/>`;
// a divine arrow: drawn shaft, gold head and fletching inside an aura, energy rings and trailing sparkles
function divine(id, a, b, kind, len = 230, k = 1) {
  const ang = deg(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const L = r1(Math.hypot(b[0] - a[0], b[1] - a[1]));
  const gold = kind === 'L';
  const head = gold ? '#fff1b8' : '#efe0ff', shaft = gold ? '#f0c04a' : '#9b6ad8', ring = gold ? '#ffe9a8' : '#d9b8ff', fl = gold ? '#e8742a' : '#6a2ac0';
  const R = rng(id.length * 31 + Math.round(L));
  let sp = '';
  for (let i = 0; i < 5; i++) {
    const x = -200 - i * 45 - R() * 20, y = (R() - 0.5) * 34, s = 4 + R() * 4;
    sp += `<path d="M${r1(x)},${r1(y - s)} L${r1(x + s * 0.6)},${r1(y)} L${r1(x)},${r1(y + s)} L${r1(x - s * 0.6)},${r1(y)} Z" fill="${ring}" opacity="${(0.9 - i * 0.15).toFixed(2)}"/>`;
  }
  return [`<g transform="translate(${r1(a[0])},${r1(a[1])}) rotate(${r1(ang)}) scale(${k})"><g id="${id}" opacity="0">
        <rect x="${-len * 1.5}" y="-24" width="${len * 1.5}" height="48" rx="24" fill="url(#aura${kind})" filter="url(#blur8)"/>
        <rect x="${-len}" y="-6" width="${len}" height="12" rx="6" fill="url(#trail${kind})"/>
        ${sp}
        <circle cx="18" cy="0" r="40" fill="url(#glow${kind})"/>
        <path d="M-150,0 L-176,-15 L-162,0 L-176,15 Z" fill="${fl}" class="ol" style="stroke-width:3"/>
        <line x1="-160" y1="0" x2="8" y2="0" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><line x1="-160" y1="0" x2="8" y2="0" stroke="${shaft}" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="-50" cy="0" rx="9" ry="24" fill="none" stroke="${ring}" stroke-width="3" opacity="0.85"/>
        <ellipse cx="-104" cy="0" rx="7" ry="18" fill="none" stroke="${ring}" stroke-width="2.5" opacity="0.6"/>
        <path d="M2,-14 L44,0 L2,14 Z" fill="${head}" class="ol" style="stroke-width:3"/>
      </g></g>`, r1(L / k)];
}
const proj = divine;
function burst(id, x, y, kind, r = 100) {
  const col = kind === 'L' ? '#ffe2a6' : kind === 'I' ? '#ead9ff' : '#fff1c8';
  let rays = '';
  for (let i = 0; i < 10; i++) rays += `<path d="M0,-5 L${r1(r * (i % 2 ? 1.25 : 1.9))},0 L0,5 Z" transform="rotate(${i * 36 + (i % 2) * 11})" fill="${col}"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)})"><g id="${id}" opacity="0"><circle r="${r}" fill="url(#glow${kind})"/>${rays}</g></g>`;
}
function cloudBank(x0, x1, y, h, n, seed, fill, top, rmin = 70, rmax = 150, solid = '') {
  const R = rng(seed), pts = [];
  for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * (i / (n - 1)) + (R() - 0.5) * 60, y + (R() - 0.5) * h, rmin + R() * (rmax - rmin)]);
  const off = solid === 'up' ? 9 : -9;
  const back = pts.map(([x, yy, r]) => `<circle cx="${r1(x)}" cy="${r1(yy + off)}" r="${r1(r)}" fill="${top}"/>`).join('');
  const front = pts.map(([x, yy, r]) => `<circle cx="${r1(x)}" cy="${r1(yy)}" r="${r1(r - 2)}" fill="${fill}"/>`).join('');
  const body = solid === 'up' ? `<rect x="-300" y="-300" width="1680" height="${r1(y + 300)}" fill="${fill}"/>` : solid === 'down' ? `<rect x="-300" y="${r1(y)}" width="1680" height="${r1(2400 - y)}" fill="${fill}"/>` : '';
  return solid === 'up' ? back + body + front : back + front + body;
}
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
function motes(pre, n, seed, dur, col = '#ffe9b8') {
  const R = rng(seed); let svg = '', js = '';
  for (let i = 0; i < n; i++) {
    svg += `<circle id="${pre}-mt${i}" cx="${r1(R() * 1080)}" cy="${r1(300 + R() * 1500)}" r="${r1(2 + R() * 4)}" fill="${col}" opacity="${(0.35 + R() * 0.45).toFixed(2)}"/>`;
    js += `tl.fromTo('#${pre}-mt${i}', { x: 0, y: 0 }, { x: ${r1((R() - 0.5) * 120)}, y: ${r1(-120 - R() * 220)}, duration: ${dur}, ease: 'none' }, 0);\n      `;
  }
  return [svg, js];
}
function rays(id, cx, cy, n, len, col, op, w = 0.06) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = a + w * Math.PI;
    s += `<path d="M${cx},${cy} L${r1(cx + Math.cos(a) * len)},${r1(cy + Math.sin(a) * len)} L${r1(cx + Math.cos(b) * len)},${r1(cy + Math.sin(b) * len)} Z" fill="${col}" opacity="${op}"/>`;
  }
  return `<g id="${id}">${s}</g>`;
}
// reel look: a swirling storm vortex seen in perspective, a glowing teal-green core inside spiral cloud arms.
// The inner group (class vtx) is spun by scene() over the scene's length. An optional lightning column (<id>-beam)
// drops from the core to `beamTo` (hidden; a scene shows it on a beat).
function vortex(id, cx, cy, R, o = {}) {
  if (!REEL) return '';
  const rnd = rng(o.seed || id.length * 97 + 13);
  const arm = (r0, r1x, W, a0, turns, fill, op) => {
    const L = [], Rr = [];
    for (let j = 0; j <= 32; j++) {
      const t = j / 32, a = a0 + t * turns * Math.PI * 2, r = r0 + (r1x - r0) * t, w = W * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7);
      L.push([r1(Math.cos(a) * (r + w / 2)), r1(Math.sin(a) * (r + w / 2))]); Rr.push([r1(Math.cos(a) * (r - w / 2)), r1(Math.sin(a) * (r - w / 2))]);
    }
    return `<path d="M${L.map((p) => p.join(',')).join(' L')} L${Rr.reverse().map((p) => p.join(',')).join(' L')} Z" fill="${fill}" opacity="${op}"/>`;
  };
  let arms = '';
  const N = o.arms || 8;
  // three passes: wide dark storm arms, teal mid arms, thin bright mint filaments near the eye
  for (let i = 0; i < N; i++) arms += arm(R * 0.2, R * (0.95 + rnd() * 0.2), R * (0.22 + rnd() * 0.1), (i / N) * 6.283 + rnd() * 0.5, 0.75 + rnd() * 0.3, ['#0b2436', '#0f3444', '#123c4a'][i % 3], 0.85);
  for (let i = 0; i < N; i++) arms += arm(R * 0.14, R * (0.7 + rnd() * 0.2), R * (0.1 + rnd() * 0.06), (i / N) * 6.283 + rnd() * 0.6, 0.8 + rnd() * 0.3, ['#1f7a72', '#2a9a84', '#1a6470'][i % 3], 0.75);
  for (let i = 0; i < N + 4; i++) arms += arm(R * 0.1, R * (0.42 + rnd() * 0.22), R * (0.025 + rnd() * 0.03), (i / (N + 4)) * 6.283 + rnd() * 0.6, 0.7 + rnd() * 0.4, ['#7affd0', '#b8ffe8', '#4fe0b0'][i % 3], 0.85);
  const beam = o.beamTo ? (() => {
    const R2 = rng(id.length * 7 + 3); let d = `M${cx},${cy}`, y = cy;
    const steps = 9; for (let i = 1; i <= steps; i++) { y = cy + ((o.beamTo - cy) * i) / steps; d += ` L${r1(cx + (i === steps ? 0 : (R2() - 0.5) * 70))},${r1(y)}`; }
    return `<g id="${id}-beam" opacity="0"><rect x="${cx - 70}" y="${cy}" width="140" height="${o.beamTo - cy}" fill="#7affd0" opacity="0.35" filter="url(#soft)"/>
      <path d="${d}" fill="none" stroke="#7affd0" stroke-width="26" opacity="0.45" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f0fffa" stroke-width="8" stroke-linejoin="round"/>
      <ellipse cx="${cx}" cy="${o.beamTo}" rx="260" ry="70" fill="url(#vtxCore)"/></g>`;
  })() : '';
  return KEEP(`<g pointer-events="none">
      <ellipse cx="${cx}" cy="${cy}" rx="${r1(R * 1.25)}" ry="${r1(R * 1.25 * (o.squash || 0.42))}" fill="url(#vtxHalo)"/>
      <g transform="translate(${cx},${cy}) scale(1,${o.squash || 0.42})"><g class="vtx">${arms}</g></g>
      <ellipse id="${id}-core" cx="${cx}" cy="${cy}" rx="${r1(R * 0.34)}" ry="${r1(R * 0.34 * (o.squash || 0.42))}" fill="url(#vtxCore)"/>
      ${beam}
    </g>`);
}
function deadTree(x, y, sc, flip = false) {
  const k = flip ? -sc : sc;
  return `<g transform="translate(${x},${y}) scale(${k},${sc})" fill="none" stroke="#1a0f14" stroke-linecap="round">
      <path d="M0,0 C4,-120 -6,-220 6,-330" stroke-width="22"/>
      <path d="M2,-180 C40,-220 70,-240 110,-300" stroke-width="12"/><path d="M80,-260 C100,-300 96,-330 120,-360" stroke-width="7"/>
      <path d="M4,-240 C-40,-280 -70,-300 -100,-360" stroke-width="11"/><path d="M-70,-300 C-96,-320 -120,-322 -140,-340" stroke-width="6"/>
      <path d="M6,-320 C10,-360 0,-390 14,-420" stroke-width="8"/><path d="M8,-360 C30,-380 40,-400 60,-410" stroke-width="5"/>
    </g>`;
}
function flames(id, x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}">
      <path id="${id}-a" d="M-110,0 C-130,-80 -70,-120 -80,-210 C-40,-150 -20,-170 -20,-260 C20,-190 50,-170 40,-240 C100,-170 110,-90 110,0 Z" fill="url(#flameG)"/>
      <path id="${id}-b" d="M-70,0 C-80,-60 -40,-90 -40,-150 C-10,-110 10,-120 10,-180 C40,-130 70,-90 70,0 Z" fill="#ffb84a"/>
      <path id="${id}-c" d="M-36,0 C-40,-40 -16,-60 -10,-100 C6,-70 30,-50 34,0 Z" fill="#fff1c2"/>
    </g></g>`;
}
function shakeKeys(seed, amp, n = 7) {
  const R = rng(seed), k = [];
  for (let i = 0; i < n; i++) { const f = amp * (1 - i / n); k.push(`{x:${r1((R() - 0.5) * 2 * f)},y:${r1((R() - 0.5) * 2 * f)},duration:0.04}`); }
  k.push('{x:0,y:0,duration:0.06}');
  return `[${k.join(',')}]`;
}

// ---------------- shell ----------------
const FONTS = `@font-face{font-family:'Mukta';src:url('assets/fonts/Mukta-Deva.woff2') format('woff2');font-weight:600;font-style:normal;unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF;}@font-face{font-family:'Cinzel';src:url('assets/fonts/Cinzel.woff2') format('woff2');font-weight:400 900;font-style:normal;unicode-range:U+0020-007F,U+00B7,U+2013-2014;}`;
const CSS = `
    #root{position:absolute;inset:0;overflow:hidden;background:#0b0816;}
    svg.stage{position:absolute;left:0;top:0;width:1080px;height:1920px;}
    .ol{stroke:${OL};stroke-width:5;stroke-linejoin:round;stroke-linecap:round;}
    .kw{position:absolute;left:110px;width:860px;top:196px;text-align:center;font-family:'Mukta','Cinzel',sans-serif;font-weight:600;font-size:64px;line-height:1.3;color:#fff8ec;text-shadow:0 2px 3px rgba(0,0,0,.55),0 0 22px rgba(0,0,0,.45);}
    .kw .ln{display:block;}
    .kw.dark{color:#3a1406;text-shadow:0 0 16px rgba(255,244,214,.95),0 0 4px rgba(255,244,214,.9);}${REEL ? `
    #root{filter:contrast(1.08) saturate(1.12);}
    .reelpaint{position:absolute;left:0;top:0;width:1080px;height:1920px;mix-blend-mode:soft-light;opacity:.55;pointer-events:none;}
    .kw,.kw.dark{font-family:'Mukta','Inter',sans-serif;font-size:72px;letter-spacing:1px;color:#ffffff;-webkit-text-stroke:7px #04111c;paint-order:stroke fill;
      text-shadow:0 4px 0 #04111c,0 0 26px rgba(70,255,200,.55),0 0 6px rgba(0,0,0,.6);}` : ''}`;
const FONTS_REEL = `@font-face{font-family:'Inter';src:url('assets/fonts/Inter-700.woff2') format('woff2');font-weight:600 800;font-style:normal;unicode-range:U+0020-007F,U+00B7,U+2013-2014;}`;
const PRELUDE = `
      const __root = gsap.timeline({ paused: true });
      const tl = gsap.timeline();
      const SR = '${STR_REST}', SD = '${STR_DRAWN}';
      const show = (s, t) => tl.set(s, { opacity: 1 }, t);
      const hide = (s, t) => tl.set(s, { opacity: 0 }, t);
      const kwIn = (s, t) => tl.fromTo(s + ' .ln', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' }, t);
      const kwOut = (s, t) => tl.fromTo(s + ' .ln', { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power2.in', immediateRender: false }, t);
      const EYES = ['O', 'C', 'G', 'W'], MOUTHS = ['N', 'S', 'O', 'C'];
      const face = (p, t, e, m) => {
        if (e) EYES.forEach((k) => tl.set(p + '-e' + k, { opacity: k === e ? 1 : 0 }, t));
        if (m) MOUTHS.forEach((k) => tl.set(p + '-m' + k, { opacity: k === m ? 1 : 0 }, t));
      };
      const brow = (p, t, a, d) => { tl.to(p + '-bL', { rotation: a, transformOrigin: '50% 50%', duration: d || 0.18, ease: 'power2.out' }, t); tl.to(p + '-bR', { rotation: -a, transformOrigin: '50% 50%', duration: d || 0.18, ease: 'power2.out' }, t); };
      const blink = (p, t, back) => { face(p, t, 'C'); face(p, t + 0.1, back || 'O'); };
      const shot = (s, L, t, d) => { show(s, t); tl.fromTo(s, { x: 0 }, { x: L, duration: d, ease: 'none', immediateRender: false }, t); hide(s, t + d); };
      const grow = (s, t, a, b, d, ease) => tl.fromTo(s, { attr: { transform: 'scale(' + a + ')' } }, { attr: { transform: 'scale(' + b + ')' }, duration: d, ease: ease, immediateRender: false }, t);
      const pop = (s, t, k) => { show(s, t); grow(s, t, 0.15, k, 0.42, 'expo.out'); tl.fromTo(s, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power1.in', immediateRender: false }, t + 0.2); };
      const loose = (p, t) => {
        tl.set(p + '-string', { attr: { points: SR } }, t); hide(p + '-nock', t);
        tl.fromTo(p + '-string', { attr: { points: SR } }, { attr: { points: SD }, duration: 0.24, ease: 'power2.inOut', immediateRender: false }, t + 0.1);
        show(p + '-nock', t + 0.3);
      };
      // gallop a chariot's horses for d seconds
      const gallop = (p, t, d) => ['-h1', '-h2'].forEach((h, i) => {
        tl.fromTo(p + h + '-lf', { attr: { transform: 'rotate(-28)' } }, { attr: { transform: 'rotate(24)' }, duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.17)), immediateRender: true }, t + i * 0.06);
        tl.fromTo(p + h + '-lb', { attr: { transform: 'rotate(22)' } }, { attr: { transform: 'rotate(-26)' }, duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.17)), immediateRender: true }, t + i * 0.06);
      });
      const camSet = (s, t, str) => tl.set(s, { attr: { transform: str } }, t);
      // the Aindrastra's lightning crackles: a deterministic on/off pattern across its three bolts
      const crackle = (p, t0, t1) => { let k = 0; for (let t = t0; t < t1; t += 0.09, k++) ['-z1', '-z2', '-z3'].forEach((z, i) => tl.set(p + z, { opacity: ((k * 7 + i * 3) % 5) < 2 ? 1 : 0 }, t)); ['-z1', '-z2', '-z3'].forEach((z) => tl.set(p + z, { opacity: 0 }, t1)); };
      const flick = (s, t, d, k) => tl.fromTo(s, { scaleY: 1 }, { scaleY: k, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.12) - 1), transformOrigin: '50% 100%', immediateRender: false }, t);
      const camT = (k, cx, cy) => 'translate(' + (cx * (1 - k)).toFixed(2) + ',' + (cy * (1 - k)).toFixed(2) + ') scale(' + k + ')';
      // rotate the bow arm about the shoulder by a delta (degrees) from its drawn pose
      const aimTo = (p, t, a, b, d) => tl.fromTo(p + '-RA', { attr: { transform: 'rotate(' + a + ')' } }, { attr: { transform: 'rotate(' + b + ')' }, duration: d, ease: 'power2.out', immediateRender: false }, t);
      const camC = (k, cx, cy) => 'translate(' + (540 - k * cx).toFixed(2) + ',' + (960 - k * cy).toFixed(2) + ') scale(' + k + ')';
      const camTo = (s, t, d, from, to, ease) => tl.fromTo(s, { attr: { transform: from } }, { attr: { transform: to }, duration: d, ease: ease || 'none', immediateRender: false }, t);
      const cam = (s, t, d, a, b, cx, cy, ease) => tl.fromTo(s, { attr: { transform: camT(a, cx, cy) } }, { attr: { transform: camT(b, cx, cy) }, duration: d, ease: ease || 'none', immediateRender: t === 0 }, t);
      const fadeIn = (s, t, d) => tl.fromTo(s, { opacity: 1 }, { opacity: 0, duration: d, ease: 'power2.out', immediateRender: false }, t);
      const fadeOut = (s, t, d, to) => tl.fromTo(s, { opacity: 0 }, { opacity: to === undefined ? 1 : to, duration: d, ease: 'power2.in', immediateRender: false }, t);`;

// bloom dissolve: each scene opens out of (and closes into) a soft, over-bright blur; the hook keeps a sharp first frame, the finale a sharp last one
function bloom(id, dur) {
  const st = '#' + id + '-stage';
  let j = '';
  if (id !== 'hook') j += `tl.fromTo('${st}', { filter: 'blur(14px) brightness(1.45)' }, { filter: 'blur(0px) brightness(1)', duration: 0.6, ease: 'power2.out', immediateRender: true }, 0); tl.set('${st}', { filter: 'none' }, 0.62);`;
  if (id !== LAST) j += ` tl.fromTo('${st}', { filter: 'blur(0px) brightness(1)' }, { filter: 'blur(14px) brightness(1.45)', duration: 0.5, ease: 'power2.in', immediateRender: false }, ${r1(dur - 0.5)});`;
  return j;
}
// foreground bokeh: big, soft, out-of-focus discs drifting in front of the action (depth of field)
function bokeh(id, n, seed, cols, d) {
  const R = rng(seed);
  let s = '', j = '';
  for (let i = 0; i < n; i++) {
    const x = r1(R() * 1080), y = r1(300 + R() * 1300), r = r1(40 + R() * 70), c = cols[i % cols.length];
    s += `<circle id="${id}${i}" cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${(0.12 + R() * 0.16).toFixed(2)}" filter="url(#soft)"/>`;
    j += `tl.fromTo('#${id}${i}', { x: 0, y: 0 }, { x: ${r1((R() - 0.5) * 140)}, y: ${r1(-60 - R() * 120)}, duration: ${d}, ease: 'none', immediateRender: true }, 0);\n      `;
  }
  return [`<g pointer-events="none">${s}</g>`, j];
}
// reel look, screen-space layer over every scene: drifting teal mist low in the frame, glowing green-teal motes
// rising through the shot, deep navy shade at the top and bottom; the vortices spin for the length of the scene
function reelFx(id, dur) {
  if (!REEL) return ['', ''];
  const R = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  let s = '', j = '';
  for (let i = 0; i < 4; i++) {
    s += `<ellipse id="${id}-mist${i}" cx="${r1(R() * 1080)}" cy="${r1(1800 + R() * 200)}" rx="${r1(420 + R() * 260)}" ry="${r1(80 + R() * 50)}" fill="url(#mistG)"/>`;
    j += `tl.fromTo('#${id}-mist${i}', { x: ${r1(-160 - R() * 120)} }, { x: ${r1(160 + R() * 160)}, duration: ${dur}, ease: 'none', immediateRender: true }, 0);\n      `;
  }
  for (let i = 0; i < 18; i++) {
    const r = 2.5 + R() * 4;
    s += `<g id="${id}-mo${i}" opacity="${(0.45 + R() * 0.5).toFixed(2)}"><circle cx="${r1(R() * 1080)}" cy="${r1(500 + R() * 1400)}" r="${r1(r * 4)}" fill="url(#moteG)"/></g>`;
    j += `tl.fromTo('#${id}-mo${i}', { x: 0, y: 0 }, { x: ${r1(40 + R() * 160)}, y: ${r1(-200 - R() * 380)}, duration: ${dur}, ease: 'none', immediateRender: true }, 0);\n      `;
  }
  s += `<rect width="1080" height="1920" fill="url(#shadeG)"/>`;
  j += `gsap.utils.toArray('#${id}-stage .vtx').forEach((el, i) => tl.fromTo(el, { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(' + (i % 2 ? -1 : 1) * ${r1(dur * 9)} + ')' }, duration: ${dur}, ease: 'none', immediateRender: true }, 0));
      gsap.utils.toArray('#${id}-stage [id$="-core"]').forEach((el) => tl.fromTo(el, { opacity: 0.75 }, { opacity: 1, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(dur / 0.9))}, immediateRender: true }, 0));`;
  return [`<g pointer-events="none">${s}</g>`, j];
}
function scene(id, dur, svg, html, js) {
  const [fxSvg, fxJs] = reelFx(id, dur);
  return `<template>
  <style>
    ${FONTS}${REEL ? FONTS_REEL : ''}
    ${CSS}
  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${dur}" data-width="1080" data-height="1920">
    <svg id="${id}-stage" class="stage" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
${defs()}
${reelRemap(svg)}
${fxSvg}
    </svg>
${REEL ? '    <img class="reelpaint" src="assets/reel/paint.png" alt=""/>\n' : ''}${html}
  </div>
  <script>
    (function () {${PRELUDE}${PRE2}
${js}
      ${fxJs}
      ${bloom(id, dur)}
      __root.add(tl, 0); tl.timeScale(__TS__);
      window.__timelines["${id}"] = __root;
    })();
  </script>
</template>
`;
}
const kw = (id, start, dur, text, top, dark) => `    <div id="${id}" class="kw clip${dark ? ' dark' : ''}" data-start="${start}" data-duration="${dur}"${top ? ` style="top:${top}px"` : ''}><span class="ln">${tr(text)}</span></div>`;

// ======================= Hari Singh Nalwa: palettes, people, props, settings =======================
const scenes = [];
const SAFF = '#f0902a', KBLUE = '#1f3a8a';
Object.assign(PAL, {
  // Sardar Hari Singh Nalwa: blue dastar with a saffron band, chakar and kalgi; kesari chola under char-aina plate; steel kara; full black beard
  nalwa: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#c8283a', clothSh: '#9a1c2a', border: '#e0b040', sash: null, torso: '#c8283a', sleeve: '#c8283a', band: '#c9ccd6', armband: false,
    vambrace: true, shawl: '#f2e6c8', legs: '#c8a040', shoe: '#a01a2a', belt: '#f0c030', neck: false, armor: 'gold', gem: '#c8283a', shieldCol: '#b87a4a',
    crown: '#c8283a', crownSh: '#9a1c2a', hw: 'nalwa', hair: '#1d1410', beard: '#8a8078', beardHi: '#c8c0b8', beardType: 'long', stache: 'curl',
    glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 10, angry: true },
  // the young Hari Singh: same face, first beard, a plain dastar, no armour
  young: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#eea040', clothSh: '#c8801a', border: KBLUE, sash: KBLUE, torso: '#eea040', sleeve: '#eea040', band: '#c9ccd6', armband: false,
    legs: '#f4ead8', shoe: '#5a2a14', belt: '#f4ead8', neck: false, gem: '#c8283a', crown: '#c8283a', crownSh: '#9a1c2a', dastarBand: '#f0a020', hw: 'dastarYoung',
    hair: '#1d1410', beard: '#2a1a12', beardType: 'young', glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 8 },
  // Maharaja Ranjit Singh: white beard, cream attire, jewelled royal turban; blind in one eye (drawn closed, with dignity)
  ranjit: { skin: '#d9a476', skinSh: '#b8845a', cloth: '#f6f0e0', clothSh: '#e0d6c0', border: '#e0b040', sash: '#e0b040', torso: '#f6f0e0', sleeve: '#f6f0e0', band: '#e0b040', armband: false,
    legs: '#f6f0e0', shoe: '#8a2a1a', belt: '#e0b040', gem: '#2f8a4a', crown: '#f6f0e0', crownSh: '#d8ccb0', hw: 'royal',
    hair: '#f2eee6', beard: '#f2eee6', beardHi: '#c8c0b0', beardType: 'full', oneEye: true, glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 7 },
  // Sardar Akbar Khan: white turban over a maroon kulla, green chapan robe, trimmed dark beard; eyes glow amber
  akbar: { skin: '#d6a07a', skinSh: '#b8805a', cloth: '#2e5a3a', clothSh: '#1f4028', border: '#e0b040', sash: null, torso: '#e8dcc4', sleeve: '#2e5a3a', robe: '#2e5a3a', robeStripe: '#7a2a2a',
    band: '#e0b040', armband: false, legs: '#e8dcc4', shoe: '#4a2a14', belt: '#7a2a2a', neck: false, gem: '#2f8a4a', crown: '#ece6d8', crownSh: '#c8c0b0', kulla: '#7a2a2a', hw: 'afghan',
    hair: '#1a1210', beard: '#1a1210', beardType: 'trim', glow: '#fff0d0', eg: 'amb', lid: 6, browW: 9 },
  // Sardar Azim Khan (Nowshera): grey-blue turban over a green kulla, slate chapan, greying beard
  azim: { skin: '#d6a07a', skinSh: '#b8805a', cloth: '#3a4a5a', clothSh: '#2a3644', border: '#e0b040', sash: null, torso: '#e8dcc4', sleeve: '#3a4a5a', robe: '#3a4a5a', robeStripe: '#5a7a8a',
    band: '#e0b040', armband: false, legs: '#e8dcc4', shoe: '#4a2a14', belt: '#2e5a3a', neck: false, gem: '#2f8a4a', crown: '#d8dce4', crownSh: '#a8b0bc', kulla: '#2e5a3a', hw: 'afghan',
    hair: '#2a2420', beard: '#4a4440', beardHi: '#8a8480', beardType: 'trim', glow: '#fff0d0', eg: 'amb', lid: 6, browW: 9 },
  // an Afghan mother in a chadar
  mother: { skin: '#e0b088', skinSh: '#c08a68', cloth: '#8a2a3a', clothSh: '#6a1a2a', border: '#e0b040', sash: null, torso: '#8a2a3a', sleeve: '#8a2a3a', band: '#e0b040', armband: false,
    legs: '#8a2a3a', shoe: '#4a2a14', belt: '#8a2a3a', neck: false, gem: '#c8283a', crown: '#d8c8a8', crownSh: '#b8a888', hw: 'chadar', hair: '#1a1210', glow: '#fff3b0', lid: 5, browW: 6 },
  // Mahan Singh, commander of the Jamrud garrison
  mahan: { skin: '#c8946a', skinSh: '#a8744a', cloth: '#2a4a8a', clothSh: '#1f3a6a', border: SAFF, sash: SAFF, torso: '#2a4a8a', sleeve: '#2a4a8a', band: '#c9ccd6', armband: false,
    legs: '#f4ead8', shoe: '#5a2a14', belt: SAFF, neck: false, gem: '#2f6fd6', crown: SAFF, crownSh: '#c8701a', dastarBand: '#2a4a8a', hw: 'dastarYoung',
    hair: '#1d1410', beard: '#2a1e18', beardType: 'full', glow: '#fff3b0', eg: 'lak', lid: 5, browW: 8 },
});

// a generic Afghan horseman / swordsman (unnamed; rival army, drawn with respect)
PAL.ghazi = { ...PAL.akbar, robe: '#5a4a3a', sleeve: '#5a4a3a', cloth: '#5a4a3a', clothSh: '#3e3226', robeStripe: '#2e5a3a', kulla: '#2e5a3a', crown: '#e0d8c8', beard: '#2a1e18' };
// poses: a raised talwar (R) and a dhal shield (L); arms are [shoulder, elbow, held item]
const swordUp = () => ({ R: [-150, -24, 'sword'], L: [28, -40, 'shield'] });
const swordHigh = () => ({ R: [-168, -8, 'sword'], L: [34, -50, 'shield'] });
const swordGuard = () => ({ R: [96, 34, 'sword'], L: [44, -64, 'shield'] });
const swordDown = () => ({ R: [-14, 8, 'sword'], L: [12, -10, 'shield'] });
const lanceDown = () => ({ R: [-8, 4, 'lance'], L: [10, -6] });

// ---- small soldiers in ranks (feet at 0,0, ~330 units tall): side 'k' = Khalsa, 'a' = Afghan ----
function sipahi(id, x, y, k, flip, side, weapon) {
  const K = side === 'k';
  const skin = K ? '#c8946a' : '#cf9a74';
  const coat = K ? (weapon === 'lance' ? '#2a4a8a' : SAFF) : ['#2e5a3a', '#5a4a3a', '#3a4a5a'][Math.floor((x * 7 + y) % 3 + 3) % 3];
  const turban = K ? (weapon === 'lance' ? SAFF : KBLUE) : '#e8e0d0';
  const beard = K ? '#1d1410' : '#2a1e18';
  const head = K
    ? `<path d="M-40,-236 C-50,-280 -30,-312 0,-316 C30,-312 50,-280 40,-236 Q0,-248 -40,-236 Z" fill="${turban}" class="ol" style="stroke-width:4"/><path d="M-38,-252 Q0,-264 36,-276" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="4"/>`
    : `<path d="M-20,-250 L-14,-306 Q0,-314 14,-306 L20,-250 Z" fill="#7a2a2a" class="ol" style="stroke-width:4"/><path d="M-44,-232 C-56,-262 -36,-282 0,-282 C36,-282 56,-262 44,-232 Q0,-248 -44,-232 Z" fill="${turban}" class="ol" style="stroke-width:4"/>`;
  const wpn = weapon === 'jezail'
    ? `<g transform="rotate(-34 30 -150)"><rect x="24" y="-330" width="9" height="210" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/><path d="M22,-136 L40,-136 L46,-90 L18,-96 Z" fill="#7a4a24" class="ol" style="stroke-width:3"/><rect x="25" y="-340" width="7" height="16" fill="#9aa2ae"/><circle cx="28" cy="-170" r="10" fill="${skin}" class="ol" style="stroke-width:3"/><circle cx="28" cy="-262" r="10" fill="${skin}" class="ol" style="stroke-width:3"/></g>`
    : weapon === 'lance'
    ? `<rect x="32" y="-176" width="20" height="74" rx="10" fill="${coat}" class="ol"/><path d="M40,-80 L40,-400" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M40,-80 L40,-400" stroke="#8a5a2a" stroke-width="4.5"/><path d="M33,-400 L40,-436 L47,-400 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/><path d="M42,-392 L74,-384 L42,-374 Z" fill="${SAFF}" class="ol" style="stroke-width:2"/><circle cx="41" cy="-104" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>`
    : `<g transform="rotate(30 44 -168)"><rect x="34" y="-246" width="20" height="82" rx="10" fill="${coat}" class="ol"/><path d="M40,-250 C34,-300 42,-340 62,-372 C56,-330 52,-296 50,-250 Z" fill="#e8edf4" class="ol" style="stroke-width:3"/><rect x="32" y="-254" width="26" height="7" rx="3" fill="#e0b040" class="ol" style="stroke-width:2"/><circle cx="44" cy="-246" r="11" fill="${skin}" class="ol" style="stroke-width:3"/></g>`;
  const shield = K && weapon !== 'lance' ? `<circle cx="-50" cy="-128" r="30" fill="#3a2418" class="ol" style="stroke-width:4"/><circle cx="-50" cy="-128" r="23" fill="none" stroke="#e0b040" stroke-width="4"/><circle cx="-50" cy="-128" r="6" fill="#c9ccd6"/>` : '';
  return MILD(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      <rect x="-28" y="-74" width="22" height="74" rx="10" fill="#efe6d4" class="ol"/><rect x="6" y="-74" width="22" height="74" rx="10" fill="#efe6d4" class="ol"/>
      <path d="M-44,-176 Q-52,-124 -48,-50 L48,-50 Q52,-124 44,-176 Q0,-190 -44,-176 Z" fill="${coat}" class="ol"/>
      ${K ? `<path d="M-30,-172 L30,-172 L28,-118 L-28,-118 Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/><circle cx="0" cy="-145" r="8" fill="#e0b040"/>` : `<path d="M-40,-174 L-52,-52 L-34,-52 L-24,-176 Z M40,-174 L52,-52 L34,-52 L24,-176 Z" fill="rgba(0,0,0,.18)"/>`}
      <rect x="-44" y="-104" width="88" height="12" rx="4" fill="${K ? KBLUE : '#7a2a2a'}" class="ol" style="stroke-width:3"/>
      <rect x="-56" y="-172" width="20" height="78" rx="10" fill="${coat}" class="ol" transform="rotate(12 -46 -172)"/><circle cx="-62" cy="-94" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>
      ${wpn}
      <circle cx="0" cy="-214" r="36" fill="${skin}" class="ol"/>
      <path d="M-34,-214 C-38,-178 -18,-160 0,-158 C18,-160 38,-178 34,-214 L26,-212 C24,-196 12,-190 0,-192 C-12,-190 -24,-196 -26,-212 Z" fill="${beard}"/>
      <path d="M-16,-198 Q0,-206 16,-198" fill="none" stroke="${beard}" stroke-width="6" stroke-linecap="round"/>
      <path d="M-18,-226 L-5,-220 M18,-226 L5,-220" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/><ellipse cx="11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/>
      <circle cx="-10" cy="-213" r="3.4" fill="${OL}"/><circle cx="12" cy="-213" r="3.4" fill="${OL}"/>
      ${head}
      ${shield}
    </g></g>`);
}
// ---- a mounted soldier: horse (facing +x) with a rider in saddle; legs swing in groups <id>-h-lf / <id>-h-lb ----
function sawar(id, x, y, k, flip, side, weapon = 'sword') {
  const K = side === 'k';
  const coat = K ? ['#f2eee6', '#6a4a2a', '#3a2418'][Math.abs(Math.round(x)) % 3] : ['#4a2e1e', '#2a1a14', '#8a6a4a'][Math.abs(Math.round(x)) % 3];
  const mane = coat === '#f2eee6' ? '#c8c0b0' : '#0f0a08';
  const rider = sipahi(`${id}-r`, -10, -120, 1, false, side, weapon);
  return MILD(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      ${rider}
      ${horse(`${id}-h`, 0, 0, 1, coat, mane)}
      <path d="M-60,-178 Q-10,-196 50,-180 L44,-150 Q-10,-164 -56,-150 Z" fill="${K ? '#c8283a' : '#2e5a3a'}" class="ol" style="stroke-width:3"/>
      <path d="M0,-176 L34,-120 L22,-64" fill="none" stroke="${OL}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,-176 L34,-120 L22,-64" fill="none" stroke="#efe6d4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="32" cy="-58" rx="18" ry="9" fill="#4a2a14" class="ol" style="stroke-width:3"/>
    </g></g>`);
}
// ---- a hero on horseback: horse (scale hk) with the full puppet seated in the saddle ----
// o = { X, Y, s, hk, flip, arms, ex, coat, mane }; the rider is drawn in front of the horse's far side, his near leg over its flank
function heroRide(p, kind, o) {
  const pal = PAL[kind];
  const hk = o.hk || 1.9, fl = o.flip ? -1 : 1;
  const tX = o.X + fl * -10 * hk, tY = o.Y - 172 * hk + 300 * o.s;
  const hip = [tX + fl * 26 * o.s, tY - 300 * o.s], knee = [tX + fl * 70 * o.s, o.Y - 118 * hk], foot = [tX + fl * 54 * o.s, o.Y - 52 * hk];
  const leg = `<path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${OL}" stroke-width="${r1(44 * o.s)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${pal.legs || pal.skin}" stroke-width="${r1(32 * o.s)}" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="${r1(foot[0] + fl * 16 * o.s)}" cy="${r1(foot[1] + 6 * o.s)}" rx="${r1(30 * o.s)}" ry="${r1(13 * o.s)}" fill="${pal.shoe || pal.skin}" class="ol"/>`;
  const skirt = `<g transform="translate(${r1(tX)},${r1(tY)}) scale(${r1(fl * o.s * 100) / 100},${o.s})"><path d="M-70,-306 L70,-306 L104,-200 Q0,-180 -104,-200 Z" fill="${pal.cloth}" class="ol"/><path d="M-102,-214 Q0,-196 102,-214" stroke="${pal.border}" stroke-width="8" fill="none"/></g>`;
  const horseSvg = `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${fl},1)">${horse(`${p}-h1`, 0, 0, hk, o.coat || '#f2eee6', o.mane || '#c8c0b0')}
      <path d="M${-70 * hk},${-182 * hk} Q0,${-198 * hk} ${60 * hk},${-182 * hk} L${54 * hk},${-150 * hk} Q0,${-164 * hk} ${-64 * hk},${-150 * hk} Z" fill="${kind === 'nalwa' || kind === 'young' ? '#c8283a' : '#2e5a3a'}" class="ol"/>
      <path d="M${-50 * hk},${-172 * hk} Q0,${-184 * hk} ${44 * hk},${-172 * hk}" fill="none" stroke="#e0b040" stroke-width="5" stroke-dasharray="2 12"/></g>`;
  return KEEP(`<g id="${p}-ride">${horseSvg}${skirt}${toon(p, kind, { X: tX, Y: tY, s: o.s, flip: o.flip, arms: o.arms, ex: o.ex, layer: 'upper' })}${leg}</g>`);
}
// ---- the tiger (side view facing +x, paws at 0,0) ----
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
function khanda(k, col = KBLUE) {
  return `<g transform="scale(${k})">
      <circle r="34" fill="none" stroke="${col}" stroke-width="9"/>
      <path d="M0,-64 L7,-44 L6,30 L0,40 L-6,30 L-7,-44 Z" fill="${col}"/>
      <rect x="-14" y="30" width="28" height="7" rx="3" fill="${col}"/><rect x="-4" y="36" width="8" height="18" rx="3" fill="${col}"/>
      <path d="M-26,52 C-64,40 -70,-6 -50,-34 C-58,-4 -50,26 -20,40 Z" fill="${col}"/>
      <path d="M26,52 C64,40 70,-6 50,-34 C58,-4 50,26 20,40 Z" fill="${col}"/>
    </g>`;
}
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
function fortJamrud(id, x, y, k) {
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
// a dark room at night: mud walls, a lamp niche, a window onto the moonlit mountains
function roomBg(pre) {
  return `<rect x="-300" y="-300" width="1680" height="2520" fill="#3a2418"/>
      <rect x="560" y="420" width="380" height="520" rx="12" fill="#1a1a3a" class="ol"/>
      <clipPath id="${pre}-win"><rect x="566" y="426" width="368" height="508" rx="8"/></clipPath>
      <g clip-path="url(#${pre}-win)"><rect x="560" y="420" width="380" height="520" fill="#1c2050"/>${stars(30, 621, 940).replace(/cx="(\d+(\.\d+)?)"/g, (m, v) => `cx="${r1(566 + (Number(v) / 1080) * 368)}"`)}
        <circle cx="840" cy="520" r="40" fill="#f4f0e0"/><circle cx="840" cy="520" r="90" fill="url(#moonG)"/>
        <path d="M560,940 L560,820 L640,740 L700,800 L780,700 L860,780 L940,720 L940,940 Z" fill="#2a2a4a"/>
        <g id="${pre}-rider" opacity="0"><g transform="translate(700,800) scale(0.42)">${horse(pre + '-rh', 0, 0, 1, '#0a0a1a', '#0a0a1a').replace(/fill="#[0-9a-f]{6}"/gi, 'fill="#0a0a1a"')}<path d="M-30,-170 L-20,-330 Q0,-350 20,-330 L30,-170 Z M-30,-330 Q0,-400 30,-330 Z" fill="#0a0a1a"/><path d="M8,-300 L60,-470" stroke="#0a0a1a" stroke-width="10"/></g></g></g>
      <path d="M560,680 L940,680 M750,420 L750,940" stroke="#5a3a24" stroke-width="16"/>
      <rect x="140" y="560" width="200" height="220" rx="100" fill="#2a1810" class="ol"/>
      <ellipse cx="240" cy="760" rx="44" ry="14" fill="#8a5a2a" class="ol"/><path d="M240,748 C228,724 236,706 240,690 C246,706 254,724 240,748 Z" fill="#ffd36a"/>
      <circle id="${pre}-lamp" cx="240" cy="720" r="360" fill="url(#lampG)" opacity="0.85"/>
      <rect x="-300" y="1500" width="1680" height="800" fill="#4a2e1e"/>`;
}
// an Afghan village at night under the Khyber cliffs; a rider appears on the ridge against the moon (gold = the legend)
function villageNight(pre, gold) {
  const R = rng(gold ? 931 : 921);
  let houses = '';
  [[120, 1500, 1.1], [330, 1440, 0.9], [560, 1520, 1.2], [790, 1450, 0.95], [980, 1530, 1.1], [240, 1680, 1.3], [700, 1700, 1.35], [450, 1640, 1.0], [960, 1720, 1.2]].forEach(([x, y, k], i) => {
    const w = 120 * k, h = 90 * k;
    houses += `<rect x="${r1(x - w)}" y="${r1(y - h)}" width="${r1(2 * w)}" height="${r1(h)}" fill="${i % 2 ? '#3a2a30' : '#33242c'}" class="ol" style="stroke-width:3"/>
      <rect x="${r1(x - w - 6)}" y="${r1(y - h - 10)}" width="${r1(2 * w + 12)}" height="12" fill="#2a1c24" class="ol" style="stroke-width:3"/>
      <rect id="${pre}-win${i}" x="${r1(x - 14 * k + (R() - 0.5) * w)}" y="${r1(y - h * 0.7)}" width="${r1(26 * k)}" height="${r1(30 * k)}" rx="${r1(12 * k)}" fill="#ffcf6a"/>
      <circle cx="${r1(x - 1 * k + (R() - 0.5) * w * 0.2)}" cy="${r1(y - h * 0.55)}" r="${r1(60 * k)}" fill="url(#lampG)" opacity="0.5"/>`;
  });
  const riderFill = gold ? '#ffd36a' : '#0a0a18';
  const rider = `<g transform="translate(690,830) scale(0.62)"><g ${gold ? 'filter="url(#ghostGold)"' : ''}>${horse(pre + '-rh', 0, 0, 1, riderFill, riderFill).replace(/fill="#[0-9a-fA-F]{6}"/g, `fill="${riderFill}"`).replace(/class="ol"/g, '')}
      <path d="M-34,-176 L-26,-330 Q0,-350 26,-330 L34,-176 Z" fill="${riderFill}"/><circle cx="0" cy="-362" r="34" fill="${riderFill}"/><path d="M-36,-380 Q0,-440 36,-380 Z" fill="${riderFill}"/>
      ${[-26, 0, 26].map((x) => `<path d="M${x},-420 Q${x - 8},-470 ${x + 4},-500" stroke="${riderFill}" stroke-width="9" fill="none"/>`).join('')}
      <path d="M20,-300 L70,-330 L130,-560" stroke="${riderFill}" stroke-width="12" fill="none" stroke-linecap="round"/></g></g>`;
  return `<linearGradient id="${pre}-nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a22"/><stop offset="0.6" stop-color="#1c1c48"/><stop offset="1" stop-color="#3a2c52"/></linearGradient>
      <rect x="-300" y="-300" width="1680" height="2520" fill="url(#${pre}-nsky)"/>
      ${stars(80, gold ? 941 : 942, 1000)}
      ${vortex(pre + '-vx', 360, 330, 560)}
      <circle cx="700" cy="640" r="300" fill="url(#moonG)"/>${moon(pre + '-mn', 700, 640, 120)}
      <path d="M-300,1000 L-100,860 L120,940 L330,800 L520,880 L690,830 L880,900 L1080,780 L1380,900 L1380,2300 L-300,2300 Z" fill="#141228"/>
      <g id="${pre}-rider" opacity="0">${rider}</g>
      <path d="M-300,1180 L100,1060 L380,1140 L700,1040 L1000,1120 L1380,1060 L1380,2300 L-300,2300 Z" fill="#1e1a30"/>
      <rect x="-300" y="1400" width="1680" height="900" fill="#251c2a"/>
      ${houses}
      <rect x="-300" y="1760" width="1680" height="600" fill="#1c1420"/>`;
}
// a charpai bed with a child under a quilt (head drawn with babyHead, older-child scale)
function charpai(pre, x, y) {
  return `<g transform="translate(${x},${y})">
      <rect x="-330" y="-40" width="660" height="40" fill="#8a5a2a" class="ol"/>
      <rect x="-320" y="0" width="26" height="140" fill="#6a4020" class="ol"/><rect x="294" y="0" width="26" height="140" fill="#6a4020" class="ol"/>
      <ellipse cx="-200" cy="-70" rx="110" ry="44" fill="#f4ead8" class="ol"/>
      <g transform="translate(-190,-170) scale(0.95)">${babyHead(pre + '-kid', { e: 'C', m: 'N' })}</g>
      <g id="${pre}-quilt"><path d="M-300,-40 Q-290,-112 -170,-104 Q100,-140 310,-110 L320,-30 Z" fill="#2a6a8a" class="ol"/>
        <path d="M-260,-60 L300,-80 M-200,-110 L290,-110" stroke="#e0b040" stroke-width="5" stroke-dasharray="14 14"/></g>
    </g>`;
}
// a river plain with a hill (Nowshera)
function nowsheraBg(pre, o = {}) {
  return `<linearGradient id="${pre}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6a9a"/><stop offset="0.6" stop-color="#d89a6a"/><stop offset="1" stop-color="#f0c48a"/></linearGradient>
      <rect x="-300" y="-300" width="1680" height="2520" fill="url(#${pre}-sky)"/>
      ${REEL ? stars(50, 7011, 900) + vortex(pre + '-vx', 540, o.vxY || 430, 660, { beamTo: o.beamTo }) : ''}
      ${ridge(980, 140, 701, '#7a6a8a', 80)}
      <path d="M560,1220 Q760,820 980,880 Q1180,940 1380,1200 Z" fill="#8a7a4a" class="ol"/>
      <rect x="-300" y="1180" width="1680" height="1200" fill="#b8a060"/>
      ${o.river === false ? '' : `<path d="M-300,1290 Q300,1250 640,1300 Q900,1340 1380,1290 L1380,1380 Q900,1420 640,1390 Q300,1350 -300,1390 Z" fill="#6a9ab8" class="ol"/>
      <path d="M-200,1330 Q100,1316 300,1334 M500,1352 Q700,1368 900,1356" stroke="#d8ecf4" stroke-width="5" fill="none" opacity="0.7"/>`}
      <path d="M-300,1500 Q540,1460 1380,1520 L1380,2300 L-300,2300 Z" fill="#a08a4a"/>`;
}
// the fort's courtyard at night (inside the walls)
function courtyardBg(pre) {
  return `<rect x="-300" y="-300" width="1680" height="2520" fill="#1e1830"/>
      ${stars(40, 811, 500)}
      ${vortex(pre + '-vx', 540, 250, 560)}
      <rect x="-300" y="560" width="1680" height="1100" fill="#7a5a3a" class="ol"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<path d="M-300,${600 + i * 104} L1380,${600 + i * 104}" stroke="#5a3e24" stroke-width="4"/>`).join('')}
      ${[...Array(18)].map((_, i) => `<rect x="${-300 + i * 100}" y="520" width="60" height="44" fill="#7a5a3a" class="ol"/>`).join('')}
      <rect x="-300" y="1600" width="1680" height="700" fill="#4a3424"/>
      ${[[180, 900], [900, 900]].map(([x, y], i) => `<g><rect x="${x - 8}" y="${y}" width="16" height="90" fill="#3a2418"/><path id="${pre}-tf${i}" d="M${x},${y} C${x - 24},${y - 30} ${x - 6},${y - 60} ${x},${y - 84} C${x + 8},${y - 60} ${x + 24},${y - 30} ${x},${y} Z" fill="url(#flameG)"/><circle cx="${x}" cy="${y - 30}" r="200" fill="url(#lampG)" opacity="0.7"/></g>`).join('')}`;
}

// ---- extra timeline helpers available in every scene ----
const PRE2 = `
      // gallop any horse() whose legs are <sel>-lf / <sel>-lb
      const gallopH = (sel, t, d, per, ph) => { per = per || 0.17; ph = ph || 0;
        tl.fromTo(sel + '-lf', { attr: { transform: 'rotate(-28)' } }, { attr: { transform: 'rotate(26)' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / per)), immediateRender: true }, t + ph);
        tl.fromTo(sel + '-lb', { attr: { transform: 'rotate(24)' } }, { attr: { transform: 'rotate(-28)' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / per)), immediateRender: true }, t + ph); };
      // a bob for riders and marching soldiers
      const bob = (sel, t, d, a, per) => tl.fromTo(sel, { y: 0 }, { y: -(a || 10), duration: per || 0.17, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / (per || 0.17))), immediateRender: false }, t);
      // a flag rippling in the wind
      const wave = (sel, t, d, a) => tl.fromTo(sel, { attr: { transform: 'skewY(' + (a || 5) + ') scale(1,1)' } }, { attr: { transform: 'skewY(' + -(a || 5) + ') scale(0.93,1.03)' }, duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.55)), immediateRender: true }, t);
      // fire a cannon: flash, recoil, smoke
      const fireC = (id, t, smk) => { pop(id + '-fl', t, 1.4); tl.fromTo(id + '-barrel', { x: 0 }, { x: -26, duration: 0.07, ease: 'power3.out', immediateRender: false }, t); tl.to(id + '-barrel', { x: 0, duration: 0.5, ease: 'power2.inOut' }, t + 0.1);
        if (smk) puff(smk, t + 0.02, 1.6); };
      // a smoke or dust puff: grows and fades
      const puff = (sel, t, k, d) => { show(sel, t); grow(sel, t, 0.3, k || 1.5, d || 1.6, 'power2.out'); tl.fromTo(sel, { opacity: 0.95 }, { opacity: 0, duration: (d || 1.6) * 0.8, ease: 'power1.in', immediateRender: false }, t + (d || 1.6) * 0.3); };
      // a sword swing: rotate the sword arm about the shoulder by a delta (degrees)
      const swing = (p, t, a, b, d, ease) => tl.fromTo(p + '-RA', { attr: { transform: 'rotate(' + a + ')' } }, { attr: { transform: 'rotate(' + b + ')' }, duration: d, ease: ease || 'power3.in', immediateRender: false }, t);
      const swingL = (p, t, a, b, d, ease) => tl.fromTo(p + '-LA', { attr: { transform: 'rotate(' + a + ')' } }, { attr: { transform: 'rotate(' + b + ')' }, duration: d, ease: ease || 'power2.out', immediateRender: false }, t);
      // a shockwave ring + spark burst at a point (elements made by clashFx)
      // cut between two shots inside a scene with a quick white bloom
      const cutTo = (a, b, t, w) => { hide(a, t); show(b, t); if (w) tl.fromTo(w, { opacity: 0.8 }, { opacity: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, t); };
      // speech: alternate the mouth between chant (open) and neutral
      const talk = (p, t0, t1, per) => { let k = 0; for (let t = t0; t < t1; t += (per || 0.22), k++) face(p, t, null, k % 2 ? 'N' : 'C'); face(p, t1, null, 'N'); };
      const clash = (id, t, k) => { show(id + '-ring', t); grow(id + '-ring', t, 0.3, k || 3, 0.9, 'power1.out'); tl.fromTo(id + '-ring', { opacity: 1 }, { opacity: 0, duration: 0.5, immediateRender: false }, t + 0.4); pop(id + '-b', t, 1.6); };`;
// the elements clash() animates: a burst and a ring, centred on a point
const clashFx = (id, x, y, kind = 'W', r = 110) => burst(id + '-b', x, y, kind, r) + `<g transform="translate(${r1(x)},${r1(y)})"><circle id="${id}-ring" r="60" fill="none" stroke="#fff4d6" stroke-width="7" opacity="0"/></g>`;
// sparks flying from a point (svg, js) between t and t+d
function sparksAt(pre, x, y, n, t, d, seed, cols = ['#ffe2a6', '#fff4d6']) {
  const R = rng(seed); let s = '', j = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + R() * 0.3, dd = 110 + R() * 160;
    s += `<circle id="${pre}${i}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(3 + R() * 4)}" fill="${cols[i % cols.length]}" opacity="0"/>`;
    j += `show('#${pre}${i}', ${t}); tl.fromTo('#${pre}${i}', { x: 0, y: 0 }, { x: ${r1(Math.cos(a) * dd)}, y: ${r1(Math.sin(a) * dd)}, duration: ${d}, ease: 'power1.out', immediateRender: false }, ${t}); tl.fromTo('#${pre}${i}', { opacity: 1 }, { opacity: 0, duration: 0.3, immediateRender: false }, ${r1(t + d - 0.25)});\n      `;
  }
  return [s, j];
}
// dust drifting across the frame (svg, js)
function dust(pre, n, seed, dur, y0 = 900, y1 = 1900) {
  const R = rng(seed); let s = '', j = '';
  for (let i = 0; i < n; i++) {
    s += `<ellipse id="${pre}-du${i}" cx="${r1(R() * 1080)}" cy="${r1(y0 + R() * (y1 - y0))}" rx="${r1(160 + R() * 200)}" ry="${r1(50 + R() * 50)}" fill="url(#dustG)" opacity="${(0.25 + R() * 0.3).toFixed(2)}"/>`;
    j += `tl.fromTo('#${pre}-du${i}', { x: ${r1(-120 - R() * 80)} }, { x: ${r1(140 + R() * 120)}, duration: ${dur}, ease: 'none', immediateRender: true }, 0);\n      `;
  }
  return [s, j];
}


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
      tl.fromTo('#h-dofb', { attr: { stdDeviation: 5 } }, { attr: { stdDeviation: 0 }, duration: 2.0, ease: 'power2.inOut', immediateRender: false }, 1.5);
      wave('#h-ns-flag', 0, 4, 4);
      ${dJs}${mJs}
      tl.fromTo('#h-white', { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.in', immediateRender: false }, 3.6);
      cutTo('#h-A', '#h-B', 3.85);
      tl.fromTo('#h-white', { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, 3.85);
      cam('#h-camB', 3.85, 4.65, 1, 1.12, 640, 900);
      ${[0, 2, 4, 6].map((i) => `tl.fromTo('#h-win${i}', { opacity: 1 }, { opacity: 0.55, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: 15, immediateRender: false }, ${r1(3.9 + i * 0.07)});`).join(' ')}
      tl.fromTo('#h-rider', { opacity: 0, x: -50 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, 6.6);
      ${[1, 3, 5].map((i) => `tl.to('#h-win${i}', { opacity: 0, duration: 0.15 }, ${r1(7.2 + i * 0.12)});`).join(' ')}
      kwIn('#h-k1', 5.5); kwOut('#h-k1', 8.0);`;
  sfx('windBed', OFF.hook + 0, 0.35, { len: 4.2, fout: 1.0 });
  sfx('glow', OFF.hook + 0.45, 0.55);
  sfx('deep', OFF.hook + 3.75, 0.45);
  sfx('boom', OFF.hook + 6.75, 0.6);
  sfx('neigh', OFF.hook + 7.0, 0.22);
  scenes.push({ id: 'hook', dur: 8.5, body: scene('hook', 8.5, svg, html, js) });
}

// ======================= 2. KHYBER: a thousand years of invasions through one gate — then a Sikh general locks it =======================
{
  const pre = 'k';
  const T0 = OFF.khyber;
  // an invading host, drawn as a dusk silhouette, centred on 0,0 (front row on y=0)
  const host = (i) => {
    const R = rng(900 + i);
    let s = '';
    for (let r = 2; r >= 0; r--) for (let c = 0; c < 6 - r; c++) {
      const x = -520 + (c + 0.5) * (1040 / (6 - r)) + (R() - 0.5) * 40, y = -r * 70;
      s += r === 0 ? sawar(`k-w${i}-${r}-${c}`, x, y, 0.75, R() < 0.3, 'a', 'lance') : sipahi(`k-w${i}-${r}-${c}`, x, y, 0.6 - r * 0.05, R() < 0.5, 'a', 'lance');
    }
    s += bannerA(`k-wb${i}`, -300, -150, 0.8, false, '#3a2030') + bannerA(`k-wc${i}`, 320, -150, 0.8, true, '#3a2030');
    return `<g id="k-w${i}" opacity="0" transform="translate(540,1230) scale(0.18)"><ellipse cx="0" cy="-60" rx="700" ry="160" fill="url(#dustG)" opacity="0.8"/><g filter="url(#k-sil)">${s}</g></g>`;
  };
  const N = { X: 400, Y: 1660, s: 0.62, arms: swordUp(), ex: { e: 'G', m: 'N' } };
  const door = (side) => {
    const x0 = side < 0 ? -490 : 0;
    let planks = '';
    for (let i = 0; i < 7; i++) planks += `<rect x="${x0 + i * 70}" y="0" width="70" height="900" fill="${i % 2 ? '#7a4a24' : '#6a3e1e'}"/>`;
    return `<g id="k-door${side < 0 ? 'L' : 'R'}"><g transform="translate(540,760)">${planks}
        <rect x="${x0}" y="0" width="490" height="900" fill="none" class="ol"/>
        ${[160, 450, 740].map((y) => `<rect x="${x0}" y="${y}" width="490" height="26" fill="#3a3a44" class="ol" style="stroke-width:3"/>${[0.15, 0.4, 0.65, 0.9].map((f) => `<circle cx="${r1(side * 490 * f)}" cy="${y + 13}" r="9" fill="#9aa2ae" class="ol" style="stroke-width:2"/>`).join('')}`).join('')}
      </g></g>`;
  };
  const labels = ['महमूद ग़ज़नवी · 1001', 'बाबर · 1526', 'नादिर शाह · 1739', 'अहमद शाह अब्दाली · 1761'];
  const [dSvg, dJs] = dust(pre, 7, 21, 13, 1150, 1900);
  const svg = `
      <filter id="k-sil" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feFlood flood-color="#2a1424"/><feComposite in2="SourceAlpha" operator="in"/></filter>
      <g id="k-shake"><g id="k-cam">
        ${khyberBg('k', { sunY: 1120 })}
        ${[0, 1, 2, 3].map(host).join('')}
        <g id="k-gate" opacity="0"><g transform="translate(0,0)">${door(-1)}${door(1)}</g></g>
        <circle id="k-halo" cx="${N.X}" cy="${r1(N.Y - 540 * N.s)}" r="300" fill="url(#glowL)" opacity="0"/>
        <g id="k-hero" opacity="0">${toon('k-N', 'nalwa', N)}</g>
        <g transform="translate(540,1060)"><g id="k-lock" opacity="0">
          <path d="M-46,-20 L-46,-70 Q-46,-118 0,-118 Q46,-118 46,-70 L46,-20" fill="none" stroke="${OL}" stroke-width="24"/><path d="M-46,-20 L-46,-70 Q-46,-118 0,-118 Q46,-118 46,-70 L46,-20" fill="none" stroke="#9aa2ae" stroke-width="13"/>
          <rect x="-80" y="-30" width="160" height="130" rx="18" fill="#c9962a" class="ol"/><circle cx="0" cy="22" r="14" fill="${OL}"/><rect x="-5" y="26" width="10" height="34" fill="${OL}"/>
        </g></g>
        ${dSvg}
      </g></g>
      ${vignette()}
      <rect id="k-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  let html = kw('k-k1', 0.3, 2.6, 'ख़ैबर दर्रा');
  labels.forEach((l, i) => { html += '\n' + kw(`k-l${i}`, r1(0.9 + i * 2.1), 1.9, l, 1010).replace('<span class="ln">', '<span class="ln" style="font-size:58px;">'); });
  let js = `
      ${dJs}
      cam('#k-cam', 0, 9.0, 1, 1.08, 540, 1250);`;
  for (let i = 0; i < 4; i++) {
    const t = r1(0.6 + i * 2.1);
    js += `
      tl.fromTo('#k-w${i}', { opacity: 0, attr: { transform: 'translate(540,1230) scale(0.18)' } }, { opacity: 1, attr: { transform: 'translate(540,1420) scale(0.55)' }, duration: 1.2, ease: 'power1.in', immediateRender: false }, ${t});
      tl.to('#k-w${i}', { attr: { transform: 'translate(540,2300) scale(1.7)' }, duration: 1.5, ease: 'power2.in' }, ${r1(t + 1.2)});
      tl.to('#k-w${i}', { opacity: 0, duration: 0.3 }, ${r1(t + 2.4)});
      kwIn('#k-l${i}', ${r1(t + 0.3)}); kwOut('#k-l${i}', ${r1(t + 1.9)});`;
    sfx('drum', T0 + t + 0.25, 0.55);
  }
  js += `
      kwIn('#k-k1', 0.3); kwOut('#k-k1', 2.6);
      show('#k-hero', 9.0); show('#k-halo', 9.0);
      tl.fromTo('#k-hero', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out', immediateRender: false }, 9.0);
      tl.fromTo('#k-halo', { opacity: 0 }, { opacity: 0.85, duration: 0.6, ease: 'power2.out', immediateRender: false }, 9.0);
      tl.fromTo('#k-white', { opacity: 0.7 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, 9.0);
      camTo('#k-cam', 9.0, 1.6, camT(1.08, 540, 1250), camC(1.25, 520, 1250), 'power2.inOut');
      show('#k-gate', 10.6);
      tl.fromTo('#k-doorL', { x: -700 }, { x: 0, duration: 0.42, ease: 'power3.in', immediateRender: false }, 10.6);
      tl.fromTo('#k-doorR', { x: 700 }, { x: 0, duration: 0.42, ease: 'power3.in', immediateRender: false }, 10.6);
      tl.to('#k-shake', { keyframes: ${shakeKeys(41, 22)} }, 11.02);
      tl.fromTo('#k-white', { opacity: 0.45 }, { opacity: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, 11.02);
      pop('#k-lock', 11.7, 1);
      tl.set('#k-lock', { opacity: 1 }, 11.95);
      grow('#k-lock', 11.7, 1.6, 1, 0.25, 'power3.in');`;
  sfx('windBed', T0 + 0, 0.3, { len: 13, fin: 0.5, fout: 1.5 });
  sfx('gallopBed', T0 + 0.6, 0.45, { len: 8.4, fin: 0.6, fout: 1.2 });
  sfx('yell', T0 + 6.9, 0.35, { from: 2.6, len: 2.2, fout: 0.8 });
  sfx('swell', T0 + 9.0, 0.6);
  sfx('gate', T0 + 11.02, 0.9);
  sfx('quake', T0 + 11.04, 0.4, { from: 1.6, len: 2.0, fout: 0.8 });
  sfx('clang', T0 + 11.95, 0.75);
  scenes.push({ id: 'khyber', dur: 13, body: scene('khyber', 13, svg, html, js) });
}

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
        <radialGradient id="b-skyA" cx="0.5" cy="0.55" r="0.8"><stop offset="0" stop-color="#ffe08a"/><stop offset="0.55" stop-color="#f0903a"/><stop offset="1" stop-color="#7a2a3a"/></radialGradient>
        <rect x="-300" y="-300" width="1680" height="2520" fill="url(#b-skyA)"/>
        ${rays('b-raysA', sunA[0], sunA[1], 26, 1600, '#fff6d0', 0.18)}
        <circle cx="${sunA[0]}" cy="${sunA[1]}" r="330" fill="url(#sunG)"/><circle cx="${sunA[0]}" cy="${sunA[1]}" r="170" fill="#fff4d0"/>
        ${ridge(1500, 120, 611, '#8a4a3a', 70)}
        <rect x="-300" y="1700" width="1680" height="700" fill="#5a2a24"/>
        ${nishan('b-ns', 190, 1760, 1.15)}${nishan('b-ns2', 890, 1760, 1.15, true)}
        ${toon('b-NA', 'nalwa', NA)}
      </g></g>
      <g id="b-B" opacity="0"><g id="b-camB">
        ${darbarBg('b')}
        ${throne(RJ.X, 1440, 0.82)}
        <g id="b-RJa">${toon('b-RJ', 'ranjit', RJ)}</g>
        <g id="b-RJb" opacity="0">${toon('b-RJ2', 'ranjit', RJ2)}</g>
        <g id="b-YB"><g id="b-YBa">${toon('b-YB', 'young', YB)}</g><g id="b-YBb" opacity="0">${toon('b-YBn', 'young', YBn)}</g></g>
      </g></g>
      <g id="b-C" opacity="0"><g id="b-camC">
        ${jungleBg('b')}
        <g id="b-tgW"><g id="b-tgR">${tiger('b-tg', 0, 0, 1.25, true)}</g></g>
        <g id="b-YHa">${toon('b-YH', 'young', YH)}</g><g id="b-YHb" opacity="0">${toon('b-YH2', 'young', YH2)}</g><g id="b-YHc" opacity="0">${toon('b-YH3', 'young', YH3)}</g>
        ${clashFx('b-hx', hit[0], hit[1], 'L', 120)}
        ${spS}
        <g opacity="0.9">${[...Array(16)].map((_, i) => `<path d="M${-40 + i * 75},1960 Q${-30 + i * 75},1840 ${-60 + i * 75},1780" fill="none" stroke="#4a6a24" stroke-width="16" stroke-linecap="round"/>`).join('')}</g>
      </g></g>
      ${mSvg}
      </g>
      ${vignette()}
      <rect id="b-gold" width="1080" height="1920" fill="#ffd77a" opacity="0"/>
      <rect id="b-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const big = (id, t, d, text) => kw(id, t, d, text, 560).replace('<span class="ln">', '<span class="ln" style="font-size:118px;color:#ffe9a8;text-shadow:0 0 30px rgba(255,170,40,.9),0 4px 6px rgba(0,0,0,.6);">');
  const html = kw('b-k1', 2.8, 3.0, 'शेर-ए-पंजाब का दरबार', 0, true) + '\n' + big('b-t1', 17.8, 2.3, 'बाघमार') + '\n' + big('b-t2', 20.1, 1.9, 'हरि सिंह नलुआ');
  // tiger path: stalks in from the right, pounces, hangs in the air (slow motion), then tumbles away after the strike
  const js = `
      ${mJs}
      cam('#b-camA', 0, 2.3, 1.0, 1.06, 540, 1200);
      tl.fromTo('#b-raysA', { rotation: 0 }, { rotation: 5, duration: 2.3, ease: 'none', transformOrigin: '50% 50%' }, 0);
      face('#b-NA', 0.6, 'G'); brow('#b-NA', 0.6, 12, 0.2);
      wave('#b-ns-flag', 0, 2.3, 4); wave('#b-ns2-flag', 0.2, 2.1, 4);
      cutTo('#b-A', '#b-B', 2.3, '#b-white');
      cam('#b-camB', 2.3, 5.7, 1.0, 1.06, 560, 1300);
      tl.set('#b-YB', { x: 420 }, 2.3);
      tl.fromTo('#b-YB', { x: 420 }, { x: 0, duration: 1.3, ease: 'power1.out', immediateRender: false }, 2.4);
      bob('#b-YBa', 2.4, 1.3, 8, 0.2);
      hide('#b-YBa', 4.1); show('#b-YBb', 4.1);
      face('#b-RJ', 4.6, null, 'S'); blink('#b-RJ', 5.4);
      kwIn('#b-k1', 2.8); kwOut('#b-k1', 5.8);
      cutTo('#b-B', '#b-C', 8.0, '#b-white');
      cam('#b-camC', 8.0, 3.8, 1.0, 1.08, 480, 1450);
      tl.set('#b-tgW', { x: 1420, y: 1730 }, 0);
      tl.fromTo('#b-tgW', { x: 1420, y: 1730 }, { x: 950, y: 1730, duration: 1.4, ease: 'power1.out', immediateRender: false }, 8.6);
      gallopH('#b-tg', 8.6, 1.4, 0.3);
      tl.fromTo('#b-tg-jaw', { y: 0 }, { y: 16, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 3, immediateRender: false }, 10.2);
      brow('#b-YH', 10.2, 16, 0.2); face('#b-YH', 10.2, 'W', 'O'); face('#b-YH', 10.8, 'O', 'N');

      tl.fromTo('#b-tgW', { x: 950, y: 1730 }, { x: 800, y: 1475, duration: 0.45, ease: 'power2.out', immediateRender: false }, 11.4);
      tl.fromTo('#b-tgR', { rotation: 0 }, { rotation: 14, duration: 0.45, ease: 'power2.out', transformOrigin: '50% 50%', immediateRender: false }, 11.4);
      tl.fromTo('#b-tgW', { x: 800, y: 1475 }, { x: 782, y: 1450, duration: 1.15, ease: 'none', immediateRender: false }, 11.85);
      hide('#b-YHa', 11.85); show('#b-YHb', 11.85);
      tl.fromTo('#b-tg-jaw', { y: 0 }, { y: 18, duration: 0.3, ease: 'power2.out', immediateRender: false }, 11.5);
      camTo('#b-camC', 11.85, 0.4, camT(1.08, 480, 1450), camC(1.6, 470, 1260), 'power3.out');
      swing('#b-YH2', 12.0, 0, -12, 1.0, 'power1.in'); swingL('#b-YH2', 12.0, 0, 12, 1.0, 'power1.in');
      tl.fromTo('#b-tg-jaw', { y: 18 }, { y: 44, duration: 1.0, ease: 'power1.in', immediateRender: false }, 12.0);
      face('#b-YH2', 12.0, 'G', 'O'); brow('#b-YH2', 12.0, 22, 0.3);
      clash('#b-hx', 13.0, 3.2);
      ${spJ}
      tl.fromTo('#b-white', { opacity: 0.8 }, { opacity: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, 13.0);
      camTo('#b-camC', 13.15, 0.35, camC(1.6, 470, 1260), camT(1.08, 480, 1450), 'power3.in');
      tl.to('#b-shake', { keyframes: ${shakeKeys(51, 24)} }, 13.5);
      tl.fromTo('#b-tgW', { x: 782, y: 1450 }, { x: 1400, y: 2600, duration: 0.9, ease: 'power2.in', immediateRender: false }, 13.05);
      tl.fromTo('#b-tgR', { rotation: 14 }, { rotation: 120, duration: 0.9, ease: 'power2.in', transformOrigin: '50% 50%', immediateRender: false }, 13.05);
      hide('#b-YHb', 14.3); show('#b-YHc', 14.3); brow('#b-YH3', 14.3, 14, 0.2);
      cutTo('#b-C', '#b-B', 16.0, '#b-white');
      camSet('#b-camB', 16.0, camT(1, 0, 0));
      cam('#b-camB', 16.0, 6.0, 1.0, 1.1, 560, 1250);
      hide('#b-RJa', 16.0); show('#b-RJb', 16.0); show('#b-YBa', 16.0); hide('#b-YBb', 16.0);
      tl.set('#b-YB', { x: 0 }, 16.0);
      talk('#b-RJ2', 16.3, 17.6); face('#b-RJ2', 17.6, null, 'S');
      face('#b-YB', 16.2, null, 'S');
      kwIn('#b-t1', 17.8);
      tl.fromTo('#b-gold', { opacity: 0 }, { opacity: 0.9, duration: 0.25, ease: 'power2.in', immediateRender: false }, 19.85);
      tl.set('#b-t1', { opacity: 0 }, 20.1);
      tl.fromTo('#b-gold', { opacity: 0.9 }, { opacity: 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, 20.1);
      kwIn('#b-t2', 20.1);
      face('#b-YB', 20.1, 'G', 'S');`;
  sfx('boom', T0 + 0.2, 0.55);
  sfx('glow', T0 + 0.6, 0.5);
  sfx('deep', T0 + 2.25, 0.4);
  sfx('deep', T0 + 7.95, 0.4);
  sfx('deep', T0 + 9.4, 0.35);
  sfx('tiger', T0 + 10.25, 0.95, { from: 0.6, len: 2.4, fout: 0.6 });
  sfx('whoosh', T0 + 11.45, 0.6);
  sfx('riser', T0 + 13.0, 0.45, { len: 3.55, fin: 0.3 });
  sfx('tiger', T0 + 12.0, 0.55, { from: 0.9, len: 1.0, fout: 0.4 }); sfx('thud', T0 + 12.98, 0.9);
  sfx('energy', T0 + 13.0, 0.9);
  sfx('quake', T0 + 13.5, 0.35, { from: 1.6, len: 1.6, fout: 0.6 });
  sfx('glow', T0 + 14.9, 0.45);
  sfx('deep', T0 + 15.95, 0.4);
  sfx('swell', T0 + 17.8, 0.5);
  sfx('energy', T0 + 20.05, 0.7);
  scenes.push({ id: 'baghmar', dur: 22, body: scene('baghmar', 22, svg, html, js) });
}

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
    routes += `<path id="r-rt${i}" d="M${L[0]},${L[1]} Q${mid[0]},${mid[1]} ${P[0]},${P[1]}" fill="none" stroke="${SAFF}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"/>`;
    marks += swordsMark(`r-m${i}`, P[0], P[1] - 4, 1.1);
    years += `<g transform="translate(540,1400)"><text id="r-y${i}" x="0" y="40" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="120" fill="#7a2a10" opacity="0">${y}</text></g>`;
    rj += `tl.fromTo('#r-rt${i}', { attr: { 'stroke-dashoffset': ${len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.45, ease: 'power2.inOut', immediateRender: false }, ${r1(t - 0.45)});
      pop('#r-m${i}', ${t}, 1.3); tl.set('#r-m${i}', { opacity: 1 }, ${r1(t + 0.25)}); grow('#r-m${i}', ${r1(t + 0.2)}, 1.3, 1, 0.2, 'power2.out');
      ${i ? `hide('#r-y${i - 1}', ${t});` : `tl.fromTo('#r-ybox', { opacity: 0 }, { opacity: 0.92, duration: 0.2, immediateRender: false }, ${t});`} show('#r-y${i}', ${t}); grow('#r-y${i}', ${t}, 1.25, 1, 0.3, 'power2.out');
      `;
    sfx(i % 2 ? 'drum' : 'boom', T0 + t, i % 2 ? 0.5 : 0.65);
    sfx('whoosh', T0 + t - 0.4, 0.35);
  });
  // 20+ battles: the counter runs up while battle markers light up across the frontier
  const counts = ['5', '10', '15', '20', '20+'];
  let cnt = '', cj = '';
  counts.forEach((c, i) => {
    cnt += `<g transform="translate(540,1400)"><text id="r-c${i}" x="0" y="40" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="120" fill="#7a2a10" opacity="0">${c}</text></g>`;
    const t = r1(T_COUNT + i * 0.28);
    cj += `${i ? `hide('#r-c${i - 1}', ${t});` : `hide('#r-y3', ${t});`} show('#r-c${i}', ${t}); grow('#r-c${i}', ${t}, 1.2, 1, 0.2, 'power2.out');\n      `;
    sfx('drum', T0 + t, 0.32);
  });
  const fights = [[72.9, 34.0], [72.36, 34.75], [73.2, 34.15], [71.97, 34.0], [71.58, 34.01], [71.4, 31.4], [71.38, 34.0], [73.0, 33.0]];
  fights.forEach(([lo, la], i) => { const [x, y] = MAPP(lo, la); marks += swordsMark(`r-x${i}`, x, y, 0.75); cj += `pop('#r-x${i}', ${r1(T_COUNT + 0.1 + i * 0.16)}, 1.0); tl.set('#r-x${i}', { opacity: 1 }, ${r1(T_COUNT + 0.35 + i * 0.16)});\n      `; });
  const K = cityXY('kashmir');
  const svg = `
      <g id="r-cam">
        ${mapBase('r')}
        <circle cx="${L[0]}" cy="${L[1]}" r="26" fill="${SAFF}" class="ol"/><g transform="translate(${L[0]},${L[1]})">${khanda(0.22)}</g>
        ${routes}${marks}
        <g transform="translate(${K[0]},${K[1] - 120})">${[[-60, 0, 1], [10, -30, 1.3], [80, 10, 0.9]].map(([x, y, k]) => `<path d="M${x - 50 * k},${y} L${x},${y - 80 * k} L${x + 50 * k},${y} Z" fill="#a8b4c8" class="ol" style="stroke-width:3"/><path d="M${x - 18 * k},${y - 52 * k} L${x},${y - 80 * k} L${x + 18 * k},${y - 52 * k} Z" fill="#ffffff"/>`).join('')}</g>
      </g>
      <rect id="r-ybox" x="290" y="1320" width="500" height="160" rx="20" fill="#ead6aa" stroke="#8a5a2a" stroke-width="4" opacity="0"/>
      ${years}${cnt}
      <rect id="r-dim" width="1080" height="1920" fill="#2a1408" opacity="0"/>
      ${coin('r-coin', 540, 860, 190)}
      ${vignette()}
      <rect id="r-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const plate = (h) => h.replace('<span class="ln">', '<span class="ln" style="display:inline-block;background:rgba(240,222,180,.96);border:4px solid #8a5a2a;border-radius:22px;padding:0 34px;">');
  const html = [plate(kw('r-k1', 0.3, 2.2, 'जीत का सिलसिला', 0, true)), plate(kw('r-k3', 5.8, 2.6, 'उम्र सिर्फ़ 15 साल', 0, true)), plate(kw('r-k4', 12.6, 3.6, '20+ बड़ी जंगें', 0, true)),
    kw('r-k2', T_COIN + 0.2, D - T_COIN - 0.2, 'हरि सिंही रुपैया', 1110).replace('<span class="ln">', '<span class="ln" style="font-size:76px;color:#ffe9a8;">')].join('\n');
  const js = `
      camTo('#r-cam', 0, 2.4, camC(1.3, ${L[0]}, ${L[1] - 120}), camC(1.5, ${L[0] - 40}, ${L[1] + 40}), 'power2.inOut');
      kwIn('#r-k1', 0.3); kwOut('#r-k1', 2.3);
      kwIn('#r-k3', 5.8); kwOut('#r-k3', 8.2);
      camTo('#r-cam', 8.0, 1.0, camC(1.5, ${L[0] - 40}, ${L[1] + 40}), camT(1, 540, 960), 'power2.inOut');
      ${rj}
      ${cj}
      kwIn('#r-k4', 12.6); kwOut('#r-k4', 16.0);
      tl.fromTo('#r-dim', { opacity: 0 }, { opacity: 0.55, duration: 0.5, ease: 'power2.out', immediateRender: false }, ${T_COIN - 0.2});
      tl.to('#r-ybox, #r-c4', { opacity: 0, duration: 0.4 }, ${T_COIN - 0.2});
      show('#r-coin', ${T_COIN}); grow('#r-coin', ${T_COIN}, 0.2, 1, 0.5, 'back.out(1.6)');
      tl.fromTo('#r-coin-flip', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(0.04,1)' }, duration: 0.14, ease: 'sine.in', yoyo: true, repeat: 5, immediateRender: false }, ${T_COIN});
      tl.fromTo('#r-white', { opacity: 0.45 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, ${r1(T_COIN + 0.85)});
      kwIn('#r-k2', ${T_COIN + 0.2});`;
  sfx('glow', T0 + 5.8, 0.4);
  sfx('coin', T0 + T_COIN + 0.1, 0.8);
  sfx('coin', T0 + T_COIN + 0.45, 0.6);
  sfx('coin', T0 + T_COIN + 0.8, 0.9);
  sfx('glow', T0 + T_COIN + 0.85, 0.5);
  scenes.push({ id: 'rise', dur: D, body: scene('rise', D, svg, html, js) });
}

// ======================= 5. NOWSHERA 1823: the full battle treatment =======================
{
  const pre = 'n';
  const T0 = OFF.nowshera;
  const R = rng(5001);
  // A: wide — Khalsa horse charging along the near bank, guns firing, the Afghan host on the far side
  let khRide = '', afFar = '';
  for (let i = 0; i < 6; i++) khRide += sawar(`n-a${i}`, -520 + i * 170 + (i % 2) * 40, 1760 + (i % 2) * 70, 0.62, false, 'k', i % 3 ? 'lance' : 'sword');
  for (let i = 0; i < 16; i++) afFar += sipahi(`n-f${i}`, 560 + (i % 8) * 64 + (R() - 0.5) * 20, 1180 + Math.floor(i / 8) * 46 + (R() - 0.5) * 10, 0.3, i % 2 === 0, 'a', i % 3 ? 'jezail' : 'sword');
  const cA = [150, 1640, 0.55];
  const mA = muzzle(...cA);
  // B: the Khalsa ranks
  let khRanks = '';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) khRanks += sipahi(`n-k${r}${c}`, 60 + c * 160 + r * 80, 1560 + r * 220, 0.82 + r * 0.12, c % 2 === 1, 'k', (c + r) % 3 ? 'sword' : 'lance');
  // C: the Afghan lashkar and Azim Khan across the river
  let afRanks = '';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) afRanks += sipahi(`n-af${r}${c}`, 90 + c * 180 + r * 90, 1400 + r * 150, 0.62 + r * 0.1, c % 2 === 0, 'a', (c + r) % 2 ? 'jezail' : 'sword');
  const AZ = { X: 540, Y: 1290, s: 0.62, arms: { R: [-30, -20], L: [30, 20] }, ex: { e: 'O', m: 'N' } };
  // D: close-up of Nalwa
  const ND = { X: 540, Y: 1990, s: 2.0, arms: swordUp(), ex: { e: 'O', m: 'N' } };
  // E: the slow-motion clash — Nalwa (left, facing right) against an Afghan horseman (right, facing left)
  const NE = { X: 300, Y: 1700, s: 0.7, hk: 1.7, arms: { R: [-130, -10, 'sword'], L: [20, -40, 'shield'] }, ex: { e: 'O', m: 'O' } };
  const GE = { X: 800, Y: 1700, s: 0.7, hk: 1.7, flip: true, coat: '#4a2e1e', mane: '#0f0a08', arms: { R: [-130, -10, 'sword'], L: [20, -40] }, ex: { e: 'O', m: 'O' } };
  const MP = [550, 1060];
  const [spS, spJ] = sparksAt('n-sp', MP[0], MP[1], 18, 9.1, 1.0, 71);
  // F: the river line — the near bank holds, the far bank falls back; Nalwa rides along the line (follow-cam)
  let near = '', far = '';
  for (let i = 0; i < 10; i++) near += sipahi(`n-nr${i}`, -220 + i * 165, 1590 + (i % 2) * 24, 0.95, i % 2 === 1, 'k', i % 3 ? 'lance' : 'sword');
  for (let i = 0; i < 14; i++) far += sipahi(`n-fr${i}`, -260 + i * 120 + (R() - 0.5) * 30, 1250 + (i % 2) * 24, 0.42, i % 2 === 0, 'a', i % 2 ? 'jezail' : 'sword');
  const cF = [[-100, 1760, 0.6], [1180, 1760, 0.6, true]];
  const NF = { X: -300, Y: 1820, s: 0.42, hk: 1.1, arms: swordHigh(), ex: { e: 'G', m: 'O' } };
  const splashes = [[200, 1320], [700, 1340], [1000, 1310], [420, 1350]];
  const [dS, dJ] = dust(pre, 6, 77, 15, 1500, 1900);
  const svg = `
      <g id="n-shake">
      <g id="n-A"><g id="n-camA">
        ${nowsheraBg('n')}
        ${afFar}
        ${bannerA('n-fb1', 700, 1210, 0.4)}${bannerA('n-fb2', 960, 1230, 0.4, true, '#1a1a1a')}
        ${smoke('n-smA', mA[0] + 60, mA[1], 1.2, 5, 3)}
        ${cannon('n-cA', ...cA)}
        ${flashes('n-vf', [[600, 1150], [700, 1170], [820, 1150], [930, 1170]], 26)}
        <g id="n-rideA">${khRide}${nishan('n-nsA', -300, 1700, 0.8)}</g>
        ${dS}
      </g></g>
      <g id="n-B" opacity="0"><g id="n-camB">
        ${nowsheraBg('nb')}
        ${nishan('n-nsB1', 120, 1560, 1.0)}${nishan('n-nsB2', 960, 1560, 1.0, true)}
        ${khRanks}
      </g></g>
      <g id="n-C" opacity="0"><g id="n-camC">
        ${nowsheraBg('nc', { river: false })}
        ${bannerA('n-cb1', 250, 1300, 0.75)}${bannerA('n-cb2', 830, 1300, 0.75, true, '#1a1a1a')}
        ${toon('n-AZ', 'azim', AZ)}
        ${afRanks}
        <path d="M-300,1840 Q540,1800 1380,1850 L1380,2300 L-300,2300 Z" fill="#6a9ab8" class="ol"/>
      </g></g>
      <g id="n-D" opacity="0"><g id="n-camD">
        <filter id="n-dof" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter>
        <g filter="url(#n-dof)">${nowsheraBg('nd')}${nishan('n-nsD', 140, 1900, 1.6)}${khRanks.replace(/id="n-k/g, 'id="n-dk')}</g>
        ${toon('n-ND', 'nalwa', ND)}
      </g></g>
      <g id="n-E" opacity="0"><g id="n-camE">
        ${nowsheraBg('ne')}
        <g opacity="0.75">${khRanks.replace(/id="n-k/g, 'id="n-ek')}</g>
        <g id="n-GEw">${heroRide('n-GE', 'ghazi', GE)}</g>
        <g id="n-NEw">${heroRide('n-NE', 'nalwa', NE)}</g>
        ${clashFx('n-hx', MP[0], MP[1], 'W', 130)}
        ${spS}
      </g></g>
      <g id="n-F" opacity="0"><g id="n-camF">
        ${nowsheraBg('nf')}
        <g id="n-far">${far}${bannerA('n-fb3', 300, 1280, 0.5)}${bannerA('n-fb4', 800, 1280, 0.5, true, '#1a1a1a')}</g>
        ${splashes.map(([x, y], i) => `<g transform="translate(${x},${y})"><g id="n-spl${i}" opacity="0"><path d="M-40,0 Q-30,-90 -10,-30 Q0,-130 12,-30 Q30,-100 40,0 Z" fill="#e8f4fa" class="ol" style="stroke-width:3"/></g></g>`).join('')}
        ${cF.map((c, i) => smoke(`n-smF${i}`, muzzle(...c)[0], muzzle(...c)[1], 1.1, 5, 30 + i) + cannon(`n-cF${i}`, ...c)).join('')}
        ${nishan('n-nsF', 330, 1560, 0.9)}
        ${near}
        <g id="n-NFw">${heroRide('n-NF', 'nalwa', NF)}</g>
        ${dS.replace(/id="n-du/g, 'id="n-fdu')}
      </g></g>
      </g>
      ${vignette()}
      <rect id="n-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('n-k1', 0.3, 2.7, 'नौशेरा · 1823');
  const js = `
      ${dJ}${dJ.replace(/#n-du/g, '#n-fdu')}
      // A — the charge
      tl.fromTo('#n-rideA', { x: 0 }, { x: 640, duration: 3.0, ease: 'none', immediateRender: true }, 0);
      ${[0, 1, 2, 3, 4, 5].map((i) => `gallopH('#n-a${i}-h', 0, 3.0, 0.16, ${(i * 0.05).toFixed(2)}); bob('#n-a${i}-r', 0, 3.0, 8, 0.16);`).join('\n      ')}
      wave('#n-nsA-flag', 0, 3, 5);
      cam('#n-camA', 0, 3.0, 1.0, 1.06, 540, 1400);
      fireC('#n-cA', 1.0, '#n-smA'); fireC('#n-cA', 2.3);
      ${[0, 1, 2, 3].map((i) => `pop('#n-vf${i}', ${r1(1.6 + i * 0.08)}, 1.2);`).join(' ')}
      kwIn('#n-k1', 0.3); kwOut('#n-k1', 2.7);
      // B — the Khalsa ranks
      cutTo('#n-A', '#n-B', 3.0, '#n-white');
      camTo('#n-camB', 3.0, 1.7, camC(1.25, 380, 1400), camC(1.25, 700, 1400), 'none');
      wave('#n-nsB1-flag', 3.0, 1.7, 5); wave('#n-nsB2-flag', 3.1, 1.6, 5);
      // C — the Afghan lashkar; Azim Khan's eyes burn amber
      cutTo('#n-B', '#n-C', 4.7, '#n-white');
      cam('#n-camC', 4.7, 1.5, 1.0, 1.12, 540, 1250);
      face('#n-AZ', 5.3, 'G'); brow('#n-AZ', 5.3, 14, 0.2);
      wave('#n-cb1-flag', 4.7, 1.5, 5); wave('#n-cb2-flag', 4.8, 1.4, 5);
      // D — Nalwa close-up
      cutTo('#n-C', '#n-D', 6.2, '#n-white');
      cam('#n-camD', 6.2, 1.2, 1.0, 1.08, 540, 1000);
      face('#n-ND', 6.5, 'G', 'O'); brow('#n-ND', 6.5, 18, 0.2);
      // E — the charge and the slow-motion clash
      cutTo('#n-D', '#n-E', 7.4, '#n-white');
      tl.fromTo('#n-NEw', { x: -420 }, { x: -30, duration: 0.6, ease: 'power1.in', immediateRender: false }, 7.4);
      tl.fromTo('#n-GEw', { x: 420 }, { x: 30, duration: 0.6, ease: 'power1.in', immediateRender: false }, 7.4);
      gallopH('#n-NE-h1', 7.4, 0.6, 0.15); gallopH('#n-GE-h1', 7.4, 0.6, 0.15, 0.05);
      tl.fromTo('#n-NEw', { x: -30 }, { x: 0, duration: 1.1, ease: 'none', immediateRender: false }, 8.0);
      tl.fromTo('#n-GEw', { x: 30 }, { x: 0, duration: 1.1, ease: 'none', immediateRender: false }, 8.0);
      swing('#n-NE', 7.6, 0, -24, 0.4, 'power2.out'); swing('#n-GE', 7.6, 0, -24, 0.4, 'power2.out');
      swing('#n-NE', 8.0, -24, 46, 1.1, 'power1.in'); swing('#n-GE', 8.0, -24, 46, 1.1, 'power1.in');
      camTo('#n-camE', 8.0, 0.4, camT(1, 0, 0), camC(1.45, ${MP[0]}, ${MP[1] + 260}), 'power3.out');
      face('#n-NE', 8.0, 'G', 'O'); brow('#n-NE', 8.0, 20, 0.3); face('#n-GE', 8.0, 'G', 'O'); brow('#n-GE', 8.0, 18, 0.3);
      clash('#n-hx', 9.1, 3.4);
      ${spJ}
      tl.fromTo('#n-white', { opacity: 0.65 }, { opacity: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, 9.1);
      camTo('#n-camE', 9.3, 0.3, camC(1.45, ${MP[0]}, ${MP[1] + 260}), camT(1, 0, 0), 'power3.in');
      tl.to('#n-shake', { keyframes: ${shakeKeys(61, 26)} }, 9.6);
      face('#n-GE', 9.35, 'W', 'O'); brow('#n-GE', 9.35, -10, 0.15);
      tl.fromTo('#n-GEw', { x: 0, opacity: 1 }, { x: 520, opacity: 0, duration: 0.5, ease: 'power2.in', immediateRender: false }, 9.45);
      // F — the river line holds; the far bank falls back; follow-cam on Nalwa
      cutTo('#n-E', '#n-F', 10.0, '#n-white');
      tl.fromTo('#n-NFw', { x: 0 }, { x: 860, duration: 3.6, ease: 'power1.out', immediateRender: false }, 10.0);
      gallopH('#n-NF-h1', 10.0, 3.6, 0.15);
      camTo('#n-camF', 10.0, 3.6, camC(1.25, 0, 1520), camC(1.25, 560, 1520), 'power1.out');
      fireC('#n-cF0', 10.4, '#n-smF0'); fireC('#n-cF1', 11.2, '#n-smF1'); fireC('#n-cF0', 12.0);
      ${splashes.map((_, i) => `pop('#n-spl${i}', ${r1(10.8 + i * 0.45)}, 1.2);`).join(' ')}
      tl.fromTo('#n-far', { y: 0, opacity: 1 }, { y: -90, opacity: 0.15, duration: 1.8, ease: 'power1.in', immediateRender: false }, 11.6);
      wave('#n-nsF-flag', 10.0, 5, 6); wave('#n-fb3-flag', 10.0, 2, 5); wave('#n-fb4-flag', 10.0, 2, 5);
      // G — the line holds: the Nishan Sahib, the cheer
      camTo('#n-camF', 13.6, 0.9, camC(1.25, 560, 1520), camC(1.1, 560, 1460), 'power2.inOut');
      swing('#n-NF', 13.6, 0, -20, 0.4, 'power2.out'); face('#n-NF', 13.7, 'G', 'S');
      tl.fromTo('#n-white', { opacity: 0.4 }, { opacity: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, 13.6);`;
  sfx('gallopBed', T0 + 0, 0.6, { len: 3.2, fout: 0.6 });
  sfx('drum', T0 + 0.3, 0.6);
  sfx('cannon', T0 + 1.0, 0.75); sfx('cannon2', T0 + 2.3, 1.6, { len: 2.5, fout: 0.8 });
  sfx('musket', T0 + 1.6, 0.4);
  sfx('drumBed', T0 + 3.0, 0.5, { len: 3.2, fout: 0.6 });
  sfx('yell', T0 + 3.6, 0.45, { from: 2.6, len: 2.0, fout: 0.6 });
  sfx('glow', T0 + 5.3, 0.45);
  sfx('glow', T0 + 6.5, 0.45);
  sfx('gallop', T0 + 7.5, 0.6, { len: 1.4, fout: 0.4 });
  sfx('riser', T0 + 9.1, 0.4, { len: 3.4, fin: 0.3 });
  sfx('slash', T0 + 9.05, 0.9); sfx('clash', T0 + 9.1, 0.9); sfx('energy', T0 + 9.1, 0.7);
  sfx('quake', T0 + 9.6, 0.35, { from: 1.6, len: 1.6, fout: 0.6 });
  sfx('gallopBed', T0 + 10.0, 0.5, { len: 3.6, fout: 0.8 });
  sfx('cannon', T0 + 10.4, 0.7); sfx('volley', T0 + 10.9, 0.5, { len: 3, fout: 1 }); sfx('cannon', T0 + 11.2, 0.6); sfx('boom', T0 + 12.0, 0.6);
  sfx('yell', T0 + 13.7, 0.6, { from: 3.0, len: 1.6, fout: 0.6 });
  scenes.push({ id: 'nowshera', dur: 15, body: scene('nowshera', 15, svg, html, js) });
}

// ======================= 6. PESHAWAR 1834: the frontier line sweeps west to the mouth of the Khyber =======================
{
  const pre = 'p';
  const T0 = OFF.peshawar;
  const pts = ['kashmir', 'attock', 'nowshera', 'peshawar', 'jamrud'].map(cityXY);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  len = Math.round(len + 10);
  const P = cityXY('peshawar'), J = cityXY('jamrud'), A = cityXY('attock');
  const fortIcon = `<g transform="translate(${P[0]},${P[1] + 6}) scale(0.32)">
      <rect x="-120" y="-120" width="240" height="120" fill="#b8865a" class="ol"/>${[-120, -60, 0, 60].map((x) => `<rect x="${x + 6}" y="-146" width="40" height="28" fill="#c89868" class="ol" style="stroke-width:3"/>`).join('')}
      <path d="M-40,0 L-40,-60 Q0,-100 40,-60 L40,0 Z" fill="#3a2418"/></g>`;
  const svg = `
      <g id="p-cam">
        ${mapBase('p')}
        <path id="p-line" d="M${pts.map((p) => p.join(',')).join(' L')}" fill="none" stroke="${SAFF}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"/>
        ${fortIcon}
        <g transform="translate(${P[0] - 2},${P[1] - 40})"><g id="p-flag" opacity="0">${nishan('p-ns', 0, 0, 0.16)}</g></g>
        <g transform="translate(${J[0]},${J[1]})"><circle id="p-pulse" r="40" fill="url(#glowL)" opacity="0"/></g>
      </g>
      ${vignette()}
      <rect id="p-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('p-k1', 0.3, 3.0, 'पेशावर · 1834', 0, true).replace('<span class="ln">', '<span class="ln" style="display:inline-block;background:rgba(240,222,180,.96);border:4px solid #8a5a2a;border-radius:22px;padding:0 34px;">');
  const js = `
      camTo('#p-cam', 0, 3.4, camC(1.7, ${A[0]}, ${A[1]}), camC(1.9, ${P[0]}, ${P[1] + 40}), 'power1.inOut');
      tl.fromTo('#p-line', { attr: { 'stroke-dashoffset': ${len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: 2.6, ease: 'power1.inOut', immediateRender: false }, 0.6);
      show('#p-flag', 2.7); tl.fromTo('#p-flag', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)', immediateRender: false }, 2.7);
      camTo('#p-cam', 4.2, 1.6, camC(1.9, ${P[0]}, ${P[1] + 40}), camC(2.3, ${J[0] + 10}, ${J[1] + 30}), 'power2.inOut');
      show('#p-pulse', 5.4); grow('#p-pulse', 5.4, 0.5, 3.4, 1.2, 'power2.out'); tl.fromTo('#p-pulse', { opacity: 1 }, { opacity: 0, duration: 0.7, immediateRender: false }, 6.0);
      kwIn('#p-k1', 0.3); kwOut('#p-k1', 3.3);`;
  sfx('whoosh', T0 + 0.6, 0.35);
  sfx('drum', T0 + 2.7, 0.55);
  sfx('glow', T0 + 5.4, 0.45);
  scenes.push({ id: 'peshawar', dur: 8, body: scene('peshawar', 8, svg, html, js) });
}

// ======================= 7. JAMRUD FORT: time-lapse, the walls rise; the flag goes up; the gate shuts =======================
{
  const pre = 'f';
  const T0 = OFF.fort;
  const FX = 540, FY = 1580, FK = 0.82;
  const steps = 12, top = FY - 560 * FK - 40;
  const [dS, dJ] = dust(pre, 5, 91, 9.5, 1350, 1800);
  const svg = `
      <g id="f-shake"><g id="f-cam">
        ${khyberBg('f', { sun: false, sky: ['#3a6ab0', '#7aa8d8', '#e8c890', '#f0d8a8'] })}
        <g id="f-stars" opacity="0">${stars(60, 93, 900)}</g>
        <circle id="f-sun" cx="0" cy="0" r="70" fill="#fff4c0" opacity="0"/><circle id="f-sunG" cx="0" cy="0" r="180" fill="url(#sunG)" opacity="0"/>
        <g id="f-moon" opacity="0">${moon('f-mn', 0, 0, 50)}</g>
        <rect id="f-night" x="-300" y="-300" width="1680" height="2520" fill="#0c0c34" opacity="0"/>
        <g transform="translate(0,0)"><g id="f-nsW">${nishan('f-ns', FX, FY - 560 * FK + 8, 0.62)}</g></g>
        <clipPath id="f-clip"><rect id="f-clipr" x="-300" y="${FY + 4}" width="1680" height="0"/></clipPath>
        <g clip-path="url(#f-clip)">${fortJamrud('f-fort', FX, FY, FK)}</g>
        ${smoke('f-dust', FX, FY - 60, 1.6, 6, 95, 'dustG')}
        ${dS}
      </g></g>
      ${vignette()}
      <rect id="f-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('f-k1', 0.4, 2.8, 'जमरूद का क़िला');
  let js = `
      ${dJ}
      cam('#f-cam', 0, 9.5, 1.0, 1.1, 540, 1350);
      tl.set('#f-fort-doorL, #f-fort-doorR', { opacity: 0 }, 0);
      tl.fromTo('#f-clipr', { attr: { y: ${FY + 4}, height: 0 } }, { attr: { y: ${top}, height: ${FY + 4 - top} }, duration: 6.0, ease: 'steps(${steps})', immediateRender: true }, 0.3);
      tl.set('#f-nsW', { y: 420, opacity: 0 }, 0); show('#f-nsW', 6.5);
      kwIn('#f-k1', 0.4); kwOut('#f-k1', 3.2);`;
  // two days and two nights: the sun arcs, then the moon
  const arc = (sel, t, d) => `tl.fromTo('${sel}', { x: 60 }, { x: 1020, duration: ${d}, ease: 'none', immediateRender: false }, ${t});
      tl.fromTo('${sel}', { y: 760 }, { y: 360, duration: ${d / 2}, ease: 'power2.out', immediateRender: false }, ${t}); tl.fromTo('${sel}', { y: 360 }, { y: 760, duration: ${d / 2}, ease: 'power2.in', immediateRender: false }, ${r1(t + d / 2)});`;
  [[0.3, 'sun'], [1.8, 'moon'], [3.3, 'sun'], [4.8, 'moon']].forEach(([t, b]) => {
    if (b === 'sun') js += `\n      show('#f-sun', ${t}); show('#f-sunG', ${t}); ${arc('#f-sun', t, 1.5)} ${arc('#f-sunG', t, 1.5)} hide('#f-sun', ${r1(t + 1.5)}); hide('#f-sunG', ${r1(t + 1.5)});`;
    else js += `\n      show('#f-moon', ${t}); ${arc('#f-moon', t, 1.5)} hide('#f-moon', ${r1(t + 1.5)});
      tl.fromTo('#f-night', { opacity: 0 }, { opacity: 0.62, duration: 0.3, immediateRender: false }, ${t}); tl.to('#f-night', { opacity: 0, duration: 0.3 }, ${r1(t + 1.2)});
      tl.fromTo('#f-stars', { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, ${t}); tl.to('#f-stars', { opacity: 0, duration: 0.3 }, ${r1(t + 1.2)});`;
  });
  js += `
      show('#f-sun', 6.3); show('#f-sunG', 6.3); tl.fromTo('#f-sun, #f-sunG', { x: 60, y: 760 }, { x: 300, y: 430, duration: 3.2, ease: 'power1.out', immediateRender: false }, 6.3);
      tl.fromTo('#f-nsW', { y: 420 }, { y: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, 6.5);
      wave('#f-ns-flag', 6.5, 3, 6);
      tl.set('#f-fort-doorL, #f-fort-doorR', { opacity: 1 }, 7.8);
      tl.to('#f-shake', { keyframes: ${shakeKeys(97, 20)} }, 7.8);
      puff('#f-dust', 7.8, 1.6, 1.4);
      tl.fromTo('#f-white', { opacity: 0.35 }, { opacity: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, 7.8);`;
  for (let i = 0; i < steps; i++) sfx(i % 2 ? 'stone' : 'brick', T0 + 0.3 + (i + 1) * (6 / steps) - 0.02, 0.32);
  sfx('windBed', T0 + 0, 0.25, { len: 9.5, fin: 0.5, fout: 1.5 });
  sfx('swell', T0 + 6.6, 0.45);
  sfx('gate', T0 + 7.8, 0.9);
  sfx('clang', T0 + 7.85, 0.5);
  scenes.push({ id: 'fort', dur: 9.5, body: scene('fort', 9.5, svg, html, js) });
}

// ======================= 8. SIEGE 1837: Akbar Khan's army surrounds Jamrud; a few hundred inside; Nalwa rides to the rescue =======================
{
  const pre = 's';
  const T0 = OFF.siege;
  const NIGHT = ['#1a0e2a', '#4a1a3a', '#a0402a', '#d8703a'];
  // A: Akbar Khan close-up, drawing his sword
  const AK = { X: 540, Y: 1990, s: 1.95, flip: true, arms: { R: [-30, 20, 'sword'], L: [14, -10] }, ex: { e: 'O', m: 'N' } };
  // B: the siege, wide
  const FX = 540, FY = 1420, FK = 0.5;
  let rows = '';
  const R = rng(3001);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    rows += sipahi(`s-l${r}${c}`, 30 + c * 85 + r * 30, 1560 + r * 120, 0.5 + r * 0.12, false, 'a', (r + c) % 2 ? 'jezail' : 'sword');
    rows += sipahi(`s-r${r}${c}`, 1050 - c * 85 - r * 30, 1560 + r * 120, 0.5 + r * 0.12, true, 'a', (r + c) % 2 ? 'sword' : 'jezail');
  }
  let farRow = '';
  for (let i = 0; i < 10; i++) farRow += sipahi(`s-fr${i}`, 360 + i * 38 + (R() - 0.5) * 10, 1240 + (i % 2) * 14, 0.22, i % 2 === 0, 'a', 'jezail');
  const cL = [190, 1530, 0.45], cR = [890, 1530, 0.45, true];
  const hits = [[400, 1290], [690, 1270], [470, 1220], [610, 1300]];
  // C: the rampart: Mahan Singh and a handful of men
  const MS = { X: 540, Y: 1700, s: 0.95, ex: { e: 'O', m: 'N' } };
  // D: the charge (follow-cam: the world scrolls past Nalwa)
  const ND = { X: 540, Y: 1700, s: 0.44, hk: 1.1, arms: swordHigh(), ex: { e: 'O', m: 'O' } };
  const RID = [];
  let rowF = '', rowM = '', rowN = '', tufts = '';
  for (let i = 0; i < 9; i++) { const id = `s-f${i}`; RID.push(id); rowF += sawar(id, -60 + i * 150, 1390 + (i % 2) * 14, 0.6, false, 'k', i % 2 ? 'lance' : 'sword'); }
  for (let i = 0; i < 6; i++) { const id = `s-m${i}`; RID.push(id); rowM += sawar(id, -40 + i * 220, 1545 + (i % 2) * 16, 0.82, false, 'k', i % 3 ? 'lance' : 'sword'); }
  [[-20, 1880], [230, 1900], [860, 1890], [1100, 1880]].forEach(([x, y], i) => { const id = `s-n${i}`; RID.push(id); rowN += sawar(id, x, y, 1.15, false, 'k', i % 2 ? 'lance' : 'sword'); });
  const TR = rng(3051);
  for (let i = 0; i < 60; i++) { const x = r1(-300 + TR() * 2900), y = r1(1420 + TR() * 520); tufts += `<path d="M${x},${y} q6,-26 12,0 q6,-20 12,0" fill="none" stroke="#7a6a2a" stroke-width="5" stroke-linecap="round"/>`; }
  const [dS, dJ] = dust(pre, 7, 3011, 11, 1450, 1900);
  const svg = `
      <g id="s-shake">
      <g id="s-A"><g id="s-camA">
        <filter id="s-dof" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10"/></filter>
        <g filter="url(#s-dof)">${khyberBg('sa', { sky: NIGHT, sunY: 1150 })}${fortJamrud('s-fa', 540, 1500, 0.6)}</g>
        ${toon('s-AK', 'akbar', AK)}
      </g></g>
      <g id="s-B" opacity="0"><g id="s-camB">
        ${khyberBg('sb', { sky: NIGHT, sunY: 1150 })}
        ${fortJamrud('s-fb', FX, FY, FK)}
        ${nishan('s-nsB', FX, FY - 560 * FK + 6, 0.42)}
        ${hits.map(([x, y], i) => smoke(`s-hd${i}`, x, y, 0.6, 4, 40 + i, 'dustG') + flashes(`s-hf${i}-`, [[x, y]], 40)).join('')}
        ${smoke('s-smL', muzzle(...cL)[0], muzzle(...cL)[1], 0.9, 5, 51)}${smoke('s-smR', muzzle(...cR)[0], muzzle(...cR)[1], 0.9, 5, 52)}
        ${cannon('s-cL', ...cL)}${cannon('s-cR', ...cR)}
        ${bannerA('s-b1', 130, 1700, 0.75)}${bannerA('s-b2', 950, 1700, 0.75, true, '#1a1a1a')}
        ${rows}
      </g></g>
      <g id="s-C" opacity="0"><g id="s-camC">
        <rect x="-300" y="-300" width="1680" height="2520" fill="#160e26"/>
        ${stars(50, 3021, 900)}
        ${flashes('s-cf', [[120, 1180], [300, 1200], [520, 1170], [760, 1195], [960, 1180]], 30)}
        <ellipse cx="540" cy="1220" rx="760" ry="120" fill="url(#smokeG)" opacity="0.35"/>
        ${sipahi('s-d1', 170, 1630, 2.0, false, 'k', 'lance')}${sipahi('s-d2', 910, 1630, 2.0, true, 'k', 'sword')}
        ${toon('s-MS', 'mahan', MS)}
        <rect x="-300" y="1500" width="1680" height="800" fill="#7a5a3a" class="ol"/>
        ${[...Array(9)].map((_, i) => `<rect x="${-60 + i * 140}" y="1440" width="84" height="64" fill="#7a5a3a" class="ol"/>`).join('')}
        ${[0, 1, 2, 3].map((i) => `<path d="M-300,${1560 + i * 90} L1380,${1560 + i * 90}" stroke="#5a3e24" stroke-width="4"/>`).join('')}
        <g><rect x="1000" y="1300" width="16" height="160" fill="#3a2418"/><path id="s-torch" d="M1008,1300 C984,1270 1002,1240 1008,1216 C1016,1240 1032,1270 1008,1300 Z" fill="url(#flameG)"/><circle cx="1008" cy="1270" r="220" fill="url(#lampG)" opacity="0.55"/></g>
      </g></g>
      <g id="s-D" opacity="0"><g id="s-camD">
        <g id="s-bgD">${nowsheraBg('sd', { river: false })}</g>
        <g id="s-grnd">${tufts}</g>
        ${rowF}${nishan('s-nsD', 200, 1520, 0.8)}${nishan('s-nsD2', 900, 1520, 0.8)}${rowM}
        ${heroRide('s-ND', 'nalwa', ND)}
        ${rowN}
        ${dS}
      </g></g>
      </g>
      ${vignette()}
      <rect id="s-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('s-k1', 2.3, 2.4, 'घेराबंदी');
  const js = `
      ${dJ}
      // A — Akbar Khan
      cam('#s-camA', 0, 2.0, 1.0, 1.08, 540, 950);
      swing('#s-AK', 0.3, 0, -150, 0.6, 'power3.out');
      face('#s-AK', 0.8, 'G', 'N'); brow('#s-AK', 0.8, 16, 0.2);
      // B — the siege
      cutTo('#s-A', '#s-B', 2.0, '#s-white');
      cam('#s-camB', 2.0, 4.0, 1.0, 1.1, 540, 1350);
      fireC('#s-cL', 2.5, '#s-smL'); fireC('#s-cR', 3.1, '#s-smR'); fireC('#s-cL', 3.7); fireC('#s-cR', 4.25);
      ${hits.map((_, i) => `pop('#s-hf${i}-0', ${r1([2.75, 3.35, 3.95, 4.5][i])}, 1.3); puff('#s-hd${i}', ${r1([2.75, 3.35, 3.95, 4.5][i])}, 1.4, 1.2);`).join(' ')}
      tl.to('#s-shake', { keyframes: ${shakeKeys(3031, 10, 5)} }, 2.75); tl.to('#s-shake', { keyframes: ${shakeKeys(3032, 10, 5)} }, 3.95);
      wave('#s-nsB-flag', 2.0, 4, 6); wave('#s-b1-flag', 2.0, 4, 5); wave('#s-b2-flag', 2.1, 4, 5);
      kwIn('#s-k1', 2.3); kwOut('#s-k1', 4.5);
      // C — the rampart
      cutTo('#s-B', '#s-C', 4.8, '#s-white');
      cam('#s-camC', 4.8, 2.2, 1.0, 1.08, 540, 1300);
      ${[0, 1, 2, 3, 4].map((i) => `pop('#s-cf${i}', ${r1(5.0 + i * 0.3)}, 1.2);`).join(' ')}
      brow('#s-MS', 5.0, -8, 0.3); face('#s-MS', 5.8, 'W'); face('#s-MS', 6.4, 'O');
      flick('#s-torch', 4.8, 2.2, 0.85);
      // D — the charge
      cutTo('#s-C', '#s-D', 7.0, '#s-white');
      tl.fromTo('#s-grnd', { x: 0 }, { x: -1100, duration: 4.0, ease: 'none', immediateRender: false }, 7.0);
      gallopH('#s-ND-h1', 7.0, 4.0, 0.15); bob('#s-ND-ride', 7.0, 4.0, 8, 0.15);
      ${RID.map((id, i) => `gallopH('#${id}-h', 7.0, 4.0, 0.16, ${((i % 5) * 0.03).toFixed(2)}); bob('#${id}', 7.0, 4.0, 6, 0.16);`).join('\n      ')}
      wave('#s-nsD-flag', 7.0, 4.0, 6); wave('#s-nsD2-flag', 7.1, 3.9, 6);
      face('#s-ND', 7.4, 'G', 'O'); brow('#s-ND', 7.4, 20, 0.2);
      camTo('#s-camD', 7.0, 4.0, camC(1.38, 540, 1530), camC(1.5, 540, 1540), 'none');`;
  sfx('unsheath', T0 + 0.45, 0.8);
  sfx('glow', T0 + 0.8, 0.5);
  sfx('drumBed', T0 + 2.0, 0.45, { len: 3.0, fout: 0.6 });
  sfx('cannon', T0 + 2.5, 0.7); sfx('cannon2', T0 + 3.1, 1.4, { len: 1.8, fout: 0.6 }); sfx('cannon', T0 + 3.7, 0.6); sfx('boom', T0 + 4.25, 0.6);
  sfx('stone', T0 + 2.75, 0.4); sfx('stone', T0 + 3.95, 0.35);
  sfx('volley', T0 + 5.0, 0.3, { len: 2.0, fout: 0.8 });
  sfx('neigh', T0 + 7.1, 0.5);
  sfx('gallopBed', T0 + 7.0, 0.6, { len: 4.0, fout: 0.5 });
  sfx('yell', T0 + 7.4, 0.6, { from: 2.6, len: 3.0, fout: 0.8 });
  sfx('glow', T0 + 7.4, 0.4);
  scenes.push({ id: 'siege', dur: 11, body: scene('siege', 11, svg, html, js) });
}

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
      </g></g>
      <g id="x-C" opacity="0"><g id="x-camC">
        ${courtyardBg('x')}
        <circle id="x-halo" cx="${NC.X}" cy="${r1(NC.Y - (540 - 230) * NC.s)}" r="360" fill="url(#glowL)" opacity="0"/>
        ${toon('x-NC', 'nalwa', NC)}
        ${toon('x-MC', 'mahan', MC)}
        <g id="x-emb" opacity="0">${eS}</g>
      </g></g>
      <g id="x-D" opacity="0"><g id="x-camD">
        ${khyberBg('xd', { sky: ['#4a5a9a', '#c87a6a', '#f0b070', '#ffe0a0'], sunY: 1060 })}
        <g id="x-ret">${retreat}</g>
        ${fortJamrud('x-fd', 540, 1600, 0.72)}
        ${nishan('x-nsD', 540, 1600 - 560 * 0.72 + 6, 0.6)}
        ${[0, 1, 2, 3, 4].map((i) => sipahi(`x-wd${i}`, 260 + i * 140, 1385, 0.34, i % 2 === 1, 'k', i % 2 ? 'lance' : 'sword')).join('')}
        ${dS}
      </g></g>
      </g>
      ${vignette()}
      <rect id="x-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const html = kw('x-k1', 5.0, 3.6, 'आख़िरी हुक्म');
  const js = `
      ${dJ}
      // A — the duel: two quick exchanges, then the big clash
      swing('#x-NA', 0.3, 0, 40, 0.3); swing('#x-AA', 0.3, 0, 40, 0.3);
      pop('#x-hx-b', 0.62, 1.0);
      swing('#x-NA', 0.7, 40, -30, 0.4, 'power2.out'); swing('#x-AA', 0.7, 40, -30, 0.4, 'power2.out');
      camTo('#x-camA', 1.0, 0.3, camT(1, 0, 0), camC(1.7, ${MP[0]}, ${MP[1] + 120}), 'power3.out');
      swing('#x-NA', 1.1, -30, 46, 0.4); swing('#x-AA', 1.1, -30, 46, 0.4);
      clash('#x-hx', 1.5, 2.6);
      ${spJ}
      camTo('#x-camA', 1.9, 0.4, camC(1.7, ${MP[0]}, ${MP[1] + 120}), camT(1, 0, 0), 'power2.inOut');
      tl.to('#x-shake', { keyframes: ${shakeKeys(4041, 18)} }, 1.55);
      // B — a musket flashes from the smoke; he is struck (non-graphic): eyes wide, he sways
      ${[0, 1].map((i) => `pop('#x-mf${i}', ${r1(2.7 + i * 0.06)}, 1.3);`).join(' ')}
      face('#x-NA', 2.8, 'W', 'N'); brow('#x-NA', 2.8, -6, 0.15);
      camTo('#x-camA', 2.8, 1.6, camT(1, 0, 0), camC(1.9, ${NA.X + 20}, ${r1(NA.Y - 520 * NA.s)}), 'power2.out');
      tl.fromTo('#x-NAf', { rotation: 0 }, { rotation: -5, duration: 1.4, ease: 'sine.inOut', transformOrigin: '50% 100%', immediateRender: false }, 2.85);
      swing('#x-NA', 2.85, 46, -10, 0.9, 'power2.out');
      puff('#x-smk', 3.2, 1.6, 1.4);
      tl.fromTo('#x-white', { opacity: 0 }, { opacity: 0.55, duration: 0.5, ease: 'power2.in', immediateRender: false }, 4.1);
      // C — the courtyard: the last order
      cutTo('#x-A', '#x-C', 4.6);
      tl.fromTo('#x-white', { opacity: 0.55 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, 4.6);
      cam('#x-camC', 4.6, 5.2, 1.0, 1.12, 520, 1350);
      flick('#x-tf0', 4.6, 5.2, 0.85); flick('#x-tf1', 4.7, 5.1, 0.85);
      brow('#x-NC', 4.7, -12, 0.3); brow('#x-MC', 4.7, -10, 0.3);
      talk('#x-NC', 6.0, 8.5, 0.26);
      face('#x-MC', 6.4, 'O'); blink('#x-MC', 7.4);
      kwIn('#x-k1', 5.0); kwOut('#x-k1', 8.6);
      face('#x-NC', 8.8, 'C', 'N');
      tl.fromTo('#x-halo', { opacity: 0 }, { opacity: 0.85, duration: 0.9, ease: 'power2.out', immediateRender: false }, 8.8);
      tl.fromTo('#x-emb', { opacity: 0 }, { opacity: 1, duration: 0.6, immediateRender: false }, 8.8);
      ${eJ.replace(/, 0\);/g, ', 4.6);')}
      // D — dawn: the fort stands, the flag flies, the attackers fall back
      cutTo('#x-C', '#x-D', 9.8, '#x-white');
      cam('#x-camD', 9.8, 2.7, 1.0, 1.08, 540, 1300);
      wave('#x-nsD-flag', 9.8, 2.7, 6);
      tl.fromTo('#x-ret', { y: 0, opacity: 1 }, { y: -40, opacity: 0, duration: 2.4, ease: 'power1.in', immediateRender: false }, 9.9);`;
  sfx('slash', T0 + 0.6, 0.6); sfx('clash', T0 + 0.62, 0.7);
  sfx('slash', T0 + 1.45, 0.7); sfx('clash', T0 + 1.5, 0.9); sfx('energy', T0 + 1.5, 0.6);
  sfx('musket', T0 + 2.72, 0.85);
  sfx('deep', T0 + 2.9, 0.55); sfx('thud', T0 + 2.86, 0.7);
  sfx('windBed', T0 + 4.6, 0.3, { len: 5.2, fin: 0.4, fout: 1 });
  sfx('swell', T0 + 8.8, 0.35);
  sfx('boom', T0 + 9.9, 0.45);
  sfx('drum', T0 + 10.6, 0.35);
  scenes.push({ id: 'secret', dur: 12.5, body: scene('secret', 12.5, svg, html, js) });
}

// ======================= 10. LEGEND: his shadow over the Khyber; the child under the quilt; हरिया → हरि सिंह नलवा =======================
{
  const pre = 'g';
  const T0 = OFF.legend;
  const GH = { X: 540, Y: 1320, s: 1.4, arms: swordUp(), ex: { e: 'G', m: 'N' } };
  const M = { X: 790, Y: 1660, s: 0.8, flip: true, pose: 'seated', arms: { R: [-72, -18], L: [12, -8] }, ex: { e: 'C', m: 'S' } };
  const NC = { X: 540, Y: 1780, s: 1.1, arms: swordDown(), ex: { e: 'O', m: 'N' } };
  const sunC = [540, r1(NC.Y - 540 * NC.s)];
  const [mSvg, mJs] = motes(pre, 16, 5011, 10, '#fff3c8');
  const svg = `
      <g id="g-A"><g id="g-camA">
        ${khyberBg('ga', { sky: ['#2a1a4a', '#8a3a5a', '#e8783a', '#f8c060'], sunY: 1160, mid: `<g id="g-ghost" opacity="0" filter="url(#ghostGold)">${toon('g-GH', 'nalwa', GH)}</g>${cloudBank(-200, 1280, 900, 50, 16, 5021, '#e8a070', '#ffd08a', 70, 120)}` })}
        ${[[470, 1700], [600, 1640], [700, 1760], [380, 1800]].map(([x, y]) => `<rect x="${x - 40}" y="${y - 56}" width="80" height="56" fill="#6a3a2a" class="ol" style="stroke-width:3"/><path d="M${x - 46},${y - 56} L${x + 46},${y - 56} L${x + 40},${y - 66} L${x - 40},${y - 66} Z" fill="#5a2e20"/><rect x="${x - 9}" y="${y - 40}" width="18" height="20" fill="#ffd36a"/>`).join('')}
      </g></g>
      <g id="g-B" opacity="0"><g id="g-camB">
        ${villageNight('g', true)}
      </g></g>
      <g id="g-C" opacity="0"><g id="g-camC">
        <radialGradient id="g-sky" cx="0.5" cy="0.55" r="0.8"><stop offset="0" stop-color="#ffe08a"/><stop offset="0.5" stop-color="#f08a3a"/><stop offset="1" stop-color="#6a1a3a"/></radialGradient>
        <rect x="-300" y="-300" width="1680" height="2520" fill="url(#g-sky)"/>
        ${rays('g-rays', sunC[0], sunC[1], 28, 1700, '#fff6d0', 0.2)}
        <circle cx="${sunC[0]}" cy="${sunC[1]}" r="340" fill="url(#sunG)"/><circle cx="${sunC[0]}" cy="${sunC[1]}" r="175" fill="#fff6dc"/>
        ${ridge(1560, 140, 5031, '#7a3a2a', 70)}
        <rect x="-300" y="1720" width="1680" height="700" fill="#4a2420"/>
        ${nishan('g-ns1', 160, 1800, 1.2)}${nishan('g-ns2', 920, 1800, 1.2, true)}
        ${toon('g-NC', 'nalwa', NC)}
        ${mSvg}
      </g></g>
      ${vignette()}
      <rect id="g-gold" width="1080" height="1920" fill="#ffd77a" opacity="0"/>
      <rect id="g-white" width="1080" height="1920" fill="#fff8ec" opacity="0"/>`;
  const big = (id, t, d, text, size) => kw(id, t, d, text, 470).replace('<span class="ln">', `<span class="ln" style="font-size:${size}px;color:#fff3c8;text-shadow:0 0 30px rgba(255,150,30,.95),0 4px 8px rgba(60,10,0,.7);">`);
  const html = big('g-t1', 5.4, 2.0, 'हरिया', 140) + '\n' + big('g-t2', 7.6, 2.4, 'हरि सिंह नलुआ', 112);
  const js = `
      ${mJs}
      cam('#g-camA', 0, 2.8, 1.0, 1.08, 540, 1100);
      tl.fromTo('#g-ghost', { opacity: 0, y: 140 }, { opacity: 0.6, y: 0, duration: 1.6, ease: 'power2.out', immediateRender: false }, 0.3);
      cutTo('#g-A', '#g-B', 2.8, '#g-white');
      cam('#g-camB', 2.8, 2.2, 1.0, 1.1, 640, 900);
      tl.fromTo('#g-rider', { opacity: 0 }, { opacity: 0.95, duration: 0.6, ease: 'power2.out', immediateRender: false }, 2.9);
      cutTo('#g-B', '#g-C', 5.0, '#g-white');
      cam('#g-camC', 5.0, 5.0, 1.0, 1.08, 540, 1200);
      tl.fromTo('#g-rays', { rotation: 0 }, { rotation: 6, duration: 5, ease: 'none', transformOrigin: '50% 50%', immediateRender: false }, 5.0);
      wave('#g-ns1-flag', 5.0, 5, 5); wave('#g-ns2-flag', 5.1, 4.9, 5);
      kwIn('#g-t1', 5.4);
      tl.fromTo('#g-gold', { opacity: 0 }, { opacity: 0.95, duration: 0.25, ease: 'power2.in', immediateRender: false }, 7.35);
      tl.set('#g-t1', { opacity: 0 }, 7.6);
      tl.fromTo('#g-gold', { opacity: 0.95 }, { opacity: 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, 7.6);
      kwIn('#g-t2', 7.6);
      face('#g-NC', 7.6, 'G'); brow('#g-NC', 7.6, 12, 0.2);
      blink('#g-NC', 9.0, 'G');`;
  sfx('windBed', T0 + 0, 0.3, { len: 2.8, fout: 0.8 });
  sfx('swell', T0 + 0.5, 0.5);
  sfx('deep', T0 + 2.75, 0.4);
  sfx('deep', T0 + 4.95, 0.4);
  sfx('boom', T0 + 5.4, 0.6);
  sfx('riser', T0 + 7.6, 0.4, { len: 3.4, fin: 0.3 });
  sfx('energy', T0 + 7.6, 0.75);
  sfx('drum', T0 + 7.65, 0.6);
  sfx('glow', T0 + 7.7, 0.4);
  scenes.push({ id: 'legend', dur: 10, body: scene('legend', 10, svg, html, js) });
}

// ======================= 11. FATEH (optional closing line): the Nishan Sahib against the dawn =======================
if (FATEH) {
  const pre = 'e';
  const T0 = OFF.finale;
  const svg = `
      <radialGradient id="e-sky" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#fff0b0"/><stop offset="0.55" stop-color="#f6b45a"/><stop offset="1" stop-color="#d8703a"/></radialGradient>
      <rect width="1080" height="1920" fill="url(#e-sky)"/>
      <g id="e-cam">
        ${rays('e-rays', 540, 1050, 30, 1700, '#fff8e0', 0.22)}
        <circle cx="540" cy="1050" r="300" fill="url(#sunG)"/>
        ${ridge(1640, 120, 6001, '#a85a2a', 70)}
        <rect x="-300" y="1760" width="1680" height="500" fill="#7a3a1c"/>
        ${nishan('e-ns', 380, 1980, 2.0)}
      </g>
      ${vignette()}
      <rect id="e-flood" width="1080" height="1920" fill="#ffd77a" opacity="1"/>`;
  const line = (id, t, text, top) => kw(id, t, 4 - t, text, top, true).replace('class="kw clip dark"', 'class="kw clip dark" data-hold="true"').replace('<span class="ln">', '<span class="ln" style="font-size:72px;">');
  const html = line('e-k1', 0.4, 'वाहेगुरु जी का ख़ालसा', 330) + '\n' + line('e-k2', 1.7, 'वाहेगुरु जी की फ़तह', 430);
  const js = `
      fadeIn('#e-flood', 0, 0.6);
      cam('#e-cam', 0, 4, 1, 1.05, 540, 1100);
      tl.fromTo('#e-rays', { rotation: 0 }, { rotation: 5, duration: 4, ease: 'none', transformOrigin: '50% 50%' }, 0);
      wave('#e-ns-flag', 0, 4, 5);
      kwIn('#e-k1', 0.4); kwIn('#e-k2', 1.7);`;
  sfx('drum', T0 + 0.4, 0.5);
  sfx('swell', T0 + 1.7, 0.4);
  scenes.push({ id: 'finale', dur: 4, body: scene('finale', 4, svg, html, js) });
}



// ---------------- write ----------------
let tDesign = 0, t = 0;
const hosts = [];
const r3 = (n) => Math.round(n * 1000) / 1000;
for (const s of scenes) {
  if (Math.abs(OFF[s.id] - tDesign) > 0.001) throw new Error(`OFF.${s.id} = ${OFF[s.id]} but the scene starts at ${tDesign}`);
  const f = DURR[s.id] / DUR[s.id];
  // stretch the scene to its narration: every clip window scales, and the timeline plays slower by the same factor
  const body = s.body
    .replace(/data-start="([\d.]+)" data-duration="([\d.]+)"/g, (m, a, b) => `data-start="${r3(a * f)}" data-duration="${r3(b * f)}"`)
    .replace('__TS__', String(r3(1 / f)));
  if (!AUDIO_ONLY) writeFileSync(join(OUT, 'compositions', `${s.id}.html`), body);
  hosts.push(`      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r3(OFFR[s.id])}" data-duration="${DURR[s.id]}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`);
  tDesign += s.dur; t += DURR[s.id];
}
t = r3(t);
mkdirSync(join(OUT, 'assets', 'sfx'), { recursive: true });
for (const [file] of Object.values(SFX)) copyFileSync(join(OUT, '.media', 'audio', 'sfx', `${file}.mp3`), join(OUT, 'assets', 'sfx', `${file}.mp3`));
// voice: one clip per line, on its own track
const VOICE = LINES.map((l) => ({ id: l.id, file: VFILE[l.id], start: r3(OFFR[l.scene] + lineStart(l, FACT[l.scene])), len: r3(VDUR[l.id]) }));
hosts.push(...VOICE.map((v, i) => `      <audio id="vo${i}" class="clip" src="assets/voice/${v.file}" data-start="${v.start}" data-duration="${v.len}" data-volume="${VOICE_GAIN}" data-track-index="2"></audio>`));
// sound effects: ducked under the voice, packed into lanes that never overlap
const underVoice = (a, b) => VOICE.some((v) => a < v.start + v.len && b > v.start);
CUES.sort((a, b) => a.start - b.start);
const laneEnds = [];
hosts.push(...CUES.map((c, i) => {
  const len = Math.min(c.len, r3(t - c.start));
  let lane = laneEnds.findIndex((end) => end <= c.start);
  if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
  laneEnds[lane] = c.start + len;
  const vol = r3(underVoice(c.start, c.start + len) ? c.vol * SFX_DUCK : c.vol);
  return `      <audio id="sfx${i}" class="clip" src="assets/sfx/${c.file}.mp3" data-start="${c.start}" data-duration="${len}" data-media-start="${c.mediaStart}" data-volume="${vol}"${c.fin ? ` data-fade-in="${c.fin}"` : ''}${c.fout ? ` data-fade-out="${c.fout}"` : ''} data-track-index="${3 + lane}"></audio>`;
}));
if (AUDIO_ONLY) {
  mkdirSync(join(OUT, 'v7work'), { recursive: true });
  writeFileSync(join(OUT, 'v7work', 'audio.json'), JSON.stringify({ ORDER, DUR, OFF, DURR, OFFR, total: r1(t), audio: hosts.filter((h) => h.includes('<audio')) }, null, 1));
  console.log('audio-only:', hosts.filter((h) => h.includes('<audio')).length, 'audio clips, total', r1(t));
  process.exit(0);
}
writeFileSync(join(OUT, 'index.html'), `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0b0816; }
      #root { width: 100%; height: 100%; position: relative; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${r1(t)}" data-width="1080" data-height="1920">
${hosts.join('\n')}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log(scenes.map((s) => `${s.id}(${s.dur})`).join(' '), 'total', r1(t));
