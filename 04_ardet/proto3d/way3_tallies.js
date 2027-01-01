// ═══════════════════════════════════════
// СГОРЕВШИЕ БИРКИ — путь «Счёт», станция «Сгоревшие бирки» (кольцо 6, запад). Слово автора 31.12: «делай дальше по списку из атласа объекты».
//   Лондон, 16 октября 1834. Казначейство избавлялось от двух телег старых счётных палочек. Раздать на дрова бедным не догадались; Диккенс потом высмеял: «the order went forth that they were to be
//   privately and confidentially burnt». Жгли в двух печах под палатой лордов; дымоходы шли под её полом и дальше вверх по стенам. В четыре часа двое приезжих, зашедших взглянуть на гобелены,
//   чувствовали жар пола сквозь сапоги; тогда же рабочие подложили последнее, закрыли дверцы и ушли в трактир. После пяти загорелась обшивка, в шесть из-под двери показался огонь, к утру не стало
//   парламента (en.wikipedia.org/wiki/Burning_of_Parliament). Бирка казначейства — квадратная палочка с зарубками поперёк; на большие суммы — до двух с половиной метров (London Museum, object 71971).
//   Угол палаты: дубовая обшивка, стрельчатые окна, две башенки. Посередине чугунная печь, сама как дворец; дверца приоткрыта, по бокам бирки торцами ровно, ведро, метла; снаружи, у ступеней, — корзина для дров, пустая. Встал греться — свет
//   выходит из-под печи швами пола, под ногами и дальше, а потом по обшивке справа и слева и за спину: горит за стеной. Чем дольше греешься, тем выше; под конец над зубцами стоит пламя — тот самый
//   парламент. А у дверцы по-прежнему тепло и порядок. Отошёл — остывает. Загорелся городок — горит само, днём и ночью.
//   Проходит настоящий огонь — свет по швам уходит обратно под печь, последней гаснет топка. Обшивки, пола и штабелей нет, стоят камень и печь, а в холодной печи лежат целые бирки. Единственные.
//   Зарубки режет та же функция, что на кости у костра (pathways.js tallyMarks). Наше: печь стоит в самой палате, а не под ней (так и у Диккенса: «a stove in the House of Lords»); её вид; угол вместо зала.
// Свои оси: +z — из палаты, навстречу идущему из городка; начало — середина пола.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt, burnsAt } from './burn.js';
import { tallyMarks } from './pathways.js';                                                 // круг ввоза безвреден: зовём, когда мир уже собирают
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 };
// AT — середина пола; W — полуширина, BACK и FRONT — глубина, WALL — толщина стены, H — её верх, OAK — верх обшивки; STOVE — где печь
export const HALL = { AT: [4290, 11597], TURN: 0.52, W: 33, BACK: -26, FRONT: 17, WALL: 5, H: 49, LOW: 27, OAK: 25, STOVE: -15, FEED: 14, COOL: 26 };
const CA = Math.cos(HALL.TURN), SA = Math.sin(HALL.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
const topOf = G => { let y = -1e9; for (let x = -HALL.W; x <= HALL.W; x += 11) for (let z = HALL.BACK; z <= HALL.FRONT; z += 10.75) y = Math.max(y, G(x, z)); return y + 0.6; };       // пол — над самой высокой точкой земли под ним
const STEPS = 3, SD = 5.5, SH = 2.1; let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...HALL.AT));                 // сколько единиц пути огонь ушёл дальше палаты

// ── камень ── основание со ступенями, стены со стрельчатыми окнами, башенки
const WIN = [-17.5, 17.5].map(x => ({ x, w: 5, sill: 28.5, spring: 37, top: 44.5 })), archY = (q, u) => q.spring + (q.top - q.spring) * (1 - Math.abs(u)) ** 0.62;
// грань стены с окнами: at(x, y) — точка грани; dir — куда лицо (обход)
function pierced(m, at, x0, x1, y0, y1, wins, dir, o) {
  const F = (a, b, c, d) => m.quad(...(dir > 0 ? [a, b, c, d] : [b, a, d, c]).map(p => at(...p)), o), cut = [y0, ...new Set(wins.flatMap(q => [q.sill, q.spring]))].concat(y1).filter((y, i, L) => !i || y > L[i - 1] + 0.01), strip = (a, b) => { for (let i = 0; i + 1 < cut.length; i++) F([a, cut[i]], [b, cut[i]], [b, cut[i + 1]], [a, cut[i + 1]]); }; let x = x0;      // простенок делится там же, где окно: у цельного по шву светились точки
  for (const q of wins) { const a = q.x - q.w, b = q.x + q.w; strip(x, a); F([a, y0], [b, y0], [b, q.sill], [a, q.sill]); const n = 10; for (let k = 0; k < n; k++) { const u = -1 + 2 * k / n, v = u + 2 / n, xa = q.x + u * q.w, xb = q.x + v * q.w; F([xa, archY(q, u)], [xb, archY(q, v)], [xb, y1], [xa, y1]); } x = b; }
  strip(x, x1);
}
function shell(m, G, F, hot) {
  const { W, BACK, FRONT, WALL, H, LOW } = HALL, t = hot ? 0.24 : 0.66, dn = (x, z) => G(x, z) - 3, zb = BACK - WALL, id = m.id(), o = T(t, { id });
  // задняя стена: изнутри и снаружи; откосы окон, переплёт
  pierced(m, (x, y) => [x, y, BACK], -W, W, F - 0.5, F + H, WIN.map(q => ({ ...q, sill: q.sill + F, spring: q.spring + F, top: q.top + F })), 1, T(t * 1.15, { id: m.id() })); pierced(m, (x, y) => [x, y, zb], -W - WALL, W + WALL, Math.min(dn(-W, zb), dn(W, zb)), F + H, WIN.map(q => ({ ...q, sill: q.sill + F, spring: q.spring + F, top: q.top + F })), -1, o);
  for (const q of WIN) { const n = 12, P = [[-1, q.sill], ...Array.from({ length: n + 1 }, (_, k) => [-1 + 2 * k / n, archY(q, -1 + 2 * k / n)]), [1, q.sill]], ri = m.id(); for (let k = 0; k < P.length; k++) { const [u, y] = P[k], [v, y2] = P[(k + 1) % P.length], a = [q.x + u * q.w, F + y], b = [q.x + v * q.w, F + y2]; m.quad([a[0], a[1], BACK], [a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], BACK], T(t * 0.5, { id: ri })); }
    const bar = { ...T(t * 0.9), id: m.id() }, zc = BACK - WALL / 2; m.box(q.x - 0.35, F + q.sill, zc - 0.4, q.x + 0.35, F + q.top - 1.4, zc + 0.4, bar); m.box(q.x - q.w, F + 34, zc - 0.35, q.x + q.w, F + 34.7, zc + 0.35, bar); for (const s of [-1, 1]) m.tube([[q.x + s * q.w, F + q.spring - 0.5, zc], [q.x + s * q.w * 0.62, F + q.spring + 3, zc], [q.x + s * 0.3, F + q.spring + 4.6, zc]], 0.4, 4, bar); }
  // боковые: верх косым срезом, как на разрезе
  const topAt = z => mix(H, LOW, smooth((z - BACK - 6) / (FRONT - BACK - 6))); for (const s of [-1, 1]) { const n = 9, xi = s * W, xo = s * (W + WALL), fi = m.id(), fo = m.id(), ft = m.id(); for (let k = 0; k < n; k++) { const a = mix(zb, FRONT, k / n), b = mix(zb, FRONT, (k + 1) / n), ya = F + topAt(a), yb = F + topAt(b), I = [[xi, F - 0.5, b], [xi, F - 0.5, a], [xi, ya, a], [xi, yb, b]], O = [[xo, dn(xo, a), a], [xo, dn(xo, b), b], [xo, yb, b], [xo, ya, a]], U = [[xi, yb, b], [xi, ya, a], [xo, ya, a], [xo, yb, b]]; m.quad(...(s > 0 ? I.map(p => p).reverse().map((p, i, L) => L[(i + 3) % 4]) : I), T(t * 1.15, { id: fi })); m.quad(...(s > 0 ? [O[1], O[0], O[3], O[2]] : O), T(t, { id: fo })); m.quad(...(s > 0 ? U : U.slice().reverse()), T(hot ? 0.4 : 0.95, { id: ft })); }
    const y1 = F + LOW, E = [[xi, dn(xi, FRONT), FRONT], [xo, dn(xo, FRONT), FRONT], [xo, y1, FRONT], [xi, y1, FRONT]]; m.quad(...(s > 0 ? E : [E[1], E[0], E[3], E[2]]), hot ? T(0.4) : BONE); }                                                              // срез — светлый
  // зубцы и поясок
  m.box(-W, F + H, zb - 0.7, W, F + H + 1.3, BACK + 0.7, T(t * 1.2)); for (let k = 0; k < 6; k++) { const x = -W + 5.5 + k * (2 * W - 11) / 5; m.box(x - 3.4, F + H + 1.3, zb, x + 3.4, F + H + 6.4, BACK, T(t)); m.box(x - 3.8, F + H + 6.4, zb - 0.4, x + 3.8, F + H + 7.4, BACK + 0.4, T(t * 1.3)); }
  // башенки по углам: восьмигранник, пояски, шпиль с крестоцветом
  for (const s of [-1, 1]) { const x = s * (W + 2.6), z = zb + 1.6, y0 = dn(x, z); m.push().move(x, 0, z); const P = (r, y) => [r, y]; m.lathe([P(7.6, y0), P(7.6, F + 6), P(6.4, F + 8), P(6.4, F + 60)], 8, { ...T(t), ph: Math.PI / 8 }); for (const y of [27, 47, 59]) m.lathe([P(6.5, F + y), P(7.4, F + y + 0.7), P(7.4, F + y + 1.7), P(6.5, F + y + 2.3)], 8, { ...T(t * 1.3), ph: Math.PI / 8 });
    m.lathe([P(6.7, F + 61), P(1.0, F + 80), P(0.7, F + 81.5), P(1.9, F + 82.7), P(0.7, F + 84), P(0.02, F + 86.5)], 8, { ...T(t * 1.1), ph: Math.PI / 8 }); { const id2 = m.id(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, c = Math.sin(a), q = Math.cos(a), r = 6.02, w = 1.25; for (const y of [32, 50]) { const V = (u, v) => [c * r + q * u, F + y + v, q * r - c * u]; m.poly([V(-w, 0), V(w, 0), V(w, 5.4), V(0, 7.6), V(-w, 5.4)].map(p => p), { ...NIGHT, id: id2 }); } } } m.pop(); }
  // основание и ступени
  const st = T(t * 0.9, { id: m.id() }); m.quad([-W, F - 0.2, FRONT], [W, F - 0.2, FRONT], [W, F - 0.2, BACK], [-W, F - 0.2, BACK], T(t, { id: m.id() })); for (let k = 0; k < STEPS; k++) { const y = F - 0.2 - k * SH, z0 = FRONT + k * SD, z1 = z0 + (k ? SD : 0); if (k) m.quad([-W - WALL, y, z1], [W + WALL, y, z1], [W + WALL, y, z0], [-W - WALL, y, z0], st); const n = 6; for (let i = 0; i < n; i++) { const a = mix(-W - WALL, W + WALL, i / n), b = mix(-W - WALL, W + WALL, (i + 1) / n); m.quad([a, Math.min(y - SH, G(a, z1)) - 1.5, z1], [b, Math.min(y - SH, G(b, z1)) - 1.5, z1], [b, y, z1], [a, y, z1], T(t * 0.62, { id: st.id + 1 })); } for (const s of [-1, 1]) { if (!k) continue; const x = s * (W + WALL), Q = [[x, Math.min(y - SH, G(x, z0)) - 1.5, z0], [x, Math.min(y - SH, G(x, z1)) - 1.5, z1], [x, y, z1], [x, y, z0]]; m.quad(...(s > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q), T(t * 0.55)); } }
  courses(m, G, F);
}
// ряды кладки снаружи: редкие линии и швы вперевязку
function courses(m, G, F) {
  const { W, BACK, WALL, H } = HALL, z = BACK - WALL - 0.08, id = 0, o = { ...NIGHT, id }; for (let y = 4; y < H - 2; y += 5.6) { const cut = WIN.filter(q => y > q.sill && y < q.top); let x = -W + 4; for (const q of cut) { m.quad([q.x - q.w, F + y, z], [x, F + y, z], [x, F + y + 0.22, z], [q.x - q.w, F + y + 0.22, z], o); x = q.x + q.w; } m.quad([W - 4, F + y, z], [x, F + y, z], [x, F + y + 0.22, z], [W - 4, F + y + 0.22, z], o); }
  for (let r = 0; r < 8; r++) for (let k = 0; k < 6; k++) { const x = -W + 6 + k * 11 + (r % 2) * 5.5 + 2 * (roll(k, r) - 0.5), y = 4 + (r - 1) * 5.6; if (x > W - 4 || WIN.some(q => Math.abs(x - q.x) < q.w + 1 && y + 5 > q.sill && y < q.top)) continue; if (roll(k, r + 9) > 0.7) continue; m.quad([x + 0.22, F + y + 0.2, z], [x, F + y + 0.2, z], [x, F + y + 5.6, z], [x + 0.22, F + y + 5.6, z], o); }
}

// ── печь ── чугун, три яруса с башенками: сама как дворец. Дверца — на петлях слева, приоткрыта
const FB = { W: 4.6, Y: 4.2, H: 8.6, Z: 5.6 };                                              // проём топки: полуширина, низ, рост; Z — лицо печи от её середины
const inStove = (m, F) => m.push().move(0, F, HALL.STOVE);
const pointed = (w, y0, y1, n = 6) => [[-w, y0], [w, y0], ...Array.from({ length: n + 1 }, (_, k) => { const u = 1 - 2 * k / n; return [u * w, y1 - 2.4 + 2.4 * (1 - Math.abs(u)) ** 0.7]; })];
function stove(m, F, hot) {
  const t = hot ? 0.1 : 0.17, { W, Y, H, Z } = FB; inStove(m, F); const o = T(t), hi = T(hot ? 0.24 : 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * 6.6, 0, sz * 3.9).lathe([[1.5, 0], [0.8, 1.1], [1.2, 2.2]], 7, { ...o, smooth: true }).pop();
  m.box(-8.4, 2.2, -5.8, 8.4, 3.3, 6.2, hi);
  // нижний ярус с топкой: лицо вокруг стрельчатого проёма
  const P = pointed(W, Y, Y + H), face = { ...o, id: m.id() }; m.quad([-7.6, 3.3, Z], [7.6, 3.3, Z], [7.6, Y, Z], [-7.6, Y, Z], face); for (const s of [-1, 1]) m.quad(...(s > 0 ? [[W, Y, Z], [7.6, Y, Z], [7.6, 14.6, Z], [W, 14.6, Z]] : [[-7.6, Y, Z], [-W, Y, Z], [-W, 14.6, Z], [-7.6, 14.6, Z]]), face);
  for (let k = 2; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; m.quad([b[0], b[1], Z], [a[0], a[1], Z], [a[0], 14.6, Z], [b[0], 14.6, Z], face); } m.box(-7.6, 3.3, -5.2, 7.6, 14.6, Z, { ...o, skip: 'fud' }); m.quad([-7.6, 14.6, Z], [7.6, 14.6, Z], [7.6, 14.6, -5.2], [-7.6, 14.6, -5.2], o);
  // нутро
  const zi = Z - 8.6, inn = T(0.04, { id: m.id() }); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; m.quad([a[0], a[1], Z], [a[0], a[1], zi], [b[0], b[1], zi], [b[0], b[1], Z], inn); } m.poly(P.map(([x, y]) => [x, y, zi]), inn);
  { const r = m.id(); for (let k = 1; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; m.tube([[a[0] * 1.06, a[1], Z + 0.2], [b[0] * 1.06, b[1], Z + 0.2]], 0.36, 4, { ...hi, id: r }); } }                                                             // валик вокруг проёма
  m.box(-8.3, 14.6, -5.9, 8.3, 15.7, 6.3, hi); for (const sx of [-1, 1]) for (const sz of [-1, 1]) spire(m, sx * 6.9, 15.7, sz * 4.4, 0.95, 5.4, o);
  // второй и третий ярус
  m.box(-5.4, 15.7, -4, 5.4, 22.4, 4, o); for (const x of [-3.2, 0, 3.2]) m.poly(pointed(1.0, 17, 21.4, 4).map(([u, v]) => [x + u, v, 4.06]), { ...hi, id: m.id() }); m.box(-6, 22.4, -4.6, 6, 23.3, 4.6, hi); for (const sx of [-1, 1]) for (const sz of [-1, 1]) spire(m, sx * 4.9, 23.3, sz * 3.4, 0.7, 3.8, o);
  m.box(-3.2, 23.3, -2.4, 3.2, 27.2, 2.4, o); m.box(-3.7, 27.2, -2.9, 3.7, 27.9, 2.9, hi); m.lathe([[2.6, 27.9], [0.9, 31.4], [0.5, 31.9], [1.1, 32.7], [0.3, 33.5], [0.02, 34.8]], 6, o);
  m.tube([[0, 20.4, -3.6], [0, 21.4, -7], [0, 21.8, -11.2]], 1.9, 9, T(t * 1.2)); m.push().move(0, 21.7, -10.4).rotX(Math.PI / 2).lathe([[2.9, -0.5], [2.9, 0.5]], 12, { ...hi, cap: 'ud' }).pop();                                                                                    // труба уходит в обшивку
  // дверца
  m.push().move(-W, 0, Z + 0.5).rotY(hot ? -1.9 : -1.05); const D = P.map(([x, y]) => [x + W, y]), dz = 0.45, di = m.id(); m.poly(D.map(([x, y]) => [x, y, dz]), { ...o, id: di }); m.poly(D.map(([x, y]) => [x, y, -dz]).reverse(), T(t * 0.7)); for (let k = 0; k < D.length; k++) { const a = D[k], b = D[(k + 1) % D.length]; m.quad([a[0], a[1], -dz], [b[0], b[1], -dz], [b[0], b[1], dz], [a[0], a[1], dz], hi); }
  for (const x of [2.6, 6.6]) m.poly(pointed(1.25, Y + 1.2, Y + 6.3, 4).map(([u, v]) => [x + u, v, dz + 0.06]), { ...hi, id: m.id() }); m.lathe([[0.02, 0]], 3, o); m.push().move(8.2, Y + 3.6, dz + 0.5).lathe([[0, -0.6], [0.6, 0], [0, 0.6]], 7, { ...BONE, smooth: true }).pop(); m.pop();
  m.pop();
}
function spire(m, x, y, z, r, h, o) { m.push().move(x, y, z).lathe([[r, 0], [r, h * 0.36], [r * 1.25, h * 0.42], [0.02, h]], 6, o).pop(); }

// ── бирка ── квадратная палочка с зарубками; длина 21 — как у кости, зарубки той же рукой. Лежит вдоль x, низ — y = 0
export const STICK = { L: 21, K: 0.75, S: 1.25 };
function tally(m, seed, tone, notch, ends = BONE) {
  const { L, S } = STICK, h = S / 2, id = m.id(), P = notch ? tallyMarks(seed % 7) : [], dark = { ...NIGHT, id: m.id() }, end = { ...ends, id: m.id() }; m.box(-L / 2, 0, -h, L / 2, S, h, { ...T(tone, { id }), skip: 'lr' }); m.quad([L / 2, 0, h], [L / 2, 0, -h], [L / 2, S, -h], [L / 2, S, h], end); m.quad([-L / 2, 0, -h], [-L / 2, 0, h], [-L / 2, S, h], [-L / 2, S, -h], end);
  // зарубка: канавка поперёк верха и клин с лица; издали — каждая третья, пошире
  P.forEach(([x, lean, w0], i) => { if (notch === 1 && i % 3) return; const w = w0 * (notch === 1 ? 2.2 : 1.2), a = x - lean * 0.5, b = x + lean * 0.5; m.quad([a - w / 2, S + 0.03, h], [a + w / 2, S + 0.03, h], [b + w / 2, S + 0.03, -h], [b - w / 2, S + 0.03, -h], dark); if (notch > 1) for (const s of [1, -1]) { const q = s > 0 ? a : b, V = [[q - w / 2, S, s * (h + 0.03)], [q, S * 0.42, s * (h + 0.03)], [q + w / 2, S, s * (h + 0.03)]]; m.tri(...(s > 0 ? V : V.reverse()), dark); } });
}
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
const put = (m, x, y, z, ry, seed, notch = 0, tone = 0) => { m.push().move(x, y, z).rotY(ry).scale(STICK.K).stamp(part(`б${seed % 5}:${notch}:${tone}`, q => tally(q, seed % 5, tone || 0.6 + 0.09 * (seed % 5), notch))).pop(); };
// штабель: палочки вдоль z, торцами к смотрящему; верхний ряд — с зарубками. n × rows
function pile(m, x0, z, F, n, rows, seed) {
  const s = STICK.S * STICK.K + 0.12, len = STICK.L * STICK.K, id = m.id(), end = m.id(), w = n * s; m.box(x0, F, z - len + 0.7, x0 + w, F + rows * s - 0.05, z - 0.6, T(0.28, { id, skip: 'db' }));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const d = 0.55 * roll(i + r * 13, seed), a = x0 + i * s + 0.1, b = a + s - 0.2, y0 = F + r * s + 0.07, y1 = y0 + s - 0.2; m.quad([a, y0, z - d], [b, y0, z - d], [b, y1, z - d], [a, y1, z - d], T(0.78 + 0.22 * roll(i * 3 + r, seed + 1), { id: end })); }
  for (let i = 0; i < n; i++) put(m, x0 + (i + 0.5) * s, F + rows * s, z - len / 2 - 0.4 * roll(i, seed + 5), Math.PI / 2, i + seed, 1);
}
// вязанка: девятнадцать палочек, две бечёвки
const HEX = [[0, 0], ...Array.from({ length: 6 }, (_, k) => [1, k / 6]), ...Array.from({ length: 12 }, (_, k) => [1.93, k / 12])];
function bundle(m, x, y, z, ry, seed) { const s = STICK.S * STICK.K * 1.04; m.push().move(x, y + 2.45 * s, z).rotY(ry); HEX.forEach(([r, u], i) => put(m, 0, Math.cos(u * TAU) * r * s - s / 2, Math.sin(u * TAU) * r * s, (roll(i, seed) - 0.5) * 0.03, i + seed, i > 6 && Math.cos(u * TAU) > 0.4 ? 1 : 0)); for (const q of [-4.1, 4.4]) m.push().move(q, 0, 0).rotZ(Math.PI / 2).lathe([[2.55 * s, -0.26], [2.64 * s, 0], [2.55 * s, 0.26]], 10, { ...NIGHT, smooth: true }).pop(); m.pop(); }
export function buildShell(m, g0, o = {}) {
  const G = turned(g0), F = topOf(G), black = !!o.hot && passed() > 70; m.push().rotY(HALL.TURN); shell(m, G, F, black); stove(m, F, black);                 // огонь ещё идёт — камень прежний, копоть на него кладёт краска (render.js sootOf)
  m.pop(); return m;
}

// ведро — своей вещью; и с ним же, когда кольцо сгорело, — то, что лежит в остывшей печи: целые бирки, рядком. Набор сгоревшего закоптил бы и их, поэтому их ведёт flow (main.js), один раз
export function buildPail(m, g0, o = {}) {
  const F = topOf(turned(g0)); m.push().rotY(HALL.TURN);
  // ведро: стоит, как велено
  m.push().move(23.5, F, -4).rotY(0.4); m.lathe([[2.4, 0], [3.3, 6.2]], 12, { ...T(o.hot && passed() > 70 ? 0.14 : 0.62), smooth: true }); m.lathe([[3.3, 6.2], [3.0, 6.2], [2.8, 4.4], [0, 4.4]], 12, { ...T(0.06), smooth: true }); m.tube(Array.from({ length: 9 }, (_, k) => [Math.cos(k / 8 * Math.PI) * 3.3, 6 + Math.sin(k / 8 * Math.PI) * 1.1, 1 + Math.sin(k / 8 * Math.PI) * 2.4]), 0.22, 4, { ...T(0.2), id: m.id() }); m.pop();
  m.pop(); return m;
}
// горит кольцо: до самого огня — тот же пожар, что и при городке; прошёл огонь — свет по швам уходит обратно под печь, пламя над зубцами садится, последней гаснет топка, и в ней из темноты
// проступают целые бирки
let clock = 0, far = 1e9, draft = 0;
export function leftOver(m, g0) {
  const G = turned(g0), F = topOf(G), q = passed(); if (q < 66) S.heat = cl(1 - (q - 16) / 38); m.push().rotY(HALL.TURN);
  if (q < 66) { blaze(m, G, F, clock, S.heat, far, { stove: cl((66 - q) / 14) }); if (S.heat > 0.25 && far < 330 && !(clock < draft && draft - clock < 100)) { draft = clock + 69; sound({ x: 0, z: far, yaw: 0 }, 'stove-draft', DRAFT, 0, 0, { R: 330, lv: 0.11 * S.heat, rate: 0.75 + 0.35 * S.heat }); } }
  if (q > 58) { const n = Math.round(6 * cl((q - 58) / 18)) / 6; inStove(m, F); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { if (r === 3 && (i < 1 || i > 4)) continue; m.push().move(-3.4 + i * 1.35, FB.Y + 0.05 + r * 1.3, FB.Z - 4.6 + 0.8 * roll(i, r)).rotY(Math.PI / 2 + (roll(i, r + 5) - 0.5) * 0.12).scale(0.36, 1.0, 1.0).stamp(part('ц' + ((i + r) % 3) + n, k => tally(k, (i + r) % 3, n, 1, n < 1 ? T(n) : BONE))).pop(); } m.pop(); }
  m.pop(); return m;
}

// ── дерево ── пол, обшивка, штабели. Швы пола: доски вдоль z; обшивка: два ряда филёнок под поручнем
const BOARD = 5.5, PW = 8.25, RAILS = [1.2, 10.6, 23.6];
// филёнки: [стена, от, до] — стена 0: задняя (x), 1 и −1: боковые (z)
export const PANELS = [...Array.from({ length: 8 }, (_, k) => [0, -HALL.W + k * PW, -HALL.W + (k + 1) * PW]), ...[-1, 1].flatMap(s => Array.from({ length: 5 }, (_, k) => [s, HALL.BACK + k * 8.4, HALL.BACK + (k + 1) * 8.4]))];
// точка обшивки: u — вдоль, y — вверх, e — от стены
const onWall = (w, u, y, e) => (w === 0 ? [u, y, HALL.BACK + e] : [w * (HALL.W - e), y, u]);
const wallQuad = (m, w, u0, u1, y0, y1, e, F, o) => { const P = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => { const p = onWall(w, u, y, e); return [p[0], p[1] + F, p[2]]; }); m.quad(...(w > 0 ? P : w < 0 ? [P[1], P[0], P[3], P[2]] : P), o); };
export function buildOak(m, g0) {
  const G = turned(g0), F = topOf(G), { W, BACK, FRONT, OAK } = HALL; m.push().rotY(HALL.TURN);
  { const id = m.id(), n = 2 * W / BOARD; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const z0 = j ? FRONT : mix(BACK, FRONT, 0.3 + 0.5 * roll(k, 3)), z1 = j ? mix(BACK, FRONT, 0.3 + 0.5 * roll(k, 3)) : BACK; m.quad([-W + k * BOARD, F, z0], [-W + (k + 1) * BOARD, F, z0], [-W + (k + 1) * BOARD, F, z1], [-W + k * BOARD, F, z1], T(0.62 + 0.24 * roll(k, j + 5), { id })); m.quad([-W + k * BOARD, F + 0.04, z1 + 0.14], [-W + (k + 1) * BOARD, F + 0.04, z1 + 0.14], [-W + (k + 1) * BOARD, F + 0.04, z1 - 0.14], [-W + k * BOARD, F + 0.04, z1 - 0.14], { ...NIGHT, id: 0 }); } for (let k = 1; k < n; k++) { const x = -W + k * BOARD; m.quad([x - 0.13, F + 0.04, FRONT], [x + 0.13, F + 0.04, FRONT], [x + 0.13, F + 0.04, BACK], [x - 0.13, F + 0.04, BACK], { ...NIGHT, id: 0 }); } }
  for (const [w, a, b] of PANELS) { const id = m.id(), z1 = w ? Math.min(b, FRONT - 0.2) : b; wallQuad(m, w, a, z1, 0, OAK, 1.2, F, T(0.36, { id }));
    for (const [y0, y1] of [[RAILS[0], RAILS[1]], [RAILS[1], RAILS[2]]]) { const p = [a + 1.1, z1 - 1.1, y0 + 1, y1 - 1]; wallQuad(m, w, p[0], p[1], p[2], p[3], 1.3, F, T(0.1, { id: 0 })); wallQuad(m, w, p[0] + 0.5, p[1] - 0.5, p[2] + 0.5, p[3] - 0.5, 1.45, F, T(0.5 + 0.1 * roll(a, y0), { id: m.id() })); wallQuad(m, w, p[0] + 1.5, p[1] - 1.5, p[2] + 1.6, p[3] - 1.6, 1.6, F, T(0.62 + 0.12 * roll(b, y1), { id: m.id() })); } }
  { const o = T(0.72, { id: m.id() }); m.box(-W, F + OAK, BACK, W, F + OAK + 1.3, BACK + 2.4, o); for (const s of [-1, 1]) m.box(s > 0 ? W - 2.4 : -W, F + OAK, BACK, s > 0 ? W : -W + 2.4, F + OAK + 1.3, FRONT - 0.2, o); }
  pile(m, 12.2, -9.4, F, 12, 9, 3); pile(m, -25.4, -9.4, F, 12, 6, 5); bundle(m, -19, F, -1.6, 0.12, 9); bundle(m, 14.5, F + 10.7, -17, 1.5, 21); bundle(m, 20.5, F + 10.7, -17.4, 1.62, 27);
  for (const [x, z, a, y] of [[-10.6, 3.6, 0.5, 0], [-9.2, 5.4, 0.42, 0], [-11.6, 6.4, 0.7, 0], [-10, 4.6, 0.95, 0.95]]) put(m, x, F + y, z, a, Math.round(x * 3 + 90), 2);                                                          // развязанная вязанка: её сейчас и кладут
  // у ступеней, снаружи, — корзина для дров. Пустая
  { const x = -31, z = FRONT + 17, y = G(x, z); m.push().move(x, y - 0.2, z).rotY(0.5).rotZ(0.05); const id = m.id(), R = 12, at = (k, v) => { const a = k / R * TAU, r = 3.3 + 1.5 * v; return [Math.sin(a) * r * 1.25, 5.4 * v, Math.cos(a) * r]; }; for (let j = 0; j < 4; j++) for (let k = 0; k < R; k++) { const v0 = j / 4, v1 = (j + 1) / 4, t = (j + k) % 2 ? 0.86 : 0.3; m.quad(at(k, v0), at(k + 1, v0), at(k + 1, v1), at(k, v1), T(t, { id })); m.quad(at(k + 1, v0), at(k, v0), at(k, v1), at(k + 1, v1), T(t * 0.4, { id: id + 1 })); } m.poly(Array.from({ length: R }, (_, k) => { const p = at(k, 0); return [p[0], 0.3, p[2]]; }), T(0.12)); m.tube(Array.from({ length: R + 1 }, (_, k) => at(k, 1)), 0.42, 5, { ...T(0.8), id: m.id() }); m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return [Math.cos(a) * 6, 5.4 + Math.sin(a) * 5.6, 0]; }), 0.4, 5, { ...T(0.8), id: m.id() }); m.pop(); }
  m.push().move(29.6, F, -10).rotZ(-0.09); m.tube([[0, 7, 0], [0, 32, 0]], 0.5, 6, { ...T(0.8), cap: true }); m.lathe([[3, 0.2], [2.3, 4], [1.2, 7.6], [0.7, 9]], 9, T(0.5)); m.lathe([[1.5, 7], [1.5, 7.7]], 9, { ...NIGHT, smooth: true }); m.pop();
  m.pop(); return m;
}

// ── живое ──
export const S = { heat: 0, last: -1e9 };
export const forget = () => Object.assign(S, { heat: 0, last: -1e9 });
const alight = () => burnsAt(burnNow());
const lungs = (i, tk) => 0.8 + 0.16 * Math.sin(tk * 0.023 * (0.7 + (i % 7) * 0.13) + i * 2) + 0.1 * Math.sin(tk * 0.071 + i * 3.1) + 0.07 * Math.sin(tk * 0.19 + i);
function tongue(m, x, y, z, w, h, ph, tk, N, J, ink) { let was = null; for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.04, w * (0.7 + 0.9 * u) * (1 - u) ** 0.7 * (1 + 0.16 * Math.sin(u * 8 - tk * 0.16 + ph))), dx = Math.sin(u * 4.6 - tk * 0.09 + ph) * w * 0.8 * u, dz = Math.cos(u * 3.9 - tk * 0.075 + ph * 1.7) * w * 0.6 * u, R = []; for (let k = 0; k < N; k++) { const a = k / N * TAU + ph; R.push([x + dx + Math.sin(a) * r, y + h * u, z + dz + Math.cos(a) * r]); } if (was) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], R[n], R[k], ink); } was = R; } }
// топка: жар стенкой, перед ним чёрным — бирки: две стоймя, две домиком
function fire(m, F, tk, k = 1) {
  const { W, Y, H, Z } = FB, z = Z - 8.4, ink = { ...FIRE, id: m.id() }, P = pointed(W - 0.05, Y, Y + Math.max(2.5, H * k)); inStove(m, F); m.poly(P.map(([x, y]) => [x, y, z]), ink); m.quad([-W, Y + 0.06, Z - 0.5], [W, Y + 0.06, Z - 0.5], [W, Y + 0.06, z], [-W, Y + 0.06, z], ink);
  const o = { ...NIGHT, id: m.id() }, bar = (x0, y0, x1, y1, w, zz, n) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, q = (s, e) => [x0 + ux * s - uy * e, Y + y0 + uy * s + ux * e, z + zz]; for (let k = 0; k < n; k++) { const a = L * k / n, b = L * (k + 0.58) / n, c = L * (k + 1) / n; m.quad(q(a, w), q(a, -w), q(b, -w), q(b, w), o); m.quad(q(b, w * 0.4), q(b, -w * 0.4), q(c, -w * 0.4), q(c, w * 0.4), o); } };
  bar(-2.5, 0, -2.45, 6.3, 0.52, 2.8, 8); bar(2.4, 0, 2.5, 5.9, 0.52, 2.6, 7); bar(-1.8, 0.4, 0.3, 4.7, 0.36, 2.3, 6); bar(1.9, 0.4, -0.25, 4.6, 0.36, 2.0, 6); bar(-4, 0.35, 4, 0.7, 0.42, 4, 8); bar(-3.8, 1.25, 3.7, 1.0, 0.36, 3.6, 8);
  [[-1.0, 4.4, 0.9, 3.8], [1.3, 4.8, 0.8, 4.4], [-3.2, 5, 0.7, 2.8], [3.2, 4.9, 0.7, 3.2]].forEach(([a, b, w, h], i) => tongue(m, a, Y + 0.2, z + b, w, h * k * lungs(i, tk), i * 1.7, tk, 4, 3, ink)); m.pop();
}
// жар за обшивкой: far — сколько ему идти до точки (по полу — от печи, по стене — от трубы), светится всё, что ближе R
const wayFloor = (x, z) => Math.hypot(x, (z - HALL.STOVE) * 0.9) - 6, wayWall = (w, u, y) => (w === 0 ? 14 + Math.hypot(u, (y - 21) * 0.8) : 46 + (u - HALL.BACK) + Math.abs(y - 15) * 0.5);
function seams(m, F, R, tk) {
  const id = m.id(), ink = { ...FIRE, id }, { W, BACK, FRONT } = HALL, wd = (far, k) => cl((R - far) / 15) * (0.17 + 0.23 * cl((R - far) / 60)) * (1 + 0.16 * Math.sin(tk * 0.05 + k * 1.7));
  // пол
  const N = 2 * W / BOARD, n = 9; for (let k = 1; k < N; k++) { const x = -W + k * BOARD; for (let i = 0; i < n; i++) { const a = mix(BACK + 1, FRONT, i / n), b = mix(BACK + 1, FRONT, (i + 1) / n), wa = wd(wayFloor(x, a), k + i), wb = wd(wayFloor(x, b), k + i + 1); if (wa <= 0 && wb <= 0) continue; m.quad([x - wb, F + 0.1, b], [x + wb, F + 0.1, b], [x + wa, F + 0.1, a], [x - wa, F + 0.1, a], ink); } }
  // обшивка: рамка каждой филёнки
  PANELS.forEach(([w, a, b0], q) => { const b = w ? Math.min(b0, FRONT - 0.2) : b0; for (const [y0, y1] of [[RAILS[0], RAILS[1]], [RAILS[1], RAILS[2]]]) { const u0 = a + 1.1, u1 = b - 1.1, v0 = y0 + 1, v1 = y1 - 1, e = 1.7, g = wd(wayWall(w, (u0 + u1) / 2, (v0 + v1) / 2), q) * 1.15; if (g <= 0) continue; const lo = 0.8 * g, up = 2.3 * g * (0.85 + 0.3 * roll(q, y0)), side = (a, b, c2, d) => { const P = [[a, v0], [b, v0], [d, v1], [c2, v1]].map(([u, y]) => { const p = onWall(w, u, y, e); return [p[0], p[1] + F, p[2]]; }); m.quad(...(w < 0 ? [P[1], P[0], P[3], P[2]] : P), ink); };
    wallQuad(m, w, u0, u1, v0, v0 + lo, e, F, ink); wallQuad(m, w, u0, u1, v1 - up, v1, e, F, ink); side(u0, u0 + lo, u0, u0 + 1.6 * g); side(u1 - lo, u1, u1 - 1.7 * g, u1); } });
}
function smoke(m, x, y, z, H, k, tk, wx, wind, lum = 0.5) {
  const id = m.id(), J = 13, at = u => { const h = u * H; return [x + wx * (5 + 60 * wind) * u ** 1.5 + (Math.sin(h * 0.075 - tk * 0.02 + x) * 3.6 + Math.sin(h * 0.031 - tk * 0.009 + 2) * 5) * u ** 0.9, y + h, z + (Math.sin(h * 0.06 - tk * 0.016 + 2) * 3 + Math.sin(h * 0.027 - tk * 0.007 + x) * 4) * u]; };
  const strip = (a, b, n, ends) => m.tube(Array.from({ length: n + 1 }, (_, i) => at(mix(a, b, i / n))), v => Math.max(0.05, k * (0.8 + 3.4 * mix(a, b, v)) * (0.8 + 0.28 * Math.sin(mix(a, b, v) * 23 - tk * 0.05)) * (ends ? 0.9 * Math.sin(Math.PI * v) ** 0.8 : Math.min(1, (1 - v) * 6))), 5, { tone: 0.5, code: C.GROUND, emis: lum * (1 - 0.64 * a), id });
  const top = 0.6 + 0.06 * Math.sin(tk * 0.011); strip(0, top, J, false); for (let u = top + 0.02, n = 0; u < 0.96; n++) { const l = 0.06 + 0.07 * roll(n, 2); strip(u, u + l, 4, true); u += l + 0.012 + 0.05 * roll(n, 3); }
}
// пламя над зубцами: [x, высота, z, ширина, рост] — в каждом просвете по три языка, на боковых стенах сходит вниз вместе со срезом; в окнах — по языку
const CREST = [...Array.from({ length: 5 }, (_, k) => -HALL.W + 5.5 + (k + 0.5) * (2 * HALL.W - 11) / 5).flatMap((x, k) => [[x, HALL.H, HALL.BACK - 3, 2.7, 19 + 6 * roll(k, 1)], [x - 3.4, HALL.H, HALL.BACK - 2, 2.1, 12 + 5 * roll(k, 2)], [x + 3.2, HALL.H, HALL.BACK - 3.6, 2.2, 13 + 6 * roll(k, 3)]]), ...[-1, 1].flatMap(s => [[s * (HALL.W + 2), HALL.H - 2, -18, 2.3, 15], [s * (HALL.W + 2), HALL.H - 9, -9, 2, 12], [s * (HALL.W + 2), HALL.LOW + 2, 1, 1.5, 7]]), ...WIN.map((q, i) => [q.x + (i ? 1.4 : -1.2), q.sill, HALL.BACK - 1.5, 2.8, 15])];
const SNAP = [0.16, b => b.grit(1, 5, 900, 4200, 2.2, 0.09).hit(0.4, [[310, 1, 0.012], [760, 0.6, 0.007]], 1)], DRAFT = [1.9, b => b.hiss(1, 55, 380, 1.85, 0, 0.42, 0.7, 12).hiss(0.3, 240, 1300, 1.8, 0, 0.45, 0.8, 34)], WARP = [0.24, b => b.hit(1, [[196, 1, 0.04], [395, 0.7, 0.026], [870, 0.5, 0.012], [1900, 0.3, 0.006]], 1.1).grit(0.3, 6, 900, 3200, 1.2, 0.08, 0.01)];
// всё, что горит в палате: h — насколько догрелось, d — далеко ли странник, stove — жива ли топка
function blaze(m, G, F, tk, h, d, { wx = 0.2, wind = 0.25, calm = false, stove = 1 } = {}) {
  const top = smooth((h - 0.72) / 0.28);
  if (d < 460) stove > 0 && fire(m, F, tk, stove); else if (stove > 0.3) { const { W, Y, H, Z } = FB; inStove(m, F); m.quad([-W, Y, Z - 1], [W, Y, Z - 1], [W, Y + H - 1, Z - 1], [-W, Y + H - 1, Z - 1], { ...FIRE, id: m.id() }); m.pop(); }
  if (h > 0.01 && d < 620) seams(m, F, h * 112, tk);
  if (top > 0.02) { const ink = { ...FIRE, id: m.id() }, N = d < 160 ? 4 : 3, J = d < 160 ? 5 : 4; CREST.forEach(([x, y, z, w, H], i) => tongue(m, x, F + y - 1 - 2 * (1 - top), z, w * (0.6 + 0.4 * top), H * top * lungs(i + 3, tk), i * 1.9, tk, N, J, ink));
    if (!calm) for (let k = 0; k < 10; k++) { const T0 = 95 + 60 * roll(k, 1), n = Math.floor(tk / T0 + roll(k, 2)), u = (tk / T0 + roll(k, 2)) % 1, q = CREST[(n + k) % CREST.length], sx = q[0] + wx * 60 * wind * u + 3 * Math.sin(u * 9 + k), sz = q[2] + 3 * Math.cos(u * 7 + k), sy = F + q[1] + 9 + 46 * u - 14 * u * u, e = 0.5 * (1 - u) * top; m.tri([sx - e, sy, sz], [sx + e, sy, sz], [sx, sy + e * 2.6, sz], ink); m.tri([sx + e, sy, sz], [sx - e, sy, sz], [sx, sy + e * 2.6, sz], ink); } }
  smoke(m, 6, F + HALL.H + 2 + 13 * top, HALL.BACK - 2.5, 100, 0.6 + 2.6 * h * h, tk, wx, wind, 0.5 - 0.2 * h); if (h > 0.45) smoke(m, -19, F + HALL.H + 4 + 10 * top, HALL.BACK - 2.5, 78, 3.4 * (h - 0.45), tk + 900, wx, wind, 0.28);
}
export function liveHall(m, tk, E, g0, mem) {
  const G = turned(g0), F = topOf(G), t = tk / 60, [ex, ez] = own(E.x, E.z), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; if (Math.abs(t - S.last) > 6) S.heat = alight() ? 1 : 0; S.last = t;
  // греется: стоит в палате лицом к печи или нет — всё равно. Ушёл — остывает, но не сразу
  const there = Math.abs(ex) < HALL.W && ez > HALL.BACK && ez < HALL.FRONT + 11, warm = there && (E.vel || 0) < 9 && (E.still || 0) > 1; S.heat = E.paper ? S.heat : alight() ? Math.min(1, S.heat + dt / 6) : warm ? Math.min(1, S.heat + dt / HALL.FEED) : there ? S.heat : Math.max(0, S.heat - dt / HALL.COOL);
  const h = S.heat, d = Math.hypot(ex, ez), [wx] = own(E.wx || 0.2, 0); m.push().rotY(HALL.TURN); blaze(m, G, F, tk, h, d, { wx, wind: E.wind || 0.2, calm: E.calm }); m.pop();
  // звук: у дверцы потрескивает; за стеной нарастает тяга, дуб трещит
  if (E.paper) return; const n = Math.floor(t * 11) % 991;
  if (d < 170 && !(t < mem.snap)) { mem.snap = t + 0.25 + 1.1 * roll(n, 2) ** 2; sound(E, 'stove-snap', SNAP, ...out(0, HALL.STOVE), { R: 170, lv: 0.045, rate: 0.7 + 0.6 * roll(n, 4) }); }
  if (h > 0.2 && !(t < mem.draft)) { mem.draft = t + 1.15; sound(E, 'stove-draft', DRAFT, ...out(0, HALL.BACK), { R: 330, lv: 0.11 * smooth((h - 0.15) / 0.85), rate: 0.75 + 0.35 * h + 0.06 * roll(n, 5) }); }
  if (h > 0.18 && !(t < mem.warp)) { const q = PANELS[n % PANELS.length], u = (q[1] + q[2]) / 2; if (mem.warp !== undefined && R0(q, h)) sound(E, 'stove-warp', WARP, ...out(...(q[0] ? [q[0] * HALL.W, u] : [u, HALL.BACK])), { R: 200, lv: 0.07, rate: 0.75 + 0.5 * roll(n, 6) }); mem.warp = t + 0.5 + 2.4 * roll(n, 7); }
}
const R0 = ([w, a, b], h) => wayWall(w, (a + b) / 2, 15) < h * 112;                          // дошёл ли жар до этой доски
// пол: доски, пока целы (своей строкой — сгорят вместе с ними), под ними плита и ступени
export const oakFloor = (X, Z, g0) => { const [x, z] = own(X, Z); return Math.abs(x) <= HALL.W && z >= HALL.BACK && z <= HALL.FRONT ? topOf(turned(g0)) : undefined; };
export const hallFloor = (X, Z, g0) => { const [x, z] = own(X, Z), G = turned(g0), { W, BACK, FRONT, WALL } = HALL; if (Math.abs(x) <= W && z >= BACK && z <= FRONT) return topOf(G) - 0.2; if (Math.abs(x) <= W + WALL && z > FRONT && z <= FRONT + (STEPS - 1) * SD) return Math.max(G(x, z), topOf(G) - (1 + Math.floor((z - FRONT) / SD)) * SH); return undefined; };

const at2 = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; }, line = (A, B, r) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.ceil(L / (r * 1.4))); return Array.from({ length: n + 1 }, (_, k) => at2(mix(A[0], B[0], k / n), mix(A[1], B[1], k / n), r)); };
const zw = HALL.BACK - HALL.WALL / 2, xw = HALL.W + HALL.WALL / 2, SHELL_FEET = [...line([-xw, zw], [xw, zw], 6.4), ...line([-xw, zw + 6], [-xw, HALL.FRONT - 2], 6), ...line([xw, zw + 6], [xw, HALL.FRONT - 2], 6), at2(-xw - 1, zw - 1, 11), at2(xw + 1, zw - 1, 11), at2(0, HALL.STOVE, 11.5), at2(-5, HALL.STOVE + 10, 5)];
const OAK_FEET = [...line([16, -17], [22, -17], 9.4), ...line([-21, -17], [-16, -17], 9.4), at2(-19, -1.6, 8), at2(29.6, -10, 4), at2(-31, HALL.FRONT + 17, 7)];
const L1 = out(0, HALL.STOVE + 11), L2 = out(0, HALL.BACK + 8);
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_tallies', HALL.AT, { stone: true }, buildShell, 1, [0, 0], SHELL_FEET, [-54, 54, -54, 54], { live: liveHall, lives: [], view: [120, 6], floor: hallFloor, step: 'stone', floorBox: [-56, 56, -56, 56],
    lamps: [{ x: L1[0], y: 12, z: L1[1], r: 78, k: 0.8, breath: 0.1, flicker: 0.16, ph: 0, dot: false }, { x: L2[0], y: 60, z: L2[1], r: 230, k: 0, breath: 0, flicker: 0.22, ph: 0.4, dot: false, at: () => ({ x: L2[0], y: 20 + 44 * S.heat, z: L2[1], k: 1.0 * smooth((S.heat - 0.2) / 0.8) }), stop: p => { clock = p * 43200; return p; } }] }],
  ['path_tallies_oak', HALL.AT, { of: 'path_tallies' }, buildOak, 1, [0, 0], OAK_FEET, null, { floor: oakFloor, step: 'wood', floorBox: [-56, 56, -56, 56] }],
  ['path_tallies_pail', HALL.AT, { stone: true, of: 'path_tallies' }, buildPail, 1, [0, 0], [at2(23.5, -4, 5)], null, { flow: leftOver, own: d => { far = d; const q = passed(); return q > 80 ? 1e9 : d < 420 ? 0 : 6; } }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
