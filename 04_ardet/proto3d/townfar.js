// ═══════════════════════════════════════
// МЕСТА ГОРОДКА В ОБЪЁМЕ · дальний круг и земля — этап 1б плана (weave/MODEL_PLAN_2026-12-11.md; слово автора 11.12:
// «да, доделывай городок»). Формы собраны по рисункам игры (sprites/locations/canon.js, index.js), в их мерах:
// единица — точка рисунка; оси — как в town.js (x вправо, y вверх, z к смотрящему; начало — середина низа места).
// Что лежит в земле (кратер, пропасть, озеро, русло, подвал, лестница крипты), лежит в ней и здесь: в земле пробы под
// формой вырезан проём (строка таблицы: holes), землю в нём даёт сама форма — от высоты земли по кромке (g) вниз.
// Где по форме можно пройти ниже земли (чаша кратера, дно русла, ступени), у неё свой пол под ногами (floor).
// Краски — канона; тёплого нет; киноварь — только там, где она в рисунке (вентиль, черта на табличке).
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { C } from './mesh.js';
import { T, wall, hh, BONE, BONE_D, NIGHT, WOOD, IRON, RED_S } from './models.js';
import { STONE, MOSS, RUST, SHADE, ball, courses, arc } from './town.js';
import { RIPPLE, rippleAt, peckAt, PECKS } from './deedfx.js';
import { AIR } from './skyair.js';
import { oilPack } from './oilfilm.js';

const TAU = Math.PI * 2;
// грань-земля: растром, как земля пробы (mesh.js: C.GROUND); номер 0 — без контура на стыке с землёй
const G = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more }), WA = (tone, more) => ({ tone, code: C.WATER, emis: 0, ...more }), LINE = { tone: 1, code: C.BONE, emis: 0 };
const lerp = (a, b, t) => a + (b - a) * t, sm = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// нормаль грани (по Ньюэллу, без длины) и её середина
const nrm = pts => { let nx = 0, ny = 0, nz = 0; for (let k = 0; k < pts.length; k++) { const u = pts[k], v = pts[(k + 1) % pts.length]; nx += (u[1] - v[1]) * (u[2] + v[2]); ny += (u[2] - v[2]) * (u[0] + v[0]); nz += (u[0] - v[0]) * (u[1] + v[1]); } return [nx, ny, nz]; };
const mid = pts => pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length, a[2] + q[2] / pts.length], [0, 0, 0]);
// грань лицом к точке at; без at — лицом вверх (земля, вода). Обход подбирается сам
export const face = (m, pts, ink, at) => { const n = nrm(pts), c = at ? mid(pts) : null, d = at ? n[0] * (at[0] - c[0]) + n[1] * (at[1] - c[1]) + n[2] * (at[2] - c[2]) : n[1]; return m.poly(d >= 0 ? pts : pts.slice().reverse(), ink); };
// полоса между двумя замкнутыми контурами равной длины; ink — краска или функция номера звена
export const band = (m, A, B, ink, at) => { for (let k = 0; k < A.length; k++) { const k2 = (k + 1) % A.length; face(m, [A[k], A[k2], B[k2], B[k]], typeof ink === 'function' ? ink(k) : ink, at); } };
// овал на земле: n точек; y — число или функция (x, z, k)
export const oval = (n, cx, cz, rx, rz, y = 0) => Array.from({ length: n }, (_, k) => { const u = k / n * TAU, x = cx + Math.sin(u) * rx, z = cz + Math.cos(u) * rz; return [x, typeof y === 'function' ? y(x, z, k) : y, z]; });
// самая низкая земля по овалу — от неё меряется дно и вода
const lowest = (g, cx, cz, rx, rz, n = 20) => Math.min(...oval(n, cx, cz, rx, rz, g).map(p => p[1]));
// труба вдоль x: гладкая, один номер; r — число или функция номера пояса; skip(k, j) — какие клетки пропустить
function pipeX(m, xs, cy, cz, r, n, ink, skip) {
  const a = m.st8({ ...ink, id: ink.id ?? m.id() }), R = typeof r === 'function' ? r : () => r;
  const rows = xs.map((x, j) => Array.from({ length: n + 1 }, (_, k) => { const an = k / n * TAU, rr = R(j); return m.vert(m.V(x, cy + Math.sin(an) * rr, cz + Math.cos(an) * rr), m.D(0, Math.sin(an), Math.cos(an)), a); }));
  for (let j = 0; j < xs.length - 1; j++) for (let k = 0; k < n; k++) { if (skip && skip(k, j)) continue; const A = rows[j], B = rows[j + 1]; m.i.push(A[k], B[k], B[k + 1], A[k], B[k + 1], A[k + 1]); }
}
const discX = (m, x, cy, cz, r, n, ink, dir) => face(m, Array.from({ length: n }, (_, k) => [x, cy + Math.sin(k / n * TAU) * r, cz + Math.cos(k / n * TAU) * r]), ink, [x + dir * 50, cy, cz]);
// упоры овала кругами вдоль длинной оси (в мерах формы): идущий в воду и в пропасть не заходит
const ovalStops = (cx, cz, rx, rz) => [0, 0.3, -0.3, 0.56, -0.56, 0.78, -0.78].map(t => [cx + rx * t, cz, rz * Math.sqrt(1 - t * t) * 0.98]);

// ── РЖАВЫЙ ТРУБОПРОВОД ── «Труба большого диаметра. Немецкая сталь. Этикетки содраны, уцелела одна… В боку — пробоина.
// Края оплавлены внутрь. На бетоне рядом, мелом: дата, час, место. Под чертой — четыре версии, кто сделал. Все четыре
// перечёркнуты. Пятая строка — пустая». Сцена «Вентиль»: красное колесо, приржавело. Меры — с рисунка: ось на тринадцати,
// радиус шесть; швы сварки через двадцать; слева глухой фланец, справа переход на малую трубу; три бетонные опоры
const PIPE = { CY: 13, R: 6 };
export function buildPipeline(m) {
  const { CY, R } = PIPE, N = 16, cuts = [-39, -22, -2, 18, 34];
  for (let s = 0; s < 4; s++) {
    const xs = []; for (let x = cuts[s]; x <= cuts[s + 1] + 1e-6; x += 2) xs.push(x);
    // пробоина — в третьем звене, в боку к идущему, чуть выше оси
    pipeX(m, xs, CY, 0, R, N, T(0.3 + (s & 1 ? 0.05 : 0)), s === 2 ? (k, j) => xs[j] >= 4 && xs[j] < 10 && (k === 0 || k === 1 || k === N - 1) : null);
  }
  pipeX(m, [-2, 18], CY, 0, R - 0.45, N, SHADE); for (const [x, d] of [[-2, 1], [18, -1]]) discX(m, x, CY, 0, R - 0.45, N, SHADE, d);   // нутро: темно
  { const id = m.id(), o = T(0.6, { id }), P = (x, an, r) => [x, CY + Math.sin(an) * r, Math.cos(an) * r], a0 = -TAU / N, a1 = 2 * TAU / N, at = [7, CY + 2, 30];   // края оплавлены внутрь
    face(m, [P(4, a1, R), P(10, a1, R), P(9.6, a1 - 0.14, R - 1.5), P(4.4, a1 - 0.14, R - 1.5)], o, at); face(m, [P(4, a0, R), P(10, a0, R), P(9.4, a0 + 0.12, R - 1.4), P(4.6, a0 + 0.12, R - 1.4)], o, at);
    face(m, [P(4, a0, R), P(4, a1, R), P(4.7, a1 - 0.14, R - 1.5), P(4.7, a0 + 0.12, R - 1.4)], T(0.44, { id }), at); face(m, [P(10, a0, R), P(10, a1, R), P(9.3, a1 - 0.14, R - 1.5), P(9.3, a0 + 0.12, R - 1.4)], T(0.5, { id }), at);
    for (const [x, an] of [[5.4, a1], [7.6, a0], [8.8, a1]]) m.tube([P(x, an, R - 0.2), P(x + 0.2, an + (an > 0 ? -0.2 : 0.16), R - 2.6)], 0.22, 3, o); }                              // капли стали — внутрь
  for (const x of [-22, -2, 18]) pipeX(m, [x - 0.6, x + 0.6], CY, 0, R + 0.45, N, T(0.44));                                                 // швы сварки
  pipeX(m, [-41, -39], CY, 0, 7.6, N, T(0.36)); discX(m, -41, CY, 0, 7.6, N, T(0.4), -1); discX(m, -39, CY, 0, 7.6, N, T(0.3), 1);            // глухой фланец
  { const id = m.id(); for (let k = 0; k < 8; k++) { const an = (k + 0.5) / 8 * TAU, y = CY + Math.sin(an) * 6.6, z = Math.cos(an) * 6.6; m.box(-41.6, y - 0.45, z - 0.45, -41, y + 0.45, z + 0.45, T(0.2, { id })); } }   // болты
  pipeX(m, [34, 41], CY, 0, j => (j ? 3 : R), N, T(0.24)); pipeX(m, [41, 45], CY, 0, 3, N, T(0.2)); discX(m, 45, CY, 0, 2.6, N, SHADE, 1); pipeX(m, [44.4, 45.2], CY, 0, 3.3, N, T(0.34));   // переход на малую
  for (const cx of [-28, 0, 28]) { m.box(cx - 4, -6, -7.5, cx + 4, 9, 7.5, STONE(-0.04)); m.box(cx - 4.6, -6, -8.4, cx + 4.6, 2, 8.4, STONE(-0.12)); }   // бетонные опоры — ложементом
  // уцелевшая этикетка и два клочка от содранных
  { const lab = (x0, x1, an, hh2, ink) => { const r = R + 0.1, c = [0, CY + Math.sin(an) * r, Math.cos(an) * r], t = [0, Math.cos(an), -Math.sin(an)]; face(m, [[x0, c[1] - t[1] * hh2, c[2] - t[2] * hh2], [x1, c[1] - t[1] * hh2, c[2] - t[2] * hh2], [x1, c[1] + t[1] * hh2, c[2] + t[2] * hh2], [x0, c[1] + t[1] * hh2, c[2] + t[2] * hh2]], ink, [x0, c[1] + Math.sin(an) * 20, c[2] + Math.cos(an) * 20]); };
    lab(-16, -10, 0.45, 2, { ...BONE_D, id: m.id() }); { const id = m.id(); TOWN_INK.pipe(m, { R, CY }); }
    lab(-33, -31.4, 0.3, 0.9, T(0.56)); lab(24, 26.2, 0.7, 0.7, T(0.5)); }
  // вентиль на трубе: шток, красное колесо — приржавело
  m.box(-10.6, CY + R - 0.4, -0.6, -9.4, CY + R + 4.4, 0.6, IRON); m.box(-11.4, CY + R - 0.2, -1.4, -8.6, CY + R + 1, 1.4, T(0.22));
  { const y = CY + R + 4.6, pts = Array.from({ length: 13 }, (_, k) => [-10 + Math.sin(k / 12 * TAU) * 3.6, y, Math.cos(k / 12 * TAU) * 3.6]); m.tube(pts, 0.5, 4, { ...RED_S, id: m.id() });
    for (let k = 0; k < 3; k++) { const an = k / 3 * TAU + 0.4; m.tube([[-10, y, 0], [-10 + Math.sin(an) * 3.4, y, Math.cos(an) * 3.4]], 0.3, 3, IRON); } }
  // бетон рядом, наклонён к идущему: мелом — три строки, черта, четыре версии (все перечёркнуты), пятая пустая
  m.push().move(5, 2.4, 13.5).rotX(0.5); m.box(-15, 0, -5.5, 15, 3, 5.5, T(0.2));
  TOWN_INK.slab(m, { y: 3.03 });
  m.pop();
  return m;
}

// ── КРАТЕР ── «Монета расплавила песок… Жар сплавил стороны в одну поверхность. Ни орла, ни решки — гладкий диск…
// В центре — мох. Гуще всего там, где было горячее всего». Чаша в песке: вал по кромке, склоны, дно спеклось в стекло —
// блик полосой, трещины лучами; в середине монета плашмя, вокруг мох. На карте чаша овалом (карта сжимает глубину),
// здесь — круглая (п). Вал поднят над землёй, дно — ниже земли: в чашу можно сойти
const CR = { Z: -20, R0: 19.5, RC: 15, RI: 14, RF: 8.5, RIM: 2.6, DEEP: 5.5 };
// высота чаши (в мерах формы, от её начала); g — земля под формой; за подошвой вала — undefined: там земля
export function craterY(x, z, g) {
  const dz = z - CR.Z, r = Math.hypot(x, dz); if (r >= CR.R0) return undefined;
  const ux = r > 1e-6 ? x / r : 1, uz = r > 1e-6 ? dz / r : 0, at = q => g(ux * q, CR.Z + uz * q);
  const floor = (g.crFloor ??= lowest(g, 0, CR.Z, CR.RC, CR.RC) - CR.DEEP), crest = at(CR.RC) + CR.RIM;
  if (r >= CR.RC) return lerp(crest, at(CR.R0), sm((r - CR.RC) / (CR.R0 - CR.RC)));
  if (r >= CR.RI) return crest;
  if (r >= CR.RF) return lerp(crest, floor, sm((CR.RI - r) / (CR.RI - CR.RF)));
  return floor;
}
export function buildCrater(m, g) {
  const N = 48, Y = (x, z) => craterY(x, z, g), t0 = g.tone ?? 0.34;                                 // песок спёкся: вал светлее земли, склон чаши темнее
  const rings = [[CR.R0 + 0.6, t0, (x, z) => g(x, z) - 0.5], [CR.R0 - 0.01, t0], [17.2, t0 + 0.06], [CR.RC, t0 + 0.14], [CR.RI, t0 + 0.24], [12.6, t0 - 0.02], [11.2, t0 - 0.08], [9.8, t0 - 0.13], [CR.RF, t0 - 0.18]];
  let A = null; const ids = [0, m.id(), m.id()];
  for (let j = 0; j < rings.length; j++) { const [r, tone, yf] = rings[j], B = oval(N, 0, CR.Z, r, r, yf || Y);
    if (A) band(m, A, B, G(tone, { id: ids[j <= 3 ? 0 : j === 4 ? 1 : 2] })); A = B; }
  const fl = craterY(0, CR.Z, g), gid = m.id();
  face(m, oval(N, 0, CR.Z, CR.RF, CR.RF, fl), G(0.1, { id: gid }));                                  // дно — стекло
  m.push().move(0, fl, CR.Z);
  { const id = gid; for (let k = 0; k < 7; k++) { const u = k / 7 * TAU + 0.3, c = Math.cos(u), s = Math.sin(u); face(m, [[c * 3.8 - s * 0.12, 0.03, s * 3.8 + c * 0.12], [c * 6.6 - s * 0.05, 0.03, s * 6.6 + c * 0.05], [c * 6.6 + s * 0.05, 0.03, s * 6.6 - c * 0.05], [c * 3.8 + s * 0.12, 0.03, s * 3.8 - c * 0.12]], { ...SHADE, id }); } }   // трещины лучами
  { const id = gid; for (let k = 0; k < 8; k++) { const x = -5.6 + k * 1.1, z = -2.4 + k * 0.32; m.box(x, 0.03, z - (k > 1 && k < 6 ? 0.3 : 0.14), x + 1.1, 0.06, z + (k > 1 && k < 6 ? 0.3 : 0.14), { ...LINE, id }); } for (const [dx, dz] of [[-4.4, 1.6], [5.2, -1.6], [3, 2.4]]) m.box(dx, 0.03, dz, dx + 0.4, 0.06, dz + 0.4, { ...LINE, id }); }   // блик полосой, искры неба
  { const id = gid; for (let k = 0; k < 46; k++) { const u = hh(k, 1, 3) * TAU, d = 1.9 + Math.pow(hh(k, 1, 5), 1.6) * 3.6, w = d < 3 ? 0.55 : 0.4, x = Math.cos(u) * d, z = Math.sin(u) * d; m.box(x - w, 0.03, z - w, x + w, d < 3 ? 0.5 : 0.25, z + w, G(d < 3 ? 0.42 : 0.3, { id })); } }   // мох — к монете гуще
  m.lathe([[1.9, 0], [1.9, 0.34]], 14, { smooth: true, ...T(0.46) }); m.poly(m.ring(14, 0.34, 1.9), { ...LINE, id: m.id() });   // монета: гладкий диск — ни орла, ни решки
  m.pop();
  return m;
}

// ── ПРОПАСТЬ ── «Дыра в земле шириной с уставной окоп на отделение. Края обвалились — но обвал слишком ровный, будто
// копали изнутри. Из темноты тянет: сырость, казённая каша, хлорка…» Овал, как на карте (окоп длинен); стенки вниз
// пластами, каждый темнее, дно — ночь; по кромке камни обвала — через равный шаг
const PIT = { Z: -15, RX: 22, RZ: 12, DEEP: 46 };
export function buildPit(m, g) {
  const { Z, RX, RZ, DEEP } = PIT, N = 96, at = [0, -DEEP / 2, Z], t0 = g.tone ?? 0.27;   // кромка — часто: пропасть лежит у вала, земля там круто ходит
  const rim = oval(N, 0, Z, RX * 1.012, RZ * 1.012, (x, z) => g(x, z) - 0.05), y0 = Math.min(...rim.map(p => p[1]));
  let A = rim;                                                                                      // стенки — земля: пласт за пластом темнее
  for (const [f, d, ink] of [[0.975, -2.6, G(t0 * 0.95)], [0.955, -7, T(0.26)], [0.94, -14, T(0.2)], [0.93, -25, T(0.13)], [0.93, -DEEP, T(0.06)]]) { const B = oval(N, 0, Z, RX * f, RZ * f, y0 + d); band(m, A, B, { ...ink, id: m.id() }, at); A = B; }   // верх — земля, ниже — тёмная стена в светлый штрих: пласты
  m.poly(A, SHADE);                                                                                 // дно: ночь
  // обвал — слишком ровный, будто копали изнутри: отвал по кромке одинаковыми кучками через равный шаг; под каждой на уступе — комья
  for (let k = 0; k < 16; k++) { const u = (k + 0.5) / 16 * TAU, x = Math.sin(u) * RX * 1.13, z = Z + Math.cos(u) * RZ * 1.22, y = g(x, z);
    m.push().move(x, y - 0.25, z).lathe([[2.3, 0], [1.5, 0.9], [0.5, 1.45], [0, 1.5]], 7, { smooth: true, ...G(t0 + 0.07) }); m.pop();
    const xi = Math.sin(u + 0.08) * RX * 0.955, zi = Z + Math.cos(u + 0.08) * RZ * 0.955; m.box(xi - 0.6, y0 - 7.4, zi - 0.45, xi + 0.6, y0 - 6.8, zi + 0.45, G(t0 * 0.9, { id: m.id() })); }
  TOWN_INK.pit(m, { g });
  return m;
}

// ── ТОКСИЧНОЕ ОЗЕРО ── «Неподвижная зелёная поверхность химического супа. На берегу скелеты рыб… На столбе у воды
// табличка: „ВОДОЁМ ЗАРЫБЛЕН. ЛОВ ЗАПРЕЩЁН“». Контур — как в рисунке (lkE); вода лежит ниже земли: берег спускается
// к ней от высоты земли; гладь стоит — блики длинными строками, корка у воды белёсая; на иле — скелеты головами к воде;
// столб с табличкой — в мелкой воде: рыба под киноварной чертой
export const LK = { CX: 1, CZ: -30, RX: 46, RZ: 26, HOLE: 1.14 };
const lkK = a => 1 + 0.05 * Math.sin(a * 3 + 0.4) + 0.03 * Math.sin(a * 5 + 2) + 0.02 * Math.sin(a * 9 + 1);
const lkP = (a, e) => [LK.CX + Math.cos(a) * LK.RX * e * lkK(a), LK.CZ + Math.sin(a) * LK.RZ * e * lkK(a)];
const lakeLevel = g => (g.lkWl ??= Math.min(...Array.from({ length: 96 }, (_, k) => { const [x, z] = lkP(k / 96 * TAU, 1.02); return g(x, z); })) - 1.4);   // гладь — ниже самого низкого берега
export function buildLake(m, g) {
  const N = 96, A = k => k / N * TAU, ell = (f, dy) => Array.from({ length: N }, (_, k) => { const x = LK.CX + Math.cos(A(k)) * LK.RX * f, z = LK.CZ + Math.sin(A(k)) * LK.RZ * f; return [x, g(x, z) + dy, z]; });
  const blob = (e, y) => Array.from({ length: N }, (_, k) => { const [x, z] = lkP(A(k), e); return [x, y, z]; });
  const wl = lakeLevel(g);                              // гладь — ниже самого низкого берега
  const S = ell(LK.HOLE + 0.06, -0.6), H = ell(LK.HOLE, 0.03), M = blob(1.06, wl + 0.8), W1 = blob(1.0, wl + 0.1), W0 = blob(0.992, wl), W2 = blob(0.86, wl), W3 = blob(0.5, wl);
  const mud = m.id(), wat = m.id();
  const t0 = g.tone ?? 0.27;
  band(m, S, H, G(t0, { id: 0 })); band(m, H, M, k => G(t0 - 0.03 + (hh(k >> 1, 3, 191) - 0.5) * 0.05, { id: 0 })); band(m, M, W1, k => G(t0 - 0.1 + (hh(k, 5, 193) < 0.3 ? 0.05 : 0), { id: mud }));   // берег: к воде — сырой ил
  band(m, W1, W0, k => (hh(k >> 1, 1, 197) < 0.7 ? G(0.7, { id: mud }) : G(t0 - 0.1, { id: mud })));     // корка у воды — белёсая, с прорехами
  band(m, W0, W2, k => WA(hh(k >> 1, 2, 196) < 0.25 ? 0.16 : 0.13, { id: wat })); band(m, W2, W3, WA(0.08, { id: wat })); face(m, W3, WA(0.05, { id: wat }));   // у берега светлее, глубь темна
  const inE = (x, z) => { const a = Math.atan2(z - LK.CZ, x - LK.CX); return Math.hypot((x - LK.CX) / LK.RX, (z - LK.CZ) / LK.RZ) / lkK(a); };
  { const id = m.id(); for (let k = 0; k < 13; k++) { const x = LK.CX - 34 + hh(k, 1, 194) * 56, z = LK.CZ - 19 + k * 3.1, L = 7 + hh(k, 2, 194) * 9; if (inE(x, z) < 0.78 && inE(x + L, z) < 0.78 && inE(x + L / 2, z) > 0.45) m.box(x, wl + 0.02, z - 0.12, x + L, wl + 0.05, z + 0.12, { ...LINE, id: wat }); } }   // блики — строками, длинно: гладь не рябит
  { const id = m.id(); for (let k = 0; k < 26; k++) { const [x, z] = lkP(hh(k, 3, 199) * TAU, 0.86 + hh(k, 4, 201) * 0.08); m.box(x - 0.6, wl + 0.02, z - 0.3, x + 0.6, wl + 0.05, z + 0.3, G(0.5, { id: wat })); } }   // пена у берега — тусклыми клочьями
  // нефть — плёнкой (oilfilm.js), красками автора: к середине гуще, к берегу рваными островами. Течь ей некуда; полосы едут, когда идёшь, и чуть ползут сами
  { const F0 = blob(0.34, wl + 0.03), F1 = blob(0.62, wl + 0.03), F2 = blob(0.9, wl + 0.03), oil = most => ({ tone: most, code: C.OIL, emis: 0, id: wat }); face(m, F0, oil(0.95)); band(m, F1, F0, oil(0.7)); band(m, F2, F1, oil(0.34)); }
  // скелеты на берегу — головами к воде: хребет, рёбра, череп, хвост вилкой
  for (const a of [2.5, 1.9, 1.2, 0.35, -0.5, 3.6]) { const [hx, hz] = lkP(a, 1.012), [tx, tz] = lkP(a, 1.1), id = m.id(), o = { ...BONE, id };
    m.push().move(hx, wl + 0.36, hz).rotY(-Math.atan2(tz - hz, tx - hx)).rotZ(0.1); m.box(0, 0, -0.16, 5.6, 0.3, 0.16, o); for (const x of [1.6, 2.8, 4]) m.box(x - 0.15, 0, -1, x + 0.15, 0.25, 1, o);
    m.box(-1.3, 0, -0.55, 0, 0.7, 0.55, o); m.box(-1, 0.25, 0.56, -0.6, 0.5, 0.6, NIGHT); m.box(5.6, 0, 0.1, 6.7, 0.25, 0.9, o); m.box(5.6, 0, -0.9, 6.7, 0.25, -0.1, o); m.pop(); }
  // столб у воды: в мелкой воде; табличка — рыба под чертой, строки
  { const x = 34, z = -11; m.box(x - 1, wl - 2, z - 1, x + 1, wl + 12.5, z + 1, WOOD); m.box(x - 8, wl + 12, z + 0.4, x + 7, wl + 20, z + 1.1, T(0.2)); m.box(x - 7.5, wl + 12.5, z + 1.1, x + 6.5, wl + 19.5, z + 1.18, { ...BONE_D, tone: 0.8, id: m.id() });
    const f = z + 1.18, id = m.id(), n = { ...SHADE, id }; m.box(x - 6, wl + 14.6, f, x - 2, wl + 16.6, f + 0.06, n); m.box(x - 7, wl + 15.1, f, x - 6, wl + 16.1, f + 0.06, n); m.box(x - 2, wl + 15.6, f, x - 1.2, wl + 16.2, f + 0.06, n);   // рыба
    { const rid = m.id(); for (let k = 0; k < 6; k++) m.box(x - 7 + k, wl + 13.6 + k, f + 0.06, x - 6 + k, wl + 14.6 + k, f + 0.12, { ...RED_S, id: rid }); }                                                                                              // черта
    TOWN_INK.lake(m, { x, z, wl });
    face(m, oval(10, x, z, 3.4, 1.7, wl + 0.03), G(0.22, { id: wat })); }                                                                                                                                                            // кольцо мути у основания
  return m;
}

// ── РАВНИНА ЛУННОГО ── «Выжженная равнина. Чёрный песок… зерно к зерну одного размера, как просеянный. На песке —
// борозды. Ветра здесь нет. Борозды — от того, что песок когда-то пытался двигаться и перестал». Пятно чёрного песка
// с неровной кромкой лежит по земле, как она идёт; борозды — застывшими волнами, гребень ловит свет
const NP = { CX: 0, CZ: -48, RX: 32, RZ: 50 };
const npK = a => 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7);
const npD = (x, z) => Math.hypot((x - NP.CX) / NP.RX, (z - NP.CZ) / NP.RZ) / npK(Math.atan2(z - NP.CZ, x - NP.CX));
export function buildPlain(m, g) {
  const N = 72, sand = { tone: 0.02, code: C.NIGHT, emis: 0, id: m.id() };
  const ring = (e, dy) => Array.from({ length: N }, (_, k) => { const a = k / N * TAU, x = NP.CX + Math.cos(a) * NP.RX * e * npK(a), z = NP.CZ + Math.sin(a) * NP.RZ * e * npK(a); return [x, g(x, z) + dy, z]; });
  let A = ring(1.05, -0.4);
  for (const e of [0.99, 0.94, 0.89, 0.84, 0.79, 0.74, 0.58, 0.42, 0.26, 0.12]) { const B = ring(e, 0.45); band(m, A, B, sand); A = B; }   // у кромки — часто: под ней ещё лежит земля
  face(m, A, sand);
  { const id = m.id(); for (let k = 0; k < 9; k++) { const bz = 14 + k * 9.5 - 100, ph = hh(k, 5, 7) * 6, amp = 1.2 + hh(k, 5, 9) * 1.5; let p0 = null;                       // борозды
      for (let x = -28; x <= 28; x += 2) { const z = bz + Math.sin((x + 30) * 0.11 + ph) * amp + x * x * 0.002, ok = npD(x, z) < 0.9 && hh(x, k, 11) >= 0.08, p = ok ? [x, g(x, z) + 0.62, z] : null;
        if (p && p0) { face(m, [[p0[0], p0[1], p0[2] - 0.3], [p[0], p[1], p[2] - 0.3], [p[0], p[1], p[2] + 0.3], [p0[0], p0[1], p0[2] + 0.3]], G(0.34, { id: sand.id })); } p0 = p; } } }
  return m;
}

// ── ВЫСОХШЕЕ РУСЛО ── «Река ушла. Оставила трещины, ракушки, велосипедное колесо. На берегу — щит: „КУПАНИЕ ЗАПРЕЩЕНО.
// ГЛУБИНА 4 м“. Буква „м“ закрашена в тон щита. На дне — лужа глубиной четыре сантиметра». Рисунка русла в игре нет
// (только лужа по земле): ложбина собрана по словам осмотра (нов.) — длинная, пологая, глина в трещинах; в неё можно сойти
const RB = { Z: -15, RX: 27, RZ: 10, DEEP: 3.4, FLAT: 0.55 };
export function riverY(x, z, g) {
  const e = Math.hypot(x / RB.RX, (z - RB.Z) / RB.RZ); if (e >= 1) return undefined;
  const a = Math.atan2((z - RB.Z) / RB.RZ, x / RB.RX), edge = g(Math.cos(a) * RB.RX, RB.Z + Math.sin(a) * RB.RZ), floor = (g.rbFloor ??= lowest(g, 0, RB.Z, RB.RX, RB.RZ) - RB.DEEP);
  return e <= RB.FLAT ? floor : lerp(floor, edge, sm((e - RB.FLAT) / (1 - RB.FLAT)));
}
// трещины глины — плитами: ломаные между узлами сетки, в осях дна (от его середины, z — на юг)
const onFloor = (p, k) => Math.hypot(p[0] / (RB.RX * RB.FLAT), p[1] / (RB.RZ * RB.FLAT)) <= k;
export const BED_CRACKS = (() => {
  const L = [], P = (i, j) => [-13 + i * 3.4 + (hh(i, j, 21) - 0.5) * 1.8 + (j & 1) * 1.6, -4.2 + j * 2.1 + (hh(i, j, 23) - 0.5) * 1.1];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const p = P(i, j); if (!onFloor(p, 0.86)) continue; if (i < 8) { const q = P(i + 1, j); if (onFloor(q, 0.92)) L.push([...p, ...q]); } if (j < 4 && hh(i, j, 25) < 0.7) { const q = P(i, j + 1); if (onFloor(q, 0.92)) L.push([...p, ...q]); } }
  return L;
})();
// ── ЛУЖА ── «глубиной четыре сантиметра. Прошлогодний замер — те же четыре» (looks.js:213). Две кромки, северная и южная, — от западного мыса к восточному; между
// ними вода. Кромка задана раз и навсегда: доводом ей — ни дождь, ни час. По трещинам вода уходит языками, две плиты торчат: мелко
const PD_N = [[-12.4, -0.6], [-11.2, -1.9], [-9.6, -2.5], [-8.4, -2.0], [-7, -3.1], [-5.2, -3.9], [-4.1, -3.5], [-2.9, -2.9], [-1.4, -3.6], [0.8, -4.1], [2.6, -3.6], [3.8, -2.5], [5.6, -2.7], [7.2, -2.0], [8.6, -1.1]];
const PD_S = [[-12.4, -0.6], [-11.4, 0.6], [-9.8, 1.2], [-8.0, 0.7], [-6.4, 1.7], [-4.6, 2.4], [-2.6, 1.8], [-0.8, 0.8], [0.8, 1.7], [2.6, 2.2], [4.2, 1.2], [5.2, 0.3], [7.0, 0.0], [8.6, -1.1]];
export const PUDDLE = { X0: -12.4, X1: 8.6, N: 84, Y: 0.05 };
const along = (P, x) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < x) i++; const s = k => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [x0, y0] = P[i], [x1, y1] = P[i + 1], h = x1 - x0, t = Math.max(0, Math.min(1, (x - x0) / h)), a = t * t, b = a * t;
  return (2 * b - 3 * a + 1) * y0 + (b - 2 * a + t) * h * s(i) + (3 * a - 2 * b) * y1 + (b - a) * h * s(i + 1); };
// рваность: крупная волна в полметра и мелкая — по каждой точке; у мысов сходит, чтобы кромки сомкнулись
const torn = (k, s) => { const u = k / 4, i = Math.floor(u), f = u - i, w = f * f * (3 - 2 * f), n = lerp(hh(i, s, 41), hh(i + 1, s, 41), w) - 0.5; return (n * 0.5 + (hh(k, s, 43) - 0.5) * 0.16) * Math.min(1, k / 6, (PUDDLE.N - k) / 6); };
const PD = Array.from({ length: PUDDLE.N + 1 }, (_, k) => { const x = lerp(PUDDLE.X0, PUDDLE.X1, k / PUDDLE.N), n = along(PD_N, x) + torn(k, 1), s = along(PD_S, x) + torn(k, 2); return [x, Math.min(n, s), Math.max(n, s)]; });   // [x, северная кромка, южная]
const pdAt = x => { const u = (x - PUDDLE.X0) / (PUDDLE.X1 - PUDDLE.X0) * PUDDLE.N; if (!(u > 0 && u < PUDDLE.N)) return null; const i = Math.floor(u), f = u - i; return [lerp(PD[i][1], PD[i + 1][1], f), lerp(PD[i][2], PD[i + 1][2], f)]; };
// в воде ли точка дна; pad — не ближе стольких к кромке
export const inPuddle = (x, z, pad = 0) => { const q = pdAt(x); return !!q && z > q[0] + pad && z < q[1] - pad; };
// языки по трещинам: где трещина выходит из воды, вода идёт по ней ещё немного и сходит на нет
const PD_TONGUES = BED_CRACKS.flatMap(([a, b, c, d], i) => { const p = inPuddle(a, b), q = inPuddle(c, d); if (p === q) return []; const [x0, z0, x1, z1] = p ? [a, b, c, d] : [c, d, a, b]; let lo = 0, hi = 1; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; if (inPuddle(lerp(x0, x1, t), lerp(z0, z1, t))) lo = t; else hi = t; }
  const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, t0 = Math.max(0, lo - 0.25 / l), t1 = Math.min(1, lo + (0.9 + 1.1 * hh(i, 7, 45)) / l), w = 0.2; return [[[lerp(x0, x1, t0) + nx * w, lerp(z0, z1, t0) + nz * w], [lerp(x0, x1, t0) - nx * w, lerp(z0, z1, t0) - nz * w], [lerp(x0, x1, t1), lerp(z0, z1, t1)]]]; });
const PD_ISLES = [[[-7.9, -0.9], [-7.1, -1.2], [-6.5, -0.8], [-6.7, -0.4], [-7.5, -0.35]], [[1.5, -1.0], [2.0, -1.3], [2.6, -1.1], [2.5, -0.7], [1.8, -0.62]]];
// гладь одной краской: полоса между кромками и языки
function pdWater(m, ink, y, step = 1) { for (let k = 0; k < PUDDLE.N; k += step) { const [x0, a0, b0] = PD[k], [x1, a1, b1] = PD[k + step]; m.poly([[x0, y, b0], [x1, y, b1], [x1, y, a1], [x0, y, a0]], ink); } if (step === 1) for (const t of PD_TONGUES) face(m, t.map(([x, z]) => [x, y - 0.01, z]), ink); }

export function buildRiverbed(m, g) {
  const N = 56, Y = (x, z) => riverY(x, z, g), ov = (f, y) => oval(N, 0, RB.Z, RB.RX * f, RB.RZ * f, y), bank = m.id(), clay = m.id();
  let A = ov(1.07, (x, z) => g(x, z) - 0.5); const t0 = g.tone ?? 0.34;
  for (const [f, dt, id] of [[0.999, 0, 0], [0.93, -0.02, 0], [0.86, -0.02, 0], [0.78, -0.07, bank], [0.7, -0.07, bank], [0.62, -0.03, bank], [RB.FLAT, -0.03, bank]]) { const B = ov(f, Y); band(m, A, B, G(t0 + dt, { id })); A = B; }
  const fl = riverY(0, RB.Z, g); face(m, A, G(t0 + 0.1, { id: clay }));                                // дно: глина, светлее земли
  m.push().move(0, fl, RB.Z);
  { const ln = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, px = -dz / l * 0.1, pz = dx / l * 0.1; face(m, [[x0 - px, 0.03, z0 - pz], [x1 - px, 0.03, z1 - pz], [x1 + px, 0.03, z1 + pz], [x0 + px, 0.03, z0 + pz]], { ...SHADE, id: clay }); };   // трещины — плитами
    for (const q of BED_CRACKS) ln(...q); }
  // сырая глина вокруг воды — темнее; сама лужа — живая (liveRiverbed): в ней меняется небо, а не вода
  for (let k = 0; k < PUDDLE.N; k += 2) { const [x0, a0, b0] = PD[k], [x1, a1, b1] = PD[k + 2], w = q => (0.45 + 0.5 * hh(q, 5, 47)) * Math.min(1, q / 5 + 0.2, (PUDDLE.N - q) / 5 + 0.2), p = w(k), q = w(k + 2); m.poly([[x0, 0.02, b0 + p], [x1, 0.02, b1 + q], [x1, 0.02, a1 - q], [x0, 0.02, a0 - p]], G(t0 - 0.04, { id: clay })); }
  for (const P of PD_ISLES) { face(m, P.map(([x, z]) => [x + (x - P[0][0]) * 0.08, PUDDLE.Y + 0.02, z + 0.08]), G(t0 - 0.12, { id: clay })); face(m, P.map(([x, z]) => [x, PUDDLE.Y + 0.05, z]), G(t0 + 0.06, { id: clay })); }   // плиты торчат из воды
  { const id = m.id(); for (let k = 0; k < 9; k++) { const x = -11 + hh(k, 1, 31) * 22, z = -3.6 + hh(k, 2, 33) * 7; if (inPuddle(x, z) && k % 3) continue; m.push().move(x, 0, z).rotY(hh(k, 3, 35) * 6); m.taper(-0.5, -0.35, 0.5, 0.35, 0, -0.15, -0.1, 0.15, 0.1, 0.4, { ...BONE, id }); m.pop(); } }   // ракушки
  // велосипедное колесо: наполовину в глине, набок
  m.push().move(9.5, 0.5, -1.4).rotY(0.5).rotX(1.15); { const o = T(0.2, { id: m.id() }), R = 3.6; m.tube(Array.from({ length: 17 }, (_, k) => [Math.cos(k / 16 * TAU) * R, Math.sin(k / 16 * TAU) * R, 0]), 0.3, 4, o);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.tube([[0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0]], 0.07, 3, T(0.5, { id: o.id })); } m.box(-0.4, -0.4, -0.5, 0.4, 0.4, 0.5, IRON); } m.pop();
  m.pop();
  // щит на берегу (на северном, лицом к идущему с юга): две строки; «м» закрашена в тон щита — видно только пятно
  { const x = -15, z = RB.Z - RB.RZ - 3, y = g(x, z); for (const px of [x - 6, x + 6]) m.box(px - 0.5, y - 1, z - 0.5, px + 0.5, y + 13, z + 0.5, WOOD);
    m.box(x - 9, y + 7, z + 0.5, x + 9, y + 15, z + 1, T(0.26)); const f = z + 1, bd = { ...BONE_D, tone: 0.78, id: m.id() }; m.box(x - 8.5, y + 7.5, f, x + 8.5, y + 14.5, f + 0.08, bd);
    TOWN_INK.riverbed(m, { x, y, f, g, bed: (a, b) => riverY(a, b, g) ?? g(a, b) }); }
  return m;
}

// ── ЗАТОПЛЕННЫЙ ПОДВАЛ ── «Бетонный спуск в темноту. Вода стоит по пояс. На стене — граффити: „Iä! Iä! Shub—“.
// Надпись обрывается. Углов в подвале — пять». Дом над подвалом сошёл — подвал открыт: плита по кромке, проём в пять
// углов (пятый — к идущему с юга). Задняя стена в опалубке, по ней марш вниз слева направо, перила ржавые, у воды
// оборваны; нижние ступени под водой. В дальнем правом углу — дверь из досок, по пояс в воде, над ней карандашом.
// Меры — с рисунка: кромка — вершины BS.P, вода — на четырнадцать ниже кромки, ступень — три на два.
// По маршу можно сойти до воды (п): в игре спуск — словами сцены. Пол под ногами — без единого уступа: марш идёт от самой площадки, площадка
// поднимается к земле. На уступ, даже в палец, вязкий ход не всходит — и подвал был ловушкой: вниз сошёл, назад не выйти (проверка 24.12)
const BS = { P: [[-17, -35], [17, -35], [21, -20], [0, -7], [-21, -20]], C: [0, -23.4], WL: -14, RIM: 0.8, BOT: -27, SZ: -30.4 };
export function basementY(x, z, g = () => 0) {
  if (z < -35 || z > BS.SZ || x < -17 || x > 6) return undefined;
  return x < -14 ? -0.5 + (g(-17, z) + 0.5) * (-14 - x) / 3 : Math.max(BS.WL + 0.9, -0.5 - (x + 14) * 2 / 3);
}
export function buildBasement(m, g) {
  const { P, C: cc, WL, RIM, BOT } = BS, at = [cc[0], WL, cc[1]], n = P.length, Q = P.map(([x, z]) => [cc[0] + (x - cc[0]) * 1.3, cc[1] + (z - cc[1]) * 1.3]);
  // стены: задняя — рядами опалубки, к низу темнее; левая в тени, правая к свету; две ближние сходятся пятым углом
  for (let e = 0; e < n; e++) { const a = P[e], b = P[(e + 1) % n], base = e === 0 ? 0.5 : e === 1 ? 0.56 : e === 4 ? 0.34 : 0.42;
    for (let y = RIM, j = 0; y > BOT; y -= 4, j++) { const y1 = Math.max(BOT, y - 4), dk = Math.min(0.3, j * 0.045) + (j & 1 ? 0.04 : 0); face(m, [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], T(base - dk, { id: 30 + e * 8 + (j >> 1) }), at); } }
  face(m, P.map(([x, z]) => [x, WL, z]), G(0.045, { id: m.id() }));                                  // вода стоит — без ряби
  // плита по кромке: верх, наружная грань вниз под землю; у ближнего правого края угол отбит — арматура
  { const id = 29;
    for (let e = 0; e < n; e++) { const a = P[e], b = P[(e + 1) % n], A = Q[e], B = Q[(e + 1) % n];
      face(m, [[a[0], RIM, a[1]], [b[0], RIM, b[1]], [B[0], RIM, B[1]], [A[0], RIM, A[1]]], T(e === 0 ? 0.66 : 0.6, { id }));
      face(m, [[A[0], RIM, A[1]], [B[0], RIM, B[1]], [B[0], -7, B[1]], [A[0], -7, A[1]]], T(0.4, { id: id }), [A[0] * 3 - cc[0] * 2, 0, A[1] * 3 - cc[1] * 2]); } }
  { const id = 29; for (let k = 0; k < 22; k++) { const e = k % n, t = hh(k, 1, 537), w = 0.25 + hh(k, 2, 539) * 0.5, a = P[e], b = P[(e + 1) % n], A = Q[e], B = Q[(e + 1) % n], x = lerp(lerp(a[0], b[0], t), lerp(A[0], B[0], t), w), z = lerp(lerp(a[1], b[1], t), lerp(A[1], B[1], t), w); m.box(x - 0.4, RIM, z - 0.4, x + 0.4, RIM + 0.06, z + 0.4, k % 3 === 0 ? { ...SHADE, id } : k % 3 === 1 ? G(0.3, { id }) : G(0.5, { id })); }
    for (const [e, t0, t1, w0, w1] of [[2, 0.2, 0.5, 0.15, 0.9], [3, 0.3, 0.42, 0.9, 0.1], [4, 0.5, 0.62, 0.1, 0.8], [0, 0.6, 0.66, 0.05, 0.95]]) { const a = P[e], b = P[(e + 1) % n], A = Q[e], B = Q[(e + 1) % n], pt = (t, w) => [lerp(lerp(a[0], b[0], t), lerp(A[0], B[0], t), w), RIM + 0.03, lerp(lerp(a[1], b[1], t), lerp(A[1], B[1], t), w)], p0 = pt(t0, w0), p1 = pt(t1, w1); face(m, [p0, [p0[0] + 0.18, p0[1], p0[2] + 0.1], [p1[0] + 0.18, p1[1], p1[2] + 0.1], p1], { ...SHADE, id }); } }   // соль, мох; трещины по плите
  m.box(9.5, RIM, -15, 13.5, RIM + 0.1, -12, T(0.16, { id: m.id() })); { const id = m.id(); for (const [x, z, h] of [[10.5, -14, 3.4], [12.4, -13, 4.6], [11.4, -12.6, 2.6]]) m.tube([[x, RIM, z], [x + 0.5, RIM + h * 0.6, z + 0.3], [x + 0.1, RIM + h, z + 0.8]], 0.13, 3, { ...RUST, id }); }   // угол отбит: земля, арматура
  // марш вдоль задней стены: площадка, девять ступеней — ребро к свету, косоур в тени; низ — под водой
  m.box(-17, -6, -35, -14, -0.5, BS.SZ, T(0.5)); m.box(-17, -0.5, -35, -14, -0.42, BS.SZ, T(0.74));
  for (let k = 0; k < 9; k++) { const x = -14 + 3 * k, y = -(1 + 2 * k); m.box(x, y - 6, -35, x + 3, y, BS.SZ, T(0.32, { id: 90 + k })); m.box(x, y, -35, x + 3, y + 0.08, BS.SZ, T(0.74, { id: 100 + k })); }
  // перила: ржавая труба, стойки через ступень; у воды оборваны — конец висит
  { const rail = []; for (let k = 0; k <= 5; k++) rail.push([-14 + 3 * k, -(1 + 2 * k) + 7.4, BS.SZ + 0.3]); m.tube([[-16.6, 7, BS.SZ + 0.3], ...rail], 0.3, 4, RUST); m.tube([rail[5], [2.2, -5, BS.SZ + 0.5], [2.6, -8.2, BS.SZ + 0.9]], 0.26, 3, T(0.3));
    for (const k of [0, 2, 4]) m.tube([[-13.6 + 3 * k, -(1 + 2 * k), BS.SZ + 0.3], [-13.6 + 3 * k, -(1 + 2 * k) + 7.3, BS.SZ + 0.3]], 0.24, 3, RUST); m.tube([[-16.6, -0.4, BS.SZ + 0.3], [-16.6, 7, BS.SZ + 0.3]], 0.24, 3, RUST); }
  // задняя стена: мокрая полоса над водой, соль выше — вода была выше; надпись пеплом — два всплеска и строка в четыре знака, оборвана
  { const z = -34.94, id = m.id(); m.box(-13, WL, -35, 17, WL + 1.6, z, T(0.12, { id })); for (let x = -12; x < 17; x += 1) if (hh(x, 9, 533) < 0.6) m.box(x, -9, -35, x + 0.8, -8.7, z, { ...BONE_D, id }); }
  TOWN_INK.basement(m);
  // дверь в дальнем углу: доски, по пояс в воде, низ разбух; над ней карандашом — две строки
  { const z = -34.6, id = m.id(); m.box(10, WL - 1, -35, 16, -6, z, { ...WOOD, tone: 0.26, id }); for (const x of [11.8, 14]) m.box(x, WL, z, x + 0.3, -6, z + 0.05, { ...NIGHT, id }); m.box(10, -6.5, -35, 16, -6, z + 0.15, RUST); m.box(9.6, WL, -35, 10, -6, z + 0.15, RUST);
    m.box(10.8, -10.4, z, 15.2, -9.7, z + 0.2, T(0.14)); m.box(11, -11.2, z + 0.2, 11.6, -10.6, z + 0.5, T(0.56)); m.box(10, WL, -35, 16, WL + 1.8, z + 0.2, { ...MOSS, tone: 0.2 });
  }
  { const id = m.id(); for (let k = 2; k < 7; k++) { const x = -14 + 3 * k; m.box(x + 0.6, WL + 0.01, BS.SZ + 1.5 + k * 0.5, x + 2.6, WL + 0.03, BS.SZ + 1.9 + k * 0.5, G(k > 4 ? 0.3 : 0.2, { id })); } }   // ступени — в воде бликом
  return m;
}

// ── ВХОД В КРИПТУ ── «Каменные ступени уходят вниз. Снизу поднимается холодный воздух… На каждом ярусе табличка».
// Портал из грубого камня: ряды разной высоты, скат плитой по верху, стрельчатая арка клинчатым камнем. За аркой —
// спуск под каменным сводом-скатом (нов.: в рисунке виден только портал): ступени вниз и вглубь, дальше темно. На стене
// у первого яруса табличка, глубже — ещё одна, тусклее; на нижних ступенях иней. Меры — с рисунка: проём двадцать,
// пята на восемнадцати, дуги радиусом двенадцать из точек в двух от оси
const CRY = { W: 17, HW: 10, SPR: 18, R: 12, H: 31, D: 5, BACK: -36, STEP: [3, 2.2] };
const cryHalf = Y => (Y <= CRY.SPR ? CRY.HW : Math.max(0, Math.sqrt(Math.max(0, CRY.R * CRY.R - (Y - CRY.SPR) * (Y - CRY.SPR))) - 2));
const cryStair = z => -Math.max(0, (-CRY.D - z)) * CRY.STEP[1] / CRY.STEP[0];                           // пол спуска — скатом по ступеням
export function cryptY(x, z) { return Math.abs(x) < CRY.HW && z < -CRY.D + 1 && z > CRY.BACK ? Math.max(-13, cryStair(z)) : undefined; }
export function buildCrypt(m) {
  const { W, HW, SPR, R, H, D, BACK } = CRY, rows = [0, 1, 4, 7, 10, 12, 15, 18, 20, 23, 26, 28, H];
  // портал: ряды разной высоты, камни разной длины; в каждом ряду — куски по сторонам проёма
  for (let ri = 0; ri < rows.length - 1; ri++) { const y0 = rows[ri], y1 = rows[ri + 1], hw = Math.max(cryHalf(y0), cryHalf(y1)), id = 40 + ri;
    for (const [a, b] of hw > 0.01 ? [[-W, -hw], [hw, W]] : [[-W, W]]) for (let x = a, bi = 0; x < b - 0.01; bi++) { const w = Math.min(b - x, 3 + Math.floor(hh(bi, ri, 351) * 4)), v = hh(bi + (a > 0 ? 9 : 0), ri, 353); m.box(x, y0, -D, x + w, y1, 0, T(v > 0.85 ? 0.6 : v < 0.22 ? 0.42 : 0.5, { id })); x += w; } }
  m.box(-W - 1, H, -D - 1.5, W + 1, H + 2, 1.5, T(0.6)); m.box(-8, H + 2, -D - 1.5, 8, H + 3, 1.5, T(0.64));   // скат плитой, к оси выше
  { const o = T(0.62, { id: m.id() }), a1 = Math.acos(2 / (R + 0.6));                                // клинчатый камень по двум дугам, замок
    arc(m, 2, SPR, R + 0.6, R + 0.6, Math.PI, Math.PI - a1, 0.2, 0.7, o, 9); arc(m, -2, SPR, R + 0.6, R + 0.6, 0, a1, 0.2, 0.7, o, 9);
    for (const s of [-1, 1]) m.box(s * (HW + 0.6) - 0.7, 0, -0.5, s * (HW + 0.6) + 0.7, SPR, 0.9, o); m.box(-1.2, SPR + R - 1.4, -0.4, 1.2, SPR + R + 1.2, 1.1, T(0.7)); }
  m.box(-12, -1, 0, 12, 0.7, 3, T(0.62)); m.box(-5, 0.7, 0.2, 5, 0.74, 2.8, T(0.5));                     // порог: плита истёрта посередине
  for (const [x, w] of [[-17, 3], [13, 4]]) m.box(x, 0, 0, x + w, 2, 0.5, MOSS);
  // свод-скат за порталом: боковые стены ниже и ниже, плита сверху уходит в землю; задняя стенка
  const top = z => lerp(H, 5, (-D - z) / (-D - BACK));
  for (const s of [-1, 1]) { const x0 = s < 0 ? -W : HW + 0.5, x1 = s < 0 ? -HW - 0.5 : W; for (let k = 0; k < 6; k++) { const za = -D - k * 5.17, zb = za - 5.17; m.taper(x0, zb, x1, za, -2, x0, zb, x1, za, top(zb), { ...T(s < 0 ? 0.5 : 0.4, { id: 60 + k }), skip: 'ud' }); m.quad(...(s < 0 ? [[x0, top(za), za], [x1, top(za), za], [x1, top(zb), zb], [x0, top(zb), zb]] : [[x0, top(za), za], [x1, top(za), za], [x1, top(zb), zb], [x0, top(zb), zb]]), T(0.56)); } }
  { const id = m.id(); for (let k = 0; k < 6; k++) { const za = -D - k * 5.17, zb = za - 5.17; face(m, [[-W - 1, top(za) + 0.2, za], [W + 1, top(za) + 0.2, za], [W + 1, top(zb) + 0.2, zb], [-W - 1, top(zb) + 0.2, zb]], T(k > 3 ? 0.3 : 0.58, { id: k > 3 ? id : 70 + k })); face(m, [[-HW - 0.5, top(za) - 0.6, za], [HW + 0.5, top(za) - 0.6, za], [HW + 0.5, top(zb) - 0.6, zb], [-HW - 0.5, top(zb) - 0.6, zb]], T(0.1), [0, -10, -20]); } }
  m.box(-W, -2, BACK - 3, W, 5.2, BACK, T(0.44));
  // спуск: ступени, стены колодца темнеют вглубь; дальше — темно
  for (let k = 0; k < 10; k++) { const z = -D - k * 3, y = -k * 2.2, dk = Math.min(0.5, k * 0.055); m.box(-HW, y - 2.2, z - 3, HW, y - 2.2 + 0.001 + 2.2, z, { ...T(0.5 - dk * 0.8, { id: 110 + k }), skip: 'dlrb' }); m.box(-HW, y - 2.26, z - 3, HW, y - 2.2, z, { ...T(0.66 - dk, { id: 120 + k }), skip: 'dlrbf' });
    if (k > 3) { const fid = 130 + k; for (let q = 0; q < 9; q++) if (hh(q, k, 353) < 0.5) m.box(-HW + 1 + q * 2.1, y - 2.2, z - 2.4 + hh(q, k, 5) * 1.2, -HW + 2.3 + q * 2.1, y - 2.14, z - 1.6 + hh(q, k, 5) * 1.2, { ...BONE_D, tone: 0.86, id: fid }); } }   // иней на нижних ступенях
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const za = -D - k * 5.17, zb = za - 5.17; face(m, [[s * HW, top(za) - 0.6, za], [s * HW, top(zb) - 0.6, zb], [s * HW, -24, zb], [s * HW, -24, za]], T((s < 0 ? 0.34 : 0.26) - k * 0.045, { id: 140 + k }), [0, 0, (za + zb) / 2]); }
  m.poly([[-HW, -24, BACK + 0.4], [HW, -24, BACK + 0.4], [HW, 6, BACK + 0.4], [-HW, 6, BACK + 0.4]], SHADE); m.poly([[-HW, -22, -D - 30.2], [HW, -22, -D - 30.2], [HW, -22, BACK], [-HW, -22, BACK]], SHADE);
  // таблички ярусов: первая — у ближних ступеней, слева; четвёртая — глубже, справа, тусклее
  TOWN_INK.crypt(m, { HW });
  for (let k = 0; k < 6; k++) { const x = -18 + hh(k, 1, 355) * 36; m.box(x, 0, 0.4 + (k & 1), x + 0.5, 2 + hh(k, 2, 3), 0.8 + (k & 1), T(0.26)); }   // сорняк у порога
  return m;
}

// ── ГНЕЗДО ВОРОНА ── «Огромное гнездо из проволоки и веток на мёртвом дубе. Внутри — блокноты, кассеты, книга
// с вырванными страницами… Мох на корешке тёплый». Дуб мёртвый, кора сошла — древесина серая; ствол перекручен, у земли
// корни-лапы, дупло; сучья обломаны, нижний слева — длинный. Гнездо в развилке — шире кроны: прутья накрест, проволока
// петлями; из гнезда торчат блокноты, кассета (плёнка свисает), книга; под дубом — вырванные листы. На краю — Ворон
export function buildRaven(m, g, opt = {}) {
  const wood = T(0.52), tw = h => Math.sin((40 - h) * 0.35) * 1.2;
  m.tube([[tw(0), -3, 0], ...[0, 3, 6, 10, 14, 18, 22, 26, 29].map(h => [tw(h), h, 0])], u => (u < 0.2 ? lerp(5.2, 3.2, u / 0.2) : lerp(3.2, 2.6, u)), 8, wood);   // ствол перекручен
  for (const [dir, len, zz] of [[-1, 9, 1.5], [1, 10, 0.5], [0.2, 6, 4], [-0.3, 5, -4]]) m.tube([[tw(2), 3.4, 0], [dir * len * 0.5 + zz * 0.1, 1.3, zz * 0.6], [dir * len, -0.6, zz]], u => lerp(2.2, 0.7, u), 5, T(0.44));   // корни-лапы
  m.box(-0.9 + tw(13), 12, 2.3, 0.9 + tw(13), 15.4, 3.2, SHADE); m.box(-1.3 + tw(13), 11.6, 2.2, 1.3 + tw(13), 12, 3.3, T(0.6));   // дупло
  { const id = m.id(); for (const h of [5, 9, 16, 20, 24]) m.box(tw(h) - 0.2, h, 2.6, tw(h) + 0.2, h + 2.4, 3.05, { ...NIGHT, id }); }                      // трещины — вдоль
  m.tube([[tw(18) - 1.5, 18, 0], [-8, 18.6, 0.6], [-14.5, 19.6, 0.4]], u => lerp(1.3, 0.8, u), 5, wood); m.box(-15.4, 19.2, -0.2, -14.3, 20.4, 0.9, T(0.3));   // нижний сук слева: длинный; обломан
  m.tube([[tw(20) + 1.5, 20, 0], [6, 22, -0.5], [10.5, 24, -0.3]], u => lerp(1.1, 0.7, u), 5, T(0.4)); m.box(10.2, 23.6, -0.8, 11.2, 24.8, 0.2, T(0.62));     // правый — обломан
  for (const s of [-1, 1]) m.tube([[tw(26) + s, 25.5, 0], [s * 5, 28.5, 0], [s * 9, 31, 0]], u => lerp(1.7, 1.2, u), 6, s < 0 ? wood : T(0.4));                // развилка: два сука в гнездо
  // гнездо: чаша; прутья по боку и за край; проволока петлями
  m.push().move(0, 0, 0);
  m.lathe([[7, 27], [11, 28], [14.5, 29.5], [16.5, 31.5], [17, 33.5], [16, 35.2], [14, 36]], 18, { smooth: true, ...T(0.2) }); m.lathe([[14, 36], [11.5, 34.6], [7, 33.4], [0, 33]], 18, { smooth: true, ...T(0.12) });
  { const id = m.id(); for (let k = 0; k < 46; k++) { const a = hh(k, 4, 569) * TAU, h = 28.4 + hh(k, 3, 567) * 7, r = h < 30 ? 9 + (h - 27) * 2.6 : 16.6 - Math.max(0, h - 33.5) * 0.9, d = k & 1 ? 1 : -1, L = 2.5 + hh(k, 5, 571) * 3.5;
      const P = (aa, hh2, rr) => [Math.sin(aa) * rr, hh2, Math.cos(aa) * rr]; m.tube([P(a, h, r + 0.25), P(a + 0.22, h + d * L * 0.4, r + 0.45), P(a + 0.4, h + d * L * 0.7, r + (k % 5 === 0 ? 2.4 : 0.3))], 0.26, 3, T(k % 3 === 0 ? 0.66 : k % 3 === 1 ? 0.4 : 0.28, { id })); } }
  { const id = m.id(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.2, r = 15.4; m.tube([[Math.sin(a) * r, 35.6, Math.cos(a) * r], [Math.sin(a) * (r + 2.6), 37.4 + hh(k, 1, 3) * 2.4, Math.cos(a) * (r + 2.6)]], 0.24, 3, T(k & 1 ? 0.6 : 0.34, { id })); } }   // прутья торчат за край
  { const o = { ...LINE, id: m.id() }; for (const [a0, h] of [[0.4, 31], [2.2, 33], [3.9, 30.5], [5.2, 33.6]]) m.tube(Array.from({ length: 7 }, (_, k) => { const a = a0 + k * 0.11, r = 17.3 - Math.abs(h - 32.5) * 0.5; return [Math.sin(a) * r, h + (k === 0 || k === 6 ? 0 : (k & 1 ? -0.7 : 0.7)), Math.cos(a) * r]; }), 0.14, 3, o); }   // проволока бликует
  // что торчит из гнезда: блокноты, кассеты (вторая — косо на краю, плёнка свисает), книга с мхом на корешке
  m.box(-13, 35.4, 2, -9, 38.6, 5, { ...BONE_D, tone: 0.8, id: m.id() }); m.box(-12.4, 37.2, 5, -10, 37.6, 5.06, NIGHT);
  m.push().move(-6.5, 36, 4).rotZ(0.3); m.box(-1.5, 0, -1.4, 1.5, 3.2, 1.4, { ...BONE_D, id: m.id() }); m.pop();
  { const id = m.id(); m.box(5.5, 35.6, 3, 10.5, 38.6, 5.4, T(0.3, { id })); for (const x of [6.6, 8.6]) m.box(x, 36.6, 5.4, x + 0.9, 37.5, 5.46, { ...BONE_D, id }); }
  m.push().move(-16.4, 34.2, 4).rotZ(0.5); { const id = m.id(); m.box(-2, 0, -1.2, 2, 2.2, 1.2, T(0.3, { id })); for (const x of [-1.2, 0.5]) m.box(x, 0.7, 1.2, x + 0.8, 1.5, 1.26, { ...BONE_D, id }); } m.pop();
  m.tube([[-17.6, 33.6, 4.6], [-18.4, 31, 5], [-18, 28.4, 5.2], [-18.9, 26.4, 5]], 0.14, 3, T(0.1));                                                    // плёнка вытянута, свисает
  { const id = m.id(); m.box(-4, 35.2, 6, 3, 39.2, 8, T(0.16, { id })); m.box(-4.4, 35.2, 5.8, -4, 39.2, 8.2, { ...MOSS, tone: 0.34 }); for (const [x, y] of [[-2, 38], [0, 38], [-1, 37], [1, 37]]) m.box(x, y, 8, x + 0.7, y + 0.7, 8.06, { ...BONE_D, id }); m.box(3, 36, 6.3, 3.3, 38.6, 7.7, { ...BONE_D, tone: 0.8, id: m.id() }); }
  // Ворон на краю гнезда — живой (ravenBird): в неподвижной форме сидит прямо, глаза открыты
  if (!opt.live) ravenBird(m, 0, true, 0);
  m.pop();
  // под дубом — вырванные листы; перья, сор
  { const id = m.id(); for (const [x, z, w] of [[-19, 6, 3], [-13, 9, 2], [9, 8, 3], [15, 4, 2], [19, 9, 2], [-8, 11, 2], [4, 13, 2.4]]) { const y = g(x, z); m.push().move(x, y + 0.12, z).rotY(hh(x, z, 3) * 3); m.box(-w / 2, 0, -1, w / 2, 0.06, 1, { ...BONE_D, tone: 0.84, id }); m.pop(); } }
  for (let k = 0; k < 9; k++) { const x = -20 + hh(k, 6, 573) * 40, z = 2 + hh(k, 7, 573) * 10; m.box(x, g(x, z), z, x + 1.2, g(x, z) + 0.1, z + 0.3, T(0.14)); }
  TOWN_INK.raven(m);
  return m;
}

// ── МХОВЫЙ АЛТАРЬ ── «В центре — низкий плоский камень, метра полтора в поперечнике. Мох покрыл его полностью…
// Тонкие нити тянутся от него в стороны: к мёртвым стволам, в землю… Трещина в мхе — тоже форма. На поверхности мха —
// узор. Спирали, точки, стрелки». Камень гранитом, мох ярусами — кромка за кромкой; нити лучами по земле; вокруг — валуны
const AL = { X: 0.5, Z: -20.5, R: 11.5 };
export function buildAltar(m, g, opt = {}) {
  const { X, Z } = AL, y0 = g(X, Z) + 0.4;                                  // камень лежит на склоне: снизу виден его бок, сверху он врос
  m.push().move(X, y0, Z);
  m.lathe([[10.4, -9], [11.5, 1], [11.5, 3.2], [10.6, 4.3]], 16, { smooth: true, ...T(0.44) });                                                               // камень: бок
  { const tiers = [[10.9, 4.2, 0.24], [9.2, 5.1, 0.3], [6.6, 5.8, 0.36], [3.6, 6.25, 0.42], [0, 6.4, 0.46]]; for (let j = 0; j < tiers.length - 1; j++) { const [r0, h0, tn] = tiers[j], [r1, h1] = tiers[j + 1]; m.lathe([[r0, h0], [r0 - 0.5, h0 + 0.5], [r1 + 0.2, h1]], 16, { smooth: true, ...T(tn) }); } m.poly(m.ring(12, 6.3, 3.8), T(0.46)); }   // мох ярусами
  { const id = m.id(); for (let k = 0; k < 9; k++) { const x = -8 + k * 2, z = Math.sin(k) * 1.6; m.box(x, 4.4, z - 0.14, x + 2.02, 6.9 - Math.abs(x + 1) * 0.22, z + 0.14, { ...SHADE, id }); } }   // трещина в мхе — тоже форма
  if (!opt.live) altarMarks(m, 0);                                                                // узор на мху — живой: смещается раз в десять секунд
  m.pop();
  // нити в стороны: по земле, извиваясь; концы уходят в землю
  { const id = m.id(); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + 0.2, L = 15 + hh(k, 1, 3) * 13, pts = []; for (let s = 0; s <= 6; s++) { const d = 10.6 + (L - 10.6) * s / 6, wv = Math.sin(s * 1.9 + k) * 0.9, x = X + Math.cos(a) * d - Math.sin(a) * wv, z = Z + Math.sin(a) * d + Math.cos(a) * wv; pts.push([x, g(x, z) + (s === 6 ? -0.3 : 0.22), z]); } m.tube(pts, 0.2, 3, T(k % 4 ? 0.26 : 0.36, { id })); } }
  for (const [x, z, r] of [[-17.5, -13.5, 2.6], [18.5, -15.5, 2.9], [-11.5, -27, 2.3], [14.5, -28, 2.5]]) ball(m, x, g(x, z) + r * 0.45, z, r, STONE(hh(x, z, 3) * 0.1 - 0.06), 7);   // валуны вокруг
  TOWN_INK.altar(m, { g });
  return m;
}

// ── СМОТРОВАЯ ВЫШКА ── «Деревянная платформа на четырёх ногах. Бинокль направлен внутрь поселения. На платформе —
// термос, ещё тёплый. Журнал наблюдений… раскрыт. Рядом — смартфон экраном вниз… Лестница ещё скрипит». Четыре ноги
// брусом, раскосы крестом, схватка; настил досками, перила; лестница спереди. Под вышкой можно пройти
const WT = { HW: 11, Z0: -8, Z1: 5, PY: 40, PT: 44, RAIL: 53 };
export function buildWatchtower(m) {
  const { HW, Z0, Z1, PY, PT, RAIL } = WT, tim = T(0.34), lit = T(0.5), L = [[-HW, Z1], [HW, Z1], [HW, Z0], [-HW, Z0]];
  for (const [x, z] of L) m.box(x - 1, -3, z - 1, x + 1, PY, z + 1, z > 0 ? tim : T(0.26));                                   // ноги: задние — в тени
  { const id = m.id(); for (let e = 0; e < 4; e++) { const a = L[e], b = L[(e + 1) % 4]; m.tube([[a[0], 20, a[1]], [b[0], 20, b[1]]], 0.7, 4, T(0.4, { id }));      // схватка и раскосы крестом
      for (const [ya, yb] of [[4, 20], [20, 36]]) { m.tube([[a[0], ya, a[1]], [b[0], yb, b[1]]], 0.45, 3, T(e === 0 ? 0.56 : 0.3, { id })); m.tube([[b[0], ya, b[1]], [a[0], yb, a[1]]], 0.45, 3, T(e === 0 ? 0.44 : 0.24, { id })); } } }
  m.box(-HW - 3.5, PY, Z0 - 2.5, HW + 3.5, PT, Z1 + 2.5, T(0.42)); { const id = m.id(); for (let x = -HW - 3.5; x < HW + 3; x += 3.6) { m.box(x, PT, Z0 - 2.5, x + 3.4, PT + 0.12, Z1 + 2.5, T(0.5 + (hh(x, 1, 3) - 0.5) * 0.12, { id })); m.box(x + 3.4, PY + 0.4, Z1 + 2.5, x + 3.6, PT, Z1 + 2.56, { ...NIGHT, id }); } }   // настил: доски, торцы
  { const id = m.id(), C4 = [[-HW - 3, Z1 + 2], [HW + 3, Z1 + 2], [HW + 3, Z0 - 2], [-HW - 3, Z0 - 2]]; for (let e = 0; e < 4; e++) { const a = C4[e], b = C4[(e + 1) % 4]; m.box(a[0] - 0.5, PT, a[1] - 0.5, a[0] + 0.5, RAIL, a[1] + 0.5, lit);
      for (const y of [RAIL, PT + 5]) { if (e === 0) { m.tube([[a[0], y, a[1]], [-5.5, y, a[1]]], 0.4, 3, T(0.5, { id })); m.tube([[3.5, y, a[1]], [b[0], y, b[1]]], 0.4, 3, T(0.5, { id })); } else m.tube([[a[0], y, a[1]], [b[0], y, b[1]]], 0.4, 3, T(0.42, { id })); } }
    for (const x of [-5.5, 3.5]) m.box(x - 0.5, PT, Z1 + 1.5, x + 0.5, RAIL, Z1 + 2.5, lit); m.box(-0.5, PT, Z0 - 2.5, 0.5, RAIL, Z0 - 1.5, T(0.3)); }
  // лестница: тетивы и перекладины — спереди, к проёму в перилах
  { const id = m.id(), z = Z1 + 3.2; for (const x of [-4.5, 2.5]) m.box(x - 0.4, -1, z - 0.4, x + 0.4, PT + 6, z + 0.4, T(0.3, { id })); for (let y = 3; y < PT; y += 4) m.box(-4.5, y, z - 0.3, 2.5, y + 0.6, z + 0.3, T(0.56, { id })); }
  // на платформе: бинокль на треноге — внутрь поселения (влево и вниз); термос; журнал раскрыт; телефон экраном вниз
  m.push().move(-8, PT + 0.1, -1); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; m.tube([[Math.sin(a) * 1.8, 0, Math.cos(a) * 1.8], [0, 4.2, 0]], 0.16, 3, T(0.14)); }
  m.push().move(0, 4.8, 0).rotY(-1.15).rotX(0.32); { const id = m.id(); for (const s of [-1, 1]) { m.box(s * 0.9 - 0.75, -0.7, -1.6, s * 0.9 + 0.75, 0.7, 2.6, T(0.16, { id })); m.box(s * 0.9 - 0.5, -0.5, 2.6, s * 0.9 + 0.5, 0.5, 2.7, { ...BONE_D, tone: 0.6, id: m.id() }); } m.box(-0.5, -0.2, -0.4, 0.5, 0.4, 1.2, T(0.3, { id })); } m.pop(); m.pop();
  m.push().move(7, PT + 0.12, -0.5).lathe([[1, 0], [1, 4.2], [0.7, 4.8]], 8, { smooth: true, ...T(0.62) }); m.lathe([[0.75, 4.8], [0.75, 5.6]], 8, { smooth: true, cap: 'u', ...T(0.14) }); m.pop();
  m.push().move(10.5, PT + 0.14, 2.2).rotY(0.2); { const id = m.id(); for (const s of [-1, 1]) { m.push().rotZ(s * 0.12); m.box(s > 0 ? 0 : -2.2, 0, -1.5, s > 0 ? 2.2 : 0, 0.3, 1.5, { ...BONE_D, tone: 0.84, id }); for (let q = 0; q < 3; q++) m.box(s > 0 ? 0.4 : -1.9, 0.3, -1 + q * 0.8, s > 0 ? 1.9 : -0.4, 0.34, -0.75 + q * 0.8, { ...NIGHT, id }); m.pop(); } } m.pop();
  m.box(1, PT + 0.12, 2.4, 4.2, PT + 0.5, 4, T(0.1)); m.box(1.3, PT + 0.5, 3.3, 2, PT + 0.54, 3.8, SHADE);                                                // камера заклеена
  TOWN_INK.watchtower(m);
  return m;
}

// ═══ ЖИВОЕ дальнего круга ═══ (слово автора 12.12: «сначала оживи городок»). То, что в рисунках игры движется —
// рисуется поверх запечённого (sprites/locations/canon.js, index.js), — здесь собирается каждый кадр отдельной фигурой
// (строка таблицы: o.live). Счёт — от шага tk (шестидесятая секунды) и обстановки E (ветер, где идущий — в мерах формы);
// память mem — только где без неё нельзя: нить мха растёт, пока стоишь; Ворон ведёт голову не рывком
const pos = v => Math.max(0, v);
const steam = (a, more) => ({ tone: 0, code: C.GROUND, emis: a, id: 0, ...more });                  // пар и дыхание: растром, своим светом — видны и в темноте
const FAINT = 0.12;                                                                                  // слабее этого пар не рисуется: растр его уже не показал бы, а форма заслонила бы то, что за ней

// крипта: снизу — холодный воздух ровными толчками, раз в шесть секунд: три пряди идут из глубины к арке и тают
export const cryptBreath = tk => { const p = pos(tk) % 360; return p < 70 ? p / 70 : null; };
export function liveCrypt(m, tk) {
  const k = cryptBreath(tk); if (k === null) return;
  for (let i = 0; i < 3; i++) { const x = -7 + i * 4 + Math.sin(k * 3 + i) * 1.5, y = -3 + k * 24 + i * 2, z = -17 + k * 13 - i * 1.5, w = 4 + k * 4, h = 1 + (k > 0.5 ? 1 : 0), a = (1 - k) * (0.5 - i * 0.11); if (a < FAINT) continue;
    m.box(x, y, z, x + w, y + h, z + 0.12, steam(a)); if (a * 0.7 >= FAINT) m.box(x + w * 0.3, y + h, z, x + w * 0.85, y + h + 0.5, z + 0.12, steam(a * 0.7)); }   // прядь: полоса и клок над ней
}

// пропасть: из темноты тянет — клок сырости поднимается к кромке и тает, раз за разом; в глубине слабо светится
// и дышит (игра: draw_pit — зелёный отсвет снизу и пар; зелёного в красках пробы нет — растром)
export const pitDraft = tk => { const p = pos(tk) % 40; return p < 20 ? p / 20 : null; };
export const pitGlow = tk => 0.2 + 0.08 * Math.sin(pos(tk) * 0.004);
export function livePit(m, tk, E, g) {
  const { Z, RX, RZ, DEEP } = PIT, y0 = lowest(g, 0, Z, RX, RZ);
  m.poly(oval(24, 0, Z, RX * 0.6, RZ * 0.6, y0 - DEEP * 0.62), steam(pitGlow(tk)));                 // отсвет в глубине
  const u = pitDraft(tk); if (u !== null) { const a = 0.36 * (1 - u); if (a >= FAINT) ball(m, -3 + Math.sin(pos(tk) * 0.01) * 3, y0 - 9 + u * 7, Z + 1, 1.5 + u, steam(a), 6); }
}

// вышка: термос ещё тёплый — три облачка пара поднимаются и тают; ветер относит
export function liveWatchtower(m, tk, E) {
  for (let i = 0; i < 3; i++) { const u = ((pos(tk) * 0.3 + i * 22) % 66) / 66, x = 7 + (Math.sin(u * 5 + i) + u * (E.wx || 0) * 6) * 0.5, y = WT.PT + 5.9 + u * 6, sz = 0.3 + u * 0.3;
    const a = 0.6 * (1 - u); if (a >= FAINT) ball(m, x, y + sz, -0.5, sz * 1.2, steam(a), 6); }
}

// озеро: живой скелет — раз в восемь секунд, на одном и том же месте, поднимается к глади и уходит; радуга нефти бежит по костям —
// те же шесть красок, что и на воде, и ночью она одна (relooks.js: «Ночью радуга на воде гаснет. Остаётся одна — на живом скелете»)
export const lakeFish = tk => { const p = pos(tk) % 480; return p < 110 ? Math.sin(p / 110 * Math.PI) : 0; };
export function liveLake(m, tk, E, g, mem = {}) {
  lakeRipples(m, E, g, mem); lakeBeads(m, AIR, E, lakeLevel(g), mem);
  const rise = lakeFish(tk); if (rise <= 0) return;
  const y = lakeLevel(g) + 0.3 * (2 * rise - 1), sh = Math.floor(pos(tk) / 7), oil = k => ({ tone: oilPack((k + sh) % 6, 0.49), code: C.OIL, emis: 2, id: 200 + (k + sh) % 6 });   // краска дана готовой: видно и ночью
  m.push().move(-12, y, -33);
  for (let k = 0; k < 7; k++) m.box(k, 0, -0.16, k + 1, 0.3, 0.16, oil(k));                           // хребет
  for (const k of [1, 3, 5]) { m.box(k + 0.35, 0, -1, k + 0.65, 0.25, -0.16, oil(k + 2)); m.box(k + 0.35, 0, 0.16, k + 0.65, 0.25, 1, oil(k + 3)); }   // рёбра
  m.box(7, 0, -0.55, 8.3, 0.7, 0.55, { ...LINE, id: 206 }); m.box(7.5, 0.3, 0.56, 7.9, 0.55, 0.6, { ...NIGHT, id: 206 });   // череп
  m.box(-1.1, 0, 0.1, 0, 0.25, 0.9, oil(6)); m.box(-1.1, 0, -0.9, 0, 0.25, -0.1, oil(7));              // хвост вилкой
  if (rise > 0.6) m.box(2.6, 0.3, -0.08, 3.6, 1.1, 0.08, T(0.5, { id: 207 }));                          // плавник — нитка
  m.pop();
}

// ── капли на глади ── «Под дождём гладь не рябит: капли ложатся на неё шариками и не тонут. Новую воду озеро не принимает» (relooks.js:66). Те, что падают сейчас, рисует
// погода (rainfall.js uLake); здесь — те, что уже легли: копятся весь дождь, иные срастаются крупнее. Дождь кончился — скатываются к белёсой корке у берега, ближние первыми,
// и сохнут там вместе с землёй. Ни круга, ни всплеска
export const BEADS = Array.from({ length: 210 }, (_, i) => { const e = 0.05 + 0.9 * Math.sqrt((i * 0.7548777 + 0.37) % 1); return { a: TAU * ((i * 0.5698403 + 0.13) % 1), e, r: 0.16 + 0.34 * hh(i, 3, 71) ** 2.4, at: ((i * 0.618034 + 0.2) % 1) * 0.97, late: 1 + 9 * hh(i, 5, 73) + 14 * (1 - e), run: 5 + 15 * (1 - e), end: 0.972 + 0.016 * hh(i, 7, 75) }; });
// сколько их легло (0…1) и сколько секунд, как дождь кончился (−1 — ещё идёт). Кто пришёл к озеру посреди дождя или после, застаёт то же, что застал бы стоявший тут всё время
export function beadsNow(A, mem = {}) {
  if (!(A.rain > 0) && !(A.wet > 0)) { mem.lay = mem.dry = undefined; return null; }
  if (A.rain > 0) { mem.dry = undefined; return { lay: (mem.lay = Math.max(mem.lay || 0, A.full > 0 ? Math.min(1, A.full * 1.6) : Math.min(1, A.wet))), dry: -1 }; }
  mem.dry ??= A.t - (1 - A.wet) * 210; return { lay: mem.lay ??= 1, dry: Math.max(0, A.t - mem.dry) };
}
// где шарик: доля от середины к берегу; dry — секунды после дождя. С места трогается не сразу, катится всё быстрее, у корки встаёт
export const beadAt = (b, dry) => (dry < b.late ? b.e : lerp(b.e, b.end, Math.min(1, ((dry - b.late) / b.run)) ** 1.8));
function lakeBeads(m, A, E, wl, mem) {
  const q = beadsNow(A, mem); if (!q) return; const ex = E.x ?? 0, ez = E.z ?? 0, ey = (E.y ?? 10) - wl, ink = { ...LINE, id: 210 }, low = { ...SHADE, id: 210 };
  for (const b of BEADS) {
    if (b.at > q.lay) continue; const e = beadAt(b, q.dry), [x, z] = lkP(b.a + (e - b.e) * 0.22 * (b.r > 0.25 ? 1 : -1), e), dx = ex - x, dz = ez - z, d = Math.hypot(dx, dz) || 1; if (d > 150) continue;      // форма — ×2: сто пятьдесят здесь — триста в мире
    const r = b.r * (0.45 + 0.55 * Math.min(1, (q.lay - b.at) * 4)) * (q.dry < 0 ? 1 : Math.min(1, A.wet / 0.35)) * (1 + 0.004 * d); if (r < 0.05) continue;
    // шар отовсюду — круг: его и рисуем, поперёк взгляда; вблизи в нём видно тёмное окошко неба, а под ним на глади — тонкая тень
    const l = Math.hypot(d, ey), rx = dz / d, rz = -dx / d, ux = -dx / d * ey / l, uy = d / l, uz = -dz / d * ey / l, P = (a, c) => [x + rx * a + ux * c, wl + 0.03 + r * 0.94 + uy * c, z + rz * a + uz * c], n = d < 30 ? 11 : d < 70 ? 8 : 6, c = [];
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * TAU; c.push(P(Math.sin(t) * r, -Math.cos(t) * r * 0.94)); } m.poly(c, ink);
    if (d < 42) m.poly([[-0.52, 0.5], [-0.2, 0.62], [-0.08, 0.34], [-0.4, 0.18]].map(([a, v]) => { const w = P(a * r, v * r); return [w[0] + dx / d * 0.02, w[1] + 0.01, w[2] + dz / d * 0.02]; }), low);
  }
}

// камень (дело «БРОСИТЬ КАМЕНЬ», deeds.js): «Круги расходятся — но не симметрично. Они идут только в одну сторону:
// к тебе». Камень ложится на треть пути от середины к бросившему; круги — дугами к нему одному, по воде, и гаснут,
// не дойдя до берега; всплеск — в такт со звуком (undersound.js plop)
const lkIn = (x, z) => Math.hypot((x - LK.CX) / LK.RX, (z - LK.CZ) / LK.RZ) / lkK(Math.atan2(z - LK.CZ, x - LK.CX));
export function lakeRipples(m, E, g, mem = {}) {
  const t = E.deed; if (!(t >= 0) || t > RIPPLE.AT + RIPPLE.N * RIPPLE.GAP + RIPPLE.LIFE) { mem.rt = undefined; return; }
  if (mem.rt === undefined || t < mem.rt) { mem.tx = E.x ?? 0; mem.tz = E.z ?? 0; }       // новый бросок: место — где стоял бросивший
  mem.rt = t;
  const wl = lakeLevel(g), a0 = Math.atan2(mem.tz - LK.CZ, mem.tx - LK.CX);
  const px = LK.CX + Math.cos(a0) * LK.RX * 0.36, pz = LK.CZ + Math.sin(a0) * LK.RZ * 0.36, b0 = Math.atan2(mem.tz - pz, mem.tx - px);
  const s = t - RIPPLE.AT, sa = 0.8 * (1 - s / 0.5);
  if (s > 0 && s < 0.5 && sa >= FAINT) for (let k = 0; k < 5; k++) { const an = k * 1.26 + 0.3, r = s * 4; ball(m, px + Math.cos(an) * r, wl + 0.4 + Math.sin(Math.PI * s / 0.5) * 2.2 * (k % 2 ? 0.7 : 1), pz + Math.sin(an) * r, 0.35, steam(sa), 5); }   // всплеск: брызги вверх и врозь
  for (let i = 0; i < RIPPLE.N; i++) {
    const R = rippleAt(i, t); if (!R || R.a < FAINT) continue;
    const n = 12, ink = steam(R.a), w = 0.32, P = (an, r) => [px + Math.cos(an) * r, wl + 0.08, pz + Math.sin(an) * r];   // над бликами и пеной (их верх — +0,05)
    for (let k = 0; k < n; k++) {
      const an0 = b0 - RIPPLE.SPAN / 2 + RIPPLE.SPAN * k / n, an1 = an0 + RIPPLE.SPAN / n * 0.86, [x0, , z0] = P(an0, R.r), [x1, , z1] = P(an1, R.r);
      if (lkIn(x0, z0) > 0.99 || lkIn(x1, z1) > 0.99) continue;                     // «Круги достигают берега»: до самой кромки воды
      face(m, [P(an0, R.r), P(an1, R.r), P(an1, R.r + w), P(an0, R.r + w)], ink);
    }
  }
}

// ── русло: вода ── В луже меняется небо, а не вода: до подлинника она тёмная, в подлинник небо приходит в неё по капле, и остаётся навсегда — голубое, дневное,
// «которого над миром больше нет» (IRONY_DEVICES И-11; шёпот «...вода помнит цвет...»). Круги — от капель, только в дождь: в сухую погоду гладь стоит, «вода СТОИТ и не
// течёт» (world_cells.js rain-copy). Мокрая глина вокруг блестит; кромка воды — одна и та же во всякую погоду
const PD_DROPS = Array.from({ length: 15 }, (_, i) => { const x = lerp(PUDDLE.X0 + 1, PUDDLE.X1 - 1, ((i * 0.618034 + 0.31) % 1)), q = pdAt(x); return [x, lerp(q[0], q[1], 0.2 + 0.6 * hh(i, 1, 49)), 0.1 + 0.5 * (i / 15) ** 0.7, 3.2 + 2.6 * hh(i, 2, 49)]; });   // капли подлинника: где, на какой доле, до какого круга
// сколько неба в луже: 0 — ни капли, 1 — вся. Пришедшее не уходит
export const skyIn = A => (A.done ? 1 : A.line ? Math.max(0, Math.min(1, A.full)) : 0);
// вода в столбце x, занятая небом на доле k: отрезки [z0, z1]
function skySpans(x, k) { const e = pdAt(x), L = []; if (!e) return L; for (const [cx, cz, at, R] of PD_DROPS) { const r = R * Math.sqrt(sm((k - at) / 0.36)) , d = r * r - (x - cx) ** 2; if (d <= 0) continue; const h = Math.sqrt(d), a = Math.max(e[0], cz - h), b = Math.min(e[1], cz + h); if (b > a) L.push([a, b]); } L.sort((p, q) => p[0] - q[0]); const out = []; for (const q of L) { const w = out[out.length - 1]; if (w && q[0] <= w[1]) w[1] = Math.max(w[1], q[1]); else out.push(q); } return out; }
const DAYSKY = { tone: 1, code: C.DAY, emis: 0 };
export function liveRiverbed(m, tk, E, g) {
  const A = AIR, k = skyIn(A), y = PUDDLE.Y, id = 61, blue = k >= 1, fl = riverY(0, RB.Z, g), far = Math.hypot(E.x || 0, (E.z || 0) - RB.Z) > 230;
  m.push().move(0, fl, RB.Z);
  pdWater(m, blue ? { ...DAYSKY, id } : WA(0.06, { id }), y, far ? 6 : 1); if (far) return m.pop();
  if (k > 0 && !blue) for (let i = 0; i < 150; i++) { const x0 = lerp(PUDDLE.X0, PUDDLE.X1, i / 150), x1 = lerp(PUDDLE.X0, PUDDLE.X1, (i + 1) / 150); for (const [a, b] of skySpans((x0 + x1) / 2, k)) m.poly([[x0, y + 0.012, b], [x1, y + 0.012, b], [x1, y + 0.012, a], [x0, y + 0.012, a]], { ...DAYSKY, id }); }
  // небо в тёмной воде — строкой; в голубой его видно и так
  if (!blue) for (const [x, z, w] of [[-9.6, -0.7, 2.1], [-6.9, 0.5, 1.1], [-4.7, -1.7, 2.6], [-1.6, -0.9, 1.2], [0.6, 0.1, 1.5], [3.4, -1.9, 1.7]]) if (!(k > 0.3)) m.poly([[x, y + 0.02, z + 0.08], [x + w, y + 0.02, z + 0.08], [x + w, y + 0.02, z - 0.08], [x, y + 0.02, z - 0.08]], { ...BONE_D, id });
  if (A.rain > 0) pdRings(m, A, blue || k > 0.5 ? { ...SHADE, id } : { ...LINE, id }, y + 0.03);
  if (A.wet > 0.03) clayShine(m, A, E, g, fl);
  m.pop();
}
// круги: каждый живёт с секунду, расходится и рвётся; за кромку не выходит
function pdRings(m, A, ink, y) {
  for (let i = 0; i < 15; i++) {
    const T0 = 1.1 + 0.7 * hh(i, 1, 51), c = A.t / T0 + 7 * hh(i, 2, 51), n = Math.floor(c), a = c - n; if (hh(i, n % 997, 53) >= Math.max(0.12, A.drops) * 0.95) continue;
    const x = lerp(PUDDLE.X0 + 0.5, PUDDLE.X1 - 0.5, hh(i, n % 991, 55)), e = pdAt(x), z = lerp(e[0], e[1], 0.12 + 0.76 * hh(i, n % 983, 57));
    for (const [late, big] of [[0, 1], [0.3, 0.62]]) { const u = (a - late) / (1 - late); if (u <= 0) continue; const r = (0.15 + 1.9 * Math.sqrt(u)) * big, w = 0.075 * (1 - 0.45 * u), S = 18;
      for (let s = 0; s < S; s++) { if (hh(s, i, 59) < u * u * 0.9) continue; const p = s / S * TAU, q = (s + 0.94) / S * TAU, P = (t, R) => [x + Math.cos(t) * R, y, z + Math.sin(t) * R], A0 = P(p, r), B0 = P(q, r); if (!inPuddle(A0[0], A0[2], 0.06) || !inPuddle(B0[0], B0[2], 0.06)) continue; face(m, [P(q, r + w), P(q, r - w), P(p, r - w), P(p, r + w)], ink); } }
  }
}
// мокрая глина блестит: блик лежит поперёк взгляда и ходит за идущим, как и положено блику; чем мокрее, тем их больше, под каплями они вздрагивают. Сохла — уходят по одному
const SHINE = Array.from({ length: 150 }, (_, i) => { const a = i * 2.39996, e = Math.sqrt((i + 0.5) / 150) * 0.86; return [Math.cos(a) * RB.RX * e, Math.sin(a) * RB.RZ * e, 0.5 + 1.7 * hh(i, 1, 63) ** 1.5, 0.05 + 0.75 * hh(i, 2, 63), e]; }).filter(([x, z, l]) => ![-1, -0.5, 0, 0.5, 1].some(t => inPuddle(x + l * 0.6 * t, z, -0.3)));
function clayShine(m, A, E, g, fl) {
  const ink = { ...LINE, id: 62 };
  for (const [i, [x, z, l, at]] of SHINE.entries()) {
    if (A.wet < at || (A.rain > 0.02 && hh(i, Math.floor(A.t * 1.7 + 5 * hh(i, 4, 63)) % 997, 65) < 0.24 * A.drops)) continue;
    const dx = (E.x || 0) - x, dz = (E.z || 60) - RB.Z - z, d = Math.hypot(dx, dz) || 1, ux = -dz / d, uz = dx / d, L = l * Math.min(1, 0.3 + (A.wet - at) / 0.1), w = 0.065, y = (X, Z) => (riverY(X, Z + RB.Z, g) ?? fl) - fl + 0.08, a = [x - ux * L / 2, z - uz * L / 2], b = [x + ux * L / 2, z + uz * L / 2], px = dx / d * w, pz = dz / d * w;
    face(m, [[a[0] - px, y(...a), a[1] - pz], [b[0] - px, y(...b), b[1] - pz], [b[0] + px, y(...b), b[1] + pz], [a[0] + px, y(...a), a[1] + pz]], ink);
  }
}

// алтарь: мох — ярусами, по нему узор: спираль, точка, стрелка; смещается раз в десять секунд (sh — номер сдвига)
const MOSS_MARKS = [[[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1]], [[0, 0]], [[0, 0], [1, 0], [2, 0], [1, -1], [1, 1]]];
const mossY = r => (r < 3.1 ? 6.4 + r * 0.113 : r < 3.7 ? 6.75 - (r - 3.1) * 0.83 : r < 6.1 ? 6.3 : r < 6.7 ? 6.3 - (r - 6.1) * 0.83 : 5.8 - (r - 6.7) * 0.1);   // верх мха на расстоянии r от середины камня
function altarMarks(m, sh) {                                                                         // в осях камня
  const id = m.id();
  for (let k = 0; k < 7; k++) { const mk = MOSS_MARKS[(k + sh) % 3], X = (-9 + ((k * 5 + sh * 2) % 19)) * 0.56, Z = (-3 + ((k * 3 + sh) % 6)) * 1.05;
    for (const [dx, dz] of mk) { const x = X + dx * 0.55, z = Z + dz * 0.55, y = mossY(Math.hypot(x + 0.22, z + 0.22)) + 0.04; m.box(x, y, z, x + 0.45, y + 0.06, z + 0.45, { ...BONE_D, tone: 0.6, id }); } }
}
export const altarBreath = tk => Math.max(0, (Math.sin(pos(tk) * 0.012) - 0.2) / 0.8);             // вдох мха: 0 — кайма лежит, 1 — поднята
// нить к ботинкам: растёт, пока идущий стоит ближе восьмидесяти точек (за одиннадцать секунд — до ног); ушёл или пошёл —
// втягивается, быстрее, чем росла. reach — доля пути 0…1; dt — шагов с прошлого кадра
export const altarReach = (reach, near, still, dt) => Math.max(0, Math.min(1, reach + (near && still ? 0.0015 : -0.004) * dt));
export function liveAltar(m, tk, E, g, mem) {
  const { X, Z } = AL, y0 = g(X, Z) + 0.4, t = pos(tk);
  m.push().move(X, y0, Z);
  altarMarks(m, Math.floor(t / 600));
  { const up = altarBreath(t); if (up > 0) m.lathe([[11.05, 4.15], [11.15, 4.3 + up * 0.5], [10.5, 4.75 + up * 0.45], [10.2, 4.85]], 16, { smooth: true, ...T(0.5) }); }   // мох дышит: кайма по краю поднимается и опадает
  m.pop();
  const dx = E.x - X, dz = E.z - Z, d = Math.hypot(dx, dz) || 1, dt = mem.tk === undefined ? 0 : Math.max(0, Math.min(30, tk - mem.tk));
  const still = mem.x !== undefined && Math.hypot(E.x - mem.x, E.z - mem.z) < 0.02 * Math.max(1, dt);
  mem.reach = altarReach(mem.reach || 0, d < 80, still, dt); mem.tk = tk; mem.x = E.x; mem.z = E.z;
  if (mem.reach > 0 && d > 13) { const ux = dx / d, uz = dz / d, Ln = (d - 11.4) * mem.reach, n = Math.max(2, Math.ceil(Ln / 2)), pts = [];
    for (let i = 0; i <= n; i++) { const sv = Ln * i / n, w = Math.sin(sv * 0.6) * 0.8 * Math.min(1, sv / 3), x = X + ux * (11.4 + sv) - uz * w, z = Z + uz * (11.4 + sv) + ux * w; pts.push([x, g(x, z) + 0.22, z]); }
    m.tube(pts, 0.2, 3, T(0.3, { id: m.id() })); }
}

// Ворон: тело стоит, голова поворачивается к идущему — на шее, не дальше, чем шее положено; моргает редко; изредка
// переминается. head — поворот головы от оси тела, eye — открыт ли глаз, up — приподнялся ли
function ravenBird(m, head, eye, up, peck = 0) {
  m.push().move(12.5, 36.2 + up, 6.5).rotY(-0.5); const id = m.id(), o = { ...SHADE, id };
  m.push().rotX(-0.25); m.lathe([[0.6, 0], [2.1, 1.4], [2.5, 3.4], [1.9, 5.4], [1.1, 6.4]], 8, { smooth: true, sz: 1.25, ...o }); m.pop();                 // тело
  m.push().move(0, 0, 0.9).rotY(head).move(0, 0, -0.9);                                                                                              // голова — на шее
  if (peck) m.move(0, 6.3, 1.2).rotX(peck * 0.85).move(0, -6.3, -1.2);                                                                              // клюёт воздух — с шеи вниз
  ball(m, 0, 7.3, 1.6, 1.55, o, 8); m.taper(-0.55, 2.4, 0.55, 3.4, 6.7, -0.12, 4.8, 0.12, 5.1, 6.4, T(0.3, { id })); m.box(-0.5, 7.2, 2.4, 0.5, 7.7, 3.5, T(0.36, { id }));   // клюв тяжёлый
  if (eye) for (const sd of [-1, 1]) m.box(sd * 1.05 - 0.2, 7.5, 2.3, sd * 1.05 + 0.2, 7.9, 2.7, { ...LINE, id: m.id() });                            // глаз — костью
  m.box(-0.5, 8.75, 1, 0.5, 8.9, 2, T(0.4, { id: m.id() })); m.pop();                                                                                    // отлив на темени
  m.taper(-1.2, -4.4, 1.2, -2.6, 0.2, -0.9, -1.4, 0.9, -0.2, 2.2, o);                                                                                     // хвост — назад и вниз
  m.box(-1.6, 4.6, -0.4, 1.6, 5, 1.2, T(0.34, { id: m.id() }));                                                                                          // отлив на спине
  for (const sd of [-1, 1]) m.tube([[sd * 0.8, 0.4, 0.8], [sd * 0.9, -0.9 - up, 1.2]], 0.16, 3, T(0.3)); m.pop();                                        // лапы на прутьях
}
export const ravenBlink = tk => Math.floor(pos(tk) / 7) % 260 <= 3;                                  // моргнул: полсекунды из тридцати
export const ravenStep = tk => (Math.floor(pos(tk) / 900) % 7 === 0 && Math.floor(pos(tk) / 60) % 2 ? 0.6 : 0);   // переминается: четверть минуты из двух без малого
export const RAVEN_NECK = 1.9;
export const RAVEN_CRUST = [11.4, 35.85, 8.5];                                                    // где лежит корка: кромка гнезда перед птицей
const PECK_END = PECKS.AT + PECKS.N * PECKS.EVERY + 0.4;
export function ravenHead(x, z) { let a = Math.atan2(x - 12.5, z - 6.5) + 0.5; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.max(-RAVEN_NECK, Math.min(RAVEN_NECK, a)); }   // куда смотреть: угол от оси тела
function ravenLeaf(m, tk, E, g) {
  // лист под дубом: ветер поднимает и кладёт
  const lift = Math.max(0, Math.sin(pos(tk) * 0.004 + 1.3)) * (0.4 + (E.wind || 0) * 2.2), dir = (E.wx || 0) < 0 ? -1 : 1, x = 14 + lift * 3 * dir, z = 6;
  m.push().move(x, g(x, z) + 0.14 + lift * 2, z).rotY(0.7).rotZ(lift * 0.5 * dir); m.box(-1.5, 0, -1, 1.5, 0.06, 1, { ...BONE_D, tone: 0.84, id: m.id() }); m.pop();
}
function ravenOnNest(m, tk, E, g, mem) {
  const pk = peckAt(E.deed), pecking = E.deed >= 0 && E.deed < PECK_END;
  const want = pecking ? ravenHead(RAVEN_CRUST[0] + 1.1, RAVEN_CRUST[2] + 0.4) : ravenHead(E.x, E.z), dt = mem.tk === undefined ? -1 : Math.max(0, Math.min(30, tk - mem.tk));   // клюёт — воздух рядом с коркой
  mem.head = dt < 0 ? want : mem.head + (want - mem.head) * (1 - Math.pow(0.94, dt)); mem.tk = tk;
  ravenBird(m, mem.head, !ravenBlink(tk), ravenStep(tk), pk);
  // корка (дело «НАКОРМИТЬ ВОРОНА», deeds.js): «Ты кладёшь корку на ветку. Ворон клюёт — но не корку». Не взята — лежит
  // на кромке гнезда перед птицей (кромка там — на высоте 35,8)
  if (E.done) { const [x, y, z] = RAVEN_CRUST; m.push().move(x, y, z).rotY(0.6); m.box(-0.9, 0, -0.5, 0.9, 0.55, 0.5, { ...BONE_D, tone: 0.5, id: m.id() }); m.box(-0.75, 0.55, -0.38, 0.75, 0.62, 0.38, { ...BONE_D, tone: 0.66, id: m.id() }); m.pop(); }
}
const LIVES_RAVEN = [ravenOnNest, ravenLeaf];                              // горят порознь: птица — с гнездом, лист — у земли (lives)
export function liveRaven(m, tk, E, g, mem) { for (const f of LIVES_RAVEN) f(m, tk, E, g, mem); }

// ── ТАБЛИЦА · дальний круг и земля. Строка — как в TOWN_BUILDS: [место, сборщик, мера, сдвиг, упоры, поляна, o];
// o.holes — проёмы в земле, o.floor — пол под ногами (см. main.js) ──
export const FAR_BUILDS = [
  ['pipeline', buildPipeline, 1.6, [0, 0], [[-41.5, 45.5, -7.8, 7.8], [-10, 20, 8.5, 19]], [-46, 50, -13, 22]],
  ['crater', buildCrater, 2, [0, 0], [], [-22, 22, -42, 2], { holes: [['e', 0, CR.Z, CR.RC + 0.3, CR.RC + 0.3]], floor: craterY, view: [62, -6] }],
  // пропасть в рисунке стоит у самого вала городка; выросшая, она врезалась бы в вал и ров — сдвинута на тридцать восемь точек к востоку (п)
  ['pit', buildPit, 2, [38, 0], ovalStops(0, PIT.Z, PIT.RX + 1, PIT.RZ + 1), [-26, 26, -30, 0], { holes: [['e', 0, PIT.Z, PIT.RX, PIT.RZ]], view: [70, -12], live: livePit }],
  ['lake', buildLake, 2, [0, 0], [...ovalStops(LK.CX, LK.CZ, LK.RX, LK.RZ), [34, -11, 2]], [-60, 62, -64, 4], { holes: [['e', LK.CX, LK.CZ, LK.RX * LK.HOLE, LK.RZ * LK.HOLE]], live: liveLake }],
  ['nocturnal', buildPlain, 2, [0, 0], [], [-36, 36, -104, 6], { holes: [['e', NP.CX, NP.CZ, NP.RX * 0.78, NP.RZ * 0.78]] }],
  ['riverbed', buildRiverbed, 2, [0, 0], [[-15, RB.Z - RB.RZ - 3, 7.5]], [-32, 32, -32, 4], { holes: [['e', 0, RB.Z, RB.RX, RB.RZ]], floor: riverY, live: liveRiverbed }],
  // подвал: вдоль кромки — упоры кругами (края проёма идут наискось); у заднего левого угла кромка открыта — там площадка марша.
  // Выросший вдвое, он лёг левым краем на тропу к южному выходу — идущий по ней упирался в кромку марша (Г4 прогонов 21.12) —
  // сдвинут на двадцать точек к востоку: от оси тропы до упоров — шесть с лишним, полоса тропы проходит мимо
  ['basement', buildBasement, 2, [20, 0], [[-12.5, 18, -39, -35.2], [-18, 22, BS.SZ, BS.SZ + 3], [6.4, 18, -35.2, BS.SZ], ...[0.1, 0.3, 0.5, 0.7, 0.9].flatMap(t => [[lerp(-21, 0, t), lerp(-20, -7, t), 3], [lerp(21, 0, t), lerp(-20, -7, t), 3]]), ...[0.2, 0.5, 0.8].flatMap(t => [[lerp(17, 21, t) + 1, lerp(-35, -20, t), 3], [lerp(-17, -21, t) - 1.5, lerp(-30, -20, t), 2.6]])],
    [-29, 29, -41, -2], { holes: [['p', ...BS.P]], floor: basementY, floorBox: [-17, 6.5, -35, BS.SZ], view: [92, -8] }],
  ['crypt', buildCrypt, 1.5, [0, 0], [[-17, -CRY.HW, -CRY.D, 0], [CRY.HW, 17, -CRY.D, 0], [-17, -CRY.HW, CRY.BACK, -CRY.D], [CRY.HW, 17, CRY.BACK, -CRY.D], [-17, 17, CRY.BACK - 4, CRY.BACK], [-CRY.HW, CRY.HW, CRY.BACK, -23]],
    [-21, 21, -41, 6], { holes: [['p', [-CRY.HW, -CRY.D + 0.6], [CRY.HW, -CRY.D + 0.6], [CRY.HW, CRY.BACK], [-CRY.HW, CRY.BACK]]], floor: cryptY, floorBox: [-CRY.HW, CRY.HW, CRY.BACK, -CRY.D + 1], live: liveCrypt }],
  ['raven', buildRaven, 3, [0, 0], [[0, 0, 4.4]], [-21, 21, -16, 15], { view: [175, 13], live: liveRaven, lives: LIVES_RAVEN }],
  ['altar', buildAltar, 1, [0, 0], [[AL.X, AL.Z, AL.R]], [-30, 31, -42, -2], { live: liveAltar }],
  ['watchtower', buildWatchtower, 2, [0, 0], [[-WT.HW, WT.Z1, 1.6], [WT.HW, WT.Z1, 1.6], [WT.HW, WT.Z0, 1.6], [-WT.HW, WT.Z0, 1.6], [-5.5, 3.5, WT.Z1 + 2, WT.Z1 + 4.4]], [-17, 17, -13, 11], { view: [165, 12], live: liveWatchtower }],
];
