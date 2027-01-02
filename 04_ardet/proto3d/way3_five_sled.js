// ═══════════════════════════════════════
// ЗА ПОМОСТОМ (way3_five.js) — тройка, сани, овчины, шапки и кандалы. Они приехали раньше приговора: на полости лежит снег, а лошади успели съесть сено.
//   На деле: после помилования каждому дали арестантскую шапку, овчинный тулуп и сапоги, на середину эшафота бросили груду кандалов, заковали Петрашевского и прямо с площади увезли с фельдъегерем в Сибирь.
//   Лошади живые, и их три: белый коренник под дугой, чёрная и серая по бокам. Переступают, дышат паром, под дугой изредка звякает колокольчик — с лица помоста это всё, что от них слышно и видно.
//   Подходит огонь — тройка уходит, пока на неё не смотрят; кандалы остаются.
// Оси — помоста: +x — вправо, +z — к дороге; тройка стоит вдоль помоста, головами к −x
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll } from './roadkit.js';
import { nag } from './way3_horse.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, SNOW = { tone: 0.95, code: C.GROUND, emis: 0 };
// где стоит: сани — середина кузова, HORSE — середина тройки; IRONS — куча кандалов на снегу
export const SLED = { X: 18, Z: -43, HORSE: -12, IRONS: [24, -67], BELL: [-22.6, 30, -43] };

// ── ЛОШАДИ ── те же, что на востоке (way3_horse.js nag), только почтовые — помельче. Коренник белый, крупнее и впереди; пристяжные — чёрная к полю и серая — на полкорпуса сзади, разведены и смотрят наружу, как их и запрягают: за первой видны две другие
// [назад от HORSE, вбок, масть, которая, поворот, мера, на сколько ниже держит голову]
export const TRIO = [[0, 0, 'white', 0, 0, 0.96, -0.1], [6, -15, 'black', 1, -0.24, 0.88, 0.34], [3, 11.4, 'grey', 2, 0.15, 0.88, -0.14]];
// кнутовище дыма — пар от морды: два-три клуба, тает
function breath(m, [x, y, z], t, seed) { const u = ((t + seed * 1.3) % 3.4) / 1.9; if (u > 1) return; for (let j = 0; j < 3; j++) { const v = u - j * 0.14; if (v <= 0) continue; const r = (0.5 + 3.1 * v) * (1 - 0.25 * j), e = 0.62 * (1 - v) * (1 - v * 0.4); if (e < 0.05) continue; m.push().move(x + 2 + 7 * v, y + 1.6 + 5 * v * v + j, z + Math.sin(seed + j) * v * 2).lathe([[0, -r], [r * 0.8, -r * 0.5], [r, 0.1], [r * 0.7, r * 0.7], [0, r]], 7, { tone: 0.2, code: C.GROUND, emis: e, id: 251 }).pop(); } }
// сбруя коренника: хомут, дуга с колокольчиком
const ARC = u => { const f = mix(-0.08, 1.08, u) * Math.PI; return [0, 13.2 + 19 * Math.sin(Math.max(0, Math.min(Math.PI, f))) ** 0.8 - (f < 0 || f > Math.PI ? 1.6 : 0), -6.6 * Math.cos(f)]; };
function harness(m, swing) {
  m.push().move(9.8, 16.6, 0).rotZ(0.56); m.tube(Array.from({ length: 15 }, (_, k) => { const f = k / 14 * TAU; return [0, 7 * Math.cos(f), 5.1 * Math.sin(f)]; }), 0.8, 5, { ...T(0.2), id: m.id() }); m.pop();
  m.push().move(10.6, 0, 0); m.tube(Array.from({ length: 17 }, (_, k) => ARC(k / 16)), 0.72, 5, { ...BONE, id: m.id(), cap: true }); for (let k = 2; k < 15; k += 2) m.tube([ARC(k / 16 - 0.012), ARC(k / 16 + 0.012)], 0.78, 5, { ...NIGHT, id: m.id() });
  m.push().move(0, 31.4, 0).rotZ(swing); m.lathe([[1.5, -3.4], [1.05, -2.2], [0.75, -0.9], [0.25, -0.3]], 9, { ...BONE, smooth: true, id: m.id() }); m.poly(m.ring(9, -3.3, 1.35), NIGHT); m.pop(); m.pop();
}
// ── САНИ ── полозья загнуты, кузов плетёный, внутри сено, овчины, шапки; на всём — снег
function body(m) {
  const wood = T(0.5); for (const s of [-1, 1]) { m.sweep([[19, 0.8, s * 7], [0, 0.7, s * 7], [-13, 0.8, s * 7], [-20.5, 3.4, s * 6.8], [-23.4, 9.6, s * 6.4], [-20.4, 14, s * 6.1], [-17.4, 12.4, s * 6]], 0.85, 5, { ...T(0.42), id: m.id(), fine: 2, cap: 'ab' }); for (const x of [-9, 2, 13]) m.tube([[x, 0.8, s * 7], [x, 5, s * 6]], 0.6, 5, T(0.4)); }
  const at = (x, v, s) => [x + v * (x > 0 ? 1.6 : -1.2) * Math.abs(x) / 14, mix(4.6, 11.6, v) + 1.6 * v * Math.max(0, (x - 6) / 10) ** 2, s * mix(6, 8.2, v)], N = 8, X = i => mix(-12.6, 17, i / N);                                                                   // борт
  for (const s of [-1, 1]) { const id = m.id(), id2 = m.id(); for (let i = 0; i < N; i++) { const q = [at(X(i), 0, s), at(X(i + 1), 0, s), at(X(i + 1), 1, s), at(X(i), 1, s)]; m.quad(...(s > 0 ? q : q.slice().reverse()), { ...wood, id }); m.quad(...(s > 0 ? q.slice().reverse() : q), { ...T(0.24), id: id2 }); } for (const v of [0.34, 0.68]) m.tube(Array.from({ length: N + 1 }, (_, i) => at(X(i), v, s * 1.01)), 0.24, 3, T(0.3)); for (let i = 0; i <= N; i++) m.tube([at(X(i), 0, s * 1.01), at(X(i), 1.03, s * 1.01)], 0.34, 3, T(0.66)); m.tube(Array.from({ length: N + 1 }, (_, i) => at(X(i), 1.03, s)), 0.62, 6, { ...T(0.62), id: m.id(), cap: true }); }
  { const q = [at(-12.6, 0, 1), at(-12.6, 1, 1), at(-12.6, 1, -1), at(-12.6, 0, -1)]; m.quad(...q.slice().reverse(), wood); m.quad(...q, T(0.24)); } m.quad([-12.6, 4.6, 6], [17, 4.6, 6], [17, 4.6, -6], [-12.6, 4.6, -6], T(0.3)); m.quad([-13, 8.6, 7], [17.5, 8.6, 7], [17.5, 8.6, -7], [-13, 8.6, -7], { ...T(0.6), id: m.id() });
  // спинка — высокая, с загибом
  { const B = [[17, 4.6, 6], [19.4, 13, 8], [22.6, 22.5, 7.2], [25.4, 25.4, 6]], id = m.id(); for (let i = 0; i < 3; i++) { const [a, b] = [B[i], B[i + 1]]; m.quad([a[0], a[1], -a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], { ...T(0.34), id }); m.quad([a[0] + 0.5, a[1], a[2]], [a[0] + 0.5, a[1], -a[2]], [b[0] + 0.5, b[1], -b[2]], [b[0] + 0.5, b[1], b[2]], { ...wood, id }); } for (const s of [-1, 1]) m.tube(B.map(q => [q[0], q[1], s * q[2]]), 0.6, 5, { ...T(0.62), id: m.id(), cap: true }); }
  // овчины: тулупы сложены стопкой, кожей вверх, мех торчит по краям
  for (let k = 0; k < 4; k++) { const y = 9 + k * 3, n = 18, w = 6.9 - k * 0.45, l = 7.9 - k * 0.4, cx = 9 + 1.1 * (roll(k, 8) - 0.5), tw = 0.12 * (roll(k, 9) - 0.5), id = m.id(), P = (i, r, h) => { const f = i / n * TAU, c = Math.cos(f), s = Math.sin(f), X = Math.sign(c) * Math.abs(c) ** 0.6 * l * r, Z = Math.sign(s) * Math.abs(s) ** 0.6 * w * r; return [cx + X + Z * tw, y + h + 0.35 * Math.sin(X * 0.5 + k) * r, Z - X * tw]; }; m.loft([[0.94, 0.1], [1, 1], [0.97, 2], [0.8, 2.7], [0.4, 3]].map(([r, h]) => Array.from({ length: n }, (_, i) => P(n - i, r, h))), { tone: k % 2 ? 0.42 : 0.58, code: 0, emis: 0, hatch: 'ring', id, cap: 'b' });
    const fur = { ...BONE, id: m.id() }, N = 46, Q = (j, r, h) => P(j / N * n, r, h); for (let j = 0; j < N; j++) { const r = q => (q % 2 ? 1.03 : 1.1 + 0.07 * roll(q % N, k + 9)), d = q => (q % 2 ? 0.1 : -0.5 - 0.6 * roll(q % N, k + 21)), A = [Q(j + 1, 0.97, 1.25), Q(j, 0.97, 1.25), Q(j, r(j), d(j)), Q(j + 1, r(j + 1), d(j + 1))]; m.quad(...A, fur); } }
  m.sweep([[6, 20.6, 6.6], [6.4, 16, 8.9], [5.6, 11, 9.6], [6, 6.6, 9.4]], u => [1.8 - 0.2 * u, 1.3], 7, { ...T(0.5), hatch: 'ring', id: m.id(), fine: 2, cap: 'ab' }); m.push().move(6, 6.2, 9.4).lathe([[2.3, -0.7], [2.4, 0.5], [1.9, 1]], 9, { ...BONE, id: m.id() }).pop();                          // рукав тулупа свесился за борт
  // шапки: круглые, с опушкой — кучей в ногах
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 1.5 + 0.46 * k : 0; m.push().move(-5.6 + Math.cos(a) * r * 0.9, 10.2 + Math.max(0, 4.4 - r * 1.05) + 0.3 * roll(k, 4), Math.sin(a) * r).rotX(0.8 * (roll(k, 5) - 0.5)).rotZ(0.8 * (roll(k, 6) - 0.5)); m.lathe([[1.95, 0], [2.2, 0.55], [2.05, 1.2]], 8, { ...BONE, id: m.id() }); m.lathe([[1.75, 1.1], [1.55, 2.3], [0, 2.9]], 8, { ...T(0.26), id: m.id() }); m.pop(); }
  // снег на спинке: стоят давно
  m.sweep([[24, 26.1, -6.6], [24.4, 26.6, 0], [24, 26.1, 6.6]], u => [1.7 * Math.sin(Math.PI * mix(0.1, 0.9, u)) + 0.3, 1], 7, { ...SNOW, id: m.id(), fine: 3, cap: 'ab' });
}
// ── КАНДАЛЫ ── два кольца и цепь; кучей на снегу
function iron(m, seed, soot) {
  const o = T(soot ? 0.3 : 0.24, { emis: 0.03 }), ring = (x, y, z, r, a, b, n, k) => { m.push().move(x, y, z).rotY(a).rotX(b); m.tube(Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * TAU) * r, 0, Math.sin(i / n * TAU) * r]), 0.34, k, { ...o, id: m.id() }); m.pop(); };
  ring(-4, 0.5, 0, 1.5, 0.3 + seed, 0.14, 9, 4); ring(4, 0.5, 0.8, 1.5, 1.2 + seed, -0.16, 9, 4); ring(0, 0.4, 1.9 * Math.sin(seed * 3), 0.8, 0, 0.2, 6, 3);
  for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7, x = mix(-2.6, 2.6, u), z = 1.9 * Math.sin(seed * 3) * Math.sin(Math.PI * u) + 0.5 * Math.sin(k * 2 + seed), a = k % 2 ? 1.3 : 0.1; m.push().move(x, 0.35, z).rotY(a * 0.6).rotX(a); m.tube([[-0.55, 0, 0], [0, 0, 0.3], [0.55, 0, 0], [0, 0, -0.3], [-0.55, 0, 0]], 0.14, 3, { ...o, id: m.id() }); m.pop(); }
}
export function irons(m, G, soot = false) { const [X, Z] = SLED.IRONS; for (let k = 0; k < 8; k++) { const a = k * 2.4, r = k ? 1.5 + 0.75 * k : 0; m.push().move(X + Math.cos(a) * r, G(X + Math.cos(a) * r, Z + Math.sin(a) * r) + (k < 4 ? 1.3 - 0.3 * k : 0.15) + (soot ? 0 : 1.1), Z + Math.sin(a) * r * 0.8).rotY(k * 1.9); iron(m, k, soot); m.pop(); } }
const stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
// тройка с санями: t — часы, ring — колокольчик ещё качается (0…1), far — издали лошади стоят
export const sleigh = (m, G) => { m.push().move(SLED.X, G(SLED.X, SLED.Z) + 1.2, SLED.Z).scale(0.82, 1, 1); m.stamp(part('сани', body)); m.pop(); };
export function sled(m, G, t, ring, far) {
  const y = G(SLED.X, SLED.Z) + 1.2, out = []; for (const [x, z, coat, i, yaw, k, low] of TRIO) {
    const T0 = far ? i : t, nod = cl(0.28 + 0.3 * Math.sin(T0 * 0.23 + i * 2.1) + 0.24 * Math.sin(T0 * 0.11 + i)), lift = smooth((Math.sin(T0 * 0.31 + i * 1.7) - 0.86) * 7), ear = 0.5 * smooth(1 - Math.abs(((T0 + i * 3.1) % 7.7) - 7) / 0.22);
    m.push().move(SLED.HORSE + x, G(SLED.HORSE + x, SLED.Z + z) + 1.1, SLED.Z + z).rotY(Math.PI + yaw); m.push().rotY(Math.PI / 2).scale(k); const N = nag(m, { coat, bow: low + 0.16 * nod, br: 0.014 * Math.sin(T0 * 1.5 + i), ear, tail: 0.5 * Math.sin(T0 * 0.8 + i * 2), turn: 0.22 * Math.sin(T0 * 0.21 + i * 2), lift }); m.pop();
    const P = [N[2] * k + 0.6, N[1] * k - 0.4, -N[0] * k]; if (!i) harness(m, 0.5 * ring * Math.sin(t * 9)); if (!far) breath(m, P, t, i); m.pop(); out.push(P); }
  // оглобли от саней к хомуту, постромки пристяжных — с их внутренней стороны
  for (const s of [-1, 1]) m.tube([[SLED.X - 13, y + 6.4, SLED.Z + s * 6.2], [SLED.HORSE - 9.4, y + 13.4, SLED.Z + s * 6.2]], 0.62, 5, { ...T(0.5), id: m.id() });
  for (const [x, z, , i, yaw] of TRIO) if (i) { const s = Math.sign(z), at = (f, h, d) => [SLED.HORSE + x - Math.cos(yaw) * f, y + h, SLED.Z + z + Math.sin(yaw) * f - s * d]; m.tube([[SLED.X - 12, y + 5, SLED.Z + s * 7], at(-12, 12.4, 5), at(2, 14, 5.4), at(9, 15.4, 4.6)], 0.26, 4, { ...T(0.3), id: m.id() }); }
  return out;
}
// ушли: два следа от полозьев
export function tracks(m, G) { const o = { tone: 0.2, code: C.GROUND, emis: 0.0012, id: 251 }; for (const s of [-1, 1]) for (let x = 36; x > -50; x -= 6) { const z = SLED.Z + s * 7, V = (a, b) => [a, G(a, b) + 1.35, b]; m.quad(V(x - 6, z + 0.7), V(x, z + 0.7), V(x, z - 0.7), V(x - 6, z - 0.7), o); } }
// упоры: у каждой лошади — круп, бок, грудь и голова; сани
export const SLED_FEET = [...TRIO.flatMap(([x, z, , , yaw]) => [[-8.5, 6], [0.5, 6], [9, 6], [18.5, 5]].map(([f, r]) => [+(SLED.HORSE + x - Math.cos(yaw) * f).toFixed(1), +(SLED.Z + z + Math.sin(yaw) * f).toFixed(1), r])), [8, -43, 9], [19, -43, 10], [29, -43, 9]];
