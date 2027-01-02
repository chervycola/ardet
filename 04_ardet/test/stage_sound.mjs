// звук для проверок сцены (test/stage.mjs): маленький концерт из чисел — песни, речь в микрофон, аплодисменты, гул, — и анализатор, как в браузере: окно Блэкмана, децибелы, без сглаживания. Случай — с зерном
export const RATE = 48000, TAU = 2 * Math.PI;
export const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const buf = sec => new Float32Array(Math.round(sec * RATE));
export const add = (x, at, sec, f) => { const a = Math.round(at * RATE); for (let i = 0, n = Math.round(sec * RATE); i < n; i++) if (a + i >= 0 && a + i < x.length) x[a + i] += f(i / RATE); return x; };
export const mix = (x, y, at = 0, g = 1) => { const a = Math.round(at * RATE); for (let i = 0; i < y.length && a + i < x.length; i++) x[a + i] += y[i] * g; return x; };
export const loud = (x, db, a, b = 1e9) => { const g = 10 ** (db / 20); for (let i = Math.round(a * RATE); i < Math.min(x.length, Math.round(b * RATE)); i++) x[i] *= g; return x; };
// бочка съезжает со ста семидесяти герц к f1; малый, тарелка, бас с обертонами, перегруженная гитара, подклад
export const kick = (x, at, { g = 0.7, f0 = 170, f1 = 50, sw = 0.02, dec = 0.19, click = 0.15, R = dice(1) } = {}) => add(x, at, dec * 3, t => g * (Math.sin(TAU * (f1 * t + (f0 - f1) * sw * (1 - Math.exp(-t / sw)))) * Math.exp(-((t / dec) ** 1.4)) * Math.min(1, t / 0.0008) + click * (R() * 2 - 1) * Math.exp(-t / 0.003)));
export const snare = (x, at, g, R) => { let p = 0; return add(x, at, 0.22, t => { const w = R() * 2 - 1, h = w - p * 0.6; p = w; return g * (0.6 * h * Math.exp(-t / 0.06) + 0.5 * Math.sin(TAU * 190 * t) * Math.exp(-t / 0.05)); }); };
export const hat = (x, at, g, R, dec = 0.02) => { let p = 0; return add(x, at, dec * 5, t => { const w = R() * 2 - 1, h = w - p; p = w; return g * h * Math.exp(-t / dec); }); };
export const bass = (x, at, sec, f, g = 0.3, H = [1, 0.6, 0.35, 0.2, 0.1]) => add(x, at, sec, t => { let s = 0; for (let k = 0; k < H.length; k++) s += H[k] * Math.sin(TAU * f * (k + 1) * t + k); return g * s * Math.min(1, t / 0.006, (sec - t) / 0.02) * Math.exp(-t * 0.8); });
export const guitar = (x, at, sec, f, g) => add(x, at, sec, t => { let s = 0; for (const q of [1, 1.498, 2.001]) for (let k = 1; k < 9; k++) s += Math.sin(TAU * f * q * k * t + k * q) / k; return g * Math.tanh(s * 1.4) * Math.min(1, t / 0.004, (sec - t) / 0.03); });
export const pad = (x, at, sec, F, g, att = 1.5) => add(x, at, sec, t => { let s = 0; for (const f of F) for (const d of [1, 1.004, 0.997]) s += Math.sin(TAU * f * d * t + f); return g * s * Math.min(1, t / att, (sec - t) / att); });
export const hum = (x, db, a = 0, sec = x.length / RATE) => { const g = 10 ** (db / 20) * Math.SQRT2, R = dice(9); return add(x, a, sec, t => g * (Math.sin(TAU * 50 * t) + 0.5 * Math.sin(TAU * 100 * t + 1) + 0.35 * Math.sin(TAU * 150 * t + 2)) + g * 0.3 * (R() * 2 - 1)); };
// речь: импульсы связок через форманты, слоги, взрывные с хлопком воздуха, шипящие; между фразами — вдох
export function speech(sec, { f0 = 115, seed = 5, g = 0.3, pop = 1 } = {}) {
  const x = buf(sec), R = dice(seed), V = [[730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240], [440, 1020, 2240]]; let t = 0.15;
  while (t < sec - 0.5) { const words = 3 + Math.floor(R() * 5), base = f0 * (0.95 + 0.1 * R());
    for (let w = 0; w < words && t < sec - 0.5; w++) { for (let q = 0, n = 1 + Math.floor(R() * 4); q < n && t < sec - 0.4; q++) { const kind = R(), L = 0.09 + 0.12 * R(), F = V[Math.floor(R() * V.length)], amp = g * (0.55 + 0.45 * R());
        if (kind < 0.3) { const p = pop * (0.3 + 0.9 * R()), fp = 35 + 45 * R(); add(x, t, 0.06, u => p * g * Math.sin(TAU * fp * u) * Math.exp(-u / 0.016) * Math.min(1, u / 0.003)); hat(x, t + 0.004, g * 0.25, R, 0.006); t += 0.02; }
        else if (kind < 0.5) { let z = 0; const d = 0.05 + 0.06 * R(); add(x, t, d, u => { const n1 = R() * 2 - 1, h = n1 - z; z = n1; return g * 0.3 * h * Math.sin(Math.PI * u / d); }); t += d * 0.9; }
        for (let u = 0; u < L;) { const f = base * (1 + 0.12 * Math.sin(w + q * 0.7) - 0.1 * u / L), env = Math.sin(Math.PI * Math.min(1, (u + 0.01) / L)) ** 0.6; for (let m = 0; m < 3; m++) { const a = amp * env * [1, 0.5, 0.22][m], bw = [70, 90, 130][m]; add(x, t + u, 0.03, v => a * Math.sin(TAU * F[m] * v) * Math.exp(-Math.PI * bw * v)); } add(x, t + u, 1 / f, v => amp * env * 0.55 * Math.sin(TAU * f * v)); u += 1 / f; }
        t += L * (0.85 + 0.3 * R()); } t += 0.02 + 0.08 * R(); } t += 0.25 + 0.7 * R(); }
  return x; }
export function claps(sec, g = 0.12, seed = 8) { const x = buf(sec), R = dice(seed); for (let t = 0; t < sec;) { t += -Math.log(1 - R()) / 160; const f = 700 + 2200 * R(), a = g * (0.3 + R()) * Math.min(1, t / 0.5, (sec - t) / 1.5), d = 0.002 + 0.004 * R(), ph = R() * 9; add(x, t, d * 6, u => a * Math.sin(TAU * f * u + ph) * Math.exp(-u / d)); } return x; }
// песни: { x, K — где бочка, B — где малый }
const bars = (sec, bpm, L, f) => { const b = 60 / bpm; for (let i = 0; i * 4 * b < sec - 0.5; i++) for (const q of L) if ((i * 4 + q) * b < sec - 0.5) f((i * 4 + q) * b, i); };
export const SONGS = {
  techno: (sec, bpm = 128) => { const x = buf(sec), K = [], R = dice(11), b = 60 / bpm; bars(sec, bpm, [0, 1, 2, 3], t => { kick(x, t, { g: 0.75, dec: 0.16, R }); K.push(t); hat(x, t + b / 2, 0.14, R, 0.03); bass(x, t + b / 2, b * 0.42, 49, 0.28); }); pad(x, 0, sec, [220, 277, 330], 0.03); return { x, K, B: [], bpm }; },
  rock: (sec, bpm = 118) => { const x = buf(sec), K = [], B = [], R = dice(12), b = 60 / bpm, N = [82.4, 82.4, 98, 73.4]; bars(sec, bpm, [0, 2, 2.5], t => { kick(x, t, { g: 0.55, f0: 130, f1: 64, dec: 0.09, click: 0.35, R }); K.push(t); }); bars(sec, bpm, [1, 3], t => { snare(x, t, 0.5, R); B.push(t); }); bars(sec, bpm, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], (t, i) => { hat(x, t, 0.12, R); bass(x, t, b * 0.45, N[i % 4] / 2, 0.16, [0.7, 1, 0.6, 0.3, 0.2]); guitar(x, t, b * 0.47, N[i % 4], 0.13); }); return { x, K, B, bpm }; },
  // дробь двойной бочкой: шестнадцатые, тринадцать ударов в секунду
  metal: (sec, bpm = 190) => { const x = buf(sec), K = [], B = [], R = dice(15), b = 60 / bpm; bars(sec, bpm, Array.from({ length: 16 }, (_, k) => k / 4), t => { kick(x, t, { g: 0.5, f0: 120, f1: 66, dec: 0.05, click: 0.5, R }); K.push(t); }); bars(sec, bpm, [1, 3], t => { snare(x, t, 0.55, R); B.push(t); }); bars(sec, bpm, [0, 1, 2, 3], (t, i) => guitar(x, t, b * 0.96, [73.4, 73.4, 87.3, 65.4][i % 4], 0.17)); return { x, K, B, bpm }; },
};
// ── анализатор ── децибелы окна длиной N, что кончается на отсчёте end
const made = new Map();
export function analyser(N) {
  if (made.has(N)) return made.get(N); const H = N / 2, bits = Math.log2(N), win = new Float64Array(N), cos = new Float64Array(H), sin = new Float64Array(H), rev = new Uint32Array(N), re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) { win[i] = 0.42 - 0.5 * Math.cos(TAU * i / N) + 0.08 * Math.cos(2 * TAU * i / N); let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; } for (let i = 0; i < H; i++) { cos[i] = Math.cos(TAU * i / N); sin[i] = -Math.sin(TAU * i / N); }
  const f = (x, end, out = new Float32Array(H)) => { for (let i = 0; i < N; i++) { const q = end - N + i; re[rev[i]] = q >= 0 && q < x.length ? x[q] * win[i] : 0; } im.fill(0); for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, d = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += d) { const a = i + j, b = a + h, X = re[b] * cos[k] - im[b] * sin[k], Y = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - X; im[b] = im[a] - Y; re[a] += X; im[a] += Y; } } for (let k = 0; k < H; k++) out[k] = 10 * Math.log10((re[k] * re[k] + im[k] * im[k]) / (N * N) + 1e-30); return out; };
  made.set(N, f); return f;
}
// прогнать звук через ухо кадрами: { hits — когда бил, tr — что слышал в каждом кадре }
export function listen(E, x, { db = 0, fps = 60, jit = 0, L = E.makeLive() } = {}) {
  const A = analyser(2048), Q = analyser(1024), f = new Float32Array(1024), q = new Float32Array(512), R = dice(3), hits = [], tr = []; let n = L.out.hits;
  for (let t = 0; t < x.length / RATE;) { const dt = (1 + jit * (R() * 2 - 1)) / fps; t += dt; const e = Math.round(t * RATE); A(x, e, f); Q(x, e, q); if (db) { for (let i = 0; i < f.length; i++) f[i] += db; for (let i = 0; i < q.length; i++) q[i] += db; } const o = E.liveStep(L, f, { rate: RATE, fft: 2048, quick: q, qfft: 1024, dt }); if (o.hits > n) { n = o.hits; hits.push(t); } tr.push({ t, level: o.level, bass: o.bass, mid: o.mid, high: o.high, hit: o.hit, bpm: o.bpm, beat: o.beat, pos: o.pos, state: o.state, ref: L.ref }); }
  return { hits, tr, L };
}
