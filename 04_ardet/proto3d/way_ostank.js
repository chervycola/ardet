// ═══════════════════════════════════════
// ВХОД В ПОДЗЕМКУ · Останкинская башня (равнина 8, ar_141). Свод — cartways.js, общее — waykit.js, соседи — way_towers.js
//   Канон тыла: «С тыла, у одной из ног, служебная дверь и лифт для своих. В ветер игла ходит наверху на несколько метров; ресторан об этом не объявляет.»
//   Дверь — в приямке у левой ноги: четыре ступени вниз вдоль стены, перила, козырёк, лампа в сетке. На двери пружина: сама не стоит, хлопает. Поэтому её и подпирают — шлакоблоком, всегда одним и тем же:
//   открыл, выпихнул его ногой на порог, отпустил — дверь легла на него и стоит приоткрытой. На полу дуга, что она процарапала.
//   Ресторан молчит, а стена нет: поперёк трещины у двери — гипсовые маячки, какими следят, ходит ли дом. Три, снизу вверх: два лопнули, третий поставлен недавно.
//   Наше: приямок, пружина, шлакоблок, маячки. Маячки на трещинах — обычная служба высоких домов.
//   Лифта для своих тут нет, и о нём ничто не напоминает. О пожаре башни — тоже: рядом ни ведра, ни щита, ни окурков.
// Оси входа: x — вправо для стоящего лицом к двери, z — наружу, начало — у перил над дверью. Приямок — от −1 до −20 вглубь; нога башни — за ним.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { frame, feet, tray, T, NIGHT, BONE, TAU, mix, smooth } from './waykit.js';
import { hit } from './roadkit.js';
import { face, once, around, spot } from './way_towerkit.js';

// Меры формы — от x = SHIFT левее порога: порог стоит против середины приямка, дверь — слева, ступени — справа, и щель за дверью видна тому, кто у порога
const SHIFT = 5, F0 = frame([0.629, -0.778]), F = { ...F0, world: (x, z) => F0.world(x - SHIFT, z), own: (u, v) => { const [x, z] = F0.own(u, v); return [x + SHIFT, z]; }, into: m => F0.into(m).move(-SHIFT, 0, 0) };
export const OUT = [0.629, -0.778], AT = spot([19172, 3753], OUT, 4 + SHIFT, 25);
// приямок: X — от левой стенки до верхней ступени; ступени вниз справа налево; дверь — петли слева
export const P = { X0: -12, X1: 20, Z0: -20, Z1: -1, RISE: 1.9, RUN: 2.8, N: 4, FLOOR: -7.6, DOOR: { x: -8.6, w: 12.6, h: 26.4 }, TOP: 23, AJAR: 0.473, BLOCK: { x: 2.9, len: 5.6, w: 3, h: 2.7 } };
const CONC = (tone, more) => ({ ...T(tone), emis: 0.13, ...more }), IRON = (tone, more) => ({ ...T(tone), emis: 0.12, ...more });
const stairY = x => (x >= P.X1 ? 0 : x < P.X1 - P.RUN * (P.N - 1) ? P.FLOOR : -P.RISE * (1 + Math.floor((P.X1 - x) / P.RUN)));

function pit(m, G) {
  const { X0, X1, Z0, Z1, RISE, RUN, N, FLOOR } = P;
  // ступени: проступь светлая, стёртая посередине; подступёнок тёмный
  for (let k = 0; k < N; k++) { const b = X1 - RUN * k, a = k === N - 1 ? X0 : b - RUN, y = -RISE * (k + 1); face(m, [[a, y, Z0], [a, y, Z1], [b, y, Z1], [b, y, Z0]], { ...CONC(k === N - 1 ? 0.6 : 0.86), emis: 0.18, id: m.id() }, [0, 60, 0]); face(m, [[b, y, Z0], [b, y, Z1], [b, k ? y + RISE : 0.1, Z1], [b, k ? y + RISE : 0.1, Z0]], { ...T(0.2), id: m.id() }, [-60, 0, -10]); }
  // стенки. На задней — крашеная панель: идёт за ступенями уступами
  const back = (a, b, y0, y1, ink) => face(m, [[a, y0, Z0], [b, y0, Z0], [b, y1, Z0], [a, y1, Z0]], ink, [0, 0, 60]), wall = { ...CONC(0.62), id: m.id() }, dado = { ...T(0.12), id: m.id() };
  back(P.DOOR.x + P.DOOR.w, X1, FLOOR, 3, wall); for (let k = 0; k <= N; k++) { const b = X1 - RUN * (k - 1), a = k === N ? P.DOOR.x + P.DOOR.w + 1.2 : b - RUN; if (k) face(m, [[a, -RISE * k, Z0 + 0.12], [Math.min(b, X1), -RISE * k, Z0 + 0.12], [Math.min(b, X1), -RISE * k + 6.4, Z0 + 0.12], [a, -RISE * k + 6.4, Z0 + 0.12]], dado, [0, 0, 60]); }
  for (const [x, to] of [[X0, 60], [X1, -60]]) if (x < 0) face(m, [[x, FLOOR, Z0], [x, FLOOR, Z1], [x, 3, Z1], [x, 3, Z0]], { ...CONC(0.5), id: m.id() }, [to, 0, -10]); face(m, [[X0, FLOOR, Z1], [X1, FLOOR, Z1], [X1, 1, Z1], [X0, 1, Z1]], { ...CONC(0.4), id: m.id() }, [0, 0, -60]);
  // борт по краю: у перил и сзади над ступенями
  const kerb = (a, c, b, d, h) => { const y = Math.min(G(a, c), G(b, d), G(a, d), G(b, c)); m.box(a, y - 3, c, b, h, d, { ...CONC(0.74), id: m.id(), skip: 'd' }); }; kerb(X0 - 2.2, Z1, X1 - 3.4, Z1 + 2, 0.5); kerb(X0 - 2.2, Z0, X0, Z1, 0.9); kerb(8, Z0 - 2.4, X1 + 1.6, Z0, 3.4); kerb(X1, Z0, X1 + 1.6, Z1, 0.9);
}
// перила: две трубы, верхняя стёрта добела
function rail(m) {
  const { X0, X1, Z0, Z1 } = P, id = m.id(), post = { ...IRON(0.7), id }, z = Z1 + 1, x0 = X0 - 1.1; for (const x of [x0, 8.6]) m.box(x - 0.45, 0.4, z - 0.45, x + 0.45, 12.6, z + 0.45, { ...post, skip: 'd' }); m.tube([[x0, 7.2, Z0 + 1], [x0, 7.2, z], [X1 - 3.6, 7.2, z]], 0.42, 4, post);
  m.tube([[x0, 12.8, Z0 + 1], [x0, 12.8, z], [9.4, 12.8, z], [15.8, 9.4, z], [16.6, 0.5, z]], 0.52, 5, { ...BONE, id: m.id() });
}
// контрфорс ноги: в нём проём; слева по нему трещина, поперёк неё маячки
function buttress(m, G) {
  const { DOOR: D, FLOOR, TOP, Z0 } = P, xl = y => -19 + 4.4 * y / TOP, xr = 8.6, face1 = { ...CONC(0.66), id: m.id() }, y0 = Math.min(G(-19, Z0), G(-19, Z0 - 8)) - 3, front = L => face(m, L.map(([x, y]) => [x, y, Z0]), face1, [0, 0, 60]);
  front([[xl(0), y0], [P.X0, y0], [P.X0, TOP], [xl(TOP), TOP]]); front([[P.X0, FLOOR], [D.x, FLOOR], [D.x, TOP], [P.X0, TOP]]); front([[D.x + D.w, 3], [xr, 3], [xr, TOP], [D.x + D.w, TOP]]); front([[D.x, FLOOR + D.h], [D.x + D.w, FLOOR + D.h], [D.x + D.w, TOP], [D.x, TOP]]);
  face(m, [[xl(0), y0, Z0], [xl(0), y0, Z0 - 12], [xl(TOP), TOP, Z0 - 22], [xl(TOP), TOP, Z0]], { ...CONC(0.54), id: m.id() }, [-90, 0, -24]); face(m, [[xr, 0, Z0], [xr, 0, Z0 - 12], [xr, TOP, Z0 - 22], [xr, TOP, Z0]], { ...CONC(0.54), id: m.id() }, [90, 0, -24]); face(m, [[xl(TOP), TOP, Z0], [xr, TOP, Z0], [xr, TOP + 1, Z0 - 22], [xl(TOP), TOP + 1, Z0 - 22]], { ...CONC(0.74), id: m.id() }, [0, 90, -20]);
  // трещина
  const CR = [[-15.2, 0.6], [-14.4, 4], [-15, 7.4], [-13.9, 10.6], [-14.3, 14], [-13.1, 17.4], [-13.4, 20.4], [-12.8, TOP]], id = m.id(); for (let k = 0; k + 1 < CR.length; k++) { const [a, b] = [CR[k], CR[k + 1]], w = 0.3 - 0.02 * k, v = 0.3 - 0.02 * (k + 1); face(m, [[a[0] - w, a[1], Z0 + 0.06], [a[0] + w, a[1], Z0 + 0.06], [b[0] + v, b[1], Z0 + 0.06], [b[0] - v, b[1], Z0 + 0.06]], { ...NIGHT, id }, [0, 0, 60]); }
  // маячок — гипсовая «восьмёрка» поперёк трещины; лопнувший — половинки разошлись
  for (const [x, y, gap, up] of [[-14.7, 5.7, 0.36, 0.5], [-14.1, 12.3, 0.2, 0.26], [-13.2, 18.9, 0, 0]]) { const gy = { ...BONE, id: m.id() }; for (const s of [-1, 1]) face(m, [[0, -0.55], [1, -1], [2, -1], [2.5, -0.6], [2.5, 0.6], [2, 1], [1, 1], [0, 0.55]].map(([u, v]) => [x + s * (gap + u * 0.95), y + v * 1.05 + s * up * 0.5, Z0 + 0.34]), gy, [0, 0, 60]); if (gap) face(m, [[x - gap, y - 1, Z0 + 0.3], [x + gap, y - 1, Z0 + 0.3], [x + gap, y + 1, Z0 + 0.3], [x - gap, y + 1, Z0 + 0.3]], { ...NIGHT, id: m.id() }, [0, 0, 60]); }
}
// проём: рама, чернота, ступени дальше вниз — в щель их видно
function doorway(m) {
  const { DOOR: D, FLOOR, Z0 } = P, a = D.x, b = D.x + D.w, t = FLOOR + D.h, f = { ...IRON(0.36), id: m.id() }; m.box(a - 1, FLOOR, Z0 - 0.4, a, t + 1, Z0 + 0.9, { ...f, skip: 'db' }); m.box(b, FLOOR, Z0 - 0.4, b + 1, t + 1, Z0 + 0.9, { ...f, skip: 'db' }); m.box(a, t, Z0 - 0.4, b, t + 1, Z0 + 0.9, { ...f, skip: 'b' });
  // нога башни — сразу за проёмом: чернота стоит перед ней, в пяти единицах; видны две следующие ступени
  const k = () => ({ ...NIGHT, id: m.id() }), W = Z0 - 5.2, y0 = FLOOR - 8; face(m, [[a, y0, W], [b, y0, W], [b, t, W], [a, t, W]], k(), [0, 0, 60]); face(m, [[a, t, W], [b, t, W], [b, t, Z0], [a, t, Z0]], k(), [0, -60, -22]); for (const [x, to] of [[a, 60], [b, -60]]) face(m, [[x, y0, W], [x, y0, Z0], [x, t, Z0], [x, t, W]], { ...T(0.14), id: m.id() }, [to, 0, -22]);
  for (let q = 0; q < 2; q++) m.box(a, y0, W, b, FLOOR - 1.9 * (q + 1), Z0 - 0.4 - q * 2.6, { ...CONC(0.66 - 0.24 * q), emis: 0.1 - 0.06 * q, id: m.id(), skip: 'dlrb' });
}
// козырёк и лампа в сетке
export const LAMP = { x: -2.2, y: 19.6, z: -17.4 };
function shelter(m) {
  const { TOP, Z0 } = P, a = -12.4, b = 8.4; face(m, [[a, TOP + 3.6, Z0], [b, TOP + 3.6, Z0], [b, TOP + 0.6, -7.4], [a, TOP + 0.6, -7.4]], { ...IRON(0.76), emis: 0.16, id: m.id() }, [0, 90, 0]); face(m, [[a, TOP + 3, Z0], [b, TOP + 3, Z0], [b, TOP, -7.4], [a, TOP, -7.4]], { ...T(0.2), id: m.id() }, [0, -90, 0]); m.box(a, TOP - 0.6, -7.6, b, TOP + 0.9, -7, { ...IRON(0.8), id: m.id() });
  for (const x of [a + 0.8, b - 0.8]) m.tube([[x, TOP - 0.2, -8], [x, 13.4, Z0 + 0.2]], 0.45, 4, { ...IRON(0.6), id: m.id() }); for (let k = 1; k < 6; k++) { const x = a + (b - a) * k / 6; m.box(x - 0.2, TOP + 0.6, -7.7, x + 0.2, TOP + 0.9, -6.9, { ...NIGHT, id: 240 }); }
  const L = LAMP; m.box(L.x - 1.5, L.y - 0.4, Z0, L.x + 1.5, L.y + 1.6, L.z - 1.2, { ...IRON(0.5), id: m.id(), skip: 'b' }); m.push().move(L.x, L.y - 0.2, L.z).lathe([[0, -2.6], [1.1, -2], [1.4, -0.6], [1, 0.5]], 8, { tone: 0.95, code: C.CANDLE, emis: 2, id: m.id() }).pop();
  const id = m.id(); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU, c = Math.cos(q), s = Math.sin(q); m.tube([[L.x + c * 1.5, L.y + 0.6, L.z + s * 1.5], [L.x + c * 1.9, L.y - 1.2, L.z + s * 1.9], [L.x + c * 0.4, L.y - 3.2, L.z + s * 0.4]], 0.14, 3, { ...IRON(0.5), id }); }
}
// дверь: a — угол, out — где блок (0 — внутри, 1 — на пороге)
function door(m, a, out) {
  const { DOOR: D, FLOOR, Z0 } = P, y0 = FLOOR + 0.5, h = D.h - 0.8, w = D.w - 0.3, id = 200; m.push().move(D.x + 0.15, y0, Z0 + 0.9).rotY(-a);
  m.box(0, 0, -1, w, h, 0, { ...IRON(0.5), id }); const rib = { ...IRON(0.74), emis: 0.18, id: 201 }; for (const [p, q, r, s] of [[0.6, 0.8, w - 0.6, 2], [0.6, h - 2, w - 0.6, h - 0.8], [0.6, 2, 1.7, h - 2], [w - 1.7, 2, w - 0.6, h - 2], [1.7, h * 0.46, w - 1.7, h * 0.46 + 1.1]]) m.box(p, q, 0, r, s, 0.4, { ...rib, skip: 'b' });
  m.tube([[w - 2.4, 11, 0.2], [w - 2.4, 11, 1.5], [w - 2.4, 15.4, 1.5], [w - 2.4, 15.4, 0.2]], 0.36, 4, { ...BONE, id: 202 }); m.box(w - 3.1, 8.4, 0, w - 1.8, 10, 0.3, { ...NIGHT, id: 203, skip: 'b' });
  m.pop();
  // пружина: от рамы над петлёй до середины полотна
  const A = [D.x - 0.6, y0 + 19.4, Z0 + 1.4], r = 7.4, B = [D.x + 0.15 + Math.cos(a) * r - Math.sin(a) * -0.6, y0 + 19.4, Z0 + 0.9 + Math.sin(a) * r + Math.cos(a) * 0.6], n = 22, L = []; for (let k = 0; k <= n; k++) { const u = k / n, q = u > 0.08 && u < 0.92 ? 0.55 : 0; L.push([mix(A[0], B[0], u) + (k & 1 ? 0.12 : -0.12), A[1] + (k & 1 ? q : -q), mix(A[2], B[2], u)]); } m.tube(L, 0.17, 3, { ...IRON(0.95), emis: 0.4, id: 204 });
  // шлакоблок с двумя пустотами
  const B2 = P.BLOCK, bz = mix(Z0 - 2.4, Z0 + 0.9 + B2.len / 2, out), x = B2.w / 2, z = B2.len / 2; m.push().move(B2.x, FLOOR, bz).rotY(0.05); m.box(-x, 0, -z, x, B2.h, z, { ...T(0.1), id: 205, skip: 'du' }); m.quad([-x, B2.h, z], [x, B2.h, z], [x, B2.h, -z], [-x, B2.h, -z], { ...BONE, id: 207 }); for (const z of [-1.25, 1.25]) m.quad([-0.85, B2.h + 0.03, z + 0.85], [0.85, B2.h + 0.03, z + 0.85], [0.85, B2.h + 0.03, z - 0.85], [-0.85, B2.h + 0.03, z - 0.85], { ...NIGHT, id: 206 }); m.pop();
}
// расписание: ручка, распахнул, блок ногой, отпустил — пружина тянет, легла
export const doorAt = t => { const A = P.AJAR; if (t < 0.12) return 0; if (t < 0.72) return 1.15 * smooth((t - 0.12) / 0.6); if (t < 1.05) return 1.15; if (t < 1.5) return mix(1.15, A, ((t - 1.05) / 0.45) ** 2); return A + 0.06 * Math.exp(-(t - 1.5) * 7) * Math.abs(Math.sin((t - 1.5) * 16)); };
export const blockAt = t => smooth((t - 0.7) / 0.32);

export function buildOstank(m, g, o = {}) {
  const G = (x, z) => g(...F.world(x, z)); F.into(m); pit(m, G); rail(m); buttress(m, G); doorway(m); shelter(m); if (o.hot) door(m, P.AJAR, 1);           // после огня живое формы не собирается (main.js putForm, quiet): дверь стоит приоткрытой
  { const id = m.id(), y = P.FLOOR + 0.06; for (const r of [11.2, 12.1]) for (let k = 0; k < 6; k++) { const u = 0.1 + k * 0.13, v = u + 0.1, q = (a, w) => [P.DOOR.x + Math.cos(a) * (r + w), y, P.Z0 + 0.9 + Math.sin(a) * (r + w)]; face(m, [q(u, 0), q(v, 0), q(v, 0.3), q(u, 0.3)], { ...BONE, id }, [0, 60, 0]); } }                       // дуга, процарапанная дверью
  face(m, [[-12, P.FLOOR + 0.05, -20], [-9.2, P.FLOOR + 0.05, -20], [-9.2, P.FLOOR + 0.05, -17.2], [-12, P.FLOOR + 0.05, -17.2]], { ...NIGHT, id: m.id() }, [0, 60, 0]);
  tray(m, [[-8, 21.2, -18.9], [-10.6, 18.4, -18.9], [-10.6, P.FLOOR - 1, -18.9]], { up: [0, 0, 1], w: 1.2 }); m.pop();
}
export function liveOstank(m, tk, E, g, mem = {}) {
  const t = Number.isFinite(E.deed) ? E.deed : -1, [x, z] = F.world(2, -18); F.into(m); once(mem, E.deed, [[0.1, () => E.sfx && E.sfx.creak && E.sfx.creak()], [0.78, () => hit(E, 'stone', x, z, { lv: 0.05, rate: 1.2 })], [1.5, () => hit(E, 'iron', x, z, { lv: 0.08, rate: 0.55, soft: 1.6 })], [1.62, () => hit(E, 'iron', x, z, { lv: 0.03, rate: 0.6, soft: 1.8 })]]);
  door(m, doorAt(t), blockAt(t)); m.pop();
}
// сойти можно на три верхние ступени: дальше держит упор
const steps = (u, v) => { const [x, z] = F.own(u, v); return x > P.X1 - 2 * P.RUN - 0.4 && x < P.X1 && z > P.Z0 && z < P.Z1 ? stairY(x) : undefined; };
export const OSTANK = {
  rows: [['way_ostank', AT, { stone: true }, buildOstank, 1, [0, 0], feet(F, [...[-14, -9.4, -4.8, -0.2, 4.4, 9, 13.4].map(x => [x, -1.4, 3.6]), [-14, -6, 3.6], [-14, -12, 3.6], [-15, -20, 6], [-16, -28, 6.4], [-15, -37, 6.4], [9.6, -5, 4.4], [9.6, -11, 4.4], [9.6, -17, 4.4], [-7, -26, 8], [2, -26, 8], [8, -26, 6], [8.4, -33, 6], [8.4, -41, 6], [16, -23.4, 4]]), around(F, -22, 26, -20, 74), { live: liveOstank, lives: [], view: [110, 4], holes: [['p', ...[[P.X0, P.Z0], [P.X1, P.Z0], [P.X1, P.Z1], [P.X0, P.Z1]].map(q => F.world(...q))]], floor: steps, floorBox: around(F, P.X1 - 7, P.X1, P.Z0, P.Z1), lamps: [{ x: F.world(LAMP.x, LAMP.z)[0], y: LAMP.y - 2, z: F.world(LAMP.x, LAMP.z)[1], r: 74, k: 0.9, breath: 0.03, flicker: 0.05, ph: 0.3, dot: false }] }]],
  door: { station: 'ar_141', thing: 'way_ostank', at: AT, out: OUT, steps: 14, how: 'stairs' },
};
