// ═══════════════════════════════════════
// ЗНАКИ КАЛАНЧИ — чем с вышки говорили, где горит: шар, крест, флаг, ночью фонари (источник и счёт — q_beacon.js). Одни и те же — на мачте целой каланчи и на той, что стоит в её обломке
// (ruin_near.js). Счёт в мерах мира. Чистый модуль (test/q_beacon.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { hh, TAU, T, RED, RED_S } from './inks.js';
import { cl, mix, smooth, sound } from './roadkit.js';
import { burnNow, burnsAt } from './burn.js';
import { RING_EDGE, RINGS } from '../src/world/disc.js';

const BONE = { tone: 1, code: C.BONE, emis: 0 };
export const arcPts = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const isNight = E => (E.sky && E.sky.night !== undefined ? !!E.sky.night : (E.phase ?? 0.3) > 0.55);
// мачта: TOP — верх, YARD — баланец, ARM — его плечо, TURN — как он повёрнут: виден и от костра, и с тропы
export const MAST = { TOP: 348, YARD: 335, ARM: 17, TURN: 0.56 };
// сколько частей горит: 0 — огонь в яме костра, 1 — городок, дальше кольцо за кольцом
export const partsAt = F => (!burnsAt(F) ? 0 : F < 0 ? 1 : 1 + Math.min(RINGS, RING_EDGE.filter((e, i) => i < RINGS && F > e).length));
export const code = n => ({ balls: n ? ((n - 1) % 4) + 1 : 0, crosses: n ? Math.floor((n - 1) / 4) : 0, all: n > RINGS });

// ── ЗНАКИ ── висят на плече баланца один под другим. Шар крупнее настоящего (семьдесят сантиметров) на пятую часть: его читают с дороги
const BALL = 6, STEP = 12.6;
// блик серпиком: без него чёрный шар на тёмном — кольцо; красный полдень зеркала не красит
export function glintForm(m, r, noon = 0) { const id = m.id(), d = [-0.5, 0.5, 0.707], u = [-0.5, 0.5, -0.707], v = [0.707, 0.707, 0], P = (f, e) => { const c = Math.cos(e), q = Math.sin(e); return d.map((w, i) => r * 1.02 * (c * w + q * (Math.cos(f) * u[i] + Math.sin(f) * v[i]))); }, w = x => 0.26 * Math.sin(Math.PI * x); for (let i = 0; i < 6; i++) { const f = mix(-1.15, 1.15, i / 6), h = mix(-1.15, 1.15, (i + 1) / 6); m.quad(P(f, 0.62 - w(i / 6)), P(h, 0.62 - w((i + 1) / 6)), P(h, 0.62), P(f, 0.62), { ...BONE, code: noon > 0.5 ? C.SCREEN : C.BONE, id }); } }
// turn — насколько блик съехал по краю вниз: под сводом свет идёт не с неба, а из ворот
export function ballForm(m, r, n = 9, turn = 0) { m.push().rotZ(turn).rotX(turn / 3); glintForm(m, r); m.pop(); m.lathe((n > 7 ? [-1, -0.83, -0.43, 0, 0.43, 0.83, 1] : [-1, -0.6, 0.1, 0.75, 1]).map(y => [r * Math.sqrt(Math.max(0, 1 - y * y)), r * y]), n, { ...T(0.17), smooth: true }); m.tube([[0, r, 0], [0, r + 0.8, 0]], 0.3, 4, T(0.4)); }
export function crossForm(m, r) { for (const s of [-1, 1]) m.push().rotZ(s * Math.PI / 4).box(-1.4, -r, s * 0.35 - 0.35, 1.4, r, s * 0.35 + 0.35, T(s > 0 ? 0.2 : 0.15)).pop(); m.tube([[0, -r * 0.5, 0], [0, r * 0.98, 0]], 0.26, 4, T(0.5)); }
// фонарь вместо знака: белый за шар, красный за крест
function lanternForm(m, red) { const g = red ? { ...RED_S, emis: 2 } : { tone: 1, code: C.LIT, emis: 0 }, o = T(0.3, { id: m.id() }); m.lathe([[2.4, -3.6], [3.1, 2.4]], 6, { ...g, smooth: true }); m.lathe([[3, -4.6], [3, -3.6]], 6, { ...o, cap: 'ud' }); m.lathe([[3.7, 2.4], [1, 5]], 6, { ...o, cap: 'du' }); for (let k = 0; k < 6; k += 2) { const a = k / 6 * TAU; m.tube([[Math.sin(a) * 2.5, -3.6, Math.cos(a) * 2.5], [Math.sin(a) * 3.2, 2.4, Math.cos(a) * 3.2]], 0.24, 3, o); } }
// знаки n частей под концом плеча (начало — там): кресты выше, шары под ними. up — докуда поднят последний (1 — на месте), drop — с какой глубины
export function signalForm(m, n, { night = false, sway = 0, up = 1, drop = 70, turn = 0, far = false } = {}) {
  const c = code(n), L = [...Array(c.crosses).fill(1), ...Array(c.balls).fill(0)], off = d => sway * d * 0.02; L.forEach((x, i) => { const d = (i + 0.5) * STEP + 1.5 + (up < 1 && i === L.length - 1 ? (1 - up) * drop : 0); m.push().move(off(d), -d, 0); if (!x) m.rotY(-turn); if (night) lanternForm(m, x); else if (x) crossForm(m, BALL + 0.6); else ballForm(m, BALL, far ? 6 : 9); m.pop(); }); const D = L.length * STEP; if (D) m.tube([[0, 0, 0], [off(D / 2), -D / 2, 0], [off(D), -D, 0]], 0.2, 3, T(0.5));
}
// «сбор всех частей» — на другом плече: красный флаг, ночью красный фонарь
export function allForm(m, t, wind, night) {
  if (night) { m.push().move(0, -7, 0); lanternForm(m, 1); m.pop(); return; } const N = 7, L = 24, H = 15, id = m.id(), w = 0.25 + 0.75 * cl(wind * 2), P = (i, v) => { const u = i / N; return [L * u * (1 - 0.5 * (1 - w)), -2 - v * H - L * u * u * 1.1 * (1 - w), 2.8 * u * Math.sin(u * 7 - t * 3.4 + v) * (0.4 + w)]; }; for (let i = 0; i < N; i++) m.quad(P(i, 1), P(i + 1, 1), P(i + 1, 0), P(i, 0), { ...RED, id });
}
// мачта с баланцем: y0 — где пята. В развалине та же
export function mastForm(m, y0, y1 = MAST.TOP, yard = MAST.YARD) {
  const o = T(0.2, { id: m.id() }); m.tube([[0, y0, 0], [0, yard - 8, 0], [0, y1, 0]], u => (u < 0.9 ? 1.35 - 0.35 * u : 0.6), 7, { ...o, cap: true }); m.push().move(0, y1, 0).lathe([[0.4, -0.4], [1.3, 0.6], [1.3, 1.5], [0, 2.6]], 7, { smooth: true, ...T(0.5) }).pop();
  m.push().move(0, yard, 0).rotZ(0.045); const w = T(0.34, { id: m.id() }), A = MAST.ARM; m.tube([[-A - 1.6, -0.3, 0], [-A * 0.5, 0.15, 0], [0, 0.3, 0], [A * 0.5, 0.15, 0], [A + 1.6, -0.3, 0]], u => 0.62 + 0.5 * Math.sin(Math.PI * u), 6, { ...w, cap: true }); for (const s of [-1, 1]) { m.tube([[0, 9, 0], [s * A * 0.86, 0.6, 0]], 0.16, 3, o); m.push().move(s * A, -1.7, 0).rotX(Math.PI / 2).lathe([[1.25, -0.55], [0.8, 0], [1.25, 0.55]], 8, { cap: 'ud', ...T(0.5) }).pop(); } m.pop();
}

// знак поднимается на глазах: пока на мачту не смотрят, он ждёт у перил. n — сколько уже поднято
const SIGN = { n: null, t0: null }, HOIST = 9; export const forget = () => { SIGN.n = null; SIGN.t0 = null; };
const PULL = [0.5, b => b.rub(1, [[520, 1, 0.02], [830, 0.6, 0.015]], 9, 0.4, 0.1, u => Math.sin(Math.PI * u), 0.35)];
export function hoist(n, t, seen) { if (SIGN.n === null || n < SIGN.n) { SIGN.n = n; SIGN.t0 = null; } if (n === SIGN.n) return 1; if (SIGN.t0 === null || t < SIGN.t0) { if (!seen) return 0; SIGN.t0 = t; } const u = (t - SIGN.t0) / HOIST; if (u >= 1) { SIGN.n = n; SIGN.t0 = null; return 1; } return smooth(u); }
export const looksAt = (E, x, z, R = 1400) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); return d < R && ((E.fx || 0) * dx + (E.fz || 0) * dz) / (d || 1) / (Math.hypot(E.fx || 0, E.fz || 0) || 1) > 0.86; };
// E — глаз в мерах мира; at — где мачта; place — поставить начало на конец плеча s. Отдаёт, докуда поднят последний
export function signs(m, E, t, mem, { at: [x, z], drop, turn = MAST.TURN, place }) {
  const n = partsAt(burnNow()), up = n ? hoist(n, t, looksAt(E, x, z)) : hoist(0, t, false); if (!n) return 1; const night = isNight(E), sway = (E.calm ? 0.3 : 1) * (Math.sin(t * 0.9) * 0.5 + (E.wind || 0) * 1.6 * Math.sin(t * 1.7));
  m.push(); place(m, -1); signalForm(m, n, { night, sway, up, drop, turn, far: Math.hypot(E.x - x, E.z - z) > 220 }); m.pop(); if (code(n).all && up >= 1) { m.push(); place(m, 1); allForm(m, t, E.wind || 0, night); m.pop(); }
  if (up > 0 && up < 1 && !E.seam) { const i = Math.floor(t / 0.62); if (i !== mem.pull) sound(E, 'bc-pull', PULL, x, z, { R: 620, lv: 0.035, rate: 0.9 + 0.15 * hh(i, 2, 8) }); mem.pull = i; } return up;
}
