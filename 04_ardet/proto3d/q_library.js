// ═══════════════════════════════════════
// РАЗРУШЕННАЯ БИБЛИОТЕКА — слова места: src/content/looks.js:133, relooks.js:76; дело — useActions.js archive. Пожар — как в ИНИОНе в ночь на 31 января 2015 года: четырнадцать миллионов единиц, короткое
// замыкание, тушили водой (надписи — townink.js library).
//   Кто и чем: храм каталога — ионический портик, за ним стеллажи в девять полок; кровли нет, сквозь пролом видно зал: винтовая лестница ведёт к верхним стеллажам, а пола под ними не осталось.
//   Второе дно: книги на полках уцелели как попало. Но полка подписана «3.14», книг на ней три, на следующей одна, дальше четыре, одна, пять, девять — и так по всем стеллажам. Пустая — одна, «Архив».
//   «Мох читает»: под обломанной колонной раскрытая книга, мох прошёл левую страницу до конца и остановился на правой посреди строки.
//   Книга другого цвета выглядывает из ряда на ладонь. Подошёл — уходит заподлицо; отошёл или отвернулся — выглянула. В красный полдень весь мир её цвета — прятаться незачем. Сгорел ряд — стоит одна, на виду.
// Мера — мира; строка таблицы ×2,4, сборщик делит на K. x — восток, y — вверх, z — юг; ноль — середина подошвы. Чистый модуль (test/q_library.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU } from './inks.js';
import { PAINT, write, skin } from './ink.js';
import { TOWN_INK } from './townink.js';
import { panelWall, rebar, heap, dice, FLAT } from './ruinkit.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

// ── МЕРЫ ── F — пол портика, H — низ балки; колонны — по шагу 38,4, пятая обломана; BAY — стеллажи между ними: [от, до]; ROW — полка от полки
export const K = 2.4, LIB = { X0: -116.4, X1: 121.2, D: 72, F: 21.6, H: 135.8, CZ: -7.2, R0: 7.2, R1: 6, COLS: [-91.2, -52.8, -14.4, 24, 100.8], STUMP: 62.4 }, BAY = [[-82.8, -61.2], [-44.4, -22.8], [-6, 15.6], [70.8, 92.4]], ROW = 12, SHELF = { z0: -24, z1: -15.6 };
const { X0, X1, D, F, H, CZ, R0, R1 } = LIB;
const I = (m, t, q) => ({ tone: t, code: 0, emis: 0, id: m.id(), ...q }), L = (m, t = 1) => I(m, t, { emis: 0.1 }), BLACK = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };
const at = (m, x, y, z, fn, ry = 0, rx = 0, rz = 0) => { m.push().move(x, y, z); if (ry) m.rotY(ry); if (rx) m.rotX(rx); if (rz) m.rotZ(rz); fn(); m.pop(); }, Q = (m, x0, y0, x1, y1, z, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);

// ── КОЛОННА ── аттическая база, ствол с припухлостью: штрих идёт вдоль, каннелюрой; ионическая капитель: подушка с завитками
export function shaft(m, h0, h1, { r0 = R0, r1 = R1, slant = 0, dir = 0, n = 14, tone = 0.86 } = {}) {      // slant: 0 — ровно по шву барабана, больше — косой слом в сторону dir, null — без верха
  const P = [0, 0.33, 0.7, 1].map(u => [0, mix(h0, h1, u), 0]), R = u => r0 + (r1 - r0) * u + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.15)); m.tube(P, R, n, { ...L(m, tone), hatch: 'along' });
  if (slant === 0) m.poly(m.ring(n, h1, R(1) - 0.05), T(0.6));
  if (slant) { const o = I(m, tone, { emis: 0.1 }), r = R(1) - 0.05, P = (i, y) => { const a = i / n * TAU; return [Math.sin(a) * r, y ?? h1 + (1 + Math.cos(a - dir)) * r * slant, Math.cos(a) * r]; }; for (let i = 0; i < n; i++) m.quad(P(i, h1 - 0.1), P(i + 1, h1 - 0.1), P(i + 1), P(i), o); m.poly(Array.from({ length: n }, (_, i) => P(i)), T(0.6)); }
}
export function base(m, y = 0) { m.box(-10.2, y - 3, -10.2, 10.2, y + 3, 10.2, { ...T(0.62), skip: 'bd' }); m.push().move(0, y + 3, 0).lathe([[9.6, 0], [9.8, 1.4], [8.2, 3.2], [8.7, 4.8], [R0 + 0.3, 5.8]], 11, { smooth: true, ...L(m, 0.9) }).pop(); }
export function capital(m, y) {
  m.push().move(0, y, 0).lathe([[R1 + 0.5, 0], [R1 + 0.5, 1], [R1 + 2, 3.4]], 10, { smooth: true, ...L(m, 0.9) }).pop(); m.box(-10.4, y + 3.2, -8.2, 10.4, y + 6.4, 8.2, { ...T(0.8), skip: 'b' }); m.box(-9.4, y + 6.4, -9, 9.4, y + 8, 9, { ...T(0.92), skip: 'b' });
  for (const s of [-1, 1]) { const x = s * 9.6, v = y + 1.8, r = 4.2, n = 10, P = (a, q, z) => [x + Math.cos(a) * q, v + Math.sin(a) * q, z]; m.poly(Array.from({ length: n }, (_, i) => P(i / n * TAU, r, 8.5)), L(m, 0.95)); const o = I(m, 0.66); for (let i = 0; i < n; i++) m.quad(P(i / n * TAU, r, 8.5), P((i + 1) / n * TAU, r, 8.5), P((i + 1) / n * TAU, r, -8), P(i / n * TAU, r, -8), o);
    const S = skin(m, (a, b, c) => [x + s * a, v + b, 8.6 + c]), A = m.st8(BLACK), W = Array.from({ length: 15 }, (_, i) => { const t = i / 14, q = mix(3.5, 0.7, t), a = Math.PI / 2 - t * 8.6; return [Math.cos(a) * q, Math.sin(a) * q]; }); S.strip(W, t => [0.34 - 0.1 * t, 0.34 - 0.1 * t], 0, A); }
}
export const column = (m, x, z = CZ) => at(m, x, F, z, () => { base(m); shaft(m, 8.6, H - F - 8, { slant: null }); capital(m, H - F - 8); });

// мох: грань-земля, контура по краю у него нет. Шапка на обломке: сверху купол, по краю свисает языками
const GREEN = { tone: 0.36, code: C.GROUND, emis: 0.03 };
function hat(m) { const o = { ...GREEN, id: m.id() }, n = 14, P = (i, r, y) => { const a = i / n * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, drop = i => 23 - (i > 10 ? 1 : 1.4 + 5 * hh(i % n, 3, 19) ** 2); for (let i = 0; i < n; i++) { m.tri(P(i, 7.3, 23.3), P(i + 1, 7.3, 23.3), [0, 24.9, 0], o); m.quad(P(i, 7.5, drop(i)), P(i + 1, 7.5, drop(i + 1)), P(i + 1, 7.3, 23.3), P(i, 7.3, 23.3), o); } }

// ── СТУПЕНИ ── три ступени храма — по колено; перед полкой 3.14 врезана лестница в человеческий шаг. Левый край у неё отколот: кусок лежит во дворе, на нём блюдце (записка l30)
export const FLIGHT = { x0: -10, x1: 20, z0: 4.8, run: 4.2, N: 8 }, BAY314 = 2, ROW314 = 2, SPOT = [4.8, F + ROW * ROW314, -18];
function steps(m) {
  const X = [[-128.4, 133.2, 14.4], [-123.6, 128.4, 9.6], [-118.8, 123.6, 4.8]];
  X.forEach(([x0, x1, z], k) => { const y = k * 7.2, a = I(m, 0.66 + k * 0.05), b = I(m, 0.62 + k * 0.05); let x = x0, j = 0; while (x < x1 - 1) { const e = Math.min(x1, x + 20 + 14 * hh(j, k, 7)), dz = k !== 1 && hh(j, k, 9) < 0.14 ? 1.1 : 0; Q(m, x, y - (k ? 0 : 5), e, y + 7.2, z + dz, j % 2 ? a : b); x = e; j++; } m.quad([x0, y + 7.2, z], [x1, y + 7.2, z], [x1, y + 7.2, k < 2 ? z - 6 : -D], [x0, y + 7.2, k < 2 ? z - 6 : -D], T(0.78 - k * 0.1));
    for (const s of [-1, 1]) { const q = s < 0 ? x0 : x1, P = [[q, y - (k ? 0 : 5), -D], [q, y - (k ? 0 : 5), z], [q, y + 7.2, z], [q, y + 7.2, -D]]; m.poly(s < 0 ? P : P.reverse(), T(0.56)); } });
  m.quad([133.2, -5, -D], [-128.4, -5, -D], [-118.8, F, -D], [123.6, F, -D], T(0.58));
  const { x0, x1, z0, run, N } = FLIGHT, h = F / N; for (let i = 0; i < N; i++) { const z = z0 + run * (N - 1 - i), l = x0 + [0, 1.4, 5.6, 7.2, 3.4, 0.6, 0, 0][i], o = { ...T(0.7 + 0.08 * (i % 2)), skip: 'bd' }; m.box(l, -4, z, x1, (i + 1) * h, z + run, o); }
}

// ── БАЛКА, ФРОНТОН ── правая половина сошла; в тимпане — раскрытая книга
function top(m) {
  const seg = (x0, x1) => { for (const [y0, y1, z, t] of [[0, 3.6, 5.6, 0.62], [3.6, 7.2, 6.4, 0.7], [7.2, 11.2, 7.2, 0.78], [12.2, 18.4, 5.8, 0.5]]) Q(m, x0, H + y0, x1, H + y1, z, T(t)); m.box(x0, H + 11.2, 5, x1, H + 12.2, 8.4, { ...T(0.9), skip: 'b' }); m.quad([x0, H, -14], [x1, H, -14], [x1, H, 5.6], [x0, H, 5.6], T(0.4)); Q(m, x0, H, x1, H + 18, -14, T(0.34)); m.box(x0 - 1, H + 18.4, -15, x1 + 1, H + 22, 11, T(0.88));
    const S = skin(m, (u, v, n) => [u, H + v, 5.9 + n]), A = m.st8(I(m, 0.95)); for (let x = x0 + 2; x < x1 - 2.6; x += 5.2) S.bit(x + 1.3, 16.4, 1.3, 1.7, 0, A); };
  seg(X0, 41); seg(80, X1);
  // слом балки: камень уступом, прутья
  for (const [x, s] of [[41, 1], [80, -1]]) { const P = [[0, 0], [3, 0], [5, 6], [2, 9], [6, 14], [3, 22], [0, 22]].map(([a, b]) => [x + s * a, H + b]); const f = P.map(([a, b]) => [a, b, 5.4]), k = P.map(([a, b]) => [a, b, -14]); m.poly(s > 0 ? f : f.slice().reverse(), T(0.74)); for (let i = 1; i < 6; i++) m.quad(...(s > 0 ? [f[i - 1], k[i - 1], k[i], f[i]] : [k[i - 1], f[i - 1], f[i], k[i]]), T(0.66)); rebar(m, [x + s * 4, H + 8, -4], [s, -0.25, 0], [0, 8, 14], 4, 15, 5 + s); }
  // фронтон: A — вершина; скат, карниз по скату, тимпан в глубине
  const y0 = H + 22, AX = 2.4, AY = y0 + 31, xl = -121, slope = x => (x < AX ? y0 + (x - xl) / (AX - xl) * 31 : AY - (x - AX) * 0.252), brk = [[34, slope(34)], [30, slope(34) - 8], [37, y0 + 13], [33, y0 + 7], [42, y0]];
  m.poly([[xl + 6, y0], [42, y0], [33, y0 + 7], [37, y0 + 13], [30, slope(34) - 8], [34, slope(34)], [AX, AY]].map(([x, y]) => [x, y, 2.6]), T(0.4)); m.poly([[xl + 6, y0], [AX, AY], [34, slope(34)], [30, slope(34) - 8], [37, y0 + 13], [33, y0 + 7], [42, y0]].map(([x, y]) => [x, y, -13]), T(0.34));
  for (let i = 1; i < brk.length; i++) { const [a, b] = [brk[i - 1], brk[i]]; m.quad([b[0], b[1], 2.6], [b[0], b[1], -13], [a[0], a[1], -13], [a[0], a[1], 2.6], T(0.72)); }
  const rake = (x0, x1) => { const e = 5.4, A = slope(x0), B = slope(x1), o = T(0.84), u = T(0.5); m.quad([x0, A - e, 11], [x1, B - e, 11], [x1, B, 11], [x0, A, 11], o); m.quad([x0, A - e, 2.6], [x1, B - e, 2.6], [x1, B - e, 11], [x0, A - e, 11], u); m.quad([x0, A, 11], [x1, B, 11], [x1, B, -15], [x0, A, -15], T(0.7)); }; rake(xl, AX); rake(AX, 26);
  { const z = 3.2, o = I(m, 0.95), c = I(m, 0.3), P = s => [[0, 0], [7, 2], [14, 2], [21, 0], [21, 11.4], [14, 13.8], [7, 13.8], [0, 11.6]].map(([a, b]) => [AX + s * (a + 0.5), y0 + 5.4 + b, z + (a > 2 && a < 18 ? 1.6 : 0)]); m.poly(P(1), o); m.poly(P(-1).reverse(), o); for (const s of [-1, 1]) m.quad([AX + s * 22.4, y0 + 3.4, z - 0.2], [AX, y0 + 3.4, z - 0.2], [AX, y0 + 5.4, z], [AX + s * 22.4, y0 + 5.4, z], c); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = AX + s * 2.6, b = AX + s * (i ? 18 : 13), y = y0 + 17 - i * 2.7; Q(m, Math.min(a, b), y - 1, Math.max(a, b), y, z + 1.75, c); } }
  // обломок фронтона сполз на правый угол ступеней
  at(m, 117, 5.4, 15, () => { const f = [[-20, 0], [17, 0], [13, 5], [16, 9.6], [-20, 1.6]], o = T(0.62); m.poly(f.map(([x, y]) => [x, y, 7]), o); m.poly(f.slice().reverse().map(([x, y]) => [x, y, -7]), T(0.4)); for (let i = 0; i < 5; i++) { const [a, b] = [f[i], f[(i + 1) % 5]]; m.quad([a[0], a[1], 7], [a[0], a[1], -7], [b[0], b[1], -7], [b[0], b[1], 7], T(i === 3 ? 0.84 : 0.72)); } m.poly([[-20, 1.6], [-20, 5], [15, 13], [16, 9.6]].map(([x, y]) => [x, y, 11]), T(0.86)); m.quad([-20, 1.6, 7], [-20, 1.6, 11], [16, 9.6, 11], [16, 9.6, 7], T(0.4)); m.quad([-20, 5, 11], [-20, 5, -8], [15, 13, -8], [15, 13, 11], T(0.74)); m.poly([[-20, 1.6, 11], [-20, 1.6, -8], [-20, 5, -8], [-20, 5, 11]], T(0.6)); const S = skin(m, (u, v, n) => [-20 + u, v, 7.1 + n]), A = m.st8(I(m, 0.3)); for (let i = 1; i < 7; i++) S.bit(i * 5, 0.9 + i * 0.16, 1.3, 0.9, 0, A); }, 0.24, 0.3, 0.16);
}

// ── СТЕНЫ ── без кровли; сзади — шесть высоких окон без стёкол, середина стены сошла, один зубец держит верхние стеллажи
const BACK = [[X0, 133], [-94, 129], [-76, 106], [-50, 92], [-22, 87], [6, 96], [24, 116], [29, 145], [62, 147], [68, 128], [84, 112], [100, 117], [X1, 134]];
function walls(m) {
  const lvl = x => { for (let i = 1; i < BACK.length; i++) if (x <= BACK[i][0]) return mix(BACK[i - 1][1], BACK[i][1], (x - BACK[i - 1][0]) / (BACK[i][0] - BACK[i - 1][0])); return 134; }, W = o => panelWall(m, { t: 5, y0: F, ink: T(0.2), back: T(0.78), brk: T(0.7), jamb: T(0.44), ...o }), WX = [-94, -61, -28, 5, 78, 102];
  W({ a0: X0, a1: X1, at: -D + 5, pts: BACK, holes: WX.map(x => ({ a0: x - 7, a1: x + 7, y0: 46, y1: 98 })) });
  { const S = skin(m, (u, v, n) => [-u, v, -D - 0.1 - n]), A = m.st8(BLACK); for (const x of WX) { const h = Math.min(34, lvl(x) - 106); if (h < 4) continue; S.fan([[-x - 7.2, 97.6], [-x + 7.2, 97.6], [-x + 10, 105], [-x - 9.6, 104]], 0, A); for (const [a, b, t, k] of [[-9.6, -3.4, -10.6, 0.5], [-5, 3.6, -1.6, 1], [1.6, 10, 8.4, 0.72]]) { const y = 104 + h * k * (0.75 + 0.25 * hh(x, a, 5)); S.fan([[-x + a, 103.6], [-x + b, 103.6], [-x + mix(b, t, 0.3), mix(104, y, 0.55)], [-x + t, y], [-x + mix(a, t, 0.7), mix(104, y, 0.5)]], 0, A); } } }      // над окнами копоть языками: горело изнутри
  for (const [x, s] of [[X0, -1], [X1, 1]]) { W({ along: 'z', a0: -D + 5, a1: -14, at: s < 0 ? x + 5 : x, pts: [[-D + 5, 133], [-46, 128], [-30, H], [-14, H]], holes: [-52, -29].map(z => ({ a0: z - 6, a1: z + 6, y0: 46, y1: 98 })), ink: T(s < 0 ? 0.2 : 0.4), back: T(s < 0 ? 0.5 : 0.2) }); for (const z of [-70, -42, -17]) m.box(Math.min(x, x + s * 2), F, z - 2.6, Math.max(x, x + s * 2), z < -60 ? 130 : H, z + 2.6, { ...T(0.6), skip: 'ud' }); m.box(Math.min(x, x + s * 2), H, -D, Math.max(x, x + s * 2), H + 7, -14, { ...T(0.66), skip: 'd' }); }
  for (const x of [-112, -77.5, -44.5, -11.5, 21, 62, 90, 117]) m.box(x - 3, F, -D - 2, x + 3, lvl(x) - 2, -D, { ...T(0.56), skip: 'fud' });
  m.quad([X0, F + 0.1, -14], [X1, F + 0.1, -14], [X1, F + 0.1, -D + 5], [X0, F + 0.1, -D + 5], T(0.24));
}

// ── СТЕЛЛАЖИ ── девять полок; сколько книг на какой — SHELVES: снизу вверх, точка — спёкшееся, 0 — пустая. Тот, что посередине, — с подписанной полки
export const SHELVES = ['.93238462', '.64338327', '..3141590', '.26535897'], UPPER = '950';
const lean = (b, i) => hh(b * 7 + i, 3, 17);
// где стоят книги полки: [от, толщина, рост, наклон] — от левой стойки; широкий просвет — где сгорело
export function booksAt(n, seed, w = 21.6) { const q = dice(seed), B = Array.from({ length: n }, () => [0, q(1.7, 2.35), q(7.8, 10.4), 0]), full = B.reduce((a, b) => a + b[1] + 0.12, 0), free = w - 0.8 - full; let x = 0.4, cut = n > 1 && free > 3 ? Math.floor(q(0.8, n - 0.2)) : n; if (n === 1) x += q(0, free); B.forEach((b, i) => { if (i === cut) x += Math.max(0, free - 2.4) * q(0.5, 1); b[0] = x; x += b[1] + 0.12; if (i === cut - 1 && free > 5 && i > 0) { b[3] = -q(0.16, 0.3); x += 2.2; } }); return B; }
export const SPY = { x: 1.9, w: 3, h: 10.4, d: 7.4, IN: 60, OUT: 76, WAIT: 2.4, AWAY: 1.3, PALM: 3.2 }, MATES = [[5.4, 2.2, 9.5, 0], [11.2, 2, 9, 0]];      // красный том: где стоит (от середины мира), мера; ближе IN — уходит в ряд, дальше OUT — выглядывает
function shelfRow(m, x0, y, z1, n, seed, far = false, B = booksAt(n, seed)) {
  for (const [dx, w, h, a] of B) { const t = hh(seed, dx, 5), o = t < 0.62 ? I(m, 0.1 + 0.2 * t) : L(m, 0.36 + 0.5 * (t - 0.62)), h2 = h * (0.86 + 0.14 * hh(dx, seed, 8)), z = z1 - 0.6 - 1.2 * hh(dx, seed, 6), r = x0 + dx < 20; at(m, x0 + dx + (a ? w : 0), y, 0, () => { const u = a ? -w : 0, v = a ? 0 : w; m.quad([u, 0, z], [v, 0, z], [v, h2, z], [u, h, z], o); if (far) return; m.quad([u, h, z], [v, h2, z], [v, h2, z - 6], [u, h, z - 6], T(0.1)); m.poly((r ? [[v, 0, z], [v, 0, z - 6], [v, h2, z - 6], [v, h2, z]] : [[u, 0, z - 6], [u, 0, z], [u, h, z], [u, h, z - 6]]), T(0.3)); }, 0, 0, a); }
}
function stacks(m) {
  const { z0, z1 } = SHELF; BAY.forEach(([x0, x1], b) => {
    const post = I(m, 0.2), edge = I(m, 0.36), und = I(m, 0.14), n = SHELVES[b].length; Q(m, x0, F, x1, F + n * ROW + 2, z0, T(0.03));
    for (const [a, c, s] of [[x0 - 1.6, x0, 1], [x1, x1 + 1.6, -1]]) { const h = F + n * ROW + 3 - (b === 2 && s < 0 ? 9 : 0); Q(m, a, F, c, h, z1, post); const q = s > 0 ? c : a, P = [[q, F, z0], [q, F, z1], [q, h, z1], [q, h, z0]]; m.poly(s > 0 ? P.reverse() : P, T(0.1)); }
    for (let i = 0; i <= n; i++) { const y = F + i * ROW; if (i) { Q(m, x0, y - 1.4, x1, y, z1, edge); m.quad([x0, y - 1.4, z0], [x1, y - 1.4, z0], [x1, y - 1.4, z1], [x0, y - 1.4, z1], und); } if (i < 3) m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], T(0.3)); if (i === n) break; const d = SHELVES[b][i]; if (d !== '.') shelfRow(m, x0, y, z1, +d, b * 31 + i * 7 + 3, false, b === BAY314 && i === ROW314 ? MATES : undefined); }
  });
  { const o = L(m, 0.95), y = F + 8 * ROW; m.quad([11.2, y - 6.4, SHELF.z1 + 0.3], [14.4, y - 7.2, SHELF.z1 + 0.3], [14, y + 0.2, SHELF.z1 + 0.2], [10.8, y + 0.2, SHELF.z1 + 0.2], o); m.quad([10.8, y + 0.2, SHELF.z1 + 0.2], [14, y + 0.2, SHELF.z1 + 0.2], [14.4, y + 0.2, SHELF.z1 - 4], [11, y + 0.2, SHELF.z1 - 4], o); }      // «Архив» пуст, но пыли на нём нет: тряпка висит, а кто достаёт — неизвестно (relooks.js)
  // к пролому доски обгорели: торчат чёрными языками
  for (const [x, s, b] of [[17.2, 1, 2], [69.2, -1, 3]]) for (let i = 2; i < 9; i++) { const y = F + i * ROW, l = 4 + 11 * lean(b, i); if (b === 2 && i > 7) continue; const o = I(m, 0.12), P = [[0, y - 1.4], [l * 0.7, y - 1.3], [l, y - 0.5], [l * 0.6, y], [0, y]].map(([a, c]) => [x + s * a, c, z1 - 1]); m.poly(s > 0 ? P : P.reverse(), o); m.quad(...(s > 0 ? [[x, y - 1.4, z0 + 1], [x + l * 0.7, y - 1.3, z0 + 3], [x + l * 0.7, y - 1.3, z1 - 1], [x, y - 1.4, z1 - 1]] : [[x - l * 0.7, y - 1.3, z0 + 3], [x, y - 1.4, z0 + 1], [x, y - 1.4, z1 - 1], [x - l * 0.7, y - 1.3, z1 - 1]]), o); }
  // внизу — спёкшееся
  for (const [x, r, s] of [[-72, 8, 3], [-34, 7, 5], [9, 7, 7], [80, 8, 9]]) heap(m, x, -14.6, r, 7, s, { g: () => F, n: 4, size: [2, 4], slabs: 0, long: 0, tone: 0.14, sx: 1.2, sz: 0.5 });
}

// ── ЗАЛ ── сквозь пролом: винтовая лестница, консоли хоров без пола, над ними — три полки на стене, что ещё стоит. Простенок со словами — ближе
function hall(m) {
  panelWall(m, { a0: 31.6, a1: 50, at: -19, t: 4, y0: F, pts: [[31.6, 118], [35, 104], [39, 98], [43, 84], [50, 77]], ink: T(0.07), back: T(0.2), brk: T(0.7) });
  const C0 = [61, -45], r = 11, n = 20, y = i => F + i * 3.4, o = [I(m, 0.72), I(m, 0.5)], e = L(m), P = (i, q, h) => { const a = i * 0.5 + 2.6; return [C0[0] + Math.sin(a) * q, h, C0[1] + Math.cos(a) * q]; }; m.tube([[C0[0], F, C0[1]], [C0[0], y(n) + 30, C0[1]]], 1, 5, I(m, 0.7));
  for (let i = 0; i < n; i++) { m.tri(P(i, 0.8, y(i)), P(i + 1, r, y(i)), P(i, r, y(i)), o[i % 2]); m.quad(P(i, r + 0.2, y(i) - 1.2), P(i + 1, r + 0.2, y(i + 1) - 1.2), P(i + 1, r + 0.2, y(i + 1) + 0.9), P(i, r + 0.2, y(i) + 0.9), e); }
  const g0 = y(n) + 1, wall = -D + 5.2; for (let x = 32; x <= 60; x += 9) { const q = I(m, 0.6); m.poly([[x, g0 - 11, wall], [x, g0, wall + 15], [x, g0 - 1.6, wall + 15], [x, g0 - 11, wall + 1.6]].reverse(), q); Q(m, x, g0 - 1.6, x + 1.4, g0, wall + 15, q); m.quad([x, g0, wall], [x + 1.4, g0, wall], [x + 1.4, g0, wall + 15], [x, g0, wall + 15], q); m.quad([x, g0 - 11, wall], [x, g0 - 11, wall + 1.6], [x, g0, wall + 15], [x, g0, wall], q); } at(m, 58, g0 - 0.4, wall + 9, () => m.box(-3, -0.6, -2, 9, 0.6, 2, T(0.5)), 0.3, 0, -0.5);
  for (let i = 0; i <= 3; i++) { const v = g0 + 2 + i * ROW; Q(m, 32, v - 1.4, 60, v, wall + 7, I(m, 0.5)); m.quad([32, v - 1.4, wall], [60, v - 1.4, wall], [60, v - 1.4, wall + 7], [32, v - 1.4, wall + 7], T(0.16)); if (i < 3) at(m, 34, 0, wall + 7, () => shelfRow(m, 0, v, 0, +UPPER[i], 400 + i, true)); } for (const x of [31, 60]) Q(m, x, g0, x + 1.4, g0 + 3 * ROW + 3, wall + 7, I(m, 0.3));
  heap(m, 66, -38, 20, 14, 21, { g: () => F, n: 7, size: [3, 8], slabs: 1, long: 1, tone: 0.22 });
}

// ── ПОД НОГАМИ ── лестница в человеческий шаг и проём между двумя колоннами: у полки 3.14 можно встать. Дальше, на ступени храма, не взойти
export const libFloor = (x, z, g = FLAT) => { const X = x * K, Z = z * K, { x0, x1, z0, run, N } = FLIGHT, end = z0 + run * N; return X < x0 || X > x1 || Z > end || Z < -20 ? undefined : Math.max(g(x, z), F * cl((end - Z) / (run * N)) / K); };
export const LIB_FEET = [[-54, -4.2, -31, 7], [8.4, 56, -31, 7], [-4.2, 8.4, -31, -4.4], [-4.2, -1.1, -31, 1.9], [5.2, 8.4, -31, 1.9], [13.2, 24, 5, 12.4], [40, 57.4, 6, 10]];

// у самой полки середина места остаётся за спиной — те же слова осмотра отдаёт и она (крючок seats: main.js, как афиша у театра, playshow.js)
export const shelfLook = ({ S, ZS, p, gx, gy, spot, l }) => (l ? [{ id: l.id, X: p[0] + SPOT[0], Y: p[1] + SPOT[1] + 5, Z: p[2] + SPOT[2], name: l.name, look: l.look, r: 14, size: 10, shown: () => !(spot && spot.lit()) && Math.hypot(S.x - gx - SPOT[0], (S.y - gy) * ZS - SPOT[2]) < 50 }] : []);

// ── КНИГА ДРУГОГО ЦВЕТА ── out — на сколько выдвинута, 0…1. Пометка Архивариуса — на своём месте вровень с рядом (closeLibrary): прочесть её можно, только когда книга спряталась
export function redBook(m, out) {
  const { w, h, d } = SPY, z = SPY.PALM * out, o = { ...RED, id: 1 }; m.quad([0, 0, z], [w, 0, z], [w, h, z], [0, h, z], o); m.quad([0, h, z], [w, h, z], [w, h, z - d], [0, h, z - d], T(0.9)); m.quad([w, 0, z], [w, 0, z - d], [w, h, z - d], [w, h, z], T(0.24)); m.quad([0, 0, z - d], [0, 0, z], [0, h, z], [0, h, z - d], T(0.24)); m.quad([0, 0, z - d], [w, 0, z - d], [w, 0, z], [0, 0, z], o); m.quad([0.4, -0.03, z - d], [w - 0.4, -0.03, z - d], [w - 0.4, -0.03, z - 0.4], [0.4, -0.03, z - 0.4], L(m, 0.92));      // низ виден снизу, пока книга высунута: обрез светлый. Спряталась — его не видно
  const S = skin(m, (u, v, n) => [u, v, z + 0.05 + n]), A = m.st8({ ...BLACK, id: o.id }); for (const v of [0.9, h - 0.9]) S.bit(w / 2, v, w / 2, 0.12, 0, A);
}
export function spineNote(m, z = 0) {
  const up = (x, s, fit, seed) => write(m, (u, v, n) => [x - v, 1.2 + u, z + 0.07 + n], s, { ...PAINT.soot, code: C.NIGHT, tone: 0, id: 1 }, { pen: 'finger', h: 0.66, w: 0.14, slant: 0.14, dance: 0.35, n: 0.02, fit, seed }); up(1.2, 'перечитать.', 7.6, 12); up(1.95, 'подозрительный,', 7.8, 14); up(2.72, 'но молчит', 7.6, 16);
}
// когда прячется: подошёл и смотрит — уходит в ряд; отошёл или отвернулся — выглядывает; вернул взгляд — юркнула. noon — красный полдень: весь мир её цвета, прятаться незачем
export function spyStep(s, t, d, seen, noon) {
  const dt = s.t === undefined ? 0 : cl(t - s.t, 0, 0.25); s.t = t; s.out ??= d < SPY.OUT ? 0 : 1; s.hid ??= d < SPY.OUT; s.far = d > SPY.OUT ? (s.far || 0) + dt : 0; s.away = seen ? 0 : (s.away || 0) + dt; const was = s.hid;
  if (noon > 0.5 || s.far > SPY.WAIT || (s.away > SPY.AWAY && d < SPY.OUT)) { if (s.hid) s.quick = s.away > SPY.AWAY && d < SPY.OUT; s.hid = false; } else if (seen && (d < SPY.IN || (s.quick && d < SPY.OUT))) s.hid = true;
  s.out = cl(s.out + (s.hid ? -dt / (s.quick ? 0.35 : 1.1) : dt / 1.7)); return s.hid !== was ? (s.hid ? 'in' : 'out') : null;
}
const SLIDE = [0.9, b => b.hiss(0.5, 500, 2600, 0.7, 0, 0.5, 1.2, 60).grit(0.4, 40, 700, 2600, 0.8, 0.7).hit(0.7, [[210, 1, 0.03], [395, 0.6, 0.02]], 3, 0.72)];
function spy(m, tk, W, mem) {                                                                 // W — странник в мерах мира. Занялось — в ряду её уже нет
  if (W.due < 0) return; const X = W.x - SPOT[0], Z = W.z - SPOT[2], d = Math.hypot(X, Z), yaw = W.yaw || 0, ev = spyStep(mem, tk / 60, d, (-Math.sin(yaw) * -X + Math.cos(yaw) * -Z) / (d || 1) > 0.3, AIR.noon);
  if (ev && d < 120) sound(W, 'q-spy', SLIDE, SPOT[0], SPOT[2], { R: 130, lv: ev === 'in' ? 0.05 : 0.03, rate: mem.quick ? 1.5 : 1 }); at(m, SPY.x, F + ROW * ROW314, SHELF.z1 - 0.9, () => redBook(m, smooth(mem.out)));
}

// ── ЖИВОЕ ── у левого угла раскрытая книга, прислонена к ступени: листается сама, на ветру чаще, в штиль раз в полминуты; два листа: в штиль лежат, на ветру поднимаются. Намокли — не шевелятся: тушили водой.
// Вторая — на ступени под обломанной колонной, её читает мох: левую страницу дочитал, на правой — на четвёртой строке. Ветру её не перелистнуть
const LEAF = { tone: 0.95, code: 0, emis: 0.03 }, LEAN = [0.06, 1.02], BOOK = g => [-88, g(-88 / K, 17 / K) * K + 5, 17.1], MOSS = [63, 19.3, 6.7], PAGES = [[-43.2, F, 1.9], [36, F, -1.4]];
function openBook(m, where, flip, lines = true) {                                             // flip: null — лежит; иначе { u, d } — лист в полёте, доля и сторона
  at(m, ...where, () => { const id = m.id(), q = (s, a0, a1, h0, h1, t) => m.quad(...(s > 0 ? [[a0, h0, 5], [a1, h1, 5], [a1, h1, -5], [a0, h0, -5]] : [[-a1, h1, 5], [-a0, h0, 5], [-a0, h0, -5], [-a1, h1, -5]]), { ...LEAF, tone: lines ? t : t * 0.82, id }); m.box(-8.4, 0, -5.5, 8.4, 0.5, 5.5, T(0.2));
    for (const s of [-1, 1]) { const P = [[0, 1], [2, 2.1], [4.6, 2.2], [7.8, 1.4]]; for (let i = 1; i < 4; i++) q(s, P[i - 1][0], P[i][0], P[i - 1][1], P[i][1], 0.98 - 0.06 * i); m.poly((s > 0 ? [...P, [7.8, 0.5], [0, 0.5]].reverse() : [...P.map(([a, b]) => [-a, b]), [-7.8, 0.5], [0, 0.5]]).map(([a, b]) => [a, b, 5]), T(0.7)); if (!lines) continue; const S = skin(m, (u, v, n) => [u, 2.3 + n, 3.9 - v]), A = m.st8(T(0.3, { id })); for (let i = 0; i < 11; i++) { const w = [2.4, 2.4, 1.5, 2.4, 2.4, 2.4, 0.9, 2.4, 2.4, 2, 2.4][(i + (s > 0 ? 0 : 4)) % 11]; S.bit(s > 0 ? 1.5 + w : -6.3 + w, i * 0.74, w, 0.13, 0, A); } }
    if (flip) { const a = Math.PI * flip.u, c = Math.cos(a) * 7.6 * -flip.d, h = Math.sin(a) * 7.6; m.quad([0, 1.2, -4.9], [0, 1.2, 4.9], [c, 1.6 + h, 4.9], [c, 1.6 + h, -4.9], { ...LEAF, id: m.id() }); } }, ...LEAN);
}
function loosePage(m, i, A, a, wx) { const [x, y, z] = PAGES[i]; at(m, x + (Math.sin(a) * 14 + wx * 19) * A, y + 0.2 + (58 + Math.sin(a * 1.7 + i) * 22) * A + (A < 0.05 ? Math.max(0, Math.sin(a * 3)) * 0.3 : 0), z + Math.sin(a * 0.9 + i * 2) * 12 * A, () => m.box(-3.4, 0, -4.8, 3.4, 0.12, 4.8, { ...LEAF, id: m.id() }), 0.5 + i * 1.3 + a * 0.7 * A, 0, Math.sin(a * 2.3 + i) * 1.2 * A); }
const TURN = [0.5, b => b.hiss(0.5, 1300, 5600, 0.34, 0, 0.6, 1.2, 140).grit(0.3, 9, 1800, 5200, 0.9, 0.3).hit(0.2, [[380, 0.7, 0.01], [840, 0.4, 0.006]], 1.5, 0.33)];
// размах листов идёт за ветром плавно; фаза книги — скорее на ветру
export function libStep(mem, tk, wind, wx) {
  const dt = mem.tk === undefined ? 0 : Math.max(0, Math.min(240, tk - mem.tk)); mem.tk = tk; mem.A = (mem.A || 0) + (Math.min(1, wind * 2.5) - (mem.A || 0)) * Math.min(1, dt * 0.01);
  const n0 = Math.floor(mem.ph || 0); mem.ph = (mem.ph || 0) + dt * (wind < 0.06 ? 1 / 1800 : (0.25 + wind) / 150); if (mem.f === undefined) mem.f = 24; if (Math.floor(mem.ph) !== n0) { mem.f = 0; mem.d = wx < 0 ? -1 : 1; } else if (mem.f < 24) mem.f += dt; return mem;
}
export function liveLibrary(m, tk, E, g, mem) {
  const dry = 1 - smooth(AIR.wet * 2.5), w = (E.wind || 0) * dry, wx = E.wx || 0, ph = Math.floor(mem.ph || 0), where = BOOK(g || FLAT), W = E.x === undefined ? null : { ...E, x: E.x * K, z: E.z * K }; libStep(mem, tk, w, wx); if (W && dry > 0.4 && Math.floor(mem.ph) !== ph) sound(W, 'q-leaf', TURN, where[0], where[2], { R: 110, lv: 0.05, rate: 0.9 + 0.3 * roll(ph, 3) });
  m.push().scale(1 / K); openBook(m, where, mem.f < 24 && dry > 0.4 ? { u: mem.f / 24, d: mem.d || 1 } : null); for (let i = 0; i < 2; i++) loosePage(m, i, mem.A, Math.max(0, tk) * (0.006 + i * 0.0013) + i * 2.1, wx); if (W) spy(m, tk, W, mem.spy ||= {}); m.pop();
}

// ── ВБЛИЗИ ── наклейки на корешках, трещины в мраморе, обугленные стойки «крокодиловой кожей», листы у полки, стёртая середина ступеней
export function closeLibrary(m) {
  m.push().scale(1 / K); const N = m.st8(BLACK); at(m, SPY.x, F + ROW * ROW314, SHELF.z1 - 0.9, () => spineNote(m));
  BAY.forEach(([x0], b) => { for (let i = 1; i < 6; i++) { const d = SHELVES[b][i], B = b === BAY314 && i === ROW314 ? MATES : d === '.' ? [] : booksAt(+d, b * 31 + i * 7 + 3); for (const [dx, w, h, a] of B) { if (a) continue; const S = skin(m, (u, v, n) => [x0 + dx + u, F + i * ROW + v, SHELF.z1 - 0.55 + n]), A = m.st8(T(0.2, { id: m.idc })); S.bit(w / 2, h * 0.72, w * 0.36, 0.2, 0, A); S.bit(w / 2, h * 0.64, w * 0.3, 0.14, 0, A); if (hh(dx, i, 9) < 0.5) S.bit(w / 2, 1.4, w * 0.34, 0.8, 0, m.st8(T(0.98))); } } });
  for (const [x, s] of [[-14.4, 2], [24, 5]]) { const P = []; let a = 0.3 * s - 0.9, y = 31; for (let i = 0; i < 9; i++) { P.push([a, y]); a += (hh(i, s, 3) - 0.5) * 0.34; y += 2.4 + 3 * hh(i, s, 4); } const S = skin(m, Object.assign((u, v, n) => [x + Math.sin(u) * (R0 + 0.3 - (v - 30) * 0.006 + n), v, CZ + Math.cos(u) * (R0 + 0.3 - (v - 30) * 0.006 + n)], {})); for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]], t = 0.035 * (1 - i / 10); S.fan([[p[0] - t, p[1]], [p[0] + t, p[1]], [q[0] + t, q[1]], [q[0] - t, q[1]]], 0.06, N); } }
  for (const [x, s] of [[15.6, 1], [69.2, 2], [-7.6, 3]]) { const S = skin(m, (u, v, n) => [x + u, v, SHELF.z1 + 0.05 + n]), A = m.st8(I(m, 0.4)); for (let i = 0; i < 30; i++) { const w = 0.25 + 0.3 * hh(i, s, 6); S.bit(i % 2 ? w : 1.6 - w, F + 2 + i * 3.4 + hh(i, s, 5), w, 0.1, 0, A); } S.bit(0.6, F + 52, 0.07, 50, 0, A); }
  for (const [x, z, a] of [[1, -11, 0.4], [9.6, -7, 1.9], [6, -2, 2.8], [12, 1.4, 0.9], [-3, 1, 2.2]]) at(m, x, F + 0.16, z, () => { const S = skin(m, (u, v, n) => [u, n, -v]); S.fan([[-1.5, -2], [1.5, -2], [1.5, 1.4], [0.9, 2], [-1.5, 2]], 0, m.st8({ ...LEAF, id: m.id() })); const A = m.st8(T(0.3)); for (let i = 0; i < 6; i++) S.bit(-0.1 - 0.1 * (i % 3), 1.3 - i * 0.5, 1 - 0.2 * (i % 2), 0.08, 0.04, A); }, a);
  // прочитанные строки проросли: мох идёт по ним, как идут глазами; на правой странице он на четвёртой, посреди слова
  at(m, ...MOSS, () => { const A = m.st8(T(0.3)), S = skin(m, (u, v, n) => [u, 2.32 + n, v]), q = dice(7), o = { tone: 0.06, code: 0, emis: 0, id: m.id() }, W = [2.5, 2.5, 2.4, 2.5, 1.3, 2.5, 2.5, 2.3, 2.5, 2.5, 1.6];
    for (const [x0, read] of [[-6.5, 99], [1.4, 3.45]]) for (let i = 0; i < 11; i++) { const z = -3.7 + i * 0.76, l = W[i] * 2, k = cl(read - i) * l; for (let x = 0.15; x < k; x += 0.38) { const h = q(0.34, 0.74), w = q(0.17, 0.3), e = q(-0.2, 0.2); m.tri([x0 + x - w, 2.3, z + 0.24], [x0 + x + w, 2.3, z + 0.24], [x0 + x + e, 2.3 + h * 0.7, z + 0.24 - h], o); } if (k < l) S.bit(x0 + (k + l) / 2, z, (l - k) / 2, 0.12, 0, A); } }, ...LEAN);
  for (const [x, y, z, R, k] of [[54.6, 14.4, 8, 2.6, 1], [71.6, 14.4, 6.8, 1.9, 2], [54, 24.6, 1.4, 2.2, 3], [58, 7.2, 12.4, 2.4, 4]]) { const o = { ...GREEN, id: m.id() }, n = 13, P = (i, r, h) => { const a = i / n * TAU, e = r * (0.8 + 0.35 * hh(i % n, k, 21)); return [x + Math.sin(a) * e, y + h, z + Math.cos(a) * e * 0.8]; }; for (let i = 0; i < n; i++) { m.quad(P(i, R, 0), P(i + 1, R, 0), P(i + 1, R * 0.66, R * 0.36), P(i, R * 0.66, R * 0.36), o); m.tri(P(i, R * 0.66, R * 0.36), P(i + 1, R * 0.66, R * 0.36), [x, y + R * 0.48, z], o); const t = P(i + 0.5, R * 0.9, 0.1); m.tri([t[0] - 0.3, t[1], t[2]], [t[0] + 0.3, t[1], t[2]], [t[0], t[1] + R * 0.5, t[2]], o); } }
  { const A = m.st8(T(0.56)); for (let i = 0; i < FLIGHT.N; i++) { const z = FLIGHT.z0 + FLIGHT.run * (FLIGHT.N - 1 - i) + 2.1, S = skin(m, (u, v, n) => [7.4 + u, (i + 1) * F / FLIGHT.N + 0.06 + n, z - v]); S.fan(Array.from({ length: 8 }, (_, j) => [Math.cos(j / 8 * TAU) * (4.4 + hh(i, j, 3)), Math.sin(j / 8 * TAU) * 1.8]), 0, A); } }
  m.pop(); return m;
}

export function buildLibrary(m, g = FLAT, opt = {}) {
  m.push().scale(1 / K); steps(m); for (const x of LIB.COLS) column(m, x); top(m); walls(m); stacks(m); hall(m);
  // шестая обломана по пояс; барабан от неё скатился к подножию; огарок на второй полке
  at(m, LIB.STUMP, F, CZ, () => { base(m); shaft(m, 8.6, 23, { r1: 7, tone: 0.3, slant: null }); hat(m); }); openBook(m, MOSS, null, false); at(m, 44, 7, 22, () => { shaft(m, -12, 12, { r0: 6.9, r1: 6.8, slant: null }); m.poly(m.ring(14, -12, 6.8).reverse(), T(0.62)); m.poly(m.ring(14, 12, 6.7), T(0.72)); }, 0.5, 0, Math.PI / 2); at(m, -34.6, F + 24, -17.4, () => m.lathe([[1, 0], [0.8, 0.5], [0.8, 4], [0, 4.4]], 7, { tone: 1, code: 0, emis: 0.5, id: m.id(), smooth: true }));
  m.pop(); if (!opt.mute) TOWN_INK.library(m); if (!opt.live) { m.push().scale(1 / K); openBook(m, BOOK(g), null); for (let i = 0; i < 2; i++) loosePage(m, i, 0, 0, 0); at(m, SPY.x, F + ROW * ROW314, SHELF.z1 - 0.9, () => redBook(m, 1)); m.pop(); } return m;
}
