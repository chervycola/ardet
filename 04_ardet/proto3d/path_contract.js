// ═══════════════════════════════════════
// ОБОРОТ ДОГОВОРА — путь «Рука», станция «Ладонь Конаи» (кольцо 6, восток). Лист в бамбуковой раме у дороги: с лица, от городка, — строки, а справа вверху, где ставят имя,
// пусто; с тыла, обратной дорогой, — чёрная правая ладонь. Рядом вал камня: договор был на камень для дороги.
//   Так и было: июль 1858 года, Джангипур, Бенгалия. Уильям Гершель (The Origin of Finger-Printing, 1916, с. 7–9) не дал подрядчику подписаться «справа вверху, как принято»
//   и прижал его руку к ОБОРОТУ листа — «чтобы напугать, чтобы и не думал отпереться». Подрядчик написал договор сам, своей рукой.
//   Это негатив пещеры под нилометром (under1.js): там рука пустая, а краска вокруг, здесь рука из краски, а вокруг пусто. Обе — правые, как и та, в которой уголёк (ember.js).
//   Живёт часом суток: солнце встаёт и луна стоит за тылом листа — утром и ночью рука проступает сквозь строки, к полудню сходит. Огня у листа нет и не будет.
// Оси формы: лицо — +z, тыл — −z; в мире лицо на запад, довёрнуто на TURN. Черновик и кадры — проба помощника 28.12; строки — вид строки, настоящих букв в них нет.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
const hh = (a, b = 0, s = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const SHEET = { W: 28, H: 38, Y0: 7, HX: 0.7, HY: 20.6, LEAN: 0.07, POLE: 18.6, TOP: 52, TURN: 12 * Math.PI / 180, BELLY: 0.9 };
const zAt = (x, y) => SHEET.BELLY * Math.cos(Math.PI * x / SHEET.W) * (0.45 + 0.55 * Math.sin(Math.PI * clamp((y - SHEET.Y0) / SHEET.H)));
const Pt = (x, y, lift) => [x, y, zAt(x, y) + lift];

// ── отпечаток правой руки ── x — вправо для того, кто смотрит на отпечаток (большой палец слева), y — вверх, ноль — впадина ладони; рост 26. Ладонь — одно пятно вокруг впадины,
// куда бумага не достала; кончики пальцев смазаны вверх, когда руку отнимали: узора кожи на них не разобрать
const RIM = [[-0.6, -8.6], [-3.0, -8.4], [-4.9, -7.0], [-6.0, -4.6], [-6.7, -2.0], [-7.0, 0.4], [-6.0, 2.0], [-5.6, 4.0], [-5.5, 6.0], [-4.6, 7.2], [-2.6, 7.7], [-0.4, 8.2], [1.8, 8.1], [3.8, 7.3], [5.5, 6.0], [6.0, 3.8], [6.0, 1.0], [6.0, -2.0], [5.5, -5.0], [4.2, -7.6], [2.0, -8.7]];
const DIP = [[-0.9, -2.9], [-1.3, -2.4], [-1.4, -1.9], [-1.9, -1.3], [-2.5, -0.6], [-2.8, 0.2], [-2.1, 0.5], [-1.8, 0.9], [-1.1, 0.8], [-0.7, 1.2], [-0.1, 1.3], [0.4, 1.7], [1.0, 1.6], [1.5, 1.7], [2.1, 1.3], [2.3, 0.8], [1.5, 0.2], [1.1, -0.7], [0.4, -1.3], [0.2, -2.2], [-0.4, -2.6]];
const FIN = [[-4.1, 7.7, -0.17, 8.3, 1.3], [-1.25, 8.5, -0.04, 9.4, 1.36], [1.75, 8.4, 0.09, 8.7, 1.28], [4.65, 7.0, 0.29, 6.7, 1.1], [-6.6, 0.3, -0.86, 7.4, 1.42]];   // указательный, средний, безымянный, мизинец, большой: основание, наклон, длина, полуширина
export const HAND = { RIM, FIN };                                                           // тот же очерк — на стекле светофора (way3_button.js)
const LINES = [[[6.1, 2.7], [4.2, 4.2], [1.6, 4.9], [-0.9, 5.3], [-2.6, 7.0]], [[-6.4, 2.9], [-4.6, 2.7], [-3.2, 1.6], [-2.4, 0.4]], [[1.9, 1.2], [3.4, 0.5], [4.8, -1.0], [5.7, -2.9]], [[-0.8, -2.5], [-1.2, -4.0], [-1.1, -6.0], [-0.4, -8.0]], [[2.2, -4.0], [3.2, -4.9], [4.1, -6.3]], [[-5.7, -1.6], [-4.2, -2.6], [-3.2, -4.2]]];   // белые складки
const closed = (P, m) => { const n = P.length, out = []; for (let k = 0; k < n; k++) { const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], d = P[(k + 2) % n]; for (let i = 0; i < m; i++) { const t = i / m, t2 = t * t, t3 = t2 * t, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); out.push([f(0), f(1)]); } } return out; };
const along = ([x, y, a]) => { const s = Math.sin(a), c = Math.cos(a); return (u, v) => [x + u * c + v * s, y - u * s + v * c]; };
const pads = () => FIN.map((F, i) => { const [, , , L, r] = F, P = along(F), W = i === 4 ? [[-0.05, 1.0], [0.18, 1.02], [0.36, 0.9], [0.5, 0.84], [0.66, 0.98], [0.82, 0.98], [0.93, 0.8]] : [[0, 0.98], [0.16, 1.03], [0.34, 0.93], [0.5, 1.0], [0.64, 0.9], [0.78, 0.98], [0.9, 0.84]], j = k => 1 + 0.07 * (hh(i, k, 31) - 0.5); return [...W.map(([t, w], k) => P(w * r * j(k), t * L)), ...W.slice().reverse().map(([t, w], k) => P(-w * r * j(k + 9), t * L))]; });
const creases = () => FIN.flatMap((F, i) => (i === 4 ? [0.52] : [0.345, 0.645]).map(t => { const [, , , L, r] = F, P = along(F), d = 0.17; return [P(-r * 1.1, t * L - d), P(r * 1.1, t * L - d + 0.12), P(r * 1.1, t * L + d + 0.12), P(-r * 1.1, t * L + d)]; }));
const smear = () => FIN.flatMap((F, i) => { const [, , , L, r] = F, P = along(F), out = [], n = 6; let u0 = -r * 0.86;
  for (let k = 0; k < n; k++) { const w = r * 1.72 / n * (0.55 + 0.9 * hh(i, k, 1)), u1 = Math.min(r * 0.86, u0 + w), top = 1 - ((u0 + u1) / 2 / r) ** 2, v1 = L * 0.9 + top * 0.75 + 1.25 * hh(i, k, 2) ** 2, lean = 0.12 * (hh(i, k, 4) - 0.5); out.push([P(u0, L * 0.82), P(u1, L * 0.82), P(u1 - 0.04 + lean, v1 - 0.35 * hh(i, k, 5)), P((u0 + u1) / 2 + lean, v1), P(u0 + 0.04 + lean, v1 - 0.3 * hh(i, k, 6))]);
    if (hh(i, k, 3) > 0.62) { const g = v1 + 0.35 + 0.5 * hh(i, k, 7), q = 0.1 + 0.1 * hh(i, k, 8), um = (u0 + u1) / 2 + lean; out.push([P(um - q, g), P(um + q, g + 0.06), P(um + q * 0.6, g + 0.5), P(um - q * 0.7, g + 0.42)]); } u0 = u1; }   // несколько пятен оторвалось
  return out; });
const specks = () => Array.from({ length: 34 }, (_, k) => { const a = hh(k, 1, 51) * Math.PI * 2, q = 0.62 + 0.3 * hh(k, 2, 51), x = -0.4 + 6.0 * q * Math.cos(a), y = -0.4 + 7.9 * q * Math.sin(a), e = 0.1 + 0.16 * hh(k, 3, 51); return [[x - e, y - e * 0.6], [x + e * 0.8, y - e], [x + e, y + e * 0.7], [x - e * 0.5, y + e]]; });   // краска легла неровно
const at = ([px, py]) => { const c = Math.cos(SHEET.LEAN), s = Math.sin(SHEET.LEAN); return [-(SHEET.HX + px * c + py * s), SHEET.HY - px * s + py * c]; };   // отпечаток → лист: x меняет знак, потому что смотрят с тыла
let HANDS = null; const hand = () => HANDS || (HANDS = { rim: closed(RIM, 2).map(at), dip: closed(DIP, 2).map(at), pads: [...pads(), ...smear()].map(r => r.map(at)), creases: creases().map(r => r.map(at)), specks: specks().map(r => r.map(at)) });
// пятно веером от середины; lift > 0 — на лице, < 0 — на тыле
function fan(m, ring, lift, ink) { let cx = 0, cy = 0, area = 0; const n = ring.length; ring.forEach((q, k) => { const b = ring[(k + 1) % n]; cx += q[0] / n; cy += q[1] / n; area += q[0] * b[1] - b[0] * q[1]; }); const c = Pt(cx, cy, lift), way = (area > 0) === (lift > 0); for (let k = 0; k < n; k++) { const a = Pt(...ring[k], lift), b = Pt(...ring[(k + 1) % n], lift); if (way) m.tri(c, a, b, ink); else m.tri(c, b, a, ink); } }
function palm(m, lift, ink) { const { rim, dip, pads: L } = hand(), n = rim.length; for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = Pt(...rim[k], lift), b = Pt(...rim[q], lift), c = Pt(...dip[q], lift), d = Pt(...dip[k], lift); if (lift > 0) { m.tri(a, b, c, ink); m.tri(a, c, d, ink); } else { m.tri(c, b, a, ink); m.tri(d, c, a, ink); } } for (const r of L) fan(m, r, lift, ink); }
const FRONT = 201, BACK = 202;

// ── стоит ── рама, шнуры, строки, чёрная ладонь на обороте
export function buildContract(m, g) {
  const { W, H, Y0, POLE, TOP, TURN } = SHEET; m.push().rotY(-Math.PI / 2 + TURN);
  palm(m, -0.3, { tone: 0.03, code: C.NIGHT, id: BACK });
  const INK = { tone: 0.05, code: C.NIGHT, id: FRONT }, bar = (x0, y, x1, yb) => m.quad(Pt(x0, y, 0.36), Pt(x1, y, 0.36), Pt(x1, yb, 0.36), Pt(x0, yb, 0.36), INK);
  const stroke = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ax = -dy / l * w, ay = dx / l * w, P = [[x0 - ax, y0 - ay], [x1 - ax, y1 - ay], [x1 + ax, y1 + ay], [x0 + ax, y0 + ay]]; let ar = 0; for (let k = 0; k < 4; k++) ar += P[k][0] * P[(k + 1) % 4][1] - P[(k + 1) % 4][0] * P[k][1]; if (ar < 0) P.reverse(); m.poly(P.map(q => Pt(q[0], q[1], 0.36)), INK); };
  // слово висит на черте, как у бенгальского письма; две верхние строки обрываются: справа вверху пусто — там должно было стоять имя
  for (let r = 0; r < 14; r++) { const y = Y0 + H - 3.2 - r * 2.55, xl = -W / 2 + 2 + 0.7 * hh(r, 1, 3), xr = r < 2 ? -0.6 - 1.4 * hh(r, 2, 3) : r === 13 ? 2.5 : W / 2 - 1.7 - 1.3 * hh(r, 4, 3);
    for (let x = xl, w = 0; x < xr - 1.2; w++) { const L = Math.min(2.2 + 3.6 * hh(r, w, 5), xr - x); bar(x, y, x + L, y + 0.26);
      for (let s = x + 0.35, q = 0; s < x + L - 0.3; q++) { const k = hh(r * 17 + w, q, 6), d = 1.0 + 0.35 * hh(r + q, w, 7);
        if (k < 0.4) stroke(s, y, s, y - d, 0.11); else if (k < 0.68) { stroke(s, y, s + 0.62, y - d * 0.62, 0.1); stroke(s + 0.62, y - d * 0.62, s + 0.05, y - d, 0.1); } else if (k < 0.88) { stroke(s + 0.5, y, s + 0.5, y - d, 0.11); stroke(s + 0.5, y - d * 0.55, s, y - d * 0.75, 0.1); } else stroke(s + 0.1, y + 0.2, s + 0.7, y + 0.95, 0.1);
        s += 0.78 + 0.4 * hh(w, q, 8); }
      x += L + 0.75 + 0.5 * hh(r, w, 9); } }
  const prof = (h0, h1, r) => { const P = [[r, h0]]; for (let y = h0 + 3.84; y < h1 - 1; y += 6.4) P.push([r * 0.97, y - 0.3], [r * 1.2, y], [r * 0.97, y + 0.3]); P.push([r * 0.86, h1]); return P; }, base = sx => { const c = Math.cos(-Math.PI / 2 + TURN), s = Math.sin(-Math.PI / 2 + TURN); return g(sx * POLE * c, -sx * POLE * s); };
  for (const sx of [-1, 1]) { m.push().move(sx * POLE, base(sx), 0).rotZ(-sx * 0.012); m.lathe(prof(-2.5, TOP - base(sx) + (sx > 0 ? 1.6 : 0), 1.05), 7, { tone: 0.3, code: 0, id: m.id(), smooth: true }); m.pop(); }
  for (const [y, r] of [[Y0 + H + 2.4, 0.8], [Y0 - 2.4, 0.75]]) { m.push().move(0, y, 0.9).rotZ(Math.PI / 2); m.lathe(prof(-POLE - 3, POLE + 3, r), 6, { tone: 0.27, code: 0, id: m.id(), smooth: true }); m.pop(); }
  const cord = (x, y, X, Y) => m.tube([Pt(x, y, 0), [X, Y, 0.4]], 0.16, 3, { tone: 0.6, code: 0, id: 203 });
  for (const sx of [-1, 1]) { cord(sx * W / 2, Y0 + H - 0.4, sx * (POLE - 0.8), Y0 + H + 1.6); cord(sx * W / 2, Y0 + 0.4, sx * (POLE - 0.8), Y0 - 1.6); cord(sx * W / 2, Y0 + H * 0.5, sx * (POLE - 0.8), Y0 + H * 0.5 + 0.6); }
  for (const x of [-7, 0, 7]) cord(x, Y0 + H, x + 0.3, Y0 + H + 1.8);
  m.pop(); return m;
}
// ── свет сквозь лист ── T — свет за тылом: рука видна с лица сквозь строки; B — свет перед лицом: с тыла лист светится вокруг руки
export function throughOf(sky) {
  if (!sky || !sky.dir) return { T: 0, B: 0 };
  const { TURN } = SHEET, d = sky.dir[0] * Math.cos(TURN) - sky.dir[2] * Math.sin(TURN), day = sky.night || sky.moon > 0 ? 0 : 1, k = day ? sky.sun / 0.75 : 0.8 * (sky.moon || 0);
  return { T: clamp(k * Math.max(0, d)), B: clamp(day * k * Math.max(0, -d)) };
}
function sheets(m, T, B) {
  const { W, H, Y0, TURN } = SHEET, FR = { tone: 0.88, code: 0, emis: 0.42 * T, id: FRONT }, BK = { tone: 0.88, code: 0, emis: 0.42 * B, id: BACK }, nx = 10, ny = 12, edge = (i, n, s) => (i === 0 || i === n ? 0.35 * (hh(i, s, 9) - 0.5) : 0);
  m.push().rotY(-Math.PI / 2 + TURN);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const p = (a, b, l) => Pt(-W / 2 + W * a / nx + edge(a, nx, b), Y0 + H * b / ny + edge(b, ny, a + 40), l); m.quad(p(i, j, 0.05), p(i + 1, j, 0.05), p(i + 1, j + 1, 0.05), p(i, j + 1, 0.05), FR); m.quad(p(i + 1, j, -0.05), p(i, j, -0.05), p(i, j + 1, -0.05), p(i + 1, j + 1, -0.05), BK); }
  for (const r of hand().creases) fan(m, r, -0.42, BK);
  for (const L of LINES) { const Q = spline(L.map(q => [q[0], q[1], 0]), 5), n = Q.length, N = k => { const w = 0.05 + 0.15 * Math.sin(Math.PI * clamp(k / (n - 1), 0.08, 0.92)), u = Q[Math.max(0, k - 1)], v = Q[Math.min(n - 1, k + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l * w, (v[0] - u[0]) / l * w]; };
    for (let k = 0; k < n - 1; k++) { const p = N(k), q = N(k + 1); fan(m, [[Q[k][0] - p[0], Q[k][1] - p[1]], [Q[k + 1][0] - q[0], Q[k + 1][1] - q[1]], [Q[k + 1][0] + q[0], Q[k + 1][1] + q[1]], [Q[k][0] + p[0], Q[k][1] + p[1]]].map(at), -0.42, BK); } }
  for (const r of hand().specks) fan(m, r, -0.4, BK);
  palm(m, 0.22, { tone: Math.min(0.44, mix(0.88, 0.5, T)), code: 0, emis: 0.03 * T, id: FRONT });                    // краска масляная — проступает и днём: растром, а на просвет почти чёрным
  m.pop();
}
// живое: оба полотна; собираются заново, только когда просвет сдвинулся (mem.m — заготовка)
export function liveContract(m, tk, E, gm, mem) { const { T, B } = throughOf(E.sky), key = Math.round(T * 40) * 100 + Math.round(B * 40); if (mem.key !== key) { mem.m = (mem.m || new Mesh()).clear(); sheets(mem.m, T, B); mem.key = key; } m.stamp(mem.m, { keep: true }); }

// ── вал камня ── насыпан ровно, под меру, вдоль дороги, с дальней от неё стороны: договор сгорит, а он останется. Окатыши — известняк, каким мостят дороги (канкар)
export function buildHeap(m, g) {
  m.push().rotY(-Math.PI / 2 + SHEET.TURN); const X0 = 24, X1 = 46, Z = 36, h = 8.6, a0 = -Math.PI / 2 + SHEET.TURN, G = (x, z) => g(x * Math.cos(a0) + z * Math.sin(a0), -x * Math.sin(a0) + z * Math.cos(a0)), b = Math.min(G(X0, -Z), G(X1, -Z), G(X0, Z), G(X1, Z)) - 0.5;
  m.taper(X0, -Z, X1, Z, b, X0 + 7, -Z + 8, X1 - 7, Z - 8, b + 0.5 + h, { tone: 0.3, code: C.GROUND, id: m.id() });
  const nut = (x, y, z, r, k) => { m.push().move(x, y, z).rotY(6 * hh(k, 4, 21)).rotX(1.2 * hh(k, 5, 21)).scale(r * (0.9 + 0.5 * hh(k, 11, 21)), r * 0.72, r * (0.8 + 0.4 * hh(k, 12, 21))); m.lathe([[0, -1], [0.92, -0.25], [0.8, 0.45], [0, 1]], 5, { tone: 0.44 + 0.22 * hh(k, 6, 21), code: 0, id: m.id() }); m.pop(); };
  for (let k = 0; k < 76; k++) { const a = hh(k, 1, 22), z = mix(-Z + 2, Z - 2, hh(k, 2, 22)), side = k % 5, top = clamp((Z - Math.abs(z)) / 8), t = side < 4 ? a : 1, x = side < 2 ? mix(X0, X0 + 7, t) : side < 4 ? mix(X1, X1 - 7, t) : mix(X0 + 7, X1 - 7, a); nut(x, b + 0.7 + h * Math.min(t, top), z, 0.9 + 0.9 * hh(k, 3, 22), k); }
  for (let k = 0; k < 16; k++) { const x = k % 2 ? mix(X0 - 7, X0 - 1, hh(k, 7, 21)) : mix(X0, X1 + 2, hh(k, 7, 21)), z = k % 2 ? mix(-Z, Z, hh(k, 8, 21)) : (k % 4 ? 1 : -1) * (Z + 4 * hh(k, 9, 21)), r = 0.6 + 0.6 * hh(k, 10, 21); nut(x, G(x, z) + r * 0.4, z, r, k + 100); }   // скатились
  m.pop(); return m;
}
const turned = P => { const a = -Math.PI / 2 + SHEET.TURN, c = Math.cos(a), s = Math.sin(a); return P.map(([x, z, r]) => [+(x * c + z * s).toFixed(1), +(-x * s + z * c).toFixed(1), r]); };
export const CONTRACT_FEET = turned([[-18.6, 0, 2.4], [18.6, 0, 2.4], ...[-14, -9.5, -5, -0.5, 4, 8.5, 13].map(x => [x, 0, 4.2])]), HEAP_FEET = turned([-27, -18, -9, 0, 9, 18, 27].map(z => [35, z, 11]));
