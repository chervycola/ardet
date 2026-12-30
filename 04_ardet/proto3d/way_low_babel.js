// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · подвал на пепелище (pizzeria). Канон: «Подвал закрыт. Ключ — под ковриком у входа», «Люк за стойкой, тринадцать ступеней». Дом сгорел — и закрытым остался один замок: он заперт, как был,
// а петлю вырвало вместе с доской. Крышка откинута с пожара и легла на стойку; от стойки цела плита. От порога до люка подмели: из золы вышли клетки пола. Внизу, по канону, гора самолётиков из
// пятитысячных: «Ни один не долетел до улицы». Теперь один лежит наверху.
// Ответа нет: здесь и так открыто. Стоит, только когда «Вавилон» сгорел (after); рядом — ruin_east.js, строка pizzeria.
// ═══════════════════════════════════════
import { frame, tray } from './waykit.js';
import { T, NIGHT, BONE, TAU, cl, mix, roll, soil, face, DIRT } from './way_low_kit.js';

const PZ = [14142, 12402]; export const AT = [PZ[0] - 3, PZ[1] - 62], F = frame([0, 1]);
// проём вдоль дальней стенки: x — вдоль, верхняя ступень слева — у порога; марш идёт вправо, под груду
const X0 = -3, X1 = 23, ZF = -12.6, RUN = 2.9, RISE = 2.9, LID = 12.6, TILE = 4.3;
const stepY = x => -Math.max(0, Math.ceil((x - X0) / RUN - 1e-6)) * RISE;

function pit(m) {
  const id = m.id(), wid = m.id(), nose = { ...T(0.86), id: m.id() }, line = { ...T(0.62), id: m.id() }, N = 13;
  // дальняя стенка: побелка по ней режется лесенкой, к низу темнеет
  for (let k = 0; k < N; k++) { const a = X0 + k * RUN, b = a + RUN, y = -(k + 1) * RISE, q = cl(1 - k / 7.4, 0, 1), top = a >= X1 ? y + 26 : 0; m.quad([a, y, ZF], [b, y, ZF], [b, top, ZF], [a, top, ZF], q < 0.1 ? { ...NIGHT, id: wid } : { ...T(0.62 * q, { emis: 0.16 * q * q }), id: wid }); }
  // ступени: лицо, верх, стёртый носок
  for (let k = 0; k < N; k++) { const a = X0 + k * RUN, y0 = -k * RISE, y = y0 - RISE, q = cl(1 - k / 8.4, 0, 1), dark = q < 0.12, ink = (t, i) => (dark ? { ...NIGHT, id } : { ...T(t * q, { emis: 0.05 * q }), id: i }); m.quad([a, y, ZF], [a, y, 0], [a, y0, 0], [a, y0, ZF], ink(0.36, id)); m.quad([a, y, 0], [a + RUN, y, 0], [a + RUN, y, ZF], [a, y, ZF], ink(0.6, m.id()));
    if (!dark) { m.quad([a + RUN - 0.4, y + 0.04, 0], [a + RUN, y + 0.04, 0], [a + RUN, y + 0.04, ZF], [a + RUN - 0.4, y + 0.04, ZF], { ...nose, tone: 0.86 * q, emis: 0.2 * q }); m.quad([a, y, ZF + 0.05], [a + 0.3, y, ZF + 0.05], [a + 0.3, y0, ZF + 0.05], [a, y0, ZF + 0.05], { ...line, tone: 0.5 * q }); } }
  m.quad([X0, -40, 0], [X0, 0, 0], [X1 + 14, 0, 0], [X1 + 14, -40, 0], T(0.1, { id: m.id() }));                                             // ближняя стенка — её видно только из-за люка
  m.box(X1, -2.4, ZF - 0.6, X1 + 5, 0.35, 0.8, T(0.42)); m.quad([X1 + 0.02, -40, ZF], [X1 + 0.02, -40, 0], [X1 + 0.02, -2.4, 0], [X1 + 0.02, -2.4, ZF], NIGHT);                                       // пол над маршем: дальше темно
}
// обвязка люка: уголок вровень с полом; левую петлю вырвало; в ближнем бруске — выдранное гнездо
function rim(m, h) { const o = { ...T(0.46), id: m.id() }, y = 0.3; m.box(X0 - 0.7, -3, -0.1, X1 + 0.7, y, 0.8, o); m.box(X0 - 0.7, -3, ZF - 0.8, X1 + 0.7, y, ZF + 0.1, o); m.box(X0 - 0.7, -3, ZF, X0, y, 0, { ...o, id: m.id() }); m.box(X1 - 5.4, y, ZF - 1.3, X1 - 1.6, y + 0.9, ZF + 0.2, T(0.24)); m.poly([[X0 + 2, y + 0.03, ZF - 0.7], [X0 + 4.6, y + 0.03, ZF - 0.8], [X0 + 5, y + 0.03, ZF - 0.1], [X0 + 3.4, y + 0.03, ZF], [X0 + 1.8, y + 0.03, ZF - 0.2]], NIGHT); m.poly([[12, y + 0.03, 0.1], [14.4, y + 0.03, 0], [14.9, y + 0.03, 0.6], [13.6, y + 0.03, 0.78], [11.6, y + 0.03, 0.7]], NIGHT); }
// крышка: лист железа на раме, повело жаром. Держится одной петлёй — левым краем въехала на стойку; через край свесилась накладка, замок на ней заперт
function lid(m) {
  const W = X1 - X0, n = 8, TILT = -0.2, SLIP = -0.17, sheet = { ...T(0.22), id: m.id() }, back = { ...T(0.14), id: m.id() }, edge = { ...T(0.6), id: m.id() }, pose = () => m.push().move(X1, 0.7, ZF - 0.5).rotX(TILT).rotZ(SLIP).move(-W, 0, 0); pose();
  const P = (u, v, w = 0) => [u * W, v * LID, w + 1.1 * Math.sin(u * 5.2 + 0.6) * v * v - 0.6 * Math.sin(u * 9 + 2) * v];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u0 = i / n, u1 = (i + 1) / n, v0 = j / 3, v1 = (j + 1) / 3; m.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), sheet); m.quad(P(u1, v0, -0.7), P(u0, v0, -0.7), P(u0, v1, -0.7), P(u1, v1, -0.7), back); }
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; m.quad(P(u0, 1), P(u1, 1), P(u1, 1, -0.7), P(u0, 1, -0.7), edge); m.quad(P(u0, 0.95, 0.12), P(u1, 0.95, 0.12), P(u1, 1, 0.12), P(u0, 1, 0.12), edge); m.quad(P(u0, 0, 0), P(u1, 0, 0), P(u1, 0, -0.7), P(u0, 0, -0.7), edge); } for (const [u0, u1] of [[0, 0.022], [0.978, 1]]) for (let j = 0; j < 3; j++) m.quad(P(u0, j / 3, 0.12), P(u1, j / 3, 0.12), P(u1, (j + 1) / 3, 0.12), P(u0, (j + 1) / 3, 0.12), edge);
  { const o = { ...T(0.66), id: m.id() }; for (const u of [0.14, 0.42, 0.7, 0.92]) for (const v of [0.18, 0.5, 0.8]) { if (roll(u * 50, v * 9) < 0.18) continue; const [x, y, z] = P(u, v, 0.14); m.poly(Array.from({ length: 6 }, (_, k) => [x + Math.sin(k / 6 * TAU) * 0.3, y + Math.cos(k / 6 * TAU) * 0.3, z]), o); } }                                                                 // заклёпки: доски, что они держали, сгорели
  const at = m.V(...P(0.6, 1, 0.2)); { const [x, y, z] = P(0.6, 1, 0.2), o = { ...T(0.6), id: m.id() }; m.box(x - 0.8, y - 0.2, z - 1.6, x + 0.8, y + 0.35, z + 0.5, o); } m.pop();
  // накладка и замок висят отвесно
  { const O = m.V(0, 0, 0), x = at[0] - O[0], y = at[1] - O[1], z = at[2] - O[2] + 0.5, o = { ...T(0.6), id: m.id() }; m.box(x - 0.8, y - 3.4, z + 0.2, x + 0.8, y + 0.3, z + 0.6, o); m.quad([x - 0.3, y - 2.8, z + 0.64], [x + 0.3, y - 2.8, z + 0.64], [x + 0.3, y - 1.4, z + 0.64], [x - 0.3, y - 1.4, z + 0.64], NIGHT);
    m.push().move(x, y - 2, z + 1).rotZ(0.1); m.tube([[-1, -2.5, 0], [-1, -1, 0], [-0.5, -0.1, 0], [0.5, -0.1, 0], [1, -1, 0], [1, -2.5, 0]], 0.3, 5, { ...T(0.7), id: m.id() }); m.box(-1.75, -5.4, -0.6, 1.75, -2.3, 0.6, { ...BONE, id: m.id() }); m.box(-0.28, -4.5, 0.6, 0.28, -3.5, 0.66, NIGHT); m.pop(); }
}
// стойка: две кирпичные тумбы, на них мраморная плита; угол отбит
function counter(m, h) {
  const y = 15, z0 = -25.6, z1 = -16.6, o = { ...T(0.3), id: m.id() }, ln = { ...T(0.08), id: m.id() }; for (const [a, b] of [[X0 + 1, X0 + 7], [X1 - 5, X1 + 2]]) { const g = h((a + b) / 2, -21) - 3; m.box(a, g, z0 + 1.6, b, y, z1 - 1, o); for (let k = 0; k < 6; k++) m.quad([a, y - 2.4 - k * 2.6, z1 - 0.96], [b, y - 2.4 - k * 2.6, z1 - 0.96], [b, y - 2.2 - k * 2.6, z1 - 0.96], [a, y - 2.2 - k * 2.6, z1 - 0.96], ln); }
  const P = [[X0 - 2, z1], [X1 + 1.6, z1], [X1 + 2.6, z1 - 2.6], [X1 + 5.4, z1 - 4], [X1 + 5.8, z0], [X0 - 2, z0]], top = { ...T(0.92), id: m.id() }, sd = { ...T(0.7), id: m.id() }; face(m, P.map(([x, z]) => [x, y + 1.9, z]), top, [0, 1, 0]); face(m, P.map(([x, z]) => [x, y, z]), T(0.2, { id: m.id() }), [0, -1, 0]); for (let i = 0; i < P.length; i++) { const [a, za] = P[i], [b, zb] = P[(i + 1) % P.length]; face(m, [[a, y, za], [b, y, zb], [b, y + 1.9, zb], [a, y + 1.9, za]], sd, [zb - za, 0, a - b].map(v => -v)); }
}
// пол: клетка из-под золы — от порога к люку; зола с краёв снова наползает
function tiles(m, h) {
  const A = { ...T(0.66), id: m.id() }, B = { ...T(0.12), id: m.id() }; for (let i = -4; i < 8; i++) for (let j = -7; j < 9; j++) { const x = i * TILE + 0.3, z = j * TILE + 1.6, cx = x + TILE / 2, cz = z + TILE / 2, onPit = cx > X0 - 2 && cx < X1 + 2.4 && cz < 1.6 && cz > ZF - 2.6; if (onPit) continue;
    const way = cz > 0 ? Math.abs(cx - mix(9, 8, cl(cz / 36, 0, 1))) - mix(14, 9.6, cl(cz / 34, 0, 1)) : Math.max(X0 - 2 - cx, cx - X1 - 2) - 1.6, q = roll(i + 9, j + 20); if (way > 2.4 * q - 0.6 || cz < ZF - 3 || cz > 36.5) continue;
    const e = 0.16 * (roll(i, j + 40) - 0.5), P = (u, v) => [x + u * TILE, h(x + u * TILE, z + v * TILE) + 0.24 + e * (u + v - 1), z + v * TILE], w = 0.045, L = [[w, 1 - w], [1 - w - (q > 0.74 ? 0.34 : 0), 1 - w], [1 - w, 1 - w - (q > 0.74 ? 0.46 : 0)], [1 - w, w], [w + (q < 0.12 ? 0.4 : 0), w], [w, w + (q < 0.12 ? 0.3 : 0)]]; m.poly(L.map(([u, v]) => P(u, v)), (i + j) & 1 ? B : { ...A, tone: 0.5 + 0.24 * roll(i + 3, j) }); }
  for (let k = 0; k < 13; k++) { const s = k & 1 ? 1 : -1, z = -10 + 46 * roll(k, 71), half = z > 0 ? mix(14, 9.6, cl(z / 34, 0, 1)) : 15, x = 8.6 + s * (half + 1.5 - 5.5 * roll(k, 73)), r = 2 + 2.6 * roll(k, 75), id = m.id(), n = 9; if (z < 2.5 && x > X0 - 3 && x < X1 + 3) continue; m.poly(Array.from({ length: n }, (_, j) => { const a = -j / n * TAU, l = r * (0.7 + 0.5 * roll(j, k + 80)), X = x + Math.cos(a) * l * 1.3, Z = z + Math.sin(a) * l; return [X, h(X, Z) + 0.44, Z]; }), DIRT(0.17 + 0.1 * roll(k, 77), id, 0.003)); }
}
// зола, что смели в сторону, и лопата в ней
function swept(m, h) {
  const [x, z] = [31, 9], n = 14, id = m.id(), R = (k, r) => { const a = k / n * TAU, l = r * (0.84 + 0.3 * roll(k % n, 3)), X = x + Math.sin(a) * l, Z = z + Math.cos(a) * l * 1.2; return [X, h(X, Z) + (r > 6 ? -0.3 : r > 3 ? 1.9 + roll(k % n, 5) : 3.8), Z]; }; for (const [a, b] of [[7.4, 4.4], [4.4, 1.2]]) for (let k = 0; k < n; k++) face(m, [R(k, a), R(k + 1, a), R(k + 1, b), R(k, b)], DIRT(a > 5 ? 0.2 : 0.34, id, 0.003), [0, 1, 0.2]); face(m, Array.from({ length: n }, (_, k) => R(k, 1.2)), DIRT(0.4, id, 0.003), [0, 1, 0]);
  m.push().move(x - 0.6, h(x, z) + 1.6, z + 0.6).rotZ(0.16).rotX(-0.2); m.tube([[0, 3, 0], [0, 19.5, 0]], 0.42, 5, { ...T(0.66), id: m.id() }); m.tube([[-1.5, 19.6, 0], [1.5, 19.6, 0]], 0.45, 5, { ...T(0.66), id: m.id(), cap: true }); m.taper(-1.9, -0.25, 1.9, 0.25, -1.5, -2, -0.3, 2, 0.3, 4, { ...T(0.5), id: m.id() }); m.pop();
}
// самолётик: нос к улице
function plane(m, h) { const x = 18.6, z = 20, o = { ...BONE, id: m.id() }; m.push().move(x, h(x, z) + 0.42, z).rotY(-0.62).rotZ(0.12); const N = [0, 0.35, 3], K = [0, 0, -2.2]; m.tri(N, [-0.25, 0.9, -2.2], [-1.9, 1.05, -2.2], o); m.tri(N, [1.9, 1.05, -2.2], [0.25, 0.9, -2.2], o); m.tri(N, K, [-0.25, 0.9, -2.2], { ...T(0.4), id: o.id }); m.tri(N, [0.25, 0.9, -2.2], K, { ...T(0.4), id: o.id }); m.pop(); }
function cable(m) { const z = ZF + 0.3, x = X0 + 2.6; tray(m, [[x, 16.95, -21], [x, 16.95, -16.2]], { up: [0, 1, 0] }); tray(m, [[x, 16.95, -16.2], [x, 1, -15.8]], { up: [0, 0, 1], led: false }); tray(m, [[x, 1, -15.8], [x, 0.7, z - 0.2]], { up: [0, 1, 0], led: false }); tray(m, [[x, 0.6, z], [x, -1.4, z], [x + 5.4, -4.6, z], [x + 31.4, -30.6, z]], { up: [0, 0, 1], led: false }); }
export function build(m, g) { const h = soil(F, g); F.into(m); tiles(m, h); pit(m); rim(m, h); lid(m); counter(m, h); cable(m); swept(m, h); plane(m, h); m.pop(); return m; }
export function floor(x, z) { return x > X0 && x < X0 + 6.4 && z < 0 && z > ZF ? stepY(x) : undefined; }
const FEET = [[X0 + 5.8, X1 + 1.4, ZF - 0.6, 1.4], [X0 - 1.6, X1 + 1.6, ZF - 5.6, ZF + 2.6], [X0 - 4.6, X1 + 8.4, -28, -15.6], [30.4, 8.4, 3.4]];           // сойти можно на две ступени, дальше — темнота
export const HATCH = ['way_babel', AT, { after: 'pizzeria', stone: true }, build, 1, [0, 0], FEET, [-22, 38, -34, 38], { floor, floorBox: [X0, X0 + 10, ZF, 0.5], holes: [['p', [X0, 0], [X1 + 0.4, 0], [X1 + 0.4, ZF], [X0, ZF]]], view: [60, -4] }];
export const DOOR = { station: 'pizzeria', thing: 'way_babel', at: AT, out: [0.1, 0.995], steps: 13, how: 'stairs', h: 3 };
