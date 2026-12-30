// ═══════════════════════════════════════
// ВХОДЫ СО ДВОРА · «Бездна» (запад 7, ar_114). Служебная лестница во дворе гранд-отеля: вниз, к двери кухни. Канон тыла: «Со двора служебная лестница и бак для бумаги, полный черновиков. Вывозят по четвергам,
//   сдают в макулатуру». Лицо: «Ресторан работает, завтрак с семи. Одно окно горит до утра: там пишут против». Бездна здесь служебная: по этим ступеням каждый день носят завтрак.
//   Что откуда. Лондон, 1940-е. В 1941-м чугунные ограды срезали в лом — в камне остались пеньки, они целы по всей стране; куда делся чугун, спорят до сих пор. После войны на их место лондонские кварталы
//   поставили лишние носилки гражданской обороны: их наделали сотни тысяч, цельнометаллических, чтобы отмывать. Узнаются по изгибам у концов — это ножки; в Ламбете, Пекхэме и Дептфорде они ограды и сегодня.
//   Кромки ступеней и столбики побелены: в затемнение фонарей нет, а ходить надо — белили бордюры, столбы, деревья. Стены приямка — белый глазурованный кирпич, как в глубоких световых дворах: он гонит свет вниз.
//   У двери поднос с колпаком: выставлен, как выставляют за дверь номера.
//   Лестница поставлена поперёк стены, а не вдоль неё: так дверь внизу видна с шестидесяти единиц, а со двора в приямок вдоль стены не заглянуть. Над ней — та же доска с Адорно, что висела вместо меню.
//   Нажали: дверь подаётся, и сквозняк скатывает один черновик на ступень ниже — там он и останется.
//   После огня: бак пуст, связки сгорели, а что скатилось вниз — цело. Дверь уже подалась.
//   Наше: отель собирательный; ограды у спусков закон щадил — здесь срезали и её; побелка именно ступеней, носилки именно у приямка, поднос.
// Оси входа — waykit.js frame: +z — наружу, во двор, +x — вправо для стоящего лицом к лестнице; начало — на второй ступени, высота — земля в этой точке. До стены отеля — OFF.
// ═══════════════════════════════════════
import { T, NIGHT, BONE, TAU, roll, mix, smooth, cl, frame, feet, tray } from './waykit.js';
import { since, span, wad } from './way_yardkit.js';
import { hit, sound } from './roadkit.js';
import { creakOf, SHEET } from './soundgrain.js';

const OUT = [-0.98455, -0.1751], F = frame(OUT), WALL = [2919, 10010];
export const AB = { ALONG: -39, OFF: 62, TOP: 8, N: 12, RUN: 4.1, RISE: 2.5, HW: 11, LAND: 9, ROLL: 4 };
const at0 = F.world(AB.ALONG, AB.OFF); export const AT = [WALL[0] + at0[0], WALL[1] + at0[1]].map(v => +v.toFixed(1));
const { TOP, N, RUN, RISE, HW, LAND } = AB, YARD = TOP + 8, /* где кончается плита подхода */ LEN = N * RUN, DEEP = N * RISE, END = TOP - LEN - LAND, BACK = -AB.OFF, DW = 7, DH = 25.6, CW = 3.8;
// ступень под точкой: 0 — верхняя площадка двора; высота её
const stepAt = z => (z >= TOP ? 0 : cl(Math.floor((TOP - z) / RUN) + 1, 0, N)), stepY = z => -RISE * stepAt(z), stepZ = k => TOP - (k - 0.5) * RUN;
const IRON = T(0.1), PIPE = T(0.14), TILE = k => T(0.88 - k * 0.032);
// высота парапета у точки: по земле, но не ниже ступеней
const lip = (G, s, z) => Math.max(1.2, Math.max(G(s * (HW + CW), z), G(s * HW, z)) + 0.9);

// носилки на ребре: две длинные трубы с изгибами-ножками у концов, поперечины, сетка. От z0 к z1 на высоте y; ножками — наружу (s)
function stretcher(m, x, s, y, z0, z1) {
  const id = m.id(), o = { ...IRON, id }, H = 8, d = z1 - z0, sg = Math.sign(d), L = Math.abs(d), B = [[0, 0], [3.2, 0], [4.6, 2.3], [6.2, 2.3], [7.6, 0], [L - 7.6, 0], [L - 6.2, 2.3], [L - 4.6, 2.3], [L - 3.2, 0], [L, 0]];
  for (const h of [0, H]) m.tube(B.map(([u, k]) => [x + s * k, y + h, z0 + sg * u]), 0.42, 4, o);
  for (const u of [8.6, L - 8.6]) m.tube([[x, y, z0 + sg * u], [x, y + H, z0 + sg * u]], 0.36, 3, o);
  const mesh = { ...IRON, id }, a = 8.6, b = L - 8.6, st = 2.9, w = 0.13;                                                // сетка ромбом — лентами: она тоньше точки печати, и труба ей ни к чему
  for (let u = a - H + st / 2; u < b; u += st) for (const dir of [0, 1]) { const u0 = Math.max(a, u), u1 = Math.min(b, u + H), h0 = u0 - u, h1 = u1 - u; if (u1 - u0 < 0.8) continue; const p = [u0, u1].map((q, i) => [x, y + (dir ? H - (i ? h1 : h0) : (i ? h1 : h0)), z0 + sg * q]); m.quad([p[0][0], p[0][1] - w, p[0][2]], [p[1][0], p[1][1] - w, p[1][2]], [p[1][0], p[1][1] + w, p[1][2]], [p[0][0], p[0][1] + w, p[0][2]], mesh); }
}
// столбик с белым пояском затемнения
function post(m, x, y, z, h) { m.tube([[x, y, z], [x, y + h, z]], 0.62, 5, { ...IRON, cap: true }); m.tube([[x, y + h * 0.42, z], [x, y + h * 0.42 + 3, z]], 0.76, 5, { ...BONE, id: m.id() }); }

function pit(m, G) {
  // стены приямка: глазурованный кирпич рядами, к низу темнее
  for (const s of [-1, 1]) { const ids = [m.id(), m.id()], zs = [END, END / 2 + 2, TOP]; for (let k = 0; k < 11; k++) for (let j = 0; j < 2; j++) { const y1 = k ? 0.6 - k * 2.9 : 0.6, y0 = Math.max(-DEEP, 0.6 - (k + 1) * 2.9), P = [[s * HW, y0, zs[j]], [s * HW, y0, zs[j + 1]], [s * HW, k ? y1 : lip(G, s, zs[j + 1]) - 0.3, zs[j + 1]], [s * HW, k ? y1 : lip(G, s, zs[j]) - 0.3, zs[j]]]; m.poly(s > 0 ? P.reverse() : P, { ...TILE(k), id: ids[k & 1] }); }
    // парапет: плиты по земле; в нём — пеньки срезанной ограды
    const M = 6, id = [m.id(), m.id()], x0 = s * HW, x1 = s * (HW + CW); for (let k = 0; k < M; k++) { const a = mix(END - 4, YARD, k / M), b = mix(END - 4, YARD, (k + 1) / M), ya = lip(G, s, a), yb = lip(G, s, b), o = T(0.7 + 0.05 * (roll(k, s + 3) - 0.5), { id: id[k & 1] }), q = P => m.poly(s > 0 ? P : P.reverse(), o); q([[x0, ya, a], [x0, yb, b], [x1, yb, b], [x1, ya, a]]); q([[x0, ya - 1.5, a], [x0, yb - 1.5, b], [x0, yb, b], [x0, ya, a]]); q([[x1, -5, b], [x1, -5, a], [x1, ya, a], [x1, yb, b]]); if (k === M - 1) m.box(Math.min(x0, x1), -5, b - 0.1, Math.max(x0, x1), yb, b, { ...o, skip: 'lrbud' }); }
    const stub = { ...IRON, id: m.id() }; for (let z = END + 2.6; z < TOP - 1; z += 3.3) { const y = lip(G, s, z), x = s * (HW + 1.1); m.box(x - 0.32, y - 0.1, z - 0.32, x + 0.32, y + 0.45 + 0.35 * roll(z, s), z + 0.32, { ...stub, skip: 'd' }); } }
  // ступени: проступь стёрта, кромка побелена — посередине, где ставят ногу, белила сошли
  for (let k = 1; k <= N; k++) { const y = -k * RISE, z1 = TOP - (k - 1) * RUN, z0 = z1 - RUN, dk = k * 0.018, id = m.id(), white = { ...BONE, id };
    m.quad([-HW, y, z0], [-HW, y, z1], [HW, y, z1], [HW, y, z0], T(0.25 - dk * 0.4)); m.quad([-HW, y, z1], [HW, y, z1], [HW, y + RISE, z1], [-HW, y + RISE, z1], T(0.09));
    if (k < N) for (const s of [-1, 1]) { const a = s * (HW - 0.3), b = s * (2.1 + 2.2 * roll(k, s + 5)), x0 = Math.min(a, b), x1 = Math.max(a, b), c = b + s * 0.7; m.quad([x0, y + 0.03, z0 + 0.95], [x1, y + 0.03, z0 + 0.95], [x1, y + 0.03, z0], [x0, y + 0.03, z0], white); m.quad([x0, y - 0.62, z0 + 0.02], [x1, y - 0.62, z0 + 0.02], [x1, y + 0.03, z0 + 0.02], [x0, y + 0.03, z0 + 0.02], white); if (roll(k, s + 9) < 0.6) m.quad([c - 1.6 * s, y + 0.03, z0 + 0.6], [c - 1.1 * s, y + 0.03, z0 + 0.6], [c - 1.1 * s, y + 0.03, z0 + 0.1], [c - 1.6 * s, y + 0.03, z0 + 0.1], white); } }
  m.quad([-HW, -DEEP, END], [-HW, -DEEP, TOP - LEN], [HW, -DEEP, TOP - LEN], [HW, -DEEP, END], T(0.2));
  // подход: плита между бортами, от земли двора к верхней ступени; кромка побелена
  { const id = [m.id(), m.id()], n = 4, y = (x, k) => (k ? G(x, YARD) + 0.25 : 0.3); for (let i = 0; i < n; i++) { const a = mix(-HW, HW, i / n), b = mix(-HW, HW, (i + 1) / n); m.quad([a, y(a, 1), YARD], [b, y(b, 1), YARD], [b, y(b, 0), TOP], [a, y(a, 0), TOP], T(0.4, { id: id[i & 1] })); m.quad([a, -4, YARD], [b, -4, YARD], [b, y(b, 1), YARD], [a, y(a, 1), YARD], T(0.3, { id: id[i & 1] })); }
    m.quad([-HW, -RISE, TOP + 0.01], [HW, -RISE, TOP + 0.01], [HW, 0.3, TOP + 0.01], [-HW, 0.3, TOP + 0.01], T(0.13)); const w = { ...BONE, id: m.id() }; for (const [a, b] of [[-HW + 0.3, -2.8], [3.2, HW - 0.3]]) { m.quad([a, 0.36, TOP + 1], [b, 0.36, TOP + 1], [b, 0.34, TOP], [a, 0.34, TOP], w); m.quad([a, -0.35, TOP + 0.04], [b, -0.35, TOP + 0.04], [b, 0.34, TOP + 0.04], [a, 0.34, TOP + 0.04], w); } }
  // торец: кирпич по сторонам двери, перемычка, плита сверху; за дверью темно
  { const ids = [m.id(), m.id()], top = Math.max(1.4, G(0, END - 2) + 0.9); for (let k = 0; k < 11; k++) { const y1 = k ? 0.6 - k * 2.9 : 0.6, y0 = Math.max(-DEEP, 0.6 - (k + 1) * 2.9), o = { ...TILE(k), id: ids[k & 1] }; for (const s of [-1, 1]) if (y0 < -DEEP + DH + 1.6) m.quad([s > 0 ? DW + 0.9 : -HW, y0, END], [s > 0 ? HW : -DW - 0.9, y0, END], [s > 0 ? HW : -DW - 0.9, y1, END], [s > 0 ? DW + 0.9 : -HW, y1, END], o); else if (s > 0) m.quad([-HW, y0, END], [HW, y0, END], [HW, y1, END], [-HW, y1, END], o); }
    m.box(-HW - CW, top - 1.5, END - 4.4, HW + CW, top, END + 0.4, T(0.72)); m.box(-DW - 2, -DEEP + DH + 0.9, END - 0.4, DW + 2, -DEEP + DH + 3.1, END + 0.7, T(0.62));
    const fr = { ...T(0.3), id: m.id() }; for (const s of [-1, 1]) m.box(s > 0 ? DW : -DW - 0.9, -DEEP, END - 1.4, s > 0 ? DW + 0.9 : -DW, -DEEP + DH + 0.9, END + 0.5, fr); m.box(-DW, -DEEP + DH, END - 1.4, DW, -DEEP + DH + 0.9, END + 0.5, fr); m.box(-DW - 0.9, -DEEP, END - 1.2, DW + 0.9, -DEEP + 0.5, END + 1.6, T(0.6));
    m.quad([-DW, -DEEP, END - 9.6], [DW, -DEEP, END - 9.6], [DW, -DEEP + DH, END - 9.6], [-DW, -DEEP + DH, END - 9.6], NIGHT); for (const s of [-1, 1]) { const P = [[s * DW, -DEEP, END - 9.6], [s * DW, -DEEP, END - 1.4], [s * DW, -DEEP + DH, END - 1.4], [s * DW, -DEEP + DH, END - 9.6]]; m.poly(s < 0 ? P : P.reverse(), NIGHT); } m.quad([-DW, -DEEP + 0.02, END - 9.6], [-DW, -DEEP + 0.02, END - 1.2], [DW, -DEEP + 0.02, END - 1.2], [DW, -DEEP + 0.02, END - 9.6], T(0.08)); m.quad([-DW, -DEEP + DH, END - 1.4], [-DW, -DEEP + DH, END - 9.6], [DW, -DEEP + DH, END - 9.6], [DW, -DEEP + DH, END - 1.4], NIGHT);
    // дыра, пробитая в кирпиче под лоток: рваная, в неё он и уходит
    m.poly([[8.1, -8.4, END + 0.06], [9.4, -9.1, END + 0.06], [10.7, -8.2, END + 0.06], [10.9, -5.2, END + 0.06], [10.3, -2.6, END + 0.06], [8.9, -2.1, END + 0.06], [7.7, -3.4, END + 0.06], [7.6, -6.4, END + 0.06]], NIGHT); for (const [x, y, r] of [[8.6, -DEEP, 0.9], [9.8, -DEEP, 0.7], [7.9, -DEEP, 0.5]]) wad(m, x, y, END + 1.4 + r, r, x * 7, { ink: T(0.5) });
    tray(m, [[14.6, 35.5, BACK + 0.9], [14.6, top + 0.9, BACK + 0.9], [9.3, top + 0.7, END + 0.2], [9.3, top - 0.4, END + 1.3], [9.3, -4.4, END + 1.3], [9.3, -5.8, END - 3]], { up: [0, 0.707, 0.707], w: 1.75 }); }
  // перила вниз — по обеим стенам, на кронштейнах; ограда из носилок по краю
  for (const s of [-1, 1]) { const x = s * (HW - 1.3), y0 = 12.6, zb = TOP - LEN, r = [[x, y0 - 1.2, TOP + 3.4], [x, y0, TOP + 2.6], [x, y0, TOP], [x, y0 - DEEP, zb], [x, y0 - DEEP, END + 2.4]]; m.tube(r, 0.5, 5, { ...PIPE, id: m.id(), cap: true }); const br = { ...PIPE, id: m.id() }; for (const u of [0.02, 0.36, 0.7, 1]) { const z = mix(TOP, zb, u), y = mix(y0, y0 - DEEP, u); m.tube([[x, y - 0.4, z], [s * HW, y - 1.7, z]], 0.26, 3, br); }
    const X = s * (HW + 2.5), Z = [TOP - 0.3, TOP - 29.2, END - 1.2], Y = z => lip(G, s, z); for (const z of Z) post(m, X, Y(z) - 0.2, z, 14.4); for (let k = 0; k < 2; k++) stretcher(m, X, s, (Y(Z[k]) + Y(Z[k + 1])) / 2 + 5.2, Z[k] - 0.5, Z[k + 1] + 0.5); }
  // поднос у двери: колпак, чашка, салфетка комком
  m.push().move(-6.7, -DEEP, END + 5).rotY(0.3); { const id = m.id(); m.push().scale(1, 1, 0.8).lathe([[3.9, 0.1], [4.3, 0.5]], 14, { smooth: true, ...BONE }).pop(); m.push().scale(1, 1, 0.8).poly(m.ring(14, 0.42, 4), T(0.06)).pop(); m.push().move(-0.7, 0.45, 0).lathe([[2.5, 0], [2.5, 0.9], [2.2, 1.7], [1.4, 2.35], [0.5, 2.6], [0, 2.62]], 14, { smooth: true, ...BONE, id }).lathe([[0.3, 2.5], [0.55, 3], [0, 3.4]], 6, { smooth: true, ...NIGHT }).lathe([[2.56, 0.3], [2.56, 0.62]], 14, { smooth: true, ...NIGHT }).pop(); m.push().move(2.75, 0.5, 0.7).lathe([[0.4, 0], [0.72, 1]], 8, { smooth: true, ...BONE }).pop(); m.poly(m.ring(8, 1.42, 0.55).map(([x, y, z]) => [x + 2.75, y, z + 0.7]), NIGHT); } m.pop();
}
// бак — оцинкованный, с рёбрами и ручками; крышки нет: не закрылась бы. Бумага — отдельной строкой: она сгорит
const BIN = { x: 20.6, z: 5.4, r: 5.5, h: 12.6 };
function bin(m, G) {
  const y = G(BIN.x, BIN.z) - 0.2, id = m.id(), a = T(0.56, { id }), b = T(0.4, { id }); m.push().move(BIN.x, y, BIN.z);
  m.lathe([[BIN.r * 0.88, 0], [BIN.r * 0.9, 0.9], [BIN.r, BIN.h - 0.7], [BIN.r * 1.05, BIN.h - 0.6], [BIN.r * 1.05, BIN.h]], 16, { smooth: true, ...a, inks: (k, j) => (j === 1 && k & 1 ? b : j === 3 ? { tone: 0.8 } : a) }); m.lathe([[BIN.r * 1.02, BIN.h], [BIN.r * 0.95, BIN.h - 2.4]], 16, { smooth: true, ...T(0.08) }); m.poly(m.ring(16, BIN.h - 2.4, BIN.r * 0.95), NIGHT);
  m.lathe([[BIN.r * 0.965, BIN.h * 0.5], [BIN.r * 0.99, BIN.h * 0.5 + 2.6]], 16, { smooth: true, ...BONE });                       // поясок затемнения
  for (const s of [-1, 1]) m.tube([[s * BIN.r * 0.98, BIN.h * 0.86, -1.6], [s * (BIN.r + 1.5), BIN.h * 0.82, -1.4], [s * (BIN.r + 1.5), BIN.h * 0.82, 1.4], [s * BIN.r * 0.98, BIN.h * 0.86, 1.6]], 0.3, 4, IRON); m.pop();
}
// лист, исписанный и перечёркнутый: строки и черта, букв нет
function leaf(m, x, y, z, turn, tilt, seed) {
  const id = m.id(), P = [], w = 1.55, h = 2.2; m.push().move(x, y + 0.12, z).rotY(turn).rotX(tilt); const at = (u, v, n = 0) => [u * w, n + 0.5 * Math.pow(Math.abs(v), 2.4) * (0.4 + roll(seed)) + 0.3 * Math.max(0, u) * Math.max(0, v), v * h]; for (const [a, b] of [[-1, -0.35], [-0.35, 0.35], [0.35, 1]]) for (const [c, d] of [[-1, 0], [0, 1]]) m.quad(at(c, b), at(d, b), at(d, a), at(c, a), { ...BONE, id });
  const ink = { ...NIGHT, id }; for (let k = 0; k < 5; k++) { const v = -0.62 + k * 0.28, e = 0.45 + 0.35 * roll(seed, k); m.quad(at(-0.72, v + 0.06, 0.05), at(e, v + 0.06, 0.05), at(e, v, 0.05), at(-0.72, v, 0.05), ink); } for (const s of [-1, 1]) m.quad(at(-0.8, s * 0.66 + 0.06, 0.09), at(0.8, -s * 0.66 + 0.06, 0.09), at(0.8, -s * 0.66 - 0.06, 0.09), at(-0.8, s * 0.66 - 0.06, 0.09), ink); m.pop();
}
// бумага, что сгорит: гора в баке, связки к четвергу, верхние листы
function papers(m, G) {
  const y = G(BIN.x, BIN.z) + BIN.h - 1.6; for (let k = 0; k < 13; k++) { const a = k * 2.4, r = k < 7 ? 3.7 : k < 11 ? 2.3 : 1.2; wad(m, BIN.x + Math.sin(a) * r, y + (k < 7 ? 0 : k < 11 ? 2.2 : 4.1), BIN.z + Math.cos(a) * r, 1.9 + 0.5 * roll(k, 4), k * 5 + 2); }
  const tie = (x, z, yaw, w, h, d, y1) => { m.push().move(x, y1, z).rotY(yaw); const id = m.id(), s = { ...NIGHT, id: m.id() }; m.box(-w, 0, -d, w, h, d, { ...BONE, id }); for (let k = 1; k < h / 0.8; k++) for (const q of [-1, 1]) m.quad([-w, k * 0.8, q * (d + 0.03)], [w, k * 0.8, q * (d + 0.03)], [w, k * 0.8 + 0.16, q * (d + 0.03)], [-w, k * 0.8 + 0.16, q * (d + 0.03)], { ...NIGHT, id }); m.box(-w - 0.08, -0.05, -0.18, w + 0.08, h + 0.1, 0.18, s); m.box(-0.18, -0.05, -d - 0.1, 0.18, h + 0.1, d + 0.1, s); m.pop(); };
  const bx = BIN.x + 9.5, bz = BIN.z - 3.4, g0 = G(bx, bz) - 0.2; tie(bx, bz, 0.2, 2.3, 4.2, 3, g0); tie(bx + 0.3, bz + 0.2, 0.55, 2.2, 3.2, 3, g0 + 4.2); tie(bx + 5.2, bz + 1.8, -0.35, 2.3, 3.8, 3, G(bx + 5.2, bz + 1.8) - 0.2);
  for (const [x, z, r, s] of [[12.4, 19.4, 1.7, 41], [24, 13.4, 1.6, 47], [28.6, 10.4, 1.3, 44]]) wad(m, x, G(x, z), z, r, s); leaf(m, 5.6, 0.75, 12.6, 0.7, 0, 3); for (const [k, x, r, s] of [[1, 7.2, 1.7, 51], [2, -2.2, 1.5, 53]]) wad(m, x, -k * RISE, stepZ(k), r, s);
}
// что скатилось ниже огня — остаётся
function drafts(m) {
  for (const [k, x, r, s, dz = 0] of [[3, -7.4, 1.6, 61], [6, -5.2, 1.5, 68], [7, 6.4, 1.6, 70], [9, -1.8, 1.5, 74], [10, 7.6, 1.6, 76], [12, 3.4, 1.6, 80], [12, 7.8, 1.7, 84, -4.2], [12, 0.6, 1.3, 82, -5.4]]) wad(m, x, -k * RISE, stepZ(k) + dz, r, s);
  leaf(m, -3.6, -4 * RISE, stepZ(4), 0.35, 0.05, 6); leaf(m, 1.6, -8 * RISE, stepZ(8), -0.5, 0, 8);
}
const inYard = (m, g, fn) => { F.into(m); fn(m, (x, z) => g(...F.world(x, z))); m.pop(); return m; };
const build = (m, g, o = {}) => inYard(m, g, (q, G) => { pit(q, G); bin(q, G); drafts(q); if (o.hot) { door(q, AJAR); loose(q, 9); } }), buildPaper = (m, g) => inYard(m, g, papers);

// ── ответ ── дверь подаётся: 0,35–1,7 с; сквозняк шевелит листы, и один скатывается со ступени на ступень: 1,15–2,6 с
const AJAR = 0.62, X4 = 3.6;
export function draftAt(t) {                                                                 // где комок: z, высота над началом, оборот
  const k = AB.ROLL, z0 = stepZ(k) + 0.5, zE = TOP - k * RUN, z1 = stepZ(k + 1) - 0.2, y0 = -k * RISE, y1 = y0 - RISE; if (t < 1.15) return [z0 + (t > 0.7 ? 0.16 * Math.sin((t - 0.7) * 26) * span(t, 0.7, 1.1) : 0), y0, 0];
  const a = cl((t - 1.15) / 0.55, 0, 1), z = mix(z0, zE - 0.5, a * a), f = cl((t - 1.7) / 0.27, 0, 1), h = t > 1.97 ? 0.55 * Math.abs(Math.sin(cl((t - 1.97) / 0.4, 0, 1) * Math.PI)) * (1 - cl((t - 1.97) / 0.5, 0, 1)) : 0, e = cl((t - 1.7) / 0.85, 0, 1), zz = t < 1.7 ? z : mix(zE - 0.5, z1, 1 - (1 - e) * (1 - e));
  return [zz, t < 1.7 ? y0 : mix(y0, y1, f * f) + h, -(z0 - zz) * 0.55];
}
function door(m, a) {
  m.push().move(-DW, -DEEP, END - 0.9).rotY(a); const id = m.id(), w = 2 * DW, c = [w / 2, 18.6], n = 16, rim = (q, z) => Array.from({ length: n }, (_, k) => { const u = k / n * TAU; return [c[0] + Math.sin(u) * q, c[1] + Math.cos(u) * q, z]; }), A = rim(3.4, 0.14), B = rim(2.65, 0.14);
  m.box(0.1, 0.5, -0.9, w - 0.1, DH - 0.1, 0, T(0.2)); m.box(1, 1, 0, w - 1, 4.4, 0.16, T(0.62)); m.poly(rim(2.7, 0.06).reverse(), NIGHT); for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(A[j], A[k], B[k], B[j], { ...BONE, id }); }
  m.tube([[w - 2, 11.6, 0], [w - 2, 11.6, 0.9], [w - 2, 15.4, 0.9], [w - 2, 15.4, 0]], 0.3, 4, { ...BONE, id: m.id() }); m.pop();
}
const loose = (m, t) => { const [z, y, spin] = draftAt(t); wad(m, X4, y, z, 1.75, 57, { spin }); return z; };
function live(m, tk, E, g, mem) {
  const t = since(E), a = AJAR * (t < 0 ? 0 : span(t, 0.35, 1.7)) + (t > 1.7 ? 0.02 * Math.sin((t - 1.7) * 5) * Math.exp(-(t - 1.7) * 1.3) : 0); F.into(m); door(m, a); const z = loose(m, Math.max(0, t)); m.pop();
  if (!mem) return; if (t < 0) { mem.n = 0; return; } const n = t < 0.35 ? 0 : t < 1.2 ? 1 : t < 1.97 ? 2 : 3, say = (mem.n ?? n) < n && t < 4 ? n : 0; mem.n = n; if (!say) return;
  const [dx, dz] = F.world(0, END), [px, pz] = F.world(X4, z); if (say === 1) sound(E, 'кухня-дверь', creakOf('hinge', [16, 30, 12], 1.1), dx, dz, { R: 260, lv: 0.05 }); if (say === 2) sound(E, 'черновик', SHEET.turn || [0.3, b => b.hiss(0.5, 1800, 6200, 0.18, 0, 0.05, 1)], px, pz, { R: 160, lv: 0.05 }); if (say === 3) hit(E, 'shell', px, pz, { R: 140, lv: 0.03, rate: 0.6, soft: 3 });
}
// ── упоры ── парапеты, торец, бак, связки; ниже третьей ступени темно — туда ведёт само дело
const line = (x0, z0, x1, z1, r, n) => Array.from({ length: n }, (_, k) => [mix(x0, x1, k / (n - 1)), mix(z0, z1, k / (n - 1)), r]);
const FEET = feet(F, [...[-1, 1].flatMap(s => line(s * (HW + 2.4), END - 3, s * (HW + 2.4), TOP - 1.4, 4.4, 11)), ...line(-HW, END - 3, HW, END - 3, 4.4, 5), ...line(-7.4, TOP - 3 * RUN - 3.6, 7.4, TOP - 3 * RUN - 3.6, 3.4, 4), [BIN.x, BIN.z, 8.4]]), FEET_PAPER = feet(F, [[BIN.x + 9.6, BIN.z - 3.2, 5.6], [BIN.x + 14.6, BIN.z - 1.6, 5.4]]);
const P = (x, z) => F.world(x, z), floor = (x, z, g) => { const [u, v] = F.own(x, z); if (Math.abs(u) >= HW || v > YARD || v <= END) return undefined; return v <= TOP ? stepY(v) : mix(0.3, g(...F.world(u, YARD)) + 0.25, (v - TOP) / (YARD - TOP)); }, box = [P(-HW, YARD), P(HW, YARD), P(HW, END), P(-HW, END)], FB = [Math.min(...box.map(p => p[0])), Math.max(...box.map(p => p[0])), Math.min(...box.map(p => p[1])), Math.max(...box.map(p => p[1]))];
export const WAY = {
  rows: [['way_abyss', AT, { stone: true }, build, 1, [0, 0], FEET, [-70, 62, -46, 46], { live, lives: [], view: [120, 4], floor, floorBox: FB, holes: [['p', P(-HW - 1, YARD - 0.4), P(HW + 1, YARD - 0.4), P(HW + 1, END - 1), P(-HW - 1, END - 1)]] }],
    ['way_abyss_paper', AT, { of: 'way_abyss' }, buildPaper, 1, [0, 0], FEET_PAPER, null, {}]],
  door: { station: 'ar_114', thing: 'way_abyss', at: AT, out: OUT, steps: 12, how: 'stairs' } };
// для стенда форм: без поворота, на ровном
export const bench = m => { const G = () => 0; pit(m, G); bin(m, G); drafts(m); papers(m, G); return m; };
export const benchLive = (m, g, o) => { m.push().rotY(-Math.atan2(OUT[0], OUT[1])); live(m, 0, { deed: o.deed ?? Infinity }); m.pop(); return bench(m); };
