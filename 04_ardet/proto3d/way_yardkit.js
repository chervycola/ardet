// ═══════════════════════════════════════
// ВХОДЫ СО ДВОРА — общее для трёх (way_abyss.js, way_kamch.js, way_star.js; свод — way_yards.js). Меры, краски, оси — waykit.js.
// Чистый модуль.
// ═══════════════════════════════════════
import { BONE, TAU, cl, roll, smooth, T } from './waykit.js';
// сколько секунд назад вход ответил; минус — ещё не нажимали
export const since = E => (E && Number.isFinite(E.deed) ? E.deed : -1);
// доля хода: с a по b секунду, мягко
export const span = (t, a, b) => smooth((t - a) / (b - a));
// тело вроде яйца: полуоси a, b, c вокруг точки
const EGG = { 5: [[0, -1], [0.72, -0.69], [1, 0], [0.72, 0.69], [0, 1]], 7: [[0, -1], [0.5, -0.87], [0.87, -0.5], [1, 0], [0.87, 0.5], [0.5, 0.87], [0, 1]] };
export const egg = (m, x, y, z, a, b, c, o, n = 8, q = 5) => m.push().move(x, y, z).scale(a, b, c).lathe(EGG[q], n, { smooth: true, ...o }).pop();
// скомканный лист: рваный многогранник, грани — складками. r — половина комка, seed — какой именно; sit — лежит на y
const ICO = (() => { const g = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-g, g]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const D = V.map((p, i) => V.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).filter(([d, j]) => j !== i && d < 2.1).map(q => q[1])), F = []; for (let i = 0; i < 12; i++) for (const j of D[i]) for (const k of D[i]) if (i < j && j < k && D[j].includes(k)) { const [A, B, C] = [V[i], V[j], V[k]], n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])]; F.push(n[0] * A[0] + n[1] * A[1] + n[2] * A[2] > 0 ? [i, j, k] : [i, k, j]); } return { V: V.map(p => p.map(v => v / Math.hypot(1, g))), F }; })();
export function wad(m, x, y, z, r, seed, o = {}) {
  const P = ICO.V.map(([a, b, c], i) => { const k = r * (roll(seed, i) < 0.3 ? 0.55 + 0.25 * roll(seed + 2, i) : 0.86 + 0.42 * roll(seed + 1, i)); return [a * k * 1.1, b * k * 0.86, c * k]; }), low = Math.min(...P.map(p => p[1])), ids = [m.id(), m.id(), m.id()], w = roll(seed, 31) * TAU, c = Math.cos(w), s = Math.sin(w), q = (o.spin || 0), cq = Math.cos(q), sq = Math.sin(q);
  const W = P.map(([a, b, d]) => { const b1 = b * cq - d * sq, d1 = b * sq + d * cq; return [x + a * c + d1 * s, y - (o.air ? 0 : low) + b1, z - a * s + d1 * c]; });
  ICO.F.forEach((f, i) => { const g = roll(seed + 5, i); m.tri(...f.map(k => W[k]), { ...(g < 0.24 ? T(0.6, { emis: 0.16 }) : BONE), ...(o.ink || {}), id: ids[Math.floor(roll(seed + 9, i) * 3)] }); });
  return -low;
}
// брус между двумя точками, квадратный: w — полуширина
export const bar = (m, a, b, w, o) => m.tube([a, b], w * 1.414, 4, o);
