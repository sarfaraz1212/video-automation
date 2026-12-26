// Drawing only. Every frame is a pure function of film time: draw(t) reads the table that make.js saved.
// All scenes use a 720 x 1280 space; Q maps it onto the real canvas, so everything is drawn at full 1080 x 1920.
import { W, H, FPS, TAU, clamp, lerp, smooth, outCubic, hash, grid, REVEAL, TRAY, BOARD, POPCORN, GEAR, orbit, centre, popAt } from './sim.js';

let Q = 1.5;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const layer = (w, h) => { const c = canvas(w * Q, h * Q); c.w = w; c.h = h; c.getContext('2d').scale(Q, Q); return c; };   // drawn in design units, kept at real size
const blit = (g, c, x, y) => g.drawImage(c, x, y, c.w, c.h);
const soft = (g, color, blur, x = 0, y = 0) => { g.shadowColor = color; g.shadowBlur = blur * Q; g.shadowOffsetX = x * Q; g.shadowOffsetY = y * Q; };   // canvas shadows ignore scale()
// One look = ball colours (gear), metal colours (tray), highlight, worktop or studio colour
export const LOOKS = {
  plasma: { balls: ['#fff6ff', '#6ff0ff', '#3f8bff', '#8a4dff', '#ff3fa4'], metals: ['#d8dde2', '#4a7fe0', '#e0559a', '#2b2f45'], accent: '#ffd93b', bg: '#6f7f96' },
  molten: { balls: ['#fff3c4', '#ffe23a', '#ff9d1f', '#f0301f', '#ff6a52'], metals: ['#e6d27a', '#c4683d', '#c5d0d3', '#3c4a47'], accent: '#7dffcf', bg: '#2c8f96' },
  candy: { balls: ['#fff4e0', '#ff8fb8', '#ff4f6d', '#ffb52e', '#36d6b0'], metals: ['#ffd9a0', '#ff6f8e', '#45c9ae', '#5a4a78'], accent: '#ffe04a', bg: '#b4718c' },
  mono: { balls: ['#ffffff', '#cfd6dc', '#98a3ad', '#6f7c88', '#e6e2d6'], metals: ['#e8e8e8', '#a8adb2', '#6b7075', '#2f3336'], accent: '#ffd93b', bg: '#7d8f8a' },
};
const BIG = 'Unbounded, "Archivo Black", sans-serif', BOLD = '"Archivo Black", sans-serif';
function text(ctx, str, x, y, size, font, fill, max = 640, o = {}) {
  if (!str) return;
  const face = z => `${font === BIG ? 800 : 400} ${z}px ${font}`;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha *= o.a ?? 1;
  ctx.font = face(size); const w = ctx.measureText(str).width; if (w > max) ctx.font = face(size * max / w);
  if (o.shadow !== 0) { soft(ctx, 'rgba(0,0,0,.45)', size * .18, 0, size * .05); }
  ctx.fillStyle = fill; ctx.fillText(str, x, y); ctx.restore();
}

const halves = str => { const w = str.split(' '), m = Math.ceil(w.length / 2); return [w.slice(0, m).join(' '), w.slice(m).join(' ')]; };

// Cover-crop the picture into w x h real pixels, keeping the focus point (0..1 each way) as central as the edges allow
function crop(src, w, h, focus, zoom = 1) {
  const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / src.width, h / src.height) * zoom, dw = src.width * s, dh = src.height * s;
  g.imageSmoothingQuality = 'high'; g.drawImage(src, clamp(w / 2 - focus[0] * dw, w - dw, 0), clamp(h / 2 - focus[1] * dh, h - dh, 0), dw, dh); return c;
}
// Average colour of every cell in a rows x cols grid
function averages(img, rows, cols) {
  const c = canvas(cols, rows), d0 = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, out = new Float32Array(rows * cols * 3), n = new Uint32Array(rows * cols);
  for (let y = 0; y < img.height; y++) { const r = y * rows / img.height | 0; for (let x = 0; x < img.width; x++) { const k = r * cols + (x * cols / img.width | 0), i = (y * img.width + x) * 4; out[k * 3] += d0[i]; out[k * 3 + 1] += d0[i + 1]; out[k * 3 + 2] += d0[i + 2]; n[k]++; } }
  for (let k = 0; k < n.length; k++) for (let j = 0; j < 3; j++) out[k * 3 + j] /= n[k] || 1;
  return out;
}

// ---------- balls ----------
let gloss;
function glossSprite() { // one shading sprite: laid over a flat disc of any colour it becomes a lit sphere
  if (gloss) return gloss; const n = 240; gloss = canvas(n, n); const g = gloss.getContext('2d'), im = g.createImageData(n, n), L = [-.48, -.58, .66];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r2 = u * u + v * v; if (r2 >= 1) continue;
    const z = Math.sqrt(1 - r2), l = Math.max(0, u * L[0] + v * L[1] + z * L[2]), hz = Math.max(0, u * L[0] * .75 + v * L[1] * .75 + z * .9);
    const s = clamp(.3 + .82 * l + .16 * Math.max(0, v) * (1 - z)), sp = Math.pow(clamp(hz), 38) * .85 + Math.pow(1 - z, 4) * .12, a = Math.max(1 - s, sp), i = (y * n + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * clamp(sp / (a || 1)); im.data[i + 3] = 255 * a * clamp((1 - Math.sqrt(r2)) * n / 2);
  }
  g.putImageData(im, 0, 0); return gloss;
}
function ball(ctx, x, y, rx, col, ry = rx) {
  ctx.fillStyle = css(col); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.drawImage(glossSprite(), x - rx, y - ry, rx * 2, ry * 2);
}
let blob;
function shadow(ctx, x, y, r, a, sq = 1) {
  if (!blob) { blob = canvas(64, 64); const g = blob.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.55, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  ctx.globalAlpha = a; ctx.drawImage(blob, x - r, y - r * sq, r * 2, r * 2 * sq); ctx.globalAlpha = 1;
}
// Thousands of small balls are written straight into pixels
const stencils = {};
function stencil(r, fx, fy) {
  const k = `${r},${fx},${fy}`; if (stencils[k]) return stencils[k]; const R = r / 4, ox = fx / 4, oy = fy / 4, out = [], m = Math.ceil(R + 1), S = 4;
  for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
    let a = 0, s = 0, p = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = (x + (i + .5) / S - ox - .0) / R, v = (y + (j + .5) / S - oy) / R, q = u * u + v * v; if (q >= 1) continue;
      const z = Math.sqrt(1 - q), l = Math.max(0, -.48 * u - .58 * v + .66 * z); a++; s += .42 + .78 * l; p += Math.pow(clamp(-.36 * u - .43 * v + .9 * z), 30) * .5;
    } if (a) out.push(x, y, a / (S * S), s / a, p / a * 255);
  } return stencils[k] = new Float32Array(out);
}
class Splat {
  constructor(w, h) { this.c = canvas(w * Q, h * Q); this.c.w = w; this.c.h = h; this.w = w = this.c.width; this.h = h = this.c.height; this.g = this.c.getContext('2d', { willReadFrequently: true }); this.im = this.g.createImageData(w, h); }
  clear() { this.im.data.fill(0); }
  dark(x, y, r, a) { x *= Q; y *= Q; r *= Q; const d = this.im.data, w = this.w, x0 = Math.max(0, x - r | 0), x1 = Math.min(w - 1, x + r | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(this.h - 1, y + r | 0); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const k = (j * w + i) * 4 + 3; if (d[k] < a) d[k] = a; } }
  put(x, y, r, R, G, B) {
    x *= Q; y *= Q; r *= Q;
    const rq = Math.max(3, Math.round(r * 4)), ix = Math.floor(x), iy = Math.floor(y), s = stencil(rq, (x - ix) * 4 | 0, (y - iy) * 4 | 0), d = this.im.data, w = this.w, h = this.h;
    for (let i = 0; i < s.length; i += 5) {
      const X = ix + s[i], Y = iy + s[i + 1]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = (Y * w + X) * 4, a = s[i + 2], m = s[i + 3], p = s[i + 4], b = d[k + 3] / 255 * (1 - a), t = a + b;
      d[k] = ((R * m + p) * a + d[k] * b) / t; d[k + 1] = ((G * m + p) * a + d[k + 1] * b) / t; d[k + 2] = ((B * m + p) * a + d[k + 2] * b) / t; d[k + 3] = t * 255;
    }
  }
  flush() { this.g.putImageData(this.im, 0, 0); return this.c; }
}
// ---------- 1. Bounce reveal ----------
function reveal(o, film, bin) {
  const { R, N, STRIDE } = REVEAL, CX = 360, CY = 640, T = film.T, accent = hex(o.accent), bg = [6, 6, 15], img = crop(o.img, R * 2 * Q, R * 2 * Q, o.focus, o.zoom);
  const row = i => { const a = bin.subarray(i * STRIDE, (i + 1) * STRIDE); return { x: a[0], y: a[1], br: a[2], fill: a[3], r: a.subarray(4) }; };
  return (g, t) => {
    const i = Math.min(film.rows - 1, t * FPS | 0), F = row(i), done = t >= T, u = clamp((t - T) / 1.2);
    g.fillStyle = css(bg); g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(CX, CY, R, 0, TAU); g.clip();
    const z = done ? 1 + .035 * Math.sin(u * Math.PI) : 1; g.translate(CX, CY); g.scale(z, z); g.drawImage(img, -R, -R, R * 2, R * 2);
    if (!done) {
      const p = new Path2D(), step = 3, P = k => { const a = (k + .5) / N * TAU, q = F.r[(k + N) % N]; return [Math.cos(a) * q, Math.sin(a) * q]; };
      for (let k = 0; k <= N; k += step) { const a = P(k), b = P(k + step), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; k ? p.quadraticCurveTo(a[0], a[1], m[0], m[1]) : p.moveTo(m[0], m[1]); } p.closePath();
      g.lineJoin = 'round'; for (const [w, a] of [[26, .1], [17, .16], [9, .22]]) { g.lineWidth = w; g.strokeStyle = `rgba(165,185,215,${a})`; g.stroke(p); } g.fillStyle = css(bg); g.fill(p); g.lineWidth = 2; g.strokeStyle = 'rgba(190,210,235,.5)'; g.stroke(p);
    } g.restore();
    g.strokeStyle = '#eafcff'; g.lineWidth = 3; soft(g, '#9fe8ff', 16 * (1 - F.fill * .7)); g.beginPath(); g.arc(CX, CY, R, 0, TAU); g.stroke(); g.shadowBlur = 0;
    if (!done) {
      for (let k = 12; k > 0; k--) { const q = row(Math.max(0, i - k * .5 | 0)); g.fillStyle = `rgba(255,255,255,${.11 * (1 - k / 13)})`; g.beginPath(); g.arc(CX + q.x, CY + q.y, q.br * (1 - k / 20), 0, TAU); g.fill(); }
      for (const [w, a] of [[2.9, .08], [2, .13]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(CX + F.x, CY + F.y, F.br * w, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(CX + F.x, CY + F.y, F.br, 0, TAU); g.fill();
    }
    g.fillStyle = '#fff'; film.hits.forEach((h, hi) => { const a = t - h[0]; if (a < 0 || a > .7) return; const d = Math.hypot(h[1], h[2]) || 1; for (let k = 0; k < 18; k++) { const an = Math.atan2(h[2], h[1]) + (hash(hi, k, 1) - .5) * 3.2, v = 40 + 150 * hash(hi, k, 2), e = v * (1 - Math.exp(-3 * a)) / 2; g.globalAlpha = 1 - a / .7; g.beginPath(); g.arc(CX + h[1] + Math.cos(an) * e, CY + h[2] + Math.sin(an) * e + 90 * a * a, 1.2 + 2 * hash(hi, k, 3), 0, TAU); g.fill(); } }); g.globalAlpha = 1;
    if (done) {
      const e = t - T; for (const [dl, s] of [[0, 1], [.14, .6]]) { const q = clamp((e - dl) / .8); if (q > 0 && q < 1) { g.strokeStyle = css(accent, 1 - q); g.lineWidth = 9 * (1 - q) + 1; g.beginPath(); g.arc(CX, CY, 20 + 330 * s * outCubic(q), 0, TAU); g.stroke(); } }
      for (let k = 0; k < 240; k++) { const a = hash(k, 1, 9) * TAU, v = 60 + 420 * hash(k, 2, 9), d = v * (1 - Math.exp(-2.6 * e)) / 1.6; g.globalAlpha = clamp(1.25 - e / 1.1); g.fillStyle = k % 4 ? '#fff' : o.accent; g.beginPath(); g.arc(CX + Math.cos(a) * d, CY + Math.sin(a) * d + 50 * e * e, 1.4 + 2.6 * hash(k, 3, 9), 0, TAU); g.fill(); } g.globalAlpha = 1;
    }
    const pc = done ? 100 : Math.min(99, Math.floor(F.fill / .975 * 100)), pop = done ? 1 + .55 * Math.exp(-4 * (t - T)) * Math.abs(Math.cos(9 * (t - T))) + .25 : 1;
    text(g, pc + '%', CX, 126, 54 * pop, BOLD, done ? o.accent : '#fff'); text(g, done && o.end ? o.end : o.top, CX, 196, 30, BOLD, '#fff');
    g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#25252f'; g.beginPath(); g.moveTo(232, 246); g.lineTo(488, 246); g.stroke(); g.strokeStyle = o.accent; g.beginPath(); g.moveTo(232, 246); g.lineTo(232 + 256 * Math.max(.01, pc / 100), 246); g.stroke();
    text(g, o.mark, CX, 1110, 28, BOLD, 'rgba(255,255,255,.34)', 500, { shadow: 0 });
  };
}

// ---------- 2. Tray doubling ----------
function tray(o, film) {
  const { K } = TRAY, { Tm, hops } = film, RX = 114, RY = 224, RW = 492, RH = 822, pal = o.metals.map(hex), acc = o.accent;
  const Rk = k => Math.max(2.35, 32 * Math.pow(.838, k)), spread = k => k < 1 ? 0 : lerp(.24, 1, clamp((k - 1) / 7.5));
  const pos = (k, r, c) => { const [R, C] = grid(k), s = spread(k), j = .62 * (1 - clamp((k - 5) / 8)), w = s * RW / C, h = s * RH / R; return [RX + RW / 2 + ((c + .5) / C - .5) * RW * s + (hash(k, r, c, 1) - .5) * w * j, RY + RH / 2 + ((r + .5) / R - .5) * RH * s + (hash(k, r, c, 2) - .5) * h * j]; };
  const colour = (k, r, c) => pal[hash(k, r, c, 3 + o.seed) * 4 | 0];
  const im = crop(o.img, RW * Q, RH * Q, o.focus, o.zoom), cols = {}, plate = drawTray(), sp = new Splat(RW + 80, RH + 80); for (let k = 9; k <= K; k++) cols[k] = averages(im, ...grid(k));
  const fin = canvas(RW * Q, RH * Q); { const g = fin.getContext('2d'), w = fin.width, h = fin.height; g.drawImage(im, 0, 0); // the finished picture keeps a fine bead texture
    const d = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x / (w / 128)) % 1 - .5, v = (y / (h / 256)) % 1 - .5, s = 1.1 - .42 * (u + v) - .55 * (u * u + v * v), i = (y * w + x) * 4; d.data[i] *= s; d.data[i + 1] *= s; d.data[i + 2] *= s; } g.putImageData(d, 0, 0); }
  return (g, t) => {
    blit(g, plate, 0, 0); let k = 0; while (k < K && t >= Tm[k + 1]) k++; const n = 1 << k;
    const t0 = Tm[k], t1 = k < K ? Tm[k + 1] : t0 + .5, p = k ? clamp((t - t0) / (t1 - t0)) : clamp(t / t1), [R, C] = grid(k), b = hops[k], bi = Math.min(b - 1, p * b | 0), hp = p * b - bi, hop = 4 * hp * (1 - hp) * (k < K ? 1 : .5) * (bi ? .5 : 1) * Math.max(.25, 1 - k * .06), p1 = clamp(p * b), r0 = Rk(k), e = outCubic(p1);
    if (!k) { const h = 1 - p * p, x = 360 - 120 * (1 - p) - 6, y = lerp(-60, RY + RH / 2 - 40, p); shadow(g, x + 60 * h + 6, y + 190 * h + 10, r0 * 1.7, .34 * (1 - h * .7)); ball(g, x, y, r0 * (1 + .45 * h), pal[0]); }
    else if (k < 11) {
      const L = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const pr = k & 1 ? r >> 1 : r, pc = k & 1 ? c : c >> 1, A = pos(k - 1, pr, pc), B = pos(k, r, c), h = hop * (.75 + .5 * hash(k, r, c, 9)); let q = mix(colour(k - 1, pr, pc), colour(k, r, c), smooth(p1 * 2.6)); if (k > 8) q = mix(q, [cols[k][(r * C + c) * 3], cols[k][(r * C + c) * 3 + 1], cols[k][(r * C + c) * 3 + 2]], (k - 8) * .14 * e); L.push([lerp(A[0], B[0], e), lerp(A[1], B[1], e), h, q]); }
      const rr = lerp(Rk(k - 1), r0, smooth(p1 * 2)); for (const b of L) shadow(g, b[0] + rr * (.35 + 1.1 * b[2]), b[1] + rr * (.45 + 1.5 * b[2]), rr * (1.35 + .5 * b[2]), .5 - .18 * b[2]); for (const b of L) ball(g, b[0], b[1] - rr * .5 * b[2], rr * (1 + .3 * b[2]), b[3]);
    } else {
      const settle = k === K ? smooth((t - t0 - .3) / .45) : 0; if (settle < 1) {
        sp.clear(); const rr = lerp(Rk(k - 1), r0, smooth(p1 * 2)), cc = cols[k], cp = cols[k - 1], [, PC] = grid(k - 1), m0 = clamp((k - 1 - 8) * .17), m1 = clamp((k - 8) * .17), m = lerp(m0, k === K ? 1 : m1, e), X = new Float32Array(n * 2);
        for (let i = 0, r = 0; r < R; r++) for (let c = 0; c < C; c++, i++) { const pr = k & 1 ? r >> 1 : r, pc = k & 1 ? c : c >> 1, A = pos(k - 1, pr, pc), B = pos(k, r, c); X[i * 2] = lerp(A[0], B[0], e) - RX + 40; X[i * 2 + 1] = lerp(A[1], B[1], e) - RY + 40; if (k < 14) sp.dark(X[i * 2] + rr * .8, X[i * 2 + 1] + rr, rr, 105); }
        for (let i = 0, r = 0; r < R; r++) for (let c = 0; c < C; c++, i++) { const pr = k & 1 ? r >> 1 : r, pc = k & 1 ? c : c >> 1, q = colour(k, r, c), j = (pr * PC + pc) * 3, l = i * 3, h = hop * hash(k, r, c, 9); sp.put(X[i * 2], X[i * 2 + 1] - h * rr * 1.6, rr * (1 + .35 * h), lerp(q[0], lerp(cp[j], cc[l], e), m), lerp(q[1], lerp(cp[j + 1], cc[l + 1], e), m), lerp(q[2], lerp(cp[j + 2], cc[l + 2], e), m)); }
        blit(g, sp.flush(), RX - 40, RY - 40);
      }
      if (settle > 0) { g.globalAlpha = settle; soft(g, 'rgba(0,0,0,.5)', 14, 0, 5); g.drawImage(fin, RX, RY, RW, RH); soft(g, 'transparent', 0); g.globalAlpha = 1; }
    }
    const end = t > Tm[K] + .3; text(g, end ? o.end : o.top, 360, 64, 38, BOLD, '#fff', 600); const pop = 1 + .22 * Math.exp(-9 * Math.max(0, t - Math.max(t0, 0))) * (k ? 1 : 0); text(g, `${n.toLocaleString('en-US')} ${n > 1 ? 'balls' : 'ball'}`, 360, 112, 28 * pop, BOLD, acc);
    text(g, o.mark, 360, 1214, 26, BOLD, 'rgba(255,255,255,.4)', 500, { shadow: 0 });
  };
}
function drawTray() {
  const c = layer(W, H), g = c.getContext('2d'), rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  let q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#5a3a2a'); q.addColorStop(.5, '#3b251b'); q.addColorStop(1, '#25160f'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) { const y = hash(i, 1, 1) * H, a = hash(i, 2, 1); g.strokeStyle = a > .5 ? `rgba(20,8,3,${.05 + .16 * hash(i, 3, 1)})` : `rgba(210,150,105,${.02 + .06 * hash(i, 3, 1)})`; g.lineWidth = .6 + 2 * hash(i, 4, 1); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(240, y + 22 * Math.sin(y / 90), 480, y - 18 * Math.sin(y / 140), W, y + 10 * Math.sin(y / 60)); g.stroke(); }
  for (const y of [318, 704, 1090]) { g.fillStyle = 'rgba(10,4,2,.7)'; g.fillRect(0, y, W, 4); g.fillStyle = 'rgba(255,200,150,.09)'; g.fillRect(0, y + 4, W, 2); }
  g.save(); soft(g, 'rgba(0,0,0,.75)', 50, 14, 26); g.fillStyle = '#777'; rr(58, 148, 604, 1006, 46); g.fill(); g.restore();
  q = g.createLinearGradient(58, 148, 662, 1154); [[0, '#fbf3ea'], [.18, '#a7a3a2'], [.4, '#dcdad9'], [.62, '#8b898b'], [.85, '#d5d3d4'], [1, '#77757a']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; rr(58, 148, 604, 1006, 46); g.fill();
  q = g.createLinearGradient(0, 160, 0, 1142); [[0, '#4d4a4c'], [.06, '#8f8c8d'], [.94, '#a9a6a8'], [1, '#efecec']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; rr(70, 160, 580, 982, 38); g.fill();
  g.save(); rr(96, 188, 528, 926, 22); g.clip(); q = g.createLinearGradient(96, 188, 624, 1114); [[0, '#d2bfae'], [.2, '#a7a09c'], [.55, '#9b989a'], [1, '#c0bec2']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(96, 188, 528, 926);
  for (let y = 188; y < 1114; y += 1) { const a = hash(y, 5, 5); g.fillStyle = a > .5 ? `rgba(255,255,255,${.09 * hash(y, 6, 5)})` : `rgba(30,25,30,${.1 * hash(y, 6, 5)})`; g.fillRect(96 - 200 * hash(y, 7, 5), y, 528 + 200, 1); const x = 96 + 528 * hash(y, 8, 5); g.fillStyle = `rgba(255,255,255,${.12 * hash(y, 9, 5)})`; g.fillRect(x, y, 180, 1); }
  q = g.createRadialGradient(190, 270, 10, 190, 270, 420); q.addColorStop(0, 'rgba(255,214,170,.42)'); q.addColorStop(1, 'rgba(255,214,170,0)'); g.fillStyle = q; g.fillRect(96, 188, 528, 926); g.restore();
  g.lineWidth = 3; g.strokeStyle = 'rgba(40,36,40,.55)'; rr(96, 188, 528, 926, 22); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; rr(60, 150, 600, 1002, 44); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.3)'; rr(99, 191, 522, 920, 20); g.stroke();
  q = g.createLinearGradient(0, 0, 0, 160); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 160); return c;
}

// The glossy slab that board and popcorn share. Returns the corners of its top
function slab(g, cm, P) {
  const S = 1, q = [[-S, -S], [S, -S], [S, S], [-S, S]].map(p => P(p[0] * 1.02, p[1] * 1.02, 0)), th = .055, u = [[-S, -S], [S, -S], [S, S], [-S, S]].map(p => P(p[0] * 1.02, p[1] * 1.02, -th));
    const poly = (a, f) => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); };
    g.save(); soft(g, 'rgba(0,0,0,.6)', 46, 0, 22); poly(u, '#0c0b10'); g.restore();
    poly([q[0], q[1], u[1], u[0]], '#1b1820'); if (cm.sy > 0) poly([q[1], q[2], u[2], u[1]], '#131118'); else poly([q[0], q[3], u[3], u[0]], '#131118');
    let l = g.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]); l.addColorStop(0, '#5b5764'); l.addColorStop(.2, '#26232d'); l.addColorStop(.6, '#17151c'); l.addColorStop(1, '#2d2a35'); poly(q, l);
    g.lineJoin = 'round'; g.lineWidth = 3; l = g.createLinearGradient(q[0][0], 0, q[1][0], 0); l.addColorStop(0, '#fff1d6'); l.addColorStop(.5, '#c79a63'); l.addColorStop(1, '#f6dcb4'); g.strokeStyle = l; g.stroke();
  return q;
}
const proj = (c, x, y, z) => { const xr = x * c.cy - y * c.sy, yr = x * c.sy + y * c.cy, d = c.D + yr * c.cp - z * c.sp, s = c.f / d; return [360 + xr * s, 770 - (yr * c.sp + z * c.cp) * s, s]; };
const cell = (k, r, c) => { const [R, C] = grid(k), m = .94; return [((c + .5) / C * 2 - 1) * m, (1 - (r + .5) / R * 2) * m]; };
function studio(bgc) { const c = layer(W, H);  const g = c.getContext('2d'); let l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, css(mix(bgc, [0, 0, 0], .5))); l.addColorStop(.38, css(bgc)); l.addColorStop(.7, css(mix(bgc, [255, 255, 255], .1))); l.addColorStop(1, css(mix(bgc, [0, 0, 0], .22))); g.fillStyle = l; g.fillRect(0, 0, W, H);
    l = g.createRadialGradient(300, 520, 40, 360, 600, 760); l.addColorStop(0, 'rgba(255,255,255,.16)'); l.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = l; g.fillRect(0, 0, W, H); return c; }

// ---------- 3. Board doubling (3D, loops) ----------
function board(o, film) {
  const { K, HOLD, BACK } = BOARD, { Tm, hops, TL } = film, S = 1, hold = TL + HOLD, bgc = hex(o.bg), Rk = k => Math.max(.0125, Math.min(.165 * Math.pow(.835, k), .82 / grid(k)[0]));
  const im = crop(o.img, 512, 512, o.focus, o.zoom), A = []; for (let k = 0; k <= K; k++) A.push(averages(im, ...grid(k)));
  const sp = new Splat(W, 760), back0 = studio(bgc);
  const cam = t => { const p = lerp(.6, .92, smooth((t - TL * .72) / (TL * .28 + .6))), y = .1 * Math.sin(t / TL * 4.6) + .05 * clamp(t / TL), D = 6.4, f = lerp(1840, 1690, smooth((t - TL * .72) / (TL * .3))); return { sp: Math.sin(p), cp: Math.cos(p), sy: Math.sin(y), cy: Math.cos(y), D, f }; };
  const scene = (g, t) => {
    blit(g, back0, 0, 0); const cm = cam(t), P = (x, y, z) => proj(cm, x, y, z), q = slab(g, cm, P);
    let k = 0; while (k < K && t >= Tm[k + 1]) k++; const [R, C] = grid(k), t0 = Math.max(0, Tm[k]), t1 = k < K ? Tm[k + 1] : t0 + 1.2, p = clamp((t - t0) / (t1 - t0)), r1 = Rk(k), r0 = k ? Rk(k - 1) : r1, rr = lerp(r0, r1, smooth((k ? p * hops[k] : p) * 2.2)), hmax = .62 * Math.pow(.955, k) * (k === K ? .55 : 1), b = hops[k], bi = Math.min(b - 1, p * b | 0), hp = p * b - bi, p1 = clamp(p * b), e = k === K ? outCubic(p) : outCubic(p1 * 1.15);
    const zc = k ? 4 * hp * (1 - hp) * hmax * (bi ? .55 : 1) : (1 - p * p) * .62, sq = hp < .08 && k ? 1 - .28 * (1 - hp / .08) : hp > .93 && k < K ? 1 - .25 * (hp - .93) / .07 : 1; // squash on impact
    const cc = A[k], cp = A[Math.max(0, k - 1)], PC = grid(Math.max(0, k - 1))[1], big = k < 9, L = big ? [] : null; if (!big) sp.clear();
    if (!big) for (let r = 0; r < R; r += 1) for (let c = 0; c < C; c++) { const b = cell(k, r, c), a = P(b[0] + .02, b[1] - .02, 0); sp.dark(a[0], a[1] - 380, Math.max(1, rr * a[2] * .8), 70 * (1 - zc)); }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const pr = k & 1 ? r >> 1 : r, pc = k & 1 ? c : c >> 1, a = k ? cell(k - 1, pr, pc) : [0, 0], b = k ? cell(k, r, c) : [0, 0], x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e), i = (r * C + c) * 3, j = (pr * PC + pc) * 3, w = smooth(p1 * 2.5), z = zc * (1 + (big ? .1 * hash(k, r, c, 4) : 0)) + rr, s = P(x, y, z), q0 = lerp(cp[j], cc[i], w), q1 = lerp(cp[j + 1], cc[i + 1], w), q2 = lerp(cp[j + 2], cc[i + 2], w);
      if (big) L.push([s, P(x, y, 0), P(x, y, -z), [q0, q1, q2]]); else sp.put(s[0], s[1] - 380, rr * s[2], q0, q1, q2);
    }
    if (big) {
      g.save(); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.clip(); for (const b of L) { shadow(g, b[1][0], b[1][1], rr * b[1][2] * (1.3 + zc), .75 - .5 * Math.min(1, zc), .7); g.globalAlpha = .2; ball(g, b[2][0], b[2][1], rr * b[2][2], b[3]); g.globalAlpha = 1; } g.restore();
      for (const b of L) ball(g, b[0][0], b[0][1] + rr * b[0][2] * (1 - sq), rr * b[0][2] * (2 - sq), b[3], rr * b[0][2] * sq);
    } else blit(g, sp.flush(), 0, 380);
    return k;
  };
  return (g, t) => {
    const rw = t > hold, u = clamp((t - hold) / BACK), tt = rw ? lerp(TL + .9, .02, u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2) : t, k = scene(g, tt), n = 1 << k;
    if (!rw && t > TL + .45) { const a = smooth((t - TL - .45) / .3), w = halves(o.end); text(g, w[0], 360, 190, 46, BIG, '#fff', 620, { a }); text(g, w[1], 360, 250, 46, BIG, '#fff', 620, { a }); }
    else text(g, n.toLocaleString('en-US'), 360, 214, (k < 7 ? 116 : 100) * (1 + .12 * Math.exp(-10 * Math.max(0, tt - Math.max(0, Tm[k])))), BIG, '#fff', 600);
    if (!rw) { const a = Math.min(smooth((t - .3) / .4), 1 - smooth((t - TL * .32) / .5)); if (a > 0) text(g, o.top, 360, 336, 40, BIG, '#fff', 600, { a }); }
    text(g, o.mark, 360, 1190, 24, BOLD, 'rgba(255,255,255,.42)', 500, { shadow: 0 });
  };
}

// ---------- 4. Gear crusher (loops) ----------
function gear(o, film, bin) {
  const { ZR, ZP, PR, PP, CAP, COUNT, LAP } = GEAR, { T, B, counts, offs, pops, dur } = film, CX = 360, CY = 610, pal = o.balls.map(hex), th = orbit;
  const at = f => { const a = bin.subarray(offs[f] * 4, (offs[f] + counts[f]) * 4), v = new Float32Array(a.length); for (let i = 0; i < a.length; i += 4) { v[i] = a[i] / 64; v[i + 1] = a[i + 1] / 64; v[i + 2] = a[i + 2] / 256; v[i + 3] = a[i + 3]; } return v; };
  const last = at(counts.length - 1), [ringC, gearC] = drawGears(ZR, ZP, PR, PP, pal);
  const dots = pal.map(c => { const d = canvas(40, 40); const q = d.getContext('2d'); q.fillStyle = css(mix(c, [255, 255, 255], .12)); q.beginPath(); q.arc(20, 20, 19, 0, TAU); q.fill(); q.globalAlpha = .5; q.drawImage(glossSprite(), 1, 1, 38, 38); return d; }), glow = pal.map(c => { const d = canvas(64, 64), g = d.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, css(c, .75)); q.addColorStop(.35, css(c, .22)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return d; });
  const puffs = [pal[0], pal[1], pal[2], pal[4], pal[3]].map((c, i) => puff(c, i + o.seed));
  function hot(g, t, h) { g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); const c = pal[4]; g.lineWidth = 33; g.strokeStyle = css(c, .5 * h); g.beginPath(); g.arc(0, 0, 318, 0, TAU); g.stroke(); g.lineCap = 'round'; for (let k = 0; k < 22; k++) { if (hash(k, 2, 8) > h * 1.15) continue; const a = (k + .6 * hash(k, 1, 8)) / 22 * TAU; for (const [w, s] of [[9, css(c, .5)], [3, css(pal[0], .95)]]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); for (let j = 0; j < 4; j++) { const r = 303 + j * 10, b = a + (hash(k, j, 9) - .5) * .022; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.stroke(); } } }
  return (g, t) => {
    g.fillStyle = '#030206'; g.fillRect(0, 0, W, H); const e = t - B, post = e >= 0, endT = dur, ex = post ? outCubic(e / 1.5) * (1 - smooth((t - (endT - .6)) / .55)) : 0, f = Math.min(counts.length - 1, t * FPS | 0), heat = clamp((counts[f] / CAP - .45) / .55), sh = post ? 26 * Math.exp(-3 * e) : t > T ? 2.5 * (t - T) : 0;
    g.save(); g.translate(CX + sh * Math.sin(t * 97), CY + sh * Math.cos(t * 83)); const looped = post && t > endT - .14, tt = looped ? 0 : Math.min(t, B);
    if (!post || looped) {
      const a = at(looped ? 0 : f), n = a.length / 4;
      if (n < 700) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - n / 800; for (let i = 0; i < n; i++) { const r = a[i * 4 + 2] * 4; g.drawImage(glow[a[i * 4 + 3]], a[i * 4] - r, a[i * 4 + 1] - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < n; i++) { const r = a[i * 4 + 2]; g.drawImage(dots[a[i * 4 + 3]], a[i * 4] - r, a[i * 4 + 1] - r, r * 2, r * 2); }
      blit(g, ringC, -340, -340); if (heat > 0 && !looped) hot(g, t, heat); const [gx, gy] = centre(tt); g.save(); g.translate(gx, gy); g.rotate(-th(tt) * (ZR - ZP) / ZP + 0); blit(g, gearC, -130, -130); g.restore();
      if (!looped) { let lo = pops.length; while (lo > 0 && pops[lo - 1][0] > t - .4) lo--; let c = 0; for (let i = lo; i < pops.length && pops[i][0] <= t; i++) { if (++c > 60) break; const p = pops[i], u = (t - p[0]) / .4; g.strokeStyle = css(pal[p[3]], (1 - u) * .8); g.lineWidth = 2; g.beginPath(); g.arc(p[1], p[2], 5 + 15 * outCubic(u), 0, TAU); g.stroke(); } }
    } else {
      // fireball, then balls and ring pieces along straight lines; the same curve runs backward to close the loop
      g.globalCompositeOperation = 'lighter'; const life = Math.exp(-1.15 * e) + (t > endT - .6 ? .9 * smooth((t - endT + .6) / .4) : 0);
      for (let i = 0; i < 46; i++) { const a = hash(i, 1, 4) * TAU, d = Math.sqrt(hash(i, 2, 4)) * 620 * ex, s = (150 + 330 * hash(i, 3, 4)) * (.25 + ex); g.globalAlpha = clamp(life * (.75 + .4 * hash(i, 4, 4))); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d * 1.2); g.rotate(a + e * (hash(i, 5, 4) - .5)); g.drawImage(puffs[i % 5], -s, -s, s * 2, s * 2); g.restore(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (let k = 0; k < 24; k++) { const a = (k + .5) / 24 * TAU, d = ex * (420 + 420 * hash(k, 6, 4)); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(ex * 5 * (hash(k, 7, 4) - .5) * .4); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 345, k / 24 * TAU, (k + 1) / 24 * TAU); g.clip(); g.globalAlpha = .9; blit(g, ringC, -340, -340); g.restore(); }
      { const [gx, gy] = centre(B), v = 1 + 2.1 * ex, k = 1 - smooth((t - endT + .3) / .2); if (k > 0) { g.save(); g.translate(gx * v, gy * v); g.rotate(ex * 4); g.scale(k, k); blit(g, gearC, -130, -130); g.restore(); } }
      const n = last.length / 4, back = clamp((t - endT + .6) / .5); g.globalAlpha = 1; for (let i = 0; i < n; i++) { const x = last[i * 4], y = last[i * 4 + 1], a = Math.atan2(y, x) + (hash(i, 1, 6) - .5) * .5, v = 180 + 900 * hash(i, 2, 6) ** 1.6, r = last[i * 4 + 2] * (1 + 1.3 * ex * hash(i, 3, 6)), d = v * ex, s = 1 - back * .97; g.drawImage(dots[last[i * 4 + 3]], x * s + Math.cos(a) * d - r, y * s + Math.sin(a) * d + 60 * ex * e - r, r * 2, r * 2); }
      if (e < .5) { g.fillStyle = `rgba(255,255,255,${.95 * (1 - e / .5) ** 2})`; g.fillRect(-W, -H, W * 2, H * 2); }
      const q = clamp(e / .7); if (q < 1) { g.strokeStyle = css(pal[0], 1 - q); g.lineWidth = 26 * (1 - q); g.beginPath(); g.arc(0, 0, 60 + 760 * outCubic(q), 0, TAU); g.stroke(); }
    } g.restore();
    if (t > T && !post) { const i = Math.min(2, (t - T) / .8 | 0), u = (t - T - i * .8) / .8; text(g, String(3 - i), CX, CY + 4, 300 * (1.35 - .35 * outCubic(u * 3)), BIG, '#fff', 500, { a: 1 - smooth((u - .7) / .3) * .8 }); }
    if (post) { const a = smooth((e - .7) / .35) * (1 - smooth((t - endT + .75) / .15)); if (a > 0) { const w = halves(o.end); g.fillStyle = `rgba(3,2,6,${.42 * a})`; g.fillRect(0, CY - 130, W, 260); text(g, w[0], CX, CY - 46, 66, BIG, '#fff', 620, { a }); text(g, w[1], CX, CY + 46, 66, BIG, o.accent, 620, { a }); } }
    text(g, o.top, CX, 150, 40, BIG, '#fff', 600, { a: 1 - (post ? smooth(e / .2) * (1 - smooth((t - endT + .14) / .1)) : 0) }); text(g, o.mark, CX, 1050, 26, BOLD, 'rgba(255,255,255,.4)', 500, { shadow: 0 });
  };
}
function puff(c, seed) { // soft fire puff from summed value noise
  const n = 128, o = canvas(n, n), g = o.getContext('2d'), im = g.createImageData(n, n), v = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), w = smooth(y - Y), h = (a, b) => hash(a, b, s, seed); return lerp(lerp(h(X, Y), h(X + 1, Y), u), lerp(h(X, Y + 1), h(X + 1, Y + 1), u), w); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 64, y - 64) / 64; let q = v(x / 26, y / 26, 1) * .55 + v(x / 12, y / 12, 2) * .3 + v(x / 6, y / 6, 3) * .15; q = clamp((q - .25 - d * .32) * 2.4) * clamp((1 - d) * 3); const i = (y * n + x) * 4; im.data[i] = lerp(c[0] * .7, 255, q ** 3 * .5); im.data[i + 1] = lerp(c[1] * .7, 255, q ** 3 * .5); im.data[i + 2] = lerp(c[2] * .7, 255, q ** 3 * .5); im.data[i + 3] = q * 200; }
  g.putImageData(im, 0, 0); return o;
}
function drawGears(ZR, ZP, PR, PP, pal) {
  const teeth = (g, z, r, add, w) => { for (let i = 0; i < z; i++) { const a = i / z * TAU, p = TAU / z; for (const [q, d] of [[-.29, 0], [-.15, add], [.15, add], [.29, 0]]) { const b = a + q * p * w, R = r + d; g.lineTo(Math.cos(b) * R, Math.sin(b) * R); } } };
  const A = layer(680, 680); let g = A.getContext('2d'); g.translate(340, 340); let q = g.createLinearGradient(-240, -300, 240, 300); [[0, '#c3c9d6'], [.3, '#6d7485'], [.6, '#474c5b'], [1, '#8b92a4']].forEach(s => q.addColorStop(...s));
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, 333, 0, TAU); g.closePath(); g.moveTo(PR + 11, 0); teeth(g, ZR, PR + 11, -19, 1); g.closePath(); g.fill('evenodd'); g.lineWidth = 1.5; g.strokeStyle = 'rgba(235,240,255,.55)'; g.stroke();
  g.lineWidth = 2; g.strokeStyle = 'rgba(20,22,30,.55)'; g.beginPath(); g.arc(0, 0, 309, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(0, 0, 330, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, x = Math.cos(a) * 320, y = Math.sin(a) * 320; g.fillStyle = '#191b26'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 1.4, y - 1.6, 1.5, 0, TAU); g.fill(); }
  const B = layer(260, 260); g = B.getContext('2d'); g.translate(130, 130); g.rotate(Math.PI / ZP); q = g.createLinearGradient(-90, -90, 90, 90); const b = pal[3]; q.addColorStop(0, css(mix(b, [255, 255, 255], .3))); q.addColorStop(.5, css(mix(b, [20, 10, 30], .4))); q.addColorStop(1, css(mix(b, [10, 5, 20], .66))); g.fillStyle = q;
  g.beginPath(); teeth(g, ZP, PP - 11, 19, 1); g.closePath(); g.moveTo(74, 0); g.arc(0, 0, 74, 0, TAU, true); g.fill('evenodd'); g.lineWidth = 1.5; g.strokeStyle = css(mix(b, [255, 255, 255], .5), .6); g.stroke(); g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.save(); g.rotate(a); g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(46, 26, 80, 10); g.lineWidth = 17; g.strokeStyle = css(mix(b, [15, 8, 25], .55)); g.stroke(); g.lineWidth = 9; g.strokeStyle = css(mix(b, [40, 25, 55], .25)); g.stroke(); g.restore(); }
  for (const [r, c] of [[25, '#2c2e3b'], [20, '#aab0c0'], [13, '#3a3d4d'], [7, css(pal[1])]]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); } return [A, B];
}

// ---------- 5. Knife slicer ----------
function slice(o, film) {
  const { cuts, OUT, ANS } = film, N = cuts.length, Y0 = 318, Y1 = 794, S0 = 465, S1 = 514, TX = 1024, HB = 230, bgc = hex(o.bg), acc = o.accent, ROWS = Math.round((Y1 - Y0) * Q);
  const im = crop(o.img, TX, TX, o.focus, o.zoom), tex = canvas(TX, TX), tg = tex.getContext('2d'), plate = drawBench(bgc, Y0, Y1), [knife, shade] = drawKnife(o.mark), over = layer(W, H), lg = over.getContext('2d'), sat = new Float64Array(513 * 513 * 3); let done = -1;
  { const sm = canvas(512, 512), a = sm.getContext('2d', { willReadFrequently: true }); a.imageSmoothingQuality = 'high'; a.drawImage(im, 0, 0, 512, 512); const d = a.getImageData(0, 0, 512, 512).data;
    for (let y = 0; y < 512; y++) { const r = [0, 0, 0]; for (let x = 0; x < 512; x++) for (let j = 0; j < 3; j++) { r[j] += d[(y * 512 + x) * 4 + j]; sat[((y + 1) * 513 + x + 1) * 3 + j] = sat[(y * 513 + x + 1) * 3 + j] + r[j]; } } }
  // the slab lies on a tilted plane: width changes with depth, height follows it
  const sw = v => 1 / lerp(1 / S0, 1 / S1, v), py = v => Y0 + (Y1 - Y0) * (sw(v) - S0) / (S1 - S0), px = (u, v) => 360 + (u - .5) * sw(v);
  const avg = (x0, y0, x1, y1) => { const M = 513, a = Math.round(x0 * 512), b = Math.max(a + 1, Math.round(x1 * 512)), c = Math.round(y0 * 512), d = Math.max(c + 1, Math.round(y1 * 512)), n = (b - a) * (d - c), g = j => (sat[(d * M + b) * 3 + j] - sat[(c * M + b) * 3 + j] - sat[(d * M + a) * 3 + j] + sat[(c * M + a) * 3 + j]) / n; return [g(0), g(1), g(2)]; };
  const cell = (x0, y0, x1, y1) => { const X = x0 * TX, Y = y0 * TX, w = (x1 - x0) * TX, h = (y1 - y0) * TX, m = Math.min(w, h), e = clamp(m * .03, 1.5, 6); tg.fillStyle = css(avg(x0, y0, x1, y1)); tg.fillRect(X, Y, w, h); tg.fillStyle = `rgba(255,255,255,${m < 20 ? .1 : .2})`; tg.fillRect(X, Y, w, e); tg.fillRect(X, Y, e, h); tg.fillStyle = `rgba(12,4,0,${m < 20 ? .34 : .62})`; tg.fillRect(X + w - e, Y, e, h); tg.fillRect(X, Y + h - e, w, e); };
  const apply = n => { if (n < done || done < 0) { cell(0, 0, 1, 1); done = 0; } for (; done < n; done++) { const c = cuts[done], a = 1 << c.k, b = c.v ? a : a * 2, p = [c.i / a, c.at, (c.i + 1) / a]; for (let h = 0; h < 2; h++) for (let j = 0; j < b; j++) c.v ? cell(p[h], j / b, p[h + 1], (j + 1) / b) : cell(j / b, p[h], (j + 1) / b, p[h + 1]); } };
  const rest = c => c.v ? { x: px(c.at, 1) + (px(c.at, 1) - px(c.at, 0)) * .03, y: Y1 + 14, a: Math.atan2(Y0 - Y1, px(c.at, 0) - px(c.at, 1)), w: .5 } : { x: px(0, c.at) - 12, y: py(c.at), a: 0, w: 1 };
  const pose = t => { // where the blade is, how far it is lifted, at any instant
    if (t >= OUT) { const r = rest(cuts[N - 1]), u = (t - OUT) / .3; return { x: r.x + 900 * u * u, y: r.y - 700 * u * u, a: -1.5 * u, w: 1, z: 60 + 200 * u }; }
    let lo = 0, hi = N; while (lo < hi) { const m = lo + hi >> 1; cuts[m].t <= t ? lo = m + 1 : hi = m; } if (!lo) { const r = rest(cuts[0]); return { ...r, z: 46 * Math.pow(1 - clamp(t / cuts[0].t), .6) }; } if (lo === N) return { ...rest(cuts[N - 1]), z: 0 };
    const A = cuts[lo - 1], B = cuts[lo], g = B.t - A.t, p = clamp((t - A.t) / g), m = smooth(clamp((p - .1) / .62)), a = rest(A), b = rest(B), z = 62 * clamp(g / .4, .06, 1) * Math.pow(Math.sin(Math.PI * Math.pow(p, .72)), .8); return { x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m), a: lerp(a.a, b.a, m), w: lerp(a.w, b.w, m), z }; };
  const put = (g, s, P, dx, dy) => { g.save(); g.translate(P.x + dx, P.y - P.z * .7 + dy); g.rotate(P.a); g.scale(1, P.w); blit(g, s, -HB - 40, -112); g.restore(); };
  return (g, t) => {
    let n = 0; while (n < N && cuts[n].t <= t) n++; apply(n); blit(g, plate, 0, 0); const rv = smooth((t - ANS) / .16);
    for (let r = 0; r < ROWS; r++) { const y = Y0 + r / Q, s = S0 + (S1 - S0) * (r + .5) / ROWS, v = (1 / s - 1 / S0) / (1 / S1 - 1 / S0), dv = 1 / ROWS; if (rv < 1) g.drawImage(tex, 0, Math.min(v, 1 - dv) * TX, TX, dv * TX, 360 - s / 2, y, s, 1 / Q + .02); if (rv > 0) { g.globalAlpha = rv; g.drawImage(im, 0, Math.min(v, 1 - dv) * 1024, 1024, dv * 1024, 360 - s / 2, y, s, 1 / Q + .02); g.globalAlpha = 1; } }
    g.drawImage(rv < 1 ? tex : im, 0, TX - 8, TX, 4, 360 - S1 / 2, Y1, S1, 30); let l = g.createLinearGradient(0, Y1, 0, Y1 + 30); l.addColorStop(0, 'rgba(15,6,2,.42)'); l.addColorStop(1, 'rgba(15,6,2,.8)'); g.fillStyle = l; g.fillRect(360 - S1 / 2, Y1, S1, 30); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(360 - S1 / 2, Y1, S1, 1.5);
    if (n && t < OUT) { const c = cuts[n - 1], u = (t - c.t) / .14, sm = 1 - clamp(n / 60) * .8; if (u < 1) { g.strokeStyle = `rgba(255,255,255,${.8 * (1 - u) * sm})`; g.lineWidth = 3; g.beginPath(); c.v ? (g.moveTo(px(c.at, 0), Y0), g.lineTo(px(c.at, 1), Y1)) : (g.moveTo(px(0, c.at), py(c.at)), g.lineTo(px(1, c.at), py(c.at))); g.stroke(); } }
    for (let i = Math.max(0, n - 6); i < n; i++) { const c = cuts[i], e = t - c.t; if (e > .4 || i > 90) continue; for (let k = 0; k < 9; k++) { const f = hash(i, k, 21), v = c.v ? f : c.at, u = c.v ? c.at : f, vx = (hash(i, k, 22) - .5) * 190, vy = -70 - 130 * hash(i, k, 23), q = avg(clamp(u - .02), clamp(v - .02), clamp(u + .02, .03), clamp(v + .02, .03)); g.globalAlpha = 1 - e / .4; g.fillStyle = css(mix(q, [255, 255, 255], .25)); const s = 3 + 5 * hash(i, k, 24); g.fillRect(px(u, v) + vx * e, py(v) + vy * e + 480 * e * e, s, s); } g.globalAlpha = 1; }
    if (t < OUT + .5) { const P = pose(t), Q = pose(Math.max(0, t - 1 / 60)), fast = Math.hypot(P.x - Q.x, P.y - Q.y) + Math.abs(P.a - Q.a) * 420, m = fast > 9 ? 7 : 1; g.globalAlpha = .42; put(g, shade, P, 22 + P.z * .5, 26 + P.z * 1.1); g.globalAlpha = 1; if (m === 1) put(g, knife, P, 0, 0); else { lg.clearRect(0, 0, W, H); lg.globalCompositeOperation = 'lighter'; lg.globalAlpha = 1 / m; for (let i = 0; i < m; i++) put(lg, knife, pose(Math.max(0, t - i / m / 45)), 0, 0); blit(g, over, 0, 0); } }
    const [cv, ch] = [0, 0].map((_, j) => { let a = 1; for (let i = 0; i < n; i++) if (cuts[i].v === (j ? 0 : 1)) a++; return a; }), pop = 1 + .14 * (n && n < 40 ? Math.exp(-14 * (t - cuts[n - 1].t)) : 0), big = (s, x, y, z, f, mx, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${z}px ${BOLD}`; const w = g.measureText(s).width; if (w > mx) g.font = `${z * mx / w}px ${BOLD}`; g.lineJoin = 'round'; g.lineWidth = z * .2; g.strokeStyle = '#1c0f08'; g.strokeText(s, 0, z * .04); g.fillStyle = f; g.fillText(s, 0, 0); g.restore(); };
    const w = halves(o.top), ta = 1 - smooth((t - ANS) / .18); if (ta > 0) { if (o.top.length > 14 && o.top.includes(' ')) { big(w[0], 360, 142, 52, '#fff', 560, ta); big(w[1], 360, 212, 52, '#fff', 560, ta); } else big(o.top, 360, 178, 60, '#fff', 560, ta); }
    if (t > ANS) { const e = t - ANS, s = 1 + .7 * Math.exp(-11 * e) * Math.cos(22 * e); g.save(); g.translate(360, 180); g.rotate(-.07 + .05 * Math.exp(-7 * e) * Math.sin(20 * e)); g.scale(s, s); big(o.end, 0, 0, 92, acc, 540, clamp(e / .06)); g.restore(); for (let k = 0; k < 90; k++) { const a = hash(k, 1, 31) * TAU, v = 260 + 620 * hash(k, 2, 31), x = 360 + Math.cos(a) * v * (1 - Math.exp(-2.4 * e)) * .8, y = 520 + Math.sin(a) * v * (1 - Math.exp(-2.4 * e)) * .8 + 330 * e * e; g.save(); g.globalAlpha = clamp(1.9 - e); g.translate(x, y); g.rotate(e * 9 * (hash(k, 3, 31) - .5)); g.fillStyle = [acc, '#fff', '#ff6b5e', '#45d0c0'][k % 4]; g.fillRect(-6, -4, 12, 8 * Math.abs(Math.cos(e * 7 + k))); g.restore(); } }
    big(`${n} ${n === 1 ? 'CUT' : 'CUTS'}`, 360, 858, 24, '#fff', 400); big(`${(cv * ch).toLocaleString('en-US')} ${n ? 'PIXELS' : 'PIXEL'}`, 360, 902, 44 * pop, '#fff', 520);
  };
}
function drawBench(bg, Y0, Y1) {
  const c = layer(W, H), g = c.getContext('2d'); g.fillStyle = css(mix(bg, [0, 0, 0], .25)); g.fillRect(0, 0, W, H); // tiled worktop
  for (let y = 0; y < 12; y++) for (let x = -1; x < 7; x++) { const X = x * 128 + (y % 2) * 64, Y = y * 128 - 60, q = g.createLinearGradient(X, Y, X + 100, Y + 120), n = .12 * hash(x + 3, y, 41); q.addColorStop(0, css(mix(bg, [255, 255, 255], .2 + n))); q.addColorStop(1, css(mix(bg, [0, 0, 0], .06 + n))); g.fillStyle = q; g.beginPath(); g.roundRect(X + 3, Y + 3, 122, 122, 9); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke(); }
  g.save(); soft(g, 'rgba(0,0,0,.6)', 44, 0, 22); g.fillStyle = '#8a5a2c'; g.beginPath(); g.roundRect(16, 74, 688, 912, 40); g.fill(); g.restore(); g.fillStyle = '#a9713a'; g.beginPath(); g.roundRect(16, 60, 688, 900, 40); g.fill(); g.save(); g.clip(); // bamboo board
  for (let i = 0; i < 15; i++) { const x = 16 + i * 46, h = hash(i, 1, 42); g.fillStyle = css(mix([226, 178, 112], [196, 142, 80], h)); g.fillRect(x, 60, 46, 900); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(120,70,25,${.05 + .1 * hash(i, k, 43)})`; g.fillRect(x + 46 * hash(i, k, 44), 60, 1 + 1.5 * hash(i, k, 45), 900); } g.fillStyle = 'rgba(90,48,14,.4)'; g.fillRect(x, 60, 1.6, 900); for (let k = 0; k < 2; k++) { const y = 60 + 900 * hash(i, k, 46); g.fillStyle = 'rgba(110,60,20,.3)'; g.fillRect(x, y, 46, 5); g.fillStyle = 'rgba(255,236,196,.3)'; g.fillRect(x, y + 5, 46, 2); } }
  let q = g.createRadialGradient(250, 260, 40, 360, 520, 640); q.addColorStop(0, 'rgba(255,244,214,.34)'); q.addColorStop(.6, 'rgba(120,60,10,.05)'); q.addColorStop(1, 'rgba(60,24,0,.45)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
  g.lineWidth = 7; g.strokeStyle = 'rgba(100,54,18,.5)'; g.beginPath(); g.roundRect(38, 82, 644, 856, 26); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,238,200,.5)'; g.beginPath(); g.roundRect(42, 87, 636, 848, 24); g.stroke(); g.beginPath(); g.roundRect(18, 62, 684, 896, 38); g.stroke();
  g.save(); soft(g, 'rgba(40,16,0,.75)', 30, 14, 18); g.fillStyle = '#3a1c0a'; g.beginPath(); g.moveTo(128, Y0); g.lineTo(592, Y0); g.lineTo(616, Y1 + 30); g.lineTo(104, Y1 + 30); g.fill(); g.restore(); return c;
}
function drawKnife(mark) { // cutting edge sits on y = 112, blade starts at x = 270
  const c = layer(880, 150), g = c.getContext('2d'), E = 112, X = 270; let q = g.createLinearGradient(0, 58, 0, 106); q.addColorStop(0, '#ff7a5c'); q.addColorStop(.35, '#d63d2e'); q.addColorStop(1, '#7c1712'); g.fillStyle = q; g.beginPath(); g.moveTo(X - 26, 58); g.lineTo(70, 56); g.quadraticCurveTo(38, 56, 38, 84); g.quadraticCurveTo(40, 112, 76, 104); g.quadraticCurveTo(150, 92, X - 26, 104); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(40,5,5,.6)'; g.stroke(); for (const x of [92, 156, 216]) { g.fillStyle = '#f2dcae'; g.beginPath(); g.arc(x, 78, 7, 0, TAU); g.fill(); g.fillStyle = 'rgba(80,40,0,.5)'; g.beginPath(); g.arc(x + 1.5, 79.5, 4, 0, TAU); g.fill(); }
  q = g.createLinearGradient(0, 46, 0, 114); q.addColorStop(0, '#fdf6e0'); q.addColorStop(.4, '#c3c9cf'); q.addColorStop(1, '#6e767e'); g.fillStyle = q; g.beginPath(); g.roundRect(X - 30, 48, 32, 64, 5); g.fill();
  const bl = () => { g.beginPath(); g.moveTo(X, 44); g.lineTo(X + 380, 44); g.quadraticCurveTo(X + 510, 48, X + 574, E - 6); g.quadraticCurveTo(X + 540, E, X + 470, E); g.lineTo(X, E); g.closePath(); }; bl(); q = g.createLinearGradient(0, 44, 0, E); [[0, '#8d97a1'], [.1, '#eef3f6'], [.5, '#cbd4da'], [.72, '#aab5bd'], [.76, '#f8fbfc'], [1, '#dfe7eb']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fill(); g.save(); g.clip(); for (const [x, w, a] of [[40, 70, .5], [210, 26, .4], [330, 90, .45]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(X + x + 40, 40); g.lineTo(X + x + w + 40, 40); g.lineTo(X + x + w, E); g.lineTo(X + x, E); g.fill(); } g.restore(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(50,60,70,.6)'; bl(); g.stroke();
  g.fillStyle = '#26303a'; g.textBaseline = 'middle'; g.font = `32px ${BOLD}`; const w = g.measureText(mark).width; if (w > 370) g.font = `${32 * 370 / w}px ${BOLD}`; g.fillText(mark, X + 18, 72);
  const f = layer(880, 150), z = f.getContext('2d'); soft(z, '#1a0800', 16, 2000); blit(z, c, -2000, 0); return [c, f];
}

// ---------- 6. Popcorn ----------
function kernelSprites() { // a golden drop with a pale tip, in twelve directions
  return Array.from({ length: 12 }, (_, i) => { const n = 180, c = canvas(n, n), g = c.getContext('2d'); g.translate(n / 2, n / 2); g.rotate(i / 12 * TAU); g.beginPath(); g.moveTo(84, 0); g.bezierCurveTo(58, 20, 40, 60, -14, 60); g.bezierCurveTo(-58, 60, -72, 30, -72, 0); g.bezierCurveTo(-72, -30, -58, -60, -14, -60); g.bezierCurveTo(40, -60, 58, -20, 84, 0); g.closePath();
    const h = i * 5 % 3, q = g.createLinearGradient(-72, 0, 84, 0); q.addColorStop(0, ['#f3a31d', '#eb9418', '#f7b22e'][h]); q.addColorStop(.62, ['#f6b035', '#efa02a', '#f9bf48'][h]); q.addColorStop(.86, '#fbe7b8'); q.addColorStop(1, '#fff6dc'); g.fillStyle = q; g.fill(); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0);
    let l = g.createRadialGradient(62, 54, 6, 88, 92, 100); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(.28, 'rgba(255,240,200,.08)'); l.addColorStop(.7, 'rgba(120,50,0,.16)'); l.addColorStop(1, 'rgba(70,25,0,.72)'); g.fillStyle = l; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.ellipse(64, 56, 13, 8, -.6, 0, TAU); g.fill(); return c; });
}
function popcorn(o, film) {
  const { K, WAVE, JUMP } = POPCORN, { Tm, hops, TL, W0, END } = film, back0 = studio(mix(hex(o.bg), [70, 12, 16], .55)), kern = kernelSprites(), sp = new Splat(W, 860), OFF = 300, pic = averages(crop(o.img, 512, 512, o.focus, o.zoom), ...grid(K)), GOLD = [[238, 158, 34], [226, 142, 26], [247, 178, 56]], Rk = k => Math.max(.0098, Math.min(.17 * Math.pow(.835, k), .84 / grid(k)[0]));
  const cam = t => { const u = smooth((t - TL * .9) / (W0 + WAVE - TL * .9)), p = lerp(.62, .98, u), y = .13 * Math.sin(t / TL * 4.2) * (1 - u) - .03 * u; return { sp: Math.sin(p), cp: Math.cos(p), sy: Math.sin(y), cy: Math.cos(y), D: 6.4, f: lerp(1840, 1700, u) }; };
  return (g, t) => {
    blit(g, back0, 0, 0); const cm = cam(t), P = (x, y, z) => proj(cm, x, y, z), q = slab(g, cm, P); let k = 0; while (k < K && t >= Tm[k + 1]) k++;
    const [R, C] = grid(k), t0 = Math.max(0, Tm[k]), t1 = k < K ? Tm[k + 1] : t0 + .7, p = clamp((t - t0) / (t1 - t0)), b = hops[k], bi = Math.min(b - 1, p * b | 0), hp = p * b - bi, p1 = clamp(p * b), e = outCubic(p1 * 1.15), r1 = Rk(k), rr = lerp(k ? Rk(k - 1) : r1, r1, smooth(p1 * 2.2)), z0 = k ? 4 * hp * (1 - hp) * .5 * Math.pow(.93, k) * (bi ? .5 : 1) : (1 - p * p) * .6, PC = grid(Math.max(0, k - 1))[1], big = k < 9, L = [];
    const at = (r, c) => { const B = k ? cell(k, r, c) : [0, 0], a = k ? cell(k - 1, k & 1 ? r >> 1 : r, k & 1 ? c : c >> 1) : B, j = k > 8 ? 0 : .16 / C * smooth(p1 * 2); return [lerp(a[0], B[0], e) + (hash(k, r, c, 62) - .5) * j, lerp(a[1], B[1], e) + (hash(k, r, c, 63) - .5) * j]; };
    if (big) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const [x, y] = at(r, c), z = z0 * (.8 + .4 * hash(k, r, c, 64)); L.push([P(x, y, z + rr * .8), P(x, y, 0), z, kern[hash(k, r, c, 65) * 12 | 0]]); }
      g.save(); g.beginPath(); q.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.clip(); for (const v of L) shadow(g, v[1][0] + rr * v[1][2] * .2, v[1][1], rr * v[1][2] * (1.35 + v[2]), .8 - .5 * Math.min(1, v[2]), .7); g.restore();
      for (const v of L) { const s = rr * v[0][2] * 1.22; g.drawImage(v[3], v[0][0] - s, v[0][1] - s * .9, s * 2, s * 1.8); }
    } else {
      sp.clear(); const popping = k === K && t > W0 - .3; if (!popping || t < W0 + WAVE) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const [x, y] = at(r, c), v = P(x + .006, y - .008, 0); sp.dark(v[0], v[1] - OFF, Math.max(1, rr * v[2] * .8), 90); }
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const [x, y] = at(r, c), h = hash(k, r, c, 66), G = GOLD[h * 3 | 0]; let z = z0 * (.7 + .6 * h) + rr;
        const u = popping ? (t - popAt(film, r, c, R)) / JUMP : -9; if (u < 0) { const near = clamp(1 + u * 3), v = P(x + near * .004 * Math.sin(t * 90 + h * 40), y, z), s = rr * v[2] * (1 + .15 * near); sp.put(v[0], v[1] - OFF, s, G[0], G[1], G[2]); if (s > 2.4) sp.put(v[0] + s * .4 * Math.cos(h * 40), v[1] - OFF + s * .4 * Math.sin(h * 40), s * .5, 252, 226, 170); continue; }
        // a pop: jump, puff up creamy white, then land in the colour of its own spot in the picture
        const w = clamp(u), i = (r * C + c) * 3, j = smooth((w - .35) / .6), sw = Math.sin(Math.PI * w), s = rr * (1.28 + 1.5 * sw), sh = .93 + .14 * h; z = rr + 4 * w * (1 - w) * (.14 + .3 * hash(r, c, 67)); const v = P(x + sw * .05 * (h - .5), y + sw * .05 * (hash(r, c, 68) - .5), z), m = s * v[2], a = h * 50;
        const A = Math.min(255, lerp(255, pic[i], j) * sh), Bc = Math.min(255, lerp(243, pic[i + 1], j) * sh), D = Math.min(255, lerp(208, pic[i + 2], j) * sh); sp.put(v[0], v[1] - OFF, m, A, Bc, D); sp.put(v[0] + m * .5 * Math.cos(a), v[1] - OFF + m * .45 * Math.sin(a), m * .62, Math.min(255, A * 1.06 + 5), Math.min(255, Bc * 1.06 + 5), Math.min(255, D * 1.06 + 4));
      }
      blit(g, sp.flush(), 0, OFF);
    }
    const n = 1 << k, fin = smooth((t - END) / .3), pop = 1 + .13 * Math.exp(-10 * Math.max(0, t - Math.max(0, Tm[k]))); if (fin < 1) { text(g, n.toLocaleString('en-US'), 360, 214, (k < 7 ? 116 : 100) * pop, BIG, k === K ? o.accent : '#fff', 600, { a: 1 - fin }); const a = Math.min(smooth((t - .3) / .4), 1 - smooth((t - TL * .45) / .5)); if (a > 0) text(g, o.top, 360, 326, 40, BIG, '#fff', 600, { a }); const b2 = Math.min(smooth((t - Tm[K - 2]) / .3), 1 - smooth((t - W0) / .3)); if (b2 > 0) text(g, 'Get ready...', 360, 326, 40, BIG, o.accent, 600, { a: b2 }); }
    if (fin > 0) { const w = halves(o.end); text(g, w[0], 360, 196, 50, BIG, '#fff', 620, { a: fin }); text(g, w[1], 360, 262, 50, BIG, o.accent, 620, { a: fin }); }
    text(g, o.mark, 360, 1190, 24, BOLD, 'rgba(255,255,255,.42)', 500, { shadow: 0 });
  };
}

const SCENES = { reveal, tray, board, popcorn, gear, slice };
// Returns draw(t). plan: {type, top, end, mark, look, focus}; film and bin come from make.js; picture is a loaded image or null
export function scene(cv, plan, film, bin, picture) {
  Q = cv.width / W; const g = cv.getContext('2d'), o = { ...plan, ...LOOKS[plan.look], img: picture, focus: plan.focus || [.5, .5] };
  const table = plan.type === 'gear' ? new Int16Array(bin) : new Float32Array(bin), paint = SCENES[plan.type](o, film, table), top = film.dur - 1e-4;
  return t => { g.setTransform(Q, 0, 0, Q, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; paint(g, clamp(t, 0, top)); };
}
