// ═══════════════════════════════════════
// ПРОЖОГ ЛИСТА — слово автора 02.01.2027: «интересный эффект по сжиганию экрана, давай тоже адаптировать».
// Горит титульный лист: занимается там, где гость нажал FALL IN, и в прожоге — мир. Первый поджог в игре делает он сам, и никто ему об этом не говорит; руку с угольком
// он увидит, когда вернётся в горящий городок (ember.js). Пока мир собирается, лист тлеет у кнопки: полос загрузки в игре нет, показывает сама вещь.
//   b(x, y) — на какой секунде займётся клетка: расстояние от огня, сбитое волокном бумаги. Считается один раз.
//   d — сколько клеток огонь прошёл за эту: до нуля бумага желтеет и чернеет клетками, как на выбивке; ноль — нитка огня; дальше кружево пепла и пусто. Меры — в клетках,
//   а не в секундах: там, где огонь бежит, кромка не толще, чем там, где тлеет.
// Тёплое не растрируется: нитка — сплошной свечой, внутри неё — киноварь.
// Чистый счёт: ни холста, ни часов, ни случая. Холст и ход — titleburn.js; проверка — test/sheetburn.mjs.
// ═══════════════════════════════════════
// T — за сколько секунд лист сгорает: веки проснувшегося расходятся со второй секунды (wakehouse.js), и видно это уже в прожоге
export const SB = { T: 5.4, CELL: 2, MAX: 150000, CHAR: 26, EMBER: 1.5, RED: 1.3, LACE: 20, POW: 1.5, SMOULDER: 0.7 };
const NIGHT = [13, 11, 10], CANDLE = [226, 138, 58], RED = [194, 59, 43], SCORCH = [58, 40, 24];
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
// зерно: одно и то же на любой машине
export const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s, n) => { let v = 0, k = 0.5, f = 1; for (let o = 0; o < n; o++) { v += k * vnoise(x * f, y * f, s + o * 17); k *= 0.5; f *= 2.03; } return v / (1 - 0.5 ** n); };
// сторона клетки в точках экрана: мелкая, но клеток на листе — не больше MAX
export const cellOf = (W, H) => Math.max(SB.CELL, Math.sqrt(W * H / SB.MAX));
// карта: w × h клеток; at — где нажали (0…1 по ширине и по высоте); aspect — ширина к высоте
export function burnMap(w, h, at, aspect, seed = 7) {
  const n = w * h, b = new Float32Array(n), grain = new Uint8Array(n), ax = at[0] * aspect, ay = at[1];
  // искры: легли на лист поодаль и занялись позже
  const S = [[ax, ay, 0]]; for (let k = 0; k < 4; k++) { const x = hash(k, 1, seed) * aspect, y = hash(k, 2, seed), d = Math.hypot(x - ax, y - ay); if (d > 0.45) S.push([x, y, 0.34 + 0.3 * hash(k, 3, seed) + 0.12 * d]); }
  const far = Math.max(...[[0, 0], [aspect, 0], [0, 1], [aspect, 1]].map(([x, y]) => Math.hypot(x - ax, y - ay)));
  // крупная рвань — по редкой сетке: она гладкая, а считать её в каждой клетке дорого
  const Q = 4, gw = Math.ceil(w / Q) + 2, gh = Math.ceil(h / Q) + 2, big = new Float32Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) big[j * gw + i] = fbm(i * Q / w * aspect * 3.1, j * Q / h * 3.1, seed, 4) - 0.5;
  let top = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5) / w * aspect, y = (j + 0.5) / h, gi = i / Q, gj = j / Q, i0 = Math.floor(gi), j0 = Math.floor(gj), u = gi - i0, v = gj - j0, k0 = j0 * gw + i0, B = (big[k0] * (1 - u) + big[k0 + 1] * u) * (1 - v) + (big[k0 + gw] * (1 - u) + big[k0 + gw + 1] * u) * v, fine = fbm(x * 17, y * 11, seed + 50, 3) - 0.5;      // волокно бумаги вдоль листа длиннее
    let q = 9; for (const [sx, sy, t0] of S) { const d = Math.hypot(x - sx, y - sy) / far; q = Math.min(q, t0 + (1 - t0 * 0.35) * Math.max(0, d * (1 + 1.15 * B) + 0.11 * fine * Math.min(1, d * 6))); }
    const k = j * w + i; b[k] = Math.max(0, q) ** (1 / SB.POW); top = Math.max(top, b[k]); grain[k] = hash(i, j, seed + 99) * 255;
  }
  for (let k = 0; k < n; k++) b[k] *= SB.T / top;
  // крутизна: за сколько секунд огонь проходит клетку. Сглажена: у гребней, где сходятся два огня, иначе рвётся. Сперва по строкам, потом по столбцам
  const g0 = new Float32Array(n), g1 = new Float32Array(n), G = new Float32Array(n), R = 2; for (let j = 0; j < h; j++) { const u = Math.max(0, j - 2) * w, d = Math.min(h - 1, j + 2) * w; for (let i = 0; i < w; i++) { const x = b[j * w + Math.min(w - 1, i + 2)] - b[j * w + Math.max(0, i - 2)], y = b[d + i] - b[u + i]; g0[j * w + i] = Math.sqrt(x * x + y * y) / 4; } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, m = 0; for (let e = -R; e <= R; e++) { const x = i + e; if (x >= 0 && x < w) { s += g0[j * w + x]; m++; } } g1[j * w + i] = s / m; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, m = 0; for (let e = -R; e <= R; e++) { const y = j + e; if (y >= 0 && y < h) { s += g1[y * w + i]; m++; } } G[j * w + i] = Math.max(1 / 420, s / m); }
  return { w, h, b, G, grain };
}
// кадр: в px (RGBA) — что лежит поверх листа: ожог, огонь, пепел; в hole — где листа больше нет (альфа). Отдаёт, какая доля ещё не ушла
export function burnFrame(M, t, px, hole) {
  const { b, G, grain } = M, n = b.length; let left = 0;
  for (let k = 0; k < n; k++) {
    const d = (t - b[k]) / G[k], o = k * 4; let c = null, a = 0, gone = 0;
    if (d <= -SB.CHAR) left++;
    else if (d < 0) { const g = grain[k] / 255, u = 1 + d / SB.CHAR; left++; if (g < u ** 4 || d > -3.2) { c = NIGHT; a = 255; } else { c = SCORCH; a = 190 * u * u; } }                       // желтеет, чернеет клетками, у самой кромки — сплошь уголь
    else if (d > SB.LACE) gone = 1;
    else { const g = grain[k] / 255, e = SB.EMBER * (0.5 + g); if (d < e) { c = CANDLE; a = 255; left++; } else if (d < e + SB.RED * g) { c = RED; a = 255; left++; } else if (d < SB.LACE * g ** 3.2) { c = g > 0.985 && d < 9 ? CANDLE : NIGHT; a = 255; left++; } else gone = 1; }      // нитка огня, внутри неё киноварь, дальше кружево
    if (c) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } px[o + 3] = a; hole[o + 3] = gone * 255;
  }
  return left / n;
}
// хлопья: отрываются от кромки, плывут вверх и гаснут; клетками, как и всё на листе. Кладутся прямо в px
export function flakes(M, t, px, n = 90, seed = 3) {
  const { w, h, b } = M; let live = 0; for (let k = 0; k < n; k++) {
    const i = Math.floor(hash(k, 1, seed) * w), j = Math.floor(hash(k, 2, seed) * h), u = t - b[j * w + i] - 0.06, life = 0.9 + 1.3 * hash(k, 3, seed); if (u < 0 || u > life) continue; live++; const z = 0.5 + hash(k, 4, seed);
    const x = i + w * (0.05 * Math.sin(u * 2.1 + k) * z + 0.03 * u * (hash(k, 5, seed) - 0.3)), y = j - h * (0.1 * u + 0.16 * u * u) * z, turn = Math.abs(Math.sin(k + u * (1.6 + 2 * hash(k, 7, seed)))), rw = Math.max(0.4, (0.3 + 1.5 * hash(k, 6, seed)) * z * (0.3 + 0.7 * turn)), rh = rw * 0.3, lit = u < 0.34 * hash(k, 8, seed), c = lit ? CANDLE : NIGHT, thin = (life - u) / 0.5;
    for (let v = Math.floor(y - rh); v <= y + rh; v++) for (let e = Math.floor(x - rw); e <= x + rw; e++) { if (e < 0 || v < 0 || e >= w || v >= h || (thin < 1 && hash(e, v, k) > thin)) continue; const o = (v * w + e) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; }
  } return live;
}
// ход: пока мир собирается, огонь у кнопки едва тлеет и дальше SMOULDER секунд своего пути не уходит; собрался — пошёл
export const smoulderAt = sec => SB.SMOULDER * (1 - Math.exp(-Math.max(0, sec) / 1.7));
