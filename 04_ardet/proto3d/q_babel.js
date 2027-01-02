// ═══════════════════════════════════════
// «ВАВИЛОН» СО СПИНЫ — место городка pizzeria, достроено 02.01.2027 (weave/QUALITY_2027-01-02.md). Сам дом — townroad_b.js, как был: верх рваный, справа пролом — то ли недостроили, то ли разобрали.
//   Что видно: сзади стоят леса, выше крыши. Через два блока перекинута одна верёвка, на концах по бадье, кирпича в них с верхом. Внизу два штабеля, сложены, как кладут: ряд ложком, ряд тычком.
//   Издали — наружный ряд стоек, настилы, один длинный укос, бадьи и штабеля; внутренний ряд, поручни, прочие укосы, стремянки, отвес и швы досок лепятся вблизи (nearScaffold): со ста единиц они в одну линию и на ходу кипели.
//   Что случается: в обеих бадьях поровну, и висят они посередине, вровень. Одна перетянет на ладонь, другая отыграет, блок скрипит.
//   Второе дно: одна бригада строит, другая разбирает; договориться не могут — языки смешаны (Быт. 11). Идёт вничью.
//   Огонь: леса деревянные, горят с домом. Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_babel.mjs.
// ═══════════════════════════════════════
import { T, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

export const SCAF = { X: [-32, -16, 0, 16, 32], Z0: -47.4, Z1: -55, Y: [17, 35, 53, 71, 86], TOP: 97 };                 // стойки по дому, два ряда; настилы; верх стоек
export const HOIST = { X: 24, Z: -58.6, Y: 92.5, LOW: 1.1, HIGH: 80, T: 34, GO: 13 };                                     // блоки по ±X; внизу и наверху; круг и сколько едет
export const BABEL_FEET = [...SCAF.X.flatMap(x => [[x, SCAF.Z0, 0.9], [x, SCAF.Z1, 0.9]]), [-35.6, -30.8, -62.6, -57.6], [30.8, 35.6, -62.6, -57.6]];                            // стойки; штабеля
const POLE = (t = 0.4) => T(t, { hatch: 'along' }), sway = (x, y) => 0.25 * Math.sin(x * 1.7 + y * 0.9);
const pole = (m, a, b, r, t, n = 5) => m.tube([a, [mix(a[0], b[0], 0.5) + sway(a[0], a[1]), mix(a[1], b[1], 0.5), mix(a[2], b[2], 0.5) + sway(a[2], a[1]) * 0.6], b], u => mix(r, r * 0.8, u), n, { ...POLE(t), cap: true });
// кирпич: длинный бок, тычок вдвое короче; светлый и тёмный — север всегда в тени, и там светлый берёт штрих, а тёмный уходит в ночь
const BR = { L: 1.7, W: 0.85, H: 0.58 }, clay = r => (r < 0.58 ? { tone: 0.78, emis: 0.03 } : { tone: 0.3, emis: 0 }), brick = (m, sx, sz, h, o, skip = '') => m.box(-sx / 2 + 0.035, 0, -sz / 2 + 0.035, sx / 2 - 0.035, h - 0.05, sz / 2 - 0.035, { code: 0, ...o, id: m.id(), skip });
// штабель: ряд ложком, ряд тычком, внутри темно; кирпичи чуть врозь, верхний ряд начат — сколько взяли, столько и положат
export function pile(m, rows, seed) {
  const r = dice(seed), X = 2 * BR.L, Z = 3 * BR.W; m.box(-X / 2 + 0.16, 0, -Z / 2 + 0.16, X / 2 - 0.16, rows * BR.H - 0.1, Z / 2 - 0.16, { ...T(0.05), id: m.id(), skip: 'd' });
  for (let i = 0; i < rows; i++) { const head = i % 2, sx = head ? BR.W : BR.L, sz = head ? BR.L : BR.W, nx = X / sx, nz = Math.ceil(Z / sz - 0.01), top = i === rows - 1;
    for (let k = 0; k < nx; k++) for (let q = 0; q < nz; q++) { const z0 = -Z / 2 + q * sz, d = Math.min(sz, Z / 2 - z0), edge = (q ? '' : 'b') + (q === nz - 1 ? 'f' : '') + (k ? '' : 'l') + (k === nx - 1 ? 'r' : ''); if (!edge && !top) continue; if (top && k + q > nx) continue;
      m.push().move(-X / 2 + (k + 0.5) * sx + r(-0.04, 0.04), i * BR.H, z0 + d / 2 + r(-0.05, 0.05)).rotY(r(-0.06, 0.06)); brick(m, sx, d, BR.H, clay(r(0, 1)), 'd' + (top ? '' : 'u') + ['b', 'f', 'l', 'r'].filter(f => !edge.includes(f) && !top).join('')); m.pop(); } }
  for (const [x, z, a] of [[-0.9, 0.3, 0.5], [0.5, -0.5, -0.35]]) { m.push().move(x, rows * BR.H, z).rotY(a); brick(m, BR.L, BR.W, BR.H, clay(r(0, 1)), 'd'); m.pop(); }
}
// тем же именем штабель просит развалина (ruin_east.js): n кирпичей — семь рядов из двадцати четырёх
export const bricks = (m, n, seed) => pile(m, Math.max(2, Math.round(n / 3.5)), seed);
// бадья: низкая, кирпич в ней с верхом — два ряда крест-накрест на бортах и ещё один: смотрят на неё снизу, и за высоким бортом груза не видно. Тот же кирпич, что в штабеле; наверху, в открытом небе, он светлее, чем у стены
function tub(m, seed) {
  const r = dice(seed), K = 1.5, [L, W, H] = [BR.L * K, BR.W * K, BR.H * K], put = (x, y, z, a, light) => { m.push().move(x + r(-0.06, 0.06), y, z + r(-0.06, 0.06)).rotY(a + r(-0.07, 0.07)); brick(m, W, L, H, light ? { tone: 0.8, emis: 0.16 } : { tone: 0.3, emis: 0 }); m.pop(); };
  m.lathe([[1.55, 0], [2.1, 1.9], [1.95, 1.9], [0, 1.7]], 10, { smooth: true, ...POLE(0.38) }); m.lathe([[1.84, 0.95], [1.96, 1], [2.02, 1.35]], 10, { smooth: true, ...T(0.16) }); m.tube([[-2.1, 1.7, 0], [-2.3, 4.4, 0], [0, 6.1, 0], [2.3, 4.4, 0], [2.1, 1.7, 0]], 0.13, 4, T(0.2));
  for (let i = 0; i < 3; i++) { put((i - 1) * (W + 0.03), 1.9, 0, 0, (i + seed) % 3); put(0, 1.9 + H, (i - 1) * (W + 0.03), Math.PI / 2, (i + seed) % 3 !== 1); } put(0.3, 1.9 + 2 * H, -0.2, 0.5, true);
}
// стойка — без штриха: продольный штрих на тонком — ещё по три линии на каждую, и все бегут
function post(m, g, x, z, tone) { const s = sway(x, 9), { TOP } = SCAF; m.tube([[x, g(x, z) - 1.2, z], [x + s * 0.5 + sway(x, 0), TOP * 0.5, z], [x + s, TOP + 4 * Math.abs(Math.sin(x + z)), z]], u => mix(0.64, 0.52, u), 6, { ...T(tone), cap: true }); }
const brace = (m, j) => { const { X, Y, Z1 } = SCAF, s = j % 2 ? 0 : 2; m.tube([[X[s], Y[j - 1] + 0.6, Z1 - 0.9], [X[s + 2], Y[j] - 0.3, Z1 - 0.9]], 0.34, 5, { ...T(0.24), cap: true }); };
export function buildScaffold(m, g) {
  const { X, Z0, Z1, Y } = SCAF, N = X.length, r = dice(33); for (const x of X) post(m, g, x, Z1, 0.22);
  // настилы: издали — по одной доске на ярус, снизу глухая тень; верхний — не до конца
  Y.forEach((y, j) => { const x0 = (j === 4 ? X[1] + 5 : X[0] - 3) + r(-0.8, 0.8), x1 = X[N - 1] + 2.6 + r(-0.8, 0.8), za = Z1 - 1.1, zb = Z0 + 0.5; m.box(x0, y - 0.3, za, x1, y + 0.62, zb, { ...T(0.5), skip: 'd' }); m.quad([x0, y - 0.3, za], [x1, y - 0.3, za], [x1, y - 0.3, zb], [x0, y - 0.3, zb], T(0.03, { id: m.id() })); });
  for (const j of [1, 2]) brace(m, j);                                                                                                                 // укос через два яруса: по нему леса и узнают
  // укосины с блоками, выше крыши; лежат на верхнем прогоне
  m.tube([[X[0] - 3, HOIST.Y + 1.2, Z1 + 0.4], [X[N - 1] + 3, HOIST.Y + 1.4, Z1 + 0.4]], 0.42, 5, { ...T(0.22), cap: true });
  for (const s of [-1, 1]) { const x = s * HOIST.X; m.tube([[x, HOIST.Y + 2, Z0 + 2], [x, HOIST.Y + 2.6, HOIST.Z - 2]], 0.55, 6, { ...T(0.3), cap: true }); pole(m, [x, HOIST.Y - 6, Z1 - 0.4], [x, HOIST.Y + 2, HOIST.Z], 0.36, 0.5); m.push().move(x, HOIST.Y, HOIST.Z); m.tube([[-0.45, 0, 0], [0.45, 0, 0]], 1.5, 10, { ...T(0.3), cap: true }); m.box(-0.7, -0.2, -0.3, 0.7, 2.4, 0.3, T(0.16)); m.pop(); }
  // верёвка между блоками — по верху, провисла
  m.tube(Array.from({ length: 13 }, (_, k) => { const f = k / 12; return [mix(-HOIST.X + 0.3, HOIST.X - 0.3, f), HOIST.Y + 1.5 - 4 * Math.sin(Math.PI * f), HOIST.Z]; }), 0.17, 3, T(0.6));
  // внизу: два штабеля — откуда берут и куда кладут
  for (const x of [-33.2, 33.2]) { m.push().move(x, g(x, -60) - 0.2, -60).rotY(x > 0 ? 0.1 : -0.08).scale(1.5); pile(m, 7, x > 0 ? 3 : 4); m.pop(); }
}
// вблизи: чем леса связаны и чем по ним ходят — внутренний ряд стоек, прогоны, поперечины, поручни, укосы, стремянки; швы настила; корыто с раствором, отвес с верхнего яруса
export function nearScaffold(m, g) {
  const { X, Z0, Z1, Y } = SCAF, N = X.length, r = dice(34); for (const x of X) post(m, g, x, Z0, 0.1);
  Y.forEach((y, j) => { for (const z of [Z0, Z1]) pole(m, [X[0] - 3.4, y - 0.9, z - 0.6], [X[N - 1] + 3.4, y - 0.9 + r(-0.3, 0.3), z - 0.6], 0.42, 0.44); for (const x of X) pole(m, [x + 0.5, y - 0.6, Z0 + 1.2], [x + 0.5, y - 0.6, Z1 - 2.2], 0.36, 0.4);
    { const o = T(0.06, { id: m.id() }), x0 = j === 4 ? X[1] + 5.4 : X[0] - 2, x1 = X[N - 1] + 2; for (const z of [-50, -52.9]) { m.quad([x0, y - 0.32, z - 0.1], [x1, y - 0.32, z - 0.1], [x1, y - 0.32, z + 0.1], [x0, y - 0.32, z + 0.1], o); m.quad([x0, y + 0.64, z + 0.1], [x1, y + 0.64, z + 0.1], [x1, y + 0.64, z - 0.1], [x0, y + 0.64, z - 0.1], o); } for (let i = j === 4 ? 2 : 1; i < N - 1; i++) { const x = X[i] + r(-2, 2); m.box(x - 0.1, y - 0.33, Z1 - 1.14, x + 0.1, y + 0.65, Z1 - 1, o); } }
    if (j > 2) brace(m, j); if (j < 4) pole(m, [X[0], y + 7, Z1 - 0.5], [X[N - 1], y + 7, Z1 - 0.5], 0.3, 0.5, 4); });      // у верхнего поручнем — прогон
  // лестницы — с настила на настил, в шахматном порядке
  for (let j = 0; j < 5; j++) { const x = j % 2 ? 9 : -9, y0 = j ? Y[j - 1] + 0.5 : g(x, -51) - 0.3, y1 = Y[j] + 3, z0 = -50, z1 = -52.6; for (const s of [-1, 1]) m.tube([[x + s * 1.2, y0, z0], [x + s * 1.2, y1, z1]], 0.22, 4, { ...POLE(0.56), cap: true }); for (let k = 1; k < 9; k++) { const f = k / 9; m.tube([[x - 1.2, mix(y0, y1, f), mix(z0, z1, f)], [x + 1.2, mix(y0, y1, f), mix(z0, z1, f)]], 0.16, 3, POLE(0.66)); } }
  m.push().move(-15, g(-15, -59), -59).rotY(0.3); m.taper(-2.6, -1.5, 2.6, 1.5, 0, -3.2, -2.1, 3.2, 2.1, 1.7, { ...POLE(0.4), skip: 'u' }); m.quad([-2.9, 1.3, 1.8], [2.9, 1.3, 1.8], [2.9, 1.3, -1.8], [-2.9, 1.3, -1.8], T(0.66)); m.tube([[0.4, 1.4, 0.2], [2, 3.8, 1]], 0.16, 4, POLE(0.6)); m.pop();
  m.tube([[6.4, 86, Z1 - 1.2], [6.4, 22, Z1 - 1.2]], 0.08, 3, T(0.7)); m.push().move(6.4, 19.6, Z1 - 1.2).lathe([[0, 0], [0.55, 1], [0.5, 2.1], [0.16, 2.6]], 7, { smooth: true, ...T(0.2) }).pop();
}
// ── ЖИВОЕ ── бадьи: a — высота левой (0 внизу, 1 наверху), правая — наоборот
export const bucketsAt = t => 0.5 + 0.028 * Math.sin(t * TAU / HOIST.T) + 0.006 * Math.sin(t * 1.9);      // грузы равны: одна перетянет, другая отыграет, а издали всё вровень
const SQUEAK = [0.7, b => b.hit(0.5, [[870, 0.4, 0.09], [1310, 0.3, 0.06], [2020, 0.15, 0.04]], 9).hit(0.35, [[900, 0.4, 0.08], [1360, 0.3, 0.06]], 9, 0.33)];
export function liveScaffold(m, tk, E, g, mem) {
  const d = Math.hypot(E.x ?? 0, (E.z ?? 0) - HOIST.Z); if (!E.rest && (d > 420 || (E.z !== undefined && E.z > 30))) return;      // rest — съевшему хлеб дом собирают один раз и на все стороны (main.js restE)
  const t = Math.max(0, tk) / 60, a = bucketsAt(t), w = E.wind || 0;
  for (const s of [-1, 1]) { const f = s < 0 ? a : 1 - a, lo = g(s * HOIST.X, HOIST.Z) + HOIST.LOW, y = mix(lo, HOIST.HIGH, f), len = HOIST.Y - y, sw = (0.012 + 0.03 * w) * Math.sin(t * 1.1 + s) * Math.min(1, f * 6), x = s * (HOIST.X + 1.3) + Math.sin(sw) * len, z = HOIST.Z + Math.cos(t * 0.9 + s * 2) * sw * 12; m.tube([[s * (HOIST.X + 1.3), HOIST.Y, HOIST.Z], [x, y + 6, z]], 0.15, 3, T(0.62));
    m.push().move(x, y, z).rotY(t * 0.13 * s + s).rotZ(sw * 2); tub(m, s > 0 ? 11 : 12); m.pop(); }
  const n = Math.floor((t / HOIST.T + 0.25) * 2); if (mem.n !== undefined && n !== mem.n && d < 190 && !E.seam && !E.paper) sound(E, 'вавилон: блок', SQUEAK, n % 2 ? -HOIST.X : HOIST.X, HOIST.Z, { R: 260, lv: 0.022, rate: 0.92 + 0.14 * roll(n * 7, 5) }); mem.n = n;      // на повороте, раз в семнадцать секунд
}
liveScaffold.top = true;      // висят: держатся верхом — на блоках — и уходят с ними
