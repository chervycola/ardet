// ═══════════════════════════════════════
// ГНУТЫЙ ЛИСТ — то, чего не было у сборщика форм (mesh.js): поверхность по точкам P(u, v), с нормалями по самой себе. Штампованный кузов автомата и провисший брезент — одна работа:
// лист держит форму изгибом, а не ребром. Обход: u — вправо, v — вверх, если смотреть снаружи.
//   U, V — разбиение (числа подряд); inks(i, j) — своя краска клетки: null — клетки нет (проём), иначе поверх o.ink; back — краска изнанки (нет — лист односторонний);
//   pat(u, v) → [вдоль, поперёк] — свой штрих: линии идут «вдоль», шаг их — «поперёк», в единицах мира (render.js OWN); без него штрих лежит мировыми горизонталями.
// Чистый модуль.
// ═══════════════════════════════════════
const HATCH = 0.25;
export function sheet(m, P, U, V, o = {}) {
  const ink = { tone: 0.5, code: 0, emis: 0, ...o.ink }, id = ink.id ?? m.id(), nu = U.length, nv = V.length, pts = [], eu = (U[nu - 1] - U[0]) * 1e-3, ev = (V[nv - 1] - V[0]) * 1e-3;
  const nrm = (u, v) => { const a = P(u + eu, v), b = P(u - eu, v), c = P(u, v + ev), d = P(u, v - ev), x1 = a[0] - b[0], y1 = a[1] - b[1], z1 = a[2] - b[2], x2 = c[0] - d[0], y2 = c[1] - d[1], z2 = c[2] - d[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = Math.hypot(...n); return l > 1e-12 ? n.map(q => q / l) : [0, 0, 1]; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = P(U[i], V[j]), n = nrm(U[i], V[j]), q = o.pat ? o.pat(U[i], V[j]) : null; pts.push([m.V(...p), m.D(...n), q]); }
  const at = (i, j) => pts[i * nv + j], put = (i, j, A, s) => { const [w, n, q] = at(i, j); return m.vert(w, s < 0 ? n.map(v => -v) : n, A, q ? q[0] : 0, q ? q[1] : 0, q ? HATCH : 0); };
  for (let i = 0; i + 1 < nu; i++) for (let j = 0; j + 1 < nv; j++) {
    const q = o.inks ? o.inks(i, j) : undefined; if (q === null) continue;
    const A = m.st8({ ...ink, id, ...q }), b = [put(i, j, A, 1), put(i + 1, j, A, 1), put(i + 1, j + 1, A, 1), put(i, j + 1, A, 1)]; m.i.push(b[0], b[1], b[2], b[0], b[2], b[3]);
    if (!o.back) continue;
    const B = m.st8({ ...ink, id, ...o.back }), c = [put(i + 1, j, B, -1), put(i, j, B, -1), put(i, j + 1, B, -1), put(i + 1, j + 1, B, -1)]; m.i.push(c[0], c[1], c[2], c[0], c[2], c[3]);
  }
  return m;
}
// числа подряд: от a до b, n отрезков; cuts — куда ещё обязательно лечь шву
export const steps = (a, b, n, cuts = []) => [...new Set([...Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ...cuts.filter(c => c > Math.min(a, b) && c < Math.max(a, b))])].sort((p, q) => (b > a ? p - q : q - p));
// скруглённый прямоугольник: точки против часовой, k отрезков на угол
export function oblong(x0, y0, x1, y1, r, k = 4) {
  const out = []; for (const [cx, cy, a] of [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]]) for (let i = 0; i <= k; i++) { const t = a + Math.PI / 2 * i / k; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  return out;
}
// кайма по контуру: L — ряды [точки контура, вынос], от наружного к внутреннему; at(x, y, n) — поверхность, по которой она идёт
export function band(m, at, L, inks) {
  for (let j = 0; j + 1 < L.length; j++) { const [A, a] = L[j], [B, b] = L[j + 1], n = A.length, o = { ...inks[j], id: inks[j].id ?? m.id() }; for (let i = 0; i < n; i++) { const k = (i + 1) % n; m.quad(at(A[i][0], A[i][1], a), at(A[k][0], A[k][1], a), at(B[k][0], B[k][1], b), at(B[i][0], B[i][1], b), o); } }
  return m;
}
