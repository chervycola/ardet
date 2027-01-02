// ═══════════════════════════════════════
// СЧИТАТЬ СЕБЯ ДАЮТ ТОЛЬКО ОВЦЫ — путь «Счёт», станция «Народ не в счёт — его считают», кольцо 8, 1983–1987. Слова автора 1.01.2027: «а дальше делай объекты по списку», «под линейку нельзя натягивать сову».
//   Как было. В ФРГ собрались переписать всех; перепись 1983 года остановил Конституционный суд, в мае 1987-го её провели. Одна из строк бойкота: «Nur Schafe lassen sich zählen» — «считать себя дают только овцы» (знаем её по одному источнику, второй не нашёлся). За неё в Мюнхене
//   разогнали уличный театр, в Байройте забрали тираж брошюры (Humanistische Union, «vorgänge» 91). У бланка отрезали уголок с номером: без него он ничей. За призыв отрезать уголок прошло больше сотни обысков,
//   а высший земельный суд в Целле решил, что отрезанный уголок — порча чужого имущества (20.01.1988, 3 Ss 214/87; то же дело называет ответ бундестага 11/1799, февраль 1988). Станция — почти слово в слово с листовки бойкота: «Das Volk zählt nicht — es wird
//   gezählt!» (astarchiv.ulb.tu-darmstadt.de/4886, по выдаче поиска). Адреса — в карточке.
//   Здесь. На бугре посреди поля — кусок изгороди в пять пролётов, в нём калитка. Она заперта, и овцы прыгают через неё по одной, как во всех бессонницах. Над калиткой прут, он задет — и счётчик на столбе щёлкает. Обойти изгородь —
//   двадцать шагов, и они обходят: каждая, кого сосчитали, бежит вокруг и снова встаёт в очередь. Число растёт, овец одиннадцать. Чёрная не прыгает. Она стоит у яслей, набитых бланками, и ест.
//   Постоял, посчитал — веки тяжелеют. Отошёл — прошло. Не отошёл — уснул; проснулся: стадо по ту сторону, спит вповалку, счётчик молчит. Тебя не сосчитали. Ещё одну не сосчитали тоже: она стоит перед тобой и жуёт.
//   Калитка отворяется. Кто прошёл в неё сам, того сосчитали.
//   Огонь ещё в ста единицах, а стадо уже ушло — и ни одна не прыгнула: все побежали вокруг. Кромка дошла до калитки — щёлкнуло один раз. На золе лежит счётчик.
// Наше: изгородь и калитка, прут, ясли с бланками, ножницы, чёрная овца; овца крупнее настоящей на пятую часть, счётчик — раза в три. Порода тамошняя: голова и ноги чёрные, руно белое.
// Свои оси: +z — к дороге, +x — вправо от того, кто с неё смотрит (к городку); прыгают справа налево. Ноль — под калиткой. Чистый модуль (test/way3_sheep.mjs)
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound, NOD } from './roadkit.js';
import { setType } from './type.js';
import { burnNow, burnAt, timeOf } from './burn.js';
import { woodMark } from './matter_wood.js';
import { HEAR } from './heard.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };

// Место: равнина, а не запад. На западе этого кольца черта эпох накрывает весь путь от города-обманки до ворот (main.js LINES), и вещи там не видно ни туда, ни обратно; здесь поле ровное и под самой девятиэтажкой.
// AT, TURN — место и поворот; N — овец в стаде, SLOTS — мест в очереди, PER — секунд на прыжок; FENCE — изгородь от дальнего края до ближнего; GATE — полуширина калитки, H — её верх; RACK — ясли, CRATE — ящик с бланками
export const SH = { AT: [21987, 7230], TURN: 3.86, N: 11, SLOTS: 6, PER: 2.6, FENCE: [-43, 35], GATE: 9, H: 11, RACK: [38, 39], CRATE: [11, 21], LEAVE: 100, FIRST: 3417 };
const CA = Math.cos(SH.TURN), SA = Math.sin(SH.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };

// ── ОВЦА ── носом к +z, копыта на нуле. Руно — буграми по кольцам; вблизи на нём завитки. Голова и ноги чёрные; чёрная овца — вся чёрная, с костяным глазом
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
// бок: вдоль z — полуширина, верх, низ
const BODY = [[-8.1, 2, 11.2, 7.6], [-7.2, 3.9, 12.7, 5.3], [-4.8, 4.9, 13.4, 4.1], [-1.6, 5.1, 13.1, 3.9], [1.6, 5, 13, 4], [4.4, 4.6, 13.3, 4.3], [6.5, 3.7, 13.1, 5.4], [7.8, 2.2, 12.2, 7.6]];
const ringAt = ([z, w, up, lo], K, bump, j) => Array.from({ length: K }, (_, k) => { const a = -k / K * TAU, c = Math.cos(a), s = Math.sin(a), r = 1 + (bump ? 0.055 * ((k + j) % 2 ? 1 : -1) : 0), m = (up + lo) / 2, h = (up - lo) / 2; return [Math.sign(s) * Math.abs(s) ** 0.8 * w * r, m + Math.sign(c) * Math.abs(c) ** 0.85 * h * r, z + (bump ? 0.25 * ((k * 3 + j) % 3 - 1) : 0)]; });
function fleece(m, fine, ink) {
  const S = fine > 1 ? BODY : fine ? [0, 1, 2, 4, 6, 7].map(i => BODY[i]) : [0, 2, 5, 7].map(i => BODY[i]), K = [6, 10, 12][fine], id = m.id(); m.loft(S.map((q, j) => ringAt(q, K, fine > 0, j)), { ...ink, id, cap: 'ab' });
  // завитки: тёмной скобкой по руну (у чёрной — светлой)
  if (fine > 1) { const o = { ...(ink === NIGHT ? T(0.42) : T(0.22)), id }; for (let i = 0; i < 22; i++) { const z = mix(-6.2, 6.2, roll(i, 1)), side = i % 2 ? 1 : -1, a = mix(0.3, 2, roll(i, 2)), q = BODY.findIndex(b => b[0] > z), A = BODY[q - 1], B = BODY[q], k = (z - A[0]) / (B[0] - A[0]), w = mix(A[1], B[1], k), up = mix(A[2], B[2], k), lo = mix(A[3], B[3], k), at = (da, dz) => { const c = Math.cos(a + da), e = Math.sin(a + da); return [side * Math.abs(e) ** 0.8 * w * 1.07, (up + lo) / 2 + Math.sign(c) * Math.abs(c) ** 0.85 * (up - lo) / 2 * 1.07, z + dz]; }, r = 0.17 + 0.08 * roll(i, 3); let p = null; for (let j = 0; j <= 3; j++) { const u = j * 1.15 + roll(i, 4) * 6, e = [at(Math.cos(u) * r, Math.sin(u) * 0.85), at(Math.cos(u) * r * 0.55, Math.sin(u) * 0.48)]; if (p) m.quad(...(side > 0 ? [p[0], e[0], e[1], p[1]] : [p[1], e[1], e[0], p[0]]), o); p = e; } } }
}
// шея — руно; поворот её — из-под холки
function neck(m, fine, ink) { m.loft([[[0, -1, -1.4], 3.5], [[0, 0.5, 0.6], 3], [[0, 1.6, 1.8], 2.4], [[0, 2.3, 2.5], 1.75]].map(([p, r], j) => Array.from({ length: [5, 6, 8][fine] }, (_, k) => { const K = [5, 6, 8][fine]; const a = -k / K * TAU, c = Math.cos(a), s = Math.sin(a), b = fine ? 1 + 0.06 * ((k + j) % 2 ? 1 : -1) : 1; return [p[0] + s * r * 0.86 * b, p[1] + c * r * 0.62 * b + 0.2, p[2] - c * r * 0.62 * b]; })), { ...ink, id: m.id(), cap: 'b' }); }
// голова: от затылка вперёд и вниз, нос горбатый; уши в стороны и чуть вниз. dark — чёрная овца: глаз костью
const SKULL = [[-1.3, 0.1, 1.2, 1.2], [-0.2, 0.35, 1.6, 1.55], [1, 0.2, 1.5, 1.5], [2.3, -0.1, 1.12, 1.25], [3.5, -0.4, 0.95, 0.98], [4.15, -0.55, 0.68, 0.7]];
function head(m, fine) {
  const K = [4, 6, 8][fine], id = m.id(); m.loft((fine > 1 ? SKULL : [SKULL[0], SKULL[1], SKULL[3], SKULL[5]]).map(([z, y, w, h]) => Array.from({ length: K }, (_, k) => { const a = -k / K * TAU; return [Math.sin(a) * w, y + Math.cos(a) * h, z]; })), { ...NIGHT, id, cap: 'ab' });
  for (const s of [-1, 1]) { const e = m.id(), P = [[s * 1.2, 0.95, -0.5], [s * 2.5, 1.25, -0.9], [s * 4, 0.35, -0.7], [s * 2.5, 0.2, 0.1]]; m.poly(s > 0 ? P : P.slice().reverse(), { ...NIGHT, id: e }); m.poly(s > 0 ? P.slice().reverse() : P, { ...T(0.45), id: e }); if (fine > 1) { const q = m.id(), E = [[s * 1.5, 0.95, 0.75], [s * 1.42, 1, 1.4], [s * 1.34, 0.55, 1.45], [s * 1.5, 0.5, 0.85]]; m.poly(s > 0 ? E : E.slice().reverse(), { ...BONE, id: q }); } }
}
// нога: верх и низ по отдельности, суставом в нуле, вниз — к −y
const LEG = { front: [[2.4, 5.6, 4.6], 2.7, 2.9], hind: [[2.6, 6, -5.2], 3, 3] };
const bone_ = (m, l, r0, r1, ink, K) => m.loft([[0.5, r0], [-l, r1]].map(([y, r]) => Array.from({ length: K }, (_, k) => { const a = -k / K * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; })), { ...ink, id: m.id(), cap: 'b' });
// поза: y — насколько поднят, pitch — наклон (нос вверх +), legs — [бедро, колено] × 4 (перед л, п; зад л, п), nk — шея (вниз +), ny — вбок, hd — голова вниз (+), lie — лёг
export function sheep(m, q, fine, black = false) {
  const ink = black ? NIGHT : BONE, K = [3, 3, 5][fine], lie = q.lie || 0; m.push().move(0, (q.y || 0) - 4 * lie, 0); if (q.pitch) m.move(0, 7, 0).rotX(-q.pitch).move(0, -7, 0); if (q.roll) m.rotZ(q.roll);
  m.stamp(part('руно' + fine + black, p => fleece(p, fine, ink)), fine > 1 ? { id: m.id() } : { id: m.id() });
  if (lie < 0.5) for (let i = 0; i < 4; i++) { const [[x, y, z], a, b] = i < 2 ? LEG.front : LEG.hind, s = i % 2 ? 1 : -1, [u, v] = q.legs ? q.legs[i] : [0, 0]; m.push().move(s * x, y, z).rotX(u); m.stamp(part('бедро' + (i < 2) + K + !fine, p => bone_(p, fine ? a : a + b, i < 2 ? 1 : 1.3, 0.66, NIGHT, K)), { id: m.id() }); if (fine) { m.move(0, -a, 0).rotX(v); m.stamp(part('голень' + (i < 2) + K, p => bone_(p, b, 0.6, 0.52, NIGHT, K)), { id: m.id() }); } m.pop(); }
  m.push().move(0, 10, 6.4).rotY(q.ny || 0).rotX(q.nk || 0); m.stamp(part('шея' + fine + black, p => neck(p, fine, ink)), { id: m.id() }); m.move(0, 2.7, 3.1).rotX((q.hd ?? 0.5) - (q.nk || 0) * 0.5); m.stamp(part('голова' + fine, p => head(p, fine)), fine > 1 ? {} : { id: m.id() }); if (q.hold) q.hold(m); m.pop(); m.pop(); return m;
}

// ── КРУГ ── всё стадо ходит по одним часам: от них место, шаг и счёт. a — сколько секунд прошло с начала её разбега; круг — N · PER. f — вперёд, по прыжку (в осях вещи это −x), z — к дороге
const LOOP = SH.N * SH.PER, IDLE = (SH.N - SH.SLOTS) * SH.PER, RUN = { X: 40, UP: 16, T: 1.04, FLY: 0.7, H: 8.6, LAND: 1 }, VT_ = 2 * (RUN.X - RUN.UP) / RUN.T, AIR0 = RUN.T, AIR1 = RUN.T + RUN.FLY, OVER = RUN.T + RUN.FLY / 2;
const SLOT = [[-RUN.X, 0], [-58, 1.5], [-70, -9], [-79, 4], [-91, -8], [-101, 5], [-119, -5]], FAR0 = -RUN.UP + VT_ * RUN.FLY;
// обратный путь: вокруг дальнего края изгороди, в хвост очереди; скорость — такая, чтобы поспеть к своему месту
const BACK = (() => { let v = 24, P, L; for (let n = 0; n < 8; n++) { const f0 = FAR0 + (VT_ + v) / 2 * RUN.LAND; P = spline([[f0, 0], [f0 + 9, -4], [f0 + 15, -17], [f0 + 10, -34], [44, -48], [22, -54], [-2, -56], [-26, -56], [-50, -53], [-74, -46], [-98, -38], [-118, -28], [-128, -15], SLOT[6]].map(([a, b]) => [a, 0, b]), 6).map(q => [q[0], q[2]]); L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); v = L.at(-1) / (IDLE - AIR1 - RUN.LAND); } return { P, L, v }; })();
const along = s => { const { P, L } = BACK; let k = 1; while (k < L.length - 1 && L[k] < s) k++; const u = cl((s - L[k - 1]) / (L[k] - L[k - 1] || 1)); return [mix(P[k - 1][0], P[k][0], u), mix(P[k - 1][1], P[k][1], u)]; };
// где овца: [вперёд, вбок, над землёй]
export function placeAt(a, i = 0) {
  a = ((a % LOOP) + LOOP) % LOOP; if (a < AIR0) return [-RUN.X + VT_ / RUN.T / 2 * a * a, 0, 0]; if (a < AIR1) { const u = (a - AIR0) / RUN.FLY; return [-RUN.UP + VT_ * (a - AIR0), 0, RUN.H * 4 * u * (1 - u)]; }
  if (a < AIR1 + RUN.LAND) { const u = a - AIR1; return [FAR0 + VT_ * u - (VT_ - BACK.v) * u * u / 2 / RUN.LAND, 0, 0]; } if (a < IDLE) return [...along((a - AIR1 - RUN.LAND) * BACK.v), 0];
  const u = (a - IDLE) / SH.PER, j = Math.min(SH.SLOTS - 1, Math.floor(u)), to = SLOT[SH.SLOTS - 1 - j], from = SLOT[SH.SLOTS - j], w = smooth((u - j - 0.08 - 0.055 * (SH.SLOTS - 1 - j) - 0.05 * roll(i, 21)) / 0.34); return [mix(from[0], to[0], w), mix(from[1], to[1], w), 0];
}
// ноги: рысью — наискось, вскачь — парами. ph — круг шага, A — размах
const TROT = [0, Math.PI, Math.PI, 0], swing = (ph, A, K) => [A * Math.sin(ph), K * Math.max(0, -Math.cos(ph))];
const gaitOf = (ph, A, gallop) => [0, 1, 2, 3].map(k => swing(ph + (gallop ? (k < 2 ? 0 : 2.6) + (k % 2) * 0.35 : TROT[k]), A, gallop ? 1.5 * A : 1.3 * A));
// прыжок: u — от толчка до приземления
const LEAP = u => { const a = smooth(u / 0.35), b = smooth((u - 0.55) / 0.45), f = [mix(mix(-0.5, -1.15, a), -0.75, b), mix(mix(0.6, 2, a), 0.15, b)], h = [mix(mix(1.15, 0.75, a), -0.35, b), mix(mix(0.05, 0.9, a), 0.7, b)]; return { pitch: mix(0.42, -0.4, smooth(u)), legs: [f, [f[0] + 0.12, f[1] - 0.1], h, [h[0] - 0.14, h[1]]], hd: mix(0.15, 0.7, u), nk: mix(0.05, 0.25, u) }; };
// поза на круге: где, куда носом и как. life — часы мира, r — ход часов стада (0 — все стали и смотрят на того, кто встал на дороге)
function poseOf(i, a, r, life, watch) {
  a = ((a % LOOP) + LOOP) % LOOP; const e = 0.05, p = placeAt(a, i), A = placeAt(a - e, i), B = placeAt(a + e, i), jump = a > LOOP - e || a < e, df = jump ? 1 : B[0] - A[0], dz = jump ? 0 : B[1] - A[1], v = jump ? 0 : Math.hypot(df, dz) / (2 * e) * r, go = smooth(v / 9), idle = 0.3 * (roll(i, 23) - 0.5), yaw = mix(idle, v > 0.5 ? Math.atan2(dz, df) : idle, go);
  if (a >= AIR0 && a < AIR1) return { p, yaw: 0, q: LEAP((a - AIR0) / RUN.FLY) }; const fast = a < AIR1 + RUN.LAND, ph = (fast ? p[0] / 21 : a * BACK.v / 13.5) * TAU + i * 1.7, graze = (1 - go) * smooth((Math.sin(life * 0.5 + i * 2.4) - 0.1) * 3) * (watch === null ? 1 : 0);
  return { p, yaw, q: { legs: go > 0.02 ? gaitOf(ph, (fast ? 0.85 : 0.5) * go, fast) : null, y: 0.35 * go * Math.abs(Math.sin(ph)), pitch: fast ? 0.1 * go * Math.sin(ph) : 0, nk: 0.12 + 1.15 * graze - 0.1 * go, hd: 0.5 + 0.1 * Math.sin(life * 2.1 + i) * (1 - go), ny: watch === null || go > 0.4 ? 0.25 * (1 - go) * Math.sin(life * 0.31 + i * 1.9) : cl(wrapPi(watch(p) - yaw), -1, 1) } };
}
const wrapPi = v => v - Math.round(v / TAU) * TAU;

// ── ЧТО ПОМНИТ ── T — часы стада, plus — кого счётчик сосчитал кроме овец; mode: jump — прыгают, nap — спят по ту сторону, gone — убежали; d — сколько странник уже смотрит; shut — когда сомкнулись веки
const S = { t: null, T: 0, r: 1, plus: 0, mode: 'jump', d: 0, shut: null, black: null, ex: null, open: 0, dir: 1, hit: -1e9, n: null, flee: null, from: null, far: 0 };
export const _S = S, START = { ...S }, forget = () => Object.assign(S, START);
export const countOf = () => (SH.FIRST + Math.floor((S.T - OVER) / SH.PER) + 1 + S.plus) % 10000;

// ── КТО УСНУЛ ── стадо по ту сторону: [вперёд, вбок, куда носом, как голова]
const BED = [[30, -14, 0.4, 1], [47, 1, 2.2, -1], [43, -25, 5, 1], [62, -11, 1.1, 0], [64, 12, 3.6, -1], [75, -27, 0.2, 1], [81, -3, 4.4, 1], [94, -16, 2.7, 0], [33, 18, 5.7, -1], [97, 7, 1.6, 1], [57, -43, 3.1, 0]];
// WAIT — с какой секунды тяжелеют веки, LONG — на какой смыкаются (семь овец); SLOW — кто бредёт не быстрее и смотрит, тот тоже считает
const NAP = { WAIT: 5, LONG: 18, CLOSE: 0.9, HOLD: 3, OPEN: 2.4, NEAR: 130, SLOW: 26 };
// где проснувшийся увидит чёрную: в четырёх десятках единиц перед глазами, чуть вбок, и не в изгороди. Стоит вполоборота, носом к середине взгляда: в лоб она — чёрный ком. [x, z, куда носом, шея вбок]
const roomy = (x, z) => !(Math.abs(x) < 13 && z > SH.FENCE[0] - 9 && z < SH.FENCE[1] + 9) && Math.hypot(x - SH.RACK[0], z - SH.RACK[1]) > 20 && Math.hypot(x - SH.CRATE[0], z - SH.CRATE[1]) > 15 && !BED.some(([f, b]) => Math.hypot(x + f, z - b) < 15);
export function besideOf(ex, ez, fx, fz) {
  const at = (d, a) => { const c = Math.cos(a), s = Math.sin(a); return [ex + (fx * c - fz * s) * d, ez + (fx * s + fz * c) * d]; }, stood = (x, z, d) => { const to = Math.atan2(ex - x, ez - z), C = [ex + fx * d - x, ez + fz * d - z], s = Math.sin(to + 1) * C[0] + Math.cos(to + 1) * C[1] >= Math.sin(to - 1) * C[0] + Math.cos(to - 1) * C[1] ? 1 : -1; return [x, z, to + 1.05 * s, -0.6 * s]; };
  for (const d of [40, 34, 47, 28]) for (const a of [0.2, -0.2, 0.34, -0.34, 0.06, 0.5, -0.5, 0.66, -0.66]) { const [x, z] = at(d, a); if (roomy(x, z)) return stood(x, z, d); } return stood(...at(34, 0.2), 34);
}
// веки: сколько смотрит — столько и тяжелеют; на каждую овцу падают и поднимаются снова
export function lidOf(t) {
  if (S.shut !== null) { const u = t - S.shut; return u < NAP.CLOSE ? mix(S.lid0, 1, smooth(u / NAP.CLOSE)) : u < NAP.CLOSE + NAP.HOLD ? 1 : 1 - smooth((u - NAP.CLOSE - NAP.HOLD) / NAP.OPEN); }
  const k = smooth((S.d - NAP.WAIT) / (NAP.LONG - NAP.WAIT)), u = t - S.hit; return cl(0.4 * k + 0.42 * k * Math.exp(-(((u - 0.42) / 0.34) ** 2)), 0, 0.86);
}

// ── ИЗГОРОДЬ, КАЛИТКА, ЯСЛИ ──
const POSTS = [-43, -31.6, -20.3, -9, 9, 22, 35];
function fence(m, G) {
  const e = m.i.length; for (const [i, z] of POSTS.entries()) { const big = Math.abs(z) === SH.GATE, h = big ? 14.6 : 12.4, r = big ? 1.15 : 0.9, l = 0.05 * (roll(i, 31) - 0.5); m.push().move(0, G(0, z), z).rotX(l).rotZ(l * 1.5); m.box(-r, -3, -r, r, h, r, { ...T(0.34 + 0.1 * roll(i, 32)), skip: 'd' }); m.pop(); }
  for (let i = 0; i + 1 < POSTS.length; i++) { const a = POSTS[i], b = POSTS[i + 1]; if (b === SH.GATE) continue; for (const [j, y] of [3.4, 7.2, 11].entries()) { const o = { ...T(0.4 + 0.14 * roll(i * 3 + j, 33)), id: m.id() }, x = 1 + 0.25 * (j % 2), ya = G(0, a) + y + 0.5 * (roll(i * 3 + j, 34) - 0.5), yb = G(0, b) + y + 0.5 * (roll(i * 3 + j, 35) - 0.5), P = (z, q, k) => [x - 0.35 * k, q, z]; for (const [u, v] of [[0.75, -0.75]]) { const A = a - 1.2, B = b + 1.2; m.quad(P(B, yb + v, 0), P(A, ya + v, 0), P(A, ya + u, 0), P(B, yb + u, 0), o); m.quad(P(A, ya + v, 1.6), P(B, yb + v, 1.6), P(B, yb + u, 1.6), P(A, ya + u, 1.6), o); m.quad(P(A, ya + u, 1.6), P(B, yb + u, 1.6), P(B, yb + u, 0), P(A, ya + u, 0), o); m.quad(P(A, ya + v, 0), P(B, yb + v, 0), P(B, yb + v, 1.6), P(A, ya + v, 1.6), o); for (const [z, y0, s] of [[A, ya, -1], [B, yb, 1]]) { const Q = [P(z, y0 + v, 0), P(z, y0 + v, 1.6), P(z, y0 + u, 1.6), P(z, y0 + u, 0)]; m.poly(s > 0 ? Q.reverse() : Q, o); } } } }
  woodMark(m, e);
}
// калитка на петлях у дальнего столба; a — на сколько отворена
const LEAF = new Mesh(); { const e = LEAF.i.length, L = 2 * SH.GATE - 2.6, b = (x0, y0, z0, x1, y1, z1, t) => LEAF.box(x0, y0, z0, x1, y1, z1, { ...T(t), id: LEAF.id() }); for (const [j, y] of [1.6, 3.9, 6.2, 8.5, 10.4].entries()) b(-0.35, y, 0, 0.35, y + 1.05, L, 0.5 + 0.06 * (j % 2)); b(-0.5, 1, 0, 0.5, 11.6, 1, 0.42); b(-0.5, 1, L - 1, 0.5, 11.6, L, 0.42); const d = { ...T(0.44), id: LEAF.id() }; LEAF.quad([0.5, 1.4, 1], [0.5, 2.9, 1], [0.5, 11.3, L - 1], [0.5, 9.8, L - 1], d); LEAF.quad([-0.5, 9.8, L - 1], [-0.5, 11.3, L - 1], [-0.5, 2.9, 1], [-0.5, 1.4, 1], d); woodMark(LEAF, e); }
const leaf = (m, G, a) => m.push().move(0, G(0, 0), -SH.GATE + 1.3).rotY(a).stamp(LEAF).pop();
// бланк: лист со строками и клетками, уголок с номером отрезан. ox — чуть свёрнут; лицом к +y, верх листа — к −z
const PW = 1.6, PH = 2.25, CUT = 0.95;
function form(m, fine, bend = 0, ink = BONE) {
  const id = m.id(), Y = (x, z) => bend * (z / PH) ** 2 * 1.2, P = (x, z, e = 0) => [x, Y(x, z) + e, z], L = [[-PW, PH], [PW, PH], [PW, -PH + CUT], [PW - CUT, -PH], [-PW, -PH]]; const Q = [[[-PW, PH], [PW, PH], [PW, 0], [-PW, 0]], [[-PW, 0], [PW, 0], [PW, -PH + CUT], [PW - CUT, -PH], [-PW, -PH]]]; for (const q of Q) { m.poly(q.map(([x, z]) => P(x, z)), { ...ink, id }); m.poly(q.map(([x, z]) => P(x, z, -0.02)).reverse(), { ...T(0.82, { emis: 0.1 }), id }); } if (!fine) return L;
  const o = { ...NIGHT, id }, bar = (x0, x1, z, h) => m.quad(P(x0, z + h, 0.03), P(x1, z + h, 0.03), P(x1, z, 0.03), P(x0, z, 0.03), o); bar(-PW + 0.3, 0.2, -PH + 0.35, 0.16); for (let k = 0; k < 7; k++) { const z = -PH + 0.95 + k * 0.46; bar(-PW + 0.3, mix(0.1, PW - 0.9, roll(k, 41)), z, 0.07); for (let j = 0; j < 2; j++) { const x = PW - 0.62 + j * 0.3; bar(x, x + 0.2, z - 0.07, 0.05); bar(x, x + 0.2, z + 0.13, 0.05); bar(x, x + 0.05, z - 0.07, 0.25); bar(x + 0.15, x + 0.2, z - 0.07, 0.25); } } return L;
}
// ясли: два торца крестом, жерди в раскос; вместо сена — бланки. И ящик: стопка, на ней ножницы; кругом уголки
const RK = { L: 9, Y0: 3.6, Y1: 11, W0: 0.9, W1: 4.2 };
function rack(m, G) {
  const [cx, cz] = SH.RACK, y = (G(cx - 8, cz) + G(cx + 8, cz)) / 2; let e = m.i.length; m.push().move(cx, y, cz); const side = (s, u) => [s * mix(RK.W0, RK.W1, u), mix(RK.Y0, RK.Y1, u)];
  for (const x of [-RK.L, RK.L]) for (const s of [-1, 1]) m.tube([[x, -2, -s * 3.1], [x, RK.Y0, 0], [x, RK.Y1 + 1, s * (RK.W1 + 0.45)]], 0.62, 4, { ...T(0.36), id: m.id(), cap: true });
  for (const s of [-1, 1]) { for (const u of [0.04, 1]) { const [z, h] = side(s, u); m.tube([[-RK.L - 0.8, h, z], [RK.L + 0.8, h, z]], 0.5, 4, { ...T(0.44), id: m.id(), cap: true }); } for (let k = 0; k < 7; k++) { const x = mix(-RK.L + 1.2, RK.L - 1.2, k / 6), [z0, y0] = side(s, 0), [z1, y1] = side(s, 1); m.tube([[x, y0, z0], [x, y1, z1]], 0.32, 4, { ...T(0.5), id: m.id() }); } } woodMark(m, e);
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, u = 0.25 + 0.75 * roll(i, 51), [z, h] = side(s, u); m.push().move(mix(-RK.L + 1.6, RK.L - 1.6, roll(i, 52)), h + 0.9 * roll(i, 53) - 0.5, z * (0.25 + 0.75 * roll(i, 54))).rotY(TAU * roll(i, 55)).rotX(0.9 + 0.9 * (roll(i, 56) - 0.5)).rotZ(0.8 * (roll(i, 57) - 0.5)); form(m, false, 0.5 * (roll(i, 58) - 0.5)); m.pop(); } m.pop();
  for (let i = 0; i < 7; i++) { const x = cx + 15 * (roll(i, 61) - 0.3), z = cz + 9 * (roll(i, 62) - 0.5) + (i % 2 ? 7 : -7); m.push().move(x, G(x, z) + 0.14, z).rotY(TAU * roll(i, 63)).rotX(0.06); form(m, false, 0.12); m.pop(); }
}
function crate(m, G) {
  const [cx, cz] = SH.CRATE, y = G(cx, cz), e = m.i.length; m.push().move(cx, y, cz).rotY(0.28); for (const h of [0, 1.9, 3.8]) { m.box(-4.2, h, -3.3, 4.2, h + 1.6, 3.3, { ...T(0.4 + 0.1 * roll(h, 71)), skip: 'd' }); } m.box(-3.9, 0, -3, 3.9, 5.2, 3, { ...T(0.12), skip: 'd' }); woodMark(m, e);
  for (let k = 0; k < 2; k++) { const n = k ? 7 : 15; for (let i = 0; i < n; i++) { m.push().move(k ? 2.2 : -1.9, 5.45 + i * 0.17, 0).rotY(0.14 * (roll(i + k * 20, 72) - 0.5)); if (i === n - 1) form(m, true); else m.box(-PW, 0, -PH + CUT, PW, 0.17, PH, { ...(i % 2 ? BONE : T(0.7)), skip: 'ud', id: m.id() }); m.pop(); } }
  m.pop(); const id = m.id(); for (let i = 0; i < 44; i++) { const a = TAU * roll(i, 73), d = 3.5 + 8 * roll(i, 74) ** 1.6, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d + 1.5, q = TAU * roll(i, 75), c = Math.cos(q) * CUT * 0.8, n = Math.sin(q) * CUT * 0.8, h = G(x, z) + 0.16; m.tri([x, h, z], [x + n, h + 0.05, z + c], [x + c, h, z - n], { ...BONE, id }); }
}
// ножницы: раскрыты, лежат на стопке
function shears(m) { for (const s of [-1, 1]) { m.push().rotY(s * 0.22); const o = { ...T(0.3, { emis: 0.05 }), id: m.id() }; m.quad([-0.2, 0.12 + 0.05 * s, 0.3], [0.2, 0.12 + 0.05 * s, 0.3], [0.03, 0.12 + 0.05 * s, -2.3], [-0.03, 0.12 + 0.05 * s, -2.3], o); m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU; return [s * 0.35 + Math.sin(a) * 0.42, 0.16, 1.35 + Math.cos(a) * 0.7]; }), 0.13, 4, { ...NIGHT, id: m.id() }); m.tube([[0, 0.14, 0.2], [s * 0.18, 0.16, 0.75]], 0.14, 4, { ...NIGHT, id: m.id() }); m.pop(); } }
export function buildField(m, g0, o = {}) { const G = turned(g0); m.push().rotY(SH.TURN); fence(m, G); rack(m, G); crate(m, G); if (o.hot || !o.live) leaf(m, G, 0); m.pop(); return m; }

// ── СЧЁТЧИК ── чугунная коробка на ближнем столбе, лицом к дороге: окошко, в нём четыре колёсика; сбоку рычажок, от него над калиткой — прут. Сбит — качнулся и щёлкнул. u — секунд с последнего щелчка
const CT = { Y: 13.1, Z: SH.GATE + 1.15 };
function casing(m) { const o = { ...T(0.16, { emis: 0.03 }) }; m.box(-2.3, -1.5, 0, 2.3, 1.5, 1.5, { ...o }); m.box(-1.9, 1.5, 0.2, 1.9, 1.85, 1.3, { ...o }); m.push().move(2.3, 0.2, 0.75).rotZ(-Math.PI / 2).lathe([[0.55, 0], [0.55, 0.5]], 8, { ...T(0.4), cap: 'u', id: m.id() }).pop(); }
function dial(m, n) { const id = m.id(), z = 1.53, text = String(n % 10000).padStart(4, '0'); m.quad([-1.95, -0.95, z], [1.95, -0.95, z], [1.95, 0.75, z], [-1.95, 0.75, z], { ...NIGHT, id }); for (let k = 0; k < 4; k++) { const x = -1.42 + k * 0.95; m.quad([x - 0.4, -0.72, z + 0.02], [x + 0.4, -0.72, z + 0.02], [x + 0.4, 0.52, z + 0.02], [x - 0.4, 0.52, z + 0.02], { ...(k === 3 ? NIGHT : BONE), id: m.id() }); setType(m, (u, v, e) => [x + u, v, z + 0.03 + e], text[k], { ...(k === 3 ? BONE : NIGHT), id: m.id() }, { face: 'poster', h: 0.86, x: 0, y: -0.53, align: 'c', n: 0.01 }); } }
const flick = u => (u < 0 || u > 1.6 ? 0 : Math.exp(-4.2 * u) * Math.cos(19 * u));
function feeler(m, G, u, dir) { const k = flick(u), P = []; for (let j = 0; j <= 7; j++) { const v = j / 7; P.push([2.9 * 0 - dir * 3.4 * k * v * v, CT.Y + G(0, SH.GATE) + 0.5 - 1.2 * k * v * v * 0.5, SH.GATE - 1 - v * 15.2]); } m.tube(P, w => 0.17 - 0.08 * w, 4, { ...T(0.62), id: m.id() }); m.push().move(2.85, G(0, SH.GATE) + CT.Y + 0.2, CT.Z + 0.75).rotX(-0.9 * Math.max(0, 1 - u / 0.28) * (u >= 0 ? 1 : 0)); m.tube([[0, 0, 0], [0.1, 1.9, 0.1]], 0.2, 5, { ...T(0.5), id: m.id() }); m.push().move(0.1, 2.1, 0.1).lathe([[0.05, -0.4], [0.42, 0], [0.05, 0.4]], 7, { ...NIGHT, smooth: true }).pop(); m.pop(); }
export function buildIron(m, g0, o = {}) { if (o.hot) return m; const G = turned(g0); m.push().rotY(SH.TURN); m.push().move(0, G(0, SH.GATE) + CT.Y, CT.Z); casing(m); m.pop(); m.push().move(SH.CRATE[0], G(...SH.CRATE) + 5.45 + 15 * 0.17, SH.CRATE[1]).rotY(0.28).move(-1.9, 0, 0.3).rotY(0.9); shears(m); m.pop(); m.pop(); return m; }

// ── ЗВУК ── щелчок счётчика: собачка и колёсико; копыта о дёрн; бумага на зубах; петля
export const SND = {
  tick: [0.12, b => b.hit(1, [[1650, 0.8, 0.007], [3120, 0.9, 0.005], [4700, 0.5, 0.0035]], 0.35).hit(0.55, [[2350, 0.8, 0.006], [3900, 0.6, 0.004]], 0.3, 0.034).hit(0.3, [[520, 1, 0.012]], 1.2)], hoof: [0.2, b => b.hit(1, [[74, 1, 0.034], [150, 0.5, 0.02]], 9).grit(0.4, 14, 500, 2400, 0.7, 0.07)], chew: [0.5, b => b.grit(0.8, 60, 1100, 4600, 0.5, 0.34, 0, u => u ** 0.8).hiss(0.35, 900, 3600, 0.34, 0, 0.3, 1, 70)], hinge: [0.5, b => b.rub(1, [[420, 0.7, 0.02], [910, 1, 0.014], [1630, 0.5, 0.008]], u => 46 + 30 * Math.sin(u * 5), 0.42)],
};
const say = (E, k, x, z, o) => { if (!E.paper && !E.seam) sound(E, 'sh-' + k, SND[k], ...out(x, z), o); };

// ── ЖИВОЕ ──
const fineOf = d => (d < 46 ? 2 : d < 190 ? 1 : 0);
const stand = (m, G, x, z, y, yaw, q, fine, black) => { const c = Math.cos(yaw), s = Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw), d = 5, up = (G(x + fx * d, z + fz * d) - G(x - fx * d, z - fz * d)) / (2 * d); m.push().move(x, G(x, z) + y, z).rotY(yaw); if (!y) m.rotX(-Math.atan(up)); sheep(m, q, fine, black); m.pop(); };
const facing = (f, z) => Math.atan2(-f, z);                                                     // нос по ходу (вперёд f, вбок z) → поворот в осях вещи
// чёрная у яслей: голова в бланках, потянула, жуёт; лист в зубах всё короче
const SPOT = [SH.RACK[0] + RK.L + 8.5, SH.RACK[1]];
function blackPose(life) { const c = (life % 7.5) / 7.5, pull = smooth(c / 0.12) * (1 - smooth((c - 0.2) / 0.12)), back = smooth((c - 0.2) / 0.12) * (1 - smooth((c - 0.9) / 0.1)), chew = back * Math.sin(life * 9); return { nk: 0.35 + 0.25 * pull, hd: 0.35 + 0.3 * pull + 0.05 * chew, ny: 0.5 * back, left: back > 0.05 ? cl(1 - (c - 0.3) / 0.55) : 0, chew }; }
const holds = (left, chew) => m => { if (left <= 0.04) return; m.push().move(0.2 * chew, -0.75, 3.9).rotX(1.15 + 0.08 * chew).rotZ(0.3).move(0, 0, PH * left); m.scale(1, 1, left); form(m, false, 0.25); m.pop(); };
// бегут от огня: стадо — вокруг дальнего края, чёрная — вокруг ближнего; никто не прыгает
const runWay = (i, f, z) => { const P = [[f, z]], e = 8 * (roll(i, 81) - 0.5); if (i < 0) { if (f < -4) P.push([-12, 47], [6, 48]); } else if (f < 2) { P.push([Math.min(-16, f + 30), -48 + e], [4, -56 + e]); } P.push([70, mix(-34, 30, roll(i + 3, 82))], [380, mix(-80, 60, roll(i + 3, 83))]); return P; };
const walkOn = (P, s) => { for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (s < l || k === P.length - 1) { const u = Math.min(1, s / l); return [mix(P[k - 1][0], P[k][0], u), mix(P[k - 1][1], P[k][1], u), P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], u >= 1]; } s -= l; } };
export function liveSheep(m, tk, E, g0, mem) {
  const G = turned(g0), t = tk / 60, [ex, ez] = own(E.x, E.z), D = Math.hypot(ex, ez), calm = !!E.calm; if (S.t === null) S.t = t; let dt = t - S.t; S.t = t; if (dt < 0 || dt > 20) { if (S.mode === 'nap') Object.assign(S, { mode: 'jump', d: 0, shut: null, black: null }); S.T += Math.max(0, Math.floor(dt / SH.PER)) * SH.PER; S.d = 0; S.shut = null; S.ex = null; dt = 0; } dt = cl(dt, 0, 1.3);
  const due = E.due ?? Infinity; if (due < SH.LEAVE && S.mode !== 'gone') { S.flee = mem.t === undefined && due < SH.LEAVE - 12 ? t - 60 : t; S.from = flockNow(t); S.mode = 'gone'; S.shut = null; S.d = 0; } if (due > SH.LEAVE + 60 && S.mode === 'gone') Object.assign(S, { mode: 'jump', flee: null, from: null }); mem.t = t;
  // ход стада: встал на дороге у прыгающей — все стали и смотрят
  const head = ((S.T % SH.PER) + SH.PER) % SH.PER, lane = S.mode === 'jump' && Math.abs(ez) < 9.5 && ex < 46 && ex > -34, stop = lane && head > AIR1 + 0.35; S.r = cl(S.r + (stop ? -dt : dt) * 2.5); const was = Math.floor((S.T - OVER) / SH.PER); if (S.mode === 'jump') S.T += dt * S.r;
  if (S.mode === 'jump' && Math.floor((S.T - OVER) / SH.PER) > was) { S.hit = t; S.dir = 1; say(E, 'tick', 0, CT.Z, { lv: 0.075, R: 260, rate: 0.98 + 0.04 * roll(was, 91) }); }
  { const q = head + dt * S.r; for (const at of [0.34, 0.72, AIR0, AIR1, AIR1 + 0.42]) if (S.mode === 'jump' && head < at && q >= at) { const p = placeAt(at); say(E, 'hoof', -p[0], 0, { lv: at === AIR1 ? 0.07 : 0.035, R: 200, rate: 0.9 + 0.2 * roll(Math.floor(S.T), 92) }); } }
  // калитка: подошёл — отворилась от тебя; прошёл — щёлкнуло и на тебя
  const by = Math.abs(ez) < 11 && Math.abs(ex) < 15 && S.mode !== 'gone'; if (by && !S.by) S.way = ex > 0 ? 1 : -1; S.by = by; const o0 = S.open; S.open = cl(S.open + (by ? dt * 3.4 : -dt * 1.5)); if (o0 === 0 && S.open > 0) say(E, 'hinge', 0, -SH.GATE, { lv: 0.05, R: 120 }); if (o0 > 0 && S.open === 0) say(E, 'hoof', 0, SH.GATE, { lv: 0.03, R: 120, rate: 1.9 });
  const side = ex > 0 ? 1 : ex < 0 ? -1 : S.ex; if (S.ex && by && side === -S.ex && Math.abs(ez) < SH.GATE) { S.plus++; S.hit = t; S.dir = side < 0 ? 1 : -1; say(E, 'tick', 0, CT.Z, { lv: 0.085, R: 260 }); } S.ex = side;
  // веки
  const look = D < NAP.NEAR && (-ex * (E.fx * CA - E.fz * SA) - ez * (E.fx * SA + E.fz * CA)) / (D * (Math.hypot(E.fx || 0, E.fz || 0) || 1)) > 0.74, stays = (E.vel || 0) < NAP.SLOW;
  if (S.mode === 'jump' && S.shut === null) { S.d = cl(S.d + (look && stays && !E.paper && !E.seam ? dt * S.r : stays && D < NAP.NEAR ? -0.7 * dt : -5 * dt), 0, NAP.LONG);      // глянул в сторону — счёт почти не сбился; отошёл — сбился
  if (S.d >= NAP.LONG) { S.lid0 = lidOf(t); S.shut = t; } }
  if (S.shut !== null) { const u = t - S.shut; if (u < NAP.CLOSE * 0.8 && !stays) { S.shut = null; S.d = 2; } else if (u > NAP.CLOSE && S.mode === 'jump') S.mode = 'nap'; if (u > NAP.CLOSE && u < NAP.CLOSE + NAP.HOLD) { const fl = Math.hypot(E.fx || 0, E.fz || 0) || 1, fx = (E.fx * CA - E.fz * SA) / fl, fz = (E.fx * SA + E.fz * CA) / fl; S.black = besideOf(ex, ez, fx, fz); } if (u > NAP.CLOSE + NAP.HOLD + NAP.OPEN) { S.shut = null; S.d = 0; } }
  if (S.mode === 'nap' && S.shut === null) { S.far = D > 330 ? S.far + dt : 0; if (S.far > 1) Object.assign(S, { mode: 'jump', d: 0, black: null, far: 0 }); }
  NOD.v = S.mode === 'gone' ? 0 : Math.min(HEAR.live ? 0.8 : 1, lidOf(t)); NOD.t = t;      // на концерте до темноты не доходит: из зала это выглядело бы отказом проектора
  if (D > 1500) return;
  m.push().rotY(SH.TURN); leaf(m, G, S.way ? S.way * 1.35 * smooth(S.open) : 0); m.push().move(0, G(0, SH.GATE) + CT.Y, CT.Z); if (D < 150) dial(m, countOf()); m.pop(); feeler(m, G, t - S.hit, S.dir);
  const near = (x, z) => fineOf(Math.hypot(x - ex, z - ez)), watch = S.r < 0.5 ? p => Math.atan2(ez - p[1], -ex - p[0]) : null;
  if (S.mode === 'gone') { const u = t - S.flee; for (const q of S.from) { const s = Math.max(0, u - 0.9 * roll(q.i + 5, 84)) * (78 + 20 * roll(q.i + 5, 85)) * smooth(u), [f, z, df, dz, end] = walkOn(q.way, s); if (end) continue; const ph = s / 23 * TAU + q.i; stand(m, G, -f, z, 1.1 * Math.abs(Math.sin(ph / 2)), facing(df, dz), { legs: gaitOf(ph, 0.95, true), pitch: 0.12 * Math.sin(ph), nk: 0, hd: 0.25, hold: q.i < 0 ? holds(0.7, 0) : null }, near(-f, z), q.i < 0); } m.pop(); return; }
  for (let i = 0; i < SH.N; i++) {
    if (S.mode === 'nap') { const [f, z, yaw, side] = BED[i], br = calm ? 0 : Math.sin(t * 1.15 + i * 1.3); stand(m, G, -f, z, 0, yaw, { lie: 1, y: 0.12 * br, nk: side ? 0.95 : 1.15, ny: side * 1.25, hd: side ? 0.9 : 0.1 }, near(-f, z)); continue; }
    const { p, yaw, q } = poseOf(i, S.T - i * SH.PER, S.r, t, watch); let x = -p[0], z = p[1]; if (!p[2]) { const dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz), k = Math.max(0, 15 - d); if (k && d > 0.1) { x += dx / d * k; z += dz / d * k; } } stand(m, G, x, z, p[2] + 0.0, facing(Math.cos(yaw), Math.sin(yaw)), q, near(x, z));
  }
  const bl = S.black && S.mode === 'nap', B = blackPose(t), [bx, bz] = bl ? S.black : SPOT; stand(m, G, bx, bz, 0, bl ? S.black[2] : -Math.PI / 2, { nk: bl ? 0.05 : B.nk, hd: bl ? 0.45 + 0.05 * Math.sin(t * 9) : B.hd, ny: bl ? S.black[3] : B.ny, hold: holds(bl ? 0.35 + 0.6 * (1 - cl((t % 9) / 9)) : B.left, Math.sin(t * 9)) }, near(bx, bz), true);
  if (Math.hypot(bx - ex, bz - ez) < 90 && Math.floor(t / 1.1) !== mem.c) { mem.c = Math.floor(t / 1.1); if (mem.c % 7 > 2) say(E, 'chew', bx, bz, { lv: 0.03, R: 100, rate: 0.9 + 0.2 * roll(mem.c, 93) }); }
  m.pop();
}
const flockNow = t => [...Array.from({ length: SH.N }, (_, i) => { const p = S.mode === 'nap' ? BED[i] : placeAt(S.T - i * SH.PER, i); return { i, way: runWay(i, p[0], p[1]) }; }), { i: -1, way: runWay(-1, ...(S.black && S.mode === 'nap' ? [-S.black[0], S.black[1]] : [-SPOT[0], SPOT[1]])) }];

// ── ОГОНЬ ПРОШЁЛ ── дерево и бумага сгорели; кромка в калитке — щелчок, один. Столб догорел — счётчик падает на золу лицом вверх; на нём то, что насчитал
let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...SH.AT)), since = u => timeOf(burnNow()) - timeOf(b0 + u), EAR = { E: null, tk: 0 };
export function flowIron(m, g0) {
  const G = turned(g0), F = passed(), s = F < 26 ? 0 : since(26), y0 = G(0, SH.GATE) + CT.Y, yg = G(1, CT.Z + 4) + 0.1, k = cl(s / 0.5), down = Math.max(yg, y0 - 70 * s * s), n = (countOf() + (F > 0 ? 1 : 0)) % 10000; if (F > 0 && S.fire !== true) { S.fire = true; S.hit = EAR.tk / 60; if (EAR.E && F < 6) say(EAR.E, 'tick', 0, CT.Z, { lv: 0.09, R: 300 }); } if (F <= 0) S.fire = false;
  m.push().rotY(SH.TURN); m.push().move(0.6 * k, down, CT.Z + 3 * k).rotX(-1.42 * smooth(k)).rotZ(0.35 * k); casing(m); dial(m, n); m.pop(); const [cx, cz] = SH.CRATE; m.push().move(cx - 2, Math.max(G(cx, cz) + 0.1, G(cx, cz) + 8 - 70 * s * s), cz).rotY(1.2); shears(m); m.pop(); m.pop(); return m;
}
const listen = (m, tk, calm, g, E) => { EAR.E = E; EAR.tk = tk; };

// ── УПОРЫ ── изгородь; калитка держит, пока не отворилась; ясли, ящик
const post = (x, z, r) => [...out(x, z).map(v => +v.toFixed(2)), r], FEET = [...[-43, -38.5, -34, -29.5, -25, -20.5, -16, -11.5, 11.5, 16, 20.5, 25, 29.5, 34].map(z => post(0, z, 3.2)), ...[-7, -1, 5, 4, 10, 16].map(d => post(SH.RACK[0] - 9 + (d + 7) * 0.8, SH.RACK[1], 5)), post(...SH.CRATE, 6), ...[-6.5, -2.2, 2.2, 6.5].map(z => post(0, z, 2.4))], GATE_FROM = FEET.length - 4;
export const ROWS = [
  ['path_sheep', SH.AT, {}, buildField, 1, [0, 0], FEET, [-92, 92, -92, 92], { live: liveSheep, lives: [], own: d => (d < 700 ? 0 : d < 1500 ? 5 : 60), view: [-60, -3], stay: 34, feetOn: i => i < GATE_FROM || S.open < 0.35 }],
  ['path_sheep_iron', SH.AT, { stone: true, of: 'path_sheep' }, buildIron, 1, [0, 0], [], null, { flow: flowIron, own: d => (d < 500 ? 0 : 20), glow: { build: listen, every: () => 0 } }],
];
// что помнит о страннике: ничего. Не сосчитан
export const KEYS = [];
