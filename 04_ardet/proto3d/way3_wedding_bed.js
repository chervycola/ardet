// ═══════════════════════════════════════
// МЕСТО ПОД ЛЕДЯНОЙ КОМНАТОЙ — ровная площадка у «Свадьбы» (way3_wedding.js). Поле здесь поднимается от дороги на десять единиц за полсотни шагов, а лёд клали по уровню: без площадки задняя стена ушла бы в бугор.
//   Ровный круг R, за ним земля сходится со своей за EDGE. Чистый модуль: его берёт мера земли (world.js), сам ни от чего не зависит.
// ═══════════════════════════════════════
export const WED_AT = [19346, 8188], WED_PAD = { R: 54, EDGE: 40, DY: -1.2 };
const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
export const wedBed = base => { let y0 = null; return (x, y) => {
  const u = x - WED_AT[0], v = y - WED_AT[1], far = WED_PAD.R + WED_PAD.EDGE; if (Math.abs(u) > far || Math.abs(v) > far) return base(x, y);
  const h = base(x, y), d = Math.hypot(u, v) - WED_PAD.R; if (d >= WED_PAD.EDGE) return h; y0 ??= base(...WED_AT) + WED_PAD.DY; return h + (y0 - h) * (1 - smooth(d / WED_PAD.EDGE));
}; };
