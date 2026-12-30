// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Пальма (равнина 9). Общее для всех — roadkit.js; литьё — matter_plastic.js
//   Почти в каждом городе страны есть двор с пальмой из пластиковых бутылок. Ствол — бурые: донце срезано, край надрезан и отогнут, каждая вложена в прежнюю. Листья — зелёные,
//   нарезаны полосками и нанизаны горлышками на проволоку. Клумбу делают из старой шины, край вырезают зубцами, белят; обводят бутылками, вкопанными горлышком вниз. Всё — из того, что
//   выпито, своими руками, для себя и соседей, и никого не спросив: с 2021 года за шину во дворе штрафуют.
//   Здесь: палисадник без дома посреди холодной степи. Издали — просто пальма. Ближе — бутылки. А вблизи видно главное: земля под ней чёрная от воды, с лейки ещё капает, и от дороги к
//   калитке ведут капли. Воду принесли издалека — капли идут с той стороны, где озерцо (road_p9.js), другой воды тут нет. Кто — не видно. Пластиковую пальму не показывают: её берегут.
//   Кольцо сгорело — остались проволока, на которой всё держалось, чёрная шина и лейка в копоти. Проволока — та же пальма.
// Наше: степь вместо двора и палисадник без дома; полив; капли на дороге; одна вертушка на столбе (их ставят на грядках от кротов); что после огня проволока держит прежний изгиб.
// Рифмы (мир их не называет): единственное дерево (path_tenere) — железо на месте живого; рай на складне (path_map) — круг и дерево в середине; контейнер под замком на этой же дороге (am_bin).
//   Дорогой от городка над ней проходит второе солнце (road_p9.js): единственный раз, когда над этой пальмой светит, как над пальмой.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, roll, smooth, sound } from './roadkit.js';
const TAU = Math.PI * 2, RAD = Math.PI / 180, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const P3 = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// ── МЕСТО И МЕРЫ ── начало — у корня; −z — к дороге, −x — городок. BED — где стоит бордюр, TIRE — шина, POT — земля в ней
export const PALM = { AT: [22545, 6623], H: 36.6, FOOT: 1.2, LEAN: [1.4, 4.6], BED: 12, TIRE: 6.2, POT: 2.3, N: 13 };
export const YARD = { X0: -25, X1: 17.5, Z0: -17.5, Z1: 17.5, G0: -15.5, G1: -3, H: 7.4, OPEN: 1.42 };
// ось ствола: у земли наклонён, кверху выпрямляется
const axis = u => { const k = 1 - (1 - u) * (1 - u); return [PALM.LEAN[0] * k, PALM.FOOT + (PALM.H - PALM.FOOT) * u, PALM.LEAN[1] * k]; };
const axisDir = u => unit([PALM.LEAN[0] * 2 * (1 - u), PALM.H - PALM.FOOT, PALM.LEAN[1] * 2 * (1 - u)]);
const toAxis = (m, d) => m.rotY(Math.atan2(d[0], d[2])).rotX(Math.acos(cl(d[1], -1, 1)));

// мера литого для печати (matter_plastic_room.js lumpOf): подошвой она берёт самый частый уровень точек, и у кроны им выходила середина листьев — крона печаталась в тени собственного подножия.
// Грань без площади глубоко под землёй ставит меру на место: подошва — у земли
const sill = m => m.tri([0, -24, 0], [0, -24, 0], [0, -24, 0], T(0.5));
// ── БОРДЮР ── бутылки вкопаны горлышком вниз: наружу смотрят донца, а донце у такой бутылки — цветок о пяти лепестках. Белая, зелёная, белая, бурая — что выпито, из того и круг
const RIM = 36;
function sole(m, r, h, o, d) { const O = [0, h - 0.3, 0], B = q => [q[0], -0.7, q[2]]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = TAU / 10, F0 = P3(a, r, h - 0.34), V0 = P3(a - b, r * 0.97, h - 0.46), V1 = P3(a + b, r * 0.97, h - 0.46), F = P3(a, r * 0.6, h); m.quad(B(V0), B(F0), F0, V0, o); m.quad(B(F0), B(V1), V1, F0, o); m.tri(V0, F0, F, o); m.tri(F0, V1, F, o); m.tri(V0, F, O, d); m.tri(F, V1, O, d); } }
function rimOf(m, g, mine) {
  for (let i = 0; i < RIM; i++) { if (!mine(i % 4)) continue; const a = i / RIM * TAU, x = Math.sin(a) * PALM.BED, z = Math.cos(a) * PALM.BED, id = m.id(); m.push().move(x, g(x, z), z).rotX((roll(i, 5) - 0.5) * 0.16).rotZ((roll(i, 7) - 0.5) * 0.16).rotY(roll(i, 9) * TAU); sole(m, 0.96, 1.9 + 0.6 * roll(i, 3), { ...T(0.9), id }, { ...T(0.2), id }); m.pop(); }
}
export function buildRing(m, g) { rimOf(m, g, k => k % 2 === 0); return m; }

// ── СТВОЛ ── бурые бутылки без донца, горлышком вниз: каждая вложена в прежнюю, край надрезан зубцами и отогнут. Внизу — самые большие
export function buildTrunk(m, g) {
  const { N } = PALM, hs = Array.from({ length: N }, (_, i) => mix(1.12, 0.88, i / (N - 1))), all = hs.reduce((a, b) => a + b, 0); let s = 0;
  for (let i = 0; i < N; i++) {
    const u = s / all, h = (PALM.H - PALM.FOOT) * hs[i] / all, r = mix(1.36, 0.8, Math.pow(i / (N - 1), 0.62)), K = i < 5 ? 9 : i < 9 ? 7 : 6, id = m.id(); s += hs[i];
    m.push().move(...axis(u)); toAxis(m, axisDir(u)).rotY(i * 1.3 + roll(i, 2));
    const body = { ...T(0.62), id, smooth: true }, neck = { ...T(0.14), id, smooth: true };
    m.lathe([[r * 0.66, -0.3], [r, 0.62]], K, { ...body, tone: 0.42 }); m.lathe([[r, 0.62], [r * 0.84, 1.12], [r, 1.62]], K, neck); m.lathe([[r, 1.62], [r * 1.03, h - 0.2]], K, body);
    const n = 7, y = h - 0.2, w = Math.PI / n * 0.9; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, q = 0.86 + 0.3 * roll(k, i + 5), b = a + (roll(k, i + 9) - 0.5) * 0.16, o = { ...T(0.92), id: m.id() }, L = P3(a - w, r * 1.03, y), R = P3(a + w, r * 1.03, y), l = P3(b - w * 0.6, r * (1 + 0.52 * q), y + 0.8 * q), t = P3(b + w * 0.6, r * (1 + 0.52 * q), y + 0.8 * q); m.quad(L, R, t, l, o); m.tri(l, t, P3(b, r * (1 + 1.12 * q), y + 0.9 * q), o); }
    m.pop();
  }
  sill(m); rimOf(m, g, k => k === 3); return m;
}
// ── ЛИСТЬЯ ── на верхушке — зелёная бутылка горлышком вверх; из горлышка веером выходят проволоки, на каждую горлышками к стволу нанизаны бутылки, распущенные на полоски
// куда, насколько вверх, длина, куда смотрит конец
export const LEAF = [[56, 21, 76], [24, 22, 80], [46, 23, 78], [14, 20, 84], [58, 20.5, 74], [20, 22.5, 82], [44, 22, 78], [12, 20.5, 86]].map(([up, L, down], i) => ({ i, a: (i * 45 + 12 + (roll(i, 3) - 0.5) * 12) * RAD, up: up * RAD, down: down * RAD, L }));
const HUB = 2.3, FROM = 1.5, STEP = 2.62;
// проволока листа: из горлышка вверх и наружу, дальше клонится сама
function rib(q) { const n = 28, p0 = axis(1), P = [[p0[0], p0[1] + HUB, p0[2]]], ds = q.L / n; for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, th = q.up - (q.up + q.down) * Math.pow(s, 1.05), p = P[k]; P.push([p[0] + Math.sin(q.a) * Math.cos(th) * ds, p[1] + Math.sin(th) * ds, p[2] + Math.cos(q.a) * Math.cos(th) * ds]); } return P; }
const at = (P, L, s) => { const f = cl(s / L, 0, 0.9999) * (P.length - 1), k = Math.floor(f), v = f - k; return [add(P[k], add(P[k + 1], P[k], -1), v), unit(add(P[k + 1], P[k], -1))]; };
export function buildLeaves(m, g) {
  { const p = axis(1), id = m.id(); m.push().move(...p); toAxis(m, axisDir(1)).lathe([[0.86, -0.3], [0.86, 0.8], [0.62, 1.4], [0.3, 1.8], [0.28, 2.1]], 6, { ...T(0.8), id, smooth: true }).lathe([[0.4, 2.08], [0.4, 2.22], [0.29, 2.24], [0.29, 2.6]], 6, { ...T(0.95), id: m.id(), smooth: true }); m.pop(); }
  for (const q of LEAF) {
    const P = rib(q), n = Math.floor((q.L - FROM - 1.2) / STEP);
    for (let j = 0; j < n; j++) {
      const [p, t] = at(P, q.L, FROM + j * STEP), k = mix(1.06, 0.64, j / (n - 1)), h = unit(cross([0, 1, 0], t)), up = cross(t, h), id = m.id(), S = j < 4 ? 8 : 7, seed = j + q.i * 9, side = a => add(h.map(v => v * Math.sin(a)), up, Math.cos(a));
      const ring = (d, rr) => Array.from({ length: 5 }, (_, c) => add(add(p, t, d * k), side(c / 5 * TAU), rr * k)), belt = (A, B, o) => { for (let c = 0; c < 5; c++) m.quad(A[c], A[(c + 1) % 5], B[(c + 1) % 5], B[c], o); };
      const R1 = ring(0.5, 0.29), R3 = ring(1.5, 0.8); belt(ring(0, 0.27), R1, { ...T(0.95), id }); if (j < 4) { const R2 = ring(0.9, 0.62); belt(R1, R2, { ...T(0.7), id }); belt(R2, R3, { ...T(0.85), id }); } else belt(R1, R3, { ...T(0.8), id });
      for (let c = 0; c < S; c++) {
        const a = (c + 0.5 + (roll(c, seed) - 0.5) * 0.4) / S * TAU, rad = side(a), w = add(h.map(v => v * Math.cos(a)), up, -Math.sin(a)), len = 3.05 * k * (0.84 + 0.3 * roll(c, seed + 7)), sg = (40 + 16 * roll(c, seed + 31)) * RAD, W = 0.31 * k, root = add(add(p, t, 1.45 * k), rad, 0.8 * k), dir = add(t.map(v => v * Math.cos(sg)), rad, Math.sin(sg)), pt = v => add(add(root, dir, len * v), [0, -1, 0], len * 0.44 * v * v), mid = pt(0.55), tip = pt(1), o = { ...T(Math.cos(a) < -0.35 ? 0.22 : 0.62 + 0.3 * roll(c, seed + 3)), id };
        m.quad(add(root, w, -W), add(root, w, W), add(mid, w, W * 0.92), add(mid, w, -W * 0.92), o); m.tri(add(mid, w, -W * 0.92), add(mid, w, W * 0.92), add(tip, w, W * 0.4), o);
      }
    }
  }
  sill(m); rimOf(m, g, k => k === 1); return m;
}
// ── ДВОР ── подметённая земля, забор, калитка, дорожка к дороге; политое — чёрное
const DRY = { tone: 0.62, code: C.GROUND, emis: 0.03 }, WET = { tone: 0, code: C.GROUND, emis: 0.003 };
const dome = r => (r < PALM.BED ? 0.42 + 1.05 * (1 - (r / PALM.BED) ** 2) : 0.42);
// докуда мокро: по кругу неровно, у носика лейки — лужей, под уклон, к югу, вода ушла языком
export const CAN = -1.67;
const LIP = [8.16, 5.75];                                                                   // край сетки: сколько вперёд от середины лейки и какой высоты
// стоит боком к дороге: носик, ручка — лейку узнают по ним; h — куда носик, wet — против какого места бордюра она льёт
const canAt = () => { const a = CAN, x = Math.sin(a) * 15.6, z = Math.cos(a) * 15.6, h = Math.atan2(-z, -x) - 0.66, px = x + Math.cos(h) * LIP[0], pz = z + Math.sin(h) * LIP[0]; return { x, z, h, px, pz, wet: Math.atan2(px, pz) }; };
const bump = (a, b, w) => { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)); return Math.exp(-((d / w) ** 2)); };
const wetTo = (a, ca) => 12.9 + 0.5 * Math.sin(a * 5 + 1) + 0.45 * Math.sin(a * 11 + 2) + 2 * bump(a, ca, 0.26) + 4.4 * bump(a, 0.4, 0.2) + 1.4 * bump(a, 0.86, 0.13);
// штакетина: x — поперёк, низ на земле; верх — уголком
function picket(m, w, h, o) { const t = 0.2, F = z => [[-w, -0.6, z], [w, -0.6, z], [w, h - w, z], [0, h, z], [-w, h - w, z]], A = F(t), B = F(-t); m.poly(A, o); m.poly(B.slice().reverse(), o); for (const k of [2, 3]) m.quad(A[k + 1], A[k], B[k], B[k + 1], { ...o, tone: o.tone * 1.3 }); }
const bar = (m, a, b, w, h, o) => { const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d) || 1, n = [-d[1] / l * w, d[0] / l * w], q = (p, s, y) => [p[0] + n[0] * s, p[1] + y, p[2] + n[1] * s]; m.quad(q(a, 1, -h), q(b, 1, -h), q(b, 1, h), q(a, 1, h), o); m.quad(q(b, -1, -h), q(a, -1, -h), q(a, -1, h), q(b, -1, h), o); m.quad(q(a, 1, h), q(b, 1, h), q(b, -1, h), q(a, -1, h), o); };
function fence(m, g, a, b, s, lean = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.65), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), R = u => { const x = mix(a[0], b[0], u), z = mix(a[1], b[1], u); return [x, g(x, z), z]; }, id = m.id();
  for (const y of [2, 5.1]) for (let k = 0; k < 2; k++) { const p = R(k / 2), q = R((k + 1) / 2); p[1] += y + (roll(k, s + y) - 0.5) * 0.5; q[1] += y + (roll(k + 1, s + y) - 0.5) * 0.5; bar(m, p, q, 0.22, 0.42, { ...T(0.3), id }); }
  for (let k = 0; k < n; k++) { if (roll(k, s + 7) < 0.045) continue; const u = (k + 0.5) / n, [x, y, z] = R(u); m.push().move(x, y, z).rotY(yaw).move(0, 0, 0.45).rotX(lean).rotZ((roll(k, s) - 0.5) * (roll(k, s + 9) > 0.86 ? 0.5 : 0.14)); picket(m, 0.62 + 0.16 * roll(k, s + 1), YARD.H + (roll(k, s + 2) - 0.5) * 1.7, { ...T(0.3 + 0.24 * roll(k, s + 3)), id: m.id() }); m.pop(); }
}
const post = (m, g, x, z, h, s) => { m.push().move(x, g(x, z), z).rotZ((roll(s, 1) - 0.5) * 0.12).rotX((roll(s, 2) - 0.5) * 0.12); m.box(-0.75, -1, -0.75, 0.75, h, 0.75, { ...T(0.36), id: m.id(), skip: 'd' }); m.pop(); };
// дорожка: от калитки к дороге; капли — с дороги, от калитки до лейки
const LANE = spline([[-20, -8.6, 3.4], [-25, -9.3, 2.7], [-32, -12, 2.6], [-39.5, -18.6, 2.3], [-45, -26, 1.9], [-50, -34, 0.3]], 3);
const TRAIL = [[118, -57], [86, -56], [50, -47], [16, -38], [-16, -35.6], [-38, -31], [-42, -23.5], [-34, -13], [-24.5, -9.3]];
const along = (P, step) => { const out = []; let left = 0; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = left; while (s < d) { const u = s / d; out.push([mix(a[0], b[0], u), mix(a[1], b[1], u)]); s += step(out.length); } left = s - d; } return out; };
const spot = (m, g, x, z, r, s, y, o) => { const Q = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU + s, q = r * (0.75 + 0.5 * roll(k, s)); const X = x + Math.sin(a) * q * 1.25, Z = z + Math.cos(a) * q; return [X, g(X, Z) + y, Z]; }); m.poly(Q, o); };
// подметённая земля двора и дорожка
function sand(m, g, o, up) {
  const { X0, X1, Z0, Z1 } = YARD, nx = 7, nz = 6, P = (i, j) => { const x = mix(X0 + 0.6, X1 - 0.6, i / nx), z = mix(Z0 + 0.6, Z1 - 0.6, j / nz); return [x, g(x, z) + up, z]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), o);
  const W = LANE.map((p, k) => { const a = LANE[Math.max(0, k - 1)], b = LANE[Math.min(LANE.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = p[2] * (0.88 + 0.28 * roll(k, 3)), n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; return [1, -1].map(s => { const x = p[0] + n[0] * s, z = p[1] + n[1] * s; return [x, g(x, z) + up + 0.02, z]; }); }); for (let k = 0; k + 1 < W.length; k++) m.quad(W[k][0], W[k][1], W[k + 1][1], W[k + 1][0], o);
}
export function buildYard(m, g, o = {}) {
  const { X0, X1, Z0, Z1, G0, G1 } = YARD, can = canAt();
  sand(m, g, { ...DRY, id: m.id() }, 0.28);
  // мокрое
  { const id = m.id(), w = { ...WET, id }, P = (r, a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, g(x, z) + dome(r), z]; }, belt = (L, A, B) => L.forEach((a, k) => { const b = L[(k + 1) % L.length] + (k + 1 < L.length ? 0 : TAU); m.quad(P(A(a), a), P(B(a), a), P(B(b), b), P(A(b), b), w); }), even = Array.from({ length: 16 }, (_, k) => k / 16 * TAU), edge = [...Array.from({ length: 46 }, (_, k) => k / 46 * TAU), ...[0.24, 0.31, 0.42, 0.48, 0.6, 0.66, 0.82, 0.88], ...[-0.34, -0.2, -0.07, 0.07, 0.2, 0.34].map(q => (can.wet + q + TAU) % TAU)].sort((a, b) => a - b);     // у языка и у лужи край нарезан чаще
    belt(even, () => 5.8, () => 9); belt(even, () => 9, () => 12.2); belt(edge, () => 11.8, a => wetTo(a, can.wet));
    const y = g(0, 0) + PALM.POT; m.poly(m.ring(14, y, 6), w);
    for (const [x, z] of along([...TRAIL, [can.x - 3.6, can.z - 2]], k => 2.4 + 3.4 * roll(k, 17))) { const s = Math.round(x * 7 + z * 3); spot(m, g, x + (roll(s, 1) - 0.5) * 2, z + (roll(s, 2) - 0.5) * 2, 0.3 + 0.35 * roll(s, 3) ** 2, s, 0.42, w); }
    for (let k = 0; k < 26; k++) { const a = can.wet - 0.1 + (roll(k, 51) - 0.5) * 1.3, r = 13.6 + 4.6 * roll(k, 53) ** 1.4; spot(m, g, Math.sin(a) * r, Math.cos(a) * r, 0.16 + 0.42 * roll(k, 55) ** 2, k, 0.42, w); } }
  m.push().move(0, g(0, 0), 0); tire(m, 0.05, T(0.96, { emis: 0.18 }), BONE); m.pop();                       // побелка: и ночью светлая
  // забор и калитка
  fence(m, g, [X0, Z0], [X1, Z0], 11, -0.05); fence(m, g, [X1, Z0], [X1, Z1], 23, -0.09); fence(m, g, [X1, Z1], [X0, Z1], 37, 0.02); fence(m, g, [X0, Z1], [X0, G1], 41, -0.04); fence(m, g, [X0, G0], [X0, Z0], 53, -0.04);
  post(m, g, X0, Z0, YARD.H + 1, 1); post(m, g, X1, Z0, YARD.H + 0.6, 2); post(m, g, X1, Z1, YARD.H + 0.8, 3); post(m, g, X0, Z1, YARD.H + 0.4, 4); post(m, g, X0, G0, YARD.H + 1.4, 5); post(m, g, X0, G1, YARD.H + 1.7, 6);
  { const L = G1 - G0 - 1.6, y = g(X0, G1); m.push().move(X0 - 0.6, y + 0.7, G1 - 0.2).rotY(Math.PI / 2 + YARD.OPEN).rotZ(-0.045); const id = m.id(); for (const h of [1.6, 5]) m.box(0.2, h - 0.42, -0.25, L, h + 0.42, 0.2, { ...T(0.3), id }); m.push().move(0.4, 1.6, -0.45).rotZ(Math.atan2(3.4, L - 0.8)); m.box(0, -0.35, -0.2, Math.hypot(3.4, L - 0.8), 0.35, 0.1, { ...T(0.26), id: m.id() }); m.pop(); for (let k = 0; k < 5; k++) { m.push().move(1 + k * (L - 1.6) / 4, 0.4, 0.4).rotZ((roll(k, 61) - 0.5) * 0.06); picket(m, 0.72, YARD.H - 0.8 + (roll(k, 62) - 0.5), { ...T(k === 3 ? 0.9 : 0.34 + 0.2 * roll(k, 63)), id: m.id() }); m.pop(); } m.pop(); }
  return m;
}

// ── ЖЕЛЕЗО И РЕЗИНА ── шина, лейка, проволока
const SIDE = [[0.4, 0.1], [1.2, 0.3], [2.3, 0.1], [2.9, -0.35]], wall = y => { let k = 0; while (k < 2 && y > SIDE[k + 1][0]) k++; const [y0, r0] = SIDE[k], [y1, r1] = SIDE[k + 1]; return PALM.TIRE + mix(r0, r1, (y - y0) / (y1 - y0)); };
// шина лежит, вкопана наполовину; боковину надрезали зубцами и отогнули. up — кожица поверх (побелка)
function tire(m, up, body, tooth) {
  const n = 13, w = Math.PI / n, q = { ...tooth, id: m.id() }; m.lathe(SIDE.slice(up ? 1 : 0).map(([y, r]) => [PALM.TIRE + r + up, y]), 20, { ...body, id: m.id(), smooth: true });
  for (const e of up ? [1, -1] : [0]) for (let k = 0; k < n; k++) { const a = k / n * TAU, r = PALM.TIRE - 0.35 + e * up; m.tri(P3(a - w, r, 2.9), P3(a + w, r, 2.9), P3(a + (roll(k, 71) - 0.5) * 0.1, r + 0.8 + 0.25 * roll(k, 73), 4.8 + 0.5 * roll(k, 72)), q); }
}
// жесть: и в темноте светлее дерева
export function canForm(m) {
  const K = 14, tin = k => T(k, { id: m.id(), emis: 0.2 }), rim = { ...BONE, id: m.id() }, R = P => P.map(([r, y]) => m.ring(K, y, r)), ring = { hatch: 'along' };
  m.loft(R([[1.9, 0], [1.9, 0.45], [1.8, 0.55], [1.8, 2.05]]), { ...tin(0.97), ...ring }); m.loft(R([[1.8, 2.05], [1.91, 2.22], [1.8, 2.4], [1.8, 3.95]]), { ...tin(0.97), ...ring }); m.lathe([[1.8, 3.95], [1.95, 4], [1.95, 4.22]], K, { ...rim, smooth: true });
  m.poly(m.ring(K, 3.2, 1.79), { ...NIGHT, id: m.id() }); m.poly(m.ring(K, 4.12, 1.86).filter(q => q[0] > -0.1), tin(0.7));                                                       // нутро; спереди верх наполовину закрыт
  m.tube([[1.5, 0.75, 0], [3.5, 2.6, 0], [5.3, 4.9, 0]], u => 0.62 - 0.3 * u, 8, { ...tin(0.9), hatch: 'along' });
  m.push().move(5.2, 4.75, 0).rotZ(-0.98); m.lathe([[0.32, 0], [1.05, 1.05], [1.05, 1.25]], 12, { ...tin(0.86), smooth: true }); m.poly(m.ring(12, 1.25, 1.05), rim); { const id = m.id(); for (let k = 0; k < 9; k++) { const a = k / 8 * TAU, r = k === 8 ? 0 : 0.66; m.poly(m.ring(4, 1.29, 0.12).map(q => [q[0] + Math.sin(a) * r, q[1], q[2] + Math.cos(a) * r]), { ...NIGHT, id }); } } m.pop();
  m.tube([[3.7, 2.95, 0], [1.7, 3.8, 0]], 0.12, 4, tin(0.4)); m.tube([[1.5, 4.1, 0], [0.9, 5.7, 0], [-0.6, 6.4, 0], [-2.2, 5.8, 0], [-3.05, 4.2, 0], [-2.75, 2.3, 0], [-1.75, 1.2, 0]], 0.19, 5, tin(0.8));
}
const CK = 1.2;
const placeCan = (m, g, c) => m.push().move(c.x, g(c.x, c.z) + 0.3, c.z).rotY(-c.h).scale(CK);
export function buildIron(m, g, o = {}) {
  const y = g(0, 0), hot = !!o.hot; m.push().move(0, y, 0); tire(m, 0, T(0.1), T(0.12));
  { const d = { ...NIGHT, id: m.id() }, q = (a, yy) => P3(a, wall(yy) + 0.12, yy), n = 26; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const a = (k + (e > 0 ? 0.5 : 0)) / n * TAU, w = 0.034, y0 = e > 0 ? 1.68 : 1.05, y1 = e > 0 ? 2.26 : 1.6; m.quad(q(a - w - e * 0.05, y0), q(a + w - e * 0.05, y0), q(a + w + e * 0.05, y1), q(a - w + e * 0.05, y1), d); } } m.pop();       // протектор ёлочкой: побелка в канавки не легла
  placeCan(m, g, canAt()); canForm(m); m.pop();
  // проволока: до огня видна только у горлышка и на концах; после — одна она и стоит
  { const w = { ...T(hot ? 0.34 : 0.5), id: m.id() }; for (const q of LEAF) { const P = rib(q); if (hot) m.tube(P.slice(0, 27).filter((_, k) => k % 2 === 0), 0.15, 3, w); else { m.tube([P[0], at(P, q.L, FROM + 0.2)[0]], 0.12, 3, w); m.tube([at(P, q.L, FROM + (Math.floor((q.L - FROM - 1.2) / STEP) - 1) * STEP + 1.2)[0], P[26]], 0.12, 3, w); } }
    if (hot) m.tube(Array.from({ length: 9 }, (_, k) => axis(k / 8)).concat([add(axis(1), [0, HUB, 0])]), 0.3, 5, { ...T(0.3), id: m.id() }); }
  return m;
}

// ── ЖИВОЕ ── капля с лейки, блеск мокрого, вертушка, сухой шелест
// в мокром стоит шина, зубцами вниз: точка борта видна там, где её луч к глазу встречает землю, — обошёл пальму, и блеск обошёл вместе с тобой. Рябь рвёт его на ломти
function gleam(m, E, g, t) {
  const y0 = g(0, 0) + 1.15, H = E.y - y0, d = Math.hypot(E.x, E.z); if (d < PALM.BED + 2 || d > 220 || !(H > 3)) return;
  const id = m.id(), pale = e => ({ tone: 0, code: C.GROUND, emis: e, id }), spark = { ...BONE, id: m.id() }, R = PALM.TIRE, me = Math.atan2(E.x, E.z), n = 13;
  const mir = (a, r, y) => { const s = H / (H + y), b = a + 0.022 * Math.sin(t * 1.1 + y * 4.1) * Math.min(1, y); return [E.x + (Math.sin(b) * r - E.x) * s, E.z + (Math.cos(b) * r - E.z) * s]; };
  const lay = (o, ...Q) => { for (const q of Q) { const r = Math.hypot(...q); if (r > PALM.BED - 0.9 || r < R + 0.3) return; } m.poly(Q.map(([x, z]) => [x, g(x, z) + dome(Math.hypot(x, z)) + 0.07, z]), o); };
  for (let i = 0; i < 16; i++) { const a = me + ((i + 0.5) / 16 * 2 - 1) * 1.35, w = 1.35 / 16; for (const [p, q, e] of [[0.05, 0.8, 0.34], [0.95, 1.72, 0.27]]) lay(pale(e), mir(a - w, R + 0.25, p), mir(a + w, R + 0.25, p), mir(a + w, R + 0.25, q), mir(a - w, R + 0.25, q)); const j = i % 3; if (roll(i, 81) + 0.3 * Math.sin(t * 0.7 + i * 1.9) > 0.55) lay(spark, mir(a - w * 0.7, R + 0.25, 0.3 + j * 0.55), mir(a + w * 0.7, R + 0.25, 0.3 + j * 0.55), mir(a + w * 0.7, R + 0.25, 0.42 + j * 0.55), mir(a - w * 0.7, R + 0.25, 0.42 + j * 0.55)); }
  for (let k = 0; k < 64; k++) { const c = Math.cos(roll(k, 82) * TAU - me * 3 + 0.5 * Math.sin(t * 0.5 + k)); if (c < 0.9) continue; const a = me + (roll(k, 83) - 0.5) * 2.6, r = 7 + 4 * roll(k, 84), x = Math.sin(a) * r, z = Math.cos(a) * r, w = (0.12 + 0.3 * roll(k, 85)) * smooth((c - 0.9) * 14), ux = Math.cos(me) * w, uz = -Math.sin(me) * w, vx = Math.sin(me) * 0.07, vz = Math.cos(me) * 0.07; lay(spark, [x - ux, z - uz], [x + vx, z + vz], [x + ux, z + uz], [x - vx, z - vz]); }   // влага искрит: у каждой точки своя сторона
  for (let k = 0; k < n; k++) { const a = k / n * TAU, w = Math.PI / n; if (Math.cos(a - me) < 0.25) continue; for (const [p, q, e] of [[0, 0.3, 0.24], [0.38, 0.62, 0.2], [0.7, 0.96, 0.16]]) { const at = (e, v) => mir(a + e * w * (1 - v), mix(R - 0.35, R + 0.55, v), mix(1.75, 3.85, v)); lay(pale(e), at(-1, p), at(1, p), at(1, q), at(-1, q)); } }
}
// капля: набухает на краю сетки и падает; кто поставил лейку, ушёл только что
const DRIP = 4.3;
function drip(m, E, g, t, mem) {
  const c = canAt(), x = c.px, z = c.pz, y1 = g(c.x, c.z) + LIP[1], y0 = g(x, z) + dome(Math.hypot(x, z)) + 0.08, n = Math.floor(t / DRIP), u = t - n * DRIP - 3.2 * (0.5 + 0.5 * roll(n, 91)), fall = Math.sqrt(2 * (y1 - y0) / 140), o = { ...BONE, id: m.id() };
  if (mem.drop === undefined) mem.drop = n - 1; const drop = (y, r, l) => m.push().move(x, y, z).lathe([[0, -r], [r, 0], [r * 0.55, r * 0.9 * l], [0, r * 2.2 * l]], 5, o).pop();
  if (u < 0) drop(y1 - 0.2, 0.06 + 0.18 * smooth(1 + u / 2), 1); else if (u < fall) drop(y1 - 0.2 - 70 * u * u, 0.24, 1.6);
  else { if (mem.drop < n) { mem.drop = n; sound(E, 'пальма-капля', SND.drop, x, z, { R: 90, lv: 0.05, rate: 0.9 + 0.3 * roll(n, 93) }); }
    const v = (u - fall) / 0.7; if (v < 1) for (const q of [v, v - 0.3]) if (q > 0) { const r = 0.2 + 1.7 * smooth(q), w = 0.14 * (1 - q); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU, P = (s, e) => [x + Math.sin(s) * e, y0, z + Math.cos(s) * e]; m.quad(P(a, r - w), P(a, r), P(b, r), P(b, r - w), o); } } }
}
// вертушка: бутылка с отогнутыми окнами на пруте, на угловом столбе — их ставят на грядках, чтобы трещала
let spinner = null; function spinForm() {
  const m = spinner = new Mesh(), id = m.id(), o = { ...T(0.95), id, emis: 0.3, smooth: true }; m.lathe([[0.27, 0], [0.27, 0.5], [0.82, 1.45], [0.82, 1.6]], 8, o); m.lathe([[0.82, 3.7], [0.82, 4.3], [0.5, 4.65], [0, 4.45]], 8, o);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, e = TAU / 9, b = a + e, Q = (s, y) => P3(s, 0.82, y); m.quad(Q(a, 1.6), Q(b, 1.6), Q(b, 3.7), Q(a, 3.7), o); const F = [Math.sin(b + 0.75) * 1.15, Math.cos(b + 0.75) * 1.15], f = (y, q) => { const p = Q(b, y); return [p[0] + F[0] * q, y, p[2] + F[1] * q]; }; m.quad(f(1.65, 0), f(1.75, 1), f(3.55, 1), f(3.65, 0), { ...(k % 2 ? NIGHT : BONE), id: m.id() }); }
  return m;
}
// листья не шумят, а трещат: полоски сухо щёлкают друг о друга, вразнобой; капля — тихо, в мокрую землю
const SND = { leaf: [0, 1, 2, 3].map(i => { const l = 0.16 + 0.07 * i; return [l * 1.3 + 0.12, b => b.grit(1, 16 + 9 * i, 1900, 7600, 0.9, l, 0, u => u ** (0.7 + 0.2 * i)).hiss(0.22, 2600, 9000, l, 0, 0.3, 1.1, 260).grit(0.6, 7, 1300, 4200, 1.6, l * 1.3, 0.03)]; }), drop: [0.16, b => b.drops(1, 2, 900, 1700, 0.02, 0.002).hit(0.5, [[190, 1, 0.016], [420, 0.5, 0.008]], 3)], tick: [0.09, b => b.hit(1, [[640, 0.5, 0.012], [1480, 0.8, 0.008], [2900, 0.6, 0.005], [4700, 0.3, 0.003]], 0.7).grit(0.3, 4, 2200, 6000, 0.7, 0.03, 0.004)] };
export const SOUNDS = [...SND.leaf.map((q, i) => ['лист ' + i, q]), ['капля', SND.drop], ['вертушка', SND.tick]];
export function livePalm(m, tk, E, g, mem) {
  const t = tk / 60, w = cl((E.wind || 0) * 1.5), slow = E.calm ? 0.3 : 1, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; const d = Math.hypot(E.x, E.z);
  if (d < 1200) { const x = YARD.X1, z = YARD.Z0, y = g(x, z) + YARD.H + 0.5; const was = Math.floor((mem.spin || 0) / TAU); mem.spin = (mem.spin || 0) + dt * slow * (0.5 + 13 * w * (0.7 + 0.3 * Math.sin(t * 0.9))); if (Math.floor(mem.spin / TAU) > was && w > 0.08) sound(E, 'пальма-вертушка', SND.tick, x, z, { R: 110, lv: 0.016 + 0.018 * w, rate: 0.9 + 0.2 * roll(was, 94) }); m.tube([[x, y, z], [x + 0.1, y + 1.7, z]], 0.13, 3, { ...NIGHT, id: m.id() }); m.push().move(x + 0.1, y + 1.2, z).rotZ(0.03 * Math.sin(mem.spin)).rotY(mem.spin).stamp(spinner || spinForm()).pop(); }
  // свет у литого — по датчику (matter_plastic_room.js): подошёл и шевелишься — горит, встал — гаснет. Земле вокруг он светит, а форме почти нет: двору — своим светом, той же мерой, иначе ночью сухое не отличить от политого
  const dark = E.sky ? E.sky.moon || 0 : 0; if (dark > 0 && d < 700) {
    // повернул голову на три градуса — датчик снова видит человека (matter_plastic_room.js SENSE.TURN): и двор тоже, иначе вокруг светло, а подметённое чернеет ямой (проверка 30.12)
    const fx = E.fx || 0, fz = E.fz || 0, F = [fx, fz, Math.sqrt(Math.max(0, 1 - fx * fx - fz * fz))]; if (!mem.aim || F[0] * mem.aim[0] + F[1] * mem.aim[1] + F[2] * mem.aim[2] < Math.cos(3 * Math.PI / 180)) { mem.aim = F; mem.turn = t; }
    const still = Math.min(E.still || 0, t - mem.turn), want = d > 262 ? 0 : still < 5 ? 1 : still < 8 ? 0.5 : E.calm ? 0.35 : 0; mem.lamp = mem.lamp === undefined ? want : mem.lamp + cl(want - mem.lamp, -dt / 1.5, dt / 0.6);
    const e = DRY.emis + Math.round(dark * (0.01 + 0.37 * mem.lamp) * 50) / 50; if (mem.lit !== e) { mem.lit = e; mem.sand = (mem.sand || new Mesh()).clear(); sand(mem.sand, g, { ...DRY, emis: e, id: 1 }, 0.31); } m.stamp(mem.sand);
  }
  if (d < 260) { drip(m, E, g, t, mem); gleam(m, E, g, t); }
  if (mem.next === undefined) mem.next = t + 1; if (t > mem.next) { const n = Math.floor(t * 7), a = roll(n, 95) * TAU; mem.next = t + mix(2.8, 0.32, w) * (0.45 + roll(n, 96)); if (w > 0.05) sound(E, 'пальма-лист' + (n % 4), SND.leaf[n % 4], Math.sin(a) * 14, Math.cos(a) * 14, { R: 190, lv: 0.022 + 0.05 * w * (0.5 + roll(n, 97)), rate: 0.85 + 0.35 * roll(n, 98) }); }
}

// упоры: забор, клумба и углы за ней; в калитку входят — до лейки. Полотно калитки — кругами по тому, как распахнуто
const { X0, X1, Z0, Z1, G0, G1, OPEN } = YARD, GATE_FEET = [0.25, 0.6, 0.95].map(u => [+(X0 - 0.6 - Math.sin(OPEN) * 10.6 * u).toFixed(1), +(G1 - 0.2 - Math.cos(OPEN) * 10.6 * u).toFixed(1), 2.2]);
const YARD_FEET = [[0, 0, 13.2], [X0 - 2, X1 + 2, Z0 - 2, Z0 + 1.8], [X1 - 1.9, X1 + 2, Z0 - 2, Z1 + 2], [X0 - 2, X1 + 2, Z1 - 1.8, Z1 + 2], [X0 - 2, X0 + 1.8, G1 - 1, Z1 + 2], [X0 - 2, X0 + 1.8, Z0 - 2, G0 + 1], [-8, X1, Z0, -10], [-8, X1, 10, Z1], ...GATE_FEET];
const CAN_FEET = (c => [+c.x.toFixed(1), +c.z.toFixed(1), 2.8])(canAt());
export const ROWS = [
  ['path_palm', PALM.AT, {}, buildYard, 1, [0, 0], YARD_FEET, [-54, 32, -28, 32], { live: livePalm, lives: [livePalm], view: [120, 24], clears: [[28, 52, 8, 46]] }],
  ['path_palm_iron', PALM.AT, { stone: true, of: 'path_palm' }, buildIron, 1, [0, 0], [[0, 0, PALM.TIRE + 1.6], CAN_FEET], null, {}],
  ['path_palm_trunk', PALM.AT, { of: 'path_palm' }, buildTrunk, 1, [0, 0], [], null, { cast: 6 }],
  ['path_palm_leaf', PALM.AT, { of: 'path_palm' }, buildLeaves, 1, [0, 0], [], null, { cast: 2 }],
  ['path_palm_ring', PALM.AT, { of: 'path_palm' }, buildRing, 1, [0, 0], [], null, { cast: 0 }],
];
export const KEYS = [];
