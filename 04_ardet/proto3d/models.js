// ═══════════════════════════════════════
// ВЕЩИ ОБЪЁМОМ — костёр, W и постройки у костра собраны из граней по рисункам игры: те же части,
// на тех же местах и тех же мер (точка рисунка — единица), но у каждой есть толщина и бок.
//   костёр — sprites/locations/canon.js (draw_campfire): кольцо закопчённых камней, скелет поперёк огня,
//            груды костей, копьё с черепом, пика с лицом, полумесяц; череп и лицо — рельефом из тех же карт точек;
//            огонь — языками: сердцевина свечой, кайма и верх киноварью, сплошным (тепло не растрируется);
//   W      — sprites/npcs/jester.js: колпак с тремя рогами и бубенцами, белое лицо, крест в глазнице,
//            ворот, камзол, баска, трико накрест, башмаки, хвост с лезвием, горящий нимб; жонглирует
//            тем же каскадом (JUGGLE) и пошатывается с тем же периодом;
//   постройки — Канцелярия, Каланча, Жилой дом №7 (sprites/locations/canon.js, world/folkResidents.js).
// Оси формы: x — вправо, y — вверх, z — к смотрящему (в мире — на юг). tk — шаги мира, 60 в секунду.
// ═══════════════════════════════════════
import { C, inkOf } from './mesh.js';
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
const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 }, SOOT = { tone: 0.09, code: 0, emis: 0 };

const FIRE_PAL = Object.fromEntries(Object.entries(FIRE_PARTS.PAL).map(([k, v]) => [k, inkOf(v)]));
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
    m.tube([[bx, by - 1, bz], [bx + lean, by + top + 14, bz]], 0.62, 5, { ...WOOD, cap: true });
    m.push().move(bx, by - 0.1, bz).lathe([[1.9, 0], [0.9, 0.9]], 6, { smooth: true, cap: 'u', ...SOOT }).pop();   // вбито: земля бугром
    m.tube([[bx + lean * 0.95, by + top - 1.2, bz], [bx + lean, by + top + 0.6, bz]], 1.15, 6, { ...SOOT, cap: true });   // обмотка под черепом
    const skx = fx(P.SKX + P.SKULL[0].length / 2), skyb = by + (P.SPEAR.base[1] - (P.SKY + P.SKULL.length));
    m.push().move(skx, skyb, bz + 0.9).relief(P.SKULL, FIRE_PAL, { depth: 5.5, swell: 1.25 }).pop();
    m.push().move(fx(P.SKX + 11 + 1.5), skyb + (P.SKULL.length - 2 - P.BLADE.length), bz + 0.2).relief(P.BLADE, FIRE_PAL, { depth: 1.2 }).pop();
  }
  // пика W воткнута в землю, клонится к огню; на острие — лицо
  {
    const [b0, b1] = P.PIKE.base, [t0, t1] = P.PIKE.tip;
    const bx = fx(b0), bz = fz(b1) * 0.62, by = g(bx, bz), H = b1 - t1, lean = t0 - b0;
    const tx = bx + lean, tz = bz - 6;
    m.tube([[bx - lean * 0.03, by - 1, bz], [tx, by + H - 4, tz]], 0.58, 5, { ...WOOD, cap: true });
    m.push().move(tx + 0.5, by + H - P.FACE.length, tz + 0.5).relief(P.FACE, FIRE_PAL, { depth: 3.4, swell: 1.2 }).pop();
  }
  return m;
}

// языки огня: [середина по x, высота, ширина, задний?] — как TONG в draw_campfire; z — место в кольце
const TONG = [[5, 9, 2, 0, 2.5], [8, 15, 3, 0, -2.2], [11, 20, 4, 0, 3], [14, 22, 4, 0, -0.5], [17, 17, 3, 0, -3.2], [20, 12, 3, 0, 2.4], [23, 7, 2, 0, -1.2],
  [9, 19, 1.5, 1, 0.8], [13, 27, 1.5, 1, -1.6], [16, 25, 1.5, 1, 1.2], [19, 19, 1.5, 1, -2.4]];

// ── КОСТЁР: живое. core — сердцевина свечой и всё прочее; hull — оболочка языков (рисуется изнанкой: кайма и верх) ──
// cam — где глаз относительно середины огня (полумесяц держится лицом к смотрящему)
export function fireLive(core, hull, tk, cam = [0, 20, 100]) {
  const lean = Math.sin(tk * 0.004) * 1.6 + Math.sin(tk * 0.011) * 0.6, J = 7, SIDES = 6;
  const hullId = hull.id(), coreId = core.id();
  TONG.forEach(([bx0, hb, wb, back, tz], i) => {
    const f = 0.5 + 0.5 * Math.sin(tk * (0.07 + i * 0.013) + i * 2.3) * Math.sin(tk * 0.029 + i * 1.7);
    const H = Math.max(3, hb * (0.72 + 0.28 * f)), x0 = bx0 - 15;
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
    shell(hull, RED_S, hullId, 1, 0);
    if (!back && wb / 2 * 1.25 - 0.85 > 0.3) shell(core, CANDLE, coreId, 0.58, 0.85);
  });
  // угли дышат шесть секунд, одним вдохом со светом костра (render/breath.js)
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 2.6 + hh(i, 3, 7) * 1.5, z = (hh(i, 4, 7) - 0.5) * 9;
    core.box(x, 0.35, z, x + 1.7, 1.0, z + 1.2, { ...(emberLit(tk, i, 5, 0) ? CANDLE : RED_S), id: coreId });
  }
  // тряпица на копье под черепом — киноварь, треплет ветер
  {
    const P = FIRE_PARTS, bx = fx(P.SPEAR.top[0]) + 0.6, by = (P.SPEAR.base[1] - P.SPEAR.top[1]) - 1.5, bz = fz(P.SPEAR.base[1]) + 0.75, id = core.id();
    let prev = [[bx - 1, by, bz], [bx + 1, by, bz]];
    for (let k = 1; k <= 5; k++) {
      const sx = Math.sin(tk * 0.07 + k * 0.8) * k * 0.38 + lean * k * 0.25, w = k < 3 ? 1 : 0.55;
      const cur = [[bx - w + sx, by - k * 1.15, bz + Math.cos(tk * 0.05 + k) * k * 0.15], [bx + w + sx, by - k * 1.15, bz + Math.cos(tk * 0.05 + k) * k * 0.15]];
      core.quad(prev[0], cur[0], cur[1], prev[1], { ...RED_S, id });
      prev = cur;
    }
  }
  // полумесяц над костром — низко, цвета запёкшейся крови; лицом к смотрящему
  {
    const [mx, my] = FIRE_PARTS.MOON, cx = fx(mx), cy = 23 - my, id = core.id();
    core.push().move(cx, cy, 0).rotY(Math.atan2(cam[0] - cx, cam[2]));
    const R2 = 72, C2 = 52, STEP = 0.5;
    const edge = y => { const o = R2 - y * y; if (o <= 0) return null; const xl = -Math.sqrt(o), xo = Math.sqrt(o), c = C2 - (y - 1) * (y - 1); return [xl, c > 0 ? Math.min(xo, 4 - Math.sqrt(c)) : xo]; };
    for (let y = -8.5; y < 8.5; y += STEP) {
      const a = edge(y), b = edge(y + STEP);
      if (!a || !b || a[1] <= a[0] || b[1] <= b[0]) continue;
      const split = -5.2, body = { tone: 1, code: C.CINNABAR_RASTER, emis: 0.42, id };
      const part = (x0a, x1a, x0b, x1b, ink) => { if (x1a > x0a || x1b > x0b) core.quad([x0a, y, 0], [Math.max(x0a, x1a), y, 0], [Math.max(x0b, x1b), y + STEP, 0], [x0b, y + STEP, 0], ink); };
      part(a[0], Math.min(a[1], split), b[0], Math.min(b[1], split), { ...RED_S, id });
      part(Math.max(a[0], split), a[1], Math.max(b[0], split), b[1], body);
    }
    core.pop();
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
// каскад — как в игре: вещь летит FLY шагов, в руке лежит HOLD; руки в противофазе; кисть ходит петлёй
const { FLY, HOLD, S: THROW, HIGH, WEAPONS, KINDS } = JUGGLE;
const WEAPON_INK = Object.fromEntries(KINDS.map(k => [k, WEAPONS[k].map(([a, p, col]) => [a, p, inkOf(col)])]));
const hand = (sh, dir) => ({ throwP: { x: sh.x + dir * 2, y: sh.y + 8 }, catchP: { x: sh.x + dir * 8, y: sh.y + 6 }, low: { x: sh.x + dir * 5, y: sh.y + 11 } });
function handAt(sh, dir, time, off) {
  const P = hand(sh, dir), Hc = 2 * THROW, ph = ((time - off) % Hc + Hc) % Hc;
  if (ph < Hc - HOLD) {
    const u = ph / (Hc - HOLD);
    return { x: P.throwP.x + (P.catchP.x - P.throwP.x) * u, y: P.throwP.y + (P.catchP.y - P.throwP.y) * u - Math.sin(u * Math.PI) * 2 };
  }
  const v = (ph - (Hc - HOLD)) / HOLD, cx = 2 * P.low.x - (P.catchP.x + P.throwP.x) / 2, cy = 2 * P.low.y - (P.catchP.y + P.throwP.y) / 2;
  return { x: (1 - v) * (1 - v) * P.catchP.x + 2 * (1 - v) * v * cx + v * v * P.throwP.x, y: (1 - v) * (1 - v) * P.catchP.y + 2 * (1 - v) * v * cy + v * v * P.throwP.y };
}
// рога колпака: ряды [y, x0, x1] рисунка → осевая линия [x от середины головы, высота над макушкой]
const HORNS = [
  { ink: RED, pts: [[-2.5, 0.5], [-3.5, 2], [-3.6, 3.2], [-4.5, 4.4], [-5.5, 5.4], [-6.6, 6.3], [-8, 7.2], [-9.6, 7.8], [-11, 6.9]], z: [0, 1.1], bell: [-11.2, 5.4] },
  { ink: { ...NIGHT, tone: 0.07 }, pts: [[0, 0.5], [0, 3], [0, 5.2], [0, 7], [-0.5, 8.2], [-1.5, 9], [-3, 8.3]], z: [0, -1.4], bell: [-3.2, 6.8] },
  { ink: RED, pts: [[2.5, 0.5], [3.5, 2], [3.6, 3.2], [4.5, 4.4], [5.5, 5.4], [6.6, 6.3], [8, 7.2], [9.6, 7.8], [11, 6.9]], z: [0, 1.1], bell: [11.2, 5.4] },
];

// фигура в своих осях: ноги на земле в начале, лицом по +z. Высоты — с рисунка (земля — G, голова — 29…42)
export function buildW(m, tk) {
  const sw = Math.sin(tk * 0.0045), hip = sw, sh = -sw * 0.8, hd = Math.sin(tk * 0.0045 - 0.8), tc = (hip + sh) / 2, hx = sh + hd;
  // карты-надгробия в земле
  for (const [x, z, lean, pip] of [[-16.5, 3, 1, RED_S], [15.5, 5, -1, NIGHT]]) {
    const id = m.id();
    m.push().move(x, -0.6, z).rotZ(-lean * 0.13).rotX(-0.1);
    m.box(-2.5, 0, -0.3, 2.5, 8.6, 0.3, { ...DARK, id });
    m.quad([-1.6, 1.2, 0.34], [1.6, 1.2, 0.34], [1.6, 7.6, 0.34], [-1.6, 7.6, 0.34], { ...BONE, id: m.id() });
    m.poly([[0, 3.2, 0.38], [0.9, 4.4, 0.38], [0, 5.6, 0.38], [-0.9, 4.4, 0.38]], { ...pip, id });
    m.box(-1.3, 6.6, 0.34, -0.7, 7.2, 0.4, { ...pip, id });
    m.pop();
  }
  // башмаки с загнутыми носами и бубенцами: левый (для смотрящего) — киноварь, правый — ночь
  for (const [side, lx, ink] of [[-1, hip - 2.6, RED], [1, hip + 3, { ...NIGHT, tone: 0.07 }]]) {
    const dx = side * 0.8, dz = 0.6, P = (s, y) => [lx + dx * s, y, 0.2 + dz * s];
    m.tube([P(-1.6, 0.95), P(1.5, 1.05), P(4.6, 1.0), P(6.8, 1.5), P(8.1, 2.7), P(7.9, 4.0)], u => 1.3 - 0.95 * u * u, 5, { ...ink, flat: 0.8, cap: true });
    const b = P(7.8, 4.6); m.push().move(b[0], b[1], b[2]).lathe([[0, -0.75], [0.75, 0], [0, 0.75]], 5, { smooth: true, ...BONE_D }).pop();
  }
  // ноги: трико накрест — левая ночь, правая киноварь
  m.tube([[hip - 2.6, 1.8, 0.1], [hip - 2.7, 8.3, 0.5], [hip - 2.2, 13.6, 0]], u => 1.0 + 0.3 * u, 5, { ...NIGHT, tone: 0.07 });
  m.tube([[hip + 3, 1.8, 0.1], [hip + 3.1, 8.3, 0.5], [hip + 2.4, 13.6, 0]], u => 1.0 + 0.3 * u, 5, RED);
  // хвост с лезвием — из-за спины, вьётся
  {
    const tw = Math.sin(tk * 0.01) * 1.5, pts = [];
    for (let k = 0; k <= 13; k++) pts.push([4 + hip + k * 0.95 + Math.sin(k * 0.5) * 1.5 + tw * k / 13, 17 - k * 0.95 + Math.max(0, k - 8) * 1.5, -2.4 - Math.pow(k, 0.8) * 0.3]);
    m.tube(pts, u => 0.8 - 0.4 * u, 4, { tone: 0.16, code: 0, emis: 0 });
    const e = pts[13];
    m.poly([[e[0], e[1] - 0.4, e[2]], [e[0] + 1.5, e[1] + 1.4, e[2]], [e[0], e[1] + 4.2, e[2]], [e[0] - 1.5, e[1] + 1.4, e[2]]], BONE);
  }
  // баска: зубцы накрест, расходится колоколом
  m.push().move(hip, 0, 0);
  {
    const n = 10, sz = 0.72, ph = -Math.PI / n, ink = k => (k % 2 ? RED : { ...NIGHT, tone: 0.07 });
    m.lathe([[7.4, 13.3], [5.5, 15.4], [4.4, 17.3]], n, { sz, ph, inks: k => ink(k) });
    const A = m.ring(n, 13.3, 7.4, 7.4 * sz, ph), T = m.ring(n, 11.9, 7.9, 7.9 * sz, ph + Math.PI / n);
    for (let k = 0; k < n; k++) m.tri(A[k], T[k], A[(k + 1) % n], ink(k));
  }
  m.pop();
  // камзол: гладкий, ночь, к талии уже; три пуговицы костью; пояс с пряжкой
  m.push().move(tc, 0, 0);
  m.lathe([[4.3, 17.2], [4.4, 19], [5.3, 22.5], [5.6, 25.2], [4.4, 26.6]], 8, { smooth: true, sz: 0.62, cap: 'u', ...NIGHT, tone: 0.06 });
  m.lathe([[4.6, 16.9], [4.6, 18.1]], 8, { smooth: true, sz: 0.64, ...DARK });
  m.box(-0.65, 17.0, 2.95, 0.65, 18.0, 3.15, { ...BONE_D, id: m.id() });
  for (const [y, z] of [[24.9, 3.5], [22.9, 3.36], [20.9, 3.05]]) m.box(-0.38, y - 0.38, z, 0.38, y + 0.38, z + 0.14, { ...BONE, id: m.id() });
  m.pop();
  // ворот: лепестки зубцами, кость и киноварь
  m.push().move(sh, 0, 0);
  for (let k = 0; k < 10; k++) {
    const u0 = (k - 0.5) / 10 * TAU, u1 = (k + 0.5) / 10 * TAU, um = k / 10 * TAU, P = (u, r, y) => [Math.sin(u) * r, y, Math.cos(u) * r * 0.75];
    m.tri(P(u0, 2.5, 28.7), P(um, 7.6, 26.3), P(u1, 2.5, 28.7), k % 2 ? RED : { ...BONE, emis: 0.4 });
  }
  m.pop();
  // руки: кисть ходит петлёй, локти у тела; рукава накрест ногам; у плеча буф; манжета и перчатка костью
  // (в осях рисунка: x — от середины, y — вниз от верха головы)
  const sL = { x: tc - 6, y: 17 }, sR = { x: tc + 6, y: 17 }, hL = handAt(sL, -1, tk, 0), hR = handAt(sR, 1, tk, THROW);
  const up = y => 42 - y;
  for (const [s0, h, dir, ink] of [[sL, hL, -1, RED], [sR, hR, 1, { ...NIGHT, tone: 0.07 }]]) {
    const el = { x: s0.x + dir * 2 + (h.x - s0.x - dir * 5) * 0.3, y: s0.y + 6 + (h.y - s0.y - 9) * 0.25 };
    const A = [s0.x, up(s0.y), 0.4], B = [el.x, up(el.y), 1.9], Cc = [h.x, up(h.y), 4.3];
    m.tube([A, B, Cc], u => 1.0 - 0.25 * u, 5, ink);
    const c0 = [B[0] + (Cc[0] - B[0]) * 0.7, B[1] + (Cc[1] - B[1]) * 0.7, B[2] + (Cc[2] - B[2]) * 0.7], c1 = [B[0] + (Cc[0] - B[0]) * 0.86, B[1] + (Cc[1] - B[1]) * 0.86, B[2] + (Cc[2] - B[2]) * 0.86];
    m.tube([c0, c1], 1.05, 5, BONE);
    m.push().move(Cc[0], Cc[1], Cc[2]).lathe([[0, -0.95], [1.0, -0.3], [1.0, 0.4], [0, 1.0]], 5, { smooth: true, ...BONE }).pop();
    m.push().move(s0.x - dir * 0.3, up(s0.y) + 0.6, 0).lathe([[0, -1.7], [1.6, -0.9], [2.0, 0], [1.6, 0.9], [0, 1.7]], 6, { smooth: true, ...ink }).pop();
  }
  // голова: капюшон накрест — левая половина киноварь, правая ночь; лицо белое
  m.push().move(hx, 0, 0);
  m.lathe([[2.3, 29.5], [4.4, 31.2], [5.5, 33.5], [5.6, 38.6], [4.6, 40.8], [2.6, 42.0], [0, 42.5]], 8, { smooth: true, sz: 0.84,
    inks: k => (k >= 4 ? RED : { ...NIGHT, tone: 0.07 }) });
  {
    const zf = 4.95, zb = 3.4, face = [[-3.6, 39.2], [-3.9, 34.5], [-2.6, 31.6], [0, 29.8], [2.6, 31.6], [3.9, 34.5], [3.6, 39.2]], id = m.id();
    m.poly(face.map(([x, y]) => [x, y, zf]), { tone: 1, code: C.BONE, emis: 0, id });                // лицо белое — при любом свете
    for (let k = 0; k < face.length; k++) { const a = face[k], b = face[(k + 1) % face.length]; m.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], [a[0], a[1], zf], { ...BONE_D, id }); }
    const F = zf + 0.07, G = zf + 0.13, q = (x0, y0, x1, y1, ink, z = F) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { ...ink, id });
    m.box(-3.9, 39.2, zb, 3.9, 40.0, zf + 0.35, { ...NIGHT, id: m.id() });                     // поля тенью по лбу
    q(-3.5, 34.2, -0.5, 38.3, NIGHT);                                                         // левая глазница
    q(-2.3, 34.4, -1.7, 38.1, RED_S, G); q(-3.3, 36.6, -0.7, 37.2, RED_S, G);                 // крест — латинский, длинной ногой
    if (tk % 900 < 6) q(0.6, 36.4, 2.7, 36.95, NIGHT);                                         // моргает редко, если смотреть долго
    else { q(0.6, 36.3, 2.7, 38.2, NIGHT); q(1.95, 36.5, 2.5, 37.05, RED_S, G); }             // правый глаз — чёрный с красной искрой
    q(-1.1, 32.5, 1.1, 33.15, NIGHT); q(-1.1, 31.9, 1.1, 32.5, RED_S);                        // щель рта, нижняя губа
    const smile = [[-3.3, 34.5], [-2.2, 33.45], [-1.1, 32.75], [1.1, 32.75], [2.2, 33.45], [3.3, 34.5]];
    for (let k = 0; k < smile.length - 1; k++) { const a = smile[k], b = smile[k + 1]; m.quad([a[0], a[1] - 0.3, G], [b[0], b[1] - 0.3, G], [b[0], b[1] + 0.3, G], [a[0], a[1] + 0.3, G], { ...RED_S, id }); }
  }
  // колпак: три рога с бубенцами; кончики качаются
  const hs = Math.sin(tk * 0.009) * 0.8;
  for (const H of HORNS) {
    const n = H.pts.length, pts = H.pts.map(([x, y], k) => [x + hs * y / 8, 41.6 + y, H.z[0] + (H.z[1] - H.z[0]) * k / (n - 1)]);
    m.tube(pts, u => 1.25 - 0.8 * u, 5, { ...H.ink, cap: true });
    m.push().move(H.bell[0] + hs * H.bell[1] / 8, 41.6 + H.bell[1], H.z[1]).lathe([[0, -0.85], [0.85, 0], [0, 0.85]], 5, { smooth: true, ...BONE }).pop();
  }
  // горящий нимб — за головой, шире колпака: кольцо киновари; по верху язычки свечой, меняются медленно
  {
    const N = 30, loop = [], slow = Math.floor(tk / 16), hid = m.id();
    for (let k = 0; k <= N; k++) { const u = k / N * TAU; loop.push([Math.cos(u) * 11.5, 37 + Math.sin(u) * 11, -2.7]); }
    m.tube(loop, 0.55, 4, { ...RED_S, id: hid });
    for (let k = 0; k < N; k++) {
      const u = k / N * TAU;
      if (Math.sin(u) < -0.25 || k % 3) continue;
      const len = hh(k, slow, 7) * 2.9; if (len < 0.5) continue;
      const bx = Math.cos(u) * 11.5, by = 37 + Math.sin(u) * 11, ox = Math.cos(u) * 0.8, oy = Math.sin(u) * 0.8 + 0.5;
      m.tube([[bx, by, -2.7], [bx + ox * len * 0.6, by + oy * len * 0.6, -2.7], [bx + ox * len, by + oy * len, -2.7]], w => 0.62 * (1 - w * 0.92), 4, { ...CANDLE, id: m.id() });
    }
  }
  m.pop();
  // каскад: три вещи накрест из руки в руку; каждая вертится в полёте, в руке лежит остриём вверх
  const k0 = Math.floor(tk / THROW);
  for (let i = 0; i < 3; i++) {
    const k = k0 - (((k0 - i) % 3) + 3) % 3, dt = tk - k * THROW, n = (k - i) / 3, fromL = (k & 1) === 0;
    const a = fromL ? hand(sL, -1) : hand(sR, 1), b = fromL ? hand(sR, 1) : hand(sL, -1);
    const kind = KINDS[(((Math.floor(n / 6) * 3 + i) % KINDS.length) + KINDS.length) % KINDS.length];
    let wx, wy, ang;
    if (dt < FLY) { const u = dt / FLY, Hh = fromL ? HIGH : HIGH - 5; wx = a.throwP.x + (b.catchP.x - a.throwP.x) * u; wy = a.throwP.y + (b.catchP.y - a.throwP.y) * u - Math.sin(u * Math.PI) * Hh; ang = u * TAU * (fromL ? 1 : -1) + i * 2.1 - Math.PI / 2; }
    else { const h = fromL ? hR : hL; wx = h.x; wy = h.y - 2; ang = -Math.PI / 2 + (fromL ? 0.25 : -0.25); }
    const c = Math.cos(ang), s = Math.sin(ang), id = m.id();
    m.push().move(wx, up(wy), 4.9);
    for (const [kk, p, ink] of WEAPON_INK[kind]) { const X = kk * c - p * s, Y = -(kk * s + p * c); m.push().move(X, Y, 0).rotZ(-ang).box(-0.55, -0.55, -0.3, 0.55, 0.55, 0.3, { tone: ink.tone, code: ink.code, emis: 0, id }).pop(); }
    m.pop();
  }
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
export function buildBlock(m) {
  const X0 = -45.7, X1 = 30, D = 22, COLS = 6, ROWS = 8, G = 10.5, PW = (X1 - X0) / COLS, PH = (82 - G) / ROWS;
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
