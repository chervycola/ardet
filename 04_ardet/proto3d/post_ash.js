// ═══════════════════════════════════════
// ПИСЬМО 9 · СГОРЕВШИЙ ЛИСТ (из кольца огня — в кольцо наших дней). Писать его поздно, подписывать нечем.
//   Из стены огня поднимаются искры и гаснут; одна не гаснет, растёт — и это горящий лист. Тлеющая кромка ползёт от краёв к середине, пока он летит над головой;
//   к земле от него остаётся чёрная чешуя. На сожжённой бумаге печать и правда видна: краска не сгорает, а серебрится. От строк — обломки: письмо обрывается там, где догорело на глазах.
//   Последний огонёк доползает по краю уже на земле. Прочитал — отламывается уголок.
// У каждой точки листа свой срок (b) — когда до неё дойдёт огонь; fireAt(t) — где он сейчас. Лист режется по этим линиям заново каждый кадр: бумага, тление, уголь, дыры. Памяти нет — одни числа.
// Просто лист: ни имён, ни дат, и мест памяти рядом нет.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TAU, cl, mix, smooth, ease, part, roll } from './postkit.js';

const PAPER = { tone: 1, code: C.BONE, emis: 0 }, CHAR = { tone: 0, code: C.NIGHT, emis: 0 }, GLOW = { tone: 1, code: C.CANDLE, emis: 2 }, UP = [0, 1, 0], DOTS = 487;     // DOTS — точек кадра на единицу с одной единицы
const ash = (k, id) => ({ tone: 0, code: C.GROUND, emis: k, id });                          // пепел и дым — точками кости по черноте, без контура
export const LAND = 10, OUT = 12.6;                                                         // лёг; догорел последний огонёк
export const HW = 1.5, HH = 2.1; const NU = 15, NV = 21;                                     // полширины, полвысоты листа (3 × 4,2); клеток

// ── лист: что в точке не меняется ──
const noise = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a, b) => roll(a + b * 37, k); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
const LAST = [0.25, -0.35], BITES = [[-1.62, -1.3, 0.95], [1.72, 0.35, 0.66], [-0.55, 2.3, 0.62], [-0.62, 0.62, 0.3], [0.62, -1.12, 0.24]];      // где догорает последним; крупно выеденное: [u, v, радиус]
const raw = (u, v) => 0.86 * Math.min(HW - Math.abs(u), HH - Math.abs(v)) / HW - 0.3 * Math.hypot(u - LAST[0], v - LAST[1]) / HH + 0.36 * noise(u * 1.5 + 3, v * 1.5 + 8, 1) + 0.12 * noise(u * 4.1, v * 4.1 + 5, 2);
let LO = 1e9, HI = -1e9; for (let j = 0; j <= 60; j++) for (let i = 0; i <= 44; i++) { const b = raw(mix(-HW, HW, i / 44), mix(-HH, HH, j / 60)); LO = Math.min(LO, b); HI = Math.max(HI, b); }
const spot = (u, v) => ({ u, v, b: (raw(u, v) - LO) / (HI - LO), rim: Math.min(HW - Math.abs(u), HH - Math.abs(v)), loss: 0.05 + 0.5 * noise(u * 1.9 + 9, v * 1.9 + 2, 3) ** 2, hole: 0.72 * noise(u * 1.7 + 4, v * 1.7 + 6, 5) + 0.28 * noise(u * 5 + 1, v * 5, 9),
  bite: Math.min(...BITES.map(([a, b, r]) => Math.hypot(u - a, v - b) - r * (0.86 + 0.28 * noise(u * 3, v * 3, 6)))), c: u / HW + v / HH - 1.14 + 0.1 * Math.sin(u * 9) + 0.07 * Math.sin(v * 13), w: noise(u * 0.9 + 2, v * 0.9, 7) });      // c больше нуля — уголок, что отломится
const NET = Array.from({ length: (NU + 1) * (NV + 1) }, (_, k) => spot(mix(-HW, HW, (k % (NU + 1)) / NU), mix(-HH, HH, Math.floor(k / (NU + 1)) / NV)));
// сколько листа осталось вокруг точки: меньше нуля — дыра или обкрошенный край. Крошится только то, что уже сгорело
const left = (q, f) => { const g = smooth((f - q.b) / 0.32); return Math.min(q.rim - q.loss * g + 0.02 * (1 - g), q.bite + 0.9 * (1 - g), (mix(1.05, 0.7, g) - q.hole) / 1.9); };

// ── по секундам ── гладкая линия через отметки [секунда, …]
const along = (K, t, c = 1) => { if (t <= K[0][0]) return K[0][c]; const n = K.length; if (t >= K[n - 1][0]) return K[n - 1][c]; let i = 0; while (t > K[i + 1][0]) i++; const s = j => (j <= 0 ? (K[1][c] - K[0][c]) / (K[1][0] - K[0][0]) : j >= n - 1 ? 0 : (K[j + 1][c] - K[j - 1][c]) / (K[j + 1][0] - K[j - 1][0])), h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][c] + (u3 - 2 * u2 + u) * h * s(i) + (3 * u2 - 2 * u3) * K[i + 1][c] + (u3 - u2) * h * s(i + 1); };
const FIRE = [[0, 0.06], [3, 0.13], [5, 0.26], [6.4, 0.42], [7.6, 0.58], [8.8, 0.77], [LAND, 0.94], [11.3, 1.06]];
export const fireAt = t => along(FIRE, t);
// дорога: поднимается из стены огня, летит на странника, проходит над ним и ложится у него за спиной: [секунда, x, y, z]
const WAY = [[0, -70, 20, 800], [1.3, -64, 76, 690], [2.7, -46, 138, 505], [4, -22, 122, 312], [5.2, 0, 80, 174], [6.2, 8, 51, 104], [7.2, 7, 37, 62], [8.2, 1, 25, 27], [9.2, -2, 8, 5], [LAND, 0, 0, 0]];
export function placeOf(t, calm = false) {
  if (t >= LAND) return [0, 0, 0]; const k = Math.min(1, (LAND - t) / 1.6), s = calm ? 0.4 : 1;
  return [along(WAY, t, 1) + s * k * 6 * Math.sin(t * 2.1), along(WAY, t, 2) + s * k * 3.2 * Math.sin(t * 4.2 + 0.6), along(WAY, t, 3) + s * k * 3 * Math.sin(t * 1.7 + 2)];
}
// лист в пространстве: at(точка, на сколько над ним, сдвиг обломка) → [x, y, z]. Летит — строками к тому, над кем пройдёт, и качается; лежит — по земле, волнистый, края кверху
function sheetAt(Q) {
  const t = Q.t, s = Q.calm ? 0.45 : 1, air = smooth((LAND - t) / 1.4), low = 1 - air, P = placeOf(t, Q.calm), f = fireAt(t), a = (Math.atan2(P[2] - 64, Math.max(9, P[1] - 21)) * mix(0.12, 1, smooth((9.4 - t) / 2.6)) + 0.4 * s * Math.sin(t * 2.3)) * air, r = 0.4 * s * Math.sin(t * 1.9 + 1) * air, y = 0.35 + 0.5 * Math.sin(t * 0.7) * air;
  const ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(r), sr = Math.sin(r), cy = Math.cos(y), sy = Math.sin(y), breeze = 0.05 * (Q.calm ? 0.25 : 0.3 + Math.max(0, Math.sin(t * 1.1)) ** 2) * (0.5 + (Q.wind ?? 0.3)) * low, flap = 0.3 * s * Math.sin(t * 3.1) * air;
  const bend = q => { const g = smooth((f - q.b) / 0.4), e = 1 - cl(q.rim / 0.85); return g * (0.2 * Math.sin(2.3 * q.u + 1.2 * q.v) * Math.cos(1.9 * q.v - 0.4) + (0.3 + 0.75 * q.w) * e * e) + flap * (q.v * q.v / 4.4 - 0.4) + breeze * e * (Math.sin(t * 11 + q.u * 4) + Math.sin(t * 7.3 + q.v * 3)); };
  const at = (q, o = 0, move = null) => { let x = q.u, z = -q.v, h = bend(q) + o + 0.2 * low; if (move) [x, h, z] = move(x, h, z); const X = x * cr - h * sr, H = x * sr + h * cr, Y = H * ca - z * sa, Z = z * ca + H * sa, wx = P[0] + X * cy + Z * sy, wz = P[2] - X * sy + Z * cy; return [wx, P[1] + Math.max(Y, 0.04 - 4 * air) + (low > 0 ? Q.ground(wx, wz) * low : 0), wz]; };
  return { t, P, f, air, at, face: [cr * sa * sy - sr * cy, cr * ca, sr * sy + cr * sa * cy] };      // face — куда смотрит верхняя сторона
}

// ── резать ── вершина: [x, y, z, b, e, c]; оставить ту сторону, где k-е число больше w (side 1) или меньше (−1)
const cut = (P, k, w, side) => { const O = [], n = P.length; for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n], a = (A[k] - w) * side, b = (B[k] - w) * side; if (a >= 0) O.push(A); if ((a >= 0) !== (b >= 0)) { const u = a / (a - b); O.push(A.map((v, j) => v + (B[j] - v) * u)); } } return O; };
const lay = (m, P, a) => { if (P.length < 3) return; const b = m.p.length / 3; for (const q of P) m.vert(m.V(q[0], q[1], q[2]), UP, a); for (let i = 1; i < P.length - 1; i++) m.i.push(b, b + i, b + i + 1); };
const span = (P, k) => { let lo = Infinity, hi = -Infinity; for (const q of P) { if (q[k] < lo) lo = q[k]; if (q[k] > hi) hi = q[k]; } return [lo, hi]; };
// piece: null — лист целиком; false — без уголка; true — один уголок (move — куда он отъехал). band — толщина тления в долях срока
function leaf(m, S, band, id, piece, move, night) {
  const f = S.f, W = NU + 1, line = f + band, edge = line + 0.035, grey = night ? 0 : 0.055 * (1 - S.air), V = NET.map(q => (piece && q.c < -0.7 ? null : [...S.at(q, 0, move), q.b, left(q, f), q.c])), char = m.st8({ ...CHAR, id }), glow = m.st8({ ...GLOW, id }), paper = m.st8({ ...PAPER, id }), silver = m.st8(ash(0.42, id));
  // уголь; у самого края — пепел (днём; ночью край держит контур)
  const burnt = P => { if (P.length < 3) return; if (grey > 0.01 && span(P, 4)[0] < grey) { lay(m, cut(P, 4, grey, -1), silver); P = cut(P, 4, grey, 1); } lay(m, P, char); };
  const put = P => { if (P.length < 3) return; const [lo, hi] = span(P, 3); if (hi <= f) return burnt(P); if (lo >= edge) return lay(m, P, paper); burnt(cut(P, 3, f, -1)); const R = cut(P, 3, f, 1), O = cut(R, 3, line, 1); lay(m, cut(R, 3, line, -1), glow); lay(m, cut(O, 3, edge, -1), char); lay(m, cut(O, 3, edge, 1), paper); };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const q = [V[j * W + i], V[j * W + i + 1], V[(j + 1) * W + i + 1], V[(j + 1) * W + i]]; if (q.some(v => !v)) continue; const [lo, hi] = span(q, 4); if (hi < 0) continue;
    if (lo >= 0 && piece === null) { put(q); continue; }
    for (const T of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { let P = piece === null ? T : cut(T, 5, 0, piece ? 1 : -1); if (lo < 0) P = cut(P, 4, 0, 1); put(P); }
  }
}

// ── строки ── мелкими шагами: каждая доля строки знает свой срок. На бумаге — чёрные; на угле — серебром, и не все
const INKS = []; { let k = 0; [0.5, 1.2, 1.15, 0.7, 1.2, 1.1, 1.2, 0.2, 1.1, 1.2, 0.1].forEach((end, j) => { const v = 1.72 - j * 0.335; let u = j === 1 || j === 8 ? -0.85 : -1.2; while (u < end) { const w = 0.22 + 0.5 * roll(k++, 21); for (let a = u; a < Math.min(u + w, end) - 0.03; a += 0.11) { const b = Math.min(a + 0.11, u + w, end); INKS.push({ ...spot((a + b) / 2, v), a: a + 0.012, z: b - 0.012, up: 0.55 + 0.9 * roll(k, a * 7), lost: noise(a * 2.6 + 11, v * 2.6, 8) > 0.6 }); } u += w + 0.13; } }); }
function lines(m, S, band, id, e, side, piece, move) {
  if (e < 5) return; const f = S.f, ink = m.st8({ ...CHAR, id }), silver = m.st8({ ...PAPER, id }), h = cl(0.95 / e, 0.045, 0.1), gap = e > 27 ? 0 : 0.013;
  for (const q of INKS) {
    if (left(q, f) < 0.07 || (piece !== null && (q.c > 0) !== piece)) continue; const burnt = q.b < f - 0.02; if (burnt ? q.lost : q.b < f + band + 0.05) continue;
    lay(m, [[q.a - gap, -h], [q.z + gap, -h], [q.z + gap, h * (gap ? 1 : q.up)], [q.a - gap, h * (gap ? 1 : q.up)]].map(([u, d]) => S.at({ ...q, u, v: q.v + d }, 0.03 * side, move)), burnt ? silver : ink);
  }
}

// ── огонёк, дым, искры ──
// последний огонёк ползёт по краю чешуи, когда середина уже догорела
const EDGE = Array.from({ length: 41 }, (_, k) => { const s = 1.4 + 4.8 * k / 40, low = s < 2 * HW, n = low ? [0, 1] : [-1, 0]; let u = low ? s - HW : HW, v = low ? -HH : s - 2 * HW - HH, q = spot(u, v); for (let i = 0; i < 40 && left(q, 1.06) < 0.03; i++) q = spot(u += n[0] * 0.05, v += n[1] * 0.05); return { ...q, n }; });
export const crawl = t => (t < LAND - 0.6 || t > OUT ? null : { u: part(t, LAND - 0.6, OUT), k: 1 - smooth((t - OUT + 0.9) / 0.9) });
function ember(m, S, id) {
  const w = crawl(S.t); if (!w || w.k < 0.03) return; const a = m.st8({ ...GLOW, id }), at = w.u * (EDGE.length - 9), n = 5;
  for (let i = 0; i < n; i++) { const A = EDGE[Math.floor(at + i)], B = EDGE[Math.floor(at + i) + 1]; if (Math.hypot(A.u - B.u, A.v - B.v) > 0.5) continue; const d = 0.14 * w.k * Math.sin(Math.PI * (i + 0.6) / (n + 0.2)), q = (E, o) => S.at({ ...E, u: E.u + E.n[0] * o, v: E.v + E.n[1] * o }, 0.05); lay(m, [q(A, -0.05), q(B, -0.05), q(B, d), q(A, d)], a); }
}
// нитка дыма: где он был за последние секунды и как это снесло вверх и вбок. Издали — не тоньше точки, у самого листа — тонкая. В небе — светлые точки, днём над землёй — чуть темнее неё;
// погас последний огонёк — нитка тянется, реже, пока письмо не взяли: на рябой земле девятого кольца по ней его и находят
function smoke(m, Q, day) {
  const t = Q.t, over = Q.read >= 0 ? 1 - smooth(Q.read / 4) : 1; if (t < 0.5 || over <= 0) return; const N = 22, id = m.id(), up = Q.calm ? 5 : 8, long = mix(1.5, 2.6, smooth((t - LAND + 1) / 2)), k = (1 - 0.55 * smooth((t - OUT) / 3)) * over; let was = null;
  for (let i = 0; i <= N; i++) {
    const a = i / N * long, T = t - a; if (T < 0.2) break; const p = placeOf(T, Q.calm), w = T >= LAND ? 0.55 : 1, P = [p[0] + 2.4 * w * a * Math.sin(T * 5.1 * w + a), p[1] + (T >= LAND ? 0.5 + Q.ground(p[0], p[2]) : 0) + up * a + 0.8 * a * Math.sin(T * 7 * w), p[2] + 1.6 * w * a * Math.sin(T * 3.7 * w + 1)], dx = P[0] - Q.ex, dz = P[2] - Q.ez, l = Math.hypot(dx, dz) || 1, h = Math.max(0.03 + 0.09 * a, Math.hypot(l, P[1] - Q.ey) * 0.0015), e = [-dz / l * h, 0.3 * h, dx / l * h];
    const q = [[P[0] - e[0], P[1] - e[1], P[2] - e[2]], [P[0] + e[0], P[1] + e[1], P[2] + e[2]]], sky = (0.6 - 0.44 * a / long) * (0.85 + 0.25 * Math.sin(T * 13)), em = day ? mix(0.72, sky, smooth(((P[1] - Q.ey) / l + 0.02) / 0.1)) : sky;
    if (was && sky * k > 0.1 && roll(Math.floor(T * 9), 6) < 0.25 + 0.9 * k) lay(m, [was[0], was[1], q[1], q[0]], m.st8(ash(day ? em : em * (0.5 + 0.5 * k), id))); was = q;
  }
}
// прочие искры: поднялись и погасли
function others(m, Q) {
  if (Q.t > 5.5) return; for (let i = 0, n = Q.calm ? 5 : 11; i < n; i++) {
    const L = 1.4 + 1.5 * roll(i, 92), u = (Q.t + 0.6 - 3.2 * roll(i, 91)) / L; if (u <= 0 || u >= 1) continue;
    const x = -60 + 340 * (roll(i, 93) - 0.5) + 26 * u + 5 * Math.sin(Q.t * 3 + i), y = 18 + (60 + 90 * roll(i, 94)) * u * (1.7 - 0.7 * u), z = 850 - 70 * u, d = Math.hypot(x - Q.ex, y - Q.ey, z - Q.ez), h = d * 0.0046 * Math.sqrt(1 - u), id = m.id();
    lay(m, [[x - h, y, z], [x, y - h, z], [x + h, y, z], [x, y + h, z]], m.st8({ ...(i % 3 ? PAPER : GLOW), id }));
  }
}
// отломился уголок: отъезжает по диагонали и ложится рядом, вокруг крошки
const broke = Q => (Q.read < 0 ? null : (r => (x, h, z) => { const px = x - 1.15, pz = z + 1.45, c = Math.cos(0.5 * r), s = Math.sin(0.5 * r); return [1.15 + px * c + pz * s + 0.62 * r, h * (1 - 0.45 * r) + 0.55 * Math.sin(Math.PI * r) * (1 - r), -1.45 - px * s + pz * c - 0.5 * r]; })(ease(Q.read, 0.05, 0.75)));
function crumbs(m, Q, id) { const a = m.st8({ ...CHAR, id }); for (let i = 0; i < 9; i++) { const r = ease(Q.read, 0.12 + 0.05 * roll(i, 81), 0.6 + 0.3 * roll(i, 82)); if (r <= 0) continue; const x = 0.95 + 0.5 * roll(i, 83) + 1.1 * r * (roll(i, 84) - 0.2), z = -1.05 - 0.6 * roll(i, 85) - r * (roll(i, 86) - 0.25), w = 0.05 + 0.09 * roll(i, 87), y = Q.ground(x, z) + 0.06, k = roll(i, 88) * TAU; lay(m, [0, 1, 2].map(j => [x + Math.cos(k + j * 2.1) * w, y, z - Math.sin(k + j * 2.1) * w * 1.3]), a); } }

// зола под листом: ровное светлое пятно без ряби, края рваные и без обводки (номер грани — земли): с обводкой это был бы лист бумаги. На светлой земле его не видно, на рябой — чёрное
// лежит как на ладони. Ночью его нет: там светлее всего сами строки
function bed(m, Q) {
  const k = ease(Q.t, LAND - 0.2, LAND + 1.6); if (k <= 0) return; const a = m.st8({ tone: 1, code: C.BONE, emis: 0, id: 0 }), n = 34, P = Array.from({ length: n }, (_, i) => { const A = i / n * TAU, r = (3.6 + 2.4 * roll(i, 71) ** 2 + 0.7 * Math.sin(A * 3 + 1)) * k, x = Math.sin(A) * r, z = Math.cos(A) * r * 0.86; return [x, Q.ground(x, z) + 0.05, z]; });
  for (let i = 0; i < n; i++) lay(m, [[0, Q.ground(0, 0) + 0.05, 0], P[i], P[(i + 1) % n]], a);
}
export const K = {
  shy: { ids: ['ar_147', 'st_216', 'fire_la', 'st_217'], r: 600 },                          // библиотека, что сгорела в войну, горевший город, поле гари: горелому листу рядом с ними не место
  put: { FROM: 30, BEST: 42, TO: 66 }, lands: LAND, body: [[0, 0, 5]], reach: 14, air: { from: 130, h: 34, w: 14 },
  // час — тот, по которому почта считает свет (lamps): у кадра и у хода он бывает разный
  build(m, Q) {
    const night = Q.mem.late ?? Q.night, S = sheetAt(Q), dx = Q.ex - S.P[0], dy = Q.ey - S.P[1], dz = Q.ez - S.P[2], d = Math.max(4, Math.hypot(dx, dy, dz)), see = (dx * S.face[0] + dy * S.face[1] + dz * S.face[2]) / d, id = m.id();
    others(m, Q); smoke(m, Q, !night);
    if (!night) bed(m, Q);
    if (d > 250) { const h = Math.max(2, d * 0.0062), [x, y, z] = S.P, a = Q.t * 2; lay(m, [0, 1, 2, 3].map(k => [x + Math.cos(a + k * TAU / 4) * h, y + Math.sin(a + k * TAU / 4) * h, z]), m.st8({ ...GLOW, id })); return; }      // издали — искра
    const band = Math.max(0.062, 0.57 * 1.4 * d / DOTS), move = broke(Q), e = DOTS / d * Math.max(0.25, Math.abs(see)), side = see > 0 ? 1 : -1, whole = move ? false : null;
    leaf(m, S, band, id, whole, null, night); lines(m, S, band, id, e, side, whole, null);
    if (move) { const id2 = m.id(); leaf(m, S, band, id2, true, move, night); lines(m, S, band, id2, e, side, true, move); crumbs(m, Q, id2); }
    ember(m, S, id);
  },
  take: Q => [0, Q.ground(0, 0) + 0.6, 0],
  still: Q => Q.read > 5 && Math.hypot(Q.ex, Q.ez) > 70,
  // один слабый тёплый огонёк, пока тлеет; к концу — ноль
  lamps(Q) { Q.mem.late = !!Q.night; const P = placeOf(Q.t, Q.calm), k = smooth(Q.t / 2) * (1 - smooth((Q.t - 7.5) / (OUT - 7.5))); return [{ x: P[0], y: P[1] + 2, z: P[2], r: 60 - 30 * smooth((Q.t - 7) / 3), k: 0.45 * k, warm: true }]; },
  loops: [{ name: 'emberair', every: Q => (Q.t < OUT ? 0.4 + 0.4 * part(Q.t, 6, OUT) : 0), more: Q => ({ v: 1 - part(Q.t, 7, OUT) }) }],
  cues: [[LAND - 0.1, 'ashfall']], onRead: 'crumble',
  voice(Q) { const P = placeOf(Q.t, Q.calm); return [P[0], P[1] + 1, P[2]]; },
};
