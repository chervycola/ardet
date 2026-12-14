// ═══════════════════════════════════════
// ВЕЩИ КОЛЕЦ ОБЪЁМОМ — пачка 4: крупнейшие оставшиеся карточки.
// Оси формы: x — вправо, y — вверх, z — к смотрящему. tk — шаги мира, 60 в секунду.
// ═══════════════════════════════════════
import { C } from './mesh.js';

const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2;

const BONE = { tone: 0.95, code: 0, emis: 0 }, BONE_D = { tone: 0.72, code: 0, emis: 0 };
const ASH = { tone: 0.5, code: 0, emis: 0 };
const NIGHT = { tone: 0.04, code: 0, emis: 0 }, DARK = { tone: 0.12, code: 0, emis: 0 };
const WA = (tone, more) => ({ tone, code: C.WATER, emis: 0, ...more });
const CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 };
const SOOT = { tone: 0.09, code: 0, emis: 0 };
const STEEL = { tone: 0.46, code: 0, emis: 0 }, IRON = { tone: 0.28, code: 0, emis: 0 };
const RUST = { tone: 0.32, code: 0, emis: 0 };
const HAZE = { tone: 0.24, code: 0, emis: 0 };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// ── ТОКСИЧНОЕ ОЗЕРО: впадина с мёртвой водой, бетонная набережная, трубы ──
export function buildLake(m) {
  // бассейн — впалая поверхность воды
  const RX = 180, RZ = 110, DEPTH = 8;
  const wid = m.id();
  // тёмная вода — кольцо плоских полигонов
  const N = 24;
  for (let k = 0; k < N; k++) {
    const a0 = k / N * TAU, a1 = (k + 1) / N * TAU;
    const r0 = RX * 0.3, r1 = RX;
    const rz0 = RZ * 0.3, rz1 = RZ;
    // внутренний кусок
    m.quad(
      [Math.sin(a0) * r0, -DEPTH, Math.cos(a0) * rz0],
      [Math.sin(a1) * r0, -DEPTH, Math.cos(a1) * rz0],
      [0, -DEPTH - 1, 0], [0, -DEPTH - 1, 0],
      T(0.06, { id: wid })
    );
    // внешнее кольцо
    m.quad(
      [Math.sin(a0) * r1, -DEPTH + 0.3, Math.cos(a0) * rz1],
      [Math.sin(a1) * r1, -DEPTH + 0.3, Math.cos(a1) * rz1],
      [Math.sin(a1) * r0, -DEPTH, Math.cos(a1) * rz0],
      [Math.sin(a0) * r0, -DEPTH, Math.cos(a0) * rz0],
      T(0.09, { id: wid })
    );
  }
  // берег: бетонные плиты вокруг
  const slabs = m.id();
  for (let k = 0; k < N; k++) {
    const a0 = k / N * TAU, a1 = (k + 1) / N * TAU;
    const tone = 0.32 + hh(k, 3, 1) * 0.08;
    m.quad(
      [Math.sin(a0) * (RX + 12), 0, Math.cos(a0) * (RZ + 12)],
      [Math.sin(a1) * (RX + 12), 0, Math.cos(a1) * (RZ + 12)],
      [Math.sin(a1) * RX, -DEPTH + 0.3, Math.cos(a1) * RZ],
      [Math.sin(a0) * RX, -DEPTH + 0.3, Math.cos(a0) * RZ],
      T(tone, { id: slabs })
    );
  }
  // ограда: столбики и цепь
  for (let k = 0; k < 16; k++) {
    const a = (k + 0.5) / 16 * TAU;
    const px = Math.sin(a) * (RX + 16), pz = Math.cos(a) * (RZ + 16);
    m.box(px - 1.2, 0, pz - 1.2, px + 1.2, 14, pz + 1.2, T(0.3));
    m.box(px - 1.6, 14, pz - 1.6, px + 1.6, 15.2, pz + 1.6, T(0.36));
  }
  // трубы, торчащие из берега
  for (const [a, len] of [[0.8, 32], [2.2, 26], [4.0, 38], [5.4, 28]]) {
    const sx = Math.sin(a), sz = Math.cos(a);
    const bx = sx * (RX + 6), bz = sz * (RZ + 6);
    const ex = sx * (RX + 6 + len), ez = sz * (RZ + 6 + len);
    m.tube([[bx, 3, bz], [(bx + ex) / 2, 4.5, (bz + ez) / 2], [ex, 2, ez]], 3.2, 6, T(0.22));
    // подтёки из трубы
    m.box(bx - 2, -DEPTH + 0.4, bz - 2, bx + 2, 2, bz + 2, T(0.1));
  }
  // знак «ОПАСНО»: столб + щит
  m.box(-4, 0, RZ + 22, 4, 36, RZ + 24, T(0.3));
  m.box(-14, 28, RZ + 24, 14, 42, RZ + 25.5, T(0.82));
  m.box(-11, 30, RZ + 25.6, 11, 40, RZ + 26, T(0.14));
  return m;
}
export function liveLake(m, tk) {
  // лёгкая рябь: покачивание глубины воды
  const wobble = Math.sin(tk * 0.008) * 0.3;
  // only visual through shader time — no mesh rebuild needed
}

// ── РАВНИНА ЛУННОГО: плоская круглая площадка с камнями и туманной колонной ──
export function buildNocturnal(m) {
  const R = 120, H = 180;
  // плоская каменная площадка
  const pid = m.id();
  const NS = 20;
  for (let k = 0; k < NS; k++) {
    const a0 = k / NS * TAU, a1 = (k + 1) / NS * TAU;
    m.quad(
      [Math.sin(a0) * R, 0.5, Math.cos(a0) * R],
      [Math.sin(a1) * R, 0.5, Math.cos(a1) * R],
      [Math.sin(a1) * R * 0.3, 0.3, Math.cos(a1) * R * 0.3],
      [Math.sin(a0) * R * 0.3, 0.3, Math.cos(a0) * R * 0.3],
      T(0.22, { id: pid })
    );
  }
  // менгиры (вертикальные камни) по кругу
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * TAU + 0.3;
    const px = Math.sin(a) * (R * 0.65), pz = Math.cos(a) * (R * 0.65);
    const h = 20 + hh(k, 1, 5) * 24, w = 3 + hh(k, 2, 5) * 3;
    const tilt = (hh(k, 3, 5) - 0.5) * 0.08;
    m.push().move(px, 0, pz).rotZ(tilt);
    m.box(-w, 0, -w * 0.6, w, h, w * 0.6, T(0.28 + hh(k, 4, 5) * 0.1));
    m.box(-w - 0.4, h, -w * 0.6 - 0.3, w + 0.4, h + 1.6, w * 0.6 + 0.3, T(0.32));
    m.pop();
  }
  // центральная колонна: высокий столб тумана (каменный обелиск)
  m.push().move(0, 0, 0);
  m.lathe([[8, 0], [7.5, 10], [6, H * 0.4], [4.5, H * 0.7], [3, H * 0.9], [1.5, H], [0.5, H + 8]], 8, T(0.34));
  // основание
  m.box(-12, 0, -12, 12, 5, 12, T(0.26));
  m.box(-10, 5, -10, 10, 8, 10, T(0.3));
  m.pop();
  // разбитые камни у подножия
  for (let k = 0; k < 12; k++) {
    const a = hh(k, 7, 1) * TAU, r = 14 + hh(k, 8, 1) * 30;
    const px = Math.sin(a) * r, pz = Math.cos(a) * r;
    const w = 2 + hh(k, 9, 1) * 4, h = 1.5 + hh(k, 10, 1) * 3;
    m.box(px - w, 0, pz - w * 0.7, px + w, h, pz + w * 0.7, T(0.24 + hh(k, 11, 1) * 0.1));
  }
  return m;
}

// ── ЗАТОПЛЕННЫЙ ПОДВАЛ: бетонный короб, лестница вниз, тёмная вода внутри ──
export function buildBasement(m) {
  const X = 90, Z = 80, WH = 32, WT = 4, WATER = 6;
  // стены: П-образный короб (задняя + боковые), без передней
  m.box(-X, 0, -Z, X, WH, -Z + WT, STONE); // задняя
  m.box(-X, 0, -Z, -X + WT, WH, 0, STONE); // левая
  m.box(X - WT, 0, -Z, X, WH, 0, STONE);   // правая
  // передняя стена с проёмом (лестница)
  m.box(-X, 0, -WT, -20, WH, 0, STONE);
  m.box(20, 0, -WT, X, WH, 0, STONE);
  m.box(-20, 18, -WT, 20, WH, 0, STONE); // перемычка над проёмом
  // пол подвала (утоплен)
  m.box(-X + WT, -12, -Z + WT, X - WT, -12 + 1, -WT, T(0.18));
  // тёмная вода внутри
  const wid = m.id();
  m.quad(
    [-X + WT + 1, -12 + WATER, -Z + WT + 1],
    [X - WT - 1, -12 + WATER, -Z + WT + 1],
    [X - WT - 1, -12 + WATER, -WT - 1],
    [-X + WT + 1, -12 + WATER, -WT - 1],
    WA(0.06, { id: wid })
  );
  // лестница вниз: ступени от проёма
  for (let s = 0; s < 6; s++) {
    const sy = -s * 2, sz = -WT - s * 5;
    m.box(-14, sy - 2, sz - 5, 14, sy, sz, T(0.3));
  }
  // арматура торчит из стен
  for (let k = 0; k < 8; k++) {
    const side = k % 2 === 0 ? -X + WT : X - WT;
    const y = 8 + hh(k, 1, 3) * 16;
    const z = -Z + WT + 10 + hh(k, 2, 3) * (Z - 20);
    const len = 6 + hh(k, 3, 3) * 8;
    const dx = k % 2 === 0 ? 1 : -1;
    m.tube([[side, y, z], [side + dx * len, y + 2, z]], 0.5, 4, { ...RUST });
  }
  // обломки на полу
  for (let k = 0; k < 6; k++) {
    const px = -60 + hh(k, 5, 2) * 120, pz = -Z + 12 + hh(k, 6, 2) * 50;
    const w = 3 + hh(k, 7, 2) * 5, h = 1 + hh(k, 8, 2) * 3;
    m.box(px - w, -12 + WATER + 0.1, pz - w, px + w, -12 + WATER + h, pz + w, T(0.2 + hh(k, 9, 2) * 0.1));
  }
  return m;
}

// ── ВЫСОХШЕЕ РУСЛО: извилистая канава с камнями и сухими берегами ──
export function buildRiverbed(m) {
  const L = 110, D = 6, BW = 14;
  // канава — серия сегментов
  const pts = [];
  for (let k = 0; k <= 20; k++) {
    const u = k / 20;
    const x = (u - 0.5) * L * 2;
    const z = Math.sin(u * 3.5) * 18;
    pts.push([x, z]);
  }
  const rid = m.id();
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, z0] = pts[k], [x1, z1] = pts[k + 1];
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len * BW, nz = dx / len * BW;
    // берег
    m.quad([x0 + nx, 0, z0 + nz], [x1 + nx, 0, z1 + nz], [x1, -D, z1], [x0, -D, z0], T(0.28 + hh(k, 1, 4) * 0.08, { id: rid }));
    m.quad([x0, -D, z0], [x1, -D, z1], [x1 - nx, 0, z1 - nz], [x0 - nx, 0, z0 - nz], T(0.26 + hh(k, 2, 4) * 0.08, { id: rid }));
    // дно
    m.quad([x0 - nx * 0.3, -D - 1, z0 - nz * 0.3], [x1 - nx * 0.3, -D - 1, z1 - nz * 0.3],
      [x1 + nx * 0.3, -D - 1, z1 + nz * 0.3], [x0 + nx * 0.3, -D - 1, z0 + nz * 0.3], T(0.16, { id: rid }));
  }
  // камни на дне и берегах
  for (let k = 0; k < 20; k++) {
    const idx = Math.floor(hh(k, 1, 7) * (pts.length - 1));
    const [bx, bz] = pts[idx];
    const off = (hh(k, 2, 7) - 0.5) * BW * 1.4;
    const nx = -1; // approximate
    const px = bx + off * 0.5, pz = bz + off * 0.3;
    const w = 1.5 + hh(k, 3, 7) * 4, h = 1 + hh(k, 4, 7) * 3;
    const y = hh(k, 5, 7) < 0.5 ? -D : -1;
    m.box(px - w, y, pz - w * 0.7, px + w, y + h, pz + w * 0.7, T(0.3 + hh(k, 6, 7) * 0.12));
  }
  // сухая трава на берегах (вертикальные полоски)
  for (let k = 0; k < 14; k++) {
    const idx = Math.floor(hh(k, 10, 7) * (pts.length - 1));
    const [bx, bz] = pts[idx];
    const side = hh(k, 11, 7) < 0.5 ? 1 : -1;
    const px = bx + side * (BW + 4 + hh(k, 12, 7) * 8);
    const pz = bz + side * (hh(k, 13, 7) - 0.5) * 10;
    const h = 4 + hh(k, 14, 7) * 6;
    m.box(px - 0.3, 0, pz - 0.3, px + 0.3, h, pz + 0.3, T(0.26 + hh(k, 15, 7) * 0.14));
  }
  return m;
}

// ── ГНЕЗДО ВОРОНА: высокое мёртвое дерево с гнездом наверху ──
export function buildRaven(m) {
  const TH = 90, TR = 5;
  // ствол — сухое скрученное дерево
  m.lathe([[TR, 0], [TR * 0.95, 10], [TR * 0.85, 30], [TR * 0.7, 50], [TR * 0.5, 70], [TR * 0.3, TH]], 7, T(0.18));
  // основание: корни
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU + 0.4;
    const rx = Math.sin(a), rz = Math.cos(a);
    m.tube([[rx * TR, 2, rz * TR], [rx * (TR + 10), 0.5, rz * (TR + 10)], [rx * (TR + 16), -1, rz * (TR + 16)]], 1.8, 4, T(0.15));
  }
  // ветки: голые сучья
  const branches = [[0.4, 50, 22, 0.1], [1.6, 60, 18, -0.15], [2.8, 55, 20, 0.08], [4.2, 65, 16, -0.12], [5.1, 45, 24, 0.14]];
  for (const [a, by, len, tilt] of branches) {
    const sx = Math.sin(a), sz = Math.cos(a);
    m.tube([
      [sx * TR * 0.6, by, sz * TR * 0.6],
      [sx * (TR + len * 0.5), by + tilt * len * 0.5 + 4, sz * (TR + len * 0.5)],
      [sx * (TR + len), by + tilt * len + 2, sz * (TR + len)]
    ], 1.2, 4, T(0.16));
    // суб-ветка
    if (hh(a, 1, 5) > 0.3) {
      const ex = sx * (TR + len * 0.7), ez = sz * (TR + len * 0.7), ey = by + tilt * len * 0.7 + 3;
      m.tube([[ex, ey, ez], [ex + sx * 8, ey + 5, ez + sz * 8]], 0.6, 3, T(0.14));
    }
  }
  // гнездо: переплетённая чаша наверху ствола
  const GY = TH - 4, GR = 10;
  // чаша из палочек
  for (let k = 0; k < 12; k++) {
    const a0 = k / 12 * TAU, a1 = (k + 2) / 12 * TAU;
    m.tube([
      [Math.sin(a0) * GR, GY, Math.cos(a0) * GR],
      [Math.sin((a0 + a1) / 2) * GR * 0.7, GY + 3, Math.cos((a0 + a1) / 2) * GR * 0.7],
      [Math.sin(a1) * GR, GY, Math.cos(a1) * GR]
    ], 0.6, 3, T(0.14));
  }
  // обод гнезда
  const nestPts = [];
  for (let k = 0; k <= 12; k++) {
    const a = k / 12 * TAU;
    nestPts.push([Math.sin(a) * GR, GY + 4, Math.cos(a) * GR]);
  }
  m.tube(nestPts, 1.2, 4, T(0.16));
  return m;
}

// ── КРЕСТ НА ХОЛМЕ: каменное основание, железный крест, мох ──
export function buildCross(m) {
  const CH = 80, CW = 36, CT = 4, AH = 56;
  // холм (пирамидальный постамент)
  m.box(-24, 0, -24, 24, 12, 24, T(0.3));
  m.box(-18, 12, -18, 18, 20, 18, T(0.32));
  m.box(-12, 20, -12, 12, 26, 12, T(0.34));
  // крест
  const y0 = 26;
  // вертикальная балка
  m.box(-CT / 2, y0, -CT / 2, CT / 2, y0 + CH, CT / 2, T(0.42));
  // горизонтальная балка
  m.box(-CW / 2, y0 + AH, -CT / 2, CW / 2, y0 + AH + CT, CT / 2, T(0.42));
  // рёбра жёсткости на перекрестии
  m.box(-CT / 2 - 1, y0 + AH - 1, -CT / 2 - 0.5, CT / 2 + 1, y0 + AH + CT + 1, CT / 2 + 0.5, T(0.38));
  // основание креста: плита
  m.box(-CT - 2, y0, -CT - 2, CT + 2, y0 + 3, CT + 2, T(0.36));
  // мох на камнях (зеленоватые пятна)
  for (let k = 0; k < 6; k++) {
    const px = -16 + hh(k, 1, 9) * 32, pz = -16 + hh(k, 2, 9) * 32;
    const y = hh(k, 3, 9) < 0.5 ? 12.1 : 20.1;
    const w = 2 + hh(k, 4, 9) * 4;
    m.quad([px - w, y, pz - w], [px + w, y, pz - w], [px + w, y, pz + w], [px - w, y, pz + w], T(0.22));
  }
  return m;
}

// ── ПРОПАСТЬ: трещина в земле, камни у краёв, тьма внутри ──
export function buildPit(m) {
  const L = 70, W = 50, D = 40;
  // края пропасти: неровные стены вниз
  const pid = m.id();
  const NP = 16;
  for (let k = 0; k < NP; k++) {
    const a0 = k / NP * TAU, a1 = (k + 1) / NP * TAU;
    const r0x = L * (0.8 + hh(k, 1, 6) * 0.4);
    const r0z = W * (0.8 + hh(k, 1, 6) * 0.4);
    const r1x = L * (0.8 + hh(k + 1, 1, 6) * 0.4);
    const r1z = W * (0.8 + hh(k + 1, 1, 6) * 0.4);
    // стена пропасти
    m.quad(
      [Math.sin(a0) * r0x, 0, Math.cos(a0) * r0z],
      [Math.sin(a1) * r1x, 0, Math.cos(a1) * r1z],
      [Math.sin(a1) * r1x * 0.6, -D, Math.cos(a1) * r1z * 0.6],
      [Math.sin(a0) * r0x * 0.6, -D, Math.cos(a0) * r0z * 0.6],
      T(0.14 + hh(k, 2, 6) * 0.1, { id: pid })
    );
  }
  // дно — тьма
  m.quad([-L * 0.4, -D, -W * 0.4], [L * 0.4, -D, -W * 0.4], [L * 0.4, -D, W * 0.4], [-L * 0.4, -D, W * 0.4], T(0.03, { id: pid }));
  // камни у края
  for (let k = 0; k < 10; k++) {
    const a = hh(k, 5, 6) * TAU;
    const r = L * 0.9 + hh(k, 6, 6) * 16;
    const rz = W * 0.9 + hh(k, 6, 6) * 16;
    const px = Math.sin(a) * r, pz = Math.cos(a) * rz;
    const w = 2 + hh(k, 7, 6) * 5, h = 1.5 + hh(k, 8, 6) * 4;
    m.box(px - w, -1, pz - w * 0.7, px + w, h, pz + w * 0.7, T(0.24 + hh(k, 9, 6) * 0.1));
  }
  // пара корней свисает в пропасть
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + 1;
    const sx = Math.sin(a), sz = Math.cos(a);
    m.tube([
      [sx * L * 0.85, 0, sz * W * 0.85],
      [sx * L * 0.6, -D * 0.4, sz * W * 0.6],
      [sx * L * 0.5, -D * 0.7, sz * W * 0.5]
    ], 0.8, 4, T(0.14));
  }
  return m;
}

// ── ПОЖАРЫ: горящий район — остов здания в пламени ──
export function buildFire(m, g, opt) {
  // каркас здания
  const BX = 46, BZ = 36, BH = 48;
  m.box(-BX, 0, -BZ, BX, 4, BZ, T(0.18)); // фундамент
  // стены с дырами (частично обрушены)
  for (const [fx, fz, fw, fh] of [[-BX, BZ, BX * 2, BH], [BX, BZ, 0, BH], [-BX, -BZ, BX * 2, BH], [-BX, BZ, 0, BH]]) {
    // упрощённый фасад
  }
  // упрощённые стойки по углам
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    m.box(sx * (BX - 3), 4, sz * (BZ - 3), sx * BX, BH, sz * BZ, T(0.16));
  }
  // обломки стен
  for (let k = 0; k < 6; k++) {
    const px = -BX + 6 + hh(k, 1, 8) * (BX * 2 - 12);
    const pz = -BZ + 6 + hh(k, 2, 8) * (BZ * 2 - 12);
    const w = 4 + hh(k, 3, 8) * 8, h = 6 + hh(k, 4, 8) * 20;
    m.box(px - w / 2, 4, pz - 1.5, px + w / 2, 4 + h, pz + 1.5, T(0.14 + hh(k, 5, 8) * 0.08));
  }
  // крыша провалена — остатки перекрытия
  for (let k = 0; k < 4; k++) {
    const pz = -BZ + 8 + k * (BZ * 2 - 16) / 3;
    m.box(-BX + 3, BH - 2, pz - 1, BX - 3, BH, pz + 1, T(0.2));
  }
  // огонь: тёплые пятна (свечные боксы)
  const fid = m.id();
  for (let k = 0; k < 8; k++) {
    const px = -BX + 8 + hh(k, 10, 8) * (BX * 2 - 16);
    const pz = -BZ + 8 + hh(k, 11, 8) * (BZ * 2 - 16);
    const fy = 4 + hh(k, 12, 8) * (BH - 16);
    const fw = 3 + hh(k, 13, 8) * 5, fh = 4 + hh(k, 14, 8) * 8;
    m.box(px - fw, fy, pz - 1, px + fw, fy + fh, pz + 1, { ...CANDLE, id: fid });
  }
  return m;
}

// ── БРЕВНО У КОСТРА: лежит комлем к огню, кора стёрта сверху ──
export function buildFirelog(m) {
  const L = 56, R0 = 5, R1 = 7;
  const N = 8;
  const prof = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const r = R0 + (R1 - R0) * t;
    prof.push([r, -L / 2 + L * t]);
  }
  m.push();
  m.rotX(Math.PI / 2);
  m.rotY(Math.PI / 2);
  m.ink(WOOD);
  m.lathe(prof, N, { cap: 'ud', smooth: true });
  m.pop();

  // стёртая кора сверху — светлая полоса
  const sid = m.id();
  m.ink(BONE_D);
  for (let i = 0; i < 6; i++) {
    const lx = -L / 2 + 6 + i * 7;
    m.box(lx, R0 + 1.5, -2, lx + 5, R0 + 2.8, 2, { id: sid });
  }

  // спил — годовые кольца
  m.ink(T(0.3));
  m.box(-L / 2 - 0.5, -R0, -R0, -L / 2, R0, R0, {});

  // комель — кромка пеплом
  m.ink(ASH);
  m.box(L / 2, -R1, -R1, L / 2 + 0.5, R1, R1, {});

  // трещины коры
  const cid = m.id();
  m.ink(NIGHT);
  for (let i = 0; i < 5; i++) {
    const cx = -L / 2 + 5 + hh(i, 77, 3) * (L - 10);
    const ca = hh(i, 78, 3) * TAU;
    const cr = R0 + (R1 - R0) * ((cx + L / 2) / L) - 0.5;
    m.box(cx - 0.3, cr * Math.sin(ca) - 0.5, cr * Math.cos(ca) - 0.3,
          cx + 0.3, cr * Math.sin(ca) + 1.5, cr * Math.cos(ca) + 0.3, { id: cid });
  }

  return m;
}

export const FIELD4_BUILDS = [
  ['lake', buildLake, 1, [0, 0], [[-190, 190, -120, 120]], [-192, 192, -122, 122]],
  ['nocturnal', buildNocturnal, 1, [0, 0], [[-124, 124, -124, 124]], [-126, 126, -126, 126]],
  ['basement', buildBasement, 1, [0, 0], [[-92, 92, -82, 2]], [-94, 94, -84, 2]],
  ['riverbed', buildRiverbed, 1, [0, 0], [[-112, 112, -32, 32]], [-114, 114, -34, 34]],
  ['raven', buildRaven, 1, [0, 0], [[-8, 8, -8, 8]], [-18, 18, -18, 18]],
  ['cross', buildCross, 1, [0, 0], [[-26, 26, -26, 26]], [-28, 28, -28, 28]],
  ['pit', buildPit, 1, [0, 0], [[-72, 72, -52, 52]], [-74, 74, -54, 54]],
  ['fire_sf', buildFire, 1, [0, 0], [[-48, 14, -38, 38]], [-50, 14, -40, 40]],
  ['fire_la', buildFire, 1, [0, 0], [[-14, 48, -38, 38]], [-14, 50, -40, 40]],
  ['firelog', buildFirelog, 1, [0, 0], [[-30, 30, -8, 8]], [-32, 32, -10, 10]],
];
