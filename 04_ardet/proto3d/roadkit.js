// ═══════════════════════════════════════
// ДОРОГИ КОЛЕЦ 7–9 — общее для вещей у пустых дорог (roads.js, road_*.js). Слово автора 29.12: «Пустые дороги». Что стоит и почему — weave/ROADS_2026-12-29.md.
//   Вещь молчит, как и прочие вещи путей (pathways.js): ни имени, ни осмотра, ни слов. Живое получает E: x, y, z — глаз странника в мерах вещи; vel — скорость (единиц в
//   секунду), still — сколько секунд стоит, yaw, fx, fz — куда смотрит; phase, sky — час и свет; wind, wx — ветер; rise — взошёл ли Сол (0…1); trips — возвращения; calm —
//   просит меньше движения; sfx — звуки изнанки. Огонь и обход — burnNow, burnMem из burn.js.
// Чистый модуль: ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import * as OSND from './oversound.js';
import { knockOf } from './soundgrain.js';
import { ready } from './undersound.js';

export const WALK = 6;                                                                    // медленнее — считай, стоит
export const walks = E => (E.vel || 0) > WALK;
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
export const roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };
// как часто лепить живое места (строка: own): рядом — каждый кадр, дальше near — каждый четвёртый, с четырёхсот шагов — каждый тринадцатый. Городок виден весь разом, и у костра одно живое дальних мест брало две с половиной миллисекунды кадра
export const paced = (near = 170) => d => (d < near ? 0 : d < 430 ? 3 : 12);
// как слышна точка (x, z) вещи: громче вблизи, к R — ноль; сторона и «за спиной» — как у прочих звуков мира. Далеко — null
export function hear(E, x, z, R = 220) { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); if (d >= R) return null; const k = 1 - d / R; return { d, lv: k * k, pan: OSND.panOf(dx, dz, E.yaw || 0) * 0.75, back: OSND.backOf(dx, dz, E.yaw || 0) }; }
// удар по телу (soundgrain.js BODY: tin, glass, iron, chain, cup, stone, plank, bakelite …) в точке вещи. lv — вершина вплотную: 0,1 — уже громко
export function hit(E, body, x, z, { R = 220, lv = 0.05, rate = 1, soft = 1, at = 0 } = {}) { const h = hear(E, x, z, R); if (!h || !ready()) return false; OSND.play(OSND.grain('road:' + body + soft, knockOf(body, soft)), { lv: lv * h.lv, rate, pan: h.pan, back: h.back, at }); return true; }
// своё зерно: make — как в soundgrain.js ([секунд, b => …])
export function sound(E, key, make, x, z, { R = 220, lv = 0.05, rate = 1, at = 0 } = {}) { const h = hear(E, x, z, R); if (!h || !ready()) return false; OSND.play(OSND.grain('road:' + key, make, make[0] > 0.6 ? 2 : 4), { lv: lv * h.lv, rate, pan: h.pan, back: h.back, at }); return true; }
// веки по воле вещи: v — насколько сомкнуты (0…1), t — когда сказано (часы мира, с). Ставит вещь в своём live, каждый кадр; замолчала — через четверть секунды веки снова свои (main.js)
export const NOD = { v: 0, t: -1e9 }, nodAt = t => (Math.abs(t - NOD.t) < 0.25 ? NOD.v : 0);
// чем печатают литое (строка с cast, matter_plastic.js): с ?look=0 литья нет — вещь печатается прежней рукой и красит себя сама, сплошной краской. Ставит main.js
export const PRESS = { cast: true };
