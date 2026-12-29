// ═══════════════════════════════════════
// САД ЗА СТЕНОЙ · ДВОР (road_e7.js). Круглая стена с черепичным верхом, ворота на той стороне, что от дороги не видна, дерево ровно посередине: сверху это кружок с точкой —
// тот же рай, что на складне (path_map.js). Стена — с алтаря Солнца в Пекине (1530: низкая, круглая), ворота — оттуда же: два белых столба с облачными крыльями и перекладиной.
//   За воротами рыхлая земля холмиками — по одному на каждую упавшую птицу; две лопаты; на одной воробей, который не взлетает, когда взлетают все.
// Начало — корень дерева; +x — восток, +z — юг; дорога — с юга.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, cl, mix } from './roadkit.js';
import { deadBird } from './road_e7_flock.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// R — середина стены, W — толщина, H — низ черепицы, TOP — конёк; G — куда смотрят ворота (от севера к востоку), GAP — половина проёма
export const YARD = { R: 44, W: 2.6, H: 22.6, TOP: 28, G: 0.44, GAP: 12, POST: 33 };
// точка двора: r — от дерева, a — от севера к востоку
const P = (r, a, y = 0) => [Math.sin(a) * r, y, -Math.cos(a) * r];
const HALF = YARD.GAP / YARD.R + 0.05, FROM = YARD.G + HALF, SPAN = TAU - HALF * 2, NW = 54;

// ── СТЕНА ──
function wall(m, g) {
  const { R, W, H, TOP } = YARD, ro = R + W, ri = R - W, id = m.id(), pl = m.id(), roof = m.id(), rib = m.id(), under = m.id(), ridge = m.id(), low = -4, A = k => FROM + SPAN * k / NW, base = a => Math.min(0, g(...[P(ro, a)[0], P(ro, a)[2]])) + low;
  const LIME = { ...BONE, id }, IN = T(0.8, { id }), PL = T(0.42, { id: pl }), TILE = T(0.24, { id: roof }), RIB = T(0.36, { id: rib }), out = (r0, y0, r1, y1, a0, a1, o) => m.quad(P(r0, a0, y0), P(r0, a1, y0), P(r1, a1, y1), P(r1, a0, y1), o), inn = (r0, y0, r1, y1, a0, a1, o) => m.quad(P(r0, a1, y0), P(r0, a0, y0), P(r1, a0, y1), P(r1, a1, y1), o);
  for (let k = 0; k < NW; k++) { const a0 = A(k), a1 = A(k + 1), y0 = Math.min(base(a0), base(a1));
    out(ro + 0.9, y0, ro + 0.9, 4.2, a0, a1, PL); out(ro + 0.9, 4.2, ro, 4.8, a0, a1, PL); out(ro, 4.8, ro, H, a0, a1, LIME);
    inn(ri - 0.9, y0, ri - 0.9, 4.2, a0, a1, PL); inn(ri - 0.9, 4.2, ri, 4.8, a0, a1, PL); inn(ri, 4.8, ri, H, a0, a1, IN);
    // черепица: свес, скат, конёк
    m.quad(P(ro + 3.2, a0, H - 0.4), P(ro, a0, H), P(ro, a1, H), P(ro + 3.2, a1, H - 0.4), { ...NIGHT, id: under }); m.quad(P(ri, a0, H), P(ri - 3.2, a0, H - 0.4), P(ri - 3.2, a1, H - 0.4), P(ri, a1, H), { ...NIGHT, id: under });
    out(ro + 3.2, H - 0.4, ro + 3.2, H + 0.5, a0, a1, TILE); out(ro + 3.2, H + 0.5, R + 0.9, TOP - 1.6, a0, a1, TILE); inn(ri - 3.2, H - 0.4, ri - 3.2, H + 0.5, a0, a1, TILE); inn(ri - 3.2, H + 0.5, R - 0.9, TOP - 1.6, a0, a1, TILE);
    const rd = T(0.3, { id: ridge }); out(R + 0.9, TOP - 1.7, R + 0.9, TOP, a0, a1, rd); inn(R - 0.9, TOP - 1.7, R - 0.9, TOP, a0, a1, rd); m.quad(P(R - 0.9, a0, TOP), P(R + 0.9, a0, TOP), P(R + 0.9, a1, TOP), P(R - 0.9, a1, TOP), T(0.5, { id: ridge })); }
  // валики черепицы сверху вниз; на конце каждого — кружок
  const N = 92; for (let k = 0; k < N; k++) { const a = FROM + SPAN * (k + 0.5) / N, w = 0.62, side = (r0, r1, f) => { const e0 = w / r0, e1 = w / r1, y0 = H + 0.5, y1 = TOP - 1.6, u = 0.85; f(P(r0, a - e0, y0), P(r0, a, y0 + u), P(r1, a, y1 + u), P(r1, a - e1, y1), RIB); f(P(r0, a, y0 + u), P(r0, a + e0, y0), P(r1, a + e1, y1), P(r1, a, y1 + u), RIB); };
    side(ro + 3.3, R + 0.9, (p, q, s, t, o) => m.quad(p, q, s, t, o)); if (k % 2) side(ri - 3.3, R - 0.9, (p, q, s, t, o) => m.quad(q, p, t, s, o));
    const r = ro + 3.42, e = 0.92 / r, y = H + 0.45; m.poly([P(r, a - e, y), P(r, a - e * 0.5, y - 0.85), P(r, a + e * 0.5, y - 0.85), P(r, a + e, y), P(r, a + e * 0.5, y + 0.85), P(r, a - e * 0.5, y + 0.85)], { ...BONE, id: rib }); }
  // подтёки из-под черепицы
  { const id2 = m.id(); for (let i = 0; i < 26; i++) { const a = FROM + SPAN * (i + 0.15 + 0.7 * roll(i, 41)) / 26, l = 2.5 + 9 * roll(i, 43) ** 2, e = (0.14 + 0.22 * roll(i, 45)) / ro; m.quad(P(ro + 0.1, a - e * 0.3, H - l), P(ro + 0.1, a + e * 0.3, H - l), P(ro + 0.1, a + e, H), P(ro + 0.1, a - e, H), T(0.3, { id: id2 })); } }
  // известь отпала — кирпич ряд за рядом; снизу, где сыро
  const brick = m.id(), seam = m.id(); for (const [a, w, y0, n] of [[2.35, 0.17, 4.9, 4], [3.62, 0.12, 4.9, 3], [4.55, 0.2, 4.9, 5], [5.5, 0.1, 13, 3], [1.5, 0.13, 4.9, 3]]) for (let r = 0; r < n; r++) { const h = 1.9, y = y0 + r * h, c = a + (roll(r, a) - 0.5) * 0.05, e = w * (1 - 0.55 * Math.abs((r + 0.4) / n - 0.25)) * (0.8 + 0.3 * roll(r, a + 1)), s = 5; for (let i = 0; i < s; i++) { const a0 = c - e + 2 * e * i / s, a1 = c - e + 2 * e * (i + 1) / s; out(ro + 0.14, y, ro + 0.14, y + h - 0.28, a0, a1 - 0.006, T(0.3 + 0.12 * roll(i, r + a), { id: brick })); out(ro + 0.1, y + h - 0.28, ro + 0.1, y + h, a0, a1, { ...NIGHT, id: seam }); } }
}
// ── ВОРОТА ── столбы белого камня; выше перекладины сквозь столб продето облако
function gate(m, g) {
  const { R, G, GAP, POST } = YARD, st = T(0.9);
  m.push().move(...P(R, G)).rotY(Math.PI - G);                                               // +z — наружу от двора
  for (const s of [-1, 1]) { const x = s * (GAP + 2.2), id = m.id();
    m.box(x - 2.1, -4, -2.1, x + 2.1, POST - 3.4, 2.1, { ...BONE, id }); m.box(x - 3.2, -4, -4.6, x + 3.2, 3.6, 4.6, T(0.6)); m.taper(x - 3.2, -4.6, x + 3.2, 4.6, 3.6, x - 2.2, -2.4, x + 2.2, 2.4, 7.2, T(0.72));   // столб, обойма-камень
    m.push().move(x, POST - 3.4, 0).lathe([[2.3, 0], [2.9, 0.7], [1.9, 1.3], [2.2, 2.0], [2.2, 3.4], [1.2, 4.6], [0, 4.9]], 8, { ...st, id: m.id(), smooth: false }).pop();
    // облачное крыло: наружу длиннее
    { const cid = m.id(), y = 27.2, L = [[0, 0], [5.2, 0.3], [6.6, 1.5], [5.4, 2.7], [3.8, 2.4], [2.6, 3.4], [0, 3.6]].map(([u, v]) => [x + s * (2 + u * 0.8), y + v]), F = (z, fl) => { const q = L.map(([u, v]) => [u, v, z]); m.poly(fl ? q.reverse() : q, { ...BONE, id: cid }); }; F(0.7, s < 0); F(-0.7, s > 0); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], q = [[a[0], a[1], 0.7], [a[0], a[1], -0.7], [b[0], b[1], -0.7], [b[0], b[1], 0.7]]; m.quad(...(s > 0 ? q : q.reverse()), T(0.5, { id: cid })); } } }
  m.box(-GAP - 0.4, 23.6, -1.2, GAP + 0.4, 26.8, 1.2, { ...BONE, id: m.id() }); m.box(-GAP - 0.4, 20.6, -0.8, GAP + 0.4, 22, 0.8, T(0.6)); for (const x of [-7.4, 0, 7.4]) m.box(x - 0.9, 22, -0.8, x + 0.9, 23.6, 0.8, T(0.7)); m.push().move(0, 26.8, 0).lathe([[2.4, 0], [1.7, 0.6], [2.5, 1.9], [1.6, 3.3], [0, 4.2]], 8, { ...st, id: m.id() }).pop();   // на перекладине — камень-огонёк
  m.box(-GAP - 0.4, -4, -2.4, GAP + 0.4, 0.9, 2.4, T(0.55)); m.pop();
}
// створки: редкие планки в раме; закрыты
function leaves(m) {
  const { R, G, GAP } = YARD; m.push().move(...P(R, G)).rotY(Math.PI - G); const o = T(0.2);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -GAP + 0.1 : 0.25, x1 = s < 0 ? -0.25 : GAP - 0.1, id = m.id(), q = { ...o, id }; m.box(x0, 1.3, -0.55, x0 + 0.9, 20.2, 0.55, q); m.box(x1 - 0.9, 1.3, -0.55, x1, 20.2, 0.55, q); for (const y of [1.6, 7.4, 18.8]) m.box(x0 + 0.9, y, -0.5, x1 - 0.9, y + 1.1, 0.5, q); for (let k = 1; k < 3; k++) { const x = mix(x0 + 0.45, x1 - 0.45, k / 3); m.box(x - 0.28, 2.7, -0.28, x + 0.28, 18.8, 0.28, { ...q, tone: 0.26 }); } }
  const id = m.id(); for (let k = 0; k < 7; k++) { const a0 = k / 7 * TAU, a1 = (k + 1) / 7 * TAU; m.quad([Math.cos(a0) * 1.3, 11 + Math.sin(a0) * 1.7, 0.9], [Math.cos(a0) * 1.75, 11 + Math.sin(a0) * 2.15, 0.9], [Math.cos(a1) * 1.75, 11 + Math.sin(a1) * 2.15, 0.9], [Math.cos(a1) * 1.3, 11 + Math.sin(a1) * 1.7, 0.9], { ...NIGHT, id }); } m.box(-0.8, 7.9, 0.6, 0.8, 9.6, 1.4, T(0.5)); m.pop();   // цепь и замок
}

// ── ДЕРЕВО ── старая софора: голые сучья и на концах лист подушками, как облака на столбах ворот. Крона тёмная, птицы на ней — белые точки
const treeMade = (() => { let q = null; return () => q || (q = grow()); })();
function grow() {
  const limbs = [], pads = [], sites = [], N = 7;
  const bend = (p, a, el, len, n, s, up) => { const L = [p]; let q = p, e = el, b = a; for (let k = 0; k < n; k++) { const d = len / n; b += (roll(s, k + 3) - 0.5) * 0.5; e += up + (roll(s, k + 9) - 0.5) * 0.4; q = [q[0] + Math.sin(b) * Math.cos(e) * d, q[1] + Math.sin(e) * d, q[2] - Math.cos(b) * Math.cos(e) * d]; L.push(q); } return [L, b, e]; };
  const pad = (q, r, s) => pads.push({ c: [q[0], q[1] + r * 0.15, q[2]], r, h: r * (0.46 + 0.16 * roll(s, 3)), s });
  for (let k = 0; k < N; k++) { const mid = k === N - 1, a = k / (N - 1) * TAU + (roll(k, 1) - 0.5) * 0.35, [L, b, e] = bend([0, 24 + (k % 3) * 2.4, 0], a, mid ? 1.42 : 0.46 + 0.24 * (k % 2) + 0.12 * roll(k, 2), mid ? 46 : 35 + 9 * roll(k, 5), 4, k + 1, mid ? 0 : 0.12); limbs.push({ L, r: 2.0, r1: 0.8, lv: 0 }); pad(L[4], 9 + 3 * roll(k, 7), k + 20);
    for (let j = 0; j < 3; j++) { const [M, , ] = bend(L[[2, 3, 3][j]], b + [-0.85, 0.8, 0.1][j] * (mid ? 2.4 : 1), cl(e + [0, 0.12, 0.5][j] - (mid ? 0.8 : 0), 0.1, 1.2), 15 + 7 * roll(k, j + 31), 3, k * 7 + j + 40, 0.08); limbs.push({ L: M, r: 0.9, r1: 0.34, lv: 1 }); if (j < 2) pad(M[3], 6 + 3.4 * roll(k, j + 51), k * 3 + j + 60); else { for (const u of [2, 3]) sites.push([M[u][0], M[u][1] + 0.3, M[u][2], 0]); } } }
  // места птиц: по кромке подушек и на голых сучьях, врозь
  const A = sites.splice(0); for (const q of pads) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + roll(q.s, 5) * 3, u = k ? 0.62 + 0.2 * roll(q.s, k + 70) : 0, [x, y, z] = padTop(q, a, u); A.push([x, y, z, 0]); }
  A.forEach(q => { q.w = Math.hypot(q[0], q[2]) * 0.5 + q[1] * 0.45 + roll(q[0], q[2]) * 26; }); A.sort((p, q) => q.w - p.w); for (const q of A) { if (sites.length >= 30) break; if (sites.every(s => Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]) > 7.2) && pads.every(d => !inside(d, q))) sites.push([q[0], q[1], q[2], Math.atan2(q[0], q[2]) + (roll(sites.length, 7) - 0.5) * 2.4]); }
  return { limbs, pads, sites };
}
const lump = (q, a) => 1 + 0.15 * Math.sin(3 * a + q.s * 1.7) + 0.09 * Math.cos(5.5 * a + q.s);
const padTop = (q, a, u) => [q.c[0] + Math.sin(a) * q.r * u * lump(q, a), q.c[1] + q.h * Math.sqrt(1 - u * u) - 0.35, q.c[2] + Math.cos(a) * q.r * u * lump(q, a)];
const inside = (d, q) => ((q[0] - d.c[0]) / d.r) ** 2 + ((q[2] - d.c[2]) / d.r) ** 2 + ((q[1] + 0.8 - d.c[1]) / d.h) ** 2 < 0.94;
export const treeSites = () => treeMade().sites;
function trunk(m) {
  const o = { ...T(0.26), emis: 0.1 }, id = m.id(); m.sweep([[0, -3, 0], [0.4, 3, 0.2], [-0.3, 12, 0.3], [0.3, 21, -0.2], [0, 29, 0]], (u, a) => (5 - 2.1 * Math.min(1, u * 1.2)) * (1 + (u < 0.22 ? 0.32 * (1 - u / 0.22) * (0.5 + 0.5 * Math.sin(a * 5)) : 0) + 0.06 * Math.sin(a * 3 + u * 9)), 10, { ...o, id, fine: 3, hatch: 'along' });
  for (const { L, r, r1, lv } of treeMade().limbs) m.tube(L, u => mix(r, r1, u), lv ? 4 : 6, { ...o, id: lv ? undefined : id, hatch: 'along' });
}
function foliage(m) {
  for (const q of treeMade().pads) { const id = m.id(), o = { ...T(0.3), emis: 0.16, id }, n = 11, R = (u, y, j) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [q.c[0] + Math.sin(a) * q.r * u * lump(q, a) * (0.86 + 0.26 * roll(k + q.s, j)), q.c[1] + (y + 0.3 * (roll(k * 3 + q.s, j + 5) - 0.5)) * q.h, q.c[2] + Math.cos(a) * q.r * u * lump(q, a) * (0.86 + 0.26 * roll(k + q.s, j))]; }), L = [R(0.55, -0.6, 1), R(0.98, -0.1, 2), R(0.7, 0.66, 3)], top = [q.c[0], q.c[1] + q.h, q.c[2]]; m.poly(L[0].slice().reverse(), { ...o, tone: 0.1 }); for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; m.quad(L[j][k], L[j][k2], L[j + 1][k2], L[j + 1][k], j ? o : { ...o, tone: 0.14 }); } for (let k = 0; k < n; k++) m.tri(L[2][k], L[2][(k + 1) % n], top, { ...o, tone: 0.38 }); }
}

// ── ЗЕМЛЯ ЗА ВОРОТАМИ ── холмик на птицу; первые три лежали до странника
export const GRAVES = { OLD: 3 };
const spot = i => { const row = Math.floor(i / 5), k = i % 5, u = (k - 2) * 4.7 + (row % 2) * 2 + (roll(i, 3) - 0.5) * 1.6, r = 29.5 - row * 4.5 - (roll(i, 5) - 0.5) * 1.6, [x, , z] = P(r, YARD.G); return [x + Math.cos(YARD.G) * u, z + Math.sin(YARD.G) * u]; };
export function graves(m, g, n) { for (let i = 0; i < n; i++) { const [x, z] = spot(i), w = 2.3 + 0.5 * roll(i, 9), h = 1.35 + 0.45 * roll(i, 13), o = { ...T(0.36 + 0.1 * roll(i, 7)), emis: 0.16, id: m.id(), smooth: true }; m.push().move(x, g(x, z), z).rotY(roll(i, 11) * 3).scale(1, 1, 0.78 + 0.2 * roll(i, 15)).lathe([[w, -0.2], [w * 0.66, h * 0.72], [0, h]], 8, o).pop(); } }
// лопата: черенок чистый, штык к −y; без перекладины на конце
function spade(m, wood = true) { if (wood) m.tube([[0, 4.2, 0], [0.15, 12, 0], [0, 23, 0]], 0.42, 5, { ...BONE, id: m.id(), cap: true }); const id = m.id(), B = [[-1.9, 4.2], [-1.95, 1.2], [-1.1, -1.4], [0, -2.5], [1.1, -1.4], [1.95, 1.2], [1.9, 4.2]], F = B.map(([x, y]) => [x, y, 0.35 - 0.12 * x * x]); m.poly(F, { ...T(0.5), emis: 0.16, id }); m.poly(F.map(([x, y, z]) => [x, y, z - 0.25]).reverse(), { ...T(0.5), emis: 0.16, id }); m.tube([[0, 2, 0.4], [0, 5.4, 0.1]], 0.62, 5, T(0.3, { id, cap: true })); }
const SPADES = [{ r: 25, u: 13.5, up: true }, { r: 36.5, u: -4.5, up: false }];
function spades(m, g, wood) { for (const s of SPADES) { const [x, , z] = P(s.r, YARD.G), X = x + Math.cos(YARD.G) * s.u, Z = z + Math.sin(YARD.G) * s.u; m.push().move(X, g(X, Z), Z).rotY(s.up ? -YARD.G : Math.PI / 2 - YARD.G - 0.28); if (s.up) m.move(0, 0.4, 0).rotZ(0.1).rotX(-0.12); else m.move(0, 1.0, 0).rotX(Math.PI / 2 - 0.05).move(0, 0, 0.2); spade(m, wood); if (!s.up && wood) m.push().move(0.1, 0.9, -0.35).rotX(-Math.PI / 2).rotY(0.7), deadBird(m), m.pop(); m.pop(); } }
function soil(m, g) { const id = m.id(), o = { ...T(0.2), emis: 0.05, id }, n = 14, c = P(26, YARD.G), E = Array.from({ length: n }, (_, k) => { const a = k / n * TAU, r = 1 + 0.16 * (roll(k, 17) - 0.5), u = Math.cos(a) * 13.5 * r, v = Math.sin(a) * 13 * r, x = c[0] + Math.cos(YARD.G) * u + Math.sin(YARD.G) * v, z = c[2] + Math.sin(YARD.G) * u - Math.cos(YARD.G) * v; return [x, g(x, z) + 0.3, z]; }); const mid = [c[0], g(c[0], c[2]) + 0.45, c[2]]; for (let k = 0; k < n; k++) m.tri(mid, E[k], E[(k + 1) % n], o); }

// каменное и что останется: стена, столбы, дерево (сгорев — остов), земля, штыки лопат
export function yardStone(m, g, { hot = false, n = 0 } = {}) { wall(m, g); gate(m, g); trunk(m); soil(m, g); if (hot) { graves(m, g, n); spades(m, g, false); } return m; }
export function yardWood(m, g) { leaves(m); foliage(m); spades(m, g, true); return m; }
// упоры: стена — кругами, столбы, ствол; створки — у горючего
export const WALL_FEET = [...Array.from({ length: 37 }, (_, k) => { const [x, , z] = P(YARD.R, FROM + SPAN * (k + 0.5) / 37); return [+x.toFixed(1), +z.toFixed(1), 7.4]; }), ...[-1, 1].map(s => { const [x, , z] = P(YARD.R, YARD.G), u = s * (YARD.GAP + 2.2); return [+(x + Math.cos(YARD.G) * u).toFixed(1), +(z + Math.sin(YARD.G) * u).toFixed(1), 6]; }), [0, 0, 5]];
export const GATE_FEET = [-9, -3, 3, 9].map(u => { const [x, , z] = P(YARD.R, YARD.G); return [+(x + Math.cos(YARD.G) * u).toFixed(1), +(z + Math.sin(YARD.G) * u).toFixed(1), 5]; });
