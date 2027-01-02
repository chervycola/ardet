// ═══════════════════════════════════════
// ЗА ГЛАЗКОМ АВТОМАТА (q_vending.js) — комната дома пробуждения, какой её видит вошедший из сеней: окно против глаз, по сторонам две железные кровати, одна смята, под окном табурет с журналом. Кровати,
// табурет, рама и обои лепят те же сборщики, что и в доме (wakehouse.js), с теми же зёрнами: это та самая комната, в четверть роста. Разницы две: в окне лес, и на своём гвозде висит рама, снятая в доме.
// На картине — спина этого же автомата, тёмная, с плечами, и светлая точка.
//   Свет здесь свой: день, которого не берёт ни ночь, ни дождь, ни красный полдень, — растром (C.GROUND со своим светом), сплошной костью и сплошной ночью (C.SCREEN, C.SHADE).
//   Лес слоями: сдвинешь голову — слои сдвигаются. Ветка качается; птица пролетает всегда одним путём и на одном и том же взмахе спотыкается: запись склеена.
// H — где глазок: { x, y, z } в осях кузова. Чистый модуль (test/q_vending.mjs).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { hh, TAU } from './inks.js';
import { hear } from './roadkit.js';
import * as OSND from './oversound.js';
import { ready } from './undersound.js';
import { HS, bed, stool, windowFrame, paper } from './wakehouse.js';
const DAY = { tone: 1, code: C.SCREEN, emis: 0 }, DARK = { tone: 0, code: C.SHADE, emis: 0 }, L = v => ({ tone: 0, code: C.GROUND, emis: v, id: 0 }), mix = (a, b, k) => a + (b - a) * k;
// мебель — в свою краску
function mini(m, fn) { const t = new Mesh(); fn(t); for (let i = 0; i < t.a.length; i += 4) { const v = t.a[i], c = t.a[i + 1]; if (c > 0.7) continue; const [a, b, e] = c > 0.02 && c < 0.1 ? (v > 0.7 ? [0, C.GROUND, 0.62] : [0, C.GROUND, v * 0.9]) : v < 0.3 ? [0, C.SHADE, 0] : v > 0.65 ? [1, C.SCREEN, 0] : [0, C.GROUND, v]; t.a[i] = a; t.a[i + 1] = b; t.a[i + 3] = e; } m.stamp(t); }
export function room(m, H) {
  const { FL, CH, WIN_N: [w0, w1], WIN_Y: [h0, h1], FRAME: f } = HS, x0 = -17, x1 = 17, z0 = -29, z1 = -9.5, q = (pts, o) => m.poly(pts, o); m.push().move(H.x, H.y, H.z + 0.7).rotY(Math.PI).scale(0.46).move(3.5, -10.5, 9.5);
  for (let z = z0, k = 0; z < z1; z += 2, k++) q([[x0, FL, Math.min(z1, z + 2)], [x1, FL, Math.min(z1, z + 2)], [x1, FL, z], [x0, FL, z]], L(k % 2 ? 0.3 : 0.38)); q([[x0, CH, z0], [x1, CH, z0], [x1, CH, z1], [x0, CH, z1]], L(0.16));
  q([[x0, FL, z1], [x0, FL, z0], [x0, CH, z0], [x0, CH, z1]], L(0.55)); q([[x1, FL, z0], [x1, FL, z1], [x1, CH, z1], [x1, CH, z0]], L(0.46)); for (const [a, b, c, d] of [[x0, w0, FL, CH], [w1, x1, FL, CH], [w0, w1, FL, h0], [w0, w1, h1, CH]]) q([[a, c, z0], [b, c, z0], [b, d, z0], [a, d, z0]], L(0.33));
  for (const [a, b] of [[w0, 1], [w1, -1]]) q(b > 0 ? [[a, h0, z0], [a, h0, z0 - 1], [a, h1, z0 - 1], [a, h1, z0]] : [[a, h0, z0 - 1], [a, h0, z0], [a, h1, z0], [a, h1, z0 - 1]], L(0.7));
  const inWin = (a, y) => (a > w0 - 0.9 && a < w1 + 0.9 && y > h0 - 1.2 && y < h1 + 0.9) || (a > f.x0 - 0.8 && a < f.x1 + 0.8 && y > f.y0 - 0.8);
  mini(m, t => { paper(t, 'n', x0, x1, z0, 3, inWin); windowFrame(t, w0, w1, z0, 1, true); bed(t, HS.BED, false); bed(t, HS.BED2, true); stool(t); });
  // свет окна на полу — с переплётом
  for (const [a, b] of [[w0 + 0.1, (w0 + w1) / 2 - 0.2], [(w0 + w1) / 2 + 0.2, w1 - 0.1]]) for (const [c, d] of [[-26.5, -22.2], [-21.6, -16.4]]) { const s = z => (z + 29) * 0.16; q([[a + s(d), FL + 0.03, d], [b + s(d), FL + 0.03, d], [b + s(c), FL + 0.03, c], [a + s(c), FL + 0.03, c]], { ...DAY, id: 0 }); }
  // рама и картина
  { const z = z0 + 0.1, fr = { ...DAY, id: m.id() }; for (const [a, b, c, d] of [[f.x0, f.y0, f.x1, f.y0 + 0.34], [f.x0, f.y1 - 0.34, f.x1, f.y1], [f.x0, f.y0, f.x0 + 0.34, f.y1], [f.x1 - 0.34, f.y0, f.x1, f.y1]]) q([[a, b, z + 0.2], [c, b, z + 0.2], [c, d, z + 0.2], [a, d, z + 0.2]], fr);
    q([[f.x0, f.y0, z], [f.x1, f.y0, z], [f.x1, f.y1, z], [f.x0, f.y1, z]], L(0.56)); const c = (f.x0 + f.x1) / 2, b = f.y0 + 0.7, o = { ...DARK, id: m.id() }; q([[c - 0.8, b, z + 0.06], [c + 0.8, b, z + 0.06], [c + 0.8, b + 2.2, z + 0.06], [c + 0.55, b + 2.75, z + 0.06], [c + 0.2, b + 2.95, z + 0.06], [c - 0.2, b + 2.95, z + 0.06], [c - 0.55, b + 2.75, z + 0.06], [c - 0.8, b + 2.2, z + 0.06]], o); q(Array.from({ length: 7 }, (_, i) => [c - 0.28 + Math.cos(i / 7 * TAU) * 0.2, b + 1.5 + Math.sin(i / 7 * TAU) * 0.2, z + 0.1]), { ...DAY, id: m.id() }); }
  m.pop(); forest(m, H.x, H.y); return m;
}
// лист: остроконечный, с черешком; a — куда смотрит, k — длина
const leaf = (m, x, y, z, a, k, o, w = 0.42) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k, z]; m.poly([P(0, 0), P(0.3, -w), P(0.62, -w * 0.8), P(1, 0), P(0.62, w * 0.8), P(0.3, w)].reverse(), o); };
// лес: день — сплошной костью; даль растром, стволы и листва — ночью; слои разведены — сдвинешь голову, и они сдвигаются
function forest(m, hx, hy) {
  const X = u => hx - u, far = L(0.6), mid = L(0.3), tr = (u0, u1, y0, y1, a, b, z, o) => m.quad([X(u0 + a), y0, z], [X(u0 - a), y0, z], [X(u1 - b), y1, z], [X(u1 + b), y1, z], o);
  for (let i = 0; i < 9; i++) { const u = -4 + i * 1 + 0.5 * hh(i, 1, 91); tr(u, u + 0.2 * (hh(i, 2, 91) - 0.5), hy - 3.2, hy + 3.4, 0.07 + 0.05 * hh(i, 3, 91), 0.05, -1.5, far); }
  for (let i = 0; i < 46; i++) { const u = -4.2 + 8.4 * hh(i, 4, 91), y = hy + 0.9 + 2.9 * hh(i, 5, 91); if (Math.abs(u - 0.2) < 1.1 && y < hy + 2.1) continue; leaf(m, X(u), y, -1.7 - 0.2 * hh(i, 6, 91), hh(i, 7, 91) * TAU, 0.5 + 0.3 * hh(i, 8, 91), far, 0.5); }
  m.quad([X(-4.6), hy - 4, -1.9], [X(4.6), hy - 4, -1.9], [X(4.6), hy - 1.15, -1.9], [X(-4.6), hy - 1.3, -1.9], mid);
  const k = { ...DARK, id: m.id() }; for (const [u0, u1, a, b] of [[-1.5, -1.25, 0.3, 0.2], [1.55, 1.3, 0.17, 0.1], [2.6, 2.75, 0.24, 0.16], [-2.9, -2.7, 0.2, 0.12]]) tr(u0, u1, hy - 3, hy + 3.4, a, b, -3, k); tr(-1.3, -0.3, hy + 0.5, hy + 1.5, 0.08, 0.04, -3, k); tr(1.4, 0.75, hy + 0.9, hy + 1.6, 0.05, 0.03, -3, k);
  for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1, q = hh(i, 11, 91), u = s * (0.15 + 2.7 * q), y = hy + 1.75 + 1.3 * hh(i, 12, 91) - 1.1 * q * hh(i, 13, 91); leaf(m, X(u), y, -3.1 - 0.5 * hh(i, 14, 91), -Math.PI / 2 + (hh(i, 15, 91) - 0.5) * 2.4, 0.42 + 0.26 * hh(i, 16, 91), i % 5 ? k : mid, 0.4); }
  for (let i = 0; i < 30; i++) { const u = -2.8 + 5.6 * (i + hh(i, 17, 91)) / 30, h = 0.3 + 0.55 * hh(i, 18, 91); m.tri([X(u + 0.05), hy - 1.75, -3.3], [X(u - 0.05), hy - 1.75, -3.3], [X(u + (hh(i, 19, 91) - 0.5) * 0.4), hy - 1.45 + h, -3.3], k); } m.quad([X(-3.4), hy - 3, -3.35], [X(3.4), hy - 3, -3.35], [X(3.4), hy - 1.6, -3.35], [X(-3.4), hy - 1.7, -3.35], k);
}
// что за окном движется: ближняя ветка и птица; u — доля её пути, null — нет её
export function outside(m, H, t0, u, calm) {
  const hx = H.x, hy = H.y, t = calm ? 0 : t0, o = { ...DARK, id: m.id() }, X = u => hx - u, A = [[-2.5, 2.3], [-1.5, 1.75], [-0.6, 1.35], [0.15, 1.12]].map(([u, v], i) => [X(u + 0.02 * i * Math.sin(t * 0.7)), hy + v + 0.05 * i * Math.sin(t * 0.9 + 0.4), -5.6]); m.tube(A, u => 0.075 - 0.05 * u, 3, o);
  for (let i = 0; i < 13; i++) { const u = (i + 0.6) / 13 * 3, j = Math.min(2, Math.floor(u)), p = A[j].map((v, c) => mix(v, A[j + 1][c], u - j)), s = i % 2 ? 1 : -1; leaf(m, p[0], p[1], -5.62 - 0.03 * (i % 3), (s > 0 ? -2.2 : 2.5) + 0.5 * (hh(i, 2, 77) - 0.5) + 0.13 * Math.sin(t * 1.3 + i * 1.9), 0.5 + 0.16 * hh(i, 3, 77), o, 0.36); }
  if (u === null) return; const v = u > 0.46 && u < 0.5 ? 0.46 : u, q = v * FLY, f = calm ? 0.4 : Math.sin(q * 17) * (Math.sin(q * 3.2) > -0.3 ? 1 : 0.15), x = X(mix(2.6, -2.8, v)), y = hy + 0.35 + 0.55 * Math.sin(v * 5.2) - 0.5 * v, z = -2.5, P = (a, b) => [x + a, y + b, z];
  m.poly([P(0.3, 0.02), P(0.08, 0.09), P(-0.24, 0.02), P(-0.36, 0.06), P(-0.34, -0.02), P(0.06, -0.08)], o); for (const s of [1, 0.72]) { const w = [P(0.08, 0.05), P(-0.14, 0.03), P(-0.2 * s, 0.08 + 0.42 * f * s)]; m.poly(w, o); }
}
// птица: раз в BIRD секунд, летит FLY секунд. Слышно зяблика: дробь, всё ниже, и росчерк — одна запись на все разы
export const BIRD = 13, FLY = 2.7;
const FINCH = [2.5, b => { const note = (t, l, f0, f1, f2, a) => { const n = Math.round(l / 0.0022); for (let i = 0; i < n; i++) { const u = i / n, f = u < 0.35 ? f0 + (f1 - f0) * u / 0.35 : f1 + (f2 - f1) * (u - 0.35) / 0.65; b.hit(a * Math.sin(Math.PI * u) ** 0.8, [[f, 1, 0.0045], [f * 2, 0.12, 0.002]], 0.2, t + i * 0.0022); } };
  let t = 0.02; for (const [n, f, l, e] of [[4, 4700, 0.05, 0.062], [5, 3900, 0.052, 0.06], [4, 3200, 0.06, 0.066]]) for (let i = 0; i < n; i++) { note(t, l, f * 1.16, f * 1.02, f * 0.78, 0.5 + 0.3 * i / n); t += l + e; } note(t, 0.09, 2600, 2500, 3600, 0.9); note(t + 0.12, 0.13, 3500, 5400, 3300, 1); note(t + 0.28, 0.15, 3300, 4300, 2500, 0.8); }];
export const chirp = (E, x, z, { R: far = 46, lv = 0.05, top = 20000 } = {}) => { const h = hear(E, x, z, far); if (!h || !ready()) return false; OSND.play(OSND.grain('road:vm-finch', FINCH, 1), { lv: lv * h.lv, pan: h.pan, back: h.back, top }); return true; };
export const birdAt = t => { const u = t % BIRD; return u < FLY ? u / FLY : null; };
