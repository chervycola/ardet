// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Герцог в колпаке (запад 9). Одна из двух литых вещей девятого кольца (решение 30.12.2026); общее для всех — roadkit.js, литьё — matter_plastic.js (строка с cast)
//   Глазго. С 1844 года перед биржей стоит конный герцог Веллингтон: бронза на граните, по бокам военные рельефы; правая рука на бедре, голова чуть вправо; работа Карло Марокетти.
//   Не позже восьмидесятых ему на голову начали ставить дорожный конус. Город снимает — ставят новый, бывало, через несколько часов. В 2013-м решили поднять постамент вдвое, чтобы не лазили: за сутки против
//   подписались больше десяти тысяч человек, страницу в защиту отметили семьдесят тысяч, и план отозвали. Снять конус стоило, по счёту самого города, сто фунтов за раз, до десяти тысяч в год.
//   Шпор и половины сабли у герцога нет.
//   Издали — всадник на бугре и на самом верху одна гладкая красная точка: ради неё и сворачивают с дороги. Вблизи видно, как туда лезут: по правому боку, к дороге, одним столбом снизу вверх идут
//   места, стёртые до блеска, — рёбра ступеней, цоколь, ствол пушки и рамка рельефа, карниз, доска, колено коня, сапог, бедро, лука седла, рука от кисти до плеча. С левого бока ни одного. Кто обошёл
//   или идёт обратно, видит вторую половину: снятые конусы, вложенные один в другой ровно, выше постамента, — второй памятник — и казённую лестницу на цепи. Тем, кто снимает, она нужна; тем, кто ставит, — нет.
//   После огня бронза, камень, лестница и цепь стоят в копоти, а конус не горел — размяк: углы подошвы обвисли на брови и плечи, верх над поясом упал вперёд. Это тот же дорожный конус, белый пояс
//   и квадратная подошва при нём, — и уже колпак; теперь его не снять. Стопка осела и согнулась — кланяется герцогу. Потёков нет: на лице и на груди они читались кровью.
//   Наше: дорога и бугор; поза коня (шаг, поднятая нога); рост — всадник четыре метра против 3,6, постамент 2,9 против 2,6, конус в полтора раза больше настоящего; настоящий смотрит ровно на
//   восток, наш довёрнут к северу, чтобы от городка он был в три четверти; строй и пушка на рельефе; стёртая цепочка, стопка, ограда и лестница — придуманы, сам обычай — нет. Земля под ступенями подсыпана (road_w9_bank.js).
// Оси: +x — восток (городок), +z — юг. В мерах всадника: +z — куда едет, +x — его левый бок, y — вверх от земли под серединой.
// ═══════════════════════════════════════
import { C, spline, framesOf, sweepRings } from './mesh.js';
import { cl, mix, smooth, roll, hit, PRESS } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
import { DUKE, STEPS, world } from './road_w9_bank.js';
export { DUKE };
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const inDuke = m => m.push().rotY(DUKE.TURN);
const sgp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p), at4 = (L, u) => L[Math.round(u * (L.length - 1))];
// кольцо тела: A — верх (хребет), B — низ [y, z], w — полуширина; bulge — шире к верху (+) или к низу (−)
const hoop = (v, n) => { const cy = (v[0] + v[2]) / 2, cz = (v[1] + v[3]) / 2, uy = (v[0] - v[2]) / 2, uz = (v[1] - v[3]) / 2, w = Math.max(0.3, v[4]); return Array.from({ length: n }, (_, k) => { const a = k / n * TAU, c = Math.cos(a); return [-w * Math.sin(a) * (1 + v[5] * c), cy + uy * c, cz + uz * c]; }); };
// ряд колец через опорные: между соседними — по гладкой кривой
const through = (P, m) => { const n = P[0].length, out = [], N = P.length; for (let i = 0; i < N - 1; i++) for (let j = 0; j < (i === N - 2 ? m + 1 : m); j++) { const t = j / m, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N - 1, i + 2)]; out.push(Array.from({ length: n }, (_, v) => 0.5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t * t + (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t * t * t))); } return out; };
const BRONZE = { ...T(0.2), hatch: 'ring' }, RIGHT = [-1, 0.1, 0];

// ── конь ── нос — +z, левый бок — +x, копыта на y = 0; рост в холке 36. Идёт шагом: правая передняя поднята, правая задняя впереди, левая задняя сзади
// тело одним чехлом: от седалища по хребту к холке, по гребню шеи к затылку и по морде к губам. Верх y, z; низ y, z; полуширина; шире к верху
const BODY = [
  [32.6, -21.4, 24.6, -20.4, 0.7, 0], [33.4, -20.2, 23, -18.8, 4.1, 0.1], [35, -17.4, 21.8, -16, 6, 0.12], [36.5, -13, 21, -12, 6.7, 0.1], [35.7, -8.6, 20.9, -8, 6.3, 0], [34.4, -4.2, 19.6, -4, 6.4, -0.06], [34, 0.2, 18.6, 0, 6.6, -0.08], [34.9, 4, 18.3, 4, 6.3, -0.08], [36.6, 7, 18.9, 8.4, 5.9, -0.1],
  [38.6, 8.4, 20.8, 12.6, 5.8, -0.14], [41, 9.5, 24.4, 16, 5.3, -0.18], [43.8, 10.9, 29.2, 17.6, 4.2, -0.16], [46.3, 12.8, 34, 17.5, 3.2, -0.08], [48.1, 15, 38.2, 16.8, 2.5, 0], [49, 17.4, 41, 16.9, 2.2, 0.02],
  [48.4, 19.4, 40, 17.4, 2.4, 0.04], [47.1, 21, 39, 18.5, 2.8, 0.06], [45.2, 22.2, 38.4, 20, 2.65, 0.08], [43, 23.3, 37.9, 21.2, 1.95, 0.1], [40.6, 24.5, 36.9, 22.3, 1.55, 0.06], [38.6, 25.5, 35.8, 23.2, 1.6, 0], [37.1, 26, 34.8, 23.9, 1.75, 0], [35.8, 25.8, 34.4, 24.6, 1.2, 0], [35.2, 25.4, 34.9, 25, 0.3, 0],
];
const HIDE = through(BODY, 4);
// точка кожи: t — вдоль (номер опорного кольца, дробью), a — от хребта вправо, up — над кожей
const skin = (t, a, up = 0) => { const q = cl(t * 4, 0, HIDE.length - 1.001), i = Math.floor(q), v = HIDE[i].map((b, c) => mix(b, HIDE[i + 1][c], q - i)), uy = (v[0] - v[2]) / 2, uz = (v[1] - v[3]) / 2, L = Math.hypot(uy, uz) || 1, c = Math.cos(a), s = Math.sin(a), k = 1 + up / L; return [-(v[4] + up) * s * (1 + v[5] * c), (v[0] + v[2]) / 2 + uy * c * k, (v[1] + v[3]) / 2 + uz * c * k]; };
// ноги: x, y, z, поперёк, вдоль, куда смотрит вперёд (наклон кольца); первое кольцо — в теле
const LEGS = [
  [[2.6, 33.4, 8.4, 0.6, 1.4], [3.2, 31, 9.6, 1.7, 3.2], [3.6, 27.2, 10.9, 2.75, 4.7], [3.9, 22.4, 9.9, 2.75, 4], [3.8, 18, 9, 2.05, 2.75], [3.7, 13.8, 8.8, 1.5, 1.85], [3.7, 11.8, 9.1, 1.7, 2.05], [3.7, 10, 8.9, 1.45, 1.7], [3.7, 8.4, 8.6, 1.05, 1.3], [3.7, 5.6, 8.6, 1, 1.2], [3.7, 4.2, 8.7, 1.4, 1.65], [3.7, 2.9, 9.5, 1.1, 1.2], [3.8, 2.2, 9.9, 1.5, 1.75], [3.9, 0, 10.6, 1.95, 2.45]],
  [[-2.6, 33.4, 8.6, 0.6, 1.4], [-3.2, 31.2, 9.9, 1.7, 3.2, 0.1], [-3.65, 27.6, 11.5, 2.75, 4.7, 0.25], [-4, 23.6, 12.4, 2.75, 4, 0.6], [-4, 20.8, 15.2, 2.1, 2.8, 0.95], [-3.9, 18.4, 18.4, 1.6, 1.95, 0.95], [-3.8, 16.9, 20.1, 1.75, 2.1, 0.55], [-3.8, 14.8, 20.4, 1.45, 1.7, -0.1], [-3.8, 13, 19.9, 1.05, 1.3, -0.28], [-3.8, 10.3, 19.1, 1, 1.2, -0.3], [-3.8, 8.9, 18.5, 1.4, 1.65, -0.55], [-3.8, 8, 17.2, 1.1, 1.2, -0.95], [-3.8, 7.6, 16.5, 1.5, 1.75, -1.05], [-3.8, 6.2, 14.3, 1.85, 2.3, -1.05]],
  [[-3, 34, -13.4, 0.8, 1.8], [-3.7, 31.8, -13.6, 1.9, 4], [-4.1, 27.6, -13.2, 3.1, 6.1], [-4.4, 23.2, -11.9, 3, 5.6], [-4.5, 20, -11.6, 2.5, 4, -0.25], [-4.4, 17, -13, 1.95, 2.8, -0.5], [-4.2, 14.8, -14.6, 1.6, 2.2, -0.45], [-4.1, 13, -15.4, 1.7, 2.3], [-4.1, 10.8, -14.9, 1.3, 1.7, 0.3], [-4.1, 7.6, -13.7, 1.1, 1.4, 0.33], [-4.1, 4.5, -12.6, 1.45, 1.75, 0.35], [-4.1, 3.1, -11.7, 1.15, 1.3, 0.5], [-4.2, 2.3, -11.2, 1.55, 1.85, 0.2], [-4.3, 0, -10.5, 1.95, 2.5]],
  [[3, 34, -13.6, 0.8, 1.8], [3.7, 31.8, -14, 1.9, 4], [4.1, 27.8, -14.2, 3.1, 5.9], [4.4, 23.6, -14.2, 3, 5.2, -0.1], [4.5, 20.6, -15.2, 2.5, 3.9, -0.5], [4.4, 18, -17.4, 1.95, 2.8, -0.8], [4.2, 15.8, -19.8, 1.6, 2.2, -0.75], [4.1, 14, -21.1, 1.7, 2.3, -0.3], [4.1, 11.8, -21.6, 1.3, 1.7, -0.12], [4.1, 8.4, -22, 1.1, 1.4, -0.1], [4.1, 4.9, -22.3, 1.45, 1.75, 0.1], [4.1, 3.4, -21.7, 1.15, 1.3, 0.45], [4.2, 2.4, -21.2, 1.55, 1.85, 0.2], [4.3, 0, -20.4, 1.95, 2.5]],
];
const legRings = (P, n = 8) => P.map(([x, y, z, rx, rz, tilt = 0]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, c = Math.cos(a) * rz; return [x + Math.sin(a) * rx, y + c * Math.sin(tilt), z + c * Math.cos(tilt)]; })).reverse();
function horse(m) {
  // у ног свой номер: линия лопатки и бедра
  const id = m.id(), o = { ...BRONZE, id }, along = () => ({ ...BRONZE, id: m.id(), hatch: 'along' });
  m.loft(BODY.map(v => hoop(v, 14)), { ...o, cap: 'ab' }); for (const L of LEGS) m.loft(legRings(L), { ...o, id: m.id(), cap: 'ab' });
  m.sweep(spline([[0, 33, -20.2], [0, 34.2, -22.8], [0.3, 31.6, -26], [0.8, 24.6, -27.8], [0.9, 16.4, -27.4], [0.4, 9.8, -26], [-0.4, 5.4, -27.4]], 2), u => [0.7 + 1.9 * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)) * (1 - 0.25 * u), 0.9 + 2 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)) * (1 - 0.2 * u)], 7, { ...along(), cap: 'ab' });   // хвост отставлен
  { const P = LEGS[1].slice(3, 11), id = m.id(), n = P.length - 1; m.loft(P.map(([x, y, z, rx, rz, tilt], j) => Array.from({ length: 5 }, (_, k) => { const a = -TAU / 4 + 0.35 + (k / 2 - 1) * 1.05 * Math.sqrt(Math.max(0.03, Math.sin(Math.PI * j / n))), c = Math.cos(a) * (rz + 0.2); return [x + Math.sin(a) * (rx + 0.2), y + c * Math.sin(tilt), z + c * Math.cos(tilt)]; })), { ...BONE, id, open: true }); }   // колено, на которое встают
  for (const s of [-1, 1]) m.sweep([[s * 1, 48.2, 17.2], [s * 1.55, 50, 17.6], [s * 1.75, 51.6, 18.2], [s * 1.5, 52.7, 18.9]], u => [at4([0.85, 1.05, 0.75, 0.08], u), at4([0.6, 0.6, 0.4, 0.06], u)], 5, o);
  // грива: гребень по шее, пряди — на правый бок, к дороге
  m.sweep(Array.from({ length: 8 }, (_, i) => skin(8.7 + i * 0.8, 0, 0.1)), u => [0.55, 1.1 * Math.sin(Math.PI * (0.08 + 0.86 * u))], 5, along());
  for (let k = 0; k < 8; k++) { const t = 9.1 + k * 0.72, q = (a, up, b) => skin(t - b, a, up); m.leaf([q(-0.05, 0.9, 0), q(0.45, 0.55, 0.1), q(0.95, 0.35, 0.4), q(1.4, 0.25, 0.9)], u => 1.4 * Math.sin(Math.PI * (0.3 + 0.7 * u)) + 0.05, [0, -0.5, -0.8], [-1, 0.2, 0], { ...along(), fold: 0.3, thin: true }); }
}
// сбруя: чепрак с каймой, седло с лукой спереди и сзади, уздечка, повод к левой руке, стремена. Правое стремя стёрто добела
function tack(m) {
  const I = 5, K = 10, A = i => [2.3, 2.02, 1.86, 1.8, 1.8, 1.72][i], tt = i => mix(3.72, 7.45, i / I), o = tone => ({ ...BRONZE, tone, id: m.id(), open: true });
  m.loft(Array.from({ length: I + 1 }, (_, i) => Array.from({ length: K + 1 }, (_, k) => skin(tt(i), mix(-A(i), A(i), k / K), 0.62))), o(0.16));
  for (const s of [-1, 1]) m.loft(Array.from({ length: I + 1 }, (_, i) => [0.8, 1.012].map(q => skin(tt(i), (s > 0 ? q : 1.812 - q) * A(i) * s, 0.9))), o(0.26));                                // кайма понизу
  m.loft([[4.5, 0.1, 0.1], [4.72, 2.9, 1], [5.1, 1.5, 1], [5.9, 0.9, 1], [6.6, 1.5, 0.95], [7, 3, 0.8], [7.25, 0.1, 0.5]].map(([t, h, w]) => Array.from({ length: 7 }, (_, k) => { const a = (k / 3 - 1); return skin(t, a * 1.15 * w, 0.75 + h * Math.max(0, 1 - a * a * 0.9)); })), o(0.12));
  gloss(m, Array.from({ length: 9 }, (_, k) => { const a = k / 8 * 0.95; return skin(6.95, a * 0.94, 0.6 + 2.9 * (1 - a * a * 0.9)); }), () => 0.6, [-0.5, 0.8, 0.35], 1.2);                                   // за луку держатся
  for (const [t, d] of [[15.2, 0.3], [19.2, 0.35]]) m.loft([t, t + d].map(q => Array.from({ length: 10 }, (_, k) => skin(q, k / 10 * TAU, 0.16))), { ...o(0.12), open: false });
  for (const s of [-1, 1]) { m.leaf([15.4, 17, 18.8, 20.4].map(t => skin(t, s * 1.45, 0.2)), () => 0.34, [0, -0.6 * s, -0.8 * s], [s, 0, 0], { ...o(0.12), thin: true, fold: 0.1 }); }
  for (const P of [[[-1.9, 36.2, 23.6], [-3.4, 37.6, 17.8], [-4.2, 39.4, 12.4], [-2, 40.9, 8], [1, 40.6, 6]], [[1.9, 36.2, 23.6], [3.3, 37.4, 17.8], [4.1, 38.8, 12.4], [3, 40, 8.4], [1.9, 40.4, 6]]]) m.tube(spline(P, 2), 0.2, 3, { ...BRONZE, tone: 0.12, id: m.id() });
  for (const s of [-1, 1]) {
    const q = { ...(s < 0 ? BONE : BRONZE), hatch: undefined, id: m.id() }; m.tube(Array.from({ length: 7 }, (_, k) => { const a = -0.42 + k / 6 * (Math.PI + 0.84); return [s * 8.15 + Math.cos(a) * 1.6, 18.9 + Math.sin(a) * 2.7, 4.4]; }), 0.32, 4, q); m.box(s * 8.15 - 1.7, 17.4, 3.4, s * 8.15 + 1.7, 17.95, 5.4, q);
    m.leaf([[s * 8.15, 21.4, 4.3], [s * 8.4, 25, 1.4], [s * 7.6, 30.4, 1.2]], () => 0.42, [0, 0, -s], [s, 0, 0], { ...o(0.12), thin: true, fold: 0.1 });       // путлище
  }
}
// ── всадник ── сидит прямо, правая — на бедре, левая — с поводом; голова повёрнута вправо — к тем, кто идёт от городка. Черт лица нет
const O = (y, z, w, df, db, n = 12, x = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, c = Math.cos(a); return [x + Math.sin(a) * w, y, z + c * (c > 0 ? df : db)]; });
function rider(m) {
  const coat = () => ({ ...BRONZE, tone: 0.17, id: m.id(), hatch: 'along' }), boot = { ...BRONZE, tone: 0.12 }, face = { ...BRONZE, tone: 0.24 };
  m.loft([O(33, -1.4, 5.2, 3.6, 5), O(36, -1.1, 4.5, 3.6, 3.9), O(39.4, -0.8, 3.75, 3, 2.8), O(41.4, -0.7, 3.65, 3, 2.7), O(44, -0.5, 4.35, 3.8, 2.8), O(46.4, -0.5, 5.2, 4.2, 3), O(48.4, -0.7, 5.5, 3.4, 2.7), O(49.7, -0.9, 4.4, 2.5, 2.3), O(50.6, -0.9, 2.6, 2, 1.9)], { ...coat(), cap: 'b' });
  m.loft([O(38.6, -0.8, 3.98, 3.25, 3.05), O(40.6, -0.75, 3.9, 3.2, 2.95)], { ...coat() });                                                                   // кушак
  for (const s of [-1, 1]) m.leaf([[s * 1.7, 37.6, -4.4], [s * 3, 35.8, -6.6], [s * 4.6, 33.4, -9.6], [s * 5.4, 31.4, -11.4]], u => 1.5 + 0.7 * u, [-0.7, 0, 0.3 * s], [0, 1, -0.4], { ...coat(), hatch: 'along', thin: true, fold: 0.15 });                    // фалды
  m.push().move(0, -0.9, -0.6).rotY(-0.45).move(0, 0, 0.6);
  m.loft([O(50.4, -0.8, 2.15, 2, 1.9, 10), O(53.2, -0.6, 2.2, 2.2, 2, 10)], { ...coat(), cap: 'b' });
  m.loft([O(51.9, 0.6, 0.9, 1.1, 0.9, 10), O(52.6, 0.4, 1.55, 2, 1.8, 10), O(54, 0.2, 1.95, 2.45, 2.4, 10), O(55.6, 0.1, 2.05, 2.6, 2.6, 10), O(57, -0.1, 1.9, 2.3, 2.4, 10)], { ...face, id: m.id(), cap: 'ab' }); m.taper(-0.4, 2, 0.4, 3.3, 53.7, -0.25, 1.8, 0.25, 2.6, 55.6, { ...face, id: m.id(), skip: 'b' });
  m.pop();
  for (const s of [-1, 1]) {
    const hip = spline([[s * 2.4, 36.8, -1.6], [s * 5.4, 34.2, 1.8], [s * 7.4, 30.6, 5], [s * 7.7, 28.6, 5.2]], 2), stout = u => [2.9 - 1.1 * u, 3.1 - 1.1 * u]; m.sweep(hip, stout, 8, { ...coat(), cap: 'ab' }); if (s < 0) gloss(m, spline(hip, 2), stout, [-0.8, 0.6, 0], 0.75, 0.3, 1, 0.3);
    const B = m.id(), leg = [[s * 7.6, 30.2, 5.3], [s * 7.68, 29.4, 5.15], [s * 7.75, 28.6, 5], [s * 7.85, 27.3, 4.7], [s * 7.9, 26, 4.2], [s * 7.95, 22.8, 2.9], [s * 7.9, 19.4, 1.7]], thick = u => [at4([2.3, 2.2, 1.75, 1.85, 1.95, 1.7, 1.25], u), at4([2.6, 2.5, 1.95, 2.1, 2.2, 1.85, 1.45], u)]; m.sweep(leg, thick, 8, { ...boot, id: B, cap: 'ab' }); if (s < 0) gloss(m, spline(leg, 3), u => thick(u).map(v => v + 0.1), RIGHT, 0.8);
    m.sweep([[s * 7.7, 18.8, 0], [s * 7.8, 18.7, 1.6], [s * 8.1, 18.8, 4.2], [s * 8.4, 18.9, 6.4], [s * 8.5, 18.9, 7.4]], u => [at4([0.9, 1.25, 1.25, 1.15, 0.5], u), at4([0.9, 1.25, 0.95, 0.7, 0.4], u)], 7, { ...(s < 0 ? { ...BONE, hatch: undefined, id: m.id() } : { ...boot, id: B }), cap: 'ab', front: [0, 1, 0] });
  }
  const slim = u => 1.95 - 0.85 * u + 0.12 * Math.sin(u * 9), arm = P => m.sweep(spline(P, 2), slim, 8, { ...coat(), cap: 'ab' }), fist = (x, y, z, a) => { m.push().move(x, y, z).rotY(a); m.loft([O(-1.3, 0, 0.8, 0.8, 0.8, 7), O(-0.6, 0, 1.15, 1.35, 1.25, 7), O(0.5, 0, 1.15, 1.35, 1.25, 7), O(1.2, 0, 0.7, 0.8, 0.8, 7)], { ...face, id: m.id(), cap: 'ab' }); m.pop(); };
  { const P = [[-4.6, 48.4, -0.8], [-7.2, 46.2, -1.8], [-9.4, 43.6, -3], [-9.8, 42.2, -3], [-8.6, 41.3, -2.2], [-5.4, 40, -0.4]]; arm(P); gloss(m, spline(P, 4), slim, RIGHT, 0.8, 0.06, 0.94, 0.25); } fist(-4.6, 39.7, 0.2, 0.6);
  arm([[4.6, 48.4, -0.8], [6.6, 45.4, -1.3], [7.4, 42.6, -1.4], [7.1, 41.3, -0.8], [5.6, 40.8, 1.4], [3, 40.3, 4.4]]); fist(1.8, 40.3, 5.4, 0.7);
  for (const s of [-1, 1]) m.push().move(s * 5.2, 49, -0.8).rotZ(-s * 0.32).lathe([[2.1, -1.5], [2.7, -0.5], [2.6, 0.2], [1.8, 0.8], [0, 1]], 9, { ...(s < 0 ? BONE : { ...face, tone: 0.26 }), id: m.id() }).pop();   // эполеты; правый стёрт весь
  m.sweep([[5.6, 39.4, 1.6], [6.2, 37.4, -1.2], [7, 33.6, -4.8], [7.8, 29.4, -8.6]], u => at4([0.35, 0.95, 0.62, 0.6], u), 6, { ...boot, id: m.id(), cap: 'ab' });                          // сабли осталась половина
}
// ── постамент ── гранит: ступени уходят в склон, цоколь, тулово, карниз; сверху бронзовая доска
function pedestal(m) {
  for (const [x, z, y1, y0] of STEPS) { m.box(-x + 0.6, y0, -z + 0.6, x - 0.6, y1 - 1, z - 0.6, { ...T(0.18), id: m.id(), skip: 'ud' }); const id = m.id(); m.box(-x, y1 - 1, -z, x, y1, z, { ...T(0.62), emis: 0.1, id, skip: 'u' }); m.quad([-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], { ...T(0.4), id }); }   // стенка тёмная и утоплена, край плиты светлый, верх — между ними: ступени видно и в тени, и снизу, а светлее конуса они не становятся
  m.box(-16.5, 2.4, -28, 16.5, 8, 28, { ...T(0.5), skip: 'd' }); m.taper(-16.5, -28, 16.5, 28, 8, -14, -25.5, 14, 25.5, 10.6, { ...T(0.56), skip: 'du' });
  m.box(-13.5, 10.6, -25, 13.5, 34, 25, { ...T(0.5), skip: 'du' }); m.taper(-13.5, -25, 13.5, 25, 34, -17, -28.5, 17, 28.5, 37.4, { ...T(0.4), skip: 'du' }); m.box(-17.6, 37.4, -29, 17.6, 40.2, 29, { ...T(0.56) }); m.taper(-17, -28.4, 17, 28.4, 40.2, -14, -25.5, 14, 25.5, DUKE.TOP, { ...T(0.6), skip: 'd' });
  m.box(-9.5, DUKE.TOP, -22.5, 9.5, DUKE.FOOT, 22.5, { ...T(0.16), skip: 'd' });
  for (const y of [11.1, 32]) m.box(-13.85, y, -25.35, 13.85, y + 1.5, 25.35, { ...T(0.18), id: m.id(), skip: 'du' });                                                          // бронзовые пояса
  for (const s of [-1, 1]) { m.push().move(s * 13.5, 0, 0).rotY(s * Math.PI / 2); panel(m, s < 0); m.pop(); }
}
// бронзовая доска на длинной стороне: строй идёт за пушкой. Рельеф — слоями, у каждой фигуры один номер: внутри неё линий нет
const MARCH = [
  [[-0.9, 6.3], [-1.7, 3.3], [-0.5, 3], [0.6, 6.3]], [[-1.7, 3.6], [-3, 0.9], [-2.1, 0.5], [-0.5, 3.2]], [[-3.1, 1], [-3, 0.4], [-1.5, 0], [-2, 0.8]],                              // задняя нога
  [[-0.7, 6.4], [0.9, 3.2], [2.1, 3.4], [1, 6.4]], [[0.9, 3.6], [2.1, 0.4], [3, 0.5], [2.1, 3.7]], [[2, 0], [3.9, 0], [3.7, 0.6], [2.2, 1]],                                       // передняя
  [[-1.3, 5.7], [1.3, 5.7], [1.75, 8.2], [1.5, 10], [0.5, 10.7], [-0.9, 10.5], [-1.4, 8.6]], [[-2.8, 7.5], [-1.2, 7.3], [-0.9, 10.3], [-2.5, 10.4]],                               // мундир и ранец
  [[-0.4, 10.4], [0.9, 10.4], [1.35, 11.2], [1.1, 12.1], [-0.5, 12.1]], [[-0.7, 11.9], [1.3, 11.8], [1.5, 14.2], [-0.6, 14.5]], [[1.1, 11.6], [2, 11.4], [1.2, 12.1]],             // лицо, кивер, козырёк
];
function panel(m, gun) {
  const f = { ...T(0.24) }, X = 20.5, Y0 = 13.4, Y1 = 31.2, y = Y0 + 1.3, cut = (z, pts, ink) => { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); m.poly((a > 0 ? pts : pts.slice().reverse()).map(([u, v]) => [u, v, z]), ink); };
  m.quad([-X, Y0, 0.12], [X, Y0, 0.12], [X, Y1, 0.12], [-X, Y1, 0.12], { ...T(0.1), id: m.id() });
  for (const [a, b, c, d] of [[-X, Y0, X, Y0 + 1.3], [-X, Y1 - 1.3, X, Y1], [-X, Y0 + 1.3, -X + 1.3, Y1 - 1.3], [X - 1.3, Y0 + 1.3, X, Y1 - 1.3]]) m.box(a, b, 0, c, d, 0.9, { ...f, id: m.id(), skip: 'b' });
  for (let i = 0; i < 5; i++) { const x = -15.6 + i * 4.7, d = 0.3 + 0.12 * i, k = 0.985 + 0.03 * (roll(i, 3) - 0.5), at = q => q.map(([u, v]) => [x + u, y + v * k]), who = { ...T(0.2), id: m.id() }; for (const q of MARCH) cut(d, at(q), who); cut(d + 0.05, at([[2.2, 8], [2.75, 8.5], [-1.9, 14.9], [-2.3, 14.5]]), { ...f, id: m.id() }); const arm = { ...T(0.2), id: m.id() }; cut(d + 0.08, at([[-0.3, 9.9], [0.3, 7.3], [1.3, 7.4], [0.8, 10]]), arm); cut(d + 0.08, at([[0.3, 7.3], [1.1, 7], [2.7, 8.3], [2.3, 9]]), arm); }
  m.push().move(13, y + 3.9, 0.6); { const id = m.id(), n = 10, R = 3.9, q = k => [Math.cos(k / n * TAU), Math.sin(k / n * TAU)]; for (let k = 0; k < n; k++) { const a = q(k), b = q(k + 1); m.quad([a[0] * R, a[1] * R, 0.5], [b[0] * R, b[1] * R, 0.5], [b[0] * R * 0.76, b[1] * R * 0.76, 0.5], [a[0] * R * 0.76, a[1] * R * 0.76, 0.5], { ...f, id }); if (k % 2 === 0) m.quad([a[1] * 0.3, -a[0] * 0.3, 0.4], [a[0] * R * 0.8 + a[1] * 0.3, a[1] * R * 0.8 - a[0] * 0.3, 0.4], [a[0] * R * 0.8 - a[1] * 0.3, a[1] * R * 0.8 + a[0] * 0.3, 0.4], [-a[1] * 0.3, a[0] * 0.3, 0.4], { ...f, id }); } }
  m.rotZ(0.2); const gunL = [[-5, 1.6, 0.5], [-4.4, 1.6, 0.5], [-2.4, 1.6, 0.55], [0, 1.6, 0.6], [2.6, 1.6, 0.6], [5.2, 1.6, 0.6], [5.9, 1.6, 0.6]], gunR = u => 1.45 - 0.62 * u; m.tube(gunL, u => gunR(u) * (u > 0.97 || u < 0.03 ? 0.6 : 1), 8, { ...f, id: m.id(), cap: true }); if (gun) gloss(m, spline(gunL.slice(1, -1), 3), gunR, [0, 0.8, 0.6], 1.05, 0, 1, 0.12); m.pop();   // ствол стёрт ногами
}
// ── стёртое до блеска ── сплошной костью и длинно, по форме: у печати этого кольца свои светлые клетки, и мелкое пятно от них не отличить
// блик по телу: полоса вдоль линии L (R — радиус или [поперёк, вперёд] на доле пути, как у sweep), на боку, что смотрит в to; half — на сколько в обе стороны, от a до b пути
function gloss(m, L, R, to, half, a = 0, b = 1, up = 0.18, front) {
  const F = framesOf(L, front), D = [0]; for (let k = 1; k < L.length; k++) D.push(D[k - 1] + Math.hypot(...L[k].map((v, c) => v - L[k - 1][c]))); const rows = [], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  L.forEach((p, j) => { const u = D[j] / D.at(-1); if (u < a - 1e-6 || u > b + 1e-6) return; const w = half * Math.sqrt(Math.max(0.02, Math.sin(Math.PI * cl((u - a) / (b - a))))), q = R(u), [rx, rz] = typeof q === 'number' ? [q, q] : q, { f, r } = F[j], mid = Math.atan2(dot(to, r), dot(to, f)); rows.push(Array.from({ length: 5 }, (_, k) => { const t = mid + w * (k / 2 - 1), x = Math.sin(t) * (rx + up), z = Math.cos(t) * (rz + up); return p.map((v, c) => v + r[c] * x + f[c] * z); })); });
  m.loft(rows, { ...BONE, id: m.id(), open: true });
}
// стёртое ребро камня: ложбина от A до B, u и v — куда от ребра уходят обе грани, wu и wv — докуда стёрто; skew — глубже к одному концу: нога у всех одна и та же. Один лоскут через ребро
function rub(m, A, B, u, v, wu, wv, skew = 1) {
  const n = 12, bow = k => Math.sin(Math.PI * (k / n) ** skew) ** 0.62, row = f => Array.from({ length: n + 1 }, (_, k) => f(A.map((q, c) => mix(q, B[c], k / n)), bow(k)));
  m.loft([row((p, w) => p.map((q, c) => q + u[c] * wu * w - v[c] * 0.09)), row(p => p.map((q, c) => q - (u[c] + v[c]) * 0.09)), row((p, w) => p.map((q, c) => q + v[c] * wv * w - u[c] * 0.09))], { ...BONE, id: m.id(), open: true });
}
// цепочка снизу вверх по правому боку, одним столбом: ступени, цоколь, ствол пушки и ребро рамки, карниз, доска, колено коня — а дальше по самому герцогу (rider), до плеча
function worn(m) {
  const up = [1, 0, 0], dn = [0, -1, 0];
  for (const [i, z0, z1, d, q] of [[3, 19.5, 36, 2.3, 0.86], [2, 18.6, 31, 2.9, 1.2], [1, 18, 32.5, 2.5, 0.9], [0, 16.4, 28.4, 2.9, 1.12]]) { const [x, , y] = STEPS[i]; rub(m, [-x, y, z0], [-x, y, z1], up, dn, 3, d, q); }
  rub(m, [-16.5, 8, 13.4], [-16.5, 8, 26.6], [0.7, 0.7, 0], dn, 2, 2.7, 0.88); rub(m, [-17.6, 40.2, 11], [-17.6, 40.2, 26], [0.95, 0.35, 0], dn, 2, 2.4, 1.25); rub(m, [-9.5, 44.2, 13.4], [-9.5, 44.2, 22], up, dn, 2.4, 2, 0.9);
  // ребро рамки, за которое держатся
  m.poly([[14.2, 20.35], [18, 20.75], [24, 20.8], [29, 20.65], [31.4, 20.3], [29, 19.05], [24, 18.75], [18, 18.8]].map(([y, z]) => [-14.56, y, z]), { ...BONE, id: m.id() });
}
// ── с тыла ── ограда на своей земле, у карниза стоит казённая раздвижная лестница, от неё к ограде — цепь с замком
// STACK — где стоит стопка, N — сколько в ней конусов, STEP — на сколько каждый выше прежнего; RAIL — столбы ограды; LAD — где ноги лестницы
const YARD = { STACK: [44.8, -22.9], N: 20, STEP: 1.95, RAIL: [[15, -42], [27.5, -42.5], [40, -41]], LAD: [7.5, -41] };
// levelAt — на чём стоит то, что у подножия
const levelAt = (x, z, g) => Math.max(g(...world(x, z)), ...STEPS.filter(s => Math.abs(x) <= s[0] && Math.abs(z) <= s[1]).map(s => s[2]));
function yard(m, g) {
  const G = (x, z) => levelAt(x, z, g), R = YARD.RAIL.map(([x, z]) => [x, G(x, z), z]), fe = T(0.42), bar = (a, b, r, n = 4) => m.tube([a, b], r, n, { ...fe, id: rail }), rail = m.id();
  for (const [x, y, z] of R) bar([x, y - 3, z], [x, y + 14.6, z], 0.55, 5);
  for (let k = 0; k + 1 < R.length; k++) { const [a, b] = [R[k], R[k + 1]]; for (const h of [14.2, 2.6]) bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.4); for (let i = 1; i < 7; i++) { const u = i / 7, p = a.map((v, c) => mix(v, b[c], u)); bar([p[0], p[1] + 2.6, p[2]], [p[0], p[1] + 14.2, p[2]], 0.2, 3); } }
  // лестница: ноги на ступени, верх на карнизе; второе колено сложено
  const [lx, lz] = YARD.LAD, y0 = G(lx, lz), top = [lx, 41.6, -29.5], L = Math.hypot(top[1] - y0, top[2] - lz), al = Math.atan2(top[2] - lz, top[1] - y0); m.push().move(lx, y0, lz).rotX(al);
  for (const [w, d, a, b] of [[3.1, 0, 0, L + 1.4], [2.45, -1.15, 1.6, L - 1.2]]) { const id = m.id(), q = { ...T(0.86), emis: 0.12, id }; for (const s of [-1, 1]) m.box(s * w - 0.38, a, d - 0.6, s * w + 0.38, b, d + 0.6, { ...q, skip: 'd' }); for (let y = a + 2.4; y < b - 0.8; y += 4) m.tube([[-w, y, d], [w, y, d]], 0.34, 4, q); }
  for (const s of [-1, 1]) m.box(s * 3.1 - 0.7, -0.5, -0.9, s * 3.1 + 0.7, 1, 0.9, { ...T(0.1), id: m.id() }); m.pop();
}
// цепь: виток на стойке лестницы, виток на столбе ограды, между ними провис, посередине — замок. Звено — из прута, через одно ребром; по пруту — светлая грань. sway — ведёт ветром
const LINK = { L: 0.86, W: 0.5, R: 0.165, STEP: 1.24 }, OVAL = Array.from({ length: 9 }, (_, k) => { const a = k / 8 * TAU, c = Math.cos(a); return [Math.sin(a) * LINK.W, 0, Math.sign(c) * Math.abs(c) ** 0.75 * LINK.L]; });
function link(m, a, d, turn) { const l = Math.hypot(...d) || 1; m.push().move(...a).rotY(Math.atan2(d[0], d[2])).rotX(-Math.asin(d[1] / l)).rotZ(turn); m.loft(sweepRings(OVAL, LINK.R, 5, { front: [0, 1, 0] }), { ...STEEL, id: m.id(), inks: k => (k === 0 ? BONE : STEEL) }); m.pop(); }
const STEEL = { ...T(0.09), code: 0 };
function chain(m, g, sway = 0) {
  const [lx, lz] = YARD.LAD, [px, pz] = YARD.RAIL[0], y = levelAt(lx, lz, g), up = 11.5, A = [lx + 3.1, y + up, lz + up * 0.25], B = [px, levelAt(px, pz, g) + 12.2, pz], P = u => { const s = 4 * u * (1 - u); return [mix(A[0] + 0.8, B[0] - 0.7, u), mix(A[1], B[1], u) - 3.6 * s, mix(A[2] - 0.5, B[2] + 0.4, u) - sway * s]; };
  for (const [[x, h, z], r, ph] of [[A, 0.95, 0.3], [B, 0.8, 0]]) { const n = Math.round(TAU * r / LINK.STEP) + 1; for (let k = 0; k < n; k++) { const a = ph + k / n * TAU; link(m, [x + Math.sin(a) * r, h + 0.35 * Math.cos(a), z + Math.cos(a) * r], [Math.cos(a), -0.35 * Math.sin(a) / r, -Math.sin(a)], k % 2 ? 1.35 : 0.2); } }
  let q = P(0), left = LINK.STEP * 0.5, i = 0; for (let k = 1; k <= 60; k++) { const p = P(k / 60), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); left -= d; if (left <= 0) { const e = P(Math.min(1, (k + 1) / 60)), b = P((k - 1) / 60); link(m, p, [e[0] - b[0], e[1] - b[1], e[2] - b[2]], i++ % 2 ? 1.35 : 0.2); left += LINK.STEP; } q = p; }
  // замок висит на нижнем звене: дужка, тело с округлым низом, скважина с обеих сторон
  const c = P(0.5); m.push().move(c[0], c[1] - 0.25, c[2]).rotY(0.35).rotX(sway * 0.25); m.sweep([[-0.9, -2.3, 0], [-0.9, -0.7, 0], [-0.62, 0.05, 0], [0, 0.34, 0], [0.62, 0.05, 0], [0.9, -0.7, 0], [0.9, -2.3, 0]], 0.24, 6, { ...STEEL, id: m.id(), inks: k => (k === 0 ? BONE : STEEL) });
  const face = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * TAU, u = Math.sin(a), v = Math.cos(a); return [Math.sign(u) * Math.abs(u) ** 0.55 * 1.65, -3.6 + (v > 0 ? 1.5 * v ** 0.4 : -1.75 * (-v) ** 0.75)]; }), slab = (z, k) => face.map(([u, v]) => [u * k, -3.6 + (v + 3.6) * k, z]), id = m.id();
  m.loft([slab(-0.72, 0.9), slab(-0.5, 1), slab(0.5, 1), slab(0.72, 0.9)], { ...T(0.3), id }); m.poly(slab(0.72, 0.9).reverse(), { ...BONE, id }); m.poly(slab(-0.72, 0.9), { ...BONE, id });
  for (const e of [-1, 1]) { const n = m.id(), z = e * 0.76, turn = L => (e > 0 ? L : L.slice().reverse()); m.poly(turn(Array.from({ length: 8 }, (_, k) => [Math.cos(k / 8 * TAU) * 0.4, -3.3 + Math.sin(k / 8 * TAU) * 0.4, z])), { ...NIGHT, id: n }); m.poly(turn([[-0.16, -3.5, z], [-0.34, -4.5, z], [0.34, -4.5, z], [0.16, -3.5, z]]), { ...NIGHT, id: n }); } m.pop();
}
export function buildDuke(m, g, o = {}) { inDuke(m); pedestal(m); worn(m); yard(m, g); if (!o.live || o.hot) chain(m, g); m.push().move(0, DUKE.FOOT, DUKE.Z); horse(m); tack(m); rider(m); m.pop(); m.pop(); return m; }
export function liveDuke(m, tk, E, g, mem) {
  const w = cl((E.wind || 0) * 1.5) * (E.calm ? 0.2 : 1), t = tk / 60, n = Math.floor(t / 8.5); inDuke(m); chain(m, g, (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 0.9 + 1)) * 0.7 * w); m.pop();
  if (mem.n !== n) { if (mem.n !== undefined && w > 0.15 && !E.paper && roll(n, 17) > 0.4) hit(E, 'chain', ...world(YARD.LAD[0] + 6, YARD.LAD[1]), { R: 120, lv: 0.03 * (0.5 + w), rate: 0.85 + 0.35 * roll(n, 5), soft: 2 }); mem.n = n; }
}

// ── конус ── сидит криво: подошва по брови. Три четверти метра на деле, у нас в полтора раза больше. BELT — белый пояс: от и до вдоль оси
const CONE = { H: 16, R: 3.5, TIP: 0.95, B: 4.8, BELT: [6, 10.6] }, wide = s => mix(CONE.R, CONE.TIP, (s - 1) / (CONE.H - 1.4));
// край квадратной подошвы со срезанными углами: long и cut — отрезков на стороне и на срезе. Точка — [куда x, куда z, сколько от оси, угол это (1) или середина стороны (0), который угол]
const HEM = (long, cut) => { const P = [[0.7, 1], [1, 0.7], [1, -0.7], [0.7, -1], [-0.7, -1], [-1, -0.7], [-1, 0.7], [-0.7, 1]]; return P.flatMap((p, i) => { const q = P[(i + 1) % 8], n = i % 2 ? long : cut; return Array.from({ length: n }, (_, k) => { const x = mix(p[0], q[0], k / n) * CONE.B, z = mix(p[1], q[1], k / n) * CONE.B, r = Math.hypot(x, z); return [x / r, z / r, r, cl((r / CONE.B - 1) / 0.2), i >> 1]; }); }); };
const HEM_FINE = HEM(6, 2), HEM_ROUGH = HEM(2, 1);
// в чём отлито: литьё — рельефом, прежней рукой (?look=0) — киноварью и костью
const red = tone => (PRESS.cast ? T(tone) : RED), white = () => (PRESS.cast ? T(0.62) : BONE);
// ── оплыл ── конус не горит: вещь та же до точки, только прямая ось валится, а края подошвы обвисают. e — сколько оплыло: 0 — цел, 1 — застыл
// ось: s — сколько от подошвы вдоль неё; lean — насколько она там повалилась, squat — во сколько раз осела. Отдаёт [вбок, вверх, наклон]
const spine = (L, n, lean, squat) => { const P = [[0, 0, lean(0)]]; for (let i = 0; i < n; i++) { const f = lean((i + 0.5) / n * L), d = L / n * squat((i + 0.5) / n * L), q = P[i]; P.push([q[0] + Math.sin(f) * d, q[1] + Math.cos(f) * d, lean((i + 1) / n * L)]); } return s => { const u = cl(s / L * n, 0, n - 1e-6), i = Math.floor(u); return P[i].map((v, c) => mix(v, P[i + 1][c], u - i)); }; };
// точка прямого конуса (y — вдоль оси) → осевшего; to — в какую сторону валится
const bowed = (at, to) => { const S = Math.sin(to), K = Math.cos(to); return ([x, y, z]) => { const [o, h, f] = at(y), a = x * S + z * K, b = x * K - z * S, q = o + a * Math.cos(f); return [q * S + b * K, h - a * Math.sin(f), q * K - b * S]; }; };
// подошва: за RIM от оси край ломается вниз — сторона немного, угол висит. h — от нижней грани к верхней; sag(угол, номер угла) — [насколько повис, во сколько раз вытянулся]
const RIM = 3.85, BEND = 1.1, limp = (q, t, h, sag) => { const r = q[2] * t, w = r - RIM; if (w <= 0) return [q[0] * r, h, q[1] * r]; const [f, l] = sag(q[3], q[4]), L = w * l, A = BEND * f, u = Math.min(L, A) / BEND, out = BEND * Math.sin(u) + Math.max(0, L - A) * Math.cos(f), dn = BEND * (1 - Math.cos(u)) + Math.max(0, L - A) * Math.sin(f), R = RIM + out + Math.sin(u) * h; return [q[0] * R, Math.cos(u) * h - dn, q[1] * R]; };
const plate = (m, hem, T1, T2, sag, at = p => p) => m.loft([...T1.map(t => hem.map(q => at(limp(q, t, 0, sag)))), ...T2.map(t => hem.map(q => at(limp(q, t, 1, sag))))], { ...red(0.55), id: m.id() });
const ringOf = (s, r, n, at) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return at([Math.sin(a) * r, s, Math.cos(a) * r]); });
// тело: к концу наливается каплей; пояс сидит на нём и низом чуть сползает
const fat = (s, e) => 1 + e * (0.1 * (1 - smooth((s - 1) / 3)) + 0.42 * smooth((s - 12) / 3.5)), BODY_AT = [1, 2.2, 3.6, 5, 6.3, 7.5, 8.7, 9.9, 11, 12.1, 13.2, 14.3, 15.1, 15.6];
const body = (m, e, at) => m.loft([...BODY_AT.map(s => ringOf(s, wide(s) * fat(s, e), 16, at)), ringOf(16, mix(0.7, 0.85, e), 16, at), ringOf(mix(15.7, 16.3, e), mix(0.5, 0.04, e), 16, at)], { ...red(0.62), id: m.id() });
const sash = (m, e, at) => { const [a, b] = CONE.BELT, n = 24, low = k => e * (0.5 + 0.55 * Math.sin(k / n * TAU * 3 + 0.8) + 0.3 * Math.sin(k / n * TAU * 5)); m.loft([0, 0.02, 0.25, 0.5, 0.75, 0.98, 1].map((u, j, L) => Array.from({ length: n }, (_, k) => { const s = mix(a - low(k), b + e * 0.2, u), r = wide(s) * fat(s, e) + (j && j < L.length - 1 ? 0.14 : -0.02), t = k / n * TAU; return at([Math.sin(t) * r, s, Math.cos(t) * r]); })), { ...white(), id: m.id() }); };
// спрятанные точки: печать меряет литое по крайним (matter_plastic_room.js lumpOf) — темнит подножие, а у сидящего на голове его нет, и печатает не дальше них, а осевший торчит вбок
const deep = (m, y, a, b) => m.tri([a[0], y, a[1]], [b[0], y, b[1]], [a[0], y, a[1] + 0.2], { ...T(0.6), id: m.id() });
// ── на голове ── верх падает вперёд: с дороги это профиль, а с тыла остаётся ровный пояс; подошва съезжает на брови, один угол закрывает лицо
const onHead = (m, e = 0) => { m.push().rotY(DUKE.TURN).move(0, DUKE.FOOT + 54.5, DUKE.Z - 0.1).rotY(0.3).rotZ(-0.13).rotX(-0.05); deep(m, -26, [0, -5], [2, 9]); return m.move(0, -1.2 * e, 0); };
const headAt = e => bowed(spine(16.4, 24, s => e * 2.5 * smooth((s - 5.5) / 10), s => 1 - e * 0.1 * (1 - s / 16)), -0.25), HANG = [1.15, 0.85, 1, 1.25];
const headSag = e => (c, i) => [e * (0.85 + 0.35 * c), 1 + e * (0.25 + 0.95 * c * c) * HANG[i]];
function coneOn(m, e) { onHead(m, e); plate(m, HEM_FINE, [0.4, 0.66, 0.77, 0.88, 1], [1, 0.88, 0.77, 0.66], headSag(e)); body(m, e, headAt(e)); return m.pop(); }
function sashOn(m, e) { onHead(m, e); sash(m, e, headAt(e)); return m.pop(); }
// ── снятые ── один в другом, ровно: второй памятник. В огне подошвы садятся друг на друга, а верх кланяется герцогу
const TALL = (YARD.N - 1) * YARD.STEP + CONE.H, TOP = TALL - CONE.H, NOD = Math.atan2(-YARD.STACK[0], -YARD.STACK[1]) + 0.5;
const onStack = (m, g) => { const [x, z] = YARD.STACK; m.push().rotY(DUKE.TURN).move(x, g(...world(x, z)) - 0.6, z).rotY(-0.5); deep(m, -3, [0, 0], [Math.sin(NOD) * 21, Math.cos(NOD) * 21]); return m; };
const pileAt = e => bowed(spine(TALL + 0.4, 48, s => e * (0.46 * smooth(s / TOP) + 2.1 * smooth((s - TOP - 5) / 10.5)), s => 1 - e * mix(0.26, 0.1, cl(s / TOP))), NOD);
const jog = i => { const a = (roll(i, 7) - 0.5) * 0.09, c = Math.cos(a), s = Math.sin(a), x0 = (roll(i, 3) - 0.5) * 0.3, z0 = (roll(i, 5) - 0.5) * 0.3; return ([x, y, z]) => [x * c + z * s + x0, y + i * YARD.STEP, -x * s + z * c + z0]; };
function pile(m, g, e) { onStack(m, g); const at = pileAt(e), { N, STEP } = YARD; for (let i = 0; i < N; i++) { const j = jog(i), put = p => at(j(p)), low = e * 0.5 * (1 - i / 3) ** 2 * (i < 3 ? 1 : 0); plate(m, HEM_ROUGH, [0.6, 1 + low], [1 + low, 0.6], (c, q) => [e * (0.75 + 0.5 * c + 0.3 * (roll(i, q + 11) - 0.5)), 1 + e * (0.1 + 0.6 * c * roll(i, q + 17))], put); if (i < N - 1) m.loft([1, STEP + 0.05].map(s => ringOf(s, wide(s), 12, put)), { ...red(0.4), id: m.id() }); else body(m, e, put); } return m.pop(); }
function pileSash(m, g, e) { onStack(m, g); const at = pileAt(e), j = jog(YARD.N - 1); sash(m, e, p => at(j(p))); return m.pop(); }
// огонь подошёл — оседает, прошёл — застыл: за полминуты его пути. Пока кольцо цело, литое неподвижно (сборщик), а в огне сборщик молчит, и ту же вещь ведёт flow (main.js)
const HEAT = { FROM: 4, LONG: 62 }, heat = (at, slow = 1) => { const [a, b] = world(...at); return smooth((burnNow() - burnAt(DUKE.AT[0] + a, DUKE.AT[1] + b) - HEAT.FROM) / (HEAT.LONG * slow)); };
const onDuke = () => heat([0, DUKE.Z]), onPile = () => heat(YARD.STACK, 1.35), flows = k => d => { const e = k(); return e >= 1 ? 1e9 : e > 0 ? (d < 500 ? 3 : 9) : 60; };
export const buildCone = (m, g, o = {}) => (o.hot ? m : coneOn(m, 0)), buildBand = (m, g, o = {}) => (o.hot ? m : sashOn(m, 0)), buildStack = (m, g, o = {}) => (o.hot ? m : pile(m, g, 0)), buildStackBand = (m, g, o = {}) => (o.hot ? m : pileSash(m, g, 0));

// ── упоры ── по ступеням, где они выходят из земли; у стопки, у ограды; карман между ними закрыт
const FEET = [...[-25, -11, 3, 17, 26].map(x => [x, -37, 11]), ...[-24, -11].map(z => [-25, z, 11]), ...[3, 17, 30].map(z => [-17, z, 11]), ...[-6, 7, 20].map(x => [x, 32, 11]), ...[-24, -10, 4, 18, 28].map(z => [20, z, 11]), [38, -41, 4.5], [43, -40, 4], [44.8, -22.9, 8], [37, -29, 7], [36, -18, 9]].map(([x, z, r]) => [...world(x, z).map(v => +v.toFixed(1)), r]);

// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_cone', DUKE.AT, { stone: true }, buildCone, 1, [0, 0], [], [-62, 62, -62, 62], { cast: 4, view: [165, 16], flow: (m, g, e = onDuke()) => coneOn(m, e), own: flows(onDuke) }],
  ['path_cone_band', DUKE.AT, { stone: true, of: 'path_cone' }, buildBand, 1, [0, 0], [], null, { cast: 0, flow: (m, g, e = onDuke()) => sashOn(m, e), own: flows(onDuke) }],
  ['path_cone_stack', DUKE.AT, { stone: true, of: 'path_cone' }, buildStack, 1, [0, 0], [], null, { cast: 4, flow: (m, g, e = onPile()) => pile(m, g, e), own: flows(onPile) }],
  ['path_cone_stack_band', DUKE.AT, { stone: true, of: 'path_cone' }, buildStackBand, 1, [0, 0], [], null, { cast: 0, flow: (m, g, e = onPile()) => pileSash(m, g, e), own: flows(onPile) }],
  ['path_cone_duke', DUKE.AT, { stone: true, of: 'path_cone' }, buildDuke, 1, [0, 0], FEET, null, { live: liveDuke, lives: [], own: d => (d < 170 ? 2 : d < 420 ? 8 : 60) }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
