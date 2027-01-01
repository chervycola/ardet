// ═══════════════════════════════════════
// ЛУЖАЙКА ПОД МАШИНОЙ — ровное место у Турка (way3_turk.js). Склон здесь волнами: тот, кто подходил, стоял на восемь единиц ниже и видел ребро крышки, а не доску с матом.
//   Ровный круг R, за ним земля сходится со своей за EDGE. Чистый модуль: его берёт мера земли (world.js), сам ни от чего не зависит.
// ═══════════════════════════════════════
export const TURK_AT = [4904, 11896], LAWN = { R: 50, EDGE: 42, DY: -1.5 };
const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
export const turkBed = base => { let y0 = null; return (x, y) => {
  const u = x - TURK_AT[0], v = y - TURK_AT[1], far = LAWN.R + LAWN.EDGE, h = base(x, y); if (Math.abs(u) > far || Math.abs(v) > far) return h;
  const d = Math.hypot(u, v) - LAWN.R; if (d >= LAWN.EDGE) return h; y0 ??= base(...TURK_AT) + LAWN.DY; return h + (y0 - h) * (1 - smooth(d / LAWN.EDGE));
}; };
