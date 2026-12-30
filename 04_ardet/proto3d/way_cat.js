// ═══════════════════════════════════════
// КОТ У ЛЮКА — чёрный, той же породы, что в окне дома №7 (models.js blockCat) и в пожарном шкафу (napbox.js): ночь сплошной краской, у каждой части свой контур, глаз — светлой чертой, закрыт.
//   Позы — точками: круп, спина, лопатки, голова, лапы, хвост; между позами точки ведутся мягко. Кот занят собой: ни на кого не смотрит.
// Оси кота: +z — куда идёт, +x — его левый бок, y — вверх; ноль — на полу под серединой. Меры — единицы мира, рост сидя — около семи.
// ═══════════════════════════════════════
import { NIGHT, BONE, TAU, cl, mix, smooth } from './waykit.js';
import { spline } from './mesh.js';
import { egg } from './way_yardkit.js';
const V = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// круп, спина, лопатки, шея, голова, наклон головы (вниз +), поворот её; ляжка; лапы: передние и задние (левая, правая — зеркально, кроме шага); хвост
export const POSE = {
  sit: { rump: [0, 1.7, -1.9], back: [0, 3.5, -1.5], chest: [0, 3.9, 0.7], neck: [0, 5.3, 1.1], head: [0, 6.3, 1.7], nod: 0.2, thigh: [1.05, 1.5, -0.9, 1.0, 1.55, 1.7], fore: [0.55, 0, 1.7], hind: [1.15, 0, 0.5], elbow: 0.1, knee: 0.7, fat: 1.06, tail: [[-0.3, 0.9, -3.1], [-1.6, 0.45, -3.6], [-2.8, 0.42, -2.6], [-3.1, 0.42, -0.8], [-2.5, 0.42, 0.8]] },
  stand: { rump: [0, 4.0, -2.8], back: [0, 4.35, -0.2], chest: [0, 4.0, 2.4], neck: [0, 5.1, 3.7], head: [0, 5.9, 4.7], nod: 0.12, thigh: [0.75, 3.1, -2.6, 0.8, 1.6, 1.25], fore: [0.6, 0, 2.6], hind: [0.7, 0, -3.0], elbow: 0.35, knee: 0.9, fat: 1, tail: [[0, 4.6, -4.0], [0, 5.4, -5.2], [0.1, 6.6, -5.9], [0.2, 7.9, -5.8], [0.2, 8.7, -5.1]] },
  bow: { rump: [0, 5.3, -2.5], back: [0, 3.7, -0.4], chest: [0, 2.0, 2.0], neck: [0, 2.3, 3.6], head: [0, 2.9, 4.6], nod: -0.25, thigh: [0.75, 3.9, -2.5, 0.8, 1.7, 1.2], fore: [0.75, 0, 5.7], hind: [0.75, 0, -2.7], elbow: -0.5, knee: 0.7, fat: 0.94, tail: [[0, 6.3, -3.4], [0, 7.7, -4.0], [0.1, 9.2, -3.8], [0.3, 10.2, -2.9], [0.4, 10.6, -1.9]] },
};
export const blend = (A, B, k) => { const o = {}; for (const q of Object.keys(A)) o[q] = q === 'tail' ? A.tail.map((p, i) => V(p, B.tail[i], k)) : Array.isArray(A[q]) ? V(A[q], B[q], k) : mix(A[q], B[q], k); return o; };
// собрать: P — поза, o: step — фаза шага (или null), gait — размах шага 0…1, lift — высота пола под точкой (x, z) кота, ear — дёрнуть ухом, tip — кончик хвоста, br — вдох
export function buildCat(m, P, { step = null, gait = 1, lift = () => 0, ear = 0, tip = 0, br = 0 } = {}) {
  const fur = () => ({ ...NIGHT, tone: 0.05, id: m.id() }), body = fur(), b = 1 + 0.03 * br;
  // туловище одним чехлом: от крупа к шее
  const R = [[0, 0.5, 0.5], [0.12, 1.25, 1.3], [0.35, 1.36, 1.5], [0.6, 1.3, 1.5], [0.8, 1.12, 1.35], [1, 0.78, 0.86]], rad = u => { let i = 0; while (i < R.length - 2 && u > R[i + 1][0]) i++; const [a, w0, h0] = R[i], [c, w1, h1] = R[i + 1], k = smooth((u - a) / (c - a)); return [mix(w0, w1, k) * P.fat * b, mix(h0, h1, k) * P.fat * b]; };
  const back = [V(P.rump, P.back, -0.42), P.rump, P.back, P.chest, P.neck]; m.sweep(spline(back, 3), rad, 9, { ...body, cap: 'ab', front: [0, 1, 0] });
  // голова: череп, морда, уши; глаз закрыт
  const hd = fur(); m.push().move(...P.head).rotX(P.nod); egg(m, 0, 0, 0, 1.12, 1.05, 1.16, hd, 9, 7); egg(m, 0, -0.36, 0.92, 0.62, 0.5, 0.6, hd, 6); for (const s of [-1, 1]) { m.push().move(s * 0.66, 0.66, -0.12).rotZ(-s * (0.24 + (s > 0 ? ear * 0.7 : 0))).rotY(s * 0.35); m.taper(-0.5, -0.26, 0.5, 0.26, 0, -0.05, -0.05, 0.05, 0.05, 1.28, hd); m.pop(); const o = { ...BONE, id: hd.id }; m.tube([[s * 0.92, 0.16, 0.62], [s * 0.86, 0.05, 0.82], [s * 0.7, 0.08, 0.98]], 0.055, 3, o); } m.pop();
  // ляжки
  const [tx, ty, tz, ta, tb, tc] = P.thigh; for (const s of [-1, 1]) egg(m, s * tx, ty, tz, ta, tb, tc, fur(), 9);
  // лапы: от лопатки и от колена до пола; в шаге — своим чередом
  const legs = [[P.fore, P.chest, 0, 1, P.elbow], [P.fore, P.chest, 0.5, -1, P.elbow], [P.hind, [0, P.thigh[1], P.thigh[2]], 0.5, 1, -P.knee], [P.hind, [0, P.thigh[1], P.thigh[2]], 0, -1, -P.knee]];
  for (const [paw, root, ph, s, bend] of legs) { let [x, y, z] = paw; if (step !== null) { const u = ((step + ph) % 1 + 1) % 1, air = u < 0.42, q = air ? u / 0.42 : (u - 0.42) / 0.58; z += gait * (air ? mix(-1.7, 1.7, smooth(q)) : mix(1.7, -1.7, q)); y += air ? gait * 0.9 * Math.sin(q * Math.PI) : 0; } y += lift(s * x, z); const o = fur(), top = [s * (Math.abs(root[0]) + x * 0.85), root[1] - 0.35, root[2]], mid = [(top[0] + s * x) / 2, mix(top[1], y, 0.52), mix(top[2], z, 0.5) - bend]; m.sweep([top, mid, [s * x, y + 0.42, z - 0.05], [s * x, y + 0.3, z + 0.55]], u => mix(0.62, 0.36, u), 5, { ...o, cap: 'ab', fine: 2 }); }
  const T5 = P.tail.map((p, i) => (i === 4 ? [p[0], p[1] + 0.7 * tip, p[2] - 0.3 * tip] : i === 3 ? [p[0], p[1] + 0.2 * tip, p[2]] : p)); m.sweep(spline([V(P.rump, P.back, -0.3), ...T5].map((p, i) => (P.tail[4][1] < 1 && i > 1 ? [p[0], p[1] + lift(p[0], p[2]), p[2]] : p)), 2), u => mix(0.5, 0.34, u), 5, { ...fur(), cap: 'ab' });
  return m;
}
