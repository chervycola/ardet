// ═══════════════════════════════════════
// ВЕЛОСИПЕД У АВТОМАТА (q_vending.js) — «1. Крутите педали» (looks.js:266). Дорожный, настоящего роста: колесо двадцать восемь дюймов, седло на девяноста пяти сантиметрах. Заднего колеса нет — вместо
// него автомат: вилка приварена к его боку, цепь уходит внутрь, в щель. Ехать на нём некуда, переднее колесо стоит. Седло протёрто двумя впадинами до лоска; от одной педали осталась ось.
// Плоскость z = BK.z; ось x — назад, к автомату; меры — автомата. Чистый модуль (test/q_vending.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, hh, TAU } from './inks.js';
import { mix, smooth } from './roadkit.js';
import { sheet, steps } from './q_sheet.js';
const RUBBER = T(0.1), DARK = { tone: 0, code: C.SHADE, emis: 0 };
export const BK = { z: -6.4, bb: [-19.3, 4.3], rear: [-12.2, 5.2], head: [[-25.5, 9.9], [-24.5, 12.5]], r: 5.05, x: -28.9, slot: [-12, 5.1] };
export function wheel(m, x, y, z, r, { bare = false, turn = 0 } = {}) {
  const ring = (q, n) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * TAU) * q, y + Math.sin(i / n * TAU) * q, z]); if (!bare) m.tube(ring(r - 0.28, 20), 0.33, 4, RUBBER); m.tube(ring(r - 0.68, bare ? 16 : 20), bare ? 0.24 : 0.13, 3, T(bare ? 0.6 : 0.9));
  const o = { ...T(0.62), id: m.id() }; for (let i = 0; i < 14; i++) { if (bare && hh(i, 1, 23) < 0.25) continue; const a = i / 14 * TAU + 0.1 + turn, b = a + (i % 2 ? 0.5 : -0.5), p = [x + Math.cos(b) * 0.4, y + Math.sin(b) * 0.4, z + (i % 4 < 2 ? 0.34 : -0.34)], q = [x + Math.cos(a) * (r - 0.7), y + Math.sin(a) * (r - 0.7), z], nx = -Math.sin(a) * 0.035, ny = Math.cos(a) * 0.035; m.quad([p[0] - nx, p[1] - ny, p[2]], [q[0] - nx, q[1] - ny, q[2]], [q[0] + nx, q[1] + ny, q[2]], [p[0] + nx, p[1] + ny, p[2]], o); }
  m.tube([[x, y, z - 0.75], [x, y, z + 0.75]], 0.42, 6, { ...T(0.8), cap: true });
}
// burnt — без колеса (его крутит ветер, ruin_west.js), без резины, кожи и щитка
export function bike(m, g, k = 1, burnt = false) {
  const { z, bb, rear, head: [h0, h1], r, x } = BK, y = g(x, z) + r, p = ([a, b], d = 0) => [a, b, z + d], fr = { ...T(0.26 * k), id: m.id() }, st = [-16.55, 11.6], seat = [-15.95, 13.3];
  if (!burnt) wheel(m, x, y, z, r);
  for (const [a, b, q] of [[bb, st, 0.36], [[st[0] - 0.1, st[1] - 0.5], [h1[0] + 0.1, h1[1] - 0.5], 0.33], [bb, [h0[0] + 0.1, h0[1] + 0.3], 0.38], [h0, h1, 0.5]]) m.tube([p(a), p(b)], q, 5, fr);
  for (const s of [-1, 1]) { m.tube([p(bb, s * 0.45), p(rear, s * 0.6)], 0.22, 4, fr); m.tube([p([st[0] + 0.1, st[1] - 0.6], s * 0.3), p(rear, s * 0.6)], 0.19, 4, fr); m.tube(spline([p(h0, s * 0.5), [h0[0] - 0.9, h0[1] - 2, z + s * 0.62], [x + 1.5, y + 1.7, z + s * 0.62], [x, y, z + s * 0.62]], 2), u => 0.28 - 0.08 * u, 4, fr); }
  m.tube([p(st), p(seat)], 0.2, 5, T(0.9)); m.tube([p(h1), p([-24.2, 14.1])], 0.24, 5, T(0.9));
  // руль дорожный: рога назад, к седоку; грипсы
  for (const s of [-1, 1]) { const P = spline([[-24.3, 14.1, z], [-25.1, 14.5, z + s * 1.6], [-24.4, 14.9, z + s * 3.4], [-22.2, 14.6, z + s * 4.1]], 3); m.tube(P, 0.17, 4, T(0.95)); if (!burnt) m.tube([[-23.2, 14.75, z + s * 3.9], [-21.4, 14.45, z + s * 4.25]], 0.3, 5, { ...RUBBER, cap: true }); }
  if (burnt) return;
  // седло: кожа, протёрта двумя впадинами до лоска; пружины
  { const U = steps(-1, 1, 4), V = [0, 0.14, 0.34, 0.6, 0.82, 1], half = v => 0.34 + 1.5 * smooth((v - 0.3) / 0.6) * (1 - 0.3 * smooth((v - 0.85) / 0.15)), P = (u, v) => { const w = half(v); return [-18.9 + v * 4.3, 13.75 + 0.35 * v ** 2 - 0.72 * u * u * (0.5 + 0.5 * v) - 0.3 * Math.exp(-((Math.abs(u) - 0.55) ** 2) * 14 - ((v - 0.72) ** 2) * 18), z - u * w]; }; sheet(m, P, U, V, { ink: T(0.34 * k), inks: (i, j) => (j >= 2 && j < 4 && (i === 0 || i === 3) ? { tone: 0.78 * k } : undefined) }); for (const s of [-1, 1]) m.tube([[-15.2, 13.1, z + s * 0.9], [-15.3, 12.6, z + s * 0.75]], 0.24, 5, T(0.6)); }
  // щиток переднего колеса — лентой
  { const P = (u, v) => { const a = mix(0.35, 2.5, u); return [x + Math.cos(a) * (r + 0.42 - 0.25 * v * v), y + Math.sin(a) * (r + 0.42 - 0.25 * v * v), z - v * 0.62]; }; sheet(m, P, steps(1, 0, 9), [-1, 0, 1], { ink: T(0.44 * k) }); }
  // приварено: косынки на боку автомата, чёрная щель, куда уходит цепь
  m.box(rear[0] - 0.9, rear[1] - 1.1, z - 1.1, rear[0] + 0.6, rear[1] + 1.1, z - 0.55, T(0.3 * k)); m.box(rear[0] - 0.9, rear[1] - 1.1, z + 0.55, rear[0] + 0.6, rear[1] + 1.1, z + 1.1, T(0.3 * k));
  m.quad([-12.08, 3.6, z + 1.9], [-12.08, 3.6, z + 2.9], [-12.08, 7.2, z + 2.9], [-12.08, 7.2, z + 1.9], DARK);
}
// шатуны, звезда, педали и цепь: a — угол; d — насколько ушла цепь. Одна педаль — только ось: стёрта до железа
const RING = 1.45, CZ = BK.z + 1.15;
export function crank(m, a, far = false) {
  const { bb: [x, y] } = BK, z = CZ, P = (q, r, d = 0) => [x + Math.cos(q) * r, y + Math.sin(q) * r, z + d], st = { ...T(0.86), id: m.id() }, n = far ? 10 : 18;
  for (let i = 0; i < n; i++) { const q = a + i / n * TAU, w = a + (i + 1) / n * TAU; m.quad(P(q, RING - 0.32), P(q, RING), P(w, RING), P(w, RING - 0.32), st); if (!far) m.tri(P(q, RING), P((q + w) / 2, RING + 0.2), P(w, RING), st); }
  for (let i = 0; i < 5; i++) { const q = a + i / 5 * TAU, e = 0.13; m.quad(P(q - e * 2, 0.3), P(q - e, RING - 0.3), P(q + e, RING - 0.3), P(q + e * 2, 0.3), st); }
  const arm = { ...T(0.94), id: m.id() }; for (const s of [1, -1]) { const q = a + (s > 0 ? 0 : Math.PI), d = s > 0 ? 0.35 : -2.65, e = P(q, 2.5, d); m.tube([P(q, 0, d), e], u => 0.26 - 0.07 * u, 4, { ...arm, cap: true }); m.tube([e, [e[0], e[1], e[2] + s * 1.5]], 0.11, 4, arm); if (s > 0) { m.push().move(e[0], e[1], e[2] + 0.95).rotZ(0.12); m.box(-0.75, -0.2, -0.72, 0.75, 0.2, 0.72, { ...RUBBER, id: m.id() }); m.pop(); } }
  m.tube([[x, y, BK.z - 1.5], [x, y, z + 0.5]], 0.36, 6, { ...arm, cap: true });
}
// цепь: верх натянут, низ провис; светлые звенья бегут по ней
const CHAIN = [[[BK.bb[0], BK.bb[1] + RING], [-11.9, 6.2]], [[BK.bb[0], BK.bb[1] - RING], [-11.9, 4.4]]];
export function chain(m, d, pull) {
  const o = { ...T(0.12), id: m.id() }, l = { ...T(0.9), id: m.id() }; CHAIN.forEach(([a, b], j) => { const sag = j ? 0.75 + 0.3 * (1 - pull) : 0.12 * (1 - pull), at = u => [mix(a[0], b[0], u), mix(a[1], b[1], u) - sag * 4 * u * (1 - u), CZ]; m.tube(steps(0, 1, 6).map(at), 0.13, 4, o); const n = 11, dir = j ? -1 : 1; for (let i = 0; i < n; i++) { const u = (((i + dir * d) / n) % 1 + 1) % 1, p = at(u), q = at(Math.min(1, u + 0.45 / n)); m.quad([p[0], p[1] - 0.1, CZ + 0.16], [q[0], q[1] - 0.1, CZ + 0.16], [q[0], q[1] + 0.1, CZ + 0.16], [p[0], p[1] + 0.1, CZ + 0.16], l); } });
}
