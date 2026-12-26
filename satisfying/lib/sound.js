// Every sound is synthesised from the event list that sim.js writes, so there is nothing to license.
import { TAU, rng } from './sim.js';
export function synth(sc, sr) {
  const N = Math.ceil(sc.dur * sr), out = new Float32Array(N), rnd = rng(5);
  const add = (t, d, fn) => { const a = Math.round(t * sr), n = Math.min(N - a, d * sr | 0); for (let i = Math.max(0, -a); i < n; i++) out[a + i] += fn(i / sr, i); };
  const noise = (lo, hi) => { let a = 0, b = 0; const A = 1 - Math.exp(-TAU * hi / sr), B = 1 - Math.exp(-TAU * lo / sr); return () => { const x = rnd() * 2 - 1; a += A * (x - a); b += B * (a - b); return a - b; }; };
  const G = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 18, 19, 21, 24], PEN = [0, 3, 5, 7, 10, 12, 15, 17, 19];
  // one small thing landing: [ring pitches, how fast it dies, how much noise]. A few pitches of each, so a crowd does not sound like one ball
  const MATERIAL = { metal: [[2350, 3900, 6100], 90, .5], glass: [[1750, 4300], 120, .35], kernel: [[620, 1300], 150, 1.2], chip: [[3100, 5200], 170, .9] }, made = {};
  const grains = m => made[m] || (made[m] = [.84, .92, 1, 1.09, 1.19].map(p => { const [fs, decay, hiss] = MATERIAL[m], x = noise(1200, 9000); return Float32Array.from({ length: .045 * sr | 0 }, (_, i) => { const s = i / sr; return Math.min(1, s / .0006) * Math.exp(-s * decay) * (fs.reduce((a, f, j) => a + Math.sin(TAU * f * p * s) / (j + 1.5), 0) + hiss * x()); }); }));
  for (const e of sc.events) {
    const v = e.v, at = (s, a = .003) => Math.min(1, s / a);
    if (e.k === 'drop') { // n things land together: one click, then a clatter, then a roar with weight under it
      const set = grains(e.m), hits = Math.min(e.n, 600), spread = Math.min(.3, .022 * Math.log2(e.n)), a = e.v / hits ** .45;
      for (let i = 0; i < hits; i++) { const g = set[rnd() * set.length | 0], w = i ? a * (.4 + .6 * rnd()) : a; add(e.t + (i ? spread * rnd() ** 1.5 : 0), g.length / sr, (s, j) => w * g[j]); }
      if (e.n > 64) { const w = e.v * Math.log2(e.n / 64) / 9; add(e.t, .25, s => w * at(s) * Math.exp(-s * 18) * Math.sin(TAU * 95 * s)); }
    }
    else if (e.k === 'pluck') { const ck = noise(1500, 9000); add(e.t, .7, s => v * at(s) * (Math.exp(-s * 8) * (Math.sin(TAU * e.f * s) + .2 * Math.sin(TAU * e.f * 3 * s) * Math.exp(-s * 18)) + .35 * Math.exp(-s * 26) * Math.sin(TAU * 78 * s) + .5 * ck() * Math.exp(-s * 130))); }
    else if (e.k === 'win') [0, 4, 7, 12, 16].forEach((n, i) => add(e.t + i * .055, 1.5, s => v * .32 * at(s) * Math.exp(-s * 3.2) * (Math.sin(TAU * 440 * 2 ** (n / 12) * s) + .3 * Math.sin(TAU * 880 * 2 ** (n / 12) * s))));
    else if (e.k === 'tray') { const c = 700 * 2 ** (e.n / 7.5), m = noise(c * .6, c * 1.7); [213, 371, 592, 844, 1327, 2051].forEach((f, i) => add(e.t, 1.6, s => v * [.2, .2, .17, .12, .06, .04][i] * at(s) * Math.exp(-s * (2.4 + i * .6)) * Math.sin(TAU * f * s))); const w = .12 + .02 * e.n, L = 34 - e.n * 1.5; add(e.t, w + .15, s => v * 1.5 * at(s, .001) * Math.exp(-s * L) * m()); add(e.t, .2, s => v * .6 * at(s) * Math.exp(-s * 32) * Math.sin(TAU * 110 * s)); }
    else if (e.k === 'bell') { const f0 = 196 * 2 ** (G[e.n] / 12), hs = e.last ? [.5, 1, 1.4983, 2] : [1, 1.4983]; hs.forEach((h, j) => { const f = f0 * h * (e.last ? .5 : 1); add(e.t, 2.6, s => v * (j ? .3 : .55) * at(s, .006) * Math.exp(-s * 1.7) * (Math.sin(TAU * f * s) + .35 * Math.sin(TAU * 2 * f * s) * Math.exp(-s * 2) + .12 * Math.sin(TAU * 4.01 * f * s) * Math.exp(-s * 7))); }); const m = noise(500, 3500); add(e.t, .12, s => v * .7 * at(s, .001) * Math.exp(-s * 55) * m()); }
    else if (e.k === 'knock') { const m = noise(500, 3000); add(e.t, .16, s => v * at(s, .001) * (Math.exp(-s * 50) * m() + .6 * Math.exp(-s * 30) * Math.sin(TAU * 196 * s))); }
    else if (e.k === 'burst') { const m = noise(700, 6500); add(e.t, .13, s => v * at(s, .0008) * (1.1 * Math.exp(-s * 95) * m() + .8 * Math.exp(-s * 42) * Math.sin(TAU * (e.f * s - e.f * 2.2 * s * s)))); }
    else if (e.k === 'rewind') { const m = noise(300, 6000); add(e.t, e.d, s => { const u = s / e.d; return v * Math.sin(Math.PI * u) * (.35 * m() + .3 * Math.sin(TAU * (900 * s - 380 * s * s / e.d))); }); }
    else if (e.k === 'slash') { const m = noise(2200, 9500), f = [3900, 6350, 6700][e.n * 7 % 3], u = .09, th = e.n < 40 ? .5 : .12; add(e.t - u, .3, s => { const a = s < u ? .55 * (s / u) ** 1.6 : Math.exp(-(s - u) * 30), b = s < u ? 0 : Math.exp(-(s - u) * 22); return v * (1.5 * a * m() + .13 * b * Math.sin(TAU * f * s) + th * b * Math.sin(TAU * 135 * (s - u))); }); }
    else if (e.k === 'ding') [1046.5, 2093, 4186, 1568].forEach((f, i) => add(e.t + (i === 3 ? .09 : 0), 1.7, s => v * [.6, .3, .16, .4][i] * at(s) * Math.exp(-s * (2.6 + i)) * Math.sin(TAU * f * s)));
    else if (e.k === 'tick') add(e.t, .05, s => v * at(s, .0008) * Math.exp(-s * 130) * (Math.sin(TAU * (e.n ? 1157 : 1308) * s) + .5 * Math.sin(TAU * 2655 * s)));
    else if (e.k === 'pop') { const f = 440 * 2 ** (PEN[e.n] / 12); add(e.t, .4, s => v * at(s, .002) * Math.exp(-s * 13) * (Math.sin(TAU * (f * s + 30 * (1 - Math.exp(-s * 40)) / 4)) + .25 * Math.sin(TAU * 2 * f * s))); }
    else if (e.k === 'grain') { const m = noise(900, 5200); add(e.t, .16, s => v * 1.4 * Math.sin(Math.PI * s / .16) * m()); }
    else if (e.k === 'count') add(e.t, .8, s => v * at(s) * Math.exp(-s * 6) * (Math.sin(TAU * 220 * s) + .5 * Math.sin(TAU * 440 * s) + .8 * Math.exp(-s * 20) * Math.sin(TAU * 70 * s)));
    else if (e.k === 'riser') { const m = noise(400, 7000); add(e.t, e.d, s => { const u = s / e.d; return v * u * u * (.5 * m() + .35 * Math.sin(TAU * (110 * s + 180 * s * s / e.d))); }); }
    else if (e.k === 'boom') { const m = noise(20, 900), h = noise(800, 7000); add(e.t, 3, s => v * at(s, .002) * (1.7 * m() * Math.exp(-s * 1.7) + .5 * h() * Math.exp(-s * 5) + .8 * Math.exp(-s * 2.6) * Math.sin(TAU * (34 * s + 9 * (1 - Math.exp(-s * 9)))))); }
  }
  return master(out, sr);
}

// Hits are short and sharp, so plain gain would clip. A limiter with 4 ms look-ahead keeps peaks near -4 dB, while the level of
// the loud passages is evened out, close to where the platform's loudness step wants it.
function master(x, sr) {
  const N = x.length, look = sr * .004 | 0, block = sr * .4 | 0, TOP = .6, y = new Float32Array(N), peaks = new Float32Array(N), queue = new Int32Array(N), rel = Math.exp(-1 / (sr * .06));
  const tall = x.map((v, i) => Math.max(Math.abs(v), Math.abs(.62 * (v + (x[i + 1] || 0)) - .12 * ((x[i - 1] || 0) + (x[i + 2] || 0)))));   // also the height between two samples
  for (let i = 0, n = 0, a = 0, b = 0; i < N; i++) {   // the highest peak in the next 4 ms
    for (; n < Math.min(N, i + look); n++) { while (b > a && tall[queue[b - 1]] <= tall[n]) b--; queue[b++] = n; }
    while (queue[a] < i) a++; peaks[i] = tall[queue[a]];
  }
  const limit = drive => { let hold = 1, sum = look; const past = new Float32Array(look).fill(1);   // averaging over the window gives a smooth dip that is complete when the peak arrives
    for (let i = 0; i < N; i++) { hold = Math.min(1 - (1 - hold) * rel, TOP / Math.max(TOP, peaks[i] * drive)); sum += hold - past[i % look]; past[i % look] = hold; y[i] = Math.max(-TOP, Math.min(TOP, x[i] * drive * sum / look)); } };
  const mean = l => l.reduce((s, v) => s + v, 0) / (l.length || 1);
  const level = () => { const e = []; for (let i = 0; i + block <= N; i += block >> 1) { let s = 0; for (let k = i; k < i + block; k++) s += y[k] * y[k]; e.push(s / block); } const on = e.filter(v => v > 1e-7), gate = mean(on) / 10; return 10 * Math.log10(mean(on.filter(v => v > gate)) || 1e-9); };
  let drive = 1; for (let i = 0; i < 9; i++) { limit(drive); drive = Math.min(12, drive * 10 ** ((-17 - level()) / 26)); }
  limit(drive); const fade = .04 * sr | 0; for (let i = 0; i < fade; i++) y[N - 1 - i] *= i / fade; return y;
}

// 16 bit stereo WAV
export function wav(x, sr) {
  const b = Buffer.alloc(44 + x.length * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 4, 40);
  for (let i = 0; i < x.length; i++) { const v = Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))); b.writeInt16LE(v, 44 + i * 4); b.writeInt16LE(v, 46 + i * 4); } return b;
}
