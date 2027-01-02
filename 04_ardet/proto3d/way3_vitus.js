// ═══════════════════════════════════════
// ЛЕЧИЛИ МУЗЫКОЙ — кольцо 4, запад, Страсбург, лето 1518 года. Слова автора 1.01.2027: «а дальше делай объекты по списку», «под линейку нельзя натягивать сову».
//   Как было. В июле 1518-го женщина вышла на улицу и заплясала, через неделю с ней плясали десятки, и остановиться не мог никто. Врачи решили: горячая кровь, пусть выпляшут. Город отдал плясавшим два цеховых дома и
//   хлебный рынок, против конной ярмарки сколотил дощатый помост и нанял музыкантов. Плясать стали больше. Тогда музыку запретили до Михайлова дня; на свадьбе и первой мессе можно было играть на струнах, но не бить
//   в бубны и барабаны. Плясавших отвезли к святому Виту под Цаберн, дали в руки по крестику и обули в красные башмаки: святая вода и крест елеем, на подошве и сверху. К осени прошло (John Waller, «A Time to Dance,
//   a Time to Die», 2008; Public Domain Review; адреса — в отчёте и карточке). Гипотез много, одна из них — спорынья (way3_beard.js).
//   Здесь. Перед старой аркадой рыночный помост: у каждого, кто плясал, своя яма в досках. Башмаков два десятка пар, людей нет. Музыканту заплачено — деньги на барабане, — а самого его нет: музыка приходит не отсюда.
//   Заиграло, что бы ни играло, — одна пара пошла с ноги на ногу, за ней две, пять, все; каждая пляшет одна и в своей яме. Последними начинают те, кто просто встал посмотреть, внизу, в траве. Не пляшет только красная:
//   её вылечили. Музыка смолкла — все стали, где застало. И тогда красная поднимает носок: в той же доле, в той же мере, без музыки. Под носком доска протёрта насквозь.
//   Пляска заразна, и музыка для неё не обязательна: странник идёт мимо — и две, три, пять пар, по одной, начинают переступать в темп его шагов; встал — через пару секунд одна за другой стали. В дождь капли бьют по барабану, и четыре пары
//   пляшут сами. Красная в тишине и в дождь бьёт своё, в той мере, что помнит, и на чужой шаг не отвечает.
//   Взошёл странник — помост отзывается на шаг: башмаки рядом подпрыгивают, а подойдёшь вплотную — отскакивают из-под ног.
//   Огонь. Он ещё в ста единицах, а больные уже снялись: через край помоста, на дорогу и прочь, вприпрыжку. Остаётся та, кого вылечили: ей велено стоять. Доски под ней сгорают — и на золе она снова бьёт носком.
// Наше: помост у дороги, ямы по паре на яму, деньги на барабане, песочные часы, фонарь, зрители в траве; красных пар было много, и плясать они перестали. Башмаки на пятую часть больше настоящих.
// Две красные пары друг о друге не знали: в Цаберне красными башмаками от пляски лечили, а у Андерсена («Красные башмаки», 1845) в красных не остановиться.
// Оси мира: +x — восток, +z — юг; дорога — к −z, городок — к +x. Ноль — середина помоста. Чистый модуль (test/way3_vitus.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { strideOf } from './oversound.js';
import { HEAR } from './heard.js';
import { lateOf } from './undersound.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt, timeOf } from './burn.js';
import { BUILT, woodMark } from './matter_wood.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const wrap = v => v - Math.round(v);

// ── меры ── X, Z — помост; Y — верх досок; N — досок; RAMP — сходня с восточного торца; RED — красная пара; DRUM, BENCH, POLE — место музыкантов на западном конце; RAIL — перила сзади и у музыкантов
// Место: перед целыми стрелками старой аркады (skystone.js) — готовая рама; до окна, из которого выбросили (way3_window.js), чуть больше пятисот
export const VT = { AT: [5764, 11762], X: [-44, 44], Z: [-25, 25], Y: 6.9, N: 16, RAMP: [44, 57, -4.6, 4.6], RED: [21.5, -16], DRUM: [-34.6, 11.6], BENCH: [-36.6, -5], POLE: [-42.6, 23.8], RAIL: 13.4, LEAVE: 100 };
// кто пляшет: место, куда лицом, чем обут (SHOES), как (GAIT), размер. Последние трое — зрители: на земле, лицом к помосту
const WHO = [
  [-3.5, -6.5, 0.4, 'bund', 0, 1], [10, -3.5, 2.6, 'cow', 1, 1.02], [-8, 5.5, 4.4, 'clog', 0, 1], [6.5, 8, 5.6, 'bund', 3, 0.98], [23.5, -3, 1.2, 'clog', 2, 1.04], [-16, -5, 3.4, 'cow', 5, 1], [20, 9.5, 3.1, 'bund', 1, 1.03], [7, -16, 5, 'boot', 0, 1], [-6, -19.5, 1.9, 'kid', 0, 0.72],
  [-2.5, 17, 2.2, 'boot', 4, 1], [-21.5, 7, 0.9, 'bund', 2, 1], [34.5, 5.5, 4.8, 'cow', 0, 0.97], [-20.5, -16.5, 5.3, 'clog', 3, 1], [38, -7.5, 2.9, 'bund', 5, 1], [11, 20.5, 0.2, 'kid', 2, 0.66], [-15.5, 18.5, 4, 'cow', 1, 1], [24.5, 20, 1.4, 'clog', 1, 1], [35.5, -20, 0.7, 'bund', 0, 1], [38, 17.5, 5.9, 'clog', 4, 0.96],
  [-4, -37, 0.16, 'bund', 0, 1], [11, -40.5, -0.12, 'clog', 0, 1], [27, -36.5, -0.4, 'kid', 0, 0.74],
].map(([x, z, yaw, kind, gait, k], i) => ({ i, x, z, yaw, kind, gait, k, low: i > 18 }));
export const CROWD = WHO.length, _WHO = WHO;
// кто за кем: от первой, с середины помоста, вширь; зрители — последними
const RANK = WHO.map(w => [w.i, w.low ? 900 + w.i : Math.hypot(w.x - WHO[0].x, w.z - WHO[0].z) + 7 * roll(w.i, 71)]).sort((a, b) => a[1] - b[1]).map(q => q[0]);

// ── доски ── ямы: у каждого, кто плясал, своя; у красной доска цела, протёрто под одним носком
const PIT = WHO.filter(w => !w.low).map(w => [w.x, w.z, 3.5 + 0.9 * roll(w.i, 5), 0.55 + 0.65 * roll(w.i, 6)]);
const pitAt = (x, z) => { let d = 0; for (const [a, b, r, h] of PIT) { const q = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (q < 1) d = Math.max(d, h * (1 - q) * (1 - q)); } return d; };
// тон доски: яма чуть темнее, скат от солнца — тень, скат к солнцу — светлый серп (солнце здесь низкое, с юго-запада: иначе яма видна пятном)
const toneOf = (t, x, z) => { let w = 0; for (const [a, b, r, h] of PIT) { const q = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (q < 1) w = Math.max(w, (1 - q) ** 2 * h); } const e = 0.6, sx = (pitAt(x - e, z) - pitAt(x + e, z)) / (2 * e), sz = (pitAt(x, z - e) - pitAt(x, z + e)) / (2 * e); return cl(t * (1 - 0.45 * w) + 0.46 * (0.7 * sx - 0.7 * sz), 0.045, 0.4); };
export const deckAt = (x, z) => VT.Y - pitAt(x, z);
const onDeck = (x, z, e = 0) => x > VT.X[0] - e && x < VT.X[1] + e && z > VT.Z[0] - e && z < VT.Z[1] + e;
export function vitusFloor(x, z, g) { if (onDeck(x, z)) return deckAt(x, z); const [a, b, c, d] = VT.RAMP; if (x >= a && x < b && z > c && z < d) return rampY(x, g); return undefined; }
const rampY = (x, g) => mix(VT.Y, g(VT.RAMP[1], 0) + 0.5, (x - VT.RAMP[0]) / (VT.RAMP[1] - VT.RAMP[0]));
// грань доски: волокно — по длине доски, место на ней — в графе узора (matter_wood.js): куски одной доски печатаются одной доской. flat — нормаль вверх: яма не черепица
function board(m, P, o, U, tone) { const k = m.p.length / 3, flat = !!tone; m.poly(P, o); P.forEach((_, j) => { if (tone) m.a[(k + j) * 4] = tone[j]; m.q[(k + j) * 4] = BUILT + U[j][0]; m.q[(k + j) * 4 + 1] = U[j][1]; if (flat) { m.n[(k + j) * 3] = 0; m.n[(k + j) * 3 + 1] = 1; m.n[(k + j) * 3 + 2] = 0; } }); }
function planks(m) {
  const [x0, x1] = VT.X, [z0, z1] = VT.Z, w = (z1 - z0) / VT.N;
  for (let j = 0; j < VT.N; j++) {
    const a = z0 + j * w + 0.07, b = a + w - 0.14, cut = mix(x0 + 22, x1 - 22, roll(j, 31)), c = (a + b) / 2;
    for (const [l0, l1, s] of [[x0 - 0.9 - 1.1 * roll(j, 32), cut - 0.08, 0], [cut + 0.08, x1 + 0.7 + 1.1 * roll(j, 33), 1]]) {
      const n = Math.max(4, Math.round((l1 - l0) / 1.7)), id = m.id(), t = 0.17 + 0.12 * roll(j * 2 + s, 34), dy = 0.22 * (roll(j * 2 + s, 35) - 0.5), xc = (l0 + l1) / 2, K = [a, mix(a, b, 0.5), b], Y = (x, z) => deckAt(x, z) + dy;
      for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) { const A = mix(l0, l1, i / n), B = mix(l0, l1, (i + 1) / n), [za, zb] = [K[q], K[q + 1]], P = [[A, Y(A, zb), zb], [B, Y(B, zb), zb], [B, Y(B, za), za], [A, Y(A, za), za]]; board(m, P, T(t, { id }), P.map(([x, , z]) => [x - xc, z - c]), P.map(([x, , z]) => toneOf(t, x, z))); }
      const e = m.i.length; m.box(l0, VT.Y - 1.15, a, l1, VT.Y + dy, b, { ...T(t * 0.8), skip: 'u' }); woodMark(m, e);
    }
  }
}
const BARRELS = [[-38, -19.6, 5.2], [-23.5, -20.2, 4.8], [-9, -19.8, 4.4]];
function frame(m, g) {
  const [x0, x1] = VT.X, [z0, z1] = VT.Z, e = m.i.length, y = VT.Y - 1.15, post = (x, z, r = 1.15) => m.box(x - r, g(x, z) - 3, z - r, x + r, y - 1.5, z + r, { ...T(0.34), skip: 'ud' });
  for (const z of [z0 + 5.2, 0, z1 - 1.4]) m.box(x0 - 0.4, y - 2, z - 0.85, x1 + 0.4, y, z + 0.85, { ...T(0.3), skip: 'u' });
  for (const z of [0, z1 - 1.4]) for (const x of [x0 + 1.4, -15, 15, x1 - 1.4]) post(x, z); for (const x of [6, 22, 40]) post(x, z0 + 5.2);
  // спереди, где земля уходит, помост стоит на бочках
  for (const [x, z, r] of BARRELS) { const y0 = Math.min(g(x - 4, z), g(x + 4, z), g(x, z - 4)) - 0.8, h = y - 2 - y0, n = 14, P = [[r * 0.84, 0], [r * 0.97, h * 0.28], [r, h * 0.52], [r * 0.96, h * 0.76], [r * 0.83, h]]; m.push().move(x, y0, z).lathe(P, n, { ...T(0.36), ph: 0.2 * x }).pop(); }
  // сходня с набойками
  const [a, b, c, d] = VT.RAMP, n = 3, w = (d - c) / n, tilt = (x, u) => rampY(x, g) + u; for (let k = 0; k < n; k++) { const za = c + k * w + 0.08, zb = za + w - 0.16, L = a + 0.3, R = b + 1.2 * roll(k, 44), A = [L, tilt(L, 0), za], B = [R, tilt(R, 0), za], o = { ...T(0.4 + 0.1 * roll(k, 45)), id: m.id() }, q = ([x, y], z, u = 0) => [x, y + u, z]; m.quad(q(A, zb), q(B, zb), q(B, za), q(A, za), o); m.quad(q(A, zb, -0.9), q(B, zb, -0.9), q(B, zb), q(A, zb), o); m.quad(q(B, za, -0.9), q(A, za, -0.9), q(A, za), q(B, za), o); m.quad(q(B, zb, -0.9), q(B, za, -0.9), q(B, za), q(B, zb), o); }
  for (let k = 0; k < 4; k++) { const x = a + 2.4 + k * 2.9; m.push().move(x, tilt(x, 0), 0).rotZ(Math.atan2(rampY(b, g) - VT.Y, b - a)); m.box(-0.5, -0.1, c + 0.5, 0.5, 0.42, d - 0.5, T(0.3)); m.pop(); }
  // перила: сзади и за спиной музыкантов; спереди помост открыт
  const H = VT.Y + VT.RAIL, rail = (P, r) => m.tube(P, r, 6, { ...T(0.46), id: m.id(), cap: true }), stake = (x, z) => m.box(x - 0.8, y - 3, z - 0.8, x + 0.8, H - 0.5, z + 0.8, { ...T(0.4), skip: 'd' });
  for (const x of [x0 + 0.6, x0 + 18, -8, 9.5, 27, x1 - 0.6]) stake(x, z1 - 0.7); for (const z of [z0 + 9, 4]) stake(x0 + 0.6, z); rail([[x0 - 1, H, z1 - 0.7], [-20, H - 0.2, z1 - 0.7], [5, H + 0.1, z1 - 0.7]], 0.72); rail([[3.4, H - 0.1, z1 + 0.2], [24, H, z1 + 0.2], [x1 + 1.2, H - 0.3, z1 + 0.2]], 0.68); rail([[x0 + 0.6, H + 0.3, z1 + 0.8], [x0 + 0.6, H + 0.1, 4], [x0 + 0.6, H, z0 + 7.4]], 0.7); rail([[x0 + 0.6, VT.Y + 6.6, z1], [x0 + 0.6, VT.Y + 6.4, z0 + 8]], 0.5);
  woodMark(m, e); for (const [x, z, r] of BARRELS) { const y0 = Math.min(g(x - 4, z), g(x + 4, z), g(x, z - 4)) - 0.8, h = y - 2 - y0; for (const [u, k] of [[0.08, 0.89], [0.27, 0.985], [0.77, 0.975], [0.92, 0.885]]) m.push().move(x, y0 + h * u - 0.45, z).lathe([[r * k + 0.13, 0], [r * k + 0.13, 0.9]], 14, { ...T(0.12), smooth: true, ph: 0.2 * x }).pop(); }
}
// протёрто под носком: чёрное с ломаным краем
function hole(m) { const [x, z] = TIP, id = m.id(), n = 9, P = k => { const a = -k / n * TAU, r = 1.05 * (0.72 + 0.5 * roll(k, 81)); return [x + Math.cos(a) * r * 0.9, VT.Y + 0.14, z + Math.sin(a) * r * 1.2]; }; m.poly(Array.from({ length: n }, (_, k) => P(k)).reverse(), { ...NIGHT, id }); }

// ── место музыкантов ── лавка на одного, высокий барабан ландскнехтов, дудка, часы: песок весь внизу. Деньги на коже барабана — живые (liveVitus)
const DR = { R: 4.7, H: 9.2 };
function band(m, g) {
  { const [x, z] = VT.BENCH, e = m.i.length, y = VT.Y; m.box(x - 1.9, y + 4.7, z - 7.5, x + 1.9, y + 5.6, z + 7.5, T(0.5)); for (const s of [-1, 1]) { m.box(x - 1.6, y, z + s * 5.4 - 0.5, x + 1.6, y + 4.7, z + s * 5.4 + 0.5, { ...T(0.36), skip: 'ud' }); } m.box(x - 0.5, y + 1.5, z - 5, x + 0.5, y + 2.5, z + 5, T(0.3)); woodMark(m, e); }
  // барабан: полосы пламенем, обручи зубцом, шнур зигзагом
  const [x, z] = VT.DRUM, { R, H } = DR, n = 24; m.push().move(x, VT.Y, z).rotY(0.2); m.lathe([[R, 0.7], [R, H - 0.7]], n, { smooth: true, id: m.id(), ...T(0.5), inks: k => (Math.floor(k / 2) % 2 ? BONE : NIGHT) });
  for (const [y0, y1] of [[0, 1.25], [H - 1.25, H]]) { const id = m.id(); m.lathe([[R + 0.5, y0], [R + 0.5, y1]], n, { smooth: true, id, ...T(0.7) }); m.poly(m.ring(n, y1, R + 0.5), { ...T(0.8), id }); }
  m.poly(m.ring(n, H + 0.03, R - 0.1), { ...T(0.86, { emis: 0.1 }), id: m.id() }); { const id = m.id(), q = 10; for (let k = 0; k < q; k++) { const a = k / q * TAU, b = (k + 0.5) / q * TAU, c = (k + 1) / q * TAU, P = (u, y) => [Math.sin(u) * (R + 0.34), y, Math.cos(u) * (R + 0.34)]; for (const [u, v, p, w] of [[a, b, 1.2, H - 1.2], [b, c, H - 1.2, 1.2]]) m.tube([P(u, p), P((u + v) / 2, (p + w) / 2).map((t, j) => (j === 1 ? t : t * 1.06)), P(v, w)], 0.15, 3, { ...T(0.9), id }); } }
  // палочки легли на край
  for (const [a, s] of [[0.9, 1], [1.25, -1]]) { m.push().move(-1.2, H + 0.3, -1.6 * s).rotY(a); m.tube([[0, 0, -2.6], [0, 0, 2.4]], 0.17, 4, { ...T(0.3), id: m.id() }); m.push().move(0, 0, 2.6).lathe([[0.05, -0.36], [0.36, 0], [0.05, 0.36]], 6, { ...T(0.3), smooth: true }).pop(); m.pop(); } m.pop();
  // дудка: раструбом к пляшущим; часы
  { const [bx, bz] = VT.BENCH; m.push().move(bx + 0.3, VT.Y + 6.02, bz + 4.4).rotY(Math.PI - 0.5).rotX(Math.PI / 2).lathe([[0.16, -4.2], [0.3, -3.9], [0.34, 1.6], [0.5, 2.6], [0.95, 3.5], [1.15, 3.9]], 9, { ...T(0.28), smooth: true, id: m.id() }).pop();
    m.push().move(bx + 0.1, VT.Y + 5.6, bz - 5.2); for (const y of [0, 4]) m.lathe([[1.25, y], [1.25, y + 0.4]], 8, { ...T(0.34), cap: 'ud', id: m.id() }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.4; m.tube([[Math.sin(a) * 1.08, 0.4, Math.cos(a) * 1.08], [Math.sin(a) * 1.08, 4, Math.cos(a) * 1.08]], 0.11, 3, T(0.3)); } m.lathe([[0.1, 2.2], [0.75, 2.9], [0.8, 4]], 9, { ...T(0.12), smooth: true, id: m.id() }); m.lathe([[0.8, 0.4], [0.78, 1.3], [0.1, 2.2]], 9, { ...BONE, smooth: true, id: m.id() }); m.pop(); }
  // шест с фонарём: плясали и ночью
  { const [px, pz] = VT.POLE, e = m.i.length, y1 = VT.Y + 27; m.tube([[px, g(px, pz) - 3, pz], [px + 0.3, y1, pz]], u => 0.95 - 0.35 * u, 6, { ...T(0.4), cap: true }); woodMark(m, e); m.tube([[px + 0.2, y1 - 2.2, pz], [px + 3, y1 - 0.6, pz - 1.2], [px + 5.4, y1 - 0.9, pz - 2.2]], 0.24, 4, T(0.3)); lantern(m); }
}
export const LAMP = { x: VT.POLE[0] + 5.4, y: VT.Y + 27 - 5.4, z: VT.POLE[1] - 2.2 };
function lantern(m) { m.push().move(LAMP.x, LAMP.y, LAMP.z); m.tube([[0, 4.5, 0], [0, 3, 0]], 0.14, 3, T(0.4)); m.lathe([[1.5, 1.9], [0.25, 3.2]], 6, { ...T(0.2), cap: 'd', id: m.id() }); m.lathe([[1.45, -2], [1.45, -1.5]], 6, { ...T(0.2), cap: 'ud', id: m.id() }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m.tube([[Math.sin(a) * 1.3, -1.5, Math.cos(a) * 1.3], [Math.sin(a) * 1.3, 1.9, Math.cos(a) * 1.3]], 0.13, 3, T(0.2)); } m.pop(); }
export function buildVitus(m, g, o = {}) { planks(m); frame(m, g); hole(m); band(m, g); return m; }

// ── башмаки ── носок к +z, подошва на нуле, начало под серединой. Кольца — по высоте: [верх, пятка, носок, ширина]; нос — насколько туп (2 — круглый, 4 — «коровья морда»)
const SHOES = {
  bund: { R: [[0, -2.35, 2.35, 0.8], [0.4, -2.5, 2.5, 0.92], [1.05, -2.5, 2.05, 0.9], [1.75, -2.45, 0.75, 0.8], [2.6, -2.3, -0.1, 0.74]], nose: 2.1, ink: NIGHT, rim: T(0.6), lace: true },
  cow: { R: [[0, -2.35, 2.5, 0.84], [0.35, -2.45, 2.6, 0.99], [0.85, -2.45, 2.35, 0.97], [1.2, -2.4, 1, 0.82], [1.5, -2.35, -0.2, 0.72]], nose: 4, ink: T(0.5), rim: BONE },
  clog: { R: [[0, -2.4, 1.8, 0.76], [0.45, -2.6, 2.65, 1], [1.05, -2.65, 3.15, 1.04], [1.6, -2.6, 1.5, 0.95], [1.95, -2.45, 0, 0.8]], nose: 1.8, ink: BONE, rim: BONE },
  boot: { R: [[0, -2.35, 2.35, 0.8], [0.45, -2.5, 2.5, 0.92], [1.1, -2.5, 1.95, 0.88], [1.95, -2.4, 0.35, 0.82], [4.5, -2.2, 0.15, 0.92]], nose: 2.2, ink: T(0.2), rim: T(0.7) },
  kid: { R: [[0, -2.35, 2.3, 0.9], [0.45, -2.5, 2.5, 1.04], [1.05, -2.5, 2.05, 1], [1.7, -2.45, 0.9, 0.9], [2.4, -2.35, 0.05, 0.82]], nose: 2.1, ink: BONE, rim: T(0.5), lace: true },
  red: { R: [[0, -2.35, 2.5, 0.84], [0.35, -2.45, 2.6, 0.97], [0.9, -2.45, 2.3, 0.94], [1.35, -2.4, 0.95, 0.82], [1.75, -2.35, -0.15, 0.73]], nose: 3, ink: RED, rim: RED, cross: true },
};
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
// fine: 3 — под ногами, 2 — рядом, 1 — с дороги, 0 — издали
function shoe(m, kind, fine) {
  const S = SHOES[kind], K = [5, 7, 8, 11][fine], L = fine > 2 ? S.R : fine > 1 ? [S.R[0], S.R[2], S.R[3], S.R[4]] : fine ? [S.R[0], S.R[2], S.R[4]] : [S.R[0], [S.R[4][0], S.R[4][1], 1.2, S.R[4][3]]], p = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e), ring = ([y, a, b, w], d = 0) => Array.from({ length: K }, (_, k) => { const u = k / K * TAU, c = Math.cos(u), s = Math.sin(u), e = c > 0 ? S.nose : 2.3, l = (b - a) / 2, z = (a + b) / 2 + p(c, e) * (l - d); return [p(s, e) * (w - d) * (c > 0 ? 1.05 : 0.9), y, z]; }), top = S.R[4];
  m.loft(L.map(r => ring(r)), { ...S.ink, id: m.id(), cap: fine > 2 ? 'a' : '' }); const inside = m.id(), rim = ring(top, fine ? 0.2 : 0.3); if (fine) { const a = ring(top), id = m.id(); for (let k = 0; k < K; k++) { const j = (k + 1) % K; m.quad(a[k], a[j], rim[j], rim[k], { ...S.rim, id }); } } m.poly(rim.map(([x, y, z]) => [x, y - (fine ? 0.3 : -0.02), z]), { ...NIGHT, id: inside });
  if (fine > 2 && S.cross) { const o = { ...NIGHT, id: m.id() }, y = z => mix(1.36, 0.95, cl((z - 0.95) / 1.35)) + 0.06; m.quad([-0.1, y(2), 2], [0.1, y(2), 2], [0.1, y(1), 1], [-0.1, y(1), 1], o); m.quad([-0.42, y(1.6) - 0.05, 1.6], [0.42, y(1.6) - 0.05, 1.6], [0.42, y(1.4) - 0.03, 1.4], [-0.42, y(1.4) - 0.03, 1.4], o); }
  if (fine > 2 && S.lace) { const id = m.id(), y = top[0] - 0.75, P = Array.from({ length: 9 }, (_, k) => { const u = k / 8 * TAU, z = (-2.42 + 0.35) / 2 + Math.cos(u) * 1.46; return [Math.sin(u) * 0.97, y + 0.12 * Math.cos(u), z]; }); m.tube(P, 0.15, 3, { ...S.rim, id }); }
}
const TIP = (() => { const a = 0.26, [x, z] = VT.RED, yaw = Math.PI - 0.35, c = Math.cos(yaw + a), s = Math.sin(yaw + a); const X = x + Math.cos(yaw) * 1.25, Z = z - Math.sin(yaw) * 1.25; return [X + s * 1.9, Z + c * 1.9]; })();

// ── шаг ── у каждого свой: per — через сколько долей та же нога приземляется, off — в какую, air — сколько летит, h — высота, kick — вперёд на лету, toe — носок вверх (−), spin — поворот за долю, wide — как расставлены, tap — куда ставит (пятка, носок)
const GAIT = [
  { per: [2, 2], off: [0, 1], air: 0.85, h: 3.3, kick: 1.9, toe: -0.5, spin: 0, wide: 1.45 },                     // с ноги на ногу
  { per: [1, 4], off: [0, 0], air: 0.66, h: 3.5, kick: 0.5, toe: -0.25, spin: 0, wide: 1.6 },                     // топает
  { per: [2, 2], off: [0, 0], air: 0.95, h: 4, kick: 0.3, toe: 0.3, spin: 0, wide: 1.5, jack: 1.3 },               // скачет
  { per: [2, 2], off: [0, 1], air: 0.85, h: 2.3, kick: 0.9, toe: -0.2, spin: TAU / 16, wide: 1.35 },               // кружит
  { per: [4, 4], off: [0, 2], air: 1.7, h: 0.6, kick: 0, toe: 0.55, spin: 0, wide: 1.5 },                         // еле волочит
  { per: [1, 4], off: [0, 0], air: 0.62, h: 1.5, kick: 0, toe: 0, spin: 0, wide: 1.5, tap: [0, 1, 0, -1] },       // пятка — носок
];
// где нога f стоит после своего k-го приземления: [вбок, вперёд, поворот, носок] от середины ямы
function plant(w, f, k) {
  const G = GAIT[w.gait], t = G.off[f] + G.per[f] * k, s = f ? 1 : -1, q = ((k % 97) + 97) % 97, a = w.yaw + G.spin * t + (G.spin ? 0 : 0.45 * Math.sin(t * 0.21 + w.i)), wide = (G.wide + (G.jack && q % 2 ? G.jack : 0)) * (0.9 + 0.3 * roll(q, w.i + 5)), tap = G.tap && !f ? G.tap[((k % 4) + 4) % 4] : 0;
  const u = s * wide + 0.5 * Math.sin(t * 0.37 + w.i * 2), v = 0.9 * (roll(q, w.i * 2 + f + 11) - 0.5) + 0.7 * Math.sin(t * 0.29 + w.i) + 1.7 * tap; return [(u * Math.cos(a) + v * Math.sin(a)) * w.k, (-u * Math.sin(a) + v * Math.cos(a)) * w.k, a + s * (0.1 + 0.34 * roll(q, w.i + f * 7 + 23)), tap ? -0.55 * tap : 0];
}
// нога f в своей доле c: [x, выше пола, z, поворот, носок вниз]; amp — насколько разошёлся
export function footAt(w, f, c, amp = 1) {
  const G = GAIT[w.gait], k = Math.floor((c - G.off[f]) / G.per[f] + 1e-9), t = G.off[f] + G.per[f] * k, A = plant(w, f, k), lift = t + G.per[f] - G.air; if (c <= lift) return [A[0], 0, A[1], A[2], A[3]];
  const v = cl((c - lift) / G.air), B = plant(w, f, k + 1), e = smooth(v), arc = Math.sin(Math.PI * v), drop = G.h * amp * w.k * (v < 0.62 ? Math.sin(v / 0.62 * Math.PI / 2) : Math.cos((v - 0.62) / 0.38 * Math.PI / 2)), d = wrap((B[2] - A[2]) / TAU) * TAU, a = A[2] + d * e, kick = G.kick * amp * arc * w.k;
  return [mix(A[0], B[0], e) + Math.sin(a) * kick, drop, mix(A[1], B[1], e) + Math.cos(a) * kick, a, mix(A[3], B[3], e) + G.toe * amp * arc];
}

// ── доля ── одна на весь помост. G — счёт долей, на целой приземляются. Берётся у музыки (heard.js: pos, bpm; не узнан темп — по ударам), держится и после неё: в той же мере бьёт носком красная
const S0 = { t: null, tk: null, G: 0, bpm: 92, play: 0, n: 0, want: 0, wet: 0, hit: -1e9, ibi: 0.65, odd: 0, bob: 0.5, W: 0, rate: 2, nW: 0, idle: 9, who: null, red: 1, hush: 9, flee: null, heard: false, bar: -1, said: 0 }, S = { ...S0 };
export const _S = S;
const fresh = w => ({ on: false, step: false, base: 2 * Math.floor(roll(w.i, 91) * 24), from: 0, till: null, amp: 0, dx: 0, dz: 0, hop: null, kick: null });
// в какой мере играли в последний раз: помнится в браузере, и завтра красная бьёт в ней же
const KEY = 'ardet3d_vitus', recall = () => { try { const v = +localStorage.getItem(KEY); return v >= 50 && v <= 220 ? v : null; } catch (e) { return null; } }, keep = () => { try { localStorage.setItem(KEY, String(Math.round(S.bpm * 10) / 10)); } catch (e) { /* без памяти */ } };
export const forget = () => Object.assign(S, S0, { who: WHO.map(fresh) });
forget();
// своя доля у пары: пляшет — идёт с общей, а заразилась шагом (step) — со счётом его шагов; встала — стоит на целой, обеими ногами
const clock = q => (q.step ? S.W : S.G), local = q => (q.on ? q.base + clock(q) - q.from : q.base);
function beatStep(t, dt) {
  const was = S.G, play = HEAR.play || 0, hit = HEAR.airAt; if (!S.heard) { S.heard = true; S.bpm = recall() ?? S.bpm; } if (S.play && !play) keep(); let step = S.bpm / 60 * dt;
  if (play) {
    if (hit !== undefined && hit !== S.hit && hit <= t + 0.5) { const d = hit - S.hit; S.hit = hit; if (!HEAR.bpm && d > 0.2 && d < 4) { let i = d; while (i > 0.84) i /= 2; while (i < 0.4) i *= 2; if (Math.abs(i / S.ibi - 1) < 0.14) { S.ibi = mix(S.ibi, i, 0.3); S.odd = 0; } else if (++S.odd > 2) { S.ibi = i; S.odd = 0; } S.G += 0.45 * wrap(-S.G); } }
    if (HEAR.bpm) { S.bpm = HEAR.bpm; if (HEAR.pos !== null && HEAR.pos !== undefined) { step = S.bpm / 60 * dt; const e = wrap(HEAR.pos - S.G - step); step += e * (S.n ? 1 - Math.exp(-dt * 9) : 1); } } else { S.bpm = 60 / S.ibi; step = dt / S.ibi; }
  }
  S.G += Math.max(0, step); S.play = play; const loud = play ? (t - S.hit < 3.2 ? 1 : 0.22 + 0.4 * (HEAR.loud || 0)) : 0; S.wet = AIR.rain > 0.25 ? 4 : 0; S.want = S.flee !== null ? 0 : Math.max(S.wet, Math.round(loud * CROWD)); S.hush = play || AIR.noon > 0.2 ? 0 : S.hush + dt;
  if (Math.floor(S.G / 2) > Math.floor(was / 2)) crowd(t);
}
// через долю: сильнее музыка — больше пляшет, по одному, по двое, по пять; тише — меньше; смолкла — встают вразнобой
function crowd(t) {
  const top = 2 * Math.floor(S.G / 2); if (S.n < S.want) S.n = Math.min(S.want, S.n + Math.max(1, Math.round(S.n * 0.55))); else if (S.n > S.want) S.n = S.want ? Math.max(S.want, S.n - 2) : 0;
  RANK.forEach((i, r) => { const q = S.who[i], go = r < S.n; if (q.on && q.step) return; if (go && !q.on) { q.on = true; q.from = top; q.till = null; } else if (!go && q.on && q.till === null) q.till = top + (S.want ? 0 : 2 * Math.floor(roll(i, 41 + top % 13) * 2.4)); if (go) q.till = null; });
}
// странник на помосте: шаг его — удар снизу. bob — тот же счёт, что у звука шагов (main.js S.bob): целое — нога на земле
function treadStep(E, t, dt) {
  const v = E.vel || 0, was = Math.floor(S.bob - 0.75); S.bob = v < 1 ? 0.5 : S.bob + v * dt / strideOf(v); const down = Math.floor(S.bob - 0.75) > was && v > 6 && onDeck(E.x, E.z); if (down) for (const w of WHO) { if (w.low) continue; const q = S.who[w.i], d = Math.hypot(w.x + q.dx - E.x, w.z + q.dz - E.z), a = (E.calm ? 0.5 : 1) * (v > 74 ? 1.5 : 1) * Math.exp(-d / 13); if (a > 0.12) q.kick = { t: t + d / 420, a, n: S.bob | 0 }; }
  for (const w of WHO) { const q = S.who[w.i], x = w.x + q.dx, z = w.z + q.dz, dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); if (q.hop && t < q.hop.t + 0.26) continue; if (d < 7.5 && !E.seam) { const k = 9.5 - d, u = d > 0.1 ? [dx / d, dz / d] : [1, 0]; aside(w, q, t, x + u[0] * k, z + u[1] * k); } else if (q.dx || q.dz) { if (Math.hypot(w.x - E.x, w.z - E.z) > 11) aside(w, q, t, w.x, w.z); } }
  return down;
}
// ── заразна ── счёт шагов странника, W: целое — его нога на земле, как и на слух. Идёт ближе R от помоста, и музыки нет — каждые два шага к переступающим прибавляется пара, тем больше, чем он ближе. Встал, ушёл, заиграла музыка — счёт ещё идёт
// по инерции, и на нём они одна за другой становятся на обе ноги: последняя заразилась — первой и стала
export const CATCH = { R: 150, LEAST: 2, MOST: 5, STOP: 0.35, AMP: 0.62 };
function strideBeat(E, dt) {
  const was = S.W, v = E.seam ? 0 : E.vel || 0, go = v > 6, D = Math.hypot(E.x, E.z), sick = S.who.some(q => q.on && q.step); S.idle = go ? 0 : S.idle + dt;
  if (go) { S.rate = mix(S.rate, v / strideOf(v), sick ? 1 - Math.exp(-dt * 5) : 1); const e = wrap(S.bob - 0.75 - S.W - S.rate * dt); S.W += Math.max(0, S.rate * dt + e * (sick ? 1 - Math.exp(-dt * 8) : 1)); } else if (sick) S.W += S.rate * dt;
  const free = !S.play && !S.wet && S.n === 0 && S.flee === null && !(AIR.noon > 0.2), want = free && S.idle < CATCH.STOP && D < CATCH.R ? CATCH.LEAST + Math.round(((E.calm ? 3 : CATCH.MOST) - CATCH.LEAST) * cl(1.25 * (1 - D / CATCH.R))) : 0;
  if (Math.floor(S.W / 2) <= Math.floor(was / 2)) return; const top = 2 * Math.floor(S.W / 2); if (S.nW < want) S.nW++; else if (!want) S.nW = 0;
  for (let r = 0; r < S.nW; r++) { const q = S.who[RANK[r]]; if (!q.on) Object.assign(q, { on: true, step: true, from: top, till: null }); else if (q.step) q.till = null; }
  if (!S.nW) RANK.map(i => S.who[i]).filter(q => q.on && q.step).reverse().forEach((q, j) => { const at = top + (S.play ? 0 : 2 * Math.ceil(0.6 * j)); q.till = q.till === null ? at : Math.min(q.till, at); });
}
function aside(w, q, t, x, z) { if (!w.low) { x = cl(x, VT.X[0] + 3, VT.X[1] - 3); z = cl(z, VT.Z[0] + 3, VT.Z[1] - 3); } q.hop = { t, x0: q.dx, z0: q.dz, x1: x - w.x, z1: z - w.z }; }

// ── прочь от огня ── через край, на дорогу и по ней на запад; RUN — их дорога от помоста
const WAY = [[5756, 11734], [5738, 11716], [5708, 11715], [5693, 11725], [5669, 11744], [5646, 11763], [5620, 11778], [5592, 11786], [5550, 11794], [5523, 11807], [5491, 11828], [5449, 11846], [5389, 11856], [5334, 11886]].map(([x, y]) => [x - VT.AT[0], y - VT.AT[1]]), RUN = { V: 84, STRIDE: 13.5, EACH: 0.42 };
const wayOf = w => { const P = [[w.x, w.z], [w.low ? w.x - 8 : mix(w.x, -8, 0.4), -29 - 5 * roll(w.i, 3)], ...WAY.slice(1).map(([x, z], j) => [x, z + 11 * (roll(w.i * 3 + (j >> 2), 17) - 0.5)])], L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return { P, L }; };
const WAYS = WHO.map(wayOf), alongWay = ({ P, L }, s) => { let k = 1; while (k < L.length - 1 && L[k] < s) k++; const u = cl((s - L[k - 1]) / (L[k] - L[k - 1] || 1)), a = P[k - 1], b = P[k]; return [mix(a[0], b[0], u), mix(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1])]; };
// сколько пробежал: с помоста срывается не сразу
const fled = (w, t) => Math.max(0, (t - S.flee - (RANK.indexOf(w.i) * RUN.EACH * 0.5 + 0.5 * roll(w.i, 61))) * RUN.V * (0.9 + 0.25 * roll(w.i, 62)));
function runFoot(w, f, s, g) { // бежит вприпрыжку: нога стоит, пока тело над ней
  const u = s / RUN.STRIDE + f, k = Math.floor(u / 2), v = u / 2 - k, A = alongWay(WAYS[w.i], Math.max(0, (2 * k - f) * RUN.STRIDE)), B = alongWay(WAYS[w.i], Math.max(0, (2 * k + 2 - f) * RUN.STRIDE)), e = smooth((v - 0.3) / 0.7), side = (f ? 1 : -1) * 1.3 * w.k, at = P => { const x = P[0] + Math.cos(P[2]) * side, z = P[1] - Math.sin(P[2]) * side; return [x, groundOf(x, z, g), z, P[2]]; }, a = at(A), b = at(B);
  return [mix(a[0], b[0], e), mix(a[1], b[1], e) + 3.4 * Math.sin(Math.PI * e), mix(a[2], b[2], e), a[3] + wrap((b[3] - a[3]) / TAU) * TAU * e, v < 0.3 ? 0 : 0.7 * Math.sin(Math.PI * e) * (e < 0.5 ? 1 : -0.5)];
}
const groundOf = (x, z, g) => (onDeck(x, z) ? deckAt(x, z) : g(x, z));

// ── звук ── дерево о доску: башмак, сабо, носок; деньги на коже
export const CLACK = {
  bund: [0.16, b => b.hit(1, [[132, 0.9, 0.03], [262, 0.8, 0.022], [470, 0.4, 0.012]], 2.6).grit(0.16, 4, 700, 2100, 0.8, 0.04)], clog: [0.16, b => b.hit(1, [[236, 0.8, 0.026], [512, 1, 0.018], [940, 0.7, 0.011], [1720, 0.35, 0.006]], 0.9)],
  tap: [0.14, b => b.hit(1, [[178, 1, 0.026], [342, 0.7, 0.017], [610, 0.35, 0.009]], 2)], coin: [0.2, b => b.hit(0.6, [[3100, 0.8, 0.02], [4700, 0.6, 0.014], [6900, 0.3, 0.008]], 0.3).hit(0.4, [[3650, 0.8, 0.018], [5400, 0.5, 0.01]], 0.3, 0.035).hit(0.5, [[96, 1, 0.05]], 6)], ash: [0.16, b => b.hiss(1, 95, 640, 0.1, 0, 0.3, 1.4).hit(0.6, [[62, 1, 0.04]], 18)],
};
export const VOICES = { ONCE: 2, BEAT: 4 };
const clack = (E, kind, x, z, lv, at, rate) => sound(E, 'vt-' + kind, CLACK[kind], x, z, { R: 230, lv, at, rate });

// ── живое ──
const put = (m, w, f, [x, y, z, yaw, pitch], fine, id) => { const s = w.k; m.push().move(x, y, z).rotY(yaw); if (pitch) { const p = (pitch > 0 ? 2 : -2) * s; m.move(0, 0, p).rotX(pitch).move(0, 0, -p); } m.scale(f ? s : -s, s, s); m.stamp(part(w.kind + fine + (f ? 'r' : 'l'), q => { shoe(q, w.kind, fine); if (!f) flip(q); }), fine > 2 ? {} : { id: id ?? m.id() }); m.pop(); };
// левый — зеркало правого: грани развернуть, иначе вывернется
const flip = q => { for (let i = 0; i < q.i.length; i += 3) { const a = q.i[i + 1]; q.i[i + 1] = q.i[i + 2]; q.i[i + 2] = a; } };
const fineOf = d => (d < 27 ? 3 : d < 75 ? 2 : d < 200 ? 1 : 0);
export function liveVitus(m, tk, E, g, mem) {
  const t = tk / 60; if (S.t === null || Math.abs(t - S.t) > 30) { S.t = t; } const dt = E.paper && !HEAR.play ? 0 : cl(t - S.t, 0, 0.25); S.t = t; const D = Math.hypot(E.x, E.z), due = E.due ?? Infinity;
  if (due < VT.LEAVE && S.flee === null) S.flee = mem.t === undefined && due < VT.LEAVE - 12 ? t - 60 : t; if (due > VT.LEAVE + 60) S.flee = null; mem.t = t;      // застал огонь уже рядом — их здесь нет
  const was = S.G; const wasW = S.W; if (dt) { beatStep(t, dt); treadStep(E, t, dt); strideBeat(E, dt); } if (D > 1500) return; const ev = [], late = HEAR.play ? Math.min(0.4, lateOf()) * S.bpm / 60 : 0;      // стук — раньше шага настолько, насколько опаздывают наушники: трек в них опаздывает так же
  for (const w of WHO) {
    const q = S.who[w.i]; if (q.on && q.till !== null && clock(q) >= q.till) { q.base += q.till - q.from; q.on = q.step = false; } q.amp = cl(q.amp + (q.on ? dt * 0.9 : -dt * 3), 0.45, q.step ? CATCH.AMP : 1);
    const far = S.flee === null ? 0 : fled(w, t); if (far > 560) continue; if (far > 0) { const A = alongWay(WAYS[w.i], far), d = Math.hypot(A[0] - E.x, A[1] - E.z); for (const f of [0, 1]) put(m, w, f, runFoot(w, f, far, g), fineOf(d)); if (d < 120 && Math.floor(far / RUN.STRIDE) > Math.floor((far - dt * RUN.V) / RUN.STRIDE)) ev.push([d, w.kind, A[0], A[1], 0.03, 0]); continue; }
    const c = local(q), d = Math.hypot(w.x - E.x, w.z - E.z), fine = fineOf(d); let hx = q.dx, hz = q.dz, hy = 0; if (q.hop) { const u = cl((t - q.hop.t) / 0.24); hx = mix(q.hop.x0, q.hop.x1, smooth(u)); hz = mix(q.hop.z0, q.hop.z1, smooth(u)); hy = 2.2 * Math.sin(Math.PI * u); if (u >= 1) { q.dx = q.hop.x1; q.dz = q.hop.z1; q.hop = null; ev.push([d, w.kind, w.x + hx, w.z + hz, 0.05, 0]); } }
    let ky = [0, 0], kr = 0; if (q.kick) { const u = t - q.kick.t, a = q.kick.a; for (const f of [0, 1]) { const T0 = 0.15 + 0.11 * a + 0.03 * roll(w.i * 2 + f, q.kick.n), v = (u - 0.012 * f) / T0; if (v > 0 && v < 1) ky[f] = 2.1 * a * 4 * v * (1 - v); } kr = 0.2 * a * (roll(w.i, q.kick.n + 3) - 0.5); if (u > 0.32) { q.kick = null; } else if (u >= 0.2 && u - dt < 0.2) ev.push([d, w.kind, w.x + hx, w.z + hz, 0.045 * a, 0]); }
    const G = GAIT[w.gait]; for (const f of [0, 1]) { const P = footAt(w, f, c, q.amp), x = w.x + hx + P[0], z = w.z + hz + P[2]; put(m, w, f, [x, groundOf(x, z, g) + P[1] + hy + ky[f] + 0.02, z, P[3] + (ky[f] ? kr : 0), P[4]], fine);
      if (q.on) { const lag = q.step ? 0 : late, left = G.off[f] + G.per[f] * Math.ceil((c + lag - G.off[f]) / G.per[f] - 1e-6) - c - lag, adv = q.step ? S.W - wasW : S.G - was; if (left >= 0 && left < adv) ev.push([d, w.kind, x, z, (q.step ? 0.055 : 0.036) * q.amp, left / (q.step ? S.rate : S.bpm / 60)]); } }
  }
  purse(m, t, E);
  if (!E.seam && !E.paper) { ev.sort((a, b) => a[0] - b[0]); const bar = Math.floor(S.play ? S.G : t * 2); if (bar !== S.bar) { S.bar = bar; S.said = 0; } const few = ev.slice(0, Math.max(0, Math.min(VOICES.ONCE, VOICES.BEAT - S.said))); S.said += few.length;      // слышны ближние: не больше двух разом и четырёх на долю — остальные пляшут молча
    few.forEach(([d, k, x, z, lv, at], j) => clack(E, k === 'clog' || k === 'kid' ? 'clog' : 'bund', x, z, lv, at, 0.88 + 0.26 * roll(Math.floor(S.G) + j, 51))); }
}
// деньги на коже: лежат — и подскакивают от удара; удар слышен коже всегда
const COINS = Array.from({ length: 6 }, (_, k) => [1.2 + 1.9 * Math.sqrt(roll(k, 15)), k * 2.4 + roll(k, 16), 0.52 + 0.1 * roll(k, 17)]);
function purse(m, t, E) {
  const [x, z] = VT.DRUM, D = Math.hypot(E.x - x, E.z - z); if (D > 420) return; if (S.coin !== S.hit && HEAR.play) { if (S.coin !== undefined && D < 90 && !E.seam && !E.paper) clack(E, 'coin', x, z, 0.02, 0, 0.94 + 0.12 * roll(Math.floor(S.hit * 10), 28)); S.coin = S.hit; } const u = t - S.hit, k0 = HEAR.play && u >= 0 && u < 0.5 ? 1 : 0; m.push().move(x, VT.Y + DR.H + 0.06, z); COINS.forEach(([r, a, R], k) => { const T0 = 0.2 + 0.14 * roll(k, 18), v = u / T0, h = k0 && v < 1 ? (0.9 + 1.1 * roll(k, 19)) * 4 * v * (1 - v) : 0; m.push().move(Math.sin(a) * r, h, Math.cos(a) * r).rotX(h ? 0.9 * v : 0).lathe([[R, 0], [R, 0.16]], D < 60 ? 8 : 5, { ...T(0.18), cap: 'ud', id: m.id() }).pop(); }); m.pop();
}

// ── красная ── пока играет, стоит, как велено: пятки вместе. Смолкло — три удара носком и вдох, в той же доле; ни дождь, ни чужой шаг ей не указ. Под огнём стоит тоже; на золе бьёт опять
const HEEL = Math.PI - 0.35;
const tapOf = c => { const k = Math.floor(c), v = c - k; if (((k + 1) % 4 + 4) % 4 === 3) return 0; return v < 0.42 ? 0 : v < 0.8 ? smooth((v - 0.42) / 0.38) : 1 - ((v - 0.8) / 0.2) ** 2; };
function pair(m, x, y, z, up, fine) { const w = { k: 1, kind: 'red' }, X = Math.cos(HEEL), Z = -Math.sin(HEEL); for (const f of [0, 1]) { const s = f ? 1.25 : -1.25; put(m, w, f, [x + X * s, y, z + Z * s, HEEL + (f ? 0.26 : -0.2), f ? -0.5 * up : 0], fine); } }
const EAR = { E: null, tk: 0 };
export function liveRed(m, tk, E, g, mem) {
  const [x, z] = VT.RED, D = Math.hypot(E.x - x, E.z - z); if (D > 1400) return; const quiet = S.hush > 0.4 && S.n <= S.wet && S.flee === null; mem.k = cl((mem.k ?? 1) + (quiet ? 0.05 : -0.2)); const up = tapOf(S.G) * mem.k * (E.calm ? 0.6 : 1); pair(m, x, VT.Y + 0.02, z, up, fineOf(D * 0.6));
  const k = Math.floor(S.G); if (k !== mem.b) { if (mem.b !== undefined && mem.k > 0.6 && ((k % 4) + 4) % 4 !== 3 && !E.paper && !E.seam) clack(E, 'tap', x, z, 0.055, 0, 0.96 + 0.08 * roll(k, 27)); mem.b = k; }
}
let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(VT.AT[0] + VT.RED[0], VT.AT[1] + VT.RED[1])), since = u => timeOf(burnNow()) - timeOf(b0 + u), FALL = { DECK: 30, G: 80 };
// что ещё не сгорело: обручи бочек и деньги. Держались, пока держались доски
function leftovers(m, g, s) {
  const k = cl(s / 0.5); BARRELS.forEach(([x, z, r], i) => { for (let j = 0; j < 4; j++) { const a = roll(i * 4 + j, 101) * TAU, d = 1.5 + 4.5 * roll(i * 4 + j, 102), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d * 0.7, R = r * (j % 3 ? 0.98 : 0.89) + 0.1, y = mix(VT.Y - 4, g(X, Z) + 0.16 + 0.34 * j, k); m.push().move(X, y, Z).rotY(a).rotX(k * (0.05 + 0.16 * roll(i * 4 + j, 103) + (j === 2 && i === 1 ? 0.5 : 0))); const id = m.id(); m.lathe([[R, 0], [R, 0.55]], 16, { ...T(0.5), smooth: true, id }); m.lathe([[R - 0.12, 0.55], [R - 0.12, 0]], 16, { ...T(0.3), smooth: true, id }); m.pop(); } });
  const [x, z] = VT.DRUM, id = m.id(); for (let j = 0; j < 7; j++) { const a = j * 2.4, d = 1.2 + 5 * roll(j, 104), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; m.push().move(X, mix(VT.Y + DR.H, g(X, Z) + 0.12, k * k), Z).rotX(0.3 * (roll(j, 105) - 0.5)).lathe([[0.6, 0], [0.6, 0.16]], 7, { ...BONE, cap: 'u', id }).pop(); }
}
export function flowRed(m, g) {
  const F = passed(), [x, z] = VT.RED, yg = g(x, z) + 0.1, s = F < FALL.DECK ? 0 : since(FALL.DECK), y = Math.max(yg, VT.Y - FALL.G * s * s), on = s > 4, c = EAR.tk / 60 * S.bpm / 60, E = EAR.E; pair(m, x, y, z, on ? tapOf(c) : 0, E ? fineOf(Math.hypot(E.x - x, E.z - z)) : 2);
  if (s > 0) leftovers(m, g, s); const k = Math.floor(c); if (k !== S.red) { if (on && E && !E.paper && !E.seam && ((k % 4) + 4) % 4 !== 3) clack(E, 'ash', x, z, 0.05, 0, 1); S.red = k; }
}
const listen = (m, tk, calm, g, E) => { EAR.E = E; EAR.tk = tk; };                                // кто смотрит и который час — огню этого не говорят

// ── упоры ── перила, барабан, лавка. Спереди помост открыт: где он выше колена, с земли не шагнуть, а спрыгнуть можно
const [X0, X1] = VT.X, [Z0, Z1] = VT.Z, FEET = [[X0 - 3.4, X1 + 1.4, Z1 - 4.2, Z1 + 3.4], [X0 - 3.4, X0 + 4, Z0 + 5, Z1 + 3.4], [...VT.DRUM, DR.R + 3.2], [VT.BENCH[0] - 3.4, VT.BENCH[0] + 3.4, VT.BENCH[1] - 9, VT.BENCH[1] + 9]];
export const ROWS = [
  ['path_vitus', VT.AT, {}, buildVitus, 1, [0, 0], FEET, [-62, 66, -46, 46], { view: [-76, -5], stay: 20, floor: vitusFloor, floorBox: [X0 - 2, VT.RAMP[1] + 1, Z0 - 2, Z1 + 2], step: 'wood', live: liveVitus, lives: [], own: d => (d < 620 ? 0 : d < 1500 ? 4 : 40), lamps: [{ ...LAMP, r: 120, k: 0.85, breath: 0.12, flicker: 0.1, ph: 0.3 }] }],
  ['path_vitus_red', VT.AT, { stone: true, of: 'path_vitus' }, m => m, 1, [0, 0], [], null, { live: liveRed, lives: [], flow: flowRed, own: d => (d < 500 ? 0 : 6), glow: { build: listen, every: () => 0 } }],
];
// что помнит о страннике: в какой мере ему играли
export const KEYS = [KEY];
