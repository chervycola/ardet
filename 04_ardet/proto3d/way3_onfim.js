// ═══════════════════════════════════════
// ОНФИМ — путь «Рука», станция 6 (кольцо 3, равнина, Новгород, около 1250). Замысел — weave/LINKS.md; общее для дорог — roadkit.js
//   Мальчик лет шести учил буквы на бересте и рисовал: всадник бьёт копьём врага, рядом подпись — его имя; чудовище с высунутым языком — «ѧзвѣре»; люди с руками-граблями. Береста семьсот
//   лет лежала в мостовой: улицу мостили плахами поверх старых плах, и за пятьсот лет вышло двадцать восемь ярусов.
//   Здесь эти двадцать восемь — лестница: ярус на ступень. Посередине, на своём ярусе, лежит береста; писало ещё воткнуто и дрожит от шагов — соскользнуло и процарапало всаднику лишний
//   палец. Пальцев от трёх до восьми: считать он ещё не научился. С верхнего яруса видно, что поляна за стопкой исцарапана тем же всадником в десять ростов, и пальцев у него столько же.
//   На бересте на конце копья лежит враг. На поляне врага нет: копьё доходит до стопки, на которой стоишь.
//   Стопка в огне только чернеет: мокрое дерево не горит, а чёрных ярусов в ней и до этого хватало.
//   Слова на бересте — только подлинные: грамота № 200 — «АБВГДЕЖЅЗИІК» и имя «ОНѲИМЄ»; № 199, донышко туеса — «поклоно ѿ ꙩнѳима ко данилѣ» в рамке и «ѧ звѣре»; люди без слов — с № 203 и 206 (en.wikipedia.org/wiki/Onfim,
//   прим. 29 — по gramoty.ru; пальцы «от трёх до восьми» — там же). Прориси мы не видели, только описания: фигуры и почерк — свои, пропорции и нелепость — по описанию. Куда скачет конь, источник не говорит: вправо.
//   Наше: береста в несколько раз крупнее настоящей, ярусы тоньше, сама лестница, лишние пальцы от шагов и всадник во всю поляну.
// Оси: +x — восток, +z — юг; начало — середина стопки. Лестница поднимается на юг, от дороги; срез — к поляне.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hit, sound } from './roadkit.js';
import { skin, handLines } from './ink.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// N — ярусов, H — толщина яруса, D — плаха поперёк (тридцать сантиметров, как были), W — полуширина улицы; BARK — ярус бересты, LAND — сколько плах на его площадке, TOP — на верхней
export const ON = { AT: [17520, 9433], N: 28, H: 2.2, D: 4.2, W: 22, BARK: 14, LAND: 4, TOP: 4 };
const LOGS = ON.N - 1 + ON.LAND - 1 + ON.TOP, Z0 = -LOGS * ON.D / 2, ZC = -Z0, BURNT = [4, 9, 12, 18, 24];
const FROM = Array.from({ length: ON.N }, (_, i) => i + (i > ON.BARK ? ON.LAND - 1 : 0));           // с какой плахи начинается ярус
const base = g => g(0, Z0 - 2) - 0.5, topOf = (g, i) => base(g) + (i + 1) * ON.H, tierAt = z => { const j = Math.floor((z - Z0) / ON.D); let i = ON.N - 1; while (i > 0 && FROM[i] > j) i--; return i; };
export function onfimFloor(x, z, g) { return Math.abs(x) > ON.W || z < Z0 || z > ZC ? undefined : topOf(g, tierAt(z)); }

// ── РИСУНОК ── ломаные, как ведёт рука: конь (спина, шея, морда — одной чертой), ноги гребёнкой, хвост, всадник, лицо, руки-грабли, копьё, враг
const ring = (cx, cy, r, a0 = 0.1, n = 11, sq = 1) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + k / n * TAU * 1.03, q = r * (1 + 0.07 * Math.sin(k * 2.3)); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q * sq]; });
// свободная рука всадника: у самого Онфима пальцев три; прочие — от шагов по плахам
const HAND = [9.1, 7.9], FINGERS = [[9.7, 8.75], [10.1, 8.02], [9.85, 7.2], [10.05, 8.45], [9.32, 8.95], [10.02, 7.58], [9.45, 6.98], [9.95, 8.66]];
const RIDER = [
  [[2.7, 3.9], [5, 4.15], [8.6, 3.95], [9.7, 5.2], [10.15, 6.35], [10.35, 7.05], [10.75, 6.4], [12.15, 5.6], [12.1, 5.05], [11.3, 5], [10.7, 5.1], [9.9, 3.3], [9.3, 2.7]],
  [[9.4, 2.75], [6.2, 2.6], [3, 2.75], [2.55, 3.3], [2.75, 3.95]],
  [[3.2, 2.8], [2.95, 1.4], [3.05, 0.05], [3.5, 0]], [[4.1, 2.75], [4.2, 1.2], [4.1, 0.1], [4.6, 0.05]], [[8, 2.7], [7.8, 1.3], [7.9, 0], [8.35, 0]], [[9, 2.7], [9.35, 1.3], [9.2, 0.05], [9.65, 0.1]],
  [[2.6, 3.6], [1.5, 3.1], [1.05, 1.9], [1.2, 0.9]], [[1.5, 3.1], [1.5, 1.9], [1.65, 1.2]],
  [[10.9, 5.95], [11.08, 5.8]], [[9.35, 4.85], [8.75, 5.35]], [[9.7, 5.4], [9.05, 5.95]], [[9.95, 6], [9.35, 6.55]],
  [[5.3, 7.5], [5.15, 5.8], [5.35, 4.1]], [[5.25, 7.5], [6.95, 7.45]], [[6.9, 7.45], [7.1, 5.7], [6.85, 4.05]], [[5.2, 5.25], [7.05, 5.1]],
  ring(6.1, 8.65, 1), [[5.68, 8.92], [5.82, 8.8]], [[6.4, 8.94], [6.54, 8.82]], [[6.12, 8.8], [6.05, 8.42], [6.2, 8.4]], [[5.75, 8.1], [6.45, 8.14]],
  [[5.3, 7.2], [3.1, 7.75]], ...[[2.35, 8.5], [2.05, 7.85], [2.3, 7.15]].map(p => [[3.1, 7.75], p]), [[6.9, 7.15], HAND], ...FINGERS.slice(0, 3).map(p => [HAND, p]),
  [[6.1, 4.05], [5.95, 1.75], [6.6, 1.6]],
];
const SPEAR = [2.1, 9.35, 8.62, -1.13];
const FOE = [
  [[6.6, -1.1], [9.9, -1]], [[6.6, -2], [9.9, -2.05]], [[9.9, -1], [9.95, -2.05]], [[6.6, -1.1], [6.55, -2]], ring(10.95, -1.5, 0.92, 2.6), [[10.76, -1.16], [10.88, -1.28]], [[10.8, -1.82], [10.92, -1.92]], [[11.35, -1.35], [11.4, -1.75]],
  [[6.6, -1.15], [4.9, -0.95], [4.75, -0.5]], [[6.6, -1.95], [4.95, -2.3], [4.8, -1.9]],
  [[9.5, -1], [10.6, -0.05]], ...[[10.85, 0.6], [11.3, 0.2], [11.25, -0.3]].map(p => [[10.6, -0.05], p]), [[9.3, -2.05], [9.7, -3.1]], ...[[9.25, -3.7], [9.8, -3.9], [10.35, -3.5]].map(p => [[9.7, -3.1], p]),
];
// всадник Онфима ломаными [[x, y], …]: x — вправо, y — вверх, ноль — у копыт, рост с копьём около десяти. foe — с врагом под копытами; fingers — сколько пальцев на свободной руке (3…8)
export function onfimLines({ foe = true, fingers = 3 } = {}) { return [...RIDER, ...FINGERS.slice(3, fingers).map(p => [HAND, p]), [[SPEAR[0], SPEAR[1]], [SPEAR[2], SPEAR[3]]], ...(foe ? FOE : [])].map(L => L.map(p => [...p])); }
// чудовище с донышка туеса: шея, острые уши, хвост кольцом, язык пером
const BEAST = [
  [[2.2, 3.1], [6.3, 3.2], [7.1, 4.6], [7.4, 6.2], [7.5, 7.1], [7.95, 6.3], [8.5, 6.35], [8.75, 7.15], [9, 6.1], [10.2, 5.55], [10.15, 5], [9, 4.95], [8.3, 4.4], [7.6, 2.3], [7.2, 1.9]], [[7.2, 1.95], [4.6, 1.75], [2.3, 1.9], [2.05, 2.5], [2.2, 3.1]],
  [[2.6, 1.9], [2.45, 0.1], [2.9, 0]], [[3.5, 1.8], [3.55, 0.1], [4, 0.05]], [[6.1, 1.85], [6, 0.1], [6.45, 0]], [[7, 1.9], [7.25, 0.05], [7.7, 0.1]],
  [[2.15, 2.9], [1.1, 3.4], [0.5, 4.5], [0.9, 5.6], [1.9, 5.7], [2.3, 4.9], [1.75, 4.35], [1.3, 4.75], [1.5, 5.1]], [[8.95, 5.85], [9.08, 5.75]],
  [[10.15, 5.25], [13.4, 5.5]], ...[11.1, 11.8, 12.5, 13.2].flatMap(x => [[[x - 0.35, 5.3], [x + 0.2, 6]], [[x - 0.35, 5.3], [x + 0.25, 4.65]]]),
];
// человечек: руки в стороны, вместо кистей грабли; a, b — сколько на них зубьев
const man = (x, k, a, b, s = 0) => { const P = [ring(0, 6.3, 0.85, 0.4 + s), [[-0.35, 6.5], [-0.25, 6.42]], [[0.25, 6.5], [0.35, 6.42]], [[-0.25, 5.9], [0.3, 5.92]], [[-0.75, 5.3], [0.8, 5.35], [0.95, 2.6], [-0.9, 2.55], [-0.75, 5.3]], [[-0.5, 2.55], [-0.6, 0], [-1, 0]], [[0.5, 2.6], [0.55, 0.05], [1, 0]]];
  for (const [sd, n] of [[-1, a], [1, b]]) { const h = [sd * 2.3, 5.9 + s * 0.5]; P.push([[sd * 0.78, 4.9], h]); for (let i = 0; i < n; i++) { const u = (i / Math.max(1, n - 1) - 0.5) * 2.1; P.push([h, [h[0] + sd * Math.cos(u) * 0.85, h[1] + Math.sin(u) * 0.95]]); } } return P.map(L => L.map(([u, v]) => [x + u * k, v * k])); };
// буквы, каких нет в прописях стен
const OLD = { Ѕ: [[3.2, 5.3, 2.2, 6, 0.8, 5.8, 0.3, 4.6, 1.2, 3.5, 2.6, 2.6, 3.1, 1.4, 2.2, 0.2, 0.9, 0, 0, 0.7]], І: [[0.3, 0, 0.3, 6]], Ѳ: [[1.1, 0, 0, 1.6, 0, 4.4, 1.1, 6, 2.7, 6, 3.8, 4.4, 3.8, 1.6, 2.7, 0, 1.1, 0], [0, 3, 3.8, 3]], Є: [[3.2, 5.2, 2, 6, 0.8, 5.4, 0, 3.6, 0, 2.2, 0.9, 0.5, 2.1, 0, 3.3, 0.7], [0, 3, 2.4, 3]],
  Ѧ: [[0, 0, 1.7, 6, 3.4, 0], [0.8, 2.6, 2.6, 2.6], [1.7, 2.6, 1.7, 0]], Ѿ: [[0, 4.4, -0.1, 1.6, 0.9, 0, 2, 0.5, 2.3, 2.6, 2.6, 0.5, 3.8, 0, 4.7, 1.4, 4.6, 4.4], [1.3, 6.9, 3.3, 6.9], [2.3, 6.9, 2.3, 5.3]], Ꙩ: [[1.1, 0, 0, 1.6, 0, 4.4, 1.1, 6, 2.7, 6, 3.8, 4.4, 3.8, 1.6, 2.7, 0, 1.1, 0], [1.8, 3.1, 2.1, 2.9]] };

// черта острием: лента без закруглений — на бересте их и нет. lines — ломаные в своих мерах; x, y — куда их ноль, k — мера
const scrawl = (m, at, lines, o, { x = 0, y = 0, k = 1, w = 0.15, n = 0.14 } = {}) => { const K = skin(m, at), A = m.st8(o); for (const L of lines) K.strip(L.map(([a, b]) => [x + a * k, y + b * k]), t => { const h = w * (0.58 - 0.16 * t); return [h, h]; }, n, A); };
// строка: буквы прописями, рука ведёт вразнобой
const scribe = (m, at, text, o, { x, y, h, fit, seed }) => { const q = { forms: OLD, seed, dance: 0.8, size: 0.1 }; let r = handLines(text, h, q); if (r.w > fit) r = handLines(text, h * fit / r.w, q); scrawl(m, at, r.lines, o, { x, y, w: h * 0.17 }); };

// ── СТОПКА ── ярус: торцы плах по бокам, первая плаха — ступень; сзади срез: длинный бок последней плахи и под ним торцы трёх лаг. Горелые ярусы чёрные
const HALF = [[-1, 2.1], [-0.84, 0.95], [-0.34, 0.16], [0.34, 0.16], [0.84, 0.95], [1, 2.1]], SEC = [-1, -0.42, 0.26, 1];                                                           // плаха не по линейке: комель толще, середина просела
const nose = (i, j, k) => [(roll(j + k * 3, i) - 0.5) * 0.7 + (i % 2 ? 1 : -1) * SEC[k] * 0.3, -0.34 * roll(j * 5 + k, i + 9) - 0.12 * (i % 3) * (1 + SEC[k])];
function plank(m, i, j, y0, y1, z, tone, front) {
  const { D, W } = ON, top = { ...T(cl(tone + 0.08 * (roll(j, i) - 0.5))), id: m.id() }, lip = { ...T(tone + 0.08), id: m.id() }, under = { ...T(tone * 0.5), id: m.id() };
  for (let k = 0; k < 3; k++) { const xa = SEC[k] * W, xb = SEC[k + 1] * W, [za, ya] = nose(i, j, k), [zb, yb] = nose(i, j, k + 1), A = [xa, y1 + ya, z + 0.25 + za], B = [xb, y1 + yb, z + 0.25 + zb];
    m.quad([xa, y1, z + D], [xb, y1, z + D], [xb, y1 - 0.02, z + 1.5 + zb], [xa, y1 - 0.02, z + 1.5 + za], top); m.quad([xa, y1 - 0.02, z + 1.5 + za], [xb, y1 - 0.02, z + 1.5 + zb], B, A, { ...top, id: lip.id });
    if (front) { const C0 = [xa, y0 + 0.75, z + 0.12 + za], C1 = [xb, y0 + 0.75, z + 0.12 + zb]; m.quad(B, A, C0, C1, lip); m.quad(C1, C0, [xa, y0 - 0.1, z + 1.3], [xb, y0 - 0.1, z + 1.3], under); } }
}
export function buildStack(m, g, o = {}) {
  const { N, H, D, W } = ON, y00 = base(g), low = Math.min(...[-1, 1].flatMap(s => [Z0, 0, ZC].map(z => g(s * W, z)))) - 2;
  m.box(-W + 1, low, Z0 + 1, W - 1, y00, ZC - 1, { ...T(0.14), skip: 'ud' });
  for (let i = 0; i < N; i++) {
    const y0 = y00 + i * H, y1 = y0 + H, j0 = FROM[i], next = i < N - 1 ? FROM[i + 1] : LOGS, burnt = BURNT.includes(i), tone = burnt ? 0.03 : mix(0.1, 0.24, i / (N - 1)), end = burnt ? 0.05 : mix(0.3, 1, i / (N - 1)), id = m.id(), bk = { ...NIGHT, id: m.id() }, za = Z0 + j0 * D;
    for (const s of [-1, 1]) { const x = s * (W - 1); m.quad(...(s > 0 ? [[x, y0, ZC], [x, y0, za + 0.6], [x, y1, za + 0.6], [x, y1, ZC]] : [[x, y0, za + 0.6], [x, y0, ZC], [x, y1, ZC], [x, y1, za + 0.6]]), bk);
      for (let z = za, n = 0; z < ZC - 1; n++) { let w = n < next - j0 ? D : 4 + 2.6 * roll(i * 3 + n, s + 5); if (z + w > ZC - 2.4) w = ZC - z; const c = z + w / 2, r = w / 2 - 0.12, xx = s * (W + 0.9 * (roll(n, i + (s > 0 ? 7 : 19)) - 0.35)), P = HALF.map(([a, b]) => [xx, y0 + b, c + a * r]); m.poly(s > 0 ? P.reverse() : P, T(cl(end * (0.8 + 0.4 * roll(n, i + 40))), { id })); z += w; } }
    for (let j = j0; j < next; j++) plank(m, i, j, y0, y1, Z0 + j * D, tone, j === j0);
    m.quad([W, y0 + 0.75, ZC], [-W, y0 + 0.75, ZC], [-W, y1, ZC], [W, y1, ZC], T(tone + 0.05, { id: m.id() })); m.quad([W, y0, ZC - 0.9], [-W, y0, ZC - 0.9], [-W, y0 + 0.75, ZC], [W, y0 + 0.75, ZC], bk);
    for (const x0 of [-14, 0.6, 13.5]) { const x = x0 + 2.4 * (roll(i, x0 + 30) - 0.5), r = 0.95; m.poly(Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU; return [x - Math.cos(a) * r, y0 + 0.35 + Math.sin(a) * r, ZC + 0.12]; }), T(cl(end), { id })); }
  }
  // первый ярус уходит под траву к дороге: плахи через одну, верх вровень с землёй
  for (let k = 0; k < 6; k++) { const z = Z0 - 5 - k * 5.4 - 2 * roll(k, 2), a = 0.16 * (roll(k, 3) - 0.5), w = 21 - 2.2 * k - 6 * roll(k, 5), x = 6 * (roll(k, 6) - 0.5) - k * 1.1; m.push().move(x, g(x, z) + 0.35, z).rotY(a).rotZ(0.03 * (roll(k, 7) - 0.5)); m.box(-w, -1, -1.9, w, 0.25, 1.9, T(0.2 + 0.1 * roll(k, 8))); m.pop(); }
  barks(m, g, o.hot);
  if (!o.live || o.hot) { stylus(m, g, fingers(), 1, 0); if (fingers() > 3) more(m, g, fingers(), 1); }
  return m;
}

// ── БЕРЕСТА ── лист белый, край рваный, в чечевичках; at(u, v, n) — точка листа: u вправо, v вверх для того, кто поднимается
const LIE = { x: 8.6, z: Z0 + (ON.BARK + 1.95) * ON.D, a: 0.13, k: 0.68, u: -5.35, v: -2.35 }, SHEET = { w: 12, h: 11.6 };
const lying = (g, L, up = 0.16) => { const y = topOf(g, ON.BARK) + up, c = Math.cos(L.a), s = Math.sin(L.a); return (u, v, n = 0) => { const e = Math.max(0, Math.abs(u) - 5), lift = e * e * 0.5; return [L.x - u * c - v * s, y + lift + n, L.z + v * c - u * s]; }; };
// top(u), low(u) — верхний и нижний край на доле ширины; испод виден там, где край завернулся
function leaf(m, at, w, n, low, top, o) { const X = Array.from({ length: n + 1 }, (_, k) => -w / 2 + w * k / n), back = { ...o, tone: 0.5, code: 0 }; for (let k = 0; k < n; k++) { const a = X[k], b = X[k + 1], q = d => [at(a, low(k, a), d), at(b, low(k + 1, b), d), at(b, top(k + 1, b), d), at(a, top(k, a), d)]; m.quad(...q(0), o); if (k < 2 || k > n - 3) m.quad(...q(-0.12).reverse(), back); } }
const specks = (m, at, w, h, n, seed) => { const o = T(0.4, { id: m.id() }); for (let i = 0; i < n; i++) { const x = (roll(i, seed) - 0.5) * w * 0.94, y = (roll(i, seed + 1) - 0.5) * h * 0.9, l = 0.2 + 0.5 * roll(i, seed + 2); m.quad(at(x - l, y - 0.035, 0.1), at(x + l, y - 0.035, 0.1), at(x + l, y + 0.035, 0.1), at(x - l, y + 0.035, 0.1), o); } };
export const LETTERS = ['АБВГДЕЖЅЗИІК', 'ОНѲИМЄ', 'ПОКЛОНОѾꙨН', 'ѲИМАКОДАНИЛѢ', 'ѦЗВѢРЕ'];
// береста горит с краёв: после пожара лист прежний, а кайма чёрная и съеденная
function charred(m, at, w, h, seed, low, top) { const o = { ...NIGHT, id: m.id() }, n = 26; for (const [f, s] of [[low, 1], [top, -1]]) for (let k = 0; k < n; k++) { const a = -w / 2 + w * k / n, b = a + w / n, e = q => 0.35 + 1.5 * roll(q, seed) ** 2 + 1.1 * Math.max(0, Math.abs(q / n - 0.5) * 2 - 0.72) * h * 0.5; const A = [f(a), f(a) + s * e(k)], B = [f(b), f(b) + s * e(k + 1)], q = [at(a, A[0], 0.12), at(b, B[0], 0.12), at(b, B[1], 0.12), at(a, A[1], 0.12)]; m.quad(...(s > 0 ? q : q.reverse()), o); } }
function barks(m, g, hot = false) {
  const at = lying(g, LIE), id = m.id(), ink = { ...NIGHT, id: m.id() }; leaf(m, at, SHEET.w, 18, k => -SHEET.h / 2 + 0.5 * roll(k, 3), k => SHEET.h / 2 - 0.5 * roll(k, 4) - (k > 15 ? (k - 15) * 0.5 : 0), { ...BONE, id }); specks(m, at, SHEET.w, SHEET.h, 26, 5); if (hot) charred(m, at, SHEET.w, SHEET.h, 61, () => -SHEET.h / 2, () => SHEET.h / 2);
  const q = { x: LIE.u, y: LIE.v, k: LIE.k }; scrawl(m, at, onfimLines(), ink, { w: 0.15, ...q });
  scribe(m, at, LETTERS[0], ink, { x: -0.55, y: 4.5, h: 0.74, fit: 5.5, seed: 21 }); scribe(m, at, LETTERS[1], ink, { x: 2.35, y: 2.75, h: 0.8, fit: 3.2, seed: 22 });
  tongues(m, g);
  // донышко туеса: рамка с поклоном, под ней чудовище
  const L2 = { x: -10.8, z: Z0 + (ON.BARK + 1.7) * ON.D, a: -0.22 }, a2 = lying(g, L2, 0.12), oval = u => 4.6 * Math.sqrt(Math.max(0.004, 1 - (u / 5.25) ** 2)); leaf(m, a2, 10.4, 16, (k, u) => -oval(u), (k, u) => oval(u), { ...BONE, id: m.id() }); specks(m, a2, 7, 6, 14, 9); if (hot) charred(m, a2, 10.4, 7, 67, u => -oval(u), u => oval(u)); const in2 = { ...NIGHT, id: m.id() };
  scrawl(m, a2, [[[-2.6, 1.6], [2.7, 1.7], [2.75, 3.3], [-2.65, 3.25], [-2.6, 1.6]]], in2, { w: 0.11 }); scribe(m, a2, LETTERS[2], in2, { x: -2.3, y: 2.55, h: 0.56, fit: 4.7, seed: 31 }); scribe(m, a2, LETTERS[3], in2, { x: -2.3, y: 1.8, h: 0.56, fit: 4.7, seed: 32 });
  scrawl(m, a2, BEAST, in2, { w: 0.14, x: -4.1, y: -2.5, k: 0.52 }); scribe(m, a2, LETTERS[4], in2, { x: -1.5, y: -3.6, h: 0.66, fit: 3.4, seed: 33 });
}

// листы того же яруса торчат из боков и среза и свесились наружу: на них человечки. turn — куда смотрит бок, along — где на нём
const SOUTH = 0, EAST = Math.PI / 2, WEST = -Math.PI / 2, OUT = 2.3;                          // OUT — на сколько лист выходит за торцы, прежде чем свеситься
function tongue(m, g, turn, along, w, len, seed, art) {
  const y = topOf(g, ON.BARK) + 0.12, off = turn === SOUTH ? ZC : ON.W, id = m.id(), white = { ...BONE, id }, back = { ...T(0.5), id }, X = k => -w / 2 + w * k / 4, sag = u => 0.35 * Math.cos(u / w * Math.PI);
  // u — вправо для смотрящего, v — вниз от перегиба, n — к смотрящему
  const at = (u, v, n = 0) => [u, y - 0.5 - v, off + OUT + 0.5 * Math.sin(v / len * 2.4) + sag(u) + n], lay = (u, d, n = 0) => [u, y - (d > OUT - 0.8 ? 0.22 : 0) + n, off - 1.5 + d];
  m.push().rotY(turn).move(along, 0, 0);
  for (let c = 0; c < 4; c++) { const a = X(c), b = X(c + 1), e = k => len - 0.8 * roll(k, seed); m.quad(lay(a, OUT + 1), lay(b, OUT + 1), lay(b, 0), lay(a, 0), white); m.quad(at(a, 0), at(b, 0), lay(b, OUT + 1), lay(a, OUT + 1), white);
    for (let r = 0; r < 3; r++) { const v0 = [0, 0.36, 0.7][r] * len, lo = k => (r < 2 ? [0.36, 0.7][r] * len : e(k)); m.quad(at(a, lo(c)), at(b, lo(c + 1)), at(b, v0), at(a, v0), white); m.quad(at(b, lo(c + 1), -0.12), at(a, lo(c), -0.12), at(a, v0, -0.12), at(b, v0, -0.12), back); } }
  if (art) art((u, v, n = 0) => at(u, len - v, n), { ...NIGHT, id: m.id() }); m.pop();
}
function tongues(m, g) {
  // человечек с поднятыми руками: на одной четыре пальца, на другой три; рядом — недорисованный и зачёркнутый (грамота 203)
  tongue(m, g, WEST, 21, 9, 7.6, 3, (at, o) => { scrawl(m, at, man(2.7, 0.88, 3, 4), o, { x: -4.4, y: 1.1, w: 0.18 }); scrawl(m, at, [ring(6.5, 5.6, 0.75, 1), [[5.9, 4.7], [5.8, 2.7], [7.2, 2.6]], [[5.2, 6.5], [7.6, 1.8]], [[5.1, 2.2], [7.7, 6.2]], [[5.4, 5.2], [7.8, 3.5]]], o, { x: -4.4, y: 1.1, w: 0.18 }); });
  tongue(m, g, WEST, -4, 4.6, 4.6, 8, null);
  // ряд человечков: у кого зубьев три, у кого восемь (грамота 206)
  tongue(m, g, EAST, -30, 14, 7, 5, (at, o) => { [[1.6, 3, 5], [4.9, 5, 3], [8.3, 8, 4], [11.7, 3, 6]].forEach(([x, a, b], i) => scrawl(m, at, man(x, 0.7 + 0.07 * (i % 2), a, b, 0.2 * i), o, { x: -6.7, y: 1.1 + 0.25 * (i % 2), w: 0.15 })); });
  tongue(m, g, EAST, 5, 4.4, 5.6, 9, null);
  tongue(m, g, SOUTH, -8, 7.6, 7.4, 6, (at, o) => scrawl(m, at, man(3.7, 0.86, 7, 3, 0.3), o, { x: -3.7, y: 1, w: 0.18 }));
}

// ── ПИСАЛО ── костяное, потемневшее от рук, с лопаткой на верхнем конце; воткнуто там, где кончается последний палец, и отклонено от руки — счёт пальцев не заслоняет. Дрожит от шагов по плахам, а раз за проход соскальзывает — и у всадника палец лишний
const KEY = 'ardet3d_onfim', BASE = 3; let have = null;
export const fingers = () => { if (have === null) { have = BASE; try { const v = +localStorage.getItem(KEY); if (v >= BASE && v <= FINGERS.length) have = Math.floor(v); } catch (e) { /* не помнится */ } } return have; };
const keep = n => { have = n; try { localStorage.setItem(KEY, String(n)); } catch (e) { /* не помнится */ } };
const onBark = p => [LIE.u + LIE.k * p[0], LIE.v + LIE.k * p[1]], reach = (n, k) => { const f = FINGERS[n - 1]; return [mix(HAND[0], f[0], k), mix(HAND[1], f[1], k)]; };
function stylus(m, g, n, k, sway) {
  const at = lying(g, LIE), p = at(...onBark(reach(n, k)), 0.1), o = { ...T(0.52), id: m.id() };
  m.push().move(...p).rotY(LIE.a).rotZ(0.74 + sway).rotX(0.3 + sway * 0.4).scale(0.74);
  m.lathe([[0.02, 0], [0.16, 0.7], [0.22, 2.2], [0.24, 4.4], [0.16, 5.3], [0.3, 5.5], [0.3, 5.7], [0.14, 5.9]], 6, { ...o, smooth: true }); m.taper(-0.14, -0.1, 0.14, 0.1, 5.9, -0.62, -0.09, 0.62, 0.09, 6.5, o); m.taper(-0.62, -0.09, 0.62, 0.09, 6.5, -0.78, -0.05, 0.78, 0.05, 7.9, o); m.pop();
}
// лишние пальцы: на бересте и на поляне; k — насколько процарапан последний
const stock = new Map(), part = (key, g, f) => { let q = stock.get(key); if (!q || q.g !== g) { q = new Mesh(); q.g = g; f(q); stock.set(key, q); } return q; };
function more(m, g, n, k) {
  const at = lying(g, LIE), ink = { ...NIGHT, id: 249 }; scrawl(m, at, Array.from({ length: n - BASE }, (_, i) => [HAND, reach(BASE + 1 + i, i === n - BASE - 1 ? Math.max(0.05, k) : 1)]), ink, { w: 0.15, x: LIE.u, y: LIE.v, k: LIE.k });
  m.stamp(part('пальцы' + n, g, q => { const V = eyeAt(g); for (let i = BASE; i < n; i++) furrow(q, g, V, [HAND, FINGERS[i]], 0.2, DARK, LITE, 40 + i); }), { keep: true });
}
// скрип острия по бересте
const SCRATCH = [0.6, b => b.hiss(0.8, 1500, 5600, 0.42, 0, 0.08, 1.3, 46).grit(0.4, 16, 1700, 4200, 3, 0.4)];
const SLIP = 0.55, NEAR = 11;                                                               // за сколько секунд ведёт палец; с какого яруса писало соскальзывает — береста уже перед глазами
export function liveOnfim(m, tk, E, g, mem) {
  const t = tk / 60, y = onfimFloor(E.x, E.z, g), on = y !== undefined && Math.abs(E.y - 21 - y) < 6, i = on ? tierAt(E.z) : -1; if (mem.armed === undefined) { mem.armed = true; mem.at = -9; mem.amp = 0; mem.slip = -9; mem.knock = -9; }
  if (on && i !== mem.i && (E.vel || 0) > 4) {                                              // шагнул на другую плаху: стопка отдаёт, и писало дрожит — тем сильнее, чем ближе
    const near = cl(1 - Math.abs(i - ON.BARK) / 11); mem.amp = Math.max(mem.amp * Math.exp(-(t - mem.at) * 1.4), 0.05 + 0.13 * near); mem.at = t;
    if (t - mem.knock > 0.3) { mem.knock = t; hit(E, 'plank', E.x, E.z, { lv: 0.03, rate: mix(0.62, 1.2, i / (ON.N - 1)), soft: mix(2.2, 1, i / (ON.N - 1)) }); }   // нижние ярусы сырые — глухо, верхние звонче
    if (mem.armed && (i === NEAR || i === ON.BARK + 5) && !E.paper && !E.seam && fingers() < FINGERS.length) { mem.armed = false; mem.slip = t; keep(fingers() + 1); sound(E, 'береста', SCRATCH, LIE.x, LIE.z, { lv: 0.07, R: 160 }); }
  }
  if (on && i >= ON.N - 3 || (!on && Math.hypot(E.x, E.z) > 160)) mem.armed = true;         // дошёл доверху или ушёл — в другой раз соскользнёт снова
  mem.i = i; const n = fingers(), k = smooth((t - mem.slip) / SLIP), a = (E.calm ? 0.35 : 1) * mem.amp * Math.exp(-(t - mem.at) * 1.4), d = Math.hypot(E.x, E.z); if (d > 1500) return;
  stylus(m, g, n, k, a > 0.004 ? a * Math.sin((t - mem.at) * 15) : 0); if (n > BASE) more(m, g, n, k);
}

// ── ПОЛЯНА ── тот же всадник бороздами по земле: разложен из точки, где глаз взошедшего. Борозда — тёмное дно и светлый отвал
const PIC = { S: 0.054, CX: 6.6, CY: 4.9, A: 29.8 * Math.PI / 180 }, SA = Math.sin(PIC.A), CA = Math.cos(PIC.A);
const eyeAt = g => [0, topOf(g, ON.N - 1) + 21, ZC - 6];
function onGround(g, V, x, y, up = 0.7) {
  const u = (x - PIC.CX) * PIC.S, v = (y - PIC.CY) * PIC.S, dx = -u, dy = -SA + v * CA, dz = CA + v * SA; if (dy > -0.03) return null;
  let a = 8, b = 8; const f = t => V[1] + dy * t - g(V[0] + dx * t, V[2] + dz * t) - up; for (; b < 760; b += 10) { if (f(b) < 0) break; a = b; } if (b >= 760) return null;
  for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (f(c) < 0) b = c; else a = c; } const t = (a + b) / 2; return [V[0] + dx * t, V[1] + dy * t, V[2] + dz * t, t];
}
function furrow(m, g, V, L, w, dark, lite, seed) {
  const P = []; for (let k = 0; k + 1 < L.length; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1], n = Math.max(1, Math.ceil(Math.hypot((x1 - x0) * 2, (y1 - y0) * 8) / 1.3)); for (let i = k ? 1 : 0; i <= n; i++) P.push([mix(x0, x1, i / n), mix(y0, y1, i / n)]); }
  const N = P.length, Q = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(N - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = nx * 0.5 - ny > 0 ? 1 : -1, h = w * (0.8 + 0.4 * roll(k, seed)); return [-0.5, 0.2, 0.62].map(q => onGround(g, V, p[0] + nx * s * h * q, p[1] + ny * s * h * q)); });
  for (let k = 0; k + 1 < N; k++) { const a = Q[k], b = Q[k + 1]; if ([...a, ...b].some(q => !q) || Math.abs(a[0][3] - b[0][3]) > 60) continue; for (const [i, o] of [[0, dark], [1, lite]]) { const q = [a[i], a[i + 1], b[i + 1], b[i]].map(p => [p[0], p[1], p[2]]), up = (q[1][2] - q[0][2]) * (q[3][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[3][2] - q[0][2]); m.poly(up > 0 ? q : q.reverse(), o); } }
}
const DARK = { ...NIGHT, id: 251 }, LITE = { ...BONE, id: 252 };
export function buildField(m, g) {
  const V = eyeAt(g); RIDER.forEach((L, i) => furrow(m, g, V, L, 0.2, DARK, LITE, i));
  const [x0, y0, x1, y1] = SPEAR, k = 1.9; furrow(m, g, V, [[x0, y0], [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]], 0.24, DARK, LITE, 77);        // копьё — дальше, чем на бересте: до самой стопки
  return m;
}
const FEET = (() => { const out = [], W = ON.W; for (let j = 2; j < LOGS; j += 3) { const j1 = Math.min(LOGS, j + 3), top = 4 + (tierAt(Z0 + (j1 - 0.5) * ON.D) + 1) * ON.H; for (const s of [-1, 1]) out.push([...(s > 0 ? [W - 0.5, W + 4] : [-W - 4, -W + 0.5]), +(Z0 + j * ON.D).toFixed(1), +(Z0 + j1 * ON.D + (j1 === LOGS ? 4 : 0)).toFixed(1), top]); } out.push([-ON.W - 4, ON.W + 4, ZC - 0.5, ZC + 4, 4 + ON.N * ON.H]); return out; })();
export const ROWS = [
  ['path_onfim', ON.AT, { stone: true }, buildStack, 1, [0, 0], FEET, [-34, 34, Z0 - 12, ZC + 14], { live: liveOnfim, lives: [], floor: onfimFloor, floorBox: [-ON.W, ON.W, Z0, ZC], ledge: true, step: 'wood', view: [170, 6] }],
  ['path_onfim_field', ON.AT, { stone: true, of: 'path_onfim' }, buildField, 1, [0, 0], [], [-130, 130, ZC + 14, ZC + 330], { clears: [[110, 240, 235, 340]] }],
];
export const KEYS = [KEY];
