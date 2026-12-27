// ═══════════════════════════════════════
// КРОМКА ОГНЯ — низкий пал там, где костёр сейчас догорает до новой земли (weave/BURN_2026-12-27.md; мера и время — burn.js). Не стена, как у
// края: пламя по щиколотку и по колено, рваное, через него идут свободно — «дорога назад открыта». На дороге огня нет: земле там нечем
// гореть; у костра, бревна, W и у всего, что остаётся, он расступается. Рисуют языки тем же шаблоном, что огонь кольца (render.js FLAME_VS).
// Язык стоит на своём месте обхода и растёт вместе с кромкой: номера удваиваются, когда круг становится вдвое длиннее, — прежние не прыгают.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { RINGS_D } from '../src/world/disc.js';
import { frontAt, frontLen, frontU, frontSides, inTown, vnoise, restOf, F_MIN } from './burn.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (a, b, c = 0) => { let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, turn = (x, y) => Math.min(0.9999, (Math.atan2(y, x) / TAU + 1) % 1);

// STEP — через сколько единиц язык (от половины до целого: номера удваиваются), NEAR — до какой дали от идущего языки есть, H — рост, R — полуширина,
// FAR — а каждый четвёртый — до этой дали и выше ростом: издали кромка — нитка на горизонте, как огонь края; SHARE — какая доля мест горит, GAP — на сколько огонь отходит от того, что остаётся; RISE — за сколько пути огонь входит в силу
export const PAL = { STEP: 10, NEAR: 1150, H: [2.6, 8.5], R: [1.3, 3], SHARE: 0.8, GAP: 13, RISE: 26, LIGHT: 300, FAR: 2600 };
const EMBER = 4, SOFT = 6;
// номеров на круг: степень двойки, чтобы шаг был не больше STEP
export const slotsOf = F => 1 << Math.max(5, Math.ceil(Math.log2(frontLen(F) / PAL.STEP)));
// доля силы: выходя из ямы, огонь набирает её на первых шагах; съел свой кусок и ждёт — опадает на треть (burn.js restOf)
export const palForce = F => (F >= RINGS_D - 1 ? 0 : smooth((F - F_MIN) / PAL.RISE) * (1 - 0.38 * smooth(restOf(F))));        // дошёл до огня края — дальше горит он

// языки вокруг идущего: at — [x, y] мира, cx, cy — середина сцены, ground(x, y) — высота земли, free(x, y) — дорога ли здесь (огня нет), stay — [[x, y, r]…]
// что остаётся: огонь расступается; третий довод free — на сколько единиц от края дороги ещё считать дорогой. Отдаёт по восемь чисел на язык — как rimfire.js: X, Y, Z, рост, полуширина, зерно, fall, вид
// До ворот место языка — угол от костра, за ними — доля обхода городка. Сменись мера разом — весь вал перескочил бы: CROSS единиц за воротами прежний ряд
// убывает, а новый растёт
export const CROSS = 1.2;
const crossed = (F, f) => { if (!(F >= 0 && F < CROSS)) return f(F, 1); const k = smooth(F / CROSS); return [...f(-0.01, 1 - k), ...f(F, k)]; };
export const palFlames = (F, o) => Float32Array.from(crossed(F, (f, gain) => flamesAt(f, o, gain)));
function flamesAt(F, { at, cx, cy, ground, free = () => false, stay = [] }, gain) {
  const force = palForce(F); if (force <= 0.02) return [];
  const n = slotsOf(F), L = frontLen(F), step = L / n, k0 = Math.round(frontU(at[0], at[1], F) * n), half = F >= 0 && inTown(at[0], at[1]) ? n >> 1 : Math.min(n >> 1, Math.ceil(PAL.FAR * 1.6 / step) + 2), near = Math.ceil(PAL.NEAR * 1.6 / step) + 2, out = [], ash = [];
  for (let j = -half; j < (half * 2 >= n ? n - half : half); j++) {
    const i = ((k0 + j) % n + n) % n, away = !(i & 3); if (!away && Math.abs(j) > near) continue;
    const u = i / n, id = Math.round(u * 65536), h = c => hash(id, 3, c), p = frontAt(u, F), d = Math.hypot(p.x - at[0], p.y - at[1]); if (d > (away ? PAL.FAR : PAL.NEAR)) continue;
    const x = p.x + p.nx * (h(1) - 0.5) * 5, y = p.y + p.ny * (h(1) - 0.5) * 5;
    // у края дороги и у того, что остаётся, язык садится, а не гаснет во весь рост: последние SOFT единиц
    if (free(x, y, 0)) continue; let side = 1; for (const q of stay) { const e = Math.hypot(x - q[0], y - q[1]) - q[2] - PAL.GAP; if (e < SOFT) side = Math.min(side, smooth(e / SOFT)); if (e <= 0) break; } if (side <= 0) continue;
    if (d < 260 && free(x, y, SOFT)) { let a = 0, b = SOFT; for (let k = 0; k < 4; k++) { const m = (a + b) / 2; if (free(x, y, m)) b = m; else a = m; } side = Math.min(side, lerp(1, smooth(b / SOFT), smooth((260 - d) / 80))); }   // поправка сходит на нет к 260 единицам, а не обрывается
    // кромка живёт кусками: где сухая трава гуще — горит, где голо — прогал. Трава стоит на земле, а не на обходе: круг растёт, а рисунок огня не скачет
    const w = vnoise(p.x, p.y, 84) * 0.7 + vnoise(p.x, p.y, 210) * 0.3, far = 1 - smooth((d - PAL.NEAR + 330) / 330), big = Math.pow(h(2), 1.8);
    const thr = PAL.SHARE * (0.45 + 0.75 * w), lit = smooth((thr - h(3)) / 0.08);              // у самого порога язык садится, а не гаснет во весь рост
    if (lit <= 0) { if (d < 420 && h(4) < 0.7) ash.push(x - cx, ground(x, y), y - cy, (0.4 + 0.35 * h(5)) * gain, (1.5 + 2 * h(6)) * gain, h(7), 0, EMBER + turn(p.nx, p.ny)); continue; }
    // номера только что удвоились — новые языки (нечётные; среди видных издали — каждый второй) встают не разом, а растут, пока шаг уходит от половины
    const grow = smooth((step / PAL.STEP - 0.5) * 4), near1 = far * (i & 1 ? grow : 1), tall = 1 + 3.4 * smooth((d - 800) / 1600), far1 = away ? tall * smooth((d - PAL.NEAR + 330) / 330) * (i & 4 ? grow : 1) : 0, tip = Math.max(near1, far1) * lit * side * gain; if (tip < 0.04) continue;
    out.push(x - cx, ground(x, y), y - cy, lerp(PAL.H[0], PAL.H[1], clamp(0.62 * big + 0.42 * w * h(8), 0, 1)) * force * tip, lerp(PAL.R[0], PAL.R[1], big) * (0.6 + 0.4 * force) * (0.4 + 0.6 * Math.min(1, tip)) * (far1 > near1 ? tall : 1), h(7), 0, 1 + turn(p.nx, p.ny));
  }
  return [...out, ...ash];
}

// свет кромки у ног идущего: огни стоят по обходу не реже чем через GAP, номера удваиваются, как у языков, — ни один не едет за ногами и не перескакивает, когда
// круг растёт: новые разгораются между прежними. Дальше LIGHT не светят
const GAP = 260, lampsOf = F => 1 << Math.max(0, Math.ceil(Math.log2(frontLen(F) / GAP)));
export const palLights = (F, x, y, o) => crossed(F, (f, gain) => lightsAt(f, x, y, o, gain));
function lightsAt(F, x, y, { cx, cy, ground }, gain) {
  const force = palForce(F) * gain, out = []; if (force <= 0.02) return out;
  const n = lampsOf(F), step = frontLen(F) / n, grow = smooth((step / GAP - 0.5) * 4), on = new Map();
  for (const [u0, w] of frontSides(x, y, F)) { const u = u0 * n, k0 = Math.round(u); for (let j = -3; j <= 3; j++) { const i = (((k0 + j) % n) + n) % n; on.set(i, Math.max(on.get(i) || 0, smooth(1.35 - Math.abs(u - k0 - j) * step / GAP) * w)); } }
  for (const [i, w] of on) {
    const p = frontAt(i / n, F), d = Math.hypot(p.x - x, p.y - y), k = w * (i & 1 ? grow : 1) * smooth((PAL.LIGHT - d) / 170) * force;
    if (k > 0.03) out.push({ X: p.x - cx, Y: ground(p.x, p.y) + 8, Z: p.y - cy, r: 120, k: 0.4 * k, warm: true, breath: 0.1, ph: hash(i, 9, 2), flicker: 0.1, fire: true });
  }
  return out;
}
// слышно кромку: 0…1 — по тому, сколько до ближнего языка (pal — список palFlames, x и z — в осях сцены): у ворот городка огонь стоит, и мера там — не расстояние
export function palNear(F, pal, x, z) {
  if (!pal || !(F > F_MIN + 4 && F < RINGS_D)) return 0; let b = Infinity; for (let i = 0; i < pal.length; i += 8) { const q = (pal[i] - x) ** 2 + (pal[i + 2] - z) ** 2; if (q < b) b = q; }
  return smooth(1 - Math.sqrt(b) / 330);
}
