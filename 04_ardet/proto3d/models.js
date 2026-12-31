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
import { TOWN_INK, TERM, termEnd } from './townink.js';
import { PAINT, write, paper, skin } from './ink.js';
import { setType } from './type.js';
import { C } from './mesh.js';
import { hh, TAU, BONE, BONE_D, ASH, NIGHT, DARK, RED, RED_S, CANDLE, FLAME, WOOD, STONE, SOOT, STEEL, STEEL_D, IRON, T, spot, disc, bell, bone } from './inks.js';
export * from './jester.js';                                  // W — своим файлом
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';
import { emberLit } from '../src/render/breath.js';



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
    // на досках — казённая полоска; на кирпиче у подъезда, белой краской: слова осмотра (looks.js ruins); помельче — другие руки (inscriptions.js ruins)
    { const id = m.id(), S = paper(m, (u, v, n) => [a + 4.4 + u, 5.2 + v, 0.6 + n], { w: 26, h: 2.3, seed: 371, torn: 0.2, rot: -0.012, o: { ...PAINT.paper, id } }); setType(m, S, 'причина: плач. восстановлено. плач учтён', { ...PAINT.black, id }, { face: 'sign', h: 1, x: 13, y: 0.65, align: 'c', fit: 0 }); }
    m.box(-13, 8.6, 0, -3, 9.4, 3.2, T(0.82));
    { const id = m.id(), x0 = -2.2, x1 = b - 0.4, brick = T(0.3, { id }), joint = T(0.16, { id }), at = (u, v, n) => [u, v, 0.12 + n]; m.quad([x0, 0, 0.1], [x1, 0, 0.1], [x1, G - 0.5, 0.1], [x0, G - 0.5, 0.1], brick);
      const K = skin(m, at), J = m.st8(joint); for (let r = 0; r * 0.95 < G - 0.5; r++) { K.bit((x0 + x1) / 2, r * 0.95, (x1 - x0) / 2, 0.07, 0, J); for (let x = x0 + (r & 1 ? 1.1 : 0); x < x1; x += 2.2) K.bit(x, r * 0.95 + 0.47, 0.06, 0.47, 0, J); }
      const o = { ...PAINT.white, id: m.id() }; write(m, at, 'ЖИЛЬЦЫ СЪЕХАЛИ', o, { pen: 'brush', h: 2.75, w: 0.15, x: x0 + 1, y: 5.8, fit: x1 - x0 - 2, rot: 0.012, dance: 0.7, size: 0.07, gap: 1.5, n: 0.05, seed: 81 }); write(m, at, 'РАНЬШЕ ПОЖАРА', o, { pen: 'brush', h: 2.75, w: 0.15, x: x0 + 2.4, y: 2.2, fit: x1 - x0 - 4, rot: -0.008, dance: 0.7, size: 0.07, gap: 1.5, n: 0.05, seed: 82, drip: 0.35 });
      write(m, at, 'дом горит изнутри тише', { ...PAINT.white, id: m.id() }, { pen: 'chalk', h: 0.85, w: 0.13, x: 16.5, y: 0.75, fit: 12, slant: 0.18, dance: 0.5, n: 0.06, seed: 83 }); }
    write(m, (u, v, n) => [u, v, 0.6 + n], 'ключ под ковриком ждёт', { ...PAINT.white, id: m.id() }, { pen: 'chalk', h: 0.95, w: 0.13, x: -39, y: 2.7, fit: 14, slant: 0.14, dance: 0.6, seed: 84 });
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
  TOWN_INK.ruins(m, { X0 });
  return m;
}

// ── ОСТАЛЬНОЕ У КОСТРА ──
// Вещи стоят неподвижно, лицом на юг — как нарисованы в игре; начало у каждой — середина места на линии земли.

// ржавый терминал: стол, на нём ящик экрана и клавиатура; на экране — строки (экран светит)
// экран терминала живёт: четыре записи сессии, нижняя ждёт ввода — курсор мигает; изредка экран проседает на миг
// (игра: draw_terminal). Строки собираются и неподвижной формой (без курсора), и живой частью
function termLines(m, cursor) {
  if (!cursor) return; const id = m.id(), z = TERM.z, [x, y] = termEnd(), ink = { tone: 1, code: C.BONE, emis: 0, id };   // строки — townink.js terminal; здесь — курсор
  m.quad([x, y - 0.3, z], [x + 1.1, y - 0.3, z], [x + 1.1, y + 1.4, z], [x, y + 1.4, z], ink);
}
export const termCursor = tk => ((Math.floor(Math.max(0, tk)) >> 5) & 1) === 1;                       // курсор: полсекунды есть, полсекунды нет
export const termDip = tk => Math.floor(Math.max(0, tk)) % 397 < 3;                                   // экран проседает: на миг, раз в шесть с половиной секунд
export function liveTerminal(m, tk) { if (termDip(tk)) m.quad([-3.4, 23.2, 3.02], [17.4, 23.2, 3.02], [17.4, 39.9, 3.02], [-3.4, 39.9, 3.02], { ...NIGHT, tone: 0.02, id: m.id() }); else termLines(m, termCursor(tk)); }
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
  TOWN_INK.terminal(m);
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
  TOWN_INK.vending(m);
  if (!opt.live) vendScreen(m, 0, -1);                                             // колесо на экране — живое (vendScreen)
  { const id = m.id(); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (hh(r, k, 9) < 0.35) continue; const x = -9.6 + k * 2.8, y = 11.4 + r * 5.2, h = 2 + hh(r, k, 4) * 2.2; m.box(x, y, -2.0, x + 1.9, y + h, -1.2, T(hh(r, k, 6) > 0.5 ? 0.8 : 0.3, { id: m.id() })); }
    m.box(-7, 22, -2.0, -6, 23, -1.2, { ...RED_S, id }); }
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

// колодец у площади: кольцо из камня в три ряда, два столба, кровля щипцом, ворот с цепью. «Ворот накрыт дощечкой от дождя. Дощечку прибили давно, гвозди проржавели насквозь: беречь
// было что» (relooks.js:49): доска плашмя над воротом и вторая — лбом к стойкам, на четыре гвоздя; правый край осел. CHAIN — низ и верх цепи, NAILS — гвозди: капля и потёки — sky_town.js
export const WELL = { CHAIN: [13.6, 27], NAILS: [[-9, 29.35, 1.42], [-8.15, 28.85, 1.42], [8.2, 28.95, 1.42], [9.05, 28.45, 1.42]], LIP: 27.95 };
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
  // дощечка: доска над воротом и лобовая, косо; гвозди — тёмные шляпки, под каждым старый ржавый след
  { const y = x => 28.55 - x * 0.026; m.push().rotZ(-0.026); m.box(-7.7, 29.5, -2.5, 7.7, 30, 0.8, T(0.34)); m.pop();
    const id = m.id(), W = T(0.52, { id }), P = [[-10.8, 0.95, 0], [-10.4, -0.75, 0], [10.9, -0.6, 0], [10.6, 1.05, 0]].map(([x, v]) => [x, y(x) + v + 0.35]), F = z => P.map(([x, v]) => [x, v, z]); m.poly(F(1.4), W); m.poly(F(0.82).reverse(), { ...W, tone: 0.3 }); for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; m.quad([...P[k], 0.82], [...P[q], 0.82], [...P[q], 1.4], [...P[k], 1.4], T(0.34)); }
    { const g = m.id(); for (const [x0, x1, v] of [[-9.6, 1.5, 0.42], [-2, 9.8, 0.12], [-10, -3, -0.18]]) m.quad([x0, y(x0) + v + 0.3, 1.42], [x1, y(x1) + v + 0.3, 1.42], [x1, y(x1) + v + 0.38, 1.42], [x0, y(x0) + v + 0.38, 1.42], { ...T(0.26), id: g }); }   // волокно
    const n = m.id(); for (const [i, [x, v, z]] of WELL.NAILS.entries()) { m.poly(disc(x, v, 0.24, 0.24, 7).map(([a, b]) => [a, b, z + 0.03]), { ...NIGHT, id: n }); m.quad([x - 0.1, WELL.LIP, z + 0.01], [x + 0.1, WELL.LIP, z + 0.01], [x + 0.13, v, z + 0.01], [x - 0.13, v, z + 0.01], { ...NIGHT, id: n }); const L = 1.6 + (i % 3) * 0.8; m.quad([x - 0.05, WELL.LIP - L, 0.83], [x + 0.05, WELL.LIP - L, 0.83], [x + 0.13, WELL.LIP, 0.83], [x - 0.13, WELL.LIP, 0.83], T(0.42, { id: n })); } }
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

// пифос: глиняная бочка на боку, зев широкий и смотрит на юг, к солнцу; пояса, трещина; жилец не оставил адреса. «Днём солнце заходит в горло до самого дна. Его здесь никто не заслоняет»
// (relooks.js:29): горло открыто, внутри — полость (IN — её стенка, от губы ко дну), в ней темно; свет в неё кладёт sky_town.js livePithos. YAW — куда смотрит зев (от востока к югу), TILT — насколько поднят
export const PITH = { AT: [-1.5, 6.6, -2], YAW: 1.72, TILT: 0.08, IN: [[4.3, 10.4], [4.55, 9.3], [5, 7.6], [5.8, 4], [6.2, -1], [5.8, -6.8], [3.9, -10.6]] };
export function buildPithos(m) {
  const CLAY = T(0.44), CLAY_D = T(0.3), IN = PITH.IN, N = 14;
  m.push().move(...PITH.AT).rotY(-PITH.YAW).rotZ(PITH.TILT - Math.PI / 2);
  m.lathe([[0, -11.6], [4.4, -11], [6.3, -7], [6.7, -1], [6.25, 4], [5.4, 7.4], [4.95, 9.2], [5.4, 10.4]], N, { smooth: true, ...CLAY });
  m.lathe([[6.9, -4.6], [6.95, -3.6]], N, { smooth: true, ...CLAY_D }); m.lathe([[6.62, 1.6], [6.55, 2.6]], N, { smooth: true, ...CLAY_D });   // пояса
  { const id = m.id(), o = { ...NIGHT, tone: 0.01, id }; m.lathe([...IN].reverse(), N, { smooth: true, ...o }); m.poly(m.ring(N, IN[IN.length - 1][1], IN[IN.length - 1][0]), o); }   // полость: внутри выметено
  { const A = m.ring(N, 10.42, 5.4), B = m.ring(N, 10.42, IN[0][0]), id = m.id(); for (let k = 0; k < N; k++) m.quad(A[k], A[(k + 1) % N], B[(k + 1) % N], B[k], T(0.7, { id })); }                                                                       // губа
  { const id = m.id(); let p = [6.72, -8.4, 2.1]; for (let k = 0; k < 9; k++) { const y = -8 + k * 1.5, a = 2.1 + 0.16 * Math.sin(k * 2.3) - k * 0.03, r = (y < -1 ? 6.3 + (y + 7) * 0.067 : y < 4 ? 6.7 - (y + 1) * 0.09 : 6.25 - (y - 4) * 0.25) + 0.06, q = [r, y, a]; const P = ([R, Y, A], d) => [Math.sin(A + d) * R, Y, Math.cos(A + d) * R]; if (k) m.quad(P(p, -0.012), P(p, 0.012), P(q, 0.012), P(q, -0.012), { ...NIGHT, id }); p = q; } }   // трещина вдоль бока
  m.pop();
  { const id = m.id(), c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW); for (let k = 0; k < 5; k++) { const a = PITH.YAW + (k - 2) * 0.2, x0 = PITH.AT[0] + c * 9.6 + Math.cos(a) * 3, z0 = PITH.AT[2] + s * 9.6 + Math.sin(a) * 3, l = 4.5 + (k * 7 % 3) * 0.8, x1 = x0 + Math.cos(a) * l, z1 = z0 + Math.sin(a) * l, px = -Math.sin(a) * 0.16, pz = Math.cos(a) * 0.16; m.quad([x0 + px, 0.15, z0 + pz], [x1 + px * 1.8, 0.15, z1 + pz * 1.8], [x1 - px * 1.8, 0.15, z1 - pz * 1.8], [x0 - px, 0.15, z0 - pz], T(0.2, { id })); } }   // следы метлы — веером от зева
  return m;
}

// бирка у костра: колышек, на нём бумажка с двумя строками
export function buildTag(m) {
  m.box(-0.9, 0, -0.35, -0.2, 15, 0.35, T(0.2)); m.box(-3, 0, -1.2, 2.4, 0.7, 1.2, T(0.16));
  TOWN_INK.tag(m, { z: 0.12 });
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
  TOWN_INK.library(m);
  return m;
}

// ── ЧТО ГДЕ СТОИТ ──
// Постройки в объёме крупнее рисунка (слово автора 11.12: «постройки увеличивай»): в рисунке дом №7 — в три с половиной
// роста странника, дверь Канцелярии ему по плечо. Множитель — свой у каждой (по двери и этажу); соседей раздвигаем,
// чтобы крупные не въехали друг в друга. [место, сборщик, во сколько раз, сдвиг места, упоры: [x0, x1, z0, z1] или [x, z, радиус]]
export const BUILDS = [
  ['office', buildOffice, 2.0, [0, 0], [[-26, 28, -31, 7], [29.4, 41.8, -4, -2], [28.2, 46.3, 8.4, 10.8]]],   // дом, доска актов, лента очереди
  ['folk_beacon', buildTower, 3.4, [-41, 66], [[-7, 7, -13, 1]]],   // переставлена вперёд, в проём между библиотекой и домом: на прежнем месте её закрыл выросший дом
  ['ruins', buildBlock, 4.0, [0, 0], [[-51, 31, -23, 1], [30, 54, -17, 5]], null, { live: liveBlock, tenant: ' В окне — силуэт чёрного кота.' }],   // дом с завалом у левого торца, завал справа; tenant: живое в нём — жилец: съезжает раньше огня, как все жители, и фраза о нём уходит из осмотра
  ['library', buildLibrary, 2.4, [0, 0], [[-54, 56, -31, 7]], null, { live: liveLibrary }],
  ['terminal', buildTerminal, 1, [0, 0], [[-23, 23, -9, 9]], null, { live: liveTerminal }],
  ['vending', buildVending, 1, [0, 0], [[-13, 18, -17, 1]], null, { live: liveVending }],
  ['town_well', buildWell, 1, [0, 0], [[0, 0, 10]]],
  ['lantern1', buildLantern, 1, [0, 0], [[-2.5, 0, 3.2]]],
  ['pithos', buildPithos, 1, [0, 0], [[-0.6, -7.6, 6.4], [-2.2, 2.2, 6.4]]],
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
