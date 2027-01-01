// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 1 · Обнесено стеной (юг, VI–V века до н. э.). Путь «Рай», станция 1. Общее — roadkit.js
//   На деле: авестийское pairi.daēza — «обнесённое стеной», и только: ограда. Встречается оно в Авесте дважды, и сад там ни при чём: Видевдат 3.18 велит обнести стеной того, кто нёс мертвеца один, и держать
//   его там на грубой еде и в ветхой одежде до старости (перевод Дармстетера, SBE 4; «место затвора» — Encyclopaedia Iranica, PARADISE). У Ксенофонта «парадиз» — царский парк за оградой, полный зверей, на
//   которых охотятся (Анабасис I, 2, 7). В Пасаргадах при Кире — сад с каменными желобами в двадцать пять сантиметров и бассейнами через каждые тринадцать-четырнадцать метров; делят они его надвое
//   (Met, «Ideas of Empire»); «роща всяких деревьев, вода и высокая трава» (Арриан VI, 29). Раем это слово сделали переводчики Библии.
//   Здесь: круглая стена из сырца, шестнадцать зубцов — тот же знак, что кружок рая на складне (path_map.js townSign), только в свой рост. За ней вода и птицы. Кругом стены — тропа: ворота искали все.
//   Ворот нет. С той стороны, куда с дороги не видно, над стеной торчит лестница: она стоит изнутри. Под ней край стены стёрт, а на земле лежит порог, стоптанный посередине, — под глухой стеной.
//   Удод сидит на лестнице и подаёт голос: на голос и обходят. Подошёл — улетел внутрь: ему стена не стена.
//   Сгорело кольцо — деревьев нет и лестницы нет, а стена стоит; рухнул один простенок — тот, стёртый. Теперь над порогом есть проём, и войти можно. Внутри пепел и вода.
//   Наше: круг, зубцы, лестница, порог, удод и четыре желоба крестом: в Пасаргадах нашли деление надвое, а сад на четыре части — догадка по месту трона. Зубцы ступенями — персепольские.
// Оси: +x — восток, +z — юг; ноль — середина сада. Угол — от востока к югу. Чистый модуль (test/way3_walled.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { AIR } from './skyair.js';
import { burnAt, burnNow } from './burn.js';
import { cl, mix, smooth, roll, hear } from './roadkit.js';
import { track, ruts } from './road_s_track.js';
import { ctx, ready } from './undersound.js';
import { play } from './oversound.js';
import { mould } from './postsound.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };

// меры: R — край стены поверху, TH — толщина, H — верх стены, BASE — низ (в земле), BAT — насколько она шире внизу; N — зубцов; LAD — где лестница; REC — глубина простенка, TOP — его верх, PIL — полуширина пилястры
export const WL = { AT: [12848, 13056], R: 70, TH: 7.4, H: 42, BASE: -20, BAT: 3.4, N: 16, LAD: 0.16, REC: 1.6, TOP: 35.5, PIL: 4.4, STEP: [74.8, 85, 10, 3.2] };
const W = TAU / WL.N, HP = WL.PIL / WL.R, PIL = 236, REC = 237, SIDE = 238, CREST = 239, INNER = 240;               // номера граней общие у стены и у простенка, что рухнет: шва между ними не видно
const P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r], rad = y => WL.R + WL.BAT * cl((WL.H - y) / (WL.H - WL.BASE)), bay = k => WL.LAD + k * W;
// край стены у лестницы стёрт животами: провал на две ладони
export const sill = a => { const d = Math.atan2(Math.sin(a - WL.LAD), Math.cos(a - WL.LAD)) * WL.R; return WL.H - 2.5 * Math.exp(-((d / 3.3) ** 2)); };
// оси «лицом наружу» на угле a: x — вдоль стены, z — от середины сада; земля — в них же
const facing = (m, a, f) => { m.push().rotY(Math.PI / 2 - a); f(m); m.pop(); }, there = (a, x, z) => [x * Math.sin(a) + z * Math.cos(a), -x * Math.cos(a) + z * Math.sin(a)], local = (g, a) => (x, z) => g(...there(a, x, z));

// ── СТЕНА ── лицо по дуге от a0 до a1 (одним номером, гладко); inward — изнанка
function skin(m, a0, a1, ys, rOf, o, n, inward) { m.loft(ys.map(y => Array.from({ length: n + 1 }, (_, i) => { const a = inward ? mix(a0, a1, i / n) : mix(a1, a0, i / n), Y = typeof y === 'function' ? y(a) : y; return P(rOf(Y), a, Y); })), { ...o, open: true }); }
const cheek = (m, a, r0, r1, y0, y1, plus, o) => { const Q = [P(r0(y0), a, y0), P(r1(y0), a, y0), P(r1(y1), a, y1), P(r0(y1), a, y1)]; m.poly(plus ? Q : Q.reverse(), o); };
const inR = y => WL.R - WL.TH - 1.2 * cl((WL.H - y) / 50);
function sector(m, k) {
  const c = bay(k), a0 = c - W / 2, a1 = c + W / 2, rec = y => rad(y) - WL.REC, tone = 0.6 + 0.1 * (roll(k, 3) - 0.5), top = k ? [WL.TOP, WL.H] : [WL.TOP, sill], n = k ? 6 : 14;
  skin(m, a0 + HP, a1 - HP, [WL.BASE, 6, 20, WL.TOP], rec, { ...T(tone), id: REC }, 5); for (const [p, q] of [[a0, a0 + HP], [a1 - HP, a1]]) skin(m, p, q, [WL.BASE, 6, 20, WL.TOP], rad, { ...T(0.66), id: PIL }, 2);
  for (const [y0, y1] of [[WL.BASE, 6], [6, 20], [20, WL.TOP]]) { cheek(m, a0 + HP, rec, rad, y0, y1, true, T(0.5, { id: SIDE })); cheek(m, a1 - HP, rec, rad, y0, y1, false, T(0.5, { id: SIDE })); }
  skin(m, a0, a1, top, rad, { ...T(0.66), id: PIL }, n);
  for (let i = 0; i < 5; i++) { const p = mix(a0 + HP, a1 - HP, i / 5), q = mix(a0 + HP, a1 - HP, (i + 1) / 5), y = WL.TOP; m.quad(P(rec(y), p, y), P(rad(y), p, y), P(rad(y), q, y), P(rec(y), q, y), T(0.24, { id: SIDE })); }
  // верх и изнанка
  for (let i = 0; i < n; i++) { const p = mix(a0, a1, i / n), q = mix(a0, a1, (i + 1) / n), Y = k ? () => WL.H : sill, worn = k ? 0 : Math.exp(-(((mix(p, q, 0.5) - WL.LAD) * WL.R / 3.6) ** 2)); m.quad(P(inR(Y(q)), q, Y(q)), P(rad(Y(q)), q, Y(q)), P(rad(Y(p)), p, Y(p)), P(inR(Y(p)), p, Y(p)), T(mix(0.76, 1, worn), { id: CREST, emis: 0.12 * worn })); }
  skin(m, a0, a1, k ? [WL.BASE, 14, WL.H] : [WL.BASE, 14, sill], inR, { ...T(0.5), id: INNER }, k ? 5 : n, true);
}
// зубец ступенями, посередине ложная бойница; broke — сколько ступеней осталось
function merlon(m, a, i, broke = 3) {
  facing(m, a, () => { m.move(0, WL.H, WL.R - 2); const F = m.id(), S = m.id(), U = m.id(), d = 1.9; let w0 = 0; for (let j = 0; j < broke; j++) { const [w, y0, y1] = [[7.6, -0.2, 4.6], [5.1, 4.6, 8.8], [2.6, 8.8, 12.8]][j], o = T(0.68 + 0.08 * (roll(i, 1) - 0.5)), e = 0.25 * (roll(i, j + 5) - 0.5);
      m.quad([-w, y0, d], [w, y0, d], [w, y1 + e, d], [-w, y1 + e, d], { ...o, id: F }); m.quad([w, y0, -d], [-w, y0, -d], [-w, y1 + e, -d], [w, y1 + e, -d], { ...o, tone: 0.5, id: F }); for (const s of [-1, 1]) { const Q = [[s * w, y0, d], [s * w, y0, -d], [s * w, y1 + e, -d], [s * w, y1 + e, d]]; m.poly(s > 0 ? Q : Q.reverse(), T(0.46, { id: S })); }
      const nx = j + 1 < broke ? [5.1, 2.6][j] : 0; for (const [x0, x1] of nx ? [[-w, -nx], [nx, w]] : [[-w, w]]) m.quad([x0, y1 + e, d], [x1, y1 + e, d], [x1, y1 + e, -d], [x0, y1 + e, -d], T(0.86, { id: U })); w0 = w; }
    if (broke < 3) { const y = [4.6, 8.8][broke - 1]; m.poly([[-w0 * 0.7, y, d * 0.8], [w0 * 0.2, y, d * 0.9], [w0 * 0.1, y + 1.7, 0], [-w0 * 0.5, y + 1.1, 0]], T(0.6)); m.poly([[w0 * 0.2, y, -d * 0.8], [-w0 * 0.7, y, -d * 0.8], [-w0 * 0.5, y + 1.1, 0], [w0 * 0.1, y + 1.7, 0]], T(0.5)); }
    const h1 = broke > 1 ? 6.8 : 3.8; for (const s of [1, -1]) { const z = s * (d + 0.06), Q = [[-0.7, 1.2, z], [0.7, 1.2, z], [0.7, h1 - 1, z], [0, h1 + 0.2, z], [-0.7, h1 - 1, z]]; m.poly(s > 0 ? Q : Q.reverse(), { ...NIGHT, id: F }); } });
}
// точка на лице простенка и отбитая обмазка: сырец рядами. L — рваный край [вдоль, вверх] в единицах от (a, y)
const onBay = (a, u, y, d = 0.1) => P(rad(y) - WL.REC + d, a - u / WL.R, y);
function bald(m, a, y, L, worn = null) {
  const at = v => { const X = []; for (let i = 0; i < L.length; i++) { const [x0, y0] = L[i], [x1, y1] = L[(i + 1) % L.length]; if ((y0 <= v) !== (y1 <= v)) X.push(x0 + (x1 - x0) * (v - y0) / (y1 - y0)); } return X.sort((p, q) => p - q); }, lo = Math.min(...L.map(q => q[1])), hi = Math.max(...L.map(q => q[1])), H = 2.1, B = 3.7, id = [m.id(), m.id(), m.id()];
  for (let v = lo, j = 0; v < hi - 0.4; v += H, j++) { const X = at(v + H / 2); if (X.length < 2) continue; for (let i = Math.floor(X[0] / B) - 1; i * B < X[X.length - 1]; i++) { const u0 = Math.max(X[0], (i + (j % 2) / 2) * B), u1 = Math.min(X[X.length - 1], (i + 1 + (j % 2) / 2) * B); if (u1 - u0 < 0.7) continue; const k = worn ? worn((u0 + u1) / 2, v) : 0; m.quad(onBay(a, u0, y + v), onBay(a, u1, y + v), onBay(a, u1, y + v + H), onBay(a, u0, y + v + H), T(mix(0.44 + 0.2 * roll(i + 7, j + 3), 0.9, k), { id: id[(i + 9 + j * 2) % 3], emis: 0.06 * k })); } }
}
const BALD = [[2, 3, 14, [[-5, 0], [1, -2], [5, 3], [3, 7], [-3, 9]]], [4, -3, 24, [[-3, 0], [4, -1], [6, 5], [0, 9], [-4, 4]]], [6, 4, 9, [[-4, 0], [2, -1], [4, 6], [3, 12], [-1, 9]]], [7, -4, 25, [[-3, 0], [3, 1], [2, 7], [-2, 8]]], [9, 2, 20, [[-6, 0], [2, -2], [5, 3], [4, 11], [-2, 8], [-5, 5]]], [11, -3, 12, [[-3, 0], [3, 0], [6, 5], [2, 8], [-3, 5]]], [12, 5, 26, [[-3, 0], [2, 1], [1, 6], [-4, 7]]], [14, 0, 17, [[-6, 0], [1, 1], [6, -1], [5, 6], [-1, 9], [-4, 6]]]];
// потёки: дождь точит сырец между зубцами
function streaks(m, k, more = 0) { const c = bay(k), id = m.id(); for (let i = 0; i < 2 + more + Math.floor(3 * roll(k, 31)); i++) { const u = 11 * (roll(i, k + 32) - 0.5), l = 5 + (more ? 16 : 11) * roll(i, k + 33) ** 1.5, w = 0.2 + 0.24 * roll(i, k + 34), F = (x, y) => P(rad(y) + 0.08, c - x / WL.R, y), y0 = k ? WL.H : sill(c - u / WL.R), y1 = Math.max(WL.TOP + 0.4, y0 - l); m.quad(F(u - w * 0.5, y1), F(u + w * 0.5, y1), F(u + w, y0 - 0.1), F(u - w, y0 - 0.1), { ...NIGHT, id }); } }
// камень в основании: крупный, нетёсаный, ложится по земле
function socle(m, g) {
  for (let a = 0, i = 0; a < TAU - 0.03; i++) { const R = WL.R + 4, w = 4.4 + 6 * roll(i, 21), da = Math.min(w / R, TAU - a), c = a + da / 2, off = Math.abs(Math.atan2(Math.sin(c - WL.LAD), Math.cos(c - WL.LAD))) * R; a += da; const L = local(g, c), y = L(0, R + 1), low = off < 11.5, h = (low ? 1.4 : 2.6) + 2.6 * roll(i, 22), hw = da * R / 2 - 0.12, r = rad(y) + 0.3, d = low ? 0.7 : 1.1 + 1.1 * roll(i, 23), k = 0.5 * roll(i, 24); facing(m, c, () => { m.taper(-hw, r - 3, hw, r + d, y - 3, -hw + 0.4 + k, r - 3, hw - 0.5, r + d - 0.7, y + h, { ...T(0.54 + 0.2 * roll(i, 25)), skip: 'db' }); }); }
}
// ── ПОРОГ ── лежит под глухой стеной и стоптан посередине; треснул
const dip = (x, z) => { const [r0, r1] = WL.STEP; return 2.1 * Math.exp(-((x / 4.8) ** 2) - (((z - (r0 + r1) / 2 + 0.6) / 4.2) ** 2)); };
export const stepTop = (x, z) => WL.STEP[3] - dip(x, z);
function threshold(m, g) {
  const [r0, r1, hw] = WL.STEP, L = local(g, WL.LAD), y0 = L(0, (r0 + r1) / 2), nx = 14, nz = 7, id = m.id(), X = i => mix(-hw, hw, i / nx), Z = j => mix(r0, r1, j / nz); facing(m, WL.LAD, () => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (X(i) + X(i + 1)) / 2, z = (Z(j) + Z(j + 1)) / 2, w = dip(x, z) / 2.1, Y = (a, b) => y0 + stepTop(X(a), Z(b)); m.quad([X(i), Y(i, j + 1), Z(j + 1)], [X(i + 1), Y(i + 1, j + 1), Z(j + 1)], [X(i + 1), Y(i + 1, j), Z(j)], [X(i), Y(i, j), Z(j)], T(mix(0.6, 1, w), { id, emis: 0.2 * w })); }
    const id2 = m.id(); for (let i = 0; i < nx; i++) m.quad([X(i), y0 - 4, r1], [X(i + 1), y0 - 4, r1], [X(i + 1), y0 + stepTop(X(i + 1), r1), r1], [X(i), y0 + stepTop(X(i), r1), r1], T(0.5, { id: id2 })); for (const s of [-1, 1]) { const Q = [[s * hw, y0 - 4, r1], [s * hw, y0 - 4, r0], [s * hw, y0 + stepTop(s * hw, r0), r0], [s * hw, y0 + stepTop(s * hw, r1), r1]]; m.poly(s > 0 ? Q : Q.reverse(), T(0.42)); }
    // стоптано — кругами, как режут ямку на меди
    for (const [r, a0, a1] of [[2.1, 0.5, 2.7], [3.4, 0.2, 2.3], [4.7, 0.7, 2.9], [3.0, 3.5, 5.2], [4.4, 3.9, 5.7]]) { const c = (r0 + r1) / 2 - 0.6, F = (a, q) => { const x = Math.cos(a) * r * q * 1.12 - 0.4, z = c + Math.sin(a) * r * q * 0.86; return [x, y0 + stepTop(x, z) + 0.05, z]; }; for (let k = 0; k < 9; k++) { const a = mix(a0, a1, k / 9), b = mix(a0, a1, (k + 1) / 9), w = 0.035 * Math.sin(Math.PI * (k + 0.5) / 9) + 0.008; m.quad(F(b, 1 - w), F(a, 1 - w), F(a, 1 + w), F(b, 1 + w), { ...NIGHT, id }); } }
    const K = [[2.6, r1], [2.0, r1 - 2], [3.3, r1 - 3.8], [2.6, r1 - 6.2], [3.8, r1 - 8], [3.3, r0]]; for (let k = 0; k + 1 < K.length; k++) { const [x, z] = K[k], [u, v] = K[k + 1], e = 0.05, w = 0.17; m.quad([x - w, y0 + stepTop(x, z) + e, z], [x + w, y0 + stepTop(x, z) + e, z], [u + w, y0 + stepTop(u, v) + e, v], [u - w, y0 + stepTop(u, v) + e, v], { ...NIGHT, id }); } });
}
// ── ТРОПА ── от дороги к стене, кругом неё и — от порога — прочь, на восток
const ROAD_AT = [-141, -66];
function paths(m, g) {
  const ring = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, r = WL.R + 13 + 2 * Math.sin(a * 3 + 1) + 1.3 * Math.sin(a * 5); return [Math.cos(a) * r, Math.sin(a) * r]; }), out = [[86, 14], [104, 18], [124, 15], [146, 23], [172, 21], [204, 31]], o = { off: 0, w: 2.3, tone: 0.56, up: 0.45, soft: 2.6 };                                                                                       // off 0: полоса одна — ногами, а не колёсами
  ruts(m, g, track([ROAD_AT, [-123, -46], [-107, -35], [-92, -20], [-83, -9]], 0.9, 6), { ...o, thin: k => cl(k / 9, 0.1, 1) }); ruts(m, g, track(ring, 0.9, 6), { ...o }); const Q = track(out, 0.9, 9); ruts(m, g, Q, { ...o, thin: k => cl((Q.length - k) / 90, 0.1, 1) });
}

// ── ВНУТРИ, КОГДА ОГОНЬ ПРОШЁЛ ── бассейн в середине, от него четыре желоба (крест — наш, не пасаргадский); обгорелые пни
export const POOL = { R: 9.2, Y: 1.5, IN: 6.9 };
function within(m, g) {
  const y0 = g(0, 0), n = 4, S = POOL.R * Math.SQRT1_2 * 1.2, q = POOL.IN * Math.SQRT1_2 * 1.2, st = T(0.72);
  // бассейн — квадратный, как в Пасаргадах
  for (let k = 0; k < n; k++) { m.push().rotY(k * Math.PI / 2); m.quad([-S, y0 - 6, S], [S, y0 - 6, S], [S, y0 + 2.6, S], [-S, y0 + 2.6, S], { ...st, tone: 0.5 }); m.quad([-S, y0 + 2.6, S], [S, y0 + 2.6, S], [q, y0 + 2.6, q], [-q, y0 + 2.6, q], { ...st, tone: 0.86 }); m.quad([q, y0 - 1, q], [-q, y0 - 1, q], [-q, y0 + 2.6, q], [q, y0 + 2.6, q], { ...st, tone: 0.4 }); m.pop(); }
  m.quad([-q, y0 + POOL.Y, q], [q, y0 + POOL.Y, q], [q, y0 + POOL.Y, -q], [-q, y0 + POOL.Y, -q], { tone: 0.5, code: C.WATER, emis: 0 });
  // желоба: кусками камня, по земле
  for (let k = 0; k < 4; k++) { const a = WL.LAD + Math.PI / 4 + k * Math.PI / 2, L = local(g, a); facing(m, a, () => { for (let z = POOL.R + 1.4, i = 0; z < WL.R - 13; z += 6.4, i++) { const y = Math.max(L(0, z), L(0, z + 6)) + 0.9, id = m.id(); for (const s of [-1, 1]) m.box(s * 2.7 - 0.9, y - 3, z, s * 2.7 + 0.9, y, z + 6.1, { ...T(0.62 + 0.16 * roll(i, k + 40)), id, skip: 'd' }); m.quad([-1.8, y - 0.55, z + 6.4], [1.8, y - 0.55, z + 6.4], [1.8, y - 0.55, z], [-1.8, y - 0.55, z], { tone: 0.4, code: C.WATER, emis: 0 }); } }); }
  for (const [x, z, r, h, l] of STUMPS) { const y = g(x, z), id = m.id(); m.sweep([[x, y - 2, z], [x + l * 0.3, y + h * 0.4, z + l * 0.2], [x + l, y + h, z - l * 0.3]], u => mix(r * 1.25, r * 0.6, u), 6, { ...T(0.08, { emis: 0.05 }), id, cap: 'b' }); if (h > 30) for (const [f, dx, dz, dh] of [[0.62, 9, 4, 13], [0.75, -8, 5, 11], [0.9, 4, -8, 9]]) m.tube([[x + l * f, y + h * f, z], [x + l * f + dx * 0.6, y + h * f + dh * 0.5, z + dz * 0.6], [x + l * f + dx, y + h * f + dh, z + dz]], u => mix(1.5, 0.3, u) * r / 3.6, 4, { ...T(0.08, { emis: 0.05 }), id }); }
  // рухнувшее: сырец грудой по обе стороны проёма
  for (let i = 0; i < 34; i++) { const s = roll(i, 61) < 0.6 ? -1 : 1, x = 12 * (roll(i, 62) * 2 - 1), z = WL.R - 2 + s * (3 + 11 * roll(i, 63) ** 1.6), [X, Z] = there(WL.LAD, x, z), w = 1.2 + 1.6 * roll(i, 64); if (z > WL.R + 4 && Math.abs(x) < 6) continue; m.push().move(X, g(X, Z) + 0.3, Z).rotY(roll(i, 65) * 3).rotZ(0.5 * (roll(i, 66) - 0.5)); m.box(-w, -1, -w * 0.6, w, 0.9 + roll(i, 67), w * 0.6, { ...T(0.4 + 0.2 * roll(i, 68)), id: m.id(), skip: 'd' }); m.pop(); }
}
// торец стены у проёма: кирпич зубьями. До пожара он внутри целого простенка
function torn(m, a, s) { for (let i = 0, y0 = -6; y0 < WL.H - 1; i++) { const y1 = Math.min(WL.H - 0.5, y0 + 1.9 + 2.6 * roll(i, s + 70)), l = Math.max(0.7, mix(6.4, 0.6, cl(y0 / WL.H)) + 3.6 * (roll(i, s + 71) - 0.5)) / WL.R, r0 = y => inR(y) + 0.5, r1 = y => rad(y) - WL.REC - 0.4, b = a - s * l, o = T(0.42 + 0.14 * roll(i, s + 75)); cheek(m, b, r0, r1, y0, y1, s < 0, o); const q = (y, up) => { const Q = [P(r0(y), b, y), P(r0(y), a, y), P(r1(y), a, y), P(r1(y), b, y)]; m.poly((s < 0) === up ? Q : Q.reverse(), T(up ? 0.6 : 0.26)); }; q(y1, true); q(y0, false); const f = (R, out) => { const Q = [P(R(y0), a, y0), P(R(y0), b, y0), P(R(y1), b, y1), P(R(y1), a, y1)]; m.poly((s > 0) === out ? Q : Q.reverse(), T(0.5)); }; f(r1, true); f(r0, false); y0 = y1; } }

export function buildWalled(m, g, o = {}) {
  for (let k = 1; k < WL.N; k++) { sector(m, k); if (k < WL.N - 1) merlon(m, bay(k) + W / 2, k, k === 5 ? 2 : k === 9 ? 1 : k === 12 ? 2 : 3); }
  for (const [k, u, y, L] of BALD) bald(m, bay(k), y, L.map(([x, v]) => [x + u, v])); for (let k = 1; k < WL.N; k++) streaks(m, k); torn(m, bay(0) + W / 2, 1); torn(m, bay(0) - W / 2, -1); socle(m, g); threshold(m, g); paths(m, g); if (o.hot) within(m, g); return m;
}
// простенок у лестницы: стёртый край, ободранная стена под ним. В огне он и рухнет
export function buildGap(m) {
  sector(m, 0); merlon(m, bay(0) + W / 2, 0, 3); merlon(m, bay(0) - W / 2, 15, 2);
  // спускались на руках, животом по стене, и прыгали: обмазки здесь нет до самого низа
  const worn = (u, v) => Math.exp(-(((u + 0.6) / 2.6) ** 2)) * smooth((v + 2) / 12); bald(m, bay(0), 15.5, [[-1.4, 0], [1.6, -1.6], [2.4, 3], [4.2, 5], [3.4, 9], [6.6, 14], [8.2, 19.9], [-7.4, 19.9], [-6.4, 16], [-3.2, 12], [-4.4, 7], [-2.2, 4]], worn); bald(m, bay(0), 4.5, [[-3.4, 0], [0.6, -1], [1.8, 3], [0.2, 7.4], [-2.6, 6]], () => 0.2); streaks(m, 0, 3); return m;
}

// ══ САД ══ сверху видно только макушки. Большое дерево посередине — платан, светлый: небо здесь чёрное и днём; кипарисы вокруг тёмные; пальма, у самого края — низкие плодовые
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
const DARK = T(0.3, { emis: 0.15 }), FRUIT = T(0.42, { emis: 0.13 }), BARK = T(0.9, { emis: 0.2 }), CHINAR = T(0.94, { emis: 0.28 });
const TREE = [-9, -25], FORK = [[-5, 62, 1.5], [4.5, 66, -2]];
// крона платана: не шар, а десяток шапок на своих сучьях — крупные вдвое больше мелких; между шапками небо, и сук в нём виден: кора у платана светлая. [x, y, z, радиус, от какой развилки сук]; ноль — ствол
export const CROWN = [[2, 108, -2, 15, 1], [-22, 99, 3, 13, 0], [24, 97, -5, 13.5, 1], [3, 97, -24, 12, 1], [-5, 93, 22, 11, 0], [-41, 86, -3, 9.5, 0], [43, 83, 3, 9.5, 1], [22, 85, 22, 8.5, 1], [-25, 86, -22, 9.5, 0], [28, 87, -26, 8.5, 1], [-50, 72, 6, 6, 0], [51, 69, -4, 6.2, 1], [7, 78, 36, 6.4, 0], [-29, 78, 22, 7, 0]].map(([x, y, z, r, f], i) => ({ x, y, z, r, f, v: i % 6 }));
const CYP = [[0.66, 50, 88, 8], [1.36, 53, 74, 6.8], [2.02, 49, 96, 8.4], [2.8, 53, 82, 7.4], [3.58, 49, 91, 8.2], [4.42, 53, 73, 6.6], [5.16, 49, 87, 7.8], [5.8, 54, 78, 7]].map(([a, r, h, w], i) => [Math.cos(a) * r, Math.sin(a) * r, h, w, i]);
const LOW = [[1.68, 46, 53, 12, 8], [2.5, 48, 55, 13, 8.5], [3.36, 46, 54, 12, 8], [4.08, 47, 52, 12, 7.5], [4.8, 45, 55, 13, 8.5], [5.48, 46, 53, 12, 8], [0.98, 48, 52, 11, 7.5]].map(([a, r, y, w, h], i) => [Math.cos(a) * r, y, Math.sin(a) * r, w, h, i]), PALM = [Math.cos(2.52) * 38, Math.sin(2.52) * 38, 92];
const STUMPS = [[TREE[0], TREE[1], 4.8, 60, 6], ...CYP.map(([x, z, h, , i]) => [x, z, 2.1, h * (0.34 + 0.3 * roll(i, 81)), 1.5 * (roll(i, 82) - 0.5)]), [PALM[0], PALM[1], 2.3, 55, -4]];
// ком листвы: по светлому — листья о трёх лопастях, остриём вниз и наружу: край рваный с любой стороны, как листву резали на меди; очерчен из них каждый третий (прочие — без лопастей: их видно только по краю), снизу ком в полутени.
// v — который из комьев, d — подробно ли, N — сколько листьев и L — какой лист; buds — плоды костью
const LEAF = [[0, 0], [-0.8, 0.34], [-0.3, 0.56], [0, 1.15], [0.3, 0.56], [0.8, 0.34]], BLADE = [[0, 0], [-0.55, 0.45], [0, 1.15], [0.55, 0.45]];
function clump(m, rx, ry, rz, v, ink, d, N, L, buds = 0) {
  const n = d ? 8 : 6, id = m.id(), ids = [m.id(), m.id()], low = { ...ink, tone: ink.tone * 0.66, emis: (ink.emis || 0) * 0.66, hatch: 'ring', slant: 0.5 }, R = (a, f, k = 1) => { const l = k * (1 + 0.13 * Math.sin(3 * a + v * 1.7 + f * 2)); return [Math.sin(a) * Math.sin(f) * rx * l, -Math.cos(f) * ry * k * (1 + 0.1 * Math.sin(2 * a + v)), Math.cos(a) * Math.sin(f) * rz * l]; };
  for (const [F, o] of [[d ? [0.02, 0.6, 1.14] : [0.02, 1.14], low], [d ? [1.14, 1.75, 2.4, 3.12] : [1.14, 2, 3.12], ink]]) m.loft(F.map(f => Array.from({ length: n }, (_, k) => R(k / n * TAU, f, 0.9))), { ...o, id });
  for (let i = 0; i < N; i++) { const a = i * 2.39996 + v, y = 1 - 1.9 * (i + 0.5) / N, f = Math.acos(-y), p = R(a, f, 0.87), c = Math.sqrt(1 - y * y), o = [Math.sin(a) * c, y, Math.cos(a) * c], w = roll(i, v + 41) * 1.4 - 0.7, t = unit([o[0] * 0.6 + Math.cos(a) * w, o[1] * 0.5 - 0.55, o[2] * 0.6 - Math.sin(a) * w]), q = unit([o[1] * t[2] - o[2] * t[1], o[2] * t[0] - o[0] * t[2], o[0] * t[1] - o[1] * t[0]]), l = L * (0.75 + 0.5 * roll(i, v + 42)), own = i % 3 === 1 && y > -0.4;
    m.poly((own ? LEAF : BLADE).map(([x, z]) => [0, 1, 2].map(k => p[k] + (q[k] * x + t[k] * z + o[k] * (0.06 + 0.26 * z - 0.22 * Math.abs(x))) * l)), { ...(y < -0.42 ? low : ink), id: own ? ids[(i / 3 | 0) % 2] : id }); }
  for (let i = 0; i < buds; i++) { const a = roll(i, v + 31) * TAU, f = 1.2 + 1.3 * roll(i, v + 32), p = R(a, f), s = 0.62 + 0.25 * roll(i, v + 33); m.push().move(p[0] * 1.12, p[1] * 1.12, p[2] * 1.12).rotY(a); m.poly(Array.from({ length: 6 }, (_, k) => { const u = k / 6 * TAU; return [Math.sin(-u) * s, Math.cos(u) * s, 0.3]; }), { ...BONE, id }); m.pop(); }
}
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// кипарис: пламя, а не конус; гнётся весь, и чем выше, тем больше
function cypress(m, [x, z, h, r, i], y0, B, d) {
  const J = d ? 9 : 5, K = d ? 7 : 5, R = []; for (let j = 0; j <= J; j++) { const u = j / J, q = u < 0.3 ? 0.62 + 0.38 * smooth(u / 0.3) : Math.pow(Math.max(0, 1 - ((u - 0.3) / 0.7) ** 1.35), 0.8), y = y0 + 3 + (h - 3) * u, b = B(y, i); R.push(Array.from({ length: K }, (_, k) => { const a = k / K * TAU, l = 1 + 0.1 * Math.sin(j * 2.3 + i * 1.9) + 0.12 * Math.sin(3 * a + j * 1.3 + i); return [x + b[0] + Math.sin(a) * r * q * l, y, z + b[1] + Math.cos(a) * r * q * l]; })); } m.loft(R, { ...DARK, id: m.id(), hatch: 'along' });
}
function palm(m, y0, B, d) {
  const [x, z, h] = PALM, at = u => { const y = y0 + h * u, b = B(y, 9); return [x - 9 * u * u + b[0], y, z + 5 * u * u + b[1]]; }, n = d ? 7 : 4; m.tube(Array.from({ length: n + 1 }, (_, k) => at(k / n)), u => 2.2 - 0.7 * u, d ? 6 : 4, { ...T(0.5, { emis: 0.06 }), id: m.id(), hatch: 'ring' }); const c = at(1);
  for (let k = 0; k < (d ? 12 : 7); k++) { const a = k * 2.4 + 0.3, up = 0.5 + 0.8 * roll(k, 91), l = 18 + 5 * roll(k, 92), s = Math.sin(a), q = Math.cos(a), F = u => [c[0] + s * l * u, c[1] + l * up * u - l * (0.55 + up * 0.8) * u * u, c[2] + q * l * u]; m.leaf([0, 0.3, 0.6, 0.85, 1].map(F), u => 2.7 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.9)) + 0.2, [q, 0, -s], [0, 1, 0], { ...T(k % 2 ? 0.55 : 0.42, { emis: 0.2 }), id: m.id(), fold: -0.5, hatch: 'ring', slant: 0.6 }); }
}
// ветер: B(y, i) — куда отнесло точку на высоте y у дерева i
const breeze = (t, w, wx) => (y, i) => { const k = w * Math.pow(cl(y / 95), 1.7) * 5.2, a = Math.sin(t * 1.05 + i * 1.7) + 0.4 * Math.sin(t * 2.3 + i * 2.9); return [k * (Math.sign(wx || 1) * 0.5 + a * 0.55), k * 0.4 * Math.sin(t * 0.83 + i * 2.1)]; };
export function grove(m, g, t, w, wx, d) {
  const B = breeze(t, w, wx), y0 = g(0, 0), [X, Z] = TREE, bark = m.id(), fork = FORK.map(([x, y, z]) => { const b = B(y, 0); return [X + x + b[0], y0 + y, Z + z + b[1]]; });
  m.sweep([[X, y0 - 2, Z], [X + 1.2, y0 + 24, Z + 1], [X - 0.6, y0 + 46, Z], fork[0]], u => mix(5.8, 2.7, u), 7, { ...BARK, id: bark, hatch: 'ring' }); m.sweep([[X - 0.4, y0 + 42, Z], [X + 2.4, y0 + 54, Z - 1], fork[1]], u => mix(3.4, 2.5, u), 6, { ...BARK, id: bark, hatch: 'ring' });
  CROWN.forEach((q, i) => { const b = B(q.y, q.v * 0.35), c = [X + q.x + b[0], y0 + q.y, Z + q.z + b[1]], f = fork[q.f], k = q.r / 10 * (d ? 1 : 1.06);
    m.tube([f, [mix(f[0], c[0], 0.55), mix(f[1], c[1], 0.38), mix(f[2], c[2], 0.55)], [mix(f[0], c[0], 0.9), mix(f[1], c[1], 0.8), mix(f[2], c[2], 0.9)]], u => mix(0.085, 0.04, u) * q.r + 0.35, d ? 5 : 3, { ...BARK, id: bark, hatch: 'along' }); m.push().move(...c).rotY(i * 1.9).scale(k); m.stamp(part('ком' + i + d, p => clump(p, 10, 8.2, 10, q.v, CHINAR, d, 4 + Math.round((d ? 0.25 : 0.1) * q.r ** 2), (d ? 48 : 75) / q.r))); m.pop(); });
  for (const c of CYP) cypress(m, c, g(c[0], c[1]), B, d); palm(m, g(PALM[0], PALM[1]), B, d);
  LOW.forEach(([x, y, z, r, h, i]) => { const b = B(y, i + 20); m.push().move(x + b[0], y0 + y, z + b[1]); m.stamp(part('низ' + i + d, q => clump(q, r, h, r, i + 12, FRUIT, d, d ? 20 : 9, d ? 5 : 7, d ? 9 : 0))); m.pop(); });
}
// ── ЛЕСТНИЦА ── две жерди, перекладины вязаны верёвкой; опирается на внутренний край стены и выходит на полтора роста выше
export const LADDER = { FOOT: [WL.R - 24.5, 0], TIP: [WL.R - 0.6, 62], HW: 3.9, LONG: 4, STEP: 4.7 };
const rail = (s, u, y0) => [s * mix(LADDER.HW + 0.7, LADDER.HW, u), mix(y0, LADDER.TIP[1], u), mix(LADDER.FOOT[0], LADDER.TIP[0], u)];
export const perch = y0 => { const u = 1 + LADDER.LONG / (LADDER.TIP[1] - y0); return rail(-1, u, y0); };                 // где сидит удод — на длинной жерди
export function ladder(m, g, nod = 0) {
  const y0 = local(g, WL.LAD)(0, LADDER.FOOT[0]) - 0.5; facing(m, WL.LAD, () => { m.move(0, y0, LADDER.FOOT[0]).rotX(nod).move(0, -y0, -LADDER.FOOT[0]); const H = LADDER.TIP[1] - y0, wood = T(1, { emis: 0.3 }), id = [m.id(), m.id()];
    [-1, 1].forEach((s, k) => { const e = s < 0 ? 1 + LADDER.LONG / H : 1; m.tube([0, 0.3, 0.62, 1].map(u => { const p = rail(s, u * e, y0); return [p[0] + 0.35 * Math.sin(u * 5 + s), p[1], p[2]]; }), u => 0.95 - 0.22 * u, 6, { ...wood, id: id[k], cap: true }); });
    for (let y = y0 + 3.4, i = 0; y < LADDER.TIP[1] - 1; y += LADDER.STEP, i++) { const u = (y - y0) / H, A = rail(-1, u, y0), B = rail(1, u, y0), tilt = 0.5 * (roll(i, 95) - 0.5); m.tube([[A[0] - 1.3, A[1] - tilt, A[2] + 0.5], [0, y + 0.12, A[2] + 0.5], [B[0] + 1.3, B[1] + tilt, B[2] + 0.5]], v => 0.62 - 0.2 * Math.sin(Math.PI * v), 5, { ...wood, id: m.id(), cap: true }); if (y > WL.H - 8) for (const q of [A, B]) m.push().move(q[0], q[1], q[2] + 0.2).lathe([[1.15, -0.55], [1.2, 0], [1.15, 0.55]], 6, { ...T(0.22), id: m.id() }).pop(); } });
}
export function buildTrees(m, g, o = {}) { if (o.hot) grove(m, g, 0, 0.2, 1, true); return m; }
export function buildLadder(m, g, o = {}) { if (o.hot) ladder(m, g); return m; }

// ══ УДОД ══ носом к +z, ноль — под лапами. crest 0…1 — хохол веером; bow — кланяется; wings — null или [плечо, кисть] в полёте
const W1 = T(0.97, { emis: 0.32 }), BL = T(0.05);
export function hoopoe(m, { crest = 0, bow = 0, turn = 0, wings = null }) {
  const flat = (A, o) => m.poly(A, o), both = (A, o) => { m.poly(A, o); m.poly(A.slice().reverse(), o); }; m.push().scale(1.12);
  m.push().move(0, 1.7, 0).rotX(wings ? 0.1 : -0.55 + bow * 0.5);
  { const id = m.id(), L = [[-2.6, 0, 0.3, 0.2, 0.2], [-1.4, 0, 0.82, 0.62, 0.7], [0, 0.05, 1.05, 0.86, 1.0], [1.2, 0.22, 0.86, 0.8, 0.84], [2.0, 0.6, 0.5, 0.5, 0.5]]; m.loft(L.map(([z, y, w, u, d]) => Array.from({ length: 7 }, (_, i) => { const A = i / 7 * TAU, c = Math.cos(A); return [Math.sin(A) * w, y + c * (c > 0 ? u : d), z]; })), { ...W1, id, cap: 'ab' }); }
  // хвост чёрный с белой перевязью
  { const id = m.id(), t = (z, w) => [[-w, 0.12, z], [w, 0.12, z]], A = t(-2.3, 0.34), B = t(-3.6, 0.6), D = t(-4.1, 0.68), E = t(-5.2, 0.8); for (const [p, q, o] of [[A, B, BL], [B, D, W1], [D, E, BL]]) both([p[0], p[1], q[1], q[0]], { ...o, id }); }
  // крылья: сложены — полосами по бокам; в полёте — широкие, круглые, теми же полосами
  if (!wings) for (const s of [-1, 1]) { const id = m.id(); for (let k = 0; k < 6; k++) { const z0 = 1.2 - k * 0.72, z1 = z0 - 0.72, w = 1.06 - 0.09 * k, w2 = 1.06 - 0.09 * (k + 1), Q = [[s * w, 0.62, z0], [s * (w + 0.12), -0.42, z0], [s * (w2 + 0.12), -0.36, z1], [s * w2, 0.6, z1]]; flat(s > 0 ? Q : Q.reverse(), { ...(k % 2 ? W1 : BL), id }); } }
  else for (const s of [-1, 1]) { const id = m.id(), [a, b] = wings, x1 = 2.4 * Math.cos(a), y1 = 2.4 * Math.sin(a), at = (u, z) => { const v = Math.max(0, u - 1), k = Math.min(1, u); return [s * (0.6 + x1 * k + 2.9 * v * Math.cos(b)), 0.5 + y1 * k + 2.9 * v * Math.sin(b), z]; }; for (let k = 0; k < 6; k++) { const u0 = k / 3, u1 = (k + 1) / 3, c = u => [1.3 - 0.35 * Math.max(0, u - 1) - 0.1 * u, -1.7 + 0.25 * u + 0.5 * Math.max(0, u - 1.4)]; const [f0, r0] = c(u0), [f1, r1] = c(u1); both([at(u0, f0), at(u0, r0), at(u1, r1), at(u1, f1)], { ...(k % 2 ? BL : W1), id }); } for (const [z0, z1] of [[-0.35, -0.75]]) for (const e of [-0.03, 0.03]) both([at(0.1, z0), at(0.1, z1), at(1.5, z1), at(1.5, z0)].map(q => [q[0], q[1] + e, q[2]]), { ...BL, id }); }
  m.pop();
  // голова, клюв, хохол
  const c = Math.cos(bow * 0.9), s = Math.sin(bow * 0.9), hy = wings ? 2.6 : 3.9 - 1.5 * bow, hz = wings ? 2.6 : 1.5 + 1.5 * bow; if (!wings) m.sweep([[0, 2.6, 0.7], [0, (hy + 2.6) / 2, hz * 0.8], [0, hy, hz]], u => mix(0.74, 0.46, u), 6, { ...W1, id: m.id() });
  m.push().move(0, hy, hz).rotY(turn).rotX(bow * 0.9 + 0.12); const id = m.id(); m.push().scale(0.62, 0.66, 0.82).lathe([[0, -1], [0.84, -0.54], [1, 0.1], [0.6, 0.8], [0, 1]], 7, { smooth: true, ...W1, id }).pop();
  m.sweep([[0, 0, 0.6], [0, -0.1, 1.9], [0, -0.62, 3.3]], u => mix(0.24, 0.05, u), 4, { ...T(0.55, { emis: 0.2 }), id: m.id() }); for (const q of [-1, 1]) { const e = q * 0.58, Q = [[e, 0.24, 0.42], [e, 0.36, 0.26], [e, 0.24, 0.1], [e, 0.12, 0.26]]; m.poly(q > 0 ? Q : Q.reverse(), { ...NIGHT, id }); }
  { const n = 6, f = m.id(), open = smooth(crest); for (let k = 0; k < n; k++) { const u = k / (n - 1), a = mix(2.55 + 0.1 * u, 0.55 + 1.75 * u, open), l = 2.7 - 0.5 * Math.abs(u - 0.4) * open, d = [Math.cos(a), Math.sin(a)], o = [0.42 * Math.cos(a), 0.4 + 0.3 * Math.sin(a) * 0.6], p = (r, w) => [w * -d[1] * 0, o[1] + d[1] * r + w * d[0], o[0] * 0.4 + d[0] * r - w * d[1]], Q = [[0.1, 0.12], [l * 0.74, 0.3], [l, 0.1]]; const [q0, q1, q2] = Q.map(([r, w]) => [p(r, w), p(r, -w)]); both([q0[0], q1[0], q1[1], q0[1]], { ...W1, id: f }); both([q1[0], q2[0], q2[1], q1[1]], { ...BL, id: f }); } }
  m.pop();
  if (!wings) { const f = m.id(); for (const q of [-1, 1]) m.tube([[q * 0.4, 1.0, 0], [q * 0.42, 0, 0.2]], 0.12, 3, T(0.5, { id: f, emis: 0.1 })); }
  m.pop();
}
// мелочь: чиж — сидит, летит
const finch = (m, wing) => { const id = m.id(); m.push().move(0, 0.95, 0).rotX(wing ? 0 : -0.5); m.loft([[-1.0, 0.16], [-0.3, 0.56], [0.6, 0.62], [1.15, 0.3]].map(([z, r]) => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return [Math.sin(a) * r, Math.cos(a) * r, z]; })), { ...W1, id, cap: 'ab' }); const both = (A, o) => { m.poly(A, o); m.poly(A.slice().reverse(), o); }; both([[-0.22, 0.1, -0.8], [0.22, 0.1, -0.8], [0.36, 0.1, -2.2], [-0.36, 0.1, -2.2]], { ...BL, id }); if (wing) for (const s of [-1, 1]) { const y = 1.9 * wing; both([[s * 0.4, 0.2, 0.6], [s * 2.2, 0.2 + y, 0.2], [s * 1.9, 0.2 + y * 0.9, -0.7], [s * 0.4, 0.2, -0.7]], { ...W1, id }); } m.pop(); m.push().move(0, wing ? 1.35 : 1.75, wing ? 1.35 : 1.0).scale(0.46).lathe([[0, -1], [0.95, 0], [0, 1]], 5, { ...W1, id }).pop(); };

// ══ ГОЛОСА ══ удод — три пустых низких «уп», как в бутылку; пичуги — свистом; вода; ночью — соловей
const line = (...Q) => u => { let i = 1; while (i < Q.length - 1 && u > Q[i][0]) i++; const [a, p] = Q[i - 1], [b, q] = Q[i]; return p + (q - p) * smooth(cl((u - a) / (b - a || 1))); }, bell = u => Math.sin(Math.PI * cl(u)) ** 0.8;
export const VOICE = {
  hoop: [0.64, null, v => { const p = v.R(0.985, 1.015); for (let k = 0; k < 3; k++) v.sing({ t: 0.006 + 0.2 * k, len: 0.135, f: line([0, 470 * p], [0.35, 520 * p], [1, 488 * p]), a: line([0, 0], [0.25, 1], [0.7, 0.85], [1, 0]), h: [1, 0.05, 0.02], wob: [30, 0.005], air: [0.05, () => 900, 2.4] }); }, 22050],
  chip: [0.42, null, v => { const p = v.R(0.92, 1.1), n = 2 + Math.floor(v.R(0, 2.99)); let t = 0.004; for (let k = 0; k < n; k++) { const l = v.R(0.045, 0.075); v.sing({ t, len: l, f: line([0, 3900 * p], [0.3, 4700 * p], [1, v.R(3000, 3900) * p]), a: bell, h: [1, 0.08], wob: [300, 0.01] }); t += l + v.R(0.035, 0.07); } }],
  trill: [0.9, null, v => { const p = v.R(0.94, 1.08), n = 9 + Math.floor(v.R(0, 5)); for (let k = 0; k < n; k++) v.sing({ t: 0.004 + k * 0.062, len: 0.045, f: line([0, 4300 * p], [1, 3500 * p]), a: u => bell(u) * (0.5 + 0.5 * Math.sin(Math.PI * (k + 0.5) / n)), h: [1, 0.06], wob: [260, 0.008] }); }],
  // соловей: четыре раза протянул, всё громче, — и рассыпал
  night: [2.5, null, v => { const p = v.R(0.95, 1.05), deep = v.R(0, 1) < 0.5; let t = 0.01; for (let k = 0; k < 4; k++) { v.sing({ t, len: 0.24, f: line([0, 2300 * p], [0.2, 2480 * p], [1, 2180 * p]), a: line([0, 0], [0.4, 0.28 + 0.2 * k], [0.85, 0.3 + 0.2 * k], [1, 0]), h: [1, 0.04], wob: [40, 0.004] }); t += 0.31; } t += 0.05; const n = deep ? 9 : 14, st = deep ? 0.105 : 0.066; for (let k = 0; k < n; k++) v.sing({ t: t + k * st, len: st * 0.74, f: deep ? line([0, 1500 * p], [0.3, 2600 * p], [1, 1700 * p]) : line([0, 3700 * p], [1, 2700 * p]), a: u => bell(u) * (0.75 + 0.25 * Math.sin(k)), h: [1, 0.12, 0.03], wob: [200, 0.01] }); v.sing({ t: t + n * st + 0.02, len: 0.09, f: line([0, 3300 * p], [1, 4300 * p]), a: bell, h: [1, 0.05] }); }],
  water: [3.1, b => b.drops(0.8, 230, 420, 1900, 3.0, 0).drops(0.5, 40, 240, 620, 3.0, 0).hiss(0.16, 500, 3400, 3.05, 0, 0.5, 1, 9), v => v.edge(0.6, 0.65), 22050],
};
const baked = new Map(); let bakeT = -1;
function say(E, key, x, z, { lv = 0.04, R = 300, top = 12000, rate = 1, kinds = 3, at = 0 } = {}) {
  if (E.paper || !ready()) return; const h = hear(E, x, z, R); if (!h) return; let L = baked.get(key); if (!L || L.c !== ctx) baked.set(key, L = { c: ctx, b: [], n: 0 });
  if (L.b.length < kinds && (!L.b.length || bakeT !== ctx.currentTime)) { bakeT = ctx.currentTime; const sr = VOICE[key][3] || 44100, d = mould(key, sr, Math.random, VOICE[key]), b = ctx.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); L.b.push(b); }
  play(L.b[L.n++ % L.b.length], { lv: lv * (0.12 + 0.88 * h.lv), rate, pan: h.pan, back: h.back * 0.6, top, at });
}

// ── КАЖДЫЙ КАДР ──
export const CALL = { EVERY: [5.2, 4.2], SHY: 58, BACK: 104, REST: 6, GO: 1.7 };
const nest = g => [TREE[0] + CROWN[2].x - 2, g(0, 0) + CROWN[2].y, TREE[1] + CROWN[2].z], bez = (a, b, c, u) => [0, 1, 2].map(i => a[i] * (1 - u) * (1 - u) + 2 * b[i] * u * (1 - u) + c[i] * u * u);
// шаг удода: sit — на жерди; up — хохол веером; go — внутрь; in — в кроне; back — обратно. Отдаёт, где он и что слышно
export function birdStep(H, dt, E, tip, home, off) {
  const ev = [], d = Math.hypot(E.x - tip[0], E.z - tip[2]), near = d < CALL.SHY || (d < 92 && (E.vel || 0) > 70); H.t += dt; H.next -= dt;
  if (H.st === 'sit') { if (off) { H.st = 'go'; H.t = 0; } else if (near) { H.st = 'up'; H.t = 0; ev.push('up'); } else if (H.next <= 0) { H.next = CALL.EVERY[0] + CALL.EVERY[1] * roll(H.n++, 5); H.said = H.t; ev.push('call'); } }
  else if (H.st === 'up') { if (H.t > 0.62) { H.st = 'go'; H.t = 0; H.nod = 0; ev.push('go'); } }
  else if (H.st === 'go') { if (H.t > CALL.GO) { H.st = 'in'; H.t = 0; H.calm = 0; H.next = 4; } }
  else if (H.st === 'in') { H.calm = off || d < CALL.BACK ? 0 : H.calm + dt; if (H.calm > CALL.REST) { H.st = 'back'; H.t = 0; } else if (!off && H.next <= 0) { H.next = 9 + 5 * roll(H.n++, 6); ev.push('within'); } }
  else if (H.st === 'back' && H.t > CALL.GO) { H.st = 'sit'; H.t = 0; H.next = 1.4; H.nod = 0; ev.push('land'); }
  if (H.nod !== undefined) H.nod += dt; const fly = H.st === 'go' ? cl(H.t / CALL.GO) : H.st === 'back' ? 1 - cl(H.t / CALL.GO) : null; H.at = fly === null ? (H.st === 'in' ? null : tip) : bez(tip, [mix(tip[0], home[0], 0.35), Math.max(tip[1], home[1]) + 14, mix(tip[2], home[2], 0.35)], home, smooth(fly)); H.fly = fly; return ev;
}
export const nodOf = H => (H.nod === undefined || H.nod > 2.4 ? 0 : 0.02 * Math.exp(-H.nod * 1.9) * Math.sin(H.nod * 11));
// мелкие: с зубца в крону и обратно; ближе тридцати не сидят
const SPOTS = [...Array.from({ length: 14 }, (_, k) => k + 1).filter(k => ![5, 9, 12].includes(k)).map(k => P(WL.R - 2, bay(k) + W / 2, WL.H + 12.8)), ...CYP.map(([x, z, h]) => [x, h + 1.5, z]), ...[0, 2, 5].map(i => [TREE[0] + CROWN[i].x, CROWN[i].y + 0.78 * CROWN[i].r, TREE[1] + CROWN[i].z])];
function flock(m, F, t, dt, E, hide) {
  for (const b of F) { if (b.u === undefined) { b.rest -= dt; const near = Math.hypot(SPOTS[b.i][0] - E.x, SPOTS[b.i][2] - E.z) < 30 && b.i < 11; if (b.rest <= 0 || near || (hide && b.i < 11)) { const k = b.n++; let j = hide || near ? 11 + Math.floor(roll(k, b.s + 9) * (SPOTS.length - 11)) : Math.floor(roll(k, b.s) * SPOTS.length); if (j === b.i) j = (j + 1) % SPOTS.length; if (j < 11 && Math.hypot(SPOTS[j][0] - E.x, SPOTS[j][2] - E.z) < 34) j = 11 + (k % (SPOTS.length - 11)); b.j = j; b.u = 0; b.len = Math.hypot(...SPOTS[j].map((v, i) => v - SPOTS[b.i][i])); } } else { b.u += dt * 74 / Math.max(20, b.len); if (b.u >= 1) { b.i = b.j; b.u = undefined; b.rest = 1.5 + 5 * roll(b.n, b.s + 3); } }
    const A = SPOTS[b.i], fly = b.u !== undefined, Z = fly ? SPOTS[b.j] : A, u = fly ? smooth(b.u) : 0, q = u * b.len / 17, x = mix(A[0], Z[0], u), y = mix(A[1], Z[1], u) + (fly ? 7 * Math.sin(Math.PI * u) + 1.6 * Math.abs(Math.sin(q * Math.PI)) : 0), z = mix(A[2], Z[2], u), D = Math.hypot(x - E.x, y - (E.y ?? 21), z - E.z), big = 1.25 + 1.1 * cl((D - 60) / 240); if (!fly && hide) continue;
    m.push().move(x, y, z).rotY(fly ? Math.atan2(Z[0] - A[0], Z[2] - A[2]) : b.s * 2 + 2.6 * roll(Math.floor(t * 0.8 + b.s), b.s)).scale(big); if (fly) { const w = Math.sin(q * Math.PI) * Math.sin(t * 44 + b.s); m.stamp(part('летит' + Math.round(w * 3), k => finch(k, Math.round(w * 3) / 3 || 0.05))); } else m.stamp(part('сидит', k => finch(k, 0))); m.pop(); }
}
// макушки: своя модель, собирается раз в три кадра — ветер в них медленный
export function liveTrees(m, tk, E, g) { grove(m, g, tk / 60, 0.12 + (E.wind || 0) * (E.calm ? 0.35 : 1), E.wx, Math.hypot(E.x, E.z) < 330); }
// лестница и птицы
export function liveLadder(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.15); mem.t = t; const D = Math.hypot(E.x, E.z), d = D < 330, night = !!(E.sky && E.sky.night), off = night || AIR.rain > 0.2 || AIR.noon > 0.12 || (E.due ?? 1e9) < 140; if (D > 1800) return;
  const H = mem.H ||= { st: off ? 'in' : 'sit', t: 0, next: 2.2, n: 0, calm: 0 }, y0 = local(g, WL.LAD)(0, LADDER.FOOT[0]) - 0.5, p = perch(y0), [tx, tz] = there(WL.LAD, p[0], p[2]), tip = [tx, p[1] + 0.5, tz], home = nest(g), ev = dt ? birdStep(H, dt, E, tip, home, off) : []; ladder(m, g, E.calm ? 0 : nodOf(H));
  if (H.at && D < 420) { const q = H.fly, said = H.said === undefined ? 9 : H.t - H.said, note = said < 0.62 && H.st === 'sit' ? Math.max(0, Math.sin(Math.PI * ((said % 0.2) / 0.16))) * (said % 0.2 < 0.16 ? 1 : 0) : 0, big = 1 + 0.9 * cl((D - 90) / 260), s = H.st === 'back' ? -1 : 1, dx = (home[0] - tip[0]) * s, dz = (home[2] - tip[2]) * s, look = 0.9 * (roll(Math.floor(t * 0.7), 8) - 0.5) * 2 * smooth((t * 0.7 % 1) * 6); m.push().move(...H.at).scale(big);
    if (q === null) { m.rotY(Math.PI / 2 - WL.LAD + 0.9); hoopoe(m, { crest: H.st === 'up' ? H.t / 0.25 : H.st === 'sit' && H.t < 1.1 && H.n ? 1 - H.t / 1.1 : 0.12 * note, bow: 0.75 * note, turn: note ? 0 : look }); } else { m.rotY(Math.atan2(dx, dz)); const f = t * 5.4 * TAU, a = 0.2 + 0.95 * Math.sin(f); hoopoe(m, { crest: H.t < 0.3 ? 1 - H.t / 0.3 : 0, wings: [a, a + 0.5 * Math.sin(f - 0.9)] }); } m.pop(); }
  const F = mem.F ||= Array.from({ length: 5 }, (_, i) => ({ i: [2, 13, 7, 20, 21][i] % SPOTS.length, s: i * 1.37 + 0.4, n: i * 7, rest: 1 + i * 0.9 })); if (d && !night) flock(m, F, t, dt, E, off);
  // ── слышно ── сквозь стену — глуше; кто бежит рядом, тот слышит, как смолкли
  if (!dt || D > 340) return; const wall = D > WL.R - 8 ? 1 : 0, hush = mem.hush = Math.max(0, (E.vel || 0) > 70 && D < 110 ? 3.5 : (mem.hush || 0) - dt);
  for (const e of ev) if (e === 'call') say(E, 'hoop', tip[0], tip[2], { lv: 0.05, R: 340, top: 5200, rate: 0.98 + 0.04 * roll(H.n, 7) }); else if (e === 'within') say(E, 'hoop', home[0], home[2], { lv: 0.024, R: 260, top: 1500, rate: 0.96 });
  if ((mem.wt = (mem.wt ?? 0) - dt) <= 0) { mem.wt = 2.4; if (AIR.noon < 0.5) say(E, 'water', 0, 0, { lv: 0.11, R: 250, top: wall ? 3000 : 9000, kinds: 3, rate: 0.96 + 0.07 * roll(Math.floor(t), 11) }); }
  if ((mem.ct = (mem.ct ?? 1) - dt) <= 0) { const k = mem.cn = (mem.cn || 0) + 1; if (night) { mem.ct = 5.5 + 5 * roll(k, 12); if (AIR.rain < 0.2 && !hush) say(E, 'night', home[0], home[2], { lv: 0.025, R: 330, top: 7000, rate: 0.97 + 0.06 * roll(k, 13) }); } else { mem.ct = 0.5 + 2.6 * roll(k, 14); if (!off && !hush) { const q = SPOTS[Math.floor(roll(k, 15) * SPOTS.length)]; say(E, roll(k, 16) < 0.3 ? 'trill' : 'chip', q[0], q[2], { lv: 0.017 + 0.012 * roll(k, 17), R: 280, top: wall ? 9000 : 16000, kinds: 5, rate: 0.9 + 0.24 * roll(k, 18) }); } } }
}

// ── ОГОНЬ ПРОШЁЛ ── живого тут больше нет, а вода идёт: круги по бассейну. Где странник, говорит пол (floor)
const FOOT = { x: 1e4, z: 0, n: 0 }, AFTER = { n: 0, w: 0 }, HOTAT = burnAt(...WL.AT), burnt = () => burnNow() > HOTAT + 30;
export function flowPool(m, g) {
  const t = AIR.t || 0, y = g(0, 0) + POOL.Y + 0.06, q = POOL.IN * Math.SQRT1_2 * 1.2, id = m.id(); if (!burnt()) return; for (let k = 0; k < 3; k++) { const u = (t * 0.32 + k / 3) % 1, r = 0.8 + u * 6.4, w = 0.1 + 0.05 * (1 - u), cx = q * 0.5, cz = -q * 0.6; if (u > 0.94) continue; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, b = (i + 0.62) / 26 * TAU, A = [[Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]].map(([c, s]) => [cx + c * r, cz + s * r]); if (A.some(([x, z]) => Math.abs(x) > q - 0.2 || Math.abs(z) > q - 0.2)) continue; const [[x0, z0], [x1, z1]] = A, e = w / r; m.quad([x1, y, z1], [x0, y, z0], [x0 + (x0 - cx) * e, y, z0 + (z0 - cz) * e], [x1 + (x1 - cx) * e, y, z1 + (z1 - cz) * e], { ...T(0.8, { emis: 0.3 }), id }); } }
  if (AFTER.n !== FOOT.n && t - AFTER.w > 2.4) { AFTER.w = t; say({ x: FOOT.x, z: FOOT.z, yaw: 0 }, 'water', 0, 0, { lv: 0.1, R: 190, top: 7000 }); } if (t < AFTER.w) AFTER.w = t; AFTER.n = FOOT.n;
}
// пол: порог; после пожара — и груда в проёме
export function floorOf(x, z, g) {
  FOOT.x = x; FOOT.z = z; FOOT.n++; const u = -x * -Math.sin(WL.LAD) - z * Math.cos(WL.LAD), v = x * Math.cos(WL.LAD) + z * Math.sin(WL.LAD), [r0, r1, hw] = WL.STEP; if (Math.abs(u) < hw && v > r0 && v < r1) return local(g, WL.LAD)(0, (r0 + r1) / 2) + stepTop(u, v);
  if (burnt() && Math.abs(u) < 13 && v > WL.R - 10 && v < r0) return local(g, WL.LAD)(0, v) + 1.9 * Math.sin(Math.PI * (v - WL.R + 10) / (r0 - WL.R + 10)); return undefined;
}

// упоры: стена — кругами по дуге; у простенка — свои, они сгорят вместе с ним
const ringFeet = (a0, a1, r, R) => { const n = Math.ceil((a1 - a0) * R / 6.4); return Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [+(Math.cos(a) * R).toFixed(2), +(Math.sin(a) * R).toFixed(2), r]; }); };
const FR = WL.R - 0.6, EDGE = W / 2 + 3.6 / FR, FEET = [...ringFeet(WL.LAD + EDGE, WL.LAD + TAU - EDGE, 7.9, FR), [0, 0, 9.6], [TREE[0], TREE[1], 6.6]], GAP_FEET = ringFeet(WL.LAD - EDGE + 0.08, WL.LAD + EDGE - 0.08, 7.9, FR);
export const ROWS = [
  ['path_walled', WL.AT, { stone: true }, buildWalled, 1, [0, 0], FEET, [-98, 98, -98, 98], { floor: floorOf, floorBox: [-100, 100, -100, 100], view: [200, 4], own: d => (d < 200 ? 0 : 40), flow: flowPool, step: 'stone' }],
  ['path_walled_gap', WL.AT, { of: 'path_walled' }, buildGap, 1, [0, 0], GAP_FEET, null, {}],
  ['path_walled_trees', WL.AT, { of: 'path_walled' }, buildTrees, 1, [0, 0], [], null, { live: liveTrees, lives: [], own: d => (d < 330 ? 2 : d < 1000 ? 8 : 90) }],
  ['path_walled_ladder', WL.AT, { of: 'path_walled' }, buildLadder, 1, [0, 0], [], null, { live: liveLadder, lives: [] }],
];
export const KEYS = [];
