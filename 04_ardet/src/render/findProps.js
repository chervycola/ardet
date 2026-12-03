// ═══════════════════════════════════════
// НАХОДКИ В ЗЕМЛЕ (раскладка — world/finds.js, рисунок — sprites/finds.js). Стоят, как
// ткань поля: тень касания, земля своей стороны у подошвы, износ по эпохе и огню
// (render/things.js). Лежащее в земле — кострище, колея — без тени и подошвы и в землю
// не уходит; камень с ладонью и сфера — без мха, сколов и крена: у одного смысл в пяти точках,
// у другой — в гладкости.
// ═══════════════════════════════════════
import { finds, RUT_LEN } from '../world/finds.js';
import { FINDS, ruts } from '../sprites/finds.js';
import { warpedDist } from '../world/disc.js';
import { thing, wearOf } from './things.js';

const FINE = new Set(['handStone', 'sphere']);
// находка в земле — один путь для игры и для листа стенда (hunt/sheet/sheet.mjs): id — вид, K — рисунок
export function findThing(id, K, { x, gy, ring, side, d, seed }) {
  const T = thing({ x, gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'find', float: !!K.flat, fine: FINE.has(id),
    wear: wearOf({ ring, side, d, seed, yard: !!K.flat }) });
  T.flat = !!K.flat;
  return T;
}
export const findThings = [];
export function buildFindProps() {
  findThings.length = 0;
  for (const f of finds) {
    const K = f.kind === 'ruts' ? ruts(f.ux, f.uy, RUT_LEN, f.seed) : FINDS[f.kind];
    const x = f.kind === 'ruts' ? f.x + K.ox : f.x, gy = f.kind === 'ruts' ? f.gy + K.oy : f.gy;
    findThings.push(findThing(f.kind, K, { x, gy, ring: f.ring, side: f.side, d: warpedDist(x, gy), seed: f.seed }));
  }
  return findThings;
}
// находки, задевающие прямоугольник мира (их два десятка — перебором)
export function findThingsIn(x0, y0, x1, y1) {
  return findThings.filter(T => T.x + T.w / 2 + 6 > x0 && T.x - T.w / 2 - 6 < x1 && T.gy + 3 > y0 && T.gy - T.h - 6 < y1);
}
