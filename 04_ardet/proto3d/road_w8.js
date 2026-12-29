// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Ворота (запад 8). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Шопрон, 19 августа 1989: старые деревянные ворота на заросшей дороге открыли на три часа ради дружбы, и сквозь них ушли шестьсот с лишним человек. На афише пикника
//   стояло «Разбери и возьми с собой»: колючую проволоку гости стригли на память. Машины остались на обочине.
//   Здесь всё уже случилось. Чем ближе к воротам, тем гуще стоят машины и тем кривее их бросили; одна створка сорвана наружу и лежит, вторая пропахала землю и держится. В одной
//   машине не погас свет: за ночь батарея садится. Кусачки висят, где висели. С каждым возвращением странника из последнего кольца целой проволоки меньше на одну нить: стригут.
//   Кузов сгорит, остов останется: у этих машин кузов был из хлопка со смолой, а каркас стальной.
// Оси: +x — восток (городок), +z — юг. Начало — середина ворот, на дороге. В мерах ворот: −z — наружу, +x — направо уходящему.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, roll, hit, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const CONC = 0.6, WOOD = 0.42;

// ── МЕСТО ── ось дороги в мерах вещи (из world.js, раз в девять-шестнадцать единиц): от входа в кольцо до ворот и чуть за них
const ROAD = [[480, 6], [465, -5], [452, -17], [437, -29], [422, -37], [406, -46], [389, -51], [371, -54], [354, -57], [336, -62], [320, -70], [304, -79], [289, -87], [272, -95], [255, -100], [237, -100], [220, -94], [206, -85], [197, -70], [180, -67], [162, -66], [144, -62], [126, -61], [108, -59], [91, -55], [74, -49], [58, -39], [44, -29], [30, -17], [15, -7], [-1, 1], [-18, 8], [-35, 11], [-53, 14], [-71, 18]];
export const GATE = { AT: [2238, 11721], TURN: 1.911, HALF: 35, POST: 47, LEAF: 33, H: 27, SWING: 2.62, SPAN: 31, N: 5, TOP: 34, STRANDS: 8 };
// точка в s единицах до ворот: место и куда смотрит уходящий
function along(s) { let i = 30, left = s; while (i > 0) { const a = ROAD[i], b = ROAD[i - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (left <= d) return [mix(a[0], b[0], left / d), mix(a[1], b[1], left / d), (a[0] - b[0]) / d, (a[1] - b[1]) / d]; left -= d; i--; } return [...ROAD[0], -1, 0]; }
// машины: сколько до ворот, обочина (1 — правая, северная), отступ от оси, на сколько скошена, краска, насколько открыты дверцы (левая, правая), универсал ли
export const CARS = [[84, 1, 38, 0.12, 0.8, 1, 0.9, 0], [106, -1, 38, 0.36, 0.5, 0.8, 1, 0], [144, 1, 41, -0.2, 0.42, 1, 0.7, 1], [168, -1, 35, 0.06, 0.86, 0, 1, 0], [238, 1, 40, 0.3, 0.56, 1, 0.9, 1], [260, -1, 38, 0.22, 0.84, 0.9, 0, 0], [306, 1, 41, 0.12, 0.44, 0.9, 1, 0], [350, -1, 38, -0.2, 0.62, 1, 0.8, 1]]
  .map(([s, sd, off, skew, tone, dl, dr, wagon], i) => { const [x, z, tx, tz] = along(s); return { i, s, sd, x: x - tz * sd * off, z: z + tx * sd * off, yaw: Math.atan2(tx, tz) - skew * sd, tone, dl, dr, wagon }; });
const LIT = 0, LOOSE = [[0, 1], [2, 1], [1, -1]];                                          // в какой машине свет; какие дверцы ходят на ветру: машина, бок (1 — левый)

// ── машина ── нос — +z, левый бок — +x. Меры: 3,5 метра на полтора: ниже глаз странника
const M = { B: 25, W: 10.6, SILL: 3.8, BELT: 12.3, ROOF: 20.2, COWL: 9.5, DOOR: -3, ARCH: 15.5, AW: 5.5, AH: 9.4, R: 4.3 };
const belt = z => (z > M.COWL ? mix(M.BELT, 10.9, (z - M.COWL) / (M.B - M.COWL)) : z < -17 ? mix(M.BELT, 11.5, (-17 - z) / 8) : M.BELT), side = y => mix(9.9, M.W, cl((y - M.SILL) / 7));
const q4 = (m, sd, a, b, c, d, o) => (sd < 0 ? m.quad(d, c, b, a, o) : m.quad(a, b, c, d, o)), t3 = (m, sd, a, b, c, o) => (sd < 0 ? m.tri(c, b, a, o) : m.tri(a, b, c, o));
const back = w => (w ? [-21.5, -24.4] : [-12, -17]);                                       // где кончается крыша и где встаёт задняя стойка
// встать на землю четырьмя колёсами
function park(m, g, c) { const f = [Math.sin(c.yaw), Math.cos(c.yaw)], l = [f[1], -f[0]], h = (a, b) => g(c.x + f[0] * a + l[0] * b, c.z + f[1] * a + l[1] * b), F = (h(15, 9) + h(15, -9)) / 2, B = (h(-15, 9) + h(-15, -9)) / 2, L = (h(15, 9) + h(-15, 9)) / 2, R = (h(15, -9) + h(-15, -9)) / 2; return m.push().move(c.x, (F + B) / 2 - 0.3, c.z).rotY(c.yaw).rotX(-Math.atan2(F - B, 30)).rotZ(Math.atan2(L - R, 18)); }
// остов: пол, щит мотора, стойки, рама крыши, диски, мотор
function frame(m, c) {
  const o = T(0.2), [r1, b1] = back(c.wagon), id = m.id(), ink = { ...o, id };
  m.box(-9.4, 3.3, -21, 9.4, 4.1, 12, { ...o, id: m.id() }); m.box(-9.2, 4.1, 9, 9.2, 11.6, 9.6, { ...o, id: m.id(), skip: 'd' }); m.box(-4, 4.4, 13.4, 4.4, 9.4, 20, { ...T(0.14), id: m.id(), skip: 'd' }); m.box(-9.2, 3.6, 20, 9.2, 5.2, 21, { ...o, id: m.id() });
  for (const sd of [-1, 1]) {
    m.tube([[sd * 10, M.BELT - 0.2, M.COWL], [sd * 8.3, 19.5, 4], [sd * 8.3, 19.5, r1], [sd * 10, M.BELT - 0.2, b1]], 0.55, 4, ink); m.tube([[sd * 10, 4, M.DOOR - 0.6], [sd * 10.1, M.BELT, M.DOOR - 0.6], [sd * 8.3, 19.5, M.DOOR - 0.9]], 0.55, 4, ink);
    for (const z of [M.ARCH, -M.ARCH]) m.push().move(sd * 9.3, M.R, z).rotZ(-sd * Math.PI / 2).lathe([[2.7, -1.2], [2.7, 0.9], [1.2, 1.3], [0, 1.3]], 8, { ...T(0.5), id: m.id() }).pop();
  }
  for (const z of [4, r1]) m.tube([[-8.3, 19.5, z], [8.3, 19.5, z]], 0.5, 4, ink);
}
// дверца: петли спереди; a — раскрыта на столько
function door(m, sd, a, tone) {
  m.push().move(sd * 10.5, 0, M.COWL).rotY(-sd * a); const o = { ...T(tone), id: m.id() }, i = { ...T(0.22), id: m.id() }, L = 12.3;
  q4(m, sd, [sd * 0.35, 4.3, 0], [sd * 0.35, 4.3, -L], [sd * 0.35, M.BELT, -L], [sd * 0.35, M.BELT, 0], o); q4(m, -sd, [-sd * 0.45, 4.3, 0], [-sd * 0.45, 4.3, -L], [-sd * 0.45, M.BELT, -L], [-sd * 0.45, M.BELT, 0], i);
  m.box(-0.45, 4.3, -L - 0.1, 0.45, M.BELT, -L, o); m.box(-0.45, M.BELT, -L, 0.45, M.BELT + 0.1, 0, o); m.tube([[0, M.BELT, -0.2], [-sd * 1.6, 19.1, -5.4], [-sd * 1.6, 19.1, -L + 0.2], [0, M.BELT, -L + 0.2]], 0.42, 4, { ...T(tone * 0.8), id: m.id() }); m.box(sd > 0 ? 0.35 : -0.9, 10.2, -L + 1, sd > 0 ? 0.9 : -0.35, 10.9, -L + 3.4, { ...T(0.12), id: m.id() }); m.pop();
}
const OPEN = 1.12, isLoose = (i, sd) => LOOSE.some(q => q[0] === i && q[1] === sd);
// кузов: всё, что сгорит
function shell(m, c, live) {
  const { B, SILL, BELT, COWL, DOOR, ARCH, AW, AH, R } = M, t = c.tone, o = { ...T(t), id: m.id() }, dk = T(0.1), P = (sd, z, y) => [sd * side(y), y, z], [r1, b1] = back(c.wagon), near = c.s < 240;
  for (const sd of [-1, 1]) {
    const S = (z0, z1, y0, ya, yb = ya) => q4(m, sd, P(sd, z1, y0), P(sd, z0, y0), P(sd, z0, ya), P(sd, z1, yb), { ...o });
    S(ARCH + AW, B, SILL, AH); S(COWL, B, AH, BELT, belt(B)); S(DOOR - 7, DOOR, SILL, AH); S(-17, DOOR, AH, BELT); S(-B, -17, AH, belt(-B), BELT); S(-B, -ARCH - AW, SILL, AH);
    for (const z of [ARCH, -ARCH]) for (const e of [-1, 1]) t3(m, sd * e, P(sd, z + e * AW, AH), P(sd, z + e * AW, 6.6), P(sd, z + e * (AW - 2.4), AH), { ...o });
    q4(m, sd, [sd * 9.7, 2.9, COWL], [sd * 9.7, 2.9, -10], [sd * 9.9, SILL + 0.5, -10], [sd * 9.9, SILL + 0.5, COWL], dk);
    for (const z of [ARCH, -ARCH]) m.push().move(sd * 9.2, R, z).rotZ(-sd * Math.PI / 2).lathe([[R, -1.6], [R, 1], [2.7, 1.2]], 10, { ...T(0.07), id: m.id() }).pop();
    if (c.wagon) q4(m, sd, P(sd, -17, BELT), P(sd, b1, belt(b1)), [sd * 8.6, 19.6, r1], [sd * 8.6, 19.6, -15.5], { ...o });
    { const a = sd > 0 ? c.dl : c.dr; if (!(live && isLoose(c.i, sd))) door(m, sd, a * OPEN, t); }
    m.push().move(sd * 7.4, 8.4, B).rotX(Math.PI / 2).lathe([[2.1, 0], [2.1, 0.7], [1.7, 0.9]], 10, { ...T(0.5), id: m.id() }).lathe([[1.7, 0.85], [0, 1.15]], 10, { ...BONE, id: m.id() }).pop();                                  // фара
    m.box(sd * 8.6 - 1, 7.4, -B - 0.4, sd * 8.6 + 1, 10, -B, { ...T(0.16), id: m.id(), skip: 'f' });
  }
  const top = (z0, z1, y0, y1, w0, w1, q) => m.quad([-w1, y1, z1], [w1, y1, z1], [w0, y0, z0], [-w0, y0, z0], q);
  top(COWL, B, BELT, belt(B), side(BELT), side(belt(B)), { ...T(t), id: m.id() }); if (c.wagon) top(-B, b1, belt(-B), belt(b1), 10.5, 10.6, { ...T(t), id: m.id() }); else top(-B, b1, belt(-B), BELT, 10.5, 10.6, { ...T(t), id: m.id() });
  m.quad([-9.9, SILL, B], [9.9, SILL, B], [10.4, belt(B), B], [-10.4, belt(B), B], { ...T(t), id: m.id() }); m.box(-4.6, 6.6, B, 4.6, 9.6, B + 0.3, { ...T(0.12), id: m.id(), skip: 'b' }); m.quad([9.9, SILL, -B], [-9.9, SILL, -B], [-10.4, belt(-B), -B], [10.4, belt(-B), -B], { ...T(t), id: m.id() });
  for (const e of [-1, 1]) m.box(-10.6, 4.7, e > 0 ? B + 0.3 : -B - 1.7, 10.6, 6.1, e > 0 ? B + 1.7 : -B - 0.3, { ...T(0.72), id: m.id() });
  m.taper(-9.1, r1 - 0.5, 9.1, 4.8, 19.4, -7.9, r1 + 0.6, 7.9, 3.6, 20.7, { ...T(t), id: m.id() });
  const seat = { ...T(0.3), id: m.id() }; for (const sd of [-1, 1]) { m.box(sd * 4.6 - 3.4, 5, -4.4, sd * 4.6 + 3.4, 8, 3, { ...seat, skip: 'd' }); m.push().move(sd * 4.6, 7.4, -3.6).rotX(-0.2); m.box(-3.4, 0, -1.3, 3.4, 8.4, 0, { ...seat, id: m.id(), skip: 'd' }); m.pop(); } m.box(-9, 5, -14, 9, 7.8, -9, { ...T(0.24), id: m.id(), skip: 'd' }); m.box(-9, 7.8, -15.4, 9, 13.4, -14, { ...T(0.24), id: m.id(), skip: 'd' });
  m.box(-9, 9.6, 7, 9, 12, 9, { ...T(0.16), id: m.id(), skip: 'b' }); if (near) { const W = []; for (let k = 0; k <= 7; k++) { const a = k / 7 * TAU; W.push([4.6 + Math.cos(a) * 2.7, 12 + Math.sin(a) * 2.5, 5.4 + Math.sin(a) * 1]); } m.tube(W, 0.26, 3, { ...NIGHT, id: m.id() }); }
}

// ── проволока ── колышки, ряды и то, что от рядов осталось
const inGate = (m, g) => m.push().rotY(GATE.TURN), cosT = Math.cos(GATE.TURN), sinT = Math.sin(GATE.TURN), world = (x, z) => [x * cosT + z * sinT, -x * sinT + z * cosT];
const postAt = (sd, k) => sd * (GATE.POST + k * GATE.SPAN), lineZ = (sd, k) => Math.sin(k * 1.3 + sd) * 1.6 - k * k * 0.5 * (sd > 0 ? 1 : -0.6);
// пролёты справа и слева от ворот, нити снизу вверх (последние две — на загибе): w — цела, s — провисла, c — срезана, концы свились, u — торчат усы, l и r — срезана у одного столба и лежит хвостом, n — унесли
export const SPANS = { 1: ['nucucuuc' + 'cu', 'wwlcrcns' + 'ww', 'wwwwwwww' + 'ww', 'wuccluww' + 'ws', 'wwwswwww' + 'ww'], '-1': ['ucnuclnc' + 'nu', 'wwwwwwsw' + 'ww', 'ncunncuu' + 'rc', 'wwlrwwww' + 'ww', 'wwwwwsww' + 'ww'] };
// где нить держится за столб: бок, номер столба, номер нити
function hold(g, sd, k, i) { const X = postAt(sd, k), z = lineZ(sd, k), y = g(...world(X, z)); return i < GATE.STRANDS ? [X, y + 4 + i * 3.8, z + 1.8] : [X, y + GATE.TOP + (i - 7) * 2.7, z + 1.4 + (i - 7) * 2.9]; }
function barb(m, p, s, o) { const a = roll(s, 3) * TAU, b = roll(s, 5) * TAU, r = 1.7, d = [Math.cos(b) * 0.6, Math.sin(a) * r, Math.cos(a) * r], A = [p[0] - d[0], p[1] - d[1], p[2] - d[2]], D = [p[0] + d[0], p[1] + d[1], p[2] + d[2]], B = [p[0] + 0.5, p[1] + 0.3, p[2]]; m.tri(A, D, B, o); m.tri(B, D, A, o); }   // шип
const line = (m, P, o) => m.tube(P, 0.33, 3, o);
// усы: из точки a в сторону dx; sw — отклонение ветром
function tail(m, a, dx, L, s, o, sw = 0) { const n = L > 7 ? 7 : 4, P = [], up = roll(s, 7) - 0.35, cr = 1.1 + roll(s, 9) * 1.5; for (let j = 0; j <= n; j++) { const u = j / n, w = u * u * (L > 7 ? 5.6 : 1.4) * (roll(s, 13) > 0.5 ? 1 : -1); P.push([a[0] + dx * (L * u * (1 - 0.45 * u) + Math.sin(w) * cr * u), a[1] + up * L * 0.5 * u - 1.6 * u * u + (1 - Math.cos(w)) * cr * u + sw * u * u, a[2] + (roll(s, 11) - 0.4) * L * 0.5 * u + sw * 1.5 * u * u]); } line(m, P, o); if (L > 4) barb(m, P[n >> 1], s, o); barb(m, P[n - 1], s + 1, o); }
function strand(m, g, sd, k, i, kind, o, sw = 0) {
  const a = hold(g, sd, k, i), b = hold(g, sd, k + 1, i), s = (sd + 2) * 100 + k * 17 + i, dx = sd, at = (u, sag) => [mix(a[0], b[0], u), mix(a[1], b[1], u) - sag * 4 * u * (1 - u), mix(a[2], b[2], u)];
  if (kind === 'n') return;
  if (kind === 'w' || kind === 's') { const sag = kind === 's' ? 5 : 0.5 + roll(s, 1) * 0.5, n = kind === 's' ? 5 : 2, P = []; for (let j = 0; j <= n; j++) P.push(at(j / n, sag)); line(m, P, o); for (let j = 0; j < 4; j++) { const u = (j + 0.3 + 0.5 * roll(s, j)) / 4, q = u * n, e = Math.min(n - 1, Math.floor(q)), f = q - e; barb(m, [0, 1, 2].map(v => mix(P[e][v], P[e + 1][v], f)), s + j * 7, o); } return; }
  const big = k ? 1 : 1.7; if (kind === 'u') { tail(m, a, dx, 2 + roll(s, 2) * 3, s, o, sw); tail(m, b, -dx, 2 + roll(s, 4) * 3, s + 50, o, sw); return; }
  if (kind === 'c') { tail(m, a, dx, (8 + roll(s, 2) * 5) * big, s, o, sw); tail(m, b, -dx, (7 + roll(s, 4) * 6) * big, s + 50, o, sw); return; }
  const from = kind === 'l' ? a : b, to = kind === 'l' ? dx : -dx, P = [from], Y = x => { const u = Math.abs(x - a[0]) / GATE.SPAN, z = mix(a[2], b[2], u); return g(...world(x, z)); }; for (let j = 1; j <= 6; j++) { const u = j / 6, x = from[0] + to * GATE.SPAN * 0.8 * Math.pow(u, 0.8), z = from[2] + 2.5 * u + Math.sin(u * 7 + s) * 1.6 * u; P.push([x, Math.max(Y(x) + 0.5, mix(from[1], Y(x), Math.min(1, u * 1.7))) + (j === 6 ? 2.2 : 0), z]); } line(m, P, o); for (const j of [2, 4]) barb(m, P[j], s + j, o);
  tail(m, kind === 'l' ? b : a, kind === 'l' ? -dx : dx, 3, s + 50, o, sw);
}
const quiver = (sd, k, i) => k === 0 && 'uc'.includes(SPANS[sd][0][i]) && i % 2 === (sd > 0 ? 1 : 0);
const wireInk = m => ({ ...NIGHT, id: m.id() });

// ── створка ── петли — на x = 0, низ — y = 0: рама, раскос, штакетник, по верху — проволока
function leaf(m, s) {
  const { LEAF: L, H } = GATE, o = T(WOOD), d = T(WOOD * 0.75); m.box(0, 0, -1.3, 3, H + 2, 1.3, { ...o, id: m.id() }); m.box(L - 2.8, -0.6, -1.2, L, H, 1.2, { ...o, id: m.id() }); for (const [y, h] of [[2.4, 3], [H - 5.4, 3]]) m.box(3, y, -1.1, L - 2.8, y + h, 1.1, { ...o, id: m.id() });
  m.push().move(3, 5.6, 0).rotZ(Math.atan2(H - 11, L - 5.8)); m.box(0, -1.2, -0.9, Math.hypot(H - 11, L - 5.8), 1.2, 0.9, { ...d, id: m.id() }); m.pop();
  for (let k = 0; k < 6; k++) { if (s && k === 4) continue; const x = 5 + k * 4.2, top = H - 1.2 + roll(k, s + 3) * 3.4, w = 1.05 + roll(k, s) * 0.35; m.push().move(x, 0, 1.6).rotZ((roll(k, s + 8) - 0.5) * 0.05); m.box(-w, 1 + roll(k, s + 5) * 1.6, -0.45, w, top, 0.45, { ...T(WOOD * (0.8 + 0.5 * roll(k, s + 6))), id: m.id() }); m.pop(); }
}
// как стоит распахнутая и как лежит сорванная
const swing = (m, g, a) => { const X = GATE.HALF; return m.push().move(X, g(...world(X, 0)) + 1.6, -1).rotY(Math.PI - a).rotZ(-0.055); };
const FALLEN = [-47, -14];
function lying(m, g) { const [x, z] = FALLEN, h = (a, b) => g(...world(x + a, z + b)), y = Math.max(h(0, 0), h(30, 0), h(0, -26), h(30, -26), h(15, -13)); return m.push().move(x, y + 0.9, z).rotY(0.14).rotX(-Math.PI / 2 + 0.09).rotZ(0.05); }

// ── горючее: кузова, створки, столбы ворот ──
let bulb = [0, 14, 0];
const roofOf = (m, g, c) => { park(m, g, c); const p = m.V(0, 18.3, -2); m.pop(); return p; };
export function buildGate(m, g, o = {}) {
  for (const c of CARS) { park(m, g, c); shell(m, c, o.live); m.pop(); } { const q = new Mesh(); bulb = roofOf(q, g, CARS[LIT]); }
  inGate(m, g);
  for (const sd of [-1, 1]) { const X = sd * (GATE.HALF + 3), y = g(...world(X, 0)); m.push().move(X, y, 0).rotZ(sd * (sd > 0 ? -0.02 : -0.07)).rotX(sd > 0 ? 0.01 : -0.05); m.taper(-3, -3, 3, 3, -4, -2.6, -2.6, 2.6, 2.6, 41, { ...T(WOOD * 0.8), id: undefined, skip: 'd' }); m.taper(-2.6, -2.6, 2.6, 2.6, 41, -0.6, -0.6, 0.6, 0.6, 43.5, { ...T(WOOD), skip: 'd' }); m.pop(); }
  swing(m, g, GATE.SWING); leaf(m, 0); m.pop(); lying(m, g); leaf(m, 1); m.pop();
  { const id = m.id(), X = GATE.HALF, n = 12, P = (a, r) => { const x = X - Math.cos(a) * r, z = -1 - Math.sin(a) * r; return [x, g(...world(x, z)) + 0.35, z]; }; for (let k = 0; k < n; k++) { const a0 = 0.35 + (GATE.SWING - 0.35) * k / n, a1 = 0.35 + (GATE.SWING - 0.35) * (k + 1) / n, w = 0.4 + 0.9 * k / n; m.quad(P(a0, 32 - w), P(a0, 32 + w), P(a1, 32 + w), P(a1, 32 - w), { ...T(0.1), id }); m.quad(P(a1, 32 - w), P(a1, 32 + w), P(a0, 32 + w), P(a0, 32 - w), { ...T(0.1), id }); } }   // створка пропахала землю
  m.pop(); return m;
}
// ── железо и бетон: остовы, столбы, проволока, петли, кусачки ──
export function buildIron(m, g, o = {}) {
  for (const c of CARS) { park(m, g, c); frame(m, c); m.pop(); }
  inGate(m, g); const ink = wireInk(m);
  for (const sd of [-1, 1]) {
    for (let k = 0; k <= GATE.N; k++) { const X = postAt(sd, k), z = lineZ(sd, k), y = g(...world(X, z)), id = m.id(); m.push().move(X, y, z).rotZ((roll(k, sd + 4) - 0.5) * 0.07).rotX((roll(k, sd + 6) - 0.5) * 0.06); m.taper(-1.7, -1.7, 1.7, 1.7, -4, -1.4, -1.4, 1.4, 1.4, GATE.TOP, { ...T(CONC), skip: 'du' }); m.push().move(0, GATE.TOP, 0).rotX(0.82); m.box(-1.4, -0.9, -1, 1.4, 11, 1, { ...T(CONC), id }); m.pop(); m.pop(); }
    for (let k = 0; k < GATE.N; k++) for (let i = 0; i < 10; i++) { if (o.live !== false && !o.hot && quiver(sd, k, i)) continue; strand(m, g, sd, k, i, SPANS[sd][k][i], ink); }
  }
  // петли: у правой створки целы; на левом столбе верхняя вырвана — полоса висит на одном гвозде. Сгорели столбы и створка — железо лежит в золе
  const fe = T(0.13), strap = (x, y, z, f) => { m.push().move(x, y, z); f(); m.box(-1.6, -0.9, -0.2, 13, 0.9, 0.2, { ...fe, id: m.id() }); m.pop(); }, low = (x, z) => g(...world(x, z)) + 0.5;
  if (o.hot) { strap(-GATE.HALF - 4, low(-GATE.HALF - 4, 2), 2, () => m.rotY(0.5).rotX(-1.5)); strap(GATE.HALF, low(GATE.HALF, -5), -5, () => m.rotY(1.1).rotX(-1.52)); strap(GATE.HALF + 3, low(GATE.HALF + 3, -2), -2, () => m.rotY(0.2).rotX(-1.52)); }
  else { const y = g(...world(-GATE.HALF - 3, 0)); m.push().move(-GATE.HALF - 1.6, y + 26.6, 2.4).rotZ(-1.05).rotX(0.2); m.box(-0.6, -1, -0.3, 8.6, 1, 0.3, { ...fe, id: m.id() }); m.pop(); m.box(-GATE.HALF - 0.4, y + 5, 0.6, -GATE.HALF + 1.4, y + 9, 2.2, { ...fe, id: m.id() }); swing(m, g, GATE.SWING); for (const q of [3.9, GATE.H - 3.9]) m.box(-1.6, q - 0.9, 1.1, 13, q + 0.9, 1.5, { ...fe, id: m.id() }); m.pop(); }
  cutters(m, g); m.pop(); return m;
}
// кусачки на гвозде: ручки — единственное красное; рядом на том же гвозде моток — кто-то нарезал и не взял
function cutters(m, g) {
  const X = postAt(-1, 0), z = lineZ(-1, 0), y = g(...world(X, z)) + 26.4; m.push().move(X + 0.4, y, z + 1.9); m.box(-0.35, 0.2, -0.4, 0.35, 0.9, 1.3, { ...NIGHT, id: m.id() }); m.rotZ(0.1);
  const fe = { ...T(0.16), id: m.id() }, red = m.id(); for (const e of [-1, 1]) { m.tube([[e * 0.4, 0.3, 0.7], [e * 1.5, -2.4, 0.7], [e * 1.3, -6.2, 0.7]], 0.52, 5, { ...RED, id: red, cap: true }); m.tube([[e * 1.3, -6.1, 0.7], [e * 0.2, -8, 0.7]], 0.4, 4, fe); m.push().move(0, -8, 0.7).rotZ(e * 0.16); m.taper(-0.75, -0.35, 0.75, 0.35, -3.2, -0.55, -0.35, 0.55, 0.35, 0.4, { ...fe, id: m.id() }); m.pop(); }
  const P = []; for (let k = 0; k <= 15; k++) { const a = k / 15 * TAU * 2 + 1.5, r = 2.5 + 0.35 * Math.sin(k * 1.7); P.push([0.6 + Math.cos(a) * r, -2.4 + Math.sin(a) * r, 1.4 + k * 0.05]); } m.tube(P, 0.2, 3, { ...T(0.5), id: m.id() }); m.pop();
}

// ── живое ── дверцы на ветру, усы дрожат, лампочка и три мотылька; ничего не открывается само
export const bulbAt = p => (p < 0.4 ? 0.5 : mix(1, 0.34, cl((p - 0.45) / 0.5)));           // к утру батарея садится
export function liveGate(m, tk, E, g, mem) {
  const t = tk / 60, w = cl((E.wind || 0) * 1.6, 0, 1), k = E.calm ? 0.25 : 1;
  for (const [i, sd] of LOOSE) { const c = CARS[i], a = OPEN * (sd > 0 ? c.dl : c.dr), sway = (Math.sin(t * 0.55 + i * 2) * 0.6 + Math.sin(t * 0.23 + i)) * 0.09 * (0.25 + w) * k; park(m, g, c); door(m, sd, a - 0.1 + sway, c.tone); m.pop(); }
  { const n = Math.floor(t / 9.5); if (mem.n !== n) { if (mem.n !== undefined && !E.paper && w > 0.1 && roll(n, 61) > 0.45) { const c = CARS[LOOSE[n % 3][0]]; sound(E, 'door8', creakOf('hinge', [11, 24, 9], 0.9), c.x, c.z, { R: 150, lv: 0.035, rate: 0.8 + roll(n, 5) * 0.3 }); } else if (mem.n !== undefined && w > 0.1 && !E.paper) hit(E, 'chain', ...world(postAt(n % 2 ? 1 : -1, 0), 0), { R: 130, lv: 0.022, rate: 0.7 + roll(n, 6) * 0.5, soft: 2 }); mem.n = n; } }
  const [bx, by, bz] = bulb, lit = bulbAt(E.phase ?? 0); m.push().move(bx, by, bz).rotY(CARS[LIT].yaw); { const o = { tone: 0.6 + 0.4 * lit, code: C.CANDLE, emis: 2, id: m.id() }, q = 3 + 2.6 * lit * ((E.phase ?? 0) > 0.42 ? 1 : 0); m.box(-1.3, -0.9, -1.6, 1.3, 0.6, 1.6, o); m.quad([-q, 0.95, -q], [q, 0.95, -q], [q, 0.95, q], [-q, 0.95, q], o); }   // плафон и круг света по обивке: к утру он меньше
  if (E.sky && (E.sky.night || E.sky.moon > 0) && Math.hypot(E.x - bx, E.z - bz) < 190) for (let i = 0; i < 3; i++) { const a = t * (1.7 + i * 0.4) * (i % 2 ? -1 : 1) * k + i * 2, r = 2.2 + 1.7 * Math.sin(t * 1.3 + i * 2.1), f = 0.5 + 0.5 * Math.abs(Math.sin(t * 17 + i)); m.push().move(Math.cos(a) * r, -1.8 + Math.sin(t * 2.3 + i) * 1.2, Math.sin(a) * r).rotY(-a); for (const e of [-1, 1]) { const A = [0, 0, -0.4], B = [0, 0, 0.4], D = [e * 0.8, f * 0.7, 0]; m.tri(A, B, D, BONE); m.tri(D, B, A, BONE); } m.pop(); }
  m.pop();
  if (Math.hypot(E.x, E.z) > 900) return;                                                  // дальше нитей не видно
  inGate(m, g); const ink = wireInk(m); for (const sd of [-1, 1]) for (let n = 0; n < GATE.N; n++) for (let i = 0; i < 10; i++) if (quiver(sd, n, i)) strand(m, g, sd, n, i, SPANS[sd][n][i], ink, Math.sin(t * (5 + i * 0.7) + i * 2 + sd) * 0.5 * w * k * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.4 + i)))); m.pop();
}

// ── упоры ── машина — по периметру: два ряда у бамперов, круги по середине, по кругу на раскрытую дверцу (глаз — на высоте крыши: в кузов он не входит). Забор держит там, где он цел: в выстриженном пролёте проходят
const carFeet = CARS.flatMap(c => { const f = [Math.sin(c.yaw), Math.cos(c.yaw)], at = (a, b, r) => [+(c.x + f[0] * a + f[1] * b).toFixed(1), +(c.z + f[1] * a - f[0] * b).toFixed(1), r], leafs = [[1, c.dl], [-1, c.dr]].filter(q => q[1]).map(([sd, a]) => at(M.COWL - 8.5 * Math.cos(a * OPEN), sd * (10.5 + 8.5 * Math.sin(a * OPEN)), 5)); return [...[-9, 0, 9].map(a => at(a, 0, 14.5)), ...[-18.5, 18.5].flatMap(a => [at(a, -4.5, 10.8), at(a, 4.5, 10.8)]), ...(c.i === LIT ? [-14, 0, 14].map(a => at(a, -8, 13)) : []), ...leafs]; });                                                         // машина со светом стоит на скосе и кренится к северу
const holdsMan = (sd, k) => [...SPANS[sd][k].slice(1, 7)].filter(c => c === 'w' || c === 's').length >= 3;
const fenceFeet = [-1, 1].flatMap(sd => { const F = []; for (let k = 0; k <= GATE.N; k++) { F.push([...world(postAt(sd, k), lineZ(sd, k)), 4.4]); if (k < GATE.N && holdsMan(sd, k)) for (const u of [0.2, 0.4, 0.6, 0.8]) F.push([...world(mix(postAt(sd, k), postAt(sd, k + 1), u), mix(lineZ(sd, k), lineZ(sd, k + 1), u)), 3.4]); } return F.map(q => q.map(v => +v.toFixed(1))); });
const leafFeet = [0.25, 0.5, 0.75, 1].map(u => { const a = GATE.SWING, r = GATE.LEAF * u - 2; return [...world(GATE.HALF - Math.cos(a) * r, -1 - Math.sin(a) * r), 5].map(v => +v.toFixed(1)); }), postFeet = [-1, 1].map(sd => [...world(sd * (GATE.HALF + 3), 0), 6.6].map(v => +v.toFixed(1)));
const glades = CARS.map(c => [c.x - 27, c.x + 27, c.z - 22, c.z + 22].map(Math.round));

// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_gate', GATE.AT, {}, buildGate, 1, [0, 0], [...postFeet, ...leafFeet], [-70, 60, -70, 70], { live: liveGate, lives: [], view: [120, 14], clears: glades, lamps: [{ x: 0, y: 0, z: 0, r: 74, k: 0.9, breath: 0.05, flicker: 0.05, ph: 0.3, dot: false, at: p => ({ x: bulb[0], y: bulb[1] - 3, z: bulb[2], k: 0.9 * bulbAt(p) }), stop: p => p }] }],
  ['path_gate_iron', GATE.AT, { stone: true, of: 'path_gate' }, buildIron, 1, [0, 0], [...carFeet, ...fenceFeet], null, {}],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
