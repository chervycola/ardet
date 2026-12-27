// ═══════════════════════════════════════
// ПОЕЗД И ГОРЯЩАЯ МУСОРКА В ОБЪЁМЕ — два места, где фигура живёт внутри вещи (слово автора 11.12: «делай … машиниста
// с бесом»). Из граней, по рисункам игры, в их мерах (точки рисунка): sprites/locations/canon.js trainBody — паровоз
// носом в землю у тупика, корма задрана, вагоны легли набок к северу от пути; машинист в будке, на своём месте,
// в профиль, лицом вперёд, у руки красная ручка, пломба цела; dumpsterBody — бак в куче хлама, трафарет, откинутая
// крышка; sprites/npcs/dumpster.js — бес: это дым самой мусорки, он собирается в рогатого тощего демона, когда
// подходишь (руки подняты, пальцы в мудре, глаза тлеют киноварью), и расходится в дым, когда отошёл.
// Поезд в мире крупнее рисунка (TRAIN_K): тогда машинист в свой рост умещается в будке, а котёл выходит выше человека.
// Оси форм: x вправо (в мерах рисунка места), y вверх от земли, z на юг (к смотрящему). Имён тут нет.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE, NIGHT, CANDLE, FLAME } from './models.js';
import { buildFolk } from './figures.js';

const TAU = Math.PI * 2;
const NIGHT_S = { tone: 0, code: C.NIGHT, emis: 0 }, BONE_S = { tone: 1, code: C.BONE, emis: 0 }, RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
const lerp = (a, b, u) => a + (b - a) * u;
const ball = (m, x, y, z, r, ink, n = 6) => m.push().move(x, y, z).lathe([[0, -r], [r * 0.8, -r * 0.6], [r, 0], [r * 0.8, r * 0.6], [0, r]], n, { smooth: true, ...ink }).pop();
// клуб пара или дыма: три кома под одним номером — контур обводит весь клуб, а не шарик
const cloud = (m, x, y, z, r, ink, sd = 0) => { const id = m.id(); for (let q = 0; q < 3; q++) { const a = sd * 1.7 + q * 2.1, d = r * 0.55; ball(m, x + Math.cos(a) * d, y + Math.sin(a * 1.3) * d * 0.6, z + Math.sin(a) * d * 0.7, r * (0.78 - q * 0.1), { ...ink, id }, 6); } };
// отметина на стене, глядящей на юг (плоскость z), и на стене, глядящей на север
const mark = (m, x0, y0, x1, y1, z, ink) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], ink);
// язык огня: оболочка кольцами; низ одной краской, верх другой (доля split); клонится и вьётся по шагу мира
function tongue(m, bx, by, bz, H, hw, i, tk, lean, lo, hi, split = 0.55) {
  const J = 6, N = 5; let prev = null;
  for (let j = 0; j <= J; j++) {
    const u = j / J, r = j === J ? 0.06 : Math.max(0.3, hw * Math.pow(1 - u, 0.85)) * (u < 0.12 ? 0.75 + 2 * u : 1);
    const cx = bx + Math.sin(tk * 0.055 + i * 1.3 + u * H * 0.32) * u * 2.2 + lean * u * u, cz = bz + Math.sin(tk * 0.047 + i * 2.1 + u * H * 0.29) * u * 1.2, ring = [];
    for (let q = 0; q < N; q++) { const an = q / N * TAU + i; ring.push([cx + Math.sin(an) * r, by + u * H, cz + Math.cos(an) * r * 0.8]); }
    if (prev) for (let q = 0; q < N; q++) { const q2 = (q + 1) % N; m.quad(prev[q], prev[q2], ring[q2], ring[q], u <= split + 1e-6 ? lo : hi); }
    prev = ring;
  }
}
const flick = (tk, i) => 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(tk * (0.07 + i * 0.013) + i * 2.3) * Math.sin(tk * 0.029 + i * 1.7));   // высота языка — как в игре

// ── ПОЕЗД ──
export const TRAIN_K = 1.6;
export const TRAIN_LEAN = Math.atan(0.2);                       // крен паровоза: 0,2 точки на точку, нос ниже (рисунок: lean)
const ZT = -7 / TRAIN_K;                                         // ось пути: вытравленные в земле рельсы — в 7 точках к северу от низа места
const LX = 24;                                                   // где крен равен нулю (вторая ведущая ось)
// точка паровоза (в мерах рисунка: x — по рисунку места, y — над рельсом, z — от оси пути) → в оси формы поезда
export function trainPoint(x, y, z = 0) {
  const c = Math.cos(TRAIN_LEAN), s = Math.sin(TRAIN_LEAN);
  return [LX + (x - LX) * c - y * s - 60, (x - LX) * s + y * c, ZT + z];
}
export const TRAIN_CAB = { x: 37.5, floor: 15.2, z: 5.0, eye: [36, 29.5] };   // где стоит машинист (на подножке у ближнего окна); середина протёртого круга в окне
export const TRAIN_STACK = [7, 40.6];                                     // верх трубы — оттуда пар
export const MACHINIST = { coat: '#2a2a2a', coat2: '#1a1a1a', head: 'peaked', headC: '#1a1a1a', len: 'short', act: 'idle', dir: 1, ph: 2 };   // фуражка; стоит на своём месте

// плита с круглым проёмом (пыльное стекло с протёртым кругом): прямоугольник в плоскости z минус круг
function plateWithHole(m, x0, y0, x1, y1, z, cx, cy, r, ink, n = 16) {
  const as = [];
  for (let k = 0; k < n; k++) as.push(k / n * TAU);
  for (const [px, py] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) as.push((Math.atan2(py - cy, px - cx) + TAU) % TAU);
  as.sort((a, b) => a - b);
  const edge = a => { const dx = Math.cos(a), dy = Math.sin(a); let t = 1e9; if (dx > 1e-9) t = Math.min(t, (x1 - cx) / dx); if (dx < -1e-9) t = Math.min(t, (x0 - cx) / dx); if (dy > 1e-9) t = Math.min(t, (y1 - cy) / dy); if (dy < -1e-9) t = Math.min(t, (y0 - cy) / dy); return [cx + dx * t, cy + dy * t, z]; };
  for (let k = 0; k < as.length; k++) {
    const a = as[k], b = k + 1 < as.length ? as[k + 1] : as[0] + TAU;
    if (b - a < 1e-6) continue;
    m.quad([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z], edge(a), edge(b), [cx + Math.cos(b) * r, cy + Math.sin(b) * r, z], ink);
  }
}

// колесо: ось вдоль z; обод светлее, восемь спиц и ступица — отметинами по наружной стороне (sd — с какой стороны)
function wheel(m, x, y, R, zc, sd) {
  const DARK = T(0.11), RIM = T(0.4), z0 = zc - 0.6;
  m.push().move(x, y, z0).rotX(Math.PI / 2).lathe([[R, 0], [R, 1.2]], 12, { ...DARK, smooth: true, cap: 'ud', id: m.id() }).pop();
  m.push().move(x, y, z0 + 0.25).rotX(Math.PI / 2).lathe([[R + 0.35, 0], [R + 0.35, 0.7]], 12, { ...RIM, smooth: true, id: m.id() }).pop();
  const zf = zc + sd * 0.66, id = m.id();
  for (let a = 0; a < 8; a++) { const u = a * Math.PI / 4, c = Math.cos(u), s = Math.sin(u), w = 0.22; m.quad([x - s * w, y + c * w, zf], [x + c * (R - 0.5) - s * w, y + s * (R - 0.5) + c * w, zf], [x + c * (R - 0.5) + s * w, y + s * (R - 0.5) - c * w, zf], [x + s * w, y - c * w, zf], T(0.46, { id })); }
  m.poly(Array.from({ length: 6 }, (_, k) => [x + Math.cos(k / 6 * TAU) * 0.8, y + Math.sin(k / 6 * TAU) * 0.8, zf + sd * 0.03]), T(0.7, { id: m.id() }));
}

// вагон на боку: x0 — начало, len — длина; ближняя сторона (z = zn) — днище с тележками, осями торчком и колёсами плашмя;
// верх — бок в выцветшей краске с окнами без стёкол и дверью; на одном — мел штрихами
function wagon(m, x0, len, zn, v, chalk, roll = 0) {
  const H = 11, D = 10, zb = zn - D, MG = T(0.3), MG_L = T(0.4), UND = T(0.13);
  m.push().move(0, 0, zn).rotX(roll).move(0, 0, -zn);                                                       // привалился: дальний край приподнят
  m.box(x0, 0, zb, x0 + len, H, zn, { ...UND, skip: 'u', id: m.id() });
  // бок, ставший верхом: слева краска светлее; окна — в ряд, у крыши (дальний край); дверь посередине
  { const id = m.id(); m.quad([x0, H, zn], [x0 + len * 0.35, H, zn], [x0 + len * 0.35, H, zb], [x0, H, zb], { ...MG_L, id }); m.quad([x0 + len * 0.35, H, zn], [x0 + len, H, zn], [x0 + len, H, zb], [x0 + len * 0.35, H, zb], { ...MG, id }); }
  { const id = m.id(), e = H + 0.05; for (let k = 0; x0 + 3 + k * 5 + 3 < x0 + len - 2; k++) { const wx = x0 + 3 + k * 5; m.quad([wx, e, zb + 3.6], [wx + 3, e, zb + 3.6], [wx + 3, e, zb + 1.2], [wx, e, zb + 1.2], { ...NIGHT_S, id }); if (hh(k, v, 3) < 0.35) m.quad([wx + 2, e + 0.03, zb + 2.6], [wx + 3, e + 0.03, zb + 2.6], [wx + 3, e + 0.03, zb + 1.6], [wx + 2, e + 0.03, zb + 1.6], T(0.6, { id: m.id() })); }   // осколок
    const dx = x0 + (len >> 1) - 2; m.quad([dx, e, zb + 8.6], [dx + 5, e, zb + 8.6], [dx + 5, e, zb + 1.2], [dx, e, zb + 1.2], T(0.2, { id: m.id() })); m.quad([dx + 4, e + 0.03, zb + 8], [dx + 4.5, e + 0.03, zb + 8], [dx + 4.5, e + 0.03, zb + 1.8], [dx + 4, e + 0.03, zb + 1.8], { ...NIGHT_S, id: m.id() }); }
  if (chalk) { const id = m.id(), e = H + 0.06; for (const [row, from, to, s0] of [[zb + 6.2, 2, len - 3, 21], [zb + 8, 4, len - 10, 23]]) for (let cx = x0 + from, k = 0; cx < x0 + to; k++) { const h = hh(k, v, s0); if (h < 0.16) { cx += 2; continue; } m.quad([cx, e, row + 0.5], [cx + 0.6, e, row + 0.5], [cx + 0.6, e, row - (h < 0.7 ? 0.5 : 1.3)], [cx, e, row - (h < 0.7 ? 0.5 : 1.3)], { ...BONE_S, id }); cx += h > 0.55 ? 2 : 1; } }
  // крыша ушла от нас: дальняя стенка — выпуклая кромка
  m.box(x0 + 0.5, 1, zb - 1.2, x0 + len - 0.5, H - 1, zb, { ...T(0.2), id: m.id() });
  // днище к нам: настил досками, балки по краям
  { const id = m.id(), z = zn + 0.05; for (let k = 2; k < len - 1; k += 3) mark(m, x0 + k, 1.2, x0 + k + 0.35, H - 1.2, z, { ...NIGHT_S, id }); mark(m, x0, H - 1, x0 + len, H, z, T(0.3, { id: m.id() })); mark(m, x0, 0, x0 + len, 1, z, T(0.2, { id: m.id() })); }
  for (const ex of [x0 - 2, x0 + len]) for (const y of [2.2, 5.6]) m.box(ex, y, zn - 3.2, ex + 2, y + 2, zn - 1.2, { ...T(0.24), id: m.id() });   // буфера
  const bogies = [x0 + 3, x0 + len - 11], mid = x0 + (len >> 1);
  m.box(mid - 4, 4, zn, mid + 3, 8, zn + 1.5, { ...T(0.15), id: m.id() });                                   // ящик меж тележек
  m.tube([[bogies[0] + 8, 2.6, zn + 0.8], [mid, 1.2, zn + 1.1], [bogies[1], 2.6, zn + 0.8]], 0.25, 3, T(0.1));   // тяга провисла
  for (const bx of bogies) {
    m.box(bx, 3, zn, bx + 8, 8, zn + 2, { ...T(0.2), id: m.id() });
    { const id = m.id(); for (let k = 0; k < 3; k++) mark(m, bx + 2, 4.2 + k * 1.1, bx + 6 - (k === 1 ? 0 : 1), 4.8 + k * 1.1, zn + 2.05, T(k === 1 ? 0.1 : 0.34, { id })); }   // рессора листами
    for (const ax of [bx + 1.5, bx + 6.5]) {
      m.tube([[ax, 0.6, zn + 2.6], [ax, H - 0.4, zn + 2.6]], 0.4, 5, T(0.3));                               // ось торчком
      for (const wy of [H - 1.4, 0.3]) { m.push().move(ax, wy, zn + 2.6).lathe([[2.9, 0], [2.9, 0.9]], 10, { ...T(0.12), smooth: true, cap: 'ud', id: m.id() }).pop(); m.push().move(ax, wy + 0.92, zn + 2.6).lathe([[2.0, 0], [0.5, 0.02]], 8, { ...T(0.34), id: m.id() }).pop(); }   // колёса плашмя, сверху ржа
    }
  }
  m.pop();
}

// поезд: неподвижное. Начало осей — низ места посередине (как у всех форм мест); мера — точки рисунка (в мир — ×TRAIN_K)
export function buildTrain(m) {
  const BOIL = T(0.17), BAND = T(0.09), SMOKE = T(0.12), FRAME = T(0.3), CAB = T(0.2), ROOF = T(0.4), TANK = T(0.22), RUST = T(0.32), STEEL = T(0.55);
  m.push().move(-60, 0, ZT);
  // земля у носа: отвал
  m.push().move(-4, 0, 0).lathe([[7.5, 0], [5.2, 1.8], [2.4, 3], [0, 3.3]], 8, { ...T(0.2), sz: 0.75, id: m.id() }).pop();
  // ── паровоз: всё, что ниже, стоит с креном ──
  m.push().move(LX, 0, 0).rotZ(TRAIN_LEAN).move(-LX, 0, 0);
  const W2 = 7.2;
  m.box(-2, 12, -W2, 48, 14, W2, { ...FRAME, id: m.id() });                                                  // рама и площадка
  for (const sd of [-1, 1]) {
    const zc = sd * (W2 - 0.9);
    wheel(m, 1, 4, 3, zc, sd);                                                                              // переднее — в земле
    for (const wx of [12, 24, 36]) wheel(m, wx, 6, 5, zc, sd);                                              // ведущие: задние висят над рельсом
    const zr = sd * (W2 + 0.35);
    m.box(12, 6.4, Math.min(zr, zr + sd * 0.6), 37, 7.4, Math.max(zr, zr + sd * 0.6), { ...STEEL, id: m.id() });   // спарник
    m.box(-1, 7, Math.min(sd * (W2 - 0.8), sd * (W2 + 2.2)), 7, 11, Math.max(sd * (W2 - 0.8), sd * (W2 + 2.2)), { ...T(0.24), id: m.id() });   // цилиндр
    m.box(7, 8.7, Math.min(zr, zr + sd * 0.5), 13, 9.3, Math.max(zr, zr + sd * 0.5), { ...STEEL, id: m.id() });   // шток к ведущему
    // бак сбоку: короб с заклёпками, горловина; ржа пятнами
    const z0 = sd * 5.6, z1 = sd * 8.6, zo = z1 + sd * 0.05;
    m.box(10, 14, Math.min(z0, z1), 30, 22, Math.max(z0, z1), { ...TANK, id: m.id() });
    m.box(24, 22, Math.min(sd * 6.2, sd * 8), 27, 23, Math.max(sd * 6.2, sd * 8), { ...T(0.28), id: m.id() });
    { const id = m.id(); for (let k = 0; k < 9; k++) { mark(m, 12 + k * 2, 20.2, 12.5 + k * 2, 20.7, zo, T(0.5, { id })); mark(m, 12 + k * 2, 15.2, 12.5 + k * 2, 15.7, zo, T(0.4, { id })); } }
    { const id = m.id(); for (let k = 0; k < 12; k++) if (hh(k, sd + 2, 5) < 0.6) { const x = 11 + hh(k, sd + 2, 7) * 17, y = 15 + hh(k, sd + 2, 9) * 5; mark(m, x, y, x + 0.8 + hh(k, 1, 3), y + 0.8 + (hh(k, 2, 3) < 0.3 ? 1 : 0), zo + sd * 0.02, { ...RUST, id }); } }
  }
  // котёл цилиндром, бандажи; дымовая коробка темнее, дверца; фонарь мёртвый — стекло пеплом
  m.push().move(3, 21.5, 0).rotZ(-Math.PI / 2).lathe([[7.4, 0], [7.4, 28]], 14, { ...BOIL, smooth: true, id: m.id() }).pop();
  for (const bx of [9, 16, 23]) m.push().move(bx, 21.5, 0).rotZ(-Math.PI / 2).lathe([[7.62, 0], [7.62, 1]], 14, { ...BAND, smooth: true, id: m.id() }).pop();
  m.push().move(-1, 21.5, 0).rotZ(-Math.PI / 2).lathe([[7.7, 0], [7.7, 4]], 14, { ...SMOKE, smooth: true, cap: 'd', id: m.id() }).pop();
  m.push().move(-1.3, 21.5, 0).rotZ(-Math.PI / 2).lathe([[5.6, 0], [5.6, 0.3]], 12, { ...T(0.2), smooth: true, cap: 'd', id: m.id() }).pop();
  m.box(-1.9, 21.1, -0.4, -1.3, 21.9, 5.2, { ...T(0.4), id: m.id() });                                       // засов дверцы
  m.box(-0.5, 29.2, -1.5, 2.5, 33.2, 1.5, { ...T(0.08), id: m.id() });
  m.quad([-0.56, 30, 1], [-0.56, 30, -1], [-0.56, 32.4, -1], [-0.56, 32.4, 1], T(0.55, { id: m.id() }));
  // труба раструбом, внутри темно; ржа поясом
  m.push().move(7, 0, 0).lathe([[2, 28], [2, 37], [3.2, 38], [4, 40.2]], 10, { ...T(0.2), smooth: true, id: m.id() }).pop();
  m.push().move(7, 0, 0).lathe([[2.06, 32.4], [2.06, 33.6]], 10, { ...RUST, smooth: true, id: m.id() }).pop();
  m.poly(m.ring(10, 40.1, 3.5, 3.5).map(([x, y, z]) => [x + 7, y, z]), { ...NIGHT_S, id: m.id() });
  // сухопарник и песочница — куполами; свисток
  m.push().move(17, 0, 0).lathe([[3, 28.3], [3, 31], [2.2, 32.4], [0, 33]], 10, { ...T(0.22), smooth: true, id: m.id() }).pop();
  m.push().move(23.5, 0, 0).lathe([[2.5, 28.3], [2.5, 30.3], [1.8, 31.4], [0, 31.8]], 10, { ...T(0.22), smooth: true, id: m.id() }).pop();
  m.tube([[28.2, 28, 0], [28.2, 34, 0]], 0.35, 4, T(0.5)); m.box(27.2, 34, -1, 29.2, 35, 1, { ...T(0.4), id: m.id() });
  // будка: стены с оконными проёмами, крыша навесом; ближнее стекло в пыли с протёртым кругом, дальнее — светлое
  { const X0 = 29, X1 = 47, Y0 = 14, Y1 = 36, ZW = 8.2, wx0 = 32, wx1 = 44, wy0 = 24, wy1 = 34;
    m.quad([X0, Y0, ZW], [X0, Y0, -ZW], [X0, Y1, -ZW], [X0, Y1, ZW], { ...CAB, id: m.id() });                // передняя стенка (к котлу)
    m.quad([X1, Y0, -ZW], [X1, Y0, ZW], [X1, 26, ZW], [X1, 26, -ZW], { ...CAB, id: m.id() });                // задняя — по пояс, выше открыто
    for (const sd of [-1, 1]) {
      const z = sd * ZW, id = m.id(), w = (a, b, c, d) => m.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], { ...CAB, id });
      w(X0, Y0, X1, wy0); w(X0, wy1, X1, Y1); w(X0, wy0, wx0, wy1); w(wx1, wy0, X1, wy1);
      const fid = m.id(), zo = z + sd * 0.25, fr = (a, b, c, d) => m.box(a, b, Math.min(z, zo), c, d, Math.max(z, zo), { ...T(0.5), id: fid });   // рама окна
      fr(wx0 - 0.6, wy1, wx1 + 0.6, wy1 + 0.6); fr(wx0 - 0.6, wy0 - 0.6, wx1 + 0.6, wy0); fr(wx0 - 0.6, wy0, wx0, wy1); fr(wx1, wy0, wx1 + 0.6, wy1);
      if (sd > 0) plateWithHole(m, wx0, wy0, wx1, wy1, z - 0.1, TRAIN_CAB.eye[0], TRAIN_CAB.eye[1], 2.7, T(0.46, { id: m.id() }));
      else m.quad([wx0, wy0, z + 0.1], [wx1, wy0, z + 0.1], [wx1, wy1, z + 0.1], [wx0, wy1, z + 0.1], T(0.78, { id: m.id() }));
      // табличка под окном — номер стёрт; поручень; подножки
      mark(m, 34, 18, 42, 22, z + sd * 0.06, T(0.3, { id: m.id() })); { const nid = m.id(); for (let k = 0; k < 3; k++) mark(m, 36 + k * 2, 19.6, 36.7 + k * 2, 20.3, z + sd * 0.1, T(0.5, { id: nid })); }
      m.tube([[44.6, 15, z + sd * 0.5], [44.6, 30, z + sd * 0.5]], 0.25, 4, STEEL);
      m.box(41, 7, Math.min(z, z + sd * 2.2), 45, 7.8, Math.max(z, z + sd * 2.2), { ...T(0.2), id: m.id() }); m.box(42, 9.6, Math.min(z, z + sd * 2), 45, 10.4, Math.max(z, z + sd * 2), { ...T(0.2), id: m.id() });
    }
    m.box(X0 - 1, Y1, -ZW - 1.1, X1 + 1, Y1 + 0.9, ZW + 1.1, { ...ROOF, id: m.id() }); m.box(X0, Y1 + 0.9, -ZW * 0.6, X1, Y1 + 1.6, ZW * 0.6, { ...ROOF, id: m.id() });
    m.box(34, 14, 2.4, 41, 15.2, 7.6, { ...T(0.16), id: m.id() });                                             // подножка: с неё машинист достаёт до протёртого круга
    // красная ручка у руки машиниста и пломба — цела
    m.box(29.3, 27.4, 4.4, 30.6, 28.1, 5.1, { ...FLAME, id: m.id() }); m.box(30.3, 28.1, 4.5, 30.8, 29.6, 5.0, { ...FLAME, id: m.id() });
    m.box(30.2, 26.4, 4.5, 30.7, 26.9, 5.0, { ...RED_S, id: m.id() });
  }
  // путеочиститель — в земле; буферный брус; сцепка сзади перекручена
  { const id = m.id(); for (let k = 0; k < 5; k++) m.box(-5 + k, 6 + k * 0.2, -6.5, -4.4 + k, 12 - k, 6.5, T(k & 1 ? 0.14 : 0.1, { id })); }
  m.box(-3, 13, -7.5, 0, 16, 7.5, { ...T(0.26), id: m.id() });
  m.box(47, 10.5, -0.6, 50, 11.6, 0.6, { ...T(0.1), id: m.id() }); m.box(49.4, 8.6, -0.5, 50.2, 10.6, 0.5, { ...T(0.5), id: m.id() });
  m.pop();
  // ── вагоны легли набок — с пути, к северу; сцепка оборвана ──
  const zn = (-12 + 7) / TRAIN_K;
  wagon(m, 51, 35, zn, 3, true, 0.3); wagon(m, 89, 31, zn, 7, false, 0.42);
  m.pop();
  return m;
}
// следы поезда на земле (в мерах формы): паровоз и два вагона
export const TRAIN_FEET = [[-65, -11, ZT - 9, ZT + 9], [-9.5, 26.5, ZT + (-12 + 7) / TRAIN_K - 11.5, ZT + (-12 + 7) / TRAIN_K + 3], [28.5, 60.5, ZT + (-12 + 7) / TRAIN_K - 11.5, ZT + (-12 + 7) / TRAIN_K + 3]];

// пар из трубы — идёт, как шёл: клубы растут, сносятся ветром и тают (wx — ветер игры вдоль x); меры мира
export function buildSteam(m, tk, wx = 0) {
  for (let i = 0; i < 12; i++) {
    const age = (tk * 0.3 + i * 9) % 108, u = age / 108, r = (1.1 + 2.8 * u) * (1 - u * u * u) * TRAIN_K * 0.8;
    if (r < 0.3) continue;
    cloud(m, age * wx * 0.6 * TRAIN_K + Math.sin(age * 0.11 + i) * (1 + u * 2) * 1.2, age * 0.3 * TRAIN_K + 1, Math.cos(age * 0.07 + i * 2.1) * (0.6 + u * 1.5), r, T(u < 0.4 ? 0.92 : 0.7), i);
  }
  return m;
}
// машинист: на своём месте, лицом вперёд (к носу), стоит по крену будки; дышит — и только. Дёрнули стоп-кран
// (deeds.js, «СТОП-КРАН») — «чуть поворачивает голову — не к тебе, к ручке»: look 0…1 (deedfx.js brakeLook)
export function buildMachinist(m, tk, look = 0) {
  m.push().rotX(TRAIN_LEAN);
  buildFolk(m, look ? { ...MACHINIST, look: -0.03 * look, nod: -0.14 * look } : MACHINIST, tk);   // ручка — прямо перед ним, чуть ниже глаза: взгляд опускается к ней (замер: 0,3° до ручки), не к окну
  m.pop();
  return m;
}

// ── ГОРЯЩАЯ МУСОРКА ──
// трафарет на баке — буквами игры (sprites/locations/canon.js STENCIL; main.js передаёт их сюда)
export const DUMP_WORDS = [['SYSTEM', 12, 18], ['SUICIDE', 10, 25]];
// «M» у игры в три точки шириной, и вблизи на баке читалось «SYSTEH»; она в слове последняя — в объёме ей есть куда стать в пять
export const dumpFont = f => (f ? { ...f, M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'] } : f);
const DX = x => x - 24, DY = y => 47 - y;                         // рисунок места → оси формы: середина бака, земля кучи
const zFront = y => 10 + (y - 8) / 27 * 1.5;                      // передняя стенка бака на высоте y: кверху шире
export function buildDumpster(m, font0 = null) {
  const font = dumpFont(font0);
  const PLATE = T(0.24), DK = T(0.12);
  // куча: тёмный холм хлама вокруг бака, мелкие светлые обломки
  m.lathe([[46, 0], [38, 3.4], [26, 6.4], [14, 8.4], [0, 9]], 12, { ...T(0.1), sz: 0.5, id: m.id() });
  { const id = m.id(); for (let k = 0; k < 34; k++) { const a = hh(k, 1, 71) * TAU, q = 0.3 + hh(k, 2, 71) * 0.62, x = Math.sin(a) * 46 * q, z = Math.cos(a) * 23 * q, y = 9 * (1 - q) * 0.95 + 0.1, s = 0.5 + hh(k, 3, 71) * 0.8; if (Math.abs(x) < 21 && Math.abs(z) < 12.5) continue; m.box(x - s, y, z - s * 0.6, x + s, y + 0.5, z + s * 0.6, T(hh(k, 4, 71) < 0.5 ? 0.7 : 0.5, { id })); } }
  // бак: шире кверху, без верха; изнутри закопчён; рёбра жёсткости; край
  m.taper(-17.5, -10, 17.5, 10, 8, -19.5, -11.5, 19.5, 11.5, 35, { ...PLATE, skip: 'ud', id: m.id() });
  m.taper(-12, -6, 12, 6, 0, -17.5, -10, 17.5, 10, 8, { ...DK, skip: 'ud', id: m.id() });   // низ уходит в кучу до земли: куча сгорает раньше бака, и без низа он повисал в воздухе
  m.taper(-16.9, -9.4, 16.9, 9.4, 8.2, -18.9, -10.9, 18.9, 10.9, 34.9, { ...NIGHT, skip: 'u', id: m.id() });   // нутро — тьма
  { const id = m.id(); for (const x of [-16, -8, 0, 8, 16]) for (const sd of [-1, 1]) { const z0 = sd * (10 + 0.05), z1 = sd * (11.5 + 0.05); m.quad([x - 0.3, 8, z0], [x + 0.3, 8, z0], [x + 0.3, 34, z1], [x - 0.3, 34, z1], T(0.14, { id })); } }
  { const id = m.id(), t = 0.9; for (const [a, b, c, d] of [[-20.2, 11.3, 20.2, 12.4], [-20.2, -12.4, 20.2, -11.3], [-20.2, -11.3, -19.2, 11.3], [19.2, -11.3, 20.2, 11.3]]) m.box(a, 34.4, b, c, 34.4 + t, d, { ...DK, id }); }
  // краска вспучена жаром, ржа — по передней стенке
  { const id = m.id(); for (let k = 0; k < 26; k++) { const x = DX(6 + hh(k, 1, 3) * 36), y = DY(14 + hh(k, 1, 5) * 24); mark(m, x, y, x + 1 + (k & 1), y + 1, zFront(y) + 0.05, T(hh(k, 1, 7) < 0.5 ? 0.24 : 0.12, { id })); } }
  // трафарет: буквы костью, краска потекла
  if (font) { const id = m.id(); for (const [word, x0, y0] of DUMP_WORDS) [...word].forEach((ch, i) => { (font[ch] || []).forEach((row, j) => { for (let k = 0; k < row.length; k++) if (row[k] === 'X') { const x = DX(x0 + i * 4 + k), y = DY(y0 + j); mark(m, x, y - 1, x + 1, y, zFront(y) + 0.09, { ...BONE_S, id }); } }); if (hh(i, x0, 3) < 0.45) { const x = DX(x0 + i * 4 + (i % 3)), y = DY(y0 + 5); mark(m, x, y - 1 - (i & 1), x + 1, y, zFront(y) + 0.09, T(0.6, { id })); } }); }
  // крышка откинута назад: стоит за баком, рёбра к нам
  m.box(-16, 35, -13.2, 16, 44.5, -12.4, { ...PLATE, id: m.id() });
  { const id = m.id(); for (let k = 0; k < 4; k++) m.box(-16 + k * 9, 35.5, -12.4, -14 + k * 9, 41.5, -11.9, T(0.2, { id })); }
  // хлам привалили к баку
  { const id = m.id(); for (let x = -20; x <= 20; x += 2) { const h = 3 + hh(x, 9, 5) * 4; m.box(x, 7, 10.2, x + 2, 7 + h, 12.2 + hh(x, 3, 5) * 1.5, T(hh(x, 1, 7) < 0.12 ? 0.6 : hh(x, 2, 5) < 0.5 ? 0.3 : 0.14, { id })); } }
  // палки торчат; бумаги
  for (const [ax, ay, bx, by, z] of [[-12, 36, -4, 28, 13], [50, 38, 58, 30, 10], [30, 44, 37, 36, 17], [-2, 44, 4, 40, 18]]) m.tube([[DX(ax), DY(ay) - 2, z], [DX(bx), DY(by), z - 1.5]], 0.35, 3, { ...T(0.3), cap: true });
  { const id = m.id(); for (const [px, py, w, z] of [[-16, 42, 4, 15], [18, 44, 3, 19], [44, 45, 4, 16], [60, 41, 3, 9], [-6, 30, 3, 12.6], [52, 33, 3, 6]]) { const x = DX(px), y = Math.max(0.3, DY(py) - 3); m.quad([x, y, z + 1.2], [x + w, y, z + 1.2], [x + w, y + 0.4, z - 1], [x, y + 0.4, z - 1], T(0.9, { id })); } }
  // кинескоп — слева спереди: экран мёртвый, трещина
  { const x0 = DX(-14), x1 = DX(0), y0 = 3, y1 = 14, z0 = 12, z1 = 20; m.box(x0, y0, z0, x1, y1, z1, { ...T(0.14), id: m.id() });
    mark(m, x0 + 2, y0 + 3, x1 - 3, y1 - 2, z1 + 0.05, T(0.74, { id: m.id() })); const id = m.id(); for (let k = 0; k < 3; k++) mark(m, x0 + 5 + k, y1 - 4 - k, x0 + 6 + k, y1 - 3 - k, z1 + 0.1, T(0.3, { id })); }
  // покрышка — справа, привалена набок
  m.push().move(DX(51), 7, 13).rotX(Math.PI / 2 - 0.35).rotZ(0.2).lathe([[3.4, -1.6], [6.6, -1.6], [7, 0], [6.6, 1.6], [3.4, 1.6], [3.4, -1.6]], 12, { ...T(0.1), id: m.id() }).pop();
  // мешки: белый спереди, чёрный рядом
  m.push().move(DX(6.5), 0, 16).lathe([[0.3, 0], [4.2, 1], [4.6, 4], [3, 6.6], [0.8, 8]], 7, { ...T(0.86), smooth: true, id: m.id() }).pop();
  m.push().move(DX(30.5), 0, 17).lathe([[0.3, 0], [4.2, 1], [4.4, 3.6], [2.8, 6], [0.6, 7.2]], 7, { ...T(0.07), smooth: true, id: m.id() }).pop();
  // вывеска мелким шрифтом — на колышке слева; ящик мерча — справа: футболки с трафаретом, ценник
  m.box(DX(-19) - 0.4, 0, 8.6, DX(-19) + 0.4, 17, 9.4, { ...T(0.3), id: m.id() });
  m.box(DX(-23), 16, 9.4, DX(-14), 21, 9.9, { ...T(0.88), id: m.id() }); { const id = m.id(); for (let k = 0; k < 7; k++) mark(m, DX(-22 + k), 18 - (k & 1), DX(-22 + k) + 0.7, 18.7 - (k & 1), 9.95, T(0.14, { id })); }
  m.box(DX(60), 0, 2, DX(72), 11, 10, { ...T(0.3), id: m.id() });
  { const id = m.id(), rid = m.id(); for (const fx of [61, 65, 68]) { m.box(DX(fx), 11, 4, DX(fx) + 3, 13, 8, T(0.05, { id })); mark(m, DX(fx) + 1, 11.6, DX(fx) + 2, 12.6, 8.05, { ...RED_S, id: rid }); } }
  m.box(DX(70), 11, 5, DX(72), 13.4, 5.4, { ...T(0.9), id: m.id() });
  return m;
}
export const DUMP_FEET = [[-21, 21, -14, 13], [-38.5, -23.5, 11, 21], [35.5, 48.5, 1, 11]];   // бак, кинескоп, ящик

// что у мусорки живёт: раскалённый край, огонь из бака и очаги по куче, искры, столб дыма и бес.
// st — память беса: { pres, last }; near — рядом ли идущий (ближе 150); wx — ветер игры вдоль x
export function stepDemon(st, tk, near) {
  const glimpse = ((Math.floor(tk) % 1800) + 1800) % 1800 < 360, want = near ? 1 : glimpse ? 0.55 : 0;   // издали — раз в полминуты ненадолго
  if (st.last === undefined || st.last < 0) st.pres = want;                                             // первый кадр — как застали
  else for (let s = Math.min(8, Math.max(0, Math.floor(tk) - st.last)); s > 0; s--) st.pres += (want - st.pres) * (want > st.pres ? 1 / 180 : 1 / 240);
  st.last = Math.floor(tk);
  return st.pres * st.pres * (3 - 2 * st.pres);
}
export function buildDumpsterLive(m, tk, k = 0, wx = 0) {
  const GOLD = { ...CANDLE, emis: 2 }, lean = wx * 4;
  // раскалённый край: тлеет пятнами
  { const cid = m.id(), rid = m.id(), ph = (Math.floor(tk) >> 4) & 7; for (let q = 0; q < 40; q += 2) if (hh(q, ph, 3) < 0.6) { const x = DX(4 + q); m.box(x, 35.3, 11.4, x + 2, 35.7, 12.5, hh(q, Math.floor(tk) >> 4, 5) < 0.3 ? { ...GOLD, id: cid } : { ...FLAME, id: rid }); } }
  // огонь из бака: дальние языки — выше и тоньше, целиком киноварью; ближние — низ свечой
  { const lo = { ...GOLD, id: m.id() }, hi = { ...FLAME, id: m.id() };
    [[11, 21, 1.5], [18, 25, 1.5], [24, 23, 1.5], [30, 18, 1.5]].forEach(([bx, hb, wb], i) => tongue(m, DX(4 + bx), 34, -4, hb * flick(tk, i + 7), wb * 0.9, i + 7, tk, lean, hi, hi));
    [[3, 8, 3], [8, 13, 4], [14, 17, 5], [20, 19, 5], [26, 15, 4], [32, 11, 4], [37, 7, 3]].forEach(([bx, hb, wb], i) => tongue(m, DX(4 + bx), 34, 2 + (i & 1) * 2.5, hb * flick(tk, i), wb * 0.62, i, tk, lean, lo, hi));
    [[3, 6, 2], [6, 9, 3], [9, 5, 2]].forEach(([bx, hb, wb], i) => tongue(m, DX(-12 + bx), 13.5, 14, hb * flick(tk, i + 12), wb * 0.6, i + 12, tk, lean * 0.75, lo, hi));       // за кинескопом
    [[3, 7, 3], [6, 5, 2]].forEach(([bx, hb, wb], i) => tongue(m, DX(46 + bx), 12, 12, hb * flick(tk, i + 16), wb * 0.6, i + 16, tk, lean * 0.75, lo, hi)); }               // у покрышки
  // искры
  { const cid = m.id(), rid = m.id(); for (let i = 0; i < 5; i++) { const a = ((tk * 0.6 + i * 19) % 60) / 60, x = DX(12 + i * 6) + Math.sin(a * 6 + i) * 3 + a * wx * 16, y = 49 + a * 30, s = 0.45 * (1 - a * 0.6); m.box(x - s, y - s, 1 - s, x + s, y + s, 1 + s, a < 0.4 ? { ...GOLD, id: cid } : { ...FLAME, id: rid }); } }
  // столб дыма от бака — всегда; выше — шире, его сносит ветром
  const SL = T(0.55), SM = T(0.37), SD = T(0.19);
  for (let i = 0; i < 14; i++) {
    const age = (tk * 0.35 + i * 13) % 90, u = age / 90, r = (2 + u * 3.5) * (0.45 + 0.55 * (1 - u)) * (1 - 0.3 * k);
    cloud(m, Math.sin(age * 0.09 + i) * (2 + u * 5) + u * u * wx * 26, 43 + age * (k > 0.3 ? 0.36 : 0.5), -3 + Math.cos(age * 0.07 + i * 1.9) * (1 + u * 3), r, u < 0.5 ? SM : SD, i);
  }
  if (k < 0.03) return m;
  // ── бес: дым собрался по скелету (от бака вверх): талия, грудь, плечи, локти, кисти, голова ──
  const top = 69, ox = Math.sin(tk * 0.012) * 1.5 + wx * 3, j = (a, s) => Math.sin(tk * 0.02 + a * 1.7 + s) * (1 - k) * 6, g = 0.45 + 0.55 * k;
  const S = { waist: [ox, top], chest: [ox, top + 14], shL: [ox - 10, top + 18], shR: [ox + 10, top + 18], elL: [ox - 19, top + 11], elR: [ox + 19, top + 11], wrL: [ox - 20, top + 30], wrR: [ox + 20, top + 30], head: [ox, top + 29] };
  const puff = (x, y, z, rad, a) => { if (a > 0.06) ball(m, x, y, z, rad * (0.55 + 0.45 * Math.min(1, a * 1.7)), a > 0.42 ? SL : SM, 6); };
  for (let i = 0; i <= 7; i++) {                                                         // торс: к поясу тает в дым — клочья, не бочка
    const u = i / 7, y = lerp(S.waist[1], S.chest[1], u) + Math.sin(tk * 0.03 + i) * 0.6, w = lerp(2, 6, u);
    for (const s of [-1, 1]) puff(ox + s * w * (0.5 + 0.3 * hh(i, s, 3)) + j(i, s), y, (hh(i, s, 7) - 0.5) * 2.4, lerp(1.8, 3.2, u), k * lerp(0.18, 0.6, u) * (0.75 + 0.25 * hh(i, s, 5)));
    if (i > 2) puff(ox + j(i, 0), y, 0.9, lerp(1.5, 2.6, u), k * lerp(0.2, 0.55, u));
  }
  if (k > 0.5) { const id = m.id(); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) m.box(ox + (s < 0 ? -4.6 : 1.6), S.chest[1] - 3.6 - i * 3, 2.6, ox + (s < 0 ? -1.6 : 4.6), S.chest[1] - 2.8 - i * 3, 3.3, T(0.1, { id })); }   // рёбра — тощий
  const limb = (a, b, n, rad, side) => {                                               // рука — цельная кость дыма и дымка вокруг
    for (let i = 0; i <= n; i++) if (i % 3 === 1) puff(lerp(a[0], b[0], i / n) + j(i, side) * 1.4, lerp(a[1], b[1], i / n), 0.5, rad + 0.6, k * 0.32);
    m.tube([[a[0] + j(0, side) * 0.3, a[1], 0], [b[0] + j(n, side) * 0.3, b[1], 0.6]], 0.75 * g, 4, SL);
  };
  limb(S.shL, S.elL, 6, 1.8, -1); limb(S.elL, S.wrL, 9, 1.4, -2); limb(S.shR, S.elR, 6, 1.8, 1); limb(S.elR, S.wrR, 9, 1.4, 2);
  puff(S.chest[0], S.chest[1] + 3, 0, 4, k * 0.8);                                         // плечевой пояс
  // кисти: ладонь, три пальца вверх, кольцо большого и указательного — мудра
  for (const [wx0, wy, s] of [[S.wrL[0], S.wrL[1], -1], [S.wrR[0], S.wrR[1], 1]]) {
    const id = m.id();
    m.box(wx0 - 1.5 * g, wy - 2 * g, 0, wx0 + 1.5 * g, wy + 2 * g, 1.2, { ...SM, id });
    for (let f = 0; f < 3; f++) { const fx = wx0 + s * (f * 2 - 1) * g; m.tube([[fx, wy + 2 * g, 0.6], [fx + s * (f - 1) * 0.5, wy + (7 + (f === 1 ? 1 : 0)) * g, 0.6]], 0.42 * g, 3, { ...SL, id, cap: true }); }
    const rx = wx0 - s * 3 * g; m.push().move(rx, wy + 1.2 * g, 0.9).rotX(Math.PI / 2).lathe([[0.75 * g, -0.3], [1.5 * g, -0.3], [1.5 * g, 0.3], [0.75 * g, 0.3], [0.75 * g, -0.3]], 8, { ...SL, id: m.id() }).pop();
  }
  // голова: тощее лицо клином, рога лирой, уши острые; глаза тлеют
  { const [hx, hy] = S.head, zf = 2.2, zb = -2.2, id = m.id(), W = yy => (yy < 2 ? Math.sqrt(Math.max(0, 30 - yy * yy * 0.55)) : lerp(4, 1, (yy - 2) / 4)) * g;
    const ys = [-7, -5, -3, -1, 1, 2, 4, 6], R2 = ys.map(yy => [hx + W(yy), hy - yy * g]), L2 = ys.map(yy => [hx - W(yy), hy - yy * g]), out = [...R2, ...L2.reverse()];
    m.poly(out.map(([x, y]) => [x, y, zf]), { ...SM, id }); m.poly(out.slice().reverse().map(([x, y]) => [x, y, zb]), { ...SD, id });
    for (let q = 0; q < out.length; q++) { const a = out[q], b = out[(q + 1) % out.length]; m.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], [a[0], a[1], zf], { ...(q < 3 || q > out.length - 4 ? SL : SD), id }); }
    for (const s of [-1, 1]) {
      const hp = []; for (let i = 0; i <= 10; i += 2) { const u = i / 10; hp.push([hx + s * (3 + u * 5 - u * u * 4) * g, hy + (6 + u * 9) * g, 0.2 - u * 0.8]); }
      m.tube(hp, u => (1.05 - 0.85 * u) * g, 4, { ...SD, cap: true });                                                           // рог серпом: вверх-наружу, кончик внутрь
      m.tri([hx + s * 5.2 * g, hy + 0.2 * g, 0.4], [hx + s * 5.6 * g, hy + 2.2 * g, 0.4], [hx + s * 8.6 * g, hy + 3.4 * g, 0], { ...SL, id: m.id() });   // ухо острое
    }
    const z = zf + 0.06, dk = { ...NIGHT_S, id: m.id() }, eye = { ...FLAME, id: m.id() };
    for (const s of [-1, 1]) { mark(m, hx + (s < 0 ? -3.4 : 1.2) * g, hy + 2.7 * g, hx + (s < 0 ? -1.2 : 3.4) * g, hy + 3.3 * g, z, dk); mark(m, hx + (s < 0 ? -3.2 : 1.6) * g, hy + 1.5 * g, hx + (s < 0 ? -1.6 : 3.2) * g, hy + 2.3 * g, z + 0.04, eye); mark(m, hx + s * 4.2 * g - 0.4 * g, hy - 3.2 * g, hx + s * 4.2 * g + 0.4 * g, hy - 1.2 * g, z, dk); }   // брови, глаза тлеют, скулы впали
    mark(m, hx - 0.4 * g, hy + 4.6 * g, hx + 0.4 * g, hy + 6.6 * g, z, dk); mark(m, hx - 1.3 * g, hy + 5.2 * g, hx + 1.3 * g, hy + 5.9 * g, z, dk);   // знак во лбу
    mark(m, hx - 0.4 * g, hy - 1.8 * g, hx + 0.4 * g, hy + 0.4 * g, z, dk); mark(m, hx - 2.3 * g, hy - 3.7 * g, hx + 2.3 * g, hy - 3.0 * g, z, dk);   // нос; рот — ровной чертой
  }
  return m;
}
