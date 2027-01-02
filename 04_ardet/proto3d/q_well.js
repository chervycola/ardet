// КОЛОДЕЦ У ПЛОЩАДИ (src/content/looks.js:18, relooks.js:47; плоская игра — src/world/townWell.js)
//   Кольцо сложили всем миром, сверху — венец из колодца постарше: там тянули руками, и верёвки протёрли желобы (как на Делосе). Их четырнадцать, каждый мельче прежнего: «очередь общая» — вот она.
//   Ворот «сам поскрипывает на пол-оборота, когда проходишь мимо, — как собака, поднявшая голову»: защёлка храповика так и зовётся — собачка. Пол-оборота — пять зубьев, на каждом она кивает;
//   прошло семеро — ведро само. «Видно тридцать два звена», «каждое стёрто с одного бока» — так и висит.
//   F — крутить: идёт тяжело, а воды нет. Ведро висит набок; заглянул — там не дно, а такой же ствол, на том конце небо и поперёк него ворот. Днём в нём звезда («из колодца днём видны звёзды» — ошибка Аристотеля,
//   ровесница бочки Диогена), ночью — день. Отошёл — собачку откинуло, ведро уходит, внизу глухо, ворот сам докручивает пол-оборота.
//   Огонь: колодец стоит, к нему очередь — вёдра, каждое своё, все пустые, людей нет (Ювенал, XIV, 305: у богача на случай пожара вёдра, и следом — бочка, что не горит).
// Наше: порядок желобов; седьмой прохожий; колодец в ведре; очередь. Оси: x — восток, z — юг; углы — от юга к востоку. Чистый модуль (test/q_well.mjs).
import { C } from './mesh.js';
import { cl, mix, smooth, roll, sound, hit } from './roadkit.js';
import { creakOf } from './soundgrain.js';
import { mossPad } from './ruinkit.js';
import { burnNow, burnAt } from './burn.js';
import { AIR } from './skyair.js';
import { TOWN_INK } from './townink.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
const ring = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * TAU, k)), at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// RI — ствол; LOG — ворот; CZ — цепь сходит с него с севера: крутят «к себе», стоя с юга; PITCH, LINKS — шаг звена и сколько их на свету, DARK — где темнота; CHAIN, NAILS, LIP — капли и потёки (sky_town.js liveWell)
export const WELL = { POS: [11970, 11680], RI: 6.6, LOG: { Y: 27.2, R: 1.25 }, CZ: -1.55, PITCH: 0.79, LINKS: 32, DARK: 0.9, CHAIN: [1.6, 26], NAILS: [[-9, 29.35, 1.42], [-8.15, 28.85, 1.42], [8.2, 28.95, 1.42], [9.05, 28.45, 1.42]], LIP: 27.95 };
const X0 = WELL.LOG.Y, CTOP = WELL.LOG.Y - 1;

// ── ЖЕЛОБЫ ── [угол, глубина]: за восточной стойкой — самый старый, последний — у рукояти
export const GROOVES = (() => { const A = [1.98, 2.3, 2.66, 3.02, 3.36, 3.72, 4.1, 4.42, 5.06, 5.42, 5.84, 6.28, 6.72, 7.12]; return A.map((a, i) => [a, 1.5 * (1 - i / A.length) ** 1.25 + 0.06]); })();
const grooveAt = a => { let d = 0; for (const [b, q] of GROOVES) { const u = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / 0.085; d = Math.max(d, q * Math.exp(-u * u)); } return d; };
// венец: снаружи вверх и внутрь; третье и четвёртое — насколько его берёт желоб
const CROWN = [[9.75, 10.9, 0, 0], [10.15, 11.5, 0, 0], [10.15, 13.35, 0, 0.05], [9.7, 14, 0, 0.3], [7.75, 14.2, 0.1, 0.72], [6.95, 13.85, 0.55, 1], [6.6, 13.1, 0.75, 0.7], [6.6, 10.6, 0.22, 0]];
const crownAt = (a, j) => { const [r, y, kr, ky] = CROWN[j], d = grooveAt(a), w = 0.09 * Math.sin(3 * a + 1) + 0.05 * Math.sin(7 * a + j); return at(a, r + d * kr + w, y - d * ky + w * 0.7); };
const WETA = 0.84; // где ставили ведро
const wetK = a => { const d = Math.atan2(Math.sin(a - WETA), Math.cos(a - WETA)); return Math.exp(-((d / 0.24) ** 2)); };

// ── КОЛЬЦО ── три ряда дикого камня
const ROWS3 = [[-1.4, 3.5, 11, 0.1], [3.5, 7.3, 10, 0.37], [7.3, 11, 11, 0.02]];
function courses(m) {
  m.lathe([[9.3, -1.6], [9.3, 11]], 16, { ...T(0.1), smooth: true });
  for (const [y0, y1, n, ph] of ROWS3) { const cut = Array.from({ length: n + 1 }, (_, i) => ph + (i + 0.34 * (roll(i % n, y0 + 9) - 0.5)) / n * TAU);
    for (let i = 0; i < n; i++) { const a0 = cut[i] + 0.022, a1 = cut[i + 1] - 0.022, s = i + y0 * 7, b0 = y0 + 0.16 + 0.14 * roll(s, 2), b1 = y1 - 0.12 - 0.16 * roll(s, 3), R0 = 9.5, R1 = 9.95 + 0.22 * roll(s, 4), e = 0.05, h = 0.42, am = (a0 + a1) / 2, wet = wetK(am), o = { ...T(mix(0.44 + 0.24 * roll(s, 5), 0.3, cl(wet * 1.2))), id: m.id() };
      const P = (a, y, r) => at(a, r, y), F = [[a0 + e, b0 + h], [am, b0 + h * 0.8], [a1 - e, b0 + h], [a1 - e, b1 - h], [am, b1 - h * 0.7], [a0 + e, b1 - h]].map(([a, y], k) => P(a, y, R1 + (k % 3 === 1 ? 0.16 : 0))), E = [[a0, b0], [am, b0 - 0.05], [a1, b0], [a1, b1], [am, b1 + 0.05], [a0, b1]].map(([a, y]) => P(a, y, R0));
      m.quad(F[0], F[1], F[4], F[5], o); m.quad(F[1], F[2], F[3], F[4], o); for (let k = 0; k < 6; k++) { const q = (k + 1) % 6; m.quad(E[k], E[q], F[q], F[k], o); } } }
}
function crown(m) {
  const A = []; for (const [a] of GROOVES) for (const u of [-1.7, -0.8, 0, 0.8, 1.7]) A.push(((a + u * 0.085) % TAU + TAU) % TAU); for (let k = 0; k < 30; k++) { const a = k / 30 * TAU; if (A.every(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.07)) A.push(a); } A.sort((a, b) => a - b);
  const mid = k => (A[k] + (A[(k + 1) % A.length] + (k + 1 === A.length ? TAU : 0))) / 2;
  m.loft(CROWN.map((_, j) => A.map(a => crownAt(a, j))), { ...T(0.66), id: m.id(), inks: (k, j) => { const a = mid(k), d = grooveAt(a); return { tone: mix(d > 0.25 && j > 2 && j < 6 ? 0.98 : j > 3 ? 0.6 : 0.47, 0.34, cl(wetK(a) * 1.3 - 0.1)) }; } });
}
function throat(m) {
  const ids = [m.id(), m.id(), m.id(), m.id()], Y = [10.7, 8.4, 5.9, 3.3, WELL.DARK], tone = [0.34, 0.2, 0.1, 0.04], n = 12;
  for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const a0 = (k + (j % 2) / 2) / n * TAU, a1 = a0 + TAU / n, r = WELL.RI + 0.05 * (j % 2); const o = j < 3 ? { ...T(tone[j]), id: ids[(j % 2) * 2 + k % 2] } : { ...NIGHT, id: ids[0] }; m.quad(at(a1, r, Y[j + 1]), at(a0, r, Y[j + 1]), at(a0, r, Y[j]), at(a1, r, Y[j]), o); }
  m.poly(ring(18, a => at(a, WELL.RI, WELL.DARK)), { ...NIGHT, id: ids[0] });
}

// ── СТОЙКИ, КРОВЛЯ, ДОЩЕЧКА ──
// брус топором: [x, y, z, полширины, полтолщины] снизу вверх
const beam = (m, P, o) => m.loft(P.map(([x, y, z, w, d], j) => { const c = 0.3, L = [[-1, 1 - c], [-1 + c, 1], [1 - c, 1], [1, 1 - c], [1, -1 + c], [1 - c, -1], [-1 + c, -1], [-1, -1 + c]]; return L.map(([u, v], k) => [x + u * w * (1 + 0.07 * Math.sin(j * 2.7 + k)), y, z + v * d * (1 + 0.06 * Math.cos(j * 1.9 + k * 2))]); }), { hatch: 'along', crease: [0, 2, 4, 6], ...o, id: m.id() });
function posts(m) {
  const I = T(0.12, { skip: 'd' });
  // восточная треснула: к ней подставлен обломок на двух обручах. Перед — z = 0,82: по нему текут гвозди
  beam(m, [[-8.5, 10.8, -0.2, 1, 1.02], [-8.62, 18, -0.2, 0.96, 1.02], [-8.6, 27, -0.2, 0.94, 1.02], [-8.72, 35.3, -0.24, 0.9, 1]], T(0.34)); beam(m, [[8.5, 10.8, -0.2, 1, 1.02], [8.66, 17, -0.2, 0.92, 1.02], [8.6, 26, -0.2, 0.96, 1.02], [8.9, 34.9, -0.24, 0.9, 1]], T(0.3));
  m.box(9.35, 12.4, -0.8, 10.25, 21.6, 0.5, T(0.44)); for (const y of [13.6, 19.6]) m.box(7.5, y, -1.36, 10.36, y + 0.62, 0.95, I);
  // железная лапа в камне
  for (const s of [-1, 1]) { m.box(s * 8.55 - 1.15, 13.9, -1.3, s * 8.55 + 1.15, 14.5, 0.98, I); for (const z of [-2.2, 1.5]) m.box(s * 8.55 - 0.34, 13.9, z, s * 8.55 + 0.34, 14.28, z + 0.7, I); }
  m.tube([[8.5, X0 + 3.9, 0.7], [8.5, DOG[1], 2.3], [8, DOG[1], DOG[2]], [6.25, DOG[1], DOG[2]]], 0.24, 5, { ...T(0.14), cap: true });
}
// конёк провис между стойками; к востоку крыша осела. u — вдоль (−1…1), v — от конька к свесу
const ROOF = { X: 12.6, RIDGE: 40.4, EAVE: 34.6, Z: 8.3 };
export const roofAt = (u, v, s, d = 0) => { const sag = 1.5 * Math.cos(u * 1.35) - 0.35, lean = 0.55 * u, y = mix(ROOF.RIDGE - sag, ROOF.EAVE - 0.45 * sag + 0.2 * Math.sin(u * 5 + s), v) - lean; return [u * ROOF.X, y + d * 0.83, s * (v * ROOF.Z + d * 0.55)]; };
function roof(m) {
  const lath = T(0.16, { id: m.id() }), rafter = T(0.12, { id: m.id() });
  for (const s of [-1, 1]) for (const u of [-0.94, -0.48, 0, 0.5, 0.95]) m.tube([roofAt(u, 0, s, -0.5), roofAt(u, 1.02, s, -0.5)], 0.34, 4, rafter);
  for (const s of [-1, 1]) for (const v of [0.5, 0.96]) m.tube(Array.from({ length: 7 }, (_, k) => roofAt(-1 + k / 3, v, s, -0.22)), 0.24, 4, lath);
  for (const s of [-1, 1]) m.box(s * 8.66 - 0.55, 34.2, -7.4, s * 8.66 + 0.55, 35.2, 7.4, T(0.24)); m.box(-10.2, 34.9, -0.5, 10.2, 35.8, 0.5, T(0.2));
  { const o = { ...T(0.07), id: m.id() }; for (const s of [-1, 1]) for (let u = -1.02; u < 1; u += 0.34) m.poly([[u, 0], [u + 0.34, 0], [u + 0.34, 0.97], [u, 0.97]].map(([a, v]) => roofAt(a, v, s, -0.06)), o); }
  // щепа: ряды внахлёст, снизу вверх; иных дощечек нет
  const ids = Array.from({ length: 6 }, () => m.id()), N = 5; for (const s of [-1, 1]) for (let r = N - 1; r >= 0; r--) for (let u = -1.03 - 0.05 * roll(r, 11 + s), i = 0; u < 1; i++) { const k = r * 31 + i * 7 + (s > 0 ? 0 : 500), w = 0.115 + 0.075 * roll(k, 12), e = Math.min(1.05, u + w - 0.008), R = j => roll(k, j) - 0.5;
    if (r === 0 || R(13) > -0.445) { const v0 = r / N - 0.02 + (R(14) < -0.43 ? 0.1 : 0), v1 = v0 + 1 / N + 0.075 + 0.06 * R(15), d = 0.21 + 0.018 * (N - r) + 0.1 * roll(k, 16), t = 0.05 * R(17), P = [[u, v0, d], [u + t, v1, d + 0.09], [(u + e) / 2 + t, v1 + 0.035, d + 0.1], [e + t, v1, d + 0.09], [e, v0, d]].map(([a, b, c]) => roofAt(a, b, s, c)); m.poly(s > 0 ? P : P.reverse(), { ...T(0.5 + 0.34 * roll(k, 19)), id: ids[(i + r * 2) % 6] }); } u += w; }
  // охлупень: бревно по коньку
  m.sweep(Array.from({ length: 9 }, (_, k) => { const u = -1.06 + k * 0.265, p = roofAt(u, 0, 1, 0); return [p[0], p[1] + 0.42, 0]; }), (u, a) => [0.66 + 0.1 * Math.sin(u * 9), 0.56], 8, { ...T(0.4), cap: 'ab', hatch: 'along', id: m.id() });
}
// «Ворот накрыт дощечкой от дождя… гвозди проржавели насквозь»: правый край осел, конец раскололся
function board(m) {
  const y = x => 28.9 - x * 0.026, W = T(0.6, { id: m.id() }), edge = T(0.36, { id: m.id() }); m.push().rotZ(-0.026); m.box(-7.55, 29.4, -2.6, 7.55, 29.95, 0.8, T(0.38)); m.pop();
  for (const L of [[[-10.9, 0.98], [-10.5, -0.72], [-3, -0.78], [9.2, -0.68], [9.2, 1], [-5, 1.1]], [[9.2, -0.68], [10.6, -0.66], [10.9, -0.3], [9.2, 0]], [[9.2, 0], [11, 0.16], [10.6, 1.08], [9.2, 1]]]) { const P = z => L.map(([x, v]) => [x, y(x) + v, z]), A = P(1.4), B = P(0.82); m.poly(A, W); m.poly(B.slice().reverse(), { ...W, tone: 0.3 }); A.forEach((p, k) => { const q = (k + 1) % A.length; m.quad(B[k], B[q], A[q], p, edge); }); }
  const n = m.id(); WELL.NAILS.forEach(([x, v, z], i) => { m.poly(ring(7, a => [x + Math.cos(a) * 0.25, v + Math.sin(a) * 0.25, z + 0.03]), { ...NIGHT, id: n }); m.quad([x - 0.1, WELL.LIP, z + 0.01], [x + 0.1, WELL.LIP, z + 0.01], [x + 0.13, v, z + 0.01], [x - 0.13, v, z + 0.01], { ...NIGHT, id: n }); const L = 1.6 + (i % 3) * 0.8; m.quad([x - 0.05, WELL.LIP - L, 0.85], [x + 0.05, WELL.LIP - L, 0.85], [x + 0.13, WELL.LIP, 0.85], [x - 0.13, WELL.LIP, 0.85], T(0.1, { id: n })); });
}

// ── ФОРМА ──
export function buildWell(m, g = () => 0) {
  courses(m); crown(m); throat(m); posts(m); roof(m); board(m); TOWN_INK.town_well(m, { g });
  // сток от мокрого места: к земле, там мох
  { const a = WETA, x = Math.sin(a) * 11.6, z = Math.cos(a) * 11.6, n = 18, gt = g.tone ?? 0.42, R = [0, 0.55, 1].map((v, j) => ring(n, (b, i) => { const r = v * (2.5 + 0.5 * Math.sin(b * 2 + 1) + 0.9 * (roll(i, 21) - 0.5) * v), X = x + Math.sin(b) * r * 1.5, Z = z + Math.cos(b) * r * 0.9; return [X, g(X, Z) + 0.12 - 0.02 * j, Z]; })); for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) m.quad(R[j][k], R[j + 1][k], R[j + 1][(k + 1) % n], R[j][(k + 1) % n], { tone: gt * (j ? 0.72 : 0.42), code: C.GROUND, emis: 0.003, id: 0 });
    mossPad(m, Math.sin(a - 0.16) * 10.6, Math.cos(a - 0.16) * 10.6, 1.7, { g, h: 0.9, seed: 71, tufts: 7 }); mossPad(m, Math.sin(a + 0.2) * 10.5, Math.cos(a + 0.2) * 10.5, 1.2, { g, h: 0.7, seed: 72, tufts: 5 }); }
  // плита у рукояти: стоптана
  { const cx = 14.6, cz = 3.6, y = g(cx, cz), n = 14, o = { ...T(0.6), id: m.id() }, e = { ...T(0.4), id: m.id() }, R = [[1, -0.8], [1, 0.62], [0.5, 0.3], [0.02, 0.2]].map(([k, h]) => ring(n, (a, i) => { const r = k * (0.9 + 0.16 * roll(i, 23)); return [cx + Math.sin(a) * 4.4 * r, y + h, cz + Math.cos(a) * 3.1 * r]; })); for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) m.quad(R[j][k], R[j][(k + 1) % n], R[j + 1][(k + 1) % n], R[j + 1][k], j ? o : e); }
  return m;
}

// ── ВОРОТ ── храповик на десять зубьев; пол-оборота — пять щелчков. Семь полуоборотов — и ведро у края
const DOG = [6.72, X0 + 4.2, 3.2];
export const TURN = { TEETH: 10, HALF: 1.7, UP: 8.2, DROP: 1.9, HUSH: 0.55, WAIT: 1.5, KEEP: 5, QUIET: 9, NEAR: 46, LEFT: 66, FULL: Math.PI * 7 };
const DRUM = WELL.LOG.R + 0.3, LONG = CTOP - 16 + DRUM * TURN.FULL;
export const hookY = ang => CTOP - LONG + DRUM * ang; // где крюк: от дна до края
// память ворота — одна на заход
export const fresh = () => ({ ang: 0, st: 'rest', u: 0, from: 0, quiet: 0, was: false, left: 0, free: 0 }), WINCH = fresh();
// шаг: d — до странника, moving — идёт ли, press — нажал, red — красный полдень (не держит ведра — поднимет голову: солнце на юге). Отдаёт, что слышно
const tooth = ang => Math.floor(ang / TAU * TURN.TEETH + 1e-6);
export function winch(q, dt, { d = 1e9, moving = false, press = false, red = false } = {}) {
  const say = [], n0 = tooth(q.ang), near = d < TURN.NEAR; q.quiet = Math.max(0, q.quiet - dt); const go = st => { q.st = st; q.u = 0; q.from = q.ang; }, half = () => { go('half'); q.quiet = TURN.QUIET; say.push('creak'); };
  if (q.st === 'rest') { if (press) { go('wind'); say.push('creak'); } else if (q.ang > TURN.FULL - 1e-3) { go('top'); q.left = 0; } else if (near && !q.was && moving && q.quiet <= 0) half(); }
  else if (q.st === 'half') { q.u = Math.min(1, q.u + dt / TURN.HALF); const k = q.u * 5, i = Math.min(4, Math.floor(k)); q.ang = Math.min(TURN.FULL, q.from + Math.PI * (i + smooth((k - i) * 1.25)) / 5); if (q.u >= 1) { q.ang = Math.min(TURN.FULL, q.from + Math.PI); q.st = 'rest'; } if (press) { q.st = 'wind'; } }
  else if (q.st === 'wind') { const h0 = Math.floor(q.ang / Math.PI); q.ang = Math.min(TURN.FULL, q.ang + dt * TURN.FULL / TURN.UP * (1 - 0.42 * Math.sin(q.ang + 0.4))); if (Math.floor(q.ang / Math.PI) !== h0) say.push('creak'); if (q.ang >= TURN.FULL) { go('top'); q.left = 0; } }
  else if (q.st === 'top') { q.u += dt; q.left = d > TURN.LEFT ? q.left + dt : 0; if ((press && q.u > 0.5) || q.left > TURN.KEEP) { go('drop'); say.push('rattle'); } }
  else if (q.st === 'drop') { q.u = Math.min(1, q.u + dt / TURN.DROP); q.ang = q.from * (1 - q.u * q.u); if (q.u >= 1) { go('hush'); q.ang = 0; } }
  else if (q.st === 'hush') { const was = q.u; q.u += dt; if (was < TURN.HUSH && q.u >= TURN.HUSH) say.push('thud'); if (q.u > TURN.HUSH + TURN.WAIT) half(); }
  q.was = near; q.free = cl(q.free + dt * (q.st === 'drop' || (q.st === 'hush' && q.u < TURN.HUSH) ? 9 : red && q.st === 'rest' && !q.ang ? 0.5 : -6)); if (q.st !== 'drop' && tooth(q.ang) !== n0) say.push('tooth'); return say;
}
// звенья на свету: [высота середины, которое]
export function links(ang) { const up = DRUM * ang, n = Math.round(LONG / WELL.PITCH), L = []; for (let j = Math.max(0, Math.ceil(up / WELL.PITCH - 0.5)); j < n; j++) { const y = CTOP - (j + 0.5) * WELL.PITCH + up; if (y < WELL.DARK + 0.05) break; L.push([y, j]); } return L; }

function drawWinch(m, q, far, night) {
  const { R } = WELL.LOG, a = q.ang, n = far ? 6 : 10, wood = T(0.42, { id: m.id() }), iron = T(0.16, { id: m.id() });
  m.push().move(0, X0, 0).rotZ(-Math.PI / 2); m.lathe([[R * 0.97, -7.5], [R * 0.97, 6.1]], n, { ...wood, ph: a }); if (far) { m.pop(); crank(m, a, true, iron); return; }
  m.lathe([[R * 1.05, 5.1], [R * 1.05, 5.7]], n, { ...iron, ph: a }); m.lathe([[R * 1.05, -6.9], [R * 1.05, -6.3]], n, { ...iron, ph: a }); m.tube([[0, 6, 0], [0, 11, 0]], 0.42, 5, iron);
  // трещины: по ним видно, что повернулось
  { const o = { ...NIGHT, id: m.id() }, P = (b, y, e) => at(a + b + e, R * 1.005, y); for (const [b, y0, y1, w] of [[0.3, -4.8, 4.6, 0.04], [2.5, -6, -0.5, 0.03], [4.2, 0.9, 5, 0.035]]) m.quad(P(b, y0, 0), P(b + 0.05, (y0 + y1) / 2, w), P(b, y1, 0), P(b + 0.05, (y0 + y1) / 2, -w), o); }
  // витки: чем выше ведро, тем их больше
  { const k = Math.ceil(1.5 + a / TAU), ids = [m.id(), m.id()], P = []; for (let i = 0; i <= 2 * k; i++) P.push([R + (i % 2 ? 0.38 : 0.06), (i - k) * 0.32]); m.lathe(P, 6, { ph: a, inks: (i, j) => ({ ...T((i + (j >> 1)) % 2 ? 0.84 : 0.24), id: ids[(j >> 1) % 2] }) }); }
  // храповик: крутая сторона зуба смотрит вверх — в неё и упирается собачка; по пологой проходит
  { const N = TURN.TEETH, [ri, ro, y0, y1] = [1.75, 2.5, 6.5, 6.95], o = { ...iron, id: m.id() }; for (let k = 0; k < N; k++) { const b = a + k / N * TAU, c = b + TAU / N * 0.96, F = y => [at(b, 0, y), at(b, ro, y), at(c, ri, y), at(b, ri, y)], U = F(y1), L = F(y0); m.tri(U[0], U[1], U[2], o); m.quad(L[1], L[2], U[2], U[1], { ...iron, tone: 0.5 }); m.quad(L[3], L[1], U[1], U[3], { ...iron, tone: 0.7 }); } }
  m.pop(); crank(m, a, false, iron); dog(m, q);
}
// рукоять: внизу — голова опущена
function crank(m, a, far, iron) {
  const s = Math.sin(a), c = Math.cos(a), P = (x, r) => [x, X0 - c * r, -s * r]; m.tube([P(10.9, -0.5), P(10.9, 4.4)], 0.44, far ? 3 : 4, { ...iron, cap: true }); m.tube([P(10.7, 4.2), P(14.5, 4.2)], far ? 0.5 : 0.24, far ? 3 : 4, iron); if (far) return;
  m.push().move(...P(12.9, 4.2)).rotZ(-Math.PI / 2).lathe([[0.42, -1.45], [0.58, -0.9], [0.48, 0], [0.56, 0.95], [0.4, 1.45]], 6, { ...T(0.96), smooth: true, id: m.id() }).pop();
}
// собачка — так зовут защёлку храповика: железный палец на оси, носом на зубьях: зуб поднимает его и роняет. Отпускают ворот — палец отходит вверх
export const dogUp = q => { const f = q.ang / TAU * TURN.TEETH, k = f - Math.floor(f + 1e-6); return mix(0.2 * k, 1.6, smooth(q.free)); };
function dog(m, q) {
  const o = { ...T(0.78), id: m.id() }; m.push().move(...DOG).rotX(0.3 - dogUp(q)); m.push().rotZ(Math.PI / 2).lathe([[0.5, -0.5], [0.66, -0.34], [0.66, 0.34], [0.5, 0.5]], 9, { ...T(0.5), cap: 'ud', id: m.id() }).pop();
  m.sweep([[0, 0.2, 0], [0, -1.3, 0.42], [0, -2.8, 0.3], [0, -4.1, -0.22]], u => [0.34 - 0.08 * u, 0.5 - 0.26 * u], 5, { ...o, cap: 'ab' }); m.sweep([[0, 0.1, 0], [0, 1, 0.7], [0, 1.2, 1.7]], u => [0.3, 0.34 + 0.16 * u], 5, { ...o, tone: 0.6, cap: 'b' }); m.pop();      // нос и противовес
}
// цепь: звенья крест-накрест, с одного бока стёрты. Мокрая всегда: блик ползёт вниз
const LINK = [[-0.31, 0.25, 0.31, 0.25, 0.14, 0.48, -0.14, 0.48], [-0.31, -0.25, -0.14, -0.48, 0.14, -0.48, 0.31, -0.25], [0.31, 0.25, 0.22, 0.25, 0.22, -0.25, 0.31, -0.25], [-0.31, 0.25, -0.31, -0.25, -0.14, -0.25, -0.14, 0.25]];
function drawChain(m, q, far, t, tight, sway) {
  const h = hookY(q.ang), z0 = WELL.CZ, c = Math.SQRT1_2, ids = [m.id(), m.id()], tone = y => mix(0.05, 0.74, cl((y - WELL.DARK) / 7)); if (far) { m.tube([[0, Math.max(h, WELL.DARK), z0], [0, CTOP, z0]], 0.24, 3, T(0.6)); return; }
  const shake = y => (tight ? 0.05 * Math.sin(t * 31) * Math.sin(Math.PI * cl((y - h) / (CTOP - h))) : 0.02 * sway * (CTOP - y) * Math.sin(t * 1.2));
  for (const [y, j] of links(q.ang)) { const s = j % 2 ? 1 : -1, o = { ...T(tone(y)), id: ids[j % 2] }, x = shake(y), P = (u, v) => [x + u * c, y + v, z0 + s * u * c]; for (const L of LINK) m.quad(P(L[0], L[1]), P(L[2], L[3]), P(L[4], L[5]), P(L[6], L[7]), o);
    const k = (j * 0.37 + t * 0.11) % 1 / 0.34, G = (u, v) => [x + u * c, y + mix(0.34, -0.3, k) + v, z0 + s * u * c + 0.1]; if (k < 1 && y > WELL.DARK + 1.2) m.quad(G(0.26, -0.17), G(0.36, -0.17), G(0.36, 0.17), G(0.26, 0.17), { ...BONE, id: 221 }); }
}

// ── ВЕДРО ── на кромке груз: пустое висит набок и медленно ходит на цепи — дно покажется всем, кто у рукояти. Оси: y — из ведра наружу, ноль — на дне
export const PAIL = { RT: 3.1, RB: 2.55, H: 3.9, BAIL: 3.4, TILT: 1.06, AZ: 1 };
export const poseOf = (q, t) => { const u = q.st === 'top' ? q.u : 0, k = 0.12 * Math.exp(-0.8 * u) * Math.sin(u * 3.1); return { tilt: PAIL.TILT + k + (q.st === 'wind' ? 0.03 : 0.012) * Math.sin(t * 3.1), az: PAIL.AZ + k + 0.5 * Math.sin(t * 0.5) }; };
const rimAt = q => [0, hookY(q.ang) - PAIL.BAIL, WELL.CZ];
export function eyeIn(e, q, pose) { const o = rimAt(q), [x, y, z] = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], c = Math.cos(pose.az), s = Math.sin(pose.az), X = x * c - z * s, Z = x * s + z * c, ct = Math.cos(pose.tilt), st = Math.sin(pose.tilt); return [X, y * ct + Z * st + PAIL.H, -y * st + Z * ct]; }
function drawPail(m, q, E, t, night, inside) {
  const pose = poseOf(q, t), { RT, RB, H } = PAIL, n = 10, o = rimAt(q), e = eyeIn([E.x, E.y, E.z], q, pose), iron = { ...T(0.16), id: m.id() }, ids = [m.id(), m.id()], W = 0.3; m.push().move(...o).rotY(pose.az).rotX(pose.tilt).move(0, -H, 0);
  for (let k = 0; k < n; k++) { const a = k / n * TAU, b = a + TAU / n, h = H + 0.14 * (roll(k, 51) - 0.5), P = [at(a, RB + W, -0.3), at(b, RB + W, -0.3), at(b, RT + W, h), at(a, RT + W, h)], I = [at(a, RB, 0), at(b, RB, 0), at(b, RT, h), at(a, RT, h)], s = (tone, L) => m.poly(L, { ...T(tone), id: ids[k % 2] }); s(0.9, [P[3], P[2], I[2], I[3]]);
    if (e[0] * Math.sin(a + 0.31) + e[2] * Math.cos(a + 0.31) < RB + W + e[1] * 0.12) s(k % 2 ? 0.24 : 0.3, I.reverse()); else { s(k % 2 ? 0.5 : 0.62, P); for (const y of [0.7, 3.1]) { const r = mix(RB, RT, y / H) + 0.41; m.poly([at(a, r, y - 0.28), at(b, r, y - 0.28), at(b, r, y + 0.28), at(a, r, y + 0.28)], iron); } } }
  m.box(-0.75, H - 0.9, RT + 0.3, 0.75, H + 0.2, RT + 0.85, T(0.5));
  if (inside) shaft(m, e, RB, night, t); else m.poly(ring(n, a => at(a, RB, 0.02)), { ...NIGHT, id: m.id() }); m.pop();
  // дужка — по отвесу
  { const c = Math.cos(pose.az), s = Math.sin(pose.az), [ox, oy, oz] = o, P = Array.from({ length: 6 }, (_, k) => { const u = k / 5 * Math.PI, w = -Math.cos(u) * (RT + 0.25), h = Math.sin(u) ** 0.8 * PAIL.BAIL; return [ox + w * c, oy + h - 0.2, oz - w * s]; }); m.tube(P, 0.17, 3, iron); m.push().move(ox, oy + PAIL.BAIL - 0.1, oz).lathe([[0.1, -0.3], [0.34, 0], [0.16, 0.5]], 4, iron).pop(); }
}
// ── В ВЕДРЕ КОЛОДЕЦ ── дно — окно: на него ложится то, что увидел бы глаз, уходи ствол дальше. e — глаз над дном, r — радиус
export const SHAFT = { AT: [0, 3, 6, 9.5, 14, 20], END: 30 };
export const seen = (e, x, d, z) => { const t = e[1] / (e[1] + d); return [e[0] + (x - e[0]) * t, e[2] + (z - e[2]) * t]; };
function clipTo(P, r, n = 16) { let L = P; for (let i = 0; i < n && L.length; i++) { const a = (i + 0.5) / n * TAU, nx = Math.sin(a), nz = Math.cos(a), w = r * Math.cos(Math.PI / n), out = []; for (let k = 0; k < L.length; k++) { const p = L[k], q = L[(k + 1) % L.length], u = p[0] * nx + p[1] * nz - w, v = q[0] * nx + q[1] * nz - w; if (u <= 0) out.push(p); if ((u < 0) !== (v < 0) && u !== v) { const s = u / (u - v); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); } } L = out; } return L; }
export function shaft(m, e, r, night, t) {
  const ids = [m.id(), m.id(), m.id(), m.id()], put = (P, h, o) => { const L = clipTo(P, r); if (L.length > 2) m.poly(L.map(([x, z]) => [x, h, z]).reverse(), o); }; if (e[1] < 0.6) return;
  const { AT, END } = SHAFT, N = AT.length - 1, n = 8, ringAt = (d, k, ph) => { const a = (k + ph) / n * TAU; return seen(e, Math.sin(a) * r, d, Math.cos(a) * r); }, round = (d, w, c = 14) => Array.from({ length: c }, (_, k) => { const a = k / c * TAU; return seen(e, Math.sin(a) * r * w, d, Math.cos(a) * r * w); });
  for (let j = 0; j < N; j++) { const d0 = AT[j], d1 = AT[j + 1], ph = (j % 2) / 2, tone = [0.44, 0.34, 0.2, 0.12][j] ?? 0; for (let k = 0; k < n; k++) put([ringAt(d0, k, ph), ringAt(d0, k + 1, ph), ringAt(d1, k + 1, ph), ringAt(d1, k, ph)], 0.03, { ...(tone ? T(tone * (0.8 + 0.4 * roll(k, j))) : NIGHT), id: ids[(j % 2) * 2 + k % 2] }); }
  put(round(AT[N], 1), 0.04, { ...NIGHT, id: ids[1] });
  // дальний конец: ночью там день, днём — ночь и звезда
  const far = m.id(); put(round(END, 1), 0.06, night ? { ...BONE, id: far } : { ...NIGHT, id: far });
  if (night) { const b = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => seen(e, x * r, END, z * r)); put(b(-1.4, -0.16, 1.4, 0.16), 0.08, { ...NIGHT, id: far }); put(b(-0.06, 0, 0.06, 1.4), 0.08, { ...NIGHT, id: far }); }
  else { const c = seen(e, 0.1 * r, END, -0.1 * r), w = 0.105 * (1 + 0.16 * Math.sin(t * 1.3)); put([[c[0] - w, c[1]], [c[0], c[1] - w], [c[0] + w, c[1]], [c[0], c[1] + w]], 0.09, { ...BONE, id: far }); }
}

// ── ЖИВОЕ ──
export const DULL = [0.7, b => b.hit(1, [[58, 1, 0.07], [97, 0.6, 0.05], [164, 0.3, 0.03]], 12).hiss(0.14, 120, 700, 0.3, 0.02, 0.1, 2)], CHAINS = [2, b => { for (let i = 0; i < 46; i++) { const u = (i / 46) ** 0.62; b.hit(0.25 + 0.75 * u, [[1240, 0.5, 0.02], [2210, 0.7, 0.018], [3460, 0.5, 0.013]], 0.5, 1.84 * u); } b.hiss(0.1, 900, 4200, 1.85, 0, 0.7, 0.8); }];
export const pressed = (E, mem) => { const age = E.deed ?? Infinity, hit = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4; mem.age = age; return hit; };
export function liveWell(m, tk, E, g, mem) {
  const d = Math.hypot(E.x, E.z); if (d > 900) return; const t = tk / 60, q = mem.q ||= WINCH, dt = mem.t === undefined || E.paper || E.seam ? 0 : cl(t - mem.t, 0, 0.1); mem.t = t;
  const say = winch(q, dt, { d, moving: (E.vel || 0) > 6, press: pressed(E, mem), red: AIR.noon > 0.6 }); if (!E.seam && d < 260) for (const w of say) { const n = mem.n = (mem.n || 0) + 1;
    if (w === 'tooth') hit(E, 'iron', 6.7, 1, { R: 150, lv: 0.04, rate: 1.5 + 0.2 * roll(n, 1) }); else if (w === 'creak') sound(E, 'wl-creak' + n % 3, creakOf(n % 2 ? 'hinge' : 'beam', [8 + n % 3, 17, 7], 1.15), 0, 0, { R: 190, lv: 0.06, rate: 0.8 + 0.12 * roll(n, 2) });
    else if (w === 'rattle') sound(E, 'wl-chain', CHAINS, 0, 0, { R: 260, lv: 0.08 }); else if (w === 'thud') sound(E, 'wl-dull', DULL, 0, 0, { R: 260, lv: 0.1 }); }
  const far = d > 200, tight = q.st === 'wind' && !E.calm ? 1 : 0; const night = !!(E.sky && E.sky.night); drawWinch(m, q, far, night); drawChain(m, q, far, t, tight, E.calm || hookY(q.ang) > 0 ? 0 : Math.min(1, (E.wind || 0) * 1.5)); if (far || hookY(q.ang) < 0) return;
  drawPail(m, q, E, E.calm ? 0 : t, night, d < 44);
}

// ── ВБЛИЗИ ──
export function closeWell(m, g = () => 0) {
  // нити в желобах; в мелком — только у кромки
  { const o = { ...T(0.24), id: m.id() }, up = { 3: [0, 0.05], 4: [0, 0.05], 5: [-0.04, 0.03], 6: [-0.05, 0] }, P = (a, j) => { const [x, y, z] = crownAt(a, j), k = 1 + up[j][0] / 7; return [x * k, y + up[j][1], z * k]; }; for (const [a, d] of GROOVES) if (d > 0.3) for (const u of d > 0.7 ? [-0.045, 0.004, 0.047] : [0.01]) for (let j = d > 0.55 ? 3 : 4; j < 6; j++) m.quad(P(a + u - 0.006, j), P(a + u + 0.006, j), P(a + u + 0.006, j + 1), P(a + u - 0.006, j + 1), o); }
  // зубило
  { const o = { ...T(0.1), id: m.id() }, r = 10.34; for (let i = 0; i < 76; i++) { const a = roll(i, 31) * TAU, y = 0.4 + 9.9 * roll(i, 32), l = 0.35 + 0.5 * roll(i, 33), b = a + 0.05 * l, h = y + l * 0.7; m.quad(at(a, r, y), at(a + 0.008, r, y - 0.045), at(b + 0.01, r, h), at(b, r, h + 0.045), o); } }
  // венец: тесали по кругу; оспины; с юга — волосная трещина
  { const o = { ...T(0.14), id: m.id() }, P = (a, v) => { const j = 2 + Math.floor(v), A = crownAt(a, j), B = crownAt(a, j + 1); return A.map((q, i) => mix(q, B[i], v % 1) * 1.003); }, line = (L, w) => { for (let i = 1; i < L.length; i++) { const [a, v] = L[i - 1], [b, u] = L[i]; m.quad(P(a - w, v), P(a + w, v + 0.03), P(b + w, u + 0.03), P(b - w, u), o); } };
    for (let i = 0; i < 90; i++) { const a = roll(i, 61) * TAU, v = 0.06 + 1.8 * roll(i, 62), l = i % 3 ? 0.03 + 0.1 * roll(i, 63) : 0.007; if (grooveAt(a) < 0.15 && grooveAt(a + l) < 0.15) line([[a, v], [a + l / 2, v + 0.02], [a + l, v]], 0.003); } line([[0.3, 0.02], [0.345, 0.5], [0.31, 1], [0.37, 1.35], [0.33, 1.95]], 0.005); }
  // мох в швах — с севера, куда солнце не заходит
  { const o = { tone: 0.2, code: C.GROUND, emis: 0.003, id: 0 }; for (let i = 0; i < 64; i++) { const a = Math.PI + 2.1 * (roll(i, 41) - 0.5), y = [3.5, 7.3, 10.95, 0.5][i % 4], s = 0.26 + 0.5 * roll(i, 43), r = 9.9 + 0.3 * roll(i, 44), w = s * 1.3 / r; m.quad(at(a - w, r, y), at(a + w * 0.2, r + 0.1, y - s * 0.55), at(a + w, r, y + 0.05), at(a + w * 0.3, r + 0.16, y + s * 0.5), o); m.tri(at(a - w * 0.4, r + 0.2, y), at(a + w * 0.4, r + 0.2, y), at(a + w * 0.1, r + 0.42, y + s), { ...o, tone: 0.34 }); } }
  // мокрое: блики, капли на свесе
  { const o = { ...BONE, id: m.id() }; for (let i = 0; i < 17; i++) { const a = WETA + 0.44 * (roll(i, 51) - 0.5), y = 1.5 + 11.4 * roll(i, 52), r = y > 11.4 ? 10.3 : 10.42, h = 0.24 + 0.5 * roll(i, 53), w = 0.05 / r; m.quad(at(a - w, r, y), at(a + w, r, y), at(a + w * 0.4, r, y + h), at(a - w * 0.4, r, y + h), o); } for (const u of [-0.16, 0.02, 0.13]) m.push().move(...at(WETA + u, 9.95, 10.72)).lathe([[0, -0.42], [0.16, -0.24], [0.1, 0], [0, 0.14]], 6, { ...o, smooth: true }).pop(); }
  // дерево: волокно доски, трещины стоек
  { const y = x => 28.9 - x * 0.026, o = { ...T(0.2), id: m.id() }, hole = { ...NIGHT, id: o.id }; for (const [x0, x1, v] of [[-10.1, -1, 0.52], [-6, 7.4, 0.2], [-10.3, -2.2, -0.16], [0.4, 9.6, -0.36], [5.2, 10.5, 0.66]]) for (let k = 0; k < 4; k++) { const p = (i, e) => { const x = mix(x0, x1, i / 4); return [x, y(x) + v + 0.05 * Math.sin(x * 1.3) + e, 1.42]; }; m.quad(p(k, -0.045), p(k + 1, -0.045), p(k + 1, 0.045), p(k, 0.045), o); }
    for (const [x, y0, l, w] of [[-8.7, 20, 5.6, 0.07], [-8.2, 13, 4.2, 0.05], [8.9, 23, 4, 0.06]]) m.quad([x, y0, 0.84], [x + w, y0 + l * 0.4, 0.84], [x, y0 + l, 0.84], [x - w, y0 + l * 0.55, 0.84], hole); }
}

// ── ОЧЕРЕДЬ ── городок сгорел: вдоль тропы к колодцу — вёдра
export const QUEUE = [[-13.6, -8.2, 'pail'], [-20.8, -12.4, 'zinc'], [-27, -18.6, 'pot'], [-33.6, -23.4, 'can'], [-39.2, -29.8, 'toy'], [-46, -34.4, 'basin'], [-52.2, -40.8, 'helmet'], [-59.4, -45.2, 'vase'], [-65.4, -52, 'pail']];
export const burntWell = () => burnNow() > burnAt(...WELL.POS);
// очерк снаружи; где дно; тон; дужка [радиус, высота, наклон]; граней
const CANS = { pail: [[[1.9, 0], [2.45, 4.6]], 0.3, 0.5, [2.45, 2.6, 1.5], 9], zinc: [[[1.8, 0], [1.95, 0.5], [2.6, 4.4], [2.74, 4.5]], 0.5, 0.78, [2.6, 2.4, 1.35], 12], pot: [[[1.1, 0], [2.3, 0.9], [2.5, 2.2], [1.9, 3.2], [2.2, 3.6]], 0.4, 0.14, null, 12], can: [[[1.7, 0], [1.9, 4.2]], 0.3, 0.6, [1.9, 2.4, 0.3], 11],
  toy: [[[0.8, 0], [1.1, 1.9]], 0.15, 0.94, [1.1, 1.1, 1.2], 9], basin: [[[2.3, 0], [3.3, 1.5], [3.6, 1.6]], 0.2, 0.84, null, 14], helmet: [[[0.5, 0], [1.5, 0.55], [1.95, 1.6], [2.3, 1.9]], 0.5, 0.24, null, 12], vase: [[[1.3, 0], [1.9, 0.8], [1.8, 1.7], [2.3, 2.2]], 0.3, 0.9, null, 12] };
export function vessel(m, kind) {
  const [P, d, tone, bail, n] = CANS[kind], H = P[P.length - 1][1], o = { ...T(tone), id: m.id() }, I = P.map(([r, y], i) => [Math.max(0.3, r - 0.14), i ? y : d]); m.lathe(P, n, kind === 'pail' ? { ...o, inks: k => T(tone + (k % 2 ? 0.12 : -0.06)) } : { ...o, smooth: true });
  m.lathe(I.slice().reverse(), n, { ...T(tone * 0.5), smooth: true, id: m.id() }); m.poly(m.ring(n, d + 0.02, I[0][0]), { ...NIGHT, id: m.id() }); m.lathe([[P[P.length - 1][0], H], [I[I.length - 1][0], H + 0.01]], n, { ...T(0.94), id: m.id() });
  if (kind === 'pail') for (const y of [0.9, 3.7]) { const r = mix(1.9, 2.45, y / 4.6); m.lathe([[r + 0.1, y - 0.25], [r + 0.13, y + 0.25]], n, T(0.14)); }
  if (bail) { const [r, h, lean] = bail; m.tube(Array.from({ length: 8 }, (_, k) => { const a = k / 7 * Math.PI, q = Math.sin(a) * h; return [-Math.cos(a) * r, H - 0.25 + q * Math.cos(lean), q * Math.sin(lean)]; }), 0.11, 4, T(0.3)); }
  if (kind === 'can') { m.tube([[1.7, 0.9, 0], [3.1, 2.4, 0], [4, 4.1, 0]], u => 0.34 - 0.1 * u, 6, { ...o, cap: true }); m.push().move(4.1, 4.3, 0).rotZ(-0.9).lathe([[0.24, -0.2], [0.62, 0.3]], 8, { ...T(0.9), cap: 'u' }).pop(); } if (kind === 'vase') m.tube([[1.85, 1.8, 0], [2.9, 1.7, 0], [2.8, 0.9, 0], [1.95, 0.7, 0]], 0.18, 5, o);
}
export function queueWell(m, g = () => 0, hot = burntWell()) {
  if (!hot) return m; QUEUE.forEach(([x, z, kind], i) => { const y = g(x, z), e = 1.6, rx = Math.atan((g(x, z + e) - g(x, z - e)) / (2 * e)), rz = Math.atan((g(x + e, z) - g(x - e, z)) / (2 * e)); m.push().move(x, y - 0.15, z).rotX(-rx).rotZ(rz).rotY(roll(i, 61) * TAU); vessel(m, kind); m.pop(); }); return m;
}
