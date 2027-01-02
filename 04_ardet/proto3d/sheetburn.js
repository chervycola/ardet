// ═══════════════════════════════════════
// ПРОЖОГ ЛИСТА — слово автора 02.01.2027: «интересный эффект по сжиганию экрана, давай тоже адаптировать» (thehouseofmemories.eu: там снег в один миг становится искрами, и каждая
// прожигает страницу в своём месте).
// У нас горит титульный лист. Занимается он там, где гость нажал FALL IN: первый поджог в игре делает он сам, и никто ему об этом не говорит; руку с угольком он увидит, когда вернётся
// в горящий городок (ember.js). Пока мир собирается, лист тлеет у кнопки: полос загрузки в игре нет, показывает сама вещь. Собрался — из прожога вылетают искры, и у каждой своя дыра;
// в дырах уже комната, где гость проснулся (eyeAt). К нарисованному городку искры не ложатся: он догорает последним, посреди комнаты.
//   b(x, y) — на какой секунде займётся клетка: от ближайшего огня, сбито волокном бумаги; вверх огонь идёт быстрее, чем вниз. Считается один раз.
//   who — чей это огонь; у него своя минута: искра легла (land) — пятно, занялась (t) — дыра.
//   d — сколько клеток огонь прошёл за эту: до нуля рисунок темнеет ступенями и чернеет клетками, как на выбивке; ноль — нитка огня; дальше кружево пепла и пусто. Меры — в клетках,
//   а не в секундах: там, где огонь бежит, кромка не толще, чем там, где тлеет.
//   col — сам рисунок листа, клетками: огонь его освещает, и чем ближе, тем ярче; чёрное небо от этого остаётся чёрным.
// Тёплое не растрируется: нитка, языки и искры — сплошной свечой, внутри и на концах — киноварь.
// Чистый счёт: ни холста, ни часов, ни случая. Холст и ход — titleburn.js; проверка — test/sheetburn.mjs.
// ═══════════════════════════════════════
// T — за сколько секунд лист сгорает: веки проснувшегося расходятся со второй секунды (wakehouse.js), и видно это уже в прожогах. BURST — когда вылетают искры: не раньше, чем кончит тлеть
// KEEP — ближе этого (в высотах листа) к городку искры не ложатся; LAST — столько последних ложатся туда, куда огонь пришёл бы позже всего: иначе один угол догорает вдвое дольше всего листа
export const SB = { T: 5.2, CELL: 2, MAX: 150000, CHAR: 14, EMBER: 1.6, RED: 1.3, LACE: 16, GLOW: 1.1, FAR: 46, SMOULDER: 0.7, GROW: 1.7, LICK: 1.7, BURST: 0.78, LID: 0.7, UP: 0.8, DOWN: 1.25, FIRST: 1.45, LOW: 0.45, AREA: 23000, FIRES: [9, 28], KEEP: 0.24, LAST: 5 };
const NIGHT = [13, 11, 10], CANDLE = [226, 138, 58], RED = [194, 59, 43], ASH = [138, 141, 143], DIM = [1, 0.7, 0.45, 0.25];
const LACE = Float32Array.from({ length: 256 }, (_, i) => SB.LACE * (i / 255) ** 3.2), SOOT = Uint8Array.from({ length: 256 }, (_, i) => 215 * (i / 255) ** 0.7);      // степени — таблицей: в самую горячую секунду обуглен почти весь лист, и считались бы они в каждой клетке
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
// зерно: одно и то же на любой машине
export const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s, n) => { let v = 0, k = 0.5, f = 1; for (let o = 0; o < n; o++) { v += k * vnoise(x * f, y * f, s + o * 17); k *= 0.5; f *= 2.03; } return v / (1 - 0.5 ** n); };
// сторона клетки в точках экрана: мелкая, но клеток на листе — не больше MAX
export const cellOf = (W, H) => Math.max(SB.CELL, Math.sqrt(W * H / SB.MAX));
const reach = (x, y, s) => { const dy = y - s.y; return Math.hypot(x - s.x, dy * (dy > 0 ? SB.DOWN : SB.UP)) * (s.fly ? 1 : SB.FIRST); };      // огонь карабкается: вверх ближе, вниз дальше. Первый, у кнопки, идёт тише: иначе искрам нечего жечь
// искры: первая — кнопка; прочие ложатся врозь, каждая подальше от всех прежних. Мера листа — его высота. area — площадь в точках экрана: на большом листе искр больше; keep — где на рисунке городок
function sparksOf(at, aspect, area, seed, keep) {
  const S = [{ x: at[0] * aspect, y: at[1], t: 0, land: 0, fly: 0 }], n = Math.round(cl(area / SB.AREA, ...SB.FIRES)), far = Math.hypot(aspect, 1), free = (x, y) => !keep || Math.hypot(x - keep[0] * aspect, y - keep[1]) >= SB.KEEP;
  for (let k = 1; k <= n; k++) { let best = null, bd = -1; const see = (x, y, d) => { if (d > bd && free(x, y)) { bd = d; best = [x, y]; } };
    if (k > n - SB.LAST) { for (let j = 0; j <= 20; j++) for (let i = 0; i <= 28; i++) { const x = (0.02 + 0.96 * i / 28) * aspect, y = 0.03 + 0.94 * j / 20; see(x, y, Math.min(...S.map(s => reach(x, y, s)))); } }
    else for (let q = 0; q < 24 && (q < 6 || !best); q++) { const x = (0.03 + 0.94 * hash(k, q, seed)) * aspect, y = 0.05 + 0.9 * hash(q, k, seed + 5); see(x, y, Math.min(...S.map(s => Math.hypot(x - s.x, y - s.y))) * (0.72 + 0.28 * hash(k * 31, q, seed + 9))); }
    if (!best) break; const d = Math.hypot(best[0] - S[0].x, best[1] - S[0].y), fly = 0.24 + 0.72 * d / far + 0.16 * hash(k, 3, seed), land = SB.BURST + 0.26 * hash(k, 4, seed) + fly; S.push({ x: best[0], y: best[1], fly, land, t: land + 0.08 + 0.85 * hash(k, 6, seed) ** 2 }); }
  return S;
}
// карта: w × h клеток; at — где нажали (0…1 по ширине и по высоте); aspect — ширина к высоте; area — площадь листа в точках экрана
export function burnMap(w, h, at, aspect, area = w * h * SB.CELL ** 2, keep = null, seed = 7) {
  const n = w * h, b = new Float32Array(n), who = new Uint8Array(n), grain = new Uint8Array(n), crack = new Uint8Array(n), S = sparksOf(at, aspect, area, seed, keep);
  // скорость — такая, чтобы последний клочок ушёл к сроку: по редкой сетке, делением пополам
  const C = []; for (let j = 0; j <= 14; j++) for (let i = 0; i <= 20; i++) C.push(S.map(s => reach(i / 20 * aspect, j / 14, s))); let lo = 0.01, hi = 60; for (let q = 0; q < 26; q++) { const v = Math.sqrt(lo * hi); let last = 0; for (const D of C) { let m = 1e9; for (let k = 0; k < S.length; k++) m = Math.min(m, S[k].t + D[k] * v); last = Math.max(last, m); } if (last > SB.T * 0.92) hi = v; else lo = v; } const slow = lo;      // секунд на высоту листа
  // крупная рвань — по редкой сетке: она гладкая, а считать её в каждой клетке дорого
  const Q = 4, gw = Math.ceil(w / Q) + 2, gh = Math.ceil(h / Q) + 2, big = new Float32Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) big[j * gw + i] = fbm(i * Q / w * aspect * 5.2, j * Q / h * 5.2, seed, 4) - 0.5;
  let top = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5) / w * aspect, y = (j + 0.5) / h, gi = i / Q, gj = j / Q, i0 = Math.floor(gi), j0 = Math.floor(gj), u = gi - i0, v = gj - j0, k0 = j0 * gw + i0, B = (big[k0] * (1 - u) + big[k0 + 1] * u) * (1 - v) + (big[k0 + gw] * (1 - u) + big[k0 + gw + 1] * u) * v, fine = fbm(x * 21, y * 14, seed + 50, 3) - 0.5;      // волокно бумаги вдоль листа длиннее
    let q = 1e9, z = 0; for (let s = 0; s < S.length; s++) { const d = reach(x, y, S[s]), e = S[s].t + slow * Math.max(0, d * (1 + 1.1 * B) + 0.075 * fine * Math.min(1, d * 12)); if (e < q) { q = e; z = s; } }
    const k = j * w + i; b[k] = q; who[k] = z; top = Math.max(top, q); grain[k] = hash(i, j, seed + 99) * 255; crack[k] = 255 * cl(1 - Math.abs(vnoise(i / 5.5, j / 4.5, seed + 70) - 0.5) * 9);
  }
  // конец — ровно к сроку: после того как занялась последняя искра, время тянется или сжимается у всех разом — на гребнях, где сходятся два огня, ничего не рвётся
  const q0 = Math.max(...S.map(s => s.t)), f = (SB.T - q0) / Math.max(1e-6, top - q0); for (let k = 0; k < n; k++) if (b[k] > q0) b[k] = q0 + (b[k] - q0) * f;
  // крутизна: за сколько секунд огонь проходит клетку. Сглажена: у гребней, где сходятся два огня, иначе рвётся. Сперва по строкам, потом по столбцам
  const g0 = new Float32Array(n), g1 = new Float32Array(n), G = new Float32Array(n), R = 2; for (let j = 0; j < h; j++) { const u = Math.max(0, j - 2) * w, d = Math.min(h - 1, j + 2) * w; for (let i = 0; i < w; i++) { const x = b[j * w + Math.min(w - 1, i + 2)] - b[j * w + Math.max(0, i - 2)], y = b[d + i] - b[u + i]; g0[j * w + i] = Math.sqrt(x * x + y * y) / 4; } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, m = 0; for (let e = -R; e <= R; e++) { const x = i + e; if (x >= 0 && x < w) { s += g0[j * w + x]; m++; } } g1[j * w + i] = s / m; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, m = 0; for (let e = -R; e <= R; e++) { const y = j + e; if (y >= 0 && y < h) { s += g1[y * w + i]; m++; } } G[j * w + i] = Math.max(1 / 420, s / m); }
  return { w, h, b, G, grain, crack, who, S, aspect, step: slow / h * f, col: null, rim: new Int32Array(n), rims: 0 };
}
// кадр: в px (RGBA) — что лежит поверх листа: свет, ожог, огонь, пепел; в hole — где листа больше нет (альфа). Отдаёт, какая доля ещё не ушла. clock — часы мерцания: идут и тогда, когда огонь стоит; box — считать только в этой рамке [x0, y0, x1, y1]
export function burnFrame(M, t, px, hole, clock = t, box = null) {
  const { w, h, b, G, grain, crack, who, S, rim, col } = M, [x0, y0, x1, y1] = box || [0, 0, w, h], tick = Math.floor(clock * 4), far = M.step * SB.FAR, char = S.map(s => 3.4 * smooth((t - s.land) / 0.07) + (SB.CHAR - 3.4) * smooth((t - s.land) / 0.7)), glow = S.map(s => SB.GLOW * smooth((t - s.land) / 0.5)); let left = 0, r = 0;      // ожог и свет вокруг искры расходятся с той минуты, как она легла
  for (let j = y0; j < y1; j++) for (let k = j * w + x0, end = j * w + x1; k < end; k++) {
    const q = t - b[k], d = q / G[k], o = k * 4, s = who[k]; let c = null, a = 0, gone = 0;
    if (q < 0) { left++; const C = char[s], u = d > -C ? 1 + d / C : 0;
      if (u && (d > -3 || grain[k] < 255 * u * u * u)) { c = NIGHT; a = 255; if (crack[k] > 150 && d > -8.5 && hash(k, tick, 1) < 0.5 + d / 20) c = RED; }      // чернеет клетками, у самой кромки — уголь, и в трещинах у него жар
      else if (col) { const z = 1 + q / far; if (z > 0 && glow[s] > 0) { const e = glow[s] * z * z, m = u ? DIM[Math.min(3, (u * 2.6 + grain[k] * 0.0035) | 0)] : 1; px[o] = col[o] * (1 + e) * m; px[o + 1] = col[o + 1] * (1 + 0.8 * e) * m; px[o + 2] = col[o + 2] * (1 + 0.55 * e) * m; a = 255; } }      // огонь светит на рисунок, у кромки тот уже темнеет
      else if (u) { c = NIGHT; a = SOOT[(u * 255) | 0]; } }
    else if (d > SB.LACE) gone = 1;
    else { const g = grain[k] / 255, e = SB.EMBER * (0.6 + 0.9 * g); if (d < e) { c = CANDLE; a = 255; left++; rim[r++] = k; } else if (d < e + SB.RED * g) { c = RED; a = 255; left++; } else if (d < LACE[grain[k]]) { c = NIGHT; a = 255; left++; } else gone = 1; }      // нитка огня, внутри неё киноварь, дальше кружево
    if (c) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } px[o + 3] = a; hole[o + 3] = gone * 255;
  }
  M.rims = r; return left / (w * h);
}
const dot = (M, px, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= M.w || y >= M.h) return 0; const o = (y * M.w + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; return 1; };
// языки: от каждой горящей клетки вверх, сколько даёт шум; он общий на соседей — поэтому язык, а не щетина. Над верхней кромкой дыры они лижут бумагу; над нижней — стоят в самой дыре и потому ниже: за ними комната
export function flames(M, t, px, clock = t) {
  const { w, rim, rims, S, who, b } = M; let n = 0; for (let q = 0; q < rims; q++) { const k = rim[q], i = k % w, j = (k / w) | 0, v = vnoise(i / 5.2, j / 15 + clock * 2.4, 31) * 0.66 + vnoise(i / 2.1, j / 8 + clock * 3.7, 47) * 0.34, H = (v - 0.47) * 46 * smooth((t - S[who[k]].t) / 0.5) * (j > 3 && b[k - w * 4] < b[k] ? SB.LOW : 1); if (H < 1) continue;
    for (let e = 1; e <= H; e++) { const bend = Math.sin(clock * 3.6 + j * 0.16 + i * 0.05) * e * 0.14; if (dot(M, px, i + bend, j - e, e > H * 0.62 ? RED : CANDLE)) n++; } }
  return n;
}
// искры: вылетают из прожога у кнопки дугой и ложатся каждая на своё место; за каждой хвост — сплошной, не длиннее семи клеток. Столько же гаснет в воздухе. Видны над бумагой: в дыре (hole) уже комната
export function sparks(M, t, px, hole = null) {
  const { w, h, S, aspect } = M; let live = 0; const go = (x1, y1, fly, land, arch, die, big) => { const u = (t - land + fly) / fly; if (u < 0 || u > die) return; live++;
    const X = s => (S[0].x + (x1 - S[0].x) * s) / aspect * w, Y = s => (S[0].y + (y1 - S[0].y) * s - arch * 4 * s * (1 - s)) * h, x = X(u), y = Y(u), v = Math.max(0, u - 0.05), dx = x - X(v), dy = y - Y(v), l = Math.max(1, Math.hypot(dx, dy)), m = Math.min(7, l);
    for (let e = Math.floor(m); e >= 0; e--) { const a = x - dx / l * e, c = y - dy / l * e, i = Math.round(a), j = Math.round(c); if (i < 0 || j < 0 || i >= w || j >= h || (hole && hole[(j * w + i) * 4 + 3])) continue; const ink = e > m * 0.45 || (die < 1 && u > die - 0.1) ? RED : CANDLE; dot(M, px, a, c, ink); if (big && e < 2) { dot(M, px, a + 1, c, ink); dot(M, px, a, c + 1, ink); dot(M, px, a + 1, c + 1, ink); } } };
  for (let k = 1; k < S.length; k++) { const s = S[k], d = Math.hypot(s.x - S[0].x, s.y - S[0].y); go(s.x, s.y, s.fly, s.land, 0.07 + 0.17 * d / aspect, 1, true); }
  for (let k = 0; k < S.length; k++) { const a = hash(k, 1, 77) * 6.283, d = 0.16 + 0.5 * hash(k, 2, 77), fly = 0.5 + 0.6 * hash(k, 3, 77); go(S[0].x + Math.cos(a) * d, S[0].y + Math.sin(a) * d * 0.7, fly, SB.BURST + 0.5 * hash(k, 4, 77) + fly, 0.05 + 0.12 * hash(k, 5, 77), 0.5 + 0.4 * hash(k, 6, 77), false); }
  return live;
}
// пока мир собирается: из тлеющего прожога выскакивает искра и гаснет, не долетев. sec — сколько тлеет; дальше GROW секунд всё повторяется через каждые LICK: этим живёт лента
export function pops(M, sec, px) {
  const { w, h, S, aspect } = M, N = 3, E = SB.LICK / N; let live = 0; for (let k = Math.max(0, Math.floor((sec - 1.2) / E)); k <= sec / E; k++) { const r = k % N, u = (sec - (k + 0.55 * hash(r, 1, 91)) * E) / (0.45 + 0.4 * hash(r, 2, 91)); if (u < 0 || u > 1 || sec < 0.35) continue; live++; const a = (hash(r, 3, 91) - 0.5) * 2.4, d = 0.07 + 0.09 * hash(r, 4, 91);
    for (let q = 2; q >= 0; q--) { const s = Math.max(0, u - q * 0.05), x = (S[0].x + Math.sin(a) * d * s) / aspect * w, y = (S[0].y - Math.cos(a) * d * s + 0.11 * s * s) * h, c = q || u > 0.7 ? RED : CANDLE; dot(M, px, x, y, c); if (q < 2) { dot(M, px, x + 1, y, c); dot(M, px, x, y + 1, c); dot(M, px, x + 1, y + 1, c); } } } return live;
}
// лента тления (titleburn.js кладёт её на кнопку): GROW кадров огонь занимается, LICK кадров горит на месте по кругу. Рамка — всё, куда достают огонь у кнопки, его свет и искры
export const REEL = { GROW: 15, LICK: 15, COLS: 6 };
export function emberBox(M) {
  const { w, h, b, who, S, aspect } = M, x = S[0].x / aspect * w, y = S[0].y * h, end = SB.SMOULDER + M.step * SB.FAR; let x0 = x - 0.18 * h, x1 = x + 0.18 * h, y0 = y - 0.18 * h, y1 = y + 0.06 * h;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) if (!who[k] && b[k] < end) { if (i < x0) x0 = i; if (i >= x1) x1 = i + 1; if (j < y0) y0 = j; if (j >= y1) y1 = j + 1; }
  return [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0)), Math.min(w, Math.ceil(x1)), Math.min(h, Math.ceil(y1))];
}
export function emberFrame(M, f, px, hole, box) {
  const sec = f < REEL.GROW ? f / REEL.GROW * SB.GROW : SB.GROW + (f - REEL.GROW) / REEL.LICK * SB.LICK, t = smoulderAt(sec), [x0, y0, x1, y1] = box; burnFrame(M, t, px, hole, sec, box); for (let q = 0; q < M.rims; q++) { const k = M.rim[q]; if (hash(k, f, 5) < 0.38) { px[k * 4] = RED[0]; px[k * 4 + 1] = RED[1]; px[k * 4 + 2] = RED[2]; } } flames(M, t, px, sec * 1.6); pops(M, sec, px);      // нитка мерцает, как угли: огонь стоит на месте, но живой
  for (let j = y0; j < y1; j++) for (let k = j * M.w + x0, end = j * M.w + x1; k < end; k++) { const o = k * 4; if (hole[o + 3] && !px[o + 3]) { px[o] = NIGHT[0]; px[o + 1] = NIGHT[1]; px[o + 2] = NIGHT[2]; px[o + 3] = 255; } } return t;      // в прожоге мира ещё нет — ночь
}
// хлопья: отрываются от кромки, плывут вверх и гаснут; клетками, как и всё на листе. Кладутся прямо в px
export function flakes(M, t, px, n = 70, seed = 3) {
  const { w, h, b } = M; let live = 0; for (let k = 0; k < n; k++) {
    const i = Math.floor(hash(k, 1, seed) * w), j = Math.floor(hash(k, 2, seed) * h), u = t - b[j * w + i] - 0.06, life = 0.9 + 1.3 * hash(k, 3, seed); if (u < 0 || u > life) continue; live++; const z = 0.5 + hash(k, 4, seed);
    const x = i + w * (0.05 * Math.sin(u * 2.1 + k) * z + 0.03 * u * (hash(k, 5, seed) - 0.3)), y = j - h * (0.1 * u + 0.16 * u * u) * z, turn = Math.abs(Math.sin(k + u * (1.6 + 2 * hash(k, 7, seed)))), rw = Math.max(0.4, (0.3 + 1.7 * hash(k, 6, seed)) * z * (0.3 + 0.7 * turn)), rh = rw * 0.3, lit = u < 0.55 * hash(k, 8, seed), c = lit ? (u < 0.2 ? CANDLE : RED) : ASH, thin = (life - u) / 0.5;
    for (let v = Math.floor(y - rh); v <= y + rh; v++) for (let e = Math.floor(x - rw); e <= x + rw; e++) { if (e < 0 || v < 0 || e >= w || v >= h || (thin < 1 && hash(e, v, k) > thin)) continue; const o = (v * w + e) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; }
  } return live;
}
// ход: пока мир собирается, огонь у кнопки едва тлеет: за GROW секунд доходит до SMOULDER и дальше не идёт
export const smoulderAt = sec => { const k = cl(sec / SB.GROW); return SB.SMOULDER * k * (2 - k); };
// глаз проснувшегося: 1 — веки сомкнуты. Пока горит лист, он открыт, и комната видна в каждом прожоге; догорел последний клочок — веки смыкаются (к T + LID), и дальше пробуждение идёт своим расписанием (wakehouse.js)
export const eyeAt = t => { const v = 1 - smooth((t - SB.SMOULDER) / 0.6) * (1 - smooth((t - SB.T) / SB.LID)); return v < 0.002 ? 0 : v; };
