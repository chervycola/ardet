// ═══════════════════════════════════════
// ЗАБРОШЕННАЯ ЦЕРКОВЬ — качество вещей, волна 1 (weave/QUALITY_2027-01-02.md). Слова места — src/content/looks.js church, relooks.js:52, useActions.js church_candle:
// готический силуэт без крыши, витражи разбиты, рама рисует узоры на полу; над входом — LASCIATE OGNI SPERANZA, под ней баллончиком; алтарь, тетрадь, код на стене.
//   Что это за вещь. Машина для веса: рёбра собирают свод, столбы уводят его вниз, аркбутаны — наружу. Сводов нет, а рёбра стоят, и аркбутаны всё ещё подпирают то, чего нет.
//   Что с ней было. Крыша сгорела, своды упали, два пролёта справа выпали до пят, щипец обломан, верх пинакля лежит у крыльца. Арки к приделам и три окна за алтарём кто-то заложил:
//   чужой кладкой, с одной щелью. Метка каменотёса — одна и та же у портала и под водомётами.
//   Второе дно. Водомётов восемь. Семь старых: дракон, пёс, баран, птица, бык, вепрь, кричащий. Восьмой поставили при починке: издали монах над требником; вблизи — капюшон с верёвкой,
//   кроссовки, телефон набок, как снимают, и наведён он на того, кто поднял голову; ночью у него светло одно лицо — от экрана. Так правда делают: космонавт в Саламанке (1992), «чужой» в Пейсли (1991), ангел с телефоном в
//   Хертогенбосе (2010–2011). Вырезан он честно, той же рукой: метка под ним — та же.
//   Что она делает. Вода в желобах есть и в сушь: подошёл — с губы срывается капля. Под каждым в камне вытерта чашка, и у чашки своя нота. Обошёл церковь посолонь — фа, ми, фа, ре, за
//   алтарём тихо, ми, до, ре: первая строка «Dies irae». Под поздним камень ещё ровный — вместо ноты «тк»: он тут недавно. В дождь все восемь льют. Узор рамы ползёт по полу за солнцем.
//   Огонь (ruin_west.js). Свинец с желобов потёк, и водомёты льют его изо рта — так было в Реймсе 19 сентября 1914 года. Из восьми остался поздний; свинец прожёг под ним камень, и
//   капля его теперь отвечает той же нотой, что остальные: стал старым.
// Ничего из этого нигде не сказано.
// Оси: x — вправо, y — вверх, z — к смотрящему; начало — середина подошвы фасада. Меры — строки (×3). Чистый модуль (test/q_church.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU } from './inks.js';
import { PAINT, skin, rnd } from './ink.js';
import { setType } from './type.js';
import { handForm } from './actors.js';
import { TOWN_INK } from './townink.js';
import { cl, mix, roll, sound } from './roadkit.js';
import { AIR } from './skyair.js';

const SHADE = { tone: 0, code: C.NIGHT, emis: 0 }, CUTS = (v = 0, more) => T(0.8 + v, more), mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// плоские грани: поперёк оси — от и до; скошенная — по две точки снизу и сверху; протянутая вдоль оси
const trZ = (m, z, a, b, y, c, d, Y, o) => m.quad([a, y, z], [b, y, z], [d, Y, z], [c, Y, z], o), atZ = (m, z, a, b, y, Y, o) => trZ(m, z, a, b, y, a, b, Y, o), trX = (m, x, a, b, y, c, d, Y, o) => m.quad([x, y, a], [x, y, b], [x, Y, d], [x, Y, c], o), atX = (m, x, a, b, y, Y, o) => trX(m, x, a, b, y, a, b, Y, o);
const alongZ = (m, x, y, X, Y, a, b, o) => m.quad([x, y, a], [x, y, b], [X, Y, b], [X, Y, a], o), alongX = (m, y, z, Y, Z, a, b, o) => m.quad([a, y, z], [b, y, z], [b, Y, Z], [a, Y, Z], o), atY = (m, y, a, b, z, Z, o) => alongX(m, y, z, y, Z, a, b, o);
// W — стена нефа снаружи, IN — изнутри, D — глубина, EAVE — верх стен, SPR — пята свода, CROWN — его верх, A — стена придела, P — столб аркбутана, BAY — границы пролётов
export const CH = { W: 30.5, IN: 27.5, D: 84, T: 3, EAVE: 78, SPR: 54, CROWN: 99, A: 38.5, P: 46, BAY: [-3, -23, -43, -63, -81] };
// стрельчатая арка: полуширина проёма на высоте Y (hw — полуширина, spring — пята); выше вершины — ноль
export const lancet = (Y, hw, spring) => (Y <= spring ? hw : Math.max(0, Math.sqrt(Math.max(0, 4 * hw * hw - (Y - spring) * (Y - spring))) - hw));
// она же точками: от пяты слева через вершину до пяты справа; n — отрезков на сторону
const arch = (hw, sp, n, cx = 0) => { const P = []; for (let i = 0; i <= n; i++) { const a = Math.PI - Math.PI / 3 * i / n; P.push([cx + hw + 2 * hw * Math.cos(a), sp + 2 * hw * Math.sin(a)]); } return [...P, ...P.slice(0, -1).reverse().map(([x, y]) => [2 * cx - x, y])]; };
export const lancetPts = (hw, y0, sp, n, cx = 0) => [[cx - hw, y0], ...arch(hw, sp, n, cx), [cx + hw, y0]];

// ── ФАСАД ── рядами: у каждого ряда своя высота; края проёмов идут по дуге. Слева щипец цел, справа обломан уступами
const PORTAL = [6, 20], ROSE = [11, 68], BREAK = [[78, 30.5], [80.5, 27.4], [83, 24.6], [85.5, 19.8], [88, 15], [90.5, 10.4], [94, 6], [96, 4], [101, 2.2], [107, -1], [112, -3.6], [115, -4.6]];
const COURSE = (() => { const Y = [-3]; for (const [to, n] of [[48, 16], [78, 11], [115, 14]]) { const a = Y.at(-1), h = (to - a) / n; for (let k = 1; k <= n; k++) Y.push(k === n ? to : a + h * k + h * 0.34 * (roll(Y.length, 3) - 0.5)); } return Y; })();
const line = (P, y) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const [a, p] = P[i], [b, q] = P[i + 1]; return mix(p, q, cl((y - a) / (b - a))); };
export const gableL = y => (y <= 78 ? -30.5 : -30.5 + (y - 78) / 1.44), gableR = (y, k) => (y < 78 ? 30.5 : line(BREAK, y) + 1.4 * (roll(k, 9) - 0.5));
const holeAt = y => (y < 48 ? lancet(y, ...PORTAL) : lancet(y, ...ROSE)), BACK = [0, 6, 12, 18, 22.5, 27, 30.4, 36, 42, 48, 54, 60, 66, 71, 76.4, 82, 87.1, 93, 99, 105, 110, 115];
function facade(m) {
  const Z = -CH.T;
  COURSE.slice(0, -1).forEach((y0, k) => { const y1 = COURSE[k + 1], r = gableR((y0 + y1) / 2, k), h0 = holeAt(y0 + 1e-3), h1 = holeAt(y1 - 1e-3), ink = T(0.63 + (hh(k, 7, 3) - 0.5) * 0.03, { id: k % 120 + 2 });
    const S = h0 > 0.01 ? [[gableL(y0), -h0, gableL(y1), -h1], [h0, r, h1, r]] : [[gableL(y0), r, gableL(y1), r]];
    for (const [a, b, c, d] of S) trZ(m, 0, a, b, y0, c, d, y1, ink);
    if (h0 > 0.01) for (const s of [-1, 1]) alongZ(m, s * h0, y0, s * h1, y1, 0, Z, T(0.34));
    if (y0 > 77) { atX(m, r, 0, Z, y0, y1, CUTS()); const q = k + 2 < COURSE.length ? gableR((y1 + COURSE[k + 2]) / 2, k + 1) : gableL(y1); if (q < r) atY(m, y1, q, r, 0, Z, CUTS(0.08)); } });
  // изнанка — рядами покрупнее
  for (let k = 0; k < 21; k++) { const y = BACK[k], e = BACK[k + 1], r = gableR((y + e) / 2, k), o = T(0.4, { id: k % 2 ? 130 : 131 }), a = holeAt(y + 1e-3), b = holeAt(e - 1e-3); if (a > 0.01 || b > 0.01) { trZ(m, Z, -a, gableL(y), y, -b, gableL(e), e, o); trZ(m, Z, r, a, y, r, b, e, o); } else trZ(m, Z, r, gableL(y), y, r, gableL(e), e, o); }
  // покров щипца слева, краббы
  { const a = [-31.6, 77.2], b = [-5, 115.6], d = unit([b[0] - a[0], b[1] - a[1]]), n = [-d[1], d[0]], P = (q, t, z) => [q[0] + n[0] * t, q[1] + n[1] * t, z]; m.quad(P(a, -0.4, 1), P(b, -0.4, 1), P(b, 1, 1), P(a, 1, 1), T(0.6)); m.quad(P(a, 1, 1), P(b, 1, 1), P(b, 1, -4), P(a, 1, -4), T(0.66)); m.quad(P(b, -0.4, 1), P(b, -0.4, -4), P(b, 1, -4), P(b, 1, 1), CUTS()); m.quad(P(a, -0.4, -4), P(b, -0.4, -4), P(b, -0.4, 1), P(a, -0.4, 1), T(0.3));
    for (let i = 0; i < 7; i++) { const q = [mix(a[0], b[0], (i + 0.5) / 7), mix(a[1], b[1], (i + 0.5) / 7)], o = T(0.6, { id: m.id() }), A = P(q, 1, 0.3), B = P(q, 1, -1.3), H = [q[0] + n[0] * 3 - d[0] * 0.6, q[1] + n[1] * 3 - d[1] * 0.6, -0.5], c = [d[0] * 1.5, d[1] * 1.5, 0]; for (const [u, v] of [[A, A.map((w, j) => w + c[j])], [A.map((w, j) => w + c[j]), B.map((w, j) => w + c[j])], [B, A]]) m.tri(u, v, H, o); } }
}
// ── ПОРТАЛ ── три архивольта уступами наружу: сечение — [полуширина, вынос]
function splay(m, hw, sp, y0, S, n, ink) { const L = S.map(([d]) => lancetPts(hw + d, y0, sp, n)); return m.loft(L[0].map((_, i) => S.map(([, z], j) => [L[j][i][0], L[j][i][1], z])), { open: true, ...ink }); }
function portal(m) {
  for (let i = 0; i < 3; i++) { const h = 0.1 + i * 1.7, z = -0.9 + i * 0.75; splay(m, 6, 20, 0, [[h, z - 0.5], [h + 0.15, z + 0.45], [h + 0.85, z + 0.8], [h + 1.45, z + 0.3]], 5, { ...T(0.56 - i * 0.03), id: m.id() }); for (const s of [-1, 1]) { const x = s * (6 + h + 0.72); m.taper(x - 0.8, z - 0.6, x + 0.8, z + 1, 18.6, x - 1.05, z - 0.7, x + 1.05, z + 1.25, 20.2, { ...T(0.64), skip: 'bu' }); } }
  splay(m, 6, 20, 0, [[4.9, 1.1], [5, 0.95], [5.6, 0.9], [5.7, 0]], 5, T(0.44)); alongX(m, 0, -3, 0.3, -0.4, -6, 6, T(0.5)); m.box(-12.4, -2, 0, 12.4, 0.5, 3.4, { ...T(0.5), skip: 'db' });
}
// ── БОЛЬШОЕ ОКНО ── стёкол нет, переплёт цел: два ланцета, над ними круг с четырёхлистником; железные прутья
function rose(m) {
  const z = -1.5, bar = (P, w, o) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], d = unit([b[0] - a[0], b[1] - a[1]]), nx = -d[1] * w, ny = d[0] * w; m.quad([a[0] - nx, a[1] - ny, z + 0.5], [b[0] - nx, b[1] - ny, z + 0.5], [b[0] + nx, b[1] + ny, z + 0.5], [a[0] + nx, a[1] + ny, z + 0.5], o); m.quad([a[0] - nx, a[1] - ny, z - 0.5], [b[0] - nx, b[1] - ny, z - 0.5], [b[0] - nx, b[1] - ny, z + 0.5], [a[0] - nx, a[1] - ny, z + 0.5], { ...o, tone: o.tone * 0.6 }); if (w > 0.3) m.quad([a[0] + nx, a[1] + ny, z - 0.5], [b[0] + nx, b[1] + ny, z - 0.5], [b[0] - nx, b[1] - ny, z - 0.5], [a[0] - nx, a[1] - ny, z - 0.5], o); } }, O = T(0.68, { id: m.id() });
  splay(m, 11, 68, 48, [[0, -1.2], [0.2, 0.2], [0.9, 0.7], [1.5, 0.05]], 6, T(0.6)); m.box(-12.6, 46.6, 0, 12.6, 48, 1.3, { ...T(0.6), skip: 'b' }); atY(m, 48, -11, 11, -3, 0, T(0.5));
  bar([[0, 48], [0, 73.6]], 0.55, O); for (const c of [-5.5, 5.5]) bar(arch(5.2, 62, 5, c), 0.42, O); const ring = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); bar(ring(0, 78, 4.5, 0, TAU, 12), 0.42, O); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; bar(ring(Math.cos(a) * 1.9, 78 + Math.sin(a) * 1.9, 1.95, a - 2, a + 2, 4), 0.24, O); }
  const iron = T(0.16, { id: m.id() }); for (const y of [52.6, 57.2, 61.8]) for (const s of [-1, 1]) atZ(m, z, s * 0.5, s * 11, y - 0.12, y + 0.12, iron);
}

// ── КОНТРФОРС ФАСАДА ── три яруса с водосливами; слева — пинакль с краббами, справа — слом. На первом водосливе — водомёт
export const TIERS = [[0, 30, 6], [30, 58, 5], [58, 92, 4]];
// mass — одной краской, top — докуда стоит: [[x0, x1, z0, z1, верх], …] (развалина)
export function corner(m, s, { broken = s > 0, mass = null, top = [[-4, 0.6, -6, 0.4, 95.4], [0.6, 4, -6, -1, 90.6], [-4, -0.6, 0.4, 6, 87.4], [-0.6, 4, -1, 6, 82.6]], cut = null } = {}) {
  const low = broken ? Math.min(...top.map(q => q[4])) - 0.8 : 1e9;
  const X = s * 45, ink = (k, v) => (mass ? mass : T((s < 0 ? 0.62 : 0.58) + v, { id: 140 + k % 40 }));
  TIERS.forEach(([y0, y1, w], t) => { const d = w + 2, n = mass ? 1 : 6, a = t ? y0 + 1.6 : y0 - 3; y1 = Math.min(y1, low); if (y1 <= a) return; for (let k = 0; k < n; k++) { const u = mix(a, y1, k / n), v = mix(a, y1, (k + 1) / n); m.box(X - w, u, -d, X + w, v, d, { ...ink(t * 7 + k, (hh(k, t, s + 9) - 0.5) * 0.03), skip: 'ud' }); }
    if (t) m.taper(X - w - 1.4, -d - 1.4, X + w + 1.4, d + 1.4, y0 - 0.2, X - w, -d, X + w, d, y0 + 1.7, { ...T(0.62), skip: 'd' }); });
  // слепые ниши: на лице — второго и третьего ярусов, сбоку — внизу
  const niche = (hw, y0, sp, at) => { const P = lancetPts(hw, y0, sp, 3), Q = lancetPts(hw + 0.55, y0 - 0.3, sp, 3); m.poly(P.map(p => at(...p, 0)), { ...SHADE, id: m.id() }); for (let i = 0; i + 1 < P.length; i++) m.quad(at(...P[i], 0.02), at(...P[i + 1], 0.02), at(...Q[i + 1], 0.35), at(...Q[i], 0.35), T(mass ? 0.5 : 0.64, { id: 181 })); };
  for (const [hw, y0, sp, z] of [[2.2, 35, 47, 7.06], [1.7, 63, 78, 6.06]]) if (sp + 3 < low) niche(hw, y0, sp, (u, y, n) => [X + u, y, z + n]); niche(2.6, 11, 21, (u, y, n) => [X + s * (6.06 + n), y, -s * u]); { const a = X + s * 6, b = a + s * 1.7; m.taper(Math.min(a, b), -1.1, Math.max(a, b), 1.1, 9.4, Math.min(a, b + s * 0.3), -1.9, Math.max(a, b + s * 0.3), 1.9, 11, { ...T(mass ? 0.5 : 0.66), skip: s > 0 ? 'l' : 'r' }); }        // святой ушёл, выступ остался
  if (!broken) { m.taper(X - 4.6, -6.6, X + 4.6, 6.6, 91.6, X - 3.4, -3.6, X + 3.4, 3.6, 94.4, { ...T(0.62), skip: 'd' }); m.taper(X - 3.2, -3.2, X + 3.2, 3.2, 94, X - 0.15, -0.15, X + 0.15, 0.15, 117.4, { ...T(0.52), skip: 'd' }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.taper(X + a * 3.1 - 1, b * 5 - 1, X + a * 3.1 + 1, b * 5 + 1, 92, X + a * 3.1, b * 5, X + a * 3.1, b * 5, 102, { ...T(0.5), skip: 'du' }); for (let i = 0; i < 4; i++) { const y = 97.4 + i * 4.6, w = (117.4 - y) / 23.4 * 3.1, x = X + a * w, z = b * w; m.tri([x - a * 0.2, y - 0.6, z + b * 0.5], [x + a * 0.5, y - 0.6, z - b * 0.2], [x + a * 1, y + 1.1, z + b * 1], T(0.64)); } } m.taper(X - 0.9, -0.9, X + 0.9, 0.9, 117.6, X - 0.2, -0.2, X + 0.2, 0.2, 119, T(0.62)); }
  else for (const [x0, x1, z0, z1, h] of top) { const y = low; m.box(X + x0, y, z0, X + x1, h, z1, { ...ink(3, 0), skip: 'ud' }); m.quad([X + x0, h, z1], [X + x1, h - 0.7, z1], [X + x1, h - 0.7, z0], [X + x0, h, z0], cut || CUTS(0.05)); }
}

// ── БОКА ── придел с заложенными окнами, столбы, аркбутаны; над ними — стена нефа со сквозными окнами
const WIN = [3.6, 58, 69];                                        // окно верхнего света: полуширина, низ, пята
export const GONE = { 1: [1, 2], '-1': [] }, sideOpen = (s, z, y) => { for (let b = 0; b < 4; b++) { const c = (CH.BAY[b] + CH.BAY[b + 1]) / 2; if (y > WIN[1] && Math.abs(z - c) < (GONE[s].includes(b) ? 8 : lancet(y, WIN[0], WIN[2]))) return true; } return false; };
const PIERS = [-23, -43, -63, -81.4];
function flank(m, s) {
  const A = s * CH.A, W = s * CH.W, I = s * CH.IN, v = s < 0 ? 0.04 : -0.03, at = (x, y, z) => [x, y, z], Q = (x, z0, z1, y0, y1, o) => m.quad(at(x, y0, z0), at(x, y0, z1), at(x, y1, z1), at(x, y1, z0), o);
  // придел: стена рядами, лицо, скат
  const R = [-3.4, 4.4, 9.6, 15.2, 20.6, 26.4, 31.6, 37.2, 42.6, 48, 50]; for (let k = 0; k + 1 < R.length; k++) { const o = T(0.54 + v + (hh(k, 5, s + 4) - 0.5) * 0.03, { id: 190 + k }); Q(A, 0, -84, R[k], R[k + 1], o); atZ(m, 0, W, A, R[k], R[k + 1], { ...o, tone: 0.2 }); atZ(m, -84, W, A, R[k], R[k + 1], o); }
  m.tri([W, 50, 0], [A, 50, 0], [W, 57, 0], T(0.2)); m.tri([W, 50, -84], [A, 50, -84], [W, 57, -84], T(0.5 + v)); for (let b = 0; b < 4; b++) { const z0 = b ? CH.BAY[b] : 0, z1 = b < 3 ? CH.BAY[b + 1] : -84; alongZ(m, A + s * 0.9, 49.6, W, 57, z0, z1, T(0.36 + 0.05 * (b % 2))); }
  for (let b = 0; b < 4; b++) { const c = (CH.BAY[b] + CH.BAY[b + 1]) / 2 - (b === 0 ? 2 : 0), P = lancetPts(4.4, 12, 31, 4), Z = lancetPts(5.1, 11.4, 31, 4); m.poly(P.map(([x, y]) => [A + s * 0.04, y, c + x]), { ...T(0.2), id: m.id() }); const o = T(0.6, { id: m.id() }); for (let i = 0; i + 1 < P.length; i++) m.quad([A + s * 0.06, P[i][1], c + P[i][0]], [A + s * 0.06, P[i + 1][1], c + P[i + 1][0]], [A + s * 0.5, Z[i + 1][1], c + Z[i + 1][0]], [A + s * 0.5, Z[i][1], c + Z[i][0]], o); atX(m, A + s * 0.3, c - 0.4, c + 0.4, 12, 37.6, o); }
  // столбы и аркбутаны
  for (const z of PIERS) { const fly = z > -80, w = 2.5, X = s * CH.P, X2 = s * 44; let k = 0; const row = (x, y0, y1, hw) => { const o = T(0.58 + v + (k % 2 ? -0.02 : 0), { id: 205 + k++ }); atX(m, x, z - hw, z + hw, y0, y1, o); for (const e of [-1, 1]) atZ(m, z + e * hw, A, x, y0, y1, o); };
    for (const [a, b] of [[-3.4, 6], [6, 13], [13, 20], [20, 27], [27, 33]]) row(X, a, b, w); m.quad([X + s * 0.5, 32.8, z - w - 0.5], [X + s * 0.5, 32.8, z + w + 0.5], [X2, 36.4, z + w], [X2, 36.4, z - w], T(0.64)); for (const e of [-1, 1]) m.tri([X, 33, z + e * w], [X2, 36.4, z + e * w], [A, 33, z + e * w], T(0.5 + v)); for (const [a, b] of [[33, 41], [41, 49], [49, 57]]) row(X2, a, b, w);
    const x0 = Math.min(s * 39, X2 + s * 0.6), x1 = Math.max(s * 39, X2 + s * 0.6), cx = (x0 + x1) / 2; m.taper(x0, z - w - 0.6, x1, z + w + 0.6, 57, cx - 1.9, z - 1.9, cx + 1.9, z + 1.9, 60.4, { ...T(0.62), skip: 'd' }); m.taper(cx - 1.8, z - 1.8, cx + 1.8, z + 1.8, 60, cx - 0.1, z - 0.1, cx + 0.1, z + 0.1, fly ? 74 - 3 * roll(k, z) : 70, { ...T(0.5), skip: 'd' });
    if (!fly) continue; const B = [], n = 4; for (let i = 0; i <= n; i++) { const u = i / n; B.push([mix(s * 39.6, W, u), 51 + 15.6 * Math.sin(u * Math.PI / 2) ** 0.9]); } const top = u => [mix(s * 41, W, u), mix(57.4, 72.6, u)], o = T(0.58, { id: 220 }); for (let i = 0; i < n; i++) { const [a, b] = [B[i], B[i + 1]], [p, q] = [top(i / n), top((i + 1) / n)]; for (const e of [-1, 1]) m.quad([a[0], a[1], z + e * 1.2], [b[0], b[1], z + e * 1.2], [q[0], q[1], z + e * 1.2], [p[0], p[1], z + e * 1.2], o); alongZ(m, a[0], a[1], b[0], b[1], z - 1.2, z + 1.2, T(0.3)); } { const [p, q] = [top(0), top(1)]; alongZ(m, p[0], p[1], q[0], q[1], z - 1.2, z + 1.2, T(0.66)); }
  }
  // стена нефа: низ виден только изнутри; верх — с окнами, насквозь. Кромка неровная: кое-где ряд осыпался
  for (let y = 0, k = 0; y < 57; y += 5.7, k++) Q(I, CH.BAY[4], CH.BAY[0], y, y + 5.7, T(0.46 - v + (hh(k, 2, s + 6) - 0.5) * 0.05, { id: 230 + k % 2 }));
  for (let b = 0; b < 4; b++) { if (GONE[s].includes(b)) { stump(m, s, b, W, I, v); continue; } const z0 = b ? CH.BAY[b] : -3, z1 = CH.BAY[b + 1], c = (CH.BAY[b] + CH.BAY[b + 1]) / 2, H = [57, 61.4, 65.8, 70, 74, 78 - (s > 0 ? [0, 4, 0, 2] : [0, 0, 3, 0])[b]]; for (let k = 0; k < 5; k++) { const [a, e] = [H[k], H[k + 1]]; if (e - a < 0.3) continue; const h0 = a < WIN[1] ? 0 : lancet(a, WIN[0], WIN[2]), h1 = lancet(e, WIN[0], WIN[2]), g0 = k ? h0 : WIN[0], o = T(0.56 + v, { id: 234 + k }), oi = T(0.5 - v, { id: 234 + k });
      for (const [x, q] of [[W, o], [I, oi]]) if (h1 > 0 || h0 > 0) { trX(m, x, z1, c - g0, a, z1, c - h1, e, q); trX(m, x, c + g0, z0, a, c + h1, z0, e, q); } else atX(m, x, z1, z0, a, e, q); if (h0 > 0 || h1 > 0) for (const e2 of [-1, 1]) alongX(m, a, c + e2 * g0, e, c + e2 * h1, W, I, T(0.3)); } const t = H[5]; alongZ(m, W, t, I, t, z1, z0, CUTS(-0.08)); }
}
// пролёт без стены: от неё — рваный низ да узкие устои, на которых держатся рёбра
function stump(m, s, b, W, I, v) {
  const z0 = CH.BAY[b], z1 = CH.BAY[b + 1], o = T(0.56 + v, { id: m.id() }), oi = T(0.5 - v, { id: m.id() }), N = 7, top = i => 58 + [5.4, 3.2, 1, 2.2, 0.4, 2.8, 6][(i * 3 + b) % 7] * (i === 0 || i === N - 1 ? 1.6 : 1), box = (a, e, y0, y1) => { atX(m, W, e, a, y0, y1, o); atX(m, I, e, a, y0, y1, oi); };
  for (let i = 0; i < N; i++) { const a = mix(z0 - 2, z1 + 2, i / N), e = mix(z0 - 2, z1 + 2, (i + 1) / N), t = top(i); box(a, e, 57, t); alongZ(m, W, t, I, t, e, a, CUTS(0.05)); const q = i ? top(i - 1) : 78; atZ(m, a, W, I, Math.min(q, t), Math.max(q, t), CUTS(i ? 0 : -0.3)); } atZ(m, z1 + 2, W, I, top(N - 1), 78, CUTS(-0.3));
  for (const [a, e] of [[z0, z0 - 2], [z1 + 2, z1]]) { box(a, e, 57, 78); alongZ(m, W, 78, I, 78, e, a, CUTS(-0.08)); }
}
// ── ДАЛЬНЯЯ СТЕНА ── три ланцета заложены, в среднем оставили щель
function chevet(m) {
  const Z = [-84, -81], R = [-3.4, 5.5, 11.2, 16.6, 22, 30, 35.6, 41, 46.6, 52, 57.6, 63, 68.4]; for (let k = 0; k + 1 < R.length; k++) { const slit = R[k] === 22, W = CH.W, e = Math.min(R[k + 1], 66 + 4 * roll(k, 8)); for (const [z, t] of [[Z[0], 0.42], [Z[1], 0.4]]) { const o = T(t + 0.16, { id: 240 + k % 8 }); for (const [a, b] of slit ? [[-W, -1], [1, W]] : [[-W, W]]) atZ(m, z, a, b, R[k], e, o); } if (slit) for (const s of [-1, 1]) atX(m, s, Z[0], Z[1], 22, 30, T(0.6)); if (k === R.length - 2) atY(m, e, -W, W, Z[1], Z[0], CUTS(-0.06)); }
  for (const [z, d] of [[Z[0], -1], [Z[1], 1]]) for (const [cx, hw, sp] of [[-15, 4.6, 44], [0, 5.4, 50], [15, 4.6, 44]]) { const P = lancetPts(hw, 15, sp, 4, cx), Q = lancetPts(hw + 0.8, 14.2, sp, 4, cx), o = T(0.6, { id: m.id() }); for (let i = 0; i + 1 < P.length; i++) m.quad([P[i][0], P[i][1], z + d * 0.05], [P[i + 1][0], P[i + 1][1], z + d * 0.05], [Q[i + 1][0], Q[i + 1][1], z + d * 0.6], [Q[i][0], Q[i][1], z + d * 0.6], o); }
}
// ── НЕРВЮРЫ ── сводов нет, рёбра стоят: у фасада обломаны у пят, дальше — на небе. Стволы от пола до пяты
const ribAt = (x0, z0, x1, z1, u) => { const t = u * 2 - 1, half = Math.hypot(x1 - x0, z1 - z0) / 2, rise = CH.CROWN - CH.SPR, R = (rise * rise + half * half) / (2 * half), a = Math.abs(t) * half; return [mix(x0, x1, u), CH.SPR + Math.sqrt(Math.max(0, R * R - (a + R - half) ** 2)), mix(z0, z1, u)]; };
export function ribs(m) {
  const I = CH.IN - 0.6, B = CH.BAY, rib = (a, b, u0, u1, r, n) => { const P = Array.from({ length: n + 1 }, (_, i) => ribAt(...a, ...b, mix(u0, u1, i / n))); m.tube(P, r, 3, { ...T(0.64), cap: true }); for (const [u, q] of [[u0, P[0]], [u1, P[n]]]) if (u > 0.001 && u < 0.999) m.push().move(...q).lathe([[0, -r * 1.2], [r * 1.25, 0], [0, r * 1.2]], 3, { ...CUTS(0.1), id: m.id() }).pop(); };
  for (const [i, L] of [[1, [[0, 0.3], [0.82, 1]]], [2, [[0, 1]]], [3, [[0, 1]]]]) for (const [a, b] of L) rib([-I, B[i]], [I, B[i]], a, b, 1, b - a > 0.9 ? 9 : 3);
  const D = [[[0, 0.16], [0.9, 1]], [[0, 1]], [[0, 1]], [[0, 1]]], E = [[[0, 0.1], [0.78, 1]], [[0, 1]], [[0, 0.62]], [[0, 1]]]; for (let b = 0; b < 4; b++) for (const [L, z0, z1] of [[D[b], B[b], B[b + 1]], [E[b], B[b + 1], B[b]]]) for (const [u, v] of L) rib([-I, z0], [I, z1], u, v, 0.78, v - u > 0.9 ? 9 : v - u > 0.5 ? 6 : 2);
  for (const b of [1, 2, 3]) m.push().move(0, CH.CROWN - 0.4, (B[b] + B[b + 1]) / 2).lathe([[1.1, -1.8], [1.8, -0.4], [0.5, 1.2]], 7, { ...T(0.66), cap: 'd', id: m.id() }).pop();
  for (const s of [-1, 1]) for (const z of B) { const x = s * (CH.IN - 0.5); m.tube([[x, 0, z], [x, CH.SPR - 2.4, z]], 0.95, 5, T(0.6)); m.taper(x - 0.9, z - 0.9, x + 0.9, z + 0.9, CH.SPR - 2.8, x - 1.8, z - 1.8, x + 1.8, z + 1.8, CH.SPR + 0.4, { ...T(0.68), skip: 'u' }); }
}

// ── ВОДОМЁТЫ ── восемь. Семь старых: вытянулись от стены, вцепились в камень, жёлоб по спине, вода изо рта. Восьмой — поздний: в капюшоне, рот открыт, смотрит в телефон
// в своих осях: z — от стены, y — вверх, ноль — где вышел из камня; рот — MOUTH
export const SPOUTS = [
  { kind: 'dragon', at: [-45, 31.4, 7.6], yaw: 0 }, { kind: 'dog', at: [-44.3, 53.6, -23], yaw: -1 }, { kind: 'ram', at: [-44.3, 53.6, -43], yaw: -1 }, { kind: 'bird', at: [-44.3, 53.6, -63], yaw: -1 },
  { kind: 'ox', at: [44.3, 53.6, -63], yaw: 1 }, { kind: 'boar', at: [44.3, 53.6, -43], yaw: 1 }, { kind: 'crier', at: [44.3, 53.6, -23], yaw: 1 }, { kind: 'phone', at: [45, 31.4, 7.6], yaw: 0 },
];
export const MOUTH = [0, 1.15, 7.1];
const pair = f => { f(-1); f(1); };
export function beast(m, kind) {
  const o = T(0.58), id = m.id(), H = { ...o, id: m.id() }, F = T(0.66); if (kind === 'phone') return late(m);
  m.sweep([[0, -0.7, -1.2], [0, -0.1, 1.6], [0, 0.7, 3.7], [0, 1.1, 5]], u => [1.35 - 0.6 * u, 1.3 - 0.5 * u], 6, { ...o, id }); pair(s => m.tube([[s * 0.9, 0, 2.4], [s * 1.7, -0.9, 1.5], [s * 1.25, -1.9, 0.2]], u => 0.5 - 0.14 * u, 4, { ...F, id: m.id() }));
  m.push().move(0, 1.15, 5);
  // череп, пасть открыта: верхняя челюсть, нижняя, темнота между ними
  const jaws = (w, L, h, lo = 1) => { m.sweep([[0, 0.1, -0.5], [0, 0.5, 0.3], [0, 0.5, L * 0.55], [0, 0.35, L]], u => [w * (1 - 0.45 * u), h * (1 - 0.5 * u)], 6, { ...H, cap: 'b' }); m.taper(-w * 0.75, -0.3, w * 0.75, 0.9, -0.9, -w * 0.6, 0, w * 0.6, 0.9, -0.3, { ...H, skip: 'u' }); m.poly([[-w * 0.6, -0.35, 0.6], [w * 0.6, -0.35, 0.6], [w * 0.42, -0.75 * lo, L * 0.86], [-w * 0.42, -0.75 * lo, L * 0.86]], { ...F, id: m.id() }); m.poly([[-w * 0.6, -0.72, 0.6], [-w * 0.42, -1.05 * lo, L * 0.86], [w * 0.42, -1.05 * lo, L * 0.86], [w * 0.6, -0.72, 0.6]].reverse(), H); atZ(m, L * 0.86, -w * 0.42, w * 0.42, -1.05 * lo, -0.75 * lo, F); m.poly([[-w * 0.5, 0.1, 0.9], [w * 0.5, 0.1, 0.9], [w * 0.5, -0.4, 0.5], [-w * 0.5, -0.4, 0.5]], { ...SHADE, id: m.id() }); };
  const leaf = (a, b, c, k = F) => m.tri(a, b, c, { ...k, id: m.id() }), tube = (P, r, k = F) => m.tube(P, u => r * (1 - 0.7 * u), 3, { ...k, id: m.id() });
  if (kind === 'dragon') { jaws(0.85, 2.6, 0.72); pair(s => { tube([[s * 0.5, 0.9, 0], [s * 0.9, 1.7, -0.9], [s * 0.7, 2.3, -2]], 0.26); const A = [s * 0.9, 0.3, -2.4], T1 = [s * 3.4, 2.9, -3.2], B = [s * 5.4, 1.4, -4.4], D = [s * 4, -0.4, -4.4], E = [s * 2.1, -1, -4.2]; for (const [a, b] of [[T1, B], [B, D], [D, E]]) leaf(A, a, b, T(0.5)); tube([A, T1, B], 0.3); }); }
  if (kind === 'dog') { jaws(0.8, 2, 0.75); pair(s => { leaf([s * 0.5, 1, 0], [s * 0.95, 0.8, -0.3], [s * 1.25, -0.3, 0.3]); leaf([s * 0.5, 1, 0], [s * 1.25, -0.3, 0.3], [s * 0.7, 0.4, 0.5]); }); }
  if (kind === 'ram') { jaws(0.72, 2.1, 0.78); pair(s => tube([[s * 0.4, 1.1, -0.2], [s * 1.3, 1.5, -0.9], [s * 1.9, 0.6, -1.1], [s * 1.7, -0.3, -0.3], [s * 1.5, 0.2, 0.5]], 0.44)); }
  if (kind === 'bird') { m.sweep([[0, 0, -0.5], [0, 0.5, 0.2], [0, 0.4, 1]], [0.8, 0.85], 6, H); for (const [y, t] of [[0.45, 0.5], [-0.1, -0.55]]) { const a = [-0.5, y, 0.9], b = [0.5, y, 0.9], c = [0, y + t, 0.9], d = [0, y + t * 0.1 - 0.1, 3]; m.tri(a, b, d, F); m.tri(b, c, d, F); m.tri(c, a, d, F); } pair(s => { for (let i = 0; i < 3; i++) leaf([s * 0.9, 0.1 - i * 0.1, -3.4 + i * 0.3], [s * (2.6 - i * 0.4), 0.6 - i * 0.9, -4.8], [s * 0.9, -0.6 - i * 0.4, -3.6]); }); }
  if (kind === 'ox') { jaws(0.95, 1.9, 0.82, 0.9); pair(s => { tube([[s * 0.6, 1.1, 0], [s * 1.9, 1.3, 0.1], [s * 2.3, 2.3, 0.5]], 0.36); leaf([s * 0.7, 0.7, 0], [s * 1.8, 0.5, -0.3], [s * 0.8, 0.1, 0.2]); }); }
  if (kind === 'boar') { jaws(0.72, 2.3, 0.7); m.push().move(0, 0.35, 2.3).rotX(Math.PI / 2).lathe([[0.46, 0], [0.5, 0.35]], 6, { cap: 'u', ...F }).pop(); pair(s => { tube([[s * 0.5, -0.5, 1.7], [s * 0.75, 0.2, 2], [s * 0.6, 0.7, 1.9]], 0.16, T(0.8)); leaf([s * 0.3, 1.1, 0], [s * 0.9, 1, -0.1], [s * 0.9, 2, 0.4]); }); }
  if (kind === 'crier') { m.sweep([[0, 0, -0.4], [0, 0.45, 0.2], [0, 0.4, 1.1], [0, 0.1, 1.7]], u => [1 - 0.3 * u, 1.15 - 0.3 * u], 7, { ...H, cap: 'b' }); m.poly(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return [Math.sin(a) * 0.42, -0.05 + Math.cos(a) * 0.55, 1.8]; }), { ...SHADE, id: m.id() }); pair(s => { tube([[s * 1.4, -1.6, -1.8], [s * 1.9, -0.8, 0.4], [s * 0.55, -0.1, 1.8]], 0.42); leaf([s * 0.25, 0.75, 1.55], [s * 0.6, 0.9, 1.3], [s * 0.45, 0.6, 1.5], T(0.2)); }); }
  m.pop();
}
// поздний: присел на водосливе, высунулся. Издали — монах над требником; вблизи — капюшон с верёвкой, кроссовки, в руках телефон. Держит низко, у колен, и смотрит в него: снизу видна чёрная спинка со
// светлой каймой и одним глазком, а над ней — лицо, которому светит экран. Спинка наведена на того, кто поднял голову
const PHONE = [0, -1.9, 5.2], GLOW = 0.62, HEAD = [0, 1.9, 5.15], NOD = 0.62;      // HEAD, NOD — голова и на сколько опущена
function late(m) {
  const o = T(0.72), W = T(0.66), R = m.id(); m.sweep([[0, -1.1, -0.9], [0, -0.5, 0.9], [0, 0.5, 2.6], [0, 1.25, 4], [0, 1.5, 4.7]], u => [1.5 - 0.25 * Math.abs(u - 0.6) - 0.3 * u * u, 1.1 - 0.25 * u], 7, { ...o, id: R });
  // голова наклонена, капюшон раскрыт вперёд; в нём лицо — нос, скулы, открытый рот
  m.push().move(...HEAD).rotX(NOD); const ring = (rx, ry, z, y = 0) => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return [Math.sin(a) * rx, y + Math.cos(a) * ry * (Math.cos(a) > 0.9 ? 1.08 : 1), z]; }); m.loft([ring(0.5, 0.5, -1.05, -0.1), ring(1.02, 1.05, -0.5), ring(1.12, 1.24, 0.3), ring(0.98, 1.2, 1), ring(0.8, 1, 0.86)], { ...o, tone: 0.66, id: m.id(), cap: 'a' }); m.poly(ring(0.8, 1, 0.5), { ...SHADE, id: m.id() });
  // лицо светлое целиком, одним номером: линий внутри нет, черты — тенью. Глаза опущены в экран, нос освещён с одной стороны, рот открыт. k — ряды снизу вверх: высота, полуширина, вынос; at — точка на нём
  const F = { ...T(0.8, { emis: GLOW }), id: m.id() }, D = { ...SHADE, id: m.id() }, k = [[-0.8, 0.5, 0.45], [-0.3, 0.56, 0.72], [0.2, 0.58, 0.86], [0.55, 0.5, 0.8]], at = (x, y) => { const j = y < -0.3 ? 0 : y < 0.2 ? 1 : 2, u = (y - k[j][0]) / (k[j + 1][0] - k[j][0]), w = mix(k[j][1], k[j + 1][1], u), z = mix(k[j][2], k[j + 1][2], u); return [x, y, 0.38 + (z - 0.35) * (1 - (x / w) ** 2 * 0.8)]; };
  m.loft(k.map(([y, w, z]) => [-1, -0.5, 0, 0.5, 1].map(u => [u * w, y, 0.35 + (z - 0.35) * (1 - u * u * 0.8)])), { ...F, open: true }); const TIP = [0, -0.1, 1.12], TOP = [0, 0.32, 0.9]; m.tri([-0.14, -0.14, 0.84], TIP, TOP, F); m.tri([0.14, -0.14, 0.84], TOP, TIP, D); m.tri([-0.14, -0.14, 0.84], [0.14, -0.14, 0.84], TIP, D);
  pair(s => m.poly([at(s * 0.18, 0.1), at(s * 0.44, 0.04), at(s * 0.46, 0.16), at(s * 0.2, 0.24)], D)); m.poly(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return [Math.sin(a) * 0.2, -0.5 + Math.cos(a) * 0.24, 0.86]; }), D); m.pop();
  pair(s => { const sh = [s * 1.15, 0.9, 3.7], el = [s * 1.95, -0.75, 3.55], wr = [s * 1.12, -2.06, 4.92]; m.sweep([sh, el, mix3(el, wr, 0.9)], u => 0.62 - 0.14 * u, 6, { ...o, id: m.id() }); handForm(m, wr, unit([-s * 0.1, 0.48, 0.88]), unit([-s, -0.3, 0.16]), s, 0.5, W, 0.36, false);
    const kn = [s * 1.5, -0.9, 2.6], ft = [s * 1.15, -2, 0.9]; m.sweep([[s * 0.8, -0.7, 0], kn, mix3(kn, ft, 0.85)], u => 0.72 - 0.24 * u, 6, { ...W, id: m.id() }); m.push().move(s * 1.15, -2.1, 0.7); m.taper(-0.46, -0.5, 0.46, 1.6, -0.34, -0.44, -0.45, 0.44, 1.5, 0, { ...T(0.9) }); m.taper(-0.4, -0.45, 0.4, 1.4, 0, -0.3, -0.4, 0.3, 0.5, 0.62, { ...T(0.56), skip: 'd' }); for (const z of [0.5, 0.8, 1.1]) alongZ(m, -0.47, -0.3, 0.47, -0.3, z, z + 0.1, { ...SHADE, id: 250 }); for (const z of [0.62, 0.86]) alongX(m, 0.5 - z * 0.34, z, 0.45 - z * 0.34, z + 0.12, -0.32, 0.32, T(0.95)); m.pop(); m.tube([[s * 0.34, 0.95, 5.1], [s * 0.4, 0.3, 5.3], [s * 0.36, -0.15, 5.22]], 0.07, 3, T(0.92)); });
  // телефон: корпус светлый — от экрана, на нём чёрная спинка, поменьше: остаётся кайма; в углу глазок
  m.push().move(...PHONE).rotX(-0.5).rotY(Math.PI / 2); m.box(-0.5, -0.07, -0.98, 0.5, 0.07, 0.98, T(1, { id: m.id(), emis: 0.3 })); atY(m, -0.085, 0.41, -0.41, 0.89, -0.89, { ...SHADE, id: m.id() }); { const L = T(1, { id: m.id(), emis: 0.3 }), at = (n, h, q) => m.ring(n, h, q).map(([a, b, c]) => [a - 0.19, b, c - 0.56]).reverse(); m.poly(at(9, -0.1, 0.23), L); m.poly(at(7, -0.115, 0.1), { ...SHADE, id: m.id() }); } m.pop();
}
// издали — только вытянутая шея: подробности лепятся, когда подошёл. Она остаётся внутри лепки, поэтому тонкая и идёт по верхней челюсти: толще и ниже — торчала бы из открытой пасти, у позднего — закрывала бы пол-лица
const stub = (m, q) => atSpout(m, q, () => { if (q.kind !== 'phone') return void m.sweep([[0, -0.6, -1.2], [0, 0.3, 2.6], [0, 1.35, 5], [0, 1.62, 6.6]], u => [1.05 - 0.73 * u, 1 - 0.76 * u], 4, { ...T(0.56), cap: 'b' });
  m.sweep([[0, -1, -0.9], [0, 0.5, 2.7], [0, 1.3, 4.3]], u => [1.1 - 0.2 * u, 0.68], 4, T(0.62)); const R = (r, z) => Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * TAU; return [Math.sin(a) * r, Math.cos(a) * r * 1.08, z]; }); m.push().move(...HEAD).rotX(NOD); m.loft([R(0.84, -0.45), R(0.94, 0.3)], { ...T(0.62), cap: 'a' }); m.poly(R(0.94, 0.3), { ...SHADE, id: m.id() }); m.pop(); });
export const atSpout = (m, q, f) => { m.push().move(...q.at).rotY(q.yaw * Math.PI / 2); f(m); m.pop(); return m; };


// ── НА СТЕНЕ ── плита с девизом, полустёрта; код на правом контрфорсе — от руки, по линейке; трещина слева
function signs(m) {
  { const id = m.id(), at = (u, v, n) => [u, v, 0.8 + n]; m.box(-22.5, 40.4, 0, 22.5, 44.4, 0.8, T(0.86, { id })); m.taper(-23.2, 0, 23.2, 1.5, 44.4, -22.6, 0, 22.6, 0.6, 45.4, { ...T(0.64), skip: 'bd' });
    setType(m, at, 'LASCIATE OGNI SPERANZA', { ...PAINT.black, id }, { face: 'roman', h: 1.9, x: 0, y: 41.5, align: 'c', track: 0.1, way: 'cut', lit: { ...PAINT.white, id }, n: 0.03 });
    const K = skin(m, at), A = m.st8(T(0.86, { id })), R = rnd(66); for (let k = 0; k < 26; k++) { const c = -19 + 38 * R(), w = 0.5 + 1.6 * R() * R(); K.fan(Array.from({ length: 7 }, (_, i) => [c + Math.cos(i / 7 * TAU) * w * (0.6 + 0.6 * R()), 42.4 + (R() - 0.5) * 1.6 + Math.sin(i / 7 * TAU) * 0.55 * (0.6 + 0.6 * R())]), 0.07, A); } }
  { const id = m.id(), q = (x0, y0, x1, y1, z, o) => atZ(m, z, x0, x1, y0, y1, o); q(41.5, 13, 50.5, 22, 8.03, T(0.88, { id: m.id() })); for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const fin = (a < 3 && b < 3) || (a > 3 && b < 3) || (a < 3 && b > 3); if (fin ? !(a % 4 === 1 && b % 4 === 1) : hh(a, b, 117) < 0.5) q(42.5 + a, 20 - b, 43.5 + a, 21 - b, 8.08, { ...SHADE, id }); } }
  { const o = { ...SHADE, id: m.id() }, P = [[-22.4, 46.6]]; for (let k = 0; P[k][1] > 9; k++) { const [x, y] = P[k]; P.push(k % 2 ? [x + (roll(k, 21) - 0.45) * 4.4, y - 0.5] : [x + 0.3 * (roll(k, 22) - 0.5), y - 1.4 - 2.6 * roll(k, 23)]); } P.forEach(([x, y], k) => { if (!k) return; const [X, Y] = P[k - 1], w = 0.17 * (1 - k / P.length) + 0.05, h = k % 2 ? [w, 0] : [0, w]; m.quad([X - h[0], Y - h[1], 0.05], [x - h[0], y - h[1], 0.05], [x + h[0], y + h[1], 0.05], [X + h[0], Y + h[1], 0.05], o); }); }
}
// ── АЛТАРЬ ── в мерах мира: плита на трёх глухих арках, на ней тетрадь в чёрной обложке. after — после огня: та же плита, протёрта до кромки, тряпка тут же
export function altarForm(m, after = false) {
  m.box(-19, -6, -9.5, 19, 2.4, 9.5, { ...T(0.42), skip: 'db' }); m.box(-15.5, 2.4, -6.6, 15.5, 13, 6.6, { ...T(0.5), skip: 'udb' }); for (const c of [-10, 0, 10]) m.poly(lancetPts(3.6, 3.6, 7.6, 3, c).map(([x, y]) => [x, y, 6.7]), { ...SHADE, id: m.id() });
  m.taper(-16.4, -7.4, 16.4, 7.4, 13, -19, -9.6, 19, 9.6, 14.6, { ...T(0.56), skip: 'ud' }); m.box(-19, 14.6, -9.6, 19, 17.6, 9.6, { ...T(0.6), skip: 'd' });
  m.push().move(-1, 17.7, after ? -0.6 : 0.4).rotY(0.16).rotX(after ? 0.42 : 0); for (const [y0, y1, z, t] of [[0, 0.5, 4, 0.03], [0.5, 1.7, 3.8, 0.86], [1.7, 2.2, 4, 0.03]]) m.box(-5.6 + (4 - z) * 1.4, y0, -z, 5.6 - (4 - z), y1, z, { ...T(t), skip: y1 > 2 ? '' : 'u' }); m.box(-5.9, 0, -4, -5.4, 2.2, 4, T(0.12)); m.pop();
}
const NAVE = [[-27.5, 27.5], [-81, 0.1]], FLOOR = 0.16, PAVE = 135;
function floor(m) {
  const [x, z] = NAVE, y = FLOOR; atY(m, y, x[0], x[1], z[1], z[0], T(0.44, { id: PAVE })); const o = T(0.2, { id: m.id() }), q = (a, b, c, d) => atY(m, y + 0.03, a, b, d, c, o); for (let k = -11; k > -80; k -= 9) q(x[0], x[1], k - 0.1, k + 0.1); for (const a of [-18, -6, 6, 18]) q(a - 0.1, a + 0.1, z[0], -3);
  m.push().move(0, y, -77.4).scale(1 / 3); altarForm(m); m.pop();
}
// осыпь; верх сломанного пинакля лежит там, куда упал
export const FALLEN = [57.4, 1.6];
function fallen(m, g) {
  const [fx, fz] = FALLEN; m.push().move(fx, g(fx, fz) + 1.5, fz).rotY(0.5).rotX(Math.PI / 2 + 0.14).rotY(0.5); m.taper(-2.2, -2.2, 2.2, 2.2, -3.4, -0.25, -0.25, 0.25, 0.25, 11.5, T(0.6)); for (let i = 0; i < 4; i++) for (const a of [-1, 1]) { const w = 2 * (1 - (i + 0.6) / 5.2); m.tri([a * w, i * 2.9 - 2, -w], [a * w, i * 2.9 - 1, -w], [a * (w + 0.9), i * 2.9 - 0.6, -w - 0.9], T(0.7)); } m.pop();
  for (let k = 0; k < 9; k++) { const x = k < 6 ? 14 + 15 * roll(k, 31) : -50 + 100 * roll(k, 32), z = 1.5 + 6 * roll(k, 33), w = 0.7 + 1.7 * roll(k, 34); if (Math.abs(x) < 12.6 || Math.abs(Math.abs(x) - 45) < 7) continue; m.push().move(x, g(x, z), z).rotY(roll(k, 35) * 3); m.taper(-w, -w * 0.7, w, w * 0.7, -0.6, -w * 0.7, -w * 0.5, w * 0.8, w * 0.4, 0.5 + w * 0.8, { ...T(0.5 + 0.1 * roll(k, 36)), skip: 'd' }); m.pop(); }
}

// ── НЕПОДВИЖНОЕ ──
export function buildChurch(m, g = () => 0) { facade(m); portal(m); rose(m); for (const s of [-1, 1]) { corner(m, s); flank(m, s); } chevet(m); ribs(m); floor(m); fallen(m, g); signs(m); for (const q of SPOUTS) stub(m, q); TOWN_INK.church(m); return m; }

// ── ВБЛИЗИ ──
// куда падает вода: под самой пастью, в камне вытерта чашка. Под поздним — ещё нет
export const DRIP = SPOUTS.map(q => { const late = q.kind === 'phone', r = late ? 5.75 : 7.5; return [q.at[0] + Math.sin(q.yaw * Math.PI / 2) * r, q.at[1] + (late ? -1.9 : 0.7), q.at[2] + Math.cos(q.yaw * Math.PI / 2) * r]; });      // у позднего — с телефона
function spouts(m, g) {
  for (const q of SPOUTS) atSpout(m, q, () => beast(m, q.kind));
  DRIP.forEach(([x, , z], i) => { const late = SPOUTS[i].kind === 'phone', y = g(x, z), w = 3.1, o = T(0.54, { id: m.id() }), P = [[-w, w], [w * 0.9, w * 1.05], [w * 1.05, -w * 0.9], [-w * 0.95, -w]].map(([a, b]) => [x + a, Math.max(y, g(x + a, z + b)) + 0.28, z + b]); m.poly(P, o); P.forEach((p, k) => { const q = P[(k + 1) % 4]; m.quad([p[0], p[1] - 1.4, p[2]], [q[0], q[1] - 1.4, q[2]], q, p, { ...o, tone: 0.36, id: 249 }); });
    const top = Math.max(...P.map(p => p[1])) + 0.04, R = (n, r, h, j) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, q = r * (1 + j * Math.sin(a * 3 + i)); return [x + Math.sin(a) * q, top + h, z + Math.cos(a) * q]; }); if (late) { m.poly(R(9, 0.8, 0, 0.3), { tone: 0.16, code: C.GROUND, emis: 0.003, id: 0 }); return; } const A = R(12, 1.75, 0, 0.06), B = R(12, 1.3, 0.02, 0.05); for (let k = 0; k < 12; k++) m.quad(A[k], A[(k + 1) % 12], B[(k + 1) % 12], B[k], T(0.24, { id: 248 })); m.poly(B, { tone: 0.12, code: C.WATER, emis: 0, id: m.id() }); });
}
// швы кладки — местами, чтобы стене было где и помолчать; сколы; осколки в переплёте; протёртая дорожка к алтарю. И метка каменотёса: одна и та же у портала, под драконом и под поздним — рука одна
function wear(m) {
  const o = { ...SHADE, id: m.id() }, q = (x0, y0, x1, y1, z = 0.05, k = o) => atZ(m, z, x0, x1, y0, y1, k);
  // камень обведён целиком: слева, справа, снизу; кое-где угол отбит. Обведены островками — остальная стена молчит
  const stone = (a, b, y0, y1, z, k, last) => { const w = 0.05 + 0.05 * roll(k, 51); q(a - w, y0 + 0.12, a + w, y1 - 0.2 * roll(k, 52), z); if (last) q(b - w, y0 + 0.1, b + w, y1 - 0.1, z); q(a + 0.15, y0 - 0.06, b - 0.9 * roll(k, 53) - 0.1, y0 + 0.07, z); if (roll(k, 54) < 0.2) m.tri([a, y1, z], [a + 1.1, y1, z], [a, y1 - 0.9, z], o); };
  const ISLES = Array.from({ length: 16 }, (_, j) => [(j % 2 ? 1 : -1) * (15 + 13 * roll(j, 55)), 12 + 6.2 * j + 4 * roll(j, 56), 4.6 + 3.4 * roll(j, 57)]);
  COURSE.slice(0, -1).forEach((y0, k) => { const y1 = COURSE[k + 1], y = (y0 + y1) / 2, h = Math.max(holeAt(y0 + 0.01), holeAt(y1 - 0.01)) + (y0 < 30 ? 6.6 : 2), L = gableL(y1) + 0.6, r = gableR(y, k) - 0.6; for (let a = -30.5 + 5 * roll(k, 58), i = 0; a < 30; i++) { const b = a + 3.8 + 3 * roll(i + k * 17, 59), fit = (d, n) => d > L && n < r && !(d < h && n > -h) && !(y > 38 && y < 48 && n > -25 && d < 25) && !(y < 14 && (d < -14 || n > 13 && d < 17)), In = (x, n) => fit(x, n) && ISLES.some(([p, t, e]) => ((x + n) / 2 - p) ** 2 / e ** 2 + (y - t) ** 2 / (e * 0.66) ** 2 < 1); if (In(a, b)) stone(a, b, y0, y1, 0.05, i + k * 17, !In(b, b + 5.3)); a = b; } });
  for (const s of [-1, 1]) for (let k = 0; k < 54; k++) { const t = Math.floor(k / 18), r = Math.floor(k / 3) % 6, [y0, y1, w] = TIERS[t], e = t ? y0 + 1.6 : -3, h = (y1 - e) / 6, y = e + h * r, d = (2 * w - 0.8) / 3, x = s * 45 - w + 0.4 + d * (k % 3) + (r % 2), c = x + d / 2 - s * 45; if (roll(k, 60 + s) > 0.4 || y < 7.5 || (t ? Math.abs(c) < 4.2 && r : s > 0 && y > 7 && y < 23)) continue; stone(x, Math.min(x + d, s * 45 + w - 0.2), y, y + h, w + 2.05, k + 40, true); }
  const mark = (x, y, z, k) => { const L = [[0, -1, 0, 1], [-0.55, 0.45, 0, 1], [0.55, 0.45, 0, 1], [-0.5, -0.35, 0.5, -0.35], [0, -1, 0.5, -0.35]]; for (const [d, i] of [[0, o], [0.045, T(0.96, { id: o.id })]]) for (const [a, b, c, e] of L) { const l = Math.hypot(c - a, e - b), nx = -(e - b) / l * 0.085, ny = (c - a) / l * 0.085; m.quad([x + a * k - nx + d, y + b * k - ny - d, z + d], [x + c * k - nx + d, y + e * k - ny - d, z + d], [x + c * k + nx * (d ? 0.4 : 1) + d, y + e * k + ny * (d ? 0.4 : 1) - d, z + d], [x + a * k + nx * (d ? 0.4 : 1) + d, y + b * k + ny * (d ? 0.4 : 1) - d, z + d], i); } }; mark(14.6, 8.4, 0.06, 1); mark(-45, 25.6, 8.06, 1.2); mark(45, 25.6, 8.06, 1.2);
  for (const [x, y, a, b] of [[-10.6, 50, 1.9, 2.6], [-0.9, 55.4, -1.5, 2], [10.6, 48.4, -2.2, 1.7], [9.8, 70.6, -1.4, -2], [0.9, 62.2, 1.6, -2], [-10.2, 66, 1.6, 2.2]]) m.tri([x, y, -1.5], [x + a, y, -1.5], [x, y + b, -1.5], T(0.94, { id: m.id() }));
  // аркада между нефом и приделами заложена: арки стоят, проёмы — чужой кладкой
  for (const s of [-1, 1]) for (let b = 0; b < 4; b++) { const c = (CH.BAY[b] + CH.BAY[b + 1]) / 2, x = s * (CH.IN - 0.06), A = lancetPts(6.4, FLOOR, 20, 4, c), B = lancetPts(7.3, FLOOR, 20, 4, c), id = m.id(), n = { ...T(s < 0 ? 0.36 : 0.44), id: m.id() }; m.poly(A.map(([z, y]) => [x, y, z]), n); for (let i = 0; i + 1 < A.length; i++) m.quad([x, A[i][1], A[i][0]], [x, A[i + 1][1], A[i + 1][0]], [x - s * 0.7, B[i + 1][1], B[i + 1][0]], [x - s * 0.7, B[i][1], B[i][0]], T(0.66, { id })); for (let k = 0; k < 9; k++) { const y = 1.6 + 2.5 * Math.floor(k * 1.15), z = c + (roll(k, b + 61) - 0.5) * 8, w = 0.8 + 1.6 * roll(k, b + 62); atX(m, x - s * 0.04, z - w, z + w, y, y + 0.14, o); } }
  { const P = [[0, 0.3, 3], [-6, 0.9, 2], [-15, 0.5, 1.9], [-28, 1.1, 1.6], [-42, 0.6, 1.8], [-58, 0.9, 1.7], [-73, 0.1, 3.2]], t = T(0.54, { id: PAVE }); for (let i = 0; i + 1 < P.length; i++) { const [a, b, c] = P[i], [d, e, f] = P[i + 1], y = FLOOR + 0.05; m.quad([b - c, y, a], [b + c, y, a], [e + f, y, d], [e - f, y, d], t); } }
}
// с тыла: ланцеты заложены кирпичом помельче
const bricks = m => { const o = { ...SHADE, id: m.id() }; for (const [c, hw, top] of [[-15, 4.2, 49], [0, 5, 56], [15, 4.2, 49]]) for (let y = 16.4, k = 0; y < top; y += 1.7, k++) { const h = Math.min(hw, lancet(y, hw, top - 7)) - 0.3; for (let i = 0; i < 2; i++) { const x = c + (roll(k, c + 71 + i) - 0.5) * 2 * (h - 1), w = 0.7 + 1.3 * roll(k, c + 73 + i); if (Math.abs(x) - w < 1.4 && y > 20.5 && y < 31) continue; atZ(m, -84.08, x + w, x - w, y, y + 0.13, o); } } };
// на полу — тени скамей: вынесли все. Одна стоит косяками у двери дома, где просыпаются (q_house.js)
function pews(m) { const id = m.id(); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const z = -17 - k * 7.4, a = s * 6.4, b = s * 20.4, x0 = Math.min(a, b), x1 = Math.max(a, b); m.quad([x0, 0.26, z], [x1, 0.26, z], [x1, 0.26, z - 1.5], [x0, 0.26, z - 1.5], T(0.7, { id })); } }
export const CHURCH_CLOSE = [{ r: 380, build: (m, g) => { spouts(m, g); bricks(m); } }, { r: 230, build: m => { wear(m); pews(m); } }];

// ── ЖИВОЕ · узор ── днём пустые рамы кладут на пол узор — два ланцета и круг; он ползёт за солнцем и к вечеру доходит до алтаря; ночью узора нет. u — где солнце: 0 — восход, 1 — закат
export const churchLight = (az, el = 0) => (az === null || az === undefined ? null : { u: Math.max(0, Math.min(1, az / Math.PI)), a: 0.3 + 0.25 * el });
// светит ли солнце в точку пола нефа: крыши нет, тень дают стены, а окна верхнего света и выпавшие пролёты её не дают (s — на солнце, в осях формы)
export function churchSunlit(x, z, s) {
  if (!s || s[1] <= 0.02) return false; const W = CH.IN, D = CH.D, over = (t, top) => t > 0 && t * s[1] < top;
  for (const e of [-1, 1]) if (s[0] * e > 1e-6) { const t = (e * W - x) / s[0], zz = z + t * s[2]; if (zz > -D && zz < 0 && over(t, 78) && !sideOpen(e, zz, t * s[1])) return false; }
  if (s[2] > 1e-6) { const t = (-CH.T - z) / s[2], xx = x + t * s[0], y = t * s[1]; if (Math.abs(xx) < W && y < 115 && xx > gableL(y) && xx < gableR(y, 0) && !(y > 48 && y < 88 && Math.abs(xx) < lancet(y, ...ROSE)) && !(y < 31 && Math.abs(xx) < lancet(y, ...PORTAL))) return false; }
  if (s[2] < -1e-6) { const t = (-D + CH.T - z) / s[2], xx = x + t * s[0]; if (Math.abs(xx) < W && over(t, 68)) return false; }
  return true;
}
// Узор держится на солнце: небо затянуло — он редеет и гаснет; в красный полдень солнце стоит высоко, а узора нет — тени ушли, и свету нечего вырезать (AIR.clear). На светлом
// полу он уходит строками: каждая всё тоньше, между ними — сам пол; в тени — точками
export const churchFade = clear => { const k = Math.max(0, Math.min(1, (clear - 0.3) / 0.6)); return k * k * (3 - 2 * k); };
export function liveChurch(m, tk, E) {
  const L = churchLight(E.az, E.el), k = churchFade(AIR.clear); if (!L || k <= 0.02) return;
  const x = -4 + L.u * 6, z = -14 - L.u * 42, y = 0.3, lit = (px, pz) => churchSunlit(px, pz, E.sun), bone = () => ({ tone: 1, code: C.BONE, emis: 0, id: m.id() }), dim = { tone: 0, code: C.GROUND, emis: L.a * k, id: 0 };
  // пятно: контур или строки поперёк; half(v) — полуширина на расстоянии v от его начала, len — вся длина. У строк контура нет (GROUND со своим светом): тонкую он съел бы
  const lay = (pts, cx, z0, len, half, N) => { if (!lit(cx, z0 - len / 2)) return m.poly(pts, dim); if (k > 0.98) return m.poly(pts, bone()); const o = { tone: 0, code: C.GROUND, emis: 1.4, id: 0 }; for (let i = 0; i < N; i++) { const a = len * (i + 0.5 - k * 0.45) / N, b = len * (i + 0.5 + k * 0.45) / N, p = half(a), q = half(b); m.quad([cx - p, y, z0 - a], [cx + p, y, z0 - a], [cx + q, y, z0 - b], [cx - q, y, z0 - b], o); } };
  for (const sx of [-3.2, 3.2]) lay([[x + sx - 2, y, z], [x + sx + 2, y, z], [x + sx + 2, y, z - 8.5], [x + sx, y, z - 12], [x + sx - 2, y, z - 8.5]], x + sx, z, 12, v => 2 * Math.min(1, (12 - v) / 3.5), 16);   // два ланцета — остриём к алтарю
  lay(m.ring(12, y, 2.6).map(p => [x + p[0], y, z - 16.5 + p[2]]), x, z - 13.9, 5.2, v => Math.sqrt(Math.max(0, 2.6 * 2.6 - (v - 2.6) ** 2)), 7);                                              // круг
}
// ── ЖИВОЕ · вода ── в дождь водомёты льют; в сушь с губы срывается капля — в свой срок и когда кто-то подошёл. Чашка отвечает нотой, у каждой своя; у позднего камень ещё ровный: там только «тк»
export const NOTE = [698.46, 659.26, 698.46, 587.33, 659.26, 523.25, 587.33, 587.33], FALLS = 46.7;
export const PLINK = i => [1.6, b => b.drops(0.3, 1, NOTE[i] * 2, NOTE[i] * 2, 0.01).hit(1, [[NOTE[i], 1, 0.34], [NOTE[i] * 2.01, 0.24, 0.13], [NOTE[i] * 3.03, 0.1, 0.05]], 1.2).drops(0.1, 2, 1500, 2600, 0.05, 0.03)], DULL = [0.16, b => b.hit(1, [[240, 0.9, 0.012], [610, 0.5, 0.008]], 2.2).hiss(0.25, 900, 4200, 0.04)], POUR = [1.5, b => b.hiss(0.5, 700, 5200, 1.4, 0, 0.3, 0.9, 60).drops(0.7, 60, 500, 1900, 1.35, 0.02)];
// only — в развалине остался один: камень под ним прожжён свинцом, и он отвечает тоже
export function liveSpouts(m, tk, E, g = () => 0, mem = {}, only = -1) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.2), ex = E.x ?? 0, ez = E.z ?? 60; mem.t = t; if (Math.hypot(ex, ez + 42) > 260 || AIR.noon > 0.4) return; mem.d ||= DRIP.map(() => ({ at: -1e9, near: false })); const rain = AIR.rain > 0.06, lead = E.due < 42;
  DRIP.forEach(([x, y, z], i) => {
    if (only >= 0 && i !== only) return; const late = SPOUTS[i].kind === 'phone' && only < 0;
    const q = mem.d[i], D = Math.hypot(ex - x, ez - z), y0 = Math.max(g(x, z), g(x + 2.4, z + 2.4), g(x - 2.4, z + 2.4)) + 0.34, H = y - y0, T0 = Math.sqrt(2 * H / FALLS), out = [Math.sin(SPOUTS[i].yaw * Math.PI / 2), Math.cos(SPOUTS[i].yaw * Math.PI / 2)], ring = (k, r, w, e) => { const n = D < 60 ? 12 : 8, P = (a, v) => [x + Math.sin(a) * v, y0 + 0.06, z + Math.cos(a) * v]; for (let j = 0; j < n; j++) m.quad(P(j / n * TAU, r), P((j + 0.86) / n * TAU, r), P((j + 0.86) / n * TAU, r - w), P(j / n * TAU, r - w), { tone: 0.3, code: C.GROUND, emis: e * k, id: 0 }); };
    const pour = (rate, lv) => { if (dt && D < 70 && !E.seam && t - (q.pour ?? -9) > 1.25) { q.pour = t; sound(E, 'qc-pour' + i % 3, POUR, x, z, { R: 70, lv, rate: rate * (0.9 + 0.2 * roll(i, 41)) }); } };
    // огонь рядом: свинец в желобах потёк, и водомёты льют его (Реймс, 19 сентября 1914)
    if (lead) { const n = 6, k = cl((42 - E.due) / 30), P = Array.from({ length: n + 1 }, (_, j) => { const u = j / n * T0, s = 1.6 * u; return [x + out[0] * s, y - FALLS / 2 * u * u * k, z + out[1] * s]; }), o = { tone: 1, code: C.BONE, emis: 0, id: m.id() }; m.tube(P, u => (0.2 + 0.16 * Math.sin(u * 13 - t * 5 + i) ** 2) * (1 - 0.3 * u), 4, o); if (k > 0.98) m.poly(m.ring(9, y0 + 0.1, 1.2 + 1.6 * cl(-E.due / 40)).map(([a, h, b]) => [x + out[0] * 1.6 * T0 + a, h, z + out[1] * 1.6 * T0 + b]), o); pour(0.6, 0.04); return; }
    if (rain) { if (D > 130) return; const n = D < 60 ? 7 : 3, v = 3 + 5 * AIR.rain, P = Array.from({ length: n + 1 }, (_, j) => { const u = j / n * T0, s = v * u + 0.12 * Math.sin(t * 7 + j * 1.9 + i); return [x + out[0] * s + (E.wx || 0) * 2 * u * u, y - FALLS / 2 * u * u, z + out[1] * s]; }); m.tube(P, u => (0.16 + 0.2 * AIR.rain) * (1 - 0.3 * u), 3, { tone: 0.9, code: C.GROUND, emis: 0.3, id: 0 }); const c = (t * 1.7 + i * 0.37) % 1; m.push().move(out[0] * v * T0, 0, out[1] * v * T0); ring(1 - c, 0.5 + 2.4 * c, 0.3, 0.6); m.pop(); pour(1, 0.05 * AIR.rain); return; }
    if (D > 130) { q.near = false; return; } const age = t - q.at, P = (9 + 5 * roll(i, 42)) * (1 - 0.6 * AIR.wet); if (age < -1) q.at = -1e9;
    // кто подходит, того ждёт: в последних шагах своей капли не роняет
    if (dt && age > T0 + 1.6 && ((D < 30 && !q.near) || (age > 7 && (D < 30 || D > 64) && Math.floor(t / P + roll(i, 43)) !== Math.floor((t - dt) / P + roll(i, 43))))) { q.at = t; q.hit = false; q.near = D < 30; } if (D > 42) q.near = false;
    const bead = (h, r) => m.push().move(x, h, z).lathe([[0, -r], [r, 0], [0, r * 2]], 4, { tone: 1, code: C.BONE, emis: 0, id: m.id() }).pop(), a = t - q.at; if (a < T0) bead(y - FALLS / 2 * a * a, 0.11); else if (a < T0 + 1.3) { const k = (a - T0) / 1.3; ring(1 - k, (late ? 0.3 : 0.25) + (late ? 0.5 : 1.05) * k, 0.12, 0.7); if (!q.hit && dt && !E.seam) { q.hit = true; sound(E, late ? 'qc-dull' : 'qc-note' + i, late ? DULL : PLINK(i), x, z, { R: 62, lv: late ? 0.035 : 0.06 }); } }
  });
}
export const churchAlive = (m, tk, E, g, mem) => { liveChurch(m, tk, E); liveSpouts(m, tk, E, g, mem); };

// пол под ногой — плиты, где земля не выше
export const churchFloor = (x, z, g) => (x > NAVE[0][0] && x < NAVE[0][1] && z > NAVE[1][0] && z < NAVE[1][1] ? Math.max(FLOOR, g(x, z)) : undefined);
