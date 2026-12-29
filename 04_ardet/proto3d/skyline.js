// ═══════════════════════════════════════
// ЛИНИЯ НЕБА · опоры и провода колец 6–8 — формой
//   В плоской игре опора и провода до следующей — один рисунок (render/arteryProps.js wires). Карточкой в объёме он вставал на дальний край своего пролёта, и опора
//   висела над землёй тем выше, чем круче линия шла вглубь. Здесь у рисунка взяты только места (span): опора стоит на своей земле, провод идёт от крюка до крюка и провисает.
//   Железные опоры вдвое выше рисованных и стоят через одну: решётка в рост трёх странников с шагом в свой рост читалась забором. Где опоре не место — на дороге, на поляне вещи, —
//   её нет, и провод дотягивается до следующей; дальше REACH не тянется: линия кончается пустыми изоляторами.
//   Мир горит: столбы сгорают до пня, железо стоит в копоти, провода падают и там и там.
// ═══════════════════════════════════════
import { C } from './mesh.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 };
// мера к рисунку; EVERY — не ближе скольки единиц следующая; REACH — дальше провод не тянется; ROAD — от середины дороги до опоры
export const SKY = { pylon: { K: 2, EVERY: 190, REACH: 340, ROAD: 34, SAG: 15 }, pole: { K: 1.5, EVERY: 80, REACH: 210, ROAD: 14, SAG: 6 } };
// крюки: [поперёк линии, высота] — в мере рисунка
export const HOOKS = { pylon: [[-11, 45.6], [0, 62.4], [11, 45.6]], pole: [[-3.4, 28.4], [3.4, 28.4]] };

// где стоят опоры: куски рисунка по порядку линии → цепочки мест. free(x, y, поле) — можно ли здесь; считается один раз на весь мир, от сцены не зависит
export function chainsOf(props, free) {
  const led = new Set(props.map(p => p.next).filter(Boolean)), out = [];
  for (const p0 of props) {
    if (!p0.span || led.has(p0)) continue; const kind = p0.span.pole ? 'pole' : 'pylon', S = SKY[kind]; let run = [];
    for (let p = p0; p; p = p.next) {
      const q = p.span, last = run[run.length - 1], d = last ? Math.hypot(q.x - last.x, q.y - last.y) : Infinity;
      if ((last && d < S.EVERY && p.next) || !free(q.x, q.y, S.ROAD)) continue;
      if (last && d > S.REACH) { out.push(run); run = []; }
      if (last && d < S.EVERY * 0.6) continue;                                             // последняя в линии — не вплотную к предыдущей
      run.push({ x: q.x, y: q.y, nx: q.nx, ny: q.ny, kind, lean: q.lean });
    }
    if (run.length) out.push(run);
  }
  // поперёк линии — по соседям, что остались: иначе плечи смотрят по дуге, которой уже нет
  for (const run of out) run.forEach((q, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l > 0) { q.nx = -dy / l; q.ny = dx / l; } });
  return out;
}
// можно ли здесь стоять: не на дороге и не на реке, не на поляне вещи, не в стене выросшей постройки. lines — дороги, дуги и реки; glades, walls — { x0, x1, y0, y1 }
export function freeOf(lines, glades, walls) {
  const G = 64, grid = new Map(), key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
  for (const l of lines) for (const p of l.pts) { const k = key(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const inside = (L, x, y, pad) => L.some(q => x > q.x0 - pad && x < q.x1 + pad && y > q.y0 - pad && y < q.y1 + pad);
  return (x, y, r) => {
    if (inside(glades, x, y, 4) || inside(walls, x, y, r * 0.6)) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of grid.get(key(x + a * G, y + b * G)) || []) if (Math.hypot(p.x - x, p.y - y) < r) return false;
    return true;
  };
}
const at = (q, [o, h], K, y) => [q.X + q.nx * o * K, y + h * K, q.Z + q.ny * o * K];
const turn = q => Math.atan2(-q.ny, q.nx);                                                 // ось x опоры — поперёк линии

// ── железная опора ── четыре ноги сходятся к голове, раскосы крестом, два плеча, гирлянды изоляторов
const LEV = [0, 12, 22.5, 31.5, 39, 45, 50], half = h => (h < 50 ? 7 - 4.9 * h / 50 : 2.1 - 1.5 * (h - 50) / 12);
function pylon(m, soot, far) {
  const id = m.id(), o = T(soot ? 0.12 : 0.46, { id }), thin = T(soot ? 0.1 : 0.4, { id }), w = far ? 0.62 : 0.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.tube([[sx * 7.8, -8, sz * 7.8], [sx * half(50), 50, sz * half(50)], [sx * 0.5, 62, sz * 0.5]], far ? 0.75 : 0.5, 4, o);
  const L = far ? [0, 22.5, 39, 50] : LEV, bar = (a, b) => m.tube([a, b], w * 0.62, 3, thin);
  for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], u = half(a), v = half(b);
    for (const s of far ? [1] : [-1, 1]) { bar([-u, a, s * u], [v, b, s * v]); bar([u, a, s * u], [-v, b, s * v]); bar([s * u, a, -u], [s * v, b, v]); bar([s * u, a, u], [s * v, b, -v]); if (!far) { bar([-v, b, s * v], [v, b, s * v]); bar([s * v, b, -v], [s * v, b, v]); } } }
  for (const s of [-1, 1]) { m.tube([[s * 1.8, 50, 0], [s * 11.2, 50, 0]], w, 4, o); m.tube([[s * 1.2, 55, 0], [s * 11.2, 50.3, 0]], w * 0.8, 3, o); if (!far) m.tube([[s * 5.6, 50, 0], [s * 4.6, 53, 0]], w * 0.6, 3, thin);
    const B = soot ? T(0.2, { id: m.id() }) : { ...BONE, id: m.id() }; if (far) m.box(s * 11 - 0.5, 45.8, -0.5, s * 11 + 0.5, 50, 0.5, B); else for (let k = 0; k < 4; k++) m.push().move(s * 11, 46 + k * 0.98, 0).lathe([[0.2, 0], [0.62, 0.22], [0.22, 0.62]], 6, B).pop(); }
}
// ── столб ── клонится, перекладина с двумя изоляторами; сгорел — пень
function pole(m, lean, soot, far) {
  const id = m.id(), r = far ? 0.8 : 0.62, x = lean * 0.6; if (soot) { m.taper(-0.7, -0.7, 0.7, 0.7, -3, -0.35, -0.3, 0.3, 0.35, 4.2, T(0.08, { id })); return; }
  m.tube([[0, -5, 0], [x * 0.5, 15, 0], [x, 30, 0]], u => r * (1.15 - 0.4 * u), 6, { ...T(0.34, { id }), cap: true });
  m.box(x - 4.2, 26.4, -0.36, x + 4.2, 27.2, 0.36, T(0.42, { id: m.id() })); for (const s of [-1, 1]) { m.tube([[x + s * 2.6, 26.5, 0.1], [x, 24, 0.1]], 0.16, 3, T(0.3)); m.push().move(x + s * 3.4, 0, 0).lathe([[0.18, 27.2], [0.42, 27.6], [0.3, 28.3], [0, 28.5]], 6, { ...BONE, id: m.id() }).pop(); }
}
// провод: дуга от крюка до крюка. Толщина — от дали до середины сцены: вблизи нитка, вдали не рвётся на точки
function wire(m, A, B, sag, id) {
  const d = Math.hypot((A[0] + B[0]) / 2, (A[2] + B[2]) / 2), r = Math.min(1.1, 0.16 + d * 0.00055), n = d < 900 ? 10 : 5, P = [];
  for (let i = 0; i <= n; i++) { const u = i / n; P.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - sag * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u]); }
  m.tube(P, r, 3, { ...BONE, id });
}

// o: cx, cy, ZS — середина сцены; box — что строить; ground(x, y); burnt(x, y) — прошёл ли здесь огонь. Отдаёт упоры ног: { x, y, r }
export function buildSkyline(m, chains, o) {
  const feet = [], inb = q => q.x > o.box.x0 && q.x < o.box.x1 && q.y > o.box.y0 && q.y < o.box.y1, wid = m.id();
  for (const run of chains) {
    const Q = run.map(q => ({ ...q, X: q.x - o.cx, Z: (q.y - o.cy) * o.ZS, on: inb(q) }));
    Q.forEach((q, i) => {
      const nx = Q[i + 1]; if (!q.on && !(nx && nx.on)) return; const S = SKY[q.kind], y = q.gy ??= o.ground(q.x, q.y), soot = o.burnt(q.x, q.y), far = Math.hypot(q.X, q.Z) > 800;
      if (q.on) { m.push().move(q.X, y, q.Z).rotY(turn(q)).scale(S.K); if (q.kind === 'pole') pole(m, q.lean, soot, far); else pylon(m, soot, far); m.pop();
        if (q.kind === 'pole') { if (!soot) feet.push({ x: q.x, y: q.y, r: 1.8 }); } else { const w = 7 * S.K; for (const [a, b] of [[-w, -w], [w, -w], [-w, w], [w, w]]) feet.push({ x: q.x + q.nx * a - q.ny * b, y: q.y + (q.ny * a + q.nx * b) / o.ZS, r: 2.2 }); } }
      if (!nx || soot || o.burnt(nx.x, nx.y)) return; const y2 = nx.gy ??= o.ground(nx.x, nx.y), len = Math.hypot(nx.X - q.X, nx.Z - q.Z);
      for (const h of HOOKS[q.kind]) { const lean = z => (q.kind === 'pole' ? [h[0] + z.lean * 0.6, h[1]] : h); wire(m, at(q, lean(q), S.K, y), at(nx, lean(nx), S.K, y2), S.SAG * (len / S.EVERY) ** 2 * (h[0] ? 1 : 0.6), wid); }
    });
  }
  return feet;
}
