// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Ниша (восток 9). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Бамиан: большого будду (55 м) взорвали в марте 2001-го; в ночь на 7 июня 2015-го двое, Чжан Синьюй и Лян Хун, поставили проектор и вернули его светом. Всерьёз: здесь ничего не
//   подмигивает. Днём ниша пуста, у дороги под плёнкой проектор. Ночью он светит сам. Дорога идёт почти вдоль луча: странник проходит мимо линзы — и впереди, внутри будды, встаёт
//   его тень: по пояс великану, потом по бедро, потом уходит за край света. Счёт честный (road_e9_light.js); стены и камень — road_e9_rock.js.
// Место: скала — к югу от дороги, лицом на северо-запад; прямой кусок дороги идёт на неё и огибает левый отрог. Проектор — по другую сторону, за 370 единиц: луч ложится через дорогу
// под малым углом, поэтому странник идёт в нём долго, а ниша у него перед глазами. (К северу, у 23602,11657, через место идёт эстакада — там скалы быть не может.)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { ZS } from './terrain.js';
import { cl, smooth, roll, sound } from './roadkit.js';
import { rowsOf, spillRows, manSpans, MAN_H, glowAt } from './road_e9_light.js';
import { wallZ, halfAt, buildRock, buildNiche, buildCaves, buildHeap, ROCK_FEET, HEAP_FEET } from './road_e9_rock.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, TAU = Math.PI * 2;
export const ROCK = [23740, 11914], BOX = [23486, 11643];
const DX = ROCK[0] - BOX[0], DZ = (ROCK[1] - BOX[1]) * ZS, FAR = Math.hypot(DX, DZ);         // от проектора до скалы, в мерах вещи
export const LENS = [7.6, 9.6, 0];                                                          // линза — в осях проектора: x — к нише
export const TURN = Math.atan2(-DX, -DZ), AIM = Math.atan2(-DZ, DX);                         // поворот скалы (лицо, +z, — к проектору) и проектора (+x — к скале)
const TC = Math.cos(TURN), TS = Math.sin(TURN), toRock = (x, z) => [x * TC - z * TS, x * TS + z * TC], toWorld = (x, z) => [x * TC + z * TS, -x * TS + z * TC];   // оси мира от подошвы скалы ↔ оси скалы
const AC = Math.cos(AIM), AS = Math.sin(AIM), fromBox = (x, z) => [x * AC + z * AS, -x * AS + z * AC], toBox = (x, z) => [x * AC - z * AS, x * AS + z * AC];

// ── скала ──
export function buildRocks(m, g) { const G = (x, z) => g(...toWorld(x, z)); m.push().rotY(TURN); buildRock(m); buildNiche(m); buildCaves(m); buildHeap(m, G); m.pop(); return m; }
const FEET = [...ROCK_FEET, ...HEAP_FEET.map(([x, z, r]) => [x, z, r * 0.95])].map(([x, z, r]) => [...toWorld(x, z), r]);
// поляна — клетками вдоль скалы: одним прямоугольником она накрыла бы дорогу
const GLADE = []; for (let x = -58; x < 152; x += 26) for (let z = -84; z < 34; z += 26) { const [a, b] = toWorld(x + 13, z + 13); if (x < -40 && z > 6) continue; GLADE.push([a - 19, a + 19, b - 19, b + 19]); }

// ── ящик у дороги ── проектор на кофре, генератор, провод, канистра
export function buildBox(m, g0) {
  const g = (x, z) => g0(...fromBox(x, z)); m.push().rotY(AIM); const y = g(0, 0); m.push().move(0, y, 0);
  m.box(-7, -7, -4.8, 7, 5.4, 4.8, T(0.3)); { const e = m.id(); for (const x of [-7.15, 6.45]) m.box(x, -1, -4.95, x + 0.7, 5.5, 4.95, T(0.72, { id: e })); for (const s of [-1, 1]) m.box(-7.1, 4.7, s * 4.85 - 0.12, 7.1, 5.5, s * 4.85 + 0.12, T(0.72, { id: e })); m.box(-1.3, 2.4, -5.1, 1.3, 3, -4.8, NIGHT); }   // кофр с уголками
  m.box(-6.2, 5.6, -4.1, 5, 11.4, 4.1, T(0.44)); m.box(-5.4, 11.4, -3.3, 4.2, 11.9, 3.3, T(0.56)); { const v = m.id(); for (let k = 0; k < 6; k++) m.box(-4.6 + k * 1.4, 7, -4.22, -3.8 + k * 1.4, 10, -4.08, { ...NIGHT, id: v }); for (let k = 0; k < 6; k++) m.box(-4.6 + k * 1.4, 7, 4.08, -3.8 + k * 1.4, 10, 4.22, { ...NIGHT, id: v }); }   // корпус, решётки
  m.push().move(5, LENS[1], 0).rotZ(-Math.PI / 2).lathe([[2.4, 0], [2.4, 0.9], [2, 0.9], [2, 2.5], [1.7, 2.6]], 14, { smooth: true, ...T(0.2) }).pop();
  m.pop();
  // генератор: рама из труб, мотор, бак, глушитель
  const [ax, az] = GEN, ya = g(ax, az); m.push().move(ax, ya, az).rotY(0.4); { const f = T(0.66, { id: m.id() }); for (const s of [-1, 1]) m.tube([[-6.6, 0.4, s * 4], [6.6, 0.4, s * 4], [6.9, 0.8, s * 4], [6.9, 8.4, s * 4], [6.5, 8.8, s * 4], [-6.5, 8.8, s * 4], [-6.9, 8.4, s * 4], [-6.9, 0.8, s * 4], [-6.6, 0.4, s * 4]], 0.42, 5, f); for (const [x, yy] of [[-6.9, 8.4], [6.9, 8.4], [-6.6, 0.4], [6.6, 0.4]]) m.tube([[x, yy, -4], [x, yy, 4]], 0.42, 5, f);
    m.box(-5.4, 1, -3, 0.6, 5.4, 3, T(0.24)); m.push().move(0.6, 3.6, 0).rotZ(-Math.PI / 2).lathe([[2.7, 0], [2.7, 4.6], [2, 5.4]], 12, { smooth: true, cap: 'u', ...T(0.36) }).pop(); m.taper(-5.8, -3.4, 4.4, 3.4, 5.8, -5, -2.7, 3.6, 2.7, 8.2, T(0.5)); m.push().move(-3, 8.2, 0).lathe([[0.9, 0], [0.9, 0.6], [0, 0.7]], 8, T(0.14)).pop(); m.tube([[-5.4, 4.4, 1.6], [-7.8, 4.4, 1.6], [-8.4, 5.6, 1.6]], 0.6, 6, { ...T(0.16), cap: true }); } m.pop();
  m.push().move(ax + 11, g(ax + 11, az + 5), az + 5).rotY(-0.3); m.box(-2, 0, -1, 2, 5.4, 1, T(0.4)); m.box(-1.2, 5.4, -0.4, 1.2, 6.2, 0.4, T(0.3)); m.tube([[1.4, 5.3, 0], [2.4, 6.3, 0]], 0.4, 5, T(0.2)); m.pop();                                                    // канистра
  const cable = [[ax + 5, 2.6, az - 3], [ax + 8, 0.3, az - 6], [ax + 11, 0.3, az - 1], [-15, 0.3, -8], [-10, 0.3, -7.4], [-8.6, 0.35, -2.4], [-7.6, 3, -1.2], [-6.2, 7, -1]]; m.sweep(cable.map(([x, h, z]) => [x, g(x, z) + h, z]), 0.34, 5, { ...NIGHT, id: m.id(), fine: 4 });
  m.pop(); return m;
}
export const GEN = [-22, -13];
// плёнка: днём — на проекторе, перетянута верёвкой; ночью лежит комом позади
function filmOn(m) {
  const id = m.id(), R = [[0, 9.4, 6.6, -0.4], [2.4, 8.7, 6, 1], [5.4, 7.9, 5.5, 2], [9, 7.5, 4.9, 3], [11.6, 6.6, 4.4, 4], [12.6, 5, 3.2, 5]], K = 22;
  m.loft(R.map(([y, a, b, w]) => Array.from({ length: K }, (_, k) => { const u = k / K * TAU, c = Math.cos(u), s = Math.sin(u), p = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42), rip = 1 + (y < 6 ? 0.075 : 0.03) * Math.sin(k * 2.7 + w) + (y < 1 ? 0.05 * Math.sin(k * 4.1) : 0); return [p(s) * a * rip + 0.6 + (s > 0 && y > 5 && y < 11 ? 0.7 : 0), y + (y < 1 ? 0.5 * Math.sin(k * 1.9) : 0), p(c) * b * rip]; })), { ...T(0.9), id, cap: 'b' });
  const o = { ...NIGHT, id: m.id() }; m.tube(Array.from({ length: 21 }, (_, k) => { const u = k / 20 * TAU, p = v => Math.sign(v) * Math.pow(Math.abs(v), 0.42); return [p(Math.sin(u)) * 8.35 + 0.6, 4.4 + 0.3 * Math.sin(u * 2), p(Math.cos(u)) * 5.95]; }), 0.2, 4, o); m.tube([[2, 4.4, -6], [2.6, 2, -6.5], [2.2, 0.4, -7]], 0.17, 4, o);
}
function filmOff(m) { const id = m.id(), K = 14; m.loft([[0, 6, 4.4], [1.3, 5.2, 3.7], [2.6, 3.4, 2.2], [3.1, 1.2, 0.7]].map(([y, a, b], j) => Array.from({ length: K }, (_, k) => { const u = k / K * TAU, r = 1 + 0.26 * (roll(k, j + 7) - 0.5); return [Math.sin(u) * a * r, y + 1.1 * (roll(k, j + 17) - 0.5) * (j ? 1 : 0.2), Math.cos(u) * b * r]; })), { ...T(0.9), id, cap: 'b' }); }

// ── свет ── строки, посчитанные один раз: где каждая ложится на стену ниши. Линза в осях скалы: x, y, z; hy — насколько пол ниши выше земли проектора
export const PLAY = { ON: 0.5, OFF: 0.955, UP: 8.5, K: 0.95, PLANE: -14, DUST: 190 };
const FAN = new Map();
export function rowsOnWall(hy) {
  const key = hy.toFixed(2); if (FAN.has(key)) return FAN.get(key); const L = [0, LENS[1] - hy, FAR - LENS[0]], out = [];
  const land = (X, Y) => { const dx = X - L[0], dy = Y - L[1], dz = PLAY.PLANE - L[2]; let k = 1; for (let i = 0; i < 14; i++) { const x = L[0] + dx * k, y = L[1] + dy * k; if (Math.abs(x) >= halfAt(y) - 0.2) return null; k = (wallZ(x, y) - L[2]) / dz; } const x = L[0] + dx * k, y = L[1] + dy * k; return [x, y, wallZ(x, y)]; };
  for (const [y, x0, x1, q, r] of [...rowsOf(), ...spillRows(y => halfAt(PLAY.UP + y * PLAY.K) / PLAY.K)]) { const n = Math.max(1, Math.ceil((x1 - x0) / 4.5)); for (let i = 0; i < n; i++) { const a = land((x0 + (x1 - x0) * i / n) * PLAY.K, PLAY.UP + y * PLAY.K), b = land((x0 + (x1 - x0) * (i + 1) / n) * PLAY.K, PLAY.UP + y * PLAY.K); if (a && b) out.push([a, b, q, r]); } }
  const v = { L, rows: out }; if (FAN.size > 6) FAN.clear(); FAN.set(key, v); return v;
}
// где тело закрывает луч к точке (x, y, z) стены: [сдвиг поперёк, высота над подошвой, доля пути]
export const throughAt = (L, B, x, y, z) => { const f = (L[2] - B.z) / (L[2] - z); return [L[0] + (x - L[0]) * f - B.x, L[1] + (y - L[1]) * f - B.y, f]; };
// куски строки a→b, до которых свет дошёл: [от, до, сила] в долях строки
export function cutRow(L, B, a, b) {
  if (!B) return [[0, 1, 1]]; const [sa, ha, f] = throughAt(L, B, ...a); if (!(f > 0.02 && f < 0.995)) return [[0, 1, 1]]; const [sb, hb] = throughAt(L, B, ...b), h = (ha + hb) / 2; if (h < -0.4 || h > MAN_H || sa > 14 || sb < -14) return [[0, 1, 1]];
  const S = manSpans(h, B.c, B.s, B.ph, B.amp); if (!S.length) return [[0, 1, 1]]; const p = 0.42 * (1 - f), w = sb - sa, at = s => (s - sa) / w; let P = [[0, 1, 1]];
  const cut = (lo, hi, k) => { const N = []; for (const [u, v, q] of P) { const l = Math.max(u, lo), r = Math.min(v, hi); if (r <= l) { N.push([u, v, q]); continue; } if (l > u) N.push([u, l, q]); if (k > 0) N.push([l, r, Math.min(q, k)]); if (v > r) N.push([r, v, q]); } P = N; };
  for (const [l, r] of S) cut(at(l - p), at(r + p), 0.45); for (const [l, r] of S) if (r - l > 2 * p) cut(at(l + p), at(r - p), 0);   // край мягкий: линза — не точка
  return P;
}
// странник в осях скалы. hy — пол ниши над землёй проектора
export function bodyOf(E, hy, mem) { const [x, z] = toRock(E.x - DX, E.z - DZ), n = Math.hypot(E.fx || 0, E.fz || 0) || 1, [fx, fz] = toRock((E.fx || 0) / n, (E.fz || 0) / n); return { x, y: E.y - 24 - hy, z, c: -fz, s: fx, ph: mem.ph || 0, amp: mem.amp || 0 }; }
export const lit = p => p >= PLAY.ON && p < PLAY.OFF;
const KIT = {}, kit = (k, f) => KIT[k] || (KIT[k] = (() => { const q = new Mesh(); f(q); return q; })());
export function liveBox(m, tk, E, g0, mem) {
  const hy = g0(DX, DZ), g = (x, z) => g0(...fromBox(x, z)), [ebx, ebz] = toBox(E.x, E.z), g00 = g(0, 0), dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1); mem.tk = tk;
  // шаг тени — от хода самого странника
  const v = E.vel || 0; mem.amp = (mem.amp || 0) + (cl(v / 40) - (mem.amp || 0)) * Math.min(1, dt * 6); mem.ph = ((mem.ph || 0) + dt * v * 0.115) % TAU;
  // плёнку снимают и надевают без свидетелей: пока смотрят на ящик — всё как было. Вечером он ждёт под плёнкой; под утро свет гаснет в свой час, а ящик стоит открытым, пока не отвернутся
  const want = lit(E.phase), n = Math.hypot(E.fx || 0, E.fz || 0) || 1, sees = ([x, z]) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); return d < 14 || (d < 260 && (dx * (E.fx || 0) + dz * (E.fz || 0)) / (d * n) > 0.5); }; if (mem.on === undefined || (mem.on !== want && !sees([0, 0]) && !sees(fromBox(-15, -3)))) mem.on = want;
  if (!mem.on) { m.push().rotY(AIM).move(0, g00, 0).stamp(kit('on', filmOn)).pop(); return; }
  m.push().rotY(AIM);
  m.push().move(-15, g(-15, -3), -3).rotY(0.7).stamp(kit('off', filmOff)).pop();
  if (!want) { m.pop(); return; }
  // линза: кто встал на пути луча и обернулся, видит одно пятно
  { const y = g00 + LENS[1], ex = ebx - LENS[0], ey = E.y - y, ez = ebz, D = Math.hypot(ex, ey, ez) || 1, face = ex / D, R = 1.55; m.push().move(LENS[0] + 0.05, y, 0); const id = m.id(), disc = (r, x, o) => m.poly(Array.from({ length: 14 }, (_, k) => { const a = -k / 14 * TAU; return [x, Math.sin(a) * r, Math.cos(a) * r]; }), o), LIT = { tone: 1, code: C.LIT, emis: 2, id }; disc(R, 0, LIT);
    if (face > 0.9 && D < 420) { const k = smooth((face - 0.9) / 0.09) * (0.8 + D / 90); m.push().move(1.2, 0, 0); disc(R * (1 + 0.45 * k), 0, LIT); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, l = R * (1 + k * (i % 2 ? 1.5 : 2.6)), w = 0.1 * k; const c = Math.cos(a), s = Math.sin(a); m.tri([0, s * w * 0 - c * w, c * w * 0 + s * w], [0, c * w, -s * w], [0, s * l, c * l], LIT); m.tri([0, c * w, -s * w], [0, -c * w, s * w], [0, s * l, c * l], LIT); } m.pop(); } m.pop(); }
  m.pop();
  // будда
  const F = rowsOnWall(hy), B = bodyOf(E, hy, mem), beat = E.calm ? 0 : 1, j = Math.floor(tk / 4), dip = beat && roll(j, 3) > 0.965 ? 0.8 : 1; m.push().move(DX, hy, DZ).rotY(TURN);
  const id = m.id(), o = { ...BONE, code: C.LIT, emis: 1, id }, near = F.L[2] - B.z > 1 && Math.abs(B.x) < 60 ? B : null;
  for (const [a, b, q, r] of F.rows) { const sh = beat * (0.1 * Math.sin(tk * 0.09 + r * 0.55) + (roll(r, j) > 0.992 ? 0.9 : 0)), t = (q ? 0.16 + 0.64 * q : 0.3) * dip; for (const [u, w, k] of cutRow(F.L, near, a, b)) { if ((w - u) * (b[0] - a[0]) < 0.12) continue; const P = s => [a[0] + (b[0] - a[0]) * s + sh, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s + 1.1], p = P(u), s = P(w), h = t * (0.35 + 0.65 * k); m.quad([p[0], p[1] - h, p[2]], [s[0], s[1] - h, s[2]], [s[0], s[1] + h, s[2]], [p[0], p[1] + h, p[2]], o); } }
  // пыль в луче: видна только там, где идёт свет, — и не видна в тени странника
  const ex = B.x, ey = E.y - hy, ez = B.z, did = m.id(), dust = { ...o, id: did }, tt = tk / 60;
  for (let i = 0; i < PLAY.DUST; i++) { const s = roll(i, 71), sp = E.calm ? 0.2 : 1, X = ((roll(i, 72) * 40 + tt * (0.5 + roll(i, 75)) * sp * (1 + 2 * (E.wind || 0))) % 40) - 20, Y = 104 - ((roll(i, 73) * 104 + tt * (0.7 + roll(i, 74)) * sp) % 104); if (glowAt(X, Y) < 0.2) continue; const k = 0.035 + 0.93 * Math.pow(s, 1.8), x = F.L[0] + (X * PLAY.K - F.L[0]) * k, y = F.L[1] + (PLAY.UP + Y * PLAY.K - F.L[1]) * k, z = F.L[2] + (PLAY.PLANE - F.L[2]) * k;
    if (near && near.z > z) { const [sa, h] = throughAt(F.L, near, x, y, z); if (h > 0 && h < MAN_H && manSpans(h, near.c, near.s, near.ph, near.amp).some(([l, r]) => sa > l && sa < r)) continue; }
    // пылинка тянется вдоль луча коротким штрихом; у линзы их гуще — там и виден луч
    const vx = x - ex, vz = z - ez, D = Math.hypot(vx, vz, y - ey) || 1; if (D < 16) continue; const e = 1 + (0.4 + 0.9 * roll(i, 78)) / (FAR * k + 6), X1 = F.L[0] + (x - F.L[0]) * e, Y1 = F.L[1] + (y - F.L[1]) * e, Z1 = F.L[2] + (z - F.L[2]) * e, w = 0.03 + 0.0011 * D * (0.6 + 0.6 * roll(i, 77)), dx = X1 - x, dy = Y1 - y, dz = Z1 - z, nx = dy * vz - dz * (y - ey), ny = dz * vx - dx * vz, nz = dx * (y - ey) - dy * vx, n1 = w / (Math.hypot(nx, ny, nz) || 1), a = [nx * n1, ny * n1, nz * n1]; m.quad([x - a[0], y - a[1], z - a[2]], [X1 - a[0], Y1 - a[1], Z1 - a[2]], [X1 + a[0], Y1 + a[1], Z1 + a[2]], [x + a[0], y + a[1], z + a[2]], dust); }
  m.pop();
  // мотор: негромко, с придыханием; ветер его то относит, то возвращает
  if (!mem.next || tk >= mem.next || mem.next - tk > 200) { mem.next = tk + 58; sound(E, 'gen', [1.02, b => { for (let t = 0; t < 0.98; t += 1 / 27) b.hit(0.6 * b.R(0.75, 1), [[54, 1, 0.022], [109, 0.7, 0.016], [218, 0.35, 0.01], [640, 0.12, 0.005]], 5, t); b.hiss(0.09, 260, 1500, 0.98, 0, 0.02, 0.05); }], ...fromBox(...GEN), { R: 260, lv: 0.05, rate: 0.98 + 0.04 * Math.sin(tk * 0.003) }); }
}
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_niche', ROCK, { stone: true }, buildRocks, 1, [0, 0], FEET, GLADE[0], { view: [190, 40], clears: GLADE.slice(1) }],
  ['path_niche_box', BOX, { of: 'path_niche' }, buildBox, 1, [0, 0], [[...fromBox(3, 0), 5.6], [...fromBox(-3.5, 0), 5.6], [...fromBox(...GEN), 7.5], [...fromBox(GEN[0] + 11, GEN[1] + 5), 2.4]], [-34, 18, -28, 14], { live: liveBox, lives: [] }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
