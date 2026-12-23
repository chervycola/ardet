// ═══════════════════════════════════════
// ВЕЩИ ОБЪЁМОМ — костёр, W и постройки у костра собраны из граней по рисункам игры: те же части,
// на тех же местах и тех же мер (точка рисунка — единица), но у каждой есть толщина и бок.
//   костёр — sprites/locations/canon.js (draw_campfire): кольцо закопчённых камней, скелет поперёк огня,
//            груды костей, копьё с черепом, пика с лицом, полумесяц; череп и лицо — рельефом из тех же карт точек;
//            огонь — языками: сердцевина свечой, кайма и верх киноварью, сплошным (тепло не растрируется);
//   W      — sprites/npcs/jester.js и гравюры-референсы автора: на капюшоне старая корона, из-под неё хвосты колпака
//            с бубенцами; белое лицо, крест в глазнице, ворот, камзол, рваный подол, ленты рукавов, трико без узора
//            (серая нога и чёрная), башмаки, хвост с лезвием; жонглирует тем же каскадом (JUGGLE) и пошатывается
//            с тем же периодом; всё, что висит, — на цепочках (phys.js);
//   постройки и вещи — Канцелярия, Каланча, Жилой дом №7, библиотека, терминал, автомат, колодец, фонарь, пифос,
//            бирка (sprites/locations/canon.js, world/folkResidents.js); фигуры — в figures.js.
// Оси формы: x — вправо, y — вверх, z — к смотрящему (в мире — на юг). tk — шаги мира, 60 в секунду.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { Chain, outOfEllipse } from './phys.js';
import { STRIDE } from './edgew.js';
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';
import { JUGGLE } from '../src/sprites/npcs/jester.js';
import { emberLit } from '../src/render/breath.js';

const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2;

// краски: кость, ночь (чернота с контуром), киноварь — сплошная для мелочи и с растром по свету для полотнищ
const BONE = { tone: 0.95, code: 0, emis: 0 }, BONE_D = { tone: 0.72, code: 0, emis: 0 }, ASH = { tone: 0.5, code: 0, emis: 0 };
const NIGHT = { tone: 0.04, code: 0, emis: 0 }, DARK = { tone: 0.12, code: 0, emis: 0 };
const RED = { tone: 0.8, code: C.CINNABAR_RASTER, emis: 0.32 }, RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
const CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
const FLAME = { ...RED_S, emis: 2 };                   // киноварь огня: контур поверх не ложится (render.js: A = 0)
const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 }, SOOT = { tone: 0.09, code: 0, emis: 0 };

// глубина на земле вокруг огня: кольцо камней на рисунке — эллипс 18×8,5 (вид сверху-сбоку), на земле — круг
const FZ = 18 / 8.5;
const fx = sx => sx - FIRE_PARTS.FX, fz = sy => (sy - FIRE_PARTS.FY) * FZ;

// ── КОСТЁР: неподвижное. g(x, z) — высота земли относительно середины огня ──
export function fireStatic(m, g = () => 0) {
  // зола — чёрным пятном под кольцом
  const ash = m.id(), N = 22, rim = [];
  for (let k = 0; k < N; k++) { const u = k / N * TAU, x = Math.sin(u) * 21, z = Math.cos(u) * 21; rim.push([x, g(x, z) + 0.12, z]); }
  for (let k = 0; k < N; k++) m.tri([0, g(0, 0) + 0.3, 0], rim[k], rim[(k + 1) % N], { ...NIGHT, tone: 0.02, id: ash });
  // кольцо закопчённых камней; на иных кровь спеклась коркой
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * TAU + 0.3, x = Math.cos(a) * 18, z = Math.sin(a) * 18;
    const w = 2.7 + (k & 1) * 0.6 + hh(k, 1, 2) * 0.5, h = 3.3 + (k % 3 === 0 ? 1.2 : 0) + hh(k, 5, 2) * 0.6, id = m.id();
    m.push().move(x, g(x, z) - 0.3, z).rotY(hh(k, 2, 9) * TAU);
    m.lathe([[w * 1.02, 0], [w * 1.08, h * 0.45], [w * 0.7, h]], 5 + (k % 2), { sz: 0.8 + hh(k, 3, 3) * 0.3, cap: 'u', id, inks: (s, j) => j ? { ...SOOT, tone: 0.2 } : { ...STONE, tone: 0.46 }, ...SOOT, tone: 0.14 });
    if (hh(k, 7, 3) < 0.45) m.poly([[-0.9, h + 0.05, 0.7], [0.8, h + 0.05, 0.9], [1.0, h + 0.05, -0.5], [-0.6, h + 0.05, -0.8]], { ...RED_S, id });
    m.pop();
  }
  // скелет без головы: хребет поперёк огня, рёбра аркой; левая половина сгорела — уголь, правая — кость
  const z0 = -4;
  m.tube([[-12, 1.1, z0], [-3, 1.5, z0 - 1.3]], 0.75, 5, { ...SOOT, cap: true });
  m.tube([[-3, 1.5, z0 - 1.3], [7, 2.1, z0 - 3]], 0.75, 5, { ...BONE, cap: true });
  for (let k = 0; k < 6; k++) {
    const x = -9.5 + k * 3.1, burnt = k < 3, zc = z0 - 0.45 - k * 0.42, ink = burnt ? SOOT : (k === 5 ? BONE_D : BONE);
    for (const sd of [-1, 1]) m.tube([[x, 1.4, zc], [x + 0.2, 2.6, zc + sd * 2.6], [x + 0.3, 4.8, zc + sd * 3.3], [x + 0.2, 6.6, zc + sd * 2.3], [x, 7.3, zc + sd * 0.9]], u => 0.5 - 0.18 * u, 4, ink);
    if (burnt) m.box(x - 0.3, 4.6, zc + 3.2, x + 0.5, 5.3, zc + 3.75, { ...RED_S, id: m.id() });   // тлеет
  }
  for (const [x, ink] of [[8.3, BONE], [9.6, BONE_D], [10.8, BONE]]) m.box(x - 0.5, 1.8 + (x - 8) * 0.25, z0 - 3.6, x + 0.5, 2.9 + (x - 8) * 0.25, z0 - 2.5, { ...ink, id: m.id() });   // шея кончается позвонками
  for (const [x, ink] of [[-11.5, SOOT], [-6.5, SOOT], [2.2, BONE], [5.4, BONE_D]]) m.tube([[x, 1.2, z0 + 0.5], [x + 0.6, 0.7, z0 + 5.5]], 0.45, 4, { ...ink, cap: true });   // ноги
  // груды костей других жертв — без порядка
  const piles = [[fx(-6), fz(28), 7, 3], [fx(42), fz(27), 8, 5], [fx(15), fz(36), 6, 7]];
  for (const [px, pz, n, sd] of piles) for (let k = 0; k < n; k++) {
    const a = hh(k, sd, 3) * Math.PI, len = 2.6 + hh(k, sd, 5) * 4.2, x = px + (hh(k, sd, 7) - 0.5) * 9, z = pz + (hh(k, sd, 9) - 0.5) * 7;
    const y = g(x, z) + 0.5 + hh(k, sd, 4) * 1.5, dx = Math.cos(a) * len / 2, dz = Math.sin(a) * len / 2, tilt = (hh(k, sd, 6) - 0.5) * 1.1;
    m.tube([[x - dx, y - tilt, z - dz], [x - dx * 0.6, y - tilt * 0.6, z - dz * 0.6], [x + dx * 0.6, y + tilt * 0.6, z + dz * 0.6], [x + dx, y + tilt, z + dz]],
      u => 0.36 + 0.3 * Math.pow(Math.abs(2 * u - 1), 5), 4, { ...(hh(k, sd, 11) < 0.3 ? BONE_D : BONE), cap: true });
  }
  {                                                       // череп поменьше — на правой груде; рог — в левой
    const [px, pz] = piles[1], y = g(px, pz) + 1.6, id = m.id();
    m.push().move(px + 1.5, y, pz + 1).rotY(0.5);
    m.lathe([[1.5, 0], [2.0, 1.1], [1.7, 2.3], [0.7, 2.9]], 6, { smooth: true, sz: 1.15, cap: 'ud', ...BONE, id });
    m.box(-1.25, 0.9, 2.05, -0.35, 1.7, 2.3, { ...NIGHT, id }); m.box(0.35, 0.9, 2.05, 1.25, 1.7, 2.3, { ...NIGHT, id });
    m.pop();
    const [qx, qz] = piles[0], qy = g(qx, qz) + 0.8;
    m.tube([[qx - 2, qy, qz - 1], [qx - 3.4, qy + 1.3, qz - 0.4], [qx - 4.0, qy + 3.2, qz + 0.3], [qx - 3.6, qy + 4.8, qz + 0.8]], u => 0.85 - 0.6 * u, 5, { ...BONE_D, cap: true });
  }
  // копьё с черепом — за кольцом слева, вбито в землю; древко чуть к огню; наконечник выходит между рогами
  const P = FIRE_PARTS;
  {
    const bx = fx(P.SPEAR.base[0]), bz = fz(P.SPEAR.base[1]), by = g(bx, bz), top = P.SPEAR.base[1] - P.SPEAR.top[1], lean = P.SPEAR.top[0] - P.SPEAR.base[0];
    m.tube([[bx, by - 1, bz], [bx + lean, by + top + 12, bz]], 0.62, 5, { ...WOOD, cap: true });
    m.push().move(bx, by - 0.1, bz).lathe([[1.9, 0], [0.9, 0.9]], 6, { smooth: true, cap: 'u', ...SOOT }).pop();   // вбито: земля бугром
    m.tube([[bx + lean * 0.95, by + top - 1.2, bz], [bx + lean, by + top + 0.6, bz]], 1.15, 6, { ...SOOT, cap: true });   // обмотка под черепом
    const skx = fx(P.SKX + P.SKULL[0].length / 2), skyb = by + (P.SPEAR.base[1] - (P.SKY + P.SKULL.length));
    m.push().move(skx, skyb, bz + 0.6); bullSkull(m); m.pop();
  }
  // пика W воткнута в землю, клонится к огню; на острие — лицо
  {
    const [b0, b1] = P.PIKE.base, [t0, t1] = P.PIKE.tip;
    const bx = fx(b0), bz = fz(b1) * 0.62, by = g(bx, bz), H = b1 - t1, lean = t0 - b0;
    const tx = bx + lean, tz = bz - 6;
    m.tube([[bx - lean * 0.03, by - 1, bz], [tx, by + H - 4, tz]], 0.58, 5, { ...WOOD, cap: true });
    m.push().move(tx + 0.3, by + H - 14.5, tz + 0.6); pikeFace(m); m.pop();
  }
  return m;
}

// многоугольник-пятно на наклонной плоскости: z — функцией от (x, y)
const spot = (m, pts, zf, ink) => m.poly(pts.map(([x, y]) => [x, y, zf(x, y)]), ink);
const disc = (cx, cy, rx, ry, n) => Array.from({ length: n }, (_, k) => [cx + Math.cos(k / n * TAU) * rx, cy + Math.sin(k / n * TAU) * ry]);

// череп быка анфас: клин от морды ко лбу, глазницы, носовой проём, рога лирой (кончики внутрь, обуглены),
// наконечник копья между рогами. Лицо — только спереди: сзади затылок. Начало — низ морды, лицом по +z
export function bullSkull(m) {
  const B = { tone: 0.92, code: 0, emis: 0 }, Bd = { tone: 0.74, code: 0, emis: 0 };
  m.taper(-2.3, -1.4, 2.3, 1.5, 0, -5.2, -2.9, 5.2, 2.4, 9.5, B);
  m.taper(-5.2, -2.9, 5.2, 2.4, 9.5, -6.2, -3.3, 6.2, 2.0, 13.2, { ...B, skip: 'd' });
  m.box(-2.7, 13.2, -3.1, 2.7, 14.5, 1.0, Bd);
  const zlo = (x, y) => 1.5 + 0.9 * y / 9.5 + 0.07, zhi = (x, y) => 2.4 - 0.4 * (y - 9.5) / 3.7 + 0.07, id = m.id();
  for (const sd of [-1, 1]) spot(m, disc(sd * 3.25, 8.1, 1.5, 1.3, 7), zlo, { ...NIGHT, id });         // глазницы
  spot(m, [[0, 1.0], [1.05, 3.3], [0, 6.3], [-1.05, 3.3]], zlo, { ...NIGHT, id });                     // носовой проём
  spot(m, [[0.7, 12.6], [0.95, 12.6], [1.75, 10.1], [1.5, 10.1]], zhi, { ...NIGHT, id });              // трещина по лбу
  for (const sd of [-1, 1]) {
    const h = [[5.6, 12.3, -0.8], [8.4, 12.8, -0.9], [10.8, 15.2, -0.9], [11.5, 18.6, -0.7], [10.5, 21.8, -0.4]].map(([x, y, z]) => [sd * x, y, z]);
    m.tube(h, u => 1.4 - 0.7 * u, 6, { ...B, cap: true });
    m.tube([h[4], [sd * 9.3, 23.6, -0.2], [sd * 8.0, 24.8, 0]], u => 0.72 - 0.5 * u, 5, { tone: 0.2, code: 0, emis: 0, cap: true });
  }
  { const z = -0.9, sid = m.id(), S1 = { tone: 0.66, code: 0, emis: 0, id: sid }, S2 = { tone: 0.5, code: 0, emis: 0, id: m.id() };   // наконечник: лист с ребром
    m.tri([0, 13.4, z + 0.3], [1.25, 16.2, z], [0, 21.8, z + 0.3], S1); m.tri([0, 13.4, z + 0.3], [0, 21.8, z + 0.3], [-1.25, 16.2, z], S2);
    m.tri([0, 13.4, z - 0.3], [0, 21.8, z - 0.3], [1.25, 16.2, z], S2); m.tri([0, 13.4, z - 0.3], [-1.25, 16.2, z], [0, 21.8, z - 0.3], S1); }
}

// лицо на пике: маска в две половины с ребром носа; глазницы и рот пустые; волосы свисают; к огню подпечено,
// по нижнему краю кровь; острие — насквозь. Сзади — изнанка. Начало — под подбородком, лицом по +z
export function pikeFace(m) {
  const SK = { tone: 0.78, code: 0, emis: 0 }, SKb = { tone: 0.42, code: 0, emis: 0 }, HAIR = { tone: 0.06, code: 0, emis: 0 };
  const fold = x => 1.35 * (1 - Math.abs(x) / 3.7), zf = (x, y) => fold(x) + 0.07;
  const L = [[0, 10.9], [-3.5, 9.6], [-3.7, 5.2], [-2.7, 1.7], [0, 0.3]], Rr = [[0, 0.3], [2.7, 1.7], [3.7, 5.2], [3.5, 9.6], [0, 10.9]];
  m.poly(L.map(([x, y]) => [x, y, fold(x)]), SKb);                                // левая половина — к огню, подпечена
  m.poly(Rr.map(([x, y]) => [x, y, fold(x)]), SK);
  m.poly(L.slice().reverse().map(([x, y]) => [x, y, fold(x) - 0.12]), { tone: 0.14, code: 0, emis: 0 });   // изнанка
  m.poly(Rr.slice().reverse().map(([x, y]) => [x, y, fold(x) - 0.12]), { tone: 0.14, code: 0, emis: 0 });
  const id = m.id();
  for (const sd of [-1, 1]) {
    spot(m, sd > 0 ? [[0.9, 6.1], [2.6, 6.0], [2.5, 7.0], [1.0, 6.9]] : [[-2.6, 6.0], [-0.9, 6.1], [-1.0, 6.9], [-2.5, 7.0]], zf, { ...NIGHT, id });   // глазницы пустые
    spot(m, sd > 0 ? [[0.8, 7.5], [2.8, 7.9], [2.8, 8.2], [0.8, 7.8]] : [[-2.8, 7.9], [-0.8, 7.5], [-0.8, 7.8], [-2.8, 8.2]], zf, { ...NIGHT, id });   // брови
    spot(m, sd > 0 ? [[0, 1.9], [1.25, 2.3], [1.1, 3.4], [0, 3.6]] : [[-1.25, 2.3], [0, 1.9], [0, 3.6], [-1.1, 3.4]], zf, { ...NIGHT, id });         // рот
  }
  m.tri([-0.65, 3.9, 1.25], [0.65, 3.9, 1.25], [0, 5.6, 2.0], SK);                // нос
  for (let k = 0; k < 9; k++) {                                                   // волосы свисают набок
    const x = -3.7 + k * 0.92, len = 6 + hh(k, 3, 1) * 7, side = x < 0 ? -1 : 1;
    m.tube([[x * 0.8, 10.4, 0.6], [x * 1.06 + side * 0.3, 8.6 - len * 0.3, 0.5], [x * 1.1 + side * 0.7 + hh(k, 5, 1), 10.2 - len, 0.2]], u => 0.3 - 0.15 * u, 3, HAIR);
  }
  for (const [x, l] of [[-0.9, 2.1], [0.7, 1.2], [-2.0, 0.9]]) m.quad([x - 0.18, 0.5 + Math.abs(x) * 0.45 - l, fold(x) + 0.05], [x + 0.18, 0.5 + Math.abs(x) * 0.45 - l, fold(x) + 0.05], [x + 0.18, 0.7 + Math.abs(x) * 0.45, fold(x) + 0.05], [x - 0.18, 0.7 + Math.abs(x) * 0.45, fold(x) + 0.05], { ...RED_S, id: m.id() });   // кровь
  m.tube([[0, 9.6, -0.5], [0, 12.6, -0.5], [0, 14.6, -0.5]], u => 0.5 - 0.45 * u, 4, { tone: 0.62, code: 0, emis: 0 });   // острие
}

// языки огня: [середина по x, высота, ширина, задний?] — как TONG в draw_campfire; z — место в кольце
const TONG = [[5, 9, 2, 0, 2.5], [8, 15, 3, 0, -2.2], [11, 20, 4, 0, 3], [14, 22, 4, 0, -0.5], [17, 17, 3, 0, -3.2], [20, 12, 3, 0, 2.4], [23, 7, 2, 0, -1.2],
  [9, 19, 1.5, 1, 0.8], [13, 27, 1.5, 1, -1.6], [16, 25, 1.5, 1, 1.2], [19, 19, 1.5, 1, -2.4]];

// ── КОСТЁР: живое. core — сердцевина свечой и всё прочее; hull — оболочка языков (рисуется изнанкой: кайма и верх) ──
// cam — где глаз относительно середины огня (полумесяц держится лицом к смотрящему)
// sink — доля, на которую языки сели (приношение, deeds.js fireSink: весы под гирей); меньше нуля — чуть выше меры
export function fireLive(core, hull, tk, cam = [0, 20, 100], sink = 0) {
  const lean = Math.sin(tk * 0.004) * 1.6 + Math.sin(tk * 0.011) * 0.6, J = 7, SIDES = 6;
  const hullId = hull.id(), coreId = core.id();
  TONG.forEach(([bx0, hb, wb, back, tz], i) => {
    const f = 0.5 + 0.5 * Math.sin(tk * (0.07 + i * 0.013) + i * 2.3) * Math.sin(tk * 0.029 + i * 1.7);
    const H = Math.max(3, hb * (0.72 + 0.28 * f) * (1 - sink)), x0 = bx0 - 15;
    const at = u => [x0 + Math.sin(tk * 0.055 + i * 1.3 + u * H * 0.32) * u * 2.2 + lean * u * u, 0.6 + u * H, tz + Math.sin(tk * 0.047 + i * 2.1 + u * H * 0.29) * u * 1.5];
    const rad = u => Math.max(0.12, wb / 2 * Math.pow(1 - u, 0.85)) * 1.25;
    const shell = (m, ink, id, uTop, shrink) => {
      let prev = null;
      for (let j = 0; j <= J; j++) {
        const u = j / J * uTop, c = at(u), r = Math.max(0.05, rad(u) - shrink) * (j === J ? 0.08 : 1), ring = [];
        for (let s = 0; s < SIDES; s++) { const an = s / SIDES * TAU + i; ring.push([c[0] + Math.sin(an) * r, c[1], c[2] + Math.cos(an) * r]); }
        if (prev) for (let s = 0; s < SIDES; s++) { const s2 = (s + 1) % SIDES; m.quad(prev[s], prev[s2], ring[s2], ring[s], { ...ink, id }); }
        prev = ring;
      }
    };
    shell(hull, FLAME, hullId, 1, 0);
    if (!back && wb / 2 * 1.25 - 0.85 > 0.3) shell(core, CANDLE, coreId, 0.58, 0.85);
  });
  // угли дышат шесть секунд, одним вдохом со светом костра (render/breath.js)
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 2.6 + hh(i, 3, 7) * 1.5, z = (hh(i, 4, 7) - 0.5) * 9;
    core.box(x, 0.35, z, x + 1.7, 1.0, z + 1.2, { ...(emberLit(tk, i, 5, 0) ? CANDLE : FLAME), id: coreId });
  }
  // тряпица на копье под черепом — киноварь, треплет ветер
  {
    const P = FIRE_PARTS, bx = fx(P.SPEAR.top[0]) + 0.6, by = (P.SPEAR.base[1] - P.SPEAR.top[1]) - 1.5, bz = fz(P.SPEAR.base[1]) + 0.75, id = core.id();
    let prev = [[bx - 1, by, bz], [bx + 1, by, bz]];
    for (let k = 1; k <= 5; k++) {
      const sx = Math.sin(tk * 0.07 + k * 0.8) * k * 0.38 + lean * k * 0.25, w = k < 3 ? 1 : 0.55;
      const cur = [[bx - w + sx, by - k * 1.15, bz + Math.cos(tk * 0.05 + k) * k * 0.15], [bx + w + sx, by - k * 1.15, bz + Math.cos(tk * 0.05 + k) * k * 0.15]];
      core.quad(prev[0], cur[0], cur[1], prev[1], { ...FLAME, id });
      prev = cur;
    }
  }
}

// искры к луне: [x, y, z, величина] на каждую — относительно середины огня
export function fireSparks(tk, out = []) {
  for (let i = 0; i < 7; i++) {
    const a = ((tk * 0.5 + i * 23) % 70) / 70;
    out.push(-4 + Math.sin(a * 5 + i * 2) * 4 + Math.sin(tk * 0.004) * a * 6, 20 + a * 36, Math.cos(a * 4 + i * 1.7) * 3.5, 1.1 * (1 - a * 0.5));
  }
  return out;
}

// ── W ──
// По рисунку игры (sprites/npcs/jester.js) и по двум гравюрам-референсам автора (references/шут, гравюра — …):
// на капюшоне — старая корона, из-под неё два хвоста колпака с бубенцами; белое лицо (глазницы, крест в левой,
// красные губы — улыбка как форма), ворот зубцами с бубенцами на нитках, гладкий камзол, рваный подол, от локтей —
// ленты рукавов, трико без узора (серая нога и чёрная), башмаки с загнутыми носами, хвост с лезвием, кисти с
// пальцами; оружие каскада — формой. Нимба и карт у ног нет (слово автора 11.12). Всё, что висит, — на цепочках
// (phys.js): отстаёт от тела, качается и докачивается.
// ── РУКИ И КАСКАД (слово автора 11.12: «проработай механику рук шуту») ──
// Счёт каскада — как в игре (sprites/npcs/jester.js JUGGLE): вещь летит FLY шагов, в руке лежит HOLD, руки
// в противофазе, бросок — у пояса ближе к середине, ловля — снаружи и чуть выше. Но механика — настоящая:
//  · вещь летит одной тяжестью (G — такая, что вершина дуги HIGH над хордой, как в игре) и вертится ровно:
//    вокруг своей середины, а не вокруг рукояти; вышла из руки рукоятью — рукоятью и легла в другую;
//  · кисть ловит, подаваясь под вещь (GIVE — доля её скорости), несёт её ковшом вниз и к середине, замахивается
//    и разгоняет к броску (WHIP — доля скорости броска; остальное добирает кистевой поворот); пустая — уходит
//    вслед за броском и идёт наружу, навстречу следующей. Путь кисти — гладкий: скорость нигде не рвётся;
//  · хват: пальцы смыкаются на рукояти за три шага после ловли и раскрываются у самого броска;
//  · рука — две кости постоянной длины: локоть находится по плечу и кисти (elbowOf), смотрит наружу-вниз-назад.
// Оси — фигуры: x вправо от середины камзола, y вверх от земли, z к смотрящему; d — рука (−1 левая, +1 правая).
const { FLY, HOLD, S: THROW, HIGH, KINDS } = JUGGLE;
const herm = (p0, v0, p1, v1, h, u) => { const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = (u3 - 2 * u2 + u) * h, c = -2 * u3 + 3 * u2, e = (u3 - u2) * h; return p0.map((_, k) => a * p0[k] + b * v0[k] + c * p1[k] + e * v1[k]); };
export const JUG = (() => {
  const S = THROW, CYC = 2 * S, CATCH = CYC - HOLD, CARRY = 17, G = 8 * HIGH / (FLY * FLY), GRIP = 2.3;
  // кисти работают перед собой, на высоте пояса, локти согнуты: бросок — ближе к середине, ловля — снаружи и чуть выше,
  // низ ковша — между ними, после броска кисть уходит вверх. Вещи идут в ладони от лица: мимо него, не сквозь
  const TH = d => [d * 6.0, 17.6, 7.4], CA = d => [d * 10.8, 19.2, 7.1], LO = d => [d * 8.8, 16.3, 7.3], FO = d => [d * 7.0, 20.8, 7.4];
  const AT = d => Math.PI / 2 - 0.12 * d, AC = d => Math.PI / 2 - 0.42 * d, AL = d => Math.PI / 2 - 0.62 * d;                              // куда смотрит остриё: при броске, при ловле, в замахе
  const u = a => [Math.cos(a), Math.sin(a), 0];
  const mid = (p, a) => { const q = u(a); return [p[0] + q[0] * GRIP, p[1] + q[1] * GRIP, p[2]]; };                                         // середина вещи по хвату и углу
  const PT = d => mid(TH(d), AT(d)), PC = d => mid(CA(d), AC(d));
  const v0 = d => { const a = PT(d), b = PC(-d); return [(b[0] - a[0]) / FLY, (b[1] - a[1]) / FLY + G * FLY / 2, (b[2] - a[2]) / FLY]; };   // скорость броска рукой d
  const v1 = d => { const v = v0(-d); return [v[0], v[1] - G * FLY, v[2]]; };                                                              // скорость вещи, прилетающей в руку d
  const spin = d => (AC(-d) + d * TAU - AT(d)) / FLY;                                                                                      // вращение вещи, брошенной рукой d: один оборот по ходу
  return { S, CYC, CATCH, CARRY, G, GRIP, TH, CA, LO, FO, AT, AC, AL, PT, PC, v0, v1, spin, u, mid, GIVE: 0.42, WHIP: 0.5, L1: 7.2, L2: 7.0, SHO: d => [d * 6, 25, 0.4], POLE: d => [0.5 * d, -0.6, -0.62] };
})();
// кисть руки d на шаге time: где хват (точка на рукояти), куда смотрит остриё, насколько сжата, держит ли
export function jugHand(d, time) {
  const J = JUG, off = d < 0 ? 0 : J.S, ph = ((time - off) % J.CYC + J.CYC) % J.CYC;
  const vT = J.v0(d).map(v => v * J.WHIP), vC = J.v1(d).map(v => v * J.GIVE);
  const K = [[0, J.TH(d), vT], [7, J.FO(d), [d * 0.5, 0.05, -0.02]], [J.CATCH, J.CA(d), vC], [J.CATCH + J.CARRY, J.LO(d), [-d * 0.22, 0.05, 0]], [J.CYC, J.TH(d), vT]];
  let k = 0; while (k < K.length - 2 && ph >= K[k + 1][0]) k++;
  const h = K[k + 1][0] - K[k][0], pos = herm(K[k][1], K[k][2], K[k + 1][1], K[k + 1][2], h, (ph - K[k][0]) / h), hold = ph >= J.CATCH;
  let ang, curl;
  if (!hold) { const e = ph / J.CATCH; ang = J.AT(d) + (J.AC(d) - J.AT(d)) * e * e * (3 - 2 * e); curl = Math.max(0.12, 0.4 - ph * 0.14) + Math.max(0, ph - (J.CATCH - 4)) / 4 * 0.23; }
  else {
    const c1 = J.CATCH + J.CARRY;
    ang = ph < c1 ? herm([J.AC(d)], [J.spin(-d) * 0.4], [J.AL(d)], [0], J.CARRY, (ph - J.CATCH) / J.CARRY)[0] : herm([J.AL(d)], [0], [J.AT(d)], [J.spin(d) * 0.5], J.CYC - c1, (ph - c1) / (J.CYC - c1))[0];
    curl = Math.min(1, 0.35 + (ph - J.CATCH) / 3) * (ph > J.CYC - 2 ? 0.4 + (J.CYC - ph) / 2 * 0.6 : 1);
  }
  return { pos, ang, curl, hold, ph };
}
// вещь i (0…2) на шаге time: где хват на её рукояти, куда смотрит остриё, в чьей руке (0 — летит), кем брошена
export function jugThing(i, time) {
  const J = JUG, k0 = Math.floor(time / J.S), k = k0 - (((k0 - i) % 3) + 3) % 3, dt = time - k * J.S, a = (k & 1) === 0 ? -1 : 1;
  if (dt < FLY) {
    const p = J.PT(a), v = J.v0(a), ang = J.AT(a) + J.spin(a) * dt, q = J.u(ang), c = [p[0] + v[0] * dt, p[1] + v[1] * dt - J.G * dt * dt / 2, p[2] + v[2] * dt];
    return { pos: [c[0] - q[0] * J.GRIP, c[1] - q[1] * J.GRIP, c[2]], mid: c, ang, in: 0, k, from: a, dt };
  }
  const h = jugHand(-a, time);
  return { pos: h.pos, mid: J.mid(h.pos, h.ang), ang: h.ang, in: -a, k, from: a, dt };
}
// ── остановка и пуск: каскад можно остановить и пустить снова (ради другого занятия — см. ниже) ──
// st = { stop, start, … }: stop — шаг, после которого бросков нет; start — шаг, с которого каскад идёт как шёл.
// Останавливается на шаге цикла REST_PH: правая донесла вещь до низа ковша, левая идёт ловить. Что летело — долетает:
// одна вещь ложится в левую, другая — в правую, к той, что там уже есть (две в одном кулаке). Потом руки опускаются
// (остриями вниз). Пуск — через целое число шестёрок бросков: тогда вещи в тех же руках, и та, что по счёту «летит»,
// просто лежит в своей руке до шага, когда она прилетела бы; правая бросает одну из двух — так каскад и начинают.
const REST_PH = 12, REST_DOWN = 50, REST_BLEND = 45, smooth01 = x => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export const jugStopAt = tk => Math.ceil((tk - REST_PH) / JUG.CYC) * JUG.CYC + REST_PH;
export const jugStartAt = (stop, tk) => stop + 6 * JUG.S * Math.max(1, Math.ceil((tk - stop) / (6 * JUG.S)));
const REST = { pos: d => [d * 8.6, 12.6, 2.6], ang: d => Math.PI / 2 - d * (Math.PI + 0.15) };            // руки вдоль тела, острия вниз
// насколько руки W сейчас опущены (0 — каскад, 1 — стоит с оружием в опущенных руках)
export function restOf(st, tk) {
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop) return 0;
  const down = smooth01((tk - (st.stop + REST_DOWN)) / REST_BLEND);
  return st.start === null || st.start === undefined ? down : down * (1 - smooth01((tk - (st.start - REST_BLEND)) / REST_BLEND));
}
// кисть с учётом остановки: то же, что jugHand, плюс rest — насколько опущена
function restHand(d, tk, st) {
  const J = JUG, steady = jugHand(d, tk);
  if (!st || st.stop === null || st.stop === undefined || tk < st.stop || (st.start !== null && st.start !== undefined && tk >= st.start)) return { ...steady, rest: 0 };
  const t = tk - st.stop, lo = { pos: J.LO(d), ang: J.AL(d), curl: 1, hold: true };
  let base;
  if (d < 0) base = t <= J.CATCH + J.CARRY - REST_PH ? steady : lo;                                        // левая: ловит как ловила, доносит до низа ковша и ждёт
  else if (t <= 33) { const u = t / 33; base = { pos: herm(J.LO(1), [-0.22, 0.05, 0], J.CA(1), J.v1(1).map(v => v * J.GIVE), 33, u), ang: J.AL(1) + (J.AC(1) - J.AL(1)) * smooth01(u), curl: 1, hold: true }; }   // правая: с вещью — навстречу второй
  else if (t <= 33 + J.CARRY) base = jugHand(1, J.S + J.CATCH + (t - 33));                                 // подхват ковшом — как всегда
  else base = lo;
  const r = restOf(st, tk), toSteady = st.start !== null && st.start !== undefined ? smooth01((tk - (st.start - REST_BLEND)) / REST_BLEND) : 0;
  const down = smooth01((tk - (st.stop + REST_DOWN)) / REST_BLEND), mix = (a, b2, w) => a + (b2 - a) * w, rp = REST.pos(d);
  let pos = base.pos.map((v, k) => mix(v, rp[k], down)), ang = mix(base.ang, REST.ang(d), down), curl = mix(base.curl, 1, down);
  if (toSteady > 0) { pos = pos.map((v, k) => mix(v, steady.pos[k], toSteady)); ang = mix(ang, steady.ang, toSteady); curl = mix(curl, Math.max(steady.curl, 0.9), toSteady); }
  return { pos, ang, curl, hold: true, ph: steady.ph, rest: r };
}

// ── нож на пальце (слово автора 11.12: «иногда он может балансировать нож на пальце») ──
// Каскад останавливается на таком шаге, чтобы в левой руке (у неё одна вещь) оказался кинжал. Правая с двумя вещами
// опускается; левая поднимается перед грудью, указательный палец вверх — кинжал встаёт на него остриём, рукоятью кверху.
// Дальше — перевёрнутый маятник. Счёт точный для малого наклона: чтобы нож, качаясь как Σ A·sin(ωt), не падал, опора
// под ним должна идти как −L·Σ A·(1 + w²/ω²)·sin(ωt), где w² = g/L: рука всё время чуть дальше от середины, чем нож,
// и нож клонится к середине. Рука так и ходит под ножом — по двум осям, с разными частотами.
export const BAL = { HAND: -1, T: 45, HOLD: 600, HOME: [-7.2, 21.0, 8.4], L: 12, W: 0.085, LEN: 7.4, TIP: [0.63, 3.5],
  X: [[0.113, 0.05, 0.3], [0.071, 0.058, 2.1], [0.043, 0.026, 4.0]], Z: [[0.097, 0.045, 1.9], [0.061, 0.05, 0.4], [0.039, 0.03, 5.2]] };   // [ω, A, фаза]
export function balance(u) {
  const axis = F => { let t = 0, h = 0; for (const [w, A, ph] of F) { const sn = Math.sin(w * u + ph); t += A * sn; h -= BAL.L * A * (1 + BAL.W * BAL.W / (w * w)) * sn; } return [t, h]; };
  const [tx, hx] = axis(BAL.X), [tz, hz] = axis(BAL.Z);
  return { tilt: [tx, tz], hand: [hx, hz] };                    // наклон ножа (радианы, к +x и к +z) и уход руки от места
}
export const balOf = st => (st && st.bal ? smooth01(st.bal) : 0);

// ── у огня (слово автора 11.12: «w может подкинуть что-нибудь в костёр, сидит у него») ──
// Опускает руки — и садится, где стоял, лицом к огню: кулаки с оружием идут вниз вместе с телом, клинки входят в землю
// (PLANT_Y — на какой высоте остаётся хват), пальцы разжимаются, ладони ложатся на колени. Время от времени рука
// со стороны огня тянется к костям у бедра, берёт одну и бросает в огонь, не глядя («подкладывают по кости, не глядя:
// мерку помнит рука» — осмотр костра в игре). Встаёт в обратном порядке: ладони — на рукояти, тело вверх, каскад.
// st.sit и st.hands — доли (0…1, идут ровно, сглаживаются здесь); st.tossAt — шаг, с которого начался бросок;
// st.fire — где огонь в осях сидящей фигуры (туда летит кость)
const SIT_DROP = 10.4, SIT_T = 80, HANDS_T = 45, PLANT_Y = 6.4, KNEE = [3.3, 8.2, 6.2], TOSS_T = 540, TOSS_FIRST = 200, TOSS_LEN = 145, TOSS_GRAB = 40, TOSS_REL = 88, TOSS_FLY = 50, TOSS_G = 0.03;
export const SIT = { DROP: SIT_DROP, T: SIT_T, HANDS_T, PLANT_Y, KNEE, TOSS_T, TOSS_FIRST, TOSS_LEN, TOSS_GRAB, TOSS_REL, TOSS_FLY, HAND: -1, PILE: [-10.6, 0, 4.6], FACE: 0.35 };
export const sitOf = st => (st && st.sit ? smooth01(st.sit) : 0), handsOf = st => (st && st.hands ? smooth01(st.hands) : 0);
export const planted = st => !!st && st.sit >= 1 && st.hands > 0;                             // оружие стоит в земле, руки свободны
// рука, бросающая кость: u — шагов от начала броска; места — над землёй, в осях фигуры. Колено → кости → замах → бросок → колено
function tossHand(u, fire) {
  if (u < 0 || u >= TOSS_LEN) return null;
  const d = SIT.HAND, f = Math.hypot(fire[0], fire[2]) || 1, fx = fire[0] / f, fz = fire[2] / f;
  const knee = [d * KNEE[0], KNEE[1] + 0.9, KNEE[2] + 0.2], pile = [SIT.PILE[0], 2.2, SIT.PILE[2]], back = [-6.6 - fx * 3.6, 14.2, 0.6 - fz * 3.6], rel = [-6.6 + fx * 5.2, 15.4, 0.6 + fz * 5.2], thru = [-6.6 + fx * 6.4, 12.4, 0.6 + fz * 6.4];
  const K = [[0, knee], [TOSS_GRAB, pile], [75, back], [TOSS_REL, rel], [100, thru], [TOSS_LEN - 5, knee], [TOSS_LEN, knee]];
  let k = 0; while (k < K.length - 2 && u >= K[k + 1][0]) k++;
  const w = smooth01((u - K[k][0]) / (K[k + 1][0] - K[k][0])), pos = K[k][1].map((v, i) => v + (K[k + 1][1][i] - v) * w);
  const has = u >= TOSS_GRAB && u < TOSS_REL;
  return { pos, has, curl: has ? 1 : u < TOSS_GRAB ? 0.32 - 0.2 * smooth01(u / TOSS_GRAB) + 0.88 * smooth01((u - TOSS_GRAB + 6) / 6) : 0.15 + 0.17 * smooth01((u - TOSS_REL) / 40), ang: Math.PI / 2 - d * (1.35 - 0.9 * Math.sin(Math.min(1, u / TOSS_REL) * Math.PI)) };
}
// кость броска на шаге u: null — её не видно (лежит в куче или уже в огне); иначе где она и как повёрнута
export function tossBone(u, fire) {
  if (u < TOSS_GRAB || u >= TOSS_REL + TOSS_FLY) return null;
  if (u < TOSS_REL) { const h = tossHand(u, fire); return { pos: h.pos, ang: u * 0.05, fly: false }; }
  const t = u - TOSS_REL, a = tossHand(TOSS_REL, fire).pos, b = [fire[0], fire[1] + 7, fire[2]], q = t / TOSS_FLY;
  return { pos: [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + TOSS_G * t * (TOSS_FLY - t) / 2, a[2] + (b[2] - a[2]) * q], ang: TOSS_REL * 0.05 + t * 0.42, fly: true };
}

// кисть на шаге tk со всем сразу: каскад, остановка — и нож на пальце, и «сидит у огня».
// point — насколько указательный выставлен вверх (нож на нём), tilt — наклон ножа
export function wHand(d, tk, st) {
  const h = restHand(d, tk, st), s = sitOf(st), b = balOf(st), mix = (a, c, w) => a + (c - a) * w;
  if (b > 0 && d === BAL.HAND) {
    const q = balance(tk - st.balAt), home = [BAL.HOME[0] + q.hand[0] * b, BAL.HOME[1], BAL.HOME[2] + q.hand[1] * b];
    return { ...h, pos: h.pos.map((v, k) => mix(v, home[k], b)), curl: mix(h.curl, 1, b), hold: true, point: b, tilt: [q.tilt[0] * b, q.tilt[1] * b] };
  }
  if (s <= 0) return h;
  const by = -SIT_DROP * s, g = handsOf(st);
  let pos = [h.pos[0], Math.max(h.pos[1], PLANT_Y - by), h.pos[2]], ang = h.ang, curl = h.curl, hold = true;   // кулак — не ниже хвата воткнутого
  if (st.hands > 0) {
    const knee = [d * KNEE[0], KNEE[1] + 0.9 - by, KNEE[2] + 0.2];
    pos = pos.map((v, k) => mix(v, knee[k], g)); ang = mix(ang, Math.PI / 2 - d * 1.35, g); curl = mix(1, 0.32, Math.min(1, g * 3)); hold = false;
    const t = d === SIT.HAND && st.tossAt !== null && st.tossAt !== undefined && st.fire ? tossHand(tk - st.tossAt, st.fire) : null;
    if (t) { pos = [t.pos[0], t.pos[1] - by, t.pos[2]]; ang = t.ang; curl = t.curl; }
  }
  return { ...h, pos, ang, curl, hold };
}
// вещь с учётом остановки: { in — в чьей руке (0 — летит), mid, ang } — для летящей; для лежащей в руке — только in.
// kk — по какому броску считать, что это за вещь: пока она лежит с остановки, она та же, что была
export function wThing(i, tk, st) {
  const J = JUG, steady = jugThing(i, tk), has = v => v !== null && v !== undefined;
  if (!st || !has(st.stop) || tk < st.stop) return steady;
  const f = jugThing(i, st.stop);
  // после пуска: что по счёту брошено ещё до него — на самом деле не бросали: оно лежит в руке, куда «летит»
  if (has(st.start) && tk >= st.start) return steady.k * J.S < st.start ? { ...steady, in: steady.in === 0 ? -steady.from : steady.in, kk: f.k } : steady;
  if (f.in !== 0) return { ...f, first: true };                                                              // была в руке — в ней и осталась
  const dt = tk - f.k * J.S;
  if (dt >= FLY) return { ...f, in: -f.from, first: false };                                                 // долетела
  const p = J.PT(f.from), v = J.v0(f.from), ang = J.AT(f.from) + J.spin(f.from) * dt;
  return { ...f, in: 0, ang, mid: [p[0] + v[0] * dt, p[1] + v[1] * dt - J.G * dt * dt / 2, p[2] + v[2] * dt] };
}
// что это за вещь (в каскаде пять видов идут по кругу тройками — как в игре)
export function kindOf(i, th) {
  const nn = ((th.kk !== undefined ? th.kk : th.k) - i) / 3;
  return KINDS[(((Math.floor(nn / 6) * 3 + i) % KINDS.length) + KINDS.length) % KINDS.length];
}
// остановка, после которой в левой руке окажется кинжал (ищем среди ближайших; виды ходят кругом в пятнадцать остановок)
export function knifeStopAt(tk) {
  const s0 = jugStopAt(tk);
  for (let j = 0, s = s0; j < 15; j++, s += JUG.CYC) { const st = { stop: s, start: null }; for (let i = 0; i < 3; i++) { const th = wThing(i, s + REST_DOWN, st); if (th.in === BAL.HAND && kindOf(i, th) === 'кинжал') return s; } }
  return s0;
}

// ── распорядок ведёт W: mode(t) — чем он занят по своему ритму на шаге t (life.js wMode):
// 'каскад' | 'балансирует нож' | 'сидит у огня'. Всё идёт через остановку каскада и его пуск; начатое доводится до конца:
// нож стоит на пальце положенные десять секунд, бросок кости долетает. После пуска счёт снова чистый.
// Первый кадр и скачок шага мира: последние две с половиной минуты проживаются заново — W застают как есть.
const JUG_BACK = 80, DRIVE_LEAD = 9000;                  // после пуска что-то ещё «летит по счёту, а лежит в руке»; сколько проживать заново
export const W_MODES = ['каскад', 'балансирует нож', 'сидит у огня'];
function driveStep(st, want, tk, d) {
  const has = v => v !== null && v !== undefined;
  if (has(st.start) && tk > st.start + JUG_BACK) { st.stop = null; st.start = null; st.mode = 'каскад'; st.balAt = null; st.seated = null; st.tossAt = null; }
  if (has(st.start)) return;                                                          // пуск идёт — доиграет
  if (!has(st.stop)) {                                                                // каскад: пора ли остановиться
    if (want === 'сидит у огня') { st.stop = jugStopAt(tk); st.mode = want; }
    else if (want === 'балансирует нож') { st.stop = knifeStopAt(tk); st.mode = want; }
    return;
  }
  if (st.mode === 'балансирует нож') {
    if (tk < st.stop + REST_DOWN) return;                                             // ещё ловит
    if (!has(st.balAt)) st.balAt = tk;
    if (tk - st.balAt < BAL.HOLD) { st.bal = Math.min(1, st.bal + d / BAL.T); return; }
    if (st.bal > 0) { st.bal = Math.max(0, st.bal - d / BAL.T); return; }
    st.start = jugStartAt(st.stop, tk + REST_BLEND);
  } else if (st.mode === 'сидит у огня' && want === st.mode) {
    if (restOf(st, tk) < 1) return;                                                   // руки ещё не опущены
    if (st.sit < 1) { st.sit = Math.min(1, st.sit + d / SIT_T); return; }
    if (st.hands < 1) { st.hands = Math.min(1, st.hands + d / HANDS_T); if (st.hands >= 1) st.seated = tk; return; }
    if (!(has(st.tossAt) && tk - st.tossAt < TOSS_LEN) && tk - st.seated >= TOSS_FIRST && (!has(st.tossAt) || tk - st.tossAt >= TOSS_T)) st.tossAt = tk;
  } else {
    if (has(st.tossAt) && tk - st.tossAt < TOSS_LEN) return;                          // бросок доводит до конца
    if (st.hands > 0) { st.hands = Math.max(0, st.hands - d / HANDS_T); return; }
    if (st.sit > 0) { st.sit = Math.max(0, st.sit - d / SIT_T); return; }
    st.start = jugStartAt(st.stop, tk + REST_BLEND);
  }
}
export function jugDrive(st, mem, modeAt, tk) {
  if (mem.tkJ === undefined || tk < mem.tkJ || tk - mem.tkJ > 600) {
    Object.assign(st, { stop: null, start: null, mode: 'каскад', sit: 0, hands: 0, seated: null, tossAt: null, bal: 0, balAt: null });
    const t0 = Math.floor(tk) - DRIVE_LEAD;
    for (let t = t0; t < tk; t++) driveStep(st, modeAt(t), t, 1);
    driveStep(st, modeAt(tk), tk, tk - Math.max(t0, Math.ceil(tk) - 1));
  } else driveStep(st, modeAt(tk), tk, tk - mem.tkJ);
  mem.tkJ = tk; mem.key = st.mode;
  return st;
}
// локоть по двум костям: плечо A, кисть T, длины L1 и L2; pole — куда смотрит локоть. Не дотянулась — кисть на пределе
export function elbowOf(A, T, L1, L2, pole) {
  const d = [T[0] - A[0], T[1] - A[1], T[2] - A[2]], len = Math.hypot(d[0], d[1], d[2]) || 1e-6, n = d.map(v => v / len), reach = Math.min(len, (L1 + L2) * 0.995);
  const a = (L1 * L1 - L2 * L2 + reach * reach) / (2 * reach), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), pd = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
  let p = [pole[0] - n[0] * pd, pole[1] - n[1] * pd, pole[2] - n[2] * pd]; const pl = Math.hypot(p[0], p[1], p[2]) || 1; p = p.map(v => v / pl);
  return { E: [A[0] + n[0] * a + p[0] * h, A[1] + n[1] * a + p[1] * h, A[2] + n[2] * a + p[2] * h], C: len > reach ? [A[0] + n[0] * reach, A[1] + n[1] * reach, A[2] + n[2] * reach] : T };
}
const STEEL = { tone: 0.9, code: 0, emis: 0 }, STEEL_D = { tone: 0.6, code: 0, emis: 0 }, IRON = { tone: 0.3, code: 0, emis: 0 };
// оружие каскада формой: ось — по x, остриём (бойком) к +x; рукоять у −x
const WEAPON = {
  кинжал(m) {
    m.push().move(-4.1, 0, 0).lathe([[0, -0.5], [0.5, 0], [0, 0.5]], 5, { smooth: true, ...STEEL_D }).pop();
    m.tube([[-3.7, 0, 0], [-1.2, 0, 0]], 0.34, 5, WOOD);
    m.box(-1.25, -1.55, -0.3, -0.7, 1.55, 0.3, { ...STEEL_D, id: m.id() });
    const a = m.id(), b = m.id();                                                 // клинок: два ската с ребром
    for (const z of [0.24, -0.24]) {
      const f = z > 0 ? [[-0.7, 0, z], [7.4, 0, 0], [-0.7, 0.8, 0]] : [[-0.7, 0, z], [-0.7, 0.8, 0], [7.4, 0, 0]], g = z > 0 ? [[-0.7, 0, z], [-0.7, -0.8, 0], [7.4, 0, 0]] : [[-0.7, 0, z], [7.4, 0, 0], [-0.7, -0.8, 0]];
      m.tri(f[0], f[1], f[2], { ...STEEL, id: a }); m.tri(g[0], g[1], g[2], { ...STEEL_D, id: b });
    }
  },
  топорик(m) {
    m.tube([[-4.2, 0, 0], [4.6, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    const id = m.id();
    for (const z of [0.2, -0.2]) m.poly((z > 0 ? [[2.5, 0.2], [4.5, 0.2], [5.3, 2.9], [1.7, 2.9]] : [[1.7, 2.9], [5.3, 2.9], [4.5, 0.2], [2.5, 0.2]]).map(([x, y]) => [x, y, z]), { ...STEEL, id });
    m.quad([1.7, 2.9, 0.2], [5.3, 2.9, 0.2], [5.3, 2.9, -0.2], [1.7, 2.9, -0.2], { ...STEEL_D, id });
    m.box(2.7, -0.9, -0.3, 4.3, -0.3, 0.3, { ...IRON, id: m.id() });
  },
  серп(m) {
    m.tube([[-4.2, 0, 0], [-0.8, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    m.tube([[-0.8, 0, 0], [0.8, 0.9, 0], [2.6, 2.5, 0], [4.6, 3.0, 0], [6.3, 2.3, 0], [7.2, 0.9, 0]], u => 0.62 - 0.5 * u, 4, { ...STEEL, flat: 0.3 });
  },
  булава(m) {
    m.tube([[-4.2, 0, 0], [3.4, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    m.push().move(4.6, 0, 0).lathe([[0, -1.35], [1.0, -0.9], [1.4, 0], [1.0, 0.9], [0, 1.35]], 6, { smooth: true, ...IRON });
    for (let k = 0; k < 6; k++) { const u = k / 6 * TAU; m.tube([[Math.cos(u) * 1.2, Math.sin(u) * 1.2, 0], [Math.cos(u) * 2.3, Math.sin(u) * 2.3, 0]], w => 0.32 * (1 - w * 0.9), 3, STEEL_D); }
    for (const z of [-1, 1]) m.tube([[0, 0, z * 1.2], [0, 0, z * 2.2]], w => 0.32 * (1 - w * 0.9), 3, STEEL_D);
    m.pop();
  },
  тесак(m) {
    m.tube([[-4.2, 0, 0], [-1.0, 0, 0]], 0.33, 5, { ...WOOD, cap: true });
    const id = m.id(), pts = [[-1, -0.25], [6.1, -0.25], [6.8, 0.9], [6.1, 2.2], [-1, 2.2]];
    m.poly(pts.map(([x, y]) => [x, y, 0.18]), { ...STEEL, id }); m.poly(pts.slice().reverse().map(([x, y]) => [x, y, -0.18]), { ...STEEL_D, id });
    m.quad([-1, 2.2, 0.18], [6.1, 2.2, 0.18], [6.1, 2.2, -0.18], [-1, 2.2, -0.18], { ...IRON, id });
  },
};
const bell = (m, x, y, z, r = 0.6) => m.push().move(x, y, z).lathe([[0, -r], [r, -r * 0.25], [r * 0.85, r * 0.55], [0, r]], 5, { smooth: true, ...BONE }).pop();


// ── W: поза, всё, что на нём висит, и сама фигура ──
// поза на шаге tk: пошатывание (как в игре) и присед в такт каскаду — каждый бросок чуть подгибает колени
function wPose(tk, rest = 0, sit = 0, bal = 0) {
  const still = Math.max(sit, bal), sw = Math.sin(tk * 0.0045) * (1 - 0.65 * still), hip = sw * (1 - sit), sh = -sw * 0.8, hd = Math.sin(tk * 0.0045 - 0.8) * (1 - 0.65 * still);
  // руки опущены — не приседает; сидя — таз у земли, плечи ещё ходят; с ножом на пальце голова чуть запрокинута.
  // Головы W не опускает никогда (слово автора 11.12)
  return { hip, sh, tc: (hip + sh) / 2, hx: sh + hd * 0.6, by: -0.28 * (0.5 - 0.5 * Math.cos(tk / THROW * TAU)) * (1 - rest) - SIT_DROP * sit, bow: -0.2 * bal, sit };
}
// руки на шаге tk: плечо A, локоть B, ладонь C, хват H (точка на рукояти) и оси кисти — в осях фигуры.
// Оси кисти: ax — вдоль рукояти к острию, pn — куда смотрит ладонь (внутрь, к середине), fw — куда идут пальцы (к смотрящему)
function wArms(P, tk, st = null) {
  return [-1, 1].map(d => {
    const J = JUG, hd = wHand(d, tk, st), H = [P.tc + hd.pos[0], hd.pos[1] + P.by, hd.pos[2]], pt = hd.point || 0;
    let ax = J.u(hd.ang);
    const pd = -d * ax[0]; let pn = [-d - ax[0] * pd, -ax[1] * pd, 0]; const pl = Math.hypot(pn[0], pn[1]) || 1; pn = [pn[0] / pl, pn[1] / pl, 0];
    let fw = [0, 0, 1];
    if (pt > 0) {                                                                    // нож на пальце: кисть ребром к груди, пальцы вверх, ладонь к себе
      const to = (v, w) => { const q = v.map((x, k) => x + (w[k] - x) * pt), l = Math.hypot(q[0], q[1], q[2]) || 1; return q.map(x => x / l); };
      ax = to(ax, [-d, 0, 0]); fw = to(fw, [0, 1, 0]); pn = to(pn, [0, 0, -1]);
    }
    const palm = [H[0] - pn[0] * 0.55 - fw[0] * 0.15, H[1] - pn[1] * 0.55 - fw[1] * 0.15, H[2] - pn[2] * 0.55 - fw[2] * 0.15];
    const sh = J.SHO(d), A = [P.tc + sh[0], sh[1] + P.by + 0.3 * Math.max(-1, Math.min(1, (hd.pos[1] - 17.5) / 5)), sh[2]];       // плечо чуть ходит за кистью
    const { E, C } = elbowOf(A, palm, J.L1, J.L2, J.POLE(d));
    const tip = [0, 1, 2].map(k => C[k] + ax[k] * BAL.TIP[0] + fw[k] * BAL.TIP[1]);   // кончик выставленного указательного
    return { dir: d, A, B: E, C, H, ax, pn, fw, curl: hd.curl, ang: hd.ang, hold: hd.hold, ph: hd.ph, point: pt, tilt: hd.tilt || [0, 0], tip };
  });
}
const NECK = 29.5;                                       // где голова W сидит на шее: вокруг этой высоты она наклоняется
const COLLAR_Y = 28;                                     // вокруг этой высоты ворот наклоняется на бегу
const COLLAR_N = 10, DAG_N = 10, HEM_R = 7.6, HEM_SZ = 0.72, HOOD = [[2.3, 29.5], [4.4, 31.2], [5.5, 33.5], [5.7, 38.6], [4.8, 40.8], [2.9, 42.0], [0, 42.6]];
const dagLen = k => 1.6 + hh(k, 4, 2) * 4.6, dagAt = k => -Math.PI / DAG_N + (k + 0.35 + hh(k, 6, 2) * 0.3) / DAG_N * TAU;
const hoodR = y => { for (let k = 0; k < HOOD.length - 1; k++) if (y <= HOOD[k + 1][1]) { const a = HOOD[k], b = HOOD[k + 1]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; };
// ── БЕГ (край мира, edgew.js; слово автора 28.11: «бегает вокруг … по траектории как собачка и резко останавливается») ──
// sim.run = { k, ph, stop }: k — сила бега 0…1 (от четверти — уже бег, без каскада; дальше растут размах и прыжок), ph — фаза шага в
// радианах (2π — два шага; идёт назад — бежит спиной вперёд), stop — встал как вкопанный. Нет sim.run — ни одной перемены.
// Счёт ноги — в осях фигуры от точки под тазом: опора короткая, стопа едет назад ровно с ходом земли (STRIDE — единиц на круг фазы
// при полной силе, edgew.js), остальное — полёт: задняя подбирается пяткой к тазу, колено выносится вперёд, стопа тянется к земле.
const RUN_L1 = 6.6, RUN_L2 = 7.0, ANKLE = 2.0, RUN_IN = 0.25;                                      // бедро, голень; щиколотка над подошвой; с какой силы это уже бег
// [доля круга, z и y щиколотки, стопа (рад; + — на носок), изгиб носка]: ноль доли — середина опоры
const RUN_KEYS = [[-0.12, 6.76, 2.0, -0.12, 0], [-0.05, 1.65, 2.0, 0, 0], [0.05, -5.65, 2.7, 0.22, 0.22], [0.12, -10.76, 4.4, 0.9, 0.75], [0.21, -11.8, 9.2, 1.2, 0.7], [0.32, -8.2, 10.8, 1.3, 0.55],
  [0.44, -0.6, 8.2, 0.85, 0.3], [0.56, 6.0, 7.8, 0.3, 0.1], [0.68, 9.9, 6.8, -0.12, 0.15], [0.78, 8.9, 4.5, -0.3, 0.1], [0.88, 6.76, 2.0, -0.12, 0]];
const RUN_TAN = RUN_KEYS.map((q, i) => [1, 2, 3, 4].map(c => {                                     // наклон в узле: по соседям; на опоре z идёт ровно
  if (c === 1 && (i <= 3 || i === 10)) return -STRIDE;
  const n = RUN_KEYS.length - 1, a = i ? RUN_KEYS[i - 1] : RUN_KEYS[n - 1], b = i < n ? RUN_KEYS[i + 1] : RUN_KEYS[1], fa = i ? a[0] : a[0] - 1, fb = i < n ? b[0] : b[0] + 1;
  return (b[c] - a[c]) / (fb - fa);
}));
// щиколотка и стопа на доле круга f (0 — середина опоры): [z, y, стопа, носок]
export function runFoot(f) {
  f -= Math.floor(f); if (f > 0.88) f -= 1;
  let i = 0; while (i < RUN_KEYS.length - 2 && f >= RUN_KEYS[i + 1][0]) i++;
  const A = RUN_KEYS[i], B = RUN_KEYS[i + 1], h = B[0] - A[0], u = (f - A[0]) / h, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * h, h2 = -2 * u3 + 3 * u2, h3 = (u3 - u2) * h;
  return [0, 1, 2, 3].map(c => h0 * A[c + 1] + h1 * RUN_TAN[i][c] + h2 * B[c + 1] + h3 * RUN_TAN[i + 1][c]);
}
const lerp = (a, b, w) => a + (b - a) * w, lerp3 = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)];
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// что сейчас: { w — насколько это бег, а не каскад, a — размах, ph, dir — вперёд (1) или спиной (−1), e — насколько уже замер } или null
const runAt = (k, ph, halt, way) => (k <= 0 && halt <= 0 ? null : { w: smooth01(k / RUN_IN), a: Math.max(0.22, Math.min(1, k)), ph, dir: way, e: smooth01(halt) });
export function runOf(sim) {
  const r = sim && sim.run; if (!r) return null;
  const h = sim.halt || 0;                                // начал замирать — сила и фаза те, на которых застало
  return runAt(h > 0 ? sim.k0 : r.k || 0, h > 0 ? sim.ph0 : r.ph || 0, h, sim.way ?? 1);
}
// поворот точки q (от опоры o): наклон вперёд a, потом разворот b — как rotY(b).rotX(a) сборщика
const turn3 = (q, o, a, b) => { const x = q[0] - o[0], y = q[1] - o[1], z = q[2] - o[2], ca = Math.cos(a), sa = Math.sin(a), y1 = y * ca - z * sa, z1 = y * sa + z * ca, cb = Math.cos(b), sb = Math.sin(b); return [o[0] + x * cb + z1 * sb, o[1] + y1, o[2] - x * sb + z1 * cb]; };
// ноги в покое — как стоит у костра: башмаки врозь
const standLeg = (side, hip = 0, by = 0) => { const lx = hip + (side < 0 ? -2.6 : 3); return { side, hip: [hip + (side < 0 ? -2.2 : 2.4), 13.8 + by, 0], knee: [lx + side * 0.2, 8.3 + by * 0.5, 0.6 - by * 1.5], ank: [lx, ANKLE, 0.1], out: side * 0.78, fwd: 0.62, al: 0, fl: 0 }; };
// поза бега: P0 — прежняя поза (wPose), r — runOf. Отдаёт ту же позу с добавкой: ноги, наклон камзола, разворот таза, где голова
function runPose(P0, r) {
  if (r.e >= 1) return STAND_P;
  const { w, a, ph, dir } = r, f0 = ph / TAU, lift = Math.pow(a, 0.6), s = -Math.sin(ph + 0.2), q = w * (1 - r.e), bk = Math.max(0, -dir);   // s: +1 — левая нога впереди, −1 — правая; bk — спиной вперёд: вприсядку, нагнувшись к тому, кому говорит
  const o = (1 - w) * (1 - r.e), sway = -0.45 * Math.cos(ph) * q, hip = P0.hip * o + sway, by = P0.by * o + ((0.2 - 2.0 * Math.cos(2 * ph)) * lift - 4.8 * bk) * q;
  const lean = (dir > 0 ? 0.31 * a * dir : 0.42 * bk) * q, tw = -0.34 * s * lift * q, pw = 0.3 * s * lift * q, pl = lean * 0.4;
  const P = { ...P0, hip, by, sh: P0.sh * o + sway * 0.6, bow: P0.bow * o, lean, tw, pw, pl }; P.tc = (P.hip + P.sh) / 2;
  P.piv = [P.tc, 17.2 + by, 0]; P.pel = [hip, 14.6 + by, 0];
  const n = turn3([P0.hx * o + sway * 0.6, NECK + by, 0], P.piv, lean, tw); P.hx = n[0]; P.hb = n[1] - NECK; P.hz = n[2];
  P.legs = [-1, 1].map((side, i) => {
    const [z, y, al, fl] = runFoot(f0 + i * 0.5), from = standLeg(side, P0.hip, P0.by), to = standLeg(side), H = turn3([hip + side * 2.3, 13.8 + by, 0], P.pel, 0, pw), wx = side * 1.75 + hip * 0.4;
    const hipJ = [H[0], H[1], H[2] + side * -s * 0.5 * a], ank = [wx * (1 + 0.9 * bk), ANKLE + (y - ANKLE) * lift, z * a + 3.0 * bk];
    const { E, C: ft } = elbowOf(hipJ, ank, RUN_L1, RUN_L2, [side * 0.12, 0.25, 1]), up = lerp3(from.hip, hipJ, w), kn = lerp3(from.knee, E, w), an = lerp3(from.ank, ft, w), sw = { al: al * lift * w, fl: fl * lift * w };
    const yaw = lerp(Math.atan2(from.out, from.fwd), side * 0.14 + pw * 0.4, w), ya = lerp(yaw, Math.atan2(to.out, to.fwd), r.e);
    return { side, hip: lerp3(up, to.hip, r.e), knee: lerp3(kn, to.knee, r.e), ank: lerp3(an, to.ank, r.e), out: Math.sin(ya), fwd: Math.cos(ya), al: sw.al * (1 - r.e), fl: sw.fl * (1 - r.e) };
  });
  P.run = r; P.s = s * q * lift; P.ph = ph;
  return P;
}
// встал как вкопанный: обе ноги на земле, ни пошатывания, ни приседа
const STAND_P = { hip: 0, sh: 0, tc: 0, hx: 0, by: 0, bow: 0, sit: 0, lean: 0, tw: 0, pw: 0, pl: 0, piv: [0, 17.2, 0], pel: [0, 14.6, 0], hb: 0, hz: 0, s: 0, legs: [standLeg(-1), standLeg(1)], run: { w: 1, a: 1, ph: 0, dir: 1, e: 1 } };
// руки на бегу: согнуты в локте, ходят навстречу ногам — от бедра к груди; встал — по швам, ладонью к ноге
const armAxes = (d, fw, inw) => { const k = inw[0] * fw[0] + inw[1] * fw[1] + inw[2] * fw[2], pn = unit([inw[0] - fw[0] * k, inw[1] - fw[1] * k, inw[2] - fw[2] * k]); return { fw, pn, ax: [d * (pn[1] * fw[2] - pn[2] * fw[1]), d * (pn[2] * fw[0] - pn[0] * fw[2]), d * (pn[0] * fw[1] - pn[1] * fw[0])] }; };
const standArm = d => { const A = [d * 6, 25, 0.4], { E, C: p } = elbowOf(A, [d * 8.7, 11.5, 1.0], JUG.L1, JUG.L2, [0.5 * d, -0.1, -0.9]); return { dir: d, A, B: E, C: p, ...armAxes(d, unit([d * 0.04, -1, 0.06]), [-d, 0, 0]), curl: 0.34, point: 0, tilt: [0, 0], ang: 0, hold: false }; };
const STAND_ARMS = () => STAND_ARMS.is || (STAND_ARMS.is = [-1, 1].map(standArm));
const lift3 = (a, b, w) => { a.E = lerp3(a.E, b.E, w); a.C = lerp3(a.C, b.C, w); };
function runArms(P, old) {
  const r = P.run; if (r.e >= 1) return STAND_ARMS();
  return [-1, 1].map((d, i) => {
    const o = old[i], g = d * P.s, lo = [d * 2.0, -9.8, 2.2], fo = [d * -2.4, -2.6, 8.0], ba = [d * 4.0, -7.6, -6.8], m = [0, 1, 2].map(c => lo[c] + g * (fo[c] - ba[c]) / 2 + g * g * ((fo[c] + ba[c]) / 2 - lo[c]));   // мах: назад — к бедру, вперёд — к груди
    const sh = [P.tc + d * 6, 25 + P.by, 0.4], A0 = turn3(sh, P.piv, P.lean, P.tw), T0 = turn3([sh[0] + m[0], sh[1] + m[1], sh[2] + m[2]], P.piv, P.lean * 0.5, P.tw);
    const A = lerp3(o.A, A0, r.w), T = lerp3(o.C, T0, r.w), pole = [0.7 * d, -0.6, -0.6], one = elbowOf(A, T, JUG.L1, JUG.L2, lerp3(JUG.POLE(d), pole, r.w));
    const up = d < 0 ? Math.max(0, -r.dir) * r.w : 0; if (up > 0) { const o2 = P.ph * 0.5, hi = turn3([sh[0] - 1.5 + 1.6 * Math.cos(o2), sh[1] + 6.2 + 1.6 * Math.sin(o2), sh[2] + 6.4], P.piv, P.lean * 0.6, P.tw * 0.3); lift3(one, elbowOf(A, hi, JUG.L1, JUG.L2, [-1, -0.7, -0.1]), up); }   // спиной вперёд говорит: палец кружит — «ещё кружок»
    const F = armAxes(d, unit(lerp3(o.fw, unit(lerp3([one.C[0] - one.E[0], one.C[1] - one.E[1], one.C[2] - one.E[2]], [0.6, 7, 0.8], up)), r.w)), [-d, 0, 0]), S0 = STAND_ARMS()[i], e = r.e;
    const Q = armAxes(d, unit(lerp3(F.fw, S0.fw, e)), [-d, 0, 0]);
    return { ...o, dir: d, A: lerp3(A, S0.A, e), B: lerp3(one.E, S0.B, e), C: lerp3(one.C, S0.C, e), ...Q, curl: lerp(lerp(o.curl, 0.7 + 0.3 * up, r.w), S0.curl, e), point: Math.max(o.point * (1 - r.w), up * (1 - e)) };
  });
}
// кромка подола в точке u окружности: где колено поднято — подол приподнят бедром
function rimPt(P, u, R = HEM_R, y = 13.0) {
  let up = 0, fz = 0;
  if (y < 14) for (const L of P.legs) { const k = smooth01((L.knee[1] - P.by - 9.2) / 3.4) * (1 - P.run.e) * P.run.w, c = Math.max(0, Math.cos(u - L.side * 0.42)); up += k * c * c * 2.1; fz += k * c * c * 1.5; }
  return turn3([P.hip + Math.sin(u) * R, y + P.by + up, Math.cos(u) * R * HEM_SZ + fz], P.pel, P.pl, P.pw);
}
// корни всего, что висит, на шаге tk при повороте головы head (в осях фигуры)
function wRoots(tk, head, st = null, run = null) {
  let P = wPose(tk, restOf(st, tk), sitOf(st), balOf(st)), arms = run && (run.w >= 1 || run.e >= 1) ? STAND_ARMS() : wArms(P, tk, st);   // бежит или замер — каскад рук не считается
  if (run) { P = runPose(P, run); arms = runArms(P, arms); }
  const c = Math.cos(head), s = Math.sin(head), c2 = Math.cos(head / 2), s2 = Math.sin(head / 2), cb = Math.cos(P.bow), sb = Math.sin(P.bow), hb = run ? P.hb : P.by, hz = run ? P.hz : 0;
  // точка из осей головы: голова наклоняется на шее (NECK), потом поворачивается
  const H = (x, y, z) => { const yb = y - NECK, y2 = yb * cb - z * sb, z2 = yb * sb + z * cb; return [P.hx + x * c + z2 * s, NECK + y2 + hb, -x * s + z2 * c + hz]; };
  const tails = [-1, 1].map(sd => [H(sd * 4.3, 41.9, -1.3), H(sd * 6.5, 43.0, -2.0)]);        // хвосты колпака: из-под обода короны, начало жёсткое
  const collar = [], dags = [];
  for (let k = 0; k < COLLAR_N; k++) { const um = k / COLLAR_N * TAU, x = Math.sin(um) * 8.7 + P.sh - P.hx, z = Math.cos(um) * 8.7 * 0.75, q = [P.hx + x * c2 + z * s2, 24.9 + hb, -x * s2 + z * c2 + hz]; collar.push(run ? turn3(q, [P.hx, COLLAR_Y + hb, hz], P.lean * 0.6, P.tw * 0.5) : q); }
  for (let k = 0; k < DAG_N; k++) { const u = dagAt(k); dags.push(run ? rimPt(P, u) : [P.hip + Math.sin(u) * HEM_R, 13.0 + P.by, Math.cos(u) * HEM_R * HEM_SZ]); }
  const tail = [P.hip + 1.6, 16.6 + P.by, -3.0];
  return { P, arms, tails, collar, dags, elbows: arms.map(a => a.B), tail: run ? turn3(tail, P.pel, P.pl, P.pw) : tail };
}
// руки W сейчас — для проверок
export const wArmsOf = (sim, head = 0) => wRoots(sim.tk, head, sim.jug, runOf(sim)).arms;
// ветер у костра: тянет к востоку порывами; у каждой вещи своя рябь (ph)
const wWind = (tk, ph, a) => {
  const gust = 0.55 + 0.45 * Math.sin(tk * 0.011 + 1.3) * Math.sin(tk * 0.0043 + ph * 0.3);
  a[0] = 26 * gust + 9 * Math.sin(tk * 0.07 + ph * 1.9); a[1] = 3 * Math.sin(tk * 0.05 + ph); a[2] = -7 * gust + 6 * Math.sin(tk * 0.043 + ph * 2.7);
};
// встречный ветер бега: дует оттуда, куда бежит, и полощет ткань; у замершего ветра нет вовсе
const runWind = (r, tk, ph, a) => {
  const q = r.w * (1 - r.e) * r.a, v = q * r.a * r.dir, o = 1 - r.w;
  a[0] = a[0] * o + 64 * q * Math.sin(tk * 0.33 + ph * 1.9); a[1] = a[1] * o + q * (26 + 44 * Math.sin(tk * 0.41 + ph * 2.3)); a[2] = a[2] * o - 330 * v + 36 * q * Math.sin(tk * 0.27 + ph * 1.3);
};
// что на W висит и качается: хвосты колпака, бубенцы ворота на нитках, клинья подола, ленты рукавов, хвост.
// Счёт — в осях фигуры (она стоит на месте): корни ведут тело, голова и руки, цепочки отстают (phys.js)
export function makeWSim() {
  const G = 220;                                         // тяжесть в мерах рисунка: маятник в ладонь качается за секунду
  return {
    tk: null, head: 0, jug: { stop: null, start: null, mode: 'каскад', sit: 0, hands: 0, seated: null, tossAt: null, bal: 0, balAt: null, fire: null },      // jug — остановка и пуск каскада, нож на пальце, посадка у огня (распорядок)
    tails: [-1, 1].map(sd => new Chain(6, k => 2.3 - k * 0.1, { g: G, tip: 3, wind: 0.7, damp: 0.975, bend: 0.5, dir: [sd * 0.35, -0.93, -0.1] })),
    collar: Array.from({ length: COLLAR_N }, () => new Chain(1, 1.3, { g: G, wind: 0.25, damp: 0.985 })),
    dags: Array.from({ length: DAG_N }, (_, k) => new Chain(1, dagLen(k), { g: G, wind: 0.9, damp: 0.96, dir: [Math.sin(dagAt(k)) * 0.3, -0.95, Math.cos(dagAt(k)) * 0.22] })),
    tippets: [-1, 1].map(sd => new Chain(5, 1.7, { g: G, tip: 2.2, wind: 1, damp: 0.94, bend: 0.4, dir: [sd * 0.15, -0.98, -0.1] })),
    tail: new Chain(13, 1.45, { g: G, tip: 2, wind: 1, damp: 0.93, ground: 0.5, bend: 0.6, dir: [0.6, -0.8, -0.05] }),
  };
}
function wStepOnce(sim, tk, head, dt, run = null) {
  const R = wRoots(tk, head, sim.jug, run), P = R.P, c = Math.cos(head), s = Math.sin(head), q = [0, 0, 0], hb = run ? P.hb : P.by, hz = run ? P.hz : 0, sl = run ? Math.sin(P.lean) : 0;
  // голова не пропускает хвосты колпака, камзол с подолом — ленты рукавов
  const headHit = (p, i) => {
    const y = p[i + 1] - hb;
    if (y > 29.5 && y < 42.6) {
      const dx = p[i] - P.hx, dz = p[i + 2] - hz, r = hoodR(y) + 0.9;
      q[0] = dx * c - dz * s; q[2] = dx * s + dz * c;
      if (outOfEllipse(q, 0, 0, 0, r, r * 0.84)) { p[i] = P.hx + q[0] * c + q[2] * s; p[i + 2] = -q[0] * s + q[2] * c + hz; }
    } else if (y > 17 && y <= 29.5) outOfEllipse(p, i, P.tc, sl * (y - 17), 6.6, 4.3);
  };
  const bodyHit = (p, i) => {
    const y = p[i + 1] - P.by;
    if (y > 11.5 && y < 17.5) { const r = 4.4 + (17.3 - Math.max(13, y)) / 4.3 * 3.2 + 0.7; outOfEllipse(p, i, P.hip, 0, r, r * HEM_SZ); }
    else if (y >= 17.5 && y < 28) outOfEllipse(p, i, P.tc, sl * (y - 17), 6.2, 4.1);
  };
  const wind = run ? ph => (j, a) => { wWind(tk, ph + j * 0.4, a); runWind(run, tk, ph + j * 0.7, a); } : ph => (j, a) => wWind(tk, ph + j * 0.4, a);
  // на бегу клинья подола лежат на бёдрах, а не проходят сквозь них
  const legHit = run ? (p, i) => { for (const L of P.legs) { offLimb(p, i, L.hip, L.knee, 2.0); offLimb(p, i, L.knee, L.ank, 1.7); } } : null;
  sim.tails.forEach((ch, k) => ch.step(R.tails[k][1][0], R.tails[k][1][1], R.tails[k][1][2], dt, wind(k * 3), headHit));
  sim.collar.forEach((ch, k) => ch.step(R.collar[k][0], R.collar[k][1], R.collar[k][2], dt, wind(7 + k)));
  sim.dags.forEach((ch, k) => ch.step(R.dags[k][0], R.dags[k][1], R.dags[k][2], dt, wind(20 + k), legHit));
  sim.tippets.forEach((ch, k) => ch.step(R.elbows[k][0], R.elbows[k][1], R.elbows[k][2], dt, wind(40 + k * 5), bodyHit));
  // хвост живой: держится вбок, конец загибает кверху, по нему бежит волна; остальное — тяжесть, пол и трение
  const n = sim.tail.n;
  sim.tail.step(R.tail[0], R.tail[1], R.tail[2], dt, (j, a) => {
    wWind(tk, 60, a); a[0] *= 0.25; a[1] = 0; a[2] *= 0.25;
    a[0] += (j > 2 && j < n - 2 ? 150 : 0) + 70 * Math.sin(tk * 0.05 - j * 0.6) * (j / n);
    a[1] += Math.max(0, (j - (n - 5)) / 5) * 220 * 1.75;
    a[2] += 60 * Math.cos(tk * 0.037 - j * 0.5) * (j / n);
    if (!run) return;
    // на бегу хвост стелется следом, мотается в такт шагу и держит конец кверху; встал — повис
    const w = run.w * (1 - run.e), o = 1 - run.w, t = j / n;
    a[0] = a[0] * o + w * (190 * P.s * t + 60 * Math.sin(tk * 0.21 - j * 0.55) * t); a[1] = a[1] * o + w * (70 + 150 * t * run.a + Math.max(0, (j - (n - 6)) / 6) * 520); a[2] = a[2] * o - w * (run.dir > 0 ? run.dir * (120 + 260 * run.a) * (1 - 0.55 * t) : 150 * (1 - t)) - (run.e >= 1 && j > n - 5 ? 90 : 0);
    if (run.dir < 0) a[0] -= w * run.dir * 210 * t;
  });
}
// наружу из палки a—b толщиной r: подол не проходит сквозь бедро
function offLimb(p, i, a, b, r) {
  const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[i] - a[0]) * vx + (p[i + 1] - a[1]) * vy + (p[i + 2] - a[2]) * vz) / (vx * vx + vy * vy + vz * vz || 1)));
  const dx = p[i] - a[0] - vx * t, dy = p[i + 1] - a[1] - vy * t, dz = p[i + 2] - a[2] - vz * t, d = Math.hypot(dx, dy, dz);
  if (d >= r) return;
  const k = d > 1e-6 ? r / d : 0; if (!k) { p[i + 2] += r; return; }
  p[i] += dx * (k - 1); p[i + 1] += dy * (k - 1); p[i + 2] += dz * (k - 1);
}
// ── встал как вкопанный: за HALT секунд поза и всё, что висит, приходят в покой и дальше не меняются ни на точку ──
const HALT = 0.1, UNHALT = 0.22, CADENCE = 0.15;         // замирает, отмирает (с); шаг фазы за 1/60 с, когда бег восстанавливают по одному кадру
const chainsOf = sim => [...sim.tails, ...sim.collar, ...sim.dags, ...sim.tippets, sim.tail];
const rootsOf = R => [...R.tails.map(t => t[1]), ...R.collar, ...R.dags, ...R.elbows, R.tail];
// как висит у замершего: без ветра, отвесно, хвост концом на земле. Считается раз
const standRest = () => {
  if (standRest.is) return standRest.is;
  const sim = makeWSim(), run = STAND_P.run, L = chainsOf(sim), at = rootsOf(wRoots(0, 0, null, run));
  L.forEach((c, k) => { c.dir = [0, -1, 0]; c.reset(...at[k]); c.damp = 0.8; });
  for (let k = 0; k < 90; k++) wStepOnce(sim, 0, 0, 1 / 60, run);
  return (standRest.is = L.map(c => c.p.slice()));
};
function toRest(sim, tk, head, h) {                       // h — насколько замер, 0…1
  const e = smooth01(h), to = standRest(), L = chainsOf(sim), at = e < 1 ? rootsOf(wRoots(tk, head, sim.jug, runAt(sim.k0, sim.ph0, h, sim.way ?? 1))) : null;
  L.forEach((c, i) => { for (let j = 0; j < c.p.length; j++) c.p[j] = e < 1 ? sim.from[i][j] + (to[i][j] - sim.from[i][j]) * e : to[i][j]; if (at) for (let j = 0; j < 3; j++) c.p[j] = at[i][j]; c.q.set(c.p); });
}
// шаг бега: k и ph — на этот шаг; stop ведёт остановку
function runStepOnce(sim, tk, head, dt, k, ph) {
  const stop = Math.max(0, Math.min(1, sim.run.stop || 0)), h0 = sim.halt || 0;
  if (h0 <= 0) { sim.k0 = k; sim.ph0 = ph; }
  const h = h0 < stop ? Math.min(stop, h0 + dt / HALT) : Math.max(stop, h0 - dt / UNHALT);
  if (h > 0 && h >= h0) { if (h0 <= 0) sim.from = chainsOf(sim).map(c => c.p.slice()); if (h > h0) toRest(sim, tk, head, h); sim.halt = h; return; }
  sim.k0 = k; sim.ph0 = ph; sim.halt = h;                   // бежит или отмирает — с нынешней силой и фазой
  wStepOnce(sim, tk, head, dt, runAt(k, ph, h, sim.way ?? 1));
}
const runs = sim => !!sim.run && ((sim.run.k || 0) > 0 || (sim.run.stop || 0) > 0 || (sim.halt || 0) > 0 || !!(sim.was && sim.was.k > 0));
const noteRun = sim => { sim.was = { k: sim.run.k || 0, ph: sim.run.ph || 0, stop: sim.run.stop || 0 }; };
function settleRun(sim, tk, head, n) {
  const r = sim.run, k = r.k || 0, ph = r.ph || 0, h = Math.max(0, Math.min(1, r.stop || 0)), way = sim.way = sim.way ?? 1;
  sim.k0 = Math.max(k, sim.k0 || 0); sim.ph0 = ph; sim.halt = h;
  if (h < 1) {
    const at = i => runAt(h > 0 ? sim.k0 : k, ph - i * CADENCE * way, 0, way), L = chainsOf(sim), R = rootsOf(wRoots(tk - n, head, sim.jug, at(n)));
    L.forEach((c, i) => c.reset(...R[i]));
    for (let i = n - 1; i >= 0; i--) wStepOnce(sim, tk - i, head, 1 / 60, at(i));
    if (h > 0) sim.from = L.map(c => c.p.slice());
  }
  if (h > 0) toRest(sim, tk, head, h);
  sim.tk = tk; sim.head = head; noteRun(sim);
  return sim;
}
// в покой на шаге tk: последние n шагов проживаются заново — снимок с остановленным шагом показывает честный миг качания
export function settleWSim(sim, tk, head = 0, n = 150) {
  if (runs(sim)) return settleRun(sim, tk, head, Math.min(n, 90));
  const R = wRoots(tk - n, head, sim.jug);
  sim.tails.forEach((ch, k) => ch.reset(...R.tails[k][1])); sim.collar.forEach((ch, k) => ch.reset(...R.collar[k]));
  sim.dags.forEach((ch, k) => ch.reset(...R.dags[k])); sim.tippets.forEach((ch, k) => ch.reset(...R.elbows[k])); sim.tail.reset(...R.tail);
  for (let k = n - 1; k >= 0; k--) wStepOnce(sim, tk - k, head, 1 / 60);
  sim.tk = tk; sim.head = head;
  return sim;
}
// довести до шага tk (в кадре — раз в кадр): длинный кадр дробится; скачок шага — заново в покой
export function stepWSim(sim, tk, head = 0) {
  const d = tk - (sim.tk === null ? NaN : sim.tk);
  if (runs(sim)) return stepRun(sim, tk, head, d);
  if (d === 0 && head === sim.head) return sim;
  if (!(d > 0) || d > 20) return settleWSim(sim, tk, head);
  const n = Math.max(1, Math.min(8, Math.round(d))), h0 = sim.head, t0 = sim.tk;
  for (let k = 1; k <= n; k++) wStepOnce(sim, t0 + d * k / n, h0 + (head - h0) * k / n, d / n / 60);
  sim.tk = tk; sim.head = head;
  return sim;
}

// то же на бегу: сила и фаза между кадрами идут ровно. Шаг мира стоит (снимок с ?tk=), а бег идёт — считается как один шаг
function stepRun(sim, tk, head, d) {
  const r = sim.run, w = sim.was, k1 = r.k || 0, p1 = r.ph || 0;
  if (!w || !(d >= 0) || d > 20) return settleRun(sim, tk, head, 90);
  if (d === 0 && head === sim.head && w.k === k1 && w.ph === p1 && (sim.halt || 0) === Math.max(0, Math.min(1, r.stop || 0))) return sim;
  const D = d || 1, n = Math.max(1, Math.min(8, Math.round(D))), h0 = sim.head, t0 = sim.tk, dp = p1 - w.ph;
  if (Math.abs(dp) > 1e-6) sim.way = (sim.way ?? 1) + (Math.sign(dp) - (sim.way ?? 1)) * (1 - Math.exp(-D / 60 / 0.1));
  for (let k = 1; k <= n; k++) runStepOnce(sim, t0 + d * k / n, h0 + (head - h0) * k / n, D / n / 60, w.k + (k1 - w.k) * k / n, w.ph + dp * k / n);
  sim.tk = tk; sim.head = head; noteRun(sim);
  return sim;
}

// зубец короны: ромб в основании (широкий вдоль обода, тонкий поперёк), сходится к острию
function spike(m, base, tip, tan, rad, w, th, ink) {
  const L = [base[0] - tan[0] * w, base[1], base[2] - tan[2] * w], Rr = [base[0] + tan[0] * w, base[1], base[2] + tan[2] * w];
  const F = [base[0] + rad[0] * th, base[1], base[2] + rad[2] * th], Bk = [base[0] - rad[0] * th, base[1], base[2] - rad[2] * th], o = { ...ink, id: m.id() };
  m.tri(L, F, tip, o); m.tri(F, Rr, tip, o); m.tri(Rr, Bk, tip, { ...o, tone: o.tone * 0.7 }); m.tri(Bk, L, tip, { ...o, tone: o.tone * 0.7 });
}

// камзол бега: наклон вперёд и разворот плеч — те же числа, что у turn3(…, P.piv, P.lean, P.tw)
const lean3 = (m, P) => m.move(...P.piv).rotY(P.tw).rotX(P.lean).move(-P.piv[0], -P.piv[1], -P.piv[2]);
// ноги бега: башмак — той же ломаной, что стоя, но стопа поднимается на носок, а носок гнётся от подушечки
const SHOE = [[-1.9, 0.95], [1.5, 1.1], [5, 1.0], [7.2, 1.25], [8.5, 2.3], [9.2, 3.8], [8.8, 5.0]];
function runLegs(m, P, shoe, leg) {
  P.legs.forEach((L, i) => {
    const ca = Math.cos(L.al), sa = Math.sin(L.al), cf = Math.cos(L.fl), sf = Math.sin(L.fl);
    const at = (t, y) => { let u = t, v = y - ANKLE; if (t > 3) { const a = u - 3, b = v + 1; u = 3 + a * cf - b * sf; v = -1 + a * sf + b * cf; } const f = u * ca + v * sa, h = v * ca - u * sa; return [L.ank[0] + L.out * f, L.ank[1] + h, L.ank[2] + 0.1 + L.fwd * f]; };
    m.tube(SHOE.map(q => at(q[0], q[1])), u => 1.38 - 1.1 * Math.pow(u, 1.3), 5, { ...shoe[i], flat: 0.8, cap: true });
    const b = at(8.6, 5.7); bell(m, b[0], b[1], b[2], 0.6);
    const d = [L.knee[0] - L.ank[0], L.knee[1] - L.ank[1], L.knee[2] - L.ank[2]], q = P.run.w * (1 - P.run.e);              // отворот — вдоль голени
    m.push().move(L.ank[0], L.ank[1], L.ank[2] + 0.1).rotX(Math.atan2(d[2], d[1]) * q).rotZ(-Math.atan2(d[0], Math.hypot(d[1], d[2])) * q).lathe([[1.25, 0.4], [2.1, 1.9]], 6, { ...shoe[i], sz: 1 }).pop();
    m.tube([L.ank, L.knee, L.hip], u => 1.15 + 0.35 * u, 6, leg[i]);
  });
}
// оружие за поясом: рукояти над поясом, клинки вниз, поверх подола
const BELT = [['кинжал', -2.9, 0.5], ['тесак', -0.7, 0.05], ['серп', 3.1, -0.42]];
function runBelt(m, P, k) {
  m.push(); lean3(m, P); m.move(P.tc, P.by, 0);
  for (const [kind, x, a] of BELT) { m.push().move(x, 18.4, -3.7).rotX(0.34).rotZ(-Math.PI / 2 + a).scale(k); WEAPON[kind](m); m.pop(); }
  m.pop();
}

// фигура в своих осях: ноги на земле в начале, лицом по +z; head — поворот головы (тело стоит как стоит);
// sim — её цепочки (makeWSim, stepWSim); без них — честный покой на шаге tk. Высоты — с рисунка: земля — ноль, голова — 29…42
export function buildW(m, tk, head = 0, sim = null) {
  if (!sim) sim = settleWSim(makeWSim(), tk, head);
  const run = runOf(sim), R = wRoots(tk, head, sim.jug, run), { hip, sh, tc, hx, by, bow } = R.P;
  const DKN = { ...NIGHT, tone: 0.07 }, GREY = { tone: 0.5, code: 0, emis: 0.2 };          // серая нога серой и остаётся — в тени не чернеет
  // башмаки с длинными загнутыми носами и бубенцами: левый (для смотрящего) — киноварь, правый — ночь
  const sit = R.P.sit, st = sim.jug, FOOT_Z = 7.6 * sit;                                     // сидя — ступни впереди, колени кверху
  if (run) runLegs(m, R.P, [RED, DKN], [GREY, DKN]);
  else for (const [side, lx, ink] of [[-1, hip - 2.6 - 0.9 * sit, RED], [1, hip + 3 + 0.9 * sit, DKN]]) {
    const dx = side * 0.78, dz = 0.62, Pp = (t, y) => [lx + dx * t, y, 0.2 + FOOT_Z + dz * t];
    m.tube([Pp(-1.9, 0.95), Pp(1.5, 1.1), Pp(5, 1.0), Pp(7.2, 1.25), Pp(8.5, 2.3), Pp(9.2, 3.8), Pp(8.8, 5.0)], u => 1.38 - 1.1 * Math.pow(u, 1.3), 5, { ...ink, flat: 0.8, cap: true });
    const b = Pp(8.6, 5.7); bell(m, b[0], b[1], b[2], 0.6);
    m.push().move(lx, 0, 0.2 + FOOT_Z).lathe([[1.25, 2.4], [2.1, 3.9]], 6, { ...ink, sz: 1 }).pop();      // отворот у щиколотки
  }
  // ноги: трико без узора — левая серая, правая чёрная (слово автора 11.12: «штаны без ромбов, просто серо-чёрные»); колени ходят с приседом
  // (стоя колено чуть ходит с приседом каскада; сидя — колено вверху перед грудью, бедро идёт к нему от таза у земли)
  if (!run) { const sq = by + SIT_DROP * sit, mixk = (a, b2) => a + (b2 - a) * sit;
    for (const [lx, hx2, ink] of [[hip - 2.6 - 0.9 * sit, hip - 2.2, GREY], [hip + 3 + 0.9 * sit, hip + 2.4, DKN]]) {
      const knee = [mixk(lx + Math.sign(lx - hip) * 0.2, lx * 1.12), mixk(8.3 + sq * 0.5, SIT.KNEE[1]), mixk(0.6 - sq * 1.5, SIT.KNEE[2])];
      m.tube([[lx, 2.0, 0.1 + FOOT_Z], knee, [hx2, 13.8 + by, 0]], u => 1.15 + 0.35 * u, 6, ink);
    } }
  // хвост с лезвием — цепочкой: свисает из-за спины, ложится на землю, конец держит кверху
  {
    const pts = sim.tail.points(), a = pts[pts.length - 2], e = pts[pts.length - 1];
    m.tube(pts, u => 0.8 - 0.42 * u, 4, { tone: 0.16, code: 0, emis: 0 });
    let d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; const dl = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / dl, d[1] / dl, d[2] / dl];
    const sl = Math.hypot(d[0], d[1]), w = sl < 0.05 ? [1, 0, 0] : [d[1] / sl, -d[0] / sl, 0];
    const at = (f, g) => [e[0] + d[0] * f + w[0] * g, e[1] + d[1] * f + w[1] * g, e[2] + d[2] * f + w[2] * g], id = m.id();
    m.tri(at(-0.5, 0), at(1.4, 1.5), at(4.6, 0), { ...STEEL, id }); m.tri(at(-0.5, 0), at(4.6, 0), at(1.4, -1.5), { ...STEEL_D, id });
  }
  // подол: колоколом, клинья накрест; край рваный — клинья разной длины висят и качаются, на длинных бубенцы
  {
    const n = DAG_N, ph = -Math.PI / n, ink = k => (k % 2 ? RED : DKN);
    if (run) for (const [r0, y0, r1, y1] of [[HEM_R, 13.0, 5.6, 15.3], [5.6, 15.3, 4.4, 17.3]]) for (let k = 0; k < n; k++) { const a = ph + k / n * TAU, b = ph + (k + 1) / n * TAU; m.quad(rimPt(R.P, a, r0, y0), rimPt(R.P, b, r0, y0), rimPt(R.P, b, r1, y1), rimPt(R.P, a, r1, y1), ink(k)); }
    else m.push().move(hip, by, 0).lathe([[HEM_R, 13.0], [5.6, 15.3], [4.4, 17.3]], n, { sz: HEM_SZ, ph, inks: k => ink(k) }).pop();
    for (let k = 0; k < n; k++) {
      const u0 = ph + k / n * TAU, u1 = ph + (k + 1) / n * TAU, tip = sim.dags[k].point(1); if (tip[1] < 0.35) tip[1] = 0.35;
      if (run) m.tri(rimPt(R.P, u0), tip, rimPt(R.P, u1), ink(k));
      else m.tri([hip + Math.sin(u0) * HEM_R, 13 + by, Math.cos(u0) * HEM_R * HEM_SZ], tip, [hip + Math.sin(u1) * HEM_R, 13 + by, Math.cos(u1) * HEM_R * HEM_SZ], ink(k));
      if (dagLen(k) > 3.6) bell(m, tip[0], tip[1] - 0.5, tip[2], 0.5);
    }
  }
  // камзол: гладкий, ночь, к талии уже; три пуговицы костью; пояс с пряжкой
  m.push(); if (run) lean3(m, R.P); m.move(tc, by, 0);
  m.lathe([[4.3, 17.2], [4.4, 19], [5.3, 22.5], [5.6, 25.2], [4.4, 26.6]], 8, { smooth: true, sz: 0.62, cap: 'u', ...DKN, tone: 0.06 });
  m.lathe([[4.6, 16.9], [4.6, 18.1]], 8, { smooth: true, sz: 0.64, ...DARK });
  m.box(-0.65, 17.0, 2.95, 0.65, 18.0, 3.15, { ...BONE_D, id: m.id() });
  for (const [y, z] of [[24.9, 3.5], [22.9, 3.36], [20.9, 3.05]]) m.box(-0.38, y - 0.38, z, 0.38, y + 0.38, z + 0.14, { ...BONE, id: m.id() });
  m.pop();
  if (run) m.tube([turn3([tc, 25.4 + by, 0], R.P.piv, R.P.lean, R.P.tw), [hx, NECK + 1.2 + R.P.hb, R.P.hz]], 1.75, 6, { ...DKN, tone: 0.06 });
  // руки: две кости (плечо и предплечье — рукавами накрест), у плеча буф, манжета и перчатка — костью; пальцы
  // смыкаются на рукояти и раскрываются веером; от локтя — лента рукава с бубенцом: рука бросает — лента отстаёт
  R.arms.forEach(({ dir, A, B, C: Cc, ax, pn, fw, curl, point }, ai) => {
    const ink = dir < 0 ? RED : DKN, lp = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t, a[2] + (b2[2] - a[2]) * t];
    m.tube([A, B], u => 1.3 - 0.32 * u, 6, ink); m.tube([B, lp(B, Cc, 0.8)], u => 0.98 - 0.22 * u, 6, ink);
    m.push().move(B[0], B[1], B[2]).lathe([[0, -0.95], [0.8, -0.5], [0.98, 0], [0.8, 0.5], [0, 0.95]], 5, { smooth: true, ...ink }).pop();   // локоть
    m.tube([lp(B, Cc, 0.74), lp(B, Cc, 0.93)], 0.98, 5, BONE);                                                                          // манжета
    const V = (a, f, n) => [Cc[0] + ax[0] * a + fw[0] * f + pn[0] * n, Cc[1] + ax[1] * a + fw[1] * f + pn[1] * n, Cc[2] + ax[2] * a + fw[2] * f + pn[2] * n], gid = m.id();
    m.tube([V(-0.8, 0, 0), V(0.8, 0, 0)], 0.64, 5, { ...BONE, id: gid, cap: true });                                                    // ладонь — вдоль рукояти
    for (let f = 0; f < 4; f++) {                                                                                                       // пальцы: мизинец … указательный
      const t = f - 1.5, a0 = t * 0.42, mix = (o, c) => o + (c - o) * curl, len = 1 - Math.abs(t) * 0.1;
      // нож на пальце: указательный (последний) выставлен прямо — по нему и стоит остриё
      const up = f === 3 ? point : 0, sx = (v, w) => v + (w - v) * up;
      m.tube([V(a0, 0.5, 0),
        V(sx(a0 + mix(0.35 + t * 0.12, 0), a0), sx(0.5 + mix(0.75, 0.45) * len, 1.5), sx(mix(0, 0.35), 0)),
        V(sx(a0 + mix(0.8 + t * 0.28, 0), a0), sx(0.5 + mix(1.35, 0.3) * len, 2.5), sx(mix(0.05, 1.05), 0)),
        V(sx(a0 + mix(1.25 + t * 0.42, 0), a0), sx(0.5 + mix(1.8, -0.35) * len, BAL.TIP[1]), sx(mix(0.15, 1.1), 0))], run && up ? u => 0.4 - 0.12 * u : u => 0.25 - 0.11 * u, 3, { ...BONE, id: gid, cap: true });
    }
    { const mix = (o, c) => o + (c - o) * curl;                                                                                         // большой — с другой стороны рукояти
      m.tube([V(0.85, -0.15, 0.1), V(0.85 + mix(0.5, 0), mix(-0.15, -0.25), mix(0.8, 0.85)), V(0.85 + mix(1.0, -0.25), mix(-0.1, 0.4), mix(1.3, 1.2))], u => 0.27 - 0.1 * u, 3, { ...BONE, id: gid, cap: true }); }
    m.push().move(A[0] - dir * 0.3, A[1] + 0.6, A[2] - 0.4).lathe([[0, -1.7], [1.6, -0.9], [2.0, 0], [1.6, 0.9], [0, 1.7]], 6, { smooth: true, ...ink }).pop();   // буф
    const tp = sim.tippets[ai].points(), te = tp[tp.length - 1];
    m.tube(tp, u => 0.95 - 0.6 * u, 4, { ...ink, flat: 0.4 });
    bell(m, te[0], te[1] - 0.45, te[2], 0.5);
  });
  // ── голова: поворачивается на шее, тело стоит ──
  m.push(); if (run) m.move(hx, R.P.hb + NECK, R.P.hz); else m.move(hx, by + NECK, 0);
  m.rotY(head).rotX(bow).move(0, -NECK, 0);
  // ворот зубцами — на плечах, поворачивается с головой вполовину
  m.push().rotY(-head * 0.5); if (run) m.move(0, COLLAR_Y, 0).rotY(R.P.tw * 0.5).rotX(R.P.lean * 0.6).move(0, -COLLAR_Y, 0); else m.move(sh - hx, 0, 0);
  for (let k = 0; k < COLLAR_N; k++) {
    const u0 = (k - 0.5) / COLLAR_N * TAU, u1 = (k + 0.5) / COLLAR_N * TAU, um = k / COLLAR_N * TAU, Pt = (u, r, y) => [Math.sin(u) * r, y, Math.cos(u) * r * 0.75];
    m.tri(Pt(u0, 2.5, 28.7), Pt(um, 8.7, 24.9), Pt(u1, 2.5, 28.7), k % 2 ? RED : { ...BONE, emis: 0.4 });
  }
  m.pop();
  // капюшон накрест — левая половина киноварь, правая ночь
  m.lathe([[2.3, 29.5], [4.4, 31.2], [5.5, 33.5], [5.7, 38.6], [4.8, 40.8], [2.9, 42.0], [0, 42.6]], 8, { smooth: true, sz: 0.84, inks: k => (k >= 4 ? RED : DKN) });
  {
    // лицо белое, при любом свете; по форме — череп: скулы, челюсть клином
    const zf = 4.95, zb = 3.4, id = m.id();
    const face = [[-3.3, 39.2], [-4.0, 36.6], [-3.7, 34.3], [-2.9, 32.5], [-2.2, 30.7], [0, 29.8], [2.2, 30.7], [2.9, 32.5], [3.7, 34.3], [4.0, 36.6], [3.3, 39.2]];
    m.poly(face.map(([x, y]) => [x, y, zf]), { tone: 1, code: C.BONE, emis: 0, id });
    for (let k = 0; k < face.length; k++) { const a = face[k], b = face[(k + 1) % face.length]; m.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], [a[0], a[1], zf], { ...(a[0] + b[0] < 0 ? RED : DKN), id: m.id() }); }   // кромка маски — краской капюшона: со спины лица не видно
    const F = (x, y) => zf + 0.07, G = (x, y) => zf + 0.13, N = { ...NIGHT, id }, Rd = { ...RED_S, id };
    m.box(-3.9, 39.2, zb, 3.9, 40.0, zf + 0.35, { ...NIGHT, id: m.id() });                       // поля тенью по лбу
    spot(m, disc(-1.95, 36.5, 1.5, 1.45, 8), F, N);                                               // левая глазница
    spot(m, [[-2.15, 35.3], [-1.75, 35.3], [-1.75, 37.8], [-2.15, 37.8]], G, Rd); spot(m, [[-2.7, 36.85], [-1.2, 36.85], [-1.2, 37.25], [-2.7, 37.25]], G, Rd);   // крест — латинский, длинной ногой
    if (tk % 900 < 6 && !(run && run.e > 0)) spot(m, [[0.6, 36.3], [3.2, 36.3], [3.2, 36.7], [0.6, 36.7]], F, N);        // моргает редко, если смотреть долго
    else { spot(m, disc(1.95, 36.5, 1.5, 1.45, 8), F, N); spot(m, disc(2.25, 36.3, 0.36, 0.36, 5), G, Rd); }   // правый глаз — чёрный с красной искрой
    spot(m, [[-0.55, 34.0], [0.55, 34.0], [0, 35.3]], F, N);                                      // нос
    // улыбка — форма: красная губа дугой, под ней зубы в ряд, нижняя губа
    const smile = [[-3.25, 34.4], [-2.3, 33.3], [-1.2, 32.75], [0, 32.55], [1.2, 32.75], [2.3, 33.3], [3.25, 34.4]], ys = x => { for (let k = 0; k < smile.length - 1; k++) if (x <= smile[k + 1][0]) { const a = smile[k], b = smile[k + 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 34.4; };
    for (let k = 0; k < smile.length - 1; k++) { const a = smile[k], b = smile[k + 1]; spot(m, [[a[0], a[1] - 0.26], [b[0], b[1] - 0.26], [b[0], b[1] + 0.26], [a[0], a[1] + 0.26]], G, Rd); }
    for (const x of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) spot(m, [[x - 0.08, ys(x) - 1.25], [x + 0.08, ys(x) - 1.25], [x + 0.08, ys(x) - 0.28], [x - 0.08, ys(x) - 0.28]], F, N);
    const lip = [[-2.5, 32.0], [-1.3, 31.3], [0, 31.1], [1.3, 31.3], [2.5, 32.0]];
    for (let k = 0; k < lip.length - 1; k++) { const a = lip[k], b = lip[k + 1]; spot(m, [[a[0], a[1] - 0.2], [b[0], b[1] - 0.2], [b[0], b[1] + 0.2], [a[0], a[1] + 0.2]], G, Rd); }
  }
  // корона — старая, мятая, сидит набекрень поверх капюшона (слово автора 11.12: «колпак типа винтажной старой короны»):
  // обод в заплатах, пять зубцов с шишками — один погнут, один обломан; камни — тёмные гнёзда, спереди — киноварь
  m.push().move(0.25, 40.6, -0.1).rotZ(-0.12).rotX(0.05);
  {
    const CR = 5.0, CZ = 0.9, n = 10, METAL = k => T(0.5 + hh(k, 3, 9) * 0.28);
    m.lathe([[CR - 0.25, 0], [CR, 0.45], [CR, 2.0], [CR - 0.2, 2.5]], n, { sz: CZ, inks: (k, j) => METAL(k + j * 3) });
    m.lathe([[CR - 0.6, 2.5], [CR - 0.6, 0.2]], n, { sz: CZ, inks: () => ({ ...NIGHT, tone: 0.05 }) });                 // нутро обода — тёмное
    { const id = m.id(), A = m.ring(n, 2.5, CR - 0.2, (CR - 0.2) * CZ), B = m.ring(n, 2.5, CR - 0.6, (CR - 0.6) * CZ); for (let k = 0; k < n; k++) m.quad(A[k], A[(k + 1) % n], B[(k + 1) % n], B[k], { ...METAL(k + 20), id }); }
    for (let k = 0; k < 5; k++) {
      const u = k / 5 * TAU, sx = Math.sin(u), cz = Math.cos(u), rad = [sx, 0, cz * CZ], tan = [cz, 0, -sx * CZ], base = [sx * (CR - 0.1), 2.4, cz * (CR - 0.1) * CZ];
      const broken = k === 3, bent = k === 1, h = broken ? 1.5 : 3.6 + hh(k, 2, 5) * 0.5, out = bent ? 2.1 : 0.3;
      const tip = [base[0] + sx * out + (broken ? cz * 0.5 : 0), 2.4 + h * (bent ? 0.7 : 1), base[2] + cz * out * CZ - (broken ? sx * 0.5 : 0)];
      spike(m, base, tip, tan, rad, broken ? 0.85 : 1.05, 0.32, METAL(k + 7));
      if (!broken) m.push().move(tip[0], tip[1] + 0.3, tip[2]).lathe([[0, -0.55], [0.55, 0], [0, 0.55]], 5, { smooth: true, ...BONE }).pop();
      // камень в гнезде под зубцом
      const gx = sx * (CR + 0.07), gz = cz * (CR + 0.07) * CZ;
      m.quad([gx - tan[0] * 0.6, 1.2, gz - tan[2] * 0.6], [gx, 0.55, gz], [gx + tan[0] * 0.6, 1.2, gz + tan[2] * 0.6], [gx, 1.85, gz], { ...(k === 0 ? RED_S : NIGHT), id: m.id() });
    }
    for (let k = 0; k < 5; k++) {                                                                 // между зубцами — низкие зубчики
      const u = (k + 0.5) / 5 * TAU, sx = Math.sin(u), cz = Math.cos(u), base = [sx * (CR - 0.1), 2.4, cz * (CR - 0.1) * CZ];
      spike(m, base, [base[0] + sx * 0.15, 3.7, base[2] + cz * 0.15 * CZ], [cz, 0, -sx * CZ], [sx, 0, cz * CZ], 0.75, 0.28, METAL(k + 13));
    }
    m.quad([-2.4, 0.5, CR * CZ * 0.8 + 0.5], [-2.1, 0.5, CR * CZ * 0.8 + 0.62], [-1.5, 2.3, CR * CZ * 0.86 + 0.4], [-1.8, 2.3, CR * CZ * 0.86 + 0.3], { ...NIGHT, id: m.id() });   // трещина по ободу
  }
  m.pop();
  m.pop();
  // вне головы, в осях фигуры: бубенцы ворота на нитках и хвосты колпака из-под короны — левый киноварь, правый ночь
  for (let k = 0; k < COLLAR_N; k++) { const b = sim.collar[k].point(1); bell(m, b[0], b[1], b[2], 0.42); }
  sim.tails.forEach((ch, i) => {
    const pts = [R.tails[i][0], ...ch.points()], e = pts[pts.length - 1];
    m.tube(pts, u => 1.2 - 0.82 * u, 5, { ...(i ? DKN : RED), cap: true });
    bell(m, e[0], e[1] - 0.7, e[2], 0.8);
  });
  // каскад: три вещи накрест из руки в руку (wThing): летит — одной тяжестью, вертится вокруг своей середины;
  // в руке — лежит рукоятью в хвате и идёт с кистью; с остановки две в одном кулаке — веером. Нож на пальце стоит
  // остриём на кончике указательного и клонится, как маятник; у огня оружие стоит воткнутым в землю у бёдер
  const belt = run ? Math.max(run.w, run.e) : 0;             // на бегу каскада нет: три вещи — за поясом, за спиной
  if (belt > 0) runBelt(m, R.P, belt);
  if (belt < 1) { const inHand = { '-1': 0, '1': 0 }, things = [0, 1, 2].map(i => wThing(i, tk, st)).map((th, i) => ({ th, i })).sort((a, b2) => (b2.th.first ? 1 : 0) - (a.th.first ? 1 : 0));
    const stuck = planted(st);
    for (const { th, i } of things) {
      const kind = kindOf(i, th);
      if (th.in) {
        const arm = R.arms[th.in < 0 ? 0 : 1], n = inHand[th.in]++;
        if (stuck) {                                                                   // в земле: там, где кулак его оставил
          const ang = REST.ang(th.in) - th.in * n * 0.4, q = JUG.u(ang), g = REST.pos(th.in);
          m.push().move(g[0] + q[0] * JUG.GRIP, PLANT_Y + q[1] * JUG.GRIP, g[2] + n * 0.5).rotZ(ang);
        } else if (arm.point > 0 && n === 0) {                                         // на пальце: остриё на кончике, рукоять кверху
          const [tx, tz] = arm.tilt, al = Math.hypot(Math.sin(tx), 1, Math.sin(tz)), axis = [Math.sin(tx) / al, 1 / al, Math.sin(tz) / al], w = arm.point, q = JUG.u(arm.ang);
          const grip = [arm.H[0] + q[0] * JUG.GRIP, arm.H[1] + q[1] * JUG.GRIP, arm.H[2]], stand = [0, 1, 2].map(k => arm.tip[k] + axis[k] * BAL.LEN);
          let a0 = arm.ang % TAU; if (a0 < 0) a0 += TAU;                                // переворот — короткой дорогой: остриём вниз
          m.push().move(grip[0] + (stand[0] - grip[0]) * w, grip[1] + (stand[1] - grip[1]) * w, grip[2] + (stand[2] - grip[2]) * w).rotX(tz * w).rotZ(a0 + (1.5 * Math.PI - tx - a0) * w);
        } else { const ang = arm.ang - th.in * n * 0.4, q = JUG.u(ang); m.push().move(arm.H[0] + q[0] * JUG.GRIP, arm.H[1] + q[1] * JUG.GRIP, arm.H[2] + n * 0.5).rotZ(ang); }
      } else m.push().move(tc + th.mid[0], th.mid[1] + by, th.mid[2] + (i - 1) * 0.12).rotZ(th.ang);
      if (belt) m.scale(1 - belt);
      (WEAPON[kind] || WEAPON['кинжал'])(m);
      m.pop();
    }
  }
  // кость — в руке и в полёте к огню (у огня, «подкладывают по кости»)
  if (st && st.fire && st.tossAt !== null && st.tossAt !== undefined) {
    const bn = tossBone(tk - st.tossAt, st.fire);
    if (bn) { m.push().move(bn.pos[0], bn.pos[1], bn.pos[2]).rotY(0.4).rotZ(bn.ang); bone(m); m.pop(); }
  }
  return m;
}

// кость (берцовая, в ладонь с лишним): ось по x; и кучка таких у места W — их он подкидывает в огонь
function bone(m, L = 2.4) {
  const id = m.id();
  m.tube([[-L, 0, 0], [L, 0, 0]], 0.38, 4, { ...BONE, id });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * L, 0, sz * 0.36).lathe([[0, -0.44], [0.46, 0], [0, 0.44]], 4, { smooth: true, ...BONE, id }).pop();
}
// кучка костей: стоит в мире на своём месте (не в осях фигуры: W поворачивается к огню, кости лежат)
export function buildBonePile(m) {
  for (const [x, y, z, ry, rz] of [[0, 0.4, 0, 0.3, 0.05], [0.9, 0.45, 1.1, 1.5, -0.08], [-1.0, 0.4, 0.9, -0.7, 0.1], [0.2, 1.0, 0.5, 2.3, 0.25], [-0.5, 0.42, -1.2, 0.9, 0]]) { m.push().move(x, y, z).rotY(ry).rotZ(rz); bone(m); m.pop(); }
  return m;
}

// ── БРЕВНО У КОСТРА: комлем к огню (справа), сверху кора стёрта до гладкого — там сидят ──
export function buildLog(m) {
  const id = m.id();
  m.tube([[-15, 2.9, 0], [-5, 3.1, 0], [6, 3.4, 0], [15, 3.8, 0]], u => 2.9 + 0.9 * u, 8, { tone: 0.13, code: 0, emis: 0, id });
  m.poly(m.ring(8, 0, 2.9, 2.9).map(([x, , z]) => [-15, 2.9 + z, x]), { ...BONE_D, id: m.id() });        // спил: к свету
  m.poly(m.ring(8, 0, 3.8, 3.8).map(([x, , z]) => [15, 3.8 + z, -x]), { ...ASH, id: m.id() });           // комель
  m.quad([-13, 5.85, 1.1], [13, 7.55, 1.4], [13, 7.55, -1.4], [-13, 5.85, -1.1], { tone: 0.62, code: 0, emis: 0, id });   // стёрто до гладкого
  return m;
}

// ── КОСТЁР ПОМЕНЬШЕ — свой, у самой кромки огня края (игра: world/jesterFire.js drawCampfire): обугленное пятно,
// две головни накрест и три языка — низ свечой, верх киноварью, средний выше. Языки дышат и клонятся по tk ──
export function buildSmallFire(m, tk) {
  m.lathe([[8, 0.05], [7, 0.55], [0, 0.7]], 9, { ...SOOT, sz: 0.7, id: m.id() });
  m.tube([[-6, 1.0, 1.4], [5.6, 1.5, -1.5]], 0.85, 5, { ...WOOD, cap: true });
  m.tube([[-5, 1.1, -1.7], [6, 1.7, 1.6]], 0.8, 5, { ...SOOT, cap: true });
  const lean = Math.sin(tk * 0.004) * 0.9 + Math.sin(tk * 0.011) * 0.4, lo = m.id(), hi = m.id();
  for (let k = 0; k < 3; k++) {
    const H = 7 + (k === 1 ? 4 : 0) + Math.sin(tk * 0.21 + k * 2) * 1.5, x0 = -3 + k * 3, z0 = (k - 1) * 0.5, J = 6, N = 5;
    let prev = null;
    for (let j = 0; j <= J; j++) {
      const u = j / J, r = j === J ? 0.06 : 1.6 * Math.pow(1 - u, 0.8) + 0.15, cx = x0 + lean * u * u + Math.sin(tk * 0.07 + k * 1.9 + u * 3) * 0.35 * u, ring = [];
      for (let q = 0; q < N; q++) { const an = q / N * TAU + k; ring.push([cx + Math.sin(an) * r, 0.9 + u * H, z0 + Math.cos(an) * r * 0.8]); }
      if (prev) for (let q = 0; q < N; q++) { const q2 = (q + 1) % N; m.quad(prev[q], prev[q2], ring[q2], ring[q], u <= 0.36 ? { ...CANDLE, emis: 2, id: lo } : { ...FLAME, id: hi }); }
      prev = ring;
    }
  }
  return m;
}

// ── ПОСТРОЙКИ ──
// стена лицом по +z в плоскости z: от x0 до x1, от y0 до y1; проёмы вырезаются, у каждого — откосы и дно
function wall(m, x0, x1, y0, y1, z, holes, ink) {
  const cut = (a, b, k0, k1) => [...new Set([a, b, ...holes.flatMap(h => [h[k0], h[k1]])])].filter(v => v >= a && v <= b).sort((p, q) => p - q);
  const xs = cut(x0, x1, 'x0', 'x1'), ys = cut(y0, y1, 'y0', 'y1'), id = ink.id ?? m.id();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some(h => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue;
    m.quad([xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], { ...ink, id });
  }
  for (const h of holes) recess(m, h, z);
}
// проём: откосы, дно (стекло, тьма, свеча), переплёт
function recess(m, h, z) {
  const zb = z - (h.depth ?? 0.8), jamb = h.jamb ?? { tone: 0.2, code: 0, emis: 0 }, id = m.id();
  m.quad([h.x0, h.y0, z], [h.x0, h.y0, zb], [h.x0, h.y1, zb], [h.x0, h.y1, z], { ...jamb, id });
  m.quad([h.x1, h.y0, zb], [h.x1, h.y0, z], [h.x1, h.y1, z], [h.x1, h.y1, zb], { ...jamb, id });
  m.quad([h.x0, h.y0, z], [h.x1, h.y0, z], [h.x1, h.y0, zb], [h.x0, h.y0, zb], { ...jamb, id });
  m.quad([h.x0, h.y1, zb], [h.x1, h.y1, zb], [h.x1, h.y1, z], [h.x0, h.y1, z], { ...jamb, id });
  m.quad([h.x0, h.y0, zb], [h.x1, h.y0, zb], [h.x1, h.y1, zb], [h.x0, h.y1, zb], { ...(h.back ?? NIGHT), id: m.id() });
  const bar = h.bar ?? { tone: 0.08, code: 0, emis: 0 }, t = h.barW ?? 0.45, bid = m.id();
  for (const x of h.mx || []) m.box(x - t / 2, h.y0, zb, x + t / 2, h.y1, zb + 0.3, { ...bar, id: bid });
  for (const y of h.my || []) m.box(h.x0, y - t / 2, zb, h.x1, y + t / 2, zb + 0.3, { ...bar, id: bid });
}
// стороны дома: f — перед (z = 0), b — зад, l — левый бок, r — правый; внутри — стена лицом по +z, x — вдоль неё
const faceOf = (m, side, X0, X1, D, fn) => {
  m.push();
  if (side === 'b') m.move(X0 + X1, 0, -D).rotY(Math.PI);
  else if (side === 'l') m.move(X0, 0, 0).rotY(-Math.PI / 2);
  else if (side === 'r') m.move(X1, 0, 0).rotY(Math.PI / 2);
  fn(side === 'f' || side === 'b' ? [X0, X1] : side === 'l' ? [-D, 0] : [0, D]);
  m.pop();
};
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// ── КАНЦЕЛЯРИЯ: начало — середина места на линии земли, фасад — в плоскости z = 0 ──
// По рисунку officeBody: цоколь, стены с пилястрами, карниз с зубцами, аттик с двумя окнами, надстройка с печатью,
// мачта с табличкой; слева окно №3 — свеча всю ночь; справа дверь со ступенями; правее — доска актов и лента очереди.
export function buildOffice(m) {
  const X0 = -25, X1 = 27, D = 30, WALLK = T(0.74), TRIM = T(0.92), DK = T(0.16);
  m.box(X0 - 0.5, 0, -D - 0.5, X1 + 0.5, 4.5, 0.5, T(0.34));                                   // цоколь
  const candle = { x0: -19.2, x1: -5.2, y0: 17, y1: 29, depth: 0.9, back: { ...CANDLE }, mx: [-14.6, -9.9], my: [23], barW: 0.55 };
  const upper = { x0: 4, x1: 19, y0: 23, y1: 32, depth: 0.8, back: T(0.3), mx: [11.5], my: [27.5] };
  const door = { x0: 5.5, x1: 20.5, y0: 4.5, y1: 21, depth: 1.4, back: T(0.05) };
  faceOf(m, 'f', X0, X1, D, ([a, b]) => wall(m, a, b, 4.5, 36, 0, [candle, upper, door], WALLK));
  faceOf(m, 'b', X0, X1, D, ([a, b]) => wall(m, a, b, 4.5, 36, 0, [{ x0: a + 30, x1: a + 40, y0: 20, y1: 30, back: T(0.12), mx: [a + 35], my: [25] }], WALLK));
  faceOf(m, 'l', X0, X1, D, ([a, b]) => wall(m, a, b, 4.5, 36, 0, [{ x0: a + 9, x1: a + 21, y0: 18, y1: 29, back: T(0.12), mx: [a + 15], my: [23.5] }], WALLK));
  faceOf(m, 'r', X0, X1, D, ([a, b]) => wall(m, a, b, 4.5, 36, 0, [{ x0: a + 9, x1: a + 21, y0: 18, y1: 29, back: T(0.12), mx: [a + 15], my: [23.5] }], WALLK));
  // окно №3: в нижних стёклах — тёмное (бумаги, плечи), перед свечой
  { const z = -0.9 + 0.32, id = m.id(); for (const [x0, x1, y1] of [[-18.6, -17, 20.2], [-15.6, -12.4, 21.6], [-13.8, -12.9, 23.2], [-9.2, -6.6, 19]]) m.quad([x0, 17, z], [x1, 17, z], [x1, y1, z], [x0, y1, z], { ...NIGHT, id }); }
  m.box(-20, 29, 0, -4.4, 30, 0.6, TRIM); m.box(-20.6, 16.1, 0, -3.8, 17, 1.0, DK); m.box(-17, 14.9, 0, -7, 15.9, 0.5, TRIM);   // перемычка, подоконник, дощечка
  m.box(-20, 6, 0, -5, 13, 0.9, T(0.4)); m.quad([-19, 7, 0.95], [-13, 7, 0.95], [-13, 12, 0.95], [-19, 12, 0.95], T(0.62)); m.quad([-12.2, 7, 0.95], [-6, 7, 0.95], [-6, 12, 0.95], [-12.2, 12, 0.95], T(0.34)); m.box(-20.3, 13, 0, -4.7, 13.6, 1.1, TRIM);   // витрина под окном
  m.box(3.5, 32, 0, 19.5, 32.8, 0.6, TRIM); m.quad([5, 24, -0.74], [8.6, 24, -0.74], [8.6, 31, -0.74], [5, 31, -0.74], T(0.6));   // перемычка, блик в стекле
  m.box(19, 26, 0, 24, 30, 2.6, T(0.22)); m.box(19.3, 27.2, 2.6, 23.7, 27.7, 2.75, DK); m.box(19.3, 28.6, 2.6, 23.7, 29.1, 2.75, DK);   // ящик со ставнями
  // дверь: две створки с филёнками, над ней табличка, ручки, косяк костью; ступени
  for (const [x0, x1] of [[6.3, 12.7], [13.7, 20]]) { m.box(x0, 4.6, -1.4, x1, 15, -1.0, T(0.22)); const id = m.id(); for (const y of [8, 11.6]) m.box(x0 + 0.8, y, -1.0, x1 - 0.8, y + 0.7, -0.9, { ...DK, id }); }
  m.box(10.8, 16, -1.4, 15.2, 19.6, -1.0, TRIM); m.quad([12.6, 16.8, -0.95], [13.5, 16.8, -0.95], [13.5, 18.8, -0.95], [12.6, 18.8, -0.95], NIGHT);
  m.box(12.75, 9, -1.0, 13.65, 10.3, -0.8, TRIM); m.box(12.75, 12.4, -1.0, 13.65, 13.4, -0.8, T(0.6));
  m.box(4.9, 4.5, 0, 5.6, 21.8, 0.5, TRIM); m.box(4.9, 21, 0, 21, 21.8, 0.5, TRIM);
  m.box(2, 0, 0.5, 23, 1.7, 6.5, T(0.7)); m.box(3, 1.7, 0.5, 22, 3.4, 3.6, T(0.78));
  // пилястры по углам и посередине, труба слева со скобами
  for (const x of [X0, X1 - 1, 0]) m.box(x, 4.5, 0, x + 1, 34.4, 0.55, TRIM);
  m.tube([[-26.4, 0.5, 0.9], [-26.4, 35, 0.9]], 0.62, 6, T(0.62));
  for (const y of [9, 19, 29]) m.box(-27.2, y, 0, -25.6, y + 0.8, 1.7, DK);
  // карниз с зубцами, аттик с двумя окнами, кромка крыши
  { const id = m.id(); for (let x = X0 + 1; x < X1 - 1; x += 3) m.box(x, 33.1, 0, x + 1.6, 34.4, 0.9, { ...DK, id }); }
  m.box(X0 - 2.5, 34.4, -D - 2.5, X1 + 2.5, 36.4, 2.6, T(0.84));
  const attic = (a, b, holes) => wall(m, a, b, 36.4, 43, 0, holes, T(0.64));
  faceOf(m, 'f', X0, X1, D, ([a, b]) => attic(a, b, [{ x0: -17, x1: -9, y0: 37.4, y1: 42, back: T(0.26), mx: [-13], my: [39.7] }, { x0: 10, x1: 18, y0: 37.4, y1: 42, back: T(0.26), mx: [14], my: [39.7] }]));
  for (const sd of ['b', 'l', 'r']) faceOf(m, sd, X0, X1, D, ([a, b]) => attic(a, b, []));
  m.quad([X0, 42.2, 0], [X1, 42.2, 0], [X1, 42.2, -D], [X0, 42.2, -D], T(0.2));
  for (const [x0, z0, x1, z1] of [[X0 - 0.4, -0.5, X1 + 0.4, 0.4], [X0 - 0.4, -D - 0.4, X1 + 0.4, -D + 0.5], [X0 - 0.4, -D, X0 + 0.5, 0], [X1 - 0.5, -D, X1 + 0.4, 0]]) m.box(x0, 43, z0, x1, 43.8, z1, TRIM);
  // надстройка с печатью: кольцо киновари с косой чертой
  m.box(-7, 43, -11, 9, 49.5, 0, T(0.6)); m.box(-7.4, 49.5, -11.4, 9.4, 50.2, 0.4, TRIM);
  {
    const cx = 1.5, cy = 41.6, z = 0.5, id = m.id(), N = 18;
    for (let k = 0; k < N; k++) {
      const u0 = k / N * TAU, u1 = (k + 1) / N * TAU, P = (u, r) => [cx + Math.cos(u) * r, cy + Math.sin(u) * r, z];
      m.quad(P(u0, 2.9), P(u0, 4.1), P(u1, 4.1), P(u1, 2.9), { ...RED_S, id });
    }
    m.quad([cx - 2.1, cy - 1.5, z], [cx - 1.4, cy - 2.2, z], [cx + 2.1, cy + 1.5, z], [cx + 1.4, cy + 2.2, z], { ...RED_S, id });
    m.box(cx + 0.3, cy - 1.6, z - 0.1, cx + 1.5, cy - 0.5, z, { ...RED_S, id });
    m.box(cx - 4.4, cy - 4.4, 0, cx + 4.4, cy + 1.4, 0.42, T(0.58, { id: m.id() }));            // щит под печатью — на аттике
  }
  // мачта с табличкой
  m.tube([[20.5, 43, -6], [20.5, 59.5, -6]], 0.45, 5, { ...DK, cap: true });
  m.box(21, 48, -6.25, 24.6, 58, -5.85, T(0.72));
  // ящик у стены; доска актов на столбах; лента очереди — киноварью
  { let y = 0; for (const h of [2.1, 2.0, 2.1]) { m.box(-4, y, 0.6, 3.2, y + h, 6.4, T(0.21)); y += h; } }
  m.push().move(35.6, 0, -3);
  for (const x of [-4.8, 4.6]) m.box(x - 0.4, 0, -0.4, x + 0.4, 13.2, 0.4, DK);
  m.box(-5.8, 13, -0.6, 5.8, 22.2, 0.6, T(0.2));
  { const id = m.id(), z = 0.66; m.quad([-4.9, 14.4, z], [-1.6, 14.4, z], [-1.6, 21.2, z], [-4.9, 21.2, z], { ...BONE, id }); m.quad([-0.5, 14.4, z], [2.8, 14.4, z], [2.8, 20.6, z], [-0.5, 20.6, z], { ...BONE, id: m.id() });
    const lid = m.id(); for (const [x0, x1, y] of [[-4.3, -2.2, 19.4], [-4.3, -2.2, 17.6], [-4.3, -2.9, 15.8], [0.1, 2.2, 18.8], [0.1, 2.2, 17], [0.1, 1.4, 15.4]]) m.quad([x0, y, z + 0.05], [x1, y, z + 0.05], [x1, y + 0.7, z + 0.05], [x0, y + 0.7, z + 0.05], { ...NIGHT, id: lid });
    m.box(-2.4, 21.0, z, -1.7, 21.7, z + 0.2, { ...RED_S, id: m.id() }); }
  m.pop();
  { const posts = [[29, 9, 9], [38, 7, 9.6], [45.5, 5.4, 10.2]];
    for (const [x, h, z] of posts) { m.box(x - 0.6, 0, z - 0.6, x + 0.6, h, z + 0.6, DK); m.box(x - 0.9, h, z - 0.9, x + 0.9, h + 0.8, z + 0.9, T(0.6)); }
    const id = m.id(); for (let k = 0; k < posts.length - 1; k++) { const a = posts[k], b = posts[k + 1]; m.quad([a[0], a[1] - 1.4, a[2]], [b[0], b[1] - 1.4, b[2]], [b[0], b[1] - 0.4, b[2]], [a[0], a[1] - 0.4, a[2]], { ...RED_S, id }); } }
  return m;
}

// ── КАЛАНЧА: кирпичная башня рядами, наверху помост с перилами и лампой; смотритель — своей карточкой ──
export function buildTower(m) {
  const steps = [[0, 6.2], [16, 5.6], [49, 5.2], [66, 5.2]];                                    // [высота, полуширина]
  const half = y => { for (let k = steps.length - 2; k >= 0; k--) if (y >= steps[k][0]) return steps[k][1]; return steps[0][1]; };
  for (let y = 0, k = 0; y < 66; y += 3.3, k++) {
    const y1 = Math.min(66, y + 3.3), r = half(y + 0.1), tone = k % 4 === 3 ? 0.46 : 0.6;
    m.box(-r, y, -6.2 - r, r, y1, -6.2 + r, { ...T(tone), skip: 'ud' });
  }
  for (const [y, r] of [[16, 6.2], [49, 5.6]]) m.box(-r - 0.3, y - 0.5, -6.2 - r - 0.3, r + 0.3, y + 0.5, -6.2 + r + 0.3, T(0.6));   // пояски на уступах
  // помост: настил досками, перила, лампа на стойке
  for (let k = 0; k < 5; k++) m.box(-8.5 + k * 3.4, 66, -14.7, -8.5 + (k + 1) * 3.4, 67.5, 2.3, T(0.2 + (k % 2) * 0.05));
  const posts = [[-8.2, -14.4], [8.2, -14.4], [-8.2, 2], [8.2, 2], [0, -14.4], [0, 2], [-8.2, -6.2], [8.2, -6.2]];
  for (const [x, z] of posts) m.box(x - 0.35, 67.5, z - 0.35, x + 0.35, 73, z + 0.35, T(0.24));
  for (const [x0, z0, x1, z1] of [[-8.5, -14.7, 8.5, -14.1], [-8.5, 1.7, 8.5, 2.3], [-8.5, -14.7, -7.9, 2.3], [7.9, -14.7, 8.5, 2.3]]) m.box(x0, 72.6, z0, x1, 73.3, z1, T(0.26));
  m.box(-8.4, 73.3, 1.6, -7.8, 79.5, 2.2, T(0.2)); m.box(-9.1, 76.4, 0.9, -7.1, 78.8, 2.9, { tone: 1, code: 0, emis: 0.75 });
  return m;
}

// ── ЖИЛОЙ ДОМ №7: панельный, девять этажей, шесть окон в ряду; верх обрушен; у правого торца — завал ──
// кв. 42: занавеска на свету, кот силуэтом — уши торчком; изредка дёргает хвостом (игра: ruinsBody, draw_ruins).
// Окно — второй ряд, шестое; меры окна — как в facade
const BLK = { X0: -45.7, X1: 30, D: 22, COLS: 6, ROWS: 8, G: 10.5 };
const blkCatWin = () => { const pw = (BLK.X1 - BLK.X0) / BLK.COLS, PH = (82 - BLK.G) / BLK.ROWS; return [BLK.X0 + 5 * pw + (pw - 5.6) / 2, BLK.G + PH + 1.9]; };
function blockCat(m, tail) {                                               // tail: 0 — хвост лежит, 1 и 2 — вздёрнут (кончик выше)
  const [wx, wy] = blkCatWin(), z = -0.66, o = { ...NIGHT, tone: 0.02, id: m.id() }, q = (x0, y0, x1, y1) => m.quad([wx + x0, wy + y0, z], [wx + x1, wy + y0, z], [wx + x1, wy + y1, z], [wx + x0, wy + y1, z], o);
  q(3.3, 2.2, 4.7, 3.7); q(3.3, 3.7, 3.7, 4.2); q(4.3, 3.7, 4.7, 4.2);    // тело, уши
  q(4.7, 2.2, 5.2, 2.6); if (tail) q(4.9, 2.6, 5.2, 3.0 + tail * 0.35);    // хвост у самого бока; вздёрнут
}
export const catTail = tk => { const p = Math.floor(Math.max(0, tk)) % 300; return p < 24 ? 1 + ((p >> 3) & 1) : 0; };   // раз в пять секунд, на треть секунды
export function liveBlock(m, tk) { faceOf(m, 'f', BLK.X0, BLK.X1, BLK.D, () => blockCat(m, catTail(tk))); }
export function buildBlock(m, g, opt = {}) {
  const { X0, X1, D, COLS, ROWS, G } = BLK, PW = (X1 - X0) / COLS, PH = (82 - G) / ROWS;
  const top = [82, 80.2, 83.2, 81.4, 78.6, 82.6], PANEL = [0.74, 0.66, 0.8, 0.7];
  const facade = (a, b, front) => {
    const pw = (b - a) / COLS;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x0 = a + c * pw, y0 = G + r * PH, y1 = r === ROWS - 1 ? top[front ? c : COLS - 1 - c] : y0 + PH, s = c * 7 + r * 13 + (front ? 0 : 91);
      const wx = x0 + (pw - 5.6) / 2, wy = y0 + 1.9, hole = { x0: wx, x1: wx + 5.6, y0: wy, y1: Math.min(wy + 5.4, y1 - 0.8), depth: 1.0, back: T(0.02) };
      if (hole.y1 - hole.y0 < 2) { m.quad([x0, y0, 0], [x0 + pw, y0, 0], [x0 + pw, y1, 0], [x0, y1, 0], T(PANEL[s % 4])); continue; }
      wall(m, x0, x0 + pw, y0, y1, 0, [hole], T(PANEL[(s * 5 + c) % 4]));
      const v = hh(c, r, front ? 3 : 8);
      if (front && r === 1 && c === 5) m.quad([wx + 2.6, wy + 2.2, -0.7], [wx + 5.4, wy + 2.2, -0.7], [wx + 5.4, wy + 5.2, -0.7], [wx + 2.6, wy + 5.2, -0.7], { tone: 1, code: 0, emis: 0.5 });   // занавеска: одно окно живо
      else if (v < 0.6) { const id = m.id(); m.box(wx + 2.5, wy, -1.0, wx + 3.1, hole.y1, -0.7, T(0.2, { id })); m.box(wx, wy + 2.5, -1.0, wx + 5.6, wy + 3.1, -0.7, T(0.2, { id })); }   // рама крестом
      else if (v < 0.78) m.tri([wx, wy, -0.75], [wx + 3.4, wy, -0.75], [wx, wy + 3.8, -0.75], T(0.5));    // осколок в раме
    }
    { const id = m.id(); for (let r = 0; r <= ROWS - 1; r++) m.box(a - 0.2, G + r * PH - 0.45, 0, b + 0.2, G + r * PH + 0.45, 0.35, T(0.64, { id })); }   // пояса перекрытий
  };
  faceOf(m, 'f', X0, X1, D, ([a, b]) => {
    facade(a, b, true);
    if (!opt.live) blockCat(m, 0);
    // первый этаж: слева заложено досками, растяжка, дверь под козырьком, шахматная решётка, панели
    wall(m, a, b, 0, G, 0, [{ x0: -11.4, x1: -4.3, y0: 0, y1: 8, depth: 1.5, back: T(0.03) }], T(0.52));
    { let y = 0.3; for (let k = 0; k < 5; k++) { m.box(a + 1, y, 0, -13, y + 1.7, 0.5, T(0.2 + (k % 2) * 0.04)); y += 1.9; } }
    { const id = m.id(), z = 0.62; m.quad([a + 5, 5.4, z], [-16, 5.4, z], [-16, 7.4, z], [a + 5, 7.4, z], { ...BONE, id }); const lid = m.id(); for (let x = a + 6; x < -17; x += 1.9) m.quad([x, 5.8, z + 0.05], [x + 0.9, 5.8, z + 0.05], [x + 0.9 + (hh(x, 1, 2) - 0.5) * 0.8, 7, z + 0.05], [x + (hh(x, 2, 2) - 0.5) * 0.8, 7, z + 0.05], { ...NIGHT, id: lid }); }
    m.box(-13, 8.6, 0, -3, 9.4, 3.2, T(0.82));
    { const id = m.id(); m.quad([4, 0, 0.3], [10, 0, 0.3], [10, 8, 0.3], [4, 8, 0.3], { ...BONE, id }); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) if ((i + j) & 1) m.quad([4 + i, j, 0.36], [5 + i, j, 0.36], [5 + i, j + 1, 0.36], [4 + i, j + 1, 0.36], { ...NIGHT, id }); }
    { const id = m.id(); for (const y of [2.5, 5, 7.5]) m.box(11, y, 0, b - 0.5, y + 0.4, 0.3, T(0.2, { id })); }
  });
  faceOf(m, 'b', X0, X1, D, ([a, b]) => { facade(a, b, false); wall(m, a, b, 0, G, 0, [], T(0.5)); });
  for (const sd of ['l', 'r']) faceOf(m, sd, X0, X1, D, ([a, b]) => {
    for (let r = -1; r < ROWS; r++) { const y0 = r < 0 ? 0 : G + r * PH, y1 = r < 0 ? G : r === ROWS - 1 ? top[sd === 'l' ? 0 : COLS - 1] : y0 + PH; m.quad([a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0], T(r < 0 ? 0.5 : PANEL[(r + (sd === 'l' ? 1 : 2)) % 4])); }
  });
  m.quad([X0, 78, 0], [X1, 78, 0], [X1, 78, -D], [X0, 78, -D], T(0.1));
  // верх обрушен: арматура и обломки плит
  for (let k = 0; k < 16; k++) {
    const x = X0 + 2 + hh(k, 1, 5) * (X1 - X0 - 4), z = -hh(k, 2, 5) * D, c = Math.min(COLS - 1, Math.floor((x - X0) / PW)), y = top[c] - 0.4, hgt = 1.5 + hh(k, 3, 5) * 4;
    if (k % 3) m.tube([[x, y, z], [x + (hh(k, 4, 5) - 0.5) * 2.4, y + hgt, z + (hh(k, 6, 5) - 0.5) * 1.5]], 0.22, 3, T(0.14));
    else m.box(x - 1.6, y, z - 0.6, x + 1.6, y + 1.1 + hh(k, 7, 5) * 1.4, z + 0.6, T(0.24));
  }
  // завал у правого торца и кучка слева: плиты, балки
  const heap = (cx, cz, R, Hh, n, seed) => {
    for (let k = 0; k < n; k++) {
      const a = hh(k, seed, 1) * TAU, d = Math.sqrt(hh(k, seed, 2)) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.7, h = Hh * (1 - d / R) * (0.5 + hh(k, seed, 3) * 0.7);
      const w = 1.6 + hh(k, seed, 4) * 3.4, dp = 1.2 + hh(k, seed, 5) * 2.6;
      m.push().move(x, 0, z).rotY(hh(k, seed, 6) * TAU).rotZ((hh(k, seed, 7) - 0.5) * 0.5).box(-w, -0.5, -dp, w, Math.max(0.8, h), dp, T(0.18 + hh(k, seed, 8) * 0.34)).pop();
    }
  };
  heap(X1 + 11, -8, 12, 18, 22, 4); heap(X0 - 3.5, -3, 4, 4.5, 6, 9);
  for (const [x0, y0, z0, x1, y1, z1] of [[X1 + 3, 1, -2, X1 + 21, 22, -9], [X1 + 6, 0.5, -12, X1 + 19, 15, -5], [X1 + 1, 0.5, -6, X1 + 14, 9, 2]]) m.tube([[x0, y0, z0], [x1, y1, z1]], 0.55, 4, { ...T(0.2), cap: true });
  return m;
}

// ── ОСТАЛЬНОЕ У КОСТРА ──
// Вещи стоят неподвижно, лицом на юг — как нарисованы в игре; начало у каждой — середина места на линии земли.

// ржавый терминал: стол, на нём ящик экрана и клавиатура; на экране — строки (экран светит)
// экран терминала живёт: четыре записи сессии, нижняя ждёт ввода — курсор мигает; изредка экран проседает на миг
// (игра: draw_terminal). Строки собираются и неподвижной формой (без курсора), и живой частью
function termLines(m, cursor) {
  const id = m.id(), z = 4 - 1.2 + 0.08, ink = { tone: 1, code: C.BONE, emis: 0, id };                // строки на экране: нижняя — ярче (ждёт ввода)
  for (let r = 0; r < 4; r++) { let x = -1.8; const y = 36.6 - r * 3.6;
    for (let k = 0; k < 5; k++) { const w = 1.4 + hh(r, k, 3) * 2.2; if (x + w > 16) break; if (hh(r, k, 5) > 0.22 || r === 3) m.quad([x, y, z], [x + w, y, z], [x + w, y + 0.9, z], [x, y + 0.9, z], ink); x += w + 0.9; }
    if (r === 3 && cursor) m.quad([x, y - 0.3, z], [x + 1.1, y - 0.3, z], [x + 1.1, y + 1.2, z], [x, y + 1.2, z], ink); }
}
export const termCursor = tk => ((Math.floor(Math.max(0, tk)) >> 5) & 1) === 1;                       // курсор: полсекунды есть, полсекунды нет
export const termDip = tk => Math.floor(Math.max(0, tk)) % 397 < 3;                                   // экран проседает: на миг, раз в шесть с половиной секунд
export function liveTerminal(m, tk) { if (!termDip(tk)) termLines(m, termCursor(tk)); }
export function buildTerminal(m, g, opt = {}) {
  const METAL = T(0.42), DKW = T(0.18);
  m.box(-23, 15.5, -8, 23, 19.5, 8, T(0.3));                                       // столешница
  for (const x of [-20.5, 19]) for (const z of [-6.5, 5]) m.box(x, 0, z, x + 1.6, 15.5, z + 1.6, DKW);
  m.box(-20, 5, -6.2, 20, 6.4, -5.2, DKW); m.box(-20, 5, 5.2, 20, 6.4, 6.2, DKW);  // царги
  m.box(-11, 19.5, 1.5, 10, 21.2, 7, T(0.5));                                      // клавиатура
  { const id = m.id(); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) m.box(-10 + k * 2.1 + r * 0.3, 21.2, 2.2 + r * 1.5, -8.6 + k * 2.1 + r * 0.3, 21.6, 3.2 + r * 1.5, T(0.72, { id })); }
  m.box(-7, 19.5, -8, 23, 45, 4, { ...METAL, skip: 'f' });                         // ящик экрана; лицо — стеной с проёмом
  m.box(-7.4, 44.2, -8.3, 23.4, 45.2, 4.3, T(0.8));
  wall(m, -7, 23, 19.5, 45, 4, [{ x0: -3.5, x1: 17.5, y0: 23, y1: 40, depth: 1.2, back: { ...NIGHT, tone: 0.02 }, jamb: T(0.2) }], METAL);
  if (!opt.live) termLines(m, false);
  m.box(19.2, 21.5, 4, 21.4, 23.2, 4.5, T(0.75)); m.box(-6, 30, 4, -4.6, 34, 4.4, DKW);   // лампочка питания, решётка
  { const id = m.id(); for (const [x, z, w] of [[-19, 2, 5], [-14, -3, 6], [-8, 4, 4]]) m.box(x, 0, z, x + w, 0.5, z + 3.4, T(0.7, { id })); }   // бумаги под столом
  return m;
}

// торговый автомат: ящик со стеклом, полки, табло, кнопки, лоток; у бока — велосипед
// экран автомата: колесо крутится — спицы то крестом, то накрест; мериты набираются столбиком, ноль… пять, и сгорают;
// изредка экран проваливается (игра: draw_vending)
function vendScreen(m, sp, n) {
  const id = m.id(), N = 12, z = -0.72, ink = { ...BONE_D, id }, P = (u, r) => [-4.5 + Math.cos(u) * r, 39 + Math.sin(u) * r, z];
  for (let k = 0; k < N; k++) { const u0 = k / N * TAU, u1 = (k + 1) / N * TAU; m.quad(P(u0, 2.4), P(u0, 3.2), P(u1, 3.2), P(u1, 2.4), ink); }
  if (sp) { m.quad([-6.9, 38.65, z], [-2.1, 38.65, z], [-2.1, 39.35, z], [-6.9, 39.35, z], ink); m.quad([-4.85, 36.6, z], [-4.15, 36.6, z], [-4.15, 41.4, z], [-4.85, 41.4, z], ink); }
  else { m.quad([-6.6, 37.2, z], [-6.1, 36.7, z], [-2.4, 40.8, z], [-2.9, 41.3, z], ink); m.quad([-6.6, 40.8, z], [-2.9, 36.7, z], [-2.4, 37.2, z], [-6.1, 41.3, z], ink); }
  if (n >= 0) for (let k = 0; k < 5; k++) { const y = 35 + k * 1.75; m.quad([-0.2, y, z], [0.8, y, z], [0.8, y + 1.1, z], [-0.2, y + 1.1, z], k < n ? ink : T(0.2, { id })); }
}
export const vendState = tk => { const t = Math.max(0, tk); return { on: hh(Math.floor(t / 7), 3, 523) > 0.05, sp: Math.floor(t / 16) & 1, n: Math.floor(t / 50) % 6 }; };
export function liveVending(m, tk) { const v = vendState(tk); if (v.on) vendScreen(m, v.sp, v.n); }
export function buildVending(m, g, opt = {}) {
  const X0 = -12, X1 = 16.7, D = 16, BODY = T(0.5);
  m.box(X0, 0, -D, X1, 6, 0, T(0.3)); m.box(X0, 6, -D, X1, 51, 0, { ...BODY, skip: 'f' }); m.box(X0 - 0.5, 51, -D - 0.5, X1 + 0.5, 53, 0.5, T(0.36));
  // лицо: табло, щит с клеймом, полки за стеклом, монетоприёмник, лоток
  wall(m, X0, X1, 6, 51, 0, [
    { x0: -10.5, x1: 9.5, y0: 46, y1: 50, depth: 0.6, back: T(0.08) },
    { x0: -10.5, x1: 1.5, y0: 34, y1: 44, depth: 0.8, back: T(0.1) },
    { x0: -10.5, x1: 1.5, y0: 11, y1: 32, depth: 2.2, back: T(0.04), my: [16.2, 21.4, 26.6], barW: 0.5, bar: T(0.3) },
    { x0: 3.8, x1: 11, y0: 19, y1: 24, depth: 1, back: T(0.06) },
    { x0: -10.5, x1: 9.5, y0: 6.8, y1: 9.8, depth: 2, back: T(0.03) },
  ], BODY);
  { const id = m.id(); for (let k = 0; k < 7; k++) if (hh(k, 2, 7) > 0.3) m.quad([-9.6 + k * 2.7, 46.8, -0.5], [-8.2 + k * 2.7, 46.8, -0.5], [-8.2 + k * 2.7 + (hh(k, 1, 1) - 0.5), 49.2, -0.5], [-9.6 + k * 2.7, 49.2, -0.5], { ...BONE, id }); }
  if (!opt.live) vendScreen(m, 0, -1);                                             // колесо на экране — живое (vendScreen)
  { const id = m.id(); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (hh(r, k, 9) < 0.35) continue; const x = -9.6 + k * 2.8, y = 11.4 + r * 5.2, h = 2 + hh(r, k, 4) * 2.2; m.box(x, y, -2.0, x + 1.9, y + h, -1.2, T(hh(r, k, 6) > 0.5 ? 0.8 : 0.3, { id: m.id() })); }
    m.box(-7, 22, -2.0, -6, 23, -1.2, { ...RED_S, id }); }
  m.box(4, 36, 0, 10.5, 43, 0.3, T(0.9)); m.quad([5.4, 37.6, 0.36], [9, 37.6, 0.36], [9, 41.6, 0.36], [5.4, 41.6, 0.36], NIGHT);   // ярлык
  { const id = m.id(); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) m.box(4.6 + k * 2, 26.6 + r * 2, 0, 5.8 + k * 2, 27.8 + r * 2, 0.35, T(0.82, { id })); }   // кнопки
  { const id = m.id(); for (let k = 0; k < 10; k++) m.box(X1 - 2.6, 9 + k * 4.2, 0, X1 - 1.4, 10 + k * 4.2, 0.4, T(0.25, { id })); }   // заклёпки по правому краю
  // велосипед у левого бока: два колеса, рама, руль
  const wheel = (cx, cz) => { const pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14 * TAU; pts.push([cx + Math.cos(u) * 3.6, 3.8 + Math.sin(u) * 3.6, cz]); } m.tube(pts, 0.28, 3, T(0.3)); };
  m.push().move(-19, 0, 2).rotY(0.5);
  wheel(-4.5, 0); wheel(4.5, 0);
  for (const [a, b] of [[[-4.5, 3.8, 0], [-1, 9.4, 0]], [[-1, 9.4, 0], [3.4, 9.8, 0]], [[3.4, 9.8, 0], [4.5, 3.8, 0]], [[-1, 9.4, 0], [0.6, 4.2, 0]], [[0.6, 4.2, 0], [-4.5, 3.8, 0]], [[3.4, 9.8, 0], [3.0, 12.4, 0]], [[-1, 9.4, 0], [-1.6, 11.4, 0]]]) m.tube([a, b], 0.26, 3, T(0.24));
  m.tube([[2.0, 12.4, -1.3], [3.0, 12.4, 0], [2.0, 12.4, 1.3]], 0.24, 3, T(0.7)); m.box(-2.9, 11.2, -0.6, -0.5, 11.8, 0.6, T(0.2));
  m.pop();
  return m;
}

// колодец у площади: кольцо из камня в три ряда, два столба, кровля щипцом, ворот с цепью
export function buildWell(m) {
  const R0 = 9.4, STONEW = T(0.46);
  for (let r = 0; r < 3; r++) { const id0 = m.id(); m.lathe([[R0 - (r === 2 ? 0.3 : 0), r * 4.6], [R0 - (r === 2 ? 0.3 : 0), r * 4.6 + 4.6]], 12, { ph: r * 0.26, inks: k => T(k % 3 === r % 3 ? 0.38 : 0.5, { id: (id0 + k) % 250 + 1 }) }); }
  { const id = m.id(), A = m.ring(12, 13.8, R0 - 0.3, R0 - 0.3), B = m.ring(12, 13.8, R0 - 2.6, R0 - 2.6);
    for (let k = 0; k < 12; k++) m.quad(A[k], A[(k + 1) % 12], B[(k + 1) % 12], B[k], T(0.62, { id }));
    m.poly(m.ring(12, 12.4, R0 - 2.6, R0 - 2.6), { ...NIGHT, tone: 0.01, id }); m.lathe([[R0 - 2.6, 12.4], [R0 - 2.6, 13.8]], 12, { smooth: true, ...T(0.16) }); }
  for (const sd of [-1, 1]) m.box(sd * 8.6 - 0.8, 11, -0.8, sd * 8.6 + 0.8, 35, 0.8, WOOD);
  m.tube([[-8.6, 27, 0], [11.6, 27, 0]], 0.75, 6, { ...WOOD, cap: true });        // ворот
  m.tube([[11.6, 27, 0], [11.6, 24.4, 0], [13.6, 24.4, 0]], 0.3, 3, T(0.4));       // рукоять
  { const id = m.id(); for (let k = 0; k < 9; k++) m.box(-0.35, 13.6 + k * 1.5, -0.35, 0.35, 14.5 + k * 1.5, 0.35, T(0.6, { id })); }   // цепь
  // кровля щипцом: два ската дранкой
  for (const sd of [-1, 1]) { const id = m.id(); for (let k = 0; k < 4; k++) { const z0 = sd * k * 2.0, z1 = sd * (k + 1) * 2.0 + sd * 0.3, y0 = 38.6 - k * 0.95, y1 = 38.6 - (k + 1) * 0.95; m.quad([-12.5, y0 + 0.25, z0], [12.5, y0 + 0.25, z0], [12.5, y1, z1], [-12.5, y1, z1], T(0.4 + (k % 2) * 0.1, { id: (id + k) % 250 + 1 })); } }
  for (const x of [-12.5, 12.5]) m.tri([x, 34.8, -8.3], [x, 34.8, 8.3], [x, 38.85, 0], T(0.3));
  return m;
}

// погасший фонарь: чугунный столб — цоколь с каннелюрами, ствол, кольцо, фонарь под колпаком; света нет
export function buildLantern(m) {
  const IRONC = T(0.24);
  m.push().move(-2.5, 0, 0);
  m.lathe([[3.4, 0], [3.4, 1.2], [2.8, 1.6], [2.8, 7.6], [1.6, 8.8], [1.0, 9.6]], 8, IRONC);
  m.tube([[0, 9.6, 0], [0, 34.5, 0]], u => 0.95 - 0.25 * u, 6, IRONC);
  m.lathe([[1.5, 20.6], [1.5, 21.8]], 8, { smooth: true, ...IRONC }); m.lathe([[1.3, 33.4], [2.4, 34.6]], 6, IRONC);
  // фонарь: шесть стёкол в переплёте, тёмные; колпак с шишкой
  m.lathe([[2.0, 34.6], [3.1, 42.4]], 6, { inks: () => ({ ...NIGHT, tone: 0.05 }) });
  for (let k = 0; k < 6; k++) { const u = k / 6 * TAU; m.tube([[Math.sin(u) * 2.05, 34.6, Math.cos(u) * 2.05], [Math.sin(u) * 3.15, 42.4, Math.cos(u) * 3.15]], 0.22, 3, T(0.5)); }
  m.lathe([[3.6, 42.4], [1.2, 44.6], [0.5, 45.0], [0.5, 46.2], [0, 46.6]], 6, IRONC);
  m.tube([[0, 33.6, 0], [3.2, 34.4, 0], [4.4, 33.2, 0]], 0.3, 3, IRONC);            // кронштейн — пустой
  m.pop();
  return m;
}

// пифос: глиняная бочка на боку, зев к смотрящему; пояса волной, трещина; жилец не оставил адреса
export function buildPithos(m) {
  const CLAY = T(0.44), CLAY_D = T(0.3);
  m.push().move(-1.5, 6.7, 0).rotY(-0.45).rotZ(-Math.PI / 2);
  m.lathe([[0, -11.6], [4.4, -11], [6.3, -7], [6.7, -1], [6.1, 4], [4.2, 7.4], [3.4, 9.2], [4.1, 10.4]], 10, { smooth: true, ...CLAY });
  m.lathe([[6.9, -4.6], [6.95, -3.6]], 10, { smooth: true, ...CLAY_D }); m.lathe([[6.5, 1.6], [6.45, 2.6]], 10, { smooth: true, ...CLAY_D });   // пояса
  m.poly(m.ring(10, 10.2, 3.4, 3.4), { ...NIGHT, tone: 0.01 });                    // зев: внутри выметено
  m.lathe([[4.1, 10.4], [3.4, 10.2]], 10, { smooth: true, ...T(0.6) });
  m.pop();
  { const id = m.id(); for (let k = 0; k < 4; k++) m.quad([9 + k * 1.2, 0.15, 5 + k * 0.6], [14 + k * 0.6, 0.15, 6.5 + k * 1.3], [14 + k * 0.6, 0.15, 6.9 + k * 1.3], [9 + k * 1.2, 0.15, 5.4 + k * 0.6], T(0.2, { id })); }   // следы метлы
  return m;
}

// бирка у костра: колышек, на нём бумажка с двумя строками
export function buildTag(m) {
  m.box(-0.9, 0, -0.35, -0.2, 15, 0.35, T(0.2)); m.box(-3, 0, -1.2, 2.4, 0.7, 1.2, T(0.16));
  const id = m.id();
  m.box(-0.2, 7.6, -0.15, 4.6, 14.2, 0.15, { ...BONE, id });
  for (const y of [11.6, 9.6]) m.quad([0.6, y, 0.2], [3.8 - (y < 10 ? 1 : 0), y, 0.2], [3.8 - (y < 10 ? 1 : 0), y + 0.7, 0.2], [0.6, y + 0.7, 0.2], { ...NIGHT, id });
  m.box(-0.9, 14.6, -0.3, -0.1, 15.4, 0.4, { ...RED_S, id: m.id() });
  return m;
}

// разрушенная библиотека: ступени, колонны (одна упала), антаблемент с проломом, полфронтона; за колоннами — полки с книгами
// у библиотеки на ступенях — раскрытая книга: листается сама, на ветру чаще, в штиль раз в полминуты; два отдельных
// листа: в штиль лежат у колонн и чуть вздрагивают, на ветру поднимаются и ходят (игра: draw_library)
const LIB_BOOK = [-28, 9, 0.6], LIB_PAGES = [[-18, 9, 0.8], [15, 9, -0.6]];
function libBook(m, flip) {                                                // flip: null — лежит; иначе { u, d } — лист в полёте, доля и сторона
  const [x, y, z] = LIB_BOOK, id = m.id();
  m.push().move(x, y, z).rotY(0.3);
  m.box(-3.1, 0, -2, -0.1, 0.5, 2, { ...BONE_D, tone: 0.8, id }); m.box(0.1, 0, -2, 3.1, 0.5, 2, { ...BONE_D, tone: 0.86, id }); m.box(-0.1, 0, -2, 0.1, 0.34, 2, T(0.24, { id }));   // два блока страниц, корешок
  { const lid = m.id(); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) m.box(sx * (0.6 + 0.2) + (sx < 0 ? -1.9 : 0), 0.5, -1.3 + k * 1.1, sx * (0.6 + 0.2) + (sx < 0 ? 0 : 1.9), 0.54, -1 + k * 1.1, T(0.3, { id: lid })); }   // строки
  if (flip) { const a = Math.PI * flip.u, dx = Math.cos(a) * 3 * -flip.d, dy = Math.sin(a) * 3; m.quad([0, 0.5, -1.9], [0, 0.5, 1.9], [dx, 0.5 + dy, 1.9], [dx, 0.5 + dy, -1.9], { ...BONE, id: m.id() }); }
  m.pop();
}
function libPage(m, i, A, a, wx) {                                         // A — размах 0…1 (по ветру), a — фаза листа
  const [x, y, z] = LIB_PAGES[i], px = x + (Math.sin(a) * 6 + wx * 8) * A, py = y + 0.08 + (24 + Math.sin(a * 1.7 + i) * 9) * A + (A < 0.05 ? Math.max(0, Math.sin(a * 3)) * 0.12 : 0), pz = z + Math.sin(a * 0.9 + i * 2) * 5 * A;
  m.push().move(px, py, pz).rotY(0.5 + i * 1.3 + a * 0.7 * A).rotZ(Math.sin(a * 2.3 + i) * 1.2 * A); m.box(-1.5, 0, -2, 1.5, 0.05, 2, { ...BONE, id: m.id() }); m.pop();
}
// состояние листов копится в памяти фигуры (как LB_* в игре): размах идёт за ветром плавно; фаза книги — скорее на ветру
export function libStep(mem, tk, wind, wx) {
  const dt = mem.tk === undefined ? 0 : Math.max(0, Math.min(240, tk - mem.tk)); mem.tk = tk;
  mem.A = (mem.A || 0) + (Math.min(1, wind * 2.5) - (mem.A || 0)) * Math.min(1, dt * 0.01);
  const n0 = Math.floor(mem.ph || 0); mem.ph = (mem.ph || 0) + dt * (wind < 0.06 ? 1 / 1800 : (0.25 + wind) / 150);
  if (mem.f === undefined) mem.f = 24;
  if (Math.floor(mem.ph) !== n0) { mem.f = 0; mem.d = wx < 0 ? -1 : 1; } else if (mem.f < 24) mem.f += dt;
  return mem;
}
export function liveLibrary(m, tk, E, g, mem) {
  const w = E.wind || 0, wx = E.wx || 0; libStep(mem, tk, w, wx);
  libBook(m, mem.f < 24 ? { u: mem.f / 24, d: mem.d || 1 } : null);
  for (let i = 0; i < 2; i++) libPage(m, i, mem.A, Math.max(0, tk) * (0.006 + i * 0.0013) + i * 2.1, wx);
}
export function buildLibrary(m, g, opt = {}) {
  const STN = T(0.72), STN_D = T(0.5), SHELF = T(0.2);
  for (const [k, e] of [[0, 0], [1, 2], [2, 4]]) m.box(-53.5 + e, k * 3, -30, 55.5 - e - (k === 2 ? 1 : 0), k * 3 + 3, 6 - k * 2, T(0.6 + k * 0.08));   // ступени
  m.box(45, 0.2, 0.5, 54.5, 6, 6.5, { ...NIGHT, tone: 0.02 });                     // ход в подвал
  const cols = [-38, -22, -6, 10, 42];
  for (const x of cols) {
    m.push().move(x, 0, -3);
    m.box(-4.4, 9, -4.4, 4.4, 10.6, 4.4, STN_D); m.lathe([[3.9, 10.6], [3.3, 13]], 10, { smooth: true, ...STN });
    m.lathe([[3.15, 13], [3.25, 28], [2.75, 53]], 12, { inks: k => T(k % 2 ? 0.7 : 0.82) });       // ствол с каннелюрами
    m.lathe([[2.8, 53], [4.4, 55.2]], 10, { smooth: true, ...STN }); m.box(-5.2, 55.2, -5.2, 5.2, 56.6, 5.2, T(0.86));
    for (const sd of [-1, 1]) m.tube([[sd * 4.2, 54.6, 5.3], [sd * 5.6, 54.2, 5.3], [sd * 5.5, 53, 5.3]], 0.45, 4, T(0.86));   // завитки
    m.pop();
  }
  m.push().move(26, 0, -3); m.box(-4.4, 9, -4.4, 4.4, 10.6, 4.4, STN_D); m.lathe([[3.3, 10.6], [3.2, 18.5]], 12, { cap: 'u', inks: k => T(k % 2 ? 0.66 : 0.8) }); m.pop();   // обломок шестой
  m.push().move(18, 6 + 3.1, 9).rotY(0.5).rotZ(Math.PI / 2).lathe([[3.1, -9], [3.0, 9]], 12, { cap: 'ud', inks: k => T(k % 2 ? 0.66 : 0.8) }).pop();   // её барабан — на ступенях
  // антаблемент с проломом, зубцы, кромка
  for (const [x0, x1] of [[-48.5, 18.5], [32.5, 50.5]]) {
    m.box(x0, 56.6, -30, x1, 61, 3, STN_D); m.box(x0, 61, -30, x1, 64.2, 3.4, STN); m.box(x0 - 0.6, 64.2, -30.6, x1 + 0.6, 65.4, 4, T(0.88));
    const id = m.id(); for (let x = x0 + 2; x < x1 - 2; x += 8) m.box(x, 61.8, 3.4, x + 1.6, 63.4, 3.8, T(0.3, { id }));
  }
  { const id = m.id(); for (let k = 0; k < 6; k++) m.tube([[19.5 + k * 2.3, 61, 1], [19.9 + k * 2.3 + hh(k, 1, 4), 55.5 - hh(k, 2, 4) * 5, 1.4]], 0.22, 3, T(0.1, { id })); }   // арматура в проломе
  // полфронтона: правая половина обрушена
  { const pts = [[-45.5, 65.4], [15, 65.4], [15, 70.5], [8, 74.4], [0.5, 78.4]], id = m.id();
    m.poly(pts.map(([x, y]) => [x, y, 2.6]), T(0.6)); m.poly(pts.slice().reverse().map(([x, y]) => [x, y, -29.6]), T(0.4));
    m.quad([-45.5, 65.4, -29.6], [-45.5, 65.4, 2.6], [0.5, 78.4, 2.6], [0.5, 78.4, -29.6], T(0.5)); m.quad([0.5, 78.4, 2.6], [8, 74.4, 2.6], [8, 74.4, -29.6], [0.5, 78.4, -29.6], T(0.3));
    m.quad([8, 74.4, 2.6], [15, 70.5, 2.6], [15, 70.5, -29.6], [8, 74.4, -29.6], T(0.34)); m.quad([15, 70.5, 2.6], [15, 65.4, 2.6], [15, 65.4, -29.6], [15, 70.5, -29.6], T(0.26));
    for (let x = -30; x < 10; x += 7) m.box(x, 66.6, 2.6, x + 2.2, 68.4, 3.1, T(0.3, { id })); }
  // стены и полки с книгами — за колоннами
  m.box(-48.5, 9, -30, -46, 56.6, -1, T(0.3)); m.box(48, 9, -30, 50.5, 56.6, -1, T(0.3)); m.box(-48.5, 9, -30, 50.5, 56.6, -28, T(0.24));
  // бока и спина — пилястрами по цоколю: стена не стоит глухой коробкой
  for (const sx of [-1, 1]) {
    const xo = sx < 0 ? -48.5 : 50.5, xa = sx < 0 ? xo - 0.9 : xo, xb = sx < 0 ? xo : xo + 0.9;
    for (let k = 0; k < 4; k++) { const z = -27.6 + k * 7.6; m.box(xa, 12, z, xb, 56.6, z + 2.6, STN_D); }
    m.box(sx < 0 ? xo - 1.3 : xo, 9, -30.4, sx < 0 ? xo : xo + 1.3, 12, -1, STN);
  }
  for (let k = 0; k < 7; k++) { const x = -46.6 + k * 15.7; m.box(x, 12, -30.9, x + 2.8, 56.6, -30, STN_D); }
  m.box(-49.8, 9, -31.3, 51.8, 12, -30, STN);
  for (const [x0, x1, live] of [[-34.5, -25.5, 1], [-18.5, -9.5, 1], [-2.5, 6.5, 1], [13.5, 22.5, 0], [29.5, 38.5, 1]]) {
    m.box(x0 - 0.6, 9, -9.4, x1 + 0.6, 54, -8.6, live ? SHELF : { ...NIGHT, tone: 0.02 });
    if (!live) continue;
    for (let r = 0; r < 6; r++) {
      const y = 10 + r * 7.3; m.box(x0 - 0.6, y - 0.7, -8.6, x1 + 0.6, y, -6.4, T(0.3));
      let x = x0;
      while (x < x1 - 0.8) { const w = 0.9 + hh(x, r, 3) * 1.2, h = 3.6 + hh(x, r, 5) * 2.6, gone = hh(x, r, 7) < 0.22; if (!gone) m.box(x, y, -8.5, Math.min(x1, x + w), y + h, -6.9, T(0.24 + hh(x, r, 9) * 0.5)); x += w + 0.12; }
    }
  }
  m.box(-32.4, 37.6, -6.9, -31.2, 41.4, -6.3, { tone: 1, code: 0, emis: 0.5 });       // свеча на полке
  m.box(0.2, 49.6, -8.5, 3.8, 51.4, -8.2, T(0.9));                                  // табличка
  if (!opt.live) { libBook(m, null); for (let i = 0; i < 2; i++) libPage(m, i, 0, 0, 0); }   // книга на ступенях и два листа — живые (liveLibrary)
  return m;
}

// ── ЧТО ГДЕ СТОИТ ──
// Постройки в объёме крупнее рисунка (слово автора 11.12: «постройки увеличивай»): в рисунке дом №7 — в три с половиной
// роста странника, дверь Канцелярии ему по плечо. Множитель — свой у каждой (по двери и этажу); соседей раздвигаем,
// чтобы крупные не въехали друг в друга. [место, сборщик, во сколько раз, сдвиг места, упоры: [x0, x1, z0, z1] или [x, z, радиус]]
export const BUILDS = [
  ['office', buildOffice, 2.0, [0, 0], [[-26, 28, -31, 7], [29.4, 41.8, -4, -2], [28.2, 46.3, 8.4, 10.8]]],   // дом, доска актов, лента очереди
  ['folk_beacon', buildTower, 3.4, [-41, 66], [[-7, 7, -13, 1]]],   // переставлена вперёд, в проём между библиотекой и домом: на прежнем месте её закрыл выросший дом
  ['ruins', buildBlock, 4.0, [0, 0], [[-51, 31, -23, 1], [30, 54, -17, 5]], null, { live: liveBlock }],   // дом с завалом у левого торца, завал справа
  ['library', buildLibrary, 2.4, [0, 0], [[-54, 56, -31, 7]], null, { live: liveLibrary }],
  ['terminal', buildTerminal, 1, [0, 0], [[-23, 23, -9, 9]], null, { live: liveTerminal }],
  ['vending', buildVending, 1, [0, 0], [[-13, 18, -17, 1]], null, { live: liveVending }],
  ['town_well', buildWell, 1, [0, 0], [[0, 0, 10]]],
  ['lantern1', buildLantern, 1, [0, 0], [[-2.5, 0, 3.2]]],
  ['pithos', buildPithos, 1, [0, 0], [[-1.5, 0, 8]]],
  ['luna_tag', buildTag, 1, [0, 0], []],
];
export const BUILD_K = 2.4;                                   // постройки эпох (рисунком в толщину) — во столько раз
// Слово автора 11.12: «некоторые здания можно больше» — выросли те, чей настоящий рост это велит (п): дом в девять этажей
// (этаж — в рост с третью), Каланча, мачта радио, церковь. Постройки посёлка, что стоят рисунком в толщину, — по этой таблице;
// прочие места — в меру рисунка: палатка, автобус и подвал — не дома
export const GROW = {};                                       // театр, церковь и радио теперь стоят формами (town.js) — их мера там
export const SHIFT = { folk_lostfound: [74, 0], folk_prompter: [58, 6] };   // кого подвинуть из-под выросшего соседа (точки мира): флигель бюро — за ленту очереди, будку суфлёра — за угол выросшего театра

// краски и приёмы — для фигур (figures.js)
export { T, wall, recess, spot, disc, bell, hh, BONE, BONE_D, ASH, NIGHT, DARK, RED, RED_S, CANDLE, FLAME, WOOD, STEEL, STEEL_D, IRON };
