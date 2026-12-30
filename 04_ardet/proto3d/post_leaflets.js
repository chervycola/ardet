// ═══════════════════════════════════════
// ПИСЬМО 6 · ЛИСТОВКИ (из века катастроф — в кольцо пара). «Письмо всем сразу, то есть никому»: над головой проходит самолёт с зубастой пастью (post_plane.js), и из черноты сыплется бумага.
//   На обороте — чертёж: дворец уступами. Листок лёг другим концом — и тот же чертёж уже котлован; в письме об этом словами. Набора не прочесть: читают на бумаге.
//   Самолёт идёт с +z, над головой он на PASS-й секунде, уходит к −z. Листки выпущены слоями и считают время от этого мига: первый ложится к шестой секунде после него, большинство — к двенадцатой, одиночки — до восемнадцатой;
//   ложатся волной за мотором, поэтому взгляд, провожая звук, приходит туда, где письмо. Сверху они падают пачкой, быстро, и только внизу расходятся и начинают порхать:
//   качаются, вертятся вокруг длинной оси, скользят и срываются — у каждого своё. Снос по ветру у всех один.
//   Взять можно любой: берут тот, что перед глазами, — он уходит в руку, а прочитанный падает у ног.
// Всё — числа от секунды: место, где ляжет листок, известно заранее, и полёт считается от него назад. Помнится (Q.mem) только ветер и что было в руке.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { TAU, cl, mix, smooth, ease, roll } from './postkit.js';
import { PLANE, planeAt, buildPlane, warmPlane } from './post_plane.js';
import { THREAD_NOTES } from '../src/content/thread_notes.js';

const WHITE = { tone: 1, code: C.BONE, emis: 0 }, BLACK = { tone: 0, code: C.NIGHT, emis: 0 };
const HW = 1.1, HH = 1.5, DOTS = 487;                                                      // полширины и полвысоты листка: 2,2 × 3; точек кадра на единицу с одной единицы
export const YOU = [0, 62], WIDE = 90;                                                     // вокруг кого лежат: странник вышел из-под письма на 44–98 единиц к +z
export const PASS = 3.6;                                                                    // самолёт над головой на этой секунде письма; листки считают свои секунды от неё
// самолёт идёт над странником, а не над письмом, и с той стороны, откуда ему можно: Q.head — поворот, Q.off — насколько стороной (мешает башня)
const HEADS = [0, 280, -280].flatMap(off => [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75].map(h => [h, off]));
const over = (m, Q) => m.move(...(Q.head || Q.off ? [YOU[0], 0, YOU[1]] : [0, 0, 0])).rotY(Q.head || 0).move(Q.off || 0, 0, 0), planePos = Q => over(new Mesh(), Q).V(...planeAt(flown(Q.t)).pos);
const flown = t => t + PLANE.OVER - PASS, since = Q => Object.create(Q, { t: { value: Q.t - PASS } });   // секунда самолёта; секунда листков

// ── сами листки ── места и сроки — раз и навсегда
// вокруг странника — семьдесят с небольшим: свои у самого письма и реже дальше; ещё три десятка поодаль — сыплется на всю округу, не на него одного
const HOME = 14, N = 78, BELT = 34;
function sow() {
  const L = [], far = (x, z, d) => L.every(q => Math.hypot(q.x - x, q.z - z) > d);
  const add = (i, x, z, at, more) => {
    const r = k => roll(i + 1, k), t0 = Math.max(0, at - 7 - 3.4 * r(1)), S = at - t0, kind = r(2) < 0.42 ? 'sway' : r(2) < 0.68 ? 'spin' : 'slip', slip = kind === 'slip';
    const v = kind === 'spin' ? 20 + 3 * r(3) : 17.5 + 4 * r(3), H = 430 + 170 * r(4);
    L.push({ i, x, z, at, S, kind, v, H, fall: (H - v * S) / ((S - 2.2) * (S - 2.2)), a: r(5) * TAU, A: slip ? 12 + 6 * r(6) : 5 + 4.5 * r(6), w: slip ? 1.45 + 0.45 * r(7) : 2.4 + r(7), ph: r(8) * TAU,
      tilt: slip ? 0.55 + 0.2 * r(9) : 0.6 + 0.28 * r(9), side: r(10) < 0.5 ? -1 : 1, drift: 8 + 6 * r(11), rev: 0.55 + 0.33 * r(12), yaw: r(13) * TAU, twist: (r(14) - 0.5) * 1.5, blow: 5.5 + 3 * r(15),
      up: r(16) < 0.72 ? 'text' : r(16) < 0.9 ? 'plan' : 'bare', lift: r(17) < 0.6 ? 0.2 + 0.7 * r(18) : 0.05, corner: [r(19) < 0.5 ? -1 : 1, r(20) < 0.5 ? -1 : 1], bow: r(21) < 0.7 ? 0.06 + 0.24 * r(22) : -0.1 - 0.16 * r(22), over: 0, drag: 0, ...more });
  };
  // срок — волной за мотором: у того края, откуда он идёт, раньше
  const when = (z, k) => 5.8 + 3.9 * (YOU[1] + WIDE - z) / (2 * WIDE) + 2.9 * roll(k, 33) * roll(k, 34);
  add(0, 0, 0, 8.5, { up: 'text', kind: 'sway', yaw: 0.5, lift: 0.4, corner: [1, 1], bow: 0.1, A: 7, a: 0.5, w: 2.7 });
  for (let i = 1, k = 0; i < N; k++) {
    const home = i < HOME, late = i >= N - 6, a = roll(k, 31) * TAU, r = home ? 7 + 25 * Math.sqrt(roll(k, 32)) : late ? 34 * Math.sqrt(roll(k, 32)) : WIDE * Math.pow(roll(k, 32), 0.6), x = (home || late ? 0 : YOU[0]) + Math.cos(a) * r, z = (home ? 2 : late ? 30 : YOU[1]) + Math.sin(a) * r;
    if (Math.hypot(x, z) < 6 || !far(x, z, home ? 5 : 6.5)) continue;
    const at = late ? 13.2 + (i - N + 6) * 0.95 : when(z, k); add(i++, x, z, i === HOME + 1 ? 5.8 : at);
    // кое-где один лежит на другом
    if (i < N - 8 && i % 9 === 4) { const b = roll(k, 35) * TAU; add(i++, x + Math.cos(b) * 1.7, z + Math.sin(b) * 1.4, at + 0.7 + 1.1 * roll(k, 36), { over: 0.09 }); }
  }
  // поодаль — дальше круга, но не дальше ста семидесяти от письма: у мест памяти бумага не падает (post.js MEMORY)
  for (let k = 0, i = N; i < N + BELT; k++) { const a = roll(k, 41) * TAU, r = 172 * Math.sqrt(roll(k, 42)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - YOU[0], z - YOU[1]) < WIDE + 4 || !far(x, z, 11)) continue; add(i++, x, z, when(z, k + 500)); }
  // двух-трёх ветер волочит на полшага
  for (const i of [4, 8, 31]) L[i].drag = 1;
  return L;
}
export const LEAVES = sow(), LAST_DOWN = Math.max(...LEAVES.map(q => q.at));

// ── счёт ──
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turn = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; };
// куда сносит: ветер берётся один раз — тот, что дул, когда посыпалось
const windOf = Q => (Q.mem.blow ??= { x: (Q.wx ?? 0.3) < 0 ? -1 : 1, k: cl(0.6 + 1.1 * (Q.wind ?? 0.3), 0.7, 1.5) });
// порывы после того, как всё легло: раз в восемь секунд, чуть больше секунды; к концу первой минуты ветер забыл о бумаге
const GUST = 8.2, gustAt = t => { const u = ((t - 11) % GUST + GUST) % GUST; return t < 11 || t > 78 || u >= 1.5 ? 0 : Math.sin(Math.PI * u / 1.5); };
// где лежит листок сейчас; кого волочёт — тех трижды, всякий раз короче
function lieAt(q, Q) {
  if (!q.drag) return [q.x, q.z, 0];
  const w = windOf(Q), n = [0, 1, 2].map(k => { const a = 11.25 + GUST * (k + (q.i % 2)); return ease(Q.t, a, a + (Q.calm ? 1.6 : 0.85)); }), d = 4.6 * n[0] + 3.4 * n[1] + 2.2 * n[2], go = Math.max(...n.map(u => Math.sin(Math.PI * u)));
  return [q.x + w.x * d, q.z - 0.5 * d, go];
}
// плоскость земли под листком: оси его ширины и высоты, лежащие на склоне, и нормаль; в складке земли листок лежит на её краях, а не тонет
function bed(q, x, z, Q) {
  const g = Q.ground, y = g(x, z), d = 1.1, sx = (g(x + d, z) - g(x - d, z)) / (2 * d), sz = (g(x, z + d) - g(x, z - d)) / (2 * d), c = Math.cos(q.yaw), s = Math.sin(q.yaw);
  const e1 = unit([c, sx * c - sz * s, -s]), n = unit([-sx, 1, -sz]), e2 = cross(n, e1); let up = 0; for (const [u, v] of [[HW, HH], [HW, -HH], [-HW, HH], [-HW, -HH]]) { const X = e1[0] * u + e2[0] * v, Z = e1[2] * u + e2[2] * v; up = Math.max(up, g(x + X, z + Z) - y - sx * X - sz * Z); }
  return { y: y + Math.min(up, 0.8), e1, e2, n };
}
const bedOf = (q, x, z, Q) => { const m = Q.mem.beds ||= [], b = m[q.i]; return b && b.x === x && b.z === z ? b : (m[q.i] = { x, z, ...bed(q, x, z, Q) }); };

// ── где листок и как повёрнут ── s — секунд до земли. p — середина, e1 — ширина, e2 — высота листа, n — та сторона, что ляжет кверху; k — прогиб, c — задранный уголок [сторона, сторона, высота]
export function poseOf(q, Q) {
  const [X, Z, go] = lieAt(q, Q), B = bedOf(q, X, Z, Q), s = q.at - Q.t, calm = !!Q.calm, arch = Math.max(0, -q.bow) * HH * HH / 2, FLOP = 0.34;
  let p = [X, B.y + 0.07 + q.over + arch, Z], { e1, e2, n } = B;
  const dir = [Math.cos(q.a), 0, Math.sin(q.a)];
  if (s <= 0) {                                                                            // лежит; в первые доли секунды — хлопается с ребра
    const u = cl(1 + s / 0.3), ax = unit(cross(dir, n)), th = FLOP * u * u + 0.42 * go, g = q.lift > 0.3 && !calm ? gustAt(Q.t) : 0, flap = g > 0 ? 0.5 * g * (0.5 + 0.5 * Math.sin(Q.t * 17 + q.i)) : 0;
    if (th > 1e-3) { e1 = turn(e1, ax, th); e2 = turn(e2, ax, th); n = turn(n, ax, th); p[1] += Math.sin(th) * 1.2 + go * 0.25; }
    const bed = u > 0 || go || q.over ? null : { p: [X, B.y + 0.05, Z], e1: B.e1, e2: B.e2, n: B.n, k: 0, c: null, size: 0.96, wn: null };
    return { p, e1, e2, n, k: q.bow + 0.14 * u, c: [...q.corner, (q.lift + flap) * smooth(1 - u)], size: 1, down: true, bed };
  }
  const w = windOf(Q), ax = cross(dir, [0, 1, 0]), soft = smooth(s / 1.1), slow = calm ? 0.55 : 1, ps = q.w * slow * s + q.ph;
  // вниз: у земли — своим шагом, выше — пачкой, всё быстрее
  let h = q.v * s + (s > 2.2 ? q.fall * (s - 2.2) * (s - 2.2) : 0), off = 0, th = 0, spin = 0, k = 0.14;
  if (q.kind === 'spin') { spin = TAU * q.rev * (calm ? 0.4 : 1) * (s - 0.5 * (1 - Math.exp(-s / 0.5))) * q.side; off = q.drift * q.side * (s - 0.4 * (1 - Math.exp(-s / 0.4))); th = 0.16 * Math.sin(ps); }
  else if (q.kind === 'slip') { const c = Math.cos(ps + 0.55 * Math.sin(ps * 2)); off = q.A * (Math.sin(ps) - Math.sin(q.ph)); th = q.tilt * c; h += 3.4 * Math.sin(2 * ps) * soft; k = 0.26 * Math.abs(c) - 0.04; }
  else { off = q.A * (Math.sin(ps) - Math.sin(q.ph)); th = q.tilt * Math.sin(ps); h += q.A * 0.3 * (1 - Math.cos(2 * ps)) / 2 * soft; k = 0.08 + 0.22 * Math.cos(2 * ps); }
  th = th * soft * (calm ? 0.6 : 1) + FLOP * (1 - soft); if (q.kind !== 'spin') off *= soft;
  const y = q.twist * slow * s * soft, bl = q.blow * w.k * s;
  if (y) { e1 = turn(e1, n, y); e2 = turn(e2, n, y); }
  if (spin) { e1 = turn(e1, e2, spin); n = turn(n, e2, spin); }
  if (th) { e1 = turn(e1, ax, th); e2 = turn(e2, ax, th); n = turn(n, ax, th); }
  const lean = q.kind === 'spin' ? unit(cross(e2, [0, 1, 0])) : dir;                       // вертящийся идёт поперёк своей оси
  p = [p[0] + lean[0] * off - w.x * bl, p[1] + h + 1.2 * Math.sin(FLOP) * (1 - soft), p[2] + lean[2] * off + 0.3 * bl];
  return { p, e1, e2, n, k: q.bow * (1 - soft) + mix(0.14, k, soft), c: null, size: smooth((q.S - s) / 1.7), down: false };
}

// ── лист ── точка (u, v) прогнутой плоскости, o — насколько над ней
function at(F, u, v, o = 0) {
  const k = F.k * v, flat = Math.abs(k) < 1e-3, a = flat ? v : Math.sin(k) / F.k, b = flat ? F.k * v * v / 2 : (1 - Math.cos(k)) / F.k, sn = Math.sin(k), cs = Math.cos(k); let up = o;
  if (F.c) { const q = Math.max(0, F.c[0] * u / HW + F.c[1] * v / HH - 0.7) / 1.3; up += F.c[2] * q * q; }
  const f = F.size, x = u * f, y = a * f, h = b * f, nn = up * f, { p, e1, e2, n } = F;
  return [p[0] + e1[0] * x + e2[0] * (y - sn * nn) + n[0] * (h + cs * nn), p[1] + e1[1] * x + e2[1] * (y - sn * nn) + n[1] * (h + cs * nn), p[2] + e1[2] * x + e2[2] * (y - sn * nn) + n[2] * (h + cs * nn)];
}
const cloth = (m, F, nu, nv, o, d = 0) => { const a = m.st8(o), b = m.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) m.vert(m.V(...at(F, mix(-HW, HW, i / nu), mix(-HH, HH, j / nv), d)), F.wn, a); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = b + j * (nu + 1) + i, D = A + nu + 1; m.i.push(A, A + 1, D + 1, A, D + 1, D); } };
const bar = (m, F, u0, u1, v0, v1, o, side = 1) => { const a = m.st8(o), b = m.p.length / 3, h = 0.02 * side; for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) m.vert(m.V(...at(F, u, v, h)), F.wn, a); m.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };

// ── набор ── [u0, u1, v0, v1]; букв не прочесть, но лежит там само письмо (thread_notes.js, 6): первое слово — крупно, буквами, дальше каждое слово своей длины, строка за строкой. Ни отреза, ни корешка, ни графы: это не бланк и не пропуск
const HEAD = [], TEXT = [], COARSE = [], BARS = [];
{
  const [first, ...rest] = THREAD_NOTES[6].text.split(/[^А-Яа-яЁё]+/).filter(Boolean), W = 0.205, GAP = 0.06; let u = -(first.length * (W + GAP) - GAP) / 2;
  [...first].forEach((c, k) => { HEAD.push([u, u + W, 0.9, 1.26, [0, 1, 2, 1, 0, 2][k % 6]]); u += W + GAP; });
  const CH = 0.082, L = [[]]; let x = 0; for (const w of rest) { const l = w.length * CH; if (x + l > 1.8) { L.push([]); x = 0; } L.at(-1).push([x - 0.9, Math.min(0.9, x - 0.9 + l)]); x += l + 0.1; }
  L.forEach((q, k) => { const v = 0.62 - k * 0.27, e = q.at(-1)[1]; for (const [a, z] of q) TEXT.push([a, z, v - 0.11, v]); COARSE.push([-0.9, e, v - 0.12, v + 0.01]); if (k % 2 === 0) BARS.push([-0.9, 0.86, v - 0.2, v]); });
}
// оборот — чертёж: дворец уступами. Лёг листок другим концом — и тот же чертёж уже котлован; слов об этом нет, в письме есть
export const FACE = { HEAD, TEXT };
export const PLAN = [[-0.96, 0.96, -1.3, -1.02], [-0.8, 0.8, -1.02, -0.58], [-0.6, 0.6, -0.58, -0.1], [-0.42, 0.42, -0.1, 0.4], [-0.26, 0.26, 0.4, 0.86], [-0.12, 0.12, 0.86, 1.2], [-0.035, 0.035, 1.2, 1.42]];
const LIT = []; PLAN.slice(1, 5).forEach(([a, b, c, d], n) => { const k = [7, 5, 4, 3][n]; for (let q = 0; q < k; q++) { const x = mix(a, b, (q + 0.5) / k); LIT.push([x - 0.022, x + 0.022, c + 0.07, d - 0.07]); } });      // пилястры: у каждого уступа свои
// e — точек кадра на единицу листа с учётом наклона: чего глаз не разберёт, того и не печатаем — иначе рябь
function print(m, F, face, e, id, side) {
  if (face === 'bare' || e < 2) return; const k = { ...BLACK, id }, w = { ...WHITE, id }, B = L => { for (const q of L) bar(m, F, q[0], q[1], q[2], q[3], k, side); };
  const letters = L => { for (const [a, b, c, d, cut] of L) { bar(m, F, a, b, c, d, k, side); if (cut) { const x = (a + b) / 2; bar(m, F, x - 0.035, x + 0.035, cut === 1 ? mix(c, d, 0.55) : c - 0.01, mix(c, d, cut === 1 ? 0.8 : 0.42), w, side * 1.9); } } };
  if (face === 'text') { if (e > 11) letters(HEAD); else B([[-0.88, 0.88, 0.92 - 0.1 * cl(6 - e), 1.3]]); B(e > 13 ? TEXT : e > 7 ? COARSE : e > 3.4 ? BARS : []); return; }
  B(PLAN); if (e > 12) for (const [a, b, c, d] of LIT) bar(m, F, a, b, c, d, w, side * 1.9);
}
const back = q => (q.up === 'text' ? (q.i % 4 ? 'plan' : 'bare') : 'text');

// ── в руке ── взятый листок поднимается к глазам, а прочитанный падает у ног, качнувшись раза полтора, — там и лежит (M.put). Ведёт это кадр (build): ход почты не знает, открыта ли бумага
const PICK = 0.32, DROP = 0.95;
function hand(Q) {
  const M = Q.mem, fx = Q.fx ?? 0, fz = Q.fz ?? -1; M.put ||= {};
  if (Q.held && !M.took) M.took = { i: M.cand ?? 0, t: Q.t };
  if (!Q.held && M.took) { const i = M.took.i, k = Object.keys(M.put).length; M.put[i] = { x: Q.ex + fx * 10 + 3 * (roll(i, 61) - 0.5), z: Q.ez + fz * 10 + 3 * (roll(i, 62) - 0.5), t: Q.t, over: 0.02 + 0.05 * (k % 6), from: [Q.ex + fx * 6, Q.ey - 6, Q.ez + fz * 6] }; SEE[SEE.length - 1] = [M.put[i].x, M.put[i].z, 4]; M.took = null; }
  return M;
}
const moved = (q, M) => { const f = M.put && M.put[q.i]; return f ? { ...q, x: f.x, z: f.z, over: f.over, drag: 0, at: f.t + DROP } : q; };
function lift(q, F, Q, M) {
  if (M.took && M.took.i === q.i) { const u = smooth((Q.t - M.took.t) / PICK), to = [Q.ex + (Q.fx ?? 0) * 5, Q.ey - 5, Q.ez + (Q.fz ?? -1) * 5]; return u >= 1 ? null : { ...F, p: F.p.map((v, i) => mix(v, to[i], u)), size: 1, down: false, bed: null }; }
  const f = M.put[q.i], u = f ? (Q.t - f.t) / DROP : 1; if (u >= 1) return F;
  const a = Math.sin(u * 9.4) * (1 - u) * 0.7, s = smooth(u), ax = [0, 0, 1], y = mix(f.from[1], F.p[1], 1 - (1 - u) * (1 - 0.3 * u));
  return { ...F, p: [mix(f.from[0], q.x, s) + a * 2.2, Math.max(y, F.p[1]), mix(f.from[2], q.z, s)], e1: turn(F.e1, ax, a), e2: turn(F.e2, ax, a), n: turn(F.n, ax, a), size: 1, down: false, bed: null };
}

// ближайший лежащий к точке в восемнадцати единицах перед странником
export function nearest(Q) {
  const M = Q.mem, x = Q.ex + (Q.fx ?? 0) * 18, z = Q.ez + (Q.fz ?? -1) * 18; let best = 0, bd = Infinity;
  for (const q0 of LEAVES) { const q = moved(q0, M); if (q.at > Q.t) continue; const [a, b] = lieAt(q, Q), d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; best = q.i; } }
  return best;
}
// пока хоть один в кадре, все на месте: круг у каждого листка, последний — у того, что упал у ног (странник мог унести его далеко)
const SEE = [...LEAVES.map(q => [q.x, q.z, q.drag ? 11 : 4]), [0, 0, 4]];
const aloft = Q => LEAVES.reduce((n, q) => { const s = q.at - Q.t; return n + (s > 0 && s < 5.5 && s < q.S ? 1 : 0); }, 0);

export const K = {
  warm: warmPlane, lands: PASS + 8, body: [[0, 0, 6]],                                       // первые уже у ног — их и берут, не дожидаясь своего
  air: { from: 1500, to: 1500, h: 330, w: 175, heads: HEADS },      // крокодил идёт на двадцати восьми метрах: ни башни на пути, ни памяти под крылом
  see: SEE,
  reach: 15,
  build(m, Q0) {
    if (flown(Q0.t) < 16) { buildPlane(over(m.push(), Q0), flown(Q0.t)); m.pop(); }
    const Q = since(Q0), M = hand(Q); if (!M.took) M.cand = nearest(Q);
    for (const q0 of LEAVES) {
      const q = moved(q0, M); if (q.at - Q.t > q.S) continue;                                                                                                // ещё не выпущен
      const F = lift(q, poseOf(q, Q), Q, M); if (!F || F.size < 0.02) continue;
      const v = [Q.ex - F.p[0], Q.ey - F.p[1], Q.ez - F.p[2]], d = Math.max(1, Math.hypot(...v)), id = m.id(), see = (v[0] * F.n[0] + v[1] * F.n[1] + v[2] * F.n[2]) / d; F.wn = m.D(...F.n); if (F.bed) F.bed.wn = F.wn;
      const near = d < 70, wide = F.c && near ? 4 : 1; cloth(m, F, wide, near || (!F.down && d < 130) ? 5 : F.down || d > 300 ? 1 : 2, { ...WHITE, id });
      if (F.down && near) { cloth(m, F, 4, 5, { ...BLACK, id }, -0.04); if (F.bed) cloth(m, F.bed, 1, 1, { ...BLACK, id }); }                                      // исподнее у лежащего — в тени, и земля под поднятым краем тоже
      print(m, F, see > 0 ? q.up : back(q), DOTS / d * F.size * Math.max(0.2, Math.abs(see)), id, see > 0 ? 1 : -1);
    }
  },
  // пока читают, место — то, откуда взяли: отвернулся — бумага закрылась
  take(Q0) { const Q = since(Q0), M = Q.mem, q = moved(LEAVES[M.took ? M.took.i : (M.cand = nearest(Q))], M), [x, z] = lieAt(q, Q); return [x, Q.ground(x, z) + 0.5, z]; },
  still: Q0 => { const Q = since(Q0); return Q.t > LAST_DOWN + 1 && !gustAt(Q.t) && !Q.held && !Q.mem.took && !Object.values(Q.mem.put || {}).some(f => Q.t - f.t < DROP + 0.5); },
  // мотор: v — приближается (+) или уходит (−); листки слышно, пока их много в воздухе
  loops: [
    { name: 'plane', every: Q => (flown(Q.t) < 14 ? 0.25 : 0), more: Q => { const [x, y, z] = planePos(Q), h = Q.head || 0, d = Math.hypot(x - Q.ex, y - Q.ey, z - Q.ez) || 1; return { v: ((x - Q.ex) * Math.sin(h) + (z - Q.ez) * Math.cos(h)) / d }; } },
    { name: 'flutter', every: Q => { const n = aloft(since(Q)); return n ? mix(0.4, 0.25, cl(n / 30)) : 0; }, more: Q => ({ v: cl(aloft(since(Q)) / 34) }) },
  ],
  voice(Q, name) {
    if (name === 'sheet') { const p = K.take(Q); return [p[0], p[1] + 2, p[2]]; }
    if (name === 'flutter' || (name === undefined && flown(Q.t) >= 14)) return [Q.ex * 0.6, Q.ey + 24, Q.ez * 0.6 + 14];
    return planePos(Q);
  },
  onRead: 'sheet',
};
