// ═══════════════════════════════════════
// МЫШЬ В СВЕТИЛЬНИКЕ — «Две мухи» (road_n8.js, кольцо 8, север, Рейкьявик, 1972); очередь атласа № 11.
//   В светильнике над доской искали, чем воздействуют на чемпиона мира, и нашли двух мёртвых мух. Исландский сайт прибавляет к ним мышь (ish.is, «1972 — fraegast skakeinvigi sogunnar»: один источник, по рассказу).
//   Один раз за игру, пока странник с земли смотрит на мух: по нижней кромке стекла пробегает третья тень — замерла посередине, привстала, повела носом — и нет её. Мухи на это время застывают. Больше её не будет,
//   и рассказать об этом некому: в протоколе две мухи.
// Оси — стекла (road_n8.js pane): x — вправо, y — вверх; нос — к +x, y = 0 — кромка. Чистый модуль (test/way3_mouse.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth } from './roadkit.js';
const TAU = Math.PI * 2, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };

// ── тень сбоку ── спина дугой, острая морда, ухо, хвост длиннее тела. ph — перебор лап, sit — привстала (0…1), sniff — ведёт носом; x0, x1 — края стекла: за ними тени нет
const side = (L, c, s) => { const R = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], u = s * (a[0] - c), v = s * (b[0] - c); if (u >= 0) R.push(a); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); R.push([c, a[1] + (b[1] - a[1]) * t]); } } return R; };
export function mouse(m, z, { ph = 0, sit = 0, sniff = 0, ink = NIGHT, x0 = -1e9, x1 = 1e9 } = {}) {
  const o = { ...ink, id: m.id() }, thin = { ...ink, id: m.id() }, lay = (L, d, k) => { const Q = side(side(L, x0, 1), x1, -1); if (Q.length > 2) m.poly(Q.map(([x, y]) => [x, y, z + d]), k); }, P = (L, d = 0) => lay(L, d, o), seg = (a, b, w0, w1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; lay([[a[0] - nx * w0, a[1] - ny * w0], [b[0] - nx * w1, b[1] - ny * w1], [b[0] + nx * w1, b[1] + ny * w1], [a[0] + nx * w0, a[1] + ny * w0]], 0, thin); };
  const T = Array.from({ length: 8 }, (_, i) => { const u = i / 7; return [-4.6 - 13.5 * u, 2.2 - 1.5 * smooth(u * 2) + 3.4 * u * u + 0.7 * Math.sin(u * 7 - ph * TAU) * u * (1 - sit)]; }); for (let i = 0; i < 7; i++) seg(T[i], T[i + 1], mix(0.5, 0.1, i / 7), mix(0.5, 0.1, (i + 1) / 7));                    // хвост
  for (const [x, k] of [[-3.1, 0], [-1.9, 0.5]]) { const a = Math.sin((ph + k) * TAU) * (1 - sit); seg([x, 2], [x + 0.7 + 1.9 * a, 0.5 + 0.8 * Math.max(0, Math.cos((ph + k) * TAU)) * (1 - sit)], 0.8, 0.4); seg([x + 0.4 + 1.9 * a, 0.25], [x + 2 + 1.9 * a, 0.2], 0.25, 0.2); }
  // перёд поворачивается вокруг крестца
  const c = Math.cos(0.95 * sit), s = Math.sin(0.95 * sit), R = ([x, y]) => [-3 + (x + 3) * c - (y - 2.4) * s, 2.4 + (x + 3) * s + (y - 2.4) * c], oval = (x, y, a, b, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * a, y + Math.sin(i / n * TAU) * b]);
  P(oval(-1.9, 3.1, 3.5, 2.7)); P(oval(0.9, 3.2, 4.1, 2.35).map(R), 0.02); const q = 0.5 * sniff * Math.sin(ph * 40); P([[3.4, 1.9], [6.4, 2.2], [8.7, 2.9 + q], [8.9, 3.3 + q], [7.2, 4.4 + q * 0.5], [5, 5], [3.2, 4.9]].map(R), 0.04); P(oval(4.5, 5.4, 1.2, 1.35, 10).map(R), 0.06);
  for (const [x, k] of [[2.9, 0.25], [4, 0.75]]) { const a = Math.sin((ph + k) * TAU) * (1 - sit); seg(R([x, 1.9]), sit > 0.5 ? R([x + 1.5, 0.3]) : [x + 0.4 + 2 * a, 0.3 + 0.8 * Math.max(0, Math.cos((ph + k) * TAU))], 0.5, 0.25); }
  for (const w of [-0.5, 0.1, 0.7]) seg(R([8.2, 3.1 + q]), R([9.9, 3.1 + q + w * 1.4]), 0.06, 0.03);                                                    // усы
}

// ── один раз ── K — мера тени: мышь вдесятеро больше мухи, у нас — втрое длиннее с хвостом, иначе с дороги она шла за третью муху; WATCH — сколько смотреть на мух, прежде чем пробежит; V — как быстро; STOP — сколько стоит посередине;
//   AT — где может встать, от середины к краям: привстав, она в полстекла, и место ей — только там, где не закроет ни одной мухи; IN, OUT — за краем стекла: нос и хвост
export const RUN = { K: 2.2, WATCH: 9, V: 70, STOP: 0.62, AT: Array.from({ length: 32 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2), HALF: 46, IN: 22, OUT: 41 };
// далеко ли муха f от привставшей в x: от прямоугольника её тени до середины мухи. Низ стекла — bottom
export const gapAt = (x, f, bottom = -22.75) => Math.hypot(Math.max(x - 5.4 * RUN.K - f.x, 0, f.x - x - 4.5 * RUN.K), Math.max(0, f.y - bottom - 13.9 * RUN.K));
export const KEY = 'ardet3d_mouse'; let seen = null;
export const was = () => { if (seen === null) { seen = false; try { seen = localStorage.getItem(KEY) !== null; } catch (e) { /* не помнится — пробежит ещё раз */ } } return seen; };
const keep = () => { seen = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится */ } };
export const forget = () => { seen = null; };
export const LONG = RUN.STOP + (2 * RUN.HALF + RUN.IN + RUN.OUT) / RUN.V;
// где она на секунде t своего пробега, если встаёт в at: [x, привстала ли, перебор лап]
export function spotAt(t, at = RUN.AT[0]) { const t1 = (at + RUN.HALF + RUN.IN) / RUN.V, t2 = t1 + RUN.STOP; if (t < t1) return { x: -RUN.HALF - RUN.IN + RUN.V * t, sit: 0, ph: t * 4.6, sniff: 0 }; if (t < t2) { const u = (t - t1) / RUN.STOP; return { x: at, sit: smooth(Math.min(u, 1 - u) * 4), ph: t1 * 4.6, sniff: u > 0.25 && u < 0.8 ? 1 : 0 }; } return { x: at + RUN.V * (t - t2), sit: 0, ph: t * 4.6, sniff: 0 }; }
// watching — странник с земли смотрит на стекло, и мухи живы; flies — где они: [{ x, y }]; calm — «меньше движения»: бежит вдвое тише. Отдаёт, где она, или null. mem — память ящика
export function mouseStep(mem, dt, watching, flies = [], calm = false) {
  if (mem.mouse !== undefined) { mem.mouse += calm ? dt * 0.5 : dt; if (mem.mouse < LONG) return spotAt(mem.mouse, mem.stop); mem.mouse = undefined; return null; }
  if (was()) return null; mem.eyes = watching ? (mem.eyes || 0) + dt : Math.max(0, (mem.eyes || 0) - dt * 2); if (mem.eyes < RUN.WATCH) return null;
  const at = RUN.AT.find(x => flies.every(f => gapAt(x, f) > 10)); if (at === undefined) return null; mem.stop = at; keep(); mem.mouse = 0; return spotAt(0, at);      // негде встать — подождёт: мухи разойдутся
}
