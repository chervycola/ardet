// ═══════════════════════════════════════
// СЛЕДЫ АНСАМБЛЯ В ЗЕМЛЕ (раскладка — world/ensembles.js, рисунок — sprites/ensembles.js).
// Стоят, как находки и ткань поля: тень касания, земля своей стороны у подошвы, износ по эпохе
// (render/things.js). Лежащее в земле — дорожка, партер, чаша, ступени — без тени и подошвы и в землю
// не уходит; дорожке и партеру рисунок делается на место: что попало под дорогу или аркаду — вырезано.
// ═══════════════════════════════════════
import { ensembles, ensembleItems } from '../world/ensembles.js';
import { PARK, walk, parterre } from '../sprites/ensembles.js';
import { onArtery } from '../world/arteries.js';
import { thing, wearOf } from './things.js';

// вещь ансамбля — один путь для игры и для стенда (hunt/sheet/world.mjs)
export function ensembleThing(it) {
  let K = PARK[it.kind];
  if (it.kind === 'walk' || it.kind === 'parterre') {
    const top = it.gy - it.h, hole = (dx, dy) => onArtery(it.x + dx, top + dy, 2);
    K = it.kind === 'walk' ? walk(it.w, it.h, it.seed, hole) : parterre(it.w, it.h, it.seed, hole);
  }
  const T = thing({ x: it.x, gy: it.gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'find', float: !!K.flat,
    wear: wearOf({ ring: it.ring, side: it.side, d: it.d, seed: it.seed, yard: !!K.flat }) });
  T.flat = !!K.flat;
  T.ens = it.ens;
  return T;
}
export const ensembleThings = [];
export function buildEnsembleProps() {
  ensembleThings.length = 0;
  for (const it of ensembleItems) ensembleThings.push(ensembleThing(it));
  return ensembleThings;
}
// вещи ансамблей, задевающие прямоугольник мира: сперва — рамка ансамбля (их единицы), потом его вещи
export function ensembleThingsIn(x0, y0, x1, y1) {
  if (!ensembles.some(e => e.x1 + 20 > x0 && e.x0 - 20 < x1 && e.y1 + 6 > y0 && e.y0 - 40 < y1)) return NONE;
  return ensembleThings.filter(T => T.x + T.w / 2 + 6 > x0 && T.x - T.w / 2 - 6 < x1 && T.gy + 3 > y0 && T.gy - T.h - 6 < y1);
}
const NONE = [];
