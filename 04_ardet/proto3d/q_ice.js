// ═══════════════════════════════════════
// ЛЁД ДЛЯ КРИПТЫ — место городка crypt, достроено 02.01.2027 (weave/QUALITY_2027-01-02.md). Портал, спуск, таблички и уголь на стенах — townfar.js, townink.js, как были.
//   В осмотре: «Снизу поднимается холодный воздух — ровными толчками, раз в шесть секунд… Ярус 9: „предатели — хранятся во льду. Лёд кончается“». В деле: «Лёд хранится в ларях, на каждом бирка с фамилией».
//   Что видно: лёд привезли. Две глыбы стоят на пороге, с краю, как ставили у двери молоко; клещи так и держат верхнюю за бока, у стены пила. Бирки уже привязаны. Углём над ними — «лёд тает» (townink.js).
//   Глыба светлая, а не чёрная: чёрные ящики льдом не читались (проверка 02.01.2027). Внутри, звездой от середины, — иглы пузырьков: вода мёрзнет от краёв внутрь, и воздух собирается в сердцевине. Пробовали сделать глыбу прозрачной, на одних
//   рёбрах, — с двадцати шагов выходила клетка.
//   Принять некому: верхняя подтаяла, с угла капает — раз в толчок, в такт дыханию снизу.
//   Второе дно: вода бежит по порогу в проём, вниз по ступеням, и на нижних опять становится льдом. Доставлен.
//   Саней нет намеренно: мимо портала идёт тропа от дома (doortrail.js), её не загораживать.
//   Огонь камень обходит, а лёд нет (ruins.js RUIN_KEEP, q_ash.js): на пороге мокрое пятно, в нём клещи и бирки. Вся вода ушла вниз и стала там льдом: доставлен целиком. «Лёд кончается» — здесь он и кончился. Капать нечему.
//   Мера места — 1,5, меры здесь — до неё. Чистый модуль; проверка — test/q_ice.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, BONE_D, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, smooth, sound } from './roadkit.js';
import { fell } from './q_ash.js';

export const BEAT = 6, SLAB = 0.76;                                                                              // раз в сколько секунд толчок снизу; верх порога
export const LOW = [-12.1, -8.3, 0.25, 2.95, SLAB, 5.6], TOP = [-11.7, -8.7, 0.45, 2.75, 5.66, 9.3], ICE_FEET = [[-12.6, -8, 0, 3.2]];
const ICE = (m, tone = 1) => ({ ...T(tone), emis: 0.24, id: m.id() }), RIM = { tone: 0.97, code: C.BONE, emis: 0.1 }, EDGE = T(0.16);      // толща: днём почти белая, ночью темна; иней и наплывы внизу; рёбра
// глыба: края сошли — оплывшая призма. [x0,x1,z0,z1,y0,y1], melt — насколько подтаял угол у проёма (x1, z1)
function block(m, [x0, x1, z0, z1, y0, y1], melt, seed) {
  const e = 0.18, h = mix(y0, y1, 0.32), lo = [[x0 + e, y0, z0 + e], [x1 - e, y0, z0 + e], [x1 - e, y0, z1 - e], [x0 + e, y0, z1 - e]], mid = [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], up = [[x0 + 0.12, y1 - 0.1, z0 + 0.1], [x1 - 0.2 - melt * 0.3, y1 - 0.15 - melt * 0.25, z0 + 0.1], [x1 - 0.25 - melt, y1 - 0.25 - melt * 0.9, z1 - 0.2 - melt * 0.5], [x0 + 0.15, y1 - 0.2 - melt * 0.2, z1 - 0.15]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, o = ICE(m, i === 2 ? 1 : 0.9); m.quad(lo[j], lo[i], mid[i], mid[j], o); m.quad(mid[j], mid[i], up[i], up[j], o); } m.poly([...up].reverse(), ICE(m));
  const ed = { ...EDGE, id: m.id() }; for (const [p, q] of [[lo[3], mid[3]], [mid[3], up[3]], [lo[2], mid[2]], [mid[2], up[2]], [lo[1], mid[1]], [mid[1], up[1]], [up[3], up[2]], [up[2], up[1]], [lo[3], lo[2]], [lo[2], lo[1]], [lo[3], lo[0]], [up[3], up[0]]]) m.tube([p, q], 0.055, 3, ed);
  // иглы пузырьков: на передней грани и на той, что к проёму. Точка грани — долями от середины, по самой грани
  const face = (A, B, C, D) => (u, v) => [0, 1, 2].map(k => mix(mix(A[k], B[k], u), mix(D[k], C[k], u), v)), F = [face(mid[3], mid[2], up[2], up[3]), face(mid[2], mid[1], up[1], up[2])], r = dice(seed), out = [[0, 0, 0.04], [0.04, 0, 0.02]];
  F.forEach((at, f) => { const P = (u, v) => at(u, v).map((q, k) => q + out[f][k]), id = m.id(), cu = f ? 0.5 : 0.4, cv = f ? 0.3 : 0.36; for (let k = 0; k < (f ? 9 : 14); k++) { const a = k / (f ? 9 : 14) * TAU + r(-0.14, 0.14), r0 = r(0.07, 0.13), r1 = r0 + r(0.12, 0.3), w = 0.016, c = Math.cos(a), s = Math.sin(a) * 0.9; m.tri(P(cu + c * r0 - s * w, cv + s * r0 + c * w), P(cu + c * r0 + s * w, cv + s * r0 - c * w), P(cu + c * r1, cv + s * r1), { ...EDGE, id }); } });
}
// клещи ледовоза: остья вошли в бока, рукояти сошлись над глыбой. [середина, верх глыбы, полуширина]; lying — упали на порог
function tongs(m, x, y, z, w, turn, lying) {
  m.push().move(x, y, z).rotY(turn); if (lying) m.rotX(-1.45); const id = m.id(), o = { ...T(0.12), id }; for (const s of [-1, 1]) { const d = 0.1 * s; m.sweep([[s * (w - 0.35), -1.9, d], [s * (w + 0.42), -1.35, d], [s * (w + 0.5), -0.2, d], [s * w * 0.72, 0.5, d], [0, 0.78, d], [-s * 0.72, 1.2, d]], () => 0.13, 4, { ...o, fine: 2, cap: 'ab' }); m.tube(Array.from({ length: 7 }, (_, k) => [-s * 0.95 + Math.cos(k / 6 * TAU) * 0.3, 1.32 + Math.sin(k / 6 * TAU) * 0.3, d]), 0.09, 3, o); } m.pop();
}
// пила — у левого боку портала, полотно зубьями наружу: железо, стоит и после огня; ручка поперёк — дерево
const bySaw = (m, g, f) => { m.push().move(-19.3, Math.max(g(-19.2, -1.6), 0) + 0.1, -1.6).rotY(Math.PI - 0.25).rotZ(0.13); f(); m.pop(); };
export const buildSaw = (m, g) => bySaw(m, g, () => { const id = m.id(); m.quad([-0.7, 0, 0], [0.5, 0, 0], [0.8, 12.6, 0], [-0.3, 12.6, 0], T(0.6, { id })); for (let k = 0; k < 15; k++) { const a = k / 15, x = mix(0.5, 0.8, a), q = a * 12; m.tri([x, q, 0], [x + 0.42, q + 0.3, 0], [x + 0.02, q + 0.8, 0], T(0.6, { id })); } m.box(0, 12.4, -0.12, 0.4, 13, 0.12, T(0.2)); });
// лёд на пороге — то, чего огонь не оставит: глыбы, солома, клещи в глыбе, ручка пилы
export function buildIce(m, g) {
  block(m, LOW, 0.08, 7); block(m, TOP, 0.85, 11);
  // солома между глыбами и на пороге
  { const r = dice(41), id = m.id(); for (let i = 0; i < 22; i++) { const top = i % 3, x = r(-12.4, -8.2), z = top ? r(2.5, 3) : r(0.3, 2.9), y = top ? 5.62 : SLAB + 0.03, a = r(0, 6.3), l = r(0.5, 1.2); m.quad([x, y, z], [x + 0.07, y, z + 0.06], [x + Math.cos(a) * l + 0.07, y - (top ? 0.5 : 0) + r(0, 0.14), z + Math.abs(Math.sin(a)) * l * 0.5 + 0.06], [x + Math.cos(a) * l, y - (top ? 0.5 : 0) + 0.06, z + Math.abs(Math.sin(a)) * l * 0.5], T(0.72, { id })); } }
  tongs(m, (TOP[0] + TOP[1]) / 2, TOP[5] - 0.25, (TOP[2] + TOP[3]) / 2, (TOP[1] - TOP[0]) / 2, 0.22, false); bySaw(m, g, () => m.tube([[-1.5, 13, 0], [1.9, 13, 0]], 0.3, 6, { ...T(0.3), cap: true }));
}
// лёд растаял: мокрый порог, в луже клещи и две бирки; внизу, на ступенях, — весь лёд, сколько привезли
export function ashIce(m, g) {
  { const wet = T(0.05, { id: m.id() }); m.poly(Array.from({ length: 16 }, (_, k) => { const a = -k / 16 * TAU, r = 1 + 0.16 * Math.sin(a * 3 + 2) + 0.1 * Math.sin(a * 5); return [-10 + Math.cos(a) * r * 2.9, SLAB + 0.012, 1.55 + Math.sin(a) * r * 1.2]; }), wet); }
  tongs(m, -10.6, SLAB + 0.16, 1.1, 1.5, 0.5, true);
  for (const [x, z, a] of [[-9, 2.1, 0.5], [-11.9, 2.2, -0.9]]) { m.push().move(x, SLAB + 0.05, z).rotY(a); m.quad([-0.62, 0, 0.5], [0.62, 0, 0.5], [0.62, 0, -0.85], [-0.62, 0, -0.85], { ...BONE_D, id: m.id() }); m.quad([-0.42, 0.03, -0.1], [0.34, 0.03, -0.1], [0.34, 0.03, -0.28], [-0.42, 0.03, -0.28], T(0.2)); m.pop(); }
  { const id = m.id(); for (const [x, k, r] of [[-5.6, 4, 2.4], [-4, 5, 3.3], [-6.8, 5, 2.2], [-1.4, 6, 3], [-5, 6, 3.4]]) m.push().move(x, -k * 2.2, -6.6 - 3 * k).lathe([[r, 0], [r * 0.8, 0.5], [r * 0.4, 1.1], [0, 1.3]], 8, { smooth: true, ...RIM, id }).pop(); }
}
// вода: лужа у глыбы, ручей по порогу в проём и вниз по ступеням. Точки пути — для воды и для блика
export const STREAM = [[-7.9, 1.6], [-7.3, 1.35], [-6.8, 1], [-6.3, 0.7], [-5.9, -2.5], [-6.3, -5], [-5.8, -8], [-6.3, -11], [-5.9, -14], [-6.3, -17], [-6, -20]];
const stepY = z => (z > 0 ? SLAB : z > -5 ? 0.06 : -Math.floor((-5 - z) / 3 + 1e-6) * 2.2);                     // порог, площадка в проёме, ступени (townfar.js buildCrypt)
export function buildWater(m, g) {
  const wet = T(0.05, { id: m.id() }), y = (x, z) => (z > 0 ? stepY(z) + 0.02 : z > -5 ? Math.max(0.06, g(x, z) + 0.07) : stepY(z) + 0.05); m.poly(Array.from({ length: 12 }, (_, k) => { const a = -k / 12 * TAU, r = 1 + 0.2 * Math.sin(a * 3 + 1); return [STREAM[0][0] + Math.cos(a) * r * 1.5, 0.77, STREAM[0][1] + Math.sin(a) * r * 1.05]; }), wet);
  for (let i = 0; i < STREAM.length - 1; i++) { let [ax, az] = STREAM[i]; const [bx, bz] = STREAM[i + 1], w0 = 0.58 - i * 0.02, w1 = w0 - 0.02; if (i === 3) { m.quad([ax - w0, 0.78, 0.02], [ax + w0, 0.78, 0.02], [ax + w0, 0.78, az], [ax - w0, 0.78, az], wet); az = 0.02; }      // через край плиты
    const ya = y(ax, az - 0.03), yb = az <= -5 ? ya : y(bx, bz + 1e-3), along = i < 3; m.quad(...(along ? [[ax, ya, az - w0], [ax, ya, az + w0], [bx, yb, bz + w1], [bx, yb, bz - w1]] : [[ax - w0, ya, az], [ax + w0, ya, az], [bx + w1, yb, bz], [bx - w1, yb, bz]]), wet);
    if (i === 3) m.quad([ax - w0, 0.05, -0.02], [ax + w0, 0.05, -0.02], [ax + w0, 0.78, -0.02], [ax - w0, 0.78, -0.02], wet); if (az <= -8) m.quad([ax - w0, ya, az + 0.07], [ax + w0, ya, az + 0.07], [ax + w0, ya + 2.2, az + 0.07], [ax - w0, ya + 2.2, az + 0.07], wet); }
  // ниже четвёртой ступени — опять лёд: сосульки по краю и наплыв
  const id = m.id(); for (let k = 4; k < 7; k++) { const z = -5 - 3 * k + 0.1, y1 = -(k - 1) * 2.2 + 0.05; for (let q = 0; q < 5; q++) { const x = -7.4 + q * 0.72 + 0.2 * Math.sin(q * 5 + k), l = 0.7 + 0.9 * Math.abs(Math.sin(q * 3 + k * 2)); m.tube([[x, y1, z], [x + 0.03, y1 - l, z + 0.08]], u => 0.2 * (1 - u) + 0.02, 4, { ...RIM, id }); } m.push().move(-6, -k * 2.2, z - 1.5).lathe([[1.6, 0], [1.1, 0.22], [0, 0.3]], 7, { smooth: true, ...RIM, id }).pop(); }
}
// ── ЖИВОЕ ── бирки качнутся от толчка снизу, капля сорвётся, блик уйдёт по ручью вниз
const PLIP = [0.14, b => b.hit(0.7, [[1180, 0.5, 0.03], [1760, 0.35, 0.02]], 0.6).hit(0.25, [[920, 0.5, 0.05]], 0.8, 0.035)], DROP = [-8.22, 8.1, 1.9];
export function liveIce(m, tk, E, g, mem) {
  const d = Math.hypot((E.x ?? 0) + 10, (E.z ?? 0) - 2); if (d > 190 || fell(g, 'crypt', 24)) return; const t = Math.max(0, tk) / 60, n = Math.floor(t / BEAT), u = t - n * BEAT, puff = u < 2.6 ? Math.exp(-u * 1.1) * Math.sin(u * 5.5) : 0;      // толчок: 0…1,17 с, как cryptBreath
  for (const [x, y, z, k, l] of [[-10.9, 8.4, 2.72, 1, 1.5], [-9.5, 4.9, 3.02, 0.8, 1.3]]) { const a = 0.5 * k * puff + 0.05 * Math.sin(t * 1.4 + z), q = [x + Math.sin(a) * l * 0.5, y - l * Math.cos(a), z + 0.1 + Math.abs(Math.sin(a)) * l * 0.6]; m.tube([[x, y, z], q], 0.05, 3, T(0.3)); m.push().move(...q).rotZ(a * 0.6).rotX(-0.2 * Math.abs(a)); m.quad([-0.62, -1.25, 0], [0.62, -1.25, 0], [0.62, 0.1, 0], [-0.62, 0.1, 0], { ...BONE_D, id: m.id() }); m.quad([-0.42, -0.62, 0.03], [0.34, -0.62, 0.03], [0.34, -0.44, 0.03], [-0.42, -0.44, 0.03], T(0.2)); m.pop(); }
  const drop = (y, r) => m.push().move(DROP[0], y, DROP[2]).lathe([[0, r * 1.6], [r * 0.6, r * 0.9], [r, 0], [r * 0.7, -r * 0.7], [0, -r]], 5, { smooth: true, ...BONE_D, emis: 0.2 }).pop(), H0 = DROP[1], fall = Math.sqrt(2 * (H0 - 0.8) / 70); if (u > 1.4) drop(H0 - 0.1, 0.3 * smooth((u - 1.4) / (BEAT - 1.4))); else if (u < fall) drop(H0 - 35 * u * u, 0.3);
  const S = STREAM.length - 1, f = smooth(cl(u / (BEAT * 0.94))) * S; for (const back of [0, 0.35]) { const q = Math.max(0, f - back), i = Math.min(S - 1, Math.floor(q)), k = q - i, x = mix(STREAM[i][0], STREAM[i + 1][0], k), z = mix(STREAM[i][1], STREAM[i + 1][1], k), yy = z > 0 ? stepY(z) + 0.05 : z > -5 ? Math.max(0.1, g(x, z) + 0.1) : stepY(z) + 0.09, l = 0.55 - back * 0.5; m.quad([x - 0.12, yy, z - l], [x + 0.12, yy, z - l], [x + 0.12, yy, z + l], [x - 0.12, yy, z + l], { ...BONE_D, emis: 0.3 }); }
  if (mem.n !== undefined && n !== mem.n && d < 50 && !E.seam && !E.paper) sound(E, 'крипта: капля', PLIP, DROP[0], DROP[2], { R: 80, lv: 0.035, rate: 0.95 + 0.1 * Math.sin(n * 7) }); mem.n = n;
}
