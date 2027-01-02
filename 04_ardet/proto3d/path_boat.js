// ═══════════════════════════════════════
// ЛОДКА НА ДРОВА — путь «Унесённый огонь», станция «Головня с общего очага» (кольцо 1, запад, у мостика). Огонь привезли на лодке, и живёт он тем, на чём приехал: борт
// снимают по доске и подкладывают в горшок, который из лодки так и не вынули. Обратно не уплыть: река здесь восемь единиц шириной, лодка — тридцать восемь.
//   На деле: уходя основывать колонию, грек брал головню с очага родного города и от неё зажигал огонь на новом месте (Prytaneion, Hestia). Что города начинались с
//   сожжённых кораблей, рассказывали о Скионе, Сегесте и Риме. Массалию на западе основали фокейцы около 600 года до н. э.; лодка сшитая, как марсельские находки. Горшок
//   у переселенцев и медленное скармливание — наш домысел: в преданиях корабли сжигают разом.
//   Лодка тает от прихода к приходу, с носа, — при страннике не меняется ничего. Последней стоит корма: четыре ребра и штевень вокруг углей и две доски с глазами, которые
//   никто не жжёт. Это рука и глаза — из чего сделан сам странник, когда вернётся в горящий городок и разожмёт кулак (ember.js). Мир этого не называет.
//   Штевни — та же лира, что рога черепа над костром, впятеро крупнее (models.js bullSkull). Доску с глазом каждый раз кладут наверх.
// Оси: x — вдоль лодки, корма слева (−x), нос справа; y — вверх; z — раскрытый борт, к тропе и к городку. Черновик и кадры — проба помощника 28.12.
// ═══════════════════════════════════════
import { hh, TAU, BONE, NIGHT, RED_S, CANDLE, T } from './inks.js';
import { breathAt, emberLit } from '../src/render/breath.js';
import { burnMem } from './burn.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const HULL = { BEAM: 19, NEAR: [-40, -29, -18, -7, 5, 17, 28.5, 39], POT: [-23.5, 0.5], STRAKES: 6, PILE: [9, 32] };
const beam = x => HULL.BEAM * Math.pow(Math.max(0, 1 - Math.abs(x / 52) ** 2.5), 0.72);
const keelY = x => 1.4 + 7.4 * Math.abs(x / 50) ** 3;
const sheerY = x => 18.6 + (x < 0 ? 13 : 9.5) * Math.abs(x / 50) ** 2.2;
const RAKE = 10;                                                                              // насколько верх борта у штевней уходит дальше киля
// точка обшивки: t — от киля (0) до кромки борта (1) и выше (голое ребро, верхушка внутрь); sd — борт (+1 — к дороге); off — наружу
const skin = (x, t, sd, off = 0, curl = 0.34) => { const th = t * Math.PI / 2, b = beam(x) + off, h = sheerY(x) - keelY(x), q = t > 1 ? 1 - curl * ((t - 1) / 0.45) ** 1.6 : 1; return [x + Math.sign(x) * RAKE * Math.abs(x / 50) ** 3 * Math.min(1, (1 - Math.cos(Math.min(1, t) * Math.PI / 2))) ** 0.6, keelY(x) + h * (1 - Math.cos(th)) ** 0.92 + (off < 0 ? -off * 0.3 * (1 - Math.min(1, t)) : 0), sd * b * Math.sin(th) ** 0.86 * q]; };
const tOf = k => 0.1 + k * 0.9 / HULL.STRAKES;
// пояс обшивки k (0 — у киля, 5 — под кромкой) борта sd от x0 до x1; cut — у какого конца свежий светлый срез (−1, 1, 0)
function strake(m, k, sd, x0, x1, tone, cut = 0) {
  const n = Math.max(2, Math.round((x1 - x0) / 5.6)), t0 = tOf(k), t1 = tOf(k + 1), id = m.id(), idi = m.id(), A = [], B = [];
  for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); A.push(skin(x, t0, sd, 0.55)); B.push(skin(x, t1, sd, 0.55)); }
  const O = { ...T(tone), id }, I = { ...T(0.15), id: idi };
  // гладкой полосой: свет идёт вдоль пояса без ступенек; снаружи — своя краска, внутри — тёмная
  const out = A.map((a, i) => (sd > 0 ? [B[i], a] : [a, B[i]])), inn = A.map((_, i) => { const x = mix(x0, x1, i / n), a = skin(x, t0, sd, -0.05), b = skin(x, t1, sd, -0.05); return sd > 0 ? [a, b] : [b, a]; });   // толщина доски — 0,6
  m.loft(out, { ...O, open: true }); m.loft(inn, { ...I, open: true });
  // шов: лодка сшита, стежки наискось
  const sid = m.id(); for (let x = x0 + 1.6; x < x1 - 1; x += 3.1) { const p = skin(x, t1 - 0.035, sd, 0.68), q = skin(x + 0.9, t1 + 0.03, sd, 0.68), p2 = skin(x + 0.55, t1 - 0.035, sd, 0.68), q2 = skin(x + 1.45, t1 + 0.03, sd, 0.68); sd > 0 ? m.quad(p, p2, q2, q, { ...BONE, id: sid }) : m.quad(p2, p, q, q2, { ...BONE, id: sid }); }
  // срез — светлый: толщина доски 1,3
  if (cut) { const x = cut < 0 ? x0 : x1, a = skin(x, t0, sd, 0.6), b = skin(x, t1, sd, 0.6), c = skin(x, t1, sd, -0.9), d = skin(x, t0, sd, -0.9), id2 = m.id(), P = [a, b, c, d]; m.poly(P, { ...T(1), id: id2 }); m.poly(P.slice().reverse(), { ...T(1), id: id2 }); }
}
// ребро: брусок по сечению от киля до t1; soot — нутро в копоти; curl — насколько верхушка загнута внутрь
function rib(m, x, sd, t1, w = 1.5, soot = false, curl = 0.34) {
  const n = Math.max(5, Math.round(t1 * 8)), id = m.id(), O = { ...T(0.86), id }, S = { ...T(0.5), id }, I = { ...T(soot ? 0.04 : 0.3), id: m.id() }; let was = null;
  for (let i = 0; i <= n; i++) {
    const t = 0.04 + (t1 - 0.04) * i / n, W = w * (1 - 0.3 * (i / n)), dp = 2.3 * (1 - 0.35 * (i / n)), in0 = sd < 0 ? 0.75 : 0.15, o = skin(x, t, sd, -in0, curl), q = skin(x, t, sd, -in0 - dp, curl), c = t > 1 ? (t - 1) / 0.45 : 0, y2 = q[1] - 1.2 * c;
    const cur = { oa: [x - W, o[1], o[2]], ob: [x + W, o[1], o[2]], ia: [x - W, y2, q[2]], ib: [x + W, y2, q[2]] };
    if (was) { const F = (a, b, c2, d, k) => (sd > 0 ? m.quad(a, b, c2, d, k) : m.quad(d, c2, b, a, k)); F(was.oa, was.ob, cur.ob, cur.oa, O); F(was.ib, was.ia, cur.ia, cur.ib, I); F(was.ob, was.ib, cur.ib, cur.ob, S); F(was.ia, was.oa, cur.oa, cur.ia, S); }
    was = cur;
  }
  const top = { ...T(0.95), id: m.id() }; sd > 0 ? m.quad(was.oa, was.ob, was.ib, was.ia, top) : m.quad(was.ia, was.ib, was.ob, was.oa, top);
}
// глаз корабля, как на афинских чашах и у триер: Q(u, v, z) — точка плоскости; u −1…1 вдоль, v −1…1 вверх, z — над ней. Белок — кость, обвод и зрачок — ночь, кольцо — киноварь
function shipEye(m, Q, brow = true) {
  // контур: внутренний угол (к носу, u = −1) вытянут в остриё, наружный — короче
  const lid = (k, e) => Array.from({ length: 9 }, (_, i) => { const u = -1 + 2 * i / 8; return [u * e, k * (u < 0 ? (1 - Math.abs(u)) ** 0.72 * (1 + 0.42 * Math.abs(u)) : (1 - u * u) ** 0.62)]; });
  const shape = (e, k) => [...lid(-k, e), ...lid(k, e).reverse().slice(1, -1)], ring = (r, z) => Array.from({ length: 14 }, (_, i) => Q(0.1 + Math.cos(i / 14 * TAU) * r * 0.44, Math.sin(i / 14 * TAU) * r, z));
  m.poly(shape(1, 1).map(([u, v]) => Q(u, v, 0.1)), { ...NIGHT, id: m.id() }); m.poly(shape(0.86, 0.78).map(([u, v]) => Q(u, v, 0.16)), { ...BONE, id: m.id() });
  m.poly(ring(0.82, 0.22), { ...NIGHT, id: m.id() }); m.poly(ring(0.7, 0.28), { ...RED_S, id: m.id() }); m.poly(ring(0.4, 0.34), { ...NIGHT, id: m.id() });
  if (brow) { const id = m.id(), B = i => { const u = -0.7 + 1.7 * i / 8; return [u, 1.16 + 0.3 * Math.sin(Math.PI * (i / 8) ** 0.8)]; }; for (let i = 0; i < 8; i++) { const [u, v] = B(i), [u2, v2] = B(i + 1), w = 0.13 * Math.sin(Math.PI * (0.15 + 0.7 * i / 8)), w2 = 0.13 * Math.sin(Math.PI * (0.15 + 0.7 * (i + 1) / 8)); m.quad(Q(u, v - w, 0.1), Q(u2, v2 - w2, 0.1), Q(u2, v2 + w2, 0.1), Q(u, v + w, 0.1), { ...NIGHT, id }); } }
}
const potProf = [[0, 0], [3.4, 0.3], [5.7, 3.0], [6.2, 5.6], [5.4, 8.2], [4.6, 9.3], [5.3, 10.5]];
const potR = y => { for (let i = 1; i < potProf.length; i++) if (y <= potProf[i][1]) return mix(potProf[i - 1][0], potProf[i][0], (y - potProf[i - 1][1]) / (potProf[i][1] - potProf[i - 1][1])); return 5.3; };
// горшок: лепной, с отогнутым венчиком и ушком; в стенке к дороге три косые щели (две прямые читались бы глазами зверя); крышка сдвинута
function pot(m) {
  m.lathe(potProf, 14, { smooth: true, ...T(0.34), hatch: 'ring', id: m.id() });
  m.lathe([[5.3, 10.5], [4.5, 10.3], [4.3, 9.0]], 14, { smooth: true, ...T(0.12), id: m.id() });
  m.tube([[-5.9, 8.4, -1], [-8.2, 8.2, -1.4], [-8.0, 5.0, -1.4], [-6.1, 3.9, -1]], 0.62, 5, { ...T(0.4), id: m.id() });
  m.push().move(-3.6, 10.7, -1.8).rotZ(0.16);
  m.lathe([[5.6, 0], [5.0, 1.3], [3.1, 2.6], [1.1, 3.1], [0.9, 3.8], [1.4, 4.7], [0, 5.3]], 14, { smooth: true, ...T(0.44), hatch: 'ring', id: m.id() }); m.poly(m.ring(14, 0, 5.6, 5.6).reverse(), { ...T(0.08), id: m.id() }); m.pop();
  return m;
}
// угли: в горле — месяцем из-под крышки, в стенке — три косые щели; b — вдох 0…1
function coals(m, b, tk = 0) {
  m.poly(m.ring(14, 9.0, 4.4, 4.4), { ...CANDLE, id: m.id() }); const id = m.id();
  for (let i = 0; i < 7; i++) if (!emberLit(tk, i, 5, 0)) { const a = hh(i, 1, 4) * TAU, r = 1.1 + 2.5 * hh(i, 2, 4), s = 0.55 + 0.5 * hh(i, 5, 4), x = Math.sin(a) * r, z = Math.cos(a) * r; m.poly([[x - s, 9.15, z + s * 0.7], [x + s, 9.15, z + s * 0.4], [x + s * 0.7, 9.15, z - s * 0.8], [x - s * 0.8, 9.15, z - s * 0.6]], { ...NIGHT, id }); }
  const sid = m.id(); for (const [a0, h0, h1] of [[-0.92, 3.4, 7.0], [-0.56, 2.7, 7.9], [-0.2, 2.9, 7.2]]) { const n = 4, H = h0 + (h1 - h0) * (0.72 + 0.28 * b), P = i => { const y = mix(h0, H, i / n), a = a0 + 0.34 * (y - h0) / 5; return [a, y]; };
    for (let i = 0; i < n; i++) { const [a, y] = P(i), [a2, y2] = P(i + 1), w = 0.058 * Math.sin(Math.PI * (0.12 + 0.76 * i / n)) + 0.018, w2 = 0.058 * Math.sin(Math.PI * (0.12 + 0.76 * (i + 1) / n)) + 0.018, q = (an, yy) => { const r = potR(yy) + 0.12; return [Math.sin(an) * r, yy, Math.cos(an) * r]; }; m.quad(q(a - w, y), q(a + w, y), q(a2 + w2, y2), q(a2 - w2, y2), { ...CANDLE, id: sid }); } }
}
// где кончается лодка к носу на каждой ступени: 0 — вся; дальше её едят с носа, последней стоит корма: четыре ребра и штевень — ладонь с большим пальцем
const REACH_X = [70, 70, 24, -1, -1];
function hull(m, g, st, tilt) {
  const [px, pz] = HULL.POT, end = REACH_X[st]; m.push().rotZ(tilt);                          // лодка лежит по склону: корма выше
  // киль со штевнями — одной кривой: та же лира, что у рогов черепа над костром городка
  const stern = (st < 4 ? [[-46.5, 54.5], [-53.5, 50], [-58.6, 42.5]] : [[-54.6, 47.6], [-58.6, 42.5]]).concat([[-61.2, 33], [-59.8, 22.5], [-54.6, 13.4], [-47, 7.4], [-38, 3.8]]), bow = [[38, 4.0], [47, 7.6], [54.5, 13.5], [59.5, 22], [61.8, 32], [61, 41], [57.5, 47.5]];
  const line = end > 60 ? [...stern, [-22, 1.4], [0, 0.9], [22, 1.5], ...bow] : [...stern, [-22, 1.4], [mix(-22, end, 0.55), 1.0], [end, 1.0]];
  m.sweep(line.map(([x, y]) => [x, y, 0]), u => { const e = Math.min(u, end > 60 ? 1 - u : 1); return [1.5 + 0.7 * clamp(e * 8, 0, 1), 1.25 + 1.0 * clamp(e * 7, 0, 1)]; }, 6, { ...T(0.62), fine: 2, cap: 'ab', id: m.id() });
  if (end < 60) { const id = m.id(), q = [[end + 0.05, -1.2, -1.9], [end + 0.05, -1.2, 1.9], [end + 0.05, 3.2, 1.9], [end + 0.05, 3.2, -1.9]]; m.poly(q.slice().reverse(), { ...T(1), id }); m.poly(q, { ...T(1), id }); }   // свежий срез киля
  if (st < 3) for (const [ex, ey, w] of [[-40.5, 48.5, 0.9], [-41.5, 57, 0.9], [-47.5, 62.5, 0.8]]) m.sweep([[-57.8, 43.5, 0], [mix(-56, ex, 0.4), mix(49, ey, 0.55), 0], [ex, ey, 0]], u => [0.8, w * (1.4 - 0.9 * u)], 5, { ...T(0.7), fine: 3, cap: 'ab', id: m.id() });   // перья кормы
  // рёбра: четыре кормовых — толще, выше, загнуты внутрь: указательный, средний, безымянный, мизинец
  HULL.NEAR.forEach((x, i) => { if (x > end) return; const fist = i < 4, e = Math.abs(x / 50), hot = Math.abs(x - px) < 20; if (st < 4) rib(m, x, -1, st >= 2 ? 1.24 - 0.2 * e : 1.03, 1.5, hot); rib(m, x, 1, fist ? [1.24, 1.47, 1.5, 1.36][i] : 1.3 - 0.3 * e, fist ? 1.95 : 1.45, hot, fist ? 0.5 : 0.3); });
  // обшивка: ближний борт — три нижних пояса в носу; дальний — цел, потом до половины, потом ничего
  for (let k = 0; k < HULL.STRAKES; k++) {
    const to = st === 0 ? 51 : st === 1 ? 24 - k * 3.4 : st === 2 ? (k < 3 ? -2 - k * 4 : null) : null;
    if (to !== null) strake(m, k, -1, -51, to, 0.3 + 0.1 * (k % 2) + 0.05 * hh(k, 3, 1), to < 51 ? 1 : 0);
    if (st === 0 && k < 3) strake(m, k, 1, [8.5, 13, 21][k], 51, 0.36 + 0.1 * ((k + 1) % 2), -1);
  }
  if (st === 0) for (const x of [22.7, 33.7]) { const b = beam(x) - 2.6; m.box(x - 2.4, 14.2, -b, x + 2.4, 15.4, b, { ...T(0.4), id: m.id() }); }      // банки
  for (const z of [-4.2, 0, 4.2]) m.box(px - 13, 3.2, z - 1.8, px + 13, 4.0, z + 1.8, { ...T(0.26), id: m.id() });                                   // настил под горшком
  for (const [x, sd] of [[31, 1], [-45, 1], [26, -1], [-6, -1], [-34.5, -1]]) if (x < end && !(st >= 3 && sd < 0)) { const p = skin(x, 0.62, sd, 0.6); m.tube([[x - 3, g(x - 3, sd * 31) - 0.6 - (x - 3) * Math.sin(tilt), sd * 31], [p[0], p[1], p[2]], [p[0] + 0.9, p[1] + 4.6, p[2]]], 0.75, 5, { ...T(0.55), cap: true, id: m.id() }); }     // подпорки
  if (st === 0) shipEye(m, (u, v, z) => skin(35 - u * 5.6, 0.62 + v * 0.17, -1, z + 0.72));      // второй глаз — ещё на борту, у носа
  m.pop();
  // поленница из той же обшивки: доски короткие, по краям дырки от шва, срез светлый
  const [bx, bz] = HULL.PILE, gy = g(bx, bz), lay = [4, 4, 3, 2, 0][st];
  const plank = (x, y, z, ry, L, w, tone) => { m.push().move(x, y, z).rotY(ry); m.box(-L / 2, 0, -w / 2, L / 2, 1.2, w / 2, { ...T(tone), id: m.id(), skip: 'lr' }); const ce = { ...T(1), id: m.id() }; m.quad([-L / 2, 0, -w / 2], [-L / 2, 0, w / 2], [-L / 2, 1.2, w / 2], [-L / 2, 1.2, -w / 2], ce); m.quad([L / 2, 0, w / 2], [L / 2, 0, -w / 2], [L / 2, 1.2, -w / 2], [L / 2, 1.2, w / 2], ce);
    const id = m.id(); for (const s of [-1, 1]) for (let q = -L / 2 + 1.3; q < L / 2 - 0.6; q += 2.1) { const c = s * (w / 2 - 0.8); m.quad([q, 1.26, c + 0.3], [q + 0.6, 1.26, c + 0.3], [q + 0.6, 1.26, c - 0.3], [q, 1.26, c - 0.3], { ...NIGHT, id }); } m.pop(); };
  for (let j = 0; j < lay; j++) for (let i = 0; i < 2; i++) (j & 1) ? plank(bx + (i ? 4.8 : -4.8), gy + j * 1.25, bz, Math.PI / 2 + (hh(i, j, 3) - 0.5) * 0.12, 15, 5.2, 0.42 + 0.14 * hh(i, j, 5)) : plank(bx, gy + j * 1.25, bz + (i ? 4.6 : -4.6), (hh(i, j, 7) - 0.5) * 0.12, 17, 5.0, 0.46 + 0.14 * hh(i, j, 9));
  // глаз — кусок борта: две доски, ещё сшитые, шов идёт через зрачок. Его не жгут: он всегда сверху. С первой ступени рядом лежит и второй
  const eye = (x, y, z, ry, flip) => { m.push().move(x, y, z).rotY(ry);
    for (const s of [-1, 1]) { const L = 21 - (s > 0 ? 1.6 : 0), z0 = s > 0 ? 0.1 : -4.9, z1 = s > 0 ? 4.9 : -0.1; m.box(-L / 2, 0, z0, L / 2, 1.2, z1, { ...T(0.6 + 0.05 * s), id: m.id(), skip: 'lr' }); const ce = { ...T(1), id: m.id() }; m.quad([-L / 2, 0, z0], [-L / 2, 0, z1], [-L / 2, 1.2, z1], [-L / 2, 1.2, z0], ce); m.quad([L / 2, 0, z1], [L / 2, 0, z0], [L / 2, 1.2, z0], [L / 2, 1.2, z1], ce); }
    { const id = m.id(); for (const c of [-4.2, 4.2]) for (let q = -8.6; q < 8.6; q += 2.1) m.quad([q, 1.26, c + 0.3], [q + 0.6, 1.26, c + 0.3], [q + 0.6, 1.26, c - 0.3], [q, 1.26, c - 0.3], { ...NIGHT, id }); }
    if (flip) shipEye(m, (u, v, h) => [u * 7.6, 1.2 + h, v * 3.0], false); else shipEye(m, (u, v, h) => [-u * 7.6, 1.2 + h, -v * 3.0], false);
    // шов: волос по стыку; в зрачке он светлый. Стежки — мимо радужки, чтобы глаз остался глазом
    { const id = m.id(), lo = m.id(), pu = m.id(), c = flip ? 0.76 : -0.76; m.quad([-9.6, 1.6, 0.1], [9.6, 1.6, 0.1], [9.6, 1.6, -0.1], [-9.6, 1.6, -0.1], { ...NIGHT, id: lo }); m.quad([c - 1.2, 1.63, 0.1], [c + 1.2, 1.63, 0.1], [c + 1.2, 1.63, -0.1], [c - 1.2, 1.63, -0.1], { ...BONE, id: pu });
      for (let q = -8.9; q < 9.2; q += 1.95) { if (Math.abs(q + 0.1 - c) < 3.1) continue; m.quad([q - 0.32, 1.64, 0.8], [q, 1.64, 0.8], [q + 0.52, 1.64, -0.8], [q + 0.2, 1.64, -0.8], { ...(Math.abs(q) > 7.4 ? BONE : NIGHT), id }); } }
    m.pop(); };
  if (st === 0) eye(bx + 0.6, gy + lay * 1.25, bz + 0.6, 0.2, false);
  else { eye(bx - 11.2, (lay ? gy : g(bx - 11.2, bz)) + lay * 1.25, bz + 0.4, 0.07, false); eye(bx + 11.4, (lay ? gy : g(bx + 11.4, bz)) + lay * 1.25, bz - 0.3, -0.05, true); }
}
// дымок: волос из-под крышки, выше — рвётся на чёрточки; гнётся по ветру
function smoke(m, tk, E) {
  const wx = (E && E.wx) || 0.4, wind = (E && E.wind) || 0.1, at = h => { const u = h / 74; return [2.2 + wx * (5 + 34 * wind) * u ** 1.5 + (Math.sin(h * 0.105 - tk * 0.026) * 3.4 + Math.sin(h * 0.047 - tk * 0.011 + 1) * 2.4) * u ** 0.8, 10.5 + h, 1.4 + Math.sin(h * 0.083 - tk * 0.019 + 2) * 2.4 * u]; }, id = m.id();
  for (let h = 0.4, k = 0; h < 74; k++) { const u = h / 74, len = 3.9 - 2.4 * u, gap = 0.7 + 3.4 * u, r = 0.13 + 0.34 * u; m.tube([at(h), at(h + len / 2), at(h + len)], v => r * (1 - 0.75 * Math.abs(2 * v - 1)), 3, { tone: 0.75, code: 0, emis: 0.2, id }); h += len + gap; }
}
// ── на месте ── повёрнута раскрытым бортом к городку и тропе, лежит по склону: корма выше
export const BOAT = { TURN: 2.531, NEAR: 120, FAR: 900, LAST: 4 };
const setOf = g => { const c = Math.cos(BOAT.TURN), s = Math.sin(BOAT.TURN), G = (x, z) => g(x * c + z * s, -x * s + z * c); return { G, tilt: Math.atan2(G(44, 0) - G(-44, 0), 88), sag: Math.min(G(0, 0), (G(-44, 0) + G(44, 0)) / 2) }; };
// сколько приходов позади — в браузере странника. Был у лодки ближе NEAR (seen) и ушёл — в следующий раз, когда мир собирают без него рядом, её на ступень меньше
const KEY = 'ardet3d_boat'; let mem = null;
export const boatMem = () => { if (!mem) { mem = { n: 0, seen: false }; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Number.isInteger(v.n) && v.n >= 0) mem = { n: Math.min(BOAT.LAST, v.n), seen: v.seen === true }; } catch (e) { /* не помнится — лодка целая */ } } return mem; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* не помнится */ } };
// последняя ступень — ладонь из рёбер вокруг углей: её видит только тот, кто уже разжал свою у горящего городка (слово автора 28.12 о руке с огнём)
export function boatStage(far) { const M = boatMem(); if (M.seen && far > BOAT.FAR && M.n < (burnMem.hand ? BOAT.LAST : BOAT.LAST - 1)) { M.n++; M.seen = false; save(); } return M.n; }
export const boatSeen = () => { const M = boatMem(); if (!M.seen) { M.seen = true; save(); } };
export function buildBoat(m, g, o = {}) { const { G, tilt, sag } = setOf(g); m.push().rotY(BOAT.TURN).move(0, sag, 0); hull(m, (x, z) => G(x, z) - sag, clamp(o.stage ?? boatStage(o.far ?? 0), 0, BOAT.LAST), tilt); m.pop(); return m; }
// горшок — своей вещью: лодка сгорит дотла, а глина останется стоять
// под ним — обугленный настил: пока лодка цела, его не видно, а сгорит она — горшок стоит на нём, а не в воздухе
export function buildBoatPot(m, g, o = {}) { const { tilt, sag } = setOf(g), [px, pz] = HULL.POT; m.push().rotY(BOAT.TURN).move(0, sag, 0).rotZ(tilt).move(px, 4.0, pz); if (o.hot) m.lathe([[6.4, -5.6], [5.9, -3.4], [4.6, -1.2], [3.6, -0.1]], 9, { ...T(0.08), id: m.id() }); pot(m); m.pop(); return m; }
export function liveBoat(m, tk, E, g) { const { tilt, sag } = setOf(g), [px, pz] = HULL.POT; if (!E.rest && Math.hypot(E.x, E.z) < BOAT.NEAR) boatSeen(); m.push().rotY(BOAT.TURN).move(0, sag, 0).rotZ(tilt).move(px, 4.0, pz); coals(m, breathAt(tk, 0), tk); smoke(m, tk, { wind: E.wind, wx: (E.wx || 0) * Math.cos(BOAT.TURN) }); m.pop(); }
// огонёк горшка в мерах места: [x, y, z]
export const BOAT_LAMP = (() => { const c = Math.cos(BOAT.TURN), s = Math.sin(BOAT.TURN), [x, z] = HULL.POT; return [x * c + z * s, 13, -x * s + z * c]; })();
export const BOAT_FEET = [[41, 29, 8], [30, 21, 12], [20, 14, 15], [9, 6, 17], [-2, -1, 18], [-12, -9, 17], [-23, -16, 15], [-34, -24, 11], [-42, -29, 7], [11, -31, 9]];
// держит только то, что осталось: борт сожжён — на его месте трава. Поленница (последний круг) лежит всегда; горшку — свой круг, он каменный
export const boatFeetOn = i => { if (i === BOAT_FEET.length - 1) return true; const [x, z] = BOAT_FEET[i]; return x * Math.cos(BOAT.TURN) - z * Math.sin(BOAT.TURN) < REACH_X[Math.min(boatMem().n, BOAT.LAST)] + 3; };
export const POT_FEET = [[+BOAT_LAMP[0].toFixed(1), +BOAT_LAMP[2].toFixed(1), 7]];
