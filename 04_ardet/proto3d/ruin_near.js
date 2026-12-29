// ═══════════════════════════════════════
// БЛИЖНИЙ КРУГ В РАЗВАЛИНАХ — фон главного кадра, то, что видно из-под огня: Канцелярия, библиотека, Каланча, стена граффити,
// терминал и фонарь (weave/TOWN_RUINS_2026-12-24.md §4). Концы у них разные: у Канцелярии остался угол и дыра окна, библиотека легла
// барабанами, Каланчу обломало, стену забрал мох, терминал упал на бок, фонарь ушёл в песок по пояс.
// Общее у целых вещей: здесь только что были. Краска на подушке свежая, полка и стёкла протёрты, кабель смотан. Протирать некому — и не для кого.
// Меры — единицы мира (строки ×1): странник 24, глаз на 21. Начало — середина места, фасады — к югу, тропы свободны на 8 от оси.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE, BONE_D, NIGHT, RED_S, CANDLE, TAU } from './inks.js';
import { PAINT, write } from './ink.js';
import { setType, stack } from './type.js';
import { termCursor } from './models.js';
import { brickWall, plate, rebar, heap, chunk, mossPad, drift, jag, dice, CUT, CONC, IRONW, HOLE, MOSSY, FLAT } from './ruinkit.js';

// черта на плоскости: q(a, b) — точка плоскости (a вправо, b вверх), ломаная pts шириной w
const line = (m, q, pts, w, ink) => { for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [c, d] = pts[k], l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l * w / 2, ny = (c - a) / l * w / 2; m.quad(q(a - nx, b - ny), q(c - nx, d - ny), q(c + nx, d + ny), q(a + nx, b + ny), ink); } return m; };
// черты вместо строк: rows строк сверху вниз от y с шагом step, слова — отрезками; последняя короче
function scrawl(m, q, x0, x1, y, rows, step, w, ink, seed) {
  const r = dice(seed); for (let k = 0; k < rows; k++) { let x = x0; const end = k === rows - 1 ? x0 + (x1 - x0) * 0.45 : x1 - r(0, 0.12) * (x1 - x0); while (x < end - 0.6) { const l = Math.min(end - x, r(0.1, 0.3) * (x1 - x0)); line(m, q, [[x, y - k * step], [x + l, y - k * step]], w, ink); x += l + (x1 - x0) * 0.045; } }
}
// тело по контуру: pts — [x, y] против часовой, от z0 до z1; edge — краска торцов
function prism(m, pts, z0, z1, ink, edge = null) {
  const o = { ...ink, id: ink.id ?? m.id() }, e = edge ? { ...edge, id: edge.id ?? m.id() } : o;
  m.poly(pts.map(([x, y]) => [x, y, z1]), o); m.poly(pts.slice().reverse().map(([x, y]) => [x, y, z0]), o);
  pts.forEach(([x, y], k) => { const [X, Y] = pts[(k + 1) % pts.length]; m.quad([x, y, z1], [x, y, z0], [X, Y, z0], [X, Y, z1], e); });
  return m;
}

// ── КАНЦЕЛЯРИЯ ── юго-западный угол: с костра — глухой чёрный бок, с тропы — окно №3, за которым нет дома. Дом сел в песок, и окно
// приёма, что было выше головы, теперь вровень с глазом: можно подойти. Позади, где была контора, стоит один несгораемый шкаф, закрытый
const OW = { x0: -38.4, x1: -10.4, y0: 16, y1: 40 };                                                      // проём окна №3 (прежний: models.js buildOffice ×2, слева)
const OFFICE_FRONT = jag([[-49.6, 92], [-42, 90.5], [-40.5, 84], [-32, 85], [-30.5, 72], [-26, 74], [-22, 61], [-15, 58], [-11, 49], [-8.4, 46], [-6, 31], [-2, 27], [1, 30], [4, 18], [9.2, 9]], { rough: 1.2, run: 0.8, seed: 21 });
const OFFICE_SIDE = jag([[-54, 12], [-50.5, 14], [-49, 32], [-45, 30], [-43, 14], [-38, 21], [-35, 43], [-29, 46], [-26, 63], [-21, 61], [-18, 80], [-13, 78], [-11, 91], [-7, 92]], { rough: 1.4, run: 0.8, seed: 27 });   // клык и выбоина: ровный слом читается лесенкой; короче прежнего — к северу за углом тропа
function strongbox(m) {                                                                                      // несгораемый шкаф: дверь заперта, штурвал повёрнут до упора
  const body = T(0.22, { id: m.id() }), door = T(0.26, { id: m.id() }), iron = T(0.5, { id: m.id() });
  m.box(-9.5, -5, -15, 9.5, 28, 0, body); m.box(-10.2, 28, -15.6, 10.2, 29.6, 0.7, body); m.box(-7.6, 2.6, 0, 7.6, 25.6, 0.9, door);
  for (const y of [6, 20]) m.box(-9, y, 0, -7.2, y + 2.6, 1.5, iron);
  m.push().move(1.6, 14.6, 1.7); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = (k + 1) / 8 * TAU, P = (u, r, z) => [Math.sin(u) * r, Math.cos(u) * r, z]; m.quad(P(a, 2.1, 0), P(b, 2.1, 0), P(b, 3, 0), P(a, 3, 0), iron); } for (let k = 0; k < 3; k++) { m.push().rotZ(k * TAU / 6 + 0.2).box(-2.4, -0.28, -0.2, 2.4, 0.28, 0.1, iron).pop(); } m.pop();
  m.box(1, 19.4, 0.9, 2.2, 21.2, 1.2, iron);
}
// от флигеля бюро находок — один стеллаж: полки пусты, вещи разобраны; на верхней висит последняя бирка, и на ней ничего не написано
const LOST = { x: 74, z: -7 };
function lostShelf(m, g) {
  const id = m.id(), o = T(0.2, { id }), W = 9.6, D = 4.4, H = 27; m.push().move(LOST.x, g(LOST.x, LOST.z), LOST.z).rotY(-0.16).rotZ(-0.045);
  for (const [x, z, h] of [[-W, 0, H], [W, 0, H - 1.4], [-W, -D, H], [W, -D, H - 5]]) m.box(x - 0.55, -5, z - 0.55, x + 0.55, h, z + 0.55, o);
  for (const [y, r] of [[5.4, 0], [11.6, 0.02], [18, -0.015], [24, 0]]) { m.push().move(0, y, -D / 2).rotZ(r); m.box(-W, 0, -D / 2, W, 0.7, D / 2, T(0.26, { id: m.id() })); m.pop(); }
  m.tube([[2.6, 24, 0.9], [2.7, 21.6, 1.1]], 0.1, 3, T(0.5)); m.push().move(2.7, 21.6, 1.1).rotZ(0.12); m.poly([[-1, 0], [1, 0], [1.3, -0.7], [1.3, -3.4], [-1.3, -3.4], [-1.3, -0.7]].reverse().map(([x, y]) => [x, y, 0]), { ...BONE, id: m.id() }); m.poly([[-1, 0], [1, 0], [1.3, -0.7], [1.3, -3.4], [-1.3, -3.4], [-1.3, -0.7]].map(([x, y]) => [x, y, -0.05]), BONE_D); m.pop();
  m.pop(); drift(m, LOST.x + 1, LOST.z + 1.4, 24, 6, 2.2, { g, seed: 31 });
}
export function buildRuinOffice(m, g = FLAT) {
  const wall = T(0.24, { id: m.id() }), cut = CUT(-0.04, { id: m.id() }), led = T(0.26, { id: m.id() });
  brickWall(m, { a0: -49.6, a1: 9.2, at: 0, t: 7, y0: -8, top: OFFICE_FRONT, holes: [{ a0: OW.x0, a1: OW.x1, y0: OW.y0, y1: OW.y1 }], step: 4, tooth: 2.8, ink: wall, back: wall, brk: cut });
  brickWall(m, { along: 'z', a0: -54, a1: -7, at: -42.6, t: 7, y0: -8, top: OFFICE_SIDE, step: 4, tooth: 2.8, ink: wall, back: wall, brk: cut });
  m.box(-50.4, -8, -7.8, -43.4, 84, 0.8, wall);                                                              // угловая пилястра: угол цел, он и держит
  // карниз с зубцами — обрывком вокруг угла; водосток отстал от стены и согнулся
  prism(m, [[-55, 57], [-29.5, 57], [-27, 59], [-30, 62], [-55, 62]], 0.02, 5.4, led); prism(m, [[-55, 57], [-49.62, 57], [-49.62, 62], [-55, 62]], -31, 0.02, led);
  for (let k = 0; k < 4; k++) m.box(-53 + k * 6, 53.6, 0.8, -49.8 + k * 6, 57, 3.6, led); for (let k = 0; k < 4; k++) m.box(-53.4, 53.6, -9 - k * 6, -50.4, 57, -5.8 - k * 6, led);
  m.tube([[-52.6, -6, 2.4], [-52.6, 36, 2.4], [-53.2, 49, 3.2], [-57, 60, 7], [-62, 66, 10.5]], 1.3, 6, IRONW(0.06)); for (const y of [12, 31]) m.box(-54.2, y, 0, -51, y + 1.6, 3.9, IRONW());
  // в углу, выше окна, — огрызок перекрытия на прутьях
  m.push().move(-31, 50, -18).rotZ(-0.07).rotX(0.06); plate(m, [[-13, 12], [12, 12], [9, 3], [1, -2], [-3, -13], [-13, -16]], 2.6, CONC(-0.1)); rebar(m, [4, -1.3, -2], [0.7, 0, -0.7], [9, 0, 9], 6, 10, 4); m.pop();
  // план: цоколь по прежнему контуру; где была дверь — проход к шкафу
  const low = T(0.26, { id: m.id() }), Z = -60;
  brickWall(m, { a0: 40, a1: 54, at: 0, t: 5, y0: -5, top: jag([[40, 5], [46, 9], [50, 7], [54, 11]], { rough: 0.8, run: 0.6, seed: 3 }), step: 2.5, tooth: 3.5, ink: low, back: low, brk: cut });
  brickWall(m, { along: 'z', a0: Z, a1: -5, at: 54, t: 5, y0: -5, top: jag([[Z, 13], [-52, 15], [-44, 9], [-30, 7], [-24, 3.4], [-5, 8]], { rough: 1, run: 0.7, seed: 5 }), step: 2.5, tooth: 5, ink: low, back: low, brk: cut });
  brickWall(m, { a0: -42.6, a1: -8, at: Z + 5, t: 5, y0: -5, top: jag([[-42.6, 7], [-38, 9], [-33, 15], [-26, 13], [-18, 12], [-8, 8]], { rough: 1, run: 0.7, seed: 7 }), step: 2.5, tooth: 5, ink: low, back: low, brk: cut });
  brickWall(m, { a0: 20, a1: 54, at: Z + 5, t: 5, y0: -5, top: jag([[20, 8], [34, 12], [54, 14]], { rough: 1, run: 0.7, seed: 9 }), step: 2.5, tooth: 5, ink: low, back: low, brk: cut });
  m.push().move(33, g(33, -36), -29).rotY(-0.2).rotZ(0.035).rotX(-0.02); strongbox(m); m.pop();
  // завал — низкий: из окна поверх него видно небо
  heap(m, -24, -31, 15, 8, 17, { g, n: 8, size: [2, 5], tone: 0.24, slabs: 1, long: 1 }); heap(m, 12, -12, 9, 6, 23, { g, n: 7, size: [1.6, 4], tone: 0.24, slabs: 1, long: 0 });
  drift(m, -24, 0.6, 52, 8, 3.4, { g, seed: 4 }); drift(m, -50.2, -28, 44, 8, 3.4, { yaw: -Math.PI / 2, g, seed: 6 });
  mossPad(m, -52, 4, 4.4, { g, h: 1.4, seed: 2, tufts: 6 }); mossPad(m, 28, -57.5, 5, { g: (x, z) => g(x, z) + 6.4, h: 1.1, seed: 5, tufts: 6, sz: 0.5 });
  lostShelf(m, g);
  return m;
}
export function wholeOffice(m) {
  const { x0, x1, y0, y1 } = OW, z = -3.4, f = 0.62;
  // рама: коробка, два стояка, перекладина; нижняя створка посередине отворена к пришедшему — приём не закрыт
  const bar = (a0, b0, a1, b1, d = 1.2) => m.box(a0, b0, z - d / 2, a1, b1, z + d / 2, T(0.3));
  bar(x0 + 0.3, y0 + 0.9, x0 + 2.1, y1 - 0.3, 2); bar(x1 - 2.1, y0 + 0.9, x1 - 0.3, y1 - 0.3, 2); bar(x0 + 2.1, y1 - 2.1, x1 - 2.1, y1 - 0.3, 2); bar(x0 + 2.1, y0 + 0.9, x1 - 2.1, y0 + 2.2, 2);
  const m1 = x0 + 9.2, m2 = x0 + 18.6; for (const x of [m1, m2]) bar(x - f, y0 + 2.2, x + f, y1 - 2.1); for (const [a, b] of [[x0 + 2.1, m1 - f], [m1 + f, m2 - f], [m2 + f, x1 - 2.1]]) bar(a, 28, b, 29.2);
  m.push().move(m1 + f + 0.2, 0, z + 0.7).rotY(-1.15); for (const [a0, b0, a1, b1] of [[0, 18.4, 1, 27.8], [7, 18.4, 8, 27.8], [1, 26.8, 7, 27.8], [1, 18.4, 7, 19.4]]) m.box(a0, b0, -0.35, a1, b1, 0.35, T(0.34)); m.pop();
  // подоконник; на нём печать лицом вниз на подушке (краска свежая) и лист
  const sy = y0 + 0.9; m.box(x0 - 3, sy - 1.5, 0.05, x1 + 3, sy, 4.6, T(0.5)); m.box(x0 + 0.3, sy - 0.7, -6.6, x1 - 0.3, sy, 0.05, T(0.44));
  m.box(-26.4, sy, -0.6, -19.4, sy + 1, 4, T(0.16)); m.box(-25.8, sy + 1, 0, -20, sy + 1.25, 3.5, { ...RED_S });
  m.push().move(-22.6, sy + 1.25, 1.7).rotY(0.3).lathe([[2, 0], [2, 1.1], [0.8, 1.7], [0.62, 3], [1.4, 3.9], [1.4, 4.8], [0.6, 5.5], [0, 5.6]], 8, { inks: (k, j) => T(j < 2 ? 0.6 : 0.24) }).pop();
  { const X0 = -17.6, X1 = -12, P = [[-2.6, sy + 0.06], [4.7, sy + 0.06], [5.3, sy - 2.4], [5.2, sy - 5.6]]; for (let k = 1; k < 4; k++) { const [z0, a] = P[k - 1], [z1, b] = P[k]; m.quad([X0, b, z1], [X1, b, z1], [X1, a, z0], [X0, a, z0], BONE); }
    const q = (a, b) => [a, b, 5.34], id = m.id(); for (let k = 0; k < 3; k++) line(m, q, [[X0 + 0.8, sy - 2.5 - k * 0.95], [X1 - (k === 2 ? 3 : 0.8), sy - 2.5 - k * 0.95]], 0.36, { ...NIGHT, id }); }
  // над окном — номер; под подоконником — табличка: часы, очередь, откуда она начинается
  m.box(-31.6, 43.4, 0.05, -17.4, 52.4, 0.9, T(0.12)); setType(m, (u, v, n) => [-24.5 + u, 44.8 + v, 0.96 + n], '№3', { ...PAINT.white, id: m.id() }, { face: 'sign', h: 6, x: 0, y: 0, align: 'c', n: 0 });
  m.box(-37.6, 3.4, 0.05, -19.4, 13.6, 0.8, T(0.12)); stack(m, (u, v, n) => [-37.6 + u, 3.4 + v, 0.84 + n], { ...PAINT.lime, id: m.id() }, { x: 1, y: 9.4, w: 16.2, gap: 0.6 }, [['Приём бланков', 'sign', 1.5], ['о выдаче бланков.', 'sign', 1.3], ['Часы работы: почти.', 'sign', 1], ['Очередь начинается не отсюда.', 'sign', 1], ['Откуда — уточняется в окне №3', 'sign', 1]]);
  mossPad(m, x0 - 0.4, 2.2, 3.2, { y: sy, h: 1.1, seed: 4, tufts: 6, sz: 0.62 }); mossPad(m, -35.6, 0.5, 2.6, { y: 13.4, h: 0.8, seed: 6, tufts: 4, sz: 0.5 });
  return m;
}
export const OFFICE_FEET = [[64, 84, -13, -5], [-50.6, 9.6, -7.8, 1.2], [-52.6, 2.4, 2.2], [OW.x0 - 3, OW.x1 + 3, 1.2, 6.2], [-50.6, -42.2, -54.4, -7.8], [20, 42, -47, -28.6], [-24, -31, 11], [12, -12, 6.6], [40, 54.4, -5, 0.4], [48.8, 54.4, -60, -27], [48.8, 54.4, -14, -5], [-42.6, -8, -60, -54], [20, 54, -60, -54.8]];

// ── БИБЛИОТЕКА ── угловая колонна держит угол балки: балка идёт на обе стороны, поэтому и с костра, и с тропы это одна буква «Г». Вторая,
// с другого конца фасада, обломана: она втрое ближе к огню и в кадре должна быть ниже башни рядом. Третья легла на юго-запад, как стояла, — барабан
// за барабаном, каждый следующий глубже в песке. Фронтон воткнулся углом, стеллажи сгорели до стоек. Целая вещь: одна полка в чёрном остове,
// протёрта; на ней одна книга — светлая среди угля
const STONE = 0.54;                                                                                        // камень библиотеки: днём по нему ложится штрих и колонны белые, ночью — одни грани
const LIB = { col: [-90, -4], broke: [100, -30], floor: 11 };                                             // крайние колонны фасада (models.js buildLibrary ×2.4): по ним видна его ширина; стилобат сел
// ствол с каннелюрами: r0 внизу, r1 наверху, slant — косой скол; n — граней вдвое больше (мелче — вдали каша)
function shaft(m, r0, r1, y0, y1, { n = 6, slant = 0, dir = 0, tone = STONE } = {}) {
  const a = m.id(), b = m.id(), top = k => y1 + Math.cos(k / (n * 2) * TAU - dir) * r1 * slant, P = (k, r, y) => { const u = (k + 0.5) / (n * 2) * TAU; return [Math.sin(u) * r, y, Math.cos(u) * r]; };
  for (let k = 0; k < n * 2; k++) m.quad(P(k, r0, y0), P(k + 1, r0, y0), P(k + 1, r1, top(k + 1)), P(k, r1, top(k)), T(tone, { id: k % 2 ? a : b }));
  return m.poly(Array.from({ length: n * 2 }, (_, k) => P(k, r1, top(k))), CUT());
}
function pedestal(m, r, y, tone = STONE) { m.box(-r * 1.36, y - 12, -r * 1.36, r * 1.36, y + 3.6, r * 1.36, T(tone - 0.08)); m.push().move(0, y + 3.6, 0).lathe([[r * 1.2, 0], [r * 1.24, 1.4], [r * 1.02, 2.8]], 12, { smooth: true, ...T(tone) }).pop(); }
// остов стеллажа: стойки и доски одним номером; полки [y, от, до, на сколько просел правый конец]
function rack(m, w, d, posts, shelves, tone = 0.17) {
  const o = T(tone, { id: m.id() }); posts.forEach((h, k) => { const x = (k % 2 ? 1 : -1) * w / 2, z = (k < 2 ? 1 : -1) * d / 2; m.taper(x - 0.8, z - 0.6, x + 0.8, z + 0.6, -5, x - 0.45, z - 0.4, x + 0.6, z + 0.4, h, o); });
  for (const [y, u0, u1, dy] of shelves) { const x0 = -w / 2 + u0 * w, x1 = -w / 2 + u1 * w, q = (x, s, t) => [x, y - (x - x0) / Math.max(1, x1 - x0) * dy + s, t * d / 2]; m.quad(q(x0, 0, 1), q(x1, 0, 1), q(x1, 1.1, 1), q(x0, 1.1, 1), o); m.quad(q(x1, 0, -1), q(x0, 0, -1), q(x0, 1.1, -1), q(x1, 1.1, -1), o); m.quad(q(x0, 1.1, 1), q(x1, 1.1, 1), q(x1, 1.1, -1), q(x0, 1.1, -1), o); m.quad(q(x0, 0, -1), q(x1, 0, -1), q(x1, 0, 1), q(x0, 0, 1), o); m.quad(q(x1, 0, 1), q(x1, 0, -1), q(x1, 1.1, -1), q(x1, 1.1, 1), o); }
  return m;
}
const RACK = { x: -9, z: -21, w: 23, d: 6.4, y: 14.6, yaw: 0.1 };                                          // остов, в котором уцелела полка
export function buildRuinLibrary(m, g = FLAT) {
  const F = LIB.floor, [cx, cz] = LIB.col, [bx, bz] = LIB.broke, stone = T(0.44, { id: m.id() }), tread = CUT(-0.16, { id: m.id() });
  // ступени: у западного конца целы, к востоку обламываются одна за другой и уходят в песок
  for (const [y0, y1, z1, x0, x1, e] of [[-9, 3, 17, -118, -34, 7], [3, 7, 12, -115, -45, 5], [7, F, 7, -112, -57, 6]]) {
    const z0 = -15.5, P = [[x0, z1], [x1 - e, z1], [x1, z1 - 5], [x1 - e * 0.4, z1 - 11], [x1 - e * 1.6, z0], [x0, z0]]; m.poly(P.map(([x, z]) => [x, y1, z]), tread); P.forEach(([x, z], k) => { const [X, Z] = P[(k + 1) % P.length]; m.quad([x, y0, z], [X, y0, Z], [X, y1, Z], [x, y1, z], stone); });
  }
  // угловая колонна и угол антаблемента на ней
  m.push().move(cx, 0, cz); pedestal(m, 7.8, F); shaft(m, 7.8, 6.6, F + 6.4, 124); m.push().move(0, 124, 0).lathe([[6.7, 0], [7.4, 1.6], [10.6, 5.4]], 12, { smooth: true, ...T(STONE) }).pop(); m.box(-12.4, 129.4, -12.4, 12.4, 132.6, 12.4, T(STONE)); m.pop();
  { const o = T(0.42, { id: m.id() }), k = CUT(-0.06, { id: m.id() }), c = T(STONE, { id: m.id() }), X0 = cx - 11.6, Z1 = cz + 10.4, Z0 = cz - 10;
    prism(m, [[X0, 132.6], [cx + 30, 132.6], [cx + 36, 137], [cx + 33, 143], [X0, 143]], Z0, Z1, o, k); prism(m, [[X0 - 2.6, 143], [cx + 40, 143], [cx + 35, 147], [cx + 24, 150], [X0 - 2.6, 150]], Z0, Z1 + 2.6, c, k);
    m.push().move(X0, 0, Z0).rotY(Math.PI / 2); prism(m, [[0, 132.6], [22, 132.6], [27, 138], [24, 143], [0, 143]], 0, 19.6, o, k); prism(m, [[0, 143], [31, 143], [26, 147.4], [13, 150], [0, 150]], -2.6, 19.6, c, k); m.pop();
    { const id = m.id(); for (const [x, z, dx, dz, l] of [[cx + 33, cz + 6, 5, 3, 12], [cx + 35, cz - 2, 7, -2, 16], [cx + 32, cz - 7, 4, -4, 9], [cx - 8, cz - 33, -2, -5, 11], [cx + 1, cz - 36, 2, -7, 15], [cx + 5, cz - 34, 4, -4, 8]]) m.tube([[x, 136, z], [x + dx * 0.7, 134, z + dz * 0.7], [x + dx, 136 - l, z + dz]], 0.3, 3, IRONW(0.02, { id })); } }   // прутья висят
  // обломанная — до половины; верх косой
  m.push().move(bx, g(bx, bz), bz); pedestal(m, 7.8, 1); shaft(m, 7.8, 7.1, 7.4, 62, { slant: 0.95, dir: 0.9 }); m.pop();
  // лёгшая: барабаны цепочкой, каждый глубже
  { let x = -50, z = 14; const a = 0.62, q = dice(31); m.push().move(-46, g(-46, -5) + F * 0.4, -4); pedestal(m, 7.8, -2); m.pop();
    for (const [len, sink, tilt, gap] of [[15, 1, 0.07, 3], [13, 2.6, -0.05, 4], [15, 4.4, 0.1, 3], [11, 7, -0.12, 6], [12, 10, 0.16, 0]]) { x -= Math.sin(a) * len / 2; z += Math.cos(a) * len / 2; m.push().move(x, g(x, z) + 7 - sink, z).rotY(-a + q(-0.09, 0.09)).rotX(Math.PI / 2 + tilt); shaft(m, 7.6, 7.3, -len / 2, len / 2, {}); m.poly(m.ring(12, -len / 2, 7.2).reverse(), CUT(-0.1)); m.pop(); x -= Math.sin(a) * (len / 2 + gap); z += Math.cos(a) * (len / 2 + gap); } }
  for (const [x, z, len, sink, ry] of [[74, -18, 13, 3.4, 1.2], [24, -14, 11, 6.4, 0.5]]) { m.push().move(x, g(x, z) + 7.4 - sink, z).rotY(ry).rotX(Math.PI / 2 + 0.08); shaft(m, 7.6, 7.4, -len / 2, len / 2, {}); m.poly(m.ring(12, -len / 2, 7.2).reverse(), CUT(-0.1)); m.pop(); }
  // фронтон: острый угол ушёл в землю, обломанный конец навис
  m.push().move(15, g(15, -40) - 9, -40).rotY(-0.1).rotZ(0.5).rotX(-0.08);
  { const o = T(0.26, { id: m.id() }), c = T(STONE, { id: m.id() }), k = CUT(-0.04, { id: m.id() }), tan = 0.3; prism(m, [[0, 0], [61, 0], [57, 6], [62, 11], [56, 16.6], [0, 0.4]], -3.6, 3.4, o, k); prism(m, [[-4, 0.2], [57, 0.2 + 57 * tan], [53, 4.6 + 53 * tan], [-5, 3.6]], -5, 6, c, k); prism(m, [[-5, -3.6], [58, -3.6], [63, -0.2], [-5, -0.2]], -5, 6, c, k); for (let x = 18; x < 56; x += 8) m.box(x, 0.4, 3.4, x + 3.6, 3, 5, c); rebar(m, [60, 6, 0], [1, 0.1, 0], [0, 8, 3], 5, 9, 5); }
  m.pop();
  // стеллажи — до стоек; под ними спёкшиеся книги
  m.push().move(RACK.x, g(RACK.x, RACK.z), RACK.z).rotY(RACK.yaw); rack(m, RACK.w + 1.8, RACK.d + 1, [9, 38, 46, 53], [[3.4, 0, 1, 0.6], [29.6, 0, 0.66, -5], [40, 0.04, 0.46, 2.6]]); m.pop();
  m.push().move(-36, g(-36, -27) - 1, -28).rotY(-0.24).rotZ(0.2); rack(m, 24, 7, [41, 46, 38, 30], [[7, 0, 1, 0], [18, 0, 0.62, -7], [29, 0.4, 1, 4]]); m.pop();
  heap(m, -30, -13.5, 9, 4.4, 41, { g, n: 12, size: [1.4, 3.2], tone: 0.14, slabs: 0, long: 0, sx: 1.3, sz: 0.7 }); heap(m, 9, -30, 10, 5, 43, { g, n: 10, size: [1.6, 3.6], tone: 0.14, slabs: 0, long: 1 });
  // задняя стена — чёрной полосой позади полок
  brickWall(m, { a0: -70, a1: 44, at: -62, t: 7, y0: -10, top: jag([[-70, 7], [-60, 19], [-52, 30], [-41, 27], [-37, 15], [-20, 11], [-6, 13], [2, 21], [9, 19], [14, 8], [30, 11], [38, 4], [44, 2]], { rough: 1.4, seed: 33 }), step: 4, tooth: 3.6, ink: T(0.24) });
  drift(m, -74, 16, 74, 13, 5, { g, seed: 9 }); drift(m, 98, -19, 26, 5, 2.4, { g, seed: 11 }); drift(m, -14, -14, 34, 8, 2.6, { g, seed: 12 });
  mossPad(m, -104, -6, 7, { y: F - 0.2, h: 1.6, seed: 4, tufts: 8 }); mossPad(m, 20, -34, 7, { g, h: 2, seed: 6, tufts: 8 }); mossPad(m, -66, 40, 6, { g, h: 1.6, seed: 8, tufts: 7 });
  return m;
}
// полка 3.14: доска на двух боковинах, чистая; книга привалилась к боковине; на корешке — карандашом
export function wholeLibrary(m, g = FLAT) {
  const { x, z, w, d, y, yaw } = RACK, W = w / 2 - 0.8, Z0 = -d / 2, Z1 = d / 2 + 0.6;
  m.push().move(x, g(x, z), z).rotY(yaw);
  m.box(-W, y, Z0, W, y + 1.5, Z1, T(0.52)); for (const s of [-1, 1]) m.box(s * W - 0.7, y - 6.4, Z0 + 0.2, s * W + 0.7, y + 11.6, d / 2, T(0.27));
  { const o = { tone: 0.3, code: C.GROUND, emis: 0, id: m.id() }, h = y + 1.54, E = [[W - 0.7, Z1 - 0.1], [W - 1.6, Z1 - 0.1], [W - 3.6, 1.6], [W - 6.4, -0.8], [W - 10.4, -2.2], [W - 15, Z0 + 0.5], [W - 15, Z0 + 0.1], [W - 0.7, Z0 + 0.1]]; for (let k = 1; k < E.length - 1; k++) m.tri([E[0][0], h, E[0][1]], [E[k + 1][0], h, E[k + 1][1]], [E[k][0], h, E[k][1]], o); }   // пыль — там, куда рука не дошла
  m.box(1.2, y - 1.1, Z1 + 0.02, 6, y + 1.2, Z1 + 0.3, T(0.12)); write(m, (u, v, n) => [1.8 + u, y - 0.6 + v, Z1 + 0.34 + n], '3.14', { ...PAINT.white, id: m.id() }, { pen: 'nib', h: 1.4, w: 0.16, fit: 3.6, dance: 0.05, n: 0, seed: 132 });    // 3.14
  m.push().move(-W + 3.5, y + 1.56, 0.5).rotZ(0.2);
  m.box(-1.7, 0, -2.6, 1.7, 9.8, 2.8, T(0.86)); for (const v of [1.2, 8]) m.box(-1.85, v, 2, 1.85, v + 0.5, 3, T(0.5)); { const q = (a, b) => [a, b, 2.87], id = m.id(), o = { ...NIGHT, id }; line(m, q, [[-1, 6.8], [-0.2, 5.9], [1, 7]], 0.5, o); line(m, q, [[-1, 4.7], [1, 4.7]], 0.46, o); line(m, q, [[-1, 3.4], [0.3, 3.4]], 0.46, o); }
  m.pop();
  m.pop(); return m;
}
export const LIBRARY_FEET = [[-118.5, -36, -15.5, 17], [LIB.broke[0], LIB.broke[1], 11.4], [RACK.x - 13.5, RACK.x + 13.5, RACK.z - 5.4, RACK.z + 6], [-50, -22, -34, -20], [-46, -4, 11], [-55, 21, 9], [-66, 35, 9], [-75, 49, 9], [-84, 62, 7.6], [74, -18, 9], [24, -14, 8], [-70, 38, -69, -61.6], [12, 72, -46, -33], [9, -30, 7]];

// ── КАЛАНЧА ── обломок башни: верх рваный, с юго-востока вырван бок, и в проломе видно, что внутри была только лестница. Венец — помост
// с перилами — лежит по другую сторону тропы: идёшь между башней и её верхом. Целая вещь — прожектор: стоит на земле у подножия, протёрт.
// Зеркало повёрнуто туда же, внутрь мира, — и в нём стоит огонь W
const BCN = { x: -37, z: -13, R: 21, t: 4.6, belt: 51, lamp: [-12, 3], turn: 1.18 };                         // turn — куда смотрит зеркало: от юга к востоку, на костёр
// круглая стена со сломом: top(a) — высота по углу (0 — юг, четверть — восток); кирпич ломается ступенями, поэтому у каждого звена высота своя
function drumWall(m, R, t, y0, top, n, ink, brk) {
  const id = ink.id ?? m.id(), o = { ...ink, id }, k0 = brk.id ?? m.id(), c = { ...brk, id: k0 }, P = (k, r, y) => { const a = k / n * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, H = Array.from({ length: n }, (_, k) => top((k + 0.5) / n * TAU)), r = R - t;
  for (let k = 0; k < n; k++) {
    const h = H[k], g2 = H[(k + 1) % n]; m.quad(P(k, R, y0), P(k + 1, R, y0), P(k + 1, R, h), P(k, R, h), o); m.quad(P(k + 1, r, y0), P(k, r, y0), P(k, r, h), P(k + 1, r, h), o); m.quad(P(k, R, h), P(k + 1, R, h), P(k + 1, r, h), P(k, r, h), c);
    if (Math.abs(h - g2) > 0.05) { const [a, b] = h > g2 ? [g2, h] : [h, g2]; m.quad(P(k + 1, R, a), P(k + 1, r, a), P(k + 1, r, b), P(k + 1, R, b), c); }
  }
  return H;
}
const wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };
// слом идёт винтом: выше всего юго-западный край, к северу ниже и ниже, на юго-востоке — провал почти до земли
const BEACON_TOP = (() => { const q = jag([[0, 58], [0.2, 47], [0.42, 30], [0.6, 17], [0.78, 9], [1.36, 8], [1.5, 15], [1.72, 21], [2.0, 33], [2.4, 36], [2.62, 45], [3.1, 47], [3.5, 58], [3.9, 60], [4.3, 71], [4.7, 73], [5.0, 78], [5.4, 77], [5.7, 70], [5.95, 72], [6.1, 62], [TAU, 58]], { rough: 1.6, run: 0.03, seed: 52 }); return a => q(wrap(a)); })();
export function buildRuinBeacon(m, g = FLAT) {
  const { x, z, R, t, belt } = BCN, n = 34, brick = T(0.25, { id: m.id() }), cut = CUT(-0.04, { id: m.id() }), led = T(0.27, { id: m.id() });
  m.push().move(x, g(x, z), z);
  const H = drumWall(m, R, t, -8, BEACON_TOP, n, brick, cut);
  // поясок на уступе — там, где стена выше него; две бойницы вдоль лестницы
  for (let k = 0; k < n; k++) if (H[k] > belt + 3) { const P = (j, r, y) => { const a = j / n * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, r = R + 1.5; m.quad(P(k, r, belt), P(k + 1, r, belt), P(k + 1, r, belt + 3.2), P(k, r, belt + 3.2), led); m.quad(P(k, r, belt + 3.2), P(k + 1, r, belt + 3.2), P(k + 1, R, belt + 3.2), P(k, R, belt + 3.2), led); m.quad(P(k + 1, r, belt), P(k, r, belt), P(k, R, belt), P(k + 1, R, belt), led); for (const [j, nb] of [[k, H[(k + n - 1) % n]], [k + 1, H[(k + 1) % n]]]) if (nb <= belt + 3) m.quad(P(j, R, belt), P(j, r, belt), P(j, r, belt + 3.2), P(j, R, belt + 3.2), cut); }
  { const id = m.id(); for (const [a, y] of [[2.75, 20], [5.55, 34], [4.35, 14]]) { m.push().rotY(a).move(0, 0, R - 0.3); m.box(-1.5, y, 0, 1.5, y + 7, 0.7, { ...HOLE, id }); m.pop(); } }
  // лестница: столб и ступени вокруг него; ступени светлее стены — в проломе читается виток
  { const id = m.id(), id2 = m.id(), N = 13, r1 = R - t - 0.3, o = CONC(-0.02, { id }), u = CONC(-0.2, { id: id2 }); m.tube([[0, -4, 0], [0, 66, 0]], 1.7, 7, { ...T(0.3), cap: true });
    for (let k = 0; k < 14; k++) { const a = 2.5 - k / N * TAU, b = a - TAU / N * 1.06, y = 3 + k * 4.5, S = (w, r, h) => [Math.sin(w) * r, h, Math.cos(w) * r]; m.quad(S(a, 1.4, y), S(a, r1, y), S(b, r1, y), S(b, 1.4, y), o); m.quad(S(a, r1, y - 1.5), S(a, 1.4, y - 1.5), S(b, 1.4, y - 1.5), S(b, r1, y - 1.5), u); m.quad(S(a, 1.4, y - 1.5), S(a, r1, y - 1.5), S(a, r1, y), S(a, 1.4, y), u); m.quad(S(b, r1, y - 1.5), S(b, 1.4, y - 1.5), S(b, 1.4, y), S(b, r1, y), u); m.quad(S(a, r1, y - 1.5), S(b, r1, y - 1.5), S(b, r1, y), S(a, r1, y), u); } }
  m.pop();
  // что вывалилось из бока
  heap(m, -14.5, -14, 7.4, 4.6, 61, { g, n: 12, size: [1.6, 4], tone: 0.25, slabs: 0, long: 0 }); heap(m, -59, 0, 9, 5, 63, { g, n: 8, size: [2, 4.4], tone: 0.25, slabs: 0, long: 1 });
  // венец: половина помоста — плашмя, краем в песке; доски врозь, перила легли. Ниже надписи дома №7, что за ним
  m.push().move(51, g(51, -12) + 3.4, -12).rotY(0.62).rotX(0.17).rotZ(-0.05);
  { const wd = [T(0.2, { id: m.id() }), T(0.23, { id: m.id() })], rl = IRONW(0.04, { id: m.id() }), bm = T(0.17, { id: m.id() }); [[-21, 20, -14], [-22, 22, -8.8], [-18, 23, -3.6], [-22, 17, 1.6], [-20, 21, 6.8], [-13, 22, 12]].forEach(([a, b, c], k) => m.push().move(0, (k % 3) * 0.3, 0).rotY((hh(k, 1, 7) - 0.5) * 0.05).box(a, 0, c, b, 1.4, c + 4.8, wd[k % 2]).pop());
    for (const c of [-15, 0]) m.box(c, -4, -15, c + 3, 0, 18.6, bm); m.box(12, -4, -14, 15, 0, 17, bm);
    m.tube([[-21, 1.4, 11], [-23, 7.4, 13], [-9, 8.6, 17.4], [6, 7.2, 19.6], [19, 1.6, 20.6], [25, 0.2, 19]], 0.7, 4, rl); m.tube([[-9, 1.4, 15.6], [-9, 8.6, 17.4]], 0.6, 4, rl); m.tube([[6, 1.4, 16.4], [6, 7.2, 19.6]], 0.6, 4, rl); m.tube([[-23, 7.4, 13], [-25.4, 6.8, 0], [-24, 1.4, -10]], 0.7, 4, rl); }
  m.pop();
  // брус — где упал
  { const bm = T(0.17, { id: m.id() }), log = (px, pz, L, ry, rz, w = 2.6) => { m.push().move(px, g(px, pz) + w * 0.42, pz).rotY(ry).rotZ(rz).box(-L / 2, -w / 2, -w / 2, L / 2, w / 2, w / 2, bm).pop(); }; log(29, -14, 24, -0.75, 0.04); log(-64, -26, 30, -0.9, 0.12, 3); log(-32, 13, 20, 0.16, 0.02); log(80, 2, 22, 1.2, 0.06); }
  drift(m, -40, 7.4, 40, 8, 4, { g, seed: 61 }); drift(m, 62, 5, 30, 7, 2.2, { yaw: 0.62, g, seed: 63 });
  mossPad(m, -52, 6, 6, { g, h: 1.8, seed: 9, tufts: 7 }); mossPad(m, -16, -26, 4.6, { g, h: 1.4, seed: 10, tufts: 6 });
  return m;
}
// прожектор: станина, вилка, кожух, зеркало чашей; лицом к костру
const LAMP = { y: 13, r: 7, d: 6.4 };
export function wholeBeacon(m, g = FLAT) {
  const { y, r, d } = LAMP, [px, pz] = BCN.lamp, n = 16;
  m.push().move(px, g(px, pz), pz).rotY(BCN.turn);
  m.box(-6.4, -1, -4.6, 6.4, 1.6, 4.6, T(0.27)); m.box(-2.2, 1.6, -2.2, 2.2, 3.4, 2.2, T(0.3));                                               // станина
  for (const s of [-1, 1]) { m.box(s * 9.2 - 0.75, 3.4, -1.3, s * 9.2 + 0.75, y + 1.4, 1.3, T(0.3)); m.push().move(s * 9.2, y, 0).rotZ(Math.PI / 2).lathe([[1.5, -1.2], [1.5, 1.2]], 8, { cap: 'ud', ...T(0.5) }).pop(); } m.box(-9.9, 3.4, -1.3, 9.9, 4.8, 1.3, T(0.3));                 // вилка
  m.push().move(0, y, 0).rotX(Math.PI / 2 - 0.05);                                                                                  // ось кожуха — вперёд
  m.lathe([[2.4, -d - 1.6], [r * 0.82, -d], [r + 0.4, -1.6], [r + 0.4, 1.8]], n, { smooth: true, ...T(0.24) }); m.lathe([[r + 0.4, 1.8], [r + 1, 1.8], [r + 1, 3], [r - 0.3, 3]], n, { smooth: true, ...T(0.62) }); m.poly(m.ring(n, -d - 1.6, 2.4).reverse(), T(0.4));
  for (const belt of [[[0, -4.6], [r * 0.45, -3.6]], [[r * 0.45, -3.6], [r * 0.8, -1]], [[r * 0.8, -1], [r - 0.3, 3]]]) m.lathe(belt, n, { smooth: true, ...NIGHT });   // зеркало: три пояса, тёмные — в нём ночь
  m.pop();
  { const id = m.id(), z = 0.6, A = (a, q) => [Math.sin(a) * q, y + Math.cos(a) * q, z + 0.8]; for (let k = 0; k < 7; k++) { const a = -1.5 + k * 0.17, b = a + 0.17, w0 = 0.12 + 0.75 * Math.sin(Math.PI * k / 7), w1 = 0.12 + 0.75 * Math.sin(Math.PI * (k + 1) / 7); m.quad(A(a, 5.4 - w0), A(b, 5.4 - w1), A(b, 5.4), A(a, 5.4), { ...BONE, id }); } }   // блик по краю чаши
  for (let k = 0; k < 3; k++) m.box(-3 + k * 2.4, y + r + 0.2, -4.4, -1.8 + k * 2.4, y + r + 2, -1.4, T(0.3));                                   // отдушины
  m.pop();
  mossPad(m, px - 2, pz + 8.6, 3, { g, h: 1.2, seed: 12, tufts: 6 });
  return m;
}
// огонь W в зеркале: язык с ноготь, киноварь и свеча; дрожит, света не даёт
export function liveBeacon(m, tk, g = FLAT) {
  const [px, pz] = BCN.lamp, f = Math.sin(tk * 0.13) * 0.5 + Math.sin(tk * 0.047 + 1) * 0.5, sw = Math.sin(tk * 0.07) * 0.35 + Math.sin(tk * 0.021) * 0.25, H = 3.6 + f * 0.5;
  m.push().move(px, g(px, pz), pz).rotY(BCN.turn).move(0.2, LAMP.y - 2.3, 0.4);
  const tongue = (w, h, z, ink) => { const id = m.id(), o = { ...ink, id }, L = [[0.55, 0.1], [1, 0.32], [0.62, 0.62], [0, 1]]; let a = [-w * 0.3, 0], b = [w * 0.3, 0]; for (const [k, u] of L) { const c = sw * u * u * 1.6, A = [c - w * k * 0.5, h * u], B = [c + w * k * 0.5, h * u]; m.quad([a[0], a[1], z], [b[0], b[1], z], [B[0], B[1], z], [A[0], A[1], z], o); a = A; b = B; } };
  tongue(2.3, H, 0, { ...RED_S, emis: 2 }); tongue(1.2, H * 0.56, 0.12, { ...CANDLE, emis: 2 }); m.pop();
}
export const BEACON_FEET = [[BCN.x, BCN.z, BCN.R + 1], [-14.5, -14, 5.6], [51, -12, 17], [38, -20, 7], [64, -4, 9], [-59, 0, 7]];

// ── СТЕНА ГРАФФИТИ ── стены нет: мох стал ею, а она — почвой. Из бугра торчит один скол бетона, лицом к тропе; выше 15 здесь ничего —
// это прямая от двери к огню. Целая вещь — буква: от последнего слова первая, чёрным по остатку белого слоя, с потёком; дальше — мох
const GRF = { x: -11, z: -4, yaw: -0.2, tilt: 0.62, w: 36, h: 24 };                                        // tilt — плита отклонилась назад, на бугор: лицо видно сверху
const slabPlane = (m, g) => m.push().move(GRF.x, g(GRF.x, GRF.z) - 1.6, GRF.z + 7).rotY(GRF.yaw).rotZ(0.05).rotX(-Math.PI / 2 + GRF.tilt);   // оси плиты: x вправо, y вверх по лицу, z — от лица
// бугор мха: пологий, без кромки; rx, rz — полуоси, H — высота; кустики — по всему бугру
function mossMound(m, x, z, rx, rz, H, seed, g) {
  const q = dice(seed), o = { ...MOSSY, id: m.id() }, N = 14, R = [1, 0.8, 0.52, 0.24].map((r, j) => Array.from({ length: N }, (_, k) => { const a = k / N * TAU, w = r * q(0.9, 1.1), px = x + Math.sin(a) * rx * w, pz = z + Math.cos(a) * rz * w; return [px, g(px, pz) + [-0.4, H * 0.42, H * 0.8, H][j] * (j ? q(0.84, 1.12) : 1), pz]; })), top = [x, g(x, z) + H * 1.04, z];
  for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(R[j][k], R[j][n], R[j + 1][n], R[j + 1][k], o); } for (let k = 0; k < N; k++) m.tri(R[3][k], R[3][(k + 1) % N], top, o);
  for (let k = 0; k < 26; k++) { const a = q(0, TAU), r = Math.sqrt(q(0, 0.9)), px = x + Math.sin(a) * r * rx, pz = z + Math.cos(a) * r * rz, y = g(px, pz) + H * Math.max(0, 1 - r ** 2.2) * 0.96, s = q(0.6, 1.3); m.tri([px - s * 0.6, y - 0.4, pz], [px + s * 0.6, y - 0.4, pz], [px + q(-0.4, 0.4), y + s * 1.7, pz], { ...o, tone: 0.34 }); }
}
export function buildRuinGraffiti(m, g = FLAT) {
  const { w, h } = GRF, face = CONC(-0.08, { id: m.id() }), cut = CUT(-0.02, { id: m.id() });
  mossMound(m, -9, -24, 27, 13, 9.4, 71, g); mossMound(m, 12, -10, 11, 9, 5.4, 72, g); mossMound(m, -33, -9, 8, 10, 4.6, 75, g);
  slabPlane(m, g); prism(m, [[-w / 2, -8], [w / 2 - 3, -8], [w / 2, h * 0.52], [w / 2 - 6, h * 0.6], [w / 2 - 9.5, h - 1.4], [2, h - 3.2], [-4, h], [-w / 2 + 3.4, h - 1.2], [-w / 2 + 0.6, h * 0.5]], -3.4, 0, face, cut); rebar(m, [w / 2 - 4, h * 0.62, -1.7], [0.7, 0.7, 0], [6, -5, 0], 4, 7, 7); m.pop();
  // куски той же плиты в траве и баллон — пустой
  { const o = CONC(-0.1, { id: m.id() }); for (const [x, z, s, r] of [[-33, 7, 5, 0.4], [12, 4, 4.4, 1.9], [-20, 14, 3, 2.7], [4, -20, 6, 0.8]]) { m.push().move(x, g(x, z), z).rotY(r).rotZ(0.14); chunk(m, s, 70 + x, o); m.pop(); } }
  m.push().move(-1.5, g(-1.5, 9) + 0.9, 9).rotY(0.5).rotZ(Math.PI / 2 - 0.05).lathe([[0.95, -2.2], [0.95, 1.9], [0.42, 2.4], [0.42, 3]], 7, { cap: 'ud', smooth: true, ...T(0.3) }).pop();
  mossPad(m, -3, 4.6, 8, { g, h: 1.3, seed: 73, tufts: 9, sz: 0.5 });
  return m;
}
export function wholeGraffiti(m, g = FLAT) {
  slabPlane(m, g);
  // остаток белого слоя — рваным пятном; буква поверх него
  const X = -14.4, Y = 3.4; m.poly([[X - 0.2, Y - 1.6], [X + 6, Y - 2.4], [X + 13.8, Y - 1.2], [X + 15.6, Y + 3.4], [X + 14, Y + 8.6], [X + 15, Y + 13.4], [X + 9, Y + 15.6], [X + 2.6, Y + 14.4], [X + 0.6, Y + 8]].map(([a, b]) => [a, b, 0.14]), T(0.97));
  { const id = m.id(); write(m, (u, v, n) => [X + 1.4 + u, Y + v, 0.28 + n], 'A', { ...PAINT.black, id, dust: id }, { pen: 'spray', h: 13.6, w: 0.14, slant: 0.1, n: 0, seed: 31, drip: 1 }); }   // тот же баллончик, что до огня
  // дальше по плите — мох: на месте остального слова
  { const o = { ...MOSSY, id: m.id() }, r = dice(77); for (const [a, b, s] of [[5.4, 6, 4.4], [9.4, 3, 5], [4.4, 13, 3.4], [10.6, 9.4, 3.4], [-15.6, 17, 2.6]]) { const rim = m.ring(9, 0, 1).map(([u, , v]) => { const k = s * r(0.72, 1.12); return [a + u * k, b + v * k, 0.1]; }), top = [a, b, 1.3]; rim.forEach((p, k) => m.tri(rim[(k + 1) % 9], p, top, o)); for (let k = 0; k < 5; k++) { const u = r(-0.6, 0.6) * s, v = r(-0.6, 0.6) * s; m.tri([a + u - 0.4, b + v, 0.8], [a + u + 0.4, b + v, 0.8], [a + u, b + v + 0.8, 2.2], { ...o, tone: 0.34 }); } } }
  m.pop(); return m;
}
export const GRAFFITI_FEET = [[-21, -5, 9.4], [-9, -6.5, 9.8], [2, -9, 8.4], [-22, -22, 11], [-7, -24, 12.4], [7, -21, 10], [12, -10, 7.4], [-33, -9, 6.6]];

// ── РЖАВЫЙ ТЕРМИНАЛ ── стол подломился, ящик съехал в песок и лежит на боку; там, где стоял Sol, — ветка, та, что сгорела. Целая вещь:
// экран. Курсор лёг вместе с ним и мигает — ничьего ответа не ждёт; кабель питания смотан кольцом, пломба цела
const TRM = { x: 19, z: -8, yaw: -0.36, roll: -0.17, sink: 5, w: 25.5, h: 30, d: 12 };                     // прежний ящик, повёрнутый на четверть: крышка — слева, ножки — справа
const boxPlace = (m, g) => m.push().move(TRM.x, g(TRM.x, TRM.z) - TRM.sink, TRM.z).rotY(TRM.yaw).rotZ(TRM.roll).rotX(-0.07);
export function buildRuinTerminal(m, g = FLAT) {
  const wood = T(0.24, { id: m.id() }), leg = T(0.18, { id: m.id() }), rust = T(0.25, { id: m.id() }), cut = CUT(-0.2, { id: m.id() });
  // стол: левые ножки держат, правые подломились
  m.push().move(-33, g(-33, -16) + 15.8, -16).rotZ(-0.36).rotX(0.04); m.box(0, 0, -8, 45, 3.4, 8, wood); m.box(2, -4.6, -6.4, 43, 0, -5.4, leg); m.box(2, -4.6, 5.4, 43, 0, 6.4, leg); m.pop();
  for (const z of [-22, -10.4]) m.push().move(-31.4, g(-31.4, z), z).rotZ(-0.05).box(-0.8, -4, -0.8, 0.8, 16, 0.8, leg).pop(); m.push().move(-4, g(-4, -3.6) + 0.9, -3.6).rotY(0.24).rotZ(0.05).box(-7, -0.8, -0.8, 7.4, 0.8, 0.8, leg).pop();
  // ящик: пустой кожух на боку; внутри темно
  boxPlace(m, g); { const { w, h, d } = TRM, t = 1.3, lid = T(0.4, { id: m.id() }); m.box(-w / 2, 0, -d, w / 2, h, 0, { ...rust, skip: 'f' }); for (const [a, b, c, e] of [[-w / 2, 0, w / 2, t], [-w / 2, h - t, w / 2, h], [-w / 2, t, -w / 2 + t, h - t], [w / 2 - t, t, w / 2, h - t]]) m.quad([a, b, 0], [c, b, 0], [c, e, 0], [a, e, 0], cut); m.quad([-w / 2 + t, t, -2.4], [w / 2 - t, t, -2.4], [w / 2 - t, h - t, -2.4], [-w / 2 + t, h - t, -2.4], HOLE);
    for (const [x0, y0, x1, y1] of [[-w / 2 + t, t, w / 2 - t, t], [w / 2 - t, t, w / 2 - t, h - t], [w / 2 - t, h - t, -w / 2 + t, h - t], [-w / 2 + t, h - t, -w / 2 + t, t]]) m.quad([x0, y0, 0], [x0, y0, -2.4], [x1, y1, -2.4], [x1, y1, 0], T(0.05));
    m.box(-w / 2 - 1.7, -0.6, -d - 0.6, -w / 2 - 0.05, h + 0.6, 0.6, lid); for (const [y, z] of [[7, -2.6], [26, -2.6], [26, -9.6]]) m.push().move(w / 2, y, z).rotZ(-Math.PI / 2).lathe([[1.5, 0], [1.2, 1.7]], 7, { cap: 'u', smooth: true, ...leg }).pop(); } m.pop();
  // клавиатура — в песке, краем вверх
  m.push().move(-16, g(-16, -1.6) + 0.5, -1.6).rotY(0.16).rotZ(0.13).rotX(0.12); m.box(-9, -2, -2.8, 9, 1.1, 2.8, T(0.27)); { const id = m.id(); for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) if (hh(k, r, 81) > 0.24) m.box(-8.2 + k * 2.05, 1.1, -2.2 + r * 1.55, -6.7 + k * 2.05, 1.6, -1.1 + r * 1.55, T(0.5, { id })); } m.pop();
  // сгоревшая ветка и пепел под ней — где стоял Sol
  { const em = T(0.1, { id: m.id() }), Y = (x, z, y) => [x, g(x, z) + y, z]; m.tube([Y(-54, -13, 0.8), Y(-48, -11.6, 1.6), Y(-41, -11, 0.9), Y(-36, -9.4, 1.2)], u => 0.95 - 0.5 * u, 5, { ...em, cap: true }); m.tube([Y(-48, -11.6, 1.6), Y(-46.6, -9, 3.6), Y(-46, -7.4, 6.2)], 0.42, 3, em); m.tube([Y(-43, -11.2, 1.1), Y(-41.4, -13.6, 3.4), Y(-39.6, -14.4, 6.6)], 0.42, 3, em); m.tube([Y(-51.4, -12.4, 1.2), Y(-52.4, -9.8, 3.4)], 0.36, 3, em);
    const id = m.id(); for (const [x, z] of [[-52, -8.6], [-47, -14.6], [-44.6, -7.6], [-40, -8.2], [-49.6, -9]]) m.box(x, g(x, z), z, x + 1.2, g(x, z) + 0.4, z + 1, T(0.55, { id })); }
  drift(m, 20, -2.6, 34, 6, 2, { yaw: -0.36, g, seed: 82 }); drift(m, -8, -22.6, 40, 7, 3, { yaw: Math.PI, g, seed: 83 }); mossPad(m, 36, -11, 5, { g, h: 1.8, seed: 84, tufts: 7 });
  return m;
}
// экран: рамка, стекло, лампочка питания; кабель кольцом с пломбой
const SCR = { x0: -7.8, x1: 9.2, y0: 3.5, y1: 24.5 };
export function wholeTerminal(m, g = FLAT) {
  boxPlace(m, g); const { w, h } = TRM, { x0, x1, y0, y1 } = SCR, z = 0.2, F = T(0.27);
  m.box(-w / 2 + 0.3, 0.3, z, x0, h - 0.3, z + 1.5, F); m.box(x1, 0.3, z, w / 2 - 0.3, h - 0.3, z + 1.5, F); m.box(x0, 0.3, z, x1, y0, z + 1.5, F); m.box(x0, y1, z, x1, h - 0.3, z + 1.5, F);
  { const e = 1.5, zi = z + 0.5, zo = z + 1.3, o = { ...NIGHT, tone: 0.02, id: m.id() }; m.quad([x0 + e, y0 + e, zo], [x1 - e, y0 + e, zo], [x1 - e, y1 - e, zo], [x0 + e, y1 - e, zo], o); for (const [a, b, c, d] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]]) { const s = v => (v === x0 ? x0 + e : x1 - e), t = v => (v === y0 ? y0 + e : y1 - e); m.quad([a, b, zi], [c, d, zi], [s(c), t(d), zo], [s(a), t(b), zo], T(0.12)); } }
  m.box(-w / 2 + 1.4, h - 3.9, z + 1.5, -w / 2 + 3, h - 1.8, z + 2, T(0.75)); for (let k = 0; k < 3; k++) m.box(-w / 2 + 1.2, 5 + k * 1.6, z + 1.5, -w / 2 + 2.8, 5.8 + k * 1.6, z + 1.8, T(0.12));
  m.pop();
  // кабель: три витка, перевязан, вилка наружу; на перевязи — свинцовая пломба
  const X = 9.6, Z = -1.8, Y = g(X, Z) + 0.7, id = m.id(), cab = T(0.3, { id });
  m.push().move(X, Y, Z).rotX(0.14).rotZ(0.1); for (let k = 0; k < 3; k++) m.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU + k * 0.5; return [Math.sin(a) * (4.5 - k * 0.2), k * 0.78, Math.cos(a) * (4.2 + k * 0.16)]; }), 0.46, 4, T(0.3));
  m.tube([[4.2, 1.8, 1.4], [6.2, 1.2, 3], [7.6, 0.2, 2.2]], 0.46, 4, cab); m.push().move(8, 0.1, 1.9).rotY(-0.5); m.box(-0.4, -0.7, -1.1, 1.8, 0.9, 1.1, T(0.24)); for (const s of [-1, 1]) m.box(1.8, -0.1, s * 0.55 - 0.18, 3.2, 0.3, s * 0.55 + 0.18, T(0.7)); m.pop();
  m.box(-5.3, -0.5, -0.7, -3.5, 2.6, 0.7, T(0.5)); m.tube([[-5.2, 1.6, 0.4], [-6, 1.4, 1.6], [-6.2, 0.9, 2.6]], 0.16, 3, T(0.7)); m.push().move(-6.3, 0.8, 3.2).rotX(Math.PI / 2 - 0.5).lathe([[1.25, -0.24], [1.25, 0.24]], 9, { cap: 'ud', ...T(0.72) }).pop(); m.pop();
  boxPlace(m, g); mossPad(m, 6.4, -5, 4.4, { y: TRM.h, h: 1.2, seed: 85, tufts: 7, sz: 0.8 }); m.pop();
  return m;
}
export function liveTerminalWhole(m, tk, g = FLAT) {
  if (!termCursor(tk)) return; const { x0, y0 } = SCR, z = 1.62, ink = { tone: 1, code: C.BONE, emis: 0, id: m.id() };
  boxPlace(m, g); m.quad([x0 + 3.4, y0 + 6.4, z], [x0 + 7, y0 + 6.4, z], [x0 + 7, y0 + 8.8, z], [x0 + 3.4, y0 + 8.8, z], ink); m.pop();   // знак лёг набок вместе со строкой
}
export const TERMINAL_FEET = [[-34, 10, -24.6, -7.6], [TRM.x, TRM.z - 4, 13.4]];

// ── ПОГАСШИЙ ФОНАРЬ ── у костра: на месте столба — бугорок песка и битое стекло. Целая вещь: сам фонарь, ушедший в песок по пояс, — стекло,
// что было выше головы, теперь на уровне глаз. Протёрты два стекла, одно против другого, на прямой к костру: с северо-запада огонь W стоит ровно
// на холодном фитиле. Сам фонарь света не даёт
export function buildRuinLantern(m, g = FLAT) {
  const q = dice(91), id = m.id(); drift(m, 0.6, 4.4, 17, 9, 2.4, { yaw: 0.2, g, tone: 0.45, seed: 92 }); drift(m, -0.4, -3.6, 15, 7, 2.2, { yaw: Math.PI + 0.3, g, tone: 0.45, seed: 93 });
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + 0.5, r = 5 + 0.9 * k, x = Math.sin(a) * r, z = Math.cos(a) * r, y = g(x, z) + 0.35 + (r < 9 ? 0.5 : 0), s = q(0.9, 2), b = q(0, TAU), P = (u, l) => [x + Math.sin(b + u) * l, y + q(0, 0.5), z + Math.cos(b + u) * l]; m.tri(P(0, s * 1.4), P(2.1, s), P(4.1, s), T(0.66, { id })); }
  return m;
}
const LNT = { x: -2.5, sink: 19.6, lean: 0.03, ph: TAU / 12 };                                            // прежнее место столба, насколько ушёл; ph — грань повёрнута к огню
export function wholeLantern(m, g = FLAT) {
  const I = T(0.24), ph = LNT.ph, Y = y => y - LNT.sink;
  m.push().move(LNT.x, g(LNT.x, 0), 0).rotZ(LNT.lean).rotX(-0.02);
  m.lathe([[1.6, Y(20.2)], [1.6, Y(21.4) + 1.4]], 8, { smooth: true, ...I }); m.tube([[0, -4, 0], [0, Y(34.5), 0]], u => 0.95 - 0.15 * u, 6, I); m.lathe([[1.3, Y(33.4)], [2.4, Y(34.6)]], 6, { ph, ...I });
  const A = m.ring(6, Y(34.7), 2.1, 2.1, ph), B = m.ring(6, Y(42.4), 3.2, 3.2, ph), dust = { tone: 0.36, code: C.GROUND, emis: 0 };
  m.poly(m.ring(6, Y(34.72), 2.05, 2.05, ph), I); m.lathe([[1, Y(34.7)], [1, Y(35.9)], [0.4, Y(36.4)], [0.34, Y(37.6)], [0.5, Y(37.7)], [0.42, Y(38.2)]], 6, { cap: 'u', ...T(0.2) });   // дно и горелка: фитиль холодный
  for (let k = 0; k < 6; k++) {
    const n = (k + 1) % 6, P = (u, v, e = 1) => [0, 1, 2].map(c => ((A[k][c] * (1 - u) + A[n][c] * u) * (1 - v) + (B[k][c] * (1 - u) + B[n][c] * u) * v) * (c === 1 ? 1 : e));
    if (k % 3) { m.quad(A[k], A[n], B[n], B[k], { ...dust, id: m.id() }); continue; }                                                // четыре стекла в пыли
    const id = m.id(), W = [[0, 0.24], [0.16, 0.13], [0.42, 0.06], [0.72, 0.05], [1, 0.12]];                                          // два протёртых: пыль — только там, куда тряпка не дошла
    for (let i = 1; i < W.length; i++) m.quad(P(W[i - 1][0], 0), P(W[i][0], 0), P(W[i][0], W[i][1]), P(W[i - 1][0], W[i - 1][1]), { ...dust, id }); m.tri(P(0, 1), P(0, 0.86), P(0.24, 1), { ...dust, id }); m.tri(P(1, 1), P(0.8, 1), P(1, 0.8), { ...dust, id });
    m.quad(P(0.13, 0.4, 1.01), P(0.19, 0.39, 1.01), P(0.25, 0.8, 1.01), P(0.19, 0.81, 1.01), { ...BONE, id: m.id() });
  }
  for (let k = 0; k < 6; k++) m.tube([A[k], B[k]], 0.24, 3, T(0.5));
  m.lathe([[3.7, Y(42.4)], [1.2, Y(44.6)], [0.5, Y(45)], [0.5, Y(46.2)], [0, Y(46.6)]], 6, { ph, ...I });
  m.tube([[0, Y(33.6), 0], [-2.6, Y(34.4), 1.8], [-3.6, Y(33.2), 2.6]], 0.3, 3, I);                                                // кронштейн — пустой, как был
  m.pop(); mossPad(m, LNT.x - 3, -3, 2.6, { g, h: 1.2, seed: 95, tufts: 6 });
  return m;
}

export const RUIN_NEAR = [
  ['office', buildRuinOffice, 1, [0, 0], OFFICE_FEET, [-64, 62, -68, 12], { view: [170, 5], clears: [[60, 90, -18, 16]],
    whole: { at: [-24, 24, 2], r: 16, size: 17, build: wholeOffice, words: ['Окно №3'], stamp: 'quenched' } }],
  ['library', buildRuinLibrary, 1, [0, 0], LIBRARY_FEET, [-122, 124, -72, 20], { view: [230, 5], clears: [[-104, -40, 20, 88]],
    whole: { at: [RACK.x, 18, RACK.z + 3], r: 14, size: 13, build: wholeLibrary, words: ['На полке 3.14', 'На корешке Архивариус'] } }],
  ['folk_beacon', buildRuinBeacon, 1, [-41, 66], BEACON_FEET, [-74, 10, -46, 16], { view: [190, 5], clears: [[28, 92, -36, 18]],
    whole: { feet: [[BCN.lamp[0], BCN.lamp[1], 9.6]], at: [BCN.lamp[0] + 3, LAMP.y, BCN.lamp[1] + 1], r: 13, size: 12, build: wholeBeacon, live: liveBeacon, words: l => (l.talkLines || [])[1] || '' } }],                                          // смотрителя нет — осталось, что он говорил: теперь это о самом прожекторе
  ['graffiti', buildRuinGraffiti, 1, [0, 0], GRAFFITI_FEET, [-42, 24, -31, 18], { view: [90, 3],
    whole: { at: [GRF.x - 6, 8, GRF.z + 2], r: 13, size: 12, build: wholeGraffiti, words: ['Бетонная стена, покрытая слоями краски'] } }],
  ['terminal', buildRuinTerminal, 1, [0, 0], TERMINAL_FEET, [-58, 40, -30, 8], { view: [80, 2],
    whole: { feet: [[26, 38, -14, -1]], at: [TRM.x, 13, TRM.z], r: 14, size: 13, build: wholeTerminal, live: liveTerminalWhole, words: ['Курсор мигает'] } }],
  ['lantern1', buildRuinLantern, 1, [0, 0], [], [-14, 14, -14, 14], { view: [60, 2],
    whole: { feet: [[LNT.x, 0, 3.6]], at: [LNT.x, 19, 0], r: 8, size: 6, build: wholeLantern, words: ['Фонарь погас'] } }],
];
