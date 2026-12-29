// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Люк (равнина 8). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Пермская тайга, 19 марта 1965: первый, кто вышел в космос, не мог выйти в лес. Люк отстрелили, а его подпёрла берёза; шар раскачивали изнутри, пока люк не выдавили.
//   В том же полёте — первый рисунок в космосе: восход, цветные карандаши на нитках. Островок тайги и снега лежит посреди степи.
//   Шар раскачивается сам, изнутри: четыре толчка в лад, каждый сильнее, и люк глухо бьёт в берёзу; отдых; снова. С дерева сыплет. Подошёл близко — бьют злее, и третий удар
//   выдавливает люк: он сползает по стволу и ложится в снег. Внутри никого. Один раз — помнится. В другой приход от люка уходит лыжня: два следа, до кромки снега.
//   Качание — счёт, а не картинка: тяжёлый маятник с трением, толчки в лад, упор — ствол. Дошёл огонь: берёза подгорела у корня, люк её доломал и упал. После огня: шар, чёрные стволы,
//   у шара обгорелый пень, рядом сам ствол — излом к излому — и люк на земле.
// Оси: +x — восток, +z — юг. Начало — под шаром. В мерах шара: +z — куда смотрит люк, y — вверх.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, hit, sound } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 }, SUN = { tone: 0.9, code: C.CANDLE, emis: 0 };
const NEEDLE = { ...T(0.27), emis: 0.12 }, BARK = { ...T(0.28), emis: 0.08 }, COAL = T(0.06), SNOW = { tone: 1, code: C.GROUND, emis: 0.3 };

// AT — где в мире; R — радиус шара, Y — высота середины над землёй; AZ — куда смотрит люк (к дороге), EL — насколько вверх; HR — радиус люка; NEAR, OUT — ближе этого бьют злее
// и ближе этого люк выходит; MAX — на сколько шар успевает качнуться, пока не упрётся в ствол
export const HATCH = { AT: [22282, 6893], R: 18, Y: 15.5, AZ: -Math.PI / 2 - 0.12, EL: 0.2, HR: 8.6, NEAR: 150, OUT: 84, MAX: 0.1, FAR: 620, SEEN: 1600, W: TAU / 2.1 };
const F = [Math.sin(HATCH.AZ), Math.cos(HATCH.AZ)], L = [F[1], -F[0]], from = (a, b) => [F[0] * a + L[0] * b, F[1] * a + L[1] * b];   // a — вперёд от люка, b — вбок
const PIN = from(HATCH.R + 2.9, -5.2);                                                     // берёза, что держит люк

// ── снег ── своя неровная поверхность: лопастной край, намёты у стволов, яма вокруг шара — упал и протаял
const EDGE = a => 100 + 13 * Math.sin(a * 2 + 0.8) + 8 * Math.sin(a * 3 + 2.1) + 6 * Math.sin(a * 7 + 0.4) + 3 * Math.sin(a * 13);
const TREES = [
  // порода (p — сосна, b — берёза), x, z, рост, наклон [x, z]
  ['p', 36, -16, 92, 0.03, 0.02], ['p', -6, -50, 84, -0.02, -0.03], ['b', 16, 38, 78, 0.04, 0.05], ['p', 58, 24, 86, 0.05, 0], ['b', -36, -34, 70, -0.06, -0.04], ['p', 28, -68, 80, 0, -0.04], ['b', 70, -34, 74, 0.05, -0.05], ['p', -20, 66, 74, -0.03, 0.04],
];
export const snowAt = (x, z) => {
  const r = Math.hypot(x, z), a = Math.atan2(x, z), E = EDGE(a), k = cl((E - r) / 20); if (r >= E) return -0.6; let h = 3.6 * smooth(k) - 0.5 + (0.9 * Math.sin(x * 0.07 + z * 0.045) + 0.7 * Math.sin(z * 0.11 - x * 0.03 + 1)) * k;
  for (const t of TREES) { const d = Math.hypot(x - t[1], z - t[2]); if (d < 14) h += 0.9 * (1 - d / 14); } const d = Math.hypot(x, z); h -= 2.2 * smooth(1 - (d - 14) / 12) + (d < 9.5 ? 7 : 0); h += 1.7 * Math.exp(-(((d - 30) / 8) ** 2)); return h;
};
// земля под снегом: кочки снег сглаживает — середина из пяти точек
const flat = (g, x, z) => { const v = [g(x, z), g(x + 9, z), g(x - 9, z), g(x, z + 9), g(x, z - 9)].sort((a, b) => a - b); return (v[1] + v[2] + v[3]) / 3; }, top = (g, x, z) => flat(g, x, z) + snowAt(x, z);
function snow(m, g) {
  const N = 48, U = [0, 0.07, 0.125, 0.18, 0.24, 0.3, 0.37, 0.46, 0.56, 0.67, 0.78, 0.88, 0.95, 1.01], id = m.id(), P = (j, k) => { const a = k / N * TAU, r = U[j] * EDGE(a), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, top(g, x, z), z]; };
  m.loft(U.slice(1).reverse().map((_, i) => { const j = U.length - 1 - i, row = []; for (let k = 0; k < N; k++) row.push(P(j, k)); return row; }), { ...SNOW, id });
  const c = P(0, 0); for (let k = 0; k < N; k++) m.tri(P(1, k), P(1, (k + 1) % N), c, { ...SNOW, id });
}

// ── деревья ── в вещи свои: высокие, лесные, голые снизу. coal — что останется от ствола
const trunkPts = (h, lx, lz, s) => { const P = []; for (let k = 0; k <= 6; k++) { const u = k / 6; P.push([lx * h * u * u + Math.sin(u * 5 + s) * 1.1 * u, h * u, lz * h * u * u + Math.cos(u * 4 + s) * 0.9 * u]); } return P; };
const onTrunk = (P, y) => { const q = cl(y / P[6][1]) * 6, i = Math.min(5, Math.floor(q)), f = q - i; return [0, 1, 2].map(v => mix(P[i][v], P[i + 1][v], f)); };
function pad(m, x, y, z, rx, ry, rz, s) {                                                 // лапа сосны: плоская тёмная подушка, сверху снег
  const n = 7, id = m.id(), sid = m.id(), row = (r, h, w) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, l = 1 + 0.22 * Math.sin(3 * a + s) + 0.2 * (roll(k, s) - 0.5); return [x + Math.sin(a) * rx * r * l, y + h * ry + w * (roll(k, s + 3) - 0.5), z + Math.cos(a) * rz * r * l]; }), A = row(0.55, -0.55, 0.6), B = row(1, -0.1, 1), D = row(0.72, 0.5, 0.5), top = [x, y + ry * 0.85, z];
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(A[k], A[j], B[j], B[k], { ...NEEDLE, id }); m.quad(B[k], B[j], D[j], D[k], { ...NEEDLE, id }); m.tri(D[k], D[j], top, { ...SNOW, id: sid }); if (k > 1) m.tri(A[0], A[k], A[k - 1], { ...NEEDLE, tone: 0.14, id }); }
}
function pine(m, h, lx, lz, s, coal) {
  const P = trunkPts(h, lx, lz, s), r = 2.9; m.tube(P, u => (r - 1.9 * u) * (coal ? 0.86 : 1), 6, coal ? COAL : BARK); if (coal) { for (let k = 0; k < 4; k++) { const p = onTrunk(P, h * (0.52 + k * 0.1)), a = roll(k, s) * TAU; m.tube([p, [p[0] + Math.sin(a) * 7, p[1] + 3, p[2] + Math.cos(a) * 7]], u => 0.7 - 0.5 * u, 3, COAL); } return; }
  for (let k = 0; k < 4; k++) { const p = onTrunk(P, h * (0.3 + k * 0.07)), a = roll(k, s + 1) * TAU; m.tube([p, [p[0] + Math.sin(a) * 6, p[1] - 0.6, p[2] + Math.cos(a) * 6]], u => 0.5 - 0.35 * u, 3, BARK); }   // сухие сучья
  for (let k = 0; k < 8; k++) { const u = 0.6 + k * 0.055, p = onTrunk(P, h * u), a = k * 2.4 + s, d = k === 7 ? 0 : (16 - k * 1.5) * (0.75 + 0.4 * roll(k, s + 2)), q = [p[0] + Math.sin(a) * d, p[1] + 2.5, p[2] + Math.cos(a) * d]; if (d && k < 6) m.tube([p, q], u2 => 0.8 - 0.4 * u2, 3, BARK); pad(m, q[0], q[1] + 1.5, q[2], 11.5 - k * 0.7, 4.4, 10 - k * 0.6, k + s * 7); }
}
function birch(m, h, lx, lz, s, coal, sway = [0, 0], low = 0) {                          // low — с какой высоты: сломанная падает без пня
  const P = trunkPts(h, lx, lz, s).map((p, k) => { const u = k / 6, w = u * u; return [p[0] + sway[0] * w, p[1], p[2] + sway[1] * w]; }); if (low) stem(m, P, low, h, 1, { ...BONE }); else m.tube(P, u => (2.5 - 1.8 * u) * (coal ? 0.86 : 1), 6, coal ? COAL : { ...BONE });
  if (!coal) { const id = m.id(); for (let k = 0; k < 13; k++) { const y = 3 + Math.pow(k / 13, 1.4) * h * 0.72, a = roll(k, s + 4) * TAU, p = onTrunk(P, y), r = 2.5 - 1.8 * y / h + 0.06, skip = y < low + 1, w = 0.45 + roll(k, s + 5) * 0.5, q = b => [p[0] + Math.sin(b) * r, 0, p[2] + Math.cos(b) * r], A = q(a - w), B = q(a), D = q(a + w), t = 0.35 + 0.55 * roll(k, s + 6); if (skip) continue; m.quad([A[0], y, A[2]], [B[0], y - t, B[2]], [B[0], y + t, B[2]], [A[0], y + t * 0.3, A[2]], { ...NIGHT, id }); m.quad([B[0], y - t, B[2]], [D[0], y, D[2]], [D[0], y + t * 0.3, D[2]], [B[0], y + t, B[2]], { ...NIGHT, id }); } }
  const n = coal ? 4 : 11, id = m.id(); for (let k = 0; k < n; k++) { const u = 0.42 + k / n * 0.55, p = onTrunk(P, h * u), a = k * 2.4 + s, d = (18 - 13 * (u - 0.42) / 0.55) * (0.8 + 0.4 * roll(k, s + 8)), e = [Math.sin(a), Math.cos(a)], o = coal ? COAL : { ...T(0.2), id }; m.tube([p, [p[0] + e[0] * d * 0.5, p[1] + d * 0.75, p[2] + e[1] * d * 0.5], [p[0] + e[0] * d, p[1] + d * 0.95, p[2] + e[1] * d]], q => (coal ? 0.6 : 0.85) - 0.6 * q, 3, o); if (!coal) for (const f of [0.62, 1]) { const x = p[0] + e[0] * d * f, z = p[2] + e[1] * d * f, y = p[1] + d * (f < 1 ? 0.8 : 0.95); m.tube([[x, y, z], [x + e[0] * 2.4, y - 3, z + e[1] * 2.4], [x + e[0] * 3, y - 9 - 5 * roll(k, f * 9), z + e[1] * 3]], q => 0.34 - 0.2 * q, 3, o); } }   // март: листа нет, висят голые плети
}
const tree = (m, g, t, i, coal) => { m.push().move(t[1], g(t[1], t[2]) - 0.5, t[2]); (t[0] === 'p' ? pine : birch)(m, t[3], t[4], t[5], i, coal); m.pop(); };
const PINNED = [82, -F[0] * 0.05, -F[1] * 0.05];                                         // берёза у люка: рост и наклон — от шара
// кусок ствола от высоты y0 до y1: толщина — по высоте, k — доля её (обугленный тоньше), end — доля у верхнего конца
const stem = (m, P, y0, y1, k, o, end = 1) => { const Q = [onTrunk(P, y0), ...P.filter(p => p[1] > y0 + 1 && p[1] < y1 - 1), onTrunk(P, y1)]; m.tube(Q, u => (2.5 - 1.8 * Q[Math.round(u * (Q.length - 1))][1] / P[6][1]) * k * (u === 1 ? end : 1), 6, o); };
// где сломается, когда подгорит: Y — высота пня, TO — куда ляжет (мимо люка и соседней берёзы), GAP — сколько от пня до комля, LEFT — докуда уцелеет обломок
const AXIS = trunkPts(...PINNED, 21), SNAP = { Y: 9, TO: from(0.342, -0.94), GAP: 7, LEFT: 54 };
// излом: щепа по краю чёрная, сердцевина светлая. up — 1 у пня, −1 у обломка; open — с какой стороны щепа короче: туда излом и раскрыт
function splint(m, up, open, id) {
  const [x, y, z] = onTrunk(AXIS, SNAP.Y), r = (2.5 - 1.8 * SNAP.Y / PINNED[0]) * 0.86, at = (a, q, h) => [x + Math.sin(a) * r * q, y + h, z + Math.cos(a) * r * q], raw = { tone: 0.5, code: C.GROUND, emis: 0.52, id: m.id() };
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, w = (a + b) / 2, h = (1 + 5.5 * (0.5 - 0.5 * (Math.sin(w) * open[0] + Math.cos(w) * open[1]))) * (0.7 + 0.6 * roll(i, up + 31)), A = at(a, 1, 0), B = at(b, 1, 0), D = at(w, 0.86, up * h), O = at(0, 0, 0), [q, e] = up > 0 ? [A, B] : [B, A]; m.tri(q, e, D, { ...COAL, id }); m.tri(e, q, D, raw); m.tri(q, e, O, raw); }
}
// верх сломанной берёзы — в свои оси: a — 0 стоит на пне, 1 лежит; up — 1 на снегу, 0 — снег сошёл, лежит на земле. f рисует его, как стоящий
function felled(m, g, a, f, up = 0) {
  const j = onTrunk(AXIS, SNAP.Y), al = Math.atan2(...SNAP.TO), q = l => [PIN[0] + SNAP.TO[0] * l, PIN[1] + SNAP.TO[1] * l], A = q(SNAP.GAP), B = q(SNAP.GAP + SNAP.LEFT - SNAP.Y), on = (p, r) => mix(g(...p) + r, top(g, ...p) - 0.4, up), ya = on(A, 1), yb = on(B, 0.7), k = smooth((a - 0.3) / 0.7);
  m.push().move(mix(PIN[0] + j[0], A[0], k), mix(g(...PIN) - 0.5 + j[1], ya, k), mix(PIN[1] + j[2], A[1], k)).rotY(al).rotX(a * (Math.PI / 2 - Math.atan2(yb - ya, SNAP.LEFT - SNAP.Y))).rotY(-al).move(-j[0], -j[1], -j[2]); f(); m.pop();
}
// что осталось: пень у шара и обломок поодаль, с двумя обгорелыми сучьями
const stump = (m, g) => { const id = m.id(); m.push().move(PIN[0], g(...PIN) - 0.5, PIN[1]); stem(m, AXIS, 0, SNAP.Y, 0.86, { ...COAL, id }); splint(m, 1, F, id); m.pop(); };
const stick = (m, g) => felled(m, g, 1, () => { const id = m.id(), [tx, tz] = SNAP.TO; stem(m, AXIS, SNAP.Y, SNAP.LEFT, 0.86, { ...COAL, id }, 0.4); splint(m, -1, [-tx * 0.6 + tz * 0.8, -tz * 0.6 - tx * 0.8], id);
  for (const [y, e, l] of [[26, 1, 7], [38, -1, 5]]) { const p = onTrunk(AXIS, y), x = -tz * e, z = tx * e; m.tube([p, [p[0] + x * l * 0.6 - tx * 0.8, y + l * 0.5, p[2] + z * l * 0.6 - tz * 0.8], [p[0] + x * l - tx * 1.4, y + l * 1.1, p[2] + z * l - tz * 1.4]], u => 0.75 - 0.5 * u, 3, { ...COAL, id }); } });

// ── купол ── полотнище упало на вершины и обвисло. Складки не нарисованы: круг ткани из десяти колец по тридцать шесть точек лёг на деревья под своим весом
const DOME = { J: 10, K: 36, R: 80, AT: [18, -8], TOP: 104 }; let cloth = null;
export function drape() {
  if (cloth) return cloth; const { J, K, R, AT, TOP } = DOME, n = 1 + J * K, p = new Float64Array(n * 3), q = new Float64Array(n * 3), S = [], ix = (j, k) => (j ? 1 + (j - 1) * K + (k + K) % K : 0);
  for (let j = 0; j <= J; j++) for (let k = 0; k < (j ? K : 1); k++) { const a = k / K * TAU, r = R * j / J, i = ix(j, k) * 3; p[i] = AT[0] + Math.sin(a) * r * 0.86; p[i + 1] = TOP - r * 0.1 + 2.2 * Math.sin(k * 5 + j); p[i + 2] = AT[1] + Math.cos(a) * r * 0.86; } q.set(p);
  const link = (a, b, l, s) => S.push([a, b, l, s]); for (let j = 1; j <= J; j++) for (let k = 0; k < K; k++) { const c = ix(j, k), r = R * j / J; link(ix(j - 1, k), c, R / J, 1); link(c, ix(j, k + 1), 2 * r * Math.sin(Math.PI / K), 1); if (j > 1) { link(ix(j - 2, k), c, 2 * R / J, 0.12); link(ix(j - 1, k + 1), c, Math.hypot(R / J, 2 * (r - R / J / 2) * Math.sin(Math.PI / K)), 0.25); } }
  // на чём висит: вершины и кроны
  const B = []; TREES.forEach((t, i) => { const [k, x, z, h, lx, lz] = t, P = trunkPts(h, lx, lz, i); if (k === 'p') for (const [u, r] of [[1, 9], [0.88, 13], [0.76, 15]]) { const v = onTrunk(P, h * u); B.push([x + v[0], v[1] + 3, z + v[2], r]); } else for (const [u, r] of [[1, 3.5], [0.93, 4], [0.86, 5], [0.78, 6], [0.7, 6]]) { const v = onTrunk(P, h * u); B.push([x + v[0], v[1], z + v[2], r]); } });
  // зацепился: над каждой вершиной одна точка ткани держится намертво, прочее провисает между ними
  const pin = new Map(); TREES.forEach((t, i) => { const v = onTrunk(trunkPts(t[3], t[4], t[5], i), t[3]), x = t[1] + v[0], z = t[2] + v[2]; let b = -1, d = 30; for (let k = 0; k < n; k++) { const e = Math.hypot(p[k * 3] - x, p[k * 3 + 2] - z); if (e < d && !pin.has(k)) { d = e; b = k; } } if (b >= 0) pin.set(b, [x, v[1] + (t[0] === 'p' ? 6 : 1.5), z]); });
  for (let it = 0; it < 230; it++) {
    for (let i = 0; i < n * 3; i += 3) for (let v = 0; v < 3; v++) { const w = p[i + v], d = (w - q[i + v]) * 0.965; q[i + v] = w; p[i + v] = w + d - (v === 1 ? 0.2 : 0); }
    for (let e = 0; e < 3; e++) for (const [a, b, l, s] of S) { const A = a * 3, D = b * 3, x = p[D] - p[A], y = p[D + 1] - p[A + 1], z = p[D + 2] - p[A + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (s < 1 && d > l) continue; const f = (d - l) / d * 0.5 * s; p[A] += x * f; p[A + 1] += y * f; p[A + 2] += z * f; p[D] -= x * f; p[D + 1] -= y * f; p[D + 2] -= z * f; }
    for (const [i, v] of pin) { const e = cl(it / 40); for (let c = 0; c < 3; c++) p[i * 3 + c] = q[i * 3 + c] = mix(p[i * 3 + c], v[c], e); }
    for (let i = 0; i < n * 3; i += 3) { for (const [x, y, z, r] of B) { const dx = p[i] - x, dy = p[i + 1] - y, dz = p[i + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-6, f = r / d; p[i] = x + dx * f; p[i + 1] = y + dy * f; p[i + 2] = z + dz * f; q[i] = mix(q[i], p[i], 0.7); q[i + 1] = mix(q[i + 1], p[i + 1], 0.7); q[i + 2] = mix(q[i + 2], p[i + 2], 0.7); } } if (p[i + 1] < 8) p[i + 1] = 8; }
  }
  const free = new Float64Array(n); for (let i = 0; i < n; i++) { let d = 1e9; for (const [x, y, z, r] of B) d = Math.min(d, Math.hypot(p[i * 3] - x, p[i * 3 + 1] - y, p[i * 3 + 2] - z) - r); free[i] = cl(d / 34); } return cloth = { p, free, ix };
}
// полотнище: клинья через один светлые; изнанка темнее. t — время, k — сила ветра, jolt — дёрнули стропами
function dome(m, y0, t, k, jolt) {
  const { J, K } = DOME, { p, free, ix } = drape(), at = (j, q) => { const i = ix(j, q), f = free[i] ** 1.4; return [p[i * 3] + f * k * (2.4 * Math.sin(t * 0.8 + q * 0.5 + j * 0.3) + 1.2), y0 + p[i * 3 + 1] + f * (k * 1.5 * Math.sin(t * 1.1 + q * 0.7) - jolt * 1.8), p[i * 3 + 2] + f * k * 1.8 * Math.sin(t * 0.7 + q * 0.4 + 1)]; };
  const rows = []; for (let j = J; j >= 0; j--) rows.push(Array.from({ length: K }, (_, q) => at(j, q)));
  const id = m.id(), id2 = m.id(), g = q => Math.floor(q / 3) % 2; m.loft(rows, { id, gores: q => (g(q) ? BONE : { tone: 0.36, code: 0, emis: 0.1 }) });
  m.loft(rows.map(r => r.slice().reverse()), { id: id2, gores: q => (g(K - 1 - q) ? { tone: 0.6, code: 0, emis: 0.12 } : { tone: 0.2, code: 0, emis: 0.04 }) });
}

// ── шар ── середина — начало, y — ось люка. Обмазка обгорела: снизу и с боку уголь, выше пятна
const PH = Math.asin(HATCH.HR / HATCH.R), stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
function ball(m) {
  const R = HATCH.R, N = 28, J = 13, id = m.id(), ang = j => Math.PI - (Math.PI - PH) * j / J, ring = (a, r) => Array.from({ length: N }, (_, k) => { const u = k / N * TAU; return [Math.sin(u) * Math.sin(a) * r, Math.cos(a) * r, Math.cos(u) * Math.sin(a) * r]; });
  m.loft(Array.from({ length: J + 1 }, (_, j) => ring(ang(j), R)), { id, inks: (k, j) => { const a = ang(j + 0.5), u = (k + 0.5) / N * TAU, up = 0.5 - 0.5 * Math.sin(a) * Math.cos(u), v = Math.sin(u * 2 + 1 + a * 1.4) * 0.6 + Math.sin(u * 5 - a * 3) * 0.4, q = up + 0.24 * v + (roll(k, j) - 0.5) * 0.1; return q < 0.42 ? COAL : q < 0.66 ? { tone: 0.3, code: 0, emis: 0.1 } : { tone: 0.62, code: 0, emis: 0.18 }; } });
  const r2 = R - 1.1, A = ring(PH, R), B = ring(PH + 0.03, r2), rim = { ...T(0.7), id: m.id() }; for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(A[k], A[j], B[j], B[k], rim); }                      // кромка проёма: светлый металл
  { const id2 = m.id(); m.loft(Array.from({ length: 6 }, (_, j) => ring(PH + 0.03 + (Math.PI - PH - 0.03) * j / 5, r2)), { ...NIGHT, id: id2 }); }
  // замки по кромке, второй люк, закрытый; бугель строп
  for (let k = 0; k < 10; k++) { const u = k / 10 * TAU; m.push().rotY(u).rotX(PH + 0.12); m.box(-0.8, R - 0.2, -0.6, 0.8, R + 0.5, 0.6, { ...T(0.5), id: m.id(), skip: 'd' }); m.pop(); }
}
function disc(m, r, h, n = 14, burnt = false) { m.lathe([[r * 0.97, -h], [r, 0], [r * 0.96, h * 0.7], [r * 0.5, h * 1.25], [0, h * 1.4]], n, { ...T(burnt ? 0.16 : 0.62), emis: burnt ? 0 : 0.2, id: m.id(), smooth: true }); m.poly(m.ring(n, -h, r * 0.97).reverse(), { ...T(0.62), id: m.id() }); for (const q of [0.35, 0.7]) { const id = m.id(), a = m.ring(n, -h - 0.08, r * q), b = m.ring(n, -h - 0.08, r * q + 0.35); for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(a[k], a[j], b[j], b[k], { ...NIGHT, id }); } } }
// рисунок: дуга земли, полоса света, круг солнца — цветным карандашом
function sheet(m) {
  const w = 4.6, h = 3.3, z = e => 0.06 + e * 0.05, id = m.id(); m.quad([-w, -h, 0.05], [w, -h, 0.05], [w, h, 0.05], [-w, h, 0.05], { ...BONE, id }); m.quad([w, -h, 0], [-w, -h, 0], [-w, h, 0], [w, h, 0], { ...BONE, id });
  const arc = x => -1.7 + 1.1 * (1 - (x / w) ** 2), band = (d0, d1, o, e) => { const i = m.id(); for (let k = 0; k < 8; k++) { const x0 = -w * 0.93 + k * w * 0.2325, x1 = x0 + w * 0.2325, j = q => 0.12 * Math.sin(q * 9 + e); m.quad([x0, arc(x0) + d0, z(e)], [x1, arc(x1) + d0, z(e)], [x1, arc(x1) + d1 + j(k + 1), z(e)], [x0, arc(x0) + d1 + j(k), z(e)], { ...o, id: i }); } };
  { const i = m.id(); for (let k = 0; k < 8; k++) { const x0 = -w * 0.93 + k * w * 0.2325, x1 = x0 + w * 0.2325; m.quad([x0, -h * 0.9, z(0)], [x1, -h * 0.9, z(0)], [x1, arc(x1), z(0)], [x0, arc(x0), z(0)], { ...NIGHT, id: i }); } }
  band(0.05, 0.65, RED, 1); band(0.65, 1.35, SUN, 1); { const i = m.id(), cx = 0.7, cy = 1.35, n = 10; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.tri([cx, cy, z(2)], [cx + Math.cos(a) * 1.25, cy + Math.sin(a) * 1.2, z(2)], [cx + Math.cos(b) * 1.25, cy + Math.sin(b) * 1.2, z(2)], { ...RED, id: i }); } }
}
// встать в шар: качнулся на th — покатился вперёд и наклонился
const inBall = (m, g, th) => { const { R, Y, AZ, EL } = HATCH, y = g(0, 0) + Y; m.push().move(F[0] * R * th, y, F[1] * R * th).rotY(AZ).rotX(th); return m; };
const toHatch = m => m.push().rotX(Math.PI / 2 - HATCH.EL);
// люк: на месте, но прижат стволом, — сверху чёрный серп; k — 0 на месте, 1 лежит в снегу
const LIE = from(HATCH.R + 9, 13);
function lid(m, g, th, k, burnt, bare = 0) {                                             // bare — 0 лежит на снегу, 1 — снег под ним сошёл
  const { R, HR } = HATCH, d = Math.cos(PH) * R; if (k <= 0) { inBall(m, g, th); toHatch(m).move(0, d + 1.4, 0).rotX(0.06).rotZ(-0.2).move(1.6, 0.9, 0.3); disc(m, HR, 1.1); m.pop(); m.pop(); return; }
  const a = [F[0] * (d + 2.4), g(0, 0) + HATCH.Y + R * 0.2 + 1, F[1] * (d + 2.4)], b = [LIE[0], mix(top(g, ...LIE) + 1.2, g(...LIE) + 0.6, bare), LIE[1]], s = cl(k / 0.45), f = cl((k - 0.35) / 0.65), slide = smooth(s) * 0.35, x = mix(a[0], b[0], mix(slide, 1, f)), z = mix(a[2], b[2], mix(slide, 1, f)), y = mix(a[1] - 5 * s * s, b[1], f * f);
  m.push().move(x, y, z).rotY(HATCH.AZ + 0.5 * f).rotX(mix(Math.PI / 2 - HATCH.EL + 0.17, 0.13 - 0.1 * bare, smooth(f))).rotZ(0.1 - 0.05 * f); disc(m, HR, 1.1, 14, burnt); m.pop();
}
// нутро: листок и карандаши на нитках; sw — как их качает
function inside(m, g, th, sw, t) {
  inBall(m, g, th); toHatch(m); m.rotX(-Math.PI / 2 + HATCH.EL * 0.6); const d = HATCH.R; m.push().move(1.5, -0.8, 8).rotZ(-0.08).scale(1.12); sheet(m); m.pop(); m.box(-9, -6.6, 6.4, 9, -5.4, 7.4, { ...T(0.5), id: m.id() });
  { const id = m.id(); for (const e of [-1, 1]) m.tube([[e * 7.8, -8, 7], [e * 7.8, 9, 7]], 0.4, 4, { ...T(0.4), id }); }
  [[-6.4, 9.2, BONE], [-4.2, 5.6, { ...T(0.55), emis: 0.3 }], [3, 2, SUN], [7.4, 7.4, RED]].forEach(([x, l, o], i) => { const a = sw * (1 + 0.2 * i) * 0.5 + 0.05 * Math.sin(t * 1.3 + i * 1.7), b = 0.04 * Math.sin(t * 0.9 + i); m.push().move(x, 9.4, 10.5 + (i % 2)).rotZ(b).rotX(a); m.tube([[0, 0, 0], [0, -l, 0]], 0.09, 3, { ...BONE, id: m.id() }); m.push().move(0, -l, 0).rotZ(0.5 - i * 0.35); m.tube([[0, 0.6, 0], [0, -3.2, 0]], 0.36, 5, { ...o, id: m.id() }); m.push().rotX(Math.PI).lathe([[0.36, 3.2], [0, 4.2]], 5, { ...BONE, id: m.id() }).pop(); m.pop(); m.pop(); });
  m.pop(); m.pop(); void d;
}
// стропы: от купола к бугелю на макушке шара, половина обвисла
const LINES = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33];
function lines(m, g, th, y0, t, k) {
  const { p, ix } = drape(), id = m.id(), top = [-F[0] * 8 + F[0] * th * 34, g(0, 0) + HATCH.Y + 15.4, -F[1] * 8 + F[1] * th * 34]; const cy = g(0, 0) + HATCH.Y; for (const q of LINES) { const i = ix(DOME.J, q) * 3, a = [p[i], y0 + p[i + 1], p[i + 2]], sag = 5 + 10 * roll(q, 5), P = []; if ((a[0] * F[0] + a[2] * F[1]) / Math.hypot(a[0], a[2]) > 0.35) continue;   // над люком строп нет: их срезали, чтобы обмотаться от мороза
    for (let j = 0; j <= 6; j++) { const u = j / 6, s = 4 * u * (1 - u), v = [mix(top[0], a[0], u) + s * k * 1.6 * Math.sin(t * 1.1 + q), Math.max(mix(top[1], a[1], u) - sag * s * (0.4 + 0.9 * u), g(0, 0) + 3), mix(top[2], a[2], u) + s * 5 * (roll(q, 8) - 0.5)], e = Math.hypot(v[0], v[1] - cy, v[2]), w = Math.max(1, (HATCH.R + 0.7) / e); P.push([v[0] * w, cy + (v[1] - cy) * w, v[2] * w]); } m.tube(P, 0.17, 3, { ...BONE, id }); }
  m.push().move(...top); m.box(-1.6, -2.6, -1.6, 1.6, 0.6, 1.6, { ...T(0.45), id: m.id() }); m.pop();
}
// лыжня: две пары следов от люка до кромки снега
const TRACK = [[25, 3], [40, -8], [50, -28], [46, -54], [30, -78], [8, -96], [-8, -112]].map(q => from(...q)), WAY = spline(TRACK.map(q => [q[0], 0, q[1]]), 5).map(q => [q[0], q[2]]);
function tracks(m, g, melted = null) { for (const [off, sh] of [[-3.4, 0], [3.4, 0.4]]) for (const e of [-0.95, 0.95]) { const id = m.id(), P = []; for (let j = 0; j <= 34; j++) { const u = (j + sh) / 35 * (WAY.length - 1), i = Math.min(WAY.length - 2, Math.floor(u)), f = u - i, A = WAY[i], B = WAY[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), x = mix(A[0], B[0], f) - dz / l * (off + e), z = mix(A[1], B[1], f) + dx / l * (off + e); if (Math.hypot(x, z) > EDGE(Math.atan2(x, z)) - 5) break; P.push([x, top(g, x, z) + 0.3, z, dx / l, dz / l]); }
  for (let j = 0; j < P.length - 1; j++) { const a = P[j], b = P[j + 1], w = 0.42; if (melted && melted(a[0], a[2])) continue; const q = [[a[0] - a[4] * w, a[1], a[2] + a[3] * w], [a[0] + a[4] * w, a[1], a[2] - a[3] * w], [b[0] + b[4] * w, b[1], b[2] - b[3] * w], [b[0] - b[4] * w, b[1], b[2] + b[3] * w]]; m.quad(...q, { ...T(0.12), id }); m.quad(...q.slice().reverse(), { ...T(0.12), id }); } } }

// ── память ── люк вышел один раз
const KEY = 'ardet3d_hatch'; export const hatchWas = () => { try { return !!JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return false; } }; let sawIt = false; /* вышел при нём, и он ещё рядом: мир бывает собран заново, а лыжне взяться неоткуда */ const hatchSave = () => { sawIt = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится */ } };

// ── качание ── маятник: th — наклон к берёзе, v — скорость. Внутри толкают в лад: четырежды, каждый раз сильнее; потом отдых. near — рядом стоят: злее и отдых короче
export const swing0 = () => ({ th: 0, v: 0, push: 0, n: 0, rest: 2, hits: 0, hard: 0, jolt: 0 });
export function swingStep(s, dt, near, quiet) {
  const w = HATCH.W; let knock = 0; s.v += (-w * w * s.th - 0.55 * s.v) * dt;
  if (!quiet) { if (s.rest > 0) { s.rest -= dt; if (s.rest <= 0) { s.n = 0; s.push = 0.34; } } else if (s.push > 0) { s.push -= dt; s.v += (near ? 1.12 : 0.56) * (0.55 + 0.28 * s.n) * dt; if (s.push <= 0) { s.n++; s.wait = true; } } else if (s.wait && s.v > 0 && s.was <= 0) { s.wait = false; if (s.n >= 4) s.rest = near ? 1.6 : 6 + 4 * roll(s.hits, 3); else s.push = 0.34; } }
  s.was = s.v; s.th += s.v * dt; if (s.th > HATCH.MAX && s.v > 0) { knock = cl(s.v / 0.2); s.th = HATCH.MAX; s.v *= -0.35; s.jolt = Math.max(s.jolt, knock); s.hits++; }
  if (s.th < -HATCH.MAX * 1.5) { s.th = -HATCH.MAX * 1.5; s.v *= -0.2; } s.jolt *= Math.exp(-dt * 2.2); return knock;
}

// ── сборка ── горючее: снег и лес; железо и уголь: стволы внутри коры, после огня — и шар; купол — своей моделью: дышит на ветру
export function buildWood(m, g) { snow(m, g); TREES.forEach((t, i) => tree(m, g, t, i, false)); return m; }
export function buildIron(m, g, o = {}) {
  TREES.forEach((t, i) => tree(m, g, t, i, true)); if (!o.hot) return m;
  stump(m, g); stick(m, g); inBall(m, g, 0); toHatch(m).stamp(part('шар', ball)); m.pop(); m.pop(); lid(m, g, 0, 1, true, 1);                 // берёза переломилась — держать люк нечему. Пока снег не сошёл, обломок и люк лежат под ним
  m.tri([0, 20, 0], [0, 20, 0], [0, PINNED[0], 0], COAL); return m;                       // грань без ширины: копоть считается от роста куска (burnlook.js), а рост шару давала стоячая берёза — без неё он почернел бы весь
}
// купол в горящем кольце — неподвижный: сгорит вместе с вершинами, на которых висит
export function buildDome(m, g, o = {}) { if (o.hot) dome(m, g(0, 0), 0, 0.25, 0); return m; }
const NOW = { jolt: 0, t: 0 };                                                            // толчок шара доходит до купола по стропам
export const domeEvery = d => (d < 260 ? 2 : d < 700 ? 6 : 60);
export function liveDome(m, tk, E, g) { if (Math.hypot(E.x, E.z) > HATCH.SEEN && cloth === null) return; dome(m, g(0, 0), tk / 60, (0.25 + cl(E.wind || 0) * 1.1) * (E.calm ? 0.2 : 1), E.calm ? 0 : NOW.jolt); }
const thud = [1.1, b => b.hit(1, [[46, 1, 0.16], [71, 0.8, 0.12], [118, 0.5, 0.07], [196, 0.3, 0.05], [331, 0.12, 0.05]], 9).hiss(0.08, 90, 700, 0.12)];
const grind = [1.3, b => b.rub(1, [[143, 1, 0.05], [262, 0.7, 0.04], [518, 0.4, 0.03], [905, 0.2, 0.02]], u => 26 + 30 * u, 0.7).hit(0.9, [[61, 1, 0.1], [128, 0.5, 0.05]], 12, 0.86).grit(0.6, 160, 500, 2600, 1.4, 0.24, 0.86)];
const sift = [0.7, b => b.hiss(0.6, 900, 4200, 0.5, 0, 0.3, 1.2).grit(0.8, 90, 900, 3600, 1.1, 0.5)];
// снег с веток: горсти сыплются с берёзы и с соседних лап
function clumps(m, g, F0, t) { const id = m.id();
  for (const q of F0) { const u = t - q.t; if (u < 0) continue; const y = q.y - 26 * u * u - 6 * u, x = q.x + q.vx * u, z = q.z + q.vz * u, y0 = top(g, x, z); if (y < y0) { q.dead = true; continue; } m.push().move(x, y, z).rotY(q.t * 9).rotX(u * 3 + q.t); m.lathe([[0, -q.r * 0.7], [q.r, 0], [q.r * 0.7, q.r * 0.6], [0, q.r * 0.8]], 4, { ...BONE, id }); m.pop(); }
}
export function liveHatch(m, tk, E, g, mem) {
  const t = tk / 60, d = Math.hypot(E.x, E.z); if (!mem.s) { mem.s = swing0(); mem.open = sawIt || hatchWas(); mem.k = mem.open ? 1 : 0; mem.gone = mem.open && !sawIt; mem.fall = []; mem.pen = 0; mem.pv = 0; mem.t = t; mem.near = 0; }
  if (mem.open && d > HATCH.FAR) { mem.gone = true; sawIt = false; }                                          // ушёл далеко — в другой раз от люка будет лыжня
  let dt = cl(t - mem.t, 0, 0.25); mem.t = t; const s = mem.s, near = d < HATCH.NEAR && !E.paper, sees = (E.fx || 0) * -E.x + (E.fz || 0) * -E.z > 0.3 * d; if (near && !mem.open) s.rest = Math.min(s.rest, 1.4); if (!near) mem.near = 0;
  while (dt > 1e-6) {
    const h = Math.min(dt, 1 / 60); dt -= h; const was = s.v, knock = swingStep(s, h, near, mem.open); mem.pv += (-22 * mem.pen - 0.5 * mem.pv - (s.v - was) / h * 0.9) * h; mem.pen += mem.pv * h;
    if (knock > 0.12 && !mem.open) {
      sound(E, 'hatch8' + (s.hits % 3), thud, 0, 0, { R: 420, lv: 0.1 * (0.35 + 0.65 * knock) * (near ? 1.15 : 0.8), rate: 0.86 + 0.1 * roll(s.hits, 1) }); hit(E, 'beam', PIN[0], PIN[1], { R: 260, lv: 0.035 * knock, rate: 0.6, soft: 2 });
      const n = Math.round((near ? 16 : 9) * (0.5 + knock)); for (let i = 0; i < n && mem.fall.length < 40; i++) { const a = roll(i, s.hits) * TAU, r = 3 + 15 * roll(i, s.hits + 9), own = i % 4; const T0 = own ? PIN : [TREES[4][1], TREES[4][2]]; mem.fall.push({ t: t + 0.05 + 0.9 * roll(i, s.hits + 2), x: T0[0] + Math.sin(a) * r, z: T0[1] + Math.cos(a) * r, y: g(...PIN) + 52 + 44 * roll(i, s.hits + 4), vx: (roll(i, 5) - 0.5) * 5 + (E.wx || 0) * 10, vz: (roll(i, 6) - 0.5) * 5, r: 0.45 + 0.95 * roll(i, s.hits + 7) ** 2 }); }
      if (knock > 0.5) sound(E, 'sift8', sift, PIN[0], PIN[1], { R: 160, lv: 0.022, rate: 0.9 + 0.2 * roll(s.hits, 8), at: 0.4 });
      if (near) mem.near++; if (mem.near >= 3 && d < HATCH.OUT && sees) { mem.open = true; hatchSave(); sound(E, 'lid8', grind, PIN[0], PIN[1], { R: 260, lv: 0.08 }); }
    }
    if (mem.open && mem.k < 1) { const k0 = mem.k; mem.k = Math.min(1, mem.k + h / 1.25); if (k0 < 0.97 && mem.k >= 0.97) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; mem.fall.push({ t: t - 0.12, x: LIE[0] + Math.sin(a) * 8, z: LIE[1] + Math.cos(a) * 8, y: top(g, ...LIE) + 5 + 3 * roll(i, 2), vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, r: 0.7 + 0.7 * roll(i, 4) }); } }
  }
  if (d > HATCH.SEEN) return;                                                              // за горизонтом не собираем
  if (mem.fall.length) mem.fall = mem.fall.filter(q => !q.dead); NOW.jolt = s.jolt; const k = E.calm ? 0.4 : 1, th = s.th * k, wind = (0.25 + cl(E.wind || 0)) * k;
  inBall(m, g, th); toHatch(m).stamp(part('шар', ball)); m.pop(); m.pop(); lid(m, g, th, mem.k); if (mem.k > 0 && d < 420) inside(m, g, th, mem.pen * k, t);
  { const b = mem.open ? 0.02 * Math.sin(t * 5) * s.jolt : th * 0.6 + 0.012 * s.jolt * Math.sin(t * 21) * k; m.push().move(PIN[0], g(...PIN) - 0.5, PIN[1]).rotY(HATCH.AZ).rotX(b).rotY(-HATCH.AZ); birch(m, PINNED[0], PINNED[1], PINNED[2], 21, false, [Math.sin(t * 0.9) * 1.6 * wind + F[0] * s.jolt * 3 * Math.sin(t * 13) * k, Math.sin(t * 0.7 + 1) * 1.6 * wind + F[1] * s.jolt * 3 * Math.sin(t * 13) * k]); m.pop(); }
  lines(m, g, th, g(0, 0), t, wind); clumps(m, g, mem.fall, t); if (mem.gone) tracks(m, g);
}
// последний снег: лоскут той же поверхности под люком и вокруг. Без него черта огня открывала бы лежащий люк раньше, чем тот упал. k — сколько его осталось
function drift(m, g, k) { const P = (r, i) => { const a = i / 14 * TAU, x = LIE[0] + Math.sin(a) * r, z = LIE[1] + Math.cos(a) * r, y = g(x, z); return [x, r > 12 ? y - 1 : y + (top(g, x, z) - 0.6 - y) * k, z]; }; m.loft([13, 10.4, 7, 0.01].map(r => Array.from({ length: 14 }, (_, i) => P(r, i))), { inks: (_, j) => ({ tone: 0.16 + 0.24 * j, code: C.GROUND, emis: 0.03 + 0.06 * j }) }); }
// ── огонь в кольце ── (lives) сцена собрана вместе со своим пожаром, а сам он дойдёт сюда минут через пять. До тех пор всё стоит, как стояло, только шар замер. Дошёл — ствол у корня обуглился,
// и люк его доломал: берёза ложится в сторону, люк — вниз, а под сходящим снегом уже лежат обломок и люк неподвижного набора (buildIron). Меры — единицы пути огня от корня берёзы
const FIRE = { SNAP: 9, RUN: 30, LAST: 1.6, TILL: [18, -8] }; let root = null;
export function liveFire(m, tk, E, g, mem) {
  const t = tk / 60, d = Math.hypot(E.x, E.z), [px, pz] = PIN; if (root === null) root = burnAt(HATCH.AT[0] + px, HATCH.AT[1] + pz);
  if (!mem.on) { const [x, z] = FIRE.TILL; mem.on = true; mem.open = sawIt || hatchWas(); mem.gone = mem.open && !sawIt; mem.fall = []; m.tri([x, 1, z], [x + 0.01, 1, z], [x, 1, z + 0.01], NIGHT); return; }   // первый кадр — мерка: сцена узнаёт, на какой мере огня живое здесь кончится (main.js hangOff)
  const F = burnNow() - root, seen = mem.seen; mem.seen = true;
  if (mem.t0 === undefined && F > FIRE.SNAP) { mem.t0 = seen ? t : -1e9; if (seen) { hit(E, 'plank', px, pz, { R: 420, lv: 0.12, rate: 0.55 }); hit(E, 'beam', px, pz, { R: 420, lv: 0.08, rate: 0.8, at: 0.12 }); sound(E, 'lid8', grind, px, pz, { R: 260, lv: 0.08, at: 0.2 }); sound(E, 'hatch8f', thud, px, pz, { R: 420, lv: 0.1, rate: 0.7, at: FIRE.LAST }); } }   // сцена собрана позже — всё давно лежит
  if (d > HATCH.SEEN) return; const s = mem.t0 === undefined ? 0 : t - mem.t0, a = cl(s / FIRE.LAST) ** 2.4, k = E.calm ? 0.4 : 1, wind = (0.25 + cl(E.wind || 0)) * k, lies = mem.open ? 1 : cl((s - 0.2) / 1.25);
  if (s > FIRE.LAST && !mem.puff && seen) { mem.puff = true; for (let i = 0; i < 22; i++) { const l = SNAP.GAP + 60 * roll(i, 71), e = i % 2 ? 1 : -1, x = i < 14 ? px + SNAP.TO[0] * l : LIE[0] + 8 * Math.sin(i), z = i < 14 ? pz + SNAP.TO[1] * l : LIE[1] + 8 * Math.cos(i); mem.fall.push({ t: t - 0.12, x, z, y: top(g, x, z) + 5 + 3 * roll(i, 2), vx: -SNAP.TO[1] * e * 9, vz: SNAP.TO[0] * e * 9, r: 0.6 + 0.8 * roll(i, 4) }); } }
  const melt = mem.t0 === undefined ? 0 : smooth((s - 1.5) / 1.2); if (melt < 1 && F > -14) drift(m, g, 1 - melt); lid(m, g, 0, lies, false, melt); if (lies > 0 && d < 420) inside(m, g, 0, 0, t);
  // обуглилось до высоты c: сперва корень, а как упала — огонь бежит по бересте до верхушки
  const c = F <= 0 ? 0 : F < FIRE.SNAP ? 14 * F / FIRE.SNAP : 14 + 68 * smooth((F - FIRE.SNAP) / FIRE.RUN), H = PINNED[0], coal = lo => { if (c < lo + 1) return; const w = 1 + 0.12 / (2.5 - 1.8 * lo / H); stem(m, AXIS, lo, Math.min(c, H), w, COAL); if (c < H - 1) stem(m, AXIS, c, c + 0.8, w * 1.05, { tone: 0.9, code: C.CANDLE, emis: 2 }); };
  if (a > 0) felled(m, g, a, () => { birch(m, ...PINNED, 21, false, [0, 0], SNAP.Y); coal(SNAP.Y); }, 1 - smooth((F - 20) / 14)); else { m.push().move(px, g(...PIN) - 0.5, pz); birch(m, ...PINNED, 21, false, [Math.sin(t * 0.9) * 1.6 * wind, Math.sin(t * 0.7 + 1) * 1.6 * wind]); coal(0); m.pop(); }
  lines(m, g, 0, g(0, 0), t, wind); if (mem.fall.length) { mem.fall = mem.fall.filter(q => !q.dead); clumps(m, g, mem.fall, t); } if (mem.gone) tracks(m, g, F < -130 ? null : (x, z) => burnNow() > burnAt(HATCH.AT[0] + x, HATCH.AT[1] + z) + 15);   // лыжня сходит вместе со снегом
}
const floorAt = (x, z, g) => { const h = snowAt(x, z); return h > 0 ? Math.max(g(x, z), flat(g, x, z) + h) : undefined; };
const woodFeet = [[...PIN, 3], ...TREES.map(t => [t[1], t[2], 3.4])].map(q => q.map(v => +v.toFixed(1)));

// аллея у дороги здесь прорежена: сквозь пролом её и видно. Деревья — точки мира
const ALLEY = [[22162, 6939], [22143, 6964], [22124, 6987], [22109, 7010], [22096, 7037], [22085, 7064], [22070, 7093], [22049, 7118], [22177, 6912], [22190, 6884], [22202, 6858], [22218, 6836], [22269, 6797], [22228, 6796]].map(([x, y]) => [x - HATCH.AT[0], y - HATCH.AT[1]]);
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_capsule', HATCH.AT, {}, buildWood, 1, [0, 0], woodFeet, [-100, 112, -96, 96], { live: liveHatch, lives: [liveFire], view: [120, 22], floor: floorAt, step: 'snow', floorBox: [-126, 126, -126, 126], clears: ALLEY.map(([x, z]) => [x - 7, x + 7, z - 7, z + 7]) }],
  ['path_capsule_iron', HATCH.AT, { stone: true, of: 'path_capsule' }, buildIron, 1, [0, 0], [[0, 0, 21], ...woodFeet], null, {}],
  ['path_capsule_dome', HATCH.AT, { of: 'path_capsule' }, buildDome, 1, [0, 0], [], null, { live: liveDome, lives: [], own: domeEvery }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [KEY];
