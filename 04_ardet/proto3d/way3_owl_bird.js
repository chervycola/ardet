// ═══════════════════════════════════════
// СОВА — птица для глобуса (way3_owl.js): сидит, растянута, собирается, летит. Оси: +y — вверх, +z — куда смотрит; ноль сидящей — середина шара, летящей — середина тела.
//   Перо записано дважды: как лежит на шаре и как на птице. Между ними — доля s: 0 — натянута, 1 — подобралась. Перьев в обоих случаях одни и те же: на птице они в три слоя, на шаре их не хватает.
//   На шаре каждое — в своей клетке сетки, стержень вдоль меридиана, а тёмные полосы приходятся ровно на широты: линия сетки входит в перо и становится его рисунком.
//   Полосы у крыльев и спины, на груди — чёрная черта по стержню: так у филина и ушастой совы. Лицо — два поля и светлые брови углом; строгое оно всегда, что бы с ней ни делали.
// Чистый модуль (test/way3_owl.mjs).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll } from './roadkit.js';
export const TAU = Math.PI * 2, DEG = Math.PI / 180, STEP = 15 * DEG;
export const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
// R — шар, TILT — наклон его оси, PERCH — верх латунного меридиана над серединой шара: на нём она сидит, когда она птица
export const R = 9.6, TILT = 23.5 * DEG, PERCH = R + 1.05;
// точка от середины шара: r — даль, a — от полюса, b — по кругу (0 — к дороге)
export const sph = (r, a, b) => { const s = Math.sin(a) * r; return [s * Math.sin(b), Math.cos(a) * r, s * Math.cos(b)]; };
// докуда шар открыт: край деревянного кольца, если смотреть от наклонного полюса
const rimAt = b => Math.PI / 2 - Math.atan(Math.sin(b) * Math.tan(TILT));

// ── ТЕЛО ПТИЦЫ ── от шеи вниз: [над серединой шара, грудь, бок, спина]. Меры — живого филина: голова — треть роста, плечи шире головы; грудь круглится, а спина идёт до хвоста почти прямо, и сбоку это птица, а не кувшин
const TRUNK = [[21, 3, 2.9, 1.7], [19.4, 4.1, 4.5, 3.3], [17.2, 4.8, 5.5, 4.7], [14.9, 4.8, 5.4, 5.4], [12.9, 3.9, 4.7, 5.8], [11.4, 2.2, 3.6, 5.9]];
// u — доля от шеи, b — по кругу (0 — грудь)
const girth = (u, b) => { const f = cl(u, 0, 1) * 5, i = Math.min(4, Math.floor(f)), q = f - i, c = Math.cos(b), c2 = c * c, R = j => { const [, f0, s0, b0] = TRUNK[j]; return (c > 0 ? f0 : b0) * c2 + s0 * (1 - c2); }, over = Math.max(0, u - 1); return [mix(TRUNK[i][0], TRUNK[i + 1][0], q) - over * 7.5, mix(R(i), R(i + 1), q) + over]; };
const polar = (y, r) => [Math.hypot(y, r), Math.atan2(r, y)], onTrunk = (u, b, e = 0) => { const [y, r] = girth(u, b); return polar(y, r + e); };
// ── ПЕРЬЯ ── ряды по кругу; x — градусов от груди. На шаре: [корень, конец — градусы от полюса, полуширина]; на птице: [корень, конец — доли тела от шеи, насколько отстаёт]
const FRONT = [[13, 26, 0.95, 0, 0.27], [21, 35, 1.05, 0.12, 0.4], [30, 46, 1.1, 0.25, 0.54], [41, 57, 1.1, 0.39, 0.69], [53, 69, 1.04, 0.53, 0.84], [68, 84, 0.95, 0.67, 1]];
const SIDE = [[13, 27, 1, 0, 0.28], [22, 38, 1.08, 0.11, 0.42], [32, 50, 1.12, 0.24, 0.58], [43, 93, 0.98, 0.37, 1.16]], BACK = [[13, 27, 1, 0, 0.28], [23, 39, 1.05, 0.12, 0.42], [34, 51, 1.05, 0.26, 0.57], [46, 64, 1, 0.41, 0.74], [60, 77, 0.95, 0.56, 0.9], [75, 89, 0.85, 0.7, 1.02]], TAIL = [[13, 27, 1, 0, 0.28], [23, 39, 1.05, 0.12, 0.44], [34, 51, 1.05, 0.28, 0.62], [47, 96, 0.98, 0.55, 1]];
const rowsAt = x => (x < 50 ? FRONT : x < 132 ? SIDE : x < 158 ? BACK : TAIL);
export const PLUMES = (() => { const L = []; for (let c = 0; c < 24; c++) {
  const b = (c + 0.5) * STEP, x = Math.abs(((c + 0.5) * 15 + 180) % 360 - 180), side = Math.sin(b) < 0 ? -1 : 1, k = Math.min(92 * DEG, rimAt(b) - 4.5 * DEG) / 92, rib = 0.95 * Math.exp(-(((x - 90) / 9) ** 2)), rows = rowsAt(x);
  rows.forEach(([p, q, w, u0, u1], r) => {
    const long = q > 90, wing = x > 50, a0 = p * k, a1 = (q + (long ? 4 : 2) * (roll(c, r + 40) - 0.5)) * k, n = r / (rows.length - 1), e = long ? 0.5 : 0.12 + 0.05 * (r % 2);
    // на птице: маховые от плеча сходятся назад, концами на хвост, поверх них кроющие; хвост ниже насеста; нижние перья груди расходятся на бока и прикрывают ноги
    const tail = long && x > 158, prim = long && !tail, w1 = prim ? (x - 52) / 75 : 0, over = wing && !long && x < 132 ? 0.42 : 0, bb = wing ? b : b + side * x * DEG * 0.3 * n, turn = prim ? side * mix(62, 22, w1) * DEG : 0;
    const on = tail ? [onTrunk(0.6, b, 0.3), polar(6.9, 7.5)] : prim ? [onTrunk(0.4 + 0.05 * w1, b, 0.28), polar(mix(10, 8.4, w1), mix(5.3, 6.9, w1))] : x > 150 && r === rows.length - 1 ? [onTrunk(u0, b, 0.3), polar(8.9, 6.9)] : [onTrunk(u0, bb, e * 0.5 + over), onTrunk(u1 + 0.2 * over, bb, e + over)];
    // полосы: на широтах толще, у крыла и между ними
    const J = [0, 0.16, 0.34, wing ? 0.8 : 0.7, 0.9, 1], bars = [], bar = (a, h) => { const u = (a - a0) / (a1 - a0), d = h / (a1 - a0); if (u - d > 0.02 && u + d < 0.95) { bars.push([u - d, u + d]); J.push(u - d, u + d); } }; for (let i = Math.ceil(a0 / STEP); i * STEP < a1; i++) bar(i * STEP, wing ? 0.033 : 0.02); if (wing) for (let i = Math.ceil(a0 / STEP - 0.5); (i + 0.5) * STEP < a1; i++) bar((i + 0.5) * STEP, 0.02);
    J.sort((y, z) => y - z); const U = J.filter((u, i) => !i || u - J[i - 1] > 1e-3), dark = U.map((u, i) => i > 0 && bars.some(([y, z]) => (u + U[i - 1]) / 2 > y && (u + U[i - 1]) / 2 < z));
    L.push({ c, r, n, b, wing, long, w, U, dark, flat: [R + 0.14 + rib, a0, R + 0.44 + rib, a1], bird: [...on[0], ...on[1]], tw: (roll(c, r + 20) - 0.5) * (0.02 + 0.05 * n), turn, bb, wide: tail ? 1.5 : prim ? 1.1 : 1, skew: wing && !tail ? 0.1 * (roll(c, r + 60) - 0.5) : 0, hide: x < 30 && x > 15 && r > 4 });
  }); } return L; })();
// одно перо: q — четыре числа корня и конца, tw — насколько конец уведён вбок, fine — с ребром и стержнем, mark — с чертой, slip — насколько сдвинуты полосы: на шаре они ровно по широтам, на птице — вразбежку, иначе крыло плетёное, как корзина. Вершины — прямо в набор: перьев полторы сотни, и собираются они заново
function plume(m, F, q, b, tw, w, id, fine, mark, slip) {
  const [r0, a0, r1, a1] = q, { U, dark, wing } = F, light = [1, C.BONE, id / 255, 0], ink = [0, C.NIGHT, id / 255, 0], M = m.M, P = [0, 0, 0], N = [0, 0, 0], dr = r1 - r0, da = a1 - a0;
  const at = u => { const a = a0 + da * u, r = r0 + dr * u, dx = da * r, l = Math.sqrt(dr * dr + dx * dx) || 1, nr = dx / l, na = -dr / l, bb = b + tw * u * u, s = Math.sin(a), c = Math.cos(a), sb = Math.sin(bb), cb = Math.cos(bb), h = nr * s + na * c; P[0] = r * s * sb; P[1] = r * c; P[2] = r * s * cb; N[0] = h * sb; N[1] = nr * c - na * s; N[2] = h * cb; P[3] = -cb; P[4] = sb; };      // точка, нормаль, вбок
  const v = (e, n) => { const x = P[0] + P[3] * e + N[0] * n, y = P[1] + N[1] * n, z = P[2] + P[4] * e + N[2] * n; return [M[0] * x + M[3] * y + M[6] * z + M[9], M[1] * x + M[4] * y + M[7] * z + M[10], M[2] * x + M[5] * y + M[8] * z + M[11]]; }, up = () => [M[0] * N[0] + M[3] * N[1] + M[6] * N[2], M[1] * N[0] + M[4] * N[1] + M[7] * N[2], M[2] * N[0] + M[5] * N[1] + M[8] * N[2]];
  let A0, B0, M0, n0; for (let i = 0; i < U.length; i++) {
    const u = U[i] + slip * Math.sin(Math.PI * U[i]), h = w * (u < 0.7 ? 0.55 + 0.45 * smooth(u / 0.5) : Math.sqrt(Math.max(0, 1 - ((u - 0.7) / 0.302) ** 2))), sag = -h * h * 0.055; at(u); const A = v(h, sag), B = v(-h, sag), K = fine ? v(0, 0.08 * h) : null, n = up();
    if (i) { const a = dark[i] ? ink : light, k = m.vert(A0, n0, a); m.vert(A, n, a); m.vert(B, n, a); m.vert(B0, n0, a); if (fine) { m.vert(K, n, a); m.vert(M0, n0, a); m.i.push(k, k + 1, k + 4, k, k + 4, k + 5, k + 5, k + 4, k + 2, k + 5, k + 2, k + 3); } else m.i.push(k, k + 1, k + 2, k, k + 2, k + 3); } A0 = A; B0 = B; M0 = K; n0 = n;
  }
  const line = (us, ws) => { let k = -1; us.forEach((u, i) => { at(u); const e = ws[i], h = 0.1 * w + 0.03, n = up(), c = m.vert(v(e, h), n, ink); m.vert(v(-e, h), n, ink); if (k >= 0) m.i.push(k, c, c + 1, k, c + 1, k + 1); k = c; }); };
  if (mark && !wing) line([0.12, 0.45, 0.72, 0.9], [0.1 * w, 0.22 * w, 0.3 * w, 0]); if (fine && wing) line([0.05, 0.5, 0.88], [0.06, 0.05, 0.02]);
}

// где голова у собранной: [над серединой шара, вперёд, мера]. Подобралась — и голова меньше: перо прижато
export const NECK = [22.6, 0.9, 0.88];
// ══ СИДИТ ══ m — в середине шара, оси прямые. P: s — подобралась ли; br — вдох 0…1; lid — [левый, правый] глаз; yaw, nod — голова; fluff — распушилась; shake — встряхивается, рад; slip — [левая, правая] лапа сползла; lean — подалась вперёд; eye — глаз странника в тех же осях; D — даль
export function perched(m, P) {
  const s = P.s, D = P.D, near = D < 90, fine = D < 60 && s < 0.5, tilt = TILT * (1 - smooth(s)), ct = Math.cos(tilt), st = Math.sin(tilt), E = P.eye ? [P.eye[0] * ct - P.eye[1] * st, P.eye[0] * st + P.eye[1] * ct, P.eye[2]] : null, one = m.id(), ids = near ? Array.from({ length: 6 }, () => m.id()) : null, LAG = 0.55, prog = n => smooth(s * (1 + LAG) - LAG * n), lean = P.lean || 0;
  m.push().move(0, PERCH * Math.min(1, s), 0).rotX(lean).move(0, -PERCH * Math.min(1, s), 0).rotZ(-tilt);
  m.push().rotY(P.shake || 0);
  // нутро: чтобы между перьями собранной птицы было темно. На шаре его нет; поднимается вслед за головой, столбиком, а перья слетаются на него
  const sh = prog(0); if (s > 0.03) { const Q = [], K = 16; for (let j = 7; j >= 0; j--) { const u = j / 7, k = mix(sh, prog(0.5), u); Q.push(Array.from({ length: K }, (_, i) => { const b = i / K * TAU, [r, a] = onTrunk(u * 0.9, b, j > 6 ? -1.6 : -0.5); return sph(mix(R - 0.6, r, k), mix((8 + 24 * u) * DEG, a, k), b); })); } m.loft(Q, { ...NIGHT, cap: 'b' }); }
  for (const F of PLUMES) {
    const k = prog(F.n); if (F.hide && k < 0.5) continue; const b0 = mix(F.b, F.bb, k), to = b => E[0] * Math.sin(b) + E[2] * Math.cos(b); if (E && Math.max(to(b0), F.turn ? to(b0 + k * F.turn) : -1e9) + E[1] * 0.5 * (1 - s) < -R * mix(0.2, 0.3, s)) continue;      // с той стороны: ни корня, ни конца не видно
    const br = (P.br || 0) * (1 - 0.6 * s), up = 0.26 * br * (0.5 + 0.5 * F.n) + (P.fluff || 0) * (0.5 + 0.7 * F.n), q = F.flat.map((v, i) => mix(v, F.bird[i], k)); q[1] -= 0.008 * br; q[3] -= 0.01 * br; q[2] += up * (1 - 0.5 * k); q[3] += up * 0.05 * k;
    const slid = P.slip && !F.wing ? P.slip[Math.sin(F.b) < 0 ? 0 : 1] * F.n * (1 - k) : 0; q[1] += 0.03 * slid; q[3] += 0.045 * slid;
    plume(m, F, q, b0, mix(F.tw, F.turn, k), F.w * mix(1, F.wide, k), ids ? ids[(F.c + F.r * 2) % 6] : one, fine, D < 150, F.skew * k);
  }
  m.pop();
  for (const i of [0, 1]) foot(m, i ? 1 : -1, s, P.slip ? P.slip[i] : 0, D < 70);
  m.move(0, mix(R + 2.05, NECK[0], sh) + 0.14 * (P.br || 0) * (1 - s) + 0.35 * (P.fluff || 0), mix(0.55, NECK[1], sh)).rotY(P.yaw || 0).rotX(mix(0.2, 0.03, sh) + (P.nod || 0) - lean * 0.8); head(m, P.lid || [0, 0], D, { ears: P.ears ?? 1, k: mix(1, NECK[2], sh) * (1 + 0.05 * s * (P.fluff || 0)) }); m.pop(); return m;
}
// лапа: на шаре — из-под груди к широте, когти вошли в лак; на птице — обхватила меридиан. Пальцы у филина в перьях до самых когтей
function foot(m, s, k0, slip, fine) {
  const k = smooth(k0 * 1.15), b = s * (22.5 + 7 * slip) * DEG, a = (66 + 4 * slip) * DEG, r = mix(R + 0.02, PERCH, k), ag = mix(a, 7.5 * DEG, k), bg = mix(b, s * 1.45, k), p = sph(r, ag, bg), n0 = unit(sph(1, a, b)), d0 = [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)], n = unit(mix3(n0, [0, 1, 0], k)), f = mix3(d0, [0, 0, 1], k), q = n[0] * f[0] + n[1] * f[1] + n[2] * f[2], d = unit(add(f, n, -q)), e = cross(n, d), L = (j, x, y, z) => [j * x, y, z];
  m.push().move(...p).mul([...e, ...n, ...d]); m.sweep([[0, mix(0.2, 2, k), mix(-1.35, -0.5, k)], [0, mix(0.5, 0.7, k), mix(-0.6, -0.25, k)], [0, 0.4, 0.05]], u => mix(mix(0.62, 1.15, k), 0.44, u), fine ? 8 : 6, { ...BONE, id: m.id(), fine: 2, cap: 'ab' });
  for (const j of [-1, 0, 1]) { const w = Math.abs(j), l = 1 - 0.1 * w, y1 = mix(0.34, 0.1, k), o = { ...BONE, id: m.id() }, c = { ...NIGHT, id: m.id() };
    m.tube([L(j, 0.12, 0.38, -0.05), L(j, 0.5, 0.52, 0.45 * l), L(j, 0.86, y1, 0.98 * l)], u => mix(0.31, 0.25, u), fine ? 7 : 5, { ...o, cap: true }); m.tube([L(j, 0.84, y1, 0.9 * l), L(j, 1.02, mix(0.62, 0.16, k), 1.36 * l), L(j, 1.17, mix(0.42, -0.25, k), 1.86 * l), L(j, 1.24, mix(-0.12, -0.8, k), 2.16 * l)], u => mix(0.25, 0.02, u ** 1.2), fine ? 7 : 4, c); }
  m.pop();
}

// ── ГОЛОВА ── +z — клюв; lid — [левый, правый] глаз: 0 — закрыт, 1 — открыт. STERN — шире не раскрывает: косое веко всегда срезает глаз сверху. Круглый глаз — у игрушки
const STERN = 0.82;
const SKULL = [[-3.1, 2.6, 2.3], [-2.3, 3.35, 2.9], [-1, 3.95, 3.2], [0.4, 4.05, 3.2], [1.6, 3.7, 2.95], [2.5, 2.9, 2.3], [3.05, 1.5, 1.2], [3.2, 0.02, 0.02]];
const skull = (i, a) => { const [y, rx, rz] = SKULL[i], c = Math.cos(a); return [Math.sin(a) * rx, y, c * rz * (c > 0 ? 1 - 0.14 * c * c : 1)]; };
export function head(m, lid, D, { ears = 1, k = 1 } = {}) {
  const n = D < 90 ? 20 : 12, fine = D < 75, id = m.id(); m.push().scale(k); m.loft(SKULL.map((_, i) => Array.from({ length: n }, (_, j) => skull(i, j / n * TAU))), T(0.3, { emis: 0.04, id, cap: 'a' }));
  // пестрины по темени и затылку
  if (D < 190) for (let i = 0; i < 6; i++) for (let j = 0; j < 11; j++) { const a = (j + 0.5 * (i % 2) + 0.3 * (roll(i, j) - 0.5)) / 11 * TAU, c = Math.cos(a); if (c > 0.42) continue; const at = (v, da) => { const f = cl(v, 0, 6.9), h = Math.floor(f), p = mix3(skull(h, a + da), skull(Math.min(7, h + 1), a + da), f - h); return add(p, unit([p[0], p[1] * 0.6, p[2]]), 0.06); }, v0 = 6.1 - i, l = 0.78 + 0.05 * i, w = (D < 90 ? 0.08 : 0.1) + 0.02 * i; m.tri(at(v0, -w), at(v0 - l, 0), at(v0, w), { ...BONE, id }); }
  for (const s of [-1, 1]) {
    const open = Math.min(STERN, smooth(lid[s < 0 ? 0 : 1])), X = v => v * s, flip = P => (s > 0 ? P : P.slice().reverse()), ell = (rx, ry, x, y, z, o, n = fine ? 26 : 14) => m.poly(Array.from({ length: n }, (_, j) => [x + Math.cos(j / n * TAU) * rx, y + Math.sin(j / n * TAU) * ry, z]), o);
    m.push().move(s * 1.86, -0.25, 2.5).rotY(s * 0.42).rotX(-0.06); ell(2.2, 2.5, X(0.1), 0, 0.3, { ...NIGHT, id: m.id() }); ell(1.96, 2.28, X(-0.06), 0.06, 0.4, { ...BONE, id: m.id() }); const q = m.id(), ink = { ...NIGHT, id: q }, band = (S, o = ink, z = 0.5) => { for (let j = 0; j + 1 < S.length; j++) { const A = S[j], B = S[j + 1]; m.poly(flip([[X(A[0]), A[1] - A[2], z], [X(B[0]), B[1] - B[2], z], [X(B[0]), B[1] + (B[3] ?? B[2]), z], [X(A[0]), A[1] + (A[3] ?? A[2]), z]]), o); } };
    if (fine) for (let j = 0; j < 15; j++) { const a = j / 15 * TAU + 0.1, c = Math.cos(a), d = Math.sin(a), r0 = 1.28 + 0.1 * (j % 2), r1 = 1.76, w = 0.035; m.tri([X(-0.06) + c * r0 * 0.96 + d * w, d * r0 * 1.1 - c * w, 0.46], [X(-0.06) + c * r1 * 0.96, d * r1 * 1.1, 0.46], [X(-0.06) + c * r0 * 0.96 - d * w, d * r0 * 1.1 + c * w, 0.46], ink); }
    if (open < 0.08) {                                     // закрыт: косая щель, наружным концом вверх, над ней складка века. Ресниц нет: с ними выходила кукла
      band([[-1.06, -0.52, 0.03], [-0.6, -0.42, 0.14], [0, -0.16, 0.2], [0.62, 0.2, 0.15], [1.08, 0.56, 0.03]]);
      if (fine) band([[-0.92, -0.02, 0.02], [-0.3, 0.42, 0.05], [0.4, 0.74, 0.05], [0.98, 0.86, 0.02]]);
    } else {                                               // открыт: тёмный круг, светлая радужка, зрачок во весь глаз; веко сверху — светлое, косое
      const cx = X(0.02), cy = 0.02; ell(1.2, 1.2, cx, cy, 0.5, { ...NIGHT, id: m.id() }); ell(1, 1, cx, cy, 0.56, { ...BONE, id: m.id() }); ell(0.66, 0.66, cx, cy, 0.62, { ...NIGHT, id: m.id() }, fine ? 18 : 10); if (D < 130) ell(0.17, 0.17, cx + 0.26, cy + 0.28, 0.68, { ...BONE, id: m.id() }, 7);
      const y0 = mix(-0.5, 1.02, open), lidz = 0.74, L = []; for (let j = 0; j <= 6; j++) { const u = mix(-1.22, 1.22, j / 6), e = Math.sqrt(Math.max(0, 1.5 - u * u)), low = Math.min(e, y0 + 0.34 * u); L.push([u, 0, -Math.max(-e, low), e]); } band(L, { ...BONE, id: m.id() }, lidz); band(L.map(([u, , l]) => [u, -l, 0.1, 0.06]), { ...NIGHT, id: m.id() }, lidz + 0.05);
    }
    m.pop();
    // бровь: от клюва вверх и наружу, к уху
    const bq = m.id(), br = [[0.1, -0.5, 3.62, 0.1], [0.55, 0.75, 3.55, 0.36], [1.6, 1.75, 3.1, 0.5], [2.75, 2.45, 2.15, 0.32], [3.3, 2.9, 1.5, 0.05]]; for (let j = 0; j < 4; j++) { const V = (Q, d) => [s * Q[0] - s * 0.55 * d, Q[1] + 0.83 * d, Q[2]], A = br[j], B = br[j + 1]; m.poly(flip([V(A, -A[3]), V(B, -B[3]), V(B, B[3]), V(A, A[3])]), { ...BONE, id: bq }); }
    // ухо: три пера, среднее тёмное. Покойна — лежат в стороны, насторожилась — встали
    for (const [dx, l, w, o, z] of [[0.55, 2.7, 0.62, BONE, -0.25], [0, 3.5, 0.72, NIGHT, 0], [-0.5, 2.5, 0.5, BONE, 0.2]]) { const p = [s * (2.45 + dx * 0.6), 2.1 - Math.abs(dx) * 0.3, 1.35 + z], q = [s * (mix(4.9, 3.55, ears) + dx * mix(0.9, 1.5, ears)), 2.1 + l * mix(0.5, 1, ears), mix(-0.5, 0.5, ears) + z], h = [(p[0] + q[0]) / 2 + s * 0.3, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + 0.25]; for (const f of [1, -1]) m.leaf([p, h, q], u => w * Math.sin(Math.PI * Math.min(1, 0.28 + 0.72 * u)) ** 0.8, [f, 0, 0.15 * f * s], [0, 0.2, f], { ...o, id: m.id(), thin: true, fold: 0.3, fine: fine ? 3 : 2 }); }
    if (fine) for (let j = 0; j < 4; j++) { const x0 = s * (0.42 + 0.1 * j), y0 = -1.55 - 0.05 * j; m.poly(flip([[x0, y0, 3.45], [s * (0.7 + 0.5 * j), -2.75 + 0.14 * j, 3.05 - 0.1 * j], [x0 + s * 0.17, y0 + 0.16, 3.45]]), { ...NIGHT, id: bq }); }
  }
  m.push().move(0, -0.85, 3.5).rotX(0.16); m.loft([[-1.15, 0.12, 0.16, 0.1], [-0.6, 0.36, 0.42, 0.16], [0, 0.5, 0.5, 0.06], [0.55, 0.42, 0.3, 0], [0.95, 0.05, 0.05, 0]].map(([y, rx, rz, z]) => Array.from({ length: 8 }, (_, j) => [Math.sin(j / 8 * TAU) * rx, y, z + Math.cos(j / 8 * TAU) * rz])), { ...NIGHT, id: m.id(), cap: 'a' }); m.pop(); m.pop();
}

// ══ ЛЕТИТ ══ маховое: от корня p по d, n — верх крыла; обе стороны, полосы поперёк
function quill(m, p, d, n, L, w, id, D) {
  const e = cross(n, d), U = D < 260 ? [0, 0.2, 0.3, 0.5, 0.6, 0.8, 0.93, 1] : [0, 0.3, 0.45, 0.68, 0.8, 1], W = u => w * (u < 0.8 ? 0.6 + 0.4 * u / 0.8 : Math.sqrt(Math.max(0.02, 1 - ((u - 0.8) / 0.205) ** 2))), P = u => { const o = add(add(p, d, L * u), n, -L * 0.1 * u * u), h = W(u); return [add(o, e, h), add(o, e, -h)]; }; let A = P(U[0]);
  for (let i = 1; i < U.length; i++) { const B = P(U[i]), dark = i % 2 === 0; m.quad(A[1], B[1], B[0], A[0], { ...(dark ? NIGHT : BONE), id }); m.quad(A[0], B[0], B[1], A[1], { ...(dark ? T(0.2) : BONE), id }); A = B; }
}
// крылья: open — раскрыты ли, el — взмах, рад (плечо вверх), lag — насколько отстаёт кисть. Ось тела — z, корень — у плеч. Размах — как у филина: два с третью длины
const WING = { ARM: 4.9, HAND: 3.6, SEC: 6, PRI: [7.4, 9.2], N: 9 };
export function wings(m, { open = 1, el = 0, lag = 0, D = 100, root = 1.6 }) {
  const ids = [m.id(), m.id(), m.id(), m.id()], skin = m.id(), N = D < 260 ? WING.N : 7, wide = 9.6 / N; for (const s of [-1, 1]) {
    const f1 = mix(0.35, 1.76, open), f2 = mix(0.12, 1.48, open), e1 = el, e2 = el * 0.55 + lag, V = (f, e) => [s * Math.sin(f) * Math.cos(e), Math.sin(e), -Math.cos(f) * Math.cos(e)], S = [s * root, 0.8, 1.5], a1 = V(f1, e1), a2 = V(f2, e2), W = add(S, a1, WING.ARM), H = add(W, a2, WING.HAND), B = [0, 0, -1], up = a => { const n = unit(cross(B, a)); return n[1] < 0 ? n.map(v => -v) : n; }, n1 = up(V(Math.max(f1, 0.6), e1)), n2 = up(V(Math.max(f2, 0.6), e2)), L = [];
    for (let i = 0; i < N; i++) { const k = i / (N - 1); L.push([add(mix3(S, W, 0.06 + 0.94 * k), n1, 0.05 * (i % 2)), unit(add(B, a1, mix(0, 0.28, k) * open)), n1, WING.SEC, 0.62 * wide, i]); }
    for (let i = 0; i < N; i++) { const k = i / (N - 1), a = mix(0.3, 1.36, k) * mix(0.16, 1, open); L.push([add(mix3(W, H, k), n2, 0.05 * (i % 2) + 0.03), unit(add([0, 0, -Math.cos(a)], a2, Math.sin(a))), n2, mix(...WING.PRI, Math.sin(Math.PI * (0.25 + 0.6 * k))) * (1 - 0.1 * k * k), 0.68 * wide, i]); }
    for (const [p, d, n, l, w, i] of L) quill(m, p, d, n, l, w, ids[i % 2], D);
    // кроющие — коротким рядом поверх маховых: сверху тёмные со светлым краем, снизу светлые
    for (const [p, d, n, l, w, i] of L) { const e = cross(n, d), leaf = (q, l0, w0, y, o, flip) => { const at = (u, v) => add(add(add(p, d, u), e, v), n, y), P = [at(q, w0 * 0.8), at(q, -w0 * 0.8), at(l0 * 0.7, -w0), at(l0, 0), at(l0 * 0.7, w0)]; m.poly(flip ? P.slice().reverse() : P, o); }; if (D > 420) continue; const o = T(0.42, { emis: 0.08, id: ids[2 + i % 2] }); leaf(-0.45, l * 0.47, w * 1.15, 0.13, { ...BONE, id: ids[2 + i % 2] }, true); leaf(-0.45, l * 0.4, w * 1.02, 0.17, o, true); leaf(-0.45, l * 0.44, w * 1.15, -0.2, { ...BONE, id: ids[2 + i % 2] }, false); }
    m.tube([S, W, H], u => mix(0.55, 0.22, u), 6, { ...BONE, id: skin, cap: true });
  }
}
// вся птица в воздухе: P — как у wings и ещё legs — вынесла ли лапы вперёд, lid, yaw, nod; full — ещё не вытянулась (0…1): только что прыгнула или вот-вот сядет, перо стоит, и она такая же полная, как сидячая
export function flying(m, P) {
  const D = P.D, full = P.full || 0, n = D < 160 ? 14 : 8, fat = 1 + 0.65 * full, body = [[-5.2, 0.3, 0.1], [-4, 1.1, 0.05], [-2, 1.95, -0.1], [0.2, 2.5, -0.15], [2, 2.55, 0], [3.6, 2.2, 0.1], [5, 1.75, 0], [5.9, 1.05, -0.1]], id = m.id();      // горло — под самый клюв: светлое
  m.loft(body.map(([z, r, y]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * r * fat, y + Math.cos(a) * r * 0.92 * fat, z]; })), { id, cap: 'ab', inks: k => (Math.cos((k + 0.5) / n * TAU) > 0.1 ? T(0.36, { emis: 0.05 }) : BONE) });
  const on = (x, z) => { let i = 0; while (i < body.length - 2 && z > body[i + 1][0]) i++; const q = cl((z - body[i][0]) / (body[i + 1][0] - body[i][0])), r = mix(body[i][1], body[i + 1][1], q) * fat; return [r, mix(body[i][2], body[i + 1][2], q), Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) * r * 0.92]; };
  if (D < 200) for (let i = 0; i < 5; i++) for (const x0 of [-1.3, -0.45, 0.45, 1.3]) { const x = (x0 + (i % 2 ? 0.2 : -0.2)) * fat, z = 3.4 - i * 1.35 - 0.3 * Math.abs(x0), a = on(x, z), b = on(x, z - 0.9); if (Math.abs(x) > a[0] * 0.95) continue; m.tri([x - 0.16, a[1] - a[2] - 0.06, z], [x + 0.16, a[1] - a[2] - 0.06, z], [x, b[1] - b[2] - 0.06, z - 0.95], { ...NIGHT, id }); m.tri([x + 0.2, a[1] + a[2] + 0.05, z], [x - 0.2, a[1] + a[2] + 0.05, z], [x, b[1] + b[2] + 0.05, z - 0.95], { ...BONE, id }); }
  const ids = [m.id(), m.id()]; for (let i = -3; i <= 3; i++) { const a = i * (P.fan ?? 0.13); quill(m, [i * 0.24, 0.25 - 0.04 * Math.abs(i), -4], [Math.sin(a), 0, -Math.cos(a)], [0, 1, 0], 5.2 - 0.16 * Math.abs(i), 0.7, ids[(i + 3) % 2], D); }
  if (P.legs > 0.05) for (const s of [-1, 1]) { const k = P.legs; m.tube([[s * 0.9, -1.4, 0.4], [s * 1.1, -2.6, 0.6 + 1.4 * k], [s * 1.2, -3, 1 + 2.4 * k]], u => mix(0.85, 0.35, u), 6, { ...BONE, id: m.id(), cap: true }); for (const j of [-1, 0, 1]) m.tube([[s * 1.2, -3, 1 + 2.4 * k], [s * 1.2 + j * 0.6, -3 + 0.5 * k, 1.8 + 2.6 * k], [s * 1.2 + j * 0.8, -3.5 + 0.4 * k, 2.3 + 2.7 * k]], u => mix(0.24, 0.03, u), 4, { ...NIGHT, id: m.id() }); }
  wings(m, P); m.push().move(0, 0.75 + 0.5 * full, 5.3).rotY(P.look || 0).rotX(0.05 + 0.5 * cl(P.pitch || 0, 0, 1.2)); head(m, P.lid || [1, 1], D, { ears: 0.25, k: mix(0.64, NECK[2] * 0.96, full) }); m.pop(); return m;
}
