// ═══════════════════════════════════════
// ПЛАЦ — место и ровная земля под помостом (way3_five.js, шестое кольцо равнины): площадь тем и площадь, что её выровняли. Дальше земля сходится со своей.
// Чистый модуль без ввозов: его берёт мера земли (world.js)
// ═══════════════════════════════════════
// AT — середина помоста на карте; TURN — куда он лицом: +z — к дороге, на юго-восток, +x — вправо от смотрящего на него с дороги
export const SQUARE = { AT: [20668, 7488], TURN: 50 * Math.PI / 180, R: 104, EDGE: 58 };
const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
export const fiveBed = base => { let y0 = null; return (x, y) => {
  const u = x - SQUARE.AT[0], v = y - SQUARE.AT[1], far = SQUARE.R + SQUARE.EDGE, h = base(x, y); if (Math.abs(u) > far || Math.abs(v) > far) return h;
  const d = Math.hypot(u, v) - SQUARE.R; if (d >= SQUARE.EDGE) return h; if (y0 === null) { y0 = 0; for (let k = 0; k < 24; k++) y0 += base(SQUARE.AT[0] + Math.cos(k * 2.4) * 15 * Math.sqrt(k), SQUARE.AT[1] + Math.sin(k * 2.4) * 15 * Math.sqrt(k)) / 24; } return h + (y0 - h) * (1 - smooth(d / SQUARE.EDGE));
}; };
