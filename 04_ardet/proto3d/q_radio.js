// ═══════════════════════════════════════
// РАДИОВЫШКА — место городка в объёме (слова места — src/content/looks.js radio: «Ржавая конструкция. Красный огонь на верхушке мигает одиннадцать лет подряд. У основания — стопка дисков. Каждый
// следующий тоньше предыдущего. Последний — прозрачный. На нём маркером: „$0.003 / stream“. Радио играет…»; дело — телефон у основания). Слово автора 02.01.2027: «делай дальше по очереди объекты на
// качество»; мерка — weave/QUALITY_2027-01-02.md.
//   Три ноги стоят в бетоне, под четвёртой фундамент ушёл. Её подперли тем, чего было вдоволь, — дисками, и подкладывали каждый раз, как садилось. Диски с годами тоньше, поэтому и стопка сходится
//   кверху той же линией, что и ферма: сколько у вышки секций, столько в стопке дисков, и мера у них одна (SECT). Между верхним и пяткой ноги — щель: там должен бы лежать ещё один, и его не видно.
//   На нём вышка и стоит. Последний, что ещё видно, — прозрачный — прислонён рядом. Держат вышку на самом деле оттяжки: северо-западная натянута струной, юго-восточная висит.
//   Размеры взяты с настоящих: 50 см у Пате (1909–1912), 40 у записей для радиостанций, 30, 25, 17,5, 12, 8, — но линия проведена ровно. Толщина — от шести миллиметров эдисоновского диска до плёнки.
//   Под вышкой — аппаратная: гофра, замок, ставня поднята, на полке приёмник. Сукно на нём ходит с тем, что играет; сама будка гудит на соль-диез, октавой выше ноты кита (path_whale, 51,75 Гц).
//   Ответ: прошёл мимо — прозрачный диск перекатился с боку на бок: он ничего не весит. С другой стороны так же прислонён телефон — ещё тоньше; лента в нём едет сама.
//   Огонь: вышка ложится от этой самой ноги, а стопка остаётся, как была (ruin_west.js wholeRadio). Теперь видно, что и держать было нечем.
// Наше: стопка под ногой; что дисков столько, сколько секций; что диски крупны — и в них, и в телефоне мера прежнего рисунка.
// Форма — в прежних мерах строки (town.js TOWN_BUILDS: ×4), считается в мерах мира: единица — семь сантиметров. x — восток, y — вверх, z — юг. Чистый модуль (test/q_radio.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { hh, TAU, T, RED_S } from './inks.js';
import { cl, mix, smooth, sound, hit } from './roadkit.js';
import { TOWN_INK } from './townink.js';
import { AIR } from './skyair.js';
import { HEAR } from './heard.js';

const BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
export const K = 4;                                        // во сколько раз форма крупнее рисунка: строка таблицы
export const RADIO = { H: 125, Z: -16, hw: y => 3 + (125 - y) / 125 * 13 };                         // в мерах строки: рост, середина, полуширина на высоте y
const H = RADIO.H * K, ZC = RADIO.Z * K, hw = y => RADIO.hw(y / K) * K;
// секции: каждая следующая ниже — в Q раз. По ним же — диски
const N = 8, Q = 0.74; export const SECT = (() => { const h = H * (1 - Q) / (1 - Q ** N), L = [0]; for (let i = 0; i < N; i++) L.push(L[i] + h * Q ** i); return L; })();
// стопка: под юго-восточной ногой; R — нижний диск, H — рост без плёнки, GAP — сколько от верхнего до пятки ноги: между ними виден свет
export const PILE = { X: 64, Z: 0, R: 14, H: 19, GAP: 3.2, DISCS: Array.from({ length: N }, (_, i) => ({ r: 14 * hw(SECT[i]) / hw(0), y: 19 * SECT[i] / H, t: 19 * (SECT[i + 1] - SECT[i]) / H })) };
const TEL = { A: -1.2, L: 7.6, W: 4 }, HUT = { X: -25, Z: -50, YAW: 0.34, W: 22, D: 27, H: 34, DUE: -145 };
const arcPts = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), into = (m, fn) => { m.push().scale(1 / K); fn(); m.pop(); }, world = g => (x, z) => g(x / K, z / K) * K;
const band = i => (i % 2 ? 0.96 : 0.13);                      // крашена полосами, как все мачты; и диски через один тёмные

// ── ФЕРМА ── ног четыре: 0 — юго-запад, 1 — юго-восток (та, что на стопке), 2 — северо-восток, 3 — северо-запад. Просела нога — и вышку повело: её выгнуло к юго-востоку, верх оттяжки удержали на месте
const SX = [-1, 1, 1, -1], SZ = [1, 1, -1, -1], bow = y => 8 * Math.sin(Math.PI * cl(y / H)), leg = (c, y) => [SX[c] * hw(y) + bow(y), y, ZC + SZ[c] * hw(y) + bow(y)];
function trussForm(m, foot) {
  const lerp = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
  for (let i = 0; i < N; i++) { const y0 = SECT[i], y1 = SECT[i + 1], big = i < 2, r = mix(2.2, 1.1, i / N), id = m.id(), o = T(band(i), { id }), belt = T(0.98, { id: m.id(), emis: 0.06 }), rust = T(band(i) > 0.3 ? 0.5 : 0.24, { id }), base = c => (i ? leg(c, y0) : leg(c, c === 1 ? foot : 1));
    for (let c = 0; c < 4; c++) { m.tube([base(c), leg(c, y1)], r, big ? 6 : 4, o);
      const d = (c + 1) % 4, A = base(c), B = base(d), U = leg(c, y1), V = leg(d, y1), rr = r * 0.52; m.tube([U, V], i < N - 1 ? r * 0.95 : r * 0.6, 4, belt); if (i < 4 || (i + c) % 2) m.tube([A, V], rr, 3, hh(c, i, 2) < 0.3 ? rust : o); if (i < 4 || !((i + c) % 2)) m.tube([B, U], rr, 3, hh(c, i, 3) < 0.3 ? rust : o);
      // у больших секций — распорки: от ноги к раскосу, и пояс через перекрестье
      if (big) { const u = hw(y0) / (hw(y0) + hw(y1)), P = lerp(A, U, u), R = lerp(B, V, u); m.tube([P, R], rr, 3, rust); for (const [a, b, q, s] of [[A, U, V, 0.5], [B, V, U, 0.5]]) { const E = lerp(a, b, u * s), F = lerp(a, q, u * s); m.tube([E, F], rr * 0.8, 3, o); m.tube([lerp(a, b, u), F], rr * 0.8, 3, o); } } }
    if (i && i < 4) for (let c = 0; c < 4; c++) { const a = lerp(leg(c, y0), leg((c + 1) % 4, y0), 0.5), b = lerp(leg((c + 1) % 4, y0), leg((c + 2) % 4, y0), 0.5); m.tube([a, b], r * 0.4, 3, rust); } }                // крест в плане: по нему видно, что ферма пустая внутри
  // лестница по южной грани, рядом чёрный кабель: он уходит в землю и трубой — к будке
  const at = (y, s, e = 1.3) => [-0.3 * hw(y) + s + bow(y), y, ZC + hw(y) + e + bow(y)], id = m.id(), lo = T(0.34, { id }), up = SECT.slice(1, 7); for (const s of [-3, 3]) m.tube([20, ...up, H - 6].map(y => at(y, s)), 0.42, 3, lo); for (let y = 24, k = 0; y < SECT[4]; y += 10 + k * 0.1, k++) m.tube([at(y, -3), at(y, 3)], 0.32, 3, lo);
  const a = at(20, -6.4, 0.4); m.tube([[a[0], 3.2, a[2]], a, ...up.slice(0, 5).map((y, i) => at(y, -6.4 + i * 0.4, 0.4))], 1, 4, T(0.07));
}
// наверху: площадка, клетка огня, громоотвод; ниже — антенны
function topForm(m) {
  const w = hw(H), ir = T(0.3, { id: m.id() }); m.box(-w - 2, H, ZC - w - 2, w + 2, H + 1.4, ZC + w + 2, T(0.5)); for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * TAU, P = (r, y) => [Math.sin(a) * r, y, ZC + Math.cos(a) * r]; m.tube([P(6, H + 1), P(6.4, H + 10), P(3.4, H + 15.6), P(0, H + 17)], 0.42, 4, ir); } m.push().move(0, 0, ZC).lathe([[3.4, H + 1.4], [3.4, H + 3]], 8, { ...T(0.24), cap: 'u' }).pop();
  m.tube([[-w, H, ZC - w], [-w, 133 * K, ZC - w]], u => 1.3 - 0.8 * u, 4, { ...T(1, { emis: 0.08 }), cap: true });
  // панели: короб, в нём четыре вибратора; одна отвернулась
  for (const [y, k, s] of [[452, 0, 0], [436, 1, 0], [444, 3, 0], [372, 0, 0.5]]) { m.push().move(bow(y), 0, ZC + bow(y)).rotY(k * Math.PI / 2); for (const d of [-11, 11]) m.tube([[-hw(y + d), y + d, hw(y + d) + 0.6], [hw(y + d), y + d, hw(y + d) + 0.6]], 0.5, 3, T(0.2)); m.move(k ? 0 : 7, y, hw(y) + 4).rotY(s); m.box(-5, -17, 0, 5, 17, 3, T(0.76)); m.box(-1, -15, -4, 1, -12, 0, T(0.2)); m.box(-1, 12, -4, 1, 15, 0, T(0.2)); m.pop(); }
  // барабан релейной линии; ёлочка
  { const [x, y, z] = leg(1, 318); m.push().move(x + 4, y, z).rotY(1.1).rotX(Math.PI / 2); m.lathe([[3, -5], [11, 0], [11, 8]], 14, { ...T(0.56), smooth: true }); m.poly(m.ring(14, 7.4, 10.6), T(0.84)); m.pop(); m.tube([[x, y, z], [x + 5, y, z]], 1.3, 4, T(0.2)); }
  { const [x, y, z] = leg(0, 268), o = T(0.7, { id: m.id() }); m.tube([[x + 2, y, z], [x - 26, y + 1, z + 4]], 0.5, 4, o); for (let i = 0; i < 6; i++) { const u = 5 + i * 4, h = 7.6 - i * 0.7; m.tube([[x - u, y - h, z + u * 0.15], [x - u, y + h, z + u * 0.15]], 0.32, 3, o); } }
}
// оттяжки: [откуда — нога и высота, якорь, провис]. Бусины — фарфор: рвут провод на куски, чтобы сам он не стал антенной; у земли — талреп
const GUYS = [[3, SECT[5], [-105, -130], 0], [2, SECT[5], [105, -128], 7], [0, SECT[3], [-105, -2], 6], [1, SECT[3], [105, -4], 20]];
function guyForm(m, G) {
  const o = T(0.66, { id: m.id() }), egg = { ...T(0.96, { emis: 0.05 }), smooth: true, id: m.id() }, ir = T(0.2, { id: m.id() }); for (const [c, y, [ax, az], sag] of GUYS) { const a = leg(c, y), gy = G(ax, az), b = [ax, gy + 4, az], P = u => [mix(a[0], b[0], u), mix(a[1], b[1], u) - sag * 4 * u * (1 - u), mix(a[2], b[2], u)], n = sag ? 8 : 2; m.tube(arcPts(n, P), 0.32, 3, o);
    for (const u of [0.2, 0.42, 0.64, 0.84]) { const q = P(u), d = P(u + 0.01).map((v, i) => v - q[i]), yaw = Math.atan2(d[0], d[2]), pit = Math.acos(d[1] / Math.hypot(...d)); m.push().move(...q).rotY(yaw).rotX(pit).lathe([[0, -3.2], [2.3, -0.9], [2.3, 0.9], [0, 3.2]], 5, egg).pop(); }
    // талреп: рамка и два винта; якорь
    { const q = P(0.955), e = P(0.985), k = u => q.map((v, i) => mix(v, e[i], u)); for (const s of [-1, 1]) m.tube([k(0), [k(0.15)[0] + s * 1.1, k(0.15)[1], k(0.15)[2] + s * 0.5], [k(0.85)[0] + s * 1.1, k(0.85)[1], k(0.85)[2] + s * 0.5], k(1)], 0.42, 4, ir); }
    m.push().move(ax, gy, az).rotY(0.4 + c); m.taper(-6.4, -5, 6.4, 5, -6, -4.6, -3.6, 4.6, 3.6, 3, { ...T(0.5), skip: 'd' }); m.tube([[-1.4, 2.6, 0], [-1, 5, 0], [1, 5, 0], [1.4, 2.6, 0]], 0.5, 4, ir); m.pop(); }
}
// башмаки: три целых; четвёртый ушёл — угол его торчит из земли рядом со стопкой
function feetForm(m, G) {
  for (const c of [0, 2, 3]) { const [x, , z] = leg(c, 0), y = Math.min(G(x, z), 1); m.push().move(x, y, z); m.taper(-12, -12, 12, 12, -9, -9, -9, 9, 9, 5, { ...T(0.5), skip: 'd' }); m.box(-6, 5, -6, 6, 6.4, 6, T(0.24)); for (const [a, b] of [[-4.4, -4.4], [4.4, -4.4], [4.4, 4.4], [-4.4, 4.4]]) m.box(a - 0.7, 6.4, b - 0.7, a + 0.7, 8.2, b + 0.7, T(0.6, { skip: 'd' })); m.pop(); }
  m.push().move(PILE.X + 2, G(PILE.X, PILE.Z) - 5.4, PILE.Z - 3).rotZ(0.17).rotX(0.13); m.taper(-15, -14, 15, 14, -9, -13, -12, 13, 12, 5, { ...T(0.46), skip: 'd' }); m.pop();
}

// ── СТОПКА ── y0 — на чём стоит. Каждый диск чуть съехал, а сетка у всех общая: стопка — одно тело и горит с ногой, что на ней стоит, — последней (burnlook.js partsOfForm)
export const pileAt = G => G(PILE.X, PILE.Z) + 0.6;
const slid = i => [0.5 * (hh(i, 1, 3) - 0.5), 0.5 * (hh(i, 2, 3) - 0.5)];
export function pileForm(m, y0) {
  const n = 18, D = PILE.DISCS, ring = (i, r, y) => arcPts(n, u => [slid(i)[0] + Math.sin(u * TAU) * r, y, slid(i)[1] + Math.cos(u * TAU) * r]), side = (A, B, o) => { for (let k = 0; k < n; k++) m.quad(A[k], A[k + 1], B[k + 1], B[k], o); };
  m.push().move(PILE.X, y0, PILE.Z); D.forEach(({ r, y, t }, i) => { const e = i < 4 ? Math.min(0.3, t * 0.28) : 0, body = T([0.1, 0.16, 0.12, 0.64, 0.1, 0.56, 0.14, 0.9][i], { id: m.id() }), up = T([0.2, 0.66, 0.22, 0.8, 0.2, 0.7, 0.24, 1][i], { id: m.id() }), top = y + t, C = ring(i, r - e, top);
    if (!i) m.poly(ring(0, r, y).slice(0, n), body);          // и дно: тело замкнуто
    if (e) { const B = ring(i, r, top - e); side(ring(i, r, y), B, body); side(B, C, body); } else side(ring(i, r, y), C, body); if (i + 1 < N) side(C, ring(i + 1, D[i + 1].r, top), up); else m.poly(C.slice(0, n), up); }); m.pop();
}
// пятка ноги над стопкой: плита, косынки, четыре обломанных болта — держались за тот бетон, что ушёл
function heelForm(m, y) {
  const o = T(0.2, { id: m.id() }); m.push().move(PILE.X - 0.3, y, PILE.Z - 0.3); m.box(-6.4, 0, -6.4, 6.4, 1.3, 6.4, T(0.34)); for (const a of [0, Math.PI / 2]) { m.push().rotY(a); for (const s of [-1, 1]) m.poly([[s * 1.6, 1.3, 0], [s * 5.6, 1.3, 0], [s * 1.6, 9, 0]], o); m.pop(); } for (const [a, b, l] of [[-4.9, -4.9, 1.6], [4.9, -4.9, 0.4], [4.9, 4.9, 2.1], [-4.9, 4.9, 0.9]]) { m.tube([[a, 2.6, b], [a, -l * 0.5, b], [a + 0.5 * l * (a > 0 ? 1 : -0.6), -l, b + 0.3 * l]], 0.5, 5, { ...T(0.5), cap: true }); m.box(a - 0.9, 1.3, b - 0.9, a + 0.9, 2.4, b + 0.9, T(0.5, { skip: 'd' })); } m.pop();
}
const heelAt = G => pileAt(G) + PILE.H + PILE.GAP;

// ── АППАРАТНАЯ ── в своих осях: x вдоль лица, z — наружу. Гофра рёбрами, крыша с напуском, дверь под замком, ставня поднята
export const atHut = (m, G) => m.push().move(HUT.X, Math.max(G(HUT.X, HUT.Z), G(HUT.X + 16, HUT.Z - 4)) + 2.2, HUT.Z).rotY(HUT.YAW);
function hutForm(m) {
  const { W, D, H: h } = HUT, w = T(0.44, { id: m.id() }), rib = T(0.2, { id: m.id() }), F = [3, 19, 15, 27.6];                    // F — окно со ставней: x0, x1, y0, y1
  for (const s of [-1, 1]) m.box(-W + 1, -9, s > 0 ? -5 : -D + 1, W - 1, 0, s > 0 ? -1 : -D + 5, T(0.24));                    // стоит на двух бревнах
  for (const [a, b, c, d] of [[-W, 0, F[0], h], [F[1], 0, W, h], [F[0], 0, F[1], F[2]], [F[0], F[3], F[1], h]]) m.quad([a, b, 0], [c, b, 0], [c, d, 0], [a, d, 0], w); m.quad([W, 0, -D], [-W, 0, -D], [-W, h - 3, -D], [W, h - 3, -D], w); for (const s of [-1, 1]) m.poly([[s * W, 0, 0], [s * W, 0, -D], [s * W, h - 3, -D], [s * W, h, 0]], w);
  for (let x = -W + 2.2; x < W; x += 4.4) { if (x > -19 && x < -3.6) { m.box(x - 0.35, 29.6, 0, x + 0.35, h, 0.5, { ...rib, skip: 'udb' }); } else if (x > F[0] - 1 && x < F[1] + 1) { m.box(x - 0.35, 0, 0, x + 0.35, F[2] - 1.6, 0.5, { ...rib, skip: 'udb' }); } else m.box(x - 0.35, 0, 0, x + 0.35, h, 0.5, { ...rib, skip: 'udb' }); m.box(x - 0.35, 0, -D - 0.5, x + 0.35, h - 3, -D, { ...rib, skip: 'udf' }); } for (let z = -3; z > -D; z -= 4.4) for (const s of [-1, 1]) m.box(s * W - (s < 0 ? 0.5 : 0), 0, z - 0.35, s * W + (s > 0 ? 0.5 : 0), h - 2, z + 0.35, { ...rib, skip: 'ud' });
  // крыша: скат назад, напуск; гусак и ввод кабеля
  m.push().move(0, h, 0).rotX(-0.11); m.box(-W - 2.4, 0, -D - 2.6, W + 2.4, 1.4, 3.6, T(0.36)); m.pop(); m.tube([[-13, h - 2, -15], [-13, h + 5, -15], [-13, h + 7.4, -12.6], [-13, h + 5.6, -10.6]], 1.5, 7, { ...T(0.5), cap: true });
  // дверь: рама, жалюзи понизу, накладка с замком; знак — без слов
  m.box(-19, 0, 0, -3.6, 29.4, 0.7, T(0.6, { skip: 'b' })); m.box(-17.8, 1, 0.7, -4.8, 28.4, 1.1, T(0.3, { skip: 'b' })); for (let i = 0; i < 5; i++) m.quad([-16, 4 + i * 1.7, 1.15], [-6.6, 4 + i * 1.7, 1.15], [-6.6, 5.1 + i * 1.7, 1.7], [-16, 5.1 + i * 1.7, 1.7], T(0.62)); m.box(-7.4, 15.4, 1.1, -3.9, 16.8, 1.6, T(0.66)); m.push().move(-5.4, 14.9, 1.9); m.box(-1.1, -2.3, -0.4, 1.1, 0, 0.5, T(0.84)); m.tube([[-0.7, 0, 0], [-0.6, 1.4, 0], [0.6, 1.4, 0], [0.7, 0, 0]], 0.24, 4, T(0.6)); m.pop();
  m.poly([[-14.2, 18.4, 1.16], [-7.8, 18.4, 1.16], [-11, 24, 1.16]], { ...BONE, id: m.id() }); m.poly([[-10.5, 22.6, 1.2], [-11.9, 20.5, 1.2], [-11.1, 20.5, 1.2], [-11.6, 18.8, 1.2], [-9.9, 20.9, 1.2], [-10.8, 20.9, 1.2]], { ...NIGHT, id: m.id() });
  // окно: темнота, полка, ставня на двух тягах, внутри — два блока
  const dk = { ...NIGHT, id: m.id() }; m.quad([F[0], F[2], -8], [F[1], F[2], -8], [F[1], F[3], -8], [F[0], F[3], -8], dk); for (const x of [F[0], F[1]]) m.quad([x, F[2], -8], [x, F[2], 0], [x, F[3], 0], [x, F[3], -8], dk); m.quad([F[0], F[3], -8], [F[1], F[3], -8], [F[1], F[3], 0], [F[0], F[3], 0], dk); m.box(F[0] - 0.8, F[2] - 1.4, -8, F[1] + 0.8, F[2], 5.4, T(0.58));
  m.push().move(0, F[3], 0.3).rotX(-1.18); m.box(F[0] - 0.4, -12.4, 0, F[1] + 0.4, 0, 0.7, T(0.5)); m.pop(); for (const x of [F[0] + 0.5, F[1] - 0.5]) m.tube([[x, F[2] + 3, 0.3], [x, F[3] - 4.9, 11.2]], 0.26, 3, T(0.7)); for (const x of [4.6, 13.2]) m.box(x, F[2], -7.9, x + 4.2, F[2] + 9, -6, T(0.24));
}
// ── ПРИЁМНИК ── настольный, деревянный, с покатыми плечами; сукно в проёме и шкала живые. Начало — середина низа лица
const SETP = (() => { const P = [[-5.4, 0], [-5.4, 5.2]]; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - i / 8); P.push([Math.cos(a) * 5.4, 5.2 + Math.sin(a) * 4.9]); } P.push([5.4, 0]); return P; })();
export function setForm(m, burnt = 0) {
  const o = T(mix(0.34, 0.1, burnt), { id: m.id() }), e = T(mix(0.58, 0.16, burnt), { id: m.id() }); m.poly(SETP.map(([x, y]) => [x, y, 0]), o); m.poly(SETP.slice().reverse().map(([x, y]) => [x, y, -5.4]), { ...o, tone: 0.1 }); for (let i = 0; i + 1 < SETP.length; i++) m.quad([...SETP[i], 0], [...SETP[i], -5.4], [...SETP[i + 1], -5.4], [...SETP[i + 1], 0], e);
  // проём: стрелка, три прута; шкала; ручки
  const A = arcPts(8, u => { const a = Math.PI * (1 - u); return [Math.cos(a) * 3.9, 5.4 + Math.sin(a) * 3.6]; }); m.poly([[-3.9, 4.1, 0.05], [3.9, 4.1, 0.05], ...A.slice().reverse().map(([x, y]) => [x, y, 0.05])], { ...NIGHT, id: m.id() }); { const r = T(mix(0.62, 0.14, burnt), { id: m.id() }); for (const x of [-2, 0, 2]) m.box(x - 0.24, 4.1, 0.1, x + 0.24, 5.4 + Math.sqrt(Math.max(0, 1 - (x / 3.9) ** 2)) * 3.6, 0.5, { ...r, skip: 'bd' }); }
  m.box(-3.4, 2.3, 0, 3.4, 3.5, 0.24, T(0.08, { skip: 'b' })); for (const x of [-3, 0, 3]) m.push().move(x, 1.15, 0).rotX(Math.PI / 2).lathe([[0.72, 0], [0.62, 0.8]], 9, { ...T(0.7), cap: 'u', smooth: true }).pop(); for (const s of [-1, 1]) m.box(s * 4.6 - 0.5, -0.4, -4.8, s * 4.6 + 0.5, 0, -0.4, T(0.1));
}
const atSet = (m, G) => { atHut(m, G).move(10.6, 15, 3.2).rotY(0.16); };
// телефон: следующий в ряду, ещё тоньше. Прислонён к нижнему диску так же, как прозрачный, — с другой стороны, к концу тропы. Провод — к будке
const telAt = (m, G) => { const r = PILE.R + 4.4, x = PILE.X + Math.sin(TEL.A) * r, z = PILE.Z + Math.cos(TEL.A) * r, y = G(x, z) + 0.1, top = pileAt(G) + PILE.DISCS[0].t - y; return m.push().move(x, y, z).rotY(TEL.A).rotX(Math.atan2(top, 4.3) - Math.PI / 2).rotZ(0.07); };
// труба с кабелем: от лестницы вышки к будке, по земле
const pipeForm = (m, G) => m.tube(spline([[-25, -1], [-27.4, -20], [-24, -36], [-24.6, -51]].map(([x, z]) => [x, G(x, z) + 0.9, z]), 2), 0.9, 4, T(0.2));
function phoneForm(m, G) {
  const { L, W } = TEL; telAt(m, G); m.box(-W / 2, 0, -0.1, W / 2, L, 0.34, T(0.1)); const a = [PILE.X + Math.sin(TEL.A) * (PILE.R + 4.6), 0, PILE.Z + Math.cos(TEL.A) * (PILE.R + 4.6)]; m.pop(); m.tube(spline([[a[0], G(a[0], a[2]) + 0.5, a[2]], ...[[43, 1], [42, -12], [33, -18], [26, -30], [8, -34], [0, -47], [-7, -62]].map(([x, z]) => [x, G(x, z) + 0.4, z])], 3), 0.26, 3, T(0.1));
}

// ── МЕСТО ЦЕЛИКОМ ── неподвижное. Живое — прозрачный диск, лента, сукно, огонь (его ставит main.js: radioLight)
export function buildRadio(m, g = () => 0, o = {}) {
  const G = world(g); into(m, () => { trussForm(m, heelAt(G) + 1); topForm(m); guyForm(m, G); feetForm(m, G); pileForm(m, pileAt(G)); heelForm(m, heelAt(G)); atHut(m, G); hutForm(m); m.pop(); atSet(m, G); setForm(m); m.pop(); phoneForm(m, G); pipeForm(m, G); });
  if (!o.live) liveRadio(m, 0, { x: 30, y: 6, z: 30, calm: true, seam: true, phase: 0.3 }, g, {}); return m;
}
// красный огонь на верхушке: «мигает одиннадцать лет подряд» — горит пятьдесят шагов из ста двадцати, как в игре. Колпак круглый: видно со всех сторон
export function radioLight(m, tk) {
  const on = ((tk % 120) + 120) % 120 < 50, { H: h, Z } = RADIO, id = m.id(); m.push().move(0, h, Z).lathe([[0.8, 0.7], [1.15, 1.2], [1.1, 2.4], [0.7, 3.2], [0, 3.5]], 9, { ...(on ? { ...RED_S, emis: 2 } : T(0.14)), smooth: true, id }).pop(); return m;
}

// ── ЖИВОЕ ──
// последний диск: прозрачный, прислонён к стопке. Края дисков лежат на одной прямой (меры убывают ровно), и он ложится на неё всей плоскостью. Видно его по кромке, по дырке, по блику и по словам.
// Он ничего не весит: прошёл мимо — перекатился с боку на бок. S — наклон, A — куда смотрит: к тропе от костра
const LAST = PILE.DISCS[N - 1]; export const FILM = { R: 9.6, A: 0.16, S: Math.atan2(LAST.y + LAST.t - PILE.DISCS[0].t, PILE.R - LAST.r) };
// где он стоит на земле: прямая края стопки, продолженная до почвы
const footAt = (G, y0) => { let r = 18; for (let i = 0; i < 4; i++) r = PILE.R + (PILE.DISCS[0].t + y0 - G(PILE.X + Math.sin(FILM.A) * r, PILE.Z + Math.cos(FILM.A) * r)) / Math.tan(FILM.S) + 0.4; return r; };
let INK = null; const inkOf = Mesh => { if (!INK) TOWN_INK.disc(INK = new Mesh(), (u, v, n) => [u, v - FILM.R, 0.14 + n]); return INK; };
// насколько качается: подошёл — сильнее, прошёл мимо — от шага; сам по себе — едва, от ветра
export function rockStep(mem, t, d, vel, wind, calm) {
  const dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2), want = (calm ? 0.25 : 1) * (0.02 + 0.05 * wind + (d < 90 ? 0.16 * smooth((90 - d) / 66) * (0.45 + 0.55 * cl(vel / 40)) : 0)); mem.t = t; mem.k = mem.k === undefined ? want : mem.k + (want - mem.k) * (1 - Math.exp(-dt / (want > (mem.k ?? 0) ? 0.5 : 2.6))); mem.ph = (mem.ph || 0) + dt * (2.1 + 5 * mem.k); return mem.k;
}
// eye — глаз в тех же мерах: блик — как на всём прозрачном: вдоль кромки, длинный и короткий, в стороне от дырки. Держится между глазом и небом: идёшь мимо — сползает по кромке
export function filmForm(m, G, k, ph, near = true, eye = [PILE.X + 30, 24, PILE.Z + 60]) {
  const { R, A, S } = FILM, y0 = pileAt(G), r0 = footAt(G, y0), fx = PILE.X + Math.sin(A) * r0, fz = PILE.Z + Math.cos(A) * r0, roll = 1.5 * k * Math.sin(ph * 0.62), off = k * 0.5 * (1 + Math.sin(ph * 1.24)), n = near ? 32 : 16, rim = { ...BONE, id: 236 };
  m.push().move(fx, G(fx, fz) + 0.1, fz).rotY(A).rotX(S - Math.PI / 2 + off).move(-R * roll, R, 0).rotZ(roll);
  const strip = (r, w, a0, a1, c) => { for (let i = 0; i < c; i++) { const P = (u, q) => { const a = mix(a0, a1, u / c); return [Math.cos(a) * q, Math.sin(a) * q, 0]; }; m.quad(P(i, r - w), P(i + 1, r - w), P(i + 1, r), P(i, r), rim); } };
  strip(R, near ? 0.34 : 0.7, 0, TAU, n); if (near) { strip(1.15, 0.26, 0, TAU, 10);
    const d = [eye[0] - fx, eye[1] - G(fx, fz) - 7, eye[2] - fz], l = Math.hypot(...d), g = Math.atan2(Math.sin(S) * (d[1] / l + 1) - Math.cos(S) * (Math.sin(A) * d[0] + Math.cos(A) * d[2]) / l, (Math.cos(A) * d[0] - Math.sin(A) * d[2]) / l) - roll;
    strip(R - 1.3, 0.34, g + 0.16, g + 0.74, 5); strip(R - 1.3, 0.34, g + 0.9, g + 1.04, 1); m.stamp(inkOf(m.constructor), { id: 237 }); } m.pop();
}
// лента: карточки едут вверх сами, одна за другой, и не кончаются
export const phoneSlot = tk => Math.floor(Math.max(0, tk) / 16) % 4;
function feedForm(m, tk) { const { L, W } = TEL, u = (Math.max(0, tk) / 64) % 1, x = W / 2 - 0.28, lit = { tone: 1, code: C.LIT, emis: 0, id: 241 }, dk = { ...NIGHT, id: 241 }, R = (x0, y0, x1, y1, e, o) => { const a = Math.max(0.5, y0), b = Math.min(L - 0.5, y1); if (b > a) m.quad([x0, a, e], [x1, a, e], [x1, b, e], [x0, b, e], o); }; R(-x, 0.5, x, L - 0.5, 0.37, lit); for (let i = 0; i < 4; i++) { const y = L - 0.5 - (i + 1 - u) * 2.72 + 0.3, s = (i + Math.floor(Math.max(0, tk) / 64) * 3) % 4; R(-x + 0.25, y + 0.62, x - 0.25, y + 2.2, 0.4, dk); R(-x + 0.25, y + 0.14, -x + [2, 2.6, 1.4, 2.3][s], y + 0.36, 0.4, dk); } }
const HUM = [3.2, b => b.rub(1, [[103.5, 1, 1.6], [207, 0.5, 1.2], [310.5, 0.22, 0.9], [414, 0.12, 0.6]], 51.75, 2.6, 0, u => Math.sin(Math.PI * u) ** 1.2, 0)], TREM = [0.5, b => b.hiss(0.5, 1800, 6400, 0.3, 0.02, 0.1, 1.4).hit(0.35, [[1450, 1, 0.03], [2300, 0.6, 0.02]], 0.6)];
const eyeOf = E => ({ ...E, x: E.x * K, y: (E.y ?? 6) * K, z: E.z * K }), quiet = E => E.seam || E.paper;
// прозрачный диск — у стопки
export function liveFilm(m, tk, E0, g, mem) {
  const G = world(g), t = tk / 60, E = eyeOf(E0), d = Math.hypot(E.x - PILE.X, E.z - PILE.Z), k = rockStep(mem, t, d, E.vel || 0, E.wind || 0, E.calm); into(m, () => filmForm(m, G, k, mem.ph, d < 200, [E.x, E.y, E.z]));
  const j = Math.floor(mem.ph / Math.PI); if (mem.j !== undefined && j !== mem.j && k > 0.07 && d < 200 && !quiet(E)) sound(E, 'rd-film', TREM, PILE.X, PILE.Z, { R: 90, lv: 0.05 * cl(k * 5), rate: 0.9 + 0.3 * hh(j, 1, 1) }); mem.j = j;
}
liveFilm.top = true;                                      // держится верхом — на краю стопки
export function liveFeed(m, tk, E0, g) { if (Math.hypot(E0.x, E0.z) * K > 320) return; into(m, () => { telAt(m, world(g)); feedForm(m, tk); m.pop(); }); }
// будка: сукно приёмника дышит громкостью; шкала светится костью — лампочка, не огонь: ночью это одно светлое окошко под всей вышкой. Внутри огоньки; гудит; дождь — по крыше
export function liveHut(m, tk, E0, g, mem) {
  const G = world(g), t = tk / 60, E = eyeOf(E0), D = Math.hypot(E.x, E.z), lit = { tone: 1, code: C.LIT, emis: 0, id: 239 }; if (D > 420 || E.due < HUT.DUE) return;          // будка горит в свой срок, мачты не ждёт: столько прошёл огонь, когда срез дошёл до приёмника
  into(m, () => { atSet(m, G); const q = 0.4 * cl(HEAR.loud * 1.4) * Math.sin(t * 7.5) + 0.04 * Math.sin(t * 2.3), c = T(0.36, { id: 238 }), P = (a, b) => { const x = -3.5 + a * 7 / 4, y = 4.3 + b * 1.45; return [x * (b > 2 ? 0.72 : 1), y, 0.07 + Math.max(0, 1 - Math.hypot(x / 3.5, (y - 6.4) / 2.6)) * (0.1 + q * 0.5)]; }; if (D < 220) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.quad(P(j, i), P(j + 1, i), P(j + 1, i + 1), P(j, i + 1), c);
    m.quad([-3.1, 2.5, 0.27], [3.1, 2.5, 0.27], [3.1, 3.3, 0.27], [-3.1, 3.3, 0.27], lit); m.quad([0.9, 2.45, 0.3], [1.15, 2.45, 0.3], [1.15, 3.35, 0.3], [0.9, 3.35, 0.3], { ...NIGHT, id: 240 }); m.pop();
    atHut(m, G); for (let i = 0; i < 4; i++) if (Math.sin(t * (0.7 + 0.5 * i) + i * 2) > -0.2) { const x = 5.4 + (i % 2) * 1.6 + (i > 1 ? 8.6 : 0), y = 22 - (i % 2) * 2; m.box(x, y, -5.95, x + 0.6, y + 0.6, -5.8, lit); } m.pop(); });
  if (quiet(E) || D > 260) return; const i = Math.floor(t / 2.9), w = Math.floor(t * 3); if (mem.hum !== undefined && i !== mem.hum) sound(E, 'rd-hum', HUM, HUT.X, HUT.Z, { R: 120, lv: 0.035 }); mem.hum = i; if (AIR.rain > 0.35 && mem.dr !== w && hh(w, 2, 7) < 0.3) { mem.dr = w; hit(E, 'tin', HUT.X, HUT.Z, { R: 110, lv: 0.014, rate: 1.9 + 0.5 * hh(w, 1, 2), soft: 2 }); }
}
export function liveRadio(m, tk, E, g, mem) { liveFilm(m, tk, E, g, (mem.a ||= {})); liveFeed(m, tk, E, g); liveHut(m, tk, E, g, (mem.b ||= {})); }
// в огне каждое уходит со своей опорой: диск и телефон — со стопкой, приёмник — с будкой
export const LIVES = [liveFilm, liveFeed, liveHut];
// упоры: три башмака, стопка с тем, что к ней прислонено, будка; талрепы и тросы не держат
const round = (x, z, r) => [x, z, r].map(v => +(v / K).toFixed(2));
export const FEET = [0, 2, 3].map(c => round(leg(c, 0)[0], leg(c, 0)[2], 11)).concat([round(PILE.X, PILE.Z, 14.6), round(PILE.X + Math.sin(FILM.A) * 13.4, PILE.Z + Math.cos(FILM.A) * 13.4, 7), round(PILE.X + Math.sin(TEL.A) * 15.4, PILE.Z + Math.cos(TEL.A) * 15.4, 3.4)], [-13, 0, 13].map(x => { const c = Math.cos(HUT.YAW), s = Math.sin(HUT.YAW); return round(HUT.X + x * c - 13 * s, HUT.Z - x * s - 13 * c, 14.8); }));

// ── ВБЛИЗИ ── дорожки и этикетки, рёбра на рентгеновской плёнке, болты на узлах, ржавчина, тетива замка
export function closeRadio(m, g = () => 0) {
  const G = world(g), ring = (r, w, y, o, n = 28) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (t, q) => [Math.sin(t) * q, y, Math.cos(t) * q]; m.quad(P(a, r - w), P(b, r - w), P(b, r), P(a, r), o); } };
  into(m, () => {
    m.push().move(PILE.X, pileAt(G), PILE.Z); PILE.DISCS.forEach(({ r, y, t }, i) => { const inner = i + 1 < N ? PILE.DISCS[i + 1].r : 0, top = y + t + 0.05, w = r - inner; m.push().move(slid(i)[0], 0, slid(i)[1]);
      if (i % 2 === 0) { const o = T(0.42, { id: m.id() }); for (let k = 0; k < (i < 4 ? 3 : 1); k++) ring(inner + w * (0.34 + 0.22 * k) + 0.1, 0.09, top, o, i < 3 ? 28 : 18); }
      // четвёртый резан на рентгеновском снимке: видны рёбра
      if (i === 3) { const o = { ...NIGHT, id: m.id() }; for (let k = 0; k < 9; k++) { const a = -1.3 + k * 0.33, P = (t, q) => [Math.sin(t) * q, top, Math.cos(t) * q]; for (let j = 0; j < 3; j++) { const u = j / 3, v = (j + 1) / 3, A = q => a + 0.24 * q * q; m.quad(P(A(u), inner + w * u), P(A(v), inner + w * v), P(A(v) + 0.07, inner + w * v), P(A(u) + 0.07, inner + w * u), o); } } }
      // предпоследний — зеркальный: в нём клин неба
      if (i === 7) { const o = { ...BONE, id: m.id() }; for (const a of [0.3, 2.2, 3.5, 5.4]) m.tri([Math.sin(a) * 0.7, top, Math.cos(a) * 0.7], [Math.sin(a - 0.13) * (r - 0.1), top, Math.cos(a - 0.13) * (r - 0.1)], [Math.sin(a + 0.13) * (r - 0.1), top, Math.cos(a + 0.13) * (r - 0.1)], o); }
      m.pop(); }); m.pop();
    // узлы у земли: косынки и болты; клёпка на пятке
    const bolt = T(0.8, { id: m.id() }), plate = T(0.3, { id: m.id() }); for (const c of [0, 2, 3]) { const [x, , z] = leg(c, 14); m.push().move(x, 14, z); m.box(-4, -5, -0.5, 4, 5, 0.5, plate); m.box(-0.5, -5, -4, 0.5, 5, 4, plate); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { m.box(a - 0.4, b - 0.4, 0.5, a + 0.4, b + 0.4, 1, bolt); m.box(0.5, b - 0.4, a - 0.4, 1, b + 0.4, a + 0.4, bolt); } m.pop(); }
    // будка: шурупы по раме, глазок, провод приёмника, банка на полке; снизу — мох
    atHut(m, G); { const s = T(0.84, { id: m.id() }); for (let i = 0; i < 6; i++) for (const x of [-18.4, -4.2]) m.box(x - 0.28, 2.6 + i * 5, 0.7, x + 0.28, 3.1 + i * 5, 0.95, s); m.push().move(-15.6, 25.9, 1.1).rotX(Math.PI / 2).lathe([[0.7, 0], [0.5, 0.25]], 8, { ...T(0.7), cap: 'u' }).pop(); m.tube(spline([[15.8, 15.2, -2], [18.4, 14.2, 4.8], [18.8, 9, 2.4], [18.2, 1.4, 0.9]], 3), 0.22, 3, T(0.1)); m.push().move(5.4, 15, 3.4).lathe([[1.15, 0], [1.15, 2.7]], 9, { ...T(0.62), smooth: true }).pop(); m.push().move(5.4, 15, 3.4).lathe([[1.15, 2.2], [0, 2.21]], 9, { ...NIGHT, id: m.id() }).pop();
      const o = { tone: 0.3, code: C.GROUND, emis: 0, id: m.id() }; for (let i = 0; i < 26; i++) { const x = -21 + 42 * hh(i, 1, 9), h = 0.8 + 1.7 * hh(i, 2, 9), z = 1.2 + 1.5 * hh(i, 3, 9); for (const k of [-1, 0, 1]) m.tri([x + k * 0.5 - 0.15, -3, z], [x + k * 0.5 + 0.15, -3, z], [x + k * 1, h - 2.2, z + 0.4], o); } } m.pop();
  }); return m;
}
export const CLOSE = { r: 210, build: closeRadio };
