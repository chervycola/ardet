// ═══════════════════════════════════════
// РАЗВАЛИНЫ ЗАПАДА И СЕВЕРА — церковь, театр, мачта, фонтан, автомат, трубы, дуб с гнездом, вышка (weave/TOWN_RUINS_2026-12-24.md §4).
// Меры — единицы мира (строки ×1): странник 24, глаз 21. Начало — середина места на линии земли, z — на юг, к смотрящему; g(x, z) — земля.
// Груда — масса: лицо и спина одним номером, слом — вторым и светлее. Целая вещь — у каждой грани свой номер: она одна начерчена.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU, BONE, BONE_D, RED_S } from './inks.js';
import { rebar, heap, mossPad, drift, chunk, span, wire, pipeRun, dice, spline, CUT, CONC, IRONW, HOLE } from './ruinkit.js';
import { fountainCoinSpots } from './town.js';
import { coinAt, COIN, COINS_SHOWN } from './deedfx.js';
import { PIPES } from '../src/world/town.js';
import { locations } from '../src/world/locations.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GR = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });                                    // грань-земля: растром, без штриха

// ── буквы мазками: сетка 4 × 6 (строчные — 4 × 4). Только слова осмотра этих мест ──
const RO = [[0, 0, 0, 6], [0, 6, 2.8, 5.8], [2.8, 5.8, 2.8, 3.2], [2.8, 3.2, 0, 3]], ES = [[3.4, 5.6, 1, 6], [1, 6, 0, 4.4], [0, 4.4, 0, 1.4], [0, 1.4, 1.2, 0], [1.2, 0, 3.5, 0.5]], OO = [[1, 0, 0, 1.6], [0, 1.6, 0, 4.6], [0, 4.6, 1.2, 6], [1.2, 6, 2.8, 6], [2.8, 6, 3.6, 4.4], [3.6, 4.4, 3.6, 1.4], [3.6, 1.4, 2.6, 0], [2.6, 0, 1, 0]];
const AA = [[0, 0, 1.8, 6], [1.8, 6, 3.6, 0], [0.7, 2.2, 3, 2.2]], EE = [[0, 0, 0, 6], [0, 6, 3, 6], [0, 3.1, 2.4, 3.1], [0, 0, 3.2, 0]], TT = [[0, 6, 3.6, 6], [1.8, 6, 1.8, 0]], EN = [[0, 0, 0, 6], [3.4, 0, 3.4, 6], [0, 3.1, 3.4, 3.1]], EM = [[0, 0, 0, 6], [0, 6, 2, 2.6], [2, 2.6, 4, 6], [4, 6, 4, 0]];
const GLYPH = {
  A: AA, E: EE, O: OO, C: ES, P: RO, T: TT, L: [[0, 6, 0, 0], [0, 0, 3.2, 0]], I: [[0.8, 0, 0.8, 6]], N: [[0, 0, 0, 6], [0, 6, 3.6, 0], [3.6, 0, 3.6, 6]], R: [...RO, [1.4, 3, 3.6, 0]], Z: [[0, 6, 3.6, 6], [3.6, 6, 0, 0], [0, 0, 3.6, 0]],
  G: [...ES, [3.5, 0.5, 3.5, 2.6], [3.5, 2.6, 2.1, 2.6]], S: [[3.4, 5.2, 2.2, 6], [2.2, 6, 0.9, 6], [0.9, 6, 0, 4.8], [0, 4.8, 0.6, 3.4], [0.6, 3.4, 2.9, 2.6], [2.9, 2.6, 3.5, 1.3], [3.5, 1.3, 2.6, 0], [2.6, 0, 1, 0], [1, 0, 0, 0.9]],
  А: AA, Е: EE, О: OO, С: ES, Т: TT, Н: EN, М: EM, П: [[0, 0, 0, 6], [0, 6, 3.4, 6], [3.4, 6, 3.4, 0]], И: [[0, 0, 0, 6], [0, 0.4, 3.6, 5.6], [3.6, 0, 3.6, 6]], Я: [[3.4, 0, 3.4, 6], [3.4, 6, 0.9, 6], [0.9, 6, 0, 4.9], [0, 4.9, 0, 3.9], [0, 3.9, 0.9, 2.9], [0.9, 2.9, 3.4, 2.9], [1.8, 2.9, 0, 0]], Б: [[0, 0, 0, 6], [0, 6, 3.2, 6], [0, 0, 2.6, 0], [2.6, 0, 3.4, 0.9], [3.4, 0.9, 3.4, 2.4], [3.4, 2.4, 2.6, 3.2], [2.6, 3.2, 0, 3.2]],
  ш: [[0, 4, 0, 0], [0, 0, 4, 0], [2, 0, 2, 3.9], [4, 0, 4, 4]], о: [[0.6, 0, 0, 1], [0, 1, 0, 3], [0, 3, 0.8, 4], [0.8, 4, 2.2, 4], [2.2, 4, 3, 3], [3, 3, 3, 1], [3, 1, 2.2, 0], [2.2, 0, 0.6, 0]], б: [[3, 6, 1, 5.4], [1, 5.4, 0, 3.6], [0, 3.6, 0, 1], [0, 1, 0.8, 0], [0.8, 0, 2.3, 0], [2.3, 0, 3, 1], [3, 1, 3, 2.6], [3, 2.6, 2.2, 3.5], [2.2, 3.5, 0, 3]],
  ы: [[0, 0, 0, 4], [0, 0, 1.6, 0], [1.6, 0, 1.9, 2], [1.9, 2, 0, 2.2], [3.2, 0, 3.2, 4]], л: [[0, 0, 1.2, 4], [1.2, 4, 2.8, 4], [2.8, 4, 2.8, 0]], и: [[0, 4, 0, 0], [0, 0.2, 2.8, 3.8], [2.8, 4, 2.8, 0]], ',': [[0.9, 0.5, 0.3, -1.2]], '?': [[0, 4.8, 0.8, 6], [0.8, 6, 2.4, 6], [2.4, 6, 3.2, 4.8], [3.2, 4.8, 1.6, 3], [1.6, 3, 1.6, 1.7], [1.6, 0.7, 1.6, 0]],
};
const WIDE = { I: 3, ',': 2.8, ' ': 3.4, ш: 5.6, б: 4.6, о: 4.6, л: 4.4, ы: 4.8, и: 4.4, М: 5.6 };
export const wordWidth = (str, k) => [...str].reduce((s, ch) => s + (WIDE[ch] || 5.2), 0) * k;
// строка от (x, y) в плоскости z: k — мера, worn — доля стёртых мазков: мазок тоньше, но цел: с нитью вместо него издали читалось «LASCIATF»; только у букв, где мазков много (Е без нижнего — уже Г); slip — пляска букв, w — полуширина мазка
export function letters(m, str, x, y, z, k, { ink = BONE, seed = 1, worn = 0, slip = 0.5, w = 0.36, rise = 0 } = {}) {
  const o = { ...ink, id: ink.id ?? m.id() }; let cur = x;
  [...str].forEach((ch, i) => {
    const dy = (hh(i, seed, 1) - 0.5) * slip * k + (cur - x) * rise;
    (GLYPH[ch] || []).forEach(([ax, ay, bx, by], j) => {
      const dx = bx - ax, d2 = by - ay, l = Math.hypot(dx, d2) || 1, q = w * (0.8 + 0.4 * hh(i, j + 2, seed)) * (GLYPH[ch].length > 5 && hh(i * 11 + j, seed, 5) < worn ? 0.66 : 1), nx = -d2 / l * q, ny = dx / l * q, ex = dx / l * q * 0.7, ey = d2 / l * q * 0.7, P = (px, py) => [cur + px * k, y + py * k + dy, z];
      m.quad(P(ax - nx - ex, ay - ny - ey), P(bx - nx + ex, by - ny + ey), P(bx + nx + ex, by + ny + ey), P(ax + nx - ex, ay + ny - ey), o);
    });
    cur += (WIDE[ch] || 5.2) * k;
  });
  return cur;
}

// ── СТЕНА СТОЛБЦАМИ ── высокая стена с проёмами по кривой: ряды кладки обошлись бы вдесятеро дороже, а чертить их всё равно нельзя. top и bot — ломаные
// [[a, h], …]; две точки с одним a — уступ. holes — { a0, a1, lo, hi } (lo, hi — такие же ломаные). at — где лицо, t — толщина назад;
// along: 'x' или 'z'. ink — масса, brk — слом, jamb — откосы
const step = P => (a, s) => {                                                                              // ломаная в точке a: s < 0 — слева от уступа, s > 0 — справа
  const n = P.length; if (typeof P === 'number') return P; if (a < P[0][0]) return P[0][1]; if (a > P[n - 1][0]) return P[n - 1][1];
  if (s > 0) { for (let i = n - 1; i >= 0; i--) if (P[i][0] <= a) return i < n - 1 ? lerp(P[i][1], P[i + 1][1], (a - P[i][0]) / Math.max(1e-9, P[i + 1][0] - P[i][0])) : P[i][1]; return P[0][1]; }
  for (let i = 0; i < n; i++) if (P[i][0] >= a) return i > 0 ? lerp(P[i - 1][1], P[i][1], (a - P[i - 1][0]) / Math.max(1e-9, P[i][0] - P[i - 1][0])) : P[i][1]; return P[n - 1][1];
};
const line = v => (typeof v === 'number' ? () => v : typeof v === 'function' ? v : step(v)), knots = v => (Array.isArray(v) ? v.map(p => p[0]) : []);
export function curtain(m, { along = 'x', a0, a1, at = 0, t = 9, top, bot = -7, holes = [], ink = T(0.34), brk = CUT(), jamb = null }) {
  const topF = line(top), botF = line(bot), HS = holes.map(h => ({ ...h, L: line(h.lo), H: line(h.hi) })), F = { ...ink, id: ink.id ?? m.id() }, K = { ...brk, id: brk.id ?? m.id() }, J = { ...(jamb || { ...ink, tone: ink.tone * 0.7 }) }; J.id = J.id ?? m.id();
  const X = [...new Set([a0, a1, ...knots(top), ...knots(bot), ...holes.flatMap(h => [h.a0, h.a1, ...knots(h.lo), ...knots(h.hi)])])].filter(a => a >= a0 && a <= a1).sort((p, q) => p - q);
  const turn = along === 'x', q = turn ? (a, y, d) => [a, y, at - d] : (a, y, d) => [at - d, y, a], face = (p, o) => m.poly(turn ? p : p.slice().reverse(), o);
  const cols = []; for (let i = 0; i < X.length - 1; i++) {                                                 // столбец: куски стены снизу вверх, у каждого низ и верх на обоих краях
    const a = X[i], b = X[i + 1], c = (a + b) / 2, cap = [topF(a, 1), topF(b, -1)], S = []; let lo = [botF(a, 1), botF(b, -1)], under = K;
    for (const h of HS.filter(h => c > h.a0 && c < h.a1)) { S.push({ lo, hi: [Math.min(cap[0], h.L(a, 1)), Math.min(cap[1], h.L(b, -1))], up: J, dn: under }); lo = [h.H(a, 1), h.H(b, -1)]; under = J; }
    S.push({ lo, hi: cap, up: K, dn: under }); cols.push({ a, b, S: S.filter(s => s.hi[0] - s.lo[0] > 0.02 || s.hi[1] - s.lo[1] > 0.02).map(s => ({ ...s, hi: [Math.max(s.lo[0], s.hi[0]), Math.max(s.lo[1], s.hi[1])] })) });
  }
  cols.forEach(({ a, b, S }) => S.forEach(s => {
    face([q(a, s.lo[0], 0), q(b, s.lo[1], 0), q(b, s.hi[1], 0), q(a, s.hi[0], 0)], F); face([q(b, s.lo[1], t), q(a, s.lo[0], t), q(a, s.hi[0], t), q(b, s.hi[1], t)], F);
    face([q(a, s.hi[0], 0), q(b, s.hi[1], 0), q(b, s.hi[1], t), q(a, s.hi[0], t)], s.up); if (s.dn === J) face([q(a, s.lo[0], t), q(b, s.lo[1], t), q(b, s.lo[1], 0), q(a, s.lo[0], 0)], s.dn);
  }));
  // бока: где у соседнего столбца стены нет — откос проёма или слом
  const less = (A, B) => { let R = A.map(v => v.slice()); for (const [l, h] of B) R = R.flatMap(([a, b]) => [[a, Math.min(b, l)], [Math.max(a, h), b]]).filter(([a, b]) => b - a > 0.05); return R; };
  for (let i = 0; i <= cols.length; i++) {
    const L = i ? cols[i - 1].S.map(s => [s.lo[1], s.hi[1]]) : [], Rr = i < cols.length ? cols[i].S.map(s => [s.lo[0], s.hi[0]]) : [], a = i < cols.length ? cols[i].a : a1, hole = y => HS.some(h => (Math.abs(h.a0 - a) < 0.01 || Math.abs(h.a1 - a) < 0.01) && y > h.L(a, 1) - 0.1 && y < Math.max(h.H(a, 1), h.H(a, -1)) + 0.1);
    for (const [l, h] of less(L, Rr)) face([q(a, l, 0), q(a, l, t), q(a, h, t), q(a, h, 0)], hole((l + h) / 2) ? J : K); for (const [l, h] of less(Rr, L)) face([q(a, l, t), q(a, l, 0), q(a, h, 0), q(a, h, t)], hole((l + h) / 2) ? J : K);
  }
  return m;
}
// низ стены по следу: из песка торчит от силы по колено — перешагнуть можно
function footing(m, along, at, t, a0, a1, g, seed) {
  const q = dice(seed), P = [], B = [], E = a => (along === 'x' ? g(a, at - t / 2) : g(at - t / 2, a));
  for (let a = a0; a < a1 - 0.5;) { const b = Math.min(a1, a + q(7, 24)), v = q(2.4, 6.6), y = (E(a) + E(b)) / 2; P.push([a, y + v], [b, y + v + q(-0.8, 0.8)]); a = b; }
  for (let k = 0; k <= 6; k++) { const a = lerp(a0, a1, k / 6); B.push([a, E(a) - 6]); }
  return curtain(m, { along, a0, a1, at, t, top: P, bot: B });
}
// стрельчатая арка: точки кривой от пяты слева до пяты справа; hw — полуширина, sp — высота пяты
const lancetHi = (cx, hw, sp, n = 7) => { const P = []; for (let k = -n; k <= n; k++) { const x = hw * k / n, r = hw * 2, d = Math.abs(x) + hw; P.push([cx + x, sp + Math.sqrt(Math.max(0, r * r - d * d))]); } return P; };
const arcTube = (m, cx, cy, r, a0, a1, z, rad, ink, n = 6) => m.tube(Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; }), rad, 4, ink);
// выпуклый многоугольник [[x, z], …], обрезанный прямоугольником [x0, x1, z0, z1]
function clip(P, [x0, x1, z0, z1]) {
  for (const [i, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const R = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], A = (a[i] - v) * s, B = (b[i] - v) * s; if (A >= 0) R.push(a); if (A * B < 0) { const u = A / (A - B); R.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); } } P = R; if (!P.length) break; }
  return P;
}

// ── ЦЕРКОВЬ ── стоит кусок лицевой стены с большим окном и правый контрфорс; прочее — низ стен по следу, и сквозь неф идут две улицы. Верх окна сбит:
// небо входит в него сверху. Рамы нет, а узор её на полу остался: плиты под окном выгорели двумя ланцетами и кругом.
// С востока, от костра, видно ступенчатый столб, с юга — окно
const CHW = { T: 11, SILL: 144, SPR: 204 };
export function buildRuinChurch(m, g = () => 0) {
  const stone = T(0.34, { id: m.id() }), lit = T(0.6, { id: m.id() }), cut = CUT(-0.02, { id: m.id() }), Z = -CHW.T / 2;
  // лицевая стена: слева — по прежнему щипцу до 290, справа обломана на 200; пята большой арки ещё висит над окном
  curtain(m, { a0: -97, a1: 70, at: 0, t: CHW.T, bot: -8, ink: stone, brk: cut, jamb: T(0.24, { id: m.id() }),
    top: [[-97, 12], [-93, 15], [-93, 38], [-90, 41], [-90, 84], [-86, 88], [-86, 131], [-82, 134], [-82, 178], [-79, 181], [-79, 252], [-53, 290], [-47, 287], [-47, 277], [-41, 281], [-37, 279], [-37, 268], [-28, 265], [-28, 259], [-19, 257], [-14, 252], [-14, CHW.SILL], [33, CHW.SILL], [33, 189], [36, 191], [36, 199], [44, 201], [44, 192], [51, 190], [51, 196], [57, 193], [57, 176], [64, 173], [64, 160], [70, 158]],
    holes: [{ a0: -18, a1: 18, lo: -8, hi: lancetHi(0, 18, 60) }, { a0: -33, a1: 33, lo: CHW.SILL, hi: [[-33, CHW.SPR], ...[-30, -26, -22, -18, -14].map(x => [x, CHW.SPR + Math.sqrt(66 * 66 - (33 - x) ** 2)]), [33, 262]] }] });
  // подоконник, скат щипца, жгуты портала
  m.box(-37, CHW.SILL - 4, Z - 8, 37, CHW.SILL, 3, lit);
  { const L = Math.hypot(26, 38); m.push().move(-79, 252, 0).rotZ(Math.atan2(38, 26)); m.box(-3, 0, -CHW.T - 1.6, L + 0.6, 3.4, 1.6, lit); m.pop(); }
  for (const [hw, r, z] of [[20.4, 1.5, 0.6], [24.4, 1.3, 0.2]]) { const o = T(0.5, { id: m.id() }); arcTube(m, -hw, 60, 2 * hw, 0, Math.PI / 3, z, r, o); arcTube(m, hw, 60, 2 * hw, Math.PI, Math.PI * 2 / 3, z, r, o); for (const s of [-1, 1]) m.tube([[s * hw, -4, z], [s * hw, 60, z]], r, 5, o); }
  // переплёт: от него остались две дуги левого ланцета и средник
  { const o = T(0.62, { id: m.id() }), r = 1.7; arcTube(m, -30, 183, 27, 0, 1.05, Z, r, o); arcTube(m, -3, 183, 27, Math.PI, Math.PI - 1.05, Z, r, o); m.tube([[-1.6, CHW.SILL, Z], [-1.6, 184, Z], [-1.2, 193, Z]], r, 5, o); m.tube([[-31.5, CHW.SILL, Z], [-31.5, 184, Z]], 1.3, 4, o); }
  // надпись над входом — полустёрта; под ней — баллончиком
  letters(m, 'LASCIATE OGNI SPERANZA', -58, 113, 0.15, 1.12, { ink: { tone: 1, code: C.BONE, emis: 0 }, seed: 250, worn: 0.3, slip: 0.12, w: 0.42 }); letters(m, 'А шо, были?', 29, 100, 0.15, 0.66, { ink: RED_S, seed: 7, slip: 1, w: 0.36, rise: 0.07 });
  // правый контрфорс: три яруса, каждый уже нижнего; верх сбит
  { const X = 87, B = (y0, y1, hx, z0, z1, o = stone, more = {}) => m.box(X - hx, y0, z0, X + hx, y1, z1, { ...o, ...more }), cap = T(0.56, { id: m.id() });
    B(-8, 66, 18, -40, 28); m.taper(X - 18, -40, X + 18, 28, 66, X - 14.5, -31, X + 14.5, 19, 78, cap); B(78, 132, 14.5, -31, 19); m.taper(X - 14.5, -31, X + 14.5, 19, 132, X - 11, -22, X + 11, 10, 143, cap);
    for (const [x0, x1, z0, z1, h] of [[-11, -2, -22, -9, 171], [-2, 11, -22, -9, 160], [-11, 1, -9, 2, 196], [1, 11, -9, 2, 187], [-11, 4, 2, 10, 178], [4, 11, 2, 10, 166]]) { m.box(X + x0, 143, z0, X + x1, h, z1, { ...stone, skip: 'ud' }); m.quad([X + x0, h, z1], [X + x1, h - 1.5, z1], [X + x1, h - 1.5, z0], [X + x0, h, z0], cut); }
    // код на стене: краска отшелушилась, остался угол
    const id = m.id(), id2 = m.id(); for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { if (a + b * 0.8 > 7.4 + hh(a, b, 3) * 1.6) continue; const fin = (a < 3 && b < 3) || (a > 3 && b < 3) || (a < 3 && b > 3), on = fin ? !(a % 4 === 1 && b % 4 === 1) : hh(a, b, 117) < 0.5, x = X - 11 + a * 3.1, y = 51 - b * 3.1; m.quad([x, y - 3.1, 28.1], [x + 3.1, y - 3.1, 28.1], [x + 3.1, y, 28.1], [x, y, 28.1], on ? T(0.05, { id: id2 }) : { ...BONE_D, id }); } }
  // пол нефа: плиты, какие уцелели; на них — выгоревший узор окна. Остриём к алтарю
  { const slab = GR(0.34, { id: m.id() }), edge = T(0.5, { id: m.id() }), pale = GR(0.98, { id: m.id() }), W = 25, D = 21, k = 7, q = dice(19);
    const lan = cx => [[cx - k, -20], [cx + k, -20], [cx + k, -47], ...[0.8, 0.5, 0.2].map(u => [cx + k * u, -47 - Math.sqrt(4 * k * k - (k * u + k) ** 2)]), [cx, -47 - k * 1.732], ...[-0.2, -0.5, -0.8].map(u => [cx + k * u, -47 - Math.sqrt(4 * k * k - (-k * u + k) ** 2)]), [cx - k, -47]], rose = Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * 9.5, -69 + Math.cos(i / 14 * TAU) * 9.5]), SHAPES = [lan(-9.5), lan(9.5), rose];
    for (let r = 0; r < 6; r++) for (let c = -2; c <= 2; c++) {
      const cx = c * W, cz = -13 - D / 2 - r * D, lost = q() < (Math.abs(c) === 2 ? 0.45 : r > 3 ? 0.3 : 0.06), y = (g(cx, cz + D / 2) + g(cx, cz - D / 2)) / 2 + q(0.5, 1.1), rx = Math.atan2(g(cx, cz + D / 2) - g(cx, cz - D / 2), D) + q(-0.02, 0.02), rz = Math.atan2(g(cx + W / 2, cz) - g(cx - W / 2, cz), W) + q(-0.02, 0.02); if (lost) continue;
      m.push().move(cx, y, cz).rotX(-rx).rotZ(rz); m.box(-W / 2 + 0.6, -3, -D / 2 + 0.6, W / 2 - 0.6, 0, D / 2 - 0.6, { ...edge, skip: 'ud' }); m.quad([-W / 2 + 0.6, 0, D / 2 - 0.6], [W / 2 - 0.6, 0, D / 2 - 0.6], [W / 2 - 0.6, 0, -D / 2 + 0.6], [-W / 2 + 0.6, 0, -D / 2 + 0.6], slab);
      for (const S of SHAPES) { const P = clip(S, [cx - W / 2 + 0.6, cx + W / 2 - 0.6, cz - D / 2 + 0.6, cz + D / 2 - 0.6]); if (P.length > 2) m.poly(P.map(([x, z]) => [x - cx, 0.07, z - cz]), pale); }
      m.pop(); } }
  // низ стен по следу: две улицы идут сквозь неф, где раньше была кладка
  for (const [al, at, a0, a1, s] of [['z', -82, -147, -20, 3], ['z', -82, -246, -170, 4], ['z', 92, -146, -44, 5], ['z', 92, -246, -171, 6], ['x', -243, -92, -40, 7], ['x', -243, -18, 92, 8]]) footing(m, al, at, 9.5, a0, a1, g, s);
  // обрушенный щипец — у левой стены; верх сломанного пинакля — у подножия контрфорса, как и раньше
  heap(m, -66, 23, 27, 13, 31, { g, n: 9, size: [4, 11], tone: 0.3, long: 0, slabs: 2, sz: 0.66 });
  { const x = 66, z = 26; m.push().move(x, g(x, z) + 4.4, z).rotY(0.42).rotZ(Math.PI / 2 - 0.1); m.taper(-5.4, -5.4, 5.4, 5.4, -22, -0.8, -0.8, 0.8, 0.8, 24, T(0.4, { id: m.id() })); m.pop(); }
  { const x = -44, z = 30, o = T(0.6, { id: m.id() }); m.push().move(x, g(x, z) + 1, z).rotY(-0.35).rotX(-0.5); arcTube(m, 0, 0, 13, 0.25, 2.5, 0, 1.7, o, 8); m.tube([[-3.4, 0.4, 0], [-2, 7, 0], [-4.6, 12, 0]], 1.3, 4, o); m.pop(); }                                     // от каменного круга — половина
  // бочка песка у порога — по правилам пожарного надзора; полна
  { const x = 34, z = 13, y = g(x, z) - 0.5, id = m.id(), hoop = T(0.5, { id: m.id() }); m.push().move(x, y, z).rotZ(0.05); m.lathe([[5.6, -2], [6.7, 6], [6.3, 14]], 12, { smooth: true, ...T(0.24, { id }) }); for (const h of [2.4, 10.4]) m.lathe([[h < 5 ? 6.5 : 6.75, h], [h < 5 ? 6.6 : 6.7, h + 1.1]], 12, { smooth: true, ...hoop }); m.lathe([[6.2, 13.6], [3.4, 15.2], [0, 16]], 12, { smooth: true, ...GR(0.6, { id: m.id() }) }); m.pop(); drift(m, x + 2, z + 3.4, 15, 7, 1.8, { g, seed: 12, tone: 0.56 }); }
  drift(m, 47, 1.5, 40, 13, 5, { g, seed: 3 }); drift(m, -36, 1, 30, 10, 3.4, { g, seed: 5 }); mossPad(m, -52, 12, 6, { g, h: 1.6, seed: 4, tufts: 6 }); mossPad(m, 96, 33, 6, { g, h: 1.4, seed: 6, tufts: 6 }); mossPad(m, 52, -96, 7, { g: (x, z) => g(x, z) + 0.8, h: 1.2, seed: 9, tufts: 7 });
  return m;
}
// целое: алтарь — плита протёрта, тряпка тут же; на ней тетрадь в чёрной обложке, подпёрта камешком, чтобы видно было от порога
const ALTAR = [0, -84];
export function wholeChurch(m, g = () => 0) {
  const [x, z] = ALTAR, y = Math.min(g(x - 16, z), g(x + 16, z), g(x, z + 8)); m.push().move(x, y, z);
  m.box(-19, -4, -9.5, 19, 2.4, 9.5, T(0.36)); m.box(-15.5, 2.4, -6.6, 15.5, 13, 6.6, T(0.3, { skip: 'ud' }));
  for (const cx of [-10, 0, 10]) { const P = [[cx - 3.6, 3.6, 6.7], [cx + 3.6, 3.6, 6.7], [cx + 3.6, 7.6, 6.7]]; for (const u of [0.7, 0.35, 0, -0.35, -0.7]) P.push([cx + 3.6 * u, 7.6 + Math.sqrt(7.2 * 7.2 - (3.6 * Math.abs(u) + 3.6) ** 2), 6.7]); P.push([cx - 3.6, 7.6, 6.7]); m.poly(P, T(0.08)); }   // глухие арки
  m.taper(-16.4, -7.4, 16.4, 7.4, 13, -19, -9.6, 19, 9.6, 14.6, T(0.5)); m.box(-19, 14.6, -9.6, 19, 17.6, 9.6, T(0.4));
  { const t = 17.68, o = BONE; m.poly([[-13, t, 6.6], [6, t, 8], [15.6, t, 5.4], [16.8, t, -1], [12, t, -6], [-3, t, -7.6], [-13.6, t, -4.6], [-15.4, t, 1]], o); }                       // протёрто — до самой кромки спереди
  m.push().move(-1, 17.8, -0.6).rotY(0.16).rotX(0.42); m.box(-5.6, 0, -4, 5.6, 0.5, 4, { ...T(0.03) }); m.box(-5.3, 0.5, -3.8, 5.4, 1.7, 3.8, BONE_D); m.box(-5.6, 1.7, -4, 5.6, 2.2, 4, T(0.03)); m.box(-5.9, 0, -4, -5.4, 2.2, 4, T(0.1)); m.pop();   // тетрадь: чёрная обложка, белый обрез
  m.push().move(-1.4, 17.7, -3.4); chunk(m, 3.4, 5, T(0.44)); m.pop();
  { const a = T(0.8), b = T(0.62); m.quad([9.4, 17.8, 4], [15.2, 17.8, 3], [15.8, 17.8, 9.8], [9, 17.8, 9.8], a); m.quad([9, 17.8, 9.9], [12.4, 17.8, 10], [12.2, 10.8, 10.3], [8.6, 11.8, 10.1], b); m.quad([12.4, 17.8, 10], [15.8, 17.8, 9.9], [15.9, 12.4, 10.1], [12.2, 10.8, 10.3], a); }   // тряпка через край
  mossPad(m, -17, 6, 3.4, { y: 17.5, h: 0.9, seed: 3, tufts: 5 }); mossPad(m, -20, 4, 5, { y: 0, h: 1.3, seed: 8, tufts: 6 });
  m.pop();
}
// упоры церкви: стена по обе стороны портала, контрфорс, груда, пинакль, бочка; алтарь — вещь, держит и он. Низ стен по колено не держит
const CHURCH_FEET = [[-97, -18, -11.5, 1], [18, 70, -11.5, 1], [69, 105, -40, 28], [-86, -46, 10, 36], [44, 88, 17, 35], [34, 13, 6.8]];

// ── ТЕАТР ТЕНЕЙ ── полукруг рядов занесло песком: видны два верхних и кое-где гребни нижних. Песок — склон, по нему можно взойти к верхним рядам и сесть
// лицом к сцене; на западе он перевалил через стену, и там бугор переходят насквозь. Сцена пуста: круг, трещина. У сцены будка суфлёра: короб без крышки,
// в нём раскрытая тетрадь. Углы: 0 — восток, четверть — север, половина — запад
const TH = { Z: -24, R: 28.8, TOP: 2.6, S0: 31, S1: 78, R4: 88.6, R5: 99.2, RC: 104, OUT: 142, Y4: 27, Y5: 34.6, YC: 41 };
const sm = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), thAt = (a, r) => [Math.cos(a) * r, TH.Z - Math.sin(a) * r];
const TH_GONE = [[4, 0.5, 0.66], [5, 0.34, 0.52], [5, 1.04, 1.2], [4, 1.74, 1.9]], thRow = (k, a) => a > 0.08 && a < Math.PI - 0.1 && thOver(a) < 0.4 && !TH_GONE.some(([j, p, q]) => j === k && a > p && a < q);
const thEnds = a => sm((a + 0.36) / 0.66) * sm((Math.PI + 0.36 - a) / 0.66), thOver = a => sm((a - 2.24) / 0.14) * sm((2.76 - a) / 0.16);   // где бугор сходит на нет; где песок перевалил через ряды
const thInner = a => TH.S0 - 12 * sm((a - 0.7) / 0.6) * sm((2.5 - a) / 0.5);                                 // песок зашёл на сцену языком
// песок зала и наружный склон бугра: высота в точке (угол, радиус)
function thSand(a, r, g) {
  const [x, z] = thAt(a, r), e = g(x, z), f = thEnds(a), r0 = thInner(a), w = Math.sin(r * 0.17 + a * 5) * 0.4 + Math.sin(a * 7 - r * 0.08) * 0.6; if (f <= 0) return e;
  if (r <= TH.S1) { const u = clamp((r - r0) / (TH.S1 - r0), 0, 1), in0 = r0 < TH.R ? TH.TOP + 0.15 : e + 0.1; return Math.max(e, lerp(e, lerp(in0, TH.Y4 - 1.8, u ** 0.92) + w * Math.min(1, u * 5) * (1 - u), f)); }
  if (r <= TH.RC) { const u = (r - TH.S1) / (TH.RC - TH.S1), top = TH.YC - 3.4 + 5 * thOver(a); return lerp(e, lerp(TH.Y4 - 1.8, thRow(5, a) ? TH.Y4 - 3 : top, u), f); }   // где верхнего ряда нет, песок сполз до самого гребня
  const [ex, ez] = thAt(a, TH.OUT), u = sm((r - TH.RC) / (TH.OUT - TH.RC)); return Math.max(e - 0.4, lerp(e, lerp(TH.YC - 3.4 + 5 * thOver(a), g(ex, ez), u), f));
}
// стена за верхним рядом: стоит зубцами — высота зубца под углом a
const TH_WALL = 22, thWall = i => (thRow(5, (i + 0.5) / TH_WALL * Math.PI) ? TH.Y5 + [7, 11, 9.5, 3, 8, 12, 6, 2][i % 8] * (hh(i, 3, 7) * 0.5 + 0.6) : 0);
// нижние ряды: [радиус, верх, где кромка вышла из песка]
const TH_LOW = [[67.8, 23.6, [[0.06, 0.62], [0.7, 1.34], [1.42, 2.2], [2.76, 3.04]]], [57.2, 18.8, [[0.08, 0.5], [0.8, 1.56], [1.66, 2.3], [2.62, 3.02]]], [46.6, 13, [[0.12, 0.74], [1.1, 1.7], [1.92, 2.34]]], [36, 7.4, [[0.2, 0.52], [2.62, 2.9]]]];
// пол под ногами: сцена с мягким краем, песок, кромки рядов — ступенью по щиколотку, два верхних ряда, гребень
export function theaterFloor(x, z, g = () => 0) {
  const r = Math.hypot(x, z - TH.Z); let a = Math.atan2(TH.Z - z, x); if (a < -Math.PI / 2) a += TAU; if (r > TH.OUT) return undefined;
  const e = g(x, z), st = r < TH.R ? TH.TOP : r < 39 ? lerp(TH.TOP, e, (r - TH.R) / (39 - TH.R)) : -99; if (a < -0.36 || a > Math.PI + 0.36 || r < thInner(a)) return st > -99 ? Math.max(st, e) : undefined;
  let y = Math.max(st, thSand(a, r, g)); for (const [rk, yk, S] of TH_LOW) if (r > rk - 3 && r < rk + 11 && S.some(([p, q]) => a > p && a < q)) y = Math.max(y, yk - Math.max(0, rk - r) * 1.7 - Math.max(0, r - rk - 6.4) * 1.5);
  if (r > TH.S1 && r <= TH.R4 && thRow(4, a)) y = Math.max(y, TH.Y4); if (r > TH.R4 && r <= TH.RC && thRow(5, a)) y = Math.max(y, TH.Y5); if (r > TH.R5 && r <= TH.RC + 0.4 && a > 0 && a < Math.PI) y = Math.max(y, thWall(Math.floor(a / Math.PI * TH_WALL))); return y;
}
export function buildRuinTheater(m, g = () => 0) {
  const sand = GR(g.tone ?? 0.42, { id: 0 }), sandB = GR(g.tone ?? 0.42, { id: m.id() }), stone = T(0.3, { id: m.id() }), seat = T(0.56, { id: m.id() }), cut = CUT(-0.06, { id: m.id() }), P = (a, r, y) => { const [x, z] = thAt(a, r); return [x, y, z]; };
  // песок и бугор: сетка по углу и радиусу
  { const N = 26, A0 = -0.36, A1 = Math.PI + 0.36, RR = a => [thInner(a), ...[0.25, 0.5, 0.75, 1].map(u => lerp(thInner(a), TH.S1, u)), TH.R4, TH.RC, 116, 129, TH.OUT], rows = Array.from({ length: N + 1 }, (_, i) => { const a = lerp(A0, A1, i / N); return RR(a).map(r => P(a, r, thSand(a, r, g))); });
    for (let i = 0; i < N; i++) for (let j = 0; j < rows[0].length - 1; j++) m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j], j === 4 || j === 8 ? sandB : sand); }                                      // две полосы — своим номером: ночью склон без единой линии чёрен, и ряды висели бы в пустоте
  // ряд дугой: подступёнок, сиденье, торцы на разрывах
  const tier = (r0, r1, y, lo, on, d = 0.115) => { const n = Math.ceil(Math.PI / d); for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, c = (a0 + a1) / 2; if (!on(c)) continue; const L = [lo(a0), lo(a1)]; m.quad(P(a1, r0, L[1]), P(a0, r0, L[0]), P(a0, r0, y), P(a1, r0, y), stone); m.quad(P(a0, r0, y), P(a0, r1, y), P(a1, r1, y), P(a1, r0, y), seat); if (!on(c - Math.PI / n)) m.quad(P(a0, r0, L[0]), P(a0, r1, L[0]), P(a0, r1, y), P(a0, r0, y), cut); if (!on(c + Math.PI / n)) m.quad(P(a1, r1, L[1]), P(a1, r0, L[1]), P(a1, r0, y), P(a1, r1, y), cut); } };
  tier(TH.S1, TH.R4, TH.Y4, a => thSand(a, TH.S1, g) - 3, a => thRow(4, a)); tier(TH.R4, TH.R5, TH.Y5, a => (thRow(4, a) ? TH.Y4 : thSand(a, TH.R4, g) - 3), a => thRow(5, a));
  // гребни нижних рядов — кромкой из песка
  for (const [r, y, S] of TH_LOW) tier(r, r + 6.4, y, a => Math.min(y - 0.6, thSand(a, r, g) - 1.4), a => S.some(([p, q]) => a > p && a < q), 0.1);
  // стена за верхним рядом: стоит зубцами
  { const n = TH_WALL, h = i => (i < 0 || i >= n ? 0 : thWall(i));
    for (let i = 0; i < n; i++) { const y = h(i); if (!y) continue; const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI, lo = Math.min(TH.Y5 - 6, ...[a0, a1].flatMap(a => [TH.R5, TH.RC + 2].map(r => thSand(a, r, g) - 4))); m.quad(P(a1, TH.R5, lo), P(a0, TH.R5, lo), P(a0, TH.R5, y), P(a1, TH.R5, y), stone); m.quad(P(a0, TH.RC, lo), P(a1, TH.RC, lo), P(a1, TH.RC, y), P(a0, TH.RC, y), stone); m.quad(P(a0, TH.R5, y), P(a0, TH.RC, y), P(a1, TH.RC, y), P(a1, TH.R5, y), cut); for (const [a, b] of [[a0, h(i - 1)], [a1, h(i + 1)]]) if (b < y) m.quad(P(a, TH.R5, b || lo), P(a, TH.RC, b || lo), P(a, TH.RC, y), P(a, TH.R5, y), cut); } }
  // камни рядов, съехавшие по песку
  for (const [a, r, ry, rz, rx] of [[0.62, 66, 0.9, 0.3, 0.22], [0.78, 50, 0.3, -0.16, 0.3], [1.8, 70, 1.7, 0.1, -0.3], [1.1, 40, 2.2, 0.2, 0.1]]) { const [x, z] = thAt(a, r); m.push().move(x, thSand(a, r, g) + 1.4, z).rotY(ry).rotZ(rz).rotX(rx); m.box(-7, -3.4, -4.6, 7, 3, 4.6, { ...stone, skip: 'ud' }); m.quad([-7, 3, 4.6], [7, 3, 4.6], [7, 3, -4.6], [-7, 3, -4.6], seat); m.pop(); }
  // сцена: круг, трещина поперёк
  { const { Z, R, TOP } = TH, id = m.id(), id2 = m.id(), crack = u => [lerp(-R, R, u), [0, 3.4, -1.6, 2.2, -2.8, 0.6, 3, -1, 0][Math.round(u * 8)]], rim = (k, s) => { const a = Math.PI * k / 8; return [-Math.cos(a) * R, s * Math.sin(a) * R]; };
    for (let k = 0; k < 8; k++) for (const s of [1, -1]) { const [ax, az] = crack(k / 8), [bx, bz] = crack((k + 1) / 8), p = rim(k, s), q = rim(k + 1, s), y = TOP - (s > 0 ? 0.9 : 0); m.quad([ax, y, Z + az], [bx, y, Z + bz], [q[0], y, Z + q[1]], [p[0], y, Z + p[1]], T(0.62, { id: s > 0 ? id : id2 })); m.quad([p[0], -8, Z + p[1]], [q[0], -8, Z + q[1]], [q[0], y, Z + q[1]], [p[0], y, Z + p[1]], stone); if (s < 0) m.quad([ax, y - 1, Z + az], [bx, y - 1, Z + bz], [bx, y, Z + bz], [ax, y, Z + az], T(0.05)); } }
  // будка суфлёра: короб без крышки, внутри раскрытая тетрадь
  { const [x, z] = PROMPT, y = g(x, z), id = m.id(), o = T(0.2, { id }), lip = T(0.5, { id: m.id() }); m.push().move(x, y, z).rotY(-0.7).rotZ(0.05); for (const [a, b, c, d, h] of [[-7.5, -6.2, -5, 5, 9.4], [6.2, 7.5, -5, 5, 8.2], [-7.5, 7.5, 3.8, 5, 8.8], [-7.5, 7.5, -5, -3.8, 5]]) { m.box(a, -4, c, b, h, d, { ...o, skip: 'ud' }); m.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c], lip); } m.quad([-6.2, 1.2, 3.8], [6.2, 1.2, 3.8], [6.2, 1.2, -3.8], [-6.2, 1.2, -3.8], T(0.12)); book(m, 0, 3, 0.4, 4.4, 3.2, { tilt: 0.34, lines: 4, seed: 3 }); m.pop(); }
  drift(m, 40, -3.4, 19, 6, 2.4, { g, seed: 4 });
  for (const [a, r, R, s] of [[0.95, 84, 5, 1], [2.02, 95, 5, 2], [1.5, 83, 4, 3], [2.94, 70, 8, 4]]) { const [x, z] = thAt(a, r); mossPad(m, x, z, R, { y: (r > 88 ? TH.Y5 : r > 78 ? TH.Y4 : thSand(a, r, g)) - 0.2, h: 1, seed: s, tufts: 6 }); }
  return m;
}
const PROMPT = [38, -11];
// раскрытая тетрадь: два листа горбом от сгиба, строки — чертами; середина — (x, y, z), sw — ширина листа, d — его полувысота, skip — строк не дописано
function book(m, x, y, z, sw, d, { tilt = 0, lines = 4, seed = 1, cover = T(0.1), skip = 0 } = {}) {
  m.push().move(x, y, z).rotX(tilt); const id = m.id(), q = dice(seed + 40);
  for (const s of [-1, 1]) { const w = sw, P = [[0, 0.1], [w * 0.22, 0.62], [w * 0.62, 0.46], [w, 0.16]], pg = { ...BONE, id: m.id() };
    m.box(s < 0 ? -sw - 0.35 : 0, -0.3, -d - 0.35, s < 0 ? 0 : sw + 0.35, 0, d + 0.35, cover);
    for (let k = 0; k < 3; k++) { const [a, ya] = P[k], [b, yb] = P[k + 1]; m.quad([s * a, ya, d], [s * b, yb, d], [s * b, yb, -d], [s * a, ya, -d], pg); m.quad([s * a, 0, d], [s * b, 0, d], [s * b, yb, d], [s * a, ya, d], T(0.6, { id: pg.id })); }
    for (let k = 0; k < lines; k++) { if (s > 0 && k >= lines - skip) break; const zz = -d + (k + 0.8) * 2 * d / (lines + 0.6), a = w * 0.24, b = w * q(0.62, 0.92), t = Math.min(0.2, d * 0.05), Y = u => (u < w * 0.62 ? lerp(0.62, 0.46, (u - w * 0.22) / (w * 0.4)) : lerp(0.46, 0.16, (u - w * 0.62) / (w * 0.38))) + 0.05; m.quad([s * a, Y(a), zz + t], [s * b, Y(b), zz + t], [s * b, Y(b), zz - t], [s * a, Y(a), zz - t], T(0.08, { id })); } }
  m.pop();
}
// целое: афишная доска. Верхняя полоска отклеилась от доски и свисает на одном конце; под ней — слово. У ноги ведро с клеем, кисть в нём
export const POSTER_WORD = 'ОТМЕНЯЕТСЯ';                                                                     // дословно — src/content/potemkin.js theater
const POSTER = { x: -47, z: -4, yaw: 0.92 };
export function wholeTheater(m, g = () => 0) {
  const { x, z, yaw } = POSTER; m.push().move(x, g(x, z), z).rotY(yaw);
  for (const s of [-1, 1]) m.box(s * 18.6 - 1, -6, -1, s * 18.6 + 1, 37, 1, T(0.2)); m.box(-20.4, 35, -1.4, 20.4, 36.6, 1.8, T(0.3)); m.box(-17.6, 10.6, -0.7, 17.6, 34.4, 0.7, T(0.14));
  const k = 32.6 / wordWidth(POSTER_WORD, 1); letters(m, POSTER_WORD, -16.2, 29.2, 0.78, k, { ink: BONE, seed: 5, slip: 0.7, w: 0.42 });
  m.quad([-15.6, 11.6, 0.8], [16, 11.4, 0.8], [15.8, 27.8, 0.8], [-15.8, 27.6, 0.8], T(0.86)); m.tri([16, 11.4, 0.86], [11.8, 11.4, 0.86], [15.9, 15.6, 2.4], T(0.5));                               // лист; угол отогнулся
  m.quad([-13, 19.4, 0.88], [13.4, 19.2, 0.88], [13.2, 25.6, 0.88], [-13.2, 25.8, 0.88], T(0.66));                                                      // название стёрто
  { const o = T(0.06, { id: m.id() }); for (const [y, a, b] of [[17, -12, 8], [15.4, -12, 12], [13.8, -12, 2]]) m.quad([a, y - 0.32, 0.9], [b, y - 0.32, 0.9], [b, y + 0.32, 0.9], [a, y + 0.32, 0.9], o); }      // «…каждый вечер…» — строки чертами
  { const o = { ...RED_S, id: m.id() }; for (let i = 0; i < 9; i++) { if (i === 4) continue; const a = i / 9 * TAU, b = (i + 0.8) / 9 * TAU, Q = (t, r) => [10.4 + Math.cos(t) * r, 13.6 + Math.sin(t) * r, 0.92]; m.quad(Q(a, 0.75), Q(b, 0.75), Q(b, 1.15), Q(a, 1.15), o); } }   // штамп надзора: колечко
  // полоска: держится на левом конце, свисает вдоль столба, конец завился
  { const N = 9, id = m.id(), id2 = m.id(), at = u => [-19 - Math.sin(u * 2.6) * 1.8, 31.4 - 27 * u, 1.6 + Math.sin(u * 4.2) * 2.2 + (u > 0.86 ? (u - 0.86) * 22 : 0)], w = u => [2.2 * Math.cos(u * 2.1), 0.5, 2.2 * Math.sin(u * 2.1)]; for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, A = at(u), B = at(v), a = w(u), b = w(v); m.quad(A.map((c, j) => c - a[j]), A.map((c, j) => c + a[j]), B.map((c, j) => c + b[j]), B.map((c, j) => c - b[j]), { ...BONE, id: i % 9 > 5 ? id2 : id }); } }
  // ведро, клей свежий
  m.push().move(13, g(x + 13 * Math.cos(yaw), z - 13 * Math.sin(yaw)) - g(x, z), 6); m.lathe([[2.7, -1], [3.5, 5]], 10, { smooth: true, ...T(0.3) }); m.poly(m.ring(10, 4.3, 3.36), BONE); m.lathe([[3.5, 5], [3.7, 5.4]], 10, { smooth: true, ...T(0.6) }); m.tube([[0.6, 3.6, 0], [3, 9.6, -1.4]], 0.34, 4, T(0.44)); arcTube(m, 0, 4.8, 3.6, 0.2, Math.PI - 0.2, 0, 0.18, T(0.5), 7); m.pop();
  mossPad(m, -19, 0.5, 4, { y: 0, h: 1.4, seed: 6, tufts: 6 }); m.pop();
}
const THEATER_FEET = [[PROMPT[0] - 8, PROMPT[0] + 8, PROMPT[1] - 7, PROMPT[1] + 6, 8]], POSTER_FEET = [-1, -0.6, -0.2, 0.2, 0.6, 1].map(u => [POSTER.x + Math.cos(POSTER.yaw) * 18.6 * u, POSTER.z - Math.sin(POSTER.yaw) * 18.6 * u, 3.6]);

// ── РАДИОВЫШКА ── пятьсот единиц мачты лежат поперёк взгляда от костра. Подножие вывернуло из башмаков, на трёх пятых длины хребет переломило, и обе половины
// встали коленом: под ним проходят. У подножия решётка с дом — в неё входят, как в тоннель; две тропы идут сквозь неё у вершины. Огонь на верхушке мигал
// одиннадцать лет — фонарь лежит в траве, тёмный. s — вдоль мачты от подножия, a — поперёк (+ — к югу, к костру)
const MA = { B: [0, -64], K: [278, 50], E: [453, 147], S0: 24, SK: 286, SL: 316, S1: 500, W0: 56, W1: 26 };
const maDir = (P, Q) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L, L]; }, [MX, MZ, ML] = maDir(MA.B, MA.K), [UX, UZ] = maDir(MA.K, MA.E);
const maW = s => lerp(MA.W0, MA.W1, clamp((s - MA.S0) / (MA.S1 - MA.S0), 0, 1)), maAt = (s, a = 0) => (s <= ML ? [MA.B[0] + MX * s - MZ * a, MA.B[1] + MZ * s + MX * a] : [MA.K[0] + UX * (s - ML) - UZ * a, MA.K[1] + UZ * (s - ML) + UX * a]);
const maLift = s => (s < MA.SK + 1 ? 15 * sm((s - 214) / 76) : 15 * (1 - sm((s - MA.SL) / 178)) ** 0.8);
// четыре угла сечения: нижние лежат на своей земле, верхние — над ними, мачту слегка повело набок
function maCorners(s, g) {
  const w = maW(s), Y = a => { let v = 0; for (const [d, k] of [[-22, 0.25], [0, 0.5], [22, 0.25]]) { const q = clamp(s + d, MA.S0, MA.S1), [x, z] = maAt(q, a); v += k * g(x, z); } return v + 1.2 + maLift(s); }, yn = Y(-w / 2), ys = Y(w / 2), rho = Math.asin(clamp((ys - yn) / w, -0.4, 0.4)) + (s > ML ? -0.1 : 0.03);
  const [nx, nz] = maAt(s, -w / 2), [sx, sz] = maAt(s, w / 2), px = (sx - nx) / w, pz = (sz - nz) / w, U = [-px * Math.sin(rho) * w, Math.cos(rho) * w, -pz * Math.sin(rho) * w]; return { BN: [nx, yn, nz], BS: [sx, ys, sz], TN: [nx + U[0], yn + U[1], nz + U[2]], TS: [sx + U[0], ys + U[1], sz + U[2]] };
}
const MA_LOW = [24, 54, 84, 114, 144, 174, 204, 232, 259, 286], MA_UP = [316, 343, 370, 416, 446, 478, 500];
// где пояс на земле цел: [от, до] — в прорывах тропы и лаз у подножия
const MA_N = [[24, 286], [316, 372], [416, 449], [478, 500]], MA_S = [[24, 86], [112, 286], [316, 417], [476, 500]];
export function buildRuinRadio(m, g = () => 0) {
  const chord = IRONW(0.06, { id: m.id() }), web = IRONW(0.1, { id: m.id() }), R = 1.25, rw = 0.68, bar = (p, q, r = rw, o = web, n = 3) => m.tube([p, q], r, n, o), q = dice(7), mix = (p, r, u) => p.map((v, i) => lerp(v, r[i], u));
  for (const [S, up] of [[MA_LOW, false], [MA_UP, true]]) {
    const N = S.map(s => maCorners(s, g));
    for (const [c, runs] of [['TN', null], ['TS', null], ['BN', MA_N], ['BS', MA_S]]) for (const [a, b] of runs || [[S[0], S[S.length - 1]]]) { if (b <= S[0] || a >= S[S.length - 1]) continue; const pts = [a, ...S.filter(s => s > a + 1 && s < b - 1), b].map(s => maCorners(s, g)[c]); if (pts.length > 1) m.tube(pts, R, 4, chord); }
    for (let k = 0; k < S.length; k++) {
      const n = N[k], s = S[k], z = N[k + 1]; bar(n.TN, n.TS); bar(n.BN, n.TN); if (s !== 446) bar(n.BS, n.TS); if (![370, 416, 446, 478].includes(s)) bar(n.BN, n.BS); if (!z) continue;
      const odd = (k + (up ? 1 : 0)) % 2, D = (a, b, c, d) => bar(...(odd ? [n[a], z[b]] : [n[c], z[d]]));                                     // один раскос на клетку; на обеих боковых гранях — в одну сторону
      if (![370, 446].includes(s)) D('BN', 'TN', 'TN', 'BN'); if (![84, 416, 446].includes(s)) D('BS', 'TS', 'TS', 'BS'); if (![232].includes(s)) D('TN', 'TS', 'TS', 'TN');
    }
  }
  // колено: верхние пояса гнуты, нижние порваны
  { const a = maCorners(MA.SK, g), b = maCorners(MA.SL, g); for (const [c, up, dx] of [['TN', 7, -4], ['TS', 3, 5]]) { const h = mix(a[c], b[c], 0.5); m.tube([a[c], [h[0] + dx, h[1] + up, h[2] - dx * 0.6], b[c]], R, 4, chord); }
    for (const [p, dx, dy, dz] of [[a.BN, 4, -9, 3], [a.BS, 3, -11, 4], [b.BN, -2, -10, -5], [b.BS, -5, -8, 1]]) m.tube([p, [p[0] + dx * 0.6, p[1] + dy * 0.3, p[2] + dz * 0.4], [p[0] + dx, p[1] + dy, p[2] + dz]], R, 4, chord); bar(a.TS, mix(b.TS, b.BS, 0.42)); }
  // подножие: пятки поясов с вырванными болтами, четыре бетонных башмака
  { const f = maCorners(MA.S0, g), foot = T(0.3, { id: m.id() }), conc = CONC(-0.04, { id: m.id() }), top = T(0.62, { id: m.id() }), bolt = IRONW(0.04, { id: m.id() }), yaw = Math.atan2(MX, MZ);
    for (const c of ['TN', 'TS', 'BN', 'BS']) { const p = f[c]; m.push().move(p[0] - MX * 1.4, p[1], p[2] - MZ * 1.4).rotY(yaw + (c === 'TN' ? 0.2 : 0)).rotX(c === 'TS' ? 0.24 : 0); m.box(-5, -5, -0.9, 5, 5, 0.9, foot); m.pop(); }
    for (const [s, a, k] of [[-28, -28, 0], [-28, 28, 1], [12, -30, 2], [12, 30, 3]]) { const [x, z] = maAt(s, a), y = g(x, z); m.push().move(x, y, z).rotY(yaw).rotZ([0.1, -0.05, 0, 0.12][k]).rotX([-0.16, 0.08, 0, 0.05][k]); m.taper(-9, -9, 9, 9, -8, -6.6, -6.6, 6.6, 6.6, 4.4, { ...conc, skip: 'ud' }); m.quad([-6.6, 4.4, 6.6], [6.6, 4.4, 6.6], [6.6, 4.4, -6.6], [-6.6, 4.4, -6.6], top);
      for (const [bx, bz] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) { const h = q(2.4, 5), t = q(-1.6, 1.6); m.tube([[bx, 4, bz], [bx + t * 0.3, 4.4 + h * 0.6, bz], [bx + t, 4.4 + h, bz + q(-1, 1)]], 0.42, 3, bolt); } m.pop(); } }
  // панели антенн — на своих местах; третья слетела
  { const pan = T(0.58, { id: m.id() }), at = (s, u) => { const c = maCorners(s, g); return mix(c.BS, c.TS, u); }; for (const [s, u] of [[232, 0.6], [330, 0.52]]) { const a = at(s - 13, u), b = at(s + 13, u); span(m, a, b, L => m.box(-4.4, -1, 0, 4.4, 1.2, L, { ...pan })); } { const [x, z] = maAt(352, 44); m.push().move(x, g(x, z) + 1.6, z).rotY(0.7).rotX(0.1); m.box(-4.4, -1.4, -13, 4.4, 1.4, 13, pan); m.pop(); } }
  // оттяжки: одна ещё натянута, прочие легли петлями; якорь вырван с бетоном
  { const w = T(0.4, { id: m.id() }), gr = (s, a, h = 0.4) => { const [x, z] = maAt(s, a); return [x, g(x, z) + h, z]; }, c1 = maCorners(144, g), c2 = maCorners(84, g), c3 = maCorners(264, g); wire(m, c1.TN, gr(8, -112, 2.4), 4, 0.3, w, 7); m.tube([c2.TN, mix(c2.TN, gr(70, -58), 0.5).map((v, i) => (i === 1 ? v - 11 : v)), ...spline([gr(66, -52, 1.4), gr(50, -68), gr(62, -84), gr(80, -78, 1.6)], 3)], 0.3, 3, w); m.tube([c3.TS, mix(c3.TS, gr(262, 34), 0.45).map((v, i) => (i === 1 ? v - 9 : v)), ...spline([gr(262, 33), gr(246, 44), gr(226, 36), gr(220, 48)], 3)], 0.3, 3, w);
    for (const [s, a, t] of [[8, -112, 0.1], [84, -80, 0.7]]) { const [x, z] = maAt(s, a); m.push().move(x, g(x, z) + (t > 0.3 ? 2 : 0), z).rotY(s).rotZ(t); m.box(-4.6, -5, -4.6, 4.6, 2.6, 4.6, CONC(-0.02)); m.pop(); } }
  // фонарь вершины: колпак, стекло, прутья — в траве
  { const [x, z] = maAt(514, -5), y = g(x, z); m.push().move(x, y + 3.6, z).rotY(-0.9).rotZ(Math.PI / 2 - 0.2).scale(0.8); m.lathe([[6.4, -3], [6.4, -0.6], [5, 0]], 10, { smooth: true, cap: 'd', ...T(0.34) }); m.lathe([[4.7, 0], [4.7, 7.4], [3.4, 10.6], [0, 11.6]], 10, { smooth: true, ...T(0.05) }); { const o = T(0.4, { id: m.id() }); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, P = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]; m.tube([P(5.4, 0), P(5.4, 7.6), P(3.8, 11.4), P(0.4, 12.6)], 0.34, 3, o); } } m.pop(); mossPad(m, x + 1, z + 3, 8, { g, h: 1.3, seed: 5, tufts: 13 }); }
  { const [x, z] = maAt(200, 6); mossPad(m, x, z, 11, { g, h: 1.4, seed: 8, tufts: 9 }); const [u, v] = maAt(128, 32); mossPad(m, u, v, 8, { g, h: 1.6, seed: 3, tufts: 8 }); } drift(m, ...maAt(330, 22), 46, 12, 4, { yaw: -Math.atan2(UZ, UX), g, seed: 6 }); drift(m, ...maAt(196, 27), 60, 13, 4.4, { yaw: -Math.atan2(MZ, MX), g, seed: 9 });
  return m;
}
// целое: приёмник на ящике — протёрт, антенна выдвинута; рядом диски, каждый тоньше прежнего, верхний прозрачный
const SET = { x: 29, z: -9, yaw: 0.72 };
export function wholeRadio(m, g = () => 0) {
  const { x, z, yaw } = SET, y = g(x, z) - 0.4; m.push().move(x, y, z).rotY(yaw);
  m.box(-14, 0, -7, 14, 10.4, 7, T(0.24, { skip: 'f' })); for (const [a, b, t] of [[0, 3.1, 0.28], [3.5, 6.7, 0.24], [7.1, 10.4, 0.3]]) m.box(-14, a, 6.4, 14, b, 7.2, T(t)); for (const sx of [-1, 1]) m.box(sx * 12.4 - 1.2, 0, 7.2, sx * 12.4 + 1.2, 10.4, 7.8, T(0.34)); m.box(-14.4, 10.4, -7.4, 14.4, 11.2, 7.9, T(0.42));
  m.push().move(-5.4, 11.2, 0.6).rotY(-0.1);
  m.box(-7.2, 0.4, -2.8, 7.2, 9.4, 2.8, { ...T(0.5), skip: 'f' }); m.quad([-7.2, 0.4, 2.8], [7.2, 0.4, 2.8], [7.2, 9.4, 2.8], [-7.2, 9.4, 2.8], BONE); for (const sx of [-1, 1]) m.box(sx * 5.8 - 0.8, 0, -2, sx * 5.8 + 0.8, 0.4, 2, T(0.1));                                                       // тело: лицо вытерто до кости
  { const id = m.id(), id2 = m.id(); m.poly(Array.from({ length: 16 }, (_, k) => [-3 + Math.cos(k / 16 * TAU) * 3.5, 4.8 + Math.sin(k / 16 * TAU) * 3.5, 2.86]), T(0.08, { id })); for (let k = -2; k <= 2; k++) { const w = Math.sqrt(3.2 * 3.2 - (k * 1.2) ** 2); m.box(-3 - w, 4.8 + k * 1.2 - 0.2, 2.86, -3 + w, 4.8 + k * 1.2 + 0.2, 3, T(0.66, { id: id2 })); } }   // сетка
  m.quad([1.2, 6.6, 2.86], [6.4, 6.6, 2.86], [6.4, 8.6, 2.86], [1.2, 8.6, 2.86], T(0.06)); m.quad([4.4, 6.5, 2.92], [4.7, 6.5, 2.92], [4.7, 8.7, 2.92], [4.4, 8.7, 2.92], BONE); { const o = T(0.8, { id: m.id() }); for (let k = 0; k < 6; k++) m.quad([1.7 + k * 0.8, 6.9, 2.9], [1.85 + k * 0.8, 6.9, 2.9], [1.85 + k * 0.8, 7.5, 2.9], [1.7 + k * 0.8, 7.5, 2.9], o); }   // шкала, стрелка
  m.push().move(3.9, 3.4, 2.8).rotX(Math.PI / 2); m.lathe([[2, 0], [1.9, 1.3]], 12, { cap: 'u', inks: k => T(k % 2 ? 0.16 : 0.3), ...T(0.24) }); m.box(-0.2, 1.3, 0.3, 0.2, 1.42, 1.8, BONE); m.pop();                                        // ручка настройки, риска
  m.tube([[-5.4, 9.3, 0], [-5.2, 11.2, 0], [5.2, 11.2, 0], [5.4, 9.3, 0]], 0.42, 4, T(0.2)); m.tube([[6.4, 9.2, -1.8], [10.6, 20, -3.4]], 0.24, 4, T(0.7)); ballAt(m, 10.7, 20.3, -3.5, 0.55, T(0.8)); m.pop();
  m.push().move(8, 11.2, 0.8); { const q = dice(41); let h = 0; for (const [th, tn] of [[1.4, 0.14], [1.1, 0.46], [0.8, 0.2], [0.55, 0.52], [0.35, 0.24]]) { const dx = q(-0.5, 0.5), dz = q(-0.5, 0.5); m.push().move(dx, h, dz); m.lathe([[4.6, 0], [4.6, th]], 12, { smooth: true, cap: 'u', ...T(tn) }); m.pop(); h += th + 0.05; } const o = { ...BONE, id: m.id() }, R2 = (r, w) => { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, b = (k + 1) / 14 * TAU, P = (t, e) => [Math.sin(t) * e + 0.5, h + 0.5, Math.cos(t) * e - 0.4]; m.quad(P(a, r), P(b, r), P(b, r - w), P(a, r - w), o); } }; R2(4.7, 0.3); R2(1.5, 0.3); m.tube([[-2.2, h + 0.55, 1.2], [-0.4, h + 0.55, 2.5], [1.9, h + 0.55, 2.4]], 0.14, 3, o); } m.pop();                    // прозрачный — одни кромки да росчерк маркером
  mossPad(m, -15, 3, 4.6, { y: 0.3, h: 1.4, seed: 6, tufts: 6 }); m.pop();
}
const ballAt = (m, x, y, z, r, ink, n = 7) => m.push().move(x, y, z).lathe([[0, -r], [r * 0.8, -r * 0.6], [r, 0], [r * 0.8, r * 0.6], [0, r]], n, { smooth: true, ...ink }).pop();
// упоры мачты: лежащие пояса — цепочкой кругов, с прорывами на тропах, у лаза и под коленом; башмаки; ящик
const RADIO_FEET = [...[[MA_N, -1], [MA_S, 1]].flatMap(([R, sd]) => R.flatMap(([a, b]) => { const n = Math.max(1, Math.round((b - a) / 5.4)); return Array.from({ length: n + 1 }, (_, k) => { const s = lerp(a, b, k / n); return [...maAt(s, sd * maW(s) / 2), 2.6]; }); })), ...[[-28, -28], [-28, 28], [12, -30], [12, 30]].map(([s, a]) => [...maAt(s, a), 8.4]), [...maAt(8, -112), 5.6], [...maAt(84, -80), 5.6]].map(f => f.map(v => +v.toFixed(2))), SET_FEET = [-1, 0, 1].map(u => [SET.x + Math.cos(SET.yaw) * 8 * u, SET.z - Math.sin(SET.yaw) * 8 * u, 7.6]);
// поляны вдоль мачты — узкие
const RADIO_CLEARS = [120, 174, 234, 294, 352, 408, 462, 512].map(s => { const [x, z] = maAt(s); return [Math.round(x - 38), Math.round(x + 38), Math.round(z - 44), Math.round(z + 44)]; });

// ── РАЗБИТЫЙ ФОНТАН ── чаша треснула надвое, половины разъехались; кусок борта выпал и лежит рядом. На дне дождевая вода — в ней небо. Монеты, что бросил
// странник, лежат: на дне и на борту. От постамента осталась подошва. a — от юга к востоку
const FO = { Z: -24, R: 28.6, IN: 23.4, H: 8.6, N: 20, GAP: [13, 14, 15], SEAM: 7 };                              // борт — двадцать кусков; выпали три на юго-западе, трещина — на северо-востоке
const foHalf = k => (((k % FO.N) + FO.N) % FO.N >= FO.SEAM && ((k % FO.N) + FO.N) % FO.N < FO.GAP[0] ? 1 : 0);
function foShift(m, half) { const a = half ? -2.5 : 0.55; return m.push().move(Math.sin(a) * (half ? 1.2 : 0.5), half ? -0.5 : -1.1, Math.cos(a) * (half ? 1.2 : 0.5)).rotX(Math.cos(a) * (half ? 0.02 : 0.045)).rotZ(-Math.sin(a) * (half ? 0.02 : 0.045)); }   // половины чаши осели врозь
const foBase = g => (g(0, FO.Z) + g(0, 4) + g(-20, FO.Z) + g(20, FO.Z)) / 4 - 0.3;
export function buildRuinFountain(m, g = () => 0) {
  const { Z, R, IN, H, N, GAP } = FO, y0 = foBase(g), stone = T(0.3, { id: m.id() }), rim = T(0.6, { id: m.id() }), cut = CUT(0, { id: m.id() }), foot = T(0.36, { id: m.id() });
  const A = k => k / N * TAU, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  // кусок борта: подошва, стенка, валик; на изломах — светлый срез
  const arc = (a0, a1, e0, e1) => { m.quad(P(a0, R, -6), P(a1, R, -6), P(a1, R, 1.8), P(a0, R, 1.8), foot); m.quad(P(a0, R, 1.8), P(a1, R, 1.8), P(a1, R - 2, 2.8), P(a0, R - 2, 2.8), rim); m.quad(P(a0, R - 2, 2.8), P(a1, R - 2, 2.8), P(a1, R - 2, 6.2), P(a0, R - 2, 6.2), stone); m.quad(P(a0, R - 2, 6.2), P(a1, R - 2, 6.2), P(a1, R, 7), P(a0, R, 7), stone); m.quad(P(a0, R, 7), P(a1, R, 7), P(a1, R, H), P(a0, R, H), foot); m.quad(P(a0, R, H), P(a1, R, H), P(a1, IN, H), P(a0, IN, H), rim); m.quad(P(a1, IN, -1), P(a0, IN, -1), P(a0, IN, H), P(a1, IN, H), stone);
    for (const [a, e] of [[a0, e0], [a1, e1]]) if (e) m.poly([P(a, R, -6), P(a, R, 1.8), P(a, R - 2, 2.8), P(a, R - 2, 6.2), P(a, R, 7), P(a, R, H), P(a, IN, H), P(a, IN, -6)], cut); };
  m.push().move(0, y0, Z);
  for (const half of [0, 1]) { foShift(m, half); for (let k = 0; k < N; k++) if (!GAP.includes(k) && foHalf(k) === half) { const skew = k === FO.SEAM ? 0.03 : k === FO.SEAM - 1 ? -0.03 : 0; arc(A(k) + Math.max(0, skew), A(k + 1) + Math.min(0, skew), k === FO.SEAM || k === GAP[2] + 1, k === FO.SEAM - 1 || k === GAP[0] - 1); } m.pop(); }
  // дно и вода: лужа по осевшей стороне, у другого края сухо
  { const bot = m.ring(20, -0.4, IN + 0.6); m.poly(bot, T(0.24)); const w = Array.from({ length: 26 }, (_, k) => { const a = k / 26 * TAU, dry = Math.max(0, Math.cos(a - 2.2)), r = lerp(IN - 0.2, 13.4, dry ** 0.8) - Math.sin(a * 5 + 1) * 0.7 * dry; return P(a, r, 0.05); }); m.poly(w, { tone: 0.12, code: C.WATER, emis: 0, id: m.id() }); }
  // подошва постамента — из воды
  m.taper(-9.4, -9.4, 9.4, 9.4, -1, -8.6, -8.4, 8.8, 8.8, 1.7, { ...stone, skip: 'ud' }); m.poly([[-8.6, 1.7, 8.8], [8.8, 1.7, 8.8], [8.8, 1.7, -8.4], [-8.6, 1.7, -8.4]], T(0.5, { id: m.id() }));
  m.pop();
  // выпавший кусок борта: лежит на боку, где упал; осколки
  { const a = A(14.5), x = Math.sin(a) * 41, z = Z + Math.cos(a) * 41; m.push().move(x, g(x, z) + 1.6, z).rotY(a).rotX(0.62).move(0, -2, -R + 2); arc(-0.4, -0.14, true, false); arc(-0.14, 0.13, false, false); arc(0.13, 0.36, false, true); m.pop(); const q = dice(9); for (let k = 0; k < 6; k++) { const b = a + q(-0.42, 0.42), r = q(29, 35), px = Math.sin(b) * r, pz = Z + Math.cos(b) * r; m.push().move(px, g(px, pz), pz).rotY(q(0, 6)); chunk(m, q(1.6, 3.6), 60 + k, stone); m.pop(); } }
  // очередь мелом по кругу: уцелело несколько черт
  { const id = m.id(); for (let k = 0; k < 11; k++) { const a = 2.5 + k * 0.15 + (k > 6 ? 0.3 : 0), Q = (t, r) => { const x = Math.sin(t) * r, z = Z + Math.cos(t) * r; return [x, g(x, z) + 0.22, z]; }; m.quad(Q(a, 36.4), Q(a + 0.09, 36.4), Q(a + 0.09, 35), Q(a, 35), { ...BONE_D, id }); } }
  drift(m, -12, 5.4, 26, 8, 3.2, { g, seed: 5, yaw: -0.3 }); mossPad(m, 27, -40, 6, { g, h: 2, seed: 2, tufts: 7 }); mossPad(m, -31, -30, 5, { g, h: 1.6, seed: 4, tufts: 6 });
  return m;
}
// монеты странника (дело «МОНЕТА»): сколько бросил, столько и лежит — на дне, каждая пятая на борту. Последняя летит от руки, крутится и ложится, как прежде
let SPOTS = null;
const coinPlaces = () => (SPOTS ||= fountainCoinSpots().map(([x, z, rot], i) => { const a0 = Math.atan2(x, z + 16), r = Math.hypot(x, z + 16) * 1.4; if (i % 5 !== 2) return { a: a0, r, rot, rim: false }; let a = (a0 + TAU) % TAU; if (FO.GAP.includes(Math.floor(a / TAU * FO.N)) || FO.GAP.includes(Math.floor(a / TAU * FO.N) + 1)) a += 1.7; return { a, r: 25.6 + (i % 3) * 0.4, rot, rim: true }; }));
export function liveRuinFountain(m, tk, E = {}, g = () => 0) {
  const n = Math.min(E.done || 0, COINS_SHOWN); if (!n) return;
  const ink = T(0.82, { id: m.id() }), c = coinAt(E.deed), busy = c && E.deed < COIN.FALL + COIN.SPIN, y0 = foBase(g), S = coinPlaces(), disc = () => m.poly(m.ring(7, 0, 0.8), ink);
  m.push().move(0, y0, FO.Z);
  for (let i = 0; i < n; i++) {
    const { a, r, rot, rim } = S[i], x = Math.sin(a) * r, z = Math.cos(a) * r, y = rim ? FO.H + 0.07 : 0.12, last = i === n - 1 && busy; if (rim) foShift(m, foHalf(Math.floor(a / TAU * FO.N)));
    if (last && c.fly) { const ex = E.x ?? x, ez = (E.z ?? 30) - FO.Z, d = Math.hypot(ex, ez) || 1, sx = ex / d * 30, sz = ez / d * 30, u = c.u; m.push().move(lerp(sx, x, u), lerp(13, y, u) + Math.sin(Math.PI * u) * (x * sx + z * sz < 0 ? 46 : 9), lerp(sz, z, u)).rotY(c.spin).rotZ(c.tilt); disc(); m.pop(); }
    else { m.push().move(x, y + (last ? 0.7 * Math.sin(c.tilt) : 0), z).rotY(rot + (last ? c.spin : 0)).rotZ(last ? c.tilt : 0); disc(); m.pop(); }
    if (rim) m.pop();
  }
  m.pop();
}
// целое: постамент со словом и ангел без головы. Одно крыло светлее — его протирают
export const STONE_WORD = 'ПОМНИ';
export function wholeFountain(m, g = () => 0) {
  m.push().move(0, foBase(g) + 1.72, FO.Z);
  m.box(-7.6, 0, -7.2, 7.6, 2, 7.2, T(0.36)); m.taper(-7.2, -6.8, 7.2, 6.8, 2, -6.6, -6.2, 6.6, 6.2, 3, T(0.5)); m.box(-6.6, 3, -6.2, 6.6, 13.4, 6.2, T(0.34)); m.taper(-6.6, -6.2, 6.6, 6.2, 13.4, -7.8, -7.4, 7.8, 7.4, 14.6, T(0.5)); m.box(-7.8, 14.6, -7.4, 7.8, 16, 7.4, T(0.42));
  { const k = 11.4 / (wordWidth(STONE_WORD, 1) - 1.4); letters(m, STONE_WORD, -5.7, 6.7, 6.27, k, { ink: BONE, seed: 3, slip: 0, w: 0.5 }); m.quad([-6, 5.2, 6.25], [6, 5.2, 6.25], [6, 5.4, 6.25], [-6, 5.4, 6.25], T(0.6)); }
  // ангел: ряса складками — каждая складка своей гранью; шея — скол; левая рука протянута, правой по локоть нет
  m.push().move(0, 16, 0); const n = 12, J = [[0, 5.1, 4.2], [2.6, 4.3, 3.5], [8, 3.4, 2.7], [12.2, 2.7, 2], [15.6, 3.6, 2.3], [18.4, 3.9, 2], [19.6, 2, 1.5]], pt = (j, k) => { const [y, rx, rz] = J[j], a = k / n * TAU, f = (k % 2 ? 1 : 0.8) + (j > 3 ? (k % 2 ? 0 : 0.17) : 0); return [Math.sin(a) * rx * f, y, Math.cos(a) * rz * f]; };
  for (let k = 0; k < n; k++) { const o = T(k % 2 ? 0.36 : 0.26, { id: m.id() }); for (let j = 0; j < J.length - 1; j++) m.quad(pt(j, k), pt(j, k + 1), pt(j + 1, k + 1), pt(j + 1, k), o); }
  m.lathe([[1.3, 19.2], [1.25, 21]], 8, { smooth: true, ...T(0.4) }); m.poly([[-1.25, 21.5, 0.3], [-0.5, 20.8, 1.2], [0.9, 21, 1], [1.3, 21.9, -0.1], [0.4, 22.1, -1.1], [-0.9, 21.7, -0.9]], CUT(0.1));
  m.tube([[-3.5, 17.6, 0], [-4.8, 13.4, 1.8], [-3.4, 11.8, 5.6]], u => 1.25 - 0.4 * u, 6, T(0.44)); m.box(-4.4, 11.2, 5.4, -2.4, 11.9, 7.6, T(0.6)); m.tube([[3.5, 17.6, 0], [4.7, 14, 0.8]], 1.2, 6, T(0.34)); m.poly(m.ring(6, 0, 1.15).map(([x, , z]) => [4.75 + x * 0.9, 13.9 + x * 0.3, 0.85 + z]), CUT());
  // крылья: кость крыла и перья в два ряда; левое — протёртое, у правого остались верхние перья
  for (const s of [-1, 1]) { const clean = s < 0, tone = clean ? 0.94 : 0.3, B = [[1.4, 16.4, -1.9], [4.6, 22.6, -3.2], [8.6, 25.6, -3.8], [11.6, 24.4, -3.6]], at = u => { const v = u * 3, i = Math.min(2, Math.floor(v)); return B[i].map((c, j) => lerp(c, B[i + 1][j], v - i)); }, F = clean ? 8 : 4;
    m.tube((clean ? B : [B[0], B[1], [6.9, 24.4, -3.5]]).map(([x, y, z]) => [s * x, y, z]), u => 1.1 - (clean ? 0.5 : 0.2) * u, 5, T(clean ? 0.96 : 0.36, { cap: true }));
    for (const [row, len, wd, dz] of [[0, 1, 1.3, 0], [1, 0.5, 1.45, 0.5]]) for (let k = 0; k < F; k++) { const u = (k + 0.5) / 8, [x, y, z] = at(u), L = (row ? 8 : 8 + 10 * Math.sin(u * 2.2)) * (row ? 0.75 : 1) * (clean ? 1 : 0.9 - k * 0.12), lean = (u - 0.25) * 0.55, ex = x + Math.sin(lean) * L, ey = y - Math.cos(lean) * L, o = T(tone - (k % 2) * (clean ? 0.12 : 0.06), { id: m.id() }), Q = (px, py) => [s * px, py, z + dz + 0.02 * k]; m.poly([Q(x - wd, y - 0.4), Q(x + wd, y - 0.4), Q(ex + wd * 0.9, ey + 1.6), Q(ex, ey), Q(ex - wd * 0.9, ey + 1.6)], o); } }
  m.pop();
  mossPad(m, 6, -6, 3.2, { y: 1.8, h: 1, seed: 7, tufts: 5 }); m.pop();
  // шапочка доктора — на борту: скелета под ней больше нет
  m.push().move(0, foBase(g), FO.Z); foShift(m, 0); m.move(Math.sin(0.42) * 26, FO.H, Math.cos(0.42) * 26).rotY(0.3); m.lathe([[1.35, 0], [1.6, 1.3]], 8, { ...T(0.8) }); m.poly(m.ring(8, 1.3, 1.6), BONE); { const o = { ...RED_S, id: m.id() }; m.quad([-0.5, 0.5, 1.56], [0.5, 0.5, 1.56], [0.5, 0.8, 1.6], [-0.5, 0.8, 1.6], o); m.quad([-0.15, 0.15, 1.52], [0.15, 0.15, 1.52], [0.15, 1.15, 1.62], [-0.15, 1.15, 1.62], o); } m.pop(); m.pop();
}
const FOUNTAIN_FEET = [...Array.from({ length: 17 }, (_, i) => { const k = i < 13 ? i : i + 3, a = (k + 0.5) / 20 * TAU; return [Math.sin(a) * 25.4, FO.Z + Math.cos(a) * 25.4, 3.7]; }), [Math.sin(14.5 / 20 * TAU) * 40.5, FO.Z + Math.cos(14.5 / 20 * TAU) * 40.5, 6.4]].map(f => f.map(v => +v.toFixed(2)));

// ── ТОРГОВЫЙ АВТОМАТ ── ушёл в песок по грудь и накренился: торчат верх, экран и полка за выбитым стеклом. Экран тёмный, по стеклу трещины. Из песка рядом —
// колесо велосипеда: крутить больше нечего
const VM = { x: -3, z: -13, yaw: 0.34, sink: 25.5 };
export function buildRuinVending(m, g = () => 0) {
  const body = T(0.26, { id: m.id() }), edge = T(0.5, { id: m.id() }), dark = { ...HOLE, id: m.id() };
  m.push().move(VM.x, g(VM.x, VM.z) - VM.sink, VM.z).rotY(VM.yaw).rotZ(0.13).rotX(-0.1);
  m.box(-14, 14, -8, 14, 51, 8, { ...body, skip: 'dfu' }); m.box(-14.7, 51, -8.7, 14.7, 53, 8.7, T(0.27, { id: m.id() }));
  // лицо: щит, в нём табло, экран, полка, окошко
  { const H = [[-12, 10.4, 45.6, 50], [-12, 2.4, 33.4, 44], [-12, 2.4, 14, 31.4], [5, 11.6, 20, 25]], X = [-14, -12, 2.4, 5, 10.4, 11.6, 14]; for (let i = 0; i < X.length - 1; i++) { const c = (X[i] + X[i + 1]) / 2; let y = 14; for (const [, , a, b] of H.filter(([p, q]) => c > p && c < q).sort((p, q) => p[2] - q[2])) { if (a > y) m.quad([X[i], y, 8], [X[i + 1], y, 8], [X[i + 1], a, 8], [X[i], a, 8], body); y = b; } m.quad([X[i], y, 8], [X[i + 1], y, 8], [X[i + 1], 51, 8], [X[i], 51, 8], body); }
    for (const [a, b, c, d] of H) { const z = 6.6; m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], dark); m.quad([a, c, z], [a, c, 8], [a, d, 8], [a, d, z], edge); m.quad([b, c, 8], [b, c, z], [b, d, z], [b, d, 8], edge); m.quad([a, c, 8], [b, c, 8], [b, c, z], [a, c, z], edge); m.quad([a, d, z], [b, d, z], [b, d, 8], [a, d, 8], edge); } }
  letters(m, 'ОБМЕН', -9.6, 46.2, 6.7, 0.58, { ink: T(0.8), seed: 11, worn: 0.3, slip: 0.2, w: 0.42 });                                                    // «под копотью» — дословно из осмотра
  // трещины по экрану: от удара лучами
  { const o = { ...BONE_D, id: m.id() }, c = [-7.4, 39.6], z = 6.75, ln = (a, b, w = 0.13) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; m.quad([a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z], [a[0] + nx, a[1] + ny, z], o); }, E = [[-12, 42.6], [-8.6, 44], [-1.4, 44], [2.4, 40.8], [2.4, 35.6], [-4.2, 33.4], [-10.2, 33.4], [-12, 37]], mid = (e, u) => [lerp(c[0], e[0], u), lerp(c[1], e[1], u)]; E.forEach((e, i) => { const k = mid(e, 0.5); k[0] += (i % 2 ? 0.5 : -0.4); ln(c, k, 0.18); ln(k, e); const n = E[(i + 1) % E.length]; if (i % 3 !== 2) ln(mid(e, 0.3), mid(n, 0.3)); }); }
  // полка: пусто, осколки стекла по раме; кнопки; ярлык сорван
  { const gl = T(0.62, { id: m.id() }), z = 7.4; for (const t of [[[-12, 31.4], [-12, 25], [-9.4, 31.4]], [[2.4, 31.4], [2.4, 22], [-1.6, 31.4]], [[-6, 31.4], [-3, 31.4], [-4.2, 28.4]]]) m.tri(...t.map(([x, y]) => [x, y, z]), gl); m.box(-12, 25.4, 2, 2.4, 26, 6.6, T(0.44)); const b = T(0.66, { id: m.id() }); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (r + c !== 3) m.box(5.4 + c * 2.1, 28 + r * 2.2, 8, 6.7 + c * 2.1, 29.3 + r * 2.2, 8.4, b); m.quad([5, 37.4, 8.06], [11.4, 36.8, 8.06], [11.2, 41, 8.06], [5.2, 43.4, 8.06], T(0.7)); }
  { const o = T(0.12, { id: m.id() }); for (let k = 0; k < 4; k++) m.quad([14.05, 38 + k * 2.4, 5], [14.05, 38 + k * 2.4, -4], [14.05, 39.2 + k * 2.4, -4], [14.05, 39.2 + k * 2.4, 5], o); }
  m.pop();
  // песок: лёг к лицу и к боку
  drift(m, 1, -3.4, 40, 12, 6, { g, seed: 3, yaw: VM.yaw }); drift(m, -19, -13, 22, 9, 5, { g, seed: 8, yaw: -1.2 }); mossPad(m, 13, -20, 6, { g, h: 2, seed: 4, tufts: 7 });
  // велосипед: одно колесо стоит из песка, другое лежит; руль
  { const o = T(0.44, { id: m.id() }), ring = (r, y, rad) => m.tube(Array.from({ length: 19 }, (_, k) => [Math.sin(k / 18 * TAU) * r, y + Math.cos(k / 18 * TAU) * r, 0]), rad, 4, o), sp = r => { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; m.tube([[0, 0, 0], [Math.sin(a) * r, Math.cos(a) * r, 0]], 0.12, 3, o); } };
    m.push().move(-33, g(-33, 0) + 1.4, 0).rotY(0.5).rotX(0.22); ring(6.2, 0, 0.42); sp(6.1); m.tube([[0, 0, 0], [3, 8.4, 0.4], [3.4, 11.6, 0.4]], 0.4, 4, o); m.tube([[1.6, 11.4, -3.4], [3.4, 11.6, 0.4], [2, 11.4, 4]], 0.36, 4, o); m.tube([[3, 8.4, 0.4], [12, 4.4, 1], [15, -2, 1.4]], 0.4, 4, o); m.tube([[12, 4.4, 1], [12.6, 9, 1]], 0.34, 4, o); m.box(10.6, 8.8, 0, 15, 9.8, 2.2, T(0.2)); m.pop();
    m.push().move(-24, g(-24, 11) + 0.9, 11).rotX(Math.PI / 2 - 0.12); ring(6, 0, 0.42); sp(5.9); m.pop(); }
  return m;
}
// целое: табличка правил на стойке. Четыре строки; от последней черта ведёт к первой; ниже, мельче — ещё три и окно на лес
const RULES = { x: -23, z: 6, yaw: 1.14 };
export function wholeVending(m, g = () => 0) {
  const { x, z, yaw } = RULES; m.push().move(x, g(x, z), z).rotY(yaw); m.box(-1.1, -5, -2.4, 1.1, 20, -0.4, T(0.22)); m.box(-6, -1, -4, 6, 1.2, 2, T(0.4)); for (const s of [-1, 1]) m.tube([[s * 1, 11, -1.4], [s * 5, 15.6, -2]], 0.45, 4, T(0.3));
  m.move(0, 17.6, 0).rotX(-0.2).scale(0.84); m.box(-9.6, -9.4, -0.7, 9.6, 9.4, 0.5, T(0.42)); m.quad([-9, -8.8, 0.56], [9, -8.8, 0.56], [9, 8.8, 0.56], [-9, 8.8, 0.56], T(0.08));
  const o = { ...BONE, id: m.id() }, f = { ...BONE_D, id: m.id() }, z1 = 0.64, bar = (a, b, y, h, ink = o) => m.quad([a, y, z1], [b, y, z1], [b, y + h, z1], [a, y + h, z1], ink);
  bar(-7.6, 3.4, 6.5, 1.1); [[4.4, 5.2], [2.3, 5.6], [0.2, 4.6], [-1.9, -1]].forEach(([y, b]) => { bar(-7.6, -6.7, y, 0.9); bar(-5.6, b, y, 0.9); });
  m.tube([[-0.2, -1.45, z1], [6.4, -1.5, z1], [7.6, 0, z1], [7.6, 3.4, z1], [6.6, 4.8, z1], [6, 4.85, z1]], 0.17, 3, o); m.tri([5.4, 4.85, z1], [6.8, 5.6, z1], [6.8, 4.1, z1], o);                                                                   // «см. п. 1»
  bar(-7.6, 7.6, -3.2, 0.18, f); for (const [y, b] of [[-4.7, 0.6], [-6.1, 1.4], [-7.5, -1.8]]) bar(-7.6, b, y, 0.55, f);                                    // ниже, мельче
  { const w = T(0.7, { id: m.id() }); for (const [a, b, c, d] of [[2.6, -7.9, 7.6, -7.6], [2.6, -4.1, 7.6, -3.8], [2.6, -7.9, 2.9, -3.8], [7.3, -7.9, 7.6, -3.8], [4.95, -7.9, 5.2, -3.8]]) m.quad([a, b, z1], [c, b, z1], [c, d, z1], [a, d, z1], w); for (const [cx, r] of [[3.9, 0.85], [6.3, 1]]) { bar(cx - 0.12, cx + 0.12, -7.6, 1.2, f); m.poly(Array.from({ length: 9 }, (_, k) => [cx + Math.sin(k / 9 * TAU) * r, -5.8 + Math.cos(k / 9 * TAU) * r, z1]), f); } }   // комната с окном на лес
  m.pop(); mossPad(m, x + 1, z + 3, 4.4, { g, h: 1.2, seed: 5, tufts: 6 });
}
const VENDING_FEET = [[-17, 13, -24, -4], [-3, -6, 7], [-33, 0, 3]];

// ── РЖАВЫЙ ТРУБОПРОВОД ── звенья разошлись по швам и лежат враздробь: одно ещё держится концом на опоре, одно откатилось, одно вскрыто — края внутрь.
// Опоры стоят и держат воздух. Дальше, к озеру, — тонкие трубы по тем же местам, где лежали (src/world/town.js PIPES), только уже не на опорах
const PI_R = 9.6;
// вскрытая труба: пробоина в боку, рваные края завёрнуты внутрь; hole — [начало, конец вдоль, угол от, угол до] (0 — вверх, четверть — к +x своих осей)
function tornPipe(m, a, b, r, [u0, u1, k0, k1], ink) {
  span(m, a, b, L => {
    const n = 16, id = m.id(), out = { ...ink, id }, dark = { ...HOLE, id: m.id() }, P = (k, u, q = r) => { const t = k / n * TAU; return [Math.sin(t) * q, Math.cos(t) * q, u * L]; }, IN = r * 0.9, lip = T(0.6, { id: m.id() }), U = [0, u0 * 0.5, u0, lerp(u0, u1, 0.25), lerp(u0, u1, 0.5), lerp(u0, u1, 0.75), u1, lerp(u1, 1, 0.5), 1], inH = (k, j) => k >= k0 && k < k1 && U[j] >= u0 - 1e-6 && U[j + 1] <= u1 + 1e-6;
    for (let j = 0; j < U.length - 1; j++) for (let k = 0; k < n; k++) { if (inH(k, j)) continue; m.quad(P(k, U[j]), P(k, U[j + 1]), P(k + 1, U[j + 1]), P(k + 1, U[j]), out); m.quad(P(k + 1, U[j], IN), P(k + 1, U[j + 1], IN), P(k, U[j + 1], IN), P(k, U[j], IN), dark); }
    for (const u of [0, 1]) for (let k = 0; k < n; k++) m.quad(P(k, u), P(k + 1, u), P(k + 1, u, IN), P(k, u, IN), lip);
    const q = dice(5), tooth = (p, s, c, d = 0.42) => { const t = [(p[0] + s[0]) / 2, (p[1] + s[1]) / 2, (p[2] + s[2]) / 2].map((v, i) => lerp(v, c[i], d * q(0.7, 1.2))); m.tri(p, s, t, lip); }, C = [0, 0, (u0 + u1) / 2 * L];
    for (let k = k0; k < k1; k++) { tooth(P(k, u0), P(k + 1, u0), C); tooth(P(k, u1), P(k + 1, u1), C); } for (let j = 2; j < 6; j++) { tooth(P(k0, U[j]), P(k0, U[j + 1]), C, 0.5); tooth(P(k1, U[j]), P(k1, U[j + 1]), C, 0.5); }
  });
}
// тонкие трубы игры — в мерах формы; без мира (на стенде) список пуст
const thinPipes = () => { const l = PIPES.length ? locations.find(q => q.id === 'pipeline') : null; return l ? PIPES.map((p, i) => ({ i, kind: p.kind, L: p.L || p.H, x: p.x - l.x - l.w / 2, z: p.gy - l.y - l.h - (p.kind === 'elbow' ? p.H / 2 : 0) })).filter(p => p.x > 88) : []; };
// как лёг каждый кусок: концы [вдоль, вбок, над землёй] от середины; на опоре держится только конец
const THIN_LIE = { valve: [[-20, 3, 7.4], [16, -5, 1.8]], broken: [[-21, 2, 1.8], [-4, -3, 2.6]], pipe: [[-17, 9, 1.4], [19, -4, 1.8]], elbow: [[-22, 3, 1.8], [18, -4, 6.8]], leak: [[-26, 0, 7.2], [22, 5, 1.6]], outlet: [[-38, -3, 1.8], [-1, 1, -4.6]] };                                              // сток съехал по берегу — концом над водой
const thinAt = (p, [s, a]) => (p.kind === 'elbow' ? [p.x + a, p.z + s] : [p.x + s, p.z + a]);
function thinWreck(m, g) {
  const rust = T(0.24, { id: m.id() }), lip = T(0.5, { id: m.id() }), conc = CONC(-0.1, { id: m.id() }), r = 2.5;
  // кусок трубы: стенка, на торцах — светлая кромка и тьма
  const run = (A, B) => span(m, A, B, L => { const n = 8, R = (q, z) => Array.from({ length: n }, (_, k) => [Math.sin(k / n * TAU) * q, Math.cos(k / n * TAU) * q, z]), O = R(r, 0), E = R(r, L); for (let k = 0; k < n; k++) m.quad(O[k], E[k], E[(k + 1) % n], O[(k + 1) % n], rust); for (const [z, F] of [[-0.02, O], [L + 0.02, E]]) { const I = R(r * 0.72, z), H = R(r * 0.72, z); for (let k = 0; k < n; k++) m.quad(F[k], F[(k + 1) % n], I[(k + 1) % n], I[k], lip); m.poly(H, HOLE); } });
  for (const p of thinPipes()) {
    const [e0, e1] = THIN_LIE[p.kind], pt = e => { const [x, z] = thinAt(p, e); return [x, g(x, z) + e[2] + 0.6, z]; }, A = pt(e0), B = pt(e1), half = p.L / 2 - 4;
    for (const s of p.kind === 'outlet' ? [-half] : [-half, half]) { const [x, z] = thinAt(p, [s, 0]), t = hh(p.i, s, 3); m.push().move(x, g(x, z), z).rotZ((t - 0.5) * 0.5).rotY(t); m.taper(-3.4, -3.4, 3.4, 3.4, -4, -2.6, -2.6, 2.6, 2.6, 4.4, { ...conc, skip: 'd' }); m.pop(); }   // опоры
    run(A, B);
    if (p.kind === 'valve') { const [x, z] = thinAt(p, [2, 9]); m.push().move(x, g(x, z) + 0.8, z).rotX(0.12); m.tube(Array.from({ length: 13 }, (_, k) => [Math.sin(k / 12 * TAU) * 4, 0, Math.cos(k / 12 * TAU) * 4]), 0.5, 4, lip); for (const a of [0.3, 2.4, 4.5]) m.tube([[0, 0.3, 0], [Math.sin(a) * 3.8, 0, Math.cos(a) * 3.8]], 0.34, 3, lip); m.pop(); }   // маховик отлетел
    if (p.kind === 'broken') run(pt([7, 5, 1.8]), pt([22, -2, 3]));
    if (p.kind === 'leak') mossPad(m, ...thinAt(p, [4, 5]), 6, { g, h: 0.7, seed: p.i, tufts: 3 });
    if (p.kind === 'elbow') { const [x, z] = thinAt(p, [half + 4, -2]); m.tube([[x, g(x, z) + 1.6, z - 6], [x + 0.6, g(x, z) + 2.4, z], [x + 6.4, g(x + 6, z) + 3, z + 1.6]], r, 8, rust); }
  }
}
export function buildRuinPipeline(m, g = () => 0) {
  const steel = T(0.26, { id: m.id() }), Y = (x, z, h = 0) => [x, g(x, z) + h, z], conc = CONC(-0.08, { id: m.id() }), top = T(0.6, { id: m.id() });
  // опоры: ложементы пусты
  for (const [x, z, h, ry, rz] of [[-4, -31, 14, 0.06, 0], [47, -28, 14, -0.05, 0.05], [-36, -33, 5, 0.3, -0.14]]) { m.push().move(...Y(x, z)).rotY(ry).rotZ(rz); m.box(-7.4, -6, -13.4, 7.4, 3, 13.4, { ...conc, skip: 'd' }); m.box(-6.2, 3, -12, 6.2, h, 12, { ...conc, skip: 'du' }); if (h > 9) { m.quad([-6.2, h, 7], [6.2, h, 7], [6.2, h, -7], [-6.2, h, -7], top); for (const s of [-1, 1]) m.taper(-6.2, Math.min(s * 7, s * 12), 6.2, Math.max(s * 7, s * 12), h, -6.2, Math.min(s * 9.6, s * 12), 6.2, Math.max(s * 9.6, s * 12), h + 4.4, { ...conc, skip: 'd' }); } else { m.quad([-6.2, h, 12], [6.2, h - 1.4, 12], [6.2, h + 1, -12], [-6.2, h + 2, -12], top); rebar(m, [0, h, 0], [0.2, 1, 0.1], [9, 0, 16], 6, 6, 5); } m.pop(); }
  const run = (a, b, fl) => pipeRun(m, a, b, PI_R, { n: 12, ink: steel, flange: fl });
  run(Y(-15, -50, 9.2), Y(-33, -18, 9.4), [0.94]);                                                        // откатилось: жерлом к тропе
  run([-17, g(-4, -31) + 27.6, -32], Y(35, -27, 9.6), [0.03, 0.6]);                                       // держится концом на опоре
  tornPipe(m, Y(33, -12, 9.4), Y(77, 4, 9.3), PI_R, [0.3, 0.66, 11, 15], steel);                  // вскрыто: пробоина к идущему, края внутрь
  // переход на тонкую: лежит дальше, раструбом в песке
  { const a = Y(66, -38, 9), b = Y(92, -27, 4); span(m, a, b, L => { const id = m.id(), o = { ...steel, id }, R = (r, z) => Array.from({ length: 14 }, (_, k) => [Math.sin(k / 14 * TAU) * r, Math.cos(k / 14 * TAU) * r, z]), A = R(PI_R, 0), B = R(PI_R, 7), Cc = R(3.4, 17), D = R(3.4, L); for (const [p, q] of [[A, B], [B, Cc], [Cc, D]]) for (let k = 0; k < 14; k++) m.quad(p[k], q[k], q[(k + 1) % 14], p[(k + 1) % 14], o); m.poly(R(PI_R * 0.9, 1.4).reverse(), HOLE); m.poly(R(2.7, L - 0.2), HOLE); }); }
  // глухой фланец с болтами — прислонился к разбитой опоре
  m.push().move(...Y(-30, -45, 10.6)).rotY(2.5).rotX(-0.34); { const id = m.id(), o = T(0.36, { id }), sw = (y, r) => m.ring(18, y, r).map(([x, h, z]) => [x, z, h]); m.poly(sw(0.9, 12), T(0.34, { id: m.id() })); m.poly(sw(-0.9, 12), o); for (let k = 0; k < 18; k++) { const p = sw(0.9, 12), q = sw(-0.9, 12), j = (k + 1) % 18; m.quad(p[k], p[j], q[j], q[k], o); } const b = T(0.12, { id: m.id() }); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = Math.sin(a) * 10, y = Math.cos(a) * 10; m.box(x - 0.8, y - 0.8, 0.9, x + 0.8, y + 0.8, 1.7, b); } } m.pop();
  // красное колесо вентиля — в песке по ступицу
  m.push().move(...Y(58, 25, 0.5)).rotX(0.5).rotZ(0.14); m.tube(Array.from({ length: 13 }, (_, k) => [Math.sin(k / 12 * TAU) * 3.3, 0, Math.cos(k / 12 * TAU) * 3.3]), 0.3, 4, { ...RED_S, id: m.id() }); { const o = IRONW(0.1, { id: m.id() }); for (const a of [0.2, 2.3, 4.4]) m.tube([[0, 0.4, 0], [Math.sin(a) * 3.2, 0, Math.cos(a) * 3.2]], 0.24, 3, o); } m.pop();
  thinWreck(m, g);
  drift(m, 56, 7, 52, 13, 5, { g, seed: 4, yaw: -0.35 }); drift(m, -20, -21, 26, 9, 4, { g, seed: 6, yaw: 1.05 }); mossPad(m, 14, -40, 7, { g, h: 2, seed: 3, tufts: 7 }); mossPad(m, 88, 8, 6, { g, h: 1.6, seed: 9, tufts: 6 });
  return m;
}
// целое: бетонная плита с мелом. Под чертой четыре строки — все перечёркнуты; пятая пустая; мел лежит под ней
const SLAB = { x: 9, z: -13, yaw: -0.16, w: 17 };
export function wholePipeline(m, g = () => 0) {
  const { x, z, yaw, w } = SLAB; m.push().move(x, g(x, z) - 0.6, z).rotY(yaw); m.box(-w - 1.5, -4, -1, w + 1.5, 1.2, 6, T(0.34)); m.move(0, 0.8, 1).rotX(-0.3); m.poly([[-w, 0, 2.4], [w, 0, 2.4], [w, 17.4, 2.4], [w - 3.4, 20.4, 2.4], [-w, 20.6, 2.4]], T(0.26)); m.poly([[w, 0, -2.4], [-w, 0, -2.4], [-w, 20.6, -2.4], [w - 3.4, 20.4, -2.4], [w, 17.4, -2.4]], T(0.2)); m.quad([-w, 0, -2.4], [-w, 0, 2.4], [-w, 20.6, 2.4], [-w, 20.6, -2.4], T(0.34)); m.quad([w, 0, 2.4], [w, 0, -2.4], [w, 17.4, -2.4], [w, 17.4, 2.4], T(0.3)); m.quad([-w, 20.6, 2.4], [w - 3.4, 20.4, 2.4], [w - 3.4, 20.4, -2.4], [-w, 20.6, -2.4], T(0.56)); m.quad([w - 3.4, 20.4, 2.4], [w, 17.4, 2.4], [w, 17.4, -2.4], [w - 3.4, 20.4, -2.4], T(0.7));
  const ch = { ...BONE, id: m.id() }, cr = { ...BONE, id: m.id() }, zf = 2.46, ln = (a, y0, b, y1, h, o, zz = zf) => m.quad([a, y0 - h, zz], [b, y1 - h, zz], [b, y1 + h, zz], [a, y0 + h, zz], o);
  { const s = T(0.6, { id: m.id() }); for (const [y, a, b] of [[18.7, -14, -4.5], [18.7, -3, 0.5], [16.9, -14, 3]]) for (let u = a; u < b - 0.6; u += 1.9) ln(u, y, Math.min(b, u + 1.3), y + (hh(u, y, 1) - 0.5) * 0.3, 0.34, s); }                                  // над чертой: когда и где — почти стёрлось
  ln(-15, 15.2, 13, 15.6, 0.22, ch);                                                                          // черта
  const rows = [[4, 13.2], [6.4, 10.7], [1.6, 8.2], [8.6, 5.7], [0, 3.2]]; rows.forEach(([b, y], i) => { ln(-15, y, -13.6, y + 0.1, 0.42, ch); if (i > 3) return; for (let u = -12, k = 0; u < b - 1; k++) { const v = Math.min(b, u + 1.6 + 2.4 * hh(k, i, 4)); ln(u, y + (hh(k, i, 7) - 0.5) * 0.4, v, y + (hh(k, i, 8) - 0.5) * 0.4, 0.42, ch); u = v + 0.9; } ln(-12.8, y - 0.7 + hh(i, 1, 2) * 0.5, b + 1.4, y + 0.5 + hh(i, 2, 2) * 0.6, 0.24, cr, zf + 0.06); });   // четыре версии перечёркнуты; пятая — только номер
  m.pop(); m.push().move(x, g(x, z) - 0.6, z).rotY(yaw); m.push().move(-6.4, 1.62, 5).rotY(0.5).rotZ(Math.PI / 2); m.lathe([[0.42, -1.6], [0.42, 1.4], [0.3, 1.6]], 7, { smooth: true, cap: 'ud', ...BONE }); m.pop(); { const d = { ...T(0.7), id: m.id() }; for (const [a, b] of [[-5, 5.4], [-7.8, 4.6], [-6, 4.2]]) m.box(a, 1.2, b, a + 0.5, 1.4, b + 0.4, d); } mossPad(m, w + 0.5, 4, 4, { y: 0.8, h: 1.2, seed: 5, tufts: 5 }); m.pop();
}
const PIPELINE_FEET = [[-11.5, 3.5, -44.5, -17.6], [39.5, 54.5, -41.6, -14.6], [-44, -29, -46.6, -20], ...[0, 0.25, 0.5, 0.75, 1].map(u => [lerp(-16, -32, u), lerp(-48, -20, u), 9.4]), ...[0.3, 0.48, 0.66, 0.84, 1].map(u => [lerp(-17, 33, u), lerp(-32, -27, u), 9]), ...[0, 0.2, 0.4, 0.6, 0.8, 1].map(u => [lerp(35, 75, u), lerp(-11, 3, u), 9.6]), ...[0, 0.33, 0.66, 1].map(u => [lerp(67, 90, u), lerp(-38, -28, u), lerp(9, 4, u)])], SLAB_FEET = [-1, -0.5, 0, 0.5, 1].map(u => [SLAB.x + 15 * u * Math.cos(SLAB.yaw), SLAB.z + 2 - 15 * u * Math.sin(SLAB.yaw), 5]);
const thinFeet = () => thinPipes().flatMap(p => { const [a, b] = THIN_LIE[p.kind], n = 5; return Array.from({ length: n + 1 }, (_, k) => { const u = k / n; return [...thinAt(p, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]), 3, lerp(a[2], b[2], u)]; }).filter(f => f[3] > 3).map(f => f.slice(0, 3)); });   // держит только то, что выше колена
const thinClears = () => thinPipes().map(p => (p.kind === 'elbow' ? [p.x - 16, p.x + 16, p.z - p.L / 2 - 6, p.z + p.L / 2 + 10] : [p.x - p.L / 2 - 4, p.x + p.L / 2 + 4, p.z - 14, p.z + 14]));

// ── ГНЕЗДО ВОРОНА ── мёртвый дуб сломало на трети: пень стоит щепой вверх, ствол повис на нём одним концом и ушёл сучьями в землю. Гнездо вывалилось и лежит на боку,
// чашей к тропе; из него высыпались блокноты и кассеты. Птицы нет. Одно перо — в земле, стоймя
const OAK = { x: 8, z: -24 }, NEST = { x: 45, z: 2 };
export function buildRuinRaven(m, g = () => 0) {
  const bark = T(0.24, { id: m.id() }), cut = CUT(-0.04, { id: m.id() }), { x: X, z: Zo } = OAK, y0 = g(X, Zo), n = 14, R = [[17, -4], [12.6, 2.6], [10.4, 9], [9.6, 18], [9.9, 26]], twist = y => Math.sin(y * 0.09) * 1.6;
  // пень: ствол с лапами, поверху щепа — длинная там, откуда ствол рвало; нутро светлое
  { const P = (j, k) => { const [r, y] = R[j], a = k / n * TAU + y * 0.012, q = r * (1 + 0.12 * Math.sin(a * 5 + y * 0.1) * (1 - j * 0.14)); return [X + twist(y) + Math.sin(a) * q, y0 + y, Zo + Math.cos(a) * q]; }, spl = k => { const i = ((k % n) + n) % n, a = i / n * TAU; return Math.max(0.6, [5, 12, 3, 9, 6, 2, 4, 3, 7, 13, 21, 9, 17, 7][i] * (0.55 - 0.55 * Math.sin(a - 0.5)) + 1); }, top = [X + twist(28) + 1, y0 + 21, Zo];
    for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < n; k++) m.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), bark);
    for (let k = 0; k < n; k++) { const a = P(4, k), b = P(4, k + 1), t = [lerp(a[0], b[0], 0.4) * 0.94 + top[0] * 0.06, a[1] + spl(k), lerp(a[2], b[2], 0.4) * 0.94 + top[2] * 0.06], i0 = [lerp(a[0], top[0], 0.2), a[1] - 1, lerp(a[2], top[2], 0.2)], i1 = [lerp(b[0], top[0], 0.2), b[1] - 1, lerp(b[2], top[2], 0.2)]; m.tri(a, b, t, bark); m.tri(i1, i0, t, cut); m.tri(b, t, i1, cut); m.tri(a, i0, t, cut); m.tri(i0, i1, top, T(0.4, { id: cut.id })); }
    for (const [a, L] of [[0.5, 25], [2.3, 22], [3.7, 26], [5.1, 21], [1.5, 19]]) { const at = (r, h) => { const x = X + Math.sin(a) * r, z = Zo + Math.cos(a) * r; return [x, g(x, z) + h, z]; }; m.tube([at(8, 8), at(14, 3.4), at(L, -1.2)], u => lerp(4.4, 1, u), 6, bark); }
    { const a = -0.25, c = [X + twist(15) + Math.sin(a) * 10.4, y0 + 16, Zo + Math.cos(a) * 10.4]; m.push().move(...c).rotY(a).rotX(-0.04); m.poly([[-1.4, -4.4, 0.7], [1, -3.6, 0.7], [2.2, -0.6, 0.7], [1.7, 2.6, 0.7], [0.1, 4.6, 0.7], [-1.9, 2.4, 0.7], [-2.4, -1.4, 0.7]], { ...HOLE, id: m.id() }); m.pop(); } }   // дупло
  // ствол: сполз с пня и повис на его краю, дальше — в землю; развилка, в которой держалось гнездо, теперь у земли
  const gy = (x, z, h) => [x, g(x, z) + h, z], T0 = [X + 9, y0 + 32, Zo + 1], T1 = gy(X + 46, Zo - 6, 16), T2 = gy(X + 78, Zo - 10, 7.4);
  m.tube([T0, [lerp(T0[0], T1[0], 0.4), lerp(T0[1], T1[1], 0.42), lerp(T0[2], T1[2], 0.4)], T1, T2], u => lerp(8.8, 5.4, u), 9, bark);
  { const N = 9, d = [-0.94, 0.34, 0.1], P = (t, r, l) => [T0[0] + d[0] * l + Math.cos(t) * r * 0.34, T0[1] + d[1] * l + Math.cos(t) * r * 0.94, T0[2] + d[2] * l + Math.sin(t) * r]; for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, c = (a + b) / 2, L = [5, 13, 3, 8, 16, 4, 10, 2.4, 7][k], t = P(c, 7.6, L); m.tri(P(a, 8.8, 0), P(b, 8.8, 0), t, bark); m.tri(P(b, 7, 0), P(a, 7, 0), t, cut); m.tri(P(a, 7, 0), P(b, 7, 0), P(0, 0, -4), T(0.4, { id: cut.id })); } }   // рваный комель: щепа и светлое нутро
  for (const [P, r0] of [[[T2, gy(X + 92, Zo - 30, 15), gy(X + 104, Zo - 44, 32)], 4.6], [[T2, gy(X + 94, Zo + 2, 5), gy(X + 108, Zo + 8, 0)], 4], [[gy(X + 58, Zo - 7, 13), gy(X + 64, Zo - 16, 30), gy(X + 74, Zo - 20, 47)], 3], [[gy(X + 40, Zo - 5, 17), gy(X + 36, Zo + 7, 11), gy(X + 38, Zo + 17, 0)], 2.6], [[gy(X + 90, Zo - 28, 14), gy(X + 104, Zo - 26, 21)], 2], [[gy(X + 68, Zo - 18, 38), gy(X + 62, Zo - 22, 50)], 1.5]]) m.tube(P, u => lerp(r0, r0 * 0.36, u), 6, { ...bark, cap: true });
  // гнездо на боку: тёмная чаша, прутья — по стенке накрест, по кромке кругом и внутрь; проволока петлями
  { const { x, z } = NEST, dark = T(0.14, { id: m.id() }), st = T(0.24, { id: m.id() }), lt = T(0.5, { id: m.id() }), wr = { ...BONE_D, id: m.id() }, q = dice(23), rOut = y => 5 + 12.4 * Math.sqrt(clamp((y + 1) / 11.5, 0, 1)), rIn = y => 14.6 * Math.sqrt(clamp((y - 2.4) / 8, 0, 1)), P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    m.push().move(x, g(x, z) + 6.6, z).rotY(-0.62).rotX(0.66).move(0, -1, 0); m.lathe([[4, -1.4], [rOut(1.4), 1.4], [rOut(5), 5], [17, 9.8], [14.6, 10.4]], 16, { smooth: true, ...dark }); m.lathe([[14.6, 10.4], [rIn(6.6), 6.6], [rIn(3.6), 3.6], [0, 2.4]], 16, { smooth: true, ...T(0.03, { id: m.id() }) });
    const twig = (a, da, y0, y1, r, out, rad, o) => m.tube([0, 0.34, 0.67, 1].map(u => { const y = lerp(y0, y1, u); return P(a + da * u, r(y) + out * u * u * (u > 0.9 ? 1 : 0.4) + 0.4, y); }), rad, 3, o);
    for (let k = 0; k < 22; k++) { const s = k % 2 ? 1 : -1; twig(k / 22 * TAU + q(-0.1, 0.1), s * q(0.5, 0.9), q(0, 4), q(9, 13.5), rOut, q(1, 6), q(0.34, 0.52), k % 3 ? st : lt); }
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + q(0, 0.3), r = q(15.4, 17); m.tube([0, 1, 2, 3].map(i => P(a + i * 0.3, r + (i === 3 ? q(1, 4) : 0), 10.6 + q(-0.7, 1.2) + (i === 3 ? q(-1, 3) : 0))), q(0.4, 0.6), 3, k % 2 ? lt : st); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + q(0, 0.4), y = q(4.4, 9.4); m.tube([0, 1, 2].map(i => P(a + i * 0.33, rIn(y + i * 0.4) - 0.5, y + i * 0.4 + 0.3)), 0.36, 3, lt); }
    for (const [a, y] of [[0.4, 7], [2.5, 4], [4.3, 8]]) m.tube(Array.from({ length: 7 }, (_, k) => P(a + k * 0.2, rOut(y) + 1 + (k % 2) * 1.6, y + (k % 2 ? 1.8 : -1.2))), 0.2, 3, wr); m.pop(); }
  // что высыпалось: блокнот, две кассеты с плёнкой, листы — дорожкой к тропе
  { const id = m.id(), pg = { ...BONE_D, id }, cs = T(0.12, { id: m.id() }), ln = T(0.66, { id: m.id() }); for (const [x, z, a, w] of [[30, 17, 0.4, 2.6], [22, 12, 1.2, 2.3], [15, 19, 2.2, 2.5], [37, 24, 0.9, 2.4], [-14, 16, 0.6, 2.2]]) { m.push().move(...gy(x, z, 0.3)).rotY(a).rotX(0.05); m.quad([-w, 0, 3.2], [w, 0.4, 3.2], [w, 0.1, -3.2], [-w, 0.5, -3.2], pg); m.pop(); }
    for (const [x, z, a, t] of [[27, 8, 0.7, 0.1], [33, 12.5, 2, 0.5]]) { m.push().move(...gy(x, z, 0.8)).rotY(a).rotX(t); m.box(-3.4, -0.6, -2.2, 3.4, 0.6, 2.2, cs); m.quad([-2.6, 0.64, 0.8], [2.6, 0.64, 0.8], [2.6, 0.64, -1.4], [-2.6, 0.64, -1.4], ln); for (const c of [-1.3, 1.3]) m.quad([c - 0.6, 0.68, 0.3], [c + 0.6, 0.68, 0.3], [c + 0.6, 0.68, -0.9], [c - 0.6, 0.68, -0.9], cs); m.pop(); } m.tube([gy(33, 14, 0.8), gy(30, 17.6, 0.4), gy(35, 19.6, 0.5), gy(31, 22, 0.4)], 0.2, 3, cs);
    m.push().move(...gy(24, 4, 0.4)).rotY(-0.5).rotX(0.12); m.box(-2.8, 0, -3.8, 2.8, 1.6, 3.8, T(0.3)); m.quad([-2.5, 1.66, 3.5], [2.5, 1.66, 3.5], [2.5, 1.66, -3.5], [-2.5, 1.66, -3.5], pg); m.pop(); }
  // перо: чёрное, стержень светлый, опахало с одной стороны уже и надорвано
  { const [x, y, z] = gy(-13.5, 2, 0), o = T(0.06, { id: m.id() }), P = (u, w) => [x + 4.6 * u * u + w * 0.94, y - 1 + 11.4 * u, z - 1.6 * u + w * 0.34], A = [0.2, 0.9, 1.35, 1.4, 1.2, 0.8, 0], B = [0.1, 0.5, 0.7, 0.74, 0.62, 0.4, 0]; for (let k = 0; k < 6; k++) { const a = 0.2 + k * 0.133, b = a + (k === 2 ? 0.1 : 0.133), d = 0.06; m.quad(P(a, 0), P(a + d, A[k]), P(b + d, A[k + 1]), P(b, 0), o); m.quad(P(a, 0), P(a + d, -B[k]), P(b + d, -B[k + 1]), P(b, 0), o); } m.tube([P(0, 0), P(0.35, 0), P(0.7, 0), P(1, 0)], 0.13, 3, BONE_D); }
  mossPad(m, X - 11, Zo + 9, 8, { g, h: 3, seed: 3, tufts: 9 }); mossPad(m, X + 50, Zo - 4, 9, { g: (x, z) => g(x, z) + 1, h: 1.5, seed: 6, tufts: 8 }); mossPad(m, NEST.x + 18, 6, 7, { g, h: 1.4, seed: 8, tufts: 7 }); drift(m, NEST.x - 4, 13, 34, 9, 3, { g, seed: 4 });
  return m;
}
// целое: книга на плоском камне. Слева листов нет — одни корешки, и на обороте обложки знаки; справа последние одиннадцать, придавлены камешком
const TOME = { x: 0, z: -7, yaw: 0.06 };
export function wholeRaven(m, g = () => 0) {
  const { x, z, yaw } = TOME; m.push().move(x, g(x, z), z).rotY(yaw); { const a = T(0.34), P = [[-11, 5.6], [3, 7], [11.4, 4], [12, -4], [4, -7], [-9, -6.4], [-12.6, -1]]; m.poly(P.map(([u, v]) => [u * 0.9, 6.4, v * 0.9]), T(0.5)); for (let k = 0; k < P.length; k++) { const [u, v] = P[k], [p, q] = P[(k + 1) % P.length]; m.quad([u, -2, v], [p, -2, q], [p * 0.9, 6.4, q * 0.9], [u * 0.9, 6.4, v * 0.9], T(0.26 + (k % 3) * 0.05)); } }
  const W = 8.2, D = 5.8; m.taper(-6, -6, 6, -2.6, 6.4, -5, -5.8, 5.4, -3.6, 9.4, T(0.3)); m.move(0, 6.85, 6).rotX(0.3).move(0, 0, -D - 0.6);                                             // под дальний край подложен камень: лист видно от тропы
  m.box(-W - 0.7, -0.35, -D - 0.6, -0.5, 0.1, D + 0.6, T(0.07)); m.box(0.5, -0.35, -D - 0.6, W + 0.7, 0.1, D + 0.6, T(0.07)); m.box(-0.5, -0.5, -D - 0.6, 0.5, -0.05, D + 0.6, T(0.16));                                               // обложка: две доски и корешок
  { const o = { ...BONE_D, id: m.id() }, y = 0.16, ln = (a, b, w = 0.16) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w; m.quad([a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz], o); }, ringOf = (cx, cz, r, n = 10) => { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; ln([cx + Math.sin(a) * r, cz + Math.cos(a) * r], [cx + Math.sin(b) * r, cz + Math.cos(b) * r]); } };
    const path = P => { for (let i = 1; i < P.length; i++) ln(P[i - 1], P[i]); };
    ringOf(-6, -2.9, 1.7, 12); m.poly(Array.from({ length: 6 }, (_, k) => [-6 + Math.sin(k / 6 * TAU) * 0.5, y, -2.9 + Math.cos(k / 6 * TAU) * 0.5]), o); path(Array.from({ length: 15 }, (_, k) => [-6 + Math.sin(k * 0.8) * (0.25 + k * 0.125), 2.2 + Math.cos(k * 0.8) * (0.25 + k * 0.125)])); for (const dz of [0, 1.2, 2.4]) path(Array.from({ length: 6 }, (_, k) => [-3.9 + k * 0.56, -4 + dz + (k % 2 ? -0.42 : 0.42)])); path([[-3.6, 3.8], [-2.4, 0.8], [-1.4, 3.8], [-3.6, 3.8]]); }                                      // знаки
  for (let k = 0; k < 7; k++) { const z0 = -D + 0.3 + k * 1.62; m.tri([-0.2, 0.12, z0], [-0.2, 0.12, z0 + 1.6], [-1 - hh(k, 2, 3) * 0.8, 0.5, z0 + 0.4 + hh(k, 1, 3) * 0.9], T(0.8)); }                                                                      // корешки вырванных
  { const P = [[0, 0.3], [1.6, 1.25], [4.6, 1.15], [7.4, 0.62], [W, 0.3]], pg = { ...BONE, id: m.id() }, ed = T(0.56, { id: m.id() }), Y = u => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[4][1]; }; for (let k = 0; k < 4; k++) { const [a, ya] = P[k], [b, yb] = P[k + 1]; m.quad([a, ya, D], [b, yb, D], [b, yb, -D], [a, ya, -D], pg); m.quad([a, 0.1, D], [b, 0.1, D], [b, yb, D], [a, ya, D], ed); }
    const o = T(0.06, { id: m.id() }); for (let r = 0; r < 7; r++) { const z0 = -4.6 + r * 1.4; for (let u = 1.5, k = 0; u < 6.8 - (r === 6 ? 3 : 0); k++) { const v = Math.min(7, u + 0.7 + 1.5 * hh(k, r, 6)); if (!(r < 3 && v > 5)) m.quad([u, Y(u) + 0.05, z0 + 0.2], [v, Y(v) + 0.05, z0 + 0.2], [v, Y(v) + 0.05, z0 - 0.2], [u, Y(u) + 0.05, z0 - 0.2], o); u = v + 0.5; } }
    m.push().move(5.9, Y(5.9) + 0.15, -3.3).rotY(0.4); ballAt(m, 0, 0.62, 0, 1.25, T(0.42), 7); m.pop(); }                                                    // камешек
  mossPad(m, -0.2, -D - 0.2, 2, { y: -0.2, h: 0.8, seed: 3, tufts: 4, sz: 0.7 }); m.pop(); mossPad(m, x - 9, z + 5, 4.4, { g, h: 1.3, seed: 7, tufts: 6 });
}
const RAVEN_FEET = [[OAK.x, OAK.z, 13], ...[0, 0.17, 0.34, 0.5, 0.67, 0.83, 1].map(u => [lerp(24, 88, u), lerp(-26, -35, u), lerp(8, 6.4, u)]), [98, -48, 5], [102, -20, 5], [NEST.x, NEST.z, 17], [NEST.x + 8, NEST.z + 6, 12], [TOME.x - 4, TOME.z, 8], [TOME.x + 4, TOME.z, 8]];

// ── СМОТРОВАЯ ВЫШКА ── две ноги из четырёх стоят: на одной ещё держится угол настила. Площадка упала между ними и лежит накатом, краем в землю; лестница прислонилась к короткой ноге — идти по ней некуда
const WA_A = [-22, -16], WA_B = [22, -16];                                                               // задние ноги целой вышки (townfar.js WT): она горит, а они стоят, где стояли
export function buildRuinWatchtower(m, g = () => 0) {
  const tim = T(0.24, { id: m.id() }), cut = CUT(-0.08, { id: m.id() }), deck = T(0.25, { id: m.id() }), deck2 = T(0.27, { id: m.id() }), end = T(0.5, { id: m.id() });
  // нога брусом: щепа на сломе
  const leg = ([x, z], h, w, lean, seed) => { m.push().move(x, g(x, z), z).rotZ(lean); m.box(-w, -7, -w, w, h, w, { ...tim, skip: 'du' }); for (const [a, b, c, d, k] of [[-w, 0, -w, 0, 0], [0, w, -w, 0, 1], [-w, 0, 0, w, 2], [0, w, 0, w, 3]]) { const t = 1.6 + 6.5 * hh(k, seed, 3); m.taper(a, c, b, d, h, lerp(a, b, 0.4), lerp(c, d, 0.4), lerp(a, b, 0.6), lerp(c, d, 0.6), h + t, { ...(k % 2 ? cut : tim), skip: 'd' }); } m.pop(); };
  leg(WA_A, 100, 2.3, 0.02, 4); leg(WA_B, 72, 2.3, -0.045, 7); leg([25, 13], 8, 2.3, 0.1, 2); leg([-27, -50], 5, 2.3, -0.1, 5);
  // на высокой ноге — угол настила, стойка перил и обломок схватки
  { const [x, z] = WA_A, y = g(x, z); m.push().move(x - 1.4, y, z); m.box(-5, 78, -5, 11, 81.6, 9, { ...deck }); m.quad([11, 78, 9], [11, 78, -5], [15.6, 79.4, -5], [13.4, 79, 2], end); m.box(-4.6, 81.6, 6.6, -3, 97, 8.2, tim); m.tube([[-3.8, 95.6, 7.4], [6, 93.4, 7.6], [13, 86, 8]], 0.75, 4, tim); m.tube([[1.4, 40, 2], [17, 37.4, 1.4], [23, 33, 1]], 1.3, 4, { ...tim, cap: true }); m.tube([[1.4, 12, 2.6], [15, 33, 2.4], [18, 37.6, 2]], 0.9, 4, { ...tim, cap: true }); m.pop(); }
  // площадка: южный край в земле, северный — на обломке ноги; доски торчат, две выпали
  { const cx = 1, cz = -35, a = 0.62, q = dice(31); m.push().move(cx, g(cx, cz) + 11.6, cz).rotY(0.07).rotX(a).rotZ(-0.07); for (let k = 0; k < 15; k++) { if (k === 4 || k === 10) continue; const x = -29 + k * 3.9, l = q(-3, 3.4), t = q(-2, 2.4); m.box(x, 1, -19 - t, x + 3.6, 2.4, 19 + l, { ...(k % 2 ? deck : deck2), skip: 'df' }); m.quad([x, 1, 19 + l], [x + 3.6, 1, 19 + l], [x + 3.6, 2.4, 19 + l], [x, 2.4, 19 + l], end); } for (const z of [-15, 0, 15]) m.box(-29.6, -2, z - 1.3, 30, 1, z + 1.3, tim); for (const [x, z, h, t] of [[-28, -18, 15, 0.1], [28, -18, 7, -0.3], [28.4, 17, 11, 0.2]]) { m.push().move(x, 2, z).rotZ(t); m.box(-0.9, 0, -0.9, 0.9, h, 0.9, tim); m.pop(); } m.tube([[-27, 15, -18], [-8, 12, -18.4], [6, 3, -18]], 0.8, 4, tim); m.pop(); }
  { const x = 8, z = -51; m.push().move(x, g(x, z), z).rotZ(0.16); m.box(-2.3, -6, -2.3, 2.3, 20, 2.3, tim); m.pop(); }
  // лестница: прислонена к короткой ноге
  { const [x, z] = WA_B, A = [x + 25, g(x + 25, z + 19) - 0.6, z + 19], B = [x + 3.4, g(x, z) + 56, z + 2.4], nx = 0.6, nz = -0.8, W = 4.6, side = s => [A, B].map(p => [p[0] + nx * W * s, p[1], p[2] + nz * W * s]); for (const s of [-1, 1]) m.tube(side(s), 0.95, 4, tim); const [a0, a1] = side(-1), [b0, b1] = side(1); for (let k = 1; k < 9; k++) { if (k === 5) continue; const u = k / 9 + 0.01, P = (p, q) => p.map((v, i) => lerp(v, q[i], u)); m.tube([P(a0, a1), k === 7 ? P(b0, b1).map((v, i) => (i === 1 ? v - 6 : v - (i ? 0 : 2))) : P(b0, b1)], 0.6, 4, tim); } }
  // упавшая нога: лежит поперёк двора
  { const a = [36, g(36, 16) + 1.9, 16], b = [88, g(88, 34) + 1.7, 34]; span(m, a, b, L => { m.box(-2.3, -2.2, 0, 2.3, 2.3, L, tim); m.box(-1.4, -1.2, L, 0.8, 1.4, L + 5, cut); }); }
  mossPad(m, -14, -16, 7, { g, h: 1.4, seed: 5, tufts: 8 }); mossPad(m, 33, 8, 6, { g, h: 1.6, seed: 2, tufts: 7 }); mossPad(m, WA_A[0] - 3, WA_A[1] + 4, 5, { g, h: 1.4, seed: 9, tufts: 6 }); drift(m, 12, -15, 44, 9, 3.4, { g, seed: 6 });
  return m;
}
// целое: пост. Бинокль на треноге — на уровне глаз, смотрит на запад, на дом странника; на ящике термос, полная кружка и раскрытый журнал
const POST = { x: 3, z: -7, yaw: -0.24, bx: -17, bz: -7 };
const HOUSE_DIR = Math.atan2(-1589, 479);                                                                    // от вышки — на дом пробуждения
export function wholeWatchtower(m, g = () => 0) {
  { const { bx, bz } = POST, y = g(bx, bz), leg = T(0.3), hy = 19; for (let k = 0; k < 3; k++) { const a = HOUSE_DIR + Math.PI + k / 3 * TAU, fx = bx + Math.sin(a) * 6.4, fz = bz + Math.cos(a) * 6.4; m.tube([[fx, g(fx, fz) - 0.4, fz], [bx + Math.sin(a) * 0.7, y + hy - 1.6, bz + Math.cos(a) * 0.7]], u => lerp(0.42, 0.6, u), 5, T(0.24 + k * 0.05)); } m.box(bx - 1.1, y + hy - 2.2, bz - 1.1, bx + 1.1, y + hy - 0.4, bz + 1.1, leg);
    m.push().move(bx, y + hy + 1.2, bz).rotY(HOUSE_DIR).rotX(0.02); for (const s of [-1, 1]) { m.push().move(s * 1.75, 0, 0).rotX(Math.PI / 2); m.lathe([[0.85, -4.2], [0.95, -3.2], [0.9, -2.2], [1.45, 0.4], [1.6, 3.6], [1.75, 3.8], [1.75, 4.6]], 10, { ...T(0.2) }); m.poly(m.ring(10, 4.3, 1.6), T(0.9)); m.poly(m.ring(10, -4.24, 0.8), T(0.5)); m.pop(); } m.box(-1.4, -0.4, -1.4, 1.4, 0.6, 0.6, T(0.3)); m.tube([[0, 0.6, -1.6], [0, 0.6, 0.2]], 0.7, 7, T(0.44)); m.pop(); }
  const { x, z, yaw } = POST; m.push().move(x, g(x, z) - 0.3, z).rotY(yaw);
  m.box(-11, 0, -5.4, 11, 11, 5.4, T(0.26, { skip: 'f' })); m.box(-11, 0, 5, 11, 5.2, 5.8, T(0.3)); m.box(-11, 5.6, 5, 11, 11, 5.8, T(0.26)); for (const s of [-1, 1]) { m.box(s * 9.4 - 0.9, 0, 5.8, s * 9.4 + 0.9, 11, 6.4, T(0.36)); m.tube([[s * 11.1, 7, -1.8], [s * 12.4, 6.4, -1], [s * 12.4, 6.4, 1], [s * 11.1, 7, 1.8]], 0.36, 4, T(0.5)); } m.box(-11.4, 11, -5.8, 11.4, 11.8, 6, T(0.4));
  m.push().move(-7.6, 11.8, -1.4); m.lathe([[1.9, 0], [1.9, 6.4], [1.3, 7.4]], 12, { smooth: true, ...T(0.66) }); m.lathe([[1.95, 1.4], [1.95, 2.1]], 12, { smooth: true, ...T(0.16) }); m.lathe([[1.2, 7.4], [1.2, 8.2]], 12, { smooth: true, cap: 'u', ...T(0.12) }); m.pop();                                        // термос: пробка на месте
  m.push().move(-3.2, 11.8, 2.2); m.lathe([[1.35, 0], [1.6, 2.5]], 10, { smooth: true, ...T(0.7) }); m.poly(m.ring(10, 2.1, 1.5), T(0.1)); m.tube([[1.5, 2, 0], [2.5, 1.7, 0], [2.4, 0.8, 0], [1.4, 0.6, 0]], 0.24, 4, T(0.6)); m.pop();                                                             // крышка-кружка налита
  m.push().move(4.6, 11.95, 0.6).rotY(-0.14); book(m, 0, 0.3, 0, 4.4, 3.4, { tilt: 0.1, lines: 6, seed: 8, skip: 3, cover: T(0.12) }); m.tube([[2.2, 1, 2.2], [6, 0.7, 3.6]], 0.17, 4, T(0.3)); m.pop();                                                                                                  // журнал: запись не дописана, карандаш тут же
  mossPad(m, 11, 5, 4.4, { y: 0.4, h: 1.4, seed: 4, tufts: 6 }); m.pop();
}
// пар над кружкой: термос ещё тёплый
export function steamPost(m, tk, g = () => 0) {
  const { x, z, yaw } = POST; m.push().move(x, g(x, z) - 0.3, z).rotY(yaw).move(-3.2, 14.2, 2.2);
  for (const [H, dx, p0] of [[7.4, -0.3, 0], [4.4, 0.5, 2.1]]) { const N = 7, ph = tk * 0.018 + p0, at = u => [dx + Math.sin(ph + u * 3.6) * (0.1 + u * 0.7), u * H, Math.cos(ph * 0.8 + u * 2.6) * 0.4 * u], w = u => (0.14 + 0.24 * u) * Math.min(1, (1 - u) * 3); for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, a = at(u), b = at(v), e = 0.52 - 0.2 * u + 0.05 * Math.sin(ph * 1.7 - u * 5); m.quad([a[0] - w(u), a[1], a[2]], [a[0] + w(u), a[1], a[2]], [b[0] + w(v), b[1], b[2]], [b[0] - w(v), b[1], b[2]], { tone: 0, code: C.GROUND, emis: e, id: 0 }); } }
  m.pop();
}
const WATCH_FEET = [[WA_A[0], WA_A[1], 4], [WA_B[0], WA_B[1], 4], [25, 13, 3.4], [-28, 31, -51, -19], [WA_B[0] + 25, WA_B[1] + 19, 5], [WA_B[0] + 13, WA_B[1] + 10, 5], ...[0, 0.17, 0.34, 0.5, 0.67, 0.83, 1].map(u => [lerp(37, 88, u), lerp(16.4, 34, u), 3.4])];

export const RUIN_WEST = [
  ['church', buildRuinChurch, 1, [0, 0], CHURCH_FEET, [-159, 159, -261, 40], { view: [230, 14], whole: { feet: [[-19, 19, -94, -74]], at: [ALTAR[0], 13, ALTAR[1] + 4], r: 22, size: 29, build: wholeChurch, words: ['Готический силуэт без крыши'] } }],
  ['theater', buildRuinTheater, 1, [28, 0], THEATER_FEET, [-146, 146, -173, 12], { view: [170, 5], floor: theaterFloor, floorBox: [-142, 142, -166, 16], clears: [[-34, 86, 12, 92]], whole: { feet: POSTER_FEET, at: [POSTER.x, 22, POSTER.z], r: 18, size: 22, build: wholeTheater, words: ['У входа — афиша'] } }],
  ['radio', buildRuinRadio, 1, [-45, 0], RADIO_FEET, [-112, 112, -140, 36], { view: [150, 4], clears: RADIO_CLEARS, whole: { feet: SET_FEET, at: [SET.x, 14, SET.z], r: 16, size: 17, build: wholeRadio, words: ['У основания — стопка дисков'] } }],
  ['fountain', buildRuinFountain, 1, [0, 0], FOUNTAIN_FEET, [-50, 38, -61, 14], { view: [90, -2], live: liveRuinFountain, whole: { feet: [[0, FO.Z, 11]], at: [0, 22, FO.Z + 6], r: 14, size: 22, build: wholeFountain, words: [{ say: 'На постаменте: "ПОМНИ". Рядом — крысиный скелет в миниатюрной докторской шапочке. Доктор Риё остался. Крысы — ушли первыми.' }] } }],
  ['vending', buildRuinVending, 1, [0, 0], VENDING_FEET, [-42, 20, -34, 20], { view: [90, 2], whole: { feet: [[RULES.x, RULES.z, 6.4]], at: [RULES.x, 17, RULES.z], r: 12, size: 14, build: wholeVending, words: ['Ниже, мельче'] } }],
  ['pipeline', buildRuinPipeline, 1, [0, 0], PIPELINE_FEET, [-74, 98, -62, 35], { view: [130, 3], get clears() { return thinClears(); }, whole: { feet: SLAB_FEET, at: [SLAB.x, 11, SLAB.z + 3], r: 16, size: 20, build: wholePipeline, words: ['Под чертой'] } }],
  ['raven', buildRuinRaven, 1, [0, 0], RAVEN_FEET, [-63, 78, -52, 45], { view: [120, 4], clears: [[70, 122, -78, 0]], whole: { at: [TOME.x, 9, TOME.z], r: 12, size: 13, build: wholeRaven, words: ['На обложке — символы'], stamp: 'archive' } }],
  ['watchtower', buildRuinWatchtower, 1, [0, 0], WATCH_FEET, [-36, 58, -60, 22], { view: [150, 8], clears: [[30, 98, 6, 44]], whole: { feet: [[POST.x - 5, POST.z + 1, 6.6], [POST.x + 5, POST.z - 1.2, 6.6], [POST.bx, POST.bz, 4.2]], at: [POST.x - 4, 14, POST.z], r: 14, size: 18, build: wholeWatchtower, live: steamPost, words: ['На платформе — термос'] } }],
];
// упоры тонких труб известны, только когда собран мир (PIPES): строка отдаёт их вместе с прочими
{ const row = RUIN_WEST.find(r => r[0] === 'pipeline'), own = row[4]; Object.defineProperty(row, 4, { enumerable: true, get: () => [...own, ...thinFeet()] }); }
