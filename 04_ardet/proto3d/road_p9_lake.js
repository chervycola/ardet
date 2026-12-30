// ═══════════════════════════════════════
// ОЗЕРЦО НА РАВНИНЕ (кольцо 9) — место и ровный лёд: отдельно, потому что земля мира (world.js) берёт его раньше всего прочего. Что на нём случается — road_p9.js
// ═══════════════════════════════════════
const mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// озеро: середина в мире, полуоси льда (в мерах сцены), берег, высота льда; полынья — где и какая; WELL — лунка у берега, где ближе всего дорога: отсюда носят воду к пальме (road_p9_palm.js)
export const LAKE = { X: 22844, Y: 6676, A: 130, B: 80, SHORE: 34, TOP: 30, HX: -30, HZ: -14, R: 33, NEAR: 300, WELL: { X: -98, Z: -32, R: 3.5, TURN: 0.42 } };
// ровный лёд — сама земля: ложится на рельеф, как круг солнца (path_sun.js ringBed). Только в объёме
export const lakeBed = base => (x, y) => { const u = x - LAKE.X, v = y - LAKE.Y; if (Math.abs(u) > LAKE.A + LAKE.SHORE || Math.abs(v) > LAKE.B + LAKE.SHORE) return base(x, y); const d = overIce(u, v), h = base(x, y); return d >= LAKE.SHORE ? h : mix(LAKE.TOP, h, smooth(d / LAKE.SHORE)); };
export const edgeK = a => 1 + 0.045 * Math.sin(a * 3 + 0.7) + 0.03 * Math.sin(a * 7 + 2.1);                       // берег неровный
// сколько единиц от кромки льда наружу (внутри — меньше нуля)
export function overIce(x, z) { const a = Math.atan2(z / LAKE.B, x / LAKE.A), r = Math.hypot(x / LAKE.A, z / LAKE.B); if (r < 0.01) return -LAKE.B; return (r - edgeK(a)) * Math.hypot(x, z) / r; }
export const onIce = (x, y) => overIce(x - LAKE.X, y - LAKE.Y) < 0;
// валуны рельефа, что заслоняли вещи: у огня — полынью, на островке у люка — торчал голым из снега. Земля на их месте — как вокруг: по четырём сторонам от валуна. Только в объёме
export const STONES_OFF = [[22934, 6592, 30], [22247, 6947, 26], [22610, 6642, 30]];
export const unstone = base => (x, y) => { for (const [X, Y, R] of STONES_OFF) { const u = x - X, v = y - Y, d = Math.hypot(u, v); if (d >= R) continue; const a = (u / R + 1) / 2, b = (v / R + 1) / 2, h = (mix(base(X - R, Y), base(X + R, Y), a) + mix(base(X, Y - R), base(X, Y + R), b)) / 2; return mix(h, base(x, y), smooth((d - R * 0.7) / (R * 0.3))); } return base(x, y); };
