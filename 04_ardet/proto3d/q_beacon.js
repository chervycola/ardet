// ═══════════════════════════════════════
// КАЛАНЧА (слова — src/content/folk_residents.js: «Наверху — керосиновый прожектор с зеркалом, повёрнутый не наружу, а внутрь мира»). Слово автора 02.01.2027: «делай дальше по очереди объекты на
// качество»; мерка — weave/QUALITY_2027-01-02.md.
//   Ворота сквозные: тропа к кресту идёт через башню. Внутри лестница винтом, и окна идут вверх по ней: встань под сводом и подними голову. Башня чуть подалась внутрь мира, куда смотрит и прожектор.
//   Шары. О пожаре с каланчи говорили знаками: «Тверская — два шара, Городская — один шар, Пятницкая — четыре, Мясницкая — три шара, а остальные — где шар и крест, где два шара и крест» (Гиляровский,
//   «Под каланчой»). Ночные фонари — белый вместо шара, красный вместо креста — и красный флаг «сбор всех частей» — по памяти, у Гиляровского не сверено. Здесь частей десять: городок и девять колец.
//   Пока горит один костёр, мачта пуста, всё висит под сводом, на стене табель. Огонь вышел — поднялся шар, дальше — по кольцу (burn.js). В развалине мачта стоит в обломке, и знаки поднимаются сами (ruin_near.js).
//   От Маячника к воротам идёт проволока с колокольчиком. Звонят в него только ветер и дождь. Маячник не обернулся.
// Наше: счёт с пятой части (в книге только «шар и крест», «два шара и крест» — мы читаем крест за четыре); что частей десять; что знаки поднимаются сами; проволока и табель.
// Строка — models.js (×3,4); считается в мерах мира. x — восток, y — вверх, z — юг; начало — середина южной подошвы. Чистый модуль (test/q_beacon.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { hh, TAU, T, RED_S, CANDLE } from './inks.js';
import { cl, mix, smooth, sound } from './roadkit.js';
import { AIR } from './skyair.js';
import { burnNow } from './burn.js';
import { RINGS } from '../src/world/disc.js';
import { MAST, arcPts, isNight, partsAt, code, glintForm, ballForm, crossForm, mastForm, hoist, signs } from './q_signals.js';

const BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
export const K = 3.4;
// Z — ось башни, LEAN — её уход к костру на единицу высоты; B, BASE — четверик; A1, A2, MID, NECK — восьмерик; DECK, A3 — балкон; EAVE, TIP — шатёр; TOP, YARD, ARM, TURN — мачта и баланец (q_signals.js)
export const TW = { Z: -21, LEAN: [0.0165, 0.0095], B: 20.6, BASE: 57, A1: 18.6, A2: 15.8, MID: 141, NECK: 203, DECK: 229.6, A3: 31, CAB: 10, EAVE: 274, TIP: 300, ...MAST };
// IN — куда светит прожектор; D — вбок от оси башни, H — над балконом, R — кожух, AX — половина его оси
export const IN = Math.atan2(215, 122), LAMP = { D: 20, H: 20, R: 7.4, AX: 9.6 };
const CI = Math.cos(IN), SI = Math.sin(IN), BRICK = 0.42, PALE = 0.8, IRONK = 0.17;
const lean = (x, y, z) => [x + TW.LEAN[0] * y, y, TW.Z + z + TW.LEAN[1] * y];                       // точка башни — в осях места
const lampAt = lean(SI * LAMP.D, TW.DECK + LAMP.H, CI * LAMP.D);
// Маячник — спиной к тропе, лицом к концу оси; рукоять приходится ему в руку (figures.js folkHand)
export const KEEPER = (() => { const d = 18.4; return { at: [lampAt[0] - CI * d, TW.DECK + 0.2, lampAt[2] + SI * d].map(v => v / K), yaw: Math.atan2(CI, -SI) }; })();

const facet = (m, k, ap, fn) => { m.push().rotY(k * TAU / 8).move(0, 0, ap); fn(); m.pop(); };          // грань восьмерика: 0 — юг, 1 — юго-восток…; z — наружу
const octo = (y, ap) => Array.from({ length: 8 }, (_, k) => { const a = (k - 0.5) / 8 * TAU, r = ap / Math.cos(TAU / 16); return [Math.sin(a) * r, y, Math.cos(a) * r]; });
const square = (y, b) => [[-b, y, b], [b, y, b], [b, y, -b], [-b, y, -b]];
// пояс по кругу точек: prof — [[высота, насколько от стены], …] снизу вверх
const belt = (m, ring, prof, o) => { const id = m.id(), R = prof.map(([y, d]) => ring(y, d)); for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < R[j].length; k++) { const l = (k + 1) % R[j].length; m.quad(R[j][k], R[j][l], R[j + 1][l], R[j + 1][k], { ...o, id }); } };
function saw(m, x0, x1, y0, y1, n, o) { const a = { ...o, id: m.id() }, b = { ...o, tone: o.tone * 0.42, id: m.id() }, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + w * i, c = x + w / 2; m.quad([x, y0, 0], [c, y0, 1.5], [c, y1, 1.5], [x, y1, 0], a); m.quad([c, y0, 1.5], [x + w, y0, 0], [x + w, y1, 0], [c, y1, 1.5], b); } }
// окно под аркой: hw — полуширина, y0 — подоконник, y1 — пята
function window8(m, hw, y0, y1, { b = 1.5, t = 1, n = 5, tone = PALE } = {}) {
  const line = e => [[-hw - e, y0], ...arcPts(n, u => { const a = Math.PI * (1 - u); return [Math.cos(a) * (hw + e), y1 + Math.sin(a) * (hw + e)]; }), [hw + e, y0]], I = line(0), O = line(b), id = m.id(), id2 = m.id();
  m.poly(I.map(([x, y]) => [x, y, 0.06]), { ...NIGHT, id: m.id() });
  for (let i = 0; i + 1 < I.length; i++) { m.quad([...I[i], t], [...O[i], t], [...O[i + 1], t], [...I[i + 1], t], T(tone, { id })); m.quad([...I[i], 0], [...I[i], t], [...I[i + 1], t], [...I[i + 1], 0], T(tone * 0.5, { id: id2 })); }
  m.box(-hw - b - 0.5, y0 - 1.3, 0, hw + b + 0.5, y0, t + 0.9, T(tone, { skip: 'b' }));
}

// ── ПРОЖЕКТОР ── начало — середина оси, +z — куда светит. nod — наклон; n — граней по кругу. Вилка — отдельно: она не качается
export function forkForm(m) { const { AX } = LAMP, q = T(0.2, { id: m.id() }); for (const s of [-1, 1]) m.box(s * AX - 0.7, -11.4, -1.2, s * AX + 0.7, 1.4, 1.2, q); m.box(-AX - 0.7, -12.8, -1.3, AX + 0.7, -11.2, 1.3, q); }
export function lampForm(m, { nod = 0, lit = 0, n = 12, flick = 0, noon = 0 } = {}) {
  const { R, AX } = LAMP, fine = n > 8, on = { tone: 1, code: C.LIT, emis: 0 }, dish = [[0, -5.2], [3, -4.6], [5.3, -2.3], [R - 0.2, 4.2]];
  m.push().rotX(-nod).push().rotX(Math.PI / 2); m.lathe([...(fine ? [[1.8, -9.8], [5.4, -8.9]] : []), [7.1, -5.6], [R + 0.2, -3.4], [R + 0.2, 3.2]], n, { ...T(0.24), smooth: true, cap: 'd' }); m.lathe([...(fine ? [[R + 1, 3.2]] : []), [R + 1, 4.7], [R - 0.2, 4.7]], n, { ...T(0.66), smooth: true });
  // зеркало: днём в нём ночь, зажгли — светится всё
  for (let j = fine ? 0 : 1; j < 3; j++) m.lathe([dish[j === 1 && !fine ? 0 : j], dish[j + 1]], n, { ...(lit < 0.5 ? NIGHT : j < 2 ? on : T(0.9, { emis: 0.5 })), smooth: true }); m.pop(); m.tube([[-AX - 2.4, 0, 0], [-AX - 6, 0.5, 0]], 0.42, 5, { ...T(0.62), cap: true });
  if (lit < 0.5) glintForm(m, 6.3, noon);
  else { const h = 3.3 + 0.5 * flick, id = m.id(); for (const a of [0, Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), P = (w, y) => [w * c, y, 0.4 + w * s]; m.poly([P(-0.55, -1.5), P(0.55, -1.5), P(0.95, -0.4), P(0.3 + 0.2 * flick, h * 0.5), P(0, h - 0.6), P(-0.45, h * 0.45), P(-0.9, -0.5)], { ...CANDLE, emis: 2, id }); } }
  // горелка, дымник, цапфы
  if (fine) { m.push().move(0, -6.6, 0.4).lathe([[1.5, 0], [1.5, 1.7], [0.6, 2.3], [0.6, 5.2]], 6, T(0.34)).pop(); for (const s of [-1, 1]) m.push().move(s * (R + 0.1), 0, 0).rotZ(-s * Math.PI / 2).lathe([[1.7, 0], [1.7, 1.1], [0.9, 1.2], [0.9, 2.6]], 6, { ...T(0.5), smooth: true, cap: 'u' }).pop(); } m.push().move(0, R - 0.5, -2.6); if (fine) m.lathe([[1.9, 0], [1.9, 3.8]], 6, { ...T(0.2), smooth: true }); m.lathe([[3, 4.3], [0.4, 6.4]], 6, { ...T(0.34), smooth: true }); m.pop(); m.pop();
}

// ── КАМЕНЬ ── в осях башни (onAxis): начало — на её оси, у земли; ось сама подалась к костру
export const GATE = { W: 15, H: 28.6, RISE: 12.6, D: 5.4 }; const ap = y => (y < TW.MID ? mix(TW.A1, TW.A1 - 1.3, cl((y - TW.BASE) / (TW.MID - TW.BASE))) : mix(TW.A2, TW.A2 - 0.9, cl((y - TW.MID) / (TW.NECK - TW.MID))));
const tilt = m => m.move(0, 0, TW.Z).mul([1, 0, 0, TW.LEAN[0], 1, TW.LEAN[1], 0, 0, 1]), onAxis = m => tilt(m.push());
const gateTop = x => GATE.H + GATE.RISE * Math.sqrt(Math.max(0, 1 - (x / GATE.W) ** 2)), ARCH = arcPts(10, u => { const a = Math.PI * (1 - u); return [Math.cos(a) * GATE.W, GATE.H + Math.sin(a) * GATE.RISE]; });
// стены четверика: 0 — юг, дальше на восток
const side = (m, k, fn) => { m.push().rotY(k * Math.PI / 2).move(0, 0, TW.B); fn(); m.pop(); };
function baseForm(m, low) {
  const { B } = TW, { W, H, RISE, D } = GATE, F = 50, inn = T(0.2, { id: m.id() });
  for (let k = 0; k < 4; k++) side(m, k, () => {
    const br = T(BRICK + 0.03 * (hh(k, 3, 5) - 0.5), { id: m.id() }), pierced = (z, o) => { for (const s of [-1, 1]) m.quad([s * B, low, z], [s * W, low, z], [s * W, F, z], [s * B, F, z], o); for (let i = 0; i < 10; i++) m.quad([...ARCH[i], z], [...ARCH[i + 1], z], [ARCH[i + 1][0], F, z], [ARCH[i][0], F, z], o); };
    if (k % 2) { m.quad([-B, low, 0], [B, low, 0], [B, F, 0], [-B, F, 0], br); m.quad([-B + D, low, -D], [B - D, low, -D], [B - D, F, -D], [-B + D, F, -D], inn); } else { pierced(0, br); pierced(-D, inn);
        const id = m.id(), n = 11; for (let i = 0; i < n; i++) { const a0 = Math.PI * (1 - i / n), a1 = Math.PI * (1 - (i + 1) / n), key = i === 5, e = key ? 5.4 : 3.1, z = key ? 1.5 : 0.8, P = (a, r) => [Math.cos(a) * (W + r), H + Math.sin(a) * (RISE + r)]; m.quad([...P(a0, 0), z], [...P(a1, 0), z], [...P(a1, e), z], [...P(a0, e), z], T(key ? 0.9 : PALE - 0.14 * (i % 2))); m.quad([...P(a1, 0), z], [...P(a0, 0), z], [...P(a0, 0), -D], [...P(a1, 0), -D], T(0.2, { id })); } for (const s of [-1, 1]) m.quad([s * W, low, 0], [s * W, low, -D], [s * W, H, -D], [s * W, H, 0], T(0.3, { id })); }
    // углы — белым камнем, через один длинный и короткий. С юго-восточного угла понизу четыре вынуты: белёный кирпич — в печной трубе дома, где просыпаются (q_house.js)
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const y = 4.4 + i * 4.56, w = k % 2 ? [7, 4.4][i % 2] : [4.4, 2.7][i % 2]; if (k === 0 && s > 0 && (i < 3 || i === 4)) { m.quad([s * B, y, 0.08], [s * (B - w), y, 0.08], [s * (B - w), y + 4.3, 0.08], [s * B, y + 4.3, 0.08], T(0.07, { id: m.id() })); continue; } m.quad([s * B, y, 0.45], [s * (B - w), y, 0.45], [s * (B - w), y + 4.3, 0.45], [s * B, y + 4.3, 0.45], T(PALE - 0.1 * hh(i, k, 9))); }
    m.push().move(0, 0, 0.9); saw(m, -B - 0.6, B + 0.6, 51, 54.2, 9, T(0.62)); m.pop();
  });
  const R = (y, d) => square(y, B + d); belt(m, R, [[low, 1.7], [3, 1.7], [4.2, 0]], T(0.58)); belt(m, R, [[49.8, 0], [49.8, 1], [51, 1]], T(PALE)); belt(m, R, [[54.2, 0.9], [54.2, 2.4], [55.6, 2.9], [TW.BASE, 3.4]], T(PALE)); belt(m, R, [[F, -D], [F, 0]], inn);
  // скат к восьмерику; на углах — острые «скуфьи»; у ворот — отбойные тумбы
  for (const e of [1, -1]) for (const s of [-1, 1]) m.push().move(s * 17.3, low + 3, e * (B + 2.3)).lathe([[2.5, -3], [2.3, 2], [1.7, 6.2], [0.9, 7.6], [0, 7.9]], 6, { smooth: true, ...T(0.6) }).pop();
  const S = B + 3.4, t = Math.tan(TAU / 16), V = octo(66, ap(66) + 0.2), y = TW.BASE; for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2); const a = V[0], b = V[1], M = (ap(74) + 0.3) * Math.SQRT1_2, c = [S, y, S]; m.quad([-S * t, y, S], [S * t, y, S], b, a, T(0.3)); m.quad([S * t, y, S], c, [M, 76, M], b, T(0.36)); m.quad(c, [S, y, S * t], [b[2], 66, b[0]], [M, 76, M], T(0.26)); m.pop(); }
}
// под сводом: створки распахнуты внутрь; на прутах — четыре шара и два креста, на стенах — скатанный красный флаг и табель. Первый шар — живой (liveStore): он уходит на мачту, крюк остаётся пустым
const LEAF = [5.6, 29.6], SHEET = [-GATE.W - 0.1, 20.4, -7.8];
function leafForm(m, s) {
  const { W } = GATE, n = 5; for (let i = 0; i < n; i++) { const a = i * W / n, b = a + W / n - 0.22, top = Math.min(gateTop(-W + a + 0.3), gateTop(-W + b)) - 0.9; m.box(s * (s > 0 ? a : b), 1.6, -0.5, s * (s > 0 ? b : a), top, 0.5, T(0.2 + 0.13 * hh(i, s, 4), { skip: 'd' })); }
  for (const y of LEAF) m.box(s > 0 ? 0 : -W + 1.6, y, 0.5, s > 0 ? W - 1.6 : 0, y + 1.6, 0.95, T(0.5, { skip: 'b' }));
}
const atLeaf = (m, s, fn) => { m.push().move(-s * (GATE.W + 0.2), 0, TW.B - GATE.D).rotY(s > 0 ? 1.34 : -1.52); fn(); m.pop(); };
const HANG = { Y: 47, BALLS: [[0.4, 12], [-9.8, 12], [10.4, 12], [0, -12]], CROSS: [[10, -12], [-10, -12]] };
const LOW = 1.35, seenFrom = z => (z > 0 ? 0 : Math.PI);          // блик на шаре — на нижней половине (верх закрыт аркой) и к тем воротам, у которых он висит
const hang = (m, x, z, fn, yaw = x * 0.3) => { const ir = T(0.3, { id: 225 }); m.tube([[x, HANG.Y, z], [x, HANG.Y - 3.6, z]], 0.16, 3, ir); m.push().move(x, HANG.Y - 8.8, z).rotY(yaw); fn(); m.pop(); };
function hangForm(m) {
  const { W } = GATE, ir = T(0.3, { id: m.id() }); for (const z of [12, -12]) m.tube([[-W - 1, HANG.Y, z], [W + 1, HANG.Y, z]], 0.55, 4, ir);
  HANG.BALLS.slice(1).forEach(([x, z]) => hang(m, x, z, () => ballForm(m, 5, 9, LOW), seenFrom(z) - 0.03 * x)); HANG.CROSS.forEach(([x, z]) => hang(m, x, z, () => crossForm(m, 5.4)));
  m.push().move(W - 1.1, 33.6, -2).rotX(-Math.PI / 2 + 0.03); m.lathe([[0.4, -1], [1.2, 1], [1.5, 7], [1.15, 14], [0.4, 17.6]], 7, { ...RED_S, smooth: true }); for (const y of [3.4, 8.4, 13]) m.lathe([[1.6, y], [1.6, y + 0.6]], 7, { ...T(0.06), smooth: true }); m.pop(); for (const z of [-4, -17]) m.box(W - 2.8, 31.6, z - 0.4, W + 0.2, 32.3, z + 0.4, ir);
  m.push().move(...SHEET).rotY(Math.PI / 2); m.poly([[-5.5, -8, 0.06], [3.7, -8, 0.06], [5.5, -5.9, 0.06], [5.5, 8, 0.06], [-5.5, 8, 0.06]], { ...BONE, id: m.id() }); m.pop();
}
// лестница винтом: STEP0 — первая ступень, на каждую грань — RUN вверх; окна — над ней
const RUN = 9.7, climb = k => 73 + k * RUN;
function stairForm(m) {
  const n = 31, under = T(0.36, { id: 226 }), nose = T(0.7, { id: 227 }), rail = T(0.5, { id: 228 }), k = i => mix(-2, 13, i / n), P = (i, r, h) => [Math.sin(k(i) * TAU / 8) * r, climb(k(i)) + h, Math.cos(k(i) * TAU / 8) * r];
  for (let i = 0; i < n; i++) { const y = climb(k(i)), d = y - climb(k(i + 1)), r = ap(y) - 4.4, f = i % 2 ? r : r + 4.4; m.quad(P(i, 8.4, 0), P(i + 1, 8.4, d), P(i + 1, r, d), P(i, r, 0), under); m.quad(P(i, 8.4, 0), P(i, f, 0), P(i, f, 1.1), P(i, 8.4, 1.1), nose); m.quad(P(i, 8.4, -0.2), P(i + 1, 8.4, -0.2), P(i + 1, 8.4, 1.3), P(i, 8.4, 1.3), rail); }
  m.poly(octo(TW.DECK - 3.4, 5), { ...BONE, id: m.id() });          // люк на балкон
}
function shaftForm(m) {
  const { BASE, MID, NECK, DECK } = TW, P = (y, d = 0) => octo(y, ap(y) + d);
  for (const [y0, y1, e] of [[BASE, MID, 0], [MID, DECK - 3, 1]]) { const L = P(e ? y0 + 0.01 : y0), U = P(y1 - 0.01); for (let k = 0; k < 8; k++) m.quad(L[k], L[(k + 1) % 8], U[(k + 1) % 8], U[k], T(BRICK + 0.05 * (hh(k, e, 6) - 0.5)));
      const a0 = ap(y0 + 0.01), a1 = ap(y1 - 0.01); for (let k = 0; k < 8; k++) { m.push().rotY(k * TAU / 8); for (const s of [-1, 1]) { const w = a => a * Math.tan(TAU / 16), p = (y, a, c, z) => [s * (w(a) - c), y, a + z]; m.quad(p(y0, a0, -0.25, 0.6), p(y0, a0, 1.9, 0.6), p(y1, a1, 1.9, 0.6), p(y1, a1, -0.25, 0.6), T(0.54, { id: 200 + k })); m.quad(p(y0, a0, 1.9, 0.6), p(y0, a0, 1.9, 0), p(y1, a1, 1.9, 0), p(y1, a1, 1.9, 0.6), T(0.16, { id: 210 + k })); } m.pop(); } }
  for (const [y, h] of [[130.5, 8.6], [193, 7]]) for (let k = 0; k < 8; k++) { const a = ap(y + h), w = a * Math.tan(TAU / 16) - 1.9; facet(m, k, a + 0.1, () => { m.quad([-w, y, 0.5], [w, y, 0.5], [w, y + h, 0.5], [-w, y + h, 0.5], T(BRICK + 0.14)); const id = m.id(), r = w / 3 - 0.55; for (const c of [-1, 0, 1]) m.poly([[c * w * 2 / 3 - r, y - 0.05, 0.56], [c * w * 2 / 3 + r, y - 0.05, 0.56], ...arcPts(4, u => [c * w * 2 / 3 + Math.cos(u * Math.PI) * r, y + h * 0.45 + Math.sin(u * Math.PI) * r, 0.56])], T(0.07, { id })); }); }
  belt(m, P, [[MID - 2, 0.5], [MID - 1.4, 1.5], [MID + 0.6, 1.5], [MID + 1.4, 2.6], [MID + 3.2, 2.6], [MID + 5.4, 0.2]].map(([y, d]) => [y, d + (y > MID ? TW.A1 - 1.3 - TW.A2 + 0.3 : 0)]), T(PALE)); belt(m, P, [[NECK - 3, 0.5], [NECK - 2.2, 1.9], [NECK, 1.9], [NECK + 1.4, 0]], T(PALE));
  // где пояс, марш глухой
  for (const [k, y] of WINS) facet(m, k, ap(y + 7), () => window8(m, 2.5, y, y + 9.4));
  for (const [k, y] of [[0, 100], [1, 62], [7, 112], [6, 76], [3, 70], [0, 180], [7, 172], [2, 120]]) facet(m, k, ap(y), () => bricksForm(m, k, -5.8, 5.6, y, y + 9, 0.7, (p, q, h) => WINS.some(([c, w]) => c % 8 === k && q > -4.6 && p < 4.6 && h > w - 3 && h < w + 15)));
  // стяжки: прут сквозь башню, снаружи накладка — так держат то, что пошло трещиной
  for (const k of [7, 1, 3, 5]) facet(m, k, ap(112) + 0.7, () => { m.push().move(0.6, 121, 0).rotZ(0.16).box(-0.6, -4.6, 0, 0.6, 4.6, 0.7, T(0.12)).pop(); });
}
// ── БАЛКОН, ФОНАРЬ, ШАТЁР ──
function deckForm(m) {
  const { DECK, A3, NECK, CAB, EAVE, TIP } = TW, D = octo(DECK, A3), U = octo(DECK - 2.8, A3), I = octo(DECK - 2.8, TW.A2 - 1), rim = T(0.5), ir = { ...T(IRONK), id: m.id() };
  m.poly(D, T(0.4)); for (let k = 0; k < 8; k++) { const l = (k + 1) % 8; m.quad(U[k], U[l], D[l], D[k], { ...rim, id: 220 }); m.quad(U[l], U[k], I[k], I[l], T(k % 2 ? 0.1 : 0.14)); }
  for (let k = 0; k < 8; k++) { const c = 1 / Math.cos(TAU / 16), r0 = (TW.A2 - 1) * c, r1 = 30.4 * c, y0 = NECK + 2, y1 = DECK - 2.8, w = 0.8, L = [[r0, y0], [r0 + 1.8, y0 + 0.4], [mix(r0, r1, 0.2), mix(y0, y1, 0.5)], [mix(r0, r1, 0.5), mix(y0, y1, 0.8)], [r1 - 1, y1 - 2.1], [r1, y1]], id = m.id(), id2 = m.id(); m.push().rotY((k + 0.5) / 8 * TAU); for (const s of [-1, 1]) m.poly([[s * w, y1, r0], ...L.map(([r, y]) => [s * w, y, r])], T(0.34, { id })); for (let i = 0; i + 1 < L.length; i++) m.quad([-w, L[i][1], L[i][0]], [w, L[i][1], L[i][0]], [w, L[i + 1][1], L[i + 1][0]], [-w, L[i + 1][1], L[i + 1][0]], T(0.6, { id: id2 })); m.pop(); }
  const P = octo(0, A3 - 1.2), up = (q, y) => [q[0], y, q[2]], H = 13.4; for (const [y, r] of [[DECK + 6.4, 0.24], [DECK + H, 0.62]]) m.tube([...P, P[0]].map(q => up(q, y)), r, 4, ir);
  // перила низкие и редкие: над ними виден и прожектор, и тот, кто при нём
  for (const a of P) { m.tube([up(a, DECK - 1), up(a, DECK + H + 0.6)], 0.72, 5, ir); m.push().move(a[0], DECK + H + 0.6, a[2]).lathe([[0.5, 0], [1.2, 1.1], [0, 2.5]], 6, { smooth: true, ...T(0.5) }).pop(); }
  const C0 = octo(DECK, CAB), C1 = octo(DECK + 22, CAB), C2 = octo(EAVE, CAB); for (let k = 0; k < 8; k++) { const l = (k + 1) % 8, door = k === 5; m.quad(C0[k], C0[l], C1[l], C1[k], door ? { ...NIGHT, id: 231 } : T(0.66 + 0.06 * (k % 2), { id: 233 })); m.quad(C1[k], C1[l], C2[l], C2[k], T(0.04, { id: 234 })); m.tube([C1[k], C2[k]], 0.55, 4, T(0.7, { id: 235 })); } belt(m, (y, d) => octo(y, CAB + d), [[DECK + 21.4, 0], [DECK + 21.4, 0.9], [DECK + 22.6, 0.9], [DECK + 22.6, 0]], T(0.8));
  const roof = [[EAVE, CAB], [EAVE - 1, 13], [EAVE - 0.6, 14.8], [EAVE + 1, 14.8], [EAVE + 4.6, 11], [EAVE + 11, 6.4], [TIP - 4, 2.6], [TIP, 1.2]], R = roof.map(([y, r]) => octo(y, r)), ids = Array.from({ length: 8 }, () => m.id()); for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < 8; k++) { const l = (k + 1) % 8; m.quad(R[j][k], R[j][l], R[j + 1][l], R[j + 1][k], T(j < 3 ? 0.66 : 0.28 + 0.1 * (k % 2), { id: j < 3 ? 232 : ids[k] })); }
  m.push().move(0, TIP, 0).lathe([[1.2, 0], [2, 1], [2, 2.2], [1.1, 3.2]], 8, { smooth: true, ...T(0.6) }).pop();
  // тумба и вилка прожектора
  m.push().move(SI * LAMP.D, DECK + LAMP.H, CI * LAMP.D).rotY(IN); forkForm(m); m.pop();
  m.push().move(SI * LAMP.D, DECK, CI * LAMP.D).lathe([[3.8, 0], [3.2, 1.4], [1.5, 2.4], [1.5, LAMP.H - 12.4]], 8, { smooth: true, ...T(0.3) }).pop();
}
// приставная лестница — на западной стене
function ladderForm(m) { const o = T(0.56, { id: m.id() }); for (const y of [25, 31.4]) m.tube([[-17, y, 2.6], [17.4, y + 0.5, 2.6]], 0.55, 4, { ...o, cap: true }); for (let i = 0; i < 10; i++) m.tube([[-15.4 + i * 3.5, 25, 2.6], [-15.3 + i * 3.5, 31.5, 2.6]], 0.32, 3, o); for (const x of [-11, 11]) m.box(x - 0.5, 23.6, 0, x + 0.5, 24.6, 4, T(0.16)); }

// ── МЕСТО ЦЕЛИКОМ ── o.live — живое ведёт кадр (liveBeacon)
export function buildBeacon(m, g = () => 0, o = {}) {
  const low = Math.min(-3, ...[[-22, 2], [22, 2], [22, -43], [-22, -43]].map(([x, z]) => g(x / K, z / K) * K)) - 3;
  m.push().scale(1 / K); onAxis(m); baseForm(m, low);
  atLeaf(m, 1, () => leafForm(m, 1)); atLeaf(m, -1, () => leafForm(m, -1)); hangForm(m); stairForm(m);
  side(m, 1, () => { window8(m, 4.4, 18, 26); for (const x of [-2.4, 0, 2.4]) m.tube([[x, 18, 1.2], [x, 29.6, 1.2]], 0.3, 3, T(0.5)); bricksForm(m, 3, -15, 14, 32, 46, 0.9); }); side(m, 3, () => { bricksForm(m, 5, -14, 12, 8, 21, 0.9); ladderForm(m); }); shaftForm(m); deckForm(m);
  m.push().rotY(TW.TURN); mastForm(m, TW.TIP - 4); m.pop(); m.pop(); if (!o.live) { const E = { x: 60, y: 6, z: 60, wind: 0, phase: 0.3, calm: true, seam: true }; liveLamp(m, 0, E, g, {}, true); liveRopes(m, 0, E, g, {}, true); liveBell(m, 0, E, g, {}, true); liveStore(m, 0, E); } m.pop(); return m;
}

const eyeOf = E => ({ ...E, x: E.x * K, y: (E.y ?? 6) * K, z: E.z * K }), into = (m, fn) => { m.push().scale(1 / K); fn(); m.pop(); };
// раз в PER секунд кожух медленно кивает: проверяют ход
const NOD = { PER: 17, UP: 0.075 }, nodAt = t => { const u = ((t % NOD.PER) + NOD.PER) % NOD.PER; return u < 1.6 ? NOD.UP * smooth(u / 1.6) : NOD.UP * Math.exp(-(u - 1.6) / 1.5) * Math.cos((u - 1.6) * 1.9); };
const CREAK = [1.1, b => b.rub(1, [[410, 1, 0.03], [655, 0.6, 0.02], [1220, 0.3, 0.012]], 17, 0.9, 0.2, u => Math.sin(Math.PI * u) ** 1.3, 0.3)];
export function liveLamp(m, tk, E0, g, mem, bare = false) {
  const E = eyeOf(E0), t = tk / 60, D = Math.hypot(E.x, E.z), lit = isNight(E) && !bare ? 1 : 0; into(m, () => { m.push().move(...lampAt).rotY(IN); lampForm(m, { nod: bare || E.calm ? 0 : nodAt(t), lit, n: D < 220 ? 12 : 8, flick: Math.sin(t * 9.1) * 0.5 + Math.sin(t * 5.3) * 0.5, noon: AIR.noon }); m.pop(); if (lit) beamForm(m, E, t); });
  if (bare || E.seam || E.paper || D > 420) return; const i = Math.floor(t / NOD.PER); if (mem.nod !== undefined && i !== mem.nod) sound(E, 'bc-creak', CREAK, lampAt[0], lampAt[2], { R: 420, lv: 0.02, rate: 0.92 + 0.12 * hh(i, 3, 1) }); mem.nod = i;
}
// стоишь под сводом, поднял голову — окна изнутри светлы
const WINS = [0, 1, 2, 3, 4, 7, 8, 9, 10].map(k => [k, climb(k) + 5]);
export function liveShaft(m, tk, E0) { const E = eyeOf(E0); if (Math.hypot(E.x, E.z - TW.Z) > 60 || isNight(E)) return; into(m, () => { onAxis(m); for (const [k, y] of WINS) facet(m, k, ap(y + 7) - 0.35, () => m.poly([[-2.5, y, 0], [2.5, y, 0], ...arcPts(5, u => [Math.cos(u * Math.PI) * 2.5, y + 9.4 + Math.sin(u * Math.PI) * 2.5, 0])], { ...BONE, id: 229 })); m.pop(); }); }
// луч — как в гравюре: прерывистые штрихи от зеркала внутрь мира, к концу тают; земли не касаются, у самого глаза их нет
const RAYS = 11, FAR = 250, DOWN = 0.62;
function beamForm(m, E, t) {
  const DASH = Math.hypot(E.x, E.z) < 220 ? 6 : 3, o = { tone: 0, code: C.GROUND, emis: 0.9, id: 246 }, q0 = Math.cos(DOWN), dir = [SI * q0, -Math.sin(DOWN), CI * q0], rt = [CI, 0, -SI], up = [SI * Math.sin(DOWN), q0, CI * Math.sin(DOWN)], eye = [E.x, E.y, E.z], k = E.calm ? 0.8 : 0.8 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.9);
  const at = (a, q, d) => { const r = q * mix(LAMP.R - 1.4, 46, d / FAR); return lampAt.map((v, i) => v + dir[i] * (5 + d) + (rt[i] * Math.cos(a) + up[i] * Math.sin(a)) * r); };
  for (let i = 0; i < RAYS; i++) for (let j = 0; j < DASH; j++) { const a = i / RAYS * TAU + 0.5 * hh(i, 1, 2), q = 0.35 + 0.65 * hh(i, 2, 2), u = (j + 0.5 * hh(i, j, 3)) / DASH, P = at(a, q, FAR * u ** 1.25), Q = at(a, q, FAR * Math.min(1, u + (0.34 + 0.4 * hh(i, j, 4)) / DASH) ** 1.25), v = P.map((c, z) => c - eye[z]), e = Q.map((c, z) => c - P[z]), d = Math.hypot(...v), w = Math.min(0.9, d * 0.0017) * (1.15 - u) * smooth((d - 50) / 60) * k; if (w < 0.03) continue;
    const s = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]], l = (Math.hypot(...s) || 1) / w, O = (p, f) => p.map((c, z) => c + s[z] / l * f); m.quad(O(P, -1), O(Q, -0.7), O(Q, 0.7), O(P, 1), o); }
}
// фалы: от каждого плеча две нитки к перилам; в ветер бьют о мачту
const tipOf = s => [s * TW.ARM * Math.cos(TW.TURN), TW.YARD - 2.6 + s * 0.77, -s * TW.ARM * Math.sin(TW.TURN)], SLAP = [0.16, b => b.hit(1, [[940, 1, 0.012], [1730, 0.7, 0.008], [3100, 0.4, 0.005]], 0.6).hit(0.4, [[310, 1, 0.02]], 1.2)];
export function liveRopes(m, tk, E0, g, mem, bare = false) {
  const E = eyeOf(E0), t = tk / 60, D = Math.hypot(E.x, E.z), w = bare ? 0 : cl(E.wind || 0) * (E.calm ? 0.4 : 1), c = Math.cos(TW.TURN), d = -Math.sin(TW.TURN), k = 1.2 + (2.4 * w + (0.25 + 1.2 * w) * (Math.sin(t * (3 + 3 * w)) * 0.6 + Math.sin(t * 7.7) * 0.4)) * (E.wx < 0 ? -1 : 1), o = T(0.6, { id: 244 });
  into(m, () => { onAxis(m); for (const s of [-1, 1]) for (const e of [-0.7, 0.7]) { const a = tipOf(s); m.tube(arcPts(D < 220 ? 5 : 2, u => { const q = k * Math.sin(Math.PI * u) ** 0.8, f = e * (1 - 0.5 * u); return [mix(a[0], s * 23 * c, u) + q + f * c, mix(a[1], TW.DECK + 13, u), mix(a[2], s * 23 * d, u) + 0.6 * q + f * d]; }), 0.17, 3, o); } m.pop(); });
  if (bare || E.seam || E.paper || D > 420) return; const i = Math.floor(t * 0.9); if (mem.slap !== undefined && i !== mem.slap && hh(i, 5, 2) < 0.1 + 0.75 * w) sound(E, 'bc-slap', SLAP, 0, TW.Z, { R: 420, lv: 0.016 + 0.03 * w, rate: 0.9 + 0.2 * hh(i, 6, 2) }); mem.slap = i;
}
// E.due — сколько огню до каланчи; у того, кому сгоревший город виден целым (eatghost.js), его нет — и шар висит под сводом
const called = E => E.due !== undefined && E.due < Infinity && partsAt(burnNow()) > 0;
export function liveSign(m, tk, E0, g, mem) { if (!called(E0)) { hoist(0, tk / 60, false); return; } into(m, () => signs(m, eyeOf(E0), tk / 60, mem, { at: [0, TW.Z], drop: 76, place: (q, s) => tilt(q).move(...tipOf(s)).rotY(TW.TURN) })); }
export function liveStore(m, tk, E0) { if (called(E0)) return; const far = Math.hypot(E0.x, E0.z) * K > 130 || isNight(E0); into(m, () => { onAxis(m); const [x, z] = HANG.BALLS[0]; hang(m, x, z, () => ballForm(m, 5, far ? 6 : 9, LOW), seenFrom(z)); m.pop(); }); }
liveSign.top = liveRopes.top = true;      // держатся верхом
// колокольчик у ворот, к нему сверху проволока. Дунуло — проволоку дёрнуло, звякнул: чем сильнее ветер, тем чаще; в штиль молчит. В дождь его задевает капля. На того, кто подошёл, не отзывается.
// Миг — в каждом отрезке свой: не по сетке. i — который отрезок; отдаёт [когда, как громко, дёрнуло ли проволоку]; громкость ноль — молчит
export const GUST = { PER: 7.7, FROM: 0.13, MOST: 0.45 }, gust = (i, wind, rain) => { const k = hh(i, 5, 4), at = GUST.PER * (i + 0.1 + 0.75 * hh(i, 4, 4)); return k < Math.min(GUST.MOST, 1.9 * (wind - GUST.FROM)) ? [at, 0.4 + 0.5 * cl(wind * 1.4), true] : [at, rain > 0.35 && k > 0.7 ? 0.3 : 0, false]; };
const BELL = [18.6, 39.4, TW.B + 3.1], RING = [1.5, b => b.hit(1, [[2093, 1, 0.5], [2101, 0.7, 0.46], [4310, 0.5, 0.24], [6650, 0.28, 0.12], [9400, 0.12, 0.05]], 0.7)];
export function liveBell(m, tk, E0, g, mem, bare = false) {
  const E = eyeOf(E0), t = tk / 60, d = Math.hypot(E.x, E.z - 4), [x, y, z] = BELL; if (d > 200 && !bare) return;
  if (!bare) { const [at, lv, pull] = gust(Math.floor(t / GUST.PER), E.wind || 0, AIR.rain); if (lv && mem.t !== undefined && mem.t < at && t >= at && t - mem.t < 1) { mem.ring = t; mem.lv = lv; mem.pull = pull; if (!E.seam && !E.paper) sound(E, 'bc-ring', RING, x, TW.Z + z, { R: 240, lv: 0.07 * lv, rate: pull ? 1 : 1.04 }); } mem.t = t; }
  const s = bare || mem.ring === undefined || t < mem.ring ? 9 : t - mem.ring, lv = (mem.lv || 0) * (E.calm ? 0.4 : 1), tug = mem.pull ? 1.6 * lv * Math.exp(-s * 2.6) * Math.cos(s * 11) : 0, sw = lv * 0.5 * Math.exp(-s * 1.1) * Math.sin(s * 13) + (bare ? 0 : 0.04 * (E.wind || 0) * Math.sin(t * 2.1)), A = [x - 0.6, y + 7 + tug * 0.3, z], M = [19, 60.5, TW.B + 4.6], W = [16.4, TW.DECK - 1, 27.4];
  into(m, () => { onAxis(m); m.tube([[x - 4.4, y + 2.4, TW.B], [x - 3.4, y + 6.6, TW.B + 1.8], A, [x, y + 4.6 + tug * 0.2, z]], 0.34, 4, T(0.16, { id: 241 })); m.push().move(x, y + 4.4 + tug * 0.2, z).rotZ(sw).rotX(sw * 0.4); m.lathe([[2.5, -4.4], [2.1, -3.4], [1.55, -1.4], [1, -0.3], [0, 0]], 9, { smooth: true, ...T(0.72) }); m.push().move(0, -4.7, 0).lathe([[0, -0.5], [0.5, 0], [0, 0.5]], 5, T(0.2)).pop(); m.pop();
    m.tube([A, M, ...arcPts(5, u => { const k = 0.06 + 0.94 * u, q = Math.sin(Math.PI * (u * 0.9 + 0.05)); return [mix(M[0], W[0], k) + tug * 0.35 * q, mix(M[1], W[1], k), mix(M[2], W[2], k) + 0.8 * q]; })], 0.13, 3, T(0.66, { id: 242 })); m.pop(); });
}
liveBell.top = true;
export function liveBeacon(m, tk, E, g, mem) { liveLamp(m, tk, E, g, (mem.a ||= {})); liveRopes(m, tk, E, g, (mem.b ||= {})); liveSign(m, tk, E, g, (mem.c ||= {})); liveBell(m, tk, E, g, (mem.d ||= {})); liveShaft(m, tk, E); liveStore(m, tk, E); }
// в огне каждое держится на своём: прожектор — пока стоит балкон, знак — пока цел баланец
export const LIVES = [liveLamp, liveRopes, liveSign, liveBell];
// стены по сторонам ворот: сквозь башню ходят
export const WALLS = [[-7, -4, -13, 0.6], [4.3, 7, -13, 0.6]];

// ── ВБЛИЗИ ── кладка, железо ворот — и табель: круг с кольцами, на каждом кольце свой знак. Слов на нём нет
function tableForm(m) {
  const w = 5.5, h = 8, cy = 1.4, id = m.id(), ink = { ...NIGHT, id }, R = i => 0.55 + i * 0.52, arc = (x, y, r, t, n, z = 0.14) => { for (let k = 0; k < n; k++) { const P = (j, e) => [x + Math.cos(j / n * TAU) * (r + e), y + Math.sin(j / n * TAU) * (r + e), z]; m.quad(P(k, -t), P(k + 1, -t), P(k + 1, t), P(k, t), ink); } }, dot = (x, y, r) => m.poly(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * TAU) * r, y + Math.sin(k / 7 * TAU) * r, 0.16]), ink), bar = (x, y, a, l, t) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v, 0.16]; m.quad(P(-l, -t), P(l, -t), P(l, t), P(-l, t), ink); };
  m.poly([[-w, -h, 0.08], [w - 1.8, -h, 0.08], [w, -h + 2.1, 0.08], [w, h, 0.08], [-w, h, 0.08]], { ...BONE, id });
  for (const [x, y] of [[-w, h], [w, h], [-w, -h]]) dot(x * 0.89, y * 0.93, 0.2); dot(0, cy, 0.2); for (let i = 1; i <= RINGS; i++) arc(0, cy, R(i), i === RINGS ? 0.06 : 0.035, 14 + 2 * i);
  // знак кольца — на своём месте, всё дальше по кругу; белое под ним — чтобы линия его не резала
  for (let i = 0; i <= RINGS; i++) { const c = code(i + 1), L = [...Array(c.crosses).fill(1), ...Array(c.balls).fill(0)], a = 1.9 - i * 0.66, r = i ? R(i) : 0.95, x = Math.cos(a) * r, y = cy + Math.sin(a) * r, W = L.length * 0.2; m.quad([x - W - 0.05, y - 0.25, 0.15], [x + W + 0.05, y - 0.25, 0.15], [x + W + 0.05, y + 0.25, 0.15], [x - W - 0.05, y + 0.25, 0.15], { ...BONE, id }); L.forEach((q, k) => { const u = x - W + (k + 0.5) * 0.4; if (q) for (const e of [-0.78, 0.78]) bar(u, y, e, 0.22, 0.05); else dot(u, y, 0.15); }); }
  // внизу — флаг: «сбор всех»
  bar(-3.4, -6, Math.PI / 2, 1.2, 0.07); m.poly([[-3.3, -4.9, 0.16], [-1.1, -5.3, 0.16], [-1.3, -6.3, 0.16], [-3.3, -6, 0.16]], { ...RED_S, id }); bar(1.2, -5.6, 0, 1.8, 0.06); bar(1.2, -6.4, 0, 1.3, 0.06);
}
function bricksForm(m, k, x0, x1, y0, y1, full, skip) { for (let r = 0; y0 + r * 1.27 < y1; r++) { const y = y0 + r * 1.27, off = (r % 2) * 1.85; for (let x = x0 - off; x < x1; x += 3.72) { const a = Math.max(x0, x), b = Math.min(x1, x + 3.5), i = Math.round(x * 10); if (b - a < 0.8 || (skip && skip(a, b, y))) continue; const clump = Math.sin(x * 0.19 + k * 2) + Math.sin(y * 0.23 + k) + 0.8 * Math.sin((x + y) * 0.11 + k * 5); if (clump + 1.6 * (hh(i, r, k) - 0.5) < full) continue; m.quad([a, y, 0.16], [b, y, 0.16], [b, y + 1.06, 0.16], [a, y + 1.06, 0.16], T(0.36 + 0.34 * hh(i, r + 5, k) ** 2)); } } }
export function closeBeacon(m) {
  const { B } = TW, { W, H, RISE, D } = GATE; into(m, () => { onAxis(m); const e = 3.6, inArch = (a, b, y) => { const x = a * b < 0 ? 0 : Math.min(Math.abs(a), Math.abs(b)); return y < H ? x < W + e : ((x / (W + e)) ** 2 + ((y - H) / (RISE + e)) ** 2) < 1; };
    for (const k of [0, 2]) side(m, k, () => bricksForm(m, 1 + k, -B + 4.6, B - 4.6, 42.4, 49.4, k ? 0 : -0.9, inArch));
    side(m, 1, () => bricksForm(m, 2, -B + 7.2, B - 7.2, 5, 49, 0.05, (p, q, y) => q > -6.6 && p < 6.6 && y > 15 && y < 33)); side(m, 3, () => bricksForm(m, 4, -B + 7.2, B - 7.2, 5, 49, 0.15));
    for (const s of [-1, 1]) { m.push().move(s * (W + 0.2), 0, 0).rotY(-s * Math.PI / 2); bricksForm(m, 6 + s, -B + D, B - D, 2, 48, 0.35, s > 0 ? (p, q, y) => p > -16 && y < 40 : (p, q, y) => (q < 0.6 && y < 40) || (q > 1.6 && p < 14 && y > 11.6 && y < 29)); m.pop(); }
    for (const s of [1, -1]) atLeaf(m, s, () => { const nail = T(0.82, { id: m.id() }); for (const y of LEAF) for (let i = 0; i < 6; i++) m.push().move(s * (1.4 + i * 2.35), y + 0.8, 0.95).rotX(Math.PI / 2).lathe([[0.42, 0], [0.26, 0.3], [0, 0.36]], 5, nail).pop(); m.tube(arcPts(10, u => [s * 12.6 + Math.sin(u * TAU) * 1.3, 16.6 - Math.cos(u * TAU) * 1.3, 1.1 + 0.2 * Math.cos(u * TAU)]), 0.24, 4, T(0.7)); });
    m.push().move(...SHEET).rotY(Math.PI / 2); tableForm(m); m.pop();
    m.pop(); }); return m;
}
export const CLOSE = { r: 190, build: closeBeacon };
