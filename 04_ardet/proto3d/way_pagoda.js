// ═══════════════════════════════════════
// ВХОД В ПОДЗЕМКУ · стеклянная пагода (восток 9, ar_156). Свод — cartways.js, общее — waykit.js, соседи — way_towers.js
//   Канон тыла: «С тыла грузовой лифт и пропуска на шнурках.» Единственный настоящий лифт мира. Башня за ним литая и гладкая, а он железный: копёр, колесо, трос, решётка — тем же железом, что клеть в старой
//   выработке под убежищем (under4.js MINE.cage). Поднимается клеть — противовес уходит вниз, колесо крутится; решётка ходит вверх по стойкам.
//   Пропуска висят на доске у двери, как шахтёрские жетоны: чей крючок пуст, тот внизу. Пуст один.
//   В клети лампа и табурет лифтёра: она поднимается из темноты со своим светом. После пожара пусты все крючки, а клеть стоит наверху.
//   Наше: копёр, доска вместо охранника, табурет, лампа.
// Место: к середине тыла идёт насыпь, ровная на полтораста единиц, по ней и подъезжают; ствол — у самого цоколя. Землю под печатью литой башни не трогаем: у неё своя (look_plastic.js).
// Оси входа: x — вправо для стоящего лицом к решётке, z — наружу, начало — порог на земле; цоколь пагоды — в 28 единицах за порогом, высотой 16.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { frame, feet, tray, T, NIGHT, BONE, TAU, smooth, roll } from './waykit.js';
import { hit } from './roadkit.js';
import { face, lift, once, around, spot } from './way_towerkit.js';

export const OUT = [0.999, -0.041], F = frame(OUT), AT = spot([23507, 11341], OUT, -4, 28);
// ствол: проём −12,2…12,2, справа за решёткой щель противовеса; H — верх стоек, DOWN — где клеть ждёт
export const L = { X0: -12.4, X1: 17.9, Z0: -26, Z1: -2, H: 56, PIT: -62, DOWN: -56, CAGE: [-8.6, 11.4, -24.2, -3.4], MID: 1.4, CW: 16.1, WHEEL: { x: 8.75, y: 65, z: -13.8, r: 7.35 }, GATE: 25, UP: 29.4 };
const IRON = (tone, more) => ({ ...T(tone), emis: 0.16, ...more });
const bar = (m, a, b, r, ink, n = 4) => m.tube([a, b], r, n, ink);

// ── копёр ── пять стоек, по бокам раскосы, наверху балка и опоры колеса
function rig(m, G) {
  const { H, Z0, Z1 } = L, post = (x, z, id) => { const y0 = Math.min(0, G(x, z)) - 4; m.box(x - 0.95, y0, z - 0.95, x + 0.95, H, z + 0.95, { ...IRON(0.62), id, skip: 'd' }); m.box(x - 2, y0, z - 2, x + 2, 0.9, z + 2, { ...IRON(0.5), id: m.id(), skip: 'd' }); };
  for (const [x, z] of [[-13.4, -1.6], [13.3, -1.6], [19, -1.6], [-13.4, -25.6], [19, -25.6]]) post(x, z, m.id());
  for (const z of [-1.6, -25.6]) m.box(-15.4, H, z - 1.1, 21, H + 2.8, z + 1.1, { ...IRON(0.68), id: m.id() }); m.box(-12.4, 30.4, -3.6, 12.4, 32.6, -2.4, { ...IRON(0.62), id: m.id(), skip: 'lr' });
  for (const x of [-13.4, 19]) { const id = m.id(); m.box(x - 0.8, H, Z0, x + 0.8, H + 2, Z1, { ...IRON(0.56), id: m.id(), skip: 'fb' }); m.box(x - 0.5, 28, Z0 + 1, x + 0.5, 29.4, Z1 - 1, { ...IRON(0.56), id, skip: 'fb' }); for (const [a, b] of [[1, 28], [29, H]]) { bar(m, [x, a, Z1], [x, b, Z0], 0.5, { ...IRON(0.6), id }, 3); bar(m, [x, b, Z1], [x, a, Z0], 0.5, { ...IRON(0.6), id }, 3); } }
  for (const dz of [-3, 3]) { const { x, y, z } = L.WHEEL, id = m.id(); for (const dx of [-6, 6]) bar(m, [x + dx, H + 1, z + dz], [x, y + 0.6, z + dz], 0.8, { ...IRON(0.62), id }); m.box(x - 8, H, z + dz - 0.9, x + 8, H + 2, z + dz + 0.9, { ...IRON(0.6), id: m.id() }); }
  // порог рифлёной плитой; сетка перед щелью противовеса
  m.box(-15, -4, -2.2, 20.6, 1, 3.2, { ...IRON(0.56), id: m.id(), skip: 'd' }); { const id = m.id(); for (let k = 0; k < 5; k++) m.box(-12 + k * 5, 1, 0.3, -9.4 + k * 5, 1.12, 0.9, { ...BONE, id, skip: 'd' }); }
  for (let k = 0; k < 4; k++) bar(m, [14.4, 4 + k * 8, -1.2], [18, 9 + k * 8, -1.2], 0.3, { ...IRON(0.7), id: 231 }, 3);
}
// ствол: светлая кромка, ниже темно; лампа идущей клети зажигает на стенках редкий штрих
function pit(m) {
  const { X0, X1, Z0, Z1, PIT } = L;
  for (const [a, b, t, e] of [[1, -2.6, 0.6, 0.08], [-2.6, -12, 0.2, 0.02], [-12, -26, 0.22, 0], [-26, PIT, 0.26, 0]]) { const ink = () => ({ ...T(t), emis: e, id: m.id() }); face(m, [[X0, b, Z0], [X1, b, Z0], [X1, a, Z0], [X0, a, Z0]], ink(), [0, b, 40]); for (const x of [X0, X1]) face(m, [[x, b, Z0], [x, b, Z1], [x, a, Z1], [x, a, Z0]], ink(), [0, b, -14]); face(m, [[X0, b, Z1], [X1, b, Z1], [X1, a, Z1], [X0, a, Z1]], ink(), [0, b, -60]); }
  face(m, [[X0, PIT, Z0], [X1, PIT, Z0], [X1, PIT, Z1], [X0, PIT, Z1]], NIGHT, [0, 60, -14]);
  m.box(X0 - 1, 1, Z0 - 0.9, X1 + 1, 30.4, Z0 - 0.4, { ...NIGHT, id: m.id(), skip: 'd' });                                                 // сзади ствол зашит железом: решётка и клеть — на чёрном
}
// доска пропусков: два ряда по четыре крючка; кнопка вызова — на стойке
export const BOARD = { X: -31.6, W: 14.6, Y: [11.5, 32.5], Z: -1.4, HOOK: [0, 1, 2, 3, 4, 5, 6, 7].map(k => [-29.4 + (k % 4) * 3.5, k < 4 ? 30.4 : 21]), EMPTY: 6 };
function board(m, G) {
  const { X, W, Y, Z } = BOARD; for (const x of [X + 0.8, X + W - 0.2]) m.box(x - 0.6, G(x, Z - 1) - 3, Z - 2, x + 0.6, Y[1] + 1.4, Z - 0.8, { ...IRON(0.6), id: m.id(), skip: 'd' });
  m.box(X, Y[0], Z - 0.8, X + W, Y[1], Z, { ...NIGHT, id: m.id(), skip: 'b' }); m.box(X, Y[0], Z - 0.9, X + W, Y[1], Z - 0.8, { ...IRON(0.5), id: m.id(), skip: 'f' }); const id = m.id(); for (const [a, b, c, d] of [[X, Y[1], X + W, Y[1] + 0.9], [X, Y[0] - 0.9, X + W, Y[0]]]) m.box(a - 0.3, b, Z - 0.9, c + 0.3, d, Z + 0.35, { ...IRON(0.8), id });
  for (const [x, y] of BOARD.HOOK) { m.box(x - 0.3, y - 0.2, Z, x + 0.3, y + 0.9, Z + 0.3, { ...BONE, id: 232 }); m.box(x - 0.3, y - 0.5, Z, x + 0.3, y, Z + 1.5, { ...BONE, id: 232 }); m.box(x - 0.3, y - 0.5, Z + 1.1, x + 0.3, y + 0.7, Z + 1.5, { ...BONE, id: 232 }); }
  m.box(-14.9, 14, -0.7, -11.9, 20, 0.5, { ...IRON(0.4), id: m.id(), skip: 'b' }); m.push().move(-13.4, 17.6, 0.5).rotX(Math.PI / 2).lathe([[1.05, 0], [1.05, 0.5], [0, 0.6]], 8, { tone: 0.9, code: C.CINNABAR, id: m.id() }).pop();
}

// ── ходит ── клеть: пол y; крыша, прутья, лампа, табурет
function cage(m, y) {
  const [a, b, c, d] = L.CAGE, h = 28.5, id = 210; m.push().move(0, y, 0);
  m.box(a, 0, c, b, 1, d, { ...IRON(0.5), id: 211 }); for (let k = 0; k < 4; k++) m.box(a + 0.6 + k * 4.8, 1, c + 1, a + 4.8 + k * 4.8, 1.06, d - 0.6, { ...T(0.86), emis: 0.24, id: 212, skip: 'd' });
  for (const x of [a, b - 1.2]) for (const z of [c, d - 1.2]) m.box(x, 1, z, x + 1.2, h, z + 1.2, { ...IRON(0.7), id, skip: 'ud' });
  m.box(a - 0.4, h, c - 0.4, b + 0.4, h + 1.3, d + 0.4, { ...IRON(0.6), id: 213 });
  { const q = { ...IRON(0.6), id: 214 }; for (let k = 1; k < 7; k++) m.box(a + k * 2.85 - 0.25, 1, c, a + k * 2.85 + 0.25, h, c + 0.5, { ...q, skip: 'udb' }); for (const x of [a, b - 0.5]) for (let k = 1; k < 5; k++) m.box(x, 1, c + k * 4.1, x + 0.5, h, c + k * 4.1 + 0.5, { ...q, skip: 'ud' }); m.box(a, 12, c, b, 13, c + 0.7, { ...q, skip: 'b' }); for (const x of [a, b - 0.7]) m.box(x, 12, c, x + 0.7, 13, d, q); }
  // табурет лифтёра в углу и лампа под крышей
  for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) m.box(8 + x * 0.9 - 0.3, 1, -19.4 + z * 0.9 - 0.3, 8 + x * 0.9 + 0.3, 7.6, -19.4 + z * 0.9 + 0.3, { ...IRON(0.7), id: 215, skip: 'ud' }); m.push().move(8, 7.6, -19.4).lathe([[2.6, 0], [2.7, 0.9], [2.2, 1.3]], 8, { ...T(0.9), emis: 0.3, id: 216, cap: 'u' }).pop();
  m.push().move(L.MID, h - 3.6, -13.8).lathe([[0, 0], [1.2, 0.7], [1.35, 1.7], [0.7, 2.7], [0.7, 3.6]], 8, { tone: 0.9, code: C.CANDLE, emis: 2, id: 217 }).pop();
  for (const s of [-1, 1]) bar(m, [L.MID + s * 4, h + 1.2, -13.8], [L.MID, h + 5, -13.8], 0.35, { ...IRON(0.6), id: 213 }, 3); m.pop();
}
function gate(m, y) {
  const q = { ...BONE, id: 220 }, G0 = L.GATE; m.push().move(0, y, -0.9); for (const v of [1.4, G0 / 2 + 0.6, G0]) m.box(-12.2, v, -0.4, 12.2, v + 1, 0.4, q); for (let k = 0; k <= 8; k++) m.box(-12.2 + k * 2.95, 2.4, -0.25, -11.6 + k * 2.95, G0, 0.25, { ...q, skip: 'ud' }); m.pop();
}
// колесо и тросы: y — где пол клети, a — на сколько повернулось
function wheel(m, y) {
  const { x, y: cy, z, r } = L.WHEEL, a = -y / r, n = 14, id = 224, at = (q, R, dz) => [x + Math.cos(q) * R, cy + Math.sin(q) * R, z + dz], ink = { ...IRON(0.9), emis: 0.3, id };
  for (let k = 0; k < n; k++) { const u = k / n * TAU + a, v = (k + 1) / n * TAU + a; m.quad(at(u, r, 0.8), at(v, r, 0.8), at(v, r - 1.8, 0.8), at(u, r - 1.8, 0.8), ink); m.quad(at(v, r, -0.8), at(u, r, -0.8), at(u, r - 1.8, -0.8), at(v, r - 1.8, -0.8), ink); m.quad(at(u, r, -0.8), at(v, r, -0.8), at(v, r, 0.8), at(u, r, 0.8), { ...IRON(0.5), id }); m.quad(at(v, r - 1.8, -0.8), at(u, r - 1.8, -0.8), at(u, r - 1.8, 0.8), at(v, r - 1.8, 0.8), { ...IRON(0.3), id }); }
  for (let k = 0; k < 5; k++) { const u = k / 5 * TAU + a; bar(m, at(u, 0.6, 0), at(u, r - 1.2, 0), 0.5, ink, 3); } m.push().move(x, cy, z).rotX(Math.PI / 2).lathe([[1.4, -3.6], [1.4, 3.6]], 6, { ...IRON(0.5), id: 225, cap: 'ud' }).pop();
  const rope = { ...BONE, id: 226 }; bar(m, [x - r, cy, z], [L.MID, y + 33.5, z], 0.42, rope, 3); const w = -8 - y * 0.82; bar(m, [L.CW, cy, z], [L.CW, w + 11, z], 0.42, rope, 3); m.box(L.CW - 1.5, w, z - 4, L.CW + 1.5, w + 11, z + 4, { ...IRON(0.56), id: 227 });
}
// пропуска: белая карточка на шнурке; когда клеть идёт, воздух из ствола их шевелит
function tags(m, s, gust, wind) {
  BOARD.HOOK.forEach(([x, y], k) => { if (k === BOARD.EMPTY) return; const a = (0.05 + 0.1 * wind) * Math.sin(s * (1.5 + 0.2 * roll(k, 1)) + k) + gust * 0.5 * Math.sin(s * 7 + k * 1.7), b = 0.06 + gust * 0.5 * (0.6 + 0.4 * Math.sin(s * 9 + k)), n = 6.9 - (k % 3) * 0.7; m.push().move(x, y + 0.2, BOARD.Z + 0.95).rotX(-b).rotZ(a);
    for (const d of [-1, 1]) m.quad([d * 0.12 - 0.22, 0, 0], [d * 0.12 + 0.22, 0, 0], [d * 0.62 + 0.2, -n * 0.72, 0.05], [d * 0.62 - 0.2, -n * 0.72, 0.05], { ...(k % 3 === 1 ? BONE : IRON(0.62)), id: 233 }); m.quad([-1.15, -n - 1.9, 0.1], [1.15, -n - 1.9, 0.1], [1.15, -n * 0.7, 0.1], [-1.15, -n * 0.7, 0.1], { ...BONE, id: 234 }); m.quad([-0.6, -n + 0.1, 0.14], [0.6, -n + 0.1, 0.14], [0.6, -n * 0.7 - 0.5, 0.14], [-0.6, -n * 0.7 - 0.5, 0.14], { ...NIGHT, id: 235 }); m.pop(); });
}
// расписание ответа: клеть идёт 0,2–1,95 с, встала, решётка вверх 2,05–2,85 с; дальше стоит открытой
export const cageAt = t => (t < 0.2 ? L.DOWN : t < 1.95 ? L.DOWN * (1 - smooth(((t - 0.2) / 1.75) ** 0.8)) : -0.7 * Math.exp(-(t - 1.95) * 5) * Math.sin((t - 1.95) * 16));
export const gateAt = t => (t < 2.05 ? 0 : t < 2.85 ? L.UP * smooth((t - 2.05) / 0.8) : L.UP - 0.6 * Math.exp(-(t - 2.85) * 5) * Math.abs(Math.sin((t - 2.85) * 11)));
const LAMP = { x: 0, y: L.DOWN + 26, z: 0, k: 0.35 };

export function buildPagoda(m, g, o = {}) {
  const G = (x, z) => g(...F.world(x, z)); F.into(m); rig(m, G); pit(m); board(m, G);
  if (o.hot) { cage(m, 0); gate(m, L.UP); wheel(m, 0); }                                  // после огня живое формы не собирается (main.js putForm, quiet): клеть наверху, решётка поднята
  const v0 = m.p.length / 3; tray(m, [[-6, 41, -3], [-10.7, 37, -3], [-10.7, L.PIT, -3]], { up: [0, 0, 1], w: 1.4 }); lift(m, v0, 0.34); m.pop();
}
export function livePagoda(m, tk, E, g, mem = {}) {
  const t = Number.isFinite(E.deed) ? E.deed : -1, y = cageAt(t), s = tk / 60, k = E.calm ? 0.4 : 1, [x, z] = F.world(0, -12); F.into(m);
  once(mem, E.deed, [[0, () => E.sfx && E.sfx.switchClick && E.sfx.switchClick(0.5, 0)], [0.2, () => E.sfx && E.sfx.strain && E.sfx.strain(0.6)], [1.95, () => E.sfx && E.sfx.thud && E.sfx.thud(0.45)], [2.05, () => hit(E, 'chain', x, z, { lv: 0.05, rate: 0.9 })], [2.85, () => hit(E, 'iron', x, z, { lv: 0.05, rate: 0.8 })]]);
  cage(m, y); gate(m, gateAt(t)); wheel(m, y); tags(m, s, k * smooth((t - 0.5) / 0.5) * (1 - smooth((t - 1.9) / 1.6)), E.wind || 0); m.pop();
  const [lx, lz] = F.world(L.MID, -13.8); LAMP.x = lx; LAMP.z = lz; LAMP.y = y + 24; LAMP.k = 0.5 + 0.4 * smooth((y + 30) / 30);
}
export const PAGODA = {
  rows: [['way_pagoda', AT, { stone: true }, buildPagoda, 1, [0, 0], feet(F, [[-13, -5, 7.6], [-5, -5, 7.4], [3, -5, 7.4], [11, -5, 7.4], [18, -5, 7.4], [-13, -16, 8], [-2, -16, 8], [9, -16, 8], [19, -16, 8], [-13, -25, 7], [-3, -25, 7], [8, -25, 7], [18, -25, 7], [-30, -2, 3.4], [-25.4, -2, 3], [-20.6, -2, 3.2]]), around(F, -60, 36, -28, 78), { live: livePagoda, lives: [], view: [120, 4], holes: [['p', ...[[L.X0, L.Z0], [L.X1, L.Z0], [L.X1, L.Z1], [L.X0, L.Z1]].map(q => F.world(...q))]], lamps: [{ x: 0, y: 0, z: 0, r: 96, k: 0.8, breath: 0.03, flicker: 0.03, ph: 0.2, dot: false, at: () => LAMP, stop: p => p }] }]],
  door: { station: 'ar_156', thing: 'way_pagoda', at: AT, out: OUT, steps: 10, how: 'lift' },
};
