// ═══════════════════════════════════════
// КНИГИ СТАРЦА (q_tent.js; в огне — ruin_east.js) — «Стопками, по возрасту. Верхние — твоего времени. Нижние — дочеловеческие. На корешках — инвентарные номера» (looks.js:230). Задняя стена палатки —
// обрыв: плита, ракушечник, глиняные таблички, свитки торцами, кожа, переплёты, бумага. Каждый верхний пласт отступает, вправо обрыв размыло; номер стоит на каждом — и на плите, которую никто не писал.
// Оси — палатки; высоты — над землёй. Чистый модуль (test/q_tent.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, TAU, BONE, NIGHT } from './inks.js';
import { cl, mix } from './roadkit.js';
// где стоит отвалившийся кусок плиты
export const SLAB = [-20.4, -12.4];

// ── ПЛАСТЫ ── b(x) — насколько осел пласт: стопка наклонилась вправо и прогнулась; FACES — где стоит лицо: нижние выступают, верхние отступают — как берег
const bend = x => -0.055 * (x + 28) + 0.85 * Math.sin(x * 0.13 + 0.6), ZB = -27.2;
export const bedTop = (x, h) => h + bend(x);
// пласт: [низ, толщина, докуда вправо, лицо (z)]
export const BEDS = { slab: [0, 6.2, 28.4, -15.6], shell: [6.2, 2.7, 27.6, -16.6], clay: [8.9, 5.1, 24, -17.4], roll: [14, 4.5, 17, -18.6], hide: [18.5, 4.9, 9, -19.6], bound: [23.4, 4.3, -2, -20.6], paper: [27.7, 3.4, -11, -21.6] };
// near — только подробности, на тех же местах: клинья, витки, строчки на номерах
export function cliff(m, g, { burnt = false, near = false } = {}) {
  const Y = bedTop, quad = (x0, x1, y0, y1, z, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o), lid = (x0, x1, y, z, o) => m.quad([x0, y, z], [x1, y, z], [x1, y, ZB], [x0, y, ZB], o), open = (name, x) => x > (BEDS[name] || [0, 0, -99])[2] - 4, dark = { ...T(0.05), id: m.id() };
  // плита: три толстых слоя, сколы
  if (!near) { const [, t, x1, zf] = BEDS.slab; for (let r = 0; r < 3; r++) for (let x = -28.6, k = 0; x < x1 - 1; k++) { const w = Math.min(x1 - x, 6 + 7 * hh(r, k, 3)), c = x + w / 2, y0 = r ? Y(c, r * t / 3) : g(c, -18) - 1.5, y1 = Y(c, (r + 1) * t / 3) - 0.06, z = zf + 0.9 * (1 - r) + 1.1 * (hh(r, k, 5) - 0.5), id = m.id(); m.quad([x + 0.08, y0, z], [x + w - 0.08, y0, z], [x + w - 0.3, y1, z - 0.3], [x + 0.3, y1, z - 0.3], T(0.3 + 0.12 * hh(r, k, 7), { id })); m.quad([x + 0.3, y1, z - 0.3], [x + w - 0.3, y1, z - 0.3], [x + w - 0.3, y1, zf - 1.6], [x + 0.3, y1, zf - 1.6], T(0.24, { id })); x += w; } }
  // ракушечник: створки в разрезе, выпуклым вверх и вниз вперемешку
  if (!near) { const [h, t, x1, zf] = BEDS.shell, o = T(0.95, { emis: burnt ? 0 : 0.1, id: m.id() }); m.quad([-28.4, Y(-28.4, h), zf], [x1, Y(x1, h), zf], [x1, Y(x1, h + t), zf - 0.3], [-28.4, Y(-28.4, h + t), zf - 0.3], T(0.14)); for (let i = 0; i < 27; i++) { const x = -27.6 + i * 2.04 + hh(i, 1, 21) * 0.8, r = 0.66 + 0.5 * hh(i, 2, 21), y = Y(x, h + 0.85 + (t - 1.5) * hh(i, 3, 21)), up = hh(i, 4, 21) < 0.62 ? 1 : -1, e = (hh(i, 5, 21) - 0.5) * 0.7, P = (a, q) => { const c = Math.cos(a) * r * q, s = Math.sin(a) * r * 0.72 * q * up; return [x + c * Math.cos(e) - s * Math.sin(e), y + c * Math.sin(e) + s * Math.cos(e), zf + 0.12]; }; for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI, b = (j + 1) / 4 * Math.PI; m.quad(P(a, 1), P(b, 1), P(b, 0.62), P(a, 0.62), o); } } }
  // глина: таблички подушечками; вблизи — строки клиньев
  { const [h, t, x1, zf] = BEDS.clay, rows = 3; for (let r = 0; r < rows; r++) for (let x = -28 + hh(r, 1, 31), k = 0; x < x1 - r * 1.5; k++) { const w = 2 + 1.3 * hh(r, k, 33), y0 = Y(x + w / 2, h + r * t / rows) + 0.05, y1 = Y(x + w / 2, h + (r + 1) * t / rows) - 0.12, z = zf + 0.9 * (hh(r, k, 35) - 0.5);
    if (near) { for (let l = 0; l < 3; l++) { const y = mix(y1 - 0.16, y0 + 0.34, l / 2); for (let i = 0, n = 2 + Math.floor(3 * hh(r * 7 + l, k, 39)); i < n; i++) { const a = x + 0.3 + (w - 0.6) * (i + 0.5 * hh(i, k * 3 + l, 40)) / n, v = hh(i + l * 5, k + r * 9, 41) < 0.5; m.tri([a, y, z + 0.05], v ? [a + 0.34, y, z + 0.05] : [a + 0.1, y - 0.26, z + 0.05], v ? [a + 0.17, y - 0.42, z + 0.05] : [a + 0.52, y - 0.1, z + 0.05], dark); } } }
    else { const o = T((burnt ? 0.86 : 0.6) + 0.16 * (hh(r, k, 37) - 0.5), { emis: burnt ? 0.06 : 0.02, id: m.id() }); m.poly([[x + 0.16, y0, z], [x + w - 0.16, y0, z], [x + w, y0 + 0.2, z], [x + w - 0.04, y1 - 0.2, z], [x + w - 0.2, y1, z], [x + 0.2, y1, z], [x + 0.04, y1 - 0.2, z], [x, y0 + 0.2, z]], o); if (burnt || (r === rows - 1 && open('roll', x + w))) lid(x, x + w, y1, z, { ...o, tone: o.tone * 0.7 }); } x += w + 0.14; } }
  if (burnt) return;
  // свитки торцами; на каждом втором бирка — так их и подписывали; вблизи видны витки
  { const [h, t, x1, zf] = BEDS.roll, tag = { ...BONE, emis: 0.05, id: m.id() }; for (let r = 0; r < 2; r++) for (let x = -27.4 + r * 1.1, k = 0; x < x1 - r * 3; k++) { const q = 0.96 + 0.16 * hh(r, k, 41), y = Y(x, h + t * (r + 0.5) / 2), z = zf + 0.8 * (hh(r, k, 43) - 0.5), R = (a, e, d) => [x + Math.cos(a) * e, y + Math.sin(a) * e, z + d], ring = (e, d, n) => Array.from({ length: n }, (_, i) => R(i / n * TAU, e, d));
    if (near) { const p = hh(r, k, 46) * 6; for (let i = 0; i < 9; i++) { const a = p + i * 0.9, b = a + 0.9, e = q * (0.4 + 0.055 * i), f = e + q * 0.055; m.quad(R(a, e, 0.05), R(a, e + 0.06, 0.05), R(b, f + 0.06, 0.05), R(b, f, 0.05), dark); } } else { m.poly(ring(q, 0, 8), T(0.84 + 0.12 * hh(r, k, 45), { emis: 0.05, id: m.id() })); m.poly(ring(q * 0.34, 0.02, 6), { ...T(0.04), id: m.id() }); if (hh(r, k, 47) < 0.55) m.quad([x - 0.34, y - q - 0.5, z + 0.1], [x + 0.34, y - q - 0.5, z + 0.1], [x + 0.28, y - 0.2, z + 0.1], [x - 0.28, y - 0.2, z + 0.1], tag); } x += q * 2 + 0.1; } }
  // кожа и ткань корешками: рубцы, номер
  for (const [name, above, w0, w1, t0, t1, seed, ribs, lab] of [['hide', 'bound', 1.3, 2.5, 0.06, 0.2, 51, [0.24, 0.62, 0.84], 0.38], ['bound', 'paper', 0.8, 1.9, 0.12, 0.5, 53, [0.88], 0.14]]) { const [h, t, x1, zf] = BEDS[name]; for (let x = -27.8, k = 0; x < x1; k++) { const w = w0 + (w1 - w0) * hh(k, 1, seed), e = t - 0.25 - 0.9 * hh(k, 2, seed) ** 2, y = Y(x + w / 2, h) + 0.04, z = zf + 0.9 * (hh(k, 3, seed) - 0.5), c = x + w / 2, l = Math.min(w * 0.72, 0.9) / 2, v = y + e * lab;
    if (near) for (const [a, b] of [[0.36, 0.8], [0.14, 0.34 + 0.5 * hh(k, 6, seed)]]) quad(c - l * 0.78, c - l * 0.78 + 1.56 * l * b, v + a, v + a + 0.11, z + 0.1, dark); else { const id = m.id(), o = T(mix(t0, t1, hh(k, 4, seed)), { id }); quad(x, x + w, y, y + e, z, o); if (open(above, x + w)) lid(x, x + w, y + e, z, { ...T(0.5), id }); for (const u of ribs) quad(x, x + w, y + e * u, y + e * u + 0.17, z + 0.05, { ...T(0.62), id }); quad(c - l, c + l, v, v + 0.62, z + 0.08, { ...BONE, emis: 0.06, id }); } x += w + 0.07; } }
  // бумага: стопками плашмя, края вразнобой
  if (!near) { const [h, t, x1, zf] = BEDS.paper; for (let r = 0; r < 5; r++) for (let x = -28 + hh(r, 1, 61), k = 0; x < x1 - r * 1.2; k++) { const w = 3.4 + 2 * hh(r, k, 63), y0 = Y(x + w / 2, h + r * t / 5), y1 = Y(x + w / 2, h + (r + 1) * t / 5) - 0.07, z = zf + 1.3 * (hh(r, k, 65) - 0.5), id = m.id(), q = (hh(r, k, 67) - 0.5) * 0.16; m.quad([x, y0 - q, z], [x + w, y0 + q, z], [x + w, y1 + q, z], [x, y1 - q, z], T(0.78 + 0.2 * hh(r, k, 69), { emis: 0.08, id })); if (r === 4 || x + w > x1 - r * 1.2 - 2.5) lid(x, x + w, y1, z, T(0.9, { emis: 0.06, id })); x += w + 0.16; } }
}
// отвалившаяся плита: стоит у подножия, лицом ко входу. Отпечаток: овал, по оси — рубец, от него парами бороздки, к одному концу чаще
export function fossil(m, g, { tone = 0.42 } = {}) {
  const [x, z] = SLAB, id = m.id(); m.push().move(x, g(x, z) - 0.5, z).rotY(0.24).rotX(-0.34).rotZ(-0.06); const O = [[-5.2, 0], [4.6, -0.4], [5.6, 3.4], [4.7, 7.9], [1.1, 9], [-3.4, 8.3], [-5.9, 5.2]]; m.poly(O.map(([a, b]) => [a, b, 0]), T(tone, { id })); O.forEach(([a, b], i) => { const [c, d] = O[(i + 1) % O.length]; m.quad([c, d, 0], [a, b, 0], [a * 0.97, b, -1.9], [c * 0.97, d, -1.9], T(tone * 0.6, { id: id % 250 + 1 })); }); m.id();
  const ink = { ...NIGHT, tone: 0, code: C.NIGHT, id }, lit = { ...BONE, emis: 0.05, id }, rx = u => 3.05 * Math.sin(Math.PI * cl(u * 0.97 + 0.02)) ** 0.62 * (1.06 - 0.16 * u), N = 13; m.push().move(0.1, 4.35, 0).rotZ(-0.2);
  const Y0 = -3.7, H = 7.4, cv = (u, s, q) => { const w = rx(u) * q; return [s * w, Y0 + H * u + 0.95 * q * q * (0.9 - u), 0.06]; };
  for (let i = 0; i < N; i++) { const u = ((i + 0.5) / N) ** 1.22; for (const s of [-1, 1]) { const P = [0.06, 0.55, 0.98].map(q => cv(u, s, q)), h = 0.085; for (const [p, q] of [[P[0], P[1]], [P[1], P[2]]]) { const f = [[p[0], p[1] - h, p[2]], [q[0], q[1] - h, q[2]], [q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]]], f2 = f.map(([a, b, c]) => [a, b - h * 1.9, c]); m.poly(s > 0 ? f : f.reverse(), ink); m.poly(s > 0 ? f2 : f2.reverse(), lit); } } }
  m.poly([[-0.13, Y0 + 0.1, 0.08], [0.13, Y0 + 0.1, 0.08], [0.1, Y0 + H - 0.1, 0.08], [-0.1, Y0 + H - 0.1, 0.08]], ink); m.poly([[0.13, Y0 + 0.1, 0.08], [0.27, Y0 + 0.1, 0.08], [0.22, Y0 + H - 0.1, 0.08], [0.1, Y0 + H - 0.1, 0.08]], lit); m.pop();
  m.quad([2.75, 1, 0.08], [4.45, 1, 0.08], [4.45, 2, 0.08], [2.75, 2, 0.08], { ...BONE, emis: 0.06, id: m.id() }); m.pop();                       // номер — и на ней
}
