// ═══════════════════════════════════════
// МЕСТО НА СТЕНЕ — где у постройки эпохи может стоять надпись. Чем и как она сделана — epochink.js (слово автора 29.12: надписи — «как естественно созданные людьми, жившими
// в то время»), здесь только стена: ровный кусок нужной величины без проёмов, лицом к дороге, на высоте руки того, кто писал; либо место, заданное рукой — фриз, косяк, крыша.
// Чистый модуль: числа, ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
// SEE, DROP — с какой дали надпись собирается и разбирается (у больших — FAR); RISE — за сколько проступает издали, чтобы не выскакивать; TOP — выше этого рукой не писали
export const WALL = { SEE: 460, DROP: 620, FAR: 1500, GONE: 1750, RISE: 0.9, LOW: 9, TOP: 58, HIGH: 128 };
// ── МЕСТО НА СТЕНЕ ──
// Стороны постройки в её мерах (archadds.js toWall): x — вправо по лицу, y — вверх, z — от лица. uvn — точка в мерах стены, back — обратно
export const WALL_SIDES = {
  f: { uvn: (x, y, z) => [x, y, z], back: (u, v, n) => [u, v, n], out: [0, 0, 1] },
  b: { uvn: (x, y, z) => [-x, y, -z], back: (u, v, n) => [-u, v, -n], out: [0, 0, -1] },
  r: { uvn: (x, y, z) => [-z, y, x], back: (u, v, n) => [n, v, -u], out: [1, 0, 0] },
  l: { uvn: (x, y, z) => [z, y, -x], back: (u, v, n) => [-n, v, u], out: [-1, 0, 0] },
};
const CELL = 2.5;
// карта стороны: сколько стена выступает наружу в каждой клетке полосы [v0, v1] (−Infinity — стены нет) и темна ли там краска: ink(треугольник, доли) → 0…1
export function wallMap(local, idx, side, v0, v1, ink = null) {
  const S = WALL_SIDES[side], P = new Float32Array(local.length); let u0 = Infinity, u1 = -Infinity;
  for (let i = 0; i < local.length; i += 3) { const [u, v, n] = S.uvn(local[i], local[i + 1], local[i + 2]); P[i] = u; P[i + 1] = v; P[i + 2] = n; if (v < v1) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); } }
  if (!(u1 > u0)) return null;
  const nu = Math.ceil((u1 - u0) / CELL), nv = Math.ceil((v1 - v0) / CELL), N = new Float32Array(nu * nv).fill(-Infinity), T = new Float32Array(nu * nv).fill(1);
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, va = P[a + 1], vb = P[b + 1], vc = P[c + 1]; if (Math.max(va, vb, vc) < v0 || Math.min(va, vb, vc) > v1) continue;
    const ua = P[a], ub = P[b], uc = P[c], det = (ub - ua) * (vc - va) - (uc - ua) * (vb - va); if (Math.abs(det) < 1e-6) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ua, ub, uc) - u0) / CELL - 0.5)), i1 = Math.min(nu - 1, Math.ceil((Math.max(ua, ub, uc) - u0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(va, vb, vc) - v0) / CELL - 0.5)), j1 = Math.min(nv - 1, Math.ceil((Math.max(va, vb, vc) - v0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = u0 + (i + 0.5) * CELL, v = v0 + (j + 0.5) * CELL, l1 = ((u - ua) * (vc - va) - (uc - ua) * (v - va)) / det, l2 = ((ub - ua) * (v - va) - (u - ua) * (vb - va)) / det, l0 = 1 - l1 - l2; if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue;
      const n = l0 * P[a + 2] + l1 * P[b + 2] + l2 * P[c + 2], q = j * nu + i; if (n > N[q] + 1e-3) { N[q] = n; T[q] = ink ? ink(idx[t], idx[t + 1], idx[t + 2], l0, l1, l2) : 1; }
    }
  }
  return { u0, v0, nu, nv, N, T };
}
// ровный ли кусок: n = a + b·u + c·v + d·(u − um)² по краям и середине, невязка — по всем клеткам. d — округлость: у брожа и башни строка обходит стену. Отдаёт коэффициенты или null
export function flatAt(M, u0, u1, v0, v1, tol = 0.75) {
  const i0 = Math.floor((u0 - M.u0) / CELL), i1 = Math.ceil((u1 - M.u0) / CELL) - 1, j0 = Math.floor((v0 - M.v0) / CELL), j1 = Math.ceil((v1 - M.v0) / CELL) - 1; if (i0 < 0 || j0 < 0 || i1 >= M.nu || j1 >= M.nv || i1 <= i0 || j1 < j0) return null;
  const n = (i, j) => M.N[j * M.nu + i], A = n(i0, j0), B = n(i1, j0), Cc = n(i0, j1); if (!Number.isFinite(A) || !Number.isFinite(B) || !Number.isFinite(Cc)) return null;
  const bu = (B - A) / ((i1 - i0) * CELL), cv = j1 > j0 ? (Cc - A) / ((j1 - j0) * CELL) : 0, half = (i1 - i0) * CELL / 2, im = (i0 + i1) / 2, sag = (n(Math.floor(im), j0) + n(Math.ceil(im), j0)) / 2 - (A + B) / 2, d = Math.abs(sag) < 0.5 ? 0 : -sag / (half * half); if (!Number.isFinite(sag) || Math.abs(bu) > 0.12 || Math.abs(cv) > 0.4 || d > 0 || Math.abs(2 * d * half) > 1.1) return null;
  let dark = 0, hi = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const w = (i - im) * CELL, e = n(i, j) - (A + bu * (i - i0) * CELL + cv * (j - j0) * CELL + d * (w * w - half * half)); if (!(Math.abs(e) < tol)) return null; hi = Math.max(hi, e); if (M.T[j * M.nu + i] < 0.12) dark++; }   // hi — самый высокий бугор под строкой: буквы лягут поверх него
  const um = M.u0 + (im + 0.5) * CELL; return { a: A + hi - bu * (M.u0 + (i0 + 0.5) * CELL) - cv * (M.v0 + (j0 + 0.5) * CELL) - d * half * half, b: bu, c: cv, d, um, dark: dark / ((i1 - i0 + 1) * (j1 - j0 + 1)) };
}
// стена под строкой, чьё место задано рукой: плоскость по клеткам прямоугольника; щели и ниши (дальше шести единиц от середины) не в счёт
export function planeAt(M, u0, u1, v0, v1) {
  const P = []; for (let j = Math.max(0, Math.floor((v0 - M.v0) / CELL)); j < Math.min(M.nv, Math.ceil((v1 - M.v0) / CELL)); j++) for (let i = Math.max(0, Math.floor((u0 - M.u0) / CELL)); i < Math.min(M.nu, Math.ceil((u1 - M.u0) / CELL)); i++) { const n = M.N[j * M.nu + i]; if (Number.isFinite(n)) P.push([M.u0 + (i + 0.5) * CELL, M.v0 + (j + 0.5) * CELL, n]); }
  if (P.length < 6) return null; const top = P.map(q => q[2]).sort((p, q) => p - q)[Math.floor(P.length * 0.6)], L = P.filter(q => Math.abs(q[2] - top) < 6), N = L.length, um = L.reduce((s, q) => s + q[0], 0) / N, vm = L.reduce((s, q) => s + q[1], 0) / N, nm = L.reduce((s, q) => s + q[2], 0) / N;
  let uu = 0, vv = 0, uv = 0, un = 0, vn = 0; for (const [u, v, n] of L) { uu += (u - um) ** 2; vv += (v - vm) ** 2; uv += (u - um) * (v - vm); un += (u - um) * (n - nm); vn += (v - vm) * (n - nm); } const det = uu * vv - uv * uv, bu = Math.abs(det) > 1e-6 ? (un * vv - vn * uv) / det : 0, cv = Math.abs(det) > 1e-6 ? (vn * uu - un * uv) / det : 0, a = nm - bu * um - cv * vm;
  const up = L.map(([u, v, n]) => n - a - bu * u - cv * v).sort((p, q) => p - q)[Math.floor((N - 1) * 0.96)]; return { a, b: bu, c: cv, d: 0, um, dark: 0, rough: true, up: Math.max(0, up) };   // up — на сколько над средней плоскостью выходит камень: ровная доска ложится поверх него
}
// неровная кладка (брох сложен всухую, у колокольни пояса): строка ложится по самому камню (wallAt по M), лишь бы под ней везде был камень и не дальше ROUGH от средней плоскости
const ROUGH = 5; export function roughAt(M, u0, u1, v0, v1) {
  const F = planeAt(M, u0, u1, v0, v1); if (!F || Math.abs(F.b) > 0.3 || Math.abs(F.c) > 0.6) return null; let n = 0, dark = 0;
  for (let j = Math.floor((v0 - M.v0) / CELL); j < Math.ceil((v1 - M.v0) / CELL); j++) for (let i = Math.floor((u0 - M.u0) / CELL); i < Math.ceil((u1 - M.u0) / CELL); i++) { if (i < 0 || j < 0 || i >= M.nu || j >= M.nv) return null; const q = j * M.nu + i, e = M.N[q] - (F.a + F.b * (M.u0 + (i + 0.5) * CELL) + F.c * (M.v0 + (j + 0.5) * CELL)); if (!(Math.abs(e) < ROUGH)) return null; n++; if (M.T[q] < 0.12) dark++; }
  return { ...F, dark: dark / n };
}
// что стена знает о месте перед собой: земля (по самому миру, а не по сетке сцены: иначе место строки зависело бы от того, откуда к ней пришли), дорога, можно ли встать.
// height(X, Z), free(X, Z) — в мерах сцены; roads — точки дорог там же. Точка перед стеной — в step единицах от самой выступающей клетки низа (у моста низа нет — от первой, что есть)
export function wallEnv(q, maps, { height, roads, free, fromWall }) {
  const cr = Math.cos(q.rot), sr = Math.sin(q.rot), out = s => { const [x, , z] = WALL_SIDES[s].out; return [x * cr + z * sr, -x * sr + z * cr]; };
  const stand = (s, u, step) => { const M = maps[s], i = Math.max(0, Math.min(M.nu - 1, Math.floor((u - M.u0) / CELL))); let n = -Infinity; for (let j = 0; j < M.nv && (j < 22 || !Number.isFinite(n)); j++) n = Math.max(n, M.N[j * M.nu + i]); return Number.isFinite(n) ? fromWall(q, ...WALL_SIDES[s].back(u, 0, n + step)) : null; };
  return {
    ground: (s, u) => { let g = NaN; for (const step of [3, 14]) { const p = stand(s, u, step); if (p) { const h = height(p[0], p[2]) - q.Y; g = Number.isFinite(g) ? Math.max(g, h) : h; } } return g; },
    free: (s, u) => { const p = stand(s, u, 34); return !!p && free(p[0], p[2]); },
    road: (s, u) => { const p = stand(s, u, 0); if (!p) return [9e9, -1]; let d = 1e9, r = null; for (const t of roads) { const e = Math.hypot(t[0] - p[0], t[1] - p[2]); if (e < d) { d = e; r = t; } } const o = out(s); return [d, r ? ((r[0] - p[0]) * o[0] + (r[1] - p[2]) * o[1]) / Math.max(1, d) : -1]; },
  };
}
// сколько стена выступает в точке (u, v) места; кладка неровная (M: место задано рукой, баба, башня) — по самому камню под точкой: черта ложится в неё, а не тонет
export function wallAt(p, u, v) {
  const flat = p.a + p.b * u + p.c * v + p.d * (u - p.um) ** 2, M = p.M; if (!M) return flat;
  const i = Math.floor((u - M.u0) / CELL), j = Math.floor((v - M.v0) / CELL); let top = -Infinity; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (a >= 0 && b >= 0 && a < M.nu && b < M.nv) { const n = M.N[b * M.nu + a]; if (Number.isFinite(n) && Math.abs(n - flat) < 9) top = Math.max(top, n); }
  return Number.isFinite(top) ? top + 0.7 : flat;                                        // с запасом: меж клетками камень бывает выше, а башня сужается кверху
}
// светла ли стена под местом: 0 — чернота, 1 — кость (по краске рисунка)
const lightAt = (M, u0, u1, v0, v1) => { let s = 0, n = 0; for (let j = Math.max(0, Math.floor((v0 - M.v0) / CELL)); j < Math.min(M.nv, Math.ceil((v1 - M.v0) / CELL)); j++) for (let i = Math.max(0, Math.floor((u0 - M.u0) / CELL)); i < Math.min(M.nu, Math.ceil((u1 - M.u0) / CELL)); i++) if (Number.isFinite(M.N[j * M.nu + i])) { s += M.T[j * M.nu + i]; n++; } return n ? s / n : 0.5; };
// места надписям постройки. specs — записи epochink.js: w, h — сколько надписи нужно стены; at: [сторона, x, y, наклон°] — место рукой (x — от середины вправо, если стоять к ней лицом; y — низ, от подошвы);
// rect — по чертежу; иначе ищется само: up: [от, до, лучше] — высота низа над землёй. Отдаёт [{ spec, side, u, v, tilt, lum, … плоскость }]; чего поставить негде — того нет в списке
export function placeAreas(maps, specs, env) {
  const got = [], used = [], memo = new Map(), ask = (k, side, u) => { const q = Math.round(u / 8), key = k + side + q; if (!memo.has(key)) memo.set(key, env[k](side, q * 8)); return memo.get(key); };
  const take = (spec, side, u, v, F, tilt = 0, cos = 1, k = 1, w = spec.w * k, h = spec.h * k, M = maps[side]) => { used.push({ side, u0: u - 1.5, u1: u + w + 1.5, v0: v - 1.5, v1: v + h + 1.5 }); got.push({ spec, side, u, v, w, h, k, tilt: tilt * Math.PI / 180, cos, a: F.a + (spec.flat && F.up ? F.up : 0), b: F.b, c: F.c, d: F.d, um: F.um, M: F.rough && !spec.flat ? M : null, lum: lightAt(M, u, u + w, v, v + h) }); };
  // место по чертежу постройки: rect — [x0, y0, x1, y1] в точках плана (src/sprites/arch), W — ширина плана там же. Есть у надписи свои w и h — она вписана в это место (grow — во сколько раз крупнее), нет — занимает его целиком
  for (const spec of specs) if (spec.rect) { const side = spec.side || 'f', [x0, y0] = env.plan(spec.W, spec.rect[0], spec.rect[3]), [x1, y1] = env.plan(spec.W, spec.rect[2], spec.rect[1]), M = y1 > WALL.HIGH + 24 && env.band ? env.band(side, y0 - 8, y1 + 8) : maps[side], F = M && (flatAt(M, x0, x1, y0, y1, 1.2) || planeAt(M, x0, x1, y0, y1)); if (!F) continue; if (!spec.w) { take(spec, side, x0, y0, F, spec.tilt || 0, 1, spec.px ? (x1 - x0) / (spec.rect[2] - spec.rect[0]) : 1, x1 - x0, y1 - y0, M); continue; } const k = Math.min((x1 - x0) / spec.w, (y1 - y0) / spec.h) * (spec.grow || 1); take(spec, side, (x0 + x1 - spec.w * k) / 2, (y0 + y1 - spec.h * k) / 2, F, spec.tilt || 0, 1, k, spec.w * k, spec.h * k, M); }
  for (const spec of specs) if (spec.at) { const [side, x, y, tilt = 0] = spec.at, M = maps[side], u = (side === 'b' ? -x : x) - spec.w / 2, F = M && (flatAt(M, u, u + spec.w, y, y + spec.h, 1.2) || planeAt(M, u, u + spec.w, y, y + spec.h)); if (F) take(spec, side, u, y, F, tilt); }
  for (const spec of specs) if (!spec.at && !spec.body && !spec.rect) {
    // не нашлось ровного куска в полный рост — та же надпись помельче: на три четверти, вполовину
    const [lo, hi, good] = spec.up || [WALL.LOW, 30, 18]; let best = null, k = 1;
    for (k of [1, 0.78, 0.6, 0.46]) { const w = spec.w * k, h = spec.h * k; for (const fit of [flatAt, roughAt]) { for (const [side, M] of Object.entries(maps)) { if (!M || (spec.side && !spec.side.includes(side))) continue; const end = M.u0 + M.nu * CELL;
      for (let u = M.u0 + 2; u + w + 2 <= end; u += CELL * 2) { const mid = u + w / 2, G = [u, mid, u + w].map(x => ask('ground', side, x)); if (!G.every(Number.isFinite)) continue; const g = Math.max(...G);
        const [far, cos] = ask('road', side, mid), top = cos * 1.5 - far / 700 - (side === 'b' ? 0.25 : 0); if ((best && top <= best.score) || !ask('free', side, mid)) continue;
        for (let up = lo; up <= hi; up += CELL) { const v = g + up, score = top - Math.abs(up - good) / 24; if (best && score <= best.score) continue; if (used.some(q => q.side === side && u < q.u1 + 3 && u + w > q.u0 - 3 && v < q.v1 + 2 && v + h > q.v0 - 2)) continue;
          const F = fit(M, u - 0.6, u + w + 0.6, v - 0.6, v + h + 0.6); if (!F || F.dark > 0.3) continue; const clean = score - F.dark * 1.6; if (best && clean <= best.score) continue; best = { score: clean, cos, side, u, v, F }; } } }
      if (best && best.cos > 0.2) break; } if (best) break; }
    if (best) take(spec, best.side, best.u, best.v, best.F, spec.tilt || 0, best.cos, k);
  }
  return got;
}
// надпись → в сетку: put(x, y, z) — из мер постройки в мир. Рисует запись сама: draw(m, at, { lum, seed }) — at(u, v, n) от левого нижнего угла места
export function inkWall(m, places, put) { for (const p of places) { const S = WALL_SIDES[p.side], c = Math.cos(p.tilt), s = Math.sin(p.tilt), hw = p.w / 2, at = (X, Y, n) => { const x = X * p.k, y = Y * p.k; let u = p.u + x, v = p.v + y; if (p.tilt) { const a = x - hw; u = p.u + hw + a * c - y * s; v = p.v + a * s + y * c; } return put(...S.back(u, v, wallAt(p, u, v) + n)); }; at.fine = p.M ? (p.spec.px ? 1.6 / p.k : 1.4) : 0; at.lum = p.lum; p.spec.draw(m, at, { lum: p.lum, seed: p.spec.seed || 1, w: p.w / p.k, h: p.h / p.k }); } return m; }
