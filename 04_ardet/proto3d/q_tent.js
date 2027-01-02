// ═══════════════════════════════════════
// ПАЛАТКА СТАРЦА — «Брезент на арматуре. Пахнет сушёными травами и мокрой шерстью. На полу — 9 жизней кота, записанных столбиком. 8 зачёркнуты. У входа — блюдце. Молоко свежее… Внутри — книги.
// Стопками, по возрасту. Верхние — твоего времени. Нижние — дочеловеческие. На корешках — инвентарные номера. Сквозь брезент у самой земли уходит нить — на юг, над самой землёй. Натянута: с той
// стороны держат» (looks.js:230).
//   Что это: шкура на рёбрах. Пять прутьев арматуры, гнутых о колено, все разные; брезент тяжёлый, между ними висит, по земле придавлен камнями, чинен чем пришлось.
//   Книги — пласты (q_tent_books.js). Задняя стена палатки — обрыв: сверху бумага, под ней переплёты, кожа, свитки торцами, глиняные таблички, слой ракушек, плита. Пласты осели и наклонились, и где стопка ниже, там
//   её размыло. Номер стоит на каждом, и на плите тоже. От плиты отвалился кусок, стоит у подножия лицом: отпечаток — овал, посередине корешок, от него в обе стороны строки. Раскрытая книга,
//   которую никто не писал, — дикинсония, с беломорского обрыва, пятьсот пятьдесят восемь миллионов лет.
//   Нить выходит из-под плаща Старца и уходит сквозь брезентовый порог. Раз в минуту её дёргают с той стороны: порог оттягивает, по молоку в блюдце идёт круг. Переступил — задел: дрожит, и через две
//   секунды отвечают — два раза.
//   Огонь (ruin_east.js): брезент сгорел — рёбра. От обрыва осталось то, что старше бумаги: сверху чёрный слой золы — ещё один пласт, — а таблички обожглись и стали крепче (так сохранилась
//   библиотека Ашшурбанапала: Ниневия, 612 до н. э.). Где сидел Старец, виден колышек с узлом.
// Наше: что книги лежат обрывом; что нить из-под плаща; ответ. Второго стула здесь нет: он ждёт слова автора.
// Оси места: x — вправо, y — вверх, z — к идущему с юга. Чистый модуль (test/q_tent.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, hh, TAU, BONE } from './inks.js';
import { cl, mix, smooth, roll, sound, paced } from './roadkit.js';
import { AIR } from './skyair.js';
import { TOWN_INK } from './townink.js';
import { rnd } from './ink.js';
import { sheet, steps } from './q_sheet.js';
import { SLAB, BEDS, bedTop, cliff, fossil } from './q_tent_books.js';
export { BEDS, bedTop, cliff, fossil };

// ── МЕРЫ ── W — полуширина, D — глубина, EAVE — свес, RIDGE — конёк, RIBS — где прутья; THREAD — нить: где идёт (x) и откуда и докуда видна (z)
export const TENT = { W: 30, D: 28, EAVE: 39, RIDGE: 51, RIBS: [-30, -15, 0, 15, 30], THREAD: { x: -6, z0: -0.6, z1: 152 }, SAUCER: [14.5, 5], SLAB };
const { W, EAVE, RIDGE, RIBS } = TENT;
// прут: от свеса через конёк до земли; s — 0…SN вдоль него. У каждого свой изгиб: [ниже на, в сторону, свес вперёд]
const NODE = [[1.4, EAVE], [-3, EAVE + 6.5], [-9, RIDGE], [-16.5, RIDGE - 1.4], [-23, EAVE + 3], [-27, EAVE - 6], [-28.6, 18], [-29.4, 0]], LINE = spline(NODE.map(([z, y]) => [0, y, z]), 3), SN = LINE.length - 1;
const BENT = [[0.6, -0.6, 0], [2.6, 1.1, 0.5], [0, -0.8, -0.3], [3.6, 0.7, 0.9], [1.6, 0.4, 0.2]];
const along = s => { const i = Math.min(SN - 1, Math.max(0, Math.floor(s))), u = s - i, a = LINE[i], b = LINE[i + 1]; return [mix(a[1], b[1], u), mix(a[2], b[2], u)]; };
const rib = (r, s, g) => { const [y, z] = along(s), [low, side, out] = BENT[r], k = Math.sin(Math.PI * cl(s / SN * 1.25)), x = RIBS[r] + side * k, foot = g(x, z), v = cl(y / (EAVE - 6)); return [x, y > EAVE - 6 ? y - low * k : mix(foot, EAVE - 6 - low * k, v), z + out * k]; };
// брезент между прутьями: на скатах провисает, сзади его вдавило внутрь, по земле отходит наружу; левый пролёт держал воду и вытянулся
const SAG = [4.2, 3.1, 2.6, 2.2];
export const cloth = (x, s, g = () => 0, d = 0) => {
  const r = x < RIBS[1] ? 0 : x < RIBS[2] ? 1 : x < RIBS[3] ? 2 : 3, u = cl((x - RIBS[r]) / 15), a = rib(r, s, g), b = rib(r + 1, s, g), q = 4 * u * (1 - u), k = s / SN, up = Math.sin(Math.PI * cl(k * 1.7)), dn = smooth((k - 0.5) / 0.2) * (1 - smooth((k - 0.82) / 0.18)), hem = smooth((k - 0.86) / 0.14);
  return [mix(a[0], b[0], u), mix(a[1], b[1], u) - q * SAG[r] * (0.45 + 0.55 * up) * (1 - dn) * (1 - hem) + d * (1 - dn), mix(a[2], b[2], u) + q * SAG[r] * 0.62 * dn - hem * (1.1 + 0.7 * Math.sin(x * 0.9)) - d * (k > 0.45 ? 1 : 0) + d * (k < 0.2 ? 0.8 : 0)];
};
// разбиение брезента; face — поверхность, какой она вышла гранями: в провисе грань лежит выше кривой, и всё пришитое и написанное должно лежать на грани
const UX = RIBS.slice(0, -1).flatMap(x => [0, 0.22, 0.5, 0.78].map(u => x + 15 * u)).concat(30), VS = [0, 1.5, 3, 4.5, 6, 8, 10, 12, 14, 16, 18.5, SN], cell = (L, v) => { let i = 0; while (i < L.length - 2 && v >= L[i + 1]) i++; return [i, cl((v - L[i]) / (L[i + 1] - L[i]))]; };
const face = (x, s, g, d = 0) => { const [i, a] = cell(UX, x), [j, b] = cell(VS, s), P = (p, q) => cloth(UX[i + p], VS[j + q], g, d), A = P(0, 0), B = P(1, 0), E = P(1, 1), G = P(0, 1); return A.map((v, k) => (a >= b ? v + (B[k] - v) * a + (E[k] - B[k]) * b : v + (E[k] - G[k]) * a + (G[k] - v) * b)); };
// передний скат — поверхностью для букв: u — вправо, v — вверх по скату
export const slope = (u, v, n) => { const P = (a, b) => face(2.4 + a, 3 * cl(b / 7.63)), p = P(u, v), x = P(u + 0.1, v).map((q, i) => q - p[i]), y = P(u, v + 0.1).map((q, i) => q - p[i]), c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...c) || 1; return p.map((q, i) => q + c[i] / l * (n + 0.06 + 0.5 * cl(1.9 - Math.abs(u - 12.6)))); };                                // у прута буква ложится на горб, а не сквозь него

const CANVAS = T(0.27), RUST = T(0.2), ROPE = T(0.78);                                   // грани печатаются с обеих сторон (render.js): изнанке свой лист не нужен

// ── ШКУРА ──
function skinOf(m, g) {
  const U = UX, V = VS, len = [0]; for (let s = 1; s <= SN; s++) { const a = along(s - 1), b = along(s); len.push(len[s - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const L = s => mix(len[Math.floor(s)], len[Math.min(SN, Math.floor(s) + 1)], s % 1), id = m.id();
  // снаружи u идёт вправо, а s — от свеса через конёк назад: обход — против часовой
  sheet(m, (x, s) => cloth(x, s, g), U, V, { ink: { ...CANVAS, id }, inks: (i, j) => (U[i] >= 0 && V[j + 1] <= 3 ? null : undefined), pat: (x, s) => [L(s), x] });
  sheet(m, (x, s) => cloth(x, s, g), U.filter(x => x >= 0), [0, 1.5, 3], { ink: { ...T(0.06), id: m.id() } });                                             // полотнище справа — другое, тёмное, без своего штриха: на нём трафарет
  for (const [r, n] of [[1, 0.1], [2, 0.1], [3, 0.1]]) { const at = (a, s) => cloth(RIBS[r] + a, s, g, n); for (let i = r === 3 ? 2 : 0; i + 1 < V.length; i++) m.quad(at(-0.28, V[i]), at(0.28, V[i]), at(0.28, V[i + 1]), at(-0.28, V[i + 1]), { ...T(0.5), id: id % 250 + r + 1 }); } m.id(); m.id(); m.id();                 // шов по пруту; через буквы не идёт
  // торцы: полотнище от крайнего прута до земли, внизу придавлено
  for (const [sd, r] of [[-1, 0], [1, 4]]) { const Z = steps(0, 1, 5), P = (u, v) => { const s = mix(0.2, SN - 2, sd < 0 ? 1 - u : u), t = rib(r, s, g), y0 = g(t[0], t[2]), q = 4 * v * (1 - v) * Math.sin(Math.PI * cl(u * 1.02)); return [t[0] + sd * (0.1 - 1.3 * q + 0.9 * (1 - smooth(v / 0.16))), mix(y0, t[1], v), t[2]]; }; sheet(m, P, Z, [0, 0.12, 0.45, 0.8, 1], { ink: { ...T(sd < 0 ? 0.27 : 0.25), id: m.id() }, pat: (u, v) => [v * 34, u * 26] }); }
}
// прутья: видны изнутри и торчат концами; поперёк свеса — ещё один, на нём всё и висит; стойки
const BEAM = [[-31.4, EAVE - 0.7, 1.1], [-15, EAVE - 1.5, 1.3], [0, EAVE - 1, 1], [15, EAVE - 1.9, 1.5], [31.2, EAVE - 1.2, 1]];
function bones(m, g) {
  const o = { ...RUST, id: m.id() }; for (let r = 0; r < 5; r++) { const P = [0, 2, 4, 6, 9, 13, 18, SN].map(s => { const p = rib(r, s, g); return [p[0], p[1] - 0.45 * cl((SN * 0.72 - s) / 3), p[2] + 0.45 * cl((s - SN * 0.5) / 3)]; }), [x, y, z] = P[0]; m.tube([[x, y - 2.6 + r % 2, z + 2], [x, y - 0.6, z + 1.9], ...P], 0.42, 3, o); }
  m.tube(BEAM, 0.4, 4, o);
  for (const s of [-1, 1]) { const x = s * 29; m.tube([[x - s * 0.5, g(x, 1) - 2, 1.2], [x + s * 0.3, 20, 0.8], [x, EAVE + 0.6, 1.1]], 0.5, 5, { ...RUST, id: m.id() }); }
}
// растяжки натянуты, колья вбиты наискось — от палатки; сзади подол держат камни
const PEGS = [[-30, -38.4, 3.4], [30, 38.2, 3], [-15, -17, -43], [15, 19, -42.6], [30, 41, -34]];
function stays(m, g) {
  PEGS.forEach(([x, px, pz], i) => { const top = i < 2 ? [x * 0.985, EAVE - 0.4, 1.2] : cloth(Math.sign(x) * (Math.abs(x) - 0.01), 9, g, 0.2), y = g(px, pz); m.tube([top, [px, y + 2.1, pz]], 0.15, 3, ROPE); const a = Math.atan2(px - top[0], pz - top[2]); m.push().move(px, y, pz).rotY(a).rotX(0.5); m.tube([[0, -1.6, 0], [0, 2.6, 0], [0, 3, 0.5], [0, 2.5, 0.9]], 0.27, 4, { ...T(0.24), id: m.id() }); m.pop(); });
  const o = T(0.46, { id: m.id() }); for (const [x, z, r, k] of [[-27, -31.2, 2.2, 1], [-19, -31.6, 1.5, 2], [-7, -31, 2, 3], [3, -31.8, 1.4, 4], [11, -31.2, 2.4, 5], [25, -31.6, 1.9, 6], [31.8, -20, 2, 7], [-31.8, -15, 1.8, 8]]) { m.push().move(x, g(x, z) - 0.4, z).rotY(hh(k, 1, 3) * 6); m.lathe([[r, 0], [r * 1.06, r * 0.5], [r * 0.6, r * 1.05]], 6, { ...o, sz: 0.74, cap: 'u', id: k % 2 ? o.id : m.id() }); m.pop(); }
}
// заплаты: тик от матраса в полоску, одеяло, кусок плаща — каждая пришита чужой рукой
export const PATCHES = [[-27.5, -20, 0.9, 2.9, 1, 0.5], [-12.5, -6, 8.4, 11.2, 2, 0.24], [17, 25.4, 12, 15.4, 3, 0.66], [-24, -17.5, 13.6, 16.6, 4, 0.2], [6.2, 11.6, 4.4, 6.2, 5, 0.26]];
function patches(m, g) {
  for (const [x0, x1, s0, s1, k, t] of PATCHES) { const id = m.id(), P = (x, s) => face(x, s, g, 0.16); sheet(m, P, steps(x0, x1, 1, UX), steps(s0, s1, 1, VS), { ink: { ...T(t), id }, pat: (x, s) => (k === 1 ? [x, s * 3] : [s * 3, x]) }); if (k === 3) for (let i = 0; i < 5; i++) { const a = mix(x0, x1, (i + 0.6) / 4); sheet(m, (x, s) => face(x, s, g, 0.22), [a, a + 0.5], steps(s0 + 0.05, s1 - 0.05, 1, VS), { ink: { ...T(0.1), id } }); } }
}
// полог слева подобран и перехвачен верёвкой: сверху складки сходятся к узлу, ниже расходятся до земли
function curtain(m, g) {
  const tie = 21, N = 13, P = (u, v) => { const y = v * (EAVE - 1), up = cl((y - tie) / (EAVE - 1 - tie)), dn = cl((tie - y) / tie), w = y > tie ? mix(3.2, 11.5, smooth(up)) : mix(3.2, 6.4, smooth(dn)), x0 = y > tie ? mix(-30.2, -29.6, up) : mix(-30.2, -31, dn), x = x0 + u * w, f = Math.sin(u * TAU * 2.75 + 0.6) * mix(0.85, 0.5, up), yy = y < 0.4 ? g(x, 2) + 0.12 : y + (1 - v) * g(x, 2); return [x, yy, 1.9 + f * (1 - 0.5 * Math.exp(-((y - tie) ** 2) / 6)) + 1.5 * dn * dn]; };
  sheet(m, P, steps(0, 1, N), [0, 0.16, 0.36, tie / (EAVE - 1), 0.74, 1], { ink: { ...T(0.3), id: m.id() }, pat: (u, v) => [v * 38, u * 9] }); m.tube([[-30.8, tie + 0.5, 2.6], [-28.6, tie - 0.2, 3.3], [-26.7, tie + 0.3, 2.4], [-28.6, tie + 0.5, 1.2], [-30.8, tie + 0.5, 2.6]], 0.26, 4, { ...ROPE, id: m.id() }); m.tube([[-28.4, tie - 0.3, 3.4], [-28.1, tie - 2.6, 3.9], [-28.5, tie - 4.4, 3.8]], 0.16, 3, ROPE);
}
// порог: пол палатки подвёрнут вверх; где ходят, примят. Нить проходит сквозь него
export const sill = x => 2.7 - 1.5 * Math.exp(-(((x - 9) / 8) ** 2));
function floor(m, g) {
  sheet(m, (x, z) => [x, g(x, -z) + 0.16, -z], steps(-29.4, 29.4, 7), steps(0.2, 20, 4), { ink: { ...T(0.15), id: m.id() } });
  sheet(m, (x, a) => { const h = sill(x), c = Math.cos(a), q = Math.sin(a); return [x, g(x, 0.6) + 0.1 + h * Math.max(0, c), 0.6 + 0.8 * q * (0.6 + 0.16 * h)]; }, [-23.4, -18, -12, -8, -6.5, -5.5, -3, 2, 7, 11, 16, 22, 28.6], [1.5, 0.7, 0, -0.9, -1.5], { ink: { ...T(0.24), id: m.id() }, pat: (x, a) => [x, a * 2] });
}

// ── ТРАВЫ ── пучками вниз головой: полынь, зверобой, тысячелистник — у каждой свой силуэт; висят краем дёрна над обрывом
export const HERBS = Array.from({ length: 6 }, (_, k) => ({ x: [-18.5, -12, -5.6, 7.8, 13.4, 19][k], l: 3.4 + 1.2 * hh(k, 1, 71), kind: k % 3, k }));
const beam = x => { let i = 0; while (i < 3 && x > BEAM[i + 1][0]) i++; const [a, b] = [BEAM[i], BEAM[i + 1]], u = (x - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], u), mix(a[2], b[2], u)]; };
// sway — качание в радианах; far — одним пятном
function herbs(m, sway, far) {
  const twig = { ...T(0.5), id: m.id() }, tie = { ...BONE, id: m.id() }; for (const { x, l, kind, k } of HERBS) {
    const [y, z] = beam(x), a = sway(k), o = { ...T([0.5, 0.3, 0.72][kind], { emis: 0.03 }), id: m.id() }; m.push().move(x, y, z).rotZ(a).rotX(a * 0.5); m.tube([[0, 0, 0], [0, -1.7, 0]], 0.09, 3, tie); m.tube([[0, -1.5, 0], [0, -2.2, 0]], 0.36, 5, tie);
    if (far) { m.poly([[-0.3, -1.8, 0], [0.3, -1.8, 0], [1.8, -1.4 - l, 0.2], [0.9, -2.2 - l, 0.2], [-0.9, -2.2 - l, 0.2], [-1.8, -1.4 - l, 0.2]], o); m.pop(); continue; }
    const n = 9; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, q = l * (1 - 0.25 * u * u) * (0.86 + 0.2 * hh(i, k, 73)), ex = u * 1.7, ez = (hh(i, k, 75) - 0.5) * 1.5, e = [ex, -2 - q, ez], b = [u * 0.25, -1.9, 0]; m.quad([b[0] - 0.07, b[1], b[2]], [b[0] + 0.07, b[1], b[2]], [e[0] + 0.07, e[1], e[2]], [e[0] - 0.07, e[1], e[2]], twig);
      const leafs = kind === 2 ? 1 : 3; for (let j = 0; j < leafs; j++) { const v = 0.45 + 0.5 * (j + 0.5) / leafs, p = b.map((c, d) => mix(c, e[d], v)), s = (i + j) % 2 ? 1 : -1; if (kind === 2) { const w = 1.05; m.poly([[e[0] - w, e[1] - 0.2, e[2] + 0.1], [e[0] - w * 0.4, e[1] - 0.75, e[2] + 0.1], [e[0] + w * 0.4, e[1] - 0.75, e[2] + 0.1], [e[0] + w, e[1] - 0.2, e[2] + 0.1], [e[0], e[1] + 0.35, e[2] + 0.1]], o); } else { const w = kind ? 0.34 : 0.52, d = kind ? 0.95 : 1.5; m.poly([[p[0], p[1] + 0.2, p[2] + 0.1], [p[0] + s * w * 0.4, p[1] - d * 0.5, p[2] + 0.1], [p[0] + s * d * 0.62, p[1] - d, p[2] + 0.1], [p[0] + s * w * 1.5, p[1] - d * 0.35, p[2] + 0.1]], o); } } }
    m.pop(); }
}
// девять жизней столбиком, мелом на доске пола: восемь зачёркнуты
export const LIVES = [-21.5, -4.6];
function lives(m, g) {
  const [x, z] = LIVES, y = Math.max(...[[-3, 5], [3, 5], [-3, -5], [3, -5], [0, 0]].map(([a, b]) => g(x + a, z + b))) + 0.7, R = rnd(905), j = () => (R() - 0.5) * 0.22, o = { ...BONE, emis: 0.12, id: m.id() }; m.push().move(x, y, z).rotY(0.16).rotX(0.02); m.box(-3.4, -0.8, -6.4, 3.4, 0, 6.4, { ...T(0.13), skip: 'db' });
  const stroke = (P, w) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, h = 0.04 + 0.01 * i; m.quad([a[0] - nx, h, -a[1] + ny], [b[0] - nx, h, -b[1] + ny], [b[0] + nx, h, -b[1] - ny], [a[0] + nx, h, -a[1] - ny], o); } };
  for (let k = 0; k < 9; k++) { const v = -5 + k * 1.22, c = j(); stroke([[-1.7 + j(), v + j()], [c, v + j() * 0.6], [1.6 + j(), v + j()]], 0.3); if (k < 8) stroke([[-1.3 + j(), v - 0.6 + j()], [1.35 + j(), v + 0.6 + j()]], 0.2); } m.pop();
}
function saucer(m, g) { const [x, z] = TENT.SAUCER; m.push().move(x, g(x, z) + 0.1, z).lathe([[1.5, 0], [2.7, 0.45], [2.95, 0.85], [2.5, 0.75]], 12, { ...T(0.84), smooth: true }); m.poly(m.ring(12, 0.62, 2.45), { ...BONE, id: m.id() }); m.pop(); }

// ── ВБЛИЗИ ── стежки по заплатам, насечка на арматуре, осыпь у подножия, тонкие бороздки между бороздками отпечатка
export function closeTent(m, g = () => 0) {
  cliff(m, g, { near: true }); const o = { ...ROPE, id: m.id() };
  for (const [x0, x1, s0, s1, k] of PATCHES) { const P = (x, s) => face(x, s, g, 0.26), st = (a, b, c, d) => { const p = P(a, b), q = P(c, d); m.quad([p[0] - 0.07, p[1], p[2]], [p[0] + 0.07, p[1], p[2]], [q[0] + 0.07, q[1], q[2]], [q[0] - 0.07, q[1], q[2]], o); }; for (let i = 0; i < 9; i++) { const x = mix(x0, x1, (i + 0.5) / 9), s = mix(s0, s1, (i + 0.5) / 9), e = 0.16 * (s1 - s0); st(x - 0.2, s0 - e, x + 0.15, s0 + e); st(x - 0.2, s1 - e, x + 0.15, s1 + e); st(x0 - 0.5, s, x0 + 0.5, s + 0.06); st(x1 - 0.5, s, x1 + 0.5, s + 0.06); } }
  { const r = { ...T(0.5), id: m.id() }; for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const y = 4 + i * 2.3, x = s * 29 + s * 0.3 * Math.sin(y * 0.16); m.quad([x - 0.55, y, 1.45], [x + 0.55, y + 0.35, 1.45], [x + 0.55, y + 0.6, 1.45], [x - 0.55, y + 0.25, 1.45], r); } }
  for (let i = 0; i < 16; i++) { const x = -27 + 52 * hh(i, 1, 81), z = -14.4 + 2.6 * hh(i, 2, 81); if (Math.hypot(x - TENT.SLAB[0], z - TENT.SLAB[1]) < 7 || Math.abs(x - 1.5) < 11) continue; const a = hh(i, 3, 81) * 3, w = 0.7 + 0.7 * hh(i, 4, 81), d = 0.5 + 0.3 * hh(i, 5, 81), y = g(x, z) + 0.3, c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + u * c + v * q, y + 0.12 * u, z - u * q + v * c]; m.poly([P(-w, d), P(w * 0.8, d * 0.9), P(w, -d * 0.7), P(-w * 0.7, -d)], i % 3 ? T(0.6, { id: m.id() }) : { ...BONE, id: m.id() }); }
  return m;
}

// ── НЕПОДВИЖНОЕ ──
export function buildTent(m, g = () => 0, opt = {}) {
  skinOf(m, g); bones(m, g); stays(m, g); patches(m, g); curtain(m, g); floor(m, g); cliff(m, g); fossil(m, g); lives(m, g); saucer(m, g);
  TOWN_INK.tent(m, { slope, back: 0.06 }); if (!opt.live) { valance(m, () => 0); herbs(m, () => 0); thread(m, g, {}, () => 0, 0); }
  return m;
}
// свес: край брезента волной; puff(x) — насколько его отнесло
function valance(m, puff, n = 20) { sheet(m, (x, v) => { const [X, y, z] = cloth(x, 0), u = ((x + 30) % 15) / 15, w = 2.1 + 0.55 * Math.sin(u * TAU * 2), p = puff(x); return [X, y - w * v + 0.12 * p * p * v, z + 0.5 * v + Math.max(-0.1, p) * v * (1 + 0.5 * v)]; }, steps(-30, 30, n), n > 12 ? [1, 0.5, 0] : [1, 0], { ink: { ...T(0.18), id: m.id() }, pat: (x, v) => [v * 2, x] }); }
// прямая, натянутая над землёй: ложится только на бугры (выпуклая оболочка). lift(u) — насколько над землёй
export function tautLine(g, x, z0, z1, lift, n = 26) {
  const H = []; for (let i = 0; i <= n; i++) { const z = mix(z0, z1, i / n), p = [z, g(x, z) + lift(i / n)]; while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) >= 0) H.pop(); H.push(p); }
  return z => { for (let i = 1; i < H.length; i++) if (z <= H[i][0]) return mix(H[i - 1][1], H[i][1], (z - H[i - 1][0]) / (H[i][0] - H[i - 1][0])); return H[H.length - 1][1]; };
}
// нить: w(z) — отклонение вбок, pull — насколько её тянут; брезент порога стянут вокруг неё воронкой — тянут нить, тянут и его
function thread(m, g, mem, w, pull, n = 30) {
  const { x, z0, z1 } = TENT.THREAD; if (!mem.top || mem.g !== g) { mem.g = g; mem.top = tautLine(g, x, z0, z1, u => 1.9 - 0.6 * u); } const top = z => mem.top(z) + 0.5 * pull * Math.sin(Math.PI * cl(z / 70)); m.tube(Array.from({ length: n + 1 }, (_, i) => { const z = mix(z0, z1, (i / n) ** 1.35); return [x + w(z), top(z), z]; }), u => 0.13 - 0.085 * u, 3, { tone: 1, code: C.BONE, emis: 0, id: m.id() });
  const y = top(0.6), o = { ...T(0.34), id: m.id() }; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, q = 0.55 + 0.25 * pull; m.tri([x + Math.cos(a) * q, y + Math.sin(a) * q, 1.15], [x + Math.cos(b) * q, y + Math.sin(b) * q, 1.15], [x + w(1.4), y, 1.5 + 1.1 * pull], o); }
}

// кольцо на ровном: по молоку и под каплей
const hoop = (m, x, y, z, a, b, n, o) => { for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => [Math.cos(k / n * TAU), Math.sin(k / n * TAU)]); m.quad([x + p[0] * a, y, z + p[1] * a], [x + p[0] * b, y, z + p[1] * b], [x + q[0] * b, y, z + q[1] * b], [x + q[0] * a, y, z + q[1] * a], o); } };

// ── ЖИВОЕ ── ветер ходит по свесу и по травам.
// Нить: раз в минуту её дёргают с той стороны; переступил — задел, она дрожит, и через две секунды отвечают: два раза. Дёрнули — по молоку круг
export const LINE_ = { EVERY: 60, LONG: 0.9, WAIT: 2.2, GAP: 0.62 };
export const pulls = (t, ans) => { const b = (a, l) => (t > a && t < a + l ? Math.sin(Math.PI * (t - a) / l) : 0); return Math.max(b(Math.floor(t / LINE_.EVERY) * LINE_.EVERY + LINE_.EVERY - 2, LINE_.LONG), ans === undefined ? 0 : Math.max(b(ans, 0.42), b(ans + LINE_.GAP, 0.5))); };
const GUT = [1.5, b => b.hit(1, [[147, 1, 0.5], [294, 0.6, 0.34], [441, 0.3, 0.2], [735, 0.16, 0.12], [1030, 0.08, 0.07]], 1.4).grit(0.12, 4, 700, 2200, 0.8, 0.05)], TUG = [0.7, b => b.hiss(0.5, 160, 900, 0.3, 0, 0.5, 1.2, 60).hit(0.7, [[98, 1, 0.2], [196, 0.5, 0.14], [310, 0.25, 0.08]], 6, 0.1)], FLAP = [0.5, b => b.hiss(1, 120, 1100, 0.16, 0, 0.35, 1.6, 90).hit(0.6, [[74, 1, 0.04], [150, 0.5, 0.026]], 14, 0.05).hiss(0.3, 300, 2200, 0.2, 0.12, 0.2, 1.4)], DRIP = [0.2, b => b.drops(1, 2, 620, 1400, 0.03, 0.004).hiss(0.3, 500, 2600, 0.03)];
export function liveTent(m, tk, E = {}, g = () => 0, mem = {}) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.3); mem.t = t; const x = E.x ?? 0, z = E.z ?? 60, D = Math.hypot(x, z + 6), far = D > 200, wind = E.wind || 0, { THREAD: L, SAUCER: [sx, sz] } = TENT, quiet = E.seam || E.paper;
  const k = E.calm ? 0.4 : 1, gust = 0.3 + 1.9 * wind;
  valance(m, a => k * gust * (0.5 * Math.sin(t * 2.1 + a * 0.16) + 0.3 * Math.sin(t * 3.7 + a * 0.33 + 1)) + (E.wx || 0) * 0.4, far ? 8 : 20);
  // нить: перешёл её — задел
  const side = Math.sign(x - L.x) || 1; if (mem.side && side !== mem.side && z > 1.5 && z < L.z1 - 4 && Math.abs(x - L.x) < 12 && dt) { mem.hit = { t, z }; mem.ans = t + LINE_.WAIT; if (!quiet) sound(E, 'tn-gut', GUT, L.x, z, { R: 90, lv: 0.05 }); } mem.side = side;
  const pull = pulls(t, mem.ans), beat = [[mem.hit, 0.8], [mem.tug, 0.6]].filter(([h]) => h && t - h.t < 2.6).map(([h, a]) => [h.z, t - h.t, a * k * Math.exp((h.t - t) / 0.55)]);              // дрожь бежит по нити от того места, где задели, и от того, где дёрнули
  thread(m, g, mem, q => cl(q / 3) * beat.reduce((s, [z0, age, a]) => s + a * Math.cos(age * (E.calm ? 0 : 38)) * Math.exp(-(((q - z0) / (14 + 46 * age)) ** 2)), 0), pull, far ? 10 : 30);
  if (pull > 0.05 && !mem.on) { mem.on = true; mem.ring = t; mem.tug = { t, z: 80 }; if (!quiet) sound(E, 'tn-tug', TUG, L.x, 2, { R: 120, lv: 0.05, rate: mem.ans && t - mem.ans < 2 ? 1.12 : 0.94 }); } if (pull <= 0.05) mem.on = false;
  herbs(m, i => k * (0.02 * Math.sin(t * 1.1 + i * 2.1) + (0.03 + 0.2 * wind) * Math.sin(t * 1.9 + i * 1.3) * wind * 1.6), far || D > 90); if (far) return;
  // круг по молоку — от каждого рывка
  const r = (t - (mem.ring ?? -9)) / 1.2; if (r > 0 && r < 1) { const q = 2.35 * Math.sqrt(r); hoop(m, sx, g(sx, sz) + 0.75, sz, q - 0.17 * (1 - r) - 0.05, q, 14, { tone: 0, code: C.NIGHT, emis: 0, id: m.id() }); }
  // карман на скате держит дождь: капает со свеса ещё долго после
  const wet = Math.max(AIR.rain, AIR.wet); if (wet > 0.15) { const per = mix(2.6, 0.7, wet), n = Math.floor(t / per), u = t / per - n, px = -22.4 + 1.5 * (roll(n % 31, 3) - 0.5), y0 = cloth(px, 0)[1] - 2.4, yg = g(px, 2.4), fall = u * per, y = y0 - 70 * fall * fall, o = { ...BONE, id: m.id() }; if (y > yg) { const l = Math.min(1.4, 0.3 + 2 * fall); m.quad([px - 0.07, y, 2.2], [px + 0.07, y, 2.2], [px + 0.05, y + l, 2.2], [px - 0.05, y + l, 2.2], o); } else { const s = fall - Math.sqrt((y0 - yg) / 70); if (s < 0.22) hoop(m, px, yg + 0.2, 2.2, 0.28 + 7 * s, 0.4 + 7 * s, 8, o); if (mem.n !== n && !quiet) { mem.n = n; sound(E, 'tn-drip', DRIP, px, 2, { R: 70, lv: 0.03, rate: 0.9 + 0.3 * roll(n % 29, 5) }); } } }
  // порыв хлопнул полотном
  if (!quiet && wind > 0.35) { const n = Math.floor(t / 4.3); if (mem.f !== n) { if (mem.f !== undefined && roll(n % 97, 7) < wind) sound(E, 'tn-flap', FLAP, 20 * (roll(n % 89, 9) - 0.5), -6, { R: 170, lv: 0.03 + 0.03 * wind, rate: 0.8 + 0.3 * roll(n % 83, 2) }); mem.f = n; } }
}
export const TENT_FEET = [[-30, 30, -29, -26], [-31, -29, -28, 1], [29, 31, -28, 1], [-28.5, 28, -26, -14.5]], TENT_CLEAR = [-34, 34, -34, 8];
export const TENT_MORE = { live: liveTent, own: paced(), view: [88, 4], close: { r: 84, build: closeTent } };
