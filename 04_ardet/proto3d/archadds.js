// ═══════════════════════════════════════
// ПРИБАВКИ К ПОСТРОЙКАМ ЭПОХ — то, чего на рисунке игры нет, а на стене быть должно: вырезанный знак, плита, рука прохожего. Прибавка садится на объём
// постройки (archvol.js) в его же мерах: x — вправо по лицу от середины, y — вверх от линии земли, z — от лица наружу (вглубь — в минус). Постройку
// поставили иначе — прибавка уехала вместе с ней: своих чисел мира тут нет.
// Прибавки молчат: ни имени, ни осмотра. Связи — atlas/paths.json и weave/LINKS.md; словами мир их не называет.
// Чистый модуль: ни холста, ни страницы (проверки — test/proto3d.mjs).
// ═══════════════════════════════════════

import { C } from './mesh.js';

// q — куда встала постройка (main.js archAt): { X, Y, Z — место рисунка, rot, k — мера, D — глубина в мерах мира, w, h — рисунок в мерах мира, plan — где на нём план, vol }
// в систему стены: точка мира → [x, y, z] постройки
export const toWall = (q, X, Y, Z) => { const cr = Math.cos(q.rot), sr = Math.sin(q.rot), dx = X - q.X, dz = Z - (q.Z - q.D / 2); return [dx * cr - dz * sr, Y - q.Y, dx * sr + dz * cr - q.D / 2]; };
// и обратно: точка стены в мир; поставить меш в систему стены
export const fromWall = (q, x, y, z) => { const cr = Math.cos(q.rot), sr = Math.sin(q.rot), b = z + q.D / 2; return [q.X + x * cr + b * sr, q.Y + y, q.Z - q.D / 2 - x * sr + b * cr]; };
// точка плана постройки (px вправо, py вниз от левого верхнего угла, как в src/sprites/arch; W — его ширина там же: игра рисует постройки крупнее плана) → [x, y] стены;
// planK — мера одной точки плана в мире
export const planK = (q, W) => q.plan[2] / W * q.k;
export const planAt = (q, W, px, py) => [q.plan[0] * q.k + px * planK(q, W), q.plan[1] * q.k - py * planK(q, W)];
export const onWall = (m, q) => m.push().move(q.X, q.Y, q.Z - q.D / 2).rotY(q.rot).move(0, 0, q.D / 2);
// где у постройки камень на высоте y0…y1: [x0, x1, z0, z1] по граням объёма, что эту полосу задевают
export function reachOfWall(q, y0, y1) {
  const { pos, idx } = q.vol, B = [Infinity, -Infinity, Infinity, -Infinity], P = [0, 1, 2];
  for (let t = 0; t + 2 < idx.length; t += 3) {
    for (let i = 0; i < 3; i++) { const v = idx[t + i] * 3; P[i] = toWall(q, pos[v], pos[v + 1], pos[v + 2]); }
    if (Math.max(P[0][1], P[1][1], P[2][1]) < y0 || Math.min(P[0][1], P[1][1], P[2][1]) > y1) continue;
    for (const p of P) { B[0] = Math.min(B[0], p[0]); B[1] = Math.max(B[1], p[0]); B[2] = Math.min(B[2], p[2]); B[3] = Math.max(B[3], p[2]); }
  }
  return B[0] < Infinity ? B : null;
}

// ── знаки ── пластина по точкам (против часовой, если смотреть в лицо): лицо на высоте t, бока до стены
const SIGN = { tone: 0.93, code: 0 }, CUT = { tone: 0.04, code: 0 }, OLD = { tone: 0.3, code: 0 };
const plate = (m, P, t, o, z0 = 0) => { m.poly(P.map(([x, y]) => [x, y, t]), o); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % P.length]; m.quad([x, y, z0], [u, v, z0], [u, v, t], [x, y, t], o); }); };
const bar = (m, x0, y0, x1, y1, w, t, o) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; plate(m, [[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]], t, o); };
// голова быка анфас — тот же очерк, что у черепа на пике (models.js bullSkull): клин от морды ко лбу, глазницы, рога лирой. Морда внизу, рога вверх
export const BULL_HORN = [[5.6, 12.6], [8.4, 12.9], [10.8, 15.2], [11.5, 18.6], [10.5, 21.8], [9.3, 23.6], [8.0, 24.8]];
export function signBull(m, t = 1.3) {
  const o = { ...SIGN, id: m.id() }, half = [1.5, 1.45, 1.35, 1.15, 0.9, 0.65, 0.25];
  plate(m, [[-2.3, 0], [2.3, 0], [5.2, 9.5], [6.4, 13.2], [5.6, 14.4], [-5.6, 14.4], [-6.4, 13.2], [-5.2, 9.5]], t, o);
  for (const sd of [-1, 1]) for (let i = 0; i + 1 < BULL_HORN.length; i++) {
    const n = j => { const a = BULL_HORN[Math.max(0, j - 1)], b = BULL_HORN[Math.min(BULL_HORN.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * half[j], (b[0] - a[0]) / l * half[j]]; }, [ax, ay] = BULL_HORN[i], [bx, by] = BULL_HORN[i + 1], [px, py] = n(i), [qx, qy] = n(i + 1);
    const P = [[ax - px, ay - py], [bx - qx, by - qy], [bx + qx, by + qy], [ax + px, ay + py]]; plate(m, sd > 0 ? P : P.map(([x, y]) => [-x, y]).reverse(), t, o);
  }
  const d = { ...CUT, id: m.id() };
  for (const sd of [-1, 1]) m.poly(Array.from({ length: 7 }, (_, k) => { const a = k / 7 * Math.PI * 2; return [sd * 3.2 + 1.4 * Math.cos(a), 8.3 + 1.25 * Math.sin(a), t + 0.06]; }), d);
  m.poly([[-0.9, 0.9], [0.9, 0.9], [0.55, 2.6], [-0.55, 2.6]].map(([x, y]) => [x, y, t + 0.06]), d);
}
// дом: прямоугольник с проёмом. Ладонь: черта запястья и четыре пальца
const signHouse = (m, t = 0.9) => { const o = { ...SIGN, tone: 0.78, id: m.id() }; bar(m, 0, 0.6, 8, 0.6, 1.2, t, o); bar(m, 0.6, 0, 0.6, 8, 1.2, t, o); bar(m, 0, 7.4, 8, 7.4, 1.2, t, o); bar(m, 7.4, 8, 7.4, 4.6, 1.2, t, o); };
const signPalm = (m, t = 0.9) => { const o = { ...SIGN, tone: 0.78, id: m.id() }; bar(m, 0, 0.6, 7, 0.6, 1.2, t, o); for (const [a, b] of [[0.6, -0.6], [2.5, 1.9], [4.4, 5.0], [6.4, 7.6]]) bar(m, a, 0.6, b, 7.6, 1.15, t, o); };

// ── блок со знаками ── фундамент храма взят готовым: камень постарше лёг вверх ногами и несёт наравне с прочими (осмотр ar_0, слово игры). Он краеугольный: юго-западный
// угол, где земля отходит и кладка открыта на полный рост, лицом к дороге. С дороги это «А»; ближе — голова быка рогами вниз, та же, что на пике у костра. Дальше по
// камню дом и ладонь, тоже вверх ногами: первые буквы были вещами
function alephBlock(m, F) {
  const [, x] = F.reach(4, 26), [, , z1] = F.reach(4, 26), W = 42, z = z1 + W / 2 - 0.6, H = 29.6, K = 0.82, at = u => F.ground(x + 2, z - u);   // u — вдоль камня, к углу
  m.push().move(x, 0, z).rotY(Math.PI / 2);                               // западная стена: x — вдоль неё к углу, z — от неё
  m.box(-W / 2, Math.min(at(-W / 2), at(0), at(W / 2)) - 3, -7, W / 2, H, 1.2, { ...OLD, id: m.id() });
  const up = (cx, y, h, k, fn) => { m.push().move(cx, y + h * k, 1.2).rotZ(Math.PI).scale(k, k, 1); fn(m); m.pop(); };
  const top = 1.1; up(8.6, H - top - 24.8 * K, 24.8, K, signBull);        // морда — под самую кромку: камень кладут, не глядя на рисунок
  up(-9.4, H - top - 8 * K, 8, K, signHouse); up(-9.8, H - top - 17.2 * K, 7.6, K, signPalm);
  m.pop();
}

// ── бубен-карта ── у вежи, на севере первого кольца: на рисунке игры он в десять точек, и кругов на нём не разобрать. Здесь — в полную меру: кожа на ободе, девять кругов,
// пять дорог и красная точка — городок. Самая первая карта этого мира; в третьем кольце её повторят на складне, где дороги ещё не дочерчены (path_map.js)
export const DRUM = { AT: [55.6, 29.7], A: 6.9, B: 8.4, RINGS: 9, ROADS: [-2, 24, 80, 183, -79], PLAN: 64 };   // место и полуоси — в точках плана (axial.js vezha); дороги — угол от востока, как на диске
function drumMap(m, F) {
  const { AT, A, B, RINGS, ROADS } = DRUM, s = planK(F, DRUM.PLAN), [cx, cy] = planAt(F, DRUM.PLAN, ...AT), z = F.reach(cy - 5 * s, cy + 5 * s)[3], n = 28, a = A * s, b = B * s, P = (k, u, y) => [Math.cos(u) * a * k, Math.sin(u) * b * k, y], U = i => i / n * Math.PI * 2;
  m.push().move(cx, cy, z).rotZ(-0.1);
  m.tube(Array.from({ length: n + 1 }, (_, i) => P(1, U(i), 0.55 * s)), 0.62 * s, 6, { tone: 0.22, code: 0, id: m.id() }); m.poly(Array.from({ length: n }, (_, i) => P(0.98, U(i), 0.95 * s)), { tone: 0.92, code: 0, id: m.id() });
  const ink = { ...CUT, id: m.id() }, w = 0.013; for (let r = 1; r < RINGS; r++) { const k = r / RINGS * 0.98; for (let i = 0; i < n; i++) m.quad(P(k - w, U(i), 0.99 * s), P(k + w, U(i), 0.99 * s), P(k + w, U(i + 1), 0.99 * s), P(k - w, U(i + 1), 0.99 * s), ink); }
  for (const g of ROADS) { const u = g * Math.PI / 180, q = 0.16 * s, dx = -Math.sin(u) * q, dy = Math.cos(u) * q, [x0, y0, y] = P(0.1, u, 1.01 * s), [x1, y1] = P(0.97, u, 0); m.quad([x0 + dx, y0 + dy, y], [x0 - dx, y0 - dy, y], [x1 - dx, y1 - dy, y], [x1 + dx, y1 + dy, y], ink); }
  m.poly(Array.from({ length: 10 }, (_, i) => { const u = i / 10 * Math.PI * 2; return [Math.cos(u) * 0.95 * s, Math.sin(u) * 0.95 * s, 1.06 * s]; }), { tone: 0.9, code: C.CINNABAR, id: m.id() }); m.pop();
}
export const ARCH_ADDS = { ar_0: [alephBlock], ar_5: [drumMap] };
export function buildAdds(m, list, ground) {
  let n = 0; for (const q of list) for (const A of ARCH_ADDS[q.id] || []) { onWall(m, q); A(m, { ...q, reach: (a, b) => reachOfWall(q, a, b), ground: (x, z) => { const cr = Math.cos(q.rot), sr = Math.sin(q.rot), b = z + q.D / 2; return ground(q.X + x * cr + b * sr, q.Z - q.D / 2 - x * sr + b * cr) - q.Y; } }); m.pop(); n++; }
  return n;
}
