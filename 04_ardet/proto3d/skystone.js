// ═══════════════════════════════════════
// ЛИНИЯ НЕБА · камень, бетон и труба — формой: акведук (кольца 1–2), аркады (3–5), эстакада (9), ручей на арках (2), труба реки (7–8)
//   Линия идёт рядом с каждой дорогой от городка до края и стареет вместе с миром: вода, вера, телеграф, ток, машины. Опоры ЛЭП и столбы — skyline.js.
//   В плоской игре каждый пролёт — свой рисунок (render/arteryProps.js). Карточками они были лицом только к югу: вдоль северной и южной дорог акведук стоял рядом планок ребром.
//   Здесь у линии взят только ход (world/arteries.js), а раскладка своя: пролёт крупнее рисованного, верх ровный — его держит вода, — а неровность земли добирают опоры.
//   Где опоре нельзя (дорога, поляна вещи, постройка), она сдвигается вдоль линии; некуда — там прореха. Рухнувшее видно: пята арки у крайней опоры, обломанные столбы, камни в траве.
//   Огонь камню не страшен: стоит, а копоть ложится вслед за кромкой (main.js).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { flyDeck, flyPiers, flyoverPlan } from './flyover.js';
import { TOWN } from '../src/world/disc.js';
export const CAST = 3000;                                               // метка в свободной графе узора (штрих её не читает): литой бетон, швов кладки нет — matter_stone.js
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
const fr = n => { const v = Math.sin(n * 127.13 + 3.1) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// PITCH — от опоры до опоры; H — от земли до низа верха; T — сам верх; w, d — полширины опоры вдоль и поперёк; ROAD — от середины дороги до опоры
export const STONE = {
  aqueduct: { PITCH: 40, H: 56, T: 9, w: 4.4, d: 5.2, ROAD: 17 },
  stream: { PITCH: 38, H: 46, T: 7, w: 4.2, d: 5, ROAD: 15 },
  arcade: { PITCH: 44, H: 74, T: 4, w: 2.9, d: 2.3, ROAD: 15 },
  flyover: { PITCH: 114, H: 60, T: 9, hw: 24, k: 1.7, ROAD: 22 },
  pipe: { PITCH: 36, H: 9, R: 3.3, ROAD: 25, UP: 46 },                                    // ROAD больше половины шага: дорога между козлами тоже замечена
};
// что стоит: пролёты идут кусками, между кусками прорехи; у аркад прорех больше
const stands = { aqueduct: k => k % 11 < 6 + Math.floor(5 * fr(Math.floor(k / 11) * 3.1)), arcade: k => k % 9 < 3 + Math.floor(4 * fr(Math.floor(k / 9) * 5.7 + 2)), stream: () => true };

// раскладка — раз на весь мир. lines — линии игры, free(x, y, поле) — можно ли поставить опору, height(x, y) — земля; solid(x, y, поле) — нет ли тут постройки: перед ней труба уходит под землю
export function stoneRuns(lines, free, height, solid = null) {
  const out = [];
  for (const L of lines) {
    if ((L.kind !== 'sky' && L.kind !== 'river') || /^(sky|river):town/.test(L.id)) continue;
    const at = s => { let lo = 0, hi = L.pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.pts[m].s <= s) lo = m; else hi = m; } const a = L.pts[lo], b = L.pts[hi], t = cl((s - a.s) / ((b.s - a.s) || 1)); return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), ok: a.ok !== false && b.ok !== false }; };
    const parts = []; let c = null; for (const p of L.pts) { if (p.x > TOWN.x0 - 30 && p.x < TOWN.x1 + 30 && p.y > TOWN.y0 - 30 && p.y < TOWN.y1 + 30) { c = null; continue; }   // линия начинается за воротами: в городке стоит только то, что его
      if (!c || c.st !== p.st) parts.push(c = { st: p.st, s0: p.s, s1: p.s }); c.s1 = p.s; }
    for (const r of parts) {
      const kind = L.kind === 'river' ? { aqueduct: 'stream', pipe: 'pipe' }[r.st] : { aqueduct: 'aqueduct', arcade: 'arcade', flyover: 'flyover' }[r.st]; if (!kind || r.s1 - r.s0 < 90) continue;
      const S = STONE[kind];
      if (kind === 'flyover') { const pts = []; for (let s = r.s0; s <= r.s1; s += 12) { const q = at(s); pts.push({ x: q.x, y: q.y }); } out.push({ kind, id: L.id, pts, box: boxOf(pts) }); continue; }
      const n = Math.max(2, Math.round((r.s1 - r.s0) / S.PITCH)), P = [];
      for (let k = 0; k <= n; k++) {
        const s = r.s0 + (r.s1 - r.s0) * k / n; let q = at(s), ok = q.ok && free(q.x, q.y, S.ROAD);
        if (!ok && k && k < n && kind !== 'pipe') for (const d of [5, -5, 10, -10, 15, -15]) { const z = at(s + d); if (z.ok && free(z.x, z.y, S.ROAD)) { q = z; ok = true; break; } }
        const deep = kind === 'pipe' && !!solid && !solid(q.x, q.y, S.PITCH); P.push({ x: q.x, y: q.y, ok: ok || kind === 'pipe', road: !ok && !deep, deep, g: height(q.x, q.y) });
      }
      // верх ровный: земля сглажена на три опоры в обе стороны, но опора не короче четырёх пятых
      P.forEach((q, k) => { let a = 0, b = 0; for (let j = -3; j <= 3; j++) { const z = P[k + j]; if (z) { a += z.g * (4 - Math.abs(j)); b += 4 - Math.abs(j); } } q.lift = kind === 'stream' ? Math.min(1, 0.08 + 0.2 * Math.min(k, n - k)) : 1; q.D = Math.max(a / b + S.H * q.lift, q.g + S.H * 0.8 * q.lift); });
      const st = P.slice(1).map((_, k) => kind === 'pipe' || (P[k].ok && P[k + 1].ok && stands[kind](k)) || (kind === 'stream'));
      // нормаль у опоры — средняя между соседями: верх на изломе не рвётся
      P.forEach((q, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n, k + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; q.nx = -dy / l; q.ny = dx / l; });
      out.push({ kind, id: L.id, P, st, box: boxOf(P) });
    }
  }
  return out;
}
const boxOf = P => ({ x0: Math.min(...P.map(q => q.x)), x1: Math.max(...P.map(q => q.x)), y0: Math.min(...P.map(q => q.y)), y1: Math.max(...P.map(q => q.y)) });

// грань, повёрнутая от точки inn
function quad(m, a, b, c, d, inn, ink) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = n[0] * (a[0] - inn[0]) + n[1] * (a[1] - inn[1]) + n[2] * (a[2] - inn[2]);
  if (s >= 0) m.quad(a, b, c, d, ink); else m.quad(d, c, b, a, ink);
}
// брус вдоль линии между долями u0…u1 пролёта: at(u, v, y) — точка; v — поперёк
function bar(m, at, u0, u1, v0, v1, lo, hi, ink, ends = '') {
  const P = (u, v, h) => at(u, v, h), y0 = u => (typeof lo === 'function' ? lo(u) : lo), y1 = u => (typeof hi === 'function' ? hi(u) : hi), q = (a, b, c, d, inn) => quad(m, a, b, c, d, inn, ink), mid = P((u0 + u1) / 2, (v0 + v1) / 2, (y0(u0) + y1(u0)) / 2);
  q(P(u0, v0, y0(u0)), P(u1, v0, y0(u1)), P(u1, v0, y1(u1)), P(u0, v0, y1(u0)), mid); q(P(u0, v1, y0(u0)), P(u1, v1, y0(u1)), P(u1, v1, y1(u1)), P(u0, v1, y1(u0)), mid);
  q(P(u0, v0, y1(u0)), P(u1, v0, y1(u1)), P(u1, v1, y1(u1)), P(u0, v1, y1(u0)), mid); q(P(u0, v0, y0(u0)), P(u1, v0, y0(u1)), P(u1, v1, y0(u1)), P(u0, v1, y0(u0)), mid);
  if (ends.includes('a')) q(P(u0, v0, y0(u0)), P(u0, v1, y0(u0)), P(u0, v1, y1(u0)), P(u0, v0, y1(u0)), mid); if (ends.includes('b')) q(P(u1, v0, y0(u1)), P(u1, v1, y0(u1)), P(u1, v1, y1(u1)), P(u1, v0, y1(u1)), mid);
}
// арка пролёта: очерк — доли пролёта и высоты над пятой. Круглая — у акведука, стрельчатая — у аркад
function curve(kind, half, rise, n) {
  const P = []; for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n; if (kind === 'arcade') { const R = 1.62, x = Math.sin(t * Math.PI / 2 * 0.98), h = Math.sqrt(Math.max(0, R * R - (Math.abs(x) + R - 1) ** 2)) / Math.sqrt(R * R - (R - 1) ** 2); P.push([x * half, h * rise]); } else P.push([Math.sin(t * Math.PI / 2) * half, Math.cos(t * Math.PI / 2) * rise]); }
  P[0][1] = 0; P[n][1] = 0; return P;
}
// камни в траве
function rubble(m, A, B, g, seed, tone, n) { for (let k = 0; k < n; k++) { const u = (k + 0.2 + 0.6 * fr(seed + k * 7)) / n, v = (fr(seed + k * 3) - 0.5) * 15, x = mix(A[0], B[0], u) + v, z = mix(A[2], B[2], u) + (fr(seed + k * 5) - 0.5) * 15, s = 1.5 + 2.6 * fr(seed + k); m.push().move(x, g(x, z) + s * 0.34, z).rotY(fr(seed + k * 11) * 6.3).rotX((fr(seed + k * 13) - 0.5) * 0.7); m.box(-s * 1.3, -s, -s * 0.8, s * 1.3, s * 0.7, s * 0.8, T(tone * (0.8 + 0.4 * fr(seed + k * 17)))); m.pop(); } }

// опора акведука: сужается, наверху пята; у аркад — столб с базой и капителью
function pier(m, kind, q, top, tone, far) {
  const S = STONE[kind], h = top - q.g + 8; m.push().move(q.X, q.g - 8, q.Z).rotY(Math.atan2(-q.ty, q.tx)); const o = T(tone, { id: m.id() });
  if (kind === 'arcade') { const n = far ? 6 : 8, r = S.w; m.lathe([[r * 1.55, 0], [r * 1.55, 10.4], [r * 1.18, 11.6], [r * 0.86, 12], [r * 0.8, h - 4.6], [r * 1.05, h - 4]], n, { ...o, smooth: true }); m.lathe([[r * 1.05, h - 4], [r * 1.6, h - 1.2], [r * 1.6, h]], n, { ...T(tone * 1.15, { id: m.id() }), cap: 'u' }); }
  else { m.taper(-S.w - 0.9, -S.d - 0.9, S.w + 0.9, S.d + 0.9, 0, -S.w, -S.d, S.w, S.d, h, o); if (!far) m.box(-S.w - 0.8, h - 1.7, -S.d - 0.8, S.w + 0.8, h, S.d + 0.8, T(tone * 1.2)); }
  m.pop();
}
// обломанный столб: верх косой
function stub(m, kind, q, h, tone, seed) { const S = STONE[kind], a = fr(seed) * 6.3; m.push().move(q.X, q.g - 6, q.Z).rotY(Math.atan2(-q.ty, q.tx)); const o = T(tone, { id: m.id() }), w = kind === 'arcade' ? S.w * 0.85 : S.w, d = kind === 'arcade' ? S.w * 0.85 : S.d, Y = (x, z) => 6 + h + (Math.cos(a) * x / w + Math.sin(a) * z / d) * 2.6, L = [[-w, d], [w, d], [w, -d], [-w, -d]];
  L.forEach(([x, z], i) => { const [X, Z] = L[(i + 1) % 4]; m.quad([x, 0, z], [X, 0, Z], [X, Y(X, Z), Z], [x, Y(x, z), z], o); }); m.poly(L.map(([x, z]) => [x, Y(x, z), z]), T(tone * 1.25, { id: m.id() })); m.pop(); }

// пролёт: щёки над аркой, свод, архивольт; from…to — какая часть пролёта цела (пята рухнувшей арки — от своей опоры)
function span(m, kind, A, B, tone, far, part = null) {
  const S = STONE[kind], len = Math.hypot(B.X - A.X, B.Z - A.Z), at = (u, v, y) => [mix(A.X, B.X, u) + mix(A.nx, B.nx, u) * v, y, mix(A.Z, B.Z, u) + mix(A.ny, B.ny, u) * v], D = u => mix(A.D, B.D, u), half = len / 2 - S.w, crown = kind === 'arcade' ? 4.5 : 3.2;
  const clear = Math.min(A.D - A.g, B.D - B.g) - crown, rise = Math.min(kind === 'arcade' ? half * 1.62 : half, clear - 7), solid = rise < 5, foot = u => D(u) - crown - rise, n = far ? 6 : 12, body = m.id(), o = T(tone, { id: body }), d = S.d, tops = [A.D, B.D];
  if (solid) { bar(m, at, 0, 1, -d, d, u => mix(A.g, B.g, u) - 6, D, o); return tops; }
  const Q = curve(kind, half, rise, n).map(([x, h]) => [0.5 + x / len, h]), Y = i => foot(Q[i][0]) + Q[i][1];
  // часть: крайняя целая точка очерка и верх, что сползает к ней изломом
  const i1 = part ? Math.max(2, Math.round(n * (0.24 + 0.12 * fr(A.x + B.y)))) : n, top = i => (part ? mix(D(Q[i][0]), Y(i) + 2.4, cl(i / i1) ** 1.6) + (i && i < i1 ? 2.2 * (fr(A.x + i * 7) - 0.5) : 0) : D(Q[i][0])), idx = i => (part === 'b' ? n - i : i);
  const mid = at(0.5, 0, foot(0.5)), inside = i => at(Q[i][0], 0, Y(i) + 1), arc = [0.5, 0];
  for (const sd of [-1, 1]) {
    const v = sd * d, e = idx(0), edge = part === 'b' ? 1 : 0;
    // щека над опорой — от края опоры до пяты арки
    quad(m, at(edge, v, foot(edge)), at(Q[e][0], v, foot(Q[e][0])), at(Q[e][0], v, part ? D(Q[e][0]) : top(e)), at(edge, v, D(edge)), at(edge, 0, foot(edge) + 1), o); if (!part) quad(m, at(1, v, foot(1)), at(Q[n][0], v, foot(Q[n][0])), at(Q[n][0], v, D(Q[n][0])), at(1, v, D(1)), at(1, 0, foot(1) + 1), o);
    for (let i = 0; i < i1; i++) { const a = idx(i), b = idx(i + 1); quad(m, at(Q[a][0], v, Y(a)), at(Q[b][0], v, Y(b)), at(Q[b][0], v, part ? top(i + 1) : top(b)), at(Q[a][0], v, part ? top(i) : top(a)), inside(a), o); }
    if (!far) { const id = m.id(), k = kind === 'arcade' ? 1.5 : 2.3, lip = i => { const x = (Q[i][0] - 0.5) * len, h = Q[i][1], l = Math.hypot(x / half, h / rise) || 1; return [Q[i][0] + x / half / l * k / len * 0.9, Y(i) + (h / rise / l) * k + 0.05]; }; for (let i = 0; i < i1; i++) { const a = idx(i), b = idx(i + 1), [ua, ya] = lip(a), [ub, yb] = lip(b), w = v + sd * 0.35; quad(m, at(Q[a][0], w, Y(a)), at(Q[b][0], w, Y(b)), at(ub, w, yb), at(ua, w, ya), at(Q[a][0], 0, Y(a)), T(tone * 1.3, { id })); } }
  }
  const s = T(tone * 0.6, { id: m.id() }); for (let i = 0; i < i1; i++) { const a = idx(i), b = idx(i + 1), up = at((Q[a][0] + Q[b][0]) / 2, 0, Math.max(Y(a), Y(b)) + 30); quad(m, at(Q[a][0], -d, Y(a)), at(Q[b][0], -d, Y(b)), at(Q[b][0], d, Y(b)), at(Q[a][0], d, Y(a)), up, s); if (part) quad(m, at(Q[a][0], -d, top(i)), at(Q[b][0], -d, top(i + 1)), at(Q[b][0], d, top(i + 1)), at(Q[a][0], d, top(i)), at(Q[a][0], 0, Y(a) - 9), T(tone * 1.1, { id: body })); }
  if (part) { const e = idx(i1); quad(m, at(Q[e][0], -d, Y(e)), at(Q[e][0], d, Y(e)), at(Q[e][0], d, top(i1)), at(Q[e][0], -d, top(i1)), at(part === 'b' ? 1 : 0, 0, Y(e)), T(tone * 0.8, { id: m.id() })); }
  void mid; void arc; return tops;
}
// верх: у акведука — короб с жёлобом, у ручья в нём вода; у аркад — карниз и пинакли над столбами
function crown(m, kind, A, B, tone, far, u0 = 0, u1 = 1, ends = '') {
  const S = STONE[kind], at = (u, v, y) => [mix(A.X, B.X, u) + mix(A.nx, B.nx, u) * v, y, mix(A.Z, B.Z, u) + mix(A.ny, B.ny, u) * v], D = u => mix(A.D, B.D, u), d = S.d;
  if (kind === 'arcade') { bar(m, at, u0, u1, -d - 1, d + 1, D, u => D(u) + S.T, T(tone * 1.15, { id: m.id() }), ends); return; }
  if (!far) bar(m, at, u0, u1, -d - 1.1, d + 1.1, D, u => D(u) + 1.5, T(tone * 1.25, { id: m.id() }), ends);
  const id = m.id(), o = T(tone * 0.95, { id }), y1 = u => D(u) + S.T, y0 = u => D(u) + (far ? 0 : 1.5), wall = 1.6;
  if (far) { bar(m, at, u0, u1, -d - 0.3, d + 0.3, y0, y1, o, ends); return; }
  bar(m, at, u0, u1, -d - 0.3, -d - 0.3 + wall, y0, y1, o, ends); bar(m, at, u0, u1, d + 0.3 - wall, d + 0.3, y0, y1, o, ends);
  const f = kind === 'stream' ? { tone: 0.75, code: C.WATER, emis: 0, id: m.id() } : T(0.12, { id: m.id() }), h = u => y1(u) - (kind === 'stream' ? 1.3 : 4); quad(m, at(u0, -d + 1, h(u0)), at(u1, -d + 1, h(u1)), at(u1, d - 1, h(u1)), at(u0, d - 1, h(u0)), at((u0 + u1) / 2, 0, h(u0) - 50), f);
}
function pinnacle(m, q, tone) { m.push().move(q.X, q.D + STONE.arcade.T, q.Z).rotY(Math.atan2(-q.ty, q.tx)); const o = T(tone * 1.1, { id: m.id() }); m.box(-1.7, 0, -1.7, 1.7, 6, 1.7, o); m.taper(-2.2, -2.2, 2.2, 2.2, 6, -0.1, -0.1, 0.1, 0.1, 17, T(tone * 1.2, { id: m.id() })); m.pop(); }
const rose = (m, q, tone, sd) => { const S = STONE.arcade, c = [q.X + q.nx * sd * (S.d + 0.12), q.D - 9, q.Z + q.ny * sd * (S.d + 0.12)], P = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2 * -sd; return [c[0] + q.tx * Math.cos(a) * 3, c[1] + Math.sin(a) * 3, c[2] + q.ty * Math.cos(a) * 3]; }); m.poly(P, { ...NIGHT, id: m.id() }); };

// труба реки: идёт низко на козлах, над дорогой поднимается буквой «П», как теплотрасса, а перед домом ныряет в землю и выходит за ним; у сухого русла — обломанный фланец и чёрный зев
function pipeline(m, R, o, feet) {
  const S = STONE.pipe, Q = R.P, tone = 0.42, L = []; let id = m.id();
  // колено: у ближней к ровному месту трети пролёта; is — 1 над дорогой, −1 под землёй, 0 на козлах
  const is = q => (q.road ? 1 : q.deep ? -1 : 0), lev = (q, s) => (s > 0 ? q.g + S.UP : s < 0 ? q.g - 9 : q.D);
  Q.forEach((q, k) => { const a = Q[k - 1] || q, s = is(q), z = k ? is(a) : 0; if (s !== z) { const t = s ? 0.35 : 0.65, w = s ? a : q, X = mix(a.X, q.X, t), Z = mix(a.Z, q.Z, t); L.push([X, lev(w, z), Z, k], [X, lev(w, s), Z, k]); } if (!s) L.push([q.X, q.D, q.Z, k]); });
  const seen = p => Math.abs(p[0]) < o.half[0] && Math.abs(p[2]) < o.half[1]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (!seen(a) && !seen(b)) continue; const far = Math.hypot(a[0], a[2]) > 900; if (i % 12 === 0) id = m.id(); m.tube([a.slice(0, 3), b.slice(0, 3)], S.R, far ? 5 : 8, { ...T(tone, { id }), smooth: true, cap: far ? '' : 'ab' }); if (!far) { m.push().move(...b.slice(0, 3)); m.sphere ? m.sphere(S.R * 1.02, T(tone, { id })) : m.lathe([[0, -S.R], [S.R * 0.72, -S.R * 0.7], [S.R, 0], [S.R * 0.72, S.R * 0.7], [0, S.R]], 8, { ...T(tone, { id }), smooth: true }); m.pop(); } }
  Q.forEach((q, k) => { if (q.road || q.deep || !o.near(q)) return; const far = Math.hypot(q.X, q.Z) > 700 * (o.wide || 1), w = 4.4, top = q.D - S.R + 0.4, e = T(0.3, { id: m.id() }); for (const s of [-1, 1]) m.tube([[q.X + q.nx * w * s * 1.3, q.g - 4, q.Z + q.ny * w * s * 1.3], [q.X + q.nx * w * s * 0.7, top, q.Z + q.ny * w * s * 0.7]], 0.55, 4, e); if (!far) { m.tube([[q.X - q.nx * w, top, q.Z - q.ny * w], [q.X + q.nx * w, top, q.Z + q.ny * w]], 0.6, 4, e); if (k % 2 === 0) for (const s of [-0.7, 0.7]) m.tube([[q.X + q.tx * s - q.tx * 0.45, q.D, q.Z + q.ty * s - q.ty * 0.45], [q.X + q.tx * s + q.tx * 0.45, q.D, q.Z + q.ty * s + q.ty * 0.45]], S.R * 1.35, 8, { ...T(0.55, { id: m.id() }), cap: 'ab' }); } });
  const e = Q[Q.length - 1]; if (o.near(e)) { const c = [e.X + e.tx * 1.2, e.D, e.Z + e.ty * 1.2]; m.tube([[e.X - e.tx * 1.4, e.D, e.Z - e.ty * 1.4], c], S.R * 1.4, 10, { ...T(0.5, { id: m.id() }), cap: 'ab' }); m.tube([[c[0], c[1], c[2]], [c[0] + e.tx * 0.2, c[1], c[2] + e.ty * 0.2]], S.R * 0.95, 10, { ...NIGHT, id: m.id(), cap: 'ab' }); }
  void feet;
}

// o: cx, cy, ZS, box, ground(x, y), free(x, y, поле). Отдаёт упоры { x, y, r }
export function buildStone(m, runs, o) {
  const feet = [], g = (X, Z) => o.ground(X + o.cx, Z / o.ZS + o.cy), env = { ...o, half: [(o.box.x1 - o.box.x0) / 2, (o.box.y1 - o.box.y0) / 2 * o.ZS], near: q => q.x > o.box.x0 && q.x < o.box.x1 && q.y > o.box.y0 && q.y < o.box.y1 };
  for (const R of runs) {
    if (R.box.x1 < o.box.x0 || R.box.x0 > o.box.x1 || R.box.y1 < o.box.y0 || R.box.y0 > o.box.y1) continue;
    if (R.kind === 'flyover') { const v0 = m.q.length; overpass(m, R, env, g, feet); for (let k = v0; k < m.q.length; k += 4) if (!m.q[k] && !m.q[k + 1] && !m.q[k + 2] && !m.q[k + 3]) m.q[k] = CAST; continue; }
    const S = STONE[R.kind], P = R.P.map(q => ({ ...q, X: q.x - o.cx, Z: (q.y - o.cy) * o.ZS, tx: q.ny, ty: -q.nx })), n = P.length - 1;
    if (R.kind === 'pipe') { pipeline(m, { P }, env, feet); continue; }
    for (let k = 0; k <= n; k++) {
      const q = P[k], nx = P[k + 1]; if (!env.near(q) && !(nx && env.near(nx))) continue;
      const far = Math.hypot(q.X, q.Z) > 900 * (o.wide || 1), tone = 0.5 * (0.92 + 0.16 * fr(k * 3.7)), left = k > 0 && R.st[k - 1], right = k < n && R.st[k], seed = k * 17 + Math.round(q.x);
      // высота пяты — по меньшему из пролётов, что опираются
      const footAt = (a, b) => { const len = Math.hypot(b.X - a.X, b.Z - a.Z), half = len / 2 - S.w, cr = R.kind === 'arcade' ? 4.5 : 3.2, rise = Math.min(R.kind === 'arcade' ? half * 1.62 : half, Math.min(a.D - a.g, b.D - b.g) - cr - 7); return rise < 5 ? null : q.D - cr - rise; };
      if (left || right) { const f = [left && footAt(P[k - 1], q), right && footAt(q, nx)].filter(v => v !== false), low = f.includes(null) ? null : Math.min(...f); if (q.ok || R.kind === 'stream') { if (low !== null) { pier(m, R.kind, q, low, tone, far); feet.push({ x: q.x, y: q.y, r: R.kind === 'arcade' ? 4.6 : 7.2 }); } }
        if (R.kind === 'arcade' && !far) { pinnacle(m, q, tone); if (left && right) for (const s of [-1, 1]) rose(m, q, tone, s); } }
      else if (q.ok && fr(seed) < 0.62) { const h = 8 + fr(seed + 1) * (R.kind === 'arcade' ? 34 : 26); stub(m, R.kind, q, h, tone, seed); feet.push({ x: q.x, y: q.y, r: R.kind === 'arcade' ? 3.6 : 6.6 }); }
      if (k === n) continue;
      // низкий конец ручья — сплошная стенка без арки: держит по всей длине
      if (right && footAt(q, nx) === null) for (const u of [0.15, 0.5, 0.85]) feet.push({ x: mix(q.x, nx.x, u), y: mix(q.y, nx.y, u), r: 7 });
      if (right) { span(m, R.kind, q, nx, tone, far); crown(m, R.kind, q, nx, tone, far, 0, 1, (left ? '' : 'a') + (R.st[k + 1] ? '' : 'b')); }
      else { if (left && q.ok) { span(m, R.kind, q, nx, tone, far, 'a'); crown(m, R.kind, q, nx, tone, far, 0, 0.1 + 0.06 * fr(seed + 5), 'b'); } if (R.st[k + 1] && nx.ok) { span(m, R.kind, q, nx, tone, far, 'b'); crown(m, R.kind, q, nx, tone, far, 0.84 + 0.06 * fr(seed + 9), 1, 'a'); }
        if (!far && (q.ok || nx.ok)) rubble(m, [q.X, 0, q.Z], [nx.X, 0, nx.Z], g, seed, tone, 4 + Math.floor(fr(seed + 2) * 4)); }
    }
  }
  return feet;
}
// опоре тесно и после сдвига — отходит до полупролёта, а если и там дом, пролёт остаётся двойным: внутри чужого дома столба не бывает
export const clearPlan = (pl, ok) => ({ ...pl, piers: pl.piers.map(v => (ok(v) ? v : [38, -38, 48, -48, 57, -57].map(d => v + d).find(ok))).filter(v => v !== undefined) });
// эстакада последнего кольца: настил на бетонных опорах, с обоих концов оборван — построена из ниоткуда в никуда (flyover.js — та же, что над городком)
function overpass(m, R, o, g, feet) {
  const S = STONE.flyover; let s = 0; const P = R.pts.map((q, i) => { const X = q.x - o.cx, Z = (q.y - o.cy) * o.ZS; if (i) s += Math.hypot(q.x - R.pts[i - 1].x, (q.y - R.pts[i - 1].y) * o.ZS); return { X, Z, s }; }), hs = P.map(q => g(q.X, q.Z)).sort((a, b) => a - b), und = Math.max(hs[Math.floor(hs.length * 0.6)] + S.H, hs[hs.length - 1] + S.H * 0.62), ok = v => { let i = 1; while (i < P.length - 1 && P[i].s < v) i++; return o.free(P[i].X + o.cx, P[i].Z / o.ZS + o.cy, S.ROAD); }, plan = R.plan ||= clearPlan(flyoverPlan(s, S.PITCH, ok), ok), opt = { und, top: und + S.T, hw: S.hw, k: S.k, plan, ground: g };
  flyDeck(m, P, opt); for (const f of flyPiers(m, P, opt)) feet.push({ x: f.X + o.cx, y: f.Z / o.ZS + o.cy, r: f.r });
  const a = P[0], b = P[1], l = Math.hypot(b.X - a.X, b.Z - a.Z) || 1, tx = (b.X - a.X) / l, tz = (b.Z - a.Z) / l, E = (v, y) => [a.X - tz * v, y, a.Z + tx * v]; quad(m, E(-S.hw, und), E(S.hw, und), E(S.hw, und + S.T), E(-S.hw, und + S.T), [a.X + tx * 20, und, a.Z + tz * 20], T(0.34, { id: m.id() }));
  const id = m.id(); for (let j = 0; j < 6; j++) { const v = (j / 5 * 2 - 1) * S.hw * 0.85, p = E(v, und + 2 + fr(j * 3) * (S.T - 4)), L = 8 + fr(j * 5) * 14, sag = 3 + fr(j * 7) * 12; m.tube([p, [p[0] - tx * L * 0.5, p[1] - sag * 0.2, p[2] - tz * L * 0.5], [p[0] - tx * L, p[1] - sag, p[2] - tz * L]], 0.45, 3, T(0.3, { id })); }
}
