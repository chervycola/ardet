// ═══════════════════════════════════════
// ЧТО ОСТАЛОСЬ ПОСЛЕ ЧЕТЫРЁХ — вещи в земле (раскладка — world/aftermath.js, рисунок — sprites/aftermath.js).
// И говорящие, и молчащие стоят одинаково: тень касания у подошвы, без крена и сколов — рисунок мелкий,
// знак на нём должен читаться (render/things.js fine). Молчащие идут в кадр отсюда, как находки;
// говорящие — места: их рисует сам кадр мест, а вещь берёт тут (setAftermathDraw).
// Круги перед табло лежат в земле отдельной вещью — странник встаёт на них. Так же лежат ядра на самой
// дороге (рядом с канавой у обочины). Рамка стоит на линии дороги: дорога обходит её сама.
// ═══════════════════════════════════════
import { aftermathAll, aftermathProps, setAftermathDraw } from '../world/aftermath.js';
import { AFTER, queueRing, roadBalls } from '../sprites/aftermath.js';
import { thing, wearOf } from './things.js';

const RINGS_DY = [5, 12, 19];                       // круги очереди: от подошвы табло вниз
const queueMarks = { name: 'круги на земле', w: 10, h: 20, flat: true,
  draw(c, X, G) { for (const dy of RINGS_DY) queueRing(c, X, G - 20 + dy); } };

const onRoad = { name: 'ядра на дороге', w: 28, h: 16, draw: roadBalls, live: true };   // в свои сутки (sprites/aftermath.js roadStrewn)
// лежащее в земле при вещи: что и где (x — середина, gy — нижний край)
function flatsOf(it) {
  if (it.id === 'am_board') return [[queueMarks, it.x, it.gy + 20]];
  if (it.id === 'am_balls' && it.road) return [[onRoad, it.road.x, it.road.y + 10]];
  return [];
}

// вещь слоя в земле — один путь для игры и для стенда
export function afterThing(it) {
  const K = AFTER[it.id];
  return thing({ x: it.x, gy: it.gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'find', fine: true, live: !!K.live,   // живое (подвес) рисуется каждый кадр
    wear: wearOf({ ring: it.ring, side: it.side, d: it.d, seed: it.seed, yard: true }) });
}
const byId = new Map();                              // id → вещь (и говорящие, и молчащие)
export const aftermathThings = [];                   // что идёт в кадр отсюда: молчащие и круги перед табло
export function buildAftermathProps() {
  byId.clear(); aftermathThings.length = 0;
  for (const it of aftermathAll) {
    const T = afterThing(it);
    byId.set(it.id, T);
    if (it.mute) aftermathThings.push(T);
    for (const [F, fx, fgy] of flatsOf(it)) {
      const Q = thing({ x: fx, gy: fgy, w: F.w, h: F.h, draw: F.draw, name: F.name, kind: 'find', float: true, live: !!F.live,
        wear: wearOf({ ring: it.ring, side: it.side, d: it.d, seed: it.seed + 1, yard: true }) });
      Q.flat = true;
      aftermathThings.push(Q);
    }
  }
  setAftermathDraw((c, id) => { const T = byId.get(id); if (!T) return false; T.draw(c); return true; });
  return aftermathThings;
}
// вещи слоя, задевающие прямоугольник мира (их единицы — перебором)
export function aftermathThingsIn(x0, y0, x1, y1) {
  return aftermathThings.filter(T => T.x + T.w / 2 + 6 > x0 && T.x - T.w / 2 - 6 < x1 && T.gy + 3 > y0 && T.gy - T.h - 6 < y1);
}
void aftermathProps;
