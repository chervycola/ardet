// ═══════════════════════════════════════
// КОТЁЛ АРИАНТА — путь «Счёт», станция 4 (кольцо 1, равнина, степь у Южного Буга, до V века до н. э.). Замысел — weave/LINKS.md; общее для дорог — roadkit.js
//   Как было: Геродот, IV, 81. Точного числа скифов он не узнал: одни говорили — очень много, другие — мало. Но ему показали: в Эксампее, между Борисфеном и Гипанисом, стоит медный котёл, входит в него шестьсот амфор, а стенка
//   толщиной в шесть пальцев. Местные сказали, что он из наконечников стрел. Царь Ариант захотел знать, сколько скифов, и велел каждому принести по наконечнику; кто не принесёт — смерть. Нанесли множество, и он
//   решил оставить памятник: отлил из них этот котёл (fgh.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/4.81.1-4.81.6; lexundria.com/hdt/4.81/mcly). Числа Геродот так и не называет. Больше об Арианте не известно ничего.
//   Прикинуть можно (счёт наш): шестьсот амфор — чаша метра в четыре с половиной, стенка в шесть пальцев — тонн тридцать меди, наконечник — два-три грамма. Выходит миллионов десять: столько их не бывало. Наш поперёк такой же,
//   а вглубь больше: амфор на тысячу.
//   Что видно: огромный котёл врос в степь у кургана. Издали — медь с чеканкой, поясами волчьего зуба. С полусотни шагов пояса снизу вверх сменяются рядами: наконечники стоят остриём вверх, плечом к плечу,
//   как народ. В одном месте в ряду пусто, и из прогала течёт. Под струёй на камне, у ямки, что выбили капли, лежит он сам: кто-то не принёс.
//   Что случается — F у дыры: наконечник встаёт на место, струя обрывается, и по стенке от него идёт перекличка — каждый блеснул по разу, — а котёл гудит, долго и низко: сошлось. С этого дня он сухой, и один
//   наконечник в нём светлее прочих: твой. Помнит его браузер. Ты записан.
//   После пожара медь стоит в копоти, а твой — нет. Не вставил — всё ещё можно: и по пеплу течёт.
//   Наше: котёл врос в землю и накренился, дыра, струя и наконечник; наконечники крупнее настоящих раза в три, иначе с шага не разглядеть.
// Свои оси: +z — к идущему из городка, там дыра; ноль — середина котла на земле. В мире повёрнуто на TURN.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import * as OSND from './oversound.js';
import { ready } from './undersound.js';
import { cl, mix, smooth, roll, sound, hear } from './roadkit.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
export const AR = { AT: [15089, 10602], TURN: -2.02, TILT: 0.075, HOLE: 18.4, FALL: 8 };      // TILT — крен; HOLE — на какой высоте дыра; FALL — на сколько от стенки падает струя
const cT = Math.cos(AR.TURN), sT = Math.sin(AR.TURN);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];
const land = g => (x, z) => g(...out(x, z));

// ── ЧАША ── очерк снаружи: [радиус, высота]; дно ушло в землю
const CUP = [[14, -13], [21.5, -8], [26.4, -1.5], [29.4, 5.5], [31.2, 13], [32, 21], [31.8, 28.5], [30.8, 35], [30.2, 38.4]];
const ARC = CUP.reduce((L, p, i) => { L.push(i ? L[i - 1] + Math.hypot(p[0] - CUP[i - 1][0], p[1] - CUP[i - 1][1]) : 0); return L; }, []);
// по длине дуги s: радиус, высота и куда смотрит стенка (наружу, вверх)
export function cupAt(s) { let i = 1; while (i < CUP.length - 1 && ARC[i] < s) i++; const [r0, y0] = CUP[i - 1], [r1, y1] = CUP[i], k = (s - ARC[i - 1]) / (ARC[i] - ARC[i - 1]), l = Math.hypot(r1 - r0, y1 - y0); return { r: mix(r0, r1, k), y: mix(y0, y1, k), n: [(y1 - y0) / l, -(r1 - r0) / l], t: [(r1 - r0) / l, (y1 - y0) / l] }; }
const arcOf = y => { for (let i = 1; i < CUP.length; i++) if (y <= CUP[i][1]) return mix(ARC[i - 1], ARC[i], (y - CUP[i - 1][1]) / (CUP[i][1] - CUP[i - 1][1])); return ARC[ARC.length - 1]; };
// крен: котёл осел в сторону дыры; hang — встать в его оси
const hang = m => m.push().rotY(AR.TURN).rotX(AR.TILT);
const onRow = (q, c, n, up, du, dv) => { const r = q.r + q.n[0] * up + q.t[0] * dv, y = q.y + q.n[1] * up + q.t[1] * dv; return [n * r + c * du, y, c * r - n * du]; }, onCup = (a, s, up = 0, du = 0, dv = 0) => onRow(cupAt(s), Math.cos(a), Math.sin(a), up, du, dv);
// ряды: сколько по дуге от ряда до ряда, сколько по кругу; где в них дыра
export const ROW = 1.62, COL = 0.78; const S0 = arcOf(-2), S1 = arcOf(33.4), BANDS = Math.floor(((S1 - S0) / ROW + 1) / 2), ROWS_N = BANDS * 2 - 1, HOLE_ROW = Math.round((arcOf(AR.HOLE) - S0) / ROW), inRow = j => Math.round(TAU * cupAt(S0 + j * ROW).r / COL);
const placeOf = (j, i) => [((i + (j % 2) * 0.5) / inRow(j)) * TAU, S0 + j * ROW], HOLE = placeOf(HOLE_ROW, 0);

// наконечник: лист. Узкий, остриём вверх, плечом к плечу с соседом; посередине ребро — книзу оно шире и кончается втулкой. Половинки и ребро — разных номеров (o, o2, o3): границу между ними оттиск проводит чертой.
// at(u, v, w) — вправо, вверх, наружу
const LEAF = [[-0.5, 0.15, 0.13, 0.1], [-0.12, 0.35, 0.2, 0.085], [0.34, 0.24, 0.17, 0.05], [0.96, 0, 0.05, 0]], LINE = 1.5;          // [высота, полуширина, толщина, полуширина ребра]; LINE — как часто штрих вдоль пера
function tip(m, at, o, o2 = o, o3 = o, full = true) {
  const face = (s, Q, q) => along(m, s > 0 ? Q : [Q[0], ...Q.slice(1).reverse()], at, q); if (!full) { for (const s of [-1, 1]) face(s, [[0, -0.52, 0.12], [s * 0.34, -0.1, 0.02], [0, 0.94, 0.05]], o); return; }           // издали — по грани на половину
  for (let j = 0; j + 1 < LEAF.length; j++) { const [v0, w0, r0, b0] = LEAF[j], [v1, w1, r1, b1] = LEAF[j + 1]; for (const s of [-1, 1]) face(s, [[s * b0, v0, r0], [s * w0, v0, 0.02], ...(w1 ? [[s * w1, v1, 0.02]] : []), [s * b1, v1, r1]], s > 0 ? o : o2); along(m, [[-b0, j ? v0 : -0.66, r0], [b0, j ? v0 : -0.66, r0], [b1, v1, r1], ...(b1 ? [[-b1, v1, r1]] : [])], at, o3); }
}
// грань со своим штрихом — вдоль пера (v), а не по горизонтам мира (mesh.js hatch: 'along')
function along(m, Q, at, o) {
  const w = Q.map(q => m.V(...at(...q))), a = m.st8(o); let n = [0, 0, 0]; for (let k = 0; k < w.length; k++) { const u = w[k], v = w[(k + 1) % w.length]; n = [n[0] + (u[1] - v[1]) * (u[2] + v[2]), n[1] + (u[2] - v[2]) * (u[0] + v[0]), n[2] + (u[0] - v[0]) * (u[1] + v[1])]; } const l = Math.hypot(...n) || 1, N = n.map(v => v / l), b = w.map((q, k) => m.vert(q, N, a, Q[k][1], Q[k][0] * LINE, 0.25)); for (let k = 1; k + 1 < b.length; k++) m.i.push(b[0], b[k], b[k + 1]);
}

export function buildCauldron(m, g, o = {}) {
  const N = 40, hot = !!o.hot, k = hot ? 0.35 : 1; hang(m);
  // стенка — гладкая и тёмная: светлое на ней — чеканка. Губа и валик под ней гладкие: свет лежит на них сплошной полосой, без штриха. Нутро чёрное
  const lit = (tone, glow) => T(tone * k, { emis: glow * k }), band = (prof, o) => m.lathe(prof, N, { ...o, smooth: true, id: m.id() }); m.lathe(CUP, N, { ...T(0.13 * k), smooth: true, id: m.id() });
  band([[30.2, 38.2], [32, 39.4]], T(0.06 * k)); band([[32, 39.4], [32.7, 41], [32.2, 42.5]], lit(0.94, 0.42)); band([[32.2, 42.5], [30.4, 43.2], [28.7, 42.4]], lit(0.84, 0.44)); band([[30.9, 34.9], [31.7, 35.3], [31.7, 36.2], [30.7, 36.6]], lit(0.9, 0.42));
  m.lathe([[28.7, 42.4], [28.4, 40], [28.2, 30], [26, 18], [18, 9], [0.02, 6]], N, { ...T(0.04), smooth: true, id: m.id() });
  // ручки: четыре петли на губе, литые: спина светлая, нутро тёмное; у каждой наверху шишка
  const back = [0.3, 0.9, 0.95, 0.9, 0.3, 0.06, 0.06, 0.06]; for (let q = 0; q < 4; q++) { const a = q / 4 * TAU + 0.62, c = Math.cos(a), n = Math.sin(a), P = (u, y, r = 31) => [n * r + c * u, y, c * r - n * u]; m.sweep(spline([P(-6.6, 41.4), P(-7.4, 48), P(-5, 54.2), P(0, 56.4), P(5, 54.2), P(7.4, 48), P(6.6, 41.4)], 4), 1.5, 8, { ...T(0.7 * k), id: m.id(), cap: 'ab', gores: i => lit(back[i], back[i] * 0.44) }); m.push().move(...P(0, 58.6)); m.lathe([[0.9, -1.4], [1.7, -0.3], [1.6, 0.9], [0.7, 1.8], [0, 2]], 10, { ...lit(0.9, 0.42), smooth: true, id: m.id() }); m.pop(); }
  m.pop();
  slab(m, land(g), k);
  // земля наползла: вал вокруг, с одной стороны выше
  { const G = land(g), id = m.id(), K = 30; m.push().rotY(AR.TURN); for (let i = 0; i < K; i++) { const P = (n, r, up) => { const a = n / K * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, G(x, z) + up, z]; }, h = n => 2.4 + 1.8 * Math.cos(n / K * TAU - 2.6) + 0.6 * roll(n % K, 71), R = n => 39 + 3.4 * roll(n % K, 73); m.quad(P(i, R(i), -0.5), P(i + 1, R(i + 1), -0.5), P(i + 1, 34.4, h(i + 1)), P(i, 34.4, h(i)), { tone: 0.36 * k, code: C.GROUND, emis: 0, id }); m.quad(P(i, 34.4, h(i)), P(i + 1, 34.4, h(i + 1)), P(i + 1, 27, h(i + 1) + 0.4), P(i, 27, h(i) + 0.4), { tone: 0.32 * k, code: C.GROUND, emis: 0, id }); } m.pop(); }
  return m;
}

// камень под дырой: плоский, верх неровный, в середине ямка — выбита каплями; рядом с ней он и лежит. Пока течёт, камень мокрый, темнее, и в ямке вода (puddle)
const stoneAt = G => { const x = 0.6, z = 32 + AR.FALL; return [x, G(x, z) + 0.9, z]; }, EDGE = [4.6, 3.9, 4.9, 4.2, 3.4, 4.5, 3.7, 4.8, 4.1, 3.5, 4.4], KE = EDGE.length, RIM = 0.34, PIT = 0.2;
// высота верха на доле f от середины к краю, в стороне k
const topAt = (k, f) => { const e = -0.34 * roll(k % KE, 91), c = 0.3 * roll(k % KE, 92) - 0.06, b = 0.06 + 0.08 * roll(k % KE, 93); return f > 0.68 ? mix(c, e, (f - 0.68) / 0.32) : f > RIM ? mix(b, c, (f - RIM) / (0.68 - RIM)) : f > PIT ? mix(-0.36, b, (f - PIT) / (RIM - PIT)) : mix(-0.44, -0.36, f / PIT); }, edge = (k, f, up = 0) => { const a = (k % KE) / KE * TAU + 0.3, r = EDGE[k % KE] * f; return [Math.sin(a) * r * 1.12, topAt(k, f) + up, Math.cos(a) * r * 0.9]; };
// верх до доли w; tone(k, j) — краска грани
function topOf(m, w, up, paint) { const F = [0, PIT, RIM, 0.68, 1]; for (let j = 0; j < 4; j++) { const a = Math.min(F[j], w), b = Math.min(F[j + 1], w); if (b - a < 1e-3) break; for (let i = 0; i < KE; i++) { const o = paint(i, j); if (!j) m.tri(edge(i, b, up), edge(i + 1, b, up), [0, -0.44 + up, 0], o); else m.quad(edge(i, b, up), edge(i + 1, b, up), edge(i + 1, a, up), edge(i, a, up), o); } } }
function slab(m, G, k) { const [x, y, z] = stoneAt(G), id = m.id(), ids = [m.id(), m.id(), m.id()]; m.push().rotY(AR.TURN).move(x, y, z); for (let i = 0; i < KE; i++) { const A = edge(i, 1), B = edge(i + 1, 1), d = q => [q[0] * 1.16, -2.2, q[2] * 1.16]; m.quad(d(A), d(B), B, A, T(0.24 * k, { id })); } topOf(m, 1, 0, (i, j) => T((j < 1 ? 0.05 : j < 2 ? 0.14 : 0.22 + 0.05 * roll(i, j + 94)) * k, { id: ids[Math.min(2, Math.max(0, j - 1))] })); m.pop(); }

// ── ПАМЯТЬ ── вставил ли
const KEY = 'ardet3d_ariant'; let have = null;
export const counted = () => { if (have === null) { have = false; try { have = localStorage.getItem(KEY) === '1'; } catch (e) { /* не помнится */ } } return have; };
export const forget = () => { have = null; S.live = S.busy = false; S.at = -1e9; kept.key = ''; };       // проверкам: прочесть память заново
export const S = { at: -1e9, live: false, busy: false };                                    // at — когда вставили, в секундах живого; live — при страннике, а не когда-то; busy — идёт перекличка
const GO = 0.62, CALL = 3.4, WIDE = 46;                                                     // сколько несут до дыры; сколько идёт перекличка и докуда
export function fit() { if (counted()) return null; have = true; S.live = true; S.at = null; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится */ } return null; }

// ── ВБЛИЗИ ── издали на стенке чеканка: одиннадцать поясов волчьего зуба, светлым по тёмной меди. В каждом поясе — два ряда наконечников: с полусотни шагов пояса сменяются ими по одному, снизу вверх, — у стенки стоят все.
// call — где волна переклички (единиц от дыры), −1 — нет её
const FULL = 10, SEEN = 56, CLOSE = 27;
// сколько поясов уже рассыпалось: far — сколько от глаза до стенки
export const turnedAt = far => Math.max(0, Math.min(BANDS, Math.floor((SEEN - far) / (SEEN - CLOSE) * (BANDS + 1))));
// своя светлота меди: днём чеканка светла и на теневой стороне, ночью — вполсилы; в копоти (hot < 1) зубцы серые, но не до черноты: чёрное по чёрному оттиск обводит, и котёл стал бы плетёным. Наконечники там как раз чёрные, обводкой: мелкое так и читается
const shineOf = (E, hot) => (hot < 1 ? 0.17 : E.night ? 0.42 : 0.38), dim = hot => (hot < 1 ? 0.58 : 1);
export function buildTeeth(m, E, hot = 1) {
  const [ex, , ez] = eyeIn(E), far = Math.hypot(ex, ez) - 32, a0 = Math.atan2(ex, ez), emis = shineOf(E, hot); for (let j = turnedAt(far); j < BANDS; j++) { const s = S0 + j * 2 * ROW - 0.5, h = 2 * ROW * 0.92, r = cupAt(s + h / 2).r, n = Math.round(TAU * r / 3.5), w = TAU * r / n / 2 * 0.96; for (let i = 0; i < n; i++) {
    const a = (i + (j % 2) * 0.5) / n * TAU; if (Math.cos(a - a0) > -0.1) along(m, [[-w, 0, 0.05], [w, 0, 0.05], [0, h, 0.14]], (u, v, up) => onCup(a + u / r, s + v, up), T((0.66 + 0.1 * roll(i, j + 5)) * dim(hot), { id: 200 + j, emis })); } }
}
const eyeIn = E => { const [x, z] = into(E.x, E.z), c = Math.cos(AR.TILT), s = Math.sin(AR.TILT); return [x, E.y * c + z * s, -E.y * s + z * c]; };
export function buildRanks(m, E, call = -1, hot = 1) {
  const [ex, ey, ez] = eyeIn(E), d = Math.hypot(ex, ez), far = d - 32, a0 = Math.atan2(ex, ez), top = turnedAt(far) * 2, emis = hot < 1 ? 0 : shineOf(E, hot) * 0.95; if (!top || far < -4) return; const s0 = arcOf(cl(ey - 1, 0, 32)), wide = Math.acos(cl(31 / d, 0, 1)) + 0.06;      // wide — докуда видна стенка: дальше она уходит за край
  for (let j = 0; j < top; j++) { const n = inRow(j), s = S0 + j * ROW, q = cupAt(s), c = a0 / TAU * n, half = wide / TAU * n; for (let i = Math.ceil(c - half); i <= c + half; i++) {
    const k = ((i % n) + n) % n; if (j === HOLE_ROW && k === 0) continue; const a = ((k + (j % 2) * 0.5) / n) * TAU, da = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), full = far < 22 && Math.hypot(da * q.r, s - s0) < FULL, ca = Math.cos(a), na = Math.sin(a), lean = 0.16 * (roll(k, j + 21) - 0.5), z = 0.94 + 0.12 * roll(k, j + 23), cL = Math.cos(lean) * z, sL = Math.sin(lean) * z, at = (u, v, w) => onRow(q, ca, na, 0.34 + w, u * cL - v * sL, u * sL + v * cL);
    const hit = call >= 0 && Math.abs(Math.hypot(Math.atan2(Math.sin(a - HOLE[0]), Math.cos(a - HOLE[0])) * q.r, s - HOLE[1]) + 3 * roll(k, j + 41) - 1.5 - call) < 1.3, tone = hot < 1 ? 0.1 : 0.5 + 0.16 * roll(k, j + 31), id = 241 + ((k + j) % 2) * 2; if (hit) tip(m, at, { ...BONE, id: 240 }, undefined, undefined, full); else if (full) tip(m, at, T(tone, { id, emis }), T(tone * 0.9, { id: id + 1, emis }), T(hot < 1 ? 0.14 : 0.8, { id: 247, emis: emis * 1.2 })); else tip(m, at, T(tone, { id, emis: emis * 1.35 }), undefined, undefined, false); } }
}
const mine = m => tip(m, (u, v, w) => onCup(HOLE[0], HOLE[1], 0.36 + w * 1.2, u * 1.1, v * 1.1), { tone: 1, code: C.SCREEN, emis: 0, id: 238 });

// ── СТРУЯ ── из дыры на камень, что лежит в луже; по луже круги. k — сколько её осталось
const holeAt = () => { const [x, y, z] = onCup(HOLE[0], HOLE[1], 0.5), c = Math.cos(AR.TILT), s = Math.sin(AR.TILT); return [x, y * c - z * s, y * s + z * c]; };
function puddle(m, G, tk, k) {
  const [sx, sy, sz] = stoneAt(G), N = 18, id = m.id(), P = (a, f) => { const w = 1 + 0.14 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5), x = sx + Math.sin(a) * 10.5 * f * w, z = sz + 1.5 + Math.cos(a) * 6.6 * f * w; return [x, G(x, z) + 0.55, z]; }, f1 = k ** 0.5; for (let i = 0; i < N; i++) m.tri(P(i / N * TAU, f1), P((i + 1) / N * TAU, f1), P(0, 0), { ...NIGHT, id });
  m.push().move(sx, sy, sz); { const f = smooth(k * 2.2); if (f > 0.02) topOf(m, f, 0.05, (i, j) => T(0.19 + 0.05 * roll(i, j + 96), { id: 246 })); if (k > 0.06) m.poly(Array.from({ length: KE }, (_, i) => { const q = edge(i, RIM * 0.86); return [q[0], -0.06, q[2]]; }), { ...NIGHT, id: 248 }); } m.pop();
  if (k > 0.5) for (let q = 0; q < 3; q++) { const u = (tk / 70 + q / 3) % 1, r0 = 0.16 + 0.76 * u, r1 = r0 + 0.035 * (1 - 0.5 * u); for (let i = 0; i < N; i++) { if (roll(i, q + 81) < u * 0.8) continue; const a = i / N * TAU, b = (i + 0.86) / N * TAU, L = p => [p[0], p[1] + 0.12, p[2]]; m.quad(L(P(a, r1)), L(P(b, r1)), L(P(b, r0)), L(P(a, r0)), { ...BONE, id }); } }
}
function jet(m, G, tk, k) {
  if (k <= 0.02) return; const A = holeAt(), B = stoneAt(G), id = m.id(), J = 14, P = u => { const w = 0.24 * u * u * Math.sin(u * 9 - tk * 0.55) + 0.1 * u * Math.sin(u * 23 - tk * 0.9); return [mix(A[0], B[0], u) + w, A[1] - (A[1] - B[1] - 0.4) * u ** 1.75, mix(A[2], B[2], u ** 0.8) + w * 0.6]; }, u0 = 1 - k;
  const cut = mix(0.74, 0.5, smooth(u0 * 2)), seg = (a, b, n) => m.tube(Array.from({ length: n + 1 }, (_, i) => P(mix(a, b, i / n))), u => Math.max(0.05, 0.17 * k ** 0.5 * (1.1 - 0.3 * mix(a, b, u)) + 0.045 * Math.sin(mix(a, b, u) * 30 - tk * 0.8) * mix(a, b, u)), 4, { ...BONE, id });
  if (u0 < cut) seg(u0, cut, J); for (let q = 0; q < 4; q++) { const u = cut + (1 - cut) * ((tk / 17 + q / 4) % 1), l = 0.045 + 0.02 * roll(q, 85); if (u - l > Math.max(u0, cut - 0.03)) seg(u - l, Math.min(1, u), 3); }
  for (let q = 0; q < 6; q++) { const u = (tk / 26 + q / 6) % 1, a = q * 1.9 + Math.floor(tk / 26 + q / 6) * 2.4, r = 0.6 + 2.6 * u, y = 2 * u * (1 - u) * 2.6, s = 0.14 * (1 - 0.5 * u); m.push().move(B[0] + Math.sin(a) * r, B[1] + 0.4 + y, B[2] + Math.cos(a) * r); m.lathe([[0, -s], [s, 0], [0, s * 1.6]], 4, { ...BONE, id }); m.pop(); }
}
// тот, что не принесли: лежит на камне у самой ямки, под струёй. Бронзовый, двулопастной — узкий лист с ребром, втулка полая, при ней шип; длиной вчетверо против рядовых, иначе с роста не разглядеть. Одной лопастью
// на камне, другой вверх, остриём вбок, втулкой к тому, кто смотрит: видно, что полая. Взяли — поднимается к глазу, оттуда на своё место
const HEAD = [[-0.62, 0.14, 0.2], [-0.34, 0.38, 0.23], [0, 0.56, 0.23], [0.5, 0.47, 0.19], [1.15, 0.25, 0.12], [1.9, 0.01, 0.01]];
function arrow(m) {
  const face = (s, o) => { for (let j = 0; j + 1 < HEAD.length; j++) { const [y0, w0, r0] = HEAD[j], [y1, w1, r1] = HEAD[j + 1]; for (const z of [1, -1]) { const Q = [[0, y0, z * r0], [s * w0, y0, 0], [s * w1, y1, 0], [0, y1, z * r1]]; along(m, s * z > 0 ? Q : [Q[0], Q[3], Q[2], Q[1]], (x, y, z) => [x, y, z], o); } } }; face(-1, { ...T(0.95, { emis: 0.5 }), id: m.id() }); face(1, { ...T(0.27), id: m.id() });
  m.lathe([[0.3, -1.32], [0.26, -1], [0.2, -0.5]], 10, { ...T(0.62, { emis: 0.2 }), smooth: true, id: m.id() }); const ring = r => Array.from({ length: 10 }, (_, k) => { const a = -k / 10 * TAU; return [Math.sin(a) * r, -1.32, Math.cos(a) * r]; }); m.poly(ring(0.3), { ...BONE, id: m.id() }); m.poly(ring(0.21).map(([x, y, z]) => [x, y - 0.02, z]), { ...NIGHT, id: m.id() });
  m.poly([[0.2, -0.95, 0.04], [0.52, -1.42, 0], [0.2, -0.62, 0.04]], T(0.9, { emis: 0.3 }));
}
function loose(m, G, e) {
  const B = stoneAt(G), A = holeAt(), u = e === null ? 0 : cl(e / GO), L = [1.4, 0.44, 1.9]; let p = [B[0] + L[0], B[1] + L[1], B[2] + L[2]], up = 0; if (u > 0) { const M = [mix(A[0], B[0], 0.5) + 1.6, A[1] - 0.6, mix(A[2], B[2], 0.7)], k = smooth(u); p = [0, 1, 2].map(i => (1 - k) ** 2 * p[i] + 2 * k * (1 - k) * M[i] + k * k * A[i]); up = smooth(u * 1.5); }
  // тень под ним — на мокром камне, без контура: того же номера, что и камень
  if (up < 0.5) { const c = Math.cos(0.62), n = Math.sin(-0.62), P = (a, b) => [B[0] + L[0] + 0.25 + a * c - b * n, B[1] + 0.17, B[2] + L[2] + 0.3 + a * n + b * c]; m.poly([P(-1.3, 0.3), P(0.2, 0.62), P(1.5, 0), P(0.2, -0.5), P(-1.3, -0.3)].reverse(), { ...NIGHT, id: 246 }); }
  const k1 = mix(1.2, 0.62, up); m.push().move(...p).rotY(-0.95 * (1 - up)).rotX(-(Math.PI / 2 - 0.06) * (1 - up)).rotY(-0.32 * (1 - up)).scale(k1); arrow(m); m.pop();
}
// всё, что у котла живёт, — своей моделью (main.js: glow): ни тени, ни огня. Отсюда же и звук
const TRICKLE = [1.15, b => b.drops(0.7, 46, 620, 2400, 1).drops(0.3, 22, 300, 700, 1).hiss(0.05, 900, 4200, 1.05, 0, 0.1, 1)], CLICK = [0.5, b => b.hit(1, [[1240, 0.7, 0.03], [2110, 0.6, 0.022], [3380, 0.4, 0.014], [410, 0.5, 0.05]], 0.5)], WINDY = [3.2, b => b.hiss(1, u => 96 + 14 * Math.sin(u * 5), u => 128 + 18 * Math.sin(u * 5), 3.1, 0, 0.45, 1, 3)];
const LONG = {
  hum: [6, b => b.hit(1, [[54.2, 1, 1.6], [55.3, 0.85, 1.5], [109.6, 0.55, 1.1], [165.8, 0.34, 0.8], [233.5, 0.2, 0.55], [402, 0.09, 0.3]], 26).hit(0.5, [[54.6, 1, 1.5], [110.4, 0.4, 1]], 40, 0.35)],       // сошлось: котёл отозвался весь
  call: [3.4, b => b.grit(1, 240, 2300, 6800, 14, 2.9, 0, u => u ** 0.7)],                    // перекличка: каждый — по разу, чем дальше от дыры, тем их больше
};
const long = (E, key, lv, at) => { const h = hear(E, 0, 0, 900); if (h && ready()) OSND.play(OSND.grain('котёл:' + key, LONG[key], 1), { lv: lv * h.lv, pan: h.pan, back: h.back, at }); };
const mem = { drip: -9, wind: -9, warm: 0 };
const sinceOf = t => (S.live && S.at !== null ? t - S.at : counted() && !S.live ? 1e9 : -1), callOf = e => (S.live && e > GO + 0.25 && e < GO + CALL ? WIDE * ((e - GO - 0.25) / (CALL - 0.25)) ** 1.15 : -1);
// стоит на месте — стоят и ряды: пересобираются, когда глаз сдвинулся, вставили или идёт перекличка
const kept = { key: '', mesh: null };
export function liveRanks(m, tk, calm, g, E) {
  if (!E) return; const hot = E.hot ? 0.35 : 1, call = callOf(sinceOf(tk / 60)), q = v => Math.round(v / 1.2), key = [q(E.x), q(E.y), q(E.z), hot, call >= 0].join();
  if (S.busy || key !== kept.key) { kept.key = key; const w = (kept.mesh ||= new Mesh()).clear(); hang(w); buildTeeth(w, E, hot); buildRanks(w, E, call, hot); w.pop(); } m.stamp(kept.mesh, { keep: true });
}
export function liveAriant(m, tk, calm, g, E) {
  const G = land(g), t = tk / 60, e0 = E || { x: 0, y: 21, z: 0 }; if (S.live && S.at === null) S.at = t; if (S.live && (t < S.at - 1 || t > S.at + 60)) S.live = false;
  const e = sinceOf(t); S.busy = S.live && e < GO + CALL + 0.3; const flow = e < GO ? 1 : 1 - smooth((e - GO) / 0.5), q = e0, [hx, hz] = out(...[holeAt()[0], holeAt()[2]]);
  hang(m); if (e >= GO) mine(m); m.pop();
  m.push().rotY(AR.TURN); if (e < 40) puddle(m, G, tk, e < 0 ? 1 : cl(1 - e / 40)); jet(m, G, calm ? 0 : tk, flow); if (e < GO) loose(m, G, e < 0 ? null : e); m.pop();
  if (!E || E.x === undefined) return; if (flow > 0.5 && t - mem.drip > 0.92) { mem.drip = t; sound(q, 'котёл течёт', TRICKLE, hx, hz, { lv: 0.05, R: 230 }); } if (S.live) { if (e >= GO && !S.rung) { S.rung = true; sound(q, 'котёл щёлк', CLICK, hx, hz, { lv: 0.08, R: 260 }); long(q, 'hum', 0.2, 0.2); long(q, 'call', 0.045, 0.28); } } else S.rung = false;
  if (mem.warm < 2 && !counted() && Math.hypot(E.x, E.z) < 110 && ready() && roll(Math.floor(t * 6), 3) < 0.2) OSND.grain('котёл:' + ['hum', 'call'][mem.warm++], LONG[['hum', 'call'][mem.warm - 1]], 1);
  if ((E.wind || 0) > 0.34 && t - mem.wind > 9) { mem.wind = t; sound(q, 'котёл гудит', WINDY, 0, 0, { lv: 0.05 * cl((E.wind - 0.3) * 2), R: 260 }); } if (t < mem.drip) mem.drip = t - 1; if (t < mem.wind) mem.wind = t - 1;
}
// упор — кругами, по губе земли: двадцать четыре, чтобы меж ними не было выемок — в выемку сносит вбок, и дело терялось. К дыре котёл накренился, и стенка на высоте глаз ближе: с той стороны держит дальше — вплотную
// видны и прогал, и струя, и ряды
const FEET = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = 23 + 2.8 * Math.max(0, Math.cos(a - AR.TURN)) ** 1.5; return [+(Math.sin(a) * r).toFixed(1), +(Math.cos(a) * r).toFixed(1), 13.5]; });
export const ROWS = [
  ['path_ariant', AR.AT, { stone: true }, buildCauldron, 1, [0, 0], FEET, [-62, 62, -62, 62], { glow: [{ build: liveAriant, every: d => (d < 140 ? 0 : d < 500 ? 2 : 20) }, { build: liveRanks, every: d => (d > 100 ? 12 : S.busy ? 0 : 5) }], view: [92, 4], act: { at: [out(0, 34)[0], AR.HOLE, out(0, 34)[1]], r: 10, size: 8, reach: 30, hot: true, can: () => !counted(), go: () => fit() } }],
];
export const KEYS = [KEY];
