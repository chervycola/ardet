// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Ложный город (запад 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Ночью впереди горит город: окна, зарево, дым. Подошёл — города нет: в поле ровными рядами стальные корзины с дровами, желоба с маслом, ящики с лампами у земли. Ничего не
//   гаснет: обман рассыпается сам, от расстояния. В стороне бункер: под дверью щель света, и по ней ходит тень — кто-то при деле.
//   На деле: «Морская звезда», Англия, с декабря 1940-го, после Ковентри. В чистом поле жгли поддельный пожар, чтобы бомбы упали сюда, а не на город. Загорелся настоящий
//   городок — ложный стоит тёмный и холодный: не помогло.
// Начало — середина поля. Ряды идут вдоль дороги: своя ось x повёрнута на TURN. Очертаний нашего городка здесь нет.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, hear, hit, sound } from './roadkit.js';
import { burnNow, burnsAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 };
export const DECOY = { AT: [2785, 11625], TURN: -0.29 };
const c0 = Math.cos(DECOY.TURN), s0 = Math.sin(DECOY.TURN), out = (x, z) => [x * c0 + z * s0, -x * s0 + z * c0], own = (x, z) => [x * c0 - z * s0, x * s0 + z * c0];
// корзины: четыре ряда по пять; k — рост, on — жгут ли её (шесть держат про запас: дрова сложены, не тронуты)
const SPARE = new Set([3, 6, 9, 12, 15, 18]);
export const CRIBS = Array.from({ length: 20 }, (_, i) => ({ i, x: -84 + (i % 5) * 42, z: -62 + Math.floor(i / 5) * 38, w: 7 + 1.6 * roll(i, 3), d: 5.4 + roll(i, 5), h: 7 + 3 * roll(i, 7), leg: i % 7 === 2 ? 17 : 4.5, on: !SPARE.has(i) }));
const TOWERS = [[-104, -28], [58, -84]], TROUGHS = [[-86, 24, -74, 5], [-60, 12, 26, 5], [40, 66, 26, 5]];
// бункер — через дорогу, в мире 2872,11871: отсюда и его место, и концы проводов
const HUT = [87, 246], BUNK = (([x, z]) => ({ x, z }))(own(...HUT));
// ящики с лампами: вместо окон; жмутся к своему ряду корзин — между рядами проход. В третьем ряду, где желоб, — между корзинами
export const BOXES = (() => { const L = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) if (roll(r, k + 9) > 0.16) L.push({ x: r === 2 ? (k < 5 ? -69.5 + k * 42 : 1e4) : -98 + k * 26 + 7 * roll(k, r), z: r === 2 ? 13 + 3 * roll(r, k + 3) : [-51, -13, 0, 73][r] + 2 * (roll(r, k + 3) - 0.5), y: 1.2 + 1.5 * roll(k, r + 5), w: 3 + 1.4 * roll(k, r + 7) }); return L.filter(q => q.x < 1e3); })();
export const RACKS = [[-62, -100, 3, 3], [2, -104, 4, 2], [98, -70, 3, 4], [106, -12, 2, 3], [-112, 26, 3, 2], [-21, 66, 4, 2], [42, 60, 2, 3], [-63, 58, 2, 2], [-20, -24, 2, 3], [64, -24, 3, 2]];
// когда что зажигают: сумерки — один за другим, к рассвету догорают вразнобой
const lit = (i, p) => p > 0.44 + 0.09 * roll(i, 21) && p < 0.93 + 0.06 * roll(i, 23), dark = () => burnsAt(burnNow());

function crib(m, q, g) {
  const { w, d, h, leg, i } = q, y = g(q.x, q.z), st = { ...T(0.12), id: m.id() }; m.push().move(q.x, y, q.z).rotY((roll(i, 11) - 0.5) * 0.08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * w - 0.55, -2, sz * d - 0.55, sx * w + 0.55, leg + h + 0.6, sz * d + 0.55, { ...st, skip: 'd' });
  for (const yy of [leg, leg + h * 0.5, leg + h]) { for (const s of [-1, 1]) { m.box(-w, yy - 0.4, s * d - 0.4, w, yy + 0.4, s * d + 0.4, { ...st, skip: 'lrd' }); m.box(s * w - 0.4, yy - 0.4, -d, s * w + 0.4, yy + 0.4, d, { ...st, skip: 'fbd' }); } }
  for (let k = 1; k < 6; k++) { const x = -w + k * w / 3; for (const sz of [-1, 1]) m.box(x - 0.24, leg, sz * d - 0.2, x + 0.24, leg + h, sz * d + 0.2, { ...st, skip: 'udlr' }); }
  for (let k = 0; k < 4; k += k ? 2 : 1) { const a = roll(i, k + 30), yy = leg + 1.6 + k * h * 0.2, across = k & 1, t = T(q.on ? 0.1 + 0.05 * a : 0.5 + 0.2 * a, { skip: 'd' }); for (let j = 0; j < 3; j++) { const o = (j - 1) * (across ? w * 0.62 : d * 0.62) + (a - 0.5); if (across) m.box(o - 1.2, yy - 1.1, -d * 0.86, o + 1.2, yy + 1.1, d * 0.86, t); else m.box(-w * 0.9, yy - 1, o - 1.1, w * 0.9, yy + 1, o + 1.1, t); } }
  if (leg > 9) for (const sz of [-1, 1]) for (const f of [-1, 1]) { const y0 = f > 0 ? 0 : leg, y1 = f > 0 ? leg : 0; m.tube([[-w, y0, sz * d], [w, y1, sz * d]], 0.3, 3, st); }
  if (q.on) {                                                                                 // зола: тёмное пятно под самой корзиной, рваный край светлеет к земле
    const n = 18, id = 250, dark = { tone: 0, code: C.GROUND, emis: 0.004, id }, rim = { tone: (g.tone ?? 0.3) * 0.38, code: C.GROUND, emis: 0.004, id }, P = (k, e) => { const a = k % n / n * TAU + i, u = Math.sin(a) * w * e, v = Math.cos(a) * d * 1.12 * e; return [u, g(q.x + u, q.z + v) - y + 0.35, v]; };
    const A = [], B = []; for (let k = 0; k < n; k++) { const e = 0.64 + 0.42 * roll(i, k + 50); A.push(P(k, e)); B.push(P(k, e + 0.12 + 0.4 * roll(i, k + 90) ** 2)); } for (let k = 0; k < n; k++) { const o = (k + 1) % n; m.tri([0, 0.45, 0], A[k], A[o], dark); m.quad(A[k], B[k], B[o], A[o], rim); }
  }
  m.pop();
}
function tower(m, x, z, g, s) {
  const y = g(x, z), st = { ...T(0.16), id: m.id() }; m.push().move(x, y, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.tube([[sx * 8, -2, sz * 7], [sx * 5.6, 40, sz * 5]], 0.8, 4, st);
  for (const yy of [13, 27]) { const k = 1 - yy / 40 * 0.3, a = 8 * k, b = 7 * k; for (const sz of [-1, 1]) m.box(-a, yy - 0.5, sz * b - 0.4, a, yy + 0.5, sz * b + 0.4, st); for (const sx of [-1, 1]) m.box(sx * a - 0.4, yy - 0.5, -b, sx * a + 0.4, yy + 0.5, b, st); }
  for (const sz of [-1, 1]) { m.tube([[-7.2, 13, sz * 6.3], [6.4, 27, sz * 5.6]], 0.35, 3, st); m.tube([[7.2, 13, sz * 6.3], [-6.4, 27, sz * 5.6]], 0.35, 3, st); }
  m.box(-8, 40, -7, 8, 41.2, 7, T(0.3)); m.lathe([[6.2, 41.2], [6.2, 52], [5.6, 53]], 12, { ...T(0.24), smooth: true, cap: 'u' }); m.lathe([[6.35, 45.8], [6.35, 46.6]], 12, { ...T(0.5), smooth: true });
  m.tube([[s * 6, 43, 0], [s * 10, 41, 0], [s * 10.6, 3, 0], [s * 15, 1.6, 0]], 0.7, 5, T(0.34)); for (let k = 0; k < 9; k++) m.box(-1.3, 3 + k * 4.2, 7.4 - k * 0.24, 1.3, 3.5 + k * 4.2, 8 - k * 0.24, st);
  m.pop();
}
function trough(m, [x0, x1, z, w], g) { const n = Math.max(2, Math.round((x1 - x0) / 19)), o = T(0.18, { id: m.id() }), ink = { ...NIGHT, id: m.id() }; for (let k = 0; k < n; k++) { const a = mix(x0, x1, k / n), b = mix(x0, x1, (k + 1) / n), ya = g(a, z) + 2.4, yb = g(b, z) + 2.4, W = w / 2; m.quad([a, ya, z + W], [a, ya - 2, z + W * 0.6], [b, yb - 2, z + W * 0.6], [b, yb, z + W], o); m.quad([b, yb, z - W], [b, yb - 2, z - W * 0.6], [a, ya - 2, z - W * 0.6], [a, ya, z - W], o); m.quad([a, ya - 0.7, z + W * 0.9], [b, yb - 0.7, z + W * 0.9], [b, yb - 0.7, z - W * 0.9], [a, ya - 0.7, z - W * 0.9], ink); m.box(a - 0.5, ya - 5, z - W, a + 0.5, ya, z + W, T(0.24)); } }
// бункер: бетонный лоб в насыпи, лицом к дороге; дверь закрыта
const DOOR = { w: 4.6, h: 14.5, gap: 1.1 }, SLEEVE = 7.6;
const sill = g => Math.max(...[-10, 0, 10].flatMap(x => [2, -5, -11].map(z => g(x, z)))) + 0.7;                            // порог — над землёй: свет из-под двери ложится на плиту
function bunker(m, g) {
  const x = 0, z = 0, y = sill(g), G = { tone: g.tone ?? 0.3, code: C.GROUND, emis: 0, id: 251 }, W = 31, L = 33, N = 12, J = 5, P = (a, r) => { const u = Math.cos(a) * r, v = -Math.sin(a) * r, px = u * W, pz = -2 + v * L, e = Math.cos(r * Math.PI / 2) ** 0.8; return [px, Math.max(g(x - px, z - pz) - y, -30) - 0.6 + e * 23, pz]; };
  m.push().move(x, y, z).rotY(Math.PI);
  for (let j = 0; j < J; j++) for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI, a1 = (k + 1) / N * Math.PI, r0 = j / J, r1 = (j + 1) / J; if (j) m.quad(P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0), G); else m.tri(P(a0, 0), P(a0, r1), P(a1, r1), G); }
  const con = T(0.62), D = DOOR; m.box(-17, -6, -2, -D.w, 19, 2.4, con); m.box(D.w, -6, -2, 17, 19, 2.4, con); m.box(-D.w, D.h, -2, D.w, 19, 2.4, con); m.box(-19, 19, -5, 19, 21.4, 4, T(0.72));
  for (const sx of [-1, 1]) { m.box(sx > 0 ? 15 : -19, -6, 0, sx > 0 ? 19 : -15, 13, 9, T(0.5)); m.box(sx > 0 ? 14.6 : -19.4, 13, 2.4, sx > 0 ? 19.4 : -14.6, 14, 9.6, T(0.66)); for (let k = 0; k < 4; k++) { const f = u => { const px = sx * mix(18, W, u), e = Math.cos(Math.min(1, Math.abs(px) / W) * Math.PI / 2) ** 0.8; return [px, e * 23 - 0.6 + Math.min(0, g(x - px, z + 2) - y)]; }, [a, ya] = f(k / 4), [b, yb] = f((k + 1) / 4), za = -2 + 0.55 * ya + 3, zb = -2 + 0.55 * yb + 3, P4 = [[a, g(x - a, z - za) - y - 0.8, za], [b, g(x - b, z - zb) - y - 0.8, zb], [b, yb, -2], [a, ya, -2]]; m.quad(...(sx > 0 ? P4 : P4.reverse()), G); } }
  { const id = m.id(); for (const yy of [4.6, 9.4, 14.2]) for (const sx of [-1, 1]) m.quad([sx > 0 ? D.w : -17, yy, 2.46], [sx > 0 ? 17 : -D.w, yy, 2.46], [sx > 0 ? 17 : -D.w, yy + 0.22, 2.46], [sx > 0 ? D.w : -17, yy + 0.22, 2.46], T(0.25, { id })); }   // доски опалубки
  m.box(-D.w, D.gap, -0.6, D.w, D.h, 0.4, T(0.2)); for (const yy of [3.6, 11.4]) m.box(-D.w, yy, 0.4, D.w * 0.8, yy + 1, 0.8, T(0.32)); m.box(D.w - 2.2, 6.6, 0.4, D.w - 1.4, 9, 1.3, T(0.6)); m.quad([-D.w, 0, -0.3], [D.w, 0, -0.3], [D.w, D.gap, -0.3], [-D.w, D.gap, -0.3], NIGHT);
  m.box(-15, -7, 0.5, 15, 0.02, 11, T(0.42));  
  m.push().move(9, 0, -14); m.lathe([[1.3, 11], [1.3, 25.4]], 8, { ...T(0.34), smooth: true }); m.lathe([[1.9, 17.2], [1.9, 18.2]], 8, { ...T(0.2), smooth: true }); m.lathe([[1.3, 25.4], [2.8, 25.4], [2.8, 26.4], [0, 28]], 10, { ...T(0.42), id: m.id() }); m.pop();   // продух: труба из насыпи, колпак на ней
  m.box(SLEEVE - 1.7, 0, 2.4, SLEEVE + 1.7, 1.9, 3.3, { ...T(0.12), id: m.id() }); m.pop();                                                    // короб у порога: сюда уходят провода
}
// провода: от рядов через дорогу к порогу бункера и в короб у двери. Поджигали отсюда, кнопкой
function wires(m, g) {
  const id = m.id(), step = sill(large((x, z) => g(BUNK.x + x, BUNK.z + z))) * BIG + 0.3, lay = (head, P0) => { const P = [...spline(P0.slice(0, -1).map(([x, z]) => [x, 0, z]), 3).map(([x, , z]) => [x, z]), P0.at(-1)], Q = []; for (let k = 0; k < P.length - 1; k++) { const [a, b] = [P[k], P[k + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)); for (let i = 0; i < n; i++) Q.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); } Q.push(P.at(-1)); m.tube([...head, ...Q.map(([x, z], i) => { const q = x + (i % 3 - 1) * 0.5; return [q, g(q, z) + 0.3, z]; })], 0.27, 3, { ...NIGHT, id }); };
  for (let r = 0; r < 4; r++) {
    const z = -62 + r * 38 + 8.5, X = BUNK.x - (SLEEVE - 1.2 + r * 0.8) * BIG, Z = q => BUNK.z - q * BIG, x1 = X - 0.8 * r;                    // по плите — рядком, через край и в траву
    lay([[X, step + 1.4, Z(3.2)], [X, step, Z(4.4)], [x1, step, Z(10.9)], [x1 - 0.3, g(x1, Z(11.6)) + 0.3, Z(11.6)]], [[x1 - 2, Z(14)], [BUNK.x - 26 - r * 2.4, BUNK.z - 44], [BUNK.x - 40 - r * 3, 122], [104 - r * 4, mix(118, z, 0.55)], [84 - r * 3, z + 3], [30, z + 1], [-30, z - 1], [-90, z + 1], [-92, z]]);
  }
}
// бункер — своей вещью: стоит по другую сторону дороги, начало — у его двери
export const BIG = 1.6, large = g => { const f = (x, z) => g(x * BIG, z * BIG) / BIG; f.tone = g.tone; return f; };   // дверь — в рост, с поклоном
export function buildBunker(m, g0) { m.push().rotY(DECOY.TURN).scale(BIG); bunker(m, large(turned(g0))); m.pop(); return m; }
export function buildDecoy(m, g0) { const g = turned(g0); m.push().rotY(DECOY.TURN); for (const q of CRIBS) crib(m, q, g); TOWERS.forEach(([x, z], i) => tower(m, x, z, g, i ? -1 : 1)); for (const q of TROUGHS) trough(m, q, g); wires(m, g); m.pop(); return m; }
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
// дерево: ящики и рамы со ставнями — сгорят первыми
export function buildBoxes(m, g0) {
  const g = turned(g0); m.push().rotY(DECOY.TURN);
  for (const q of BOXES) { m.push().move(q.x, g(q.x, q.z), q.z); m.box(-q.w, q.y, -2, q.w, q.y + 4.4, 2, T(0.26, { skip: 'ud' })); m.box(-q.w - 0.5, q.y + 4.4, -2.6, q.w + 0.5, q.y + 5, 2.6, T(0.4)); for (const sx of [-1, 1]) m.box(sx * (q.w - 0.8) - 0.4, -1.5, -1.4, sx * (q.w - 0.8) + 0.4, q.y, 1.4, T(0.16, { skip: 'ud' })); m.pop(); }
  for (const [x, z, nx, ny] of RACKS) { const y = g(x, z), W = nx * 4.8; m.push().move(x, y, z); const o = T(0.22, { id: m.id() }); for (let k = 0; k <= nx; k++) m.box(-W + k * 9.6 - 0.45, -2, -0.45, -W + k * 9.6 + 0.45, ny * 10 + 1.2, 0.45, o); for (let k = 0; k <= ny; k++) m.box(-W, k * 10 + 1, -0.35, W, k * 10 + 1.6, 0.35, o); for (const sx of [-1, 1]) m.tube([[sx * W, ny * 8, 0], [sx * W * 0.96, -1, -ny * 5]], 0.4, 4, o);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const cx = -W + a * 9.6 + 4.8, cy = b * 10 + 1.6; m.box(cx - 2.4, cy, -1.6, cx + 2.4, cy + 5, 1.3, T(0.3, { skip: 'ud' })); m.box(cx - 2.8, cy + 5, -2, cx + 2.8, cy + 5.4, 1.9, T(0.42, { skip: 'dlr' })); } m.pop(); }
  m.pop(); return m;
}

// ── живое ──
function tongue(m, x, y, z, w, h, ph, tk, N, J, ink) { let was = null; for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.05, w * (0.75 + 0.8 * u) * (1 - u) ** 0.7 * (1 + 0.16 * Math.sin(u * 8 - tk * 0.16 + ph))), dx = Math.sin(u * 4.6 - tk * 0.09 + ph) * w * 0.8 * u, dz = Math.cos(u * 3.9 - tk * 0.075 + ph * 1.7) * w * 0.6 * u, R = []; for (let k = 0; k < N; k++) { const a = k / N * TAU + ph; R.push([x + dx + Math.sin(a) * r, y + h * u, z + dz + Math.cos(a) * r]); } if (was) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], R[n], R[k], ink); } was = R; } }
// костёр в корзине: языков шесть вблизи, три поодаль, два — с дороги
const LICK = [[0, 0, 0.42, 1], [-0.5, 0.2, 0.3, 0.62], [0.52, -0.2, 0.32, 0.7], [-0.2, -0.6, 0.26, 0.45], [0.28, 0.6, 0.26, 0.5], [0.8, 0.35, 0.18, 0.3]];
function pyre(m, x, y, z, w, d, h, i, tk, dist) { const ink = { ...FIRE, id: m.id() }, n = dist < 75 ? 6 : dist < 240 ? 3 : 2, N = dist < 75 ? 5 : dist < 150 ? 4 : 3, J = dist < 75 ? 5 : dist < 150 ? 4 : 3; for (let k = 0; k < n; k++) { const [u, v, r, q] = LICK[k]; tongue(m, x + u * w, y - (k ? 1 : 0), z + v * d, w * r * 1.15, h * q * (0.55 + 0.6 * lungs(i + k * 31, tk)), i * 1.3 + k * 2.1, tk, N, J, ink); } }
const lungs = (i, tk) => { const f = 0.6 + 0.9 * roll(i, 41), p = roll(i, 43) * 9; return 0.72 + 0.2 * Math.sin(tk * 0.021 * f + p) + 0.13 * Math.sin(tk * 0.067 * f + p * 2) + 0.09 * Math.sin(tk * 0.19 * f + p * 3); };
// зарево: дым над полем лежит шапкой, снизу подсвечен — клубами, а не ровно; сверху его уносит тёмными хвостами
const swell = (a, u, t, i) => 0.5 + 0.2 * Math.sin(a * 3 + u * 9 - t * 0.011 + i) + 0.18 * Math.sin(a * 6 - u * 15 + t * 0.017 + i * 2) + 0.12 * Math.sin(a * 10 + u * 27 - t * 0.026);
// издали — крупные грани, каждая своим тоном; вблизи (near) — мельче, свет мягкий, нижняя кромка гаснет: иначе дым виден листами
const puff = (a, u, t, i) => 0.5 + 0.27 * Math.sin(a * 2 + u * 5 - t * 0.009 + i) + 0.23 * Math.sin(a * 5 - u * 7 + t * 0.013 + i * 2);
function pall(m, g, tk, E, k, far = 1, near = 0) {
  const id = m.id(), t = tk * (E.calm ? 0.25 : 1), wx = E.wx || 0.2, wind = E.wind || 0.2, K = near ? 64 : 48, J = 18, y0 = g(0, 0) + 46, tall = Array.from({ length: K }, (_, n) => 0.8 + 0.4 * swell(n / K * TAU * 2, 0.3, t, 4)); let was = null, u0 = 0;
  for (let j = 0; j <= J; j++) { const u = near ? (j / J) ** 1.3 : j / J, R = []; for (let n = 0; n < K; n++) { const a = n / K * TAU, s = swell(a, u, t, 0), q = (0.72 + 0.62 * s) * (0.8 + 0.5 * u) * Math.sqrt(Math.max(0, 1 - (u * 0.98) ** 3)); R.push([Math.sin(a) * 140 * q + wx * (6 + 70 * wind) * u ** 1.3, y0 + 124 * u * tall[n] - 12 * (1 - u) * (1 - s), Math.cos(a) * 108 * q - 14]); }
    if (was) for (let n = 0; n < K; n++) { const e = (n + 1) % K, a = (n + 0.5) / K * TAU; let L = 0; if (near < 1) L = (1 - near) * (1 - u) ** 1.25 * (mix(0.12, 0.14, far) + mix(0.42, 0.86, far) * cl(swell(a, u + 0.05, t, 2)) ** 1.6); if (near) { const v = (u + u0) / 2; L += near * mix(0.3, 1, smooth(v / 0.13)) * (1 - v) ** 2 * (0.1 + 0.46 * cl(puff(a, v, t, 2))); } m.quad(was[n], was[e], R[e], R[n], { tone: 0.12, code: C.GROUND, emis: 0.012 + k * L, id }); } was = R; u0 = u; }
}
function plume(m, x, y, z, H, W, i, tk, E, glow, near = 0) {
  const id = m.id(), J = near ? 12 : 9, K = near ? 10 : 7, t = tk * (E.calm ? 0.25 : 1), wx = E.wx || 0.2, wind = E.wind || 0.2; let was = null;
  for (let j = 0; j <= J; j++) { const u = j / J, r = W * (0.3 + 0.7 * u ** 0.6) * (1 - 0.94 * smooth((u - 0.62) / 0.38)), cx = x + wx * (30 + 190 * wind) * u ** 1.3 + W * 0.5 * Math.sin(u * 5 + i * 2 - t * 0.008), cz = z + W * 0.4 * Math.sin(u * 4 + i * 3 - t * 0.006), R = []; for (let k = 0; k < K; k++) { const a = k / K * TAU + i, b = r * (0.6 + 0.8 * swell(a, u * 1.6, t, i)); R.push([cx + Math.sin(a) * b, y + H * u, cz + Math.cos(a) * b]); }
    if (was) for (let k = 0; k < K; k++) { const n = (k + 1) % K, a = k / K * TAU + i; m.quad(was[k], was[n], R[n], R[k], { tone: 0.12, code: C.GROUND, emis: 0.012 + glow * (1 - u) ** 1.5 * mix(cl(swell(a, u * 1.6, t, i + 1)), 0.5 * smooth(u / 0.25) * cl(puff(a, u, t, i + 1)), near), id }); } was = R; }
}
// днём: угли дотлевают — тонкая лента, снизу сплошная; рвётся только вверху, где её треплет ветром
function wisp(m, x, y, z, H, i, tk, E) {
  const wx = E.wx || 0.3, wind = E.wind || 0.2, t = tk * (E.calm ? 0.25 : 1), id = m.id(), at = u => { const h = u * H; return [x + wx * (6 + 60 * wind) * u ** 1.5 + (Math.sin(h * 0.075 - t * 0.02 + i) * 4.6 + Math.sin(h * 0.031 - t * 0.009 + i * 3) * 6) * u ** 0.9, y + h, z + (Math.sin(h * 0.06 - t * 0.016 + i * 2) * 4 + Math.sin(h * 0.027 - t * 0.007) * 4) * u]; }, [ex, ez] = own(E.x, E.z), far = cl((Math.hypot(ex - x, ez - z) - 50) / 120), wide = u => (0.36 + 0.34 * far + 1.35 * u) * (0.8 + 0.28 * Math.sin(u * 23 - t * 0.05 + i));
  const strip = (a, b, n, K, ends) => m.tube(Array.from({ length: n + 1 }, (_, k) => at(mix(a, b, k / n))), v => Math.max(0.05, wide(mix(a, b, v)) * (ends ? 0.85 * Math.sin(Math.PI * v) ** 0.8 : Math.min(1, (1 - v) * 6))), K, { tone: 0.5, code: C.GROUND, emis: 0.38 + 0.28 * far - 0.3 * a, id });
  const top = 0.68 + 0.05 * Math.sin(t * 0.011 + i * 2); strip(0, top, 20, 4, false); for (let u = top + 0.01 + 0.015 * roll(i, 1), n = 0; u < 0.96; n++) { const l = 0.06 + 0.08 * roll(i * 7 + n, 2); strip(u, u + l, 6, 4, true); u += l + 0.008 + 0.045 * roll(i * 7 + n, 3); }
}
export function liveDecoy(m, tk, E, g0, mem) {
  const g = turned(g0), [ex, ez] = own(E.x, E.z), p = E.phase ?? 0.3, cold = dark(), D = Math.hypot(ex, ez); m.push().rotY(DECOY.TURN);
  if (!cold) {
    // костры
    for (const q of CRIBS) if (q.on && lit(q.i, p)) {
      const d = Math.hypot(ex - q.x, ez - q.z), near = d < 110, b = lungs(q.i, tk), big = 0.7 + 0.75 * roll(q.i, 45), y = g(q.x, q.z) + q.leg + q.h * 0.5, H = 24 * big * b, ink = { ...FIRE, id: m.id() };
      pyre(m, q.x, y, q.z, q.w, q.d, H, q.i, tk, d);
      if (near && !E.calm) for (let k = 0; k < 4; k++) { const u = (tk / (90 + 40 * roll(k, q.i)) + roll(q.i, k + 60)) % 1, a = roll(k, q.i + 5) * TAU, x = q.x + Math.cos(a) * (2 + 5 * u), z = q.z + Math.sin(a) * (2 + 5 * u), yy = y + H * 0.7 + 34 * u, s = 0.4 * (1 - u); m.tri([x - s, yy, z], [x + s, yy, z], [x, yy + s * 3, z], ink); } }
    // масло в желобах: низкий ровный огонь
    TROUGHS.forEach(([x0, x1, z, w], i) => { if (!lit(i + 60, p)) return; const ink = { ...FIRE, id: m.id() }, n = Math.round((x1 - x0) / 12); for (let k = 0; k < n; k++) { const x = mix(x0, x1, (k + 0.5) / n); tongue(m, x, g(x, z) + 1.6, z, w * 0.42, 3 + 5 * lungs(k + i * 20 + 100, tk), k * 1.7, tk, 4, 2, ink); } });
    // лампы за щелями
    crackle(E, mem, tk / 60, ex, ez, p);
    const far = cl((D - 180) / 320), gw = 1 + 0.7 * far, gh = 0.9 * far;                       // издали щель не тоньше точки печати
    const glow = { ...FIRE, id: m.id() }; for (let i = 0; i < BOXES.length; i++) if (lit(i + 200, p)) { const q = BOXES[i], y = g(q.x, q.z) + q.y; for (const s of [-1, 1]) { const a = q.x + s * q.w + s * 0.08, f = [[a, y + 1 - gh, 1.3 * gw], [a, y + 1 - gh, -1.3 * gw], [a, y + 3.4 + gh, -1.3 * gw], [a, y + 3.4 + gh, 1.3 * gw]].map(v => [v[0], v[1], q.z + v[2]]); m.quad(...(s > 0 ? f : f.reverse()), glow); const h = [[q.x - q.w + 1, y + 1.3 - gh, q.z + s * 2.08], [q.x + q.w - 1, y + 1.3 - gh, q.z + s * 2.08], [q.x + q.w - 1, y + 3 + gh, q.z + s * 2.08], [q.x - q.w + 1, y + 3 + gh, q.z + s * 2.08]]; m.quad(...(s > 0 ? h : h.reverse()), glow); } }
    RACKS.forEach(([x, z, nx, ny], r) => { const y = g(x, z), W = nx * 4.8; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) if (roll(r * 7 + a, b) > 0.2 && lit(300 + r * 20 + a * 4 + b, p)) { const cx = x - W + a * 9.6 + 4.8, cy = y + b * 10 + 2.2 - gh, ch = 3.8 + 2 * gh; for (const s of [-1, 1]) { const h = [[cx - 2 * gw, cy, z + (s > 0 ? 1.38 : -1.68)], [cx + 2 * gw, cy, z + (s > 0 ? 1.38 : -1.68)], [cx + 2 * gw, cy + ch, z + (s > 0 ? 1.38 : -1.68)], [cx - 2 * gw, cy + ch, z + (s > 0 ? 1.38 : -1.68)]]; m.quad(...(s > 0 ? h : h.reverse()), glow); const e = cx + s * 2.48, f = [[e, cy, z + 0.8], [e, cy, z - 1.1], [e, cy + ch, z - 1.1], [e, cy + ch, z + 0.8]]; m.quad(...(s > 0 ? f : f.reverse()), glow); } } });
  }
  m.pop();
}
export function liveBunker(m, tk, E, g0, mem) { if (dark() || Math.hypot(E.x, E.z) > 420) return; m.push().rotY(DECOY.TURN).scale(BIG); underDoor(m, tk, E, large(turned(g0)), mem); m.pop(); }
// дым — своей моделью: меняется медленно, собирается раз в несколько кадров
export function liveSmoke(m, tk, E, g0) {
  if (dark()) return; const g = turned(g0), p = E.phase ?? 0.3, all = CRIBS.filter(q => q.on), k = all.filter(q => lit(q.i, p)).length / all.length; m.push().rotY(DECOY.TURN);
  if (k > 0.1) { const D = Math.hypot(E.x, E.z), near = 1 - cl((D - 250) / 100); pall(m, g, tk, E, (0.3 + 0.7 * k) * (0.9 + 0.1 * lungs(3, tk)), cl((D - 130) / 260), near); [[-62, -36, 150, 44], [22, -50, 190, 52], [70, 2, 140, 38]].forEach(([x, z, H, W], i) => plume(m, x, g(x, z) + 120, z, H, W, i, tk, E, 0.24 * k, near)); }
  else for (const i of [2, 7, 16]) wisp(m, CRIBS[i].x, g(CRIBS[i].x, CRIBS[i].z) + CRIBS[i].leg + CRIBS[i].h, CRIBS[i].z, 90, i, tk, E);
  m.pop();
}
// треск костров: щёлкает у ближнего, гул — общий; изредка корзина оседает и звякает. За дверью — шаги
const ROAR = [1.7, b => b.hiss(1, 70, 460, 1.65, 0, 0.42, 0.7, 14).hiss(0.25, 500, 2400, 1.6, 0, 0.45, 0.8, 40)], SNAP = [0.16, b => b.grit(1, 5, 900, 4200, 2.2, 0.09).hit(0.4, [[310, 1, 0.012], [760, 0.6, 0.007]], 1)], SOLE = [0.2, b => b.hit(1, [[84, 0.8, 0.03], [170, 0.7, 0.022], [330, 0.4, 0.012]], 3.4).grit(0.25, 8, 600, 2200, 0.6, 0.06)];
function crackle(E, mem, t, ex, ez, p) {
  const L = CRIBS.filter(q => q.on && lit(q.i, p)); if (!L.length) return; let c = L[0], d = 1e9; for (const q of L) { const e = Math.hypot(q.x - ex, q.z - ez); if (e < d) { d = e; c = q; } } if (d > 230) return; const [X, Z] = out(c.x, c.z), n = Math.floor(t * 11) % 991;
  if (!(t < mem.roar)) { mem.roar = t + 1.05; sound(E, 'decoy-roar', ROAR, X, Z, { R: 230, lv: 0.05, rate: 0.85 + 0.3 * roll(n, 1) }); }
  if (!(t < mem.snap)) { mem.snap = t + 0.12 + 0.9 * roll(n, 2) ** 2; sound(E, 'decoy-snap', SNAP, X, Z, { R: 200, lv: 0.05 * (0.3 + 0.7 * roll(n, 3)), rate: 0.7 + 0.8 * roll(n, 4) }); }
  if (!(t < mem.sag)) { if (mem.sag !== undefined) hit(E, 'iron', X, Z, { R: 200, lv: 0.035, rate: 1.1 + 0.3 * roll(n, 5), soft: 1.6 }); mem.sag = t + 14 + 20 * roll(n, 6); }
}
// щель под дверью: внутри свет и двое ног. Ходит от стены к стене, постоит — и обратно
function underDoor(m, tk, E, g, mem) {
  const x = 0, z = 0, y = sill(g), w = DOOR.w, t = tk / 60, L = { ...FIRE, id: m.id() }, D = { ...NIGHT, id: m.id() };
  m.push().move(x, y, z).rotY(Math.PI); m.quad([-w + 0.2, 0.05, -0.2], [w - 0.2, 0.05, -0.2], [w - 0.2, DOOR.gap, -0.2], [-w + 0.2, DOOR.gap, -0.2], L); m.quad([-w + 0.4, 0.09, 2.6], [w - 0.4, 0.09, 2.6], [w - 0.2, 0.09, -0.1], [-w + 0.2, 0.09, -0.1], L);
  const T0 = 9, n = Math.floor(t / T0), u = t / T0 - n, a = (roll(n, 1) * 1.7 - 0.85) * (w + 3), b = (roll(n + 1, 1) * 1.7 - 0.85) * (w + 3), go = smooth((u - 0.45) / 0.42), at = mix(a, b, go), dir = Math.sign(b - a) || 1, st = go * Math.abs(b - a) / 1.7;
  { const n = go > 0 && go < 1 ? Math.floor(st) : -1; if (n >= 0 && n !== mem.sole) { const [X, Z] = out(x, z); sound(E, 'decoy-sole', SOLE, X, Z, { R: 90, lv: 0.05, rate: 0.95 + 0.1 * (n % 2) }); } mem.sole = n; }
  for (const f of [0, 1]) { const ph = (st + f) % 2, lift = go > 0 && go < 1 && ph < 1 ? Math.sin(ph * Math.PI) : 0, cx = at + dir * ((ph < 1 ? ph : 2 - ph) - 0.5) * 1.5 + (f - 0.5) * 0.7, x0 = Math.max(-w, cx - 0.62), x1 = Math.min(w, cx + 0.62); if (x1 - x0 < 0.1) continue; m.quad([x0, 0.05 + 0.5 * lift, -0.1], [x1, 0.05 + 0.5 * lift, -0.1], [x1, DOOR.gap, -0.1], [x0, DOOR.gap, -0.1], D); if (lift < 0.5) m.quad([x0 - 0.2, 0.13, 2.7], [x1 + 0.2, 0.13, 2.7], [x1, 0.13, -0.05], [x0, 0.13, -0.05], D); }
  m.pop();
}
const glowAt = (x, z, y, k) => p => { const on = dark() ? 0 : smooth((p - 0.46) / 0.08) * (1 - smooth((p - 0.93) / 0.06)), [X, Z] = out(x, z); return { x: X, y, z: Z, k: k * on }; };
const BW = out(BUNK.x, BUNK.z), foot = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; }, row = (x0, x1, z, r) => { const n = Math.max(1, Math.ceil((x1 - x0) / (r * 1.7))); return Array.from({ length: n + 1 }, (_, k) => foot(mix(x0, x1, k / n), z, r)); };
const FEET = [...CRIBS.map(q => foot(q.x, q.z, q.leg > 9 ? 11.5 : 8)), ...TOWERS.map(([x, z]) => foot(x, z, 11)), ...TROUGHS.flatMap(([x0, x1, z]) => row(x0 + 2, x1 - 2, z, 3.4))];
const RACK_FEET = [...BOXES.map(q => foot(q.x, q.z, 3.6)), ...RACKS.flatMap(([x, z, nx, ny]) => [...row(x - nx * 4.8, x + nx * 4.8, z, 4.4), foot(x - nx * 4.7, z - ny * 3, 2.6), foot(x + nx * 4.7, z - ny * 3, 2.6)])];
// насыпь — дугой по склону, где он уже по пояс; лоб и крылья — вдоль стены, порог открыт
const BUNK_FEET = [...Array.from({ length: 11 }, (_, k) => { const a = k / 10 * Math.PI; return [Math.cos(a) * 18.5, -3 - Math.sin(a) * 19, 7.4]; }), ...[-1, 1].flatMap(s => [[s * 21, 0, 7], [s * 17, 2, 5.4], [s * 17, 7, 5.4], [s * 11, 0, 5.6], [s * 5.5, 0, 5.6]]), [0, 0, 5.6]].map(([dx, dz, r]) => foot(-dx * BIG, -dz * BIG, +(r * BIG).toFixed(1)));
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_decoy', DECOY.AT, { stone: true }, buildDecoy, 1, [0, 0], FEET, [-136, 146, -128, 112], { live: liveDecoy, lives: [], view: [170, 4], lamps: [[-56, -44, 26, 1.1], [44, -50, 26, 1.1], [-24, 26, 24, 1.05], [62, 22, 24, 1.05]].map(([x, z, y, k], i) => ({ x, y, z, r: 150, k, breath: 0.16, flicker: 0.12, ph: i * 0.37, dot: false, at: glowAt(x, z, y, k), stop: p => p })) }],
  ['path_decoy_boxes', DECOY.AT, { of: 'path_decoy' }, buildBoxes, 1, [0, 0], RACK_FEET, null, { live: liveSmoke, lives: [], own: d => (d < 500 ? 4 : d < 1200 ? 12 : 60) }],
  ['path_decoy_bunker', [Math.round(DECOY.AT[0] + BW[0]), Math.round(DECOY.AT[1] + BW[1])], { stone: true, of: 'path_decoy' }, buildBunker, 1, [0, 0], BUNK_FEET, [-56, 56, -34, 62], { live: liveBunker, lives: [], view: [70, 1], floor: (x, z, g0) => { const [a, b] = own(x, z); return Math.abs(a) < 15 * BIG && b < -0.4 && b > -11 * BIG ? sill(large(turned(g0))) * BIG : undefined; }, floorBox: [-30, 30, -28, 12] }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
