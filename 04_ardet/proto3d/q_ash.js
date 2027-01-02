// ═══════════════════════════════════════
// ДЕРЕВО НА УЦЕЛЕВШЕЙ ЗЕМЛЕ — общее для мест городка, которые огонь обходит (ruins.js RUIN_KEEP), 02.01.2027.
//   Обходит он землю и воду: яму, русло, озеро, спуск. А то, что люди на них поставили, — вышка, козлы, удочки, обои, скамейка, лёд на пороге — горит и тает, как всё вокруг (независимая проверка: «в список остающегося попали
//   новые деревянные, бумажные и ледяные вещи, и после пожара они стоят целыми посреди золы»). Железо, камень и стекло стоят.
//   Место отдаёт два сборщика: wood — что огонь возьмёт, ash — что от этого останется. Сцена, которая живёт, пока огонь идёт мимо, может положить их порознь (main.js putForm: o.wood, o.ash; метка — g.apart) — тогда дерево горит на глазах тем же
//   срезом, что и соседний дом, а остаток открывается из-под него. Кто об этом не просил, получает одно из двух: по тому, прошёл ли огонь к сборке.
// Чистый модуль: меру огня даёт burn.js; проверка — первой в test/q_river.mjs.
// ═══════════════════════════════════════
import { burnNow, burnAt } from './burn.js';
import { SPARED } from './spared.js';
import { locations } from '../src/world/locations.js';
import { hh, TAU } from './inks.js';

// сколько единиц пути огонь ушёл дальше места; меньше нуля — ещё не дошёл. [dx, dy] — где у места стоит сама вещь, в единицах мира от середины его подошвы
const AT = new Map();
export function past(id, dx = 0, dy = 0) { const k = `${id},${dx},${dy}`; let b = AT.get(k); if (b === undefined) { const l = locations.find(q => q.id === id); AT.set(k, b = burnAt(l.x + l.w / 2 + dx, l.y + l.h + dy)); } return burnNow() - b; }
// неподвижное места: дерево или его остаток. g.apart — их кладёт сама сцена, каждое своим набором
export function woodOrAsh(m, g, id, wood, ash) { if (g.apart) return m; g.apart = false; g.ash = !dreamt(g) && past(id) > 0; (g.ash ? ash : wood)(m, g); return m; }
// сгорело ли здесь то, что на высоте среза late (единиц пути): живое и мелочь вблизи спрашивают у той же сцены, что лепила неподвижное, — иначе доска упала бы раньше вышки
export const fell = (g, id, late = 0) => !dreamt(g) && (g.apart === false ? !!g.ash : past(id) > late);
// смотрит съевший хлеб: для него всё стоит (eatghost.js). Общий признак — spared.js; сцена может сказать и сама — g.whole()
export const dreamt = g => SPARED.whole || (!!g.whole && g.whole());

// ── ГОЛОВНЯ ── a — комель, b — докуда достала, r — толщина у земли. Кверху чуть сошла и обломана наискось: один край выше, в середине выгорело. Сходись она в точку — читалась бы отточенным карандашом
export const CHAR = (m, v = 0) => ({ tone: 0.05 + v, code: 0, emis: 0, id: m.id() });
export function stub(m, a, b, r, seed = 1, n = 6, o = CHAR(m)) {
  const cut = CHAR(m, 0.1), top = Math.floor(hh(1, 3, seed) * n), w = r / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), at = (k, f, q) => { const u = k / n * TAU + seed; return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * f + (i === 1 ? 0 : (i ? Math.sin(u) : Math.cos(u)) * r * q)); };
  const rim = k => 0.84 + w * (0.5 * hh(k, 7, seed) + [1.1, 0.5, 0, 0][Math.min((k - top + n) % n, (top - k + n) % n)]), R = [1.08, 0.94, 0.8].map((q, j) => Array.from({ length: n }, (_, k) => at(k, j < 2 ? j * 0.45 : rim(k), j ? q * (0.88 + 0.24 * hh(k, j, seed)) : q))), mid = at(0, 0.84 - 0.6 * w, 0);
  for (let k = 0; k < n; k++) { const l = (k + 1) % n; for (let j = 0; j < 2; j++) m.quad(R[j][l], R[j][k], R[j + 1][k], R[j + 1][l], o); m.tri(R[2][l], R[2][k], mid, cut); }
}
