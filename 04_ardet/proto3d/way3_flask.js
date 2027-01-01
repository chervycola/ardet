// ═══════════════════════════════════════
// МЕДАЛИ В БАНКЕ — кольцо 7, север; за снежным гребнем в 274 от дороги, под дирижаблем, что стоит у мачты (ar_108; упор мачты — одна мачта, main.js AIRY): с неё видна только верхняя полка и ходящий по ней свет. Замысел — weave/LINKS.md; общее для дорог — roadkit.js
// ═══════════════════════════════════════
// Как было: Копенгаген, апрель 1940. Две золотые медали с выбитыми именами нельзя было ни вывезти, ни спрятать. Пока по улицам шли войска, химик растворил их в царской водке и поставил колбу на полку, к прочим; институт
// обыскали очень тщательно и ничего не нашли. После войны золото осадили, медали отлили заново (nobelprize.org, о золотых медалях; en.wikipedia.org/wiki/George_de_Hevesy, …/Aqua_regia). Имён на вещи нет, на бумажках тоже пусто.
// Наше: стеллаж в снегу и фонарь на треноге, что обыскивает сам; прогиб доски — четыреста граммов золота её так не согнут, это мера того, сколько они весили на самом деле.
// Что видно: сорок пять одинаковых колб с мутью. Каждые полминуты луч проходит их ряд за рядом, ровно, без остановки; стоит — на замке и на двух пустых рамках. Которая из колб — не отмечено, но под одной просела доска, и соседки
// клонятся к ней. Что случается: встал перед полками — от замка луч идёт к тебе. Постоит на тебе, потом идёт туда, куда ты смотришь. Смотришь, скорее всего, на просевшую доску. Постоит на ней — и пойдёт дальше.
// Света, что врёт о тени, здесь нет: светит только лампа, пятно лежит там, куда она смотрит. Рыжей краски нет: царская водка рыжая — печатаем её тоном, золото — костью.
// В пожаре дерево уходит дотла, колбы оседают и ложатся горлом набок, замок цел и заперт, тренога стоит. А золото от жара само выходит из раствора: на пепле, где прогибалась доска, — светлая капля. Обыскивать больше некому.
// Оси стеллажа: +x — вправо для того, кто стоит перед полками, +z — к нему; ноль — середина стеллажа на земле. В мире он повёрнут на TURN: лицом на восток, к дороге.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hit, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
const ROWS_Y = [4.5, 11.1, 17.7, 24.3, 30.9];
export const FL = { AT: [12252, 3128], TURN: 1.4, W: 37, D: 5, ROWS: ROWS_Y, TOP: 37.6, SAG: 1.5, LAMP: [26, 42], LH: 23 };
const cT = Math.cos(FL.TURN), sT = Math.sin(FL.TURN), out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];
const land = g => (x, z) => g(...out(x, z)), BAY = FL.W * 2 / 3, once = f => { const M = new WeakMap(); return g => { if (!M.has(g)) M.set(g, f(g)); return M.get(g); }; }, floorOf = once(g => { const G = land(g); return Math.max(...[-37, -25, -12, 0, 12, 25, 37].map(x => G(x, 0))) - 0.6; });
// которая из них — не отмечено. Но она тяжёлая: доска под ней просела, и соседки клонятся к ней
const HEAVY = { row: 2, x: 0.5 }, dip = (row, x) => (row === HEAVY.row && Math.abs(x) < BAY / 2 ? -FL.SAG * (1 - (x / (BAY / 2)) ** 2) ** 1.4 : 0), tilt = (row, x) => Math.atan((dip(row, x + 0.4) - dip(row, x - 0.4)) / 0.8);

// ── СТЕКЛО ── колбы все на одно лицо: муть до половины, горло светлее, пробка, пустая бумажка. Разница — только в том, как стоит
const CONE = [[2.1, 0], [2.15, 0.5], [1.45, 2.4], [0.72, 3.8], [0.7, 5]], WET = T(0.28), DRY = T(0.72), CORK = T(0.12), N5 = 5;
export const GLASS = (() => {
  const L = []; for (let row = 0; row < ROWS_Y.length; row++) for (let b = 0; b < 2; b++) for (let k = 0; k < N5; k++) { const s = row * 31 + b * 7 + k, heavy = row === HEAVY.row && b === 1 && k === 2, by = row === HEAVY.row && b === 1; if (!by && roll(s, 1) < 0.12) continue; L.push({ row, x: heavy ? HEAVY.x : -FL.W + BAY * b + 2.9 + k * 4.7 + (roll(s, 2) - 0.5) * 0.8, z: by ? 0.4 * roll(s, 5) : (roll(s, 5) - 0.5) * 2.2, k: 0.97 + 0.06 * roll(s, 4), s }); }
  return L;
})();
function glass(m, q) {
  const id = m.id(); m.push().move(q.x, FL.ROWS[q.row] + dip(q.row, q.x), q.z).rotZ(tilt(q.row, q.x)).scale(q.k); m.lathe(CONE, 7, { smooth: true, id, ph: roll(q.s, 9), inks: (k, j) => (j < 2 ? WET : DRY) }); m.lathe([[0.78, 4.7], [0.84, 5.5 + 0.4 * roll(q.s, 7)]], 6, { ...CORK, id: m.id(), smooth: true, cap: 'u' });
  const r = 2.28, i2 = m.id(); m.quad([-0.85, 0.7, r], [0.85, 0.7, r], [0.8, 1.95, r - 0.38], [-0.8, 1.95, r - 0.38], { ...BONE, id: i2 }); m.pop();
}
// ── СТЕЛЛАЖ ── четыре стойки, доски, тыл из тёса; справа шкафчик под замком и две пустые рамки
const CAB = { x0: 14, x1: 35.6, y0: 1, y1: 20.6, z: 3.4 }, LOCK = [24.8, 10.6], FRAMES = [[19.4, 29], [30.4, 28.4]];
export function buildShelf(m, g) {
  const G = land(g), Y = floorOf(g), { W, D, ROWS, TOP } = FL, wood = T(0.3); m.push().rotY(FL.TURN).move(0, Y, 0);
  for (let k = 0; k < 4; k++) { const x = -W + BAY * k; for (const z of [-D + 0.7, D - 0.7]) m.box(x - 0.8, G(x, z) - Y - 2, z - 0.8, x + 0.8, TOP + 0.6, z + 0.8, T(0.22)); }
  // тыл: тёс встык, доски разной ширины
  { let x = -W; for (let k = 0; x < W; k++) { const w = Math.min(W - x, 4 + 2.6 * roll(k, 21)); m.quad([x, 0.6, -D], [x + w, 0.6, -D], [x + w, TOP, -D], [x, TOP, -D], T(0.16 + 0.08 * roll(k, 22), { id: m.id() })); m.quad([x + w, 0.6, -D - 0.5], [x, 0.6, -D - 0.5], [x, TOP, -D - 0.5], [x + w, TOP, -D - 0.5], T(0.2 + 0.08 * roll(k, 23), { id: m.id() })); x += w; } }
  for (const q of [1, -1]) { m.push().move(0, TOP / 2, -D - 0.55 - (q < 0 ? 0.55 : 0)).rotZ(q * Math.atan2(TOP - 5, 2 * W - 5)); const l = Math.hypot(TOP - 5, 2 * W - 5) / 2; m.box(-l, -1.1, -0.5, l, 1.1, 0, T(0.36, { id: m.id() })); m.pop(); }        // раскос
  // доски полок: у одной середина просела
  for (let r = 0; r < 5; r++) for (let b = 0; b < 2; b++) { const x0 = -W + BAY * b, n = r === HEAVY.row && b === 1 ? 8 : 1, id = m.id(), i2 = m.id(); for (let k = 0; k < n; k++) { const a = x0 + BAY * k / n, c = x0 + BAY * (k + 1) / n, ya = ROWS[r] + dip(r, a), yc = ROWS[r] + dip(r, c); m.quad([a, ya, D], [c, yc, D], [c, yc, -D], [a, ya, -D], { ...wood, id }); m.quad([a, ya - 0.8, D], [c, yc - 0.8, D], [c, yc, D], [a, ya, D], { ...T(0.5), id: i2 }); m.quad([a, ya - 0.8, -D], [c, yc - 0.8, -D], [c, yc - 0.8, D], [a, ya - 0.8, D], T(0.1, { id })); } }
  m.box(-W - 1, TOP, -D - 0.6, W + 1, TOP + 0.8, D + 0.4, T(0.34));
  for (const q of GLASS) glass(m, q);
  // шкафчик: две створки, накладка, замок
  { const { x0, x1, y0, y1, z } = CAB, xm = LOCK[0]; m.box(x0, y0, -D + 0.2, x1, y1, z, T(0.24)); for (const [a, b] of [[x0 + 0.6, xm - 0.15], [xm + 0.15, x1 - 0.6]]) { m.box(a, y0 + 0.7, z, b, y1 - 0.7, z + 0.5, T(0.34)); m.quad([a + 1.4, y0 + 2.1, z + 0.54], [b - 1.4, y0 + 2.1, z + 0.54], [b - 1.4, y1 - 2.1, z + 0.54], [a + 1.4, y1 - 2.1, z + 0.54], T(0.2, { id: m.id() })); for (const y of [y0 + 3.6, y1 - 3.6]) m.box(a < xm - 5 ? a - 0.3 : b - 1.6, y - 0.5, z + 0.5, a < xm - 5 ? a + 1.6 : b + 0.3, y + 0.5, z + 0.8, NIGHT); } padlock(m, xm, LOCK[1], z + 0.9); }
  for (const [i, [x, y]] of FRAMES.entries()) { m.push().move(x, y, -D + 0.1).rotZ(i ? -0.05 : 0.02); const w = 3.5, h = 4.6, o = { ...T(0.62), id: m.id() }; m.quad([-w, -h, 0.05], [w, -h, 0.05], [w, h, 0.05], [-w, h, 0.05], T(0.1, { id: m.id() })); m.box(-w - 0.9, -h - 0.9, 0, -w, h + 0.9, 0.7, o); m.box(w, -h - 0.9, 0, w + 0.9, h + 0.9, 0.7, o); m.box(-w, -h - 0.9, 0, w, -h, 0.7, o); m.box(-w, h, 0, w, h + 0.9, 0.7, o); m.tri([w, h, 0.12], [w - 1.7, h, 0.12], [w, h - 1.4, 0.12], { ...BONE, id: m.id() }); m.pop(); }       // в углу — клочок того, что вынули
  // снег: намело к подножию спереди и сзади, лёг на верхнюю доску
  { const o = { tone: 0.95, code: C.GROUND, emis: 0, id: m.id() }, n = 18, W1 = W + 5; for (const [z0, z1, z2, s] of [[D + 7, D + 2.4, D - 3, 0], [-D - 7.5, -D - 2.6, -D + 1, 60]]) { const Hk = k => { const x = mix(-W1, W1, k / n), e = Math.sin(Math.PI * k / n) ** 0.4; return [x, 2.1 * e * (0.45 + 0.55 * roll(k, 71 + s))]; }, L = (x, z, h) => [x, G(x, z) - Y + h, z]; for (let k = 0; k < n; k++) { const [xa, ha] = Hk(k), [xb, hb] = Hk(k + 1), q = [[z0, -0.3, -0.3], [z1, ha, hb], [z2, ha * 0.7, hb * 0.7]]; for (let i = 0; i < 2; i++) { const [za, a0, b0] = q[i], [zb, a1, b1] = q[i + 1], F = [L(xa, za, a0), L(xb, za, b0), L(xb, zb, b1), L(xa, zb, a1)]; m.quad(...(s ? F.reverse() : F), o); } } } }
  { const id = m.id(), o = { tone: 0.95, code: C.GROUND, emis: 0, id }, n = 14, h = k => 0.7 + 1.3 * roll(k, 41) * Math.sin(Math.PI * (k + 0.5) / (n + 1)) ** 0.5; for (let k = 0; k < n; k++) { const a = -W - 1 + (2 * W + 2) * k / n, c = -W - 1 + (2 * W + 2) * (k + 1) / n, y = TOP + 0.8, A = y + h(k), B = y + h(k + 1); m.quad([a, y, D + 0.3], [c, y, D + 0.3], [c, B, 1.6], [a, A, 1.6], o); m.quad([a, A, 1.6], [c, B, 1.6], [c, B * 0.4 + y * 0.6, -D - 0.6], [a, A * 0.4 + y * 0.6, -D - 0.6], o); } }
  m.pop(); return m;
}
function padlock(m, x, y, z) { const o = { ...T(0.66), id: m.id() }; m.box(x - 2.6, y + 1.9, z - 0.5, x + 2.6, y + 2.9, z, { ...T(0.5), id: m.id() }); m.tube([[x - 0.95, y + 0.4, z + 0.4], [x - 0.95, y + 2.2, z + 0.4], [x, y + 3, z + 0.4], [x + 0.95, y + 2.2, z + 0.4], [x + 0.95, y + 0.4, z + 0.4]], 0.34, 5, { ...T(0.5), id: m.id() }); m.box(x - 1.6, y - 2, z - 0.2, x + 1.6, y + 0.8, z + 1, o); m.box(x - 0.24, y - 1.3, z + 1, x + 0.24, y - 0.2, z + 1.06, { ...NIGHT, id: m.id() }); }

// ── ФОНАРЬ ── на треноге; голова ходит сама. Луч — нитями и хлопьями, что в него попали
const lampAt = once(g => { const [x, z] = FL.LAMP; return [x, land(g)(x, z) + FL.LH, z]; });
function tripod(m, g) { const G = land(g), [x, y, z] = lampAt(g); m.push().rotY(FL.TURN); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, X = x + Math.sin(a) * 7, Z = z + Math.cos(a) * 7; m.tube([[x + Math.sin(a) * 0.8, y - 4, z + Math.cos(a) * 0.8], [X, G(X, Z) - 1, Z]], 0.45, 5, T(0.3, { id: m.id() })); } m.push().move(x, y, z).lathe([[1.5, -5.2], [1.5, -3.6], [0.7, -3.4], [0.7, -2.4]], 8, { ...T(0.34), id: m.id(), smooth: true, cap: 'u' }).pop(); m.box(x - 3.4, G(x + 9, z + 4) - 0.6, z + 4, x + 3.4, G(x + 9, z + 4) + 4.4, z + 8, T(0.22)); m.pop(); }
function lampHead(m, P, dir, on) {
  const yaw = Math.atan2(dir[0], dir[2]), pit = -Math.asin(cl(dir[1], -1, 1)); m.push().move(...P).rotY(yaw); for (const s of [-1, 1]) m.box(s * 3.9 - 0.3, -2.6, -0.8, s * 3.9 + 0.3, 1, 0.8, T(0.36, { id: m.id() })); m.box(-4, -2.9, -0.8, 4, -2.4, 0.8, T(0.36, { id: m.id() }));
  m.rotX(pit + Math.PI / 2); m.lathe([[0, -3.6], [1.9, -3.4], [3.1, -1.6], [3.4, 1.8], [3.7, 2]], 12, { ...T(0.26), id: m.id(), smooth: true }); m.poly(m.ring(14, 1.9, 3.3), on ? { ...BONE, emis: 1, id: m.id() } : { ...T(0.08), id: m.id() }); m.pop();
}
// после огня: дерево ушло, колбы осели и легли горлом набок, стекло растеклось. Замок цел и заперт. А золото от жара само вышло из раствора: капля — там, где прогибалась доска
const SLUMP = [[0, -0.2, 0], [0.05, 0.8, 0], [0.8, 1.55, 0], [1.9, 1.65, 0], [3.3, 1.15, 0], [4.5, 0.75, 0], [4.8, 0.7, 0]], SLUMP_R = [2.4, 2.15, 1.35, 0.74, 0.62, 0.62, 0.88], SL = SLUMP.length - 1;
function slag(m, g) {
  const G = land(g); m.push().rotY(FL.TURN); for (let k = 0; k < 24; k++) { const x = -35.5 + 45.5 * (k + 0.2 + 0.6 * roll(k, 61)) / 24, z = (roll(k, 62) - 0.5) * 10; if (Math.hypot(x - HEAVY.x, z - 1.5) < 5.6) continue; const tone = 0.14 + 0.3 * roll(k, 65), id = m.id(); m.push().move(x, G(x, z), z).rotY(roll(k, 66) * TAU).scale(0.75 + 0.35 * roll(k, 63)); if (roll(k, 67) < 0.62) m.sweep(SLUMP, u => SLUMP_R[Math.round(u * SL)], 7, { ...T(tone), id, cap: 'b', inks: (a, j) => (j > 1 ? T(tone + 0.3) : T(tone)) }); else m.lathe([[2.6, -0.3], [2.4, 0.25], [1.2, 0.5], [0, 0.55]], 8, { ...T(tone), id, smooth: true, sz: 0.5 + 0.4 * roll(k, 64) }); m.pop(); }
  { const x = LOCK[0], z = 4; m.push().move(x, G(x, z) + 0.9, z).rotX(-1.35).rotZ(0.4); padlock(m, 0, 0, 0); m.pop(); }
  { const x = HEAVY.x, z = 1.5; m.push().move(x, G(x, z) + 0.1, z); const o = e => ({ tone: 1, code: C.GROUND, emis: e, id: 0 }); m.lathe([[1.75, -0.25], [1.66, 0.34], [1.1, 0.8]], 16, { ...o(0.5), smooth: true, sz: 0.84 }); m.lathe([[1.1, 0.8], [0, 0.96]], 16, { ...o(0.95), smooth: true, sz: 0.84 }); m.pop(); }      // копоть красит на пепле всё, кроме света на земле: им золото и печатается
  m.pop();
}
export function buildLamp(m, g, o = {}) {
  tripod(m, g); if (o.hot) slag(m, g); if (!o.live || o.hot) { m.push().rotY(FL.TURN); const P = lampAt(g), Y = floorOf(g), d = [LOCK[0] - P[0], Y + 2 - P[1], CAB.z - P[2]], l = Math.hypot(...d); lampHead(m, P, d.map(v => v / l), false); m.pop(); } return m;
}
// ход луча: [сколько вести, куда, сколько стоять]. По рядам — ровно, у замка и у рамок стоит
const EYE_Y = r => FL.ROWS[r] + 2.5, L0 = -33, R0 = 9, ZB = -FL.D + 0.3;
const TOUR = [[1.6, [R0, EYE_Y(4), ZB], 0], [4.2, [L0, EYE_Y(4), ZB], 0], [0.8, [L0, EYE_Y(3), ZB], 0], [4.2, [R0, EYE_Y(3), ZB], 0], [0.8, [R0, EYE_Y(2), ZB], 0], [4.2, [L0, EYE_Y(2), ZB], 0], [0.8, [L0, EYE_Y(1), ZB], 0], [4.2, [R0, EYE_Y(1), ZB], 0], [1.2, [LOCK[0], LOCK[1], CAB.z], 2.3], [1.2, [...FRAMES[0], ZB], 1.5], [1, [...FRAMES[1], ZB], 1.5]];
export const TURNS = TOUR.reduce((s, q) => s + q[0] + q[2], 0), AFTER_LOCK = TOUR.slice(0, 9).reduce((s, q) => s + q[0] + q[2], 0);
export function tourAt(t) { t = ((t % TURNS) + TURNS) % TURNS; for (let i = 0; i < TOUR.length; i++) { const [d, p, h] = TOUR[i], a = TOUR[(i + TOUR.length - 1) % TOUR.length][1]; if (t < d) { const k = d > 3 ? t / d : smooth(t / d); return a.map((v, j) => mix(v, p[j], k)); } t -= d; if (t < h) return p; t -= h; } return TOUR[0][1]; }
// куда упал свет: доска стеллажа, дверца или земля. P — лампа, Q — куда смотрит
function lands(G, Y, P, Q) {
  const d = [0, 1, 2].map(j => Q[j] - P[j]), t = (ZB - P[2]) / (d[2] || -1e-6), x = P[0] + d[0] * t, y = P[1] + d[1] * t - Y; if (d[2] < 0 && Math.abs(x) < FL.W + 6 && y > -3 && y < FL.TOP + 6) return { wall: true, x, y };
  let u = 0.2; for (; u < 12; u += 0.04) if (P[1] + d[1] * u < G(P[0] + d[0] * u, P[2] + d[2] * u)) break; return { wall: false, x: P[0] + d[0] * u, z: P[2] + d[2] * u, dir: Math.atan2(d[0], d[2]), low: cl(-d[1] / Math.hypot(d[0], d[2]), 0.12, 1) };
}
const SEE = { IN: 1.4, GO: 3.6, OFF: 7 };                                                      // секунды взгляда: дошёл до странника; ушёл с него; ушёл с того, на что он смотрел
const CREAK = creakOf('hinge', [22, 34, 14], 0.42);
export function liveBeam(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.1), G = land(g), Y = floorOf(g), P = lampAt(g), [ex, ez] = into(E.x, E.z), ey = E.y ?? 21; mem.t = t; if (mem.c === undefined) { mem.c = t; mem.last = -99; mem.leg = -1; }
  if (Math.hypot(E.x, E.z) > 1100) return;
  // обычный ход — по часам мира. Кто стоит между лампой и полками, до того луч от замка дойдёт: постоит на нём, потом пойдёт туда, куда смотрит он, постоит — и дальше, как шёл. Смотрел мимо полок — сразу дальше
  const c0 = ((mem.c % TURNS) + TURNS) % TURNS, near = ez > 4 && ez < FL.LAMP[1] - 5 && Math.abs(ex) < 46 && !E.paper && !E.seam; let Q = tourAt(mem.c).map((v, j) => (j === 1 ? v + Y : v));
  if (!mem.see && near && c0 < AFTER_LOCK && c0 + dt >= AFTER_LOCK && t - mem.last > 20) { mem.see = { t, from: Q, me: [ex, ey - 5, ez], at: null }; mem.last = t; }
  if (mem.see) {
    const s = mem.see, a = t - s.t; if (a < SEE.GO && near) s.me = [ex, ey - 5, ez];          // пошёл — луч за ним
    if (!s.at && a >= SEE.GO) { const [fx, fz] = into(E.fx || 0, E.fz || 0), u = fz < -0.15 ? (ZB - ez) / fz : 0, x = ex + fx * u, rise = Math.sqrt(Math.max(0, 1 - fx * fx - fz * fz)) * u, y = ey + (E.fy !== undefined ? E.fy * u : Math.abs(rise) * (ey > EYE_Y(HEAVY.row) + Y ? -1 : 1));   // наклон головы сцена отдаёт без знака (fx, fz): берём тот, что ведёт к просевшей доске
    s.at = u > 0 && Math.abs(x) < FL.W && y > Y && y < Y + FL.TOP ? [x, y, ZB] : 'мимо'; }
    const way = (p, q, k) => p.map((v, j) => mix(v, q[j], smooth(k))); if (a < SEE.GO) Q = way(s.from, s.me, a / SEE.IN); else if (s.at === 'мимо') { Q = way(s.me, s.from, (a - SEE.GO) / 1.4); if (a > SEE.GO + 1.4) mem.see = null; } else { Q = a < SEE.OFF ? way(s.me, s.at, (a - SEE.GO) / 1.2) : way(s.at, s.from, (a - SEE.OFF) / 1.2); if (a > SEE.OFF + 1.2) mem.see = null; }
  } else mem.c += dt;
  // скрипнул шарнир: луч пошёл к новому месту
  const leg = mem.see ? 100 + (t - mem.see.t > SEE.GO ? 1 : 0) + (t - mem.see.t > SEE.OFF ? 1 : 0) : (() => { let q = c0; for (let i = 0; i < TOUR.length; i++) { q -= TOUR[i][0] + TOUR[i][2]; if (q < 0) return i; } return 0; })(); if (leg !== mem.leg) { if (mem.leg >= 0) { const [x, z] = out(P[0], P[2]); sound(E, 'фонарь', CREAK, x, z, { lv: 0.035, R: 190, rate: 0.9 + 0.2 * roll(leg, 3) }); } mem.leg = leg; }
  const d = [0, 1, 2].map(j => Q[j] - P[j]), l = Math.hypot(...d), dir = mem.dir = d.map(v => v / l), S = lands(G, Y, P, Q), R = 8;
  m.push().rotY(FL.TURN); lampHead(m, P, dir, true);
  // пятно: круг на досках (и на дверце шкафчика) или овал на земле; край тает
  const lit = { tone: 1, code: C.LIT, emis: 1, id: 240 }, soft = { tone: 1, code: C.GROUND, emis: 0.42, id: 0 }, end = []; const N = 20, ring = (r, f) => Array.from({ length: N }, (_, k) => f(Math.cos(k / N * TAU) * r, Math.sin(k / N * TAU) * r));
  if (S.wall) {
    const on = (z, x0, x1, y0, y1) => { const C0 = r => ring(r, (a, b) => [cl(S.x + a * 1.08, x0, x1), cl(S.y + b, y0, y1) + Y, z]), I = C0(R), O = C0(R + 2.2); if (Math.max(...I.map(p => p[0])) - Math.min(...I.map(p => p[0])) < 0.3 || Math.max(...I.map(p => p[1])) - Math.min(...I.map(p => p[1])) < 0.3) return; m.poly(I, lit); for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(I[k], O[k], O[j], I[j], soft); } };
    on(ZB, -FL.W, FL.W, 0.7, FL.TOP); on(CAB.z + 0.62, CAB.x0, CAB.x1, CAB.y0, CAB.y1); for (const k of [2, 6, 10, 14, 18]) { const a = k / N * TAU; end.push([S.x + Math.cos(a) * R, S.y + Y + Math.sin(a) * R, ZB]); }
    // блик на стекле, что попало в круг
    for (const q of GLASS) { const y = FL.ROWS[q.row] + dip(q.row, q.x) + 2.4, a = Math.hypot(q.x - S.x, y - S.y); if (a > R - 0.5) continue; const x = q.x - 0.72, z = q.z + 1.3, w = 0.12; m.quad([x - w, y + Y, z], [x + w, y + Y, z], [x + w + 0.34, y + Y + 1.5, z - 0.66], [x - w + 0.34, y + Y + 1.5, z - 0.66], { ...BONE, id: 241 }); }
  } else { const c = Math.cos(S.dir), s = Math.sin(S.dir), k = Math.min(2.2, 1 / S.low), f = r => ring(r, (a, b) => { const X = S.x + a * c + b * k * s, Z = S.z - a * s + b * k * c; return [X, G(X, Z) + 0.6, Z]; }), I = f(R), O = f(R + 3), M = [S.x, G(S.x, S.z) + 0.7, S.z]; for (let j = 0; j < N; j++) { const q = (j + 1) % N; m.tri(M, I[q], I[j], { ...soft, emis: 0.7 }); m.quad(I[j], I[q], O[q], O[j], { ...soft, emis: 0.24 }); } for (const j of [1, 5, 9, 13, 17]) end.push(I[j]); }
  // нити и хлопья; сколько света идёт прямо в глаза
  const eye = [ex, ey, ez], th = { ...BONE, id: 242 }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const q = Math.hypot(...v) || 1; return v.map(w => w / q); }, sd = unit(cross(dir, [0, 1, 0])), up = cross(sd, dir), toMe = unit(eye.map((w, j) => w - P[j])), glare = smooth((toMe[0] * dir[0] + toMe[1] * dir[1] + toMe[2] * dir[2] - 0.965) / 0.03) * (E.calm ? 0.55 : 1);
  if (glare < 0.5) end.forEach((b, k) => { const w3 = (k * 4 + 2) / 20 * TAU, a = [0, 1, 2].map(j => P[j] + dir[j] * 2 + sd[j] * Math.cos(w3) * 2.9 + up[j] * Math.sin(w3) * 2.9), v = unit(b.map((w, j) => w - a[j])), e = unit(eye.map((w, j) => w - a[j])), s = unit(cross(v, e)), f = 1 - 2 * glare, w0 = 0.00055 * f * Math.hypot(...eye.map((w, j) => w - a[j])), w1 = 0.00055 * f * Math.hypot(...eye.map((w, j) => w - b[j])), p = (q, w) => q.map((h, j) => h + s[j] * w); m.quad(p(a, -w0), p(b, -w1), p(b, w1), p(a, w0), th); });
  const far = S.wall ? [S.x, S.y + Y, ZB] : [S.x, G(S.x, S.z), S.z], n = E.calm ? 8 : 26; for (let k = 0; k < n; k++) { const u = 0.08 + 0.86 * roll(k, 51), rr = mix(3, R, u), f = (roll(k, 52) + t * (0.09 + 0.05 * roll(k, 53))) % 1, h = 1 - 2 * f, wd = Math.sqrt(Math.max(0, 1 - h * h)) * (roll(k, 54) * 2 - 1) * 0.9 + 0.12 * Math.sin(t * 0.8 + k), c = [0, 1, 2].map(j => mix(P[j], far[j], u) + sd[j] * wd * rr + up[j] * h * rr), e0 = eye.map((w, j) => w - c[j]); if (Math.hypot(...e0) < 13) continue; const e = unit(e0), s1 = unit(cross([0, 1, 0], e)), s2 = cross(e, s1), q = 0.07 + 0.1 * roll(k, 55); m.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.map((w, j) => w + (s1[j] * a + s2[j] * b) * q)), { ...BONE, id: 243 }); }
  // смотрит на тебя: стекло слепит
  if (glare > 0.02) { const e = toMe, s1 = unit(cross([0, 1, 0], e)), s2 = cross(e, s1), H = 30, at = (r, a) => [0, 1, 2].map(j => P[j] + e[j] * 4 + (s1[j] * Math.cos(a) + s2[j] * Math.sin(a)) * r * glare); for (let j = 0; j < H; j++) { const a = j / H * TAU, b = (j + 1) / H * TAU; m.tri(at(0, 0), at(4, a), at(4, b), { ...BONE, emis: 1, id: 244 }); for (const [r0, r1, em] of [[4, 6, 0.55], [6, 8.6, 0.3], [8.6, 12, 0.14]]) m.quad(at(r0, a), at(r1, a), at(r1, b), at(r0, b), { tone: 1, code: C.GROUND, emis: em, id: 0 }); } }
  m.pop();
}
const FEET = (() => { const L = []; for (let x = -FL.W; x <= FL.W + 0.1; x += FL.W / 6) L.push([...out(x, 0).map(v => +v.toFixed(1)), 8.5]); for (const x of [15, 21, 28, 34.5]) L.push([...out(x, 1.5).map(v => +v.toFixed(1)), 7.5]); return L; })();
export const ROWS = [
  ['path_flask', FL.AT, {}, buildShelf, 1, [0, 0], FEET, [-22, 62, -48, 48], { view: [110, 4] }],
  ['path_flask_lamp', FL.AT, { stone: true, of: 'path_flask' }, buildLamp, 1, [0, 0], [[...out(...FL.LAMP).map(v => +v.toFixed(1)), 7]], null, { live: liveBeam, lives: [] }],
];
