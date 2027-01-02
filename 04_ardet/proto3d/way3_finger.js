// ═══════════════════════════════════════
// ПАЛЕЦ — путь «Рука», кольцо 6, равнина. Земля, прямая и дужка — way3_finger_bed.js; поезд — way3_finger_train.js; узор кожи — way3_kettle_ridges.js
//   Рассказ: Николай I положил линейку между Петербургом и Москвой и провёл черту; карандаш обошёл палец, высунувшийся за край, — и строители так и построили, с дужкой.
//   На деле: линию проложили инженеры, царь её утвердил (Хейвуд, «Slavic Review», 1978). Обход у Веребьи открыт 14 сентября 1881 года (en.wikipedia.org даёт 1877-й: «26 years after the line came into being»), царя не было в живых больше двадцати лет: прямая шла там в гору, и поезда
//   втаскивали в несколько паровозов. Осенью 2001 года построили новый мост, дорогу спрямили, а «палец» разобрали.
//   Здесь: прямая режет бугры и ложится через низины, земли не спрашивая, и в одном месте обходит пустое поле. С дороги — просто поворот, внутри пахота. На бугре напротив — деревянный знак, с каких меряли землю,
//   перед ним, сбоку, столик: лист, линейка, карандаш, и черта доведена до половины. Оттуда видно, что обошли: борозды сходятся в узор, путь — очерк. Провёл черту дальше (F) — карандаш обходит палец, и он твой.
//   На сгибе пальца — овраг, и вешки идут по линейке прямо через него. Это второе дно: обошли-то овраг.
//   Огонь: шпалы, вешки и знак сгорят, рельсы поведёт, — а зола ляжет в борозды, как порошок у того, кто снимает отпечатки: чёрное поле проступит светлым узором, и его станет видно с дороги.
// Наше: бугор, знак и столик; размер пальца; узор — один из пяти, что горели в котле (way3_kettle.js): ничей.
// Оси: +x — восток, +z — юг; ноль — вершина бугра. Чистый модуль (test/way3_finger.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll, hit, sound } from './roadkit.js';
import { ridges, halfAt } from './way3_kettle_ridges.js';
import { toMap, trackOf, LAND, CX, pressed, offPad, hillAt, ALONG } from './way3_finger_bed.js';
import { burnNow, burnAt } from './burn.js';
import { liveTrain, trainFeet, trainForget, FOOT, LIGHT } from './way3_finger_train.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, SOIL = { tone: 0.03, code: C.GROUND, emis: 0.0012 };

export const AT = toMap(0, LAND.HILL.B).map(Math.round), TURN = Math.atan2(-ALONG[1], ALONG[0]);          // TURN — поворот осей пальца: +x вещи на бугре — вдоль прямой, к югу, −z — в поле
// точка пальца (a, b) → в мерах вещи
export const at = (a, b) => { const [x, y] = toMap(a, b); return [x - AT[0], y - AT[1]]; };
const dirs = Q => Q.map((p, i) => { const u = Q[Math.max(0, i - 1)], v = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; });

// ── ПУТЬ ── REACH — докуда он формой, дальше одна полоса по земле; GAUGE — колея, HEAD — верх рельса над землёй, TIE — через сколько шпала
export const WAY = { REACH: 940, GAUGE: 14, HEAD: 3, TIE: 10 };
let KEPT = null; const way = () => KEPT ||= (() => { const near = trackOf(-CX - 40, CX + 40, 7), far = s => { const Q = []; for (let a = WAY.REACH; a > CX + 40; a -= 30) Q.push([s * a, 0]); return Q; }, Q = [...far(-1), ...near, ...far(1).reverse()].map(p => at(...p)); return { Q, F: dirs(Q) }; })();
// after — сколько единиц пути огонь прошёл дальше точки (нет — мир цел): без шпал рельс ложится на золу, и его ведёт
function rails(m, g, after = null) {
  const { Q, F } = way(), G = WAY.GAUGE / 2, H = WAY.HEAD, w = 0.72, K = Q.map((p, i) => (after ? smooth((after(i) - 26) / 50) : 0)), y = Q.map((p, i) => g(...p) + 0.15 - 1.1 * K[i]), sway = (i, s) => K[i] * (1.9 * Math.sin(i * 0.9 + s * 1.7) + 2.3 * (roll(i >> 2, s + 3) - 0.5)), lift = (i, s) => K[i] * 5.2 * Math.max(0, roll(i >> 1, s + 9) - 0.55);
  for (const s of [-1, 1]) { const id = m.id(), P = (i, o, h) => [Q[i][0] - F[i][1] * (s * G + o + sway(i, s)), y[i] + h + lift(i, s), Q[i][1] + F[i][0] * (s * G + o + sway(i, s))], clean = { ...BONE, id }, side = T(0.3, { id }), black = T(0.24, { id }); for (let i = 0; i + 1 < Q.length; i++) { const top = after && after(i) > 6 ? black : clean; m.quad(P(i, -w, H), P(i, w, H), P(i + 1, w, H), P(i + 1, -w, H), top); m.quad(P(i, w, 0.4), P(i + 1, w, 0.4), P(i + 1, w, H), P(i, w, H), side); m.quad(P(i + 1, -w, 0.4), P(i, -w, 0.4), P(i, -w, H), P(i + 1, -w, H), side); } }
}
function ties(m, g) {
  const { Q, F } = way(); let left = 4, n = 0; for (let i = 0; i + 1 < Q.length; i++) { const d = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]), ya = g(...Q[i]), yb = g(...Q[i + 1]); for (; left < d; left += WAY.TIE) { const k = left / d, x = mix(Q[i][0], Q[i + 1][0], k), z = mix(Q[i][1], Q[i + 1][1], k), r = roll(n, 2), e = 0.8 * (roll(n, 5) - 0.5); m.push().move(x, mix(ya, yb, k), z).rotY(-Math.atan2(F[i][1], F[i][0]) + 0.05 * (r - 0.5)); m.box(-1.6, -0.8, -10.6 + e, 1.6, 1.1, 10.6 + e, { ...T(0.3 + 0.24 * r), skip: 'd' }); m.pop(); n++; } left -= d; }
}
// вешки: линейка в поле — прямо, через овраг
function stakes(m, g) { const n = 11; for (let i = 0; i <= n; i++) { const a = mix(-CX + 6, CX - 6, i / n), [x, z] = at(a, 0), y = g(x, z), h = 15 + 2 * roll(i, 31); m.push().move(x, y, z).rotZ(0.06 * (roll(i, 32) - 0.5)).rotX(0.06 * (roll(i, 33) - 0.5)); const id = m.id(); m.tube([[0, -2, 0], [0, h * 0.55, 0]], 0.5, 5, T(0.4, { id })); m.tube([[0, h * 0.55, 0], [0, h, 0]], 0.56, 5, { ...(i % 2 ? NIGHT : BONE), id: m.id(), cap: true }); m.pop(); } }

// ── ЗНАК ── деревянная пирамида, площадка, шест: такие же стоят по всему шестому кольцу рисунком (src/render/landmarkProps.js trig)
export const SIGN = { HALF: 17, TOP: 5, H: 56 };
function sign(m, g) {
  const { HALF, TOP, H } = SIGN, c = Math.cos(TURN), s = Math.sin(TURN), G = (x, z) => g(x * c + z * s, -x * s + z * c), K = [[-1, 1], [1, 1], [1, -1], [-1, -1]], leg = ([p, q], u) => [p * mix(HALF, TOP, u), mix(G(p * HALF, q * HALF), H, u), q * mix(HALF, TOP, u)], o = T(0.5);
  m.push().rotY(TURN); for (const k of K) m.tube([leg(k, -0.04), leg(k, 1)], u => 1.25 - 0.35 * u, 6, { ...o, id: m.id(), cap: true });
  for (const [j, u] of [0.34, 0.66].entries()) for (let i = 0; i < 4; i++) { if (j || i !== 2) m.tube([leg(K[i], u), leg(K[(i + 1) % 4], u)], 0.62, 4, T(0.42 + 0.1 * roll(i, j))); if (!j && i !== 2) m.tube([leg(K[i], 0.34), leg(K[(i + 1) % 4], 0.66)], 0.5, 4, T(0.36)); }       // со стороны поля внизу ни поперечины, ни раскоса: там смотрят
  m.box(-8, H - 0.6, -8, 8, H + 0.8, 8, T(0.66)); for (const [x, z] of K) m.tube([[x * 7.4, H, z * 7.4], [x * 7.4, H + 6.4, z * 7.4]], 0.42, 4, T(0.44)); for (let i = 0; i < 4; i++) { const [a, b] = [K[i], K[(i + 1) % 4]]; m.tube([[a[0] * 7.4, H + 6.2, a[1] * 7.4], [b[0] * 7.4, H + 6.2, b[1] * 7.4]], 0.42, 4, T(0.5)); }
  m.tube([[0, H, 0], [0, H + 27, 0]], u => 0.95 - 0.35 * u, 6, { ...o, id: m.id(), cap: true }); for (let j = 0; j < 4; j++) m.push().move(0, H + 13 + j * 3.3, 0).lathe([[2.9, 0], [2.9, 3.3]], 8, { ...(j % 2 ? BONE : NIGHT), id: m.id(), cap: 'ud' }).pop();
  m.pop();
}
// ── СТОЛИК ── мензула: доска на трёх ногах, лист, линейка, карандаш. Оси: +x — вправо от смотрящего в поле, +z — к нему. BOARD — верх доски над землёй; A, B — где стоит: сбоку, иначе с вершины он закрывал половину рисунка, и перед ногами знака, чтобы нога не встала между глазом и листом; LINE — где на листе черта, X0…X1 — она вся, MID — докуда доведена
export const DESK = { A: 12, B: LAND.HILL.B + 32, Y: 11.6, W: 6.9, D: 5.1, LINE: 0.9, X0: -5.2, X1: 5.2, MID: -0.95 };
const onDesk = (m, g, f) => { const [x, z] = at(DESK.A, DESK.B); m.push().move(x, g(x, z) + DESK.Y, z).rotY(TURN); f(); m.pop(); };
function desk(m, g) {
  const [x0, z0] = at(DESK.A, DESK.B), y0 = g(x0, z0), c = Math.cos(TURN), s = Math.sin(TURN), G = (x, z) => g(x0 + x * c + z * s, z0 - x * s + z * c) - y0 - DESK.Y;
  onDesk(m, g, () => {
    for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3]) { const x = Math.sin(a), z = Math.cos(a); m.tube([[x * 1.1, -0.9, z * 1.1], [x * 5.4, G(x * 5.4, z * 5.4) - 0.6, z * 5.4]], u => 0.62 - 0.14 * u, 5, { ...T(0.46), id: m.id() }); } m.lathe([[1.7, -2], [1.9, -0.9]], 8, T(0.34));
    m.box(-DESK.W, -0.9, -DESK.D, DESK.W, 0, DESK.D, T(0.6)); m.box(-DESK.W + 0.6, 0, -DESK.D + 0.5, DESK.W - 0.6, 0.06, DESK.D - 0.5, { ...BONE, skip: 'd' });
    // линейка: край — по черте; деления
    const z = DESK.LINE + 0.17, id = m.id(); m.box(-6.1, 0.06, z, 6.1, 0.15, z + 1.15, T(0.5, { id })); for (let i = 0; i <= 24; i++) { const x = -5.8 + i * 11.6 / 24; m.quad([x - 0.04, 0.16, z + (i % 4 ? 0.34 : 0.6)], [x + 0.04, 0.16, z + (i % 4 ? 0.34 : 0.6)], [x + 0.04, 0.16, z + 0.03], [x - 0.04, 0.16, z + 0.03], { ...NIGHT, id }); }
    // по концам черты — два города: кружок и кружок с точкой
    for (const [x, full] of [[DESK.X0 - 0.3, 0], [DESK.X1 + 0.3, 1]]) { const ink = { ...NIGHT, id: m.id() }, n = 14, V = (k, r) => { const f = k / n * Math.PI * 2; return [x + Math.sin(f) * r, 0.1, DESK.LINE + Math.cos(f) * r]; }; for (let k = 0; k < n; k++) m.quad(V(k, 0.2), V(k, 0.3), V(k + 1, 0.3), V(k + 1, 0.2), ink); if (full) m.poly(Array.from({ length: 7 }, (_, k) => { const f = k / 7 * Math.PI * 2; return [x + Math.sin(f) * 0.1, 0.1, DESK.LINE + Math.cos(f) * 0.1]; }), ink); }
  });
}

// ── ЛИСТ ── черта доведена до половины; F — и доводит её карандаш сам, а линейку держит палец смотрящего: вокруг него карандаш и обходит. Убрал руку — в дужке остался отпечаток, тот же узор, что в поле.
// Секунды: DOWN — палец лёг, FROM…TO — ход карандаша, AWAY — руки нет
export const DRAW = { DOWN: 0.5, FROM: 0.85, TO: 3.9, AWAY: 4.9, W: 0.66, H: 1.5 };
const KEY = 'ardet3d_finger', S = { drawn: null, busy: false }; export const fingerForget = () => { S.drawn = null; S.busy = false; trainForget(); };      // busy — карандаш в пути: второе нажатие не срывает черту
const drawn = () => { if (S.drawn === null) { try { S.drawn = localStorage.getItem(KEY) === '1'; } catch (e) { S.drawn = false; } } return S.drawn; }, keep = () => { if (S.drawn) return; S.drawn = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится — черта останется до закрытия */ } };
// черта целиком: точки [x, z] на листе через ровный шаг и их путь
const LINE = (() => { const P = [], z = DESK.LINE, { W, H } = DRAW; for (let x = DESK.X0; x < -W - 0.25; x += 0.2) P.push([x, z]); for (let i = 0; i <= 8; i++) { const f = i / 8 * Math.PI / 2; P.push([-W - 0.25 + 0.25 * Math.sin(f), z - 0.25 + 0.25 * Math.cos(f)]); } for (let i = 1; i < 26; i++) { const f = Math.PI - Math.PI * i / 26, c = Math.cos(f); P.push([Math.sign(c) * W * Math.abs(c) ** 0.8, z - 0.55 - (H - 0.55) * Math.sin(f) ** 0.8]); } for (let i = 8; i >= 0; i--) { const f = i / 8 * Math.PI / 2; P.push([W + 0.25 - 0.25 * Math.sin(f), z - 0.25 + 0.25 * Math.cos(f)]); } for (let x = W + 0.45; x <= DESK.X1 + 1e-9; x += 0.2) P.push([x, z]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, all: L[L.length - 1], half: L[P.findIndex(q => q[0] >= DESK.MID)] }; })();
const penAt = s => { const { P, L } = LINE; let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const k = cl((s - L[i]) / (L[i + 1] - L[i] || 1)); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; };
function line(m, s1) { const { P, L } = LINE, ink = { ...NIGHT, id: m.id() }, w = 0.055; for (let i = 0; i + 1 < P.length && L[i] < s1; i++) { const a = P[i], b = L[i + 1] > s1 ? penAt(s1) : P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w; m.quad([a[0] + nx, 0.09, a[1] + nz], [b[0] + nx, 0.09, b[1] + nz], [b[0] - nx, 0.09, b[1] - nz], [a[0] - nx, 0.09, a[1] - nz], ink); } }
// отпечаток в дужке: завиток овалами — мельче гребней на этой дали не разобрать
function thumb(m) { const ink = { ...NIGHT, id: m.id() }, z0 = DESK.LINE - 0.82, n = 18; for (let r = 0; r < 5; r++) { const a = 0.06 + r * 0.095, c = 0.1 + r * 0.125, w = 0.026; for (let i = 0; i < n; i++) { if (r === 4 && i > 3 && i < 7) continue; const P = (k, e) => { const f = k / n * Math.PI * 2 + 0.3; return [Math.sin(f) * (a + e), 0.1, z0 - Math.cos(f) * (c + e) + 0.05 * r]; }; m.quad(P(i, -w), P(i, w), P(i + 1, w), P(i + 1, -w), ink); } } }
const WOOD = T(0.62), POSE = [[-0.5, 0.74, 0.46], [0.985, 0.03, 0.17]];                                // карандаш: как стоит, когда пишет, и как лежит
function pencil(m, [x, z], lie, side) { const d = POSE[0].map((v, c) => mix(v * (c ? 1 : -1), POSE[1][c] * (c ? 1 : side), lie)), l = Math.hypot(...d), u = d.map(v => v / l), y = 0.1 + 0.13 * lie, P = s => [x + u[0] * s, y + u[1] * s, z + u[2] * s]; m.tube([P(0), P(0.16)], k => 0.02 + 0.05 * k, 5, { ...NIGHT, id: m.id() }); m.tube([P(0.16), P(0.55)], k => 0.07 + 0.09 * k, 6, { ...BONE, id: m.id() }); m.tube([P(0.55), P(4.6)], 0.17, 6, { ...WOOD, id: m.id(), cap: true }); m.tube([P(4.1), P(4.62)], 0.18, 6, { ...T(0.16), id: m.id(), cap: true }); }
// странник в осях столика: [вправо, на себя]; WHO — где он стоит сейчас: с поля, через доску, карандаша не достать
let WHO = null; export const byDesk = E => { const [x, z] = at(DESK.A, DESK.B), c = Math.cos(TURN), s = Math.sin(TURN), dx = E.x - x, dz = E.z - z; return [c * dx - s * dz, s * dx + c * dz]; };
// с какой стороны приходит рука: правая, от плеча того, кто нажал. Зашёл сбоку — и она сбоку: [сколько повёрнут палец — он лежит на линейке, дальше не вывернуть; сколько доворачивает запястье]
export const handTurn = ([x, z]) => { const f = Math.atan2(x, z), a = cl(f, -0.6, 0.6); return [a, cl(f - a, -0.65, 0.5)]; };
// рука — снизу справа, из рукава смотрящего, тем же штрихом, что его ладонь с угольком (ember.js): указательный лёг на линейку, подушечка за её краем, остальные поджаты. k — насколько опущена, a — повёрнута вокруг подушечки
function finger(m, k, [a, wrist] = [0, 0]) {
  const e = smooth(k), u0 = 1 - e, tip = DESK.LINE - DRAW.H + 0.3, zt = tip + 0.35; m.push().move(0, 0, zt).rotY(a).move(0, 0, -zt); finger1(m, u0, tip, wrist); m.pop();
}
function finger1(m, u0, tip, wrist) {
  const skin = { tone: 0.56, code: 0, emis: 0, hatch: 'ring', slant: 0.22, fine: 3 }, cl1 = v => Math.sqrt(Math.max(0.02, v)), round = (u, r) => r * (u > 0.93 ? cl1(1 - ((u - 0.93) / 0.07) ** 2) : 1); m.push().move(3.2 * u0, 5 * u0, 4.4 * u0);
  m.sweep([[2.1, 2.3, 8], [1.55, 2.45, 6.7], [0.85, 2.05, 4.7], [0.22, 1.12, 2.2], [0, 0.56, tip + 0.6], [0, 0.5, tip]], u => [round(u, 0.7 - 0.2 * u + 0.05 * Math.sin(u * 13)), round(u, 0.64 - 0.17 * u)], 12, { ...skin, id: m.id(), cap: 'b', front: [0, 1, 0] });                                              // указательный
  // ноготь: лежит по верху подушечки, полосками — одним куском он тонул в коже
  { const o = { ...BONE, id: m.id() }, V = (q, e) => { const x = 0.29 * Math.sqrt(1 - Math.abs(q) ** 3) * e, z = 0.36 + 0.4 * q, d = 0.1 - z; return [x, 1.005 + (d < 0 ? -0.33 * d : -0.5 * d - 0.7 * d * d) - 1.25 * x * x, z]; }; for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const q0 = -1 + j / 3, q1 = q0 + 1 / 3, e0 = -1 + i / 2, e1 = e0 + 0.5; m.quad(V(q1, e0), V(q1, e1), V(q0, e1), V(q0, e0), o); } }
  for (const q of [3.1, 3.36]) { const x = 0.5 + 0.3 * (q - 3.1), y = 2.06 + 0.42 * (q - 3.1), id = m.id(); m.tube([[-0.42, -0.14], [-0.2, -0.02], [0, 0.01], [0.2, 0], [0.4, -0.07]].map(([d, h]) => [x + d, y + h, q + 0.05 - 0.3 * d * d]), 0.035, 3, { ...NIGHT, id }); }                                                  // складки сустава
  for (let i = 0; i < 3; i++) { const x = 2.55 + i * 0.98, z = 6.5 + i * 0.35, r = 0.6 - 0.05 * i; m.sweep([[x + 0.15, 2.3 - 0.12 * i, z + 1.3], [x, 2.35 - 0.15 * i, z], [x - 0.1, 1.7 - 0.1 * i, z - 1.35], [x - 0.05, 0.72, z - 1.05], [x, 0.58, z + 0.2]], u => [round(u, r), round(u, r * 0.95)], 9, { ...skin, tone: 0.5 - 0.05 * i, id: m.id(), cap: 'b', front: [0, 1, 0] }); }       // поджатые
  m.sweep([[3.1, 2.2, 7], [3.5, 2.45, 8.6], [4.1, 2.35, 10.6], [4.6, 2.25, 12]], u => [2.05 - 0.8 * u, 0.74 + 0.21 * u], 12, { ...skin, id: m.id(), cap: 'a', front: [0, 1, 0] });                                       // кисть
  m.sweep([[2.9, 1.75, 9.8], [1.2, 1.6, 8], [-0.2, 1.15, 6], [-0.65, 0.62, 4.4]], u => [round(u, 0.78 - 0.22 * u), round(u, 0.68 - 0.17 * u)], 9, { ...skin, id: m.id(), cap: 'b', front: [0, 1, 0] });                          // большой
  m.push().move(4.6, 0, 11.6).rotY(wrist).move(-4.6, 0, -11.6); m.sweep([[4.4, 2.3, 11.4], [4.9, 2.2, 12.6]], () => [1.62, 1.35], 12, { ...BONE, id: m.id(), cap: 'ab', front: [0, 1, 0] });                                                                          // манжета
  m.sweep([[4.8, 2.2, 12.3], [6.6, 1.9, 15.6], [9.2, 0.8, 20], [12.4, -1.2, 26.5]], u => [1.85 + 1.1 * u, 1.6 + 1 * u], 12, { tone: 0.1, code: 0, emis: 0, hatch: 'along', fine: 2, id: m.id(), cap: 'ab', front: [0, 1, 0] }); m.pop(); m.pop();                  // рукав
}
const SCRATCH = [3.1, b => { for (let i = 0; i < 7; i++) b.hiss(0.5 + 0.3 * (i % 2), 1800, 5200, 0.4, i * 0.43, 0.16, 1.1, 9); }];
export const VOICE = { SCRATCH };                                                              // голоса — проверке
export function liveDesk(m, tk, E, g, mem) {
  const t = E.deed ?? Infinity, on = t < DRAW.AWAY && !drawn(), who = byDesk(E), D = Math.hypot(...who); if (mem) { WHO = who; S.busy = on; if (!on) mem.turn = null; else mem.turn ??= handTurn(who); } if (t >= DRAW.AWAY && t < 1e6) keep(); if (D > 260) return;
  onDesk(m, g, () => {
    const s = on ? mix(LINE.half, LINE.all, smooth((t - DRAW.FROM) / (DRAW.TO - DRAW.FROM))) : drawn() ? LINE.all : LINE.half; line(m, s); if (drawn() || (on && t > DRAW.TO)) thumb(m);
    const rest = on ? Math.max(1 - smooth(t / DRAW.FROM), smooth((t - DRAW.TO) / 0.7)) : 1; pencil(m, penAt(s), rest, s > LINE.half + 0.5 ? -1 : -1); if (on) finger(m, Math.min(t / DRAW.DOWN, (DRAW.AWAY - t) / 0.8), mem ? mem.turn : undefined);
  });
  if (on && mem) { if (!mem.tap && t > DRAW.DOWN - 0.06) { mem.tap = true; hit(E, 'plank', ...at(DESK.A, DESK.B), { lv: 0.035, rate: 1.5 }); } if (!mem.pen && t > DRAW.FROM) { mem.pen = true; sound(E, 'fg-pen', SCRATCH, ...at(DESK.A, DESK.B), { lv: 0.04 }); } }
}

// ── ПАХОТА ── борозды — узор пальца, брошенный на землю с вершины бугра: ширина гребня — в мерах узора, поэтому оттуда они все одинаковые. Земля чёрная
export const PRINT = 1;                                                                    // завиток: который из пяти
const HALFW = 1.12; let FURROWS = null;
export const furrows = () => FURROWS ||= ridges(PRINT).filter(L => L.length > 4).map(L => { const n = L.length / 2, P = []; for (let k = 0; k < n; k++) { const i = Math.max(0, k - 1), j = Math.min(n - 1, k + 1), dx = L[2 * j] - L[2 * i], dv = L[2 * j + 1] - L[2 * i + 1], l = Math.hypot(dx, dv) || 1, w = HALFW * Math.min(1, 0.35 + 0.45 * Math.min(k, n - 1 - k)), x = L[2 * k], v = L[2 * k + 1]; P.push([at(...pressed(x - dv / l * w, v + dx / l * w)), at(...pressed(x, v)), at(...pressed(x + dv / l * w, v - dx / l * w))]); } return P; });
const ridge = (m, g, P) => { for (let i = 0; i + 1 < P.length; i++) { const V = (q, e) => [q[0], g(...q) + e, q[1]], [a, b, c] = P[i], [d, e, f] = P[i + 1], h = 1.1 + 0.16 * Math.hypot(a[0] - c[0], a[1] - c[1]); m.quad(V(a, 0.12), V(b, h), V(e, h), V(d, 0.12), SOIL); m.quad(V(b, h), V(c, 0.12), V(f, 0.12), V(e, h), SOIL); } };
// светлое под бороздами — сухая земля по очерку узора, без контура
const PALE = { tone: 0.52, code: C.GROUND, emis: 0.0012 }; let SKIN = null;
const skin = () => SKIN ||= (() => { const J = 26, K = 10, G = []; for (let j = 0; j <= J; j++) { const v = mix(-1.3, 101.3, j / J), h = halfAt(v) + 0.9 * Math.min(1, halfAt(v)); G.push(Array.from({ length: K + 1 }, (_, k) => at(...pressed(mix(-h, h, k / K), v)))); } return G; })();
const pale = (m, g, G, j, k) => { const V = q => [q[0], g(...q) + 0.07, q[1]]; m.quad(V(G[j][k]), V(G[j][k + 1]), V(G[j + 1][k + 1]), V(G[j + 1][k]), PALE); };
export function buildField(m, g, o = {}) {
  if (o.hot) return m; { const G = skin(); for (let j = 0; j + 1 < G.length; j++) for (let k = 0; k + 1 < G[j].length; k++) pale(m, g, G, j, k); }
  for (const P of furrows()) ridge(m, g, P);
  return m;
}

export const buildRails = (m, g, o = {}) => { if (!o.hot) rails(m, g); return m; };
// ── ОГОНЬ ПРОШЁЛ ── рельсы остаются; поле огонь договаривает: зола ложится на гребни, как порошок у того, кто снимает отпечатки, и узор, что был виден с одного бугра, виден отовсюду
const mapOf = p => [p[0] + AT[0], p[1] + AT[1]], MEAS = {}, meas = (k, L) => MEAS[k] ||= L.map(p => burnAt(...mapOf(p)));
const lastOf = L => { let b = -1e9; for (const v of L) if (v > b) b = v; return b; }, paced = k => d => { const B = MEAS[k]; return B && burnNow() > lastOf(B) + 120 ? 1e9 : d < 800 ? 10 : 60; };
export function flowRails(m, g) { const B = meas('rails', way().Q), F = burnNow(); rails(m, g, i => F - B[i]); return m; }
export function flowField(m, g) {
  const L = furrows(), B = meas('field', L.map(P => P[P.length >> 1][1])), F = burnNow(); let n = 0;
  // светлая подкладка уходит вслед за кромкой, клетка за клеткой, а не вся разом, едва огонь тронул край
  { const G = skin(), K = G[0].length - 1, mid = (j, k) => [(G[j][k][0] + G[j + 1][k + 1][0]) / 2, (G[j][k][1] + G[j + 1][k + 1][1]) / 2], S0 = meas('skin', Array.from({ length: (G.length - 1) * K }, (_, i) => mid(Math.floor(i / K), i % K))); for (let j = 0; j + 1 < G.length; j++) for (let k = 0; k < K; k++) if (F - S0[j * K + k] < 8) pale(m, g, G, j, k); }
  for (const [j, P] of L.entries()) { const u = F - B[j]; if (u < 8) { ridge(m, g, P); continue; } const k = smooth((u - 8) / 30); for (let i = 0; i + 1 < P.length; i++, n++) { if (roll(n, 41) < 0.07) continue; const V = q => [q[0], g(...q) + 0.34, q[1]], [a, , c] = P[i], [d, , f] = P[i + 1]; m.quad(V(a), V(c), V(f), V(d), { tone: 1, code: C.GROUND, emis: k * mix(0.5, 0.86, roll(n, 42)), id: 251 }); } }
  return m;
}
// в огне (o.hot) лист горит с тем, что на нём есть: с чертой, карандашом, а нажимал — и с отпечатком
export const buildWood = (m, g, o = {}) => { ties(m, g); stakes(m, g); sign(m, g); desk(m, g); if (o.hot) { const [x, z] = at(DESK.A, DESK.B); liveDesk(m, 0, { x, z }, g, null); } return m; };

// дальше — только сам путь: севернее плаца на рельсах стояли тополь и дуб, и поезд шёл сквозь них
const TRACKSIDE = [[-347, -307, -1019, -988]];
// ── МЕСТО ── поляна: плитками по сорок, там, где путь, поле и бугор, — и мимо чужих мест у дороги
export const GLADE = (() => { const S = 40, L = []; for (let x = -560; x <= 560; x += S) for (let z = -900; z <= 900; z += S) { const u = x * ALONG[0] + z * ALONG[1], v = x * ALONG[1] - z * ALONG[0], a = u, b = v + LAND.HILL.B; if (Math.abs(a) > 860) continue; if (offPad(a, b) < 26 || hillAt(a, b) > 0.02 || (a > -250 && a < 190 && b > -14 && b < 330)) { const q = L[L.length - 1]; if (q && q[0] === x - S / 2 && q[3] === z - S / 2) q[3] += S; else L.push([x - S / 2, x + S / 2, z - S / 2, z + S / 2]); } } L.push(...TRACKSIDE); return L; })();
// упоры: ноги знака — у земли и там, где они проходят у глаз; столик
const onHill = (x, z) => [x * Math.cos(TURN) + z * Math.sin(TURN), -x * Math.sin(TURN) + z * Math.cos(TURN)], FEET = [...[[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([p, q]) => [[SIGN.HALF, 2.4], [SIGN.HALF - 4.6, 3]].map(([d, r]) => [...onHill(p * d, q * d), r])), [...at(DESK.A, DESK.B), 6.4]];
export const ROWS = [
  // поляна — у поля: оно остаётся и после огня, и обгорелым деревьям на нём не расти. У знака — своя, одна вершина
  ['path_finger', AT, {}, buildWood, 1, [0, 0], FEET, [-46, 46, -46, 46], { live: (m, tk, E, g, mem) => { liveDesk(m, tk, E, g, mem); liveTrain(m, tk, E, g, mem, AT); }, lives: [], roam: { r: FOOT, at: trainFeet, stop: p => p }, lamps: [{ x: 0, y: 0, z: 0, r: 120, k: 0, breath: 0.04, flicker: 0.04, ph: 0.3, dot: false, at: () => LIGHT, stop: p => p }], view: [150, 6], press: [{ x: at(DESK.A, DESK.B)[0], y: DESK.Y, z: at(DESK.A, DESK.B)[1], r: 8, size: 9, near: 17, get reach() { return drawn() || S.busy || (WHO && WHO[1] < 2) ? 0 : 24; } }] }],
  // own — своя модель, собирается раз в несколько кадров; живому в той же строке она дала бы тот же шаг, и поезд пошёл бы рывками: поэтому рельсы — отдельно
  ['path_finger_rails', AT, { stone: true, of: 'path_finger' }, buildRails, 1, [0, 0], [], null, { flow: flowRails, own: paced('rails') }],
  ['path_finger_field', AT, { stone: true, of: 'path_finger' }, buildField, 1, [0, 0], [], GLADE[0], { flow: flowField, own: paced('field'), clears: GLADE.slice(1) }],
];
export const KEYS = [KEY];
