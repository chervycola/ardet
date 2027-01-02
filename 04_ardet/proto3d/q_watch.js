// ═══════════════════════════════════════
// СМОТРОВАЯ ВЫШКА — место городка watchtower (src/world/locations.js:38), достроена 02.01.2027 (weave/QUALITY_2027-01-02.md). Ноги, настил, лестница, термос, журнал, телефон и слова на досках — townfar.js, townink.js, как были.
//   В осмотре: «Деревянная платформа на четырёх ногах. Бинокль направлен внутрь поселения. На платформе — термос, ещё тёплый… Лестница ещё скрипит». В деле: «Платформа ещё тёплая от того, кто только что ушёл… Ты видишь свой дом. Через чужие окуляры».
//   Что видно: над настилом навес из досок, одна сорвалась и висит. На углу — бинокль, какие ставят на смотровых площадках: на ножке, с круглой головой и щелью для монеты. Смотрит он ровно в окно дома, где просыпаются, и на монету уже опущен.
//   Что случается: идёшь под вышкой — над головой шагают, в ногу с тобой: доска скрипнула, сквозь щель посыпалась пыль, точно над тобой. Остановился — наверху ещё один шаг, лишний. И тихо. Никого не видно ни с земли, ни в бинокль.
//   На ногах вышки давно вырезано: «они смотрят» — «нет. мы смотрим».
//   Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_watch.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE_D, NIGHT, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, roll, sound } from './roadkit.js';

export const DECK = { X: 14.5, Z0: -10.5, Z1: 7.5, TOP: 44.12, LOW: 40 };
// куда смотрит бинокль: угол к дому (main: от вышки к дому пробуждения), наклон вниз
export const VIEWER = { X: -11.2, Z: 5.2, H: 10.6 };
export function buildTop(m, yaw) {
  // стойки навеса — от углов настила, передние выше
  const P = [[-13.6, 6.6, 62.5], [13.6, 6.6, 62], [13.6, -9.6, 57], [-13.6, -9.6, 57.6]]; P.forEach(([x, z, h], k) => m.tube([[x, DECK.TOP - 1, z], [x + 0.2 * (k % 2 ? 1 : -1), mix(DECK.TOP, h, 0.5), z], [x, h, z]], 0.55, 5, { ...T(k > 1 ? 0.26 : 0.4, { hatch: 'along' }), cap: true }));
  for (const [a, b] of [[0, 1], [2, 3]]) m.tube([P[a], P[b]].map(([x, z, h]) => [x * 1.16, h + 0.3, z]), 0.5, 5, { ...T(0.34), cap: true }); m.tube([[13.6, 50, 6.6], [13.6, 56, -9.6]], 0.3, 4, T(0.3)); m.tube([[-13.6, 50.4, 6.6], [-13.6, 56, -9.6]], 0.3, 4, T(0.3));
  // кровля в одну сторону: доски вразбежку, одной нет, одна сорвалась и висит
  { const r = dice(67), id = [m.id(), m.id()]; for (let i = 0; i < 11; i++) { const x0 = -17 + i * 3.1, x1 = x0 + 2.8, j = r(-0.9, 0.9), e = r(-0.9, 0.9), yA = 63.6 + r(-0.15, 0.2), yB = 57.9 + r(-0.15, 0.2), zA = 9.2 + j, zB = -12.4 + e, o = { ...T(0.36 + r(-0.1, 0.12)), id: id[i % 2] }, u = { ...o, tone: 0.08 }; if (i === 7) continue; if (i === 3) { m.quad([x0, 57.9, -12.2], [x1, 57.9, -12.2], [x1 + 1.3, 46.5, -14.6], [x0 + 1.3, 46.5, -14.6], o); m.quad([x0 + 1.3, 46.5, -14.6], [x1 + 1.3, 46.5, -14.6], [x1, 57.9, -12.2], [x0, 57.9, -12.2], u); continue; }
      const q = (x, y, z) => [x, y, z], A = q(x0, yA, zA), B = q(x1, yA, zA), Cc = q(x1, yB, zB), D = q(x0, yB, zB); m.quad(A, B, Cc, D, o); const h = 0.5; m.quad([x1, yA - h, zA], [x0, yA - h, zA], [x0, yB - h, zB], [x1, yB - h, zB], u); m.quad([x0, yA - h, zA], [x1, yA - h, zA], B, A, { ...o, tone: 0.62 }); m.quad([x1, yB - h, zB], [x0, yB - h, zB], D, Cc, { ...o, tone: 0.24 }); m.quad([x1, yA - h, zA], [x1, yB - h, zB], Cc, B, u); m.quad([x0, yB - h, zB], [x0, yA - h, zA], A, D, u); } }
  m.push().move(VIEWER.X, DECK.TOP, VIEWER.Z); viewerForm(m, yaw); m.pop();
}
// бинокль смотровой площадки: тумба, шея, круглая голова, два окуляра; щель для монеты сбоку. Начало — низ тумбы. Он же стоит на земле после огня: пост перенесли (ruin_west.js)
export function viewerForm(m, yaw) {
  m.lathe([[1.9, 0], [1.7, 0.5], [0.75, 0.9], [0.6, 7.6], [0.75, 8.2]], 9, { smooth: true, ...T(0.3) }); m.push().move(0, VIEWER.H, 0).rotY(yaw).rotX(0.04);
  { const s0 = T(0.5, { id: m.id() }); m.push().rotX(Math.PI / 2).lathe([[0, -1.9], [1.5, -1.8], [2.35, -1], [2.45, 0.5], [2.1, 1.5], [0, 1.7]], 14, { smooth: true, ...s0 }).pop(); m.lathe([[0.8, -2.5], [1.1, -1.9]], 9, { smooth: true, ...T(0.3) }); for (const s of [-1, 1]) { m.push().move(s * 1.02, 0.35, 1.4).rotX(Math.PI / 2).lathe([[0.86, 0], [0.92, 2.1], [0.74, 2.15], [0.7, 1.9]], 10, { smooth: true, ...T(0.24) }).pop(); m.push().move(s * 1.02, 0.35, 3.34).rotX(Math.PI / 2); m.poly(m.ring(10, 0, 0.72).reverse(), { ...BONE_D, id: m.id() }); m.pop(); m.push().move(s * 0.8, 0.35, -2.6).rotX(Math.PI / 2).lathe([[0.5, 0], [0.42, 0.9]], 8, { smooth: true, ...T(0.16), cap: 'ud' }).pop(); } m.box(2.2, -0.5, -0.5, 2.9, 0.7, 0.5, T(0.72)); m.box(2.9, -0.06, -0.34, 2.96, 0.1, 0.34, NIGHT); m.tube([[-2.3, -0.4, -0.4], [-3.3, -0.9, -1.6]], 0.2, 4, { ...T(0.6), cap: true }); } m.pop();
}
// вблизи: болты на схватках, камни под ногами, вторая монета — на краю щели не видна снизу, её видно с лестницы
export function nearWatch(m, g, W) { const r = dice(71), b = T(0.72, { id: m.id() }); for (const [x, z] of [[-W.HW, W.Z1], [W.HW, W.Z1]]) for (const y of [4.6, 19.4, 20.6, 35.4]) m.push().move(x + r(-0.25, 0.25), y, z + 1).rotX(Math.PI / 2).lathe([[0.3, 0], [0.24, 0.14], [0, 0.18]], 6, { smooth: true, ...b }).pop(); for (const [x, z] of [[-W.HW, W.Z1], [W.HW, W.Z1], [W.HW, W.Z0], [-W.HW, W.Z0]]) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + r(0, 1), q = r(1.6, 2.3), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; m.push().move(u, g(u, v) - 0.2, v).rotY(r(0, 6)).scale(r(0.5, 1)); m.taper(-0.9, -0.7, 0.9, 0.7, 0, -0.5, -0.4, 0.6, 0.4, r(0.6, 1.1), T(r(0.3, 0.6))); m.pop(); } }

// ── ЖИВОЕ ── кто-то ходит наверху в ногу со странником
export const TREAD = { R: 34, STEP: 15, LATE: 0.85, FALL: 1.08, KEEP: 3 };                       // с какой дали слышит; шаг странника (в мерах места); на сколько опаздывает лишний шаг; сколько летит пыль
const overhead = (x, z) => [Math.max(-DECK.X + 1.5, Math.min(DECK.X - 1.5, x)), Math.max(DECK.Z0 + 1.5, Math.min(DECK.Z1 - 1.5, z))];
const PLANK = [0.34, b => b.hit(1, [[74, 0.8, 0.05], [151, 0.7, 0.036], [238, 0.5, 0.02]], 6).hit(0.4, [[690, 0.5, 0.05], [905, 0.4, 0.04]], 3, 0.07).grit(0.14, 7, 900, 2600, 0.8, 0.12, 0.05)];
export function liveSteps(m, tk, E, g, mem) {
  const t = Math.max(0, tk) / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2), x = E.x ?? 99, z = E.z ?? 99, near = Math.hypot(x, z + 1) < TREAD.R && (E.y ?? 10) < 30; mem.t = t; mem.list ||= [];
  const go = (X, Z) => { const [a, b] = overhead(X, Z); mem.list.push({ x: a, z: b, t, n: mem.n = (mem.n || 0) + 1 }); while (mem.list.length > TREAD.KEEP) mem.list.shift(); if (!E.seam && !E.paper) sound(E, 'вышка: над головой', PLANK, a, b, { R: 110, lv: 0.055, rate: 0.9 + 0.2 * roll(mem.n, 51) }); };
  if (near && mem.x !== undefined) { const d = Math.hypot(x - mem.x, z - mem.z); if (d < 4) mem.run = (mem.run || 0) + d; if (d / Math.max(dt, 1e-3) > 4) { mem.still = 0; mem.owe = mem.n > 0 || mem.run > 6; if (mem.run >= TREAD.STEP) { mem.run = 0; go(x, z); } } else { mem.still = (mem.still || 0) + dt; if (mem.owe && mem.still > TREAD.LATE) { mem.owe = false; mem.run = 0; go(x + 2.6 * (roll(mem.n || 0, 53) - 0.5), z + 2); } } } else { mem.run = 0; mem.owe = false; mem.still = 0; }
  mem.x = x; mem.z = z;
  // пыль сквозь щели: щепоть падает и рассеивается
  const dust = a => ({ tone: 0, code: C.GROUND, emis: a, id: 0 }); for (const s of mem.list) { const u = (t - s.t) / TREAD.FALL; if (u < 0 || u > 1.25) continue; for (let i = 0; i < 6; i++) { const q = Math.max(0, u - 0.05 * i), y = DECK.LOW - 0.3 - (DECK.LOW - 1) * q * q, gx = s.x + (hh(s.n, i, 57) - 0.5) * (1.1 + 2.4 * q) + (E.wx || 0) * q * 3, gz = s.z + (hh(s.n, i, 59) - 0.5) * (0.5 + 2 * q), w = 0.16 + 0.34 * q, h = 0.5 + 3.4 * q * (1 - 0.5 * q), a = 0.62 * (1 - u / 1.3); if (a < 0.13 || y < g(gx, gz)) continue; m.box(gx - w / 2, y, gz - w / 2, gx + w / 2, y + h, gz + w / 2, { ...dust(a), skip: 'd' }); } }
}
