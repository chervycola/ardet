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
import { paced } from './roadkit.js';
import { TOWN_INK } from './townink.js';
import { buildBack, liveBack, OFFICE_FEET } from './q_office.js';                                              // канцелярия со спины
import { buildTerminal, liveTerminal, nearTerminal, rows as termRows } from './q_terminal.js';                       // ржавый терминал перелеплен (weave/QUALITY_2027-01-02.md)
import { hh, TAU, BONE, BONE_D, ASH, NIGHT, DARK, RED, RED_S, CANDLE, FLAME, WOOD, STONE, SOOT, STEEL, STEEL_D, IRON, T, spot, disc, bell, bone } from './inks.js';
import { buildBeacon, liveBeacon, LIVES as BEACON_LIVES, CLOSE as BEACON_CLOSE, WALLS as BEACON_WALLS } from './q_beacon.js';
export * from './jester.js';                                  // W — своим файлом
import { buildVending, liveVending, liveWheel, liveFruit, liveCrank, closeVending } from './q_vending.js';                     // торговый автомат — своим файлом
export { buildVending, liveVending };
import { buildPithos, closePithos, livePith } from './q_pithos.js';
import { buildWell, closeWell, liveWell, queueWell } from './q_well.js';
import { buildLantern, closeLantern, castLantern, liveLantern } from './q_lantern.js';
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';
import { emberLit } from '../src/render/breath.js';
import { buildBlock, liveBlock, closeBlock, closeYard, breeze, doorLook } from './q_block.js';   // жилой дом №7
export { buildBlock, liveBlock, catTail } from './q_block.js';
import { buildLibrary, liveLibrary, closeLibrary, libFloor, LIB_FEET, shelfLook } from './q_library.js';   // библиотека
export { buildLibrary, liveLibrary, libStep } from './q_library.js';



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
  TOWN_INK.campfire(m, { g });
  return m;
}

// многоугольник-пятно на наклонной плоскости: z — функцией от (x, y)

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

// ── КАНЦЕЛЯРИЯ: начало — середина места на линии земли, фасад — в плоскости z = 0 ──
// По рисунку officeBody: цоколь, стены с пилястрами, карниз с зубцами, аттик с двумя окнами, надстройка с печатью,
// мачта с табличкой; слева окно №3 — свеча всю ночь; справа дверь со ступенями; правее — доска актов и лента очереди.
export function buildOffice(m, g = () => 0) {
  buildBack(m, g);                                                                                // со спины: жёлоб, ящик, тележка с пачками (q_office.js)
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
  m.box(-20, 6, 0, -5, 13, 0.9, T(0.4)); TOWN_INK.office(m); TOWN_INK.permit(m); m.box(-20.3, 13, 0, -4.7, 13.6, 1.1, TRIM);   // витрина под окном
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


// ── ОСТАЛЬНОЕ У КОСТРА ──
// Вещи стоят неподвижно, лицом на юг — как нарисованы в игре; начало у каждой — середина места на линии земли.

// бирка у костра: колышек, на нём бумажка с двумя строками
export function buildTag(m) {
  m.box(-0.9, 0, -0.35, -0.2, 15, 0.35, T(0.2)); m.box(-3, 0, -1.2, 2.4, 0.7, 1.2, T(0.16));
  TOWN_INK.tag(m, { z: 0.12 });
  m.box(-0.9, 14.6, -0.3, -0.1, 15.4, 0.4, { ...RED_S, id: m.id() });
  return m;
}

// ── ЧТО ГДЕ СТОИТ ──
// Постройки в объёме крупнее рисунка (слово автора 11.12: «постройки увеличивай»): в рисунке дом №7 — в три с половиной
// роста странника, дверь Канцелярии ему по плечо. Множитель — свой у каждой (по двери и этажу); соседей раздвигаем,
// чтобы крупные не въехали друг в друга. [место, сборщик, во сколько раз, сдвиг места, упоры: [x0, x1, z0, z1] или [x, z, радиус]]
export const BUILDS = [
  ['office', buildOffice, 2.0, [0, 0], [[-26, 28, -31, 7], [29.4, 41.8, -4, -2], [28.2, 46.3, 8.4, 10.8], ...OFFICE_FEET], [-30, 50, -57, 14], { live: liveBack }],   // дом, доска актов, лента очереди
  ['folk_beacon', buildBeacon, 3.4, [-41, 66], BEACON_WALLS, null, { live: liveBeacon, lives: BEACON_LIVES, own: paced(300), close: BEACON_CLOSE }],   // переставлена вперёд, в проём между библиотекой и домом: на прежнем месте её закрыл выросший дом
  ['ruins', buildBlock, 4.0, [0, 0], [[-51, -43.6, -23, 1], [-33.4, -11, -23, 1], [-11, -3.5, -23, -2.2], [-3.5, 31, -23, 1], [30, 54, -17, 5]], null, { live: liveBlock, glow: breeze, close: [{ r: 165, build: closeBlock }, { r: 250, build: closeYard }], seats: doorLook, tenant: ' В окне — силуэт чёрного кота.' }],   // между упорами — арка, сквозь неё идёт тропа к кресту, и ниша тринадцатой; завал — справа; tenant: живое в нём — жилец: съезжает раньше огня, как все жители, и фраза о нём уходит из осмотра
  ['library', buildLibrary, 2.4, [0, 0], LIB_FEET, null, { live: liveLibrary, close: { r: 170, build: closeLibrary }, seats: shelfLook, floor: libFloor, floorBox: [-4.2, 8.4, -8.3, 16.1], ledge: true, step: 'stone' }],   // к полке 3.14 можно подняться: лестница в человеческий шаг между колоннами
  ['terminal', buildTerminal, 1, [0, 0], [[-23, 23, -9, 9]], null, { live: liveTerminal, own: d => (d < 130 ? 0 : d < 400 ? 3 : 12), close: [{ r: 320, build: termRows }, { r: 105, build: nearTerminal }], view: [74, -4] }],
  // упоры — кузов (сзади — на шаг от глазка: ближе глаз прошёл бы сквозь стенку) и велосипед; F — у седла: крутишь ты. Числа — здесь, а не в q_vending.js: он ввозит дом (wakehouse.js), а дом — этот файл
  ['vending', buildVending, 1, [0, 0], [[-10, 13, -19.4, 4.1], [-13.6, 18.2, -19.4, 1.6], [-33.6, -13.6, -9, -3]], [-37, 24, -32, 10], { live: liveVending, own: paced(), lives: [liveWheel, liveFruit, liveCrank], view: [78, 6], close: { r: 92, build: closeVending }, press: [{ x: -18.3, y: 11, z: -6.4, r: 20, size: 8, reach: 46, near: 30 }] }],
  ['town_well', buildWell, 1, [0, 0], [[0, 0, 10]], null, { live: liveWell, close: [{ r: 130, build: closeWell }, { r: 460, shadow: true, build: (m, g) => queueWell(m, g) }], press: [{ x: 12.9, y: 23.4, z: 0.6, r: 12, size: 10, reach: 30, near: 20, label: '↻ крутить ворот' }] }],   // подпись дела — прежней игры (src/world/townWell.js:157)
  ['lantern1', buildLantern, 1, [0, 0], [[-2.5, 0, 3.2]], null, { live: liveLantern, close: [{ r: 130, build: closeLantern }, { r: 95, build: castLantern }] }],
  ['pithos', buildPithos, 1, [0, 0], [[-0.6, -7.6, 6.4], [-2.2, 2.2, 6.4]], null, { live: livePith, own: paced(), close: { r: 130, build: closePithos } }],
  ['luna_tag', buildTag, 1, [0, 0], []],
];
export const BUILD_K = 2.4;                                   // постройки эпох (рисунком в толщину) — во столько раз
// Слово автора 11.12: «некоторые здания можно больше» — выросли те, чей настоящий рост это велит (п): дом в девять этажей
// (этаж — в рост с третью), Каланча, мачта радио, церковь. Постройки посёлка, что стоят рисунком в толщину, — по этой таблице;
// прочие места — в меру рисунка: палатка, автобус и подвал — не дома
export const GROW = {};                                       // театр, церковь и радио теперь стоят формами (town.js) — их мера там
// кого увести подальше: у купола-остова и ступени с тенью (память) шутке не место — пограничник с чаем стоит западнее, на своей черте (точки мира)
export const FOLK_GO = { folk_border: [-400, 40] };
export const SHIFT = { folk_lostfound: [74, 0], folk_prompter: [58, 6],
  // выросшие постройки, что легли поперёк главных дорог: отступили вбок — путь от ворот до огня свободен на все пять сторон (прогон 27.12)
  ar_12: [-1, -31], ar_15: [-25, -43], ar_26: [0, -24], ar_30: [-3, 170], ar_81: [0, 90], ar_82: [-1, 110], ar_64: [-34, -40], ar_135: [0, -14], ar_137: [-4, -14], ar_74: [-16, 0],
  am_dish: [0, -46] };   // кого подвинуть из-под выросшего соседа (точки мира): флигель бюро — за ленту очереди, будку суфлёра — за угол выросшего театра

// краски и приёмы — для фигур (figures.js)
export { T, wall, recess, spot, disc, bell, hh, BONE, BONE_D, ASH, NIGHT, DARK, RED, RED_S, CANDLE, FLAME, WOOD, STEEL, STEEL_D, IRON };
