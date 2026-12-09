// Scene s02 (Peshawar and Jamrud): the small drawings the kit lacks. Every base sits on the y it is given (the ground line).
import { rng, r1, r2, OL } from '../kit.mjs';

// a flock of birds (kites): each one is <id>-<i>, centred on its own origin, so it flaps by scaling y about its middle
export function birds(id, n, seed, x, y, spread, k = 1, col = '#2a1a2a') {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const bx = r1(x + (R() - 0.5) * spread), by = r1(y + (R() - 0.5) * spread * 0.35), kk = r2((0.7 + R() * 0.6) * k);
    s += `<g transform="translate(${bx},${by}) scale(${kk})"><g id="${id}-${i}" transform="scale(1,1)"><path d="M-30,6 Q-15,-16 0,0 Q15,-16 30,6 Q15,-3 0,8 Q-15,-3 -30,6 Z" fill="${col}"/></g></g>`;
  }
  return `<g id="${id}">${s}</g>`;
}
// the js that flaps the birds of birds(id, n, ...) from t for d seconds
export function flap(id, n, t, d) {
  let js = '';
  for (let i = 0; i < n; i++) {
    const per = r2(0.18 + (i % 3) * 0.04);
    js += `tl.fromTo('#${id}-${i}', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,0.3)' }, duration: ${per}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(d / per)}, immediateRender: false }, ${r2(t + i * 0.05)});`;
  }
  return js;
}

// dressed-stone courses laid on the ground line yBase between x0 and x1: course c is the group <id>-c<c> (so a scene can lay them one by one)
export function stoneWork(id, x0, x1, yBase, courses = 2, seed = 7, o = {}) {
  const R = rng(seed), h = o.h || 34, pal = o.pal || ['#c8b08a', '#b89c74', '#d4bc94', '#a88c66'];
  let s = `<ellipse cx="${r1((x0 + x1) / 2)}" cy="${yBase + 3}" rx="${r1((x1 - x0) / 2 + 24)}" ry="11" fill="rgba(24,14,8,0.32)"/>`;
  for (let c = 0; c < courses; c++) {
    let x = x0 + (c % 2 ? 26 : 0), blocks = '';
    const y = yBase - (c + 1) * h;
    while (x < x1 - 8) {
      const w = Math.min(x1 - x, 56 + R() * 40);
      blocks += `<rect x="${r1(x)}" y="${y}" width="${r1(w - 2)}" height="${h}" rx="3" fill="${pal[Math.floor(R() * pal.length)]}" class="ol" style="stroke-width:3"/>`;
      x += w;
    }
    s += `<g id="${id}-c${c}">${blocks}</g>`;
  }
  return `<g id="${id}">${s}</g>`;
}

// the marked ground of a foundation: a rectangle drawn in perspective, a string between four pegs; the pegs stand on its corners (front corners at y)
export function groundMark(id, x0, x1, y, depth = 130) {
  const inset = depth * 0.45, A = [x0 + inset, y - depth], B = [x1 - inset, y - depth], C = [x1, y], D = [x0, y];
  const peg = ([px, py], i) => `<g><ellipse cx="${px}" cy="${py + 2}" rx="12" ry="4" fill="rgba(24,14,8,0.35)"/><rect x="${px - 4}" y="${py - 38}" width="8" height="38" fill="#7a4a24" class="ol" style="stroke-width:2.5"/><path d="M${px + 4},${py - 36} l22,6 l-22,8 Z" fill="${i % 2 ? '#f4ecd8' : '#c8283a'}" class="ol" style="stroke-width:2"/></g>`;
  const pts = [A, B, C, D];
  return `<g id="${id}"><path d="M${A} L${B} L${C} L${D} Z" fill="#9a7a4a" opacity="0.45"/><path d="M${A} L${B} L${C} L${D} Z" fill="none" stroke="#f4ecd8" stroke-width="4" stroke-dasharray="14 8" stroke-linejoin="round"/>${pts.map(peg).join('')}</g>`;
}

// a town of flat-roofed mud-brick houses, domes and a minaret standing on yBase (a wall or a field in front hides the bases)
export function townBehind(id, x0, x1, yBase, seed = 5) {
  const R = rng(seed), wall = ['#b89a70', '#a8885e', '#c8aa7e', '#9c7e56'];
  let houses = '', doms = '';
  let x = x0, i = 0;
  while (x < x1) {
    const w = 90 + R() * 90, h = 90 + R() * 130, c = wall[i % 4], y = yBase - h;
    houses += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${c}" class="ol" style="stroke-width:3"/><rect x="${r1(x - 4)}" y="${r1(y - 10)}" width="${r1(w + 8)}" height="12" fill="#8a6a44" class="ol" style="stroke-width:3"/>`;
    for (let r = 0; r < Math.floor(h / 60); r++) houses += `<path d="M${r1(x + w * 0.2)},${r1(y + 32 + r * 52)} l0,-20 q10,-14 20,0 l0,20 Z M${r1(x + w * 0.62)},${r1(y + 32 + r * 52)} l0,-20 q10,-14 20,0 l0,20 Z" fill="#3a2418"/>`;
    if (i % 4 === 2) {
      const cx = x + w / 2, r = Math.min(46, w * 0.34);
      doms += `<rect x="${r1(cx - r * 0.8)}" y="${r1(y - 40)}" width="${r1(r * 1.6)}" height="32" fill="#e8dcc0" class="ol" style="stroke-width:3"/><path d="M${r1(cx - r)},${r1(y - 40)} Q${r1(cx - r)},${r1(y - 40 - r * 1.5)} ${r1(cx)},${r1(y - 40 - r * 1.5)} Q${r1(cx + r)},${r1(y - 40 - r * 1.5)} ${r1(cx + r)},${r1(y - 40)} Z" fill="#f4eee0" class="ol" style="stroke-width:3"/><path d="M${r1(cx)},${r1(y - 40 - r * 1.5)} l0,-34" stroke="#e0b040" stroke-width="5"/><circle cx="${r1(cx)}" cy="${r1(y - 40 - r * 1.5 - 38)}" r="6" fill="#e0b040"/>`;
    }
    x += w - 6; i++;
  }
  const mx = x0 + (x1 - x0) * 0.62, my = yBase - 330;
  const minaret = `<path d="M${r1(mx - 22)},${yBase} L${r1(mx - 16)},${my} L${r1(mx + 16)},${my} L${r1(mx + 22)},${yBase} Z" fill="#d8c8a8" class="ol" style="stroke-width:3"/><rect x="${r1(mx - 28)}" y="${my - 6}" width="56" height="14" fill="#8a6a44" class="ol" style="stroke-width:3"/><path d="M${r1(mx - 18)},${my - 6} Q${r1(mx)},${my - 70} ${r1(mx + 18)},${my - 6} Z" fill="#f4eee0" class="ol" style="stroke-width:3"/><path d="M${r1(mx)},${my - 52} l0,-26" stroke="#e0b040" stroke-width="5"/>`;
  return `<g id="${id}">${houses}${doms}${minaret}</g>`;
}

// timber scaffolding against a rising wall: poles on yBase, cross-bars, braces and plank decks; w wide, h tall
export function scaffold(id, x, yBase, w, h, lifts = 3) {
  let s = `<ellipse cx="${x}" cy="${yBase + 3}" rx="${r1(w / 2 + 16)}" ry="8" fill="rgba(24,14,8,0.3)"/>`;
  const poles = [x - w / 2, x, x + w / 2];
  for (const px of poles) s += `<rect x="${r1(px - 5)}" y="${yBase - h}" width="10" height="${h}" fill="#8a5a2a" class="ol" style="stroke-width:3"/>`;
  for (let l = 1; l <= lifts; l++) {
    const y = yBase - (h / (lifts + 0.4)) * l;
    s += `<rect x="${r1(x - w / 2 - 10)}" y="${r1(y)}" width="${r1(w + 20)}" height="9" fill="#a8743a" class="ol" style="stroke-width:3"/>`;
    s += `<path d="M${r1(x - w / 2)},${r1(y + 9)} L${r1(x)},${r1(y + h / (lifts + 0.4) - 4)} M${r1(x + w / 2)},${r1(y + 9)} L${r1(x)},${r1(y + h / (lifts + 0.4) - 4)}" stroke="#6a4420" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `<g id="${id}" data-k="prop cut-ok">${s}</g>`;
}
