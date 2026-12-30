// ═══════════════════════════════════════
// НИЗКИЕ ВХОДЫ — общее для way_low_*.js: земля в осях входа, яма, ступени вниз, протоптанное, трава. Свод — way_lows.js, набор всех входов — waykit.js.
// Оси входа: x — вправо для стоящего к нему лицом, y — вверх, z — наружу, на него; ноль — порог на земле.
// Чистый модуль.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, NIGHT, BONE, TAU, cl, mix, roll } from './waykit.js';

// высота земли в осях входа
export function soil(F, g) { const f = (x, z) => { const [u, v] = F.world(x, z); return g(u, v); }; f.tone = g.tone ?? 0.4; return f; }
// грань лицом туда, куда смотрит to: порядок точек считать не надо
export function face(m, P, ink, to) {
  let x = 0, y = 0, z = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return m.poly(x * to[0] + y * to[1] + z * to[2] < 0 ? P.slice().reverse() : P, ink);
}
// земля формы: красится как земля мира, контура внутри нет
export const DIRT = (tone, id, emis = 0) => ({ tone, code: C.GROUND, emis, id });
// протоптанное: полоса по земле вдоль ломаной [[x, z, полуширина], …], край неровный; к концам сходит на нет. tone — тон самой тропы
export function trodden(m, h, pts, tone, { lift = 0.22, seed = 1, ends = 2 } = {}) {
  const id = m.id(), P = []; for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let i = 0; i < n; i++) P.push([0, 1, 2].map(q => mix(a[q], b[q], i / n))); } P.push(pts.at(-1));
  const L = P.length, row = P.map(([x, z, w], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(L - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, W = [-1, -0.55, 0.55, 1].map((q, j) => q * w * (j === 0 || j === 3 ? 0.86 + 0.34 * roll(i, seed + j) : 1)); return W.map(q => { const X = x + nx * q, Z = z + nz * q; return [X, h(X, Z) + lift, Z]; }); });
  for (let i = 0; i + 1 < L; i++) for (let j = 0; j < 3; j++) { const e = Math.min(1, Math.min(i + 0.5, ends > 1 ? L - 1.5 - i : 99) / 4), t = mix(h.tone, tone, e * (j === 1 ? 1 : 0.55)); face(m, [row[i][j], row[i][j + 1], row[i + 1][j + 1], row[i + 1][j]], DIRT(t, id, 0.003), [0, 1, 0]); }
}
// пучок травы: n травинок из точки
export function tuft(m, x, y, z, n, tall, seed, ink) { for (let k = 0; k < n; k++) { const a = roll(seed, k) * TAU, l = tall * (0.55 + 0.6 * roll(seed + 3, k)), r = l * (0.18 + 0.5 * roll(seed + 5, k)), c = Math.cos(a), s = Math.sin(a), w = 0.16 + 0.1 * roll(seed + 7, k); m.tri([x - s * w, y, z + c * w], [x + s * w, y, z - c * w], [x + c * r, y + l, z + s * r], ink); } }
// ступени вниз от (x0…x1, z) в сторону минус z: n ступеней, ход run, подъём rise. fade — на которой ступени уже не видно ничего; носок ступени — светлой чертой
export function down(m, x0, x1, y, z, n, run, rise, { tone = 0.5, fade = n, nose = true, worn = 0, id = null } = {}) {
  const a = id ?? m.id(), b = m.id(), c = m.id();
  for (let k = 0; k < n; k++) { const q = cl(1 - k / fade, 0, 1), Y = y - k * rise, Z = z - k * run, t = tone * q * q; const ink = (tt, i) => (q < 0.12 ? { ...NIGHT, id: a } : { ...T(tt), id: i });
    m.quad([x0, Y - rise, Z], [x1, Y - rise, Z], [x1, Y, Z], [x0, Y, Z], ink(t * 0.5, a)); m.quad([x0, Y - rise, Z], [x1, Y - rise, Z], [x1, Y - rise, Z - run], [x0, Y - rise, Z - run], ink(t, b));
    if (nose && q > 0.12) { const w = worn ? (x1 - x0) * 0.5 * (1 - worn) : 0, xm = (x0 + x1) / 2; for (const [p, r] of worn ? [[x0, xm - w], [xm + w, x1]] : [[x0, x1]]) m.quad([p, Y - 0.34, Z + 0.05], [r, Y - 0.34, Z + 0.05], [r, Y, Z + 0.05], [p, Y, Z + 0.05], { ...T(Math.min(0.95, 0.35 + 0.6 * q)), id: c }); } }
}
// упоры кругами вдоль отрезка: [[x, z, r], …]
export const along = (a, b, r, step = 5) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); return Array.from({ length: n + 1 }, (_, k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), r]); };
export { C, T, NIGHT, BONE, TAU, cl, mix, roll };
