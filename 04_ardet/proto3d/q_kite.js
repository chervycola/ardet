// ═══════════════════════════════════════
// ЗМЕЙ НА ПРОВОДЕ — место городка powerline, достроено 02.01.2027 (weave/QUALITY_2027-01-02.md). Столбы, провода, вагон и слова — townroad_a.js, townink.js, как были.
//   В осмотре: «Один ещё гудит, хотя ток отключили одиннадцать лет назад». В деле: «В гуле… телеграммы. Телеграмм больше всего. Все одинаковые: „ЖИВ ЗДОРОВ ПОДРОБНОСТИ ПИСЬМОМ“. Все — без адреса».
//   Что видно: над проводом ходит газетный змей — прямоугольный, с мочальным хвостом, один в пустом небе, выше щита на мосту и снесённый от него ветром. Днём бумага на просвет, ночью в небе одни дранки. Нитка от него зацепилась за провод и спускается через поезд к колышку. На нитку надеты бланки.
//   Что случается: дунуло — змей поднялся, бланки один за другим ползут по нитке вверх. Доползают до провода, дальше не пускает: набились под ним. Стихло — съезжают обратно. Оттого в проводе и гудят телеграммы.
//   Второе дно: «послать телеграмму змею» — старая игра: бумажка с дыркой на нитке, ветер гонит её к змею (Ch. M. Miller, Kitecraft and Kite Tournaments, 1914, глава «Messengers»). Одна лежит под камнем у колышка, можно прочесть.
//   Огонь: нитка, бланки и змей живут с пролётом и уходят с ним. Мера места — 1. Чистый модуль; проверка — test/q_kite.mjs.
// ═══════════════════════════════════════
import { T, BONE_D, TAU } from './inks.js';
import { setType } from './type.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

export const PEG = { X: -16, Z: 8, H: 3.4 }, KITE = { U: 0.27, W: 9.6, H: 25, TAIL: 54, UP: [46, 78], BACK: 24, SIDE: -28 }, SLIPS = 9;      // где зацепилась нитка (доля пролёта: правее паровозной будки, чтобы бланки под проводом было видно с тропы); полотно; хвост; насколько выше провода в штиль и на ветру; насколько за проводом и вбок от щита
export const GUST = { T: 46, GAP: 2.1, UP: 8.2, CALM: 33, DOWN: 3.4, LAG: 0.24 };                 // круг; через сколько вслед; сколько ползёт; когда стихло; сколько съезжает
// порыв: 0 — стихло, 1 — держит
export const gustAt = t => { const c = ((t % GUST.T) + GUST.T) % GUST.T; return c < 4 ? smooth(c / 4) : c < GUST.CALM ? 1 : 1 - smooth(cl((c - GUST.CALM) / 5)); };
// где нитка зацепилась за провод. span — концы пролёта (townroad_a.js plGeom)
export function kiteAt(span, sag) { const [a, b] = span, u = KITE.U; return [mix(a[0], b[0], u), mix(a[1], b[1], u) - 4 * sag * u * (1 - u), mix(a[2], b[2], u)]; }
// бланк i в миг t: доля нитки (0 — у колышка, 1 — у змея) и ползёт ли
export function slipAt(i, t) {
  const c = ((t % GUST.T) + GUST.T) % GUST.T, low = 0.035 + i * 0.01, top = 0.985 - (SLIPS - 1 - i) * 0.012, from = (SLIPS - 1 - i) * GUST.GAP, back = GUST.CALM + i * GUST.LAG;
  if (c < from) return { f: low, go: 0 }; if (c < from + GUST.UP) { const k = (c - from) / GUST.UP; return { f: mix(low, top, smooth(k) * 0.35 + k * 0.65), go: 1 }; }      // верхний уходит первым
  if (c < back) return { f: top, go: 0 }; if (c < back + GUST.DOWN) { const k = (c - back) / GUST.DOWN; return { f: mix(top, low, k * k * 0.6 + k * 0.4), go: -1 }; } return { f: low, go: 0 };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// всё летучее: змей, хвост, нитка, бланки. t — секунды, w — ветер (0…1), sun — сколько света за бумагой (0…1)
export function flyKite(m, g, K, t, w = 0, sun = 0) {
  const P = [PEG.X, g(PEG.X, PEG.Z) + PEG.H, PEG.Z], up = gustAt(t), { W, H } = KITE, F = [K[0] + KITE.SIDE + 8 * Math.sin(t * 0.43) + 3 * Math.sin(t * 0.97), K[1] + mix(KITE.UP[0], KITE.UP[1], up) + 3 * Math.sin(t * 0.71), K[2] - KITE.BACK * (0.5 + 0.5 * up)], yaw = 0.4 * Math.atan2(K[0] - F[0], K[2] - F[2] + 20), lean = mix(0.95, 0.5, up) + 0.05 * Math.sin(t * 1.9) + 0.03 * Math.sin(t * 3.1), roll0 = 0.16 * Math.sin(t * 0.97 + 0.6) + 0.04 * Math.sin(t * 2.3);
  // полотно: газета на трёх дранках, у кромки дрожит. F — верхняя планка посередине
  const wave = (x, y) => (0.4 + 0.5 * w + 0.7 * up) * (y / H) * Math.sin(t * 7 + y * 0.4 + x * 0.25) * 0.7, c = Math.cos(yaw), s = Math.sin(yaw), cl0 = Math.cos(lean), sl = Math.sin(lean), cr = Math.cos(roll0), sr = Math.sin(roll0);
  const at = (x, y, n = 0) => { const q = n + wave(x, y), X = x * cr + y * sr, Y = -y * cr + x * sr, upY = Y * cl0 - q * sl, out = Y * sl + q * cl0; return [F[0] + X * c + out * s, F[1] + upY, F[2] - X * s + out * c]; };      // низ отведён назад: лицом вниз, к тому, кто держит нитку
  const face = T(0.84, { id: m.id(), emis: 0.5 * sun }), type = T(0.3, { id: m.id(), emis: 0.06 * sun }), slat = T(0.2, { id: m.id() }), NX = 2, NY = 5;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const x0 = -W + 2 * W * i / NX, x1 = -W + 2 * W * (i + 1) / NX, y0 = H * j / NY, y1 = H * (j + 1) / NY; m.quad(at(x0, y1), at(x1, y1), at(x1, y0), at(x0, y0), face); }
  // набор крупный и редкий, пять строк: мелкий издали рябил и сливался со щитом на мосту
  const row = (x, y, w, h, o = type) => m.quad(at(x, y + h, 0.1), at(x + w, y + h, 0.1), at(x + w, y, 0.1), at(x, y, 0.1), o);
  row(-W + 1.2, 1.5, 2 * W - 2.8, 2.1); row(1.2, 6.2, 7, 7.4, T(0.55, { id: m.id(), emis: 0.2 * sun }));                                                    // заголовок; снимок
  for (const [x, y, q] of [[-8.4, 6.2, 7.6], [-8.4, 9.9, 6.9], [-8.4, 13.6, 7.6], [-8.4, 17.3, 16.4], [-8.4, 21, 10.2]]) row(x, y, q, 1.2);                   // строки
  const bar = (x0, y0, x1, y1, r) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * r, ny = (x1 - x0) / l * r, mid = [(x0 + x1) / 2, (y0 + y1) / 2]; for (const [a, b] of [[[x0, y0], mid], [mid, [x1, y1]]]) m.quad(at(a[0] + nx, a[1] + ny, 0.24), at(b[0] + nx, b[1] + ny, 0.24), at(b[0] - nx, b[1] - ny, 0.24), at(a[0] - nx, a[1] - ny, 0.24), slat); };
  bar(-W, 0.1, W, H, 0.36); bar(W, 0.1, -W, H, 0.36); bar(-W - 0.3, 0, W + 0.3, 0, 0.4);
  // уздечка: от верхних углов и середины — в одну точку перед полотном
  const B = at(0, 10, 7.5), line = T(0.66, { id: m.id() }); for (const q of [at(-W, 0.2, 0.2), at(W, 0.2, 0.2), at(0, 12.5, 0.3)]) m.tube([q, B], 0.1, 3, line);
  // хвост: мочало с бантами, ходит по ветру
  { const E0 = at(0, H, 0.1), n = 12, pts = Array.from({ length: n + 1 }, (_, k) => { const u = k / n, a = (2.5 + 6 * up) * u; return [E0[0] + a * Math.sin(t * 1.5 - u * 4.4), E0[1] - KITE.TAIL * u * mix(0.95, 0.62, up), E0[2] + a * 0.5 * Math.cos(t * 1.2 - u * 3.7) - (6 + 30 * up) * u]; }), id = m.id(), rag = m.id(); m.tube(pts, u => 0.4 - 0.16 * u, 3, T(0.5, { id })); for (let k = 2; k <= n; k += 2) { const p = pts[k], f = 2.7 + 0.4 * Math.sin(k * 7), a = t * 1.7 + k; for (const q of [-1, 1]) m.tri(p, [p[0] + q * f, p[1] + 1.3, p[2] + 0.8 * Math.sin(a)], [p[0] + q * f, p[1] - 1.2, p[2] - 0.8 * Math.sin(a)], T(k % 4 ? 0.8 : 0.5, { id: rag })); } }
  // нитка: от уздечки к проводу, петля на нём, и к колышку; чуть провисла
  m.tube([B, [mix(B[0], K[0], 0.5), mix(B[1], K[1], 0.5) - 3 * (1 - up), mix(B[2], K[2], 0.5)], [K[0], K[1] + 0.5, K[2] - 0.5]], 0.1, 3, line); m.tube([[K[0] - 0.7, K[1] + 0.5, K[2]], [K[0] - 0.35, K[1] - 0.6, K[2] + 0.5], [K[0], K[1] + 0.55, K[2]], [K[0] + 0.35, K[1] - 0.6, K[2] - 0.5], [K[0] + 0.7, K[1] + 0.5, K[2]]], 0.16, 3, line);
  const sagL = mix(6, 2.6, up), L = f => [mix(P[0], K[0], f) + 0.35 * Math.sin(t * 2.3 + f * 9) * Math.sin(Math.PI * f), mix(P[1], K[1] - 0.5, f) - sagL * Math.sin(Math.PI * f), mix(P[2], K[2], f)]; m.tube(Array.from({ length: 15 }, (_, k) => L(k / 14)), 0.1, 3, line);
  // бланки: сложены по дырке пополам, лентами наружу
  const id = m.id(), ink = m.id(); for (let i = 0; i < SLIPS; i++) { const { f, go } = slipAt(i, t), p = L(f), u = norm(sub(L(Math.min(1, f + 0.01)), L(Math.max(0, f - 0.01)))), e = norm(cross(u, [0, 1, 0])), v = cross(e, u), a = (go ? t * (go > 0 ? 3.4 : -6) + i : 0.4 * Math.sin(t * 1.2 + i * 2)) + i * 0.7, ca = Math.cos(a), sa = Math.sin(a), ax = e.map((q, k) => q * ca + v[k] * sa), ay = e.map((q, k) => -q * sa + v[k] * ca), fold = go > 0 ? 0.55 : go < 0 ? -0.5 : 0.2, at2 = (x, y, n = 0) => { const k = Math.abs(x) * fold + n; return p.map((q, j) => q + ax[j] * x * Math.sqrt(1 - Math.min(0.9, fold * fold)) + ay[j] * y + u[j] * k); };
    for (const q of [-1, 1]) { m.quad(at2(0, -1.5), at2(q * 2.2, -1.5), at2(q * 2.2, 1.5), at2(0, 1.5), { ...BONE_D, id }); for (const y of [-0.6, 0.3]) m.quad(at2(q * 0.4, y, -0.04), at2(q * 1.9, y, -0.04), at2(q * 1.9, y + 0.36, -0.04), at2(q * 0.4, y + 0.36, -0.04), T(0.24, { id: ink })); } }
}
// неподвижное: колышек, мотовильце с ниткой, камень
export function buildPeg(m, g) {
  const y = g(PEG.X, PEG.Z); m.tube([[PEG.X + 0.5, y - 1.6, PEG.Z - 0.9], [PEG.X - 0.35, y + 4.5, PEG.Z + 0.6]], u => mix(0.3, 0.46, u), 6, { ...T(0.5), cap: true, hatch: 'along' }); m.tube([[PEG.X - 0.14, y + 2.9, PEG.Z + 0.22], [PEG.X - 0.24, y + 3.7, PEG.Z + 0.42]], 0.62, 7, { ...T(0.76), cap: true, hatch: 'ring' });
  m.push().move(PEG.X + 2.6, g(PEG.X + 2.6, PEG.Z + 1.6) + 0.3, PEG.Z + 1.6).rotY(0.5); m.box(-1.9, -0.25, -0.35, 1.9, 0.12, 0.35, T(0.44)); m.tube([[-1.15, 0.08, 0], [1.15, 0.08, 0]], 0.56, 7, { ...T(0.74), cap: true, hatch: 'ring' }); m.pop();
}
// вблизи: бланк под камнем. Слова — из дела (src/world/useActions.js:418)
export function nearPeg(m, g) {
  const X = PEG.X - 3.4, Z = PEG.Z + 2.6, c = Math.cos(0.16), s = Math.sin(0.16), at = (u, v, n) => { const x = X + u * c + v * s, z = Z - v * c + u * s; return [x, g(x, z) + 0.12 + v * 0.06 + n, z]; }, W = 6.2, H = 4.5, k = T(0.12, { id: m.id() }), tape = T(0.96, { id: m.id() }); m.quad(at(0, 0, 0), at(W, 0, 0), at(W, H, 0), at(0, H, 0), { ...BONE_D, tone: 0.72, id: m.id() });
  for (const [v, a] of [[2.75, 'ЖИВ ЗДОРОВ'], [1.65, 'ПОДРОБНОСТИ'], [0.55, 'ПИСЬМОМ']]) { const w = a.length * 0.48 + 0.3; m.quad(at(0.3, v - 0.18, 0.03), at(0.3 + w, v - 0.18, 0.03), at(0.3 + w, v + 0.66, 0.03), at(0.3, v + 0.66, 0.03), tape); setType(m, at, a, k, { face: 'type', h: 0.48, x: 0.45, y: v, n: 0.06, fit: w - 0.3 }); }
  const q = at(5.5, 4, 0); m.push().move(q[0], q[1] - 0.1, q[2]).lathe([[1.1, 0], [1.15, 0.5], [0.7, 1.05], [0, 1.2]], 7, { smooth: true, ...T(0.42) }).pop();
}
const RUSTLE = [0.5, b => b.hiss(0.45, 1900, 7200, 0.3, 0, 0.3, 1.2).hit(0.18, [[380, 0.5, 0.03], [1240, 0.4, 0.02]], 5, 0.04)];
export function liveKite(m, tk, E, g, mem, K) {
  const t = Math.max(0, tk) / 60; flyKite(m, g, K, t, cl(E.wind || 0), E.az == null ? 0 : cl((E.el || 0) * 1.6)); const d = Math.hypot((E.x ?? 0) - PEG.X, (E.z ?? 0) - PEG.Z), n = Array.from({ length: SLIPS }, (_, i) => slipAt(i, t).go).reduce((a, q, i) => a + (q ? 1 << i : 0), 0);
  if (mem.n !== undefined && (n & ~mem.n) && d < 70 && !E.seam && !E.paper) sound(E, 'змей: бланк', RUSTLE, PEG.X, PEG.Z, { R: 100, lv: 0.03, rate: 0.9 + 0.25 * roll(n, 3) }); mem.n = n;
}
