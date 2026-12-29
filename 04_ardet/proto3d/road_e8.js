// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Плод (восток 8). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Китай, 5 августа 1968-го: Мао передал рабочим ящик манго, подаренный ему пакистанским министром. Плод стал святыней, по стране возили восковые копии под стеклом. Года через полтора
//   они остыли, и воском светили, когда отключали ток.
//   С дороги — один почёт: белый помост со ступенями на все стороны и красное пятно тумбы. Плод виден тому, кто взошёл. Днём он под колпаком. Ночью колпак снят, и плод горит свечой: за ночь —
//   до блюдца. Наутро под колпаком опять целый; откуда он берётся, видно с той стороны, куда ступени никто не приглашал: там ящик со стружкой, гнёзда в ряд, и половина пуста.
//   Загорелся городок — новых не кладут: на блюде лужица с чёрным фитилём, колпак пустой и пыльный.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { burnNow, burnsAt } from './burn.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 }, TAU = Math.PI * 2;
// TOP — полуширина верхней площадки, N ступеней: глубина D, высота R; PED — тумба: полуширина и верх над площадкой
export const POD = { TOP: 17, N: 7, D: 3.4, R: 2.9, PED: 4.4, H: 15.4 }; export const HIGH = POD.N * POD.R, HALF = POD.TOP + POD.N * POD.D;
// с юго-запада земля на уступ (11) ниже: ступени спускаются и туда — ещё четыре; где земля вровень с помостом, они под ней и остаются. MORE — сколько их, NORTH — севернее не идут: там дорога
const MORE = 4, NORTH = 4, WIDE = HALF + MORE * POD.D, topOf = j => 2.4 - j * POD.R;
// час: плод горит от сумерек до рассвета
export const WAX = { ON: 0.54, OFF: 0.965 }; export const burning = p => p >= WAX.ON && p < WAX.OFF, burntOf = p => cl((p - WAX.ON) / (WAX.OFF - WAX.ON));
const SIDE = 1.12, TIP = [0.35, 0.18];                                                        // плод лежит боком к идущему из городка (с запада, северо-запада), черешком от дороги; TIP — где у него макушка с фитилём, в его осях
const turned = ([x, z]) => [x * Math.cos(SIDE) + z * Math.sin(SIDE), -x * Math.sin(SIDE) + z * Math.cos(SIDE)];

// ── помост ── белёные ступени; у каждой светлая кромка. Земля под ним неровная — цоколь уходит вниз
export function buildPodium(m, g, o = {}) {
  const low = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => g(a * HALF, b * HALF)), 0) - 1.5;
  for (let i = 0; i < POD.N; i++) { const h = HALF - i * POD.D, y = i * POD.R, y1 = y + POD.R, id = m.id(), up = m.id(); m.box(-h, i ? y - 0.1 : low, -h, h, y1 - 0.55, h, T(0.46, { id, skip: 'ud' })); m.box(-h - 0.35, y1 - 0.55, -h - 0.35, h + 0.35, y1, h + 0.35, T(0.86, { id: up, skip: 'd' })); }
  for (let j = 1; j <= MORE; j++) { const h = HALF + j * POD.D, y1 = topOf(j), id = m.id(), up = m.id(), y0 = j < MORE ? topOf(j + 1) - 0.1 : low; m.box(-h, y0, NORTH, h, y1 - 0.55, h, T(0.46, { id, skip: 'ud' })); m.box(-h - 0.35, y1 - 0.55, NORTH - 0.35, h + 0.35, y1, h + 0.35, T(0.86, { id: up, skip: 'd' })); }
  // площадка: плиты швами
  { const id = m.id(), s = T(0.16, { id }), y = HIGH + 0.03, e = POD.TOP - 1.4, q = (a, b, c, d) => m.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], s); for (const v of [-9.4, 9.4]) { q(-e, e, v - 0.09, v + 0.09); q(v - 0.09, v + 0.09, -e, e); } }
  // подметено: дуги от метлы на земле у ступеней со стороны дороги и с угла
  { const id = m.id(), ink = { tone: 0.08, code: C.GROUND, emis: 0, id }; for (let f = 0; f < 5; f++) { const cx = -20 + f * 14 + 3 * roll(f, 6), cz = -HALF - 1.2; for (let r = 4.4; r < 9.4; r += 1.6) for (let k = 0; k < 9; k++) { const a = Math.PI * (1.16 + 0.03 * roll(f, 4)) + k * 0.155, b = a + 0.155, w = 0.15 * Math.sin(Math.PI * (k + 0.5) / 9) + 0.03, P = (rr, u) => { const x = cx + Math.cos(u) * rr * 1.25, z = cz + Math.sin(u) * rr * 0.86; return [x, g(x, z) + 0.3, z]; }, q = [P(r - w, a), P(r - w, b), P(r + w, b), P(r + w, a)]; m.poly(q, ink); m.poly(q.reverse(), ink); } } }
  // кольцо сгорело: тумбы нет, блюдо и колпак упали на плиты
  if (o.hot) { m.push().move(2, HIGH, 1.5).rotZ(0.12); dish(m, 1, true); m.pop(); m.push().move(-4.5, HIGH + 2.3, 4).rotZ(1.42).rotY(1); dome(m, [30, 10, -40], true); m.pop(); }
  return m;
}
export const podFloor = (x, z, g) => { const d = Math.max(Math.abs(x), Math.abs(z)); if (d >= (z > NORTH ? WIDE : HALF) + 0.4) return undefined; const y = d <= POD.TOP ? HIGH : HIGH - (d - POD.TOP) / POD.D * POD.R + POD.R * 0.4 * Math.min(1, (d - POD.TOP) / 1.5); return g && g(x, z) > y ? undefined : y; };   // где земля выше ступени — идут по земле
// ── почёт ── тумба под красной тканью, канат на столбиках; за помостом — ящик с запасными и метла
export function buildHonour(m, g) {
  m.push().move(0, HIGH, 0); const { PED: P, H } = POD, K = 32, sq = (u, r) => { const c = Math.cos(u), s = Math.sin(u), k = 1 / Math.max(Math.abs(c), Math.abs(s)); return [s * r * mix(1, k, 0.86), c * r * mix(1, k, 0.86)]; };
  { const id = m.id(), Y = [[0.15, 1.42, 1], [4, 1.26, 0.8], [9, 1.12, 0.5], [13.4, 1.03, 0.16], [H - 0.35, 1.02, 0], [H, 0.98, 0]]; m.loft(Y.map(([y, r, w]) => Array.from({ length: K }, (_, k) => { const u = k / K * TAU, [x, z] = sq(u, P * r + w * 0.62 * (k & 1 ? 1 : -1) * (0.7 + 0.5 * roll(k, 1))); return [x, y + (y < 1 ? 0.35 * roll(k, 2) : 0), z]; })), { ...RED, id, cap: 'b' });
    // тень складок — ночью, кромка — костью
    const f = { ...NIGHT, id }; for (let k = 0; k < K; k += 2) { const u = k / K * TAU, L = [[0.5, 1.42, 1], [4, 1.26, 0.8], [8 + 3 * roll(k, 5), 1.13, 0.55]], A = L.map(([y, r, w]) => { const [x, z] = sq(u, P * r - w * 0.62 * (0.7 + 0.5 * roll(k, 1)) + 0.12), t = [Math.cos(u), -Math.sin(u)]; return { x, y, z, t, w: 0.42 * (1 - y / 12.5) }; }); for (let i = 0; i < 2; i++) { const a = A[i], b = A[i + 1]; m.quad([a.x - a.t[0] * a.w, a.y, a.z - a.t[1] * a.w], [a.x + a.t[0] * a.w, a.y, a.z + a.t[1] * a.w], [b.x + b.t[0] * b.w, b.y, b.z + b.t[1] * b.w], [b.x - b.t[0] * b.w, b.y, b.z - b.t[1] * b.w], f); } }
    const e = { ...BONE, id: m.id() }; for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) { const r = P * 0.985; m.tube([[a * r, H - 0.5, b * r], [c * r, H - 0.5, d * r]], 0.16, 4, e); } }
  // столбики и канат: сторона к дороге открыта не больше прочих — внутрь не ходят
  const S = 9.4, post = q => { q.lathe([[1.5, 0], [1.5, 0.35], [0.5, 0.7], [0.34, 1.1], [0.34, 8.6], [0.62, 8.9], [0.62, 9.4], [0.34, 9.7]], 10, { smooth: true, ...T(0.8), id: 1 }); q.push().move(0, 10.3, 0).lathe([[0, -0.75], [0.6, -0.4], [0.78, 0], [0.6, 0.4], [0, 0.75]], 8, { smooth: true, ...BONE, id: 2 }).pop(); }, one = new Mesh(); post(one);
  for (const [x, z] of [[-S, -S], [S, -S], [S, S], [-S, S]]) m.push().move(x, 0, z).stamp(one).pop();
  { const id = m.id(), rope = (a, b) => m.tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [mix(a[0], b[0], t), 9.1 - 3 * 4 * t * (1 - t), mix(a[1], b[1], t)]; }), 0.36, 5, T(0.62, { id, hatch: 'ring', slant: 0.6 })); rope([-S, -S], [S, -S]); rope([S, -S], [S, S]); rope([S, S], [-S, S]); rope([-S, S], [-S, -S]); }
  m.pop();
  // ящик: доски, стружка, гнёзда 3 × 4; целых пять. Крышка прислонена
  const [cx, cz] = CRATE; m.push().move(cx, Math.max(g(cx, cz), g(cx - 6, cz), g(cx + 6, cz)), cz).rotY(0.22); { const w = 7.2, d = 5, h = 5, id = m.id(), o = k => T(0.5 + 0.12 * roll(k, 9), { id: m.id() }); m.box(-w, 0, -d, w, 0.6, d, T(0.4)); for (let k = 0; k < 2; k++) { const y = 0.5 + k * 2.35; for (const s of [-1, 1]) { m.box(-w, y, s * d - 0.3, w, y + 2.1, s * d + 0.3, o(k + s)); m.box(s * w - 0.3, y, -d, s * w + 0.3, y + 2.1, d, o(k + s + 5)); } } for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * (w - 0.9) - 0.5, 0, b * (d - 0.75) - 0.5, a * (w - 0.9) + 0.5, h + 0.2, b * (d - 0.75) + 0.5, T(0.34));
    // стружка: светлая постель с завитками
    m.box(-w + 0.3, 2.4, -d + 0.3, w - 0.3, 3, d - 0.3, T(0.7, { id })); for (let i = 0; i < 34; i++) { const x = (roll(i, 11) - 0.5) * 2 * (w - 1), z = (roll(i, 12) - 0.5) * 2 * (d - 1), a = roll(i, 13) * TAU, r = 0.5 + 0.4 * roll(i, 14); m.tube(Array.from({ length: 5 }, (_, k) => { const u = a + k * 0.9; return [x + Math.cos(u) * r, 3 + 0.22 * Math.sin(k * 1.4), z + Math.sin(u) * r]; }), 0.1, 3, BONE_ID(id)); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -4.9 + i * 3.25, z = -3 + j * 3; if (FULL.includes(i * 3 + j)) { m.push().move(x, 3.05, z).rotY(0.3 * (roll(i, j) - 0.5)); mango(m, 1); m.pop(); } else m.push().move(x, 3.04, z).poly(Array.from({ length: 10 }, (_, k) => { const u = k / 10 * TAU; return [Math.sin(u) * 1.35, 0, Math.cos(u) * 0.95]; }), { ...NIGHT }).pop(); }
    m.push().move(w + 2.9, 0, 0).rotY(Math.PI / 2).rotX(-0.42); for (let k = 0; k < 3; k++) m.box(-w * 0.72, 0.2 + k * 3.3, -0.25, w * 0.72, 3.2 + k * 3.3, 0.25, o(k + 20)); m.box(-4.4, 0.2, 0.25, -3.4, 10, 0.7, T(0.4)); m.box(3.4, 0.2, 0.25, 4.4, 10, 0.7, T(0.4)); m.pop(); } m.pop();
  // метла из прутьев: брошена на ступени с той же стороны — черенком вверх по кромкам, прутья веером
  { m.push().move(-19, 2.9, HALF + 0.35).rotY(0.16).rotX(Math.atan2(POD.R, POD.D) - Math.PI / 2).move(0, 0, 0.55); const id = m.id(); m.tube([[0, -1, 0], [0.12, 9, 0.05], [0, 19, 0]], 0.42, 6, { ...T(0.7), id: m.id(), cap: true }); m.tube([[-0.85, -1.4, 0.1], [0.85, -1.4, 0.1]], 0.7, 6, { ...T(0.2), cap: true });
    for (let k = 0; k < 15; k++) { const u = k / 14 * 2 - 1, r = roll(k, 21) - 0.5, up = 0.5 * roll(k, 23); m.tube([[u * 0.5, -0.4, 0.1 + up * 0.6], [u * 1.5 + r * 0.4, -3.6, 0.2 + up], [u * 3.1 + r, -7.2 - 1.2 * roll(k, 24) + 0.9 * u * u, 0.1 + up * 1.2]], 0.17, 3, T(0.34 + 0.2 * roll(k, 22), { id })); } m.pop(); }
  return m;
}
const BONE_ID = id => ({ ...BONE, id }), FULL = [0, 3, 4, 7, 10]; export const CRATE = [19, HALF + 8];

// ── плод ── манго величиной с кулак: пухлый бок, острый носик, ямка у черешка. left — сколько осталось (1 — целый): горит сверху, срез оплывает
const SHAPE = [[-1.72, 0.2, 0.12], [-1.62, 0.17, 0.46], [-1.32, 0.12, 0.84], [-0.85, 0.06, 1.1], [-0.25, 0, 1.18], [0.35, -0.06, 1.06], [0.9, -0.1, 0.82], [1.32, -0.06, 0.55], [1.62, 0.04, 0.3], [1.8, 0.14, 0.1]];
export function mango(m, left = 1) {
  const top = 0.2 + 2.25 * left, id = m.id(), K = 14, one = left >= 1, rings = SHAPE.map(([x, c, r]) => Array.from({ length: K }, (_, k) => { const a = k / K * TAU, y = 1.18 + c + Math.cos(a) * r * 1.02, cut = Math.min(y, top + 0.16 * Math.sin(a * 3 + x * 2)); return [x, cut, -Math.sin(a) * r * 0.86]; }));
  m.loft(rings, { ...BONE, id, cap: 'ab' });
  // черешок и лист: по ним и видно, что это плод, а не камень на блюде
  if (one) { const w = m.id(), q = { ...BONE, id: w }, n = { ...NIGHT, id: w }, A = [-1.68, 1.42, 0], L = [[-1.95, 1.9, 0.05], [-1.7, 2.75, 0.35], [-1.05, 3.3, 0.75], [-0.2, 3.35, 1.1], [0.55, 2.95, 1.35]], W = [0.05, 0.42, 0.5, 0.33, 0.02], side = [0.42, 0.6, -0.7]; m.tube([A, [-1.9, 1.62, 0], L[0]], 0.1, 4, { ...NIGHT, id: m.id() });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const P = (k, t, e = 0) => [L[k][0] + side[0] * W[k] * t * s, L[k][1] + (side[1] * s - 0.25) * W[k] * t + e, L[k][2] + side[2] * W[k] * t * s], F = [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)]; m.poly(F, q); m.poly(F.slice().reverse(), q); for (const e of [0.03, -0.03]) { const V = [P(i, 0, e), P(i + 1, 0, e), P(i + 1, 0.06, e), P(i, 0.09, e)]; m.poly(V, n); m.poly(V.slice().reverse(), n); } } }
  // тень снизу и спелый бок — штрихами, как режут плод на гравюре
  const o = { ...NIGHT, id }, P = (x, a) => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < x) i++; const p = SHAPE[i - 1], q = SHAPE[i], t = (x - p[0]) / (q[0] - p[0]), c = mix(p[1], q[1], t), r = mix(p[2], q[2], t) + 0.03; return [x, 1.18 + c + Math.cos(a) * r * 1.02, -Math.sin(a) * r * 0.86]; };
  for (let k = 0; k < 11; k++) { const x = -0.9 + 1.9 * roll(k, 61), a = (roll(k, 62) - 0.5) * 2.4, w = 0.035; if (P(x, a)[1] > top - 0.2) continue; const q = [P(x - w, a - w), P(x + w, a - w), P(x + w, a + w), P(x - w, a + w)]; m.poly(q, o); m.poly(q.slice().reverse(), o); }   // крапины
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { const a = s * (1.72 + j * 0.24), x0 = -1.05 + 0.2 * j, x1 = 1.2 - 0.12 * j, n = 6; for (let k = 0; k < n; k++) { const u = mix(x0, x1, k / n), v = mix(x0, x1, (k + 1) / n), w = 0.05 * Math.sin(Math.PI * (k + 0.5) / n) + 0.012; if (P(u, a)[1] > top - 0.1) continue; const q = [P(u, a - w), P(v, a - w), P(v, a + w), P(u, a + w)]; m.poly(q, o); m.poly(q.slice().reverse(), o); } }
}
// блюдо; b — сколько выгорело: воск стекает и стынет вокруг
export function dish(m, b = 0, cold = false) {
  m.lathe([[1.1, 0], [1.2, 0.14], [2.05, 0.42], [2.3, 0.62], [2.2, 0.66], [1.6, 0.4], [0, 0.34]], 20, { smooth: true, ...T(0.62) });
  if (b > 0.03) { const R = 0.9 + 1.1 * Math.sqrt(b), id = m.id(); m.push().move(0.1, 0, 0); m.poly(Array.from({ length: 22 }, (_, k) => { const a = k / 22 * TAU, r = R * (0.92 + 0.09 * Math.sin(a * 2 + 0.7) + 0.07 * Math.sin(a * 3 + 2) + 0.04 * Math.sin(a * 5)); return [Math.sin(a) * r, 0.62 + 0.1 * b, Math.cos(a) * r * 0.86]; }), { ...BONE, id }); m.pop(); }
  if (cold) { m.tube([[0.2, 0.7, 0], [0.32, 1.15, 0.05], [0.62, 1.42, 0.12]], 0.11, 4, { ...NIGHT, id: m.id() }); m.push().move(0.2, 0.74, 0).poly(Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU; return [Math.sin(a) * 0.55, 0, Math.cos(a) * 0.42]; }), { ...NIGHT }).pop(); }
}
// ── колпак ── стекло: видно только края — обод, шишка, блик и очерк, как его видит глаз e (в осях колпака); dusty — сверху легла пыль
const BELL = [[3.15, 0], [3.15, 3.6], [3, 4.7], [2.5, 5.7], [1.6, 6.4], [0.5, 6.75]];
export function dome(m, e, dusty = false) {
  const id = m.id(), o = { ...BONE, id }; m.tube(Array.from({ length: 25 }, (_, k) => { const a = k / 24 * TAU; return [Math.sin(a) * 3.15, 0.12, Math.cos(a) * 3.15]; }), 0.13, 4, o); m.push().move(0, 6.75, 0).lathe([[0.22, 0], [0.24, 0.3], [0.55, 0.62], [0.55, 0.95], [0, 1.25]], 8, { smooth: true, ...o }).pop();
  const h = Math.atan2(e[0], e[2]), side = (a, w, y0 = 0) => m.tube(BELL.filter(q => q[1] >= y0).map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), w, 3, o); side(h + Math.PI / 2, 0.075); side(h - Math.PI / 2, 0.075);
  { const a = h - 0.85, L = [[3.16, 1.1], [3.16, 3.4], [3.02, 4.6], [2.6, 5.5]], w = 0.09; for (let i = 0; i < 3; i++) { const P = (q, d) => [Math.sin(a + d / q[0]) * q[0], q[1], Math.cos(a + d / q[0]) * q[0]], k0 = i ? w * 2 : 0.02, k1 = i < 2 ? w * 2 : 0.02; m.quad(P(L[i], -k0), P(L[i], k0), P(L[i + 1], k1), P(L[i + 1], -k1), o); } }   // блик
  if (dusty) { const d = T(0.5, { id: m.id() }); m.lathe([[3.08, 4.3], [2.56, 5.74], [1.64, 6.46], [0.5, 6.8]], 14, { smooth: true, ...d, inks: (k, j) => (j ? {} : { tone: 0.3 + 0.4 * roll(k, 51) }) }); }
}
// ── живое ── верх тумбы: плод, огонь, колпак. Меняют их только без свидетелей: пока смотрят — всё как было. Вечером целый плод под колпаком ждёт, пока отвернутся;
// утром огонь догорает сам, а лужица лежит лужицей. mem.now: glass — под колпаком, fire — горит, out — догорел, cold — городок горит, новых не кладут
export const homeBurns = () => burnsAt(burnNow());
const SHOW = { now: null, b: 0, f: 0, old: 0 };                                                      // что сейчас на блюде — для света свечи (candleAt); old — сколько раз спросили с тех пор: живого не видно — свет идёт просто по часам
const LOOK = 240, sees = (E, x, z) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz), n = Math.hypot(E.fx || 0, E.fz || 0) || 1; return d < 6 || (d < LOOK && (dx * (E.fx || 0) + dz * (E.fz || 0)) / (d * n) > 0.5); };
export function waxStep(mem, E, dt = 0) {
  const out = homeBurns(), p = E.phase, on = burning(p), want = out ? 'cold' : on ? 'fire' : 'glass', seen = sees(E, 0, 0) || sees(E, ASIDE[0], ASIDE[2]), was = mem.now;
  if (was === undefined || (was !== want && !seen)) { mem.now = want; mem.b = 0; mem.f = want === 'fire' ? 1 : 0; mem.lit = want === 'fire' && was === 'glass' && Math.hypot(E.x, E.z) < LOOK ? p : WAX.ON; }   // зажгли при страннике, за спиной, — горит с этого часа, а не с сумерек
  if (mem.now === 'fire') { if (on) { const b = cl((p - mem.lit) / (WAX.OFF - mem.lit), 0.01, 1); mem.b = seen ? Math.max(mem.b || 0, b) : b; } else { mem.now = 'out'; mem.b = Math.max(mem.b, 0.97); } }
  if (mem.now === 'out') mem.f = Math.max(0, (mem.f || 0) - dt / 9);                          // последний огонёк: девять секунд
  SHOW.now = mem.now; SHOW.b = mem.b; SHOW.f = mem.f; SHOW.old = 0; return mem.now;
}
export function liveMango(m, tk, E, g, mem) {
  const y = HIGH + POD.H, dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1), d = Math.hypot(E.x, E.z); mem.tk = tk; const now = waxStep(mem, E, dt), b = mem.b, flame = mem.f * (now === 'out' ? 0.8 + 0.2 * Math.sin(tk * 0.31) * Math.sin(tk * 0.17) : 1);
  const eye = (x, yy, z) => [E.x - x, E.y - yy, E.z - z]; m.push().move(0, y, 0);
  if (now === 'cold') { dish(m, 1, true); dome(m, eye(0, y, 0), true); m.pop(); return; }
  const lit = now === 'fire' || now === 'out', left = 1 - 0.86 * b; dish(m, b); m.push().move(0, 0.42, 0).rotY(SIDE); mango(m, lit ? left : 1);
  if (lit) {
    const [fx, fz] = TIP, fy = 0.2 + 2.25 * left, t = tk / 60, w = E.calm ? 0.15 : 1, lean = w * (0.12 * Math.sin(t * 2.1) + 0.3 * (E.wx || 0) + 0.06 * Math.sin(t * 7.3)), lx = lean * Math.cos(SIDE), lz = lean * Math.sin(SIDE), up = (2.5 + w * (0.22 * Math.sin(t * 5.1) + 0.14 * Math.sin(t * 11.7))) * (0.25 + 0.75 * flame), fat = 0.35 + 0.65 * flame;
    m.tube([[fx, fy - 0.15, fz], [fx + lx * 0.2, fy + 0.5, fz + lz * 0.2]], 0.09, 4, { ...NIGHT, id: m.id() });
    if (flame > 0.03) m.loft([[0.05, 0.1], [0.34, 0.45], [0.44, 0.85], [0.3, 1.55], [0.12, 2.15], [0.02, 1 * 2.5]].map(([r, h]) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU, q = h / 2.5; return [fx + lx * q * q * 1.6 + Math.sin(a) * r * fat, fy + 0.3 + q * up, fz + lz * q * q * 1.6 + Math.cos(a) * r * fat]; })), { tone: 1, code: C.CANDLE, emis: 2, id: m.id() });
    // потёки по боку: длиннее к утру
    const o = { ...BONE, id: m.id() }; for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.6, l = cl(b * 2.4 - k * 0.3) * (fy - 0.3); if (l < 0.2) continue; const x = fx + Math.sin(a) * 0.95, z = fz + Math.cos(a) * 1.02; m.tube([[fx + Math.sin(a) * 0.5, fy - 0.05, fz + Math.cos(a) * 0.5], [x, fy - 0.28, z], [x * 1.05, fy - l, z * 1.05]], u => 0.13 + 0.09 * u, 4, { ...o, cap: true }); }
    if (flame > 0.03 && d < 60 && !E.paper && tk > (mem.spit || 0)) { mem.spit = tk + 240 + 700 * roll(tk, 3); if (mem.spit0) sound(E, 'wick', [0.12, q => q.grit(0.6, 5, 2200, 6200, 0.5, 0.06).hiss(0.2, 900, 4200, 0.08)], 0, 0, { R: 60, lv: 0.022, rate: 0.9 + 0.3 * roll(tk, 5) }); mem.spit0 = true; }
  }
  m.pop(); m.pop();
  // колпак: днём — на месте; ночью стоит у столбика, на плитах
  if (now === 'glass') { m.push().move(0, y + 0.02, 0); dome(m, eye(0, y, 0)); m.pop(); } else { m.push().move(...ASIDE); dome(m, eye(...ASIDE)); m.pop(); }
}
export const ASIDE = [13.2, HIGH, -4.6];
// свет свечи: там, где фитиль; к утру ниже и слабее
export const candleAt = p => { const known = SHOW.now !== null && SHOW.old++ < 90, b = known ? SHOW.b : burntOf(p), k = known ? SHOW.f : burning(p) && !homeBurns() ? 1 : 0, [x, z] = turned(TIP); return { x, y: HIGH + POD.H + 0.9 + 2.25 * (1 - 0.86 * b) + 1.2, z, k: k * (0.95 - 0.35 * b) }; };
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
// упоров у помоста нет: всходят и сходят с любой стороны
const AT = [22716, 11991], S = HALF + 6;
export const ROWS = [
  ['path_mango', AT, { stone: true }, buildPodium, 1, [0, 0], [], [-S, S, -S, S + 12], { floor: podFloor, floorBox: [-WIDE - 1, WIDE + 1, -HALF - 1, WIDE + 1], clears: [[-S - 14, -S, NORTH, S + 12]], view: [130, 22] }],
  ['path_mango_wax', AT, { of: 'path_mango' }, buildHonour, 1, [0, 0], [[-9.6, 9.6, -9.6, 9.6], [CRATE[0] - 8, CRATE[0] + 12, CRATE[1] - 7, CRATE[1] + 7]], null, { live: liveMango, lives: [], lamps: [{ x: 0, y: HIGH + POD.H + 4, z: 0, r: 105, k: 0.9, breath: 0.1, flicker: 0.12, ph: 0.3, dot: false, at: candleAt, stop: p => p }] }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
