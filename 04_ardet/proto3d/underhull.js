// ═══════════════════════════════════════
// ПОД КОРПУСОМ — постройка, что висит, а не стоит (дирижабль у мачты): под ней ходят. Держит не весь её след, а то, что торчит на высоте тела над полом;
// пол же — земля или её собственный снег: подушка в рисунке ростом по пояс, и прежде странник упирался в неё, как в стену, посреди пустого места.
//   mesh — объём постройки (pos, idx), base — подошва, at — { X, Z, cr, sr }: где стоит и как повёрнута, ground(X, Z) — земля в осях сцены.
//   Отдаёт floor(X, Z) — верх подушки или null; solid(X, Z) — стоит ли тут стена, нога, щит или край подушки выше шага.
// Чистый счёт: ни страницы, ни холста (test/underhull.mjs).
// ═══════════════════════════════════════
export const UH = { CELL: 4, SLAB: 30, STEP: 9, LOW: 7, HEAD: 27, BIN: 3, FROM: -48 };   // клетка; выше SLAB — уже не подушка; выше STEP не шагнуть; тело держат грани от LOW до HEAD над полом
export function underHull({ pos, idx }, base, { X, Z, cr, sr }, ground) {
  const { CELL, SLAB, STEP, LOW, HEAD, BIN, FROM } = UH, key = (i, j) => (i + 4096) * 8192 + j + 4096, top = new Map(), bins = new Map(), BINS = 48, mask = new Map();
  const V = k => { const dx = pos[k] - X, dz = pos[k + 2] - Z; return [dx * cr - dz * sr, pos[k + 1] - base, dx * sr + dz * cr]; };
  const mark = (x, y, z) => { const b = Math.floor((y - FROM) / BIN); if (b < 0 || b >= BINS) return; const k = key(Math.floor(x / CELL), Math.floor(z / CELL)), q = mask.get(k) || [0, 0]; if (b < 30) q[0] |= 1 << b; else q[1] |= 1 << (b - 30); mask.set(k, q); };
  for (let t = 0; t < idx.length; t += 3) {
    const a = V(idx[t] * 3), b = V(idx[t + 1] * 3), c = V(idx[t + 2] * 3); if (Math.min(a[1], b[1], c[1]) > SLAB + HEAD) continue;
    const u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => c[i] - a[i]), ny = u[2] * w[0] - u[0] * w[2], L = Math.hypot(u[1] * w[2] - u[2] * w[1], ny, u[0] * w[1] - u[1] * w[0]) || 1, flat = Math.abs(ny) > 0.7 * L && Math.max(a[1], b[1], c[1]) <= SLAB;
    const n = Math.min(400, Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...u.map((v, i) => v - w[i]))) / (BIN * 0.8))));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const P = a.map((v, k) => v + u[k] * i / n + w[k] * j / n); if (flat) { const k = key(Math.floor(P[0] / CELL), Math.floor(P[2] / CELL)); if (!(top.get(k) >= P[1])) top.set(k, P[1]); } else mark(...P); }
  }
  // подушка — то ровное, что лежит широко: одинокая ступенька (рама лебёдки, подножие щита) — вещь, а не пол
  const wide = k => { const i = Math.floor(k / 8192) - 4096, j = k % 8192 - 4096; let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = top.get(key(i + a, j + b)); if (v !== undefined && Math.abs(v - top.get(k)) < 8) n++; } return n >= 15; };
  for (const k of top.keys()) if (wide(k)) bins.set(k, top.get(k));
  const cell = (x, z) => { const dx = x - X, dz = z - Z; return [Math.floor((dx * cr - dz * sr) / CELL), Math.floor((dx * sr + dz * cr) / CELL)]; };
  const slab = (x, z) => { const v = bins.get(key(...cell(x, z))); return v === undefined || base + v <= ground(x, z) ? null : base + v; };
  const has = (k, y0, y1) => { const q = mask.get(k); if (!q) return false; for (let b = Math.max(0, Math.ceil((y0 - FROM) / BIN)); b < BINS && FROM + b * BIN <= y1; b++) if (b < 30 ? q[0] & (1 << b) : q[1] & (1 << (b - 30))) return true; return false; };
  return {
    floor: slab, cells: bins.size,
    solid(x, z) {
      const g = ground(x, z), f = slab(x, z) ?? g, [i, j] = cell(x, z);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = key(i + a, j + b); if (has(k, f - base + LOW, f - base + HEAD)) return true; }
      // край подушки: с земли на неё выше шага не взойти
      return f > g + STEP && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !bins.has(key(i + a, j + b)) || !bins.has(key(i + 2 * a, j + 2 * b)));
    },
  };
}
