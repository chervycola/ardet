// ═══════════════════════════════════════
// ЛИЦО НА ТРОСЕ — Абу-Симбел, 1965 (кольцо 8, юг; очередь атласа, № 10).
//   Как было: плотина поднимала воду, и скальный храм Рамсеса II распилили на блоки (1036; считают и 1035, и 1042), пронумеровали и собрали заново — на 65 метров выше и на двести с лишним дальше от реки. Фасад резали ручными
//   пилами, чтобы распил был не шире шести миллиметров. Первый блок сняли в мае 1965 года (12-го или 21-го: ermakvagus.com и Википедия расходятся), его номер — GA 1A01 (ermakvagus.com, один источник). В октябре того же года лучшие каменщики отпилили от скалы первое лицо, за ушами, и на другой день кран поднял
//   его: девятнадцать тонн. Больше тридцати кран не брал, а голова весила больше, — и венец отпилили отдельно. Лица лежали на песке и «ждали воссоединения с телами» (en.wikipedia.org/wiki/Abu_Simbel; подпись National
//   Geographic, 1966). Место, где он сидел три тысячи лет, — под водой. Не сошлось одно солнце: луч, что дважды в год доходит до статуй в глубине, приходит теперь на день позже.
//   На голени колосса в 593 (591) году до н. э. расписались наёмники Псамметиха, последним — ΠΕΛΕϘΟΣ ΟΥΔΑΜΟ: Пелек, сын Удама, или «Топор, сын Никого» (М. Диллон, ZPE 118, 1997; А. Д'Ангур, Antigone, 2023; шутка ли это —
//   спорят). Та же подпись — на пилоне первого кольца (ink_r1.js, «пилон с обелиском»): там она на своём месте.
//   С дороги — плита с номером, подпёртая брусьями; над ней кран, трос ещё натянут. Рядом кусок голени с подписью: пила прошла по строке. Обошёл — лицо. Улыбается, глаза слепые. Смотрит на восток, как смотрело; по сторонам стоят и
//   лежат куски венца, а перед ним вода. Поворот — в воде. Пока идёшь, она рябит. Встал напротив и постоял — улеглась, и в ней он же, только целый: ни распила, ни номера, платок в полоску до плеч, кобра, венец на голове — и глаза
//   открыты. Там он и сидит.
//   Прошёл огонь — брусьев нет, лицо в копоти. В воде — чистое.
//   Наше: лицо стоит, а не висит; номер подлинный, но снят с другого блока, первого; венец из двух кусков; что отражение помнит.
// Свои оси: +z — куда смотрит лицо (на восток), +x — на север, вправо от того, кто глядит ему в глаза; ноль — под подбородком. Чистый модуль (test/way3_face.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { shadowAt, skyAt } from '../src/world/sky.js';
import { write } from './ink.js';
import { ATTIC } from './epochkit.js';
import { AIR } from './skyair.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };

export const FACE = { AT: [12775, 21200], TURN: 1.45, X: 38, Y0: -1, Y1: 63, D: 13, LIFT: 3 };      // X, Y0, Y1 — где прошла пила; D — толщина за ушами; LIFT — шпалы
const cT = Math.cos(FACE.TURN), sT = Math.sin(FACE.TURN);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];
const land = g => (x, z) => g(...out(x, z));
const line = (P, y) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]], k = cl((y - a[0]) / (b[0] - a[0])); return mix(a[1], b[1], k * k * (3 - 2 * k) * 0.5 + k * 0.5); }, G2 = (u, v = 0) => Math.exp(-u * u - v * v);

// ── ЛЕПКА ── лицо — высота камня над плоскостью распила: z(x, y). Глаза, веки, брови и губы — своими лоскутами поверх: у каждого свой край
const WIDE = [[-4, 10], [1, 14], [6, 20], [14, 25.5], [26, 29.5], [38, 31.5], [52, 32], [70, 31.5]], DEEP = [[-4, 10.5], [1, 15.5], [6, 18], [14, 20], [26, 21.5], [37, 21], [46, 21.5], [70, 20]];
const NOSE_H = [[19.2, 0], [20.6, 7], [22.4, 9.6], [25, 9], [31, 6], [39, 3.2], [45, 1.4], [48, 0]], NOSE_W = [[19, 6], [22, 6.4], [25.5, 5], [31, 4], [39, 3.5], [47, 4.6]];
export const MOUTH = x => 11.9 + 0.012 * x * x, BROW = x => 45.3 - 0.0105 * (Math.abs(x) - 9.5) ** 2, EYE = { X: 12.8, Y: 37, W: 8 };
export const lids = x => { const t = (Math.abs(x) - EYE.X) / EYE.W, k = Math.max(0, 1 - t * t); return [EYE.Y + 0.5 * t - 2.1 * k ** 0.8 * (1 + 0.12 * t), EYE.Y + 0.5 * t + 3.7 * k ** 0.62 * (1 - 0.16 * t), k]; };      // нижнее веко, верхнее, есть ли здесь глаз
export function faceZ(x, y) {
  const a = Math.abs(x), w = line(WIDE, y), u = Math.min(1, a / w); let z = line(DEEP, y) * (1 - u ** 2.7) ** 0.5;
  z -= 4.6 * G2((a - 12.4) / 9.5, (y - 38) / 5.6) + 1.7 * G2((a - 5.2) / 3, (y - 38.5) / 4);                                              // глазницы
  { const h = y > 19.2 && y < 48 ? line(NOSE_H, y) : 0, q = a / line(NOSE_W, y); if (h > 0) z += h * Math.max(0, 1 - q * q) ** 0.85; z += 3.8 * G2((a - 4.9) / 2.2, (y - 22.4) / 2.1); }
  z += 2.3 * G2(x / 11, (y - 12) / 5.5) - 2.1 * G2((a - 11.8) / 2.3, (y - 13.8) / 2.3) - 1.2 * G2(x / 6.5, (y - 6.9) / 1.3) - 0.8 * G2(x / 1.3, (y - 17.6) / 1.5);      // холм рта, ямки в углах, под губой, желобок
  z += 3.2 * G2(x / 8, (y - 3) / 3.6) + 2.9 * G2((a - 16.5) / 8.5, (y - 23.5) / 7.5); return z;
}
// лоскут: f(u, v) → точка; u — вправо, v — вверх
const patch = (m, f, nu, nv, ink) => m.loft(Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => f(i / nu, j / nv))), { ...ink, open: true });
const LIPS = { up: x => MOUTH(x) + 3.5 * Math.max(0, 1 - (x / 10.8) ** 2) ** 0.7 - 0.9 * G2(x / 1.5), low: x => MOUTH(x) - 4 * Math.max(0, 1 - (x / 9.8) ** 2) ** 0.75 };
// всё лицо: камень один и тот же — и на берегу, и в воде. ink(тон, №) — краска; alive — глаза ещё крашены: белок и зрачок
export function sculpt(m, { x1 = 31, y0 = FACE.Y0, y1 = FACE.Y1, nx = 36, ny = 40, alive = false, ink = (t, id) => T(t, { id }) } = {}) {
  patch(m, (u, v) => { const x = mix(-x1, x1, u), y = mix(y0, y1, v); return [x, y, faceZ(x, y)]; }, nx, ny, ink(0.84, 31));
  for (const s of [-1, 1]) {
    const at = (x, y, d) => [s * x, y, faceZ(x, y) + d], way = f => (s > 0 ? f : (u, v) => f(1 - u, v)), bar = (x0, x2, lo, hi, d, ink2, n = 14) => { patch(m, way((u, v) => at(mix(x0, x2, u), mix(lo(mix(x0, x2, u)), hi(mix(x0, x2, u)), v), d)), n, 1, ink2); };
    const ball = (x, v, d = 0) => { const [lo, hi, k] = lids(x); return at(x, mix(lo, hi, v), 0.5 + d + 2.9 * Math.sqrt(Math.max(0, 1 - (1.9 * v - 0.95) ** 2)) * k ** 0.45); }; patch(m, way((u, v) => ball(EYE.X + EYE.W * mix(-0.995, 0.995, u), v)), 14, 6, alive ? { ...BONE, id: 32 } : ink(0.95, 32));       // глаз: на камне слепой, краска за три тысячи лет сошла
    if (alive) patch(m, way((u, v) => { const a = mix(-1, 1, u), x = EYE.X + 3.15 * a, [lo, hi] = lids(x), h = 3.3 * Math.sqrt(Math.max(0, 1 - a * a)), c = EYE.Y + 0.9, y = cl(mix(c - h, c + h, v), lo + 0.05, hi - 0.05); return ball(x, (y - lo) / (hi - lo), 0.35); }), 10, 5, { ...NIGHT, id: 44 });
    const hi = x => lids(x)[1], end = EYE.X + EYE.W, lid = x => (x < end - 0.4 ? hi(x) : EYE.Y + 0.5 - 0.07 * (x - end)), tip = 27;
    bar(EYE.X - EYE.W - 0.5, tip, x => lid(x) - 0.1, x => lid(x) + 1.5, 3.1, ink(0.9, 33), 18); bar(EYE.X - EYE.W - 0.3, tip, x => lid(x) - 0.75, lid, 2.9, { ...NIGHT, id: 34 }, 18);                                                   // верхнее веко с чертой к виску и тень под ним
    bar(EYE.X - EYE.W + 1, end - 0.5, x => lids(x)[0] - 1, x => lids(x)[0], 1.3, ink(0.9, 35), 12);                                       // нижнее
    bar(4.6, tip, x => BROW(x) - 1.3, x => BROW(x) + 1.2, 1.5, ink(0.95, 36), 16); bar(5, tip, x => BROW(x) - 2, x => BROW(x) - 1.3, 1.2, { ...NIGHT, id: 37 }, 16);                                                              // бровь и тень под ней
    { const N = alive ? [[5.5, 19.8], [6.6, 20.4], [7.2, 21.4], [7.4, 22.7], [7, 24], [6.3, 25.3], [5.7, 26.6]] : [[5.5, 19.8], [7, 20.9], [7.4, 22.7], [6.5, 24.6], [5.4, 26.6], [4.5, 31], [3.9, 36.5]]; patch(m, way((u, v) => { const q = v * 5.999, i = Math.floor(q), x = mix(N[i][0], N[i + 1][0], q - i), y = mix(N[i][1], N[i + 1][1], q - i); return at(x + (u - 0.5) * 1.1 * Math.sin(Math.PI * mix(0.14, 0.97, v)) ** 0.7, y, 0.5); }), 1, 18, { ...NIGHT, id: 45 }); }                    // крыло носа и тень вдоль спинки; в воде спинка без черты: вниз головой две черты у глаз — нахмурился
    m.poly(Array.from({ length: 8 }, (_, k) => { const b = k / 8 * TAU; return [s * 2.7 + Math.cos(b) * 1.9, 19.9 + Math.sin(b) * 0.8, faceZ(2.7, 20.4) - 1.1 + Math.sin(b) * 1.6]; }), { ...NIGHT, id: 38 });                               // ноздря
  }
  patch(m, (u, v) => { const x = mix(-10.6, 10.6, u), y = mix(MOUTH(x), LIPS.up(x), v); return [x, y, faceZ(x, y) + 0.3 + 2.7 * Math.sin(Math.PI * mix(0.22, 1, v)) * (1 - (x / 11.2) ** 2) ** 0.5]; }, 18, 4, ink(0.88, 39));
  patch(m, (u, v) => { const x = mix(-9.6, 9.6, u), y = mix(LIPS.low(x), MOUTH(x), v); return [x, y, faceZ(x, y) + 0.3 + 3 * Math.sin(Math.PI * mix(0, 0.8, v)) * (1 - (x / 10.2) ** 2) ** 0.5]; }, 18, 4, ink(0.92, 40));
  patch(m, (u, v) => { const x = mix(-11.4, 11.4, u), y = MOUTH(x) + mix(-0.45, 0.45, v); return [x, y, faceZ(x, y) + 2.1 * (1 - (x / 12) ** 2) ** 0.5 + 0.6]; }, 20, 1, { ...NIGHT, id: 41 });                                              // черта рта: углы вверх
  // налобная лента платка
  patch(m, (u, v) => { const x = mix(-x1, x1, u), y = mix(52.4, 57, v); return [x, y, faceZ(x, y) + 2]; }, 24, 1, ink(0.95, 42)); patch(m, (u, v) => { const x = mix(-x1, x1, u), y = mix(51.5, 52.4, v); return [x, y, faceZ(x, y) + 1.5]; }, 24, 1, { ...NIGHT, id: 43 });
}
// ухо и крыло платка: полоса за полосой, дугой вниз. X1 — докуда камень: у плиты пила срезала полосы на полуслове, в воде они идут до плеч
const WING = v => [[mix(30, 30.6, v) - 6 * smooth((v - 0.55) / 0.45), mix(55, -6, v)], [mix(33, 52, smooth(v * 1.25)) - 4 * smooth((v - 0.62) / 0.38), mix(61, -6, v) - 2]];
function side(m, X1, Y0, Y1, ink) {
  const N = 15; for (const s of [-1, 1]) { const q = (P, o) => m.poly(s > 0 ? P : P.slice().reverse(), o), cut = v => { const [a, b] = WING(v), t = b[0] > X1 ? (X1 - a[0]) / (b[0] - a[0]) : 1; return [[s * a[0], cl(a[1], Y0, Y1), 7], [s * mix(a[0], b[0], t), cl(mix(a[1], b[1], t), Y0, Y1), mix(7, 1, t)]]; };
    for (let i = 0; i < N; i++) { const [a, b] = cut(i / N), [d, c] = cut((i + 1) / N); if (a[1] - d[1] + b[1] - c[1] > 0.05) q([d, c, b, a], i % 2 ? { ...NIGHT, id: 61 } : ink(0.95, 62)); }
    q([[30.5, 30], [33.5, 31], [36, 36], [36.5, 41], [34, 44.5], [30.5, 43]].map(([x, y]) => [s * x, y, 8.6]), ink(0.9, 59)); q([[30.5, 30], [30.5, 43], [30.5, 43], [30.5, 30]].map(([x, y], i) => [s * x, y, i > 1 ? 8.6 : 2]), ink(0.5, 59)); q([[31.5, 33], [33.4, 34], [34.6, 38], [33.8, 42], [31.8, 41]].map(([x, y]) => [s * x, y, 9]), { ...NIGHT, id: 60 }); }
}
const beam = (m, a, b, w, o) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = -Math.asin(d[1] / l); m.push().move(...a).rotY(yaw).rotX(pitch).box(-w, -w, 0, w, w, l, o).pop(); };
// ── РАСПИЛЕНО ── плита с лицом: бока, верх, низ и затылок — ровные, как режут проволокой; на затылке номер. o — копоть
function slab(m, soot) {
  const { X, Y0, Y1, D } = FACE, k = soot ? 0.5 : 1, E = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), ink = (t, id) => T(t * k, { id }), Z = (x, y) => (Math.abs(x) < 30.9 ? faceZ(x, y) : mix(7, 1.5, (Math.abs(x) - 31) / 12)); sculpt(m, { ink }); side(m, X, Y0, Y1, ink);
  for (const s of [-1, 1]) m.quad(...(s > 0 ? [[X, Y0, Z(X, 0)], [X, Y0, -D], [X, Y1, -D], [X, Y1, Z(X, 0)]] : [[-X, Y0, -D], [-X, Y0, Z(X, 0)], [-X, Y1, Z(X, 0)], [-X, Y1, -D]]), T(0.66 * k, { id: m.id() }));
  for (const s of [-1, 1]) { const q = (P, o) => m.poly(s > 0 ? P : P.slice().reverse(), o), o = T(0.6 * k, { id: 63 }); q([[30, Y0], [X, Y0], [X, Y1], [30, Y1]].map(([x, y]) => [s * x, y, x > 31 ? 0.9 : 5]), o); }                            // камень между полосами и краем
  for (const [y, up] of [[Y1, 1], [Y0, 0]]) { const o2 = T((up ? 0.86 : 0.1) * k, { id: m.id() }), L = E(24, k => [mix(-X, X, k), y, Z(mix(-X, X, k), y)]); for (let i = 0; i < 24; i++) { const a = L[i], b = L[i + 1], c = [b[0], y, -D], d = [a[0], y, -D]; m.quad(...(up ? [a, b, c, d] : [d, c, b, a]), o2); } }
  const id = m.id(); for (let i = 0; i < 17; i++) { const y = j => mix(Y0, Y1, cl((j + (j > 0 && j < 17 ? 0.5 * (roll(j, 3) - 0.5) : 0)) / 17)); m.quad([X, y(i), -D], [-X, y(i), -D], [-X, y(i + 1), -D], [X, y(i + 1), -D], T((i % 2 ? 0.56 : 0.68) * k, { id })); }        // след пилы
  if (!soot) write(m, (u, v, n) => [-u, v, -D - n], 'GA 1A01', { ...BONE, id: m.id() }, { pen: 'finger', h: 11, w: 0.15, x: 0, y: 23, align: 'c', n: 0.15, seed: 5, dance: 0.5, size: 0.05, fit: 46 });
  for (const x of [-20, 20]) for (const z of [-6, 5]) m.push().move(x, Y1, z).lathe([[1, -0.5], [1, 3.2], [1.7, 3.3], [1.7, 4.6]], 8, { ...T(0.3), cap: 'u', id: m.id() }).pop();                   // стальные стержни, за них и держат
}
// ── ВЕНЕЦ ── красный — чашей, из него белый — луковицей. На берегу — двумя кусками по сторонам: целиком не влез в тридцать тонн; в воде — на голове
const RED_CROWN = [[24, 68], [24.6, 72], [26.5, 90], [28, 99], [24.5, 99], [22, 92]], WHITE_CROWN = [[23, 88], [22.5, 98], [20, 112], [14, 124], [9.5, 130], [9, 134], [11, 139], [9, 143.5], [0, 146]];
export const PARTS = { RED: [95, 16], WHITE: [-100, 78] };
function crown(m, G, soot) {
  const k = soot ? 0.5 : 1; { const [x, z] = PARTS.RED, y = Math.min(G(x - 18, z), G(x + 18, z), G(x, z - 18), G(x, z + 18)) + 1.5; m.push().move(x, y - 68, z).lathe(RED_CROWN, 22, { ...T(0.56 * k, { id: m.id() }), smooth: true, sz: 0.86 }); m.poly(m.ring(22, 92.2, 22, 22 * 0.86), T(0.84 * k, { id: m.id() })); m.pop(); }
  { const [x, z] = PARTS.WHITE, y = G(x, z) + 17; m.push().move(x, y, z).rotY(0.5).rotZ(Math.PI / 2 - 0.1).move(0, -112, 0).lathe(WHITE_CROWN, 20, { ...T(0.97 * k, { id: m.id() }), smooth: true, sz: 0.86 }); m.poly(m.ring(20, 88, 23, 23 * 0.86).reverse(), T(0.6 * k, { id: m.id() })); m.pop(); }
}
// кусок ноги: прежний край — скала, свежие — распил; строку наёмников пила прошла насквозь
const SHIN = { AT: [47, -62], TURN: Math.PI - 0.4, W: 20, H: 27, D: 10 };
function shin(m, G, soot) {
  const { W, H, D } = SHIN, k = soot ? 0.5 : 1, y0 = G(...SHIN.AT) + 2.6; m.push().move(SHIN.AT[0], y0, SHIN.AT[1]).rotY(SHIN.TURN); const Z = x => D + 2.6 * Math.cos(x / W * 1.35), n = 12, f = T(0.9 * k, { id: m.id() });
  for (let i = 0; i < n; i++) { const a = mix(-W, W, i / n), b = mix(-W, W, (i + 1) / n); m.quad([a, 0, Z(a)], [b, 0, Z(b)], [b, H, Z(b)], [a, H, Z(a)], f); } const q = t => T(t * k, { id: m.id() }); m.quad([-W, 0, -D], [-W, 0, Z(W)], [-W, H, Z(W)], [-W, H, -D], q(0.6)); m.quad([W, 0, Z(W)], [W, 0, -D], [W, H, -D], [W, H, Z(W)], q(0.5)); m.quad([W, 0, -D], [-W, 0, -D], [-W, H, -D], [W, H, -D], q(0.62));
  { const o = q(0.95); for (let i = 0; i < n; i++) { const a = mix(-W, W, i / n), b = mix(-W, W, (i + 1) / n); m.quad([a, H, Z(a)], [b, H, Z(b)], [b, H, -D], [a, H, -D], o); } }
  const arcs = (x, y, q) => [-1, 1].map(s => Array.from({ length: 6 }, (_, i) => [x + s * Math.sin(i / 5 * Math.PI) * q, y + Math.cos(i / 5 * Math.PI) * q]).flat()), F = { Ρ: ATTIC.Ρ, Ε: ATTIC.Ε, Λ: ATTIC.Λ, Σ: ATTIC.Σ, Ο: arcs(2, 2.8, 2), Ϙ: [...arcs(1.9, 4.1, 1.9), [1.9, 2.3, 1.9, -0.3]] }, at = (u, v, d) => [u, v, Z(u) + d]; at.fine = 3;
  for (const [s, y, x, fit, seed] of [['ΙΠΕΛΕϘΟΣ', 15.4, -W - 0.4, 38, 43], ['ΟΥΔΑΜΟ', 6.6, -W + 4.4, 30, 44]]) { const d = { h: 6, x, y, fit, seed, forms: F, dance: 0.9, size: 0.1, gap: 1.35, pen: 'finger' }, id = m.id(); write(m, at, s, { ...NIGHT, id }, { ...d, w: 0.27, x: x + 0.4, y: y - 0.4, n: 0.15 }); write(m, at, s, { ...BONE, id }, { ...d, w: 0.14, n: 0.3 }); }
  m.pop();
}
// ── КРАН ── мачта и стрела решёткой, оттяжки; крюк над самой плитой
const BOOM = { FOOT: [56, -30], TIP: [0, 128, -1], MAST: 104 };
function lattice(m, a, b, w, n, o) {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = -Math.asin(d[1] / l), W = u => w * Math.min(1, 0.3 + 4 * Math.min(u, 1 - u)), at = (u, s, q) => [s * W(u), q * W(u), u * l]; m.push().move(...a).rotY(yaw).rotX(pitch);
  for (const s of [-1, 1]) for (const q of [-1, 1]) m.tube([at(0, s, q), at(0.17, s, q), at(0.83, s, q), at(1, s, q)], 0.5, 4, o); for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, f = i % 2 ? 1 : -1; for (const s of [-1, 1]) { m.tube([at(u, s, f), at(v, s, -f)], 0.3, 3, o); m.tube([at(u, f, s), at(v, -f, s)], 0.3, 3, o); } } m.pop();
}
export function buildCrane(m, g) {
  m.push().rotY(FACE.TURN); const G = land(g), [x, z] = BOOM.FOOT, y = G(x, z), iron = T(0.34, { id: m.id() }), rope = T(0.4, { id: m.id() }), top = [x + 3, y + BOOM.MAST, z - 4]; lattice(m, [x + 3, y - 3, z - 4], top, 2.4, 9, iron); lattice(m, [x, y + 3, z], BOOM.TIP, 3, 13, iron); m.push().move(x + 1.5, y, z - 2).box(-7, -4, -8, 7, 2.4, 8, T(0.5)).pop();
  m.tube([top, [BOOM.TIP[0] + 1, BOOM.TIP[1] + 1, BOOM.TIP[2]]], 0.3, 3, rope); for (const [u, v] of [[108, -62], [86, -92], [112, -8]]) { m.tube([top, [u, G(u, v) + 0.6, v]], 0.3, 3, rope); m.push().move(u, G(u, v), v).box(-2.6, -2, -2.6, 2.6, 1.8, 2.6, T(0.46)).pop(); } m.push().move(...BOOM.TIP).rotZ(Math.PI / 2).lathe([[3.1, -0.9], [2.5, -0.3], [2.5, 0.3], [3.1, 0.9]], 12, { ...T(0.5), cap: 'ud', id: m.id() }).pop(); m.pop(); return m;
}
// трос, крюк и стропы — живое: ветер его чуть водит, и он поскрипывает
const CREAK = [0.8, b => b.rub(1, [[372, 0.7, 0.022], [905, 1, 0.016], [1740, 0.5, 0.01]], u => 24 + 20 * Math.sin(Math.PI * u), 0.6)], LAP = [0.9, b => b.drops(1, 8, 220, 820, 0.7).hiss(0.22, 180, 1200, 0.7, 0, 0.4, 1.4, 12)];
export function liveCable(m, tk, E, g, mem = {}) {
  if (Math.hypot(E.x, E.z) > 1300) return; const t = tk / 60; if (!E.paper && !E.seam && (E.wind || 0) > 0.12 && t > (mem.creak ?? t + 2)) sound(E, 'трос', CREAK, ...out(0, 0), { R: 190, lv: 0.022, rate: 0.85 + 0.3 * roll(Math.floor(t), 3) }); if (!(t < mem.creak)) mem.creak = t + 6 + 7 * roll(Math.floor(t), 4); const base = land(g)(0, 0) + FACE.LIFT, sw = (E.calm ? 0.2 : 0.7) * (0.4 + (E.wind || 0)) * Math.sin(t * 0.8), o = T(0.5, { id: 91 }), H = [sw * 0.5, base + FACE.Y1 + 21, -1 + sw * 0.3]; m.push().rotY(FACE.TURN);
  m.tube([BOOM.TIP, [sw, mix(BOOM.TIP[1], H[1], 0.5), -1], [H[0], H[1] + 4, H[2]]], 0.36, 4, o); m.push().move(...H).box(-2.1, 0, -1.3, 2.1, 5, 1.3, T(0.3, { id: 92 })); m.tube([[0, 0.4, 0], [0, -2, 0], [1.9, -3.6, 0], [1, -5.6, 0], [-1.3, -5.2, 0], [-1.9, -3.8, 0]], u => 0.85 - 0.45 * u, 6, T(0.26, { id: 93 })); m.pop();
  for (const x of [-20, 20]) for (const z of [-6, 5]) m.tube([[H[0] - 0.2, H[1] - 4.8, H[2]], [x, base + FACE.Y1 + 4.2, z]], 0.3, 3, o); m.pop();
}
// ── ДЕРЕВО ── шпалы под плитой и под ногой, подпоры с затылка, двуручная пила
export function buildProps(m, g) {
  m.push().rotY(FACE.TURN); const G = land(g), y0 = G(0, 0), oak = t => T(t, { id: m.id() }), { X, D, LIFT } = FACE;
  for (const z of [-9, 4, 16]) { const y = y0 + LIFT + FACE.Y0; m.box(-X - 4, Math.min(G(-X, z), G(X, z)) - 2, z - 2.6, X + 4, y - 0.05, z + 2.6, oak(0.44 + 0.2 * roll(z, 2))); } for (const [x, u, h] of [[-27, -33, 50], [27, 35, 48]]) { const z = -D - 31, gy = G(u, z); beam(m, [u, gy - 0.6, z], [x, y0 + LIFT + h, -D + 0.4], 1.6, oak(0.5 + 0.16 * roll(x, 4))); m.push().move(u, gy, z - 2.6).rotX(-0.3).box(-5, -2, -1, 5, 3, 1, oak(0.4)).pop(); m.box(x - 5, y0 + LIFT + h - 3, -D - 1.2, x + 5, y0 + LIFT + h + 3, -D - 0.05, { ...oak(0.58), skip: 'f' }); }
  { const [x, z] = SHIN.AT; for (const s of [-1, 1]) { m.push().move(x, G(x, z), z).rotY(SHIN.TURN); m.box(s * 13 - 2.4, -4, -11, s * 13 + 2.4, 2.5, 13, oak(0.5)); m.pop(); } }
  // пила прислонена к куску ноги: полотно в два роста, зубья, ручки стоймя
  { const [x, z] = SHIN.AT; m.push().move(x, G(x, z) + 1.4, z).rotY(SHIN.TURN).move(0, 0, 15.6).rotX(-0.1); const o = T(0.9, { id: m.id() }), L = 24; for (let i = 0; i < 24; i++) { const a = mix(-L, L, i / 24), b = mix(-L, L, (i + 1) / 24), h = u => 2.6 + 1.5 * (1 - (u / L) ** 2); const P = [[a, 0, 0], [(a + b) / 2, -0.9, 0], [b, 0, 0], [b, h(b), 0], [a, h(a), 0]]; m.poly(P, o); m.poly(P.slice().reverse(), o); } for (const s of [-1, 1]) m.tube([[s * L, -0.6, 0], [s * L, 6, 0]], 0.8, 6, { ...oak(0.4), cap: true }); m.pop(); }
  m.pop(); return m;
}

// ── ВОДА ── выемка между двух склонов: по кромке берег, а в нём — второй мир вверх ногами. SHORE — урез, восемь углов, выпуклый; RIM — край выемки в земле (он же проём, main.js holes)
export const POOL = { Y: -3.2, SHORE: [[-28, 39], [28, 39], [34, 57], [30, 84], [17, 104], [-15, 106], [-30, 88], [-34, 58]], EDGE: 7.5 };
const mid = POOL.SHORE.reduce((a, p) => [a[0] + p[0] / 8, a[1] + p[1] / 8], [0, 0]), grow = e => POOL.SHORE.map(([x, z]) => { const dx = x - mid[0], dz = z - mid[1], l = Math.hypot(dx, dz); return [x + dx / l * e, z + dz / l * e]; });
export const RIM = grow(POOL.EDGE); const around = (P, k) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return Array.from({ length: k }, (_, j) => [mix(a[0], b[0], j / k), mix(a[1], b[1], j / k)]); });
// урез — не восьмиугольник: углы скруглены, вода подъедает берег где глубже, где мельче; край выемки на земле — прямой, как проём
const CUT = 6, lap2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)], rimAt = (e, q) => { const P = grow(e), i = Math.floor(q / CUT), t = (q % CUT) / CUT, b = P[i], a = lap2(P[(i + 7) % 8], b, 0.5), c = lap2(b, P[(i + 1) % 8], 0.5); return t < 0.5 ? lap2(a, b, 2 * t) : lap2(b, c, 2 * t - 1); };
export const BAY = Array.from({ length: 8 * CUT }, (_, q) => { const P = POOL.SHORE, i = Math.floor(q / CUT), t = (q % CUT) / CUT, b = P[i], a = lap2(P[(i + 7) % 8], b, 0.5), c = lap2(b, P[(i + 1) % 8], 0.5), x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1], e = 0.022 + 0.022 * Math.sin(q * 0.79 + 1) + 0.014 * Math.sin(q * 1.96 + 2); return [mix(x, mid[0], e), mix(z, mid[1], e)]; });
function banks(m, G) {
  const n = BAY.length, A = Array.from({ length: n }, (_, q) => rimAt(POOL.EDGE + 1.6, q)), B = BAY.map((p, q) => lap2(p, A[q], 0.42 + 0.16 * (roll(q, 9) - 0.5))), y = POOL.Y, o = T(0.62, { code: C.GROUND, id: m.id() }), o2 = T(0.36, { code: C.GROUND, id: m.id() });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = A[i], b = A[j], c = B[i], d = B[j], e = BAY[i], f = BAY[j], hi = p => [p[0], G(...p) + 0.25, p[1]], md = (p, q, k) => [q[0], mix(y, G(...p), 0.42) + 1.2 * (roll(k, 7) - 0.5), q[1]], lo = p => [p[0], y - 0.5, p[1]]; m.quad(hi(a), hi(b), md(b, d, j), md(a, c, i), o); m.quad(md(a, c, i), md(b, d, j), lo(f), lo(e), o2); }
}
export function buildFace(m, g, o = {}) { const G = land(g); m.push().rotY(FACE.TURN); m.push().move(0, G(0, 0) + FACE.LIFT, 0); slab(m, o.hot); m.pop(); shin(m, G, o.hot); crown(m, G, o.hot); banks(m, G); m.pop(); return m; }

// ── В ВОДЕ ── он же, как сидел: лицо без распила, уши, платок в полоску, кобра, двойной венец. Собран раз; каждый кадр встаёт на голову
let HEAD = null;
export function head() {
  if (HEAD) return HEAD; const m = HEAD = new Mesh(), ink = (t, id) => T(t, { id }); sculpt(m, { x1: 31, y0: -4, y1: 54, nx: 24, ny: 26, alive: true, ink });
  side(m, 1e9, -6, 61, ink);
  // лента, темя, кобра
  m.loft([[54, 31.5, 23], [60, 31.8, 22.5], [66, 29.5, 20], [71, 23, 15]].map(([y, a, b]) => Array.from({ length: 21 }, (_, i) => { const u = mix(-1.62, 1.62, i / 20); return [Math.sin(u) * a, y, Math.cos(u) * b + 1]; })), { ...T(0.9, { id: 63 }), open: true });
  for (let i = -5; i <= 5; i++) { const u = i * 0.27, w = 0.07; m.loft([[57.4, 32, 23.4], [66, 29.9, 20.6], [70, 24, 15.8]].map(([y, a, b]) => [u - w, u + w].map(v => [Math.sin(v) * a, y, Math.cos(v) * b + 1])), { ...NIGHT, id: 64, open: true }); }
  m.sweep([[0, 54, 24], [0, 58, 28.5], [0, 63, 27.5], [0, 68, 29.5], [0, 73, 31], [0, 75.4, 33.6]], (u, a) => [u < 0.25 ? 1.8 : u < 0.8 ? 1.8 + 3.4 * Math.sin((u - 0.25) / 0.55 * Math.PI) : 1.7, 1.3], 8, { ...T(0.95, { id: 65 }), fine: 2, cap: 'ab' });
  m.lathe(RED_CROWN, 22, { ...T(0.5, { id: 66 }), smooth: true, sz: 0.86 }); m.lathe(WHITE_CROWN, 20, { ...T(0.98, { id: 67 }), smooth: true, sz: 0.86 });
  return m;
}
// насколько улеглась вода: 0 — рябь, 1 — зеркало. Идёшь — берег сыплется и рябит; встал — за несколько секунд стихает
export const S = { k: 0, t: null }; export const settle = (k, still, dt) => cl(k + (still > 0.6 ? dt / 5.5 : -dt / 1.1));
const sunOf = ph => { const q = shadowAt(ph), l = Math.hypot(q.dx, 1, q.dy), s = skyAt(ph); return { d: [-q.dx / l, 1 / l, -q.dy / l], amb: s.sun ? 0.34 : 0.1, k: s.sun ? 0.95 : 0.4 }; };
// отражение: y над водой → столько же под ней; рябь сдвигает строки вбок, а пока вода не улеглась, часть строк пропадает вовсе. Свет на нём — тот же, что на лице: считаем сами, под водой солнца нет.
// Поднято к поверхности: каждая точка подвинута по своему лучу от глаза. Глазу это всё равно, ближнее по-прежнему закрывает дальнее, а всё отражение помещается в чашу, что вырезана в земле. Держать его на настоящей глубине нельзя:
// под землёй висят края земляных сеток (terrain.js, юбка), и сквозь выемку они видны. Класть плашмя тоже: штрих ложится по высоте (render.js strokes), и на тонком слое его почти нет
const BOWL = 80, WALL = RIM.map((a, i) => { const b = RIM[(i + 1) % RIM.length], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z), s = Math.sign(x * (a[0] - mid[0]) + z * (a[1] - mid[1])); return [x / l * s, z / l * s, (x * a[0] + z * a[1]) / l * s]; });
const room = (x, z, u, w) => { let r = 1e9; for (const [a, b, c] of WALL) { const k = a * u + b * w; if (k > 1e-4) r = Math.min(r, (c - a * x - b * z) / k); } return Math.max(0.05, r - 0.3); };                       // сколько от точки до стенки чаши по ходу взгляда
// доля пути от глаза до точки T, где её нарисовать; W — высота воды. Мелкое уходит вглубь на треть, глубокое упирается в стенку и не проходит её
export function lift(eye, T, W) { const x = T[0] - eye[0], z = T[2] - eye[2], l = Math.max(0.5, Math.hypot(x, z)), s = cl((eye[1] - W) / Math.max(1e-3, eye[1] - T[1])), r = room(eye[0] + x * s, eye[2] + z * s, x / l, z / l); return s + r * (1 - Math.exp(-0.3 * (1 - s) * l / r)) / l; }
export function reflect(m, base, t, k, ph, eye) {
  const B = head(), P = B.p, N = B.n, A = B.a, I = B.i, W = POOL.Y - base, M = m.M, at = m.p.length / 3, n = P.length / 3, amp = mix(3.4, 0.34, smooth(k)), L = sunOf(ph), [sx, sz] = into(L.d[0], L.d[2]), sy = L.d[1];
  for (let i = 0; i < n; i++) { let z = P[i * 3 + 2]; const x = P[i * 3], y = P[i * 3 + 1], h = y - W, a = amp * (0.3 + 0.013 * h), dx = a * (Math.sin(h * 0.36 - t * 1.7) + 0.55 * Math.sin(h * 0.93 + t * 2.6 + x * 0.06)), nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], code = A[i * 4 + 1], lum = code ? 0 : A[i * 4] * (L.amb + L.k * Math.max(0, nx * sx + ny * sy * 0.5 + nz * sz) + 0.12);
    let X = x + dx, Y = W - h + 0.4 * a * Math.sin(h * 0.5 - t * 2.1);
    { const q = lift(eye, [X, Y, z], W); X = eye[0] + (X - eye[0]) * q; Y = eye[1] + (Y - eye[1]) * q; z = eye[2] + (z - eye[2]) * q; }
    m.p.push(M[0] * X + M[3] * Y + M[6] * z + M[9], M[1] * X + M[4] * Y + M[7] * z + M[10], M[2] * X + M[5] * Y + M[8] * z + M[11]); m.n.push(M[0] * nx + M[3] * ny + M[6] * nz, M[1] * nx + M[4] * ny + M[7] * nz, M[2] * nx + M[5] * ny + M[8] * nz); m.a.push(0, code, A[i * 4 + 2], lum); m.q.push(0, 0, 0, 0); }
  const row = Math.floor(t * 2.4), gone = h => roll(Math.floor(h / 2.6), row) > 0.25 + 1.1 * k; for (let i = 0; i < I.length; i += 3) { const h = P[I[i] * 3 + 1] - W; if (h < 0.4 || (k < 0.75 && gone(h))) continue; m.i.push(at + I[i], at + I[i + 2], at + I[i + 1]); }
}
export function water(m, tk, calm, g, E) {
  const D = Math.hypot(E.x, E.z); if (D > 900) return; const G = land(g), t = tk / 60 * (calm ? 0.5 : 1), dt = S.t === null ? 0 : cl(tk / 60 - S.t, 0, 0.2), y = POOL.Y; S.t = tk / 60; S.k = Math.min(settle(S.k, E.still || 0, dt), 1 - cl(AIR.rain * 1.4));      // в дождь не уляжется
  m.push().rotY(FACE.TURN);
  if (D < 170 && !E.paper && !E.seam && !(tk / 60 < S.lap)) { const n = Math.floor(tk / 60); if (S.lap !== undefined) sound(E, 'плеск', LAP, ...out(...mid), { R: 150, lv: 0.026 * (1 - 0.7 * S.k), rate: 0.85 + 0.3 * roll(n, 31) }); S.lap = n + 1.6 + 2.6 * roll(n, 32) + 3 * S.k; }
  // чаша: стенки по краю выемки и дно, чёрные
  { const o = { ...NIGHT, id: 240 }, n = RIM.length, lo = y - BOWL, hi = y - 0.4; for (let i = 0; i < n; i++) { const a = RIM[i], b = RIM[(i + 1) % n]; m.quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], o); m.quad([b[0], lo, b[1]], [a[0], lo, a[1]], [a[0], hi, a[1]], [b[0], hi, b[1]], o); m.tri([mid[0], lo, mid[1]], [b[0], lo, b[1]], [a[0], lo, a[1]], o); m.tri([mid[0], lo, mid[1]], [a[0], lo, a[1]], [b[0], lo, b[1]], o); } }
  { const [ex, ez] = into(E.x, E.z), base = G(0, 0) + FACE.LIFT; if (ez > 12 && E.y > y + 4) { m.push().move(0, base, 0); reflect(m, base, t, S.k, E.phase ?? 0.3, [ex, E.y - base, ez]); m.pop(); } }                    // со спины в воде его не видно
  // урез и блики: короткие черты, лежат по ветру; чем тише, тем их меньше
  const W = BAY, o = { ...BONE, id: 241 }; for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length], q = ([x, z], e) => [mix(x, mid[0], e), y + 0.04, mix(z, mid[1], e)]; m.quad(q(a, 0.002), q(b, 0.002), q(b, 0.017), q(a, 0.017), o); }
  for (let i = 0; i < 26; i++) { const c = t / (2.6 + 2 * roll(i, 21)) + roll(i, 22), u = c - Math.floor(c), no = Math.floor(c) * 31 + i; if (roll(no, 23) < 0.25 + 0.6 * S.k) continue; const z = mix(44, 100, roll(no, 25)), half = 28 - Math.max(0, z - 80) * 0.6, l = (2 + 5 * roll(no, 26)) * Math.sin(Math.PI * u), x = mix(-half, half, roll(no, 24)), w = 0.1 + 0.0016 * D; m.quad([x - l, y + 0.06, z + w], [x + l, y + 0.06, z + w], [x + l, y + 0.06, z - w], [x - l, y + 0.06, z - w], o); }
  m.pop();
}

// ── УПОРЫ ── плита, кусок ноги, основание крана — камень; вода — по кромке выемки: в неё не войти, а к самому краю подойти можно
const ring2 = (L, r) => L.map(([x, z]) => [...out(x, z).map(v => +v.toFixed(1)), r]), FEET = [...ring2([[-31, 0], [-16, 0], [0, 0], [16, 0], [31, 0], [-20, 14], [-7, 18], [7, 18], [20, 14]], 16), ...ring2([PARTS.RED], 31), ...ring2([[PARTS.WHITE[0] - 16, PARTS.WHITE[1] + 8], PARTS.WHITE, [PARTS.WHITE[0] + 16, PARTS.WHITE[1] - 8]], 25), ...ring2([[39.2, -65.3], [47, -62], [54.8, -58.7]], 18.5), ...ring2([[57, -32]], 11), ...ring2(around(grow(-1), 3), 9.6), ...ring2([[0, 52], [0, 68], [0, 84]], 24)];
const LEGS = ring2([[-33, -44], [-31, -32], [-28.5, -21], [35, -44], [32, -32], [28.5, -21]], 5);
export const ROWS = [
  ['path_face', FACE.AT, { stone: true }, buildFace, 1, [0, 0], FEET, [-60, 70, -50, 118], { view: [120, 8], holes: [['p', ...RIM.map(p => out(...p))]], glow: { build: water, every: d => (d < 420 ? 0 : d < 900 ? 6 : 90) } }],
  ['path_face_crane', FACE.AT, { stone: true, of: 'path_face' }, buildCrane, 1, [0, 0], [], null, { live: liveCable }],
  ['path_face_props', FACE.AT, { of: 'path_face' }, buildProps, 1, [0, 0], LEGS, null, {}],
];
export const KEYS = [];
