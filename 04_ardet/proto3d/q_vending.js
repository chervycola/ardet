// ═══════════════════════════════════════
// ТОРГОВЫЙ АВТОМАТ — «Ржавая коробка с мерцающим экраном. Под копотью — „ОБМЕН“. Монетоприёмник заварен ещё на заводе, но экран работает… 1. Крутите педали. 2. Получайте мериты. 3. Меняйте
// мериты на еду. 4. См. п. 1… Приз: больше не крутить. Победителю — комната с окном на лес. Лес лиственный. Птицы включены» (looks.js:266).
//   Что это: кузов пятидесятых, штампованный, с плечами; монету он не примет никогда, поэтому у велосипеда вместо заднего колеса — он сам: вилка приварена к боку, цепь уходит внутрь. Вилка от сети
//   лежит сзади на земле. Спереди всё крутится: колесо на экране, спирали, яблоко, педали. Яблоко застряло у стекла (в «Пятнадцати миллионах заслуг» оно застревает так же): мериты кончаются —
//   спираль поворачивается, яблоко поворачивается вместе с ней и не падает. Сзади круг один и не крутится: глазок.
//   В глазке — комната, где странник проснулся (q_vending_room.js): те же кровати, табурет, обои, только в окне лес, а снятая в доме рама висит на своём гвозде. Птица пролетает всегда одна и та
//   же. Край глазка вытерт лбами. День там свой: не темнеет к ночи и не краснеет в красный полдень.
//   Педали (q_vending_bike.js) крутятся, пока никого нет рядом; подошёл — докручиваются и встают: только что слезли. F — крутишь ты.
//   Огонь (ruin_west.js): автомат ушёл в песок по грудь. Мелкие строки правил теперь как раз против глаз, а глазок — у самой земли: на песок ложится полоса дня, и раз в круг по ней проходит тень той же птицы.
// Наше: цепь вместо заднего колеса; что комната — та самая; когда крутится и когда нет. Подлинное — в записке к волне (лес в окне: Р. Ульрих, Science, 1984; птица по кругу: «Birdsong», радио из одной записи, 1992–2009 с перерывами).
// Оси места: x — вправо, y — вверх, z — к идущему с юга; единица — семь сантиметров. Чистый модуль (test/q_vending.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, hh, TAU, BONE, NIGHT } from './inks.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { TOWN_INK } from './townink.js';
import { sheet, steps, oblong, band } from './q_sheet.js';
// рама на лице: прямая, углы срезаны. Гнутое у кузова одно — плечи
const frame = (x0, y0, x1, y1, r) => oblong(x0, y0, x1, y1, r, 1);
import { room, outside, chirp, birdAt, BIRD, FLY } from './q_vending_room.js';
export { chirp, birdAt };
import { BK, bike, crank, chain } from './q_vending_bike.js';

// ── МЕРЫ КУЗОВА ── xc — ось; hw — полуширина; ys…top — где плечо; R — насколько оно широко; zb — спина; rc, rb — скругления у лица и у спины; foot — откуда начинается кузов; LEAN — осел к велосипеду
export const VM = { xc: 2.35, hw: 14.35, ys: 44, top: 53.6, R: 8.8, zb: -16.4, rc: 2.2, rb: 1.2, foot: 2.8, LEAN: 0.03, HOLE: [8, 20.6, 1.36] };
const { xc, hw, ys, top, R, zb, rc, rb, foot } = VM, [hx, hy, hr] = VM.HOLE, K0 = hw - rc, EYELET = { x: hx, y: hy, z: zb };
const W = y => { const t = cl((y - ys) / (top - ys)); return hw - R + R * (1 - t ** 2.3) ** (1 / 2.3); };
const back = y => zb + 3.4 * (1 - Math.sqrt(1 - cl((y - 47) / (top + 0.1 - 47)) ** 2));
const belly = y => 1.5 * Math.sin(Math.PI * cl((y - foot) / (46 - foot))) - 5.4 * (1 - Math.sqrt(1 - cl((y - 43.6) / (top + 0.3 - 43.6)) ** 2));
const dent = (x, y) => -0.8 * Math.exp(-((x - 9.4) ** 2 + (y - 8.4) ** 2) / 6);                         // пинали: одна вмятина, справа внизу
export const F = (x, y) => { const k = cl((x - xc) / (W(y) - rc), -1, 1); return belly(y) + 0.9 * (1 - k * k) + dent(x, y); };
// поверхность лица: начало в (x0, y0) — u вправо, v вверх, n наружу
export const FACE = (x0, y0, d = 0) => (u, v, n) => [x0 + u, y0 + v, F(x0 + u, y0 + v) + d + n];
// проёмы лица: витрина и лоток [x0, x1, y0, y1, глубина]
const CASE = [-8.9, 2.9, 11.2, 32.4], TRAY = [-8.9, 2.9, 5.4, 9.4], SCR = [-9, 34.2, 3, 44];
export const SCREEN = { x: -4.3, y: 39.1, r: 3.1, at: (x, y, n) => { const a = (x + 3) / 5.2, b = (y - 39.1) / 4.2; return [x, y, F(x, y) + 0.12 + 0.62 * cl(1 - a * a) * cl(1 - b * b) + n]; } };
// бок, спина, бок — одним листом: s — где по кругу: 0…1 угол у лица, 1…2 правый бок, 2…3 угол, 3…4 спина, 4…5 угол, 5…6 левый бок, 6…7 угол у лица
export function hull(s, y, d = 0) {
  const w = W(y), zf = belly(y), zq = back(y), q = Math.min(6, Math.floor(s)), u = s - q, arc = (cx, cz, r, a) => [cx + Math.sin(a) * (r + d), y, cz + Math.cos(a) * (r + d)], H = Math.PI / 2;
  if (q === 0) return arc(xc + w - rc, zf - rc, rc, u * H); if (q === 1) return [xc + w + d, y, mix(zf - rc, zq + rb, u)]; if (q === 2) return arc(xc + w - rb, zq + rb, rb, H + u * H); if (q === 3) return [mix(xc + w - rb, xc - w + rb, u), y, zq - d];
  if (q === 4) return arc(xc - w + rb, zq + rb, rb, 2 * H + u * H); if (q === 5) return [xc - w - d, y, mix(zq + rb, zf - rc, u)]; return arc(xc - w + rc, zf - rc, rc, 3 * H + u * H);
}
const CROWN = [46.6, 49, 51, 52.6, top], sOf = x => 3 + (xc + hw - rb - x) / (2 * (hw - rb));

// ── КРАСКИ ── эмаль сливочная, низ и бока темнее; хром; резина; в комнате за глазком — своё: день, которого не берёт ни ночь, ни красный полдень (C.SCREEN, C.SHADE)
export const DAY = { tone: 1, code: C.SCREEN, emis: 0 }; const DARK = { tone: 0, code: C.SHADE, emis: 0 }, LIGHT = { tone: 0, code: C.GROUND, emis: 0.84, id: 0 };
const blot = (m, at, x, y, rx, ry, seed, ink, n = 0.04, k = 9) => { const c = at(x, y, n), P = Array.from({ length: k }, (_, i) => { const a = i / k * TAU, q = 0.9 + 0.2 * Math.sin(2 * a + seed * 2.3) + 0.13 * Math.sin(3 * a + seed * 4.1) + 0.08 * Math.sin(5 * a + seed * 1.7); return at(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, n); }); for (let i = 0; i < k; i++) m.tri(c, P[i], P[(i + 1) % k], ink); };
const strip = (m, at, P, w, ink, n = 0.05) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l, oy = (b[0] - a[0]) / l, h = k => (typeof w === 'function' ? w(k / (P.length - 1)) : w) / 2, p = h(i), q = h(i + 1); m.quad(at(a[0] - ox * p, a[1] - oy * p, n), at(b[0] - ox * q, b[1] - oy * q, n), at(b[0] + ox * q, b[1] + oy * q, n), at(a[0] + ox * p, a[1] + oy * p, n), ink); } };

// ── КУЗОВ ── k — сколько света осталось на краске (в огне — копоть); hole — с глазком
export function body(m, { k = 1, low = -3, from = 0 } = {}) {
  const t = v => T(v * k), id = m.id(), side = m.id(), arch = (x, y) => y + (y > 30 ? 5 * cl((y - 30) / 14) * (1 - Math.sqrt(1 - 0.94 * cl(Math.abs(x - xc) / 12.3) ** 2)) : 0);
  // лицо: проёмы вырезаны; линии штриха к плечам выгибаются аркой
  const X = [...new Set([-1, 1, ...[CASE[0], CASE[1], -3, 6.6, 9.4, 12].map(x => (x - xc) / K0)])].sort((a, b) => a - b), Y = [foot, TRAY[2], 7.3, TRAY[3], CASE[2], 21, CASE[3], 38, ys, ...CROWN], at = (q, y) => { const x = xc + q * (W(y) - rc); return [x, y, F(x, y)]; };
  const cut = (i, j) => { const x = xc + (X[i] + X[i + 1]) / 2 * K0, y = (Y[j] + Y[j + 1]) / 2; return y < from ? null : [CASE, TRAY].some(h => x > h[0] && x < h[1] && y > h[2] && y < h[3]) ? null : undefined; };
  sheet(m, at, X, Y, { ink: { ...t(0.92), id }, inks: cut, pat: (q, y) => { const x = xc + q * (W(y) - rc); return [x, arch(x, y)]; } });
  // бока, спина, купол
  const S = [0, 0.5, 1, 1.06, 1.94, 2, 2.5, 3, 3.04, sOf(hx + 1.8), sOf(hx - 1.8), 3.96, 4, 4.5, 5, 5.06, 5.94, 6, 6.5, 7], V = [foot, hy - 1.8, hy + 1.8, 33, ys, ...CROWN], hole = (i, j) => Math.abs(S[i] - sOf(hx + 1.8)) < 1e-6 && V[j] === hy - 1.8;
  sheet(m, (s, y) => hull(s, y), S, V, { ink: { ...t(0.84), id: side }, inks: (i, j) => (hole(i, j) || V[j + 1] < from ? null : S[i] < 1 || S[i] >= 6 ? { tone: 0.86 * k, id } : S[i] >= 3 && S[i] < 4 ? { tone: 0.3 * k } : undefined), pat: (s, y) => { const p = hull(s, y); return [p[0] + p[2], s > 1 && s < 6 ? y : arch(p[0], y)]; } });
  m.poly([...[0, 0.5, 1, 2, 3, 4, 5, 6, 6.5, 7].map(s => hull(s, top))], { ...t(0.66), id });
  // спина вокруг глазка: от квадрата к кругу (шестнадцать: угол квадрата должен попасть на грань); трубка внутрь
  { const n = 16, o = { ...t(0.3), id: side }, P = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), e = 1.8 / Math.max(Math.abs(c), Math.abs(q)); return [[hx + c * hr, hy + q * hr], [hx + c * e, hy + q * e]]; }); for (let i = 0; i < n; i++) { const [a, A] = P[i], [b, B] = P[(i + 1) % n]; m.quad([b[0], b[1], zb], [a[0], a[1], zb], [A[0], A[1], zb], [B[0], B[1], zb], o); const f = 1.35, [c, d] = [a, b].map(q => [hx + (q[0] - hx) * f, hy + (q[1] - hy) * f, zb + 0.5]); m.quad([a[0], a[1], zb], [b[0], b[1], zb], d, c, LIGHT); } }
  // цоколь под кузовом отступает: тень у земли; хромовый пояс по низу
  if (!from) m.taper(xc - hw + 1, zb + 1, xc + hw - 1, -1.4, low, xc - hw + 1, zb + 1, xc + hw - 1, -1.4, foot + 0.2, { ...t(0.13), skip: 'ud' });
  return m;
}
// хром: пояс по низу, дуга по плечам, козырёк над лицом — то, по чему кузов узнают издали
export function chrome(m, k = 1, from = 0) {
  const o = { ...T(0.96 * k), id: m.id() }, d = { ...T(0.5 * k), id: m.id() };
  if (!from) sheet(m, (s, v) => hull(s, foot + v * 1.1, 0.34 * Math.sin(Math.PI * v) + 0.02), [0, 0.5, 1, 2, 2.5, 3, 4, 4.5, 5, 6, 6.5, 7], [0, 0.5, 1], { ink: o });
  if (!from) sheet(m, (x, v) => [x, foot + v * 1.1, F(x, foot + v * 1.1) + 0.34 * Math.sin(Math.PI * v) + 0.02], steps(xc - K0, xc + K0, 6), [0, 0.5, 1], { ink: o });
  const rim = s => [from || foot + 1, 22, ys, 45.4, ...CROWN].map(y => [xc + s * (W(y) - rc + 0.1), y, belly(y) + 0.1]); const A = [...rim(-1), ...rim(1).reverse()];
  m.tube(A, 0.36, 4, o);
  const B = steps(-1, 1, 6).map(q => { const y = 45.5 + 0.5 * (1 - q * q), x = xc + q * (W(y) - rc + 0.2); return [x, y, F(x, y)]; }); for (const [dy, r, n, ink] of [[0, 0.62, 0.42, o], [-0.66, 0.2, 0.2, d]]) m.tube(B.map(([x, y, z]) => [x, y + dy, z + n]), r, 4, ink);
  return m;
}
// короб с именем: стекло под копотью в хромовой кайме
export const TOP = FACE(xc, 48.9, 0.2);
export function signbox(m, k = 1) {
  const at = FACE(0, 0); sheet(m, (x, y) => [x, y, F(x, y) + 0.14], steps(xc - 8.5, xc + 8.5, 6), steps(46.9, 50.7, 3), { ink: T(0.07) });
  const out = d => frame(xc - 9.2 + d, 46.3 + d, xc + 9.2 - d, 51.3 - d, 0.95 - d * 0.4); band(m, at, [[out(0), 0], [out(0.42), 0.72], [out(1), 0.16]], [T(0.95 * k), T(0.12)]);
}
// экран: выпуклое стекло в раструбе; колесо и мериты — живые (liveVending)
export function screen(m, k = 1) {
  const [x0, y0, x1, y1] = SCR, at = FACE(0, 0), out = d => frame(x0 + d, y0 + d, x1 - d, y1 - d, 1.1 - d * 0.4);
  sheet(m, (x, y) => SCREEN.at(x, y, 0), steps(x0 + 0.9, x1 - 0.9, 6), steps(y0 + 0.9, y1 - 0.9, 6), { ink: { ...NIGHT, tone: 0.05 } });
  band(m, at, [[out(-0.1), 0], [out(0.3), 1.35], [out(0.75), 1.3], [out(1.25), 0.3]], [T(0.84 * k), T(0.97 * k), T(0.1)]);
  if (k > 0.5) { const o = { ...BONE, id: m.id() }; strip(m, (x, y, n) => SCREEN.at(x, y, n), [[-7.3, 39.6], [-7.1, 41.4], [-6.2, 42.3], [-4.8, 42.6]], u => 0.24 * Math.sin(Math.PI * (0.12 + 0.76 * u)) + 0.03, o, 0.08); }
}
// спираль: лента витками, видна с торца; ph — куда повёрнута, turns — витков
export function coil(m, x, y, z0, z1, r, turns, ph, ink, n = 10, w = 0.13) {
  const N = Math.ceil(turns * n), P = i => { const a = ph + i / n * TAU, z = mix(z1, z0, i / N), c = Math.cos(a), s = Math.sin(a); return [[x + c * (r - w), y + s * (r - w), z], [x + c * (r + w), y + s * (r + w), z]]; };
  for (let i = 0; i < N; i++) { const [a, A] = P(i), [b, B] = P(i + 1); m.quad(A, B, b, a, ink); }
}
// ниша в лице: чёрная глубь и две стенки; zf — где они доходят до лица
const well = (m, [x0, x1, y0, y1], z, zf, o) => { m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { ...NIGHT, tone: 0.03 }); m.quad([x0, y0, z], [x0, y1, z], [x0, y1, zf], [x0, y0, zf], o); m.quad([x1, y1, z], [x1, y0, z], [x1, y0, zf], [x1, y1, zf], o); };
// витрина: четыре полки по три спирали; яблоко — на второй сверху, посередине. Его спираль — живая
export const SHELF = [12.3, 17.4, 22.5, 27.6], COLS = [-6.9, -3, 0.9], FRUIT = { row: 2, col: 1, r: 1.34, y: 1.66 };
export function showcase(m, { k = 1, coils = true } = {}) {
  const [x0, x1, y0, y1] = CASE, z = -5.4, d = { ...T(0.09), id: m.id() }, at = FACE(0, 0), lip = y => F(-3, y) - 0.9;
  well(m, CASE, z, 1.6, d); m.quad([x0, y1, z], [x1, y1, z], [x1, y1, 1.6], [x0, y1, 1.6], d);
  for (const y of SHELF) { m.box(x0, y - 0.3, z, x1, y, lip(y) - 0.02, { ...T(0.34 * k), skip: 'blr' }); m.box(x0, y - 0.75, lip(y) - 0.04, x1, y + 0.12, lip(y) + 0.16, { ...T(0.72 * k), skip: 'blr' }); }   // полка и рейка под ценник
  if (coils) { const o = { ...T(0.72 * k), id: m.id() }; SHELF.forEach((y, r) => COLS.forEach((x, c) => { if (r === FRUIT.row && c === FRUIT.col) return; coil(m, x, y + 1.72, z + 1.4, lip(y) - 0.25, 1.52, 1.5, 0.6 + hh(r, c, 5) * 5, o, 8); })); }
  const out = e => frame(x0 - 0.5 + e, y0 - 0.5 + e, x1 + 0.5 - e, y1 + 0.5 - e, 0.8 - e * 0.4); band(m, at, [[out(0), 0], [out(0.5), 0.72], [out(1.15), -0.25]], [T(0.95 * k), T(0.12)]);
}
// лоток: заслонка вдавлена внутрь и не вернулась; край вытерт ладонями
function tray(m, k = 1) {
  const [x0, x1, y0, y1] = TRAY, z = -4.2, d = { ...T(0.07), id: m.id() }, zt = F(-3, y1) - 0.3; well(m, TRAY, z, 1, d); m.quad([x0, y0, 1], [x1, y0, 1], [x1, y0, z], [x0, y0, z], T(0.22 * k));
  const o = { ...T(0.5 * k), id: m.id() }; m.quad([x0 + 0.3, y1 - 2.3, zt - 1.9], [x1 - 0.3, y1 - 2.3, zt - 1.9], [x1 - 0.3, y1, zt], [x0 + 0.3, y1, zt], o); m.quad([x0 + 0.3, y1 - 2.7, zt - 2.1], [x1 - 0.3, y1 - 2.7, zt - 2.1], [x1 - 0.3, y1 - 2.3, zt - 1.9], [x0 + 0.3, y1 - 2.3, zt - 1.9], T(0.92 * k));
  const out = e => frame(x0 - 0.45 + e, y0 - 0.45 + e, x1 + 0.45 - e, y1 + 0.45 - e, 0.6 - e * 0.4); band(m, FACE(0, 0), [[out(0), 0], [out(0.4), 0.6], [out(0.85), -0.2]], [T(0.9 * k), T(0.12)]);
}
const SEAM = n => steps(5.9, 12.1, n).map(x => [x, 20.55 + 0.3 * Math.sin(x * 2.9) + 0.12 * Math.sin(x * 7.1)]);                       // как ползла сварка: от руки, не по линейке
// правая колонка: клавиши (затёрты четыре — первая, вторая, третья, четвёртая), щель, заваренная поперёк, чашка сдачи
export function column(m, k = 1, from = 0) {
  const at = FACE(0, 0), pad = e => frame(5.3 + e, 25.5 + e, 12.7 - e, 32.5 - e, 0.5); band(m, at, [[pad(0), 0], [pad(0.3), 0.3]], [T(0.5 * k)]); sheet(m, (x, y) => at(x, y, 0.3), steps(5.6, 12.4, 3), steps(25.8, 32.2, 3), { ink: T(0.2 * k) });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 6.1 + c * 2.1, y = 30.5 - r * 1.52, worn = r * 3 + c < 4, [a, b, e, f] = [at(x, y, 0.3), at(x + 1.6, y, 0.3), at(x + 1.6, y + 1.1, 0.3), at(x, y + 1.1, 0.3)], up = worn ? 0.3 : 0.55, q = [[x + 0.16, y + 0.14], [x + 1.44, y + 0.14], [x + 1.44, y + 0.96], [x + 0.16, y + 0.96]].map(p => at(p[0], p[1], 0.3 + up)), o = { ...T((worn ? 0.42 : 0.86) * k), id: m.id() }; m.quad(...q, o); [[a, b, 0, 1], [f, a, 3, 0]].forEach(([p, s, i, j]) => m.quad(p, s, q[j], q[i], { ...o, tone: o.tone * 0.5 })); }
  if (from) return;
  const esc = e => frame(5 + e, 17.8 + e, 13 - e, 23.6 - e, 0.9); band(m, at, [[esc(0), 0], [esc(0.35), 0.5]], [T(0.5 * k)]); { const id = m.id(), P = esc(0.35).map(([x, y]) => at(x, y, 0.5)), c = at(9, 20.7, 0.56); for (let i = 0; i < P.length; i++) m.tri(c, P[i], P[(i + 1) % P.length], { ...T(0.74 * k), id }); }
  m.quad(...[[8.72, 18.7], [9.28, 18.7], [9.28, 22.7], [8.72, 22.7]].map(p => at(p[0], p[1], 0.62)), { ...NIGHT, tone: 0, code: C.NIGHT });                                                      // щель
  m.tube(SEAM(6).map(([x, y]) => at(x, y, 0.6)), 0.4, 4, T(0.7 * k));   // шов: толстый, волной, поперёк щели
  const cup = e => frame(7 + e, 12.2 + e, 11 - e, 15.6 - e, 0.7 - e * 0.4); band(m, at, [[cup(0), 0], [cup(0.35), 0.45], [cup(0.7), 0.06]], [T(0.9 * k), T(0.3 * k)]); { const P = cup(0.66).map(([x, y]) => at(x, y, 0.05)), c = at(9, 13.9, 0.05), id = m.id(); for (let i = 0; i < P.length; i++) m.tri(c, P[i], P[(i + 1) % P.length], { ...NIGHT, id }); }
}
// ржавчина — точкой, а не штрихом: эмаль гладкая, ржа рыхлая; снизу поднимается пятнами, у углов выше; от козырька, витрины и щели стекает до середины. Номер — того же листа: это сама краска сошла, а не заплата легла
function rust(m, id, k = 1) {
  const at = FACE(0, 0), o = { tone: 0.1 * k, code: C.GROUND, emis: 0, id }, mid = { tone: 0.3 * k, code: C.GROUND, emis: 0, id };
  for (const [x, rx, ry, q] of [[-11, 1.25, 4.6, 1], [-5.6, 2.9, 0.8, 2], [4.5, 1.7, 2.8, 3], [8.3, 2.6, 1.1, 4], [13.5, 2.5, 5.2, 6]]) { blot(m, at, x, foot + 1 + ry * 0.62, rx, ry, q, mid, 0.03, 13); if (ry > 1) blot(m, at, x + 0.2, foot + 1 + ry * 0.4, rx * 0.6, ry * 0.5, q + 9, o, 0.05, 10); }
  for (const [x, y, l, w, c] of [[-10.5, 44.7, 19, 0.95, 1], [-9.55, 44.6, 9, 0.5, 0], [3.7, 44.8, 11.5, 0.62, 1], [13.95, 44.9, 25, 1.05, 1], [13.1, 44.7, 10, 0.5, 0], [3.85, 31, 7.5, 0.4, 0], [13.4, 17.6, 6, 0.5, 0], [6.1, 17.6, 4, 0.36, 0], [9.3, 12, 4.4, 0.6, 0]]) strip(m, at, [[x, y], [x + 0.12, y - l * 0.35], [x - 0.06, y - l * 0.7], [x + 0.05, y - l]], u => w * (1 - 0.8 * u), c ? mid : o, 0.04);
}
// бока — то же: издали, с площади, автомат виден углом, и белым холодильником его делал как раз левый бок; у правого снизу стоит чужой короб — там одни потёки. x — вправо, если смотреть на этот бок
function rustSides(m, id, k = 1) {
  const o = { tone: 0.1 * k, code: C.GROUND, emis: 0, id }, mid = { tone: 0.3 * k, code: C.GROUND, emis: 0, id }, at = s => (x, y, n) => { const zf = belly(y) - rc, zq = back(y) + rb, z = s < 0 ? x : -x; return hull(s < 0 ? 5 + cl((z - zq) / (zf - zq)) : 1 + cl((zf - z) / (zf - zq)), y, n); };
  for (const [s, L, S] of [[-1, [[-12.6, 1.9, 6.4, 3], [-7.6, 3.4, 2.2, 5], [-2.4, 1.7, 8, 7]], [[-10.6, 45.5, 22, 1.2], [-5.2, 44, 13, 0.8], [-13.4, 44, 9, 0.6]]], [1, [], [[2.6, 45, 20, 1], [13.2, 44, 12, 0.7]]]]) {
    for (const [x, rx, ry, q] of L) { blot(m, at(s), x, foot + 1 + ry * 0.62, rx, ry, q, mid, 0.03, 11); blot(m, at(s), x + 0.2, foot + 1 + ry * 0.4, rx * 0.6, ry * 0.5, q + 9, o, 0.05, 8); }
    for (const [x, y, l, w] of S) strip(m, at(s), [[x, y], [x + 0.14, y - l * 0.35], [x - 0.08, y - l * 0.7], [x + 0.05, y - l]], u => w * (1 - 0.8 * u), mid, 0.04);
  }
}
// копоть: короб с именем горел изнутри, с обоих концов. По стеклу она легла рваным краем — крайние буквы закрыты наполовину, слово под ней читается (looks.js:266: «Под копотью — „ОБМЕН“»); через раму языки лижут купол и плечи
export function soot(m, id) {
  const o = { tone: 0.03, code: C.GROUND, emis: 0, id }, lift = y => (y < 51.45 ? 0.82 : 0.07), glass = (x, y) => [x, y, F(x, y) + 0.3], on = (x, y) => { const w = W(y) - 0.5, q = xc + cl(x - xc, -w, w); return [q, y, F(q, y) + lift(y)]; };
  for (const [s, L] of [[-1, [[-6.9, 47.7], [-6.1, 48.3], [-5.6, 48], [-5, 49.1], [-4.5, 48.8], [-3.9, 50], [-3.4, 49.8], [-2.9, 51]]], [1, [[11.6, 47.3], [10.9, 48.2], [10.4, 47.9], [9.8, 49.1], [9.4, 48.8], [8.9, 50.1], [8.4, 50], [8, 51]]]]) for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], P = [glass(a[0], a[1]), glass(b[0], b[1]), glass(b[0], 51), glass(a[0], 51)]; m.poly(s < 0 ? P : P.reverse(), o); }
  // языки: [откуда, докуда, ширина у корня]; к острию сходят по дуге
  for (const [a, b, w] of [[[-3.5, 50.4], [-2.7, 53.1], 1.3], [[-5.1, 50.2], [-4.9, 53.5], 2.5], [[-6.7, 49.3], [-7.4, 52.5], 2], [[-7.1, 47.6], [-8.9, 50.3], 1.3], [[8.5, 50.5], [8.1, 52.9], 1.2], [[10.1, 50.1], [10.5, 53.4], 2.6], [[11.5, 48.9], [12.6, 52], 1.9], [[11.9, 47], [13.5, 49.5], 1.1]]) {
    const N = 6, P = Array.from({ length: N + 1 }, (_, i) => { const u = i / N; return [mix(a[0], b[0], u * u) + 0.2 * Math.sin(u * 6 + a[0]), mix(a[1], b[1], u)]; }), h = u => w / 2 * (1 - u ** 1.6) * (1 + 0.22 * Math.sin(u * 9 + a[0])) + 0.03;
    for (let i = 0; i < N; i++) { const [p, q] = [P[i], P[i + 1]], e = [h(i / N), h((i + 1) / N)]; m.quad(on(p[0] - e[0], p[1]), on(p[0] + e[0], p[1]), on(q[0] + e[1], q[1]), on(q[0] - e[1], q[1]), o); }
  }
}
const bk = (x, y, n = 0) => [x, y, zb - 0.04 - n];
// дверца мастера на спине: шов и две петли
export function door(m, k = 1) {
  const ln = { ...T(0.05), id: m.id() }, seam = (x0, y0, x1, y1, w, h) => m.quad(bk(x1 + w, y0), bk(x0, y0), bk(x0, y1 + h), bk(x1 + w, y1 + h), ln);
  for (const y of [18, 42.5]) seam(-9.4, y, 14.1, y, 0, 0.16); for (const x of [-9.4, 14.1]) seam(x, 18, x, 42.5, 0.16, 0); for (const y of [20.4, 36]) m.box(14, y, zb - 0.5, 15.1, y + 3.2, zb, T(0.5 * k)); return ln;
}
// кольцо глазка в n граней; L — [радиус, вынос]…, между соседними — краска из inks
const collar = (m, n, L, inks) => { const Q = L.map(([r, d]) => Array.from({ length: n + 1 }, (_, i) => [hx - Math.sin(i / n * TAU) * r, hy + Math.cos(i / n * TAU) * r, zb - d])); inks.forEach((o, j) => { const q = { id: m.id(), ...o }; for (let i = 0; i < n; i++) m.quad(Q[j][i], Q[j][i + 1], Q[j + 1][i + 1], Q[j + 1][i], q); }); };
// бока: справа жалюзи; сзади — дверца мастера, петли, кольцо глазка, отведённая заслонка и то, что протёрли, пока смотрели; шнур с вилкой лежит на земле
function sides(m, g, back0, k = 1) {
  { const x = xc + hw, o = { ...T(0.62 * k), id: m.id() }, d = { ...T(0.06), id: m.id() }; for (let i = 0; i < 6; i++) { const y = 8 + i * 2.1; m.quad([x + 0.03, y, -4.2], [x + 0.03, y, -12.4], [x + 0.03, y + 1.1, -12.4], [x + 0.03, y + 1.1, -4.2], d); m.quad([x + 0.75, y + 0.45, -4], [x + 0.75, y + 0.45, -12.6], [x + 0.03, y + 1.5, -12.6], [x + 0.03, y + 1.5, -4], o); } }
  const ln = door(m, k);
  // змеевик, как у холодильника: одна трубка туда и обратно
  { const P = []; for (let i = 0; i < 6; i++) { const y = 6.6 + i * 1.75, s = i % 2 ? 1 : -1, a = xc - s * 9.4, b = xc + s * 9.4; P.push([a, y, zb - 0.6], [b, y, zb - 0.6]); if (i < 5) P.push([b + s * 0.75, y + 0.88, zb - 0.6]); } m.tube(P, 0.24, 4, { ...T(0.6 * k), id: m.id() }); for (const x of [-4.6, 2.4, 9.3]) m.tube([[x, 5.4, zb - 0.28], [x, 16.6, zb - 0.28]], 0.16, 3, { ...T(0.24 * k), id: ln.id }); }
  // кольцо глазка: латунь, край вытерт лбами добела, и краска вокруг стёрта до металла; заслонка-капля отведена в сторону, да так и осталась
  collar(m, 16, [[hr + 0.62, 0], [hr + 0.42, 0.36], [hr + 0.06, 0.34], [hr, 0]], [T(0.34 * k), T(0.97), T(0.3)]);
  { const n = 22, P = i => { const a = i / n * TAU, c = Math.cos(a), b = Math.sin(a), q = 1 + 0.07 * Math.sin(a * 2 + 1.1) + 0.06 * Math.sin(a * 5) + 0.1 * (hh(i % n, 4, 19) - 0.5); return [0.5, 1.05 * q, 1.75 * q].map((e, j) => bk(hx - c * (hr + e), hy + b * (hr + e) + [0, 0.25, 0.55][j], 0.01 * (2 - j))); }; for (let i = 0; i < n; i++) { const A = P(i), B = P(i + 1); m.quad(A[0], A[1], B[1], B[0], { ...T(0.98 * k), id: back0 }); m.quad(A[1], A[2], B[2], B[1], { ...T(0.62 * k), id: back0 }); } }
  m.push().move(hx, hy + 2.5, zb - 0.5).rotZ(1.95); { const o = { ...T(0.5 * k), id: m.id() }, c = Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * Math.PI * 1.35; return [-Math.sin(a) * 1.3, -2.4 - Math.cos(a) * 1.3, 0]; }); m.poly([[0.36, 0.3, 0], ...c, [-0.36, 0.3, 0]].reverse(), o); } m.pop();
  // шнур: из-под дверцы на землю, петлёй; вилка — двумя штырями вверх. В сеть автомат не включён
  { const G = (x, z) => g(x, z) + 0.34, P = [[11.6, 5.6, zb - 0.1], [11.9, 4.6, zb - 1.2], [12.6, G(12.6, -19) + 0.1, -19], [15, G(15, -22.6), -22.6], [11.4, G(11.4, -25.4), -25.4], [7, G(7, -23.4), -23.4], [6.6, G(6.6, -20.4) + 0.2, -20.4], [10.4, G(10.4, -20.8) + 0.5, -20.8], [15.6, G(15.6, -25.6), -25.6], [18.2, G(18.2, -28.4), -28.4]], e = P[P.length - 1]; m.tube(spline(P, 2), 0.27, 4, T(0.1));
    m.push().move(e[0], e[1] + 0.25, e[2]).rotY(2.35).rotX(-0.2); m.tube([[0, 0, 0], [0, 0, 1], [0, 0, 1.7], [0, 0, 2.7]], u => [0.34, 0.5, 0.98, 1][Math.round(u * 3)], 6, { ...T(0.34), cap: true }); for (const s of [-1, 1]) m.tube([[s * 0.5, 0, 2.7], [s * 0.5, 0, 4.1]], 0.17, 4, { ...BONE, cap: true }); m.pop(); }
}

// ── НЕПОДВИЖНОЕ ──
export function buildVending(m, g = () => 0, opt = {}) {
  m.push().rotZ(VM.LEAN); const id = m.idc + 1; body(m); chrome(m); signbox(m); screen(m); showcase(m); tray(m); column(m); rust(m, id); rustSides(m, id + 1); soot(m, id); sides(m, (x, z) => g(x, z) - x * VM.LEAN, id + 1); TOWN_INK.vending(m, { top: TOP, face: FACE, xc });
  m.quad([hx + 4.6, hy - 4.6, -0.5], [hx - 4.6, hy - 4.6, -0.5], [hx - 4.6, hy + 4.6, -0.5], [hx + 4.6, hy + 4.6, -0.5], { ...DAY, id: m.id() });                                     // день за лесом: издали из глазка видно только его
  m.pop(); bike(m, g); if (!opt.live) { crank(m, 2.2); chain(m, 0, 1); m.push().rotZ(VM.LEAN); wheelOn(m, 0, -1); apple(m, 0, 0); m.pop(); }
  return m;
}
// колесо на экране — то же, что под странником: его угол; справа мериты
function wheelOn(m, a, n, dim = 0) {
  const { x, y, r, at } = SCREEN, o = { tone: 1, code: dim ? 0 : C.SCREEN, emis: 0, id: m.id() }, P = (q, k) => at(x + Math.cos(q) * k, y + Math.sin(q) * k, 0.07), N = 20; for (let i = 0; i < N; i++) { const u = i / N * TAU, v = (i + 1) / N * TAU; m.quad(P(u, r - 0.42), P(u, r), P(v, r), P(v, r - 0.42), o); m.quad(P(u, 0.25), P(u, 0.62), P(v, 0.62), P(v, 0.25), o); }
  for (let i = 0; i < 5; i++) { const q = a + i / 5 * TAU, e = 0.15 / (r - 0.4), s = 0.15 / 0.6; m.quad(P(q - s, 0.6), P(q - e, r - 0.4), P(q + e, r - 0.4), P(q + s, 0.6), o); }
  for (let i = 0; i < 5; i++) { const y0 = 36 + i * 1.3, on = i < n, c = [[0.3, y0], [1.3, y0], [1.3, y0 + 0.85], [0.3, y0 + 0.85]].map(p => at(p[0], p[1], 0.07)); m.quad(...c, on ? o : { ...T(0.3), id: o.id }); }
}
const CORE = [[0.06, -0.8], [0.34, -0.92], [0.7, -0.62], [0.95, -0.08], [1.03, 0.36], [0.9, 0.74], [0.56, 0.9], [0.26, 0.76], [0.04, 0.58]].map(p => p.map(v => v * FRUIT.r));
// яблоко: зажато между спиралью и стеклом; roll_ — на сколько повёрнуто, sq — скрипнуло по стеклу
function apple(m, turn, shake) {
  const { row, col, r, y } = FRUIT, x = COLS[col], yb = SHELF[row], zl = F(-3, yb) - 0.9; coil(m, x, yb + 1.72, -4.9, zl - 0.1, 1.58, 2.3, 1.1 - turn, { ...T(0.9), id: m.id() }, 12, 0.15);
  m.push().move(x + 0.06 * shake, yb + y, zl - 0.42 + 0.02 * shake); m.push().rotZ(0.42 - turn).rotX(0.5); { const red = { tone: 1, code: C.CINNABAR, emis: 0, id: m.id() }; m.loft(CORE.map(([q, h]) => m.ring(12, h, q)), red); m.poly(m.ring(8, 0.79 * r, 0.3 * r), { ...NIGHT, tone: 0, code: C.NIGHT, id: red.id }); } m.tube([[0, 0.62 * r, 0], [0.1, 1.05 * r, 0.05], [0.42, 1.5 * r, 0.1]], 0.12, 4, { ...BONE, cap: true }); m.pop();
  const P = (a, b) => { const c = Math.cos(b), q = r * 1.07; return [Math.sin(a) * c * q, Math.sin(b) * q, Math.cos(a) * c * q]; }, arcOn = (L, w, o) => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, d] = L[i + 1], e = w * Math.sin(Math.PI * (i + 0.2) / (L.length - 0.6)), f = w * Math.sin(Math.PI * (i + 1.2) / (L.length - 0.6)); m.quad(P(a - e, b), P(a + e, b), P(c + Math.max(0, f), d), P(c - Math.max(0, f), d), o); } };
  arcOn([[-0.92, 0.0], [-0.86, 0.26], [-0.7, 0.5], [-0.46, 0.66]], 0.09, { ...BONE, id: m.id() }); const d = { tone: 0, code: C.NIGHT, emis: 0, id: m.id() }; for (const [a, b] of [[1.02, 0.5], [0.8, 0.28], [0.56, 0.1]]) arcOn([[a * 0.5, -0.86], [a * 0.95, -0.55], [a * 1.15, -0.2], [a * 1.12, b - 0.12]], 0.035, d); m.pop();      // блик — от неба, тень — от полки
}

// ── ЖИВОЕ ── педали: пока рядом никого — крутятся ровно, по полоборота в секунду; подошёл — докручиваются сами, тяжёлая педаль перевешивает, качается и встаёт внизу. F — нажал: полтора оборота и мерит.
// Без странника мериты дошли до четырёх и ждут: до еды всегда не хватает одного. Пятый — спираль делает оборот, яблоко вместе с ней, мериты сгорают. См. п. 1
export const RIDE = { NEAR: 84, FAR: 130, CAD: 3.1, PUSH: 0.85, PAY: [0.9, 1.5, 3.1, 5.7], BIRD, FLY, BY: 60 };                          // PAY: загорелся пятый, спираль пошла, встала, мериты догорели — по одному в полсекунды
export const vendState = tk => ({ on: hh(Math.floor(Math.max(0, tk) / 7), 3, 523) > 0.05 });                                // изредка экран проваливается (игра: draw_vending)
export function pedal(mem, tk, D = 1e9, deed = Infinity) {
  const dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.3); mem.tk = tk;
  if (mem.a === undefined) Object.assign(mem, { a: -Math.PI / 2, w: 0, n: 4, by: D > RIDE.NEAR, push: 0, pay: 1e9, got: 1e9, d: 0, age: Infinity }); if (mem.by && !dt && !mem.w) mem.w = RIDE.CAD;
  if (D < RIDE.NEAR) mem.by = false; else if (D > RIDE.FAR) mem.by = true;
  mem.hit = deed < 0.6 && deed < mem.age - 1e-4; mem.age = deed; if (mem.hit) { mem.push = RIDE.PUSH; mem.got = 0; }
  mem.pay += dt; const was = mem.got; mem.got += dt; mem.merit = was < 0.8 && mem.got >= 0.8 && mem.pay > RIDE.PAY[3] && mem.n < 5; if (mem.merit && ++mem.n === 5) mem.pay = 0;
  if (mem.n === 5 && mem.pay >= RIDE.PAY[3]) mem.n = 0; if (mem.by && mem.pay > 30 && mem.n < 4) { mem.n++; mem.pay = 22; }
  for (let left = dt; left > 1e-6; left -= 1 / 60) { const h = Math.min(left, 1 / 60); let f = mem.by && !(mem.push > 0) ? 2.4 * (RIDE.CAD - mem.w) : -0.3 * mem.w - 1.5 * Math.cos(mem.a) - 0.22 * Math.sign(mem.w) * Math.min(1, Math.abs(mem.w) * 6); if (mem.push > 0) { f = 6 * (RIDE.CAD * 2.1 - mem.w); mem.push -= h; } mem.w += f * h; mem.a += mem.w * h; mem.d += mem.w * h * 2.6; }
  mem.pull = cl(Math.abs(mem.w) / 3); mem.turn = mem.pay < RIDE.PAY[2] ? smooth((mem.pay - RIDE.PAY[1]) / (RIDE.PAY[2] - RIDE.PAY[1])) * TAU : 0;
  mem.lit = mem.n === 5 && mem.pay > RIDE.PAY[2] ? Math.max(0, 5 - Math.floor((mem.pay - RIDE.PAY[2]) / 0.5)) : mem.n; return mem;
}
// ── слышно ── звено цепи о звезду; реле — мерит; мотор спирали; яблоко по стеклу
const TICK = [0.07, b => b.hit(1, [[1650, 0.7, 0.012], [2900, 0.6, 0.009], [4700, 0.35, 0.005], [620, 0.4, 0.01]], 0.5).grit(0.25, 3, 1500, 4200, 0.6, 0.02, 0.004)], RELAY = [0.5, b => b.hit(0.8, [[430, 0.7, 0.02], [1150, 0.6, 0.01], [2600, 0.4, 0.006]], 0.9).hit(0.5, [[1320, 1, 0.16], [2640, 0.35, 0.09]], 0.5, 0.05)];
const MOTOR = [1.75, b => b.rub(0.7, [[118, 1, 0.02], [236, 0.6, 0.014], [590, 0.35, 0.008], [1240, 0.2, 0.004]], u => 70 + 46 * Math.sin(Math.PI * u), 1.6, 0, u => Math.sin(Math.PI * u) ** 0.3).grit(0.2, 26, 900, 3600, 0.7, 1.5)], SQUEAK = [0.5, b => b.rub(1, [[1480, 1, 0.012], [2230, 0.7, 0.009], [3350, 0.4, 0.006]], u => 260 + 320 * u, 0.34)];

// живое — тремя частями, каждая на своей высоте: горят они порознь (models.js lives) — колесо с меритами уходит, когда срез дошёл до экрана, яблоко (и лес за глазком) — до его полки, шатун с цепью — последним. S — где сейчас педали: вместе (liveVending) счёт один на всех, порознь — у каждой свой, и расходиться им не с чего
const rideOf = (mem, tk, E) => pedal(mem, tk, Math.hypot((E.x ?? 0) - xc, (E.z ?? 60) + 8), E.deed), rearOf = E => (E.z ?? 60) < zb, far3 = E => Math.hypot((E.x ?? 0) - BK.bb[0], (E.z ?? 60) - 2), hushed = E => E.seam || E.paper;
export function liveWheel(m, tk, E = {}, g, mem = {}, S = rideOf(mem, tk, E)) {
  if (!rearOf(E) || E.rest) { m.push().rotZ(VM.LEAN); if (vendState(tk).on || E.calm) wheelOn(m, S.a, S.lit); m.pop(); }
  const was = mem.lit0 ?? S.lit; mem.lit0 = S.lit; if (hushed(E)) return;
  if (S.merit) sound(E, 'vm-merit', RELAY, -3, 1, { R: 130, lv: 0.045, rate: 1 + 0.06 * S.n }); if (S.lit < was) sound(E, 'vm-tick', TICK, -3, 1, { R: 130, lv: 0.05, rate: 0.7 });
}
export function liveFruit(m, tk, E = {}, g, mem = {}, S = rideOf(mem, tk, E)) {
  const x = E.x ?? 0, z = E.z ?? 60, rear = rearOf(E); m.push().rotZ(VM.LEAN); if ((!rear || E.rest) && far3(E) < 200) apple(m, S.turn, S.turn > 0.1 && S.turn < TAU - 0.1 && !E.calm ? Math.sin(tk * 0.9) : 0); if (E.rest || (rear && Math.hypot(x - hx, z - zb) < RIDE.BY)) outside(m, EYELET, tk / 60, birdAt(tk / 60), E.calm); m.pop();
  const b = Math.floor(tk / 60 / RIDE.BIRD), new_ = mem.b !== undefined && b !== mem.b; mem.b = b; if (S.n !== 5) mem.ran = mem.sq = false; if (hushed(E)) return; if (new_) chirp(E, hx, zb);
  if (S.n === 5 && S.pay >= RIDE.PAY[1] && !mem.ran) { mem.ran = true; sound(E, 'vm-motor', MOTOR, -3, 1, { R: 150, lv: 0.05 }); } if (S.n === 5 && S.turn > 4 && !mem.sq) { mem.sq = true; sound(E, 'vm-apple', SQUEAK, -3, 1, { R: 110, lv: 0.03 }); }
}
export function liveCrank(m, tk, E = {}, g, mem = {}, S = rideOf(mem, tk, E)) {
  const D = far3(E), near = D < 200; crank(m, S.a, !near); if (near) chain(m, S.d, S.pull);
  const k = Math.floor(S.a / (TAU / 9)), tick = mem.k !== undefined && k !== mem.k; mem.k = k; if (tick && D < 150 && !hushed(E)) sound(E, 'vm-tick', TICK, BK.bb[0], BK.z, { R: 150, lv: 0.02 + 0.012 * S.pull, rate: 0.94 + 0.1 * roll(k % 17, 3) });
}
export function liveVending(m, tk, E = {}, g = () => 0, mem = {}) { const S = rideOf(mem, tk, E); liveCrank(m, tk, E, g, mem, S); liveWheel(m, tk, E, g, mem, S); liveFruit(m, tk, E, g, mem, S); }

// ── ВБЛИЗИ ── капли шва и искры от него, звезда на стекле против яблока, головки винтов, огрызок в лотке
export function closeVending(m) {
  m.push().rotZ(VM.LEAN); room(m, EYELET); const at = FACE(0, 0);
  // кольцо вблизи — кругом, а не гранями
  collar(m, 36, [[hr + 0.66, 0], [hr + 0.43, 0.39], [hr * 0.97 + 0.06, 0.37], [hr * 0.97, 0], [hr * 1.3, -0.5]], [T(0.34), T(0.97), T(0.3), LIGHT]);
  // шов чешуёй: капля легла на каплю; вокруг — брызги
  SEAM(15).forEach(([x, y], i) => { const o = { ...T(i % 3 ? 0.9 : 0.6), id: m.id() }, r = 0.5 + 0.12 * hh(i, 1, 31); m.poly(Array.from({ length: 8 }, (_, q) => at(x + Math.cos(q / 8 * TAU) * r * 0.72, y + Math.sin(q / 8 * TAU) * r, 1.02 + 0.006 * i)), o); });
  { const o = { ...T(0.12), id: m.id() }; for (let i = 0; i < 18; i++) { const a = hh(i, 2, 31) * TAU, q = 1.1 + 2 * hh(i, 3, 31); blot(m, at, 9 + Math.cos(a) * q * 1.5, 20.6 + Math.sin(a) * q * 0.9, 0.09 + 0.07 * hh(i, 5, 31), 0.1, i, o, 0.66, 5); } }
  // звезда в углу стекла: пробовали достать
  { const o = { ...BONE, id: m.id() }, c = [1.1, 30.3], ray = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + 0.3 * hh(i, 1, 61), l = (0.9 + 2.2 * hh(i, 2, 61)) * (1.5 + Math.cos(a - 3.9)), b = a + 0.3 * (hh(i, 3, 61) - 0.5); return [[c[0] + Math.cos(a) * 0.2, c[1] + Math.sin(a) * 0.2], [c[0] + Math.cos(a) * l * 0.5, c[1] + Math.sin(a) * l * 0.5], [c[0] + Math.cos(b) * l, c[1] + Math.sin(b) * l]]; }); for (const r of ray) strip(m, at, r, u => 0.11 * (1 - 0.7 * u), o, -0.18); for (let i = 0; i < 9; i++) if (i % 3) strip(m, at, [ray[i][1], ray[(i + 1) % 9][1]], 0.06, o, -0.18); }
  { const o = { ...T(0.9), id: m.id() }, pts = []; for (const y of [8, 20, 31, 41]) pts.push([-9.5, y], [14.1, y]); for (const x of [-8, 0, 8]) pts.push([xc + x, 46]); for (const [x, y] of pts) blot(m, at, x, y, 0.24, 0.24, Math.round(x * 3 + y), o, 0.1, 6); }
  { m.push().move(0.6, TRAY[2] + 0.5, -1.2).rotY(0.6).rotZ(1.3); m.lathe([[0.1, -0.95], [0.5, -0.8], [0.24, -0.3], [0.22, 0.3], [0.48, 0.75], [0.12, 0.9]], 7, { ...T(0.5), smooth: true }); m.tube([[0, 0.9, 0], [0.16, 1.5, 0]], 0.06, 3, T(0.1)); m.pop(); }
  m.pop(); return m;
}
