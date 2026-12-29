// ═══════════════════════════════════════
// НИША · СКАЛА (road_e9.js). Обрыв промытого дождём конгломерата, в нём ниша в рост великана: внизу широкая, над плечами уступ, выше — свод вокруг головы. В стенах — тёмные кельи,
// ходы и лестница, открытая обвалом; у подножия — крошка и глыбы, на одной остались складки.
// Оси скалы: +z — лицо (к проектору), +x — вправо для смотрящего, 0 — пол ниши. Чистый модуль.
// ═══════════════════════════════════════
import { C } from './mesh.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
const line = (L, v) => { if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v <= L[i][0]) return mix(L[i - 1][1], L[i][1], (v - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L[L.length - 1][1]; };

// ── ниша ── TOP — темя свода, D — глубина; полуширина по высоте: стены чуть сходятся, над плечами уступ, выше — круг головы
export const NICHE = { TOP: 119, D: 27, W0: 24.5, SH: 84, R: 14.6, CY: 104.4 };
export function halfAt(y) {
  const { TOP, W0, SH, R, CY } = NICHE; if (y >= TOP) return 0; const wall = W0 - 1.6 * cl(y / SH);
  if (y < SH) return wall; const lobe = y < SH + 9.5 ? 12.4 + (wall - 12.4) * Math.sqrt(Math.max(0, 1 - ((y - SH) / 9.5) ** 2)) : 0;
  const q = R * R - (y - CY) ** 2; return Math.max(lobe, q > 0 ? Math.sqrt(q) : 0, y < CY ? 12.4 : 0);
}
// лицо скалы без морщин: подножие выдаётся, выше — чуть назад
export const faceZ = y => 9 * (1 - sm(-4, 26, y)) - 9 * cl(y / 150);
// стена ниши: глубина в точке (x, y) — туда и ложится свет
export function wallZ(x, y) { const w = halfAt(y); if (w <= 0.01) return faceZ(y); const u = Math.min(1, Math.abs(x) / w), h = y > 92 ? Math.pow(Math.max(0, 1 - ((y - 92) / (NICHE.TOP - 92)) ** 2.6), 0.5) : 1; return faceZ(y) * (y < 26 ? 1 - Math.pow(1 - u, 0.5) * 0.9 : 1) - NICHE.D * h * Math.pow(1 - u ** 2.8, 1 / 2.8); }

// ── очерк гребня ── справа длинный склон ступенями, над нишей — верх, слева короткий отрог: дорога огибает его
const RIDGE = [[-152, -5], [-149, 14], [-141, 21], [-137, 44], [-126, 52], [-121, 72], [-104, 80], [-98, 101], [-84, 106], [-78, 124], [-61, 128], [-55, 139], [-34, 143], [-28, 152], [-8, 155], [4, 151], [16, 154], [26, 147], [31, 136], [38, 132], [41, 112], [46, 104], [47.5, 78], [52, 66], [53, 40], [57, 30], [58, 12], [60, -5]].map(([x, y]) => [x > 24.5 ? -24.5 - (x - 24.5) * 0.74 : -x, y]).reverse(), PEAK = 11, MID = 44;
const BACK = -84;
// контур ниши снизу слева вверх и вниз направо; гребень — точка в точку с ним
function outline(n) {
  const L = [], pts = []; for (let i = 0; i <= 200; i++) { const y = -5 + (NICHE.TOP + 5) * i / 200; pts.push([-halfAt(Math.max(0, y)), y]); } pts[200] = [0, NICHE.TOP];
  for (let i = 199; i >= 0; i--) pts.push([-pts[i][0], pts[i][1]]);
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let j = 0;
  for (let k = 0; k <= n; k++) { const s = S[S.length - 1] * k / n; while (j < S.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1); L.push([mix(pts[j][0], pts[j + 1][0], t), mix(pts[j][1], pts[j + 1][1], t)]); } return L;
}
function ridge(n) {                                                                     // доля пути по нише → доля по гребню: левый бок длиннее правого
  const S = [0]; for (let i = 1; i < RIDGE.length; i++) S.push(S[i - 1] + Math.hypot(RIDGE[i][0] - RIDGE[i - 1][0], RIDGE[i][1] - RIDGE[i - 1][1])); const top = S[PEAK], all = S[S.length - 1], L = [];
  for (let k = 0; k <= n; k++) { const u = k / n, s = u < 0.5 ? top * u * 2 : top + (all - top) * (u - 0.5) * 2; let j = 0; while (j < S.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j]); L.push([mix(RIDGE[j][0], RIDGE[j + 1][0], t), mix(RIDGE[j][1], RIDGE[j + 1][1], t)]); } return L;
}
// морщины: дождевые желоба сверху вниз, пласты поперёк, мелкая неровность
const gully = x => { const u = x / 15 + 0.9 * noise(x / 37, 3, 5); return Math.abs((u - Math.floor(u)) * 2 - 1); };
const rough = (x, y) => 5.4 * (gully(x + 5 * noise(y / 34, x / 60, 2)) - 0.5) * sm(4, 34, y) + 4.4 * (noise(x / 19, y / 26, 1) - 0.5) * 2 + 1.2 * (noise(x / 6, y / 7, 4) - 0.5) * 2 + (Math.abs(((y + 5 * noise(x / 50, 0, 8)) / 31) % 1 - 0.5) < 0.1 ? -2.2 : 0.6);
const N = 72, F = 13, B = 8;
let GRID = null;
function grid() {
  if (GRID) return GRID; const I = outline(N), O = ridge(N), G = [];
  for (let k = 0; k <= N; k++) {
    const [ix, iy] = I[k], [ox, oy] = O[k], L = [];
    for (let j = 0; j <= F; j++) { const s = j / F, q = Math.pow(s, 1.12), x = mix(ix, ox, q), y = mix(iy, oy, q), edge = j === 0 ? 0 : Math.min(1, s * 5), wide = Math.min(1, Math.hypot(ox - ix, oy - iy) / 40); L.push([x + (j && j < F ? 1.6 * (hash(k, j) - 0.5) : 0), y + (j && j < F && k && k < N ? 2.2 * (hash(k, j, 2) - 0.5) : 0), faceZ(y) + edge * wide * rough(x, y) - 5 * sm(0.78, 1, s) ]); }
    for (let j = 1; j <= B; j++) {                                                    // верх, бока и спина: желоба и здесь — бок скалы видят с дороги, когда огибают отрог
      const q = j / B, h = Math.cos(q * Math.PI / 2), x = mix(ox, MID + (ox - MID) * 0.8, q), z0 = L[F][2], y = Math.max(-6, -6 + (oy + 6) * Math.pow(h, 0.8) - (j < B ? 7 * noise(x / 17, j * 1.3, 9) * q : 0)), z = mix(z0, BACK + 14 * noise(x / 40, 1, 11), Math.pow(q, 0.85)), e = Math.sin(q * Math.PI) + (j < B ? 0.12 : 0), out = Math.sign(ox) * cl((Math.abs(ox - 20) - 48) / 24);
      L.push([x + out * e * (15 * (gully(z * 1.25 + 0.16 * y + 40) - 0.62) + 5 * (hash(k, j, 15) - 0.5) + (y > 22 && y < 34 ? 4 : 0)), y, z + (1 - Math.abs(out) * 0.8) * e * (13 * (gully(x * 0.8 + 9 * noise(j / 3, 2, 14)) - 0.5) + 7 * (noise(x / 12, j, 12) - 0.5)) + Math.abs(out) * e * 6 * (hash(k, j, 16) - 0.5)]); }
    G.push(L);
  }
  return GRID = G;
}
// точка лица скалы над (x, y) чертежа: z по самой грани — проёмы ложатся на камень, а не висят перед ним
export function onRock(x, y) {
  const G = grid(); let best = null;
  for (let k = 0; k < N; k++) for (let j = 0; j < F; j++) for (const [a, b, c] of [[G[k][j], G[k][j + 1], G[k + 1][j + 1]], [G[k][j], G[k + 1][j + 1], G[k + 1][j]]]) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-6) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const z = u * a[2] + v * b[2] + w * c[2]; if (best === null || z > best) best = z; }
  return best;
}
export function buildRock(m) {
  const G = grid(), ids = Array.from({ length: 9 }, () => m.id());
  for (let k = 0; k < N; k++) for (let j = 0; j < F + B; j++) {
    const a = G[k][j], b = G[k][j + 1], c = G[k + 1][j + 1], d = G[k + 1][j], x = (a[0] + c[0]) / 2, y = (a[1] + c[1]) / 2, back = j >= F, band = Math.floor((y + 5 * noise(x / 50, 0, 8)) / 31);
    const tone = 0.56 + 0.12 * (hash(band, 3) - 0.5) + 0.12 * (noise(x / 9, y / 12, 6) - 0.5) - 0.09 * (1 - sm(0, 22, y)), id = ids[back ? 8 : Math.floor(((x + 5 * noise(y / 34, x / 60, 2)) / 15 + 0.9 * noise(x / 37, 3, 5) + 40)) % 4 + (y > 74 ? 4 : 0)], o = T(tone, { id: back ? ids[4 + Math.floor(gully(y / 3 + x * 0.6 + 20) * 4.99)] : id });
    if ((k + j) & 1) { m.tri(a, d, c, o); m.tri(a, c, b, o); } else { m.tri(a, d, b, o); m.tri(d, c, b, o); }
  }
}
// ── нутро ниши ── сплошная ночь в любой час: пустоту не освещает и солнце. Растр здесь ложился бы строками и мешал свету
export function buildNiche(m) {
  const id = m.id(), Y = [-5, 0, 5, 10, 15, 20, 26, 34, 44, 54, 64, 74, 84, 89, 93.5, 98, 103, 108, 112, 115.5, 118, NICHE.TOP], K = 18, P = (i, k) => { const y = Y[i], a = -Math.PI / 2 + Math.PI * k / K, w = halfAt(Math.max(0, y)), x = w * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.8); return [x, y, y < 0 ? wallZ(x, 0) : wallZ(x, y)]; };
  m.loft(Y.map((_, i) => Array.from({ length: K + 1 }, (_, k) => P(i, k))), { open: true, ...NIGHT, id });
  // гнёзда от балок по сторонам битого места и на нём: рядами, как стояли леса
  const hole = (x, y, r) => { const z = wallZ(x, y) + 0.5, q = 0.6, s = (wallZ(x + q, y) - wallZ(x - q, y)) / (2 * q); m.quad([x - r, y - r, z - r * s], [x + r, y - r, z + r * s], [x + r, y + r, z + r * s], [x - r, y + r, z - r * s], NIGHT); };
  for (const y of [18, 33, 49, 66, 80]) for (const s of [-1, 1]) { hole(s * (17.6 - (y > 60 ? 0.8 : 0)), y + 2 * (hash(y, s) - 0.5), 0.75); if (hash(y, s, 4) > 0.35) hole(s * (5 + 4 * hash(y, s, 5)), y + 5, 0.6); }
  // ход внутрь слева у пола, окна галереи по обе стороны головы: оттуда смотрели на неё в упор
  const door = (x, y0, w, h) => { const n = 5, L = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); L.push([x + Math.cos(a) * w, y0 + h - w * 0.8 + Math.sin(a) * w * 0.8]); } const q = [[x - w, y0], [x + w, y0], ...L.reverse()].map(([u, v]) => [u, v, wallZ(u, v) + 0.7]); m.poly(q, NIGHT); };
  door(-19.4, 0.5, 3.2, 17); door(19.6, 0.5, 2.8, 15); for (const s of [-1, 1]) { door(s * 11.6, 93.5, 1.7, 7.5); door(s * 19, 68, 1.9, 7); }
  buildWheel(m, id);
}
// круг в своде: обод и спицы тонкой чертой, стёртые, — осталось меньше половины. В соседней нише там ехал на колеснице бог солнца. Номер — самой ниши: без контура
export function buildWheel(m, id) {
  const Y0 = 108, o = { tone: 1, code: C.BONE, emis: 0, id }, P = (r, a) => { const x = Math.cos(a) * r, y = Y0 + Math.sin(a) * r * 0.88; return [x, y, wallZ(x, y) + 0.4]; };
  const arc = (r, w, a0, a1) => { const n = Math.ceil((a1 - a0) / 0.16); for (let k = 0; k < n; k++) { const a = mix(a0, a1, k / n), b = mix(a0, a1, (k + 1) / n), t = w * (0.55 + 0.45 * hash(k, r, 31)); m.quad(P(r - t, a), P(r + t, a), P(r + t, b), P(r - t, b), o); } };
  arc(7.4, 0.17, 0.35, 1.5); arc(7.4, 0.15, 1.95, 3.5); arc(7.4, 0.16, 4.5, 5.35); arc(6.5, 0.1, 0.6, 1.3); arc(6.5, 0.1, 2.2, 2.9); arc(1.3, 0.13, 0.4, 4.6);
  for (const [k, r0, r1] of [[0, 1.5, 4.2], [1, 1.5, 6.4], [2, 2.6, 6.4], [3, 1.5, 6.4], [4, 1.5, 3], [6, 3.4, 5.6], [7, 1.5, 2.6]]) { const a = k / 8 * TAU + 0.2, n = Math.ceil((r1 - r0) / 1.3), d = 0.14; for (let j = 0; j < n; j++) { const p = mix(r0, r1, j / n), q = mix(r0, r1, (j + 1) / n); m.quad(P(p, a - d / p), P(q, a - d / q), P(q, a + d / q), P(p, a + d / p), o); } }
}
// ── кельи и ходы ── [x, низ, полуширина, высота, свод ли]
const CAVES = [[-38, 1, 5.2, 17, 1], [-55, 2, 4, 14, 0], [-69, 1.5, 6, 18, 1], [-88, 3, 4.2, 13, 1], [-103, 2, 5, 15, 0], [-121, 3, 3.6, 12, 1], [-47, 27, 3.4, 11, 0], [-62, 30, 4.4, 12, 1], [-81, 27, 3.2, 10, 0], [-97, 31, 3.8, 11, 1], [-37, 47, 3, 10, 1], [-75, 52, 3.6, 10, 1], [-91, 56, 2.8, 8, 0], [-108, 54, 2.6, 8, 1], [-36, 74, 2.8, 9, 0], [-66, 82, 3, 9, 1], [-82, 84, 2.4, 7, 0], [-30, 101, 2.3, 7, 1], [-49, 106, 2.4, 7, 0], [39, 2, 4.6, 16, 1], [36, 34, 3, 10, 0], [37, 62, 2.7, 9, 1], [30, 100, 2.2, 7, 1], [31, 121, 2, 6, 0], [-14, 131, 2.2, 6, 1]].map(([x, ...q]) => [-x, ...q]);
export function buildCaves(m) {
  const jamb = m.id(), q = (x, y, e = 0.45) => { const z = onRock(x, y); return z === null ? null : [x, y, z + e]; };
  for (const [x, y0, w, h, arch] of CAVES) { const L = [[x - w, y0], [x + w * (1 - 0.1 * hash(x)), y0 + 0.4]]; if (arch) for (let i = 0; i <= 4; i++) { const a = Math.PI * i / 4; L.push([x + Math.cos(a) * w, y0 + h - w * 0.8 + Math.sin(a) * w * 0.8]); } else L.push([x + w * 0.94, y0 + h], [x - w * 0.9, y0 + h - 0.8]); const P = L.map(p => q(...p)); if (P.some(p => !p)) continue;
    const zc = P.reduce((s, p) => s + p[2], 0) / P.length, zm = Math.max(...P.map(p => p[2])); m.poly(P.map(p => [p[0], p[1], mix(p[2], zm, 0.55)]), NIGHT);                              // тёмный зев
    const a = P[0], d = P[P.length - 1], e = 0.16 * w + 0.35; m.quad([a[0], a[1], zm + 0.3], [a[0] + e, a[1], zm + 0.3], [d[0] + e, d[1], zm + 0.3], [d[0], d[1], zm + 0.3], T(0.8, { id: jamb })); m.quad([a[0], a[1], zm + 0.32], [P[1][0], P[1][1], zm + 0.32], [P[1][0], P[1][1] + 0.8, zm + 0.32], [a[0], a[1] + 0.8, zm + 0.32], T(0.74, { id: jamb })); void zc; }   // освещённый косяк и порог: видно, что стена толстая
  // лестница внутри скалы: стена над ней обвалилась — тёмная щель наискось, в ней ступени
  const st = (x0, y0, x1, y1, n, hh) => { const D = []; for (let i = 0; i <= n; i++) { const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t); D.push([x, y]); } const step = m.id();
    for (let i = 0; i < n; i++) { const [ax, ay] = D[i], [bx, by] = D[i + 1], P = [q(ax, ay - 1.2), q(bx, by - 1.2), q(bx, by + hh * (0.86 + 0.3 * hash(i, 41))), q(ax, ay + hh * (0.86 + 0.3 * hash(i - 1, 41)))]; if (P.some(p => !p)) continue; m.poly(x1 > x0 ? P : P.reverse(), NIGHT); const z = Math.max(P[0][2], P[1][2]) + 0.35, l = Math.min(ax, bx), r = Math.max(ax, bx); m.quad([l, ay - 1.4, z], [r, ay - 1.4, z], [r, ay + (by - ay) * 0.62, z], [l, ay + (by - ay) * 0.62, z], T(0.66 + 0.1 * (i & 1), { id: step })); } };
  st(52, 46, 31, 70, 12, 8.5); st(31, 84, 46, 99, 9, 7); st(-35, 45, -30.5, 60, 7, 7);
}
// ── крошка ── глыбы у подножия и на полу ниши, посередине остался проход; g(x, z) — земля в осях скалы. [x, z, поперечник]
const HEAP = [[-17, 7, 6.5], [-10, -4, 5], [-20, -7, 4.4], [15, 9, 7], [19, -4, 5.4], [11, -8, 4.2], [-28, 15, 5.4], [-36, 19, 4], [27, 17, 5.8], [35, 15, 4.4], [-12, 16, 3.4], [18, 24, 4.2], [-22, 26, 3.6], [62, 24, 3.4], [6, -13, 3], [-5, -14, 3.2], [-31, 32, 2.6], [9, 21, 2.4], [28, 31, 2.5], [-44, 14, 3.6], [83, 18, 3.8], [112, 15, 4.4], [58, 19, 5], [44, 22, 3.2]];
export const HEAP_FEET = [...HEAP.filter(q => q[2] > 3.3), [-24, 25, 7.4]];                   // последний — под глыбой со складками
export function buildHeap(m, g) {
  for (const [i, [x, z, r]] of HEAP.entries()) {
    const id = m.id(), n = 7, y = g(x, z), a0 = hash(i, 51) * 6, R = [[1, -0.45], [1.05, 0.12], [0.72, 0.62], [0.2, 0.84]].map(([k, h], j) => Array.from({ length: n }, (_, s) => { const a = a0 - s / n * Math.PI * 2, d = r * k * (0.72 + 0.5 * hash(s, i, 52 + (j > 1 ? 1 : 0))); return [Math.cos(a) * d * (1 + 0.35 * hash(i, 55)), r * h * (0.8 + 0.45 * hash(s, i, 57 + j)), Math.sin(a) * d * 0.8]; }));
    m.push().move(x, y, z); for (let j = 0; j < 3; j++) for (let s = 0; s < n; s++) { const t = (s + 1) % n; m.quad(R[j][s], R[j][t], R[j + 1][t], R[j + 1][s], T(0.5 + 0.2 * hash(s, j, i), { id })); } m.poly(R[3], T(0.66, { id })); m.pop(); }
  // мелочь осыпью
  { const id = m.id(); for (let i = 0; i < 46; i++) { const x = -34 + 68 * hash(i, 61), z = -14 + 44 * hash(i, 62), r = 0.7 + 1.3 * hash(i, 63) ** 2; if (Math.abs(x + 1) < 4.5) continue; m.push().move(x, g(x, z), z).rotY(hash(i, 64) * 6); m.taper(-r, -r * 0.8, r, r * 0.8, -0.5, -r * 0.5, -r * 0.5, r * 0.6, r * 0.4, r * 0.9, T(0.45 + 0.25 * hash(i, 65), { id })); m.pop(); } }
  // глыба со складками: обломок накидки, лежит боком. Глина на камне, гребни ровные, как верёвки
  m.push().move(-24, g(-24, 13) + 1.2, 25).rotY(0.5).rotZ(0.32).rotX(-0.5); { const id = m.id(), id2 = m.id(), n = 7; m.taper(-7.5, -3.4, 7.5, 3.4, -3, -6.6, -2.4, 6.8, 2.8, 2.2, T(0.5, { id })); for (let k = 0; k < n; k++) { const z = -2.3 + k * 0.78; m.sweep([[-6.5, 2.1, z], [-2, 2.75, z + 0.25], [2.5, 2.8, z + 0.3], [6.7, 2.1, z - 0.05]], 0.33, 5, T(k & 1 ? 0.8 : 0.72, { id: id2, fine: 2 })); } } m.pop();
}
// упоры — кругами по срезу самой скалы от колена до глаза, край — в 3–4 единицах от камня, сплошь: внутрь пути нет, в нишу войти можно. Список считает road_e9_feet.js: правишь скалу — пересчитай. [x, z, r] в осях скалы
export const ROCK_FEET = [
  [139, -7, 8.6], [-28, 1, 8.9], [28, 0, 9], [-45, -2, 9], [-44, -33, 8.5], [-25, -70, 8.9], [53, 2, 9], [132, -36, 8.9], [-36, -49, 8.9], [2, -77, 9], [35, -77, 9],
  [54, -73, 8.9], [122, -49, 9], [126, -4, 8.5], [-39, 2, 9], [-14, -74, 8.9], [71, -3, 8.9], [110, -5, 8.9], [138, 0, 6], [16, -76, 9], [70, -67, 9], [90, -64, 9],
  [-1, -30, 9], [80, -4, 8.9], [95, -7, 9], [-44, -13, 8.1], [-22, -18, 8.5], [42, 0, 8.9], [99, -62, 8.9], [132, -22, 8.9], [24, -16, 8.5], [-29, -60, 7.6], [12, -28, 8.5],
  [78, -66, 9], [110, -55, 8.9], [-14, -27, 8.9], [23, -76, 9], [127, -45, 8.5], [-47, -23, 4], [42, -75, 8.2], [-28, -10, 9], [103, -61, 8.2], [134, -16, 8.5], [-9, -76, 7],
  [22, -9, 3.6], [23, 6, 3], [100, -7, 9], [113, -5, 8.9], [-44, -40, 3.2], [-43, -50, 3.2], [-37, 2, 9], [14, -21, 3.6], [30, 0, 9], [45, 1, 8.5], [55, -1, 9],
  [56, -72, 8.6], [83, -5, 8.9], [142, -6, 6.3], [-50, -11, 3], [-45, 5, 4.2], [-38, -55, 3.6], [0, -30, 9], [127, -4, 8.6], [24, 14, 9], [-24, 17, 9], [-35, 14, 9],
  [-18, -3, 9], [34, 6, 9], [18, -10, 8.7], [56, 11, 4], [16, 1, 4.1], [-20, 12, 9], [111, 4, 2.7], [-45, 5, 5.5], [18, 23, 4.6], [-44, -45, 2.1], [-34, 15, 9],
  [57, -2, 9], [111, 12, 2.7], [28.8, -9, 2.4], [20.3, 4.6, 2.4], [-37.9, -7.6, 2.4], [-40.9, -40.9, 2.4], [-42.3, -42.7, 2.4], [17.6, -21.6, 2.4], [-43.2, 10.2, 2.4],
];
