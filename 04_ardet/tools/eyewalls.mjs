// Глаз против стен: у каждой вещи дороги — где странник, упёршись в неё, подходит глазом к большой грани ближе, чем можно.
//   node tools/eyewalls.mjs [id…]      переменные: D=0.9 — ближе скольки единиц считать; BIG=5 — от какой ширины грань «большая»
// В ответе — места в мерах вещи: [x, z], самое близкое расстояние (0.0 — глаз внутри формы), сколько точек, строка вещи, ширина грани и её высоты.
// Упоры берутся из строки вещи, пол (floor) учтён; ходит заливкой — снаружи внутрь, куда пускают упоры. Живое не считается: оно ходит само.
// Проверка — «вещи дорог · упоры: глаз не входит в стену» (test/proto3d.mjs). Нашлось 29.12: домик, шар, скала и бункер пускали глаз внутрь.
const EYE = 21, STEP = 1.5, CELL = 6;

// расстояние от точки до треугольника
function toTri(p, [a, b, c]) {
  const S = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], D = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], at = (o, u, k, v = null, w = 0) => [0, 1, 2].map(i => o[i] + u[i] * k + (v ? v[i] * w : 0));
  const ab = S(b, a), ac = S(c, a), ap = S(p, a), d1 = D(ab, ap), d2 = D(ac, ap), far = q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (d1 <= 0 && d2 <= 0) return far(a);
  const bp = S(p, b), d3 = D(ab, bp), d4 = D(ac, bp); if (d3 >= 0 && d4 <= d3) return far(b);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return far(at(a, ab, d1 / (d1 - d3)));
  const cp = S(p, c), d5 = D(ab, cp), d6 = D(ac, cp); if (d6 >= 0 && d5 <= d6) return far(c);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return far(at(a, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return far(at(b, S(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6))));
  const n = 1 / (va + vb + vc); return far(at(a, ab, vb * n, ac, vc * n));
}

// W — world.js, P — pathways.js, Mesh — mesh.js; id — вещь (со всеми своими строками). Отдаёт пятна: { x, z, d, n, row, wide, y0, y1 }
export function eyeWalls(W, P, Mesh, id, { near = 0.9, big = 5 } = {}) {
  const rows = P.PATH_THINGS.map((l, i) => [l, P.PATH_BUILDS[i]]).filter(([l]) => l.id === id || l.of === id), spot = ([l, b]) => [l.x + l.w / 2 + b[3][0], l.y + l.h + b[3][1]];
  const [X0, Y0] = spot(rows.find(([l]) => l.id === id)), tris = [], stops = [], floors = [];
  for (const row of rows) {
    const [name, build, k, , rects, clear, o = {}] = row[1], [x, y] = spot(row), h = W.heightAt(x, y), ox = x - X0, oz = y - Y0, g = (a, b) => (W.heightAt(x + a * k, y + b * k) - h) / k, m = new Mesh();
    g.tone = 0.3; build(m, g, { live: !!o.live, face: 0, rise: 0 });
    if (o.floor) { const b = o.floorBox || clear; floors.push((X, Z) => { const a = (X - ox) / k, c = (Z - oz) / k; if (a < b[0] || a > b[1] || c < b[2] || c > b[3]) return null; const v = o.floor(a, c, g); return v === undefined || v === null ? null : h + v * k; }); }
    for (let t = 0; t < m.i.length; t += 3) {
      const T = [0, 1, 2].map(j => { const q = m.i[t + j] * 3; return [m.p[q] * k + ox, m.p[q + 1] * k + h, m.p[q + 2] * k + oz]; }), L = [0, 1, 2].map(j => Math.hypot(...[0, 1, 2].map(c => T[j][c] - T[(j + 1) % 3][c]))), s = (L[0] + L[1] + L[2]) / 2;
      const wide = 2 * Math.sqrt(Math.max(0, s * (s - L[0]) * (s - L[1]) * (s - L[2]))) / Math.max(...L); if (wide >= big) tris.push({ T, row: name, wide, y0: Math.min(...T.map(q => q[1])) - h, y1: Math.max(...T.map(q => q[1])) - h });
    }
    for (const r of rects) stops.push(r.length >= 4 ? { x0: ox + r[0] * k, x1: ox + r[1] * k, z0: oz + r[2] * k, z1: oz + r[3] * k } : { r: r[2] * k, x: ox + r[0] * k, z: oz + r[1] * k });
  }
  if (!tris.length) return [];
  const held = (x, z) => stops.some(s => (s.r ? Math.hypot(x - s.x, z - s.z) < s.r : x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1));
  let R = 0; for (const { T } of tris) for (const q of T) R = Math.max(R, Math.min(300, Math.hypot(q[0], q[2]))); R += 20;
  const N = Math.ceil(R / STEP), K = 2 * N + 1, ok = new Uint8Array(K * K), todo = [0]; ok[0] = 1;
  while (todo.length) { const c = todo.pop(), i = Math.floor(c / K), j = c % K; for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (u < 0 || v < 0 || u >= K || v >= K || ok[u * K + v] || held((u - N) * STEP, (v - N) * STEP)) continue; ok[u * K + v] = 1; todo.push(u * K + v); } }
  const cells = new Map(); tris.forEach((t, n) => { const lo = c => Math.floor((Math.min(...t.T.map(p => p[c])) - near) / CELL), hi = c => Math.floor((Math.max(...t.T.map(p => p[c])) + near) / CELL); for (let a = lo(0); a <= hi(0); a++) for (let b = lo(2); b <= hi(2); b++) { const q = a + ',' + b; if (!cells.has(q)) cells.set(q, []); cells.get(q).push(n); } });
  const out = [];
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
    if (!ok[i * K + j]) continue; const x = (i - N) * STEP, z = (j - N) * STEP, L = cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!L) continue;
    let y = null; for (const f of floors) { const v = f(x, z); if (v !== null) y = y === null ? v : Math.max(y, v); } y = (y === null ? W.heightAt(X0 + x, Y0 + z) : y) + EYE;
    let d = 1e9, t = null; for (const n of L) { const q = toTri([x, y, z], tris[n].T); if (q < d) { d = q; t = tris[n]; } } if (d >= near) continue;
    const s = out.find(q => Math.hypot(q.x - x, q.z - z) < 14); if (!s) out.push({ x, z, d, n: 1, row: t.row, wide: t.wide, y0: t.y0, y1: t.y1 }); else { s.n++; if (d < s.d) Object.assign(s, { x, z, d, row: t.row, wide: t.wide, y0: t.y0, y1: t.y1 }); }
  }
  return out.sort((a, b) => b.n - a.n);
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const m = {}; globalThis.localStorage ||= { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
  await import('../hunt/sheet/env.mjs'); const W = await import('../proto3d/world.js'), P = await import('../proto3d/pathways.js'), { Mesh } = await import('../proto3d/mesh.js'), want = process.argv.slice(2);
  for (const l of P.PATH_THINGS) if (!l.of && (!want.length || want.includes(l.id))) { const S = eyeWalls(W, P, Mesh, l.id, { near: +(process.env.D || 0.9), big: +(process.env.BIG || 5) }); console.log(l.id.padEnd(15), S.length ? S.slice(0, 9).map(s => `[${s.x.toFixed(0)}, ${s.z.toFixed(0)}] ${s.d.toFixed(1)} ×${s.n} ${s.row.replace(id0(l.id), '') || 'сама'} ${s.wide.toFixed(0)}ш ${s.y0.toFixed(0)}…${s.y1.toFixed(0)}`).join(' · ') : 'чисто'); }
  process.exit(0);
}
function id0(id) { return new RegExp('^' + id + '_?'); }
