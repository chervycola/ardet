// ═══════════════════════════════════════
// КТО ВИДЕЛ, УБЕГАЛ — путь «Рай», станция «Кто видел, убегал» (кольцо 3, равнина, Новгород, 1347). Замысел — weave/LINKS.md; общее для дорог — roadkit.js
//   Как было: архиепископ Василий Калика пишет тверскому владыке, что рай на земле цел и новгородцы его видели. Моислава с сыном Иаковом носило по морю на трёх юмах, одна погибла, две
//   принесло к высоким горам. На горе — Деисус, «написан лазорем чюдным», не человеческими руками; свет ярче солнца, а солнца нет; и за горой веселье. Послали одного наверх по шегле: всплеснул руками,
//   засмеялся и убежал. Послали другого, с уговором вернуться и рассказать, — и он так же. Третьему привязали верёвку к ноге; он тоже всплеснул руками и побежал, верёвку забыл. Сдёрнули — мёртв. «А тех мужей и нынеча дети
//   и внучата добры-здоровы» (Послание Василия Новгородского Феодору Тверскому о рае, Библиотека литературы Древней Руси, т. 6 — azbyka.ru/otechnik/Istorija_Tserkvi/biblioteka-literatury-drevnej-rusi-tom-6/2;
//   lib.pushkinskijdom.ru, tabid=4972). «Шегла» там — «длинное бревно с глубокими зарубками, используется как лестница, сходни» (примечание Н. С. Демковой); она же и мачта. Пословица осталась: «Новгородский рай нашёл».
//   Что видно: гора плитами, как их писали на иконах того века, верх каждой светлый; над краем сияние; к стене прислонена щегла с зарубками, у её ноги — кол, бухта верёвки и петля. Наверху двое смеются и бьют в ладоши:
//   раз-два, раз-два — и третья доля пустая. По стене, если присмотреться, — трое: жилы в камне, голубые. Это краска подлинника (rainfall.js BLUE): первый дождь, карандаш листа — и здесь, на земле.
//   Что случается — F у щеглы: нога в петлю, и вверх, рука за рукой. Держишь «назад» — слезаешь. Край позади — и весь кадр бумага, больше ничего. Хлопает один, хлопает другой, третью долю хлопаешь ты, и на каждый хлопок бумага вздрагивает —
//   и верёвка кончилась. Лежишь под горой, на ноге петля. Живой. Ты и был третий: кто послал, спрашивать не у кого — верёвка сама короче рая. «Меньше движения» — без рывка: лист тает, стоишь внизу.
//   Верёвка так и остаётся сброшенной — в его браузере. В пожаре щегла, кол и верёвка сгорают, гора стоит в копоти, а сияние и веселье — на месте: лезть больше не по чему.
//   Наше: степь вместо моря, гора в сто единиц, верёвка в длину щеглы, петля вместо узла; что третий жив. Рук не показываем: только звук.
// Свои оси: +z — лицо горы, к идущему из городка; +x — вправо, к щегле; ноль — середина горы на земле. В мире повёрнуто на TURN.
// ═══════════════════════════════════════
import * as OSND from './oversound.js';
import { ready } from './undersound.js';
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, hear } from './roadkit.js';
import { aimBy } from './ride.js';
import { woodMark } from './matter_wood.js';
import { AIR } from './skyair.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
export const SH = { AT: [17660, 8940], TURN: -0.44, RIM: 101 };                             // RIM — край горы над щеглой. Место — рядом с острогом, где сидел Аввакум (ar_67), а не перед ним: с дороги его башня и надпись открыты. Курган, что здесь был, — внутри горы
const cT = Math.cos(SH.TURN), sT = Math.sin(SH.TURN), rimAt = x => SH.RIM - 0.05 * (x - 2);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];      // свои оси → мир от подошвы, и обратно
const land = g => (x, z) => g(...out(x, z)), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ── ГОРА ── не с натуры, а как её писали в Новгороде того века: иконные горки — плиты, все клонятся к середине, верх каждой стёсан наискось и светлый, по краям лещадки — ступени под нож.
// плита: очерк понизу [[x, z], …], низ, верх, на сколько уходит вбок за единицу роста, во сколько раз верх уже, скат верха [по x, по z], тон
const rect = (x0, x1, z0, z1, b = 5, s = 1) => { const r = i => 1 + 0.5 * (roll(i, s) - 0.5); return [[x0 + b * r(1), z1], [x1 - b * r(2), z1], [x1, z1 - b * r(3)], [x1, z0 + b * r(4)], [x1 - b * r(5), z0], [x0 + b * r(6), z0], [x0, z0 + b * r(7)], [x0, z1 - b * r(8)]]; };
const MASS = [
  { P: rect(-36, 40, -34, 34, 6, 3), y0: 13, y1: SH.RIM, lean: [0, -0.07], k: 0.97, cut: [-0.05, 0], tone: 0.46, light: true },
  { P: rect(-68, -28, -38, 24, 9, 5), y0: 15, y1: 128, lean: [0.15, -0.06], k: 0.46, cut: [-0.35, -1.0], tone: 0.42 },
  { P: rect(-90, -60, -24, 16, 7, 7), y0: 13, y1: 78, lean: [0.24, -0.05], k: 0.55, cut: [-0.2, -0.9], tone: 0.4 },
  { P: rect(34, 72, -40, 18, 8, 9), y0: 14, y1: 80, lean: [-0.16, -0.07], k: 0.55, cut: [0.35, -0.95], tone: 0.4 },
  { P: rect(64, 94, -28, 6, 7, 11), y0: 12, y1: 47, lean: [-0.26, -0.04], k: 0.6, cut: [0.2, -0.9], tone: 0.42 },
  { P: rect(-20, 38, -66, -30, 9, 13), y0: 12, y1: 120, lean: [-0.05, 0.1], k: 0.52, cut: [0.15, -0.8], tone: 0.36 },
];
const middle = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
const topOf = ({ P, y0, y1, lean, k, cut }) => { const [cx, cz] = middle(P), h = y1 - y0; return P.map(([x, z]) => { const X = cx + (x - cx) * k, Z = cz + (z - cz) * k; return [X + lean[0] * h, y1 + cut[0] * (X - cx) + cut[1] * (Z - cz), Z + lean[1] * h]; }); };
function slab(m, q, hot) {
  const { P, y0, tone } = q, n = P.length, up = topOf(q), lo = P.map(([x, z]) => [x, y0, z]), s = Math.round(middle(P)[0]) + 7;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(lo[i], lo[j], up[j], up[i], T(cl(tone * (0.86 + 0.28 * roll(i, s)) * (hot ? 0.4 : 1)), { id: m.id() })); }
  m.poly(lo.slice().reverse(), T(0.03, { id: m.id() })); m.poly(up, q.light ? { tone: 1, code: C.GROUND, emis: 1, id: m.id() } : hot ? T(0.3, { id: m.id() }) : { ...BONE, id: m.id() });
}
// лещадки, растут из края плиты: [x, y, z — передний низ верха, полуширина, толщина, поворот]. Ближний к плите бок — в камне, единицы на три: между ними не должно быть ни щели
const STEPS = [
  [-72, 58, 12, 8, 15, 0.3], [-52.5, 88, 9.5, 8.5, 16, 0.12], [-78, 39, 15.5, 9, 13, 0.4], [-44, 109, 6.5, 6.5, 12, 0.05], [-85, 26, 12, 8, 9, 0.55],
  [56.5, 61, 11, 8, 14, -0.2], [68.5, 38, 10, 8.5, 12, -0.32], [43.5, 78, 4.5, 6, 10, -0.1], [82, 27, 6.5, 8, 9, -0.5],
];
function step(m, [x, y, z, w, t, a], hot, i) {
  const d = w * 1.15, r = 1 + 0.2 * (roll(i, 3) - 0.5), up = [[-w, 0, 2.5], [w * 0.7, -1.2, 3.4], [w * r, 5.5, -d * 0.6], [w * 0.2, 8.6, -d], [-w * 0.9, 6.4, -d * 0.7]], lo = up.map(([X, Y, Z]) => [X * 0.62 - 1.2, Math.min(Y - t, -t * 0.7), Z - 4.5]); m.push().move(x, y, z).rotY(a);
  for (let k = 0; k < up.length; k++) { const n = (k + 1) % up.length; m.quad(lo[k], lo[n], up[n], up[k], T(hot ? 0.12 : 0.3 + 0.14 * roll(k, i), { id: m.id() })); } m.poly(up, hot ? T(0.3, { id: m.id() }) : { ...BONE, id: m.id() }); m.pop();
}
// подножие: море его подмыло, и стоит гора на узкой ноге
const HEEL = [[-74, 10], [-52, 27], [-10, 30], [34, 29], [62, 14], [76, -8], [62, -30], [20, -52], [-30, -46], [-72, -22]];
function heel(m, G, hot) {
  const R = [[-18, 1.02], [0, 0.98], [6, 0.9], [11, 0.92], [15, 1.02]], id = m.id(), low = Math.min(0, ...HEEL.map(([x, z]) => G(x, z))); for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < HEEL.length; k++) { const a = HEEL[k], b = HEEL[(k + 1) % HEEL.length], [y0, f0] = R[j], [y1, f1] = R[j + 1], lo = j ? y0 : low + y0; m.quad([a[0] * f0, lo, a[1] * f0], [b[0] * f0, lo, b[1] * f0], [b[0] * f1, y1, b[1] * f1], [a[0] * f1, y1, a[1] * f1], T(hot ? 0.08 : 0.2, { id })); }
}
// лицо горы — боковые грани середней плиты; faceAt — глубина камня над точкой (x, y)
const FACES = (() => { const q = MASS[0], up = topOf(q), lo = q.P.map(([x, z]) => [x, q.y0, z]), L = []; for (let i = 0; i < lo.length; i++) { const j = (i + 1) % lo.length; L.push([lo[i], lo[j], up[j]], [lo[i], up[j], up[i]]); } return L; })();
export function faceAt(x, y) {
  let best = null; for (const [a, b, c] of FACES) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-6) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v; if (u < -1e-3 || v < -1e-3 || w < -1e-3) continue; const z = u * a[2] + v * b[2] + w * c[2]; if (best === null || z > best) best = z; }
  return best;
}
// черта по камню: ширина гуляет, местами её нет — жила, а не линейка. gap — доля пропусков
function vein(m, pts, w, o, seed, gap = 0.2, lift = 0.1) {
  const P = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7)); for (let k = i ? 1 : 0; k <= n; k++) P.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  const N = P.length, Q = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, j = 0.5 * (roll(i, seed) - 0.5), h = w * (0.35 + 0.9 * roll(i, seed + 3) ** 1.6); return [[p[0] + nx * (j - h), p[1] + ny * (j - h)], [p[0] + nx * (j + h), p[1] + ny * (j + h)]]; });
  const at = ([x, y]) => { const z = faceAt(x, y); return z === null ? null : [x, y, z + lift]; };
  for (let i = 0; i + 1 < N; i++) { if (roll(i, seed + 9) < gap) continue; const q = [Q[i][0], Q[i + 1][0], Q[i + 1][1], Q[i][1]].map(at); if (q.some(p => !p)) continue; const [a, b, , d] = q; m.poly((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 ? q : q.reverse(), o); }
}

// ── ЛАЗУРЬ ── Деисус «написан лазорем чюдным», «яко не человеческыма рукама творен»: здесь это жилы в камне. Лазорь — и есть камень, азурит. Трое в рост: середина прямо, двое по сторонам склонились к ней. Лиц нет
const curl = (cx, cy, rx, ry, a0, a1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + Math.sin(a) * rx, cy + Math.cos(a) * ry]; });
export const DEISIS = (() => {
  const L = [], A = Math.PI, soft = (pts, w) => L.push([spline(pts.map(([x, y]) => [x, y, 0]), 4).map(([x, y]) => [x, y]), w]), hard = (pts, w) => L.push([pts, w]), ring = (x, y, rx, ry, a0, a1, w) => L.push([curl(x, y, rx, ry, a0, a1), w]);
  // середина: нимб с крестом, рука поднята, в другой книга
  ring(-4, 84.4, 5.8, 5.8, -A * 0.8, A * 0.79, 0.3); ring(-4, 84, 2.5, 3.4, -A * 0.9, A * 0.93, 0.21); hard([[-4, 87.6], [-3.9, 90]], 0.21); hard([[-6.7, 84.4], [-9.6, 84.6]], 0.21); hard([[-1.4, 84.4], [1.5, 84.2]], 0.21);
  soft([[-5.6, 80.4], [-7.6, 78.4], [-10.8, 75.8], [-12.2, 67], [-11, 57], [-10.4, 41], [-11.4, 26.6]], 0.27); soft([[-2.4, 80.4], [-0.2, 78.4], [3, 75.8], [4.6, 67], [3.2, 57], [2.6, 41], [3.4, 26.8]], 0.27);
  soft([[-7.4, 78], [-3.4, 70], [0.6, 61.6], [3, 57.6]], 0.21); soft([[-7.2, 57], [-6.4, 43], [-7.6, 28]], 0.19); soft([[-2.8, 60], [-2.6, 44], [-1.6, 28.6]], 0.19); soft([[-8.6, 66.6], [-7.6, 70.4], [-5.6, 73.4]], 0.22); hard([[-0.2, 66], [2.8, 67], [2.4, 72], [-0.6, 71], [-0.2, 66]], 0.21); hard([[-7.8, 25.6], [-5.4, 25.2]], 0.21); hard([[-2.4, 25.4], [0, 25.8]], 0.21);
  // слева: склонилась, обе руки вперёд
  ring(-21.4, 78.6, 5.1, 5.1, -A * 0.7, A * 0.84, 0.27); ring(-20.9, 78.2, 2.2, 3, -A * 0.84, A * 0.92, 0.19);
  soft([[-23.4, 80.6], [-26.2, 76], [-29.4, 66], [-30.6, 48], [-31.8, 27]], 0.27); soft([[-19, 75.4], [-18, 70.6], [-19.6, 60], [-18.4, 44], [-19.8, 26.8]], 0.25); soft([[-18.4, 68.4], [-15.8, 69.8], [-13.6, 72.8]], 0.22); soft([[-19, 64.6], [-15.6, 66.6], [-13.4, 69.8]], 0.21); soft([[-26.4, 72], [-24.6, 60], [-26, 43], [-25.6, 28]], 0.19); soft([[-22.6, 63], [-21.8, 46], [-22.8, 28]], 0.19);
  // справа: так же; волосы прядью, плащ короче
  ring(13.4, 78, 5.1, 5.1, -A * 0.84, A * 0.7, 0.27); ring(12.9, 77.6, 2.2, 3, -A * 0.92, A * 0.84, 0.19); soft([[15.2, 79.6], [16.6, 77.4], [15.8, 75.2]], 0.19);
  soft([[15.6, 75.4], [18.8, 71], [21.6, 62], [22.4, 47], [23.6, 33]], 0.27); soft([[10.8, 74.8], [9.8, 70], [11.2, 59.6], [10, 44], [11, 26.6]], 0.25); soft([[10.2, 67.8], [7.6, 69.2], [5.6, 72.2]], 0.22); soft([[10.8, 64], [7.6, 66], [5.4, 69.2]], 0.21); soft([[18, 69], [16, 57], [17.6, 42], [17, 32]], 0.19); soft([[14, 62], [13.6, 45], [14.4, 26.8]], 0.19); hard([[18.4, 31], [18, 26.6]], 0.19);
  return L;
})();
// ── СВЕТ ── краска земли со своим светом: контура нет, край тает. Через край он переливается и стекает по камню
function spill(m) { for (let i = 0; i < 30; i++) { const x = mix(-32, 38, (i + 0.8 * roll(i, 91)) / 30), y1 = rimAt(x) - 0.3, L = 4 + 15 * roll(i, 93) ** 2.2, w = 0.35 + 0.8 * roll(i, 95), J = 4, d = 0.3 * (roll(i, 97) - 0.5); for (let j = 0; j < J; j++) vein(m, [[x + j * d, y1 - L * j / J], [x + (j + 1) * d, y1 - L * (j + 1) / J]], w * (1 - 0.75 * j / J), { tone: 0.3, code: C.GROUND, emis: 0.95 - 0.75 * (j / J), id: 247 }, i, 0, 0.15); } }
export function buildRock(m, g, o = {}) {
  m.push().rotY(SH.TURN); heel(m, land(g), o.hot); for (const q of MASS) slab(m, q, o.hot); STEPS.forEach((q, i) => step(m, q, o.hot, i)); spill(m); m.pop(); return m;
}
// лазурь — вместе с сиянием, своей моделью (main.js: glow): тени от краски нет, и огонь её не берёт — подлинник
let AZURE = null; const azure = () => AZURE || (AZURE = new Mesh(), DEISIS.forEach(([pts, w], i) => vein(AZURE, pts, w, { tone: 0.5, code: C.DAY, emis: 0, id: 248 }, i * 7 + 3)), AZURE);
// сияние: лучи расходятся из одной точки под верхом горы — снизу видно только то, что выше края. Дышит медленно. Тому, кто лезет, лучи светлеют вместе с листом: на бумаге свет не темнее бумаги
const SUN = [2, 70, -2], RAYS = Array.from({ length: 52 }, (_, i) => { const k = (i + 0.5) / 52; return { a: (i * 0.381966) % 1 * TAU, t: 0.1 + 0.86 * Math.sqrt(k) + 0.05 * (roll(i, 61) - 0.5), L: 62 + 74 * roll(i, 63) ** 1.4 * (1 - 0.35 * k), w: 0.011 + 0.017 * roll(i, 65), e: 0.55 + 0.45 * roll(i, 67), ph: roll(i, 69) * TAU }; });
export function buildCrown(m, tk = 0, calm = false, g = null, E = null) {
  const t = calm ? 0 : tk / 60, eye = E && E.y > 40 ? [...into(E.x, E.z)] : null; if (eye) eye.splice(1, 0, E.y); const near = NOW.ride ? NOW.ride.glare : 0; if (E) tact(E, tk / 60); m.push().rotY(SH.TURN); m.stamp(azure(), { keep: true });
  for (const q of RAYS) {
    const tl = q.t + 0.02 * Math.sin(t * 0.21 + q.ph), s = Math.sin(tl), d = [Math.sin(q.a) * s, Math.cos(tl), Math.cos(q.a) * s], L = q.L * (0.9 + 0.12 * Math.sin(t * 0.43 + q.ph * 3)), r0 = (SH.RIM - 4 - SUN[1]) / d[1], J = 5, l = Math.hypot(d[1], d[0]), u = [d[1] / l, -d[0] / l, 0], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    let thin = 1; if (eye) { const o = eye.map((v, c) => v - SUN[c]), r = cl(o[0] * d[0] + o[1] * d[1] + o[2] * d[2], r0, r0 + L); thin = smooth((Math.hypot(...o.map((v, c) => v - d[c] * r)) - 5) / 16); if (thin < 0.02) continue; }      // луч у самого глаза сходит на нет
    const ring = r => [0, 1, 2].map(k => { const a = k / 3 * TAU + q.ph, w = r * q.w * thin; return SUN.map((o, c) => o + d[c] * r + (u[c] * Math.cos(a) + v[c] * Math.sin(a)) * w); });
    for (let j = 0; j < J; j++) { const A = ring(r0 + L * j / J), B = ring(r0 + L * (j + 1) / J), e = mix(q.e * (1 - (j + 0.35) / J) ** 1.15 * (0.92 + 0.08 * Math.sin(t * 0.9 + q.ph * 2)), 0.96, near); for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; m.quad(A[k], A[n], B[n], B[k], { tone: 0.1, code: C.GROUND, emis: 0.1 + 0.85 * e, id: 245 }); } }
  }
  m.pop(); return m;
}

// ── ЩЕГЛА ── снята с лодки: наверху железный обруч. A — вдоль бревна, n — наружу, к лезущему, s — вправо от него
export const MAST = (() => { const F = [36, 0, 59], R = [31, SH.RIM + 1, 29.4], d = R.map((v, i) => v - F[i]), L = Math.hypot(...d), A = d.map(v => v / L), h = Math.hypot(A[0], A[2]), O = [-A[0] / h, 0, -A[2] / h], n = [O[0] * A[1], h, O[2] * A[1]], s = [A[1] * n[2] - A[2] * n[1], A[2] * n[0] - A[0] * n[2], A[0] * n[1] - A[1] * n[0]]; return { F, L, A, n, s, UP: 9.5, STEP: 5.6, FROM: 7.5 }; })();
const along = (u, a = 0, b = 0) => [0, 1, 2].map(i => MAST.F[i] + MAST.A[i] * u + MAST.n[i] * a + MAST.s[i] * b), girth = u => 2.75 - 0.95 * cl(u / (MAST.L + MAST.UP));
export function buildMast(m, G) {
  const N = 9, top = MAST.L + MAST.UP, id = m.id(), cut = m.id(), Q = [], turnOf = k => { const a = -(k + 0.5) / N * TAU; return [Math.cos(a), Math.sin(a)]; }, ring = (u, c) => Array.from({ length: N }, (_, k) => { const r = girth(u), [p, q] = turnOf(k); return along(u, Math.min(r * p, c), r * q); }); m.push().move(0, G(MAST.F[0], MAST.F[2]), 0);
  // кольца снизу вверх: у ступени — срез внутрь (1), к следующей сходит на нет (2)
  Q.push([ring(-3, 9), 0]); for (let u = MAST.FROM; u < MAST.L - 4; u += MAST.STEP) { const r = girth(u); Q.push([ring(u - 0.01, 9), 0], [ring(u + 0.05, -0.35 * r), 1], [ring(u + MAST.STEP * 0.78, r * 1.05), 2]); } Q.push([ring(top, 9), 0]);
  // кругляк — вещество (matter_wood.js): волокно, сучки. Гора писана, а бревно настоящее: старое, тёмное, и по нему свежие светлые срезы; полка ступени — белая
  const i0 = m.i.length, rad = k => { const [p, q] = turnOf(k); return [0, 1, 2].map(i => MAST.n[i] * p + MAST.s[i] * q); }; for (const shelf of [false, true]) { for (let j = 0; j + 1 < Q.length; j++) { const [A, ka] = Q[j], [B, kb] = Q[j + 1], own = kb === 1 && ka === 0; if (own !== shelf) continue; for (let k = 0; k < N; k++) { const n = (k + 1) % N, front = Math.cos((k + 1) / N * TAU) > 0.2, q = [A[n], A[k], B[k], B[n]]; if (own) m.quad(...q, { ...BONE, id: cut }); else if (ka === 1 && front) m.quad(...q, T(0.62, { id: cut })); else m.smoothQuad(q, [rad(n), rad(k), rad(k), rad(n)], 0, 1, T(0.15, { id })); } } if (!shelf) woodMark(m, i0); }
  m.poly(ring(top, 9).reverse(), { ...BONE, id: m.id() }); { const o = { ...NIGHT, id: m.id() }, r = girth(MAST.L + 4) + 0.35, P = (u, k) => { const [p, q] = turnOf(k); return along(u, r * p, r * q); }; for (let k = 0; k < N; k++) m.quad(P(MAST.L + 3, k + 1), P(MAST.L + 3, k), P(MAST.L + 5, k), P(MAST.L + 5, k + 1), o); }
  m.pop(); return m;
}
// ── УЖИЩЕ ── кол, на нём три витка; бухта и петля на земле — ровно там, куда встают. Длины в верёвке — от кола до верха щеглы, и ни шагу больше
const ROPE = 0.42, STAKE = [54, 66], LOOP = [35, 67.5], COIL = [45.5, 70.5], FELL = [38, 77], RING = [37.4, 73.8], ROPE_INK = { tone: 0.92, code: C.BONE, emis: 0 };
const lay = (G, x, z, up = ROPE) => [x, G(x, z) + up, z], tie = G => [STAKE[0] - 2.2, G(...STAKE) + 3.4, STAKE[1] + 1.2];
export function buildWood(m, g) {
  const G = land(g), [x, z] = STAKE; m.push().rotY(SH.TURN); buildMast(m, G); const i0 = m.i.length; m.push().move(x, G(x, z), z).rotY(-0.9).rotX(0.2); m.taper(-1.5, -1.5, 1.5, 1.5, -5, -1.8, -1.7, 1.7, 1.8, 8.6, T(0.6)); m.taper(-2.1, -2, 2, 2.1, 7.4, -1.9, -1.8, 1.9, 1.9, 9.4, T(0.85)); woodMark(m, i0);
  for (let k = 0; k < 3; k++) m.tube(Array.from({ length: 10 }, (_, i) => { const a = i / 9 * TAU; return [Math.sin(a) * 2.35, 2.4 + k * 0.92 + 0.08 * Math.sin(a * 2 + k), Math.cos(a) * 2.35]; }), ROPE, 5, { ...ROPE_INK, id: m.id() }); m.pop(); m.pop(); return m;
}
// свитая верёвка: стыки звеньев косые, и у соседних разный номер — между ними встаёт косая черта, как между прядями
function cord(m, P) {
  const ids = [m.id(), m.id()], N = 5, ring = (p, a, b) => { const l = len(a, b) || 1, t = [0, 1, 2].map(c => (b[c] - a[c]) / l), up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const q = Math.hypot(...u) || 1; u = u.map(v => v / q); const v = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; return Array.from({ length: N }, (_, k) => { const A = k / N * TAU, x = Math.cos(A) * ROPE, y = Math.sin(A) * ROPE; return [0, 1, 2].map(c => p[c] + u[c] * x + v[c] * y + t[c] * x * 1.5); }); };
  let was = ring(P[0], P[0], P[1]); for (let i = 1; i < P.length; i++) { const now = ring(P[i], P[i - 1], P[Math.min(P.length - 1, i + 1)]), o = { ...ROPE_INK, id: ids[i % 2] }; for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], now[n], now[k], o); } was = now; }
}
const evenly = (P, st) => { const O = [P[0]]; let left = st; for (let i = 0; i + 1 < P.length; i++) { let a = P[i], l = len(a, P[i + 1]); while (l > left) { a = mix3(a, P[i + 1], left / l); O.push(a); l -= left; left = st; } left -= l; } O.push(P[P.length - 1]); return O; };
const knot = (m, [x, y, z], k = 1) => m.push().move(x, y + 0.5 * k, z).rotY(0.5).scale(k).lathe([[0, -0.9], [1, -0.3], [1, 0.4], [0, 1]], 6, { ...BONE, smooth: true }).pop();
const coil = (G, turns) => Array.from({ length: Math.round(turns * 13) + 1 }, (_, i) => { const a = 0.9 + i / 13 * TAU, k = Math.floor(i / 13), r = 4.9 - 0.75 * (k % 3) + 0.3 * Math.sin(i * 1.7); return lay(G, COIL[0] + Math.sin(a) * r, COIL[1] + Math.cos(a) * r * 0.9, ROPE + 0.62 * k + 0.2 * roll(i, 81)); });
const NOOSE = 15, noose = (G, [x, z], a0, r) => Array.from({ length: NOOSE }, (_, i) => { const a = a0 + i / (NOOSE - 1) * TAU * 0.97; return lay(G, x + Math.sin(a) * r, z + Math.cos(a) * r * 0.9, ROPE + (i > NOOSE - 3 ? 0.7 : 0)); });
export const ropeRest = G => [tie(G), lay(G, STAKE[0] - 4.4, STAKE[1] + 2.6), ...coil(G, 3), lay(G, 41.6, 73), lay(G, 39.6, 70.8), ...noose(G, LOOP, 1, 3.5)];
// сдёрнули: легла как попало, петля — там, где упал
export const ropeThrown = G => [tie(G), ...[[50, 71], [55, 79], [49.5, 86], [42.6, 82.4], [46.6, 75], [41.8, 71.6], [35.6, 74.4], [31.4, 82], [35.4, 87.4], [41.4, 83.6]].map(([x, z]) => lay(G, x, z)), ...noose(G, RING, 0.7, 3.2)];
// лезет: от кола к бухте, от неё вдоль щеглы к щиколотке. Чем выше, тем меньше в бухте витков, а под конец верёвка натянута струной. Последние NOOSE точек — петля на ноге: та же, что лежала на земле, вдвое меньше и внаклон;
// пока есть запас, верёвка от неё сперва уходит вбок и провисает — сверху видно, что это привязь, а не палка
const shackle = ([x, y, z]) => Array.from({ length: NOOSE }, (_, i) => { const a = 1 + i / (NOOSE - 1) * TAU * 0.97, r = 1.75; return [x + Math.sin(a) * r, y - 0.55 * Math.cos(a) * r + (i > NOOSE - 3 ? 0.45 : 0), z + Math.cos(a) * r * 0.9]; });
export function ropeUp(G, ankle, slack) {
  const A = tie(G), k = smooth(1 - slack / 16), mid = mix3(lay(G, 41.6, 64), mix3(A, ankle, 0.36), k), P = [A], ring = shackle(ankle), from = ring[0]; if (slack > 9) P.push(lay(G, STAKE[0] - 4.4, STAKE[1] + 2.6), ...coil(G, (slack - 9) / 29)); P.push(mid);
  const drop = cl((ankle[1] - mid[1]) / 34) * (1 - k); for (const [u, side, out, down] of [[0.3, 2.4, 0, 1], [0.56, 5.4, -0.4, 2.2], [0.78, 7, -0.6, 2.8], [0.93, 4.4, 0.3, 2]]) { const q = mix3(mid, from, u); P.push([q[0] + side * drop, q[1] - down * drop, q[2] + out * drop]); } P.push(...ring); return P;
}

// ── ХОД ГЛАЗА ── дело F у щеглы: странника ведёт вещь, а не ноги (ride.js). Всё в осях мира от подошвы вещи, чистым счётом: step(шаг, держит ли «назад») → кончился ли; eye — где глаз; turn — куда тянет взгляд и как сильно
// (мышь остаётся хозяйкой); roll — крен; ev — что прозвучало; light(взгляд) — свет кусками: [сборщик, доля точек 0…1]
export const CLIMB = { IN: 0.95, PULL: 0.5, DOWN: 0.34, N: 17, FIRST: 0.4, BEAT: 0.85, BREATH: 2.34, SNAP: 2.66, FALL: 0.74, LIE: 1.15, RISE: 2.3, CALM: 2.6 };      // FIRST, BEAT — хлопает один, другой, а третья доля — твоя
const EYE_U = 21.5 / MAST.A[1], EYE = 21, PAPER = { tone: 1, code: C.SCREEN, emis: 0, id: 246 }, LEAF = 2.15;                                                       // PAPER — бумага, которой и красный полдень не берёт; LEAF — сколько до листа от глаза: ближе торца щеглы
export const NOW = { ride: null, hush: -1e9 };                                              // кто сейчас лезет: отсюда живое берёт верёвку и звук; hush — когда последний раз было не до веселья (открыта бумага, идёт шов)
// такт виден и без звука: на каждый хлопок печать листа вздрагивает — на восьмую секунды темнеют две точки растра из шестнадцати, на твой — три; «меньше движения» — вдвое слабее. Три вздрога по разу в 0,85 с — не мигание
const WINCE = { LONG: 0.125, DOTS: [2, 2, 3.2] }, INK = { tone: 0, code: C.SHADE, emis: 0, id: 246 };
export const winceAt = (t, calm) => { for (let i = 0; i < 3; i++) { const u = (t - CLIMB.FIRST - i * CLIMB.BEAT) / WINCE.LONG; if (u > 0 && u < 1) return Math.round(Math.sin(Math.PI * u) * WINCE.DOTS[i] * (calm ? 0.5 : 1)); } return 0; };
const sieve = n => (n / 16 + 0.2) / 1.3;                                                    // доля, при которой краска держится ровно в n точках из шестнадцати, а прочие — кость (render.js sift)
export function makeClimb(g, E) {
  const G = land(g), Q = CLIMB, y0 = G(MAST.F[0], MAST.F[2]), near = Q.N - 2.4, A = tie(G), W = ([x, y, z]) => { const [X, Z] = out(x, z); return [X, y, Z]; }, [dx, dz] = out(MAST.A[0], MAST.A[2]), yaw = Math.atan2(-dx, dz);
  const hold = k => { const q = smooth((k - near) / 2.4), v = along(EYE_U + k * MAST.STEP, mix(10.5, 3, q)); return [v[0] - 2.6 * (1 - q), v[1] + y0, v[2] - 5 * q]; }, ankleAt = k => { const v = along(1.2 + k * MAST.STEP, 2.4, 3.4); return [v[0], v[1] + y0, v[2]]; };
  const fell = [FELL[0], G(...FELL), FELL[1]], full = len(A, ankleAt(Q.N)) + 0.6, from = [E.x, E.y, E.z], stand = W([fell[0], fell[1] + EYE, fell[2]]);
  const R = { st: 'in', t: 0, n: 0, q: 0, dir: 1, k: 0, eye: from, roll: 0, turn: null, sheet: 0, dots: 0, wall: 0, glare: 0, ev: ['noose'], done: false, thrown: false, ankle: lay(G, LOOP[0] + 0.6, LOOP[1] - 0.8, 1.2), slack: full, calm: !!E.calm }, go = st => { R.st = st; R.t = 0; }, say = q => R.ev.push(q);
  const DO = {
    in(t) { R.eye = mix3(from, W(hold(0)), smooth(t / Q.IN)); R.turn = { yaw, pitch: 0.42, k: 5 }; if (t >= Q.IN) go('up'); },
    // рука за рукой: полдвижения — рывок, полдвижения — держится. Наверх тянет само; «назад» — вниз, и вдвое скорее
    up(t, dt, back) {
      if (R.q < 0.35 && back !== R.dir < 0) { R.n += R.dir; R.dir = -R.dir; R.q = 1 - R.q; } R.q += dt / (R.dir > 0 ? Q.PULL : Q.DOWN); if (R.q >= 1) { R.n += R.dir; R.q = 0; say('step'); }
      const k = R.k = Math.max(0, R.n + R.dir * smooth(R.q / 0.7)), side = R.calm ? 0 : (R.n % 2 ? 1 : -1) * Math.sin(Math.PI * Math.min(1, R.q / 0.8)), v = hold(k); v[0] += 0.55 * side; R.roll = 0.014 * side; R.eye = W(v); R.ankle = ankleAt(k); R.slack = Math.max(0, full - len(A, R.ankle)); R.wall = smooth((k - 5) / 9); R.glare = smooth(R.wall * 1.3); R.sheet = 0.5 * smooth((k - Q.N + 1.2) / 1.2);
      if (R.n < 0 || (R.n === 0 && R.dir < 0)) { say('off'); R.done = true; R.eye = W([LOOP[0], G(LOOP[0], LOOP[1] + 2) + EYE, LOOP[1] + 2]); } else if (R.n >= Q.N) { say('white'); go('top'); }
    },
    top(t, dt) { const hit = q => t >= q && t - dt < q; R.wall = R.glare = 1; R.slack = 0; R.sheet = mix(0.5, 1, smooth(t / 0.5)); R.dots = winceAt(t, R.calm); if (hit(Q.FIRST + 2 * Q.BEAT)) say('clap'); if (hit(Q.BREATH)) say('breath'); if (t >= Q.SNAP) { say('snap'); R.top = R.eye; go(R.calm ? 'calm' : 'fall'); } },
    fall(t) { const u = cl(t / Q.FALL), P = [stand[0], fell[1] + 4.6, stand[2]], h = 0.12 * smooth(u * 6) + 0.88 * u * u, w = u ** 1.4; R.eye = [mix(R.top[0], P[0], w), mix(R.top[1], P[1], h), mix(R.top[2], P[2], w)]; R.sheet = 1 - smooth(t / 0.2); R.glare = 1 - smooth(t / 0.3); R.turn = { yaw, pitch: 1.02, k: 7 }; R.roll = -0.1 * smooth(u * 2); const [x, z] = into(R.eye[0], R.eye[2]); R.ankle = [x + 1, Math.max(R.eye[1] - 15, fell[1] + 1), z + 1]; if (u >= 1) { say('thud'); R.thrown = true; go('lie'); } },
    lie(t) { R.eye = [stand[0], fell[1] + 4.6 + 1.6 * Math.exp(-t * 6) * Math.abs(Math.sin(t * 13)), stand[2]]; R.roll = -0.1 * Math.exp(-t * 2.2); R.wall = 1 - 0.5 * smooth(t / Q.LIE); R.turn = { yaw, pitch: 1.02, k: 5 }; if (t >= Q.LIE) { say('up'); go('rise'); } },
    rise(t) { R.eye = [stand[0], fell[1] + mix(4.6, EYE, smooth(t / 1.5)), stand[2]]; R.wall = 0.5 * (1 - smooth(t / 1.4)); R.turn = t < 1.45 ? { yaw, pitch: -1.08, k: 3.4 } : { yaw, pitch: -0.12, k: 3 }; if (t >= Q.RISE) R.done = true; },
    // «меньше движения»: лист не рвётся — под ним глаз уже внизу, и бумага тает
    calm(t) { if (t > 0.45) { R.eye = stand; R.thrown = true; R.turn = { yaw, pitch: 0.1, k: 9 }; } R.sheet = R.wall = R.glare = 1 - smooth((t - 0.8) / (Q.CALM - 0.8)); if (t >= Q.CALM) R.done = true; },
  };
  R.step = (dt, back = false) => { R.t += dt; R.turn = null; R.roll = 0; R.dots = 0; DO[R.st](R.t, dt, !!back); return R.done; };
  // лист, стоящий на горе за краем, — его снизу заслоняет сама скала; и лист во весь кадр — когда край позади. V — оси взгляда { fwd, right, up }
  R.light = V => { const L = [], leaf = (d, ink) => m => { const P = (x, y) => R.eye.map((v, i) => v + V.fwd[i] * d + V.right[i] * x + V.up[i] * y), w = 2.6 * d; m.quad(P(-w, -w), P(w, -w), P(w, w), P(-w, w), ink); }; if (R.wall > 0) for (let b = 0; b < 4; b++) L.push([m => paperWall(m, b), cl(R.wall * 1.25 - 0.22 * b)]); if (R.sheet > 0) L.push([leaf(LEAF, PAPER), cl(R.sheet)]); if (R.dots && AIR.noon < 0.05) L.push([leaf(LEAF - 0.07, INK), sieve(R.dots)]); return L; };      // в красный полдень вздрога нет: кость между точками покраснела бы
  return R;
}
function paperWall(m, b) { m.push().rotY(SH.TURN); const y0 = SH.RIM - 3 + b * 24, y1 = y0 + 24, n = 7, P = u => [mix(-33, 38, u), 18 - 30 * Math.sin(Math.PI * u) ** 0.8]; for (let i = 0; i < n; i++) { const [x0, z0] = P(i / n), [x1, z1] = P((i + 1) / n); m.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], PAPER); } m.pop(); }

// ── ЗВУК ── наверху двое: хлопнул один и засмеялся, хлопнул другой и засмеялся, третья доля пустая. Издали глухо, с каждой зарубкой — яснее
const VOWEL = [[690, 1, 0.014], [1180, 0.6, 0.01], [2480, 0.16, 0.006], [240, 0.5, 0.02]], laugh = (f, n) => [0.3 + n * 0.17, b => { for (let i = 0; i < n; i++) { const t = 0.02 + i * 0.165, a = 1 - 0.6 * i / n, f0 = f * (1.18 - 0.3 * i / n); b.hiss(0.16 * a, 500, 2600, 0.06, t, 0.3, 1.2).rub(a, VOWEL, u => f0 * (1.06 - 0.16 * u), 0.1, t + 0.035, u => Math.sin(Math.PI * u) ** 0.7, 0); } }];
const GRAIN = {
  clap: [0.17, b => b.hit(1, [[430, 0.5, 0.011], [870, 1, 0.008], [1520, 0.8, 0.006], [2650, 0.5, 0.004]], 0.8).hiss(0.55, 650, 5200, 0.07, 0.001, 0.05, 2.4)], low: laugh(124, 5), high: laugh(196, 6),
  breath: [0.34, b => b.hiss(1, u => 500 + 900 * u, u => 1800 + 2600 * u, 0.27, 0, 0.75, 1.2)], sigh: [0.5, b => b.hiss(1, u => 700 - 300 * u, u => 1900 - 900 * u, 0.42, 0, 0.12, 1.6)], air: [0.8, b => b.hiss(1, u => 160 + 260 * u, u => 700 + 1500 * u, 0.74, 0, 0.85, 1, 22)],
  snap: [0.55, b => b.hit(1, [[74, 1, 0.06], [148, 0.8, 0.04], [310, 0.6, 0.02], [1240, 0.4, 0.008], [2100, 0.25, 0.005]], 1.6).hiss(0.4, 900, 6000, 0.12, 0, 0.05, 2).rub(0.5, [[210, 1, 0.03], [420, 0.5, 0.02]], u => 90 - 50 * u, 0.3, 0.02)],
  thud: [0.6, b => b.hit(1, [[46, 1, 0.07], [82, 0.9, 0.05], [150, 0.5, 0.03], [320, 0.25, 0.012]], 9).grit(0.5, 40, 400, 2400, 1, 0.2).hiss(0.25, 150, 900, 0.16)], noose: [0.42, b => b.rub(1, [[520, 1, 0.01], [910, 0.6, 0.007], [1700, 0.3, 0.004]], u => 60 + 130 * u, 0.3)], drag: [0.32, b => b.hiss(1, 300, 1700, 0.26, 0, 0.4, 1.3, 46)],
  notch: [0.2, b => b.hit(1, [[210, 1, 0.03], [395, 0.7, 0.022], [680, 0.5, 0.014], [1240, 0.3, 0.008]], 2.2)],
};
const play = (key, o) => { if (ready()) OSND.play(OSND.grain('щегла:' + key, GRAIN[key]), o); };
// как слышен верх: по прямой от глаза до света; снизу — глухо
function above(E, key, side, lv, at) { const [x, z] = out(side * 22, -6), q = hear(E, x, z, 620); if (!q) return; const d = Math.hypot(q.d, SH.RIM + 6 - (E.y ?? EYE)), k = cl(1 - d / 620) ** 2.4; play(key, { lv: lv * k, rate: 0.94 + 0.12 * roll(Math.round(at * 91), side + 3), pan: cl(q.pan * 0.8 + side * 0.18, -1, 1), back: q.back, at, top: 900 + 9000 * k * k }); }
function pair(E, side, at) { above(E, 'clap', side, 0.1, at); above(E, 'clap', side, 0.115, at + 0.19); above(E, side < 0 ? 'low' : 'high', side, 0.055, at + 0.34); }
const self = (key, lv, at = 0, rate = 1, pan = 0) => play(key, { lv, at, rate, pan });
const HEARD = {
  noose: () => self('noose', 0.03, 0.35), step: R => { self('notch', 0.034, 0, 0.86 + 0.02 * R.n, R.n % 2 ? 0.16 : -0.16); self('drag', 0.014, 0.1); }, white: (R, E) => { pair(E, -1, CLIMB.FIRST); pair(E, 1, CLIMB.FIRST + CLIMB.BEAT); }, clap: () => { self('clap', 0.17, 0, 0.9); self('clap', 0.19, 0.19, 0.88); }, breath: () => self('breath', 0.05),
  snap: R => { self('snap', R.calm ? 0.08 : 0.15); if (!R.calm) self('air', 0.05, 0.03); }, thud: () => { self('thud', 0.15); self('sigh', 0.035, 0.3); }, up: () => self('drag', 0.02), off: () => self('drag', 0.02),
};

const KEY = 'ardet3d_shegla'; let been = null;
export const climbed = () => { if (been === null) { been = 0; try { been = Math.max(0, Math.floor(+localStorage.getItem(KEY)) || 0); } catch (e) { /* не помнится */ } } return been; };
const note = () => { been = climbed() + 1; try { localStorage.setItem(KEY, String(been)); } catch (e) { /* не помнится */ } };
const kept = new WeakMap(), lines = (g, thrown) => { let q = kept.get(g); if (!q) kept.set(g, q = {}); return (q[thrown ? 1 : 0] ||= (P => [evenly(spline(P, 3), 1.5), P[P.length - NOOSE]])((thrown ? ropeThrown : ropeRest)(land(g)))); };
export function liveShegla(m, tk, E, g, mem) {
  const R = NOW.ride, t = tk / 60; m.push().rotY(SH.TURN);
  if (R && !R.thrown) { const P = ropeUp(land(g), R.ankle, R.slack); cord(m, evenly(spline(P, 3), 1.2)); knot(m, P[P.length - NOOSE], 0.6); } else { const [P, K] = lines(g, !!R || climbed() > 0); cord(m, P); knot(m, K); } m.pop();
  if (R) for (const q of R.ev.splice(0)) { HEARD[q](R, E); if (q === 'snap') note(); } if (E.paper || E.seam) NOW.hush = t;
}
// такт: одна доля — один, другая — другой, третья пустая; потом несколько пустых тактов. Ведёт его сияние (buildCrown), а не живое у щеглы: живое огонь снимает вместе с бревном, а наверху и над копотью веселятся
export const TACT = { next: null, n: 0 };
function tact(E, t) {
  const R = NOW.ride; if (R && (R.st === 'top' || R.st === 'fall')) { TACT.next = t + 3; return; } if (TACT.next === null || Math.abs(TACT.next - t) > 60) TACT.next = t + 0.8;
  if (t < TACT.next || E.paper || E.seam || Math.abs(t - NOW.hush) < 0.3) return; TACT.n++; TACT.next = t + CLIMB.BEAT * (3 + 3 + Math.floor(5 * roll(TACT.n, 7))); pair(E, -1, 0.02); pair(E, 1, 0.02 + CLIMB.BEAT);
}
// ход, прожитый до секунды sec: для снимков и проверок. from — где стоял глаз
export function climbAt(g, sec, from = {}) { const [x, z] = out(28, 82), R = makeClimb(g, { x, z, y: g(x, z) + EYE, ...from }), S = { yaw: 2.7, pitch: 0 }; for (let t = 0; t < sec && !R.done; t += 1 / 60) { R.step(1 / 60); aimBy(S, R.turn, 1 / 60); } return { R, ...S }; }

// ── УПОРЫ ── кругами по краю плит, на 3,5 дальше грани; под щеглой не пройти
const FEET = (() => {
  const L = [], put = (x, z, r) => L.push([...out(x, z).map(v => +v.toFixed(1)), r]), belt = (x0, x1, z0, z1, d) => { const X0 = x0 + d, X1 = x1 - d, Z0 = z0 + d, Z1 = z1 - d, r = d + 3.5, nx = Math.max(1, Math.ceil((X1 - X0) / (r * 1.05))), nz = Math.max(1, Math.ceil((Z1 - Z0) / (r * 1.05))); for (let i = 0; i <= nx; i++) for (const z of [Z0, Z1]) put(mix(X0, X1, i / nx), z, r); for (let i = 1; i < nz; i++) for (const x of [X0, X1]) put(x, mix(Z0, Z1, i / nz), r); };
  belt(-36, 40, -34, 34, 13); belt(-68, -28, -38, 24, 13); belt(-91, -60, -24, 18, 11); belt(34, 73, -40, 18, 13); belt(64, 95, -28, 9, 11); belt(-20, 38, -66, -30, 13);
  for (const [x, , z, w] of STEPS.filter(q => q[1] < 45)) put(x, z - 3, w + 3.5); put(36, 58, 5); put(34.8, 51, 6); put(33.6, 43, 7); put(...STAKE, 4.2); return L;
})();
export const ROWS = [
  // act — дело F у вещи пути: где оно (в осях мира от подошвы), с какой дали достаёт, go — ход глаза или null, end — кончился, still — он же, прожитый до секунды: для снимков (ride.js)
  ['path_shegla', SH.AT, {}, buildWood, 1, [0, 0], FEET.slice(-4), null, { live: liveShegla, lives: [], own: d => (d < 420 ? 0 : d < 900 ? 6 : 60), view: [196, 9], act: { at: [out(36, 62)[0], 16, out(36, 62)[1]], r: 12, size: 13, reach: 46, go: (g, E) => (NOW.ride = makeClimb(g, E)), end: () => { NOW.ride = null; }, still: (g, sec, E) => { const q = climbAt(g, sec, E); NOW.ride = q.R; return q; } } }],
  ['path_shegla_rock', SH.AT, { stone: true, of: 'path_shegla' }, buildRock, 1, [0, 0], FEET.slice(0, -4), [-104, 104, -84, 104], { clears: [[-66, -36, 112, 136]] /* пролёт аркады встал бы перед самым лицом горы, к идущему из городка */, glow: { build: buildCrown, every: d => (d < 700 ? 3 : 30) } }],
];
export const KEYS = [KEY];
