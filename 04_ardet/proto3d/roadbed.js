// ═══════════════════════════════════════
// ПОЛОТНО ДОРОГИ. На карте прежней игры рельеф сжат по вертикали, как всё на ней: на юге и на севере гребень стоит через каждые
// 9–16 точек. В объёме карта и мир — одна мера, и на оси южной дороги, к W, такой гребень круче, чем пускает ход (2,4 единицы вверх
// на единицу пути): идущий упирался в бугор посреди дороги (проверка края 23.12). Под дорогой земля укатана: высота — средняя по оси на
// LEN единиц в обе стороны, на обочине сходит на рельеф. У городка и у костра W дорога встаёт на прежнюю землю. Карты прежней игры
// это не касается (src/world/relief.js); восток и запад и так ровные.
// ═══════════════════════════════════════
import { TOWN, RINGS_D, trailPoint } from '../src/world/disc.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// HALF — полоса, где земля целиком дорожная; EDGE — на сколько единиц обочина сходит на рельеф; FROM, TO — откуда и докуда; RAMP — разгон
export const BED = { HALF: 14, EDGE: 44, LEN: 26, STEP: 4, FROM: 70, TO: RINGS_D - 90, RAMP: 110 };

// base(x, y) — земля без дороги. Отдаёт землю с дорогой
export function makeRoadbed(base) {
  const beds = {};
  // высота полотна на глубине d стороны side: среднее по оси, ближние точки весят больше; считается раз на узел
  const node = (side, i) => {
    const m = beds[side] || (beds[side] = new Map()); let h = m.get(i);
    if (h === undefined) { let s = 0, n = 0; for (let e = -BED.LEN; e <= BED.LEN; e += 2) { const p = trailPoint(side, Math.max(0, i * BED.STEP + e)), w = 1 - Math.abs(e) / (BED.LEN + 2); s += base(p.x, p.y) * w; n += w; } h = s / n; m.set(i, h); }
    return h;
  };
  const bedAt = (side, d) => { const u = d / BED.STEP, i = Math.floor(u), k = u - i; return node(side, i) * (1 - k) + node(side, i + 1) * k; };
  return (x, y) => {
    const side = y > TOWN.y1 ? 'south' : y < TOWN.y0 ? 'north' : null; if (!side) return base(x, y);
    const d = side === 'south' ? y - TOWN.y1 : TOWN.y0 - y; if (d <= BED.FROM || d >= BED.TO) return base(x, y);
    const p = trailPoint(side, d), off = Math.abs(x - p.x); if (off > (BED.HALF + BED.EDGE) * 3) return base(x, y);
    const q = trailPoint(side, d + 3), turn = (q.x - p.x) / 3, r = off / Math.hypot(1, turn);      // дорога идёт наискось: поперёк неё ближе, чем по горизонтали
    if (r >= BED.HALF + BED.EDGE) return base(x, y);
    const k = (1 - smooth((r - BED.HALF) / BED.EDGE)) * smooth((d - BED.FROM) / BED.RAMP) * smooth((BED.TO - d) / BED.RAMP);
    if (k <= 0) return base(x, y);
    const h = base(x, y); return h + (bedAt(side, d + (x - p.x) * turn / (1 + turn * turn)) - h) * k;   // ближайшая точка оси, а не та, что напротив
  };
}
