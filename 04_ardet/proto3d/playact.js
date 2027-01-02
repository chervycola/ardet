// ═══════════════════════════════════════
// ЧТО ОНИ ДЕЛАЮТ — поза каждого в покое и движения: одно на строку (weave/THEATER_2027-01-01.md; задание автора 01.01.2027: «не иллюстрация к каждому слову, а то, что актёр сделал бы, пока поют»).
// Кадр спектакля Q — чистая функция времени: покой (rest), поверх него — след прежних строк (LEFT: чайник остался на примусе, книга закрыта) и движение нынешней (ACT: u — доля её времени).
//   немой спектакль (silentFrame) — тот же, что шёл здесь одиннадцать лет: смеётся, горит, сидит, молчит — по очереди, каждый круг чуть короче прежнего (showTurn);
//   песня (songFrame) — чью строку поют, того и движение; в «Ремарках» силуэт исполняет сказанное с опозданием на полшага (LAG).
// Как это выглядит — stagelife.js, время и выбор — play.js. Ни часов, ни случая: проверка — test/play.mjs.
// ═══════════════════════════════════════
import { stand, seated, rig, turn } from './actors.js';
import { TH, DOOR, KETTLE_ON, COAT, DESK, SEAT, SPOT, spotXZ, spotYaw, stageAt, faceTo } from './theater.js';
import { CAST, linesOf, kindOf } from './play.js';
import { hh, TAU } from './inks.js';

const S = Math.sin, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// огибающая движения: пришло к b, держится до c, ушло к d
const env = (u, a, b, c, d) => sm((u - a) / (b - a)) * (1 - sm((u - c) / (d - c)));

// ── МЕСТА ── точка мира театра — в осях того, кто стоит на своём месте, и обратно
const inAxes = (id, p) => { const [x, z] = spotXZ(id), a = spotYaw(id), c = Math.cos(a), s = Math.sin(a), dx = p[0] - x, dz = p[2] - z; return [dx * c - dz * s, p[1] - TH.TOP, dx * s + dz * c]; };
export const inWorld = (id, P, q) => { const r = turn(P.face || 0)(q), A = P.at || [0, 0, 0], [x, z] = spotXZ(id), a = spotYaw(id), c = Math.cos(a), s = Math.sin(a), lx = r[0] + A[0], lz = r[2] + A[2]; return [x + lx * c + lz * s, TH.TOP + r[1] + (A[1] || 0), z - lx * s + lz * c]; };
const onSpot = (id, q) => inWorld(id, {}, q);
// что где лежит: ручка чайника на полу и на примусе, чашка на пустом стуле, край его сиденья, ручка двери, звонок, пальто, книга, гость
export const KETTLE_AT = { floor: [3.4, 0, 1.8, 0.4], primus: [0, KETTLE_ON, 0, -0.5] };
const W = { kFloor: onSpot('kettle', [3.4, 4.45, 1.8]), kPrimus: onSpot('kettle', [0, KETTLE_ON + 4.45, 0]), cup: onSpot('chair', [0.3, 7.3, 0.35]), seatEdge: onSpot('chair', [-0.6, 6.4, 2.7]), back: onSpot('chair', [0, 13, -3.6]), knob: onSpot('door', [DOOR.KNOB[0] - 0.9, DOOR.KNOB[1], 0.6]), door: onSpot('door', [-0.3, 21, 0.5]), bell: onSpot('door', [DOOR.BELL[0], DOOR.H, 2.5]), wire: onSpot('door', [6.9, 15, 0.8]), floor: onSpot('burn', [0, 1, 0]), coat: [COAT.x, 16, COAT.z], desk: [DESK.x, 13.6, DESK.z], guest: [SEAT.at[0], 30, SEAT.at[1]], sit: onSpot('sit', [0, 14, 0]), burn: onSpot('burn', [0, 15, 0]), laugh: onSpot('laugh', [0, 8, 0]), mute: onSpot('mute', [0, 18, 0]) };
export const MARKS = { sit: [0, 9, 0], burn: [0, 14, 0], laugh: [0, 7, 1], mute: [0, 14, 0], lamp: [0, 14, 0] };         // середина фигуры — для взгляда (play.js gazeAt)
export const markOf = (id, P = {}) => (id === 'coat' ? [COAT.x, 13, COAT.z] : inWorld(id, { at: P.at }, MARKS[id]));          // P — поза: кто ушёл со своего места, на того фонарь и идёт

// ── РУКИ И ГОЛОВА ──
const hand = (p, f, n, c, e, fc) => ({ p, f, n, c, e, ...(fc ? { fc } : null) });
const blend = (A, B, t) => (t <= 0 ? A : t >= 1 ? { ...A, ...B, e: B.e || A.e } : { p: mix3(A.p, B.p, t), f: unit(mix3(A.f, B.f, t)), n: unit(mix3(A.n, B.n, t)), c: mix(A.c, B.c, t), e: mix3(A.e, B.e || A.e, t), ...(A.fc || B.fc ? { fc: mix3(A.fc || Array(4).fill(A.c), B.fc || Array(4).fill(B.c), t) } : null) });
const put = (P, d, to, e) => { P[d] = blend(P[d], to, e); };
// взять в точке q: запястье — позади неё на длину ладони
const at = (q, f, n, c, e) => { const F = unit(f), N = unit(n); return hand(q.map((v, i) => v - F[i] * 1.35 - N[i] * 0.45), f, n, c, e); };
// путь руки по вехам: [доля, рука или null — назад, в покой]
function along(P, d, u, keys) { const base = P[d]; let i = 0; if (u <= keys[0][0]) return; while (i < keys.length - 1 && u > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; P[d] = b ? blend(a[1] || base, b[1] || base, sm((u - a[0]) / (b[0] - a[0]))) : a[1] || base; }
const add = (P, o, e) => { for (const k in o) P[k] = (P[k] || 0) + o[k] * e; };
// смотрит в точку мира: сколько довернуть голову сверх того, что уже дали спина и плечи
function eyes(P, id, q, e) { const p = inAxes(id, q), H = id === 'laugh' ? 11 : P.sit ? 16.5 : 23, f = P.face || 0, x = p[0] * Math.cos(f) - p[2] * Math.sin(f), z = p[0] * Math.sin(f) + p[2] * Math.cos(f), y = Math.atan2(x, z) - P.pel - P.tw; P.hy = mix(P.hy, cl(Math.atan2(S(y), Math.cos(y)), -1.3, 1.3), e); P.hp = mix(P.hp, cl(-Math.atan2(p[1] - H, Math.hypot(p[0], p[2])), -0.75, 0.9) - P.lean - P.hunch * 0.42, e); }

// ── ПОКОЙ ── tk — шаги мира (60 в секунду); дышат все, каждый своим ритмом
export function rest(tk) {
  const t = tk / 60, br = (w, p) => S(t * w + p), st = stand(), se = seated();
  return {
    sit: { ...se, lean: 0.2, hunch: 0.46 + 0.014 * br(1.05, 0), hy: 0.12, hp: 0.12, L: hand([1.5, 8.5, 5.3], [-0.4, -0.75, 0.5], [-0.7, -0.4, -0.5], 0.4, [1, -0.25, -0.5]), R: hand([-1.4, 8.4, 5.2], [0.4, -0.75, 0.5], [0.7, -0.4, -0.5], 0.4, [-1, -0.25, -0.5]) },
    burn: { ...st, lean: 0.05, hunch: 0.27 + 0.012 * br(1.2, 1), hp: 0.26, L: hand([2.1, 15.0 + 0.16 * S(t * 1.7), 3.5], [-0.8, 0.3, 0.3], [0.1, -0.3, -1], 0.22, [0.8, -0.9, -0.2]), R: hand([-1.9, 13.9 - 0.16 * S(t * 1.7), 3.9], [0.8, 0.35, 0.3], [-0.1, -0.3, -1], 0.22, [-0.8, -0.9, -0.2]), tail: [0.25 * br(0.7, 0), 0.2 * br(0.9, 2)] },
    laugh: { ...st, hip: 1.3, sway: 0, back: 0, lean: 0.04, hunch: 0.24 + 0.012 * br(1.3, 2), hp: 0.16, hy: 0.1, fl: [1.9, 0, 5.3, 0.1, 0, [0.12, 1, 0.3]], fr: [-3.3, -7.0 + 0.12 * br(1.1, 1), 3.6 + 0.5 * br(0.9, 0), -0.25, 0.5, [-0.3, 0.9, 0.7]], L: hand([4.2, 6.9, 2.6], [-0.5, 0.1, 0.85], [-0.6, 0.75, 0.1], 0.45, [1, -0.4, -0.5]), R: hand([-1.2, 8.9, 3.0], [0.6, -0.4, 0.6], [0.35, -0.8, -0.3], 0.8, [-1, -0.3, -0.4]) },
    mute: { ...st, hp: 0.1, sway: 0.35, hunch: 0.14 + 0.01 * br(0.95, 3), tail: [0.2 * br(0.6, 1), 0.15 * br(0.5, 0)] },
    lamp: { ...st, hunch: 0.2 + 0.01 * br(1.0, 4), hp: 0.08, L: hand([2.7, 12.7, -0.4], [0, -1, 0.1], [-1, 0, 0], 0.4, [0.3, -0.2, -1]), R: hand([-1.7, 17.0 + 0.1 * S(t * 0.9), 5.9], [0.1, -0.3, 1], [1, 0, 0], 0.95, [-0.7, -1, -0.1]) },
    hall: { ...se, lean: 0.12, hunch: 0.5 + 0.014 * br(1.0, 5), hp: -0.02, L: hand([2.1, 8.7, 4.9], [-0.25, -0.3, 0.9], [0, -0.95, -0.25], 0.25, [1, -0.25, -0.5]), R: hand([-2.1, 8.7, 4.8], [0.25, -0.3, 0.9], [0, -0.95, -0.25], 0.25, [-1, -0.25, -0.5]) },
    chair: { x: 0, z: 0, turn: 0, tip: 0 }, cup: { h: 0, steam: 0.4, tilt: 0, dx: 0, dz: 0 }, kettle: { on: 'floor', h: 0, steam: 0, tilt: 0 }, coat: { sway: 0.012 * br(0.5, 0), rise: 0, turn: 0, nod: 0, tag: 0.05 * br(1.4, 1), gone: 0, P: {} },
    book: { p: [0.9, 6.5, 3.7], tilt: -0.12, roll: 0.1, open: 1 }, smoke: 0.5, ember: 0.6, letter: 0, box: 0, keys: 0, strip: 0, snow: 0, dim: 0, bell: 0, capOff: 0, flip: 0, lift: 0, doorSway: 0, sheet: null, fires: 0, glow: 0, page: 0, blink: !viewerEyes(tk), air: 0.12 * br(0.8, 2), toHall: 0,
  };
}
// представление: смех, огонь, сидит, тишина — по очереди; каждый круг чуть короче прежнего (игра: SHOW в sprites/locations/canon.js — начинается с сорок седьмого круга). Пока на сцене стояли кресты, круг
// сжимался до четырёх секунд; люди так не успевают — здесь не короче двенадцати
export function showTurn(tk) { const len = k => Math.max(720, Math.floor(1440 * Math.pow(0.985, k - 47))); let t = Math.max(0, tk), k = 47; while (k < 94 && t >= len(k)) { t -= len(k); k++; } if (k >= 94) { k += Math.floor(t / 720); t %= 720; } return { turn: Math.min(3, Math.floor(t / len(k) * 4)), k, u: (t / len(k) * 4) % 1, len: len(k) / 4 }; }
// зритель моргает; изредка, на восемь секунд из двух минут, — часто: в руке у него светится
export const viewerEyes = tk => { const t = Math.max(0, tk); return t % 7200 < 480 ? t % 50 >= 6 : t % 230 >= 7; };
export const viewerGlow = tk => { const t = Math.max(0, tk) % 7200; return sm((t - 20) / 40) * (1 - sm((t - 430) / 40)); };

// ── ДВИЖЕНИЯ ── (Q, u, t): u — доля времени движения, t — секунды мира. Имена — по тому, что делают руки
const shakeOf = (Q, e, t) => { const P = Q.laugh, ph = t * TAU * 2.6; add(P, { sh: 0.34 * S(ph), lean: -0.16 + 0.03 * S(ph), hp: -0.42 + 0.05 * S(ph + 1), hunch: 0.05 * S(ph) }, e); P.shake = e; P.shakePh = ph; };
const K0 = inAxes('sit', W.kFloor), K1 = inAxes('sit', W.kPrimus), CU = inAxes('sit', W.cup), SE = inAxes('sit', W.seatEdge), KN = inAxes('mute', W.knob), BU = inAxes('sit', W.burn);
const toGuest = inAxes('laugh', W.guest), toDoor = inAxes('laugh', W.door), toBell = inAxes('laugh', W.bell), gDir = unit([toGuest[0], toGuest[1] - 11, toGuest[2]]), dDir = unit([toDoor[0], toDoor[1] - 9, toDoor[2]]), bDir = unit([toBell[0], toBell[1] - 9, toBell[2]]);
const DOWN = [0, -1, 0.1];
export const ACT = {
  // ── кто остался ──
  s_kettle(Q, u) { const P = Q.sit, e = env(u, 0, 0.24, 0.62, 0.94); add(P, { lean: 0.34, side: 0.42, tw: -0.5 }, e); eyes(P, 'sit', W.kPrimus, e); const G = (q, up = 0) => at([q[0], q[1] + up, q[2]], [-0.5, -0.8, 0.2], [0.5, -0.3, 0.2], 0.95, [-0.6, -0.4, -0.9]); along(P, 'R', u, [[0, null], [0.24, G(K0)], [0.3, G(K0)], [0.44, G(mix3(K0, K1, 0.6), 2.4)], [0.58, G(K1)], [0.66, G(K1)], [0.94, null]]); put(P, 'L', hand([2.0, 8.9, 3.9], [-0.3, -0.5, 0.8], [0, -0.9, -0.4], 0.4, [1, -0.2, -0.5]), e); Q.kettle = { ...Q.kettle, on: u < 0.45 ? 'floor' : 'primus', h: sm((u - 0.26) / 0.04) * (1 - sm((u - 0.6) / 0.04)) }; },
  s_feel(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.28, 0.62, 0.92); add(P, { lean: 0.2, side: 0.26, tw: -0.42 }, e); eyes(P, 'sit', W.kPrimus, e); put(P, 'R', hand([K1[0] + 1.5, K1[1] + 2.0 + 0.2 * S(u * 20), K1[2] - 0.5], [-0.8, -0.1, 0.35], [0, -1, 0], 0.1, [-0.6, -0.5, -0.8]), e); },
  s_chair(Q, u) { const P = Q.sit, e = env(u, 0, 0.3, 0.6, 0.9), go = sm((u - 0.32) / 0.26); add(P, { lean: 0.42, tw: 0.2, back: 0.6 }, e); eyes(P, 'sit', W.seatEdge, e); put(P, 'L', at([SE[0] * 0.8, SE[1] + 0.3, Math.min(SE[2], 9.4) - 0.9 * go], [-0.1, -0.35, 1], [0, -1, -0.1], 0.5, [1, -0.3, -0.4]), e); Q.chair.turn += 0.34 * go; Q.chair.z += 0.7 * go; },
  s_crumbs(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.22, 0.7, 0.92), k = S(cl((u - 0.24) / 0.42) * TAU * 1.5 - 1.57) * 0.5 + 0.5; add(P, { lean: 0.16, hp: 0.3 }, e); put(P, 'R', hand([-1.0 + 1.1 * k, 9.1, 3.4 + 2.6 * k], [0.55, -0.3, 0.8], [0, -1, -0.1], 0.15, [-1, -0.2, -0.3]), e); put(P, 'L', hand([2.6, 8.9, 3.0], [-0.2, -0.3, 0.9], [0, -0.9, -0.3], 0.3, [1, -0.2, -0.5]), e); },
  s_cup(Q, u) { const P = Q.sit, e = env(u, 0, 0.26, 0.74, 0.96), G = (q, c = 0.75) => at(q, [-0.3, 0.1, 1], [-0.9, 0.1, 0.1], c, [1, -0.5, -0.3]); add(P, { lean: 0.36 * env(u, 0, 0.24, 0.3, 0.46) + 0.36 * env(u, 0.56, 0.72, 0.78, 0.96), tw: 0.12 * e }, 1); along(P, 'L', u, [[0, null], [0.25, G(CU)], [0.3, G(CU)], [0.46, G([1.3, 12.2, 4.9])], [0.58, G([1.3, 12.2, 4.9])], [0.74, G(CU)], [0.79, G(CU)], [0.97, null]]); eyes(P, 'sit', W.cup, e * (1 - 0.6 * env(u, 0.32, 0.44, 0.56, 0.68))); add(P, { hp: 0.3 }, env(u, 0.36, 0.48, 0.56, 0.66)); Q.cup = { ...Q.cup, h: sm((u - 0.27) / 0.04) * (1 - sm((u - 0.75) / 0.04)), tilt: 0.5 * env(u, 0.38, 0.48, 0.56, 0.66) }; },
  s_drink(Q, u) { ACT.s_cup(Q, u); const P = Q.sit, e = env(u, 0.34, 0.46, 0.56, 0.66); put(P, 'L', at([0.5, 15.3, 4.0], [-0.5, 0.2, 0.5], [-0.8, 0.1, -0.4], 0.75, [1, -0.5, -0.3]), e); add(P, { hp: -0.62, hunch: -0.1, lean: -0.08 }, e); Q.cup.tilt = 0.9 * e; },
  s_letter(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.2, 0.8, 0.97); put(P, 'L', hand([2.4, 13.3, 4.9], [-0.35, 0.55, 0.6], [-0.7, 0.1, -0.5], 0.55, [1, -0.6, -0.2]), e); put(P, 'R', hand([-1.3, 13.2, 3.4], [0.6, 0.6, 0.3], [0.5, 0, -0.9], 0.4, [-1, -0.5, -0.2]), env(u, 0.02, 0.16, 0.24, 0.4)); add(P, { hp: 0.06, hy: 0.1 }, e); Q.letter = env(u, 0.16, 0.34, 0.72, 0.86); },
  s_collar(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.26, 0.6, 0.92); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 2.5, 15.6, 3.2], [-d * 0.25, 1, -0.1], [-d * 0.7, 0.1, -0.7], 0.75, [d, -0.5, 0.1]), e); add(P, { sh: 0.55, hunch: 0.16, hp: 0.18, sink: 0.5 }, env(u, 0.2, 0.4, 0.62, 0.95)); },
  s_dust(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.22, 0.66, 0.9), k = S(cl((u - 0.24) / 0.4) * TAU * 1.5 - 1.57) * 0.5 + 0.5; put(P, 'R', hand([1.2 + 1.5 * k, 15.0 - 0.9 * k, 3.1 - 0.4 * k], [0.95, 0.2, -0.2], [0.1, -0.9, -0.5], 0.15, [-0.6, -0.9, 0.2]), e); add(P, { hy: 0.55, hp: 0.16, side: -0.06 }, e); Q.snow = Math.max(Q.snow, 0.75 * sm(u / 0.5)); },
  s_ready(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.28, 0.72, 0.96); add(P, { hunch: -0.36, lean: -0.18, hp: -0.06 }, e); const k = sm((u - 0.28) / 0.3); put(P, 'R', hand([-1.9 + 0.4 * k, 19.6 - 1.0 * k, 2.2 - 3.0 * k], [0.25, 0.5 - 0.8 * k, -0.8], [0.35, -0.85, -0.1], 0.2, [-1, -0.1, 0.5]), env(u, 0.06, 0.26, 0.6, 0.86)); },
  s_invite(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.26, 0.66, 0.94), d = inAxes('sit', W.door), a = Math.atan2(d[0], d[2]); add(P, { tw: cl(a, -1, 1) * 0.55, lean: -0.08, hunch: -0.14 }, e); eyes(P, 'sit', W.door, e); put(P, a < 0 ? 'R' : 'L', hand([S(a) * 6.4, 13.2, Math.cos(a) * 6.4 + 0.6], [S(a), 0.1, Math.cos(a)], [-Math.cos(a) * 0.3, 0.95, S(a) * 0.3], 0.12, [a < 0 ? -0.5 : 0.5, -1, 0]), e); Q.doorSway += 0.016 * S(u * 24) * env(u, 0.3, 0.45, 0.75, 1); },
  s_hand(Q, u) { const P = Q.sit, a = env(u, 0.02, 0.2, 0.3, 0.44), b = env(u, 0.42, 0.6, 0.76, 0.96), G = d => hand([d * 1.5, 12.4, 8.6], [-d * 0.1, 0.1, 1], [-d * 0.35, 0.9, -0.1], 0.14, [d, -0.9, -0.2]); add(P, { lean: 0.1, hunch: -0.1 }, Math.max(a, b)); eyes(P, 'sit', W.back, Math.max(a, b)); put(P, 'R', G(-1), a); put(P, 'L', G(1), b); },
  s_rise(Q, u) { const P = Q.sit, e = env(u, 0.04, 0.3, 0.52, 0.84); add(P, { hip: 3.3, lean: 0.34, back: 1.9, hunch: -0.12 }, e); eyes(P, 'sit', W.door, env(u, 0, 0.16, 0.66, 0.9)); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 2.3, 10.2, 5.0], [-d * 0.15, -0.5, 0.8], [0, -0.95, -0.2], 0.3, [d, 0.1, -0.5]), e); },
  s_away(Q, u) { const P = Q.sit, e = env(u, 0.05, 0.4, 0.8, 1), d = inAxes('sit', W.door), a = Math.atan2(d[0], d[2]); add(P, { tw: -Math.sign(a) * 0.3, hy: -Math.sign(a) * 0.5, hp: 0.22, hunch: 0.08 }, e); },
  s_warm(Q, u) { const P = Q.sit, e = env(u, 0.04, 0.32, 0.78, 1), a = Math.atan2(BU[0], BU[2]); add(P, { tw: a * 0.62, lean: 0.14 }, e); eyes(P, 'sit', W.burn, e); for (const d of [1, -1]) { const q = a + d * 0.24; put(P, d > 0 ? 'L' : 'R', hand([S(q) * 6.2, 13.0 + 0.3 * d, Math.cos(q) * 6.2 + 1.2], [S(a) * 0.55, 0.85, Math.cos(a) * 0.55], [S(a), -0.1, Math.cos(a)], 0.08, [d, -0.9, 0]), e); } },
  s_door(Q, u) { const P = Q.sit, e = env(u, 0.04, 0.34, 0.86, 1), a = inAxes('sit', W.door); add(P, { tw: cl(Math.atan2(a[0], a[2]), -1, 1) * 0.4 }, e); eyes(P, 'sit', W.door, e); },
  s_shrug(Q, u) { const P = Q.sit, e = env(u, 0.05, 0.28, 0.44, 0.8); add(P, { sh: 0.95, hr: 0.16, hunch: 0.06 }, e); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 3.6, 10.2, 5.2], [d * 0.55, 0.05, 0.8], [d * 0.1, 0.95, -0.1], 0.15, [d, -0.6, -0.4]), e); },
  s_wrap(Q, u) { const P = Q.sit, e = env(u, 0.04, 0.34, 0.86, 1); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([-d * 0.5, 12.6 + d * 0.5, 3.2], [-d * 0.9, 0.15, -0.2], [0, 0, -1], 0.85, [d, -0.5, 0.3]), e); add(P, { hunch: 0.16, hp: 0.16, sh: 0.3 }, e); },
  s_back(Q, u) { const P = Q.sit, e = env(u, 0.02, 0.34, 0.9, 1.2), B = inAxes('sit', W.back); add(P, { lean: 0.44, back: 0.8 }, e); eyes(P, 'sit', W.back, e); put(P, 'L', at([B[0] * 0.7, 11.6, Math.min(B[2], 9.8)], [-0.1, 0.1, 1], [-0.2, -0.95, 0], 0.4, [1, -0.4, 0]), e); },
  s_answer(Q, u) { const P = Q.sit, e = env(u, 0.3, 0.5, 1.2, 1.6); add(P, { hunch: -0.3, lean: -0.08, hp: -0.14 }, e); eyes(P, 'sit', W.mute, e); },
  s_still() {},
  // ── кто ушёл ──
  f_go(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.36, 0.56, 0.92); add(P, { face: -1.0, lean: 0.05 }, e); P.at = [-1.6 * e, 0, 0.4 * e]; const s = S(u * TAU * 3); P.fl = [P.fl[0], 0.9 * Math.max(0, s) * 4 * e * (1 - e), P.fl[2] + 0.9 * e, P.fl[3]]; P.fr = [P.fr[0], 0.9 * Math.max(0, -s) * 4 * e * (1 - e), P.fr[2] - 0.5 * e, P.fr[3]]; put(P, 'L', hand([3.6, 12.6, 1.2], DOWN, [-1, 0, 0], 0.4, [0.6, -0.1, -1]), e); },
  f_door(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.24, 0.72, 0.94), d = inAxes('burn', W.door), a = Math.atan2(d[0], d[2]); add(P, { tw: cl(a, -1.2, 1.2) * 0.5 }, e); eyes(P, 'burn', W.door, e); const k = a < 0 ? 'R' : 'L', s = a < 0 ? -1 : 1; put(P, k, hand([S(a) * 5.4 + s * 0.6, 18.4, Math.cos(a) * 5.4], [S(a) * 0.4, 1, Math.cos(a) * 0.4], [S(a), -0.1, Math.cos(a)], 0.95, [s, -0.9, 0]), env(u, 0.14, 0.36, 0.52, 0.78)); },
  f_match(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.2, 0.3, 0.42), h = env(u, 0.26, 0.42, 0.7, 0.92); put(P, 'L', hand([3.0, 12.6, 1.9], [-0.15, -0.9, 0.3], [-0.9, 0, -0.3], 0.6, [0.9, 0, -0.9]), Math.max(e, 0)); put(P, 'L', hand([3.6, 20.4, 1.4 + 0.35 * S(u * TAU * 9) * env(u, 0.4, 0.46, 0.62, 0.7)], [-0.25, 1, 0], [-0.9, 0, -0.1], 0.75, [1, -0.7, 0]), h); add(P, { hr: -0.24, hy: 0.16, hp: -0.1 }, h); Q.box = env(u, 0.24, 0.3, 0.74, 0.88); Q.smoke = Math.max(Q.smoke, 0.5 + 0.5 * env(u, 0.1, 0.3, 0.8, 1)); },
  f_knock(Q, u, t, b) { const P = Q.burn, e = env(u, 0.02, 0.2, 0.66, 0.92), k = knocks(u, b); put(P, 'R', hand([-2.0, 18.2, 4.8 + 1.5 * k], [0.15, 1, 0.3], [0.1, -0.1, 1], 1, [-1, -0.9, 0]), e); add(P, { hp: -0.16, lean: 0.03 * k }, e); Q.smoke = Math.max(Q.smoke, 0.5 + 0.5 * sm(u / 0.5)); },
  f_up(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.34, 0.76, 0.98); add(P, { hp: -0.88, hunch: -0.18, lean: -0.08 }, e); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 4.0, 12.6, 1.6], [d * 0.25, -0.75, 0.5], [d * 0.2, 0.5, 0.85], 0.2, [d * 0.6, -0.1, -1]), e); },
  f_wave(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.26, 0.68, 0.94); put(P, 'R', hand([-4.2 + 0.5 * S(u * TAU * 2.5), 20.6, 2.6], [-0.1 + 0.3 * S(u * TAU * 2.5), 1, 0.1], [0.1, -0.1, 1], 0.1, [-1, -0.7, 0.1]), e); add(P, { hp: -0.24, hy: -0.2 }, e); Q.smoke = Math.max(Q.smoke, 0.5 + 0.4 * e); },
  f_look(Q, u) { const P = Q.burn, e = env(u, 0.06, 0.36, 0.8, 1), d = inAxes('burn', W.sit); add(P, { tw: cl(Math.atan2(d[0], d[2]), -1, 1) * 0.4 }, e); eyes(P, 'burn', W.sit, e); },          // на того, кто сидит
  f_ahead(Q, u) { const P = Q.burn, e = env(u, 0.06, 0.34, 0.8, 1), d = inAxes('burn', W.mute); add(P, { tw: cl(Math.atan2(d[0], d[2]), -1, 1) * 0.45 }, e); eyes(P, 'burn', W.mute, e); },          // на спину того, кто впереди
  f_rap(Q, u, t, b) { ACT.f_knock(Q, u, t, b); }, f_cough(Q, u, t, b) { ACT.f_self(Q, u, t, b); add(Q.burn, { hp: 0.24, hunch: 0.06 }, env(u, 0.14, 0.24, 0.3, 0.5)); },
  f_boots(Q, u) { ACT.f_step(Q, u); add(Q.burn, { hp: 0.42 }, env(u, 0.1, 0.32, 0.7, 0.96)); },
  f_cap(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.2, 0.84, 0.99), low = env(u, 0.24, 0.42, 0.62, 0.8); put(P, 'R', hand([-1.9, 22.4, 3.0], [0.5, 0.75, -0.3], [0.5, -0.7, 0], 0.6, [-1, -0.5, 0.2]), e); put(P, 'R', hand([-0.4, 15.4, 5.2], [0.6, 0.1, 0.5], [0.1, 0.9, -0.2], 0.55, [-1, -0.9, 0]), low); add(P, { hp: 0.2 }, low); Q.capOff = env(u, 0.18, 0.24, 0.78, 0.84) > 0.5 ? Math.max(0.02, low) : 0; },
  f_coat(Q, u) { const P = Q.burn, e = env(u, 0.04, 0.24, 0.6, 0.9), k = knocks(u, null, 3); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * (2.9 - 0.3 * k), 16.6 - 2.6 * sm((u - 0.3) / 0.3), 2.9 + 0.3 * k], [-d * 0.4, -0.5, -0.1], [-d * 0.7, 0, -0.7], 0.12, [d, -0.4, -0.2]), e); add(P, { hp: 0.2 }, e); const w = env(u, 0.2, 0.5, 0.8, 1); Q.coat.sway += 0.09 * S(u * TAU * 1.6) * w; Q.coat.rise += 0.7 * w; },
  f_turn(Q, u) { const P = Q.burn, k = sm((u - 0.04) / 0.84), m = env(u, 0.04, 0.16, 0.74, 0.9), s = S(k * TAU * 4); P.face = (P.face || 0) - k * TAU; P.fl = [P.fl[0], 0.8 * Math.max(0, s) * m, P.fl[2], P.fl[3]]; P.fr = [P.fr[0], 0.8 * Math.max(0, -s) * m, P.fr[2], P.fr[3]]; add(P, { hp: -0.2 }, m); P.tail = [P.tail[0] + 1.3 * m, P.tail[1]]; for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 4.1, 12.4, 0.8], DOWN, [-d, 0, 0], 0.35, [d * 0.6, -0.1, -1]), m * 0.8); },
  f_sink(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.4, 0.74, 0.98); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 4.0, 11.8, 0.3], [0, -1, 0], [-d, 0, 0], 0.3, [d * 0.5, 0, -1]), e); add(P, { sink: 2.7, hp: 0.1, hunch: -0.16, sh: 0.5 }, e); },
  f_hide(Q, u) { const P = Q.burn, e = env(u, 0.02, 0.28, 0.74, 0.98); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 2.3, 20.4, 3.3], [-d * 0.3, 1, -0.1], [-d * 0.6, 0, -0.8], 0.7, [d, -0.6, 0.2]), e); add(P, { sink: 0.9, hp: 0.26, sh: 0.5 }, e); P.at = [0, 0, -1.4 * e]; },
  f_self(Q, u, t, b) { const P = Q.burn, e = env(u, 0.02, 0.2, 0.66, 0.92), k = knocks(u, b, 2); put(P, 'R', hand([-1.5, 17.4, 4.3 - 0.9 * k], [0.75, 0.35, -0.2], [0, 0, -1], 1, [-1, -0.7, 0.3]), e); add(P, { hp: 0.16, hy: -0.2 }, e); Q.smoke = Math.max(Q.smoke, 0.5 + 0.5 * k); },
  f_flare(Q, u) { const e = env(u, 0.02, 0.3, 0.8, 1), P = Q.burn; Q.ember = mix(Q.ember, 1.15, e); Q.smoke = mix(Q.smoke, 0.95, e); add(P, { hp: 0.14, hunch: 0.1 }, e); },
  f_open(Q, u) { const e = env(u, 0.02, 0.34, 0.9, 1.2), P = Q.burn; Q.ember = mix(Q.ember, 1.25, e); Q.smoke = mix(Q.smoke, 1, e); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 3.7, 13.6 + 0.3 * S(u * 9 + d), 5.0], [-d * 0.15, 0.75, 0.5], [-d * 0.35, -0.3, -0.9], 0.06, [d, -0.8, -0.1]), e); add(P, { hp: 0.16 }, e); },
  f_far(Q, u) { const P = Q.burn, e = sm(u / 0.55); P.face = (P.face || 0) + 2.1 * e; add(P, { hp: -0.3, hunch: -0.1 }, e); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 4.0, 12.2, 0.6], DOWN, [-d, 0, 0], 0.35, [d * 0.6, -0.1, -1]), e); },
  f_step(Q, u) { const P = Q.burn, k = sm(u / 0.66), s = S(k * TAU * 2), m = env(u, 0, 0.12, 0.5, 0.7); P.at = [0, 0, -2.4 * env(u, 0, 0.2, 0.3, 0.66)]; P.fl = [P.fl[0], 0.9 * Math.max(0, s) * m, P.fl[2], P.fl[3]]; P.fr = [P.fr[0], 0.9 * Math.max(0, -s) * m, P.fr[2], P.fr[3]]; Q.smoke = Math.max(Q.smoke, 0.45 + 0.55 * k); },
  // ── кто ведёт учёт ──
  l_laugh(Q, u, t) { const e = env(u, 0.04, 0.24, 0.68, 0.96); shakeOf(Q, e, t); put(Q.laugh, 'L', hand([1.6, 7.4, 2.7], [-0.9, 0.1, -0.1], [0, 0, -1], 0.3, [1, -0.3, 0.1]), e * 0.9); },
  l_find(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.18, 0.78, 0.96), k = sm((u - 0.2) / 0.5); put(P, 'R', hand([-1.5, 8.7, 4.6 - 2.6 * k], [0.55, -0.55, 0.5], [0.35, -0.8, -0.3], 0.7, [-1, -0.3, -0.4]), e); add(P, { hp: 0.36 }, e); },
  l_bell(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.24, 0.66, 0.94); eyes(P, 'laugh', W.bell, e); pointTo(P, bDir, e, Q); const r = u - 0.3; if (r > 0) Q.bell = 0.5 * S(r * 34) * Math.exp(-r * 4.2); },
  l_two(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.22, 0.78, 0.97), one = sm((u - 0.44) / 0.1); put(P, 'L', hand([4.4, 12.3, 3.6], [0, 1, 0.05], [0.1, 0, 1], 0.9, [1, -0.8, 0], [0.05, mix(0.05, 1, one), 1, 1]), e); add(P, { hy: 0.2, hp: -0.1 }, e); },
  l_map(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.2, 0.84, 1); Q.strip = env(u, 0.14, 0.42, 0.76, 0.96); add(P, { hp: 0.34, hy: -0.3, lean: 0.12 }, e); put(P, 'R', hand([-2.9, 6.9 - 3.0 * sm((u - 0.3) / 0.36), 4.6], [0.1, -0.6, 0.75], [0.7, -0.5, 0], 0.7, [-1, -0.2, -0.5]), env(u, 0.2, 0.36, 0.72, 0.9)); },
  l_shut(Q, u) { const P = Q.laugh; Q.book.open *= 1 - sm((u - 0.2) / 0.16); put(P, 'R', hand([-1.9, 8.2, 3.6], [0.7, -0.5, 0.3], [0.3, -0.9, 0], 0.15, [-1, -0.2, -0.4]), env(u, 0.05, 0.3, 0.6, 0.9)); add(P, { hp: -0.18 }, env(u, 0.34, 0.5, 0.8, 1)); },
  l_yield(Q, u) { ACT.l_shut(Q, u); const e = env(u, 0.38, 0.62, 1, 1.4); eyes(Q.laugh, 'laugh', W.burn, e); add(Q.laugh, { tw: 0.16 }, e); },          // закрыл книгу и обернулся к тому, кто горит: дальше говорит огонь
  l_ear(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.26, 0.76, 0.97); put(P, 'L', hand([4.1, 12.2, 1.2], [-0.3, 0.95, 0.1], [0.1, 0.1, 1], 0.35, [1, -0.7, 0]), e); add(P, { hr: -0.28, hy: 0.5, hp: -0.14, lean: 0.06 }, e); Q.air += 0.5 * S(u * TAU * 2) * e; },
  l_blank(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.32, 0.78, 1), a = Math.atan2(gDir[0], gDir[2]); Q.book = { p: mix3(Q.book.p, [S(a) * 3.4 - 0.2, 7.6, Math.cos(a) * 3.4 + 1.2], e), yaw: a * e, tilt: mix(Q.book.tilt, 1.02, e), roll: mix(Q.book.roll, 0, e), open: Q.book.open }; for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([S(a) * 3 + Math.cos(a) * d * 2.5, 6.6, Math.cos(a) * 3 - S(a) * d * 2.5 + 0.6], [S(a) * 0.5, 0.75, Math.cos(a) * 0.5], [-Math.cos(a) * d, 0, S(a) * d], 0.5, [d, -0.7, -0.2]), e); eyes(P, 'laugh', W.guest, e * 0.7); Q.pencilAway = e > 0.35; },
  l_exit(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.26, 0.72, 0.96); eyes(P, 'laugh', W.door, e); pointTo(P, dDir, e, Q); },
  l_keys(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.24, 0.74, 0.96); put(P, 'R', hand([-3.1, 12.9, 4.6], [0.1, 0.9, 0.4], [0.9, 0, 0.1], 0.85, [-1, -0.8, 0]), e); Q.keys = e; Q.pencilAway = e > 0.3; Q.keySway = 0.34 * S(u * TAU * 4) * env(u, 0.24, 0.34, 0.6, 0.76); add(P, { hp: -0.2, hy: -0.16 }, e); },
  l_write(Q, u, t, b) { const P = Q.laugh, e = env(u, 0.02, 0.16, 0.84, 0.98), k = knocks(u, b, 3); put(P, 'R', hand([-1.1 + 0.5 * (1 - Math.cos(u * 3 * TAU)) * (1 - 0.6 * k), 8.6 - 0.35 * k, 4.4 - 2.2 * u], [0.55, -0.55, 0.5], [0.35, -0.8, -0.3], 0.8, [-1, -0.3, -0.4]), e); add(P, { hp: 0.34 }, e); },
  l_peer(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.28, 0.84, 1.05), a = Math.atan2(gDir[0], gDir[2]); add(P, { tw: cl(a, -1, 1) * 0.45 }, e); eyes(P, 'laugh', W.guest, e); put(P, 'R', hand([-2.9, 13.1, 2.9], [0.85, 0.15, 0.3], [0.1, -0.9, 0.2], 0.05, [-1, -0.4, 0.1]), e); Q.pencilAway = e > 0.2; },
  l_page(Q, u) { const P = Q.laugh, k = sm((u - 0.2) / 0.4); Q.flip = u > 0.2 && u < 0.62 ? k : 0; put(P, 'R', hand([-2.6 + 4.2 * k, 8.4 + 1.5 * S(k * Math.PI), 4.0], [0.5, -0.6, 0.4], [0.4, -0.8, 0], 0.4, [-1, -0.3, -0.4]), env(u, 0.04, 0.2, 0.66, 0.92)); },
  l_cross(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.2, 0.6, 0.92), k = sm((u - 0.24) / 0.14); put(P, 'R', hand([-2.0 + 3.0 * k, 8.5, 4.4 - 0.6 * k], [0.5, -0.6, 0.45], [0.35, -0.8, -0.3], 0.8, [-1, -0.3, -0.4]), e); add(P, { hp: 0.3 }, e); },
  l_tear(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.2, 0.34, 0.6), k = sm((u - 0.2) / 0.14); put(P, 'R', hand([-0.6 - 3.0 * k, 8.6 + 2.2 * k, 3.9], [0.4, -0.3, 0.7], [0.4, -0.8, 0], 0.7, [-1, -0.3, -0.4]), e); Q.pencilAway = e > 0.3; if (u > 0.24) Q.sheet = { u: sm((u - 0.3) / 0.6), x: -5.2, z: 2.6 }; },
  l_warm(Q, u) { const P = Q.laugh, e = env(u, 0.06, 0.34, 0.86, 1.1), d = inAxes('laugh', W.burn), a = Math.atan2(d[0], d[2]); eyes(P, 'laugh', W.burn, e); put(P, 'L', hand([S(a) * 6.2 + 1.4, 11.2, Math.cos(a) * 6.2], [S(a) * 0.5, 0.86, Math.cos(a) * 0.5], [S(a), -0.1, Math.cos(a)], 0.06, [1, -0.8, 0]), e); },
  l_close(Q, u) { const P = Q.laugh; Q.book.open *= 1 - sm((u - 0.16) / 0.3); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 1.5 + 0.8, 7.7, 4.0], [-d * 0.5, -0.2, 0.75], [0, -1, -0.1], 0.12, [d, -0.3, -0.5]), sm((u - 0.1) / 0.4)); add(P, { hp: -0.1 }, sm((u - 0.3) / 0.4)); Q.pencilAway = u > 0.12; },
  l_you(Q, u, t) { const P = Q.laugh, e = env(u, 0.02, 0.24, 1.0, 1.5); pointTo(P, gDir, e, Q); add(P, { hp: 0.3, hy: 0.1 }, e); P.R = { ...P.R, c: mix(P.R.c, 0.9, e), fc: [mix(P.R.c, 0.02, e), 1, 1, 1] }; Q.pencilAway = e > 0.3; shakeOf(Q, 0.35 * env(u, 0.7, 0.9, 1.3, 1.6), t); },          // показывает на гостя, не поднимая глаз от книги
  l_seek(Q, u) { const P = Q.laugh, e = env(u, 0.02, 0.2, 0.85, 1); add(P, { hy: 1.0 * S(u * TAU * 0.9), hp: -0.16 }, e); },
  l_hush(Q, u, t) { shakeOf(Q, env(u, 0, 0.14, 0.4, 0.56), t); add(Q.laugh, { hp: 0.14 }, sm((u - 0.56) / 0.3)); },
  // ── кто молчит ── рука к ручке, которой нет; полслова; четверть поворота головы — один раз за вечер
  m_knob(Q, u) { const P = Q.mute, e = env(u, 0.02, 0.36, 0.6, 0.96), d = Math.hypot(KN[0], KN[2]), k = Math.min(1, 7.4 / d); add(P, { lean: 0.06, tw: cl(Math.atan2(KN[0], KN[2]), -0.6, 0.6) * 0.3 }, e); put(P, KN[0] < 0 ? 'R' : 'L', hand([KN[0] * k * 0.8, KN[1] - 0.4, KN[2] * k * 0.9], [KN[0] / d * 0.3, 0.1, 1], [KN[0] < 0 ? 0.9 : -0.9, -0.2, 0], 0.5, [KN[0] < 0 ? -0.9 : 0.9, -0.8, 0]), e); add(P, { hp: 0.1 }, e); },
  m_still() {},
  m_drawn(Q, u) { ACT.m_knob(Q, cl((u - 0.2) / 0.8)); },          // то же, но рука приходит к концу строки — к слову «нарисован»
  m_air(Q, u) { const P = Q.mute, e = env(u, 0.04, 0.4, 1, 1.4); add(P, { sh: 0.5, hp: -0.3, hunch: -0.1 }, e); },
  m_drop(Q, u) { const P = Q.mute, e = env(u, 0.06, 0.4, 0.8, 1); add(P, { sh: -0.3, hp: 0.3, hunch: 0.08 }, e); },
  m_voice(Q, u) { const P = Q.mute, e = env(u, 0, 0.14, 1.2, 1.7), d = inAxes('mute', W.guest), a = Math.atan2(d[0], d[2]); add(P, { hy: Math.sign(a) * 1.05, tw: Math.sign(a) * 0.3, hp: -0.04 }, e); },
  // ── сцена ──
  p_light(Q, u) { Q.lift = env(u, 0.04, 0.34, 0.8, 1); },
  p_chair(Q, u) { if (u > 0.65) LEFT.p_chair(Q); },          // только в полной темноте (p_dark): фонарь открыли — стул стоит не там. При свете сам он не ездит
  p_steam(Q, u) { Q.kettle.steam = Math.max(Q.kettle.steam, 0.85 * sm((u - 0.06) / 0.4)); },          // примус холодный, а из носика пар: чайник ставят не здесь
  p_dark(Q, u) { Q.dim = Math.max(Q.dim, sm((u - 0.1) / 0.55)); Q.lift -= 0.5 * sm(u / 0.5); },
  p_back(Q, u) { Q.dim = 1 - sm((u - 0.1) / 0.8); },
  p_low(Q, u) { Q.dim = Math.max(Q.dim, 0.8 * env(u, 0.04, 0.4, 0.8, 1)); },
  p_watch(Q, u) { const e = env(u, 0.06, 0.36, 0.86, 1); eyes(Q.laugh, 'laugh', W.burn, e); eyes(Q.sit, 'sit', W.burn, e); Q.lamp.hp -= 0.05 * e; },
  p_glass(Q, u) { Q.glow = env(u, 0.06, 0.34, 0.8, 1); },
  // пальто и рядом с ним не один, а двое: ладони к горящему. Человек с фонарём — свободной рукой
  p_warm(Q, u) { const P = Q.lamp, e = env(u, 0.06, 0.36, 0.84, 1.1), d = inAxes('lamp', W.burn), a = Math.atan2(d[0], d[2]) - (P.face || 0); put(P, 'L', hand([S(a) * 6.4 + 1.0, 12.8, Math.cos(a) * 6.4 + 0.4], [S(a) * 0.5, 0.86, Math.cos(a) * 0.5], [S(a), -0.1, Math.cos(a)], 0.08, [1, -0.8, 0]), e); },
  // сосед протёр стекло: то, что светится у него в руке
  h_wipe(Q, u) { const P = Q.hall, e = env(u, 0.02, 0.24, 0.8, 1), k = u * TAU * 2.2; Q.glow = e; put(P, 'L', hand([1.5, 10.6, 5.4], [-0.35, 0.45, 0.8], [-0.5, 0.2, -0.85], 0.45, [1, -0.4, -0.4]), e); put(P, 'R', hand([0.1 + 0.7 * Math.cos(k), 11.0 + 0.6 * S(k), 6.0], [0.75, 0.35, 0.4], [0.35, -0.1, 0.9], 0.2, [-1, -0.4, -0.2]), e); add(P, { hp: 0.2 }, e); },
  p_blink(Q, u) { Q.blink = (u > 0.2 && u < 0.27) || (u > 0.5 && u < 0.56); },
  p_forget(Q, u) { const e = env(u, 0.06, 0.4, 0.86, 1); ACT.s_away(Q, u); add(Q.laugh, { hy: 0.9, hp: 0.1 }, e); add(Q.burn, { hy: -0.8, tw: -0.3 }, e); },
  p_hall(Q, u) { Q.toHall = Math.max(Q.toHall, sm((u - 0.05) / 0.7)); },
  p_hall2(Q, u) { Q.toHall = 1; },
  p_after(Q, u) { Q.toHall = 1 - sm((u - 0.1) / 0.7); Q.chair.turn -= 1.5 * sm((u - 0.2) / 0.6); },
  p_out(Q, u) { Q.toHall = 1 - sm(u / 0.3); Q.dim = Math.max(Q.dim, sm((u - 0.3) / 0.5)); },
  // ── пальто ──
  c_sleeve(Q, u) { sleeve(Q, 'R', env(u, 0.05, 0.6, 1, 1.3), 0.5); },
  c_fall(Q, u) { sleeve(Q, 'R', 1 - sm(u / 0.24), 0.5); Q.coat.sway += 0.05 * S(u * 16) * (1 - sm(u)); },
  c_tag(Q, u) { Q.coat.tag += 0.7 * S(u * 15) * (1 - sm(u)) * sm(u / 0.1); },
  c_one(Q, u) { if (u > 0.27) ACT.c_tag(Q, (u - 0.27) / 0.73); },          // «Вышла. Буду»: номерок качнулся на «А я одна»
  c_drip(Q, u) { Q.drip = u; }, c_horse(Q, u) { Q.coat.nod -= 0.12 * env(u, 0.05, 0.3, 0.4, 0.7); Q.coat.turn += 0.12 * S(u * 12) * (1 - sm(u)); },
  c_hug(Q, u) { sleeve(Q, 'L', env(u, 0.05, 0.6, 1, 1.4), 1); }, c_hug2(Q, u) { sleeve(Q, 'L', 1 - sm((u - 0.6) / 0.4), 1); Q.coat.turn += 0.1 * S(u * Math.PI); },
  c_hand(Q, u) { sleeve(Q, 'R', env(u, 0.05, 0.6, 1, 1.4), 0.9); }, c_hand2(Q, u) { sleeve(Q, 'R', 1, 0.9 + 0.1 * S(u * 9) * (1 - u)); Q.page = 0.5 * env(u, 0.3, 0.5, 0.6, 0.9); }, c_hand3(Q, u) { sleeve(Q, 'R', 1 - sm((u - 0.3) / 0.5), 0.9); },
  c_year(Q, u) { const e = env(u, 0.04, 0.3, 0.72, 1); Q.lift = Math.max(Q.lift, 0.9 * e); Q.coat.tag += 0.5 * S(u * 13) * (1 - sm(u / 0.7)); },          // свет на миг — на номерке
  c_still() {}, c_two(Q, u) { Q.twin = env(u, 0.04, 0.3, 1, 1.4); },          // «вдвоём»: у пальто две тени
  c_ticket(Q, u) { Q.coat.tag += 1.1 * S(u * 11) * (1 - sm(u)) * sm(u / 0.1); Q.dim = 0.7 * env(u, 0.1, 0.4, 0.8, 1); },
};
// стук: два коротких удара; b — в какие доли строки, если она поётся
function knocks(u, b, n = 2) { const at = b || Array.from({ length: n }, (_, i) => 0.3 + i * 0.16); let k = 0; for (const a of at) { const d = u - a; if (d > -0.05 && d < 0.12) k = Math.max(k, d < 0 ? sm((d + 0.05) / 0.05) : 1 - sm(d / 0.12)); } return k; }
// показывает карандашом
function pointTo(P, d, e, Q) { const a = Math.atan2(d[0], d[2]), A = [-2.6 + d[0] * 5.6, 12.0 + d[1] * 5.6, 1 + d[2] * 5.6]; put(P, 'R', hand(A, [d[0], d[1] + 0.1, d[2]], [0.3 * Math.cos(a), -0.9, -0.3 * S(a)], 0.72, [-1, -0.8, 0]), e); add(P, { tw: cl(a, -1.2, 1.2) * 0.25 }, e); Q.pencil = mix3([0.15, -0.72, 0.68], [d[0], d[1] + 0.06, d[2]], sm(e * 1.4)); }
// рукав пустого пальто идёт сам: вверх и вперёд, к книге
function sleeve(Q, d, e, k) { const s = d === 'L' ? 1 : -1, P = Q.coat.P; const from = { p: [s * 3.95, 11.5, 0.35], f: DOWN, n: [-s, 0, 0], c: 0.3, e: [s * 0.4, -0.1, -1] }; P[d] = blend(P[d] || from, { p: [s * 3.2, 11.5 + 5.2 * k, 0.6 + 6.4 * k], f: [0, 0.1, 1], n: [0, -1, 0], c: 0.3, e: [s * 0.9, -0.8, -0.2] }, e); }

// что остаётся после движения: предметы сцены помнят
const LEFT = { s_kettle: Q => { Q.kettle.on = 'primus'; }, s_chair: Q => { Q.chair.turn += 0.34; Q.chair.z += 0.7; }, l_shut: Q => { Q.book.open = 0; }, l_yield: Q => { Q.book.open = 0; }, l_close: Q => { Q.book.open = 0; Q.pencilAway = true; }, p_steam: Q => { Q.kettle.steam = Math.max(Q.kettle.steam, 0.85); }, l_blank: Q => { Q.book.open = 1; }, p_chair: Q => { Q.chair.z -= 1.5; Q.chair.turn -= 0.5; }, l_tear: Q => { Q.sheet = { u: 1, x: -5.2, z: 2.6 }; }, p_dark: Q => { Q.dim = 1; }, p_back: Q => { Q.dim = 0; }, f_far: Q => { ACT.f_far(Q, 1); }, s_dust: (Q, ago) => { Q.snow = Math.max(0, 0.75 - ago / 20); }, p_hall: Q => { Q.toHall = 1; }, p_after: Q => { Q.toHall = 0; Q.chair.turn -= 1.5; }, p_out: Q => { Q.toHall = 0; Q.dim = 1; }, s_drink: Q => { Q.cup.steam = 0; }, c_sleeve: Q => sleeve(Q, 'R', 1, 0.5), c_fall: Q => { delete Q.coat.P.R; }, c_hug: Q => sleeve(Q, 'L', 1, 1), c_hug2: Q => { delete Q.coat.P.L; }, c_hand: Q => sleeve(Q, 'R', 1, 0.9), c_hand3: Q => { delete Q.coat.P.R; } };
const OPEN = new Set(['l_find', 'l_write', 'l_page', 'l_cross', 'l_tear', 'l_map', 'l_blank']);        // для этого книга нужна раскрытой

// ── КТО ЧТО ДЕЛАЕТ НА СТРОКЕ ──
// Жест не показывает слово: лучше ничего, чем указка. «Ещё горит»: [куплет][строка][кто остался, кто ушёл, кто ведёт учёт]. У соседних песен дела свои: «Ещё кружок» — ROUND, «Вышла. Буду» — OUT; «Ещё светло» — о пустом здании, там движется один свет (LIGHT)
export const VERSE = [
  [['s_kettle', 'f_go', 'l_find'], ['s_feel', 'f_door', 'l_bell'], ['s_chair', 'f_match', 'l_two'], ['s_crumbs', 'f_knock', 'l_hush']],
  [['s_cup', 'f_up', 'l_map'], ['s_letter', 'f_look', 'l_shut'], ['s_collar', 'f_cap', 'l_ear'], ['s_dust', 'f_coat', 'l_blank']],
  [['s_ready', 'f_turn', 'm_drawn'], ['s_invite', 'f_sink', 'l_yield'], ['s_hand', 'f_hide', 'l_write'], ['s_rise', 'f_self', 'l_peer']],
];
// «Уже без нас» — замерли все. Греются один раз, в конце перехода, и тогда все разом
export const REFRAIN = [[['f_flare'], ['s_away'], ['p_light'], ['l_page']], [['s_crumbs', 'f_flare'], ['l_cross'], ['m_knob'], ['s_still']], [['l_close'], ['s_drink'], ['f_far']]];
export const BRIDGE = [['l_tear'], ['p_dark', 'p_chair'], ['f_open'], ['p_back', 's_warm', 'l_warm', 'f_open']];
export const ENDS = [['m_voice', 's_answer'], ['s_back'], ['l_you']];
// «Ещё кружок»: строки идут по кругу — кто остаётся, кто ушёл, кто ведёт учёт; конец — остался, ушёл, остался в том самом пальто
export const ROUND = {
  verse: [[['s_kettle'], ['f_door'], ['l_keys'], ['s_door']], [['s_cup'], ['f_wave'], ['l_ear'], ['s_dust']], [['s_ready'], ['f_sink'], ['p_steam'], ['s_chair']]],
  refrain: [[['f_flare'], ['s_away'], ['p_light'], ['l_page']], [['s_warm', 'f_flare'], ['f_coat'], ['l_cross'], ['s_back']], [['l_close'], ['s_drink'], ['f_far']]],
  bridge: [['s_drink'], ['f_boots'], ['p_light'], ['s_warm', 'l_warm', 'f_open']], end: [['l_exit'], ['s_door'], ['s_rise']],
};
// «Вышла. Буду»: поёт ушедший, он один и движется, на пяти строках из двенадцати; припев — от пальто, и шевелится в нём один номерок. На прочих строках — ничего
const ONE = ['c_one'];
export const OUT = { verse: [[[], ['f_ahead'], [], ['f_cap']], [['f_coat'], [], [], []], [['f_rap'], [], ['f_cough'], []]], refrain: [[ONE, ONE, ONE, ONE], [ONE, ONE, ONE, ONE], [ONE, ONE, ONE]], bridge: [[], [], [], []], end: [ONE, ONE, ONE] };
// «Ещё светло»: куда идёт свет на каждой строке. Приходит за такт до неё, в пустом такте: сперва увидел, потом сказал. Вещь — та, о которой речь, или такая, что слову не перечит; последняя строка — к гостю, единственный раз: спросили его
export const LIGHT = {
  verse: [['door', 'kPrimus', 'back', 'floor'], ['knob', 'cup', 'wire', 'seatEdge'], ['kFloor', 'desk', 'knob', 'floor']],
  refrain: [['door', 'sit', 'coat', 'back'], ['kPrimus', 'bell', 'sit', 'knob'], ['door', 'sit', 'back']], bridge: ['back', 'cup', 'coat', 'knob'], end: 'guest',
};
// «Ремарки»: строфа о том, на кого смотрят; последняя — о госте, концы её — ниже (cuesEnd); новый круг — по строке от каждого
export const CUE = { part: [[['p_low'], ['s_door'], ['s_shrug'], ['s_wrap']], [['f_step'], ['f_open'], ['s_warm', 'l_warm', 'p_warm'], ['h_wipe']], [['l_hush'], ['p_blink'], ['l_hush'], []], [['m_still'], ['p_forget'], ['m_air'], ['m_drop']]], last: [['p_hall'], ['p_hall2']], again: [['s_door'], ['f_step'], ['l_hush'], ['m_still']] };
// «Номерок»: шесть четверостиший и конец. Пальто висит; шевельнулось — и это видно: рукав потеплел и опал, свет на номерке, две тени, рукав к книге. В припевах — слова и отпавшие буквы. На «конём и дождём» — ничего: ни в картинке, ни в звуке
const HUNG = Array(4).fill('c_still');
export const TAG = { part: [['c_still', 'c_still', 'c_sleeve', 'c_fall'], ['c_still', 'c_still', 'c_still', 'c_year'], HUNG, ['c_still', 'c_still', 'c_still', 'c_two'], ['c_still', 'c_hand', 'c_hand2', 'c_hand3'], HUNG], end: [HUNG, [HUNG, HUNG]] };
export const LAG = { burns: 0.1, cues: 1.2, tag: 0 };     // через сколько долей после начала строки пошло движение: в «Ремарках» — на полшага позже слова, в тот воздух, что стоит в строке после точки
const SPANS = { burns: 5.9, cues: 2.7 };           // сколько долей оно длится; у вальса — всю строку
export function actsOf(id, L) {
  const K = kindOf(id), own = { round: ROUND, out: OUT }[id]; if (id === 'light') return []; if (own) return L.k === 'verse' || L.k === 'refrain' ? own[L.k][L.v][L.line] : L.k === 'bridge' ? own.bridge[L.line] : L.k === 'end' ? own.end[L.end] : [];
  if (K === 'burns') return L.k === 'verse' ? CAST.indexOf(L.who) < 0 ? [] : [VERSE[L.v][L.line][CAST.indexOf(L.who)]] : L.k === 'refrain' ? REFRAIN[L.v][L.line] : L.k === 'bridge' ? BRIDGE[L.line] : L.k === 'end' ? ENDS[L.end] : [];
  if (K === 'cues') return L.k === 'part' ? CUE.part[L.i][L.line] : L.k === 'last' ? CUE.last[L.line] : L.k === 'again' ? CUE.again[L.line] : [];
  return L.k === 'part' ? [TAG.part[L.i][L.line]] : L.k === 'end' ? [L.half ? TAG.end[1][L.end][L.line] : TAG.end[0][L.line]] : [];
}
// чьё это движение — по первой букве имени; сцена и взгляды задевают нескольких
const WHOSE = { s: ['sit'], f: ['burn'], l: ['laugh'], m: ['mute'], c: ['coat'], p: ['lamp'], h: ['hall'] }, MANY = { p_watch: ['sit', 'laugh', 'lamp'], p_forget: ['sit', 'laugh', 'burn'], p_glass: ['hall'], p_blink: ['hall'], p_steam: [], f_coat: ['burn', 'coat'] };
export const whoseOf = a => MANY[a] || WHOSE[a[0]] || [];
// стуки ложатся в ударные доли строки
const HITS = { f_knock: [1, 2], f_rap: [2, 3], f_self: [2, 3], f_cough: [1.5], l_write: [1, 2, 3] };

// смесь двух кадров: числа — числом, руки — с направлениями в единицу; чего нет в одном из них, то остаётся как есть
const NORM = new Set(['f', 'n']), blendQ = (a, b, w, key) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * w : Array.isArray(a) && Array.isArray(b) ? (v => (NORM.has(key) ? unit(v) : v))(a.map((v, i) => blendQ(v, b[i], w))) : a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) ? Object.fromEntries(Object.keys(a).map(k => [k, k in b ? blendQ(a[k], b[k], w, k) : a[k]])) : a);
// движение кончилось, а рука ещё в пути: отпускает за TAIL его времени, а не разом
const TAIL = 0.24, ease = (Q, a, u, t, left) => { const E = structuredClone(Q); ACT[a](E, 1, t); if (left) left(Q); return blendQ(Q, E, 1 - sm((u - 1) / TAIL)); };
// на гостя никто из четверых не смотрит: проходит взглядом мимо него — опускает глаза. Один раз за все вечера — смотрят (Q.bold: «Начали выходить»)
function shy(Q) { for (const id of CAST) { const P = Q[id], p = inAxes(id, W.guest), y = Math.atan2(p[0], p[2]) - (P.face || 0) - P.pel - P.tw - P.hy, d = Math.abs(Math.atan2(S(y), Math.cos(y))); P.hp += 0.62 * (1 - sm(d / 0.72)) * (1 - ((Q.bold || {})[id] || 0)); } return Q; }

// ── ХОДЯТ ── pts — точки мира [x, z]; w — сколько пройдено, 0…1; y0 и y1 — куда стоял и куда встанет; pre — насколько повернулся на месте, пока не пошёл. Тело плывёт ровно, ступни переступают под ним
const STEP = 4.6, arc = (a, b, t) => a + Math.atan2(S(b - a), Math.cos(b - a)) * t, pt = (u, v) => stageAt(u, v), pace = (b, a, c) => { const x = cl((b - a) / (c - a)), r = 0.16; return x < r ? x * x / (2 * r * (1 - r)) : x > 1 - r ? 1 - (1 - x) ** 2 / (2 * r * (1 - r)) : (x - r / 2) / (1 - r); };
function walk(P, id, pts, w, y0, y1, pre = 0) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const D = len[len.length - 1], d = cl(w) * D, on = q => { q = cl(q, 0, D); let i = 0; while (i < pts.length - 2 && q > len[i + 1]) i++; const t = (q - len[i]) / (len[i + 1] - len[i] || 1); return [0, 1].map(k => mix(pts[i][k], pts[i + 1][k], t)); };
  const soft = [-2.4, -1.2, 0, 1.2, 2.4].map(o => on(d + o * sm(Math.min(d, D - d) / 2.4))), p = [0, 1].map(k => soft.reduce((s, q) => s + q[k], 0) / 5), a = on(d - 2.6), b = on(d + 2.6); let yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); if (y0 !== undefined) { const h = on(3.4); yaw = arc(arc(y0, Math.atan2(h[0] - pts[0][0], h[1] - pts[0][1]), 0.8 * pre), yaw, sm(d / 5.5)); } if (y1 !== undefined) yaw = arc(y1, yaw, sm((D - d) / 5.5));
  const q = inAxes(id, [p[0], TH.TOP, p[1]]), m = sm(Math.min(d, D - d) / 2.6), ph = d / STEP * Math.PI, c = Math.cos(ph), s = S(ph); P.at = [q[0], 0, q[2]]; P.face = yaw - spotYaw(id); P.hip -= 0.28 * m * Math.abs(s); P.lean += 0.05 * m;
  P.fl = [mix(P.fl[0], 1.3, m), 0.95 * m * Math.max(0, -s), mix(P.fl[2], 0.3 + STEP / 2 * c, m), mix(P.fl[3], 0.1, m)]; P.fr = [mix(P.fr[0], -1.3, m), 0.95 * m * Math.max(0, s), mix(P.fr[2], 0.3 - STEP / 2 * c, m), mix(P.fr[3], -0.1, m)]; return yaw;
}
// сидящий встаёт: k — насколько встал. Поза стоя — шаг перед стулом; пальто из полы на коленях становится пальто
const SIT_UP = { ...stand(), at: [0, 0, 4.4], sit: 0, lean: 0.1, hunch: 0.34, hp: 0.2, face: 0 };
const getUp = (Q, k) => { if (k > 0) Q.sit = { ...blendQ({ at: [0, 0, 0], face: 0, ...Q.sit }, SIT_UP, sm(k)), sit: k > 0.5 ? 0 : 1 }; };

// ── «РЕМАРКИ»: ПУСТОЙ СТУЛ ── после каждой «Паузы» он на шаг ближе к залу: фонарь прикрыли, открыли — а стул стоит не там. К последней строфе — на самом краю, лицом к гостю.
// «Кто-то», что двигает стул в строфе смеющегося, — тот же, что молчит: он несёт его через всю сцену, ставит рядом и возвращается к двери. Ничем не подчёркнуто
const EDGE = { p: pt(0.5, -25.2), yaw: faceTo(0, -1) }, HOME = { p: pt(SPOT.chair[0], SPOT.chair[1]), yaw: spotYaw('chair') }, ARM = 6.3, dirOf = y => [S(y), Math.cos(y)], DROP = pt(-4.6, -15.4), DROP_YAW = Math.atan2(DROP[0] - pt(0.6, -13)[0], DROP[1] - pt(0.6, -13)[1]), BESIDE = { p: DROP.map((v, k) => v + dirOf(DROP_YAW)[k] * ARM), yaw: DROP_YAW };
const DARK = 0.62, T_CARRY = { lag: 0.1, go: 2.5, grip: 2.95, lift: 3.15, come: 5.1, set: 5.4, free: 5.65, back: 7.7 };
const DP0 = (a => [pt(0, 1)[0] - a[0], pt(0, 1)[1] - a[1]])(pt(0, 0));
const chairPut = (Q, c, y = 0) => { const q = inAxes('chair', [c.p[0], TH.TOP, c.p[1]]); Object.assign(Q.chair, { x: q[0], z: q[2], turn: c.yaw - spotYaw('chair'), y }); };
function chairAt(P, beat) {
  let c = HOME, laughed = false; const pauses = P.parts.filter(s => s.k === 'pause'), done = P.parts.filter(s => s.k === 'part' && s.set);
  for (const s of P.parts) { if (s.at > beat) break; if (s.k === 'part' && s.set && s.part === 2) { laughed = true; if (beat >= s.at + 3 * s.len + T_CARRY.lag) c = BESIDE; } if (s.k !== 'pause' || beat < s.at + DARK) continue; if (done[s.i] && done[s.i].part === 2) continue; const left = pauses.length - s.i - (laughed ? 0 : 1), t = 1 / Math.max(1, left); c = { p: [0, 1].map(k => mix(c.p[k], EDGE.p[k], t)), yaw: arc(c.yaw, EDGE.yaw, t) }; }
  return c;
}
function carry(Q, b, from) {
  const P = Q.mute, T = T_CARRY, home = spotYaw('mute'), G = from.p.map((v, k) => v - dirOf(from.yaw)[k] * ARM), hold = e => { for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * 1.9, 12.6 + 1.5 * Q.chair.y, 2.7], [-d * 0.1, -0.75, 0.6], [0, -0.5, -0.85], 0.85, [d, -0.5, -0.6]), e); };
  add(P, { hp: 0.3 }, env(b, 0, 0.8, T.back - 0.8, T.back)); const front = (G[0] - pt(0, 0)[0]) * DP0[0] + (G[1] - pt(0, 0)[1]) * DP0[1] < -9;                  // стул уже у края — идёт к нему перед сидящим; ещё в глубине — за его спиной
  if (b < T.grip) { walk(P, 'mute', front ? [pt(-13.4, 7.2), pt(-14.8, 1), pt(-13.8, -6), pt(-9.4, -12.4), pt(-2, -12.4), G] : [pt(-13.4, 7.2), pt(-6, 9.2), pt(4, 8.6), pt(11.6, 4), G], pace(b, 0.45, T.go), home, from.yaw, sm(b / 1.0)); const e = sm((b - T.go) / (T.grip - T.go)); add(P, { lean: 0.24, hp: 0.14 }, e); hold(e); chairPut(Q, from); return; }
  if (b < T.free) { const w = pace(b, T.lift - 0.1, T.come), y = 1.7 * sm((b - T.grip) / (T.lift - T.grip)) * (1 - sm((b - T.come) / (T.set - T.come))), yaw = walk(P, 'mute', front ? [G, pt(0.6, -13), DROP] : [G, pt(8.6, -9.5), pt(0.6, -13), DROP], w, from.yaw, DROP_YAW); add(P, { lean: 0.24, hp: 0.14 }, (1 - 0.7 * (y / 1.7)) * (1 - sm((b - T.set) / (T.free - T.set)))); const at = inWorld('mute', P, [0, 0, 0]), f = dirOf(yaw); Q.chair.y = y; hold(1 - sm((b - T.set) / (T.free - T.set))); chairPut(Q, { p: [at[0] + f[0] * ARM, at[2] + f[1] * ARM], yaw }, y); return; }
  walk(P, 'mute', [DROP, pt(-11.2, -11.4), pt(-14.6, -5), pt(-14.6, 1.5), pt(-13.4, 7.2)], pace(b, T.free + 0.2, T.back), DROP_YAW, home, sm((b - T.free) / 0.8)); chairPut(Q, BESIDE);
}
// ── «РЕМАРКИ»: КОНЦЫ ── b — сколько долей прошло, как стало ясно, что сделал гость
const TO_SIT = pt(-4.4, -5), sitAt = () => inWorld('sit', SIT_UP, [0, 0, 0]);
function cuesEnd(Q, end, b, t) {
  const up = a => getUp(Q, (b - a) / 1.5), S0 = sitAt(), s0 = [S0[0], S0[2]], ys = spotYaw('sit');
  // остался сидеть: по одному выходят к краю и впервые смотрят в зал
  if (end === 0) { const go = (id, pts, a, c, y0) => walk(Q[id], id, pts, pace(b, a + 0.35, c), y0, Math.atan2(W.guest[0] - pts[pts.length - 1][0], W.guest[2] - pts[pts.length - 1][1]), sm((b - a) / 0.9)), face = (id, a) => { const e = sm((b - a) / 1.3); eyes(Q[id], id, W.guest, e); (Q.bold ||= {})[id] = e; add(Q[id], { hunch: -0.12 }, e); };
    up(0.5); if (b > 2) go('sit', [s0, pt(-2.4, -11), pt(-3.2, -19.6)], 2, 4, ys); face('sit', 4); if (b > 2.8) go('burn', [pt(...SPOT.burn), pt(13.6, -2), pt(8.6, -12), pt(7.6, -20)], 2.9, 5.7, spotYaw('burn')); face('burn', 5.7); face('laugh', 6.2); if (b > 7) go('mute', [pt(-13.4, 7.2), pt(-14.6, 1.5), pt(-14.4, -5), pt(-11.4, -12), pt(-10.4, -17)], 7.1, 9.9, spotYaw('mute')); face('mute', 10); Q.acts.push(...CAST); Q.seek = b < 3.2 ? 'sit' : b < 6 ? 'burn' : b < 7.4 ? 'laugh' : b < 11.4 ? 'mute' : 'sit'; }
  // встал и пошёл: первый уступает ему место и уходит в нарисованную дверь — как сидел, в пальто
  else if (end === 1) { up(0.4); if (b > 1.9) walk(Q.sit, 'sit', [s0, pt(-11.4, -4.4), pt(-17.6, 0.6), pt(-19.5, 7), pt(-22.9, 17.6)], pace(b, 2.3, 7.2), ys, undefined, sm((b - 1.9) / 0.9)); Q.sit.away = b > 7.4; Q.bell = b > 4.9 ? 0.34 * S((b - 4.9) * 14) * Math.exp(-(b - 4.9) * 1.6) : 0; Q.acts.push('sit'); Q.toHall = 1 - sm((b - 0.4) / 1.4); Q.seek = 'sit'; }
  // ушёл: хлопают ему в спину, фонарь возвращается на первого
  else if (end === 2) { for (const [id, w, y, z, a] of [['sit', 1.72, 12.6, 5.0, 0.8], ['burn', 1.94, 16.6, 4.9, 1.3], ['laugh', 1.58, 9.6, 5.2, 1.8]]) { const P = Q[id], o = 0.5 + 0.5 * S(t * TAU * w + y), h = env(b, a, a + 1, 6.2, 8); for (const d of [1, -1]) put(P, d > 0 ? 'L' : 'R', hand([d * (0.55 + 1.5 * o), y, z], [-d * 0.25, 0.75, 0.6], [-d, 0, 0.1], 0.12, [d, -0.5, -0.5]), h); add(P, { hp: -0.08 }, h); } Q.acts.push('sit', 'burn', 'laugh'); Q.toHall = 1 - sm((b - 0.2) / 1.8); Q.seek = 'sit'; }
  else { Q.toHall = 1; }
}

// ── «ЕЩЁ СВЕТЛО» ── здание пустое: ни труппы, ни соседа. Человек с фонарём обходит его светом: на каждую строку — другая вещь (LIGHT); в пустом такте припева через раз щёлкает выключатель — шторка закрылась и открылась уже на другом. «Уже светло» — фонарь гаснет: не нужен
const AFORE = 2;                                           // за сколько долей до строки свет идёт к вещи
function emptyHouse(Q, P, beat) {
  for (const w of [...CAST, 'hall']) Q[w].away = true; Q.empty = true; let at = LIGHT.verse[0][0]; for (const L of linesOf(P)) { if (L.at - AFORE > beat) break; at = L.k === 'end' ? LIGHT.end : L.k === 'bridge' ? LIGHT.bridge[L.line] : LIGHT[L.k][L.v][L.line]; } Q.mark = at === 'guest' ? [W.guest[0], W.guest[1] - 14, W.guest[2]] : W[at];
  for (const L of linesOf(P)) if (L.cracks) { const u = beat - L.at - L.cracks[0][0]; Q.dim = Math.max(Q.dim, L.k === 'end' ? 0.97 * sm(u / 0.25) : 0.94 * env(u, 0, 0.12, 0.5, 0.7)); } Q.acts.push('lamp');
}
// ── КАДР ПЕСНИ ── beat — доля; P — ход (play.js)
export function songFrame(P, beat, tk) {
  let Q = rest(tk); const t = tk / 60, id = P.id, K = kindOf(id), lag = LAG[K]; Q.acts = []; if (K !== 'tag') Q.kettle.on = 'floor'; else Q.coat.rise = 0.06 * S(t * 1.1);
  // концы «Ремарок» держатся до темноты; в темноте все возвращаются по местам, и новый круг начинается как прежний
  const end = K === 'cues' ? P.parts.find(s => s.k === 'end') : null, dark = end ? P.over + P.out - 0.35 : Infinity, round = beat >= dark;
  if (K === 'cues') { chairPut(Q, round ? HOME : chairAt(P, beat)); if (round && end.end === 1) { getUp(Q, 1); Q.sit.at = [0, 0, -400]; Q.sit.away = true; } }
  for (const L of linesOf(P)) {
    if (L.second || L.open) continue; const span = SPANS[K] || L.len, from = L.at + lag, u = (beat - from) / span; if (u <= 0) break; if (round && L.k !== 'again') continue; const now = L.next - L.at + lag > beat - L.at;
    for (const a of actsOf(id, L)) {
      const on = u < 1 || (now && a.startsWith('c_')) || (L.k === 'end' && K === 'burns'); if (OPEN.has(a) && a !== 'l_tear') Q.book.open = on ? Math.max(Q.book.open, sm(u / 0.12)) : 1;
      if (on) { ACT[a](Q, u, t, HITS[a] && HITS[a].map(h => (h - lag) / span)); Q.acts.push(...whoseOf(a)); continue; }
      const left = LEFT[a] && (q => LEFT[a](q, beat - from - span)); if (u < 1 + TAIL) { const acts = [...Q.acts, ...whoseOf(a)]; Q = ease(Q, a, u, t, left); Q.acts = acts; } else if (left) left(Q);
    }
    if (L.k === 'refrain' && L.v === 2 && id === 'burns') Q.fires = Math.max(Q.fires, cl((beat - L.at) / 2, 0, 3) + L.line * 3); if (L.k === 'end' && id === 'burns') Q.fires = 9;
  }
  if (K === 'cues') {
    const third = P.parts.find(s => s.k === 'part' && s.set && s.part === 2), c = third ? beat - (third.at + 3 * third.len) - T_CARRY.lag : -1; if (c > 0 && c < T_CARRY.back) { carry(Q, c, chairAt(P, third.at + 3 * third.len)); Q.acts.push('mute'); }
    const p = P.parts.find(s => s.k === 'pause' && beat >= s.at && beat < s.at + s.beats); if (p) Q.dim = Math.max(Q.dim, 0.94 * env(beat - p.at, 0.06, DARK - 0.06, DARK + 0.1, DARK + 1.1));
    if (!round && end.set && beat >= end.at + 0.6) { const b = beat - end.at - 0.6; if (end.end < 3) cuesEnd(Q, end.end, b, t); else Q.toHall = 1 - sm((beat - P.over - 1) / 2); } else if (!round && end.end === 3) Q.toHall = sm((beat - end.at + 8) / 1.4);
    if (!round && beat > P.over) Q.dim = Math.max(Q.dim, sm((beat - dark + 2.4) / 2.2)); if (round) { Q.dim = Math.max(Q.dim, 1 - 0.75 * sm((beat - dark - 0.3) / 1.6), 0.25 + 0.75 * sm((beat - (P.len - 6)) / 4)); Q.toHall = 0; }
  }
  if (id === 'light') emptyHouse(Q, P, beat); { const L = id === 'out' && P.parts.find(s => s.k === 'end'); if (L && L.end === 0 && beat > L.at - 0.5) Q.mark = W.seatEdge; }          // «Обед. Садитесь» — свет уходит от пальто на пустой стул, на нём и остаётся
  if (K === 'tag') { const w = P.parts.find(s => s.k === 'word'); if (w.end === 0 && beat > w.at) Q.dim = Math.max(Q.dim, sm((beat - w.at - 1) / 7)); }
  return shy(Q);
}
// ── НЕМОЙ СПЕКТАКЛЬ ── тот же, что шёл: каждый в свой черёд, прочие стоят
export const TURNS = ['laugh', 'burn', 'sit', 'mute'];
const SILENT = [['l_laugh'], ['f_open', 'f_cap', 'f_match'], ['s_cup', 's_collar', 's_chair', 's_letter'], ['m_knob', 'm_air', 'm_knob', 'm_still']];
const silentAct = (turn, k) => SILENT[turn][k % SILENT[turn].length];
export function silentFrame(tk) {
  const q = showTurn(tk), t = tk / 60, was = (q.turn + 3) % 4, back = silentAct(was, q.turn ? q.k : q.k - 1), still = Q => { Q.kettle.on = 'primus'; return Q; }; let Q = still(rest(tk));
  if (q.u < TAIL && tk > q.len) Q = ease(Q, back, 1 + q.u, t); ACT[silentAct(q.turn, q.k)](Q, cl(q.u), t); Q.acts = [TURNS[q.turn], ...(q.u < TAIL ? [TURNS[was]] : [])]; Q.glow = viewerGlow(tk); return shy(Q);
}

// ── ФОНАРЬ ── поворачивается весь: ноги, плечи, рука — каждый на свою долю; lift — поднял выше
export function aimLamp(Q, to) {
  const P = Q.lamp, p = inAxes('lamp', to), a = Math.atan2(p[0], p[2]), d = Math.hypot(p[0], p[2]), up = (Q.lift || 0) * 2.4; P.face = a * 0.62; P.tw += a * 0.24; P.pel += a * 0.06; Q.ray = a * 0.08; const q = a * 0.3, r = 6.1, R = P.R; P.R = { ...R, p: [S(q) * r - 1.7 * Math.cos(q), R.p[1] + up + cl((p[1] - 12) * 0.03, -0.6, 0.8), Math.cos(q) * r + 1.7 * S(q) * 0.3], f: [S(q), -0.3, Math.cos(q)], n: [Math.cos(q), 0, -S(q)] }; eyes(P, 'lamp', to, 0.7); P.ray = Q.ray; return { a, d };
}
export { rig, W as PLACE, hh, inAxes };
