// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 2 · Адрес-маршрут (юг, III–IV век). Общее — roadkit.js
//   На деле: листок из Оксиринха, P.Oxy. XXXIV 2719 (издал Дж. Ри, 1968 — III век; переиздал Ж. Гаску, Chronique d'Égypte 87, 2012 — конец IV века, и город у него — Александрия). Номеров у домов ещё
//   нет, и письмоносцу пишут дорогу: «От Лунных ворот иди как к житницам, а дойдёшь до первой улицы — поверни налево за термами и ступай на запад. Спустись по ступенькам, поднимись, поверни направо; за
//   оградой справа дом в семь этажей, над воротами Удача (?), а напротив плетут корзины. Там и спроси или у привратницы — и узнаешь. И крикни сам: он тебе отзовётся». Конец оборван. Вопрос при Удаче — издателя.
//   Здесь этой дорогой можно пройти. Ворота — на самой дороге; она берёт вправо, а улица — налево, вниз по ступеням и вверх. Прошёл как велено и встал у дверей — наверху, на седьмом, зажглось, кто-то
//   отозвался — голосом, не словом, — и спустил на верёвке корзину: за письмом. Письма у странника нет. Подождали, дёрнули раз, другой — и подняли пустую.
//   С большой дороги дверь видно через стенку, да не войти: дом молчит. Сгорело кольцо — от семи этажей стоит коробка, в окнах небо, лавка с корзинами сгорела, а Удача над дверями цела.
//   Наше: корзина на верёвке (почему напротив семи этажей плетут корзины — догадка), глубина спуска, дом вдвое уже и на четверть ниже настоящего, месяц на воротах, привратница только лампой.
// Оси: +x — восток, +z — юг; ноль — улица перед дверями, высоты — от земли в точке места. Чистый модуль (test/proto3d.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hear, hit, sound } from './roadkit.js';
import { BODY, creakOf } from './soundgrain.js';
import { ctx, ready } from './undersound.js';
import { play } from './oversound.js';
import { mould } from './postsound.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 };

// меры. ворота G; улица: X0…X1, вход IN, низ LOW, верх UP, дно и мостовая — FLOOR; дом H; лавка S; W — стенка к большой дороге
export const AD = {
  AT: [12706, 15300], G: { X: 25.5, Z: -245, W: 16, P: 10, D: 6.5, SPR: 34 },
  LANE: { X0: 29, X1: 52, IN: -189, TOP: 1.8, RISE: 2.3, TREAD: 4.2, DOWN: 5, LOW: -9.7, UP: 3, UPZ: -98, FLOOR: -2.8 },
  H: { X0: -4, X1: 28, Z0: -100, Z1: -66, F: 7, Y0: -2.8, FIRST: 34, STEP: 27.4, IN: 2.4 }, S: { X0: -3, X1: 29, Z0: -36, Z1: -15 }, W: { X0: -8.5, X1: -5, Y: 11 },
  DOOR: { X: 7, W: 6.2, H: 25 }, DROP: { X: 19.5, Z: -53, REST: 9.5 },
};
const L = AD.LANE, H = AD.H, floorY = f => (f <= 0 ? H.Y0 : H.Y0 + H.FIRST + (f - 1) * H.STEP), TOPY = floorY(H.F), lean = y => H.IN * cl((y - H.Y0) / (TOPY - H.Y0));
const LOWZ = L.IN + L.DOWN * L.TREAD, UPEND = L.UPZ + L.UP * L.TREAD, SOUTH = AD.S.Z0;

// ── УЛИЦА ПОД НОГОЙ ── вход, пять ступеней вниз, дно, три вверх, мостовая перед домом
export function paveOf(x, z) {
  if (x > AD.W.X1 - 0.5 && x < L.X1 && z > H.Z1 - 2 && z < SOUTH + 1) return L.FLOOR;
  if (x < L.X0 - 0.5 || x > L.X1 || z < L.IN - 6 || z > SOUTH + 1) return undefined;
  if (z < L.IN) return L.TOP; if (z < LOWZ) return L.TOP - L.RISE * (Math.floor((z - L.IN) / L.TREAD) + 1); if (z < L.UPZ) return L.LOW; if (z < UPEND) return L.LOW + L.RISE * (Math.floor((z - L.UPZ) / L.TREAD) + 1); return L.FLOOR;
}
function paving(m) {
  const slab = (x0, x1, z0, z1, y, t, k) => { const id = m.id(); m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], T(t, { id })); if (k) m.quad([x0, y - k, z1], [x1, y - k, z1], [x1, y, z1], [x0, y, z1], T(0.42, { id })); };
  const row = (z0, z1, y, x0, x1, s, front = 0) => { let x = x0; for (let k = 0; x < x1 - 1; k++) { const e = Math.min(x1, x + 6.5 + 5 * roll(s, k)), a = e > x1 - 3 ? x1 : e; slab(x + 0.12, a - 0.12, z0 + 0.12, z1 - 0.12, y, 0.6 + 0.22 * roll(s, k + 40), front); x = a; } };
  row(L.IN - 6, L.IN, L.TOP, L.X0, L.X1, 1, L.RISE);
  for (let i = 0; i < L.DOWN; i++) row(L.IN + i * L.TREAD, L.IN + (i + 1) * L.TREAD, L.TOP - L.RISE * (i + 1), L.X0, L.X1, 2 + i, i < L.DOWN - 1 ? L.RISE : 0);
  for (let z = LOWZ, i = 0; z < L.UPZ - 0.1; z += 9.3, i++) row(z, Math.min(L.UPZ, z + 9.3), L.LOW, L.X0, L.X1, 10 + i);
  for (let i = 0; i < L.UP; i++) { const y = L.LOW + L.RISE * (i + 1), z = L.UPZ + i * L.TREAD; m.quad([L.X1, y - L.RISE, z], [L.X0, y - L.RISE, z], [L.X0, y, z], [L.X1, y, z], T(0.4)); row(z, z + L.TREAD, y, L.X0, L.X1, 30 + i); }
  for (let z = UPEND, i = 0; z < H.Z1 - 0.1; z += 6.5, i++) row(z, Math.min(H.Z1, z + 6.5), L.FLOOR, L.X0, L.X1, 40 + i);
  for (let z = H.Z1, i = 0; z < SOUTH - 0.1; z += 10, i++) row(z, z + 10, L.FLOOR, AD.W.X1, L.X1, 50 + i);
}

// ── СТЕНА ── по точкам [вдоль, верх]; h — проёмы [a0, a1, y0, y1, свод]. side: 'z' — тянется по z, лицо к +x; 'x' — по x, лицо к +z. t — толщина назад от лица at. bend(y) — насколько отходит от отвеса
const topAt = (P, a) => { if (a <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (a <= P[i][0]) { const [x, p] = P[i - 1], [y, q] = P[i]; return p + (q - p) * (a - x) / (y - x || 1); } return P[P.length - 1][1]; };
function wall(m, side, at, t, y0, P, holes, o, cap = 0.72) {
  const cuts = [...new Set([...P.map(p => p[0]), ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b), id = m.id(), id2 = m.id(), id3 = m.id(), S = side === 'z' ? (a, y, d) => [at - d, y, a] : (a, y, d) => [a, y, at - d], q = (A, ink) => m.poly(side === 'z' ? A.slice().reverse() : A, ink);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], ya = topAt(P, a + 1e-4), yb = topAt(P, b - 1e-4), hs = holes.filter(h => h[0] <= a + 1e-6 && h[1] >= b - 1e-6).sort((p, r) => p[2] - r[2]); let y = y0;
    for (const h of [...hs, null]) { const e = h ? h[2] : null, y1a = e ?? ya, y1b = e ?? yb; if (Math.min(y1a, y1b) > y + 0.01) { q([S(a, y, 0), S(b, y, 0), S(b, y1b, 0), S(a, y1a, 0)], { ...o, id }); q([S(b, y, t), S(a, y, t), S(a, y1a, t), S(b, y1b, t)], { ...o, id: id2 }); } if (h) { y = h[3]; for (const [Y, up] of [[h[2], 1], [h[3], 0]]) q(up ? [S(a, Y, 0), S(b, Y, 0), S(b, Y, t), S(a, Y, t)] : [S(a, Y, t), S(b, Y, t), S(b, Y, 0), S(a, Y, 0)], T(0.36, { id: id3 })); } }
    q([S(a, ya, 0), S(b, yb, 0), S(b, yb, t), S(a, ya, t)], T(cap, { id: id3 }));
  }
  for (const h of holes) { q([S(h[0], h[2], t), S(h[0], h[3], t), S(h[0], h[3], 0), S(h[0], h[2], 0)], T(0.3, { id: id3 })); q([S(h[1], h[2], 0), S(h[1], h[3], 0), S(h[1], h[3], t), S(h[1], h[2], t)], T(0.3, { id: id3 })); }
  const E = [P[0], P[P.length - 1]]; q([S(E[0][0], y0, t), S(E[0][0], y0, 0), S(E[0][0], E[0][1], 0), S(E[0][0], E[0][1], t)], T(0.4, { id: id3 })); q([S(E[1][0], y0, 0), S(E[1][0], y0, t), S(E[1][0], E[1][1], t), S(E[1][0], E[1][1], 0)], T(0.4, { id: id3 }));
  return [id, id2];                                                     // номера лица и изнанки: вставки в стену — её же камень
}
// термальное окно: полукруг с двумя столбами — по нему бани и узнают. Дыра прямоугольная, свод — вставками
function thermal(m, at, t, z, y, r, ids) {                                                 // ids — номера лица и изнанки стены: пазухи — её же камень
  const n = 9, id = m.id(); for (const [X, s] of [[at + 0.05, 1], [at - t - 0.05, -1]]) for (let k = 0; k < n; k++) { const a = k / n * Math.PI, b = (k + 1) / n * Math.PI, A = [z - Math.cos(a) * r, y + Math.sin(a) * r], B = [z - Math.cos(b) * r, y + Math.sin(b) * r], P = [[X, A[1], A[0]], [X, B[1], B[0]], [X, y + r, B[0]], [X, y + r, A[0]]]; m.poly(s > 0 ? P.reverse() : P, T(0.46, { emis: 0.02, id: ids[s > 0 ? 0 : 1] })); const R = r + 2.4, Q = [[X + 0.25 * s, A[1], A[0]], [X + 0.25 * s, B[1], B[0]], [X + 0.25 * s, y + Math.sin(b) * R, z - Math.cos(b) * R], [X + 0.25 * s, y + Math.sin(a) * R, z - Math.cos(a) * R]]; m.poly(s > 0 ? Q.reverse() : Q, T(k % 2 ? 0.8 : 0.62, { id })); }
  for (const s of [-1, 1]) m.box(at - t + 0.4, y, z + s * r * 0.36 - 1.1, at - 0.4, y + r * 0.93, z + s * r * 0.36 + 1.1, { ...T(0.66), id: m.id(), skip: 'ud' });
}
function walls(m) {
  // слева, к дороге, — задняя стена терм; справа — ограда, за ней житницы
  const W1 = [[L.IN + 1, 5], [-185.5, 7], [-184, 12], [-181.5, 13], [-180.5, 24], [-176, 27], [-174, 31], [-160, 33], [-151, 31], [-148, 24], [-143, 26], [-139, 33], [-124, 33], [-116, 29], [-108, 30], [H.Z0, 26]], R = 8.6, w = [[-171, 9.5], [-131, 9.5]];
  const ids = wall(m, 'z', L.X0, 3.6, -16, W1, w.map(([z, y]) => [z - R, z + R, y, y + R]), T(0.46, { emis: 0.02 })); for (const [z, y] of w) thermal(m, L.X0, 3.6, z, y, R, ids);
  const E1 = [[L.IN - 4, 15], [-170, 14], [-168, 12], [-150, 13], [-121, 13.5], [-119, 17], [-90, 17], [-88, 22], [-60, 23], [SOUTH + 3, 22]];
  wall(m, 'z', L.X1 + 3.2, 3.2, -16, E1, [], T(0.42, { emis: 0.02 })); m.box(L.X1 - 0.35, 0, -1, L.X1, 1, 0, T(0));
  // торец улицы и стенка к большой дороге: через неё видно, да не войти
  wall(m, 'x', SOUTH + 3, 3, -10, [[AD.S.X1, 21], [40, 21.5], [L.X1 + 3.2, 21]], [], T(0.44, { emis: 0.02 }));
  wall(m, 'z', AD.W.X1, AD.W.X1 - AD.W.X0, -10, [[H.Z1 - 1, AD.W.Y + 5], [-60, AD.W.Y + 1], [-52, AD.W.Y], [-41, AD.W.Y + 0.6], [SOUTH + 1, AD.W.Y + 3]], [], T(0.44, { emis: 0.02 }));
  // подпол бань у дороги: столбики держали пол, под ним ходил жар
  { const id = m.id(); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { if (roll(i, j) > 0.86) continue; const x = 6.5 + i * 5, z = -147 + j * 7, h = 6 + (roll(i, j + 9) < 0.3 ? -2.6 : 0), y = -13 + 0.5 * i; m.box(x - 1.3, y, z - 1.3, x + 1.3, y + h + 4, z + 1.3, { ...T(0.5 + 0.12 * roll(j, i)), id, skip: 'd' }); } m.poly([[13, -1.6, -110], [25.4, -1.6, -110], [25.4, -1.6, -134], [18.4, -1.6, -131], [16, -1.6, -123], [12, -1.6, -118]], T(0.66)); m.quad([13, -2.8, -110], [25.4, -2.8, -110], [25.4, -1.6, -110], [13, -1.6, -110], T(0.3)); m.quad([12, -2.8, -118], [13, -2.8, -110], [13, -1.6, -110], [12, -1.6, -118], T(0.3)); }
}

// ── ЛУННЫЕ ВОРОТА ── арка на самой дороге: проход тридцать две единицы. Над ней месяц рогами вверх
function gate(m) {
  const { X, Z, W, P, D, SPR } = AD.G, o = T(0.62, { emis: 0.02 }), top = SPR + W, R2 = W + 5.6; m.push().move(X, 0, Z);
  for (const s of [-1, 1]) { const a = s > 0 ? W : -W - P, b = a + P; m.box(a, -10, -D, b, SPR, D, { ...o, skip: 'd' }); m.box(a - 1, -10, -D - 1, b + 1, 5.5, D + 1, { ...T(0.5), skip: 'd' }); m.box(a - 1.1, SPR - 3.2, -D - 1.1, b + 1.1, SPR, D + 1.1, T(0.74)); for (const f of [-1, 1]) { const zz = f * (D + 0.1); for (let k = 0; k < 3; k++) { const x0 = a + 1.6 + k * 2.5; const Pn = [[x0, 7.5, zz], [x0 + 1.3, 7.5, zz], [x0 + 1.3, SPR - 5, zz], [x0, SPR - 5, zz]]; m.poly(f > 0 ? Pn : Pn.reverse(), T(0.2)); } } }
  // свод из клиньев и пазухи
  const n = 13, A = (r, k, z) => { const u = Math.PI - k / n * Math.PI; return [Math.cos(u) * r, SPR + Math.sin(u) * r, z]; }, hi = top + 7.5, id = m.id();
  for (let k = 0; k < n; k++) { const t = k === 6 ? 0.86 : k % 2 ? 0.7 : 0.58, q = m.id(), e = k === 6 ? 1.2 : 0.35; for (const f of [-1, 1]) { const zz = f * (D + e), F = [A(W, k + 1, zz), A(W, k, zz), A(R2, k, zz), A(R2, k + 1, zz)]; m.poly(f > 0 ? F.reverse() : F, T(t, { id: q, emis: 0.02 })); const cx = p => cl(p[0], -W - P, W + P), S = [A(R2, k, f * D), A(R2, k + 1, f * D), [cx(A(R2, k + 1, 0)), hi, f * D], [cx(A(R2, k, 0)), hi, f * D]]; m.poly(f > 0 ? S : S.reverse(), { ...o, id }); } m.quad(A(W, k, D + e), A(W, k + 1, D + e), A(W, k + 1, -D - e), A(W, k, -D - e), T(0.34, { id: q })); }
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const x0 = s * R2, x1 = s * (W + P), Pn = [[x0, SPR, f * D], [x1, SPR, f * D], [x1, hi, f * D], [x0, hi, f * D]]; m.poly(s * f > 0 ? Pn : Pn.reverse(), { ...o, id }); }
  for (const s of [-1, 1]) { const x = s * (W + P), Pn = [[x, SPR, D], [x, SPR, -D], [x, hi, -D], [x, hi, D]]; m.poly(s > 0 ? Pn : Pn.reverse(), { ...o, id }); }
  m.box(-W - P - 1.4, hi, -D - 1.6, W + P + 1.4, hi + 2.4, D + 1.6, T(0.78)); m.box(-W - P, hi + 2.4, -D, W + P - 7, hi + 10.5, D, { ...o, skip: 'd' }); m.taper(W + P - 7, -D, W + P - 1, D, hi + 2.4, W + P - 7, -D, W + P - 4.4, D, hi + 8, { ...o, skip: 'd' }); m.box(-W - P - 1, hi + 10.5, -D - 1, W + P - 8.4, hi + 12.3, D + 1, T(0.74));
  // месяц: две дуги, между ними тело
  { const y = hi + 23.5, R = 9.4, c = 4.4, r = 7.3, N = 16, a0 = 0.32, mid = m.id(), O = u => { const a = -Math.PI / 2 + (u * 2 - 1) * (Math.PI / 2 + a0); return [Math.cos(a) * R * 1.02, y + Math.sin(a) * R]; }, tip0 = O(0), tip1 = O(1), I = u => { const p0 = Math.atan2(tip0[1] - y - c, tip0[0]), p1 = Math.atan2(tip1[1] - y - c, tip1[0]), b0 = p0 < -Math.PI / 2 ? p0 : p0 - TAU, rr = Math.hypot(tip0[0], tip0[1] - y - c), a = b0 + (p1 - b0) * u; return [Math.cos(a) * rr, y + c + Math.sin(a) * rr]; };
    const moon = T(0.95, { emis: 0.2, id: mid }), edge = T(0.6, { emis: 0.06, id: m.id() }); for (let k = 0; k < N; k++) { const u = k / N, v = (k + 1) / N, [a, b, p, q] = [O(u), O(v), I(u), I(v)]; for (const f of [-1, 1]) { const F = [a, b, q, p].map(([x, yy]) => [x, yy, f * 1.3]); m.poly(f > 0 ? F : F.reverse(), moon); } m.quad([a[0], a[1], -1.3], [b[0], b[1], -1.3], [b[0], b[1], 1.3], [a[0], a[1], 1.3], edge); m.quad([p[0], p[1], 1.3], [q[0], q[1], 1.3], [q[0], q[1], -1.3], [p[0], p[1], -1.3], edge); }
    m.taper(-3, -2.4, 3, 2.4, hi + 12.3, -1.5, -1.6, 1.5, 1.6, y - R + 0.8, T(0.66)); }
  m.pop();
}

// ── ЖИТНИЦЫ ── глиняные ульи за оградой: сверху дыра, снизу дверца
function barns(m, g) {
  for (const [x, z, r, h] of [[76, -143, 13, 38], [101, -126, 12.5, 35], [79, -112, 13.5, 40]]) { m.push().move(x, g(x, z) - 1.5, z); m.lathe([[r, 0], [r * 1.02, h * 0.16], [r * 0.97, h * 0.36], [r * 0.82, h * 0.58], [r * 0.56, h * 0.8], [r * 0.3, h * 0.94], [r * 0.17, h]], 14, { smooth: true, ...T(0.62, { emis: 0.03 }) }); m.poly(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [Math.sin(a) * r * 0.17, h + 0.05, Math.cos(a) * r * 0.17]; }), T(0.04)); m.push().rotY(-2.2); m.box(-3, 1, r * 0.9, 3, 9, r * 1.04, { ...T(0.3), skip: 'db' }); m.pop();
    for (const [k, y] of [[0, 0.36], [1, 0.58]]) { const q = [0.97, 0.82][k] * r + 0.12, id = m.id(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; m.quad([Math.sin(a) * q, h * y - 0.35, Math.cos(a) * q], [Math.sin(b) * q, h * y - 0.35, Math.cos(b) * q], [Math.sin(b) * q, h * y + 0.35, Math.cos(b) * q], [Math.sin(a) * q, h * y + 0.35, Math.cos(a) * q], T(0.2, { id })); } } m.pop(); }
}

// ── ДОМ В СЕМЬ ЭТАЖЕЙ ── четыре стены с настоящими дырами окон: сгорят перекрытия и ставни — в окнах будет небо. win — [этаж, середина, ширина, высота, подоконник]
const WIN = { s: [[0, 21, 4, 5, 15], [1, 21.5, 5, 9, 9], [2, 4, 5, 9, 9], [2, 20, 5, 9, 9], [3, 5, 5, 8.5, 9.5], [3, 20, 5, 9, 9], [4, 4.5, 4.6, 8, 10], [4, 19, 5, 9, 9], [5, 5.5, 4.6, 8, 10], [5, 20, 4.6, 8, 10], [6, 17.5, 10, 13, 6]], e: [[1, -84, 4.6, 8, 10], [2, -76, 4.6, 8, 10], [3, -90, 4.6, 8, 10], [4, -78, 4.6, 8, 10], [5, -88, 4.6, 8, 10], [6, -80, 5, 9, 9]], w: [[1, -91, 3.2, 5, 14], [2, -80, 3.2, 5, 14], [3, -92, 4.6, 8, 10], [4, -76, 3.2, 5, 14], [5, -85, 4.6, 8, 10], [6, -78, 5, 9, 9], [6, -91, 5, 9, 9]], n: [[2, 8, 3.2, 5, 14], [4, 18, 4.6, 8, 10], [6, 7, 5, 9, 9], [6, 18, 5, 9, 9]] };
export const winBox = (side, [f, c, w, h, sill]) => [c - w / 2, c + w / 2, floorY(f) + sill, floorY(f) + sill + h];
const SIDE = { s: { a: [H.X0, H.X1], P: (u, y, d) => [u, y, H.Z1 - lean(y) - d], flip: false }, n: { a: [H.X0, H.X1], P: (u, y, d) => [u, y, H.Z0 + lean(y) + d], flip: true }, e: { a: [H.Z0, H.Z1], P: (u, y, d) => [H.X1 - lean(y) - d, y, u], flip: true }, w: { a: [H.Z0, H.Z1], P: (u, y, d) => [H.X0 + lean(y) + d, y, u], flip: false } };
const THICK = 3;
function house(m) {
  const door = [AD.DOOR.X - AD.DOOR.W, AD.DOOR.X + AD.DOOR.W, H.Y0 - 1, H.Y0 + AD.DOOR.H], MUD = T(0.6, { emis: 0.04 });
  for (const s of ['s', 'n', 'e', 'w']) {
    const { a, P, flip } = SIDE[s], put = (Q, o) => m.poly(flip ? Q.slice().reverse() : Q, o), hs = WIN[s].map(w => winBox(s, w)), all = s === 's' ? [door, ...hs] : hs, id = m.id(), id2 = m.id(), rid = m.id();
    const ends = y => [a[0] + lean(y), a[1] - lean(y)];
    for (let f = -1; f <= H.F; f++) {
      const y0 = f < 0 ? -18 : floorY(f), y1 = f < 0 ? H.Y0 : f === H.F ? TOPY + 8.5 : floorY(f + 1), h = all.filter(q => q[3] > y0 + 0.01 && q[2] < y1 - 0.01 && f >= 0).sort((p, q) => p[0] - q[0]), Y = [...new Set([y0, y1, ...h.flatMap(q => [Math.max(y0, q[2]), Math.min(y1, q[3])])])].sort((p, q) => p - q);
      for (let j = 0; j < Y.length - 1; j++) { const u0 = Y[j], u1 = Y[j + 1], cut = h.filter(q => q[2] < u1 - 0.01 && q[3] > u0 + 0.01), X = []; let x = null; for (const q of cut) { X.push([x, q[0]]); x = q[1]; } X.push([x, null]);
        for (const [l, r] of X) { const L0 = l ?? ends(u0)[0], L1 = l ?? ends(u1)[0], R0 = r ?? ends(u0)[1], R1 = r ?? ends(u1)[1]; put([P(L0, u0, 0), P(R0, u0, 0), P(R1, u1, 0), P(L1, u1, 0)], { ...MUD, id, tone: s === 's' ? 0.66 : 0.58 }); if (f >= 0) put([P(R0 - (r ? 0 : THICK), u0, THICK), P(L0 + (l ? 0 : THICK), u0, THICK), P(L1 + (l ? 0 : THICK), u1, THICK), P(R1 - (r ? 0 : THICK), u1, THICK)], { ...T(0.4), id: id2 }); } }
    }
    for (const [x0, x1, y0, y1] of all) { const o = T(0.34, { id: rid }); put([P(x0, y0, 0), P(x0, y0, THICK), P(x0, y1, THICK), P(x0, y1, 0)].reverse(), o); put([P(x1, y0, 0), P(x1, y0, THICK), P(x1, y1, THICK), P(x1, y1, 0)], o); put([P(x0, y0, 0), P(x1, y0, 0), P(x1, y0, THICK), P(x0, y0, THICK)], T(0.6, { id: rid })); put([P(x0, y1, THICK), P(x1, y1, THICK), P(x1, y1, 0), P(x0, y1, 0)], T(0.2, { id: rid })); }
    // верх стены; связи из брёвен по этажам — швом; где отпала обмазка, видно сырец
    { const y = TOPY + 8.5, [l, r] = ends(y); put([P(l, y, 0), P(r, y, 0), P(r, y, THICK), P(l, y, THICK)], T(0.76)); }
    for (let f = 1; f <= H.F; f++) { const y = floorY(f), [l, r] = ends(y), id3 = m.id(); put([P(l, y - 0.7, -0.12), P(r, y - 0.7, -0.12), P(r, y + 0.5, -0.12), P(l, y + 0.5, -0.12)], T(0.12, { id: id3 })); }
    for (let k = 0; k < 4; k++) { const S0 = s.charCodeAt(0), f = Math.floor(roll(k, S0) * 7), y = floorY(f) + 3 + 14 * roll(k, 5 + S0), w = 6 + 6 * roll(k, 6 + S0), u = mix(a[0] + 8, a[1] - 8, roll(k, 7 + S0)), rows = 3 + Math.floor(3 * roll(k, 8 + S0)), hh = rows * 1.7; if (all.some(q => u + w / 2 > q[0] - 0.8 && u - w / 2 < q[1] + 0.8 && y + hh > q[2] - 0.8 && y < q[3] + 0.8)) continue;
      const ln = T(0.3, { id }); for (let i = 0; i < rows; i++) { const g = 1 - 0.55 * Math.abs((i + 0.5) / rows * 2 - 1) ** 2, l = u - w / 2 * g * (0.8 + 0.4 * roll(i, k)), r = u + w / 2 * g * (0.8 + 0.4 * roll(i, k + 9)), y0 = y + i * 1.7, bar = (x0, x1, h0, h1) => put([P(x0, h0, -0.08), P(x1, h0, -0.08), P(x1, h1, -0.08), P(x0, h1, -0.08)], ln); bar(l, r, y0, y0 + 0.2); if (i === rows - 1) bar(l + 0.6, r - 0.8, y0 + 1.7, y0 + 1.9); for (let x = l + 1.2 + (i % 2) * 1.4; x < r - 0.3; x += 2.8) bar(x, x + 0.2, y0, y0 + 1.7); } }
  }
  // зубцы по углам крыши — ступенчатые, как у глиняных домиков-моделей
  for (const [x, z] of [[H.X0, H.Z0], [H.X1, H.Z0], [H.X0, H.Z1], [H.X1, H.Z1]]) { const sx = x === H.X0 ? 1 : -1, sz = z === H.Z0 ? 1 : -1, a = x + sx * H.IN, b = z + sz * H.IN, y = TOPY + 8.5; for (const [w, h0, h1] of [[7, 0, 3.4], [3.6, 3.4, 6.8]]) m.box(Math.min(a, a + sx * w), y + h0, Math.min(b, b + sz * w), Math.max(a, a + sx * w), y + h1, Math.max(b, b + sz * w), { ...T(0.66), skip: 'd' }); }
}
// ── ВХОД ── пилястры, балка, над ней Удача: руль, рог изобилия и городская стена вместо венца
function portal(m) {
  const { X, W, H: h } = AD.DOOR, z = H.Z1, y = H.Y0, o = T(0.74, { emis: 0.05 }); for (const s of [-1, 1]) { const x = X + s * (W + 2); m.box(x - 2, y - 1, z, x + 2, y + h, z + 2.6, { ...o, skip: 'bd' }); m.box(x - 2.6, y - 1, z, x + 2.6, y + 2.6, z + 3.2, { ...o, skip: 'bd' }); m.box(x - 2.6, y + h - 2.6, z, x + 2.6, y + h, z + 3.2, { ...o, skip: 'bd' }); }
  m.box(X - W - 5, y + h, z - 0.5, X + W + 5, y + h + 3.4, z + 3.4, { ...o, tone: 0.8, skip: 'b' }); m.box(X - W - 6, y + h + 3.4, z - 0.5, X + W + 6, y + h + 4.8, z + 4.6, { ...o, tone: 0.86, skip: 'b' }); m.quad([X - W - 4, y - 0.9, z + 5], [X + W + 4, y - 0.9, z + 5], [X + W + 4, y + 1.2, z + 5], [X - W - 4, y + 1.2, z + 5], T(0.5)); m.quad([X - W - 4, y + 1.2, z + 5], [X + W + 4, y + 1.2, z + 5], [X + W + 4, y + 1.2, z], [X - W - 4, y + 1.2, z], T(0.8));
  // ниша за статуей
  { const n = 10, id = m.id(), Y = y + h + 4.8, r = 7, zz = z - lean(Y) + 0.25, F = T(0.1, { id }); m.quad([X - r, Y, zz], [X + r, Y, zz], [X + r, Y + 17, zz], [X - r, Y + 17, zz], F); for (let k = 0; k < n; k++) { const a = k / n * Math.PI, b = (k + 1) / n * Math.PI; m.tri([X, Y + 17, zz], [X + Math.cos(a) * r, Y + 17 + Math.sin(a) * r, zz], [X + Math.cos(b) * r, Y + 17 + Math.sin(b) * r, zz], F); const R = r + 1.7, q = m.id(); m.quad([X + Math.cos(a) * r, Y + 17 + Math.sin(a) * r, zz + 0.9], [X + Math.cos(a) * R, Y + 17 + Math.sin(a) * R, zz + 0.9], [X + Math.cos(b) * R, Y + 17 + Math.sin(b) * R, zz + 0.9], [X + Math.cos(b) * r, Y + 17 + Math.sin(b) * r, zz + 0.9], T(k % 2 ? 0.82 : 0.66, { id: q, emis: 0.05 })); } for (const s of [-1, 1]) m.box(X + s * (r + 0.85) - 0.85, Y, zz - 0.2, X + s * (r + 0.85) + 0.85, Y + 17, zz + 0.9, { ...o, skip: 'bd' }); }
  m.push().move(X, y + h + 4.8, z + 1.7); fortune(m); m.pop();
}
export function fortune(m) {
  const o = T(0.92, { emis: 0.16 }), id = m.id(); m.box(-4.4, 0, -2.4, 4.4, 1.6, 2.6, T(0.7, { emis: 0.05 }));
  // хитон до полу, поверх плащ; складки — вдоль
  m.sweep([[0, 1.6, 0.1], [0.1, 5, 0.15], [0.25, 9, 0.2], [0.1, 12.4, 0.1], [0, 15, 0.05], [0, 17, 0], [0, 17.9, 0]], (u, a) => { const w = [3.0, 2.75, 2.7, 2.15, 2.5, 2.0, 0.8][Math.min(6, Math.round(u * 6))], f = u < 0.62 ? 1 + 0.07 * Math.cos(a * 7) : 1; return [w * f, w * 0.72 * f]; }, 14, { ...o, id, cap: 'ab', hatch: 'along' });
  m.sweep([[-2.4, 15.4, 0.6], [0.4, 11, 2.0], [2.6, 8, 1.4]], [1.0, 0.5], 6, { ...T(0.7, { emis: 0.1 }), id: m.id(), cap: 'ab', fine: 3 });
  // голова, узел волос, венец-стена
  m.push().move(0.1, 20, 0.35); m.push().scale(1.28, 1.62, 1.4).lathe([[0, -1], [0.72, -0.7], [1, 0], [0.75, 0.66], [0, 1]], 9, { smooth: true, ...o, id: m.id() }).pop(); m.push().move(0, 0.3, -0.7).scale(1.62, 1.5, 1.3).lathe([[0, -1], [0.72, -0.7], [1, 0], [0.75, 0.66], [0, 1]], 8, { smooth: true, ...T(0.34), id: m.id() }).pop();
  { const cid = m.id(); m.lathe([[1.35, 1.0], [1.5, 1.6], [1.62, 3.4]], 10, { ...T(0.8, { emis: 0.1 }), id: cid }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m.push().rotY(a); m.box(-0.42, 3.4, 1.1, 0.42, 4.3, 1.7, { ...T(0.9, { emis: 0.12 }), id: m.id(), skip: 'd' }); m.pop(); } } m.pop();
  // рука с рогом: рог загнут, через край — плоды
  m.sweep([[2.1, 16.2, 0.2], [3.7, 13.2, 1.0], [3.5, 11.4, 2.0]], u => mix(0.85, 0.5, u), 6, { ...o, id: m.id(), cap: 'ab', fine: 2 }); m.sweep([[3.0, 9.6, 2.0], [3.7, 11.8, 2.0], [4.0, 15, 1.4], [3.9, 18.6, 1.0]], u => mix(0.35, 1.75, u), 8, { ...T(0.8, { emis: 0.12 }), id: m.id(), cap: 'b', fine: 2, hatch: 'ring' }); for (const [x, yy, z, r] of [[3.2, 19.4, 0.9, 0.95], [4.7, 19.3, 1.1, 0.9], [3.9, 20.4, 0.8, 0.95], [4.0, 19.4, 2.0, 0.85]]) m.push().move(x, yy, z).lathe([[0, -r], [r * 0.85, -r * 0.4], [r * 0.85, r * 0.4], [0, r]], 6, { ...o, id: m.id() }).pop();
  // рука на руле: перо стоит у ног, шток под ладонью
  m.sweep([[-2.1, 16.2, 0.2], [-3.9, 13.6, 0.9], [-4.4, 11.4, 1.6]], u => mix(0.85, 0.48, u), 6, { ...o, id: m.id(), cap: 'ab', fine: 2 }); m.tube([[-4.4, 13.6, 1.6], [-4.7, 1.8, 1.5]], 0.36, 6, T(0.7, { emis: 0.1, id: m.id() })); { const q = m.id(), P = [[-4.7, 8], [-3.5, 7.2], [-3.2, 2.4], [-4.0, 1.7], [-6.6, 1.7], [-6.9, 3], [-6.2, 7.2]]; for (const s of [-1, 1]) { const F = P.map(([x, yy]) => [x, yy, 1.5 + s * 0.35]); m.poly(s > 0 ? F.reverse() : F, T(0.86, { emis: 0.14, id: q })); } }
}

export function buildStone(m, g) { gate(m); paving(m); walls(m); barns(m, g); house(m); portal(m); return m; }


// ══ ЧТО СГОРИТ ══ двери, ставни, крыша, балка с блоком, лавка и всё, что в ней плели
// окно: тёмная доска в глубине и ставни; у верхнего, где живёт тот, кому письмо, ставни свои — живые (answer)
function shutters(m) {
  for (const s of ['s', 'n', 'e', 'w']) { const { P, flip } = SIDE[s], put = (Q, o) => m.poly(flip ? Q.slice().reverse() : Q, o); WIN[s].forEach((w, i) => { const [x0, x1, y0, y1] = winBox(s, w), top = s === 's' && w[0] === 6; if (!top) put([P(x0, y0, THICK + 0.2), P(x1, y0, THICK + 0.2), P(x1, y1, THICK + 0.2), P(x0, y1, THICK + 0.2)], T(0.02)); if (top) return;
      const kind = Math.floor(roll(i, s.charCodeAt(0) + 3) * 3), id = m.id(), o = T(0.36, { id }), mid = (x0 + x1) / 2; if (kind === 0) for (let x = x0 + 0.5; x < x1 - 0.2; x += 1.15) put([P(x, y0, 0.7), P(x + 0.42, y0, 0.7), P(x + 0.42, y1, 0.7), P(x, y1, 0.7)], o); else if (kind === 1) for (const [a, b, t] of [[x0 + 0.1, mid - 0.15, 0.4], [mid + 0.15, x1 - 0.1, 0.34]]) { put([P(a, y0 + 0.1, 0.6), P(b, y0 + 0.1, 0.6), P(b, y1 - 0.1, 0.6), P(a, y1 - 0.1, 0.6)], T(t)); for (const y of [y0 + 1.6, y1 - 2]) put([P(a, y, 0.45), P(b, y, 0.45), P(b, y + 0.5, 0.45), P(a, y + 0.5, 0.45)], T(0.14)); } else { put([P(x0 - (x1 - x0) * 0.55, y0 + 0.1, -1.6), P(x0, y0 + 0.1, 0), P(x0, y1 - 0.1, 0), P(x0 - (x1 - x0) * 0.55, y1 - 0.1, -1.6)], T(0.5)); for (let y = y0 + 1.4; y < y1 - 0.6; y += 1.5) put([P(x0 + 0.1, y, 0.8), P(x1 - 0.1, y, 0.8), P(x1 - 0.1, y + 0.36, 0.8), P(x0 + 0.1, y + 0.36, 0.8)], o); } }); }
  // двери: закрыты, в правой — окошко привратницы
  const { X, W, H: h } = AD.DOOR, z = H.Z1 - 1.4, y = H.Y0; for (const s of [-1, 1]) { const a = s < 0 ? X - W : X + 0.12, b = s < 0 ? X - 0.12 : X + W, id = m.id(); m.quad([a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], T(0.42, { id })); for (const yy of [3, 11.4, 20.6]) m.box(a + 0.3, y + yy, z, b - 0.3, y + yy + 1.3, z + 0.5, { ...T(0.24), skip: 'b' }); for (const xx of [a + 1, b - 1]) for (const yy of [3.65, 12.05, 21.25]) m.push().move(xx, y + yy, z + 0.5).rotX(Math.PI / 2).lathe([[0.42, 0], [0, 0.4]], 5, T(0.8)).pop(); }
  m.box(X + 1.9, y + 14.6, z, X + 4.7, y + 18.4, z + 0.42, { ...T(0.7), skip: 'b' }); m.quad([X + 2.3, y + 15, z + 0.46], [X + 4.3, y + 15, z + 0.46], [X + 4.3, y + 18, z + 0.46], [X + 2.3, y + 18, z + 0.46], T(0.02)); m.push().move(X - 1.5, y + 12.4, z + 0.8); m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU; return [Math.sin(a) * 1.05, Math.cos(a) * 1.05 - 0.9, 0.1]; }), 0.2, 4, T(0.76)); m.pop();
}
function roofs(m) {
  const y = TOPY + 1.2, a = H.X0 + 4, b = H.X1 - 4, c = H.Z0 + 4, d = H.Z1 - 4; m.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], T(0.5)); m.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], T(0.1));
  // навес на крыше: четыре жерди и циновка — там спят летом
  const p = [[a + 1, c + 1], [a + 15, c + 1], [a + 1, c + 15], [a + 15, c + 15]], tt = y + 17; p.forEach(([x, z], i) => m.tube([[x, y, z], [x + 0.3, tt - (i > 1 ? 2.4 : 0), z]], 0.42, 5, T(0.4))); { const id = m.id(), R = [[a - 0.6, tt + 0.4, c - 0.6], [a + 17, tt + 0.7, c - 0.4], [a + 16.6, tt - 2.2, c + 17], [a - 0.4, tt - 2, c + 17.2]]; m.quad(R[3], R[2], R[1], R[0], T(0.8, { id, emis: 0.05 })); m.quad(R[0], R[1], R[2], R[3], T(0.3, { id })); for (let k = 0; k < 4; k++) { const x = a + 2 + k * 4.2, l = 2.2 + 2 * roll(k, 3); m.quad([x, tt - 2.2, c + 17.1], [x + 2.6, tt - 2.2, c + 17.1], [x + 2.4, tt - 2.2 - l, c + 17.4], [x + 0.2, tt - 2.2 - l, c + 17.4], T(0.62, { id })); } }
}
export const PULLEY = { X: AD.DROP.X, Y: TOPY - 3.4, Z: AD.DROP.Z };
// балка из-под крыши над улицей, на ней блок
function beam(m) {
  const { X, Y, Z } = PULLEY, z0 = H.Z1 - 6; m.box(X - 0.95, Y + 2.1, z0, X + 0.95, Y + 4.1, Z + 2.4, T(0.5, { emis: 0.05 })); m.tube([[X, Y - 9, H.Z1 - lean(Y)], [X, Y + 2.2, Z - 3.4]], 0.6, 5, T(0.4, { emis: 0.03 }));
  for (const s of [-1, 1]) m.box(X + s * 0.75 - 0.16, Y - 1.4, Z - 0.8, X + s * 0.75 + 0.16, Y + 2.2, Z + 0.8, T(0.32)); m.push().move(X, Y, Z).rotZ(Math.PI / 2).lathe([[1.5, -0.5], [1.1, -0.2], [1.1, 0.2], [1.5, 0.5]], 10, { ...T(0.62), cap: 'ud' }).pop();
}

// ── ПЛЕТЁНОЕ ── клетка через клетку: прут поверх, прут под низ. prof — [радиус, высота]; o.lid — чем накрыто
export function weave(m, prof, n = 12, { a = 0.86, b = 0.46, e = 0.08, sz = 1, mouth = true, step = 1.05 } = {}) {
  const id = m.id(), R = []; for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], k = Math.max(1, Math.round(Math.hypot(r1 - r0, y1 - y0) / step)); for (let j = 0; j < k; j++) R.push([mix(r0, r1, j / k), mix(y0, y1, j / k)]); } R.push(prof[prof.length - 1]);
  m.lathe(R, n, { id, tone: a, code: 0, emis: e, sz, inks: (k, j) => ((k + j) % 2 ? { tone: a, emis: e } : { tone: b, emis: 0 }) });
  const [r, y] = R[R.length - 1]; if (mouth) { m.poly(Array.from({ length: n }, (_, k) => { const u = k / n * TAU; return [Math.sin(u) * r * 0.94, y - 0.5, Math.cos(u) * r * sz * 0.94]; }), T(0.03, { id: m.id() })); const id2 = m.id(); for (let k = 0; k < n; k++) { const u = k / n * TAU, v = (k + 1) / n * TAU, S = (q, w, h) => [Math.sin(w) * q, h, Math.cos(w) * q * sz]; m.quad(S(r + 0.3, u, y - 0.35), S(r + 0.3, v, y - 0.35), S(r + 0.2, v, y + 0.45), S(r + 0.2, u, y + 0.45), T(k % 2 ? 0.95 : 0.7, { id: id2, emis: 0.1 })); m.quad(S(r + 0.2, u, y + 0.45), S(r + 0.2, v, y + 0.45), S(r - 0.35, v, y + 0.2), S(r - 0.35, u, y + 0.2), T(0.8, { id: id2, emis: 0.06 })); } }
}
// верша: ловушка для рыбы — прутья вдоль, обручи поперёк, горло воронкой внутрь. Стоит на хвосте: низ — y 0
export function trap(m, h = 17, r = 3.1, n = 8) {
  const id = m.id(), B = [[0.35, 0], [1.1, 0.14], [2.3, 0.36], [3.0, 0.6], [3.1, 0.82], [2.9, 1]].map(([q, u]) => [q / 3.1 * r, u * h]); for (let i = 0; i < B.length - 1; i++) { const [r0, y0] = B[i], [r1, y1] = B[i + 1], yh = y0 + 0.5, rh = mix(r0, r1, 0.5 / (y1 - y0)); m.lathe([[r0 + 0.16, y0], [rh + 0.16, yh]], n, { ...T(0.9, { emis: 0.1 }), id }); m.lathe([[rh, yh], [r1, y1]], n, { id, tone: 0.8, code: 0, emis: 0.08, inks: k => (k % 2 ? { tone: 0.04, emis: 0 } : { tone: 0.8, emis: 0.08 }) }); }
  const id2 = m.id(), R = B[B.length - 1][0]; m.lathe([[R + 0.35, h - 0.3], [R + 0.35, h + 0.5]], n, { ...T(0.95, { emis: 0.12 }), id: id2 }); for (let k = 0; k < n; k++) { const u = k / n * TAU, v = (k + 1) / n * TAU, S = (q, w, y) => [Math.sin(w) * q, y, Math.cos(w) * q]; m.quad(S(R + 0.35, u, h + 0.5), S(R + 0.35, v, h + 0.5), S(R * 0.3, v, h - 4.4), S(R * 0.3, u, h - 4.4), T(k % 2 ? 0.1 : 0.62, { id: id2 })); }
}
const hang = (m, x, y, z, h, r, tilt = 0, turn = 0) => { m.tube([[x, y, z], [x, y - 3, z]], 0.14, 3, T(0.5)); m.push().move(x, y - 3, z).rotY(turn).rotZ(Math.PI + tilt); trap(m, h, r); m.pop(); };
// ── ЛАВКА ── столбы, балка, навес из циновок над улицей; по балке — верши, по полу — корзины. Одна не доплетена: стойки торчат, мастер вышел
const SWAY = [[3.5, 15.5, 3], [15.2, 17.5, 3.3], [24, 14.5, 2.8]];                          // эти три качаются (liveWood)
function shop(m) {
  const { X0, X1, Z0, Z1 } = AD.S, y = L.FLOOR, top = y + 29.5, o = T(0.4); for (const x of [X0 + 1.2, (X0 + X1) / 2, X1 - 1.2]) { m.box(x - 0.95, y - 4, Z0 + 0.5, x + 0.95, top, Z0 + 2.4, { ...T(0.46), skip: 'd' }); } m.box(X0 - 1, top, Z0 + 0.2, X1 + 1, top + 1.8, Z0 + 2.6, T(0.5)); for (const x of [X0 + 1.2, X1 - 1.2]) m.box(x - 0.9, y - 4, Z1 - 1.8, x + 0.9, top - 5, Z1, { ...o, skip: 'd' });
  // стены из тростника: зад и бока
  { const rid = m.id(); for (let x = X0; x < X1 - 0.4; x += 1.3) m.quad([x, y - 3, Z1 - 0.8], [x + 1.12, y - 3, Z1 - 0.8], [x + 1.12, top - 5.4 + 1.4 * roll(x, 1), Z1 - 0.8], [x, top - 5.4 + 1.4 * roll(x, 1), Z1 - 0.8], T(0.3 + 0.2 * roll(x, 2), { id: rid })); for (const [x, s] of [[X0 + 0.3, 1], [X1 - 0.3, -1]]) for (let z = Z0 + 2.6; z < Z1 - 1; z += 1.3) { const yy = mix(top - 0.4, top - 5.4, (z - Z0) / (Z1 - Z0)), P = [[x, y - 3, z], [x, y - 3, z + 1.12], [x, yy, z + 1.12], [x, yy, z]]; m.poly(P, T(0.3 + 0.2 * roll(z, 3), { id: rid })); } m.quad([X1, y - 3, Z1 - 0.7], [X0, y - 3, Z1 - 0.7], [X0, top - 5, Z1 - 0.7], [X1, top - 5, Z1 - 0.7], T(0.3)); }
  m.quad([X0, y + 0.05, Z1], [X1, y + 0.05, Z1], [X1, y + 0.05, Z0 + 1], [X0, y + 0.05, Z0 + 1], T(0.34));
  // крыша: две циновки, передняя свисает над улицей
  { const id = m.id(), A = (x, z, h) => [x, h, z], k = 6; for (let i = 0; i < k; i++) { const a = mix(X0 - 1.4, X1 + 1.4, i / k), b = mix(X0 - 1.4, X1 + 1.4, (i + 1) / k), sag = 0.5 * roll(i, 5), t = 0.74 + 0.14 * (i % 2); m.quad(A(a, Z0 + 1.4, top + 2), A(b, Z0 + 1.4, top + 2), A(b, Z1 + 1, top - 4.2), A(a, Z1 + 1, top - 4.2), T(t, { id })); m.quad(A(a, Z0 - 7.4, top - 1.6 - sag), A(b, Z0 - 7.4, top - 1.6 - sag), A(b, Z0 + 1.4, top + 2), A(a, Z0 + 1.4, top + 2), T(t, { id, emis: 0.04 })); m.quad(A(b, Z0 - 7.4, top - 1.7 - sag), A(a, Z0 - 7.4, top - 1.7 - sag), A(a, Z0 + 1.4, top + 1.9), A(b, Z0 + 1.4, top + 1.9), T(0.16, { id: m.id() })); const l = 1.4 + 2.2 * roll(i, 9); m.quad(A(a + 0.2, Z0 - 7.4, top - 1.6 - sag - l), A(b - 0.3, Z0 - 7.4, top - 1.6 - sag - l), A(b, Z0 - 7.4, top - 1.6 - sag), A(a, Z0 - 7.4, top - 1.6 - sag), T(0.6, { id })); } for (const x of [X0 + 1.2, X1 - 1.2]) m.tube([[x, y - 1, Z0 - 6.8], [x, top - 2, Z0 - 6.8]], 0.5, 5, T(0.4)); }
  // верши: по балке и связкой в углу
  for (const [x, h, r] of [[-0.6, 13, 2.6], [8.2, 14, 2.9], [20, 12.5, 2.6]]) hang(m, x, top - 0.1, Z0 + 1.2, h, r, 0.05 * Math.sin(x), x); for (const [x, z, a, t] of [[24.2, Z1 - 5, 0.24, 0.5], [21, Z1 - 4.2, 0.12, 2], [26.2, Z1 - 8.5, -0.16, 1]]) { m.push().move(x, y, z).rotY(t).rotZ(a); trap(m, 18, 3.2); m.pop(); }
  // корзины: горой у столба, плоские стопкой, большая с крышкой
  const at = (x, z, yy, f, t = 0, r = 0) => { m.push().move(x, y + yy, z).rotY(r).rotZ(t); f(); m.pop(); };
  at(2.6, Z0 + 6.5, 0, () => weave(m, [[2.6, 0], [4.3, 3.6], [4.5, 7.4], [3.9, 9.6]], 14)); at(11.2, Z0 + 8.2, 0, () => weave(m, [[3.4, 0], [4.9, 2.4], [5.2, 5.8]], 14)); at(11.6, Z0 + 8.6, 6, () => weave(m, [[2.6, 0], [3.8, 2.2], [4.1, 4.4]], 12), 0.08); at(5.4, Z0 + 14, 0, () => weave(m, [[3.2, 0], [4.4, 5], [3.4, 11], [2.2, 13]], 12));
  at(17.6, Z0 + 5.2, 0, () => { for (let i = 0; i < 4; i++) { m.push().move(0.3 * Math.sin(i * 2), i * 1.25, 0).rotY(i); weave(m, [[3.2, 0], [4.4, 1.1]], 12, { mouth: i === 3 }); m.pop(); } });
  at(-6.6 + 5.2, Z0 - 3.6, 0, () => weave(m, [[1.9, 0], [2.9, 2.2], [2.7, 4.6]], 11), 0, 0.4); at(29.4, Z0 - 3.4, 0, () => weave(m, [[2.4, 0], [3.7, 2.6], [3.9, 6]], 12)); at(33.2, Z0 - 2.4, 2.4, () => weave(m, [[2, 0], [3, 2], [3.1, 4.2]], 11), 1.35, -0.5);
  // недоплетённая
  at(8.6, Z0 + 2.9, 3.4, () => { weave(m, [[2.2, 0], [3.2, 1.8], [3.3, 3.2]], 12); const id = m.id(); for (let k = 0; k < 12; k++) { const u = k / 12 * TAU, s = Math.sin(u), c = Math.cos(u), l = 5.5 + 2.4 * roll(k, 12), w = 0.6 + 0.5 * roll(k, 13); m.tube([[s * 3.3, 3.2, c * 3.3], [s * (3.5 + w * 0.4), 3.2 + l * 0.6, c * (3.5 + w * 0.4)], [s * (3.4 + w * 1.7), 3.2 + l, c * (3.4 + w * 1.7)]], 0.17, 3, T(0.82, { id, emis: 0.08 })); } }); at(8.6, Z0 + 2.9, 0, () => { m.box(-3, 0, -2.6, 3, 3.4, 2.6, { ...T(0.4), skip: 'd' }); });
  // прутья снопом
  { const id = m.id(); for (let k = 0; k < 9; k++) m.tube([[14.6 + 0.9 * roll(k, 1), y, Z1 - 3.4 + 1.2 * roll(k, 2)], [13.4 + 3.4 * roll(k, 3), y + 19 + 4 * roll(k, 4), Z1 - 2.6 + 1.4 * roll(k, 5)]], 0.24, 3, T(0.6 + 0.2 * (k % 2), { id })); m.box(13.8, y + 7, Z1 - 4, 16.4, y + 7.8, Z1 - 1.4, T(0.2)); }
}
export function buildWood(m, g, o = {}) { shutters(m); roofs(m); beam(m); shop(m); if (o.hot) shutTop(m); { const x = AD.DOOR.X + 11, y = 14.2, z = H.Z1 + 0.6; m.box(x - 1.6, y - 1, z - 1, x + 1.6, y, z + 2.4, { ...T(0.5), skip: 'b' }); m.push().move(x, y, z + 1.2).lathe([[0.7, 0], [1.3, 0.6], [1.1, 1.1], [0.4, 1.2]], 7, T(0.6)).pop(); m.push().move(x + 0.9, y + 1.1, z + 1.2).lathe([[0.02, 0], [0.32, 0.45], [0, 1.7]], 5, { ...FIRE }).pop(); } return m; }

// ══ ОТВЕТ ══ прошёл как велено: был на дне, поднялся, вышел к дверям и встал. Секунды — от этого мига
//   OPEN — ставни, CALL — голос, GO — корзина пошла, DOWN — сколько спускают; висит WAIT; на TUG и чуть позже дёрнули; UP — сколько поднимают; SHUT — ставни
export const ANSWER = { NEED: 1, OPEN: 0.7, CALL: 1.25, GO: 2.5, DOWN: 5.4, WAIT: 8.6, TUG: 3.4, UP: 5.6, IN: 0.8, SHUT: 0.9, PULLS: 9, LATE: 75 };
const A = ANSWER, LAND = A.GO + A.DOWN, TOP_W = winBox('s', WIN.s[WIN.s.length - 1]), HEAD = [17.2, TOP_W[2] + 5.4, H.Z1 - 1.2];
// где корзина: y — дно, off — сколько до окна (0 — на блоке, 1 — внесли)
export function basketAt(t, up, rest = AD.DROP.REST) {
  const top = PULLEY.Y - 13.5, D = top - rest; if (t < A.GO) return null;
  if (t < up) { const u = cl((t - A.GO) / A.DOWN), e = smooth(u) * 0.55 + u * 0.45, rip = 0.011 * Math.sin(u * TAU * 8) * (1 - u) * u * 4, tug = [A.TUG, A.TUG + 0.62].reduce((q, d) => { const v = (t - LAND - d) / 0.34; return q + (v > 0 && v < 1 ? Math.sin(v * Math.PI) ** 2 * 2.3 : 0); }, 0), sag = u >= 1 ? 0.9 * Math.exp(-(t - LAND) * 2.2) * Math.sin((t - LAND) * 9) : 0; return { y: top - D * (e + rip) + tug + sag, in: 0, pull: u < 1 ? u * 8 : 0, part: u }; }
  const v = (t - up) / A.UP; if (v < 1) { const k = v * A.PULLS, i = Math.floor(k), f = smooth(cl((k - i) / 0.72)); return { y: rest + D * (i + f) / A.PULLS, in: 0, pull: k, part: 1 - v }; }
  const w = (t - up - A.UP) / A.IN; return w < 1 ? { y: top + 2 * Math.sin(w * Math.PI), in: smooth(w), pull: 0, part: 0 } : null;
}
export const overAt = up => up + A.UP + A.IN + A.SHUT;
const glow = { x: 17.5, y: TOP_W[2] + 7, z: H.Z1 + 4, k: 0 }, lampB = { x: 0, y: 0, z: 0, k: 0 };
// голоса не записаны: лепятся как у почты (postsound.js throat). call — «э-эй», с десяти саженей; ask — короткое, вверх; oh — вниз, без обиды
const pts = (...P) => u => { let i = 1; while (i < P.length - 1 && u > P[i][0]) i++; const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * smooth(cl((u - a) / (b - a || 1))); };
export const VOICE = {
  call: [1.25, null, v => { const p = v.R(0.96, 1.05), m1 = [[pts([0, 420], [0.25, 560], [1, 540]), 95, 1], [pts([0, 1500], [0.3, 1780], [1, 1700]), 130, 0.62], [() => 2550, 190, 0.34], [() => 3500, 260, 0.13]], m2 = [[pts([0, 520], [0.45, 600], [0.75, 480], [1, 330]), 95, 1], [pts([0, 1720], [0.5, 1850], [1, 2250]), 130, 0.66], [pts([0, 2550], [1, 2850]), 190, 0.36], [() => 3600, 260, 0.14]];
    v.throat({ t: 0.01, len: 0.27, f: pts([0, 168 * p], [0.5, 196 * p], [1, 188 * p]), a: pts([0, 0], [0.16, 0.75], [0.7, 0.62], [1, 0.18]), mouth: m1, ms: 0.42, air: 0.02, wob: 0.012 }); v.throat({ t: 0.3, len: 0.78, f: pts([0, 205 * p], [0.2, 262 * p], [0.55, 252 * p], [1, 176 * p]), a: pts([0, 0.2], [0.1, 1], [0.6, 0.85], [1, 0]), mouth: m2, ms: 0.4, air: 0.02, wob: 0.014 }); }, 24000],
  ask: [0.46, null, v => { const p = v.R(0.97, 1.04); v.throat({ t: 0.01, len: 0.33, f: pts([0, 172 * p], [0.35, 190 * p], [1, 296 * p]), a: pts([0, 0], [0.14, 1], [0.7, 0.8], [1, 0]), mouth: [[pts([0, 500], [0.4, 700], [1, 640]), 100, 1], [pts([0, 1300], [1, 1480]), 130, 0.55], [() => 2500, 200, 0.3]], ms: 0.42, air: 0.03, wob: 0.012 }); }, 24000],
  oh: [0.8, null, v => { const p = v.R(0.97, 1.03); v.throat({ t: 0.01, len: 0.62, f: pts([0, 214 * p], [0.25, 204 * p], [1, 128 * p]), a: pts([0, 0], [0.12, 0.8], [0.45, 0.62], [1, 0]), mouth: [[pts([0, 620], [0.6, 480], [1, 360]), 100, 1], [pts([0, 1150], [1, 820]), 130, 0.45], [() => 2450, 210, 0.2]], ms: 0.5, air: 0.07, wob: 0.014 }); }, 24000],
};
const spoken = new Map();
function say(E, name, lv) {
  if (E.paper || !ready()) return; const h = hear(E, HEAD[0], HEAD[2], 330); if (!h) return; let q = spoken.get(name); if (!q || q.c !== ctx) { const d = mould(name, VOICE[name][3], Math.random, VOICE[name]), b = ctx.createBuffer(1, d.length, VOICE[name][3]); b.getChannelData(0).set(d); spoken.set(name, q = { c: ctx, b }); }
  const k = lv * (0.35 + 0.65 * h.lv); play(q.b, { lv: k, pan: h.pan, back: h.back * 0.5, top: 5200 }); play(q.b, { lv: k * 0.34, pan: -h.pan * 0.6, at: 0.13, top: 1900 }); play(q.b, { lv: k * 0.15, pan: h.pan * 0.8, at: 0.29, top: 1100 });             // и дважды от стен
}
const CREAK = creakOf('hinge', [26, 58, 36], 0.5, 0.08), SQUEAK = creakOf('hinge', [74, 128, 88], 0.17, 0.02), WICKER = [0.24, b => b.grit(1, 22, 500, 2600, 1.6, 0.16).hiss(0.25, 500, 2400, 0.14, 0, 0.3, 1, 90)], CLAP = [0.3, b => b.hit(1, BODY.plank, 1.6).hiss(0.2, 300, 2600, 0.02).hit(0.65, BODY.door, 2.4, 0.075).hiss(0.12, 300, 2000, 0.02, 0.075)];

// верёвка — ленточкой к глазу: ближе нитка, издали не тоньше точки
function cord(m, a, b, E, o, k = 1) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = [(a[0] + b[0]) / 2 - E.x, (a[1] + b[1]) / 2 - E.y, (a[2] + b[2]) / 2 - E.z]; let n = [d[1] * c[2] - d[2] * c[1], d[2] * c[0] - d[0] * c[2], d[0] * c[1] - d[1] * c[0]]; const l = Math.hypot(...n) || 1, at = p => Math.max(0.11, Math.hypot(p[0] - E.x, p[1] - E.y, p[2] - E.z) * 0.00085) * k, wa = at(a) / l, wb = at(b) / l; m.quad([a[0] - n[0] * wa, a[1] - n[1] * wa, a[2] - n[2] * wa], [b[0] - n[0] * wb, b[1] - n[1] * wb, b[2] - n[2] * wb], [b[0] + n[0] * wb, b[1] + n[1] * wb, b[2] + n[2] * wb], [a[0] + n[0] * wa, a[1] + n[1] * wa, a[2] + n[2] * wa], o); }
// та самая корзина: круглая, с дужкой; на дужке глиняная плошка с огоньком — посмотреть, кто внизу. Внутри пусто
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
function pail(m, tk, lit) {
  m.stamp(part('корзина', q => { weave(q, [[2.2, 0], [3.3, 1.6], [3.5, 3.6], [3.3, 4.8]], 22, { a: 0.95, b: 0.5, e: 0.12, step: 0.62 }); for (const [y, up] of [[0.02, 0], [0.3, 1]]) { const id = q.id(); for (let j = 0; j < 3; j++) for (let k = 0; k < 11; k++) { const S = (r, u) => [Math.sin(u / 11 * Math.PI * 2) * r, y, Math.cos(u / 11 * Math.PI * 2) * r], r0 = 2.24 * j / 3, r1 = 2.24 * (j + 1) / 3, P = [S(r0, k + 1), S(r0, k), S(r1, k), S(r1, k + 1)]; q.poly(up ? P : P.reverse(), T((j + k) % 2 ? 0.95 : 0.5, { emis: 0.12, id })); } }      // дно: тем же плетением, снизу и изнутри
    q.tube(Array.from({ length: 11 }, (_, k) => { const a = k / 10 * Math.PI; return [Math.cos(a) * 3.35, 4.6 + Math.sin(a) * 5.6, 0]; }), 0.24, 4, T(0.85, { emis: 0.14 })); q.push().move(-1.5, 9.6, 0); q.lathe([[0.3, -0.9], [1.0, -0.4], [0.9, 0.1], [0.35, 0.25]], 7, { ...T(0.6), cap: 'd' }); q.pop(); }));
  if (lit) { const f = 1 + 0.14 * Math.sin(tk * 0.31) + 0.08 * Math.sin(tk * 0.77), id = m.id(); m.push().move(-2.35, 9.9, 0); m.lathe([[0.02, 0], [0.3, 0.4], [0.24, 0.8 * f], [0, 1.6 * f]], 5, { ...FIRE, id }); m.pop(); }
}
// тот, кому письмо: высунулся по пояс — снизу видно голову да руки на верёвке; ставни, свет за спиной
function upstairs(m, tk, t, end, B, E) {
  const o = t < A.OPEN ? 0 : t < end - A.SHUT ? smooth((t - A.OPEN) / 0.5) : 1 - smooth((t - end + A.SHUT) / 0.4), [x0, x1, y0, y1] = TOP_W, zf = H.Z1 - lean(y0), mid = (x0 + x1) / 2;
  if (o > 0.02) { const id = m.id(), z = zf - THICK - 0.1; m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { ...FIRE, id }); m.quad([x0 + 0.05, y1 - 0.05, z], [x1 - 0.05, y1 - 0.05, z], [x1 - 0.05, y1 - 0.05, zf], [x0 + 0.05, y1 - 0.05, zf], { ...FIRE, id }); }
  else m.quad([x0, y0, zf - THICK], [x1, y0, zf - THICK], [x1, y1, zf - THICK], [x0, y1, zf - THICK], NIGHT);
  for (const s of [-1, 1]) { const hx = s < 0 ? x0 : x1, a = o * 1.95, w = (x1 - x0) / 2 - 0.1, c = Math.cos(a), q = Math.sin(a), P = (u, y, d = 0) => [hx - s * u * c + s * d * q * 0, y, zf + 0.25 + u * q + d], id = m.id(), F = [P(0, y0 + 0.1), P(w, y0 + 0.1), P(w, y1 - 0.1), P(0, y1 - 0.1)]; m.poly(F, T(0.46, { id })); for (const y of [y0 + 2, y1 - 3]) m.quad(P(0.3, y, 0.12), P(w - 0.3, y, 0.12), P(w - 0.3, y + 0.8, 0.12), P(0.3, y + 0.8, 0.12), T(0.16, { id })); }
  const here = smooth((t - A.OPEN - 0.25) / 0.6) * (1 - smooth((t - end + A.SHUT + 0.35) / 0.5)); if (here < 0.03) return;
  const out = 4.6 * here, id = m.id(), pull = B ? B.pull : 0, dress = T(0.3, { id: m.id() }), skin = T(0.9, { emis: 0.16, id }); m.push().move(HEAD[0], HEAD[1] - (1 - here) * 7, zf - 2.2 + out);
  m.sweep([[0, -4.3, -7], [0, -3.4, -3.6], [0, -2.2, -1], [0, -1.2, 0.5]], u => [mix(3.5, 1.1, Math.pow(u, 2.2)), mix(2.2, 1, u)], 9, { ...dress, cap: 'b' }); const nod = 0.5 + 0.25 * Math.sin(tk * 0.05); m.push().move(0, 0.4, 1.1).rotX(nod).scale(1.45, 1.8, 1.6).lathe([[0, -1], [0.7, -0.72], [1, 0], [0.78, 0.62], [0, 1]], 9, { smooth: true, ...skin }).pop(); m.push().move(0, 0.9, 0.4).rotX(nod).scale(1.66, 1.6, 1.5).lathe([[0.9, -0.3], [1, 0.1], [0.7, 0.72], [0, 1]], 8, { smooth: true, ...T(0.12), id: m.id() }).pop(); m.pop();
  // руки перебирают верёвку: она от блока идёт вниз, к окну
  const R0 = [PULLEY.X, PULLEY.Y + 1.2, PULLEY.Z - 0.3], R1 = [HEAD[0] + 0.6, HEAD[1] - 3.4, zf + 1.2], on = q => [mix(R1[0], R0[0], q), mix(R1[1], R0[1], q), mix(R1[2], R0[2], q)]; if (B) for (const s of [0, 1]) { const f = ((pull * 0.5 + s * 0.5) % 1), h = on(0.04 + 0.2 * (B.pull ? f : 0.2 + 0.3 * s)), sh = [HEAD[0] + (s ? 2.6 : -2.6), HEAD[1] - 2.6, zf - 1 + out]; m.sweep([sh, [(sh[0] + h[0]) / 2 + (s ? 1.4 : -1.4), (sh[1] + h[1]) / 2 - 1.2, (sh[2] + h[2]) / 2], h], u => mix(0.95, 0.5, u), 5, { ...skin, id: m.id(), cap: 'ab', fine: 2 }); }
  if (B) cord(m, R0, R1, E, T(0.85, { emis: 0.2, id: m.id() }), 0.9);
}

// ── КАЖДЫЙ КАДР ──
export function liveAddress(m, tk, E, g, mem) {
  const dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1); mem.tk = tk; const t1 = tk / 60, calm = !!E.calm;
  // верши на балке качает ветром
  const y = L.FLOOR + 29.4; for (const [i, [x, h, r]] of SWAY.entries()) { const w = (E.wind || 0) * (calm ? 0.4 : 1), a = 0.03 + 0.12 * w; m.push().move(x, y, AD.S.Z0 + 1.2).rotZ(a * Math.sin(t1 * (1.7 - 0.12 * i) + i * 2)).rotX(a * 0.7 * Math.sin(t1 * (1.5 + 0.1 * i) + i)).rotY(0.4 * Math.sin(t1 * 0.5 + i * 1.3)); m.stamp(part('верша' + i, q => { q.tube([[0, 0, 0], [0, -3, 0]], 0.14, 3, T(0.5)); q.push().move(0, -3, 0).rotZ(Math.PI); trap(q, h, r); q.pop(); })); m.pop(); }
  // дорога: дно — подъём — двери. Ушёл с неё — всё сначала
  const { x, z } = E, lane = x > L.X0 - 1 && x < L.X1 + 1, gate = x > -5 && x < 31 && z > H.Z1 && z < SOUTH; if (mem.t === undefined) {
    if (lane && z > LOWZ && z < L.UPZ) { mem.way = 1; mem.at = t1; } else if (mem.way === 1 && lane && z >= L.UPZ) mem.way = 2; else if (mem.way && !lane && !gate) mem.way = 0; if (mem.way && t1 - mem.at > A.LATE) mem.way = 0;
    if (mem.way === 2 && gate && Math.hypot(x - AD.DOOR.X, z - H.Z1 - 9) < 21 && (E.still || 0) > A.NEED && !E.paper && !E.seam && (E.due ?? 1e9) > 140) { mem.t = 0; mem.way = 0; mem.up = LAND + A.WAIT; mem.did = new Set(); }
  } else mem.t += dt;
  const t = mem.t; if (t === undefined) { glow.k = lampB.k = 0; upstairsShut(m); return; }
  // ушёл не дождавшись — подняли
  if (t > LAND && t < mem.up && Math.hypot(x - AD.DROP.X, z - AD.DROP.Z) > 62) mem.up = t + 0.6; const end = overAt(mem.up), once = (k, at, f) => { if (t >= at && !mem.did.has(k)) { mem.did.add(k); if (t - at < 0.6) f(); } };
  // стоит прямо под корзиной — повиснет над головой; отошёл — опустят
  const near = Math.hypot(x - AD.DROP.X, z - AD.DROP.Z) < 7.5; mem.rest = mix(mem.rest ?? AD.DROP.REST, near ? 25 : AD.DROP.REST, 1 - Math.exp(-dt * 2.4)); const B = basketAt(t, mem.up, mem.rest);
  once('open', A.OPEN, () => sound(E, 'ad-creak', CREAK, HEAD[0], HEAD[2], { R: 300, lv: 0.022 })); once('call', A.CALL, () => say(E, 'call', 0.036)); once('land', LAND, () => sound(E, 'ad-wicker', WICKER, AD.DROP.X, AD.DROP.Z, { lv: 0.03 })); once('ask', LAND + A.TUG + 0.1, () => { if (t < mem.up) { say(E, 'ask', 0.03); sound(E, 'ad-wicker', WICKER, AD.DROP.X, AD.DROP.Z, { lv: 0.03, rate: 1.1 }); } }); once('tug', LAND + A.TUG + 0.72, () => { if (t < mem.up) sound(E, 'ad-wicker', WICKER, AD.DROP.X, AD.DROP.Z, { lv: 0.028, rate: 0.95 }); }); once('oh', mem.up + 0.15, () => say(E, 'oh', 0.024)); once('shut', end - A.SHUT + 0.25, () => sound(E, 'ad-clap', CLAP, HEAD[0], HEAD[2], { R: 300, lv: 0.034 }));
  if (B && B.pull) { const k = Math.floor(B.pull); if (k !== mem.k) { mem.k = k; sound(E, 'ad-squeak', SQUEAK, PULLEY.X, PULLEY.Z, { R: 300, lv: 0.022, rate: 0.92 + 0.16 * roll(k, 3) }); } }
  upstairs(m, tk, t, end, B, E);
  if (B) { const l = PULLEY.Y - B.y, s = calm ? 0.2 : 1, f = t - A.GO, am = (1.1 + 2.4 * Math.sin(cl(f / A.DOWN) * Math.PI)) * Math.exp(-Math.max(0, f - A.DOWN) * 0.28) + 0.5 * (E.wind || 0), w = Math.sqrt(140 / Math.max(30, l)), dx = s * am * Math.sin(f * w * 1.05 + 0.4) * (1 - B.in), dz = s * 0.7 * am * Math.sin(f * w + 1.9) * (1 - B.in), X = mix(PULLEY.X + dx, HEAD[0] + 1, B.in), Z = mix(PULLEY.Z + dz, H.Z1 - 4, B.in), lit = B.in < 0.6;
    m.push().move(X, B.y, Z).rotZ(-dx / l).rotX(dz / l).rotY(0.5 + 1.1 * s * Math.sin(f * 0.55)); pail(m, tk, lit); m.pop(); cord(m, [PULLEY.X, PULLEY.Y + 1.2, PULLEY.Z + 0.6], [X, B.y + 10.1, Z], E, T(0.88, { emis: 0.24, id: m.id() })); Object.assign(lampB, { x: X - 2, y: B.y + 11, z: Z, k: lit ? 0.9 : 0 }); } else lampB.k = 0;
  glow.k = 0.9 * smooth((t - A.OPEN) / 0.5) * (1 - smooth((t - end + A.SHUT) / 0.4));
  if (t > end + 0.2) { mem.t = undefined; mem.k = undefined; }
}
const shutTop = m => { const [x0, x1, y0, y1] = TOP_W, z = H.Z1 - lean(y0), mid = (x0 + x1) / 2; m.quad([x0, y0, z - THICK], [x1, y0, z - THICK], [x1, y1, z - THICK], [x0, y1, z - THICK], NIGHT); for (const [a, b] of [[x0, mid - 0.1], [mid + 0.1, x1]]) { const id = m.id(); m.quad([a, y0 + 0.1, z + 0.25], [b, y0 + 0.1, z + 0.25], [b, y1 - 0.1, z + 0.25], [a, y1 - 0.1, z + 0.25], T(0.46, { id })); for (const y of [y0 + 2, y1 - 3]) m.quad([a + 0.3, y, z + 0.37], [b - 0.3, y, z + 0.37], [b - 0.3, y + 0.8, z + 0.37], [a + 0.3, y + 0.8, z + 0.37], T(0.16, { id })); } };
const upstairsShut = m => m.stamp(part('ставни', shutTop));

// упоры: у ворот проход тридцать, в улице — восемнадцать; из лавки берут с улицы, внутрь не войти. Стенка к дороге держит, но смотреть через неё не мешает
const G0 = AD.G, STONE_FEET = [[G0.X - G0.W - G0.P - 1.8, G0.X - G0.W + 1.5, G0.Z - G0.D - 2.2, G0.Z + G0.D + 2.2], [G0.X + G0.W - 1.5, G0.X + G0.W + G0.P + 1.8, G0.Z - G0.D - 2.2, G0.Z + G0.D + 2.2], [22.8, 31.4, -191, -99], [49.5, 57.8, -195.4, -30.4], [-7.2, 31, -103.2, -63.2], [-1.6, 15.6, -64, -58.4], [-9.7, -2.4, -68, -31], [28, 57.8, -38.7, -30.4], [4, 27, -152, -107.6], [76, -143, 15.6], [101, -126, 15], [79, -112, 16]];
const WOOD_FEET = [[-5, 31.6, -38.6, -11.6], [-1.4, -39.6, 4.8], [29.4, -39.4, 5.2], [33.6, -38.4, 5], [-1.8, -42.8, 2.6], [27.8, -42.8, 2.6]];
export const ROWS = [
  ['path_address', AD.AT, { stone: true }, buildStone, 1, [0, 0], STONE_FEET, [-20, 60, -196, -10], { floor: (x, z) => paveOf(x, z), floorBox: [-6, 53, -196, -34], step: 'stone', holes: [['p', [L.X0, SOUTH], [L.X1, SOUTH], [L.X1, L.IN + 1], [L.X0, L.IN + 1]]], view: [120, 0] }],
  ['path_address_wood', AD.AT, { of: 'path_address' }, buildWood, 1, [0, 0], WOOD_FEET, null, { live: liveAddress, lives: [], own: d => (d < 420 ? 0 : d < 1000 ? 5 : 90), lamps: [{ x: AD.DOOR.X + 11, y: 17, z: H.Z1 + 4, r: 66, k: 0.75, breath: 0.12, flicker: 0.1, ph: 0.3, dot: false }, { x: 0, y: 0, z: 0, r: 60, k: 0.9, breath: 0.05, flicker: 0.1, ph: 0, dot: false, at: () => glow, stop: p => p }, { x: 0, y: 0, z: 0, r: 58, k: 0.9, breath: 0.05, flicker: 0.12, ph: 0.5, dot: false, at: () => lampB, stop: p => p }] }],
];
export const KEYS = [];
