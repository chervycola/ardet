// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 3 · Вишни голубиной почтой (юг, X век). Общее — roadkit.js
//   По рассказу аль-Макризи («Хитат», т. 3): халиф аль-Азиз собрался в Дамаск — «развеяться, поесть вишен». Везир Якуб ибн Киллис велел найти в Дамаске каирских голубей, их было больше ста двадцати,
//   привязать каждому вишни в бумажке и пустить в один день. За три-четыре дня слетелись все, кроме десятка, «и на крыльях у них вишни». Он высыпал их на золотое блюдо, накрыл, послал и приписал: мало —
//   позовём ещё. В пересказах бывает Баальбек вместо Дамаска, шестьсот голубей и шёлковые мешочки: у Макризи этого нет, поэтому здесь бумажки. Слово «карасия» тогда — вишня или черешня.
//   Здесь: блюдо на высокой подставке, на голом холме, и по небу к нему нитка голубей: каждый садится, оставляет вишни и уходит. Стоишь тихо — горка растёт. Пошёл — взлетели все разом, и на блюде одни косточки.
//   Кто съел, не видно: на миг его закрыли крылья. Постоишь ещё — полетят снова, прямо поверх косточек. Полна горка — лишняя вишня скатывается через край, и свои, что ходят у подножия, бегут к ней.
//   Ночью почта спит на краю блюда, голова под крыло; в дождь и в красный полдень никто не летит. Сгорело кольцо — подставка в копоти, на блюде косточки, голубей нет.
//   Наше: холм, рост подставки (настоящие светильники той поры вдвое ниже), вишни вчетверо крупнее, косточки. Золото — точками, как его печатают в гербах: свеча в игре — только огонь.
// Оси: +x — восток, +z — юг; ноль — подставка. Летят с северо-востока, из Сирии, уходят на юго-запад. Чистый модуль (test/proto3d.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll, hear, hit, sound } from './roadkit.js';
import { post } from './postsound.js';
import { BODY } from './soundgrain.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.6, code: C.CINNABAR, emis: 0 }, PAPER = T(0.92, { emis: 0.2 });
const herm = (a, va, b, vb, h, u) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + va * h * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + vb * h * (u3 - u2); };

// меры: H — дно блюда, R — его дно, RIM — край, LIP — высота края; N — сколько вишен в полной горке, EACH — в одной бумажке, START — сколько уже лежит, когда странник приходит впервые
export const DISH = { AT: [12600, 16110], H: 14.6, R: 7.2, RIM: 8.6, LIP: 1.2, N: 99, EACH: 2, START: 90, RC: 0.62 };
// GAP — через сколько садится следующий, FAR — откуда начинает, V — ход; CALM — сколько тишины надо, чтобы полетели снова; STAY — сколько своих у подставки всегда
export const POST = { GAP: 1.4, FAR: 1250, V: 108, SLOW: 2.7, SIT: 2.3, CALM: 5, STAY: 6, FROM: [0.62, -0.785] };
const HILL = DISH.H + DISH.LIP, LEAVE = 140;                                                   // за сколько до огня птицы снимаются и больше не садятся

// ── ПОДСТАВКА ── три лапы, купол, ствол с шарами, широкое плоское блюдо с бортом — таким был светильник фатимидской поры. Золото — точками
export function buildStand(m, g, o = {}) {
  const brass = T(0.74, { emis: 0.05 }), dark = T(0.12), n = 20; for (let k = 0; k < 3; k++) { m.push().rotY(k / 3 * TAU + 0.35); m.taper(-1.3, 4.6, 1.3, 7.4, -1.2 + Math.min(0, g(0, 6)), -1.1, 3.2, 1.1, 5.6, 2.6, brass); m.box(-1.6, -1.6 + Math.min(0, g(0, 6)), 5, 1.6, -0.2, 8, { ...T(0.6) }); m.pop(); }
  m.lathe([[5.6, 1.7], [5.7, 2.4], [5.0, 3.5], [3.6, 4.5], [2.0, 5.1], [1.5, 5.5]], n, { smooth: true, ...brass, id: m.id() }); m.lathe([[5.9, 1.4], [5.9, 1.95]], n, T(0.9, { emis: 0.08, id: m.id() }));
  { const id = m.id(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, S = (r, y, d) => [Math.sin(a + d) * r, y, Math.cos(a + d) * r]; m.poly([S(5.42, 2.75, -0.16), S(5.42, 2.75, 0.16), S(4.45, 3.95, 0.1), S(4.0, 4.3, 0), S(4.45, 3.95, -0.1)], { ...dark, id }); } }
  // ствол: шар — перехват — шар
  m.lathe([[1.5, 5.4], [1.1, 5.9], [1.9, 6.5], [2.15, 7.1], [1.9, 7.7], [1.1, 8.3], [0.95, 9.4], [1.1, 10.4], [1.75, 10.9], [1.95, 11.4], [1.75, 11.9], [1.1, 12.4], [1.3, 13.2], [2.6, 13.9]], 14, { smooth: true, ...brass, id: m.id() }); for (const y of [8.35, 10.35, 12.45]) m.lathe([[1.35, y - 0.16], [1.35, y + 0.16]], 14, T(0.94, { emis: 0.08, id: m.id() })); { const id = m.id(); for (const [r, y] of [[2.17, 7.1], [1.97, 11.4]]) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, S = (d, h) => [Math.sin(a + d) * r, y + h, Math.cos(a + d) * r]; m.quad(S(-0.13, 0), S(0, -0.42), S(0.13, 0), S(0, 0.42), { ...dark, id }); } }
  // блюдо
  const { H, R, RIM, LIP } = DISH, N = 28, gold = o.hot ? T(0.7) : T(0.95, { emis: 0.2 }), in1 = m.id(), in2 = m.id(); const out = m.id(); m.lathe([[2.4, H - 0.9], [R, H - 0.75], [RIM, H + LIP]], N, { smooth: true, ...(o.hot ? T(0.5) : T(0.95, { emis: 0.16 })), id: out });
  for (let j = 0; j < 3; j++) for (let k = 0; k < 34; k++) { const a = (k + (j % 2) / 2) / 34 * TAU, u = 0.2 + j * 0.3, r = mix(R, RIM, u) + 0.05, y = mix(H - 0.75, H + LIP, u), dy = 0.17, dr = dy * (RIM - R) / (LIP + 0.75), S = (d, k1) => [Math.sin(a + d) * (r + dr * k1), y + dy * k1, Math.cos(a + d) * (r + dr * k1)]; m.quad(S(-0.02, 0), S(0, -1), S(0.02, 0), S(0, 1), { ...NIGHT, id: out }); }
  m.lathe([[RIM - 0.35, H + LIP], [R - 0.3, H]], N, { smooth: true, ...gold, id: in2 }); m.poly(Array.from({ length: N }, (_, k) => { const a = k / N * TAU; return [Math.sin(a) * (R - 0.3), H, Math.cos(a) * (R - 0.3)]; }), { ...gold, id: in1 });
  { const id = m.id(); for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, S = (r, u, y) => [Math.sin(u) * r, y, Math.cos(u) * r]; m.quad(S(RIM + 0.3, a, H + LIP), S(RIM + 0.3, b, H + LIP), S(RIM - 0.5, b, H + LIP + 0.06), S(RIM - 0.5, a, H + LIP + 0.06), T(k % 2 ? 0.98 : 0.8, { id, emis: 0.2 })); m.quad(S(RIM + 0.3, a, H + LIP - 0.4), S(RIM + 0.3, b, H + LIP - 0.4), S(RIM + 0.3, b, H + LIP), S(RIM + 0.3, a, H + LIP), T(0.9, { id, emis: 0.1 })); } }
  // золото в гербах — точки по полю
  { const e = 0.03, st = 0.98; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * st, z = j * st * 0.866; if (Math.hypot(x, z) > R - 0.75) continue; const q = 0.17; m.quad([x - q, H + e, z], [x, H + e, z + q], [x + q, H + e, z], [x, H + e, z - q], { ...NIGHT, id: in1 }); } }
  for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, r = mix(R - 0.3, RIM - 0.35, 0.5), y = H + LIP * 0.5 + 0.04, d = 0.02; m.quad([Math.sin(a - d) * r, y, Math.cos(a - d) * r], [Math.sin(a) * (r + 0.2), y + 0.26, Math.cos(a) * (r + 0.2)], [Math.sin(a + d) * r, y, Math.cos(a + d) * r], [Math.sin(a) * (r - 0.2), y - 0.26, Math.cos(a) * (r - 0.2)], { ...NIGHT, id: in2 }); }
  // почта есть почта: белые потёки по краю
  if (!o.hot) { const id = m.id(); for (const [a, l, w] of [[0.7, 1.7, 0.3], [0.83, 0.9, 0.2], [2.4, 2.2, 0.26], [3.9, 1.3, 0.32], [4.05, 2.0, 0.2], [5.5, 1.6, 0.26]]) { const S = (d, y) => { const r = y > H + LIP - 0.45 ? RIM + 0.36 : mix(R + 0.1, RIM + 0.1, cl((y - H + 0.75) / (LIP + 0.75))) + 0.12; return [Math.sin(a + d) * r, y, Math.cos(a + d) * r]; }, y1 = H + LIP - 0.05; m.poly([S(-w / 8.6, y1), S(w / 8.6, y1), S(w / 10, y1 - l * 0.6), S(0, y1 - l), S(-w / 10, y1 - l * 0.6)].reverse(), { ...BONE, id }); } }
  else pits(m);
  return m;
}

// ── ВИШНИ ── места в горке снизу вверх: [радиус, угол, ярус]
const LAYERS = [[[0, 1], [1.25, 6], [2.5, 12], [3.7, 18]], [[0.7, 3], [1.9, 9], [3.0, 14]], [[0, 1], [1.25, 6], [2.4, 11]], [[0.7, 3], [1.7, 8]], [[0, 1], [1.1, 5]], [[0, 1]]];
export const PLACES = LAYERS.flatMap((rings, l) => { const L = rings.flatMap(([r, n], q) => Array.from({ length: n }, (_, k) => ({ r, a: (k + 0.37 * l + 0.21 * q) / n * TAU, l, i: 0 }))); return L; }).map((q, i) => ({ ...q, i }));
const LY = l => 0.6 + l * 0.98, spot = q => [Math.sin(q.a) * q.r * 1.06 + 0.3 * (roll(q.i, 1) - 0.5), DISH.H + LY(q.l) + 0.2 * (roll(q.i, 2) - 0.5), Math.cos(q.a) * q.r * 1.06 + 0.3 * (roll(q.i, 3) - 0.5)];
// вишню закрыли сверху — её не рисуют: ярус над ней лёг шире
const wide = PLACES.map((_, i) => { const w = []; for (let l = 0; l < LAYERS.length; l++) { let r = -1, at = PLACES.findIndex(p => p.l === l); for (const [q, n] of LAYERS[l]) { at += n; if (i + 1 >= at) r = q; } w.push(r); } return w; });
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
const berry = (m, r = DISH.RC, far = false) => { if (far) { m.lathe([[r * 1.05, -r * 0.35], [0, r * 0.9]], 5, { ...RED, id: m.id() }); return; } m.lathe([[r * 0.7, -r * 0.7], [r, 0], [r * 0.62, r * 0.74], [0, r * 0.6]], 7, { ...RED, smooth: true, id: m.id() }); m.quad([-r * 0.5, r * 0.5, r * 0.62], [-r * 0.2, r * 0.42, r * 0.8], [-r * 0.16, r * 0.62, r * 0.66], [-r * 0.42, r * 0.72, r * 0.48], { ...BONE, id: m.id() }); };
// круглое отовсюду кружок: вблизи ягоду и косточку печатаем силуэтом к глазу — дюжина граней вместо сорока, и обвод ровный. e — глаз; у вишни сверху ямка, у косточки — шов
function round(m, c, e, rx, ry, mat, id, dent = 0) {
  const dx = e[0] - c[0], dy = e[1] - c[1], dz = e[2] - c[2], l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1, f = [dx / l, dy / l, dz / l], r = [dz / h, 0, -dx / h], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], at = (x, y, o = 0) => [c[0] + r[0] * x + u[0] * y + f[0] * o, c[1] + r[1] * x + u[1] * y + f[1] * o, c[2] + r[2] * x + u[2] * y + f[2] * o], P = []; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, q = k === 0 ? 1 - dent : 1; P.push(at(Math.sin(a) * rx * q, Math.cos(a) * ry * q)); } m.poly(P.reverse(), { ...mat, id }); return at;
}
const cherry = (m, c, e, i = 0) => { const R = DISH.RC, at = round(m, c, e, R, R * 0.96, RED, m.id(), 0.3); m.quad(at(-R * 0.62, R * 0.12, 0.04), at(-R * 0.4, R * 0.08, 0.04), at(-R * 0.2, R * 0.48, 0.04), at(-R * 0.36, R * 0.56, 0.04), { ...BONE, id: m.id() }); };
const stone = (m, c, e, i = 0) => { const w = 0.34 + 0.12 * roll(i, 22), at = round(m, c, e, w, 0.29, T(0.95, { emis: 0.3 }), m.id()); m.tri(at(-w * 0.8, -0.1, 0.03), at(w * 0.85, 0.02, 0.03), at(0, 0.02, 0.03), { ...NIGHT, id: m.id() }); };
const stem = (m, lean, len = 1.7) => { const id = m.id(), a = [0, 0.42, 0], b = [Math.sin(lean) * len * 0.4, 0.42 + len * 0.55, Math.cos(lean) * len * 0.35], c = [Math.sin(lean) * len, 0.42 + len * 0.8, Math.cos(lean) * len]; for (const [p, q] of [[a, b], [b, c]]) for (const [dx, dz] of [[0.055, 0.055]]) m.quad([p[0] - dx, p[1], p[2] - dz], [q[0] - dx, q[1], q[2] - dz], [q[0] + dx, q[1], q[2] + dz], [p[0] + dx, p[1], p[2] + dz], T(0.5, { id, emis: 0.1 })); };
// e — глаз странника: вблизи кружки повёрнуты к нему; перестраиваются, когда он сдвинулся. Вдали — простые конусы
const near = (k, n, e, f) => { let q = kit.get(k); if (!q || q.n !== n || Math.hypot(q.e[0] - e[0], q.e[1] - e[1], q.e[2] - e[2]) > 0.05 * Math.hypot(e[0], e[1] - DISH.H, e[2])) { const mm = new Mesh(); f(mm); kit.set(k, q = { n, e, m: mm }); } return q.m; };
export function heap(m, n, e = null) {
  if (n < 1) return; const all = f => { const w = wide[Math.min(PLACES.length, n) - 1]; for (let i = 0; i < Math.min(n, PLACES.length); i++) { const p = PLACES[i]; if (p.l + 1 < LAYERS.length && w[p.l + 1] > p.r - 0.45 && w[p.l + 1] >= 0) continue; f(i, spot(p)); } };
  if (!e) { m.stamp(part('горка·' + n, q => all((i, c) => { q.push().move(...c); berry(q, DISH.RC, true); q.pop(); }))); return; }
  m.stamp(near('горка', n, e, q => all((i, c) => { cherry(q, c, e, i); if (i % 3 === 0 || i > PLACES.length - 8) { q.push().move(...c); stem(q, roll(i, 6) * TAU, 1.3 + 0.7 * roll(i, 7)); q.pop(); } })));
}
// косточки: блестят, к иным прилип хвостик; под ними сок. После огня — угольки
const PIT = Array.from({ length: 44 }, (_, i) => { const a = i * 2.399, r = 0.3 + 5.9 * Math.sqrt((i + 0.4) / 44) * (0.9 + 0.2 * roll(i, 21)); return [Math.sin(a) * r, DISH.H + 0.26, Math.cos(a) * r]; });
export function pits(m, e = null) {
  if (!e) { m.stamp(part('угольки', q => { PIT.forEach((c, i) => { q.push().move(...c).rotY(roll(i, 22) * TAU).scale(0.44, 0.27, 0.33); q.lathe([[1, -0.3], [0, 1]], 5, { ...T(0.1), id: q.id() }); q.pop(); }); })); return; }
  m.stamp(near('косточки', 1, e, q => { PIT.forEach((c, i) => { stone(q, c, e, i); if (i % 5 === 0) { q.push().move(c[0] + 0.3, DISH.H - 0.32, c[2]).rotZ(1.2); stem(q, roll(i, 24) * TAU, 1.5); q.pop(); } }); const id = q.id(); for (const [x, z, w, h, a] of [[1.6, 1.1, 1.3, 0.5, 0.4], [-2.2, 0.4, 0.9, 0.42, 2.2], [-0.6, -2.6, 1.5, 0.4, 1.1], [3.4, -1.6, 0.7, 0.5, 0.2], [-3.0, 3.0, 0.8, 0.34, 2.9]]) { const n = 9; q.poly(Array.from({ length: n }, (_, k) => { const u = k / n * TAU, r = 0.75 + 0.35 * roll(k, x * 10), p = Math.sin(u) * w * r, s = Math.cos(u) * h * r, c = Math.cos(a), d = Math.sin(a); return [x + p * c - s * d, DISH.H + 0.06, z + p * d + s * c]; }), { ...RED, id }); } }));
}

// ══ ГОЛУБЬ ══ носом к +z; рост — вполтора против настоящего, как у почты (post_dove.js). Белый: небо здесь чёрное и днём
const loft = (m, L, k, o) => m.loft(L.map(([z, y, w, u, d]) => Array.from({ length: k }, (_, i) => { const A = i / k * TAU, c = Math.cos(A); return [Math.sin(A) * w, y + c * (c > 0 ? u : d), z]; })), { ...o, cap: 'ab' });
const W1 = T(0.97, { emis: 0.34 }), BAR = T(0.06);
function trunkFly(m, far) { loft(m, far ? [[-3.0, 0.1, 0.3, 0.14, 0.14], [-0.8, 0, 1.1, 0.8, 1.0], [1.4, 0.05, 1.1, 0.85, 1.2], [3.1, 0.7, 0.5, 0.5, 0.45]] : [[-3.0, 0.14, 0.34, 0.14, 0.12], [-1.9, 0.08, 0.78, 0.46, 0.54], [-0.6, 0, 1.15, 0.8, 1.04], [0.7, -0.05, 1.28, 0.92, 1.3], [1.8, 0.12, 1.02, 0.84, 1.1], [2.8, 0.52, 0.56, 0.52, 0.52]], far ? 5 : 7, { ...W1, id: m.id() }); head(m, 0.78, 3.1, 0, far); }
function head(m, y, z, nod, far, hid = false) { const id = m.id(); m.push().move(0, y, z).rotX(nod); m.push().scale(0.62, 0.64, 0.78).lathe(far ? [[0, -1], [0.95, 0], [0, 1]] : [[0, -1], [0.86, -0.52], [0.98, 0.2], [0.55, 0.82], [0, 1]], far ? 5 : 7, { smooth: true, ...W1, id }).pop(); const b = { ...NIGHT, id }, t = [0, -0.2, 1.55]; if (!hid) { m.tri([-0.16, 0.12, 0.62], [0.16, 0.12, 0.62], t, b); m.tri([0.16, 0.12, 0.62], [0, -0.16, 0.62], t, b); m.tri([0, -0.16, 0.62], [-0.16, 0.12, 0.62], t, b); } if (!far && !hid) for (const s of [-1, 1]) { const e = s * 0.585, P = [[e, 0.12, 0.44], [e, 0.27, 0.28], [e, 0.12, 0.12], [e, -0.03, 0.28]]; m.poly(s > 0 ? P : P.reverse(), b); } m.pop(); }
// крыло: плечо и кисть; кисть отстаёт, перья — веером, у кончика врозь. a — рука вверх, b — кисть, fold 0…1 — сложено
function wing(m, s, { a = 0, b = a, fold = 0 }, far) {
  const al = mix(0.32, 1.2, fold), be = mix(0.2, 1.46, fold), A = 2.9, H = 5.7, wx = A * Math.cos(al), wz = A * Math.sin(al), hx = H * Math.cos(be), hz = -H * Math.sin(be), S = [0.72, 0.42, 1.1], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const at = (p, q, o = 0) => { const p0 = Math.min(p, wx), d = p - p0; return [s * (S[0] + p0 * ca + d * cb - o * (d > 0 ? sb : sa)), S[1] + p0 * sa + d * sb + o * (d > 0 ? cb : ca), S[2] + q]; }, id = m.id(), o1 = { ...W1, id }, sec = 3.0, put = (P, o) => { m.poly(s > 0 ? P : P.slice().reverse(), o); };
  // лучи перьев от кисти: корень, направление, длина
  const n = far ? 2 : 4, ray = k => { const u = k / n, dt = (Math.PI / 2 - be) * u + (1 - u) * Math.min(0.24, (Math.PI / 2 - be) * 0.4), l = mix(sec, H * 0.72, u); return [wx + hx * 0.4 * u, wz + hz * 0.4 * u, Math.sin(dt) * l, -Math.cos(dt) * l]; }, R = k => { const [x, z, dx, dz] = ray(k); return (f, e = 0) => at(x + dx * f, z + dz * f, e); };
  const root = (f, e = 0) => at(0, -sec * 0.92 * f, e), elbow = R(0); put([root(0), elbow(0), elbow(1), root(1)], o1);
  for (let k = 0; k < n; k++) { const p = R(k), q = R(k + 1), c = far ? 1 : mix(0.94, 0.72, k / n); put([p(0), q(0), q(c), p(c)], o1); if (!far) { const t = q(1), r = p(c), v = q(c); put([[(r[0] + v[0]) / 2, (r[1] + v[1]) / 2, (r[2] + v[2]) / 2], v, t], o1); put([r, [(r[0] + v[0]) / 2, (r[1] + v[1]) / 2, (r[2] + v[2]) / 2], p(1).map((x, i) => mix(x, r[i], 0.25))], o1); } }
  if (!far) for (const e of [-0.06, 0.06]) { const o = { ...BAR, id }; put([root(0.6, e), elbow(0.6, e), elbow(0.7, e), root(0.7, e)], o); for (let k = 0; k < n; k++) { const p = R(k), q = R(k + 1), f0 = mix(0.6, 0.78, k / n), f1 = mix(0.6, 0.78, (k + 1) / n); put([p(f0, e), q(f1, e), q(f1 + 0.1, e), p(f0 + 0.1, e)], o); } }
}
function tail(m, open, up, far) { const id = m.id(), n = far ? 2 : 5, L = 3.3, at = (k, f, e = 0) => { const u = k / n * 2 - 1, a = u * open, l = L * (1 - 0.09 * u * u) * f; return [0.42 * u + Math.sin(a) * l, 0.05 - 0.14 * u * u * f + up * l * 0.6 + e, -2.7 - Math.cos(a) * l]; }; for (let k = 0; k < n; k++) { m.quad(at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1), { ...W1, id }); if (!far) for (const e of [-0.05, 0.05]) m.quad(at(k, 0.76, e), at(k + 1, 0.76, e), at(k + 1, 0.93, e), at(k, 0.93, e), { ...BAR, id }); } }
// летит: лапы — ex 0…1 вытянуты вперёд; cargo — бумажка с вишней под крылом
function flyer(m, { L, R = L, fan = 0.22, up = 0, legs = 0, cargo = false }, far) {
  m.stamp(part(far ? 'летит·' : 'летит', q => trunkFly(q, far))); wing(m, 1, L, far); wing(m, -1, R, far); tail(m, fan, up, far);
  if (legs > 0.05 && !far) { const id = m.id(); for (const s of [-1, 1]) m.tube([[s * 0.55, -0.9, 0.2], [s * 0.6, -1.7, 0.4 + 0.7 * legs], [s * 0.62, -2.3, 0.7 + 1.3 * legs]], 0.11, 3, T(0.45, { id, emis: 0.1 })); }
  if (cargo) m.stamp(part(far ? 'груз·' : 'груз', q => { q.push().move(0.2, -1.55, 0.1); if (far) q.lathe([[0, -0.85], [0.85, 0], [0, 0.7]], 5, { ...RED }); else { berry(q, 0.7); const id = q.id(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, b = (k + 1) / 6 * TAU, S = (r, u, y) => [Math.sin(u) * r, y, Math.cos(u) * r]; q.quad(S(0.62, a, 0.25), S(0.62, b, 0.25), S(k % 2 ? 1.15 : 0.8, b, 1.0), S(k % 2 ? 0.8 : 1.15, a, 1.0), { ...PAPER, id }); } } q.pop(); }));
}
// совсем вдали — четыре взмаха пера и тело
function speck(m, { a, b }, cargo) { const id = m.id(), o = { ...W1, id }, x1 = 2.9 * Math.cos(a), y1 = 2.9 * Math.sin(a), x2 = x1 + 3.2 * Math.cos(b), y2 = y1 + 3.2 * Math.sin(b); for (const s of [-1, 1]) { m.quad([0, 0.3, 1.6], [s * x1, 0.3 + y1, 2.1], [s * x1, 0.3 + y1, -0.9], [0, 0.3, -1.4], o); m.tri([s * x1, 0.3 + y1, 2.1], [s * x2, 0.3 + y2, -0.6], [s * x1, 0.3 + y1, -0.9], o); } m.quad([0, 0.9, 1.4], [0.9, 0, 0.2], [0, -0.1, -5.4], [-0.9, 0, 0.2], o); m.quad([0, 0.4, 4.4], [0, 1.3, 2.6], [0, 0.2, -5], [0, -1.1, 0.6], o); if (cargo) m.quad([-0.8, -1.7, 0], [0, -1, 0.5], [0.8, -1.7, 0], [0, -2.4, -0.2], RED); }
// стоит: грудь вперёд, крылья сложены, на них две полосы. bow — нагнулся (рад), bob — голова вперёд, tuck — голова под крыло, puff — нахохлился, turn — голова вбок
function stander(m, { bow = 0, bob = 0, tuck = 0, puff = 0, turn = 0, step = 0, wings = null }, far) {
  const lift = 1.75 - 0.5 * tuck; m.push().move(0, lift + 1.5, 0);
  if (!far) { const id = m.id(); for (const s of [-1, 1]) { const f = step * s, z = 0.1 + 0.9 * f, y = -lift - 1.5 + 0.55 * Math.max(0, -Math.sin(step * 3) * s) * Math.abs(step); m.tube([[s * 0.55, -0.9, -0.2], [s * 0.6, y + 0.12, z]], 0.13, 3, T(0.4, { id, emis: 0.08 })); for (const d of [-0.5, 0, 0.5]) m.tri([s * 0.6 - 0.1, y + 0.08, z], [s * 0.6 + 0.1, y + 0.08, z], [s * 0.6 + Math.sin(d) * 0.95, y + 0.05, z + Math.cos(d) * 0.95], T(0.4, { id })); } }
  m.push().rotX(bow - 0.32).scale(1 + 0.12 * puff, 1 + 0.1 * puff, 1);
  m.stamp(part('стоит' + (far ? '·' : ''), q => { loft(q, far ? [[-3.2, -0.1, 0.4, 0.2, 0.2], [-0.8, 0.1, 1.25, 0.9, 1.2], [1.4, 0.3, 1.2, 1.0, 1.2], [2.3, 1.1, 0.7, 0.7, 0.7]] : [[-3.2, -0.1, 0.4, 0.2, 0.16], [-2.0, 0, 0.9, 0.55, 0.7], [-0.6, 0.1, 1.28, 0.9, 1.2], [0.8, 0.16, 1.38, 1.02, 1.36], [1.8, 0.5, 1.1, 0.95, 1.1], [2.35, 1.1, 0.74, 0.72, 0.74]], far ? 5 : 7, { ...W1, id: q.id() }); q.push().move(0, 0.05, -0.3); tail(q, 0.12, -0.02, true); q.pop(); }));
  if (tuck > 0.3) { m.push().move(0, 1.1, 2.3).rotX(Math.PI / 2); m.lathe([[0.74, 0], [0.68, 0.3], [0.44, 0.58], [0, 0.72]].map(([r, y]) => [r, y * tuck]), far ? 5 : 7, { ...W1, smooth: true, id: m.id() }); m.pop(); }      // спит: шеи не видно — на её месте грудь, а не срез
  if (!wings) m.stamp(part('сложены' + (far ? '·' : ''), q => { for (const s of [-1, 1]) { const id = q.id(), P = (x, y, z) => [s * x, y, z], put = (A, o) => q.poly(s > 0 ? A : A.slice().reverse(), { ...o, id }); put([P(1.2, 0.75, 1.5), P(1.5, -0.35, 1.2), P(1.42, -0.4, -1.0), P(1.16, 0.95, -0.9)], W1); put([P(1.16, 0.95, -0.9), P(1.42, -0.4, -1.0), P(0.72, -0.1, -3.4), P(0.5, 0.72, -3.0)], W1); put([P(0.5, 0.72, -3.0), P(0.72, -0.1, -3.4), P(0.2, 0.35, -4.9)], BAR); for (const z of [-0.5, -1.7]) put([P(1.28 - (z < -1 ? 0.12 : 0), 0.86, z), P(1.52 - (z < -1 ? 0.16 : 0), -0.36, z - 0.1), P(1.46 - (z < -1 ? 0.2 : 0), -0.32, z - 0.6), P(1.24 - (z < -1 ? 0.16 : 0), 0.88, z - 0.5)], BAR); } }));
  else { m.push().move(0, 0.2, 0); wing(m, 1, wings, far); wing(m, -1, wings, far); m.pop(); }
  m.pop();
  // шея и голова — отдельно: тело качнулось, а голова стоит
  const c = Math.cos(bow), s = Math.sin(bow), nx = 0, ny = 1.0 * c - 1.6 * s, nz = 1.6 * c + 1.0 * s, hy = mix(3.4 - 3.0 * Math.sin(Math.min(1.5, bow * 1.2)), 1.25, tuck), hz = mix(2.5 + bob + 1.9 * Math.sin(Math.min(1.5, bow * 1.2)), 0.5, tuck), hx = tuck * 0.8;
  if (far) { if (tuck < 0.7) m.quad([-0.72, ny + 0.55, nz + 0.75], [0.72, ny + 0.55, nz + 0.75], [0.66, ny + 1.0, nz + 0.8], [-0.66, ny + 1.0, nz + 0.8], BAR); m.push().move(hx, hy, hz).scale(0.85, 0.95, 0.95).lathe([[0, -1], [0.95, 0], [0, 1]], 5, { ...W1, id: m.id() }).pop(); m.quad([-0.6, ny, nz], [0.6, ny, nz], [hx + 0.4, hy, hz], [hx - 0.4, hy, hz], W1); }
  else { const id = m.id(); if (tuck < 0.7) { m.sweep([[nx, ny - 0.4, nz - 0.5], [nx, ny + 0.9, nz + 0.3 * (1 - tuck)], [hx * 0.8, hy - 0.2, hz - 0.15]], u => mix(1.05, 0.52, u), 7, { ...W1, id }); m.lathe && m.push().move(0, ny + 0.75, nz + 0.12).rotX(0.35 + bow * 0.6).lathe([[0.98, -0.14], [0.96, 0.14]], 7, { ...BAR, id }).pop(); } m.push().move(hx, 0, 0).rotY(0); m.push().move(0, hy, hz).rotY(turn + tuck * 2.4); head(m, 0, 0, bow * 0.9 + tuck * 0.5, false, tuck > 0.7); m.pop(); m.pop(); }
  m.pop();
}

// ══ ПОЧТА ИДЁТ ══ у каждой птицы — состояние и секунда, когда оно началось: in — летит сюда, sit — на краю, out — ушла дальше, perch — своя, сидит на краю, walk — своя, ходит, flee — сорвалась
const [FX, FZ] = POST.FROM, RIMR = DISH.RIM - 0.1, onRim = a => [Math.sin(a) * RIMR, HILL, Math.cos(a) * RIMR], HOME = Math.atan2(FX, FZ);   // HOME — угол края, обращённый к Сирии
// сколько пути осталось за r секунд до посадки: идёт ровно, последние SLOW секунд гасит ход
export const pathLeft = r => { const S = POST.SLOW, u = Math.min(1, r / S); return 9 * r + (POST.V - 9) * (S * (u ** 3 - u ** 4 / 2) + Math.max(0, r - S)); };
// снижается полого, у самого края ныряет чуть ниже и вздымается на него: так голубь и садится
function inAt(b, r) { const s = pathLeft(Math.max(0, r)), k = smooth(s / 260), w = b.seed * 34 * k + 7 * Math.sin(s * 0.013 + b.seed * 9) * smooth(s / 90), h = s * 0.092 + 0.05 * Math.max(0, s - 120) + 2.4 * smooth(s / 34) - 3.6 * Math.exp(-(((s - 15) / 9) ** 2)) * (b.then === 'walk' ? 0 : 1) + 2.2 * Math.sin(s * 0.017 + b.seed * 5) * smooth(s / 120); return [b.site[0] + FX * s - FZ * w, b.site[1] + h, b.site[2] + FZ * s + FX * w]; }
const away = t => 26 * t + POST.V * 0.75 * (t - 0.8 * (1 - Math.exp(-t / 0.8)));
function outAt(b, t) { const s = away(t), c = Math.cos(b.turn), q = Math.sin(b.turn), dx = -(FX * c - FZ * q), dz = -(FZ * c + FX * q); return [b.p0[0] + dx * s, b.p0[1] + 7 * (1 - Math.exp(-t / 0.35)) + 9 * t + 0.008 * s * t, b.p0[2] + dz * s]; }
// сорвалась: прочь и вверх. b.over — та, что бросилась прямо на странника: на миг её крылья закрывают блюдо. Кто просил меньше движения, тому она в лицо не летит — уходит вбок
export const SWAP = 0.17;
function fleeAt(b, t) {
  if (b.over) { const { e, D, side } = b.over, k = SWAP, q = [e[0] * 7.4, HILL - 1 + e[1] * 7.4, e[2] * 7.4], v = 92; if (t < k) { const u = t / k; return [0, 1, 2].map(i => herm(b.p0[i], [0, 34, 0][i], q[i], e[i] * v * 0.7 + [0, 8, 0][i], k, u)); } const r = t - k, s = v * r * (0.7 + 0.3 * Math.min(1, r * 3)), pass = smooth(s / Math.max(8, D - 8)); return [q[0] + e[0] * s + side[0] * 7 * pass, q[1] + e[1] * s * (1 - 0.5 * pass) + 13 * pass + 16 * r * smooth((r - 0.3) * 2), q[2] + e[2] * s + side[1] * 7 * pass]; }
  const s = 34 * t + 62 * Math.max(0, t - 0.35 * (1 - Math.exp(-t / 0.35))), h = 46 * t * Math.exp(-t * 0.55) + 13 * t; return [b.p0[0] + b.dir[0] * s, b.p0[1] + h, b.p0[2] + b.dir[1] * s];
}
const beat = (ph, A, up = 0.1, F = 0.4) => { const f = ph * TAU, sn = Math.sin(f); return { a: up + A * Math.cos(f), b: up + A * 1.15 * Math.cos(f - 0.7), fold: F * Math.max(0, -sn) }; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flying = b => b.st === 'in' || b.st === 'out' || b.st === 'flee';

// часы у почты свои: пока странника нет или открыта бумага, они стоят. Горка растёт только при нём: ближе NIGH единиц
const NIGH = 260;
function newPost(g, open) {
  const P = { T: 0, B: [], heap: DISH.START, pits: false, next: 0.7, n: 0, calm: 99, scare: -99, scraps: 9, pend: [], fell: [], due: [], spin: 0, flap: 0 }; for (let i = 0; i < POST.STAY; i++) { const b = settler(i); if (b.st === 'walk') b.p[1] = g(b.p[0], b.p[2]); P.B.push(b); }
  if (open) for (; P.next < POST.FAR / POST.V; P.next += POST.GAP * (0.78 + 0.44 * roll(P.n, 47))) launch(P, P.next); return P;                                 // странник застаёт почту на ходу
}
// свои: двое на краю, остальные ходят вокруг
function settler(i) { const rim = i < 2, a = rim ? HOME + (i ? 2.05 : 3.15) : i * 2.4 + 0.6, r = 10 + 9 * roll(i, 31), site = rim ? onRim(a) : [Math.sin(a) * r, 0, Math.cos(a) * r]; return { i, seed: roll(i, 33) * 2 - 1, st: rim ? 'perch' : 'walk', t0: 0, own: true, site, p: site.slice(), yaw: rim ? a + Math.PI + 0.5 * (roll(i, 34) - 0.5) : roll(i, 35) * TAU, ph: roll(i, 36), ang: rim ? a : null, way: null, rest: roll(i, 37) * 3, sleep: 0 }; }
function launch(P, at) { const i = P.n++, a = HOME + mix(-0.6, 1.15, roll(i, 51)); P.B.push({ i: 1000 + i, seed: roll(i, 52) * 2 - 1, st: 'in', at, t0: 0, cargo: true, site: onRim(a), ang: a, p: [9e3, 0, 9e3], yaw: 0, ph: roll(i, 53) }); }
// лишняя вишня: по горке к краю, через край, вниз — отскочила и легла. t — секунд с тех пор, как её вытолкнули
const FALL = { ROLL: 0.55, DROP: 0.5, HOP: 0.62 };
export function fallAt(q, t, g) {
  const c = Math.sin(q.a), s = Math.cos(q.a), { ROLL, DROP, HOP } = FALL, r1 = DISH.RIM + 0.5, lie = q.r, gy = g(c * lie, s * lie) + DISH.RC * 0.5; if (t < ROLL) { const u = t / ROLL, r = 2.4 + (r1 - 2.4) * u * u; return [c * r, HILL + 0.5 + 2.4 * (1 - u) * (1 - u) + (r > DISH.R ? 0.35 : 0), s * r]; }
  const v = 2 * (r1 - 2.4) / ROLL * 0.35, t1 = t - ROLL, r2 = r1 + v * DROP; if (t1 < DROP) { const u = t1 / DROP; return [c * (r1 + v * t1), mix(HILL + 0.85, gy, u * u), s * (r1 + v * t1)]; }
  const u = Math.min(1, (t1 - DROP) / HOP), r = mix(r2, lie, 1 - (1 - u) * (1 - u)); return [c * r, (u < 1 ? g(c * r, s * r) + DISH.RC * 0.5 : gy) + 3.2 * Math.abs(Math.sin(u * TAU)) * (1 - u) ** 1.6, s * r];
}

// шаг. E — странник в мерах вещи, g — земля, W — погода; отдаёт события звука
export function postStep(P, dt, E, g, W) {
  const ev = [], T = P.T += dt, d = Math.hypot(E.x, E.z), v = E.vel || 0, open = !W.night && !W.rain && !W.noon && !W.fire, tame = W.night ? 0.62 : 1;
  // пугает не даль, а резкость: крадёшься — подпустят к самому блюду
  const scared = W.fire || (v > 8 && d < (12 + 0.5 * v) * tame && !W.noon); P.calm = scared ? 0 : d > 190 || v <= 8 ? P.calm + dt : Math.max(0, P.calm - dt * 0.5);
  // ── сорвались ── все разом; на блюде — косточки, как только его закрыло крылом
  if (scared && T - P.scare > 1.5 && P.B.some(b => !flying(b) || (b.st === 'in' && b.at - T < 1.6))) {
    P.scare = T; const el = Math.hypot(E.x, E.y - HILL - 1.5, E.z) || 1, e = [E.x / el, (E.y - HILL - 1.5) / el, E.z / el], hl = Math.hypot(E.x, E.z) || 1, side = [-E.z / hl, E.x / hl]; let near = null, best = -9; for (const b of P.B) if (b.st === 'perch' || b.st === 'sit') { const q = (b.p[0] * E.x + b.p[2] * E.z) / hl; if (q > best) { best = q; near = b; } }
    for (const b of P.B) { if (b.st === 'out' || b.st === 'flee') continue; const air = b.st === 'in', late = air && b.at - T > 4.2, a = late ? Math.atan2(-FX, -FZ) + (roll(b.i, 41) < 0.5 ? 1 : -1) * (0.9 + 0.5 * roll(b.i, 42)) : Math.atan2(b.p[0] - E.x, b.p[2] - E.z) + 1.5 * (roll(b.i, 44) - 0.5);
      b.t0 = T + (b === near || late ? 0 : (W.calm ? 0.5 : 0.22) * roll(b.i, 43 + P.n)); b.p0 = b.p.slice(); b.cargo = b.cargo && air; b.dir = [Math.sin(a), Math.cos(a)]; b.over = b === near ? { e, D: W.calm ? 14 : el, side: roll(P.n, 45) < 0.5 ? side : side.map(q => -q) } : null; b.st = 'flee'; b.own = false; b.sleep = 0; b.down = undefined; }
    ev.push(['burst']); P.n++; P.next = Infinity; P.back = true;
  }
  if (T - P.scare >= SWAP && T - P.scare < SWAP + 1 && P.heap > 0 && P.back) { P.pits = true; P.heap = 0; for (const q of P.fell) q.pit = true; ev.push(['pits']); }
  // ── снова тихо ── сперва возвращаются свои — и ночью, и в дождь; следом, если день и сухо, пошла почта
  if (P.back && P.calm > POST.CALM && !W.noon) { P.back = false; P.next = T + 6.4; const have = P.B.filter(b => b.own).length; for (let i = have; i < POST.STAY; i++) { const q = settler(i), b = { ...q, st: 'in', at: T + 4.2 + (i - have) * 0.55 + 0.3 * roll(i, 46), cargo: false, then: q.st, i: 100 + i + P.n * 10 }; if (q.st === 'walk') b.site[1] = g(b.site[0], b.site[2]); P.B.push(b); } }
  if (open && P.next < T + POST.FAR / POST.V) { launch(P, Math.max(P.next, T + 4)); P.next = Math.max(P.next, T + 4) + POST.GAP * (0.78 + 0.44 * roll(P.n, 47)); }
  else if (!open && P.next !== Infinity) P.next = Math.max(P.next, T + POST.FAR / POST.V + 1);
  for (const b of P.B) {
    if (b.st === 'in') { const r = b.at - T; b.p = inAt(b, r); if (r <= 0) { b.p = b.site.slice(); b.st = b.then || 'sit'; b.t0 = b.down = T; b.yaw = b.then === 'walk' ? Math.atan2(-FX, -FZ) : Math.atan2(-b.site[0], -b.site[2]); b.rest = 1 + 2 * roll(b.i, 48); ev.push(['land', b.p, b.st !== 'walk']); if (b.st !== 'walk') for (const c of P.B) if (c !== b && (c.st === 'sit' || c.st === 'perch') && Math.abs(wrap(c.ang - b.ang)) < 0.46) c.jolt = T; } }
    else if (b.st === 'sit') { const t = T - b.t0; if (b.cargo && t > 0.72) { b.cargo = false; if (P.heap >= DISH.N && P.fell.length < 14 && d < NIGH) P.fell.push({ t0: T, a: b.ang + Math.PI + 1.6 * (roll(b.i, 54) - 0.5), r: 13 + 7 * roll(b.i, 55), pit: false }); if (d < NIGH) P.heap = Math.min(DISH.N, P.heap + DISH.EACH); P.scraps = Math.min(16, P.scraps + 1); P.pend.push([T, b.site]); ev.push(['drop', b.p]); } if (t > POST.SIT + 0.5 * roll(b.i, 49)) { b.st = 'out'; b.t0 = T; b.p0 = b.p.slice(); b.turn = 0.5 * b.seed; ev.push(['off', b.p]); } }
    else if (b.st === 'out') b.p = outAt(b, T - b.t0);
    else if (b.st === 'flee') { if (T >= b.t0) { b.p = fleeAt(b, T - b.t0); const y = g(cl(b.p[0], -200, 200), cl(b.p[2], -200, 200)) + 2; if (b.p[1] < y && !b.over) b.p[1] = y; } }
    else if (b.st === 'walk') stroll(P, b, dt, E, g, W);
    const want = (W.night ? 1 : W.rain ? 0.35 : 0) * (b.st === 'perch' || b.st === 'walk' ? 1 : 0); b.sleep = (b.sleep || 0) + cl(want - (b.sleep || 0), -dt * 1.5, dt * 0.4);
  }
  // на краю тесно — раздвигаются
  const rim = P.B.filter(b => b.st === 'sit' || b.st === 'perch'); for (let i = 0; i < rim.length; i++) for (let j = i + 1; j < rim.length; j++) { const w = wrap(rim[i].ang - rim[j].ang), over = 0.46 - Math.abs(w); if (over > 0) for (const [c, s] of [[rim[i], 1], [rim[j], -1]]) { const k = s * (w < 0 ? -1 : 1) * over * 0.5 * Math.min(1, dt * 9); c.ang += k; c.yaw += k; c.p = onRim(c.ang); } }
  P.B = P.B.filter(b => !((b.st === 'out' || b.st === 'flee') && T - b.t0 > 10)); P.pend = P.pend.filter(q => T - q[0] < 2.6);
  return ev;
}
// ходит: клюёт, оглядывается; упала вишня — бежит к ней; к кому близко — отходит, но не летит
function stroll(P, b, dt, E, g, W) {
  const T = P.T; if (W.noon || b.sleep > 0.5) return; b.rest -= dt; const ex = b.p[0] - E.x, ez = b.p[2] - E.z, ed = Math.hypot(ex, ez), shy = ed < 15; b.peck = Math.max(0, (b.peck || 0) - dt); b.go = b.go || 0;
  const eat = b.eat && !b.eat.pit && P.fell.includes(b.eat) ? b.eat : (b.eat = null); if (!eat && !shy && !W.rain && !b.peck) for (const q of P.fell) if (!q.pit && !q.by && T - q.t0 > 0.9) { q.by = b; b.eat = q; b.way = null; b.rest = 0; break; }
  if (shy) { const l = ed || 1; b.way = [b.p[0] + ex / l * 9, b.p[2] + ez / l * 9]; b.rest = 0; if (b.eat) { b.eat.by = null; b.eat = null; } }
  else if (b.eat) { const x = Math.sin(b.eat.a) * b.eat.r, z = Math.cos(b.eat.a) * b.eat.r, l = Math.hypot(x - b.p[0], z - b.p[2]); if (b.peck) { if (b.peck < 0.25) { b.eat.pit = true; b.eat = null; } } else if (l < 4.3) { b.peck = 0.9; b.way = null; } else b.way = [x, z]; }
  else if (!b.way && b.rest <= 0) { const k = Math.floor(T * 1.7) + b.i * 13, a = roll(k, 61) * TAU, r = W.rain ? 7 + 1.3 * roll(k, 62) : 9 + 14 * roll(k, 62); if (roll(k, 63) < 0.55 && !W.rain) { b.peck = 0.9; b.rest = 1 + 1.4 * roll(k, 64); } else b.way = [Math.sin(a) * r, Math.cos(a) * r]; }
  if (b.way && !b.peck) { const dx = b.way[0] - b.p[0], dz = b.way[1] - b.p[2], l = Math.hypot(dx, dz), sp = shy || b.eat ? 15 : 7.5; b.yaw += cl(wrap(Math.atan2(dx, dz) - b.yaw), -dt * 6, dt * 6); if (l < 1.2) { b.way = null; b.rest = W.rain ? 5 : 0.5 + 2.4 * roll(Math.floor(T * 3) + b.i, 65); } b.go += (sp * Math.max(0, Math.cos(wrap(Math.atan2(dx, dz) - b.yaw))) - b.go) * Math.min(1, dt * 8); } else b.go += -b.go * Math.min(1, dt * 9);
  b.p[0] += Math.sin(b.yaw) * b.go * dt; b.p[2] += Math.cos(b.yaw) * b.go * dt; const r = Math.hypot(b.p[0], b.p[2]), r0 = W.rain ? 6.6 : 8.6; if (r < r0) { b.p[0] *= r0 / (r || 1); b.p[2] *= r0 / (r || 1); } if (r > 34) b.way = [b.p[0] * 0.4, b.p[2] * 0.4]; b.p[1] = g(b.p[0], b.p[2]); b.ph += dt * b.go / 3.1;
}
const bobOf = ph => { const u = ph - Math.floor(ph); return u < 0.62 ? mix(0.5, -0.3, u / 0.62) : mix(-0.3, 0.5, smooth((u - 0.62) / 0.38)); };

// ── рисует ── вблизи — птица целиком, дальше — попроще, совсем вдали — взмах. Чем дальше, тем крупнее (втрое за восемьсот единиц): иначе нитку в небе не увидеть
const LOD = { NEAR: 44, FAR: 230 };
export function postDraw(m, P, E, W) {
  const now = P.T; for (const b of P.B) {
    if (b.st === 'flee' && now < b.t0) { m.push().move(...b.p).rotY(b.yaw); stander(m, { bow: -0.1 }, Math.hypot(b.p[0] - E.x, b.p[2] - E.z) > LOD.NEAR); m.pop(); continue; }
    const [x, y, z] = b.p, D = Math.hypot(x - E.x, y - E.y, z - E.z), far = D > LOD.NEAR, big = 1 + 2 * cl((D - 130) / 720); if (D > 2300) continue;
    if (flying(b)) {
      const e = 0.05, at = q => (b.st === 'in' ? inAt(b, b.at - q) : b.st === 'out' ? outAt(b, q - b.t0) : fleeAt(b, q - b.t0)), A = at(now - e), B = b.st === 'in' && b.at - now < e ? b.p : at(now + e), vx = B[0] - A[0], vy = B[1] - A[1], vz = B[2] - A[2], sp = Math.hypot(vx, vz), yaw = Math.atan2(vx, vz), t = now - b.t0, r = b.at - now;
      // посадка: хвост веером, лапы вперёд, крылья бьют поперёк хода, тело встаёт; взлёт — наоборот. Перед посадкой — планирует
      const land = b.st === 'in' ? smooth(1 - r / 0.75) : 0, rise = b.st === 'in' ? 0 : 1 - smooth(t / 0.58), hard = Math.max(land, rise), F = W.calm ? 5 : mix(6.1, 9.2, hard), glide = b.st === 'in' && r > 0.75 && r < 2.6 ? smooth(1 - Math.abs(r - 1.65) / 0.95) : 0, w = beat(now * F + b.ph, mix(0.86, 1.25, hard), mix(0.1, 0.28, hard), 0.42), L = { a: mix(w.a, 0.3, glide), b: mix(w.b, 0.12, glide), fold: w.fold * (1 - glide) };
      const face = b.over && t < SWAP + 0.07; if (face && t > SWAP - 0.09) Object.assign(L, { a: 0.06, b: 0.02, fold: 0 }); const pitch = b.over ? mix(1.35, 0.2, smooth((t - 0.16) / 0.5)) : mix(cl(Math.atan2(vy, Math.max(0.5, sp)) * 0.7, -0.5, 0.9) + 0.06, 1.12, hard), bank = b.st === 'in' && r < 3 ? 0.16 * Math.sin(now * 3 + b.seed * 7) * (1 - land) : 0.1 * Math.sin(now * 1.9 + b.seed * 9);
      m.push().move(x, y + mix(0, 2.2, land), z).rotY(face ? Math.atan2(E.x - x, E.z - z) : yaw).rotX(-pitch).rotZ(bank); if (big > 1.001) m.scale(big); if (D > LOD.FAR) speck(m, L, !!b.cargo); else flyer(m, { L, fan: mix(0.2, 0.95, hard), up: -0.3 * hard, legs: b.st === 'in' ? hard : hard * 0.6, cargo: !!b.cargo }, far); m.pop(); continue;
    }
    // стоит, ходит, сидит
    const t = now - b.t0, sit = b.st === 'sit', dn = b.down === undefined ? 9 : now - b.down, jt = b.jolt === undefined ? 9 : now - b.jolt, open = Math.max(dn < 0.5 ? 1 - smooth((dn - 0.12) / 0.34) : 0, jt < 0.45 ? 0.75 * Math.sin(jt / 0.45 * Math.PI) : 0), still = b.sleep > 0.3 || W.noon, look = Math.floor(now * 1.9 + b.ph * 7), turn = still ? 0 : 0.95 * (roll(look, b.i + 3) - 0.5) * 2 * smooth((now * 1.9 + b.ph * 7 - look) * 5), pk = b.peck > 0 ? Math.sin(cl((0.9 - b.peck) / 0.9) * Math.PI * 3) ** 2 : 0;
    const bow = sit ? 1.05 * Math.sin(cl((t - 0.42) / 0.62) * Math.PI) - 0.75 * open : pk * 1.25 - 0.75 * open, go = (b.go || 0) / 7.5; m.push().move(x, y, z).rotY(b.yaw);
    stander(m, { bow, bob: go > 0.1 ? bobOf(b.ph * 2) * Math.min(1, go) : still ? 0 : 0.04 * Math.sin(now * 2 + b.i), tuck: smooth(b.sleep || 0), puff: 0.9 * (b.sleep || 0), turn: go > 0.2 ? 0 : turn, step: go > 0.1 ? Math.sin(b.ph * TAU) * Math.min(1, go) : 0, wings: open > 0.03 ? beat(now * 9.2 + b.ph, 0.9 * open, 0.35, 0.3 + 0.6 * (1 - open)) : null }, far); m.pop();
  }
}
// бумажки у подножия: по одной на прилетевшего. Ветер их шевелит, взлёт — поднимает
function litter(m, P, tk, E, g) {
  const now = P.T, gust = Math.max(0, 1 - (now - P.scare) / 1.6) * smooth((now - P.scare) / 0.25), id = m.id(); for (let i = 0; i < P.scraps; i++) { const a = i * 2.4 + 1, r = 7 + 9 * roll(i, 71), x = Math.sin(a) * r, z = Math.cos(a) * r, h = gust * (2 + 3 * roll(i, 72)) + 0.12, w = 0.12 * (E.wind || 0) * Math.sin(tk * 0.09 + i * 2); m.push().move(x + gust * 2 * Math.sin(i), g(x, z) + h, z + gust * 2 * Math.cos(i)).rotY(i * 1.7 + gust * 3).rotZ(w + gust * 1.5 * Math.sin(tk * 0.2 + i)); m.tri([-0.9, 0.05, 0.5], [0.2, 0.42, 0.8], [0.1, 0.1, -0.7], { ...PAPER, id }); m.tri([0.2, 0.42, 0.8], [0.95, 0.12, -0.2], [0.1, 0.1, -0.7], { ...T(0.7), id }); m.tri([-0.9, 0.05, 0.5], [0.1, 0.1, -0.7], [-0.7, 0.3, -0.6], { ...T(0.8), id }); m.pop(); }
  // только что развернул: бумажка кружит вниз
  for (const [t0, site] of P.pend) { const u = (now - t0) / 2.6, y = mix(HILL, g(site[0] * 1.5, site[2] * 1.5), u), s = 1.3 + 2.2 * u; m.push().move(site[0] * (1 + 0.45 * u) + s * Math.sin(u * 9), y, site[2] * (1 + 0.45 * u) + s * Math.cos(u * 7)).rotY(u * 5).rotZ(Math.sin(u * 11)); m.quad([-0.7, 0, 0.6], [0.7, 0.2, 0.6], [0.7, 0, -0.6], [-0.7, 0.2, -0.6], { ...PAPER, id: m.id() }); m.pop(); }
  // упавшие вишни: катятся, лежат, съедены
  const e = [E.x, E.y, E.z]; for (const q of P.fell) { const c = fallAt(q, now - q.t0, g), far = Math.hypot(c[0] - E.x, c[2] - E.z) > 70; if (far) { if (!q.pit) { m.push().move(...c); berry(m, DISH.RC, true); m.pop(); } } else if (q.pit) stone(m, c, e, 3); else { cherry(m, c, e); if (now - q.t0 > 1.7) { m.push().move(...c); stem(m, q.a, 1.4); m.pop(); } } }
}

// последняя косточка докатывается по блюду: всё чаще и тише; когти по краю; ягоды — в горку
const SPIN = [1.5, b => { let t = 0.01, d = 0.2, a = 1; for (let i = 0; i < 17 && t < 1.4; i++) { const k = b.R(0.94, 1.07); b.hit(a * b.R(0.75, 1), BODY.tin.map(([f, v, q]) => [f * 1.7 * k, v, q * 0.5]), 0.6, t).grit(a * 0.4, 3, 2600, 7000, 0.5, 0.012, t); t += d; d = Math.max(0.026, d * 0.8) * b.R(0.9, 1.1); a *= 0.86; } }], CLAW = [0.2, b => { for (const [t, a] of [[0, 1], [b.R(0.05, 0.075), 0.7]]) b.grit(a, 6, 2300, 7200, 0.5, 0.03, t).hit(a * 0.45, BODY.tin.map(([f, v, q]) => [f * 1.35, v, q * 0.6]), 0.7, t); }], PLOP = [0.2, b => { for (const [t, a] of [[0, 1], [0.055, 0.7], [0.1, 0.45]]) b.hit(a, BODY.clay.map(([f, v, q]) => [f * 1.9, v, q * 0.7]), 4, t).hiss(a * 0.16, 260, 1700, 0.018, t); }];
export function livePost(m, tk, E, g, mem) {
  const dt = mem.tk === undefined || E.paper ? 0 : cl((tk - mem.tk) / 60, 0, 0.12); mem.tk = tk; const sun = E.sky ? E.sky.sun : 0.5, W = { night: !!(E.sky && E.sky.night) || sun < 0.04, rain: AIR.rain > 0.2, noon: AIR.noon > 0.12, calm: !!E.calm, fire: (E.due ?? Infinity) < LEAVE }, P = mem.P ||= newPost(g, !W.night && !W.rain && !W.noon);
  const ev = E.paper ? [] : postStep(P, dt, E, g, W), now = P.T, e = [E.x, E.y, E.z], far = Math.hypot(E.x, E.z) > 62; if (P.pits && !far) pits(m, e); heap(m, P.heap, far ? null : e); litter(m, P, tk, E, g); postDraw(m, P, E, W);
  // ── слышно ──
  if (E.paper) return; const flap = p => { const h = hear(E, p[0], p[2], 400); if (h) post('wings', { d: Math.hypot(h.d, p[1] - E.y), pan: h.pan, back: h.back }); };
  for (const [k, p, rim] of ev) { if (k === 'land' && rim) sound(E, 'ch-claw', CLAW, p[0], p[2], { lv: 0.015, rate: 0.94 + 0.14 * roll(P.n, 81) }); else if (k === 'drop') sound(E, 'ch-plop', PLOP, 0, 0, { lv: 0.03, rate: 0.92 + 0.18 * roll(P.n, 82) }); else if (k === 'burst') P.due = Array.from({ length: 9 }, (_, i) => [now + 0.05 * i + 0.09 * roll(i, 83), i]); else if (k === 'pits') P.spin = now + 1.15; }
  if (P.due.length) P.due = P.due.filter(([t, i]) => { if (t > now) return true; flap([4 * Math.sin(i * 2), HILL, 4 * Math.cos(i * 2)]); return false; }); if (P.spin && now >= P.spin) { P.spin = 0; sound(E, 'ch-spin', SPIN, 0, 0, { lv: 0.024 }); }
  // крылья слышно, когда садится, снимается или срывается; ровный ход в небе — беззвучен
  if (now >= P.flap) { let best = null, bd = 130; for (const b of P.B) if (flying(b) && now >= b.t0 && (b.st === 'in' ? b.at - now < 0.85 : now - b.t0 < (b.st === 'out' ? 1.1 : 2.6))) { const q = Math.hypot(b.p[0] - E.x, b.p[1] - E.y, b.p[2] - E.z); if (q < bd) { bd = q; best = b; } } P.flap = now + (best ? 0.15 + 0.03 * roll(P.n, Math.floor(now * 7)) : 0.1); if (best) flap(best.p); }
}

// крупа у подножия — чтобы свои не скучали; сгорит вместе с бумажками
export function buildCrumbs(m, g) { const id = m.id(), o = T(0.8, { emis: 0.15, id }); for (let i = 0; i < 36; i++) { const a = i * 2.399, r = 8 + 12 * roll(i, 91), x = Math.sin(a) * r, z = Math.cos(a) * r, y = g(x, z) + 0.08; m.quad([x - 0.16, y, z], [x, y, z + 0.16], [x + 0.16, y, z], [x, y, z - 0.16], o); } return m; }
export const ROWS = [
  ['path_cherries', DISH.AT, { stone: true }, buildStand, 1, [0, 0], [[0, 0, 11.5]], [-46, 46, -46, 46], { clears: [[-140, -36, -66, 66]], view: [70, 0] }],
  ['path_cherries_post', DISH.AT, { of: 'path_cherries' }, buildCrumbs, 1, [0, 0], [], null, { live: livePost, lives: [], own: d => (d < 900 ? 0 : d < 1900 ? 2 : 120) }],
];
export const KEYS = [];
export const _birds = { flyer, stander };
