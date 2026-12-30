// ═══════════════════════════════════════
// ПИСЬМО 1 · КРОКОДИЛ, НАБИТЫЙ ПАПИРУСОМ — из эллинизма в кольцо трёх огней.
//   Было так. Тебтунис, 16 января 1900 года: вместо саркофагов пошёл ряд крокодильих мумий, рабочий с досады разломал одну — и она оказалась завёрнута в исписанные листы. Вскрыли больше тысячи,
//   бумаги нашлись в тридцати одной. В крокодиле № 17 лежало письмо 112 года до н. э. о приезде римского гостя: покои, подарки — «и кусочек для крокодилов» (P. Tebt. I 33). То есть крокодила набили приказом
//   покормить крокодила. Мир этого не говорит: видны разломанный бок, лист, что из него свесился, и полоска в зубах.
//   Издали — живой: низкий, длинный, пасть приоткрыта; чешуя, гребень, полосы на хвосте, вроде бы и лапа. Вблизи всё это — бинты крест-накрест, узлы, детёныши, прибинтованные к спине, крашеные ленты, лист.
//   За спиной странника он будто приполз: от самых пяток — борозда от хвоста и следы четырёх лап, дугой в сторону, кругом и под хвост. У мумии лап не видно.
//   Птица — Геродот, II, 68: одна она ходит крокодилу в пасть и выклёвывает пиявок, а он её не трогает. Прилетает из-за плеча, тянет из зубов полоску; подойдёшь ближе четырнадцати — улетит, живая.
//   Мера своя: z — вдоль тела, нос вперёд, y — вверх; CROC.YAW ставит его поперёк пути, головой к страннику.
// Чистый модуль: форма и числа, ни холста, ни страницы (test/letters_a.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { T, TAU, cl, mix, smooth, ease, roll } from './postkit.js';
import { handLines } from './ink.js';
import { LUNATE } from './epochkit.js';

const NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// тёмное вещество (тон ниже 0,28 печатается ночью со светлым штрихом) — бинты и маска: днём он темнее песка. Папирус — сплошной костью: на теле светлее всего бумага
const LINEN = T(0.25), WRAP = T(0.42), DYED = T(0.05), STRAP = T(0.36), CLAY = T(0.24), CHIP = T(0.9), OLD = T(0.5), PIT = T(0.03), REED = T(0.4);
const DEG = Math.PI / 180;
export const CROC = { YAW: -50 * DEG, SHY: 14 };

// ── ТЕЛО ── вдоль z (нос — вперёд), низ — на земле. [z, полуширина, высота]; хвост уходит дугой вбок
const ST = [[-20, 0.3, 0.6], [-17, 0.62, 1.1], [-13.5, 1.02, 1.8], [-10, 1.55, 2.5], [-7, 2.45, 3.25], [-4, 3.05, 3.85], [0, 3.35, 4.15], [4, 3.1, 4], [6.5, 2.7, 3.65], [8.2, 2.3, 3.3], [10, 2.3, 3.3]];
const bend = z => 0.0165 * Math.min(0, z + 6) ** 2;
function girth(z) {
  let i = 0; while (i < ST.length - 2 && z > ST[i + 1][0]) i++; const a = ST[i], b = ST[i + 1], k = cl((z - a[0]) / (b[0] - a[0])), p = ST[i - 1] || a, q = ST[i + 2] || b, k2 = k * k, k3 = k2 * k;
  return [1, 2].map(c => { const m0 = (b[c] - p[c]) / ((b[0] - p[0]) || 1) * (b[0] - a[0]), m1 = (q[c] - a[c]) / ((q[0] - a[0]) || 1) * (b[0] - a[0]); return (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * m1; });
}
// точка на теле: z — вдоль, a — вокруг (0 — хребет, четверть — правый бок), up — над поверхностью
const skin = (z, a, up = 0) => { const [w, h] = girth(z), s = Math.sin(a), c = Math.cos(a); return [bend(z) + (w + up) * s, Math.max(0.03, h * 0.42 + (h * 0.58 + up) * c), z]; };

// ── ПРОЛОМ ── сбоку-сверху: s — доля пути от середины к краю
const GAP = { z: 0.6, a: 62 * DEG, rz: 3.5, ra: 37 * DEG };
const ragged = (t, k = 0) => 1 + 0.12 * Math.sin(3 * t + 1 + k * 1.7) + 0.08 * Math.sin(7 * t + k * 2.3) + 0.05 * Math.sin(13 * t + k);
const gapAt = (t, s, k = 0) => { const r = s * ragged(t, k); return [GAP.z + Math.cos(t) * r * GAP.rz, GAP.a + Math.sin(t) * r * GAP.ra]; };
const inGap = (z, a, s = 1, k = 0) => { const u = (z - GAP.z) / GAP.rz, v = (a - GAP.a) / GAP.ra, r = Math.hypot(u, v); return r < s * ragged(Math.atan2(v, u), k); };

// ── ЛИСТЫ И ПОЛОСКИ ── path — от корня к краю, across — куда смотрит ширина; at(u, v, n): u — вправо, v — от края к корню
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const m3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// across — вектор или пара [у края, у корня]: лист скручен
function leaf(m, path, across, W, { ink = BONE, id = m.id(), torn = 0.2, seed = 1, fine = 3, fringe = 0 } = {}) {
  const P = spline(path, fine).reverse(), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(sub(P[i], P[i - 1]))); const L = S.at(-1), two = Array.isArray(across[0]), X0 = two ? null : unit(across);
  const at = (u, v, n = 0) => { let i = 0; while (i < P.length - 2 && S[i + 1] < v) i++; const a = P[i], b = P[i + 1], k = (v - S[i]) / (S[i + 1] - S[i] || 1), X = X0 || unit(m3(across[0], across[1], cl(v / L))), N = unit(cross(X, sub(b, a))); return a.map((c, j) => mix(c, b[j], k) + X[j] * u + N[j] * n); };
  const wd = v => W / 2 * (1 - torn * 0.5 * cl(1 - v / 0.9)), wob = (i, q) => (i === 0 ? 0 : torn * (roll(i, seed + q) - 0.5) * 0.5), end = [-1, -0.5, 0, 0.5, 1].map((u, i) => at(u * wd(0), torn * 1.4 * (roll(i, seed + 7) - 0.3), 0)), o = { ...ink, id };
  let a = [end[0], end[4]]; for (let i = 1; i < P.length; i++) { const b = [at(-wd(S[i]) + wob(i, 1), S[i]), at(wd(S[i]) + wob(i, 2), S[i])]; if (i === 1) m.poly([...end, b[1], b[0]], o); else m.quad(a[0], a[1], b[1], b[0], o); a = b; }
  for (let k = 0; k < fringe; k++) { const u = ((k + 0.5) / fringe - 0.5) * W * 0.92, l = 0.35 + 0.5 * roll(k, seed + 20); m.tri(at(u - 0.05, 0.06), at(u + 0.05, 0.06), at(u + (roll(k, seed + 21) - 0.5) * 0.3, -l, (roll(k, seed + 22) - 0.5) * 0.4), o); }
  return Object.assign(at, { L, id, W });
}
// строчки: ровные, слитно — слов тогда не разделяли. v0 — низ последней, lead — шаг; d — с какой стороны листа
function rows(m, at, n, v0, lead = 0.3, d = 0.05, seed = 1) {
  const o = { ...NIGHT, id: at.id }; for (let r = 0; r < n; r++) { const v = v0 + r * lead; if (v > at.L - 0.2) break; let u = -at.W / 2 + 0.28; const e = at.W / 2 - 0.22 - (r === 0 ? at.W * 0.4 : 0.25 * roll(r, seed)); while (u < e) { const l = 0.1 + 0.32 * roll(u * 7, r + seed), u1 = Math.min(e, u + l); m.quad(at(u, v, d), at(u1, v, d), at(u1, v + 0.09, d), at(u, v + 0.09, d), o); u = u1 + 0.075; } }
}
// скоропись: перо не отрывают от листа
function scrawl(m, at, x0, x1, y, h, seed) {
  const o = { ...NIGHT, id: at.id }; let u = x0, up = 0, a = [u, y]; for (let k = 0; u < x1; k++) { u += 0.07 + 0.09 * roll(k, seed); up = k % 2 ? 0 : h * (roll(k, seed + 1) < 0.22 ? 1 : 0.35 + 0.25 * roll(k, seed + 2)); if (roll(k, seed + 3) < 0.12) { a = [u + 0.05, y]; continue; } const b = [Math.min(u, x1), y + up], w = 0.032; m.quad(at(a[0] - w, a[1], 0.05), at(a[0] + w, a[1], 0.05), at(b[0] + w, b[1], 0.05), at(b[0] - w, b[1], 0.05), o); a = b; }
}
// строка буквами: at — лист, (x, y) — начало и низ, h — рост
const SAID = new Map(), hand = (text, h, seed) => { const k = text + h + seed; if (!SAID.has(k)) SAID.set(k, handLines(text, h, { seed, forms: LUNATE, dance: 0.35, size: 0.05, gap: 1.6 }).lines); return SAID.get(k); };
function words(m, at, text, x, y, h, w = 0.12, seed = 3) {
  const lines = hand(text, h, seed), o = { ...NIGHT, id: at.id }, r = w * h / 2;
  for (const P of lines) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b) || 1, dx = (c - a) / l, dy = (d - b) / l, t = r * (0.75 + 0.6 * Math.abs(dy)); m.quad(at(x + a - dx * r + dy * t, y + b - dy * r - dx * t, 0.05), at(x + c + dx * r + dy * t, y + d + dy * r - dx * t, 0.05), at(x + c + dx * r - dy * t, y + d + dy * r + dx * t, 0.05), at(x + a - dx * r - dy * t, y + b - dy * r + dx * t, 0.05), o); }
}

// ── ДЕТЁНЫШИ ── прибинтованы к хребту: [середина, вокруг, длина, поворот]. Светлые свёртки, головы как у большого — тёмные, глаз белый
const BABY = [[3.4, 7 * DEG, 6.6, 0.07], [-3.5, -3 * DEG, 6.2, -0.07], [-10.4, 4 * DEG, 4.8, 0.03]];
const BB = [[0, 0.08, 0.1], [0.12, 0.26, 0.26], [0.17, 0.32, 0.32], [0.3, 0.52, 0.46], [0.35, 0.57, 0.5], [0.48, 0.65, 0.57], [0.53, 0.64, 0.57], [0.64, 0.52, 0.5], [0.69, 0.46, 0.44], [0.75, 0.54, 0.52], [0.82, 0.47, 0.42], [0.89, 0.33, 0.27], [0.97, 0.27, 0.2], [1, 0.1, 0.1]];
const hump = z => { let h = 0; for (const [c, , l] of BABY) { const u = (z - c) / l + 0.5; if (u > 0.04 && u < 0.96) h = Math.max(h, l / 6 * Math.sin(Math.PI * cl(u * 0.9 + 0.08)) ** 0.7); } return h; };
function baby(m, [zc, a, l, yaw]) {
  const p = skin(zc, a, 0.1), k = l / 6, id = m.id(), hd = m.id(), n = 8, pale = T(0.7), black = T(0.18), O = q => ({ ...q, id: hd }); m.push().move(p[0], p[1] + 0.42 * k, p[2]).rotY(yaw).rotX(Math.atan2(girth(zc - l / 2)[1] - girth(zc + l / 2)[1], l)).rotZ(-a);
  m.loft(BB.map(([u, w, h], j) => Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n * TAU; return [Math.sin(q) * w * k, Math.cos(q) * h * k * (Math.cos(q) < 0 ? 0.7 : 1), (u - 0.5) * l]; })), { id, inks: (i, j) => (j >= 8 ? black : j % 2 && j < 8 ? DYED : pale), cap: 'b' });
  for (const s of [-1, 1]) { const x = s * 0.4 * k, y = 0.36 * k, z = 0.285 * l, q = (u, v, d) => [x + s * (d - v * 0.35), y + v, z + u]; m.poly([q(-0.3, 0, 0.1), q(0, -0.17, 0.12), q(0.3, 0, 0.08), q(0, 0.17, 0.12)], O(BONE)); m.poly([q(-0.09, 0, 0.14), q(0.02, -0.1, 0.15), q(0.12, 0, 0.13), q(0.02, 0.1, 0.15)], O(NIGHT));
    for (let i = 0; i < 4; i++) { const z0 = (0.36 + i * 0.032) * l, w = mix(0.4, 0.29, i / 3) * k; m.tri([s * w, 0.02, z0 - 0.09], [s * w, 0.02, z0 + 0.09], [s * w * 1.05, -0.14, z0], O(BONE)); } }
  m.pop();
}

// ── СВЁРТОК ──
const STRAPS = [[6.4, 0.9], [2.6, 0.75], [0.2, 0.75], [-2.2, 0.75], [-5, 0.85], [-7.3, 0.95], [-9.3, 0.5], [-11.8, 0.55]];
function wraps(m) {
  // тёмное нутро под бинтами
  { const o = { ...PIT, id: m.id() }, N = 14, Z = Array.from({ length: 17 }, (_, i) => mix(-12, 9.2, i / 16)); for (let i = 0; i < 16; i++) for (let k = 1; k < N - 1; k++) { const a0 = (k / N - 0.5) * TAU, a1 = ((k + 1) / N - 0.5) * TAU; if (inGap((Z[i] + Z[i + 1]) / 2, (a0 + a1) / 2, 0.98)) continue; m.quad(skin(Z[i], a0), skin(Z[i], a1), skin(Z[i + 1], a1), skin(Z[i + 1], a0), o); } }
  // туловище: бинты крест-накрест, ромб в ромбе — издали это чешуя
  const Z = [8.4]; while (Z.at(-1) > -7.6) Z.push(Z.at(-1) - cl(0.46 * girth(Z.at(-1))[0], 0.7, 1.5)); const A = 22.5 * DEG, ids = [m.id(), m.id(), m.id(), m.id()];
  for (let i = 1; i < Z.length - 1; i++) for (let j = -5; j <= 5; j++) {
    if ((i + j) % 2) continue; const c = [Z[i], j * A], q = [[Z[i - 1], j * A], [Z[i], (j + 1) * A], [Z[i + 1], j * A], [Z[i], (j - 1) * A]], P = (k, f, up) => { const e = q[k % 4]; return skin(mix(c[0], e[0], f), mix(c[1], e[1], f), up); }; if (inGap(...c, 1.0)) continue;
    for (let k = 0; k < 4; k++) { if (inGap(...q[k], 1.02) || inGap(...q[(k + 1) % 4], 1.02)) continue; m.quad(P(k, 1, 0.2), P(k + 1, 1, 0.2), P(k + 1, 0.62, 0.16), P(k, 0.62, 0.16), { ...LINEN, id: ids[k % 2] }); }
    if (Math.abs(j) > 4) { m.quad(P(0, 0.62, 0.1), P(1, 0.62, 0.1), P(2, 0.62, 0.1), P(3, 0.62, 0.1), { ...DYED, id: ids[2] }); continue; }                              // у самой земли нутра ромба не видно
    for (let k = 0; k < 4; k++) m.quad(P(k, 0.62, 0.1), P(k + 1, 0.62, 0.1), P(k + 1, 0.32, 0.07), P(k, 0.32, 0.07), { ...DYED, id: ids[2] }); m.quad(P(0, 0.32, 0.04), P(1, 0.32, 0.04), P(2, 0.32, 0.04), P(3, 0.32, 0.04), { ...WRAP, id: ids[3] });
  }
  // хвост: обёрнут внахлёст, крашеная полоса через некрашеную; сверху торчат хвостики узлов — издали гребень
  let z = -7; for (let i = 0; z > -19.5; i++) { const d = cl(0.62 * girth(z)[0], 0.75, 1.35), z1 = Math.max(-19.9, z - d), n = 9; m.loft([[z + 0.12, 0.26], [z1, 0.06]].map(([q, up]) => Array.from({ length: n }, (_, k) => skin(q, (k / n - 0.5) * -TAU, up))), { ...(i % 3 === 1 ? DYED : i % 3 ? WRAP : LINEN), id: m.id() });
    if (z < -12.6 && i % 2 === 0) { const p = skin(z - 0.2, 0.06, 0.2), h = 0.85 * cl(girth(z)[0], 0.5, 1), id = m.id(); for (const s of [-1, 1]) m.poly([[p[0], p[1] - 0.12, p[2] + 0.42], [p[0] + s * 0.2, p[1] + h * 0.62, p[2] - 0.05], [p[0] + s * 0.24, p[1] + h, p[2] - 0.6], [p[0], p[1] - 0.1, p[2] - 0.35]], { ...STRAP, id }); } z = z1; }
  for (const b of BABY) baby(m, b);
  // поперечные ленты держат свёрток и детёнышей; где пролом — лопнули
  for (const [zc, w] of STRAPS) {
    const n = 24, id = m.id(), lift = a => 0.26 + 1.02 * hump(zc) * Math.max(0, Math.cos(cl((a - 4 * DEG) * 2.1, -Math.PI / 2, Math.PI / 2))) ** 0.8, at = (q, k) => { const a = (k / n - 0.5) * TAU; return skin(q, a, lift(a)); };
    for (let k = 2; k < n - 2; k++) { const a = ((k + 0.5) / n - 0.5) * TAU; if (inGap(zc, a, 1.04)) continue; m.quad(at(zc - w / 2, k), at(zc - w / 2, k + 1), at(zc + w / 2, k + 1), at(zc + w / 2, k), { ...STRAP, id }); }
  }
}
// ── НУТРО ── m — форма, f — мелочь, что видна вблизи: строчки, буквы, волокно
function wound(m, f) {
  // слои: бинт, под ним листы, под ними темнота и прутья
  const N = 28, ring = (s0, k0, d0, s1, k1, d1, o) => { const id = m.id(); for (let i = 0; i < N; i++) { const t0 = i / N * TAU, t1 = (i + 1) / N * TAU, p = (t, s, k, d) => skin(...gapAt(t, s, k), -d); m.quad(p(t0, s0, k0, d0), p(t1, s0, k0, d0), p(t1, s1, k1, d1), p(t0, s1, k1, d1), { ...o, id }); } return id; };
  ring(1.1, 0, -0.24, 0.97, 1, -0.02, STRAP); const a = ring(1.0, 1, 0.12, 0.8, 2, 0.3, BONE), b = ring(0.83, 2, 0.42, 0.66, 3, 0.6, OLD), c = ring(0.69, 3, 0.72, 0.54, 4, 0.92, BONE); ring(0.57, 4, 1.05, 0.02, 4, 2.4, PIT);
  for (const [id, s0, s1, k, d] of [[a, 0.97, 0.84, 2, 0.22], [b, 0.8, 0.69, 3, 0.52], [c, 0.66, 0.57, 4, 0.84]]) for (let r = 0; r < 27; r++) { const t = r / 27 * TAU + 0.05, [z, q] = gapAt(t, mix(s0, s1, r % 3 / 2), k), l = 0.16 + 0.18 * roll(r, 3 + k), p = (u, v) => skin(z + u, q + v / 3.4, -d + 0.07); f.quad(p(-l, -0.045), p(l, -0.045), p(l, 0.045), p(-l, 0.045), { ...NIGHT, id }); }
  // жёсткие прутья: по ним свёрток прямой. Лежат в глубине вдоль, два сломаны и торчат
  for (let i = 0; i < 5; i++) { const u = i / 4, x = 0.95 + 0.95 * u, y = 2.75 - 1.15 * u + 0.12 * roll(i, 4); m.tube([[x, y, -3.4], [x + 0.06, y + 0.05, 0.6], [x, y, 4.2]], 0.16, 5, { ...REED, id: m.id() }); }
  for (const [p, q] of [[[1.7, 2.4, -0.7], [3.3, 4.9, 0.1]], [[1.8, 2.3, 0.6], [3.9, 4.35, 1.7]]]) { const id = m.id(); m.tube([p, m3(p, q, 0.55), q], 0.15, 5, { ...REED, id, cap: true }); const d = unit(sub(q, p)); for (const [u, v] of [[0.12, 0.1], [-0.1, 0.12]]) m.tri([q[0] + u - 0.07, q[1], q[2] + v], [q[0] + u + 0.07, q[1], q[2] + v], q.map((c, i) => c + d[i] * 0.6 + [u, 0, v][i]), { ...REED, id }); }
  // пачка у переднего края: лист на листе, веером
  const H = skin(3.1, 66 * DEG, -0.35), n = unit(sub(skin(3.1, 60 * DEG, 1), skin(3.1, 60 * DEG))), dn = unit(sub(skin(3.1, 80 * DEG), skin(3.1, 56 * DEG)));
  for (let i = 0; i < 4; i++) { const q = (-24 + i * 27) * DEG, d = unit([dn[0] * Math.sin(q), dn[1] * Math.sin(q), Math.cos(q)]), P = (u, v) => H.map((c, k) => c + d[k] * u + n[k] * v), s = leaf(m, [P(-0.7, -0.1), P(0.4, 0.5 - i * 0.1), P(1.6, 0.72 - i * 0.15), P(2.7 - 0.15 * i, 0.42 - i * 0.18)], cross(d, n), 2.0, { torn: 0.25, seed: 30 + i, ink: i % 2 ? OLD : BONE }); rows(f, s, 6, 0.4, 0.33, -0.05, 40 + i); }
  // верхний край отогнут: бинт с бахромой и лист под ним
  const lift = (t, l, w, h, o) => { const [z, q] = gapAt(t, 0.92, 1), p = skin(z, q), up = unit(sub(skin(z, q, 1), p)), [z2, q2] = gapAt(t, 1.4, 1), e = unit(sub(skin(z2, q2), p)), at = (a, b) => p.map((v, i) => v + up[i] * a + e[i] * b); return leaf(m, [at(-0.2, -0.45), at(0.3, 0.05), at(h, l * 0.42), at(h * 1.05, l * 0.78), at(h * 0.8, l * 1.05)], cross(e, up), w, o); };
  rows(f, lift(-1.25, 2.1, 2.1, 0.75, { torn: 0.3, seed: 12 }), 6, 0.3, 0.29, -0.05, 12); rows(f, lift(-2.2, 1.7, 1.8, 0.55, { torn: 0.3, seed: 13, ink: OLD }), 4, 0.3, 0.29, -0.05, 13);
  // лопнувшая лента: один конец закрутился кверху, другой лежит на песке
  { const p = skin(0.2, 26 * DEG, 0.3); leaf(m, [p, [p[0] + 0.7, p[1] + 0.45, 0.35], [p[0] + 1.25, p[1] + 1.25, 0.5], [p[0] + 0.85, p[1] + 1.95, 0.6], [p[0] + 0.25, p[1] + 1.8, 0.6]], [0, 0, 1], 0.75, { ink: STRAP, torn: 0.1, seed: 21, fringe: 5 }); }
  // свиток с печатью на шнурке
  { const A = [1.3, 2.5, -1.7], B = [4.3, 3.55, -4.4], id = m.id(), d = unit(sub(B, A)), u = unit(cross(d, [0, 1, 0])), v = cross(u, d), p = (o, r, q, e) => o.map((c, i) => c + d[i] * e + (u[i] * Math.cos(q) + v[i] * Math.sin(q)) * r); m.tube([A, B], 0.55, 9, { ...BONE, id: m.id() }); m.poly(Array.from({ length: 9 }, (_, k) => p(B, 0.55, k / 9 * TAU, 0.02)), { ...BONE, id });
    for (let k = 0; k < 17; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU, r = 0.47 - k * 0.025; f.quad(p(B, r, a0, 0.05), p(B, r - 0.025, a1, 0.05), p(B, r - 0.09, a1, 0.05), p(B, r - 0.065, a0, 0.05), { ...NIGHT, id }); } const M = m3(A, B, 0.72); m.tube([p(M, 0, 0, -0.06), p(M, 0, 0, 0.06)], 0.59, 9, { ...NIGHT, id: m.id() }); m.push().move(...p(M, 0.62, 1.2, 0)).lathe([[0, -0.12], [0.2, -0.08], [0.22, 0.06], [0, 0.12]], 6, { ...DYED, id: m.id() }).pop(); }
}
// большой лист: корень в проломе, край на песке. Строки подлинные: «…καὶ τοῖς κροκοδείλοις ψωμίον» — и кусочек для крокодилов. dip(x, z) — земля против плоскости мумии
const CURL = { x: 7.0, z: -1.2, w: 1.86 };
// номера контура: тело — до PAGE, лист, след — дальше; с двухсотого — то, что собирается каждый кадр
const PAGE = 110;
function page(m, f, dip, id) {
  const P = [[1.7, 2.3, -1], [2.95, 2.55, -1], [3.75, 1.7, -1.05], [4.15, 0.55, -1.1], [5.4, 0.15, -1.15], [CURL.x, 0.13, CURL.z]].map(([x, y, z]) => [x, y + dip(x, z) * cl((x - 3) / 1.2), z]);
  const big = leaf(m, P, [0, 0, -1], CURL.w * 2, { torn: 0, seed: 4, id });
  words(f, big, 'ΚΑΙΤΟΙΣΚΡΟ', -1.55, 2.32, 0.38); words(f, big, 'ΚΟΔΕΙΛΟΙΣ', -1.55, 1.76, 0.38, 0.12, 5); words(f, big, 'ΨΩΜΙΟΝ', -1.55, 1.2, 0.38, 0.12, 7);
  for (const [y, e, q] of [[2.9, 1.5, 1], [3.45, 1.6, 2], [4.0, 1.45, 3], [0.65, 1.55, 4], [0.1, 0.3, 5]]) scrawl(f, big, -1.55, e, y, 0.3, q * 11);
  leaf(m, [[2.9, 0.35, 2.2], [3.9, 0.12, 2.5], [5.3, 0.1, 3.3], [6.2, 0.2, 3.1], [6.6, 0.5, 2.7]].map(([x, y, z]) => [x, y + dip(x, z) * cl((x - 2.9) / 1), z]), [0.3, 0, 1], 0.75, { ink: STRAP, torn: 0.1, seed: 22, fringe: 5 });
}
// край листа дышит на ветру
function curl(m, Q, y0, id) {
  const k = Q.calm ? 0.35 : 1, t = Q.t, g = 0.4 + (Q.wind || 0) * k * (0.45 * Math.sin(t * 2.1) + 0.28 * Math.sin(t * 5.3 + 1)), o = { ...BONE, id }; let x = CURL.x, y = y0 + 0.13, a = 0, L = [-1, 1].map(s => [x, y, CURL.z - s * CURL.w]);
  for (let i = 1; i <= 3; i++) { a += g * (0.6 + 0.35 * i); x += Math.cos(a) * 0.46; y = Math.max(y0 + 0.1, y + Math.sin(a) * 0.46); const R = [-1, 1].map(s => [x, y, CURL.z - s * (CURL.w - 0.07 * i)]); if (i < 3) m.quad(L[0], L[1], R[1], R[0], o); else m.poly([L[0], L[1], R[1], ...[0.45, -0.1, -0.6].map((u, j) => [x + 0.22 * (roll(j, 5) - 0.4), y + 0.1 * roll(j, 6), CURL.z - u * CURL.w]), R[0]], o); L = R; }
}
// ── ГОЛОВА ── накладная: холст и гипс, роспись тёмная, глаз белый. Верх с верхней челюстью приподнят одним куском вокруг сустава
const JAW = { y: 1.35, z: 10.4, up: 26 * DEG };
const UP = [[8.1, 2.5, 3.5, 1.0], [9.4, 2.72, 3.95, 1.1], [10.8, 2.6, 4.05, 1.3], [12, 2.05, 3.35, 1.35], [13.4, 1.6, 2.6, 1.42], [15, 1.3, 2.25, 1.3], [16.6, 1.08, 2.05, 1.4], [18, 1.14, 2.2, 1.32], [18.9, 0.95, 2.05, 1.36], [19.5, 0.45, 1.7, 1.45]];
const upAt = z => { const q = Math.max(1, UP.findIndex(r => r[0] >= z)), a = UP[q - 1], b = UP[q], f = (z - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(i => mix(a[i], b[i], f)); };
const gapeAt = z => mix(3 * DEG, JAW.up, smooth((z - 8.1) / 3.4)), raise = ([x, y, z], g = gapeAt(z)) => { const c = Math.cos(g), s = Math.sin(g), v = y - JAW.y, u = z - JAW.z; return [x, JAW.y + v * c + u * s, JAW.z - v * s + u * c]; };
const face = (z, a, up = 0) => { const [w, h, y] = upAt(z); return raise([(w + up) * Math.sin(a), y + (h - y + up) * Math.max(0, Math.cos(a)) ** 0.8, z]); };
const LO = [[9.4, 2.35, 1.35], [11, 2.15, 1.3], [12.6, 1.64, 1.2], [14.6, 1.3, 1.05], [16.6, 1.12, 0.95], [18.4, 1.16, 0.92], [19.6, 1.0, 0.86], [20.3, 0.62, 0.78], [20.55, 0.2, 0.7]];
const loAt = z => { const q = Math.max(1, LO.findIndex(r => r[0] >= z)), a = LO[q - 1], b = LO[q], f = (z - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], f), mix(a[2], b[2], f)]; };
const floorAt = (x, z) => { const [w, h] = loAt(z); return h * mix(0.55, 1, cl(Math.abs(x) / w)); };                     // пол пасти
function head(m, f) {
  const id = m.id(), pid = m.id(), n = 11;
  // верх: дуга сверху, нёбо плоское
  m.loft(UP.map(([z]) => Array.from({ length: n }, (_, k) => face(z, (0.5 - k / (n - 1)) * Math.PI))), { ...CLAY, id, open: true, hatch: 'ring' });
  { const o = { ...PIT, id: m.id() }; for (let i = 2; i < UP.length - 1; i++) { const [z0, w0, , y0] = UP[i], [z1, w1, , y1] = UP[i + 1]; m.quad(raise([-w0, y0, z0]), raise([w0, y0, z0]), raise([w1, y1, z1]), raise([-w1, y1, z1]), o); } }
  // край маски: светлый торец и писаный воротник зубцами
  { const o = { ...BONE, id: m.id() }, K = 14, at = (k, z, up) => face(z, (k / K - 0.5) * Math.PI, up); for (let k = 0; k < K; k++) { m.quad(at(k, 8.1, 0.16), at(k + 1, 8.1, 0.16), at(k + 1, 8.36, 0.07), at(k, 8.36, 0.07), o); m.tri(at(k, 8.36, 0.07), at(k + 1, 8.36, 0.07), at(k + 0.5, 9.05, 0.05), o); } }
  // осыпи: краска сошла, виден гипс; от осыпи идёт трещина
  const spot = (z0, a0, r, seed, k = 7) => m.poly(Array.from({ length: k }, (_, i) => { const t = i / k * TAU, q = r * (0.62 + 0.6 * roll(i, seed)); return face(z0 + Math.cos(t) * q * 1.25, a0 + Math.sin(t) * q / Math.max(0.9, upAt(z0)[0]), 0.05); }), { ...CHIP, id });
  const crack = (...P) => { for (let i = 1; i < P.length; i++) { const p = face(...P[i - 1], 0.045), q = face(...P[i], 0.045), d = unit(sub(q, p)), s = unit(cross(d, [Math.sin(P[i][1]), Math.cos(P[i][1]), 0])).map(v => v * 0.035); f.quad(sub(p, s), p.map((v, j) => v + s[j]), q.map((v, j) => v + s[j]), sub(q, s), { ...BONE, id }); } };
  for (const [z, a, r, q] of [[18.75, 0.4, 0.6, 1], [15.4, 1.28, 0.42, 2], [9.7, -0.5, 0.7, 3], [13.1, 0.1, 0.34, 5], [16.8, -0.95, 0.5, 6], [9.35, 1.42, 0.3, 8]]) spot(z, a, r, q);
  crack([15.0, 0.95], [14.4, 0.6], [14.5, 0.2], [13.9, -0.3]); crack([9.4, -0.1], [9.9, 0.4], [9.7, 0.8], [10.1, 1.15]); crack([18.1, 0.2], [17.5, -0.1], [17.0, -0.6]);
  // надбровья и нарисованный глаз
  for (const s of [-1, 1]) {
    const eid = m.id(); m.push().move(...raise([s * 1.22, 3.9, 11])).rotX(-gapeAt(11)).rotZ(-s * 0.5).scale(0.8, 0.76, 1.3).lathe([[1, -0.3], [0.86, 0.5], [0.5, 0.87], [0, 1]], 9, { ...CLAY, id, smooth: true }).pop();
    // плоскость глаза: наружу и вверх
    const O = [s * 1.95, 4.02, 11.05], Un = [0, 0, 1], Vn = unit([-s * 0.62, 0.78, 0]), Nn = unit([s * 0.78, 0.62, 0]), at = (u, v, d = 0) => raise(O.map((c, i) => c + Un[i] * u + Vn[i] * v + Nn[i] * d), gapeAt(11)), F = (L, d, o) => m.poly(L.map(([u, v]) => at(u, v, d)), { ...o, id: eid });
    F([[-1.0, -0.05], [-0.45, 0.4], [0.35, 0.46], [1.0, -0.12], [0.35, -0.48], [-0.45, -0.45]], 0.06, NIGHT); F([[-0.7, -0.04], [-0.3, 0.24], [0.28, 0.28], [0.74, -0.1], [0.28, -0.3], [-0.32, -0.28]], 0.1, BONE); F(Array.from({ length: 8 }, (_, k) => [0.02 + Math.sin(k / 8 * TAU) * 0.23, -0.02 + Math.cos(k / 8 * TAU) * 0.27]), 0.14, NIGHT);
    // подводка — как у людей на саркофагах
    F([[-0.95, 0.02], [-0.9, -0.2], [-2.1, -0.5], [-2.2, -0.36]], 0.05, BONE); F([[-1.15, 0.44], [-0.5, 0.72], [0.5, 0.76], [1.1, 0.42], [0.5, 0.63], [-0.5, 0.6]], 0.02, BONE);
    // зубы верхние
    for (let k = 0; k < 9; k++) { const z = 12 + k * 0.82, [w, , y] = upAt(z), l = k === 7 || k === 2 ? 0.85 : 0.58; m.tri(raise([s * w, y + 0.14, z - 0.35]), raise([s * w, y + 0.14, z + 0.35]), raise([s * (w * 0.96), y - l, z + 0.04]), { ...BONE, id: pid }); }
    // ноздря
    m.poly([[s * 0.25, 2.3, 18.05], [s * 0.72, 2.14, 18.25], [s * 0.66, 2.1, 18.7], [s * 0.3, 2.2, 18.55]].map(q => raise(q)), { ...NIGHT, id: pid });
  }
  // нижняя челюсть лежит на земле
  const lid = m.id();
  m.loft(LO.map(([z, w, h]) => [[-w, h, z], [-w * 0.92, h * 0.35, z], [-w * 0.6, 0.02, z], [w * 0.6, 0.02, z], [w * 0.92, h * 0.35, z], [w, h, z]]), { ...CLAY, id: lid, open: true }); { const o = { ...DYED, id: m.id() }; for (let i = 0; i < LO.length - 1; i++) { const [z0, w0, h0] = LO[i], [z1, w1, h1] = LO[i + 1]; for (const s of [-1, 1]) m.quad([s * w0, h0, z0], [s * w1, h1, z1], [0, h1 * 0.55, z1], [0, h0 * 0.55, z0], o); } }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { if (s > 0 && k === 6) continue; const z = 12.4 + k * 0.82, [w, y] = loAt(z); m.tri([s * w, y - 0.1, z - 0.3], [s * w, y - 0.1, z + 0.3], [s * (w * 0.97), y + (k === 4 ? 0.75 : 0.5), z + 0.05], { ...BONE, id: lid }); }
  // горло набито тем же: края листов в глубине
  for (let i = 0; i < 4; i++) { const z = 12.7 + i * 0.25, y = 1.15 + i * 0.42, w = 1.5 - i * 0.12; m.poly([[-w, y, z], [-w * 0.4, y + 0.16, z + 0.25], [w * 0.3, y - 0.05, z + 0.3], [w, y + 0.12, z + 0.1], [w * 0.9, y + 0.5, z - 0.5], [-w * 0.9, y + 0.5, z - 0.5]], { ...(i % 2 ? OLD : BONE), id: m.id() }); }
}
// собранное раз, в мерах крокодила: b — тело (skin точек — бинты и листы, дальше голова; paper — какие из них папирус), f — мелочь, что видна вблизи
let MADE = null;
const made = () => (MADE ||= (() => { const b = new Mesh(), f = new Mesh(); wraps(b); const w = b.p.length / 3; wound(b, f); const skin = b.p.length / 3, paper = Uint8Array.from({ length: skin }, (_, i) => (i >= w && Math.abs(b.a[i * 4 + 1] - C.BONE) < 0.01 ? 1 : 0)); head(b, f); return { b, f, skin, wraps: w, paper }; })());
// ИЗДАЛИ ЖИВОЙ, ВБЛИЗИ МУМИЯ: с шестидесяти единиц на теле ни линии — чешуя пятнами, и листы темны, как брюхо. Подходишь — от хвоста и шеи к пролому проступают бинты, и бумага светлеет; ближе NEAR всё на месте.
// at0 — откуда в m начинаются краски формы, n — сколько точек, z(i) — где точка вдоль тела, sheet(i) — папирус ли, keep — у скольких первых точек линии остаются (ночью чешуя — одни линии)
const NEAR = 46, FARTHER = 60, ONE = 250 / 255;
function veil(m, at0, n, d, z, sheet, keep = 0) {
  if (d <= NEAR) return; const k = smooth((FARTHER - d) / (FARTHER - NEAR)), A = m.a;
  for (let i = 0, o = at0; i < n; i++, o += 4) { if (i >= keep && d > NEAR + Math.abs(z(i) - GAP.z) * 0.72) A[o + 2] = ONE; if (sheet(i)) { A[o] = mix(0.2, 1, k); A[o + 1] = 0; A[o + 3] = 0.9 * k * k; } }
}

// ── СЛЕД ── от пяток странника: дугой вбок, кругом и под хвост. Ход — [x, z], через равный шаг
const SIN = Math.sin(CROC.YAW), COS = Math.cos(CROC.YAW), out = (x, z) => [x * COS + z * SIN, -x * SIN + z * COS];           // из мер крокодила — в оси почты
function trailOf(zs) {
  const P = spline([[0, 0, zs], [1, 0, zs * 0.88], [7, 0, zs * 0.72], [20.5, 0, zs * 0.41], [31.5, 0, 6], [34.5, 0, -6.5], [27.5, 0, -13.2], ...[-20, -15, -9.5].map(z => { const [a, b] = out(bend(z), z); return [a, 0, b]; })], 10), S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(sub(P[i], P[i - 1]))); const L = S.at(-1);
  const at = (s, side = 0) => { s = cl(s, 0, L - 1e-6); let i = 0; while (i < P.length - 2 && S[i + 1] < s) i++; const a = P[i], b = P[i + 1], k = (s - S[i]) / (S[i + 1] - S[i] || 1), d = unit(sub(b, a)); return [mix(a[0], b[0], k) - d[2] * side, mix(a[2], b[2], k) + d[0] * side, d[0], d[2]]; };
  return { L, at };
}
// задняя лапа: длинная пятка, перепонка, четыре пальца; передняя: пять пальцев веером. Коготь — отдельной точкой
const PAW = {
  hind: { pads: [[[-0.24, -1.7], [0.24, -1.7], [0.46, -1], [0.6, -0.1], [-0.6, -0.1], [-0.46, -1]], [[-0.6, -0.12], [0.6, -0.12], [0.98, 0.68], [0.36, 0.86], [-0.3, 0.9], [-0.92, 0.74]]], toes: [[-0.78, 0.6, -1.12, 1.42], [-0.28, 0.8, -0.42, 1.86], [0.28, 0.78, 0.36, 1.84], [0.8, 0.55, 1.12, 1.36]] },
  fore: { pads: [[[-0.5, -0.38], [0, -0.5], [0.5, -0.38], [0.56, 0.06], [0, 0.24], [-0.56, 0.06]]], toes: [-80, -40, 0, 40, 78].map(a => [Math.sin(a * DEG) * 0.42, Math.cos(a * DEG) * 0.3 - 0.1, Math.sin(a * DEG) * 1.12, Math.cos(a * DEG) * 1.05]) },
};
function track(m, g, zs) {
  const { L, at } = trailOf(zs), up = 0.12, P = (x, z, h = up) => [x, g(x, z) + h, z], id = m.id(), o = { ...NIGHT, id };
  // хвост ведёт черту волной, как пером
  const line = s => { const k = cl(s / 14), [x, z] = at(s, 1.25 * k * Math.sin(s * TAU / 11.5)); return [x, z]; }, N = Math.ceil(L / 1.25); let a = null;
  for (let i = 0; i <= N; i++) { const s = i / N * L, [x, z] = line(s), [x1, z1] = line(s + 0.3), d = Math.hypot(x1 - x, z1 - z) || 1, w = (0.13 + 0.3 * cl(s / 10)) * (0.72 + 0.45 * Math.abs(Math.sin(s * Math.PI / 5.75 + 0.6))), nx = -(z1 - z) / d * w, nz = (x1 - x) / d * w, b = [P(x + nx, z + nz), P(x - nx, z - nz)]; if (a) m.quad(a[0], a[1], b[1], b[0], o); a = b; }
  // брюхо: долгие царапины
  { const o2 = { ...NIGHT, id: m.id() }; for (const [q, w] of [[-2.3, 0.1], [-1.5, 0.07], [1.6, 0.07], [2.4, 0.1]]) for (let s = 5 + 3 * roll(q, 1); s < L - 4;) { const l = 1.6 + 4 * roll(s, q), e = Math.min(L - 3, s + l), n = Math.max(1, Math.round(l / 2.6)); for (let i = 0; i < n; i++) { const A = at(mix(s, e, i / n), q + 0.2 * roll(i + s, 2)), B = at(mix(s, e, (i + 1) / n), q + 0.2 * roll(i + 1 + s, 2)); m.quad(P(A[0] - A[3] * w, A[1] + A[2] * w), P(A[0] + A[3] * w, A[1] - A[2] * w), P(B[0] + B[3] * w, B[1] - B[2] * w), P(B[0] - B[3] * w, B[1] + B[2] * w), o2); } s = e + 1.2 + 3 * roll(s, 5); } }
  // лапы: по четыре следа на шаг
  const paw = (s, side, kind, q) => { const [x, z, dx, dz] = at(s, side), a = Math.atan2(dx, dz) - Math.sign(side) * (0.2 + 0.16 * roll(s, 3)), c = Math.cos(a), e = Math.sin(a), W = (u, v) => P(x + u * q * c + v * e, z - u * q * e + v * c, up + 0.02), o3 = { ...NIGHT, id: m.id() }, { pads, toes } = PAW[kind];
    for (const p of pads) m.poly(p.map(([u, v]) => W(u, v)), o3);
    for (const [u, v, u1, v1] of toes) { const l = Math.hypot(u1 - u, v1 - v), dx1 = (u1 - u) / l, dz1 = (v1 - v) / l, nx = -dz1, nz = dx1; m.quad(W(u + nx * 0.2, v + nz * 0.2), W(u1 + nx * 0.09, v1 + nz * 0.09), W(u1 - nx * 0.09, v1 - nz * 0.09), W(u - nx * 0.2, v - nz * 0.2), o3); m.tri(W(u1 + dx1 * 0.2 + nx * 0.08, v1 + dz1 * 0.2 + nz * 0.08), W(u1 + dx1 * 0.5, v1 + dz1 * 0.5), W(u1 + dx1 * 0.2 - nx * 0.08, v1 + dz1 * 0.2 - nz * 0.08), o3); } };
  for (let n = 0; ; n++) { const s = 4 + n * 4.7, side = n % 2 ? 1 : -1; if (s > L - 9) break; const j = roll(n, 9) - 0.5; paw(s + 2.7 + j, side * (4.5 + 0.4 * j), 'fore', side); paw(s + j * 0.6, side * (4.0 - 0.3 * j), 'hind', side); }
}

// ── КУЛИК ── Геродот, II, 68: одна эта птица ходит крокодилу в пасть, и он её не трогает. Ростом две единицы; +z — куда смотрит, начало — между ступнями
//   Ночь и кость пятнами, номер контура на всю птицу один: в ней от силы сорок точек, и лишняя линия её ломает. Чёрная шапка, белая бровь, чёрная полоса через глаз, белое горло, ожерелье
//   B: p — ступни, yaw — куда грудью, lean — наклон тела (плюс — клюнул), sit — присел, beak — где кончик клюва (в осях p) или null, aim — куда клюв направлен, look — поворот головы, nod, tall,
//   open — крылья 0…1, beat — такт взмаха, lag — запаздывание кисти, tuck — ноги поджаты, gape — клюв открыт, k — мера
const BK = 1.2, HIP = 1.12, NECK = [0.2, 0.6], BILL = 0.92;
const HOOD = [NIGHT, BONE, NIGHT, BONE, BONE, BONE, BONE, NIGHT, BONE, NIGHT];
function bird(m, B, d) {
  // d — сколько до странника: дальше семидесяти — проще, дальше двухсот сорока — точками без контура: появляется и тает, а не выскакивает
  const far = d > 70, thin = d > 240, k = B.k ?? BK, id = m.id(), W = thin ? { tone: 0.9, code: C.GROUND, emis: 0.7, id } : { ...BONE, id }, K = thin ? { tone: 0, code: C.GROUND, emis: 0.02, id } : { ...NIGHT, id }, Y0 = HIP - (B.sit || 0), cy = Math.cos(B.yaw), sy = Math.sin(B.yaw), own = v => { const [x, y, z] = v.map((c, i) => (c - B.p[i]) / k); return [x * cy - z * sy, y, x * sy + z * cy]; };
  m.push().move(...B.p).rotY(B.yaw).scale(k);
  const lean = B.lean || 0, cs = Math.cos(lean), sn = Math.sin(lean), bod = (x, y, z) => [x, Y0 + y * cs - z * sn, y * sn + z * cs];
  // тело: спина ночью, брюхо костью
  m.push().move(0, Y0, 0).rotX(lean); if (B.bank) m.rotZ(B.bank);
  const R = [[-0.9, 0.1, 0.09, 0.06], [-0.55, 0.04, 0.25, 0.2], [-0.15, 0, 0.38, 0.35], [0.18, 0, 0.4, 0.4], [0.42, 0.07, 0.31, 0.35], [0.62, 0.2, 0.19, 0.22], [0.7, 0.27, 0.14, 0.15]], n = far ? 6 : 10, ring = ([z, y, w, h], up = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.sin(a) * (w + up), y + Math.cos(a) * (h + up), z]; });
  m.loft(R.map(q => ring(q)), { id, gores: i => (Math.abs((i + 0.5) / n - 0.5) * 2 > 0.5 ? K : W), cap: 'ab' });
  if (!far) m.loft([ring([0.4, 0.06, 0.32, 0.36], 0.03), ring([0.54, 0.14, 0.24, 0.28], 0.04)], K);
  m.poly([[-0.1, 0.13, -0.75], [0.1, 0.13, -0.75], [0.16, 0.1, -1.22], [0, 0.09, -1.3], [-0.16, 0.1, -1.22]], W); m.poly([[-0.16, 0.103, -1.16], [0.16, 0.103, -1.16], [0.15, 0.1, -1.3], [0, 0.09, -1.38], [-0.15, 0.1, -1.3]], K);
  // крылья: сложены вдоль спины концами накрест или раскрыты — белые, наискось чёрная полоса
  const op = B.open || 0;
  for (const s of [-1, 1]) {
    if (op < 0.03) { m.poly([[s * 0.36, 0.24, 0.42], [s * 0.43, 0.02, 0.08], [s * 0.3, -0.02, -0.5], [s * 0.05, 0.12, -1.2], [s * 0.16, 0.26, -0.5], [s * 0.26, 0.36, 0.1]], K); continue; }
    const a = (B.beat || 0) + 0.05, b = a + (B.lag || 0), S = [s * 0.28, 0.24, 0.25], W1 = [S[0] + s * Math.cos(a) * 1.05 * op, S[1] + Math.sin(a) * 1.05, 0.46], W2 = [W1[0] + s * Math.cos(b) * 1.8 * op, W1[1] + Math.sin(b) * 1.8, 0.46 - 0.75 * (1.3 - 0.5 * op)], q = (p, z) => [p[0], p[1], p[2] + z], mid = (t, z) => [mix(W1[0], W2[0], t), mix(W1[1], W2[1], t) , mix(W1[2], W2[2], t) + z];
    m.quad(S, W1, q(W1, -0.4), q(S, -0.45), K); m.quad(q(S, -0.45), q(W1, -0.4), q(W1, -1.0), q(S, -0.95), W);
    if (far) { m.poly([W1, mid(0.5, 0.1), mid(0.62, -0.6), q(W1, -1.0)], W); m.poly([mid(0.5, 0.1), W2, mid(0.62, -0.6)], K); continue; }
    m.poly([W1, mid(0.5, 0.1), W2, mid(0.62, -0.62), q(W1, -1.0)], W); for (const up of [-0.012, 0.012]) { const p = (t, z) => { const v = mid(t, z); return [v[0], v[1] + up, v[2]]; }; m.poly([p(0.02, 0.02), p(0.3, 0.07), p(0.74, -0.44), p(0.52, -0.66)], K); m.poly([p(0.7, 0.04), p(1, 0), p(0.84, -0.33)], K); }
  }
  m.pop();
  // голова тянется за клювом
  const nk = bod(0, ...NECK), tip = B.beak ? own(B.beak) : null; let dir, H;
  if (tip) { dir = B.aim ? unit(own(B.aim).map((v, i) => v - tip[i])) : unit(tip.map((v, i) => v - nk[i])); H = tip.map((v, i) => v - dir[i] * BILL); const d = sub(H, nk), l = len(d); if (l > 0.8) H = nk.map((v, i) => v + d[i] / l * 0.8); }
  else { const yw = B.look || 0, nd = B.nod || 0; dir = [Math.sin(yw) * Math.cos(nd), -Math.sin(nd), Math.cos(yw) * Math.cos(nd)]; H = bod(0, 0.62 + (B.tall || 0), 0.66); }
  m.tube([nk, [mix(nk[0], H[0], 0.5), mix(nk[1], H[1], 0.5) + 0.02, mix(nk[2], H[2], 0.5)], H], u => mix(0.2, 0.18, u), far ? 5 : 8, W);
  { const r = unit(cross([0, 1, 0], dir)), u = cross(dir, r), at = (a, b, c) => H.map((v, i) => v + r[i] * a + u[i] * b + dir[i] * c), nh = far ? 6 : 10, HR = [[-0.32, 0.06, 0.08], [-0.24, 0.21, 0.22], [-0.03, 0.29, 0.32], [0.16, 0.24, 0.25], [0.3, 0.1, 0.11]];
    m.loft(HR.map(([z, w, h]) => Array.from({ length: nh }, (_, i) => { const a = i / nh * TAU; return at(Math.sin(a) * w, Math.cos(a) * h, z); })), { id, cap: 'ab', inks: (i, j) => (far ? (i === 0 || i === 5 ? K : W) : j === 0 ? (i > 2 && i < 7 ? BONE : NIGHT) : HOOD[i]) });
    const g = (B.gape || 0) * 0.18; for (const [y0, q] of [[0.06, g], [-0.06, -g]]) m.loft([[at(-0.075, y0 * 0.2, 0.24), at(0, y0, 0.24), at(0.075, y0 * 0.2, 0.24)], [at(-0.045, y0 * 0.2 + q * 0.5, 0.6), at(0, y0 * 0.7 + q * 0.5, 0.6), at(0.045, y0 * 0.2 + q * 0.5, 0.6)], [at(0, q, BILL), at(0, q, BILL + 0.01), at(0, q, BILL)]], { ...K, open: true }); }
  // ноги светлые — на тёмной челюсти иначе не видны; пятка гнётся назад, в полёте прижаты к хвосту
  const tk = B.tuck || 0; for (const s of [-1, 1]) { const h = bod(s * 0.13, -0.26, -0.02), f = [s * 0.17, 0.03, 0.08 + (B.step || 0) * s], F = tk ? m3(f, bod(s * 0.1, -0.2, -1.15), tk) : f, A = m3([s * 0.16, mix(h[1], f[1], 0.5), mix(h[2], f[2], 0.5) - 0.2], bod(s * 0.12, -0.32, -0.5), tk);
    m.tube([h, A, F], 0.05, 4, W); if (!far) for (const a of [-0.6, 0, 0.6]) m.tri([F[0] - 0.045, F[1], F[2]], [F[0] + 0.045, F[1], F[2]], [F[0] + Math.sin(a) * 0.34, F[1] - 0.02 - tk * 0.05, F[2] + Math.cos(a) * 0.34 * (1 - 1.7 * tk)], W); }
  m.pop();
}
// где у птицы кончик клюва, когда она просто смотрит
function tipOf(B) { const k = B.k ?? BK, Y0 = HIP - (B.sit || 0), c = Math.cos(B.lean || 0), s = Math.sin(B.lean || 0), y = 0.62 + (B.tall || 0), z = 0.66, yw = B.look || 0, nd = B.nod || 0, q = [Math.sin(yw) * Math.cos(nd) * BILL, Y0 + y * c - z * s - Math.sin(nd) * BILL, y * s + z * c + Math.cos(yw) * Math.cos(nd) * BILL].map(v => v * k), a = Math.cos(B.yaw), b = Math.sin(B.yaw); return [B.p[0] + q[0] * a + q[2] * b, B.p[1] + q[1], B.p[2] - q[0] * b + q[2] * a]; }

// ── ПИСЬМО ── сложенный лист полоской; один конец в горле, среди таких же листов, другой свесился через зубы. Меры крокодила
const REST = [[0.45, 1.5, 12.9], [0.8, 1.45, 15.3], [1.12, 1.52, 16.9], [1.7, 1.25, 17.6], [2.0, 0.5, 18.0]], GRAB = REST[2], PULLED = [0.3, 2.5, 17.9];
// n — сколько раз уже тянула: с каждым разом кончик торчит чуть дальше
const rest = n => { const e = 0.7 * (1 - Math.exp(-n / 3)); return REST.map((p, i) => (i < 3 ? p : [p[0] + e * (i === 3 ? 0.35 : 0.75), p[1] + (i === 3 ? 0.05 * e : 0), p[2] + e * (i === 3 ? 0.3 : 0.75)])); };
// кончик в клюве (P), j — насколько вытянут: до клюва — туго, за ним — висит
function held(P, j, n) { const R = rest(n), A = R[0], G = R[2]; return [A, m3(R[1], m3(A, P, 0.5).map((v, i) => v - (i === 1 ? 0.12 * (1 - j) : 0)), cl(j * 2)), P, P.map((v, i) => v + mix(R[3][i] - G[i], [0.22, -0.5, 0.12][i], j)), P.map((v, i) => v + mix(R[4][i] - G[i], [0.3, -1.25, 0.2][i], j))]; }
// отпустили: из P — на своё место R за полсекунды, с отскоком
const snap = (R, P, u, calm) => { const w = Math.exp(-u * (calm ? 3 : 5)) * (calm ? 1 : Math.cos(u * 15)); return R.map((q, i) => (i ? m3(q, P[i], w) : q)); };
// F0 — край нижней челюсти, F1 — уже в пасти; SHOW — птица стоит боком к тому, кто обернулся: узнаётся она только в профиль
const LANDS = 3, F0 = [0, floorAt(0, 19.5), 19.5], F1 = [-0.12, floorAt(0.12, 18.3), 18.3], SHOW = Math.PI - 0.75, per = calm => (calm ? 14 : 7.2);
// что делает птица через t секунд, как села: осмотрелась — прыг внутрь — взялась — тянет, тянет, тянет — сорвалось — прыг обратно. Кто просит меньше движения, у того она стоит и тянет ровно
function act(t, calm) {
  const n = Math.floor(t / per(calm)), s = (t / per(calm) - n) * 7.2, e = (a, b) => ease(s, a, b), blip = (a, b, c, d) => e(a, b) - e(c, d);
  const go = blip(1.0, 1.28, 5.0, 5.28), hop = Math.sin(Math.PI * go), take = s < 4.4 ? e(1.5, 1.9) : 0, B = { yaw: SHOW, p: m3(F0, F1, go), lean: -0.38 + 0.25 * hop, n };
  B.p[1] += (calm ? 0.12 : 0.5) * hop; B.tall = 0.12 * (1 - go); B.nod = 0.5 * blip(1.25, 1.4, 1.5, 1.8); B.look = 0.9 * blip(0.35, 0.47, 0.8, 0.92) - 0.8 * blip(5.5, 5.62, 6.1, 6.22) + 1.2 * blip(6.35, 6.47, 6.95, 7.07); B.gape = s < 0.5 ? Math.max(0, Math.sin(s * TAU * 3)) : 0;
  if (take > 0) {
    const j = s < 1.9 ? 0 : calm ? e(1.9, 4.2) : 0.42 * e(1.95, 2.12) - 0.08 * e(2.12, 2.5) + 0.42 * e(2.55, 2.72) - 0.1 * e(2.72, 3.1) + 0.34 * e(3.2, 3.36) + (s > 3.4 ? 0.012 * Math.sin(s * 40) : 0);
    B.beak = m3(m3(tipOf({ ...B, nod: 0.5 }), GRAB, take), PULLED, j); B.aim = take < 1 ? null : m3(m3(GRAB, REST[1], 0.4), REST[0], j); B.lean = mix(mix(B.lean, 0.62, take), -0.42, j); B.sit = 0.1 * j; B.p = [B.p[0] - 0.1 * j, B.p[1], B.p[2] + 0.3 * j]; B.slip = take < 1 ? rest(n) : held(B.beak, j, n);
  } else if (s >= 4.4) {                                                                    // сорвалось: полоска хлопает на место, крылья — для равновесия
    const u = s - 4.4, back = Math.exp(-u * 6); B.slip = snap(rest(n + 1), held(PULLED, 1, n), u, calm); B.n = n + 1;
    B.lean = mix(B.lean, -0.5, back); B.nod = 0.25 * back + (B.nod || 0); B.p = [B.p[0] - 0.1 * back, B.p[1], B.p[2] + 0.3 * back]; if (!calm && u < 0.55) { B.open = Math.sin(Math.PI * u / 0.55) ** 0.7; B.beat = 0.5 + 0.35 * Math.sin(u * 26); }
  } else B.slip = rest(n);
  if (t < 0.32) { B.open = 1 - smooth(t / 0.32); B.beat = 1; }                              // только что села: складывает крылья
  return B;
}
function slip(m, pts, near) {
  const at = leaf(m, pts, [[0.62, 0, -0.68], [0.41, -0.58, 0.25]], 0.95, { torn: 0.05, seed: 2, fine: 3 });
  // «ἀπόδος» — «отдай»: так на сложенном письме писали, кому его нести. Глина печати
  if (near) { words(m, Object.assign((x, y, n) => at(0.26 - y, 0.3 + x, n), { id: at.id }), 'ΑΠΟΔΟΣ', 0, 0, 0.52, 0.14, 4); const c = 3.0; m.poly(Array.from({ length: 7 }, (_, k) => at(Math.sin(k / 7 * TAU) * 0.24, c + Math.cos(k / 7 * TAU) * 0.2, 0.05)), { ...NIGHT, id: at.id }); m.quad(at(-0.475, c - 0.04, 0.03), at(0.475, c - 0.04, 0.03), at(0.475, c + 0.04, 0.03), at(-0.475, c + 0.04, 0.03), { ...NIGHT, id: at.id }); }
  else for (const v of [0.4, 0.8, 1.2]) m.quad(at(-0.2, v, 0.03), at(0.2, v, 0.03), at(0.2, v + 0.18, 0.03), at(-0.2, v + 0.18, 0.03), { ...NIGHT, id: at.id });
}
// ── ПОЛЁТ ── от +z, у плеча странника, — в пасть; вспугнули — к −z, вверх и вдаль, живая
const FAR = 520;
// не сквозь голову: у странника путь расходится с ним на r. Сторона (−1 или 1) выбрана раз и не меняется: иначе птица перескочила бы с плеча на плечо
function aside(p, Q, r, side) { return [p[0] + side * Math.max(0, r - (p[0] - Q.ex) * side) * Math.exp(-(((p[2] - Q.ez) / 32) ** 2)), p[1], p[2]]; }
function inbound(t, Q, to) {
  const q = 1 - cl(t / LANDS), z = to[2] + FAR * q ** 1.6, gap = Q.ez - to[2], land = smooth(q / 0.12), w = 0.75 * land * Math.exp(-(((z - Q.ez) / 46) ** 2)) * cl((gap - 14) / 20), side = Q.mem.side ||= to[0] + gap * 0.11 < Q.ex ? -1 : 1;
  return aside([to[0] + (z - to[2]) * 0.11, mix(to[1] + 130 * q ** 1.3, Q.ey + 2.5, w), z], Q, 7 * land * cl((gap - 6) / 20), side);
}
// f — где и как взлетела, u — сколько секунд летит
function outbound(f, u, Q) {
  const S = u < 1.15 ? 60 * u * u : 79.35 + (u - 1.15) * 138, d = (1 - Math.exp(-2.2 * u)) / 2.2;
  return aside([f.p[0] + f.v[0] * d + f.side * 34 * (1 - Math.cos(Math.min(u, 6) * 0.5)), f.p[1] + f.v[1] * d + 2.4 * (1 - Math.exp(-8 * u)) + 15 * u * cl(1.15 - u / 26, 0.3, 1), f.p[2] + f.v[2] * d - S], Q, 8 * ease(u, 0, 0.8), f.side);
}
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, headOf = (p, q) => Math.atan2(q[0] - p[0], q[2] - p[2]);
// где птица сейчас: { p, yaw, … } в осях почты; slip — письмо в мерах крокодила; gone — сколько секунд, как вспугнули
export function wader(Q) {
  const M = seat(Q), W = p => M.F.V(...p), to = W(F0), t = Q.t, hz = Q.calm ? 3.4 : 6.2, wing = { open: 1, beat: 0.15 + 0.75 * Math.sin(t * TAU * hz), lag: 0.4 * Math.sin(t * TAU * hz - 1.1) };
  if (!M.fly && t > 1.2 && (Q.open >= 0 || Q.read >= 0 || Math.hypot(Q.ex - to[0], Q.ez - to[2]) < CROC.SHY)) {
    const B = t < LANDS ? null : act(t - LANDS, Q.calm), p = B ? W(B.p) : inbound(t, Q, to), b = B ? p : inbound(t - 0.03, Q, to);
    M.fly = { t, p, v: p.map((v, i) => (v - b[i]) / 0.03), rest: rest(B ? B.n : 0), slip: B ? B.slip : rest(0), side: Q.ex > to[0] ? -1 : 1, yaw: B ? CROC.YAW + SHOW : headOf(b, p) };
  }
  if (M.fly) { const u = Math.max(0, t - M.fly.t), p = outbound(M.fly, u, Q), q = outbound(M.fly, u + 0.04, Q); return { p, yaw: turn(M.fly.yaw, headOf(p, q), ease(u, 0, 0.35)), lean: -0.7 * Math.exp(-u * 3) - 0.1, tuck: ease(u, 0.15, 0.6), ...wing, slip: snap(M.fly.rest, M.fly.slip, u, Q.calm), gone: u }; }
  if (t < LANDS) { const p = inbound(t, Q, to), k = ease(t, LANDS - 0.55, LANDS - 0.05); return { p, yaw: turn(headOf(p, inbound(t + 0.03, Q, to)), CROC.YAW + SHOW, k), lean: -0.1 - 0.75 * Math.sin(Math.PI * k * 0.9), tuck: 1 - k, ...wing, slip: rest(0) }; }
  const B = act(t - LANDS, Q.calm); return { ...B, p: W(B.p), beak: B.beak ? W(B.beak) : null, aim: B.aim ? W(B.aim) : null, yaw: CROC.YAW + B.yaw };
}

// ── НА ЗЕМЛЕ ── мумия не гнётся: ложится целиком, с уклоном земли под собой. Всё, что от земли зависит, собирается раз на письмо и живёт в Q.mem
function seat(Q) {
  const M = Q.mem; if (M.F) return M; const g = Q.ground, P = []; let zz = 0, xx = 0, zh = 0, xh = 0, h = 0;
  for (let z = -18; z <= 18; z += 3.6) for (const x of [-2.4, 0, 2.4]) { const y = g(...out(x, z)); P.push([x, z, y]); h += y; zz += z * z; xx += x * x; zh += z * y; xh += x * y; }
  h /= P.length; const kz = zh / zz, kx = xh / xx; let low = 0; for (const [x, z, y] of P) low = Math.max(low, y - (h + kz * z + kx * x));                       // бугор под телом поднимает его, а не протыкает
  const y0 = h + Math.max(0, low - 0.45); M.set = q => q.move(0, y0, 0).rotY(CROC.YAW).rotX(-Math.atan(kz)).rotZ(Math.atan(kx)); M.F = M.set(new Mesh()); M.dip = (x, z) => g(...out(x, z)) - (y0 + kz * z + kx * x);
  M.page = new Mesh(); M.fine = new Mesh(); M.page.idc = PAGE + 1; page(M.page, M.fine, M.dip, PAGE); M.track = new Mesh(); M.track.idc = PAGE + 10; track(M.track, g, Math.max(30, Q.ez - 4)); return M;
}

const TRAIL = trailOf(56), BODY = [-15, -7.5, 0, 7.5, 15].map(z => [...out(bend(z), z), 4.4]), zOf = p => i => p[i * 3 + 2];
export const K = {
  warm: made, lands: LANDS, unseen: true, slope: 0.12, reach: 16, size: 4, before: 0.4, body: BODY,
  see: [...BODY, [...out(0, 20), 3], ...Array.from({ length: 11 }, (_, i) => { const [x, z] = TRAIL.at(i / 10 * TRAIL.L); return [x, z, 5.5]; })],
  feet: [-16, -12.5, -9, -5.5, -2, 1.5, 5, 8.5, 12, 15.5, 18.6].map(z => [...out(bend(z), z), (z < 9 ? girth(z)[0] : loAt(z)[0]) + 2.5]),
  take: Q => { const M = seat(Q); M.dark = Q.night; return M.F.V(...REST[3]); },
  cues: [[0.1, 'croc'], [2, 'bird']], onRead: 'papyrus',
  // пищит, пока хозяйничает в пасти; вспугнули — ещё два раза, на лету
  loops: [{ name: 'bird', every: Q => { const f = Q.mem.fly; return f ? (Q.t - f.t < 2.4 ? 1.1 : 0) : Q.t > LANDS + 0.12 ? (Q.calm ? 8 : 7.2) : 0; } }],
  voice: Q => { if (Q.t < 1.2) return [0, 1, 0]; const w = wader(Q); return (Q.read >= 0 && Q.read < 0.4) || w.gone > 8 ? seat(Q).F.V(...REST[3]) : w.p; },
  // собирать каждый кадр незачем, когда птицы нет, а странник далеко, и когда он на них не смотрит
  still: Q => { const f = Q.mem.fly, d = Math.hypot(Q.ex, Q.ez), calm = f ? Q.t - f.t > 12 : Q.t > LANDS + 0.5; return calm && ((!!f && d > 60) || (d > 30 && -(Q.ex * Q.fx + Q.ez * Q.fz) < 0.15 * d)); },
  build(m, Q) {
    const M = seat(Q), S = made(), w = wader(Q), d = Math.hypot(Q.ex, Q.ez), near = d < NEAR;
    m.stamp(M.track, { keep: true }); M.set(m.push());
    let a = m.a.length; m.stamp(S.b, { keep: true }); veil(m, a, S.skin, d, zOf(S.b.p), i => S.paper[i], (M.dark ?? Q.night) ? S.wraps : 0);
    a = m.a.length; m.stamp(M.page, { keep: true }); curl(m, Q, M.dip(CURL.x, CURL.z), PAGE); veil(m, a, (m.a.length - a) / 4, d, () => GAP.z, i => m.a[a + i * 4 + 1] > 0.3);
    if (near) { m.stamp(S.f, { keep: true }); m.stamp(M.fine, { keep: true }); } m.idc = 200;
    if (Q.read < 0) { const k = ease(Q.open, 0, 0.4); slip(m, k > 0 ? w.slip.map(([x, y, z]) => [x + 1.3 * k, y + 1.1 * k, z + 1.1 * k]) : w.slip, near); } m.pop();   // взялись — выходит из зубов; прочли — его тут больше нет
    if (!(w.gone > 11)) bird(m, w, Math.hypot(w.p[0] - Q.ex, w.p[2] - Q.ez));
  },
};
