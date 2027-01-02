// ═══════════════════════════════════════
// МЕСТА ГОРОДКА В ОБЪЁМЕ · трасса на востоке, часть вторая — этап 1в плана (weave/MODEL_PLAN_2026-12-11.md):
// обрушенный мост, ракета за путями, кладбище машин, пиццерия «Вавилон». Строки — как в TOWN_BUILDS и FAR_BUILDS.
// Формы собраны по рисункам игры (sprites/locations/canon.js: ovBody, junkBody, pizzeriaBody; index.js: draw_rocket),
// в их мерах: единица — точка рисунка; оси — как в town.js (x вправо, y вверх, z к смотрящему; начало — середина низа
// места). Рисунок игры — вид с юга, глубины в нём нет: глубина форм (ширина настила, длина машины, глубина дома) — моя (п).
// Земля под местами неровная: опоры и цоколи уходят ниже нуля, вещи кладбища стоят каждая на своей земле (g),
// под пиццерией земля вырезана (o.holes) — дом на своей площадке.
// Краски — канона: тёплое — только свеча в иллюминаторе ракеты (она в рисунке); киноварь — буква «В», надпись
// баллончиком на опоре моста, полосы у пасти пресса; тусклая киноварь растром — фонари машины и зев печи (в рисунке —
// запёкшаяся); экран в машине — костью (третьей краски в оттиске пробы нет).
// Живое в игре здесь стоит неподвижно: канат и верёвка не качаются, пресс стоит в верхней точке, «В» не мигает, свеча не дрожит.
// ═══════════════════════════════════════
import { paced } from './roadkit.js';
import { buildScaffold, nearScaffold, liveScaffold, BABEL_FEET } from './q_babel.js';                               // «Вавилон» со спины
import { shield, buildHome, buildGround, nearRocket, liveHome, PROPS, OPEN } from './q_rocket.js';      // обратная сторона ракеты
import { TOWN_INK } from './townink.js';
import { C } from './mesh.js';
import { T, wall, recess, hh, BONE, BONE_D, NIGHT, RED_S, CANDLE } from './models.js';
import { RUST, SHADE, ball, courses } from './town.js';
import { handLines } from './ink.js';

import { neon } from './signs.js';

const TAU = Math.PI * 2;
const G = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more }), LINE = { tone: 1, code: C.BONE, emis: 0 };
const CONC = (v = 0, more) => T(0.5 + v, more);
const DULL_RED = { tone: 0.42, code: C.CINNABAR_RASTER, emis: 0 };                                // красное, которое давно не горит
// пластина: многоугольник [x, y] в плоскости z = 0, выдавленный на толщину th (жесть, лист, щит)
const plate = (m, pts, th, ink) => { const o = { ...ink, id: ink.id ?? m.id() }, A = pts.map(([x, y]) => [x, y, th / 2]), B = pts.map(([x, y]) => [x, y, -th / 2]); m.poly(A, o); m.poly(B.slice().reverse(), o); for (let k = 0; k < pts.length; k++) { const k2 = (k + 1) % pts.length; m.quad(A[k], B[k], B[k2], A[k2], o); } };
// круг в плоскости z (лицом к смотрящему)
const disc = (m, cx, cy, z, r, n, ink) => m.poly(Array.from({ length: n }, (_, k) => [cx + Math.cos(k / n * TAU) * r, cy + Math.sin(k / n * TAU) * r, z]), ink);
// строка «букв» штрихами: по лицу z, от x0, шаг 1; on(k) — есть ли знак
const dashes = (m, x0, y, z, n, on, ink, w = 0.7, h = 0.8, step = 1) => { for (let k = 0; k < n; k++) if (on(k)) m.box(x0 + k * step, y, z, x0 + k * step + w, y + h, z + 0.06, ink); };

// ── ОБРУШЕННЫЙ МОСТ ── «Эстакада. Средний пролёт обрушен. Над провалом висит канат, истлевший до нитки. На уцелевшем
// столбе — щит… Ниже, на отдельной табличке…» Использовать: «С моста свисает верёвка. Узел морской. Конец перетёрт.
// На бетонной опоре, аэрозолем… Рядом, маркером… Там же, ламинированная записка». Меры — с рисунка: верх настила
// на тридцати, толщина шесть (низ на двадцати четырёх), отбойник в два ряда; устой слева, западный пролёт на опоре,
// средний рухнул — плита надвое: одна лежит, другая легла на восточную опору; восточный пролёт уходит к эстакаде.
// Ширина настила — шестнадцать (п): шире — и настил упёрся бы в ракету за ним. Под уцелевшими пролётами можно пройти
const OV = { ZC: -9, HW: 8, TOP: 30, UND: 24, PW: 6.5 };
// стык с эстакадой (flyover.js): восточный торец настила — где он и каков, в мерах формы
export const OV_JOIN = { x: 50, z: OV.ZC, hw: OV.HW, top: OV.TOP, und: OV.UND };
// то, что на мосту движется (в игре — поверх запечённого): канат над провалом, верёвка с края, арматура с восточной кромки.
// Собирается и неподвижной формой (всё в покое), и живой частью (liveOverpass) — одними и теми же сборщиками
function ovRope(m, sw) {                                                  // sw — насколько канат сейчас провис глубже и ушёл вбок
  const { ZC, TOP } = OV, id = m.id(), P = k => { const q = Math.sin(Math.PI * k / 32); return [-6 + k, TOP + 1 - (6 + sw) * q, ZC + 3 + sw * 1.4 * q]; };
  for (let k = 0; k < 32; k++) { const edge = Math.min(k, 31 - k); if (edge > 6 && hh(k, 1, 183) < 0.3) continue; const a = P(k), b = P(k + 1); m.tube([a, b], edge < 4 ? 0.34 : 0.13, 3, T(edge < 4 ? 0.5 : 0.74, { id })); if (edge < 4) m.tube([[a[0], a[1] - 0.7, a[2] + 0.3], [b[0], b[1] - 0.7, b[2] + 0.3]], 0.26, 3, T(0.34, { id })); }
}
function ovHang(m, vs) {                                                  // vs — насколько перетёртый конец ушёл в сторону
  const { ZC, HW, TOP } = OV, z = ZC + HW - 0.2, id = m.id();
  const pts = [[-7.4, TOP + 2, z + 0.5, 0], [-7.1, TOP - 6, z + 0.8, 0.4], [-7.6, TOP - 13, z + 0.7, 0.75], [-7.2, TOP - 18, z + 0.9, 1]].map(([x, y, zz, u]) => [x + vs * u, y, zz + vs * 0.4 * u]);
  m.tube(pts, 0.3, 4, T(0.56, { id }));
  const e = pts[3]; for (const [dx, dz] of [[-0.5, 0], [0.4, 0.3], [0, -0.4]]) m.tube([e, [e[0] + dx, e[1] - 1.6, e[2] + dz]], 0.1, 3, T(0.7, { id }));
}
function ovRebar(m, sway) {                                               // sway(i) — куда ушёл нижний конец i-го прута
  const { ZC, HW, UND } = OV, z0 = ZC - HW, id = m.id();
  for (let i = 0; i < 5; i++) { const z = z0 + 1.6 + i * 3.2, len = 4 + (i % 3) * 2; m.tube([[27.4, UND + 1.2, z], [25.2 - (i & 1), UND + 0.4, z], [24.6 - (i & 1) + sway(i), UND + 0.4 - len, z + 0.3]], 0.2, 3, { ...RUST, id }); }
}
const pos = v => Math.max(0, v);
// канат чуть ходит, верёвка качается, арматура покачивается — на ветру сильнее (счёт игры: draw_overpass)
export const ovSway = (tk, wind = 0) => ({ rope: Math.sin(pos(tk) * 0.004) * (0.6 + wind), hang: Math.sin(pos(tk) * 0.003 + 1) * (0.8 + wind), bar: i => Math.sin(pos(tk) * 0.005 + i * 2) * 1.2 });
// горят порознь, каждый — с тем настилом, на котором висит (lives; top — держится верхом): канат — с первым из двух, перетёртая верёвка — с западным, прутья — с восточным
const hung = f => Object.assign(f, { top: true });
const LIVES_OVERPASS = [hung((m, tk, E) => ovRope(m, ovSway(tk, E.wind || 0).rope)), hung((m, tk, E) => ovHang(m, ovSway(tk, E.wind || 0).hang)), hung((m, tk, E) => ovRebar(m, ovSway(tk, E.wind || 0).bar))];
export function liveOverpass(m, tk, E, g) { for (const f of LIVES_OVERPASS) f(m, tk, E, g); }
export function buildOverpass(m, g, opt = {}) {
  const { ZC, HW, TOP, UND, PW } = OV, z0 = ZC - HW, z1 = ZC + HW;
  // устой и остаток насыпи за ним; опоры с оголовками — бетон в опалубке рядами
  courses(m, -50, z0 - 0.5, -42, z1 + 0.5, -6, UND, 4, 0.5, 3);
  m.taper(-66, z0 + 1, -50, z1 - 1, -6, -53, z0 + 3.5, -50, z1 - 3.5, UND - 4, G((g.tone ?? 0.38) - 0.04, { id: m.id() }));
  for (const [xa, xb, tone, seed] of [[-19, -7, 0.52, 5], [28, 36, 0.46, 7]]) { courses(m, xa, ZC - PW, xb, ZC + PW, -6, UND - 2, 4, tone, seed); m.box(xa - 1, UND - 2, ZC - PW - 1.4, xb + 1, UND, ZC + PW + 1.4, CONC(0.12)); }
  // настилы: западный — от устоя до опоры, восточный — от опоры к эстакаде; швы плит; отбойник в два ряда
  for (const [xa, xb, seams] of [[-50, -7, [-46, -37, -28, -19, -10]], [27, 50, [35, 44]]]) {
    m.box(xa, UND, z0, xb, TOP, z1, CONC(0.04)); m.box(xa, TOP, z0 + 1.4, xb, TOP + 0.06, z1 - 1.4, T(0.22));
    { const id = m.id(); for (const x of seams) m.box(x, UND - 0.06, z0 - 0.06, x + 0.45, TOP - 1, z1 + 0.06, { ...NIGHT, id }); }
    for (const z of [z0 + 0.7, z1 - 0.7]) { const a = xa + (xa > 0 ? 1.2 : 0), b = xb - (xb < 0 ? 1.2 : 0), id = m.id(); m.box(xa, TOP, z - 0.7, xb, TOP + 0.7, z + 0.7, CONC(0.14));
      for (let x = a + 1; x < b - 0.4; x += 5.4) m.box(x - 0.3, TOP + 0.7, z - 0.3, x + 0.3, TOP + 3.4, z + 0.3, T(0.4, { id }));
      for (const y of [TOP + 2, TOP + 3.2]) m.tube([[a, y, z], [b, y, z]], 0.32, 4, T(0.62, { id })); }
  }
  // кромки обломаны; отбойник оборван и свис; арматура из излома — с восточной кромки висит
  { const id = m.id(); for (let k = 0; k < 6; k++) { const dw = hh(k, 1, 175) < 0.5 ? 1.5 : 0.5, de = hh(k, 2, 177) < 0.5 ? 1.4 : 0.4; m.box(-7, UND + k, z0, -7 + dw, UND + k + 1, z1, CONC(k & 1 ? 0 : -0.14, { id })); m.box(27 - de, UND + k, z0, 27, UND + k + 1, z1, CONC(k & 1 ? -0.14 : 0, { id })); } }
  for (const z of [z0 + 0.7, z1 - 0.7]) { m.tube([[-8.2, TOP + 3.2, z], [-5.8, TOP + 2.4, z + 0.2], [-4.9, TOP + 0.3, z + 0.3]], 0.3, 4, T(0.5)); m.tube([[28.2, TOP + 2, z], [26, TOP + 1.2, z - 0.2], [25.4, TOP - 0.8, z]], 0.3, 4, T(0.4)); }
  { const id = m.id(); for (let i = 0; i < 4; i++) { const z = z0 + 2.6 + i * 3.2; m.tube([[-7.4, UND + 4, z], [-4.8, UND + 3.2, z], [-3.8, UND + 1 - (i & 1), z + 0.2]], 0.2, 3, { ...RUST, id }); } }   // с западной — короткие, не качаются
  if (!opt.live) ovRebar(m, () => 0);
  // рухнувший пролёт — надвое: одна плита лежит, чуть наклонно, другая легла на восточную опору; по ним — стёртая разметка
  { const ga = g(2.5, ZC), gb = g(18.5, ZC);
    m.push().move(2.5, ga + 4.4, ZC).rotZ(-0.12); m.box(-8.6, -2.5, -HW, 8.6, 2.5, HW, CONC(0.02)); m.box(-8.6, 2.5, -HW + 1.4, 8.6, 2.56, HW - 1.4, T(0.22)); { const id = m.id(); for (const x of [-6.4, -0.6]) m.box(x, 2.56, -0.4, x + 3.6, 2.6, 0.4, { ...BONE_D, tone: 0.6, id }); } m.pop();
    m.push().move(18.4, gb + 8.1, ZC).rotZ(0.75); m.box(-11.4, -2.2, -HW, 11.4, 2.2, HW, CONC(-0.06)); m.box(-11.4, 2.2, -HW + 1.4, 11.4, 2.26, HW - 1.4, T(0.2)); { const id = m.id(); m.box(-7, 2.26, -0.4, -3.4, 2.3, 0.4, { ...BONE_D, tone: 0.6, id }); m.box(2, 2.26, -0.4, 5.6, 2.3, 0.4, { ...BONE_D, tone: 0.6, id }); } m.pop();
    { const id = m.id(); for (let i = 0; i < 5; i++) { const z = z0 + 1 + i * 3.4; m.tube([[10.4, ga + 3.4, z], [11.6, ga + 6.6 + (i & 1), z + 0.4]], 0.2, 3, { ...RUST, id }); m.tube([[11.2, ga + 2.2, z + 1.5], [9.4, ga + 5.2, z + 1.2]], 0.2, 3, { ...RUST, id }); } }   // арматура из излома
    { const id = m.id(); for (let k = 0; k < 16; k++) { const x = -9 + hh(k, 1, 31) * 38, z = hh(k, 2, 33) < 0.5 ? z1 + 0.5 + hh(k, 3, 35) * 2.6 : z0 - 0.5 - hh(k, 3, 35) * 2.6, w = 0.8 + hh(k, 4, 37) * 1.6, y = g(x, z); m.box(x, y - 0.2, z - w / 2, x + w, y + 0.5 + hh(k, 5, 39) * 0.8, z + w / 2, CONC(k & 1 ? -0.1 : 0.06, { id })); } } }   // крошка
  // столб со щитом на краю пролёта: строк не прочесть; ниже — отдельная табличка, новее, на двух винтах
  { const z = z1 - 0.7, f = z + 0.56; m.box(-16, TOP + 0.7, z - 0.5, -14, TOP + 13, z + 0.5, T(0.42)); m.box(-23, TOP + 13, z - 0.4, -7, TOP + 22, z + 0.5, T(0.24));
    m.box(-22, TOP + 14, z + 0.5, -8, TOP + 21, f, { ...BONE_D, tone: 0.8, id: m.id() }); TOWN_INK.overpass(m, { TOP, f });
    m.box(-20, TOP + 6, z + 0.5, -10, TOP + 11, z + 0.9, T(0.3)); m.box(-19, TOP + 7, z + 0.9, -11, TOP + 10, z + 0.98, { ...BONE, id: m.id() }); { const id = m.id(); for (const x of [-18.8, -11.6]) m.box(x, TOP + 9.3, z + 0.98, x + 0.4, TOP + 9.7, z + 1.06, T(0.4, { id })); } }
  // на западной опоре, лицом к идущему: аэрозолем киноварь, подтёк; ниже маркером — другой рукой; рядом записка в плёнке
  TOWN_INK.pier(m, { z: ZC + PW });
  // канат над провалом: у краёв в две пряди, к середине — нитка с пропусками (ovRope); верёвка с края у опоры:
  // узел на отбойнике — морской; конец перетёрт (ovHang). Оба ходят — в живой части
  ball(m, -7.4, TOP + 2.2, z1 + 0.2, 0.9, T(0.5), 6);
  if (!opt.live) { ovRope(m, 0); ovHang(m, 0); }
  return m;
}

// ── РАКЕТА ЗА ПУТЯМИ ── «Ржавая, стоит криво. Табличка у основания: „MARS: A FRESH START. $250,000 / ticket“.
// Пассажиры зашли. По списку — сорок один. Старт — pending. Они всё ещё внутри». Подделка целиком: вместо сопел — жесть,
// пламя писано по ней сепией; настоящее в ней одно — свеча пассажиров в среднем иллюминаторе. Корпус с креном
// (на точку за десять), обтекатель, три иллюминатора, стабилизаторы; у основания — столбик с табличкой и баллончик
// свеча пассажиров: язык длинный — три четверти времени, на миг садится (игра: t % 50 < 38); кончик чуть ходит
const RK_PORT = 26;                                                       // высота среднего иллюминатора
function rkFlame(m, tall, lean) { const h = RK_PORT, tip = tall ? 0.9 : 0.42; m.push().move(0, 0, 5.16); plate(m, [[-0.32, h - 0.2], [0.32, h - 0.2], [0.1 + lean, h + tip], [-0.1 + lean, h + tip]], 0.06, { ...CANDLE, emis: 2, id: m.id() }); m.pop(); }
export const rocketFlame = tk => pos(tk) % 50 < 38;
export function liveRocket(m, tk, E = {}, g, mem = {}) { m.push().rotZ(-0.1); rkFlame(m, rocketFlame(tk), Math.sin(pos(tk) * 0.13) * 0.05); if ((E.z ?? 9) < 0 || E.rest) { m.push().move(0, 0, 3.1 - 5.16).rotY(0); rkFlame(m, rocketFlame(tk), 0); m.pop(); m.push().rotY(Math.PI).move(0, 0, -3.1 - 5.16); rkFlame(m, rocketFlame(tk), 0); m.pop(); } m.pop(); if (g) liveHome(m, tk, E, mem); }      // с изнанки видна сама свеча — на ящике
export function buildRocket(m, g, opt = {}) {
  m.push().rotZ(-0.1);
  for (const a of [-TAU / 8, -3 * TAU / 8]) { m.push().rotY(a); plate(m, [[4.7, 2], [9.6, 0], [9.6, 3.2], [4.9, 10.6]], 0.5, T(0.3)); m.box(8.8, -2.5, -1, 10.6, 0.4, 1, T(0.3)); m.pop(); }   // стабилизаторы, пятки — только с лица: сзади не видно, и не делали
  const PLY = T(0.62, { hatch: 'along' }); shield(m, [[5.9, 1.6], [5.6, 7.7], [5, 8.2]], 12, T(0.58), PLY);   // жесть вместо сопел
  { const id = m.id(); for (const [a, h] of [[-0.62, 3.2], [0, 4.2], [0.62, 3]]) { m.push().rotY(a); m.box(-0.9, 2.4, 5.74, 0.9, 2.4 + h, 5.8, T(0.16, { id })); m.box(-0.4, 2.4 + h, 5.74, 0.4, 3.4 + h, 5.8, T(0.16, { id })); m.pop(); } }   // пламя писано сепией
  shield(m, [[5, 8.2], [5, 42]], 12, T(0.19), PLY);                                                  // корпус: ржавая сталь — краской по фанере, и только с лица (q_rocket.js)
  for (const y of [19.6, 31]) shield(m, [[5.16, y], [5.16, y + 0.5]], 12, T(0.54), T(0.4));
  { const id = m.id(); for (let k = 0; k < 21; k++) { const a = (hh(k, 1, 9) - 0.5) * 2 * (OPEN - 0.25), h = 9 + hh(k, 0, 7) * 31; m.push().rotY(a); m.box(-0.6 - hh(k, 2, 3) * 1.1, h, 4.9, 0.6 + hh(k, 3, 3) * 1, h + 1 + hh(k, 4, 3) * 2.6, 5.08, T(k % 3 ? 0.1 : 0.34, { id })); m.pop(); } }   // ржа пятнами
  shield(m, [[5, 42], [4.5, 43.6], [3.2, 46.6], [1.7, 49.1], [0.3, 50.6]], 12, T(0.16), PLY);   // обтекатель — темнее корпуса
  buildHome(m);
  // иллюминаторы; в среднем — свеча: единственное настоящее
  for (const [k, h] of [[0, 34], [1, 26], [2, 18]]) { disc(m, 0, h, 5.02, 2.5, 12, T(0.6)); disc(m, 0, h, 5.08, 1.9, 12, { ...SHADE, id: m.id() }); if (k === 1) { m.box(-0.22, h - 1, 5.1, 0.22, h - 0.2, 5.16, { ...BONE_D, id: m.id() }); if (!opt.live) rkFlame(m, true, 0); } }
  m.pop();
  buildGround(m, g);
  // табличка у основания: две строки; под ней — баллончик
  m.box(-17.5, -2, 2.5, -16.5, 12.2, 3.5, T(0.14)); m.box(-20.2, 11.8, 2.4, -11.8, 16.2, 3, T(0.2)); m.box(-19.8, 12.2, 3, -12.2, 15.8, 3.08, { ...BONE_D, tone: 0.82, id: m.id() });
  TOWN_INK.rocket(m);
  m.push().move(-14.4, 0.7, 5.4).rotY(0.5).rotZ(Math.PI / 2); m.lathe([[0.7, -1.4], [0.7, 1.1], [0.4, 1.4]], 7, { smooth: true, cap: 'ud', ...BONE_D }); m.pop();
  return m;
}

// ── КЛАДБИЩЕ МАШИН ── «Десятки корпусов, спрессованных в серые кубы. УНИФИКАТОР 3000 гудит — принимает всё, выдаёт
// куб 10×10×10. Между кубами — одна машина не в кубе. Белая, вмята в борт фуры. На номере: AUTOPILOT. Сиденье пустое.
// Ремень пристёгнут через ничто. На экране: KEEP HANDS ON WHEEL… Под лобовым стеклом — акт осмотра». Слева пресс:
// воронка, из неё торчит разное (дверь, колесо, бампер, труба), штоки и траверса с плитой, щит с трафаретом («3000»
// читается), полосы у пасти, жёлоб и рольганг со свежим кубом. Справа фура без тягача на опорах; в её борт носом вмята
// белая машина — стоит к идущему задом. Спереди штабель кубов, позади — стена кубов (их десятки).
// Глубина — моя (п): пресс и штабель у передней линии, фура в сорока точках за ней, стена кубов — ещё дальше
const JK = { PX0: -43, PX1: -19, PZ0: -26, PZ1: -2, TX0: -1, TX1: 49, TZ0: -56, TZ1: -40, FL: 9, TT: 43, CAR: [25.5, -19.5], WALL_Z: -65 };
const JK_DIGIT = { 3: ['##.', '..#', '.#.', '..#', '##.'], 0: ['.#.', '#.#', '#.#', '#.#', '.#.'] };
// куб: слои спрессованной краски рядами; смятое — складка и блик; у иных спереди сплющенное колесо, осколок стекла
function jCube(m, x, y, z, v, far) {
  m.push().move(x, y, z).rotY((hh(v, 7, 3) - 0.5) * (far ? 0.05 : 0.2));
  if (far) { const id = m.id(); m.box(-5, 0, -5, 5, 10, 5, T(0.26 + (hh(v, 1, 5) - 0.5) * 0.08, { id })); for (const h of [3.2 + hh(v, 2, 5) * 1.4, 6.6 + hh(v, 3, 5) * 1.2]) m.box(-5, h, 5, 5, h + 0.3, 5.06, { ...NIGHT, id }); m.pop(); return; }
  const LAY = [0.46, 0.34, 0.26, 0.46, 0.22, 0.34, 0.62, 0.46, 0.3, 0.52, 0.34, 0.28];
  const TH = [[1.3, 2.7, 1.5, 2.4, 2.1], [2.2, 1.2, 2.8, 1.4, 2.4], [1.6, 2.5, 2.1, 1.1, 2.7]][v % 3];                                  // слои разной толщины: что попало под плиту
  { let y = 0; for (let k = 0; k < 5; k++) { m.box(-5, k ? y : -2.5, -5, 5, y + TH[k], 5, { ...T(LAY[(k * 5 + v * 3) % LAY.length]), skip: k === 4 ? 'd' : k ? 'ud' : 'u' }); y += TH[k]; } }
  const id = m.id();
  for (let k = 0; k < 3; k++) { const cx = -4.2 + hh(v, k, 131) * 5.6, cy = 1 + hh(v, k, 133) * 6.4, sl = (hh(v, k, 137) - 0.5) * 2.4, L = 1.6 + hh(v, k, 139) * 1.8;             // смятое: складка наискось и блик
    m.poly([[cx, cy, 5.07], [cx + L, cy + sl, 5.07], [cx + L, cy + sl + 0.34, 5.07], [cx, cy + 0.34, 5.07]], { ...NIGHT, id }); m.poly([[5.07, cy, 4 - cx * 0.6], [5.07, cy + sl, 4 - cx * 0.6 - L], [5.07, cy + sl + 0.34, 4 - cx * 0.6 - L], [5.07, cy + 0.34, 4 - cx * 0.6]], { ...NIGHT, id });
    if (k < 2) m.box(cx + L * 0.4, cy + sl * 0.4 + 0.7, 5, cx + L * 0.4 + 0.6, cy + sl * 0.4 + 1.1, 5.07, T(0.84, { id })); }
  if (hh(v, 1, 135) < 0.45) { const wx = -3 + hh(v, 2, 137) * 4, wy = 3; for (const [a, b, w, h] of [[0, 0, 3, 0.5], [0, 2.6, 3, 0.5], [-0.5, 0.5, 0.5, 2.1], [3, 0.5, 0.5, 2.1]]) m.box(wx + a, wy + b, 5, wx + a + w, wy + b + h, 5.09, { ...SHADE, id }); m.box(wx + 1, wy + 1.2, 5, wx + 2, wy + 1.9, 5.09, T(0.6, { id })); }   // сплющенное колесо
  if (hh(v, 3, 139) < 0.5) m.box(-4 + hh(v, 4, 141) * 7, 2 + hh(v, 5, 143) * 5, 5, -3.4 + hh(v, 4, 141) * 7, 2.6 + hh(v, 5, 143) * 5, 5.09, { ...LINE, id });   // стекло
  m.pop();
}
// колесо: шина и диск; ось — вдоль z (по умолчанию) или вдоль x
function wheel(m, x, y, z, r, w, alongX, hub = 0.5) {
  m.push().move(x, y, z); if (alongX) m.rotZ(Math.PI / 2); else m.rotX(Math.PI / 2);
  m.lathe([[r * 0.55, -w], [r, -w * 0.8], [r, w * 0.8], [r * 0.55, w]], 10, { smooth: true, ...T(0.1) }); m.lathe([[0, -w * 0.7], [r * 0.55, -w * 0.9]], 8, { ...T(hub) }); m.lathe([[r * 0.55, w * 0.9], [0, w * 0.7]], 8, { ...T(hub) });
  m.pop();
}
// пресс: ход — шесть секунд (игра: draw_junkyard): две с половиной вниз, треть секунды стоит, без малого две вверх,
// остальное — наверху. pressDown — доля хода вниз 0…1
export const pressDown = tk => { const c = pos(tk) % 360; return c < 150 ? c / 150 : c < 170 ? 1 : c < 280 ? 1 - (c - 170) / 110 : 0; };
// свежий куб: после удара выезжает из жёлоба на рольганг и стоит до следующего; u — доля выезда, v — его вид (всякий раз другой)
export const pressCube = tk => { const t = pos(tk), c = t % 360; return { u: c >= 170 ? Math.min(1, (c - 170) / 70) : 1, v: 9 + ((Math.floor((t - 170) / 360) % 7) + 7) % 7 }; };
const jkY0 = g => g((JK.PX0 + JK.PX1) / 2, (JK.PZ0 + JK.PZ1) / 2);
function jkPress(m, Y, d) {                                               // штоки, траверса, шток плиты, плита — опущены на d
  for (const x of [-44, -19]) m.box(x - 0.7, Y(65), -14.7, x + 0.7, Y(80 - d), -13.3, T(0.62));
  m.box(-46, Y(80 - d), -16, -15, Y(82.2 - d), -12, T(0.3)); m.box(-31.6, Y(73 - d), -15, -29.4, Y(80 - d), -13, T(0.5)); m.box(-43, Y(72 - d), JK.PZ0 + 3, -18, Y(73.2 - d), JK.PZ1 - 3, T(0.2));
}
const JK_CUBE_Z = -1.3;                                                   // куб — чуть вглубь от лицевой стенки жёлоба: внутри короба его не видно
export const JK_STROKE = 6.8, JK_SLIDE = 12;                              // ход плиты — до обода воронки; выезд куба — как в рисунке
// плита пресса — на воронке, куб — на роликах: горят они порознь (lives)
const LIVES_JUNKYARD = [(m, tk, E, g) => { const y0 = jkY0(g); jkPress(m, v => y0 + v, JK_STROKE * pressDown(tk)); }, (m, tk, E, g) => { const c = pressCube(tk); jCube(m, -13.9 - (1 - c.u) * JK_SLIDE, jkY0(g) + 8.4, JK_CUBE_Z, c.v, false); }];
export function liveJunkyard(m, tk, E, g) { for (const f of LIVES_JUNKYARD) f(m, tk, E, g); }
export function buildJunkyard(m, g, opt = {}) {
  const { PX0, PX1, PZ0, PZ1, TX0, TX1, TZ0, TZ1, FL, TT, CAR, WALL_Z } = JK;
  // ── стена кубов позади: семь рядов, верх ступенькой ──
  { const y0 = g(16, WALL_Z); for (let t = 0; t < 7; t++) { const n = t < 5 ? 6 : t === 5 ? 5 : 3, x0 = t < 5 ? -9.8 : t === 5 ? -4.6 : 5.8; for (let k = 0; k < n; k++) jCube(m, x0 + k * 10.4, y0 + t * 10.15 - (t ? 0 : 0), WALL_Z, 20 + t * 7 + k, true); }
    m.box(-15.5, y0 - 5, WALL_Z - 5, 47.5, y0 + 0.2, WALL_Z + 5, T(0.2)); }
  // ── унификатор 3000 ──
  { const y0 = g((PX0 + PX1) / 2, (PZ0 + PZ1) / 2), Y = v => y0 + v, zf = PZ1;
    m.box(PX0, Y(-6), PZ0, PX1, Y(46), PZ1, T(0.36));                                                // короб: клёпаная сталь
    { const id = m.id(); for (const h of [12, 24, 40]) for (let x = PX0 + 2; x < PX1 - 1; x += 3) m.box(x, Y(h), zf, x + 0.6, Y(h + 0.6), zf + 0.22, T(0.2, { id })); }   // клёпка
    m.box(-40, Y(27), zf, -22, Y(37), zf + 0.4, T(0.2));                                              // щит: «УНИФИКАТОР» штрихами, «3000» читается
    TOWN_INK.press(m, { Y, z: zf + 0.4 });
    { const rid = m.id(), nid = m.id(); for (let k = 0; k < 8; k++) m.box(-40 + k * 2, Y(43), zf, -39 + k * 2, Y(45), zf + 0.1, k & 1 ? { ...RED_S, id: rid } : { ...SHADE, id: nid }); }   // полосы у пасти — киноварь, мало
    m.taper(-40, PZ0 + 3, -22, PZ1 - 3, Y(46), -45, PZ0 - 2, -17, PZ1 + 2, Y(63), T(0.42));             // воронка: шире кверху
    m.box(-45.6, Y(63), PZ0 - 2.6, -16.4, Y(65), PZ1 + 2.6, T(0.6)); m.poly([[-44.4, Y(65.05), PZ1 + 1.4], [-17.6, Y(65.05), PZ1 + 1.4], [-17.6, Y(65.05), PZ0 - 1.4], [-44.4, Y(65.05), PZ0 - 1.4]], SHADE);   // обод, пасть — темно
    // разное в воронке: дверь с окном, колесо, бампер, труба
    m.push().move(-38, Y(62.4), -9).rotZ(0.12).rotY(0.2); m.box(-4, 0, -0.4, 4, 6.4, 0.4, T(0.78)); m.box(-3, 2.6, 0.4, 1, 4.8, 0.46, { ...SHADE, id: m.id() }); m.pop();
    m.push().move(-30.6, Y(67.4), -12).rotY(0.3); m.tube(Array.from({ length: 13 }, (_, k) => [Math.cos(k / 12 * TAU) * 2.3, Math.sin(k / 12 * TAU) * 2.3, 0]), 0.75, 5, T(0.1)); m.box(-0.5, -0.5, -0.4, 0.5, 0.5, 0.4, T(0.6)); m.pop();
    m.push().move(-22.4, Y(66), -8).rotZ(-0.1); m.box(-4.6, -1, -0.6, 4.6, 1, 0.6, T(0.6)); m.pop();
    m.tube([[-23.4, Y(62), -17], [-22.6, Y(73.4), -15.6]], 1, 6, { ...RUST, cap: true });
    // штоки и траверса с плитой: ход — шесть секунд (живая часть); в неподвижной форме — стоит в верхней точке
    if (!opt.live) jkPress(m, Y, 0);
    // жёлоб и рольганг: оттуда выходит куб — свежий стоит на роликах
    // (короб жёлоба и зев — в рост куба: он выезжает из зева, не сквозь стенку)
    m.box(-32, Y(-4), -7, PX1, Y(19.4), PZ1 + 6, T(0.3)); m.box(-30, Y(4), PZ1 + 6, -20, Y(16), PZ1 + 6.08, { ...SHADE, id: m.id() }); m.box(-30, Y(16), PZ1 + 6, -20, Y(16.6), PZ1 + 6.2, T(0.5)); m.box(PX1, Y(5.2), -6.4, PX1 + 0.08, Y(18.8), PZ1 + 6, { ...SHADE, id: m.id() });
    { const id = m.id(); for (const z of [-6.2, 3.4]) m.box(PX1, Y(4), z, -8.5, Y(5.6), z + 0.8, T(0.3, { id })); for (let x = PX1 + 1; x < -9; x += 2.3) m.tube([[x, Y(5.3), -5.8], [x, Y(5.3), 3.8]], 0.55, 5, T(0.62, { id })); for (const x of [PX1 + 1.4, -10]) for (const z of [-5.8, 3.8]) m.box(x - 0.4, Y(-4), z - 0.4, x + 0.4, Y(4), z + 0.4, T(0.2, { id })); }
    if (!opt.live) jCube(m, -13.9, Y(8.4), JK_CUBE_Z, 9, false); }
  // ── фура без тягача: короб гофрой, рама, опоры, колёса; в борту к идущему — пробоина ──
  { const y0 = g(24, -48), Y = v => y0 + v, top = x => FL + 14 - Math.abs(x - 25) * 0.35, iron = T(0.4);
    m.box(TX0, Y(FL), TZ0, TX1, Y(TT), TZ1, { ...iron, skip: 'f' }); m.box(TX0, Y(6), TZ0 + 1, TX1, Y(FL), TZ1 - 1, T(0.26));
    { const id = m.id(), o = { ...iron, id }, q = (a, b, c, d) => m.poly([a, b, c, d].map(([x, y]) => [x, Y(y), TZ1]), o);       // борт с пробоиной: края рваные
      q([TX0, FL], [12, FL], [12, TT], [TX0, TT]); q([38, FL], [TX1, FL], [TX1, TT], [38, TT]); q([12, top(12)], [25, top(25)], [25, TT], [12, TT]); q([25, top(25)], [38, top(38)], [38, TT], [25, TT]); }
    m.poly([[11, Y(FL), TZ1 - 1.3], [39, Y(FL), TZ1 - 1.3], [39, Y(24.5), TZ1 - 1.3], [11, Y(24.5), TZ1 - 1.3]], SHADE);                 // за пробоиной — темно
    { const id = m.id(); for (let x = 12.4; x < 37.4; x += 1.7) { const a = top(x), b = top(x + 1.2), d = 1 + hh(x, 2, 153) * 1.6; m.poly([[x, Y(a), TZ1], [x + 1.2, Y(b), TZ1], [x + 0.6, Y(Math.min(a, b) - d), TZ1 - 0.7]], T(0.8, { id })); }
      for (const [x, s] of [[12, 1], [38, -1]]) for (let y = FL + 1; y < top(x) - 1; y += 2.2) m.poly([[x, Y(y), TZ1], [x, Y(y + 1.5), TZ1], [x + s * (0.8 + hh(y, 3, 155)), Y(y + 0.8), TZ1 - 0.7]], T(0.7, { id }));
      for (let k = 0; k < 6; k++) m.box(11 + k * 5, Y(25 + (k & 1)), TZ1, 11.5 + k * 5, Y(27 + (k & 1)), TZ1 + 0.06, { ...NIGHT, id }); }   // вмятина волной
    { const id = m.id(); for (let x = TX0 + 1.2; x < TX1; x += 2.5) { const lo = x > 12 && x < 38 ? top(x) + 0.6 : FL + 0.4; m.box(x, Y(lo), TZ1, x + 0.5, Y(TT - 0.5), TZ1 + 0.28, T(0.5, { id })); m.box(x, Y(FL + 0.4), TZ0 - 0.28, x + 0.5, Y(TT - 0.5), TZ0, T(0.3, { id })); } }   // гофра
    { const id = m.id(); m.box(TX0, Y(38.6), TZ1, TX1, Y(39.6), TZ1 + 0.36, T(0.28, { id })); m.box(TX0, Y(12.6), TZ1, 12, Y(13.6), TZ1 + 0.36, T(0.28, { id })); m.box(38, Y(12.6), TZ1, TX1, Y(13.6), TZ1 + 0.36, T(0.28, { id })); }   // пояса короба
    { const id = m.id(); for (let k = 0; k < 12; k++) { const x = TX0 + 1 + hh(k, 7, 145) * 46, y = FL + 8 + hh(k, 8, 147) * 20; if (x > 11 && x < 39 && y < 26) continue; m.box(x, Y(y), TZ1 + 0.28, x + 0.5 + (k & 1) * 0.4, Y(y + 2 + hh(k, 9, 149) * 5), TZ1 + 0.34, T(k % 3 ? 0.22 : 0.3, { id })); } }   // ржа потёками
    { const zc = (TZ0 + TZ1) / 2, id = m.id(); for (const [za, zb] of [[TZ0 + 0.6, zc - 0.2], [zc + 0.2, TZ1 - 0.6]]) { m.box(TX1, Y(FL + 0.6), za, TX1 + 0.3, Y(TT - 0.6), zb, T(0.34, { id })); m.box(TX1 + 0.3, Y(FL + 2), (za + zb) / 2 - 0.2, TX1 + 0.6, Y(TT - 2), (za + zb) / 2 + 0.2, T(0.6, { id })); } }   // задние двери, штанги запоров
    for (const z of [TZ0 + 2.6, TZ1 - 2.6]) { m.box(4.4, Y(-5), z - 0.6, 5.6, Y(6), z + 0.6, T(0.6)); m.box(3, Y(-5), z - 1.4, 7, Y(0.5), z + 1.4, T(0.3)); }   // опоры — тягача нет
    for (const x of [37.5, 45]) for (const z of [TZ0 + 1.6, TZ1 - 1.6]) wheel(m, x, Y(3.2), z, 3.2, 1.3, false, 0.4);
    m.box(34, Y(4.6), TZ0 + 2, 48.5, Y(6), TZ1 - 2, T(0.2)); }
  // ── белая машина — не в кубе: носом в борту фуры, к идущему задом ──
  { const [cx, cz] = CAR, y0 = g(cx, cz + 16), white = T(0.88), wid = m.id();
    m.push().move(cx, y0, cz);
    m.box(-13.5, 5, -25.5, 13.5, 13, 25.5, { ...white, id: wid });                                      // кузов
    m.taper(-13.2, -9, 13.2, 19.5, 13, -11.4, -3, 11.4, 14, 21.6, { ...white, id: wid });                // кабина: крыша уходит в пробоину
    m.push().move(0, 13, -15).rotX(-0.5); m.box(-12.6, 0, -6, 12.6, 0.5, 0, T(0.8)); m.pop();          // капот вздыблен
    { const id = m.id(), o = { ...SHADE, id }, zr = y => 19.5 - (y - 13) / 8.6 * 5.5 + 0.06, P = (x, y) => [x, y, zr(y)];              // заднее стекло: стойки светлые, за ним — салон
      m.poly([P(-10.2, 14), P(10.2, 14), P(9.2, 20.4), P(-9.2, 20.4)], o);
      for (const hx of [-6.5, 2.5]) m.poly([[hx, 15.6, zr(15.6) + 0.05], [hx + 4, 15.6, zr(15.6) + 0.05], [hx + 4, 18.6, zr(18.6) + 0.05], [hx, 18.6, zr(18.6) + 0.05]], T(0.2, { id }));   // подголовники — пусто
      for (let k = 0; k < 5; k++) m.poly([[2.5 + k, 15 + k * 0.6, zr(15 + k * 0.6) + 0.08], [3.5 + k, 15 + k * 0.6, zr(15 + k * 0.6) + 0.08], [3.5 + k, 15.7 + k * 0.6, zr(15.7 + k * 0.6) + 0.08], [2.5 + k, 15.7 + k * 0.6, zr(15.7 + k * 0.6) + 0.08]], T(0.56, { id }));   // ремень пристёгнут через ничто
      TOWN_INK.car(m, { zr });
      m.poly([[4.4, 19, zr(19) + 0.08], [6.2, 19, zr(19) + 0.08], [6.2, 19.7, zr(19.7) + 0.08], [4.4, 19.7, zr(19.7) + 0.08]], T(0.8, { id })); }   // акт под стеклом
    { const id = m.id(); for (const s of [-1, 1]) { const x = y => s * (13.2 - (y - 13) / 8.6 * 1.8 + 0.05); m.poly([[x(14.2), 14.2, -7], [x(14.2), 14.2, 17.4], [x(20.4), 20.4, 13.2], [x(20.4), 20.4, -3.4]], { ...SHADE, id }); m.box(s * 13.5, 5, 13, s * 13.56, 9.4, 21, { ...NIGHT, id }); m.box(s * 13.5, 5, -21, s * 13.56, 9.4, -13, { ...NIGHT, id }); } }   // боковые стёкла, арки
    m.box(-14, 5, 25.5, 14, 9, 26.4, T(0.74)); m.box(-14, 4.2, 25, 14, 5, 26.4, T(0.4));                 // бампер
    { const id = m.id(); for (const x of [-12.5, 9.5]) m.box(x, 9.4, 25.5, x + 3, 11.4, 25.58, { ...DULL_RED, id }); }   // фонари — давно не горят
    { const id = m.id(); m.box(-4.5, 6, 26.4, 4.5, 8.6, 26.48, { ...BONE, id }); }   // номер: AUTOPILOT — штрихами
    for (const x of [-12.4, 12.4]) for (const z of [17, -17]) wheel(m, x, 3.5, z, 3.5, 1.5, true, 0.5);
    m.pop(); }
  // ── штабель спереди и куб справа от машины ──
  { const y0 = g(2, -2); for (const [x, t, z, v] of [[-3.2, 0, -3, 1], [6.9, 0, -1.4, 2], [-2.6, 1, -2.6, 3], [7.4, 1, -1.8, 4], [2.2, 2, -2.2, 5]]) jCube(m, x, y0 + t * 10.15, z, v, false); jCube(m, 45.2, g(45, -1), -1, 6, false); }
  // ── земля: масло, болты, колпак ──
  { const id = m.id(), spot = (x, z, rx, rz) => { const y = g(x, z) + 0.1; m.poly(Array.from({ length: 10 }, (_, k) => [x + Math.cos(-k / 10 * TAU) * rx, y, z + Math.sin(-k / 10 * TAU) * rz]), G(0.08, { id })); };
    spot(-6, 9, 9, 2.4); spot(26, 12, 11, 1.8); for (const [x, z] of [[-16, 8], [7, 9], [41, 10], [-33, 7]]) m.box(x, g(x, z), z, x + 0.5, g(x, z) + 0.3, z + 0.5, T(0.7, { id: m.id() }));
    m.push().move(4.5, g(4.5, 10) + 0.1, 10); m.lathe([[1.6, 0], [1.2, 0.5], [0, 0.6]], 8, { smooth: true, ...T(0.62) }); m.pop(); }
  return m;
}

// ── ПИЦЦЕРИЯ «ВАВИЛОН» ── «Трёхэтажная руина. Неоновая вывеска „ВАВИЛОН“: буква „В“ мигает уже одиннадцать лет,
// остальные шесть мертвы… Внутри 47 столов… 47 меню под стеклом… Печь разбита, но внутри тёплая… Коврик гласит:
// „Welcome“. Справа, в кустах, — пирамида из пустых коробок от пиццы. На верхней — выцветший чек». Кирпич рядами,
// над окнами копоть — был пожар; окна с рамами, осколки, где-то обрывок занавески; справа третий этаж обрушен —
// рваная кладка с арматурой. Первый этаж в штукатурке: витрина без стекла (столы рядами вглубь, у дальней стены печь —
// в зеве тлеет), дверь (на косяках счёт карандашом), окно, заколоченное крест-накрест. Вывеска коробом на кронштейнах:
// живая «В» киноварью с костяным верхом, мёртвые трубки серые, кое-где битые. Глубина дома — сорок четыре (п)
const PZ = { W: 68, WU: 66, D: 44, F1: 33, FR: 29, ZF: 1, LIFT: 0.8 };
const GLYPH = { В: ['XXX.', 'X..X', 'XXX.', 'X..X', 'XXX.'], А: ['.XX.', 'X..X', 'XXXX', 'X..X', 'X..X'], И: ['X..X', 'X..X', 'X.XX', 'XX.X', 'X..X'], Л: ['.XXX', '.X.X', '.X.X', '.X.X', 'XX.X'], О: ['.XX.', 'X..X', 'X..X', 'X..X', '.XX.'], Н: ['X..X', 'X..X', 'XXXX', 'X..X', 'X..X'] };
const pzTop = x => (x > 14 ? 80 - Math.floor(hh(x + 70, 3, 223) * 4) - (x - 14) * 0.42 : 80 - Math.floor(hh(x + 70, 3, 223) * 2));   // рваный верх; справа пролом
// стена с проёмами без откосов (их ставит recess либо свой интерьер): сетка по краям проёмов
function wallCut(m, x0, x1, y0, y1, z, holes, ink) {
  const cut = (a, b, k0, k1) => [...new Set([a, b, ...holes.flatMap(h => [h[k0], h[k1]])])].filter(v => v >= a && v <= b).sort((p, q) => p - q), xs = cut(x0, x1, 'x0', 'x1'), ys = cut(y0, y1, 'y0', 'y1'), id = ink.id ?? m.id();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (holes.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue; m.quad([xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], { ...ink, id }); }
}
// швы кладки: тонкие строки через step, с разрывами на проёмах
function seams(m, x0, x1, y0, y1, z, holes, step, ink) {
  for (let y = y0 + step; y < y1 - 0.01; y += step) { let x = x0; const hs = holes.filter(h => h.y0 < y + 0.14 && h.y1 > y).sort((a, b) => a.x0 - b.x0);
    for (const h of [...hs, { x0: x1, x1 }]) { if (h.x0 > x + 0.01) m.quad([x, y, z], [h.x0, y, z], [h.x0, y + 0.14, z], [x, y + 0.14, z], ink); x = Math.max(x, h.x1); } }
}
// вывеска: «В» мигает одиннадцать лет — горит, гаснет, вспыхивает на миг, гаснет (игра: draw_pizzeria); мёртвые буквы
// по очереди искрят — раз в минуту, на миг; печь внутри тёплая — зев дышит медленно, шесть секунд, как угли
export const signOn = tk => { const q = pos(tk) % 150; return q < 96 || (q > 104 && q < 112); };
export const signSpark = (tk, i) => { const q = (Math.floor(pos(tk)) + i * 517) % 3600; return q < 5 ? q : -1; };
export const ovenGlow = tk => 0.5 + 0.5 * Math.sin(pos(tk) / 360 * TAU);
// буквы вывески — трубками, по прописи: каждая отдельно, чтобы первая жила своей жизнью
let PZL = null; const pzLetters = () => PZL || (PZL = [...'ВАВИЛОН'].map((ch, i) => handLines(ch, 6.2, { seed: 3 }).lines.map(P => P.map(([a, b]) => [-19.6 + i * 5.15 + a, 32.7 + b]))));
function pzB(m, on) { neon(m, (u, v, n) => [u, v, PZ.ZF + 3.6 + n], pzLetters()[0], { r: 0.3, off: 0.6, on: true, o: on ? RED_S : DULL_RED }); }      // «В»: горит — киноварью; погасла — тёмно-красным
const pzOven = (m, a) => { m.push().move(-16, 1, -27.5); m.box(-1.2, 1.5, 6.06, 1.2, 2.5, 6.1, { ...DULL_RED, tone: 0.25 + 0.75 * a, id: m.id() }); m.pop(); };
export function livePizzeria(m, tk) {
  m.push().move(0, PZ.LIFT, 0);
  pzB(m, signOn(tk));
  for (let i = 1; i < 7; i++) { const q = signSpark(tk, i); if (q >= 0) { const x = -20 + i * 5 + (q & 3), y = 36 - (i & 3); m.box(x, y, PZ.ZF + 3.8, x + 1, y + 1, PZ.ZF + 3.9, { ...LINE, id: m.id() }); } }
  pzOven(m, ovenGlow(tk));
  m.pop();
}
export function buildPizzeria(m, g, opt = {}) {
  buildScaffold(m, g);                                                                                   // сзади леса: одни строят, другие разбирают (q_babel.js)
  const { W, WU, D, F1, FR, ZF } = PZ, brick = T(0.42), plaster = T(0.62), conc = T(0.72), mort = { ...T(0.2), id: m.id() };
  m.push().move(0, PZ.LIFT, 0);                                                                          // дом — на своей площадке, чуть выше земли у порога
  // окна верхних этажей: [x0, низ, верх, этаж, номер]; третий — до пролома
  const WIN = []; for (const [y0, y1, fl] of [[63, 76, 3], [41, 54, 2]]) for (let k = 0; k < 7; k++) { const x0 = -60 + k * 18; if (!(fl === 3 && x0 + 11 > 15)) WIN.push({ x0: x0 - 1, x1: x0 + 11, y0, y1, fl, k, depth: 1.8, back: { ...NIGHT, tone: 0.03 }, jamb: T(0.2), mx: [x0 + 4.5], my: [y1 - 6.5], bar: T(0.24), barW: 0.8 }); }
  // ── верхние этажи: кирпич; швы рядами; карниз между этажами; подоконники; копоть над окнами ──
  wall(m, -WU, WU, F1, 56, 0, WIN.filter(w => w.fl === 2), brick); wall(m, -WU, 14, 59, 79, 0, WIN.filter(w => w.fl === 3), brick);
  seams(m, -WU, WU, F1, 56, 0.04, WIN.filter(w => w.fl === 2), 2.3, mort); seams(m, -WU, 14, 59, 79, 0.04, WIN.filter(w => w.fl === 3), 2.3, mort);
  m.box(-W, 56, -D - 1, W, 59, 1, conc);
  { const id = m.id(); for (let x = -WU; x < 14; x += 2) m.box(x, 79, -3, x + 2, pzTop(x), 0, { ...brick, id }); }                                          // верх рваный
  { const id = m.id(), sid = m.id(); for (let x = 14; x < WU; x += 2) { const t = pzTop(x); m.box(x, 59, -3, x + 2, t, 0, { ...brick, tone: 0.42 - (hh(x, 1, 5) < 0.3 ? 0.06 : 0), id, skip: 'lr' }); for (let y = 61.3; y < t - 0.2; y += 2.3) m.quad([x, y, 0.04], [x + 2, y, 0.04], [x + 2, y + 0.14, 0.04], [x, y + 0.14, 0.04], { ...mort, id: sid }); } }   // справа третий этаж обрушен
  { const id = m.id(); for (let k = 0; k < 7; k++) { const x = 20 + k * 6, t = pzTop(x); m.tube([[x + 0.5, t - 1, -1.5], [x + 0.7, t + 2, -1.4], [x + 0.3 + (k & 1), t + 3.4 + (k & 1) * 2, -1.2]], 0.2, 3, { ...RUST, id }); } }   // арматура из пролома
  for (const w of WIN) { m.box(w.x0 - 1, w.y0 - 2, 0, w.x1 + 1, w.y0, 1.1, conc);                                                                         // подоконник
    { const id = m.id(); for (const [a, b, h] of [[0.4, 4.6, 2.8], [3.8, 8.6, 4], [8, 11.6, 2.4]]) m.poly([[w.x0 + a, w.y1, 0.05], [w.x0 + b, w.y1, 0.05], [w.x0 + (a + b) / 2 + 0.6, Math.min(w.y1 + h, w.fl === 2 ? 55.9 : 78.9), 0.05]], T(0.14, { id })); }   // копоть языками
    const zb = -1.8 + 0.34;
    if (hh(w.k, w.fl, 231) < 0.6) { const id = m.id(); m.poly([[w.x0, w.y1, zb], [w.x0 + 2.6, w.y1, zb], [w.x0, w.y1 - 2.4, zb]], { ...LINE, id }); m.poly([[w.x1, w.y0, zb], [w.x1 - 2.6, w.y0, zb], [w.x1, w.y0 + 2.2, zb]], { ...LINE, id }); }   // осколки по углам
    if (hh(w.k, w.fl, 233) < 0.3) m.box(w.x0 + 7, w.y1 - 8 - (w.k & 1) * 2, zb - 0.2, w.x0 + 10.4, w.y1, zb - 0.1, T(0.36)); }                                 // обрывок занавески
  // бока и зад: верхний ярус; перекрытие под третьим этажом — темно
  m.box(-WU, F1, -D, -WU + 3, 79.4, 0, { ...brick, tone: 0.46 }); m.box(WU - 3, F1, -D, WU, pzTop(WU - 1), 0, { ...brick, tone: 0.36 });
  { const id = m.id(); for (let x = -WU; x < WU; x += 4) m.box(x, F1, -D, x + 4, pzTop(x + 2), -D + 3, { ...brick, tone: 0.34, id, skip: 'lr' }); }
  m.box(-WU + 3, 54, -D + 3, WU - 3, 55, -3, T(0.08));
  { const o = { ...mort, id: m.id() }, bid = m.id();                                                                                                       // бока: швы кладки наверху; по штукатурке — трещина и осыпь до кирпича
    for (const [x, top] of [[-WU - 0.04, 79], [WU + 0.04, pzTop(WU - 1) - 0.4]]) for (let y = F1 + 2.3; y < top; y += 2.3) { const cut = [[41, 54], [63, 76]].some(([a, b]) => y + 0.14 > a && y < b && (x < 0 || a < 60));
      for (const [za, zb] of cut ? [[-D, -38.2], [-27.8, -20.2], [-9.8, 0]] : [[-D, 0]]) m.quad([x, y, za], [x, y, zb], [x, y + 0.14, zb], [x, y + 0.14, za], o); }
    for (const sx of [-1, 1]) { const x = sx * (W + 0.05); let y = 29, z = -13 - (sx > 0 ? 10 : 0);
      for (let k = 0; k < 9; k++) { const z2 = z + (hh(k, sx, 61) - 0.5) * 3.4, y2 = y - 2.8; m.quad([x, y, z - 0.12], [x, y, z + 0.12], [x, y2, z2 + 0.12], [x, y2, z2 - 0.12], o); z = z2; y = y2; }
      m.poly([[x, -6, -41], [x, -6, -29], [x, 3, -31], [x, 6.4, -36], [x, 2.4, -41]], { ...brick, id: bid }); for (let yy = -4; yy < 5; yy += 2.3) m.quad([x + sx * 0.03, yy, -40.6], [x + sx * 0.03, yy, -30.4 - Math.max(0, yy) * 0.8], [x + sx * 0.03, yy + 0.14, -30.4 - Math.max(0, yy) * 0.8], [x + sx * 0.03, yy + 0.14, -40.6], o); } }
  { const id = m.id(), dark = { ...SHADE, id };                                                                                                           // окна на боках и сзади (в рисунке — один фасад; п): тёмные проёмы, подоконники
    for (const [y0, y1, left, right] of [[41, 54, true, true], [63, 76, true, false]]) for (const z of [-15, -33]) { if (left) { m.quad([-WU - 0.05, y0, z + 5], [-WU - 0.05, y0, z - 5], [-WU - 0.05, y1, z - 5], [-WU - 0.05, y1, z + 5], dark); m.box(-WU - 1, y0 - 2, z - 6, -WU, y0, z + 6, conc); }
      if (right) { m.quad([WU + 0.05, y0, z - 5], [WU + 0.05, y0, z + 5], [WU + 0.05, y1, z + 5], [WU + 0.05, y1, z - 5], dark); m.box(WU, y0 - 2, z - 6, WU + 1, y0, z + 6, conc); } }
    for (let k = 0; k < 7; k++) { const x0 = -60 + k * 18; m.quad([x0 + 10, 41, -D - 0.05], [x0, 41, -D - 0.05], [x0, 54, -D - 0.05], [x0 + 10, 54, -D - 0.05], dark); if (x0 + 11 <= 15) m.quad([x0 + 10, 63, -D - 0.05], [x0, 63, -D - 0.05], [x0, 76, -D - 0.05], [x0 + 10, 76, -D - 0.05], dark); } }
  // ── первый этаж: штукатурка; фриз; проёмы витрины, двери, заколоченного окна ──
  const SHOP = { x0: -61, x1: -1, y0: 3, y1: 27 }, DOOR = { x0: 4, x1: 24, y0: 0, y1: 27, depth: 2.4, back: T(0.74), jamb: T(0.7) }, BRD = { x0: 29, x1: 59, y0: 5, y1: 27, depth: 1.8, back: { ...NIGHT, tone: 0.05 }, jamb: T(0.24) };
  m.box(-W, -6, -D - 1, W, F1, ZF, { ...plaster, skip: 'f' });
  wallCut(m, -W, W, -6, FR, ZF, [SHOP, DOOR, BRD], plaster); recess(m, DOOR, ZF); recess(m, BRD, ZF);
  m.box(-W - 0.5, FR, -D - 1.5, W + 0.5, F1, ZF + 0.6, conc);                                                                                             // фриз под вывеской
  { const id = m.id(), bz = ZF + 0.04, o = { ...brick, id }; m.poly([[-68, 18, bz], [-68, 9, bz], [-65, 8, bz], [-62, 13, bz], [-64, 20, bz]], o); m.poly([[32, -6, bz], [46, -6, bz], [42, 5, bz], [34, 4, bz]], o);    // где штукатурка осыпалась — кирпич
    for (const [xa, xb, ya, yb] of [[-67.6, -63, 9.6, 18], [33.4, 44, -4, 4]]) for (let y = ya; y < yb; y += 2.3) m.quad([xa, y, bz + 0.03], [xb - (yb - y) * 0.2, y, bz + 0.03], [xb - (yb - y) * 0.2, y + 0.14, bz + 0.03], [xa, y + 0.14, bz + 0.03], mort); }
  // витрина: стекла нет; зал — столы рядами вглубь, на каждом меню под стеклом; у дальней стены печь куполом — разбита, в зеве тлеет
  { const { x0, x1, y0, y1 } = SHOP, zb = -33, fy = 1, id = m.id();
    m.quad([x0, fy, ZF], [x1, fy, ZF], [x1, fy, zb], [x0, fy, zb], T(0.3, { id })); m.quad([x0, y1 + 1, zb], [x1, y1 + 1, zb], [x1, y1 + 1, ZF], [x0, y1 + 1, ZF], T(0.12, { id }));
    m.quad([x0, fy, zb], [x0, fy, ZF], [x0, y1 + 1, ZF], [x0, y1 + 1, zb], T(0.26, { id })); m.quad([x1, fy, ZF], [x1, fy, zb], [x1, y1 + 1, zb], [x1, y1 + 1, ZF], T(0.2, { id })); m.quad([x0, fy, zb], [x1, fy, zb], [x1, y1 + 1, zb], [x0, y1 + 1, zb], T(0.22, { id: m.id() }));
    for (const [qa, qb] of [[[x0, y0], [x1, y0 - 0.9]], [[x0, y1], [x1, y1 + 0.9]]]) m.box(qa[0], Math.min(qa[1], qb[1]), ZF - 1.2, qb[0], Math.max(qa[1], qb[1]), ZF + 0.3, T(qa[1] > 10 ? 0.6 : 0.5));   // подоконник и верх рамы
    m.box(-32.4, y0, ZF - 0.9, -31.6, y1, ZF - 0.1, T(0.26));                                                                                              // импост
    { const sid = m.id(), zg = ZF - 0.5; for (const [ax, ay, dx, dy] of [[x0, y1, 3, -2.6], [x0, y0, 2.2, 2], [x1, y1, -2.4, -2], [x1, y0, -3, 2.4], [-31.6, y1, 2, -2.2]]) m.poly([[ax, ay, zg], [ax + dx, ay, zg], [ax, ay + dy, zg]], { ...LINE, id: sid }); }   // стекло по краям
    for (const [row, n, gap, z] of [[0, 8, 7, -27], [1, 7, 8, -18], [2, 6, 9, -9]]) for (let k = 0; k < n; k++) { const tx = -57.5 + k * gap + (row === 0 ? 1 : 0), tid = m.id();
      m.box(tx - 2.3, fy + 5, z - 2.3, tx + 2.3, fy + 5.6, z + 2.3, T(0.3, { id: tid })); m.box(tx - 0.4, fy, z - 0.4, tx + 0.4, fy + 5, z + 0.4, T(0.16, { id: tid })); m.box(tx - 1.2, fy, z - 1.2, tx + 1.2, fy + 0.3, z + 1.2, T(0.16, { id: tid }));
      m.box(tx - 1.3, fy + 5.6, z - 1.7, tx + 1.3, fy + 5.68, z + 1.7, { ...LINE, id: m.id() });                                                             // меню под стеклом — бликом
      if (row > 0) { m.box(tx - 4.4, fy + 3, z - 1, tx - 2.8, fy + 3.4, z + 1, T(0.2, { id: tid })); m.box(tx - 4.5, fy, z - 1, tx - 4.2, fy + 7, z + 1, T(0.2, { id: tid })); } }   // стул
    m.push().move(-16, fy, -27.5); m.lathe([[6, 0], [6, 4.6], [5.5, 7.2], [4, 9.4], [2, 10.5], [0, 10.9]], 12, { smooth: true, ...T(0.4) }); m.box(-6.2, 4.3, -6.2, 6.2, 4.9, 6.2, T(0.5));   // печь куполом
    { const id = m.id(), P = (a, r, y) => [Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 1.02]; m.poly([P(0.5, 5.5, 7.2), P(1.3, 5.5, 7.2), P(1.4, 4, 9.4), P(0.9, 2.6, 10.2), P(0.4, 4, 9.4)], { ...SHADE, id }); m.poly([P(0.9, 2.6, 10.2), P(1.4, 4, 9.4), P(1.9, 3.4, 9.7)], { ...SHADE, id }); }   // в куполе пролом
    m.box(-2, 1.4, 5.5, 2, 5.6, 6.06, { ...SHADE, id: m.id() }); m.pop(); if (!opt.live) pzOven(m, 0.6); }   // зев; тепло — дышит (живая часть)
  // дверь: косяки светлые — на них счёт карандашом: пятёрки гроздьями, девять и ещё две; коврик
  { const zb = ZF - 2.4, id = m.id(); m.box(8, 0, zb - 0.5, 20, 24, zb + 0.06, { ...T(0.3), id }); m.box(8, 0, zb + 0.06, 8.6, 24, zb + 0.14, T(0.16, { id })); m.box(19.4, 0, zb + 0.06, 20, 24, zb + 0.14, T(0.12, { id }));
    m.box(9, 15, zb + 0.06, 19, 22, zb + 0.12, T(0.14, { id })); m.box(10, 16, zb + 0.12, 18, 21, zb + 0.16, { ...SHADE, id }); m.box(18, 11, zb + 0.06, 18.8, 13, zb + 0.5, T(0.7));   // окошко двери — темно; ручка
    const pid = m.id(), pen = { ...T(0.2), id: pid };
    for (let k = 0; k < 9; k++) { const jx = k < 5 ? 4.6 : 21.4, y = 24 - (k < 5 ? k : k - 5) * 4; for (const dx of [0, 0.55, 1.1, 1.65]) m.box(jx + dx, y - 2, zb + 0.06, jx + dx + 0.2, y, zb + 0.1, pen); m.poly([[jx - 0.2, y - 1.7, zb + 0.1], [jx + 2.1, y - 0.6, zb + 0.1], [jx + 2.1, y - 0.4, zb + 0.1], [jx - 0.2, y - 1.5, zb + 0.1]], pen); }
    for (const dx of [0, 0.7]) m.box(21.4 + dx, 6, zb + 0.06, 21.6 + dx, 8, zb + 0.1, pen);                                                                 // и ещё две — сорок семь
    const my = g(14, 4) - PZ.LIFT; m.box(4, my - 0.3, ZF, 24, my + 0.5, ZF + 5.4, T(0.08)); TOWN_INK.mat(m, { y: my + 0.5 }); }   // «Welcome»; ключ под ним не видно
  // заколоченное окно: доски поперёк и крест-накрест, гвозди
  { const id = m.id(); for (let k = 0; k < 4; k++) { const y = 22 - k * 5; m.box(28.5, y, ZF - 0.5, 59.5, y + 2, ZF + 0.3, T(0.34, { id: (id + k) % 250 + 1 })); m.box(30.5 + (k & 1) * 24, y + 0.8, ZF + 0.3, 31.1 + (k & 1) * 24, y + 1.4, ZF + 0.38, T(0.7, { id })); }
    for (const s of [-1, 1]) { m.push().move(44, 16, ZF + 0.6).rotZ(s * 0.588); m.box(-18, -1, -0.3, 18, 1, 0.3, T(s < 0 ? 0.4 : 0.3)); m.pop(); } }
  // ── вывеска: короб на кронштейнах, провод по низу; «В» живая — киноварью, верх костью; мёртвые трубки серые, кое-где битые ──
  { const z0 = ZF + 1.4, z1 = ZF + 3.6, dead = m.id();
    m.box(-23, 31, z0, 17, 40, z1, T(0.12)); m.box(-23, 40, z0, 17, 40.4, z1 + 0.2, T(0.3)); for (const x of [-21, 15]) m.box(x - 0.4, 28, ZF + 0.6, x + 0.4, 31, z0 + 1, T(0.2));
    { const id = m.id(); for (let k = 0; k < 35; k += 3) m.box(-20 + k, 31.4, z1, -18.2 + k, 31.9, z1 + 0.08, T(0.3, { id })); }
    pzLetters().forEach((L, i) => { if (i) neon(m, (u, v, n) => [u, v, z1 + n], L, { r: 0.24, off: 0.55, on: false, id: dead }); });                                     // «В» — живая (pzB)
    if (!opt.live) pzB(m, true); }
  m.pop();
  // ── справа в кустах — пирамида коробок от пиццы; на верхней — чек ──
  { const bx = 49, bz = 6, y0 = g(61, 18);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 4 - l; j++) { const id = m.id(); m.push().move(bx + l * 3 + i * 6 + 3, y0 + l * 3, bz + l * 3 + j * 6 + 3).rotY((hh(i + l * 5, j, 241) - 0.5) * 0.16);
      m.box(-2.95, l ? 0 : -1.5, -2.95, 2.95, 2.9, 2.95, T(0.66, { id })); m.box(-2.95, 2.9, -2.95, 2.95, 2.98, 2.95, T(0.8, { id })); m.box(-2.98, 1.38, -2.98, 2.98, 1.52, 2.98, { ...NIGHT, id, skip: 'ud' }); if (j === 3 - l) m.box(-1, 0.3, 2.95, 1, 1.1, 3.01, T(0.4, { id })); m.pop(); }   // коробки плоские — по две в ряду; жирное пятно
    m.push().move(bx + 12, y0 + 12.02, bz + 12).rotY(0.4).rotX(0.12); m.box(-1.6, 0, -2.2, 1.6, 0.06, 2.2, { ...BONE, id: m.id() }); TOWN_INK.receipt(m); m.pop();   // чек выцвел
    for (const [x, z, r] of [[45, 8, 3.2], [43.5, 14, 2.6], [45.5, 21, 2.8], [77, 9, 3], [78.5, 16, 2.6], [77, 24, 3.2], [44, 28, 2.2], [79, 30, 2.4]]) { const y = g(x, z); ball(m, x, y + r * 0.7, z, r, T(0.2), 6); ball(m, x + r * 0.6, y + r * 1.3, z - 0.6, r * 0.66, T(0.26), 5);
      m.tube([[x - 1, y, z + 1], [x - 1.6, y + r * 1.9, z + 1.4]], 0.14, 3, T(0.3)); m.tube([[x + 1.2, y, z + 0.6], [x + 2.2, y + r * 2.2, z + 1]], 0.14, 3, T(0.24)); } }   // кусты, стебли
  return m;
}

// вывеска с печью горит со своей стеной, бадьи — с блоками: порознь (lives)
const LIVES_PIZZERIA = [(m, tk) => livePizzeria(m, tk), liveScaffold];

// ── ТАБЛИЦА · трасса на востоке, часть вторая: [место, сборщик, мера, сдвиг, упоры, поляна, o] ──
export const ROAD_B = [
  // мост: поезд стоит прямо перед западным пролётом (рельсы идут под эстакадой) — смотреть лучше с юго-востока
  ['overpass', buildOverpass, 3, [0, 0], [[-66, -42, OV.ZC - 9, OV.ZC + 9], [-20, -6, OV.ZC - 8, OV.ZC + 8], [27, 37, OV.ZC - 8, OV.ZC + 8], [-6.5, 27, OV.ZC - 8, OV.ZC + 8]], [-68, 52, OV.ZC - 12.5, 4.5], { view: [150, 13], live: liveOverpass, lives: LIVES_OVERPASS }],
  // ракета отодвинута от настила на шаг к северо-востоку (п): в мере ×3 стабилизаторы вставали под самую кромку моста
  ['rocket', buildRocket, 3, [6, -18], [[0, 0, 7.5], [-17, 3, 1.6], ...PROPS.map(([x, z]) => [x, z, 1.5]), [-9.6, -8.4, 2.4]], [-23, 12, -19, 9], { view: [140, 16], live: liveRocket, own: paced(240), close: { r: 112, build: nearRocket } }],      // мелочь ярусов — со ста единиц: дальше она одна рябь
  // кладбище машин: между прессом, штабелем, машиной и фурой можно ходить
  ['junkyard', buildJunkyard, 2, [0, 0], [[JK.PX0 - 3, JK.PX1, JK.PZ0 - 3, JK.PZ1 + 6.5], [JK.PX1, -8, -6.6, 4.6], [-8.6, 12.2, -8.4, 4], [12, 39, -45, 6.5], [39.8, 50.6, -6.4, 4.4], [JK.TX0, JK.TX1 + 1, JK.TZ0 - 0.5, JK.TZ1 + 0.5], [-15.5, 47.5, JK.WALL_Z - 5.5, JK.WALL_Z + 5.5]],
    [-49, 53, -72, 14], { view: [190, 9], live: liveJunkyard, lives: LIVES_JUNKYARD }],
  // пиццерия: под домом земля вырезана (дом стоит на своей площадке; зал за витриной — со своим полом)
  ['pizzeria', buildPizzeria, 2, [0, 0], [[-PZ.W - 1, PZ.W + 1, -PZ.D, PZ.ZF + 1], [47.5, 74.5, 5, 31], ...BABEL_FEET], [-74, 82, -66, 36],
    { holes: [['p', [-PZ.W, -PZ.D - 1], [PZ.W, -PZ.D - 1], [PZ.W, PZ.ZF], [-PZ.W, PZ.ZF]]], view: [235, 10], live: (m, tk, E, g, mem = {}) => { for (const f of LIVES_PIZZERIA) f(m, tk, E, g, mem); }, lives: LIVES_PIZZERIA, close: { r: 215, build: nearScaffold } }],      // r — от порога: до лесов отсюда сто единиц
];
