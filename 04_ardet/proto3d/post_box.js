// ═══════════════════════════════════════
// ПИСЬМА ДОМА — «недоставленных не бывает» (post.js): прочитанное и пропущенное ждёт у двери, в почтовом ящике (town.js buildMailbox, в развалинах — ruin_home.js buildRuinMailbox).
// Девять вещей, у каждой своё место вокруг ящика, без ярлыков: письмо узнают по тому, чем оно пришло. Вместе — натюрморт: наверху лежит, стоит и торчит, из щели свисает, на углах
// висит, у подножия прислонено. Место от соседей не зависит: сколько бы писем ни было и каких — ничего не висит в воздухе.
//   Оси — ящика: ноль — подошва столбика, z — к смотрящему; крышка — на LID, лицо ящика — на FACE. После пожара каждая вещь — как её материал (burntLetters).
// Чистый модуль. Ящик собирается один раз, на сборке мира: на глазах в нём ничего не прибавляется.
// ═══════════════════════════════════════
import { T, BONE, NIGHT, RED_S, hh } from './inks.js';
import { MOSSY } from './ruinkit.js';
import { boule, BALL } from './post_cat.js';
import { carton } from './post_sonde.js';

const TAU = Math.PI * 2, LID = 18.3, FACE = 2.6, FLAT = () => 0;
const PAPER = T(0.92), REED = T(0.8), ROPE = T(0.84), TAR = T(0.07), WIRE = T(0.03), mix = (a, b, k) => a + (b - a) * k;
const wire = (m, pts, r, ink, n = 4) => m.tube(pts, r, n, ink);
const hoop = (x, r, n = 12) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, q = typeof r === 'function' ? r(k) : r; return [typeof x === 'function' ? x(k) : x, Math.cos(a) * q, Math.sin(a) * q]; });     // кольцо вокруг оси x: сверху — вперёд
const table = q => u => { for (let i = 1; i < q.length; i++) if (u <= q[i][0]) return mix(q[i - 1][1], q[i][1], (u - q[i - 1][0]) / (q[i][0] - q[i - 1][0])); return q[q.length - 1][1]; };

// 1 · трубка папируса: лежит вдоль крышки, концы свисают, из них торчит волокно; перевязана жгутом, на жгуте — глина
function reed(m, ink, edge, hair, dent = 0) {
  const L = 11.6, r = 1, id = m.id(), o = { ...ink, id }, R = (q, s) => k => r * q * (1 - dent * hh(k, s, 5));
  m.loft([hoop(k => -L / 2 - hh(k, 1, 1) * 0.6, R(1.02, 1)), hoop(-L / 2 + 0.7, R(1, 1)), hoop(-1.4, R(0.95, 2)), hoop(1.8, R(0.98, 3)), hoop(L / 2 - 0.7, R(1, 4)), hoop(k => L / 2 + hh(k, 2, 1) * 0.6, R(1.05, 4))], { ...o, hatch: 'along' });
  for (const s of [-1, 1]) {
    const x = s * (L / 2 - 0.2), face = q => (s > 0 ? hoop(x + s * q[1], r * q[0]) : hoop(x + s * q[1], r * q[0]).reverse()); m.poly(face([0.96, 0]), { ...NIGHT, id: m.id() }); m.poly(face([0.66, 0.1]), { ...edge, id: m.id() }); m.poly(face([0.44, 0.14]), { ...NIGHT, id: m.id() });   // торец: виток в витке
    for (let k = 0; k < 11; k++) { const a = (k + hh(k, s, 1)) / 11 * TAU, l = (0.5 + hh(k, s, 4) * 1.4) * hair, b = (hh(k, s, 6) - 0.35) * 0.6, c = Math.cos(a), d = Math.sin(a), w = 0.09; m.quad([x, c * r - w * d, d * r + w * c], [x, c * r + w * d, d * r - w * c], [x + s * l, c * (r + b) + 0.04, d * (r + b)], [x + s * l, c * (r + b) - 0.04, d * (r + b)], o); }
  }
  { const e = m.id(), at = (x, a) => [x, Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05)], lip = i => 0.62 + (hh(i, 7, 2) - 0.5) * 0.24; for (let k = 0; k < 9; k++) { const x0 = -L / 2 + 0.2 + k * 1.24, x1 = x0 + 1.24; m.quad(at(x0, lip(k)), at(x0, 1.35), at(x1, 1.35), at(x1, lip(k + 1)), { ...edge, id: e }); } }   // край листа на трубке
  for (const x of [-2.75, -2.35]) m.loft([hoop(x, r * 1.1), hoop(x + 0.2, r * 1.1)], { ...NIGHT, id: m.id() });
  m.push().move(-2.45, 0.72, 0.92).rotX(0.8).rotY(0.3); m.taper(-0.72, -0.62, 0.72, 0.62, -0.2, -0.5, -0.42, 0.46, 0.5, 0.42, T(0.2)); m.pop();
}
function papyrus(m) { m.push().move(-1, LID + 1, -1.45).rotY(-0.05); reed(m, REED, T(0.9), 1); m.pop(); }
// 2 · крохотный листок свёрнут вокруг пера; перо воткнуто в щель крышки
function feather(m) {
  const P = [[-2.9, LID - 0.1, 0.9], [-3.05, LID + 1.8, 0.86], [-3.4, LID + 3.8, 0.7], [-4.1, LID + 5.9, 0.5], [-5.1, LID + 7.6, 0.3]], H = table([[0, 0.1], [0.1, 0.5], [0.34, 0.95], [0.66, 0.9], [0.88, 0.52], [1, 0.05]]);
  m.leaf(P.slice(1), u => H(u) * (1 - 0.22 * hh(Math.round(u * 30), 3, 1)), [1, 0.25, 0], [0, 0, 1], { fine: 5, fold: 0.3, id: m.id(), ...T(0.66), inks: (k, j) => (j === 5 || j === 6 || j === 9 ? NIGHT : T(0.66)) });
  wire(m, P.map(([x, y, z]) => [x, y, z + 0.16]), u => 0.1 * (1 - 0.7 * u), { ...NIGHT, id: m.id() });
  const q = m.id(); m.tube([P[0], [-2.98, LID + 0.95, 0.88], [-3.08, LID + 1.95, 0.86]], 0.4, 9, { ...PAPER, id: q, cap: true, hatch: 'along' }); m.quad([-2.98, LID, 1.31], [-2.86, LID, 1.32], [-3.02, LID + 1.92, 1.28], [-3.14, LID + 1.92, 1.25], { ...NIGHT, id: q });
}
// 3 · просмолённый пакет: на верёвке через край крышки, отвесно; перевязан крестом
function packet(m) {
  const top = 10.4, h = 4.8, W = table([[0, 1.72], [0.08, 1.9], [0.5, 2], [0.92, 1.9], [1, 1.66]]), D = table([[0, 0.42], [0.1, 0.72], [0.5, 0.86], [0.9, 0.72], [1, 0.42]]), sec = (v, k) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, s = Math.sin(a), c = Math.cos(a), p = q => Math.sign(q) * Math.abs(q) ** 0.3; return [p(s) * W(v) * k, v * h, p(c) * D(v) * k]; });
  m.push().move(6.5, top - h, 0.5).rotY(1.42).rotX(0.04); m.loft([0, 0.08, 0.3, 0.7, 0.92, 1].map(v => sec(v, 1)), { ...TAR, id: m.id(), cap: 'ab' });
  const rope = { ...ROPE, id: m.id() }, V = 0.56; for (const s of [-1, 1]) wire(m, [[0, 0, 0], ...[0, 0.1, 0.5, 0.9, 1].map(v => [0, v * h, s * (D(v) + 0.1)]), [0, h + 0.08, 0]], 0.16, rope); wire(m, [...sec(V, 1.08), sec(V, 1.08)[0]], 0.16, rope);
  m.push().move(0, h * V, D(V) + 0.24); m.box(-0.36, -0.32, -0.16, 0.36, 0.3, 0.2, rope); wire(m, [[0.1, 0, 0.1], [0.7, -0.4, 0.3], [0.95, -1.3, 0.16]], 0.11, rope); wire(m, [[-0.1, 0, 0.1], [-0.62, -0.6, 0.3], [-0.6, -1.5, 0.2]], 0.11, rope); m.pop();
  { const o = { ...T(0.55), id: m.id() }; m.quad([-1.7, h * 0.93, 0.62], [-0.4, h * 0.95, 0.66], [-0.4, h * 0.985, 0.6], [-1.6, h * 0.97, 0.56], o); m.quad([1.62, h * 0.7, 0.66], [1.74, h * 0.7, 0.64], [1.72, h * 0.88, 0.6], [1.6, h * 0.88, 0.62], o); }                                          // смола блестит
  m.pop(); wire(m, [[6.5, top - 0.1, 0.5], [6.1, 14, 0.44], [5.6, LID - 0.1, 0.36], [5.2, LID + 0.14, 0.3], [2.6, LID + 0.14, -2.2], [2.5, LID - 0.4, -2.75], [2.5, 13, -2.8]], 0.15, { ...ROPE, id: m.id() });
}
// 4 · письмо, сложенное само в себя: стоит домиком, клапан углом, на клапане сломанный сургуч
function folded(m) {
  const w = 2.25, h = 3.1, a = 0.4; m.push().move(0.95, LID, 0.6).rotY(-0.1); const y = h * Math.cos(a), z = h * Math.sin(a), id = m.id();
  m.quad([-w, 0, z], [w, 0, z], [w, y, 0], [-w, y, 0], { ...PAPER, id }); m.quad([w, 0, -z * 0.8], [-w, 0, -z * 0.8], [-w, y, 0], [w, y, 0], { ...T(0.8), id: m.id() });
  m.push().move(0, y, 0).rotX(-a);                                                             // лицо: вниз по листу — минус y, наружу — z
  m.poly([[-w, 0, 0.05], [w, 0, 0.05], [0.25, -1.95, 0.16], [-0.25, -1.95, 0.16]].reverse(), { ...PAPER, id: m.id() }); for (const s of [-1, 1]) m.quad([s * w, -h, 0.03], [s * w * 0.95, -h, 0.03], [s * 0.42, -1.62, 0.03], [s * 0.5, -1.55, 0.03], { ...NIGHT, id });
  for (const s of [-1, 1]) { const o = { ...RED_S, id: m.id() }, c = [[0.08, -0.62], [0.42, -0.5], [0.66, -0.2], [0.7, 0.14], [0.5, 0.46], [0.16, 0.6], [0.3, 0.26], [0.1, 0.02], [0.26, -0.28]].map(([u, v]) => [s * u, -1.9 + v]), F = c.map(([u, v]) => [u, v, 0.34]); m.poly(s > 0 ? F : F.slice().reverse(), o); for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; m.quad([p[0], p[1], 0.12], [q[0], q[1], 0.12], [q[0], q[1], 0.34], [p[0], p[1], 0.34], o); } }
  m.pop(); m.pop();
}
// 5 · цинковый шар с лопастями: лежит у столбика слева, крышка отошла, пачка — к смотрящему. Кто его сюда докатил, известно
function ball(m, g) { m.push().move(-5.7, g(-5.7, 2.6) + BALL.R - 0.12, 2.6).rotY(-0.95).rotX(0.5); boule(m); m.pop(); }
// 6 · листовка: засунута в щель боком, свисает, нижний угол отогнуло ветром
function leaflet(m) {
  const id = m.id(), W = 3.5, F = 0.2, Z = table([[0, 2.62], [0.12, 3.05], [0.3, 3.5], [0.62, 3.55], [1, 3.35]]), Y = table([[0, 15.05], [0.12, 15.1], [0.3, 14.6], [0.62, 13], [1, 11]]);
  const P = (u, v, n = 0) => { const k = (u - 0.5) * W, c = Math.max(0, u - 0.45) * Math.max(0, v - 0.5) * 4.4; return [2 + k * Math.cos(F) - (15 - Y(v)) * 0.16, Y(v) + k * Math.sin(F) * 0.7 + c * 0.35, Z(v) + c + n]; }, bar = (u0, u1, v0, v1, ink) => { for (let i = 0; i < 4; i++) { const a = mix(u0, u1, i / 4), b = mix(u0, u1, (i + 1) / 4); m.quad(P(a, v1, 0.05), P(b, v1, 0.05), P(b, v0, 0.05), P(a, v0, 0.05), { ...ink, id }); } };
  m.loft(Array.from({ length: 9 }, (_, j) => Array.from({ length: 6 }, (_, i) => P(i / 5, 1 - j / 8))), { ...PAPER, id, open: true });
  bar(0.08, 0.92, 0.3, 0.38, NIGHT); bar(0.1, 0.94, 0.4, 0.425, RED_S); for (let k = 0; k < 6; k++) bar(0.1, k === 5 ? 0.5 : 0.9, 0.48 + k * 0.075, 0.505 + k * 0.075, NIGHT);
}
// 7 · та самая белая коробка, на боку, как легла в поле, и рядом смотанная кольцом тесьма: тот, кто принёс, свернул её аккуратно. Ни антенны, ни катушки
function sonde(m, g) {
  m.push().move(6.5, g(6.5, 2.9) + 1.72, 2.9).rotY(0.42).rotZ(Math.PI / 2); carton(m, 1.75, 2.45, 1.7, true);
  { const o = { ...NIGHT, id: m.id() }, X = 1.82, Y = 2.52, Z = 1.77; m.tube([[-X, -Y, 0.12], [-X, Y, -0.1], [X, Y, 0.08], [X, -Y, -0.06], [-X, -Y, 0.12]], 0.09, 3, o); m.tube([[-X, 0.2, -Z], [X, 0.34, -Z], [X, 0.2, Z], [-X, 0.3, Z], [-X, 0.2, -Z]], 0.09, 3, o); } m.pop();
  const id = m.id(), N = 30, P = k => { const a = k / 10 * TAU + 0.5, r = 1.35 + 0.16 * Math.sin(k * 0.7), x = 3.1 + Math.sin(a) * r, z = 4.9 + Math.cos(a) * r * 0.8; return [x, g(x, z) + 0.1 + k * 0.035, z]; };
  for (let k = 0; k < N; k++) { const a = P(k), b = P(k + 1), up = q => [q[0], q[1] + 0.42, q[2]]; m.quad(a, b, up(b), up(a), { ...BONE, id, hatch: 'along' }); m.quad(b, a, up(a), up(b), { ...T(0.62), id }); }
  { const a = P(N), id2 = m.id(); m.quad(a, [a[0] + 1.6, g(a[0] + 1.6, a[2] + 0.5) + 0.1, a[2] + 0.5], [a[0] + 1.6, g(a[0] + 1.6, a[2] + 0.5) + 0.16, a[2] + 0.1], [a[0], a[1] + 0.42, a[2]], { ...BONE, id: id2 }); }
}
// 8 · чёрная плитка: прислонена к столбику; у нижнего угла уже капля мха
function slab(m, g) {
  m.push().move(-1.75, g(-1.75, 3) - 0.1, 3).rotY(0.14).rotX(-0.31); const w = 1.65, h = 6.8, d = 0.2; m.box(-w, 0, -d, w, h, d, { ...T(0.5), skip: 'f' }); const id = m.id(); m.quad([-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d], { ...NIGHT, id });
  const o = { ...BONE, id }, z = d + 0.03; m.quad([-0.45, h - 0.42, z], [0.45, h - 0.42, z], [0.45, h - 0.3, z], [-0.45, h - 0.3, z], o); m.quad([-0.7, 0.3, z], [0.7, 0.3, z], [0.7, 0.42, z], [-0.7, 0.42, z], o);
  for (const [a, b, c] of [[[1.6, h - 0.5], [0.5, h - 1.5], [-0.3, h - 2.7]], [[1.6, h - 0.5], [1, h - 1.9], [0.8, h - 3.4]], [[1.6, h - 0.5], [0.3, h - 0.8], [-0.9, h - 1.2]]]) for (const [p, q] of [[a, b], [b, c]]) { const n = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[1] - p[1]) / n * 0.045, v = -(q[0] - p[0]) / n * 0.045; m.quad([p[0] - u, p[1] - v, z], [p[0] + u, p[1] + v, z], [q[0] + u, q[1] + v, z], [q[0] - u, q[1] - v, z], o); }
  tuft(m, -1.05, 0.35, d, 0.95); m.pop();
}
// капля мха: печатается, как на развалинах (ruinkit.js MOSSY), — растром без линии по краю; на чёрном стекле он светлее
function tuft(m, x, y, z, r) {
  const o = { ...MOSSY, tone: 0.42, emis: 0.09, id: m.id() }, P = (k, q, h) => { const a = k / 9 * TAU, s = r * q * (0.78 + 0.44 * hh(k, 5, 3)); return [x + Math.cos(a) * s, y + Math.sin(a) * s * 0.7, z + h * r]; }; for (let k = 0; k < 9; k++) { m.quad(P(k, 1, 0), P((k + 1) % 9, 1, 0), P((k + 1) % 9, 0.66, 0.34), P(k, 0.66, 0.34), o); m.tri(P(k, 0.66, 0.34), P((k + 1) % 9, 0.66, 0.34), [x, y, z + r * 0.46], o); }
  for (let k = 0; k < 7; k++) { const u = x + (k - 3) * r * 0.27, h = (0.7 + hh(k, 2, 9) * 0.8) * r; m.tri([u - 0.1, y + 0.1, z + r * 0.34], [u + 0.1, y + 0.1, z + r * 0.34], [u + (hh(k, 1, 9) - 0.5) * 0.5, y + 0.2 + h, z + r * 0.5], { ...o, tone: 0.7, emis: 0.2 }); }
}
// 9 · щепоть пепла и обгорелый уголок: на крышке, у правого края
function pinch(m, x, y, z) {
  // чешуя, а не горка: светлый холмик на почтовом ящике читался порошком
  for (let k = 0; k < 9; k++) { const id = m.id(), a = k * 2.4 + hh(k, 1, 7), d = 0.35 + 0.95 * hh(k, 2, 7), cx = x + Math.sin(a) * d * 1.15, cz = z + Math.cos(a) * d * 0.7, r = 0.2 + 0.3 * hh(k, 3, 7), t0 = hh(k, 4, 7) * TAU, up = 0.03 + 0.14 * hh(k, 5, 7), n = 5 + (k % 2); m.poly(Array.from({ length: n }, (_, q) => { const b = t0 + q / n * TAU, w = r * (0.7 + 0.5 * hh(k * 9 + q, 6, 7)); return [cx + Math.sin(b) * w, y + 0.03 + up * (0.5 + 0.5 * Math.sin(b + k)), cz + Math.cos(b) * w * 0.8]; }), { ...(k % 3 === 1 ? T(0.3) : NIGHT), id }); }
  const c = [[-0.8, 0.1], [0.78, 0.2], [0.72, 0.95], [0.42, 1.1], [0.5, 1.6], [0.12, 1.5], [0.02, 2.25], [-0.34, 1.7], [-0.5, 1], [-0.62, 0.9]].map(([u, v]) => [x + u, y + v, z - 0.1 - v * 0.25 + u * 0.15]), e = m.id(); m.poly(c, { ...NIGHT, id: e }); for (const [u, v, l] of [[-0.35, 0.8, 0.9], [-0.3, 1.1, 0.55]]) m.quad([x + u, y + v, z + 0.02 - v * 0.25], [x + u + l, y + v + 0.06, z + 0.12 - v * 0.25], [x + u + l, y + v + 0.15, z + 0.12 - v * 0.25], [x + u, y + v + 0.09, z + 0.02 - v * 0.25], { ...T(0.6), id: e });
}
const ash = m => pinch(m, 4.05, LID, 1.5);
const INTACT = { 1: papyrus, 2: feather, 3: packet, 4: folded, 5: ball, 6: leaflet, 7: sonde, 8: slab, 9: ash };
// list — что дома (post.js inBox); o.g — земля под ящиком; o.on — войти в оси покосившегося ящика (q_mailbox.js): что лежит и висит на нём, клонится с ним, что на земле — стоит само
const ON_BOX = [1, 2, 3, 4, 6, 9];
export function boxLetters(m, list, o = {}) { for (const q of list) if (INTACT[q.n]) { const on = o.on && ON_BOX.includes(q.n); if (on) o.on(m.push()); INTACT[q.n](m, o.g || FLAT); if (on) m.pop(); } return m; }

// ── ПОСЛЕ ПОЖАРА ── столбик повело, ящик висит на одном гвозде: что стояло и висело, упало и огнём взято по-своему. hang — войти в оси ящика (середина его — ноль; крышка на TOP): что осталось на нём
const TOP = 3.3, COAL = T(0.13), SOOTY = T(0.5);
const CHARRED = {
  // обуглился, но цел: так и сохранились свитки — уголь не горит второй раз и не гниёт
  1: (m, g) => { m.push().move(-2, g(-2, 7.2) + 0.78, 7.2).rotY(0.13).scale(0.84, 0.84, 0.98); reed(m, COAL, T(0.24), 0.3, 0.34); m.pop(); },
  // перо — один стержень, завился
  2: (m, g, hang) => hang(() => wire(m, [[-2.9, TOP - 0.1, 0.9], [-3.1, TOP + 1.6, 0.9], [-3.8, TOP + 3.1, 0.8], [-4.9, TOP + 3.9, 0.7], [-5.8, TOP + 3.4, 0.7], [-5.7, TOP + 2.6, 0.8]], u => 0.15 - 0.09 * u, { ...SOOTY, id: m.id() })),
  // смола стекла лужей, в ней ком
  3: (m, g) => {
    const X = 6.9, Z = 0.8, id = m.id(), rim = (q, h) => Array.from({ length: 14 }, (_, k) => { const a = k / 14 * TAU, r = q * (2.9 + 1.3 * hh(k, 4, 7)), x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r * 0.8; return [x, g(x, z) + h, z]; }), A = rim(1, 0.04), B = rim(0.86, 0.2), c = [X, g(X, Z) + 0.22, Z]; for (let k = 0; k < 14; k++) { const j = (k + 1) % 14; m.quad(A[k], A[j], B[j], B[k], { ...NIGHT, id }); m.tri(B[k], B[j], c, { ...NIGHT, id }); }
    m.push().move(X + 0.3, g(X, Z) + 0.1, Z - 0.2).rotY(0.5); m.taper(-1.7, -1.1, 1.6, 1.1, 0, -1.1, -0.8, 1.2, 0.6, 1.3, { ...COAL }); m.pop(); const o = { ...BONE, id }; for (const [x, z, l] of [[X - 2, Z + 1.1, 1.1], [X - 0.6, Z + 1.7, 0.7], [X + 1.8, Z + 0.9, 0.6]]) m.quad([x, g(x, z) + 0.25, z], [x + l, g(x, z) + 0.25, z + 0.12], [x + l, g(x, z) + 0.25, z], [x, g(x, z) + 0.25, z - 0.12], o);
  },
  // письма нет, сургуч стёк по лицу ящика и застыл — отвесно, как ни повис ящик
  4: (m, g, hang) => hang(() => {
    const o = { ...RED_S, id: m.id() }, d = [0.584, -0.812], n = [0.812, 0.584], z = FACE + 0.1, at = (s, w, e = 0) => [0.55 + d[0] * s + n[0] * w, TOP - 0.05 + d[1] * s + n[1] * w, z + e];
    for (const [w0, l, r] of [[-0.85, 2.1, 0.17], [-0.15, 5.1, 0.26], [0.55, 3.1, 0.2], [1.1, 1.2, 0.15]]) { const w = table([[0, r * 1.7], [0.18, r], [0.8, r * 0.8], [0.93, r * 1.55], [1, r * 0.5]]); for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8; m.quad(at(a * l, w0 - w(a)), at(b * l, w0 - w(b)), at(b * l, w0, 0.16), at(a * l, w0, 0.16), o); m.quad(at(a * l, w0, 0.16), at(b * l, w0, 0.16), at(b * l, w0 + w(b)), at(a * l, w0 + w(a)), o); } }
  }),
  // цинк плавится раньше железа: шар осел лепёшкой, лопасти, до которых не дошло, торчат из неё, на натёке — белый налёт
  5: (m, g) => { const id = m.id(), o = { ...T(0.5), id }; m.push().move(-5.7, g(-5.7, 2.6), 2.6); m.lathe([[2.5, -0.1], [2.35, 0.28], [1.7, 0.5], [1.15, 1.05], [0.5, 1.4], [0, 1.45]], 11, { sz: 0.8, ph: 0.3, ...o }); m.poly(Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU, r = 1.1 + 0.5 * hh(k, 5, 5); return [0.7 + Math.sin(a) * r, 0.52, 0.75 + Math.cos(a) * r * 0.5]; }), { ...BONE, id: m.id() });
    for (let k = 0; k < 5; k++) { const a = -1.5 + k * 0.72, f = m.id(), s = Math.sin(a), c = Math.cos(a); m.quad([s * 0.9, 0.7, c * 0.72], [s * 1.9, 0.36, c * 1.5], [s * 2.05, 1.0 + 0.2 * hh(k, 2, 2), c * 1.62], [s * 1.0, 1.5, c * 0.8], { ...T(0.62), id: f }); m.quad([s * 1.0, 1.5, c * 0.8], [s * 2.05, 1.0 + 0.2 * hh(k, 2, 2), c * 1.62], [s * 1.9, 0.36, c * 1.5], [s * 0.9, 0.7, c * 0.72], { ...T(0.3), id: f }); } m.pop(); },
  // листовка сгорела до уголка: он был в щели
  6: (m, g, hang) => hang(() => { const id = m.id(), e = [[0.3, 0.1], [2.7, 0.35], [2.75, -0.7], [2.3, -0.95], [2.15, -0.55], [1.7, -1.3], [1.35, -0.8], [0.95, -1.15], [0.75, -0.6], [0.35, -0.75]], P = (q, n) => q.map(([u, v]) => [u, v, FACE + 0.16 - v * 0.42 + n]), c = [1.6, -0.3]; m.poly(P(e, 0), { ...NIGHT, id: m.id() }); m.poly(P(e.map(([u, v]) => (v > 0 ? [u, v] : [c[0] + (u - c[0]) * 0.86, c[1] + (v - c[1]) * 0.66])), 0.05), { ...PAPER, id }); m.quad(...P([[0.6, -0.28], [2.45, -0.06], [2.45, 0.1], [0.6, -0.1]], 0.08), { ...NIGHT, id }); }),
  // картон сгорел — осталось, чем он пищал: железная плашка, лампа, моток и проволока
  7: (m, g) => {
    const X = 9.6, Z = 4.4; m.push().move(X, g(X, Z), Z).rotY(0.42).rotZ(0.06); m.box(-1.5, 0.1, -1.1, 1.5, 0.32, 1.1, SOOTY); m.push().move(-0.7, 0.3, 0.2).lathe([[0.42, 0], [0.46, 0.3], [0.4, 1.1], [0.16, 1.5], [0.05, 1.75]], 8, { smooth: true, id: m.id(), ...T(0.86) }).pop(); m.box(0.2, 0.3, -0.7, 1.1, 1, 0.3, COAL); m.pop();
    const w = { ...WIRE, id: m.id() }, on = q => q.map(([x, z, y = 0.1]) => [x, g(x, z) + y, z]); wire(m, on([[X + 0.8, Z - 0.4, 0.9], [X + 1.4, Z - 0.6, 2.4], [X + 1.1, Z - 0.9, 3.8], [X - 0.2, Z - 1, 4.2], [X - 1.3, Z - 0.7, 3.4], [X - 2, Z, 1.6], [X - 2.5, Z + 0.7, 0.12], [X - 3.6, Z + 1.2]]), 0.1, w); wire(m, on(Array.from({ length: 22 }, (_, k) => [X + 0.2 + Math.cos(k * 0.75) * (1.1 + 0.05 * k), Z + 2 + Math.sin(k * 0.75) * (0.7 + 0.03 * k), 0.12 + 0.02 * k])), 0.08, w);
  },
  // плитка оплавилась: верх ещё у столбика, низ растёкся; мох вернулся, когда остыло
  8: (m, g, hang, moss) => {
    const Q = [[1.15, 5.2, 1.6], [1.55, 4, 1.6], [1.95, 2.8, 1.62], [2.4, 1.7, 1.7], [2.95, 0.85, 2], [3.7, 0.4, 2.5], [4.6, 0.24, 2.7], [5.3, 0.14, 1.9]], X = -1.95, id = m.id();
    const row = (j, e) => Array.from({ length: 7 }, (_, i) => { const [z, y, w] = Q[j], u = i / 3 - 1, low = j > 3, x = X + u * w + (low ? 0.5 * (hh(i, j, 4) - 0.5) : 0), droop = j === 0 && i < 2 ? (2 - i) * 0.42 : 0; return [x, g(x, z) * Math.min(1, 1.2 / (y + 0.4)) + y - droop - (low ? 0 : (1 - u * u) * 0.08) + e, z + droop * 0.7 + (low && j > 5 ? 0.6 * (hh(i, 9, j) - 0.4) : 0)]; });
    m.loft(Q.map((q, j) => row(j, 0)), { ...T(0.5), id: m.id(), open: true }); m.loft(Q.map((q, j) => row(j, 0.2)), { ...NIGHT, id, open: true });
    const bar = (j, k, a, b, h) => { const at = (i, q) => { const A = row(j, 0.26), B = row(j + 1, 0.26), c = Math.floor(i), f = i - c, P = R => [0, 1, 2].map(n => mix(R[c][n], R[Math.min(6, c + 1)][n], f)); return P(A).map((v, n) => mix(v, P(B)[n], q)).map((v, n) => v + (n === 2 ? 0.05 : 0)); }; for (let s = a; s < b - 1e-6; s += 0.5) m.quad(at(s, k + h), at(s + 0.5, k + h), at(s + 0.5, k), at(s, k), { ...BONE, id }); };
    bar(0, 0.3, 2, 4, 0.12); bar(4, 0.45, 1.5, 4.5, 0.2); for (const [s, k] of [[4.5, 0.2], [5, 0.5]]) bar(1, k, s, s + 1, 0.05); if (moss) tuft(m, X - 0.9, 0.62, 3.3, 0.8);
  },
  // девятому огонь ничего не сделал
  9: (m, g) => pinch(m, 4.3, g(4.3, 6.4), 6.4),
};
export function burntLetters(m, list, { g = FLAT, box, moss = true }) {
  const hang = f => { m.push().move(...box[0]).rotZ(box[1]).rotX(box[2]); f(); m.pop(); };
  for (const q of list) if (CHARRED[q.n]) CHARRED[q.n](m, g, hang, moss); return m;
}
