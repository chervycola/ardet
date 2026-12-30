// ═══════════════════════════════════════
// ПИСЬМО 2 · ДВА ГОЛУБЯ И ЯСТРЕБ (postmen.js; из VI–XVI веков — в кольцо портиков).
//   Что было: конец мая 1099 года, крестоносцы у Кесарии. Над лагерем хищная птица сбила голубя, под крылом — письмо эмира Акры эмиру Кесарии. По хронике голубь погиб; у Тассо
//   («Освобождённый Иерусалим», XVIII, 50–53) его отпускают, и он улетает прочь — домой ему теперь нельзя. Птица живёт. Правило восточной голубиной почты (Ибн Абд аз-Захир, XIII век):
//   записок пишут две одинаковые и посылают двух птиц, «птицу и её товарища». Поэтому второй летит дальше, не сбившись: он донесёт такую же, и письмо окажется дома.
//   Записка — «птичья бумага», в три пальца шириной, без полей; крепили под крыло. Летят только днём. Крови нет.
// Оси — почты (postgame.js): ноль — где ляжет, +z — откуда летят. Птицы носом к +z; рост — вполтора против настоящего: настоящих с дороги не видно.
// Чистый модуль: ни холста, ни страницы (test/letters_b.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TAU, cl, mix, smooth, roll } from './postkit.js';
const BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
const V = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ── ПТИЦА ──
// крыло: кости — плечо S, рука arm, кисть hand; перья — веером: у тела назад, к кончику всё больше наружу. Сложил (fold 1) — веер закрылся сам. a — подъём руки, b — кисти (вверх +)
//   sec — длина маховых у тела; al, be — рука вперёд и кисть назад: раскрыта, сложена; bow — перо гнётся назад; cut — откуда кончики врозь (у тела, у края)
const DOVE = { S: [0.7, 0.45, 1.15], arm: 2.9, hand: 5.7, sec: 2.95, al: [0.36, 1.15], be: [0.24, 1.44], bow: 0.18, pt: 1.05, cut: [0.97, 0.76], n1: 3, n2: 6 };
const HAWK = { S: [0.85, 0.5, 1.8], arm: 3.7, hand: 9.4, sec: 3.0, al: [0.5, 1.02], be: [0.46, 1.36], bow: 0.4, pt: 1.7, cut: [0.98, 0.86], n1: 3, n2: 7 };
function wing(m, s, W, { a = 0.1, b = a, fold = 0, tw = 0 }, look, far) {
  const al = mix(W.al[0], W.al[1], fold), be = mix(W.be[0], W.be[1], fold), w = [W.arm * Math.cos(al), W.arm * Math.sin(al)], h = [W.hand * Math.cos(be), -W.hand * Math.sin(be)], dt = Math.PI / 2 - be, dw = Math.min(0.26, dt * 0.4);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), span = W.arm + W.hand;
  // точка крыла: p — вдоль размаха, q — вперёд, o — над пером (+) или под ним, lag — далеко ли от кости: край пера отстаёт от взмаха
  const at = (p, q, o, lag) => { const p0 = Math.min(p, w[0]), d = p - p0; return [s * (W.S[0] + p0 * ca + d * cb - o * (d > 0 ? sb : sa)), W.S[1] + p0 * sa + d * sb + o * (d > 0 ? cb : ca) + tw * lag * p / span, W.S[2] + q]; };
  const ray = (p, q, L, dl, bow) => (f, o = 0) => { const A = dl - bow * f; return at(p + L * f * Math.sin(A), q - L * f * Math.cos(A), o, L * f); };
  const n1 = far ? 1 : W.n1, n2 = far ? 3 : W.n2, R1 = [], R2 = [];
  for (let i = 0; i <= n1; i++) { const u = i / n1; R1.push(ray(w[0] * u, w[1] * u, W.sec * (0.9 + 0.1 * u), dw * u - 0.05 * (1 - u), 0)); }
  for (let k = 0; k <= n2; k++) { const u = k / n2; R2.push(ray(w[0] + h[0] * 0.35 * u, w[1] + h[1] * 0.35 * u, mix(W.sec, W.hand * 0.66, u ** W.pt), mix(dw, dt + W.bow * 0.5, u), W.bow * u)); }
  // перо кисти: до cut — стык в стык с соседним, дальше сходится к своему кончику
  const tip = R2.slice(1).map((r, k) => (o = 0) => V(R2[k](1, o), r(1, o), 0.6)), cut = k => mix(W.cut[0], W.cut[1], k / (n2 - 1)), E = (k, j, f, o = 0) => { const c = cut(k); return f <= c ? R2[k + j](f, o) : V(R2[k + j](c, o), tip[k](o), (f - c) / (1 - c)); };
  const id = m.id(), ink = { ...look.wing, id }, F = far ? [0, 0.6] : [0, 0.4, 0.7];
  for (let i = 0; i < n1; i++) m.quad(R1[i](0), R1[i + 1](0), R1[i + 1](1), R1[i](1), ink);
  for (let k = 0; k < n2; k++) { const c = [...F, cut(k)]; for (let i = 0; i < c.length - 1; i++) m.quad(E(k, 0, c[i]), E(k, 1, c[i]), E(k, 1, c[i + 1]), E(k, 0, c[i + 1]), ink); m.tri(E(k, 0, cut(k)), E(k, 1, cut(k)), tip[k](), ink); }
  // полосы — тем же номером, что перо: без контура; с обеих сторон пера
  for (const [f0, f1, q] of far ? [] : look.bars) for (const o of [-0.07, 0.07]) { const c = { ...q, id };
    for (let i = 0; i < n1; i++) m.quad(R1[i](f0, o), R1[i + 1](f0, o), R1[i + 1](f1, o), R1[i](f1, o), c);
    for (let k = 0; k < n2; k++) m.quad(E(k, 0, f0, o), E(k, 1, f0, o), E(k, 1, f1, o), E(k, 0, f1, o), c); }
  // кроющие — вторым рядом, своим номером: одна черта поперёк крыла, от тела к кончику сходит на нет
  if (!far) { const c = { ...look.wing, id: m.id() }, g = k => look.cov * (1 - 0.8 * k / n2); for (const o of [-0.13, 0.13]) { for (let i = 0; i < n1; i++) m.quad(R1[i](0, o), R1[i + 1](0, o), R1[i + 1](look.cov, o), R1[i](look.cov, o), c); for (let k = 0; k < n2; k++) m.quad(R2[k](0, o), R2[k + 1](0, o), R2[k + 1](g(k + 1), o), R2[k](g(k), o), c); } }
}
// хвост веером: open — полуугол, up — поднят; полосы — долями длины
function tail(m, { z, L, w, n }, open, up, look, far) {
  const id = m.id(), N = far ? 2 : n, at = (k, f, o = 0) => { const u = k / N * 2 - 1, A = u * open, l = L * (1 - 0.09 * u * u) * f; return [w * u + Math.sin(A) * l, 0.05 - 0.14 * u * u * f + up * l * 0.6 + o, z - Math.cos(A) * l]; };
  for (let k = 0; k < N; k++) { m.quad(at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1), { ...look.wing, id }); if (!far) for (const [f0, f1, q] of look.tail) for (const o of [-0.06, 0.06]) m.quad(at(k, f0, o), at(k + 1, f0, o), at(k + 1, f1, o), at(k, f1, o), { ...q, id }); }
}
// тело: кольца [z, y, полуширина, вверх, вниз] от хвоста к шее; промежуточные — мягко
function trunk(m, L, ink, far) {
  const K = far ? 5 : 10, P = far ? L : L.flatMap((q, i) => { const b = L[i + 1]; if (!b) return [q]; const a = L[i - 1] || q, c = L[i + 2] || b; return [q, q.map((v, k) => (9 * (v + b[k]) - a[k] - c[k]) / 16)]; });
  m.loft(P.map(([z, y, w, u, d]) => Array.from({ length: K }, (_, k) => { const A = k / K * TAU, c = Math.cos(A); return [Math.sin(A) * w, y + c * (c > 0 ? u : d), z]; })), { ...ink, cap: 'ab' });
}
const ball = (m, x, y, z, a, b, c, o, n = 8) => m.push().move(x, y, z).scale(a, b, c).lathe([[0, -1], [0.72, -0.69], [1, 0], [0.72, 0.69], [0, 1]], n, { smooth: true, ...o }).pop();
const beak = (m, w, h, z, l, drop, o) => { const t = [0, -drop, z + l]; m.tri([-w, h, z], [w, h, z], t, o); m.tri([w, h, z], [0, -h, z], t, o); m.tri([0, -h, z], [-w, h, z], t, o); };
const DOVE_BODY = [[-3.0, 0.14, 0.34, 0.14, 0.12], [-2.0, 0.08, 0.72, 0.44, 0.5], [-0.8, 0, 1.12, 0.78, 1.0], [0.5, -0.06, 1.28, 0.92, 1.3], [1.6, 0.06, 1.1, 0.86, 1.2], [2.35, 0.34, 0.74, 0.62, 0.72], [2.9, 0.55, 0.55, 0.5, 0.48]];
const HAWK_BODY = [[-3.6, 0.1, 0.34, 0.18, 0.16], [-2.4, 0.06, 0.84, 0.54, 0.6], [-0.8, 0, 1.3, 0.94, 1.12], [0.8, 0, 1.56, 1.1, 1.3], [2.3, 0.12, 1.34, 1.0, 1.1], [3.2, 0.32, 0.94, 0.8, 0.74]];
const LOOKS = {
  dove: { wing: BONE, cov: 0.44, bars: [[0.58, 0.67, NIGHT], [0.88, 1, NIGHT]], tail: [[0.76, 0.93, NIGHT]] },
  hawk: { wing: BONE, cov: 0.26, bars: [[0.38, 0.45, NIGHT], [0.6, 0.67, NIGHT], [0.9, 1, NIGHT]], tail: [[0.2, 0.3, NIGHT], [0.44, 0.54, NIGHT], [0.66, 0.76, NIGHT], [0.88, 1, NIGHT]] },
};
// голубь: L, R — крылья { a, b, fold }, fan — хвост, nod — голова вниз, note — под крылом записка
export function dove(m, { L = {}, R = L, fan = 0.24, up = 0, nod = 0, far = false, note = 0 } = {}) {
  const q = LOOKS.dove, b = { ...BONE, id: m.id() };
  trunk(m, DOVE_BODY, b, far); wing(m, 1, DOVE, L, q, far); wing(m, -1, DOVE, R, q, far); tail(m, { z: -2.7, L: 3.3, w: 0.42, n: 5 }, fan, up, q, far);
  m.push().move(0, 0.78, 3.05).rotX(nod); const hd = far ? b : { ...BONE, id: m.id() }, K = { ...NIGHT, id: hd.id }; ball(m, 0, 0, 0, 0.6, 0.62, 0.74, hd, far ? 5 : 8);
  beak(m, 0.15, 0.13, 0.6, 0.9, 0.16, K); if (!far) for (const s of [-1, 1]) ball(m, s * 0.47, 0.12, 0.3, 0.13, 0.15, 0.15, K, 5);
  m.pop(); if (note) m.push().move(1.75, 0.18, 0.2).rotX(Math.PI / 2).rotZ(-0.2).lathe([[0.2, -0.8], [0.2, 0.8]], 5, { ...NIGHT, id: m.id(), cap: 'ud' }).pop();
}
// ястреб: крылья серпом, хвост в полосах, тёмная шапка; claw — лапы вперёд 0…1
export function hawk(m, { L = {}, R = L, fan = 0.14, up = 0, nod = 0, claw = 0, far = false } = {}) {
  const q = LOOKS.hawk, b = { ...BONE, id: m.id() };
  trunk(m, HAWK_BODY, b, far); wing(m, 1, HAWK, L, q, far); wing(m, -1, HAWK, R, q, far); tail(m, { z: -3.3, L: 5.6, w: 0.44, n: 4 }, fan, up, q, far);
  m.push().move(0, 0.55, 3.6).rotX(nod); const hd = far ? b : { ...BONE, id: m.id() }, K = { ...NIGHT, id: hd.id }; ball(m, 0, 0, 0, 0.8, 0.78, 0.94, hd, far ? 5 : 8); if (!far) m.push().move(0, 0.12, -0.05).scale(0.86, 0.74, 1.0).lathe([[1, 0], [0.72, 0.69], [0, 1]], 8, { smooth: true, ...K }).pop();
  beak(m, 0.2, 0.2, 0.78, 0.55, 0.4, K); m.pop();
  if (claw > 0.02 && !far) for (const s of [-1, 1]) { const o = { ...BONE, id: m.id() }, k = V([s * 0.6, -0.9, -0.6], [s * 0.75, -1.7, 1.2], claw), f = V([s * 0.6, -1.0, -1.7], [s * 0.8, -2.5, 2.6], claw); m.tube([[s * 0.6, -0.5, -0.2], k, f], 0.2, 4, o); for (const g of [-1, 0, 1]) m.tube([f, [f[0] + g * 0.3, f[1] - 0.15, f[2] + 0.45], [f[0] + g * 0.36, f[1] - 0.6, f[2] + 0.55]], u => mix(0.14, 0.03, u), 3, o); }
}

// ── ПЕРО И ЗАПИСКА ──
// перо: ось — к +z, выгиб вверх; очин светлый, конец тёмный: на чёрном небе видно одно, на светлой земле — другое. w — полуширина, L — длина, dark — откуда темнеет (доля)
export function feather(m, { L = 2.3, w = 0.3, bend = 0.22, dark = 0.62 } = {}) {
  const N = 5, id = m.id(), P = i => { const u = i / N, x = u * 2 - 1; return [L * (u - 0.5), bend * L * (1 - x * x) * 0.5, w * [0.16, 0.8, 1, 0.98, 0.78, 0.1][i]]; };
  for (let i = 0; i < N; i++) { const [z0, y0, a] = P(i), [z1, y1, b] = P(i + 1), o = { ...(i / N >= dark - 0.02 ? NIGHT : BONE), id }; m.quad([-a, y0, z0], [a, y0, z0], [b * 0.9, y1, z1], [-b * 0.9, y1, z1], o); }
  m.tube([[0, P(0)[1] + 0.02, -L * 0.62], [0, bend * L * 0.52, 0], [0, P(4)[1] + 0.02, L * 0.3]], 0.035, 3, { ...NIGHT, id });
}
// пух: загнутая чешуйка — уголком вверх
export function down(m, r = 0.45) { const id = m.id(), o = { ...BONE, id }, P = [[-1, 0.5, 0.1], [-0.45, 0.06, 0.52], [0.25, 0, 0.6], [0.85, 0.34, 0.4], [1.12, 0.78, 0.08]]; for (let i = 0; i < 4; i++) { const [z0, y0, a] = P[i], [z1, y1, b] = P[i + 1]; m.quad([-a * r, y0 * r, z0 * r], [a * r, y0 * r, z0 * r], [b * r, y1 * r, z1 * r], [-b * r, y1 * r, z1 * r], o); } }
// полоска: кривизна вдоль неё — k(s), s от −1 до 1; отсюда линия (вдоль, вверх), от середины в обе стороны. N отрезков. Концы — трубочкой
export const NOTE = { L: 3.9, W: 0.92, N: 26 };
export function curlLine(k, tilt = 0) {
  const { L, N } = NOTE, h = L / N, P = new Array(N + 1), M = N / 2; let a = tilt, x = 0, y = 0; P[M] = [0, 0, a];
  for (let i = M; i < N; i++) { const s = (i + 0.5) / N * 2 - 1; a += k(s) * h / 2; x += Math.cos(a) * h; y += Math.sin(a) * h; a += k(s) * h / 2; P[i + 1] = [x, y, a]; }
  a = tilt; x = 0; y = 0; for (let i = M; i > 0; i--) { const s = (i - 0.5) / N * 2 - 1; a -= k(s) * h / 2; x -= Math.cos(a) * h; y -= Math.sin(a) * h; a -= k(s) * h / 2; P[i - 1] = [x, y, a]; }
  return P;
}
// лист: у точки i — место линии, поперечник W, повёрнутый вокруг линии на twist(s). put — (x, y, z) полоски → место. Исписанная сторона — кость, изнанка темнее: завиток виден завитком; в небе (air) — светлы обе
export function strip(m, k, put, { tilt = 0, twist = () => 0, text = true, air = 0 } = {}) {
  const { W, N } = NOTE, P = curlLine(k, tilt), id = m.id(), face = { ...BONE, id }, back = { tone: mix(0.5, 0.95, air), code: 0, emis: mix(0.04, 0.55, air), id }, ink = { ...NIGHT, id };
  const at = (i, w, o) => { const f = Math.floor(Math.min(i, N - 1e-6)), g = i - f, [x0, y0, a0] = P[f], [x1, y1, a1] = P[f + 1], a = mix(a0, a1, g), c = twist(i / N * 2 - 1), cc = Math.cos(c), sc = Math.sin(c), nx = -Math.sin(a), ny = Math.cos(a); return put(mix(x0, x1, g) + nx * (w * sc + o * cc), mix(y0, y1, g) + ny * (w * sc + o * cc), w * cc - o * sc); };
  for (let i = 0; i < N; i++) { m.quad(at(i, W / 2, 0.012), at(i + 1, W / 2, 0.012), at(i + 1, -W / 2, 0.012), at(i, -W / 2, 0.012), face); m.quad(at(i, -W / 2, -0.012), at(i + 1, -W / 2, -0.012), at(i + 1, W / 2, -0.012), at(i, W / 2, -0.012), back); }
  // строки — вдоль, без полей, от края до края: слова разной длины, над строкой — выносные
  if (text) for (let r = 0; r < 4; r++) { const w = (r - 1.5) * 0.225 + 0.02; for (let u = 0.3 + roll(r, 1), j = 0; u < N - 0.6; j++) { const e = Math.min(N - 0.2, u + 1.4 + 3.4 * roll(r * 9 + j, 2)); for (let a = u; a < e - 0.01;) { const c = Math.min(e, Math.floor(a + 1.001)); m.quad(at(a, w + 0.036, 0.03), at(c, w + 0.036, 0.03), at(c, w - 0.036, 0.03), at(a, w - 0.036, 0.03), ink); a = c; } const t = mix(u, e, 0.2 + 0.6 * roll(r * 9 + j, 3)); m.quad(at(t, w - 0.03, 0.03), at(t + 0.42, w - 0.03, 0.03), at(t + 0.42, w - 0.14, 0.03), at(t, w - 0.14, 0.03), ink); u = e + 0.75; } }
}

// как гнётся: трубочкой (снаружи шире, внутри туже) — и как лежит: один конец трубочкой, другой крючком, середина почти ровная
export const rolled = s => mix(2.5, 6.6, (s + 1) / 2), rest = s => (s < 0 ? 4.9 * smooth((-s - 0.2) / 0.6) : 3.7 * smooth((s - 0.4) / 0.5)) + 0.14 * Math.sin(s * 5 + 1);
// ── ХОД ──
// секунды: ястреб складывается, удар, легло
export const FALL = 1.35, HIT = 3.3, LANDS = 8.2;
const SPEED = 172, FAR = 170, clamp3 = (v, a, b) => (v > a ? a + b * (1 - Math.exp(-(v - a) / b)) : v), over = v => Math.max(0, v);
// по точкам [секунда, x, y, z] — плавно: в каждой скорость соседних отрезков; за краем — прямо, с последней. Вернёт [место, скорость]
export function track(P, t) {
  const n = P.length, vel = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(n - 1, j + 1)], h = b[0] - a[0]; return [(b[1] - a[1]) / h, (b[2] - a[2]) / h, (b[3] - a[3]) / h]; };
  for (const [j, out] of [[0, t <= P[0][0]], [n - 1, t >= P[n - 1][0]]]) if (out) { const v = vel(j), d = t - P[j][0]; return [[0, 1, 2].map(c => P[j][c + 1] + v[c] * d), v]; }
  let i = 0; while (t > P[i + 1][0]) i++; const A = P[i], B = P[i + 1], h = B[0] - A[0], u = (t - A[0]) / h, va = vel(i), vb = vel(i + 1), u2 = u * u, u3 = u2 * u;
  return [[0, 1, 2].map(c => A[c + 1] * (2 * u3 - 3 * u2 + 1) + va[c] * h * (u3 - 2 * u2 + u) + B[c + 1] * (3 * u2 - 2 * u3) + vb[c] * h * (u3 - u2)), [0, 1, 2].map(c => ((A[c + 1] - B[c + 1]) * 6 * (u2 - u)) / h + va[c] * (3 * u2 - 4 * u + 1) + vb[c] * (3 * u2 - 2 * u))];
}
// где настигнет: метрах в трёх над головой странника и впереди него — там, куда он смотрит и куда успеет дойти. До удара встреча держится за его ход, с удара место не меняется. Ушёл далеко — дальше не тянутся
export function meet(Q) {
  const M = Q.mem; if (M.hit && Q.t >= HIT) return M.hit;
  const dt = Q.t - (M.t ?? Q.t), pace = (a, b, was) => { const v = (a - b) / dt; return mix(was ?? 0, Math.abs(v) < 130 ? v : 0, was === undefined ? 1 : 1 - Math.exp(-dt / 0.45)); }; if (dt > 0) { M.vx = pace(Q.ex, M.ex, M.vx); M.vz = pace(Q.ez, M.ez, M.vz); } if (dt > 0 || M.t === undefined) { M.t = Q.t; M.ex = Q.ex; M.ez = Q.ez; }
  if (M.face === undefined || Q.t < 1.1) M.face = mix(-80, 84, smooth((Q.fz + 0.4) / 0.8)); if (!M.side) M.side = Q.ex > 3 ? -1 : 1;
  const left = over(HIT - Q.t), ex = Q.ex + (M.vx || 0) * left, ez = Q.ez + (M.vz || 0) * left, x = Math.sign(ex) * clamp3(Math.abs(ex), 45, 30) + M.side * 6, z = Math.max(-40, clamp3(ez, 230, 60) + M.face); return (M.hit = [x, Math.max(Q.ey + 43, Q.ground(x, z) + 46), z]);
}
const add = (H, p) => [H[0] + p[0], H[1] + p[1], H[2] + p[2]];
// первый: до удара — в паре, потом кувыркается, у земли расправляется и уходит вбок и назад, не к городку
export function first(Q, H, s) {
  const r = Q.t - HIT; if (r < 0) { const k = smooth(-r / 0.7); return [add(H, [k * 4 * Math.sin(r * 1.25), -r * 7 + k * 1.5 * Math.sin(r * 2.1), -r * SPEED]), [0, -7, -SPEED]]; }
  const lx = H[0] + s * 33, lz = H[2] - 22, low = Q.ground(lx, lz) + 8.5 - H[1], [p, v] = track([[0, 0, 0, 0], [0.2, s * 2, -1.5, -19], [0.7, s * 8, -11, -32], [1.4, s * 17, mix(-11, low, 0.58), -36], [2.1, s * 26, low + 2.5, -30], [2.55, s * 34, low, -20], [3.1, s * 52, low + 5, -3], [4, s * 100, low + 21, 38], [5, s * 196, low + 46, 108], [6.2, s * 336, low + 76, 214]], r);
  const q = add(H, p); q[1] = Math.max(q[1], Q.ground(q[0], q[2]) + 6); return [q, v];
}
// второй: чуть впереди и сбоку — и ни на миг не сбился; к городку забирает выше крыш
export const second = (Q, H, s) => { const r = Q.t - HIT, up = r < 0 ? 0 : r - 0.8 * (1 - Math.exp(-r / 0.8)); return [add(H, [-s * (14 + 2.5 * Math.sin(r * 0.9 + 1)), 5 + 1.6 * Math.sin(r * 1.7) + 7 * Math.sqrt(r * r + 0.3) * (1 - smooth(r + 0.5)) + 20 * up, -r * SPEED - 13]), [0, r < 0 ? -7 : 12, -SPEED]]; };
// ястреб: ходит высоко позади, складывается, бьёт сверху-сзади, проскакивает над странником, взмывает, круг — и туда, откуда пришёл
export const hunter = (Q, H, s) => { const [p, v] = track([[-3.7, 120, 214, 800], [-2.8, 66, 222, 700], [-2.05, 34, 196, 552], [-1.25, 15, 132, 348], [-0.6, 5, 62, 170], [-0.2, 1, 19, 54], [0, 0, 2.6, 2.5], [0.2, s * 3, -9, -40], [0.55, s * 7, -11, -96], [1.05, s * 2, 8, -152], [1.7, -s * 34, 46, -194], [2.5, -s * 104, 84, -174], [3.4, -s * 150, 108, -62], [4.6, -s * 138, 130, 130], [6.2, -s * 96, 156, 390]], Q.t - HIT); return [add(H, p), v]; };
// ── ПОЗЫ ──
// взмах: φ — доля круга; кисть отстаёт от руки, вверх крыло идёт полусложенным. A — размах, up — выше ли середина
const beat = (ph, A, up = 0.12, F = 0.4) => { const f = ph * TAU, c = Math.cos(f), sn = Math.sin(f); return { a: up + A * c, b: up + A * 1.1 * Math.cos(f - 0.65), fold: F * over(-sn), tw: 0.9 * sn }; };
const posed = (A, B, k) => ({ a: mix(A.a, B.a, k), b: mix(A.b, B.b, k), fold: mix(A.fold || 0, B.fold || 0, k), tw: mix(A.tw || 0, B.tw || 0, k) });
// чем дальше, тем мельче, чем на самом деле: начинают точкой и точкой же кончают
const size = d => 1 - 0.62 * smooth((d - 330) / 420);
const eyeTo = (Q, p) => Math.hypot(p[0] - Q.ex, p[1] - Q.ey, p[2] - Q.ez);
const GONE = 1500, FLOCK = [], flying = (Q, H, s) => { FLOCK.length = 0; for (const f of [first, second, hunter]) { const p = f(Q, H, s)[0]; if (eyeTo(Q, p) < GONE) FLOCK.push(p); } return FLOCK; };                                 // кто ещё виден; дальше GONE птица — меньше трёх точек
function place(m, Q, p, yaw, pitch, roll, draw) { const d = eyeTo(Q, p); if (d > GONE) return; m.push().move(p[0], p[1], p[2]).rotY(yaw).rotX(-pitch).rotZ(roll); const k = size(d); if (k < 0.999) m.scale(k); draw(d > FAR); m.pop(); }
const flap = Q => (Q.calm ? 4.6 : 6.4);                                                   // взмахов в секунду
// крен — по боковому ходу: сколько тянет вбок, столько и лёг
function lean(path, Q, H, s, v) { const e = 0.06, a = path({ ...Q, t: Q.t - e }, H, s)[1], b = path({ ...Q, t: Q.t + e }, H, s)[1], l = Math.hypot(v[0], v[2]) || 1, side = ((b[0] - a[0]) * v[2] - (b[2] - a[2]) * v[0]) / l / (2 * e), lift = 140 + (b[1] - a[1]) / (2 * e); return -Math.atan2(side, Math.max(60, lift)) * 0.85; }

function drawDoves(m, Q, H, s) {
  const r = Q.t - HIT, w = flap(Q);
  { const [p, v] = second(Q, H, s); place(m, Q, p, Math.atan2(v[0], v[2]), 0.05, 0.1 * Math.sin(Q.t * 1.9), far => dove(m, { L: beat(Q.t * w + 0.37, 0.92), far, note: far ? 0 : 1, fan: 0.2 })); }
  const [p, v] = first(Q, H, s), yaw = Math.atan2(v[0], v[2]);
  if (r < 0) { place(m, Q, p, yaw, 0.04, 0.1 * Math.sin(Q.t * 2.3 + 1), far => dove(m, { L: beat(Q.t * w, 0.92), far, note: far ? 0 : 1, fan: 0.2 })); return; }
  // кувырком: два оборота через голову и один через крыло — и всё медленнее; у земли раскрыл хвост, поймал воздух, пошёл. «Меньше движения» — только качнуло
  const u = cl(r / 2.25), slow = 1 - (1 - u) ** 1.6, up = smooth((r - 1.75) / 0.55), away = smooth((r - 2.7) / 0.9), f = Q.t * 9, rock = (1 - up) * Math.min(1, r * 4);
  const X = Q.calm ? 0.7 * rock * Math.sin(r * 3) : -TAU * 2 * slow, Z = Q.calm ? 0.6 * rock * Math.sin(r * 2.2 + 1) : s * TAU * slow, head = Math.PI - s * 2.3 * smooth((r - 0.4) / 2.3), lift = up * mix(0.62, 0.12, away);
  const limp = { L: { a: 0.75 + 0.35 * Math.sin(f), b: 1.25 + 0.3 * Math.sin(f - 0.8), fold: 0.16, tw: 0 }, R: { a: -0.25 + 0.3 * Math.sin(f * 0.8 + 2), b: 0.5 + 0.4 * Math.sin(f * 0.8 + 1.2), fold: 0.5, tw: 0 } }, fly = beat(Q.t * w * 1.3, mix(1.12, 0.92, away), mix(0.3, 0.12, away)), L = posed(limp.L, fly, up), R = posed(limp.R, fly, up);
  place(m, Q, p, head, X + lift, Z, far => dove(m, { L, R, far, fan: mix(0.55, mix(0.95, 0.24, away), up), up: -0.35 * up * (1 - away), nod: 0.3 * (1 - up) }));
}
function drawHawk(m, Q, H, s) {
  const r = Q.t - HIT, [p, v] = hunter(Q, H, s), fold = smooth((r + 2.15) / 0.5) * (1 - smooth((r + 0.24) / 0.14)) * 0.95 + 0.4 * smooth((r - 0.05) / 0.15) * (1 - smooth((r - 0.4) / 0.35)), claw = smooth((r + 0.3) / 0.16) * (1 - smooth((r - 0.2) / 0.35));
  // машет, когда набирает высоту; прочее — скользит
  const row = smooth((r - 0.75) / 0.4) * (1 - smooth((r - 2.3) / 0.5)) + smooth((r - 3.6) / 0.6) * smooth(Math.sin(r * 1.7) * 2 + 0.6), g = { a: 0.14, b: -0.02, fold: 0, tw: 0 }, b = beat(Q.t * (Q.calm ? 2.2 : 3.1), 0.62, 0.1, 0.3), w = posed(g, b, row), brake = smooth((r + 0.2) / 0.14) * (1 - smooth((r - 0.15) / 0.25));
  const W = { a: mix(w.a, -0.16, fold) + 0.75 * brake, b: mix(w.b, -0.3, fold) + 0.6 * brake, fold: Math.max(fold, w.fold), tw: w.tw }, sp = Math.hypot(v[0], v[2]);
  place(m, Q, p, Math.atan2(v[0], v[2]), Math.atan2(v[1], sp) * 0.9 + 0.5 * brake, lean(hunter, Q, H, s, v) * (1 - brake), far => hawk(m, { L: W, far, fan: mix(0.16, 0.04, fold) + 0.5 * brake + 0.12 * row, claw, nod: 0.2 * fold }));
}

// ── ПУХ, ПЕРЬЯ, ПОЛОСКА ──
const FEATHERS = 8, DOWN = 18, DROP = LANDS - HIT, QUILL = [2.7, 0, -0.9];
// мимо глаза, а не сквозь него
const shy = (Q, p) => { const d = [p[0] - Q.ex, p[1] - Q.ey, p[2] - Q.ez], l = Math.hypot(...d), k = over(8 - l) / Math.max(l, 0.5); return k > 0 ? [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k] : p; };
// где летящая мелочь в секунду r после удара: рвануло в стороны, встало в воздухе — и сносит к месту, качая; у самой земли медлит. at — куда ляжет, T — сколько летит, seed — своё
function drift(Q, H, r, at, T, seed, { burst = 7, sway = 3, w = 3.4 } = {}) {
  const e = cl(r / T), n = e * (1.1 + e * (0.6 - 0.7 * e)), a = roll(seed, 1) * TAU, q = 1 - Math.exp(-6 * r), B = [Math.cos(a) * burst * (0.5 + 0.6 * roll(seed, 2)), burst * (0.65 * roll(seed, 3) - 0.15), -12 - 10 * roll(seed, 4)], k = Q.calm ? 0.6 : 1, amp = sway * k * Math.min(1, r / 0.8) * smooth((1 - e) * 5), f = r * w * k + roll(seed, 5) * TAU;
  const g = Q.ground(at[0], at[2]), x0 = H[0] + B[0] * q, y0 = H[1] + B[1] * q, z0 = H[2] + B[2] * q, wa = roll(seed, 6) * 1.2 - 0.6;
  return { e, f, amp, p: [mix(x0, at[0], n) + amp * Math.cos(wa) * Math.sin(f), mix(y0, g, n) + 0.32 * amp * (1 + Math.cos(2 * f)), mix(z0, at[2], n) + amp * Math.sin(wa) * Math.sin(f)] };
}
const placeOf = (i, R0, R1) => { const a = i * 2.399 + 0.5, r = mix(R0, R1, roll(i, 9)); return [Math.sin(a) * r, 0, Math.cos(a) * r * 0.8]; }, along = (i, H) => { const u = roll(i, 45) ** 2, k = mix(0.02, 0.5, u); return [H[0] * k + (roll(i, 46) - 0.5) * 16 * (0.4 + u), 0, H[2] * k + (roll(i, 47) - 0.5) * 12]; };
function drawFluff(m, Q, H) {
  const r = Q.t - HIT; if (r < 0.03) return; const br = gust(Q);
  for (let i = 0; i < FEATHERS; i++) { const quill = i === 0, T = quill ? 5.4 : 4.1 + 3.6 * roll(i, 21), at = quill ? QUILL : placeOf(i, 2.8, 8.5), q = drift(Q, H, r, at, T, i + 1), lie = smooth((q.e - 0.93) / 0.07), p = lie >= 1 ? q.p : shy(Q, q.p), t = 0.95 * (1 - lie);
    // самое длинное падает очином вниз, волчком, — и остаётся стоять в земле, у записки: как перо у письма
    if (quill) { m.push().move(p[0], p[1] + 1.72, p[2]).rotY((1 - lie) * r * 5 + 0.7).rotX(-1.02 - 0.12 * lie + br * 0.1 * Math.sin(Q.tk * 0.21)); feather(m, { L: 3.5, w: 0.42, dark: 0.38, bend: 0.16 }); m.pop(); continue; }
    m.push().move(p[0], p[1] + 0.24 + 0.4 * (1 - lie), p[2]).rotY(roll(i, 31) * TAU + (1 - lie) * r * (0.7 + roll(i, 32)) * (roll(i, 33) < 0.5 ? -1 : 1)).rotZ(t * Math.cos(q.f) * Math.min(1, q.amp / 2) + lie * 0.16 * (roll(i, 34) - 0.5)).rotX(t * 0.35 * Math.sin(q.f * 0.7) + lie * br * 0.12 * Math.sin(Q.tk * 0.3 + i));
    feather(m, { L: 2.1 + 0.8 * roll(i, 35), w: 0.3 + 0.08 * roll(i, 36), dark: [0.4, 0.6, 0.2][i % 3] }); m.pop(); }
  for (let i = 0; i < DOWN; i++) { const T = 5.4 + 4 * roll(i, 41), q = drift(Q, H, r, along(i, H), T, i + 60, { burst: 10, sway: 2.2, w: 2.4 }), p = q.e >= 1 ? q.p : shy(Q, q.p); m.push().move(p[0], p[1] + 0.12, p[2]).rotY(q.f).rotX((1 - smooth((q.e - 0.9) / 0.1)) * Math.sin(q.f)); down(m, 0.3 + 0.26 * roll(i, 42)); m.pop(); }
}
// порыв над лежащей полоской: раз в шесть секунд, на полторы; между порывами она не шевелится
const gust = Q => { const c = ((Q.tk / 60) % 6.2) / 1.7; return c < 1 ? Math.sin(c * Math.PI) ** 2 * cl(0.35 + Q.wind) : 0; };
export function slipAt(Q, H, s) { const q = drift(Q, H, over(Q.t - HIT), [0, 0, 0], DROP, 50, { burst: 3, sway: 3.6, w: 2.9 }); return q; }
function drawSlip(m, Q, H, s) {
  const r = Q.t - HIT; if (r < 0) return;
  const q = slipAt(Q, H, s), lie = smooth((q.e - 0.9) / 0.1), p = lie >= 1 ? [0, 0, 0] : shy(Q, q.p), air = 1 - lie, br = gust(Q) * lie, t = Q.tk / 60;
  // раскручивается с наружного конца; в воздухе по ней бежит волна; легла — концы опять взяли своё
  const front = mix(-1.5, 0.62, smooth((r - 0.35) / 2.1)), k = z => { const g = smooth((front - z) / 0.5 + 0.5), open = air * 1.25 * Math.sin(z * 3.4 - r * (Q.calm ? 3 : 5.4)) + mix(0.45, 1, lie) * rest(z) * (1 + br * 0.42 * Math.sin(t * 9 + z * 2)); return mix(rolled(z), open, g); };
  const yaw = mix(s * (r * 1.15 + 0.4), 0.42, smooth((q.e - 0.62) / 0.36)), tilt = air * 0.62 * Math.cos(q.f), rollX = air * (0.5 * Math.sin(q.f * 0.8 + 1)), c = Math.cos(yaw), sn = Math.sin(yaw), cx = Math.cos(rollX), sx = Math.sin(rollX);
  // точка полоски → место: ничто не ниже земли, лёгшая — по земле
  const put = (x, y, z) => { const y1 = y * cx - z * sx, z1 = y * sx + z * cx, X = p[0] + x * c + z1 * sn, Z = p[2] - x * sn + z1 * c, g = Q.ground(X, Z); return [X, Math.max(mix(p[1], g, lie) + y1 + 0.04, g + 0.03), Z]; };
  // тень под самой бумагой: на светлой земле лист держит она; ночью её не видно
  if (lie > 0.4) { const P = curlLine(k), sh = { tone: 0, code: C.GROUND, emis: 0.003, id: m.id() }, w = (NOTE.W / 2 + 0.2) * lie, G = (x, z) => { const X = p[0] + x * c + z * sn, Z = p[2] - x * sn + z * c; return [X, Q.ground(X, Z) + 0.02, Z]; }, x0 = Math.min(...P.map(q => q[0])) - 0.16 * lie, x1 = Math.max(...P.map(q => q[0])) + 0.16 * lie; for (let i = 0; i < 4; i++) { const a = mix(x0, x1, i / 4), b = mix(x0, x1, (i + 1) / 4); m.quad(G(a, w), G(b, w), G(b, -w), G(a, -w), sh); } }
  strip(m, k, put, { tilt, twist: z => air * 0.75 * Math.sin(z * 1.6 + r * 2.1), text: eyeTo(Q, p) < 90, air });
}

// ── ПОЧТА ──
let SEE = [[0, 0, 5]];                                                                     // кто ещё в небе: пока он в кадре, письмо со сцены не уходит (postgame.js seenAt)
const aloft = Q => flying(Q, meet(Q), Q.mem.side);
export const K = {
  put: { FROM: 34, BEST: 46, TO: 72 }, lands: LANDS, hours: ['день', 'сумерки', 'рассвет'], body: [[0, 0, 5]], get see() { return SEE; },
  air: { from: 420, h: 48, up: 0.06, w: 16 }, take: () => [0, 0.6, 0], size: 9,
  sift: Q => cl(Q.t / 0.7),
  still: Q => Q.t > LANDS + 4 && gust(Q) < 0.004 && !aloft(Q).length,
  build(m, Q) {
    const H = meet(Q), s = Q.mem.side, up = flying(Q, H, s); SEE = [[0, 0, 5], ...up.map(p => [p[0], p[2], 8])]; if (up.length) { drawDoves(m, Q, H, s); drawHawk(m, Q, H, s); }
    drawFluff(m, Q, H); drawSlip(m, Q, H, s);
  },
  cues: [[FALL, 'hawk'], [HIT, 'strike'], [LANDS - 0.06, 'slip']], onRead: 'slip',
  // пара летит на слух, пока недалеко; после удара слышно, как выправляется первый — чаще и громче
  loops: [{ name: 'wings', every: Q => { const r = Q.t - HIT; if (r > 0.9 && r < 1.9) return 0; return eyeTo(Q, heard(Q)) < 300 ? 1 / (flap(Q) * (r > 1 ? 1.3 : 1)) : 0; }, more: Q => ({ v: cl(1 - eyeTo(Q, heard(Q)) / 300) }) }],
  // крик слышно с той стороны, где ястреб, но не дальше, чем ухо берёт
  voice(Q) { const H = meet(Q), s = Q.mem.side, near = t => Math.abs(Q.t - t) < 0.05, h = hunter(Q, H, s)[0], E = [Q.ex, Q.ey, Q.ez]; return near(FALL) ? V(E, h, Math.min(1, 150 / eyeTo(Q, h))) : near(HIT) ? H : near(LANDS) || Q.read >= 0 ? [0, 1, 0] : heard(Q); },
};
// чьи крылья слышно: кто ближе
function heard(Q) { const H = meet(Q), s = Q.mem.side, a = first(Q, H, s)[0], b = second(Q, H, s)[0]; return Q.t < HIT && eyeTo(Q, b) < eyeTo(Q, a) || Q.t >= HIT && Q.t < HIT + 0.9 ? b : a; }
