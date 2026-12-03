// ═══════════════════════════════════════
// ПИЛОТ РАССТАНОВКИ — клетка «кольцо × сторона», сочинённая по партитуре
// (content/cells/*): адрес по истории остаётся, место становится картиной —
// путь проходит перед фасадами, двор поставлен, ткань лежит следами у мест и
// старых путей, между узлами пусто. Включается флагом клетки и только им:
// без флага мир прежний, до точки.
//   в игре:  ?pilot=1:south:1 — «собрано»;  ?pilot=1:south:2 — «собрано и гуще»
//   в node:  ARDET_PILOT=1:south:2 (стенд hunt/sheet: --pilot 2)
// Несколько клеток — через запятую.
// Партитура записана точками меры варианта Б (world/disc.js): клетка сочинена под её дорогу, дугу и
// реку. При кольцах другой ширины клетка другая — флаг молчит (партитуру под широкую клетку пишут заново);
// посмотреть пилот как был: ?rings=1&pilot=1:south:2.
// ═══════════════════════════════════════
import { AXIAL_SOUTH } from '../content/cells/axial_south.js';
import { RING_K } from './disc.js';

const SCORES = { [AXIAL_SOUTH.cell]: AXIAL_SOUTH };

function flag() {
  let s = '';
  try { if (typeof location !== 'undefined' && location.search) s = new URLSearchParams(location.search).get('pilot') || ''; } catch (e) { /* адреса нет — флага нет */ }
  try { if (!s && typeof process !== 'undefined' && process.env && process.env.ARDET_PILOT) s = process.env.ARDET_PILOT; } catch (e) { /* в браузере process нет */ }
  return s;
}
const LEVEL = new Map();
for (const part of (RING_K === 1 ? flag() : '').split(',')) {
  const m = part.trim().match(/^(\d):([a-z]+)(?::(\d))?$/);
  if (m && SCORES[m[1] + ':' + m[2]]) LEVEL.set(m[1] + ':' + m[2], Math.max(1, Math.min(2, +(m[3] || 1))));
}

export const PILOT = LEVEL.size > 0;
// 0 — как есть, 1 — собрано, 2 — собрано и гуще
export const pilotLevel = cell => LEVEL.get(cell) || 0;
export const scoreOf = cell => (LEVEL.has(cell) ? SCORES[cell] : null);
export const pilotScores = () => [...LEVEL.keys()].map(c => SCORES[c]);
// строка партитуры годится для уровня клетки: { level: 2 } — только в «гуще», { only: 1 } — только в «собрано»
export const inLevel = (sc, it) => (!it.level || pilotLevel(sc.cell) >= it.level) && (!it.only || pilotLevel(sc.cell) === it.only);
