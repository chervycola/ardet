// ═══════════════════════════════════════
// ПИФОС — место городка «Пифос» (слова — src/content/looks.js:13, relooks.js:27). Слово автора 02.01: «делай дальше по очереди объекты на качество».
//   «Пустая бочка Диогена»: бочка — ошибка переводчиков, ей две тысячи лет; слово пусть её хранит, а лежит здесь то, что было, — глиняный пифос в рост человека.
//   Кто сделал: гончар, жгутами, без круга; пояса прищипаны пальцами — они держат тулово, поэтому трещина «идёт от венчика до второго пояса и дальше не пошла».
//   Что с ним было: расколол мальчишка, афиняне мальчишку высекли, а философу дали другой (Диоген Лаэртский, VI.43) — или этот же, стянутый свинцом: «бочка нагого киника не горит; разобьёшь — завтра будет
//   другой дом, либо останется тот же, схваченный свинцом» (Ювенал, XIV, 308–310). Скобы — ласточкиным хвостом, как на долиях Остии (на коринфском пифосе C-65-402 — полосами на штырях, двадцать одна).
//   Край венца с одной стороны стёрт: здесь сидели, привалясь спиной, лицом к солнцу. Веник у горла — не уборка: так, уходя, приставляют к двери — хозяина нет дома.
//   Живёт: днём в горле стоит солнце, и в нём ходит пыль (заслони — погаснет: sky_town.js livePithos). Ночью из горла тянет тёплым, ровно, как дышит спящий; подойдёшь вплотную — перестаёт.
//   Огонь: не горит. Городок в золе, а перед горлом подметено — и веник уже не снаружи, а внутри: хозяин дома.
// Наше: что дышит; что веник переставлен; мох у самого дна («Дно мягкое», useActions.js:307). Оси пифоса: y — вдоль, от дна к горлу; +x — вниз, к земле; +z — запад, −z — восток.
// Чистый модуль (test/q_pithos.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };

// AT — середина тулова, YAW — куда смотрит зев (от востока к югу), TILT — насколько поднят; OUT — снаружи, IN — стенка полости, от губы ко дну: [радиус, высота]; N — граней по кругу (по ним считает свет sky_town.js)
export const PITH = { AT: [-1.5, 7.05, -2], YAW: 1.72, TILT: 0.12, N: 26, POS: [11694, 11680],
  OUT: [[0, -12.9], [2.3, -12.8], [2.75, -12.1], [3.2, -11], [4.7, -8.3], [6.2, -5], [7.25, -1.6], [7.7, 1.6], [7.55, 4.2], [6.95, 6.4], [6.15, 7.9], [5.55, 8.8], [5.4, 9.5]],
  IN: [[4.85, 11.1], [4.85, 9], [5.85, 6.9], [6.75, 3], [6.4, -1.4], [5.1, -5.6], [2.5, -11]],
  BELTS: [6.9, 2.2, -4.4], CRACK: -2.32, WORN: 2.66 };
const { N } = PITH, DARK = 247 /* номер нутра: мох на нём — тем же номером, без контура */, LIP = [[5.4, 9.3], [6.15, 9.35], [6.75, 9.8], [6.95, 10.5], [6.7, 11.2], [6.05, 11.6], [5.3, 11.55], [4.85, 11.1]];
// радиус снаружи на высоте y; жгут лёг неровно — тулово чуть мнётся
const outAt = y => { const P = PITH.OUT; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) return mix(P[i - 1][0], P[i][0], cl((y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]))); return P[P.length - 1][0]; };
const wave = (a, y) => 1 + 0.011 * Math.sin(2 * a + 0.5 * y) + 0.007 * Math.sin(5 * a - 1.3 * y);
const on = (a, y, d = 0) => { const r = outAt(y) * wave(a, y) + d; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
// венец: там, где сидели, стёрт — ниже и глаже
const wornK = a => { const d = Math.atan2(Math.sin(a - PITH.WORN), Math.cos(a - PITH.WORN)); return Math.exp(-((d / 0.42) ** 2)); };
const lipAt = (a, j) => { const [r, y] = LIP[j], w = wornK(a), k = j > 1 && j < 7 ? w : 0, c = 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(7 * a); const q = r - 0.95 * k * (j < 5 ? 1 : 0.25) + c; return [Math.sin(a) * q, y - 1.05 * k * (j < 6 ? 1 : 0.5) + c * 0.5, Math.cos(a) * q]; };
const into = (m, f) => { m.push().move(...PITH.AT).rotY(-PITH.YAW).rotZ(PITH.TILT - Math.PI / 2); f(); m.pop(); };
// точка пифоса — в оси места
export const pithOut = ([x, y, z]) => { const c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW), ct = Math.cos(PITH.TILT), st = Math.sin(PITH.TILT), [ax, ay, az] = PITH.AT; return [ax + st * c * x + ct * c * y - s * z, ay - ct * x + st * y, az + st * s * x + ct * s * y + c * z]; };
export const MOUTH = pithOut([0, 11.4, 0]);
const ring = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * TAU, k));

// ── ТРЕЩИНА ── от венца через плечо, под первым поясом, до второго. Ломаная: [вдоль, вбок]
export const CRACK = [[11.5, 0], [10.4, 0.12], [9.2, 0.02], [8.1, 0.26], [7.3, 0.2], [6.4, 0.42], [5.2, 0.3], [4.1, 0.52], [3.1, 0.44], [PITH.BELTS[1] + 0.35, 0.5]];
const crackAt = y => { for (let i = 1; i < CRACK.length; i++) if (y >= CRACK[i][0]) return mix(CRACK[i][1], CRACK[i - 1][1], cl((y - CRACK[i][0]) / (CRACK[i - 1][0] - CRACK[i][0]))); return CRACK[CRACK.length - 1][1]; };
// скоба: ласточкин хвост поперёк трещины, залит свинцом в вырубленное гнездо и проколочен. y — где, h — полувысота, w — полуширина, rot — легла криво
export const CLAMPS = [[8.35, 1.5, 0.62, 0.1], [5.7, 1.75, 0.7, -0.14], [3.5, 1.6, 0.62, 0.06]];
function clamp(m, [y, w, h, rot], up) {
  const a0 = PITH.CRACK + crackAt(y), r = outAt(y), c = Math.cos(rot), s = Math.sin(rot), P = (u, v, d) => { const U = u * c - v * s, V = u * s + v * c; return on(a0 + U / r, y + V, d); }, lead = T(0.14, { id: m.id() }), rim = T(0.8, { id: m.id() });
  for (const k of [-1, 1]) { const Q = d => [[0, -h * 0.34], [k * w * 0.5, -h * 0.62], [k * w, -h], [k * w, h], [k * w * 0.5, h * 0.62], [0, h * 0.34]].map(([u, v]) => P(u, v, d)), A = Q(0.16), B = Q(0.02); const face = k > 0 ? A : A.slice().reverse(); m.poly(face, lead); for (let i = 0; i < 5; i++) { const q = [B[i], B[i + 1], A[i + 1], A[i]]; m.poly(k > 0 ? q : q.reverse(), rim); } }
  if (up) for (let i = 0; i < 5; i++) { const u = w * (1.5 * roll(i, 41 + y) - 0.75), v = h * (0.9 * roll(i, 42 + y) - 0.45) * (0.5 + 0.5 * Math.abs(u / w)); m.poly(ring(5, t => P(u + Math.cos(t) * 0.09, v + Math.sin(t) * 0.07, 0.175)), { ...T(0.34), id: lead.id }); }
}

// ── ФОРМА ──
export function buildPithos(m, g = () => 0) {
  const CLAY = T(0.88, { emis: 0.1 }), PALE = T(0.74);      // глина светлая, чтобы жгуты ложились редко, а тёмными остались одни пояса: сосуд, а не улей
  into(m, () => {
    m.loft(PITH.OUT.map(([r, y]) => ring(N, a => { const q = r * wave(a, y); return [Math.sin(a) * q, y, Math.cos(a) * q]; })), { ...CLAY, hatch: 'ring', id: m.id() });
    // венец: толстый валик; с одной стороны вытерт спиной — глаже и светлее
    m.loft(LIP.map((_, j) => ring(N, a => lipAt(a, j))), { ...PALE, hatch: 'ring', id: m.id(), inks: k => ({ tone: mix(0.72, 1, smooth(1.5 * wornK((k + 0.5) / N * TAU) - 0.2)) }) });
    // пояса — жгутом поверх тулова
    for (const y of PITH.BELTS) m.loft([[-0.62, 0], [-0.34, 0.42], [0, 0.56], [0.34, 0.42], [0.62, 0]].map(([dy, d]) => ring(N, a => on(a, y + dy, d + (d ? 0.07 * Math.sin(a * 17 + y) : -0.05)))), { ...T(0.3), id: m.id() });
    // полость: внутри выметено — одна темнота
    { const o = { ...NIGHT, id: DARK }, P = PITH.IN; m.lathe([...P].reverse(), N, { smooth: true, ...o }); m.poly(m.ring(N, P[P.length - 1][1], P[P.length - 1][0]), o); }
    // трещина: чем дальше от венца, тем тоньше; через венец — насквозь
    { const o = { ...NIGHT, id: m.id() }, P = [6, 5, 4, 3, 2, 1].map((j, i) => [PITH.CRACK + [-0.02, 0, 0.03, 0.05, 0.04, 0.06][i], LIP[j][1], j]).concat(CRACK.filter(q => q[0] < 9.2).map(([y, d]) => [PITH.CRACK + d, y])), W = j => (0.24 - 0.2 * j / P.length) / 7;
      const Q = (q, e, i) => { const a = q[0] + e * W(i); if (q.length < 3) return on(a, q[1], 0.06); const [x, y, z] = lipAt(a, q[2]), [r, h] = LIP[q[2]], n = Math.hypot(r - 5.9, h - 10.45) || 1, dr = 0.07 * (r - 5.9) / n, k = 1 + dr / Math.hypot(x, z); return [x * k, y + 0.07 * (h - 10.45) / n, z * k]; };
      for (let i = 1; i < P.length; i++) m.poly([Q(P[i - 1], -1, i - 1), Q(P[i - 1], 1, i - 1), Q(P[i], 1, i), Q(P[i], -1, i)], o); }
    for (const q of CLAMPS) clamp(m, q, false);
  });
  seat(m, g); sweep(m, g); return m;
}
// лежит всем весом: осел в землю, с боков намело; под пяткой камень — чтобы пол был ровный, под горлом второй, по бокам — чтобы не укатился
function stone(m, x, z, w, h, d, yaw, seed, g, tone = 0.5) {
  const y = g(x, z), n = 9; m.push().move(x, y - 0.5, z).rotY(yaw); m.loft([[0.94, 0], [1.05, 0.34], [0.98, 0.66], [0.74, 0.9], [0.4, 1]].map(([k, v], j) => ring(n, (a, i) => { const q = k * (0.8 + 0.34 * roll(i, seed)) * (1 + 0.07 * (roll(i * 5 + j, seed + 2) - 0.5)); return [Math.sin(a) * w * q, v * (h + 0.5) * (v > 0.5 ? 0.93 + 0.07 * Math.cos(a - seed) : 1), Math.cos(a) * d * q]; })), { ...T(tone), id: m.id(), cap: 'b' }); m.pop();
}
// брюхо над землёй: along — вдоль пифоса от середины; где бок на высоте h — сколько вбок
const axisY = al => PITH.AT[1] + al * Math.sin(PITH.TILT), belly = al => axisY(al) - outAt(al) * Math.cos(PITH.TILT), sideAt = (al, h) => { const r = outAt(al), d = axisY(al) - h; return r > Math.abs(d) ? Math.sqrt(r * r - d * d) : 0; };
function seat(m, g) {
  const c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW), at = (along, side) => [PITH.AT[0] + c * along - s * side, PITH.AT[2] + s * along + c * side], up = (al, sd, d) => Math.min(...[-1, -0.5, 0, 0.5, 1].map(q => belly(al + q * d))) - g(...at(al, sd)) + 0.25;
  stone(m, ...at(-11.2, 0.2), 2.9, up(-11.2, 0.2, 1.5), 1.5, 0.2 - PITH.YAW + Math.PI / 2, 3, g, 0.44); stone(m, ...at(8.9, 0.5), 3.6, up(8.9, 0.5, 1.3), 1.5, 0.1 - PITH.YAW + Math.PI / 2, 7, g, 0.5);
  for (const [al, sd, w, h, d, yaw, k] of [[3.2, 7.1, 1.3, 2.2, 1.9, 0.5, 11], [-3.4, 6.4, 1, 1.5, 1.3, -0.4, 13], [1, -7.2, 1.5, 2.5, 1.7, 0.2, 17]]) stone(m, ...at(al, sd), w, h, d, yaw, k, g, 0.56);
  for (const e of [-1, 1]) { const o = { tone: g.tone ?? 0.42, code: C.GROUND, emis: 0.002, id: 0 }, n = 9, P = Array.from({ length: n + 1 }, (_, i) => { const al = mix(-7, 6.4, i / n), k = Math.sin(Math.PI * (0.06 + 0.88 * i / n)), lo = Math.max(0, belly(al)), h = Math.min(lo + 1.5 * k * (0.7 + 0.5 * roll(i, 60 + e)), 2.2), s0 = sideAt(al, h), w = 2.2 + 2.4 * k * (0.8 + 0.4 * roll(i, 62 + e)); return [0, 0.45, 1].map((v, j) => { const [x, z] = at(al, e * (s0 - 0.1 + w * v)); return [x, j === 2 ? g(x, z) - 0.05 : g(x, z) + h * [1, 0.34][j], z]; }); });
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]; m.poly(e > 0 ? q : q.reverse(), o); } }
}

// ── ВЫМЕТЕНО ── «следы метлы веером: выметали много раз, и всегда наружу»: веник ходит из стороны в сторону, прутья чертят дуги; каждый следующий взмах — дальше от горла и поверх прежнего. Это земля: контура у неё нет
// взмах: [где стоит метущий — вдоль и вбок, докуда достаёт, куда повёрнут, размах]
export const SWINGS = [[-1.5, 0, 4.4, 0, 0.95], [0.4, 1.6, 4.8, -0.16, 0.8], [0.6, -1.7, 4.8, 0.2, 0.8], [2.7, 0.2, 5.2, 0.04, 0.9], [3.6, 2.9, 5.4, -0.3, 0.74], [3.9, -2.9, 5.4, 0.34, 0.74], [6.2, 0.5, 5.8, -0.05, 0.86]];
const THRESH = [MOUTH[0] - Math.cos(PITH.YAW) * 0.6, MOUTH[2] - Math.sin(PITH.YAW) * 0.6];
// перед горлом: u — от порога наружу, v — вбок (на запад)
export const yard = (u, v, g, h = 0) => { const c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW), x = THRESH[0] + c * u - s * v, z = THRESH[1] + s * u + c * v; return [x, g(x, z) + h, z]; };
function sweep(m, g) {
  const gt = g.tone ?? 0.42, dk = { tone: gt * 0.22, code: C.GROUND, emis: 0.004, id: 0 }, lt = { tone: Math.min(1, gt * 1.7), code: C.GROUND, emis: 0.004, id: 0 }, NS = 7;
  SWINGS.forEach(([u0, v0, reach, turn, half], i) => { const at = (a, r, h) => yard(u0 + Math.cos(a + turn) * r, v0 + Math.sin(a + turn) * r, g, h); for (let j = 0; j < 7; j++) { const r = reach - j * 0.42 + 0.1 * (roll(i * 7 + j, 22) - 0.5), a0 = -half * (0.84 + 0.2 * roll(i * 7 + j, 23)), a1 = half * (0.84 + 0.2 * roll(i * 7 + j, 24)), w = k => (0.05 + 0.07 * roll(i * 7 + j, 25)) * Math.sin(Math.PI * (0.06 + 0.88 * k / NS)), A = k => mix(a0, a1, k / NS), R = k => r + 0.12 * Math.sin(A(k) * 5 + i); for (let k = 0; k < NS; k++) m.poly([at(A(k), R(k) - w(k), 0.1 + 0.015 * i), at(A(k + 1), R(k + 1) - w(k + 1), 0.1 + 0.015 * i), at(A(k + 1), R(k + 1) + w(k + 1), 0.1 + 0.015 * i), at(A(k), R(k) + w(k), 0.1 + 0.015 * i)], j % 2 ? lt : dk); } });
  // сор — кучкой у края последнего взмаха: не разнесён, а сметён
  { const [cx, , cz] = yard(13.2, -3.2, g), n = 12, o = { ...T(0.3), hatch: 'ring', id: m.id(), cap: 'b' }; m.loft([[1.6, -0.1], [1.25, 0.28], [0.85, 0.6], [0.42, 0.84], [0.1, 0.92]].map(([r, h], j) => ring(n, (a, i) => { const q = r * (0.84 + 0.3 * roll(i, 30)), x = cx + Math.sin(a) * q * 1.3, z = cz + Math.cos(a) * q * 0.9; return [x, g(x, z) + h * (0.9 + 0.2 * roll(i, 33)), z]; })), o);
    const st = { ...T(0.9), id: m.id() }; for (let k = 0; k < 9; k++) { const a = roll(k, 36) * TAU, r = 1.4 * roll(k, 37), l = 0.6 + 1.1 * roll(k, 38), b = roll(k, 39) * TAU, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = g(x, z) + 1.05 * (1 - r / 2.1) + 0.1; m.tube([[x - Math.sin(b) * l / 2, y, z - Math.cos(b) * l / 2], [x + Math.sin(b) * l / 2, y + 0.3, z + Math.cos(b) * l / 2]], 0.055, 3, st); } }
}

// ── МЕТЛА ── стоит прутьями вверх, приставлена к венцу: хозяина нет. Сгорел городок — она внутри, у стенки. Оси: y — вдоль черенка, от низа
const BROOM = { L: 17.5, TW: 8.2 };
function broom(m, far, t, wind) {
  const o = { ...T(0.5), id: m.id() }, st = { ...T(0.86), id: m.id() }, { L, TW } = BROOM, y0 = L - TW; m.tube([[0, 0, 0], [0.1, 5, 0.05], [0, L - 3, 0]], 0.34, far ? 4 : 6, { ...o, cap: true });
  const n = far ? 7 : 19; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.6) / n), q = 1.5 * r, b = a + 0.5 * (roll(i, 51) - 0.5), h = TW * (1 - 0.24 * r * roll(i, 52)), w = wind * 0.35 * Math.sin(t * (2.1 + roll(i, 53)) + i), P = [[Math.sin(a) * 0.3, y0 - 0.6, Math.cos(a) * 0.3], [Math.sin(a) * 0.42 * r + 0.1 * Math.sin(a), y0 + 1.6, Math.cos(a) * 0.42 * r + 0.1 * Math.cos(a)], [Math.sin(b) * q * 0.72 + w * 0.4, y0 + h * 0.62, Math.cos(b) * q * 0.72], [Math.sin(b) * q * 1.25 + w, y0 + h, Math.cos(b) * q * 1.25 + w * 0.5]]; m.tube(P, u => (far ? 0.26 : 0.17) * (1 - 0.72 * u), 3, st); }
  for (const h of [0.5, 1.3]) m.push().move(0, y0 + h, 0).lathe([[0.62, -0.26], [0.74, 0], [0.62, 0.26]], far ? 5 : 9, { ...T(0.2), smooth: true }).pop();
}
// где стоит: снаружи — низ на земле справа от порога, верх — на венце; внутри — низ на полу полости, верх — на стенке у самого горла
const LEAN = (() => { const k = -0.5, [r, h] = LIP[4]; return { top: pithOut([Math.sin(k) * (r + 0.4), h + 0.35, Math.cos(k) * (r + 0.4)]), foot: [3.2, 5.2] }; })();
const along = (m, a, b, f) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pit = Math.acos(cl(d[1] / l, -1, 1)); m.push().move(...a).rotY(yaw).rotX(pit); f(); m.pop(); };
export function drawBroom(m, g, inside, far, t = 0, wind = 0) {
  if (!inside) { const a = yard(...LEAN.foot, g, 0.1); along(m, a, LEAN.top, () => broom(m, far, t, wind)); return; }
  into(m, () => along(m, [5.4, -4.6, 2], [-2.4, 9.4, 3.8], () => broom(m, far, t, 0)));
}

// ── НОЧЬЮ ── из горла тянет тёплым: выдох, пауза. Подошёл к горлу вплотную — дышать перестают; отошёл — не сразу, но опять. Пар — крупинками, как ночное небо: сплошной лентой он закрывал бы горло
export const BREATH = { PER: 5.6, OUT: 1.7, N: 74, NEAR: 23, BACK: 4.5 };
// крупинка i на t-й секунде: где она — вдоль (от горла), вверх и вбок; null — ещё не вышла или уже растаяла
export function puff(i, t) {
  const c = Math.floor(t / BREATH.PER), u = t - c * BREATH.PER, s = (c % 97) * 3, born = BREATH.OUT * (0.5 + 0.5 * Math.sin(Math.PI * (roll(i, s) - 0.5))), age = u - born, life = 0.9 + 1.7 * roll(i, s + 1); if (age < 0 || age > life) return null;
  const q = -2.6 + (5.5 + 5 * roll(i, s + 2)) * (1 - Math.exp(-age * 1.15)), w = 0.5 + 0.15 * (q + 2.6), a = roll(i, s + 3) * TAU, e = Math.sqrt(roll(i, s + 4)) * w; return [q, 0.05 * (q + 2.6) ** 2 - 0.9 + Math.sin(a) * e, Math.cos(a) * e * 1.3 + 0.25 * Math.sin(q * 0.8 + c)];
}
function breath(m, t, k, wx) {
  const o = { ...BONE, id: 242 }, c = Math.cos(PITH.YAW), s = Math.sin(PITH.YAW), [X, Y, Z] = MOUTH;
  for (let i = 0; i < BREATH.N * k; i++) { const p = puff(i, t); if (!p) continue; const [q, up, v] = p, x = X + c * q - s * v + wx * 0.3 * Math.max(0, q), y = Y + up, z = Z + s * q + c * v, r = 0.05 + 0.045 * roll(i, 7); m.quad([x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z], o); }
}
export const SIGH = [1.9, b => b.hiss(1, 140, u => 760 - 420 * u, 1.8, 0, 0.34, 1.5)];

// в золе подметено: каждый взмах снял свою чешую до земли — ровной, без пепельных пятен
function clean(m, g) {
  const o = { tone: Math.min(1, (g.tone ?? 0.42) * 1.25), code: C.GROUND, emis: 0.003, id: 0 }, n = 10;
  SWINGS.forEach(([u0, v0, reach, turn, half], i) => { const at = (a, r) => yard(u0 + Math.cos(a + turn) * r, v0 + Math.sin(a + turn) * r, g, 0.05 + 0.006 * i), R = [Math.max(0.3, reach - 4.6), reach - 2, reach + 0.25]; for (let k = 0; k < n; k++) { const e = j => half * 1.06 * (2 * (k + j) / n - 1), w = j => (Math.abs(2 * (k + j) / n - 1) > 0.99 ? 0.86 : 1) * (1 + 0.03 * Math.sin((k + j) * 2.3 + i)); for (let j = 0; j < 2; j++) m.quad(at(e(0), R[j] * w(0)), at(e(0), R[j + 1] * w(0)), at(e(1), R[j + 1] * w(1)), at(e(1), R[j] * w(1)), o); } });
}

// капель: с точек P (в осях места) капля набухает, срывается и падает до земли; rain — сила дождя
export function drips(m, P, g, t, rain) { const o = { ...BONE, id: 246 }; P.forEach(([x, y, z], i) => { const T1 = 0.7 + 0.9 * roll(i, 201) + 0.5 * (1 - rain), u = (t / T1 + roll(i, 202)) % 1 * T1 - 0.45, h = u < 0 ? 0 : 130 * u * u, yy = y - 0.15 - h; if (yy < g(x, z)) return; const r = u < 0 ? 0.05 + 0.08 * (1 + u / 0.45) : 0.09, l = 0.2 + 0.05 * Math.sqrt(h) * 2; m.quad([x - r, yy, z], [x, yy - r, z], [x + r, yy, z], [x, yy + l, z], o); m.quad([x, yy, z - r], [x, yy - r, z], [x, yy, z + r], [x, yy + l, z], o); }); }
const EDGE = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i - 4) * 0.33, [x, y, z] = lipAt(a, 5); return pithOut([x, y + 0.35, z]); });

export const burntOut = () => burnNow() > burnAt(...PITH.POS);
export function livePith(m, tk, E, g, mem) {
  const t = tk / 60, d = Math.hypot(E.x, E.z), far = d > 200; if (d > 900) return;
  // метлу переставляют не на глазах
  const hot = burntOut(); if (mem.in === undefined) mem.in = hot; else if (mem.in !== hot) { const dx = MOUTH[0] - E.x, dz = MOUTH[2] - E.z, l = Math.hypot(dx, dz) || 1, f = Math.hypot(E.fx || 0, E.fz || 0) || 1; if (l > 420 || (dx * (E.fx || 0) + dz * (E.fz || 0)) / (l * f) < 0.45) mem.in = hot; }
  drawBroom(m, g, mem.in, far, E.calm ? 0 : t, E.calm ? 0 : E.wind || 0); if (hot && !far) clean(m, g); if (!far && AIR.rain > 0.1) drips(m, EDGE, g, t, AIR.rain);
  if (far || !(E.sky && E.sky.night)) { mem.k = undefined; return; }
  const near = Math.hypot(E.x - MOUTH[0], E.z - MOUTH[2]) < BREATH.NEAR, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; if (near) mem.held = t; const want = near || t - (mem.held ?? -1e9) < BREATH.BACK ? 0 : 1; mem.k = mem.k === undefined ? want : mem.k + cl(want - mem.k, -dt / 0.35, dt / 1.2);
  if (mem.k > 0.02) breath(m, t, mem.k * (1 - 0.8 * (AIR.rain || 0)), E.wx || 0);
  const n = Math.floor(t / BREATH.PER); if (mem.n !== undefined && mem.n !== n && mem.k > 0.6 && !E.paper && !E.seam) sound(E, 'pith-sigh', SIGH, MOUTH[0], MOUTH[2], { R: 90, lv: 0.035, rate: 0.9 + 0.08 * roll(n, 3) }); mem.n = n;
}

// ── ВБЛИЗИ ── рука гончара: пояс прищипан пальцем; венец выщерблен; у конца трещины — волоски
export function closePithos(m, g) {
  into(m, () => {
    // прищипы: ямка ногтем, над ней валик; пояс тёмный — ямка ловит свет
    { const dk = { ...T(0.86), id: m.id() }; for (const y of PITH.BELTS) { const n = Math.round(outAt(y) * 5.2); for (let k = 0; k < n; k++) { const a = (k + 0.3 * roll(k, 71)) / n * TAU, r = outAt(y), w = 0.2 / r, P = (u, v, d) => on(a + u * w + v * 0.05, y + v, d); m.poly([P(-1, -0.3, 0.52), P(0.1, -0.42, 0.44), P(0.9, 0.24, 0.52), P(0.2, 0.36, 0.54)], dk); } } }
    // стыки жгутов: неполные кольца между поясами
    { const o = { ...T(0.3), id: m.id() }; for (const [y, a0, a1] of [[5.1, -2.9, -0.7], [3.9, -1.9, 0.6], [0.5, -3, -1.2], [-0.9, -2.2, 0.1], [-2.4, -2.9, -0.9], [-6.1, -2.7, -0.5], [-7.6, -2.1, 0], [-9.3, -2.8, -1]]) { const n = 14; for (let k = 0; k < n; k++) { const a = mix(a0, a1, k / n), b = mix(a0, a1, (k + 1) / n), w = j => 0.055 * Math.sin(Math.PI * (0.05 + 0.9 * j / n)), h = q => y + 0.1 * Math.sin(q * 4 + y); m.poly([on(a, h(a) - w(k), 0.05), on(b, h(b) - w(k + 1), 0.05), on(b, h(b) + w(k + 1), 0.05), on(a, h(a) + w(k), 0.05)], o); } } }
    // щербины на венце: в сколе глина светлее, с зерном
    { const ch = { ...T(0.6), id: m.id() }; for (const [a, j, s] of [[-2.9, 3, 0.5], [2.3, 4, 0.42], [-1.1, 3, 0.62], [1.5, 4, 0.34], [3.5, 3, 0.4]]) m.poly(ring(6, (q, i) => { const k = s * (0.6 + 0.7 * roll(i, 80 + j)), p = lipAt(a + Math.cos(q) * k / 7, j), [r, h] = LIP[j], n = Math.hypot(r - 5.9, h - 10.45); return [p[0] * (1 + 0.06 * (r - 5.9) / n / 6.8), p[1] + Math.sin(q) * k * 0.8 * (j === 3 ? 1 : 0.1) + 0.06 * (h - 10.45) / n, p[2] * (1 + 0.06 * (r - 5.9) / n / 6.8 + (j === 4 ? Math.sin(q) * k * 0.1 : 0))]; }), ch); }
    // волоски у конца трещины: упёрлись в пояс
    { const o = { ...NIGHT, id: m.id() }; for (const L of [[[5.9, 0.38], [5.3, 0.52], [4.6, 0.6], [3.9, 0.72]], [[3.3, 0.48], [3, 0.38], [2.85, 0.24]], [[8.4, 0.24], [7.9, 0.1], [7.55, 0.02]]]) for (let i = 1; i < L.length; i++) { const w = j => 0.008 * (1 - j / L.length), Q = (j, e) => on(PITH.CRACK + L[j][1] + e * w(j), L[j][0], 0.07); m.poly([Q(i - 1, -1), Q(i - 1, 1), Q(i, 1), Q(i, -1)], o); } }
    for (const q of CLAMPS) dents(m, q);
    // мох у самого дна: в темноте его нет, а дойдёт до дна солнце — щетина по светлому
    { const P = PITH.IN, [r1, y1] = P[P.length - 1], [r0, y0] = P[P.length - 2], o = { ...NIGHT, id: DARK }; for (let i = 0; i < 46; i++) { const a = 1.57 + 2.6 * (roll(i, 91) - 0.5), y = y1 + 0.15 + 4.4 * roll(i, 92) ** 1.5, r = mix(r1, r0, (y - y1) / (y0 - y1)) - 0.02, s = 0.1 + 0.16 * roll(i, 93), h = 0.3 + 0.5 * roll(i, 94), c = [Math.sin(a) * r, y, Math.cos(a) * r], tip = [Math.sin(a) * (r - h), y + 0.5 * h, Math.cos(a) * (r - h)]; m.tri([c[0], c[1], c[2] - s], [c[0], c[1], c[2] + s], tip, o); m.tri([c[0], c[1] - s, c[2]], [c[0], c[1] + s, c[2]], tip, o); } }
  });
  litter(m, g);
}
// удары молотка по свинцу
function dents(m, [y, w, h, rot]) { const a0 = PITH.CRACK + crackAt(y), r = outAt(y), c = Math.cos(rot), s = Math.sin(rot), o = { ...T(0.42), id: m.id() }; for (let i = 0; i < 9; i++) { const u = w * (1.7 * roll(i, 41 + y) - 0.85), v = h * (1.3 * roll(i, 42 + y) - 0.65) * (0.3 + 0.7 * Math.abs(u / w)), q = 0.07 + 0.05 * roll(i, 43 + y); m.poly(ring(6, t => { const U = u + Math.cos(t) * q, V = v + Math.sin(t) * q * 0.8; return on(a0 + (U * c - V * s) / r, y + U * s + V * c, 0.18); }), o); } }
// что метла уронила: соломины и пара прутиков на дороге к кучке
function litter(m, g) { const o = { tone: 1, code: C.GROUND, emis: 0.004, id: 0 }; for (let k = 0; k < 15; k++) { const u = 3 + 11 * roll(k, 101), v = 7 * (roll(k, 102) - 0.5), a = roll(k, 103) * TAU, l = 0.4 + 0.9 * roll(k, 104), [x, y, z] = yard(u, v, g, 0.22); m.tube([[x - Math.sin(a) * l, y, z - Math.cos(a) * l], [x + Math.sin(a + 0.3) * l * 0.4, y + 0.06, z + Math.cos(a + 0.3) * l * 0.4], [x + Math.sin(a) * l, y, z + Math.cos(a) * l]], 0.045, 3, o); } }
