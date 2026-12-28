// ═══════════════════════════════════════
// ТРЕТИЙ ПРЫЖОК СЛОНА — путь «Слон и шут», станции 1, 2, 3 и 5: четыре доски третьего кольца, на них одна фигура. В каждой стороне ей дают новое лицо, а она идёт своим ходом:
// прыжок наискось через клетку. Восток — слон (c8), юг — столбик с двумя выступами (e6), север — епископ (g4), запад — третий прыжок мимо доски: шут, стоит рядом на траве.
// Выдают её красный левый рог и следы на пустой доске: за епископом — четыре слоновьи ступни и круг от столбика.
//   На деле: у арабских мастеров слон стал столбиком с двумя выступами-бивнями; в Европе выступы приняли за рога митры — епископ, а во Франции из al-fīl вышел fou, шут.
//   Доски Индии и Ирана одноцветные; клетки через одну — Европа, около 1000 года. На индийской доске шестнадцать клеток помечены крестом. Красный рог — наша вольность:
//   следы красного нашли на фигурах с Льюиса и из Франции.
//   Фигура уходит, пока не смотришь (WALK): постоял у неё, отвернулся, отошёл — стук, и на клетке свежий след; на западе — две вмятины от башмаков носками к городку.
//   Проснулся дома — все снова на местах. После огня доски и следы остаются, фигур нет. Красный рог больше нигде не повторять: четыре доски и W — уже пять.
// Оси доски: x — вправо для смотрящего с дороги (сторона городка), +z — к дороге, 0 — середина. Черновик и кадры — помощник 28.12.
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const NIGHT = T(0.04), DARK = T(0.12), IVORY = T(0.95), RED = { tone: 1, code: C.CINNABAR, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const CELL = 14, FIGURE = 1.15;                                                    // клетка; рост фигуры около тридцати — как у странника
// места: середина доски, точка дороги напротив (к ней доска стоит кромкой), одноцветна ли она, кресты, ровная ли плита, какой по счёту ход
export const BOARDS = {
  east: { at: [18266, 11819], road: [18282, 11751], plain: true, marks: true, flat: true, step: 0 },
  south: { at: [12714, 16627], road: [12776, 16659], plain: true, step: 1 },
  north: { at: [12637, 6626], road: [12568, 6617], step: 2 },
  west: { at: [7718, 11664], road: [7726, 11734], step: 3 },                       // у самой дороги: шут почти на её линии, виден с трёхсот единиц; за ним, дальше по дороге, — складень с картой
};
const STEPS = [[3, 8], [5, 6], [7, 4], [9, 2]];                                            // c8 → e6 → g4 → мимо доски
export const cellAt = (f, r) => [(f - 4.5) * CELL, (4.5 - r) * CELL];
// поворот доски: +z — к дороге; w — из осей доски в оси мира (от середины), как m.rotY
for (const B of Object.values(BOARDS)) { const dx = B.at[0] - B.road[0], dy = B.at[1] - B.road[1], a = Math.atan2(-dx, -dy), c = Math.cos(a), s = Math.sin(a); B.a = a; B.w = (x, z) => [x * c + z * s, -x * s + z * c]; const [fx, fz] = cellAt(...STEPS[B.step]); B.man = [B.step === 3 ? fx + 4 : fx, fz]; B.half = 65 * (Math.abs(c) + Math.abs(s)); }

// ── доска ── восемь на восемь, лежит по земле, как осевший пол; клетка режется 2 × 2 и садится на землю. Рамка клетки и её поле — на общих вершинах: двумя слоями на сгибах
// проступали дыры. Отдаёт высоту доски в точке
const SUB = 2, GAP = 0.32, LIFT = 1.4;
// верх доски в точке: лежит по земле; ровная плита — на верхней террасе, яму под собой накрывает
function topOf(B, G) { if (!B.flat) return (x, z) => G(x, z) + LIFT; let top = -1e9; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) top = Math.max(top, G(i * CELL / 2, j * CELL / 2)); return () => top + LIFT; }
function slab(m, G, B) {
  const H = 4 * CELL, light = T(0.86), dark = T(0.07), line = T(0.1), s = CELL / SUB, y = topOf(B, G);
  const N = Math.round(2 * H / s), base = m.id(), rim = m.id(), rs = m.id();
  const edge = (a, b, nx, nz) => { for (let k = 0; k < N; k++) { const p = [a[0] + (b[0] - a[0]) * k / N, a[1] + (b[1] - a[1]) * k / N], q = [a[0] + (b[0] - a[0]) * (k + 1) / N, a[1] + (b[1] - a[1]) * (k + 1) / N], P = [p[0] + nx * 1.4, p[1] + nz * 1.4], Q = [q[0] + nx * 1.4, q[1] + nz * 1.4];
    m.quad([p[0], y(...p) + 0.02, p[1]], [P[0], y(...P), P[1]], [Q[0], y(...Q), Q[1]], [q[0], y(...q) + 0.02, q[1]], T(0.6, { id: rim })); m.quad([P[0], y(...P), P[1]], [P[0], G(...P) - 1.2, P[1]], [Q[0], G(...Q) - 1.2, Q[1]], [Q[0], y(...Q), Q[1]], T(0.4, { id: rs })); } };
  edge([H, H], [-H, H], 0, 1); edge([-H, H], [-H, -H], -1, 0); edge([-H, -H], [H, -H], 0, -1); edge([H, -H], [H, H], 1, 0);
  const ids = [m.id(), m.id()], h = CELL / 2, cut = [-h, ...Array.from({ length: SUB + 1 }, (_, k) => -h + GAP + (CELL - 2 * GAP) * k / SUB), h], whole = Array.from({ length: SUB + 1 }, (_, k) => -h + CELL * k / SUB);
  for (let f = 1; f <= 8; f++) for (let r = 1; r <= 8; r++) {
    const night = !B.plain && (f + r) % 2 === 0, [cx, cz] = cellAt(f, r), K = night ? whole : cut, id = B.plain ? ids[(f + r) % 2] : ids[0], L = K.length - 2;
    for (let i = 0; i <= L; i++) for (let j = 0; j <= L; j++) { const x0 = cx + K[i], x1 = cx + K[i + 1], z0 = cz + K[j], z1 = cz + K[j + 1], fr = !night && (i === 0 || j === 0 || i === L || j === L); m.quad([x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], night ? { ...dark, id: base } : fr ? { ...(B.plain ? line : dark), id: base } : { ...light, id }); }
    if (B.marks && [1, 4, 5, 8].includes(f) && [1, 4, 5, 8].includes(r)) for (const q2 of [1, -1]) { const l = CELL * 0.36, w = 0.42, P = (u, v) => { const X = cx + (u + v) * Math.SQRT1_2, Z = cz + q2 * (u - v) * Math.SQRT1_2; return [X, y(X, Z) + 0.16, Z]; }, q = [P(-l, -w), P(l, -w), P(l, w), P(-l, w)]; m.quad(...(q2 > 0 ? q.reverse() : q), { ...NIGHT, id: m.id() }); }
  }
  return y;
}
// ── следы ── круглая вмятина или кольцо; у каждой фигуры свой
function dent(m, y, x, z, r, r0 = 0, ink = NIGHT, rz = r) { const n = 16, id = m.id(), P = (a, q) => { const X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q * rz / r; return [X, y(X, Z) + 0.22, Z]; }; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; if (r0 > 0) m.quad(P(a, r0), P(a, r), P(b, r), P(b, r0), { ...ink, id }); else m.tri(P(a, 0), P(a, r), P(b, r), { ...ink, id }); } }
const FEET = [[-2.6, 3.4], [2.6, 3.4], [-2.6, -3.4], [2.6, -3.4]], turn = ([x, z], a = Math.PI / 4) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
// подошва: [вперёд, вбок, половина ширины] — от каблука до завитка на носке
const SHOE = [[-4.6, 0, 0.3], [-4.0, 0, 1.15], [-2.7, 0, 1.55], [-1.0, 0, 1.15], [0.8, 0.1, 1.65], [2.4, 0.1, 1.7], [3.8, 0.15, 1.15], [5.2, 0.3, 0.65], [6.4, 0.9, 0.48], [6.9, 1.9, 0.42], [6.1, 2.7, 0.36], [5.2, 2.3, 0.22]];
const TRACE = [
  (m, y, x, z) => { for (const f of FEET) { const [a, b] = turn(f); dent(m, y, x + a * FIGURE, z + b * FIGURE, 1.95); } },            // четыре ступни
  (m, y, x, z) => dent(m, y, x, z, 6.0),                                                                                             // сплошной круг
  (m, y, x, z) => { dent(m, y, x, z, 6.2, 4.9, NIGHT, 5.6); const [a, b] = turn([6.6, 6.2]); dent(m, y, x + a, z + b, 1.2, 0, IVORY); },   // кольцо подола и точка посоха
  // на траве: два башмака с загнутыми носами, носками к городку (+x); по краю — примятая трава костью
  (m, y, x, z) => { for (const s of [-1, 1]) for (const [grow, ink, lift] of [[0.55, T(0.8), 0.22], [0, NIGHT, 0.36]]) { const id = m.id(), P = SHOE.map(([u, v, w], k) => { const a = SHOE[Math.max(0, k - 1)], b = SHOE[Math.min(SHOE.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, q = e => { const X = x + s * 1.6 + u + nx * e * (w + grow), Z = z + s * (2.9 + v + nz * e * (w + grow)); return [X, y(X, Z) + lift, Z]; }; return [q(-1), q(1)]; }); for (let k = 0; k < P.length - 1; k++) { const [a, b] = P[k], [c, d] = P[k + 1]; m.quad(...(s > 0 ? [b, d, c, a] : [a, c, d, b]), { ...ink, id }); } } },
];

// ── ход ── фигура побыла на глазах SEEN секунд ближе NEAR, потом AWAY секунд вне кадра и дальше FAR — ушла. gone — кто ушёл, пока странник не проснётся дома
export const WALK = { SEEN: 3, AWAY: 2, NEAR: 140, FAR: 60, EYE: 0.55, gone: new Set() };         // EYE — косинус: дальше от середины взгляда — не видит; на широком экране край ещё дальше (brim)
export const filHome = () => WALK.gone.clear();
// st — { seen, away }; d — далеко ли до фигуры, look — косинус между взглядом и ею; отдаёт true в тот шаг, когда она ушла
export function walkStep(st, dt, d, look, brim = 1) { const on = look > Math.min(WALK.EYE, brim); if (on) st.away = 0; else st.away = (st.away || 0) + dt; if (on && d < WALK.NEAR) st.seen = (st.seen || 0) + dt; return (st.seen || 0) >= WALK.SEEN && st.away >= WALK.AWAY && d > WALK.FAR; }

const onBoard = (B, gm) => (x, z) => gm(...B.w(x, z));
export const buildBoard = side => (m, gm, o = {}) => {
  const B = BOARDS[side], G = onBoard(B, gm); B.hot = !!o.hot; m.push().rotY(B.a); const y = slab(m, G, B); for (let k = 0; k < B.step; k++) TRACE[k](m, y, ...cellAt(...STEPS[k]));
  if (o.hot || WALK.gone.has(side)) TRACE[B.step](m, B.step === 3 ? G : y, ...(B.step === 3 ? B.man : cellAt(...STEPS[B.step])));   // сгорела или ушла — след открыт
  m.pop(); return m;
};
export const liveBoard = side => (m, tk, E, gm, mem) => {
  const B = BOARDS[side]; if (B.hot) return;                                                // огонь близко: фигура впечатана в набор огня — стоит, пока не догорит, и никуда не уходит
  const [mx, mz] = B.w(...B.man), dx = mx - E.x, dz = mz - E.z, d = Math.hypot(dx, dz) || 1, dt = mem.tk === undefined ? 0 : Math.min(0.1, Math.max(0, (tk - mem.tk) / 60)); mem.tk = tk;
  if (!WALK.gone.has(side)) { mem.st ||= {}; if (!E.paper && walkStep(mem.st, dt, d, ((E.fx || 0) * dx + (E.fz || 0) * dz) / (d * (Math.hypot(E.fx || 0, E.fz || 0) || 1)), E.brim)) { WALK.gone.add(side); mem.left = true; if (E.sfx) { if (B.step === 3 ? E.sfx.bell : E.sfx.tock) E.sfx[B.step === 3 ? 'bell' : 'tock'](Math.max(0.25, Math.min(1, 90 / d))); } } }
  if (mem.left && WALK.gone.has(side)) { const G = onBoard(B, gm); mem.y ||= topOf(B, G); m.push().rotY(B.a); TRACE[B.step](m, B.step === 3 ? G : mem.y, ...(B.step === 3 ? B.man : cellAt(...STEPS[B.step]))); m.pop(); }
};
// фигура — своей вещью: сгорит, а доска останется
export const buildMan = side => (m, gm, o = {}) => { if (!o.live || o.hot) { if (!WALK.gone.has(side)) man(m, gm, side); } return m; };
export const liveMan = side => (m, tk, E, gm) => man(m, gm, side);
export const manGone = side => () => WALK.gone.has(side);
// упоры — по телу: у слона впереди голова с хоботом, у епископа и шута в правой руке посох
const BODY = [[[0, -1.5, 11], [1.5, 12, 8.5]], [[0, 0, 10.5]], [[0, 0, 9.5], [5.5, 5, 4.5]], [[0, 0, 10.5], [5.5, 5, 4.5]]];
export const manFeet = side => { const B = BOARDS[side]; return BODY[B.step].map(([x, z, r]) => { const [u, v] = turn([x * FIGURE, z * FIGURE]); return [...B.w(B.man[0] + u, B.man[1] + v).map(q => +q.toFixed(1)), r]; }); };
// пол доски: ноги идут по ней, а не по земле под плитой
const tops = new WeakMap(); export const boardFloor = side => (X, Z, gm) => { const B = BOARDS[side], c = Math.cos(B.a), s = Math.sin(B.a), x = X * c - Z * s, z = X * s + Z * c, H = 4 * CELL + 1.2; if (Math.abs(x) > H || Math.abs(z) > H) return null; let y = tops.get(gm); if (!y) tops.set(gm, y = topOf(B, onBoard(B, gm))); return y(x, z); };
function man(m, gm, side) {
  const B = BOARDS[side], G = onBoard(B, gm), [x, z] = B.man, y = B.step === 3 ? G(x, z) : topOf(B, G)(x, z) + 0.1;
  m.push().rotY(B.a).move(x, y, z).rotY(Math.PI / 4).scale(FIGURE); [elephant, column, bishop, fool][B.step](m); m.pop();   // все стоят вполоборота: к дороге и к городку
}

// ── фигуры ── лицом по +z, ноги на нуле; левый для смотрящего рог — киноварь
const LEFT = -1;
const knots = K => u => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1], t = Math.max(0, Math.min(1, (u - a) / (b - a))); return x + (y - x) * t * t * (3 - 2 * t); };
const ell = (m, x, y, z, rx, ry, rz, ink, n = 12, k = 8) => m.loft(Array.from({ length: k + 1 }, (_, j) => { const v = -Math.PI / 2 + j / k * Math.PI, c = Math.max(Math.cos(v), 0.001), s = Math.sin(v); return Array.from({ length: n }, (_, i) => { const u = i / n * TAU; return [x + Math.sin(u) * rx * c, y + s * ry, z + Math.cos(u) * rz * c]; }); }), { hatch: 'ring', ...ink });
const stack = (m, K, ink, n = 18) => m.loft(K.map(([y, rx, rz, x = 0, z = 0]) => Array.from({ length: n }, (_, i) => { const u = i / n * TAU; return [x + Math.sin(u) * rx, y, z + Math.cos(u) * rz]; })), { hatch: 'ring', ...ink });
// рог: red — какая доля с конца красная
const horn = (m, pts, f, red = 1, n = 8) => { const P = spline(pts, 4), L = P.length - 1, k = Math.max(1, Math.round(P.length * (1 - red))), id = m.id(), from = red < 1 ? k / L : 0; if (red < 1) m.sweep(P.slice(0, k + 1), u => f(u * k / L), n, { hatch: 'ring', ...IVORY, id }); if (red > 0) m.sweep(P.slice(red < 1 ? k : 0), u => f(from + u * (1 - from)), n, { ...RED, id: m.id(), cap: 'b' }); };
export function elephant(m) {
  const I = IVORY;
  m.loft([[-7.0, 0.4, 0.4, 14], [-6.5, 3.4, 3.8, 13.8], [-5.0, 5.0, 5.8, 13.9], [-2.6, 5.7, 6.5, 14], [0.4, 5.8, 6.6, 14], [3, 5.3, 6.2, 14.6], [5.6, 4.0, 5.2, 15.6], [7, 3.0, 4.2, 16.4]].map(([z, rx, ry, cy]) => Array.from({ length: 16 }, (_, k) => { const u = -k / 16 * TAU; return [Math.sin(u) * rx, cy + Math.cos(u) * ry, z]; })), { hatch: 'ring', ...I, id: m.id() });
  for (const [x, z] of FEET) stack(m, [[0, 2.35, 2.35, x, z], [0.8, 2.3, 2.3, x, z], [2.2, 1.9, 1.95, x, z], [6, 2.05, 2.2, x * 0.98, z * 0.98], [9.6, 2.7, 3.0, x * 0.9, z * 0.95], [12, 2.4, 2.8, x * 0.7, z * 0.9]], { ...I, id: m.id() }, 10);
  for (const [x, z] of FEET) for (let k = -1; k <= 1; k++) { const a = k * 0.5; ell(m, x + Math.sin(a) * 2.2, 0.7, z + Math.cos(a) * 2.2, 0.5, 0.6, 0.3, { ...DARK, id: m.id() }, 5, 3); }
  ell(m, 0, 18.2, 8.6, 3.9, 4.7, 3.9, { ...I, id: m.id() }, 14, 9); for (const s of [-1, 1]) ell(m, s * 1.5, 21.4, 8.4, 1.9, 1.6, 2.2, { ...I, id: m.id() }, 8, 5);
  for (const s of [-1, 1]) {                                                             // уши — лоскутами
    const out = [[2.6, 21.2, 7.0], [5.2, 22.4, 5.6], [7.8, 21.2, 4.6], [8.4, 18.0, 4.4], [7.2, 14.8, 4.8], [5.2, 13.2, 5.6], [3.4, 14.6, 6.8]].map(([x, y, z]) => [s * x, y, z]), c = [s * 4.4, 18.2, 7.2], id = m.id(), A = T(0.82, { id }), D = T(0.5, { id });
    for (let k = 0; k < out.length - 1; k++) { const a = out[k], b = out[k + 1]; m.tri(...(s > 0 ? [c, b, a] : [c, a, b]), A); m.tri(...(s > 0 ? [c, a, b] : [c, b, a]), D); }
    ell(m, s * 2.9, 18.6, 11.4, 0.55, 0.6, 0.5, { ...NIGHT, id: m.id() }, 6, 4);
  }
  // хобот завит, как посох у епископа
  m.sweep(spline([[0, 18.6, 11.6], [0.2, 15.6, 13.6], [1.4, 12.8, 14.8], [3.8, 12.2, 15.6], [6.0, 14.6, 15.8], [7.0, 18.4, 15.2], [6.8, 22.2, 14.6], [5.2, 24.4, 14.4], [3.4, 23.8, 14.6], [3.6, 22.2, 14.8]], 4), knots([[0, 2.5], [0.15, 2.1], [0.4, 1.55], [0.7, 1.15], [1, 0.8]]), 9, { hatch: 'ring', ...I, id: m.id(), cap: 'b' });
  for (const s of [-1, 1]) horn(m, [[s * 1.9, 15.6, 11.6], [s * 3.1, 13.8, 14.6], [s * 4.6, 14.4, 17.4], [s * 5.4, 17.4, 19.0], [s * 5.2, 20.6, 19.2]], knots([[0, 1.15], [0.6, 0.85], [1, 0.3]]), s === LEFT ? 0.62 : 0);
  m.sweep(spline([[0, 15.4, -6.8], [0.4, 12, -8.2], [0.2, 8.4, -7.8], [0.6, 6.6, -8]], 3), u => 0.55 - 0.25 * u, 5, { ...I, id: m.id() }); return m;
}
export function column(m) {
  m.lathe([[6.3, 0], [6.5, 0.9], [6.0, 1.9], [5.75, 6], [5.6, 12], [5.6, 16], [5.25, 18.6], [4.3, 20.6], [2.6, 21.9], [0.01, 22.3]], 24, { ...IVORY, smooth: true });
  for (const [y, r] of [[2.7, 5.98], [3.6, 5.93], [15.2, 5.66]]) m.lathe([[r + 0.05, y], [r + 0.05, y + 0.34]], 24, { ...NIGHT, smooth: true });
  for (const s of [-1, 1]) horn(m, [[s * 1.6, 18.0, 2.4], [s * 3.2, 20.6, 4.6], [s * 4.7, 23.2, 5.6], [s * 5.4, 26.0, 5.2]], knots([[0, 2.1], [0.5, 1.6], [0.85, 1.05], [1, 0.45]]), s === LEFT ? 0.62 : 0, 10); return m;
}
// общее тело епископа и шута: риза, рукава, голова; у шута платье расколото на кость и ночь, а рот вверх
function robe(m, fool) {
  const I = IVORY, NT = T(0.05), SL = fool ? NT : I, B = [[0, 6.0, 5.2], [0.9, 6.1, 5.3], [3, 5.7, 5.0], [8, 5.2, 4.6], [12, 5.5, 4.6], [14.4, 5.2, 4.0], [15.8, 3.9, 3.1], [16.8, 2.2, 2.1]];
  stack(m, B, { ...I, id: m.id(), ...(fool ? { gores: k => (k < 10 ? NT : I) } : null) }, 20);
  const id = m.id(), z = (x, y) => { let i = 0; while (i < B.length - 3 && y > B[i + 1][0]) i++; const t = (y - B[i][0]) / (B[i + 1][0] - B[i][0]), rx = B[i][1] + (B[i + 1][1] - B[i][1]) * t, rz = B[i][2] + (B[i + 1][2] - B[i][2]) * t; return rz * Math.sqrt(Math.max(0, 1 - x * x / rx / rx)) + 0.12; };
  const line = (p, w = 0.2) => { for (let k = 0; k < p.length - 1; k++) { const [a, b] = [p[k], p[k + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, V = (q, s) => [q[0] + s * nx, q[1] + s * ny, z(q[0] + s * nx, q[1] + s * ny)]; m.quad(V(a, -1), V(b, -1), V(b, 1), V(a, 1), { ...NIGHT, id }); } };
  if (!fool) { for (const y of [11.2, 8.6, 6.0]) line([[3.8, y + 1.7], [1.9, y + 0.35], [0, y], [-1.9, y + 0.35], [-3.8, y + 1.7]]); for (let k = -3; k <= 3; k++) line([[k * 1.2, 3.4 - Math.abs(k) * 0.3], [k * 1.3, 0.4]], 0.16); }   // складки ризы — дугами
  // левая для смотрящего рука — у груди, правая — на посохе
  m.sweep(spline([[-4.4, 14.2, 0.6], [-5.6, 11.6, 2.4], [-4.2, 10.6, 4.6], [-2.2, 12.2, 5.2]], 4), knots([[0, 1.6], [0.5, 1.7], [1, 1.25]]), 9, { hatch: 'ring', ...SL, id: m.id(), cap: 'b' });
  m.sweep(spline([[4.4, 14.2, 0.6], [5.8, 11.8, 2.4], [5.7, 11.6, 4.2]], 4), knots([[0, 1.6], [0.6, 1.7], [1, 1.2]]), 9, { hatch: 'ring', ...I, id: m.id(), cap: 'b' });
  ell(m, -1.9, 13.0, 5.4, 0.95, 1.1, 0.8, { ...I, id: m.id() }, 8, 5); ell(m, 5.6, 12.2, 5.0, 1.05, 1.15, 0.95, { ...I, id: m.id() }, 8, 5);
  ell(m, 0, 19.0, 0.7, 2.75, 3.3, 2.7, { ...I, id: m.id() }, 16, 10);
  // лицо: круглые глаза у обоих; у епископа углы рта вниз
  const fz = (x, y) => 0.7 + 2.7 * Math.sqrt(Math.max(0.02, 1 - (x / 2.75) ** 2 - ((y - 19.0) / 3.3) ** 2)), V = (x, y, e) => [x, y, fz(x, y) + e];
  const disc = (cx, cy, r, ink, e) => { const n = 12, i2 = m.id(), p = q => [cx + Math.sin(q) * r, cy + Math.cos(q) * r]; for (let k = 0; k < n; k++) m.tri(V(cx, cy, e), V(...p((k + 1) / n * TAU), e), V(...p(k / n * TAU), e), { ...ink, id: i2 }); };
  for (const s of [-1, 1]) { disc(s * 1.12, 19.5, 0.86, NIGHT, 0.08); disc(s * 1.12, 19.5, 0.62, BONE, 0.16); disc(s * 1.05, 19.45, 0.27, NIGHT, 0.24); }
  { const i3 = m.id(), y0 = 17.9, y1 = 19.7, tip = V(0, y0, 0.95); tip[1] += 0.1; m.tri(V(-0.5, y0, 0.1), V(0.5, y0, 0.1), tip, { ...I, id: i3 }); m.tri(V(0.5, y0, 0.1), V(0, y1, 0.1), tip, { ...I, id: i3 }); m.tri(V(0, y1, 0.1), V(-0.5, y0, 0.1), tip, T(0.7, { id: i3 })); }
  const mouth = (Y, w, th, ink) => { const i4 = m.id(), n = 10; for (let k = 0; k < n; k++) { const a = -w + 2 * w * k / n, b = a + 2 * w / n; m.quad(V(a, Y(a) - th(a), 0.12), V(b, Y(b) - th(b), 0.12), V(b, Y(b) + th(b), 0.12), V(a, Y(a) + th(a), 0.12), { ...ink, id: i4 }); } };
  if (fool) { const Y = x => 16.75 + 0.252 * x * x; mouth(Y, 1.7, x => 0.42 * (1 - (x / 1.75) ** 2) + 0.05, NIGHT); mouth(Y, 1.45, x => 0.24 * (1 - (x / 1.55) ** 2), BONE); } else mouth(x => 17.15 - 0.34 * x * x, 0.95, () => 0.14, NIGHT);
}
const staff = (m, y0, y1) => { const id = m.id(); m.tube([[5.6, y0, y0 > 1 ? 5.4 : 5.2], [5.55, 12, 5.2], [5.5, y1, 5.0]], 0.42, 6, { ...IVORY, id }); return id; };
export function bishop(m) {
  const I = IVORY; robe(m, false);
  m.sweep(spline([[-2.75, 17.2, 1.2], [-2.9, 18.2, -0.4], [-1.8, 17.6, -2.2], [0, 17.3, -2.7], [1.8, 17.6, -2.2], [2.9, 18.2, -0.4], [2.75, 17.2, 1.2]], 4), 0.75, 7, { hatch: 'along', ...T(0.55), id: m.id(), cap: 'ab' });   // валик волос от уха до уха
  // митра старого покроя: рога по бокам, меж ними седло (до середины XII века носили так)
  const F = [[-2.95, 20.4], [-3.7, 22.4], [-4.7, 25.9], [-2.5, 24.3], [0, 23.0], [2.5, 24.3], [4.7, 25.9], [3.7, 22.4], [2.95, 20.4]], th = y => 2.7 - 2.2 * Math.max(0, Math.min(1, (y - 20.4) / 5.5)), zc = 0.5, id = m.id(), idL = m.id();
  for (const s of [1, -1]) { const q = ([x, y]) => [x, y, zc + s * th(y)], c = q([0, 20.4]); for (let k = 0; k < F.length - 1; k++) m.tri(...(s > 0 ? [c, q(F[k + 1]), q(F[k])] : [c, q(F[k]), q(F[k + 1])]), { ...I, id }); }
  for (let k = 0; k < F.length; k++) { const a = F[k], b = F[(k + 1) % F.length]; m.quad([a[0], a[1], zc - th(a[1])], [a[0], a[1], zc + th(a[1])], [b[0], b[1], zc + th(b[1])], [b[0], b[1], zc - th(b[1])], { ...I, id: idL }); }
  { const s = LEFT, r = m.id(), R = { ...RED, id: r }; for (const q of [1, -1]) { const P = [[s * 3.55, 21.9], [s * 4.72, 25.95], [s * 3.0, 24.7]].map(([x, y]) => [x, y, zc + q * (th(y) + 0.08)]); m.tri(P[0], P[2], P[1], R); m.tri(P[0], P[1], P[2], R); } const E = [[s * 3.62, 21.9, zc - th(21.9)], [s * 3.62, 21.9, zc + th(21.9)], [s * 4.78, 25.95, zc + th(25.95)], [s * 4.78, 25.95, zc - th(25.95)]]; m.quad(...E, R); m.quad(...E.slice().reverse(), R); }
  m.quad([-2.95, 20.45, zc + 2.78], [2.95, 20.45, zc + 2.78], [3.2, 21.3, zc + 2.5], [-3.2, 21.3, zc + 2.5], { ...DARK, id: m.id() }); m.quad([-0.35, 21.3, zc + 2.5], [0.35, 21.3, zc + 2.5], [0.35, 23.1, zc + 1.7], [-0.35, 23.1, zc + 1.7], { ...DARK, id: m.id() });
  for (const s of [-1, 1]) m.quad([s + 0.45, 20.6, -2.6], [s - 0.45, 20.6, -2.6], [s * 1.3 - 0.6, 13.4, -4.6], [s * 1.3 + 0.6, 13.4, -4.6], T(0.5, { id: m.id() }));   // две ленты по спине
  { const st = staff(m, 0.1, 21.6), P = []; for (let k = 1; k <= 26; k++) { const a = Math.PI - k / 26 * TAU * 1.35, r = 2.3 - 1.7 * k / 26; P.push([3.2 - Math.cos(a) * r, 21.6 + Math.sin(a) * r, 5.0]); } m.tube([[5.5, 21.4, 5.0], ...P], u => 0.55 - 0.1 * u, 6, { ...I, id: st, cap: true }); ell(m, 5.5, 20.6, 5.0, 0.8, 0.5, 0.8, { ...DARK, id: m.id() }, 8, 4); }
  m.push().move(-2.6, 12.0, 5.9).rotY(-0.15).rotZ(0.12); m.box(-1.5, -1.4, -0.4, 1.5, 2.2, 0.5, I); m.box(-0.12, -0.9, 0.5, 0.12, 1.7, 0.58, NIGHT); m.box(-0.9, 0.3, 0.5, 0.9, 0.54, 0.58, NIGHT); m.pop();   // книга
  return m;
}
const jingle = (m, x, y, z, r = 0.8) => { ell(m, x, y, z, r, r, r, { ...IVORY, id: m.id() }, 8, 6); m.box(x - 0.12, y - r - 0.03, z - r * 0.9, x + 0.12, y - r * 0.2, z + r * 0.98, { ...NIGHT, id: m.id() }); };
export function fool(m) {
  robe(m, true); const s = Math.sin, c = Math.cos;
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, b = (k + 1) / 14 * TAU, u = (k + 0.5) / 14 * TAU, q = (v, y, e) => [s(v) * (6.02 + e), y, c(v) * (5.22 + e)]; m.tri(q(a, 0.2, 0.16), q(b, 0.2, 0.16), q(u, 4.4, -0.05), { ...(s(u) > 0 ? IVORY : T(0.05)), id: m.id() }); }   // подол зубцами наоборот
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU, w = 0.33, id = m.id(), A = [s(a - w) * 2.6, 16.6, c(a - w) * 2.4], B = [s(a + w) * 2.6, 16.6, c(a + w) * 2.4], D = [s(a) * 5.9, 12.2 + 0.6 * Math.abs(s(a)), c(a) * 4.9 + 0.5]; m.tri(A, D, B, { ...(k % 2 ? DARK : IVORY), id }); m.tri(A, B, D, T(0.3, { id })); jingle(m, D[0], D[1] - 0.4, D[2], 0.5); }   // ворот с бубенцами
  m.sweep(Array.from({ length: 21 }, (_, k) => { const a = k / 20 * TAU; return [s(a) * 2.75, 19.2 + c(a) * 3.2, 1.7 - 0.3 * c(a)]; }), 0.62, 7, { hatch: 'ring', ...DARK, id: m.id() }); ell(m, 0, 19.6, -0.4, 3.15, 3.5, 2.8, { ...DARK, id: m.id() }, 14, 8);
  for (const q of [-1, 1]) { m.sweep(spline([[q * 1.2, 21.6, 0.2], [q * 3.0, 24.6, 0.0], [q * 5.6, 26.0, 0.2], [q * 7.6, 24.6, 0.6], [q * 8.0, 21.8, 0.9]], 4), knots([[0, 1.9], [0.3, 1.7], [0.6, 1.15], [1, 0.4]]), 9, { hatch: 'ring', ...(q === LEFT ? RED : T(0.05)), id: m.id() }); jingle(m, q * 8.05, 21.0, 0.95, 0.85); }   // два рога: левый — киноварь, правый — ночь
  staff(m, 5.2, 20.4); ell(m, 5.5, 21.4, 5.0, 0.95, 1.15, 0.95, { ...IVORY, id: m.id() }, 9, 6);   // на месте посоха погремушка: головка в таком же колпачке
  for (const q of [-1, 1]) { m.sweep(spline([[5.5 + q * 0.3, 22.2, 5.0], [5.5 + q * 1.1, 23.2, 5.0], [5.5 + q * 1.9, 22.8, 5.0]], 3), u => 0.5 - 0.3 * u, 6, { ...DARK, id: m.id(), cap: 'b' }); ell(m, 5.5 + q * 0.36, 21.55, 5.86, 0.16, 0.2, 0.12, { ...NIGHT, id: m.id() }, 5, 3); }
  return m;
}
