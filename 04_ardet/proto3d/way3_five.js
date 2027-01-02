// ═══════════════════════════════════════
// ПЯТЬ МИНУТ — кольцо 6, равнина, Петербург, Семёновский плац, 22 декабря 1849 года. Земля — way3_five_bed.js, что за помостом — way3_five_sled.js
//   На деле: петрашевцев вывели на эшафот, обтянутый чёрным трауром (Ахшарумов, «Записки петрашевца»), прочли всем смертный приговор, переломили над головами шпаги, надели саваны с капюшонами и длинными рукавами,
//   первых троих привязали к столбам. Прицелились — и ударили отбой: помилование было решено заранее. Тут же раздали арестантские шапки, овчинные тулупы и сапоги, бросили на помост груду кандалов, заковали
//   Петрашевского и с площади увезли в Сибирь. Одного из стоявших во второй очереди мы знаем: в «Идиоте» (часть I, глава V) он описал эти пять минут и собор, чья «позолоченная крыша сверкала на ярком солнце».
//   Здесь: с дороги — чёрный помост, три столба, снег, на перекладине саваны. Далеко над степью, на западе, белая искра: это купол белокаменного храма, он в этом мире стоит (ar_50, третье кольцо). Днём она
//   есть всегда, кроме дождя; ночью — пока на неё смотришь, отвёл глаза — до утра её нет. Встал у столба — звук уходит, снег падает всё медленнее, искра чуть подрастает: мала, лучей немного, вниз ни одного. Минуту, не больше. Потом за спиной, из-за
//   помоста, звякает колокольчик, и мир возвращается. Обошёл — а там изнанка: доски, подпорки, и готовая тройка — белая, чёрная, серая — с овчинами, шапками, кандалами. Она приехала раньше приговора.
//   Огонь: снег чернеет вслед за кромкой, вся постановка — сукно, доски, столбы, саваны — сгорит дотла. Настоящими в ней были одни кандалы: они и лежат на золе. Тройка уходит раньше огня.
// Наше: снег один на всю степь, колокольчик, саваны на перекладине; ни людей, ни оружия, ни выстрела здесь нет и не будет. Шутки над ними тоже нет: смешна и страшна только постановка.
// Оси помоста: +z — к дороге, +x — вправо от смотрящего с дороги; ноль — середина. Чистый модуль (test/way3_five.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll, sound, hear } from './roadkit.js';
import * as OSND from './oversound.js';
import { apart, ready } from './undersound.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt } from './burn.js';
import { SQUARE } from './way3_five_bed.js';
import { SLED, SLED_FEET, sled, sleigh, tracks, irons } from './way3_five_sled.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, CLOTH = { tone: 0.07, code: 0, emis: 0 };
export const AT = SQUARE.AT; const CA = Math.cos(SQUARE.TURN), SA = Math.sin(SQUARE.TURN);
export const out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const G = (x, z) => g0(...out(x, z)); G.tone = g0.tone; return G; };

// меры: помост X, Z, пол на Y, верх сукна — TOP; крылья сукна до WING (за ними изнанка), сход — STEP, ступеней TREADS (круче 2,4 шаг не берёт: main.js STAIR); POSTS — столбы, TALL — их рост; RAIL — перекладина с саванами
export const ST = { X: [-40, 40], Z: [-24, 24], Y: 16, TOP: 32, WING: -60, STEP: [18, 31, 24, 42], TREADS: 6, POSTS: [[-102, 4], [-83, 6], [-64, 8]], TALL: 35, RAIL: { X0: -38, X1: 13, Y: 35.5, Z: 29.4, N: 3 }, DRUMS: [[51, 30], [62, 36], [55, 43]] };
// ── СНЕГ ── пятном: спереди не доходит до дороги, за помостом уходит дальше; у сукна и столбов намело
const EDGE = f => { const c = Math.cos(f); return 121 + 16 * Math.max(0, -c) - 47 * Math.max(0, c) ** 1.5 + 9 * Math.sin(2 * f + 0.8) + 7 * Math.sin(3 * f + 2) + 5 * Math.sin(7 * f) + 3.4 * Math.sin(13 * f + 1) + 2.4 * Math.sin(23 * f + 2) + 1.6 * Math.sin(37 * f); }, MID = [-20, -6];
export const snowAt = (x, z) => { const u = x - MID[0], v = z - MID[1], r = Math.hypot(u, v), E = EDGE(Math.atan2(u, v)); if (r >= E) return -0.8; const k = cl((E - r) / 24); let h = 2.9 * smooth(k) - 0.7 + (0.45 * Math.sin(x * 0.09 + z * 0.05) + 0.35 * Math.sin(z * 0.13 - x * 0.04 + 1)) * k; const dx = Math.max(ST.X[0] - x, 0, x - ST.X[1]), dz = Math.max(ST.WING - z, 0, z - ST.Z[1]), d = Math.hypot(dx, dz); if (d < 9 && !(z < ST.Z[0] && Math.abs(x) < 30)) h += 2.2 * (1 - d / 9) ** 2; for (const [px, pz] of ST.POSTS) h += 1.3 * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 26); return h; };
function snow(m, G) {
  const N = 72, U = [1.01, 0.96, 0.88, 0.75, 0.62, 0.5, 0.38, 0.26, 0.13], o = { tone: 0.95, code: C.GROUND, emis: 0, id: m.id() }, P = (u, k) => { const f = k / N * TAU, r = u * EDGE(f), x = MID[0] + Math.sin(f) * r, z = MID[1] + Math.cos(f) * r; return [x, G(x, z) + snowAt(x, z), z]; };
  m.loft(U.map(u => Array.from({ length: N }, (_, k) => P(u, k))), { ...o, inks: (k, j) => (j ? (j > 1 ? {} : { tone: 0.8 }) : { tone: 0.56 }) });                // край подтаял: реже и темнее. Середина открыта: она под помостом, туда снег не падал
}
// ── СУКНО ── от верха до снега, складками; сверху подвязано, провисает
function drape(m, G, a, b, y0, y1, hem = 3.2) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), K = Math.max(4, Math.round(L / 2.1)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, row = (v, flare) => Array.from({ length: K + 1 }, (_, k) => { const s = k / K * L, f = (k % 2 ? 1 : -1) * (0.35 + flare) * (0.6 + 0.8 * roll(k, a[0] + b[1])), x = a[0] + ux * s + uz * f, z = a[1] + uz * s - ux * f, sag = 0.9 * Math.abs(Math.sin(s / 12 * Math.PI)) * (1 - v), lo = y0 === null ? G(x, z) + Math.max(0, snowAt(x, z)) - hem : y0; return [x, mix(y1 - sag, lo, v), z]; });
  m.loft([0, 0.5, 1].map(v => row(v, 0.55 * v)), { ...CLOTH, open: true, hatch: 'along', id: m.id() });
}
// ── ПОМОСТ ── доски на стойках, сукно кругом. С изнанки — подпорки и неструганый лес
function scaffold(m, G) {
  const [x0, x1] = ST.X, [z0, z1] = ST.Z, Y = ST.Y, y = (x, z) => G(x, z) + Math.max(0, snowAt(x, z)), base = G(0, 0), wood = (a = 0.5) => T(a);
  for (let i = 0; i < 11; i++) { const a = mix(x0, x1, i / 11) + 0.1, b = mix(x0, x1, (i + 1) / 11) - 0.1, d = 0.25 * (roll(i, 3) - 0.5); m.box(a, base + Y - 1.1 + d, z0 + 0.4 * roll(i, 4), b, base + Y + d, z1 - 0.4, { ...T(0.5 + 0.22 * roll(i, 5)), skip: 'd' }); }
  for (const z of [z0 + 1.4, 0, z1 - 1.8]) m.box(x0, base + Y - 3.6, z - 1, x1, base + Y - 1.1, z + 1, wood(0.36)); for (const x of [x0 + 1.4, -13, 13, x1 - 1.4]) for (const z of [z0 + 1.4, z1 - 1.8]) m.tube([[x, y(x, z) - 2, z], [x, base + Y - 1.1, z]], 1.05, 6, { ...wood(0.44), id: m.id() });
  for (const [a, b] of [[x0 + 2, -13], [13, -13], [13, x1 - 2]]) m.tube([[a, base + 1.5, z0 + 1], [b, base + Y - 2, z0 + 1]], 0.7, 5, wood(0.4));
  // перила — стойки и поручень: на них и висит сукно
  const poles = [[x0, z1], [-13, z1], [ST.STEP[0], z1], [ST.STEP[1], z1], [x1, z1], [x0, 0], [x1, 0], [x0, z0], [-13, z0], [13, z0], [x1, z0], [x0, -42], [x1, -42], [x0, ST.WING], [x1, ST.WING]]; for (const [x, z] of poles) m.tube([[x, y(x, z) - 2, z], [x, base + ST.TOP + 0.5, z]], 0.95, 6, { ...wood(0.46), id: m.id(), cap: true });
  const rail = (a, b, h = ST.TOP) => m.tube([[a[0], base + h, a[1]], [b[0], base + h, b[1]]], 0.6, 5, { ...wood(0.52), id: m.id() }); rail([x0, z1], [ST.STEP[0], z1]); rail([ST.STEP[1], z1], [x1, z1]); for (const x of [x0, x1]) rail([x, z1], [x, ST.WING]); rail([x0, z0], [x1, z0]);
  // крылья изнутри: поперечины и раскосы, как у задника
  for (const x of [x0, x1]) { const s = -Math.sign(x); rail([x + s * 0.7, z0], [x + s * 0.7, ST.WING], 15); for (const [a, b] of [[z0, -42], [-42, ST.WING]]) m.tube([[x + s * 0.8, base + 3, a], [x + s * 0.8, base + ST.TOP - 2, b]], 0.55, 4, wood(0.42)); }
  const E = 1.15, t = base + ST.TOP; drape(m, G, [x0 - 0.4, z1 + E], [ST.STEP[0], z1 + E], null, t); drape(m, G, [ST.STEP[1], z1 + E], [x1 + 0.4, z1 + E], null, t); drape(m, G, [x1 + E, z1 + 0.6], [x1 + E, ST.WING], null, t); drape(m, G, [x0 - E, ST.WING], [x0 - E, z1 + 0.6], null, t); drape(m, G, [x1, z0 + 1.3], [x0, z0 + 1.3], base + Y, t);
  // сход
  { const [a, b, c, d] = ST.STEP, n = ST.TREADS; for (let i = 0; i < n; i++) { const h = Y * (n - i) / (n + 0), z = mix(c, d, i / n), q = mix(c, d, (i + 1) / n); m.box(a, base + h - Y / n, z, b, base + h - Y / n + 1, q + 0.8, { ...T(0.55 + 0.1 * (i % 2)) }); } for (const x of [a - 0.3, b + 0.3]) { m.quad([x, base - 1, d + 1], [x, base - 1, c], [x, base + Y, c], [x, base + 3, d + 1], { ...CLOTH, id: m.id() }); m.quad([x, base - 1, c], [x, base - 1, d + 1], [x, base + 3, d + 1], [x, base + Y, c], { ...CLOTH, id: m.id() }); } }
  // на помосте: аналой и переломленные шпаги
  m.push().move(-16, base + Y, -4).rotY(0.3); m.box(-2.6, 0, -2, 2.6, 12, 2, T(0.07)); m.push().move(0, 12.6, 0).rotX(0.5).box(-4, -0.4, -3, 4, 0.5, 3, T(0.1)); m.box(-2.6, 0.5, -2, 2.6, 0.75, 2, { ...BONE, id: m.id() }); m.pop(); m.pop();
  for (let k = 0; k < 4; k++) { m.push().move(1 + k * 5.4, base + Y + 0.3, 6 - 3.2 * (k % 2)).rotY(0.9 + k * 0.8); const o = { ...BONE, id: m.id() }; m.box(-9.5, 0, -0.28, -0.7, 0.3, 0.28, o); m.push().move(1.4, 0, 1.6).rotY(0.34).box(0, 0, -0.28, 7.4, 0.3, 0.28, o).pop(); m.box(-10.4, 0, -1.5, -9.5, 0.6, 1.5, T(0.36)); m.tube([[-13, 0.4, 0], [-10.4, 0.4, 0]], 0.42, 5, T(0.24)); m.pop(); }
}
// ── СТОЛБЫ ── три, серые; верёвка вокруг и до снега
function posts(m, G) {
  ST.POSTS.forEach(([x, z], i) => { const y = G(x, z) + snowAt(x, z), o = T(0.4 + 0.06 * i), lean = 0.012 * (i - 1); m.push().move(x, y, z).rotZ(lean); m.push().rotY(0.5 * i).tube([[0, -4, 0], [0, 14, 0], [0, ST.TALL, 0]], u => 1.75 - 0.2 * u, 6, { ...o, hatch: 'along', id: m.id(), cap: true }).pop(); const rope = { ...T(0.86), id: m.id() }; for (let j = 0; j < 3; j++) m.tube(Array.from({ length: 11 }, (_, k) => { const f = k / 10 * TAU + j; return [Math.sin(f) * 1.85, 16.4 + j * 0.72 + 0.25 * Math.sin(f * 2 + i), Math.cos(f) * 1.85]; }), 0.34, 4, rope);
    const s = i % 2 ? 1 : -1; m.tube([[1.7 * s, 17, 0.8], [2.5 * s, 12, 1.3], [2.2 * s, 6, 1.6], [3 * s, 1, 2.2], [5.8 * s, 0.4, 4], [8 * s, 0.4, 2.2]], 0.32, 5, { ...rope, id: m.id() }); m.pop(); });
}
// ── БАРАБАНЫ ── стоят в снегу, палочки накрест
function drums(m, G) { ST.DRUMS.forEach(([x, z], i) => { m.push().move(x, G(x, z) + snowAt(x, z) - 0.4, z).rotY(i * 1.3).rotX(0.05 * (i - 1)); m.lathe([[3.3, 0], [3.3, 6.8]], 14, { ...T(0.34), smooth: true, id: m.id() }); for (const y of [0.2, 6.2]) m.lathe([[3.5, y], [3.5, y + 0.7]], 14, { ...T(0.72), smooth: true, id: m.id() }); m.poly(m.ring(14, 6.9, 3.2), { ...BONE, id: m.id() }); const id = m.id(), P = k => { const f = k / 14 * TAU; return [Math.sin(f) * 3.42, k % 2 ? 6.2 : 0.9, Math.cos(f) * 3.42]; }; for (let k = 0; k < 14; k++) m.tube([P(k), P(k + 1)], 0.13, 3, { ...BONE, id }); for (const s of [-1, 1]) m.tube([[-3.4, 7.2, s * 1.2], [3.6, 7.25, -s * 1.3]], 0.22, 5, { ...T(0.5), id: m.id(), cap: true }); m.pop(); }); }
// перекладина на двух стойках перед сукном
function bar(m, G) { const R = ST.RAIL, b = G(0, 0); for (const x of [R.X0 - 2, R.X1 + 2]) m.tube([[x, G(x, R.Z) - 2, R.Z], [x, b + R.Y + 1.4, R.Z]], 0.85, 6, { ...T(0.5), id: m.id(), cap: true }); m.tube([[R.X0 - 4, b + R.Y, R.Z], [R.X1 + 4, b + R.Y, R.Z]], 0.7, 6, { ...T(0.56), id: m.id(), cap: true }); }

// ── САВАН ── пустой: висит на крюке за ворот, капюшон упал вперёд, рукава длиннее подола. sw — качание, k — который
function shroud(m, sw, k) {
  const o = { ...BONE }, n = 12, id = m.id(), q = u => sw * u * u, R = (y, w, d, u) => Array.from({ length: n }, (_, i) => { const f = i / n * TAU, e = u > 0.3 ? 1 + 0.2 * Math.sin(f * 4 + k * 2) * u : 1; return [q(u) + Math.sin(f) * w, y - (u > 0.9 ? 0.7 * Math.sin(f * 3 + k) : 0), Math.cos(f) * d * e]; });
  m.tube([[0, 1, 0], [0.5, -0.3, 0], [0, -1.3, 0.1]], 0.2, 4, T(0.3)); m.loft([R(-1.2, 0.9, 0.6, 0), R(-2.2, 2.2, 1, 0.06), R(-3.8, 3.5, 1.3, 0.14), R(-9, 3.1, 1.3, 0.35), R(-17, 3.6, 1.7, 0.7), R(-26, 4.6, 2.2, 1)], { ...o, id, cap: 'b' });
  for (let j = 0; j < 2; j++) { const x = -1.3 + j * 2.9; m.tube([[q(0.45) + x * 0.9, -13.5 - 2 * roll(j, k + 5), 1.5 * Math.sqrt(1 - (x / 3.4) ** 2)], [q(0.75) + x * 1.1, -19, 1.95 * Math.sqrt(1 - (x / 3.8) ** 2)], [q(1) + x * 1.25, -25.6, 2.5 * Math.sqrt(1 - (x / 4.1) ** 2)]], 0.09, 3, { ...NIGHT, id: m.id() }); }             // складки
  m.sweep([[0, -1.1, 0.5], [0, -1.7, 2.1], [q(0.16), -4.4, 2.9], [q(0.26), -8.4, 2.5], [q(0.42) + 0.5, -13.6, 1.9]], u => [2.1 - 2 * u ** 1.25, 1.05 - 0.9 * u], 8, { ...o, id: m.id(), fine: 2, cap: 'ab' });                // капюшон — колпаком, остриём вниз
  for (const s of [-1, 1]) { const w = sw * 1.6 + 0.5 * s; m.sweep([[s * 2.3, -2.6, 0.1], [s * 4.3, -6.6, 0.3 + q(0.2) * 0.2], [s * 5.1 + w * 0.3, -17, 0.5], [s * 5.3 + w, -31.5, 0.7]], u => [(1.25 + 0.3 * u) * Math.min(1, 0.4 + 7 * u), 0.75 + 0.1 * u], 6, { ...o, id: m.id(), fine: 2, cap: 'b' }); }
}

// ── ИСКРА ── DOME — купол белокаменного храма на карте и высота над подошвой помоста: до него четыре тысячи единиц. ONE — точка кадра в единицах на дальности единица
export const DOME = { AT: [16826, 7596], UP: 268 }; const ONE = 1 / 487, FAR = 300;
// стояние у столба: t — сколько стоит, hush — насколько мир стих, star — насколько выросла искра, back — мир возвращается, done — здесь уже дождались (пока не отойдёт), lit — горит ли искра
export const WAIT = { NEAR: 16, HUSH: [0.8, 6], STAR: [5, 38], END: 41, BACK: 2.2, LEAVE: 34 };
const fiveNew = () => ({ t: 0, hush: 0, star: 0, back: 0, done: false, lit: 0, held: false, lost: false, snow: 0, bell: 4, swing: 0, gone: false, say: 0, here: 0 }); let S = fiveNew(); export const fiveForget = () => { S = fiveNew(); }, fiveNow = () => S;
// мир стих — это глушит всё, кроме колокольчика (main.js skySound). Странника унесло (сон, край, другая сцена) — площадь больше не собирается, и через HERE вопросов тишины нет
const HERE = 45; export const fiveHush = () => (S.here > 0 ? (S.here--, S.hush) : 0);
// шаг: near — сколько до ближнего столба, still — стоит, look — смотрит на искру, day — день ли, by — насколько он у площади и ясно ли над ней (0…1). Отдаёт 'bell', когда пора.
// Ночью искра загорается тому, кто смотрит, и держится, пока смотрит (held); отвёл глаза — потеряна до утра (lost)
export function fiveStep(dt, { near, still, look, day, by }) {
  let ev = null; if (S.done) { S.back = Math.min(1, S.back + dt / WAIT.BACK); if (near > WAIT.LEAVE) { S.done = false; S.t = 0; S.back = 0; } } else if (near < WAIT.NEAR && still) { S.t += dt; if (S.t >= WAIT.END) { S.done = true; S.back = 0; ev = 'bell'; } } else S.t = Math.max(0, near < WAIT.NEAR ? S.t - dt * 2 : S.t - dt * 12);
  const on = S.done ? 1 - smooth(S.back) : 1, H = on * smooth((S.t - WAIT.HUSH[0]) / (WAIT.HUSH[1] - WAIT.HUSH[0])), R = on * smooth((S.t - WAIT.STAR[0]) / (WAIT.STAR[1] - WAIT.STAR[0])); S.hush += cl(H - S.hush, -dt / 1.1, dt / 1.1); S.star += cl(R - S.star, -dt / 1.1, dt / 3);
  if (day) S.held = S.lost = false; else if (look) S.held ||= S.lit > 0.05; else if (S.held) S.lost = true; const want = day || S.star > 0.02 ? 1 : look && !S.lost ? 1 : 0; S.lit += cl(want * by - S.lit, -dt / 1.6, dt / 2.4); S.snow += dt * (1 - 0.94 * S.hush); return ev;
}
// лучи: k — насколько выросла, t — часы. Искра мала и бела: тёплое в мире — только живой огонь. Лучей немного, и вниз — ни одного: там земля. Ни мигания, ни вращения: одни длины дышат
const MAIN = [[0, 1], [Math.PI, 1], [Math.PI / 2, 1.15], [Math.PI / 4, 0.5], [Math.PI * 3 / 4, 0.5]], THIN = [[0.13, 0.8], [0.42, 0.42], [0.97, 0.62], [1.32, 0.38], [1.86, 0.5], [2.21, 0.7], [2.79, 0.34], [3.02, 0.9]];
function star(m, E, k, lit, t) {
  const dx = DOME.AT[0] - AT[0] - E.x, dz = DOME.AT[1] - AT[1] - E.z, dy = DOME.UP + 21 - E.y, L = Math.hypot(dx, dy, dz), d = [dx / L, dy / L, dz / L], r = [d[2], 0, -d[0]], rl = Math.hypot(...r), R = r.map(v => v / rl), U = [d[1] * R[2] - d[2] * R[1], d[2] * R[0] - d[0] * R[2], d[0] * R[1] - d[1] * R[0]], px = FAR * ONE, c = [E.x + d[0] * FAR, E.y + d[1] * FAR, E.z + d[2] * FAR], at = (f, q) => [0, 1, 2].map(i => c[i] + (R[i] * Math.cos(f) + U[i] * Math.sin(f)) * q * px), o = { ...BONE, id: m.id() }, ray = (f, len, w) => m.tri(at(f + Math.PI / 2, w), at(f - Math.PI / 2, w), at(f, len), o);
  m.poly(Array.from({ length: 10 }, (_, i) => at(i / 10 * TAU, (2.4 + 1.5 * k) * lit)), o); MAIN.forEach(([f, l], i) => ray(f, (17 + 28 * k ** 1.3) * l * lit * (1 + 0.07 * Math.sin(t * 0.6 + i * 2)), 1.25));
  if (k > 0.03) THIN.forEach(([f, l], i) => { const u = cl(k * 1.25 - 0.25 * roll(i, 3)); ray(f, 130 * l * u ** 1.6 * (1 + 0.08 * Math.sin(t * (0.3 + 0.3 * roll(i, 2)) + i)), 0.45); });
}
// снежинки: идут тем медленнее, чем тише мир
function flakes(m, G, t, E, D) { if (D > 420) return; const n = D < 200 ? 170 : 90, id = m.id(), [ex, ez] = own(E.x, E.z); for (let i = 0; i < n; i++) { const H = 92, f = roll(i, 61) * TAU, r = Math.sqrt(roll(i, 62)) * 108, v = 5 + 4 * roll(i, 63), y = H - ((t * v + roll(i, 64) * H) % H), x = MID[0] + Math.sin(f) * r + 2.4 * Math.sin(t * 0.5 + i) + t * 0.0, z = MID[1] + Math.cos(f) * r + 2.4 * Math.cos(t * 0.43 + i * 2), b = G(0, 0) + y; if (Math.hypot(x - ex, z - ez) < 5) continue; const dx = x - ex, dz = z - ez, l = Math.hypot(dx, dz) || 1, s = cl(l * 0.0021, 0.06, 0.42) * (0.8 + 0.5 * roll(i, 65)), rx = dz / l * s, rz = -dx / l * s; m.quad([x - rx, b, z - rz], [x, b - s, z], [x + rx, b, z + rz], [x, b + s, z], { ...BONE, id }); } }

const BELL = [1.5, b => { for (const [t, a] of [[0, 0.8], [0.17, 1], [0.36, 0.7], [0.62, 0.45]]) b.hit(a, [[2093, 0.9, 0.34], [3340, 0.55, 0.22], [4710, 0.4, 0.14], [6200, 0.2, 0.08]], 0.35, t); }], SNORT = [0.9, b => b.hiss(1, 140, 1500, 0.7, 0, 0.1, 1.5, 34)], FLAP = [0.6, b => b.hiss(0.6, 200, 1700, 0.5, 0, 0.35, 1.2, 14)];
export const VOICE = { BELL, SNORT, FLAP };
// колокольчик слышен и тогда, когда мир стих: мимо общей тишины
function bell(E, lv, rate = 1) { const [x, z] = out(SLED.BELL[0], SLED.BELL[2]), h = hear(E, x, z, 420); if (!h || !ready()) return; OSND.play(OSND.grain('road:fv-bell', BELL), { lv: lv * Math.max(0.35, h.lv), rate, pan: h.pan, back: h.back, to: apart() }); }
export function liveFive(m, tk, E, g, mem) {
  const G = turned(g), t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.12); mem.t = t; if (!(S.here > 0)) Object.assign(S, { t: 0, hush: 0, star: 0, done: false }); S.here = HERE; const D = Math.hypot(E.x, E.z), [ex, ez] = own(E.x, E.z), near = Math.min(...ST.POSTS.map(([x, z]) => Math.hypot(ex - x, ez - z))), dome = [DOME.AT[0] - AT[0] - E.x, DOME.AT[1] - AT[1] - E.z], look = ((E.fx || 0) * dome[0] + (E.fz ?? 1) * dome[1]) / Math.hypot(...dome) > 0.94, day = !!(E.sky && !E.sky.night) && (E.phase < 0.47 || E.phase > 0.96);
  const ev = fiveStep(dt, { near, still: (E.vel || 0) < 6, look, day, by: cl((430 - D) / 120) * Math.min(AIR.clear, 1 - AIR.rain) }); if (D > 1500) return; m.push().rotY(SQUARE.TURN);
  flakes(m, G, S.snow + 40, E, D);
  // тройка: у огня уходит, пока не смотрят
  const due = E.due ?? Infinity, [sx, sz] = out(SLED.X - 16, SLED.Z), sd = Math.hypot(sx - E.x, sz - E.z), seen = ((E.fx || 0) * (sx - E.x) + (E.fz ?? 1) * (sz - E.z)) / (sd || 1) > 0.5; if (!S.gone && due < 200 && (!seen || sd > 340)) S.gone = true; S.swing = Math.max(0, S.swing - dt / 2.2);
  // с дороги её за сукном не видно — и собирать нечего
  const veiled = ez > Z1 + 4 && E.y < 30 && D < 260; if (S.gone) tracks(m, G); else if (D < 900 && !veiled) sled(m, G, t, S.swing, sd > 320);
  m.pop();
  if (!dt) return; if (ev === 'bell') { S.swing = 1; S.bell = 9; bell(E, 0.12); sound(E, 'fv-snort', SNORT, sx, sz, { R: 420, lv: 0.07, at: 1.3 }); } else if (!S.gone && S.hush < 0.05 && (S.bell -= dt) <= 0) { S.say++; S.bell = 8 + 9 * roll(S.say, 71); S.swing = 0.6; if (sd < 400) { bell(E, 0.032, 0.96 + 0.06 * roll(S.say, 72)); if (roll(S.say, 73) < 0.4) sound(E, 'fv-snort', SNORT, sx, sz, { R: 260, lv: 0.035, at: 0.6 }); } } if (D < 200 && (mem.f = (mem.f ?? 1) - dt * (E.wind || 0) * 2) <= 0) { mem.f = 1 + roll(S.say + Math.floor(t), 74); const [x, z] = out(-12, ST.RAIL.Z); sound(E, 'fv-flap', FLAP, x, z, { R: 200, lv: 0.02 }); }
}
// саваны — своей строкой: до огня качаются на ветру, дошёл — висят и горят сами, а не пропадают с первым же столбом. Мир стих — стихают и они
const hung = (m, G, sway) => { const R = ST.RAIL, y = G(0, 0) + R.Y; for (let k = 0; k < R.N; k++) { m.push().move(mix(R.X0 + 8.5, R.X1 - 8.5, k / (R.N - 1)), y, R.Z); shroud(m, sway(k), k); m.pop(); } };
export function liveShrouds(m, tk, E, g, mem) { const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.12); mem.t = t; if (Math.hypot(E.x, E.z) > 1500) return; const gust = (E.wind || 0) * (1 - 0.85 * S.hush) * (E.calm ? 0.4 : 1); mem.w = (mem.w ?? 0) + dt * (1 - 0.9 * S.hush); m.push().rotY(SQUARE.TURN); hung(m, turned(g), k => gust * (3.4 * Math.sin(mem.w * 1.1 + k * 0.9) + 1.6 * Math.sin(mem.w * 2.3 + k * 2.1))); m.pop(); }
export function buildBar(m, g, o = {}) { const G = turned(g); m.push().rotY(SQUARE.TURN); bar(m, G); if (o.hot) hung(m, G, () => 0); m.pop(); return m; }
// искра — своей моделью: тени не бросает
export function glint(m, tk, calm, g, E) { if (S.lit > 0.03 && Math.hypot(E.x, E.z) < 470) star(m, E, S.star * (calm ? 0.55 : 1), smooth(S.lit), tk / 60); }

// ── НЕПОДВИЖНОЕ ── дерево и сукно горят; снег огонь съедает вслед за кромкой — потому он своей строкой: в одной со столбами он пропадал весь, когда занимался первый; кандалы остаются
export function buildStage(m, g) { const G = turned(g); m.push().rotY(SQUARE.TURN); posts(m, G); drums(m, G); m.pop(); return m; }
export function buildSnow(m, g) { m.push().rotY(SQUARE.TURN); snow(m, turned(g)); m.pop(); return m; }
export function buildScaffold(m, g) { m.push().rotY(SQUARE.TURN); scaffold(m, turned(g)); m.pop(); return m; }
export function buildIrons(m, g, o = {}) { if (!o.hot) { m.push().rotY(SQUARE.TURN); irons(m, turned(g)); m.pop(); } return m; }
export function flowIrons(m, g) { const [x, z] = out(...SLED.IRONS), soot = burnNow() > burnAt(AT[0] + x, AT[1] + z); m.push().rotY(SQUARE.TURN); irons(m, turned(g), soot); m.pop(); return m; }

// ── УПОРЫ И ПОЛ ── сукно кругами; на помост можно взойти
const wall = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4.4)); return Array.from({ length: n + 1 }, (_, i) => [...out(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)), 3.5]); }, [X0, X1] = ST.X, [Z0, Z1] = ST.Z;
export const FEET = [...wall([X0 + 2, ST.RAIL.Z], [ST.STEP[0] - 3, ST.RAIL.Z]), ...wall([ST.STEP[1] + 2, Z1 + 1.5], [X1, Z1 + 1.5]), ...wall([X0, Z1], [X0, ST.WING]), ...wall([X1, Z1], [X1, ST.WING]), ...wall([X0, Z0], [X1, Z0]), ...wall([ST.STEP[0] - 1, ST.STEP[3]], [ST.STEP[0] - 1, Z1]), ...wall([ST.STEP[1] + 1, ST.STEP[3]], [ST.STEP[1] + 1, Z1]), ...ST.POSTS.map(([x, z]) => [...out(x, z), 3.2]), ...ST.DRUMS.map(([x, z]) => [...out(x, z), 6]), [...out(-16, -4), 5]];
const sledFeet = SLED_FEET.map(([x, z, r]) => [...out(x, z), r]);
// пол: на помосте и сходе — доски, кругом — снег
export function onStage(X, Z, g) { const [x, z] = own(X, Z), b = g(0, 0); if (x > X0 && x < X1 && z > Z0 && z < Z1) return b + ST.Y; const [a, c, d, e] = ST.STEP; return x > a && x < c && z >= d && z < e ? b + ST.Y * (1 - (Math.floor((z - d) / (e - d) * ST.TREADS) + 1) / ST.TREADS) + 1 : undefined; }
export function onSnow(X, Z, g) { if (onStage(X, Z, g) !== undefined) return undefined; const s = snowAt(...own(X, Z)); return s > 0 ? g(X, Z) + s : undefined; }
export const floorOf = (X, Z, g) => onStage(X, Z, g) ?? onSnow(X, Z, g);
const TILES = (() => { const S0 = 30, L = []; for (let x = -165; x <= 165; x += S0) for (let z = -165; z <= 165; z += S0) { const [a, b] = own(x, z), u = a - MID[0], v = b - MID[1]; if (Math.hypot(u, v) < EDGE(Math.atan2(u, v)) + 12) { const q = L[L.length - 1]; if (q && q[0] === x - S0 / 2 && q[3] === z - S0 / 2) q[3] += S0; else L.push([x - S0 / 2, x + S0 / 2, z - S0 / 2, z + S0 / 2]); } } return L; })();
export const ROWS = [
  ['path_five', AT, {}, buildStage, 1, [0, 0], FEET, [-60, 60, -60, 60], { live: liveFive, lives: [], own: d => (d < 330 ? 1 : d < 900 ? 6 : 30), view: [150, 2], glow: { build: glint, every: d => (d < 520 ? 0 : 40) } }],
  ['path_five_snow', AT, { of: 'path_five' }, buildSnow, 1, [0, 0], [], null, { floor: onSnow, floorBox: [-170, 170, -170, 170], step: 'snow' }],
  ['path_five_shrouds', AT, { of: 'path_five' }, buildBar, 1, [0, 0], [], null, { live: liveShrouds, lives: [], own: d => (d < 330 ? 1 : d < 900 ? 6 : 30) }],
  ['path_five_stage', AT, { of: 'path_five' }, buildScaffold, 1, [0, 0], [], null, { floor: onStage, floorBox: [-62, 62, -62, 62], step: 'wood', live: (m, tk, E, g) => { m.push().rotY(SQUARE.TURN); sleigh(m, turned(g)); m.pop(); }, lives: [], own: () => Infinity, away: () => S.gone }],
  ['path_five_irons', AT, { stone: true, of: 'path_five' }, buildIrons, 1, [0, 0], sledFeet, TILES[0], { flow: flowIrons, own: d => (d < 600 ? 20 : 120), clears: TILES.slice(1) }],        // поляна — у того, что остаётся: на пепелище не растут деревья, которых тут не было
];
export const KEYS = [];
