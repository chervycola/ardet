// ═══════════════════════════════════════
// ВХОДЫ СО ДВОРА · «Камчатка» (равнина 8, ar_139). Угольный люк кочегарки. Канон тыла: «С тыла угольный люк и лопата, черенок вытерт до блеска. Стену над люком закрашивают раз в год; к весне на ней снова
//   не хватает места. У люка, на тёплом, сидит кот». Котельная на улице Блохина в Ленинграде: оператором, сутки через трое, работал Виктор Цой; уголь сгружали во двор и спускали в подвал лопатой.
//   Что откуда. Две железные створки на откосе у стены: под ними топка, железо тёплое — кот и сидит на нём, а не рядом; ночью жар виден в щель между створками, а поднимется одна — видна и дверца. Над люком — закраска: валиком, докуда достала рука. Из-под её края торчат концы того,
//   что было под ней, — букв не прочесть; поверх свежей краски уже начали снова, рисунками. Лампа под жестяным колпаком — над люком, чтобы ночная смена не искала его ощупью.
//   Нажали: кот встаёт, потягивается и переходит на вторую створку — она такая же тёплая. Первая поднимается. На странника он не смотрит.
//   После огня: створка приоткрыта на кошачью ширину, и по саже к щели идут следы. Наверх они не возвращаются.
// Оси входа — waykit.js frame: +z — наружу, во двор, +x — вправо для стоящего лицом к люку; начало — перед передним брусом. До стены — OFF.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, NIGHT, BONE, TAU, roll, mix, smooth, cl, frame, feet, tray } from './waykit.js';
import { since, span, egg } from './way_yardkit.js';
import { POSE, blend, buildCat } from './way_cat.js';
import { hear, hit, sound } from './roadkit.js';
import { purr } from './oversound.js';
import { creakOf } from './soundgrain.js';
import { burnNow, burnAt } from './burn.js';

const OUT = [0.497, -0.868], F = frame(OUT), WALL = [17875, 2689];
export const KM = { ALONG: -22, OFF: 28, HW: 13.4, CHEEK: 3.2, WALLH: 14, FRONT: 4.4, N: 9, RUN: 2.9, RISE: 2.6, OPEN: 1.86, CATX: [-5.6, 7], CATZ: -18.5 };
const at0 = F.world(KM.ALONG, KM.OFF); export const AT = [WALL[0] + at0[0], WALL[1] + at0[1]].map(v => +v.toFixed(1));
const { HW, CHEEK, WALLH, FRONT, N, RUN, RISE } = KM, BACK = -KM.OFF, S0 = -2.6, S1 = BACK + 4.6, TILT = Math.atan2(WALLH - FRONT, S0 - S1), LL = Math.hypot(WALLH - FRONT, S0 - S1);
const slope = z => mix(FRONT, WALLH, (S0 - z) / (S0 - S1)), LAMP = [0.6, 47.5, BACK + 7.4], FIRE = [-7.6, -1.8, -7.8, -1.4];
const CEM = (t, more) => T(t, { emis: 0.05, ...more }), IRON = (t, more) => T(t, { emis: 0.07, ...more });
const quad = (m, P, o, s = 1) => m.poly(s > 0 ? P : P.slice().reverse(), o);

// створка: лист на раме, раскос, петли, кольцо. side −1 — левая, она и открывается; a — насколько поднята
function leaf(m, side, a) {
  m.push().move(side * HW, FRONT, S0).rotX(TILT).push().rotZ(-side * a); const w = HW - 0.18, X = (p, q) => (side < 0 ? [p, q] : [-q, -p]), id = m.id(), rib = IRON(0.52, { id: m.id() }), box = (p, q, y0, y1, z0, z1, o) => { const [x0, x1] = X(p, q); m.box(x0, y0, z0, x1, y1, z1, o); };
  box(0, w, 0, 0.55, -LL, 0, IRON(0.34, { id })); box(0.5, w - 0.4, 0.55, 1.05, -LL + 0.3, -LL + 1.7, rib); box(0.5, w - 0.4, 0.55, 1.05, -1.7, -0.3, rib); box(0.5, 1.9, 0.55, 1.05, -LL + 1.7, -1.7, rib); box(w - 1.8, w - 0.4, 0.55, 1.05, -LL + 1.7, -1.7, rib);
  { const [p, q] = X(1.9, w - 1.8), L = -LL + 1.7, h = 1.06, k = side < 0 ? 1 : -1; quad(m, [[side < 0 ? p : q, h, -1.7], [side < 0 ? p + 1.5 : q - 1.5, h, -1.7], [side < 0 ? q : p, h, L], [side < 0 ? q - 1.5 : p + 1.5, h, L]], { ...rib, id: rib.id }, k); }
  for (const z of [-4.2, -LL + 4.2]) { box(-1.2, 5.4, 1.05, 1.5, z - 0.7, z + 0.7, T(0.12)); }                                    // петли-накладки
  { const [p] = X(w - 1.1, w - 1.1), z = -LL * 0.5; m.tube(Array.from({ length: 9 }, (_, k) => { const u = k / 8 * TAU; return [p + Math.sin(u) * 0.95, 1.5, z + Math.cos(u) * 1.15]; }), 0.24, 4, { ...BONE, id: m.id() }); }                  // кольцо стёрто
  { const [x0, x1] = X(0.6, w - 0.5); m.quad([x1, -0.05, -LL + 0.4], [x0, -0.05, -LL + 0.4], [x0, -0.05, -0.4], [x1, -0.05, -0.4], IRON(0.2)); for (const z of [-LL * 0.3, -LL * 0.7]) m.box(x0, -0.9, z - 0.5, x1, -0.05, z + 0.5, IRON(0.4)); }          // изнанка: угольная пыль, два уголка
  m.pop(); m.pop();
}
function hatch(m, G) {
  // щёки, передний брус, полка у стены
  for (const s of [-1, 1]) { const a = s * HW, b = s * (HW + CHEEK), side = x => [[x, -6, S0 + 2.6], [x, FRONT + 0.8, S0 + 2.6], [x, FRONT + 0.8, S0], [x, WALLH + 0.8, S1], [x, WALLH + 0.8, BACK], [x, -6, BACK]], o = CEM(0.56), top = [[FRONT, S0 + 2.6], [FRONT, S0], [WALLH, S1], [WALLH, BACK]].map(([y, z]) => [y + 0.8, z]);
    quad(m, side(b), CEM(s > 0 ? 0.5 : 0.58), s); quad(m, side(a), CEM(0.3), -s); const id = m.id(); for (let k = 0; k < 3; k++) quad(m, [[a, ...top[k]], [b, ...top[k]], [b, ...top[k + 1]], [a, ...top[k + 1]]], CEM(0.7, { id: k === 1 ? id : undefined }), s); quad(m, [[a, -6, S0 + 2.6], [b, -6, S0 + 2.6], [b, FRONT + 0.8, S0 + 2.6], [a, FRONT + 0.8, S0 + 2.6]], o, s); }
  m.box(-HW, -6, S0, HW, FRONT - 0.2, S0 + 2.6, { ...CEM(0.6), skip: 'd' }); m.box(-HW, WALLH - 1.6, BACK, HW, WALLH - 0.1, S1, { ...CEM(0.66), skip: 'bd' }); m.box(-0.35, FRONT - 1.4, S0 - 0.4, 0.35, FRONT - 0.6, S0, IRON(0.4));
  { const id = m.id(), n = { ...NIGHT, id }; for (const [x, z, r] of [[-7.6, -1, 0.9], [-6.2, 0.2, 0.6], [-3, -1.6, 0.7], [4.6, -0.6, 0.5]]) m.push().move(x, FRONT - 0.2, z).lathe([[r, 0], [r * 0.8, r * 0.7], [0, r]], 5, n).pop(); }               // крошка на брусе
  // нутро: ступени вниз, под стену; кромки стёрты сапогами до железа
  for (let k = 1; k <= N; k++) { const y = 1.2 - k * RISE, z1 = S0 - (k - 1) * RUN, z0 = z1 - RUN, f = Math.max(0, 1 - k / 8); m.quad([-HW, y, z0], [-HW, y, z1], [HW, y, z1], [HW, y, z0], T(0.3 * f + 0.02)); m.quad([-HW, y, z1], [HW, y, z1], [HW, y + RISE, z1], [-HW, y + RISE, z1], T(0.1 * f + 0.01)); if (k < 7) { const w = (HW - 1) * (1 - 0.1 * k), id = m.id(); m.quad([-w, y + 0.05, z0 + 0.7 - 0.08 * k], [w * 0.94, y + 0.05, z0 + 0.7 - 0.08 * k], [w * 0.94, y + 0.05, z0], [-w, y + 0.05, z0], k < 5 ? { ...BONE, id } : T(0.9, { id, emis: 0.22 })); } }
  for (const s of [-1, 1]) quad(m, [[s * HW, -24, S0], [s * HW, FRONT - 0.3, S0], [s * HW, WALLH - 1.6, S1], [s * HW, WALLH - 1.6, BACK - 2], [s * HW, -24, BACK - 2]], T(0.07), s); m.quad([-HW, -24, BACK - 2], [HW, -24, BACK - 2], [HW, WALLH, BACK - 2], [-HW, WALLH, BACK - 2], NIGHT); m.quad([-HW, 1.2, S0 - 0.02], [HW, 1.2, S0 - 0.02], [HW, FRONT - 0.2, S0 - 0.02], [-HW, FRONT - 0.2, S0 - 0.02].slice(), T(0.12));
  // дверца топки — под стеной, над ходом вниз: чугун, рама, засов. Щели в ней горят в живой части
  { const [x0, x1, y0, y1] = FIRE, z = BACK - 1.9, id = m.id(); m.box(x0 - 0.9, y0 - 0.9, z, x1 + 0.9, y1 + 0.9, z + 0.35, { ...IRON(0.42, { id }), skip: 'b' }); m.box(x0, y0, z + 0.35, x1, y1, z + 0.75, { ...IRON(0.2), skip: 'b' }); for (const y of [y0 + 1, y1 - 1]) m.box(x0 - 1.3, y - 0.35, z + 0.4, x0 + 0.5, y + 0.35, z + 1, { ...IRON(0.5), skip: 'b' }); m.box(x1 - 0.9, (y0 + y1) / 2 - 0.3, z + 0.6, x1 + 1.3, (y0 + y1) / 2 + 0.3, z + 1.2, { ...BONE, id: m.id(), skip: 'b' }); }
  // отмостка: под стеной дома иначе щель
  { const id = [m.id(), m.id()], E = HW + CHEEK; [[-29, -E], [E, 28], [28, 40], [40, 52], [52, 62]].forEach(([a, b], k) => { const y = q => Math.max(3, G(q, BACK + 2) + 1.1); m.quad([a, y(a), BACK], [a, y(a) - 0.5, BACK + 4], [b, y(b) - 0.5, BACK + 4], [b, y(b), BACK], CEM(0.5, { id: id[k & 1] })); m.quad([a, -6, BACK + 4], [b, -6, BACK + 4], [b, y(b) - 0.5, BACK + 4], [a, y(a) - 0.5, BACK + 4], CEM(0.34, { id: id[k & 1] })); }); }
}
// ── стена над люком ── три закраски одна поверх другой, каждая — полосами валика; из-под верхней торчат концы прежнего
const COAT = [{ x0: -28.6, x1: 26, y0: 13, t: 0.3, w: 5.6, top: k => 37.6 + 1.8 * roll(k, 3), low: k => 1.2 * roll(k, 5) }, { x0: -26, x1: 30, y0: 14, t: 0.56, w: 5.2, top: k => 44.2 + 1.5 * roll(k, 13), low: k => 1.6 * roll(k, 15) }, { x0: -22.4, x1: 21.6, y0: 13.4, t: 0.9, w: 4.9, top: k => 40.6 + 1.5 * roll(k, 23) - 1.2 * smooth(Math.abs(k - 4) / 5), low: k => 0.8 * roll(k, 25) }];
// мазок по стене: ломаная [[x, y], …], w — полуширина, n — насколько над стеной
const stroke = (m, P, w, n, ink) => { for (let k = 0; k + 1 < P.length; k++) { const [a, b] = [P[k], P[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / l * w * 0.7, ey = (b[1] - a[1]) / l * w * 0.7, nx = -ey / 0.7, ny = ex / 0.7, z = BACK + n; m.quad([a[0] - ex + nx, a[1] - ey + ny, z], [a[0] - ex - nx, a[1] - ey - ny, z], [b[0] + ex - nx, b[1] + ey - ny, z], [b[0] + ex + nx, b[1] + ey + ny, z], ink); } };
const arcOf = (x, y, rx, ry, a, b, n = 6) => Array.from({ length: n + 1 }, (_, k) => { const u = mix(a, b, k / n); return [x + Math.sin(u) * rx, y + Math.cos(u) * ry]; });
function wall(m) {
  COAT.forEach((c, i) => { const id = m.id(), z = BACK + 0.16 + i * 0.16, n = Math.round((c.x1 - c.x0) / c.w), w = (c.x1 - c.x0) / n; for (let k = 0; k < n; k++) { const x = c.x0 + k * w, y1 = c.top(k), y0 = c.y0 + c.low(k); m.quad([x, y0, z], [x + w + 0.02, y0, z], [x + w + 0.02, y1 - 0.5 * roll(k, i), z], [x, y1, z], T(c.t, { emis: 0.03 + 0.06 * i, id })); } });
  // что торчит из-под последней закраски: верхушки и хвосты — слова под ней уже не прочесть
  const old = { ...NIGHT, id: m.id() }, U = 0.4; for (const P of [[[-20.8, 34], [-20.4, 42.6]], arcOf(-16, 36, 2.3, 6, -1.7, 1.5), [[-11.6, 34], [-11.2, 42]], [[-11.2, 41.8], [-7.6, 42.2]], [[-7.8, 42.2], [-7.4, 34]], [[-4.8, 34], [-2.6, 42.8], [-0.2, 34]], arcOf(3.6, 36.4, 2.4, 6.2, -1.5, 2), [[8.6, 34], [8.8, 42.4]], [[12.6, 42.6], [9.2, 38]], [[15.4, 34], [15.2, 41.8]], [[15.2, 41.6], [18.8, 41.2]]]) stroke(m, P, 0.62, U, old);
  for (const P of [[[19, 28.4], [24.2, 29.2]], arcOf(20.8, 22, 3.2, 3.4, 0.2, 2.9), [[19, 33.4], [25.4, 34.4]], [[-19, 21], [-24.4, 19.6]], arcOf(-21, 29.4, 3.4, 3, -0.2, -2.8)]) stroke(m, P, 0.62, U, old);
  // и по свежему — уже снова: солнце с лучами; сколько смен отстояли
  const ink = { ...NIGHT, id: m.id() }, N0 = 0.56, S = [12.6, 28.4]; stroke(m, arcOf(S[0], S[1], 1.9, 1.8, 0.1, TAU + 0.25, 10), 0.27, N0, ink); for (let k = 0; k < 9; k++) { const u = k / 9 * TAU + 0.2, r = 4 + 0.9 * roll(k, 61); stroke(m, [[S[0] + Math.sin(u) * 2.8, S[1] + Math.cos(u) * 2.7], [S[0] + Math.sin(u) * r, S[1] + Math.cos(u) * r]], 0.24, N0, ink); }
  for (let k = 0; k < 4; k++) stroke(m, [[-19.4 + k * 1.15, 20.4 + 0.5 * roll(k, 41)], [-19.1 + k * 1.15, 23.4 + 0.5 * roll(k, 43)]], 0.22, N0, ink); stroke(m, [[-20.2, 21], [-14.8, 23]], 0.22, N0, ink);
  { const id = m.id(); for (const [x, l] of [[-9.6, 2.2], [-1.2, 1.4], [15.6, 2.8], [18.6, 1.6]]) m.quad([x, 13.4 - l * 0.4, BACK + 0.5], [x + 0.5, 13.4 - l * 0.4, BACK + 0.5], [x + 0.5, 15, BACK + 0.5], [x, 15, BACK + 0.5], T(0.9, { emis: 0.15, id })); }
}
// лампа: кронштейн из водопроводной трубы, жестяной колпак
function lamp(m) { const [x, y, z] = LAMP; m.tube([[x, y - 3, BACK], [x, y + 1.6, BACK + 0.8], [x, y + 3.4, BACK + 3], [x, y + 3.2, z - 0.4], [x, y + 1.6, z]], 0.36, 5, T(0.2)); m.push().move(x, y, z).lathe([[4.2, -1.2], [3.8, -0.6], [1.4, 0.9], [0.8, 2]], 12, { smooth: true, ...T(0.3) }).lathe([[1.4, 0.7], [4.1, -1.15]], 12, { smooth: true, ...T(0.9, { emis: 0.1 }) }).pop(); }
// лопата: совок в угле, черенок — к стене; посередине, где руки, вытерт до блеска
function shovel(m, G) {
  const a = [24.4, G(24.4, -15) + 2.2, -15.4], b = [21.6, 27.4, BACK + 1.2], P = u => a.map((v, i) => mix(v, b[i], u)); m.tube([P(0.12), P(0.42)], 0.5, 6, T(0.4)); m.tube([P(0.4), P(0.86)], 0.54, 6, { ...BONE, id: m.id() }); m.tube([P(0.84), P(1)], 0.5, 6, { ...T(0.4), cap: true });
  const d = b.map((v, i) => v - a[i]); m.push().move(...a).rotY(Math.atan2(d[0], d[2])).rotX(Math.atan2(Math.hypot(d[0], d[2]), d[1])); const id = m.id(), o = IRON(0.3, { id }), R = [[-2.6, 2.6, 0.5, 2.6], [-3.1, 3.1, 0.9, 0.4], [-3, 3, 0.7, -2.6], [-2, 2, 0.1, -4.2]];
  m.loft(R.map(([x0, x1, h, y]) => [[x0, y, h + 0.9], [x0 * 0.7, y, 0.1], [0, y, -0.2], [x1 * 0.7, y, 0.1], [x1, y, h + 0.9]]), { ...o, open: true }); m.tube([[0, 2.2, 0], [0, 4.4, 0]], 0.62, 5, o); m.pop();
}
// уголь: куча и то, что не донесли
function lump(m, x, y, z, r, s, o) { const n = 5, ring = (k, q) => Array.from({ length: n }, (_, i) => { const a = (i + q) / n * TAU + s, e = r * k * (0.7 + 0.5 * roll(s, i + k * 9)); return [x + Math.sin(a) * e, 0, z + Math.cos(a) * e]; }), A = ring(1, 0).map(p => [p[0], y, p[2]]), B = ring(0.62, 0.5).map(p => [p[0], y + r * (0.7 + 0.3 * roll(s, 7)), p[2]]), id = [m.id(), m.id()]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(A[i], A[j], B[j], B[i], { ...o, id: id[i & 1] }); } m.poly(B, i0(s) ? { ...BONE, id: id[0] } : { ...o, id: id[0] }); }
const i0 = s => roll(s, 77) < 0.34;
function coal(m, G) {
  const cx = 40, cz = -12, R = 14.5, H = 9.6, top = (x, z) => { const q = Math.hypot((x - cx) / R, (z - cz) / (R * 0.86)); return G(x, z) + H * Math.pow(Math.max(0, 1 - q), 0.82) - 0.4; }, id = m.id(), n = 14, J = [1.04, 0.8, 0.52, 0.24, 0]; for (let j = 0; j + 1 < J.length; j++) for (let k = 0; k < n; k++) { const p = (q, i) => { const a = i / n * TAU, x = cx + Math.sin(a) * R * q * (0.94 + 0.12 * roll(i % n, 3)), z = cz + Math.cos(a) * R * 0.86 * q * (0.94 + 0.12 * roll(i % n, 3)); return [x, top(x, z), z]; }; const P = [p(J[j], k), p(J[j], k + 1), p(J[j + 1], k + 1)]; if (J[j + 1] > 0) P.push(p(J[j + 1], k)); m.poly(P, { ...NIGHT, id }); }
  for (let k = 0; k < 30; k++) { const a = k * 2.399, q = Math.sqrt((k + 0.6) / 30) * 1.02, x = cx + Math.sin(a) * R * q, z = cz + Math.cos(a) * R * 0.86 * q; lump(m, x, top(x, z) - 0.3, z, 1.1 + 0.9 * roll(k, 51), k + 1, NIGHT); }
  for (const [x, z, r] of [[22.6, -5.4, 0.9], [19.6, -1.8, 0.7], [24.4, 2.2, 0.8], [15, 3.4, 0.6], [9.2, 2.6, 0.7], [27, -1.2, 0.6]]) lump(m, x, G(x, z) - 0.1, z, r, x * 3, NIGHT);
}
// следы по саже: от двора через брус, наискось по створке — к щели. Подушечка и четыре пальца
const PAWS = [[24, 13.5], [20.6, 10.2], [17.8, 6.6], [14.2, 3.6], [11.4, -0.8], [9.4, -5.2], [7, -9.4], [5, -13.2], [2.6, -16.6], [0.9, -20]];
function prints(m, G) { const id = m.id(), o = { tone: 1, code: C.GROUND, emis: 0.55, id }; PAWS.forEach(([x, z], k) => { const q = PAWS[Math.min(PAWS.length - 1, k + 1)], p = PAWS[Math.max(0, k - 1)], a = Math.atan2(q[0] - p[0], q[1] - p[1]), s = k & 1 ? 0.75 : -0.75, on = z < S0 && Math.abs(x) < HW, y = (X, Z) => (on ? slope(Z) + 0.62 : z < 0 && Math.abs(x) < HW ? FRONT - 0.1 : G(X, Z) + 0.16), at = (u, v) => { const X = x + (u + s) * Math.cos(a) + v * Math.sin(a), Z = z - (u + s) * Math.sin(a) + v * Math.cos(a); return [X, y(X, Z), Z]; }, dab = (u, v, r, n) => m.poly(Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return at(u + Math.sin(t) * r, v + Math.cos(t) * r); }), o); dab(0, 0, 0.62, 6); for (const [u, v] of [[-0.78, 0.55], [-0.3, 1.05], [0.3, 1.05], [0.78, 0.55]]) dab(u, v, 0.25, 4); }); }

// ── сборка ──
const inYard = (m, g, fn) => { F.into(m); fn(m, (x, z) => g(...F.world(x, z))); m.pop(); return m; };
const AJAR = 0.2;
function build(m, g, o = {}) { return inYard(m, g, (q, G) => { hatch(q, G); wall(q); lamp(q); shovel(q, G); coal(q, G); leaf(q, 1, 0); tray(q, [[-12.2, 62, BACK + 1], [-12.2, WALLH + 1.4, BACK + 1], [-11.2, WALLH + 0.9, S1 - 0.6], [-11.2, WALLH - 3, S1 + 0.4], [-11.2, -6, S1 + 0.4], [-11.2, -22, S1 + 0.4]], { up: [0, 0.6, 0.8], w: 1.7 }); if (o.hot || !o.live) leaf(q, -1, AJAR); if (o.hot && burnNow() > burnAt(...AT) + 40) prints(q, G); }); }   // следы — по саже: кот пришёл, когда прогорело

// ── ответ ── кот: встал 0,15–0,5 с, потянулся до 1,15, перешёл к 2,05, сел к 2,5; створка пошла, когда он сошёл с неё
export function catAt(t, tk = 0) {                                                          // поза, где стоит по x, фаза шага
  const [x0, x1] = KM.CATX; if (t < 0.12) return { P: POSE.sit, x: x0, step: null }; if (t >= 2.5) return { P: POSE.sit, x: x1, step: null };
  if (t < 0.5) return { P: blend(POSE.sit, POSE.stand, span(t, 0.12, 0.5)), x: x0, step: null }; if (t < 1.2) return { P: blend(POSE.stand, POSE.bow, span(t, 0.5, 0.8) * (1 - span(t, 0.98, 1.2))), x: x0, step: null };
  if (t < 2.05) { const k = (t - 1.2) / 0.85; return { P: POSE.stand, x: mix(x0, x1, smooth(k) * 0.35 + k * 0.65), step: k * 3.1, gait: span(t, 1.2, 1.36) * (1 - span(t, 1.88, 2.05)) }; } return { P: blend(POSE.stand, POSE.sit, span(t, 2.05, 2.5)), x: x1, step: null };
}
export const lidAt = t => (t < 0 ? 0 : KM.OPEN * span(t, 1.85, 2.95) + (t > 2.95 ? 0.05 * Math.sin((t - 2.95) * 9) * Math.exp(-(t - 2.95) * 3) : 0));
const BREATH = 3.5;                                                                         // дышит и мурчит, как тот, в шкафу (napbox.js)
const lit = p => (p > 0.44 && p < 0.97 ? smooth((p - 0.44) / 0.05) * smooth((0.97 - p) / 0.03) : 0);
// часы ответа: дело помнит сам люк (E.deed — по его имени), кот — отдельной строкой: он живой, и печатать его должна прежняя рука, а не рисовка кольца (main.js BREATHES)
const clock = { t: -1 };
function liveLid(m, tk, E, g, mem) {
  const t = clock.t = since(E), s = tk / 60, on = lit(E.phase ?? 0.3); F.into(m); leaf(m, -1, lidAt(t));
  // жар топки в щели между створками: пока закрыто, ночью
  if (on > 0.3 && t < 1.9) m.push().move(0, FRONT, S0).rotX(TILT).quad([-0.15, 0.3, -2], [0.15, 0.3, -2], [0.15, 0.3, -LL + 1], [-0.15, 0.3, -LL + 1], { tone: 1, code: C.CANDLE, emis: 2, id: m.id() }).pop();
  { const [x0, x1, y0, y1] = FIRE, o = { tone: 1, code: C.CANDLE, emis: 2, id: m.id() }; for (let k = 0; k < 3; k++) { const y = mix(y0 + 1.4, y1 - 1.4, k / 2), w = 0.3 + 0.07 * Math.sin(s * 5.3 + k * 2) + 0.05 * Math.sin(s * 8.7 + k); m.quad([x0 + 1, y - w, BACK - 1.1], [x1 - 1.3, y - w, BACK - 1.1], [x1 - 1.3, y + w, BACK - 1.1], [x0 + 1, y + w, BACK - 1.1], o); } }   // топка
  if (on > 0.3) egg(m, LAMP[0], LAMP[1] - 0.8, LAMP[2], 0.95, 1.25, 0.95, { tone: 1, code: C.CANDLE, emis: 2, id: m.id() }, 8);
  m.pop(); if (!mem) return; if (t < 0) { mem.n = 0; return; } const n = t < 1.85 ? 1 : t < 2.95 ? 2 : 3, say = (mem.n ?? n) < n && t < 4.5 ? n : 0; mem.n = n; if (!say) return; const [px, pz] = F.world(-HW, -12);
  if (say === 2) sound(E, 'люк-створка', creakOf('hinge', [11, 24, 9], 0.95), px, pz, { R: 280, lv: 0.055, rate: 0.72 }); if (say === 3) hit(E, 'iron', px, pz, { R: 320, lv: 0.06, rate: 0.62, soft: 2 });
}
function liveCat(m, tk, E, g, mem) {
  const t = Math.max(clock.t, since(E)), s = tk / 60, q = catAt(t), z = KM.CATZ, rest = q.step === null && (t < 0 || t > 2.6); F.into(m);
  m.push().move(q.x, slope(z) + 0.62, z).rotY(Math.PI / 2); buildCat(m, q.P, { step: q.step, gait: q.gait, lift: x => x * Math.tan(TILT), ear: Math.floor(s * 10) % 97 < 3 ? 1 : 0, tip: rest && s % 7 < 1.25 ? Math.max(0, Math.sin(s * 5)) : 0, br: Math.sin(s / BREATH * TAU) }); m.pop(); m.pop();
  if (!mem) return; const n = Math.floor(s / BREATH), [cx, cz] = F.world(q.x, z), h = rest && hear(E, cx, cz, 44); if (mem.breath !== n) { if (mem.breath !== undefined && h) purr(0.8 * h.lv, h.pan); mem.breath = n; }
}
const line = (x0, z0, x1, z1, r, n) => Array.from({ length: n }, (_, k) => [mix(x0, x1, k / (n - 1)), mix(z0, z1, k / (n - 1)), r]);
const FEET = feet(F, [...line(-HW - 1, -3, HW + 1, -3, 5.6, 6), ...line(-HW - 1.6, -8, -HW - 1.6, BACK + 4, 5.6, 4), ...line(HW + 1.6, -8, HW + 1.6, BACK + 4, 5.6, 4), ...line(-8, -12, 8, -12, 7, 3), ...line(-8, -21, 8, -21, 7, 3), [24.4, -17, 5], [24, -24, 5], [40, -12, 13.5], [30.6, -14, 6], [31, -22, 6], [48, -20, 7]]);
const lampAt = F.world(LAMP[0], LAMP[2] + 2), P = (x, z) => F.world(x, z);
export const WAY = {
  rows: [['way_kamch', AT, { stone: true }, build, 1, [0, 0], FEET, [-68, 44, -52, 50], { live: liveLid, lives: [], view: [120, 4], holes: [['p', P(-HW, S0), P(HW, S0), P(HW, BACK - 3), P(-HW, BACK - 3)]], lamps: [{ x: lampAt[0], y: LAMP[1] - 3, z: lampAt[1], r: 66, k: 0.56, breath: 0, flicker: 0.05, ph: 0.3, dot: false, at: k => ({ x: lampAt[0], y: LAMP[1] - 3, z: lampAt[1], k: 0.56 * k }), stop: (p, hot) => (hot ? 0 : lit(p)) }] }],
    ['way_kamch_cat', AT, { of: 'way_kamch' }, m => m, 1, [0, 0], [], null, { live: liveCat, lives: [], flees: true }]],
  door: { station: 'ar_139', thing: 'way_kamch', at: AT, out: OUT.map(v => +(v / Math.hypot(...OUT)).toFixed(5)), steps: 9, how: 'hatch' } };
export const bench = (m, g, o) => { m.move(0, o.up || 0, 0).rotY(-Math.atan2(OUT[0], OUT[1])); m.push().rotY(Math.atan2(OUT[0], OUT[1])); m.quad([-90, -2, BACK], [90, -2, BACK], [90, 90, BACK], [-90, 90, BACK], T(0.2)); m.pop(); build(m, g, { live: true, ...o }); if (!o.hot) { const E = { deed: o.deed ?? Infinity, phase: o.phase ?? 0.3 }; liveLid(m, o.tk || 0, E); liveCat(m, o.tk || 0, E); } return m; };
