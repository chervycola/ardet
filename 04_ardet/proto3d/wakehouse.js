// ═══════════════════════════════════════
// ДОМ ПРОБУЖДЕНИЯ В ОБЪЁМЕ — настоящий изнутри (слово автора 12.12: «проработай подробно комнату пробуждения,
// дверь, пасхалки и связь с концепциями»; разбор — weave/WAKE_ROOM_2026-12-12.md; канон — weave/HOUSE.md,
// world/house.js, render/house.js). Снаружи — как был: единственный целый дом квартала, дверь посередине, два тёмных
// окна, труба холодная. Внутри — две комнаты, как в игре: комната (две кровати у стены, между ними под окном табурет
// с журналом, изразцовая печь, от снятой рамы светлый прямоугольник и гвоздь) и сени (два пустых крючка, ботинки
// у порога, дверь на улицу). Дверь настоящая: открывается, за ней — городок.
// Меры — в точках формы; строка таблицы ставит дом вдвое крупнее (как и раньше): странник ростом 12 таких точек.
// Оси: x — вправо, если смотреть с улицы (на восток), y — вверх, z — к улице (на юг); начало — середина фасада у земли.
// ═══════════════════════════════════════
import { PAINT, handLines, skin, rnd } from './ink.js';
import { C, spline } from './mesh.js';
import { T, hh, BONE_D, NIGHT, RED_S } from './models.js';

const SHADE = { tone: 0, code: C.NIGHT, emis: 0 };
const STONE = (v = 0, more) => T(0.5 + v, more);
const glow = (a, more) => ({ tone: 0.32, code: C.GROUND, emis: a, id: 0, ...more });   // свет растром поверх пола: контура нет (render.js); огонёк идущего его не гасит
const R = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });   // нутро дома — растром по свету, как земля пробы: свет огонька спадает плавно

// ── меры дома ──
export const HS = {
  W: 18, D: 30, H: 22, RH: 14,                           // полуширина, глубина, стена, подъём крыши
  FL: 0.6, CH: 17,                                       // пол (вровень с порогом), потолок
  DOOR: { x0: -4, x1: 4, y1: 14 },                       // дверь на улицу — посередине фасада
  WIN_Y: [7, 14], WIN_S: [[-14, -7], [7, 14]],           // окна фасада: по высоте — глаз стоящего посередине
  WIN_N: [-7, 0],                                        // окно комнаты — в дальней стене, между кроватями
  SENI: { x0: -5.5, z0: -9.5 },                          // сени: от x0 до восточной стены, от z0 до фасада
  GAP: [-5.5, 0.5], GAP_Y: 13.2,                         // проём из комнаты в сени — в их северной стенке
  BED: { x0: -15.5, x1: -9.5, z0: -29, z1: -15.5 },      // своя
  BED2: { x0: 4.8, x1: 10.8, z0: -29, z1: -15.5 },       // вторая: застелена и холодна
  STOOL: { x: -3.5, z: -26.4 },
  STOVE: { x0: 11, x1: 17, z0: -16, z1: -10, h: 13 },      // под трубой с рисунка дома снаружи
  SEAT: { x: -9.1, z: -22 },                             // где просыпаешься: на краю своей кровати
  BOOTS: { x: 6.2, z: -3.4 },
  FRAME: { x0: 1.0, x1: 4.2, y0: 9.4, y1: 14.2 },        // от снятой рамы — между окном и второй кроватью, как в рисунке игры
};
const IN = { x0: -17, x1: 17, z0: -29, z1: -1 };         // нутро: от стены до стены
export const HOUSE_ROOM = [IN.x0 - 0.5, IN.z0 - 0.5, IN.x1 + 0.5, IN.z1 + 0.5];   // комната вместе со стенами: в красный полдень она своя, а за стеклом — красное (main.js)

// где идущий — в доме ли (точка в мерах формы): нутро и порог в створе двери
export function houseInside(x, z) {
  if (x > IN.x0 && x < IN.x1 && z > IN.z0 && z < IN.z1) return true;
  return x > HS.DOOR.x0 && x < HS.DOOR.x1 && z >= IN.z1 && z < 0.2;
}
// пол под ногами: в доме и на пороге — свой, вровень; дальше — земля
export function houseFloor(x, z) {
  if (x > IN.x0 - 0.5 && x < IN.x1 + 0.5 && z > IN.z0 - 0.5 && z <= 0.2) return HS.FL;
  if (Math.abs(x) < 6 && z > 0 && z < 2.1) return HS.FL;
  return undefined;
}
// упоры (в мерах формы): стены с отступом — глаз в стену не входит; проёмы открыты; мебель.
// Дверь — отдельный упор (DOOR_BLOCK): держит, пока закрыта
const PAD = 1.6;
export const HOUSE_BLOCKERS = [
  [-18.5, 18.5, -30.5, IN.z0 + PAD], [-18.5, IN.x0 + PAD, -30.5, 0.5], [IN.x1 - PAD, 18.5, -30.5, 0.5],          // север, запад, восток
  [-18.5, HS.DOOR.x0 - 0.2, IN.z1 - PAD, 0.5], [HS.DOOR.x1 + 0.2, 18.5, IN.z1 - PAD, 0.5],                        // фасад по сторонам двери
  [HS.SENI.x0 - 0.5 - PAD, HS.GAP[0], HS.SENI.z0 - 0.5 - PAD, HS.SENI.z0 + PAD],                                  // угол сеней у проёма
  [HS.SENI.x0 - 0.5 - PAD, HS.SENI.x0 + PAD, HS.SENI.z0 + PAD, IN.z1 - PAD],                                      // западная стенка сеней
  [HS.GAP[1] - 0.4, 18.5, HS.SENI.z0 - 0.5 - PAD, HS.SENI.z0 + PAD],                                              // северная стенка сеней, за проёмом
  [HS.BED.x0, HS.BED.x1, HS.BED.z0, HS.BED.z1], [HS.BED2.x0, HS.BED2.x1, HS.BED2.z0, HS.BED2.z1],
  [HS.BED2.x1, 18.5, -30.5, HS.STOVE.z0 + 0.2],                                                                    // тёмный угол за второй кроватью и печью
  [HS.STOVE.x0 - 0.5, 18.5, HS.STOVE.z0 - 0.5, HS.STOVE.z1 + 0.5],
  [HS.STOOL.x, HS.STOOL.z, 2.1],                                                                                    // табурет — кругом
];
export const DOOR_BLOCK = [HS.DOOR.x0 - 0.2, HS.DOOR.x1 + 0.2, -1.4, 0.4];
export const HOUSE_CLEAR = [-21, 21, -33, 5];
// ── у порога — без карточек квартала (Д3 критики 22.12) ──
// Вещи квартала вокруг дома (огрызок стены, печная труба, мёртвый фонарь, дверная арка) стоят плоскими рисунками: в 25 ед. от двери
// одна точка такого рисунка — 20–30 точек кадра, с ребра он сходит в линию; и это первая вещь в первом кадре под открытым небом.
// Пока они не собраны формами, там, где к ним подходят вплотную в первую минуту, их нет: ближе R ед. к двери и к первым PATH ед.
// прямой от двери к костру. И там, куда из двери смотрят: дверь выходит на юг, а не к костру, — ближе SIDE ед. к первым AXIS ед.
// её оси (проверка сведённого 23.12: посреди первого кадра снаружи стояли фонарь в 133 ед. и огрызок стены в 198). Дальше карточка
// — не выше шестой доли кадра. Зона отдельная — поляну дома (HOUSE_CLEAR) не растягиваем: по ней стирается нарисованный двор
// и прячутся деревья. Слов осмотра и света у этих вещей нет — ничего не теряется. Точки — в мерах карты мира (x, y)
export const DOOR_FREE = { R: 110, PATH: 120, AXIS: 200, SIDE: 70 };
export function doorFree(x, y, door, fire) {
  const dx = x - door[0], dy = y - door[1], ux = fire[0] - door[0], uy = fire[1] - door[1], L = Math.hypot(ux, uy) || 1;
  const t = Math.max(0, Math.min(DOOR_FREE.PATH, (dx * ux + dy * uy) / L));                   // ближайшая точка первых шагов пути
  return Math.hypot(dx - ux / L * t, dy - uy / L * t) < DOOR_FREE.R || Math.hypot(dx, dy - Math.max(0, Math.min(DOOR_FREE.AXIS, dy))) < DOOR_FREE.SIDE;
}
// порог — ступень перед дверью (её брус в buildWakeHouse — те же числа), в мерах формы: [x0, x1, z0, z1]. Из-под неё
// выходит тропа к костру (doortrail.js): брус ступени стоит на земле и закрывает круглый торец полотна
export const HOUSE_STEP = [-6, 6, 0, 2];
export const HOUSE_HOLE = [[IN.x0 - 0.6, IN.z0 - 0.6], [IN.x1 + 0.6, IN.z0 - 0.6], [IN.x1 + 0.6, -0.4], [IN.x0 - 0.6, -0.4]];   // земля под домом вырезана: пол свой

// ── стена с проёмами: ряд клеток между границами проёмов; наружная половина — камень, внутренняя — обои ──
// along 'x': стена тянется по x, толщина — от zo (наружная грань) к zi (внутренняя); along 'z' — по z, xo/xi
function slab(m, along, a0, a1, y0, y1, o, i, holes, inkOut, inkIn) {
  const cut = (lo, hi, k0, k1) => [...new Set([lo, hi, ...holes.flatMap(h => [h[k0], h[k1]])])].filter(v => v >= lo && v <= hi).sort((p, q) => p - q);
  const as = cut(a0, a1, 'a0', 'a1'), ys = cut(y0, y1, 'y0', 'y1'), mid = (o + i) / 2, io = { ...inkOut, id: inkOut.id ?? m.id() }, ii = { ...inkIn, id: inkIn.id ?? m.id() };
  for (let p = 0; p < as.length - 1; p++) for (let q = 0; q < ys.length - 1; q++) {
    const ca = (as[p] + as[p + 1]) / 2, cy = (ys[q] + ys[q + 1]) / 2;
    if (holes.some(h => ca > h.a0 && ca < h.a1 && cy > h.y0 && cy < h.y1)) continue;
    for (const [u, v, ink] of [[o, mid, io], [mid, i, ii]]) {
      if (along === 'x') m.box(as[p], ys[q], Math.min(u, v), as[p + 1], ys[q + 1], Math.max(u, v), ink);
      else m.box(Math.min(u, v), ys[q], as[p], Math.max(u, v), ys[q + 1], as[p + 1], ink);
    }
  }
}
// обои выцвели: редкий узор светлее поля; панель снизу темнее, плинтус. Грань — лицом в комнату
// face: 'n' — северная стена (смотрит на юг), 's', 'w', 'e'; a0…a1 — вдоль стены; at — где стоит грань
export function paper(m, face, a0, a1, at, seed, skip = () => false) {
  const { FL, CH } = HS, d = face === 'n' || face === 'w' ? 0.03 : -0.03, id = m.id();
  const q = (u0, v0, u1, v1, ink) => {
    if (face === 'n' || face === 's') m.quad([u0, v0, at + d], [u1, v0, at + d], [u1, v1, at + d], [u0, v1, at + d], ink);
    else m.quad([at + d, v0, u0], [at + d, v0, u1], [at + d, v1, u1], [at + d, v1, u0], ink);
  };
  q(a0, FL, a1, FL + 0.7, R(0.16, { id: m.id() })); q(a0, FL + 0.7, a1, FL + 4.6, R(0.28, { id })); q(a0, FL + 4.6, a1, FL + 4.85, R(0.16, { id: m.id() }));   // плинтус, панель, её край
  const pid = m.id();
  for (let y = FL + 6; y < CH - 1; y += 2.2) for (let a = a0 + 1 + ((Math.round(y * 10) % 44) ? 1.1 : 0); a < a1 - 0.6; a += 3.3) {
    if (hh(Math.round(a * 10), Math.round(y * 10), seed) < 0.3 || skip(a, y)) continue;                              // узор выцвел местами
    q(a - 0.16, y - 0.16, a + 0.16, y + 0.16, R(0.78, { id: pid }));
  }
}

// груда одеяла на своей кровати: сетка N×M над простынёй, у ног; точка (i, j) — в осях формы
const HEAP = { N: 6, M: 7 };
function heapPoint(i, j) {
  const { x0, x1, z1 } = HS.BED, { N, M } = HEAP, bx0 = x0 + 0.3, bx1 = x1 - 0.2, bz0 = z1 - 6.4, bz1 = z1 - 0.6;
  const h = i === 0 || j === 0 || j === M ? 0.06 : 0.3 + 0.95 * hh(i, j, 17) * (0.55 + 0.45 * Math.sin(j * 1.9 + i * 0.7)) + (i === N ? 0.25 : 0);
  return [bx0 + (bx1 - bx0) * i / N + (hh(i, j, 5) - 0.5) * 0.3, HS.FL + 3.42 + Math.max(0.03, h), bz0 + (bz1 - bz0) * j / M + (hh(i, j, 6) - 0.5) * 0.4];
}
const heapTris = (i, j) => { const P = heapPoint; return [[P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], [P(i, j + 1), P(i + 1, j), P(i, j)]]; };
// ── кровать: железная рама, изголовье прутьями у стены, матрас; made — застелена туго, иначе — смята ──
export function bed(m, B, made) {
  const { x0, x1, z0, z1 } = B, F = HS.FL, iron = T(0.16), id = m.id();
  for (const [x, z] of [[x0, z0], [x1 - 0.5, z0], [x0, z1 - 0.5], [x1 - 0.5, z1 - 0.5]]) m.box(x, F, z, x + 0.5, F + (z === z0 ? 6.6 : 3.8), z + 0.5, { ...iron, id });   // стойки: у изголовья выше
  m.box(x0, F + 1.7, z0 + 0.3, x1, F + 2.4, z1 - 0.2, T(0.2, { id }));                                              // рама
  m.box(x0, F + 6.1, z0, x1, F + 6.6, z0 + 0.5, { ...iron, id }); m.box(x0, F + 3.4, z0, x1, F + 3.8, z0 + 0.5, { ...iron, id });   // изголовье: перекладины
  for (let k = 1; k < 5; k++) m.box(x0 + k * 1.2 - 0.12, F + 3.8, z0 + 0.13, x0 + k * 1.2 + 0.12, F + 6.1, z0 + 0.37, { ...iron, id });   // прутья
  m.box(x0, F + 3.3, z1 - 0.5, x1, F + 3.8, z1, { ...iron, id });                                                   // изножье
  m.box(x0 + 0.25, F + 2.4, z0 + 0.5, x1 - 0.25, F + 3.4, z1 - 0.55, T(0.6));                                       // матрас под простынёй
  if (made) {
    m.box(x0 + 0.7, F + 3.4, z0 + 0.8, x1 - 0.7, F + 4.25, z0 + 3.5, T(0.8));                                       // подушка взбита
    const bid = m.id();
    m.box(x0 + 0.2, F + 3.4, z0 + 4, x1 - 0.2, F + 3.8, z1 - 0.55, T(0.22, { id: bid }));                           // одеяло — туго, без складки
    m.box(x0 + 0.2, F + 3.8, z0 + 4, x1 - 0.2, F + 3.86, z0 + 5.3, T(0.78));                                        // отворот простыни — ровной полосой
    for (const x of [x0 + 0.2, x1 - 0.32]) m.box(x, F + 2.5, z0 + 4, x + 0.12, F + 3.4, z1 - 0.6, T(0.3, { id: bid }));   // подоткнуто
  } else {
    m.box(x0 + 0.7, F + 3.4, z0 + 0.8, x1 - 0.7, F + 4.05, z0 + 3.6, T(0.7));                                       // подушка
    m.quad([x0 + 2, F + 4.06, z0 + 1.5], [x1 - 2, F + 4.06, z0 + 1.5], [x1 - 2.2, F + 4.06, z0 + 3], [x0 + 2.2, F + 4.06, z0 + 3], T(0.58, { id: m.id() }));   // вмятина — ещё помнит голову
    // одеяло сбито к ногам: мятая груда — складки поперёк кровати, у каждой свой номер (ребро складки — линией);
    // край лежит на простыне, угол свесился с края; где сидел — простыня голая
    const { N, M } = HEAP, P = heapPoint;
    for (let j = 0; j < M; j++) { const id = m.id();
      for (let i = 0; i < N; i++) { const o = T(0.5 + ((i + j) % 2) * 0.06, { id }); for (const t of heapTris(i, j)) m.tri(...t, o); } }
    { const id = m.id(), o = T(0.46, { id });                                                                         // свесилось с края: полотнище вниз, к полу — углом
      for (let j = 2; j < 5; j++) { const a = P(N, j), b = P(N, j + 1); m.quad([a[0] + 0.25, F + 1.2 - (j === 3 ? 0.7 : 0), a[2]], [b[0] + 0.25, F + 1.2 - (j === 2 ? 0.7 : 0), b[2]], b, a, o); } }
    for (const [zz, w] of [[-24.6, 2.4], [-22.9, 3.1]]) m.box(x1 - 0.3 - w, F + 3.4, zz, x1 - 0.3, F + 3.44, zz + 0.12, T(0.44, { id: m.id() }));   // простыня сбита — складки
  }
}
// табурет, на нём журнал: тёмная обложка, этикетка пустая; закладка — единственный красный в доме. journal: false — без журнала: в падении «на полях» его листает marginfall.js.
// LAID.by — что лежит вместо закладки после такого падения: она сдвинута, и рядом огрызок карандаша (marginfall.js journalAfter; ставит main.js)
export const LAID = { by: null };
export function stool(m, { journal = true } = {}) {
  const { x, z } = HS.STOOL, F = HS.FL, id = m.id();
  for (const [dx, dz] of [[-1.3, -1.3], [1.0, -1.3], [-1.3, 1.0], [1.0, 1.0]]) m.box(x + dx, F, z + dz, x + dx + 0.3, F + 3, z + dz + 0.3, T(0.2, { id }));
  m.box(x - 1.2, F + 1.2, z - 0.1, x + 1.2, F + 1.4, z + 0.1, T(0.2, { id })); m.box(x - 1.5, F + 3, z - 1.5, x + 1.5, F + 3.3, z + 1.5, T(0.34));
  if (!journal) return; const jid = m.id(), y = F + 3.3;
  m.box(x - 1.15, y, z - 0.95, x + 1.05, y + 0.5, z + 0.85, T(0.13, { id: jid }));                                   // журнал закрыт
  m.box(x - 1.05, y + 0.08, z + 0.85, x + 0.95, y + 0.42, z + 0.9, { ...BONE_D, id: jid }); m.box(x + 1.05, y + 0.08, z - 0.85, x + 1.1, y + 0.42, z + 0.75, { ...BONE_D, id: jid });   // обрез страниц
  m.quad([x - 0.75, y + 0.51, z + 0.35], [x + 0.25, y + 0.51, z + 0.35], [x + 0.25, y + 0.51, z - 0.2], [x - 0.75, y + 0.51, z - 0.2], T(0.36, { id: jid }));   // этикетка — пустая
  if (LAID.by) { LAID.by(m); return; } const rid = m.id();
  m.box(x + 0.5, y + 0.2, z + 0.85, x + 0.68, y + 0.26, z + 1.52, { ...RED_S, id: rid }); m.box(x + 0.5, y - 0.9, z + 1.5, x + 0.68, y + 0.26, z + 1.56, { ...RED_S, id: rid });   // закладка свисает с края
}
// изразцовая печь: холодная; плитка рядами, карниз, чугунная дверца; зола у дверцы — старая
export function stove(m) {
  const { x0, x1, z0, z1, h } = HS.STOVE, F = HS.FL, id = m.id();
  m.box(x0 - 0.3, F, z0 - 0.3, x1, F + 0.9, z1, T(0.4)); m.box(x0, F + 0.9, z0, x1, F + h, z1, T(0.7, { id }));
  m.box(x0 - 0.4, F + h, z0 - 0.4, x1, F + h + 0.8, z1, T(0.8)); m.box(x0 + 1.5, F + h + 0.8, z0 + 1.5, x1 - 1.2, HS.CH, z1 - 1.5, T(0.56));   // карниз; ход в трубу
  const gid = m.id(), line = { ...T(0.3), id: gid };
  for (let k = 1; k < 4; k++) { m.box(x0 - 0.04, F + 0.9, z0 + k * 1.5 - 0.05, x0, F + h, z0 + k * 1.5 + 0.05, line); m.box(x0 + k * 1.5 - 0.05, F + 0.9, z0 - 0.04, x0 + k * 1.5 + 0.05, F + h, z0, line); }   // швы плитки
  for (let y = F + 2.4; y < F + h; y += 1.5) { m.box(x0 - 0.04, y - 0.05, z0, x0, y + 0.05, z1, line); m.box(x0, y - 0.05, z0 - 0.04, x1, y + 0.05, z0, line); }
  const dz0 = z0 + 1.8, dz1 = z1 - 1.8, did = m.id();
  m.box(x0 - 0.2, F + 1.5, dz0, x0, F + 4.7, dz1, T(0.14, { id: did })); m.box(x0 - 0.24, F + 1.8, dz0 + 0.3, x0 - 0.2, F + 4.4, dz1 - 0.3, { ...SHADE, id: did });   // дверца, темно
  for (let k = 1; k < 4; k++) m.box(x0 - 0.28, F + 2.1, dz0 + 0.3 + k * 0.45, x0 - 0.24, F + 3.4, dz0 + 0.42 + k * 0.45, T(0.24, { id: did }));   // решётка
  m.box(x0 - 0.3, F + 3.9, dz1 - 0.55, x0 - 0.24, F + 4.1, dz1 - 0.35, { ...BONE_D, id: did });                     // засов
  const aid = m.id();
  for (let k = 0; k < 8; k++) { const ax = x0 - 0.7 - hh(k, 2, 9) * 1.6, az = dz0 - 0.4 + hh(k, 3, 9) * 3; m.box(ax, F, az, ax + 0.22, F + 0.07, az + 0.22, { ...BONE_D, tone: 0.6, id: aid }); }   // зола
}
// окно: проём в стене уже есть; здесь рама светлее, переплёт крестом, подоконник. inward — куда лицом рама (+1 — на юг)
export function windowFrame(m, x0, x1, z, inward, sill) {
  const [y0, y1] = HS.WIN_Y, zf = z + inward * 0.02, id = m.id(), f = T(0.6, { id });
  m.box(x0 - 0.4, y0 - 0.4, Math.min(zf, zf + inward * 0.15), x1 + 0.4, y0, Math.max(zf, zf + inward * 0.15), f); m.box(x0 - 0.4, y1, Math.min(zf, zf + inward * 0.15), x1 + 0.4, y1 + 0.4, Math.max(zf, zf + inward * 0.15), f);
  m.box(x0 - 0.4, y0, Math.min(zf, zf + inward * 0.15), x0, y1, Math.max(zf, zf + inward * 0.15), f); m.box(x1, y0, Math.min(zf, zf + inward * 0.15), x1 + 0.4, y1, Math.max(zf, zf + inward * 0.15), f);
  const zm = z - inward * 0.5, bar = T(0.16, { id: m.id() }), xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;                 // переплёт — в толще стены
  m.box(xm - 0.15, y0, zm - 0.12, xm + 0.15, y1, zm + 0.12, bar); m.box(x0, ym - 0.15, zm - 0.12, x1, ym + 0.15, zm + 0.12, bar);
  if (sill) m.box(x0 - 0.6, y0 - 0.75, Math.min(z, z + inward * 0.9), x1 + 0.6, y0 - 0.4, Math.max(z, z + inward * 0.9), T(0.72));
}

// ── дом: стены с проёмами, крыша, труба; нутро — пол, потолок, сени, вещи. Земля под домом вырезана (HOUSE_HOLE) ──
// opt.live — дверь, ботинки, следы и полоса света из-под двери собираются живой частью (liveWakeHouse)
export function buildWakeHouse(m, g = () => 0, opt = {}) {
  const { W, D, H, RH, FL, CH, DOOR, WIN_Y, WIN_S, WIN_N, SENI, GAP, GAP_Y } = HS, wall0 = T(0.62), in0 = R(0.5);
  const doorH = { a0: DOOR.x0, a1: DOOR.x1, y0: -2, y1: DOOR.y1 }, winS = WIN_S.map(([a0, a1]) => ({ a0, a1, y0: WIN_Y[0], y1: WIN_Y[1] })), winN = { a0: WIN_N[0], a1: WIN_N[1], y0: WIN_Y[0], y1: WIN_Y[1] };
  // стены: фасад (дверь, два окна), дальняя (окно комнаты), боковые глухие; низ — ниже земли: дом стоит на склоне
  slab(m, 'x', -W, W, -2, H, 0, -1, [doorH, ...winS], wall0, in0);
  slab(m, 'x', -W, W, -2, H, -D, -D + 1, [winN], T(0.5), in0);
  slab(m, 'z', -D, 0, -2, H, -W, -W + 1, [], T(0.5), in0); slab(m, 'z', -D, 0, -2, H, W, W - 1, [], T(0.44), in0);
  for (const [a, b] of [[-W, DOOR.x0], [DOOR.x1, W]]) m.box(a, -2, 0, b, 4, 0.12, T(0.34));                           // цоколь потемнее
  { const id = m.id();                                                                                              // швы кладки по лицу: ряды по четыре
    for (let y = 8; y < H; y += 4) { let x = -W; for (const h of [doorH, ...winS].filter(q => q.y0 < y && q.y1 > y).sort((p, q) => p.a0 - q.a0)) { if (h.a0 - 1 > x) m.box(x, y - 0.12, 0, h.a0 - 1, y + 0.12, 0.06, { ...T(0.34), id }); x = h.a1 + 1; } if (x < W) m.box(x, y - 0.12, 0, W, y + 0.12, 0.06, { ...T(0.34), id }); } }
  for (const [x0, x1] of WIN_S) { const id = m.id(), f = T(0.56, { id }), [y0, y1] = WIN_Y;                           // окна фасада снаружи: рама пеплом, отлив
    m.box(x0 - 1, y0 - 1, 0, x1 + 1, y0, 0.3, f); m.box(x0 - 1, y1, 0, x1 + 1, y1 + 1, 0.3, f); m.box(x0 - 1, y0, 0, x0, y1, 0.3, f); m.box(x1, y0, 0, x1 + 1, y1, 0.3, f);
    m.box(x0 - 1.2, y0 - 1.7, 0, x1 + 1.2, y0 - 1, 0.9, T(0.78)); windowFrame(m, x0, x1, -1, -1, true); }
  windowFrame(m, WIN_N[0], WIN_N[1], -D + 1, 1, true);                                                              // окно комнаты: рама, переплёт, подоконник
  { const id = m.id(), f = T(0.16, { id });                                                                         // косяки двери — тёмные; порог
    m.box(DOOR.x0 - 0.5, 0, 0, DOOR.x0, DOOR.y1 + 0.5, 0.2, f); m.box(DOOR.x1, 0, 0, DOOR.x1 + 0.5, DOOR.y1 + 0.5, 0.2, f); m.box(DOOR.x0 - 0.5, DOOR.y1, 0, DOOR.x1 + 0.5, DOOR.y1 + 0.5, 0.2, f); }
  m.box(-6, -2, 0, 6, FL, 2, T(0.68));
  // крыша: скат к улице и скат назад, черепица рядами; щипцы по бокам; конёк; труба холодная — над печью
  for (const s of [1, -1]) { const id0 = m.id(), n = 7;
    for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, P = u => [H - 0.6 + (RH + 0.6) * u, s > 0 ? 2.2 - (D / 2 + 2.2) * u : -D - 2.2 + (D / 2 + 2.2) * u];
      const [y0, z0] = P(u0), [y1, z1] = P(u1), o = T(k % 2 ? 0.1 : 0.15, { id: (id0 + k) % 250 + 1 });
      s > 0 ? m.quad([-W - 1, y0, z0], [W + 1, y0, z0], [W + 1, y1, z1], [-W - 1, y1, z1], o) : m.quad([W + 1, y0, z0], [-W - 1, y0, z0], [-W - 1, y1, z1], [W + 1, y1, z1], o); } }
  for (const sx of [-1, 1]) { const x = sx * W; sx < 0 ? m.tri([x, H, -D], [x, H, 0], [x, H + RH, -D / 2], T(0.5)) : m.tri([x, H, 0], [x, H, -D], [x, H + RH, -D / 2], T(0.44)); }
  m.box(-W - 1, H + RH - 0.3, -D / 2 - 0.5, W + 1, H + RH + 0.5, -D / 2 + 0.5, T(0.22));
  { const cx = (HS.STOVE.x0 + HS.STOVE.x1) / 2, cz = (HS.STOVE.z0 + HS.STOVE.z1) / 2; m.box(cx - 2.5, H + 4, cz - 2.5, cx + 2.5, H + RH + 6, cz + 2.5, STONE(-0.14)); m.box(cx - 3.3, H + RH + 6, cz - 3.3, cx + 3.3, H + RH + 7, cz + 3.3, T(0.16)); }
  for (let k = 0; k < 9; k++) { const x = -W + hh(k, 1, 5) * 2 * W; if (Math.abs(x) < 7) continue; m.box(x, g(x, 2) - 0.2, 1 + hh(k, 2, 5) * 3, x + 1.2, g(x, 2) + 0.7, 2 + hh(k, 2, 5) * 3, STONE(k % 3 ? -0.1 : 0.06)); }   // щебень у подошвы

  // ── нутро ──
  // пол: доски вдоль дома, у каждой свой номер (швы — линией); потолок — доски темнее
  for (let z = IN.z0, k = 0; z < 0; z += 2, k++) m.quad([IN.x0, FL, Math.min(0, z + 2)], [IN.x1, FL, Math.min(0, z + 2)], [IN.x1, FL, z], [IN.x0, FL, z], R(k % 2 ? 0.56 : 0.62, { id: floorId(z + 1) }));
  { const id = m.id(); m.quad([IN.x0, CH, IN.z0], [IN.x1, CH, IN.z0], [IN.x1, CH, IN.z1], [IN.x0, CH, IN.z1], R(0.34, { id })); for (let z = IN.z0 + 4; z < IN.z1; z += 4) m.box(IN.x0, CH - 0.06, z - 0.06, IN.x1, CH, z + 0.06, R(0.16, { id: m.id() })); }
  // сени: стенка от комнаты (западная и северная, в северной — проём), доски без обоев
  { const sid = m.id(), ink = R(0.44, { id: sid });
    m.box(SENI.x0 - 0.5, FL, SENI.z0 - 0.5, SENI.x0, CH, IN.z1, ink);
    m.box(SENI.x0 - 0.5, FL, SENI.z0 - 0.5, GAP[0], CH, SENI.z0, ink); m.box(GAP[1], FL, SENI.z0 - 0.5, IN.x1, CH, SENI.z0, ink); m.box(GAP[0], GAP_Y, SENI.z0 - 0.5, GAP[1], CH, SENI.z0, ink);
    const jid = m.id(); for (const x of [GAP[0], GAP[1] - 0.3]) m.box(x, FL, SENI.z0 - 0.62, x + 0.3, GAP_Y, SENI.z0 + 0.12, T(0.2, { id: jid })); m.box(GAP[0], GAP_Y - 0.3, SENI.z0 - 0.62, GAP[1], GAP_Y, SENI.z0 + 0.12, T(0.2, { id: jid })); }   // наличник проёма
  // обои комнаты: дальняя стена, западная, фасадная (до сеней), восточная за печью; стенка сеней со стороны комнаты
  const inWin = (x0, x1) => (a, y) => a > x0 - 0.9 && a < x1 + 0.9 && y > WIN_Y[0] - 1.2 && y < WIN_Y[1] + 0.9;
  paper(m, 'n', IN.x0, IN.x1, IN.z0, 3, (a, y) => inWin(...WIN_N)(a, y) || (a > HS.FRAME.x0 - 0.5 && a < HS.FRAME.x1 + 0.5 && y > HS.FRAME.y0 - 0.5));
  paper(m, 'w', IN.z0, IN.z1, IN.x0, 5); paper(m, 'e', IN.z0, SENI.z0 - 0.5, IN.x1, 7);
  paper(m, 's', IN.x0, SENI.x0 - 0.5, IN.z1, 9, inWin(...WIN_S[0])); paper(m, 's', GAP[1], IN.x1, SENI.z0 - 0.5, 11); paper(m, 'e', SENI.z0 - 0.5, IN.z1, SENI.x0 - 0.5, 13);
  // от снятой рамы — прямоугольник светлее обоев; гвоздь остался
  { const { x0, x1, y0, y1 } = HS.FRAME, z = IN.z0 + 0.05, id = m.id();
    m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], R(0.62, { id })); m.box(x0, y1 - 0.12, IN.z0, x1, y1, z + 0.02, R(0.74, { id })); m.box(x0, y0, IN.z0, x0 + 0.12, y1, z + 0.02, R(0.74, { id }));
    m.box((x0 + x1) / 2 - 0.07, y1 + 0.5, IN.z0, (x0 + x1) / 2 + 0.07, y1 + 0.9, IN.z0 + 0.45, T(0.1)); }
  // сени: два пустых крючка
  for (const x of [3, 5.6]) { const id = m.id(), o = T(0.14, { id }), z = SENI.z0; m.box(x - 0.09, 11.5, z, x + 0.09, 12.5, z + 0.18, o); m.box(x - 0.09, 11.5, z + 0.18, x + 0.09, 11.68, z + 0.62, o); m.box(x - 0.09, 11.68, z + 0.5, x + 0.09, 12.0, z + 0.62, o); }
  bed(m, HS.BED, false); bed(m, HS.BED2, true); stool(m, opt); stove(m);
  if (!opt.live) { doorLeaf(m, 0); boots(m); }
  return m;
}
const floorId = z => 60 + Math.max(0, Math.min(14, Math.floor((z - IN.z0) / 2)));      // номер доски под точкой: след ложится без контура

// ── шкрябанье ключами ── слово автора 29.12: «штрихи, как от шкрябанья ключами, я хотел чисто внутренней стороне двери дома, где просыпаешься. это задаёт настроение».
// Тонко, остриём, в несколько проходов: два слова на уровне глаз, у замка — промахи ключа в темноте, ниже — длинные царапины врозь. С кровати двери не прочесть: штрихи
// набираются по одному, пока подходишь (near 0…1). Светлая черта — живое дерево под тёмной доской; больше штрихом в мире не написано ничего
let SCR = null;
function scratchLines() {
  if (SCR) return SCR; const R = rnd(418), out = [], add = (P, w, at0) => out.push([P, w, at0]);
  const word = (s, h, x, y, fit, at0) => { const { lines, w } = handLines(s, h, { seed: 9 + s.length, dance: 0.9, size: 0.14, gap: 1.3 }), k = fit / w; for (const L of lines) for (let q = 1; q < L.length; q++) for (let z = 0; z < 4; z++) { if (z && R() < 0.3) continue; const j = () => (R() - 0.5) * 0.13 * (z ? 1.4 : 0.4), e = 0.1 + 0.2 * R() * R(), [a, b] = [L[q - 1], L[q]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l * e, dy = (b[1] - a[1]) / l * e; add([[x + (a[0] - dx * R()) * k + j(), y + a[1] - dy * R() + j()], [x + (a[0] + b[0]) / 2 * k + j(), y + (a[1] + b[1]) / 2 + j()], [x + (b[0] + dx * R()) * k + j(), y + b[1] + dy * R() + j()]], 0.02 + 0.02 * R(), at0 + 0.3 * R()); } };
  word('ВЫХОДА', 1.42, 0.75, 9.1, 6.3, 0.3); word('НЕТ', 1.75, 2.2, 6.75, 3.5, 0.5);
  // промахи ключа вокруг замка: короткие дуги, все к скважине
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 0.35 + 1.15 * R() ** 1.4, l = 0.3 + 0.9 * R(), b = a + (R() - 0.5) * 1.6, x = 1.3 + Math.cos(a) * r, y = 5.55 + Math.sin(a) * r * 1.15; add([[x, y], [x + Math.cos(b) * l * 0.5 + (R() - 0.5) * 0.12, y + Math.sin(b) * l * 0.5], [x + Math.cos(b) * l, y + Math.sin(b) * l]], 0.016 + 0.02 * R(), 0.1 + 0.6 * R()); }
  // длинные, сверху вниз, по три-четыре рядом
  for (const [x, y, n, l, lean] of [[6.1, 6.9, 4, 2.6, -0.3], [3.3, 5.9, 3, 2.1, 0.25], [4.7, 4.4, 4, 1.7, 0.35]]) for (let i = 0; i < n; i++) { const x0 = x + i * 0.3 + R() * 0.1, y0 = y - R() * 0.4, L = l * (0.6 + 0.5 * R()); add([[x0, y0], [x0 + lean * L * 0.45 + (R() - 0.5) * 0.1, y0 - L * 0.5], [x0 + lean * L, y0 - L]], 0.02 + 0.02 * R(), 0.25 + 0.6 * R()); }
  // ключ сорвался за край створки — на косяке следа нет: черта кончается у кромки
  const W0 = HS.DOOR.x1 - HS.DOOR.x0; for (const q of out) q[0] = q[0].map(([x, y]) => [Math.max(0.14, Math.min(W0 - 0.14, x)), y]);
  return (SCR = out);
}
function doorScratch(m, w, near) {
  const at = (u, v, n) => [w - u, v, -0.2 - n], K = skin(m, at), id = m.id(), A = m.st8({ ...PAINT.white, id }), lean = t => 0.3 + 0.7 * Math.sin(Math.PI * (0.1 + 0.8 * t));
  { const c = m.st8({ ...PAINT.black, id: m.id() }); K.dot(1.3, 5.55, 0.17, 0.01, c, 9); K.fan([[1.22, 5.5], [1.38, 5.5], [1.44, 5.08], [1.16, 5.08]], 0.01, c); }                                                                 // скважина
  for (const [P, wd, from] of scratchLines()) if (near > from) { const g = Math.min(1, (near - from) / 0.12); K.strip(P, t => (t <= g ? [wd * lean(t) / 2, wd * lean(t) / 2] : [0, 0]), 0.03, A); }
}
// ── дверь на улицу: доски, две шпонки, ручка-кольцо; над ручкой изнутри — «ВЫХОДА НЕТ». Не заперта ──
// open 0…1: створка уходит наружу, на улицу. Петли — на западном косяке
export const DOOR_SWING = 1.75;
export const DOOR_WORDS = 'ВЫХОДА НЕТ';
export function doorLeaf(m, open, near = 1) {
  const { DOOR, FL } = HS, w = DOOR.x1 - DOOR.x0, y0 = FL + 0.3, y1 = DOOR.y1 - 0.15;
  m.push().move(DOOR.x0, 0, -0.5).rotY(-DOOR_SWING * open);
  const bid = m.id();
  for (let k = 0; k < 3; k++) m.box(k * w / 3 + (k ? 0.04 : 0), y0, -0.2, (k + 1) * w / 3 - (k < 2 ? 0.04 : 0), y1, 0.2, T([0.22, 0.26, 0.2][k], { id: (bid + k) % 250 + 1 }));   // три доски — тёмные: надпись читается
  { const id = m.id(); for (const y of [y0 + 2.6, y1 - 3]) m.box(0.2, y, -0.34, w - 0.2, y + 0.9, -0.2, T(0.2, { id })); }                                                   // шпонки — изнутри
  for (const s of [-1, 1]) { const z = s * 0.3, id = m.id();                                                                                                                 // ручка-кольцо с обеих сторон
    m.box(w - 1.5, 7.2, Math.min(z, z + s * 0.1), w - 1.1, 7.6, Math.max(z, z + s * 0.1), T(0.5, { id }));
    m.tube(Array.from({ length: 9 }, (_, k) => [w - 1.3 + Math.sin(k / 8 * Math.PI * 2) * 0.55, 6.6 + Math.cos(k / 8 * Math.PI * 2) * 0.55, z + s * 0.12]), 0.09, 3, T(0.56, { id })); }
  if (near > 0) doorScratch(m, w, near);
  m.pop();
}
// ботинок: пятка — у начала, носок — на +z; подошва светлее (ребро читается линией), головка скошена к носку,
// голенище осело набок; спереди шнуровка, сверху — тёмный зев. worn — подошва на виду: протёрто у пальцев, каблук стёсан
function boot(m, worn) {
  const id = m.id(), sole = T(0.36, { id: m.id() }), up = T(0.15, { id }), sh = T(0.19, { id: m.id() });
  m.box(-0.48, 0, 0, 0.48, 0.16, 1.5, sole); m.taper(-0.48, 1.5, 0.48, 2.45, 0, -0.36, 1.5, 0.36, 2.34, 0.16, sole);   // подошва: к носку у́же
  m.box(-0.46, 0, 0, 0.46, 0.34, 0.78, sole);                                                                       // каблук
  m.taper(-0.44, 1.0, 0.44, 2.36, 0.16, -0.3, 1.0, 0.3, 2.0, 0.74, up);                                             // головка
  m.push().move(0, 0.16, 0.5).rotZ(0.1).rotX(-0.06);                                                                // голенище — осело
  m.taper(-0.44, -0.5, 0.44, 0.52, 0, -0.4, -0.46, 0.4, 0.48, 2.5, sh);
  m.box(-0.42, 2.5, -0.48, 0.42, 2.62, 0.5, T(0.34, { id: m.id() })); m.quad([-0.3, 2.63, 0.4], [0.3, 2.63, 0.4], [0.3, 2.63, -0.38], [-0.3, 2.63, -0.38], { ...SHADE, id: m.id() });   // кант и зев
  { const lid = m.id(); for (let k = 0; k < 4; k++) m.box(-0.2, 0.75 + k * 0.42, 0.5, 0.2, 0.84 + k * 0.42, 0.56, { ...BONE_D, tone: 0.56, id: lid }); }   // шнуровка
  m.pop();
  if (worn) { const wid = m.id();                                                                                   // подошва — к смотрящему
    m.poly([[0.2, -0.01, 1.5], [0.08, -0.01, 1.92], [-0.22, -0.01, 1.98], [-0.3, -0.01, 1.62], [-0.1, -0.01, 1.42]], { ...SHADE, id: wid });   // протёрто насквозь
    m.quad([0.46, -0.01, 0], [0.46, -0.01, 0.78], [-0.1, -0.01, 0.78], [0.1, -0.01, 0], T(0.6, { id: wid }));        // каблук стёсан с одного края
    for (const z of [1.05, 1.25]) m.box(-0.4, -0.02, z, 0.4, 0, z + 0.06, T(0.2, { id: wid })); }                   // рант
}
// ботинки у порога: стоптаны; один стоит, другой завалился — подошвой к идущему из комнаты
export function boots(m) {
  const { x, z } = HS.BOOTS, F = HS.FL;
  m.push().move(x, F, z).rotY(0.14); boot(m, false); m.pop();
  m.push().move(x + 2.5, F + 0.48, z + 0.2).rotY(2.2).rotZ(Math.PI / 2); boot(m, true); m.pop();
}

// след падения у ботинок (п; edge.js edgeMem.spill): вернулся из-за огня — ботинки принесли пустыню. sand — песок юга: горка
// у зева упавшего ботинка, языком к двери, и россыпь; wet — лёд растаял, жижа стекла: тёмная лужица; moss — только нитка мха (она — при
// любом падении). Слов нет (слово автора 28.10:
// «при пробуждении … не нужен текст»), ушёл из дома — больше не встретится
// мох от щели под дверью к ботинкам: подушечка в щели и от неё побег кустиками — тёмный, рыхлый; тянул назад и отпустил у порога
function mossThread(m, cx, cz) {
  const F = HS.FL + 0.03, id = floorId(-2), ink = (t, e = 0.002) => ({ tone: t, code: C.GROUND, emis: e, id });
  // кустик: короткие листики веером, у середины гуще
  const tuft = (x, z, r, n, k0) => { for (let k = 0; k < n; k++) { const a = (k + hh(k0, k, 3)) / n * Math.PI * 2, l = r * (0.45 + 0.6 * hh(k0, k, 5)), c = Math.cos(a), q = Math.sin(a), w = r * 0.13, zz = v => Math.min(-1.06, v);
    m.quad([x - q * w, F + 0.02, zz(z + c * w)], [x + c * l, F + 0.01 + 0.05 * hh(k0, k, 9), zz(z + q * l)], [x + q * w, F + 0.02, zz(z - c * w)], [x - c * w, F + 0.02, zz(z - q * w)], ink(0.05 + 0.1 * hh(k0, k, 6))); } };
  for (let k = 0; k < 9; k++) tuft(cx - 5.9 + k * 0.19 + 0.1 * hh(k, 1, 1), -1.16 - 0.22 * hh(k, 2, 1), 0.3 + 0.12 * hh(k, 3, 1), 9, k);
  const pts = spline([[cx - 4.6, -1.35], [cx - 3.9, -1.95], [cx - 3.0, -1.6], [cx - 2.2, -2.2], [cx - 1.4, -1.95], [cx - 0.8, cz + 0.6]].map(([x, z]) => [x, 0, z]), 3).map(p => [p[0], p[2]]);   // побег гнётся, а не ломается
  for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = 2;
    for (let k = 0; k < n; k++) { const u = k / n, thin = 1 - 0.6 * (i + u) / pts.length; tuft(ax + (bx - ax) * u + 0.07 * (hh(i, k, 4) - 0.5), az + (bz - az) * u + 0.07 * (hh(i, k, 8) - 0.5), (0.16 + 0.12 * hh(i, k, 2)) * thin, 7, 40 + i * 9 + k); } }
}
export function spill(m, kind) {
  const { x, z } = HS.BOOTS, F = HS.FL + 0.02, cx = x + 1.35, cz = z + 0.72, N = 26;
  // кромка — плавная, языком к двери; грань-земля: печатается точками по свету, без штриха и без контура
  const rim = (r, k0) => Array.from({ length: N }, (_, k) => { const a = k / N * Math.PI * 2, q = r * (1 + 0.16 * Math.sin(a * 2 + 0.7) + 0.1 * Math.sin(a * 3 + 2.1) + 0.05 * Math.sin(a * 7 + k0)); return [cx + Math.sin(a) * q * 1.3 - Math.max(0, -Math.sin(a)) * r * 0.35, Math.min(-1.08, cz + Math.cos(a) * q * 0.86)]; });
  mossThread(m, cx, cz);
  if (kind === 'wet') {
    m.poly(rim(1.45, 1).map(([a, b]) => [a, F, b]), { ...SHADE, id: floorId(cz) });
    m.quad([cx - 0.9, F + 0.01, cz + 0.5], [cx + 0.5, F + 0.01, cz + 0.62], [cx + 0.55, F + 0.01, cz + 0.55], [cx - 0.9, F + 0.01, cz + 0.42], { ...BONE_D, id: floorId(cz) });   // блик — одной чертой
    return;
  }
  if (kind !== 'sand') return;
  m.poly(rim(1.94, 0).map(([a, b]) => [a + 0.1, F - 0.006, Math.min(-1.04, b + 0.12)]), { ...SHADE, id: floorId(cz) });   // тень под кромкой: на светлом дневном полу горка отделяется от досок
  const sand = t => ({ tone: t, code: C.GROUND, emis: 0.02, id: floorId(cz) }), top = [cx - 0.05, F + 0.62, cz + 0.02];
  const R = [[rim(1.9, 0), 0, 0.5], [rim(1.35, 1), 0.2, 0.72], [rim(0.6, 2), 0.5, 0.86]];
  for (let j = 0; j < 2; j++) for (let k = 0; k < N; k++) { const n = (k + 1) % N, [A, ya] = R[j], [B, yb, tn] = R[j + 1];
    m.quad([A[k][0], F + ya, A[k][1]], [A[n][0], F + ya, A[n][1]], [B[n][0], F + yb, B[n][1]], [B[k][0], F + yb, B[k][1]], sand(tn)); }
  for (let k = 0; k < N; k++) { const n = (k + 1) % N, B = R[2][0]; m.tri([B[k][0], F + 0.5, B[k][1]], [B[n][0], F + 0.5, B[n][1]], top, sand(0.95)); }
  for (let k = 0; k < 60; k++) {                                                   // россыпь: гуще у горки, реже к двери
    const u = hh(k, 3, 9), gx = cx + (hh(k, 1, 4) - 0.5) * 4.4 * (0.7 + u) - u * u * 4.4, gz = Math.min(-1.12, cz + 0.4 + u * 2.4 * hh(k, 8, 2) - hh(k, 5, 6) * 1.7), r = 0.028 + 0.04 * hh(k, 2, 2);
    m.quad([gx - r, F, gz + r], [gx + r, F, gz + r], [gx + r, F, gz - r], [gx - r, F, gz - r], { tone: 0.8, code: C.GROUND, emis: 0.6, id: floorId(gz) }); }
}

// ── следы в пыли (п): пол в пыли, и пыль помнит, где прошли. Журнал пуст — следы остались: «мир помнит тело».
// След — две тёмные отметины (пятка и стопа) без контура: виден там, где светит огонёк или окно.
// Запись следа: [x, z, куда (радианы от севера по часовой), левый ли, обут ли, старый ли] ──
export const DUST = { STEP: 2.4, HALF: 0.75, MAX: 180, KEY: 'ardet_p3_dust' };
// овал на полу (выпуклый, обход — лицом вверх); sx — зеркало для левой ноги
const oval = (cx, cz, rx, rz, n, sx = 1) => { const o = Array.from({ length: n }, (_, k) => { const u = k / n * Math.PI * 2; return [(cx + Math.sin(u) * rx) * sx, 0, cz + Math.cos(u) * rz]; }); return sx < 0 ? o.reverse() : o; };
function footprint(m, p) {
  const [x, z, a, left, shod, old] = p, F = HS.FL + 0.03, ink = { ...SHADE, id: floorId(z) }, s = left ? -1 : 1;   // большой палец — к середине тела
  m.push().move(x, F, z).rotY(-a);                                               // нос — на −z (на север) при a = 0
  const put = pts => m.poly(pts, ink);
  if (shod) { put(oval(0, -0.36, 0.42, 0.72, 10, s)); put(oval(0, 0.82, 0.36, 0.3, 8, s)); }           // подошва и каблук — порознь
  else {
    put(oval(-0.03, -0.42, 0.4, 0.36, 10, s)); put(oval(0.02, 0.72, 0.25, 0.3, 8, s));                // подушечка стопы, пятка
    put(s > 0 ? [[0.08, 0, 0.5], [0.27, 0, 0.6], [0.37, 0, -0.3], [0.12, 0, -0.2]] : [[-0.12, 0, -0.2], [-0.37, 0, -0.3], [-0.27, 0, 0.6], [-0.08, 0, 0.5]]);   // наружный край: свод следа не даёт
    for (const [tx, tz, r] of [[-0.31, -0.95, 0.14], [-0.09, -1.02, 0.095], [0.1, -0.98, 0.085], [0.26, -0.9, 0.075], [0.38, -0.79, 0.065]].slice(0, old ? 3 : 5)) put(oval(tx, tz, r, r * 1.15, 5, s));   // пальцы; у старой цепочки (её прошли раньше, чем помнится) малых не видно
  }
  m.pop();
}
// старая цепочка: от своей кровати через проём к двери — её здесь прошли раньше, чем помнится
export function oldTrail() {
  const path = [[HS.SEAT.x + 1.4, HS.SEAT.z + 0.6], [-7.2, -15], [-4.2, -12.2], [-2.6, -9.6], [-1.6, -6], [-0.4, -2.2]], out = [];
  let left = true, carry = 0;
  for (let i = 0; i < path.length - 1; i++) { const [ax, az] = path[i], [bx, bz] = path[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, -(bz - az));
    for (let s = carry; s < L; s += DUST.STEP) { const u = s / L, w = (hh(out.length, 3, 31) - 0.5) * 0.3; out.push([+(ax + (bx - ax) * u + Math.cos(a) * (left ? -1 : 1) * DUST.HALF + w).toFixed(2), +(az + (bz - az) * u + Math.sin(a) * (left ? -1 : 1) * DUST.HALF).toFixed(2), +(a + w * 0.4).toFixed(2), left ? 1 : 0, 0, 1]); left = !left; }
    carry = (carry + Math.ceil((L - carry) / DUST.STEP) * DUST.STEP) - L; }
  return out;
}
// шаг: идущий в доме сдвинулся — если прошёл шаг, ложится новый след (левый, правый…). mem: { x, z, left, far }
export function dustStep(dust, mem, x, z, shod) {
  if (!houseInside(x, z)) { mem.x = undefined; return false; }
  if (mem.x === undefined) { mem.x = x; mem.z = z; mem.far = 0; return false; }
  const dx = x - mem.x, dz = z - mem.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return false;
  mem.far = (mem.far || 0) + d; mem.x = x; mem.z = z;
  if (mem.far < DUST.STEP) return false;
  mem.far = 0; mem.left = !mem.left;
  const a = Math.atan2(dx, -dz), s = mem.left ? -1 : 1;
  dust.push([+(x + Math.cos(a) * s * DUST.HALF).toFixed(2), +(z + Math.sin(a) * s * DUST.HALF).toFixed(2), +a.toFixed(2), mem.left ? 1 : 0, shod ? 1 : 0, 0]);
  while (dust.length > DUST.MAX) dust.shift();
  return true;
}

// ── свет окна комнаты (канон: «при луне на полу квадрат света с тенью переплёта»; ART_BIBLE §09: «пыль в луче —
// частицы дрейфуют вверх»). Луч идёт сквозь проём в стене толщиной в единицу: до внутренней грани доходит то, что
// прошло и наружный край проёма, и переплёт (он в середине толщины). Дальше свет ложится на то, что встретил первым:
// пол, бок своей кровати, простыню, бок и верх подушки. Луна игры стоит на северо-востоке и не ходит (канон Г-10) —
// поэтому свет уходит к своей кровати, а до второй не достаёт. dir — на светило, в осях формы ──
const clip2 = (pts, ax, v, keepMore) => { const out = [], inside = q => (keepMore ? q[ax] >= v : q[ax] <= v);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a); if (ia !== ib) { const t = (v - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out; };
const clipRect = (pts, r) => clip2(clip2(clip2(clip2(pts, 0, r[0], true), 0, r[1], false), 1, r[2], true), 1, r[3], false);
// что дошло до внутренней грани стены: до четырёх стёкол [x0, x1, y0, y1]
export function windowPanes(dir) {
  if (!dir || dir[1] < 0.15 || dir[2] > -0.05) return [];
  const [y0, y1] = HS.WIN_Y, [x0, x1] = HS.WIN_N, kx = dir[0] / -dir[2], ky = dir[1] / -dir[2], bw = 0.15;      // на единицу пути вглубь: вбок и вниз
  const ax0 = Math.max(x0, x0 - kx), ax1 = Math.min(x1, x1 - kx), ay0 = y0, ay1 = Math.min(y1, y1 - ky);
  const xm = (x0 + x1) / 2 - kx / 2, ym = (y0 + y1) / 2 - ky / 2;
  const cut = (lo, hi, mid) => [[lo, Math.min(hi, mid - bw)], [Math.max(lo, mid + bw), hi]].filter(([p, q]) => q - p > 0.08);
  const out = [];
  for (const [px0, px1] of cut(ax0, ax1, xm)) for (const [py0, py1] of cut(ay0, ay1, ym)) out.push([px0, px1, py0, py1]);
  return out;
}
// где лёг свет: многоугольники в осях формы [[x, y, z]…]. Приёмники — по ходу луча: журнал на табурете (луна лежит
// на пустой странице обложки), пол между кроватями — без тени табурета; если светило сбоку — бок своей кровати,
// простыня, подушка
export function moonPanes(dir) {
  const panes = windowPanes(dir), out = [];
  if (!panes.length) return out;
  const B = HS.BED, F = HS.FL, z0 = IN.z0, west = dir[0] > 0.3, ST = HS.STOOL;
  const land = Y => ([x, y]) => { const t = (y - Y) / dir[1]; return [x - dir[0] * t, z0 - dir[2] * t]; };
  const put = (Y, pts) => { if (pts.length > 2) out.push(pts.map(([x, z]) => [x, Y, z])); };
  const flat = (Y, rect) => q => put(Y, clipRect(q.map(land(Y)), rect));
  const side = (X, rect) => q => { const pts = clipRect(q.map(([x, y]) => { const t = (x - X) / dir[0]; return [y - dir[1] * t, z0 - dir[2] * t]; }), rect); if (pts.length > 2) out.push(pts.map(([y, z]) => [X, y, z])); };
  // тень табурета на полу: его крышка, сдвинутая ходом луча (плоскость та же — тень не косит)
  const ts = 3.3 / dir[1], sh = [ST.x - 1.5 - dir[0] * ts, ST.x + 1.5 - dir[0] * ts, ST.z - 1.5 - dir[2] * ts, ST.z + 1.5 - dir[2] * ts];
  const under = west ? (1.7 - 0.04) * dir[0] / dir[1] : 0;                        // под раму кровати свет заходит — до этой черты
  const floorRect = [west ? B.x1 - under : B.x1, HS.BED2.x0, z0, IN.z1 - 0.2], FY = F + 0.04;
  const floor = q => { const pts = clipRect(q.map(land(FY)), floorRect); if (pts.length < 3) return;
    put(FY, clip2(pts, 0, sh[0], false)); put(FY, clip2(pts, 0, sh[1], true));
    const mid = clip2(clip2(pts, 0, sh[0], true), 0, sh[1], false); put(FY, clip2(mid, 1, sh[2], false)); put(FY, clip2(mid, 1, sh[3], true)); };
  const recv = [floor, flat(F + 3.83, [ST.x - 1.15, ST.x + 1.05, ST.z - 0.95, ST.z + 0.85])];   // журнал
  if (west) recv.push(
    side(B.x1 + 0.03, [F + 1.7, F + 2.4, B.z0 + 0.3, B.z1 - 0.2]), side(B.x1 - 0.22, [F + 2.4, F + 3.4, B.z0 + 0.5, B.z1 - 0.55]),   // рама и матрас — бок
    flat(F + 3.44, [B.x1 - 0.7, B.x1 - 0.25, B.z0 + 0.5, B.z0 + 3.6]), flat(F + 3.44, [B.x0 + 0.25, B.x1 - 0.25, B.z0 + 3.6, B.z1 - 6.4]),   // простыня: у края и за подушкой
    side(B.x1 - 0.67, [F + 3.4, F + 4.05, B.z0 + 0.8, B.z0 + 3.6]), flat(F + 4.09, [B.x0 + 0.7, B.x1 - 0.7, B.z0 + 0.8, B.z0 + 3.6]));   // подушка: бок и верх
  for (const [px0, px1, py0, py1] of panes) { const q = [[px0, py0], [px1, py0], [px1, py1], [px0, py1]]; for (const r of recv) r(q); }
  if (west) for (let j = 0; j < HEAP.M; j++) for (let i = 0; i < HEAP.N; i++) for (const t of heapTris(i, j)) {   // груда одеяла: грань в луче — светла
    const c = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3), w = (c[2] - z0) / -dir[2], xw = c[0] + dir[0] * w, yw = c[1] + dir[1] * w;
    if (panes.some(q => xw > q[0] && xw < q[1] && yw > q[2] && yw < q[3])) out.push(t.map(([x, y, z]) => [x, y + 0.03, z]));
  }
  return out;
}
// пылинки в луче: четырнадцать, поднимаются; видны только в нём. Точка [x, y, z] в осях формы
export const MOTES = 14;
// пылинка k на шаге tk: [x, y, z] или null (повернулась и не блестит; ушла в кровать)
export function motePoint(dir, tk, k, panes = windowPanes(dir)) {
  if (!panes.length || Math.sin(tk * 0.017 + k * 2.4) < -0.45) return null;
  const x0 = Math.min(...panes.map(q => q[0])), x1 = Math.max(...panes.map(q => q[1])), y0 = Math.min(...panes.map(q => q[2])), y1 = Math.max(...panes.map(q => q[3])), B = HS.BED, F = HS.FL;
  const wx = x0 + (x1 - x0) * (0.5 + 0.5 * Math.sin(k * 12.9898 + tk * 0.004 * (0.6 + hh(k, 1, 41)))), wy = y0 + (y1 - y0) * ((hh(k, 2, 41) + tk / (2400 + 1500 * hh(k, 3, 41))) % 1);
  const t = (0.08 + 0.84 * hh(k, 4, 41)) * (wy - F) / dir[1], x = wx - dir[0] * t, y = wy - dir[1] * t, z = IN.z0 - dir[2] * t;
  return x < B.x1 && y < F + 4.2 ? null : [x, y, z];                             // в кровати пыли не видно
}
export function beamMotes(dir, tk) {
  const panes = windowPanes(dir), out = [];
  for (let k = 0; k < MOTES && panes.length; k++) { const q = motePoint(dir, tk, k, panes); if (q) out.push(q); }
  return out;
}
// ── живая часть: дверь, ботинки, следы, полоса света из-под двери, свет окна и пыль в нём ──
// E.house — что сейчас с домом (main.js): { door: 0…1, boots, dust: [следы], near: рядом ли идущий, slit: сила полосы,
// beam: свет окна — { dir: на светило, a: сила } или null }
export function liveWakeHouse(m, tk, E) {
  const H = E.house || {}, open = H.door || 0;
  const dist = H.dist ?? 999, near = dist < 8 ? 1 : dist < 18 ? (18 - dist) / 10 : 0;
  doorLeaf(m, open, near);
  if (H.boots) boots(m);
  if (H.spill && H.near !== false) spill(m, H.spill);
  if (H.near !== false) for (const p of H.dust || []) footprint(m, p);
  const a = (H.slit ?? 0.3) * (1 - open * 0.6);                                   // из-под двери — полоса на пол сеней
  if (a >= 0.12) { const F = HS.FL + 0.02; m.poly([[HS.DOOR.x0 + 0.6, F, -1.02], [HS.DOOR.x1 - 0.6, F, -1.02], [HS.DOOR.x1 + 0.4, F, -3.6], [HS.DOOR.x0 - 0.2, F, -3.6]], glow(a)); }
  const Bm = H.beam;
  if (Bm && H.near !== false) {
    const lit = glow(Bm.a);                                                       // полная луна — сплошной костью; на убыли и днём — растром
    for (const pts of moonPanes(Bm.dir)) m.poly(pts, lit);
    const s = 0.045, dot = glow(1.2);
    for (const [x, y, z] of beamMotes(Bm.dir, tk)) { m.quad([x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s], [x - s, y, z - s], dot); m.quad([x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z], dot); m.quad([x, y - s, z - s], [x, y - s, z + s], [x, y + s, z + s], [x, y + s, z - s], dot); }
  }
}
// свет окна сейчас. Луна игры стоит на северо-востоке, на 45°, и всю ночь не ходит (канон Г-10, world/sky.js) —
// так она стоит и для комнаты: свет ложится на простыню, где лежал, на пол между кроватью и табуретом и краем на журнал;
// до второй кровати не достаёт. Небо пробы держит луну чуть выше и восточнее (глубина мира сжата, как на карте):
// sky — взять её оттуда. Днём — серый свет неба с той же стороны, слабее (в игре квадрат на полу есть и днём).
// day — доля дневного света (life.js daylightOf: 1 — день, 0 — ночь): сутки идут сами, и свет окна переходит
// из лунного в дневной и обратно без скачков — луна встаёт, квадрат на полу набирает силу
export const ROOM_MOON = [0.5, 0.7071, -0.5];
export function houseBeam(day, moon, sky = null) {
  const d = Math.max(0, Math.min(1, +day || 0));
  return { dir: d < 0.5 ? (sky || ROOM_MOON) : ROOM_MOON, a: (0.3 + 0.95 * moon) * (1 - d) + 0.34 * d };
}

// дело двери (прогоны UX 21.12, У8): есть, пока дверь прикрыта. Открытая закроется сама, когда странник отойдёт (main.js
// houseStep) — «⌂ выйти» у открытой двери её захлопывал. h — что с домом сейчас ({ door: 0…1 })
export const doorUse = h => (h && h.door > 0.5 ? null : 'door');
// ── что в доме можно осмотреть: id вещи игры (world/house.js THINGS — слова оттуда), где на неё смотреть, как близко;
// use — дело вещи: слово или правило от того, что с домом ──
export const HOUSE_TARGETS = [
  { id: 'h_bed', x: -12.5, y: 4.4, z: -22, r: 5 },
  { id: 'h_bed2', x: (HS.BED2.x0 + HS.BED2.x1) / 2, y: 4.4, z: -22, r: 5 },
  { id: 'h_journal', x: HS.STOOL.x, y: 4.3, z: HS.STOOL.z, r: 2.6, use: h => (h && h.runs ? 'flip' : null), label: 'лист →' },
  { id: 'h_window', x: -3.5, y: 10.5, z: -29.4, r: 4 },
  { id: 'h_stove', x: HS.STOVE.x0, y: 6, z: -13, r: 4.5 },
  { id: 'h_boots', x: HS.BOOTS.x + 1, y: 1.4, z: HS.BOOTS.z + 1, r: 2.4, boots: true },
  { id: 'h_door', x: 0, y: 7.5, z: -0.9, r: 4.5, use: doorUse },
];
// свет дома, кроме огонька у сердца: окно комнаты — луной или серым днём; щель двери
export function houseLights(day, moon) {
  const d = Math.max(0, Math.min(1, +day || 0)), mix = (n, dd) => n + (dd - n) * d;
  return [{ x: -3.5, y: 9.5, z: -26.4, r: 24, k: mix(0.08 + 0.14 * moon, 0.3), warm: false },
    { x: 0, y: 1.6, z: -2.6, r: 8, k: mix(0.1, 0.3), warm: false }];
}

// ── пробуждение (канон — weave/HOUSE.md, render/wakefx.js): веки открываются четыре раза (8, 28, 58 и 84% сцены),
// каждый раз шире и дольше; мир собирается заново — блоками от крупных к мелким, строка развёртки сверху вниз;
// на каждом открытии век кадр на миг дробится снова; тело шатает маятником, к концу затихая.
// Первое пробуждение — двадцать четыре секунды, дальше — девять. u — доля сцены 0…1 ──
export const WAKE = { FIRST: 24, AGAIN: 9, RUIN: 14, OPEN: [0.08, 0.28, 0.58, 0.84], HOLD: [0.05, 0.11, 0.16, 1], WIDE: [0.45, 0.7, 0.88, 1], BLOCKS: [16, 8, 4, 2, 1], BUILD: 0.37 };
export function wakeLid(u) {                                                       // 1 — закрыты, 0 — открыты
  if (u >= 1) return 0;
  for (let i = 3; i >= 0; i--) if (u >= WAKE.OPEN[i]) {
    const open = Math.min(1, (u - WAKE.OPEN[i]) / 0.03) * WAKE.WIDE[i];
    if (i < 3 && u > WAKE.OPEN[i] + WAKE.HOLD[i]) return 1 - open * (1 - Math.min(1, (u - WAKE.OPEN[i] - WAKE.HOLD[i]) / 0.035));
    return 1 - open;
  }
  return 1;
}
export function wakeBlocks(u) {                                                    // { coarse, fine, scan }: ниже строки развёртки — крупно, выше — мельче
  if (u >= 1) return { coarse: 1, fine: 1, scan: 1 };
  if (u < WAKE.BUILD) { const n = WAKE.BLOCKS.length - 1, s = u / WAKE.BUILD * n, i = Math.min(n - 1, Math.floor(s)); return { coarse: WAKE.BLOCKS[i], fine: WAKE.BLOCKS[i + 1], scan: s - i }; }
  for (const o of WAKE.OPEN) if (u >= o && u < o + 0.025) return { coarse: 6, fine: 1, scan: (u - o) / 0.025 };   // веки открылись — мир подгрузился заново
  return { coarse: 1, fine: 1, scan: 1 };
}
export const wakeSway = (u, sec) => (u >= 1 ? 0 : 0.052 * Math.sin(sec * 1.9) * (1 - u) * (1 - u));   // наклон головы, радианы: до трёх градусов

// ── дыхание камеры наяву (main.js draw): едва заметный крен, до 0,29°, с периодами 8 и 15 с. В двоичном оттиске такой крен
// перерисовывает все линии стоящего кадра (Д7 критики 22.12: за 2 с стоя меняли краску 3–4 % точек кадра, у краёв — 7 %),
// а главный глагол игры — остановиться. Поэтому: встал — через rest секунд покоя (срок таблицы покоя: main.js POT_STILL) крен
// за OUT секунд сходит к нулю; первый шаг — за IN секунд возвращается. Покой — не идёт (головой вертеть можно: кадр и так стоит
// ровно). Сама волна идёт по шагам мира своим ходом — возвращается без скачка, с нуля ──
export const ROLL = { OUT: 1.5, IN: 0.8 };
export const headRoll = tk => 0.003 * Math.sin(tk * 0.013) + 0.002 * Math.sin(tk * 0.0071);   // радианы; tk — шаг мира (60 в секунду)
// B = { k, still }: k — сила крена 0…1, still — секунд покоя; moving — идёт ли; dt — шаг кадра, с. Отдаёт множитель крена (плавный)
export function rollStep(B, moving, rest, dt) {
  B.still = moving ? 0 : B.still + dt;
  if (B.still > rest) B.k = Math.max(0, B.k - dt / ROLL.OUT);
  else if (moving) B.k = Math.min(1, B.k + dt / ROLL.IN);
  return B.k * B.k * (3 - 2 * B.k);
}
