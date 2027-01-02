// ═══════════════════════════════════════
// ВРАТА — городок, восточный край. «Открыты. Привратник был — ушёл или не понадобился… Створки не закрываются: проверено ветром, годами, тобой» (src/content/looks.js gates).
//   Каменные столбы в чистом поле. На боках выпущены камни и оставлены гнёзда: отсюда собирались вести стену, да не начали. Створки навешены снаружи: закрыть ими можно столб, а проход нельзя; правую пробовали — дуга по плитам.
//   Слева скамеечка: сиденье протёрто ближе к проходу, камень за спиной гладкий. Порог цел и во мху: через него никто не ходил, кроме шара со столба.
//   Ночью постой или посиди перед проходом, не входя, — в нём проступит сияние, и в его свете станет видно слова. Шагнул — ничего нет. Это паук: плетёт каждую ночь, пока не порвут, а днём сидит за пустой табличкой.
//   Кафка, «Перед законом»: скамеечка «seitwärts von der Tür» и сияние из врат. Анахарсис — Солону: законы — паутина, слабого удержит, сильный порвёт (Плутарх, «Солон», 5). В затмение пауки снимают сети, как на исходе ночи (Uetz и др., 1994); наш —
//   наоборот: выходит и в красный полдень. Городок сгорел — сеть и днём на месте, в ней сажа и клочки: удержала лёгкое. Зелень огонь взял (q_ash.js).
// Наше: что сияние и паутина — одно; неначатая стена; шар; струны. Створки снаружи — с рисунка игры (canon.js gatesBody), слова прежние (townink.js).
// Оси: x — вправо для идущего с юга, y — вверх, z — к нему; начало — середина порога. Чистый модуль (test/q_gates.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, TAU, hh } from './inks.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';
import { mossPad, MOSSY } from './ruinkit.js';
import { AIR } from './skyair.js';
import { past, woodOrAsh, fell, stub } from './q_ash.js';
import { TOWN_INK } from './townink.js';

const S = (v = 0, more) => T(0.94 + v, more), FE = (v = 0, more) => T(0.12 + v, more), WOOD = (v = 0, more) => T(0.36 + v, more), BONE = { tone: 1, code: C.BONE, emis: 0 }, DARK = { tone: 0, code: C.NIGHT, emis: 0 };
const rect = (m, at, u0, v0, u1, v1, o) => m.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), o), xyz = (x, y, z) => [x, y, z], ring = (n, f) => Array.from({ length: n }, (_, i) => f(i)), disc = (m, x, y, z, f) => { m.push().move(x, y, z); f(m); m.pop(); }, Q = (m, tone, emis = 0) => ({ tone, code: 0, emis, id: m.id() }), night = m => ({ ...DARK, id: m.id() });
// X, A — середина и полуширина столба; HX, HZ — петли; L — длина створки; OPEN — раскрыта, SAG — провисла, PALM — поддаётся
export const GATE = { X: 16.5, A: 4.55, HX: 21.9, HZ: 5.9, L: 12, OPEN: { '-1': 0.84, 1: 1.0 }, SAG: { '-1': 0.03, 1: 0.065 }, PALM: 0.1, BENCH: [-20.4, -13, 6, 9.6], SIT: 5.5 };
// точка створки: u — от петли, v — вверх, n — к идущему
export const wing = (s, turn = 0) => { const a = GATE.OPEN[s] + turn, c = Math.cos(a), q = Math.sin(a); return (u, v, n = 0) => [s * (GATE.HX + c * u - q * n), v - GATE.SAG[s] * u, GATE.HZ + q * u + c * n]; };

// ── КАМЕНЬ ── side — точка на грани k столба: u — вправо по ней, d — наружу
const side = (k, u, y, d) => (k === 0 ? [u, y, d] : k === 1 ? [d, y, -u] : k === 2 ? [-u, y, -d] : [-d, y, u]);
const square = (m, prof, ink) => { for (let j = 0; j + 1 < prof.length; j++) { const [a, y0] = prof[j], [b, y1] = prof[j + 1], id = m.id(); for (let k = 0; k < 4; k++) m.quad(side(k, -a, y0, a), side(k, a, y0, a), side(k, b, y1, b), side(k, -b, y1, b), { ...ink, id }); } };
// гладкое место за скамейкой: [от середины столба, высота, радиус, стёрто]
const WORN = [[0.7, 18.6, 1.5, 0.3], [0.8, 16.2, 1.8, 0.42], [1, 13.6, 2.1, 0.62], [1.2, 11, 2.4, 0.86], [1.3, 8.6, 2.3, 0.8]], worn = (u, y) => Math.max(...WORN.map(([a, b, r, d]) => d * Math.exp(-((u - a) ** 2 + (y - b) ** 2) / r / r)));
// ряд руста; rub — лицо протёрто спиной, gap — грань, где камень не положен
function course(m, a, y0, y1, seed, rub, gap) {
  const b = 0.55, inn = u => (Math.abs(u) > a - 0.01 ? u * (a - b) / a : u), V = [y0, y0 + b, y1 - b, y1];
  for (let k = 0; k < 4; k++) { const odd = (seed + k) % 2, back = rub && !k, J = k === gap ? [-2.6, 2.6] : back ? [] : (odd ? [-1.5, 1.7] : [0.3]).map((v, i) => v + 0.7 * (hh(seed, k, i) - 0.5)), U = [-a, ...J, a];
    for (let i = 0; i + 1 < U.length; i++) { if (k === gap && i === 1) continue; const o = S((hh(seed * 3 + i, k, 9) - 0.6) * 0.16, { id: m.id() }), N = back ? 11 : 1, Y = back ? [y0, ...ring(7, q => mix(y0 + b, y1 - b, q / 6)), y1] : V, at = (q, r) => { const x = mix(U[i], U[i + 1], q / N), e = r === 0 || r === Y.length - 1, w = back ? worn(x, Y[r]) : 0; return side(k, e ? inn(x) : x, Y[r], a - Math.max(w, e ? b * (1 - 0.4 * w) : 0)); }; for (let q = 0; q < N; q++) for (let r = 0; r + 1 < Y.length; r++) m.quad(at(q, r), at(q + 1, r), at(q + 1, r + 1), at(q, r + 1), back ? { ...o, tone: 1 } : o); } }
}
// перевязка: через ряд камень выпущен под стену, через ряд — гнездо
function tooth(m, k, y, j, s) {
  const a = GATE.A, r = i => 0.7 * (hh(j * 3 + s, i, 23) - 0.5); if (j % 2) { const b = 0.55, t = y + 5.8, P = (u, v, d) => side(k, u, v, a - d); for (const u of [-2.6, 2.6]) m.poly([[2.6, y], [b, y], [0, y + b], [0, t - b], [b, t], [2.6, t]].map(([d, v]) => P(u, v, d)), S(-0.2)); for (const [v, w, d, e, o] of [[y, t, 2.6, 2.6, night(m)], [y, y, b, 2.6, S()], [t, t, b, 2.6, night(m)]]) m.quad(P(-2.6, v, d), P(2.6, v, d), P(2.6, w, e), P(-2.6, w, e), o); return; }
  const I = [[-2.9, y + 0.5], [2.9, y + 0.5], [2.9, y + 5.3], [-2.9, y + 5.3]], A = I.map(([u, v]) => side(k, u, v, a - 0.3)), B = I.map(([u, v], i) => side(k, u * 0.95 + r(i), v + r(i + 4), a + 2 + 1.5 * hh(j, s, 21) + 1.4 * r(i + 8))), o = S(-0.1, { id: m.id() }); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; m.quad(A[i], A[n], B[n], B[i], o); } m.poly(B, S(-0.02));
}
const ORB = [[0, -2.6], [1.3, -2.25], [2.3, -1.2], [2.6, 0], [2.3, 1.2], [1.3, 2.25], [0, 2.6]];
function pylon(m, s) {
  m.push().move(s * GATE.X, 0, 0).rotZ(s > 0 ? -0.018 : 0.004); square(m, [[5.9, -5], [5.9, 1.2], [5.3, 1.8], [5.3, 6.3], [4.5, 7.5], [3.8, 7.5]], S(-0.03));
  for (let j = 0; j < 6; j++) { const y = 7.5 + j * 5.8, q = i => hh(j, s, i) - 0.5; m.push().move(q(3) * 0.3, 0, q(5) * 0.3).rotY(q(7) * 0.026); const k = s > 0 ? 1 : 3; course(m, GATE.A, y, y + 5.8, j + (s > 0 ? 1 : 0), s < 0 && j < 2, j % 2 ? k : -1); tooth(m, k, y, j, s); m.pop(); }
  square(m, [[4, 42.3], [4, 43.4], [4.7, 44], [4.7, 44.6], [5.9, 45.9], [5.9, 47.2], [5.4, 47.7], [2.6, 49.5], [1.5, 50], [1.3, 50.8]], S(0.02)); if (s < 0) disc(m, 0, 53.2, 0, () => m.lathe(ORB, 11, { ...S(0.02), smooth: true })); else m.tube([[0, 50.5, 0], [0.1, 53, 0], [0.7, 54.4, 0.2]], u => 0.32 - 0.16 * u, 4, FE()); m.pop();
}

// ── ЖЕЛЕЗО ── навершие волютами; под ним табличка без слов
const curl = (cx, cy, r0, r1, a0, a1, n) => ring(n + 1, i => { const u = i / n, a = mix(a0, a1, u), r = mix(r0, r1, u ** 0.85); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const pike = (m, W, u, v, h, o) => { const P = [[-0.62, 0], [0, 0.43], [0.62, 0], [0, -0.43]].map(([a, n]) => W(u + a, v, n)), t = W(u, v + h, 0), b = W(u, v - 0.9, 0); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.tri(P[i], P[j], t, o); m.tri(P[j], P[i], b, o); } };
function crest(m) {
  const o = FE(0, { id: m.id() }); m.box(-12.6, 44.2, -0.35, 12.6, 44.8, 0.35, o); m.tube([[0, 44.8, 0], [0, 53, 0]], 0.3, 4, o); pike(m, xyz, 0, 53, 2.3, { ...o, tone: 0.5 }); disc(m, 0, 50.9, 0, () => m.lathe([[0, -0.9], [0.8, 0], [0, 0.9]], 6, { ...o, smooth: true }));
  for (const s of [-1, 1]) { for (const [P, r] of [[[...curl(9, 47.3, 0.5, 2.35, 0.4, -TAU * 1.1, 12), [9.6, 49.9], [7, 50.4], [4, 50.5], [1.7, 51.5], [0.5, 53.4]], 0.3], [curl(3.3, 47.1, 0.4, 2.1, 2.64, 9.55, 9), 0.24]]) m.tube(P.map(([x, y]) => [s * x, y, 0]), r, 3, o); m.box(s * 6 - 0.4, 44.8, -0.45, s * 6 + 0.4, 46.4, 0.45, o); }
}
export const PLATE = { W: 4.3, Y0: -5.8, Y1: -1.2, AT: 44.2 };
function blank(m, a = 0) { const { W, Y0, Y1 } = PLATE; m.push().move(0, PLATE.AT, 0).rotX(a); m.box(-W, Y0, -0.28, W, Y1, 0.28, FE(0.06)); rect(m, (u, v) => [u, v, 0.32], -3.6, Y0 + 0.7, 3.6, Y1 - 0.7, Q(m, 0.9, 0.05)); for (const x of [-3.2, 3.2]) m.tube([[x, Y1, 0], [x, 0, 0]], 0.16, 3, FE()); m.pop(); }
const topOf = u => 42.6 - 5 * smooth(u / GATE.L);
function leaf(m, s, W, far) {
  const o = FE(0, { id: m.id() }), L = GATE.L, post = (u, r, t) => m.tube([W(u, -2), W(u, t)], r, 4, { ...o, cap: true }); post(0.2, 0.52, 44); post(L, 0.42, topOf(L) + 0.4);
  for (let i = 1; i <= 5; i++) { const u = L * i / 6, t = topOf(u) + 2.4; m.tube(s > 0 && i === 4 ? [W(u, -2), W(u + 0.9, 13, 0.5), W(u, 23), W(u, t)] : [W(u, -2), W(u, t)], 0.25, 3, o); pike(m, W, u, t, 2.6, { ...o, tone: 0.5 }); }
  for (const f of [() => 4.6, () => 23, u => topOf(u) - 2.6]) m.tube(ring(4, i => W(L * i / 3, f(L * i / 3))), 0.34, 4, o);
  if (!far) for (const v of [9, 34.5]) { const [x, y, z] = W(0, v); m.tube([[s * 20.5, y - 0.4, 3.9], [x, y - 0.4, z]], 0.5, 4, o); disc(m, x, y, z, () => m.lathe([[0.95, -0.9], [0.95, 0.9]], 6, { ...o, smooth: true, cap: 'ud' })); }
}

// ── ЗЕЛЕНЬ ── лист вьюнка — стрелкой; W — плоскость, по которой вьётся
const ARROW = [[0, 0.1], [-0.66, 0.62], [-0.56, -0.3], [0, -1.45], [0.56, -0.3], [0.66, 0.62]];
function sprig(m, W, u, v, n, ang, k, o) { const c = Math.cos(ang) * k, q = Math.sin(ang) * k, P = ARROW.map(([a, b]) => W(u + a * c - b * q, v + a * q + b * c, n + (Math.abs(a) - b) * 0.3 * k)); m.quad(P[0], P[1], P[2], P[3], o); m.quad(P[0], P[3], P[4], P[5], o); }
function strand(m, W, L, w0, w1, o) { for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], x = b[0] - a[0], y = b[1] - a[1], w = mix(w0, w1, i / L.length) / (Math.hypot(x, y) || 1), at = (p, q) => W(p[0] - q * y * w, p[1] + q * x * w, p[2]); m.quad(at(a, 1), at(a, -1), at(b, -1), at(b, 1), o); } }
function vine(m, W, pts, n, seed, hid = () => false) {
  const L = spline(pts, 3); strand(m, W, L, 0.3, 0.14, Q(m, 0.2));
  for (let i = 0; i < n; i++) { const r = k => roll(i, seed + k), [u, v, q] = L[Math.floor((i + 0.5 * r(1)) / n * (L.length - 1))], sd = i % 2 ? 1 : -1, x = u + sd * (0.7 + 0.6 * r(0)), y = v + 0.8 * (r(2) - 0.5); if (!hid(x, y)) sprig(m, W, x, y, Math.abs(q) + 0.2 + 0.5 * r(4), sd * (0.25 + 0.75 * r(6)), 1 + 0.5 * r(8), Q(m, 0.56 + 0.3 * r(9))); }
}
export const LEFT = [[10.6, -1.6, 0.5], [9.4, 4, 0.6], [10.2, 9, -0.4], [8.2, 13, 0.5], [8.9, 17.5, 0.5], [7.4, 21.4, 0.4]], RIGHT = [[[10.8, -1.6, 0.5], [9.6, 5, 0.6], [10.8, 11, 0.5], [8.8, 16, 0.5], [9.8, 22, -0.5], [8.6, 30, -0.7], [9.2, 35.5, 0.4], [6, 39, 0.5], [3, 42.4, 0.5], [0.4, 45.2, 0.3]], [[2.6, -1.6, 0.5], [3.4, 6, 0.5], [1.9, 13, 0.5], [3.9, 20, 0.5], [2.8, 28, -0.7], [4.4, 34.6, 0.4], [3, 39, 0.4]]];
const OVER = [[22.1, 45, 7], [20.4, 46.8, 6.7], [17.4, 45, 6.5], [14.6, 46.6, 6.5], [12.4, 46, 5.2], [11.3, 45, 2.4], [10.8, 44.5, 0.4]];
// дёрн по низу створки: «вросли на ладонь»
function sod(m, s, g) { const W = wing(s), o = { ...MOSSY, tone: 0.24, id: m.id() }, N = 7, on = (u, n, up) => { const [x, , z] = W(u, 0, n); return [x, g(x, z) + up, z]; }, P = ring(N + 1, i => { const u = -0.8 + 14.4 * i / N, h = (1.6 + 1.3 * hh(i, s, 31)) * Math.sin(Math.PI * (0.08 + 0.84 * i / N)) ** 0.5, w = 1.5 + 0.7 * hh(i, s, 33); return [on(u, -w, -0.3), on(u, -0.3 * w, h), on(u, 0.4 * w, h * 0.92), on(u, w * 1.2, -0.3)]; }); for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) m.quad(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], o); }
const blades = (m, s, g) => { const W = wing(s); for (let i = 0; i < 14; i++) { const [x, , z] = W(14 * roll(i, s), 0, 2.6 * (roll(i, s + 1) - 0.5)); tuft(m, x, g(x, z) + 1, z, i); } };
const tuft = (m, x, y, z, i) => { for (let k = 0; k < 2; k++) { const h = 1.5 + 2.2 * roll(i, k + 2), q = (k - 0.5) * 1.3 + 0.7 * (roll(i, k + 4) - 0.5); m.tri([x - 0.2, y, z], [x + 0.2, y, z], [x + q, y + h, z + q * 0.5], { ...MOSSY, tone: 0.42 }); } };
// деревце: ствол прошёл между прутьями и сросся с одним
export const TWIGS = [[[-28.6, 21, 7.4], [-33.6, 26, 9.6], [-37.4, 26.4, 11.4]], [[-29.4, 25, 6.8], [-34, 31.4, 5.2], [-38.6, 33, 4.4]], [[-30.6, 30, 6.2], [-34.2, 36.6, 8], [-37, 39.6, 9.4]], [[-31.2, 32.4, 5.9], [-31, 38.6, 4], [-30, 43.4, 2.8]]];
const STEM = g => spline([[-24.4, g(-24.4, 12.6) - 1, 12.8], [-24.9, 6, 11.8], [-25.95, 12.8, 10.3], [-28, 19, 7.8], [-29.6, 26, 6.6], [-31.4, 33, 5.8]], 2), LEAF = [[-0.5, 0], [0.3, -0.85], [1.2, -0.6], [1.9, 0], [0.6, 0.8]];
function sapling(m, g) {
  const bark = Q(m, 0.34); m.tube(STEM(g), u => 1.05 - 0.8 * u, 6, { ...bark, hatch: 'ring' });
  TWIGS.forEach((P, i) => { const id = m.id(); m.tube(P, u => 0.34 - 0.24 * u, 3, bark); for (let k = 0; k < 12; k++) { const f = 0.3 + 1.66 * k / 11, j = Math.min(1, Math.floor(f)), p = P[j].map((v, q) => mix(v, P[j + 1][q], f - j)), a = k * 2.4 + i, r = 0.3 + 0.35 * hh(k, i, 41), c = Math.cos(a), s = Math.sin(a), at = (q, e) => [p[0] + s * (r + 0.8 * q) + c * 0.62 * e, p[1] - (0.7 + 0.5 * hh(k, i, 45)) * (q + 0.5) + 0.25 * e, p[2] + c * (r + 0.8 * q) - s * 0.62 * e]; m.poly(LEAF.map(q => at(...q)), T(0.5 + 0.34 * hh(k, i, 47), { id })); } });
}

// ── СКАМЕЕЧКА ── сиденье продавлено ближе к проходу: пересаживался
const dent = x => 0.75 * Math.exp(-(((x + 15.3) / 1.9) ** 2)) + 0.12 * Math.exp(-(((x + 18.3) / 1.3) ** 2));
function bench(m, g) {
  const [x0, x1, z0, z1] = GATE.BENCH, y = GATE.SIT, n = 9, top = m.id(), edge = m.id(); for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n), P = x => { const d = dent(x); return [[x, y - 1.15, z1], [x, y - 1.5 * d - 0.25, z1], [x, y - d, z1 - 0.5], [x, y - d, z0]]; }, [p, q] = [P(a), P(b)]; [WOOD(0, { id: edge }), T(0.7, { id: top }), T(dent((a + b) / 2) > 0.25 ? 0.96 : 0.52, { id: top })].forEach((o, j) => m.quad(p[j], q[j], q[j + 1], p[j + 1], o)); }
  m.box(x0, y - 1.15, z0, x1, y - 0.95, z1, { ...WOOD(-0.06), skip: 'uflr' }); for (const x of [x0, x1]) rect(m, (u, v) => [x, v, u], z0, y - 1.15, z1, y - 0.3, WOOD(0.1)); m.box(x0 + 1.4, 1.7, 7.5, x1 - 1.6, 2.5, 8.1, { ...WOOD(0.02), skip: 'lr' });
  for (const x of [x0 + 1.1, x1 - 1.3]) m.taper(x - 0.35, z0 + 0.2, x + 0.35, z1 - 0.2, Math.min(g(x, z0), g(x, z1)) - 0.8, x - 0.35, z0 + 0.5, x + 0.35, z1 - 0.7, y - 1.1, { ...WOOD(0.06), skip: 'ud' });
}

// ── ПЛИТЫ ── по ним видно, куда ходила правая створка: ARC — от её места до столба, который она закрыла бы
const MISS = [0, 8, 9, 17, 18, 19, 22, 26], grid = (i, j) => [-23 + i * 6.3 + 1.7 * (hh(i, j, 51) - 0.5) + (j % 2 ? 2.2 : 0), 2.9 + j * 4.9 + (j ? 1.5 * (hh(i, j, 53) - 0.5) : 0)];
export const paveY = (g, x, z) => g(x, z) + 0.42;
function paving(m, g) { for (let n = 0; n < 27; n++) { if (MISS.includes(n)) continue; const i = n % 9, j = Math.floor(n / 9), G = [grid(i, j + 1), grid(i + 1, j + 1), grid(i + 1, j), grid(i, j)], c = [0, 1].map(k => G.reduce((s, p) => s + p[k] / 4, 0)), P = G.map(p => p.map((v, k) => mix(c[k], v, 0.94))), o = Q(m, 0.5 + 0.12 * hh(i, j, 55)), up = ([x, z]) => [x, paveY(g, x, z), z], low = ([x, z]) => [x, g(x, z) - 0.8, z]; m.poly(P.map(up), o); for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; m.quad(low(a), low(b), up(b), up(a), { ...o, tone: 0.3 }); } } }
const ARC = [GATE.OPEN[1] + 0.06, Math.PI - 0.1];
function groove(m, g, r, w, o, a0, a1, n, up = 0.07) { const at = (i, e) => { const a = mix(a0, a1, i / n), t = mix(ARC[0], ARC[1], a), q = r + e * w * (0.55 + 0.45 * Math.sin(Math.PI * cl(a * 1.1))), x = GATE.HX + Math.cos(t) * q, z = GATE.HZ + Math.sin(t) * q; return [x, paveY(g, x, z) + up, z]; }; for (let i = 0; i < n; i++) m.quad(at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1), o); }
const arcs = (m, g, o, k = 1, up) => { groove(m, g, GATE.L - 0.2, 0.3 * k, { ...o, id: m.id() }, 0, 1, 24, up); groove(m, g, GATE.L * 0.67, 0.16 * k, { ...o, id: m.id() }, 0.05, 0.72, 14, up); };

// ── БУДКА ── стоит косо, внутри пусто. W, D — полуширина и полуглубина, H — до карниза
const W = 4.7, D = 4.3, H = 24.6, inBooth = (m, g) => m.push().move(32, Math.min(g(27, -2), g(37, -2), g(32, -10)), -6.2).rotY(-0.14).rotZ(0.034).rotX(-0.02);
const clip = (P, f) => { const O = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = f(p), b = f(q); if (a >= 0) O.push(p); if ((a < 0) !== (b < 0)) O.push(p.map((v, k) => mix(v, q[k], a / (a - b)))); }); return O; };
function stripes(m, at, x0, x1, y0) { const o = Q(m, 0.96); for (let k = -3; k < 5; k++) { const f = p => p[1] - 0.9 * p[0] - k * 7, P = clip(clip([[x0, y0], [x1, y0], [x1, H], [x0, H]], f), p => 3.5 - f(p)); if (P.length > 2) m.poly(P.map(p => at(...p)), o); } }
function booth(m, g) {
  const wall = FE(0.01, { id: m.id() }), front = (u, v) => [u, v, D], lit = (u, v) => [u, v, D + 0.05], O = 2.9; inBooth(m, g); m.box(-W - 0.8, -2, -D - 0.8, W + 0.8, 1.1, D + 1.6, S(-0.1)); m.box(-W, 1.1, -D, W, H, D, { ...FE(0.01), skip: 'fdu' }); rect(m, front, -W, 1.1, -O, H, wall); rect(m, front, O, 1.1, W, H, wall);
  for (let i = 0; i < 6; i++) { const [a, b] = [i, i + 1].map(j => { const f = Math.PI * (1 - j / 6); return [Math.cos(f) * O, 15.4 + Math.sin(f) * O]; }); m.quad(front(...a), front(...b), front(b[0], H), front(a[0], H), wall); }
  stripes(m, lit, -W, -O - 0.15, 1.1); stripes(m, lit, O + 0.15, W, 1.1); stripes(m, lit, -O, O, 18.8); for (const s of [-1, 1]) stripes(m, (u, v) => [s * (W + 0.05), v, -s * u], -D, D, 1.1); stripes(m, (u, v) => [-u, v, -D - 0.05], -W, W, 1.1);
  rect(m, (u, v) => [u, 1.15, -v], -W + 0.3, -D + 0.1, W - 0.3, D - 0.3, T(0.5)); rect(m, (u, v) => [u, v, -D + 0.3], -W + 0.3, 1.1, W - 0.3, H, FE(0.06));
  m.box(-W - 1, H, -D - 1, W + 1, H + 0.9, D + 1, S(-0.2)); m.taper(-W - 0.7, -D - 0.7, W + 0.7, D + 0.7, H + 0.9, -0.7, -0.7, 0.7, 0.7, H + 7.4, { ...T(0.34), skip: 'd' }); disc(m, 0, H + 8.3, 0, () => m.lathe([[0, -1], [0.95, -0.3], [0.95, 0.4], [0, 1.1]], 7, { ...S(), smooth: true }));
  m.box(-2.7, 20.2, D, 2.7, 22.6, D + 0.25, FE(0.08)); rect(m, (u, v) => [u, v, D + 0.28], -2.2, 20.6, 2.2, 22.2, Q(m, 0.9, 0.05)); m.pop();
}

// ── НЕПОДВИЖНОЕ ── правая створка — живая
export function buildGates(m, g = () => 0, o = {}) {
  const Lw = wing(-1); woodOrAsh(m, g, 'gates', gatesWood, gatesAsh); for (const s of [-1, 1]) { pylon(m, s); sod(m, s, g); } crest(m); leaf(m, -1, Lw); TOWN_INK.gates(m, { left: (u, v, n) => Lw(11.3 - u, 25.2 + v, n + 0.45) }); if (!o.live) { blank(m); rightLeaf(m, 0); }
  paving(m, g); arcs(m, g, DARK); booth(m, g); m.box(-12.2, -2, -2.3, 12.2, 0.35, 2.3, S(-0.08)); m.taper(-12.2, -2.3, 12.2, 2.3, 0.35, -12, -2, 12, 2, 0.75, S());
  // за порогом: плиты дорожки, блюдце молока и шар — единственный, кто вошёл
  [-9, -16, -23, -30].forEach((z, i) => { const w = 5 - i * 0.35, q = k => hh(i, k, 61) - 0.5; m.push().move(0.5 * q(1), g(0, z), z).rotY(0.12 * q(2)); m.box(-w, -1, -2, w, 0.45, 2, { ...S(-0.23 + 0.14 * q(3)), skip: 'd' }); m.pop(); });
  disc(m, 2.5, g(2.5, -4.5) + 0.1, -4.5, () => { m.lathe([[2.8, 0], [3.2, 0.7], [2.4, 0.75]], 8, T(0.56)); m.poly(m.ring(8, 0.7, 2.4), { ...BONE, id: m.id() }); }); m.push().move(8.4, g(8.4, -12.8) + 1.7, -12.8).rotZ(0.9).rotX(0.4).lathe(ORB, 11, { ...S(), smooth: true }).pop(); return m;
}
// что горит; остаётся ствол головнёй
export function gatesWood(m, g) { vine(m, wing(-1), LEFT, 12, 3); vine(m, xyz, OVER, 9, 41); sapling(m, g); bench(m, g); for (const s of [-1, 1]) blades(m, s, g); }
export const gatesAsh = (m, g) => { const P = STEM(g); stub(m, P[0], P[5], 1, 51); };
function rightLeaf(m, turn, bare) { const W = wing(1, turn), hid = (u, v) => v > 25.6 && v < 33.6 && u > 0.2 && u < 11.6; leaf(m, 1, W); if (!bare) RIGHT.forEach((P, i) => vine(m, W, P, i ? 11 : 17, 11 + i * 20, hid)); TOWN_INK.gates(m, { right: (u, v, n) => W(0.9 + u, 27.2 + v, n + 0.45) }); }
// ── ПРАВАЯ СТВОРКА ── толкнули: идёт на ладонь и возвращается. Собирается раз в pace кадров, пока идёт — каждый
let moving = false; export const pace = d => (d < 90 ? (moving ? 0 : 4) : d < 420 ? 12 : 60), pushAt = a => (a >= 0 && a < 3 ? smooth(a / 0.45) * (1 - smooth((a - 0.6) / 1.1)) - 0.1 * Math.sin(Math.PI * cl((a - 1.7) / 0.9)) : 0);
const CREAK = creakOf('hinge', [16, 34, 20], 1.1, 0.07), BACK = creakOf('hinge', [22, 14, 9], 0.9, 0.1);
export function liveGates(m, tk, E, g, mem) {
  const a = E.deed ?? Infinity, was = mem.a ?? Infinity, P = wing(1); mem.a = a; moving = a < 3; if (Math.hypot(E.x, E.z) > 200) { leaf(m, 1, P, true); rect(m, (u, v) => P(u, v, 0.6), 0.9, 27.2, 10.5, 32.1, FE(0.1)); return; }
  rightLeaf(m, GATE.PALM * (E.calm ? 0.6 : 1) * pushAt(a), fell(g, 'gates', 30)); if (E.seam) return; if (a < 0.5 && !(was < a)) sound(E, 'gt-creak', CREAK, 25, 11, { R: 200, lv: 0.06 }); if (a > 0.9 && was < 0.9) sound(E, 'gt-back', BACK, 25, 11, { R: 160, lv: 0.035 });
}

// ── СИЯНИЕ ── HUB — середина, на высоте глаз; RAY — лучи до рамы; p — сколько сплетено: рама, лучи, круги снаружи внутрь. SEC — за сколько секунд
export const WEB = { HUB: [0.9, 20.6], RAYS: 23, TURNS: 11, WAIT: 2.4, SEC: 28, ASH: 20 }; const N = WEB.RAYS, [HX, HY] = WEB.HUB, FRAME = [[-11.9, 37], [11.6, 34.6], [11.8, 6.4], [3.6, 1], [-5.4, 1], [-11.9, 8.2]];
const RAY = ring(N, i => { const f = (i + 0.42 * (hh(i, 1, 71) - 0.5)) / N * TAU, a = f + 0.16 * Math.cos(f), c = Math.cos(a), q = Math.sin(a), len = Math.min(...FRAME.map((p, k) => { const r = FRAME[(k + 1) % 6], x = r[1] - p[1], y = p[0] - r[0], t = ((p[0] - HX) * x + (p[1] - HY) * y) / (c * x + q * y); return t > 0 ? t : 1e9; })); return { c, q, len, out: Math.min(len * 0.9, 13.6 + 1.2 * Math.sin(a * 3 + 1)) }; });
const spun = { p: 0, lit: 0, still: 0, t: null, x: 0, z: 0, tear: -1e9, was: 0, tip: [0, 0], turn: 0 }; const burnt = () => past('gates');
export const webNow = () => spun, _webReset = () => { Object.assign(spun, { p: 0, lit: 0, still: 0, t: null, tear: -1e9 }); };
// ждут ли: с той стороны, где ждут, в темноте, не сходя с места. Прошёл сквозь — порвал
export function waitStep(E, t) {
  const q = spun, dt = q.t === null || E.seam ? 0 : cl(t - q.t, 0, 0.25), dark = E.night || AIR.noon > 0.55, front = E.z > 5 && E.z < 125 && Math.abs(E.x) < 16 + E.z * 0.8, step = Math.hypot(E.x - q.x, E.z - q.z); q.still = step > 0.04 ? 0 : q.still + dt;
  if (q.t !== null && Math.abs(E.x) < 12.4 && (q.z > 0.4) !== (E.z > 0.4) && step < 30 && q.p > 0.02) Object.assign(q, { tear: t, was: q.p, p: 0, still: 0 });
  const ash = burnt() > 0, stay = dark && AIR.rain < 0.3 && front && q.still > WEB.WAIT; if (ash && t - q.tear > 40) q.p = q.t === null ? 1 : Math.min(1, q.p + dt / WEB.ASH); else if (stay) q.p = Math.min(1, q.p + dt / WEB.SEC); else if (!dark && !ash) q.p = Math.max(0, q.p - dt / 20);
  const want = !dark ? 0 : E.z < 0.4 ? 0.03 : stay ? 1 : front ? 0.6 : 0.3; q.lit += (want - q.lit) * (1 - Math.exp(-dt / (want > q.lit ? 3.4 : 1.1))); q.t = t; q.x = E.x; q.z = E.z; return q;
}
// gone — секунд, как порвана; ash — сажа и клочки. В полдень нить с контуром: остаются очерки. Отдаёт, где кладут нить
export function drawWeb(m, p, lit, E, { t = 0, gone = 0, ash = 0, calm = false } = {}) {
  const w = cl(Math.hypot(E.x - HX, E.z) * 0.0011, 0.02, 0.17), sway = (calm ? 0.25 : 1) * (0.25 + 1.6 * (E.wind || 0)) * Math.sin(t * 0.9), fade = gone > 0 ? cl(1 - gone) : 1, glow = Math.max(fade * (0.1 + 0.78 * lit) * lit, 0.3 * ash * fade); let tip = [HX, HY, 0];
  const at = (i, r) => { const R = RAY[i], k = r / R.len, q = gone > 0 ? mix(r, R.len, smooth(gone * 2)) : r; return [HX + R.c * q + 0.2 * sway * (1 - k), HY + R.q * q - (gone > 0 ? 9 * gone * gone * (1 - k) : 0), -0.2 + sway * (1 - k * k)]; };
  const line = (a, b, k, u = 1) => { const c = b.map((v, i) => mix(a[i], v, u)), x = c[0] - a[0], y = c[1] - a[1], l = (Math.hypot(x, y) || 1) / w, e = y / l, f = x / l; m.quad([a[0] + e, a[1] - f, a[2]], [a[0] - e, a[1] + f, a[2]], [c[0] - e, c[1] + f, c[2]], [c[0] + e, c[1] - f, c[2]], AIR.noon > 0.4 ? { ...BONE, id: 1 } : { tone: 0.9, code: C.GROUND, emis: 0.003 + glow * (1.05 - 0.4 * k), id: 1 }); if (u < 1) tip = c; };
  const lay = (n, f) => { for (let k = 0; k < Math.ceil(n); k++) f(k, Math.min(1, n - k)); }, arm = (i, j) => mix(RAY[i].out, 2.1, (j + i / N) / WEB.TURNS) + 0.16 * Math.sin(i * 2.3 + j * 5.1);
  lay(cl(p / 0.07) * 6, (k, u) => line([...FRAME[k], -0.2], [...FRAME[(k + 1) % 6], -0.2], 1, u)); lay(cl((p - 0.07) / 0.35) * N, (k, u) => { const i = k * 7 % N, r = RAY[i].len; line(at(i, 0.4), at(i, 6), 0.2, cl(u * r / 6)); if (u * r > 6) line(at(i, 6), at(i, r), 0.8, (u * r - 6) / (r - 6)); });
  lay(cl((p - 0.42) / 0.55) * (WEB.TURNS * N - 30), (k, u) => { const j = Math.floor(k / N), i = k % N, n = (i + 1) % N, r = arm(i, j); line(at(i, r), at(n, arm(n, n ? j : j + 1)), r / RAY[i].len, u); });
  for (let k = 0; k < 58 * ash; k++) { const h = i => hh(k, i, 73), i = Math.floor(h(2) * N), c = at(i, mix(2.4, RAY[i].out, Math.sqrt(h(3)))), z = 0.3 + 0.7 * h(4) ** 2, paper = k % 9 === 0; m.poly(ring(4, q => { const f = h(5) * 6 + (calm ? 0 : 0.5 * Math.sin(t * 1.3 + k)) + q * TAU / 4, l = z * (0.6 + 0.7 * hh(k, q, 75)) * (paper ? 1.5 : 1); return [c[0] + Math.cos(f) * l, c[1] + Math.sin(f) * l - 0.3 * z, c[2] + 0.15]; }), paper ? T(0.9, { id: 3, emis: 0.04 }) : { ...DARK, id: 2 }); }
  return tip;
}
// свет от неё. Ночью место шепчет только у света (main.js): здесь — когда дождались
export const webLamp = { x: HX, y: 15, z: -2, r: 66, k: 0, breath: 0.12, dot: false, stop: p => p, at: () => ({ x: HX, y: 15, z: -2, k: spun.lit > 0.05 ? 0.5 * spun.lit * smooth(spun.p * 1.2) : 0 }) };
// паук; a — куда головой
function spider(m, x, y, z, a, k) { const o = Q(m, 0.02); m.push().move(x, y, z).rotZ(a).scale(k); for (const [v, r] of [[-0.5, 0.56], [0.28, 0.3]]) disc(m, 0, v, 0.1, () => m.lathe([[0, -1.1 * r], [0.85 * r, 0], [0, 1.1 * r]], 6, { ...o, smooth: true })); for (const s of [-1, 1]) for (const f of [0.95, 0.35, -0.35, -1.05]) { const c = h => [s * 0.95, 0.25 + f * 0.8 + h, 0.5]; m.quad([s * 0.15, 0.2, 0.1], c(-0.06), c(0.06), [s * 0.15, 0.3, 0.1], o); m.tri(c(-0.06), [s * 1.35, 0.2 + f * 1.75, 0], c(0.06), o); } m.pop(); }

// ── ЦВЕТЫ ВЬЮНКА ── открыты, пока светло и сухо; ночью раскрываются те, что у проёма (четвёртое число), — на его свет
const BELLS = [[-28.4, 6.4, 14.6, 0], [-27.2, 12.6, 13.8, 0], [-28.1, 18, 14.4, 0], [26.3, 8.4, 15.2, 0], [27.3, 16.2, 14.6, 0], [26.1, 23.4, 14, 0], [25.2, 36.8, 12.4, 0], [23.6, 41.6, 10.6, 0], [22.9, 11, 9.8, 0], [19.2, 46.6, 7.4, 0.3], [14.2, 46.4, 7.2, 0.7], [11.9, 44.9, 3.6, 1], [10.6, 42.6, 1.4, 1]], wide = BELLS.map(() => 1);
function bell(m, [x, y, z, near], i, open) { const k = 0.9 + 0.2 * hh(i, 1, 79), s = near > 0.9 || x > 0 ? -1 : 1, r = k * mix(0.16, 1.15, open), h = k * mix(1.5, 0.8, open), at = (j, q = 1) => { const f = j / 5 * TAU; return [Math.cos(f) * r * q, Math.sin(f) * r * q, h * q]; }; m.push().move(x, y, z).rotY(s * 0.6).rotX(-0.3); for (let j = 0; j < 5; j++) m.tri([0, 0, 0], at(j), at(j + 1), T(0.98, { emis: 0.02, id: 220 + j % 3 })); m.poly(ring(5, j => at(j, 0.3)), DARK); m.pop(); }
// плеть в проёме: «туда и обратно, будто проверяет, открыто ли»
function feeler(m, t, wind, calm) { const A = (0.1 + 0.55 * wind) * (calm ? 0.3 : 1), P = ring(6, i => { const s = i / 5, f = A * (Math.sin(t * 1.05 - s * 1.1) + 0.35 * Math.sin(t * 2.3 + 1)) * s ** 0.8; return [10.8 - 1.1 * s + 0.25 * Math.sin(t * 0.8 + s * 2) * s, 44.5 - 9.2 * s * Math.cos(f), 0.4 + 9.2 * s * Math.sin(f)]; }); strand(m, xyz, P, 0.17, 0.08, Q(m, 0.2)); for (let i = 1; i < 6; i++) { const p = P[i], s = i % 2 ? 1 : -1; sprig(m, (u, v, n) => [p[0] + u, p[1] + v, p[2] + n], s * 0.5, 0, 0.1, s * 0.5, 0.95 - 0.08 * i, Q(m, 0.66)); } }
const PLUCK = [1.7, b => b.hit(1, [[880, 1, 0.42], [1762, 0.42, 0.3], [2647, 0.2, 0.2], [3535, 0.08, 0.12]], 0.7)], TORN = [0.5, b => b.hiss(0.5, u => 5200 - 3400 * u, u => 8200 - 4200 * u, 0.3, 0, 0.08, 2.2, 260).grit(0.4, 26, 1600, 5200, 1.2, 0.34)], SWAY = creakOf('hinge', [9, 15, 8], 0.6, 0.12);
export function glowGates(m, tk, calm, g, E) {
  const t = tk / 60, far = Math.hypot(E.x, E.z), wind = E.wind || 0, rays = p => Math.floor(cl((p - 0.07) / 0.35) * N), n0 = rays(spun.p), tear0 = spun.tear, q = waitStep(E, t), a = (calm ? 0.3 : 1) * (0.012 + 0.11 * wind) * (Math.sin(t * 1.35) + 0.4 * Math.sin(t * 2.2 + 1)); blank(m, a); if (far > 200) return;
  const gone = t - q.tear, more = { t, ash: cl(burnt() / 90), calm }; if (gone < 1) drawWeb(m, q.was, q.lit, E, { ...more, gone: Math.max(gone, 1e-3) }); else if (q.p > 0) { const [x, y] = drawWeb(m, q.p, q.lit, E, more), [u, v] = q.tip; if (Math.hypot(x - u, y - v) > 0.05) q.turn = Math.atan2(y - v, x - u) - Math.PI / 2; q.tip = [x, y]; if (far < 120) spider(m, x, y, -0.1, q.p >= 1 ? Math.PI : q.turn, 0.85); } else if (far < 60) spider(m, 2.9, PLATE.AT - 2.5 * Math.cos(a), -0.45 - 2.5 * Math.sin(a), 0.5, 0.7);
  if (far < 120) { const day = E.night || AIR.noon > 0.4 || AIR.rain > 0.25 ? 0 : 1, bare = fell(g, 'gates', 30); if (!bare) BELLS.forEach((b, i) => { wide[i] += (Math.max(day, b[3] * smooth((q.lit * q.p - 0.25) * 2)) - wide[i]) * 0.014; bell(m, b, i, smooth(wide[i])); }); if (!bare) feeler(m, t, wind, calm); if (AIR.wet > 0.25) arcs(m, g, { tone: 0.1, code: C.WATER, emis: 0 }, 1.8 * smooth((AIR.wet - 0.25) * 2), 0.17); }  // в дождь дуга полна воды
  if (E.seam) return; const n = rays(q.p); if (n > n0 && n < N) sound(E, 'gt-ray', PLUCK, 0, 0, { R: 150, lv: 0.022, rate: Math.round(8 + cl((19 - RAY[(n - 1) * 7 % N].len) / 9) * 8) / 8 });  // луч — струна: короче — выше, по обертонам одной ноты
  if (q.tear !== tear0) sound(E, 'gt-torn', TORN, 0, 0, { R: 120, lv: 0.03 }); const beat = Math.floor(t / 6.7); if (beat !== q.beat && q.beat !== undefined && wind > 0.22) sound(E, 'gt-sway', SWAY, 0, 0, { R: 130, lv: 0.012 + 0.02 * wind, rate: 1.1 + 0.2 * roll(beat, 3) }); q.beat = beat;
}
// ── СЕСТЬ ── лицом к проходу
export function gateSeats({ S: me, ZS, p, gx, gy, k }) { const x = -15.4, z = 11.2, seat = { x: gx + x * k, y: gy + z * k / ZS, yaw: Math.atan2(x - 1.2, -z), pitch: 0.06 }, near = () => !me.seated && burnt() < 0 && Math.hypot(me.x - seat.x, (me.y - seat.y) * ZS) < 26; return [{ id: 'gates_seat', X: p[0] + x * k, Y: p[1] + GATE.SIT, Z: p[2] + 7.8 * k, name: '', look: '', r: 8, size: 5, min: 0, seat, useLabel: '⌂ сесть', get use() { return near() ? 'sit' : null; }, shown: near }]; }

// ── ВБЛИЗИ ── мох на пороге; царапины дуги и клин; в будке — бледный след ножек скамейки и ключа; трещина под скобами
export function closeGates(m, g) {
  const bare = fell(g, 'gates');
  for (const [x, z, R] of [[-8, 0.9, 1.9], [-3.9, -0.5, 1.5], [0.4, 1, 2.4], [4.9, 0, 1.6], [9.2, 0.8, 2]]) mossPad(m, x, z, R, { y: 0.72, h: 0.55, seed: x * 3 + 40, n: 8, tufts: 6, sz: 0.62 });
  for (let i = 0; i < 15; i++) { const r = k => roll(i, 81 + k), a = 0.75 * r(0); groove(m, g, GATE.L - 0.2 + 2.6 * (r(2) - 0.62), 0.05 + 0.06 * r(3), { ...(i % 3 ? DARK : T(1)), id: m.id() }, a, Math.min(1, a + 0.12 + 0.34 * r(1)), 7, 0.08 + 0.005 * i); }
  if (!bare) { const [x, , z] = wing(1)(12.2, 0, 1.1), o = Q(m, 0.34); m.push().move(x, paveY(g, x, z), z).rotY(0.9); for (const s of [0.6, -0.6]) m.tri([-2.2, 0, s], [1.1, 0, s], [1.1, 1.5, s], o); m.quad([-2.2, 0, 0.6], [1.1, 1.5, 0.6], [1.1, 1.5, -0.6], [-2.2, 0, -0.6], { ...WOOD(-0.02), hatch: 'along' }); rect(m, (u, v) => [1.1, v, -u], -0.6, 0, 0.6, 1.5, T(0.62)); m.pop(); }
  m.push().move(GATE.X, 0, 0).rotZ(-0.018); { const P = [[1.9, 42, 0], [1.1, 38.8, 0.18], [1.7, 36.6, 0.24], [0.5, 33.2, 0.27], [0.9, 31, 0.24], [-0.5, 27.6, 0.16], [-0.2, 25.6, 0]], id = m.id(), z = GATE.A + 0.2; for (let i = 0; i < 6; i++) { const [a, b, w] = P[i], [x, y, v] = P[i + 1]; m.quad([x - v, y, z], [x + v, y, z], [a + w, b, z], [a - w, b, z], { ...DARK, id }); }
    for (const [x, y] of [[1.3, 37.4], [0.5, 30.4]]) { m.box(x - 1.5, y - 0.2, z, x + 1.5, y + 0.2, z + 0.28, FE(0.04)); for (const q of [-1.5, 1.5]) m.poly(ring(7, i => { const f = i / 7 * TAU, r = 0.55 + 0.2 * roll(i, y); return [x + q + Math.cos(f) * r, y + Math.sin(f) * r, z + 0.05]; }), Q(m, 0.62)); } } m.pop();
  if (!bare) disc(m, -25.95, 12.7, 10.3, () => m.rotZ(0.16).rotX(-0.24).lathe([[0.86, -2], [1.35, -0.9], [1.6, 0], [1.3, 1], [0.8, 2.1]], 8, { ...T(0.42), smooth: true }));
  // в гнезде для камня — птичье, тоже пустое
  if (!bare) disc(m, -GATE.X - 3.5, 13.35, 0.7, () => { for (let i = 0; i < 26; i++) { const r = k => roll(i, 101 + k), a = i * 2.4, y = 1.1 * r(1), q = 1.3 + 0.4 * y, P = (f, l, v) => [Math.cos(f) * l, v, Math.sin(f) * l * 1.3]; m.tri(P(a, q, y), P(a, q, y + 0.16), P(a + 1.1 + 0.9 * r(0), 1.3 + 0.9 * r(3) ** 3, y + 0.5 * r(4)), T(0.5 + 0.4 * r(5), { id: 230 + i % 7 })); } });
  if (!bare) for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, a = roll(i, 95) * TAU, x = s * GATE.X + Math.cos(a) * 6.6, z = Math.sin(a) * 6.4; if (s > 0 || z < 3) tuft(m, x, g(x, z) - 0.3, z, i); }
  for (const [a, b, c, d] of [[-11.9, 37, -7.6, 44.1], [-11.9, 35.4, -9.4, 41], [11.6, 34.6, 8.8, 44.1]]) strand(m, xyz, [[a, b, -0.2], [c, d, -0.2]], 0.04, 0.04, { ...BONE, id: 247 });
}
