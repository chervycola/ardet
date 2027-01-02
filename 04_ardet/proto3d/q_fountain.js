// ═══════════════════════════════════════
// РАЗБИТЫЙ ФОНТАН — качество вещей, волна 1 (weave/QUALITY_2027-01-02.md). Слова места — src/content/looks.js fountain, relooks.js:56, useActions.js fountain_coin:
// «Каменная чаша с отбитыми фигурами. Вместо воды — зеленоватая жижа. Статуя ангела без головы. На постаменте: „ПОМНИ“. Рядом — крысиный скелет в миниатюрной докторской
// шапочке»; «Отбитое крыло ангела лежит в чаше, у края жижи… Оно чистое: его протирают»; «Монет много, все лежат лицом вверх»; «Очередь нарисована мелом по кругу. Круг замкнут».
//   Что это за вещь. Ангел с трубой — тот, что разбудит мёртвых, — а по борту, пока он не протрубил, танцуют: живой, скелет, живой, скелет. Так писали после чумы: «a chain of
//   alternating dead and live dancers», мёртвые — легко, живые — неловко (Любек, холст Бернта Нотке, около 1463; в 1701-м заменён копией, копия сгорела в 1942-м). Труба была струёй: вода шла вверх через ангела и лилась из раструба.
//   Что с ней было. Штыри в щиколотках — железо; поржавели, распёрли камень — от танца остались ступни, у каждой пары свой шаг. Потом отвалилась голова: трубить стало нечем. Труба так и
//   поднята к губам, которых нет.
//   Что она делает. Голова лежит в чаше, как монеты, лицом вверх, под ряской, и дует: раз в полминуты изо рта поднимается пузырь. В дождь из раструба над ней каплет, в сушь труба молчит. Подошёл и постоял —
//   ряска над лицом расходится; отошёл — сходится. Снаружи, у того же места борта, сидит доктор: пока больной дышит, дежурство не снято.
//   Огонь (ruin_west.js). Жижа выкипела, и лицо вышло из воды: дышит само, пузырей больше нет. Живые ступни сгорели, костяные танцуют дальше.
// Ничего из этого нигде не сказано.
// Меры: слова — в мерах строки (×1,5), лепка — в мерах мира от середины чаши (inBowl): 1 ед. — 7 см, рост 26. Углы — от юга к востоку. Чистый модуль (test/q_fountain.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU, BONE, RED_S } from './inks.js';
import { PAINT } from './ink.js';
import { setType } from './type.js';
import { TOWN_INK } from './townink.js';
import { handForm } from './actors.js';
import { elbowOf } from './jester.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { coinAt, coinSpot, COIN, COINS_SHOWN } from './deedfx.js';
import { AIR } from './skyair.js';

const DEG = Math.PI / 180, IRONS = T(0.2), CUTS = (v = 0, more) => T(0.84 + v, more), SHADE = { tone: 0, code: C.NIGHT, emis: 0 }, MAT = (tone, emis = 0.004) => ({ tone, code: C.GROUND, emis, id: 0 });
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const angle = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; }, polar = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
// R — борт, IN — чаша изнутри, TOP — верх борта, DRY — сухое дно, POOL — гладь, RIM — где танцуют, FACE — где лежит голова, BASE — верх постамента
export const FO = { K: 1.5, Z: -16, R: 30, IN: 25.5, TOP: 9.2, DRY: 3, POOL: 3.1, RIM: 28, FACE: [12.2, 7], BASE: 21.4 };
export const inBowl = (m, f) => { m.push().move(0, 0, FO.Z).scale(1 / FO.K); f(m); m.pop(); return m; };

// ── ЧАША ── восемнадцать камней, у каждого свой номер: швы видны сами. 126° — старая трещина, 234…288° — кусок, который держат скобы: в огне он и выпадет (ruin_west.js)
export const JOINTS = [-9, 12, 31, 52, 71, 90, 108, 126, 147, 168, 188, 211, 234, 252, 270, 288, 309, 330];
export const PROFILE = [[32.3, -5.6], [32.3, 1.1], [30, 1.7], [30, 7.4], [31.3, 7.9], [31.3, 8.8], [30.6, 9.2], [25.7, 9.2], [25.5, 2.4]], BAND = [0.36, 0.5, 0.5, 0.34, 0.5, 0.52, 0.44, 0.26];
// кусок борта от угла a0 до a1 (радианы): f — граней; ends — торцы сколом
export function rimStone(m, a0, a1, f, { tone = 0, crown = 0, ids = null, ends = '', cut = CUTS(-0.04) } = {}) {
  const P = PROFILE, wall = ids ? ids[0] : m.id(), top = ids ? ids[1] : m.id();
  for (let i = 0; i < f; i++) { const u = mix(a0, a1, i / f), v = mix(a0, a1, (i + 1) / f); for (let j = 0; j < P.length - 1; j++) { const [r0, y0] = P[j], [r1, y1] = P[j + 1], Q = [polar(u, r0, y0), polar(v, r0, y0), polar(v, r1, y1), polar(u, r1, y1)]; m.smoothQuad(Q, Q.map(q => [q[0], 0, q[2]]), r1 - r0, y1 - y0, { ...T(BAND[j] + tone + (j === 6 ? crown : 0)), id: j > 3 && j < 7 ? top : wall }); } }
  for (const [e, a] of [['a', a0], ['b', a1]]) if (ends.includes(e)) { const Q = P.map(([r, y]) => polar(a, r, y)); m.poly(e === 'a' ? Q : Q.reverse(), { ...cut, id: cut.id ?? m.id() }); }
}
// край глади: лужа неровная; у отбитого крыла отступила
export const poolAt = a => { const r = 17.8 + 0.9 * Math.sin(a * 3 + 0.7) + 0.6 * Math.sin(a * 5 + 2.1) + 1.2 * Math.exp(-((angle(a - 1.04) / 0.3) ** 2)) - 2.6 * Math.exp(-((angle(a - 1.98) / 0.34) ** 2)); return [Math.sin(a) * r, Math.cos(a) * r]; };
function bowl(m) {
  JOINTS.forEach((a, k) => rimStone(m, a * DEG, (k < 17 ? JOINTS[k + 1] : JOINTS[0] + 360) * DEG, 2, { tone: (hh(k, 3, 11) - 0.5) * 0.05 }));
  m.poly(m.ring(18, FO.DRY, FO.IN + 0.1), T(0.3)); const N = 24, id = m.id(); for (let k = 0; k < N; k++) { const [a, b] = [poolAt(k / N * TAU), poolAt((k + 1) / N * TAU)]; m.tri([a[0], FO.POOL, a[1]], [b[0], FO.POOL, b[1]], [0, FO.POOL, 0], { tone: 0.1, code: C.WATER, emis: 0, id }); }
}

// ── ПОСТАМЕНТ ── цоколь, куб со словом, карниз, круглая подушка
export function pedestalForm(m, { y0 = 2, word = true, cut = true } = {}) {
  const t = (x0, x1, a, b, tone) => m.taper(-x0, -x0, x0, x0, a, -x1, -x1, x1, x1, b, { ...T(tone), skip: 'd' });
  t(9.2, 9.2, y0, 4.6, 0.4); t(9.2, 7.6, 4.6, 6.2, 0.56); t(7.2, 7.2, 6.2, 15.4, 0.44); t(7.2, 8.6, 15.4, 16.7, 0.3); t(8.6, 8.6, 16.7, 18.2, 0.54); t(8.6, 6.4, 18.2, 18.9, 0.6); m.lathe([[6.2, 18.8], [6.2, 20.2], [5.5, 21], [5.4, FO.BASE]], 12, { smooth: true, cap: 'u', ...T(0.5) });
  const side = (q, o) => { const p = (u, v) => (q === 'b' ? [-u, v, -7.24] : q === 'r' ? [7.24, v, -u] : q === 'l' ? [-7.24, v, u] : [u, v, 7.24]); m.quad(p(-6.3, 7.1), p(6.3, 7.1), p(6.3, 14.5), p(-6.3, 14.5), o); }; for (const q of 'rlb') side(q, T(0.38, { id: m.id() }));
  side('f', T(0.66, { id: m.id() })); const id = m.id(); if (word) setType(m, (u, v, n) => [u, v, 7.3 + n], 'ПОМНИ', { ...PAINT.black, id }, { face: 'book', h: 3.5, x: 0, y: 9.1, align: 'c', track: 0.04, way: cut ? 'cut' : 'flat', lit: { ...PAINT.white, id }, n: 0.06, fit: 11.6, edge: 0.12 });
}

// ── АНГЕЛ ── риза: [высота, полширины, полтолщины]; складки — не по линейке, у каждой свой угол и глубина; под левым коленом ткань натянута, сзади слева край ушёл по ветру
const ROBE = [[0, 5.3, 4.6], [0.9, 4.9, 4.2], [3.4, 4.2, 3.65], [6.4, 3.75, 3.2], [9.4, 3.4, 2.8], [12, 2.8, 2.25], [13.6, 2.5, 1.95], [15.6, 2.85, 2.15], [17.9, 3.15, 2.1], [19.4, 2.8, 1.8], [20.4, 1.8, 1.45], [21.0, 1.3, 1.2]];
const FOLDS = Array.from({ length: 11 }, (_, i) => ({ a: (i + 0.5 + 0.5 * (roll(i, 41) - 0.5)) / 11 * TAU, d: 0.6 + 0.4 * roll(i, 42) })), KN = 24 * DEG, BLOW = -128 * DEG, sway = y => 0.55 * Math.exp(-(((y - 10.5) / 5.4) ** 2)) - 0.42 * smooth((y - 14) / 5);
// точка ризы под углом a на высоте y; e — насколько наружу от ткани
export function robeAt(a, y, e = 0) {
  let i = 0; while (i < ROBE.length - 2 && y > ROBE[i + 1][0]) i++; const p = ROBE[i], q = ROBE[i + 1], t = smooth((y - p[0]) / (q[0] - p[0])), knee = Math.exp(-((angle(a - KN) / 0.5) ** 2) - ((y - 7.4) / 3) ** 2), depth = mix(0.2, 0.05, smooth(y / 13)) * (1 - 0.75 * knee) * (y > 19.5 ? 0.2 : 1), run = a + 0.02 * (y - 8) * Math.sin(a * 1.5), blow = 2.9 * smooth(1 - y / 8.5) ** 1.4 * Math.exp(-((angle(a - BLOW) / 0.7) ** 2));
  let w = 0; for (const f of FOLDS) { const d = angle(run - f.a) / 0.2; w = Math.max(w, f.d * Math.exp(-d * d)); } const k = 1 - depth * w + 0.3 * knee; return [sway(y) + Math.sin(a) * (mix(p[1], q[1], t) * k + e + blow), y, Math.cos(a) * (mix(p[2], q[2], t) * k + e + blow) + 0.25 * Math.sin(y * 0.3)];
}
// где были губы, куда труба, докуда
export const LIPS = [1.1, 24.3, 2.3]; const RISE = 0.4, HD = [FO.FACE[0] - LIPS[0], FO.FACE[1] - LIPS[2]], HL = Math.hypot(...HD);
export const HORN = { LEN: HL / Math.cos(RISE), D: [HD[0] / HL * Math.cos(RISE), Math.sin(RISE), HD[1] / HL * Math.cos(RISE)] };
const onHorn = (s, dy = 0) => [LIPS[0] + HORN.D[0] * s, LIPS[1] + HORN.D[1] * s + dy, LIPS[2] + HORN.D[2] * s], alongHorn = (m, s) => m.push().move(...onHorn(s)).rotY(Math.atan2(HORN.D[0], HORN.D[2])).rotX(Math.PI / 2 - RISE);
export const HORN_LIP = (() => { const p = onHorn(HORN.LEN); return [p[0], p[1] - 1.9 + FO.BASE, p[2]]; })();                                                   // нижний край раструба, от дна чаши: отсюда падает капля
// к югу ангел выбелен солнцем: с той стороны его видно светлым на штрихе портала; к дому, на северо-восток, стоит в тени, как стоял. a — от юга к востоку
const SUNNY = { tone: 1, emis: 0.08 }, bleached = a => { const d = angle(a) / DEG; return d > -112 && d < 48 ? SUNNY : {}; };
function robe(m) {
  const K = []; FOLDS.forEach((f, i) => { const b = i < 10 ? FOLDS[i + 1].a : FOLDS[0].a + TAU; K.push(f.a, mix(f.a, b, 0.5)); });
  m.loft([0, 1, 3.6, 6.6, 9.4, 12.6].map((y, j) => K.map(a => { const p = robeAt(a, y); return j ? p : [p[0], 0.3 + 0.3 * Math.sin(a * 5), p[2]]; })), { ...T(0.74), hatch: 'along', crease: K.map((_, k) => k).filter(k => k % 2 === 0), gores: k => bleached(K[k] + 0.14) });
  // напуск: верхняя ткань от пояса; край волной, на левом боку ниже; стан, пояс
  const N = 20, hem = a => 9.9 + 1.9 * Math.sin(a + 2.5); m.loft([0, 0.75, 1].map(u => Array.from({ length: N }, (_, k) => { const a = k / N * TAU, z = k % 2 ? 1 : -1; return robeAt(a, mix(13.5, hem(a), u) + (u === 1 ? 0.3 * z : 0), 0.12 + 0.62 * smooth(u * 1.3) + 0.2 * u * z); })).reverse(), { ...T(0.82), hatch: 'along', gores: k => bleached((k + 0.5) / N * TAU) });
  m.loft([13.2, 15, 16.6, 18.4, 19.7, 21.1].map(y => Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU, b = 0.34 * Math.exp(-(((y - 16.5) / 1.5) ** 2)) * (Math.exp(-((angle(a - 0.5) / 0.4) ** 2)) + Math.exp(-((angle(a + 0.5) / 0.4) ** 2))), p = robeAt(a, y); return [p[0] + Math.sin(a) * b, y, p[2] + Math.cos(a) * b]; })), { ...T(0.8), hatch: 'ring', slant: 0.25, gores: k => bleached((k + 0.5) / 12 * TAU) }); m.loft([13.1, 14].map(y => Array.from({ length: 12 }, (_, k) => robeAt(k / 12 * TAU, y, 0.36))), T(0.3));
  // шея: скол наискось, в нём свинцовая труба — по ней шла вода
  const cx = sway(21.4), top = a => 21.5 + 0.6 * Math.cos(a - 2.4) + 0.16 * Math.sin(a * 5), ring = (r, f) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return [cx + Math.sin(a) * r, f(a), 0.3 + Math.cos(a) * r * 0.94]; }); m.loft([ring(1.5, () => 20.6), ring(1.3, top)], T(0.56)); m.poly(ring(1.3, top), CUTS(0.08)); m.tube([[cx, 21.2, 0.2], [cx - 0.1, 22.6, 0.4], [cx + 0.1, 23.1, 0.9]], 0.38, 6, { ...T(0.3), cap: true });
}
// рукав широкий, сполз к локтю; рука голая до плеча; кисть — на трубе
function arm(m, d, hand, f, n, pole) {
  const A = [d * 2.45 + sway(19), 19.1, 0.1], { E, C: W } = elbowOf(A, hand, 4.9, 4.5, pole), S = mix3(E, W, 0.22), side = unit(cross(sub(W, E), [0, -1, 0]));
  m.sweep([mix3(A, E, -0.22), mix3(A, E, 0.12), mix3(A, E, 0.6), E, S], u => 1.35 - 0.3 * Math.sin(u * Math.PI) + 0.35 * smooth((u - 0.6) / 0.4), 6, { ...T(0.82), hatch: 'along' });
  m.loft([0, 1, 2].map(j => Array.from({ length: 7 }, (_, k) => { const a = k / 6 * Math.PI, w = 1.8 * Math.cos(a) * [1, 0.9, 0.6][j], y = -Math.sin(a) * [0, 2.2, 4][j], b = mix3(S, E, 0.3 * j); return [b[0] + side[0] * w, b[1] + y - 0.3, b[2] + side[2] * w]; })), { ...T(0.58), open: true, hatch: 'along' });
  m.sweep([mix3(E, W, 0.1), mix3(E, W, 0.5), W], u => 0.98 - 0.34 * u, 6, { ...T(0.76), hatch: 'ring' }); handForm(m, W, unit(f), unit(n), d, 0.86, T(0.8), 1.08, false);
}
function horn(m) {
  const L = HORN.LEN, o = T(0.8), id = m.id(); m.tube([onHorn(0.2), onHorn(6), onHorn(L - 2.6)], u => 0.32 + 0.16 * u, 6, { ...o, id });
  alongHorn(m, L - 2.6); m.lathe([[0.46, 0], [0.7, 1], [1.2, 2], [2.1, 2.72]], 9, { smooth: true, ...o }); m.lathe([[2.02, 2.68], [0.4, 0.9]], 9, { smooth: true, ...SHADE, id: m.id() }); m.pop();
  for (const [s, r] of [[0, 0.52], [8.6, 0.84]]) alongHorn(m, s).lathe([[0.28, -0.45], [r, 0], [0.28, 0.45]], 6, { smooth: true, ...T(0.8) }).pop();
}
// ── КРЫЛО ── в своей плоскости: p — наружу, q — вверх от плеча; r — от спины. Маховые — веером, поверх — кроющие. from, to — какая часть цела
const LEAD = [[0, 0, 0], [0.9, 3.6, -0.3], [2.4, 7.4, -0.6], [4.5, 10.6, -0.8], [7.2, 12.4, -1], [9.6, 12, -1], [11.6, 10.2, -0.9]], lead = u => { const f = cl(u) * 6, i = Math.min(5, Math.floor(f)); return mix3(LEAD[i], LEAD[i + 1], f - i); };
// sunny — кроющие длиннее и выбелены: они с лица крыла, к югу; от дома их закрывают маховые
export function wingForm(m, s, { from = 0, to = 1, tone = 0.92, cover = true, sunny = false } = {}) {
  const put = ([p, q, r]) => [s * p, q, r], n = Math.max(2, Math.round(6 * (to - from))); m.tube(Array.from({ length: n + 1 }, (_, i) => put(lead(mix(from, to, i / n)))), u => 1.1 - 0.5 * mix(from, to, u), 5, { ...T(Math.min(1, tone + 0.08)), cap: true });
  const feather = (u, L, wd, lift, th, o) => { const [p, q, r] = lead(u), c = Math.cos(th), d = -Math.sin(th), bow = 0.05 * L; m.leaf([0, 0.5, 0.86, 1].map(v => put([p + c * L * v - bow * Math.sin(v * Math.PI) * d, q + d * L * v + bow * Math.sin(v * Math.PI) * c, r + lift - 0.3 * v])), v => wd * (v > 0.95 ? 0.16 : 0.7 + 0.45 * v), [s * -d, c, 0], [0, 0, 1], { ...o, thin: true, fold: 0.14 }); };
  const th = u => mix(1.74, 0.66, smooth((u - 0.28) / 0.68)), put1 = (N, L, wd, lift, a, b, emis = 0) => { for (let i = 0; i < N; i++) { const u = (i + 0.55) / N; if (u >= from && u <= to) feather(u, L(u) * (0.94 + 0.1 * roll(i, 51 + N)), wd, lift, th(u), T(a - (i % 2) * b, { id: m.id(), emis })); } };
  put1(14, u => 8 + 7.4 * Math.sin(Math.PI * cl((u - 0.02) / 1.2)) ** 1.1, 1.12, 0, tone, 0.08); if (cover) put1(9, u => (sunny ? 6.4 + 2.6 * Math.sin(Math.PI * u) : 5.6), sunny ? 1.5 : 1.25, 0.36, Math.min(1, tone + 0.1), sunny ? 0 : 0.06, sunny ? SUNNY.emis : 0);
}
// весь ангел: стоит на y = 0, грудью к югу, труба — над головой, что лежит в чаше
export function angelForm(m, { wet = true } = {}) {
  robe(m); arm(m, -1, onHorn(1.9, -0.35), [HORN.D[0] * 0.2 + 0.5, 0.45, 0.9], [0.2, 0.9, -0.4], [-1, -0.35, 0.2]); arm(m, 1, onHorn(6.4, -0.6), [0.35, 0.6, -0.75], [0, 1, 0], [0.9, -0.9, 0.35]); horn(m);
  m.push().move(-1.3 + sway(18), 17.4, -1.75).rotY(0.34); wingForm(m, -1, { sunny: true }); m.pop(); m.push().move(1.3 + sway(18), 17.4, -1.75).rotY(-0.34); wingForm(m, 1, { to: 0.3 }); m.push().move(...lead(0.3)).rotZ(-0.5).poly(m.ring(6, 0.16, 1, 0.9), CUTS()).pop(); m.pop();
  for (const [x, z, r] of [[1.6, 4.7, 0.25], [-1.7, 4.2, -0.3]]) m.push().move(x, 0, z).rotY(r).lathe([[0.75, 0], [0.7, 0.5], [0.3, 0.85]], 5, { smooth: true, sz: 1.9, cap: 'u', ...T(0.6) }).pop();                                       // носки из-под подола
  // из свинцовой трубы сочится: дорожка от скола вниз по ризе
  if (wet) for (const [a0, w0, y1] of [[-0.18, 0.15, 0.3], [0.3, 0.08, 7]]) { const n = 9, L = Array.from({ length: n + 1 }, (_, i) => { const y = mix(21.4, y1, i / n), a = a0 + 0.12 * Math.sin(y * 0.8 + a0 * 9), w = w0 * (0.5 + 0.5 * roll(i, 61 + a0)), e = y < 13.6 && y > 9 ? 0.95 : 0.14; return [robeAt(a - w, y, e), robeAt(a + w, y, e)]; }); for (let i = 0; i < n; i++) m.quad(L[i + 1][0], L[i + 1][1], L[i][1], L[i][0], MAT(0.16)); }
}

// ── ТАНЕЦ ── по борту восемь: живой, скелет, живой, скелет; ходят против солнца. Остались ступни. В своих осях: z — куда идут, +x — внутрь чаши, ноль — верх борта
//   at — угол; feet — [сторона (1 — левая), x, z, разворот, пятка вверх]. Живые: пулены; сандалии монаха; подол; босые младенца — он висит на руках соседей и едва достаёт
//   (в Любеке он в ряду последний: плясать велят, а он ещё не ходит). У второго скелета одна ступня: другая была в воздухе
export const DANCE = [
  { at: 22.5, kind: 'poulaine', feet: [[1, 0.8, 1.5, 0.1, 0], [-1, -0.9, -2.2, -0.2, 0]] }, { at: 67.5, kind: 'bone', feet: [[-1, 0.2, 0.2, 0.25, 0.95]] },
  { at: 112.5, kind: 'sandal', feet: [[1, 0.9, 0.5, 0.3, 0], [-1, -0.8, 0.1, -0.3, 0]] }, { at: 157.5, kind: 'bone', feet: [[1, -0.6, 1.6, 0.5, 0.5], [-1, 0.5, -1.4, -0.75, 0]] },
  { at: 202.5, kind: 'hem', feet: [[1, 0.9, 2.1, 0.15, 0], [-1, -0.7, 1.7, -0.2, 0]] }, { at: 247.5, kind: 'bone', feet: [[1, 0.5, 3, 0.05, -0.42], [-1, -0.5, -2.8, -0.1, 0.85]] },
  { at: 292.5, kind: 'child', feet: [[1, 0.6, 0.3, 0.2, 1.0], [-1, -0.6, -0.1, -0.1, 1.1]] }, { at: 337.5, kind: 'bone', feet: [[1, 0.5, -1.4, 0.5, 0], [-1, -0.8, 2.1, -0.25, 0.7]] },
];
export const onRim = (m, at, f) => { const a = at * DEG; m.push().move(Math.sin(a) * FO.RIM, FO.TOP, Math.cos(a) * FO.RIM).rotY(a + Math.PI / 2).scale(1.16); f(m); m.pop(); };
// пятка поднята на th вокруг подушечки (y 0,25, z 1,9), носок лежит; отрицательный — стоит на пятке, носок вверх
const heel = th => ([x, y, z]) => { if (th >= 0 && z > 1.9) return [x, y, z]; const [oy, oz] = th >= 0 ? [0.25, 1.9] : [0.1, -0.9], dy = y - oy, dz = z - oz, c = Math.cos(th), s = Math.sin(th); return [x, oy + dy * c - dz * s, oz + dz * c + dy * s]; }, TOE = [[-0.66, 1.95, 1.3], [-0.3, 2.08, 1.4], [0.05, 1.98, 1.22], [0.38, 1.8, 1.05], [0.68, 1.58, 0.85]], SKEL = T(0.9);
export function boneFoot(m, d, th, near, shin = 1.5) {
  const q = heel(th), toe = ([x, z, L]) => { const X = x * d; m.tube([q([X * 0.5, 1, 0.65]), q([X, 0.34, z]), q([X * 1.1, 0.16, z + L])], u => 0.21 - 0.08 * u, 3, { ...SKEL, id: m.id() }); }, knob = (p, r) => m.push().move(...p).lathe([[0, -r], [r, 0], [0, r]], 3, { ...BONE, id: m.id() }).pop();
  if (near) { toe(TOE[1]); toe(TOE[3]); for (const [x, z] of TOE) knob(q([x * d, 0.36, z]), 0.27); return; }
  for (const i of [0, 2, 4]) toe(TOE[i]); const c = q([0, 0.52, -1]), a = q([0, 1.25, 0]), t = add(a, [0.1 * d, shin, -0.35 * th]), b = add(a, [0.55 * d, shin * 0.6, -0.35 * th - 0.25]);
  m.sweep([c, mix3(c, a, 0.5), a, q([0, 1, 0.8])], u => [0.48, 0.52 + 0.1 * Math.sin(u * 3)], 4, { ...SKEL, cap: 'ab' }); m.tube([add(a, [0, 0.1, 0]), t], u => 0.46 - 0.08 * u, 5, { ...SKEL, id: m.id() }); m.poly(m.ring(5, 0, 0.42).map(p => add(t, [p[0], 0.4 * p[0], p[2]])), CUTS(0.12)); m.tube([add(a, [0.42 * d, 0, -0.1]), b], 0.17, 3, { ...SKEL, id: m.id() });
}
// ступня живого: [z, полширины, верх] — по кольцам; обломок щиколотки, в нём штырь
const LAST = { poulaine: [[-1.25, 0.42, 1.1], [-0.6, 0.66, 1.9], [0.8, 0.78, 1.2], [2.3, 0.72, 0.66], [5.4, 0.07, 0.2]], sandal: [[-1.2, 0.4, 0.9], [-0.6, 0.62, 1.8], [0.7, 0.68, 1.1], [1.9, 0.84, 0.6], [2.6, 0.66, 0.34]], hem: [[-1, 0.3, 0.7], [0.6, 0.6, 0.9], [1.9, 0.56, 0.5], [2.8, 0.2, 0.26]], child: [[-0.8, 0.4, 0.8], [-0.3, 0.56, 1.3], [0.6, 0.6, 0.8], [1.4, 0.66, 0.46], [1.9, 0.5, 0.26]] }, SKIN = { poulaine: 0.56, sandal: 0.66, hem: 0.56, child: 0.74 };
export function shoe(m, kind, d, th, seed = 1) {
  const k = kind === 'child' ? 0.74 : 1, q0 = heel(th), q = p => q0(p.map(c => c / k)).map(c => c * k), pou = kind === 'poulaine', tone = SKIN[kind];
  m.loft(LAST[kind].map(([z, w, h], i) => [[0, 1], [0.9, 0.7], [0.96, 0], [-0.96, 0], [-0.9, 0.7]].map(([x, y]) => q([x * w + (pou ? 0 : 0.12 * d * Math.max(0, z)), y * h + (pou && i === 4 ? 1 : 0), z]))), { ...T(tone), cap: 'ab' }); if (kind === 'hem') return;
  const a = q([0, 1.5 * k, -0.55 * k]), r = 0.58 * k + 0.1, h = 0.1 + 0.55 * roll(seed, 71), at = (i, u) => { const b = i / 6 * TAU; return [a[0] + Math.sin(b) * r, a[1] - 0.5 + u * (0.5 + h + 0.3 * Math.sin(b + seed) + 0.25 * (roll(seed, 72 + i) - 0.5)), a[2] + Math.cos(b) * r - 0.25 * th * u]; };
  m.loft([0, 1].map(u => Array.from({ length: 6 }, (_, i) => at(i, u))), T(tone + 0.04)); m.poly(Array.from({ length: 6 }, (_, i) => at(i, 1)), CUTS(0.1)); const t = add(a, [0, h - 0.2, -0.25 * th]); m.tube([t, add(t, [0.3 * d, 1 + 0.4 * roll(seed, 73), 0.1])], 0.13, 3, IRONS);
}
// от дамы остался край платья — волной, обломан
function hem(m) { const N = 13, P = (k, y) => { const a = mix(-2.5, 1.9, k / (N - 1)), w = (1 + (k % 2 ? 0.14 : -0.1)) * (1 - 0.06 * y); return [Math.sin(a) * 1.8 * w, y, Math.cos(a) * 2.5 * w - 0.5]; }, top = k => 1.5 + 2.1 * roll(k, 81) * Math.sin(Math.PI * (k + 1) / (N + 1)); m.loft([0, 1].map(u => Array.from({ length: N }, (_, k) => P(k, top(k) * u))), { ...T(0.6), open: true, hatch: 'along' }); }
export function dancers(m, near, who = () => true) { DANCE.forEach((q, i) => { if (who(q)) onRim(m, q.at, () => { if (q.kind === 'hem' && !near) hem(m); q.feet.forEach(([d, x, z, yaw, th], j) => { m.push().move(x, 0, z).rotY(yaw); if (q.kind === 'bone') boneFoot(m, d, th, near, 0.9 + 1.1 * roll(i * 3 + j, 74)); else if (!near) shoe(m, q.kind, d, th, i * 3 + j); else shod(m, q.kind, d, th); m.pop(); }); }); }); }
// вблизи: ремни и пальцы
function shod(m, kind, d, th) {
  const k = kind === 'child' ? 0.74 : 1, q0 = heel(th), q = p => q0(p.map(c => c / k)).map(c => c * k), o = T(0.18, { id: m.id() }), band = (z, w, h) => { const P = [[-w, 0.1], [-w * 0.96, h * 0.74], [0, h * 1.04], [w * 0.96, h * 0.74], [w, 0.1]], f = (p, s) => q([p[0] * 1.06 + (kind === 'poulaine' ? 0 : 0.12 * d * Math.max(0, z)), p[1] + 0.04, z + s]); for (let i = 0; i < 4; i++) m.quad(f(P[i], 0.13), f(P[i + 1], 0.13), f(P[i + 1], -0.13), f(P[i], -0.13), o); };
  if (kind === 'poulaine') { band(0.1, 0.74, 1.6); for (let i = 0; i < 3; i++) { const z = 1.1 + i * 0.5, h = 1.16 - i * 0.2; m.quad(q([-0.32, h, z]), q([-0.32, h, z + 0.14]), q([0.3, h - 0.03, z + 0.4]), q([0.3, h - 0.03, z + 0.26]), o); } } if (kind === 'sandal') { band(0.9, 0.7, 1.06); band(1.7, 0.82, 0.74); band(-0.5, 0.64, 1.74); }
  if (kind === 'sandal' || kind === 'child') for (let i = 0; i < 4; i++) { const x = ((-0.62 + i * 0.38) * d + 0.3 * d) * k, z = (1.95 - i * 0.16) * k, e = 0.05; m.quad(q([x - e, 0.62 * k, z]), q([x + e, 0.62 * k, z]), q([x + e, 0.06, z + 0.66 * k]), q([x - e, 0.06, z + 0.66 * k]), o); }
}

// ── ДОКТОР ── крысиный скелет сидит спиной к борту — у того места, где за стеной лежит голова. Шапочка — сплошной костью: ночью белеет одна она
export const DOC = { A: 72, R: 34.2, S: 1.36 }; const SPINE = [[0, 0.75, -0.5], [0, 1.8, -0.95], [0, 2.9, -0.85], [0, 3.75, -0.25], [0, 4.1, 0.35]];
const disc = (c, n, r, k) => { const N = unit(n), u = unit(cross(Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], N)), v = cross(N, u); return Array.from({ length: k }, (_, i) => { const a = i / k * TAU; return c.map((q, j) => q + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * r + N[j] * 0.02); }); };
export function capForm(m) { const o = { ...BONE, code: C.BONE, tone: 1 }; m.lathe([[0.64, 0], [0.84, 0.9]], 9, { ...o, smooth: true }); m.poly(m.ring(9, 0.9, 0.84), { ...o, id: m.id() }); const r = { ...RED_S, id: m.id() }, at = (x, y) => [x, y, 0.69 + 0.2 * y]; m.quad(at(-0.32, 0.36), at(0.32, 0.36), at(0.32, 0.56), at(-0.32, 0.56), r); m.quad(at(-0.1, 0.14), at(0.1, 0.14), at(0.1, 0.78), at(-0.1, 0.78), r); }
function doctor(m, g, near) {
  const a = DOC.A * DEG, x = Math.sin(a) * DOC.R, z = Math.cos(a) * DOC.R, o = T(0.66), rib = (t0, w) => { const i = t0 * 4, j = Math.min(3, Math.floor(i)), c = mix3(SPINE[j], SPINE[j + 1], i - j); m.tube(Array.from({ length: 6 }, (_, k) => { const t = -2.4 + 4.8 * k / 5; return [Math.sin(t) * w, c[1] - 0.12 - 0.3 * (1 - Math.cos(t)) * 0.5, c[2] + 0.66 + 0.7 * -Math.cos(t)]; }).map(p => [p[0], p[1], 2 * (c[2] + 0.5) - p[2]]), 0.09, 3, { ...o, id: m.id() }); };
  m.push().move(x, Math.max(g(x, z), g(x + 1.5, z)), z).rotY(a - 0.42).scale(DOC.S);
  if (near) {
    for (const d of [-1, 1]) { m.tube([[d * 0.5, 0.8, -0.3], [d * 1.1, 1.85, 1.1], [d * 0.9, 0.25, 0.55], [d * 0.95, 0.1, 1.9]], 0.16, 3, o); m.tube([[d * 0.45, 3.4, -0.3], [d * 0.85, 2.4, 0.35], [d * 0.3, 2.3, 1.25]], 0.13, 3, o); m.poly(disc([d * 0.56, 4.56, 1.0], [d, 0.1, 0.35], 0.24, 6), { ...SHADE, id: m.id() }); } m.tube([[0, 0.5, -0.7], [-1.2, 0.18, -1.1], [-2.5, 0.14, 0], [-2.8, 0.12, 1.5], [-1.9, 0.12, 2.8], [-0.8, 0.1, 3]], u => 0.18 - 0.13 * u, 3, o);
    for (let i = 1; i < 8; i++) { const u = i / 8 * 4, j = Math.min(3, Math.floor(u)); m.push().move(...mix3(SPINE[j], SPINE[j + 1], u - j)).lathe([[0, -0.15], [0.33, 0], [0, 0.15]], 4, { ...T(0.8), id: m.id() }).pop(); } rib(0.34, 0.74); rib(0.58, 0.86); rib(0.82, 0.6);
    for (const d of [-0.1, 0.1]) m.box(d - 0.08, 3.5, 2.2, d + 0.08, 3.95, 2.36, { ...BONE, skip: 'bu' }); for (const d of [-1, 1]) for (let i = -1; i < 2; i++) m.tube([[d * 0.95 + i * 0.1, 0.12, 1.85], [d * 0.95 + i * 0.3, 0.08, 2.5]], 0.07, 3, T(0.74)); m.pop(); return;
  }
  m.tube(SPINE, u => 0.26 - 0.06 * u, 4, o); m.push().move(0, 0.75, -0.3).rotX(0.5).lathe([[0.1, -0.5], [0.66, 0], [0.1, 0.6]], 6, { sz: 0.7, ...o, id: m.id() }).pop(); rib(0.46, 0.88); rib(0.7, 0.76);
  m.loft([[0.1, 4.25, 0.5, 0.45], [0.7, 4.5, 0.64, 0.62], [1.5, 4.25, 0.42, 0.42], [2.35, 4.0, 0.2, 0.2]].map(([zz, yy, w, h]) => Array.from({ length: 6 }, (_, k) => { const t = k / 6 * TAU; return [Math.sin(t) * w, yy + Math.cos(t) * h, zz]; })), { ...T(0.74), cap: 'ab' });
  m.push().move(0, 4.95, 0.42).rotX(-0.24).rotZ(0.13); capForm(m); m.pop(); m.pop();
}

// ── МОНЕТЫ ── «лежат лицом вверх»: прежние четырнадцать и брошенные (до сорока); где лежит крыло — не ложатся
const FIXED = Array.from({ length: 14 }, (_, k) => { const a = hh(k, 5, 5) * TAU, r = 13 + hh(k, 6, 5) * 3; return [Math.sin(a) * r, Math.cos(a) * r]; }), WING = { A: 116, R: 23.6 }, underWing = (x, z) => Math.abs(angle(Math.atan2(x, z) - WING.A * DEG)) < 0.5 && Math.hypot(x, z) > 11.6;
// монета: кружок, на нём профиль
const coin = (m, o, face) => { m.poly(m.ring(8, 0.09, 0.42), o); if (face) m.poly([[-0.14, 0.11, 0.24], [0.12, 0.11, 0.2], [0.1, 0.11, 0.06], [0.2, 0.11, -0.02], [0.1, 0.11, -0.1], [0.06, 0.11, -0.26], [-0.16, 0.11, -0.22], [-0.2, 0.11, 0]], { ...T(0.3), id: o.id }); };
let SPOTS = null;
export function fountainCoinSpots() {
  if (SPOTS) return SPOTS; const old = FIXED.map(([x, z]) => [x, z + FO.Z]), out = [];
  for (let i = 0; i < COINS_SHOWN; i++) { let s = null; for (let salt = 0; salt < 80 && !s; salt++) { const c = coinSpot(i, salt); if (!underWing(c[0], c[1] - FO.Z) && [...old, ...out].every(([x, z]) => Math.hypot(c[0] - x, c[1] - z) >= 1.2)) s = c; } out.push(s || coinSpot(i, 0)); }
  return (SPOTS = out);
}

// ── НЕПОДВИЖНОЕ ──
const ground = g => (x, z) => g(x / FO.K, z / FO.K + FO.Z) * FO.K;
export function buildFountain(m, g = () => 0) {
  inBowl(m, () => { bowl(m); pedestalForm(m); m.push().move(0, FO.BASE, 0); angelForm(m); m.pop(); dancers(m, false); doctor(m, ground(g), false); }); m.push().move(0, 0, FO.Z); TOWN_INK.fountain(m); m.pop(); return m;
}

// ── ВБЛИЗИ ── (o.close): крыло у края жижи, монеты, очередь мелом, кости, ремни, швы, скобы и лицо под гладью
// лицо — в своих осях: u вправо, v к темени, высота — в полный рост; дует, как ветер на старой карте: щёки надуты, губы трубочкой, веки закрыты
const HEAD = { TURN: -0.3, MOUTH: -0.86 };
export function faceAt(u, v) {
  const G = (x, s) => Math.exp(-((x / s) ** 2)), a = Math.abs(u), base = 1.5 * Math.sqrt(Math.max(0, 1 - (u / 1.56) ** 2 - ((v - 0.1) / 2.2) ** 2)), nose = 0.66 * G(u, 0.21) * smooth((0.72 - v) / 1) * smooth((v + 0.5) / 0.14), r = Math.hypot(u, (v - HEAD.MOUTH) * 1.1);
  return base + 0.2 * G(v - 0.56, 0.16) * G(a - 0.62, 0.46) - 0.36 * G(v - 0.26, 0.2) * G(a - 0.6, 0.32) + 0.24 * G(v - 0.18, 0.13) * G(a - 0.6, 0.27) + nose + 0.2 * G(a - 0.22, 0.13) * G(v + 0.38, 0.13) + 0.5 * G(a - 0.86, 0.38) * G(v + 0.66, 0.42) + 0.34 * G(r - 0.27, 0.11) - 0.5 * G(r, 0.15) + 0.28 * G(u, 0.36) * G(v + 1.56, 0.24);
}
// точка головы: [u, v] → чаша. Темя — к середине: от борта видно не вверх ногами. q — { K, LONG, D — сколько рельефа осталось, CUT — что ушло под гладь }
const fa = Math.atan2(FO.FACE[0], FO.FACE[1]) + Math.PI + HEAD.TURN, UNDER = { K: 1.3, LONG: 1.3, D: 0.04, CUT: 0, tone: 0.56 }, ABOVE = { K: 1.42, LONG: 1.24, D: 0.42, CUT: 0.16, tone: 0.82 };
const onFace = (u, v, q = UNDER, up = 0) => { const V = v * q.LONG; return [FO.FACE[0] + (Math.sin(fa) * V - Math.cos(fa) * u) * q.K, FO.POOL + 0.03 + up + (q.D * faceAt(u, v) - q.CUT) * q.K, FO.FACE[1] + (Math.cos(fa) * V + Math.sin(fa) * u) * q.K]; };
export const MOUTH = (() => { const p = onFace(0, HEAD.MOUTH); return [p[0], FO.POOL, p[2]]; })();
export function faceForm(m, { out = false } = {}) {
  const q = out ? ABOVE : UNDER, n = 10, k = 12, e = 0.04, W = n + 1, P = [], skin = [q.tone, C.GROUND, 0, out ? 0.05 : 0.2], dark = { ...SHADE, id: 0 };
  for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) { const v = mix(-2.05, 2.25, j / k), w = 1.56 * Math.sqrt(Math.max(0, 1 - ((v - 0.1) / 2.2) ** 2)), u = w * (2 * i / n - 1), hu = (faceAt(u + e, v) - faceAt(u - e, v)) / (2 * e), hv = (faceAt(u, v + e) - faceAt(u, v - e)) / (2 * e); P.push(m.vert(m.V(...onFace(u, v, q)), m.D(Math.cos(fa) * hu - Math.sin(fa) * hv, 1.6, -Math.sin(fa) * hu - Math.cos(fa) * hv), skin)); }
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = P[j * W + i]; m.i.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  // резец: веки, брови, нос, губы трубочкой, надутые щёки — крупно: гладь съедает тонкое
  const line = (L, w, up = 0.06) => { const A = L.map(([u, v]) => onFace(u, v, q, up)); for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = -(b[2] - a[2]) / l * w, z = (b[0] - a[0]) / l * w; m.quad([a[0] - x, a[1], a[2] - z], [b[0] - x, b[1], b[2] - z], [b[0] + x, b[1], b[2] + z], [a[0] + x, a[1], a[2] + z], dark); } }, arc = (x, y, rx, ry, a0, a1, c) => Array.from({ length: c + 1 }, (_, i) => { const a = mix(a0, a1, i / c); return [x + Math.sin(a) * rx, y + Math.cos(a) * ry]; }), disc7 = (x, y, r, up, o) => m.poly(Array.from({ length: 7 }, (_, i) => onFace(x + Math.sin(i / 7 * TAU) * r, y + Math.cos(i / 7 * TAU) * r, q, up)), o);
  for (const s of [-1, 1]) { line(arc(s * 0.64, 0.36, 0.38, 0.26, Math.PI * 0.55, Math.PI * 1.45, 4), 0.105); for (const x of [-0.24, 0, 0.24]) line([[s * (0.64 + x), 0.12 + Math.abs(x) * 0.3], [s * (0.64 + x * 1.4), -0.08 + Math.abs(x) * 0.3]], 0.045); line(arc(s * 0.66, 0.5, 0.52, 0.5, -0.9, 0.9, 4), 0.08); line(arc(s * 0.9, -0.66, 0.44, 0.5, s * 0.5, s * 2.7, 4), 0.068); }
  line([[-0.12, 0.62], [-0.17, -0.1], [-0.36, -0.36], [-0.2, -0.52], [0, -0.44], [0.2, -0.52], [0.36, -0.36]], 0.068); disc7(0, HEAD.MOUTH, 0.23, 0.09, dark); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; line([[Math.sin(a) * 0.36, HEAD.MOUTH + Math.cos(a) * 0.33], [Math.sin(a) * 0.5, HEAD.MOUTH + Math.cos(a) * 0.46]], 0.038); }
  // локоны венком; после огня по лбу — трещина
  for (let i = 0; i < 9; i++) { const a = mix(-2.1, 2.1, i / 8), c = [Math.sin(a) * 1.78, 0.12 + Math.cos(a) * 2.42], f = i % 2 ? 1 : -1, r = 0.5 + 0.1 * roll(i, 96), up = out ? 0.24 : 0.04; disc7(...c, r, up, { tone: out ? 0.4 : 0.5, code: C.GROUND, emis: out ? 0.03 : 0.1, id: 0 }); line(Array.from({ length: 7 }, (_, t) => { const b = a + f * t * 1.15, l = r * (0.92 - 0.13 * t); return [c[0] + Math.sin(b) * l, c[1] + Math.cos(b) * l]; }), 0.075, up + 0.02); }
  if (out) line([[0.5, 2.1], [0.62, 1.6], [0.42, 1.3], [0.7, 0.9], [1.1, 0.72], [1.06, 0.3], [1.4, 0]], 0.05);
}
// черта мелом по земле: x — вдоль круга, y — к чаше
function chalk(m, G, a0, P, w, o) { const at = ([x, y]) => { const a = a0 + x / 37.1, r = 37.1 - y, X = Math.sin(a) * r, Z = Math.cos(a) * r; return [X, G(X, Z) + 0.18, Z]; }; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; m.quad(at([a[0] - nx, a[1] - ny]), at([b[0] - nx, b[1] - ny]), at([b[0] + nx, b[1] + ny]), at([a[0] + nx, a[1] + ny]), o); } }
function queue(m, G) {
  const o = T(0.92, { emis: 0.03, id: m.id() }), N = 21, n = 32; for (let k = 0; k < n; k++) chalk(m, G, k / n * TAU, [[0, 0.12 * Math.sin(k * 1.9)], [TAU * 37.1 / n * (hh(k, 7, 3) < 0.16 ? 0.7 : 1.01), 0.12 * Math.sin((k + 1) * 1.9)]], 0.17, o);
  // человечки: друг за другом, круг замкнут; у кого сумка, у кого трость, одного ведут за руку
  for (let k = 0; k < N; k++) { const a = (k + 0.3 * (roll(k, 91) - 0.5)) / N * TAU, s = 0.86 + 0.3 * roll(k, 92), q = L => chalk(m, G, a, L.map(([x, y]) => [x * s, y * s]), 0.13, o), v = k % 5; q([[-0.5, 0.1], [0, 1.3], [0.55, 0.1]]); q([[0, 1.3], [0.05, 2.45]]); q([[-0.5, 1.45], [0.05, 2.2], [0.55, 1.5]]); if (v === 1) q([[0.55, 1.5], [0.95, 0.1]]); q(Array.from({ length: 6 }, (_, i) => [0.08 + Math.sin(i / 5 * TAU) * 0.44, 2.95 + Math.cos(i / 5 * TAU) * 0.48]));
    if (v === 2) q([[-0.5, 1.45], [-0.85, 1.3], [-0.85, 0.7], [-0.25, 0.7], [-0.25, 1.3], [-0.5, 1.45]]); if (v === 4) { q([[1.25, 0.1], [1.45, 0.8], [1.5, 1.45]]); q([[1.45, 0.8], [1.68, 0.1]]); q([[0.55, 1.5], [1.45, 1.1]]); } }
}
// отбитое крыло: у края жижи, чистое
export function lostWing(m, cover = true) { const a = WING.A * DEG; m.push().move(Math.sin(a) * WING.R, FO.DRY + 1, Math.cos(a) * WING.R).rotY(a).rotX(-Math.PI / 2 + 0.1).rotZ(Math.PI + 0.12).scale(0.72).move(-8.4, -11.4, 0.8); wingForm(m, 1, { from: 0.42, tone: 0.72, cover }); m.pop(); }
function near(m, g) {
  const G = ground(g);
  inBowl(m, () => {
    dancers(m, true); doctor(m, G, true); faceForm(m); queue(m, G);
    lostWing(m);
    // мокрая кромка, швы дна, ряска по глади; трещина и скобы
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = a + TAU / 24, p = poolAt(a), q = poolAt(b), w = 1.05 + 0.04 * Math.sin(k * 2.3); m.quad([p[0] * w, FO.DRY + 0.06, p[1] * w], [q[0] * w, FO.DRY + 0.06, q[1] * w], [q[0], FO.POOL - 0.02, q[1]], [p[0], FO.POOL - 0.02, p[1]], MAT(0.1, 0.002)); }
    for (let k = 0; k < 12; k++) { const a = (k * 30 + 9) * DEG, p = polar(a, FO.IN, 0), q = polar(a, 18.4, 0), s = [Math.cos(a) * 0.1, -Math.sin(a) * 0.1]; m.quad([p[0] - s[0], FO.DRY + 0.04, p[2] - s[1]], [q[0] - s[0], FO.DRY + 0.04, q[2] - s[1]], [q[0] + s[0], FO.DRY + 0.04, q[2] + s[1]], [p[0] + s[0], FO.DRY + 0.04, p[2] + s[1]], MAT(0.05, 0)); }
    for (let k = 0; k < 34; k++) { const a = roll(k, 101) * TAU, e = poolAt(a), u = 0.56 + 0.4 * Math.sqrt(roll(k, 102)), x = e[0] * u, z = e[1] * u; if (Math.hypot(x - FO.FACE[0], z - FO.FACE[1]) < 5.4 || (Math.abs(x) < 9.6 && Math.abs(z) < 9.6)) continue; weed(m, x, z, 0.5 + 0.9 * roll(k, 103), k); }
    const on = (a, j, e = 0.05) => { const [r0, y0] = PROFILE[Math.floor(j)], [r1, y1] = PROFILE[Math.ceil(j)], t = j - Math.floor(j); return polar(a, mix(r0, r1, t) + (j > 7 ? -e : e), mix(y0, y1, t) + (j > 5.9 && j < 7.1 ? e : 0)); };
    for (const [deg, w] of [[126, 0.2], [234, 0.09], [288, 0.09]]) { const id = m.id(), J = [1.4, 2, 2.3, 2.6, 3, 4, 5, 6, 6.35, 6.7, 7, 7.5, 7.95], A = J.map((_, i) => deg * DEG + 0.02 * (roll(i, deg) - 0.5) * (w > 0.1 ? 2 : 1)); for (let i = 0; i + 1 < J.length; i++) { const e = w / 30 * (0.5 + roll(i, deg + 3)), f = w / 30 * (0.5 + roll(i + 1, deg + 3)); m.quad(on(A[i] - e, J[i]), on(A[i] + e, J[i]), on(A[i + 1] + f, J[i + 1]), on(A[i + 1] - f, J[i + 1]), { ...SHADE, id }); } }
    for (const [deg, j] of [[234, 6.5], [288, 2.5], [126, 6.5]]) { const o = T(0.16, { id: m.id() }), a = deg * DEG, P = [-0.075, -0.07, 0.07, 0.075].map((d, i) => on(a + d, j, i % 3 ? 0.34 : -0.1)); m.tube([P[0], P[1], P[2], P[3]], 0.24, 4, o); }
  });
  // монеты
  m.push().move(0, 0, FO.Z); { const o = T(0.8, { id: m.id() }); for (const [x, z] of FIXED) if (!underWing(x, z)) { m.push().move(x, 2.02, z).rotY(x * 3); coin(m, o, true); m.pop(); } } m.pop();
}
// листок ряски: пятно без контура
const weed = (m, x, z, r, s, y = FO.POOL + 0.06, tone = 0.2 + 0.22 * roll(s, 104)) => m.poly(Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU + s, q = r * (0.7 + 0.5 * roll(s * 5 + i, 105)); return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; }), MAT(tone));
export const FOUNTAIN_CLOSE = { r: 170, build: near };

// ── ЖИВОЕ ── пузырь раз в полминуты — изо рта; в дождь — капля с раструба; ряска над лицом; брошенные монеты
export const BUB = { PER: 1800, AT: 260, GROW: 84, RING: 90 }, DROP = { PER: 1.6, FALL: 0.81 };
export function fountainBubble(tk) { const t = Math.max(0, tk) % BUB.PER - BUB.AT; if (t < 0 || t >= BUB.GROW + BUB.RING) return null; const k = Math.min(1, t / BUB.GROW); return { x: MOUTH[0] / FO.K, y: FO.POOL / FO.K, z: MOUTH[2] / FO.K + FO.Z, r: 0.14 + 0.5 * k * k, pop: t >= BUB.GROW, ring: Math.max(0, (t - BUB.GROW) / BUB.RING) }; }
// D — та самая нота, которой у церкви нет (q_church.js)
const POP = [0.5, b => b.drops(1, 1, 293.7, 293.7, 0.01).hit(0.3, [[293.7, 1, 0.12], [587, 0.3, 0.06]], 6).drops(0.35, 3, 640, 1100, 0.07, 0.03)], PLIP = [0.4, b => b.drops(1, 1, 880, 880, 0.01).hit(0.2, [[880, 1, 0.1], [1764, 0.3, 0.05]], 1.6).drops(0.25, 2, 1300, 2100, 0.05, 0.02)];
const ripple = (m, x, z, r, w, k) => { if (k <= 0.02) return; const n = 12, y = FO.POOL + 0.09; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + TAU / n * 0.86, P = (t, q) => [x + Math.sin(t) * q, y, z + Math.cos(t) * q]; m.quad(P(a, r), P(b, r), P(b, Math.max(0, r - w)), P(a, Math.max(0, r - w)), MAT(0.3, 0.55 * k)); } };
export function liveFountain(m, tk, E = {}, g = () => 0, mem = {}) {
  void g; const t = tk / 60, ex = (E.x ?? 0) * FO.K, ez = ((E.z ?? 60) - FO.Z) * FO.K, D = Math.hypot(ex, ez), dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; thrown(m, E); if (D > 190) return;
  const by = Math.hypot(ex - FO.FACE[0], ez - FO.FACE[1]), here = by < 36 && (E.still ?? 0) > 0.7; mem.o = cl((mem.o ?? 0) + (here ? dt / 5 : -dt / 8)); const o = smooth(mem.o), rain = AIR.rain, dry = AIR.noon > 0.4, [fx, fz] = FO.FACE, b = fountainBubble(tk);
  inBowl(m, () => {
    // ряска: сошлась над лицом; постоял — расходится
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, r0 = 3.5 * Math.sqrt((i + 0.4) / 46), r = mix(r0, 3.5 + 1.5 * (i / 46), o), s = E.calm ? 0 : 0.14, x = fx + Math.sin(a) * r + s * Math.sin(t * 0.5 + i) + 0.7 * (E.wx || 0), z = fz + Math.cos(a) * r + s * Math.cos(t * 0.43 + i * 1.7), e = poolAt(Math.atan2(x, z)), q = Math.min(1, 0.95 * Math.hypot(...e) / (Math.hypot(x, z) || 1)); weed(m, x * q, z * q, 0.5 + 0.32 * roll(i, 111), i + 50, FO.POOL + 0.1 + 0.002 * i); }
    if (b) { const [x, , z] = MOUTH; if (b.pop) ripple(m, x, z, 0.9 + 3.4 * b.ring, 0.34, 1 - b.ring); else { const r = b.r * FO.K * (1 + 0.04 * Math.sin(tk * 0.5)), o = { ...BONE, code: C.BONE, tone: 1, id: m.id() }, P = (a, h) => [x + Math.sin(a) * r * Math.cos(h), FO.POOL + 0.12 + r * Math.sin(h), z + Math.cos(a) * r * Math.cos(h)], band = (a0, a1, h, w, n) => { for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), c = mix(a0, a1, (i + 1) / n); m.quad(P(a, h - w), P(c, h - w), P(c, h + w), P(a, h + w), o); } }; band(0, TAU, 0.05, 0.05, 14); band(fa + 2.2, fa + 3.6, 0.85, 0.13, 3); band(fa - 0.5, fa + 0.1, 0.45, 0.07, 2); } }
    if (b && b.pop && !mem.pop && !E.seam && dt) sound(E, 'qf-pop', POP, MOUTH[0] / FO.K, MOUTH[2] / FO.K + FO.Z, { R: 95, lv: 0.085 }); mem.pop = !!(b && b.pop);
    // капля — только в дождь: копится на краю раструба, падает, круг. В сушь каплет довольно и у соседей
    if (rain <= 0.1 || dry) mem.n = undefined; else { const P = DROP.PER, u = t % P, n = Math.floor(t / P), L = HORN_LIP, H = L[1] - FO.POOL, x = L[0], z = L[2], bead = (y, r) => m.push().move(x, y, z).lathe([[0, -r], [r, 0], [0, r * 1.9]], 5, { smooth: true, ...BONE, code: C.BONE, tone: 1, id: m.id() }).pop(), fall = P - DROP.FALL;
      if (u > fall) bead(L[1] - H * ((u - fall) / DROP.FALL) ** 2, 0.17); else if (u > fall - 2) bead(L[1] - 0.14, 0.17 * smooth((u - fall + 2) / 2)); if (u < 1.3) ripple(m, x, z, 0.3 + 2.1 * u, 0.22, 1 - u / 1.3); if (mem.n !== undefined && n !== mem.n && dt && !E.seam) sound(E, 'qf-plip', PLIP, x / FO.K, z / FO.K + FO.Z, { R: 75, lv: 0.05, rate: 0.96 + 0.08 * roll(n % 97, 5) }); mem.n = n; }
    if (rain > 0.05) for (let i = 0; i < 9; i++) { const P = 0.9 + 0.5 * roll(i, 121), c = AIR.t / P + roll(i, 122), k = Math.floor(c), u = c - k; if (roll(i + k * 9, 123) > 0.3 + 0.7 * rain) continue; const a = roll(i, k % 251 + 124) * TAU, e = poolAt(a), q = 0.5 + 0.46 * roll(k % 241, i + 125); if (Math.abs(e[0] * q) < 9.4 && Math.abs(e[1] * q) < 9.4) continue; ripple(m, e[0] * q, e[1] * q, 0.2 + 1.5 * u, 0.2, 1 - u); }
  });
}
// брошенные монеты (дело «МОНЕТА», deeds.js): лежат все; последняя летит от руки, крутится на ребре и ложится (deedfx.js coinAt — в такт со звоном, undersound.js coin)
const segNear = (ax, az, bx, bz, px, pz) => { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, k = cl(((px - ax) * vx + (pz - az) * vz) / L); return Math.hypot(ax + vx * k - px, az + vz * k - pz); };
function thrown(m, E) {
  const n = Math.min(E.done || 0, COINS_SHOWN); if (!n) return; const ink = T(0.8, { id: m.id() }), c = coinAt(E.deed), busy = c && E.deed < COIN.FALL + COIN.SPIN, S = fountainCoinSpots();
  for (let i = 0; i < n; i++) { const [x, z, rot] = S[i]; if (i < n - 1 || !busy) { m.push().move(x, 2, z).rotY(rot); coin(m, ink); m.pop(); continue; }
    if (c.fly) { const ax = E.x ?? x, az = E.z ?? z + 30, da = Math.hypot(ax, az - FO.Z) || 1, sx = ax / da * 21, sz = FO.Z + (az - FO.Z) / da * 21, u = c.u, over = segNear(sx, sz, x, z, 0, FO.Z) < 6, top = over ? 46 : 9; m.push().move(mix(sx, x, u), mix(8, 2.1, u) + Math.sin(Math.PI * u) * (top - 5), mix(sz, z, u)).rotY(c.spin).rotZ(c.tilt); } else m.push().move(x, 2.02 + 0.4 * Math.sin(c.tilt), z).rotY(rot + c.spin).rotZ(c.tilt); coin(m, ink); m.pop(); }
}
