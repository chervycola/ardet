// ═══════════════════════════════════════
// ВХОД В ПОДЗЕМКУ · отель-пластина (юг 8, ar_123). Свод — cartways.js, общее — waykit.js, соседи — way_towers.js
//   Канон тыла: «Сзади лифтовая шахта открыта на все этажи, тросы срезаны. Бассейн во дворе засыпан; из него растёт инжир.»
//   Прототип — «Холидей-Инн» в Бейруте: год работы, война, «битва отелей», потом дом разобрали на лом до бетона. Трос срезали там, докуда достала рука: концы висят на уровне глаз.
//   У входа две лестницы. Хромированная, для гостей, ведёт в бассейн — и кончается в земле. Скобы в шахте ведут вниз, по ним и ходят: верхние стёрты добела, а на пороге лежит матрас с лежака —
//   спускаются спиной вперёд, с колен. Инжир вырос из бассейна, но воды там давно нет: корень прошёл под бортом и ушёл в шахту. Через него перешагивают.
//   После огня дерева и матраса нет; корень внизу, в сырости, цел — от него идёт новый побег.
//   Наше: место срезов, матрас, корень в шахте, поручни бассейна, побег после огня (что инжир так отрастает, — по памяти, источника не нашлось). Корни фикуса и вправду ходят за водой и снимают плиты с бортов.
// Оси входа: x — вправо для стоящего лицом к шахте, z — наружу, начало — порог на земле. Стена отеля — в 26 единицах за порогом, плита соседа — справа, от x = 54.
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { frame, feet, tray, T, NIGHT, BONE, TAU, cl, mix, smooth, roll } from './waykit.js';
import { hit } from './roadkit.js';
import { face, lift, once } from './way_towerkit.js';
import { yard } from './way_bed.js';

export const AT = [13079, 21010], OUT = [0.04, 0.999], F = frame(OUT);
export const S = { W: 12, OUT: 16, BACK: -22, WALL: -26, TOP: 288, PIT: -46, SILL: 1.2 }, SLAB = [47, 103, 139, 175, 211, 247, 283];                  // перемычки — на высоте плит самого отеля
const CONC = (tone, more) => ({ ...T(tone), emis: 0.1, ...more });

// ── шахта ── бетонная обойма по всей высоте: спереди стенки нет, на каждом этаже — перемычка, за ней чёрный проём без дверей
function shaft(m, G) {
  const { W, OUT: O, BACK, WALL, TOP, PIT, SILL } = S; let y0 = -8;
  SLAB.forEach((y, j) => { const y1 = j === SLAB.length - 1 ? TOP : y + 5, t = 0.6 + 0.05 * (roll(j, 3) - 0.5), post = { ...CONC(t), id: m.id() }, side = { ...CONC(t - 0.08), id: m.id() };
    for (const s of [-1, 1]) {
      const a = s < 0 ? -O : W, b = s < 0 ? -W : O; m.box(a, y0, -5, b, y1, 0, { ...post, skip: 'dub' });
      face(m, [[s * (O - 0.7), y0, WALL], [s * (O - 0.7), y0, -5], [s * (O - 0.7), y1, -5], [s * (O - 0.7), y1, WALL]], side, [s * 200, y0, -10]);
      if (j) face(m, [[s * W, y0, BACK], [s * W, y0, -5], [s * W, y1, -5], [s * W, y1, BACK]], { ...T(0.2), id: 200 + s }, [0, y0, -10]);
    }
    m.box(-W, y, -4.6, W, y1, -0.3, { ...CONC(t + 0.04), id: m.id(), skip: 'lr' });
    if (j) { const lo = y0, id = m.id(); m.box(-7, lo, BACK - 1, 7, lo + 27, BACK + 0.25, { ...NIGHT, id: m.id(), skip: 'blrud' }); m.quad([-W, lo, BACK], [W, lo, BACK], [W, y1, BACK], [-W, y1, BACK], { ...T(0.3), emis: 0.05, id }); m.box(-8.4, lo - 1.6, BACK, 8.4, lo, BACK + 1.8, { ...CONC(0.8), id: m.id(), skip: 'b' }); }
    y0 = y1; });
  // нутро у земли и приямок: чем ниже, тем чернее; дна не видно
  const bands = [[47, SILL, 0.12, 0.05], [SILL, -2.4, 0.72, 0.13], [-2.4, -8.6, 0.2, 0.04], [-8.6, PIT, 0, 0]];
  bands.forEach(([a, b, t, e], k) => { const ink = t ? { ...T(t), emis: e } : NIGHT, id = m.id(); face(m, [[-W, b, BACK], [W, b, BACK], [W, a, BACK], [-W, a, BACK]], { ...ink, id }, [0, b, 40]); for (const s of [-1, 1]) face(m, [[s * W, b, BACK], [s * W, b, k ? -2 : -5], [s * W, a, k ? -2 : -5], [s * W, a, BACK]], { ...ink, id: m.id() }, [0, b, -10]); if (k) face(m, [[-W, b, -2], [W, b, -2], [W, a, -2], [-W, a, -2]], { ...ink, id: m.id() }, [0, b, -20]); });
  face(m, [[-W, PIT, BACK], [W, PIT, BACK], [W, PIT, -2], [-W, PIT, -2]], NIGHT, [0, 0, -10]);
  m.box(-6.5, SILL, BACK, 6.5, 30, BACK + 0.3, { ...NIGHT, id: m.id(), skip: 'b' });
  // порог: плита и стальной паз, по которому ходили двери
  m.box(-O - 1, -7, -2, O + 1, SILL, 3.4, { ...CONC(0.7), id: m.id(), skip: 'd' }); m.box(-W, SILL, -2.6, W, SILL + 0.5, -1.4, { ...T(0.24), id: m.id(), skip: 'd' });
  // машинное отделение: без него шахты не бывает; окно пустое
  m.box(-20, TOP, -30, 20, TOP + 23, 2.5, { ...CONC(0.6), skip: 'd' }); m.box(-22, TOP + 23, -32, 22, TOP + 26, 4.5, { ...CONC(0.66), id: m.id() }); m.box(-9, TOP + 7, 2.5, 9, TOP + 16, 2.8, { ...NIGHT, id: m.id(), skip: 'b' });
  // направляющие кабины
  for (const s of [-1, 1]) m.box(s * W - (s > 0 ? 1.1 : 0), PIT, -14.4, s * W + (s > 0 ? 0 : 1.1), TOP, -12.8, { ...T(0.5), emis: 0.08, id: m.id(), skip: 'ud' });
}
// оспины — короткими очередями, как и по самому отелю
function scars(m) {
  for (const [x, y, dx, dy, n] of [[-14.6, 29, 0.55, 3.1, 5], [13.2, 40, 0.6, 3.6, 4], [14.9, 9.5, -0.5, 2.7, 3], [-13.2, 66, 0.3, 4.4, 4]]) for (let k = 0; k < n; k++) { const r = 0.34 + 0.3 * roll(k, y), id = m.id(), at = (q, z) => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + k; return [x + dx * k + 0.5 * (roll(k, x) - 0.5) + Math.cos(a) * q * (0.75 + 0.6 * roll(i, k + y)), y + dy * k + Math.sin(a) * q * (0.75 + 0.6 * roll(k + y, i)), z]; }); m.poly(at(r * 2.1, 0.05), { ...CONC(1), id }); m.poly(at(r, 0.1), { ...NIGHT, id }); }
}
// ── скобы ── по правому боку, от порога достать рукой; верхние стёрты ладонями и подошвами
export const RUNG = { TOP: 25, STEP: 4.4, N: 15, Z: [-3.2, -11.6], REACH: 4.6 };
function rungs(m) {
  for (let k = 0; k < RUNG.N; k++) { const y = RUNG.TOP - k * RUNG.STEP, dk = smooth((-y - 4) / 26), ink = k < 8 ? { ...BONE, id: m.id() } : { ...T(0.8 - 0.6 * dk), emis: 0.3 * (1 - dk), id: m.id() }, x = S.W, a = x - RUNG.REACH, [z1, z0] = RUNG.Z, h = 0.45; m.box(a, y - h, z0, a + 2 * h, y + h, z1, ink); for (const z of k < 9 ? [z0, z1 - 2 * h] : [z0]) m.box(a + 2 * h, y - h, z, x, y + h, z + 2 * h, { ...ink, skip: 'lr' }); }
}
// ── бассейн ── борт скруглён; дальний край ушёл под плиту соседа, засыпан вровень. У борта — поручни лестницы: ведут в землю
const RIM = (() => { const L = [[58, -17], [29, -17]]; for (let k = 1; k < 5; k++) { const a = k / 5 * TAU / 4; L.push([29 - 9 * Math.sin(a), -8 - 9 * Math.cos(a)]); } L.push([20, -8], [20, 17]); for (let k = 1; k < 5; k++) { const a = k / 5 * TAU / 4; L.push([29 - 9 * Math.cos(a), 17 + 9 * Math.sin(a)]); } L.push([29, 26], [58, 26]); return L; })();
const along = (L, step) => { const out = []; let left = 0; for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = left; while (d < l) { out.push([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]); d += step; } left = d - l; } return out; };
export const CRACK = [20, 5];                                                              // где борт взломан корнем
function pool(m, G) {
  const P = along(RIM, 5.6);
  for (let k = 0; k + 1 < P.length; k++) { const [x0, z0] = P[k], [x1, z1] = P[k + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, near = Math.hypot((x0 + x1) / 2 - CRACK[0], (z0 + z1) / 2 - CRACK[1]), up = near < 5 ? 1.8 - near * 0.2 : 0, y = Math.min(G(x0, z0), G(x1, z1)) + 1.3 + 0.3 * (roll(k, 5) - 0.5) + up * 0.5;
    m.push().move((x0 + x1) / 2, y, (z0 + z1) / 2).rotY(Math.atan2(-(z1 - z0), x1 - x0)).rotZ(up * 0.12 * (z0 + z1 > 2 * CRACK[1] ? 1 : -1)).rotX((roll(k, 6) - 0.5) * 0.06); m.box(-l / 2 + 0.12, -3.5, -2.2, l / 2 - 0.12, 0, 2.2, { ...CONC(0.86), id: m.id(), skip: 'd' }); m.pop(); }
  for (const z of [10.6, 18]) m.tube([[16.4, G(16, z) - 1, z], [16.4, G(16, z) + 8, z], [17.2, 10.6 + G(16, z), z], [19.4, 12 + G(16, z), z], [22, 11.4 + G(16, z), z], [23.6, 9 + G(16, z), z], [24, 5 + G(16, z), z], [24, G(24, z) - 2, z]], 0.62, 5, { ...BONE, id: m.id() });
}

// ── инжир ── стволы из одного корня, кора светлая и гладкая, листья — лапами, на концах ветвей
const STEMS = [[[42, -3, 4], [40.5, 9, 5], [36, 21, 8], [32, 31, 11], [30, 38, 12.5]], [[43, -2, 3.6], [45, 11, 2.6], [50, 22, 0], [56, 30, -3], [61, 34, -5]], [[42.4, -2, 3], [42, 14, 1.6], [43.6, 28, -1], [42, 40, -3], [41, 49, -4]], [[43.4, -2, 5], [46, 9, 8], [51, 18, 14], [54, 27, 19], [55, 33, 22]], [[36, 21, 8], [38, 30, 14], [41, 36, 18]], [[43.6, 28, -1], [49, 36, 2], [54, 42, 5]], [[50, 22, 0], [52, 26, -9], [54, 33, -15]]];
const TUFT = [[30, 38, 12.5, 8], [61, 34, -5, 7], [41, 49, -4, 9], [55, 33, 22, 8], [41, 36, 18, 8], [54, 42, 5, 8], [54, 33, -15, 6], [33.5, 29, 9.5, 4], [42.6, 38, -2.6, 6], [57, 31, -3, 4], [52.4, 24, 16, 4], [47, 33, 1, 5]];
// лист: пять долей от черешка; O — где держится, U — куда смотрит, L — длина; V — куда развёрнут вширь (сам по себе лежит плашмя)
function leaf(m, O, U, L, ink, lobes = 5, V = null) {
  const h = Math.hypot(U[0], U[2]) || 1; V ||= [U[2] / h, 0, -U[0] / h]; const N = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], up = N[1] < 0 ? -1 : 1, P = (u, v, n) => [0, 1, 2].map(k => O[k] + (U[k] * u + V[k] * v + N[k] * up * n) * L);
  for (const [a, l, w, d] of [[0, 1, 0.21, 0.16], [0.8, 0.82, 0.19, 0.2], [-0.8, 0.82, 0.19, 0.2], [1.75, 0.46, 0.17, 0.08], [-1.75, 0.46, 0.17, 0.08]].slice(0, lobes)) { const c = Math.cos(a), s = Math.sin(a), q = (u, v, n) => P(u * c - v * s, u * s + v * c, n); face(m, l < 0.5 ? [q(-0.04, 0, 0), q(l * 0.6, -w, 0.02), q(l, 0, -d), q(l * 0.6, w, 0.02)] : [q(-0.04, 0, 0), q(l * 0.6, -w, 0.03), q(l * 0.97, -w * 0.4, -d), q(l * 0.97, w * 0.4, -d), q(l * 0.6, w, 0.03)], ink, P(0.3, 0, 30)); }
}
function figTree(m) {
  const v0 = m.p.length / 3, bark = { ...T(0.66), emis: 0.08, id: m.id(), hatch: 'along' };
  STEMS.forEach((P, k) => m.sweep(spline(P, 2), u => mix(k < 4 ? 2.3 : 1.2, 0.55, Math.min(1, u * 1.05)), k < 4 ? 5 : 4, { ...bark, id: k < 4 ? bark.id : m.id() }));
  TUFT.forEach(([x, y, z, n], t) => { const id = m.id(); for (let k = 0; k < n; k++) { const a = k * 2.399 + t * 1.3, e = mix(0.55, -0.75, (k + 0.5) / n), c = Math.cos(e), U = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c], L = 8.4 + 2 * roll(k, t), r = 1.6 + 1.4 * roll(k, t + 20); leaf(m, [x + U[0] * r, y + U[1] * r * 0.5 + 0.6, z + U[2] * r], U, L, { ...T(0.46 + 0.16 * roll(k, t + 40)), emis: 0.1, id }); } });
  for (const [x, y, z] of [[31, 35, 14], [33, 35.5, 10], [42.6, 33, 19], [54, 30, 22.6], [35.6, 27, 11]]) m.push().move(x, y, z).lathe([[0, -1.3], [1.15, -0.5], [0.8, 0.6], [0, 1.4]], 5, { ...T(0.1), id: m.id() }).pop();
  wind(m, v0, 0.6);
}
// листву ведёт ветер мира: вес качания — в графе узора, как у деревьев (render.js MODEL_VS)
function wind(m, v0, k) { const O = m.V(0, 0, 0); for (let i = v0, n = m.p.length / 3; i < n; i++) { const w = k * smooth((m.p[i * 3 + 1] - O[1] - 8) / 42); if (w < 0.004) continue; m.q[i * 4] = O[0]; m.q[i * 4 + 1] = O[2]; m.q[i * 4 + 2] = 0; m.q[i * 4 + 3] = w; } }
// корни: от ствола под борт, вдоль порога — и через край вниз, к воде. Поверху — сгорят (ROOTS), внизу, в сырости, — нет (DOWN)
const ROOTS = [
  [[[40, 0.9, 5], [34, 1.6, 5.4], [27, 1.1, 4], [21.4, 2.3, 4.8], [16.6, 1.1, 6.6], [10, 0.9, 6.9], [4, 1, 5.5], [-2, 0.9, 6.4], [-6.8, 1.4, 5.2], [-9.8, 2.3, 1.8], [-10.6, 2, -2.4]], 2, 1.05, 6],
  [[[36, 1.2, 6.2], [28, 0.6, 8], [21.6, 1.8, 8.6], [16, 0.4, 9.8], [8, 0.5, 8.9], [1, 0.3, 9.4], [-5, 0.7, 7.4], [-7.6, 1.8, 3.6], [-7.8, 1.9, -1.6]], 1.15, 0.6, 4],
  [[[27, 0.7, 4], [22, 1.6, 1.4], [18, 0.5, 4.4], [12, 0.4, 4.6], [4.6, 0.5, 4.3], [-4, 0.3, 4.2], [-12, 0.5, 4.8], [-17, 0.2, 7], [-21, -0.6, 8]], 0.8, 0.35, 3],
  [[[16.6, 0.8, 7], [12, 0.4, 11.6], [5, 0.3, 13.6], [-1, -0.5, 13]], 0.7, 0.3, 3],
];
const DOWN = [[[[-10.6, 2, -2.4], [-11.1, 0.4, -6.4], [-10.9, -3.4, -11], [-11.2, -8, -15.4], [-10.4, -15, -18.4], [-10.8, -26, -19.4], [-10.2, -44, -20]], 1.05, 0.6, 5], [[[-7.8, 1.9, -1.6], [-8.6, -0.6, -3.4], [-9.8, -6, -4.6], [-10.2, -18, -5.4]], 0.6, 0.35, 3]];
const rootInk = m => ({ ...T(0.36), emis: 0.03, hatch: 'along', id: m.id() });
const strand = (m, [P, r0, r1, n], G) => m.sweep(spline(P.map(([x, y, z]) => [x, y + (G && z > 3.4 ? G(x, z) : 0), z]), 2), (u, a) => mix(r0, r1, Math.sqrt(u)) * (1 + 0.2 * Math.sin(u * 23 + a * 2) + 0.16 * Math.sin(u * 47 - a * 3)), n, rootInk(m));
function root(m, G) {
  for (const q of ROOTS) strand(m, q, G);
  // где через корень перешагивают — стёрт
  const P = spline(ROOTS[0][0].slice(4, 9), 4).filter(p => p[0] < 7.4 && p[0] > -4.4); m.leaf(P.map(([x, y, z]) => [x, y + G(x, z) + 1.42, z]), u => 0.85 * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.6, [0, 0, 1], [0, 1, 0], { ...BONE, id: m.id(), thin: true, fold: 0.1 });
}
// матрас с лежака, полосатый: край перекинут через порог. Продавлен там, где встают на колени
function pad(m) {
  const top = [[3.9, 1.3], [4.3, 2.2], [3.7, 3.2], [2.2, 3.4], [0.4, 2.7], [-1.4, 3], [-2.7, 3], [-3.7, 1.9], [-4, -0.4], [-3.9, -3.4], [-4.1, -6]], id = [m.id(), m.id()], n = 7, x0 = -3.6, w = 11.6 / n;
  for (let k = 0; k < n; k++) for (let i = 0; i + 1 < top.length; i++) { const dip = (x, y, z) => y - (z < 3 && z > -2.4 && y > 1.6 ? 0.5 * Math.sin(Math.PI * cl((x - x0) / 11.6, 0, 1)) : 0), a = x0 + k * w, b = a + w, [z0, y0] = top[i], [z1, y1] = top[i + 1]; face(m, [[a, dip(a, y0, z0), z0], [b, dip(b, y0, z0), z0], [b, dip(b, y1, z1), z1], [a, dip(a, y1, z1), z1]], { ...(k & 1 ? NIGHT : BONE), id: id[k & 1] }, [2, 1 + (i < 3 ? 1 : 40), i < 7 ? 60 : -40]); }
  for (const s of [0, 1]) { const x = x0 + s * 11.6; face(m, [...top.slice(0, 8).map(([z, y]) => [x, y, z]), [x, 1.2, -2.6]], { ...T(0.5), emis: 0.1, id: m.id() }, [s ? 100 : -100, 1, 0]); }
}
// новый побег — из корня, что остался в шахте: тянется к свету, листья — к нам. Краска — со своим светом: на пепелище всё в копоти, а он нет
function shoot(m) {
  m.tube([[-10.4, 1.6, -2.6], [-10, 6, -0.4], [-9.3, 10.4, 0.8], [-9.2, 14.6, 1]], 0.42, 4, { tone: 1, code: C.GROUND, emis: 0.5, id: m.id() });
  for (const [x, y, a, L, e] of [[-10.1, 4.4, 1.3, 4.2, 0.36], [-9.9, 6.8, -1.2, 5, 0.66], [-9.4, 10.2, 1.05, 4.8, 0.5], [-9.2, 12.8, -0.8, 4.2, 0.82], [-9.2, 15, 0.2, 3.8, 0.95]]) leaf(m, [x + Math.sin(a) * 0.9, y + 0.5, 1], [Math.sin(a), Math.cos(a), 0.12], L, { tone: 1, code: C.GROUND, emis: e, id: m.id() }, 5, [Math.cos(a), -Math.sin(a), 0]);
}
// подход: гребни перед порогом стоптаны, тропа идёт к матрасу
const YARD = yard(F, { x: [-21, 21], z: [9, 76], B: 11, h: (x, z) => mix(mix(0, -1.7, smooth((z - 9) / 14)), 5.5, smooth((z - 50) / 26)), path: z => 2 + 2.4 * Math.sin(z * 0.06), w: z => 4.6 + 0.7 * Math.sin(z * 0.31) });
const land = g => YARD.ground((x, z) => g(...F.world(x, z)));
export function buildHotel(m, g, o = {}) {
  const G = land(g); F.into(m); YARD.build(m, (x, z) => g(...F.world(x, z)), g.tone ?? 0.5, o.hot); shaft(m, G); scars(m); rungs(m); pool(m, G); for (const q of DOWN) strand(m, q); if (o.hot) { shoot(m); ropes(m, () => 0); }   // после огня живое формы не собирается (main.js putForm, quiet): тросы — неподвижные
  const v0 = m.p.length / 3; tray(m, [[-3.4, 42, S.BACK + 0.8], [-8.4, 38, S.BACK + 0.8], [-8.4, S.PIT, S.BACK + 0.8]], { up: [0, 0, 1], w: 1.7 }); lift(m, v0, 0.3); m.pop();
}
export function buildFig(m, g) { const G = land(g); F.into(m); figTree(m); root(m, G); pad(m); m.pop(); }

// ── живое ── концы тросов. Трос — тяжёлая нить в семнадцать метров: качается не как груз на верёвке, а волнами по всей длине. Тона нити — корни J0; самый медленный ходит туда и обратно семь секунд
const ROPE = { L: 264, X: [-5.2, -3, -0.8, 1.4, 3.6], Z: [-13.8, -15.4, -13.4, -15.2, -14.2], END: [22.4, 18.8, 24.4, 20.2, 26], KNOT: [0, 3, 8, 15, 25, 40, 62, 95, 140, 200, 264] };
const J0 = x => { if (x < 8) { let s = 1, t = 1; for (let k = 1; k < 24; k++) { t *= -(x * x / 4) / (k * k); s += t; } return s; } return Math.sqrt(2 / (Math.PI * x)) * Math.cos(x - Math.PI / 4); };
const TONE = [2.4048, 5.5201, 8.6537, 11.7915].map((j, n) => ({ w: j / 2 * Math.sqrt(9.81 / (ROPE.L * 0.07)), a: [2.7, 2.1, 1.3, 0.8][n], t: [24, 10, 5.5, 3.5][n], f: ROPE.KNOT.map(s => J0(j * Math.sqrt(s / ROPE.L))) }));
// отклонение троса i в узле k через t секунд после толчка
export const swing = (t, i, k) => { if (!(t >= 0) || t > 150) return 0; let s = 0; for (const q of TONE) s += q.a * (1 + 0.16 * (roll(i, 7) - 0.5)) * Math.sin(q.w * (1 + 0.02 * (i - 2)) * t) * Math.exp(-t / q.t) * q.f[k]; return s; };
// off(i, k) — насколько трос i отошёл в узле k
function ropes(m, off) {
  ROPE.X.forEach((x, i) => {
    const P = ROPE.KNOT.map((h, k) => { const d = off(i, k); return [x + d * 0.94, ROPE.END[i] + h * (S.TOP - ROPE.END[i]) / ROPE.L, ROPE.Z[i] - d * 0.34]; }), ink = { ...BONE, id: 180 + i }; m.tube(P.slice().reverse(), 0.52, 4, ink);
    // срез: пряди разошлись щёткой
    const a = P[0], b = P[1], l = Math.hypot(...b.map((v, k) => v - a[k])) || 1, d = a.map((v, k) => (v - b[k]) / l), at = (r, h, c, n, w) => [a[0] + d[0] * h + c * r - n * w, a[1] + d[1] * h, a[2] + d[2] * h + n * r + c * w];
    for (let k = 0; k < 8; k++) { const q = k / 8 * TAU + i * 0.7, c = Math.cos(q), n = Math.sin(q), h = 2.8 + 1.8 * roll(k, i), r = 0.9 + 1.2 * roll(i, k); m.quad(at(0.4, -0.4, c, n, -0.2), at(0.4, -0.4, c, n, 0.2), at(0.75, h * 0.5, c, n, 0.16), at(0.75, h * 0.5, c, n, -0.16), ink); m.tri(at(0.75, h * 0.5, c, n, -0.16), at(0.75, h * 0.5, c, n, 0.16), at(r, h, c, n, 0), ink); }
  });
}
export function liveHotel(m, tk, E, g, mem = {}) {
  const t = E.deed, calm = E.calm ? 0.35 : 1, w = E.wind || 0, s = tk / 60, [sx, sz] = F.world(4, -14); F.into(m);
  once(mem, t, [[0, () => E.sfx && E.sfx.creak && E.sfx.creak()], [0.42, () => hit(E, 'iron', sx, sz, { lv: 0.05, rate: 1.35, soft: 1.4 })], [0.7, () => hit(E, 'iron', sx, sz, { lv: 0.03, rate: 1.5, soft: 1.6 })], [1.9, () => hit(E, 'iron', sx, sz, { lv: 0.024, rate: 1.42, soft: 1.8 })], [3.6, () => hit(E, 'iron', sx, sz, { lv: 0.014, rate: 1.55, soft: 2 })]]);   // тросы стучат друг о друга и о направляющую
  ropes(m, (i, k) => (swing(t, i, k) + TONE[0].f[k] * (0.16 + 0.55 * w) * Math.sin(TONE[0].w * s + i * 0.5) + TONE[1].f[k] * 0.3 * w * Math.sin(TONE[1].w * s + i * 1.9)) * calm);
  m.pop();
}
export const HOTEL = {
  rows: [
    ['way_hotel', AT, { stone: true }, buildHotel, 1, [0, 0], feet(F, [[-12, -4, 7.6], [-4, -4, 7.6], [4, -4, 7.6], [12, -4, 7.6], [-10.5, -14, 9], [0, -14, 9], [10.5, -14, 9], [-10.5, -22, 9], [0, -22, 9], [10.5, -22, 9], [20.4, 14.4, 5]]), [-22, 60, -28, 74], { live: liveHotel, lives: [], view: [120, 6], holes: [['p', ...[[-S.W, S.BACK], [S.W, S.BACK], [S.W, -2], [-S.W, -2]].map(q => F.world(...q))], YARD.hole], floor: YARD.floor, floorBox: [-26, 26, 6, 78] }],
    ['way_hotel_fig', AT, { of: 'way_hotel' }, buildFig, 1, [0, 0], feet(F, [[42.6, 4, 4.6]]), null, {}],
  ],
  door: { station: 'ar_123', thing: 'way_hotel', at: AT, out: OUT, steps: 12, how: 'rungs' },
};
