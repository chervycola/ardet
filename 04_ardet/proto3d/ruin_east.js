// ═══════════════════════════════════════
// ОКРАИНЫ В РАЗВАЛИНАХ (weave/TOWN_RUINS_2026-12-24.md §4) — палатка Старца, кладбище машин, ракета за путями, «Вавилон», остывшая мусорка.
// Концы у них разные: палатку раздели до рёбер, свалка стоит, как стояла, ракета легла и показала изнанку, «Вавилон» сложился
// уступами, мусорка остыла. Место узнаётся по прежним мерам (town.js, townroad_b.js, wrecks.js) и по тому, где кончается тропа.
//   Груда — массой, целая вещь — начерчена: нить из-под рёбер, белая машина с актом под стеклом, табличка и огарок, порог с ковриком, бак.
// У каждой — след того, кто был здесь недавно: протёртый стул, чистый веер дворника, выметенное у иллюминатора, ключ под углом коврика.
// Буквы — только из осмотра этих мест и прежних форм: «MARS: A FRESH START.», «Welcome», «AUTOPILOT», «3000», семь букв вывески, трафарет.
// Меры — единицы мира (строка ×1), странник 24. Начало — середина места на линии земли; тропы (road:town-p-…) свободны на 8 от оси,
// а выше 16 ближе 14 к ним ничего глухого.
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, TAU, BONE, BONE_D } from './inks.js';
import { brickWall, panelWall, plate, plateOutline, rebar, heap, ibeam, flight, mossPad, drift, jag, dice, span, CONC, IRONW, CUT, HOLE, FLAT } from './ruinkit.js';
import { TENT } from './town.js';                                                // прежние дуги палатки
import { TOWN_INK } from './townink.js';
import { setType } from './type.js';

const lerp = (a, b, t) => a + (b - a) * t;
const LINE = { tone: 1, code: C.BONE, emis: 0 };                                     // сплошная кость: нить, буква, край листа — тоньше штриха
const DUST = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });           // пыль, песок, зола — растром, как земля

// вал песка вдоль ломаной: намело к тому, чего больше нет; грань-земля
function bank(m, P, w, h, g, seed, tone = 0.46) {
  const q = dice(seed), o = DUST(tone, { id: m.id() }), n = P.length, R = P.map(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, k = i === 0 || i === n - 1 ? 0.05 : q(0.7, 1.1); return [[-1, -0.3], [-0.3, 0.8 * k], [0.2, k], [1, -0.3]].map(([u, y]) => { const px = x + nx * u * w * (0.5 + k / 2), pz = z + nz * u * w * (0.5 + k / 2); return [px, g(px, pz) + y * h, pz]; }); });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 3; j++) m.quad(R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1], o);
}

// ── ПАЛАТКА СТАРЦА ── брезента нет: пять дуг, на которых он держался, — как рёбра; одна оборвана. Книги стопками по возрасту, намокли.
// Два стула друг против друга, между ними уходит нить: на первом пыль, второй протёрт. Песок лежит вдоль стен, которых нет.
const THREAD = { x: -6, z0: -5, z1: 152 };
function chair(m, x, z, yaw, g, dusty) {
  const id = m.id(), o = T(0.2, { id }); m.push().move(x, g(x, z), z).rotY(yaw);
  for (const [lx, lz, h] of [[-2.7, 2.7, 6.4], [2.7, 2.7, 6.4], [-2.7, -2.7, 13.6], [2.7, -2.7, 13.6]]) m.box(lx - 0.35, -1, lz - 0.35, lx + 0.35, h, lz + 0.35, o);
  m.box(-3.2, 6.4, -3.2, 3.2, 7, 3.2, { ...o, skip: 'u' }); m.box(-2.4, 9.2, -2.95, 2.4, 10.3, -2.45, o); m.box(-2.4, 12, -2.95, 2.4, 13.4, -2.45, o); m.box(-2.4, 2.4, 2.5, 2.4, 3, 2.9, o); m.box(-2.4, 2.4, -2.9, 2.4, 3, -2.5, o);
  if (dusty) { const d = DUST(0.5, { id: m.id() }); m.quad([-3.2, 7, 3.2], [3.2, 7, 3.2], [2.6, 7.6, 2.4], [-2.6, 7.5, 2.5], d); m.quad([3.2, 7, 3.2], [3.2, 7, -3.2], [2.5, 7.5, -2.4], [2.6, 7.6, 2.4], d); m.quad([-3.2, 7, -3.2], [-3.2, 7, 3.2], [-2.6, 7.5, 2.5], [-2.5, 7.6, -2.4], d); m.quad([3.2, 7, -3.2], [-3.2, 7, -3.2], [-2.5, 7.6, -2.4], [2.5, 7.5, -2.4], d); m.quad([-2.6, 7.5, 2.5], [2.6, 7.6, 2.4], [2.5, 7.5, -2.4], [-2.5, 7.6, -2.4], d); }
  else m.quad([-3.2, 7, 3.2], [3.2, 7, 3.2], [3.2, 7, -3.2], [-3.2, 7, -3.2], { ...BONE, id: m.id() });
  m.pop();
}
// стопка по возрасту: внизу плиты, выше глина, свитки, кожа, переплёт, бумага. Каждая книга сдвинута по-своему
function books(m, x, z, list, seed, g) {
  const q = dice(seed), ids = [m.id(), m.id()]; let y = g(x, z) - 0.6, k = 0;
  for (const kind of list) {
    const [w, h, d, tone] = { slab: [9, 2.3, 7.4, 0.4], clay: [7, 1.9, 5.6, 0.34], roll: [7.4, 1.7, 5, 0.5], hide: [7.2, 2, 5.6, 0.18], bound: [6.4, 1.6, 5, 0.3], paper: [5.6, 1.3, 4.4, 0.56] }[kind], o = T(tone, { id: ids[k++ % 2] });
    m.push().move(x + q(-0.5, 0.5), y, z + q(-0.4, 0.4)).rotY(q(-0.26, 0.26));
    if (kind === 'slab') { m.taper(-w / 2, -d / 2, w / 2, d / 2, 0, -w / 2 + q(0, 0.8), -d / 2 + q(0, 0.7), w / 2 - q(0, 0.9), d / 2 - q(0, 0.5), h, o); if (k === 1) { const P = []; for (let i = 0; i <= 15; i++) { const a = i * 0.62, r = 0.14 + i * 0.058; P.push([-1.6 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r, d / 2 + 0.04]); } m.tube(P, 0.09, 3, { ...LINE, id: m.id() }); } }   // в самой нижней — раковина: книга дочеловеческая
    else if (kind === 'roll') for (let i = 0; i < 3; i++) m.push().move(-w / 2 + q(-0.4, 0.4), h / 2, (i - 1) * 1.7).rotZ(-Math.PI / 2).lathe([[h / 2, 0], [h / 2, w]], 6, { smooth: true, cap: 'ud', ...o }).pop();
    else { m.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, o); if (kind !== 'clay') m.quad([-w / 2 + 0.3, h * 0.24, d / 2 + 0.03], [w / 2 - 0.1, h * 0.24, d / 2 + 0.03], [w / 2 - 0.1, h * 0.8, d / 2 + 0.03], [-w / 2 + 0.3, h * 0.8, d / 2 + 0.03], T(0.7, { id: m.id() })); }
    m.pop(); y += h;
  }
  return y;
}
// раскрытая книга лицом вниз: разбухла, листы веером
function opened(m, x, y, z, yaw, s = 1) { const o = T(0.6, { id: m.id() }), e = T(0.24, { id: m.id() }); m.push().move(x, y, z).rotY(yaw).scale(s); for (const k of [-1, 1]) { const A = [[0, 1.7, 2.6], [k * 2.2, 1.1, 2.7], [k * 4, 0.1, 2.4]], B = [[0, 1.6, -2.6], [k * 2.2, 1.2, -2.5], [k * 4, 0.05, -2.7]]; for (let i = 0; i < 2; i++) { const p = [A[i], A[i + 1], B[i + 1], B[i]]; m.poly(k > 0 ? p : p.reverse(), e); } m.poly(k > 0 ? [[0, 0.7, 2.62], [k * 4, -0.3, 2.42], A[2], A[1], A[0]] : [A[0], A[1], A[2], [k * 4, -0.3, 2.42], [0, 0.7, 2.62]], o); } m.pop(); }
export function buildRuinTent(m, g = FLAT) {
  const { W, D, EAVE, RIDGE } = TENT, steel = (id) => IRONW(0.02, { id });
  // дуга: от задней стены вперёд (u — от спины к свесу); yaw — повело без брезента
  const rib = (x, yaw, pts, r = 0.54) => { m.push().move(x, g(x, -D), -D).rotY(yaw); m.tube(spline(pts.map(([u, y, s = 0]) => [s, y, u]), 2), r, 4, steel(m.id())); m.pop(); };
  rib(-W, 0.1, [[0, -5], [0, EAVE - 6], [4, EAVE + 2], [11, RIDGE - 2], [19, RIDGE], [25, EAVE + 6.5], [28.6, EAVE], [29, EAVE - 6], [29.2, -4]]);        // крайняя стоит целиком, со стойкой
  rib(-W / 2, 0.24, [[0, -5], [-0.6, EAVE - 6], [3, EAVE + 1], [10, RIDGE - 3], [18, RIDGE - 2.4], [25, EAVE + 3], [30, EAVE - 6], [32, EAVE - 14]]);     // без стойки свес опустился
  rib(0, -0.2, [[0, -5], [-0.4, 14], [0.4, 25], [2.6, 33], [6.8, 37.6, 0.6], [10, 36.4, 1], [11.6, 33.2, 1.2]]);                                         // оборвана на подъёме
  rib(W / 2, -0.34, [[0, -5], [0.4, EAVE - 8], [4, EAVE - 0.5, 1], [11, RIDGE - 6, 2.4], [19, RIDGE - 7, 3.4], [25.4, EAVE - 1, 3.6], [28.6, EAVE - 8, 3.4], [29.4, EAVE - 12.6, 3]]);
  rib(W, -0.5, [[0, -5], [1.4, EAVE - 12], [6, EAVE - 5, -1], [13, EAVE - 1, -2.4], [20, EAVE - 4.6, -4], [25.6, EAVE - 14, -5], [28.4, EAVE - 26, -5.4], [29.4, -3, -5.2]]);
  { const id = m.id(), o = steel(id); m.tube([[-W - 2.4, RIDGE + 0.4, -9.4], [-W / 2 - 1, RIDGE - 1.6, -9.6], [-9, RIDGE - 5.4, -9], [-5.6, RIDGE - 13, -8.4]], 0.46, 4, o);   // коньковый прут: держит две дуги, дальше свис
    const P = [[-W - 3, 3.4], [-W / 2, 2.6], [-2, 2.2], [11, 0.8]].map(([x, y]) => [x, g(x, -D - 1) + y, -D - 1.2]); m.tube(P, 0.42, 4, o); }   // задний прут съехал к земле
  // оборванный кусок дуги — на земле, концом в песке
  { const o = steel(m.id()), P = [[17, -3], [24, -8.4], [29.4, -10], [35, -8], [37.6, -4]]; m.tube(P.map(([x, z], i) => [x, g(x, z) + [0.4, 1.6, 2.4, 1.4, -0.6][i], z]), 0.6, 5, o); }
  // растяжка левого угла цела, с колышком
  m.tube([[-W + 2.8, EAVE - 0.4, 0.8], [-41, g(-41, 6) + 1.6, 6]], 0.15, 3, T(0.56)); m.push().move(-41, g(-41, 6), 6).rotZ(0.2); m.box(-0.5, -3, -0.5, 0.5, 2.8, 0.5, T(0.24)); m.pop();
  // песок намело к полотну; полотна нет — вал остался и держит план
  bank(m, [[-36, 2], [-35, -8], [-34.6, -18], [-34, -28], [-28, -33.6], [-16, -34.6], [-4, -34], [8, -35], [20, -34], [30, -33], [35.6, -27], [36.4, -17], [36, -8]], 3.4, 2.6, g, 3);
  // книги
  const TOP = books(m, 9, -20.6, ['slab', 'slab', 'clay', 'clay', 'roll', 'hide', 'hide', 'bound', 'paper'], 4, g); opened(m, 9.4, TOP - 0.1, -20.4, 0.5);
  books(m, 20, -19.4, ['slab', 'clay', 'roll', 'hide', 'bound'], 7, g); opened(m, 26.6, g(26.6, -14) + 0.2, -14, -0.6, 1.1);
  { const o = T(0.26, { id: m.id() }), q = dice(9); for (const [x, z, rz, ry] of [[14.6, -14.6, 0.5, 0.5], [21.8, -12, -0.3, 1.2]]) { m.push().move(x, g(x, z) + 1.4, z).rotY(ry).rotZ(rz); m.box(-3.2, -0.8, -2.5, 3.2, 0.8, 2.5, o); m.pop(); } const p = T(0.72, { id: m.id() }); for (let k = 0; k < 7; k++) { const x = q(8, 30), z = q(-12, -3), a = q(0, 3), c = Math.cos(a) * 1.7, s = Math.sin(a) * 1.7, y = g(x, z) + 0.14; m.quad([x - c + s, y, z - s - c], [x - c - s, y, z - s + c], [x + c - s, y, z + s + c], [x + c + s, y, z + s - c], p); } }   // сползли; листы прилипли к земле
  books(m, -22, -22, ['slab', 'slab', 'clay'], 12, g);
  chair(m, 6, -13, -0.95, g, true); chair(m, -17, -2.6, 1.75, g, false);
  // лоскут брезента: лежит складками
  { const o = T(0.3, { id: m.id() }), q = dice(21), N = 6, M = 4, P = []; for (let i = 0; i <= N; i++) { const row = []; for (let j = 0; j <= M; j++) { const u = i / N, v = j / M, x = lerp(-37, -13, u) + q(-1.6, 1.6), z = lerp(7, 21, v) + q(-1.4, 1.4) + u * 2, e = i === 0 || j === 0 || i === N || j === M ? 0.1 : 1; row.push([x, g(x, z) + 0.15 + e * (0.3 + 1.7 * Math.abs(Math.sin(i * 1.9 + j * 0.7))), z]); } P.push(row); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) m.quad(P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], P[i][j], o); }
  // девять жизней столбиком на куске пола: восемь зачёркнуты
  { const y = g(-26, -9) + 0.7; m.push().move(-27, y, -10).rotY(0.12); m.box(-4.4, -1.6, -6.4, 4.4, 0, 6.4, T(0.22, { id: m.id() })); const o = { ...LINE, id: m.id() }; for (let k = 0; k < 9; k++) { const z = 5 - k * 1.25; m.quad([-1.8, 0.05, z + 0.12], [1.6, 0.05, z + 0.12], [1.6, 0.05, z - 0.12], [-1.8, 0.05, z - 0.12], o); if (k < 8) m.quad([-1.1, 0.06, z + 0.5], [-0.8, 0.06, z + 0.5], [1.1, 0.06, z - 0.5], [0.8, 0.06, z - 0.5], o); } m.pop(); }
  mossPad(m, 13, -25, 4.4, { g, h: 1, seed: 2, tufts: 7 }); mossPad(m, -W + 1, -D + 2, 3, { g, h: 0.9, seed: 5, tufts: 5 }); mossPad(m, 33, -24, 3.6, { g, h: 0.9, seed: 8, tufts: 5 });
  return m;
}
// нить: туго, прямо на юг, у самой земли; ложится только на бугры
export function tautLine(g, x, z0, z1, lift, n = 26) {
  const H = [];
  for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), p = [z, g(x, z) + lift(i / n)]; while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) >= 0) H.pop(); H.push(p); }
  return z => { for (let i = 1; i < H.length; i++) if (z <= H[i][0]) return lerp(H[i - 1][1], H[i][1], (z - H[i - 1][0]) / (H[i][0] - H[i - 1][0])); return H[H.length - 1][1]; };
}
export function wholeTent(m, g = FLAT) {
  const { x, z0, z1 } = THREAD, Y = tautLine(g, x, z0, z1, u => 1.9 - 0.6 * u), y0 = Y(z0), n = 30;
  m.push().move(x, g(x, z0), z0 - 0.5).rotX(-0.16); m.taper(-0.8, -0.8, 0.8, 0.8, -3, -0.65, -0.65, 0.65, 0.65, 3.6, T(0.34)); m.pop();   // колышек клонится от нити
  { const id = m.id(), o = { ...BONE, id }; for (let k = 0; k < 4; k++) m.push().move(x, y0 - 0.55 + k * 0.34, z0 - 0.42).rotX(-0.16).lathe([[1.02, 0], [1.16, 0.16], [1.02, 0.32]], 8, { smooth: true, ...o }).pop(); m.push().move(x, y0, z0 + 0.6).lathe([[0, -0.6], [0.62, 0], [0, 0.6]], 6, { smooth: true, ...o }).pop(); }
  const P = Array.from({ length: n + 1 }, (_, k) => { const z = lerp(z0 + 0.8, z1, k / n); return [x, Y(z), z]; }); m.tube(P, u => 0.14 - 0.1 * u, 3, { ...LINE, id: m.id() });
  mossPad(m, x + 3.4, z0 - 3.2, 2.2, { g, h: 0.6, seed: 31, tufts: 5 });
}
// конец узла: дёрнули с той стороны — дважды, раз в несколько секунд; ветра нет, а он вздрогнул
export const threadTug = tk => { const c = ((tk % 560) + 560) % 560, w = a => (c > a && c < a + 26 ? Math.sin((c - a) / 26 * Math.PI) : 0); return Math.max(w(300), w(338) * 0.7); };
export function liveTent(m, tk, g = FLAT) {
  const { x, z0, z1 } = THREAD, y0 = tautLine(g, x, z0, z1, u => 1.9 - 0.6 * u)(z0), k = threadTug(tk), j = k * Math.sin(tk * 1.1) * 0.5;
  m.tube([[x, y0, z0 + 0.7], [x + 1.1, y0 - 0.4 + k * 0.9, z0 + 1.9 + j], [x + 1.7 + j, y0 - 1.5 + k * 1.7, z0 + 2.4 + k * 0.8]], 0.13, 3, { ...BONE, id: m.id() });
}
const TENT_FEET = [[-30, -28, 1.6], [-15, -28, 1.6], [0, -28, 1.6], [15, -28, 1.6], [30, -28, 1.6], [-27.2, 1, 1.6], [11.4, -4.7, 1.4], [4, 14.4, -25.4, -15.8], [14.6, 25, -24.4, -13.8], [-27.6, -16.4, -26.6, -17.4], [1.2, 10.8, -17.8, -8.2], [-21.8, -12.4, -7, 1.8]];   // дуги, книги, стулья

// ── КЛАДБИЩЕ МАШИН ── кубы стоят, как стояли: сломать их было уже нельзя. Пресс мёртв: стенки по пояс, плита сорвалась и заклинила на штоках
// наискось, щит с номером съехал к подножию, воронка лежит на боку. Фуры нет — вся в кубах; вмятина от неё осталась у белой машины.
const CUBE = 20, STEP = 20.8, RISE = 20.3;
// куб: углы гуляют. Дальний — одним номером; ближний — пластами: что попало под плиту, легло косо; у одного торчит бампер
function cube(m, x, y, z, seed, o = {}) {
  const q = dice(seed), h = CUBE / 2, id = m.id(), id2 = o.near ? m.id() : id, tone = o.near ? 0.28 + q(0, 0.06) : 0.17 + q(0, 0.08), j = () => q(-0.8, 0.5), C4 = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const A = [a * (h + j()), b * (h + j())], B = [a * (h + j()), b * (h + j())]; return v => [lerp(A[0], B[0], v), lerp(A[1], B[1], v)]; });
  const n = o.near ? 4 : 1, cut = Array.from({ length: n + 1 }, (_, k) => C4.map(() => (k === 0 ? (o.deep ? -7 : 0) : k === n ? CUBE + q(-0.5, 0.2) : CUBE * k / n + q(-2, 2)))), at = (c, y1) => { const [px, pz] = C4[c](Math.max(0, y1 / CUBE)); return [px, y1, pz]; };
  m.push().move(x, y, z).rotY(q(-0.07, 0.07) * (o.near ? 1.4 : 0.6));
  for (let k = 0; k < n; k++) for (let c = 0; c < 4; c++) { const d = (c + 1) % 4; m.quad(at(c, cut[k][c]), at(d, cut[k][d]), at(d, cut[k + 1][d]), at(c, cut[k + 1][c]), T(tone + (k % 2 ? 0.05 : 0), { id: k % 2 ? id2 : id })); }
  m.poly([0, 1, 2, 3].map(c => at(c, cut[n][c])), T(tone + 0.05, { id: (n - 1) % 2 ? id2 : id }));
  if (o.bar) { const y1 = q(6, 9), w = m.id(); m.tube([[-h - 5, y1 - 3.6, h - 3], [-h - 1, y1 - 0.8, h + 0.7], [1, y1 + 0.8, h + 0.9], [h - 3, y1 + 3.4, h + 0.8]], 0.85, 4, T(0.5, { id: w, cap: true })); }   // бампер так и не вошёл
  m.pop();
}
const JK = { WX: -52, WZ: -130, SX: -19, SZ: -66, ONE: [90, -8], CAR: [17, -29], YAW: -0.16, P: [-86, -38, -52, -4] };
const D3 = { 3: ['##.', '..#', '.#.', '..#', '##.'], 0: ['.#.', '#.#', '#.#', '#.#', '.#.'] };
export function buildRuinJunkyard(m, g = FLAT) {
  // стена кубов: семь рядов, верх ступенькой
  { const y0 = Math.min(g(JK.WX, JK.WZ), g(JK.WX + 104, JK.WZ), g(0, JK.WZ)); for (let t = 0; t < 7; t++) { const n = t < 5 ? 6 : t === 5 ? 5 : 3, x0 = JK.WX + (t < 5 ? 0 : t === 5 ? 10.4 : 31.2); for (let k = 0; k < n; k++) cube(m, x0 + k * STEP, y0 + t * RISE, JK.WZ, 20 + t * 7 + k, { deep: !t }); } }
  // штабель: два, два и один
  { const y0 = g(JK.SX, JK.SZ); for (const [x, t, z, v] of [[-10.4, 0, -1.2, 1], [9.8, 0, 2, 2], [-9.2, 1, -0.4, 3], [10.8, 1, 1.2, 4], [0.4, 2, 0.4, 5]]) cube(m, JK.SX + x, y0 + t * RISE, JK.SZ + z, v, { near: true, deep: !t, bar: v === 4 }); }
  cube(m, JK.ONE[0], g(...JK.ONE), JK.ONE[1], 6, { near: true, deep: true });
  // ── унификатор ──
  const [X0, X1, Z0, Z1] = JK.P, steel = T(0.2), y0 = g((X0 + X1) / 2, (Z0 + Z1) / 2);
  m.push().move(0, y0, 0);
  panelWall(m, { a0: X0, a1: X1, at: Z1, t: 1.6, y0: -8, pts: [[X0, 27], [-81, 31], [-72, 20], [-63, 25], [-52, 14], [-44, 19], [X1, 30]], ink: steel }); panelWall(m, { a0: X0, a1: X1, at: Z0 + 1.6, t: 1.6, y0: -8, pts: [[X0, 24], [-70, 31], [-56, 22], [X1, 36]], ink: steel });
  panelWall(m, { along: 'z', a0: Z0 + 1.7, a1: Z1 - 1.7, at: X0 + 1.6, t: 1.6, y0: -8, pts: [[Z0, 30], [-36, 22], [-20, 33], [Z1, 27]], ink: steel }); panelWall(m, { along: 'z', a0: Z0 + 1.7, a1: Z1 - 1.7, at: X1, t: 1.6, y0: -8, pts: [[Z0, 36], [-34, 41], [-18, 26], [Z1, 30]], ink: steel });
  m.quad([X0 + 2, 12, Z1 - 2], [X1 - 2, 12, Z1 - 2], [X1 - 2, 12, Z0 + 2], [X0 + 2, 12, Z0 + 2], HOLE);
  // отогнутый край обшивки: сталь не ломается
  { const o = T(0.26, { id: m.id() }); for (const [a, b, h0, h1, d] of [[-85, -77, 27.8, 26.4, 6], [-68, -57, 21.6, 18.4, 7]]) { m.quad([a, h0, Z1 + 0.05], [b, h1, Z1 + 0.05], [b - 2, h1 + 1.5, Z1 + d], [a + 1, h0 + 2.4, Z1 + d * 0.8], o); } }
  // штоки, плита наискось, шток плиты, оборванный шланг
  const rod = T(0.62), PL = [[X0 - 2, 27], [X1 + 2, 51]], tilt = Math.atan2(PL[1][1] - PL[0][1], PL[1][0] - PL[0][0]);
  m.tube([[X0 - 2, -6, -28], [X0 - 2, 72, -28]], 1.5, 6, { ...rod, cap: true }); m.tube([[X1 + 2, -6, -28], [X1 + 2, 50, -28], [X1 + 3.4, 60, -28.6], [X1 + 7, 67, -29.6]], 1.5, 6, { ...rod, cap: true });
  m.push().move((X0 + X1) / 2, 39, -28).rotZ(tilt); { const L = 29.5, o = T(0.16, { id: m.id() }); m.box(-L, -1.8, -17, L, 1.8, 17, o); for (const s of [-1, 1]) m.box(s * L - 3.6, -3, -4, s * L + 3.6, 3, 4, T(0.24)); m.lathe([[3.4, 1.8], [3.4, 12]], 8, { smooth: true, cap: 'u', ...T(0.5) }); m.lathe([[5, 1.8], [5, 4]], 8, { smooth: true, cap: 'u', ...T(0.2) }); } m.pop();
  m.tube([[X1 + 4, 56, -26], [X1 + 9, 40, -22], [X1 + 8, 18, -20], [X1 + 11, 4, -18], [X1 + 4, 0.8 + g(X1 + 4, -12) - y0, -11]], 0.55, 4, T(0.1));
  // жёлоб: последний куб застрял на выходе
  m.push().move(0, 0, -4.4); m.box(X1 - 14, -6, -15, X1 + 1.2, 24, 2.6, { ...T(0.24, { id: m.id() }), skip: 'r' }); m.box(X1 - 14, 24, -15, X1 + 3, 25.4, 2.6, T(0.3)); { const id = m.id(), o = T(0.34, { id }), y1 = 9; for (const z of [-14, 1.4]) m.box(X1 + 1, y1 - 1.8, z, X1 + 22, y1, z + 1.2, o); for (let k = 0; k < 5; k++) m.tube([[X1 + 12.5 + k * 2.2, y1 - 0.6, -13], [X1 + 12.5 + k * 2.2, y1 - 0.6, 1.4]], 0.8, 5, o); for (const z of [-13.4, 1.6]) m.box(X1 + 20, -8, z, X1 + 21.4, y1 - 1, z + 1.2, o); } m.pop();
  m.pop(); m.push().move(X1 + 2, y0 + 9.1, -10.6).scale(0.7); cube(m, 0, 0, 0, 9, { near: true }); m.pop();
  // щит «3000» съехал к подножию и осел
  m.push().move(-75, g(-75, 1) - 6.4, 0.6).rotY(-0.1).rotZ(0.075).rotX(-0.2); { const id = m.id(); m.box(-19, 0, -0.8, 19, 21, 0.4, T(0.18, { id })); m.box(-19.8, -0.6, -1, -18.8, 21.6, 0.9, T(0.3)); m.box(18.8, -0.6, -1, 19.8, 21.6, 0.9, T(0.3)); const o = { ...BONE, id: m.id() }; let dx = -15.4; for (const d of [3, 0, 0, 0]) { D3[d].forEach((row, j) => { for (let k = 0; k < 3; k++) if (row[k] === '#') m.quad([dx + k * 2, 14 - j * 2, 0.5], [dx + k * 2 + 2, 14 - j * 2, 0.5], [dx + k * 2 + 2, 16 - j * 2, 0.5], [dx + k * 2, 16 - j * 2, 0.5], o); }); dx += 8.2; } } m.pop();
  // воронка слетела и легла горлом к тропе: стенки расходятся, в пасти темно
  m.push().move(-117, g(-117, -42) + 14, -42).rotY(0.2).rotX(-1.42).rotY(0.08).move(0, -17, 0); { const o = T(0.24, { id: m.id() }), i = T(0.1, { id: m.id() }), lip = T(0.62, { id: m.id() }), A = [[-16, 0, -16], [16, 0, -16], [16, 0, 16], [-16, 0, 16]], B = [[-26, 34, -25], [26, 34, -25], [26, 34, 25], [-26, 34, 25]], c = (p, k) => [p[0] * k, p[1], p[2] * k];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; m.quad(A[n], A[k], B[k], B[n], o); m.quad(c(A[k], 0.94), c(A[n], 0.94), c(B[n], 0.94), c(B[k], 0.94), i); m.quad(A[k], A[n], c(A[n], 0.94), c(A[k], 0.94), lip); m.quad(B[n], B[k], c(B[k], 0.94), c(B[n], 0.94), lip); } m.poly(A.map(p => [p[0] * 0.95, 2.4, p[2] * 0.95]), HOLE); m.poly(B.map(p => [p[0] * 0.95, 30, p[2] * 0.95]).reverse(), HOLE); } m.pop();
  // масло там, где стояла машина; песок, мох
  { const o = { tone: 0.1, code: C.GROUND, emis: 0.002, id: m.id() }, q = dice(23); for (const [x, z, r] of [[JK.CAR[0] - 2, JK.CAR[1] + 8, 11], [JK.CAR[0] + 6, JK.CAR[1] - 16, 6], [-10, 9, 5]]) { const R = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU, rr = r * q(0.7, 1.2), px = x + Math.sin(a) * rr, pz = z + Math.cos(a) * rr; return [px, g(px, pz) + 0.16, pz]; }); for (let k = 0; k < 10; k++) m.tri(R[k], R[(k + 1) % 10], [x, g(x, z) + 0.18, z], o); } }
  drift(m, -10, JK.WZ + 11, 96, 14, 3.4, { g, seed: 3 }); drift(m, -80, 3.4, 30, 7, 2, { g, seed: 5 }); drift(m, 92, 5.4, 22, 8, 3, { g, seed: 6 });
  mossPad(m, -34, JK.WZ + 9, 6, { g, h: 1.4, seed: 3, tufts: 7 }); mossPad(m, 14, -14, 4, { g, h: 1.1, seed: 6, tufts: 6 }); mossPad(m, -88, -6, 5, { g, h: 1.2, seed: 9, tufts: 6 });
  return m;
}
// белая машина — единственная не в кубе: нос вмят по борту, которого больше нет; стёкла в пыли, но дворники недавно прошли,
// и под чистым стеклом лежит лист акта. Экран погас, ремень пристёгнут через ничто
export function wholeCar(m, g = FLAT) {
  const [cx, cz] = JK.CAR, W0 = T(0.88), W1 = T(0.8), dark = HOLE;
  m.push().move(cx, g(cx, cz) - 0.6, cz).rotY(JK.YAW).rotX(0.012);
  const X = 13, belt = [[-30, 11], [-29.2, 12.8], [-20, 14], [16, 13.4], [27, 11.2]], yb = z => { for (let i = 1; i < belt.length; i++) if (z <= belt[i][0]) return lerp(belt[i - 1][1], belt[i][1], (z - belt[i - 1][0]) / (belt[i][0] - belt[i - 1][0])); return 11.2; };
  const nose = x => (x < 2 ? 29.6 - (x + 13) * 0.06 : 28.7 - (x - 2) * 0.62);                       // вмятина: правый угол ушёл назад
  // борта: крыло, две двери, крыло — у каждой свой номер
  for (const s of [-1, 1]) { const side = (z0, z1, ink) => { const a = z0, b = Math.min(z1, nose(s * X)), p = [[s * X, 4, a], [s * X, 4, b], [s * (X - 0.4), yb(b), b], [s * (X - 0.4), yb(a), a]]; m.poly(s > 0 ? p.slice().reverse() : p, ink); }; side(-30, -16.4, W0); side(-16.4, -1, W0); side(-1, 14.6, W0); side(14.6, 30, W0);
    const w = m.id(); for (const z of [-20, 19.4]) { const o = { ...HOLE, id: w }, x = s * (X + 0.05), P = [[x, 4, z - 6]]; for (let k = 0; k <= 6; k++) { const a = Math.PI * (1 - k / 6); P.push([x, 4 + Math.sin(a) * 5.8, z + Math.cos(a) * 6]); } m.poly(s > 0 ? P : P.slice().reverse(), o);                     // арка и колесо: шина села
      m.push().move(s * (X - 2.4), 4.1, z).rotZ(-s * Math.PI / 2); m.lathe([[4.7, 0], [4.7, 2.6]], 10, { smooth: true, ...T(0.1) }); m.lathe([[4.7, 2.6], [2.7, 2.8]], 10, { smooth: true, ...T(0.08) }); m.lathe([[2.7, 2.8], [0, 3]], 6, { smooth: true, ...T(0.6) }); m.pop(); }
    m.box(s * X - 0.2 + (s > 0 ? 0 : -1.6), 13.6, 12.4, s * X + 0.2 + (s > 0 ? 1.6 : 0), 15.6, 14, W1); }                            // зеркала
  // нос: передок полосами по вмятине; капот домиком с правого края
  { const xs = [-13, -6, 2, 7.6, 13]; for (let i = 0; i < 4; i++) { const a = xs[i], b = xs[i + 1], za = nose(a), zb = nose(b); m.quad([a, 4, za], [b, 4, zb], [b, 9 - (i > 1 ? 0.6 : 0), zb + 0.2], [a, 9 - (i > 2 ? 0.6 : 0), za + 0.2], i % 2 ? W1 : W0); m.quad([a, 9 - (i > 2 ? 0.6 : 0), za + 0.2], [b, 9 - (i > 1 ? 0.6 : 0), zb + 0.2], [b * 0.96, 11.2 + (i > 1 ? 1.4 : 0), zb - 2.4], [a * 0.96, 11.2 + (i > 2 ? 1.4 : 0), za - 2.4], T(0.7)); }
    m.quad([-12.4, 11.2, 27], [1, 11.4, 26.2], [1, 13.6, 16], [-12.4, 13.4, 16], W0); m.quad([1, 11.4, 26.2], [6.4, 15.4, 21.4], [6, 14.2, 16], [1, 13.6, 16], W1); m.quad([6.4, 15.4, 21.4], [12.4, 12.6, 19.8], [12.4, 13.4, 16], [6, 14.2, 16], W0); m.tri([1, 11.4, 26.2], [12.4, 12.6, 19.8], [6.4, 15.4, 21.4], T(0.6)); }
  { const o = { ...HOLE, id: m.id() }; m.quad([-12, 6.8, nose(-12) + 0.24], [-7, 6.8, nose(-7) + 0.24], [-7.6, 8.6, nose(-7.6) + 0.26], [-12.2, 8.8, nose(-12.2) + 0.26], o); m.quad([-5.4, 4.8, nose(-5) + 0.1], [1.4, 4.8, nose(1.4) + 0.1], [1.4, 6, nose(1.4) + 0.14], [-5.4, 6, nose(-5) + 0.14], o); }   // фара цела одна; решётка
  // номер: висит на одном винте
  m.push().move(-1.6, 7, 30).rotZ(-0.2); m.box(-6.4, -1.7, -0.1, 6.4, 1.7, 0.15, T(0.16)); setType(m, (u, v, n) => [u, v - 0.93, 0.2 + n], 'AUTOPILOT', { ...LINE, id: m.id() }, { face: 'sign', h: 1.9, x: 0, y: 0, align: 'c', fit: 11.4, n: 0 }); m.pop();
  // багажник, корма, крыша, заднее стекло
  m.quad([12.6, 12.8, -29.2], [-12.6, 12.8, -29.2], [-12.4, 14, -20], [12.4, 14, -20], W0); m.quad([X, 4, -30], [-X, 4, -30], [-12.6, 12.8, -29.2], [12.6, 12.8, -29.2], W1); m.quad([-9.6, 20.8, 4], [9.6, 20.8, 4], [9.4, 20.5, -9], [-9.4, 20.5, -9], W0); m.quad([12.4, 14, -20], [-12.4, 14, -20], [-9.4, 20.5, -9], [9.4, 20.5, -9], T(0.12));
  // боковые стёкла: стойки белые, за стеклом темно; на водительском месте — ремень через ничто
  for (const s of [-1, 1]) { const P = (z, u) => [s * lerp(12.5, 9.6, u), lerp(yb(z), 20.6, u), z], f = (pts, ink) => m.poly(s > 0 ? pts : pts.slice().reverse(), ink); f([P(16, 0), P(-20, 0), P(-9, 1), P(4, 1)], W1); const e = p => [p[0] + s * 0.06, p[1] + 0.03, p[2]], id = m.id(); f([[13, 0.08], [-0.4, 0.08], [-0.4, 0.88], [4.4, 0.88]].map(([z, u]) => e(P(z, u))), { ...dark, id }); f([[-1.8, 0.08], [-17.2, 0.08], [-9, 0.88], [-1.8, 0.88]].map(([z, u]) => e(P(z, u))), { ...dark, id });
    f([[2.4, 0.16], [1.4, 0.16], [-0.4, 0.8], [0.2, 0.86]].map(([z, u]) => { const p = e(P(z, u)); p[0] += s * 0.05; return p; }), { ...BONE_D, id: m.id() }); }
  // лобовое: пыль, два чистых веера от дворников, под стеклом — экран (погас), ремень, лист
  { const sl = Math.hypot(12, 7.4), sy = 7.4 / sl, cy = 12 / sl, P = (u, v, e = 0) => [u, 13.4 + v * sy + e * cy, 16 - v * cy + e * sy], hw = v => lerp(12.3, 9.7, v / sl), F = (pts, e, ink) => m.poly(pts.map(([u, v]) => P(u, v, e)), ink);
    F([[-hw(0), 0], [hw(0), 0], [hw(sl), sl], [-hw(sl), sl]], 0, W1); F([[-hw(0) + 1.1, 0.5], [hw(0) - 1.1, 0.5], [hw(sl) - 1, sl - 0.8], [-hw(sl) + 1, sl - 0.8]], 0.05, DUST(0.5, { id: m.id() }));
    const id = m.id(); for (const [c, r, a0, a1] of [[-10, 12, 0.05, 1.5], [0.4, 12, 0.05, 1.75]]) { const f = [], n = 9; for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n), x = c + Math.cos(a) * r, y = 0.6 + Math.sin(a) * r; f.push([Math.max(-hw(y) + 1.3, Math.min(hw(y) - 1.2, x)), Math.min(y, sl - 1)]); } F([[c + 1, 0.7], ...f, [c, 1.2]], 0.09, { ...dark, id }); }
    { const o = { ...BONE_D, id: m.id() }; for (const [u0, v0, u1, v1] of [[-0.6, 1.4, 5.6, 1.7], [-0.6, 4.7, 5.6, 5], [-0.6, 1.4, -0.3, 5], [5.3, 1.4, 5.6, 5]]) F([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0.13, o); F([[9.2, 11.2], [8.5, 11.6], [3.6, 6.4], [4.4, 6.1]], 0.13, o); }
    { const a = 0.13, R = (u, v) => [-5.2 + u * Math.cos(a) - v * Math.sin(a), 4.4 + u * Math.sin(a) + v * Math.cos(a)]; F([R(-3.2, -2.9), R(3.2, -2.9), R(3.2, 2.9), R(-3.2, 2.9)], 0.14, { ...LINE, id: m.id() }); const o = { ...HOLE, id: m.id() }; for (const [v, w] of [[1.9, 1.6], [0.7, 5], [-0.2, 5], [-1.1, 3.4]]) F([R(-2.5, v - 0.16), R(-2.5 + w, v - 0.16), R(-2.5 + w, v + 0.16), R(-2.5, v + 0.16)], 0.18, o); }   // лист акта: строк не прочесть
    const wi = T(0.1, { id: m.id() }); m.tube([P(-10, 0.4, 0.5), P(1.6, 1.4, 0.35)], 0.22, 3, wi); m.tube([P(0.4, 0.4, 0.5), P(11, 1.3, 0.35)], 0.22, 3, wi); }
  m.pop(); mossPad(m, cx + 13, cz + 27, 3.2, { g, h: 0.8, seed: 41, tufts: 5 }); mossPad(m, cx - 17, cz + 8, 2.8, { g, h: 0.7, seed: 42, tufts: 4 });
}
const JUNK_FEET = [[-90, -33, -53, -1], [-34, -14.6, -21, -0.8], [-96.4, -55, -4, 4], [-41, 3.6, -78.4, -53.4], [JK.ONE[0] - 11.4, JK.ONE[0] + 11.4, JK.ONE[1] - 11.4, JK.ONE[1] + 11.4], [JK.WX - 11.2, JK.WX + 115.4, JK.WZ - 11.4, JK.WZ + 11.2],
  [-131, -97, -31, -20.4], [-139, -95.4, -46, -30], [-147, -94, -64, -45]], CAR_FEET = [[5.4, 35.4, -61, -38.5], [2, 32, -39, -18.5], [-1.4, 28.6, -19, 1.2]];   // пресс, рольганг, щит, штабель, куб, стена; воронка; машина — вдоль неё

// ── РАКЕТА ЗА ПУТЯМИ ── подпорки подломились, и видно, чем она была: фанерный щит в форме ракеты лёг набок, на свои же бруски. Люк нарисован,
// иллюминаторы нарисованы; с тыла — рейки и пустота под щитом. Жесть с пламенем отлетела к хвосту: лёжа она наконец летит.
// Меры прежней (townroad_b.js ×3): длина 152, корпус 30, стабилизаторы 58.
const RK = { x: -6, z: -7, yaw: 0.05, lean: 0.84, half: 15, MID: 78 };
// точка щита: v — поперёк корпуса, u — от хвоста к носу, w — из плоскости (к смотрящему +) → оси формы, от его опоры
const onShield = (v, u, w = 0) => { const x = -u, y = v + RK.half, c = Math.cos(RK.lean), s = Math.sin(RK.lean), y1 = c * y + s * w, z1 = -s * y + c * w, cy = Math.cos(RK.yaw), sy = Math.sin(RK.yaw); return [RK.x + cy * x + sy * z1, y1, RK.z - sy * x + cy * z1]; };
export function buildRuinRocket(m, g = FLAT) {
  const ends = [2, 148].map(u => { const p = onShield(-15, u); return g(p[0], p[2]); }), gap = Math.max(0, ...[40, 78, 110].map(u => { const p = onShield(-15, u); return lerp(ends[0], ends[1], u / 150) - g(p[0], p[2]); })), S3 = (v, u, w) => { const p = onShield(v, u, w); return [p[0], p[1] + lerp(ends[0], ends[1], u / 150) - 0.5 - gap * 0.55, p[2]]; }, face = (pts, w, ink) => m.poly(pts.map(([v, u]) => S3(v, u, w)), ink);
  const fa = m.id(), fb = m.id(), bk = m.id(), ed = m.id(), th = 1.3;
  // лист фанеры: лицо, спина, торец светлый
  const ply = (P, id, open = []) => { face(P, 0, T(0.24, { id })); face(P.slice().reverse(), -th, T(0.34, { id: bk })); for (let k = 0; k < P.length; k++) { if (open.includes(k)) continue; const a = P[k], b = P[(k + 1) % P.length]; m.quad(S3(...a, -th), S3(...b, -th), S3(...b, 0), S3(...a, 0), CUT(-0.06, { id: ed })); } };
  ply([[-15, 6], [15, 6], [15, 60], [-15, 60]], fa, [2]); ply([[-15, 60], [15, 60], [15, 95], [9.4, 99], [8.2, 104], [-15, 104]], fb, [0, 4]); ply([[-15, 104], [8.2, 104], [12, 110], [15, 111], [15, 121], [-15, 121]], fb, [0, 4]);   // верхний край выкрошился: в дыре — рейка
  ply([[-15, 121], [15, 121], [15, 126], [13.5, 130.8], [9.6, 139.8], [5.1, 147.3], [0, 151.8], [-5.1, 147.3], [-9.6, 139.8], [-13.5, 130.8], [-15, 126]], fa, [0]);
  ply([[15, 7], [28.8, 0], [28.8, 9.6], [15, 31.8]], fa, [3]); ply([[-15, 7], [-15, 31.8], [-28.8, 9.6], [-28.8, 0]], fa, [0]);
  // нарисованное: три иллюминатора, люк с колесом
  const ring = (v, u, r, n = 12) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [v + Math.cos(a) * r, u + Math.sin(a) * r]; });
  for (const u of [54, RK.MID, 102]) { face(ring(0, u, 7.6), 0.05, T(0.62, { id: m.id() })); face(ring(0, u, 5.8), 0.1, T(0.05, { id: m.id() })); }
  { const o = T(0.62, { id: m.id() }), R = (a, b, c, d) => face([[a, c], [b, c], [b, d], [a, d]], 0.05, o); R(-7.4, -6.6, 13, 39); R(6.6, 7.4, 13, 39); R(-7.4, 7.4, 12.2, 13); R(-7.4, 7.4, 39, 39.8); const C0 = ring(3, 26, 2.6), C1 = ring(3, 26, 1.8); for (let k = 0; k < 12; k++) { const j = (k + 1) % 12; face([C0[k], C0[j], C1[j], C1[k]], 0.05, o); } R(7.4, 9.2, 17, 19.4); R(7.4, 9.2, 32.6, 35); }
  // с тыла: рейки вдоль и поперёк
  { const o = T(0.46, { id: m.id() }), beam = (v0, v1, u0, u1, w0, w1) => { const P = [[v0, u0], [v1, u0], [v1, u1], [v0, u1]], a = P.map(([v, u]) => S3(v, u, w1)), b = P.map(([v, u]) => S3(v, u, w0)); m.poly(a, o); m.poly(b.slice().reverse(), o); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.quad(b[k], b[j], a[j], a[k], o); } };
    for (const v of [-10.4, 9]) beam(v, v + 1.8, 9, v > 0 ? 134 : 137, -3.4, -th - 0.02); for (const [u, a, b] of [[12, -14.4, 14.4], [44, -14.4, 14.4], [76, -14.4, 14.4], [107, -14.4, 13], [132, -11, 11]]) beam(a, b, u, u + 1.9, -5.2, -3.42); }
  // подпорки: на них он и лёг; одна лежит
  { const o = T(0.4, { id: m.id() }); for (const [u, dx, dz] of [[20, -3, -5], [70, 4, -6], [120, 2, -4]]) { const a = S3(10, u, -4.6), fx = a[0] + dx, fz = a[2] + dz; span(m, [fx, g(fx, fz) - 3, fz], [a[0], a[1] + 1.4, a[2]], L => m.box(-1, -1, 0, 1, 1, L, o)); } const x = -62, z = -46; span(m, [x, g(x, z) + 0.6, z], [x + 21, g(x + 21, z + 6) + 1.6, z + 6], L => m.box(-1, -1, 0, 1, 1, L, o)); }
  // жесть: сорвалась с хвоста, лежит горбом; пламя по ней нарисовано
  m.push().move(13, g(13, -28) - 0.8, -28).rotY(0.14).rotX(0.12); { const R = 15.4, A = 1.18, L = 27, n = 9, P = (a, x, e = 0) => [x, (Math.cos(a) - Math.cos(A)) * (R + e) + 0.2 + e * 0.4, Math.sin(a) * (R + e)], tin = T(0.2, { id: m.id() }), back = T(0.1, { id: tin.id }), paint = { ...BONE_D, id: m.id() }, edge = (k, x) => x + (x > 0 ? Math.sin(k * 2.3) * 1.6 : 0);
    for (let k = 0; k < n; k++) { const a = lerp(-A, A, k / n), b = lerp(-A, A, (k + 1) / n); m.quad(P(b, -L / 2), P(b, edge(k + 1, L / 2)), P(a, edge(k, L / 2)), P(a, -L / 2), tin); m.quad(P(a, -L / 2, -0.25), P(a, edge(k, L / 2), -0.25), P(b, edge(k + 1, L / 2), -0.25), P(b, -L / 2, -0.25), back); }
    // пламя — одним росчерком кисти: четыре языка, все загнуты в одну сторону
    const K = [[0, 1.04], [15, 0.84], [6, 0.66], [25, 0.44], [7, 0.24], [19, 0.02], [6, -0.14], [23, -0.42], [0, -0.66]], line = []; for (let i = 0; i < K.length - 1; i++) { const [x0, a0] = K[i], [x1, a1] = K[i + 1], up = i % 2 === 0; for (let k = 0; k < 5; k++) { const t = k / 5; line.push([lerp(x0, x1, t), lerp(a0, a1, t) + Math.sin(t * Math.PI) * (up ? 0.09 : -0.045)]); } } line.push(K[K.length - 1]);
    for (let i = 0; i < line.length - 1; i++) { const [x0, a0] = line[i], [x1, a1] = line[i + 1], dx = x1 - x0, da = (a1 - a0) * R, l = Math.hypot(dx, da) || 1, nx = -da / l * 0.5, na = dx / l * 0.5 / R, ex = dx / l * 0.3, ea = da / l * 0.3 / R, X = x => -L / 2 + 0.7 + x; m.quad(P(a0 - na - ea, X(x0 - nx - ex), 0.12), P(a1 - na + ea, X(x1 - nx + ex), 0.12), P(a1 + na + ea, X(x1 + nx + ex), 0.12), P(a0 + na - ea, X(x0 + nx - ex), 0.12), paint); } } m.pop();
  // песок у нижнего края — справа и слева; у среднего иллюминатора его нет
  const low = u => onShield(-15, u); { const a = low(30), b = low(118); drift(m, a[0], a[2] - 1.6, 44, 8, 3, { yaw: RK.yaw, g, seed: 4 }); drift(m, b[0] + 2, b[2] - 1.6, 48, 9, 4, { yaw: RK.yaw, g, seed: 7 }); }
  mossPad(m, -116, -30, 6, { g, h: 1.4, seed: 3, tufts: 7, sx: 1.6 }); mossPad(m, -12, -36, 4.6, { g, h: 1.2, seed: 5, tufts: 6 });
  return m;
}
// табличка у основания — где и была, у конца тропы; и огарок у среднего нарисованного иллюминатора: погас, но сидели тут недавно
const RK_SIGN = [-37, 11], RK_SIGN_YAW = 0.14;
export function wholeRocket(m, g = FLAT) {
  const [x, z] = RK_SIGN; m.push().move(x, g(x, z), z).rotY(RK_SIGN_YAW); m.box(-1.2, -6, -1.2, 1.2, 25.4, 1.2, T(0.34)); m.box(-12.4, 12.4, 1.2, 12.4, 26.4, 2.2, T(0.14)); { const id = m.id(), o = T(0.6, { id }); m.box(-12.8, 26.4, 1, 12.8, 27, 2.6, o); m.box(-12.8, 11.8, 1, 12.8, 12.4, 2.6, o); m.box(-13, 11.8, 1, -12.4, 27, 2.6, o); m.box(12.4, 11.8, 1, 13, 27, 2.6, o); }
  const Z = 2.24, line = (s, y, k, w) => setType(m, (u, v, n) => [u, y + v, Z + n], s, { ...LINE, id: m.id() }, { face: 'poster', h: 6 * k, x: 0, y: 0, align: 'c', fit: w, n: 0 }); line('MARS:', 20.4, 0.72, 12); line('A FRESH START.', 16.6, 0.345, 21);
  { const o = { ...LINE, id: m.id() }; for (let k = 0; k < 15; k++) if (k !== 8 && k !== 10) m.quad([-9.2 + k * 1.26, 14.2, Z], [-8.5 + k * 1.26, 14.2, Z], [-8.5 + k * 1.26, 14.75, Z], [-9.2 + k * 1.26, 14.75, Z], o); }   // цена билета — чертами
  m.pop(); mossPad(m, x + 1.5, z + 1.4, 3.4, { g, h: 0.9, seed: 12, tufts: 6 });
  const p = onShield(-15, RK.MID), cx = p[0], cz = p[2] + 4.6; m.push().move(cx, g(cx, cz), cz); m.lathe([[2.9, -1], [3.1, 0.5], [2.7, 0.9]], 10, { smooth: true, cap: 'u', ...T(0.24) }); m.lathe([[1.9, 0.9], [1.3, 1.5], [1.12, 2.4], [1.1, 4.6]], 9, { smooth: true, ...BONE }); m.poly(m.ring(9, 4.6, 1.1), { ...BONE_D, id: m.id() }); m.tube([[0, 4.5, 0], [0.1, 5.2, 0], [0.55, 5.6, 0.1]], 0.13, 3, T(0.03)); m.tube([[1.05, 4.4, 0.4], [1.3, 3, 0.5], [1.5, 1.6, 0.6]], 0.3, 4, { ...BONE, id: m.id() }); m.pop();
  mossPad(m, cx - 7, cz + 1, 3, { g, h: 0.8, seed: 15, tufts: 5 });
}
const ROCKET_FEET = (() => { const out = []; for (let k = 0; k < 6; k++) { const a = 6 + k * 24.4, b = a + 24.4, hw = k === 5 ? 9 : 15, P = [onShield(-hw, a), onShield(-hw, b), onShield(hw, a), onShield(hw, b)], X = P.map(p => p[0]), Z = P.map(p => p[2]); out.push([Math.min(...X), Math.max(...X), Math.min(...Z) - 1, Math.max(...Z) + 0.6]); } return out; })();

// ── ПИЦЦЕРИЯ «ВАВИЛОН» ── правая половина сложилась этажами — плита на плиту, уступами, как срытый зиккурат. Слева уцелели угол с пустыми окнами
// и печь. Между ними, где был вход, — порог, и за порогом ничего. Буквы вывески разлетелись: каждая сама по себе, слова они больше не складывают.
const PB = { W: -70, N: -92, FZ: -21, DOOR: [-9, 19], HX: 88, HZ: -52, OVEN: [-42, -51] };   // западный угол, линия фасада, проём, груда, печь
// буква коробом: клетка 11 × 15; брусья — [x0, y0, x1, y1, ширина]; начало — середина низа, лицо — на +z
const SIGN = {
  В: [[1.5, 0, 1.5, 15, 3], [1.5, 13.5, 8.6, 13.5, 3], [1.5, 7.6, 9, 7.6, 3], [1.5, 1.5, 8.8, 1.5, 3], [9, 13.4, 9, 7.6, 2.8], [9.6, 7.6, 9.6, 1.6, 2.8]],
  А: [[1.3, 0, 5.1, 15, 2.8], [9.7, 0, 5.9, 15, 2.8], [2.6, 5, 8.4, 5, 2.6]], И: [[1.5, 0, 1.5, 15, 3], [9.5, 0, 9.5, 15, 3], [1.6, 1.4, 9.4, 13.6, 2.6]],
  Л: [[1.3, 0, 4.2, 14, 2.8], [3.4, 13.6, 11, 13.6, 2.8], [9.5, 0, 9.5, 15, 3]], Н: [[1.5, 0, 1.5, 15, 3], [9.5, 0, 9.5, 15, 3], [1.5, 7.6, 9.5, 7.6, 2.8]],
  О: [],
};
function signLetter(m, ch, d = 3) {
  const f = T(0.34, { id: m.id() }), e = T(0.18, { id: m.id() }), z = d / 2;
  if (ch === 'О') { const n = 14, R = (k, rx, ry, z1) => { const a = k / n * TAU; return [Math.cos(a) * rx, 7.5 + Math.sin(a) * ry, z1]; }; for (let k = 0; k < n; k++) { const j = k + 1; m.quad(R(k, 3, 4.6, z), R(k, 5.9, 7.6, z), R(j, 5.9, 7.6, z), R(j, 3, 4.6, z), f); m.quad(R(j, 3, 4.6, -z), R(j, 5.9, 7.6, -z), R(k, 5.9, 7.6, -z), R(k, 3, 4.6, -z), f); m.quad(R(k, 5.9, 7.6, z), R(k, 5.9, 7.6, -z), R(j, 5.9, 7.6, -z), R(j, 5.9, 7.6, z), e); m.quad(R(j, 3, 4.6, z), R(j, 3, 4.6, -z), R(k, 3, 4.6, -z), R(k, 3, 4.6, z), e); } }
  for (const [x0, y0, x1, y1, w] of SIGN[ch]) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, P = [[x0 + uy * w / 2, y0 - ux * w / 2], [x1 + uy * w / 2, y1 - ux * w / 2], [x1 - uy * w / 2, y1 + ux * w / 2], [x0 - uy * w / 2, y0 + ux * w / 2]].map(([x, y]) => [x - 5.5, y]);
    m.poly(P.map(([x, y]) => [x, y, z]), f); m.poly(P.slice().reverse().map(([x, y]) => [x, y, -z]), f); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; m.quad([a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z], [a[0], a[1], z], e); } }
}
// уступ груды: этаж сел на этаж. Осыпь — одним пятном; сверху — перекрытие: прямой край, отбитые углы, светлый срез.
// w, d — плита; y0, y1 — от чего до чего; yaw, tx, tz — как легла; base — земля (у нижнего уступа); out — вынос осыпи, broke, bite — слом (plateOutline)
function terrace(m, x, z, w, d, y0, y1, seed, { yaw = 0, tx = 0, tz = 0, base = null, broke = 'es', out = 8, bite = 0.2 } = {}) {
  const q = dice(seed), N = 11, o = T(0.26, { id: m.id() }), c = Math.cos(yaw), s = Math.sin(yaw), up = (u, v) => y1 - u * tz + v * tx, W = (u, v) => [x + u * c + v * s, z - u * s + v * c], R = Array.from({ length: N }, (_, k) => { const a = (k + 0.5) / N * TAU, u = Math.sin(a), v = Math.cos(a), f = 1 / Math.max(Math.abs(u), Math.abs(v)) ** 0.85; return [u * f, v * f]; });
  const D = R.map(([u, v]) => { const k = q(0.55, 1.5) * out, [px, pz] = W(u * (w / 2 + k), v * (d / 2 + k)); return [px, base ? base(px, pz) - 5 : y0 - 2, pz]; }), M1 = R.map(([u, v]) => { const k = q(0.94, 1.03), h = q(0.3, 0.6), [px, pz] = W(u * (w / 2 * k + out * 0.16), v * (d / 2 * k + out * 0.16)); return [px, lerp(base ? base(px, pz) : y0, y1, h), pz]; }), U = R.map(([u, v]) => { const k = q(0.9, 1), [px, pz] = W(u * w / 2 * k, v * d / 2 * k); return [px, up(u * w / 2 * k, v * d / 2 * k) - 2.6, pz]; });
  for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(D[k], D[j], M1[j], M1[k], o); m.quad(M1[k], M1[j], U[j], U[k], o); }
  m.push().move(x, y1, z).rotY(yaw).rotX(-tx).rotZ(-tz); plate(m, plateOutline(w, d, { broke, seed, bite }), 2.8, T(0.3), CUT(-0.04)); m.pop();
}
// где лежит каждая: [буква, x, z, выше земли, поворот, наклон, крен]
const LET = [['В', 54, -4, 0, -0.16, -0.34, 0.05], ['А', 40, 26, 1.6, 0.3, -1, 0], ['В', -28, 36, 1.6, -0.42, -1.06, 0.06], ['И', 112, 10, -5, 0.3, 0.1, 0.22], ['Л', 62, 50, 1.6, 0.5, -1.04, 0], ['О', -58, 28, 0.4, 0.7, -0.16, 0.3], ['Н', 88, 34, 1.6, -0.5, -1.1, 0]];
export function buildRuinPizzeria(m, g = FLAT) {
  const { W, N, FZ, DOOR, HX, HZ, OVEN } = PB, brick = T(0.26);
  // угол: две стены в два этажа, окна пустые — в них небо
  { const win = (a, y, h = 19) => ({ a0: a, a1: a + 13, y0: y, y1: y + h }), yb = g(W, N);
    m.push().move(0, yb, 0); brickWall(m, { a0: W, a1: -14, at: N + 5, t: 5, y0: -8, step: 4.6, tooth: 4.2, top: jag([[W, 71], [-60, 72], [-46, 66], [-38, 67], [-32, 46], [-24, 34], [-18, 14], [-14, 8]], { rough: 2.4, seed: 5 }), holes: [win(-61, 11), win(-61, 44), win(-40, 11), win(-40, 44, 30)], ink: brick });
    brickWall(m, { along: 'z', a0: N + 5, a1: -40, at: W + 5, t: 5, y0: -8, step: 4.6, tooth: 4.2, top: jag([[N, 71], [-80, 69], [-72, 58], [-64, 62], [-56, 40], [-48, 22], [-40, 9]], { rough: 2.4, seed: 9 }), holes: [win(-79, 11), win(-79, 44), win(-59, 11)], ink: brick }); m.pop(); }
  // край перекрытия второго этажа — в углу
  m.push().move(W + 14, g(W, N) + 35.4, N + 14).rotZ(-0.05).rotX(0.04); plate(m, plateOutline(20, 18, { broke: 'es', seed: 6, bite: 0.4 }), 2.6, CONC()); rebar(m, [9, -1.4, 0], [1, -0.1, 0.3], [0, 0, 12], 5, 8, 4); m.pop();
  // цоколь фасада: по нему видно, где была дверь
  const low = (a0, a1, seed, pts) => brickWall(m, { a0, a1, at: FZ, t: 4, y0: -10, step: 2.4, tooth: 4, top: a => jag(pts, { rough: 0.8, seed })(a) + g(a, FZ - 2), ink: brick });
  low(W + 6, DOOR[0] - 1.4, 7, [[W + 6, 2], [-52, 5], [-40, 3], [-28, 5], [-18, 3], [DOOR[0], 6.6]]); low(DOOR[1] + 1.4, 44, 8, [[DOOR[1], 6.8], [30, 4], [44, 3]]);
  // ── груда уступами ──
  const y0 = g(HX, HZ);
  terrace(m, HX, HZ, 84, 76, y0, y0 + 14, 3, { yaw: 0.04, tz: 0.02, base: g, broke: 'ew', out: 9, bite: 0.14 }); terrace(m, HX + 4, HZ - 3, 64, 56, y0 + 14, y0 + 28, 4, { yaw: -0.07, tz: -0.035, tx: 0.02, broke: 'en', out: 5, bite: 0.24 });
  terrace(m, HX, HZ - 5, 45, 40, y0 + 27, y0 + 40, 8, { yaw: 0.12, tz: 0.06, broke: 'ws', out: 4, bite: 0.26 }); terrace(m, HX + 5, HZ - 6, 26, 23, y0 + 39, y0 + 51, 11, { yaw: -0.16, tz: -0.09, tx: 0.05, broke: 'esn', out: 3, bite: 0.3 });
  // лестничные марши легли спереди один над другим — всход, как у башни; наверху ему вести не к чему
  { m.push().move(HX - 9, g(HX - 9, HZ + 60) - 1, HZ + 60).rotY(0.05).rotZ(0.02); flight(m, 7, 18, 3.4, 2.3, { ink: CONC(-0.06) }); m.pop(); m.push().move(HX - 5, y0 + 13.4, HZ + 38).rotY(-0.09).rotZ(-0.05); flight(m, 6, 17, 3.2, 2.3, { ink: CONC(-0.06) }); m.pop(); }
  // панели фасада съехали по осыпи
  { const sl = (x, z, y, w, d, ry, rz, rx, seed, hole) => { m.push().move(x, y0 + y, z).rotY(ry).rotZ(rz).rotX(rx); plate(m, plateOutline(w, d, { broke: 'ew'[seed % 2] + 'n', seed }), 2.6, CONC(-0.08)); if (hole) m.quad([-4.6, 0.06, 5], [4.6, 0.06, 5], [4.6, 0.06, -5], [-4.6, 0.06, -5], HOLE); if (seed % 2) rebar(m, [w * 0.42, -1.4, 0], [1, 0.05, 0], [0, 0, d * 0.6], 5, 8, seed); m.pop(); };
    sl(HX + 36, HZ + 38, 8, 27, 22, 0.24, -0.3, 0.52, 5, true); sl(HX - 41, HZ + 12, 11, 25, 22, -0.2, 0.86, 0.1, 8, true); sl(HX + 33, HZ + 8, 24, 18, 15, 0.2, -0.66, 0.1, 3); }
  for (const [x, z, y, R, H, sd, n] of [[HX + 28, HZ + 25, 13, 15, 13, 5, 4], [HX - 26, HZ - 20, 13, 16, 14, 9, 4], [HX - 15, HZ + 16, 26.6, 11, 9, 12, 3], [HX + 17, HZ - 20, 27, 12, 11, 15, 3]]) heap(m, x, z, R, H, sd, { g: () => y0 + y, n, size: [3, 7], long: 0, slabs: 0, tone: 0.26 });   // осыпи через край уступов
  rebar(m, [HX + 5, y0 + 50, HZ - 2], [0.2, 1, 0.1], [12, 0, 8], 7, 9, 6); rebar(m, [HX - 24, y0 + 25.4, HZ + 24], [-0.5, 0.1, 1], [16, 0, 4], 6, 9, 9); rebar(m, [HX + 41, y0 + 11.6, HZ - 6], [1, 0.1, 0.1], [0, 0, 26], 7, 9, 13); ibeam(m, [HX - 46, g(HX - 46, HZ + 40) + 1, HZ + 40], [HX - 24, y0 + 27, HZ + 12], 2, IRONW());
  // ── печь: свод цел, устье тёмное ──
  m.push().move(OVEN[0], g(...OVEN), OVEN[1]).rotY(-0.12); { m.box(-16, -8, -15, 16, 5, 15, T(0.24)); const c = T(0.3, { id: m.id() }), c2 = { ...c, id: m.id() }, pr = [[13.6, 5], [13.6, 9.6], [12.8, 13.6], [10.8, 17.4], [7.4, 20.4], [2.6, 21.8]]; for (let j = 0; j < pr.length - 1; j++) m.lathe([pr[j], pr[j + 1]], 14, { smooth: true, ...(j % 2 ? c2 : c) }); m.poly(m.ring(14, 21.8, 2.6), HOLE);
    // устье: арка кирпичом клином, глубже — ночь
    const a = 5.2, yb = 5.1, h = 4.4, F = (r, t, z) => [Math.cos(t) * r, yb + h + Math.sin(t) * r, z], id = m.id(), id2 = m.id(), n = 7, zf = 15.2; m.poly([[-a, yb, zf + 0.06], [a, yb, zf + 0.06], ...Array.from({ length: 9 }, (_, k) => F(a, k / 8 * Math.PI, zf + 0.06))], HOLE);
    for (let k = 0; k < n; k++) { const t0 = k / n * Math.PI, t1 = (k + 1) / n * Math.PI, o = T(0.42, { id: k % 2 ? id : id2 }); m.quad(F(a, t0, zf), F(a + 2.6, t0, zf), F(a + 2.6, t1, zf), F(a, t1, zf), o); m.quad(F(a + 2.6, t0, zf), F(a + 2.6, t0, 9), F(a + 2.6, t1, 9), F(a + 2.6, t1, zf), o); }
    for (const s of [-1, 1]) m.box(s > 0 ? a : -a - 2.6, yb - 0.1, 9, s > 0 ? a + 2.6 : -a, yb + h, zf, T(0.42, { id: s > 0 ? id : id2 })); m.box(-8.6, 4.6, 14, 8.6, 5.2, 18.4, T(0.4)); } m.pop();
  // ── буквы ──
  for (const [ch, x, z, y, ry, rx, rz] of LET) { m.push().move(x, g(x, z) + y, z).rotY(ry).rotX(rx).rotZ(rz); signLetter(m, ch); m.pop(); }
  // песок и мох
  drift(m, HX + 8, HZ + 46, 60, 12, 5, { g, seed: 3 }); drift(m, -36, FZ + 0.6, 40, 7, 2.4, { g, seed: 5 }); mossPad(m, W + 12, N + 14, 6, { g, h: 1.4, seed: 2, tufts: 7 }); mossPad(m, HX - 24, HZ + 6, 5, { y: y0 + 14, h: 1.3, seed: 6, tufts: 6 }); mossPad(m, HX + 20, HZ + 10, 5, { y: y0 + 28, h: 1.3, seed: 8, tufts: 6 });
  return m;
}
// порог и коврик: ровный, выметенный; из-под угла виден ключ. За порогом — ничего
export function wholePizzeria(m, g = FLAT) {
  const [a, b] = PB.DOOR, F = PB.FZ, c = (a + b) / 2, z0 = F + 6, z1 = F + 19, y = Math.max(...[a, c, b].flatMap(x => [z0, (z0 + z1) / 2, z1].map(z => g(x, z)))) + 0.1, ys = Math.max(g(a, F), g(c, F), g(b, F));
  m.box(a - 1.2, ys - 8, F - 4.6, b + 1.2, ys + 1.6, F + 1.4, T(0.4)); m.box(a - 0.4, ys + 1.6, F - 3.4, b + 0.4, ys + 2.3, F - 1.6, T(0.6));                          // порог, на нём планка стёрта
  m.box(a, y - 3, z0, b, y + 0.7, z1, T(0.08)); { const id = m.id(), o = T(0.6, { id }), Y = y + 0.76, R = (x0, x1, za, zb) => m.quad([x0, Y, zb], [x1, Y, zb], [x1, Y, za], [x0, Y, za], o); R(a + 1, b - 1, z0 + 1, z0 + 1.5); R(a + 1, b - 1, z1 - 1.5, z1 - 1); R(a + 1, a + 1.5, z0 + 1.5, z1 - 1.5); R(b - 1.5, b - 1, z0 + 1.5, z1 - 1.5); }
  setType(m, (u, v, n) => [c + u, y + 0.8 + n, z1 - 4.4 - v * 1.12], 'Welcome', { ...LINE, id: m.id() }, { face: 'fat', h: 4.6, x: 0, y: 0, align: 'c', fit: 25, n: 0 });
  // ключ: кольцо с одной стороны угла, бородка с другой
  { const o = { ...BONE, id: m.id() }, K = (t, n = 0, h = 0.35) => [a + 1.1 + (t + n) * 0.7071, y - 0.4 + h, z1 - 1.1 + (t - n) * 0.7071]; m.tube([K(-2.4), K(5)], 0.28, 4, { ...o, cap: true }); m.tube(Array.from({ length: 11 }, (_, i) => { const q = i / 10 * TAU; return K(-3.9 + Math.cos(q) * 1.5, Math.sin(q) * 1.25); }), 0.3, 4, o); for (const [t, l] of [[3.5, 1.5], [4.5, 1.1]]) m.quad(K(t - 0.36, 0, 0.5), K(t + 0.36, 0, 0.5), K(t + 0.36, -l, 0.5), K(t - 0.36, -l, 0.5), o); }
  mossPad(m, b + 6, F + 4, 3.2, { g, h: 0.8, seed: 21, tufts: 5 }); mossPad(m, a - 5, F + 2, 2.6, { g, h: 0.7, seed: 22, tufts: 4 });
}
const PIZZA_FEET = [[PB.W - 1.4, -12.6, PB.N - 1.4, PB.N + 6.4], [PB.W - 1.4, PB.W + 6.4, PB.N, -38.6], [PB.HX - 47.4, PB.HX + 48, PB.HZ - 27, PB.HZ + 39], [PB.HX - 36, PB.HX + 38, PB.HZ - 43, PB.HZ + 41], [PB.HX - 20, PB.HX + 2, PB.HZ + 38, PB.HZ + 58], [PB.HX + 20, PB.HX + 40, PB.HZ + 38, PB.HZ + 50],
  [PB.OVEN[0] - 18.4, PB.OVEN[0] + 18.4, PB.OVEN[1] - 17.6, PB.OVEN[1] + 19.6], [47.6, 60.4, -10, -1.6], ...LET.slice(1).map(([, x, z, , ry, rx]) => { const k = Math.abs(rx) > 0.5 ? 7 : 0; return [x - Math.sin(ry) * k, z - Math.cos(ry) * k, k ? 7.6 : 6.4]; })];   // угол, груда, марш, панель, печь, буквы

// ── ОСТЫВШАЯ МУСОРКА ── та, что «горит то, что не должно гореть»: огня нет, дыма нет, того, кто стоял в дыму, нет. Чёрный бак осел в прокалённую
// землю, край повело жаром; внутри зола, по её кромке — тонкий светлый край. Крышка на земле. Трафарет тот же (wrecks.js DUMP_WORDS). Вокруг пусто.
const DB = { x: 0, z: -19, SINK: 5.9, PITCH: 0.14, ROLL: 0.03, H: 27 };
export function buildRuinDumpster(m, g = FLAT) {
  const body = m.id(), rim = m.id(), rib = m.id(), H = DB.H, hx = y => 17.5 + y / H * 2, hz = y => 10 + y / H * 1.5, warp = (x, z) => (z > 0 ? -1.1 * Math.cos(x / 19.5 * 1.4) : 0.5 * Math.sin(x * 0.31)) + 0.25 * Math.sin(x * 0.9 + z);
  // прокалённая земля — без кромки: к баку чернее, и всё; колец много, чтобы легла по земле
  { const q = dice(5), n = 20, J = Array.from({ length: n }, () => q(0.76, 1.12)), at = (k, r) => { const t = k % n / n * TAU, rr = r * lerp(1, J[k % n], Math.min(1, r / 20)), px = DB.x + Math.sin(t) * rr * 1.18, pz = DB.z + Math.cos(t) * rr; return [px, g(px, pz) + 0.17, pz]; }, burn = tone => ({ tone, code: C.GROUND, emis: 0.002, id: bid }), bid = m.id(), rs = [0.1, 12, 19, 26, 32, 38];
    for (let j = 0; j < rs.length - 1; j++) for (let k = 0; k < n; k++) m.quad(at(k, rs[j + 1]), at(k + 1, rs[j + 1]), at(k + 1, rs[j]), at(k, rs[j]), burn(j < 3 ? 0.11 : 0.25)); }
  const front = Math.max(g(DB.x - 16, DB.z + 13), g(DB.x, DB.z + 13), g(DB.x + 16, DB.z + 13));                                  // нижняя строка трафарета — над землёй
  m.push().move(DB.x, front - DB.SINK, DB.z).rotZ(DB.ROLL).rotX(DB.PITCH);
  // стенки: наружу — чёрная сталь одним номером, внутрь — копоть; верх повело
  const N = 8, o = T(0.13, { id: body }), inn = T(0.05, { id: m.id() }), top = (x, z) => H + warp(x, z);
  for (const s of [1, -1]) for (let k = 0; k < N; k++) { const a = lerp(-1, 1, k / N), b = lerp(-1, 1, (k + 1) / N), p = [[a * hx(0), 0, s * hz(0)], [b * hx(0), 0, s * hz(0)], [b * hx(H), top(b * hx(H), s * hz(H)), s * hz(H)], [a * hx(H), top(a * hx(H), s * hz(H)), s * hz(H)]], r = p.map(([x, y, z]) => [x * 0.965, y, z - s * 0.6]); m.poly(s > 0 ? p : p.slice().reverse(), o); m.poly(s > 0 ? r.slice().reverse() : r, inn); }
  for (const s of [1, -1]) { const p = [[s * hx(0), 0, hz(0)], [s * hx(0), 0, -hz(0)], [s * hx(H), top(s * hx(H), -hz(H)), -hz(H)], [s * hx(H), top(s * hx(H), hz(H)), hz(H)]], r = p.map(([x, y, z]) => [x - s * 0.6, y, z * 0.95]); m.poly(s > 0 ? p : p.slice().reverse(), o); m.poly(s > 0 ? r.slice().reverse() : r, inn); }
  // край: отогнутая полоса; рёбра жёсткости
  { const e = T(0.2, { id: rim }), P = [], n = 7; for (const [x0, z0, x1, z1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) for (let k = 0; k < n; k++) P.push([lerp(x0, x1, k / n) * hx(H), lerp(z0, z1, k / n) * hz(H)]); const L = P.length, V = (k, out, dy) => { const [x, z] = P[k % L], ax = Math.abs(x) > hx(H) - 0.1 ? Math.sign(x) * out : 0, az = Math.abs(z) > hz(H) - 0.1 ? Math.sign(z) * out : 0; return [x + ax, top(x, z) + dy, z + az]; };
    for (let k = 0; k < L; k++) { m.quad(V(k, -0.7, 0.5), V(k, 1, 0.5), V(k + 1, 1, 0.5), V(k + 1, -0.7, 0.5), e); m.quad(V(k, 1, -1), V(k + 1, 1, -1), V(k + 1, 1, 0.5), V(k, 1, 0.5), e); } }
  { const r = T(0.1, { id: rib }), y0 = 1, y1 = H - 2, e = 0.9; for (const x of [-16, 16]) for (const s of [1, -1]) { const q = (dx, y, d) => [x + dx, y, s * (hz(y) + d)], f = p => m.poly(s > 0 ? p : p.slice().reverse(), r); f([q(-0.55, y0, e), q(0.55, y0, e), q(0.55, y1, e), q(-0.55, y1, e)]); f([q(-0.55, y0, 0), q(-0.55, y0, e), q(-0.55, y1, e), q(-0.55, y1, 0)]); f([q(0.55, y0, e), q(0.55, y0, 0), q(0.55, y1, 0), q(0.55, y1, e)]); } }
  // трафарет: буквы те же, краска потекла
  TOWN_INK.stencil(m, y => hz(y) + 0.09, 4.4);
  // зола: насыпана к задней стенке, кромка — тонкий светлый край
  { const q = dice(17), n = 9, zr = -hz(H) + 0.7, ash = DUST(0.34, { id: m.id() }), E = [], F = [], B = []; for (let k = 0; k <= n; k++) { const x = lerp(-hx(H) + 0.8, hx(H) - 0.8, k / n), y = 25.2 + q(-0.9, 0.7) - 0.7 * Math.abs(k / n - 0.4); E.push([x, y, -6.2 + q(-1.6, 1.8)]); F.push([x * 0.97, y - 5.4, hz(H) - 1]); B.push([x, y - 0.4, zr]); }
    for (let k = 0; k < n; k++) { m.quad(F[k], F[k + 1], E[k + 1], E[k], ash); m.quad(E[k], E[k + 1], B[k + 1], B[k], ash); const u = (p, d) => [p[0], p[1] + d, p[2] + 0.12 - d * 0.3]; m.quad(u(E[k], -0.08), u(E[k + 1], -0.08), u(E[k + 1], 0.18), u(E[k], 0.18), { ...LINE, id: rim }); } }
  m.pop();
  // крышка — на земле, где упала: рёбра вверх, край погнут
  m.push().move(DB.x + 37, g(DB.x + 37, DB.z + 12) + 0.9, DB.z + 12).rotY(-0.5).rotZ(0.07).rotX(0.05); { const id = m.id(), l = T(0.14, { id }), P = [[-18.5, 10.5], [18.5, 10.5], [19, 3], [18, -10.5], [-18.5, -10.5]]; plate(m, P, 0.8, l, T(0.4, { id: m.id() })); for (let k = 0; k < 4; k++) m.box(-13 + k * 8.4, 0, -9, -11.6 + k * 8.4, 0.9, 9, T(0.2, { id: m.id() })); m.quad([19, 0, 3], [18, 0, -10.5], [21.4, 3.2, -9.6], [22, 2.6, 2.4], l); m.quad([22, 2.6, 2.4], [21.4, 3.2, -9.6], [18, 0, -10.5], [19, 0, 3], l); } m.pop();
  // вывеска мелким шрифтом упала вместе с колышком
  m.push().move(DB.x - 34, g(DB.x - 34, DB.z + 9) + 0.7, DB.z + 9).rotY(0.5).rotX(-0.09).rotZ(0.05); m.box(-7, -0.5, -4.2, 7, 0.1, 4.2, T(0.34, { id: m.id() })); { const o = T(0.08, { id: m.id() }); for (const [x, z, w] of [[-5.4, -1.9, 10], [-5.4, 0, 8.4], [-5.4, 1.9, 9.4]]) m.quad([x, 0.14, z + 0.3], [x + w, 0.14, z + 0.3], [x + w, 0.14, z - 0.3], [x, 0.14, z - 0.3], o); } m.box(-0.6, -0.9, 3, 0.6, -0.1, 17, T(0.2, { id: m.id() })); m.pop();
  return m;
}
const DUMP_RUIN_FEET = [[DB.x - 22.8, DB.x + 21.8, DB.z - 13, DB.z + 17.4]];

// строки — ruins.js RUIN_ROWS. feet у целой вещи — её упоры: держат, только пока она стоит (машина, табличка); без неё там пусто и ходят насквозь
export const RUIN_EAST = [
  ['tent', buildRuinTent, 1, [0, 0], TENT_FEET, [-42, 42, -38, 24], { view: [62, -4], whole: { at: [THREAD.x, 2.4, THREAD.z0 + 2], r: 12, size: 12, build: wholeTent, live: liveTent, words: [{ say: '…у самой земли уходит нить — на юг, над самой землёй.' }] } }],
  ['junkyard', buildRuinJunkyard, 1, [0, 0], JUNK_FEET, [-98, 106, -144, 28], { view: [130, 4], clears: [[-150, -90, -68, 0]], whole: { at: [JK.CAR[0] - 4, 16, JK.CAR[1] + 14], r: 24, size: 26, build: wholeCar, feet: CAR_FEET, words: ['Под лобовым стеклом'] } }],
  ['rocket', buildRuinRocket, 1, [6, -18], [...ROCKET_FEET, [-37, -6, -38, -29], [-3, 29, -44, -13]], [-69, 44, -52, 27], { view: [105, 0], clears: [[-172, -69, -48, 16]], whole: { at: [RK_SIGN[0], 18, RK_SIGN[1]], r: 14, size: 26, build: wholeRocket, feet: [-10.6, -5.3, 0, 5.3, 10.6].map(t => [RK_SIGN[0] + t * Math.cos(RK_SIGN_YAW), RK_SIGN[1] - t * Math.sin(RK_SIGN_YAW), 3.2]), words: [{ say: 'Табличка у основания: «MARS: A FRESH START. $250,000 / ticket».' }] } }],
  ['pizzeria', buildRuinPizzeria, 1, [0, 0], PIZZA_FEET, [-148, 164, -100, 72], { view: [150, 3], whole: { at: [(PB.DOOR[0] + PB.DOOR[1]) / 2, 2, PB.FZ + 11], r: 16, size: 18, build: wholePizzeria, words: ['Подвал закрыт'] } }],
  ['dumpster', buildRuinDumpster, 1, [0, 0], DUMP_RUIN_FEET, [-92, 110, -78, 80], { view: [60, -4], clears: [[-60, 40, 80, 110], [-120, -30, 80, 160], [-160, -60, 160, 260]], whole: { forAll: true, at: [DB.x, 12, DB.z + 10], r: 20, size: 22, words: [{ say: 'На стенке — трафарет: SYSTEM SUICIDE. На вывеске мелким шрифтом: «основано выжившими».' }], stamp: 'quenched' } }],
];
