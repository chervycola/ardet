// ═══════════════════════════════════════
// КРОМКА ОГНЯ — низкий пал там, где костёр сейчас догорает до новой земли (weave/BURN_2026-12-27.md; мера и время — burn.js). Не стена, как у
// края: пламя по щиколотку и по колено, рваное, через него идут свободно — «дорога назад открыта». На дороге огня нет: земле там нечем
// гореть; у костра, бревна, W и у всего, что остаётся, он расступается. Рисуют языки тем же шаблоном, что огонь кольца (render.js FLAME_VS).
// Язык стоит на своём месте обхода и растёт вместе с кромкой: номера удваиваются, когда круг становится вдвое длиннее, — прежние не прыгают.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { RINGS_D } from '../src/world/disc.js';
import { frontAt, frontLen, frontU, frontSides, inTown, vnoise, F_MIN } from './burn.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (a, b, c = 0) => { let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, turn = (x, y) => Math.min(0.9999, (Math.atan2(y, x) / TAU + 1) % 1);

// STEP — через сколько единиц язык (от половины до целого: номера удваиваются), NEAR — до какой дали от идущего языки есть, H — рост, R — полуширина,
// FAR — а каждый четвёртый — до этой дали и выше ростом: издали кромка — нитка на горизонте, как огонь края; SHARE — какая доля мест горит, GAP — на сколько огонь отходит от того, что остаётся; RISE — за сколько пути огонь входит в силу
export const PAL = { STEP: 10, NEAR: 1150, H: [2.6, 8.5], R: [1.3, 3], SHARE: 0.8, GAP: 13, RISE: 26, LIGHT: 300, FAR: 2600 };
const EMBER = 4;
// номеров на круг: степень двойки, чтобы шаг был не больше STEP
export const slotsOf = F => 1 << Math.max(5, Math.ceil(Math.log2(frontLen(F) / PAL.STEP)));
// доля силы: первые минуты костёр — просто костёр; у стоящей кромки (дошла до непройденной эпохи) огонь ниже — тлеет и ждёт
export const palForce = (F, waits = false) => smooth((F - F_MIN) / PAL.RISE) * (F >= RINGS_D - 1 ? 0 : waits ? 0.62 : 1);        // дошёл до огня края — дальше горит он

// языки вокруг идущего: at — [x, y] мира, cx, cy — середина сцены, ground(x, y) — высота земли, free(x, y) — дорога ли здесь (огня нет), stay — [[x, y, r]…]
// что остаётся: огонь расступается. Отдаёт по восемь чисел на язык — как rimfire.js: X, Y, Z, рост, полуширина, зерно, fall, вид
export function palFlames(F, { at, cx, cy, ground, free = () => false, stay = [], waits = false }) {
  const force = palForce(F, waits); if (force <= 0.02) return new Float32Array(0);
  const n = slotsOf(F), L = frontLen(F), step = L / n, k0 = Math.round(frontU(at[0], at[1], F) * n), half = F >= 0 && inTown(at[0], at[1]) ? n >> 1 : Math.min(n >> 1, Math.ceil(PAL.FAR * 1.6 / step) + 2), near = Math.ceil(PAL.NEAR * 1.6 / step) + 2, out = [], ash = [];
  for (let j = -half; j < (half * 2 >= n ? n - half : half); j++) {
    const i = ((k0 + j) % n + n) % n, away = !(i & 3); if (!away && Math.abs(j) > near) continue;
    const u = i / n, id = Math.round(u * 65536), h = c => hash(id, 3, c), p = frontAt(u, F), d = Math.hypot(p.x - at[0], p.y - at[1]); if (d > (away ? PAL.FAR : PAL.NEAR)) continue;
    const x = p.x + p.nx * (h(1) - 0.5) * 5, y = p.y + p.ny * (h(1) - 0.5) * 5;
    if (free(x, y) || stay.some(q => Math.hypot(x - q[0], y - q[1]) < q[2] + PAL.GAP)) continue;
    // кромка живёт кусками: где сухая трава гуще — горит, где голо — прогал. Трава стоит на земле, а не на обходе: круг растёт, а рисунок огня не скачет
    const w = vnoise(p.x, p.y, 84) * 0.7 + vnoise(p.x, p.y, 210) * 0.3, far = 1 - smooth((d - PAL.NEAR + 330) / 330), big = Math.pow(h(2), 1.8);
    if (h(3) > PAL.SHARE * (0.45 + 0.75 * w)) { if (d < 420 && h(4) < 0.7) ash.push(x - cx, ground(x, y), y - cy, 0.4 + 0.35 * h(5), 1.5 + 2 * h(6), h(7), 0, EMBER + turn(p.nx, p.ny)); continue; }
    // номера только что удвоились — новые языки (нечётные; среди видных издали — каждый второй) встают не разом, а растут, пока шаг уходит от половины
    const grow = smooth((step / PAL.STEP - 0.5) * 4), near1 = far * (i & 1 ? grow : 1), tall = 1 + 3.4 * smooth((d - 800) / 1600), far1 = away ? tall * smooth((d - PAL.NEAR + 330) / 330) * (i & 4 ? grow : 1) : 0, tip = Math.max(near1, far1); if (tip < 0.04) continue;
    out.push(x - cx, ground(x, y), y - cy, lerp(PAL.H[0], PAL.H[1], clamp(0.62 * big + 0.42 * w * h(8), 0, 1)) * force * tip, lerp(PAL.R[0], PAL.R[1], big) * (0.6 + 0.4 * force) * (0.4 + 0.6 * Math.min(1, tip)) * (far1 > near1 ? tall : 1), h(7), 0, 1 + turn(p.nx, p.ny));
  }
  return Float32Array.from([...out, ...ash]);
}

// свет кромки у ног идущего: до двух огней, стоят по обходу через GAP и сменяются плавно — пятно не едет за ногами
const GAP = 190;
export function palLights(F, x, y, { cx, cy, ground, waits = false }) {
  const force = palForce(F, waits), out = []; if (force <= 0.02) return out;
  const n = Math.max(1, Math.round(frontLen(F) / GAP)), on = new Map(); for (const [u0, w] of frontSides(x, y, F)) { const u = u0 * n, k0 = Math.round(u); for (let j = -1; j <= 1; j++) { const i = (((k0 + j) % n) + n) % n; on.set(i, Math.max(on.get(i) || 0, smooth(1.35 - Math.abs(u - k0 - j)) * w)); } }
  for (const [i, w] of on) {
    const p = frontAt(i / n, F), d = Math.hypot(p.x - x, p.y - y), k = w * smooth((PAL.LIGHT - d) / 170) * force;
    if (k > 0.03) out.push({ X: p.x - cx, Y: ground(p.x, p.y) + 8, Z: p.y - cy, r: 120, k: 0.4 * k, warm: true, breath: 0.24, ph: hash(i, 9, 2), flicker: 0.1, fire: true });
  }
  return out;
}
// слышно кромку: 0…1 — по тому, сколько до ближнего языка (pal — список palFlames, x и z — в осях сцены): у ворот городка огонь стоит, и мера там — не расстояние
export function palNear(F, pal, x, z) {
  if (!pal || !(F > F_MIN + 4 && F < RINGS_D)) return 0; let b = Infinity; for (let i = 0; i < pal.length; i += 8) { const q = (pal[i] - x) ** 2 + (pal[i + 2] - z) ** 2; if (q < b) b = q; }
  return smooth(1 - Math.sqrt(b) / 330);
}
