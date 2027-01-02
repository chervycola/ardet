// ═══════════════════════════════════════
// ЮГ ОТВЕЧАЕТ ПОГОДЕ — кольца 1 и 2 юга и копии одной тени в кольцах 8 и 9. Правило свода (skythings.js): слова уже обещали — вещь исполняет.
//   1 · ТЕНЬ РУКИ на стене, витрине и экране — одна и та же, не от солнца        5 · ВТОРОЙ ПАНТЕОН — круг из окулюса идёт к порогу
//   2 · ФОНАРЬ, ГОРЯЩИЙ ДНЁМ, — единственный ориентир красного полдня            6 · МИЛЕВОЙ КАМЕНЬ — без тени: «солнце ещё не взошло»
//   3 · ГНОМОН — тень каждый полдень мимо линии; журнал поверки ждёт             7 · НИЛОМЕТР — в полдень солнце на дне; смотритель в дождь закрывает ведомость
//   4 · ПАНТЕОН — бог дождя, нитка из-под двери, лужа с лишней колонной          8 · ОБЖИГАЛЬЩИЦА — уносит сырые под единственный навес
// Мера — единица 7 см, глаз на 21; x — вправо по лицу, y — вверх, z — от лица. Юг смотрит на городок: у повёрнутой вещи свой угол (rotY), земля под ней — lieAt. Новых слов здесь нет; подлинные названы у своей вещи.
// Чистые функции: ни времени, ни случая сами не берут — tk, AIR.t, mem и хеш от номера. Проверки — test/sky_south.mjs.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { T, hh, TAU } from './inks.js';
import { AIR } from './skyair.js';
import { draw, write, PAINT } from './ink.js';
import { setType, typeWidth } from './type.js';
import { grain, play, panOf, backOf } from './oversound.js';
import { ready } from './undersound.js';
import { toWall } from './archadds.js';
import { makeSelf } from './way3_shade.js';                                               // рядом с рукой — тень того, кто пришёл

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
const SHADE = { tone: 0, code: C.SHADE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
const pairs = L => { const out = []; for (let i = 0; i < L.length; i += 2) out.push([L[i] / 20, L[i + 1] / 20]); return out; };
// след повёрнутой вещи: точки её осей → упоры в осях карты
const turned = (a, P) => P.map(([x, z, r]) => [+(x * Math.cos(a) + z * Math.sin(a)).toFixed(1), +(-x * Math.sin(a) + z * Math.cos(a)).toFixed(1), r]);

// ── многоугольники ── cut — часть выпуклого, где a·x + b·y ≤ c; meet — общее двух выпуклых (второй — против часовой); ears — невыпуклый на тройки
const cut = (P, a, b, c) => { const out = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 0) out.push(p); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
export const meet = (P, Q) => { let R = P; for (let i = 0; i < Q.length && R.length > 2; i++) { const [x, y] = Q[i], [X, Y] = Q[(i + 1) % Q.length], a = Y - y, b = x - X; R = cut(R, a, b, a * x + b * y); } return R.length > 2 ? R : []; };
export function ears(P) {
  const L = P.map((_, i) => i), out = [], X = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
  for (let guard = 0; L.length > 3 && guard < 2000; guard++) { const n = L.length, i = L.findIndex((b, k) => { const a = L[(k + n - 1) % n], c = L[(k + 1) % n]; return X(a, b, c) > 1e-9 && !L.some(q => q !== a && q !== b && q !== c && X(a, b, q) >= 0 && X(b, c, q) >= 0 && X(c, a, q) >= 0); }); if (i < 0) break; out.push([P[L[(i + n - 1) % n]], P[L[i]], P[L[(i + 1) % n]]]); L.splice(i, 1); }
  out.push(L.map(i => P[i])); return out;
}
export const areaOf = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

// ═══ 1 · ТЕНЬ РУКИ ═══
// Платон, «Государство», VII: люди в пещере видят на стене одни тени и считают их вещами. Тень здесь одна на три эпохи, и поверхность под ней одна: кладка первого кольца стоит и за витриной,
// и за экраном — те же камни, те же швы, только камней к краю меньше. Узнают её по изъяну: безымянный палец короче — в пещере Гаргас таких отпечатков больше сотни, почему — не знает никто.
// Каждое время обводит её по-своему (начало рисунка, по Плинию, XXXV, 151, — обведённая тень): углём по камню; неоном — и неон дорисовал палец, которого нет; бегущим пунктиром выделения.
//   Тень — C.SHADE: солнце её не двигает, дождь не смывает, в красный полдень, когда теней нет ни у кого, она остаётся одна.
// Контур — правая ладонь с запястьем, двадцатые доли единицы; ноль — середина ладони. NEAR — черта вокруг неё, FULL — та же черта, где палец цел
export const HAND = pairs([-30, -520, 127, -520, 128, -519, 101, -378, 97, -348, 88, -316, 69, -228, 67, -200, 97, -106, 111, -35, 117, 57, 121, 79, 162, 163, 203, 231, 205, 239, 202, 249, 195, 255, 185, 256, 177, 251, 144, 217, 127, 187, 113, 169, 101, 145, 88, 132, 82, 131, 79, 139, 82, 157, 88, 179, 89, 203, 83, 215, 72, 223, 56, 224, 48, 220, 43, 215, 32, 193, 24, 162, 20, 157, 14, 156, 10, 163, 8, 176, 2, 253, 2, 288, 10, 364, 7, 370, 2, 376, -10, 380, -22, 376, -27, 370, -30, 363, -48, 308, -48, 286, -54, 233, -51, 213, -50, 165, -52, 153, -56, 148, -62, 152, -66, 160, -86, 219, -93, 247, -97, 278, -99, 312, -102, 320, -110, 327, -122, 329, -133, 324, -138, 314, -146, 255, -140, 233, -134, 187, -127, 167, -110, 109, -110, 87, -100, 35, -100, 23, -104, 10, -110, 5, -118, 4, -128, 9, -142, 19, -165, 43, -194, 87, -200, 93, -210, 95, -220, 92, -228, 85, -231, 75, -230, 67, -205, -3, -165, -49, -150, -71, -131, -92, -87, -156, -55, -194, -49, -204, -43, -242, -38, -332]);
const NEAR = pairs([147, -519, 115, -344, 89, -228, 88, -210, 101, -156, 115, -110, 129, -37, 133, 21, 141, 75, 182, 161, 220, 223, 224, 237, 222, 251, 215, 264, 203, 273, 189, 275, 177, 273, 167, 268, 115, 213, 109, 215, 90, 235, 74, 242, 56, 243, 28, 236, 23, 243, 21, 259, 28, 368, 17, 388, -2, 398, -14, 399, -26, 396, -36, 389, -44, 380, -67, 314, -72, 283, -76, 288, -79, 314, -84, 326, -92, 338, -102, 345, -118, 349, -134, 346, -146, 337, -155, 324, -165, 253, -153, 183, -131, 113, -129, 71, -132, 55, -138, 53, -148, 58, -182, 103, -202, 113, -218, 113, -235, 106, -245, 93, -250, 77, -248, 63, -222, -11, -144, -106, -75, -206, -67, -222, -62, -248, -57, -330, -50, -520]);
const FULL = pairs([147, -519, 115, -344, 89, -228, 88, -210, 101, -156, 115, -110, 129, -37, 133, 21, 141, 75, 182, 161, 220, 223, 224, 237, 222, 253, 214, 266, 201, 273, 185, 275, 167, 268, 123, 224, 117, 223, 116, 245, 136, 326, 130, 346, 115, 360, 103, 364, 90, 363, 78, 359, 70, 352, 37, 292, 28, 268, 24, 271, 23, 282, 26, 336, 29, 362, 24, 380, 9, 394, -10, 399, -30, 394, -45, 378, -67, 314, -72, 283, -76, 288, -83, 324, -96, 341, -108, 347, -122, 348, -134, 345, -146, 338, -157, 318, -165, 255, -153, 183, -131, 113, -129, 73, -130, 57, -136, 53, -148, 58, -182, 103, -192, 110, -204, 114, -220, 113, -235, 105, -245, 93, -250, 77, -248, 63, -222, -11, -144, -106, -75, -206, -67, -222, -62, -248, -57, -330, -50, -520]);
export const PALM = { K: 0.92, X: 0.4, Y: 24, FACE: 4.4 };                    // мера тени на стене, её место, плоскость лица кладки
const onWall = ([x, y]) => [PALM.X + x * PALM.K, PALM.Y + y * PALM.K];
let HANDS = null; const handBits = () => (HANDS ||= ears(HAND.map(onWall)));

// ── кладка ── многоугольный камень без раствора, как в Дельфах: ряды неровные, швы косые, лицо стёсано вровень. Левый край — бывший косяк двери, правый обвалился. Рисунок швов один на все три
// стены: камень номер k везде тот же и там же. KEEP — до какой высоты кладка стоит через каждые восемь единиц, от косяка: первое кольцо, витрина, экран
const WALL = { X0: -26, X1: 33, Y0: -9, Y1: 52, ROWS: [-4.5, 4.2, 13.6, 22.4, 32.2, 41, 49.4] };
const KEEP = [[60, 60, 60, 60, 60, 60, 38, 22], [60, 60, 60, 60, 60, 60, 30, 12], [60, 60, 30, 24, 28, 22, 14, 6]];
let STONES = null;
export function stones() {
  if (STONES) return STONES; const S = []; WALL.ROWS.forEach((y, r) => { for (let x = WALL.X0 - 3 + 9 * hh(r, 1, 74), q = 0; x < WALL.X1 + 9; q++) { S.push([x, y + (hh(q, r, 72) - 0.5) * 4.4]); x += 8.4 + 8.2 * hh(q, r, 71) ** 1.4; } });
  STONES = S.map(([x, y], k) => { let P = [[WALL.X0, WALL.Y0], [WALL.X1, WALL.Y0], [WALL.X1, WALL.Y1], [WALL.X0, WALL.Y1]]; for (const [u, v] of S) if ((u !== x || v !== y) && Math.hypot(u - x, v - y) < 36) { P = cut(P, u - x, v - y, (u * u + v * v - x * x - y * y) / 2); if (P.length < 3) break; } const n = P.length || 1; return { k, P, c: [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n], at: [x, y] }; }).filter(s => s.P.length > 2 && areaOf(s.P) > 3); return STONES;
}
const nearest = (x, y) => (x < WALL.X0 || x > WALL.X1 || y > WALL.Y1 || y < WALL.Y0 ? null : stones().reduce((a, s) => { const d = (s.at[0] - x) ** 2 + (s.at[1] - y) ** 2; return d < a[0] ? [d, s] : a; }, [1e9, null])[1]);
export const standing = way => stones().filter(s => s.c[1] < KEEP[way][Math.round(cl((s.c[0] - WALL.X0) / 8, 0, 7))]);
// lit(x, y) — свой свет камня: тень видна, потому что вокруг неё светло, а откуда светло — не видно
function masonry(m, g, way, lit) {
  const F = PALM.FACE, L = standing(way), has = new Set(L.map(s => s.k)), low = Math.min(...[-22, 0, 22].flatMap(x => [g(x, 0), g(x, 5)])) - 1;
  for (const s of L) {
    const [cx, cy] = s.c, t = 0.74 + 0.2 * hh(s.k, 3, 73), z = F + 0.16 * hh(s.k, 5, 73), I = s.P.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = 1 - Math.min(0.2, 0.2 / d); return [cx + (x - cx) * k, cy + (y - cy) * k]; }), id = m.id(), e = 0.05 + (lit ? lit(cx, cy) : 0), y0 = y => Math.max(y, low - 3);
    m.poly(I.map(([x, y]) => [x, y0(y), z]), { tone: t, code: 0, emis: e, id });
    m.poly(I.map(([x, y]) => [x, y0(y), -z]).reverse(), T(t * 0.9, { id, emis: 0.04 }));
    for (let i = 0; i < s.P.length; i++) {
      const j = (i + 1) % s.P.length, a = s.P[i], b = s.P[j], p = I[i], q = I[j], ox = b[1] - a[1], oy = a[0] - b[0], l = Math.hypot(ox, oy) || 1, n = nearest((a[0] + b[0]) / 2 + ox / l * 0.4, (a[1] + b[1]) / 2 + oy / l * 0.4), open = !n || !has.has(n.k), zb = z - 0.5, o = open ? { tone: t, code: 0, emis: e, id } : T(0.12, { id });
      m.quad([a[0], a[1], zb], [b[0], b[1], zb], [q[0], q[1], z], [p[0], p[1], z], o); m.quad([b[0], b[1], -zb], [a[0], a[1], -zb], [p[0], p[1], -z], [q[0], q[1], -z], { ...o, emis: 0 });
      if (open) m.quad([a[0], a[1], -zb], [b[0], b[1], -zb], [b[0], b[1], zb], [a[0], a[1], zb], T(t * 0.8, { emis: 0.04 }));                        // скол: здесь соседа уже нет
    }
  }
  // над косяком — перемычка: длинный камень, конец обломан. Дверь была слева; по этому обломку стену узнают издали
  { const id = m.id(), z = F + 0.7, A = [[-15.5, WALL.Y1 - 8], [-15.2, WALL.Y1 + 0.3], [-34.6, WALL.Y1 + 0.3], [-37.2, WALL.Y1 - 2.2], [-36.4, WALL.Y1 - 3.9], [-39.2, WALL.Y1 - 6.2], [-38.6, WALL.Y1 - 8]], e = T(0.86, { emis: 0.05, id }), sg = areaOf(A) > 0 ? A : A.slice().reverse(); m.poly(sg.map(([x, y]) => [x, y, z]), e); m.poly(sg.map(([x, y]) => [x, y, -z]).reverse(), { ...e, emis: 0 }); sg.forEach((p, i) => { const q = sg[(i + 1) % sg.length]; m.quad([p[0], p[1], -z], [q[0], q[1], -z], [q[0], q[1], z], [p[0], p[1], z], T(0.7, { emis: 0.03 })); }); }
  // упавшие лежат у подножия: сколько снято сверху, столько их и было, но большую часть унесли
  stones().filter(s => !has.has(s.k) && s.c[1] > 12 && hh(s.k, 9, 73) < 0.5).forEach((s, i) => { const x = s.c[0] * 0.9 + 6 + (hh(s.k, 6, 73) - 0.5) * 10, zz = (i % 3 ? -1 : 1) * (10 + 7 * hh(s.k, 7, 73)); if (zz > 0 && Math.abs(x) < 17) return; const r = 2.6 + 1.6 * hh(s.k, 8, 73); m.push().move(x, g(x, zz) + r * 0.32, zz).rotY(6 * hh(s.k, 4, 73)).rotX(0.24).rotZ(0.2).box(-r * 1.3, -r * 0.7, -r, r * 1.3, r * 0.6, r, T(0.7 + 0.2 * hh(s.k, 2, 73))).pop(); });
}
// тень на плоскости z: кусками по камням (cells) или целиком внутри рамки box — [x0, y0, x1, y1]
function shadeOn(m, z, { cells = null, box = null, id = m.id() } = {}) {
  const Q = cells ? cells.map(s => s.P) : [[[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]]];
  Q.forEach((q, i) => { const o = { ...SHADE, id: cells ? 1 + cells[i].k * 3 % 249 : id }, x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])); for (const t of handBits()) { if (Math.max(...t.map(p => p[0])) < x0 || Math.min(...t.map(p => p[0])) > x1 || Math.max(...t.map(p => p[1])) < y0 || Math.min(...t.map(p => p[1])) > y1) continue; const R = meet(t, q); if (R.length && areaOf(R) > 1e-4) m.poly(R.map(([x, y]) => [x, y, z]), o); } });
}
const flat = z => (u, v, n) => [u, v, z + n], lieAt = (g, a) => (x, z) => g(x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a));       // земля под точкой повёрнутой вещи

// ── стена, кольцо 1 ── лицом к тому, кто идёт из городка по южной дороге
export const TURN = [Math.PI - 0.42, Math.PI + 0.62, Math.PI + 0.36];
export function buildShadeWall(m, g) {
  m.push().rotY(TURN[0]); masonry(m, lieAt(g, TURN[0]), 0, (x, y) => 0.36 * (1 - smooth(Math.hypot((x - 0.4) / 24, (y - 25) / 29))));
  shadeOn(m, PALM.FACE + 0.2, { cells: standing(0) });
  draw(m, flat(PALM.FACE + 0.18), [NEAR.map(onWall)], { ...PAINT.black, id: m.id() }, { pen: 'chalk', w: 0.34, n: 0.04, seed: 5, grain: 1, crumb: 0.3 });   // обведена углём, и уголь осыпался
  m.pop(); return m;
}

// огонь сменил бы и эту краску на копоть, и в красный полдень на пепелище руки бы не стало. Стена каменная, стоит; её тень ведёт своя модель (main.js o.flow) — от первого дыма и дальше
export function keptShade(m) { m.push().rotY(TURN[0]); shadeOn(m, PALM.FACE + 0.27, { cells: standing(0) }); m.pop(); return m; }

// черта вокруг ладони выше кромки y0: куда идёт рука, туда и линия — от правого края предплечья вокруг пальцев к левому
const above = (P, y0) => { const L = P.map(onWall), out = []; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; if (a[1] >= y0) out.push(a); if ((a[1] < y0) !== (b[1] < y0)) { const t = (y0 - a[1]) / (b[1] - a[1]); out.push([mix(a[0], b[0], t), y0]); } } return out; };

// ── витрина, кольцо 8 ── стеклянный ящик с лампой, повешенный на ту же стену: сквозь него видны те же камни, а тень лежит на стекле — отойди вбок, и она сдвинется с кладки. Неон обвёл ладонь и
// дорисовал палец, которого нет; этот палец и мигает
export const CASE = { X0: -15.4, X1: 16.2, Y0: 7, Y1: 47.5, D: 7.2 };
const FALSE = [18, 29];                                                       // какие точки FULL — дорисованный палец
const neonPath = () => { const L = FULL.map(onWall), y0 = CASE.Y0 + 2.2, i0 = L.findIndex(p => p[1] > y0), one = P => P.filter(p => p[1] > y0); return { a: one(L.slice(i0, FALSE[0] + 1)), f: L.slice(FALSE[0], FALSE[1] + 1), b: one(L.slice(FALSE[1])) }; };
const gas = { tone: 1, code: C.CINNABAR, emis: 2 }, tubeOf = (m, P, z, o) => m.tube(P.map(([x, y]) => [x, y, z]), 0.4, 5, { ...o, id: o.id ?? m.id() });
export function buildShadeCase(m, g, o = {}) {
  const { X0, X1, Y0, Y1, D } = CASE, F = PALM.FACE, Z = F + D, inn = (x, y) => x > X0 && x < X1 && y > Y0 - 3 && y < Y1 + 2; m.push().rotY(TURN[1]);
  masonry(m, lieAt(g, TURN[1]), 1, (x, y) => (inn(x, y) ? 0.42 - 0.12 * smooth(Math.hypot((x - 0.4) / 20, (y - 44) / 40)) : 0));
  // ящик: алюминий, внутри светло; петли и замочек сбоку, проводок по стене — к земле
  const AL = 0.4, IN = { tone: 0.9, code: 0, emis: 0.34 };
  m.box(X0 - 1.3, Y0 - 1.3, F - 0.4, X0, Y1 + 1.3, Z + 0.5, T(AL)); m.box(X1, Y0 - 1.3, F - 0.4, X1 + 1.3, Y1 + 1.3, Z + 0.5, T(AL + 0.06)); m.box(X0, Y1, F - 0.4, X1, Y1 + 1.3, Z + 0.5, T(AL + 0.2)); m.box(X0, Y0 - 1.3, F - 0.4, X1, Y0, Z + 0.5, T(AL));
  m.quad([X0 + 0.04, Y0, F], [X0 + 0.04, Y0, Z], [X0 + 0.04, Y1, Z], [X0 + 0.04, Y1, F], IN); m.quad([X1 - 0.04, Y0, Z], [X1 - 0.04, Y0, F], [X1 - 0.04, Y1, F], [X1 - 0.04, Y1, Z], IN); m.quad([X0, Y0 + 0.04, Z], [X1, Y0 + 0.04, Z], [X1, Y0 + 0.04, F], [X0, Y0 + 0.04, F], IN);
  m.box(X0 + 2.5, Y1 - 1.7, F + 2.6, X1 - 2.5, Y1 - 0.9, F + 3.6, { ...CANDLE, emis: 2, id: m.id() });                        // лампа под верхней кромкой: в красный полдень от витрины остаются она и рука
  m.box(X1 + 1.3, 25.4, Z - 2.2, X1 + 2, 28, Z - 0.4, T(0.16)); m.tube([[X0 - 0.6, Y0 - 1, F + 0.5], [X0 - 1.4, 3.4, F + 0.7], [X0 - 5, -1, F + 0.9]], 0.24, 3, T(0.08));
  shadeOn(m, Z + 0.02, { box: [X0, Y0, X1, Y1] });
  { const id = m.id(), z = Z + 0.05; for (const [x, w] of [[X0 + 3.2, 1.5], [X0 + 5.8, 0.6]]) m.quad([x - 1.6, Y1 - 13, z], [x - 1.6 + w, Y1 - 13, z], [x + 2.6 + w, Y1 - 2.6, z], [x + 2.6, Y1 - 2.6, z], { ...BONE, id }); }          // блик на стекле
  const P = neonPath(); tubeOf(m, P.a, Z + 0.9, gas); tubeOf(m, P.b, Z + 0.9, gas); for (const q of [P.a[0], P.b[P.b.length - 1]]) m.box(q[0] - 0.9, q[1] - 1.2, Z - 0.1, q[0] + 0.9, q[1] + 0.4, Z + 1.5, T(0.08));
  if (!o.live) tubeOf(m, P.f, Z + 0.9, gas);
  m.pop(); return m;
}
// горит ли дорисованный палец: ровно, раз в несколько секунд сбивается дробью, а то и гаснет надолго. calm — горит
export const falseFinger = (tk, calm = false) => { if (calm) return true; const s = tk / 60, n = Math.floor(s / 6.5), u = s - n * 6.5, len = 0.8 + 1.7 * hh(n, 1, 77); return u > len || hh(n, Math.floor(u * 13), 78) > (hh(n, 2, 77) < 0.4 ? 0.86 : 0.45); };
export function liveShadeCase(m, tk, E) { if (Math.hypot(E.x, E.z) > 520) return; m.push().rotY(TURN[1]); const on = falseFinger(tk, E.calm); tubeOf(m, neonPath().f, CASE.D + PALM.FACE + 0.9, on ? { ...gas, id: 246 } : { ...T(0.34), id: 246 }); m.pop(); }

// ── экран, кольцо 9 ── панель на двух стойках перед тем, что от стены осталось. На экране — та же кладка, камень к камню, и стена на нём цела: где настоящей уже нет, показывают её. C.SCREEN красный полдень
// не заливает: экран «поправляет» небо (facts: 9 сентября 2020, Сан-Франциско), и рука на нём та же
export const PANEL = { X0: -16.2, X1: 17, Y0: 6.4, Y1: 48.6, Z: PALM.FACE + 4.2, T: 1.7, EDGE: 0.8 };
export function buildShadeScreen(m, g, o = {}) {
  const { X0, X1, Y0, Y1, Z, T: H, EDGE: e } = PANEL, G = lieAt(g, TURN[2]); m.push().rotY(TURN[2]); masonry(m, G, 2, null);
  m.box(X0, Y0, Z - H, X1, Y1, Z, T(0.1)); m.quad([X0, Y0, Z + 0.02], [X1, Y0, Z + 0.02], [X1, Y1, Z + 0.02], [X0, Y1, Z + 0.02], { ...NIGHT, id: m.id() });
  const x0 = X0 + e, x1 = X1 - e, y0 = Y0 + e + 0.5, y1 = Y1 - e, R = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; m.poly(R.map(([x, y]) => [x, y, Z + 0.04]), { ...SHADE, id: m.id() });
  for (const s of stones()) { const P = meet(s.P, R); if (!P.length) continue; const c = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length]; m.poly(P.map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]) || 1, edge = x <= x0 + 0.01 || x >= x1 - 0.01 || y <= y0 + 0.01 || y >= y1 - 0.01, k = edge ? 1 : 1 - Math.min(0.2, 0.2 / d); return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, Z + 0.06]; }), { tone: 1, code: C.SCREEN, emis: 0, id: 1 + s.k * 3 % 249 }); }
  shadeOn(m, Z + 0.09, { box: [x0, y0, x1, y1] });
  m.box(X1 - 2.6, Y0 + 0.35, Z, X1 - 2, Y0 + 0.8, Z + 0.1, { tone: 1, code: C.CINNABAR, emis: 2, id: m.id() });              // дежурный огонёк
  for (const x of [-9, 9.8]) { const y = G(x, Z - 1); m.box(x - 0.9, y - 3, Z - H - 1.4, x + 0.9, Y0 + 9, Z - H, T(0.26)); m.box(x - 2.4, y - 1, Z - H - 4, x + 2.4, y + 0.7, Z + 2.4, T(0.34)); }
  m.tube([[4, Y0 + 1, Z - H - 0.3], [4.6, 3, Z - H - 1], [9, G(9, -6) + 0.4, -6], [16, G(16, -12) + 0.3, -12]], 0.34, 4, T(0.06));
  if (!o.live) ants(m, 0); m.pop(); return m;
}
// бегущий пунктир: на сколько единиц черты он ушёл
function ants(m, run) {
  const { Y0, Z, EDGE } = PANEL, P = above(NEAR, Y0 + EDGE + 0.9), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = d => { let i = 1; while (i < P.length - 1 && S[i] < d) i++; const t = cl((d - S[i - 1]) / (S[i] - S[i - 1] || 1)); return [mix(P[i - 1][0], P[i][0], t), mix(P[i - 1][1], P[i][1], t)]; }, all = S[S.length - 1], STEP = 2.5, LEN = 1.45, w = 0.21, o = { ...SHADE, id: 245 };
  for (let d = (run % STEP) - STEP; d < all; d += STEP) { const a = Math.max(0, d), b = Math.min(all, d + LEN); if (b - a < 0.15) continue; const p = at(a), q = at(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w, ny = (q[0] - p[0]) / l * w; m.quad([p[0] + nx, p[1] + ny, Z + 0.12], [p[0] - nx, p[1] - ny, Z + 0.12], [q[0] - nx, q[1] - ny, Z + 0.12], [q[0] + nx, q[1] + ny, Z + 0.12], o); }
}
export function liveShadeScreen(m, tk, E) { if (Math.hypot(E.x, E.z) > 320) return; m.push().rotY(TURN[2]); ants(m, E.calm ? 0 : tk / 60 * 2.2); m.pop(); }


// ═══ 2 · ФОНАРЬ, ГОРЯЩИЙ ДНЁМ ═══
// «Фонарь. Горит днём. Бирка: „ищу человека. не нашёл. фонарь оставляю“» — src/content/eggs_transfer.js:83, слова на бирке — оттуда же, дословно (Диоген Лаэртский, VI, 41). На обороте того же места:
// «поиск числится незавершённым; масло отпускать до завершения» — у шеста пустые кувшинчики, один полный. Канон полдня (world_cells.js red-noon): «ориентироваться можно только по тёплым пятнам — фонарь
// Ж4, горящий днём, впервые за игру нужен». Днём пламя — с палец, и света от него не видно. В красный полдень оно встаёт выше и ровнее, а роговые стенки светятся насквозь: от дальней дороги видно
// один этот огонь. Дождь его не гасит (тепло не растрируется), только шипит на крышке
export const LAMP = { PLACE: [-215, -8], A: -3.042, AT: [8.4, 47.2, 0.2], WICK: -13.1, DAY: 4.6, NOON: 11.8, RIM: -7.2, R: 4 };
const one = make => { let M = null; return () => { if (!M) make(M = new Mesh()); return M; }; };
const lampBody = one(m => {
  const br = T(0.3), hi = T(0.52); m.tube([[0, 0.6, 0], [0.12, -0.8, 0], [-0.1, -2, 0]], 0.2, 4, hi); m.tube([[-3.5, -6.2, 0], [-2.7, -3.6, 0], [0, -2.1, 0], [2.7, -3.6, 0], [3.5, -6.2, 0]], 0.24, 4, hi);
  m.lathe([[4.9, -7], [4.6, -6.3], [3.2, -4.9], [1.5, -4.3], [1.35, -3.5], [1.7, -3.4]], 10, { ...br, inks: (k, j) => (j === 1 && k % 2 ? { tone: 0.03 } : j === 0 ? { tone: 0.56 } : {}) }); m.lathe([[1.2, -3.5], [2.9, -5.6]], 10, T(0.05));   // крышка с продухами, верх открыт — туда уходит жар
  m.lathe([[4.2, -7.7], [4.5, -7.4], [4.5, -7]], 10, hi); m.lathe([[4.5, -16.7], [4.8, -16], [4.2, -15.5], [0, -15.4]], 10, br); for (const a of [0.4, 2.5, 4.6]) m.push().move(Math.sin(a) * 3.6, -17.4, Math.cos(a) * 3.6).box(-0.6, 0, -0.6, 0.6, 1, 0.6, hi).pop();
  for (const x of [-1, 1]) m.box(x * 4.1 - 0.35, -15.5, -0.6, x * 4.1 + 0.35, -7.2, 0.6, hi); for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU; m.tube([[Math.sin(a) * LAMP.R, -15.5, Math.cos(a) * LAMP.R], [Math.sin(a) * LAMP.R, -7.5, Math.cos(a) * LAMP.R]], 0.12, 3, T(0.4)); }
  m.lathe([[2.1, -15.4], [2.3, -14.5], [1.2, -13.7], [0.6, -13.5]], 8, T(0.44)); m.box(-0.2, -13.7, -0.2, 0.2, -13, 0.2, T(0.04));
});
const jug = (m, k) => m.lathe([[0.9, 0], [1.5, 0.5], [1.8, 1.9], [1.1, 3.1], [0.45, 3.6], [0.45, 4.5], [0.85, 4.8]], 8, { ...T(k), smooth: true, cap: 'd' });
export function buildDayLamp(m, g, o = {}) {
  m.push().rotY(LAMP.A); const G = lieAt(g, LAMP.A), WD = { ...T(0.24), hatch: 'along', cap: true };
  m.tube([[0.2, G(0, 0) - 4, 0], [-0.7, 13, 0.3], [0.4, 29, -0.2], [0, 41, 0], [0.9, 47.4, 0], [3.6, 50.8, 0.1], [6.6, 50.6, 0.2], [8.2, 48.6, 0.2]], u => 1.5 - 0.8 * u, 7, WD); for (const [y, a] of [[9, 0.8], [21.6, 3.6], [34, 1.7]]) m.push().move(Math.sin(a) * 1.1, y, Math.cos(a) * 1.1).rotX(0.9).lathe([[0.7, -0.5], [0.45, 0.9]], 5, { ...T(0.4), cap: 'u' }).pop();   // шест с сучками, верх гнули сырым
  m.tube([[8.2, 49, 0.2], [8.9, 47.6, 0.2], [8.4, 46.9, 0.2], [7.8, 47.4, 0.2]], 0.24, 4, T(0.46));
  // бирка: дощечка на шнурке, у пояса идущего; три строки одной рукой
  m.push().move(-0.3, 18.6, 1.5).rotZ(0.05).rotX(-0.05); m.tube([[-2.6, 3.4, 0.1], [0, 6.4, -0.9], [2.6, 3.4, 0.1]], 0.14, 3, T(0.5)); m.box(-6.5, -3.9, -0.3, 6.5, 3.9, 0.3, T(0.92)); for (const x of [-2.6, 2.6]) m.box(x - 0.25, 3, 0.28, x + 0.25, 3.5, 0.34, T(0.05));
  { const at = (u, v, n) => [u, v, 0.32 + n], ink = { ...PAINT.black, id: m.id() }; ['ищу человека.', 'не нашёл.', 'фонарь оставляю'].forEach((t, i) => write(m, at, t, ink, { pen: 'finger', h: 1.3, w: 0.15, x: -5.7 + [0, 1.1, 0][i], y: 1.35 - i * 2.05, n: 0.02, seed: 31 + i, slant: 0.12, dance: 0.5, size: 0.06, fit: 11.3 })); }
  m.pop();
  // масло: пустые брошены, полный один
  [[-7, -5, 1.2, 1], [-10.4, -2, 2.6, 1], [-8.4, -9.6, 0.3, 1], [6.4, -8, 4.1, 1], [-12.6, -7.4, 5.2, 1], [-4.6, -1.6, 0, 0]].forEach(([x, z, a, lie], i) => { m.push().move(x, G(x, z) + (lie ? 1.3 : 0), z).rotY(a); if (lie) m.rotX(Math.PI / 2 - 0.12); jug(m, 0.4 + 0.12 * (i % 3)); m.pop(); });
  if (!o.live) { m.move(...LAMP.AT); m.stamp(lampBody()); flameAt(m, 0, LAMP.WICK, 0, LAMP.DAY, 1.2, 0, 0); } m.pop(); return m;
}
// язык пламени: x, y, z — фитиль, h — рост, w — полуширина, lean — куда клонит, tk — шаг
function flameAt(m, x, y, z, h, w, lean, tk, still = 0) { let was = null; const N = 6, J = 7, o = { ...CANDLE, emis: 2, id: 244 }; for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.04, w * (0.62 + 1.7 * u) * (1 - u) ** 0.85 * (1 + (1 - still) * 0.1 * Math.sin(u * 7 - tk * 0.2))), dx = lean * u * u * h + (1 - still) * 0.2 * w * Math.sin(u * 4 - tk * 0.13) * u, R = []; for (let k = 0; k < N; k++) { const a = k / N * TAU; R.push([x + dx + Math.sin(a) * r, y + h * u, z + Math.cos(a) * r]); } if (was) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], R[n], R[k], o); } was = R; } }
// сколько пламени: d — даль (издали огонь не тоньше двух точек кадра), n — полдень
export const lampFlame = (n, d = 0) => { const k = smooth(n); return { h: mix(LAMP.DAY, LAMP.NOON, k), w: mix(1.25, 1.35, k) * (1 + k * cl(d / 420, 0, 2.2)), pane: cl((n - 0.35) / 0.5) }; };
const HISS = [0.3, b => b.hiss(1, 2600, 8800, 0.2, 0, 0.04, 2.6, 240).hit(0.12, [[1900, 1, 0.01]], 0.8)];
export function liveDayLamp(m, tk, E, g, mem) {
  const n = AIR.noon, d = Math.hypot(E.x, E.z), F = lampFlame(n, d), w = E.calm ? 0 : cl(E.wind || 0, 0, 1) * (1 - n), a = 0.018 * Math.sin(tk * 0.021) * (E.calm ? 0 : 1 - n) + w * (0.05 + 0.09 * Math.sin(tk * 0.043)), b = w * 0.07 * Math.sin(tk * 0.037 + 1);
  m.push().rotY(LAMP.A).move(...LAMP.AT); m.push().rotZ(a).rotX(b); m.stamp(lampBody());
  if (F.pane > 0) { const y1 = mix(-15.4, -7.5, F.pane); for (let k = 0; k < 10; k++) { const p = (k + 0.5) / 10 * TAU, q = (k + 1.5) / 10 * TAU, r = LAMP.R - 0.14; m.quad([Math.sin(p) * r, -15.4, Math.cos(p) * r], [Math.sin(q) * r, -15.4, Math.cos(q) * r], [Math.sin(q) * r, y1, Math.cos(q) * r], [Math.sin(p) * r, y1, Math.cos(p) * r], { ...CANDLE, emis: 2, id: 243 }); } } m.pop();
  const y = LAMP.WICK, fx = -Math.sin(a) * y, fz = Math.sin(b) * y; flameAt(m, fx, y, fz, F.h, F.w, w * 0.16 * Math.sin(tk * 0.05), tk, n);
  // дождь на горячей крышке: пар и редкий шип
  if (AIR.rain > 0.15 && d < 260) { const c = (AIR.t || 0) / 1.4; for (let k = 0; k < 3; k++) { const u = (c + k / 3) % 1, i = Math.floor(c + k / 3), p = hh(i, k, 81) * TAU, r = 1.6 + 2 * hh(i, k, 82), x = Math.sin(p) * r, z = Math.cos(p) * r, y0 = -5.6 + u * 6.5, q = 0.35 + 0.9 * u, o = { tone: 0.5, code: C.GROUND, emis: 0.42 * (1 - u) * cl(AIR.rain * 2), id: 242 }; m.quad([x - q, y0, z], [x + q, y0 + 0.3, z], [x + q * 0.7, y0 + 1.6 + u, z], [x - q * 0.8, y0 + 1.2 + u, z], o); m.quad([x, y0, z - q], [x, y0 + 0.3, z + q], [x, y0 + 1.6 + u, z + q * 0.7], [x, y0 + 1.2 + u, z - q * 0.8], o); }
    const i = Math.floor(c * 1.3); if (mem.hiss !== i) { if (mem.hiss !== undefined && d < 130 && hh(i, 5, 83) < 0.35 + 0.5 * AIR.rain && ready()) play(grain('lamphiss', HISS, 5), { lv: 0.034 * (1 - d / 130) ** 1.4, rate: 0.85 + 0.4 * hh(i, 6, 83), pan: panOf(-E.x, -E.z, E.yaw || 0), back: backOf(-E.x, -E.z, E.yaw || 0) }); mem.hiss = i; } }
  m.pop();
}

// ═══ 3 · ГНОМОН ═══
// «Опись имущества: гномон. Обелиск, камень привозной, один. Принят на учёт как часы. Ход верен в ясную погоду» — eggs_transfer.js:136; оборот — «На цоколе, мельче: „ТРОФЕЙ. РАБОТАЕТ СТРЕЛКОЙ“».
// Обелиск Августа на Марсовом поле, 10 год до н. э.: полуденную тень ловила бронзовая линия в мостовой, а чтобы острие не расплывалось, математик поставил наверх шар — мысль, говорят, взята с тени человеческой
// головы (Плиний, XXXVI, 72). Дальше у него же (73): «haec observatio XXX iam fere annis non congruit» — «эти наблюдения уже лет тридцать не сходятся»: то ли солнце сбилось, то ли сдвинулась земля, то ли город
// тряхнуло. Здесь видно, что тряхнуло: плиты к северу от трещины уехали вместе с линией. Тень — из карты теней, настоящая: в полдень шар ложится мимо, между ним и бронзой всегда одна и та же ладонь.
// На дощечке — журнал поверки: слова утверждены (world_folk.js:73, CONTENT_POOL.md «Точка под гномоном»). Ждали полудня без теней. Он приходит — тени нет, и сличать не с чем: часы наконец не врут
export const GNO = { AT: [211, 104], BALL: 164, R: 5.1, SQ: [-42, 42, -50, 22], CRACK: -14.4, MISS: 7.1, W: 0.95, END: -47, STEP: 6 };
const crackZ = x => GNO.CRACK + 1.7 * (hh(Math.round(x / GNO.STEP), 3, 91) - 0.5) + (Math.round(x / GNO.STEP) % 2 ? 0.7 : -0.7);
// верх площади — по самой высокой земле под ней; считается раз на место
const TOPS = new WeakMap(), topOf = g => { if (TOPS.has(g)) return TOPS.get(g); let t = -1e9; const [a, b, c, d] = GNO.SQ; for (let x = a; x <= b; x += 12) for (let z = c; z <= d; z += 12) t = Math.max(t, g(x, z)); TOPS.set(g, t + 0.5); return t + 0.5; };
export const gnoFloor = (x, z, g) => { const [a, b, c, d] = GNO.SQ, y = topOf(g); if (x > a && x < b && z > c && z < d) return y + (z < GNO.CRACK ? 0.35 : 0); return x > a - 5 && x < b + 5 && z > c - 5 && z < d + 5 ? y - 2.6 : undefined; };
const SAY = 'поверка возможна только в полдень без теней. ждём', NOW = 'тени нет. время на месте', HALF = ['поверка возможна только', 'в полдень без теней. ждём'];
export const GNO_WORDS = { LATIN: ['HAEC', 'OBSERVATIO', 'XXX IAM FERE', 'ANNIS NON', 'CONGRVIT'], BACK: 'ТРОФЕЙ. РАБОТАЕТ СТРЕЛКОЙ', SAY, NOW };
const LOG = { AT: [21.5, -33], A: Math.PI + 0.3, W: 18.6, H: 23, Y: 8.4 };
const onLog = (m, y) => m.push().move(LOG.AT[0], y, LOG.AT[1]).rotY(LOG.A).move(0, LOG.Y, 0.9);
export function buildGnomon(m, g, o = {}) {
  const [xa, xb, za, zb] = GNO.SQ, y = topOf(g), low = Math.min(...[xa - 6, 0, xb + 6].flatMap(x => [za - 6, 0, zb + 6].map(z => g(x, z)))) - 2, M = GNO.MISS;
  // ступень вокруг и сама площадь: юг стоит, север уехал на ладонь и приподнялся
  m.box(xa - 5, low, za - 5, xb + 5, y - 2.6, zb + 5, T(0.72)); m.box(xa, low, GNO.CRACK - 1, xb, y - 0.02, zb, { ...T(0.66), skip: 'u' }); m.box(xa + M, low, za, xb + M, y + 0.33, GNO.CRACK - 0.4, { ...T(0.6), skip: 'u' });
  const slab = (P, h, k) => m.poly(P.map(([x, z]) => [x, y + h, z]), { tone: 0.84 + 0.14 * hh(k, 1, 92), code: C.GROUND, emis: 0 }), N = 7, wx = (xb - xa) / N, edge = (x0, x1, back) => { const L = []; for (let x = x0; x < x1 - 0.1; x += GNO.STEP) L.push([x, crackZ(x)]); L.push([x1, crackZ(x1)]); return back ? L.reverse() : L; };
  const south = [zb, 11, -1], north = [-27, -38.5, za]; let k = 0;
  for (let i = 0; i < N; i++) { const x0 = xa + i * wx, x1 = x0 + wx; for (let r = 0; r < 2; r++) slab([[x0, south[r]], [x1, south[r]], [x1, south[r + 1]], [x0, south[r + 1]]], 0, k++); slab([[x0, south[2]], [x1, south[2]], ...edge(x0, x1, true)], 0, k++);
    slab([...edge(x0, x1, false), [x1, north[0]], [x0, north[0]]].map(([x, z]) => [x + M, z]), 0.35, k++); for (let r = 0; r < 2; r++) slab([[x0, north[r]], [x1, north[r]], [x1, north[r + 1]], [x0, north[r + 1]]].map(([x, z]) => [x + M, z]), 0.35, k++); }
  { const id = m.id(), L = edge(xa, xb, false); for (let i = 0; i < L.length - 1; i++) { const [a, z0] = L[i], [b, z1] = L[i + 1], w = 0.22 + 0.3 * hh(i, 4, 93), v = 0.22 + 0.3 * hh(i + 1, 4, 93); m.quad([a, y + 0.37, z0 + w], [b, y + 0.37, z1 + v], [b, y + 0.37, z1 - v], [a, y + 0.37, z0 - w], { ...NIGHT, id }); } }
  // бронза в мостовой: от цоколя до трещины — кусок по оси, дальше — всё остальное, в стороне. Деления: каждое пятое длиннее
  const br = (x0, z0, x1, z1, h, id) => m.quad([x0, y + h, z1], [x1, y + h, z1], [x1, y + h, z0], [x0, y + h, z0], T(0.13, { id })), bid = m.id(), W = GNO.W;
  br(-W, crackZ(0) + 0.4, W, -10.6, 0.05, bid); br(M - W, GNO.END, M + W, crackZ(0) - 0.4, 0.4, bid);
  for (let i = 0, z = -17.2; z > GNO.END + 1; z -= 2.9, i++) { const l = i % 5 === 2 ? 5.4 : 2.7; br(M - l, z - 0.3, M + l, z + 0.3, 0.41, bid); }
  // цоколь: две ступени, тело, четыре бронзовые шишки, на них — чужой гранит
  m.box(-10.6, y, -10.6, 10.6, y + 1.6, 10.6, T(0.82)); m.box(-9.6, y + 1.6, -9.6, 9.6, y + 3, 9.6, T(0.9)); m.box(-8.6, y + 3, -8.6, 8.6, y + 20, 8.6, T(0.88)); m.box(-9.3, y + 20, -9.3, 9.3, y + 21.6, 9.3, T(0.94));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * 4.4, y + 21.6, sz * 4.4).lathe([[1.5, 0], [1.7, 0.8], [1.1, 1.7]], 6, T(0.2)).pop();
  const y0 = y + 23, gr = T(0.36), r0 = 5.8, r1 = 3.4, h1 = 146, h2 = 153.6; m.taper(-r0, -r0, r0, r0, y0, -r1, -r1, r1, r1, y + h1, gr); m.taper(-r1, -r1, r1, r1, y + h1, -0.2, -0.2, 0.2, 0.2, y + h2, T(0.6));
  // по граням — глубокая рамка и обколотый угол: камень везли и роняли
  for (let q = 0; q < 4; q++) { m.push().rotY(q * Math.PI / 2); const id = m.id(), at = (h, u) => { const t = (h - y0) / (y + h1 - y0), r = mix(r0, r1, t); return [u * r, h, r + 0.04]; }; for (const u of [-0.72, 0.72]) for (let j = 0; j < 5; j++) { const a = mix(y0 + 5, y + h1 - 7, j / 5), b = mix(y0 + 5, y + h1 - 7, (j + 1) / 5); m.quad(at(a, u - 0.05), at(a, u + 0.05), at(b, u + 0.05), at(b, u - 0.05), T(0.1, { id })); } m.pop(); }
  m.tube([[0, y + h2 - 1, 0], [0, y + GNO.BALL - GNO.R + 0.4, 0]], 0.46, 5, T(0.2)); m.push().move(0, y + GNO.BALL, 0).lathe([[0, -GNO.R], [GNO.R * 0.52, -GNO.R * 0.86], [GNO.R * 0.88, -GNO.R * 0.48], [GNO.R, 0], [GNO.R * 0.88, GNO.R * 0.48], [GNO.R * 0.52, GNO.R * 0.86], [0, GNO.R]], 12, { ...T(0.7), smooth: true, hatch: 'ring' }).pop();
  // на цоколе: с севера, к линии, — слова Плиния; с юга, мельче, — опись
  { const N0 = (u, v, n) => [-u, y + v, -8.6 - n], CUT = { ...T(0.04), id: m.id() }, lit = { ...T(1), id: m.id() }; GNO_WORDS.LATIN.forEach((t, i) => setType(m, N0, t, CUT, { face: 'roman', h: 1.75, x: 0, y: 16.9 - i * 3.05, align: 'c', sx: 0.82, track: 0.03, n: 0.03, way: 'cut', lit, edge: 0.13 })); }
  { const S0 = (u, v, n) => [u, y + v, 8.6 + n]; m.box(-7.4, y + 10.4, 8.5, 7.4, y + 13.4, 8.8, T(0.16)); setType(m, S0, GNO_WORDS.BACK, { ...T(0.95), id: m.id() }, { face: 'poster', h: 1.2, x: -6.7, y: 11.3, fit: 13.4, n: 0.26 }); }
  // столбик с журналом поверки: пять записей, пять рук, одно и то же
  { const [x, z] = LOG.AT; m.push().move(x, y, z).rotY(LOG.A); m.box(-0.9, 0, -0.9, 0.9, LOG.Y + 2, 0.7, T(0.22)); m.box(-0.8, LOG.Y - 3, 0.2, 0.8, LOG.Y + LOG.H - 2, 0.9, T(0.2)); m.pop(); onLog(m, y); const w = LOG.W / 2;
    for (let i = 0; i < 5; i++) m.box(-w + 0.1 * (i % 2), i * LOG.H / 5 + 0.08, 0, w - 0.14 * hh(i, 1, 94), (i + 1) * LOG.H / 5, 0.7, T(0.84 + 0.05 * (i % 2))); for (const [u, v] of [[-8.4, 5.2], [8.5, 5], [-8.5, 22], [8.4, 22.2]]) m.box(u - 0.3, v - 0.3, 0.7, u + 0.3, v + 0.3, 0.86, T(0.08));
    const at = (u, v, n) => [u, v, 0.72 + n], ink = (q, k) => ({ ...q, id: m.id() }), X = -w + 1, F = LOG.W - 1.9;
    // старшие выцвели: чернила держатся века, но не все
    const FADED = t => ({ tone: t, code: 0, emis: 0 }), H = [[FADED(0.5), { pen: 'scratch', h: 0.98, w: 0.16, slant: 0, over: 0.3 }], [FADED(0.3), { pen: 'nib', h: 1.02, w: 0.2, slant: 0.3, dance: 0.2 }], [PAINT.soot, { pen: 'chalk', h: 1.0, w: 0.2, slant: -0.05, dance: 0.8, size: 0.12, grain: 2, crumb: 0.12 }], [PAINT.black, { pen: 'finger', h: 0.92, w: 0.13, slant: 0.18, dance: 0.4 }]];
    let v = LOG.H - 2.4; H.forEach(([p0, q], i) => { const K = ink(p0, i); HALF.forEach((t, r) => { write(m, at, t, K, { ...q, x: X + [0, 0.5, 0.2, 0.7][i] + r * 0.4, y: v, n: 0.03, seed: 40 + i * 7 + r, fit: F - 1.2 }); v -= 1.5; }); v -= 0.62; });
    { const K = ink(PAINT.black, 9), q = { face: 'pencil', h: 1.16, x: X + 0.4, n: 0.03 }, [a, b] = HALF[1].split('.'); setType(m, at, HALF[0], K, { ...q, y: v }); setType(m, at, a, K, { ...q, y: v - 1.6 }); const x = X + 0.4 + typeWidth(a, 'pencil', 1.16); m.quad(at(x + 0.12, v - 1.6, 0.03), at(x + 0.4, v - 1.6, 0.03), at(x + 0.4, v - 1.3, 0.03), at(x + 0.12, v - 1.3, 0.03), K); setType(m, at, b.trim(), K, { ...q, x: x + 1, y: v - 1.6 }); }   // у карандаша точки нет — ставим сами
    if (seenNoon()) m.stamp(freshLine(), { keep: true });                                        // полдень уже был — запись в доске, и огонь её коптит вместе с доской
    m.pop(); }
  return m;
}
// «в журнале появляется свежая запись другим тоном» — CONTENT_POOL.md:420: киноварью, как в календарях писали дни, которых ждут
const seenNoon = () => !!(AIR.acts && AIR.acts.length);
const freshLine = one(m => { const at = (u, v, n) => [u, v, 0.72 + n]; write(m, at, NOW, { tone: 1, code: C.CINNABAR, emis: 0, id: 241 }, { pen: 'nib', h: 1.18, w: 0.19, slant: 0.22, dance: 0.05, x: -LOG.W / 2 + 1.2, y: 1.05, n: 0.04, seed: 77, fit: LOG.W - 2.6 }); });
export function liveGnomon(m, tk, E, g) {
  const y = topOf(g), d = Math.hypot(E.x, E.z);
  if (seenNoon() && d < 260) { onLog(m, y).move(0, 0, 0.02); m.stamp(freshLine(), { keep: true }); m.pop(); }                                  // дописана сразу, как солнце опомнилось
  // мокрая бронза блестит осколками: шагнул — блестит уже в другом месте; показывать ей нечего
  const wet = smooth((AIR.wet - 0.1) / 0.5) * (1 - AIR.noon); if (wet > 0.02 && d < 420) { const o = { ...BONE, id: 240 }, k0 = Math.floor((AIR.t || 0) * 2.5), go = Math.floor((E.x * 0.7 + E.z) / 7), x = GNO.MISS; for (let i = 0, z = -16.2; z > GNO.END; z -= 1.3, i++) { const s = hh(i, go, 95) + (AIR.rain > 0.05 && !E.calm ? 0.3 * (hh(i, k0, 96) - 0.5) : 0); if (s > 0.62 * wet) continue; const w = 0.24 + 0.4 * hh(i, 2, 95), u = (hh(i, 3, 95) - 0.5) * 0.6; m.quad([x + u - w, y + 0.44, z + 0.62], [x + u + w, y + 0.44, z + 0.62], [x + u + w, y + 0.44, z - 0.62], [x + u - w, y + 0.44, z - 0.62], o); } }
}

// ═══ 4 · ПАНТЕОН: БОГ ДОЖДЯ, НИТКА ВОДЫ И ЛУЖА ═══
// «В куполе отверстие, не застеклено: дождь входит, в полу для него сток» — src/content/arch_looks.js:120. Дверь закрыта, и видно только последнее: из-под бронзы тянется нитка воды и уходит в плиту с дырами.
// Водосток под восточным карнизом — бородатый крылатый старик с колонны Марка Аврелия, сцена XVI: в 172 или 174 году ливень спас легион, запертый без воды, и чудо приписали себе все — египетский маг, Меркурий,
// Юпитер, христиане. На рельефе вода идёт у него из бороды и с обеих рук; солдаты ловили её щитами и шлемами (Дион Кассий). В сухую погоду это камень с потёками, внизу — сухой щит и два шлема.
// Меры — стены (archadds.js): x вправо по лицу, y от земли, z от лица; место — скошенная стена ротонды под полкой карниза, лицом к дороге
export const GOD = { X: -129.8, Y: 75, Z: -44.9, A: -1.181, FOOT: 2.7, BEARD: -16.4, HAND: [22.8, -9.4] };
const godStone = one(m => {
  const S = 0.72, st = (t, o) => ({ ...T(t), emis: 0.17, ...o }), leaf = (P, w, t, z = 0) => m.leaf(P, u => w * Math.sin(Math.PI * cl(0.16 + 0.84 * u, 0, 1)) ** 0.6 * (1 - 0.55 * u), [-(P[P.length - 1][1] - P[0][1]), P[P.length - 1][0] - P[0][0], 0], [0, 0, 1], { ...st(t), fold: 0.35, fine: 3, hatch: 'along' });
  for (const s of [-1, 1]) {
    for (let i = 8; i >= 0; i--) { const a = (0.72 - i * 0.185), L = 23 - Math.abs(i - 2.5) * 1.5, x0 = s * (4 + i * 1.5), y0 = 4.6 - i * 0.5; leaf([[x0, y0, 1.2], [x0 + s * Math.cos(a) * L * 0.5, y0 + Math.sin(a) * L * 0.5 + 0.9, 2.1 - i * 0.05], [x0 + s * Math.cos(a) * L, y0 + Math.sin(a) * L - 1.3, 1]], 1.9, S - 0.05 * (i % 2)); }
    for (let i = 6; i >= 0; i--) { const a = 0.66 - i * 0.2, L = 11 - i * 0.5, x0 = s * (3.4 + i * 1.5), y0 = 4.2 - i * 0.55; leaf([[x0, y0, 2.4], [x0 + s * Math.cos(a) * L * 0.5, y0 + Math.sin(a) * L * 0.5 + 0.5, 3], [x0 + s * Math.cos(a) * L, y0 + Math.sin(a) * L - 0.7, 2.1]], 1.5, S + 0.12); }
    m.sweep([[s * 3.4, -3.4, 2.6], [s * 9.4, -5.6, 4.3], [s * 16, -4.9, 5], [s * GOD.HAND[0], -6.4, 5.4]], u => 1.95 - 0.85 * u, 7, { ...st(0.8), fine: 3, hatch: 'ring', cap: 'b' });
    // плащ с руки: тяжёлая складка от плеча к локтю, край ровный, а не когти
    { const n = 9, R = []; for (let j = 0; j <= 3; j++) R.push(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), x = s * mix(1, 17.6, s > 0 ? u : 1 - u), v = j / 3, w = s > 0 ? u : 1 - u; return [x, -5 - v * (8.4 - 5.4 * w) - 0.25 * Math.sin(w * 19), 4.1 - 1.2 * v + 0.55 * Math.cos(w * 19 + v)]; })); m.loft(R.reverse(), { ...st(S - 0.02), open: true, hatch: 'along' }); }
    for (let i = 0; i < 4; i++) { const x = s * (21.4 + i * 0.95); m.sweep([[x, -6.4, 5.6], [x + s * 0.3, -8.2, 6], [x + s * 0.2, -9.9 + Math.abs(i - 1.4) * 0.5, 5.7]], u => 0.52 - 0.2 * u, 5, { ...st(0.82), cap: 'b' }); }
    for (let i = 0; i < 5; i++) m.sweep([[s * (0.6 + i * 0.5), 8.2 - i * 0.5, 4.6], [s * (4.2 + i * 0.4), 6.6 - i * 1.2, 5], [s * (6 + i * 0.25), 1.6 - i * 1.5, 4.2], [s * (6.6 - i * 0.1), -3.4 - i * 1.3, 3.4]], u => 0.9 - 0.7 * u, 5, { ...st(0.74 - 0.06 * (i % 2)), fine: 3, hatch: 'along' });
  }
  m.push().move(0, 3.6, 4).lathe([[0, -4.7], [2.7, -3.5], [3.6, -0.6], [3.4, 1.9], [2.3, 4], [0, 4.8]], 10, { ...st(0.86), smooth: true, sz: 0.92 }).pop();                                               // голова: лица — бровь, нос и две тени
  m.sweep([[-3.1, 4, 6.6], [-1.3, 4.7, 7.5], [0, 4.2, 7.9], [1.3, 4.7, 7.5], [3.1, 4, 6.6]], 0.5, 5, { ...st(0.8), fine: 2 }); m.poly([[-0.7, 4.2, 7.7], [-0.85, 1.7, 7.6], [0, 1.5, 8.7]], st(0.9)); m.poly([[0.7, 4.2, 7.7], [0, 1.5, 8.7], [0.85, 1.7, 7.6]], st(0.7)); m.poly([[-0.85, 1.7, 7.6], [0.85, 1.7, 7.6], [0, 1.5, 8.7]], st(0.3));
  for (const s of [-1, 1]) m.poly([[s * 0.8, 3.1, 7.56], [s * 2.3, 3.2, 7.1], [s * 2.2, 3.9, 7.14], [s * 0.8, 3.9, 7.6]].sort((a, b) => s * 0 + (a[1] - b[1] || a[0] - b[0])).reduce((o, p, i, L) => (i ? o : [L[0], L[1], L[3], L[2]]), []), { ...NIGHT, id: m.id() });
  for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.66, w = 0.6 * Math.sin(i * 2.3), L = 13.4 - Math.abs(i - 5) * 1.25; m.sweep([[x * 0.9, 1.4 - Math.abs(x) * 0.25, 7.3 - Math.abs(x) * 0.25], [x * 1.45 + w * 0.4, -3.6, 8 - Math.abs(x) * 0.3], [x * 1.5 - w, -8.2, 7.4 - Math.abs(x) * 0.3], [x * 0.95 + w * 0.5, -2 - L, 6.4]], u => 0.86 - 0.68 * u, 5, { ...st(0.84 - 0.1 * (i % 2)), fine: 3, hatch: 'along', cap: 'b' }); }
  for (const s of [-1, 1]) m.sweep([[s * 0.3, 1.3, 8.1], [s * 2.1, 0.5, 8], [s * 3.3, -1.8, 7.3]], u => 0.62 - 0.4 * u, 5, { ...st(0.92), fine: 2 });
  // потёки: где течёт в дождь, стена темна и сейчас — без контура, край рваный
  const id = m.id(); for (const [x, w, n] of [[0, 6.4, 8], [GOD.HAND[0], 3, 5], [-GOD.HAND[0], 3, 5]]) for (let i = 0; i < n; i++) { const u = x + (i / (n - 1) - 0.5) * w, a = -9 - 5 * hh(i, x, 101), b = -74 + 46 * hh(i, x, 102) ** 1.6, q = 0.35 + 0.75 * hh(i, x, 103), c = mix(a, b, 0.55), o = { tone: 0, code: C.GROUND, emis: 0.27 + 0.1 * hh(i, x, 104), id }; m.quad([u - q * 0.8, c, 0.5], [u + q * 0.9, c, 0.5], [u + q * 0.6, a, 0.5], [u - q * 0.6, a, 0.5], o); m.tri([u + 0.3 * q, b, 0.5], [u + q * 0.9, c, 0.5], [u - q * 0.8, c, 0.5], o); }
});
// щит и шлемы, вверх чашей: r — радиус, k — рост
const bowl = (m, r, h, t) => { m.lathe([[0, 0], [r * 0.55, 0.12 * h], [r * 0.88, 0.5 * h], [r, h], [r * 1.12, h * 1.02], [r * 1.1, h * 0.9]], 18, { ...T(t), smooth: true }); m.lathe([[r * 0.97, h], [r * 0.84, h * 0.56], [r * 0.5, h * 0.22], [0, h * 0.14]], 18, { ...T(t * 0.55), smooth: true }); };
const shieldOf = m => bowl(m, 7.4, 3.2, 0.5), helmOf = m => { bowl(m, 3.3, 4.3, 0.44); m.poly([[-2.6, 4.3, -2.2], [2.6, 4.3, -2.2], [1.8, 4.9, -5.6], [-1.8, 4.9, -5.6]].reverse(), T(0.4)); m.poly([[-2.6, 4.2, -2.2], [2.6, 4.2, -2.2], [1.8, 4.8, -5.6], [-1.8, 4.8, -5.6]], T(0.3)); };
// струя: лента к ленте, просветы бегут вниз. (x, y0, z) — откуда, y1 — докуда, w — ширина, k — сколько воды, t — секунды, out — насколько её относит от стены
export function pour(m, x, y0, z, y1, w, k, t, seed, id = 239, out = 1.5) {
  const n = Math.max(1, Math.round(w / 0.75)), H = y0 - y1, V = 88, o = { ...BONE, id }, zz = d => z + out * Math.sqrt(cl(d / H)), xx = (u, d) => x + u * (1 - 0.3 * cl(d / H)) + 0.25 * Math.sin(d * 0.2 + u * 3 + seed);
  for (let j = 0; j < n; j++) { const u = (j + 0.5) / n * w - w / 2, L = 9 + 8 * hh(j, seed, 104), q = w / n * (0.36 + 0.12 * hh(j, seed, 105)), run = t * V * (0.9 + 0.2 * hh(j, seed, 106)); for (let i = Math.floor(-run / L) - 1; i * L + run < H; i++) { const len = L * (0.42 + 0.5 * hh(i, j, 107)) * mix(0.45, 1.12, k); if (hh(i, j + seed, 108) > 0.35 + 0.75 * k) continue; const a = Math.max(0, i * L + run), b = Math.min(H, i * L + run + len); if (b - a < 0.2) continue; m.quad([xx(u, b) - q, y0 - b, zz(b)], [xx(u, b) + q, y0 - b, zz(b)], [xx(u, a) + q, y0 - a, zz(a)], [xx(u, a) - q, y0 - a, zz(a)], o); } }
}
// круги и брызги там, где упало
const ringOn = (m, x, y, z, r, w, o, n = 14, sq = 1) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (k, c) => [x + Math.cos(c) * k, y, z - Math.sin(c) * k * sq]; m.quad(P(r - w, a), P(r + w, a), P(r + w, b), P(r - w, b), o); } };
function splash(m, x, y, z, r, k, t, seed, id = 238) { const o = { ...BONE, id }; for (let i = 0; i < 7; i++) { const c = t * 3.4 + i / 7, n = Math.floor(c), u = c - n; if (hh(n, i + seed, 109) > k) continue; const a = hh(n, i + seed, 110) * TAU, d = r * (0.35 + 0.8 * u), h = 4.2 * u * (1 - u) * (0.6 + hh(n, i, 111)), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; m.box(X - 0.17, y + h, Z - 0.17, X + 0.17, y + h + 0.8, Z + 0.17, o); } }
const seen = (q, E) => { const [x, y, z] = toWall(q, E.ex, E.ey, E.ez); return { x, y, z }; };
const POUR = [0.62, b => b.hiss(0.5, 500, 5200, 0.55, 0, 0.3, 1.1, 60).drops(1, 26, 420, 2100, 0.5, 0.02)];
const inGod = (q, m) => m.push().move(GOD.X, GOD.Y, GOD.Z).rotY(GOD.A), footOf = q => { const c = Math.cos(GOD.A), s = Math.sin(GOD.A); return [0, 1, -1].map(i => { const x = i * GOD.HAND[0], z = 9.4; return q.ground(GOD.X + x * c + z * s, GOD.Z - x * s + z * c) - GOD.Y; }); };
// камень стоит своей вещью (THINGS): начало — подошва стены под ним, FOOT — насколько там земля выше подошвы Пантеона
export function buildRainGod(m, g) { const a = PUDDLE.R + GOD.A, G = lieAt(g, a), y = [0, 1, -1].map(i => G(i * GOD.HAND[0], 9.4)); m.push().rotY(a); m.push().move(0, GOD.Y - GOD.FOOT, 0); m.stamp(godStone()); m.pop(); m.push().move(0, y[0] + 0.1, 9.4).rotX(0.04); shieldOf(m); m.pop(); for (const sd of [-1, 1]) { m.push().move(sd * GOD.HAND[0], y[sd > 0 ? 1 : 2] + 0.1, 10).rotY(sd * 0.8); helmOf(m); m.pop(); } m.pop(); return m; }
export function liveRainGod(m, tk, A, q, mem, E) {
  const V = seen(q, E), d = Math.hypot(V.x - GOD.X, V.z - GOD.Z); if (d > 900) return; const G0 = (mem.y ??= footOf(q)), G = i => G0[i];
  // сколько набралось: к концу дождя щит полон, потом вода стоит до следующего; дождь уже был до нас (A.done) — застаём полным
  const k = smooth((A.rain - 0.16) / 0.42); mem.fill = Math.max(mem.fill ?? (A.done && A.rain <= 0.1 ? 1 : 0), A.rain > 0.1 ? A.full || (A.rain > 0.6 ? 0.8 : 0) : A.wet > 0.05 ? 1 : 0);
  if (!(k > 0) && !(mem.fill > 0.04)) return; inGod(q, m);
  if (mem.fill > 0.04 && d < 420) { const f = mem.fill, y = G(0) + 0.1 + mix(0.7, 2.7, f), r = 7.4 * mix(0.42, 0.9, f); m.poly(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * r, y, 9.4 + Math.cos(a) * r]; }), { tone: 0.35, code: C.WATER, emis: 0, id: 237 }); for (const sd of [-1, 1]) { const R = 3.3 * mix(0.4, 0.88, f), Y = G(sd > 0 ? 1 : 2) + 0.1 + mix(0.9, 3.7, f); m.poly(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [sd * GOD.HAND[0] + Math.sin(a) * R, Y, 10 + Math.cos(a) * R]; }), { tone: 0.35, code: C.WATER, emis: 0, id: 236 }); } }
  const t = A.t || 0;
  if (k > 0.01) {
    pour(m, 0, GOD.BEARD + 2.6, 6.6, G(0) + 2.4, 4.4, k, t, 1); for (const sd of [-1, 1]) pour(m, sd * GOD.HAND[0], GOD.HAND[1], 5.8, G(sd > 0 ? 1 : 2) + 3.4, 2.1, k, t, sd > 0 ? 2 : 5, 239, 4.1);                                  // мимо уступа цоколя — в шлем
    if (d < 300) { splash(m, 0, G(0) + 2.6, 9, 5, k, t, 1); for (const sd of [-1, 1]) splash(m, sd * GOD.HAND[0], G(sd > 0 ? 1 : 2) + 3.8, 9.4, 2.6, k, t, 4 + sd); }
    const n = Math.floor(t / 0.44); if (mem.n !== n) { if (mem.n !== undefined && d < 170 && ready()) { const dx = GOD.X - V.x, dz = GOD.Z - V.z, yaw = (E.yaw || 0) - 0, cr = Math.cos(q.rot), sr = Math.sin(q.rot), X = dx * cr + dz * sr, Z = -dx * sr + dz * cr; play(grain('godpour', POUR, 4), { lv: 0.05 * k * (1 - d / 170) ** 1.5, rate: 0.8 + 0.25 * hh(n, 1, 112), pan: 0.8 * panOf(X, Z, yaw), back: backOf(X, Z, yaw) }); } mem.n = n; }
  } else if (A.wet > 0.12) { const c2 = t / 1.7, u = (c2 - Math.floor(c2)) * 1.9; if (u < 1) { const y = GOD.BEARD - (GOD.BEARD - G(0) - 2) * u * u; m.box(-0.2, y - 1.1, 6.6, 0.2, y, 7, { ...BONE, id: 239 }); } }      // отлило — капает
  m.pop();
}
liveRainGod.always = true;                                   // вода в щите и шлемах стоит и тогда, когда всё просохло
// ── нитка из-под двери ── просвет между средними колоннами; порог — на 24, дальше она падает на землю и идёт в плиту с дырами, какие лежат в полу Пантеона
export const SEEP = { X: 2.2, SILL: 24.6, EDGE: 21.4, Z: 55.4, DRAIN: [6, 75], FOOT: -10 };                    // FOOT — насколько земля под плитой ниже подошвы Пантеона
const HOLES = [[-3.4, -2.4], [0, -2.4], [3.4, -2.4], [-1.7, 0], [1.7, 0], [-3.4, 2.4], [0, 2.4], [3.4, 2.4]];
const drainOf = m => { m.box(-6.4, -1.4, -4.8, 6.4, 0.6, 4.8, T(0.88)); const id = m.id(); for (const [x, z] of HOLES) m.poly(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return [x + Math.sin(a) * 0.78, 0.63, z + Math.cos(a) * 0.78]; }), { ...NIGHT, id }); };
const seepLine = q => { const L = [], [X, Z] = SEEP.DRAIN; for (let i = 0; i <= 7; i++) { const u = i / 7, x = mix(SEEP.X, X - 1.7, smooth(u)) + 0.9 * Math.sin(u * 5.2), z = mix(SEEP.Z + 1.6, Z - 5, u); L.push([x, q.ground(x, z) + 0.22, z]); } return L; };
const strip = (m, P, w0, w1, o) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l, wa = mix(w0, w1, i / (P.length - 1)), wb = mix(w0, w1, (i + 1) / (P.length - 1)); m.quad([a[0] - nx * wa, a[1], a[2] - nz * wa], [b[0] - nx * wb, b[1], b[2] - nz * wb], [b[0] + nx * wb, b[1], b[2] + nz * wb], [a[0] + nx * wa, a[1], a[2] + nz * wa], o); } };
const drainY = q => { const [X, Z] = SEEP.DRAIN; return Math.max(q.ground(X - 5, Z), q.ground(X + 5, Z), q.ground(X, Z)) - 0.1; };
// плита с дырами и мокрый след лежат и в сухую погоду — своей вещью, начало — середина плиты
export function buildDrain(m, g) { const G = lieAt(g, PUDDLE.R), [X, Z] = SEEP.DRAIN; m.push().rotY(PUDDLE.R); m.push().move(0, Math.max(G(-5, 0), G(5, 0), 0) - 0.1, 0); drainOf(m); m.pop(); strip(m, seepLine({ ground: (x, z) => G(x - X, z - Z) }).map(([x, y, z]) => [x - X, y, z - Z]), 0.9, 0.6, { ...T(0.1), id: m.id() });
  // потёк на камне под порогом: течёт здесь каждый дождь
  { const id = m.id(), z = SEEP.Z - Z + 0.06; for (let i = 0; i < 5; i++) { const x = SEEP.X - X + (i - 2) * 0.62, b = i === 2 ? 0.6 : 3 + 13 * hh(i, 1, 116), w = 0.36 + 0.2 * hh(i, 2, 116), c = mix(SEEP.EDGE, b, 0.6), o = { tone: 0, code: C.GROUND, emis: 0.2 + 0.08 * hh(i, 3, 116), id }, P = (u, y) => [u, y - SEEP.FOOT, z]; m.quad(P(x - w, c), P(x + w, c), P(x + w * 0.8, SEEP.EDGE + 0.4), P(x - w * 0.8, SEEP.EDGE + 0.4), o); m.tri(P(x + 0.2 * w, b), P(x + w, c), P(x - w, c), o); } }
  m.pop(); return m; }
// дождь в темя купола слышно и за закрытой дверью: редкие капли по мрамору большой пустой залы, каждая — ещё три раза, всё тише
const DOME = [2.1, b => { for (let k = 0; k < 4; k++) b.drops(0.9 / (1 + 1.3 * k), 5, 340, 980, 0.7, 0.31 * k + 0.03 * k * k); b.hiss(0.1, 180, 900, 1.8, 0, 0.3, 1.2); }];
export function liveSeep(m, tk, A, q, mem, E) {
  const k = smooth((A.rain - 0.05) / 0.4), t = A.t || 0, id = 235, V = seen(q, E), d = Math.hypot(V.x - SEEP.X, V.z - SEEP.Z); if (d > 700) return; const [X, Z] = SEEP.DRAIN, gy = (mem.g ??= drainY(q)), L = (mem.L ??= seepLine(q));
  if (k <= 0.01) return; const o = { ...BONE, id };
  { const n = Math.floor(t / 1.7); if (mem.n !== n && mem.n !== undefined && d < 110 && ready()) { const dx = SEEP.X - V.x, dz = SEEP.Z - V.z, cr = Math.cos(q.rot), sr = Math.sin(q.rot), X0 = dx * cr + dz * sr, Z0 = -dx * sr + dz * cr; play(grain('domerain', DOME, 5), { lv: 0.045 * k * (1 - d / 110), rate: 0.86 + 0.2 * hh(n, 1, 117), pan: 0.5 * panOf(X0, Z0, E.yaw || 0), back: backOf(X0, Z0, E.yaw || 0), top: 1100 }); } mem.n = n; }
  m.quad([SEEP.X - 0.34 * k - 0.1, SEEP.EDGE, SEEP.Z + 0.1], [SEEP.X + 0.34 * k + 0.1, SEEP.EDGE, SEEP.Z + 0.1], [SEEP.X + 0.2, SEEP.SILL, SEEP.Z + 0.1], [SEEP.X - 0.2, SEEP.SILL, SEEP.Z + 0.1], o); 
  // нитка сплошная, под ней тёмное — мокрое; по ней бегут сгустки
  { const yb = L[0][1], H = SEEP.EDGE - yb, N = 14, at = (i, w, h) => { const d = i / N * H; return [SEEP.X + 0.25 * Math.sin(d * 0.2 + 9) + w, SEEP.EDGE - d, SEEP.Z + 0.12 + h + 1.5 * Math.sqrt(d / H)]; }, dark = { tone: 0, code: C.GROUND, emis: 0.02, id: 234 }, w = 0.13 + 0.12 * k; for (let i = 0; i < N; i++) for (const [u, h, c] of [[0.3 + 0.35 * k, 0, dark], [w, 0.05, o]]) m.quad(at(i + 1, -u, h), at(i + 1, u, h), at(i, u, h), at(i, -u, h), c); }
  pour(m, SEEP.X, SEEP.EDGE, SEEP.Z + 0.22, L[0][1], 0.7, mix(0.5, 1, k), t, 9, id); splash(m, SEEP.X, L[0][1], SEEP.Z + 1.7, 1.4, k, t, 3, id);
  // по земле она же, и блики бегут к стоку; у плиты нитка расходится по дырам
  strip(m, L.map(([x, y, z]) => [x, y + 0.04, z]), 0.1 + 0.14 * k, 0.1 + 0.1 * k, o);
  const all = L.length - 1; for (let i = 0; i < 11; i++) { const u = ((i / 11 + t * 0.55 / (1 + 0.2 * hh(i, 3, 113))) % 1) * all, j = Math.min(all - 1, Math.floor(u)), f = u - j, a = L[j], b = L[j + 1], p = [0, 1, 2].map(c => mix(a[c], b[c], f)), e = Math.min(1, f + 0.32), r = [0, 1, 2].map(c => mix(a[c], b[c], e)), w = 0.3 * k + 0.08; m.quad([p[0] - w, p[1] + 0.06, p[2]], [r[0] - w * 0.7, r[1] + 0.06, r[2]], [r[0] + w * 0.7, r[1] + 0.06, r[2]], [p[0] + w, p[1] + 0.06, p[2]], o); }
  const e = L[all]; for (const [i, [hx, hz]] of HOLES.slice(0, 5).entries()) { const x = X + hx, z = Z + hz, w = 0.22 + 0.12 * k; if (hh(i, Math.floor(t * 2 + i), 114) > 0.4 + 0.6 * k) continue; m.quad([e[0] - w, gy + 0.66, Z - 4.8], [x - w, gy + 0.66, z - 0.6], [x + w, gy + 0.66, z - 0.6], [e[0] + w, gy + 0.66, Z - 4.8], o); }
}

// ── лужа у ступеней ── «У ступеней лужа, в ней весь портик. В воде колонны стоят теснее, чем на камне» — src/world/aitraps.js:111 (колонн на камне восемь, в воде девять: world/recount.js). Она не от дождя,
// поэтому и отражает (у оттисков лужи без отражений — world_cells.js rain-copy). Отражение настоящее: точка портика ложится на воду там, где её увидит глаз странника. В дождь его рвут круги; успокоилась — колонн
// в ней снова на одну больше. Стояла за спиной постройки — теперь у ступеней: AT — сдвиг от места, R — поворот Пантеона, C — середина лужи в мерах его стены
export const PUDDLE = { AT: [82, -303], R: 2.8703, C: [-26, 116], RX: 41, RZ: 20, UP: -5, SPAN: [-108, 111.6], STONE: 8, MOST: 12 };
const rimOf = a => 0.87 + 0.05 * Math.sin(3 * a + 1.1) + 0.045 * Math.sin(5 * a + 0.4) + 0.02 * Math.sin(9 * a);
const PW = new WeakMap(), waterOf = g => { if (PW.has(g)) return PW.get(g); let y = 1e9; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; y = Math.min(y, g(Math.cos(a) * PUDDLE.RX, Math.sin(a) * PUDDLE.RZ)); } PW.set(g, y - 0.35); return y - 0.35; };
export const puddleFloor = (x, z, g) => ((x / PUDDLE.RX) ** 2 + (z / PUDDLE.RZ) ** 2 < 0.98 ? waterOf(g) - 0.4 : undefined);
export function buildPuddle(m, g) {
  const y = waterOf(g), N = 48, o = { tone: g.tone ?? 0.8, code: C.GROUND, emis: 0, id: m.id() }, P = (i, k, h) => { const a = -i / N * TAU, x = Math.cos(a) * PUDDLE.RX * k, z = Math.sin(a) * PUDDLE.RZ * k; return [x, h === null ? g(x, z) + 0.02 : h, z]; };
  m.poly(Array.from({ length: N }, (_, i) => P(i, 0.99, y)), { tone: 0.12, code: C.WATER, emis: 0, id: m.id() });
  for (let i = 0; i < N; i++) { const a = rimOf(-i / N * TAU), b = rimOf(-(i + 1) / N * TAU); m.quad(P(i, a, y + 0.03), P(i, 1.02, null), P(i + 1, 1.02, null), P(i + 1, b, y + 0.03), o); }
}
// сколько колонн в воде: одна лишняя всегда; отволновалась — ещё одна
export const columnsIn = rains => Math.min(PUDDLE.MOST, PUDDLE.STONE + 1 + rains);
// где на воде глаз (ex, h над водой, ez) увидит точку (x, y над водой, z)
export const mirror = ([ex, h, ez], x, y, z) => { const t = h / (h + Math.max(0.01, y)); return [ex + (x - ex) * t, ez + (z - ez) * t]; };
export const pool = {};                                                       // лужа в мире одна: b — насколько взбаламучена, n — сколько раз отволновалась; сцену пересобрали — помнит
export function livePuddle(m, tk, E, g, mem, K = pool) {
  const d = Math.hypot(E.x, E.z); if (d > 460) return; const y = waterOf(g), h = E.y - y; if (h < 2) return; const { R, C: Q, SPAN: [x0, x1], RX, RZ } = PUDDLE, c = Math.cos(R), s = Math.sin(R), eye = [E.x * c - E.z * s, h, E.x * s + E.z * c];
  const t = AIR.t || 0, dt = K.t === undefined ? 0 : cl(t - K.t, 0, 0.2), away = K.t !== undefined && (t < K.t || t - K.t > 20); K.t = t; const want = smooth(AIR.rain / 0.4); if (K.b === undefined || away) K.b = want; K.b += cl(want - K.b, -dt / 5, dt / 1.2); K.n ||= 0; if (K.b > 0.55) K.was = true; else if (K.was && K.b < 0.12) { K.was = false; K.n++; }      // away — странника не было: вода такая, какой должна быть
  const b = E.calm ? Math.min(K.b, 0.35) : K.b, inside = (u, v) => { const X = u * c + v * s, Z = -u * s + v * c, a = Math.atan2(Z / RZ, X / RX), k = rimOf(a) - 0.015; return (X / RX) ** 2 + (Z / RZ) ** 2 < k * k; };
  // круги этого мига: середина и радиус — ими отражение и рвётся
  const rings = []; if (AIR.rain > 0.02) for (let i = 0, n = Math.ceil(16 * cl(AIR.rain * 1.3)); i < n; i++) { const q = t / (0.9 + 0.5 * hh(i, 1, 121)) + hh(i, 2, 121), j = Math.floor(q), u = q - j, a = hh(i, j, 122) * TAU, r = Math.sqrt(hh(i, j, 123)) * 0.8, X = Math.cos(a) * RX * r, Z = Math.sin(a) * RZ * r; rings.push([X * c - Z * s, X * s + Z * c, 0.6 + 8 * u, u]); }
  m.push().rotY(R); const Y = y + 0.05, F = x => 55 - 0.4142 * Math.abs(x) - Q[1], up = PUDDLE.UP - y, tick = Math.floor(t * 5);
  const put = (xa, xb, ya, yb, zf, i, j, e = 0.62) => { const w = (0.35 + 2.6 * b) * Math.sin(j * 1.9 + i * 0.8 + tk * 0.03 + b * 3 * hh(i, tick + j, 124)), p = mirror(eye, xa + w, ya + up, zf(xa)), q = mirror(eye, xb + w, ya + up, zf(xb)), r = mirror(eye, xb + w, yb + up, zf(xb)), v = mirror(eye, xa + w, yb + up, zf(xa)), cx = (p[0] + r[0]) / 2, cz = (p[1] + r[1]) / 2; if (![p, q, r, v].every(o => inside(o[0], o[1]))) return; if (b > 0.05 && (hh(i, j * 7 + tick, 125) < b * 0.42 || rings.some(o => Math.abs(Math.hypot(cx - o[0], cz - o[1]) - o[2]) < 1.5))) return; m.quad([p[0], Y, p[1]], [v[0], Y, v[1]], [r[0], Y, r[1]], [q[0], Y, q[1]], { tone: 0, code: C.GROUND, emis: e * (1 - 0.35 * b), id: 233 }); };
  const n = columnsIn(K.n), P = (x1 - x0) / n, hw = P * 0.31, J = 30; for (let i = 0; i < n; i++) { const xc = x0 + P * (i + 0.5) - Q[0]; for (let j = 0; j < J; j++) { const a = mix(24, 137, j / J), e = mix(24, 137, (j + 0.86) / J), f = F2 => F(F2 + Q[0]); put(xc - hw, xc - hw * 0.1, a, e, f, i, j, 0.72); put(xc - hw * 0.1, xc + hw, a, e, f, i, j, 0.5); } }
  for (let i = 0; i < 22; i++) { const a = mix(-117, 119, i / 22) - Q[0], e = mix(-117, 119, (i + 0.94) / 22) - Q[0]; put(a, e, 138, 142.6, x => F(x + Q[0]), i, 40, 0.8); put(a, e, 147, 151, x => -Q[1], i, 41, 0.8); put(a, e, 17, 23, x => F(x + Q[0]), i, 42, 0.55); }
  for (const sd of [-1, 1]) for (let i = 0; i < 13; i++) { const a = sd * mix(118, 4, i / 13) - Q[0], e = sd * mix(118, 4, (i + 0.8) / 13) - Q[0], ya = mix(153, 193, i / 13); put(Math.min(a, e), Math.max(a, e), ya, ya + 4, x => -12 - Q[1], i + 40, 43 + sd, 0.8); }
  for (const [x, z, r, u] of rings) { if (!inside(x, z)) continue; const k = 14, w = 0.24 * (1 - u) + 0.05; for (let i = 0; i < k; i++) { const a = i / k * TAU, e = (i + 1) / k * TAU, p = [x + Math.cos(a) * r, z - Math.sin(a) * r], q = [x + Math.cos(e) * r, z - Math.sin(e) * r]; if (!inside(...p) || !inside(...q)) continue; const f = (r + w) / r, l = (r - w) / r; m.quad([x + (p[0] - x) * l, Y + 0.02, z + (p[1] - z) * l], [x + (p[0] - x) * f, Y + 0.02, z + (p[1] - z) * f], [x + (q[0] - x) * f, Y + 0.02, z + (q[1] - z) * f], [x + (q[0] - x) * l, Y + 0.02, z + (q[1] - z) * l], { ...BONE, id: 232 }); } }
  m.pop();
}

// ═══ 5 · ВТОРОЙ ПАНТЕОН: КРУГ ИЗ ОКУЛЮСА ═══
// «Внутри темно; светится только круг из окулюса. За день он обходит кессоны, сползает на пол и к полудню подбирается к двери. По одной догадке, в день основания Рима он ложится точно на дверь — в ту минуту,
// когда входил император» — arch_looks.js:121. В проёме ворот: утром круг сползает по темноте справа, в полдень лежит на пороге и стоит в дверях, вечером уходит вверх налево. В дождь и в красный полдень его нет: ему
// не из чего взяться. У порога стоит череп, который Академия полвека показывала как Рафаэля (ink_r2.js): около полудня круг приходится ему нимбом. Ничего для этого не сделано — так стоит солнце
export const OCULUS = { HALF: 21.4, TOP: 59, FLOOR: 2.5, BACK: -11.7, EDGE: 0, R: 15, NOON: 0.21, REACH: 0.19 };
// где круг: p — час (доля суток); отдаёт стену в темноте [x, y] и пол проёма [x, z]; k — доля радиуса. На полу круг — круг, дошёл до стены — та же черта поднимается по ней, и тем круче, чем выше солнце
export function oculusAt(p, k = 1) {
  const u = (p - OCULUS.NOON) / OCULUS.REACH, s = Math.abs(u); if (s > 1.15) return null; const { HALF: H, TOP, FLOOR, BACK, EDGE } = OCULUS, zc = BACK + 1.2 - 46 * s ** 1.15, xc = -11 * Math.max(-1, Math.min(1, u * 1.2)), R = OCULUS.R * k * mix(1, 0.86, cl(s * 2)), rise = mix(1.85, 1.25, cl(s * 2.2));
  const circle = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * TAU; return [xc + Math.cos(a) * R, zc + Math.sin(a) * R]; }), wide = P => cut(cut(P, 1, 0, H), -1, 0, H), ok = P => (P.length > 2 && Math.abs(areaOf(P)) > 0.05 ? P : []);
  return { xc, zc, floor: ok(wide(cut(cut(circle, 0, -1, -BACK), 0, 1, EDGE))), wall: ok(wide(cut(cut(circle, 0, 1, BACK).map(([x, z]) => [x, FLOOR + (BACK - z) * rise]), 0, 1, TOP))) };
}
// прямой луч: в дождь ясность не падает ниже пятой доли (skygame.js clear), а круга от солнца на полу уже нет — он тает с первыми каплями
export const sunny = A => smooth(((A.clear ?? 1) - 0.3) / 0.5) * (1 - smooth((A.rain || 0) / 0.4)), unred = A => 1 - smooth((A.noon || 0) / 0.4), sunIn = (A, E) => (E.sun ? sunny(A) * unred(A) * smooth((E.el ?? 1) / 0.2) : 0);      // красный полдень приходит долго: пятно тает вместе с ним, а не пропадает разом
const ccw = P => (areaOf(P) > 0 ? P : P.slice().reverse()), cw = P => (areaOf(P) > 0 ? P.slice().reverse() : P);
export function liveOculus(m, tk, A, q, mem, E) {
  const k = sunIn(A, E); if (k < 0.04) return; const V = seen(q, E); if (Math.hypot(V.x, V.z) > 900) return;
  // край тает: три круга один в другом, без контура
  for (const [i, [r, e]] of [[1, 0.2], [0.9, 0.42], [0.8, 0.8]].entries()) { const P = oculusAt(E.phase, r); if (!P) return; const o = { tone: 0.9, code: C.GROUND, emis: e * k, id: 231 }, up = i * 0.06;
    if (P.floor.length) m.poly(cw(P.floor).map(([x, z]) => [x, OCULUS.FLOOR + 0.06 + up, z]), o); if (P.wall.length) m.poly(ccw(P.wall).map(([x, y]) => [x, y, OCULUS.BACK + 0.08 + up]), o); }
}
liveOculus.always = true;

// ═══ 7 · НИЛОМЕТР ═══
// «Река, которую он мерил, больше не поднимается» — src/world/oldways.js:77. Форма — field2.js buildNilometer. Сиена, III век до н. э.: в день солнцеворота полуденное солнце освещало колодец до самого дна, а столбы
// там не бросали тени (Страбон, XVII, 1, 48; Плиний). Здесь в ясный полдень солнце стоит над самым колодцем: светлый квадрат ложится на дно и за минуту уходит на стенку. В красный полдень дно светится всё — это
// и есть солнце, единственное тепло на дне. В дождь капли уходят в шахту и долго не отзываются
export const SHAFT = { A: 12, DEEP: 70, FALL: 0.92, WAIT: 1.3 };
// куда ушёл квадрат: s — на сколько единиц в сторону уводит луч единица глубины (тень игры в этот час: к востоку плюс). x0, x1 — полоса на дне, wall — сколько его уже на стенке, over — выше дна
export function shaftLight(s) { const { A, DEEP: D } = SHAFT, off = s * D, x0 = Math.max(-A, -A + off), x1 = Math.min(A, A + off), on = x1 - x0; return { x0, x1, on: Math.max(0, on), side: Math.sign(s), wall: cl(Math.abs(off) / (2 * A)), low: on > 0 ? 0 : D - 2 * A / Math.abs(s) }; }
const shiftOf = E => (E.sun ? -E.sun[0] / Math.max(0.05, E.sun[1]) : null);
const WELL = [1.5, b => { b.drops(1, 2, 520, 900, 0.03).hiss(0.05, 600, 2600, 0.05); for (let k = 1; k < 5; k++) b.drops(0.5 / k, 2, 500, 860, 0.03, 0.21 * k + 0.02 * k * k); }];
export function liveNilometer(m, tk, E, g, mem) {
  const d = Math.hypot(E.x, E.z); if (d > 190) return; const { A, DEEP: D } = SHAFT, y0 = g(0, 0), yb = y0 - D, n = AIR.noon;
  if (n > 0.02) { const k = smooth(n * 1.6), o = { ...CANDLE, emis: 2, id: 230 }, a = A * k; m.quad([-a, yb + 0.3, a], [a, yb + 0.3, a], [a, yb + 0.3, -a], [-a, yb + 0.3, -a], o); if (k >= 1) return; }      // тёплое разгорается посреди светлого: солнце к этой минуте встало над самым колодцем
  const s = shiftOf(E), sun = s === null || !(E.el > 0.2) ? 0 : sunny(AIR);
  if (sun > 0.35) { const L = shaftLight(s), o = { ...BONE, id: 229 };
    if (L.on > 0.2) m.quad([L.x0, yb + 0.25, A], [L.x1, yb + 0.25, A], [L.x1, yb + 0.25, -A], [L.x0, yb + 0.25, -A], o);
    if (L.side && L.wall > 0.02 && L.low < D - 6) { const x = L.side * (A - 0.12), lo = yb + L.low + 0.2, H = 26 * L.wall; for (let i = 0; i < 3; i++) { const a = lo + H * [0, 0.62, 0.85][i], b = lo + H * [0.62, 0.85, 1][i], q = { tone: 0.95, code: C.GROUND, emis: [0.7, 0.4, 0.2][i], id: 228 }, P = [[x, a, -A], [x, a, A], [x, b, A], [x, b, -A]]; m.poly(L.side > 0 ? P : P.slice().reverse(), q); } } }
  // капли: видно, как уходят; отклик — через паузу, которой хватило бы на втрое большую глубину
  if (AIR.rain > 0.02) { const t = AIR.t || 0, N = 1 + Math.ceil(6 * cl(AIR.rain)); for (let i = 0; i < N; i++) { const T0 = 2.6 + 1.7 * hh(i, 1, 131), c = t / T0 + hh(i, 2, 131), j = Math.floor(c), u = (c - j) * T0, x = (hh(i, j, 132) * 2 - 1) * 9.5, z = (hh(i, j, 133) * 2 - 1) * 9.5;
    if (u < SHAFT.FALL) { const f = u / SHAFT.FALL, y = y0 + 9 - (D + 9) * f * f, l = 1.2 + 4 * f; m.box(x - 0.13, y, z - 0.13, x + 0.13, y + l, z + 0.13, { ...BONE, id: 227 }); } else if (u < SHAFT.FALL + 0.7) ringOn(m, x, yb + 0.35, z, 0.6 + 5 * (u - SHAFT.FALL), 0.3, { ...BONE, id: 227 }, 8);
    const said = (mem.said ||= {}); if (u > SHAFT.FALL + SHAFT.WAIT && said[i] !== j) { if (said[i] !== undefined && d < 70 && ready()) play(grain('wellplip', WELL, 5), { lv: 0.055 * (1 - d / 70), rate: 0.72 + 0.3 * hh(i, j, 134), pan: 0.5 * panOf(-E.x, -E.z, E.yaw || 0) }); said[i] = j; } } }
}

// «Ведомость на папирусе из обёрточной бумаги сохнет» — src/content/folk_residents.js:60: в дождь смотритель закрывает её собой, на коленях, спиной к небу (life.js, figures.js OVER). Земля под ним остаётся сухой, и когда
// он встаёт, на мокром ещё видно, как он стоял: спина, локти, ступни. Просохнет вокруг — не станет и пятна
export const COVER = { AT: [4.5, -0.75], A: -1.692, Z: 4.2, HALF: [[0, 10.9], [2.2, 10.7], [4.9, 9.9], [5.7, 7.4], [4.5, 5.6], [4.9, 2.4], [4.6, -1.2], [4, -4.6], [3, -8.4], [0.9, -8.6], [0, -6.4]] };           // AT — ведомость от подошвы места, A — куда он лицом; HALF — правая половина следа: вбок и вперёд
export const coverRim = () => { const H = COVER.HALF, L = [...H, ...H.slice(1, -1).reverse().map(([u, v]) => [-u, v])], c = Math.cos(COVER.A), k = Math.sin(COVER.A), x0 = COVER.AT[0] - COVER.Z * k, z0 = COVER.AT[1] - COVER.Z * c; return L.map(([u, v], i) => { const q = 0.9 + 0.22 * hh(i, 1, 151), a = u * q, b = 1.2 + (v - 1.2) * q; return [x0 + a * c + b * k, z0 - a * k + b * c]; }); };
// w0 — насколько земля успела намокнуть, когда он её закрыл: закрывает не с первой капли, а когда дождь — уже дождь (life.js condOf, 0,42). late — странника не было: застаёт как положено
export const lap = {};
export function lapDry(K, A) {
  const t = A.t || 0, late = K.t === undefined || t < K.t || t - K.t > 20; K.t = t; if (A.wet < 0.04) K.w0 = undefined; else if (K.w0 === undefined && (A.rain > 0.42 || (late && A.wet > 0.3))) K.w0 = late ? Math.min(A.wet, 0.12) : A.wet;
  return K.w0 === undefined ? 0 : smooth((A.wet - K.w0 - 0.02) / 0.2) * (1 - 0.5 * K.w0);                         // к этой минуте земля уже полусырая: под ним она и остаётся такой
}
export function liveCover(m, tk, A, o, mem, E, K = lap) {
  const k = lapDry(K, A) * unred(A); if (k < 0.02 || Math.hypot(o.x, o.z) > 420) return;
  const R = mem.rim ||= coverRim(), n = R.length, cx = R.reduce((q, p) => q + p[0], 0) / n, cz = R.reduce((q, p) => q + p[1], 0) / n, at = (p, t) => { const x = cx + (p[0] - cx) * t, z = cz + (p[1] - cz) * t; return [x, o.g(x, z) + 0.13, z]; }, q = { tone: 0.86, code: C.GROUND, emis: k * (0.1 + 0.24 * (E.sun ? smooth((E.el ?? 1) / 0.2) : 0)), id: 226 };
  const under = A.rain > 0.03 ? { ...q, tone: 0.5, emis: q.emis * 0.3 } : q;                         // пока он там — под спиной сумрак, и лист на нём светел; встал — пятно ровное
  for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n]; m.tri(at(a, 0), at(a, 0.66), at(b, 0.66), under); m.quad(at(a, 0.66), at(a, 1), at(b, 1), at(b, 0.66), q); }
}

// ═══ 8 · ОБЖИГАЛЬЩИЦА ═══
// «Ряды глиняных табличек сохнут на солнце, как противни с печеньем… Архив уцелевших — одна полка, и та не полная» — src/content/folk_residents.js:51; дождь — weave/NPC_LIFE_2026-12-11.md: «уносит сырые под
// навес; ряды пустеют». Навес — над той самой полкой: рядом с четырьмя уцелевшими место ещё есть. С первой каплей она уносит по одной, с ближнего края; в дождь полка полна — единственный раз. На мокрой земле остаются
// сухие светлые следы, пока и они не промокнут; кого не успела — в оспинах. Просохло — выносит обратно, и полка снова не полная
export const KILN = { ROWS: 3, COLS: 5, ROOM: 10, KEPT: 4, ROW: [-8, 8.5], SHELF: [30, 6], STAND: [-11, 1], SPEED: 0.46, TAKE: 24, PUT: 20, SOAK: 30, BOARD: 9.4 };                       // SOAK — сколько секунд полного дождя держится сухой след
export const TILES = []; for (let c = KILN.COLS - 1; c >= 0; c--) for (let r = 0; r < KILN.ROWS; r++) TILES.push([c, r]);
const tileAt = ([c, r]) => [KILN.ROW[0] + c * 4 + (r & 1), KILN.ROW[1] - r * 3.4];                               // левый ближний угол таблички; ряды — те же, что figures.js buildKilnRows, и полка стоят в стороне от лужи движка (rainfall.js POOL)
export const kilnNew = () => ({ n: 0, step: 'ждёт', since: 0, hand: false, pos: null, face: 0, gone: [], soak: 0, pock: 0, tk: undefined, y: 0 });       // soak — сколько дождя уже вылилось, в секундах полного
export const kiln = kilnNew();                                                                                  // одна на мир: сцену пересобрали — таблички там же
const byShelf = k => [KILN.SHELF[0] - 6.4 + (KILN.KEPT + k) * 1.02, KILN.SHELF[1] + 6.4], byTile = k => { const [x, z] = tileAt(TILES[k]); return [x + 1.5, z + 3.2]; };
// шаг: K — где она и что в руках, tk — шаг мира, A — погода. Уносит, пока каплет; выносит, когда просохло; начатое доводит
export function kilnStep(K, tk, A) {
  const wet = A.rain > 0.03, dry = !wet && A.wet < 0.06; if (K.tk !== undefined && (tk < K.tk || tk - K.tk > 600)) Object.assign(K, kilnNew());      // странника не было дольше десяти секунд — застаёт то, что должно быть по погоде
  if (K.tk === undefined) { const all = A.rain > 0.3 || (!wet && A.wet > 0.35); K.n = all ? KILN.ROOM : 0; K.pock = all ? cl(0.35 + 0.6 * A.rain) : 0; K.soak = 0; K.gone = Array.from({ length: K.n }, (_, k) => -(KILN.ROOM - k) * 2.4); K.pos = all ? byShelf(KILN.ROOM - 4) : KILN.STAND.slice(); K.face = all ? Math.PI : 0; }
  const dt = K.tk === undefined || tk < K.tk ? 0 : Math.min(30, tk - K.tk); K.tk = tk; K.soak += dt / 60 * A.rain * A.rain; if (wet) K.pock = Math.min(1, K.pock + dt / 60 * A.rain / 40); else if (dry && K.n === 0) K.pock = Math.max(0, K.pock - dt / 60 / 90);
  const go = (to, then) => { const dx = to[0] - K.pos[0], dz = to[1] - K.pos[1], l = Math.hypot(dx, dz), v = KILN.SPEED * dt; if (l > 0.3) K.face = Math.atan2(dx, dz); if (l <= Math.max(v, 0.05)) { K.pos = to.slice(); if (then) { K.step = then; K.since = tk; } return true; } K.pos = [K.pos[0] + dx / l * v, K.pos[1] + dz / l * v]; return false; }, done = n => tk - K.since >= n;
  if (K.step === 'ждёт') { if (wet && K.n < KILN.ROOM) K.step = 'идёт к ряду'; else if (dry && K.n > 0) K.step = 'идёт к полке'; else if (K.n === 0) { if (go(KILN.STAND)) K.home = true; else K.home = false; return K; } else { go(byShelf(KILN.ROOM - 4)); K.face = Math.PI; } }
  K.home = false;
  if (K.step === 'идёт к ряду') go(byTile(K.n), 'берёт'); else if (K.step === 'берёт') { K.face = Math.PI; if (done(KILN.TAKE)) { K.hand = true; K.gone[K.n] = K.soak; K.step = 'несёт'; } }
  else if (K.step === 'несёт') go(byShelf(K.n), 'ставит'); else if (K.step === 'ставит') { K.face = Math.PI; if (done(KILN.PUT)) { K.hand = false; K.n++; K.step = 'ждёт'; } }
  else if (K.step === 'идёт к полке') go(byShelf(K.n - 1), 'снимает'); else if (K.step === 'снимает') { K.face = Math.PI; if (done(KILN.TAKE)) { K.hand = true; K.n--; K.back = true; K.step = 'выносит'; } }
  else if (K.step === 'выносит') go(byTile(K.n), 'кладёт'); else if (K.step === 'кладёт') { K.face = Math.PI; if (done(KILN.PUT)) { K.hand = false; K.back = false; K.gone[K.n] = undefined; K.step = 'ждёт'; } }
  return K;
}
// лежит ли табличка k в ряду; следы под снятыми — сколько в них ещё сухости
export const lies = (K, k) => !(k < K.n || (K.hand && k === K.n));
export const dryMark = (K, k, A) => (lies(K, k) || K.gone[k] === undefined ? 0 : cl(1 - (K.soak - K.gone[k]) / KILN.SOAK) * smooth((A.wet - 0.02) / 0.12));
const TICK = [0.16, b => b.hit(1, [[520, 0.7, 0.013], [1170, 0.6, 0.008], [2350, 0.35, 0.005]], 1.2).grit(0.2, 4, 1500, 4200, 0.5, 0.03)];
export function liveKiln(m, tk, A, o, mem, E) {
  const K = kilnStep(kiln, tk, A), g = o.g, day = Math.floor(tk / 43200), d = Math.hypot(o.x, o.z); K.y = g(K.pos[0], K.pos[1]); if (d > 700) return;
  if (mem.n !== K.n) { if (mem.n !== undefined && d < 120 && ready()) { const dx = K.pos[0] - o.x, dz = K.pos[1] - o.z; play(grain('claytick', TICK, 4), { lv: 0.05 * (1 - d / 120), rate: 0.9 + 0.25 * hh(K.n, 1, 146), pan: 0.7 * panOf(dx, dz, E.yaw || 0), back: backOf(dx, dz, E.yaw || 0) }); } mem.n = K.n; }
  TILES.forEach(([c, r], k) => { const [x, z] = tileAt([c, r]), y = g(x + 1.5, z - 1.1);
    if (lies(K, k)) { const id = 100 + k; m.box(x, y - 0.5, z - 2.2, x + 3, y + 0.75, z, T((c + r) & 1 ? 0.72 : 0.56, { id })); if ((((c * 7 + r * 3 + day) % 9) + 9) % 9 === 0) m.quad([x + 1.7, y + 0.78, z], [x + 1.9, y + 0.78, z - 2.2], [x + 1.5, y + 0.78, z - 2.2], [x + 1.2, y + 0.78, z], { ...NIGHT, id: 99 });
      const n = Math.floor(K.pock * 11); for (let i = 0; i < n; i++) { const u = x + 0.35 + 2.3 * hh(i, k, 141), v = z - 0.3 - 1.6 * hh(i, k, 142), q = 0.13 + 0.1 * hh(i, k, 143); m.quad([u - q, y + 0.79, v + q], [u + q, y + 0.79, v + q], [u + q, y + 0.79, v - q], [u - q, y + 0.79, v - q], T(0.08, { id: 98 })); } return; }
    const d = dryMark(K, k, A); if (d <= 0.02) return; const P = (u, v) => [u, g(u, v) + 0.14, v]; m.quad(P(x + 0.2, z - 0.15), P(x + 2.8, z - 0.15), P(x + 2.8, z - 2.05), P(x + 0.2, z - 2.05), { tone: 0.9, code: 0, emis: 0.34 * smooth(d * 1.5), id: 200 + k }); });
  // на полке, рядом с уцелевшими, — сырые
  const [sx, sz] = KILN.SHELF, sy = g(sx, sz) + KILN.BOARD; for (let k = 0; k < K.n; k++) tileUp(m, sx - 6.4 + (KILN.KEPT + k) * 1.02, sy, sz, 0.66 + 0.1 * (k % 2), k);
}
liveKiln.always = true;
const tileUp = (m, x, y, z, t, k) => m.push().move(x, y, z).rotZ(0.1 + 0.05 * hh(k, 1, 144)).box(-0.36, 0, -1.25, 0.36, 2.9, 1.15, T(t)).pop();
// что она делает руками: поза для figures.js; null — обычный день, распорядок из life.js
export function kilnPose() {
  const K = kiln; if (!K.pos || K.home || (K.step === 'ждёт' && K.n === 0)) return null; const work = K.step === 'берёт' || K.step === 'кладёт', shelf = K.step === 'ставит' || K.step === 'снимает', walk = /идёт|несёт|выносит/.test(K.step);
  return { x: K.pos[0], y: K.y, z: K.pos[1], yaw: K.face, hand: K.hand, key: K.step === 'ждёт' ? 'держит полку' : K.step, o: { tool: null, act: walk ? 'march' : work ? 'flip' : 'press', nod: work ? -0.5 : shelf || !walk ? 0.05 : -0.12, dir: 1 } };
}
export const rawTile = m => m.box(-1.5, 10.6, 3, 1.5, 11.4, 5.2, T(0.7));                                       // табличка на ладонях идущей
export function buildShelf(m, g) {
  const Y = KILN.BOARD, W = 8.2; for (const x of [-W, W]) for (const z of [-2.2, 2.2]) m.tube([[x, g(x, z) - 3, z], [x + 0.1, Y, z], [x, z > 0 ? 18.6 : 17, z]], 0.5, 5, { ...T(0.22), cap: true });
  m.box(-W - 0.8, Y - 0.7, -2.6, W + 0.8, Y, 2.6, T(0.36)); m.box(-W, 2.6, -2.3, W, 3.1, 2.3, T(0.24));
  for (let i = 0; i < 11; i++) { const x0 = -W - 1.8 + i * (2 * W + 3.6) / 11, x1 = x0 + (2 * W + 3.6) / 11 - 0.12, d = 0.5 * hh(i, 1, 145), P = (x, z, h) => [x, 17.8 + z * 0.36 + h, z]; m.quad(P(x0, 4.8 + d, 0.4), P(x1, 4.8 + d, 0.4), P(x1, -4.6 - d, 0.4), P(x0, -4.6 - d, 0.4), T(0.62 - 0.12 * (i % 2))); m.quad(P(x0, -4.6 - d, 0), P(x1, -4.6 - d, 0), P(x1, 4.8 + d, 0), P(x0, 4.8 + d, 0), T(0.2)); m.quad(P(x0, 4.8 + d, 0), P(x1, 4.8 + d, 0), P(x1, 4.8 + d, 0.4), P(x0, 4.8 + d, 0.4), T(0.4)); }      // камыш, внахлёст
  for (let k = 0; k < KILN.KEPT; k++) tileUp(m, -6.4 + k * 1.02, Y, 0, 0.32 + 0.06 * (k % 2), k + 50); return m;
}
// её глина: ком под мокрой тряпкой и кувшин
export function buildClay(m) { m.push().move(-17.4, 0, -4).lathe([[3.6, -0.4], [3.4, 1], [2.3, 2.6], [0.9, 3.2], [0, 3.3]], 9, T(0.4)).pop(); m.push().move(-17.4, 0.12, -4).rotY(0.5).lathe([[3.1, 1.5], [2.45, 2.7], [0.95, 3.35], [0, 3.42]], 7, T(0.8)).pop(); m.push().move(-13.4, -0.2, -6.4).lathe([[1, 0], [1.7, 1], [1.8, 2.4], [0.9, 3.8], [0.8, 4.6], [1.2, 5]], 9, { ...T(0.5), smooth: true, cap: 'd' }).pop(); return m; }

// ═══ 6 · КАМЕНЬ БЕЗ ТЕНИ ═══
// «Милевой камень. Числа нет: до полудня отсюда — не мера длины. Тени тоже нет — солнце ещё не взошло. Камень ждёт. Это его работа» — src/world/street.js:139. Римский столб на квадратной подошве; на месте числа —
// выглаженное поле, пустое. Тени он не бросает ни в какой час (sunless), и под ним её не нарисовано: солнце светит, а до него ещё не взошло. У камешков, что складывают к столбу путники, тени есть
export const MILE = { A: -1.88, H: 27, R: 4.5 };
export function buildMile(m, g) {
  m.push().rotY(MILE.A); const G = lieAt(g, MILE.A), b = Math.min(G(-6, -6), G(6, -6), G(-6, 6), G(6, 6), 0); m.box(-6, b - 2, -6, 6, 3, 6, T(0.7)); m.box(-5.4, 3, -5.4, 5.4, 4, 5.4, T(0.84));
  m.lathe([[4.7, 4], [4.7, 5.2], [MILE.R, 5.9], [4.3, 24.4], [4.55, 25], [4.55, 26.2], [3.9, 26.9], [0, MILE.H]], 14, { ...T(0.78), smooth: true, hatch: 'ring' });
  const id = m.id(), n = 5, w = 0.72, at = (i, y, r) => { const a = (i / n - 0.5) * 2 * w; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; for (let i = 0; i < n; i++) m.quad(at(i, 11.5, 4.62), at(i + 1, 11.5, 4.62), at(i + 1, 21, 4.52), at(i, 21, 4.52), { tone: 0.97, code: 0, emis: 0.1, id });
  for (const y of [11.2, 21.1]) for (let i = 0; i < n; i++) m.quad(at(i, y, 4.7), at(i + 1, y, 4.7), at(i + 1, y + 0.5, 4.7), at(i, y + 0.5, 4.7), T(0.2, { id: id % 250 + 1 })); m.id(); m.pop(); return m;
}
const PEBBLES = [[-10, -3, 1.7], [-13.6, 0.6, 1.3], [-8.4, 5.2, 1.1], [10.2, -2.6, 1.5], [13.6, 1.8, 2], [9, 6.6, 1.2], [17, -4.2, 1.2], [-12, -7.4, 1.1]];
export function buildPebbles(m, g) { PEBBLES.forEach(([x, z, r], i) => { m.push().move(x, g(x, z), z).rotY(6 * hh(i, 1, 97)).scale(r * 1.25, r, r); m.lathe([[0.8, -0.3], [1, 0.3], [0.7, 0.95], [0, 1.25]], 6, T(0.66 + 0.2 * hh(i, 2, 97))); m.pop(); if (i % 3 === 2) { m.push().move(x + 0.3, g(x, z) + r * 1.2, z).rotY(3 * i).scale(r * 0.8, r * 0.62, r * 0.7); m.lathe([[0.8, -0.2], [1, 0.3], [0, 1]], 6, T(0.8)); m.pop(); } }); return m; }

export const SOUNDS = { HISS, POUR, DOME, WELL, TICK };                                                               // зёрна — проверкам
// упоры — кругами: стена повёрнута, а прямоугольник упора — по осям мира. Круги — через пять единиц: между редкими глаз проваливался внутрь кладки, и тень странника мигала (way3_shade.js; проверка 01.01). К камню — что с лица, что с тыла —
// ближе двух с половиной единиц не подойти, к стеклу витрины и к экрану — тоже: box — что стоит перед кладкой: [слева, справа, докуда от стены]
const inRow = (x0, x1, z, r) => { const n = Math.ceil((x1 - x0) / 5); return Array.from({ length: n + 1 }, (_, i) => [mix(x0, x1, i / n), z, r]); };
export const FEET = (a, box = null) => turned(a, [...inRow(WALL.X0 + 2.5, WALL.X1 - 2.5, 0, 7.6), ...(box ? inRow(box[0] + 2.5, box[1] - 2.5, box[2] - 5, 8.1) : [])]);
// точка стены Пантеона (ar_16: место 11851, 14806; глубина 192) → карта
const atPantheon = (x, z) => { const c = Math.cos(PUDDLE.R), k = Math.sin(PUDDLE.R), b = z + 96; return [+(11851 + x * c + b * k).toFixed(1), +(14806 - 96 - x * k + b * c).toFixed(1)]; };
const lampAt = (a, x, y, z) => ({ x: x * Math.cos(a) + z * Math.sin(a), y, z: -x * Math.sin(a) + z * Math.cos(a) });
// view с минусом — смотреть с севера, откуда к вещам юга и приходят
const BUILDS = [
  ['axial:south:стена с тенью:380', buildShadeWall, 1, [-12, 0], FEET(TURN[0]), [-36, 36, -34, 30], { view: [-92, 3], own: () => 600, flow: keptShade, glow: makeSelf({ PALM, TURN, standing, meet, areaOf }) }],
  ['neon:south:витрина с тенью:2460', buildShadeCase, 1, [14, -4], FEET(TURN[1], [CASE.X0 - 1.3, CASE.X1 + 1.3, PALM.FACE + CASE.D + 1.3]), [-36, 36, -34, 32], { view: [-92, 3], live: liveShadeCase, lamps: [{ ...lampAt(TURN[1], 0, 30, 22), r: 74, k: 0.7, dot: false }] }],
  ['now:south:экран с тенью:2735', buildShadeScreen, 1, [16, 4], FEET(TURN[2], [PANEL.X0, PANEL.X1, PANEL.Z]), [-36, 36, -34, 32], { view: [-92, 3], live: liveShadeScreen, lamps: [{ ...lampAt(TURN[2], 0, 27, 24), r: 66, k: 0.5, dot: false }] }],
  ['axial:south:фонарь, горящий днём:295', buildDayLamp, 1, LAMP.PLACE, [[0, 0, 2]], [-15, 15, -15, 12], { view: [-58, 9], live: liveDayLamp, lamps: [{ ...lampAt(LAMP.A, LAMP.AT[0], LAMP.AT[1] - 11, 0), r: 92, k: 0.95, breath: 0.1, flicker: 0.1, ph: 0.7, dot: false }] }],
  ['porticoes:south:цоколь гномона:567', buildGnomon, 1, GNO.AT, [[-10.6, 10.6, -10.6, 10.6], [LOG.AT[0] - 5, LOG.AT[1] + 1, 2.4], [LOG.AT[0], LOG.AT[1], 2.4], [LOG.AT[0] + 5, LOG.AT[1] - 1, 2.4]], [-50, 54, -58, 30], { view: [-74, -9], live: liveGnomon, floor: gnoFloor, floorBox: [-48, 48, -56, 28] }],
  ['trap_puddle', buildPuddle, 1, PUDDLE.AT, [], [-46, 46, -26, 26], { view: [-62, 2], live: livePuddle, holes: [['e', 0, 0, PUDDLE.RX, PUDDLE.RZ]], floor: puddleFloor, floorBox: [-42, 42, -21, 21] }],
  ['br_stone', buildMile, 1, [0, 0], [[-5.6, 5.6, -5.6, 5.6]], [-18, 18, -10, 14], { view: [-58, -2], sunless: true }],
];
// камешки у милевого камня — своей вещью: у них тень есть
const THINGS = [
  ['sky_mile_pebbles', [16513, 11739], { stone: true }, buildPebbles, 1, [0, 0], [], null, {}],
  ['sky_rain_god', atPantheon(GOD.X, GOD.Z), { stone: true }, buildRainGod, 1, [0, 0], turned(PUDDLE.R + GOD.A, [[0, 9.4, 7.6], [GOD.HAND[0], 10, 3.6], [-GOD.HAND[0], 10, 3.6]]), null, {}],
  ['sky_drain', atPantheon(...SEEP.DRAIN), { stone: true }, buildDrain, 1, [0, 0], [], null, {}],
  ['sky_kiln_shelf', [12581 + KILN.SHELF[0], 13248 + KILN.SHELF[1]], {}, buildShelf, 1, [0, 0], [[-9, 9, -2.8, 2.8]], [-12, 12, -8, 9], {}],
];
const ARCH = { ar_16: [liveRainGod, liveSeep], ar_20: [liveOculus] }, SPOTS = { folk_kiln: liveKiln, folk_nilometer: liveCover };
export default { BUILDS, THINGS, ARCH, SPOTS };
