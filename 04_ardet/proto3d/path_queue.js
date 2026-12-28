// ═══════════════════════════════════════
// ОЧЕРЕДЬ К СТОЛУ — путь «Счёт», станция «Мёртвые души» (кольцо 5, равнина). Издали у дороги стоят люди в затылок к столу: идёт перепись. Подходишь — это намогильные столбики
// под кровельками, за каждым холмик: считают мёртвых, и считают наравне с живыми. Холмики лежат на восток: от городка видны люди, обратной дорогой — могилы.
//   Так они и числились: умерший между ревизиями до следующей считался живым, и подать за него платили («ревизская душа», первая ревизия — 1718). Сказка — от «сказать»:
//   писарь не обходил дворы, ему рассказывали; отсюда стол. Кровелька над могилой — голубец. Человечий крой столбика — наш, источника у него нет.
//   Столбиков двадцать девять — столько же зарубок на кости у костра (pathways.js TALLY). На счётах отложено двадцать девять, последняя костяшка ждёт. Постоял у стола — она
//   переезжает сама, и в другой раз в хвосте стоит ещё один столбик, свежего дерева, ростом со странника; колышек за ним уже отмерил следующее место. Прибавки — не больше
//   семи: тридцать шесть душ содержали одного солдата.
//   За столом никого, и стула нет: книга и счёты раскрыты к тому, кто подошёл с дороги, — он и стоит на месте писаря. Киноварь одна — лента очереди, та же, что у Канцелярии.
// Начало — середина стола. −z — к дороге (там место писаря), +z — в поле (туда уходит ряд), −x — запад, городок. Черновик и кадры — проба помощника 28.12.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = T(0.04), BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const q4 = (m, sd, a, b, c, d, o) => (sd < 0 ? m.quad(d, c, b, a, o) : m.quad(a, b, c, d, o)), t3 = (m, sd, a, b, c, o) => (sd < 0 ? m.tri(c, b, a, o) : m.tri(a, b, c, o));
// N — сколько в ряду, MORE — сколько ещё может прибавиться, STEP — шаг человека от человека, BEND — куда уходит хвост, ME — рост странника; STILL — сколько постоять, чтобы сосчитали
export const QUEUE = { N: 29, MORE: 7, STEP: 10.6, BEND: -46, Z0: 21, TOP: 11.4, ME: 24, STILL: 3, SLIDE: 0.9, FAR: 620 };
export function queuePlaces(n) { const out = []; let z = QUEUE.Z0; for (let i = 0; i < n; i++) { const u = i / (QUEUE.N - 1), kid = i < QUEUE.N && hh(i, 7, 23) < 0.2; out.push({ x: QUEUE.BEND * u * u + (hh(i, 3, 17) - 0.5) * 2.8, z, i, kid }); z += QUEUE.STEP * (kid ? 0.8 : 0.9 + hh(i, 5, 19) * 0.28); } return out; }   // шаг живой: кто-то стоит теснее, кто-то отстал
// столбик: плаха с покатыми плечами, голова-чурка с медным крестиком (издали — лицо), сверху кровелька (издали — шапка)
function post(m, H, s, o = {}) {
  const W = o.W ?? 6.2, D = 4, tone = o.tone ?? (0.13 + hh(s, 1, 31) * 0.09), t = T(tone), cop = T(o.tone > 0.5 ? 0.3 : 0.8), hw = 1.75, rw = o.rw ?? 2.6, rd = 2.5, roofH = o.roofH ?? 2.8, e = H - roofH, headB = e - 3.5, shT = headB + 0.1, shB = shT - 3.6, id = m.id();
  const P = [[-1, W * 0.6, D * 0.6], [shB * 0.55, W * 0.52, D * 0.52], [shB, W * 0.5, D * 0.48], [shT, hw * 0.86, D * 0.36]];
  for (const [ax, sd] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) { const f = { ...t, id: m.id() }; for (let k = 0; k < 3; k++) { const [y0, w0, d0] = P[k], [y1, w1, d1] = P[k + 1]; if (ax === 'x') q4(m, sd, [sd * d0, y0, w0], [sd * d0, y0, -w0], [sd * d1, y1, -w1], [sd * d1, y1, w1], f); else q4(m, sd, [-d0, y0, sd * w0], [d0, y0, sd * w0], [d1, y1, sd * w1], [-d1, y1, sd * w1], f); } }   // у каждой стороны один номер: шва поперёк нет — с ним издали выходила бочка
  const cr = T(tone > 0.5 ? 0.3 : 0.42, { id: m.id() }); for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const z = (hh(s, k, 61) - 0.5) * W * 0.62, y0 = 1.5 + hh(s, k, 67) * 3, y1 = y0 + (shB - y0) * (0.45 + hh(s, k, 71) * 0.5), X = y => sx * (D * (y < shB * 0.55 ? 0.6 - 0.08 * (y + 1) / (shB * 0.55 + 1) : 0.52 - 0.04 * (y - shB * 0.55) / (shB * 0.45)) + 0.05); q4(m, sx, [X(y0), y0, z + 0.09], [X(y0), y0, z - 0.09], [X(y1), y1, z + 0.06], [X(y1), y1, z + 0.18], cr); }   // трещины: издали складки одежды
  const R = (y, r) => m.ring(8, y, D * 0.4 * r, hw * 1.08 * r, Math.PI / 8), A = R(headB, 0.9), B = R(headB + 1.2, 1.04), E1 = R(e + 0.5, 1); for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; m.quad(A[k], A[j], B[j], B[k], { ...t, id }); m.quad(B[k], B[j], E1[j], E1[k], { ...t, id }); }
  for (const sx of [-1, 1]) { const x = sx * (D * 0.4 + 0.18), i2 = m.id(); q4(m, sx, [x, headB + 0.7, 0.26], [x, headB + 0.7, -0.26], [x, headB + 3, -0.26], [x, headB + 3, 0.26], { ...cop, id: i2 }); q4(m, sx, [x, headB + 1.8, 0.8], [x, headB + 1.8, -0.8], [x, headB + 2.3, -0.8], [x, headB + 2.3, 0.8], { ...cop, id: i2 }); }
  const r = T(tone * (tone > 0.5 ? 0.9 : 0.7)); for (const sz of [-1, 1]) { q4(m, sz, [-rd, e, sz * rw], [rd, e, sz * rw], [rd, H, 0], [-rd, H, 0], r); q4(m, -sz, [-rd, e - 0.5, sz * rw], [rd, e - 0.5, sz * rw], [rd, H - 0.5, 0], [-rd, H - 0.5, 0], NIGHT); } for (const sx of [-1, 1]) t3(m, sx, [sx * rd * 0.96, e - 0.5, rw], [sx * rd * 0.96, e - 0.5, -rw], [sx * rd * 0.96, H, 0], T(tone * 0.6));
}
function mound(m, len, wid, h, s, tone = 0.24) { const N = 5, o = T(tone, { id: m.id() }); let prev = null; for (let i = 0; i <= N; i++) { const u = i / N, x = 1 + u * len, k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 3.2))), w = wid / 2 * (0.35 + 0.65 * k), y = h * k * (0.9 + hh(i, s, 5) * 0.2), R = [[x, -0.3, -w], [x, y * 0.72, -w * 0.62], [x, y * 0.72, w * 0.62], [x, -0.3, w]]; if (prev) for (let j = 0; j < 3; j++) m.quad(prev[j + 1], R[j + 1], R[j], prev[j], o); prev = R; } }
const stand = (m, g, { x, z, i }, H, o) => { m.push().move(x, g(x, z), z); if (!o.straight) m.rotX((hh(i, 11, 31) - 0.5) * 0.13).rotZ((hh(i, 13, 37) - 0.5) * 0.14); m.rotY((hh(i, 15, 41) - 0.5) * 0.35); post(m, H, i, o); m.pop(); };
const lie = (m, g, { x, z, i, kid }, ...q) => { m.push().move(x + 1.6, g(x + 12, z), z).rotY((hh(i, 19, 47) - 0.5) * 0.1); mound(m, kid ? 14 : 22, kid ? 7 : 8.4, ...q); m.pop(); };

// ── холмики ── земля: огонь их не берёт. Списка не станет, а они лежат
export function buildMounds(m, g) { for (const p of queuePlaces(QUEUE.N)) lie(m, g, p, 3.2, p.i); return m; }
// ── ряд, стол, лента ──
export function buildQueue(m, g) {
  for (const p of queuePlaces(QUEUE.N)) stand(m, g, p, p.kid ? 14.5 + hh(p.i, 9, 29) * 3 : 21.5 + hh(p.i, 9, 29) * 5, { W: p.kid ? 5 : 6 + hh(p.i, 17, 43) * 1.3, rw: 2.3 + hh(p.i, 21, 53) * 0.7, roofH: 2.3 + hh(p.i, 23, 59) * 1.1 });
  const y0 = g(0, 0), L = T(0.22), top = QUEUE.TOP; m.push().move(0, y0, 0);
  m.box(-14, top - 1, -5.4, 14, top, 5.4, T(0.28)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * 12 - 0.8, -0.8, sz * 4 - 0.8, sx * 12 + 0.8, top - 1, sz * 4 + 0.8, { ...L, skip: 'du' }); m.box(-12, 2.2, -4.3, 12, 3.2, -3.7, L); m.box(-12, 2.2, 3.7, 12, 3.2, 4.3, L);
  { m.push().move(1.4, top, -0.6); m.box(-5.4, 0, -3.6, 5.4, 0.45, 3.6, T(0.16)); const id = m.id(), ln = m.id(), flat = (x0, x1, z0, z1) => m.quad([x0, 0.97, z1], [x1, 0.97, z1], [x1, 0.97, z0], [x0, 0.97, z0], { ...NIGHT, id: ln });   // книга раскрыта к стоящему: двадцать девять строк, в конце каждой одинаковая чёрточка
    m.box(-5, 0.45, -3.2, -0.15, 0.95, 3.2, { ...T(0.86), id }); m.box(0.15, 0.45, -3.2, 5, 0.95, 3.2, { ...T(0.86), id }); for (let k = 0; k < QUEUE.N; k++) { const pg = k < 15 ? 0 : 1, z = 2.75 - (k % 15) * 0.38, x1 = pg ? -0.5 : 4.7; flat(x1 - 2.1 - hh(k, pg, 77) * 0.9, x1, z - 0.08, z + 0.08); flat(x1 - 3.95, x1 - 3.8, z - 0.14, z + 0.14); } m.pop(); }
  m.box(-13.4, top, 2.2, -5, top + 4.6, 5, T(0.18)); m.box(-13.6, top + 4.6, 2, -4.8, top + 5.2, 5.2, T(0.26));                                   // закрытый ларец: к нему прислонены счёты
  m.box(7.2, top, 1.6, 9, top + 1.7, 3.4, T(0.1)); m.tube([[8.1, top + 1.2, 2.5], [8.9, top + 5.4, 3.1], [10.4, top + 8.4, 3.5]], u => 0.12 + 0.34 * Math.sin(Math.min(1, u * 1.1) * Math.PI) * (u > 0.35 ? 1 : 0.3), 4, { ...BONE, flat: 0.35 });   // чернильница, перо
  m.box(10, top, -2.9, 13, top + 0.4, 0.1, T(0.36)); m.box(10.95, top + 0.4, -1.95, 12.05, top + 1.2, -0.85, T(0.3)); m.pop();                       // шандал
  { const P = [[-12, 18, 12], [-13, 14, 30], [-14.5, 10.8, 45]], id = m.id(); for (const [x, h, z] of P) { const y = g(x, z); m.box(x - 1.2, y - 1, z - 1.2, x + 1.2, y + h, z + 1.2, T(0.16, { skip: 'du' })); m.box(x - 1.8, y + h, z - 1.8, x + 1.8, y + h + 1.6, z + 1.8, T(0.6)); }
    for (let k = 0; k < 2; k++) { const a = P[k], b = P[k + 1], ya = g(a[0], a[2]) + a[1], yb = g(b[0], b[2]) + b[1]; for (const sd of [-1, 1]) q4(m, sd, [a[0], ya - 2.8, a[2]], [b[0], yb - 2.8, b[2]], [b[0], yb - 0.8, b[2]], [a[0], ya - 0.8, a[2]], { ...RED, id }); } }
  return m;
}
// ── живое ── more — сколько прибавилось, slid — где последняя костяшка (0 — справа, 1 — отложена), lit — горит ли свеча, burn — сколько её сгорело
export function queueLive(m, g, { more = 0, slid = 0, lit = false, burn = 0 } = {}) {
  const top = QUEUE.TOP, y0 = g(0, 0), n = QUEUE.N + more, P = queuePlaces(n + 1);
  m.push().move(0, y0, 0).move(-9.2, top, 0.1).rotY(Math.PI + 0.06).rotX(-0.26);                                                              // счёты: лицом туда же
  { const w = 9.4, h = 9.6, fr = T(0.2, { id: m.id() }), bead = m.id(), dk = m.id(), rows = [0, 0, Math.floor(n / 10), n % 10, 0];
    for (const sx of [-1, 1]) m.box(sx * w / 2 - 0.35, 0, -0.45, sx * w / 2 + 0.35, h, 0.45, fr); for (const y of [0, h - 0.7]) m.box(-w / 2, y, -0.45, w / 2, y + 0.7, 0.45, fr); m.quad([-w / 2, 0.7, -0.4], [w / 2, 0.7, -0.4], [w / 2, h - 0.7, -0.4], [-w / 2, h - 0.7, -0.4], { ...NIGHT, id: m.id() });
    rows.forEach((k, r) => { const y = h - 1.75 - r * ((h - 2.4) / rows.length); m.box(-w / 2, y - 0.07, -0.07, w / 2, y + 0.07, 0.07, T(0.5, { id: fr.id })); for (let b = 0; b < 10; b++) { const xl = -w / 2 + 0.75 + b * 0.6, xr = w / 2 - 0.75 - (9 - b) * 0.6, u = b < k ? 1 : r === 3 && b === k ? slid : 0, x = xr + (xl - xr) * u; m.box(x - 0.24, y - 0.52, -0.3, x + 0.24, y + 0.52, 0.5, b === 4 || b === 5 ? T(0.34, { id: dk }) : { ...BONE, id: bead }); } }); }
  m.pop();
  for (let k = 0; k < more; k++) { const p = P[QUEUE.N + k], age = more - 1 - k; stand(m, g, p, QUEUE.ME, { tone: [0.8, 0.5, 0.32, 0.22][Math.min(3, age)], straight: true }); lie(m, g, p, age ? 3.8 : 5, p.i, age ? 0.2 : 0.1); }   // последний — свежего дерева, холмик сырой; прежние темнеют год за годом
  { const { x, z } = P[n]; m.push().move(x, g(x, z), z).rotZ(0.06); m.taper(-0.9, -0.9, 0.9, 0.9, -1, -0.8, -0.8, 0.8, 0.8, 8, { ...T(0.2), skip: 'du' }); m.box(-0.8, 8, -0.8, 0.8, 8.3, 0.8, BONE); m.pop(); }                             // колышек: следующее место отмерено
  { const h = 4.6 - 3.4 * burn; m.push().move(11.5, y0 + top + 1.2, -1.4); m.box(-0.4, 0, -0.4, 0.4, h, 0.4, { ...BONE, id: m.id() }); if (lit) m.push().move(0, h, 0).lathe([[0.12, 0], [0.55, 0.8], [0.4, 1.7], [0, 3]], 6, { tone: 1, code: C.CANDLE, emis: 2, smooth: true }).pop(); else m.box(-0.08, h, -0.08, 0.08, h + 0.6, 0.08, NIGHT); m.pop(); }   // кто меняет свечу, не видно
  return m;
}
// сосчитан ли странник: память очереди. was — его сосчитали; прибавка — той же мерой, что на кости: по одному за возвращение, но не меньше одного — он сам
export const queueMore = (was, trips) => (Number.isFinite(was) ? Math.min(QUEUE.MORE, Math.max(1, trips || 0)) : 0);
const KEY = 'ardet3d_queue'; export const queueWas = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && Number.isFinite(v.was) ? v.was : null; } catch (e) { return null; } }; const queueSave = was => { try { localStorage.setItem(KEY, JSON.stringify({ was })); } catch (e) { /* не помнится */ } };
// живое по кадрам. Прибавка меняется, только пока странник далеко: при нём в хвосте никто не появляется
export function liveQueue(m, tk, E, gm, mem) {
  const trips = E.trips || 0, d = Math.hypot(E.x, E.z), t = tk / 60; if (mem.more === undefined || d > QUEUE.FAR) { mem.was = queueWas(); mem.more = queueMore(mem.was, trips); mem.slid = 0; mem.from = null; }
  standing = mem.more;
  if (mem.from === null && !mem.slid && !E.paper && E.still >= QUEUE.STILL && Math.abs(E.x) < 34 && E.z > -44 && E.z < 18) { mem.from = t; if (!Number.isFinite(mem.was)) queueSave(trips); }
  if (mem.from !== null) { const k = Math.min(1, (t - mem.from) / QUEUE.SLIDE); mem.slid = k * k * (3 - 2 * k); if (k >= 1) { mem.slid = 1; mem.from = null; if (E.sfx && E.sfx.tock) E.sfx.tock(0.7); } }
  const lit = !!E.sky && (E.sky.night || E.sky.moon > 0 || E.sky.sun < 0.4), burn = lit ? Math.max(0, Math.min(1, (E.phase - 0.42) / 0.55)) : 0, key = [mem.more, mem.slid.toFixed(2), lit, burn.toFixed(2)].join();
  if (mem.key !== key) { mem.m = (mem.m || new Mesh()).clear(); queueLive(mem.m, gm, { more: mem.more, slid: mem.slid, lit, burn }); mem.key = key; } m.stamp(mem.m);
}
export const QUEUE_FEET = [[-14, 14, -5.4, 5.4], [-12, 12, 1.8], [-13, 30, 1.8], [-14.5, 45, 1.8], ...queuePlaces(QUEUE.N + QUEUE.MORE).map(p => [+p.x.toFixed(1), +p.z.toFixed(1), 3.4])];
// столбики прибавки держат с той минуты, как встали
let standing = 0; export const queueFeetOn = i => i < 4 + QUEUE.N + standing;
