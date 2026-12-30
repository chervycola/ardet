// ═══════════════════════════════════════
// ВХОДЫ СО ДВОРА · крипта в саду обсерватории (север 4, ar_56). Канон тыла: «Под садом — второй замок, в земле: приборы ниже травы, от ветра. Камень на стройку островные крестьяне возят по барщине».
//   Стьернеборг Тихо Браге на Вене, восьмидесятые годы XVI века: приборы опущены в землю, чтобы их не качал ветер; над травой — только низкие крыши, у одних поворотные, у других — откидными щитами;
//   вниз ведут ступени; там же начали и подземный ход к Ураниборгу — не дорыли.
//   Что здесь. Каменное кольцо в снегу; воронкой, как в театре, — ступени кругом прибора: наблюдатель садился на ту, с которой видно. Крыша — конус из десяти щитов на петлях, на закрытых лежит снег.
//   Три откинуты к югу, над входом щит снят и брошен мостками. Из открытой половины поднимается дуга большой армиллы: полярная ось, лимб с делениями, два визира. Крыши чуть выше травы, дуга — выше крыш.
//   С гребня крипту видно сверху: откинутые щиты лежат лучами, а стебель у них — лоток; замок и звался Звёздным. После ответа лучом больше.
//   По трём верхним ступеням можно обойти прибор: дуга сжимается в черту и раскрывается снова.
//   Поодаль волокуша: на ней один тёсаный камень, перед ней лямки — на четверых. Барщина.
//   Кабельный лоток идёт от обсерватории через гребень прямо по снегу, в ворота и дальше вниз. Оправдания ему здесь нет.
//   Нажали: щит слева от входа поднимается, снег съезжает с него пластом, и щит ложится наружу. Свет доходит до ступеней.
//   После огня: дерево сгорело — стоят кольцо, ступени и дуга; камень лежит там, куда его довезли.
// Наше: число ступеней и щитов, их размер, конус; крест из колец армиллы заменён одним кругом — он читается издали. Щиты, спуск ступенями и начатый ход — по источнику; что ступени шли кругом, — по памяти о плане
//   крипт, источником не сверено.
// Оси входа — waykit.js frame: +z — наружу (запад), +x — вправо для стоящего лицом ко входу (юг, к обсерватории); начало — в воротах кольца, середина кольца — в (0, −R).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, NIGHT, BONE, TAU, roll, mix, smooth, cl, frame, feet, tray } from './waykit.js';
import { since, span, egg } from './way_yardkit.js';
import { hit, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';

const TW = frame([-0.189, -0.982]), WALL = [11630, 6284], c0 = TW.world(46, 73), CEN = [WALL[0] + c0[0], WALL[1] + c0[1]], OUT = TW.world(1, 0), F = frame(OUT);
export const SR = { R: 26, RI: 22.4, TOP: 6.4, N: 10, H: 10.4, RA: 3.6, RUN: 2.2, RISE: 2.35, K: 7, LAST: 9 };
const { R, RI, TOP, N, H, RA, RUN, RISE, K, LAST } = SR; export const AT = [CEN[0] + OUT[0] * R, CEN[1] + OUT[1] * R].map(v => +v.toFixed(1));
const A = k => k / N * TAU, HALF = Math.PI / N, Pt = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r - R], HY = TOP + 0.5, L0 = R - RA, SL = Math.hypot(L0, H), UP = Math.atan2(H, L0), W0 = R * Math.tan(HALF) * 0.985, W1 = RA * Math.tan(HALF) * 0.9;
const SNOW = (t = 0.9, id) => ({ tone: t, code: C.GROUND, emis: 0, id });
const quad = (m, P, o, s = 1) => m.poly(s > 0 ? P : P.slice().reverse(), o);

// ── щит ── трапеция на петлях по наружной кромке кольца: a — угол от лежачего внутрь (UP — закрыт, больше развёрнутого — лежит снаружи). snow — доля снега на нём, cut — на сколько пласт съехал к петлям
function shield(m, a, { snow = 0, slide = 0, seed = 0 } = {}) {
  m.push().rotX(a); const th = 0.75, id = [m.id(), m.id()], n = 3, X = (u, q) => mix(-1, 1, u) * mix(W0, W1, q);
  // доски сверху и снизу, кромки
  for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, o = T(0.34 + 0.05 * roll(k, seed), { id: id[k & 1] }); m.quad([X(u0, 0), 0, 0], [X(u1, 0), 0, 0], [X(u1, 1), 0, -SL], [X(u0, 1), 0, -SL], o); m.quad([X(u1, 0), -th, 0], [X(u0, 0), -th, 0], [X(u0, 1), -th, -SL], [X(u1, 1), -th, -SL], T(0.42 + 0.06 * roll(k, seed + 3), { id: id[k & 1] })); }
  const e = T(0.24); m.quad([-W0, -th, 0], [W0, -th, 0], [W0, 0, 0], [-W0, 0, 0], e); m.quad([W0, -th, 0], [W1, -th, -SL], [W1, 0, -SL], [W0, 0, 0], e); m.quad([-W1, -th, -SL], [-W0, -th, 0], [-W0, 0, 0], [-W1, 0, -SL], e); m.quad([W1, -th, -SL], [-W1, -th, -SL], [-W1, 0, -SL], [W1, 0, -SL], e);
  // поперечины изнутри, жиковина петли, кольцо
  for (const q of [0.1, 0.42, 0.74]) { const w = mix(W0, W1, q) - 0.5; m.box(-w, -th - 0.8, -SL * q - 0.75, w, -th, -SL * q + 0.75, { ...T(0.6), skip: 'u' }); } { const o = { ...T(0.08), id: m.id() }; for (const s of [-1, 1]) m.quad([s * W0 * 0.5 + 0.5, -th - 0.04, 0.3], [s * W0 * 0.5 - 0.5, -th - 0.04, 0.3], [s * W0 * 0.42 - 0.3, -th - 0.04, -6.4], [s * W0 * 0.42 + 0.3, -th - 0.04, -6.4], o); }
  if (snow > 0) { const id2 = m.id(), o = SNOW(0.92, id2), z = q => -SL * q * (1 - slide) + 0.2, h = 1.15 * snow, q0 = 0.03, q1 = 0.95, I = q => mix(W0, W1, q) - 0.75, J = q => I(q) - 0.55; const top = [[-J(q0), h, z(q0) - 0.6], [J(q0), h, z(q0) - 0.6], [J(q1), h, z(q1) + 0.5], [-J(q1), h, z(q1) + 0.5]], bot = [[-I(q0), 0.03, z(q0)], [I(q0), 0.03, z(q0)], [I(q1), 0.03, z(q1)], [-I(q1), 0.03, z(q1)]]; m.poly(top, o); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.quad(bot[k], bot[j], top[j], top[k], SNOW(0.7, id2)); } }
  m.pop();
}
const atShield = (m, k, fn) => { m.push().move(0, HY, -R).rotY(A(k)).move(0, 0, R); fn(); m.pop(); };
// откинутый щит лежит краем на снегу: угол — по земле под его концом
const lies = (G, k) => { const p = Pt(A(k), R + SL * 0.97, 0); return Math.PI + Math.asin(cl((HY - G(p[0], p[2]) - 0.7) / SL, -0.3, 0.5)); };

// ── кольцо и воронка ──
function ring(m, G, hot) {
  const n = 30, seg = k => [(k + 0.5) / n * TAU, (k + 1.5) / n * TAU], gate = k => { const u = (k + 1) / n * TAU, q = Math.min(u, TAU - u); return q < HALF * 1.02; }, ids = [m.id(), m.id(), m.id(), m.id()];
  for (let k = 0; k < n; k++) { const [a, b] = seg(k); if (!gate(k)) {
      const g = Math.min(G(...pt2(a, R)), G(...pt2(b, R))) - 1.4, ym = Math.max(g + 1, 2.6); m.quad(Pt(a, R, g), Pt(b, R, g), Pt(b, R, ym), Pt(a, R, ym), T(0.5 + 0.1 * roll(k, 1), { id: ids[k & 1] })); m.quad(Pt(a, R, ym), Pt(b, R, ym), Pt(b, R, TOP), Pt(a, R, TOP), T(0.56 + 0.1 * roll(k, 2), { id: ids[2 + ((k + (k & 2)) & 1)] }));
      m.quad(Pt(a, R + 0.5, TOP), Pt(b, R + 0.5, TOP), Pt(b, RI - 0.3, TOP), Pt(a, RI - 0.3, TOP), T(0.76, { id: ids[k & 1] })); m.quad(Pt(a, R + 0.5, TOP - 0.9), Pt(b, R + 0.5, TOP - 0.9), Pt(b, R + 0.5, TOP), Pt(a, R + 0.5, TOP), T(0.6, { id: ids[k & 1] }));
      m.quad(Pt(b, RI, -RISE), Pt(a, RI, -RISE), Pt(a, RI, TOP), Pt(b, RI, TOP), T(0.5 + 0.06 * roll(k, 5), { id: ids[k & 1] })); } }
  // ступени кругом: чем ниже, тем темнее; в середине — колодец
  for (let j = 1; j <= K; j++) { const y = -j * RISE, r0 = RI - (j - 1) * RUN, r1 = r0 - RUN, f = Math.max(0, 1 - j / (K + 1.6)), it = m.id(), ir = m.id(); for (let k = 0; k < n; k++) { const [a, b] = seg(k); m.quad(Pt(a, r0, y), Pt(b, r0, y), Pt(b, r1, y), Pt(a, r1, y), T(0.2 + 0.6 * f, { id: it })); if (j < K) m.quad(Pt(b, r1, y - RISE), Pt(a, r1, y - RISE), Pt(a, r1, y), Pt(b, r1, y), T(0.06 + 0.2 * f, { id: ir })); } }
  { const r = RI - K * RUN, y = -K * RISE, id = m.id(); for (let k = 0; k < 15; k++) { const a = (2 * k + 0.5) / n * TAU, b = (2 * k + 2.5) / n * TAU; m.quad(Pt(b, r, y - 26), Pt(a, r, y - 26), Pt(a, r, y), Pt(b, r, y), { ...NIGHT, id }); } m.poly(Array.from({ length: 15 }, (_, k) => Pt((2 * k + 0.5) / n * TAU, r, y - 26)), NIGHT); }
  // ворота: порог и два камня
  { const a = HALF * 1.02, y = 0.25; m.poly([Pt(-a, R + 0.6, y), Pt(0, R + 0.9, y), Pt(a, R + 0.6, y), Pt(a, RI, y), Pt(0, RI, y), Pt(-a, RI, y)], T(0.6)); m.quad(Pt(0, RI, -RISE), Pt(-a, RI, -RISE), Pt(-a, RI, y), Pt(0, RI, y), T(0.22)); m.quad(Pt(a, RI, -RISE), Pt(0, RI, -RISE), Pt(0, RI, y), Pt(a, RI, y), T(0.22)); m.quad(Pt(-a, R + 0.6, -2), Pt(a, R + 0.6, -2), Pt(a, R + 0.6, y), Pt(-a, R + 0.6, y), T(0.4));
    for (const s of [-1, 1]) { m.push().move(0, 0, -R).rotY(s * HALF * 0.86); m.taper(-1.6, RI - 0.6, 1.6, R + 1.2, -3, -1.4, RI - 0.4, 1.4, R + 1, TOP + 2.2, T(s < 0 ? 0.66 : 0.6)); m.box(-1.9, TOP + 2.2, RI - 0.9, 1.9, TOP + 3.2, R + 1.5, T(0.74)); if (!hot) m.taper(-1.8, RI - 0.8, 1.8, R + 1.4, TOP + 3.2, -1.1, RI, 1.1, R + 0.6, TOP + 4.3, SNOW(0.92, m.id())); m.pop(); } }
  // снег на кромке — где щит откинут
  if (!hot) { const id = m.id(); for (const [u, w] of [[0.7, 0.5], [1.35, 0.32], [2.02, 0.42], [2.3, 0.2]]) { const a = u - w / 2, b = u + w / 2, c = (a + b) / 2; m.poly([Pt(a, R + 0.2, TOP + 0.03), Pt(c, R + 0.5, TOP + 0.03), Pt(b, R + 0.2, TOP + 0.03), Pt(c, R - 1.4, TOP + 0.9)], SNOW(0.92, id)); m.poly([Pt(b, R + 0.2, TOP + 0.03), Pt(b, RI + 0.4, TOP + 0.03), Pt(c, RI, TOP + 0.03), Pt(a, RI + 0.4, TOP + 0.03), Pt(a, R + 0.2, TOP + 0.03), Pt(c, R - 1.4, TOP + 0.9)], SNOW(0.9, id)); } }
}
const pt2 = (a, r) => { const p = Pt(a, r, 0); return [p[0], p[2]]; };
// ── армилла ── круг склонений на полярной оси: ось смотрит на север, на высоту полюса (56°); круг повёрнут по часовому углу, чтобы его видели и от входа, и с гребня
const NORTH = F.own(0, -1), LAT = 55.9 / 180 * Math.PI, AX = [NORTH[0] * Math.cos(LAT), Math.sin(LAT), NORTH[1] * Math.cos(LAT)], E0 = (() => { const l = Math.hypot(AX[2], AX[0]); return [-AX[2] / l, 0, AX[0] / l]; })(), M0 = [E0[1] * AX[2] - E0[2] * AX[1], E0[2] * AX[0] - E0[0] * AX[2], E0[0] * AX[1] - E0[1] * AX[0]];
export const ARM = { r: 15.4, y: 1.6, turn: 0.62 };
function armilla(m) {
  const O = [0, ARM.y, -R], c = Math.cos(ARM.turn), s = Math.sin(ARM.turn), B = M0.map((v, i) => v * c + E0[i] * s), Nn = [AX[1] * B[2] - AX[2] * B[1], AX[2] * B[0] - AX[0] * B[2], AX[0] * B[1] - AX[1] * B[0]], P = (u, r, h) => O.map((v, i) => v + (AX[i] * Math.cos(u) + B[i] * Math.sin(u)) * r + Nn[i] * h), n = 48, w = 0.62, r0 = ARM.r - 1.5, r1 = ARM.r, id = m.id(), id2 = m.id(), lit = { ...BONE, id }, dim = T(0.5, { id: id2, emis: 0.12 });
  for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P(a, r0, w), P(a, r1, w), P(b, r1, w), P(b, r0, w), lit); m.quad(P(b, r0, -w), P(b, r1, -w), P(a, r1, -w), P(a, r0, -w), lit); m.quad(P(a, r1, -w), P(b, r1, -w), P(b, r1, w), P(a, r1, w), dim); m.quad(P(b, r0, -w), P(a, r0, -w), P(a, r0, w), P(b, r0, w), dim);
    const long = k % 4 === 0, t0 = r1 - (long ? 1.15 : 0.62), d = long ? 0.017 : 0.011, tick = { ...NIGHT, id }; for (const h of [w + 0.03, -w - 0.03]) quad(m, [P(a - d, t0, h), P(a - d, r1 - 0.08, h), P(a + d, r1 - 0.08, h), P(a + d, t0, h)], tick, h > 0 ? 1 : -1); }
  // ось, визиры, столб
  m.tube([O.map((v, i) => v - AX[i] * (ARM.r + 1.2)), O.map((v, i) => v + AX[i] * (ARM.r + 1.6))], 0.42, 5, { ...T(0.16), cap: true }); for (const u of [0.95, 0.95 + Math.PI]) { const q = P(u, r0 - 0.4, 0), d = P(u, r0 - 2.6, 0), e = Nn.map(v => v * 1.2); m.poly([q.map((v, i) => v - e[i]), q.map((v, i) => v + e[i]), d.map((v, i) => v + e[i]), d.map((v, i) => v - e[i])], { ...BONE, id: m.id() }); }
  { const low = O.map((v, i) => v - AX[i] * (ARM.r + 0.8)); m.push().move(low[0], 0, low[2]).lathe([[2.6, -K * RISE - 24], [2, low[1] - 0.2], [2.5, low[1] - 0.2], [2.5, low[1] + 0.9], [0, low[1] + 1]], 8, T(0.44)).pop(); }
}
// ── камень и волокуша ──
const SLED = { x: -19.5, z: 45, yaw: -0.16 };
const onSled = (m, G, fn) => { m.push().move(SLED.x, G(SLED.x, SLED.z), SLED.z).rotY(SLED.yaw); fn(); m.pop(); };
function block(m, G, hot) {
  onSled(m, G, () => { const y = hot ? -0.6 : 2.4, h = 6.5, X = 4, Z = 5.3, c = 0.55;      // тёсаный: по рёбрам — ленточка, поле — насечкой
    const face = (P, t, u, v, w, hh, nx, nz) => { const Q = (a, b, n) => [P[0] + u[0] * a + v[0] * b + nx * n, P[1] + v[1] * b, P[2] + u[2] * a + v[2] * b + nz * n], one = m.id(); m.quad(Q(0, 0, 0), Q(w, 0, 0), Q(w, hh, 0), Q(0, hh, 0), T(t, { id: one })); m.quad(Q(c, c, 0.02), Q(w - c, c, 0.02), Q(w - c, hh - c, 0.02), Q(c, hh - c, 0.02), T(t - 0.14, { id: m.id() })); };
    face([-X, y, Z], 0.72, [1, 0, 0], [0, 1, 0], 2 * X, h, 0, 1); face([X, y, -Z], 0.72, [-1, 0, 0], [0, 1, 0], 2 * X, h, 0, -1); face([X, y, Z], 0.66, [0, 0, -1], [0, 1, 0], 2 * Z, h, 1, 0); face([-X, y, -Z], 0.6, [0, 0, 1], [0, 1, 0], 2 * Z, h, -1, 0);
    m.quad([-X, y + h, Z], [X, y + h, Z], [X, y + h, -Z], [-X, y + h, -Z], T(0.78)); m.box(-1.3, y + h, -0.35, 1.3, y + h + 0.05, 0.35, { ...NIGHT, skip: 'd' }); if (!hot) m.poly([[-X + 0.3, y + h + 0.03, Z - 0.4], [-0.6, y + h + 0.5, Z - 1.4], [-0.8, y + h + 0.5, -Z + 2.2], [-X + 0.3, y + h + 0.03, -Z + 0.5]], SNOW(0.94, m.id())); }); }
function sled(m, G) {
  onSled(m, G, () => { const wood = T(0.36, { id: m.id() }); for (const s of [-1, 1]) m.tube([[s * 3.4, 1, 8.4], [s * 3.4, 0.9, -6.6], [s * 3.4, 1.8, -9.6], [s * 3.3, 4, -11.4]], 0.85, 5, { ...wood, id: m.id(), cap: true }); for (const z of [-5.4, 0.4, 6]) m.box(-4.6, 1.6, z - 0.8, 4.6, 2.5, z + 0.8, T(0.42)); m.box(-3.8, 3.2, -11.9, 3.8, 4.2, -10.9, T(0.42));
    { const rope = T(0.24, { id: m.id() }); m.tube([[-4.7, 2.2, 1.4], [-4.2, 9.1, 0.7], [0, 9.25, 0.2], [4.2, 9.1, -0.4], [4.7, 2.2, -1]], 0.2, 3, rope); for (const [x, z] of [[-4.9, -3], [4.9, 3.4]]) m.tube([[x, 2.4, z], [x * 1.03, 5.2, z]], 0.45, 4, { ...wood, id: m.id(), cap: true }); } });
  // лямки: по снегу, каждая — петлёй; брошены, где остановились
  const fr = frame([Math.sin(SLED.yaw), Math.cos(SLED.yaw)]), at = (x, z) => { const [u, v] = fr.world(x, z); return [SLED.x + u, SLED.z + v]; }, rope = T(0.2, { id: m.id() }); for (const [x0, x1, len, r, w] of [[-3, -7.4, 11.4, 2.1, 0.3], [-1, -2.6, 15.6, 2.2, -0.2], [1.2, 2.4, 12.6, 2, 0.4], [3, 7.2, 14.4, 2.2, -0.3]]) { const L = []; for (let k = 0; k <= 5; k++) { const u = k / 5; L.push([mix(x0, x1, smooth(u)) + 0.5 * Math.sin(u * 7 + x0), -11.4 - len * u]); } const [ex, ez] = L[5]; for (let k = 1; k <= 8; k++) { const a = k / 8 * TAU; L.push([ex + Math.sin(a) * r * 0.75 + w * Math.sin(a * 2), ez - r + Math.cos(a) * r]); } m.tube(L.map(([x, z], k) => { const [X, Z] = at(x, z); return [X, G(X, Z) + (k ? 0.28 : 3.6), Z]; }), 0.27, 3, rope); }
}
function grass(m, G) { const id = m.id(), o = T(0.16, { id }); for (let k = 0; k < 15; k++) { const a = 0.5 + k * 0.4 + 0.2 * roll(k, 3), r = R + 2.4 + 5 * roll(k, 5), [x, z] = pt2(a, r); if (Math.abs(x) < 9 && z > 0) continue; const y = G(x, z) - 0.3; for (let i = 0; i < 4; i++) { const u = roll(k, i + 9) * TAU, h = 3 + 3 * roll(k, i + 19), q = 0.5 + 1.1 * roll(k, i + 29); m.tri([x + Math.sin(u) * 0.2 - 0.12, y, z + Math.cos(u) * 0.2], [x + Math.sin(u) * 0.2 + 0.12, y, z + Math.cos(u) * 0.2], [x + Math.sin(u) * q, y + h, z + Math.cos(u) * q], o); } } }
// лоток — от обсерватории через гребень, по снегу в ворота и по ступеням в колодец, посередине, где ему и мешать. С её стороны крипты за гребнем не видно — виден он
const CABLE = [[61, 2.4], [53.4, 7], [46.8, 11], [40.4, 14.6], [34.6, 20], [28.8, 24.4], [22.6, 24.6], [16.8, 20.6], [12, 14.8], [8, 8.4], [4.8, 3.6]];
function cable(m, G) { const P = CABLE.map(([x, z], k) => [x, G(x, z) + (k ? 0.9 : 3.4), z]), low = -K * RISE; tray(m, [...P, [3, 1.15, 0], [2.4, 1.05, -3.7], [1.5, low + 1.1, RI - K * RUN - R + 0.3], [1.3, low - 20, RI - K * RUN - R - 1.2]], { up: [0, 0.8, 0.6], w: 1.35 }); }

const inYard = (m, g, fn) => { F.into(m); fn(m, (x, z) => g(...F.world(x, z))); m.pop(); return m; };
const build = (m, g, o = {}) => inYard(m, g, (q, G) => { ring(q, G, o.hot); armilla(q); block(q, G, o.hot); cable(q, G); });
const buildWood = (m, g, o = {}) => inYard(m, g, (q, G) => {
  for (let k = 1; k <= 3; k++) atShield(q, k, () => shield(q, lies(G, k), { seed: k * 7 })); for (let k = 4; k < LAST; k++) atShield(q, k, () => shield(q, UP, { snow: 1, seed: k * 7 })); if (o.hot) atShield(q, LAST, () => shield(q, lies(G, LAST), { seed: 63 }));
  q.push().move(-0.6, G(0, 2.6) + 1, 2.6).rotY(Math.PI + 0.05).rotX(Math.asin(cl((G(0, 27) - G(0, 2.6)) / SL, -0.2, 0.2))); shield(q, 0, { seed: 5 }); q.pop();   // щит над входом снят — мостки
  sled(q, G); grass(q, G); });

// ── ответ ── щит у входа: 0,3–2,0 с; снег съезжает на нём к петлям и падает у стены: 0,55–1,35
const state = { open: false };
function live(m, tk, E, g, mem) {
  // щит ждёт стоймя, пока из-под него не отойдут
  let t = since(E); if (mem && t >= 0) { const dt = cl((tk - (mem.tk ?? tk)) / 60, 0, 0.1), [ux, uz] = F.own(E.x || 0, E.z || 0), r = Math.hypot(ux, uz + R), da = Math.abs(Math.atan2(Math.sin(Math.atan2(ux, uz + R) - A(LAST)), Math.cos(Math.atan2(ux, uz + R) - A(LAST)))); mem.tk = tk; mem.wait = mem.wait || 0; if (t - mem.wait >= 0.95 && t - mem.wait < 1.08 && r > R - 2 && r < R + SL + 6 && da < HALF * 1.4) mem.wait += dt; t -= mem.wait; }
  state.open = t > 1.2; F.into(m); const G = (x, z) => g(...F.world(x, z)), a1 = lies(G, LAST), k = t < 0 ? 0 : t < 2 ? (q => q < 0.55 ? 0.42 * smooth(q / 0.55) * 1.0 + 0.1 * q : mix(0.475, 1, ((q - 0.55) / 0.45) ** 1.9))((cl((t - 0.3) / 1.7, 0, 1))) : 1, back = t > 2 ? 0.06 * Math.exp(-(t - 2) * 5) * Math.abs(Math.sin((t - 2) * 9)) : 0, a = mix(UP, a1, k) - back, sl = t < 0 ? 0 : span(t, 0.55, 1.3);
  atShield(m, LAST, () => shield(m, a, { snow: sl < 0.96 ? 1 - 0.5 * sl : 0, slide: sl * 0.8, seed: 63 }));
  // снег: комья падают у кольца, лежат грудой
  if (t > 0.8) { for (let i = 0; i < 9; i++) { const u = A(LAST) + (roll(i, 71) - 0.5) * 0.42, r = R + 1.2 + 3.4 * roll(i, 73), t0 = 0.8 + 0.5 * roll(i, 75), q = cl((t - t0) / 0.42, 0, 1), [x, z] = pt2(u, mix(R - 1, r, q)), y0 = G(x, z), y = mix(HY + 1.6, y0 + 0.5, q * q), s = 0.8 + 1 * roll(i, 77); if (t > t0) egg(m, x, y - 0.2, z, s * 1.4, s * 0.62, s * 1.25, SNOW(0.94, 0), 7); } }
  // лёг: снежная пыль из-под кромки
  if (t > 2 && t < 3 && !E.calm) { const q = t - 2, e = 0.8 * (1 - q); for (let i = 0; i < 14; i++) { const w = i & 1 ? 1 : -1, d = SL * (0.25 + 0.75 * roll(i, 83)), u = A(LAST) + w * (HALF * mix(1, 0.3, d / SL) * R / (R + d) + 0.03 + 0.09 * q * (0.4 + roll(i, 81))), [x, z] = pt2(u, R + d), s = (0.35 + 0.5 * roll(i, 87)) * (0.7 + 0.8 * q); egg(m, x, G(x, z) + 0.6 + 6 * q * (1 - 0.55 * q) * (0.3 + 0.9 * roll(i, 89)), z, s, s, s, { tone: 0.3, code: C.GROUND, emis: e, id: 0 }, 5); } }
  m.pop();
  if (!mem) return; if (t < 0) { mem.n = 0; return; } const n = t < 0.3 ? 0 : t < 0.95 ? 1 : t < 2 ? 2 : 3, say = (mem.n ?? n) < n && t < 4 ? n : 0; mem.n = n; if (!say) return; const [px, pz] = F.world(-16, -4);
  if (say === 1) sound(E, 'щит-петля', creakOf('beam', [9, 20, 14], 1.2), px, pz, { R: 280, lv: 0.055, rate: 0.9 }); if (say === 2) sound(E, 'снег-пластом', [0.6, b => b.hiss(0.8, 240, 1900, 0.42, 0, 0.1, 1.2)], px, pz, { R: 240, lv: 0.05 }); if (say === 3) { hit(E, 'plank', px, pz, { R: 340, lv: 0.06, rate: 0.55, soft: 3 }); sound(E, 'снег-пыль', [0.8, b => b.hiss(0.5, 700, 4200, 0.6, 0, 0.04, 1.6)], px, pz, { R: 200, lv: 0.03 }); }
}
// ── упоры ── кольцо, ворота, щиты на снегу. По трём верхним ступеням можно обойти прибор — там, где над головой небо: под закрытые щиты не пройти, ниже третьей темно
const arc = (a0, a1, r, q, n) => Array.from({ length: n }, (_, k) => { const p = pt2(mix(a0, a1, k / (n - 1)), r); return [...p, q]; }), petal = k => [0.12, 0.34, 0.56, 0.78, 0.96].map(q => [...pt2(A(k), R + SL * q), mix(W0, W1, q) * 0.8 + 2.6]);
const FEET = feet(F, [...arc(HALF * 1.4, TAU - HALF * 1.4, R - 0.6, 4, 28), ...arc(-0.42, 2.24, RI - 3 * RUN - 3.5, 3.6, 9), ...[-0.5, 2.24].flatMap(a => [13.6, 17.4, 21].map(r => [...pt2(a, r), 3.4])), [-7.6, -2.4, 2.7], [7.6, -2.4, 2.7]]), WOOD = [...[1, 2, 3].flatMap(petal), [SLED.x, SLED.z + 1, 8], [SLED.x + 0.8, SLED.z - 7, 6], ...petal(LAST)], WOOD_FEET = feet(F, WOOD), FIX = WOOD.length - 5;
const floor = (x, z, g) => { const [u, v] = F.own(x, z), r = Math.hypot(u, v + R); if (r < RI && r > RI - K * RUN) return -RISE * cl(Math.floor((RI - r) / RUN) + 1, 1, K); return r >= RI && r < R + 0.6 && Math.abs(u) < 8 && v > -6 ? 0.25 : undefined; };
const mid = F.world(0, -R);
export const WAY = {
  rows: [['way_star', AT, { stone: true }, build, 1, [0, 0], FEET, [mid[0] - 88, mid[0] + 44, mid[1] - 52, mid[1] + 64], { live, lives: [], view: [120, 4], floor, floorBox: [mid[0] - R - 2, mid[0] + R + 2, mid[1] - R - 2, mid[1] + R + 2], holes: [['e', mid[0], mid[1], RI + 1.6, RI + 1.6]] }],
    ['way_star_wood', AT, { of: 'way_star' }, buildWood, 1, [0, 0], WOOD_FEET, null, { feetOn: i => i < FIX || state.open }]],
  door: { station: 'ar_56', thing: 'way_star', at: AT, out: OUT.map(v => +v.toFixed(5)), steps: 11, how: 'stairs' } };
export const bench = (m, g, o) => { m.move(0, o.up || 0, 0).rotY(-Math.atan2(OUT[0], OUT[1])); build(m, g, o); buildWood(m, g, o); if (!o.hot) live(m, 0, { deed: o.deed ?? Infinity }, g); return m; };
