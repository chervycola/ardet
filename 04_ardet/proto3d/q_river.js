// ═══════════════════════════════════════
// ВЫШКА НАД СУХИМ РУСЛОМ — место городка riverbed (src/world/locations.js:44), достроено 02.01.2027 (weave/QUALITY_2027-01-02.md). Само русло, лужа, щиты и слова по глине — townfar.js, townink.js, как были.
//   В осмотре: «Река ушла. Оставила трещины, ракушки, велосипедное колесо. На берегу — щит: „КУПАНИЕ ЗАПРЕЩЕНО. ГЛУБИНА 4 м“. Буква „м“ закрашена в тон щита. На дне — лужа глубиной четыре сантиметра. Прошлогодний замер — те же четыре».
//   Что видно: над лужей стоит вышка для прыжков, в полном порядке: два яруса, перила, лестница с поручнями дугой, два спасательных круга: один к реке, другой на крюке за перилами, на чистом небе. В луже торчит школьная линейка: мокрая по четвёртое деление. У щита «Прокат лодок» —
//   лодка на цепи с замком, лежит на боку.
//   Второе дно: на самом краю доски висит мокрое полотенце. С него капает — в лужу. Вот откуда четыре сантиметра, и вот почему каждый год те же. Кто и где намок, не сказано. (Русское ухо подставит само: «а будете хорошо себя вести — воду нальют».)
//   Что случается: капля падает раз в восемь секунд, летит почти секунду, по луже идёт круг. Доска чуть ходит от ветра; идущему она не отвечает.
//   Огонь русло обходит, а дерево на нём — нет (ruins.js RUIN_KEEP, q_ash.js): от вышки стоят четыре головни, лодки у «Проката» больше нет, одна цепь. Верхняя доска упала прямо и легла задом на берег, концом над лужей: снова трамплин, только
//   невысоко. Конец её под полотенцем не обгорел — полотенце мокрое и после пожара; капает, и в луже те же четыре. Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_river.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, BONE_D, NIGHT, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnW, cutAt } from './burnlook.js';
import { past, fell, dreamt, stub, CHAR } from './q_ash.js';

// вышка: середина, верхний ярус (Y), нижний (LOW) — на западном боку: от костра видно обе доски, одну над другой, по ним вышку и узнают; доска: упор, край; обе — к югу, над лужей. Тропа с площади идёт под нижним ярусом
export const TOWER = { X: -1.5, Z0: -35, Z1: -26.4, Y: 30, LOW: 14.5, W: 4.4 };
export const BOARD = { X: -1.5, Y: 30.5, Z0: -33, ZF: -25.6, Z1: -15.4, W: 1.25, TH: 0.34 }, LOWB = { X: -8.9, Y: 15, Z0: -32, ZF: -25.8, Z1: -18.6 };
const WOODEN = tone => T(tone, { hatch: 'along' }), log = (m, a, b, r, tone, n = 6) => m.tube([a, [mix(a[0], b[0], 0.5) + 0.05, mix(a[1], b[1], 0.5), mix(a[2], b[2], 0.5)], b], r, n, { ...WOODEN(tone), cap: true });
// нога вышки: снизу расставлена шире. [сторона, перед/зад] → место на высоте y
const leg = (s, f, y) => [TOWER.X + s * mix(TOWER.W + 1.7, TOWER.W - 0.3, y / TOWER.Y), y, mix(f ? TOWER.Z1 + 0.9 : TOWER.Z0 - 1.2, f ? TOWER.Z1 - 0.4 : TOWER.Z0 + 0.5, y / TOWER.Y)];
export const TOWER_FEET = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, f]) => { const p = leg(s, f, 0); return [p[0], p[2], 0.9]; });
const LADDER = [TOWER.X - 3.4, TOWER.X - 0.9];                                                     // тетивы лестницы
// доска после огня: задом на земле, серединой на краю русла (LIP), концом над лужей
const LIP = -25.2, lieY = (g, z) => { const a = g(BOARD.X, BOARD.Z0) + 0.4, b = g(BOARD.X, LIP) + 0.4; return mix(a, b, (z - BOARD.Z0) / (LIP - BOARD.Z0)); };
const plankDeck = (m, x0, x1, z0, z1, y, n, seed) => { const id = [m.id(), m.id()], r = dice(seed); for (let i = 0; i < n; i++) { const a = mix(z0, z1, i / n), b = mix(z0, z1, (i + 1) / n) - 0.16, j = r(-0.25, 0.25); m.box(x0 + j, y - 0.34, a, x1 + j * 0.6, y, b, { ...T(0.42 + r(-0.1, 0.1)), id: id[i % 2] }); } };

export function buildTower(m, g) {
  const Y = TOWER.Y, L = TOWER.LOW, X = TOWER.X, feet = (s, f) => { const p = leg(s, f, 0); return g(p[0], p[2]); };
  for (const s of [-1, 1]) for (const f of [0, 1]) { const a = leg(s, f, 0), b = leg(s, f, Y); log(m, [a[0], feet(s, f) - 1.2, a[2]], [b[0], Y + (f ? 0 : 5.4), b[2]], 0.52, f ? 0.3 : 0.24); }
  // пояса и раскосы: бока и зад — одной ломаной, а не крест-накрест: сзади на вышку смотрит площадь, и частая вязь читалась там строительными лесами. Перед открыт — оттуда прыгают
  for (const y of [7.6, L, 22.4]) { for (const f of [0, 1]) if (!(f && y === 7.6)) log(m, leg(-1, f, y), leg(1, f, y), 0.3, 0.34, 5); for (const s of [-1, 1]) log(m, leg(s, 0, y), leg(s, 1, y), 0.3, 0.3, 5); }
  for (const [i, [y0, y1]] of [[1, 7.4], [7.8, L - 0.3], [L + 0.4, 22.2], [22.6, Y - 0.6]].entries()) { for (const s of [-1, 1]) log(m, leg(s, 0, y0), leg(s, 1, y1), 0.19, 0.5, 4); const s = i % 2 ? 1 : -1; if (i) log(m, leg(s, 0, y0), leg(-s, 0, y1), 0.19, 0.46, 4); }
  // ярусы: верхний — во всю вышку, нижний — вбок, на кронштейнах
  plankDeck(m, X - TOWER.W - 0.3, X + TOWER.W + 0.3, TOWER.Z0, TOWER.Z1 + 0.6, Y, 8, 3); for (const z of [TOWER.Z0 + 0.8, TOWER.Z1 - 0.6]) m.box(X - TOWER.W - 0.2, Y - 1.1, z - 0.3, X + TOWER.W + 0.2, Y - 0.34, z + 0.3, T(0.2));
  plankDeck(m, LOWB.X - 2.2, LOWB.X + 2, TOWER.Z0 + 0.8, TOWER.Z1 + 0.4, L, 7, 5); for (const z of [-33.4, -27]) log(m, leg(-1, z > -30 ? 1 : 0, L - 3.4), [LOWB.X - 2, L - 0.5, z], 0.24, 0.34, 5);
  // перила: бока и зад; спереди посередине проход к доске, сзади слева — к лестнице
  { const x0 = X - TOWER.W - 0.1, x1 = X + TOWER.W + 0.1, zb = TOWER.Z0 + 0.3, zf = TOWER.Z1 + 0.3, top = Y + 5, mid = Y + 2.6; for (const [x, z] of [[x0, zf], [x1, zf], [X - 1.9, zf], [X + 1.9, zf], [x0, -30.6], [x1, -30.6], [LADDER[1], zb]]) log(m, [x, Y - 0.2, z], [x, top, z], 0.2, 0.5, 4);
    for (const h of [top, mid]) for (const [a, b, c, d] of [[x0, zf, x0, zb], [x1, zb, x1, zf], [LADDER[1], zb, x1, zb], [x0, zf, X - 1.9, zf], [X + 1.9, zf, x1, zf]]) if (h === top || a !== x1) log(m, [a, h, b], [c, h, d], h === top ? 0.2 : 0.18, 0.58, 4); }
  { const y = L + 4.8, x = LOWB.X - 2.1; for (const z of [-33.8, -30, -26.2]) log(m, [x, L - 0.2, z], [x, y, z], 0.18, 0.5, 4); log(m, [x, y, -33.8], [x, y, -26.2], 0.18, 0.58, 4); log(m, [x, L + 2.4, -33.8], [x, L + 2.4, -26.2], 0.16, 0.5, 4); }
  // лестница сзади, к площади: поручни перегибаются через край настила дугой, как у бассейна, — по ним вышку и узнают со спины. Нижние ступени светлее — стёрты
  { const zL = TOWER.Z0 - 0.9, at = y => mix(zL - 1.7, zL + 0.4, y / Y); for (const x of LADDER) m.sweep([[x, g(x, at(-4)) - 0.8, at(-4)], [x, Y * 0.5, at(Y * 0.5)], [x, Y + 2.6, at(Y)], [x, Y + 4.7, at(Y) + 1], [x, Y + 4.3, at(Y) + 2.9], [x, Y - 0.1, at(Y) + 3.3]], () => 0.24, 5, { ...WOODEN(0.62), fine: 3 }); for (let i = -2; i < 17; i++) { const y = 1.2 + i * 1.72; if (y > g(LADDER[0], at(y)) + 0.8) log(m, [LADDER[0], y, at(y)], [LADDER[1], y, at(y)], 0.17, i < 2 ? 0.8 : 0.5, 4); } }
  // нижняя доска — неподвижная: с неё давно не прыгали
  for (const [x0, x1] of [[LOWB.X - 1.1, LOWB.X + 1.1]]) m.box(x0, LOWB.Y - 0.3, LOWB.Z0, x1, LOWB.Y, LOWB.Z1, { ...T(0.5), id: m.id() }); m.tube([[LOWB.X - 1.5, LOWB.Y - 0.52, LOWB.ZF], [LOWB.X + 1.5, LOWB.Y - 0.52, LOWB.ZF]], 0.24, 6, { ...T(0.2), cap: true });
  // спасательные круги: один к реке, другой сбоку, на крюке за перилами: там за ним чистое небо, и от костра круг виден кругом, а в переплёте перил терялся; шапочка забыта на столбике перил
  m.tube([[X + TOWER.W, Y + 4.9, -33.4], [X + TOWER.W + 2.5, Y + 5.1, -33.4]], 0.2, 4, { ...T(0.2), cap: true });
  for (const [x, z, R] of [[X + 2.2, TOWER.Z1 + 0.75, 1.8], [X + TOWER.W + 2.5, -33.4, 2.1]]) { m.push().move(x, Y + 3, z); const id = m.id(); for (let q = 0; q < 4; q++) for (const [f0, f1, n, o] of [[0, 0.74, 3, { ...BONE_D, tone: 0.95, id }], [0.74, 1, 1, T(0.14)]]) m.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (q + mix(f0, f1, i / n)) / 4 * TAU + 0.5; return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), 0.52, 5, o); m.pop(); }
  m.push().move(X - TOWER.W - 0.1, Y + 5.3, -30.6).lathe([[0.95, -0.9], [1, -0.2], [0.72, 0.5], [0, 0.72]], 8, { smooth: true, ...T(0.7), hatch: 'ring' }).pop();
}
// после огня: четыре головни на своих местах, каждая своей длины; поперёк задка упавшей доски — балка верхнего яруса, она доску и держит
const STUB = [6.6, 4.1, 7.8, 5.2];
export function ashTower(m, g) {
  [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([s, f], i) => { const p = leg(s, f, 0), y = g(p[0], p[2]), q = leg(s, f, STUB[i]); stub(m, [p[0], y - 1, p[2]], [q[0] + 0.3 * s * (i % 2), y + STUB[i], q[2]], 0.62, i + 3); });
  { const z = BOARD.Z0 + 2.3, a = [BOARD.X - 4.4, 0, z + 0.8], b = [BOARD.X + 3.6, 0, z - 0.5]; for (const p of [a, b]) p[1] = g(p[0], p[2]); const y = lieY(g, z) + 0.5; m.tube([[a[0], a[1] + 0.3, a[2]], [BOARD.X, y, z], [b[0], b[1] + 0.45, b[2]]], u => 0.5 - 0.16 * u, 6, { ...CHAR(m), cap: true }); }
}
// в луже торчит школьная линейка: ею и мерили. Мокрая — по четвёртое деление
export const RULER = { X: -7.6, DZ: 0.35, H: 2.9 };
export function buildRuler(m, fl, z) { m.push().move(RULER.X, fl, z + RULER.DZ).rotY(0.3).rotZ(0.07); m.box(-0.19, -0.4, -0.04, 0.19, RULER.H, 0.04, T(0.84)); m.box(-0.2, -0.4, -0.05, 0.2, 0.29, 0.05, T(0.3)); const id = m.id(); for (let i = 1; i < 20; i++) m.box(-0.19, i * RULER.H / 20, 0.04, i % 5 ? -0.09 : 0.02, i * RULER.H / 20 + 0.045, 0.05, { ...NIGHT, id }); m.pop(); }

// ── ЛОДКА ── на цепи у столба «Прокат лодок»; замок цел; лежит на боку, нутром к реке, вёсла накрест
export const BOAT = { X: 26.4, Z: -17.6, YAW: 0.45, ROLL: 0.62, L: 11.5, UP: 0.8 };
// вдоль лодки: s — от носа (−1) до кормы (1), место на земле. Берег тут поднимается к корме: лежит она вдоль склона
const along = s => [BOAT.X + s * BOAT.L * Math.sin(BOAT.YAW), BOAT.Z + s * BOAT.L * Math.cos(BOAT.YAW)], rise = g => Math.atan2(g(...along(0.8)) - g(...along(-0.8)), 1.6 * BOAT.L), lies = g => (g(...along(-0.8)) + g(...along(0.8))) / 2 + BOAT.UP;
export const BOAT_FEET = [[-0.84, 2.2], [-0.42, 2.8], [0, 2.9], [0.42, 2.8], [0.84, 2.6]].map(([s, r]) => [...along(s), r]);      // внахлёст: идущий в счёте — точка, и в щель между кругами он прошёл бы сквозь борт
const ST = [[-1, 0.25, 2.5, 3.1], [-0.72, 2.2, 1, 2.9], [-0.35, 3.3, 0.4, 2.6], [0, 3.6, 0.3, 2.5], [0.38, 3.35, 0.45, 2.6], [0.75, 2.5, 0.9, 2.9], [1, 1.7, 1.5, 3.2]];      // [вдоль, полуширина, киль, борт]
export function buildBoat(m, g) {
  m.push().move(BOAT.X, lies(g), BOAT.Z).rotY(BOAT.YAW).rotX(-rise(g)).rotZ(BOAT.ROLL);
  const ring = ([s, b, k, h], e = 0) => { const B = Math.max(0.05, b - e), z = s * BOAT.L; return [[-B, h, z], [-B * 0.82, mix(k, h, 0.42), z], [0, k + e, z], [B * 0.82, mix(k, h, 0.42), z], [B, h, z]]; }, out = [T(0.3, { id: m.id() }), T(0.42, { id: m.id() })], inn = T(0.13, { id: m.id() }), rim = T(0.72, { id: m.id() });
  for (let i = 0; i < ST.length - 1; i++) { const A = ring(ST[i]), B = ring(ST[i + 1]), a = ring(ST[i], 0.3), b = ring(ST[i + 1], 0.3); for (let j = 0; j < 4; j++) { m.quad(A[j], A[j + 1], B[j + 1], B[j], out[j === 0 || j === 3 ? 1 : 0]); m.quad(a[j + 1], a[j], b[j], b[j + 1], inn); } m.quad(A[0], B[0], b[0], a[0], rim); m.quad(B[4], A[4], a[4], b[4], rim); }
  { const A = ring(ST.at(-1)); m.poly([...A].reverse(), out[0]); m.poly(ring(ST.at(-1), 0.3), inn); }                                  // транец
  for (const i of [1, 3, 5]) { const [s, b, , h] = ST[i]; m.box(-b + 0.3, h - 0.75, s * BOAT.L - 0.7, b - 0.3, h - 0.45, s * BOAT.L + 0.7, T(0.46)); } for (const i of [2, 4]) { const r = ring(ST[i], 0.26); for (let j = 0; j < 4; j++) m.tube([r[j], r[j + 1]], 0.16, 3, T(0.34)); }      // банки, шпангоуты
  for (const s of [-1, 1]) { m.tube([[s * 1.6, 2.75, -7], [-s * 1.2, 3.05, 6.5]], 0.17, 4, { ...T(0.62), cap: true }); m.box(-s * 1.2 - 0.5, 2.95, 6.2, -s * 1.2 + 0.5, 3.1, 9.4, T(0.66)); }                                                                               // вёсла
  m.pop();
}
// точка лодки — в осях места: так же повёрнута, как сама лодка
export const onBoat = (g, x, y, z) => { const c = Math.cos(BOAT.ROLL), s = Math.sin(BOAT.ROLL), p = rise(g), a = x * c - y * s, b = x * s + y * c, h = b * Math.cos(p) + z * Math.sin(p), d = z * Math.cos(p) - b * Math.sin(p), cy = Math.cos(BOAT.YAW), sy = Math.sin(BOAT.YAW); return [BOAT.X + cy * a + sy * d, lies(g) + h, BOAT.Z - sy * a + cy * d]; };
// дерево места и то, что остаётся на его месте (q_ash.js). Мера огня — у самой вышки
export const riverWood = (m, g) => { buildTower(m, g); buildBoat(m, g); }, riverAsh = ashTower, riverPast = () => past('riverbed', 2 * TOWER.X, TOWER.Z0 + TOWER.Z1);
const POST = [17.5, -27.1];                                                                          // правый столбик щита «Прокат лодок» (townink.js)
export function nearRiver(m, g) {
  // цепь от столба: к кольцу на носу, провисла до земли. Лодка сгорела — лежит на золе, куда тянулась; замок цел
  { const burnt = fell(g, 'riverbed', 30), b = [POST[0], g(POST[0], -27.2) + 4.2, POST[1]], a = burnt ? [POST[0] + 3.4, g(POST[0] + 3.4, POST[1] + 2.6) + 0.15, POST[1] + 2.6] : onBoat(g, 0, 2.5, -BOAT.L), n = 13, o = T(0.66, { id: m.id() }), low = (x, z) => g(x, z) + 0.2, at = f => { const x = mix(b[0], a[0], f), z = mix(b[2], a[2], f); return [x, burnt ? Math.max(low(x, z), b[1] - 14 * f) : Math.max(low(x, z), mix(b[1], a[1], f) - 3.6 * Math.sin(f * Math.PI)), z + (burnt ? 0.5 * Math.sin(f * 7) : 0)]; };
    for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), u = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; m.tube([p, [u[0] + (i % 2 ? 0.16 : 0), u[1] + (i % 2 ? 0 : 0.16), u[2]], q], 0.13, 4, o); } const r = at(1), R = 0.55; m.tube(Array.from({ length: 8 }, (_, k) => [r[0] + Math.cos(k / 7 * TAU) * R, r[1] + (burnt ? 0 : Math.sin(k / 7 * TAU) * R), r[2] + (burnt ? Math.sin(k / 7 * TAU) * R : 0)]), 0.13, 4, T(0.5));
    m.box(b[0] - 0.55, b[1] - 1.5, b[2] - 0.1, b[0] + 0.55, b[1] - 0.3, b[2] + 0.45, T(0.34)); m.tube([[b[0] - 0.35, b[1] - 0.35, b[2] + 0.2], [b[0], b[1] + 0.35, b[2] + 0.2], [b[0] + 0.35, b[1] - 0.35, b[2] + 0.2]], 0.12, 4, T(0.8)); }
  // ракушки у ног вышки
  { const r = dice(23), id = m.id(); for (let i = 0; i < 14; i++) { const x = r(-9, 8), z = r(-27.6, -24.8); m.push().move(x, g(x, z), z).rotY(r(0, 6)).scale(r(0.5, 1)); m.taper(-0.6, -0.42, 0.6, 0.42, 0, -0.15, -0.1, 0.15, 0.1, 0.42, { ...BONE_D, id }); m.pop(); } }
}

// ── ЖИВОЕ ── доска, полотенце, капля, круг
export const TOWEL = 0.98, DRIP = { T: 8.3, G: 70, X: BOARD.X + 0.88 * TOWEL, Z: -14.7, LEN: 3.2 }, FALLS = { LATE: burnW(79) * cutAt(79, 68), SEC: 0.95 };           // LATE — на какой мере срез доходит до верхнего яруса; SEC — летит с него доска
// доска ходит от ветра: в тишь стоит, в бурю — на ладонь
export const sway = (t, wind) => 0.75 * wind * Math.sin(t * 5.2) * (0.7 + 0.3 * Math.sin(t * 0.41));
// капля: сколько секунд с отрыва; высота падения H → где она, и сколько прошло с удара (круг)
export function dropAt(t, H) { const c = ((t % DRIP.T) + DRIP.T) % DRIP.T, n = Math.floor(t / DRIP.T), hang = DRIP.T * (0.62 + 0.1 * roll(n, 3)), f = c - hang, land = Math.sqrt(2 * H / DRIP.G); return { grow: cl(c / hang), fall: f < 0 ? null : f < land ? 0.5 * DRIP.G * f * f : null, since: f >= land ? f - land : c + (DRIP.T - DRIP.T * (0.62 + 0.1 * roll(n - 1, 3)) - land), n: f >= land ? n : n - 1 }; }
const bend = (z, d) => (z <= BOARD.ZF ? 0 : -d * ((z - BOARD.ZF) / (BOARD.Z1 - BOARD.ZF)) ** 2), PLIP = [0.12, b => b.hit(1, [[980, 0.6, 0.02], [1560, 0.4, 0.012]], 1.4).hit(0.5, [[760, 0.5, 0.03]], 1, 0.05)];
export function liveTower(m, tk, E, g, mem, fl) {
  const t = Math.max(0, tk) / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2), d = Math.hypot((E.x ?? 0) - TOWER.X, (E.z ?? 0) + 15); mem.t = t;
  // огонь дошёл до верхнего яруса — доска падает прямо; пришёл после — давно лежит; съевшему хлеб — на месте
  const burnt = !dreamt(g) && (g.apart === false ? !!g.ash : riverPast() > FALLS.LATE); mem.down = dreamt(g) ? undefined : !burnt ? 0 : mem.down === undefined ? 9 : mem.down + dt; const k = cl((mem.down ?? 0) / FALLS.SEC) ** 2, yB = z => mix(BOARD.Y, lieY(g, z), k);
  const b = burnt || E.calm ? 0 : sway(t, E.wind || 0), N = d < 150 ? 9 : 3, W = BOARD.W, at = i => { const z = mix(BOARD.Z0, BOARD.Z1, i / N); return [yB(z) + bend(z, b), z]; }, top = T(burnt ? 0.08 : 0.56, { id: m.id() }), side = T(burnt ? 0.04 : 0.2, { id: m.id() }), dry = [T(0.56, { id: m.id() }), T(0.2, { id: m.id() })];
  for (let i = 0; i < N; i++) { const [y0, z0] = at(i), [y1, z1] = at(i + 1), x0 = BOARD.X - W, x1 = BOARD.X + W, h = BOARD.TH, wet = burnt && i >= N * 0.7, u = wet ? dry[0] : top, s = wet ? dry[1] : side; m.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], u); m.quad([x0, y0 - h, z0], [x1, y0 - h, z0], [x1, y1 - h, z1], [x0, y1 - h, z1], s); m.quad([x1, y0 - h, z0], [x1, y0, z0], [x1, y1, z1], [x1, y1 - h, z1], s); m.quad([x0, y0, z0], [x0, y0 - h, z0], [x0, y1 - h, z1], [x0, y1, z1], s); } { const [y, z] = at(N); m.quad([BOARD.X - W, y - BOARD.TH, z], [BOARD.X + W, y - BOARD.TH, z], [BOARD.X + W, y, z], [BOARD.X - W, y, z], T(0.8)); }      // под мокрым полотенцем конец доски не обгорел
  if (!burnt) m.tube([[BOARD.X - W - 0.4, BOARD.Y - 0.6, BOARD.ZF], [BOARD.X + W + 0.4, BOARD.Y - 0.6, BOARD.ZF]], 0.26, 6, { ...T(0.16), cap: true });
  // полотенце брошено через самый край доски: большая часть лежит сверху, короткая пола свисает над водой; с восточного угла каплет; ветер её чуть закручивает
  const wind = E.calm ? 0 : (E.wx || 0) * 1.6 + 0.16 * Math.sin(t * 1.3), cloth = [T(0.84, { id: m.id() }), T(0.7, { id: m.id() }), T(0.22, { id: m.id() })], TW = TOWEL, over = z => yB(z) + bend(z, b) + 0.07, yE = over(BOARD.Z1), z0 = BOARD.Z1 - 4.6, zm = z0 + 1.5;
  m.quad([BOARD.X - TW, yE, BOARD.Z1 + 0.06], [BOARD.X + TW, yE, BOARD.Z1 + 0.06], [BOARD.X + TW * 0.94, over(zm + 0.2), zm + 0.2], [BOARD.X - TW * 0.98, over(zm), zm], cloth[0]); m.quad([BOARD.X - TW * 0.98, over(zm), zm], [BOARD.X + TW * 0.94, over(zm + 0.2), zm + 0.2], [BOARD.X + TW * 0.86, over(z0 + 0.4), z0 + 0.4], [BOARD.X - TW, over(z0), z0], cloth[2]);
  const K = 4, hang = (i, s) => { const f = i / K, L = s > 0 ? DRIP.LEN : DRIP.LEN - 0.7, c = f * f * (0.4 + wind * 0.5); return [BOARD.X + s * TW * (1 - 0.12 * f) + wind * f * f * 0.5, yE - f * L, BOARD.Z1 + 0.08 + s * c + 0.12 * Math.sin(f * 7 + s)]; };
  for (let i = 0; i < K; i++) m.quad(hang(i + 1, -1), hang(i + 1, 1), hang(i, 1), hang(i, -1), i === K - 2 ? cloth[2] : cloth[i % 2 ? 1 : 0]); const tip = { p: hang(K, 1) };
  if (d > 210) return; const H = tip.p[1] - fl - 0.05, q = dropAt(t, H), drop = y => m.push().move(DRIP.X, y, DRIP.Z).lathe([[0, -0.3], [0.19, -0.1], [0.14, 0.12], [0, 0.42]], 5, { smooth: true, tone: 1, code: C.BONE, emis: 0 }).pop();
  mem.H = H; if (q.fall === null && q.grow > 0.35 && q.since > 0.9) { m.push().move(...tip.p).lathe([[0, -0.34 * q.grow], [0.15 * q.grow, -0.12], [0, 0.1]], 5, { smooth: true, tone: 1, code: C.BONE, emis: 0 }).pop(); } if (q.fall !== null) drop(tip.p[1] - q.fall);
  if (q.since < 1.5) { const f = q.since / 1.5, id = m.id(); for (const [k, a] of [[1, 1], [0.55, 0.7]]) { const r = 0.25 + 2.7 * k * smooth(f), w = 0.13 * (1 - f) * a + 0.02, n = 18; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, P = (a, rr) => [DRIP.X + Math.cos(a) * rr, fl + 0.09, DRIP.Z + Math.sin(a) * rr * 0.8]; if (Math.abs(Math.sin(a0) * r) < 1.9) m.quad(P(a0, r), P(a1, r), P(a1, r + w * 2), P(a0, r + w * 2), { tone: 1, code: C.BONE, emis: 0, id }); } } }
  if (mem.n !== undefined && q.n !== mem.n && !E.seam && !E.paper) sound(E, 'вышка: капля', PLIP, DRIP.X, DRIP.Z, { R: 75, lv: 0.035, rate: 0.9 + 0.25 * roll(q.n, 7) }); mem.n = q.n;
}
