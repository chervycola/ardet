// ═══════════════════════════════════════
// АВТОБЕГАЛКА · ДОРОГА — где пройдёт тот, кто идёт сам (autorun.js; weave/AUTORUN_2027-01-01.md). Слово автора 01.01: «можешь сделать автобегалку, чтобы я накидывал музыку, пока ты проходишь?»
//   Держат его те же упоры, что и гостя: стены, столбы, деревья, фигуры этой сцены (main.js blockers, solidLocs). Спросить у всех по точке стоит сорок микросекунд — на поиск пути их надо
//   тысячи, поэтому упоры разложены по клеткам (field), и точка спрашивает только своих соседей. Сам поиск — A* по сетке (route), порциями: сколько шагов поиска отдать кадру, решает зовущий, и
//   картина на поворотах не спотыкается. Найденный путь спрямляется (pull): идут не по клеткам, а от угла к углу.
// Чистый модуль: ни страницы, ни часов, ни случая — упоры, земля и запреты приходят снаружи (test/autorun.mjs).
// ═══════════════════════════════════════
const BIN = 32, key = (i, j) => i * 65536 + j, bin = v => Math.floor(v / BIN);
// мера: PAD — ближе этого к упору не идут; WIDE — а столько воздуха у стены хочется; STEEP — круче не подниматься (main.js держит с 2,4); DROP — с такого уступа не спускаться: назад не взойти
export const PATH = { CELL: 9, PAD: 5, WIDE: 13, STEEP: 1.5, DROP: 9, TIGHT: 0.9, HILL: 1.2, LIMIT: 24000 };

// ── ПОЛЕ ── D: { blockers, solids — что держит в этой сцене; holds(b) — держит ли сейчас; inSlab(b, x, y); blocked(x, y, list) — рамки плоской игры; mid: [CX, CY]; foot(x, y) — высота под ногой;
// shut(x, y) — куда нельзя и без упоров (огонь края, глубокая вода); step(x0, y0, x, y) — можно ли шагнуть так (черта эпохи, которую не переступают); door(b) — упор, который отходит сам (дверь дома) }
export function makeField(D) {
  const M = new Map(), [cx, cy] = D.mid, add = (b, kind, x0, x1, y0, y1) => { for (let i = bin(x0); i <= bin(x1); i++) for (let j = bin(y0); j <= bin(y1); j++) { const k = key(i, j); let q = M.get(k); if (!q) M.set(k, q = { b: [], s: [] }); q[kind].push(b); } };
  const roam = []; let n = 0;
  for (const b of D.blockers) {
    if (D.door && D.door(b)) continue; n++;
    if (b.roam) { roam.push(b); continue; }                                                                     // ходит сам (повозка солнца): место — по часу
    if (b.r !== undefined) add(b, 'b', b.x - b.r - 16, b.x + b.r + 16, b.y - b.r - 16, b.y + b.r + 16);
    else if (b.slab) { const R = Math.hypot(b.w * b.k / 2, b.half) + 16, x = b.X + cx, y = b.Z + cy; add(b, 'b', x - R, x + R, y - R, y + R); }
    else add(b, 'b', b.x0 - 16, b.x1 + 16, b.y0 - 16, b.y1 + 16);
  }
  for (const l of D.solids) { const b = l.solidBox || (l.solid ? l : null); if (!b || !Number.isFinite(b.x)) continue; add(l, 's', b.x - 24, b.x + b.w + 24, b.y - 24, b.y + b.h + 24); }
  // держит ли упор точку с запасом pad; h — высота ног: кто стоит выше верха упора, того он не держит
  const near = (b, x, y, pad, h) => {
    if (!D.holds(b) || (b.top !== undefined && h > b.top - 3) || (b.low !== undefined && h < b.low - 3)) return false;
    if (b.r !== undefined) return Math.hypot(x - b.x, y - b.y) < b.r + pad;
    if (b.slab) { const dx = x - cx - b.X, dz = y - cy - b.Z, lx = dx * b.cr - dz * b.sr, lz = dx * b.sr + dz * b.cr; if (Math.abs(lz) > b.half + pad || Math.abs(lx) > b.w * b.k / 2 + pad) return false;
      const c0 = Math.max(0, Math.floor((lx - pad) / b.k + b.w / 2)), c1 = Math.min(b.w - 1, Math.floor((lx + pad) / b.k + b.w / 2)); for (let c = c0; c <= c1; c++) if (b.cols[c] === 1 && (!b.live || b.live(x, y))) return true; return false; }
    return x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;
  };
  const F = {
    size: n, extra: [],                                                                                          // extra — { x, y, r }: где он уже упёрся, хотя поле говорило «свободно»
    free(x, y, pad = PATH.PAD, h = D.foot(x, y)) {
      if (D.shut && D.shut(x, y)) return false;
      const q = M.get(key(bin(x), bin(y))); if (q) { for (const b of q.b) if (near(b, x, y, pad, h)) return false; if (D.blocked(x, y, q.s)) return false; if (q.s.length && pad > 6) for (const [a, c] of [[pad - 6, 0], [6 - pad, 0], [0, pad - 6], [0, 6 - pad]]) if (D.blocked(x + a, y + c, q.s)) return false; } else if (D.blocked(x, y, [])) return false;
      for (const b of roam) if (near(b, x, y, pad + 4, h)) return false;
      for (const e of F.extra) if (Math.hypot(x - e.x, y - e.y) < e.r) return false;
      return true;
    },
    // пройдёт ли по прямой: через каждые step единиц свободно и не круто
    sees(x0, y0, x1, y1, pad = PATH.PAD, step = 5) {
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / step)); let h = D.foot(x0, y0);
      for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, g = D.foot(x, y); if (!F.free(x, y, pad, g) || g - h > PATH.STEEP * len / n + 0.6 || h - g > PATH.DROP || !F.step(x - (x1 - x0) / n, y - (y1 - y0) / n, x, y)) return false; h = g; }
      return true;
    },
    foot: D.foot, step: D.step || (() => true),
    // что стоит между глазом и вещью: 0 — чисто, 1 — мелочь вдали, 2 — стена, или куст у самого носа. skip — сколько единиц у самой вещи не считать: там она сама
    veil(x0, y0, x1, y1, skip = 0) {
      const len = Math.hypot(x1 - x0, y1 - y0), till = len - skip; let out = 0;
      for (let u = 4; u < till; u += 5) { const x = x0 + (x1 - x0) * u / len, y = y0 + (y1 - y0) * u / len, q = M.get(key(bin(x), bin(y))); if (!q) continue;
        for (const b of q.b) if (!b.note && near(b, x, y, 0, D.foot(x, y))) { const big = b.slab ? b.w * b.k : b.r !== undefined ? b.r * 2 : Math.max(b.x1 - b.x0, b.y1 - b.y0); if (big >= 20 || u < 46) return 2; out = 1; }
        if (q.s.length && D.blocked(x, y, q.s)) { if (u < till - 60) return 2; out = 1; } }
      return out;
    },
  };
  return F;
}

// ── ПОИСК ── из a в b по полю F; отдаёт генератор: next() — ещё порция (burst раскрытых клеток), value — null, пока ищет, в конце { pts: [[x, y], …], whole — дошёл ли до цели, n }.
// o: { cell, pad, near — насколько близко к цели довольно, margin — сколько вокруг прямой разрешено обходить, cost(x, y) — дороже ли здесь идти (1 — как везде) }
export function* route(F, a, b, o = {}) {
  const C = o.cell || PATH.CELL, pad = o.pad ?? PATH.PAD, near = o.near ?? C, mg = o.margin ?? 260, burst = o.burst || 400, cost = o.cost || null;
  const x0 = Math.min(a[0], b[0]) - mg, y0 = Math.min(a[1], b[1]) - mg, W = Math.ceil((Math.abs(a[0] - b[0]) + 2 * mg) / C) + 1, H = Math.ceil((Math.abs(a[1] - b[1]) + 2 * mg) / C) + 1, N = W * H;
  const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), st = new Uint8Array(N), hgt = new Float32Array(N), done = new Uint8Array(N);                       // st: 0 — не смотрели, 1 — просторно, 2 — у стены, 3 — нельзя
  const X = k => x0 + (k % W) * C, Y = k => y0 + Math.floor(k / W) * C, at = (x, y) => Math.max(0, Math.min(W - 1, Math.round((x - x0) / C))) + W * Math.max(0, Math.min(H - 1, Math.round((y - y0) / C)));
  const look = k => { if (st[k]) return st[k]; const x = X(k), y = Y(k), h = hgt[k] = F.foot(x, y); return st[k] = !F.free(x, y, pad, h) ? 3 : pad < PATH.WIDE && !F.free(x, y, PATH.WIDE, h) ? 2 : 1; };
  const s = at(a[0], a[1]), goal = b, hx = k => { const dx = Math.abs(X(k) - goal[0]), dy = Math.abs(Y(k) - goal[1]); return (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)) * 1.08; };
  const heap = [], val = new Float32Array(N), push = (k, v) => { val[k] = v; let i = heap.length; heap.push(k); while (i) { const p = (i - 1) >> 1; if (val[heap[p]] <= v) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
  const pop = () => { const top = heap[0], k = heap.pop(); if (heap.length) { const v = val[k]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && val[heap[c + 1]] < val[heap[c]]) c++; if (val[heap[c]] >= v) break; heap[i] = heap[c]; i = c; } heap[i] = k; } return top; };
  look(s); g[s] = 0; push(s, hx(s)); let best = s, bh = hx(s), n = 0, whole = false;
  while (heap.length && n < PATH.LIMIT) {
    const k = pop(); if (done[k]) continue; done[k] = 1; n++;
    const dist = Math.hypot(X(k) - b[0], Y(k) - b[1]); if (dist <= near) { best = k; whole = true; break; } if (hx(k) < bh) { bh = hx(k); best = k; }
    const i = k % W, j = (k - i) / W;
    for (let q = 0; q < 8; q++) {
      const di = q < 3 ? q - 1 : q === 3 ? -1 : q === 4 ? 1 : q - 6, dj = q < 3 ? -1 : q < 5 ? 0 : 1, I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= W || J >= H) continue;
      const m = J * W + I; if (done[m]) continue; const c = look(m); if (c === 3) continue;
      if (di && dj && (look(j * W + I) === 3 || look(J * W + i) === 3)) continue;                                  // угол наискось не режут
      if (!F.step(X(k), Y(k), X(m), Y(m))) continue;
      const len = di && dj ? C * 1.4142 : C, up = hgt[m] - hgt[k]; if (up > PATH.STEEP * len || -up > PATH.DROP + len * 0.4) continue;
      const v = g[k] + len * (c === 2 ? 1 + PATH.TIGHT : 1) * (cost ? cost(X(m), Y(m)) : 1) + Math.abs(up) * PATH.HILL;
      if (v < g[m]) { g[m] = v; from[m] = k; push(m, v + hx(m)); }
    }
    if (n % burst === 0) yield null;
  }
  const P = []; for (let k = best; k >= 0; k = from[k]) P.push([X(k), Y(k)]); P.reverse(); P[0] = [a[0], a[1]]; if (whole && near <= C * 1.5) P.push([b[0], b[1]]);
  return { pts: pull(F, P, pad), whole, n };
}

// спрямить: пока видно дальнюю точку — средние не нужны. Не дальше LEAP: длинная прямая мимо упоров читается дороже, чем стоит
const LEAP = 26;
export function pull(F, P, pad = PATH.PAD) {
  if (P.length < 3) return P; const out = [P[0]]; let i = 0;
  while (i < P.length - 1) { let j = Math.min(P.length - 1, i + LEAP); while (j > i + 1 && !(F.sees(P[i][0], P[i][1], P[j][0], P[j][1], Math.min(PATH.WIDE, pad + 3), 6) || (j - i < 9 && F.sees(P[i][0], P[i][1], P[j][0], P[j][1], pad, 5)))) j -= Math.max(1, Math.floor((j - i) / 4)); out.push(P[j]); i = j; }
  return out;
}
export const lenOf = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };

// ── ИДТИ ПО ПУТИ ── где он на пути и куда шагать: цель — точка в ahead единицах впереди по пути, но только та, что видно. W: { P, i } — путь и отрезок
export function follow(F, W, x, y, ahead) {
  const P = W.P; let best = W.i, bd = Infinity, bt = 0;
  for (let i = W.i; i < Math.min(P.length - 1, W.i + 4); i++) { const ax = P[i][0], ay = P[i][1], vx = P[i + 1][0] - ax, vy = P[i + 1][1] - ay, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2)), d = Math.hypot(x - ax - vx * t, y - ay - vy * t); if (d < bd - 1e-6) { bd = d; best = i; bt = t; } }
  W.i = best; W.off = bd;
  const walk = s => { let i = best, t = bt; for (;;) { const ax = P[i][0], ay = P[i][1], vx = P[i + 1][0] - ax, vy = P[i + 1][1] - ay, l = Math.hypot(vx, vy), rest = l * (1 - t); if (s <= rest || i + 2 >= P.length) { const u = Math.min(1, t + s / (l || 1)); return [ax + vx * u, ay + vy * u]; } s -= rest; i++; t = 0; } };
  let left = Math.hypot(P[best + 1][0] - P[best][0], P[best + 1][1] - P[best][1]) * (1 - bt); for (let i = best + 2; i < P.length; i++) left += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  let s = Math.min(ahead, left + 1), q = walk(s); while (s > 11 && !F.sees(x, y, q[0], q[1], 2.5, 5)) { s *= 0.62; q = walk(s); }
  return { to: q, left, off: bd, at: walk };
}
