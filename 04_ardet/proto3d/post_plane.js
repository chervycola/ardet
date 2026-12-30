// ═══════════════════════════════════════
// ЖЕЛЕЗНЫЙ КРОКОДИЛ — самолёт к письму 6: с него сыплются листовки (post_leaflets.js).
//   Было так. 1935 год: пассажирский самолёт с двумя моторами на высоком крыле переделали на деньги сатирического журнала — на нос поставили фанерную зубастую пасть, вдоль спины гребень, обтекатели колёс
//   сделали лапами с когтями — и он летал по стране с сатирой. Рифму мир не произносит: первое письмо лежит в мёртвом священном крокодиле, шестое сбрасывает железный.
//   Самый большой самолёт той же эскадрильи погиб с людьми той же весной. Поэтому здесь ни имени, ни букв, ни звёзд: просто летит крокодил.
//   Меры настоящие: длина 17 м, размах 23,85 м (единица — 7 см). Своя мера самолёта: z — к носу, y — вверх, x — вдоль крыла.
//     planeAt(t) → { pos, pitch, roll } — где он через t секунд, как вышло письмо, в осях письма: от +z к −z, над головой на шестой секунде, к четырнадцатой — точка
//     planePoint(t, p) — точка самолёта p в осях письма: листовки выходят из PLANE.HATCH (люк в брюхе) или из PLANE.MOUTH
//     buildPlane(m, t, { far }) — весь самолёт на своём месте; дальше PLANE.FAR — очерком, сам. Вдали он светлые точки без контура, контур проступает с трёх тысяч единиц: в кадре ничего не выскакивает
// Чистый модуль: форма и числа, ни холста, ни страницы (test/letters_a.mjs).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { TAU, cl, mix, smooth } from './postkit.js';

export const PLANE = { LONG: 243, SPAN: 341, SPEED: 1000, OVER: 6, FAR: 1400, MOUTH: [0, -8, 102], HATCH: [0, -16, -18] };

// ── ПУТЬ ── семьдесят метров в секунду; прошёл — набирает высоту и скорость. Крыльями качает — здоровается
const height = t => 400 + 10 * Math.sin(t * 0.9 + 0.6) + 60 * smooth((3 - t) / 3) + 190 * smooth((t - 8) / 7);
export function planeAt(t) {
  const on = Math.max(0, t - 7), wag = smooth(t / 2.5) * (1 - smooth((t - 10) / 3));
  return { pos: [16 * Math.sin((t - PLANE.OVER) * 0.7), height(t), (PLANE.OVER - t) * PLANE.SPEED - 22 * on * on], pitch: Math.atan((height(t + 0.1) - height(t - 0.1)) / 200) * 1.4, roll: 0.14 * Math.sin((t - PLANE.OVER) * TAU / 3.4) * wag };
}
const place = (m, t) => { const { pos, pitch, roll } = planeAt(t); return m.move(...pos).rotY(Math.PI).rotX(-pitch).rotZ(-roll); };
export const planePoint = (t, p) => place(new Mesh(), t).V(...p);

// ── КРАСКИ ── небо чёрное и днём: самолёт светлый, и тень на нём — штрихом гофра, а не ночью
const TIN = (tone, more) => ({ tone, code: 0, emis: 0.34, ...more }), PALE = TIN(0.9, { emis: 0.5 }), DARK = TIN(0.4, { emis: 0.24 }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };

// ── КРЫЛО ── [передняя кромка, задняя, толщина, высота] на расстоянии x от оси
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const HALF = PLANE.SPAN / 2, wing = x => { const q = cl(x / 150), le = 44 - 15 * q, te = -27 + 27 * q, r = x > 142 ? Math.sqrt(Math.max(0, 1 - ((x - 142) / (HALF - 142)) ** 2)) : 1, c = (le + te) / 2, h = (le - te) / 2 * r; return [c + h, c - h, mix(11, 3, q) * Math.max(0.12, r), 13.5 + 4.5 * q]; };
const FOIL = [[0, 0], [0.05, -0.08], [0.35, -0.34], [0.7, -0.5], [0.93, -0.36], [1, 0], [0.93, 0.36], [0.7, 0.58], [0.35, 0.44], [0.05, 0.1]];           // от задней кромки низом к носку и верхом обратно
const rib = (s, x) => { const [le, te, h, y] = wing(x); return FOIL.map(([u, v]) => [s * x, y + v * h, mix(te, le, u)]); };
const box = (w, h, cy, z, n = 12, p = 0.62) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * TAU, s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** p * w, cy + Math.sign(c) * Math.abs(c) ** p * h, z]; });
// корпус: [z, середина по высоте, полуширина, полувысота]
const HULL = [[-113, 8.5, 1.4, 3], [-100, 6.5, 4, 6], [-70, 3.4, 7.6, 9.6], [-35, 0.8, 10.6, 12.8], [0, 0, 12.4, 14.6], [40, 0, 12.8, 14.6], [54, -0.4, 13.4, 14]];
// морда — треть длины: верхняя челюсть [z, полуширина, линия рта, темя], нижняя уже [z, полуширина, верх, низ]; между ними снизу видна красная десна
const UPJ = [[50, 14, -3, 14], [60, 17.4, -3.4, 13], [70, 16.4, -3.6, 9.6], [82, 12.8, -3.2, 5.4], [96, 10.6, -2.4, 3.6], [108, 10.6, -1.6, 4.2], [118, 13, -0.8, 6.4], [125, 11.4, -0.4, 5.6], [129, 6.4, 0, 3.4], [130, 1.6, 0.4, 2]];
const LOJ = [[50, 13, -5, -14.6], [60, 14.4, -6.4, -16.4], [70, 12.8, -7.8, -17], [82, 9.2, -9.6, -17.4], [96, 7, -11.6, -18], [108, 7, -13.2, -18.6], [117, 8.6, -14.4, -18.8], [122.5, 7, -14.8, -18.2], [126, 2.4, -15, -16.8]];
const along = (L, z) => { let i = 0; while (i < L.length - 2 && z > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = cl((z - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, c) => mix(v, b[c + 1], k)); };
const pick = (L, u) => { const f = cl(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return mix(L[i], L[i + 1], f - i); };

function close(m) {
  const hid = m.id();
  // корпус: гофр вдоль; брюхо — щитками в три ряда, как у зверя
  m.loft(HULL.map(([z, cy, w, h]) => box(w, h, cy, z)), { ...TIN(0.6), id: hid, hatch: 'along', cap: 'a' });
  { const ids = [m.id(), m.id()], n = 15, at = (z, u) => { const [cy, w, h] = along(HULL, z), x = u * w * 0.94; return [x, cy - h * Math.max(0, 1 - Math.abs(u * 0.94) ** 3.2) ** 0.31 - 0.5, z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const z0 = mix(-104, 50, i / n) + 0.5, z1 = mix(-104, 50, (i + 1) / n) - 0.5, u0 = -0.96 + j * 0.66, u1 = u0 + 0.6; m.quad(at(z0, u0), at(z0, u1), at(z1, u1), at(z1, u0), { ...PALE, id: ids[(i + j) % 2] }); } }
  // окна
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = 28 - i * 13, [cy, w] = along(HULL, z), x = s * (w + 0.4); m.quad([x, cy + 1, z - 4], [x, cy + 1, z + 4], [x, cy + 8, z + 4], [x, cy + 8, z - 4], { ...NIGHT, id: m.id() }); }
  // крыло: гофр поперёк размаха, концы красные
  const X = [0, 12.6, 42, 75, 110, 142, 154, 162, 167, HALF];
  for (const s of [-1, 1]) m.loft(X.map(x => rib(s, x)), { ...TIN(0.7), id: m.id(), hatch: 'ring', inks: (k, j) => (j >= 6 ? RED : k === 4 || k === 5 ? PALE : {}) });
  // моторы темнее всего прочего: на них ложатся лапы
  for (const s of [-1, 1]) { const c = s * 42; m.loft([[2, 2, 3, 13], [20, 6, 7, 10], [42, 7.4, 9, 8.6], [62, 7.4, 8.8, 8.6], [73, 6.2, 7, 8.8], [79, 2.4, 2.6, 8.8]].map(([z, w, h, cy]) => box(w, h, cy, z, 10, 0.7).map(q => [q[0] + c, q[1], q[2]])), { ...DARK, id: m.id(), cap: 'b', hatch: 'along' });
    m.taper(c - 5, 40, c + 5, 56, -6, c - 6, 38, c + 6, 60, 1, { ...DARK, skip: 'u' }); m.quad([c - 4.4, -5.4, 56.6], [c + 4.4, -5.4, 56.6], [c + 5.2, 0.4, 60.2], [c - 5.2, 0.4, 60.2], { ...NIGHT, id: m.id() }); }
  // хвостовое оперение
  for (const s of [-1, 1]) m.loft([[0, -78, -112, 3.2], [22, -80, -112, 2.8], [44, -86, -110, 2], [53, -91, -107, 1.4], [57, -97, -102, 0.8]].map(([x, le, te, h]) => FOIL.map(([u, v]) => [s * x, 7 + v * h, mix(te, le, u)])), { ...TIN(0.7), id: m.id(), hatch: 'ring' });
  { const F = [[-76, 9], [-84, 22], [-93, 37], [-102, 45], [-110, 47], [-115, 42], [-117, 30], [-116, 14], [-112, 4]], id = m.id(); for (const s of [-1, 1]) m.poly(F.map(([z, y]) => [s * 1.3, y, z]), { ...TIN(0.7), id }); F.forEach((q, i) => { const r = F[(i + 1) % F.length]; m.quad([-1.3, q[1], q[0]], [1.3, q[1], q[0]], [1.3, r[1], r[0]], [-1.3, r[1], r[0]], { ...PALE, id }); }); }
  // гребень: по спине в один ряд, на хвосте — в два, врозь: снизу виден зубцами по краям
  for (let i = 0; i < 8; i++) { const z = 40 - i * 10, y = z > -27 ? 18.4 : 14, id = m.id(); for (const s of [-1, 1]) m.tri([s * 1.4, y, z + 5], [0, y + 11, z - 6], [s * 1.4, y, z - 5], { ...PALE, id }); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -34 - i * 9.4, [cy, w, h] = along(HULL, z), k = 1 - i * 0.05, id = m.id(), r = [s * (w + 6.4 * k), cy + h * 0.55 + 5 * k, z - 6]; m.poly([[s * w * 0.86, cy + h * 0.2, z + 4.6], r, [s * w * 0.8, cy + h * 0.4, z - 4.6]], { ...PALE, id }); m.poly([[s * w * 0.6, cy + h * 0.86, z + 4.6], r, [s * w * 0.8, cy + h * 0.4, z - 4.6]], { ...TIN(0.5), id }); }
  // лапы — стойки и обтекатели колёс: растопырены, на каждой пять пальцев с перепонкой и когти
  for (const s of [-1, 1]) {
    m.sweep([[s * 9, -9, 30], [s * 26, -13, 21], [s * 42, -19, 17], [s * 49, -29, 24]], u => [pick([8.6, 7.4, 6, 5], u), pick([8, 6.6, 5.4, 4.6], u)], 8, { ...PALE, id: m.id(), fine: 3, hatch: 'ring' }); m.tube([[s * 40, 4, 30], [s * 46, -24, 25]], 1.8, 5, { ...TIN(0.8), id: m.id() });
    const F = [s * 50, -34, 26], a0 = s * 0.3, c = Math.cos(a0), e = Math.sin(a0), W = (u, y, v) => [F[0] + u * c + v * e, F[1] + y, F[2] - u * e + v * c], id = m.id();
    m.loft([[-13, 3, 3], [-6, 6.4, 6.2], [3, 7.6, 6.6], [12, 8.4, 4.6], [17, 8.2, 2.6]].map(([z, w, h]) => box(w, h, 0, z, 8, 0.8).map(q => W(q[0], q[1] - (z > 5 ? 1.6 : 0), q[2]))), { ...PALE, id, cap: 'ab' });
    const T5 = [-1.05, -0.5, 0, 0.5, 1.05].map((a, i) => [a, [15, 20, 22, 20, 15][i]]); for (const [i, [a, l]] of T5.entries()) { const b = [Math.sin(a) * 7, 13 + Math.cos(a) * 2], t = [b[0] + Math.sin(a) * l * 0.72, b[1] + Math.cos(a) * l * 0.72], q = m.id(); m.sweep([W(b[0], -2, b[1] - 3), W(mix(b[0], t[0], 0.6), -1.4, mix(b[1], t[1], 0.6)), W(t[0], -3, t[1])], u => [pick([3.4, 2.7, 1.9], u), pick([3, 2.4, 1.7], u)], 6, { ...PALE, id: q, cap: 'b' }); const n = [Math.cos(a), -Math.sin(a)], tip = [t[0] + Math.sin(a) * 9, t[1] + Math.cos(a) * 9]; m.tri(W(t[0] - n[0] * 1.9, -3, t[1] - n[1] * 1.9), W(t[0] + n[0] * 1.9, -3, t[1] + n[1] * 1.9), W(tip[0], -8, tip[1]), { ...BONE, id: m.id() });
      if (i < 4) { const [a2, l2] = T5[i + 1], b2 = [Math.sin(a2) * 7, 13 + Math.cos(a2) * 2], f = 0.42; m.poly([W(b[0], -2.2, b[1]), W(b2[0], -2.2, b2[1]), W(b2[0] + Math.sin(a2) * l2 * f, -2.4, b2[1] + Math.cos(a2) * l2 * f), W(b[0] + Math.sin(a) * l * f, -2.4, b[1] + Math.cos(a) * l * f)], { ...TIN(0.4), id }); } }
    m.push().move(...W(0, -6, 0)).rotY(a0).rotZ(Math.PI / 2).lathe([[7.2, -1.8], [7.2, 1.8]], 12, { ...NIGHT, id: m.id(), cap: 'ud' }).pop();
  }
  // верх морды
  const n = 9; m.loft(UPJ.map(([z, w, lo, hi]) => Array.from({ length: n }, (_, k) => { const a = (0.5 - k / (n - 1)) * Math.PI; return [w * Math.sin(a), lo + (hi - lo) * Math.max(0, Math.cos(a)) ** 0.62, z]; })), { ...TIN(0.5), id: m.id(), open: true, hatch: 'ring' });
  // рот красный: нёбо в складках, дно гладкое
  const gum = (L, ridge) => { for (let i = 0; i < L.length - 1; i++) { const [z0, w0, y0] = L[i], [z1, w1, y1] = L[i + 1]; m.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], { ...RED, id: 249 - (i % 2) * ridge }); } }; gum(UPJ, 1); gum(LOJ, 0);
  // низ: две кости углом и горло между ними складками
  m.loft(LOJ.map(([z, w, hi, lo]) => Array.from({ length: 7 }, (_, k) => { const a = (0.5 + k / 6) * Math.PI; return [w * Math.sin(a), hi - (hi - lo) * Math.max(0, -Math.cos(a)) ** 0.6, z]; })), { ...PALE, id: m.id(), open: true });
  { const id = m.id(), w = z => (along(LOJ, z)[0] - 3.4) * cl((106 - z) / 16) ** 0.6; for (let i = 0; i < 5; i++) { const z0 = 50 + i * 11, z1 = z0 + 11, y = z => along(LOJ, z)[2] - 0.5; m.quad([-w(z0), y(z0), z0], [w(z0), y(z0), z0], [w(z1), y(z1), z1], [-w(z1), y(z1), z1], { ...TIN(0.36, { emis: 0.2 }), id }); } }
  // передние зубы — их видно, пока он идёт на тебя
  for (const [i, x] of [-8.4, -4.6, 0, 4.6, 8.4].entries()) { const z = 129.2 - Math.abs(x) * 0.42; m.poly([[x - 2.2, 0.6, z], [x + 2.2, 0.6, z], [x, i % 2 ? -8.4 : -6.4, z + 1.4]], { ...BONE, id: m.id() }); }
  for (const x of [-5.6, -1.9, 1.9, 5.6]) { const z = 125.6 - Math.abs(x) * 0.62; m.poly([[x - 1.8, -15.4, z], [x + 1.8, -15.4, z], [x, -9, z + 0.6]], { ...BONE, id: m.id() }); }
  for (const s of [-1, 1]) {
    // зубы: верхние — наружу, снизу они торчат пилой; нижние — поперёк десны
    for (let i = 0; i < 10; i++) { const z = 66 + i * 6.3, [w, y] = along(UPJ, z), l = [7, 9.5, 7, 6, 8, 6, 7, 10, 8, 6][i], bulge = z > 121 ? 0.5 : 0; m.poly([[s * (w - 1.4), y + 1, z - 3], [s * (w - 1.4), y + 1, z + 3], [s * (w + l * 0.62), y - l, z + 0.8 + bulge * l]], { ...BONE, id: m.id() }); }
    for (let i = 0; i < 8; i++) { const z = 69 + i * 6.3, [w, y] = along(LOJ, z), [W1] = along(UPJ, z); m.poly([[s * (w - 0.6), y - 0.8, z - 2.3], [s * (w - 0.6), y - 0.8, z + 2.3], [s * mix(w, W1, 0.75), y + 5.6, z + 0.3]], { ...BONE, id: m.id() }); }
    // глаз навыкате: зрачок щелью — виден и снизу, и спереди
    const E = [s * 15.5, 9.4, 57], r = 9.2, e = m.id(), at = (a, b, q = r) => [E[0] + s * Math.cos(b) * Math.sin(a) * q, E[1] + Math.sin(b) * q, E[2] + Math.cos(b) * Math.cos(a) * q]; m.push().move(...E).lathe([[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.7, r * 0.7], [0, r]], 12, { ...BONE, id: e, smooth: true }).pop();
    { const N0 = unit([s * 0.62, -0.56, 0.55]), up = unit([0, 1, 0].map((v, i) => v - N0[i] * N0[1])), rt = [N0[1] * up[2] - N0[2] * up[1], N0[2] * up[0] - N0[0] * up[2], N0[0] * up[1] - N0[1] * up[0]], P = (x, y, q) => { const d = unit(N0.map((v, i) => v + rt[i] * x + up[i] * y)); return E.map((v, i) => v + d[i] * q); }, n = 10; for (let k = 0; k < n; k++) { const p0 = k / n * TAU, p1 = (k + 1) / n * TAU; m.tri(P(0, 0, r + 0.7), P(Math.sin(p0) * 0.3, Math.cos(p0) * 0.62, r + 0.3), P(Math.sin(p1) * 0.3, Math.cos(p1) * 0.62, r + 0.3), { ...NIGHT, id: e }); } }
    m.poly([at(-0.5, 0.55, 10), at(0.5, 0.42, 11), at(1.6, 0.55, 10), at(1.8, 1.05, 9.6), at(0.5, 1.05, 10.4), at(-0.7, 1.05, 9.6)], { ...TIN(0.4), id: m.id() });
    m.poly([[s * 3.4, 6.6, 119], [s * 8, 5.8, 120], [s * 7.2, 5.2, 124], [s * 3.4, 5.6, 123]], { ...NIGHT, id: m.id() });
  }
  // кабина — за глазами
  m.poly([[-8, 14.4, 53], [8, 14.4, 53], [6.6, 19, 45], [-6.6, 19, 45]], { ...NIGHT, id: m.id() });
}
// винт — диском: обод и две тени лопастей, что ползут медленно
function props(m, t) {
  for (const s of [-1, 1]) { const o = e => ({ tone: 0, code: C.GROUND, emis: e, id: 248 }), c = [s * 42, 8, 80.5], R = 24, P = (r, a) => [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, c[2]], n = 28; for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P(R - 1.1, a), P(R - 1.1, b), P(R, b), P(R, a), o(0.7)); }
    for (const q of [0, Math.PI]) { const a = q + s * t * 0.8; for (let k = -2; k < 2; k++) m.quad(P(4, a + k * 0.09), P(4, a + (k + 1) * 0.09), P(R - 1.6, a + (k + 1) * 0.09), P(R - 1.6, a + k * 0.09), o(k === -2 || k === 1 ? 0.28 : 0.5)); } }
}
// ОЧЕРК ВДАЛИ — светлыми точками без контура: тает в дымке сам, ничего не выскакивает. Ближе трёх тысяч контур проступает от корпуса к концам крыла (sharpen)
function distant(m) {
  const o = { tone: 0.5, code: C.GROUND, emis: 0.8, id: 247 }, dk = { ...o, tone: 0.4, emis: 0.45 }, red = { ...RED, emis: 2, id: 247 };                     // emis 2 — киноварь без контура
  const X = [0, 42, 110, 150, HALF]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const [a, b, h, y] = wing(X[i]), [c, d, g, z] = wing(X[i + 1]), x0 = s * X[i], x1 = s * X[i + 1], q = i === 3 ? red : o; m.quad([x0, y - h / 2, a], [x1, z - g / 2, c], [x1, z - g / 2, d], [x0, y - h / 2, b], q); m.quad([x0, y + h / 2, a], [x1, z + g / 2, c], [x1, z + g / 2, d], [x0, y + h / 2, b], q); m.quad([x0, y - h / 2, a], [x1, z - g / 2, c], [x1, z + g / 2, c], [x0, y + h / 2, a], q); m.quad([x0, y - h / 2, b], [x1, z - g / 2, d], [x1, z + g / 2, d], [x0, y + h / 2, b], q); }
  m.loft([0, 2, 4, 6].map(i => { const [z, cy, w, h] = HULL[i]; return box(w, h, cy, z, 6); }), { ...o, cap: 'ab' });
  const J = [[50, 14], [62, 17.4], [92, 10.6], [118, 13], [129, 6]]; for (let i = 0; i < 4; i++) { const [z0, w0] = J[i], [z1, w1] = J[i + 1]; for (const [y0, y1, q] of [[12 - i * 2.4, 9.6 - i * 2.4, o], [-3, -2, red], [-15.6 - i, -16.6 - i, o]]) m.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], q); for (const s of [-1, 1]) { m.quad([s * w0, -3, z0], [s * w1, -2, z1], [s * w1 * 0.8, 9.6 - i * 2.4, z1], [s * w0 * 0.8, 12 - i * 2.4, z0], o); m.quad([s * w0 * 0.8, -15.6 - i, z0], [s * w1 * 0.8, -16.6 - i, z1], [s * w1 * 0.7, -10 - i * 1.4, z1], [s * w0 * 0.7, -8 - i, z0], o); } }
  for (const s of [-1, 1]) { m.box(s * 15.5 - 8, 2, 50, s * 15.5 + 8, 18, 64, o); m.box(s * 42 - 7, 0, 20, s * 42 + 7, 17, 76, dk); m.tube([[s * 9, -9, 30], [s * 42, -19, 17], [s * 49, -29, 24]], 5, 4, o); m.taper(s * 50 - 8, 14, s * 50 + 8, 48, -40, s * 50 - 6, 14, s * 50 + 6, 44, -28, o); m.quad([0, 7, -78], [s * 56, 7, -92], [s * 56, 7, -106], [0, 7, -112], o); m.quad([0, 9, -78], [s * 56, 8, -92], [s * 56, 8, -106], [0, 9, -112], o); } m.poly([[0, 8, -76], [0, 44, -100], [0, 46, -112], [0, 30, -117], [0, 4, -112]], o);
}
// z — сколько до него: контур приходит от корпуса к концам крыла, за секунду
function sharpen(m, at0, D, z) { const A = m.a; for (let i = 0, o = at0; o < A.length; i++, o += 4) if (Math.abs(A[o + 1] - C.GROUND) < 0.01 && z < 3300 - 1100 * Math.abs(D.p[i * 3]) / HALF) { A[o + 1] = 0; A[o + 3] = 0.55; } }

let CLOSE = null, DIST = null; const made = f => { const m = new Mesh(); f(m); return m; };                 // собираются раз
// обе заготовки — загодя, на сборке мира
export function warmPlane() { DIST ||= made(distant); CLOSE ||= made(close); }
export function buildPlane(m, t, { far } = {}) {
  const z = Math.abs(planeAt(t).pos[2]); place(m.push(), t);
  if (far ?? z > PLANE.FAR) { const a = m.a.length; DIST ||= made(distant); m.stamp(DIST, { keep: true }); sharpen(m, a, DIST, z); } else { m.stamp(CLOSE ||= made(close), { keep: true }); props(m, t); }
  m.pop(); return m;
}
