// ═══════════════════════════════════════
// ВХОД В ПОДЗЕМКУ · мачта дирижабля №3 (север 7, ar_112). Свод — cartways.js, общее — waykit.js, соседи — way_towers.js
//   Канон тыла: «Однажды в туман в этот дом влетел бомбардировщик. Раненую лифтёршу повезли вниз, тросы оборвались, и кабина упала с семьдесят пятого этажа. Она выжила: на дне шахты кольцами лёг оборванный
//   трос и принял кабину, как пружина.» Эмпайр-стейт-билдинг, 28 июля 1945 года, Бетти Лу Оливер, двадцать лет. Погибли четырнадцать человек, трое в самолёте и одиннадцать в доме: рядом ничего не прибавлено и ничего не шутит. Витки на дне — слово канона; найденные источники говорят о воздушной подушке в шахте.
//   Нижние двери шахты раздвинуты ломом — на кромках вмятины. Сразу под порогом — витки: трос толстый, лёг кругами один на другой. Дальше чернота и скобы на задней стене. Над дверью полукруг
//   указателя: стрелка легла на самый низ, там и стоит. Первое нажатие — пробуют витки ногой: подались и поднялись. Держат.
//   Наше: портал, вмятины от лома, шаг на витки.
// Место: у тыла слева низина, земля там на шестнадцать единиц ниже стен — подвальный этаж вышел наружу. Шахта уходит под дом.
// Оси входа: x — вправо для стоящего лицом к дверям, z — наружу, начало — порог на земле; стена дома — в 14 единицах за порогом, её низ — на высоте 16.
// ═══════════════════════════════════════
import { frame, feet, tray, T, NIGHT, BONE, TAU, smooth, roll } from './waykit.js';
import { hit } from './roadkit.js';
import { face, lift, once, around, spot } from './way_towerkit.js';
import { yard } from './way_bed.js';

export const OUT = [0.18, -0.984], F = frame(OUT), AT = spot([14305, 2862], OUT, -66, 14);
export const D = { W: 11.5, OUT: 19, TOP: 31, WALL: -14, SOFFIT: 15, BACK: -33, PIT: -44, SILL: 1.2 };
const STONE = (tone, more) => ({ ...T(tone), emis: 0.13, ...more }), STEEL = (tone, more) => ({ ...T(tone), emis: 0.08, ...more });

// ── портал ── известняк уступами, как сам дом; на косяках рёбра
function portal(m, G) {
  const { W, OUT: O, TOP, WALL, SILL } = D, y0 = Math.min(G(-O, 0), G(O, 0), G(-O, WALL), 0) - 5;
  for (const s of [-1, 1]) {
    m.box(s < 0 ? -O : W, y0, WALL - 1, s < 0 ? -W : O, 36, 0, { ...STONE(0.66), id: m.id(), skip: 'db' });
    for (const x of [13.4, 16.6]) m.box(s * x - 0.8, 2.4, 0, s * x + 0.8, 33.4, 0.9, { ...STONE(0.86), id: m.id(), skip: 'b' });
    m.box(s * 15.2 - 4.6, y0, 0, s * 15.2 + 4.6, 2.4, 1.6, { ...STONE(0.72), id: m.id(), skip: 'bd' });
  }
  m.box(-W, TOP, WALL - 1, W, 36, 0, { ...STONE(0.66), id: m.id(), skip: 'blr' }); m.box(-15.4, 36, WALL - 1, 15.4, 41.4, -0.7, { ...STONE(0.7), id: m.id(), skip: 'bd' }); m.box(-10.4, 41.4, WALL - 1, 10.4, 45.6, -1.4, { ...STONE(0.74), id: m.id(), skip: 'bd' });
  // порог
  m.box(-W - 1.2, y0, -2, W + 1.2, SILL, 3.2, { ...STONE(0.78), id: m.id(), skip: 'db' }); m.box(-W, SILL, -2.6, W, SILL + 0.45, -1.2, { ...STEEL(0.3), id: m.id(), skip: 'd' });
  // стальная рама
  for (const s of [-1, 1]) m.box(s * W - (s > 0 ? 1.1 : 0), SILL, -2.4, s * W + (s > 0 ? 0 : 1.1), TOP, 0.35, { ...STEEL(0.34), id: m.id(), skip: 'db' }); m.box(-W, TOP - 1.1, -2.4, W, TOP, 0.35, { ...STEEL(0.34), id: m.id(), skip: 'lrb' });
}
// указатель этажей: полукруг с делениями, без цифр; стрелка — на самом низу
function dial(m) {
  const cy = 32.7, R = 7.4, z = 0.1, arc = (r, n = 14) => Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI * k / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; }), O = arc(R), I = arc(R - 1), id = m.id();
  m.poly([...O.map(([x, y]) => [x, y, z + 0.5])], { ...NIGHT, id: m.id() }); for (let k = 0; k + 1 < O.length; k++) m.quad([I[k][0], I[k][1], z + 0.8], [O[k][0], O[k][1], z + 0.8], [O[k + 1][0], O[k + 1][1], z + 0.8], [I[k + 1][0], I[k + 1][1], z + 0.8], { ...BONE, id }); m.box(-R, cy - 0.9, z, R, cy, z + 0.8, { ...BONE, id, skip: 'b' });
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (0.06 + 0.88 * k / 8), c = Math.cos(a), s = Math.sin(a), p = (r, w) => [c * r - s * w, cy + s * r + c * w, z + 0.75]; m.quad(p(4.7, -0.17), p(5.9, -0.17), p(5.9, 0.17), p(4.7, 0.17), { ...BONE, id: 222 }); }
  { const a = Math.PI * 0.985, c = Math.cos(a), s = Math.sin(a), p = (r, w) => [c * r - s * w, cy + 0.3 + s * r + c * w, z + 0.95]; m.tri(p(-1.6, 0.62), p(-1.6, -0.62), p(5.6, 0), { ...T(0.62), emis: 0.5, id: m.id() }); m.box(-0.8, cy - 0.5, z + 0.6, 0.8, cy + 1.1, z + 1.2, { ...STEEL(0.5), id: m.id(), skip: 'b' }); }
}
// створки: сталь с рисунком тридцатых; раздвинуты ломом, правая сошла с паза. Кромки смяты там, где лом упирали
const BENT = [[13.6, 1.5, 1.7], [23.2, 1, 1.2]], dent = y => BENT.reduce((n, [at, d, w]) => n + d * Math.exp(-(((y - at) / w) ** 2)), 0), edgeOf = (y, s) => 5.1 - dent(y + (s > 0 ? 0.9 : 0)) * (s > 0 ? 0.8 : 1);
function leaves(m) {
  const { W, TOP, SILL } = D, h = TOP - SILL - 1.6, Y = [0, 8, 11, 12.2, 13.4, 14.6, 16.2, 21, 22.4, 23.6, 25, h];
  for (const s of [-1, 1]) {
    m.push().move(s * W, SILL + 0.6, -3.1); if (s > 0) m.rotY(0.1).rotZ(-0.035).move(0, 0, 0.5); const id = m.id(), rim = m.id(), steel = { ...STEEL(0.5), id }, to = [0, 10, 60];
    for (let j = 0; j + 1 < Y.length; j++) { const [y0, y1] = [Y[j], Y[j + 1]], a = edgeOf(y0, s), b = edgeOf(y1, s), f = y => 0.9 * dent(y); face(m, [[0, y0, 0], [-s * (a - 1.1), y0, 0], [-s * (b - 1.1), y1, 0], [0, y1, 0]], steel, to); face(m, [[-s * (a - 1.1), y0, 0], [-s * a, y0, f(y0)], [-s * b, y1, f(y1)], [-s * (b - 1.1), y1, 0]], { ...STEEL(0.9), emis: 0.2, id: rim }, to); face(m, [[-s * a, y0, f(y0)], [-s * a, y0, -1.1], [-s * b, y1, -1.1], [-s * b, y1, f(y1)]], { ...STEEL(0.3), id: rim }, [-s * 60, 10, 0]); }
    for (const u of [0.9, 1.9, 2.9]) face(m, [[-s * u, 2, 0.06], [-s * (u + 0.36), 2, 0.06], [-s * (u + 0.36), h - 2.4, 0.06], [-s * u, h - 2.4, 0.06]], { ...NIGHT, id }, to);
    m.pop();
  }
}
// нутро: над порогом ниша в четырнадцать единиц, под низом стен — ход под дом. Всё чёрное; светлее только верх задней стенки, где скобы
function inside(m) {
  const { W, TOP, WALL, SOFFIT, BACK, PIT, SILL } = D, N = () => ({ ...NIGHT, id: m.id() });
  face(m, [[-W, SOFFIT, WALL + 1], [W, SOFFIT, WALL + 1], [W, TOP, WALL + 1], [-W, TOP, WALL + 1]], N(), [0, 20, 40]); face(m, [[-W, SOFFIT, WALL + 1], [W, SOFFIT, WALL + 1], [W, SOFFIT, BACK], [-W, SOFFIT, BACK]], N(), [0, -40, -20]);
  for (const s of [-1, 1]) { face(m, [[s * W, PIT, BACK], [s * W, PIT, -2], [s * W, SOFFIT, -2], [s * W, SOFFIT, BACK]], { ...T(0.12), emis: 0.03, id: m.id() }, [0, 0, -15]); face(m, [[s * W, SOFFIT, WALL], [s * W, SOFFIT, -2], [s * W, TOP, -2], [s * W, TOP, WALL]], { ...T(0.12), emis: 0.03, id: m.id() }, [0, 20, -8]); }
  for (const [a, b, t] of [[SOFFIT, -7, 0.34], [-7, -15, 0.2], [-15, PIT, 0]]) face(m, [[-W, b, BACK], [W, b, BACK], [W, a, BACK], [-W, a, BACK]], t ? { ...T(t), emis: 0.05, id: m.id() } : N(), [0, 0, 40]);
  face(m, [[-W, PIT, -2], [W, PIT, -2], [W, SILL, -2], [-W, SILL, -2]], { ...T(0.2), id: m.id() }, [0, 0, -40]); face(m, [[-W, PIT, BACK], [W, PIT, BACK], [W, PIT, -2], [-W, PIT, -2]], N(), [0, 40, -10]);
  // скобы на задней стене, за витками
  for (let k = 0; k < 11; k++) { const y = 12.6 - k * 4.4, dk = smooth((-y - 2) / 22), ink = k < 5 ? { ...BONE, id: m.id() } : { ...T(0.8 - 0.6 * dk), emis: 0.3 * (1 - dk), id: m.id() }; m.box(-0.6, y - 0.45, BACK + 3, 8.4, y + 0.45, BACK + 3.9, { ...ink, skip: 'b' }); for (const x of [-0.6, 7.5]) m.box(x, y - 0.45, BACK, x + 0.9, y + 0.45, BACK + 3, { ...ink, skip: 'fb' }); }
}
// подход: справа к порогу съезжает склон — отгребён
const YARD = yard(F, { x: [-23, 27], z: [-2, 70], gate: 19, B: 11, h: (x, z) => -0.9 * smooth(z / 16), path: z => 1 - 2 * Math.sin(z * 0.05), w: z => 4.4 + 0.6 * Math.sin(z * 0.33) });
export function buildMast(m, g, o = {}) {
  const W0 = (x, z) => g(...F.world(x, z)), G = YARD.ground(W0); F.into(m); YARD.build(m, W0, g.tone ?? 0.5, o.hot); portal(m, G); dial(m); leaves(m); inside(m); if (o.hot) coil(m, 0);           // после огня живое формы не собирается (main.js putForm, quiet): витки — неподвижные
  const v0 = m.p.length / 3; tray(m, [[-0.8, 28.6, -8.6], [-4, 25, -3.8], [-4, 3, -3.8], [-4, D.PIT, -4.6]], { up: [0, 0, 1], w: 1.5 }); lift(m, v0, 0.34); m.pop();
}

// ── живое ── витки. p — насколько придавили (0 — стоят): верхние садятся, нижние почти нет; под весом кольца чуть расходятся
export const COIL = { X: 1.2, Z: -13.2, R: 7.9, Y: 2.5, PITCH: 2.35, TURNS: 5.5, SEG: 15, GIVE: 5.2 };
function coil(m, p) {
  const { X, Z, R, Y, PITCH, TURNS, SEG, GIVE } = COIL, n = Math.round(TURNS * SEG), P = [];
  for (let k = 0; k <= n; k++) { const q = k / SEG, a = q * TAU + 2.2, deep = q / TURNS, r = R * (1 + 0.035 * p) + 0.75 * Math.sin(q * 2.9 + 1) + 0.4 * Math.sin(a * 2 + q); P.push([X + 0.7 * Math.sin(q * 1.9) + Math.sin(a) * r, Y - q * PITCH - 0.5 * Math.sin(a + q * 1.3) - p * GIVE * Math.max(0, 1 - deep) ** 1.5, Z + 0.6 * Math.cos(q * 2.3) + Math.cos(a) * r]); }
  const rope = (L, t, e, id) => m.tube(L, 0.98, 5, { ...T(t), emis: e, hatch: 'ring', slant: 1.1, id }); const c = Math.round(SEG * 2.6), d = Math.round(SEG * 4.1); rope(P.slice(0, c + 1), 1, 0.55, 190); rope(P.slice(c, d + 1), 0.85, 0.3, 191); rope(P.slice(d), 0.6, 0.12, 192);
  // оборванный конец: прислонён к стенке, пряди врозь
  const a = P[0], E = [[a[0], a[1], a[2]], [a[0] + 1.2, a[1] + 1.6, a[2] - 2.6], [9.6, 5.6 - p * 1.6, a[2] - 4.4], [10, 10.4 - p * 1.2, a[2] - 4]]; rope(E, 1, 0.55, 190); const e = E[3]; for (let k = 0; k < 7; k++) { const q = k / 7 * TAU, x = Math.cos(q), z = Math.sin(q), h = 2.4 + 1.8 * roll(k, 4), r = 0.9 + roll(k, 6); m.tri([e[0] + x * 0.8 - z * 0.24, e[1] - 0.3, e[2] + z * 0.8 + x * 0.24], [e[0] + x * 0.8 + z * 0.24, e[1] - 0.3, e[2] + z * 0.8 - x * 0.24], [e[0] - 0.3 + x * r, e[1] + h, e[2] + z * r], { ...BONE, id: 190 }); }
}
// нажим ногой: за полсекунды вниз, постоял, отпустил — витки поднимаются и дважды качаются
export const press = t => (!(t >= 0) ? 0 : t < 0.55 ? smooth(t / 0.55) : t < 1.15 ? 1 : t > 9 ? 0 : Math.exp(-(t - 1.15) * 1.25) * Math.cos((t - 1.15) * TAU * 0.95));
export function liveMast(m, tk, E, g, mem = {}) {
  const t = E.deed, [x, z] = F.world(COIL.X, COIL.Z); F.into(m); once(mem, t, [[0.05, () => E.sfx && E.sfx.strain && E.sfx.strain(0.5)], [1.2, () => E.sfx && E.sfx.creak && E.sfx.creak()], [1.62, () => hit(E, 'chain', x, z, { lv: 0.04, rate: 0.7, soft: 1.8 })], [2.7, () => hit(E, 'chain', x, z, { lv: 0.018, rate: 0.75, soft: 2 })]]);
  coil(m, press(t) * (E.calm ? 0.6 : 1)); m.pop();
}
export const MAST = {
  rows: [['way_mast', AT, { stone: true }, buildMast, 1, [0, 0], feet(F, [[-15.5, -5.6, 8], [-7.6, -5.6, 7.4], [0, -5.6, 7.4], [7.6, -5.6, 7.4], [15.5, -5.6, 8], [-13, -14, 8], [0, -14, 8], [13, -14, 8]]), [-26, 26, -34, 78], { live: liveMast, lives: [], view: [120, 4], holes: [['p', ...[[-D.W, D.BACK], [D.W, D.BACK], [D.W, -2], [-D.W, -2]].map(q => F.world(...q))], YARD.hole], floor: YARD.floor, floorBox: around(F, -23, 27, -2, 70) }]],
  door: { station: 'ar_112', thing: 'way_mast', at: AT, out: OUT, steps: 14, how: 'rungs' },
};
