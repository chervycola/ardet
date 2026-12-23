// ═══════════════════════════════════════
// БАРХАНЫ ЗА ОГНЁМ (юг). На карте прежней игры дюны юга сжаты по вертикали, как всё на ней: гребень через каждые 9–16 точек. В объёме
// карта и мир — одна мера, и за огнём, где дюны в полную силу, это стояло частоколом: двадцать пять единиц вверх на шестнадцати —
// выше странника и круче, чем пускает ход. Здесь пустыня — в меру идущего: гребень через сотню-другую шагов, наветренный склон
// пологий — поднимаешься легко, подветренный под тридцать градусов — съезжаешь; за каждым гребнем — следующий. Гребни лежат поперёк
// дороги наружу, гнутся и рвутся, как у барханов; между полями дюн — ровный песок. Карты прежней игры это не касается (src/world/relief.js).
// ═══════════════════════════════════════
import { TOWN, RINGS_D, FIRE_W, warpedDist } from '../src/world/disc.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (ix, iy, s) => { let n = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul(s | 0, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// числа: LEN — от гребня до гребня, H — высота, WIND — доля наветренного склона, IN — на скольких единицах от огня пустыня берёт своё
// LOW — у дальней кромки барханы сходят на нет: там W забегает вперёд, и на ровном его видно целиком; дальше — только песок
// LANE — напротив прохода ветер прометает жёлоб: [x оси, полуширина, доля барханов на оси]. По нему назад видно огонь — «обратно — всегда»
export const DUNE = { LEN: 212, H: 33, WIND: 0.62, IN: 170, LOW: [560, 860, 0.2], LANE: [12676, 210, 0.22] };
// профиль бархана 0…1 по доле u от подошвы до подошвы: подъём выпуклый, гребень, осыпь
export function dune(u) {
  u -= Math.floor(u);
  if (u < DUNE.WIND) { const k = u / DUNE.WIND; return k * k * (3 - 2 * k) * 0.55 + k * 0.45; }
  const k = (u - DUNE.WIND) / (1 - DUNE.WIND);
  return 1 - k * (1 + 0.3 * (1 - k));                         // осыпь: у гребня круче, к подошве ложится
}
// высота пустыни в точке мира; out — сколько единиц за огнём
export function desertAt(x, y, out = 0) {
  const low = 1 - (1 - DUNE.LOW[2]) * smooth((out - DUNE.LOW[0]) / (DUNE.LOW[1] - DUNE.LOW[0]));
  const ln = (x - DUNE.LANE[0]) / DUNE.LANE[1], lane = 1 - (1 - DUNE.LANE[2]) * Math.exp(-ln * ln);
  const wob = (noise(x / 260, y / 260, 41) - 0.5) * 1.5 + (noise(x / 110, y / 130, 42) - 0.5) * 0.24;   // гребни гнутся серпом
  const field = 0.3 + 0.7 * smooth((noise(x / 520, y / 380, 43) - 0.24) / 0.4);                        // поля дюн и ровный песок
  const tall = 0.62 + 0.76 * noise(x / 230 + 7.3, y / 230, 44);
  const small = dune(y / 61 + (noise(x / 74, y / 74, 45) - 0.5) * 1.1);                                // мелкая гряда поверх больших
  return 17 + (10 + 16 * low) * noise(x / 610, y / 610, 46) + low * (DUNE.H * lane * field * tall * dune(y / DUNE.LEN + wob) + 3.2 * small * (0.4 + 0.6 * field));
}
// высота земли в объёме: h — по карте прежней игры; за огнём на юге — пустыня. У самой кромки — прежняя
export function desertHeight(x, y, h) {
  const ds = y - TOWN.y1;
  if (ds < 6400) return h;
  const side = ds - Math.max(x - TOWN.x1, TOWN.x0 - x), w = smooth((side + 160) / 420);
  if (w <= 0) return h;
  const out = warpedDist(x, y) - RINGS_D - FIRE_W, k = w * smooth(out / DUNE.IN);
  return k > 0 ? h + (desertAt(x, y, out) - h) * k : h;
}
