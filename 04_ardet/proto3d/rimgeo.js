// ═══════════════════════════════════════
// КРАЙ В ОБЪЁМЕ · МЕРА — одна на всех, кто его собирает: огонь (rimfire.js), сцена у W и проход (edge.js), распад и падение (rot.js).
// Кольцо огня — от RINGS_D до OUTER (world/disc.js), за ним пустыня брейнрота до FALL. Глубина — с рельефом кромки (warpedDist),
// как у прежней игры (world/jesterFire.js, world/edges.js): всё, что считано там, стоит здесь на тех же местах.
// Проход — по южной тропе, у костра W. У прежней игры он полосой ±34 точки по горизонтали вокруг тропы: сверху этого хватает, а в
// объёме тропа между кромками огня уходит вбок под шестьдесят градусов, и такая полоса поперёк хода — семнадцать единиц. Поэтому
// здесь проход меряется от самой тропы: GATE_HALF — от её оси до огня по обе стороны.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { RINGS_D, FIRE_W, EDGE_BAND, TOWN, warpedDist, trailPoint } from '../src/world/disc.js';

export const OUTER = RINGS_D + FIRE_W;                    // внешняя кромка огня: дальше — пустыня
export const BAND = EDGE_BAND - 80;                       // глубина пустыни, по которой считают распад и стихии (world/edges.js)
export const HOLD = RINGS_D + 6;                          // дальше этой глубины огонь наружу не пускает
export const LET = OUTER - 4;                             // а отсюда уже не держит
export const GATE_HALF = 30;                              // от оси тропы до огня по обе стороны прохода

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ось прохода: южная тропа от подхода к W до выхода в пустыню, через 6 ед.; s — длина по ней
export const GATE_PTS = (() => {
  const out = []; let s = 0, was = null;
  for (let d = RINGS_D - 72; d <= OUTER + 60; d += 6) { const p = trailPoint('south', d); if (was) s += Math.hypot(p.x - was.x, p.y - was.y); out.push({ x: p.x, y: p.y, s }); was = p; }
  return out;
})();
// ближайшая точка оси прохода: { d — до оси, x, y — сама точка, tx, ty — куда ведёт (наружу), s }
export function gateAt(x, y) {
  let best = null, bd = Infinity;
  for (let i = 0; i + 1 < GATE_PTS.length; i++) {
    const a = GATE_PTS[i], b = GATE_PTS[i + 1], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
    const t = clamp(((x - a.x) * vx + (y - a.y) * vy) / l2, 0, 1), px = a.x + vx * t, py = a.y + vy * t, d = Math.hypot(x - px, y - py);
    if (d < bd) { const l = Math.sqrt(l2); bd = d; best = { d, x: px, y: py, tx: vx / l, ty: vy / l, s: a.s + (b.s - a.s) * t }; }
  }
  return best;
}
export const gateDist = (x, y) => gateAt(x, y).d;
// глубина за огнём 0…1 (у прежней игры — edgeDepth); в огне и до него — −1
export function depthOut(x, y) { const d = warpedDist(x, y); return d <= OUTER ? -1 : Math.min(1, (d - OUTER) / BAND); }

// жар: 0 — огня не чувствуешь, 1 — у самой кромки и в огне. open — насколько проход лёг (0…1): по нему жар спадает на две трети
export const HEAT_FROM = 84;                              // за столько единиц до огня воздух начинает дрожать
export function heatAt(x, y, open = 0) {
  const d = warpedDist(x, y);
  const h = d < RINGS_D ? smooth((d - (RINGS_D - HEAT_FROM)) / (HEAT_FROM + 6)) : d <= OUTER ? 1 : smooth(1 - (d - OUTER) / 60);
  if (h <= 0 || open <= 0) return h;
  return h * (1 - 0.66 * open * smooth((GATE_HALF + 14 - gateDist(x, y)) / 20));
}
// держит ли огонь: точка (x, y) глубже нынешней cur (warpedDist под ногами) — нельзя; назад — всегда; снаружи не держит вовсе.
// Закон прежней игры (jesterFire.js fireBlocked): «пауза или шаг назад — спасение, всегда». Проход лёг (open) — по нему можно, а в его
// стенки нельзя: wall — сколько до оси прохода под ногами; дальше от оси, чем стоишь, — в огонь
export function rimBlocked(x, y, cur, open = false, wall = 0) {
  if (cur >= LET) return false;                                              // вышел — снаружи огонь не держит
  const d = warpedDist(x, y);
  if (d < HOLD || d > LET) return false;
  if (open) { const g = gateDist(x, y); if (g < GATE_HALF) return false; if (cur >= HOLD && g > wall + 0.02) return true; }
  return d > cur + 0.02;
}
// сторона пустыни, как у стихий прежней игры (world/edges.js): по наибольшему вылету за городок
export const ELEM = { south: 'sand', east: 'junk', north: 'ice', west: 'lake' };
export function sideOut(x, y) {
  const v = [y - TOWN.y1, x - TOWN.x1, TOWN.y0 - y, TOWN.x0 - x];
  return ['south', 'east', 'north', 'west'][v.indexOf(Math.max(...v))];
}
