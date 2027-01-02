// ═══════════════════════════════════════
// СИДЯЩИЙ ИЗДАЛИ — путь «Пустое место», станция «Трон без Будды» (кольцо 1, восток, бугор у дороги за заставой). С дороги видно: под зонтом кто-то сидит и ждёт. Подходишь —
// никого: подушка там, где спина, венок там, где голова, следы там, где ноги. Отошёл, обернулся — он опять сидит. Место держат, а сидящего сложил глаз.
//   На деле: в раннем буддийском искусстве учителя обозначали пустым троном, следами и зонтом над пустым местом; о том, почему, спорят до сих пор, и вещь стороны не берёт. Плита —
//   мерой и узором ваджрасаны в Бодх-Гае (гуси по краю, двойная кайма, круг), четыре пилястры и следы на ступени — Бхархут, подушки — круг Амаравати. Белая ткань, лотосы и
//   красные нити — наше допущение. Святыня: на следы и на сиденье не пускают упоры, подписей нет.
//   Дальше NEAR древко, обе подушки и венок печатаются одним номером контура, без швов и лепестков, — выходит один человек. Ближе у каждой вещи свой номер, кант, стёжка, лепестки.
//   Венок одинаков с обеих сторон, поэтому лицом он сидит и к идущему туда, и к идущему обратно. Складывается фигура только вдоль дороги: чужого перед бугром не ставить.
// Оси: +x — восток, лицо сиденья; +z — юг, к дороге; 0 — верх бугра. Черновик и кадры — проба помощника 28.12.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), TAU = Math.PI * 2, hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export const SEAT = { NEAR: 130, OUT: 140, TOP: 8.6, L: 33.4, W: 19.6, POST: [-7.4, 0.65], UMB: [41, 17, 5.4], BACK: [11.6, 11.4, 3.6, -4.6], PAD: [18.5, 3.7], WREATH: [0.6, 23.4, 3.0, 1.45, 15], ST: 0.5, ONE: 205 };
const WHITE = { tone: 0.95, code: 0, emis: 0.2 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };

// ── камень ── цоколь, тулово с пилястрами, плита, ступень со следами, две плошки: огонь его не берёт
export function buildSeatStone(m, g) {
  const S = SEAT.ST, y1 = SEAT.TOP, y0 = y1 - 2.1, hx = SEAT.W / 2, hz = SEAT.L / 2;
  m.box(-hx + 1, Math.min(0, g(0, hz), g(0, -hz), g(-hx, 0), g(hx, 0)) - 1, -hz + 1, hx - 1, 1.2, hz - 1, T(S - 0.06)); m.box(-hx + 2, 1.2, -hz + 2, hx - 2, y0, hz - 2, T(S - 0.16));
  for (const sx of [-1, 1]) for (const z of [-hz + 3.3, -4.6, 4.6, hz - 3.3]) m.box(sx > 0 ? hx - 2 : -hx + 1.3, 1.2, z - 1.5, sx > 0 ? hx - 1.3 : -hx + 2, y0, z + 1.5, T(S));
  m.box(-hx, y0, -hz, hx, y1, hz, T(S + 0.04)); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) goose(m, -hx + 2 + k * 3.1, y0 + 0.25, s * (hz + 0.04), s);
  const ln = (x0, z0, x1, z1) => m.quad([x0, y1 + 0.05, z1], [x1, y1 + 0.05, z1], [x1, y1 + 0.05, z0], [x0, y1 + 0.05, z0], T(0.08));
  for (const d of [1, 2.2]) { ln(-hx + d, hz - d - 0.3, hx - d, hz - d); ln(-hx + d, -hz + d, hx - d, -hz + d + 0.3); ln(-hx + d, -hz + d, -hx + d + 0.3, hz - d); ln(hx - d - 0.3, -hz + d, hx - d, hz - d); }
  for (const [r0, r1] of [[3.9, 4.25], [2.9, 3.1]]) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = (k + 1) / 20 * TAU, q = (r, u) => [2.8 + Math.sin(u) * r, y1 + 0.05, Math.cos(u) * r]; m.quad(q(r0, a), q(r0, b), q(r1, b), q(r1, a), T(0.08)); }
  m.box(hx, -1, -7.5, hx + 9.5, 3, 7.5, T(S + 0.04)); m.quad([hx + 8.5, 3.03, 4], [hx + 9.5, 3.03, 4], [hx + 9.5, 3.03, -4], [hx + 8.5, 3.03, -4], T(0.92)); for (const s of [-1, 1]) sole(m, hx + 4.8, 3, s * 2.7);   // край ступени стёрт до кости
  for (const x of [13, -13]) { m.push().move(x, g(x, 20), 20).lathe([[1.2, -0.4], [1.2, 0], [0.9, 0.4], [0.65, 2.0], [0.8, 2.6], [1.55, 3.4], [1.5, 3.65]], 10, T(0.35)).pop(); }
  return m;
}
function goose(m, x, y, z, s) { const q = (x0, y0, x1, y1) => { const a = [x + x0, y + y0, z], b = [x + x1, y + y0, z], c = [x + x1, y + y1, z], d = [x + x0, y + y1, z]; s > 0 ? m.quad(a, b, c, d, T(0.08)) : m.quad(b, a, d, c, T(0.08)); }; q(0, 0.55, 1.5, 1.05); q(-0.35, 0.8, 0.2, 1.15); q(1.3, 0.8, 1.6, 1.55); q(1.35, 1.35, 1.95, 1.6); q(0.55, 0.1, 0.7, 0.6); q(0.95, 0.1, 1.1, 0.6); }   // гуси фриза идут на восток
function sole(m, x, y, z) {
  const P = [[-3.2, 0.7], [-2.9, 1.0], [-2, 1.12], [-0.6, 0.95], [0.8, 1.05], [1.9, 1.25], [2.4, 1.15]], o = T(0.06), s = z > 0 ? 1 : -1; for (let k = 0; k < P.length - 1; k++) { const [a, wa] = P[k], [b, wb] = P[k + 1]; m.quad([x + a, y + 0.06, z + wa], [x + b, y + 0.06, z + wb], [x + b, y + 0.06, z - wb], [x + a, y + 0.06, z - wa], o); }
  for (let i = 0; i < 5; i++) { const zz = z + s * (-0.95 + i * 0.47), xx = x + 2.85 - i * 0.13, r = i ? 0.22 : 0.34; m.box(xx - r, y, zz - r * 0.8, xx + r, y + 0.07, zz + r * 0.8, o); }
}
// ── древко с гнездом ── стоит; остальное белое — живое
export function buildSeat(m) { const [x, r] = SEAT.POST, [uy, , uh] = SEAT.UMB; m.push().move(x, SEAT.TOP, 0); m.box(-1.6, 0, -1.6, 1.6, 0.9, 1.6, T(SEAT.ST - 0.1)); m.lathe([[r * 1.15, 0.9], [r, uy + uh - SEAT.TOP]], 8, { smooth: true, ...WHITE, id: SEAT.ONE }); m.pop(); return m; }
export function umbrella(m) {
  const [, r, h] = SEAT.UMB, n = 16, S = SEAT.ST, top = m.id(), low = m.id(), q = (rr, u) => [Math.sin(u) * rr, h * (1 - Math.pow(rr / r, 1.7)), Math.cos(u) * rr], dn = v => [v[0], v[1] - 0.25, v[2]];
  for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; for (const [r0, r1] of [[0.4, r * 0.35], [r * 0.35, r * 0.7], [r * 0.7, r]]) { m.quad(q(r1, a), q(r1, b), q(r0, b), q(r0, a), T(S + 0.12 + (k % 2) * 0.1, { id: top })); m.quad(dn(q(r1, b)), dn(q(r1, a)), dn(q(r0, a)), dn(q(r0, b)), T(S + 0.16, { id: low })); }
    const A = q(0.8, a), B = q(r * 0.5, a), D = q(r, a), E = q(r, b); m.tube([[A[0], A[1] - 0.5, A[2]], [B[0], B[1] - 0.45, B[2]], [D[0], D[1] - 0.4, D[2]]], 0.22, 4, T(0.08)); m.quad([D[0], -0.1, D[2]], [E[0], -0.1, E[2]], [E[0], -1.6, E[2]], [D[0], -1.6, D[2]], T(S + 0.2)); }
  m.push().move(0, h, 0).lathe([[0.9, -0.2], [1.3, 0.8], [0.8, 1.9], [0.15, 3.2]], 8, { smooth: true, ...T(S) }).pop();
}
// подушка спины: верхние углы скруглены — это плечи
function backPillow(m, near) {
  const [w, h, t, x] = SEAT.BACK, J = 8, K = 20, rings = []; m.push().move(x, SEAT.TOP, 0).rotZ(0.15);
  for (let j = 0; j <= J; j++) { const v = -1 + 2 * j / J, s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 4)), 0.5) * 0.98 + 0.02, ring = []; for (let k = 0; k < K; k++) { const a = k / K * TAU, c = Math.cos(a), si = Math.sin(a), yy = Math.sign(c) * Math.pow(Math.abs(c), 0.55); ring.push([v * t / 2, h / 2 + yy * h / 2 * s, -Math.sign(si) * Math.pow(Math.abs(si), 0.55) * w / 2 * s * (1 - 0.09 * Math.max(0, yy))]); } rings.push(ring); }
  m.loft(rings, { ...WHITE, id: near ? 206 : SEAT.ONE, cap: 'ab' });
  if (near) for (const sx of [-1, 1]) { const X = (y, z) => { const v = Math.max(Math.abs((y - h / 2) / (h / 2)), Math.abs(z / (w / 2))); return sx * (t / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, v), 2.2)), 0.5) * 0.98 + 0.06); }, line = f => m.tube(Array.from({ length: 9 }, (_, k) => { const [y, z] = f(k / 8); return [X(y, z), y, z]; }), 0.07, 3, T(0.12)); for (const z of [-0.5, 0, 0.5]) line(u => [h * (0.13 + 0.74 * u), z * w / 2]); for (const y of [0.32, 0.55, 0.78]) line(u => [h * y, w / 2 * (-0.78 + 1.56 * u)]); }   // стёжка прямая
  m.pop();
}
function seatPad(m, near) {
  const J = 6, K = 24, rings = [], cx = 2.6, dx = 12.4, [dz, h] = SEAT.PAD, y = SEAT.TOP, P = (k, sc, yy) => { const a = k / K * TAU, c = Math.cos(a), si = Math.sin(a); return [cx + Math.sign(si) * Math.sqrt(Math.abs(si)) * dx / 2 * sc, yy, Math.sign(c) * Math.sqrt(Math.abs(c)) * dz / 2 * sc]; };
  for (let j = 0; j <= J; j++) { const u = j / J, sc = Math.pow(Math.sin(Math.PI * (0.1 + 0.8 * u)), 0.4); rings.push(Array.from({ length: K }, (_, k) => P(k, sc, y + h * u))); } m.loft(rings, { ...WHITE, id: near ? 207 : SEAT.ONE, cap: 'b' });   // без вмятины: на ней не сидели
  if (near) { for (const [sc, yy, t] of [[1.005, y + h * 0.5, 0.11], [0.74, y + h + 0.02, 0.08]]) for (let k = 0; k < K; k++) m.tube([P(k, sc, yy), P(k + 1, sc, yy)], t, 3, T(0.1)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.push().move(cx + a * dx * 0.47, y + h * 0.5, b * dz * 0.48).lathe([[0.1, 0], [0.42, -0.35], [0.5, -1.4], [0.1, -1.55]], 6, T(0.12)).pop(); }
}
// венок лотосов поперёк дороги: овал с дырой; вблизи — лепестками
function wreath(m, near) {
  const [, , R, t, N] = SEAT.WREATH, RY = R * 1.2, n = 20, one = near ? { ...WHITE, tone: 0.6, id: 208 } : { ...WHITE, id: SEAT.ONE };
  m.tube(Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU; return [0, Math.cos(a) * RY, Math.sin(a) * R]; }), t * 0.62, 6, one);
  for (let k = 0; k < N; k++) { const a = (k + 0.5) / N * TAU, r = t * (k % 2 ? 1.12 : 0.92), off = (hh(k, 1, 5) - 0.5) * 0.5; m.push().move((hh(k, 2, 5) - 0.5) * 0.4, Math.cos(a) * (RY + off), Math.sin(a) * (R + off)); if (!near) m.rotX(a).lathe([[0, -r * 0.9], [r * 0.7, -r * 0.55], [r, 0], [r * 0.7, r * 0.55], [0, r * 0.9]], 6, one); else lotus(m, r * 1.12, k % 2 ? 1 : -1, hh(k, 3, 5)); m.pop(); }
  m.push().move(0, -RY - t * 0.75, 0).lathe([[0, -1.3], [0.55, -0.75], [0.7, 0], [0.3, 0.5]], 8, { smooth: true, ...RED }).pop();
}
function lotus(m, r, s, ph) {
  m.push(); if (s < 0) m.rotY(Math.PI); m.rotX(ph * 1.2);
  for (const [n, r0, r1, x0, x1, w, id] of [[8, 0.2, 1.05, -0.1, 0.25, 0.36, m.id()], [6, 0.12, 0.72, 0.1, 0.75, 0.3, m.id()]]) for (let k = 0; k < n; k++) { const a = (k + (n === 6 ? 0.5 : 0)) / n * TAU, c = Math.cos(a), q = Math.sin(a), P = (rr, dx, ww) => [dx * r, c * rr * r - q * ww * r, q * rr * r + c * ww * r], A = P(r0, x0, 0), B = P((r0 + r1) * 0.55, (x0 + x1) / 2, w * 0.62), D = P(r1, x1, 0), E = P((r0 + r1) * 0.55, (x0 + x1) / 2, -w * 0.62), o = { ...WHITE, id: (id + k) % 250 + 1, tone: 0.95 - (k % 2) * 0.12, emis: 0.34 }; m.quad(A, B, D, E, o); m.quad(E, D, B, A, o); }
  m.push().rotZ(-Math.PI / 2).lathe([[0.24 * r, 0.05], [0.26 * r, 0.42 * r], [0, 0.46 * r]], 6, T(0.2)).pop(); m.pop();
}
// ── живое ── шаг решает, кто под зонтом; ветер клонит зонт и качает венок — издали сидящий чуть ведёт головой; плошки горят от сумерек до рассвета, у стоящего рядом пламя не дрожит
const made = {}; const part = (k, f) => made[k] || (made[k] = (() => { const q = new Mesh(); f(q); return q; })());
export function liveSeat(m, tk, E, gm, mem) {
  const d = Math.hypot(E.x, E.z); mem.near = mem.near ? d < SEAT.OUT : d < SEAT.NEAR; const near = mem.near, [uy] = SEAT.UMB, [wx, wy, R] = SEAT.WREATH, wind = Math.min(1, E.wind || 0), sway = 0.026 * wind * Math.sin(tk * 0.021), cy = wy - uy;
  m.push().move(SEAT.POST[0], uy, 0).rotX(sway).stamp(part('umb', umbrella)).pop();
  const K = { keep: true }; m.stamp(part('back' + near, q => backPillow(q, near)), K).stamp(part('pad' + near, q => seatPad(q, near)), K);   // номера — как в заготовках: издали все белые вещи одного с древком
  m.push().move(wx, uy, 0).rotX(sway * 1.4); for (const sz of [-1, 1]) m.tube([[0, cy + R * 1.2 * 0.92, sz * R * 0.4], [-0.6, 3.2, sz * 5]], 0.09, 4, RED); m.move(0, cy, 0).rotY(0.1 * wind * Math.sin(tk * 0.013 + 1)).stamp(part('wreath' + near, q => wreath(q, near)), K).pop();
  if (E.sky && (E.sky.night || E.sky.moon > 0 || E.sky.sun < 0.4)) for (const x of [13, -13]) { const f = 1 + (E.still > 2.5 && d < 70 ? 0 : 0.12) * Math.sin(tk * 0.31 + x) * Math.sin(tk * 0.17); m.push().move(x, gm(x, 20), 20).lathe([[0.12, 3.5], [0.46, 4.1], [0.3, 5.0 * f], [0, 6.0 * f]], 6, { smooth: true, tone: 1, code: C.CANDLE, emis: 1 }).pop(); }
}
export const SEAT_FEET = [[-10.5, 20, -17.5, 17.5], [13, 20, 2], [-13, 20, 2]];
