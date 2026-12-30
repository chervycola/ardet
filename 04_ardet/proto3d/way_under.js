// ═══════════════════════════════════════
// ЛЮКИ НА ЛИНИЮ В ПОДЗЕМЕЛЬЯХ — «в некоторых местах подвала будет лифт или вход в эти тоннели» (слово автора; план — weave/UNDERGROUND_CART_2026-12-19.md §6).
// HATCHES[ключ подземелья] = [{ station — id станции (cart.js STATIONS), at: [x, z] — середина люка в осях подземелья, y — высота точки взгляда, stand: { x, z, yaw, pitch } — где
// стоит сошедший с карты; kind — чем обложен; wall, out, F, top — у какой точки стены, куда от неё наружу, пол, верх лотка }]. CUTS — срезы линии (катакомбы, убежище): сходят и садятся у торца
// последнего кольца; формы нет, путь виден сам, и отвечать там нечему — первое нажатие уже ведёт.
// Устройство у всех одно. Колодец примыкает к стене, и по ней в него уходят скобы и кабельный лоток (waykit.js tray) — уходят и под закрытой крышкой, в щель за ней: видно, что здесь
// лазают вниз. На чугунной крышке отлита сама сеть: пять путей от узла и неровное кольцо, север — на север; кто поедет, узнает её на карте. Внизу темнота и отсвет рельса.
// Обложен каждый по-своему, и у каждого своя причина:
//   lime  — у ставкирки: порог известняковый, просел седлом против скоб — здесь садятся и ставят ногу. Камень справа длиннее и весь в дугах: на него сдвигают крышку.
//   well  — у нилометра: люк лёг на старый колодец. По краю желобки от верёвок: воду тянули тем же путём, каким теперь спущен кабель. Крышка съезжает с высокого края и встаёт боком на пол.
//   frost — под морозилкой: снег съехал лазом до самой стены, а вокруг оголовка протаял кругом — снизу теплее. Нижние скобы голые, верхние белые; кот уже был и ушёл к трубам.
// buildHatches(m, ключ) — неподвижное (в общую форму подземелья); buildLids(m, ключ, age) — крышки: age(station) — секунд с первого нажатия (Infinity — закрыта).
// Оси люка — как у входов наверху (waykit.js frame): x — вдоль стены, z — от стены, y — от пола. Чистый модуль.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TAU, T, NIGHT, BONE, cl, mix, smooth, roll, frame, tray } from './waykit.js';

const NORTH = [0, 1], SOUTH = [0, -1];                                                       // у северной стены люк смотрит на юг, у южной — на север
export const LID = { r: 4.6, t: 0.9, z: 7.2, SLIDE: 1.2 };                                       // крышка: радиус, толщина, от стены до середины; за сколько секунд сдвигается
const WELL = { hx: 4.35, z1: 11.6, deep: 46 };                                                 // колодец под полом: полуширина, дальний от стены край, глубина
export const HATCHES = {
  u1: [
    { station: 'ar_41', kind: 'lime', wall: [40, -18], out: NORTH, F: 6, top: 36, stand: { x: 20, z: 4, yaw: -90, pitch: -8 } },
    { station: 'nilometer', kind: 'well', wall: [722, 18], out: SOUTH, F: 6, top: 37, stand: { x: 694, z: -8, yaw: -90, pitch: -4 } },
  ],
  u7: [{ station: 'park_freezer', kind: 'frost', wall: [-8, 190], out: SOUTH, F: 6, top: 33.4, stand: { x: -38, z: 162, yaw: -90, pitch: -8 } }],
};
export const CUTS = {
  u2: [{ station: 'ar_46', key: 'cathedral', at: [-80, -64], y: 36, stand: { x: -80, z: -51, yaw: 0, pitch: -4 } }],      // чёрный собор: в сети он под id места (ar_46), в STATIONS — ключом. Торец северный: южный — на ходу к галерее
  u4: [{ station: 'factory_cellar', at: [-68, 0], y: 20, stand: { x: -55, z: 4, yaw: -90, pitch: -4 } }],              // западный: оттуда труба и приходит
};                                                                                          // цель — в самой трубе, за спиной у сошедшего: зовёт назад, только когда обернёшься
for (const L of Object.values(HATCHES)) for (const h of L) { const [x, z] = frame(h.out).world(0, LID.z); h.at = [h.wall[0] + x, h.wall[1] + z]; h.y = h.F + 4; }
// оголовок: H — высота, edge — край, через который крышка перевешивает; x0, x1, z1 — докуда не пройти: вместе с местом у стены, куда она ложится
const SHELL = { lime: { H: 2, x0: -8.6, x1: 17.4, z1: 15.4 }, well: { H: 4.6, edge: 6.7, x0: -7.9, x1: 12.8, z1: 15.1 }, frost: { H: 2.4, edge: 5.7, x0: -6, x1: 13, z1: 12.9 } };

// ── пол: вырез под колодец (прямоугольник в осях подземелья) и где не пройти ──
const at = key => HATCHES[key] || [];
export const hatchHoles = key => at(key).map(h => { const F = frame(h.out), a = F.world(-WELL.hx, 0), b = F.world(WELL.hx, WELL.z1), [x, z] = h.wall; return { x0: x + Math.min(a[0], b[0]), x1: x + Math.max(a[0], b[0]), z0: z + Math.min(a[1], b[1]), z1: z + Math.max(a[1], b[1]) }; });
// прямоугольник пола без вырезов: put(x0, x1, z0, z1) — на каждый кусок; сетка у кусков общая, щелей между ними нет
export function floorRound(x0, x1, z0, z1, holes, put) {
  const H = holes.filter(q => q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0), cut = (a, b, L) => [...new Set([a, ...L.filter(v => v > a + 1e-6 && v < b - 1e-6), b])].sort((p, q) => p - q);
  const X = cut(x0, x1, H.flatMap(q => [q.x0, q.x1])), Z = cut(z0, z1, H.flatMap(q => [q.z0, q.z1]));
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if (!H.some(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)) put(X[i], X[i + 1], Z[j], Z[j + 1]); }
}
export function hatchBlocks(key, X, Z) { for (const h of at(key)) { const S = SHELL[h.kind], [x, z] = frame(h.out).own(X - h.wall[0], Z - h.wall[1]); if (x > S.x0 - 0.8 && x < S.x1 + 0.8 && z < S.z1 + 0.6) return true; } return false; }

// ── цели и места прибытия: без имени и без слов ──
const LINE_USE = '✦ использовать';
const stops = key => [...at(key), ...(CUTS[key] || [])];
export const lineTargets = (key, shown = null) => stops(key).map(h => ({ id: 'line:' + h.station, station: h.station, use: 'cart', useLabel: LINE_USE, name: '', look: '', X: h.at[0], Y: h.y, Z: h.at[1], r: 26, reach: 52, noLay: true, ...(shown ? { shown: () => shown(h.station) } : {}) }));
export const lineStarts = key => Object.fromEntries(stops(key).flatMap(h => [h.station, h.key].filter(Boolean).map(id => ['line:' + id, { ...h.stand }])));

// ═══ КРЫШКА ═══
// сеть в долях крышки (cart.js makeNet): след кольца — тридцать точек по кругу с запада, узел и пять дальних станций; x — восток, z — юг
const RING30 = [0.992, 0.985, 0.969, 0.948, 0.922, 0.898, 0.878, 0.862, 0.86, 0.869, 0.879, 0.91, 0.942, 0.971, 0.993, 1, 0.995, 0.978, 0.954, 0.929, 0.906, 0.888, 0.879, 0.88, 0.892, 0.918, 0.945, 0.962, 0.972, 0.985];
const NET = LID.r - 1.05, onLid = ([x, z]) => [x * NET, z * NET], HUB = onLid([0.096, 0.052]), FAR5 = [[-0.977, -0.17], [0.111, -0.852], [0.791, -0.502], [0.994, -0.047], [-0.009, 0.879]].map(onLid);
// насечка в поле, как у всякой уличной крышки, — мимо линий сети
const STUDS = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
  const x = (i + (j & 1) * 0.5) * 0.78, z = j * 0.7, off = q => { const ax = q[0] - HUB[0], az = q[1] - HUB[1], u = cl(((x - HUB[0]) * ax + (z - HUB[1]) * az) / (ax * ax + az * az), 0, 1); return Math.hypot(x - HUB[0] - ax * u, z - HUB[1] - az * u); };
  if (Math.hypot(x, z) < NET * 0.86 - 0.3 && Math.hypot(x - HUB[0], z - HUB[1]) > 1.15 && FAR5.every(q => off(q) > 0.52)) STUDS.push([x, z]);
}
// в своих осях: середина низа — ноль; turn — поворот рисунка, чтобы север лежал на севере. Линии сети затёрты подошвами до блеска
function lid(m, turn) {
  const { r, t } = LID, n = 22, w = 0.16, y = t + 0.16, line = T(0.86, { id: m.id() }), top = m.id();
  m.lathe([[r, 0], [r, t - 0.25], [r - 0.3, t]], n, { ...T(0.36), id: m.id(), smooth: true }); m.poly(m.ring(n, t, r - 0.3), T(0.16, { id: top }));
  m.push().rotY(turn);
  const pt = (i, s) => { const a = -Math.PI + (i + 0.5) / 30 * TAU, q = RING30[i % 30] * NET + s; return [Math.cos(a) * q, y, Math.sin(a) * q]; };
  for (let i = 0; i < 30; i++) m.quad(pt(i, w), pt(i + 1, w), pt(i + 1, -w), pt(i, -w), line);
  for (const [fx, fz] of FAR5) { const dx = fx - HUB[0], dz = fz - HUB[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w, e = (l + 0.62) / l, [x, z] = HUB;                                  // путь — от узла и чуть за кольцо: платформа
    m.quad([x - nx, y, z - nz], [x + nx, y, z + nz], [x + dx * e + nx, y, z + dz * e + nz], [x + dx * e - nx, y, z + dz * e - nz], line); m.poly([[-0.42, 0], [0, 0.42], [0.42, 0], [0, -0.42]].map(([a, b]) => [fx + a, y + 0.02, fz + b]), line); }
  m.poly(m.ring(8, y + 0.02, 0.72).map(p => [p[0] + HUB[0], p[1], p[2] + HUB[1]]), line);
  for (const [a, b] of STUDS) m.quad([a - 0.17, t + 0.08, b], [a, t + 0.08, b + 0.17], [a + 0.17, t + 0.08, b], [a, t + 0.08, b - 0.17], T(0.62, { id: top }));
  m.pop();
}
// где крышка через age секунд: поддалась, едет по оголовку; на ровный камень ложится плашмя, с высокого края перевешивает и встаёт боком на пол
export function lidAt(kind, age) {
  const { H, edge } = SHELL[kind], t = age >= 0 && age !== Infinity ? Math.min(1, age / LID.SLIDE) : 0, up = 0.35 * Math.sin(Math.PI * cl(t / 0.16, 0, 1));
  if (!edge) { const k = smooth((t - 0.1) / 0.9); return { x: 9.2 * k, y: H + up, z: LID.z + 0.5 * k, tilt: 0.02 * k, turn: 0.55 * k }; }
  const over = LID.r - 1.9, phi = Math.asin((H - 0.2) / (LID.r + over)), k = smooth((t - 0.1) / 0.58), f = cl((t - 0.62) / 0.38, 0, 1) ** 2, a = phi * f;
  return { x: mix(edge * 0.94 * k, edge + over * Math.cos(phi), f), y: H + up - over * Math.sin(a), z: LID.z + 0.3 * k, tilt: a, turn: 0.5 * k };
}
// тёплый воздух снизу: крышка поддалась — и на морозе встаёт пар. Один выдох, к REST вышел весь: дальше крышки не меняются, и движок их не пересобирает (main.js lidsStep)
export const REST = 2;
const BREATH = [[0.3, -3.5, 0.7], [0.44, -2.5, 1], [0.6, -0.9, 1.2], [0.76, 0.6, 1.1], [0.9, -0.4, 0.85]], PUFF = 1.1;                 // первые клубы — в щель, что открылась за крышкой: сквозь чугун пар не идёт
function breath(m, age) {
  for (const [t0, dx, size] of BREATH) {
    const a = (age - t0) / PUFF; if (a <= 0 || a >= 1) continue; const r = 3.1 * size * Math.pow(Math.sin(Math.PI * Math.pow(a, 0.7)), 0.8), y = -2 + 19 * a * (1.35 - 0.35 * a), o = { tone: 0.9, code: C.LIT, id: 230 + Math.round(t0 * 20), smooth: true };
    for (let k = 0; k < 3; k++) { const u = k * 2.6 + t0 * 5, q = r * (k ? 0.66 : 1), d = k ? r * 0.74 : 0; m.push().move(dx * (1 - 0.35 * a) + 1.2 * a * Math.sin(t0 * 9) + Math.cos(u) * d, y + (k ? Math.sin(u * 1.7) * r * 0.45 : 0), LID.z + Math.sin(u) * d); m.lathe([[0, -q], [q * 0.78, -q * 0.6], [q, 0], [q * 0.78, q * 0.6], [0, q]], 7, o); m.pop(); }
  }
}
export function buildLids(m, key, age) {
  for (const h of at(key)) {
    const rot = frame(h.out).rot, a = age ? age(h.station) : Infinity, p = lidAt(h.kind, a);
    m.push().move(h.wall[0], h.F, h.wall[1]).rotY(rot); if (h.kind === 'frost' && a < REST) breath(m, a);
    m.move(p.x, p.y, p.z).rotZ(-p.tilt).rotY(-p.turn); lid(m, -rot); m.pop();
  }
  return m;
}

// ═══ НЕПОДВИЖНОЕ ═══
const LADDER = [19, 14, 9, 4, -1, -6, -11, -16, -21], railOf = H => 1.7 * H - 30;                            // рельс — на такой глубине, чтобы от края люка его было видно: чем выше край, тем мельче
export function buildHatches(m, key) {
  for (const h of at(key)) {
    m.push().move(h.wall[0], h.F, h.wall[1]).rotY(frame(h.out).rot);
    shaft(m, SHELL[h.kind].H); rungs(m, h.kind === 'lime' ? 0.86 : 0.14);                                                                // на чёрных ставах скобы светлые, на светлом камне — чёрные
    tray(m, [[2.7, h.top - 2, 0.25], [2.7, 2, 0.25], [2.7, railOf(SHELL[h.kind].H) + 0.6, 0.25]]);
    ({ lime, well, frost })[h.kind](m, h);
    m.pop();
  }
  return m;
}
// колодец: стены тёмные и темнеют вниз; на дне отсвет рельса — кусками, между ними шпалы
function shaft(m, H) {
  const { hx, z1, deep } = WELL, rail = railOf(H), Y = [H - 0.15, -4, -12, -deep], K = [0.16, 0.1, 0.05], ids = [m.id(), m.id(), m.id()];
  for (let i = 0; i < 3; i++) { const a = Y[i], b = Y[i + 1], t = q => T(K[i], { id: ids[q] });
    m.quad([hx, b, 0], [-hx, b, 0], [-hx, a, 0], [hx, a, 0], t(0)); m.quad([-hx, b, 0], [-hx, b, z1], [-hx, a, z1], [-hx, a, 0], t(1)); m.quad([hx, b, z1], [hx, b, 0], [hx, a, 0], [hx, a, z1], t(1)); m.quad([-hx, b, z1], [hx, b, z1], [hx, a, z1], [-hx, a, z1], t(2)); }
  m.quad([-hx, -deep, 0], [hx, -deep, 0], [hx, -deep, z1], [-hx, -deep, z1], { ...NIGHT, id: ids[2] });
  for (const [x0, x1] of [[-hx, -1.1], [-0.5, 2.9], [3.3, hx]]) m.quad([x0, rail, 3.1], [x0, rail, 3.75], [x1, rail, 3.75], [x1, rail, 3.1], { ...BONE, id: ids[2] });
}
// скобы: вверху — под руку тому, кто вылезает; внизу светлые — вытерты ладонями
function rungs(m, on, x = -1.7) { for (const y of LADDER) m.tube([[x - 2.3, y, 0], [x - 2.3, y, 1.9], [x + 2.3, y, 1.9], [x + 2.3, y, 0]], 0.36, 5, T(y > 0 ? on : mix(0.8, 0.24, cl(-y / 30, 0, 1)), { id: m.id() })); }
// плита с круглым проёмом под крышку: полуширина, перед, высота; c — скос передних углов; за проёмом, у стены, — щель
function plate(m, hx, z1, y, o, c = 0) {
  const R = LID.r - 0.3, far = a => { const s = Math.abs(Math.sin(a)), q = Math.cos(a); let k = Math.min(hx / Math.max(1e-6, s), (q > 0 ? z1 - LID.z : LID.z - 2.5) / Math.max(1e-6, Math.abs(q))); if (c && q > 0) k = Math.min(k, (hx + z1 - LID.z - c) / (s + q)); return k; };
  const A = Array.from({ length: 32 }, (_, i) => i / 32 * TAU); for (const [x, z] of [[hx, z1 - LID.z - c], [hx - c, z1 - LID.z], [hx, 2.5 - LID.z]]) for (const q of [-1, 1]) A.push((Math.atan2(q * x, z) + TAU) % TAU); A.sort((a, b) => a - b); A.push(A[0] + TAU);
  for (let i = 0; i + 1 < A.length; i++) { const [a, b] = [A[i], A[i + 1]]; if (b - a < 1e-5) continue; const f = (q, k) => [Math.sin(q) * k, y, LID.z + Math.cos(q) * k]; m.quad(f(a, R), f(a, far(a)), f(b, far(b)), f(b, R), o); }
}

// ── известняк ──
function lime(m, h) {
  const H = SHELL.lime.H, hx = 5.6, z0 = 12, z1 = SHELL.lime.z1, xa = -8.6, xb = 8.4, st = t => T(t, { id: m.id() });
  m.box(xa, -0.2, 0, -hx, H, z0, { ...st(0.66), skip: 'db' }); m.box(hx, -0.2, 0, 17.4, H, z0, { ...st(0.7), skip: 'db' });
  plate(m, hx, z0, H - 0.06, T(0.56, { id: m.id() }));                                                     // рама под крышку: светлее неё — чёрным остаётся только проём
  // порог просел седлом: против скоб на него садятся и ставят ногу; у внутреннего края камень цел, к наружному вытерт глубже. Штрих идёт вдоль камня и провисает вместе с ним
  const dent = (x, z) => 1.45 * Math.exp(-(((x + 1.3) / 3.5) ** 2)) * mix(0.35, 1, (z - z0) / (z1 - z0)), N = 26, X = i => xa + (xb - xa) * i / N, rows = Array.from({ length: 6 }, (_, j) => { const z = z0 + (z1 - z0) * j / 5; return Array.from({ length: N + 1 }, (_, i) => [X(i), H - dent(X(i), z), z]); });
  m.loft(rows, { ...st(0.7), open: true, hatch: 'ring' });
  const face = st(0.72); for (let i = 0; i < N; i++) { const a = rows[5][i], b = rows[5][i + 1]; m.quad([a[0], -0.2, z1], [b[0], -0.2, z1], b, a, face); }
  for (const [x, q] of [[xa, -1], [xb, 1]]) m.quad([x, -0.2, q < 0 ? z0 : z1], [x, -0.2, q < 0 ? z1 : z0], [x, H, q < 0 ? z1 : z0], [x, H, q < 0 ? z0 : z1], face);
  // дуги от крышки на длинном камне
  for (const [z, l, w] of [[3.6, 7.4, 0.1], [5, 9.8, 0.16], [6.1, 8.2, 0.09], [8.9, 9.3, 0.13], [9.9, 6.6, 0.1]]) { const o = { ...NIGHT, id: m.id() }, p = (i, s) => { const u = i / 5; return [hx + 0.3 + l * u, H + 0.03, z + 1.5 * u * u - 0.4 * u + s * w * (1 - u * 0.7)]; }; for (let i = 0; i < 5; i++) m.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), o); }
  // откуда лоток: в ставе выломали дыру вдоль волокна — свежая щепа светлая
  const y = h.top - 1.2, up = [2.2, 3.9, 2.9, 4.4, 2.5], dn = [2.6, 3.4, 2.1], hole = [...up.map((v, i) => [0.4 + i * 1.15, y + v]), ...dn.map((v, i) => [4.6 - i * 1.9, y - v])]; m.poly(hole.map(([a, b]) => [a, b, 0.1]), { ...NIGHT, id: m.id() });
  for (const [a, b, l, w] of [[0.7, 2.5, -1.9, 0.2], [1.75, 3.6, -2.7, 0.24], [3.1, 3.2, -1.5, 0.17], [4.35, 3.9, -3.1, 0.26], [0.9, -2.5, 2.3, 0.22], [4.5, -2.4, 1.6, 0.18]]) m.tri([a - w, y + b, 0.16], [a + w, y + b, 0.16], [a + 0.12, y + b + l, 0.45], { ...BONE, id: m.id() });
}

// ── старый колодец ──
// кольцо подковой: от стены вдоль бока, полукругом спереди и назад к стене; s — путь по нему (бок 7,2, полукруг 22,6, бок 7,2)
const ARC = LID.z * Math.PI, WAY = LID.z * 2 + ARC;
const shoe = (s, r, y, side = 0) => { if (s < LID.z) return [-r, y, s]; if (s > WAY - LID.z) return [r, y, WAY - s]; const a = (s - LID.z) / LID.z - Math.PI / 2; return [Math.sin(a) * r + Math.cos(a) * side, y, LID.z + Math.cos(a) * r - Math.sin(a) * side]; };
function well(m, h) {
  const LOW = [[7.25, 0.85], [7.2, 2.7]], TOP = [[7.1, 2.75], [7.05, 3.5], [6.6, 4.3], [5.75, 4.6], [4.8, 4.55], [4.35, 4.15], [4.35, 3.1]], CUT = [0, 0, 0.1, 0.75, 1.1, 1.2, 0.4], hw = 0.42;
  const GR = [[11.4, 1.1], [14.9, 1.6], [18.6, 1.8], [22.7, 1.2]];                                                                      // желобки от верёвок: место на пути и глубина
  const ring = (P, s, side = 0, dy = 0) => P.map(([r, y], k) => shoe(s, r, y - dy * CUT[k], side)), span = (P, a, b) => { const S = [a, ...[LID.z, WAY - LID.z].filter(v => v > a + 0.01 && v < b - 0.01), b], L = []; S.forEach((v, i) => { if (i) { const n = v <= LID.z + 0.01 || S[i - 1] >= WAY - LID.z - 0.01 ? 1 : Math.max(1, Math.round((v - S[i - 1]) / 0.8)); for (let q = 1; q <= n; q++) L.push(ring(P, S[i - 1] + (v - S[i - 1]) * q / n)); } else L.push(ring(P, v)); }); return L; };
  const lay = (L, o) => m.loft(L, { ...o, open: true }), ink = (t, k) => T(t + 0.07 * (roll(k, 4) - 0.5), { id: m.id() });
  // подошва, над ней ряд камней, поверх — венец; швы вразбежку
  lay(span([[7.9, -0.2], [7.9, 0.8], [7.25, 0.9]], 0, WAY), T(0.5, { id: m.id() })); lay(span([[4.36, 3.6], [4.36, -0.4]], 0, WAY), T(0.1, { id: m.id() }));          // нутро — тёмное
  [0, 5.2, 12.6, 20.6, 28, 33.4, WAY].forEach((b, i, A) => { if (i) lay(span(LOW, A[i - 1], b), ink(0.58, i)); });
  [0, 8.6, 16.9, 25.4, 31.6, WAY].forEach((b, i, A) => { if (!i) return; let a = A[i - 1]; const o = ink(0.68, i + 9);
    for (const [g, d] of GR) { if (g < a || g > b) continue; const E = q => ring(TOP, g, q); lay([...span(TOP, a, g - 0.62), E(-hw)], o); a = g;
      const cut = [E(-hw), ring(TOP, g, -hw * 0.5, d * 0.8), ring(TOP, g, 0, d), ring(TOP, g, hw * 0.5, d * 0.8), E(hw)]; lay(cut.map(q => q.slice(0, 3)), o); lay(cut.map(q => q.slice(2)), T(0.08, { id: m.id() }));
      lay([E(hw), ring(TOP, g + 0.62)], o); a = g + 0.62; }
    lay(span(TOP, a, b), o); });
  // откуда лоток: вынули один камень верхнего ряда
  m.quad([-0.9, h.top - 4.7, 0.1], [6.6, h.top - 4.7, 0.1], [6.6, h.top + 2.8, 0.1], [-0.9, h.top + 2.8, 0.1], { ...NIGHT, id: m.id() });
}

// ── мороз ──
const THAW = 12.8, FAN = [[8, 41], [12, 35], [18, 27], [23, 18], [24.5, 9], [22, 0], [-36, 0], [-38, 9], [-35, 19], [-30, 28], [-26, 36], [-24, 41]];   // проталина; снежный язык из лаза до самой стены (оси люка)
function frost(m, h) {
  const H = SHELL.frost.H, hx = 5.9, z1 = 12.9, c = 1.55, st = (t, id) => T(t, { id: id ?? m.id() });
  // оголовок: литой бетон, квадратный, углы скошены
  const Q = [[-hx, 0], [-hx, z1 - c], [-hx + c, z1], [hx - c, z1], [hx, z1 - c], [hx, 0]]; for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], up = p => [p[0] * 0.97, H, p[1] ? p[1] - 0.15 : 0]; m.quad([a[0], -0.2, a[1]], [b[0], -0.2, b[1]], up(b), up(a), st(0.5 + 0.06 * (i & 1))); }
  plate(m, hx * 0.97, z1 - 0.15, H, st(0.56), c);
  // вокруг — мокрый голый пол, дальше снег: у проталины край подтаял крутым, к полу жилы сходит на нет
  const R = a => THAW + 0.22 * Math.sin(a * 5 + 1) + 0.12 * Math.sin(a * 11), n = 48, a0 = Math.asin(LID.z / THAW), A = i => -a0 + (Math.PI + 2 * a0) * i / n, P = (a, r, y) => [Math.cos(a) * r, y, Math.max(0, LID.z + Math.sin(a) * r)];
  const wet = st(0.23, 21); for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1); m.quad(P(a, 5, 0.04), P(a, R(a) + 0.6, 0.04), P(b, R(b) + 0.6, 0.04), P(b, 5, 0.04), wet); }
  for (const q of [-1, 1]) m.quad([q * 5.5, 0.03, 0], [q * 10.5, 0.03, 0], [q * 12.7, 0.03, LID.z], [q * 5.5, 0.03, LID.z], wet);
  for (const [a, k, l] of [[0.5, 0.72, 1.6], [0.95, 0.9, 2.3], [1.5, 0.8, 1.7], [1.9, 0.93, 2.6], [2.5, 0.76, 1.5], [2.9, 0.88, 1.2]]) { const [x, , z] = P(a, THAW * k, 0), o = { ...BONE, id: 21 }; m.quad([x - l, 0.07, z], [x, 0.07, z + 0.12], [x + l * 0.8, 0.07, z + 0.03], [x, 0.07, z - 0.05], o); }   // вода блестит
  const out = a => { const dx = Math.cos(a), dz = Math.sin(a); let best = 1e9; FAN.forEach(([ax, az], i) => { const [bx, bz] = FAN[(i + 1) % FAN.length], ex = bx - ax, ez = bz - az, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) return; const pz = az - LID.z, t = (ax * ez - pz * ex) / D, u = (ax * dz - pz * dx) / D; if (t > 0 && u > -1e-6 && u < 1 + 1e-6) best = Math.min(best, t); }); return best; };
  const snow = []; for (let i = 0; i <= n; i++) { const a = A(i), r = R(a), q = Math.max(r + 1.2, out(a)), e = smooth(Math.min(i, n - i) / 5), wob = 0.25 * Math.sin(a * 7) + 0.15 * Math.sin(a * 13 + 2); snow.push([[0, 0], [0.05, 0.75 + wob * 0.3], [0.16, 1.15 + wob], [0.5, 1 + wob], [0.84, 0.6], [1, 0]].map(([k, y]) => P(a, r + (q - r) * k, 0.02 + y * (0.25 + 0.75 * e)))); }
  m.loft(snow, { ...st(0.92, 10), open: true });
  // кот был здесь: следы от проталины — на запад, к горячим трубам
  const lie = (x, z) => { const a = Math.atan2(z - LID.z, x), r = Math.hypot(x, z - LID.z), k = cl((r - R(a)) / Math.max(1.2, out(a) - R(a)), 0, 1); return 0.1 + (k < 0.16 ? mix(0.75, 1.15, k / 0.16) : k < 0.5 ? mix(1.15, 1, (k - 0.16) / 0.34) : k < 0.84 ? mix(1, 0.6, (k - 0.5) / 0.34) : 0.6) + 0.25 * Math.sin(a * 7) + 0.15 * Math.sin(a * 13 + 2); };
  const dir = 0.24, ca = Math.cos(dir), sa = Math.sin(dir), paw = { ...NIGHT, id: m.id() }; for (let i = 0; i < 5; i++) { const s = 0.6 + i * 2.7, e = i & 1 ? 0.42 : -0.42, x = 11.3 + ca * s - sa * e, z = 13.4 + sa * s + ca * e, y = lie(x, z), dot = (f, g, r) => { const X = x + ca * f - sa * g, Z = z + sa * f + ca * g; m.poly([[-r, 0], [0, r], [r, 0], [0, -r]].map(([a, b]) => [X + a, y, Z + b]), paw); }; dot(0, 0, 0.36); for (const g of [-0.42, 0, 0.42]) dot(0.62 - Math.abs(g) * 0.35, g, 0.17); }
  // верхние скобы белые от инея, нижние голые: тепла хватает до пояса
  for (const [y, w, t] of [[19, 2.3, 0.62], [14, 2.1, 0.42], [9, 1.2, 0.2]]) m.box(-1.7 - w, y + 0.28, 1.5, -1.7 + w, y + 0.3 + t, 2.3, { ...BONE, id: m.id(), skip: 'd' });
  // откуда лоток: от тех же кабелей, что идут к холоду, — поверху, под сводом, через жилу
  tray(m, [[2.7, h.top - 0.9, 37], [2.7, h.top - 0.9, 0.4]], { up: [0, -1, 0], led: false });
}
