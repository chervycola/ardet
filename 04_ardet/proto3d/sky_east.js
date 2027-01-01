// ═══════════════════════════════════════
// ВЕЩИ ОТВЕЧАЮТ ПОГОДЕ · восток (кольца 4, 6–9) и равнина (1, 4, 7, 9). Свод и правила записи — skythings.js; что в небе — skyair.js AIR; замысел — weave/SKY_3D_2026-12-31.md §4.
//   Каждая вещь делает ровно то, что о ней уже сказано: лист на столбе — «совпадает с настоящим дождём один в один» (world_cells.js Ж57), голодный камень — «строку заливает
//   первой, годы — потом» (relooks.js:214), чаша бабы — «в чаше дождевая вода» (arch_backs.js:16) … Новых слов нет: на камне — его же годы и строка, подлинником.
// Чистый модуль: ни холста, ни страницы, ни часов, ни случая — tk, AIR.t, память вещи и хеш от номера (проверки — test/sky_east.mjs).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { toWall, fromWall, planAt } from './archadds.js';
import { write, draw } from './ink.js';
import { dropAt } from './skydrop.js';
import { AIR } from './skyair.js';
import { _sky, FALLS, reachAt, WX } from './skygame.js';
import { sound } from './roadkit.js';
import { wind as WIND } from '../src/world/wind.js';
import { TOWN } from '../src/world/disc.js';

const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
const roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.8, code: C.CINNABAR, emis: 0 };

// за городком вещи стоят лицом к нему (тот же счёт, что faceOf в main.js)
export const toTown = (x, y) => Math.atan2((TOWN.x0 + TOWN.x1) / 2 - x, (TOWN.y0 + TOWN.y1) / 2 - y);

// ── ЛИСТ С ДОЖДЁМ ── вокзал двух часов (ar_98), телеграфный столб: «лист с дождём Хиросигэ на столбе — во время случайного дождя штриховка листа совпадает с настоящим дождём один
// в один… гравюра оказалась не изображением, а прогнозом» (world_cells.js:346, Ж57). Лист — «Внезапный ливень над мостом Син-Охаси и Атакэ» (1857): дождь печатали с двух досок, крутой
// и косой. Прежнее место листа занято частушкой Н46 (ink_r6.js) — она выше, её не трогаем; лист висит под нею, на высоте глаз, вдвое крупнее.
//   Идёт подлинник — линии на бумаге стоят под тем же углом, что линии в воздухе, и той же толщины: по кости дождь печатается ночью, и где кончается лист, не разобрать. Угол листу
//   известен раньше неба: первые капли падают по одной, пять секунд до линий, — за них штрих и ложится, как надо. Идёт оттиск — вокруг точки, а на листе по-прежнему линия.
// Лист — в клетках: 100 × 146, как у обана; u — вправо, v — вверх.
export const SHEET = { W: 19, H: 27.8, Y: 14.2, U: 100, V: 146, LEAN: 0.2, APART: 0.042, TURN: 0.1 };   // LEAN — наклон, пока дождя не было; APART — насколько доски врозь; TURN — как быстро ложится, в секунду
const cloud = u => 123.5 + 1.5 * Math.sin(u * 0.23 + 0.6) + 0.9 * Math.sin(u * 0.57 + 2) - 5.5 * Math.exp(-(((u - 24) / 13) ** 2)) - 4 * Math.exp(-(((u - 66) / 10) ** 2));   // нижний край тучи: почти ровный, провисает в двух местах
const shore = u => 79 + 0.115 * u, crown = u => shore(u) + 3.2 + 2.6 * Math.abs(Math.sin(u * 0.31 + 1)) + 1.6 * Math.abs(Math.sin(u * 0.77)) + (u > 58 && u < 64 ? 4.5 : 0);                         // берег Атакэ наискось: деревья, крыши, вышка
export const deck = u => 21 + 30 * Math.sin(Math.min(1, (u + 4) / 148) * Math.PI) ** 0.85;                // настил моста: дугой от левого низа, вершина правее середины
// прохожие: где на мосту, куда идут, зонт (0 — рогожа на голове)
const WALKERS = [[17, 1, 0], [29, 1, 7.4], [45, -1, 8.2], [51.5, -1, 0], [66, 1, 8], [79, -1, 8.6], [87, -1, 7.6]];
// линии одной доски: sl — снос вправо на единицу вверх, n — сколько, w — толщина; рвутся сами, по жребию номера
function board(m, at, sl, n, w, seed, o) {
  for (let i = 0; i < n; i++) {
    const u0 = 5 + 90 * ((i * 0.618034 + seed * 0.37) % 1) + 0.6 * (roll(i, seed) - 0.5); let v = 9 + 6 * roll(i, seed + 1);
    for (let j = 0; j < 4 && v < 120; j++) {
      const len = 26 + 58 * roll(i * 7 + j, seed + 2), v1 = Math.min(v + len, cloud(u0) + 0.5), U = q => u0 + sl * (q - 74), lo = v, hi = v1; v = v1 + 3 + 9 * roll(i * 7 + j, seed + 3);
      const a = Math.max(lo, sl > 1e-4 ? 74 + (5 - u0) / sl : sl < -1e-4 ? 74 + (95 - u0) / sl : lo), b = Math.min(hi, sl > 1e-4 ? 74 + (95 - u0) / sl : sl < -1e-4 ? 74 + (5 - u0) / sl : hi); if (b - a < 4 || U(a) < 4.9 || U(a) > 95.1) continue;
      m.quad(at(U(a) - w / 2, a), at(U(a) + w / 2, a), at(U(b) + w / 2, b), at(U(b) - w / 2, b), o);
    }
  }
}
// slope — наклон линий: снос вправо на единицу вверх; px — точка кадра в единицах листа: ближе — линий больше и они тоньше, издали остаются туча, берег, мост и редкий штрих
export function buildSheet(m, slope, px = 0.1) {
  const k = SHEET.W / SHEET.U, id = m.id(), N = { ...NIGHT, id }, B = { ...BONE, id }, P = (u, v, z = 0) => [(u - 50) * k, v * k, z], on = z => (u, v) => P(u, v, z), W1 = Math.max(0.55, px / k * 1.02), fine = px < 0.3;
  const band = (z, us, lo, hi, o) => { for (let i = 1; i < us.length; i++) { const a = us[i - 1], b = us[i]; m.quad(P(a, lo(a), z), P(b, lo(b), z), P(b, hi(b), z), P(a, hi(a), z), o); } }, run = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), step = fine ? 30 : 12;
  // рейки, шнур, гвоздь: лист висит на столбе
  for (const y of [-1, SHEET.V]) m.box(-SHEET.W / 2 - 0.7, y * k - (y < 0 ? 0.35 : 0.1), -0.45, SHEET.W / 2 + 0.7, y * k + 0.75, 0.35, T(0.24));
  if (px < 0.7) { const w = T(0.3, { id: m.id() }); for (const s of [-1, 1]) m.tube([[s * SHEET.W * 0.46, SHEET.H + 0.7, 0], [0, SHEET.H + 3, 0.1]], 0.14, 3, w); m.box(-0.35, SHEET.H + 2.7, -0.2, 0.35, SHEET.H + 3.4, 0.6, NIGHT); }
  m.quad(P(0, 0), P(100, 0), P(100, 146), P(0, 146), B); m.quad(P(100, 0, -0.1), P(0, 0, -0.1), P(0, 146, -0.1), P(100, 146, -0.1), T(0.6));
  // туча, дальний берег, вода под мостом
  band(0.03, run(4.4, 95.6, step), cloud, () => 141.7, N); band(0.03, run(5, 95, step * 2), shore, crown, N);
  for (const [v, w] of [[9, 2.6], [13.4, 1.7], [17.2, 1.1]]) if (w * k > px * 0.8) band(0.03, run(5, 95, step), u => v - w / 2 + 0.7 * Math.sin(u * 0.2 + v), u => v + w / 2 + 0.7 * Math.sin(u * 0.2 + v), N);
  // издали — двадцать точек в ширину: туча, берег, мост, печать да редкий дождь
  if (px > 0.8) { const us = run(5, 95, 8); band(0.05, us, u => deck(u) - 3.4, u => deck(u) + 1.2, N); for (const u of [15, 36, 57, 78]) m.quad(P(u - 1.6, 8, 0.04), P(u + 1.6, 8, 0.04), P(u + 1.4, deck(u), 0.04), P(u - 1.4, deck(u), 0.04), N); m.quad(P(84, 116, 0.1), P(91.6, 116, 0.1), P(91.6, 138, 0.1), P(84, 138, 0.1), { ...RED, id }); board(m, on(0.11), slope, 6, W1, 11, N); return m; }
  // плот и плотогон
  if (fine) { m.quad(P(20, 63.4, 0.03), P(38, 65.4, 0.03), P(38, 66.8, 0.03), P(20, 65, 0.03), N); m.quad(P(33.2, 66, 0.03), P(35.4, 66, 0.03), P(34.8, 71.4, 0.03), P(33.4, 71.4, 0.03), N); m.tri(P(32.2, 71, 0.03), P(36.2, 71, 0.03), P(34.2, 73.2, 0.03), N); m.quad(P(36.4, 60, 0.03), P(37.1, 60, 0.03), P(33.9, 75, 0.03), P(33.2, 75, 0.03), N); }
  // мост: опоры, настил светлый меж двух чёрных брусьев, перила
  for (const u of [15, 36, 57, 78, 92]) for (const d of [-2.6, 2.6]) m.quad(P(u + d * 1.5 - 0.8, 8, 0.04), P(u + d * 1.5 + 0.8, 8, 0.04), P(u + d + 0.8, deck(u) - 4, 0.04), P(u + d - 0.8, deck(u) - 4, 0.04), N);
  if (fine) for (const u of [15, 36, 57, 78]) { const y = (8 + deck(u)) / 2 - 2; m.quad(P(u - 4.6, y, 0.04), P(u + 4.6, y + 1.4, 0.04), P(u + 4.6, y + 2.5, 0.04), P(u - 4.6, y + 1.1, 0.04), N); }
  const us = run(5, 95, fine ? 24 : 10); band(0.05, us, u => deck(u) - 4.4, deck, B); band(0.06, us, u => deck(u) - 5.4, u => deck(u) - 3, N); band(0.06, us, u => deck(u) - 0.55, u => deck(u) + 0.55, N); band(0.06, us, u => deck(u) + 4.6, u => deck(u) + 5.9, N);
  if (fine) for (let u = 8; u < 95; u += 7.6) m.quad(P(u - 0.45, deck(u), 0.06), P(u + 0.45, deck(u), 0.06), P(u + 0.45, deck(u) + 5, 0.06), P(u - 0.45, deck(u) + 5, 0.06), N);
  // прохожие: подол, спина вперёд, зонт — плоский купол с косой ручкой; у кого зонта нет — рогожа над головой
  for (const [u, dir, um] of WALKERS) {
    const y = deck(u) + 1.2, h = 9.4, lean = dir * 1.9; m.quad(P(u - 1.9, y, 0.07), P(u + 1.9, y, 0.07), P(u + 1.3 + lean, y + h * 0.72, 0.07), P(u - 1.3 + lean, y + h * 0.72, 0.07), N);
    if (um) { const c = u + lean * 1.7, t = y + h * 0.92, S = [[-1, -0.16], [-0.78, 0.18], [-0.4, 0.4], [0, 0.5], [0.4, 0.4], [0.78, 0.18], [1, -0.16]]; m.poly(S.map(([a, b]) => P(c - a * um * 0.62, t + b * um * 0.62 + a * dir * 0.7, 0.08)), N); if (fine) for (const a of [-0.45, 0, 0.45]) m.quad(P(c + a * um * 0.62 - 0.16, t - 0.1, 0.09), P(c + a * um * 0.62 + 0.16, t - 0.1, 0.09), P(c + a * 0.34 * um * 0.62 + 0.1, t + 0.4 * um * 0.62, 0.09), P(c + a * 0.34 * um * 0.62 - 0.1, t + 0.4 * um * 0.62, 0.09), B); }
    else m.poly([[-2.8, 0], [2.8, 0.4], [2.2, 1.9], [0, 2.9], [-2.1, 1.7]].map(([a, b]) => P(u + lean + a, y + h * 0.72 + b, 0.08)), N);
  }
  // рамка в черту; две киноварные печатки — где у листа имя серии и имя мастера: на них ни знака
  for (const [a, b, c, d] of [[4.4, 8, 95.6, 8.7], [4.4, 141, 95.6, 141.7], [4.4, 8, 5.1, 141.7], [94.9, 8, 95.6, 141.7]]) m.quad(P(a, b, 0.09), P(c, b, 0.09), P(c, d, 0.09), P(a, d, 0.09), N);
  m.quad(P(85, 118, 0.1), P(90.6, 118, 0.1), P(90.6, 137, 0.1), P(85, 137, 0.1), { ...RED, id }); m.quad(P(8.4, 30, 0.1), P(11.8, 30, 0.1), P(11.8, 41, 0.1), P(8.4, 41, 0.1), { ...RED, id });
  // дождь с двух досок: крутая и косая — по разные стороны настоящего наклона
  const wide = SHEET.W / Math.max(px, 0.02), n = Math.round(cl(wide / 11, 5, 34)), s = slope < 0 ? -1 : 1; board(m, on(0.11), slope - s * SHEET.APART, n, W1, 11, N); board(m, on(0.11), slope + s * SHEET.APART, n, W1 * 0.85, 23, N);
  return m;
}
// под каким углом лить на листе: снос дождя мира, как он виден на стене (rot — её поворот); дождя ещё не было — как напечатано
export const leanNow = A => _sky.lean || WX.skyMem.lean || (A.line ? [Math.cos(WIND.ang) * FALLS.LEAN[0], Math.sin(WIND.ang) * FALLS.LEAN[0]] : null);
export const slopeOn = (lean, rot) => (lean ? -(lean[0] * Math.cos(rot) - lean[1] * Math.sin(rot)) : SHEET.LEAN);
// лицо столба: самая передняя грань у оси x на высоте y0…y1 (столб — внутри рамки постройки, глубже её лица)
function postFace(q, x, y0, y1) {
  const { pos, idx } = q.vol; let z = -Infinity;
  for (let t = 0; t + 2 < idx.length; t += 3) { const P = [0, 1, 2].map(i => { const v = idx[t + i] * 3; return toWall(q, pos[v], pos[v + 1], pos[v + 2]); }); if (P.every(p => Math.abs(p[0] - x) < 4 && p[1] > y0 - 60 && p[1] < y1 + 60) && Math.max(...P.map(p => p[1])) > y0 && Math.min(...P.map(p => p[1])) < y1) z = Math.max(z, ...P.map(p => p[2])); }
  return z > -Infinity ? z : 0;
}
function liveSheet(m, tk, A, q, mem, E) {
  if (mem.at === undefined) { const [x] = planAt(q, 92, 89, 30); mem.at = [x, postFace(q, x, SHEET.Y, SHEET.Y + SHEET.H)]; }
  const [x, z] = mem.at, e = toWall(q, E.ex, E.ey, E.ez), d = Math.hypot(e[0] - x, e[1] - SHEET.Y - SHEET.H / 2, e[2] - z), want = slopeOn(leanNow(A), q.rot), dt = mem.tk === undefined ? 1e9 : cl((tk - mem.tk) / 60, 0, 0.1); mem.tk = tk;
  if (d > 900 || e[2] < z) { if (d < 900) m.push().move(x, SHEET.Y, z + 0.6).stamp(backOf()).pop(); mem.s = want; return; }
  mem.s = A.calm || mem.s === undefined ? want : mem.s + cl(want - mem.s, -SHEET.TURN * dt, SHEET.TURN * dt);
  const px = d * (E.px || 0.002), key = Math.round(mem.s * 400) + '|' + Math.round(Math.log2(px) * 3);                 // собирается, когда сменился угол или даль; прочие кадры — тем же оттиском
  if (mem.key !== key) { mem.key = key; mem.T = buildSheet(new Mesh(), mem.s, 2 ** (Math.round(Math.log2(px) * 3) / 3)); }
  m.push().move(x, SHEET.Y, z + 0.6).stamp(mem.T).pop();
}
liveSheet.always = true;
let BACK = null; const backOf = () => BACK || (BACK = (() => { const b = new Mesh(); b.box(-SHEET.W / 2, 0, -0.1, SHEET.W / 2, SHEET.H, 0, T(0.6)); for (const y of [-0.5, SHEET.H]) b.box(-SHEET.W / 2 - 0.7, y, -0.45, SHEET.W / 2 + 0.7, y + 0.8, 0.35, T(0.24)); return b; })());

// ── СТУПЕНЬ ── узкая дверь без таблички (st_141, кольцо 7, восток): «Ступень. На ступени — тень. Больше ничего» (ulitsa_db.js:208); «гранитное крыльцо банка… больше ничего, ни таблички,
// ни слов» (world_cells.js:353). Хиросима, банк «Сумитомо»: вспышка выбелила камень, а место, которое закрыл сидевший, осталось тёмным. ПАМЯТЬ: приёмов нет. Вещь не движется, не звучит
// и ни на что не отвечает: дождь её мочит, как всякий камень, и не смывает; за солнцем не ходит — её оставило не солнце; в красный полдень, когда теней нет ни у чего, остаётся (C.SHADE).
//   Прежде здесь была безымянная эмаль, да и та — внутри стены: купол вырос и накрыл своё соседство. Дверь встала в голую южную стену того же дома, в шестидесяти единицах от прежнего
//   места, — подальше от чаепития на границе. В осях формы: x — вдоль стены, z — от неё; TURN — поворот стены (ar_117).
export const STEP = { TURN: 0.2673, W: 21, D: 20, H: 8, DOOR: 6.6, TOP: 38, AT: [6.6, 14.8], R: [7.2, 11.4] };    // AT, R — где тень и сколько её: x и путь по камню — от двери по ступени и через край вниз
const stain = a => 1 + 0.05 * Math.sin(2 * a + 3.4) + 0.045 * Math.sin(3 * a + 0.7) + 0.035 * Math.sin(5 * a + 2) + 0.025 * Math.sin(8 * a + 1);
export const stainAt = (x, w) => { const u = (x - STEP.AT[0]) / STEP.R[0], v = (w - STEP.AT[1]) / STEP.R[1]; return (Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3) ** (1 / 2.3) / stain(Math.atan2(v, u)); };      // 0 — середина, 1 — край
export function buildStep(m, g0) {
  const { W, D, H, DOOR, TOP, AT, R } = STEP, c = Math.cos(STEP.TURN), s = Math.sin(STEP.TURN), low = Math.min(...[[-W, D], [W, D], [-W, 0], [W, 0], [0, D]].map(([x, z]) => (g0 ? g0(x * c + z * s, -x * s + z * c) : 0))) - 3;
  m.push().rotY(STEP.TURN);
  // проём: косяки и притолока из того же гранита, полотно утоплено, ни ручки, ни таблички
  const J = T(0.62), y0 = low; m.box(-DOOR - 5.4, y0, -3, -DOOR, TOP, 3.4, J); m.box(DOOR, y0, -3, DOOR + 5.4, TOP, 3.4, J); m.box(-DOOR - 6.8, TOP, -3, DOOR + 6.8, TOP + 6.4, 4.4, T(0.66)); m.box(-DOOR - 7.6, TOP + 6.4, -3, DOOR + 7.6, TOP + 8, 5.4, T(0.8));
  m.box(-DOOR, H, -2, DOOR, TOP, 0.5, { ...T(0.05), skip: 'lrudb' });
  // ступень: один камень, выбелен
  const up = m.id(), fr = m.id(); m.quad([-W, H, D], [W, H, D], [W, H, 0], [-W, H, 0], T(1, { id: up })); m.quad([-W, y0, D], [W, y0, D], [W, H, D], [-W, H, D], T(0.9, { id: fr })); m.box(-W, y0, 0, W, H, D, { ...T(0.8), skip: 'fudb' });
  // тень — одно мягкое пятно, перегнутое через край: сердцевина сплошная, дальше точками, чем дальше, тем мельче. Без контура: номер грани — самого камня
  const put = (x, w) => (w < D ? [x, H + 0.05, w] : [x, H - (w - D), D + 0.05]), ink = w => ({ tone: 0, code: C.SHADE, emis: 0, id: w < D ? up : fr }), edge = (w, sd) => { let a = 0, b = R[0] * 1.6; if (stainAt(AT[0], w) >= 0.8) return AT[0]; for (let i = 0; i < 18; i++) { const q = (a + b) / 2; if (stainAt(AT[0] + sd * q, w) < 0.8) a = q; else b = q; } return AT[0] + sd * a; };
  const rows = [...Array.from({ length: 21 }, (_, i) => AT[1] - R[1] + i * R[1] / 10), D].filter(w => w > 3.6 && w < D + H).sort((a, b) => a - b);
  for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i], q = a < D ? 1 : 0, P = (x, w) => (w === D ? (q ? [x, H + 0.05, D] : [x, H, D + 0.05]) : put(x, w)); m.quad(P(edge(b, -1), b), P(edge(b, 1), b), P(edge(a, 1), a), P(edge(a, -1), a), ink((a + b) / 2)); }
  const CELL = 0.54; for (let i = -24; i <= 24; i++) for (let j = -34; j <= 34; j++) {
    const x = AT[0] + (i + (j & 1) * 0.5 + 0.7 * (roll(i * 3 + 1, j) - 0.5)) * CELL, w = AT[1] + (j + 0.7 * (roll(j * 5 + 2, i) - 0.5)) * CELL, q = stainAt(x, w); if (q < 0.77 || q > 1.42 || w < 3.7 || w > D + H - 0.6 || Math.abs(w - D) < 0.3 || Math.abs(x) > W - 0.5) continue;
    const r = CELL * 0.62 * (1 - smooth((q - 0.74) / 0.7)) * (0.65 + 0.6 * roll(i, j + 9)); if (r < 0.1) continue; const t = roll(i + 5, j) * TAU; m.poly([0, 1, 2, 3].map(k => put(x + Math.cos(t - k * TAU / 4) * r, w + Math.sin(t - k * TAU / 4) * r)).reverse(), ink(w));
  }
  m.pop(); return m;
}
const STEP_FEET = [-15.5, -5.2, 5.2, 15.5].map(x => { const c = Math.cos(STEP.TURN), s = Math.sin(STEP.TURN), z = 9.4; return [x * c + z * s, -x * s + z * c, 11]; });

// ── ГОЛОДНЫЙ КАМЕНЬ ── am_hunger (кольцо 4, равнина): «Камень на дне русла. Виден только в сухие годы; годы на нём выбиты, старший читаемый — 1616. Ниже, позднейшей рукой: „Увидишь меня —
// плачь“. Сейчас виден весь» (aftermath.js:165); «В дождь русло темнеет и наполняется. Строку заливает первой, годы — потом» (relooks.js:214). Память о голоде: ни звука, ни игры.
//   Раньше здесь стояла карточка на ровном лугу, и воде неоткуда было взяться. Теперь это плёс пересохшей реки, вытянут вдоль дороги, на ближней к ней стороне — пологий берег: можно
//   сойти. Камень лежит на дне лицом к дороге, лицо чуть откинуто: издали видны годы, строку — когда подошёл к самому краю. Вода поднимается по AIR.wet и ровна, как вода.
//   Слова — подлинные, камень в Дечине на Эльбе: строка «Wenn du mich siehst, dann weine» и десять годов сухости из списка, который приводит работа о засухах в чешских землях (Р. Браздил и др.,
//   Climate of the Past, 2013): 1616, 1707, 1746, 1790, 1800, 1811, 1830, 1842, 1868, 1892, 1893 — последний опущен, места нет. Старшие, 1417 и 1473, стёрты якорями — от них ссадины (relooks.js:215). В осях русла: x — вдоль, z — к дороге; TURN — поворот. Числа — в мерах мира.
export const HUNGER = { TURN: 0.6435, A: 64, NEAR: 28, FAR: 30, DEEP: 14.5, BRIM: 1.7, STONE: [-5, -5.5], LEAN: 0.4, LINE: [0.9, 5.5], YEARS: [5.7, 14] };   // LINE, YEARS — на какой высоте камня, вдоль лица
const HC = Math.cos(HUNGER.TURN), HS = Math.sin(HUNGER.TURN), hOut = (u, z) => [u * HC + z * HS, -u * HS + z * HC], hIn = (x, z) => [x * HC - z * HS, x * HS + z * HC];
const bulge = u => (Math.abs(u) >= HUNGER.A ? 0 : (1 - Math.abs(u / HUNGER.A) ** 2.4) ** 0.46), reachH = (u, sd) => (sd > 0 ? HUNGER.NEAR : -HUNGER.FAR) * bulge(u), CUTS = Array.from({ length: 13 }, (_, i) => -HUNGER.A * Math.cos(Math.PI * i / 12));
// ниже всего берег у нижнего конца: по нему и вода. Отдаёт { low — самая низкая кромка, bed — дно, brim — докуда вода }
export function hungerLevels(g) { let low = Infinity; for (const u of CUTS) for (const sd of [-1, 1]) low = Math.min(low, g(...hOut(u, reachH(u, sd)))); return { low, bed: low - HUNGER.DEEP, brim: low - HUNGER.BRIM }; }
const levelsH = g => (g.hunger ||= hungerLevels(g));
// дно русла: от кромки берег идёт вниз и к середине ложится ровно; к концам плёс мелеет. Вне русла — undefined: там земля
export function hungerFloor(x, z, g) {
  const [u, w] = hIn(x, z), sd = w >= 0 ? 1 : -1, R = reachH(u, sd); if (Math.abs(w) >= Math.abs(R) || Math.abs(R) < 0.5) return undefined;
  const { bed } = levelsH(g), t = 1 - w / R, a = g(...hOut(u, reachH(u, 1))), b = g(...hOut(u, reachH(u, -1))), k = 0.5 + 0.5 * cl(w / (sd > 0 ? HUNGER.NEAR : HUNGER.FAR) / 0.4, -1, 1), rim = mix(b, a, k) + 0.4;
  return mix(rim, bed, smooth(t / (sd > 0 ? 0.68 : 0.58)) * smooth((1 - Math.abs(u) / HUNGER.A) / 0.42));
}
// сколько воды: wet — насколько мокро (skyair.js): земля сперва темнеет, потом русло наполняется — тем медленнее, чем оно шире
export const hungerWater = (wet, L) => (wet <= 0.05 ? null : L.bed + (L.brim - L.bed) * cl((wet - 0.05) / 0.87) ** 0.8);
// лицо камня: u — вправо, v — вверх вдоль лица, n — от него; начало — середина подошвы
const FACE = [[-20.6, 0], [-22.6, 3.8], [-20.4, 8.6], [-14.6, 11.2], [-10.2, 15], [-3, 16.7], [3.6, 15.6], [8.2, 16], [14.4, 12.4], [19.4, 10.2], [22.2, 4.6], [21, 0]];                       // не плита и не полукруг: глыба, плечи неровные
const faceH = (u, v, n = 0) => { const c = Math.cos(HUNGER.LEAN), s = Math.sin(HUNGER.LEAN); return [u, v * c + n * s, 7.5 - v * s + n * c]; };
export const stoneRise = v => v * Math.cos(HUNGER.LEAN);     // высота строки над дном
const DATES = [['1616', -3.4, 12.6, 2.8, 0.03, 0.17], ['1707', 6.6, 12.7, 2, -0.05, 0.15], ['1746', -11.6, 10, 2.1, 0.06, 0.16], ['1790', 13.4, 9.6, 2, -0.09, 0.15], ['1800', 2, 9.5, 2.1, -0.02, 0.17], ['1811', -5, 8.9, 1.8, 0.05, 0.14], ['1830', -16.4, 7, 1.9, 0.04, 0.15], ['1842', 8, 7.3, 1.9, 0.02, 0.16], ['1868', -9.4, 6.7, 1.8, -0.01, 0.15], ['1892', 17.4, 6.4, 1.8, 0.04, 0.15]];   // год, где, рост, уклон, толщина: каждый — своей рукой, у самой воды своего лета
export function buildHunger(m, g) {
  const L = levelsH(g), t0 = g.tone ?? 0.3, G = (tone, id) => ({ tone: cl(tone), code: C.GROUND, emis: 0, id }), Y = (u, w) => { const [x, z] = hOut(u, w), v = hungerFloor(x, z, g); return [x, v === undefined ? g(x, z) + 0.4 : v, z]; };
  const ID = m.id(), BAND = [[0, t0 + 0.06], [0.1, t0 + 0.02], [0.24, t0 - 0.03], [0.42, t0 + 0.02], [0.56, 0.4], [0.72, 0.46], [1, 0.48]];                // берег и дно — одна земля, без черты между ними: иначе освещённое дно издали казалось второй глыбой
  for (const sd of [-1, 1]) for (let i = 1; i < CUTS.length; i++) {
    const a = CUTS[i - 1], b = CUTS[i], A = reachH(a, sd), B = reachH(b, sd), quad = (p, q, r, s, o) => (sd > 0 ? m.quad(p, q, r, s, o) : m.quad(q, p, s, r, o));
    const out = (u, R, d) => { const [x, z] = hOut(u + (Math.abs(u) > HUNGER.A - 0.1 ? Math.sign(u) * d : 0), R + sd * d); return [x, g(x, z) - 0.5, z]; }; quad(out(a, A, 2.6), out(b, B, 2.6), Y(b, B), Y(a, A), G(t0 + 0.03, ID));       // кромка: закрывает край проёма в земле
  }
  { const row = [...BAND.map(q => [1, ...q]), ...BAND.slice(0, -1).reverse().map(q => [-1, ...q])]; m.loft(row.map(([sd, p]) => CUTS.map(u => Y(u, reachH(u, sd) * (1 - p)))), { ...G(0.3, ID), open: true, inks: (k, j) => ({ tone: cl((row[j][2] + row[j + 1][2]) / 2) }) }); }      // берега и дно — одной гладкой оболочкой, от ближней кромки к дальней
  // дно растрескалось: соты ила, края их отстали
  const CR = { tone: 0.05, code: C.GROUND, emis: 0, id: ID }, S = 4.3, node = (i, j, k) => [(i + (j & 1) * 0.5) * S * 1.7 + 3.4 * (roll(i * 7 + k, j) - 0.5), (j * 0.866 + (k ? 0.29 : -0.29)) * S * 1.5 + 2.6 * (roll(i + 31, j * 5 + k) - 0.5)], flat = ([u, w]) => { const R = reachH(u, w >= 0 ? 1 : -1); return Math.abs(R) > 9 && 1 - w / R > 0.5 && !(Math.abs(u - HUNGER.STONE[0]) < 20 && Math.abs(w - HUNGER.STONE[1] + 1) < 7.4); };
  const crack = (a, b, w) => { if (!flat(a) || !flat(b)) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w, P = (q, s) => { const v = Y(q[0] + nx * s, q[1] + nz * s); return [v[0], v[1] + 0.07, v[2]]; }; m.quad(P(a, -1), P(a, 1), P(b, 1), P(b, -1), CR); };
  for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) { const a = node(i, j, 0), b = node(i, j, 1), w = q => 0.09 + 0.1 * roll(i * 3 + q, j + 50); crack(a, b, w(1)); crack(a, node(i - (j & 1 ? 0 : 1), j - 1, 1), w(2)); crack(a, node(i + (j & 1 ? 1 : 0), j - 1, 1), w(3)); }
  // камень: глыба, лицо стёсано
  const [su, sw] = HUNGER.STONE, by = L.bed - 0.6; { const [x, z] = hOut(su, sw); m.push().move(x, by, z).rotY(HUNGER.TURN); }
  const ring = (k, dz, dv, dy = 0) => FACE.map(([u, v]) => { const [x, y, z] = faceH(u * k, v * dv, 0); return [x, Math.max(-1.5, y + dy), z - dz]; }), R = [ring(1, 0, 1), ring(1.05, 2.6, 1.03), ring(1.06, 8, 1.02, -0.2), ring(0.97, 14, 0.9, -0.8), ring(0.7, 18.5, 0.62, -1)];
  m.loft(R.map(r => r.slice().reverse()), { ...T(0.4), open: true }); m.poly(R[4].slice().reverse(), T(0.3)); const f = m.id(); for (let i = 0; i < FACE.length; i++) m.tri(faceH(0, 6), faceH(...FACE[(i + 1) % FACE.length]), faceH(...FACE[i]), T(0.62, { id: f }));
  const at = (u, v, n) => faceH(u, v, n), DK = { ...NIGHT, id: f }, LT = { ...BONE, id: f };
  m.poly([[-18.6, 0.35], [17.4, 0.35], [18, 3], [16.6, 5.9], [2, 6.1], [-17.4, 5.8], [-19, 3]].map(([u, v]) => at(u, v, 0.03)), T(0.97, { id: f }));                       // под строку камень выгладили
  for (const [t, u, v, h, rot, w] of DATES) write(m, at, t, DK, { pen: 'chisel', h, w, x: u, y: v - h / 2, align: 'c', rot, n: 0.06, seed: +t, gap: 1.6, dance: 0.4, size: 0.04, lit: LT, serif: 0.35 });
  for (const [t, v, seed] of [['Wenn du mich siehst,', 3.5, 5], ['dann weine', 0.9, 6]]) write(m, at, t, DK, { pen: 'chisel', h: 2, w: 0.18, x: -0.6, y: v, align: 'c', n: 0.06, seed, gap: 1.8, space: 3.6, dance: 0.1, size: 0.02, lit: LT, serif: 0.5, fit: 35 });
  draw(m, at, [[[-9.6, 14.6], [-5, 14.6], [-0.4, 15.6]], [[-7.6, 13.3], [-2.4, 15.7], [2.6, 14.6]], [[1.4, 15.2], [5.2, 14.6], [9.6, 15]], [[-10.6, 13.4], [-8, 14.9]], [[3.4, 14.2], [8.4, 15.6]]], LT, { pen: 'scratch', w: 0.34, n: 0.07, seed: 14, dark: DK });    // где были 1417 и 1473: ссадины от якорей
  m.pop();
  // галька под берегом
  for (let i = 0; i < 11; i++) { const u = -44 + 88 * roll(i, 3), w = reachH(u, i % 3 ? 1 : -1) * (0.36 + 0.26 * roll(i, 5)), [x, y, z] = Y(u, w), r = 0.7 + 1.3 * roll(i, 7); m.push().move(x, y - 0.2, z).rotY(roll(i, 9) * 3).lathe([[r, 0], [r * 0.92, r * 0.4], [r * 0.4, r * 0.66]], 6, { ...T(0.3 + 0.3 * roll(i, 11)), smooth: true, sz: 0.7, cap: 'u' }).pop(); }
  return m;
}
// вода: ровный лист от берега до берега; берег и камень режут его сами. Она — та же, что в лужах вокруг (oilfilm.js), ядовитая, но плёнки на ней нет: у Голодного камня, места памяти, радуга ни к чему, а в блюдце
// и в чашке ей негде разойтись. Остаётся чёрная вода с кромкой; у подлинника — голубое небо. Она и закрывает строку. Пока льёт — по ней расходятся круги: костью по чёрному, по голубому — чертой ночи
export const waterInk = (A, id) => (A.blue ? { tone: 0.5, code: C.DAY, emis: 0, id } : { ...NIGHT, id });
const ringInk = (A, id) => ({ ...(A.blue ? NIGHT : BONE), id });
function liveHunger(m, tk, E, g) {
  const L = levelsH(g), y = hungerWater(AIR.wet, L), far = Math.hypot(E.x, E.z); if (y === null || far > 700) return;
  const id = m.id(), o = waterInk(AIR, id), N = CUTS.length, at = (u, w, up = 0) => { const [x, z] = hOut(u, w); return [x, y + up, z]; };
  for (let i = 1; i < N; i++) { const a = CUTS[i - 1], b = CUTS[i]; m.quad(at(a, reachH(a, 1)), at(b, reachH(b, 1)), at(b, reachH(b, -1)), at(a, reachH(a, -1)), o); }
  if (far < 190 && AIR.drops > 0.02) rings(m, AIR.t, 12 * Math.min(1, AIR.drops * 1.4), (i, n) => { const u = (roll(i, n) - 0.5) * 1.5 * HUNGER.A, w = mix(reachH(u, -1), reachH(u, 1), 0.12 + 0.76 * roll(n, i + 7)); return y > (hungerFloor(...hOut(u, w), g) ?? 1e9) + 0.6 && at(u, w, 0.05); }, ringInk(AIR, id), 2.6);
}
// круги по воде: n штук сразу, каждый живёт SPAN секунд и начинается в новом месте; put(i, n) — где (или false: там сухо)
const SPAN = 1.15, RIM = 14;
export function rings(m, t, n, put, o, R = 2.2) {
  for (let i = 0; i < n; i++) { const c = t / SPAN + i * 0.618, k = Math.floor(c), a = c - k, p = put(i, k % 997); if (!p) continue; const r = R * (0.12 + 0.88 * Math.sqrt(a)), w = 0.16 * (1 - a) + 0.03; for (let j = 0; j < RIM; j++) { if (roll(j + i, k % 97) < a * a * 0.9) continue; const q = v => { const u = v / RIM * TAU; return [Math.sin(u), Math.cos(u)]; }, [sa, ca] = q(j), [sb, cb] = q(j + 1); m.quad([p[0] + sa * r, p[1], p[2] + ca * r], [p[0] + sb * r, p[1], p[2] + cb * r], [p[0] + sb * (r - w), p[1], p[2] + cb * (r - w)], [p[0] + sa * (r - w), p[1], p[2] + ca * (r - w)], o); } }
}
const HUNGER_HOLES = [[0, 1, 2, 3], [3, 4, 5, 6], [6, 7, 8, 9], [9, 10, 11, 12]].map(q => ['p', ...q.map(i => hOut(CUTS[i], reachH(CUTS[i], 1) + (reachH(CUTS[i], 1) ? 0.2 : 0))), ...q.slice().reverse().filter(i => reachH(CUTS[i], -1)).map(i => hOut(CUTS[i], reachH(CUTS[i], -1) - 0.2))]);
const HUNGER_FEET = [-16, -6, 6, 16].map(d => [...hOut(HUNGER.STONE[0] + d, HUNGER.STONE[1] - 1), Math.abs(d) > 9 ? 7 : 8.6]), HUNGER_GLADE = [-48, -24, 0, 24, 48].map(u => { const [x, z] = hOut(u, 1), r = 25; return [x - r, x + r, z - r, z + r]; });

// ── МЕТЕОВЫШКА ── наблюдательница погоды (folk_weather, кольцо 7, равнина): «Метеовышка. Анемометр крутится… На стене — разлинованный лист с одной точкой, обведённой киноварью; подпись:
// „ожидается ряд“. На перилах термос» (folk_residents.js:39); «Одна точка — ещё не ряд. Жду вторую». Прежде вышка была рисунком в толщину, и анемометр в ней стоял.
//   Дождь — то, чего она ждёт. Идёт подлинник или сильный дождь — она поднимает голову, заносит перо над листом, к следующей клетке, — и опускает, не поставив точки: повторы — копии,
//   а подлинник она не с чем сравнить. Так раз за разом, пока льёт. Точка на листе одна.
// Фигура и её распорядок — figures.js (FIGURES.folk_weather) и life.js; здесь вышка, лист, чашки и счёт руки. Оси: лицом к дороге, +z; начало — под вышкой.
export const MET = { TOP: 46, MAST: 73, WALL: 7.05, SHEET: [-6.2, 12, 12.4, 17], DOT: [3.15, 6.6], NEXT: [5.4, 10.4], CELL: 1.55, STAND: [10.6, 9.4], TURN: -1.77, AT: [20400, 5811], at: l => [l.x + l.w / 2 + 4, l.y + l.h] };   // SHEET — левый низ и мера листа; DOT, NEXT — точка и клетка, над которой замирает перо; STAND, TURN — где стоит она и куда лицом; AT — подошва на карте, at(l) — та же от места жительницы
export function buildMet(m) {
  const { TOP, MAST, WALL, SHEET: [sx, sy, sw, sh], DOT, CELL } = MET, B = 7.2, U = 5.2, at = y => mix(B, U, cl(y / TOP)), leg = T(0.4, { id: m.id() }), brace = T(0.34, { id: m.id() }), C4 = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (const [a, b] of C4) m.tube([[a * at(0) * 1.03, -2, b * at(0) * 1.03], [a * U, TOP, b * U]], 0.52, 4, leg);
  for (let k = 0; k < 4; k++) { const [a, b] = C4[k], [c, d] = C4[(k + 1) % 4], L = k ? [1, 15.6, 30.6, 45.4] : [31.6, 45.4]; for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], P = (s, t, y) => [s * at(y), y, t * at(y)]; m.tube([P(a, b, p), P(c, d, q)], 0.2, 3, brace); m.tube([P(c, d, p), P(a, b, q)], 0.2, 3, brace); m.tube([P(a, b, p), P(c, d, p)], 0.26, 3, brace); } }
  // площадка, перила, лестница сбоку, мачта
  m.box(-8.2, TOP, -8.2, 8.2, TOP + 1.1, 8.2, T(0.46)); const rail = T(0.5, { id: m.id() }); for (const [a, b] of C4) m.tube([[a * 7.7, TOP + 1, b * 7.7], [a * 7.7, TOP + 8, b * 7.7]], 0.3, 4, rail); for (const y of [TOP + 4.6, TOP + 8]) for (let k = 0; k < 4; k++) { const [a, b] = C4[k], [c, d] = C4[(k + 1) % 4]; m.tube([[a * 7.7, y, b * 7.7], [c * 7.7, y, d * 7.7]], 0.24, 4, rail); }
  { const o = T(0.42, { id: m.id() }), X = y => 8.7 - 1 * y / TOP; for (const z of [-2, 1.6]) m.tube([[X(0), -1.5, z], [X(TOP), TOP + 6.5, z]], 0.28, 4, o); for (let y = 3; y < TOP; y += 4.2) m.tube([[X(y), y, -2], [X(y), y, 1.6]], 0.2, 3, o); }
  m.tube([[0, TOP + 1, 0], [0, MAST, 0]], u => 0.42 - 0.12 * u, 5, T(0.44));
  // термос на перилах: киноварь, колпачок светлый
  m.push().move(4.6, TOP + 8.2, 7.7).lathe([[1.15, 0], [1.25, 0.3], [1.25, 3.6], [0.95, 4.1]], 9, { smooth: true, ...RED }).lathe([[1, 4.1], [1, 5.2], [0.7, 5.4]], 9, { smooth: true, cap: 'u', ...T(0.86) }).pop();
  // стена — пять досок меж передних ног; на ней лист
  for (let i = 0; i < 5; i++) m.box(-7.9, 9.4 + i * 4.5, WALL - 0.9, 7.9, 13.7 + i * 4.5, WALL, T(0.26 + 0.05 * (i % 2)));
  const id = m.id(), pt = (u, v, n = 0) => [sx + u, sy + v, WALL + 0.12 + n], N = { ...NIGHT, id }, line = (a, b, c, d, w) => { const l = Math.hypot(c - a, d - b) || 1, p = -(d - b) / l * w / 2, q = (c - a) / l * w / 2; m.quad(pt(a - p, b - q, 0.03), pt(c - p, d - q, 0.03), pt(c + p, d + q, 0.03), pt(a + p, b + q, 0.03), N); };
  m.quad(pt(0, 0), pt(sw, 0), pt(sw, sh), pt(0, sh), { ...BONE, id }); for (const [u, v] of [[0.8, sh - 0.7], [sw - 0.8, sh - 0.7]]) m.box(sx + u - 0.2, sy + v - 0.2, WALL, sx + u + 0.2, sy + v + 0.2, WALL + 0.4, NIGHT);
  const u0 = 1.6, v0 = 3.5, nu = 6, nv = 8; for (let i = 0; i <= nu; i++) line(u0 + i * CELL, v0, u0 + i * CELL, v0 + nv * CELL, i ? 0.1 : 0.22); for (let j = 0; j <= nv; j++) line(u0, v0 + j * CELL, u0 + nu * CELL, v0 + j * CELL, j ? 0.1 : 0.22);   // разлиновка и две оси
  m.poly(Array.from({ length: 9 }, (_, i) => pt(DOT[0] + Math.cos(i / 9 * TAU) * 0.42, DOT[1] + Math.sin(i / 9 * TAU) * 0.4, 0.05)), N);
  { const K = 17, w = 0.13, R = i => 1.15 + 0.1 * Math.sin(i * 0.9 + 1) + 0.012 * i, V = (i, d) => { const a = 0.5 + i / K * TAU * 1.03; return pt(DOT[0] + Math.cos(a) * (R(i) + d), DOT[1] + Math.sin(a) * (R(i) + d) * 0.95, 0.05); }; for (let i = 0; i < K; i++) m.quad(V(i, -w), V(i, w), V(i + 1, w), V(i + 1, -w), { ...RED, id }); }
  write(m, pt, 'ожидается ряд', N, { pen: 'finger', h: 1.25, w: 0.13, x: 1.5, y: 1.2, n: 0.03, seed: 7, slant: 0.14, dance: 0.25, size: 0.05, gap: 1.2, space: 2.6, fit: 9.6 });
  return m;
}
// чашки анемометра: три на крестовине; a — на сколько повернулись
export function buildCups(m, a) {
  m.push().move(0, MET.MAST, 0).rotY(a); m.lathe([[0.5, -0.4], [0.62, 0.2], [0, 1.1]], 6, T(0.5)); const o = T(0.42, { id: m.id() }), c = T(0.92, { id: m.id() }), d = T(0.3, { id: m.id() });
  for (let i = 0; i < 3; i++) { m.push().rotY(i * TAU / 3); m.tube([[0, 0.2, 0], [4.6, 0.2, 0]], 0.17, 3, o); m.push().move(4.9, 0.2, 0).rotX(Math.PI / 2); m.lathe([[0.3, -1.55], [1.05, -1.2], [1.5, -0.4], [1.6, 0.2]], 8, { smooth: true, ...c }); m.poly(m.ring(8, 0.18, 1.58), d); m.pop(); m.pop(); }
  m.pop(); return m;
}
const setMet = m => { m.push().rotY(toTown(...MET.AT)); buildMet(m); m.pop(); return m; };
function liveMet(m, tk, E, g, mem) { const dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1); mem.tk = tk; mem.a = ((mem.a ?? 0.4) + cupSpeed(E.wind || 0) * dt * (E.calm ? 0.35 : 1)) % TAU; if (Math.hypot(E.x, E.z) < 1200) { m.push().rotY(toTown(...MET.AT)); buildCups(m, mem.a); m.pop(); } }
// ветер в чашках: сколько радиан в секунду
export const cupSpeed = wind => 0.35 + 7.5 * cl(wind, 0, 1.3);
// рука с пером под дождём: ступень tk → { up — насколько занесла перо к листу, look — насколько поднята голова, gap — сколько от пера до бумаги }. До бумаги не доходит никогда
export const DOUBT = { LEN: 520, GAP: 0.42 };
export function doubtAt(tk) { const u = ((tk % DOUBT.LEN) + DOUBT.LEN) % DOUBT.LEN / DOUBT.LEN, up = smooth(u / 0.17) * (1 - smooth((u - 0.6) / 0.16)); return { up, look: smooth((u + 0.02) / 0.12) * (1 - smooth((u - 0.3) / 0.12)) + 0.9 * smooth((u - 0.8) / 0.1) * (1 - smooth((u - 0.95) / 0.05)), gap: DOUBT.GAP + 2.6 * (1 - smooth((u - 0.2) / 0.24)) + 2.2 * smooth((u - 0.52) / 0.1) }; }
// перо: от руки (точка hand, в осях вышки) к клетке, где быть второй точке
export function buildPen(m, hand, q) { const n = MET.SHEET, tip = [n[0] + MET.NEXT[0], n[1] + MET.NEXT[1], MET.WALL + 0.15 + q.gap], d = [hand[0] - tip[0], hand[1] - tip[1], hand[2] - tip[2]], l = Math.hypot(...d) || 1, k = Math.min(1, 4.4 / l), end = tip.map((v, i) => v + d[i] * k), a = q.up > 0.92 ? tip : null; if (!a) return false; m.tube([a, a.map((v, i) => v + d[i] / l * 1.1)], u => 0.05 + 0.16 * u, 4, NIGHT); m.tube([a.map((v, i) => v + d[i] / l * 1.1), end.map((v, i) => v + d[i] / l * 1.6)], 0.2, 4, T(0.9)); return true; }

// ── ПОДМЕТАЛЬЩИК ── folk_sweeper (кольцо 4, восток): «Ступени уходят в туман… Подметальщик метёт сверху вниз веником из горного вереска. На ступени — блюдце с дождевой водой»
// (folk_residents.js:85); ход — weave/NPC_LIFE_2026-12-11.md:211: «Дождь: не метёт — сидит у блюдца, ждёт, пока наберётся». Прежде ступеней было четыре, рисунком в толщину.
//   Марш поднимается от дороги; верхние ступени светлеют в туман — у них ни тона, ни контура. Сухо — он метёт с пятой ступени до нижней и поднимается снова. Дождь — веник в сторону, сел
//   у блюдца; капля за каплей, и каждая звенит чуть выше прежней.
// Фигура — figures.js FIGURES.folk_sweeper. Оси: лицом к идущему из городка, +z; ступени уходят вверх и вглубь.
export const STAIR = { X0: -18, X1: 4, RISE: 3.3, RUN: 8.6, N: 9, SAUCER: [-3.4, 1, 0.5], SEAT: [-10.6, 1, 0.42], SPOT: [-8.4, 0.5], DROP: 1.7, LOW: 0.3, AT: [19314, 11916] };   // SAUCER, SEAT — [x, ступень, где по глубине ступени]; SPOT — где он метёт; LOW — столько в блюдце и в сушь; AT — подошва на карте, к югу от дороги: на прежнем месте марш лежал поперёк неё
export const treadAt = (k, f = 0.5) => [(k + 1) * STAIR.RISE, -(k + f) * STAIR.RUN];                       // верх ступени k и точка на ней: f — 0 у края, 1 у следующей
export function buildStairs(m) {
  const { X0, X1, RISE, RUN, N, SAUCER } = STAIR;
  for (let k = 0; k < N; k++) {
    const y = (k + 1) * RISE, z = -k * RUN, fog = smooth((k - 3.2) / 4.6), a = X0 + 0.5 * (roll(k, 3) - 0.5), b = X1 + 0.5 * (roll(k, 5) - 0.5), o = t => (fog > 0.02 ? { tone: t * (1 - fog), code: C.GROUND, emis: 0.002 } : T(t)); if (fog > 0.97) break;
    m.quad([a, y, z], [b, y, z], [b, y, z - RUN - 0.4], [a, y, z - RUN - 0.4], o(0.56)); m.quad([a, y - RISE - (k ? 0 : 3), z], [b, y - RISE - (k ? 0 : 3), z], [b, y, z], [a, y, z], o(0.4));                                                  // проступь, подступёнок
    for (const [x, s] of [[a, -1], [b, 1]]) { const P = [[x, -16, z], [x, -16, z - RUN], [x, y, z - RUN], [x, y, z]]; m.poly(s > 0 ? P : P.slice().reverse(), o(0.3)); }
  }
  // блюдце под чёрной глазурью: светлого в нём — только вода; кромка белая
  const [sy, sz] = treadAt(SAUCER[1], SAUCER[2]); m.push().move(SAUCER[0], sy, sz).lathe([[1.5, 0], [1.6, 0.3], [3.3, 1.15]], 18, { smooth: true, ...T(0.2) }).lathe([[3.3, 1.15], [3.45, 1.3], [3.1, 1.3]], 18, { smooth: true, ...BONE }).lathe([[3.1, 1.3], [1.7, 0.5], [0, 0.42]], 18, { smooth: true, ...NIGHT }).pop();
  return m;
}
const setStairs = m => { m.push().rotY(toTown(...STAIR.AT)); buildStairs(m); m.pop(); return m; };
// сколько в блюдце, 0…1. Идёт дождь — прибывает по капле, полно раньше, чем он кончился; потом сохнет, но не досуха
export const saucerLevel = A => STAIR.LOW + (1 - STAIR.LOW) * cl(A.full > 0 ? A.full * 1.25 : A.wet);
export const saucerDrop = t => { const u = t / STAIR.DROP, n = Math.floor(u); return { n, a: u - n }; };          // a — 0…1 от капли до капли: до 0,22 падает, потом расходится круг
export function liveSaucer(m, E, mem) {
  const A = AIR, k = saucerLevel(A), [y, z] = treadAt(STAIR.SAUCER[1], STAIR.SAUCER[2]), x = STAIR.SAUCER[0], id = m.id(), h = 0.5 + 0.72 * k, r = 1.35 + 1.62 * k, d = saucerDrop(A.t), wet = A.rain > 0.12;
  m.push().move(x, y, z); m.poly(m.ring(16, h, r), waterInk(A, id));
  if (wet) { const q = d.a; if (q < 0.22) { const u = q / 0.22, yy = h + 17 * (1 - u * u); dropAt(m, 0, yy, 0, 1.3 + 1.6 * u, Math.hypot(E.x || 0, (E.z || 40) - z), BONE, A.line); } else { const u = (q - 0.22) / 0.5; if (u < 1) for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, b = (j + 1) / 12 * TAU, R = r * (0.15 + 0.8 * u), w = 0.13 * (1 - u) + 0.04; m.quad([Math.sin(a) * R, h + 0.03, Math.cos(a) * R], [Math.sin(b) * R, h + 0.03, Math.cos(b) * R], [Math.sin(b) * (R - w), h + 0.03, Math.cos(b) * (R - w)], [Math.sin(a) * (R - w), h + 0.03, Math.cos(a) * (R - w)], ringInk(A, id)); } } }
  m.pop(); const hitNow = d.n * 2 + (d.a >= 0.22 ? 1 : 0), rang = wet && mem.drip !== undefined && hitNow !== mem.drip && (hitNow & 1) === 1; mem.drip = hitNow; return rang ? 0.86 + 0.55 * k : 0;       // звякнуло — отдаёт, какой высоты
}
// веник из вереска лежит: рукоять, перевязь, растрёпанный пучок
export function buildBroom(m) { m.tube([[0, 0.5, 0], [8.6, 0.7, 0]], 0.3, 4, T(0.3)); m.push().move(8.2, 0.8, 0).rotZ(-Math.PI / 2 - 0.06); m.lathe([[0.75, 0], [0.8, 0.9]], 8, { smooth: true, sz: 0.8, ...T(0.7) }); m.pop(); const o = T(0.42, { id: m.id() }), q = T(0.62, { id: m.id() }); for (let i = 0; i < 15; i++) { const u = roll(i, 91) - 0.5, v = roll(i, 92), l = 4.6 + 1.7 * roll(i, 93); m.tube([[8.8, 0.8 + 0.3 * (v - 0.5), u * 0.9], [8.8 + l * 0.5, 0.75 + 0.5 * v, u * 2.2], [8.8 + l, 0.25 + 0.9 * v, u * 4.2]], t => 0.34 - 0.2 * t, 3, i % 3 ? o : q); } return m; }
// где он метёт: ступень за ступенью вниз, потом поднимается снова. Отдаёт [ступень, метёт ли]
export function sweepAt(tk) { const T1 = 400, n = 5, u = ((tk / T1) % (n + 1.4) + n + 1.4) % (n + 1.4); return u < n ? [n - 1 - Math.floor(u), true] : [Math.min(n - 1, (u - n) / 1.4 * (n - 1)), false]; }

// ── ЧАША БАБЫ ── курган (ar_15, кольцо 1, равнина): «Лицо выветрено, чаша в руках цела… Чашу держит по-прежнему» (arch_looks.js:17); «В чаше дождевая вода» (arch_backs.js:16).
//   Чаша стоит выше трёх ростов, сверху в неё не заглянуть. Рук к ней не лепим: снизу пальцы под чашей читались оскалом, руки у бабы — рельефом в самом камне. Что в ней вода, видно по лицу: небо расчистилось — и отсвет из чаши дрожит на груди и на стёртом лице, единственный раз,
//   когда оно живое. Полна — с края срывается капля, всё реже; сохнет — отсвет тускнеет, но не уходит совсем: до дна она не высыхает никогда. Вода подлинника отсвечивает голубым.
// Числа — в мерах стены (archadds.js): x — по лицу, y — от земли. Чаша стоит перед белой полосой, которой она была на рисунке; надпись прохожего — под ней, её не закрывает.
export const CUP = { X: 28.8, RIM: 88.4, R: 4.7, H: 5.6, OUT: 0.6, LOW: 0.32, FACE: [90, 126] };        // прижата к груди и невелика: большая, на вынос, заслоняла лицо тому, кто подошёл к подножию, — а отсвет только там и виден
export const cupLevel = A => mix(CUP.LOW, 1, cl(A.full > 0 ? A.full * 1.6 : A.wet));
// сколько света из неё: небо должно быть ясным — солнце или луна; в сушь — чуть
export const cupLight = A => smooth((A.clear - 0.5) / 0.4) * mix(0.3, 1, (cupLevel(A) - CUP.LOW) / (1 - CUP.LOW));
// с края: полна — капля срывается раз в T секунд; спала на десятую — уже нет
export const cupDrip = (A, k = cupLevel(A)) => (k > 0.9 ? 1.7 + 42 * (1 - k) : 0);
// лицо камня в точке (x, y): самая передняя грань; сетка считается один раз
function faceGrid(q, x0, x1, y0, y1, nx, ny) {
  const { pos, idx } = q.vol, G = Array.from({ length: (nx + 1) * (ny + 1) }, () => -1e9); for (let t = 0; t + 2 < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(i => { const v = idx[t + i] * 3; return toWall(q, pos[v], pos[v + 1], pos[v + 2]); }); if (Math.max(a[0], b[0], c[0]) < x0 - 1 || Math.min(a[0], b[0], c[0]) > x1 + 1 || Math.max(a[1], b[1], c[1]) < y0 - 1 || Math.min(a[1], b[1], c[1]) > y1 + 1) continue;
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-9) continue;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mix(x0, x1, i / nx), y = mix(y0, y1, j / ny), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue; const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), k = j * (nx + 1) + i; if (z > G[k]) G[k] = z; }
  }
  return (x, y) => { const u = cl((x - x0) / (x1 - x0)) * nx, v = cl((y - y0) / (y1 - y0)) * ny, i = Math.min(nx - 1, Math.floor(u)), j = Math.min(ny - 1, Math.floor(v)), g = (a, b) => G[b * (nx + 1) + a], z = [g(i, j), g(i + 1, j), g(i, j + 1), g(i + 1, j + 1)]; return Math.min(...z) < -1e8 ? null : mix(mix(z[0], z[1], u - i), mix(z[2], z[3], u - i), v - j); };
}
const CUPT = {}, cupKit = n => CUPT[n] || (CUPT[n] = (() => { const m = new Mesh(), { R, H } = CUP, o = { smooth: true, ...T(0.72) };
  m.lathe(n > 12 ? [[R * 0.4, 0], [R * 0.46, 0.7], [R * 0.4, 1.1], [R * 0.72, H * 0.42], [R * 0.94, H * 0.74], [R * 0.98, H - 0.9]] : [[R * 0.42, 0], [R * 0.4, 1.1], [R * 0.8, H * 0.5], [R * 0.98, H - 0.9]], n, o); m.lathe(n > 12 ? [[R * 0.98, H - 0.9], [R + 0.5, H - 0.7], [R + 0.5, H - 0.1], [R + 0.2, H]] : [[R + 0.3, H - 0.9], [R + 0.3, H]], n, { smooth: true, ...BONE }); if (n > 12) m.lathe([[R + 0.2, H], [R - 0.8, H], [R - 1.2, H * 0.6], [0, H * 0.24]], n, { smooth: true, ...T(0.12) });
  return m; })());
function liveCup(m, tk, A, q, mem, E) {
  const e = toWall(q, E.ex, E.ey, E.ez), d = Math.hypot(e[0] - CUP.X, e[2]); if (d > 640) return; const { X, RIM, R, H, OUT, FACE: [f0, f1] } = CUP, k = cupLevel(A);
  if (!mem.z) { const g = faceGrid(q, X - 12, X + 12, 80, f1 + 2, 16, 24); mem.z = g; mem.front = g(X, 86) ?? 0; }
  m.push().move(X, RIM - H, mem.front + OUT).stamp(cupKit(d < 240 ? 22 : 9)); const id = m.id(), w = H * mix(0.34, 1, k) + 0.12; if (d < 240) m.poly(m.ring(20, w, mix(R * 0.62, R - 0.85, k)), waterInk(A, id));
  const P = cupDrip(A, k); if (P) { mem.at = mem.at ?? A.t; let u = A.t - mem.at; if (u > P || u < 0) { mem.at = A.t; u = 0; } const hang = Math.min(1, u / 0.5), fall = u - 0.55, y = H - 0.6 - 0.9 * hang - (fall > 0 ? 70 * fall * fall : 0); if (y > -27) dropAt(m, 0, y, R + 0.55, 0.8 + (fall > 0 ? 1.6 : 0.5 * hang), d * 1.5, BONE, true); }
  m.pop();
  // отсвет: рябь света, какую вода кладёт на потолок и на лицо, — короткие лежачие блики вразбежку, острые к концам; каждый то вытянется, то погаснет. Гуще у самой чаши, вверх и к краям редеет.
  // (Пробовали лентами — выходили горы на горизонте; сетью — трещины в камне.)
  const g = cupLight(A); if (!(g > 0.02) || d > 420) return; const oi = { ...BONE, id }, t = A.t * (A.calm ? 0.25 : 1), n = d < 200 ? 8 : 4;
  for (let r = 0; r < 11; r++) for (let c = -2; c <= 1; c++) {
    const yc = f0 + 1.4 + r * 3.1 + 0.5 * Math.sin(t * 0.8 + r * 1.7), xc = X + (c + 0.5 + 0.5 * (r & 1)) * 6.8 + 1.4 * Math.sin(t * 0.6 + r * 2.1 + c * 1.3), beat = 0.5 + 0.5 * Math.sin(t * 2.1 + r * 1.9 + c * 2.7);
    const p = cl(1.45 * g - 0.8 * ((yc - f0) / (f1 - f0)) ** 1.2 - 0.45 * (Math.abs(xc - X) / 11) ** 3) * (0.3 + 0.7 * beat); if (p < 0.13) continue; const h = 0.8 + 3.4 * p, th = 0.2 + 0.5 * p, zc = mem.z(xc, yc); if (zc === null) continue; let was = null;
    for (let q = 0; q <= n; q++) { const u = q / n * 2 - 1, x = xc + u * h, y = yc + 0.55 * Math.sin(x * 0.8 + t * 1.5 + r * 2.3), z = Math.abs(x - X) > 11.6 ? null : mem.z(x, y), w = z === null ? 0 : th * (1 - u * u) ** 0.8 * smooth((11.6 - Math.abs(x - X)) / 2) * (1 - smooth((Math.abs(z - zc) - 0.9) / 1.4)), v = w < 0.02 ? null : [[x, y - w, z + 0.22], [x, y + w, z + 0.22]]; if (was && v && Math.abs(v[0][2] - was[0][2]) < 1.6) m.quad(was[0], v[0], v[1], was[1], oi); was = v; }       // у края тела и на изломе камня блик сходит на нет, а не обрывается
  }
}
liveCup.always = true;

// ── ДВОР ГОРОДА-СОТ ── ar_135 (кольцо 8, восток), торец к двору-колодцу, где вкопан вагон 89 6: «Над антеннами садится самолёт; бельё не снимают» (arch_looks.js:75); «Сверху капают
// кондиционеры» (src/world/oldways.js:253). На рисунке они были краской по стене.
//   Во дворе капает и в ясный день — всегда в одни и те же места, по жести: жильцы давно поставили под каждый ящик свою посуду — ведро, банку, таз, жестянку из-под масла, кастрюлю, — и
//   звенит каждая своё. У каждого ящика свой счёт. Пошёл дождь — бельё висит, где висело, только тяжелее: шест прогнулся, полотно потемнело, вытянулось и не качается, с подолов
//   течёт. А счёт прежний: двор дождя почти не заметил.
// В мерах стены ar_135 торец — плоскость x = 67,5, шириной тридцать шесть (вывеска на кронштейне торчит дальше); здесь x — вправо для смотрящего со двора, z — от стены, y — от земли двора.
export const YARD = { WALL: 67.5, MID: -54, HALF: 18, Z: 8.6, AC: [[-11.8, 107, 2.1, -14.8], [10.6, 98, 2.9, 14.6], [-11.8, 70, 3.7, -7.7], [11.4, 72, 2.5, 7.4], [-0.6, 54, 4.6, 0]], POLES: [[96, -20.5, 7, 11.5, 3], [121, -3.5, 21, 11, 8]], G: 150, AT: [23120.45, 11652.09], TURN: 0.0191 };   // AC — x, низ ящика, период капли, с, x слива; POLES — высота, концы, вынос, жребий; AT, TURN — середина ряда посуды на карте и её поворот
// посуда: чей верх, радиус устья, тон — в том же порядке, что ящики
const TINS = [[7, 3.3], [5.4, 2.5], [8, 3], [4.6, 2.9], [3.6, 4.1]], hose = a => [a[3], a[1] - 4.2, YARD.Z];
// капля i-го ящика в миг t: где она (y) и сколько прошло от удара о жесть; счёт не знает о погоде
export function acDrop(i, t) { const a = YARD.AC[i], [, y0] = hose(a), y1 = TINS[i][0] - 0.8, T1 = Math.sqrt(2 * (y0 - y1) / YARD.G), P = a[2], u = (((t + i * 0.77) % P) + P) % P, n = Math.floor((t + i * 0.77) / P); return { n, y: u < T1 ? y0 - 0.5 * YARD.G * u * u : null, since: u - T1, P, T1 }; }
let YARDT = null; const yardKit = () => YARDT || (YARDT = (() => {
  const m = new Mesh(), { AC, POLES } = YARD;
  for (const a of AC) { const [x, y] = a, [hx, hy, hz] = hose(a), sd = Math.sign(hx - x) || 1; m.box(x - 5, y, 1.4, x + 5, y + 7.4, 7, T(0.72)); const id = m.id(), g = { ...NIGHT, id }; for (let k = 0; k < 5; k++) m.quad([x + 1.4, y + 1.2 + k * 1.15, 7.06], [x + 4.3, y + 1.2 + k * 1.15, 7.06], [x + 4.3, y + 1.7 + k * 1.15, 7.06], [x + 1.4, y + 1.7 + k * 1.15, 7.06], g);
    m.poly(Array.from({ length: 12 }, (_, k) => [x - 1.7 + Math.cos(k / 12 * TAU) * 2.7, y + 3.7 + Math.sin(k / 12 * TAU) * 2.7, 7.05]), g); m.poly(Array.from({ length: 8 }, (_, k) => [x - 1.7 + Math.cos(k / 8 * TAU) * 0.8, y + 3.7 + Math.sin(k / 8 * TAU) * 0.8, 7.1]), T(0.6)); for (const s of [-1, 1]) m.tube([[x + s * 3.6, y - 0.1, 6.6], [x + s * 3.6, y - 3, 0.2]], 0.24, 3, T(0.3)); m.tube([[x + sd * 2.6, y + 0.3, 5.4], [x + sd * 3, y - 1.6, 6.4], [hx - sd * 0.4, y - 2.6, hz - 0.6], [hx, hy, hz]], 0.34, 4, T(0.5)); }
  for (const [y, a, b, z] of POLES) for (const x of [Math.max(a + 2, -16.5), Math.min(b - 2, 16.5)]) m.tube([[x, y + 1.4, 0], [x, y, z]], 0.3, 4, T(0.4));
  return m; })());
// посуда на земле — своей вещью (sky_tins): в ней не пройти насквозь, и огонь жести не берёт. Капли и вода в ней — живые, на своём месте у стены
export function buildTins(m) {
  m.push().rotY(YARD.TURN);
  const can = (i, prof, o, more) => { const [hx] = hose(YARD.AC[i]), [h, r] = TINS[i]; m.push().move(hx, 0, 0); m.lathe(prof, 16, { smooth: true, ...o }); m.lathe([[r, h], [r - 0.35, h], [r - 0.7, h * 0.4], [0, h * 0.35]], 16, { smooth: true, ...T(0.14) }); if (more) more(h, r); m.pop(); const id = m.id(); m.poly(Array.from({ length: 14 }, (_, k) => { const q = r * (1.5 + 0.35 * roll(k, i + 5)), a = -k / 14 * TAU; return [hx + Math.cos(a) * q, 0.12, 0.6 + Math.sin(a) * q * 0.85]; }), { tone: 0.1, code: C.GROUND, emis: 0.003, id }); };
  can(0, [[2.4, 0], [2.6, 0.3], [3.2, 6.4], [3.3, 7]], T(0.66), (h, r) => { m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return [Math.cos(a) * r, h + 0.1 - Math.sin(a) * 0.4, r * 0.2 + Math.sin(a) * 3]; }), 0.16, 3, T(0.4)); });                                                    // ведро, дужка упала
  can(1, [[2.4, 0], [2.4, 5.1], [2.55, 5.2], [2.5, 5.4]], T(0.8)); can(3, [[2.6, 0], [2.7, 4.3], [2.9, 4.6]], T(0.4), (h, r) => { for (const s of [-1, 1]) m.box(s * r - (s < 0 ? 1.3 : 0), h - 1.4, -0.7, s * r + (s > 0 ? 1.3 : 0), h - 0.8, 0.7, T(0.3)); }); can(4, [[2.4, 0], [2.7, 0.3], [4, 3.3], [4.1, 3.6]], T(0.92));       // банка, кастрюля, таз
  { const [hx] = hose(YARD.AC[2]), [h] = TINS[2]; m.box(hx - 3, 0, -3, hx + 3, h, 3, { ...T(0.56), skip: 'u' }); const id = m.id(); m.quad([hx - 2.8, h - 2, 2.8], [hx + 2.8, h - 2, 2.8], [hx + 2.8, h - 2, -2.8], [hx - 2.8, h - 2, -2.8], T(0.12, { id })); m.quad([hx - 3, h, -3], [hx + 3, h, -3], [hx + 3.4, h + 3.8, -4.4], [hx - 2.6, h + 4.1, -4.4], T(0.5)); }      // жестянка из-под масла: крышка вскрыта ножом и отогнута
  m.pop(); return m;
}
const TINS_FEET = [[-18.6, 18.2, -4.6, 4.8]];              // ряд держит целиком: между двух кругов нога застревала
// бельё одного шеста: что висит — по жребию; heavy — насколько намокло. Полотно — сеткой: ветер ведёт низ сильнее верха
export function buildLaundry(m, [y, a, b, z, seed], t, wind, heavy, drip, dim = false, fine = true) {
  const sag = x => -(1.1 + 3.4 * heavy) * (1 - ((2 * x - a - b) / (b - a)) ** 2); const L = fine ? 8 : 2; m.tube(Array.from({ length: L + 1 }, (_, i) => { const x = mix(a, b, i / L); return [x, y + sag(x), z]; }), 0.42, fine ? 5 : 3, T(0.62));
  let x = a + 1.6; for (let i = 0; x < b - 5; i++) {
    const k = roll(i, seed), kind = k < 0.36 ? 0 : k < 0.6 ? 1 : k < 0.86 ? 2 : 3, w = [8.4, 6, 9.4, 3][kind] * (0.9 + 0.25 * roll(i, seed + 1)), h = [11, 15, 14.5, 6.4][kind] * (0.88 + 0.3 * roll(i, seed + 2)) * (1 + 0.15 * heavy); if (x + w > b - 0.6) break;
    const amp = (0.7 + 4.2 * wind) * (1 - 0.88 * heavy), ph = i * 1.9 + seed, N = fine ? 4 : 1, N2 = fine ? 2 : 1, id = m.id(), o = kind === 1 ? { ...NIGHT, id } : heavy > 0.25 || dim ? T([0.6, 0, 0.5, 0.45][kind], { id }) : { ...BONE, id }, P = (u, v) => { const X = x + u * w, sw = amp * v * v * (0.55 + 0.45 * Math.sin(t * 1.9 + ph + u * 1.7)) * Math.sin(t * 1.25 + ph * 0.7); return [X + sw * 0.25, y + sag(X) - 0.3 - v * h + (heavy > 0.3 ? 0 : 0.12 * Math.abs(sw)), z + 0.5 + sw + 0.35 * Math.sin(u * 9 + ph) * v]; };
    const S = kind === 1 ? [[0, 0.47, 0, 1], [0.53, 1, 0, 1], [0.4, 0.6, 0, 0.32]] : kind === 0 ? [[0.17, 0.83, 0, 1], [-0.1, 0.17, 0.02, 0.4], [0.83, 1.1, 0.02, 0.4]] : [[0, 1, 0, 1]];                  // рубаха: стан и рукава; штаны: две штанины и пояс; полотнище; носок
    for (const [u0, u1, v0, v1] of S) for (let j = 0; j < N; j++) for (let q = 0; q < N2; q++) { const ua = mix(u0, u1, q / N2), ub = mix(u0, u1, (q + 1) / N2), va = mix(v0, v1, j / N), vb = mix(v0, v1, (j + 1) / N); m.quad(P(ua, vb), P(ub, vb), P(ub, va), P(ua, va), o); }
    if (fine) for (const u of [0.14, 0.86]) { const p = P(u, 0); m.box(p[0] - 0.22, p[1] - 0.9, p[2] - 0.3, p[0] + 0.22, p[1] + 0.9, p[2] + 0.3, T(0.8)); }                                                                                       // прищепки
    if (drip && heavy > 0.35) { const T2 = 1.3 + 1.6 * roll(i, seed + 7), u = ((t + ph) % T2) / T2, q = P(0.2 + 0.6 * roll(i, seed + 8), 1), f = u * T2, yy = q[1] - 0.5 * YARD.G * f * f; if (yy > 1) m.box(q[0] - 0.14, yy - 1.5, q[2] - 0.14, q[0] + 0.14, yy, q[2] + 0.14, BONE); }
    x += w + 1.5 + 2 * roll(i, seed + 4);
  }
}
const YFAR = {}, yardFar = (wet, dim) => YFAR[wet + '|' + dim] || (YFAR[wet + '|' + dim] = (() => { const m = new Mesh(); for (const [x, y] of YARD.AC) m.box(x - 5, y, 1.4, x + 5, y + 7.4, 7, T(0.62)); for (const P of YARD.POLES) buildLaundry(m, P, 2, 0.2, wet ? 1 : 0, false, dim, false); return m; })());
function liveYard(m, tk, A, q, mem, E) {
  const e = toWall(q, E.ex, E.ey, E.ez), d = Math.hypot(e[0] - YARD.WALL, e[2] - YARD.MID); if (d > 1000 || e[0] < YARD.WALL - 30) return; if (mem.y === undefined) mem.y = q.ground(YARD.WALL + 8, YARD.MID);
  if (d > 420) { const wet = A.wet > 0.4, dim = E.time === 'ночь'; m.push().move(YARD.WALL, mem.y, YARD.MID).rotY(Math.PI / 2).stamp(yardFar(wet, dim)).pop(); return; }
  m.push().move(YARD.WALL, mem.y, YARD.MID).rotY(Math.PI / 2).stamp(yardKit()); const t = tk / 60, W = E.wind || 0, heavy = smooth(A.wet * 1.15);
  for (const P of YARD.POLES) buildLaundry(m, P, A.calm ? t * 0.3 : t, W, heavy, d < 260, E.time === 'ночь');
  for (let i = 0; i < YARD.AC.length; i++) {
    const [hx, , hz] = hose(YARD.AC[i]), [h, r] = TINS[i], k = acDrop(i, t), id = m.id(), lvl = h - (i === 2 ? 1 : 0.7); if (d < 200) m.poly(Array.from({ length: 12 }, (_, j) => { const a = -j / 12 * TAU, q = i === 2 ? 1.25 : 1; return [hx + Math.cos(a) * (r - 0.5) * q, lvl, hz + Math.sin(a) * (r - 0.5) * q]; }), waterInk({ blue: false }, id));
    if (k.y !== null) dropAt(m, hx, k.y, hz, 1 + 1.6 * (1 + k.since / k.T1), d, BONE, true);
    else if (k.since < 0.5) { const u = k.since / 0.5; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + i, q = 0.5 + (r - 0.4) * u * 1.25, y = lvl + 9 * u * (1 - u) * (0.7 + 0.5 * roll(i, j)); m.box(hx + Math.cos(a) * q - 0.16, y, hz + Math.sin(a) * q - 0.16, hx + Math.cos(a) * q + 0.16, y + 0.4, hz + Math.sin(a) * q + 0.16, BONE); } }
    if (k.since > 0 && k.since < 0.9 && d < 200) { const u = k.since / 0.9, R = (r - 0.7) * (0.2 + 0.8 * u), w = 0.14 * (1 - u) + 0.04; for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, b = (j + 1) / 12 * TAU, P = (v, q) => [hx + Math.sin(v) * q, lvl + 0.04, hz + Math.cos(v) * q]; m.quad(P(a, R), P(b, R), P(b, R - w), P(a, R - w), { ...NIGHT, id }); } }
    const n = k.since >= 0 ? k.n : k.n - 1; if (d < 170) { (mem.hit ||= [])[i] === undefined || mem.hit[i] === n || sound({ x: E.ex, z: E.ez, yaw: E.yaw }, 'tick', TICK, ...tinPlace(q, hx, hz), { R: 170, lv: 0.024 * (1 - 0.5 * A.rain), rate: [0.78, 1.32, 0.9, 1.08, 0.66][i] }); mem.hit[i] = n; }
  }
  m.pop();
}
liveYard.always = true;
const tinPlace = (q, x, z) => { const [X, , Z] = fromWall(q, YARD.WALL + z, 0, YARD.MID - x); return [X, Z]; }, TICK = [0.3, b => b.hit(0.8, [[520, 0.4, 0.05], [910, 0.6, 0.045], [1470, 0.45, 0.034], [2300, 0.28, 0.02]], 1.1).hiss(0.05, 1500, 5200, 0.012, 0, 0.05, 2)];

// ── ЛЯГУШКИ ── новая вещь (sky_frogs, кольцо 9, восток). Бхопал, 2019 (facts.json, случай 1): в засуху двух лягушек поженили, чтобы пошёл дождь. Дождь пошёл и не кончался. Тогда их
// развели; самих супругов не нашли, поэтому вылепили двух глиняных, крупнее живых, и опустили в два разных сосуда с дождевой водой. Подлинников не нашли — обряд провели над копиями.
//   Два каменных сосуда по обе стороны дороги, в каждом лягушка, на шее — гирлянда со свадьбы, увядшая; сидят лицом друг от друга. Идёт дождь — сосуды полнятся (AIR.full); когда оба
//   полны до края, дождь кончается: часы без цифр. Потом вода убывает, пока сохнет земля. Капля в сосуд звучит тем выше, чем он полнее, — как всякий сосуд.
// Место — самое начало девятого кольца: дальше к краю оттиск не дотягивает (skygame.js FALLS.EDGE). Дорога идёт по уступу: северный сосуд вровень с ней, южный — уступом ниже, и
// в него странник смотрит сверху. Начало — под северным; TWO — где южный; лицом каждый — от дороги, чуть навстречу идущему из городка.
export const FROGS = { AT: [23269, 11608], TWO: [18.4, 51.6], R: 13.4, IN: 11.8, H: 11.4, BED: 2.8, SEAT: 3.5, FULL: 11, FACE: [-2.62, -0.56] };
const lerpT = (u, L) => { let i = 1; while (i < L.length - 1 && u > L[i][0]) i++; const [a, ...p] = L[i - 1], [b, ...q] = L[i], k = smooth((u - a) / (b - a)); return p.map((v, j) => mix(v, q[j], k)); };
// лягушка: сидит, лицом +z; длина 17, глаза на 13. Глина: на боку трещина от сушки, на спине след пальца
export function buildFrog(m, seed = 1) {
  const o = { ...T(0.66), id: m.id(), hatch: 'ring' }, limb = { ...T(0.58), id: m.id() }, BODY = [[0, 1, 0.8], [0.12, 4.4, 3], [0.38, 6.3, 4.7], [0.58, 5.3, 3.9], [0.74, 5.5, 3.1], [0.9, 4.1, 2.1], [1, 1.1, 0.7]];
  m.sweep([[0, 3.2, -6.6], [0, 5, -3.4], [0, 7.3, 0.6], [0, 9.3, 4], [0, 9.8, 7], [0, 9.2, 9.4]], u => lerpT(u, BODY), 14, { ...o, fine: 4, front: [0, 1, 0], cap: 'ab' });
  for (const s of [-1, 1]) {
    m.sweep([[s * 3.2, 4.2, -3.6], [s * 6.6, 5.4, -1], [s * 7.6, 3.6, 2]], u => mix(2.7, 1.5, u), 8, { ...limb, fine: 4, cap: 'ab' }); m.sweep([[s * 7.6, 3.4, 2.2], [s * 7.2, 1.5, -1.6], [s * 7, 0.7, -3]], u => mix(1.3, 0.8, u), 7, { ...limb, fine: 3, cap: 'ab' });      // бедро, голень
    m.sweep([[s * 4, 7.4, 3.4], [s * 5.8, 4.4, 5.4], [s * 5, 0.8, 7.2]], u => mix(1.6, 0.85, u), 8, { ...limb, fine: 4, cap: 'ab' });                                                      // передняя лапа
    for (const [x, z, a] of [[5, 7.4, 0.3], [6.8, -2.8, 0.7]]) for (let k = -1; k <= 1; k++) { const q = s * (a + k * 0.5), l = 2.3; m.tube([[s * x, 0.5, z], [s * x + Math.sin(q) * l, 0.35, z + Math.cos(q) * l]], u => 0.42 - 0.12 * u, 4, limb); }          // пальцы врозь
    m.push().move(s * 3.35, 12.1, 5.2); m.lathe([[1.2, -1.9], [2, -0.7], [2.05, 0.3], [1.3, 1.6], [0, 2.05]], 10, { smooth: true, ...o }); m.push().rotY(s * 0.62).rotX(-0.1); m.poly(Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * TAU) * 1.15, 0.25 + Math.sin(i / 10 * TAU) * 0.55, 2.02]), NIGHT); m.pop(); m.pop();   // глаз навыкате, зрачок лежачий
  }
  // рот — одной чертой от угла до угла; ноздри
  m.tube(Array.from({ length: 11 }, (_, i) => { const a = -1.25 + 2.5 * i / 10; return [Math.sin(a) * (5.3 - 0.4 * Math.cos(a)), 9.1 - 0.5 * Math.cos(a * 1.1) + 0.3, 6 + Math.cos(a) * 3.6 - 0.05]; }), 0.17, 4, NIGHT);
  for (const s of [-1, 1]) m.box(s * 0.95 - 0.16, 10.55, 8.45, s * 0.95 + 0.16, 10.8, 8.9, NIGHT);
  const cr = { ...NIGHT, id: m.id() }; m.tube([[5.9, 9, -0.6], [6.35, 7.4, 0.2], [6.15, 6.2, -0.5], [6.1, 4.9, 0.1]].map(([x, y, z]) => [x * (seed & 1 ? 1 : -1), y, z]), 0.13, 3, cr);
  // гирлянда: бархатцы на нитке, усохли; кое-где нитка голая, два цветка висят на лепестке
  const G = a => [Math.sin(a) * 6.5, 8.2 + 4.5 * Math.cos(a) - 1.2 * Math.max(0, -Math.cos(a)), 2.4 + 2.6 * (1 - Math.cos(a)) * 0.95], n = 25, th = T(0.24, { id: m.id() }); m.tube(Array.from({ length: 41 }, (_, i) => G(i / 40 * TAU)), 0.14, 3, th);
  for (let i = 0; i < n; i++) { if (roll(i, seed + 40) < 0.16) continue; const p = G((i + 0.3 * roll(i, seed)) / n * TAU), r = 0.62 + 0.5 * roll(i, seed + 3), d = roll(i, seed + 9) < 0.16 ? 1.1 : 0; m.push().move(p[0], p[1] - d - 0.2, p[2] + 0.2).rotY(i).rotX(roll(i, 5) - 0.5); m.lathe([[0.3 * r, -0.75 * r], [1.1 * r, -0.1 * r], [0.4 * r, 0.6 * r]], 6, { ...T(0.2 + 0.62 * roll(i, seed + 17)), cap: 'u' }); m.pop(); }
}
// сосуд: каменная чаша на квадратной плите, по брюху — лепестки лотоса
function basin(m, low) {
  const { R, IN, H, BED } = FROGS, S = R * 0.86, rad = y => lerpT(y, [[1.6, R * 0.66], [3, R * 0.7], [6, R * 0.92], [H - 2, R]])[0];
  m.box(-S, low, -S, S, 1.6, S, T(0.4)); m.lathe([1.6, 3, 4.6, 6.4, H - 2].map(y => [rad(y), y]), 24, { smooth: true, ...T(0.42) }); m.lathe([[R, H - 2], [R + 0.8, H - 1.6], [R + 0.8, H - 0.4], [R + 0.3, H]], 24, { smooth: true, ...T(0.54) }); m.lathe([[R + 0.3, H], [IN, H - 0.1]], 24, { smooth: true, ...T(0.74) });
  m.lathe([[IN, H - 0.1], [IN - 0.2, 7], [IN - 2.4, BED + 0.4], [0, BED]], 24, { smooth: true, ...T(0.3) });
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, P = (da, y, up) => [Math.sin(a + da) * (rad(y) + up), y, Math.cos(a + da) * (rad(y) + up)], w = 0.235; m.poly([P(0, 2.4, 0.5), P(w, 4.2, 0.2), P(w * 0.92, 6, 0.2), P(0, 8.6, 0.35)], T(0.5)); m.poly([P(0, 2.4, 0.5), P(0, 8.6, 0.35), P(-w * 0.92, 6, 0.2), P(-w, 4.2, 0.2)], T(0.38)); }
}
const twoFrogs = g => [[0, 0, 0, FROGS.FACE[0]], [FROGS.TWO[0], g ? g(...FROGS.TWO) : 0, FROGS.TWO[1], FROGS.FACE[1]]];
export function buildFrogs(m, g) {
  for (const [i, [x, y, z, a]] of twoFrogs(g).entries()) { m.push().move(x, y, z).rotY(a); basin(m, -4); m.push().move(0, FROGS.BED - 0.1, -1); m.lathe([[7.4, 0], [6.6, FROGS.SEAT - FROGS.BED + 0.1]], 9, { ...T(0.34), cap: 'u' }); m.move(0, FROGS.SEAT - FROGS.BED, 0).scale(i ? 0.97 : 1.03); buildFrog(m, i + 1); m.pop(); for (let k = 0; k < 3; k++) { const b = 0.7 + k * 1.3 + i, r = k === 1 ? FROGS.R + 0.2 : FROGS.R + 3 + 2 * roll(k, i + 70); m.push().move(Math.sin(b) * r, k === 1 ? FROGS.H + 0.3 : 0.4, Math.cos(b) * r).rotY(k).lathe([[0.25, -0.4], [0.8, 0], [0.5, 0.45]], 6, { ...T(0.5), cap: 'u' }).pop(); } m.pop(); }      // цветки, что осыпались
  return m;
}
// сколько воды в сосудах, 0…1: пока дождь идёт — его доля; кончился — убывает, пока сохнет. reach — докуда дотянул дождь у странника: здесь, у края, земля и под полным мокнет вполсилы
export const frogLevel = (A, reach = 1) => cl(A.full > 0 ? A.full : A.wet / Math.max(0.05, reach));
function liveFrogs(m, tk, E, g, mem) {
  const A = AIR, far = Math.hypot(E.x - 9, E.z - 26); if (far > 420 || !(A.wet > 0 || A.full > 0)) return;
  const k = frogLevel(A, A.line ? 1 : reachAt(FROGS.AT[0] + E.x, FROGS.AT[1] + E.z)), { BED, FULL, IN } = FROGS, y0 = mix(BED + 0.5, FULL, k), r = y0 < 7 ? mix(IN - 2.4, IN - 0.2, cl((y0 - BED) / (7 - BED))) : IN - 0.12; if (k < 0.012) return;
  for (const [i, [x, y, z]] of twoFrogs(g).entries()) { const id = m.id(), o = waterInk(A, id); m.push().move(x, y + y0, z); m.poly(m.ring(22, 0, r), o); if (A.drops > 0.004 && far < 170) rings(m, A.t + i * 0.7, 2, (a, n) => { const u = roll(a, n) * TAU, q = 9 + 1.2 * roll(n, a + 3); return [Math.sin(u) * q, 0.05, Math.cos(u) * q]; }, ringInk(A, id), 1.6); m.pop(); }
  // капля в сосуд: чем полнее, тем выше
  const n = Math.floor(A.t / 1.9); if (mem.n !== undefined && n !== mem.n && A.full > 0 && far < 130) { const [x, , z] = twoFrogs(null)[n & 1]; sound(E, 'crock', CROCK, x, z, { R: 130, lv: 0.055, rate: 0.72 + 0.75 * k }); } mem.n = n;
}
const CROCK = [0.32, b => b.drops(1, 2, 520, 900, 0.02).hit(0.35, [[210, 0.8, 0.05], [420, 0.5, 0.035], [980, 0.25, 0.012]], 3, 0.004)];

// ── МЕШОК ── новая вещь (sky_sack, кольцо 9, равнина, по пути к ar_158). Наро-Фоминск, июнь 2008 (facts.json, случай 11): перед праздником самолёты разгоняли облака, рассыпая сухой
// цемент; один мешок не распылился, упал целым, пробил крышу дома и оставил дыру в метр. Цемент против дождя.
//   Низкий дом, дверь настежь; в скате дыра, под ней на полу мешок. Дождь входит в дыру, и мешок схватывается: с каждым дождём бумаги на нём меньше, камня больше. После пятого это уже
//   камень по форме мешка — со складками и швом. Против дождя он теперь стоит, как камень, и дождь на него капает.
// Дом сгорит, мешок останется: он — своей вещью. К самой башне оттиск не дотягивает (skygame.js FALLS.EDGE), поэтому дом — на внутреннем краю кольца, лицом на юг, откуда идут.
export const HUT = { AT: [18520, 2886], W: 31, D: 23, EAVE: 26, RIDGE: 47, OVER: 4, HOLE: [-5, 8, 6.6], DOOR: [-12, 2.4, 22.4], RAINS: 5 };   // HOLE — x, z, радиус в плане; DOOR — x0, x1, верх
const roofY = z => HUT.EAVE + (HUT.RIDGE - HUT.EAVE) * (1 - Math.abs(z) / (HUT.D + HUT.OVER));
// край дыры в столбце x: [ближний z, дальний z] либо null; шифер лопнул не по циркулю
export function holeAt(x) { const [hx, hz, r] = HUT.HOLE, u = (x - hx) / r; if (Math.abs(u) >= 1) return null; const h = r * Math.sqrt(1 - u * u), j = k => 1.5 * (roll(Math.round(x * 4), k) - 0.5); return [hz + h + j(1), hz - h + j(2)]; }
export function buildHut(m, g) {
  const { W, D, EAVE, RIDGE, OVER, DOOR, HOLE } = HUT, low = g ? Math.min(...[[-W, D], [W, D], [-W, -D], [W, -D], [0, D]].map(p => g(...p))) - 2 : -2, B = T(0.42), DK = T(0.24), top = roofY(D), t = 2.2;
  // стены: доска внахлёст; спереди дверь и окно в наличнике
  const plank = (x0, x1, y0, y1, z0, z1, k) => { const n = Math.max(1, Math.round((y1 - y0) / 4.6)); for (let i = 0; i < n; i++) m.box(x0, y0 + (y1 - y0) * i / n, z0, x1, y0 + (y1 - y0) * (i + 1) / n - 0.25, z1, T(0.4 + 0.07 * ((i + k) % 2))); };
  const F0 = D - t, win = [13, 24, 10, 20.5]; plank(-W, DOOR[0], low, top, F0, D, 0); plank(DOOR[1], win[0], low, top, F0, D, 1); plank(win[1], W, low, top, F0, D, 0); plank(DOOR[0], DOOR[1], DOOR[2], top, F0, D, 1); plank(win[0], win[1], low, win[2], F0, D, 1); plank(win[0], win[1], win[3], top, F0, D, 0);
  plank(-W, W, low, top, -D, -D + t, 1); for (const s of [-1, 1]) { const x0 = s < 0 ? -W : W - t, x1 = x0 + t; m.box(x0, low, -D + t, x1, top, D - t, T(0.36)); const x = s < 0 ? x0 : x1, P = [[x, top, D], [x, top, -D], [x, RIDGE - 0.6, 0]], Q = P.map(([a, b, c]) => [a - t * s, b, c]); m.poly(s > 0 ? P : P.slice().reverse(), T(0.36)); m.poly(s > 0 ? Q.reverse() : Q, T(0.2)); }      // фронтон — в тон стене под ним: светлее неё, он под свесом казался окном
  const N = T(0.86, { id: m.id() }); m.box(win[0], win[2], D - 1.4, win[1], win[3], D - 1.2, NIGHT); for (const [a, b, c, d] of [[win[0] - 1.4, win[2] - 1.6, win[1] + 1.4, win[2]], [win[0] - 1.8, win[3], win[1] + 1.8, win[3] + 2.4], [win[0] - 1.4, win[2], win[0], win[3]], [win[1], win[2], win[1] + 1.4, win[3]], [(win[0] + win[1]) / 2 - 0.4, win[2], (win[0] + win[1]) / 2 + 0.4, win[3]], [win[0], 16.4, win[1], 17.1]]) m.box(a, b, D - 0.6, c, d, D + 0.5, N);      // наличник, переплёт
  for (const [a, b] of [[DOOR[0] - 1.6, DOOR[0]], [DOOR[1], DOOR[1] + 1.6]]) m.box(a, 0, D - 0.4, b, DOOR[2] + 1.4, D + 0.5, N); m.box(DOOR[0] - 1.6, DOOR[2], D - 0.4, DOOR[1] + 1.6, DOOR[2] + 1.6, D + 0.5, N); m.push().move(DOOR[0], 0, D + 0.4).rotY(0.5); m.box(-13.8, 0.8, -0.7, -0.4, DOOR[2] - 0.2, 0.5, T(0.34)); m.box(-12.6, 10, 0.5, -11.8, 11, 1.4, T(0.7)); for (const y of [4.4, 17.6]) m.box(-13.2, y, 0.5, -1, y + 1.6, 0.9, T(0.28)); m.pop();      // дверь распахнута
  m.box(DOOR[0] - 1, low, D, DOOR[1] + 1, 0.9, D + 5.4, T(0.5));
  // пол, доска за доской; под дырой две проломлены
  for (let i = 0; i < 14; i++) { const x0 = -W + t + i * (2 * (W - t) / 14), x1 = x0 + 2 * (W - t) / 14 - 0.3; m.box(x0, 0.3, -D + t, x1, 0.9, D - t, T(0.3 + 0.06 * (i % 2))); }
  // шифер: столбцы волной, спереди вокруг дыры отломаны; под ним обрешётка, у дыры она торчит обломками
  const n = 28, w = 2 * (W + 3.4) / n; for (let i = 0; i < n; i++) { const a = -W - 3.4 + w * i, b = a + w, h = i & 1 ? 0.45 : -0.1, P = (x, z, up = 0) => [x, roofY(z) + h * 0.5 + up, z], o = T(i & 1 ? 0.62 : 0.4), H = holeAt((a + b) / 2), E = D + OVER, q = (z0, z1) => m.quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), o); if (H) { q(E, H[0]); q(H[1], 0); } else q(E, 0); m.quad(P(b, -E), P(a, -E), P(a, 0), P(b, 0), T(i & 1 ? 0.56 : 0.36)); }
  m.box(-W - 3.6, RIDGE - 0.1, -1.3, W + 3.6, RIDGE + 1, 1.3, T(0.5)); for (const s of [-1, 1]) for (const z of [24, 17.5, 11, 4.5]) { const y = roofY(z) - 1, H = s > 0 ? [HOLE[0] - HOLE[2] * Math.sqrt(Math.max(0, 1 - ((z - HOLE[1]) / HOLE[2]) ** 2)), HOLE[0] + HOLE[2] * Math.sqrt(Math.max(0, 1 - ((z - HOLE[1]) / HOLE[2]) ** 2))] : null, open = H && H[1] - H[0] > 1; for (const [a, b] of open ? [[-W, H[0] + 1.6 * roll(z, 1)], [H[1] - 2.2 * roll(z, 2), W]] : [[-W, W]]) m.box(a, y - 0.5, s * z - 0.6, b, y + 0.4, s * z + 0.6, DK); }
  m.box(16, roofY(-9) - 6, -13, 22, RIDGE + 7, -7, T(0.5)); m.box(15.2, RIDGE + 7, -13.8, 22.8, RIDGE + 8.6, -6.2, T(0.62)); m.box(17.6, RIDGE + 8.65, -11.4, 20.4, RIDGE + 8.7, -8.6, NIGHT);                                                                                         // труба
  for (let i = 0; i < 9; i++) { const a = i * 2.3 + 0.4, r = 8 + 5 * roll(i, 21); m.push().move(HOLE[0] + Math.sin(a) * r, 1, HOLE[1] + Math.cos(a) * r * 0.8).rotY(a * 1.7).rotZ(0.12 * (roll(i, 4) - 0.5)); const l = 1.3 + 1.7 * roll(i, 22); m.poly([[-l, 0.1, 0.9], [l * 0.7, 0.1, 1.3], [l, 0.1, -0.6], [-l * 0.5, 0.1, -1.2]], T(0.58)); m.pop(); }      // битый шифер на полу
  return m;
}
// сколько дождей он вобрал: 0 — упал сегодня, 1 — камень. n — оттисков за эту игру, now — доля идущего (0 — не идёт), first — был ли подлинник
export const sackSet = (n, now, first) => cl(((first ? 1 : 0) + n - (now > 0 ? 1 - now : 0)) / HUT.RAINS);
// мешок бумажный, оба конца прошиты: середина полная, к концам он сходится в плоскую прошитую кромку. k — насколько окаменел: бумага сходит кусками, просыпанный порошок схватывается наплывом
const SACK = { A: 9.6, B: 5, H: 4.3, T: [-1, -0.92, -0.87, -0.74, -0.4, -0.33, 0, 0.33, 0.4, 0.74, 0.87, 0.92, 1], FAR: [-1, -0.88, -0.72, -0.4, -0.33, 0.33, 0.4, 0.72, 0.88, 1] };
export function buildSack(m, k, fine = true) {
  const { A, B, H } = SACK, X = fine ? SACK.T : SACK.FAR, N = fine ? 20 : 10, J = X.length, seam = [X.indexOf(-0.4), X.indexOf(0.33)], full = t => (Math.abs(t) >= 0.9 ? 0 : (1 - (Math.abs(t) / 0.9) ** 3.2) ** 0.55), pw3 = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  // сечение: сверху круглее, снизу лежит плоско; у шва — полоса шириной в пол-обхвата, приподнята и свисает
  const pt = (j, i) => { const t = X[j], a = i / N * TAU, f = full(t), c = Math.cos(a), sn = Math.sin(a), h = Math.max(0.24, H * f), lie = f > 0 ? 0 : 1.15 - 5 * (Math.abs(t) - 0.87) * 1.6, w = B * mix(1.2, 1, Math.min(1, f * 1.5)), crease = f > 0 ? (0.2 * Math.sin(a * 5 + t * 3) + 0.13 * Math.sin(a * 9 + 1 - t * 4)) * smooth((Math.abs(t) - 0.3) / 0.4) : 0; return [t * A + 0.14 * Math.sin(a * 3 + 1) * (f > 0 ? 1 : 0.4), Math.max(0.02, lie + h * 0.5 + h * 0.5 * pw3(sn, sn > 0 ? 0.86 : 0.45) + crease * Math.max(0, sn)), w * pw3(c, 0.8) + crease * 0.6 * c]; };
  const R = X.map((_, j) => Array.from({ length: N }, (_, i) => pt(j, i))), stone = T(0.5, { id: m.id() }), paper = { ...BONE, id: m.id() }, band = T(0.36, { id: m.id() });
  // какой лоскут ещё держится: дольше всего — сверху; полосы печати — по бумаге, с нею и уйдут
  const left = (j, i) => { const a = (i + 0.5) / N * TAU, t = (X[j] + X[j + 1]) / 2; return 0.5 + 0.2 * Math.sin(a - 0.3) + 0.15 * Math.sin(t * 4 + 1 + Math.sin(a)) + 0.11 * Math.sin(a * 3 - t * 5) + 0.05 * (roll(i, j) - 0.5) - (Math.abs(t) > 0.88 ? 0.12 : 0) > k * 1.05; };
  m.push().rotY(0.42); for (let j = 0; j < J - 1; j++) for (let i = 0; i < N; i++) { const q = (i + 1) % N, on = left(j, i), u = on ? 0.09 : 0, P = v => [v[0], v[1] + (v[1] > 0.4 ? u : 0), v[2]], o = on ? (seam.includes(j) ? band : paper) : stone; m.quad(P(R[j][i]), P(R[j][q]), P(R[j + 1][q]), P(R[j + 1][i]), o); }
  for (const e of [0, J - 1]) { const c = R[e].reduce((v, p) => [v[0] + p[0] / N, v[1] + p[1] / N, v[2] + p[2] / N], [0, 0, 0]); for (let i = 0; i < N; i++) { const q = (i + 1) % N; e ? m.tri(c, R[e][i], R[e][q], k < 0.6 ? paper : stone) : m.tri(c, R[e][q], R[e][i], k < 0.6 ? paper : stone); } }
  // строчка по кромке: стежок за стежком; на камне от неё остаётся борозда
  const sm = { ...NIGHT, id: m.id() }; if (fine) for (const [j, x0] of [[1, -0.895], [J - 2, 0.895]]) { const n = 13, W = B * 1.08, y = R[j][Math.round(N / 4)][1] + 0.17, w = 0.1; for (let i = 0; i < n; i++) { const z = -W + 2 * W * (i + 0.5) / n, l = k < 0.7 ? 0.26 : 0.44; m.quad([x0 * A - w, y, z + l], [x0 * A + w, y, z + l], [x0 * A + w, y, z - l], [x0 * A - w, y, z - l], sm); } }
  // трещины усадки: по камню, сквозь остатки бумаги их не видно
  if (fine && k > 0.35) for (const [a0, j0, way, n, w] of [[0.62, 3, 1, 5, 0.13], [1.55, 9, -1, 4, 0.11], [2.3, 4, 1, 3, 0.09], [1.05, 6, 1, 3, 0.08]].slice(0, k > 0.75 ? 4 : 2)) {
    const L = []; let a = a0; for (let q = 0; q <= n; q++) { const at = j0 + way * q, i = ((a / TAU * N) % N + N) % N; if (at < 3 || at > J - 4 || left(at, Math.floor(i))) break; const v = pt(at, i); L.push([v[0] + 0.5 * (roll(q, j0) - 0.5), v[1] + 0.05, v[2] * 1.01]); a += 0.34 * (roll(q + 3, j0 + 7) - 0.42); }
    if (L.length > 2) m.tube(L, u => w * (1 - 0.75 * u), 3, sm);
  }
  m.pop();
  // порвался при ударе: порошок высыпался горкой; схватится — ляжет наплывом
  const pw = k < 0.3 ? { ...BONE, id: m.id() } : T(mix(0.86, 0.5, k), { id: m.id() }), K = fine ? 26 : 12, R2 = (i, q) => { const a = i / K * TAU, r = q * (4.4 + 0.5 * Math.sin(a * 2 + 1) + 0.35 * Math.sin(a * 5) + 0.5 * roll(i % K, 31)); return [6 + Math.cos(a) * r * 1.15, q > 0.9 ? 0.04 : 0.62 + 0.5 * k, 4.6 + Math.sin(a) * r * 0.86]; };
  for (let i = 0; i < K; i++) { m.quad(R2(i + 1, 1), R2(i, 1), R2(i, 0.55), R2(i + 1, 0.55), pw); m.tri([5.8, 1.2 + 0.5 * k, 4.4], R2(i + 1, 0.55), R2(i, 0.55), pw); }
  return m;
}
const sackNow = () => { const M = WX.skyMem; return sackSet(M.rains, M.cur ? Math.max(0.001, M.cur.t / M.cur.len) : 0, M.first); };
// неподвижное: цементная пыль на досках. Сам мешок живой — он меняется; а в огне живое гаснет, и тогда он стоит уже камнем в общем наборе (o.hot): дом сгорит, он — нет
function setSack(m, g, o) { const [hx, hz] = HUT.HOLE, d = T(0.85, { id: m.id() }); m.push().move(hx, 0.92, hz); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + 7.5 * roll(i, 33), s = 0.16 + 0.3 * roll(i, 34); m.box(3 + Math.cos(a) * r - s, 0.04, 1.5 + Math.sin(a) * r * 0.7 - s, 3 + Math.cos(a) * r + s, 0.1, 1.5 + Math.sin(a) * r * 0.7 + s, d); } if (o && o.hot) buildSack(m, 1); m.pop(); return m; }                            // бумага сгорела — остался камень
function liveSack(m, tk, E, g, mem) {
  const d = Math.hypot(E.x - HUT.HOLE[0], E.z - HUT.HOLE[1]); if (d > 300 || (E.z < HUT.D && (Math.abs(E.x) > HUT.W || E.z < -HUT.D))) return;      // сбоку и сзади — стена
  const k = sackNow(), fine = d < 64, key = Math.round(k * 24) + (fine ? 0 : 0.5); if (mem.key !== key) { mem.key = key; mem.T = buildSack(new Mesh(), Math.floor(key) / 24, fine); }
  const [hx, hz] = HUT.HOLE; m.push().move(hx, 0.9, hz).stamp(mem.T); const wet = cl(AIR.wet / Math.max(0.05, reachAt(HUT.AT[0] + E.x, HUT.AT[1] + E.z)));
  if (wet > 0.06) { const id = m.id(), r = 8.6 + 3 * smooth(wet); m.poly(Array.from({ length: 18 }, (_, i) => { const a = -i / 18 * TAU; return [Math.cos(a) * r * (1 + 0.1 * Math.sin(i * 2.1)) - 1, 0.07, Math.sin(a) * r * 0.78 * (1 + 0.12 * Math.sin(i * 1.3 + 1)) + 1]; }), waterInk(AIR, id)); }      // натекло вокруг
  // с кромки шифера капает на мешок, пока крыша мокрая; о бумагу — глухо, о камень — звонко
  if (wet > 0.03) for (let i = 0; i < 3; i++) { const P = [1.1, 1.7, 2.5][i] * mix(2.6, 1, wet), u = AIR.t / P + i * 0.37, n = Math.floor(u), s = (u - n) * P, x = [-2.6, 3.1, 0.6][i], z = [1.2, -0.8, 2.2][i], y = roofY(hz) - 2 - 75 * s * s, top = 3.6; if (y > top) dropAt(m, x, y, z, 1.6, d, BONE, true); else if (s < 0.75) { const q = (s - Math.sqrt((roofY(hz) - 2 - top) / 75)) / 0.3; if (q > 0 && q < 1) for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + i; m.box(x + Math.cos(a) * 2 * q - 0.13, top + 3.4 * q * (1 - q), z + Math.sin(a) * 2 * q - 0.13, x + Math.cos(a) * 2 * q + 0.13, top + 3.4 * q * (1 - q) + 0.26, z + Math.sin(a) * 2 * q + 0.13, BONE); } } const h = (mem.n ||= [])[i]; if (h !== undefined && h !== n && d < 110) sound(E, k > 0.5 ? 'rock' : 'bag', k > 0.5 ? ROCKDROP : BAGDROP, hx, hz, { R: 110, lv: 0.036, rate: 0.9 + 0.12 * i }); mem.n[i] = n; }
  m.pop();
}
const BAGDROP = [0.12, b => b.hit(0.6, [[150, 0.8, 0.014], [300, 0.5, 0.009], [620, 0.2, 0.004]], 3).hiss(0.2, 700, 3200, 0.03, 0, 0.1, 2)], ROCKDROP = [0.12, b => b.hit(0.7, [[610, 0.6, 0.01], [1420, 0.6, 0.007], [2900, 0.35, 0.004]], 0.7).drops(0.4, 1, 1300, 2300, 0.01)];
// дом врезан в склон: в дальнем левом углу земля выше пола, и бугор лез сквозь доски — под полом земля снята; под ногами — доски и порог
const HUT_PIT = ['p', [-HUT.W + 1, HUT.D - 1], [HUT.W - 1, HUT.D - 1], [HUT.W - 1, -HUT.D + 1], [-HUT.W + 1, -HUT.D + 1]];
export const hutFloor = (x, z) => ((Math.abs(x) < HUT.W - 1 && Math.abs(z) < HUT.D) || (z >= HUT.D && z < HUT.D + 5.4 && x > HUT.DOOR[0] - 1 && x < HUT.DOOR[1] + 1) ? 0.9 : undefined);
export const GRAINS = { TICK, CROCK, BAGDROP, ROCKDROP };                     // свои зёрна звука: капля по жести, в воду, по бумаге, по камню
const HUT_FEET = (() => { const { W, D, DOOR } = HUT, t = 2.4; return [[-W, DOOR[0], D - t, D], [DOOR[1], W, D - t, D], [-W, W, -D, -D + t], [-W, -W + t, -D, D], [W - t, W, -D, D]]; })();

export default {
  BUILDS: [['catastrophes:east:узкая дверь без таблички:2310', buildStep, 1, [40.4, 27.6], STEP_FEET, [-34, 34, -10, 40], { view: [84, 0] }],
    ['am_hunger', buildHunger, 1, [-10, -16], HUNGER_FEET, HUNGER_GLADE[0], { live: liveHunger, holes: HUNGER_HOLES, floor: hungerFloor, floorBox: [-72, 72, -66, 66], step: 'path', clears: HUNGER_GLADE.slice(1), view: [70, -8] }]],
  THINGS: [
    ['sky_met', MET.AT, { of: 'folk_weather' }, setMet, 1, [0, 0], [[0, 0, 10]], [-16, 16, -16, 20], { live: liveMet, view: [110, 9] }],
    ['sky_steps', STAIR.AT, { stone: true, of: 'folk_sweeper' }, setStairs, 1, [0, 0], [[0, 62, -18.6, 5]], [-4, 74, -26, 10], { view: [80, 2] }],
    ['sky_frogs', FROGS.AT, { stone: true }, buildFrogs, 1, [0, 0], [[0, 0, 14.4], [...FROGS.TWO, 14.4]], [-18, 18, -18, 16], { live: liveFrogs, clears: [[2, 36, 36, 70]], view: [70, 2] }],
    ['sky_tins', YARD.AT, { stone: true, of: 'ar_135' }, buildTins, 1, [0, 0], TINS_FEET, null, { view: [40, -14] }],                        // без поляны: на мощёном дворе она видна заплатой
    ['sky_hut', HUT.AT, {}, buildHut, 1, [0, 0], HUT_FEET, [-40, 40, -32, 40], { holes: [HUT_PIT], floor: hutFloor, floorBox: [-HUT.W, HUT.W, -HUT.D, HUT.D + 6], step: 'wood', view: [84, 3] }],
    ['sky_sack', HUT.AT, { stone: true, of: 'sky_hut' }, setSack, 1, [0, 0], [[HUT.HOLE[0], HUT.HOLE[1], 6.6]], null, { live: liveSack }],
  ],
  ARCH: { ar_98: [liveSheet], ar_15: [liveCup], ar_135: [liveYard] },
};
