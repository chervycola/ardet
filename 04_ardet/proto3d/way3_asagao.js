// ═══════════════════════════════════════
// ОДИН ЦВЕТОК — кольцо 4, восток, конец XVI века (дорога к заставе). Закон дня — weave/PHILOSOPHY_MAP.md §0¼; общее для дорог — roadkit.js
//   Как рассказывают: вьюнок в Японии ещё редок, и у Рикю им засажен целый сад. Хидэёси пожелал взглянуть; его позвали на утренний чай. В саду ни одного цветка: земля выровнена, по ней галька и песок. Разгневанный, он вошёл в чайную
//   комнату — и в нише, в редкой сунской бронзе, увидел один вьюнок (Какудзо Окакура, «Книга о чае», 1906, гл. VI — gutenberg.org/ebooks/769). Это предание чайных книг: записи того времени нет; по выдаче поиска, оно есть и в «Тява сигэцу сю», самой книги мы не видели.
//   Лаз — нидзиригути: обычно 65 на 60 сантиметров (JAANUS, projects.mcah.columbia.edu/jaanus/record/nijiriguchi); в Тай-ане, домике самого Рикю, он на юг, ниша против него, а сам он шире обычного, «чтобы Хидэёси прошёл в доспехах»
//   (en.wikipedia.org/wiki/Tai-an). В 1591 году Хидэёси велел Рикю умереть.
//   Что видно: домик под шатром из камыша. Перед ним грядки: жерди, на жердях плети, и все срезаны на одной высоте — по шнуру, шнур ещё натянут. На той же высоте притолока лаза: кто войдёт, станет ростом со срезанное.
//   С дороги, прямо против двери, в чёрном квадрате — голубая точка. Пошёл к ней — притолока её закрыла. Согнулся — вот она.
//   Внутри темно и тихо, глаз на высоте сидящего. Ниша, бронза, один цветок: голубое — краска подлинника (rainfall.js BLUE), она не гаснет и в темноте. Живёт он одно утро: на рассвете раскрывается, к полудню свёрнут, в сумерки падает на доску,
//   и ночью крутится бутон на завтра. Посидел, не шевелясь, — с лепестка сорвалась капля, бронза ответила, и по воде в блюдце пошёл круг.
//   Обошёл домик — там всё, что не поместилось: куча срезанных, вперемешку, обычной печатью: краску подлинника они потеряли, как только их стало не один. И по углу стены, на крышу, лезет плеть, которую не заметили: она цветёт.
//   Загорелось кольцо: огонь срезает и сад, и домик — всё, кроме бронзы и цветка в ней: подлинника огонь не берёт, как лазури на новгородской горе (way3_shegla.js). И теперь его видно отовсюду: вокруг ничего. Садовник постарше Рикю.
// Наше: цветок крупнее настоящего втрое, домик и лаз — на треть; шнур; куча и плеть за домом; что цветок пережил пожар. Кто прав — тот, кто срезал, или тот, кто велел, — мир не говорит.
// Свои оси — оси мира: +z — юг, к дороге и к лицу домика, +x — восток; ноль — середина комнаты на земле. Чистый модуль (test/way3_asagao.mjs)
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { woodMark } from './matter_wood.js';
import { burnNow, burnAt, burnsAt, timeOf } from './burn.js';
import { burnW, cutAt } from './burnlook.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, SOIL = (tone, id) => ({ tone, code: C.GROUND, emis: 0, id });
// FL — пол домика над землёй; CUT — мерка: на этой высоте срезаны плети, натянут шнур и лежит притолока лаза; W, F, B — нутро: полуширина, лицо и тыл; TH — стена; DOOR, DW — середина и полуширина лаза; NICHE — ниша: [x0, x1, тыл];
// TOP — верх стен (он под крышей), EAVE — низ застрехи, OUT — её вынос, APEX — макушка; SIT — глаз сидящего над полом, BOW — глаз в лазе, BEND — с какого места сгибаются (притолока закрывает цветок с сорока девяти: сгибаешься раньше — его и не теряешь); VASE — где бронза
export const AS = { AT: [18850, 11846], FL: 4.6, CUT: 17.4, W: 15, F: 14.5, B: -13.5, TH: 1.6, DOOR: -6, DW: 6, NICHE: [-14, 2, -22.5], TOP: 35, EAVE: 24.6, OUT: 28.5, APEX: 59, SIT: 12, BOW: 12.4, BEND: [36, 20], VASE: [-6.3, -18.2], EYE: 21 };

// ── КРЫША ── шатёр из камыша, как зонт: четыре ската, углы стёрты, край подстрижен; изнутри — шестнадцать жердей, сходятся на макушке
// square — скруглённый квадрат полуширины h, n точек ровно по очерку: штрих по скату ложится прямо
const square = (h, n, q = 0.34) => { const r = h * q, e = h - r, side = 2 * e, arc = r * TAU / 4, all = 4 * (side + arc), P = []; for (let k = 0; k < n; k++) { let s = k / n * all; for (let i = 0; i < 4; i++) { const a = i * TAU / 4, c = Math.cos(a), d = Math.sin(a), put = (x, z) => P.push([x * c + z * d, -x * d + z * c]); if (s < side) { put(s - e, h); break; } s -= side; if (s < arc) { const b = s / r; put(e + Math.sin(b) * r, e + Math.cos(b) * r); break; } s -= arc; } } return P; };
function thatch(m) {
  const { EAVE, OUT, APEX } = AS, N = 64, ring = (h, y, j = 0) => square(h, N).map(([x, z], k) => [x, y + j * (roll(k, 9) - 0.5), z]), at = u => [mix(OUT, 2.6, u), mix(EAVE + 4.4, APEX, u ** 0.94)];
  m.loft([0, 0.25, 0.5, 0.75, 1].map(u => { const [h, y] = at(u); return ring(h, y); }), { ...T(0.74, { emis: 0.03 }), hatch: 'along', id: m.id() });
  m.loft([ring(OUT - 1.2, EAVE, 0.9), ring(OUT + 0.3, EAVE + 2.6), ring(OUT, EAVE + 4.4)], { ...T(0.86, { emis: 0.26 }), hatch: 'along', id: m.id() });
  m.loft([ring(4, APEX - 8), ring(OUT - 1.2, EAVE, 0.9)], { ...T(0.1), id: m.id() });
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU, s = Math.sin(a), c = Math.cos(a), h = 1 / Math.max(Math.abs(s), Math.abs(c)), p = (r, d) => [s * r, d, c * r]; m.tube([p(1.5, APEX - 10), p((OUT - 2) * Math.min(h, 1.25), EAVE - 0.5)], 0.42, 3, T(0.5, { id: m.id(), emis: 0.03 })); }
  // горшок на макушке: от дождя
  m.push().move(0, APEX - 1.4, 0).lathe([[3.4, 0], [3.7, 1.2], [2.7, 2.6], [1.8, 3.2], [2.4, 4.6], [2.3, 6], [1.2, 7], [0, 7.3]], 10, { ...T(0.34), smooth: true, id: m.id() }).pop();
}
// ── СТЕНЫ ── глина на плетне между стойками; проём — [x0, x1, y0, y1]; наружу светлые, внутрь тёмные
function wallX(m, x0, x1, z, s, y0, y1, holes, out, inn) {
  const xs = [x0, ...holes.flatMap(h => [h[0], h[1]]), x1].sort((a, b) => a - b), ys = [y0, ...holes.flatMap(h => [h[2], h[3]]), y1].sort((a, b) => a - b), a = m.id(), b = m.id(), zo = z + s * AS.TH;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const [p, q, u, v] = [xs[i], xs[i + 1], ys[j], ys[j + 1]]; if (q - p < 0.01 || v - u < 0.01 || holes.some(h => p > h[0] - 0.01 && q < h[1] + 0.01 && u > h[2] - 0.01 && v < h[3] + 0.01)) continue; const Q = zz => [[p, u, zz], [q, u, zz], [q, v, zz], [p, v, zz]]; m.poly(s > 0 ? Q(zo) : Q(zo).reverse(), { ...out, id: a }); m.poly(s > 0 ? Q(z).reverse() : Q(z), { ...inn, id: b }); }
}
function wallZ(m, z0, z1, x, s, y0, y1, holes, out, inn) { m.push().rotY(Math.PI / 2); wallX(m, -z1, -z0, x, s, y0, y1, holes.map(([a, b, c, d]) => [-b, -a, c, d]), out, inn); m.pop(); }
const LAZ = [AS.DOOR - AS.DW, AS.DOOR + AS.DW, AS.FL, AS.CUT], WIN = [AS.DOOR - 4.6, AS.DOOR + 4.6, 19.6, 25.6], SIDE = [-4, 5, 12.5, 20.5];        // лаз, окно над ним, окно в западной стене: [z0, z1, y0, y1]
export function buildHut(m, g) {
  const { FL, CUT, W, F, B, TH, NICHE, TOP } = AS, clay = T(0.74, { emis: 0.22 }), dim = T(0.08), dark = { ...NIGHT }; let i0 = m.i.length; const wooden = () => { woodMark(m, i0); i0 = m.i.length; };
  wallX(m, -W - TH, W + TH, F, 1, -1, TOP, [LAZ, WIN], clay, dim); wallZ(m, B, F, -W, -1, -1, TOP, [SIDE], clay, dim); wallZ(m, B, F, W, 1, -1, TOP, [], clay, dim);
  wallX(m, NICHE[1], W + TH, B, -1, -1, TOP, [], clay, dim); wallX(m, NICHE[0] - TH, NICHE[1] + TH, NICHE[2], -1, -1, TOP, [], clay, dark); wallZ(m, NICHE[2], B, NICHE[0], -1, -1, TOP, [], clay, dark); wallZ(m, NICHE[2], B, NICHE[1], 1, -1, TOP, [], clay, dark);
  // окна — тот же плетень, только глину не положили: камыш крест-накрест, связан лозой
  const reed = (a, b, r = 0.26) => m.tube([a, b], r, 3, { ...BONE, id: m.id() }); for (let i = 0; i < 6; i++) { const x = mix(WIN[0], WIN[1], (i + 0.5) / 6); reed([x, WIN[2] - 0.2, F + 0.9], [x, WIN[3] + 0.2, F + 0.9], 0.3); } reed([WIN[0], 22.4, F + 0.5], [WIN[1], 22.4, F + 0.5]);
  for (let i = 0; i < 5; i++) { const z = mix(SIDE[0], SIDE[1], (i + 0.5) / 5) + 0.3 * (roll(i, 41) - 0.5); reed([-W - 0.9, SIDE[2], z], [-W - 0.9, SIDE[3], z]); } for (let i = 0; i < 4; i++) { const y = mix(SIDE[2], SIDE[3], (i + 0.5) / 4) + 0.3 * (roll(i, 43) - 0.5); reed([-W - 0.6, y, SIDE[0]], [-W - 0.6, y, SIDE[1]]); }
  // пол: две циновки и доска у ниши; порог ниши, её доска, потолок
  { const E = { ...NIGHT, id: m.id() }; for (const [a, b] of [[-W, -0.35], [0.35, W]]) m.quad([a, FL, F], [b, FL, F], [b, FL, B + 1], [a, FL, B + 1], T(0.5, { id: m.id(), emis: 0.03 })); for (const x of [-0.35, 0.35]) m.quad([x - 0.35, FL + 0.03, F], [x + 0.35, FL + 0.03, F], [x + 0.35, FL + 0.03, B + 1], [x - 0.35, FL + 0.03, B + 1], E); }
  m.quad([NICHE[0], FL + 1, B], [NICHE[1], FL + 1, B], [NICHE[1], FL + 1, NICHE[2]], [NICHE[0], FL + 1, NICHE[2]], T(0.16, { id: m.id() })); m.quad([NICHE[0], 27, NICHE[2]], [NICHE[1], 27, NICHE[2]], [NICHE[1], 27, B], [NICHE[0], 27, B], { ...NIGHT, id: m.id() }); m.quad([NICHE[0], 24, B + 0.1], [NICHE[1], 24, B + 0.1], [NICHE[1], TOP, B + 0.1], [NICHE[0], TOP, B + 0.1], { ...dim, id: m.id() });
  i0 = m.i.length;
  m.box(NICHE[0], FL - 0.2, B - 0.7, NICHE[1], FL + 1.1, B + 0.9, T(0.46)); m.tube(spline([[NICHE[1] + 0.3, FL, B + 0.3], [NICHE[1] + 0.9, 13, B + 0.5], [NICHE[1] + 0.1, 21, B + 0.2], [NICHE[1] + 0.5, TOP, B + 0.3]], 3), 0.95, 7, T(0.42, { id: m.id() }));          // порог ниши и её столб — кривой, с корой
  // лаз: косяки, порог, притолока — во всё лицо, на высоте мерки; щит сдвинут вправо
  for (const x of [LAZ[0], LAZ[1]]) m.box(x - 0.7, FL - 0.8, F - 0.6, x + 0.7, CUT + 0.2, F + TH + 0.7, T(0.5)); m.box(LAZ[0] - 1.2, FL - 1.6, F - 0.8, LAZ[1] + 1.2, FL, F + TH + 0.9, T(0.6)); m.box(-W - TH - 0.6, CUT, F - 0.5, W + TH + 0.6, CUT + 1.3, F + TH + 0.8, T(0.74));
  for (let i = 0; i < 3; i++) m.box(LAZ[1] + 1.1 + i * 4.3, FL - 0.4, F + TH + 0.1, LAZ[1] + 5.3 + i * 4.3, CUT - 0.1, F + TH + 0.8, T(0.42 + 0.16 * roll(i, 51))); m.box(LAZ[1] + 1.1, FL + 3.6, F + TH + 0.7, LAZ[1] + 13.9, FL + 4.5, F + TH + 1.2, T(0.34));
  for (const x of [-W - TH, W + TH]) for (const z of [F + TH, B - TH]) m.box(x - 0.9, -1, z - 0.9, x + 0.9, TOP, z + 0.9, T(0.4)); wooden(); thatch(m); return m;
}

// ── САД ── жерди рядами, по каждой вилась плеть; срезано по шнуру, и шнур не сняли. Вьётся вьюнок всегда в одну сторону — вправо
const BEDS = [[-74, -17, 38, 60], [6, 33, 38, 60]];
export function buildGarden(m, g) {
  let n = 0; for (const [x0, x1, z0, z1] of BEDS) for (let z = z0 + 2, r = 0; z < z1; z += 8.6, r++) {
    const k = Math.round((x1 - x0) / 8.2), id = m.id(); for (let i = 0; i < k; i++) { const a = mix(x0, x1, i / k), b = mix(x0, x1, (i + 1) / k), p = (x, d, e) => [x, g(x, z + d) + e, z + d]; m.quad(p(a, 2.1, 0.1), p(b, 2.1, 0.1), p(b, 0, 1.1), p(a, 0, 1.1), SOIL(0.3, id)); m.quad(p(a, 0, 1.1), p(b, 0, 1.1), p(b, -2.1, 0.1), p(a, -2.1, 0.1), SOIL(0.3, id)); }
    m.tube([[x0 - 1, AS.CUT, z], [x1 + 1, AS.CUT, z]], 0.1, 3, { ...BONE, id: m.id() });
    for (let i = 0; i <= k; i++, n++) { const x = mix(x0, x1, i / k) + 1.2 * (roll(n, 1) - 0.5), zz = z + 0.5 * (roll(n, 2) - 0.5); pole(m, x, g(x, zz), zz, n); }
  }
  return m;
}
export function pole(m, x, y, z, n) {
  const H = AS.CUT - y + 1.6 + 0.8 * roll(n, 3), lx = 1.0 * (roll(n, 4) - 0.5), lz = 1.0 * (roll(n, 5) - 0.5), at = h => [x + lx * h / 24, y + h, z + lz * h / 24], R = 0.24; m.tube([at(-1), at(H)], R, 4, { ...BONE, id: m.id(), cap: true });
  const top = AS.CUT - y, turn = 2.2 + 0.7 * roll(n, 6), a0 = roll(n, 7) * TAU, S = Math.round(top / 0.95), id = m.id(), P = k => { const h = top * k / S, a = a0 + h / top * turn * TAU, [px, py, pz] = at(h), r = R + 0.3 + 0.35 * Math.sin(h * 1.3 + n); return [px + Math.sin(a) * r, py, pz + Math.cos(a) * r]; };
  for (let k = 0; k < S; k++) { const A = P(k), B = P(k + 1); m.quad(A, [A[0], A[1] + 0.5, A[2]], [B[0], B[1] + 0.5, B[2]], B, { ...NIGHT, id }); }
  { const [px, py, pz] = P(S); m.push().move(px, py + 0.3, pz); m.poly([[-0.6, -0.15, 0.35], [0.15, -0.05, 0.55], [0.55, 0.35, -0.1], [-0.2, 0.25, -0.55]], { ...BONE, id: m.id() }); m.pop(); }
  // черешки, на которых были цветы: срез светлый
  for (let k = 0; k < 4; k++) { const [px, py, pz] = P(Math.round(S * (0.3 + 0.19 * k + 0.1 * roll(n, k + 31)))), a = roll(n, k + 35) * TAU, l = 0.9 + 0.5 * roll(n, k + 39), ex = px + Math.sin(a) * l, ez = pz + Math.cos(a) * l, ey = py + 0.75 * l, c = Math.cos(a), d = Math.sin(a); m.quad([px, py + 0.1, pz], [px, py + 0.42, pz], [ex, ey + 0.16, ez], [ex, ey - 0.16, ez], { ...NIGHT, id }); m.poly([[ex - c * 0.36, ey + 0.1, ez + d * 0.36], [ex, ey - 0.2, ez], [ex + c * 0.36, ey + 0.1, ez - d * 0.36], [ex, ey + 0.46, ez]], { ...BONE, id: m.id() }); }
  for (let k = 0; k < 2; k++) { const q = Math.round(S * (0.2 + 0.42 * k + 0.2 * roll(n, k + 11))), [px, py, pz] = P(Math.min(S, q)), a = roll(n, k + 15) * TAU, s = 0.55 + 0.35 * roll(n, k + 19); leafDown(m, px, py, pz, a, s, n + k); }
}
// лист вьюнка: три лопасти, сердцем у черешка. Черешок — в нуле, лист висит вниз, лицом к +z
const LEAF = [[0, 0, 0], [-0.55, 0.5, 0], [-1.25, 0.3, 0.05], [-1.7, -0.75, 0.1], [-0.72, -0.95, 0.2], [0, -2.9, 0.3], [0.72, -0.95, 0.2], [1.7, -0.75, 0.1], [1.25, 0.3, 0.05], [0.55, 0.5, 0]];
function leafDown(m, x, y, z, a, s, n, tone = 0.3 + 0.3 * roll(n, 24), lift = 0.35 * (roll(n, 23) - 0.3), emis = 0) { m.push().move(x, y, z).rotY(a).move(0, -0.4 * s, 1.1 * s).rotX(lift).scale(s); m.poly(LEAF, T(tone, { id: m.id(), emis })); m.pop(); }
// камни под ногой: последний, у лаза, высокий — с него и влезают; под стойками домика — по камню
const STEPS = [[-6, 21.8, 5.6, 3.2, 2.6], [-7.6, 29.5, 3.4, 2.6, 1], [-4.2, 35.5, 3, 2.5, 0.9], [-7.4, 42, 3.4, 2.5, 0.9], [-4.6, 48.6, 3, 2.7, 0.9], [-7.2, 55, 3.2, 2.5, 0.9], [-5, 61, 3.4, 2.6, 0.9]];
export function buildStones(m, g) {
  const L = [...STEPS, ...[-1, 1].flatMap(s => [AS.F + AS.TH, AS.B - AS.TH].map(z => [s * (AS.W + AS.TH), z, 2.2, 2, 0.8]))];
  L.forEach(([x, z, a, b, h], i) => { const K = 9, R = f => Array.from({ length: K }, (_, k) => { const u = k / K * TAU, r = 1 + 0.22 * (roll(k, i + 31) - 0.5); return [x + Math.sin(u) * a * r * f, 0, z + Math.cos(u) * b * r * f]; }), y = g(x, z); m.loft([R(1.08).map(p => [p[0], y - 0.6, p[2]]), R(1).map(p => [p[0], y + h * 0.8, p[2]]), R(0.86).map(p => [p[0], y + h, p[2]])], { ...T(0.6 + 0.2 * roll(i, 33)), id: m.id(), cap: 'b' }); });
  // земля выровнена: песок причёсан граблями, борозды обходят камни и сходятся к лазу
  const id = m.id(), at = (x0, z) => { let x = x0; for (const [sx, sz, a, b] of STEPS) { const u = (x0 - sx) / (a + 1.4), v = (z - sz) / (b + 1.6); x += (x0 < sx ? -1 : 1) * 1.9 * Math.exp(-(u * u + v * v) * 1.1); } return x; }; for (let i = 0; i < 9; i++) { const x0 = AS.DOOR - 8.6 + i * 2.15; let was = null; for (let k = 0; k <= 26; k++) { const z = mix(64, 25, k / 26), x = at(x0, z), p = [[x - 0.13, g(x, z) + 0.12, z], [x + 0.13, g(x, z) + 0.12, z]]; if (was) m.quad(was[0], was[1], p[1], p[0], SOIL(0.18, id)); was = p; } }
  return m;
}

// ── ЦВЕТОК ── три вида одной воронки по девяти кольцам: [радиус, высота]. Раскрыт; бутон, скрученный вправо; отцвёл — край завернулся внутрь
const OPEN = [[0.2, 0], [0.25, 0.55], [0.3, 1.15], [0.44, 1.72], [0.84, 2.2], [1.34, 2.55], [1.8, 2.74], [2.16, 2.78], [2.42, 2.68]], BUD = [[0.2, 0], [0.27, 0.5], [0.34, 1.05], [0.43, 1.6], [0.47, 2.15], [0.42, 2.7], [0.31, 3.15], [0.18, 3.5], [0.03, 3.8]], SPENT = [[0.2, 0], [0.27, 0.45], [0.36, 0.95], [0.54, 1.45], [0.76, 1.9], [0.82, 2.3], [0.68, 2.55], [0.44, 2.45], [0.14, 2.1]];
// голубое — краска подлинника; emis 1 — без облаков (render.js, краска 0,66): сколько в ней бумаги, говорит tone. Зев белый, от него пять лучей, край темнее
const PAPER = [1, 1, 1, 0.62, 0.3, 0.14, 0.05, 0], RAY = [1, 1, 1, 0.9, 0.62, 0.5, 0.4, 0.3];
// open — 0 бутон … 1 раскрыт; spent — 0 … 1 отцвёл; fine — вблизи: лучи звезды и волна по краю; copy — обычной печатью: голубого в ней нет
export function flower(m, open, spent = 0, { fine = true, copy = false } = {}) {
  const step = copy ? 2 : 1, J = OPEN.length - 1, I = Array.from({ length: J / step + 1 }, (_, i) => i * step), K = fine ? 40 : copy ? 10 : 15, N = K / 5, ring = j => { const [ro, yo] = OPEN[j], u = j / J, e = smooth(open * 1.5 - 0.5 * (1 - u)), [rb, yb] = BUD[j], [rs, ys] = SPENT[j], r = mix(mix(rb, ro, e), rs, spent), y = mix(mix(yb, yo, e), ys, spent), tw = -(1 - open) * 2.9 * u - spent * 0.7 * u * u, fold = 0.2 * (1 - e) * Math.sin(Math.PI * u) + 0.22 * spent * u, lobe = u * u * e * (1 - spent); return Array.from({ length: K }, (_, k) => { const a = k / K * TAU, c = Math.cos(5 * a), q = r * (1 + fold * c + 0.018 * lobe * c); return [Math.sin(a + tw) * q, y + 0.08 * lobe * c, Math.cos(a + tw) * q]; }); }, R = I.map(ring), id = m.id();
  for (let i = 0; i + 1 < I.length; i++) for (let k = 0; k < K; k++) { const j = I[i], n = (k + 1) % K, ray = Math.min(k % N, N - 1 - k % N) === 0 && (fine || j < 4), w = ray ? RAY[j] : PAPER[j]; m.quad(R[i][k], R[i][n], R[i + 1][n], R[i + 1][k], copy ? (j < 2 ? T(0.25, { id }) : { ...BONE, id }) : w > 0.95 ? { ...BONE, id } : { tone: w, code: C.DAY, emis: 1, id }); }
}
// сутки цветка по часу p (0…1; 0,21 — полдень, 0,42 — сумерки, 0,55 — ночь, 0,92 — рассвет): open, spent; bud — растёт бутон на завтра (0…1); fell — сколько секунд, как упал отцветший, и dry — насколько он усох
export const DAY = { WAKE: [0.93, 0.985], CLOSE: [0.13, 0.2], FALL: 0.45, GROW: [0.45, 0.86], DRY: [0.55, 0.9], SEC: 720 };
export function hourOf(p) {
  const D = DAY; if (p >= D.WAKE[0]) return { open: smooth((p - D.WAKE[0]) / (D.WAKE[1] - D.WAKE[0])), spent: 0, bud: 1, fell: null, dry: 1 };
  if (p < D.FALL) return { open: 1, spent: smooth((p - D.CLOSE[0]) / (D.CLOSE[1] - D.CLOSE[0])), bud: 0, fell: null, dry: 1 };
  return { open: 0, spent: 0, bud: smooth((p - D.GROW[0]) / (D.GROW[1] - D.GROW[0])), fell: (p - D.FALL) * D.SEC, dry: smooth((p - D.DRY[0]) / (D.DRY[1] - D.DRY[0])) };
}
// пожар для него — рассвет: кромка близко — раскрыт, какой бы ни был час; ушла — живёт дальше своими сутками. u — сколько единиц пути огонь прошёл от этого места
export const glare = u => smooth((u + 110) / 70) * (1 - smooth((u - 240) / 160));
let b0 = null; const passed = () => { const F = burnNow(); return burnsAt(F) ? F - (b0 ??= burnAt(...AS.AT)) : -1e9; }, HH = AS.APEX + 6;
// бронза стоит на доске ниши; срез дошёл до пола — опустилась на землю
const SINK = burnW(HH) * cutAt(HH, AS.FL + 1);
export function vaseY(g, u = passed()) { const y1 = g(AS.VASE[0], AS.VASE[1]) + 0.1, y0 = AS.FL + 1.05; if (u < SINK) return y0; const s = timeOf(burnNow()) - timeOf((b0 ?? 0) + SINK); return Math.max(y1, y0 - 60 * s * s); }
function vase(m) { m.lathe([[1.35, 0], [1.42, 0.35], [1, 0.7], [1.45, 1.6], [1.62, 2.4], [1.15, 3.4], [0.55, 4.4], [0.45, 5.5], [0.6, 6.2], [1.02, 6.7]], 16, { ...T(0.34, { emis: 0.1 }), smooth: true, id: m.id() }); for (const y of [1.9, 3.1]) m.lathe([[y < 2 ? 1.56 : 1.36, y - 0.1], [y < 2 ? 1.64 : 1.42, y], [y < 2 ? 1.6 : 1.3, y + 0.1]], 16, { ...T(0.6, { emis: 0.14 }), smooth: true, id: m.id() }); m.poly(Array.from({ length: 12 }, (_, k) => [Math.sin(k / 12 * TAU) * 0.98, 6.68, Math.cos(k / 12 * TAU) * 0.98]), { ...NIGHT, id: m.id() }); }
// под вазой блюдце, тоже бронза, в нём вода — сколько накапало. Капля упала — от того места идёт круг, один, и сходит на нет. since — сколько секунд, как упала
const DISH = { R: 4.05, W: 3.65, Y: 0.34, DROP: [0.9, 3.3], RING: 1.5 };
function dish(m, since) {
  m.lathe([[2.5, 0], [3.8, 0.3], [DISH.R, 0.85], [DISH.W, 0.7], [DISH.W - 0.1, DISH.Y - 0.1]], 20, { ...T(0.34, { emis: 0.1 }), smooth: true, id: m.id() }); m.lathe([[DISH.R - 0.16, 0.8], [DISH.R + 0.02, 0.93], [DISH.R - 0.2, 0.92]], 20, { ...T(0.6, { emis: 0.14 }), smooth: true, id: m.id() }); m.poly(m.ring(20, DISH.Y, DISH.W), { tone: 0.1, code: C.WATER, emis: 0, id: m.id() });
  const u = since / DISH.RING; if (u < 0 || u >= 1) return; const r = 0.3 + 4.2 * u ** 0.75, w = 0.11 * (1 - u) + 0.015, N = 44, id = m.id(), [x0, z0] = DISH.DROP, at = (k, d) => { const a = k / N * TAU; return [x0 + Math.sin(a) * (r + d), DISH.Y + 0.04, z0 + Math.cos(a) * (r + d)]; }, wet = p => { const d = Math.hypot(p[0], p[2]); return d < DISH.W - 0.12 && d > 1.5; };
  for (let k = 0; k < N; k++) { const q = [at(k, -w), at(k, w), at(k + 1, w), at(k + 1, -w)]; if (q.every(wet)) m.quad(...q, { ...BONE, id }); }
}
// где сидит цветок над горлом и куда смотрит: к лазу и чуть вверх
const SEAT = [0.55, 8.1, 1], LOOK = [1.18, 0.16];
export function glowFlower(m, tk, calm, g, E = {}) {
  const u = passed(), h = hourOf(E.phase ?? 0), f = glare(u), open = Math.max(h.open * (1 - h.spent), f), spent = h.spent * (1 - f), D = E.x === undefined ? 0 : Math.hypot(E.x - AS.VASE[0], E.z - AS.VASE[1]), fine = D < 90, t = tk / 60, q = drip(t, D, E, open), leafy = T(0.4, { emis: 0.16 });
  // в сумерки отцветший срывается: мягко, но в тишине слышно
  if (K.fell !== null && h.fell !== null && K.fell < 0.5 && h.fell >= 0.5 && D < 70 && !E.paper && !E.seam) sound(E, 'вьюнок: упал', PAT, ...AS.VASE, { R: 80, lv: 0.05 }); K.fell = h.fell;
  m.push().move(AS.VASE[0], vaseY(g, u), AS.VASE[1]); dish(m, q.since); vase(m);
  // стебель, два листа, ус
  const nod = 0.03 * Math.exp(-3 * q.since) * Math.sin(9 * q.since); m.tube(spline([[0, 5.6, 0], [-0.1, 7, 0.1], [SEAT[0] * 0.6, 7.9, 0.4], [SEAT[0], SEAT[1], SEAT[2]]], 3), 0.13, 4, { ...leafy, id: m.id() });
  for (const [x, y, z, a, s, l, tn] of [[-0.4, 7.7, 0.25, -0.62, 1.3, -0.42, 0.5], [0.8, 7.2, 0.5, 0.75, 1.0, -0.05, 0.36]]) { m.push().move(x, y, z).rotY(a).move(0, 0, 0.5).rotX(l).scale(s); m.poly(LEAF, T(tn, { id: m.id(), emis: 0.16 })); m.pop(); }
  if (fine) m.tube(spline(Array.from({ length: 12 }, (_, k) => { const a = k * 0.95, r = 0.5 * (1 - k / 15); return [-0.5 - k * 0.1 + Math.sin(a) * r, 7.2 + k * 0.13, 0.5 + Math.cos(a) * r]; }), 2), 0.05, 3, { ...leafy, id: m.id() });
  // сам цветок; рядом, за ним, — бутон на завтра
  const face = (k, f1) => { m.push().move(...SEAT).rotY(LOOK[1]).rotX(LOOK[0] + nod + k).move(0, -0.2, 0); f1(); m.pop(); }, sepals = s => { const id = m.id(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; m.tri([Math.sin(a - 0.5) * 0.22 * s, 0, Math.cos(a - 0.5) * 0.22 * s], [Math.sin(a + 0.5) * 0.22 * s, 0, Math.cos(a + 0.5) * 0.22 * s], [Math.sin(a) * 0.46 * s, 1.1 * s, Math.cos(a) * 0.46 * s], { ...leafy, id }); } };
  if (h.fell === null || f > 0) face(0.5 * smooth(spent * 1.4 - 0.4) - 0.9 * (1 - open) * (1 - spent), () => { flower(m, open, spent, { fine }); sepals(1); });
  else { const s = mix(0.22, 1, h.bud); face(-0.9, () => { m.scale(s); flower(m, 0, 0, { fine }); sepals(1); }); }
  // отцветший: сорвался, лежит на доске и к утру усыхает
  if (h.fell !== null && f <= 0 && h.dry < 0.98) { const y = Math.max(0.5, SEAT[1] - 30 * h.fell * h.fell), k = smooth((SEAT[1] - y) / 5); m.push().move(SEAT[0] + 0.9 * k, y, SEAT[2] + 0.9 * k).rotY(0.7).rotX(mix(LOOK[0] + 0.5, 1.75, k)).scale(1 - 0.75 * h.dry); flower(m, 1, 1, { fine }); m.pop(); }
  // капля на нижнем лепестке; сорвалась — в блюдце
  if (q.size > 0.02) m.push().move(DISH.DROP[0], q.y, DISH.DROP[1]).scale(q.size).lathe([[0, -1], [0.75, -0.55], [0.8, 0], [0.35, 0.9], [0, 1.6]], 7, { ...BONE, smooth: true, id: m.id() }).pop();
  m.pop();
}
// капля: сидишь не шевелясь — набухает, падает; следующая — через столько же и ещё половину, реже и реже
const DRIP = { REACH: 34, FIRST: 3.2, SWELL: 1.9, FALL: 0.36 }; export const K = { t: null, at: 0, n: 0, hit: -1e9, fell: null };                      // K — часы капли: когда начнёт набухать, сколько уже упало, когда упала последняя; fell — сколько секунд, как сорвался отцветший
export const TING = [1.5, b => b.hit(1, [[1244, 0.9, 0.34], [2530, 0.45, 0.2], [3390, 0.3, 0.13], [622, 0.35, 0.4]], 0.5).drops(0.5, 2, 900, 1500, 0.02, 0)], PAT = [0.25, b => b.hiss(0.6, 300, 1700, 0.1, 0, 0.2).hit(0.5, [[210, 0.8, 0.012], [420, 0.5, 0.008]], 3)];
function drip(t, D, E, open) {
  const sit = D < DRIP.REACH && (E.still || 0) > 0.6 && E.z > AS.NICHE[2] && E.z < AS.F && !E.paper; if (K.t !== null && t < K.t) K.hit = -1e9;      /* часы мира пошли назад */ if (!sit || K.t === null || t < K.t) { K.t = t; K.at = t + DRIP.FIRST; K.n = 0; } else K.t = t;
  const low = SEAT[1] - 1.9 * open + 0.3, u = t - K.at, since = t - K.hit; if (!sit || u < 0) return { size: 0, y: low, since };
  const s = smooth(u / DRIP.SWELL), v = u - DRIP.SWELL - 0.2; if (v < 0) return { size: 0.2 * s, y: low - 0.1 * s, since }; if (v < DRIP.FALL) return { size: 0.18, y: low - 0.1 - (low - 0.1 - DISH.Y) * (v / DRIP.FALL) ** 2, since };
  K.hit = t; K.n++; K.at = t + DRIP.FIRST * 1.5 ** K.n; sound(E, 'вьюнок: капля', TING, ...AS.VASE, { R: 60, lv: 0.055, rate: 0.985 + 0.03 * roll(K.n, 61) }); return { size: 0, y: low, since: 0 };
}

// ── ЗА ДОМОМ ── всё, что не поместилось. Куча на краю уступа, часть скатилась; сюда же брошены плети, корзина и серп
const HEAP = [-5, -37.5, 13, 8.4, 6.8], heapH = (x, z) => { const u = (x - HEAP[0]) / HEAP[2], v = (z - HEAP[1]) / HEAP[3], d = u * u + v * v; return d >= 1 ? 0 : HEAP[4] * (1 - d) ** 0.75 * (0.88 + 0.12 * Math.sin(x * 0.8 + z * 0.6)); };
// брошенный цветок: раструб в десять граней, звезда из пяти лучей, край смялся, зев тёмный; краски подлинника в нём нет
function dud(m, r, tone) { const K = 10, P = (q, y, k) => { const a = k / K * TAU, c = Math.cos(5 * a), f = y > 0 ? 1 + 0.2 * c : 1; return [Math.sin(a) * q * f, y - (y > 0 ? 0.2 * r * c : 0), Math.cos(a) * q * f]; }, id = m.id(); for (let k = 0; k < K; k++) { const A = P(0.28 * r, 0, k), B = P(0.28 * r, 0, k + 1), C1 = P(r, 0.62 * r, k + 1), D = P(r, 0.62 * r, k); m.quad(A, B, C1, D, k % 2 ? T(0.6 * tone, { id, emis: 0.3 }) : tone > 0.95 ? { ...BONE, id } : T(tone, { id, emis: 0.34 })); } m.poly([0, 2, 4, 6, 8].map(k => P(0.28 * r, 0, k)), { ...NIGHT, id: m.id() }); }
export function buildHeap(m, g) {
  const [hx, hz, rx, rz] = HEAP, N = 18, id = m.id(), P = (k, f) => { const a = k / N * TAU, x = hx + Math.sin(a) * rx * f, z = hz + Math.cos(a) * rz * f; return [x, g(x, z) + (f >= 1 ? -0.3 : heapH(x, z) - 0.5), z]; }; m.loft([1, 0.85, 0.62, 0.36, 0.1, 0.01].map(f => Array.from({ length: N }, (_, k) => P(k, f))), { ...T(0.1), id, hatch: 'ring' });
  for (let i = 0; i < 11; i++) { const a = roll(i, 71) * TAU, f = 0.25 + 0.75 * roll(i, 72), b = a + 0.9 * (roll(i, 73) - 0.5) + 0.7, x = hx + Math.sin(a) * rx * f * 0.8, z = hz + Math.cos(a) * rz * f * 0.8, l = 5 + 6 * roll(i, 74), at = u => { const X = x + Math.sin(b) * l * u + 1.2 * Math.sin(u * 7 + i), Z = z + Math.cos(b) * l * u + 1.2 * Math.cos(u * 6 + i * 2); return [X, g(X, Z) + heapH(X, Z) + 0.5 + 1.8 * Math.sin(Math.PI * u) * roll(i, 75), Z]; }; m.tube(spline([0, 0.33, 0.66, 1].map(at), 2), 0.17, 3, T(0.5, { id: m.id() })); }
  for (let i = 0; i < 70; i++) { const on = i < 54, a = (i * 0.381966) % 1 * TAU, f = on ? Math.sqrt((i + 0.5) / 54) * 0.94 : 1.05 + 0.5 * roll(i, 81), x = hx + Math.sin(a) * rx * f, z = hz + Math.cos(a) * rz * f - (on ? 0 : 1.5 + 7 * roll(i, 82) * (Math.cos(a) < 0.2 ? 1 : 0)), y = g(x, z) + heapH(x, z); m.push().move(x, y + 0.5, z).rotY(a + 1.6 * (roll(i, 83) - 0.5)).rotX(on ? 0.35 + 0.95 * f * (0.45 + 0.55 * roll(i, 84)) : 1.0 + 0.5 * roll(i, 84)); dud(m, 1.2 + 0.7 * roll(i, 85), [1, 0.84, 0.66, 1][i % 4]); m.pop(); }
  // корзина на боку, серп в дерне
  { const x = hx + 15.5, z = hz + 5.5; m.push().move(x, g(x, z) + 3.1, z).rotY(-0.9).rotX(1.15); m.lathe([[1.6, -2.4], [3.1, -2.2], [3.9, 0.4], [4.1, 1.6]], 12, { ...T(0.52), smooth: true, id: m.id() }); m.lathe([[4.1, 1.4], [4.45, 1.7], [4.1, 2]], 12, { ...T(0.8), smooth: true, id: m.id() }); for (let i = 0; i < 5; i++) { const a = i * 2.4; m.push().move(Math.sin(a) * 1.8, 0.7, Math.cos(a) * 1.8).rotY(a).rotX(0.5); dud(m, 1.3, [1, 0.7][i % 2]); m.pop(); } m.pop(); }
  { const x = hx - 13, z = hz + 7.4, i0 = m.i.length; m.push().move(x, g(x, z), z).rotY(0.5).rotZ(-0.34); m.tube([[0, 1.2, 0], [0, 8.6, 0]], 0.48, 6, { ...T(0.5), id: m.id(), cap: true }); woodMark(m, i0); m.pop(); m.push().move(x + 0.5, g(x, z) + 1.4, z).rotY(0.5); const Q = k => { const a = -0.3 + k / 7 * 2.1, r = 4.2, w = 0.75 * Math.sin(Math.PI * (0.12 + 0.88 * (1 - k / 7))); return [[Math.sin(a) * (r - w), 0.25 + Math.cos(a) * 0.2, Math.cos(a) * (r - w) - 4], [Math.sin(a) * (r + w), -0.2, Math.cos(a) * (r + w) - 4]]; }, blade = m.id(); for (let k = 0; k < 7; k++) { const [a, b] = Q(k), [c, d] = Q(k + 1); m.quad(a, b, d, c, { ...BONE, id: blade }); } m.pop(); }
  return m;
}
// ── НЕ ЗАМЕТИЛИ ── жердь прислонили за домом; плеть по ней ушла на крышу, по дальнему скату — до самой макушки, обвила горшок и выглянула. Она цветёт тем же часом, что и тот, в нише
const ROOFAT = (u, x) => { const h = mix(AS.OUT, 2.6, u), y = mix(AS.EAVE + 4.4, AS.APEX, u ** 0.94); return [x, y + 0.5, -h - 0.35]; }, LEAN = [[17.5, 0, -35.5], [14.6, 28.6, -29.2]];
const VINE = (() => { const P = [], [A, B] = LEAN; for (let k = 0; k <= 22; k++) { const u = k / 22, a = u * 3.4 * TAU; P.push([mix(A[0], B[0], u) + Math.sin(a) * 0.75, mix(A[1], B[1], u), mix(A[2], B[2], u) + Math.cos(a) * 0.75]); } for (const [u, x] of [[0.03, 14], [0.12, 11.4], [0.22, 12.6], [0.34, 8.4], [0.46, 9.3], [0.58, 5.4], [0.7, 5.6], [0.82, 2.8], [0.93, 2.4]]) P.push(ROOFAT(u, x)); for (let k = 0; k <= 5; k++) { const a = Math.PI + 0.6 + k / 5 * 3.5; P.push([Math.sin(a) * 3.6, AS.APEX + 0.6 + k * 0.75, Math.cos(a) * 3.6]); } return P; })();
const STRAY = [[14, 1], [24, -0.4], [26, 0.7], [28, -0.6], [30, 0.5]], TIP = [3.1, AS.APEX + 6.6, 2.6];                       // на каких узлах плети цветы и куда повёрнуты; TIP — последний, у горшка: его видно и с дороги
export function buildVine(m, g) {
  const [A, B] = LEAN, y0 = g(A[0], A[2]); m.tube([[A[0], y0 - 1, A[2]], B, B.map((v, i) => v + (B[i] - A[i]) * 0.05)], 0.34, 5, { ...T(0.8, { emis: 0.04 }), id: m.id(), cap: true });
  const P = VINE.map(([x, y, z], i) => [x, i < 23 ? mix(y0, B[1], y / B[1]) : y, z]); m.tube(spline(P, 2), 0.2, 3, { ...T(0.3, { emis: 0.05 }), id: m.id() });
  for (let i = 3; i < P.length - 2; i++) { const [x, y, z] = P[i], n = i < 23 ? 1 : 2; if (i < 23 && i % 3) continue; for (let k = 0; k < n; k++) { const s = 0.95 + 0.5 * roll(i, k + 91); if (i < 23) leafDown(m, x, y + 0.6, z, roll(i, 92) * TAU, s, i, 0.42 + 0.2 * roll(i, 93), 0.1, 0.05); else { m.push().move(x + (k ? 1 : -1) * (0.5 + 0.8 * roll(i, 94)), y + 0.35, z - 0.3).rotY(Math.PI).rotX(-0.84).rotZ((k ? 1 : -1) * (0.5 + 0.6 * roll(i, 95))).scale(s); m.poly(LEAF, T(0.42 + 0.22 * roll(i, k + 96), { id: m.id(), emis: 0.05 })); m.pop(); } } }
  return m;
}
export function liveVine(m, tk, E) {
  const h = hourOf(E.phase ?? 0), open = h.fell === null ? h.open : 0, w = E.calm ? 0 : (E.wind || 0), one = (x, y, z, yaw, tilt, s) => { m.push().move(x, y, z).rotY(yaw).rotX(tilt + 0.05 * w * Math.sin(tk * 0.05 + x)).scale(s * (open ? 1 : 0.55 + 0.3 * h.bud)); flower(m, open, h.spent, { fine: false, copy: true }); m.pop(); };
  for (const [i, t] of STRAY) { const [x, y, z] = VINE[i]; one(x + t * 0.6, y + 0.8, z - 0.5, Math.PI + 0.5 * t, 0.75, 0.85); }
  // ус с последним цветком качается над макушкой
  const d = 0.35 * w * Math.sin(tk * 0.037), T0 = VINE[VINE.length - 1], t = [TIP[0] + d, TIP[1], TIP[2] + 0.5 * d]; m.tube(spline([T0, [mix(T0[0], t[0], 0.5) + 0.5, mix(T0[1], t[1], 0.55), mix(T0[2], t[2], 0.5)], t], 3), 0.15, 3, { ...T(0.7, { emis: 0.1 }), id: m.id() }); m.tube(spline(Array.from({ length: 9 }, (_, k) => { const a = k * 0.9 + 2, r = 0.9 * (1 - k / 11); return [T0[0] - 1.4 - k * 0.12 + d * 0.6 + Math.sin(a) * r, T0[1] + 1.2 + k * 0.42, T0[2] + Math.cos(a) * r]; }), 2), 0.1, 3, { ...T(0.7, { emis: 0.1 }), id: m.id() }); one(...t, 0.25, 0.9, 0.95);
}

// ── ПОЛ ── внутри сидят, в лаз лезут согнувшись: пол, который слышит игра, ниже нарисованного — глаз и опускается (main.js footY + EYE). Снаружи сгибаются заранее, на последних камнях
const eyeIn = z => mix(AS.SIT, AS.BOW - AS.FL, smooth((z - 2) / (AS.F - 3)));             // глаз над полом: в глубине — сидящий, у лаза — ползущий
export const roomFloor = (x, z) => (Math.abs(x) < AS.W + AS.TH && z > AS.NICHE[2] && z < AS.F + AS.TH ? AS.FL + eyeIn(z) - AS.EYE : undefined);
export function pathFloor(x, z, g) { const [far, near] = AS.BEND, side = 1 - smooth((Math.abs(x - AS.DOOR) - 7) / 9), k = side * (1 - smooth((z - near) / (far - near))); return z >= AS.F + AS.TH && z < far && k > 0.01 ? mix(g(x, z), AS.BOW - AS.EYE, k) : undefined; }

export const ROWS = [
  ['path_asagao', AS.AT, { stone: true }, buildStones, 1, [0, 0], [], [-80, 42, -52, 64], { view: [75, -6], glow: { build: glowFlower, every: d => (d < 60 ? 0 : d < 300 ? 4 : 60) } }],
  ['path_asagao_hut', AS.AT, { of: 'path_asagao' }, buildHut, 1, [0, 0], [[-18.5, -11.5, -15.5, 19], [11.5, 18.5, -15.5, 19], [-18.5, LAZ[0] + 1.4, 11.4, 19], [LAZ[1] - 1.4, 18.5, 11.4, 19], [-18.5, 18.5, -27, -10]], null, { floor: roomFloor, floorBox: [-AS.W, AS.W, AS.B, AS.F + AS.TH], step: 'moss' }],
  ['path_asagao_garden', AS.AT, { of: 'path_asagao' }, buildGarden, 1, [0, 0], [[-77, -15.5, 37, 60.5], [4.5, 35, 37, 60.5]], null, { floor: pathFloor, floorBox: [-24, 12, AS.F + AS.TH, AS.BEND[0]], step: 'path' }],
  ['path_asagao_heap', AS.AT, { of: 'path_asagao' }, buildHeap, 1, [0, 0], [[-11, -37.5, 7.6], [-3, -37.5, 7.6], [3, -37.5, 6], [10.5, -32, 4.4]], null, {}],
  ['path_asagao_vine', AS.AT, { of: 'path_asagao' }, buildVine, 1, [0, 0], [[17.5, -35, 2.4]], null, { live: liveVine, lives: [], own: d => (d < 220 ? 2 : 40) }],
];
export const KEYS = [];
