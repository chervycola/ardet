// ═══════════════════════════════════════
// МЕСТА ГОРОДКА В ОБЪЁМЕ · трасса на востоке, часть первая — этап 1в плана (weave/MODEL_PLAN_2026-12-11.md):
// автобус, выход в Пустошь, упавший билборд, столб ЛЭП, табличка условий дороги. Строки — как в TOWN_BUILDS и FAR_BUILDS.
// Формы собраны по рисункам игры (sprites/locations/canon.js: busBody, exitBody, billboardBody, powerBody;
// sprites/papers.js: лист на столбе), в их мерах: единица — точка рисунка; оси — как в town.js (x вправо, y вверх,
// z к смотрящему; начало — середина низа места). Краски — канона: тёплого нет; киноварь — один ранец в автобусе
// (он красный и в рисунке).
// ═══════════════════════════════════════
import { paced } from './roadkit.js';
import { kiteAt, flyKite, liveKite, buildPeg, nearPeg, PEG } from './q_kite.js';                          // ЛЭП: змей, нитка, бланки
import { buildShelter, liveShelter } from './q_billboard.js';
import { AIR } from './skyair.js';
import { TOWN_INK } from './townink.js';
import { C } from './mesh.js';
import { T, hh, BONE, BONE_D, NIGHT, WOOD, IRON } from './models.js';
import { PAINT, write, paper, skin, rnd } from './ink.js';
import { setType, stack } from './type.js';
import { STONE, SHADE } from './town.js';
import { face } from './townfar.js';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, FLAT = () => 0;                     // FLAT — земля, когда её не дали (проверки): ровная
// грань-земля (растром, как земля пробы) и сплошная кость (буквы, стрелка, мел: читаются при любом свете); киноварь
const G = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more }), LINE = { tone: 1, code: C.BONE, emis: 0 }, RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
// лист с проёмами в плоскости z: dir > 0 — лицом по +z, иначе по −z; holes — [x0, x1, y0, y1]. Проёмы сквозные:
// рисовальщик красит грань с обеих сторон, изнанке сам переворачивает свет
function panel(m, x0, x1, y0, y1, z, holes, ink, dir = 1) {
  const cut = (a, b, k0, k1) => [...new Set([a, b, ...holes.flatMap(h => [h[k0], h[k1]])])].filter(v => v >= a && v <= b).sort((p, q) => p - q);
  const xs = cut(x0, x1, 0, 1), ys = cut(y0, y1, 2, 3), id = ink.id ?? m.id();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) continue;
    const a = [xs[i], ys[j], z], b = [xs[i + 1], ys[j], z], c = [xs[i + 1], ys[j + 1], z], d = [xs[i], ys[j + 1], z];
    dir > 0 ? m.quad(a, b, c, d, { ...ink, id }) : m.quad(b, a, d, c, { ...ink, id });
  }
}
// рама проёма: четыре бруска вокруг него, выступают на t наружу (dir) и на t внутрь
const frame = (m, [x0, x1, y0, y1], z, w, t, ink) => { m.box(x0 - w, y0 - w, z - t, x1 + w, y0, z + t, ink); m.box(x0 - w, y1, z - t, x1 + w, y1 + w, z + t, ink); m.box(x0 - w, y0, z - t, x0, y1, z + t, ink); m.box(x1, y0, z - t, x1 + w, y1, z + t, ink); };
// колесо: ось вдоль z; out — с какой стороны колпак (+1 — к смотрящему)
function wheel(m, cx, cy, z0, z1, r, out) {
  m.push().move(cx, cy, z0).rotX(Math.PI / 2); m.lathe([[r, 0], [r, z1 - z0]], 12, { smooth: true, cap: 'ud', ...T(0.07) }); m.pop();
  const zf = out > 0 ? z1 + 0.04 : z0 - 0.04, ring = (rr, n = 10) => Array.from({ length: n }, (_, k) => [cx + Math.cos(k / n * TAU) * rr, cy + Math.sin(k / n * TAU) * rr, zf]), at = [cx, cy, zf + out * 30];
  face(m, ring(r * 0.52), T(0.36, { id: m.id() }), at); face(m, ring(r * 0.2, 6).map(p => [p[0], p[1], zf + out * 0.03]), T(0.6, { id: m.id() }), at);   // колпак
}

// ── ШКОЛЬНЫЙ АВТОБУС ── «Жёлтая краска облезла. На борту, трафаретом: „ШКОЛА №1“. Внутри — ряды школьных ранцев
// на сиденьях. На спинке переднего сиденья висит детский противогаз ГП-5… На внутренней стороне двери — ламинированная
// инструкция по ГО, прошита пулей». Автобус с капотом, носом на запад (как в рисунке): крыша светлая рёбрами, борт —
// выцветшая краска поверх ржи, чёрные отбойные полосы, меж ними трафарет штрихами; окна в чёрных рамах — сквозные:
// за ними спинки и ранцы; два стекла выбиты. Дверь-гармошка, в стекле — инструкция с пробоиной; рупор на крыше.
// Колёса спущены — осел. Меры — с рисунка (busBody): борт от 7 до 32, крыша до 35, окна от 22 до 29
const BUS = { X0: -24, X1: 33, D: 19, BOT: 7, TOP: 32, ROOF: 35, FLOOR: 9, HOOD: -34, HTOP: 23, WIN: [22, 29], WHEELS: [-27, 22] };
const pos = v => Math.max(0, v);
// рупор на крыше: раз в одиннадцать секунд — «учебная тревога»: без малого секунду дрожит (игра: draw_bus)
export const busAlarm = tk => { const t = pos(tk); return t % 660 < 50 ? (Math.floor(t / 4) & 1 ? 1 : -1) : 0; };
function busHorn(m, j) { m.push().move(20.4 + j * 0.25, BUS.ROOF + 3.4 + j * 0.15, -9.6).rotZ(-Math.PI / 2); m.lathe([[0.8, 0], [1.1, 2.4], [2.7, 4.4]], 9, { smooth: true, ...T(0.5) }); m.poly(m.ring(9, 4.3, 2.3).reverse(), SHADE); m.pop(); }
export function liveBus(m, tk) { busHorn(m, busAlarm(tk)); }
export function buildBus(m, g = FLAT, opt = {}) {
  const { X0, X1, D, BOT, TOP, ROOF, FLOOR, HOOD, HTOP, WIN } = BUS, paint = T(0.64), rusty = T(0.3), dark = T(0.07);
  const wins = k => [-9 + 7 * k, -4 + 7 * k, WIN[0], WIN[1]], door = [-16, -10, BOT, 31], drv = [-22.5, -18.5, WIN[0], WIN[1]], archR = [16, 28, BOT, 13.2], archF = [X0, -21, BOT, 13.2], rearW = [28, 30.5, WIN[0], WIN[1]];
  const near = [door, drv, archR, archF, rearW, ...[0, 1, 2, 3, 4].map(wins)], far = [archR, archF, ...[-2, -1, 0, 1, 2, 3, 4].map(wins)];
  // борта: низ ржавее (полоса у порога), выше — краска; проёмы сквозные
  for (const [z, holes, dir] of [[0, near, 1], [-D, far, -1]]) {
    panel(m, X0, X1, BOT, 10, z, holes, rusty, dir); panel(m, X0, X1, 10, TOP, z, holes, paint, dir);
    panel(m, X0, X1, FLOOR, TOP, z - dir * 0.2, holes, T(0.1), -dir);                             // подкладка салона: изнутри борт тёмный — спинки и ранцы читаются в окнах
    const o = dir * 0.02, zr = z + dir * 0.3, free = (x, y) => !holes.some(h => x > h[0] - 1.6 && x < h[1] + 0.6 && y > h[2] - 1 && y < h[3] + 0.6);
    // ржа поверх краски: к низу, у арок; потёки из-под окон
    { const id = m.id(); for (let k = 0; k < 64; k++) { const x = X0 + 1 + hh(k, 3, 581) * (X1 - X0 - 3), y = 10 + Math.pow(hh(k, 4, 583), 2.2) * 10, w = 1 + hh(k, 5, 585) * 2.4; if (free(x, y) && free(x + w, y + 1)) m.box(x, y, z + (dir > 0 ? 0 : -0.03) + o, x + w, y + 0.6 + hh(k, 6, 587) * 1.2, z + (dir > 0 ? 0.03 : 0) + o, T(k % 3 ? 0.3 : 0.4, { id })); }
      for (let k = 0; k < 10; k++) { const x = X0 + 2 + hh(k, 3, 585) * 52, L = 1 + (k % 3); if (free(x, 20.5) && free(x, 20.5 - L)) m.box(x, 20.6 - L, z + o - 0.02, x + 0.35, 20.6, z + o + 0.02, T(0.28, { id })); } }
    // отбойные полосы — чёрные, вдоль всего борта (где нет двери и арок)
    { const id = m.id(), segs = y => { const cuts = holes.filter(h => h[2] < y + 1.6 && h[3] > y).sort((a, b) => a[0] - b[0]); let x = X0; const out = []; for (const h of cuts) { if (h[0] > x) out.push([x, h[0]]); x = Math.max(x, h[1]); } if (x < X1) out.push([x, X1]); return out; };
      for (const y of [18.4, 12.4, 8.2]) for (const [a, b] of segs(y)) m.box(a, y, Math.min(z, zr), b, y + 1.6, Math.max(z, zr), { ...dark, id }); }
    for (const h of holes.filter(q => q[2] === WIN[0])) frame(m, h, z, 0.9, 0.35, T(0.05));          // чёрные рамы окон
  }
  // трафарет «ШКОЛА №1» — штрихами меж полос, на ближнем борту
  { const id = m.id(); setType(m, (u, v, n) => [u, v, n], 'ШКОЛА №1', { ...PAINT.black, id }, { face: 'poster', h: 2.7, x: 3, y: 14.9, align: 'c', track: 0.18, sx: 1.2, n: 0.06, bridge: { ...T(0.64), id } }); }
  // целые окна: створка сдвинута (перемычка, стойка), блик; у выбитых — осколки по углам
  for (let k = 0; k < 5; k++) { const [x0, x1, y0, y1] = wins(k), broken = k === 1 || k === 3, id = m.id();
    if (!broken) { m.box(x0, y1 - 1.1, -0.25, x1, y1 - 0.5, 0.25, T(0.16, { id })); m.box(x0 + 2.2, y0, -0.2, x0 + 2.8, y1 - 1.1, 0.2, T(0.12, { id })); m.box(x1 - 1, y1 - 2.4, 0.2, x1 - 0.3, y1 - 1.6, 0.26, { ...LINE, id: m.id() }); }
    else { face(m, [[x0, y1, 0.1], [x0 + 1.6, y1, 0.1], [x0, y1 - 2.2, 0.1]], T(0.6, { id }), [x0, y1, 30]); face(m, [[x1, y0, 0.1], [x1 - 1.4, y0, 0.1], [x1, y0 + 1.5, 0.1]], T(0.6, { id }), [x1, y0, 30]); } }
  // арки: за проёмом — ниша ночью; закругление углов краской; колёса спущены — осели в землю
  for (const [x0, x1, inset, cl, cr] of [[16, 28, 0, 1, 1], [X0, -21, 0, 0, 1], [HOOD + 1, X0, 2, 1, 0]]) for (const s of [1, -1]) {
    const zo = s > 0 ? -inset : -D + inset, zi = s > 0 ? -7.6 : -D + 7.6;
    m.box(x0, 5.5, Math.min(zo, zi), x1, 13.6, Math.max(zo, zi), { ...SHADE, skip: s > 0 ? 'f' : 'b' });
    for (const [cx, sx, on] of [[x0, 1, cl], [x1, -1, cr]]) if (on) face(m, [[cx, 13.2, zo + s * 0.02], [cx + sx * 2.6, 13.2, zo + s * 0.02], [cx, 10.4, zo + s * 0.02]], paint, [cx, 12, zo + s * 30]);
  }
  for (const cx of BUS.WHEELS) { const f = cx < 0 ? 2 : 0; wheel(m, cx, 4.3, -4.5 - f, -0.3 - f, 4.7, 1); wheel(m, cx, 4.3, -D + 0.3 + f, -D + 4.5 + f, 4.7, -1); }
  // пол, днище, перёд и зад кузова
  m.box(X0, 5.6, -D + 0.4, X1, FLOOR, -0.4, T(0.1)); m.quad([X0, TOP - 0.06, -D + 0.3], [X1, TOP - 0.06, -D + 0.3], [X1, TOP - 0.06, -0.3], [X0, TOP - 0.06, -0.3], T(0.1));   // пол с днищем; потолок
  m.push().move(X0, 0, 0).rotY(-Math.PI / 2); panel(m, -D, 0, BOT, TOP, 0, [[-17, -2, HTOP + 0.8, 30]], paint); frame(m, [-17, -2, HTOP + 0.8, 30], 0, 0.8, 0.3, T(0.05)); m.box(-9.8, HTOP + 0.8, -0.2, -9.2, 30, 0.2, T(0.08)); m.pop();   // лобовое: два стекла, стойка
  m.push().move(X1, 0, 0).rotY(Math.PI / 2); panel(m, 0, D, BOT, TOP, 0, [[7, 12, WIN[0], WIN[1]]], paint); frame(m, [7, 12, WIN[0], WIN[1]], 0, 0.8, 0.3, T(0.05));
  { const id = m.id(); for (const x of [5.4, 13.6]) m.box(x - 0.2, 9.5, 0, x + 0.2, 31, 0.06, T(0.12, { id })); m.box(5.4, 30.8, 0, 13.6, 31.2, 0.06, T(0.12, { id })); m.box(12.4, 17, 0.06, 13, 19.4, 0.4, T(0.5)); m.box(-0.6, 6.2, 0.1, D + 0.6, 8.6, 1.2, T(0.08)); } m.pop();   // аварийная дверь, ручка, бампер
  // задняя панель на борту (как в рисунке: тёмная, с окошком)
  { const id = m.id(); for (const [a, b] of [[27, 28], [30.5, 31.4]]) m.box(a, 10, 0, b, 30.6, 0.06, T(0.14, { id })); m.box(28, 29, 0, 30.5, 30.6, 0.06, T(0.14, { id })); m.box(28, 10, 0, 30.5, 22, 0.06, T(0.14, { id })); frame(m, rearW, 0, 0.5, 0.25, T(0.05)); m.box(31.6, 16.4, 0.06, 32.2, 19.2, 0.4, T(0.5)); }
  // крыша: светлая сталь, рёбра, люк; потолок
  m.box(X0 + 0.6, TOP, -D + 0.5, X1 - 0.6, ROOF, -0.5, T(0.76)); { const id = m.id(); for (let x = X0 + 1; x <= X1 - 1.5; x += 7) m.box(x, ROOF, -D + 0.5, x + 0.7, ROOF + 0.35, -0.5, T(0.6, { id })); }
  m.box(1, ROOF, -13.5, 9, ROOF + 0.9, -5.5, T(0.7)); m.box(1.6, ROOF + 0.9, -6.2, 8.4, ROOF + 0.96, -5.9, { ...NIGHT, id: m.id() });
  // рупор на крыше: кронштейн, раструб — к корме
  m.box(19.6, ROOF, -10, 20.4, ROOF + 3.2, -9.2, T(0.14)); if (!opt.live) busHorn(m, 0);
  // капот: ниже кабины, уже кузова; шов, решётка, фары мёртвые, бампер на носу; зеркало на кронштейне
  { const z0 = -D + 2, z1 = -2, hh2 = [[HOOD + 1, -21, BOT, 13.2]], plate = m.id();
    panel(m, HOOD, X0, BOT, HTOP, z1, hh2, paint, 1); panel(m, HOOD, X0, BOT, HTOP, z0, hh2, paint, -1);
    m.quad([HOOD, HTOP, z1], [X0, HTOP, z1], [X0, HTOP, z0], [HOOD, HTOP, z0], T(0.7)); m.quad([HOOD, BOT, z0], [HOOD, BOT, z1], [HOOD, HTOP, z1], [HOOD, HTOP, z0], T(0.5));
    for (const z of [z1, z0]) m.box(HOOD, HTOP - 1.3, z - 0.05, X0, HTOP - 1, z + 0.05, T(0.16, { id: m.id() }));               // шов капота
    { const id = m.id(); for (let z = z0 + 3.4; z < z1 - 3; z += 1.2) m.box(HOOD - 0.12, 14, z, HOOD, 20, z + 0.6, T(0.1, { id })); }                                 // решётка
    for (const z of [z0 + 0.8, z1 - 2.6]) { m.box(HOOD - 0.3, 17, z, HOOD, 19.2, z + 1.8, T(0.34, { id: m.id() })); m.box(HOOD - 0.36, 18.4, z + 0.2, HOOD - 0.3, 19, z + 0.8, { ...BONE_D, id: m.id() }); }   // фары
    m.box(HOOD - 1.4, 5.6, z0 - 1.2, HOOD + 0.4, 8.8, z1 + 1.2, T(0.07)); m.box(HOOD - 1.4, 8.8, z0 - 1.2, HOOD + 0.4, 9, z1 + 1.2, T(0.3));
    for (let k = 0; k < 16; k++) { const x = HOOD + 0.5 + hh(k, 1, 591) * 9, y = BOT + hh(k, 2, 591) * hh(k, 2, 591) * 9; if (x > HOOD + 1 && x < -21 && y < 13.6) continue; m.box(x, y, z1, x + 1.2, y + 0.7, z1 + 0.04, T(0.3, { id: plate })); }   // ржа снизу
    m.tube([[X0 + 0.2, 25.2, 0.2], [X0 - 2.6, 25.2, 1.4]], 0.18, 3, T(0.16)); m.box(X0 - 3.3, 23, 0.9, X0 - 2.7, 27, 2.6, T(0.56)); }
  // дверь-гармошка: стойки, две створки — низ ржавый, верх стеклом (сквозной); на внутренней стороне — инструкция, прошита пулей
  { const [x0, x1] = door, id = m.id(), z = -0.5; for (const x of [x0 - 0.7, x1, (x0 + x1) / 2 - 0.3]) m.box(x, 4.4, -0.7, x + (x === (x0 + x1) / 2 - 0.3 ? 0.6 : 0.7), 31.6, 0.3, T(0.05, { id }));
    for (const a of [x0, (x0 + x1) / 2 + 0.3]) { const b = a + 2.7; m.box(a, 4.4, z - 0.15, b, 12, z + 0.15, rusty); for (const y of [12, 21.4, 30.4]) m.box(a, y, z - 0.15, b, y + 0.6, z + 0.15, T(0.1, { id })); m.box(a + 1.2, 12, z - 0.1, a + 1.5, 31, z + 0.1, T(0.1, { id })); }
    m.box(x0, 30.9, -0.6, x1, 31.6, 0.3, T(0.05, { id })); m.box(x0 - 0.7, 4.4, -3.2, x1 + 0.7, 5, 0, T(0.14));                                   // ступень
    m.box(-12.6, 22, z - 0.32, -10.4, 26.2, z - 0.26, { ...LINE, id: m.id() }); m.box(-11.9, 23.8, z - 0.34, -11.3, 24.4, z - 0.2, { ...SHADE, id: m.id() }); }
  // салон: скамьи двумя рядами, на них ранцы — разные; третий — красный (как в рисунке)
  { const bags = [0.2, 0.24, null, 0.36, 0.28];
    for (let k = -2; k < 5; k++) for (const s of [1, -1]) { if (s > 0 && k < 0) continue; const x0 = -9 + 7 * k, za = s > 0 ? -6.6 : -D + 0.7, zb = s > 0 ? -0.7 : -D + 6.6;
      m.box(x0, FLOOR, za, x0 + 5, 24.2, zb, T(0.2)); m.box(x0, 24.2, za, x0 + 5, 24.6, zb, T(0.27));
      const tone = bags[((k % 5) + 5) % 5], zc = s > 0 ? -2.6 : -D + 2.6, o = tone === null && s > 0 ? { ...RED_S, id: m.id() } : T(tone ?? 0.22, { id: m.id() });
      m.box(x0 + 1, 24.6, zc - 1.1, x0 + 4, 27.6, zc + 1.1, o); m.box(x0 + 2, 27.6, zc - 0.3, x0 + 3, 28.1, zc + 0.3, T(0.1));                      // ранец, ручка
      if (k === 4 && s > 0) m.box(x0 + 1.2, 25.6, zc + 1.1, x0 + 2, 26.3, zc + 1.16, { ...LINE, id: m.id() }); }                                // светоотражатель
    // сиденье водителя: спинка выше; на ней — противогаз: два стекла, коробка
    m.box(-22.6, FLOOR, -6.6, -18.4, 27.8, -0.7, T(0.2)); { const id = m.id(), z = -0.68; m.box(-22, 24.2, z, -19, 27.2, z + 0.25, T(0.5, { id })); for (const x of [-21.8, -19.9]) m.box(x, 25.2, z + 0.25, x + 0.75, 26.1, z + 0.3, { ...LINE, id: m.id() }); m.box(-21, 22, z, -20, 24.2, z + 0.5, T(0.3)); m.box(-20.7, 27.2, z, -20.3, 28.2, z + 0.08, T(0.1)); }
    m.tube([[X0 + 0.8, FLOOR, -3.6], [X0 + 2.2, 20.4, -3.6]], 0.3, 4, T(0.12)); m.push().move(X0 + 2.4, 21, -3.6).rotZ(1.1); m.lathe([[1.9, -0.25], [1.9, 0.25]], 10, { smooth: true, cap: 'ud', ...T(0.1) }); m.pop(); }   // руль — перед сиденьем водителя
  // бурьян у колёс и вдоль борта
  for (let k = 0; k < 20; k++) { const x = HOOD + hh(k, 13, 593) * 66, z = hh(k, 14, 593) < 0.5 ? 0.6 + hh(k, 15, 3) * 1.6 : -D - 0.6 - hh(k, 15, 3) * 1.6, y = g(x, z); m.box(x, y - 0.6, z, x + 0.26, y + 1.2 + hh(k, 13, 595) * 2.2, z + 0.22, T(hh(k, 13, 597) < 0.5 ? 0.24 : 0.18)); }
  return m;
}

// ── ВЫХОД В ПУСТОШЬ ── «Дорога уходит за край карты. На последнем указателе, почти стёрто, нацарапано…» Большой
// указатель на двух стойках: щит выцвел, кайма костью, стрелка — наружу (на восток), строки стёрты — пятна по месту
// букв, угол загнут. Правее — последний столб линии связи: траверса, изоляторы, провода срезаны и висят; на столбе
// жестяная табличка на двух гвоздях, ржавая: «@» и строка — почти стёрто. Меры — с рисунка (exitBody)
// срезанные провода висят от изоляторов и чуть ходят на ветру: фаза копится быстрее в ветер (игра: draw_exit)
const EX_PX = 19.5, EX_WIRES = [[-6.5, 9, -1], [0.5, 13, 1], [6.5, 7, 1]];    // [от столба, длина, в какую сторону отвис]
function exWires(m, sway) {                                                // sway(x) — насколько конец провода ушёл по ветру
  for (const [dx, L, sd] of EX_WIRES) { const x = EX_PX + dx, sw = sway(x), pts = []; for (let k = 0; k <= 5; k++) { const u = k / 5; pts.push([x + sd * u * 2 + u * u * sw, 35.6 - u * L, 0.9 + u * 0.4]); } m.tube(pts, 0.14, 3, T(0.1)); }
}
export const exitPhase = (ph, wind, dt) => ph + dt * (0.002 + wind * 0.006);
export const exitSway = (ph, wind, x) => Math.sin(ph + x) * (0.5 + wind * 1.5);
export function liveExit(m, tk, E, g, mem) {
  const w = E.wind || 0, dt = mem.tk === undefined ? 0 : Math.max(0, Math.min(240, tk - mem.tk)); mem.tk = tk; mem.ph = exitPhase(mem.ph || 0, w, dt);
  exWires(m, x => exitSway(mem.ph, w, x));
}
export function buildExit(m, g = FLAT, opt = {}) {
  const steel = T(0.42), BX0 = -28, BX1 = 6, BY0 = 24, BY1 = 37, zf = 0.5;
  for (const x of [-22, 0]) { const y = g(x, 0); m.box(x - 1, y - 3, -1.6, x + 1, 36, -0.5, steel); { const id = m.id(); for (let k = 0; k < 4; k++) m.box(x - 1.02 + (k & 1) * 1.04, y + 3 + k * 5, -1.62, x - 0.02 + (k & 1) * 1.04, y + 5 + k * 5, -0.48, T(0.26, { id })); } }   // стойки, ржа с креплений
  // щит: тёмный (выцветшая зелень трасс), кайма костью; угол справа сверху загнут — изнанкой
  { const id = m.id(), bd = T(0.2, { id }); face(m, [[BX0, BY0, zf], [BX1, BY0, zf], [BX1, BY1 - 3, zf], [BX1 - 3, BY1, zf], [BX0, BY1, zf]], bd, [0, 30, 40]);
    m.box(BX0, BY0, -0.5, BX1, BY1 - 3, zf, { ...T(0.16), skip: 'f' }); m.box(BX0, BY1 - 3, -0.5, BX1 - 3, BY1, zf, { ...T(0.16), skip: 'f' });
    for (const y of [27, 33]) m.box(BX0 + 1, y, -0.9, BX1 - 1, y + 1, -0.5, T(0.3));                                              // рёбра жёсткости сзади
    const ln = { ...LINE, id }; for (const [a, b, c, d] of [[BX0, BY0, BX1, BY0 + 0.7], [BX0, BY1 - 0.7, BX1 - 3, BY1], [BX0, BY0, BX0 + 0.7, BY1], [BX1 - 0.7, BY0, BX1, BY1 - 3]]) m.box(a, b, zf, c, d, zf + 0.05, ln);
    face(m, [[BX1 - 3, BY1, zf], [BX1, BY1 - 3, zf], [BX1 - 2.2, BY1 - 2.2, zf + 1.3]], T(0.07, { id: m.id() }), [BX1, BY1, 40]);        // отогнутый угол
    // стрелка — наружу: древко и наконечник
    m.box(-13, 29, zf, -4, 31, zf + 0.06, ln); face(m, [[-4, 26, zf + 0.06], [0.4, 30, zf + 0.06], [-4, 34, zf + 0.06]], ln, [0, 30, 40]);
  }
  // последний столб: брус, траверса, изоляторы, подкос, скобы
  const PX = EX_PX, py = g(PX, 0);
  m.box(PX - 1.5, py - 3, -1.5, PX + 1.5, 38, 1.5, T(0.22)); m.box(PX - 1.5, 38, -1.5, PX + 1.5, 38.1, 1.5, T(0.12));
  m.box(PX - 8.5, 32, -1, PX + 8.5, 34, 1, T(0.24)); for (const s of [-1, 1]) m.box(PX + s * 8.5 - 0.5, 31, -1, PX + s * 8.5 + 0.5, 32, 1, T(0.12));
  for (const x of [PX - 6.5, PX + 0.5, PX + 6.5]) { m.box(x - 0.4, 34, -0.4, x + 0.4, 34.6, 0.4, T(0.2)); m.push().move(x, 34.6, 0).lathe([[1, 0], [1.1, 0.8], [0.6, 1.5], [0.6, 1.9]], 7, { smooth: true, cap: 'u', ...BONE_D }); m.pop(); }
  m.tube([[PX - 5, 32, 0], [PX - 1.5, 28, 0]], 0.5, 4, T(0.26));
  { const id = m.id(); for (let y = 6; y < 30; y += 5) m.box(PX - 2.4, py + y, -0.3, PX - 1.5, py + y + 0.5, 0.3, T(0.56, { id })); }
  // срезанные провода висят от изоляторов (в живой части — ходят на ветру)
  if (!opt.live) exWires(m, () => 0.6);
  // жестяная табличка: ржавая, на двух гвоздях; «@» и строка — нацарапано, почти стёрто
  { const id = m.id(), z = 1.5, x0 = PX - 4, y0 = 13; m.box(x0, y0, z, x0 + 8, y0 + 5, z + 0.2, T(0.25, { id })); const f = z + 0.2;
    for (let k = 0; k < 9; k++) m.box(x0 + hh(k, 9, 549) * 7.2, y0 + hh(k, 10, 551) * 4.3, f, x0 + hh(k, 9, 549) * 7.2 + 0.8, y0 + hh(k, 10, 551) * 4.3 + 0.7, f + 0.03, T(k & 1 ? 0.12 : 0.18, { id }));
    for (const x of [x0 + 1, x0 + 6.4]) m.box(x, y0 + 3.6, f, x + 0.6, y0 + 4.2, f + 0.12, T(0.6));
    m.box(x0 + 2, y0 - 2, z, x0 + 2.5, y0, z + 0.04, T(0.26)); m.box(x0 + 5, y0 - 1, z, x0 + 5.5, y0, z + 0.04, T(0.26)); }
  TOWN_INK.exit(m, { PX, zf });
  // подножие: щебень обочины, бурьян у стоек
  for (let k = 0; k < 14; k++) { const x = -29 + hh(k, 12, 553) * 56, z = -3 + hh(k, 13, 553) * 6; m.box(x, g(x, z) - 0.2, z, x + 1 + hh(k, 1, 3), g(x, z) + 0.5, z + 1, STONE(k % 3 ? -0.14 : 0.02)); }
  for (const [wx, n] of [[-25, 3], [-20, 2], [1, 3], [16, 3], [22, 2]]) for (let k = 0; k < n; k++) { const x = wx + k * 1.1, y = g(x, 1.2); m.box(x, y - 0.5, 1 + (k & 1) * 0.6, x + 0.24, y + 1.2 + (k & 1) * 1.6, 1.22 + (k & 1) * 0.6, T(k & 1 ? 0.18 : 0.24)); }
  return m;
}

// ── УПАВШИЙ БИЛБОРД ── «Just Do It — уцелело на жести. Галочка стоит, но продукта уже нет. Поверх — двадцать
// распечаток обезьян, приколочены гвоздями… Ниже прибит график: линия поднимается, потом обрывается вниз. Поверх —
// портрет маркером… Вместо глаз — два ноля. Чек с аукциона… На отдельном клочке: „WAGMI“ — зачёркнуто». Ноги
// подломились, щит откинулся назад и лёг на обрубки — лицом к небу и к идущему с юга, чуть наискось; позади двутавры
// рваными верхами, правый сложился; мосток рухнул решёткой перед щитом. В игре щит лежит под ногами — по нему
// проходят; здесь по нему тоже можно взойти (пол формы). Меры — с рисунка (billboardBody): жесть 98 на 34
const BB = { W: 98, H: 34, XL: -50.5, ZB: -8, RISE: 6.4, YAW: 0.05, TH: 1.5 };
const BB_SIN = BB.RISE / BB.H, BB_COS = Math.sqrt(1 - BB_SIN * BB_SIN);
const BB_GLYPH = {                                                                                    // латиница щита 3×5 — как в рисунке
  J: ['..#', '..#', '..#', '#.#', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'], S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'], D: ['##.', '#.#', '#.#', '#.#', '##.'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  I: ['#', '#', '#', '#', '#'], '.': ['.', '.', '.', '.', '#'],
};
const APE = ['.hhhh.', 'hhhhhh', '.heeh.', '.hmmh.', '..hh..'];                                        // обезьяна на принте: макушка, уши, глаза, морда, подбородок
// низ щита стоит на земле: выше из двух его нижних углов (другой конец висит на полточки — под ним тень)
const bbBase = g => (g.bbY ??= Math.max(g(BB.XL, BB.ZB), g(BB.XL + BB.W * Math.cos(BB.YAW), BB.ZB - BB.W * Math.sin(BB.YAW))) + 0.25);
// точка щита → точка формы: u — вдоль (0…98), v — от верха к низу (0…34), n — над жестью
const bbP = (y0, u, v, n = 0) => { const s = BB.H - v, X = u, Y = s * BB_SIN + n * BB_COS, Z = -s * BB_COS + n * BB_SIN, c = Math.cos(BB.YAW), sn = Math.sin(BB.YAW); return [BB.XL + X * c + Z * sn, y0 + BB.TH + Y, BB.ZB - X * sn + Z * c]; };
// пол под ногами: на щит всходят с ближней кромки (пологий заход), идут по жести; с верхней кромки — шаг вниз
export function billboardY(x, z, g = FLAT) {
  const c = Math.cos(BB.YAW), sn = Math.sin(BB.YAW), dx = x - BB.XL, dz = z - BB.ZB, X = dx * c - dz * sn, Z = dx * sn + dz * c, s = -Z / BB_COS;
  if (X < 0 || X > BB.W || s > BB.H || s < -3.2) return undefined;
  const top = bbBase(g) + BB.TH + Math.max(0, s) * BB_SIN;
  return s >= 0 ? top : lerp(top, g(x, z), -s / 3.2);
}
export function buildBillboard(m, g = FLAT) {
  const { W, H, TH } = BB, y0 = bbBase(g), P = (u, v, n = 0) => bbP(y0, u, v, n);
  const R = (u, v, w, h, ink, n = 0.06) => face(m, [P(u, v + h, n), P(u + w, v + h, n), P(u + w, v, n), P(u, v, n)], ink);
  const Tb = G, plate = m.id(), PL = Tb(0.13, { id: plate });                                       // щит лежит: красится растром, как земля под ним
  // жесть: краска рекламы чёрная; угол справа сверху отогнут — вырезом; торец к идущему — рама двутавром; под щитом — тень
  face(m, [P(0, H), P(W, H), P(W, 7), P(W - 7, 0), P(0, 0)], PL);
  { const at = [0, 60, 200], B = u => { const q = P(u, H, -TH); return [q[0], Math.min(q[1], g(q[0], q[2])) - 3, q[2]]; }, fid = m.id();
    face(m, [B(0), B(W), P(W, H), P(0, H)], T(0.12, { id: fid }), at); for (let u = 4; u < W; u += 9) face(m, [P(u, H, -TH + 0.2), P(u + 1, H, -TH + 0.2), P(u + 1, H, -0.2), P(u, H, -0.2)].map(q => [q[0], q[1], q[2] + 0.04]), T(0.32, { id: fid }), at); }
  { const edge = [[0, H], [0, 0], [W - 7, 0], [W, 7], [W, H]], cc = P(W / 2, H / 2, -TH / 2), bid = m.id();                                   // кромки, изнанка — цинк; под верхней кромкой — балка рамы
    for (let k = 0; k < 4; k++) { const a = edge[k], b = edge[k + 1], q = [P(a[0], a[1]), P(b[0], b[1]), P(b[0], b[1], -TH), P(a[0], a[1], -TH)], c = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, (q[0][2] + q[1][2]) / 2]; face(m, q, T(0.3, { id: bid }), [2 * c[0] - cc[0], 2 * c[1] - cc[1], 2 * c[2] - cc[2]]); }
    face(m, edge.map(([u, v]) => P(u, v, -TH)), T(0.24, { id: bid }), [cc[0], cc[1] - 100, cc[2] - 60]);
    for (const v of [0.4, 16, 31]) face(m, [P(0, v, -TH - 1.4), P(W - (v < 7 ? 7 : 0), v, -TH - 1.4), P(W - (v < 7 ? 7 : 0), v, -TH), P(0, v, -TH)], T(0.34, { id: m.id() }), [cc[0], cc[1], cc[2] - 300]); }
  // облезла пятнами к кромкам: под краской цинк и ржа; швы листов, заклёпки; ржа потёками от верха
  { const nz = (u, v) => { const gu = u / 6, gv = v / 4, iu = Math.floor(gu), iv = Math.floor(gv), fu = gu - iu, fv = gv - iv, a = hh(iu, iv, 341), b = hh(iu + 1, iv, 341), c = hh(iu, iv + 1, 341), d = hh(iu + 1, iv + 1, 341); return (a + (b - a) * fu) * (1 - fv) + (c + (d - c) * fu) * fv; };
    const kind = (u, v) => { if (v < 7 && u > W - 8 + v) return 0; const e = Math.min(u, W - 1 - u, v * 1.6, (H - 1 - v) * 1.2), n = nz(u, v) + (e < 5 ? (5 - e) * 0.05 : 0) + (hh(u, v, 343) - 0.5) * 0.08; return n > 0.86 ? 1 : n > 0.72 ? 2 : n > 0.68 ? 1 : 0; };
    for (let v = 0; v < H; v += 2) for (let u = 0; u < W; ) { const k = kind(u, v); let w = 2; if (!k) { u += 2; continue; } while (u + w < W && kind(u + w, v) === k) w += 2; R(u, v, w, 2, Tb(k === 1 ? 0.22 : u < W * 0.4 ? 0.36 : 0.3, { id: plate }), 0.02); u += w; } }
  { const id = m.id(); for (let u = 16; u < W - 4; u += 16) { R(u, 0, 0.5, H, Tb(0.07, { id }), 0.03); R(u + 0.5, 0, 0.4, H, Tb(0.3, { id }), 0.03); } R(0, H - 0.8, W, 0.8, Tb(0.07, { id }), 0.03);
    for (let k = 0; k < 16; k++) { const u = 2 + Math.round(hh(k, 1, 313) * 93), L = 2 + Math.round(hh(k, 1, 315) * 9); if (u > W - 9 && L < 9) continue; R(u, 1, 0.6, L, Tb(0.27, { id: plate }), 0.03); } }
  face(m, [P(W - 7, 0), P(W, 7), P(W - 3.4, 4.4, 2.4)], Tb(0.6, { id: m.id() }));                              // отогнутый угол — изнанкой, цинком
  // «JUST DO IT.» — уцелело, облезло
  const on = (u0, v0) => (u, v, n) => P(u0 + u, v0 - v, n);                                          // лист лицом к читающему: v щита идёт вниз
  { const ink = { ...LINE, id: m.id() }; setType(m, on(3, 8.4), 'JUST DO IT.', ink, { face: 'poster', h: 6.2, sx: 1.12, skew: 0.2, n: 0.07 });
    const A = m.st8(PL), K = skin(m, on(3, 8.4)), Rr = rnd(331); for (let k = 0; k < 46; k++) { const x = 37 * Rr(), y = 6.2 * Rr(), r = 0.15 + 0.7 * Rr() * Rr(); K.fan(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * r * (0.6 + 0.8 * Rr()), y + Math.sin(i * 1.047) * r * (0.5 + 0.6 * Rr())]), 0.1, A); } }     // краска облезла до жести
  // продукта нет: от его щита — пустая рамка на болтах, клей полосами
  { const id = m.id(); R(42, 1, 23, 7, Tb(0.22, { id })); R(42, 1, 23, 0.6, Tb(0.36, { id }), 0.08); R(42, 1, 0.6, 7, Tb(0.36, { id }), 0.08); R(42, 7.4, 23, 0.6, Tb(0.08, { id }), 0.08);
    for (const [u, v] of [[43, 2], [63, 2], [43, 6], [63, 6]]) R(u, v, 0.8, 0.8, { ...SHADE, id }, 0.1); for (let k = 0; k < 5; k++) R(46 + Math.round(hh(k, 14, 349) * 15), 3 + Math.round(hh(k, 15, 351) * 3), 2, 0.7, Tb(0.34, { id }), 0.09); }
  { const id = m.id(), S = paper(m, on(45.4, 6.6), { w: 16, h: 4.2, seed: 97, torn: 0.1, rot: 0.03, n: 0.1, o: { ...PAINT.old, id } }), o = { ...PAINT.black, id }; setType(m, S, 'носитель.', o, { face: 'type', h: 1, x: 0.8, y: 2.4, n: 0.02 }); setType(m, S, 'содержание утрачено', o, { face: 'type', h: 1, x: 0.8, y: 0.8, fit: 14, n: 0.02 }); }   // в пустой рамке — бирка
  // галочка стоит — большая, простая: короткий штрих вниз, длинный вверх
  { const ink = { ...LINE, id: m.id() }; for (let k = 0; k < 6; k++) R(70 + k, 8 + k, 2, 3, ink, 0.07);
    for (let k = 0; k <= 16; k++) { const th = 3 - Math.round(k / 11); R(76 + k, 13 - Math.round(k * 0.55) - th + 1, 1, th + (k < 3 ? 1 : 0), ink, 0.07); } }
  // двадцать обезьян на гвоздях
  { const BG = [0.78, 0.68, 0.95, 0.6, 0.68, 0.78, 0.95], FUR = [0.2, 0.12, 0.22, 0.16, 0.2];
    for (let k = 0; k < 20; k++) { const c = k % 10, row = k / 10 | 0, pu = 4 + c * 7, pv = 9 + row * 7 + (hh(k, 4, 321) < 0.25 ? 1 : 0), id = m.id();
      const bg = BG[Math.round(hh(k, 5, 323) * 6)], fur = hh(k, 7, 327) < 0.2 ? 0.5 : FUR[Math.round(hh(k, 6, 325) * 4)], hat = hh(k, 8, 329) < 0.3;
      R(pu, pv, 6, 6, Tb(bg, { id }), 0.1);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 6; ) { const ch = APE[j][i]; let w = 1; if (ch === '.') { i++; continue; } while (i + w < 6 && APE[j][i + w] === ch) w++;
        R(pu + i, pv + 1 + j, w, 1, ch === 'e' ? Tb(bg > 0.9 ? 0.78 : 0.95, { id }) : ch === 'm' ? Tb(bg < 0.62 ? 0.68 : 0.6, { id }) : Tb(fur, { id }), 0.13); i += w; }
      if (hat) { R(pu + 1, pv, 4, 1, Tb(0.12, { id }), 0.14); R(pu, pv + 1, 6, 1, Tb(0.12, { id }), 0.14); }
      m.push(); { const q = P(pu + 2.5, pv + 0.5, 0.1); m.move(q[0], q[1], q[2]); m.box(-0.3, 0, -0.3, 0.3, 0.5, 0.3, T(0.56)); } m.pop();   // гвоздь
      if (hh(k, 10, 337) < 0.4) R(pu + 2.3, pv + 1, 0.5, 1 + (k & 1), Tb(0.27, { id }), 0.15); } }
  // график прибит ниже: вверх — и обрыв; поверх маркером портрет, глаза — ноли, подпись
  { const id = m.id(), pp = Tb(0.78, { id }), k2 = Tb(0.16, { id }), k1 = Tb(0.1, { id }), n = 0.14; R(16, 23, 25, 10, pp, 0.1); R(16, 23, 25, 0.7, Tb(0.95, { id }), 0.12); R(17, 24, 0.6, 8, Tb(0.24, { id }), n); R(17, 31, 23, 0.6, Tb(0.24, { id }), n);
    for (let k = 0; k < 6; k++) R(18 + k, 30 - Math.round(k * 1.2), 1, 1 + (k > 2 ? 1 : 0), k2, n); R(24, 24, 0.7, 7, k2, n); R(25, 31, 15, 0.6, k2, n);
    for (let i = 0; i < 9; i++) if (hh(i, 11, 339) > 0.2) R(26 + i, 24, 0.8, 0.8, k1, n); R(26, 29, 0.8, 0.8, k1, n); R(34, 29, 0.8, 0.8, k1, n); R(27, 30, 7, 0.7, k1, n);
    for (const eu of [27, 31]) { R(eu, 26, 3, 0.7, k1, n); R(eu, 28, 3, 0.7, k1, n); R(eu, 27, 0.8, 1, k1, n); R(eu + 2.2, 27, 0.8, 1, k1, n); }                    // 0 0
    write(m, on(24.6, 32.7), 'effective altruism', k1, { pen: 'finger', h: 1.25, w: 0.13, fit: 15.6, slant: 0.12, dance: 0.4, n, seed: 91 }); }
  // чек с аукциона: сумма жирно, строки мелко, карандаш в углу
  { const id = m.id(), n = 0.14; R(43, 22, 8, 11, Tb(0.95, { id }), 0.1); R(44, 24, 6, 2, Tb(0.16, { id }), n); R(45, 24, 0.8, 0.8, Tb(0.95, { id }), 0.16); R(48, 25, 0.8, 0.8, Tb(0.95, { id }), 0.16);
    for (let v = 27; v < 30; v++) R(44, v, v & 1 ? 4 : 6, 0.5, Tb(0.3, { id }), n); write(m, on(43.6, 32.4), 'это был jpeg', Tb(0.1, { id }), { pen: 'finger', h: 0.95, w: 0.1, fit: 7, rot: 0.06, slant: 0.2, dance: 0.4, n, seed: 92 }); }
  // клочок усталым почерком: слово жирно — зачёркнуто; ниже строка карандашом, вкось
  { const id = m.id(), n = 0.14; R(76, 19, 19, 12, Tb(0.68, { id }), 0.1); R(76, 19, 19, 0.7, Tb(0.78, { id }), 0.12);
    write(m, on(78, 24), 'WAGMI', Tb(0.12, { id }), { pen: 'finger', h: 3, w: 0.15, fit: 14, slant: 0.1, dance: 0.5, n, seed: 93 }); R(77, 22.3, 16.4, 0.45, Tb(0.08, { id }), 0.17); write(m, on(78.4, 29.4), 'NGMI. всё же', Tb(0.12, { id }), { pen: 'finger', h: 1.9, w: 0.12, fit: 15, rot: 0.05, slant: 0.18, dance: 0.5, n, seed: 94 }); }
  // листок с цитатой, которой не было: набрано, ниже — пометка проверки (inscriptions.js billboard)
  { const id = m.id(), S = paper(m, on(53, 32.8), { w: 21, h: 10.4, seed: 95, torn: 0.35, rot: -0.02, n: 0.12, o: Tb(0.86, { id }) }), o = { ...PAINT.black, id }; stack(m, S, o, { x: 1, y: 9.4, w: 19, gap: 0.42 }, [['«что я думаю', 'book', 1.25, { align: 'l' }], ['о западной цивилизации?', 'book', 1.25, { align: 'l' }], ['это была бы хорошая идея»', 'book', 1.25, { align: 'l' }], ['— ганди', 'book', 1.1, { align: 'r' }]]); write(m, S, 'апокриф. след с 1960-х', { ...PAINT.red, id }, { pen: 'finger', h: 1, w: 0.12, x: 1, y: 0.8, fit: 14, slant: 0.2, dance: 0.35, n: 0.05, seed: 96 }); }
  // позади: ноги подломились — двутавры рваными верхами; левый с накладкой на болтах и обломком раскоса, правый сложился вбок
  { const zs = P(0, 0)[2] - 2.6, ibeam = (x, z, hs, ink) => { hs.forEach((h, i) => { const y = g(x + i, z); if (i === 0 || i === 4) m.box(x + i, y - 2, z - 2, x + i + 1, y + h, z + 2, ink(i)); else m.box(x + i, y - 2, z - 0.5, x + i + 1, y + h, z + 0.5, ink(i)); }); };
    const xl = -28.5, yl = g(xl, zs); ibeam(xl, zs, [9, 10, 8, 9, 7], i => T(i === 0 ? 0.5 : i === 4 ? 0.14 : 0.3)); m.box(xl - 1, yl + 3, zs - 2.3, xl + 6, yl + 5, zs + 2.3, T(0.24)); { const id = m.id(); for (const x of [xl - 0.4, xl + 4.6]) m.box(x, yl + 3.6, zs + 2.3, x + 0.8, yl + 4.4, zs + 2.5, T(0.56, { id })); }
    m.tube([[xl + 5, yl + 7, zs], [xl + 11, yl + 2, zs + 0.6]], 0.6, 4, T(0.3));
    const zr = P(W, 0)[2] - 2.6, xr = 27.5, yr = g(xr, zr); ibeam(xr, zr, [4.6, 4, 5, 4.4, 3.8], i => T(i === 0 ? 0.5 : i === 4 ? 0.14 : 0.3));
    m.push().move(xr + 2.5, yr + 4.4, zr).rotZ(0.42); m.box(0, -1, -2, 9.5, 0, 2, T(0.4)); m.box(0, 0, -0.5, 9.5, 2.4, 0.5, T(0.3)); m.box(0, 2.4, -2, 9.5, 3.4, 2, T(0.5)); m.pop(); }
  // мосток рухнул решёткой перед щитом; перила легли вперёд, плашмя; сорняк у кромки
  { const id = m.id(), y = (x, z) => g(x, z) + 0.15; for (const z of [-5.6, -2.8]) m.box(-48.5, y(-26, z), z - 0.3, -4.5, y(-26, z) + 0.6, z + 0.3, T(z < -4 ? 0.5 : 0.24, { id }));
    for (let x = -48.5; x < -4.5; x += 2) if (hh(x, 12, 345) > 0.12) m.box(x, y(x, -4) + 0.1, -5.6, x + 0.5, y(x, -4) + 0.45, -2.8, T(0.22, { id }));
    m.box(-47.5, y(-26, -1.4), -1.7, -7.5, y(-26, -1.4) + 0.5, -1.2, T(0.34, { id })); for (const x of [-46.5, -34.5, -22.5, -10.5]) m.box(x, y(x, -2), -2.8, x + 0.5, y(x, -2) + 0.5, -1.2, T(0.34, { id })); }
  for (let k = 0; k < 14; k++) { const x = -50 + hh(k, 9, 323) * 100, z = -6.5 + hh(k, 9, 325) * 3; m.box(x, g(x, z) - 0.5, z, x + 0.22, g(x, z) + 0.9 + hh(k, 9, 327) * 1.3, z + 0.2, T(k & 1 ? 0.18 : 0.24)); }
  buildShelter(m, g, P);                                                              // под поднятой кромкой живут (q_billboard.js)
  return m;
}

// ── СЛОМАННЫЙ СТОЛБ ЛЭП ── «Провода свисают со столбов. Один ещё гудит… Между двумя столбами провод провис параболой…
// Формула провеса верна до сих пор». Место стоит на поезде, столбы — за поездом, к северу: левый цел (траверса, три
// изолятора, два провода оборваны и висят), правый надломлен у земли и клонится, половина траверсы повисла. Между
// ними — провод параболой. С повисшей половины оборванный провод лёг через вагон и свернулся у ног идущего.
// Форма собрана в точках мира (строка таблицы — мера 1): провод привязан к поезду, а поезд стоит в своей мере 1,6
// (wrecks.js TRAIN_K); столбы — втрое крупнее рисунка (PL.K)
const PL = { K: 3, Z: -70, XL: -48, XR: 48, HL: 108, HR: 102, LEAN: 30, SAG: 14, TRAIN: [12, -18], TK: 1.6 };
export const PL_TIP = [PL.XL, PL.HL, PL.Z];              // верх столба, что стоит прямо: туда бьёт молния (main.js strikeNow)
// где что у столбов — считается и неподвижной формой, и живой частью
export function plGeom(g) {
  const { Z, XL, XR, HL, HR, LEAN } = PL, yl = g(XL, Z), topL = yl + HL, zp = Z + 7.1, armL = topL - 11;
  const yr = g(XR, Z), rise = Math.sqrt(HR * HR - LEAN * LEAN), topR = [XR + LEAN, yr + 16 + rise, zp], armR = topR[1] - 11, hung = [topR[0] - 6, armR - 26, zp + 1];
  return { yl, topL, zp, armL, yr, rise, topR, armR, hung };
}
// два оборванных провода левого столба: висят; на ветру концы ходят (п — в рисунке игры они неподвижны)
function plHang(m, armL, zp, sway) { for (const [dx, L] of [[-24, 36], [-3, 21]]) { const sw = sway(dx); m.tube(Array.from({ length: 8 }, (_, k) => { const u = k / 7; return [PL.XL + dx + Math.sin(u * L * 0.12) * 4.2 * u + sw * u * u, armL + 9.6 - u * L, zp + 1.2 + u]; }), 0.4, 3, T(0.1)); } }
// оборванный провод: с повисшей половины — на вагон (он лёг набок к северу от пути), по его днищу вниз и к ногам; там
// свернулся. Гудит — дрожит (hum): на боку вагона провод уходит вбок и возвращается
function plWire(m, g, hung, hum) {
  const [tx, tz] = PL.TRAIN, ty = g(tx, tz), far = [49, ty + 22.2, tz - 22.1], near = [45.5, ty + 17.5, tz - 6.6], gy = (x, z) => g(x, z) + 0.45;
  const pts = [[hung[0], hung[1] - 6, hung[2]], [hung[0] - 6, lerp(hung[1], far[1], 0.6), lerp(hung[2], far[2], 0.45)], [far[0] + 3, far[1] + 4, far[2] - 5], far, [47.2, lerp(far[1], near[1], 0.5) + 0.2, lerp(far[2], near[2], 0.5)], near,
    [44.6 + hum, near[1] - 5, near[2] + 0.9], [43.6 + hum, ty + 6, near[2] + 1.4], [42.6, gy(42.6, tz - 4.6), tz - 4.6], [36, gy(36, -17), -17], [24, gy(24, -11), -11], [12, gy(12, -8), -8], [4, gy(4, -5.5), -5.5]];
  for (let k = 0; k <= 30; k++) { const u = k / 30, a = u * TAU * 2.35 + 0.4, r = lerp(7, 3.4, u), x = -4 + Math.cos(a) * r, z = -5 + Math.sin(a) * r; pts.push([x, gy(x, z) + u * 1.3, z]); }   // свернулся
  m.tube(pts, 0.45, 4, { ...T(0.14), id: m.id() });
  { const id = m.id(); for (let k = 3; k < 12; k += 2) { const p = pts[k + 5 < pts.length ? k + 5 : k]; m.box(p[0] - 0.55, p[1] - 0.5, p[2] - 0.55, p[0] + 0.55, p[1] + 0.5, p[2] + 0.55, T(0.24, { id })); } }   // медь в рыжих пятнах
}
// гудит: секунду с небольшим из четырёх провод дрожит (игра: draw_powerline). «Один ещё гудит, хотя ток отключили одиннадцать лет назад» (looks.js:195) — а ударила молния, и секунду в нём
// ток настоящий: дрожит втрое сильнее, без пауз; потом смолкает — и, помолчав, гудит опять, без тока. bolt — секунд от удара (skyair.js)
export const PL_BOLT = { LIVE: 1.1, HUSH: 7 };
export const plHum = (tk, bolt = AIR.bolt) => { const t = Math.floor(pos(tk)); if (bolt < PL_BOLT.LIVE) return ((t >> 1) & 1 ? 2.4 : -0.6) * (AIR.calm ? 0.4 : 1); if (bolt < PL_BOLT.HUSH) return 0; return t % 240 < 70 && ((t >> 1) & 1) ? 0.8 : 0; };
export const plSway = (tk, wind, dx) => Math.sin(pos(tk) * 0.004 + dx) * (0.5 + wind * 3);
// у левого столба — обрывки; гудящий провод лежит на вагоне: горят они порознь (lives) — обрывки с концом траверсы, провод с местом
const plSpan = ({ armL, topR, armR, zp }) => [[PL.XL + 21, armL + 9.6, zp], [topR[0] + 24, armR + 9.6, zp]], plKite = G => kiteAt(plSpan(G), PL.SAG);
const LIVES_POWERLINE = [Object.assign((m, tk, E, g) => { const G = plGeom(g), w = E.wind || 0; plHang(m, G.armL, G.zp, dx => plSway(tk, w, dx)); }, { top: true }),   // top — держится верхом: уходит с концом траверсы
  (m, tk, E, g) => plWire(m, g, plGeom(g).hung, plHum(tk)),
  Object.assign((m, tk, E, g, mem = {}) => liveKite(m, tk, E, g, mem, plKite(plGeom(g))), { top: true })];                     // змей, нитка и бланки — с пролётом (q_kite.js)
export function livePowerline(m, tk, E, g, mem = {}) { for (const f of LIVES_POWERLINE) f(m, tk, E, g, mem); }
export function buildPowerline(m, g = FLAT, opt = {}) {
  const { K, Z, XL, XR, HL, HR, LEAN, SAG } = PL, wood = T(0.3), wire = T(0.1);
  const insul = (x, y, z, up = 1) => { m.push().move(x, y, z); if (up < 0) m.rotZ(Math.PI); m.box(-1.6, 0, -1, 1.6, 1.2, 1, T(0.12)); m.lathe([[1.5, 1.2], [1.7, 3.4], [1, 5], [1, 6]], 7, { smooth: true, cap: 'u', ...BONE_D }); m.pop(); };
  const stub = (x, y) => { m.box(x - 4.5, y - 4, Z - 4.5, x + 4.5, y + 18, Z + 4.5, STONE(-0.06)); m.box(x - 4.5, y + 18, Z - 4.5, x + 4.5, y + 18.2, Z + 4.5, STONE(0.14)); for (const h of [6, 14]) m.box(x - 4.8, y + h, Z - 4.8, x + 4.8, y + h + 1.2, Z + 4.8, T(0.14, { id: m.id() })); };
  // левый столб цел: пасынок, траверса, три изолятора; два провода оборваны и висят
  const { yl, topL, zp, armL, yr, rise, topR, armR, hung } = plGeom(g);
  stub(XL, yl); m.tube([[XL, yl + 2, Z + 4.5 + 2.6], [XL, topL, Z + 4.5 + 2.6]], u => lerp(2.8, 2.3, u), 7, { ...wood, cap: true });
  m.box(XL - 27, armL, zp - 2, XL + 27, armL + 4, zp + 2, T(0.28)); for (const s of [-1, 1]) m.box(XL + s * 25, armL - 4, zp - 1.5, XL + s * 25 + 4 * s, armL, zp + 1.5, T(0.12));
  for (const dx of [-24, -3, 21]) insul(XL + dx, armL + 4, zp);
  if (!opt.live) plHang(m, armL, zp, () => 0);
  // правый надломлен у земли, клонится вправо; половина траверсы повисла
  stub(XR, yr); m.tube([[XR + 1, yr + 14, zp], [XR + LEAN * 0.5, yr + 16 + rise * 0.5, zp], topR], u => lerp(2.8, 2.3, u), 7, { ...wood, cap: true });
  m.box(XR - 3.4, yr + 6, zp - 3, XR + 2, yr + 15, zp + 3, T(0.24)); face(m, [[XR - 3, yr + 15, zp + 3.1], [XR + 2.4, yr + 15, zp + 3.1], [XR + 0.6, yr + 21, zp + 2.4]], T(0.7, { id: m.id() }), [XR, yr + 16, zp + 40]);   // надлом: щепа светлая
  m.box(topR[0], armR, zp - 2, topR[0] + 27, armR + 4, zp + 2, T(0.28)); insul(topR[0] + 24, armR + 4, zp);
  m.tube([[topR[0] - 1, armR + 2, zp], [topR[0] - 3.4, armR - 12, zp + 0.5], hung], 2, 4, { ...T(0.26), flat: 0.6 }); insul(hung[0], hung[1], hung[2], -1);
  // пролёт — парабола
  { const [a, b] = plSpan({ armL, topR, armR, zp }); m.tube(Array.from({ length: 21 }, (_, k) => { const u = k / 20; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 4 * SAG * u * (1 - u), zp]; }), 0.4, 3, wire); }
  // оборванный провод — через вагон к ногам (plWire); в живой части он гудит
  if (!opt.live) { plWire(m, g, hung, 0); flyKite(m, g, plKite(plGeom(g)), 0); }
  buildPeg(m, g);
  TOWN_INK.powerline(m, { yl, yr });
  return m;
}

// ── УСЛОВИЯ ПОЛЬЗОВАНИЯ ДОРОГОЙ ── «Лист на столбе у Врат… Пять пунктов одним кеглем, внизу квадратик». Столб,
// на нём лист костью: пять серых строк, под ними квадратик — пуст. Меры — с рисунка (sprites/papers.js, лист на столбе)
export function buildClause(m, g = FLAT) {
  const y0 = g(0, 0); m.box(-1, y0 - 3, -1, 1, 26, 1, { ...WOOD, tone: 0.22 }); m.box(-1, 26, -1, 1, 26.1, 1, T(0.1));
  const z = 1.02, id = m.id(); m.box(-5, 11, 1, 5, 24, z, { ...BONE, id }); m.box(-5, 10.6, 1, 5, 11, z, { ...BONE_D, id });
  TOWN_INK.clause(m, { z });
  { const o = T(0.2, { id }), x0 = -4, yq = 11.6; m.box(x0, yq, z, x0 + 2.2, yq + 0.3, z + 0.04, o); m.box(x0, yq + 1.9, z, x0 + 2.2, yq + 2.2, z + 0.04, o); m.box(x0, yq, z, x0 + 0.3, yq + 2.2, z + 0.04, o); m.box(x0 + 1.9, yq, z, x0 + 2.2, yq + 2.2, z + 0.04, o); }   // квадратик пуст
  for (const [x, y] of [[-4.4, 23.2], [3.8, 23.2]]) m.box(x, y, z, x + 0.6, y + 0.5, z + 0.14, T(0.5));                                           // кнопки
  return m;
}

// ── ТАБЛИЦА · трасса, часть первая ── строка: [место, сборщик, мера, сдвиг, упоры, поляна, o] (как FAR_BUILDS).
// Меры (п): автобус ×1,6 — как поезд (при ×2 дверь выходила в два роста); указатель ×2; билборд ×2 (щит 14 на 5 метров —
// как настоящий у трассы); столбы ЛЭП — ×3 внутри формы, сама строка в мере 1; лист на столбе ×1,5
export const ROAD_A = [
  ['bus', buildBus, 1.6, [0, 0], [[BUS.HOOD - 1.4, BUS.X1 + 1.2, -BUS.D - 0.5, 0.8]], [-40, 38, -25, 6], { view: [118, 4], live: liveBus }],
  ['exit', buildExit, 2, [0, 0], [[-22, -1, 1.7], [0, -1, 1.7], [19.5, 0, 2.3]], [-31, 31, -6, 6], { view: [120, 9], live: liveExit }],
  ['billboard', buildBillboard, 2, [0, 0], [[-52, 48, -52, 1]], [-54, 56, -52, 1], { floor: billboardY, floorBox: [-54, 52, -48, -3], view: [118, -9], live: (m, tk, E, g, mem = {}) => { const y0 = bbBase(g); liveShelter(m, tk, E, g, mem, (u, v, n = 0) => bbP(y0, u, v, n)); } }],
  // поляна столбов — узкой полосой: севернее сразу идёт поляна «Обрушенного моста»
  ['powerline', buildPowerline, 1, [0, 0], [[PL.XL, PL.Z, 6.6], [PL.XR, PL.Z, 6.6], [PEG.X, PEG.Z, 1.2]], [-58, 112, -78, -60], { view: [175, 13], live: livePowerline, own: paced(560), lives: LIVES_POWERLINE, close: { r: 120, build: nearPeg } }],
  ['lc_gate', buildClause, 1.5, [0, 0], [[-6, 6, -2, 2]], [-6, 6, -2, 2], { view: [42, 3] }],
];
