// ═══════════════════════════════════════
// ОСТАНОВКА В ДОЛИНЕ — форма месту st_239 (кольцо 9, восток; путь «Счёт»); цепляется за ключ таблички, как все вещи колец (ringthings.js, RING_BUILDS)
// ═══════════════════════════════════════
// Слова места прежние — src/content/cover_layer.js: «Рейсов два, утренний и вечерний. Ожидающих — девять: в шляпах, в рабочих куртках, одна с корзиной. Не садятся ни в один. Водитель им кивает», «Глаза — пуговицы,
// пришиты накрепко, крест-накрест. У крайнего куртка новая, ещё в магазинных складках». Здесь по ним — девять вещей, а не девять людей.
// Как было: Нагоро на Сикоку; жителей осталось двадцать пять, кукол — сотни. Шьёт их одна мастерица, по одной взамен умерших и уехавших: тулово — свёрнутые газеты и вата, лицо — трикотаж, глаза — пуговицы, одежда — самого
// соседа (en.wikipedia.org/wiki/Nagoro; nippon.com). Ждут и на остановке. Имени мастерицы здесь нет.
// Наше: автобус, шофёр, вязанье до земли и зонт. Что случается: крайний держит зонт не над собой, а чуть назад — над тем, кто встанет за ним. Встал — ты десятый. На закате и на рассвете с юга приходит автобус; у остановки
// дорога ныряет, и он весь клюёт носом. Открывает дверь первому в очереди, шофёр поворачивается и кивает — всем сразу; закрыл, уехал. Не вошёл никто. Куклы не шевелятся никогда, ветер их не берёт.
// В пожаре: место памяти (burnwords.js, MEMORY) — огонь его обходит; кольцо сгорело, а очередь стоит, и автобус ходит по расписанию.
// Оси: +x — восток, к дороге; +z — юг. Начало — середина очереди; сдвиг от места — SHIFT (к западу стоит арка без букв).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hit, sound } from './roadkit.js';
import { ROAD } from './way3_stop_road.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const STOP = { KEY: 'now:east:остановка в долине:2830', SHIFT: [34, 0] };
const FACE = T(0.9);

// ── КУКЛА ── старая куртка, набитая соломой и газетой; лицо — мешок с узлом на затылке, глаза — пуговицы, пришиты крест-накрест. Больше в лице ничего нет. Стоит или сидит лицом к +z; ноль — подошвы
const ball = (m, x, y, z, r, o, n = 5) => m.push().move(x, y, z).lathe([[0, -r], [r, -0.15 * r], [r * 0.7, 0.7 * r], [0, r]], n, { ...o, smooth: true }).pop();
const limb = (m, P, r0, r1, o, n = 5) => m.sweep(P, u => mix(r0, r1, u), n, { ...o, id: m.id(), fine: 2 });
// солома из прорехи: несколько стеблей веером, dir — куда
function straw(m, x, y, z, [dx, dy, dz], s, n = 5) { const o = { ...BONE, id: m.id() }; for (let k = 0; k < n; k++) { const a = (roll(k, s) - 0.5) * 1.5, b = (roll(k, s + 1) - 0.5) * 1.3, l = 1.3 + 1.5 * roll(k, s + 2), e = [x + (dx + a) * l, y + (dy + b) * l, z + (dz + (roll(k, s + 3) - 0.5)) * l], w = 0.13; m.tri([x - w, y, z], [x + w, y, z], e, o); m.tri([x + w, y, z], [x - w, y, z], e, o); } }
// газета: белый клочок, столбцы штрихами
function paper(m, w, h, s) { const id = m.id(); m.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0.1], [w / 2, h / 2, 0], [-w / 2, h / 2, 0.1], { ...BONE, id }); const o = { ...NIGHT, id }; for (let c = 0; c * 0.55 < w - 0.5; c++) { const x = -w / 2 + 0.35 + c * 0.55, l = h * (0.4 + 0.45 * roll(c, s)); m.quad([x - 0.1, h / 2 - 0.25 - l, 0.13], [x + 0.1, h / 2 - 0.25 - l, 0.13], [x + 0.1, h / 2 - 0.25, 0.13], [x - 0.1, h / 2 - 0.25, 0.13], o); } }
const wrap = f => k => (k <= 1 || k >= f ? { tone: 0.9, code: 0 } : null);                    // в вырезе платка и капюшона — лицо
function hat(m, d) {
  const o = { ...(d.hatInk || T(0.7)), id: m.id() }, L = (P, n = 9, q = {}) => m.lathe(P, n, { ...o, smooth: true, ...q });
  if (d.hat === 'straw') { m.push().move(0, 1.05, 0).rotX(-0.08); L([[4.5, -0.15], [4.3, 0.2], [2.25, 0.55], [2.1, 1.9], [1.3, 2.4], [0, 2.5]], 11); L([[2.33, 0.5], [2.22, 1.15]], 11, { ...NIGHT, id: m.id() }); m.pop(); }
  else if (d.hat === 'cap') { m.push().move(0, 0.95, 0); L([[2.2, -0.1], [2.25, 0.9], [1.5, 1.75], [0, 1.95]]); m.taper(-1.7, 1.2, 1.7, 3.9, 0, -1.6, 1.2, 1.6, 3.7, 0.3, o); m.pop(); }
  else if (d.hat === 'kerchief') { L([[1.3, -2.7], [2.15, -1.8], [2.4, 0], [2.25, 1.5], [1.4, 2.6], [0, 2.9]], 10, { inks: wrap(9) }); m.taper(-0.8, 1.1, 0.8, 2.1, -3.4, -0.5, 1.2, 0.5, 1.9, -2.4, o); }
  else if (d.hat === 'bonnet') { m.push().move(0, 0.9, 0); L([[2.4, -0.4], [2.5, 0.8], [1.7, 1.8], [0, 2.1]]); m.taper(-2.5, 0.8, 2.5, 4.2, -0.2, -2.2, 0.8, 2.2, 3.9, 0.35, o); const c = [[2.5, 0.9], [2.5, -1.6], [-2.5, -1.6], [-2.5, 0.9]]; for (let k = 0; k < 3; k++) { const [xa, za] = c[k], [xb, zb] = c[k + 1]; m.quad([xb, -4.6, zb], [xa, -4.6, za], [xa * 0.98, 0.4, za * 0.9], [xb * 0.98, 0.4, zb * 0.9], o); } m.pop(); }
  else if (d.hat === 'hood') { m.push().move(0, 0, -0.35); L([[1.7, -2.8], [2.5, -1.6], [2.65, 0.2], [2.3, 1.9], [1.3, 2.9], [0, 3.2]], 10, { inks: wrap(9) }); m.pop(); }
}
function head(m, d) {
  m.push().move(0, d.sit ? 17.1 : 20.6, d.sit ? 0.5 : 0.35).rotY(d.look || 0).rotX(d.nod || 0).rotZ(d.side || 0);
  m.lathe([[0.95, -2.5], [1.85, -1.5], [2.1, 0], [1.75, 1.6], [0, 2.5]], 9, { ...FACE, id: m.id(), smooth: true, ph: TAU / 18 });
  if (d.hat !== 'kerchief' && d.hat !== 'hood' && d.hat !== 'bonnet') { m.push().move(0, -1.6, -1.6).rotX(-2.2); m.lathe([[0.35, 0], [0.42, 0.5], [0.85, 1.5]], 6, { ...FACE, id: m.id() }); m.pop(); }                         // узел мешка
  for (const s of [-1, 1]) { const k = { ...NIGHT, id: m.id() }, n = { ...BONE, id: k.id }; m.push().move(s * 0.82, 0.35, 1.93).rotY(s * 0.4); m.poly(Array.from({ length: 7 }, (_, j) => [Math.cos(j / 7 * TAU) * 0.42, Math.sin(j / 7 * TAU) * 0.42, 0.1]), k); for (const q of [-1, 1]) m.quad([-0.2, -0.2 * q - 0.05, 0.14], [0.2, 0.2 * q - 0.05, 0.14], [0.2, 0.2 * q + 0.05, 0.14], [-0.2, -0.2 * q + 0.05, 0.14], n); m.pop(); }
  hat(m, d); m.pop();
}
function doll(m, d, i) {
  m.push().move(d.x, d.y || 0, d.z).rotY(d.yaw || 0).scale(d.k || 1);
  const jac = { ...d.coat, id: m.id() }, leg = d.legs || T(0.16), boot = d.boot || NIGHT, up = y => y - (d.sit ? 1.6 : 0), hs = [];
  for (const s of [-1, 1]) {
    if (d.sit) { limb(m, [[s * 1.7, 7.9, 0.2], [s * 1.9, 8, 3.8], [s * 2, 7.6, 6.2]], 1.75, 1.45, leg); limb(m, [[s * 2, 7.8, 6.2], [s * 2, 1.6, 6.2]], 1.4, 1.2, leg); }
    else limb(m, [[s * 1.6, 9.6, 0], [s * 1.75, 5.6, 0.35], [s * 1.8, 2, 0]], 1.8, 1.35, leg);
    const id = m.id(); m.push().move(s * (d.sit ? 2 : 1.8), 0, d.sit ? 6.2 : 0); m.lathe([[1.35, 0.6], [1.5, 3.4]], 5, { ...boot, id, smooth: true }); m.taper(-1.15, -1.3, 1.15, 3, 0, -1, -1.2, 1, 2.2, 1.5, { ...boot, id, skip: 'd' }); m.pop();
  }
  // тулово набито неровно, плечи мягкие
  const fat = d.fat || 1, W = u => (u < 0.3 ? mix(3.3, 3.75, u / 0.3) : u < 0.72 ? 3.73 : mix(3.7, 1.25, ((u - 0.72) / 0.28) ** 1.5)) * fat; m.sweep([[0, up(8.2), -0.1], [0, up(11), 0.35], [0, up(15.2), 0.2], [0, up(16.9), 0], [0, up(17.9), 0.05], [0, up(18.7), 0.15]], (u, a) => { const q = 1 + 0.05 * Math.sin(a * 3 + i * 2 + u * 9); return [W(u) * q, W(u) * 0.74 * q]; }, 9, { ...jac, cap: 'a' });
  if (d.apron) m.quad([-2.6, up(7), 2.95], [2.6, up(7), 2.95], [2.1, up(16.4), 2.75], [-2.1, up(16.4), 2.75], { ...BONE, id: m.id() });
  (d.arms || [[[4.9, 13, 0.4], [4.4, 9.4, 1.6]], [[4.9, 13, 0.4], [4.4, 9.4, 1.6]]]).forEach((A, k) => { const s = k ? 1 : -1, P = [[3, 17, 0.1], ...A].map(([x, y, z]) => [s * x, up(y), z]); limb(m, P, 1.45, 1.1, d.coat); const e = P[2], b = P[1], l = Math.hypot(e[0] - b[0], e[1] - b[1], e[2] - b[2]) || 1, h = [0, 1, 2].map(j => e[j] + (e[j] - b[j]) / l * 0.9); hs.push(h); ball(m, ...h, 1.05, { ...BONE, id: m.id() }); });
  if (d.towel) m.tube(Array.from({ length: 9 }, (_, k) => { const a = (k / 8 - 0.5) * 5.4; return [Math.sin(a) * 1.75, up(18.2), Math.cos(a) * 1.5 + 0.2]; }), 0.55, 4, { ...BONE, id: m.id() }); else m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU; return [Math.sin(a) * 1.3, up(18.75), Math.cos(a) * 1.15 + 0.2]; }), 0.2, 3, { ...NIGHT, id: m.id() });   // полотенце или верёвка, которой завязан мешок
  if (d.extra) d.extra(m, hs, up); m.pop(); m.push().move(d.x, d.y || 0, d.z).rotY(d.yaw || 0).scale(d.k || 1); head(m, d); m.pop();
}
// ── что у них в руках ──
const cane = (m, [, [x, y, z]]) => { m.tube([[x, y + 1.6, z - 0.6], [x + 0.1, y + 1.7, z + 0.6], [x + 0.2, y, z + 0.9], [x + 0.5, 0, z + 1.4]], 0.26, 5, { ...T(0.62), id: m.id() }); straw(m, x - 0.4, y + 1.4, z - 1, [0, 0.2, -0.3], 11, 4); };
const basket = (m, [[x, y, z]]) => { m.push().move(x + 0.4, y - 5.4, z + 0.2); m.lathe([[1.6, 0], [2.5, 1.2], [2.7, 2.6]], 9, { ...T(0.5), id: m.id(), smooth: true }); m.tube([[-2.5, 2.4, 0], [-1.6, 5.2, 0], [0, 6, 0], [1.6, 5.2, 0], [2.5, 2.4, 0]], 0.25, 4, { ...T(0.5), id: m.id() }); for (const [a, b, l] of [[-0.7, 0.35, 8.2], [0.3, 0.2, 9.4], [1, -0.1, 7.6]]) { m.push().move(a, 1.6, 0.4).rotZ(-b).rotX(0.35); m.tube([[0, 0, 0], [0, 4, 0]], 0.42, 5, { ...BONE, id: m.id() }); m.tube([[0, 4, 0], [0.2, l, 0.4]], u => 0.42 - 0.3 * u, 4, { ...T(0.35), id: m.id() }); m.pop(); } m.pop(); };   // лук-порей
const press = (m, hs, up) => { m.push().move(-3.6, up(12.4), 0.6).rotY(-1.2).rotZ(0.35).scale(1); m.box(-2.6, -1.6, -0.35, 2.6, 1.6, 0.35, { ...BONE, id: m.id() }); m.push().move(0, 0, 0.38); paper(m, 4.6, 2.8, 5); m.pop(); m.pop(); straw(m, 0.9, up(18.6), -1.2, [0.2, 0.3, -0.5], 23, 5); };   // газета под мышкой
const parcel = (m, hs, up) => { m.push().move(0, 9.6, 4.6); m.lathe([[1.6, -0.6], [2.6, 0.4], [2.2, 1.8], [0.5, 2.6]], 7, { ...T(0.72), id: m.id(), smooth: true }); for (const s of [-1, 1]) m.tri([0, 2.3, 0], [s * 1.9, 3.7, 0.3], [s * 1.2, 2.5, 0.2], { ...T(0.72), id: m.id() }); m.pop(); m.push().move(4.6, up(13.2), 1.9).rotY(0.9); paper(m, 1.7, 2, 9); m.pop(); };                                                       // узелок на коленях; на локте прореха, в ней газета
const doze = (m, hs, up) => { straw(m, 2.2, 2.9, 7.2, [0.3, -0.1, 0.5], 31, 4); m.push().move(-4.7, up(13), 1.8).rotY(-0.8); paper(m, 1.6, 1.9, 4); m.pop(); };
const bag = (m, [[x, y, z]]) => { const o = { ...BONE, id: m.id() }; m.taper(x - 1.9, z - 1, x + 1.9, z + 1, y - 7.2, x - 1.5, z - 0.5, x + 1.5, z + 0.5, y - 1.6, o); for (const s of [-1, 1]) m.tube([[x - 0.9, y - 1.8, z + s * 0.4], [x, y + 0.2, z + s * 0.2], [x + 0.9, y - 1.8, z + s * 0.4]], 0.16, 3, o); };
// вязанье: спицы, полотно полосами — с колен на землю и складками в кучу по колено: сидит давно. Клубок у ног
function knit(m, hs) {
  const o = k => ({ ...(k % 4 < 2 ? BONE : T(0.24)), id: k % 4 < 2 ? 211 : 212 }); for (const s of [-1, 1]) m.tube([[s * 3.4, 10.4 + s * 0.3, 4.8], [-s * 1.9, 12.4, 6.6]], 0.17, 4, { ...T(0.8), id: m.id() });
  const P = [[11.1, 6], [10.2, 7.2], [8.7, 8.4], [5.4, 8.9], [2.6, 9.2]]; for (let k = 0; k < 7; k++) { const z = k % 2 ? 9 : 13.4 - 0.4 * k, y = 0.5 + 0.62 * k; P.splice(5, 0); P.push([y, z]); } P.reverse(); const rows = []; for (let k = 0; k + 1 < P.length; k++) { const n = Math.max(1, Math.round(Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]) / 1.1)); for (let i = 0; i < n; i++) rows.push([mix(P[k][0], P[k + 1][0], i / n), mix(P[k][1], P[k + 1][1], i / n)]); } rows.push(P.at(-1));
  rows.forEach(([y, z], k) => { if (!k) return; const [y0, z0] = rows[k - 1], w = 2.5, a = [-w, y0, z0], b = [w, y0, z0], c = [w, y, z], d = [-w, y, z]; m.quad(a, b, c, d, o(k)); m.quad(d, c, b, a, o(k)); });
  ball(m, 4.6, 1.3, 10.6, 1.5, { ...BONE, id: m.id() }, 8); m.tube([[4.6, 2.6, 10.6], [3, 8, 8.6], [1.2, 11.2, 6]], 0.08, 3, { ...BONE, id: m.id() });
}
// зонт: держит крайний, наклонён назад, над тем, кто встанет за ним. Куртка на нём новая, в магазинных складках; бирка не срезана
const UMB = { R: 9.6, H: 3.9, TILT: 0.24 };
function umbrella(m, [[x, y, z]], up) {
  m.push().move(x + 0.2, y, z).rotX(-UMB.TILT); m.tube([[0, -3.4, 0.9], [0, -4, 0.3], [0, -3.4, 0], [0, 15.2, 0]], 0.24, 5, { ...T(0.55), id: m.id() }); m.push().move(0, 11.4, 0); const n = 8, id = m.id(), low = m.id(), q = (r, k) => { const a = k / n * TAU + 0.2; return [Math.sin(a) * r, UMB.H * (1 - (r / UMB.R) ** 1.8), Math.cos(a) * r]; };
  for (let k = 0; k < n; k++) for (const [a, b] of [[0.3, 5], [5, UMB.R]]) { m.quad(q(b, k), q(b, k + 1), q(a, k + 1), q(a, k), { ...T(0.07), id }); const dn = v => [v[0], v[1] - 0.2, v[2]]; m.quad(dn(q(b, k + 1)), dn(q(b, k)), dn(q(a, k)), dn(q(a, k + 1)), { ...T(0.16), id: low }); }
  for (let k = 0; k < n; k++) m.tube([q(0.4, k), q(5, k), q(UMB.R, k)].map(v => [v[0], v[1] - 0.35, v[2]]), 0.13, 3, { ...BONE, id: m.id() }); m.pop(); m.pop();
  const c = { ...T(0.62), id: m.id() }, f = (P, w = 0.1) => { for (let k = 0; k + 1 < P.length; k++) { const [a, b, z0] = P[k], [a1, b1, z1] = P[k + 1], l = Math.hypot(a1 - a, b1 - b) || 1, u = -(b1 - b) / l * w, v = (a1 - a) / l * w; m.quad(...(z0 > 0 ? [[a - u, b - v, z0], [a1 - u, b1 - v, z1], [a1 + u, b1 + v, z1], [a + u, b + v, z0]].reverse() : [[a - u, b - v, z0], [a1 - u, b1 - v, z1], [a1 + u, b1 + v, z1], [a + u, b + v, z0]]), c); } };
  for (const sz of [1, -1]) { const zz = sz * 3.02 + 0.3; f([[-1.9, up(9), zz], [-1.9, up(16), sz * 2.7 + 0.2]]); f([[1.9, up(9), zz], [1.9, up(16), sz * 2.7 + 0.2]]); f([[-3, up(11.3), zz], [3, up(11.3), zz]]); f([[-3, up(14), zz], [3, up(14), zz]]); }
  m.push().move(4.9, up(9.8), 2.6).rotY(0.5); m.tube([[0, 0.9, 0], [0.1, -0.2, 0.2]], 0.06, 3, { ...BONE, id: m.id() }); m.box(-0.9, -2.6, 0.1, 0.9, -0.2, 0.25, { ...BONE, id: m.id() }); m.pop();
}
const E = Math.PI / 2;                                                                       // лицом к дороге; смотрят чуть вправо, на юг, — откуда ему идти
export const DOLLS = [
  { x: 23.6, z: 3, yaw: E, look: -0.55, coat: T(0.12), hat: 'straw', legs: T(0.3), towel: true, arms: [[[4.6, 13, 0.2], [4, 9.2, 1.4]], [[5, 13.2, 0.8], [4.6, 9.8, 2.6]]], extra: cane },
  { x: 15.2, z: 2, yaw: E + 0.12, look: -0.8, k: 0.92, coat: T(0.42), hat: 'kerchief', hatInk: T(0.6), apron: true, legs: T(0.5), arms: [[[4.8, 12.8, 1.4], [3.4, 11.6, 4]], [[4.8, 13, 0.4], [4.3, 9.6, 1.6]]], extra: basket },
  { x: 7, z: 3.4, yaw: E - 0.1, look: -0.4, nod: 0.08, k: 1.03, coat: T(0.26), hat: 'cap', hatInk: T(0.1), legs: T(0.14), extra: press },
  { x: -2.4, z: -3.2, sit: true, look: -0.1, nod: 0.3, k: 0.95, coat: T(0.6), hat: 'kerchief', hatInk: BONE, legs: T(0.34), arms: [[[4.7, 13, 1.4], [2, 11.6, 4.4]], [[4.7, 13, 1.4], [2, 11.6, 4.4]]], extra: knit },
  { x: -10, z: -3.4, sit: true, look: 0.25, nod: 0.46, side: 0.12, k: 1.02, coat: T(0.08), hat: 'straw', legs: T(0.24), towel: true, arms: [[[4.6, 12.6, 1.6], [3, 9.8, 4.6]], [[4.6, 12.6, 1.6], [3, 9.8, 4.6]]], extra: doze },
  { x: -17.4, z: -3.2, sit: true, look: -0.35, k: 0.93, coat: T(0.36), hat: 'bonnet', hatInk: T(0.76), legs: T(0.14), arms: [[[4.6, 12.6, 1.6], [2.4, 10, 4.2]], [[4.6, 12.6, 1.6], [2.4, 10, 4.2]]] },
  { x: -24.6, z: -3.4, sit: true, look: 0.4, nod: 0.12, coat: T(0.2), hat: 'cap', hatInk: T(0.66), legs: T(0.4), towel: true, arms: [[[4.6, 12.6, 1.6], [3, 10.6, 4.4]], [[4.6, 12.6, 1.6], [3, 10.6, 4.4]]], extra: parcel },
  { x: -34, z: 2.6, yaw: E + 0.1, look: -0.5, k: 0.97, coat: T(0.5), hat: 'hood', hatInk: T(0.5), legs: T(0.12), fat: 1.08, extra: bag },
  // крайний вышел из затылка посмотреть, не едет ли: развёрнут к югу, зонт отведён назад и вбок — место десятого там, и шофёра с него видно
  { x: -42.4, z: 4.6, yaw: E - 0.72, look: -0.2, k: 1.02, coat: T(0.16), hat: 'cap', hatInk: T(0.2), legs: T(0.3), arms: [[[4.6, 13, 1.2], [3.8, 13.6, 3.8]], [[4.8, 13, 0.4], [4.3, 9.4, 1.6]]], extra: umbrella },
];
export function buildStop(m, g, o = {}) {
  DOLLS.forEach((d, i) => doll(m, { ...d, y: g(d.x, d.z) }, i));
  // скамья: два бруса и три железные ноги
  const yb = g(-13.5, -4), w = T(0.36), leg = T(0.2); m.box(-29, yb + 6.2, -7.4, 2.4, yb + 7.2, -1, w); m.box(-29, yb + 9.5, -8.4, 2.4, yb + 13, -7.6, w); for (const x of [-26, -13.5, -1]) { m.box(x - 0.8, yb - 1, -8.4, x + 0.8, yb + 13, -7.6, leg); m.box(x - 0.8, yb - 1, -2.4, x + 0.8, yb + 6.2, -1.4, leg); }
  // навес: два столба и лист
  for (const x of [-30.5, 4]) m.box(x - 0.7, g(x, -9) - 1, -9.7, x + 0.7, yb + 30, -8.3, T(0.18)); { const id = m.id(), A = [[-33, yb + 29.5, -11.5], [6.5, yb + 29.5, -11.5], [6.5, yb + 32, 3.5], [-33, yb + 32, 3.5]]; m.quad(A[3], A[2], A[1], A[0], T(0.5, { id })); m.quad(...A.map(([a, b, c]) => [a, b - 0.5, c]), T(0.2, { id: m.id() })); m.quad([-33, yb + 31.4, 3.5], [6.5, yb + 31.4, 3.5], [6.5, yb + 32, 3.5], [-33, yb + 32, 3.5], T(0.7, { id: m.id() })); }
  pole(m, g); return m;
}
// столбик: круг с чертой, под ним расписание — заполнены две строки, утром и вечером
function pole(m, g) {
  const [px, pz] = [29, 9]; m.push().move(px, g(px, pz), pz); m.lathe([[2.4, -0.5], [2.3, 1.2], [0.6, 1.5]], 9, { ...T(0.5), smooth: true, cap: 'u' }); m.box(-0.35, 1, -0.35, 0.35, 30, 0.35, T(0.6)); m.push().move(0, 29, 0);
  for (const s of [-1, 1]) { m.push().rotY(s > 0 ? 0 : Math.PI); m.poly(Array.from({ length: 16 }, (_, k) => [Math.cos(k / 16 * TAU) * 4, Math.sin(k / 16 * TAU) * 4, 0.45]), { ...BONE, id: m.id() }); m.quad([-4, -0.9, 0.52], [4, -0.9, 0.52], [4, 0.9, 0.52], [-4, 0.9, 0.52], { ...NIGHT, id: m.id() }); m.quad([-3, -13.4, 0.4], [3, -13.4, 0.4], [3, -5.4, 0.4], [-3, -5.4, 0.4], { ...BONE, id: m.id() }); const k = { ...NIGHT, id: m.id() }, bar = (a, b, c, d) => m.quad([a, b, 0.47], [c, b, 0.47], [c, d, 0.47], [a, d, 0.47], k); bar(-3, -6.7, 3, -5.9); for (let r = 1; r < 9; r++) bar(-2.6, -6.7 - r * 0.72, 2.6, -6.62 - r * 0.72); bar(-1.2, -13, -1.1, -6.8); bar(-0.7, -8.05, 1.5, -7.5); bar(-0.7, -11.65, 1.5, -11.1); m.pop(); }
  m.pop(); m.pop();
}
// ── АВТОБУС ── маленький, поселковый: дважды в сутки, утром и вечером, едет с юга на север по дороге кольца. У остановки дорога ныряет в ложбину, и он весь клюёт носом — кланяется. Встал, открыл дверь первому в
// очереди, водитель кивнул всем сразу, закрыл и поехал: никто не вошёл. Ждёт, если странник на дороге. Нос — +z, левый бок, где дверь, — +x (движение левостороннее, руль справа)
const B = { W: 13, L: 40, FL: 7, BELT: 17.5, WIN: 29.5, TOP: 35, F: 27, R: -25, WR: 4.7, STEP: 4, V: 82 };            // полуширина, полудлина, пол, пояс, верх окон, крыша, оси, колесо; STEP — шаг пути; V — ход
export const RUNS = [0.445, 0.935], RIDE = { STOP: 0, OPEN: 0.9, NOD: 2.6, SHUT: 5.2, GO: 6.4 };                      // часы двух рейсов: в сумерки и на рассвете; что когда у остановки, секунды
const way = new WeakMap(); let gLast = null;
// путь: место через STEP единиц, сглаженное (автобус в угол не ходит), и высота земли под ним — тоже сглаженная
export function wayOf(g) {
  let w = way.get(g); if (w) return gLast = w; const P = [ROAD[0]], X = [], Z = [], H = []; for (let k = 1; k < ROAD.length; k++) { const a = ROAD[k - 1], b = ROAD[k], n = 6; for (let i = 1; i <= n; i++) P.push([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); }
  const soft = (A, r) => A.map((_, k) => { let s = 0, n = 0; for (let j = -r; j <= r; j++) { const q = A[k + j]; if (q === undefined) continue; const v = r + 1 - Math.abs(j); s += q * v; n += v; } return s / n; }), x = soft(P.map(q => q[0]), 8), z = soft(P.map(q => q[1]), 8); let left = 0; X.push(x[0]); Z.push(z[0]);
  for (let k = 1; k < x.length; k++) { let l = Math.hypot(x[k] - x[k - 1], z[k] - z[k - 1]), t = 0; while (left + l - t >= B.STEP) { t += B.STEP - left; left = 0; X.push(mix(x[k - 1], x[k], t / l)); Z.push(mix(z[k - 1], z[k], t / l)); } left += l - t; }
  for (let k = 0; k < X.length; k++) H.push(Math.max(...[-1, 0, 1].map(j => g(X[k] + j * 7, Z[k])))); w = { X, Z, H: soft(H, 9), n: X.length, g }; let best = 0; for (let k = 0; k < w.n; k++) if (Math.abs(Z[k] - 31) < Math.abs(Z[best] - 31) && Math.abs(X[k] - 40) < 30) best = k; w.stop = best * B.STEP; w.end = (w.n - 14) * B.STEP; way.set(g, w); gLast = w; return w;
}
const at = (A, u) => { const k = cl(u / B.STEP, 0, A.length - 1.001), i = Math.floor(k); return mix(A[i], A[i + 1], k - i); };
// поза: середина между осями, поворот, наклон. Клюёт носом, но не ныряет: наклон не больше двенадцати градусов, а земля под ним не выше днища — поднимают рессоры; каждое колесо стоит на своей земле (buildBus)
const PITCH = 0.21, bend = (v, to) => to * Math.tanh(v / to);
export function poseOf(w, u) { const xf = at(w.X, u + B.F), zf = at(w.Z, u + B.F), xr = at(w.X, u + B.R), zr = at(w.Z, u + B.R), hf = at(w.H, u + B.F), hr = at(w.H, u + B.R), k = -B.R / (B.F - B.R), x = mix(xr, xf, k), z = mix(zr, zf, k), a = Math.atan2(xf - xr, zf - zr), c = Math.cos(a), s = Math.sin(a), tilt = -bend(Math.atan2(hf - hr, B.F - B.R), PITCH); let y = mix(hr, hf, k), lift = 0;
  const under = (lx, lz) => w.g(x + c * lx + s * lz, z - s * lx + c * lz), L = [B.F, 1, B.R].map(lz => [under(-9, lz), under(9, lz), lz]), lean = bend(Math.atan2(L.reduce((n, q) => n + q[1] - q[0], 0) / 3, 18), 0.07);
  for (const [l, r, lz] of L) lift = Math.max(lift, Math.max(l, r) - 2.6 - (y - Math.sin(tilt) * lz)); return { x, z, y: y + lift, a, tilt, lean }; }
// ход: v не больше, чем позволит путь до остановки и до того, кто на дороге
const fresh = () => ({ on: false, run: -1, last: -1, u: 0, v: 0, at: null, done: false, roll: 0 });
export const RIDER = fresh();
function drive(R, w, dt, ahead) {
  const top = d => Math.sqrt(2 * 40 * Math.max(0, d)); let v = B.V; if (!R.done) v = Math.min(v, top(w.stop - u0(R))); if (ahead < 1e8) v = Math.min(v, top(ahead - 14));
  R.v += cl(v - R.v, -58 * dt, 30 * dt); if (R.v < 0.4 && v < 0.4) R.v = 0; R.u += R.v * dt; R.roll += R.v * dt / B.WR;
  if (!R.done && w.stop - R.u < 0.6) { R.v = 0; if (R.at === null) R.at = 0; R.at += dt; if (R.at > RIDE.GO) R.done = true; }
  if (R.u > w.end) { R.on = false; R.last = R.run; }
}
const u0 = R => R.u, LONG = 0.045;                                                          // сколько суток длится рейс: за это окно он и начинается
export function ride(R, w, ph, dt, ahead = 1e9) {
  const run = RUNS.findIndex(p => ph >= p && ph < p + LONG); if (run < 0 && !R.on) { R.last = -1; return; }
  if (!R.on && run >= 0 && R.last !== run) { Object.assign(R, fresh(), { on: true, run, v: B.V }); for (let t = (ph - RUNS[run]) * 720; t > 0 && R.on; t -= 0.1) drive(R, w, 0.1, 1e9); if (!R.on) { R.last = run; return; } }   // странник пришёл посреди рейса — автобус там, где ему положено
  if (R.on) drive(R, w, dt, ahead);
}
const stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
const LITE = { tone: 0.9, code: 0, emis: 0.42 }, PALE = T(0.82), DARK = T(0.1), GLOW = { tone: 1, code: C.LIT, emis: 1 }, LAMP_RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const WINS = [[-36, -24], [-22.5, -10.5], [-9, 3], [4.5, 17]], DOOR = [19.5, 33.5];
function body(m) {
  const { W, L, FL, BELT, WIN, TOP } = B, q2 = (s, a, b, c, d, o) => (s > 0 ? m.quad(a, b, c, d, o) : m.quad(b, a, d, c, o)), side = m.id(), low = 3.6;
  // бок: s — +1 левый (там дверь). Панель от порога до пояса, полоса, столбики окон, верх
  for (const s of [-1, 1]) { const x = s * W, S = (z0, z1, y0, y1, o) => q2(s, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], o), pan = { ...PALE, id: side }, col = { ...PALE, id: side }, zs = s > 0 ? [[-L, DOOR[0]], [DOOR[1], L - 1]] : [[-L, L - 1]];
    for (const [a, b] of zs) { S(a, b, low, 10, pan); S(a, b, 10, 11.6, { ...DARK, id: m.id() }); S(a, b, 11.6, BELT, pan); } S(-L, L - 3, WIN, TOP - 1, pan);
    const edge = [-L, ...WINS.flat(), ...(s > 0 ? DOOR : [18.5, 34])]; for (let k = 0; k < edge.length; k += 2) S(edge[k], edge[k + 1] ?? L - 3, BELT, WIN, col); S(s > 0 ? DOOR[1] : 34, L - 3, BELT, WIN, col); if (s > 0) S(DOOR[0], DOOR[1], WIN - 0.6, WIN, col); }
  // лоб, зад, крыша, дно
  m.quad([-W, low, L], [W, low, L], [W, BELT - 1.5, L], [-W, BELT - 1.5, L], { ...PALE, id: m.id() }); m.quad([-W, WIN, L - 3.4], [W, WIN, L - 3.4], [W, TOP, L - 4], [-W, TOP, L - 4], { ...PALE, id: m.id() }); m.box(-8, WIN + 0.8, L - 3.4, 8, TOP - 0.8, L - 2.9, { ...GLOW, id: m.id() }); for (const s of [-1, 1]) m.quad([s * W - 0.6, BELT - 1.5, L], [s * W + 0.6 * (s < 0 ? 1 : 1), BELT - 1.5, L], [s * W + 0.6, WIN, L - 3.4], [s * W - 0.6, WIN, L - 3.4], { ...PALE, id: m.id() });
  m.quad([W, low, -L], [-W, low, -L], [-W, BELT, -L], [W, BELT, -L], { ...PALE, id: m.id() }); m.quad([W, WIN, -L], [-W, WIN, -L], [-W, TOP - 1, -L], [W, TOP - 1, -L], { ...PALE, id: m.id() }); for (const s of [-1, 1]) { m.quad([s * W + 0.8, BELT, -L], [s * W - 0.8, BELT, -L], [s * W - 0.8, WIN, -L], [s * W + 0.8, WIN, -L], { ...PALE, id: side }); m.box(s * 10.6 - 1.4, 11.8, -L - 0.4, s * 10.6 + 1.4, 14.8, -L, { ...LAMP_RED, id: m.id(), skip: 'f' }); }
  m.quad([-W, TOP - 1, L - 4], [W, TOP - 1, L - 4], [W - 2, TOP + 0.6, L - 6], [-W + 2, TOP + 0.6, L - 6], { ...PALE, id: m.id() }); m.quad([-W + 2, TOP + 0.6, L - 6], [W - 2, TOP + 0.6, L - 6], [W - 2, TOP + 0.6, -L], [-W + 2, TOP + 0.6, -L], { ...PALE, id: m.id() }); for (const s of [-1, 1]) q2(s, [s * W, TOP - 1, L - 4], [s * W, TOP - 1, -L], [s * (W - 2), TOP + 0.6, -L], [s * (W - 2), TOP + 0.6, L - 6], { ...PALE, id: m.id() });
  for (const s of [-1, 1]) { m.push().move(s * 9.4, 10.6, L + 0.1).rotX(Math.PI / 2); m.lathe([[2.4, 0], [2.4, 0.5], [2, 0.7]], 10, { ...T(0.4), id: m.id() }); m.poly(m.ring(10, 0.75, 2, 2), { ...GLOW, id: m.id() }); m.pop(); } m.box(-W, 3, L - 0.6, W, 5.4, L + 1.4, { ...T(0.3), id: m.id() });
  // нутро светлое: пол, потолок с лампой, пустые сиденья
  m.quad([-W + 1, FL, L - 4], [W - 1, FL, L - 4], [W - 1, FL, -L + 1], [-W + 1, FL, -L + 1], { ...LITE, tone: 0.5, id: m.id() }); m.quad([W - 1, WIN + 2, L - 6], [-W + 1, WIN + 2, L - 6], [-W + 1, WIN + 2, -L + 1], [W - 1, WIN + 2, -L + 1], { ...GLOW, id: m.id() }); for (const s of [-1, 1]) q2(-s, [s * (W - 0.7), FL, L - 4], [s * (W - 0.7), FL, -L + 1], [s * (W - 0.7), BELT, -L + 1], [s * (W - 0.7), BELT, L - 4], { ...LITE, tone: 0.6, id: m.id() });
  for (const z of [-32, -20, -8, 4]) for (const s of [-1, 1]) { const o = { ...LITE, tone: 0.34, emis: 0.12, id: m.id() }; m.box(s * 8 - 3.6, FL, z - 2, s * 8 + 3.6, FL + 5.4, z + 3.4, { ...o, skip: 'd' }); m.box(s * 8 - 3.6, FL + 5.4, z - 2.6, s * 8 + 3.6, FL + 14.6, z - 1, { ...o, id: m.id(), skip: 'd' }); m.box(s * 8 - 2.6, FL + 14.6, z - 2.5, s * 8 + 2.6, FL + 16.4, z - 1.1, { ...BONE, id: m.id(), skip: 'd' }); }
  m.box(-W + 1.5, FL, 33.6, W - 1.5, BELT - 2.6, 36.4, { ...T(0.18), id: m.id(), skip: 'd' }); m.push().move(-6.5, 16.6, 31.4).rotX(-0.9); m.tube(Array.from({ length: 11 }, (_, k) => [Math.cos(k / 10 * TAU) * 2.9, 0, Math.sin(k / 10 * TAU) * 2.9]), 0.34, 4, { ...NIGHT, id: m.id() }); m.pop(); m.box(-10.5, FL, 17.4, -2.6, FL + 6, 23, { ...T(0.2), id: m.id(), skip: 'd' }); m.box(-10.2, FL + 6, 17, -2.9, FL + 14.4, 18.4, { ...T(0.2), id: m.id(), skip: 'd' });
  for (const z of [B.F, B.R]) for (const s of [-1, 1]) m.quad(...(s > 0 ? [[W + 0.05, low, z + 6], [W + 0.05, low, z - 6], [W + 0.05, 10.4, z - 4.6], [W + 0.05, 10.4, z + 4.6]] : [[-W - 0.05, low, z - 6], [-W - 0.05, low, z + 6], [-W - 0.05, 10.4, z + 4.6], [-W - 0.05, 10.4, z - 4.6]]), { ...NIGHT, id: m.id() });
}
const wheel = m => { m.push().rotZ(-Math.PI / 2); m.lathe([[B.WR, -1.7], [B.WR, 1.5], [2.7, 1.8]], 12, { ...T(0.07), id: m.id(), smooth: true }); m.poly(m.ring(6, 1.85, 2.7, 2.7), { ...T(0.7), id: m.id() }); m.pop(); };
// створка: стекло в раме, петля у края
const leaf = m => { const o = { ...PALE, id: m.id() }; m.box(-0.3, 4.2, 0, 0.3, 14, 6.9, o); m.box(-0.3, 27.6, 0, 0.3, 29, 6.9, o); for (const z of [0, 6.1]) m.box(-0.3, 14, z, 0.3, 27.6, z + 0.8, o); };
function driver(m, nod, turn) {
  const o = { ...T(0.1), id: m.id() }; m.push().move(-6.5, B.FL + 5.6, 21.6); m.sweep([[0, 0, 0], [0, 5, 0.4], [0, 8.6, 0.2], [0, 10, 0.2]], u => (u < 0.8 ? [3.7, 2.4] : [1.4, 1.2]), 8, { ...o, fine: 2 }); m.quad([-0.7, 5, 2.9], [0.7, 5, 2.9], [0.9, 9.3, 1.9], [-0.9, 9.3, 1.9], { ...BONE, id: m.id() });
  for (const s of [-1, 1]) { m.sweep([[s * 3.2, 8.2, 0.2], [s * 4, 4.6, 3], [s * 2.2, 4.4, 7.2]], u => 1.35 - 0.35 * u, 6, { ...o, id: m.id(), fine: 2 }); ball(m, s * 2.1, 4.5, 8.4, 1.15, { ...BONE, emis: 0.3, id: m.id() }); }              // белые перчатки
  m.push().move(0, 10.2, 0.2).rotY(turn).rotX(nod); m.lathe([[1, 0], [1.75, 0.9], [1.95, 2.3], [1.6, 3.7], [0, 4.4]], 8, { ...FACE, emis: 0.2, id: m.id(), smooth: true }); m.push().move(0, 3, 0); m.lathe([[2.05, 0], [2.6, 1.3], [2.3, 1.7], [0, 1.9]], 9, { ...o, id: m.id(), smooth: true }); m.taper(-1.6, 1, 1.6, 3.2, -0.1, -1.4, 1, 1.4, 3, 0.25, { ...NIGHT, id: m.id() }); m.pop(); m.pop(); m.pop();
}
export function buildBus(m, w, R, g) {
  const p = poseOf(w, R.u), a = R.at === null || R.done ? -1 : R.at, k = a < 0 ? 0 : smooth((a - RIDE.OPEN) / 0.8) * (1 - smooth((a - RIDE.SHUT) / 0.8)), n = a < 0 ? 0 : smooth((a - RIDE.NOD) / 0.45) * (1 - smooth((a - RIDE.NOD - 0.75) / 0.6)), look = a < 0 ? 0 : smooth((a - 1.5) / 0.6) * (1 - smooth((a - 4.6) / 0.6));
  const ca = Math.cos(p.a), sa = Math.sin(p.a); for (const z of [B.F, B.R]) for (const s of [-1, 1]) { const lx = s * (B.W - 1.2), X = p.x + ca * lx + sa * z, Z = p.z - sa * lx + ca * z, ax = p.y - Math.sin(p.tilt) * z + Math.sin(p.lean) * lx, y = mix(ax, cl(w.g(X, Z), ax - 5.6, ax + 2.6), 1); m.push().move(X, y + B.WR, Z).rotY(p.a + (s > 0 ? 0 : Math.PI)).rotX(s * R.roll).stamp(part('колесо', wheel)).pop(); }      // колесо на своей земле, рессора — сколько даёт арка
  m.push().move(p.x, p.y, p.z).rotY(p.a).rotX(p.tilt).rotZ(p.lean).stamp(part('кузов', body));
  for (const [z, s] of [[DOOR[0], 1], [DOOR[1], -1]]) { m.push().move(B.W, 0, z); if (s < 0) m.rotY(Math.PI); m.rotY(s * -1.45 * k).stamp(part('створка', leaf)).pop(); }
  driver(m, 0.55 * n, 0.95 * look); m.pop();
  // свет фар на дороге: два пятна, край тает
  const c = Math.cos(p.a), q = Math.sin(p.a), P = (x, z) => { const X = p.x + c * x + q * z, Z = p.z - q * x + c * z; return [X, g(X, Z) + 0.7, Z]; }; for (const s of [-1, 1]) for (let r = 0; r < 6; r++) { const z0 = B.L + 16 + r * 11, z1 = z0 + 11, w0 = 2.4 + r * 1.7, w1 = 2.4 + (r + 1) * 1.7, x = z => s * (8 + (z - B.L) * 0.03); m.quad(P(x(z0) + w0, z0), P(x(z0) - w0, z0), P(x(z1) - w1, z1), P(x(z1) + w1, z1), { tone: 1, code: C.GROUND, emis: [0.2, 0.3, 0.26, 0.19, 0.12, 0.06][r], id: 0 }); }
}
// мотор, тормоз, дверь: негромко; слышно за склоном, раньше чем видно
const HUM = [0.62, b => b.hiss(1, 46, 260, 0.6, 0, 0.45, 0.7, 24).hit(0.24, [[58, 1, 0.12], [87, 0.6, 0.09]], 16).hiss(0.16, 380, 1500, 0.56, 0, 0.4, 0.8)], PSH = [0.7, b => b.hiss(1, 900, 7200, 0.42, 0, 0.04, 1.5).hiss(0.4, 240, 1200, 0.2, 0.36, 0.1, 1.6).hit(0.5, [[130, 1, 0.03], [310, 0.5, 0.02]], 4, 0.44)];
export function liveStop(m, tk, E, g, mem) {
  const dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1), t = tk / 60, R = RIDER, w = wayOf(g); mem.tk = tk;
  const run = RUNS.some(p => E.phase >= p && E.phase < p + LONG); if (!run && !R.on) { R.last = -1; return; }
  let ahead = 1e9; if (R.on) { const p = poseOf(w, R.u), c = Math.cos(p.a), q = Math.sin(p.a), dx = E.x - p.x, dz = E.z - p.z, x = c * dx - q * dz, z = q * dx + c * dz; if (Math.abs(x) < 18 && z > B.L - 6 && z < 220) ahead = z - B.L; }
  const was = R.at; ride(R, w, E.phase, dt, ahead); if (!R.on) return; buildBus(m, w, R, g);
  const p = poseOf(w, R.u); if (t - (mem.hum ?? -9) > 0.3) { mem.hum = t; sound(E, 'автобус', HUM, p.x, p.z, { lv: 0.05 + 0.03 * R.v / B.V, R: 620, rate: 0.82 + 0.4 * R.v / B.V }); }
  const pass = v => (was ?? -1) < v && (R.at ?? -1) >= v && !R.done; if (pass(RIDE.OPEN) || pass(RIDE.SHUT)) sound(E, 'дверь автобуса', PSH, p.x - 13, p.z - 26, { lv: 0.06, R: 260, rate: pass(RIDE.OPEN) ? 1 : 0.92 });
}
// упор едет с автобусом: три круга вдоль него; рейса нет — его нет нигде
const NOWHERE = [[0, 9e5], [0, 9e5], [0, 9e5]];
const roamAt = () => { if (!RIDER.on || !gLast) return NOWHERE; const p = poseOf(gLast, RIDER.u), c = Math.cos(p.a), q = Math.sin(p.a); return [-27, 0, 27].map(z => [p.x + q * z, p.z + c * z]); };
export const STOP_ROW = [STOP.KEY, buildStop, 1, STOP.SHIFT, [[24, 3, 4.4], [15.6, 2, 4.4], [7.4, 3.4, 4.4], [-30, 4, -9, 2], [-34, 2.6, 4.4], [-42.6, 4.6, 4.4], [29, 9, 2.6]], [-43.5, 32, -14, 24], { live: liveStop, lives: [], roam: { r: 15, at: roamAt, stop: (p, hot) => { if (hot) Object.assign(RIDER, fresh()); return p; } }, view: [120, 2] }];
