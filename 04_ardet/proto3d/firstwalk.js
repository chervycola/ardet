// ═══════════════════════════════════════
// ПЕРВЫЙ ПУТЬ — тихая запись того, как гость в первый раз вышел из дома и дошёл до костра: где шёл, где встал, куда обернулся. Для сцены «Похож», которой ещё нет
// (weave/PLOT_POWER_2026-12-28.md §4): когда сгорит всё, к огню кто-то придёт его походкой. Первый путь бывает один раз, поэтому помнить игра начинает заранее.
//   Ничего не показывает и ничего не обещает. Лежит в браузере странника (ключ ardet3d_first), наружу не уходит. Записан однажды — больше не меняется; кто играл
//   до этой записи, тому запишется следующий путь от двери к костру.
// Чистый модуль, кроме памяти: ход и числа (test/proto3d.mjs).
// ═══════════════════════════════════════
// STEP — через сколько единиц точка, TURN — на сколько стоя повернулся, чтобы это стало точкой; NEAR — дошёл до огня; STAY — сколько побыл у него; MAX — точек (больше —
// прореживаются вдвое), LONG — дольше этого не путь к костру, а прогулка: ждём следующего
export const FIRST = { KEY: 'ardet3d_first', STEP: 14, TURN: 0.5, NEAR: 100, STAY: 3, MAX: 360, LONG: 2400 };
export const makeWalk = () => ({ on: false, t: 0, near: 0, step: FIRST.STEP, pts: [] });
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// c: inside — в доме; ok — на ногах и наверху (не падает, не под землёй, не на карте); x, y, yaw; d — до ямы костра; sat — сел. Отдаёт запись, когда путь пройден
export function walkStep(W, dt, c) {
  if (!c.ok || c.inside) { if (W.on) Object.assign(W, makeWalk()); W.was = !!c.inside && c.ok !== false; return null; }
  if (!W.on) { if (!W.was) return null; W.on = true; W.t = 0; W.was = false; }                                   // только что вышел из двери
  W.t += dt; if (W.t > FIRST.LONG) { Object.assign(W, makeWalk()); return null; }
  const P = W.pts, l = P[P.length - 1], put = () => P.push([W.t, c.x, c.y, c.yaw]);
  if (!l || Math.hypot(c.x - l[1], c.y - l[2]) >= W.step) put();
  else if (angle(c.yaw, l[3]) >= FIRST.TURN && Math.hypot(c.x - (W.px ?? c.x), c.y - (W.py ?? c.y)) < 0.5 * dt * 20) put();
  W.px = c.x; W.py = c.y;
  if (P.length > FIRST.MAX) { W.pts = P.filter((_, i) => i % 2 === 0 || i === P.length - 1); W.step *= 1.6; }
  W.near = c.d < FIRST.NEAR ? W.near + dt : 0;
  if (!(c.sat && c.d < FIRST.NEAR * 1.3) && W.near < FIRST.STAY) return null;
  W.pts.push([W.t, c.x, c.y, c.yaw]); const rec = packWalk(W.pts, !!c.sat); Object.assign(W, makeWalk()); return rec;
}
// запись — целыми: десятые секунды, единицы мира, сотые радиана; каждая точка — прибавкой к прежней
export function packWalk(pts, sat) { const out = []; let a = [0, 0, 0, 0]; for (const [t, x, y, w] of pts) { const b = [Math.round(t * 10), Math.round(x), Math.round(y), Math.round(Math.atan2(Math.sin(w), Math.cos(w)) * 100)]; out.push(b[0] - a[0], b[1] - a[1], b[2] - a[2], b[3] - a[3]); a = b; } return { v: 1, sat: sat ? 1 : 0, p: out }; }
export function unpackWalk(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.p) || d.p.length < 12 || d.p.length % 4 || !d.p.every(Number.isFinite)) return null;
  const pts = []; let a = [0, 0, 0, 0]; for (let i = 0; i < d.p.length; i += 4) { a = [a[0] + d.p[i], a[1] + d.p[i + 1], a[2] + d.p[i + 2], a[3] + d.p[i + 3]]; if (i && d.p[i] < 0) return null; pts.push([a[0] / 10, a[1], a[2], a[3] / 100]); }
  return { sat: d.sat === 1, len: pts[pts.length - 1][0], pts };
}
// где он на секунде t: [x, y, взгляд, скорость]. Шёл — идёт ровно от точки к точке; стоял и оглядывался — стоит и поворачивается
export function walkAt(R, t) {
  const P = R.pts; if (t <= 0) return [P[0][1], P[0][2], P[0][3], 0]; if (t >= R.len) { const e = P[P.length - 1]; return [e[1], e[2], e[3], 0]; }
  let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] <= t) lo = m; else hi = m; }
  const [t0, x0, y0, w0] = P[lo], [t1, x1, y1, w1] = P[hi], gap = Math.max(1e-6, t1 - t0), way = Math.hypot(x1 - x0, y1 - y0), go = Math.min(gap, way / 30), k = Math.max(0, Math.min(1, (t - (t1 - go)) / Math.max(1e-6, go))), dw = Math.atan2(Math.sin(w1 - w0), Math.cos(w1 - w0));   // долгая пауза — стоял на прежней точке, а потом дошёл
  return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, w0 + dw * (way > 1 ? k : (t - t0) / gap), k > 0 && k < 1 ? way / go : 0];
}
export const loadFirst = () => { try { return unpackWalk(JSON.parse(localStorage.getItem(FIRST.KEY) || 'null')); } catch (e) { return null; } };
export const saveFirst = rec => { try { if (rec) localStorage.setItem(FIRST.KEY, JSON.stringify(rec)); else localStorage.removeItem(FIRST.KEY); } catch (e) { /* не помнится */ } };
