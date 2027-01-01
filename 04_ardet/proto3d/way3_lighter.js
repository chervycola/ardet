// ═══════════════════════════════════════
// ОТ ЗАЖИГАЛКИ — путь «Унесённый огонь», станция «От зажигалки» (кольцо 9, равнина). Слово автора 31.12: «ну и жги дальше по списку».
//   Москва, 6 октября 2013 года, прямой эфир. Огонь из Олимпии несли через кремлёвские ворота, и в длинном проезде он погас: сквозняк. К бегущему подошёл человек в штатском, достал из кармана зажигалку,
//   чиркнул — и понесли дальше (National Geographic, 8.10.2013: «a plainclothes officer's cigarette lighter»; Moscow Times, 6 и 9.10.2013). Устроители потом говорили, что не до конца открыли вентиль.
//   Ворота стоят в поле у самого края мира: стен при них нет, обойти ничего не стоит, и тянет в них к огню края, как в трубу. С дороги, от пальмы, сквозь проезд видно огонь. В проезде, в стойке, — тот же держатель, что у «Огня напоказ» (road_w7a.js), только литой. Там огонь бежал впереди
//   странника и погасить его было нельзя; здесь он горит, пока никто не подошёл. Издали — вечный. Подошёл — лёг, оторвался, погас; дымок уносит в ворота. Отошёл — позади чиркнуло, раз и другой, и горит,
//   как горел. На щитке, у самой свечи, стоит красная зажигалка. Чья — не видно, и всё держится на ней. Кто забавы ради ходит туда-сюда, слышит, что чиркать приходится дольше; потом она пуста, и до
//   рассвета темно.
//   Прошёл огонь мира — держатель согнулся, зажигалка оплыла, а факел горит: сам, ровно, и больше ничем его не погасить.
// Место: на самой дороге они закрывали небо за кроной пальмы (road_p9_palm.js: за ней — одно небо), поэтому в стороне, за озерцом, лицом к идущему из городка.
// Наше: ворота без имени и без стен, у края мира; зажигалка одноразовая, красная (на записи она похожа на металлическую «Зиппо»; марку не подтвердили), вчетверо крупнее настоящей и стоит прямо на факеле; гаснет от того, кто подошёл; что газ кончается; что горит после пожара.
// Свои оси: +z — навстречу идущему из городка, +x — вправо от него; начало — середина проезда.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound, PRESS } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
import { RELAY } from './road_w7a.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 };
// GW, GD, GH — ворота: полуширина, полуглубина, рост стены; PW, SPRING — проезд: полуширина и пята свода; ROD — стойка; NEAR — ближе не горит, FAR — дальше зажгут; MAX — на сколько раз хватит газа
export const GATE = { AT: [23096, 6828], TURN: -1.95, GW: 50, GD: 19, GH: 62, PW: 25, SPRING: 21, ROD: [20.2, 3], NEAR: 33, FAR: 45, MAX: 7 };
const CA = Math.cos(GATE.TURN), SA = Math.sin(GATE.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
const base = G => { let y = 0, n = 0; for (const x of [-GATE.PW, 0, GATE.PW]) for (const z of [-GATE.GD, 0, GATE.GD]) { y += G(x, z); n++; } return y / n; };                              // от чего считают ворота

// ── ворота ── литая стена с проездом: ряды кладки — рельефом, по верху зубцы ласточкиным хвостом
const wide = y => { const { PW, SPRING } = GATE; return y <= SPRING ? PW : y >= SPRING + PW ? 0 : Math.sqrt(PW * PW - (y - SPRING) ** 2); };
export function buildGate(m, g0) {
  const G = turned(g0), { GW, GD, GH, PW, SPRING } = GATE, y0 = base(G), lo = -9, id = m.id(), wall = T(0.72, { id }), seam = T(0.05, { id }), rows = [lo]; m.push().rotY(GATE.TURN).move(0, y0, 0);
  for (let y = 5.5; y < GH - 1; y += 5.5) rows.push(y - 0.45, y); rows.push(GH); const cut = []; for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1], n = b - a > 2 && b > SPRING && a < SPRING + PW ? 3 : 1; for (let k = 0; k < n; k++) cut.push([mix(a, b, k / n), mix(a, b, (k + 1) / n), b - a < 1]); }
  for (const s of [1, -1]) { const z = s * GD, F = (a, b, c, d, o) => m.quad(...(s > 0 ? [a, b, c, d] : [b, a, d, c]).map(([x, y]) => [x, y, z]), o);
    for (const [a, b, dark] of cut) { const o = dark ? seam : wall, p = wide(a), q = wide(b); if (p < 0.01 && q < 0.01) F([-GW, a], [GW, a], [GW, b], [-GW, b], o); else { F([-GW, a], [-p, a], [-q, b], [-GW, b], o); F([p, a], [GW, a], [GW, b], [q, b], o); } } }
  for (const s of [1, -1]) for (const [a, b, dark] of cut) { const x = s * GW, A = [[x, a, GD], [x, a, -GD], [x, b, -GD], [x, b, GD]]; m.quad(...(s > 0 ? A : [A[1], A[0], A[3], A[2]]), dark ? seam : wall); }
  // проезд: щёки и свод; валик вокруг проёма с обеих сторон
  const arc = Array.from({ length: 17 }, (_, k) => { const a = k / 16 * Math.PI; return [Math.cos(a) * PW, SPRING + Math.sin(a) * PW]; }), ring = [[PW, lo], ...arc, [-PW, lo]], inn = T(0.5, { id: m.id() }); for (let k = 0; k < ring.length - 1; k++) { const [a, b] = [ring[k], ring[k + 1]]; for (let j = 0; j < 3; j++) { const z0 = mix(GD, -GD, j / 3), z1 = mix(GD, -GD, (j + 1) / 3); m.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], inn); } }
  for (const s of [1, -1]) { const o = T(0.92, { id: m.id() }), q = (p, r, z) => { const y = Math.max(p[1], lo), k = (PW + r) / PW; return p[1] <= SPRING ? [Math.sign(p[0]) * (PW + r), y, z] : [p[0] * k, SPRING + (y - SPRING) * k, z]; }; for (let k = 0; k < ring.length - 1; k++) { const [a, b] = [ring[k], ring[k + 1]], z = s * GD, P = [[q(a, 0, z), q(a, 0, z + s * 1.1)], [q(b, 0, z), q(b, 0, z + s * 1.1)], [q(a, 4.2, z + s * 1.1), q(a, 4.2, z)], [q(b, 4.2, z + s * 1.1), q(b, 4.2, z)]], f = (...v) => m.quad(...(s > 0 ? v : v.reverse()), o); f(P[0][1], P[2][0], P[3][0], P[1][1]); f(P[2][0], P[2][1], P[3][1], P[3][0]); f(P[0][0], P[0][1], P[1][1], P[1][0]); } }
  // поясок, верх, зубцы
  m.box(-GW - 1.4, GH, -GD - 1.4, GW + 1.4, GH + 2.4, GD + 1.4, T(0.92)); for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const x = -GW + 7.2 + k * (2 * GW - 14.4) / 5, z = s * (GD - 2.6), P = [[-5.2, 0], [5.2, 0], [5.2, 13], [0, 7.6], [-5.2, 13]], o = T(0.8, { id: m.id() }), y = GH + 2.4, a = z + 2.6, b = z - 2.6; m.poly([P[0], P[1], P[2], P[3]].map(([u, v]) => [x + u, y + v, a]), o); m.poly([P[0], P[3], P[4]].map(([u, v]) => [x + u, y + v, a]), o); m.poly([P[3], P[2], P[1], P[0]].map(([u, v]) => [x + u, y + v, b]), o); m.poly([P[4], P[3], P[0]].map(([u, v]) => [x + u, y + v, b]), o); for (let i = 0; i < 5; i++) { const c = P[i], d = P[(i + 1) % 5]; m.quad([x + c[0], y + c[1], b], [x + d[0], y + d[1], b], [x + d[0], y + d[1], a], [x + c[0], y + c[1], a], o); } }
  m.pop(); return m;
}

// ── держатель ── тот же, что у «Огня напоказ»: рукоять, щиток, свеча; воткнут в стойку. e — сколько оплыло: клонится над проездом
const { H: RH, WICK } = RELAY, LEAN = 1.15, spine = (e, n = 14) => { const P = [[0, 0, 0]]; for (let i = 0; i < n; i++) { const [y, f] = P[i], a = LEAN * e * smooth(((i + 0.5) / n - 0.15) / 0.85), d = (RH - 7) / n; P.push([y + Math.cos(a) * d, f + Math.sin(a) * d, a]); } return P; };
// место щитка: дальше всё — в его осях, начало — где у целого кончается стойка
const onTop = (m, e) => { const S = spine(e), [y, f, a] = S[S.length - 1]; return m.push().move(-f, 7 + y, 0).rotZ(a); };
const atRod = (m, G) => m.push().move(GATE.ROD[0], G(...GATE.ROD), GATE.ROD[1]);
function rod(m, G, e) {
  const o = T(0.85); atRod(m, G); m.lathe([[3.7, -3], [3.7, 0.9], [2.9, 1.7], [2.3, 2.6], [2.2, 6.4], [2.7, 7], [2.7, 8], [1.35, 8.3]], 18, { ...o, smooth: true }); m.tube(spine(e).map(([y, f]) => [-f, 7 + y, 0]), u => 1.28 - 0.16 * u, 12, { ...o, id: m.id() });
  { const P = spine(e); for (const k of [1, 2, 3]) { const [y, f, a] = P[P.length - 1 - 2 * k + (k > 1 ? 1 : 0)]; m.push().move(-f, 7 + y, 0).rotZ(a).lathe([[1.24, -0.29], [1.44, -0.15], [1.44, 0.15], [1.24, 0.29]], 12, { ...T(0.3), smooth: true }).pop(); } }         // три пояска: сидят на рукояти и когда она согнулась
  onTop(m, e);
  m.lathe([[1.12, -2.4], [2.1, -0.9], [4.5, -0.15], [4.75, 0], [4.75, 0.5], [4.4, 0.62], [0.95, 0.4]], 20, { ...o, smooth: true, id: m.id() }); m.lathe([[1.15, 0.4], [1, 1.9]], 10, { ...T(0.4), smooth: true, cap: 'u' }); m.lathe([[0.74, 1.9], [0.74, WICK - RH - 0.4 - 1.2 * e]], 10, { ...o, smooth: true, cap: 'u' }); onShield(m, e); hood(m); m.pop(); m.pop();
  for (const x of [-26, 9]) m.tri([x, 44, 0], [x, 44, 0], [x, 44, 0], o); m.pop();                 // точки без площади: печать не выпускает литое за первую его мерку (matter_plastic.js frameOf)
}
// зажигалка: на щитке, со стороны края мира. Корпус и клавиша — красным литьём, жестяной верх и колёсико — тем же белым, что держатель (rod)
const LIT = { X: -1.75, Z: -2.35, H: 5.35, TURN: 0.62 };
const oval = (a, b, y, x = 0, n = 16) => Array.from({ length: n }, (_, k) => { const u = k / n * TAU, s = Math.sin(u), c = Math.cos(u); return [x + Math.sign(s) * Math.abs(s) ** 0.62 * a, y, Math.sign(c) * Math.abs(c) ** 0.62 * b]; });
const onShield = (m, e) => { m.push().move(LIT.X, 0.6, LIT.Z).rotY(LIT.TURN); if (e > 0) m.scale(1 + 0.5 * e, 1 - 0.62 * e, 1 + 0.5 * e); return m; };
function hood(m) { const o = T(0.85, { id: m.id() }); m.loft([oval(0.9, 0.5, 3.86), oval(0.9, 0.5, 4.9, 0), oval(0.8, 0.42, 5.0, 0)], { ...o, cap: 'b' }); m.quad([-0.55, 4.15, 0.53], [0.1, 4.15, 0.53], [0.1, 4.6, 0.53], [-0.55, 4.6, 0.53], T(0.05, { id: o.id })); m.quad([0.1, 4.15, -0.53], [-0.55, 4.15, -0.53], [-0.55, 4.6, -0.53], [0.1, 4.6, -0.53], T(0.05, { id: o.id })); m.push().move(0.42, 5.0, 0).rotX(Math.PI / 2).lathe([[0.46, -0.32], [0.46, 0.32]], 12, { ...T(0.6), cap: 'ud', id: m.id() }).pop(); }
function lighter(m, G, e) { atRod(m, G); onTop(m, e); onShield(m, e); const o = { ...(PRESS.cast ? T(0.8) : RED), id: m.id() }; m.loft([oval(0.86, 0.46, 0), oval(1.0, 0.58, 0.16), oval(1.0, 0.58, 3.7), oval(0.93, 0.52, 3.9)], { ...o, cap: 'ab' }); m.box(0.55, 4.55, -0.34, 1.32, 4.78, 0.34, PRESS.cast ? T(0.5) : RED); m.pop(); m.pop();
  for (const x of [-26, 9]) m.tri([x, 24, 0], [x, 24, 0], [x, 24, 0], o); m.pop(); }
const buildWith = f => (m, g0, o = {}) => { if (!o.hot) { m.push().rotY(GATE.TURN); f(m, turned(g0), 0); m.pop(); } return m; }, meltWith = f => (m, g0, e = heat()) => { m.push().rotY(GATE.TURN); f(m, turned(g0), e); m.pop(); return m; };

// ── огонь на свече ── k — сколько его, lean — насколько уложен сквозняком (к краю мира)
function flame(m, k, lean, tk, calm) {
  if (k < 0.02) return; const o = { ...FIRE, id: m.id() }, q = tk * (calm ? 0.3 : 1); [[0, 0, 1.35, 8.6], [0.5, 0.3, 0.8, 5.6], [-0.45, 0.35, 0.75, 6.4]].forEach(([dx, dz, w, h], i) => { let was = null; const J = 7, N = 6, a = lean * 1.25, H = h * k * (0.9 + 0.12 * Math.sin(q * 0.093 + i * 2.1) + 0.07 * Math.sin(q * 0.21 + i));
    for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.03, w * k ** 0.6 * (0.55 + 1.25 * u) * (1 - u) ** 0.75), b = a * u, y = H * u * Math.cos(b * 0.9), z = dz - H * u * Math.sin(b) - 0.35 * u * Math.sin(q * 0.12 + u * 5 + i), x = dx * (1 - u) + 0.4 * u * Math.sin(q * 0.08 + u * 4 + i * 2), R = Array.from({ length: N }, (_, n) => { const t = n / N * TAU; return [x + Math.sin(t) * r, y, z + Math.cos(t) * r]; }); if (was) for (let n = 0; n < N; n++) { const e = (n + 1) % N; m.quad(was[n], was[e], R[e], R[n], o); } was = R; } });
}
// дымок погасшей свечи: тянет в ворота, к краю. У фитиля одна нить в точку кадра; дальше их три, они расходятся, рвутся на штрихи, штрихи — на точки, и к проходу от него ничего не остаётся. eye — глаз от фитиля: лента к нему плашмя
function wisp(m, u, tk, eye) {
  const k = smooth(u / 0.4) * smooth((5.5 - u) / 2.5), n = 20, o = { tone: 0, code: C.GROUND, emis: 0.8, id: m.id() }, step = tk * 0.045 % 1; if (k <= 0) return;
  for (let j = 0; j < 3; j++) {
    const at = v => { const a = j * TAU / 3 + v * 4.5 - tk * 0.03, s = 3 * v ** 1.4; return [0.9 * v * Math.sin(v * 7 - tk * 0.05) + s * Math.cos(a), 9 * v ** 0.7 + 0.8 * Math.min(1, v * 5) * Math.sin(v * 9 - tk * 0.06) + 0.6 * s * Math.sin(a), -34 * v ** 1.25]; };
    for (let i = 0; i < n; i++) { const v = (i + step) / n, A = at(i ? v : 0), B = at(v + k * (1.04 - 0.98 * smooth((v - 0.1) / 0.75)) / n), d = A.map((q, c) => B[c] - q), e = A.map((q, c) => eye[c] - q), w = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], l = Math.hypot(...w) || 1, h = Math.hypot(...e) * (0.0011 + 0.001 * v) / l; m.quad(A.map((q, c) => q - w[c] * h), B.map((q, c) => q - w[c] * h), B.map((q, c) => q + w[c] * h), A.map((q, c) => q + w[c] * h), o); }
  }
}

// ── живое ── now: lit — горит, out — погасили, strike — чиркают, dry — газ вышел; k — сколько огня, lean — как уложен
const START = { now: 'lit', t0: -9, k: 1, lean: 0.35, away: 0, n: 0, hits: 0, spark: -9, small: 0, hop: -1, phase: null, last: -1e9, say: 0 };
export const S = { ...START }, forget = () => Object.assign(S, START), strikes = n => [2, 2, 3, 3, 4, 5, 6][Math.min(n, 6)];
const BEAT = 0.66;                                                                        // между чирками, с: реже трёх раз в секунду
// d — сколько от странника до свечи. Отдаёт, что случилось: 'гаснет', 'чирк', 'зажигалка', 'горит'
export function draught(t, dt, d, phase) {
  const ev = [], set = k => { S.now = k; S.t0 = t; }, u = t - S.t0; if (S.phase !== null && S.phase > 0.9 && phase < 0.2) { S.n = 0; if (S.now === 'dry') { set('out'); S.away = 1; } } S.phase = phase;           // рассвело — кто-то принёс новую
  const close = smooth((74 - d) / 46), want = S.now === 'lit' ? 0.3 + 0.75 * close : 0.4; S.lean += (want - S.lean) * Math.min(1, dt * 3);
  if (S.now === 'lit') { S.k = Math.min(1 - 0.42 * close, S.k + dt * 2.2); if (d < GATE.NEAR) { set('out'); S.away = 0; ev.push('гаснет'); } }
  else S.k = Math.max(0, S.k - dt * 3.2);
  if (S.now === 'out') { S.away = d > GATE.FAR ? S.away + dt : 0; if (S.away > 1.3 && u > 2) { S.hits = 0; set('strike'); } }
  if (S.now === 'strike') { const need = strikes(S.n), dry = S.n >= GATE.MAX, at = t - S.t0; if (d < GATE.NEAR + 5) { set('out'); S.away = 0; S.small = 0; S.hop = -1; }
    else if (S.hits < (dry ? 5 : need)) { if (at >= S.hits * BEAT) { S.hits++; S.spark = t; ev.push('чирк'); if (S.hits === need && !dry) { S.hop = t + 0.55; ev.push('зажигалка'); } } }
    else if (dry) set('dry'); else if (t > S.hop + 0.3) { S.n++; S.k = 0.12; S.hop = -1; set('lit'); ev.push('горит'); } }
  S.small = cl(S.small + (S.hop > 0 && t > S.hop - 0.5 ? dt * 5 : -dt * 2)); return ev;
}
const CHIRK = [0.3, b => b.rub(1, [[2300, 0.8, 0.004], [3900, 0.7, 0.003], [1200, 0.4, 0.006]], u => 190 - 90 * u, 0.09, 0, u => 1 - 0.6 * u).grit(0.8, 22, 2600, 8200, 0.5, 0.06, 0.03).hit(0.5, [[820, 1, 0.008], [1900, 0.6, 0.005]], 0.6, 0.1)], PUFF = [0.9, b => b.hiss(1, u => 160 + 260 * u, u => 1500 - 900 * u, 0.7, 0, 0.12, 1.5).hiss(0.3, 900, 3600, 0.35, 0.02, 0.1, 1.6, 60)], CATCH = [0.8, b => b.hiss(1, 120, u => 700 + 500 * u, 0.6, 0, 0.35, 1.2, 24).hit(0.4, [[95, 1, 0.05]], 18)], WIND = [2.6, b => b.hiss(1, u => 90 + 60 * Math.sin(u * 7), u => 420 + 260 * Math.sin(Math.PI * u), 2.55, 0, 0.45, 0.8, 5).rub(0.05, [[210, 1, 0.06], [316, 0.7, 0.05]], 90, 2.2, 0.2)];
let lamp = { x: 0, y: 0, z: 0, k: 0 };
const place = (G, e = 0) => { const Q = spine(e), [y, f, a] = Q[Q.length - 1], L = WICK - RH - 0.6 - 1.2 * e; return [GATE.ROD[0] - f - Math.sin(a) * L, G(...GATE.ROD) + 7 + y + Math.cos(a) * L, GATE.ROD[1]]; };                                                // где кончик свечи
export function liveGate(m, tk, E, g0, mem) {
  const G = turned(g0), t = tk / 60, [ex, ez] = own(E.x, E.z), d = Math.hypot(ex - GATE.ROD[0], ez - GATE.ROD[1]), far = Math.hypot(ex, ez), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.1); mem.t = t; if (Math.abs(t - S.last) > 6) forget(); S.last = t;
  const snd = (k, make, o) => { if (!E.paper && !E.seam) sound(E, k, make, ...out(...GATE.ROD), o); }; for (const e of E.seam ? [] : draught(t, dt, d, E.phase || 0)) { if (e === 'гаснет') snd('факел-погас', PUFF, { R: 170, lv: 0.09 }); else if (e === 'чирк') snd('факел-чирк', CHIRK, { R: 210, lv: 0.1, rate: 0.94 + 0.12 * roll(S.hits + S.n * 7, 3) }); else if (e === 'горит') snd('факел-горит', CATCH, { R: 190, lv: 0.08 }); }
  if (far < 150 && !(t < S.say)) { S.say = t + 1.9; snd('ворота-тяга', WIND, { R: 150, lv: 0.05, rate: 0.85 + 0.25 * roll(Math.floor(t) % 97, 5) }); }
  const P = place(G); m.push().rotY(GATE.TURN).push().move(...P); flame(m, S.k, S.lean, tk, E.calm); if (S.now !== 'lit' && t - S.t0 < 6 && S.now === 'out') wisp(m, t - S.t0, tk, [ex - P[0], (E.y ?? 21) - P[1], ez - P[2]]);
  // зажигалка: искра, свой язычок и прыжок огня на свечу
  { const [x, y, z] = [LIT.X, RH + 0.6 + LIT.H - WICK, LIT.Z], u = t - S.spark, o = { ...FIRE, id: m.id() }; if (u >= 0 && u < 0.16) for (let k = 0; k < 7; k++) { const a = roll(k, S.hits) * TAU, l = 1.1 + 1.9 * roll(k, S.hits + 3), w = u / 0.16, p = [x + Math.cos(a) * l * w, y + 0.5 + (0.6 + 1.4 * roll(k, 9)) * w, z + Math.sin(a) * l * w]; m.tri([x + Math.cos(a) * l * w * 0.5, y + 0.4 + 0.5 * w, z + Math.sin(a) * l * w * 0.5], [p[0], p[1] - 0.09, p[2]], [p[0], p[1] + 0.09, p[2]], o); m.tri([p[0], p[1] + 0.09, p[2]], [p[0], p[1] - 0.09, p[2]], [x + Math.cos(a) * l * w * 0.5, y + 0.4 + 0.5 * w, z + Math.sin(a) * l * w * 0.5], o); }
    if (S.small > 0.03) m.push().move(x, y, z).lathe([[0.1, 0], [0.34 * S.small, 0.5], [0.2 * S.small, 1.2 * S.small], [0.02, 2.1 * S.small]], 6, { ...o, smooth: true }).pop(); if (S.hop > 0 && t > S.hop) { const v = cl((t - S.hop) / 0.3); m.push().move(x * (1 - v), mix(y + 1.6, 0.4, v) + 4 * v * (1 - v) * 1.8, z * (1 - v)).lathe([[0.02, -0.5], [0.42, 0], [0.02, 0.8]], 6, { ...o, smooth: true }).pop(); } }
  m.pop();
  // сквозняк видно: нити пыли вдоль проезда — в точку-полторы кадра, у самого глаза их нет, — и обрывок ленты на стойке
  if (far < 330) { const id = m.id(), n = 11, w = 0.35 + 0.65 * smooth((90 - d) / 60), y0 = base(G); for (let k = 0; k < n; k++) { const L = 96, v = (E.calm ? 22 : 52) * (0.7 + 0.6 * roll(k, 1)), u = ((t * v / L + roll(k, 2)) % 1 + 1) % 1, x = (roll(k + Math.floor(t * v / L + roll(k, 2)) * 5 % 97, 3) - 0.5) * 34, y = 4 + 32 * roll(k + Math.floor(t * v / L + roll(k, 2)) * 5 % 97, 4), l = 9 + 9 * roll(k, 5), z = 46 - L * u, a = Math.sin(Math.PI * u) * w, h = Math.max(0.02, 0.0013 * Math.hypot(x - ex, y0 + y - (E.y ?? y0 + 21), z - l / 2 - ez)), q = i => [x + 0.8 * Math.sin((z - i) * 0.11 + k), y0 + y + 0.6 * Math.sin((z - i) * 0.17 + k * 2), z - i]; if (a < 0.08 || Math.hypot(x - ex, z - l / 2 - ez) < 15) continue; for (let i = 0; i < 3; i++) { const A = q(l * i / 3), B = q(l * (i + 1) / 3); m.quad([A[0], A[1] - h, A[2]], [B[0], B[1] - h, B[2]], [B[0], B[1] + h, B[2]], [A[0], A[1] + h, A[2]], { tone: 0.5, code: C.GROUND, emis: 0.42 * a, id }); m.quad([B[0], B[1] - h, B[2]], [A[0], A[1] - h, A[2]], [A[0], A[1] + h, A[2]], [B[0], B[1] + h, B[2]], { tone: 0.5, code: C.GROUND, emis: 0.42 * a, id }); } }
    ribbon(m, G, tk, E.calm); }
  m.pop(); lamp = { x: P[0], y: P[1] + 4 * S.k, z: P[2], k: 0.85 * S.k };
}
// лента ограждения: привязана к стойке, хвост летит к краю
function ribbon(m, G, tk, calm) { const [x, z] = GATE.ROD, y = G(x, z) + 6.2, n = 10, q = tk * (calm ? 0.25 : 1), P = i => { const u = i / n; return [x - 2.2 + 1.3 * u * Math.sin(q * 0.11 - u * 6), y - 1.6 * u * u + 0.9 * u * Math.sin(q * 0.16 - u * 7.5), z - 1.5 - 17 * u]; }, w = 0.62, b = { ...BONE, id: m.id() }, r = { ...RED, id: b.id }; for (let i = 0; i < n; i++) { const A = P(i), B = P(i + 1), o = i % 2 ? r : b, c = 0.5 * Math.sin(q * 0.13 - i * 0.7); m.quad([A[0], A[1] - w, A[2]], [B[0] + c, B[1] - w, B[2]], [B[0], B[1] + w, B[2]], [A[0], A[1] + w, A[2]], o); m.quad([B[0] + c, B[1] - w, B[2]], [A[0], A[1] - w, A[2]], [A[0], A[1] + w, A[2]], [B[0], B[1] + w, B[2]], o); } }

// ── огонь мира ── держатель гнётся, зажигалка оседает; факел занялся от него и горит дальше сам
const passed = () => burnNow() - burnAt(...GATE.AT); export const heat = () => smooth((passed() - 4) / 70), flows = d => { const e = heat(); return e >= 1 ? 1e9 : e > 0 ? (d < 500 ? 3 : 9) : 60; };
let clock = 0; const fireFlow = (m, g0) => { const G = turned(g0), e = heat(), P = place(G, e); m.push().rotY(GATE.TURN).push().move(...P); flame(m, 1.05 + 0.25 * e, 0.5 * (1 - e), clock * 60, false); m.pop(); m.pop(); lamp = { x: P[0], y: P[1] + 4, z: P[2], k: 0.9 }; return m; };
export const buildFlame = (m, g0, o = {}) => { if (o.live || o.hot) { m.tri([0, 0, 0], [0, 0, 0], [0, 0, 0], T(0.5)); return m; } m.push().rotY(GATE.TURN).move(...place(turned(g0))); flame(m, 1, 0.35, 0, true); m.pop(); return m; };

const at2 = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; }, // упоры — по краю опор, на три с половиной единицы наружу: глаз не подходит к стене вплотную
  PIERS = [-1, 1].flatMap(s => { const a = GATE.PW + 3, b = GATE.GW - 3, L = [], n = 4; for (let k = 0; k <= n; k++) for (const z of [-16, 16]) L.push([mix(a, b, k / n), z]); for (const z of [-9.6, -3.2, 3.2, 9.6]) L.push([a, z], [b, z]); return L.map(([x, z]) => at2(s * x, z, 6.5)); });
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_lighter', GATE.AT, { stone: true }, buildFlame, 1, [0, 0], [at2(...GATE.ROD, 6.8)], [-34, 34, -60, 60], { live: liveGate, lives: [], view: [150, 8], flow: fireFlow, own: d => (d < 420 ? 0 : 30), lamps: [{ x: 0, y: 30, z: 0, r: 96, k: 0.85, breath: 0, flicker: 0.12, ph: 0.3, dot: false, at: () => { const [x, z] = out(lamp.x, lamp.z); return { x, y: lamp.y, z, k: lamp.k }; }, stop: (p, hot) => { if (hot) clock = p * 720; return p; } }] }],
  ['path_lighter_gate', GATE.AT, { stone: true, of: 'path_lighter' }, buildGate, 1, [0, 0], PIERS, null, { cast: 1 }],
  ['path_lighter_rod', GATE.AT, { stone: true, of: 'path_lighter' }, buildWith(rod), 1, [0, 0], [], null, { cast: 0, flow: meltWith(rod), own: flows }],
  ['path_lighter_red', GATE.AT, { stone: true, of: 'path_lighter' }, buildWith(lighter), 1, [0, 0], [], null, { cast: 4, flow: meltWith(lighter), own: flows }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
