// ═══════════════════════════════════════
// ЮЖНАЯ ДОРОГА · Колея и наметённый песок — общее для дерева (road_s8.js) и забора с эму (road_s7.js).
//   Земля здесь рубчатая: гребни через восемь — двенадцать единиц, до семи высотой. Полоса поэтому режется по земле: на ровном — длинным куском, на гребне — коротким;
//   земля нигде не поднимается к ней ближе полуединицы. Края сходят в землю её же тоном, с её же наклоном и под её номером (id 0): ступени и контура снаружи нет.
// Чистый модуль: g(x, z) — та же высота, что видит глаз (main.js groundY).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix } from './roadkit.js';
const TAU = Math.PI * 2;
// свет грани — как у земли под ней: наклон берётся у самой земли, по три единицы в стороны
const lay = (g, x, z) => { const a = (g(x + 2, z) - g(x - 2, z)) / 4, b = (g(x, z + 2) - g(x, z - 2)) / 4, l = Math.hypot(a, 1, b); return [-a / l, 1 / l, -b / l]; };
const sand = (g, tone, id = 0) => ({ tone, code: C.GROUND, emis: 0, id });
// сетка точек rows[j][i] = [x, y, z, наклон]; paint(i) — краска полосы между i и i + 1; клетка делится по той диагонали, что выше: на гребне наискось полоса не проваливается уголком
function sheet(m, rows, paint) { for (let i = 0; i + 1 < rows[0].length; i++) { const A = m.st8(paint(i)), ix = rows.map(r => [r[i], r[i + 1]].map(q => m.vert(m.V(q[0], q[1], q[2]), m.D(...q[3]), A))); for (let j = 0; j + 1 < ix.length; j++) { const [a, b] = ix[j], [c, d] = ix[j + 1]; m.i.push(...(rows[j][i][1] + rows[j + 1][i + 1][1] > rows[j][i + 1][1] + rows[j + 1][i][1] ? [a, c, d, a, d, b] : [a, c, b, b, c, d])); } } }

// ход: ломаная → точки через st, углы сглажены на ±r (колесо в угол не ходит); концы — на месте
export function track(L, st = 0.75, r = 9) {
  const D = [L[0]]; for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / st)); for (let i = 1; i <= n; i++) D.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); }
  const w = Math.round(r / st); return D.map((_, k) => { const q = Math.min(w, k, D.length - 1 - k); let x = 0, z = 0; for (let i = k - q; i <= k + q; i++) { x += D[i][0]; z += D[i][1]; } return [x / (2 * q + 1), z / (2 * q + 1)]; });
}
// две полосы вдоль хода P: off — от середины до колеса, w — полуширина, up — над землёй, soft — ширина сходящего края, thin(k) — доля ширины в точке k (сходит на нет к концам)
export function ruts(m, g, P, { off, w, tone, up = 0.95, soft = 1.7, thin = () => 1, most = 6.5, tol = 0.4 }) {
  const N = P.length, dir = P.map((_, k) => { const a = P[Math.max(0, k - 3)], b = P[Math.min(N - 1, k + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), t0 = g.tone ?? 0.5;
  for (const s of [-1, 1]) { const id = m.id(), row = k => { const h = w * thin(k), e = soft * cl(thin(k) * 1.6), O = [-h - e, -h, h, h + e], at = o => [P[k][0] + dir[k][0] * (s * off + o), P[k][1] + dir[k][1] * (s * off + o)], L = O.map((o, i) => { const [x, z] = at(o); return [x, g(x, z) + (i === 0 || i === 3 ? -0.12 : up), z]; });
      { const k3 = [0.25, 0.5, 0.75].reduce((q, u) => Math.max(q, g(...at(mix(-h, h, u))) + up - mix(L[1][1], L[2][1], u)), 0); L[1][1] += k3; L[2][1] += k3; } return L; };                 // колесо ровно: поперёк полоса прямая, гребень между краями поднимает её целиком
    const R = P.map((_, k) => row(k)), keep = [0]; let k = 0, far = 0;
    // гребень колесо примяло: высота вдоль хода — по верхней из соседних точек и сглажена, ниже земли от этого не станет
    for (const c of [1, 2]) { const near = (a, k, f) => f(a[Math.max(0, k - 1)], a[k], a[Math.min(N - 1, k + 1)]), Y = R.map(q => q[c][1]), top = Y.map((_, k) => near(Y, k, Math.max)); R.forEach((q, k) => { q[c][1] = near(top, k, (u, v, w) => (u + v + w) / 3); }); }
    while (k < N - 1) { let j = k + 1; far = 0; while (j < N - 1) { const n = j + 1; far = Math.hypot(P[n][0] - P[k][0], P[n][1] - P[k][1]); if (far > most) break; let bad = n > k + 1 && Math.abs(R[k][1][1] + R[n][2][1] - R[k][2][1] - R[n][1][1]) > 1; for (let q = k + 1; q < n && !bad; q++) { const u = (q - k) / (n - k); for (let i = 0; i < 4; i++) if (Math.abs(R[q][i][1] - mix(R[k][i][1], R[n][i][1], u)) > tol) { bad = true; break; } } if (bad) break; j = n; } keep.push(j); k = j; }
    // земля прошла сквозь клетку полосы (гребень между краями) — клетка поднимается целиком
    const F = keep.map(q => R[q]), T3 = [[0.2, 0.2], [0.6, 0.2], [0.2, 0.6], [0.4, 0.4], [0, 0.5], [0.5, 0], [0.5, 0.5]]; for (let pass = 0; pass < 2; pass++) for (let j = 0; j + 1 < F.length; j++) for (const [A, B, D] of [[F[j][1], F[j + 1][1], F[j][2]], [F[j + 1][2], F[j][2], F[j + 1][1]]]) { let lack = 0; for (const [u, v] of T3) { const w0 = 1 - u - v, at = c => A[c] * w0 + B[c] * u + D[c] * v; lack = Math.max(lack, g(at(0), at(2)) + up * 0.6 - at(1)); } if (lack > 0) for (const q of [F[j][1], F[j][2], F[j + 1][1], F[j + 1][2]]) q[1] += lack; }
    // обход граней: слева направо по ходу и вперёд — нормаль вверх
    sheet(m, F.map(q => q.map(p => [...p, lay(g, p[0], p[2])])), i => (i !== 1 ? sand(g, mix(t0, tone, 0.36)) : sand(g, tone, id))); }
}
// намело: пологий язык песка у вещи; r — полуоси, h — высота, a — куда тянется
export function drift(m, g, x, z, rx, rz, h, a = 0) {
  const n = 22, Q = [0, 0.2, 0.4, 0.58, 0.74, 0.88, 1], c = Math.cos(a), s = Math.sin(a), y0 = g(x, z), O = sand(g, g.tone ?? 0.5);
  const at = (k, q) => { const t = k / n * TAU, e = 1 + 0.13 * Math.sin(t * 3 + x) + 0.07 * Math.sin(t * 5 + z), u = Math.cos(t) * rx * q * e, v = Math.sin(t) * rz * q * e; return [x + c * u + s * v, z - s * u + c * v]; }, hill = (X, Z, q) => { const b = (1 - q * q) ** 1.6; return mix(g(X, Z), Math.max(y0, g(X, Z)), 0.6 * b) + h * b - 0.2 * q; };
  const P = Array.from({ length: n + 1 }, (_, k) => Q.map(q => { const [X, Z] = at(k, q); return [X, hill(X, Z, q), Z]; }));
  // наклон — по самой куче, к краю — по земле под ней
  const N = P.map((ray, k) => ray.map((p, i) => { const l = lay(g, p[0], p[2]); if (i === Q.length - 1) return l; if (!i) return [0, 1, 0]; const A = P[(k + 1) % n][i], B = P[(k + n - 1) % n][i], F = ray[i + 1], G = ray[i - 1], d = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], e = [F[0] - G[0], F[1] - G[1], F[2] - G[2]], v = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], sg = v[1] < 0 ? -1 : 1, L = Math.hypot(...v) || 1, q = Q[i] ** 3; return [0, 1, 2].map(j => mix(v[j] * sg / L, l[j], q)); }));
  sheet(m, P.map((ray, k) => ray.map((p, i) => [...p, N[k][i]])), () => O);
}
