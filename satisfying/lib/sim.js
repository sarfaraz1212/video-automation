// Movement and timing for the six video types. Pure code: the same type, length and seed always give the same
// result. make.js runs it once and saves it; draw.js only reads it. Units are a 720 x 1280 design space.
export const W = 720, H = 1280, FPS = 30, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hash = (a, b, c, d = 0) => { let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2147483647) ^ Math.imul(d + 5, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

// ---------- landings: the sound follows how many things land together ----------
// 1 ball is 26 dB under 16,384, and every doubling in between adds the same step
export const weight = n => 10 ** (-1.3 * (1 - Math.min(1, Math.log2(n) / 14)));
const drop = (t, n, m, v) => ({ t, k: 'drop', n, m, v: v * weight(n) });

// ---------- bounce reveal: a ball inside a dark blob, every hit pushes the edge inward ----------
export const REVEAL = { R: 334, N: 360, HOLD: 2.6, STRIDE: 364 };
function reveal(seconds, seed) {
  const { R, N, HOLD } = REVEAL, goal = seconds - HOLD, NOTES = [440, 523.25, 587.33, 659.26, 783.99], full = Math.PI * R * R, limit = (goal + 25) * FPS;
  function run(depth, pace, rec) {
    const rnd = rng(seed * 7919 + 1), r = new Float32Array(N).fill(R), rows = [], hits = [];
    let x = 60, y = -70, vx = 330, vy = -690, t = 0, fill = 0, br = 13;
    for (let f = 0; f < limit; f++) {
      for (let s = 0; s < 8; s++) {
        const dt = 1 / FPS / 8; vy += 250 * dt; const sp = Math.hypot(vx, vy), want = (760 + 150 * fill) * pace; vx *= 1 + (want / sp - 1) * .05; vy *= 1 + (want / sp - 1) * .05; x += vx * dt; y += vy * dt;
        const d = Math.hypot(x, y), a = (Math.atan2(y, x) + TAU) % TAU, i = Math.min(N - 1, a / TAU * N | 0);
        if (d > Math.max(br * .8, 10) && d > r[i] - br * .9 && x * vx + y * vy > 0) {
          const w = 10 + 5 * rnd(), dp = depth * (.8 + .4 * rnd()) * (1 + fill * .5), hit = [t, x, y]; let lost = 0;
          for (let j = -60; j <= 60; j++) { const q = (i + j + N) % N, was = r[q]; r[q] = Math.max(0, was - dp * Math.exp(-.5 * (j / w) ** 2)); lost += was * was - r[q] * r[q]; }
          let best = 0, ba = 0; // leave towards one of the roomier directions, so the ball never sticks in a thin petal
          for (let k = 0; k < 14; k++) { const c = rnd() * TAU, v = r[Math.min(N - 1, c / TAU * N | 0)] * (.55 + .45 * rnd()) * (Math.cos(c - a) < .75 ? 1 : .3); if (v > best) { best = v; ba = c; } }
          const tx = Math.cos(ba) * best * .8 - x, ty = Math.sin(ba) * best * .8 - y, tl = Math.hypot(tx, ty) || 1, nx = x / d, ny = y / d, vn = vx * nx + vy * ny, ux = vx - 2 * vn * nx, uy = vy - 2 * vn * ny, ul = Math.hypot(ux, uy);
          const qx = ux / ul * .35 + tx / tl * .65, qy = uy / ul * .35 + ty / tl * .65, ql = Math.hypot(qx, qy) || 1; vx = qx / ql * ul; vy = qy / ql * ul; const e = Math.max(4, Math.min(d, r[i] - br)); x = nx * e; y = ny * e;
          hit.push(NOTES[rnd() * 5 | 0], 1 + Math.round(1500 * lost / (N * R * R))); hits.push(hit);
        } t += dt;
      }
      let A = 0; for (let i = 0; i < N; i++) A += r[i] * r[(i + 1) % N]; A *= Math.sin(TAU / N) / 2; fill = 1 - A / full; br = 13 * clamp(1.25 - fill * .85, .42, 1);
      if (rec) rows.push(x, y, br, fill, ...r); if (fill > .975) return { T: t, rows, hits };
    } return { T: 1e6, rows, hits };
  }
  // bounces are chaotic, so the length is found by search: first roughly, then by scanning nearby settings
  let lo = 1.5, hi = 130, best = [1e9, 40, 1]; const go = (m, p = 1) => { const v = run(m, p).T, d = Math.abs(v - goal); if (d < best[0]) best = [d, m, p]; return v; };
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; go(m) > goal ? lo = m : hi = m; }
  for (let i = 0; i < 160 && best[0] > .08; i++) go(hi * (.7 + .004 * i), .92 + .02 * (i % 9));
  const S = run(best[1], best[2], true);
  return { dur: seconds, T: S.T, hits: S.hits.map(h => h.slice(0, 3)), rows: S.rows.length / REVEAL.STRIDE, bin: new Float32Array(S.rows),
    events: S.hits.flatMap(h => [{ t: h[0], k: 'pluck', f: h[3], v: .5 }, drop(h[0], h[4], 'chip', .55)]).concat({ t: S.T, k: 'win', v: .7 }) };
}

// ---------- doubling: level k holds 2^k balls; odd levels split rows, even levels split columns ----------
export const grid = k => [1 << Math.ceil(k / 2), 1 << Math.floor(k / 2)];
function doubling(K, first, gap, grow, cap, end, hop) {
  const Tm = [-1, first]; for (let k = 2, g = gap; k <= K; k++) { Tm.push(Tm[k - 1] + g); g = Math.min(cap, g * grow); }
  const q = end / Tm[K]; for (let k = 1; k <= K; k++) Tm[k] *= q;
  // a slow film would leave balls hanging, so a long level bounces more than once before the next split
  const hops = Tm.map((t, k) => k && k < K ? Math.max(1, Math.round((Tm[k + 1] - t) / hop)) : 1);
  const taps = []; for (let k = 1; k < K; k++) for (let h = 1; h < hops[k]; h++) taps.push([lerp(Tm[k], Tm[k + 1], h / hops[k]), k]);
  return { Tm, hops, taps };
}
export const TRAY = { K: 15 }, BOARD = { K: 13, HOLD: 2.1, BACK: 1.7 };
function tray(seconds) {
  const d = doubling(TRAY.K, .5, .555, .955, 9, seconds - 4.4, .62);
  const land = (t, i, n, v) => [{ t, k: 'tray', n: i, v: v * weight(n) }, drop(t, n, 'metal', .8)];
  return { dur: seconds, ...d, events: d.Tm.slice(1).flatMap((t, i) => land(t, i, 1 << i, .6)).concat(d.taps.flatMap(([t, k]) => land(t, k - 1, 1 << k, .22)), land(d.Tm[TRAY.K] + .5, TRAY.K - 1, 1 << TRAY.K, .6)) };
}
function board(seconds) {
  const { K, HOLD, BACK } = BOARD, TL = seconds - HOLD - BACK, d = doubling(K, .4, .74, 1.062, 1.2, TL, .95);
  return { dur: seconds, TL, ...d, events: d.Tm.slice(1).flatMap((t, i) => [{ t, k: 'bell', n: i, last: i === K - 1, v: .03 + .45 * weight(1 << i) }, drop(t, 1 << i, 'glass', .8)])
    .concat(d.taps.map(([t, k]) => drop(t, 1 << k, 'glass', .6)), drop(d.Tm[K] + 1.2, 1 << K, 'glass', .8), { t: TL + HOLD, k: 'rewind', d: BACK, v: .5 }) };
}

// ---------- popcorn: kernels double without showing the picture, then a wave of pops rolls from front to back ----------
export const POPCORN = { K: 14, REST: 1, WAVE: 2.8, HOLD: 3, JUMP: .55 };
export const popAt = (film, r, c, rows) => film.W0 + POPCORN.WAVE * ((1 - r / (rows - 1)) * .84 + .16 * hash(r, c, 61));
function popcorn(seconds, seed) {
  const { K, REST, WAVE, HOLD, JUMP } = POPCORN, TL = seconds - REST - WAVE - JUMP - HOLD, d = doubling(K, .4, .62, .99, 9, TL, .8), W0 = TL + REST, rnd = rng(seed * 31 + 5), PEN = [0, 2, 4, 7, 9], ev = [];
  d.Tm.slice(1).forEach((t, i) => ev.push(drop(t, 1 << i, 'kernel', 1), { t, k: 'pluck', f: 220 * 2 ** ((PEN[i % 5] + 12 * Math.floor(i / 5)) / 12), v: .02 + .3 * weight(1 << i) })); d.taps.forEach(([t, k]) => ev.push(drop(t, 1 << k, 'kernel', .7)));
  ev.push(drop(d.Tm[K] + .7, 1 << K, 'kernel', 1));
  for (let t = W0 - .5; t < W0 + WAVE + JUMP; t += t < W0 ? .06 + .16 * rnd() : .008 + .022 * rnd()) ev.push({ t, k: 'burst', f: 260 + 700 * rnd(), v: .16 + .3 * rnd() });
  return { dur: seconds, TL, W0, END: W0 + WAVE + .35, ...d, events: ev.concat({ t: W0 + WAVE + .35, k: 'win', v: .5 }) };
}

// ---------- gear crusher: position based physics; a ball pinched between gear and ring pops and multiplies ----------
export const GEAR = (() => { const ZR = 68, ZP = 24, OR = 187; return { ZR, ZP, OR, PR: OR * ZR / (ZR - ZP), PP: OR * ZP / (ZR - ZP), LAP: 2.93, CAP: 1330, COUNT: 2.4, END: 6.4 }; })();
export const orbit = t => 2.5 + TAU / GEAR.LAP * t;
export const centre = t => [GEAR.OR * Math.cos(orbit(t)), GEAR.OR * Math.sin(orbit(t))];
function gear(seconds, seed) {
  const { ZR, PR, PP, LAP, CAP, COUNT, END } = GEAR, T = seconds - END, B = T + COUNT, RIN = PR + 3, RG = PP + 4, BR = 6.6, SUB = 5, rnd = rng(seed * 104729 + 3), M = CAP + 400;
  const F = () => new Float32Array(M), x = F(), y = F(), px = F(), py = F(), age = F(), rr = F(), col = new Uint8Array(M), G = 14, GW = 46, head = new Int32Array(GW * GW), next = new Int32Array(M), dt = 1 / FPS / SUB;
  const pops = [], ev = [], counts = [], offs = [], rows = []; let n = 0, credit = 1, made = 0, lastTick = -1, lastPop = 0, popped = 0;
  for (let f = 0; f <= Math.ceil(B * FPS); f++) {
    for (let s = 0; s < SUB; s++) {
      const t = (f + s / SUB) / FPS, lap = Math.floor((t + .4) / LAP), [gx, gy] = centre(t), target = Math.pow(CAP, clamp((t - 1) / (T - 3.5))); let q = Math.min(credit | 0, t > 6 ? 4 : 16);
      while (q-- > 0 && n < CAP) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * (made ? 26 : 1), v = made ? 40 + 130 * rnd() : 10; x[n] = Math.cos(a) * d; y[n] = Math.sin(a) * d; px[n] = x[n] - Math.cos(a) * v * dt; py[n] = y[n] - Math.sin(a) * v * dt; age[n] = 0; col[n] = lap % 5; n++; made++; credit--; }
      for (let i = 0; i < n; i++) { age[i] += dt; rr[i] = BR * Math.min(1, .35 + age[i] * 2); const vx = (x[i] - px[i]) * .998, vy = (y[i] - py[i]) * .998, m = Math.hypot(vx, vy), c = m > 3.2 ? 3.2 / m : 1; px[i] = x[i]; py[i] = y[i]; x[i] += vx * c; y[i] += vy * c + 430 * dt * dt; }
      for (let it = 0; it < 2; it++) {
        head.fill(-1); for (let i = 0; i < n; i++) { const c = clamp((x[i] + 322) / G | 0, 0, GW - 1) + clamp((y[i] + 322) / G | 0, 0, GW - 1) * GW; next[i] = head[c]; head[c] = i; }
        for (let cy = 0; cy < GW; cy++) for (let cx = 0; cx < GW; cx++) for (let i = head[cx + cy * GW]; i >= 0; i = next[i]) for (let k = 0; k < 5; k++) {
          const ax = cx + (k === 0 ? 0 : k === 4 ? 1 : k - 2), ay = cy + (k === 0 || k === 4 ? 0 : 1); if (ax < 0 || ax >= GW || ay >= GW) continue;
          for (let j = k ? head[ax + ay * GW] : next[i]; j >= 0; j = next[j]) { const dx = x[j] - x[i], dy = y[j] - y[i], mn = rr[i] + rr[j], d2 = dx * dx + dy * dy; if (d2 < mn * mn && d2 > 1e-6) { const d = Math.sqrt(d2), p = (mn - d) / d * .47; x[i] -= dx * p; y[i] -= dy * p; x[j] += dx * p; y[j] += dy * p; } }
        }
        for (let i = 0; i < n; i++) {
          const dx = x[i] - gx, dy = y[i] - gy; let d = Math.hypot(dx, dy); const mn = RG + rr[i]; if (d < mn) { const k = mn / (d || 1); x[i] = gx + dx * k; y[i] = gy + dy * k; if (!it) { x[i] += dy / d * 1.1; y[i] -= dx / d * 1.1; } }
          d = Math.hypot(x[i], y[i]); const mx = RIN - rr[i]; if (d > mx) { x[i] *= mx / d; y[i] *= mx / d; px[i] += (x[i] - px[i]) * .04; py[i] += (y[i] - py[i]) * .04; }
        }
      }
      const packed = n > CAP * .96;
      for (let i = 0; i < n; i++) if (age[i] > .2 && Math.hypot(x[i] - gx, y[i] - gy) < RG + rr[i] + 1.2 && Math.hypot(x[i], y[i]) > RIN - rr[i] - 1.2) {
        pops.push([+t.toFixed(3), Math.round(x[i]), Math.round(y[i]), col[i]]); credit += packed ? 1 : n < 40 ? 4 : n < target ? 3.4 : 1.5;
        popped++; if (t - lastPop > (n > 300 ? .07 : .035)) { ev.push({ t, k: 'pop', n: made % 9, v: n > 300 ? .12 : .34 }); if (popped > 1) ev.push(drop(t, popped, 'glass', .6)); lastPop = t; popped = 0; }
        n--; x[i] = x[n]; y[i] = y[n]; px[i] = px[n]; py[i] = py[n]; age[i] = age[n]; rr[i] = rr[n]; col[i] = col[n]; i--;
      }
      const tk = Math.floor(t / LAP * ZR / 2); if (tk !== lastTick) { lastTick = tk; ev.push({ t, k: 'tick', n: tk & 1, v: .1 }); }
    }
    if (n > 300 && f % 3 === 0) ev.push({ t: f / FPS, k: 'grain', v: .035 + .07 * n / CAP });
    offs.push(rows.length / 4); counts.push(n); for (let i = 0; i < n; i++) rows.push(Math.round(x[i] * 64), Math.round(y[i] * 64), Math.round(rr[i] * 256), col[i]);
  }
  for (let i = 0; i < 3; i++) ev.push({ t: T + i * .8, k: 'count', v: .5 });
  ev.push({ t: T, k: 'riser', d: COUNT, v: .35 }, { t: B, k: 'boom', v: .9 }, { t: seconds - .6, k: 'rewind', d: .6, v: .4 });
  return { dur: seconds, T, B, counts, offs, pops, bin: new Int16Array(rows), events: ev };
}

// ---------- knife slicer: 7 passes each way, every cut halves one column or row ----------
function slice(seconds) {
  const cuts = []; for (let k = 0; k < 7; k++) for (const v of [1, 0]) for (let i = 0; i < 1 << k; i++) cuts.push({ v, k, i, at: (i + .5) / (1 << k), turn: !i });
  let t = .23; cuts.forEach((c, i) => { if (i) t += Math.max(.05 + .52 * Math.pow(.958, i - 1), c.turn ? .17 : 0); c.t = t; }); const q = (seconds - 3) / t; cuts.forEach(c => { c.t *= q; });
  const L = cuts[cuts.length - 1].t; return { dur: seconds, cuts, L, OUT: L + .22, ANS: L + .5, events: cuts.flatMap((c, i) => [{ t: c.t, k: 'slash', n: i, v: lerp(.6, .3, clamp(i / 80)) }, drop(c.t, (c.v ? 1 : 2) << c.k, 'chip', .35)]).concat({ t: L + .5, k: 'ding', v: .6 }) };
}

export const TYPES = { reveal, tray, board, popcorn, gear, slice };
export function simulate(type, seconds, seed) { if (!TYPES[type]) throw new Error(`unknown video type: ${type}`); return TYPES[type](seconds, seed); }
