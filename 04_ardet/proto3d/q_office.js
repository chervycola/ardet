// ═══════════════════════════════════════
// КАНЦЕЛЯРИЯ СО СПИНЫ — место городка office, достроено 02.01.2027 (weave/QUALITY_2027-01-02.md). Сам дом, окно №3, лента и доска актов — models.js, townink.js, как были.
//   На фасаде: «Приём бланков о выдаче бланков».
//   Что видно: сзади из окна вниз идёт дощатый жёлоб, под ним ящик. Рядом тележка, на ней бланки, увязанные в пачки; ручками — к углу дома, за которым окно №3.
//   Что случается: в доме стукнет печать — и по жёлобу съедет бланк, шлёпнется в ящик. Бланк чистый, печати на нём нет.
//   Второе дно: эти пачки и везут к окну №3, на приём. Круг замкнут, никто не внакладе.
//   Огонь: жёлоб деревянный, бумага горит с домом. Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_office.mjs.
// ═══════════════════════════════════════
import { T, RED_S, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, roll, sound } from './roadkit.js';

export const CHUTE = { X: -7, W: 2.1, TOP: [21.4, -30.4], LOW: [6.6, -47.6], T: 11, SLIDE: 1.15, STAMP: 0.5 };         // [высота, вглубь] вверху и внизу; раз в сколько секунд — в среднем; сколько едет; за сколько до того стукнет печать
// когда стукнет в n-й раз и который раз идёт сейчас: чиновник — не метроном, стучит от семи до пятнадцати секунд
export const stampAt = n => CHUTE.T * (n + 0.35 * roll(n, 41));
const turnOf = t => { const n = Math.floor(t / CHUTE.T); return t < stampAt(n) ? n - 1 : n; };
const WX = -8;
export const CRATE = { X: -7, Z: -50.6, W: 3.6, D: 3, H: 4.2 }, TRUCK = { X: 6, Z: -46, YAW: 1.15 };
export const OFFICE_FEET = [[-11, -3, -54, -47], [-9.6, -4.4, -47, -41], [1, 11.5, -50.5, -41]];                                             // ящик; низ жёлоба, где доски на высоте глаз (под верхом проходят); тележка
const WOOD = (t = 0.42) => T(t, { hatch: 'along' }), PAPER = t => T(t);
const along = (f, x, n = 0) => { const [ya, za] = CHUTE.TOP, [yb, zb] = CHUTE.LOW, l = Math.hypot(yb - ya, zb - za), ny = -(zb - za) / l, nz = (yb - ya) / l; return [CHUTE.X + x, mix(ya, yb, f) + ny * n, mix(za, zb, f) + nz * n]; };      // n — над дном жёлоба
// лист: низ в точке p, лежит по осям a (вдоль) и x; печать — красный кружок
function sheetAt(m, P, seal = true, tone = 0.95, w = 1.05, h = 1.5) {
  const id = m.id(); m.quad(P(-w, h), P(w, h), P(w, -h), P(-w, -h), { ...PAPER(tone), id }); const ln = T(0.4, { id: m.id() }); for (const y of [0.9, 0.45, 0]) m.quad(P(-w * 0.72, y + 0.1, 0.04), P(w * (y === 0 ? 0.1 : 0.7), y + 0.1, 0.04), P(w * (y === 0 ? 0.1 : 0.7), y, 0.04), P(-w * 0.72, y, 0.04), ln);
  if (seal) m.poly(Array.from({ length: 8 }, (_, k) => P(w * 0.3 + Math.cos(k / 8 * TAU) * 0.44, -h * 0.5 + Math.sin(k / 8 * TAU) * 0.44, 0.06)), { ...RED_S, id: m.id() });
}
export function buildBack(m, g) {
  const gy = (x, z) => g(x, z), { X, W } = CHUTE;
  // справа у фасада — скобы от второй водосточной трубы, пустые: труба на углу дома, где просыпаются (q_house.js)
  for (const y of [9, 19, 29]) { m.box(27.3, y, -0.2, 29.3, y + 0.8, 0.15, T(0.16)); for (const x of [27.3, 29]) m.box(x, y, 0.15, x + 0.3, y + 0.8, 1.6, T(0.16)); }
  // жёлоб: дно из трёх досок, два борта; вверху — в окно, внизу — над ящиком; козлы посередине
  for (let k = 0; k < 3; k++) { const x0 = -W + k * W * 2 / 3 + 0.06, x1 = x0 + W * 2 / 3 - 0.12; m.quad(along(0, x0), along(0, x1), along(1, x1), along(1, x0), WOOD(0.56 + 0.05 * (k % 2))); m.quad(along(1, x0, -0.35), along(1, x1, -0.35), along(0, x1, -0.35), along(0, x0, -0.35), WOOD(0.2)); m.quad(along(1, x0), along(1, x1), along(1, x1, -0.35), along(1, x0, -0.35), WOOD(0.6)); }
  for (const s of [-1, 1]) { const a = s * W, b = s * (W + 0.34); for (const [p, q, t] of [[a, a, 0.38], [b, b, 0.3]]) m.quad(along(0, p, 1.1), along(0, q, -0.5), along(1, q, -0.5), along(1, p, 1.1), WOOD(t)); m.quad(along(0, a, 1.1), along(0, b, 1.1), along(1, b, 1.1), along(1, a, 1.1), WOOD(0.66)); m.quad(along(1, a, 1.1), along(1, b, 1.1), along(1, b, -0.5), along(1, a, -0.5), WOOD(0.6)); }
  for (const f of [0.38, 0.86]) { const p = along(f, 0, -0.5); for (const s of [-1, 1]) for (const k of [-1, 1]) { const x = X + s * (W + 0.7), z = p[2] + k * 2.3 * (p[1] / 15 + 0.35); m.tube([[x, gy(x, z) - 0.6, z], [X + s * (W - 0.1), p[1] - 0.1, p[2]]], 0.34, 5, { ...WOOD(0.36), cap: true }); } m.box(X - W - 0.5, p[1] - 0.55, p[2] - 0.35, X + W + 0.5, p[1], p[2] + 0.35, WOOD(0.5)); }
  // окно подъёмное (проём — в models.js, середина на WX): нижняя створка поднята и стоит поверх верхней — с боковинами, во весь проём; под ней темно; на подоконнике край жёлоба
  m.box(X - 3.4, 20.2, -31.1, X + 3.4, 21, -30.1, T(0.9)); m.quad([WX + 4.95, 20.05, -30.05], [WX - 4.95, 20.05, -30.05], [WX - 4.95, 25.6, -30.05], [WX + 4.95, 25.6, -30.05], T(0.04, { id: m.id() }));
  { const o = T(0.86, { id: m.id() }); m.box(WX - 4.9, 25.4, -30.7, WX + 4.9, 26.2, -30.1, o); for (const [x, w] of [[-4.9, 0.7], [-0.25, 0.5], [4.2, 0.7]]) m.box(WX + x, 26.2, -30.6, WX + x + w, 30, -30.1, { ...o, skip: 'ud' }); m.box(WX - 1, 26.2, -30.85, WX + 1, 26.5, -30.6, T(0.3)); }      // внизу — ручка
  // ящик, в нём ворох
  { const { X: cx, Z: cz, W: w, D: d, H: h } = CRATE, y = gy(cx, cz); m.push().move(cx, y - 0.3, cz).rotY(0.06); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const y0 = 0.3 + k * 1.34; m.box(-w, y0, s * d - 0.16, w, y0 + 1.16, s * d + 0.16, WOOD(0.44 + 0.06 * (k % 2))); m.box(s * w - 0.16, y0, -d, s * w + 0.16, y0 + 1.16, d, WOOD(0.36 + 0.06 * (k % 2))); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * w - 0.35, 0, sz * d - 0.35, sx * w + 0.35, h + 0.3, sz * d + 0.35, WOOD(0.3)); m.box(-w, 0.2, -d, w, 0.5, d, T(0.14));
    const r = dice(7); for (let i = 0; i < 13; i++) { const x = r(-w + 1.1, w - 1.1), z = r(-d + 1, d - 1), a = r(0, 6.3), yy = h - 1.3 + i * 0.11, c = Math.cos(a), s = Math.sin(a), tx = r(-0.25, 0.25), tz = r(-0.25, 0.25); sheetAt(m, (u, v, n = 0) => [x + u * c + v * s, yy + u * tx + v * tz + n, z - u * s + v * c], false, 0.84 + 0.11 * (i % 2)); } m.pop(); }
  // тележка с пачками: два колеса, рама, ручки к углу дома
  m.push().move(TRUCK.X, gy(TRUCK.X, TRUCK.Z), TRUCK.Z).rotY(TRUCK.YAW);
  for (const s of [-1, 1]) { m.push().move(s * 2.5, 1.5, -1.6).rotY(Math.PI / 2).rotX(0); m.tube(Array.from({ length: 11 }, (_, k) => [Math.cos(k / 10 * TAU) * 1.4, Math.sin(k / 10 * TAU) * 1.4, 0]), 0.24, 5, T(0.2)); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI + 0.3; m.tube([[Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0], [-Math.cos(a) * 1.3, -Math.sin(a) * 1.3, 0]], 0.1, 3, T(0.5)); } m.pop(); m.tube([[s * 1.9, 2.9, -4], [s * 1.9, 3, 2.6], [s * 1.7, 4, 5.6], [s * 1.7, 4.2, 6.8]], 0.26, 5, { ...WOOD(0.5), cap: true }); m.box(s * 1.9 - 0.2, 0, 2.2, s * 1.9 + 0.2, 2.9, 2.6, T(0.3)); }
  m.tube([[-2.7, 1.5, -1.6], [2.7, 1.5, -1.6]], 0.2, 5, T(0.24)); for (let k = 0; k < 5; k++) m.box(-2.2, 3.1, -3.9 + k * 1.34, 2.2, 3.4, -2.75 + k * 1.34, WOOD(0.44 + 0.05 * (k % 2)));
  const bale = (x, y, z, a, h, seed) => { m.push().move(x, y, z).rotY(a); m.box(-1.05, 0, -1.5, 1.05, h, 1.5, T(0.88, { id: m.id() })); const id = m.id(); for (let q = 1; q < 5; q++) m.box(-1.09, h * q / 5, -1.54, 1.09, h * q / 5 + 0.05, 1.54, T(0.5, { id })); const rope = T(0.2, { id: m.id() }); m.box(-1.12, -0.02, -0.1, 1.12, h + 0.05, 0.1, rope); m.box(-0.1, -0.02, -1.56, 0.1, h + 0.06, 1.56, rope); m.tube([[-0.5, h + 0.2, -0.3], [0, h + 0.06, 0], [0.5, h + 0.24, 0.25]], 0.09, 3, rope); sheetAt(m, (u, v, n = 0) => [u, h + 0.03 + n, -v], false, 0.95); m.pop(); };
  for (const [x, y, z, a, h] of [[-1.1, 3.4, -2.3, 0.04, 1.7], [1.1, 3.4, -2.2, -0.05, 1.5], [-1.1, 3.4, 0.9, -0.03, 1.5], [1.1, 3.4, 1, 0.05, 1.7], [0, 5.12, -2.2, 0.1, 1.4], [0.1, 5.12, 0.9, 1.4, 1.5]]) bale(x, y, z, a, h);
  m.pop();
  // одна пачка у ящика: увяжут и её
  m.push().move(-1.6, gy(-1.6, -49.5), -49.5).rotY(0.4); m.box(-1.05, 0, -1.5, 1.05, 1, 1.5, T(0.86, { id: m.id() })); { const id = m.id(); for (let q = 1; q < 4; q++) m.box(-1.09, q * 0.25, -1.54, 1.09, q * 0.25 + 0.05, 1.54, T(0.5, { id })); } sheetAt(m, (u, v, n = 0) => [u, 1.03 + n, -v], false, 0.95); m.pop(); m.tube(Array.from({ length: 15 }, (_, k) => { const a = k * 0.9, r = 1.1 - k * 0.04; return [-2.6 + Math.cos(a) * r, gy(-2.6, -52.6) + 0.14 + k * 0.02, -52.6 + Math.sin(a) * r * 0.8]; }), 0.1, 3, T(0.34));
}
// ── ЖИВОЕ ── стук печати в доме, бланк едет по жёлобу, падает в ящик
const STAMP = [0.3, b => b.hit(0.9, [[118, 0.7, 0.05], [236, 0.5, 0.03], [610, 0.3, 0.012]], 3).hit(0.35, [[420, 0.4, 0.02], [980, 0.3, 0.012]], 1.5, 0.016)], SLIDE = [1.1, b => b.hiss(0.5, 900, 4200, 0.95, 0, 0.5, 0.8).hit(0.22, [[300, 0.5, 0.04], [760, 0.4, 0.03]], 8, 0.98)];
export function slideAt(t) { const u = t - stampAt(turnOf(t)); return u < CHUTE.STAMP ? null : u < CHUTE.STAMP + CHUTE.SLIDE ? ((u - CHUTE.STAMP) / CHUTE.SLIDE) ** 1.6 : null; }
export function liveBack(m, tk, E, g, mem) {
  const d = Math.hypot((E.x ?? 0) - CHUTE.X, (E.z ?? 0) + 42); if (d > 130) return; const t = Math.max(0, tk) / 60, n = turnOf(t), u = t - stampAt(n), f = slideAt(t), a = 0.5 * (roll(n, 3) - 0.5), near = d < 70 && !E.seam && !E.paper;
  if (f !== null) { const c = Math.cos(a), s = Math.sin(a), L = Math.hypot(CHUTE.LOW[0] - CHUTE.TOP[0], CHUTE.LOW[1] - CHUTE.TOP[1]); sheetAt(m, (x, v, q = 0) => along(mix(0.02, 0.97, f) - (v * c + x * s) / L, x * c - v * s, 0.12 + q + 0.1 * Math.sin(f * 20 + v)), false, 0.97); }
  if (mem.n !== undefined && near) { if (n !== mem.n) sound(E, 'канцелярия: печать', STAMP, CHUTE.X, -28, { R: 120, lv: 0.045 }); else if (mem.u < CHUTE.STAMP && u >= CHUTE.STAMP) sound(E, 'канцелярия: бланк', SLIDE, CHUTE.X, -42, { R: 90, lv: 0.03, rate: 0.95 + 0.1 * roll(n, 7) }); } mem.n = n; mem.u = u;
}
