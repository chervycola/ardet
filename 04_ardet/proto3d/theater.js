// ═══════════════════════════════════════
// ТЕАТР ТЕНЕЙ — место в объёме (weave/THEATER_2027-01-01.md; слова места — src/content/looks.js theater, src/world/useActions.js theater_stage).
// «Полукруглый каменный амфитеатр на склоне холма. Скамьи, поросшие мхом, спускаются к маленькой круглой сцене… На каменных рядах — следы от тел… У входа — афиша».
// «Перед сценой — гардероб. Одно пальто. Тяжёлое, туринское. Номерок 1889… Книга открыта на этой странице».
// Слово автора 01.01.2027: «делаем это для театральной постановке в игре». Поэтому у места теперь есть середина кадра: скамья гостя (SEAT), с неё сцена и городок за ней
// складываются в одну картину, а всё, что стоит на сцене, расставлено от этого взгляда — u вправо, v вглубь (stageAt). Вещей мало, каждая нужна песне: два стула, чашка на пустом,
// чайник на холодном примусе, дверь, нарисованная на щите, — а сзади у неё подрамник, — и звонок над ней на пружинке.
//   люди — actors.js, что они делают — playact.js, время и выбор — play.js. Здесь — камень, дерево и бумага; живое кладёт stagelife.js.
// Форма — в прежних мерах строки (town.js TOWN_BUILDS: ×2,4), но считается в мерах мира: так сходятся рост, ступень и стул. x — восток, y — вверх, z — юг; начало — середина низа места.
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { PAINT, paper, bars, skin, rnd, rule, frame, write } from './ink.js';
import { setType, stack } from './type.js';
import { hh, TAU, T, BONE, BONE_D, NIGHT, WOOD, IRON } from './inks.js';
import { C, spline } from './mesh.js';

export const K = 2.4;                                      // во сколько раз форма крупнее рисунка: строка таблицы
// сцена: середина (0, Z), радиус, верх; ряды: первый — R0, глубина DR, сиденье H0 и выше на DH; N рядов; проходы — углы от востока к западу
export const TH = { Z: -24, R: 28.8, TOP: 6.24, R0: 36, DR: 10.56, H0: 6, DH: 7.2, N: 6, AISLE: [[0.8, 1.178], [1.963, 2.34]] };
const rowTop = k => (k < 0 ? 0 : TH.H0 + TH.DH * k), at3 = (a, r, y) => [Math.cos(a) * r, y, TH.Z - Math.sin(a) * r], mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export { rowTop };

// ── МЕСТО ГОСТЯ ── третий ряд, у прохода: за сценой — угол дома №7, колонны библиотеки, церковь и мачта радио. Сидят на ряду ROW, ноги — на ряду ниже
export const SEAT = { ROW: 2, A: 1.2566, get R() { return TH.R0 + TH.DR * SEAT.ROW - 1.6; }, get at() { return [Math.cos(SEAT.A) * SEAT.R, TH.Z - Math.sin(SEAT.A) * SEAT.R]; }, get yaw() { return Math.PI / 2 - SEAT.A; }, PITCH: -0.13 };
// точка сцены глазами сидящего: u — вправо, v — вглубь, от середины сцены
const RT = [-Math.cos(SEAT.yaw), -Math.sin(SEAT.yaw)], DP = [-Math.sin(SEAT.yaw), Math.cos(SEAT.yaw)];
export const stageAt = (u, v) => [RT[0] * u + DP[0] * v, TH.Z + RT[1] * u + DP[1] * v];
export const faceTo = (u, v) => Math.atan2(RT[0] * u + DP[0] * v, RT[1] * u + DP[1] * v);          // куда повёрнут тот, кто смотрит вправо на u и вглубь на v
// ── КТО И ЧТО ГДЕ ── [u, v, куда лицом (u, v)]
export const SPOT = { sit: [-4.4, -0.6, 0.84, -0.54], chair: [6.6, -3.2, -0.93, -0.36], kettle: [-7.6, -8.8, 0.3, -1], burn: [16.2, 9.8, -0.62, -0.78], laugh: [-18.4, -19.6, 0.9, -0.44], mute: [-13.4, 7.2, -0.62, 0.78], door: [-21, 11.6, 0.3, -0.95], lamp: [26.2, -6.8, -0.95, 0.3] };
export const spotXZ = id => stageAt(SPOT[id][0], SPOT[id][1]), spotYaw = id => faceTo(SPOT[id][2], SPOT[id][3]);
// гардероб — у западного края, где кончается дорожка: пальто на крючке, перед ним стойка с книгой; HERE — где стоит тот, кто за ним пришёл. HALL — сосед по залу: первый ряд. POSTER — афиша у дорожки
export const COAT = { x: -46, z: -5, yaw: 0.42 }, DESK = { x: -41.6, z: 8.4, yaw: 0.36 }, HERE = { x: -35.4, z: 25, yaw: 2.98, pitch: -0.02 }, HALL = { a: 1.84, row: 0 }, POSTER_AT = { x: 104, z: 60, yaw: 0.1, k: 0.58 }, STEPS = { a: -1.83 };

// ── ПОЛ ПОД НОГАМИ ── сцена, ступеньки к ней, ряды и проходы; подъём в проходе — ступенью в полряда, край ступени скруглён: нога берёт его шагом (main.js STAIR)
const stepAt = (r, edges) => { let y = edges[0][1]; for (let i = 1; i < edges.length; i++) y = mix(y, edges[i][1], cl((r - edges[i][0] + 1.1) / 2.2)); return y; };
const AISLE_STEPS = (() => { const E = [[0, 0]]; for (let k = 0; k < TH.N; k++) { const r = TH.R0 + TH.DR * k; E.push([r - TH.DR / 2, (rowTop(k) + rowTop(k - 1)) / 2], [r, rowTop(k)]); } return E; })();
export function theaterFloor(x, z, g = () => 0) {
  const X = x * K, Z = z * K - TH.Z, r = Math.hypot(X, Z); if (r < TH.R) return TH.TOP / K;
  { const c = Math.cos(STEPS.a), s = -Math.sin(STEPS.a), d = X * c + Z * s, w = Math.abs(-X * s + Z * c); if (w < 7 && d > 0 && d < TH.R + 9.4) return Math.max(g(x, z), (d < TH.R + 4.4 ? 4.16 : 2.08) / K); }
  const a = Math.atan2(-Z, X); if (a < 0 || r > TH.R0 + TH.DR * TH.N) return undefined;
  for (const [p, q] of TH.AISLE) if (a > p && a < q) {
    if (r >= TH.R0) return Math.max(g(x, z), stepAt(r, AISLE_STEPS) / K); const G = Math.min(0, g(x, z) * K), up = stepAt(Math.max(r, TH.R0 - TH.DR / 2 + 1.2), AISLE_STEPS);          // нижняя ступень выступает за ряд, а земля у сцены ниже камня: на неё заходят и спереди, и сбоку
    return Math.max(g(x, z), mix(G, up, Math.min(cl((r - TH.R) / 3.4), cl(Math.min(a - p, q - a) * r / 3.4))) / K);
  }
  return r < TH.R0 ? undefined : rowTop(Math.min(TH.N - 1, Math.floor((r - TH.R0) / TH.DR))) / K;
}
// упоры (в мерах строки): то, что стоит на сцене, сосед, гардероб, афиша; снаружи холм держит сам — на гребень не лезут
const ring = (r, n, a0, a1, rr) => Array.from({ length: n }, (_, k) => { const a = a0 + (a1 - a0) * k / (n - 1); return [Math.cos(a) * r, TH.Z / K - Math.sin(a) * r, rr]; });
const feet = (id, r) => { const [x, z] = spotXZ(id); return [x / K, z / K, r / K]; };
export const THEATER_FEET = (() => { const door = [-6, -2, 2, 6].map(q => { const [x, z] = spotXZ('door'), a = spotYaw('door'); return [(x + Math.cos(a) * q) / K, (z - Math.sin(a) * q) / K, 2.3 / K]; }), h = at3(HALL.a, TH.R0 + 3.4, 0);
  return [feet('sit', 4), feet('chair', 3.4), feet('kettle', 2.2), feet('burn', 3.4), feet('laugh', 4), feet('mute', 3.2), feet('lamp', 3.2), ...door, [h[0] / K, h[2] / K, 4 / K], [COAT.x / K, COAT.z / K, 4.4 / K], [DESK.x / K, DESK.z / K, 5.4 / K], [-13, 0, 13].map(q => [(POSTER_AT.x + Math.cos(POSTER_AT.yaw) * q * 0.84) / K, (POSTER_AT.z - Math.sin(POSTER_AT.yaw) * q * 0.84) / K, 3 / K]), ring(51, 13, -0.13, Math.PI + 0.13, 9.5)].flatMap(q => (Array.isArray(q[0]) ? q : [q])); })();

// ── ВЕЩИ ── каждая — в своих осях, лицом по +z, мера — мира
// венский стул: одно гнутое дерево; спинка — двумя дугами, сиденье плетёное. Сидят на 6.4
export function chairForm(m) {
  const o = { tone: 0.13, code: 0, emis: 0 }, id = m.id(), id2 = m.id(), leg = (s, x, z, X, Z) => m.tube([[s * x, 6.2, z], [s * mix(x, X, 0.45), 3.2, mix(z, Z, 0.4)], [s * X, 0, Z]], u => 0.36 - 0.08 * u, 6, { ...o, id });
  m.lathe([[2.75, 6.02], [2.95, 6.16], [2.95, 6.42], [2.8, 6.52]], 18, { ...o, smooth: true, id }); m.poly(m.ring(18, 6.5, 2.72), T(0.34, { id: id2 })); for (const s of [-1, 1]) leg(s, 2.05, 1.9, 2.45, 2.6);
  m.tube(Array.from({ length: 17 }, (_, k) => { const a = k / 16 * TAU; return [Math.sin(a) * 2.35, 2.7, Math.cos(a) * 2.35 - 0.1]; }), 0.2, 5, { ...o, id });
  const arch = (w, h, back, y0 = 6.2, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n, s = Math.sin(a); return [-Math.cos(a) * w * (1 + 0.1 * s * (1 - s) * 4), y0 + Math.pow(s, 0.8) * h, -2.1 - Math.pow(s, 0.9) * back]; });
  m.tube([[-2.75, 0, -3.1], [-2.5, 3.2, -2.5], ...arch(2.35, 7.4, 1.9), [2.5, 3.2, -2.5], [2.75, 0, -3.1]], 0.38, 6, { ...o, id }); m.tube(arch(1.35, 5.1, 1.35), 0.27, 5, { ...o, id });
}
// чайник: бока помяты, носик, дужка; lid — крышка приподнята. Примус под ним холодный — «на одного не закипит»
export function kettleForm(m) {
  const o = T(0.36), id = m.id(), d = T(0.16, { id: m.id() }); m.lathe([[1.15, 0], [1.75, 0.35], [1.95, 1.1], [1.75, 2.0], [1.1, 2.6], [0.95, 2.7]], 14, { ...o, smooth: true, id, cap: 'd' }); m.lathe([[0.98, 2.68], [0.85, 2.95], [0.3, 3.12], [0.16, 3.2]], 12, { ...o, tone: 0.44, smooth: true }); m.push().move(0, 3.4, 0).lathe([[0.1, -0.2], [0.28, 0], [0.12, 0.24]], 6, { smooth: true, ...d }).pop();
  m.tube([[1.55, 1.0, 0], [2.3, 1.55, 0], [2.65, 2.5, 0], [3.0, 2.75, 0]], u => 0.42 - 0.2 * u, 6, { ...o, id, cap: true }); m.tube(Array.from({ length: 11 }, (_, k) => { const a = Math.PI * k / 10; return [Math.cos(a) * 1.35, 2.4 + Math.sin(a) * 2.1, 0]; }), 0.2, 5, d);
}
export function primusForm(m) {
  const o = T(0.28), d = T(0.12); m.lathe([[1.35, 0.5], [1.6, 0.8], [1.6, 1.6], [0.8, 2.0], [0.3, 2.1], [0.3, 2.9]], 12, { ...o, smooth: true }); m.lathe([[0.75, 2.85], [0.85, 3.1], [0.5, 3.25]], 8, { ...d, smooth: true, cap: 'u' });
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4, c = Math.cos(a), s = Math.sin(a); m.tube([[c * 1.9, 0, s * 1.9], [c * 1.75, 1.8, s * 1.75], [c * 1.6, 3.55, s * 1.6], [c * 0.5, 3.6, s * 0.5]], 0.14, 4, d); } m.tube([[1.3, 1.3, 0.4], [2.3, 1.4, 0.7]], 0.12, 4, d);
}
export const KETTLE_ON = 3.62;                             // высота, на которой чайник стоит на примусе
export function cupForm(m) {
  m.lathe([[0.9, 0], [1.25, 0.16], [1.3, 0.24]], 12, { ...BONE, smooth: true }); m.poly(m.ring(12, 0.17, 0.95), { ...BONE_D, id: m.id() }); m.lathe([[0.42, 0.2], [0.68, 0.45], [0.78, 1.15]], 10, { ...BONE, smooth: true }); m.poly(m.ring(10, 0.98, 0.72), { ...NIGHT, id: m.id() }); m.tube([[0.72, 0.95, 0], [1.12, 0.9, 0], [1.08, 0.5, 0], [0.62, 0.45, 0]], 0.1, 4, BONE);
}
// дверь на щите: чёрный холст на подрамнике, дверь написана на нём белым — той же линией, какой напечатано всё вокруг, и со скамьи её от настоящей не отличить. Сзади — рейки, гвозди, два откоса с мешками
export const DOOR = { W: 15.6, H: 31, KNOB: [5.0, 12.2], BELL: [4.2, 29.2] };
const CHALK = { tone: 1, code: C.BONE, emis: 0 };
export function doorForm(m) {
  const { W, H } = DOOR, w = W / 2, id = m.id(), at = (u, v, n) => [u - w, v, 0.5 + n], ink = { ...CHALK, id }, line = (x0, y0, x1, y1, t = 0.16, n = 0.03) => rule(m, at, ink, x0, y0, x1, y1, t, n);
  m.box(-w, 0, 0, w, H, 0.5, { ...T(0.1), id, skip: 'b' });
  // обои по сторонам от двери: полоска через полоску, доверху не дошли
  { const A = m.st8(ink), S = skin(m, at), R = rnd(77); for (const u of [0.55, 1.35, 14.25, 15.05]) for (let v = 1.4; v < H - 1.8 - 5 * R(); v += 1.7) S.bit(u, v, 0.07, 0.34, 0.02, A); }
  // наличник, полотно, четыре филёнки
  frame(m, at, ink, 2.2, -0.2, 11.2, 27.2, 0.2); frame(m, at, ink, 3.3, -0.2, 9.0, 26.1, 0.16); line(2.2, 27, 3.3, 25.9, 0.1); line(13.4, 27, 12.3, 25.9, 0.1); line(3.3, 0.55, 12.3, 0.55, 0.12);
  for (const [x, y, a, b] of [[4.3, 2.4, 2.9, 7.2], [8.4, 2.4, 2.9, 7.2], [4.3, 14.8, 2.9, 9.9], [8.4, 14.8, 2.9, 9.9]]) { frame(m, at, ink, x, y, a, b, 0.13); frame(m, at, ink, x + 0.65, y + 0.65, a - 1.3, b - 1.3, 0.1); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) line(x + p * a, y + q * b, x + p * a + (p ? -0.65 : 0.65), y + q * b + (q ? -0.65 : 0.65), 0.08); }
  // ручка, скважина и свет из неё: за скважиной — холст
  { const S = skin(m, at), A = m.st8(ink), B = m.st8({ ...T(0.1), id }), [x, y] = DOOR.KNOB, u = x + w - 0.9; S.dot(u, y, 0.66, 0.03, A, 16); S.dot(u - 0.06, y - 0.06, 0.46, 0.04, B, 14); S.dot(u - 0.2, y + 0.2, 0.13, 0.05, A, 7); S.dot(u, y - 2.0, 0.27, 0.03, A, 9); S.fan([[u - 0.13, y - 2.1], [u + 0.13, y - 2.1], [u + 0.22, y - 2.95], [u - 0.22, y - 2.95]], 0.03, A); }
  // изнанка: холст загнут и прибит, рейки, раскос
  const b = T(0.44, { id: m.id() }), rail = (x0, y0, x1, y1) => m.box(x0, y0, -0.95, x1, y1, 0, T(0.3)); m.quad([w, 0, 0.02], [-w, 0, 0.02], [-w, H, 0.02], [w, H, 0.02], b); rail(-w, 0, -w + 1.15, H); rail(w - 1.15, 0, w, H); rail(-w + 1.15, H - 1.15, w - 1.15, H); rail(-w + 1.15, 0, w - 1.15, 1.15); rail(-w + 1.15, 15, w - 1.15, 16.1);
  for (const s of [-1, 1]) m.poly([[s * (w - 1.15), 20.4, -0.9], [s * (w - 1.15), 21.9, -0.9], [s * (w - 7), 15.9, -0.9], [s * (w - 5.6), 15.9, -0.9]], T(0.26));
  { const S = skin(m, (u, v, n) => [w - u, v, -0.96 - n]), A = m.st8({ ...BONE_D, id: m.id() }); for (let i = 0; i < 12; i++) { S.dot(0.5, 1.4 + i * 2.5, 0.13, 0.02, A, 5); S.dot(W - 0.5, 1.4 + i * 2.5, 0.13, 0.02, A, 5); } }
  for (const s of [-1, 1]) { m.tube([[s * 5.2, 21.5, -0.6], [s * 5.2, 0.3, -8.4]], 0.34, 4, T(0.24)); m.tube([[s * 5.2, 0.35, -0.5], [s * 5.2, 0.35, -8.6]], 0.34, 4, T(0.24)); m.push().move(s * 5.2, 0.5, -7.2).rotY(s * 0.3); m.loft([[0, 1.3, 1.9], [0.5, 1.7, 2.3], [1.3, 1.6, 2.2], [1.9, 0.9, 1.5], [2.0, 0.1, 0.1]].map(([y, rx, rz]) => Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [Math.sin(a) * rx, y, Math.cos(a) * rz]; })), T(0.4)); m.pop(); }      // мешки держат откосы
  // скоба звонка: сам он живой (stagelife.js), проволока от него идёт вниз по наличнику
  m.box(DOOR.BELL[0] - 0.5, H - 0.6, 0.5, DOOR.BELL[0] + 0.5, H + 0.2, 0.9, IRON); m.tube([[DOOR.BELL[0], H, 0.7], [DOOR.BELL[0], H + 0.9, 1.0], [DOOR.BELL[0] - 0.2, H + 1.2, 1.9]], 0.17, 4, IRON); m.tube([[DOOR.BELL[0] + 0.4, H - 0.4, 0.8], [6.9, 24, 0.66], [6.9, 15.4, 0.66]], 0.09, 3, T(0.12)); m.push().move(6.9, 14.9, 0.8).lathe([[0.1, 0.5], [0.34, 0], [0.1, -0.4]], 6, { smooth: true, ...T(0.2) }).pop();
}

// ── ГАРДЕРОБ ── стойка с крючком (пальто на нём живое), прилавок, на нём книга выдачи, раскрытая на той странице: подпись и ниже неё слова той же рукой (theater_stage)
function rackForm(m) {
  const o = T(0.16); m.tube([[0, 0.3, -1.2], [0, 26, -1.2]], 0.42, 6, o); m.lathe([[2.6, 0], [2.6, 0.4], [0.9, 0.9]], 10, { ...o, smooth: true }); m.tube([[-5.2, 23.6, -1.2], [5.2, 23.6, -1.2]], 0.34, 5, o);
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) m.tube([[x, 23.6, -1.1], [x, 23.3, -0.2], [x, 22.7, 0.1], [x, 22.6, 0.6], [x, 23.1, 0.9]], 0.17, 4, o); m.push().move(0, 26, -1.2).lathe([[0.42, 0], [0.5, 0.3], [0, 0.6]], 8, { smooth: true, ...o }).pop();
}
function deskForm(m) {
  const w = 5.6, d = 2.5; m.box(-w, 0, -d, w, 12.4, d, T(0.22)); for (const x of [-3.6, 0, 3.6]) m.box(x - 1.45, 1.4, d, x + 1.45, 10.8, d + 0.16, T(0.28)); m.box(-w - 0.6, 12.4, -d - 0.5, w + 0.6, 13.2, d + 0.6, T(0.36));
  // книга: лежит к тому, кто за прилавком пришёл; правый лист — та самая страница
  m.push().move(-0.6, 13.2, 0.3).rotY(-0.12); m.box(-3.3, 0, -2.1, 3.3, 0.24, 2.1, T(0.12)); const lie = (x, z) => (u, v, n) => [x + u, 0.52 + n, z - v]; for (const s of [-1, 1]) { const id = m.id(); m.poly([[s < 0 ? -3.1 : 0.05, 0.42, 1.95], [s < 0 ? -0.05 : 3.1, 0.42, 1.95], [s < 0 ? -0.05 : 3.1, 0.42, -1.95], [s < 0 ? -3.1 : 0.05, 0.42, -1.95]], { ...BONE, id }); const at = lie(s < 0 ? -3.1 : 0.05, 1.95), o = { ...PAINT.black, id }; if (s < 0) bars(m, at, { ...PAINT.old, id }, { x: 0.3, y: 3.5, w: 2.4, rows: 8, lead: 0.4, t: 0.09, seed: 18, n: 0 }); else { rule(m, at, o, 0.3, 3.3, 2.8, 3.3, 0.05, 0); write(m, at, '1889', o, { pen: 'finger', w: 0.09, h: 0.5, x: 0.35, y: 2.6, n: 0.01, seed: 5 }); { const S = skin(m, at), A = m.st8(o), P = []; for (let i = 0; i <= 40; i++) { const t = i / 40; P.push([0.35 + t * 2.3, 1.95 + Math.sin(t * 31) * 0.3 * (1 - t) + Math.sin(t * 9) * 0.12]); } S.strip(P, () => [0.035, 0.035], 0.01, A); S.strip([[1.9, 1.75], [2.75, 1.62], [0.5, 1.5]], () => [0.03, 0.03], 0.01, A); } write(m, at, 'хранить до востребования', o, { pen: 'finger', w: 0.055, h: 0.26, x: 0.35, y: 0.75, fit: 2.4, n: 0.01, seed: 6 }); } }
  m.tube([[1.0, 0.62, 2.6], [3.9, 0.66, 1.2]], 0.1, 4, T(0.1)); m.pop();
  m.push().move(4.4, 13.2, -0.6); m.lathe([[0.85, 0], [0.95, 0.7], [0.55, 1.1]], 9, { ...T(0.1), smooth: true, cap: 'u' }); m.pop();       // чернильница
}

// ── КАМЕНЬ ──
// ряд: блоки со швом вразбежку; под кромкой сиденья — выемка для пяток; где-то блок выпал; на сиденьях протёрто там, где сидели
function rowsForm(m) {
  const { N, R0, DR, AISLE } = TH, arcs = [[0, AISLE[0][0]], [AISLE[0][1], AISLE[1][0]], [AISLE[1][1], Math.PI]];
  for (let k = 0; k < N; k++) { const r0 = R0 + DR * k, r1 = r0 + DR, h = rowTop(k), hp = k ? rowTop(k - 1) : -6;
    arcs.forEach(([p, q], ai) => { const n = Math.max(2, Math.round((q - p) * (r0 + 4) / 13.5)), cut = i => (i <= 0 ? p : i >= n ? q : p + (q - p) * (i + (hh(i + ai * 9, k, 41) - 0.5) * 0.5) / n);
      for (let s = 0; s < n; s++) { const a0 = cut(s), a1 = cut(s + 1), gone = hh(s + ai * 7, k, 363) < 0.07 && !(ai === 1 && k < 4), id = m.id(), id2 = m.id(), f = Math.max(1, Math.ceil((a1 - a0) / 0.1)), dy = (hh(s, k + ai * 5, 17) - 0.5) * 0.35, top = h + dy;
        for (let i = 0; i < f; i++) { const u = mix(a0, a1, i / f), v = mix(a0, a1, (i + 1) / f);
          if (gone) { m.quad(at3(u, r0 + 1, Math.max(hp, -2)), at3(u, r1, hp + 1.6), at3(v, r1, hp + 1.6), at3(v, r0 + 1, Math.max(hp, -2)), T(0.2, { id })); continue; }
          m.quad(at3(v, r0 + 1.25, hp), at3(u, r0 + 1.25, hp), at3(u, r0 + 0.35, top - 1.3), at3(v, r0 + 0.35, top - 1.3), T(0.33, { id })); m.quad(at3(v, r0 + 0.35, top - 1.3), at3(u, r0 + 0.35, top - 1.3), at3(u, r0 - 0.25, top - 1.05), at3(v, r0 - 0.25, top - 1.05), T(0.08, { id })); m.quad(at3(v, r0 - 0.25, top - 1.05), at3(u, r0 - 0.25, top - 1.05), at3(u, r0 - 0.25, top), at3(v, r0 - 0.25, top), T(0.44, { id: id2 }));
          m.quad(at3(u, r0 - 0.25, top), at3(u, r1, top), at3(v, r1, top), at3(v, r0 - 0.25, top), T(0.54 + 0.08 * hh(s, k, 365), { id: id2 })); }
        if (gone) continue;
        // протёртые места: зал когда-то был полон, и все сидели ровно
        const w = 7.4 / (r0 + 3.4), c0 = Math.ceil((a0 + w * 0.6) / w), c1 = Math.floor((a1 - w * 0.5) / w); for (let c = c0; c <= c1; c++) { const a = c * w; if (hh(c, k, 77) < 0.22) continue; m.poly(Array.from({ length: 8 }, (_, i) => { const t = -i / 8 * TAU; return at3(a + Math.cos(t) * w * 0.36, r0 + 3.3 + Math.sin(t) * 2.3, top + 0.05); }), T(0.43, { id: id2 })); }
        if (hh(s + ai * 3, k, 31) < 0.05 + 0.06 * k) { const a = mix(a0, a1, 0.25 + 0.5 * hh(s, k, 33)), q = (a1 - a0) * 0.3; m.poly(Array.from({ length: 9 }, (_, i) => { const t = -i / 9 * TAU, e = 0.7 + 0.5 * hh(i, s + k, 35); return at3(a + Math.cos(t) * q * e, r1 - 3 + Math.sin(t) * 2.4 * e, top + 0.1); }), T(0.24, { id: m.id() })); } } });      // мох гуще кверху
    // проход: ступень в полряда
    for (const [p, q] of AISLE) { const f = 2, hm = (h + (k ? rowTop(k - 1) : 0)) / 2, rm = r0 - DR / 2, a = m.id(), b = m.id(); for (let i = 0; i < f; i++) { const u = mix(p, q, i / f), v = mix(p, q, (i + 1) / f); for (const [ra, rb, ya, yb, id] of [[rm, r0, k ? rowTop(k - 1) : -6, hm, a], [r0, r1 - DR / 2, hm, h, b]]) { m.quad(at3(v, ra, ya), at3(u, ra, ya), at3(u, ra, yb), at3(v, ra, yb), T(0.36, { id })); m.quad(at3(u, ra, yb), at3(u, rb, yb), at3(v, rb, yb), at3(v, ra, yb), T(0.64, { id })); } } }
    // щёки рядов у входа: стенка уступами, сверху плита
    for (const s of [1, -1]) { const x0 = s * r0, x1 = s * r1, a = Math.min(x0, x1), b = Math.max(x0, x1), y = h + 2.6; m.box(a, -7, TH.Z - 1.6, b, y, TH.Z + 1.3, T(s < 0 ? 0.5 : 0.4)); m.box(a - (s > 0 ? 0.5 : 0), y, TH.Z - 2.1, b + (s < 0 ? 0.5 : 0), y + 0.9, TH.Z + 1.8, T(0.62)); } }
}
// холм за верхним рядом: гребень и скат, у концов дуги сходит на нет; трава торчком
function hillForm(m) {
  const top = TH.R0 + TH.DR * TH.N, h = rowTop(TH.N - 1), prof = [[top, h], [top + 7, h + 10.8], [top + 14.4, h + 14.4], [top + 24, h + 4.8], [top + 33.6, 21.6], [top + 43.2, -3]], N = 30, WR = 0.3, A0 = -WR, A1 = Math.PI + WR, id = m.id(), f = a => (a < 0 ? Math.max(0, 1 + a / WR) : a > Math.PI ? Math.max(0, 1 - (a - Math.PI) / WR) : 1);
  const Q = (a, j) => { const [r, y] = prof[j], k = sm(f(a)); return at3(a, j === 0 && k < 1 ? TH.R0 + (r - TH.R0) * k : r, y * k - 2.4 * (1 - k)); };
  for (let s = 0; s < N; s++) { const a0 = mix(A0, A1, s / N), a1 = mix(A0, A1, (s + 1) / N); for (let j = 0; j < prof.length - 1; j++) m.quad(Q(a0, j), Q(a0, j + 1), Q(a1, j + 1), Q(a1, j), T(j < 2 ? 0.24 : 0.17 + (hh(s, j, 361) - 0.5) * 0.04, { id })); if (a0 < 0 || a1 > Math.PI) m.tri(at3(a0, TH.R0, -2.4), Q(a0, 0), Q(a1, 0), T(0.2, { id })); }
  for (let s = 0; s < 44; s++) { const a = mix(A0, A1, (s + 0.5 + 0.6 * (hh(s, 1, 9) - 0.5)) / 44), p = Q(a, 2), e = 2.4 + 3 * hh(s, 1, 5), t = hh(s, 2, 5) * 3; if (f(a) < 0.6) continue; for (let i = 0; i < 3; i++) { const x = p[0] + (i - 1) * 0.5 * Math.cos(t), z = p[2] + (i - 1) * 0.5 * Math.sin(t); m.tri([x - 0.16, p[1] - 0.6, z], [x + 0.16, p[1] - 0.6, z], [x + (i - 1) * 0.9, p[1] + e * (1 - 0.2 * Math.abs(i - 1)), z + 0.3], T(0.26)); } }
}
// сцена: стенка кладкой, верх — плитами; трещина от края до края; ступеньки со стороны входа
function deckForm(m) {
  const { Z, R, TOP } = TH, P = (a, r, y = TOP) => [Math.cos(a) * r, y, Z + Math.sin(a) * r], n = 14; m.push();
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU; for (const [y0, y1, e] of [[-6, 2.6, 0], [2.6, TOP - 1, 1]]) { const k = Math.floor((i + e) / 2) % 14, id = 2 + k + e * 20; m.quad(P(b, R - 0.5, y0), P(a, R - 0.5, y0), P(a, R - 0.5, y1), P(b, R - 0.5, y1), T(0.34 + 0.08 * hh(k, e, 11), { id })); } m.quad(P(b, R, TOP - 1), P(a, R, TOP - 1), P(a, R), P(b, R), T(0.56, { id: 50 })); m.quad(P(b, R - 0.5, TOP - 1), P(a, R - 0.5, TOP - 1), P(a, R, TOP - 1), P(b, R, TOP - 1), T(0.1, { id: 50 })); }
  const r1 = 15.5; for (let i = 0; i < n; i++) { const a = (i + 0.25 * hh(i, 3, 3)) / n * TAU, b = (i + 1 + 0.25 * hh((i + 1) % n, 3, 3)) / n * TAU, id = m.id(), t = T(0.57 + 0.07 * hh(i, 4, 3), { id }); const L = [P(a, r1)]; for (let q = 0; q <= 4; q++) L.push(P(mix(a, b, q / 4), R)); for (let q = 1; q <= 3; q++) L.push(P(mix(b, a, q / 4), r1)); L.splice(6, 0, P(b, r1)); m.poly(L.reverse(), t); }
  { const A = [0.3, 2.2, 3.9, 5.35], ids = A.map(() => m.id()); for (let i = 0; i < 4; i++) { const a = A[i], b = i < 3 ? A[i + 1] : A[0] + TAU, L = [[0.6, TOP, Z - 0.9]]; for (let q = 0; q <= 8; q++) L.push(P(mix(a, b, q / 8), r1)); m.poly(L.reverse(), T(0.58 + 0.06 * hh(i, 9, 3), { id: ids[i] })); } }
  // трещина поперёк сцены
  { const id = m.id(), L = Array.from({ length: 15 }, (_, i) => { const u = mix(-26.6, 26.6, i / 14), v = -11.4 + 3.2 * Math.sin(i * 1.9) * hh(i, 5, 7) + 2.4 * (hh(i, 6, 7) - 0.5) + 0.1 * u; const [x, z] = stageAt(u, v); return [x, z, 0.16 + 0.3 * hh(i, 7, 7) * Math.sin(i / 14 * Math.PI)]; }); for (let i = 0; i < 14; i++) { const [a, b, w] = L[i], [c, d, v] = L[i + 1]; m.quad([a, TOP + 0.05, b + w], [c, TOP + 0.05, d + v], [c, TOP + 0.05, d - v], [a, TOP + 0.05, b - w], { ...NIGHT, id }); } }
  // протоптано: сорок семь кругов одного спектакля — у каждого места пол светлее
  for (const id of ['burn', 'mute', 'lamp']) { const [x, z] = spotXZ(id); m.poly(Array.from({ length: 12 }, (_, k) => { const t = -k / 12 * TAU, e = 3.1 + 1.1 * hh(k, x, 13); return [x + Math.cos(t) * e, TOP + 0.04, z + Math.sin(t) * e * 0.8]; }), T(0.74, { id: 51 })); }
  { const c = Math.cos(STEPS.a), s = -Math.sin(STEPS.a), at = (d, w, y) => [c * d - s * w, y, Z + s * d + c * w]; for (const [d0, d1, y] of [[R - 1, R + 4.4, 4.16], [R + 4.4, R + 9.2, 2.08]]) { const id = m.id(); m.quad(at(d0, -6.6, y), at(d0, 6.6, y), at(d1, 6.6, y), at(d1, -6.6, y), T(0.6, { id })); m.quad(at(d1, 6.6, -5), at(d1, -6.6, -5), at(d1, -6.6, y), at(d1, 6.6, y), T(0.4, { id: m.id() })); for (const w of [-6.6, 6.6]) m.poly((w > 0 ? [at(d0, w, -5), at(d1, w, -5), at(d1, w, y), at(d0, w, y)] : [at(d1, w, -5), at(d0, w, -5), at(d0, w, y), at(d1, w, y)]), T(0.34)); } }
  m.pop();
}
// подушка на камне: единственное мягкое место в зале — вмятина от того, кто сидел прошлым
function cushionForm(m) {
  const a = SEAT.A, r = TH.R0 + TH.DR * SEAT.ROW + 3.6, y = rowTop(SEAT.ROW) + 0.15, p = at3(a, r, y); m.push().move(...p).rotY(a - Math.PI / 2); const id = m.id(), id2 = m.id(), N = 24, P = (k, e) => { const t = k / N * TAU, c = Math.cos(t), s = Math.sin(t), q = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2); return [c * q * 3.3 * e, s * q * 2.7 * e]; };
  m.loft([[0.05, 0.9], [0.45, 1.02], [0.85, 0.98], [1.12, 0.82], [0.98, 0.5], [0.72, 0.18]].map(([h, e]) => Array.from({ length: N }, (_, k) => { const [x, z] = P(k, e); return [x, h + (e > 0.8 && k % 6 === 3 ? 0.14 : 0), -z]; }).reverse()), { ...T(0.82), id, hatch: 'ring', cap: 'b' });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) m.tube([[x * 3.1, 0.4, z * 2.5], [x * 3.8, 0.2, z * 3.1], [x * 4.0, 0.05, z * 3.5]], u => 0.16 + 0.12 * u, 4, { ...T(0.3), id: id2 }); m.pop();
}
// афиша у дорожки — та же: название стёрто, «...каждый вечер. и ещё бесчисленное число раз.», в углу штамп, поверх — полоска; только в рост человека
function posterForm(m, g) {
  const { x, z, yaw, k } = POSTER_AT; m.push().move(x, g(x, z) - 0.6, z).rotY(yaw).scale(K * k).move(19.75, 0, 1);
  { const z = -1; for (const x of [-26.5, -13]) m.box(x - 0.4, -2, z - 0.4, x + 0.4, 12, z + 0.4, T(0.14));
    m.box(-28, 6.2, z - 0.5, -11.5, 29, z + 0.3, T(0.2)); const at = (u, v, n) => [-27 + u, 10 + v, z + 0.3 + n], id = m.id(), S = paper(m, at, { x: 0.5, y: 0.4, w: 13.5, h: 17.6, seed: 202, torn: 0.4, rot: 0.01, o: { ...PAINT.paper, id }, miss: 'ne', part: 0.12 }), o = { ...PAINT.black, id };
    frame(m, S, o, 0.6, 0.6, 12.3, 16.4, 0.2); { const q = skin(m, S), A = m.st8({ ...PAINT.old, id }), R = rnd(9); for (let i = 0; i < 60; i++) q.bit(1.8 + 10 * R(), 12.6 + 2.6 * R(), 0.5 + 1.2 * R(), 0.12 + 0.2 * R(), 0.03, A); }        // название стёрто
    rule(m, S, o, 2, 11.6, 11.6, 11.6, 0.16); const y = stack(m, S, o, { x: 1.4, y: 10.8, w: 10.8, gap: 0.5 }, [['...каждый вечер.', 'book', 1.25], ['и ещё', 'book', 1.05], ['бесчисленное', 'fat', 1.5, { fit: true }], ['число раз.', 'book', 1.25]]); rule(m, S, o, 2, y, 11.6, y, 0.16); bars(m, S, o, { x: 1.8, y: y - 1, w: 10, rows: 2, seed: 5 });
    TOWN_INK.theater(m, { S, id });
    { const q = m.id(), Z = paper(m, S, { x: -1.2, y: 1.1, w: 14.6, h: 2.6, seed: 203, torn: 0.3, rot: 0.05, n: 0.08, o: { ...PAINT.white, id: q } }); setType(m, Z, 'актуально', { ...PAINT.red, id: q }, { face: 'poster', h: 1.35, x: 7.3, y: 0.7, align: 'c', n: 0.02, track: 0.06 }); } }
  m.pop();
}
// вещь на своём месте сцены: поставить оси
export const onStage = (m, id, y = TH.TOP) => { const [x, z] = spotXZ(id); return m.push().move(x, y, z).rotY(spotYaw(id)); };

// ── МЕСТО ЦЕЛИКОМ ── неподвижное: камень, холм, дверь, гардероб, афиша, подушка. opt.live — живое (люди, стулья, чайник, фонарь, пальто) кладёт кадр: stagelife.js
export function buildStone(m, g = () => 0) {
  const G = (x, z) => g(x / K, z / K) * K; m.push().scale(1 / K); rowsForm(m); hillForm(m); deckForm(m); cushionForm(m); onStage(m, 'door'); doorForm(m); m.pop(); onStage(m, 'kettle'); primusForm(m); m.pop();
  m.push().move(COAT.x, G(COAT.x, COAT.z), COAT.z).rotY(COAT.yaw); rackForm(m); m.pop(); m.push().move(DESK.x, G(DESK.x, DESK.z), DESK.z).rotY(DESK.yaw); deskForm(m); m.pop(); posterForm(m, G); m.pop(); return m;
}
export { spline };
