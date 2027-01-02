// ═══════════════════════════════════════
// СОВА НА ГЛОБУСЕ — кольцо 6, запад, 1820. Слова автора 01.01.2027: «главное в этой идее то, что под линейку нельзя натягивать сову»; «сова - живая и настоящая»; «двойное дно, случайные хтонические совпадения, которые
//   нужно отдельно подчёркивать красной чертой». Закон дня — weave/PHILOSOPHY_MAP.md §0¼; птица — way3_owl_bird.js.
//   Черта проходит здесь. Верхнее дно: «сова Минервы начинает свой полёт лишь с наступлением сумерек» — Гегель, предисловие к «Философии права»; книгу разослали в октябре 1820 года, на титуле 1821 (Й. Петерсен, «Die Eule der
//   Minerva in Hegels Rechtsphilosophie»): мысль опаздывает. Нижнее: «натянуть сову на глобус» — шутка конца XX века; выдумку признаёт за собой фантаст А. Лазарчук, прежде на глобус натягивали другое (mel.fm): мерка калечит.
//   Обе — о том, что делает с миром философия, и друг о друге не знают. Рядом, в газовом переулке, с прежних времён стоит ломбард «Минерва» с чучелом совы: «режим работы: с сумерек», «прилетела сама» (eggs_transfer.js).
//   Глобусы той поры: два полушария из папье-маше, по ним гипс, бумажные дольки и лак (Royal Museums Greenwich); у больших внутри деревянный остов (E-Perimetron, 2009). Самые большие, короля Людовика, с 1704 года и до
//   1715-го стояли в двух павильонах парка, в Марли (по выдаче поиска: BnF, techno-science.net), — и наш стоит на оси парка, разбитого по линейке (src/world/ensembles.js), среди пней, что пошли порослью.
//   Что видно: с дороги — толстая сова спит в деревянном кольце. Ближе — это глобус, и она на нём растянута от полюса до кольца: перья легли по клеткам сетки, стержень вдоль меридиана, тёмная полоса ровно на широте. У шеи их
//   втрое, к экватору не хватает, и между ними виден шар. Голова склонилась вместе с земной осью. Спит, дышит; раз в полминуты лапа ползёт по лаку — и перехватывает. Постоял рядом — приоткрыла один глаз, посмотрела, закрыла.
//   Что случается: в сумерки открывает глаза, поворачивает голову — голова и вертится вокруг оси, глобус стоит, — подбирает себя, и на латунном меридиане сидит просто птица. Бесшумно уходит над дорогой, вдоль башни, на север: к
//   ломбарду. Ночью глобус голый, и по лаку поперёк меридианов — борозды от когтей. Шар от её толчка доехал и встал, ровно на пять клеток. На рассвете она садится и, засыпая, расползается опять. Так каждый день; никто её не тянет.
//   Огонь: она улетает раньше. Шар чернеет, прогорает сверху, внутри пусто — одни обручи; сгорел крест под ними — упали на камень и стоят: сетка цела, мерить ею нечего. А на рассвете прилетает сова и садится на них спать — как
//   спят совы: натягивать её больше не на что.
// Наше: сова раза в полтора крупнее самого крупного филина; шар без берегов и имён; обручи внутри железные; ломбард, куда она летит. Чего мир не говорит: кто на кого натянут; её ли чучело в витрине.
// Оси вещи: x — восток, z — юг; сова смотрит к дороге (TURN). Чистый модуль (test/way3_owl.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { R, TILT, PERCH, TAU, DEG, STEP, T, NIGHT, BONE, add, sub, cross, unit, sph, perched, flying, wings } from './way3_owl_bird.js';
import { BODY as BULK } from './soundgrain.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt, timeOf } from './burn.js';

// TURN — куда она смотрит: к дороге, навстречу идущему из городка; H — середина шара над камнем; IN…OUT — деревянное кольцо; STONE — круглый камень под ножками
export const OW = { AT: [4044, 11750], TURN: 2.498, H: 14.8, IN: 10.55, OUT: 13.2, STONE: 15.2 };
const { H } = OW, CT = Math.cos(OW.TURN), ST = Math.sin(OW.TURN);
const SEEN = new WeakMap(), ground = g => { let q = SEEN.get(g); if (!q) SEEN.set(g, q = level(g)); return q; };                    // [верх камня, самая низкая земля под ним]
const level = g => { let hi = g(0, 0), lo = hi; for (let k = 0; k < 16; k++) { const v = g(Math.sin(k / 16 * TAU) * OW.STONE, Math.cos(k / 16 * TAU) * OW.STONE); hi = Math.max(hi, v); lo = Math.min(lo, v); } return [hi + 0.45, lo]; };
const inFrame = (m, g, f) => { m.push().move(0, ground(g)[0], 0).rotY(OW.TURN); f(m); m.pop(); return m; };
const onAxis = (m, f, turn = 0) => { m.push().move(0, H, 0).rotZ(-TILT).rotY(turn); f(m); m.pop(); };

// ── камень под ногами ──
function stone(m, g) {
  const [y, lo] = ground(g), r = OW.STONE, n = 30; m.push();
  m.lathe([[r + 0.5, lo - 2], [r + 0.5, y - 0.8], [r, y - 0.3]], n, { ...T(0.5), id: m.id() });
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.2, b = (k + 1) / 10 * TAU + 0.2, P = (q, u) => [Math.sin(u) * q, y, Math.cos(u) * q], o = T(0.62 + 0.14 * roll(k, 3), { id: m.id() }); for (let j = 0; j < 3; j++) { const u = mix(a, b, j / 3), v = mix(a, b, (j + 1) / 3); m.quad([Math.sin(u) * r, y - 0.3, Math.cos(u) * r], [Math.sin(v) * r, y - 0.3, Math.cos(v) * r], P(6, v), P(6, u), o); } }
  m.poly(Array.from({ length: 12 }, (_, k) => [Math.sin(k / 12 * TAU) * 6, y, Math.cos(k / 12 * TAU) * 6]), T(0.66)); m.pop(); return m;
}
// ── подставка ── четыре точёные ножки, крест, на нём кольцо: по дереву — бумажная полоса с делениями
const LEG = [[0.95, 0], [1.25, 0.5], [1.1, 1.1], [0.62, 1.6], [0.7, 2.3], [1.15, 3.1], [1.3, 4.6], [1.0, 7.4], [0.66, 10], [0.95, 11], [0.72, 11.7], [1.25, 12.6], [1.35, 13.9]];
function stand(m) {
  const wood = T(0.34), r = 11.9, y0 = H - 0.55, y1 = H + 0.5, n = 48;
  for (let k = 0; k < 4; k++) { const a = TAU / 8 + k * TAU / 4; m.push().move(Math.sin(a) * r, 0, Math.cos(a) * r).lathe(LEG, 10, { ...wood, smooth: true, id: m.id() }).pop(); }
  for (const s of [0, 1]) { m.push().rotY(TAU / 8 + s * TAU / 4); m.box(-0.55, 2.1, -r, 0.55, 3.2, r, { ...T(0.3), id: m.id() }); m.pop(); } m.push().move(0, 3.1, 0).lathe([[1.7, 0], [1.9, 0.5], [1.2, 1], [0.7, 1.5]], 12, { ...T(0.4), smooth: true, cap: 'u' }).pop();
  const ringAt = (q, y) => Array.from({ length: n }, (_, k) => [Math.sin(k / n * TAU) * q, y, Math.cos(k / n * TAU) * q]), A = ringAt(OW.IN, y0), B = ringAt(OW.OUT, y0), E = ringAt(OW.OUT + 0.25, (y0 + y1) / 2), F = ringAt(OW.OUT, y1), M = ringAt(12.35, y1), G = ringAt(OW.IN, y1), id = m.id(), top = m.id(), ins = m.id(), rim = m.id();
  for (let k = 0; k < n; k++) { const q = (k + 1) % n; m.quad(B[k], B[q], E[q], E[k], { ...wood, id }); m.quad(E[k], E[q], F[q], F[k], { ...T(0.42), id }); m.quad(F[k], F[q], M[q], M[k], { ...T(0.4), id: rim }); m.quad(M[k], M[q], G[q], G[k], { ...T(0.86), id: top }); m.quad(G[k], G[q], A[q], A[k], { ...T(0.2), id: ins }); m.quad(A[k], A[q], B[q], B[k], { ...T(0.16), id }); }
  const tick = (a, r0, r1, w) => { const s = Math.sin(a), c = Math.cos(a), y = y1 + 0.05; m.quad([s * r1 - c * w, y, c * r1 + s * w], [s * r1 + c * w, y, c * r1 - s * w], [s * r0 + c * w, y, c * r0 - s * w], [s * r0 - c * w, y, c * r0 + s * w], { ...NIGHT, id: top }); };
  for (let k = 0; k < 72; k++) tick(k / 72 * TAU, k % 6 ? 11.4 : 10.8, 12.1, k % 6 ? 0.06 : 0.11);
}
// ── латунный меридиан ── стоит ребром поперёк взгляда с дороги; в нём ось, и на нём она сидит, когда она птица
const HOOP = { A: R + 0.35, B: PERCH, W: 0.3 };
function meridian(m, bare = false, soot = false) {
  const n = 56, { A, B, W } = HOOP, P = (r, k, z) => { const a = k / n * TAU; return [Math.sin(a) * r, Math.cos(a) * r, z]; }, id = m.id(), f = m.id(), q0 = soot ? 0.35 : 1;
  for (let k = 0; k < n; k++) { const q = k + 1; m.quad(P(B, k, W), P(A, k, W), P(A, q, W), P(B, q, W), { ...T(0.78 * q0), id: f }); m.quad(P(A, k, -W), P(B, k, -W), P(B, q, -W), P(A, q, -W), { ...T(0.78 * q0), id: f }); m.quad(P(B, k, -W), P(B, k, W), P(B, q, W), P(B, q, -W), { ...T(0.6 * q0), id }); m.quad(P(A, k, W), P(A, k, -W), P(A, q, -W), P(A, q, W), { ...T(0.3 * q0), id }); }
  if (bare) return; m.push().rotZ(-TILT); for (const s of [1, -1]) m.push().rotX(s > 0 ? 0 : Math.PI).move(0, R - 0.4, 0).lathe([[0.34, 0], [0.34, 1.9], [0.16, 2.1]], 8, { ...T(0.5), smooth: true }).pop(); m.pop();
}
// ── шар ── меридианы и широты врезаны через пятнадцать градусов. Больше на нём ничего нет: ни берегов, ни имён
function ball(m, line = 0.011, inside = false) {
  const J = [], K = []; for (let j = 12; j >= 0; j--) { const a = j * STEP; if (j === 12) J.push([Math.PI - 0.001, 0]); else if (j === 0) J.push([0.001, 1]); else J.push([a + line, 1], [a - line, 0]); } for (let c = 0; c < 24; c++) K.push(c * STEP - line, c * STEP + line);
  const field = T(0.25), id = m.id(); m.loft(J.map(([a]) => K.map(b => sph(R, a, b))), { id, inks: (k, j) => (k % 2 === 0 || J[j][1] ? BONE : field) });
  if (inside) { const q = R - 0.45, o = T(0.09, { id: m.id() }); for (let j = 0; j < 12; j++) for (let c = 0; c < 24; c++) { const P = (a, b) => sph(q, Math.max(0.001, Math.min(Math.PI - 0.001, a * STEP)), b * STEP); m.quad(P(j, c), P(j, c + 1), P(j + 1, c + 1), P(j + 1, c), o); } }      // бумага и гипс изнутри: видно, когда верх прогорел
  return id;
}
// ── царапины ── от когтей, поперёк меридианов. Днём лапы съезжают врозь, каждая в свою сторону, — отсюда пара; за ночь шар от её толчка уходит на TURN клеток, и назавтра пара ложится рядом с прежними. Связка: [где по кругу, от полюса, длина дуги, вниз, глубина, сколько когтей] — градусы
export const CELLS = 5;
const RAKES = Array.from({ length: 5 }, (_, i) => { const c = -CELLS * 15 * i, q = k => roll(i, k); return [[c + 9 + 5 * q(1), 57 + 6 * q(2), 31 + 12 * q(3), 8 + 7 * q(4), 1.05 - 0.07 * i, 3], [c - 9 - 5 * q(5), 56 + 7 * q(6), -31 - 12 * q(7), 8 + 7 * q(8), 1.05 - 0.07 * i, 3], q(9) < 0.5 ? [c + 4 + 9 * q(10), 36 + 7 * q(11), 30 + 10 * q(12), 14, 0.8, 3] : [c - 4 - 9 * q(10), 36 + 7 * q(11), -30 - 10 * q(12), 14, 0.8, 3], [c + 30 * (q(13) - 0.5), 70 + 4 * q(14), (q(15) < 0.5 ? -1 : 1) * (15 + 8 * q(16)), 3, 0.5, 2]]; }).flat();
function claws(m, id) {
  const J = 9; RAKES.forEach(([b0, a0, len, dip, deep, n], r) => { for (let k = 0; k < n; k++) {
    const mid = (n - 1) / 2, off = (k - mid) * 4.9, l = len * (1 - 0.14 * Math.abs(k - mid) - 0.14 * roll(r, k + 7)), P = []; for (let j = 0; j <= J; j++) { const t = j / J, a = (a0 + off + 0.9 * roll(r, k) + dip * t ** 1.6) * DEG, b = (b0 + 2 * roll(r, k + 3) + l * t / Math.sin(a) * (1 - 0.06 * t)) * DEG; P.push([a, b, deep * 0.25 * Math.min(1, t / 0.06 + 0.1) * (1 - t) ** 0.8 * (0.8 + 0.4 * roll(j, r * 5 + k))]); }
    for (const [e, w, ink] of [[0.03, 0.14, NIGHT], [0.07, 0, BONE]]) for (let j = 0; j < J; j++) { const A = P[j], B = P[j + 1], pa = sph(R + e, A[0], A[1]), pb = sph(R + e, B[0], B[1]), t = unit(sub(pb, pa)), q = cross(unit(pa), t), wa = A[2] + w * Math.min(1, A[2] * 12), wb = B[2] + w * Math.min(1, B[2] * 12); m.quad(add(pa, q, -wa), add(pb, q, -wb), add(pb, q, wb), add(pa, q, wa), { ...ink, id }); }
  } });
}

// ══ РАСПОРЯДОК ══ день спит; сумерки — просыпается, подбирает себя и улетает; ночью глобус голый; на рассвете садится и, пока засыпает, расползается опять. Часы мира, а не странника: так каждый день.
//   WAKE — секунды от пробуждения; DUSK — с какой фазы она ждёт, нет ли кого, и с какой уходит и без него; DAWN — вылет обратно. Сутки — SEC секунд
export const WAKE = { EYES: [0.2, 1.3], LOOK: [2.4, 5.8], GATHER: [6, 9.6], ROUSE: [9.3, 11], LEAN: 11.8, LEAP: 12.8 }, DUSK = [0.435, 0.52], DAWN = 0.935, SEC = 720;
const QUICK = 4.6;                                          // огонь близко — то же самое, но втрое быстрее
const bump = (e, at, w) => { const u = (e - at) / w; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; };
export function wakePose(e, calm = false) {
  const { EYES, LOOK, GATHER, ROUSE, LEAN, LEAP } = WAKE, blink = Math.max(bump(e, 2, 0.28), bump(e, 5.8, 0.26), bump(e, 11.3, 0.24)), u = (e - LOOK[0]) / (LOOK[1] - LOOK[0]), turn = smooth(u / 0.27), over = smooth((u - 0.4) / 0.34), home = smooth((u - 0.82) / 0.18), r = (e - ROUSE[0]) / (ROUSE[1] - ROUSE[0]), env = r > 0 && r < 1 ? Math.sin(Math.PI * r) ** 0.7 : 0;
  return { s: smooth((e - GATHER[0]) / (GATHER[1] - GATHER[0])), lid: EYES.map(t => smooth((e - t) / 0.7) * (1 - blink)), yaw: (-1.9 * turn + 2.8 * over) * (1 - home), nod: -0.06 * turn * (1 - home), fluff: 1.1 * env, shake: calm ? 0 : 0.17 * env * Math.sin((e - ROUSE[0]) * TAU * 5.5), lean: 0.8 * smooth((e - LEAN) / (LEAP - LEAN)), ears: smooth((e - 0.4) / 1.6), open: smooth((e - LEAP + 0.3) / 0.3) };
}
// путь: точки — от места, на восток и на юг; средняя — высота над землёй места. Туда — над дорогой, вдоль башни и на север, к переулку, где ломбард «Минерва» (st_125): он открыт с сумерек. Обратно — тем же небом и кругом, чтобы сесть лицом к дороге
const track = P => { const Q = spline(P, 8), L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(...sub(Q[i], Q[i - 1]))); const all = L[L.length - 1]; return { all, at: s => { const v = cl(s, 0, all); let a = 0, b = L.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (L[c] <= v) a = c; else b = c; } const k = (v - L[a]) / (L[b] - L[a] || 1); return [0, 1, 2].map(i => mix(Q[a][i], Q[b][i], k)); } }; };
const BODY = 34.2, LANE = [[-117, 15, -1060], [-70, 32, -800], [10, 47, -520], [72, 48, -340], [104, 44, -230]], AWAY = track([[0, BODY, 0], [5, BODY + 1.6, -7], [14, 39.5, -19], [32, 41, -46], [60, 38.5, -92], [88, 40, -152], ...LANE.slice().reverse()]), HOME = track([...LANE, [106, 42, -140], [92, 42, -55], [64, 40, 14], [26, 37, 54], [-14, 35, 62], [-38, 33, 42], [-25, 31.5, 17], [-7, 33, 5], [0, BODY, 0]]);
export const FLY = { V: 70, V0: 20, TAU: 1.15 }; const gone = t => FLY.V * t - (FLY.V - FLY.V0) * FLY.TAU * (1 - Math.exp(-t / FLY.TAU)), timeFor = s => { let a = 0, b = 60; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (gone(c) < s) a = c; else b = c; } return a; };
export const OUT_S = timeFor(AWAY.all), IN_S = timeFor(HOME.all);
// где она в воздухе: t — секунд от прыжка, или, back, до посадки
const BEATS = [[0, 1.5], [3.6, 1.1], [7.9, 1.1], [12.4, 1.1]];
export function flightAt(t, back = false) {
  const P = back ? HOME : AWAY, s = back ? P.all - gone(Math.max(0, t)) : gone(Math.max(0, t)), p = P.at(s), a = P.at(s - 3), b = P.at(s + 3), c = P.at(s - 14), d = P.at(s + 14), dir = sub(b, a), yaw = Math.atan2(dir[0], dir[2]), ya = Math.atan2(p[0] - c[0], p[2] - c[2]), yb = Math.atan2(d[0] - p[0], d[2] - p[2]), turn = Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya));
  let amp = 0, ph = 0; for (const [b0, l] of back ? [[0.1, 1.5], ...BEATS.slice(1)] : BEATS) { const u = (t - b0) / l; if (u > 0 && u < 1) { amp = 0.72 * Math.min(1, u / 0.12, (1 - u) / 0.25); ph = (t - b0) * 2.9 * TAU; } }
  const flare = back ? smooth(1 - t / 1.3) : 0, rise = back ? 0 : smooth(1 - t / 0.5), full = smooth(1 - t / 0.55);
  return { p, yaw, pitch: Math.atan2(dir[1], Math.hypot(dir[0], dir[2])) * 0.8 + 1 * flare + 0.8 * rise, roll: cl(-turn * 0.9, -0.75, 0.75), el: 0.12 + amp * Math.sin(ph + 0.6) + 0.35 * flare, lag: -0.5 * amp * Math.cos(ph + 0.4) - 0.05, open: 1, legs: back ? smooth((1.9 - t) / 1.1) : 0, fan: 0.1 + 0.12 * flare + 0.08 * rise, full };
}
// ── где она сейчас ── mode: sleep, wake, fly, gone, dawn. at — миг начала, quick — от огня; turns — на сколько клеток шар уже повернулся от её толчков, push — миг последнего
const S0 = { mode: null, at: 0, t: 0, p: 0, quick: false, left: -1e9, turns: 0, push: -1e9, fled: false }; export const S = { ...S0 }, forget = () => Object.assign(S, S0);
export function stepOwl(t, p, { near = false, due = Infinity } = {}) {
  S.t = t; S.p = p;   const go = (mode, quick = false) => Object.assign(S, { mode, at: t, quick }); if (S.at > t + 1 || (['wake', 'fly'].includes(S.mode) && t - S.at > 40)) S.mode = null;
  const day = p < DUSK[1] || p >= 1; if (S.mode === null) go(p >= DAWN ? 'dawn' : day ? 'sleep' : 'gone');
  if (S.mode === 'wake') { if ((t - S.at) * (S.quick ? QUICK : 1) >= WAKE.LEAP) { go('fly', S.quick); S.left = t; if (S.quick) S.fled = true; else { S.push = t; S.turns += CELLS; } } return; }
  if (S.mode === 'fly') { if (t - S.at > OUT_S) go('gone', S.quick); return; }
  if (due < 150) { if (S.mode === 'sleep' || S.mode === 'dawn') go(near || S.mode === 'sleep' ? 'wake' : 'gone', true); return; }          // огонь: раньше него
  if (S.fled) { if (p < DAWN) { if (S.mode !== 'gone') go('gone'); return; } S.fled = false; }
  if (p >= DAWN) { if (S.mode !== 'dawn') go('dawn'); return; } if (S.mode === 'dawn' || (S.mode === 'gone' && p < DUSK[0])) go(day ? 'sleep' : 'gone');
  if (S.mode === 'sleep' && p >= DUSK[0]) { if (t - S.left < 200) go('gone'); else if (near) go('wake'); else if (p >= DUSK[1]) go('gone'); }
}
// поворот шара: от толчка он едет и с минуту успокаивается, ровно на пять клеток
export const spinAt = t => (S.turns - CELLS * Math.exp(-Math.max(0, t - S.push) / 4.5) * (S.push > -1e8 ? 1 : 0)) * STEP, turning = t => t - S.push < 24;
// сон: дышит; раз в полминуты одна лапа ползёт по лаку и перехватывает. [сползла 0…1, лапа, миг перехвата]
export const SLIP = { PER: 27, DOWN: 4.2, UP: 0.22 };
export function slipAt(t) { const n = Math.floor(t / SLIP.PER), u = t - n * SLIP.PER - 3 - 14 * roll(n, 5), i = roll(n, 9) < 0.5 ? 0 : 1, k = 0.55 + 0.45 * roll(n, 7); return [u < 0 || u > SLIP.DOWN + SLIP.UP ? 0 : u < SLIP.DOWN ? k * smooth(u / SLIP.DOWN) : k * (1 - smooth((u - SLIP.DOWN) / SLIP.UP)), i, n, u]; }
// рассвет: секунд от вылета; сперва летит, потом сидит и, засыпая, расползается — по выдоху
export const LAND = IN_S, SAG = [IN_S + 5.5, (1 - DAWN) * SEC - 1.5];
export function dawnPose(e) { const u = cl((e - SAG[0]) / (SAG[1] - SAG[0])) * 5, n = Math.floor(u), f = u - n, nod = smooth((e - LAND - 2.6) / 2.4); return { s: 1 - (n + smooth(f / 0.62)) / 5 * (u >= 5 ? 0 : 1) - (u >= 5 ? 1 : 0), lid: [0, 1].map(i => (1 - smooth((e - LAND - 2.2 - 1.1 * i) / 1.6)) * (1 - bump(e, LAND + 1.1, 0.25))), yaw: 0, nod: 0.12 * nod, fluff: 0.5 * bump(e, LAND + 1.2, 1.2), shake: 0, lean: 0.55 * smooth(1 - (e - LAND) / 0.7), ears: 1 - nod, open: smooth(1 - (e - LAND) / 0.45) }; }

// слышно: когти по лаку, перья, лапы на латунь, ось. В полёте — ничего. Густое тело — мод вразброс: две-три чистые слышны звонком и клавишей (postsound.js)
const thick = (R, n, lo, hi, tau, d = 0.5, tilt = 0.4) => Array.from({ length: n }, (_, i) => { const f = lo * (hi / lo) ** ((i + R(0, 1)) / n); return [f, (lo / f) ** tilt * R(0.35, 1) * (R(0, 1) < 0.5 ? -1 : 1), tau * (lo / f) ** d]; }), heap = u => 0.5 - 0.5 * Math.cos(Math.PI * u);
const SCRAPE = [0.55, b => b.grit(1, 320, 1100, 6200, 0.35, 0.3, 0, heap).hiss(0.3, 900, 5200, 0.3, 0, 0.4, 1, 160).rub(0.5, thick(b.R, 14, 500, 4200, 0.008), u => 190 - 60 * u, 0.28)];
const RUFF = [1.5, b => { for (let k = 0; k < 10; k++) { const t = 0.02 + k * 0.125 + b.R(-0.03, 0.03), a = Math.sin(Math.PI * (k + 1) / 11); b.hit(0.5 * a, thick(b.R, 12, 80, 1100, 0.016, 0.6, 0.7), 6, t).hiss(0.7 * a, u => 200 + 240 * u, u => 1100 + 700 * Math.sin(Math.PI * u), 0.1, t, 0.35, 1.4).grit(0.3 * a, 26, 600, 3200, 0.5, 0.08, t, heap); } }];
const TICK = [0.35, b => { for (const [t, a] of [[0.004, 1], [0.05, 0.6], [0.085, 0.5]]) b.hit(a, thick(b.R, 24, 500, 6800, 0.008, 0.5, 0.3), 0.5, t); }];
const GROAN = [2.3, b => { for (const [t, l, a, r0, r1, r2] of [[0, 0.75, 1, 26, 62, 30], [0.95, 0.6, 0.6, 40, 48, 20], [1.75, 0.4, 0.3, 30, 26, 14]]) b.rub(a, BULK.hinge, u => (u < 0.5 ? r0 + (r1 - r0) * u * 2 : r1 + (r2 - r1) * (u * 2 - 1)), l, t, u => Math.sin(Math.PI * u) ** 0.5, 0.08); }];        // та же петля, что у дверей и ставен
export const _grain = { 'когти': SCRAPE, 'перья': RUFF, 'села': TICK, 'скрип_глобуса': GROAN };                       // для проверок
const eyeIn = (E, y) => { const h = (E.y ?? 21) - y; return [E.x * CT - E.z * ST, h, E.x * ST + E.z * CT]; };
// что она делает в этот миг: сидит (sit) или летит (soar); bare — шара под ней больше нет, сидит на обручах просто птицей. Отдаёт, что слышно
function owl(t, p, E, D, mem, { sit, soar }, bare = false) {
  const k = S.quick ? QUICK : 1, e = S.mode === 'dawn' ? (p - DAWN) * SEC : (t - S.at) * k, br = 0.5 - 0.5 * Math.cos(t * TAU / 4.7), ev = [];
  if (S.mode === 'sleep') {
    // подошёл и стоит — приоткрывает один глаз, смотрит и закрывает
    if (D < 46 && (E.still || 0) > 5 && !(t < (mem.peek ?? -1e9) + 45)) mem.peek = t; const [v, i, n, u] = slipAt(t), q = t - (mem.peek ?? -1e9), noon = 0.8 * smooth((AIR.noon - 0.35) / 0.3), wet = AIR.rain > 0.2, lid = Math.max(noon, 0.62 * smooth(q / 0.9) * (1 - smooth((q - 3) / 1.1)) * (q > 0 ? 1 : 0));      // красный полдень — не сумерки: смотрит, но не летит
    if (!bare && !wet && !(noon > 0) && u > SLIP.DOWN && u < SLIP.DOWN + 0.5 && mem.n !== n) { mem.n = n; ev.push('scrape'); }      // доползла — и перехватила: когти по лаку
    sit({ s: bare ? 1 : 0, br, slip: bare ? null : i ? [0, v] : [v, 0], lid: [lid, noon], ears: noon, nod: bare ? 0.16 + 0.02 * br : 0.03 * br, fluff: bare ? 0.25 + 0.1 * br : 0, open: 0 });
  } else if (S.mode === 'wake') { const P = wakePose(e, !!E.calm); if (e > WAKE.ROUSE[0] && mem.r !== S.at) { mem.r = S.at; ev.push('ruff'); } if (bare) P.s = 1; sit({ ...P, br: br * (1 - P.s) }); }
  else if (S.mode === 'fly') { soar(flightAt(t - S.at), smooth(1 - (t - S.at) / 1.4)); if (!bare && !S.quick && mem.f !== S.at) { mem.f = S.at; ev.push('groan'); } }
  else if (S.mode === 'dawn') { if (e < LAND) { soar(flightAt(LAND - e, true), smooth(1 - (LAND - e) / 1.4)); mem.l = 0; } else { if (e - LAND < 0.5 && mem.l !== 1) ev.push('tick'); mem.l = 1; const P = dawnPose(e); if (bare) { P.s = 1; P.fluff = Math.max(P.fluff, 0.25 * P.nod / 0.12); } sit({ ...P, br: br * (1 - P.s) }); } }
  return ev;
}
// крылья у сидящей: раскрывает за миг до прыжка и складывает, едва села
const seat = (m, P, eye, D) => { perched(m, { eye, D, ...P }); if (P.open > 0.02 && P.s > 0.9) { m.push().move(0, PERCH, 0).rotX(P.lean || 0).move(0, 5.9, -0.4).rotX(-Math.PI / 2); wings(m, { open: P.open, el: 0.25, lag: 0.1, D, root: 3.6 }); m.pop(); } };
const air = (m, q, E, off, k) => { const p = add(q.p, off, k); m.push().move(...p).rotY(q.yaw).rotX(-q.pitch).rotZ(q.roll); flying(m, { ...q, D: Math.hypot(E.x - p[0], (E.y ?? 21) - p[1], E.z - p[2]) }); m.pop(); };
const LOUD = { scrape: ['сова когти', SCRAPE, 110, 0.04], ruff: ['сова встряхнулась', RUFF, 140, 0.03], groan: ['глобус едет', GROAN, 200, 0.035], tick: ['сова села', TICK, 150, 0.03] };
const hark = (E, ev, n = 0) => { for (const q of ev) { const [key, make, r, lv] = LOUD[q]; sound(E, key, make, 0, 0, { R: r, lv, rate: q === 'groan' ? 0.8 : 0.93 + 0.14 * roll(n, 3) }); } };
export function liveOwl(m, tk, E, g, mem) {
  const t = tk / 60, p = E.phase ?? 0.3, D = Math.hypot(E.x, E.z), y = ground(g)[0] + H, eye = eyeIn(E, y); stepOwl(t, p, { near: !E.seam && !E.paper && (D < 220 || (D < 420 && -(E.x * (E.fx || 0) + E.z * (E.fz || 0)) > 0.6 * D)), due: E.due ?? Infinity });       // идущего к ней, кто на неё смотрит, замечает издали: пока дойдёт, она уже птица
  const ev = owl(t, p, E, D, mem, { sit: P => { m.push().move(0, y, 0).rotY(OW.TURN); seat(m, P, eye, D); m.pop(); }, soar: q => air(m, q, E, [0, 0, 0], 0) }); if (!E.paper && D < 240) hark(E, ev, mem.n || 0); return ev;      // что слышно — проверкам
}
let whole = null; export function liveBall(m, tk, E, g) { if (!whole) { whole = new Mesh(); claws(whole, ball(whole)); } inFrame(m, g, () => onAxis(m, () => m.stamp(whole), spinAt(tk / 60))); }          // шар собран раз: дальше его только поворачивают

// ══ ОГОНЬ ══ шар из бумаги и гипса: срез идёт сверху, внутри пусто, одни обручи. Кольцо и крест сгорели — обручи падают на камень, докатываются и стоят: сетка цела, мерить ею нечего.
//   Сова улетела раньше. На рассвете возвращается и сидит на обручах, как сидят совы: натягивать её больше не на что.
//   WHEN — через сколько единиц пути огня под обручами ничего не остаётся (тем же счётом, что в мире: test/way3_owl.mjs); FALL — сколько падать, ROLL — куда укатятся
export const WHEN = 46; const FALL = H - PERCH, DROP = Math.sqrt(2 * FALL / 140), ROLL = [-2.6, 1.3]; let b0 = null, far = 1e9, hour = 0.3, past = null; const ashMem = {};
const passed = () => burnNow() - (b0 ??= burnAt(...OW.AT)), since = u => timeOf(burnNow()) - timeOf(b0 + u);
// секунд с той минуты → [насколько ниже, сколько прокатились 0…1]
export const fallOf = s => { const u = s - DROP; return s <= 0 ? [0, 0] : u < 0 ? [FALL * (s / DROP) ** 2, 0.12 * s / DROP] : [FALL - 0.5 * Math.abs(Math.sin(u * 9)) * Math.exp(-u * 4.5), 1 - 0.88 * Math.exp(-u * 2.1) * Math.cos(u * 3.4)]; };
const KIT = {}, hoops = soot => (KIT[soot] ||= (() => { const q = new Mesh(), ink = T(soot ? 0.17 : 0.3, { emis: 0.03 }), r = R - 0.55, ring = f => q.tube(Array.from({ length: 31 }, (_, k) => f(k / 30 * TAU)), 0.19, 4, { ...ink, id: q.id() }); for (let k = 0; k < 6; k++) ring(a => sph(r, a, k * TAU / 12)); for (const a of [60, 90, 120]) ring(b => sph(r, a * DEG, b)); q.tube([[0, -R - 0.9, 0], [0, R + 0.9, 0]], 0.3, 6, { ...ink, id: q.id(), cap: true }); return q; })());
const CLANG = [1.6, b => b.hit(1, [[214, 0.8, 0.28], [531, 0.7, 0.22], [918, 0.5, 0.16], [1490, 0.35, 0.1], [2310, 0.2, 0.06]], 1.1).hit(0.5, [[243, 0.8, 0.22], [601, 0.6, 0.16], [1120, 0.4, 0.1]], 1, 0.19).hit(0.3, [[229, 0.8, 0.2], [560, 0.5, 0.14]], 1.2, 0.41)];
export function flowIron(m, g) {
  const F = passed(), s = since(WHEN), [dy, k] = fallOf(s), y0 = ground(g)[0], x = ROLL[0] * k, z = ROLL[1] * k, y = y0 + H - dy, q = { x: 0, y: 21, z: far, yaw: 0, still: 0 };
  m.push().move(x, y, z).rotZ(-ROLL[0] * k / PERCH).rotX(ROLL[1] * k / PERCH).rotY(OW.TURN); meridian(m, true, F > 20); m.rotZ(-TILT); m.stamp(hoops(F > 30)); m.pop();
  if (past !== null && past < WHEN && F >= WHEN && F - past < 4 && far < 460) sound(q, 'обручи упали', CLANG, 0, 0, { R: 460, lv: 0.1, at: DROP }); past = F;
  if (F < WHEN + 30) { if (S.mode !== 'fly') { if (S.mode !== 'gone' || !S.fled) Object.assign(S, { mode: 'gone', at: 0, fled: F > -2 && far < 1e8 && S.t > 0 ? true : S.fled }); return m; } }
  const t = AIR.t || 0; if (S.t > t + 5) S.at -= S.t - t; stepOwl(t, hour, { near: far < 260 }); const E = { ...q, calm: AIR.calm }, D = Math.min(far, 400), off = [x, -dy, z], ev = owl(t, hour, E, D, ashMem, { sit: P => { m.push().move(x, y, z).rotY(OW.TURN); seat(m, P, null, D); m.pop(); }, soar: (v, w) => air(m, v, E, off, w) }, true); hark(E, ev); return m;
}

export function buildOwl(m, g, o = {}) { return inFrame(m, g, () => { stand(m); if (o.hot) onAxis(m, () => claws(m, ball(m, 0.011, true)), S.turns * STEP); }); }
export function buildStone(m, g) { return stone(m, g); }
export function buildIron(m, g, o = {}) { if (o.hot) return m; m.push().move(0, ground(g)[0] + H, 0).rotY(OW.TURN); meridian(m); m.pop(); return m; }
export const buildBall = m => m;                            // его ведёт живая часть, а в огне — вместе с подставкой (buildOwl)
// упор один — по камню: стоит и после огня. Тополя у дороги вынуты три: один закрывал её от идущего из городка, два — от идущего домой
export const ROWS = [
  ['path_owl', OW.AT, {}, buildOwl, 1, [0, 0], [], [-20, 20, -20, 20], { live: liveOwl, lives: [], own: d => (S.mode === 'sleep' ? (d < 60 ? 1 : d < 200 ? 3 : 20) : S.mode === 'gone' ? 20 : 0), view: [62, 15], clears: [[78, 90, -78, -64], [-82, -70, -14, 0], [-108, -96, 5, 17]] }],
  ['path_owl_stone', OW.AT, { stone: true, of: 'path_owl' }, buildStone, 1, [0, 0], [[0, 0, 16.6]], null, {}],
  ['path_owl_ball', OW.AT, { stone: true, of: 'path_owl' }, buildBall, 1, [0, 0], [], null, { live: liveBall, lives: [], own: d => (turning(S.t) ? (d < 500 ? 0 : 4) : S.mode === 'wake' ? 2 : S.p > 0.42 && S.p < 0.55 ? 15 : 240) }],
  ['path_owl_iron', OW.AT, { stone: true, of: 'path_owl' }, buildIron, 1, [0, 0], [], null, { flow: flowIron, own: d => { far = d; const F = passed(); return F > WHEN - 8 && F < WHEN + 24 ? 0 : S.mode === 'gone' || F < WHEN ? 12 : S.mode === 'sleep' ? (d < 200 ? 2 : 20) : 0; }, lamps: [{ x: 0, y: 0, z: 0, r: 1, k: 0, dot: false, at: () => ({ x: 0, y: 0, z: 0, k: 0 }), stop: p => { hour = p; return p; } }] }],
];
export const KEYS = [];
