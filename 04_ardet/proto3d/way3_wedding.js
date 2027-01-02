// ═══════════════════════════════════════
// СВАДЬБА — путь «Слон и шут» (кольцо 5, равнина, Петербург, 6 февраля 1740). Слово автора 01.01: «под линейку нельзя натягивать сову»; «метафоры в нашем устройстве очень важны и двойное дно».
//   В Петербурге из ледяных плит сложили дом. Начали на самой Неве, лёд прогнулся, внутрь пошла вода, и место взяли новое — между Адмиралтейством и Зимним дворцом (en.wikipedia.org, The Ice House). Плиты мерили циркулем и линейкой, клали одну на другую и поливали водой вместо извести. В спальне изо льда было всё: кровать с завесом, подушки и одеяло, две пары туфель, два
//   ночных колпака; в резном камине лежали ледяные дрова, мазанные нефтью, и горели. Академик Крафт описал всё это по вещам, с чертежами (Г. В. Крафт, «Подлинное и обстоятельное описание… Ледяного дома», 1741). О
//   шутовской свадьбе в описании ни слова (Е. Погосян, Toronto Slavic Quarterly, 15), а в доме на ночь заперли под караулом придворного шута, князя Голицына, и его невесту, калмычку Буженинову. Утром оба были живы. По рассказу, она отдала часовому жемчуг за тулуп.
//   Здесь угол той спальни, срезанный, как на чертеже. Лёд — одна линия: сквозь него видно поле, небо и огонь. Постелено на двоих, всё по паре и всё на своих местах, — а тулуп один, брошен поперёк описи, и только у него есть тело.
//   Колпаки мягкие, какие носили дома: облегли головы, которых нет, верх осел набок, на конце кисть из ниток. Тулуп нагольный, мехом внутрь: край не подрублен, угол полы завернулся.
//   Огонь в камине есть, тепла от него нет: дрова целы, рёбра остры. А под тулупом кровать просела, с края капает. Подошёл — тихо. Постоял — над воротом поднимается пар, потом второй; потом там чихнут, и рукав похлопает по спине.
//   Откуда тулуп, видно снаружи: у низкого края стены, ближе всего к дороге, прислонено ружьё, и на штыке висит нитка жемчуга. Часового нет.
//   Подходит пожар — тулуп встаёт на четыре ноги и бежит в поле. Лёд наконец тает, весь. Остаётся железо от ружья и жемчуг в золе.
// Наше: срез, видный с дороги; камин и кровать в одном углу; колпаки стоят, как на головах; что под тулупом тает; ружьё у стены; тулуп, который убегает. Жемчуг и тулуп — рассказ, в бумагах его нет; Лажечников (роман, 1835) не источник.
// Свои оси: +z — к тому, кто идёт из городка, +x — вправо от него; начало — середина пола. Чистый модуль (test/way3_wedding.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt, timeOf } from './burn.js';
import { WED_AT } from './way3_wedding_bed.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 };
const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// X, Z — полуширина и полуглубина пола, Y — он над землёй; H — высота целой стены, TH — её толщина; L, C — длина и высота плиты
export const WED = { AT: WED_AT, TURN: -0.25, X: 40, Z: 32, Y: 1.4, H: 60, TH: 5, L: 18, C: 10 };
export const BED = { X0: -27, X1: 9, Z0: -30, Z1: 7, Y: 9, TOP: 46 }, HEARTH = { X: 29, Z: -5, W: 11, H: 27 };
const CA = Math.cos(WED.TURN), SA = Math.sin(WED.TURN); export const out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };

// ── огонь мира ── льду он не враг, пока далеко: тает от кромки. melt — сколько растаяло, 0…1; WET — за сколько единиц пути огня
let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...WED.AT)); export const WET = [-16, 46], melt = () => smooth((passed() - WET[0]) / (WET[1] - WET[0]));

// ── ПЕРО ПО ЛЬДУ ── ребро — лента лицом к глазу, толщина — от дали: не тоньше точки кадра. Оси — вещи; e — глаз в них; bend — куда сполз оплывший лёд
function pen(m, e, bend = null, ink = BONE) {
  const st = m.st8({ ...ink, id: m.id() }), N = [0, 1, 0], f = bend || (p => p);
  const line = (a, b, k = 1) => {
    if (bend) { a = f(a); b = f(b); } const mx = (a[0] + b[0]) / 2 - e[0], my = (a[1] + b[1]) / 2 - e[1], mz = (a[2] + b[2]) / 2 - e[2], w = k * Math.max(0.1, Math.hypot(mx, my, mz) * 0.0012), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    let nx = dy * mz - dz * my, ny = dz * mx - dx * mz, nz = dx * my - dy * mx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx *= w / l; ny *= w / l; nz *= w / l;
    const i = m.vert(m.V(a[0] - nx, a[1] - ny, a[2] - nz), N, st); m.vert(m.V(a[0] + nx, a[1] + ny, a[2] + nz), N, st); m.vert(m.V(b[0] + nx, b[1] + ny, b[2] + nz), N, st); m.vert(m.V(b[0] - nx, b[1] - ny, b[2] - nz), N, st); m.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  return { e, f, line, path: (P, k = 1, shut = false) => { for (let i = 0; i + 1 < P.length; i++) line(P[i], P[i + 1], k); if (shut) line(P[P.length - 1], P[0], k); } };
}
// брус: рёбра, дальние вдвое тоньше
function block(q, x0, y0, z0, x1, y1, z1, k = 1) {
  const [ex, ey, ez] = q.e, X = [x0, x1], Y = [y0, y1], Z = [z0, z1], fx = [ex < x0, ex > x1], fy = [ey < y0, ey > y1], fz = [ez < z0, ez > z1], far = 0.5 * k;
  for (const i of [0, 1]) for (const j of [0, 1]) { q.line([x0, Y[i], Z[j]], [x1, Y[i], Z[j]], fy[i] || fz[j] ? k : far); q.line([X[i], y0, Z[j]], [X[i], y1, Z[j]], fx[i] || fz[j] ? k : far); q.line([X[i], Y[j], z0], [X[i], Y[j], z1], fx[i] || fy[j] ? k : far); }
}
// мелкое видно только вблизи — и появляется не разом на пороге, а волосом, который крепнет: fine(D, где) — доля его толщины
const fine = (D, at) => smooth((at - D) / 24);
// точёное: два очерка — по взгляду — и пояса. prof — [радиус, высота]
function spun(q, cx, y, cz, prof, rings = [], k = 1, kr = 1) {
  const dx = cx - q.e[0], dz = cz - q.e[2], l = Math.hypot(dx, dz) || 1, rx = -dz / l, rz = dx / l; for (const s of [-1, 1]) q.path(prof.map(([r, h]) => [cx + s * rx * r, y + h, cz + s * rz * r]), k);
  for (const i of rings) { const [r, h] = prof[i]; q.path(arc(10, u => { const a = u * TAU; return [cx + Math.sin(a) * r, y + h, cz + Math.cos(a) * r]; }), k * 0.8 * kr); }
}

// ── СТЕНЫ ── задняя и правая; к свободным краям сходят ступенями — чертёж в разрезе. P(u, y, t): u — вдоль, t — вглубь льда; top — сколько рядов
export const WALLS = [
  { a: -WED.X, b: WED.X + WED.TH, P: (u, y, t) => [u, y, -WED.Z - t], top: u => (u > -16 ? 6 : u > -25 ? 5 : u > -33 ? 3 : 2) },
  { a: -WED.Z, b: 22, P: (u, y, t) => [WED.X + t, y, u], top: u => (u < 2 ? 6 : u < 10 ? 4 : u < 16 ? 2 : 1) },
];
export const slabsOf = W => { const L = []; for (let j = 0; j < 6; j++) for (let k = -1; ; k++) { const u = W.a + (k + (j % 2) / 2) * WED.L, a = Math.max(W.a, u), b = Math.min(W.b, u + WED.L); if (u >= W.b) break; if (b - a > 2 && j < W.top((a + b) / 2)) L.push({ a, b, j, n: j * 31 + k * 7 }); } return L; };
const SLABS = WALLS.map(slabsOf);
// плита: очерк с лица, вблизи — и с изнанки, и рёбра сквозь толщу. Одни мутные — мороз в них взялся точками, другие ясные, на них блик в два штриха
function wall(m, q, W, L, D) {
  const mist = { tone: 0.55, code: C.GROUND, id: m.id() }, near = D < 150, f = fine(D, 150), s = 0.3 * f;
  for (const B of L) {
    const y0 = WED.Y + B.j * WED.C, y1 = y0 + WED.C, a = B.a + s, b = B.b - s, r = roll(B.n, 3), at = (u, y, t) => W.P(u, y, t);
    q.path([at(a, y0 + s, 0), at(b, y0 + s, 0), at(b, y1 - s, 0), at(a, y1 - s, 0)], 1, true); if (near) { q.path([at(a, y0 + s, WED.TH), at(b, y0 + s, WED.TH), at(b, y1 - s, WED.TH), at(a, y1 - s, WED.TH)], 0.5 * f, true); for (const u of [a, b]) q.line(at(u, y1 - s, 0), at(u, y1 - s, WED.TH), 0.5 * f); }
    if (r > 0.62) { const o = { ...mist, emis: 0.05 + 0.34 * (r - 0.62) }, P = [[B.a, y0], [B.b, y0], [B.b, y1], [B.a, y1]].map(([u, y]) => q.f(at(u, y, WED.TH / 2))); m.quad(...P, o); }
    else if (r < 0.24 && D < 260) { const u = mix(a, b, 0.2 + 0.3 * roll(B.n, 5)); for (const d of [0, 1.7]) q.line(at(u + d, y0 + 2.2, 0), at(u + d + 3.2, y0 + 7.4, 0), 0.7); }
  }
}

// ── КРОВАТЬ ── постелено на двоих: две подушки, два колпака, с двух сторон по паре туфель. thaw — просела под теми, кто лежит: 0…1
const POST = [[1.9, 0], [1.9, 1.2], [1.2, 2], [1.7, 4.6], [1.1, 6.4], [1.1, 9], [1.8, 10], [1.1, 11.4], [1.35, 14], [0.9, 40], [1.5, 41.2], [1.2, 42.4], [1.2, 43]], TIE = 22;
const dip = (x, z) => 2.3 * bump(x, COAT.X, 9.5) * bump(z, -5, 11);
function bed(m, q, D, thaw) {
  const { X0, X1, Z0, Z1, Y, TOP } = BED, y = WED.Y, yb = y + Y, near = D < 130, f = fine(D, 130); block(q, X0, y + 2.4, Z0, X1, y + Y - 2.6, Z1);
  // одеяло — плита с продавленной серединой
  for (const [z, k] of [[Z1 - 0.8, 1], [Z0 + 0.8, 0.5]]) q.path(arc(14, u => { const x = mix(X0 + 0.8, X1 - 0.8, u); return [x, yb - thaw * dip(x, z), z]; }), k); for (const [x, k] of [[X0 + 0.8, 1], [X1 - 0.8, 0.5]]) q.path(arc(14, u => { const z = mix(Z0 + 0.8, Z1 - 0.8, u); return [x, yb - thaw * dip(x, z), z]; }), k);
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) spun(q, x, y, z, POST, near ? [1, 3, 6, 10] : [], 1, f);
  // завес: верх с подзором, по углам подобран
  const V = [X0 - 2.4, X1 + 2.4, Z0 - 1, Z1 + 2.4], top = y + TOP; block(q, V[0], top - 3, V[2], V[1], top, V[3]); block(q, V[0] + 1.6, top, V[2] + 1, V[1] - 1.6, top + 1.5, V[3] - 1.6, 0.7);
  const hem = (A, B, n) => q.path(arc(n * 6, u => [mix(A[0], B[0], u), top - 3 - 3.6 * Math.abs(Math.sin(u * n * Math.PI)) ** 0.8, mix(A[1], B[1], u)]), 0.9); hem([V[0], V[3]], [V[1], V[3]], 6); hem([V[0], V[2]], [V[0], V[3]], 6); hem([V[1], V[2]], [V[1], V[3]], 6);
  // раковина над подзором
  { const cx = (X0 + X1) / 2, z = V[3] + 0.1, R = 5.2; q.path(arc(12, u => [cx - Math.cos(Math.PI * u) * R, top - 1.4 + Math.sin(Math.PI * u) * R * 1.05, z])); for (let k = 1; k < 7; k++) { const a = Math.PI * k / 7; q.line([cx - Math.cos(a) * 1.1, top - 1.2, z], [cx - Math.cos(a) * R * 0.94, top - 1.4 + Math.sin(a) * R, z], 0.8); } }
  const folds = near ? 5 : 3; for (const [px, pz, sx, sz] of [[X0, Z1, 1, 0], [X1, Z1, -1, 0], [X0, Z0, 0, 1], [X1, Z0, 0, 1]]) for (let k = 0; k < folds; k++) { const s = 1.2 + 8.6 * k / (folds - 1), P = (d, h) => [px + sx * d, y + h, pz + sz * d]; q.path(spline([P(s, TOP - 5), P(s * 0.8 + 0.5, TOP - 13), P(1.3 + 0.12 * k, TIE), P(1.2 + s * 0.28, TIE - 7), P(1 + s * 0.4, 3)], 4), (k && k < folds - 1 ? 0.7 : 1) * (near && k % 2 ? f : 1)); }
  // вмятина на двоих: пока на ней лежат, её не видно
  if (S.P.st !== 'lie' && near) for (const h of [1.2, 2.6, 4]) { const L = [], R = []; for (let j = 0; j <= 16; j++) { const v = j / 16; let a = null, b = null; for (let x = -12; x <= 12; x += 0.5) if (lump(x, v) > h) { a ??= x; b = x; } if (a === null) continue; const z = mix(COAT.Z0, COAT.Z1, v), yy = x => yb - thaw * dip(COAT.X + x, z) - 0.3 * h; L.push([COAT.X + a, yy(a), z]); R.unshift([COAT.X + b, yy(b), z]); } if (L.length > 2) q.path([...L, ...R], 0.8 * f, true); }
  // изголовье дугой
  for (const [r, k] of [[1, 1], [0.84, 0.6]]) q.path(arc(14, u => { const a = Math.PI * u; return [(X0 + X1) / 2 - Math.cos(a) * (X1 - X0 - 3) / 2 * r, yb + 15 * Math.sin(a) ** 0.7 * r, Z0 + 0.6]; }), k);
  for (const s of [-1, 1]) { const cx = (X0 + X1) / 2 + s * 8.7; pillow(m, q, cx, yb, Z0 + 6.6, 1); pillow(m, q, cx, yb + 3.9, Z0 + 6, 0.94); cap(m, q, cx, yb + 7.7, Z0 + 6, 1, near ? f : 0, s < 0 ? [1, 1.06] : [0.92, 0.84]); }
  for (const cx of [X0 - 6.6, X1 + 6.6]) for (const s of [-1, 1]) slipper(q, cx + s * 2, y, 1.5 + 0.5 * s, s, near ? f : 0);
}
const soft = (v, p = 0.5) => Math.sign(v) * Math.abs(v) ** p, frost = (m, e) => ({ tone: 0.6, code: C.GROUND, emis: e, id: m.id() });             // мутный лёд — точками, без контура
function pillow(m, q, cx, y, cz, w) {
  const ring = (k, h) => arc(20, u => { const a = u * TAU; return [cx + soft(Math.sin(a)) * 7.4 * k * w, y + h, cz + soft(Math.cos(a)) * 4.8 * k * w]; }), top = ring(0.6, 3.9), mid = ring(1, 2); q.path(mid); q.path(top, 0.6); q.path(ring(0.9, 0.3), 0.6);
  { const o = frost(m, 0.2); for (let i = 0; i < 20; i++) m.quad(...[mid[i], mid[i + 1], top[i + 1], top[i]].map(q.f), o); m.poly(top.slice(0, 20).map(q.f), o); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const k = w; q.line([cx + s * 6.7 * k, y + 2.1, cz + t * 4.3 * k], [cx + s * 4.4 * k, y + 3.8, cz + t * 2.8 * k], 0.6); q.line([cx + s * 7.1 * k, y + 2, cz + t * 4.6 * k], [cx + s * 8.3 * k, y + 1.4, cz + t * 5.3 * k], 0.9); }
}
// колпак ночной, мягкий: облёг голову, которой нет, а пустой верх надломился и висит вдоль щеки; на конце кисть — нитки. Ни опушки, ни помпона: с ними он рождественский.
// CAP — ось от края до кисти: [вбок, высота, радиус]
const CAP = [[0, 0, 3.5], [0, 1.4, 3.65], [0.1, 2.9, 2.85], [0.1, 4.2, 2.55], [0.5, 5.7, 1.65], [1.1, 7.1, 1.25], [2.2, 7.8, 0.9], [3.6, 7.3, 0.85], [4.9, 5.9, 0.72], [5.7, 4.2, 0.64], [6, 2.8, 0.38]];
function cap(m, q, cx, y, cz, side, near, K = [1, 1]) {
  const o = frost(m, 0.56), v = [cx - q.e[0], cz - q.e[2]], l = Math.hypot(...v) || 1, w = [-v[1] / l, v[0] / l], k = Math.sign(w[0] * side) || 1, P = CAP.map(([x, h]) => [cx + side * x * K[0], y + h * K[1], cz]), n = P.length - 1, on = (u, h, r) => { const d = Math.sqrt(Math.max(0, r * r - u * u)) + 0.2; return [cx + w[0] * u * k - v[0] / l * d, y + h, cz + w[1] * u * k - v[1] / l * d]; };
  const [A, B] = [-1, 1].map(s => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], t = [b[0] - a[0], b[1] - a[1]], e = [p[0] - q.e[0], p[1] - q.e[1], p[2] - q.e[2]], c = [t[1] * e[2], -t[0] * e[2], t[0] * e[1] - t[1] * e[0]], f = Math.hypot(...c) || 1; return p.map((z, j) => z + s * c[j] / f * CAP[i][2]); })); for (let i = 0; i < n; i++) m.quad(...[A[i], B[i], B[i + 1], A[i + 1]].map(q.f), o); q.path(A, 1.1); q.path(B, 1.1);
  // край и сборки — тёмной чертой: по белому полотну на белой подушке костью их не видно
  const k2 = pen(m, q.e, q.f, NIGHT), rim = arc(18, u => { const a = mix(-1.75, 1.75, u); return on(Math.sin(a) * 3.6, -0.15 + 0.3 * Math.sin(a * 3 + side * k), 3.62); }); k2.path(rim, 1.4); if (near) for (const L of [[[1.5, 6.7], [1.15, 5.5], [0.5, 4.3]], [[0.2, 6.2], [-0.9, 4.2], [-1.75, 2.1]], [[1.9, 4.6], [2.2, 3.2], [2.4, 1.9]]]) k2.path(spline(L.map(([u, h]) => on(u, h, h > 5.4 ? 1.9 : 3.1)), 4), 0.8 * near);
  const T0 = P[n]; q.line([T0[0] - 0.4, T0[1], T0[2]], [T0[0] + 0.4, T0[1], T0[2]], 1.2); for (let i = 0; i < 6; i++) { const d = (i - 2.5) * 0.36; q.line([T0[0] + d * 0.3, T0[1], T0[2]], [T0[0] + d, T0[1] - 2.5 - 0.5 * roll(i, side + 9), T0[2] + 0.7 * (roll(i, 12) - 0.5)], 0.9); }
}
function slipper(q, cx, y, cz, s, near) {
  const S = [[0, 4.2], [0.7, 3.4], [1.4, 1.7], [1.35, 0], [0.95, -1.8], [1.1, -3.1], [0, -3.9], [-1.1, -3.1], [-0.95, -1.8], [-1.35, 0], [-1.4, 1.7], [-0.7, 3.4]].map(([x, z]) => [cx + x, y + 0.9 + (z < -1 ? 0.9 : 0), cz + z]); q.path(S, 1, true);
  q.path([[cx - 1.35, y + 1, cz + 0.2], [cx - 1, y + 2.5, cz], [cx, y + 2.9, cz - 0.1], [cx + 1, y + 2.5, cz], [cx + 1.35, y + 1, cz + 0.2]]); q.path([[cx, y + 2.9, cz - 0.1], [cx, y + 2.2, cz + 2], [cx, y + 1.3, cz + 4.2]], 0.9); if (near) for (const d of [-0.7, 0.7]) { q.line([cx + d, y + 1.8, cz - 3], [cx + d * 0.8, y, cz - 2.8], 0.9 * near); }
}

// ── КАМИН ── резной, у правой стены; дрова — ледяные шестигранники, огонь над ними — liveHearth
const LOGS = [[-3.4, 1.5], [0, 1.5], [3.4, 1.5], [-1.7, 4.2], [1.7, 4.2]];
function hearth(m, q, D) {
  const { X, Z, W, H } = HEARTH, y = WED.Y, x1 = WED.X, near = D < 130, f = fine(D, 130); block(q, X, y, Z - W, x1, y + H, Z + W); block(q, X - 1.8, y + H, Z - W - 1.8, x1, y + H + 2.6, Z + W + 1.8); block(q, X - 2.4, y, Z - W - 0.6, X, y + 1.2, Z + W + 0.6, 0.8);
  const A = (x, r) => [[x, y + 1.2, Z + r], ...arc(10, u => [x, y + 10 + r * 1.05 * Math.sin(Math.PI * u), Z + r * Math.cos(Math.PI * u)]), [x, y + 1.2, Z - r]]; q.path(A(X - 0.05, 7.2)); q.path(A(X - 0.05, 8.4), 0.6); q.path(A(x1 - 2.4, 6.6), 0.5);
  for (const s of [-1, 1]) { spun(q, X - 1, y + 1.2, Z + s * 9.9, [[1.1, 0], [0.7, 1], [0.8, 12], [0.7, 23], [1.2, 24.4], [1.2, H - 1.2]], near ? [1, 3] : [], 0.9, f); }
  if (near) { q.path(arc(10, u => [X - 0.1, y + 20.5 + 3.4 * Math.sin(Math.PI * u), Z + 3.8 * Math.cos(Math.PI * u)]), f); for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6; q.line([X - 0.1, y + 20.6, Z + Math.cos(a) * 0.7], [X - 0.1, y + 20.5 + 3.3 * Math.sin(a), Z + 3.6 * Math.cos(a)], 0.8 * f); } }
  for (const [dz, h] of LOGS) { const hex = x => arc(6, u => [x, y + 1.4 + h + 1.5 * Math.sin(u * TAU + 0.5), Z + dz + 1.5 * Math.cos(u * TAU + 0.5)]), a = hex(X - 1.4), b = hex(X + 7); m.poly(a.slice(0, 6).map(q.f), frost(m, 0.34)); q.path(a); if (near) q.path(b, 0.6 * f); for (let i = 0; i < 6; i += 2) q.line(a[i], b[i], 0.7); }
}

// ── ЧТО НАТАЯЛО ── сосульки под краем, где свесился рукав, капля и мокрое пятно на полу
const DRIP = { X: BED.X0 - 0.2, Z: -8.5, T: 3.4 }, ICE = [[-3.4, 2.1], [-2, 3.6], [-0.9, 2.6], [0, 5.2], [1.3, 3.2], [2.6, 4.1], [3.9, 1.8]];
function thawed(m, q, t, D) {
  if (D > 130) return; const y = WED.Y, e = y + 2.4, { X, Z, T: P } = DRIP; for (const [d, l] of ICE) { q.path([[X, e, Z + d - 0.55], [X - 0.05, e - l * 0.6, Z + d - 0.1], [X, e - l * 0.42, Z + d + 0.1], [X, e, Z + d + 0.55]].map(p => [p[0], Math.max(y + 0.25, p[1]), p[2]]), 0.8); }
  { const u = (t / P) % 1, f = (u - 0.72) / 0.12, tip = e - 5.2; if (u < 0.72) q.path(arc(6, v => [X, tip - 0.1 + 0.34 * u * Math.cos(v * TAU), Z + 0.3 * u * Math.sin(v * TAU)]), 1); else if (f < 1) q.line([X, mix(tip, y, f * f), Z], [X, mix(tip, y, f * f) + 0.9, Z], 1.6); else { const r = 0.5 + 3 * (u - 0.84) / 0.16; if (u > 0.84) q.path(arc(10, v => [X + r * 0.7 * Math.cos(v * TAU), y + 0.1, Z + r * Math.sin(v * TAU)]), 0.7); } }
  m.poly(arc(13, u => { const a = -u * TAU, r = 1 + 0.35 * Math.sin(a * 3 + 1) + 0.16 * Math.sin(a * 5); return [X - 0.6 + Math.cos(a) * 2.6 * r, y + 0.06, Z + Math.sin(a) * 4.4 * r]; }).slice(0, -1).reverse(), { tone: 0.12, code: C.WATER, emis: 0, id: m.id() });
}

// пол: белый — на нём снег; кромка — плитами. В пожаре оседает вместе со стенами
function floorSlab(m, G, k) {
  const { X, Z, TH, Y } = WED, y = mix(Y, -1.6, k), o = T(0.97, { emis: 0.06 }); if (k >= 1) return; let lo = 1e9; for (let x = -X; x <= X; x += 10) for (let z = -Z; z <= Z; z += 8) lo = Math.min(lo, G(x, z));
  m.box(-X - 1, Math.min(lo, y) - 2, -Z - TH, X + TH, y, Z, { ...o, skip: 'd' });
}
// талая вода: чёрное зеркало вместо пола; выкипает, но не до конца
function puddle(m, G, k) { if (k < 0.12) return; const r = smooth((k - 0.1) / 0.7) * (1 - 0.55 * smooth((passed() - 80) / 160)), n = 34, P = arc(n, u => { const a = -u * TAU, w = r * (0.84 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 8)), x = -2 + Math.cos(a) * 42 * w, z = Math.sin(a) * 31 * w; return [x, G(x, z) + 0.22, z]; }).slice(0, -1).reverse(), o = { tone: 0.06, code: C.WATER, emis: 0, id: m.id() }, c = [-2, G(-2, 0) + 0.22, 0]; for (let i = 0; i < n; i++) m.tri(c, P[i], P[(i + 1) % n], o); }
// весь лёд: своей моделью, без тени — тень в этой комнате есть только у тулупа
export function drawIce(m, tk, calm, g0, E) {
  const k = melt(); const G = turned(g0), [ex, ez] = own(E.x, E.z), D = Math.hypot(ex, ez); m.push().rotY(WED.TURN);
  if (k < 1) {
    const e = [ex, E.y ?? 21, ez], sink = k > 0 ? p => { const n = roll(Math.round(p[0] / 9), Math.round(p[2] / 9) + 40), f = smooth(k * 1.5 - 0.5 * n), h = p[1] - WED.Y; return [p[0] * (1 + 0.07 * f) + 1.6 * f * Math.sin(p[1] * 0.3 + p[2] * 0.2), WED.Y - 3 * k + h * (1 - 0.97 * f), p[2] * (1 + 0.07 * f) + 1.6 * f * Math.cos(p[1] * 0.27 + p[0] * 0.2)]; } : null, q = pen(m, e, sink);
    floorSlab(m, G, k); WALLS.forEach((W, i) => wall(m, q, W, SLABS[i], D)); bed(m, q, D, 1); hearth(m, q, D); if (!k) thawed(m, q, tk / 60, D);
  }
  puddle(m, G, k); m.pop();
}

// ── ТУЛУП ── один на двоих. Ложится по ним: двое на боку, один за другим, колени в одну сторону. v — от ворота к подолу, u — поперёк
export const COAT = { X: -10.6, Z0: -18, Z1: 6.4, W: [10, 15.4] };
const LIE = [[-3.6, 1], [3.3, 0.9]], GIRTH = v => (3.7 + 1.25 * bump(v, 0.2, 0.13) + 1.35 * bump(v, 0.55, 0.15) - 1.3 * smooth((v - 0.66) / 0.2)) * (1 - 0.92 * smooth((v - 0.84) / 0.12));
// тело под мехом: высота над постелью; br — вдохи двоих
export function lump(x, v, br = [0, 0]) { let h = 0; LIE.forEach(([c, k], i) => { const r = GIRTH(v) * k * (1 + 0.075 * br[i]), cx = c - 2.6 * bump(v, 0.78, 0.17), d = (x - cx) / (r * 1.22); if (Math.abs(d) < 1) { const q = 1.28 * r * Math.sqrt(1 - d * d); h = Math.max(h, q) + 0.18 * Math.min(h, q); } }); return h; }
export function skin(u, v, br) {
  const w = mix(COAT.W[0], COAT.W[1], v ** 0.8), x = u * w, e = Math.abs(u), fold = (0.25 + 0.9 * v) * e ** 1.5 * (Math.sin(u * 9 + v * 2) + 0.6 * Math.sin(u * 17 - v * 3)), h = Math.max(lump(x, v, br), (0.5 + 2.6 * (1 - e) + 0.8 * (1 - e ** 4)) * (1 - 0.85 * smooth((v - 0.84) / 0.13))) + 0.5 * fold * smooth((e - 0.35) / 0.4) * (1 - 0.5 * smooth((v - 0.86) / 0.12)) + 0.35, X = COAT.X + x, z = mix(COAT.Z0, COAT.Z1, v) + 0.9 * Math.sin(u * 2.4) * v, y = WED.Y + BED.Y, over = BED.X0 - X;
  return over > 0 ? [BED.X0 - 0.6 - 0.25 * over - 0.3 * fold, y - over * 1.5 + 1.1 * Math.max(0, 1 - over), z] : [X, y - 1.1 * bump(X, COAT.X, 9) + h, z];
}
const NV = 20, NU = 26, TURNED = 0.5;                                                      // TURNED — какая доля полы и подола завернулась у правого угла
// завиток овчины
const LOCK = (() => { const q = new Mesh(), o = { ...BONE, id: 1 }; q.lathe([[0, -0.95], [0.95, -0.35], [0.9, 0.5], [0, 1.05]], 5, o); return q; })();
const CURL = (() => { const q = new Mesh(), o = { ...BONE, id: 1 }; q.lathe([[0, -1], [0.72, -0.72], [1, 0], [0.72, 0.72], [0, 1]], 8, o); return q; })();
function wool(m, P, r, id, n0 = 0, form = LOCK) { P.forEach((p, i) => { const k = r * (0.82 + 0.4 * roll(i + n0, 7)); m.push().move(p[0] + 0.3 * r * (roll(i + n0, 8) - 0.5), p[1] + 0.25 * r * roll(i + n0, 9), p[2] + 0.3 * r * (roll(i + n0, 6) - 0.5)).rotY(roll(i + n0, 5) * 3).scale(k, k * 0.9, k); m.stamp(form, { id }); m.pop(); }); }
// нагольный: мехом внутрь. Край не подрублен, и мех лезет из-под него прядями — где густо, где нет; сплошной белой каймы у него нет. P — точки края, dir(i) — куда наружу
function shag(m, P, dir, id, n0, len = 1.3) { P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = unit(b.map((v, c) => v - a[c])), d = dir(i), n = Math.floor(4.6 * roll(i + n0, 31) ** 0.7); for (let j = 0; j < n; j++) { const q = i * 7 + j + n0, s = 1.5 * (roll(q, 32) - 0.5), l = len * (0.45 + 0.9 * roll(q, 33)), w = 0.17 + 0.12 * roll(q, 34), k = 0.9 * (roll(q, 35) - 0.5), B = p.map((v, c) => v + t[c] * s - d[c] * 0.35), E = B.map((v, c) => v + d[c] * (l + 0.35) + t[c] * k * l - (c === 1 ? 0.2 * l : 0)); m.tri(B.map((v, c) => v - t[c] * w), B.map((v, c) => v + t[c] * w), E, { ...BONE, id }); } }); }
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// рукав: мягкая труба, на конце — мех изнутри
function sleeve(m, P, r, hide, id, n0) { const L = spline(P, 4), a = L[L.length - 2], b = L[L.length - 1]; m.tube(L, u => r * (1 - 0.1 * u + 0.12 * Math.sin(u * 9)), 8, { ...hide, flat: 0.8, cap: true }); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), s = Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], nl = Math.hypot(...n), c = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const C0 = arc(9, u => b.map((v, i) => v + (n[i] * Math.cos(u * TAU) + c[i] * Math.sin(u * TAU)) / nl * r * 0.8)); shag(m, C0, () => t, id, n0, 1.1); }
// pat — рукав похлопывает, 0…1; stir — дёрнулись (чихнули)
export function drawCoat(m, e, br, pat = 0, stir = 0) {
  const hide = { ...NIGHT, id: m.id() }, fur = m.id(), at = (u, v) => { const p = skin(u, v, br); p[1] += stir * 1.5 * bump(v, 0.15, 0.3) * (1 - u * u); return p; }, outw = (u, v) => unit(at(u, v).map((c, i) => c - at(Math.abs(u) > 0.99 ? u * 0.93 : u, v > 0.99 ? 0.94 : v)[i])), edge = (u, v, n) => { const f = TURNED - (1 - u) - (1 - v); if (f > 0) return at(u - f / 2, v - f / 2); const p = at(u, v); if (Math.abs(u) < 0.99 && v < 0.99) return p; const d = outw(u, v), k = 1.3 * (roll(n, 77) - 0.42); return p.map((c, i) => c + d[i] * k); }, R = []; for (let j = 0; j <= NV; j++) R.push(Array.from({ length: NU + 1 }, (_, k) => edge(-1 + 2 * k / NU, j / NV, j * 31 + k))); m.loft(R, { ...hide, open: true });
  // складки: по ним и видно, что под мехом двое
  const q = pen(m, e), lift = p => { const d = [e[0] - p[0], e[1] - p[1], e[2] - p[2]], l = Math.hypot(...d); return p.map((v, i) => v + d[i] / l * 0.22); }; for (const [u, a, b, k] of [[-0.78, 0.3, 0.97, 0.8], [-0.6, 0.55, 0.9, 0.6], [-0.44, 0.12, 0.5, 0.8], [-0.3, 0.5, 0.95, 0.9], [-0.06, 0.1, 0.86, 1], [0.13, 0.62, 0.96, 0.7], [0.3, 0.14, 0.55, 0.8], [0.46, 0.5, 0.94, 0.8], [0.66, 0.25, 0.9, 0.7], [0.84, 0.6, 0.97, 0.6]]) { const n = 9; for (let i = 0; i < n; i++) { const U = w => u + 0.05 * Math.sin(w * 5 + u * 7), c = w => at(U(w), mix(a, b, w)); if (2 - U((i + 1) / n) - mix(a, b, (i + 1) / n) < TURNED + 0.05) break; q.line(lift(c(i / n)), lift(c((i + 1) / n)), k * (0.45 + 0.75 * Math.sin(Math.PI * (i + 0.5) / n))); } }
  // мех: по подолу и полам — прядями, полный — только у ворота
  { const W1 = 2 - TURNED, V1 = 1 - TURNED; shag(m, arc(24, u => at(-1 + W1 * u, 1)), i => outw(-1 + W1 * i / 24, 1), fur, 0); shag(m, arc(18, v => at(-1, v)), i => outw(-1, i / 18), fur, 31, 1.1); shag(m, arc(9, v => at(1, V1 * v)), i => outw(1, V1 * i / 9), fur, 49, 1.1); }
  for (const [v, r, n] of [[0, 1.1, 90], [0.04, 0.95, 130]]) wool(m, arc(19, u => { const p = at((-1 + 2 * u) * 0.94, v); p[1] += 0.4; return p; }), r, fur, n);
  // угол полы завернулся: видно, каким он внутри. Сгиб — от боковой полы до подола, кончик лежит к спящему
  { const N = 10, L = 4, deep = t => (1 - Math.abs(2 * t - 1)) ** 0.8, P = (i, k) => { const t = i / N, u = 1 - TURNED * t, v = 1 - TURNED * (1 - t), w = deep(t) * k / L * TURNED, p = at(u - w * (1 - t) * 1.1, v - w * t * 1.1); p[1] += 0.3 + 0.9 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.8 * k / L)) * deep(t); return p; }, id = m.id(), B = (i, k) => { const a = cl(i, 0, N - 0.01), b = cl(k, 0, L - 0.01), f = Math.floor(a), g = Math.floor(b), q = [P(f, g), P(f, g + 1), P(f + 1, g), P(f + 1, g + 1)]; return [0, 1, 2].map(j => mix(mix(q[0][j], q[1][j], b - g), mix(q[2][j], q[3][j], b - g), a - f) + (j === 1 ? 0.12 : 0)); };
    for (let i = 0; i < N; i++) for (let k = 0; k < L; k++) m.quad(P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), { ...BONE, id });
    for (let n = 0; n < 24; n++) { const i = N * mix(0.16, 0.84, ((n * 0.618) % 1 + 0.1 * roll(n, 81)) / 1.1), D = deep(i / N), k = L * mix(0.1, 0.9, ((n * 0.382) % 1)), R = 0.24 + 0.1 * roll(n, 82), a0 = roll(n, 83) * TAU; let was = null; for (let j = 0; j <= 4; j++) { const a = a0 + j * 1.1, q = [1, 0.5].map(e => B(i + Math.cos(a) * R * e, k + Math.sin(a) * R * e / Math.max(0.4, D))); if (was) m.quad(was[0], q[0], q[1], was[1], { ...NIGHT, id }); was = q; } }
    shag(m, Array.from({ length: 2 * N + 1 }, (_, i) => B(i / 2, L)), i => { const a = B(i / 2, L), b = B(i / 2, L - 1); return unit(a.map((v, j) => v - b[j])); }, id, 300, 0.8); }
  const y = WED.Y + BED.Y; sleeve(m, [at(-0.82, 0.2), [BED.X0 - 1.6, y - 1, -12.4], [BED.X0 - 2.4, y - 4.2, -10.4], [BED.X0 - 2.2, y - 7.4, -8.8]], 1.9, hide, fur, 170);
  // второй рукав — поперёк, через спину: им и обнимают
  { const up = p => [p[0], p[1] + 1.2, p[2]], A = up(at(0.7, 0.15)), B = up(at(0.38, 0.27)), D = up(at(-0.06, 0.42)), F = up(at(-0.4, 0.55)); F[1] += 2.1 * pat; D[1] += 0.9 * pat; sleeve(m, [A, B, D, F], 1.85, { ...hide, id: m.id() }, fur, 200); }
}

// ── ПАР ── клубок: растёт, поднимаясь, и тает — светлым, не темнея: мельчает и расходится на клочья (так же в холодной жиле, under7.js). Точками и своим светом, без контура: виден и в темноте, а на белом полу — нет
function puff(m, [x, y, z], a, size) { const r = size * (a < 0.45 ? smooth((a + 0.12) / 0.57) : 1 - smooth((a - 0.45) / 0.55)), far = size * (0.5 + 1.1 * a); if (r < 0.08) return; for (const [dx, dy, dz, w, d] of [[0, 0, 0, 0.9, 0], [0.72, 0.34, 0.3, 0.6, 0.1], [-0.62, -0.1, 0.38, 0.62, 0.05], [-0.18, 0.72, -0.4, 0.66, 0.04]]) { const q = r * w - size * d * a; if (q < 0.06) continue; m.push().move(x + dx * far, y + dy * far, z + dz * far).lathe([[q * 0.3, -q * 0.94], [q * 0.78, -q * 0.62], [q, 0], [q * 0.78, q * 0.62], [q * 0.3, q * 0.94]], 6, { tone: 0, code: C.GROUND, emis: 0.74 - 0.5 * d, id: 0, cap: 'ud' }).pop(); } }
// откуда дышат: щель под воротом, у каждого своё место
const MOUTHS = [[-14.4, 3.4, -19.8], [-7.6, 3.2, -19.6]];
// ── КТО ТАМ ── затаились, пока рядом ходят; постоял — дышат снова, сперва один. Потом чихнут, и рукав похлопает по спине. LEAVE — за сколько до огня встают, как и все жители (burn.js)
export const TWO = { NEAR: 104, FAR: 150, V: 9, WAIT: [2.3, 4], TCHOO: 10.5, AGAIN: 47, LEAVE: 140, PER: [4.3, 4.9], RUN: 54 };
const START = { st: 'lie', calm: 99, stay: 0, ph: [0.1, 0.55], lung: [0, 0], next: TWO.TCHOO, sn: -1, t: 0, way: 0, puffs: [] }; export const twoNew = () => ({ ...START, ph: [...START.ph], lung: [0, 0], puffs: [] });
// один шаг: d — далеко ли странник, v — его ход, due — сколько огню до них; отдаёт события — что слышно
export function twoStep(P, dt, d, v, due = Infinity) {
  const ev = []; if (P.st === 'gone') return ev;
  if (P.st === 'lie' && due < TWO.LEAVE) { P.st = 'up'; P.t = 0; P.puffs = []; ev.push('up'); }
  if (P.st === 'up') { P.t += dt; if (P.t > 1.5) { P.st = 'run'; P.t = 0; P.way = 0; } return ev; }
  if (P.st === 'run') { P.t += dt; const was = Math.floor(P.way / 13); P.way += dt * TWO.RUN * smooth(P.t / 0.8) * (d < 60 ? 1.9 : 1); if (Math.floor(P.way / 13) > was) ev.push('step'); if (P.way > WAY.L) P.st = 'gone'; return ev; }
  const near = d < TWO.NEAR, walks = near && v > TWO.V; if (walks) { P.calm = 0; P.stay = 0; } else { P.calm += dt; P.stay = near ? P.stay + dt : 0; } if (d > TWO.FAR) { P.calm = 99; P.next = TWO.TCHOO; }
  for (const i of [0, 1]) {                                                                // ph: до 0,42 — вдох, дальше — выдох; затаили — стоит, где застало
    const hold = P.calm < TWO.WAIT[i] || (P.sn >= 0 && P.sn < 2.1), was = P.ph[i]; if (!hold) P.ph[i] += dt / TWO.PER[i] * (i ? 1 : 1 + 0.14 * smooth((P.stay - 20) / 10)); if (was < 0.44 && P.ph[i] >= 0.44) { ev.push('out' + i); P.puffs.push({ i, a: 0, k: near && P.calm < 9 ? 0.62 : 1 }); }
    if (P.ph[i] >= 1) { P.ph[i] -= 1; if (d < 60) ev.push('in' + i); } const u = P.ph[i], want = u < 0.42 ? smooth(u / 0.42) : 1 - smooth((u - 0.42) / 0.36); P.lung[i] += ((hold ? 0.35 : want) * 2 - 1 - P.lung[i]) * Math.min(1, dt * 5);
  }
  // чихнули: вдох, вдох — и. Потом по спине, дважды
  if (P.sn < 0 && P.stay > P.next) { P.sn = 0; ev.push('sniff'); }
  if (P.sn >= 0) { const was = P.sn; P.sn += dt; for (const [t, e] of [[0.92, 'tchoo'], [2.2, 'pat'], [2.62, 'pat']]) if (was < t && P.sn >= t) { ev.push(e); if (e === 'tchoo') P.puffs.push({ i: 1, a: 0, k: 1.9 }); } if (P.sn > 3.2) { P.sn = -1; P.next = P.stay + TWO.AGAIN; } }
  for (const q of P.puffs) q.a += dt / 2.6; P.puffs = P.puffs.filter(q => q.a < 1); return ev;
}
export const stirOf = sn => (sn < 0 ? 0 : sn < 0.92 ? 0.35 * smooth(sn / 0.3) + 0.45 * smooth((sn - 0.42) / 0.3) : 0.8 - 1.9 * Math.sin(Math.min(1, (sn - 0.92) / 0.5) * Math.PI) * Math.exp(-(sn - 0.92) * 2.4) - 0.8 * smooth((sn - 1) / 0.3)), patOf = sn => [2.2, 2.62].reduce((h, t) => h + (sn > t - 0.26 && sn < t + 0.14 ? (sn < t ? smooth((sn - t + 0.26) / 0.2) : 1 - smooth((sn - t) / 0.1)) : 0), 0);

// ── БЕГУТ ── один тулуп на двух головах, четыре ноги, в ногу. WAY — путь в поле, прочь от огня: свои точки мира от подошвы
const WAY = (() => { const P = spline([out(-9, 14), out(-6, 30), [30, 62], [84, 58], [150, 34], [236, 40], [330, 96], [430, 180], [520, 290]].map(([x, z]) => [x, 0, z]), 8), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); return { P, S, L: S[S.length - 1] }; })();
export function wayAt(s) { const { P, S } = WAY; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const u = cl((s - S[i - 1]) / (S[i] - S[i - 1])), a = P[i - 1], b = P[i]; return { x: mix(a[0], b[0], u), z: mix(a[2], b[2], u), yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }; }
// up — насколько встали, 0…1; ph — шаги (целое — нога на земле). Лицом по ходу (+z); ниже — она, выше — он
export function drawPair(m, up, ph, lean, near) {
  const hide = { ...NIGHT, id: m.id() }, fur = m.id(), bone = { ...BONE, id: m.id() }, shoe = { ...NIGHT, id: m.id() }, k = mix(0.45, 1, up), bob = 0;
  const legs = [[-3.7, 1], [3.9, 0.9]].flatMap(([x, h]) => [-1, 1].map(s => { const u = ph * Math.PI + (s > 0 ? Math.PI : 0), A = 0.72 * Math.sin(u) * up, K = 1.25 * Math.max(0, Math.cos(u)) ** 0.8 * up + 0.1, hip = [x * 0.95 + s * 1.15, 11 * h * k, 0], kn = [hip[0], hip[1] - Math.cos(A) * 5.4 * h * k, Math.sin(A) * 5.4 * h]; return { hip, kn, f: [hip[0], kn[1] - Math.cos(A - K) * 5.2 * h * k, kn[2] + Math.sin(A - K) * 5.2 * h], a: A - K }; })), low = Math.min(...legs.map(q => q.f[1])) - 0.5; m.push().move(0, -low, 0);
  for (const { hip, kn, f, a } of legs) { m.tube([hip, kn, f], v => 1.15 - 0.4 * v, 6, bone); m.push().move(f[0], f[1], f[2]).rotX(-a * 0.8); m.box(-0.85, -0.5, -1, 0.85, 0.7, 2.3, shoe); m.pop(); }
  // тулуп: ворот на головах, подол по колено; сзади его относит ходом
  const top = x => Math.max(23.4 * Math.sqrt(Math.max(0, 1 - ((x + 3.7) / 6.4) ** 2)) ** 0.35, 20.6 * Math.sqrt(Math.max(0, 1 - ((x - 3.9) / 6) ** 2)) ** 0.35, 15), N = 16, J = 7, ring = j => { const v = j / J, w = mix(8.6, 11.5, v ** 0.7), d = mix(3.4, 5, v); return Array.from({ length: N }, (_, i) => { const a = i / N * TAU, x = Math.sin(a) * w, z = Math.cos(a) * d, back = Math.max(0, -Math.cos(a)), y = j ? mix(top(cl(x, -8.6, 8.6)) - 1, 7.6 + 1.3 * back * lean + 0.7 * Math.sin(a * 5 + ph * 3), v) : top(cl(x * 0.8, -8, 8)); return [x * (j ? 1 : 0.8), (y + bob) * k, z * (j ? 1 : 0.5) - back * 4.4 * lean * v * v]; }); }, R = Array.from({ length: J + 1 }, (_, j) => ring(J - j)); m.loft(R, { ...hide, cap: 'b' });
  const more = L => L.flatMap((p, i) => [p, p.map((v, c) => (v + L[(i + 1) % L.length][c]) / 2)]), F = near ? CURL : LOCK; shag(m, near ? more(R[0]).concat([R[0][0]]) : R[0], i => unit([R[0][(near ? i >> 1 : i) % N][0], -9, R[0][(near ? i >> 1 : i) % N][2]]), fur, 500, near ? 1.5 : 2.4); { const C0 = R[J].map(p => [p[0] * 1.12, p[1] - 1 * k, p[2] * 1.5]); wool(m, near ? more(C0) : C0.filter((_, i) => i % 2 === 0), near ? 1.2 : 1.6, fur, 60, F); }
  for (const s of [-1, 1]) { const y = 15.5 * k + bob, f = 2.2 * Math.sin(ph * Math.PI + s); sleeve(m, [[s * 7.4, y, 0.4], [s * 10.6, y - 1.6, -1.4 * lean], [s * (12.4 + 0.4 * f), (y - 5.4 + 1.2 * lean + 0.6 * f), -3.4 * lean], [s * (12.8 + 0.6 * f), (y - 9 + 3.2 * lean + f), -5.6 * lean]], 1.8, hide, fur, 90 + 20 * s); }
  m.pop();
}

const SNIFF = [0.62, b => b.hiss(0.5, 500, 2100, 0.17, 0, 0.85, 0.5, 44).hiss(0.8, 560, 2500, 0.2, 0.34, 0.85, 0.4, 44)], TCHOO = [0.5, b => b.hiss(1, u => 950 - 600 * u, u => 4200 - 2300 * u, 0.2, 0, 0.05, 1.6, 70).hit(0.55, [[196, 1, 0.035], [388, 0.7, 0.024], [720, 0.45, 0.016], [1240, 0.2, 0.01]], 5).hiss(0.3, 200, 900, 0.22, 0.13, 0.15, 1.8)],
  PAT = [0.16, b => b.hit(1, [[92, 1, 0.022], [176, 0.5, 0.014]], 9).hiss(0.2, 160, 1100, 0.07, 0, 0.1, 2)], BREATHE = [1.5, b => b.hiss(1, 260, u => 1500 - 700 * u, 1.45, 0, 0.3, 1.3)], RUSTLE = [1.1, b => b.hiss(0.8, 180, 1400, 0.9, 0, 0.3, 1.2, 30).grit(0.35, 30, 500, 2200, 1.2, 0.8)], TROT = [0.2, b => b.hit(1, [[84, 0.9, 0.03], [170, 0.6, 0.02]], 5).grit(0.5, 24, 500, 2400, 0.9, 0.08).hit(0.7, [[96, 0.9, 0.026], [188, 0.5, 0.018]], 5, 0.075)],
  PLIP = [0.14, b => b.drops(1, 1, 1150, 1500, 0.004).hit(0.3, [[2400, 1, 0.012], [3900, 0.5, 0.007]], 0.5)], TICK = [0.3, b => b.hit(1, [[1900, 0.8, 0.05], [3120, 0.9, 0.035], [4700, 0.5, 0.022]], 0.25).grit(0.3, 4, 3600, 7200, 3, 0.12, 0.02)];
// память на вещь: мир пересобрали — они те же
export const S = { P: twoNew() }, forget = () => { S.P = twoNew(); };
export function liveCoat(m, tk, E, g0, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.35), first = mem.t === undefined; mem.t = t; const D = Math.hypot(E.x, E.z), [ex, ez] = own(E.x, E.z), P = S.P, due = E.due ?? Infinity; if (first && due < TWO.LEAVE && P.st !== 'run') P.st = 'gone'; if (P.st === 'gone') return;
  if (AIR.rain > 0.2 || AIR.noon > 0.2) P.stay = Math.min(P.stay, 5);                     // в дождь и в красный полдень никто не чихает: слушают
  const ev = twoStep(P, dt, D, E.vel || 0, due), y = WED.Y + BED.Y, [hx, hz] = out(COAT.X, COAT.Z0);
  if (P.st === 'up' || P.st === 'run') { const w = wayAt(P.way), up = P.st === 'up' ? smooth(P.t / 1.3) : 1, from = P.st === 'up' ? out(COAT.X, -4) : null, k = P.st === 'up' ? smooth(P.t / 1.5) : 1, x = from ? mix(from[0], w.x, k) : w.x, z = from ? mix(from[1], w.z, k) : w.z, go = P.st === 'run' ? smooth(P.t / 0.8) : 0, yaw = mix(WED.TURN, w.yaw, P.st === 'up' ? 0 : smooth(P.t / 0.5)), base = Math.max(g0(x, z), wedFloor(x, z) ?? -1e9) + (from ? 7 * (1 - k) * smooth(P.t / 0.3) : 0); m.push().move(x, base, z).rotY(yaw); drawPair(m, up, P.way / 13, go, D < 200); m.pop();
    if (!E.seam) for (const q of ev) if (q === 'step') sound(E, 'wd-trot', TROT, x, z, { R: 260, lv: 0.06, rate: 0.95 + 0.1 * roll(Math.floor(P.way), 4) }); else if (q === 'up') sound(E, 'wd-rustle', RUSTLE, hx, hz, { R: 260, lv: 0.09 }); return; }
  m.push().rotY(WED.TURN); drawCoat(m, [ex, E.y ?? 21, ez], P.lung, patOf(P.sn), stirOf(P.sn)); for (const q of P.puffs) { const [px, h, pz] = MOUTHS[q.i], w = (E.wx || 0) * (E.calm ? 2 : 6) * q.a * q.a; puff(m, [px + 1.2 * Math.sin(q.a * 5 + q.i) + w, y + h + 17 * q.a ** 0.75 * q.k ** 0.4, pz + 3 * q.a], q.a, 3.2 * q.k ** 0.7); }
  m.pop(); if (E.seam || D > 170) return;
  for (const q of ev) if (q === 'sniff') sound(E, 'wd-sniff', SNIFF, hx, hz, { R: 130, lv: 0.05 }); else if (q === 'tchoo') sound(E, 'wd-tchoo', TCHOO, hx, hz, { R: 190, lv: 0.16 }); else if (q === 'pat') sound(E, 'wd-pat', PAT, hx, hz, { R: 110, lv: 0.06 }); else if (q.startsWith('out') && D < 90) sound(E, 'wd-breath', BREATHE, hx, hz, { R: 90, lv: 0.022, rate: q === 'out1' ? 1.16 : 0.94 });
  // с края капает: лёд держит огонь, а двоих — нет
  const n = Math.floor(t / DRIP.T); if (mem.n !== undefined && n !== mem.n && D < 110) { const [x, z] = out(DRIP.X, DRIP.Z); sound(E, 'wd-plip', PLIP, x, z, { R: 110, lv: 0.03, rate: 0.92 + 0.2 * roll(n, 3) }); } mem.n = n;
  if ((mem.k = (mem.k ?? 5) - dt) <= 0) { const j = mem.j = (mem.j || 0) + 1; mem.k = 6 + 9 * roll(j, 61); const [x, z] = out(mix(-36, 40, roll(j, 62)), -30); sound(E, 'wd-tick', TICK, x, z, { R: 150, lv: 0.02 + 0.03 * roll(j, 63), rate: 0.7 + 0.7 * roll(j, 64) }); }
}
// на морозе виден и твой выдох: идёшь — чаще, стоишь — реже; только в этой комнате
export function liveChill(m, tk, E, g0, mem) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.12); mem.t = t; const [x, z] = own(E.x, E.z); if (melt() > 0.2 || Math.abs(x) > WED.X + 5 || Math.abs(z) > WED.Z + 12 || E.paper) { mem.a = undefined; return; }
  mem.c = (mem.c ?? 1) + dt; if (mem.c > ((E.vel || 0) > 6 ? 1.5 : 3.7)) { mem.c = 0; mem.a = 0; } if (mem.a === undefined) return; mem.a += dt / 1.25; if (mem.a >= 1) { mem.a = undefined; return; } const d = 9 + 3 * mem.a, sn = Math.sin(E.yaw || 0), cs = Math.cos(E.yaw || 0); puff(m, [E.x - sn * d, (E.y ?? 21) - 4.6 + 1.5 * mem.a, E.z + cs * d], mem.a, 0.9);
}

// ── ОГОНЬ ── нефть горит, лёд под ней цел
function flame(m, tk) {
  const { X, Z } = HEARTH, y = WED.Y + 6.4, ink = { ...FIRE, id: m.id() }; for (let k = 0; k < 6; k++) { const h = [8.4, 5.6, 6.4, 4.2, 5, 3.6][k] * (0.84 + 0.1 * Math.sin(tk * 0.1 + k * 2) + 0.07 * Math.sin(tk * 0.23 + k * 5)), z = Z + [0.3, -3.1, 3, -1.6, 1.7, 4.2][k], x = X + [2, 1.4, 2.6, 3.6, 0.6, 3.4][k], w = k ? 1.25 : 1.8, R = []; for (let j = 0; j <= 5; j++) { const u = j / 5, p = Math.max(0.03, w * (0.7 + 1.1 * u) * (1 - u) ** 0.85), dz = Math.sin(u * 4 - tk * 0.1 + k * 1.9) * 0.9 * u; R.push(Array.from({ length: 6 }, (_, i) => { const b = i / 6 * TAU; return [x + Math.sin(b) * p, y + h * u, z + dz + Math.cos(b) * p]; })); } m.loft(R, ink); }
}
export function liveHearth(m, tk) { m.push().rotY(WED.TURN); flame(m, tk); m.pop(); }

// ── РУЖЬЁ ── снаружи, у низкого конца правой стены, ближе всего к дороге: прикладом на земле, штыком над льдом; на штыке — нитка жемчуга. Ложе чёрное, бусины крупнее настоящих втрое: иначе белого на белом не видно
const GUN = { AT: [50.6, 13.6], TOP: [44.8, 13.2], LEN: 24.5 };
function gun(m, char = 0) { // вдоль +y: приклад внизу
  const wood = { ...NIGHT, id: m.id() }, iron = char < 0.5 ? { ...BONE, id: m.id() } : T(0.34, { emis: 0.04, id: m.id() }); if (char < 1) m.loft([[0, 0.55, 1.5], [0.3, 0.6, 1.65], [3, 0.55, 1.2], [5.4, 0.5, 0.72], [7, 0.55, 0.8], [8.6, 0.5, 0.7], [17.6, 0.36, 0.44]].map(([y, a, b], i) => Array.from({ length: 8 }, (_, k) => { const u = k / 8 * TAU; return [Math.sin(u) * a, y, Math.cos(u) * b + (i < 4 ? [0.7, 0.66, 0.3, 0.06][i] : 0)]; })), { ...wood, cap: 'ab' });
  m.push().move(0, 0, -0.62).lathe([[0.4, 7.4], [0.34, 12], [0.27, 20.4]], 8, { ...iron, smooth: true, cap: 'ud' }).pop(); m.box(0.5, 6.6, -0.9, 0.82, 8.8, 0.3, iron); m.tube([[0.9, 8.3, -0.5], [1.25, 9.3, -0.7], [1, 9.9, -0.2]], 0.24, 5, iron); m.tube([[0, 5.8, 0.55], [0, 5.9, 1.5], [0, 7, 1.6], [0, 7.4, 0.7]], 0.16, 4, iron);
  m.push().move(0.5, 19.2, -0.6); m.taper(-0.12, -0.12, 0.12, 0.12, 0, -0.34, -0.1, 0.34, 0.1, 0.9, { ...BONE, id: m.id() }); m.taper(-0.34, -0.1, 0.34, 0.1, 0.9, -0.03, -0.03, 0.03, 0.03, 5.6, { ...BONE, id: m.id() }); m.pop();
}
const BEAD = (() => { const q = new Mesh(); q.lathe([[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]], 6, { ...BONE, id: 1, smooth: true }); return q; })();
// нитка: два витка с штыка; бусины — через равный шаг по ней, чтобы между ними было темно
export const PEARLS = [[2.3, 9.4, 0.3, 0.74], [1.5, 6, 0.7, 0.74]].flatMap(([w, l, z, step]) => { const P = []; let left = 0, was = null; for (let i = 0; i <= 400; i++) { const u = i / 200 - 1, c = (Math.cosh(2.2 * u) - 1) / (Math.cosh(2.2) - 1), p = [w * Math.sin(u * 1.57) * (1 - 0.8 * c ** 3), -l * (1 - c), z]; if (was) left -= Math.hypot(p[0] - was[0], p[1] - was[1]); if (left <= 0) { P.push(p); left += step; } was = p; } return P; });
const LEAN = Math.asin(cl(Math.hypot(GUN.TOP[0] - GUN.AT[0], GUN.TOP[1] - GUN.AT[1]) / GUN.LEN)), GYAW = Math.atan2(GUN.TOP[0] - GUN.AT[0], GUN.TOP[1] - GUN.AT[1]);
// точка ружья h (от приклада) при наклоне a: ось вещи
const along = (h, a, G) => { const [x, z] = GUN.AT; return [x + Math.sin(GYAW) * Math.sin(a) * h, G(x, z) - 0.2 + Math.cos(a) * h, z + Math.cos(GYAW) * Math.sin(a) * h]; };
// fall — 0…1 упало; char — сколько сгорело дерева; нитка рвётся на полпути, бусины сыплются — куда, решает зерно
function gunScene(m, g0, fall, char) {
  const G = turned(g0), [x, z] = GUN.AT; m.push().rotY(WED.TURN); let low = Math.PI / 2; { const [ex, , ez] = along(GUN.LEN, Math.PI / 2, G); low = Math.PI / 2 - Math.atan2(G(ex, ez) + 0.5 - G(x, z), GUN.LEN); } const a = mix(LEAN, low, fall), L = 20.6;
  m.push().move(x, G(x, z) - 0.2 + 0.7 * fall, z).rotY(GYAW).rotX(a).rotY(Math.PI / 2 + 0.3); gun(m, char); m.pop();
  const off = cl((fall - 0.35) / 0.65), top = along(L, LEAN + (a - LEAN) * Math.min(1, fall / 0.35) * 0.35, G), ids = [m.id(), m.id()]; PEARLS.forEach(([px, py, pz], i) => { const p = [top[0] + pz, top[1] + py, top[2] - px]; if (off > 0) { const r = 2 + 9 * roll(i, 71) ** 0.8, w = roll(i, 72) * TAU, c = along(L, low, G), X = c[0] + Math.cos(w) * r * 1.2, Z = c[2] + Math.sin(w) * r, u = smooth(off), hop = 2.4 * roll(i, 73) * Math.sin(Math.PI * off); p[1] = mix(p[1], G(X, Z) + 0.26, off * off) + hop; p[0] = mix(p[0], X, u); p[2] = mix(p[2], Z, u); } m.push().move(...p).scale(0.31 + 0.04 * off).stamp(BEAD, { id: ids[i % 2] }).pop(); }); m.pop(); return m;
}
export const buildGun = (m, g0, o = {}) => (o.hot ? m : gunScene(m, g0, 0, 0));
// в кольце огня ружьё ведёт пожар: стена осела — съехало, дальше горит ложе
export const FALLS = { AT: 24, T: 0.75, CHAR: [30, 70] }; export const flowGun = (m, g0) => { const F = passed(), s = F < FALLS.AT ? 0 : timeOf(burnNow()) - timeOf(b0 + FALLS.AT); return gunScene(m, g0, cl(s / FALLS.T) ** 2, cl((F - FALLS.CHAR[0]) / (FALLS.CHAR[1] - FALLS.CHAR[0]))); };

export const wedFloor = (X, Z) => { const [x, z] = own(X, Z); return melt() < 0.5 && x > -WED.X - 1 && x < WED.X && z > -WED.Z && z < WED.Z ? WED.Y : undefined; };
// живое — одной моделью: тулуп, огонь в камине, твой выдох
export function liveWedding(m, tk, E, g, mem) { liveCoat(m, tk, E, g, mem.coat ||= {}); liveHearth(m, tk); liveChill(m, tk, E, g, mem.chill ||= {}); }
const LAMP = (() => { const [x, z] = out(HEARTH.X - 3, HEARTH.Z); return { x, y: 13, z, r: 90, k: 0.8, breath: 0.1, flicker: 0.12, ph: 0.3 }; })();
// упоры — кругами вдоль стен, по краю кровати, у камина и у ружья; лёд растаял — не держит ничего
const FEET = (() => { const L = [], put = (x, z, r) => { const [X, Z] = out(x, z); L.push([+X.toFixed(2), +Z.toFixed(2), r]); }, row = (x0, z0, x1, z1, r, step) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step); for (let i = 0; i <= n; i++) put(mix(x0, x1, i / n), mix(z0, z1, i / n), r); };
  row(-WED.X + 1, -WED.Z - 2.5, WED.X + 2.5, -WED.Z - 2.5, 6, 6.5); row(WED.X + 2.5, -WED.Z, WED.X + 2.5, 16, 6, 6.5); const { X0, X1, Z0, Z1 } = BED; row(X0 + 3, Z1 - 3, X1 - 3, Z1 - 3, 5.5, 6.5); row(X0 + 3, Z0 + 3, X0 + 3, Z1 - 3, 5.5, 6.5); row(X1 - 3, Z0 + 3, X1 - 3, Z1 - 3, 5.5, 6.5); row(HEARTH.X + 2.5, HEARTH.Z - 9, HEARTH.X + 2.5, HEARTH.Z + 9, 6, 6); put(GUN.AT[0] - 1, GUN.AT[1], 3); return L; })();
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_wedding', WED.AT, { stone: true }, buildGun, 1, [0, 0], FEET, [-62, 62, -96, 62], { view: [130, 6], clears: [[-44, -30, 57, 71], [-75, -61, 82, 96], [-96, -82, 104, 118]] /* три тополя аллеи встали бы между ней и дорогой */, feetOn: () => melt() < 0.6, floor: wedFloor, step: 'ice',
    live: liveWedding, lives: [], own: d => (passed() > 90 ? 1e9 : S.P.st === 'up' || S.P.st === 'run' ? 0 : d < 130 ? 1 : d < 320 ? 4 : 24), flow: flowGun, lamps: [LAMP], glow: { build: drawIce, every: d => (d < 160 ? 2 : d < 400 ? 5 : 30) } }],
];
export const KEYS = [];
