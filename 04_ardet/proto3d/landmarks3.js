// ═══════════════════════════════════════
// ПРИМЕТЫ КОЛЕЦ — ФОРМАМИ (weave/MARKS_2027-01-02.md). Где они стоят и почему именно там — игра: src/world/landmarks.js (бабы на курганах, сейды на моренах, доты на высотах).
//   Здесь — порядок: какая из сотни, куда лицом, что держит, как горит. Сами формы — mk_*.js, по видам; чего в MARKS нет, остаётся карточкой.
//   Форма вида: { r, h, V, build(m, g, l, near), feet(l), live?, every?, after?, ruin?, matter?, face? }
//     r, h    — сколько занимает и какого роста (единицы мира: 1 = 7 см); функции от l — тоже можно
//     V       — сколько разновидностей; l.v — какая эта: у ближних соседей всегда другая
//     build   — в осях приметы: начало на земле, лицо — к +z; g(x, z) — земля от начала; near — подробно или издали
//     feet    — упоры в тех же осях: [x, z, r] или [x0, x1, z0, z1]
//     live    — каждый кадр (every(даль) — реже): (m, tk, E, g, mem, l), E — в осях приметы
//     after   — 'gone': сгорает дотла (так и без слова); 'stone': стоит вся, в копоти; ruin(m, g, l) — остаётся это
//     face    — 'road' (по умолчанию): лицом к ближней дороге; 'free': как легла
//   l — сама примета и посчитанное: { kind, x, gy, ring, side, seed, i, n, v, yaw, road, room }: road — сколько до дороги, room — сколько места вокруг
// Чистый модуль: ни холста, ни страницы. Проверка — test/landmarks3.mjs.
// ═══════════════════════════════════════
import { landmarks } from '../src/world/landmarks.js';
import { lines } from '../src/world/arteries.js';
import { ZS } from './terrain.js';
import { roll } from './roadkit.js';
import { STEPPE } from './mk_steppe.js';

export const MARKS = { ...STEPPE };
const val = (f, l) => (typeof f === 'function' ? f(l) : f), TC = [12679, 11829];
// до ближней дороги: сколько и в какую сторону. Точки дороги стоят часто — отрезки считать незачем
function roadTo(x, y, P) { let d = 1e9, at = null; for (const p of P) { const q = Math.hypot(p.x - x, (p.y - y) * ZS); if (q < d) { d = q; at = p; } } return [d, at]; }
let list = null, size = -1;
export function markThings() {
  if (list && size === landmarks.length) return list; size = landmarks.length; list = [];
  const P = lines.filter(l => l.kind === 'road').flatMap(l => l.pts), by = new Map(); for (const l of landmarks) if (MARKS[l.kind]) by.set(l.kind, [...(by.get(l.kind) || []), l]);
  for (const [kind, L] of by) {
    const M = MARKS[kind], V = M.V || 1, ang = l => Math.atan2(l.gy - TC[1], l.x - TC[0]), S = [...L].sort((a, b) => a.ring - b.ring || ang(a) - ang(b)), set = [], used = Array(V).fill(0);
    S.forEach((q, i) => {
      // разновидность: реже всех бывшая — из тех, каких нет у трёх ближайших
      const close = [...set].sort((a, b) => Math.hypot(a.x - q.x, a.gy - q.gy) - Math.hypot(b.x - q.x, b.gy - q.gy)).slice(0, Math.min(3, V - 1)).map(a => a.v); let v = 0, best = 1e9; for (let k = 0; k < V; k++) { const n = used[k] + roll(q.seed + k * 3, i + 7) * 0.5 + (close.includes(k) ? 1e3 : 0); if (n < best) { best = n; v = k; } } used[v]++;
      const [road, at] = roadTo(q.x, q.gy, P), to = road < 1100 && at ? [at.x, at.y] : TC, yaw = M.face === 'free' ? roll(q.seed, i + 3) * 6.283 : Math.atan2(to[0] - q.x, (to[1] - q.gy) * ZS) + (roll(q.seed, i) - 0.5) * 0.5;
      const l = { ...q, i, n: S.length, v, yaw, road, room: Math.max(4, road - 14) }; set.push(l);
      list.push({ kind, l, x: q.x, y: q.gy, yaw, r: val(M.r, l), h: val(M.h, l), M });
    });
  }
  return list;
}
// земля и глаз — в осях приметы, повёрнутой на yaw (rotY: +z → (sin, cos))
export const turned = (g, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, z) => g(x * c + z * s, z * c - x * s); };
export const inMark = (E, a) => { const c = Math.cos(a), s = Math.sin(a), x = E.x ?? 0, z = E.z ?? 0; return { ...E, x: x * c - z * s, z: x * s + z * c, wx: (E.wx ?? 0) * c }; };
// упоры — кругами на карте: прямоугольник — рядом кругов по длинной стороне
export function markFeet(q) {
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw), out = [], put = (x, z, r) => out.push({ x: q.x + x * c + z * s, y: q.y + (z * c - x * s) / ZS, r });
  for (const f of q.M.feet ? q.M.feet(q.l) : [[0, 0, q.r]]) if (f.length === 3) put(...f); else { const [x0, x1, z0, z1] = f, w = x1 - x0, d = z1 - z0, r = Math.min(w, d) / 2, n = Math.max(1, Math.ceil(Math.max(w, d) / (r * 1.3))), L = Math.max(w, d) - 2 * r; for (let i = 0; i <= n; i++) { const t = -L / 2 + L * i / n, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; put(w > d ? cx + t : cx, w > d ? cz : cz + t, r); } }
  return out;
}
