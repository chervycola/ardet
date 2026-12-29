// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Очки сторожа (север 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Веморк под Рьюканом, ночь на 28 февраля 1943: девять норвежцев пришли на лыжах взорвать баки с тяжёлой водой. Заряды уже стояли, когда ночной сторож Йохансен попросил
//   найти его очки: в войну новых не достать. Искали; нашли футляр, он был пуст; потом нашлись и очки. Взрыв вышел глухой, тише ожидаемого; в ту ночь никто не погиб.
//   Здесь шнур догорел до самого порога и ждёт. На снегу видно, где искали: след идёт вдоль дороги и поворачивает назад, не дойдя десяти шагов. Дошёл странник — за спиной глухо
//   ударило. Вернулся: огонька нет, порог мокрый, снег с карниза осыпался, лыж нет — ушли; след теперь доходит до ямки от очков, а футляр на столе закрыт.
//   Людей нет. О пароме, что утонул через год, вещь не напоминает ничем: рядом с ней шутить нельзя.
// Оси: +x — восток, +z — юг: дверь смотрит на идущего из городка; ноль — порог.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, smooth, cl, mix, sound, hit } from './roadkit.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 }, TAU = Math.PI * 2;
// W — полуширина бетона, H — его верх, DW, DH — проём, DEEP — насколько дверь утоплена; AT — где на свете; EYES — где лежат очки: на гребне дороги, видно от двери
export const GL = { AT: [12616, 3515.5], W: 22, H: 32, DW: 9.5, DH: 26, DEEP: 4.5, EYES: [-79.5, -97], NEAR: 16, WAIT: 0.6, R: 420 };
const snow = g => ({ tone: g.tone ?? 0.9, code: C.GROUND, emis: 0, id: 0 }), MARK = { tone: 0.2, code: C.GROUND, emis: 0, id: 0 };

// ── портал ── бетон, стальная дверь, крылья подпорной стены; за ним — снег, насыпанный по самый верх
const heap = (x, z) => { const du = Math.max(0, Math.abs(x) - GL.W + 1), dv = Math.max(0, -z - 24), d = Math.hypot(du, dv); return GL.H + 1.6 - 1.02 * d - 1.2 * (1 - Math.exp(-d / 6)); };
// крыло стены: k-й столбик — [x, z, верх, земля]; верх идёт вниз вместе со снегом, пока не уйдёт в склон
const WING = 3, wing = (s, g) => { const y = g(0, 0), P = []; for (let k = 0; k <= 8; k++) { const x = s * (GL.W + k * WING), z = -k * WING * (s < 0 ? 0.75 : 0.12); P.push([x, z, y + Math.min(GL.H - 5, heap(x, 0) + 1.2), g(x, z)]); if (P[k][2] < P[k][3]) break; } return P; };
// снег за стеной: столбцы сетки стоят на столбиках крыльев, и край его лежит на их верхе — крыло заходит под снег. К настоящему склону он примыкает плавно (намело), а не режет его,
// и под землю уходит только последней клеткой
function hillside(m, g) {
  const y = g(0, 0), o = snow(g), COL = [], N = 20, BACK = -62, SOFT = 4, w = [wing(-1, g), wing(1, g)]; for (let k = 11; k > 0; k--) COL.push(-GL.W - k * WING); for (let x = -GL.W; x <= GL.W; x += 4) COL.push(x); for (let k = 1; k <= 13; k++) COL.push(GL.W + k * WING);
  const grid = COL.map(x => { const P = w[x < 0 ? 0 : 1], k = Math.round((Math.abs(x) - GL.W) / WING), on = k >= 0 && k < P.length ? P[k] : null, z0 = k < 0 ? 0 : (P[Math.min(k, P.length - 1)])[1] - 0.9;
    return Array.from({ length: N + 1 }, (_, j) => { const z = mix(z0, BACK, j / N), t = g(x, z), h = y + heap(x, z) + 0.5 * (roll(x, Math.round(z)) - 0.5) * cl((y + heap(x, z) - t) / 8), d = h - t; let Y = Math.max(h, t) + (Math.abs(d) < SOFT ? (SOFT - Math.abs(d)) ** 2 / (4 * SOFT) : 0); if (on && j < 3) Y = Math.max(t + 0.2, j ? cl(Y, on[2] + 0.3 - 0.5 * j, on[2] + 0.3 + j * 3) : on[2] + 0.3); return { x, z, Y: Y + 0.15, t, d, wall: j === 0 && (k < 0 || on) }; }); });
  const cell = (i, j) => [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]], keep = COL.slice(1).map((_, i) => Array.from({ length: N }, (_, j) => cell(i, j).some(q => q.d > -SOFT)));
  const full = (i, j) => [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].every(([a, b]) => (b < 0 ? grid[i][j].wall : keep[a] && keep[a][b])); grid.forEach((R, i) => R.forEach((q, j) => { if (!full(i, j) && !q.wall) q.Y = q.t - 0.5; }));
  // гребень земли местами острее клетки и выходит сквозь снег узкой прорезью — на теневом боку она белеет. Грань щупаем частой сеткой и поднимаем её углы над ним; край на стене и край под землёй
  // стоят. Где гребень торчит выше BARE, он и есть склон — там снег его не прячет
  const F = 8, BARE = 1.2, over = (c, f) => { let top = 0; for (let a = 0; a <= F; a++) for (let b = 0; b <= F - a; b++) { const w = [a / F, b / F, 1 - (a + b) / F], at = k => c[0].q[k] * w[0] + c[1].q[k] * w[1] + c[2].q[k] * w[2], e = g(at('x'), at('z')) + 0.25 - at('Y'); if (e > 0) { top = Math.max(top, e); if (f) f(w, e); } } return top; };
  const T = []; keep.forEach((K, i) => K.forEach((on, j) => { const Q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => ({ q: grid[a][b], up: grid[a][b].wall ? 0 : 1, in: full(a, b) })); if (on && Q.every(c => c.in) && Q.some(c => c.q.Y - c.q.t < 7)) for (const c of [[Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]]) { const e = over(c); if (e > 0.12 && e < BARE) T.push(c); } }));
  for (let pass = 0, worst = 1; pass < 8 && worst > 0.03; pass++) { worst = 0; for (const c of T) worst = Math.max(worst, over(c, (w, e) => { const n = c.reduce((v, q, i) => v + q.up * w[i] * w[i], 0); if (n > 0.02) c.forEach((q, i) => { q.q.Y += e * q.up * w[i] / n; }); })); }
  keep.forEach((K, i) => K.forEach((on, j) => { if (on) m.quad(...cell(i, j).map(q => [q.x, q.Y, q.z]), o); }));
}
function portal(m, g) {
  const { W, H, DW, DH, DEEP } = GL, y = g(0, 0), LT = 0.16, con = T(0.5, { emis: LT }), dn = -9;
  m.push().move(0, y, 0);
  // лоб: рама вокруг проёма, над ней карниз, под ним — след опалубки
  m.quad([-W, dn, 0], [-DW, dn, 0], [-DW, H - 4, 0], [-W, H - 4, 0], con); m.quad([DW, dn, 0], [W, dn, 0], [W, H - 4, 0], [DW, H - 4, 0], con); m.quad([-DW, DH, 0], [DW, DH, 0], [DW, H - 4, 0], [-DW, H - 4, 0], con);
  m.box(-W - 1.5, H - 4, -6, W + 1.5, H, 2.6, T(0.56, { emis: LT })); m.box(-W, dn, -26, W, H - 4, -0.02, { ...T(0.46), skip: 'fd' });
  // проём
  const d = T(0.3); m.quad([-DW, 0, 0], [-DW, 0, -DEEP], [-DW, DH, -DEEP], [-DW, DH, 0], d); m.quad([DW, 0, -DEEP], [DW, 0, 0], [DW, DH, 0], [DW, DH, -DEEP], d); m.quad([-DW, DH, -DEEP], [DW, DH, -DEEP], [DW, DH, 0], [-DW, DH, 0], d);
  m.box(-DW - 2, dn, -DEEP, DW + 2, 0, 2.2, T(0.44, { emis: 0.1 }));                                      // порог
  // дверь: лист в раме, накладные полосы, заклёпки, рычаг; под листом щель
  const z = -DEEP, st = T(0.1), rib = T(0.2); m.quad([-DW, 0, z - 0.3], [DW, 0, z - 0.3], [DW, DH, z - 0.3], [-DW, DH, z - 0.3], NIGHT); m.box(-DW + 0.7, 0.8, z - 0.3, DW - 0.7, DH - 0.7, z + 0.5, st);
  for (const yy of [4, 12.7, 21.4]) m.box(-DW + 0.7, yy - 1, z + 0.5, DW - 0.7, yy + 1, z + 0.95, rib); { const id = m.id(); for (const yy of [4, 12.7, 21.4]) for (let k = 0; k < 6; k++) { const x = -DW + 2.2 + k * (DW * 2 - 4.4) / 5; m.box(x - 0.32, yy - 0.32, z + 0.95, x + 0.32, yy + 0.32, z + 1.25, { ...BONE, id }); } }
  for (const yy of [4, 21.4]) m.push().move(-DW + 0.7, yy, z + 0.9).lathe([[0.9, -1.7], [0.9, 1.7]], 8, { smooth: true, cap: 'u', ...T(0.36) }).pop();
  m.tube([[DW - 3.4, 14.8, z + 0.9], [DW - 3.4, 14.8, z + 2.4], [DW - 7.6, 15.6, z + 2.5]], 0.5, 6, { ...T(0.62), cap: true });
  // лампа в сетке над дверью: война, не горит
  m.push().move(0, DH + 1.6, 1.2).lathe([[0, -2.0], [1.0, -1.7], [1.35, -0.6], [1.2, 0.3]], 8, T(0.24)).pop(); m.box(-1.6, DH + 1.7, 0, 1.6, DH + 2.6, 2.6, T(0.2));
  m.pop();
  for (const s of [-1, 1]) { const P = wing(s, g);
    const f = T(0.42, { id: m.id(), emis: 0.1 }), u = T(0.6, { id: m.id() }); for (let k = 0; k < P.length - 1; k++) { const [x0, z0, t0, b0] = P[k], [x1, z1, t1, b1] = P[k + 1], q = [[x0, b0 - 4, z0], [x1, b1 - 4, z1], [x1, t1, z1], [x0, t0, z0]], w = [[x0, t0, z0], [x1, t1, z1], [x1, t1, z1 - 1.8], [x0, t0, z0 - 1.8]]; s > 0 ? m.quad(...q, f).quad(...w, u) : m.quad(q[1], q[0], q[3], q[2], f).quad(w[1], w[0], w[3], w[2], u); } }
}
export function buildDoor(m, g) { hillside(m, g); portal(m, g); return m; }

// ── искали ── стол, ящики, пальто на крюке, бумаги на снегу
const TB = { x: 32, z: 15, a: -0.32, h: 11.6, hx: 11, hz: 6 };                              // стол
const onTable = (m, g, f) => { m.push().move(TB.x, Math.max(g(TB.x, TB.z), g(TB.x - 9, TB.z) - 0.5), TB.z).rotY(TB.a); f(); m.pop(); };
function table(m) {
  const { h, hx, hz } = TB, w = T(0.5), leg = T(0.3); m.box(-hx, h - 1, -hz, hx, h, hz, T(0.72)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * (hx - 1.2) - 0.7, -5, sz * (hz - 1.1) - 0.7, sx * (hx - 1.2) + 0.7, h - 1, sz * (hz - 1.1) + 0.7, { ...leg, skip: 'du' });
  m.box(-hx + 0.8, h - 4.2, -hz + 0.8, hx - 0.8, h - 1, hz - 0.8, { ...w, skip: 'u' });
  const drawer = (x0, x1, pull, tip) => { m.push().move((x0 + x1) / 2, h - 4, hz - 1).rotX(tip); const a = (x1 - x0) / 2; m.box(-a, 0, pull - 0.6, a, 2.7, pull, T(0.6)); m.box(-a + 0.3, 0.2, -1, -a + 0.8, 2.2, pull - 0.6, w); m.box(a - 0.8, 0.2, -1, a - 0.3, 2.2, pull - 0.6, w); m.box(-a + 0.8, 0.2, -1, a - 0.8, 0.5, pull - 0.6, { ...NIGHT, id: m.id() }); m.box(-0.9, 1.1, pull, 0.9, 1.6, pull + 0.5, NIGHT); m.pop(); };
  m.quad([0.5, h - 4, hz - 0.75], [hx - 1.4, h - 4, hz - 0.75], [hx - 1.4, h - 1.2, hz - 0.75], [0.5, h - 1.2, hz - 0.75], NIGHT); m.quad([-hx + 1.4, h - 4, hz - 0.75], [-0.5, h - 4, hz - 0.75], [-0.5, h - 1.2, hz - 0.75], [-hx + 1.4, h - 1.2, hz - 0.75], NIGHT);
  drawer(0.6, hx - 1.5, 6.4, 0.17); drawer(-hx + 1.5, -0.6, 4, 0.05);
  // на столе: термос на боку, жестянка с откинутой крышкой, журнал корешком вверх, связка ключей
  m.push().move(-7, h + 1.25, -2.6).rotY(0.5).rotZ(Math.PI / 2); m.lathe([[1.25, -3], [1.25, 2.2], [0.8, 3], [0.8, 4]], 9, { smooth: true, cap: 'ud', ...T(0.28) }); m.pop();
  m.push().move(7, h, -2.2).rotY(-0.3); m.box(-2.6, 0, -1.7, 2.6, 1.7, 1.7, { ...T(0.4), skip: 'u' }); m.quad([-2.4, 0.9, 1.5], [2.4, 0.9, 1.5], [2.4, 0.9, -1.5], [-2.4, 0.9, -1.5], NIGHT); m.box(-2.6, 1.7, -2.1, 2.6, 5, -1.7, T(0.5)); m.pop();
  m.push().move(-1.5, h, -3.2).rotY(0.2); m.quad([-2.6, 0, 2], [2.6, 0, 2], [2.6, 2.3, 0], [-2.6, 2.3, 0], T(0.18)); m.quad([2.6, 0, -2], [-2.6, 0, -2], [-2.6, 2.3, 0], [2.6, 2.3, 0], T(0.18)); m.pop();
  { const id = m.id(); m.tube(Array.from({ length: 9 }, (_, k) => [4.6 + Math.cos(k / 8 * TAU) * 0.8, h + 0.15, 3 + Math.sin(k / 8 * TAU) * 0.8]), 0.13, 4, { ...NIGHT, id }); for (const a of [0.4, 1, 1.7]) m.box(4.6 + Math.cos(a) * 1.5 - 0.2, h, 3 + Math.sin(a) * 1.5 - 0.2, 4.6 + Math.cos(a) * 1.5 + 0.9, h + 0.22, 3 + Math.sin(a) * 1.5 + 0.2, { ...NIGHT, id }); }
}
// пальто: висит на крюке за ворот, полы врозь, оба кармана вывернуты белой подкладкой наружу
function coat(m) {
  const J = 9, K = 12, R = [], prof = [[0, 1.4, 1], [1.4, 4.3, 1.5], [3, 5.2, 1.8], [8, 4.6, 1.9], [12, 5.3, 2.3], [17, 6.4, 2.8], [19.6, 6.9, 3]]; for (let j = 0; j < prof.length; j++) { const [y, w, d] = prof[j]; R.push(Array.from({ length: K }, (_, k) => { const a = k / K * TAU, f = 1 + 0.1 * Math.sin(a * 5 + j) * (j / J); return [Math.sin(a) * w * f, -y + (j === prof.length - 1 ? 0.7 * Math.sin(a * 3) : 0), Math.cos(a) * d * f + 0.4]; })); }
  m.loft(R.reverse(), { ...T(0.12), cap: 'a' });
  for (const s of [-1, 1]) { m.tube([[s * 4, -1.7, 0.6], [s * 6.2, -6, 0.9], [s * 6.6, -12.2, 1.6]], u => 1.75 - 0.3 * u, 7, { ...T(0.12), cap: true }); m.push().move(s * 3.1, -11, 2.7).rotZ(s * 0.12); m.leaf([[0, 0.4, 0], [0, -0.6, 1.1], [s * 0.4, -3, 1.4], [s * 0.6, -4.6, 1]], u => 1.35 * (1 - 0.75 * u * u), [1, 0, 0], [0, 0, 1], { ...BONE, id: m.id() }); m.pop(); }
  const id = m.id(); for (const s of [-1, 1]) m.quad([s > 0 ? 0.1 : -2.4, -3.4, 2.35], [s > 0 ? 2.4 : -0.1, -3.4, 2.35], [s > 0 ? 1.6 : -0.3, -0.5, 1.6], [s > 0 ? 0.3 : -1.6, -0.5, 1.6], { ...T(0.34), id });   // лацканы
  for (let k = 0; k < 3; k++) m.box(-0.35, -6.4 - k * 3.4, 2.4 + k * 0.22, 0.35, -5.7 - k * 3.4, 2.9 + k * 0.22, { ...BONE, id });
}
function paper(m, g, x, z, a, w = 2.6, h = 3.6) { const p = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([u, v]) => { const X = x + u * Math.cos(a) + v * Math.sin(a), Z = z - u * Math.sin(a) + v * Math.cos(a); return [X, g(X, Z) + 0.35, Z]; }), id = m.id(); m.quad(...p, { ...BONE, id }); for (let k = 1; k < 5; k++) { const q = (u, v) => [0, 1, 2].map(i => mix(mix(p[3][i], p[2][i], u), mix(p[0][i], p[1][i], u), v) + (i === 1 ? 0.08 : 0)); m.quad(q(0.14, k * 0.19 + 0.05), q(0.86 - 0.3 * roll(k, x), k * 0.19 + 0.05), q(0.86 - 0.3 * roll(k, x), k * 0.19 - 0.01), q(0.14, k * 0.19 - 0.01), { ...NIGHT, id: 0 }); } }

// ── следы ── подошва за подошвой вдоль ломаной
const PRINT = [[-0.55, 1.5], [0.55, 1.5], [0.75, 0.3], [0.65, -1.3], [0, -1.7], [-0.65, -1.3], [-0.75, 0.3]];
function prints(m, g, P, seed, from = 0, step = 7) {
  let left = from, n = 0; for (let k = 0; k < P.length - 1; k++) { const [x0, z0] = P[k], [x1, z1] = P[k + 1], L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L; while (left <= L) { const s = n++ % 2 ? 1.5 : -1.5, w = (roll(n, seed) - 0.5) * 0.8, cx = x0 + dx * left - dz * (s + w), cz = z0 + dz * left + dx * (s + w); m.poly(PRINT.map(([u, v]) => { const x = cx - dz * u + dx * -v, z = cz + dx * u + dz * -v; return [x, g(x, z) + 0.4, z]; }), MARK); left += step * (0.85 + 0.3 * roll(n, seed + 4)); } left -= L; }
}
// где ходили: от двери к столу и вокруг, к дороге и вдоль неё; у поворота назад потоптались
export const TRAIL = [[8, 26], [-6, 24], [-22, 14], [-39, -7], [-57, -28], [-67, -50], [-72, -68], [-69, -76]], HOME = [[-69, -76], [-64, -66], [-59, -46], [-50, -26], [-34, -4], [-16, 15], [2, 21], [18, 24]], LAST = [[-69, -76], [-73, -84], [-78, -91]];
const LOOPS = [[[4, 6], [14, 13], [19, 21], [30, 27], [42, 24], [44, 16]], [[20, 24], [10, 30], [4, 40]], [[-4, 7], [-13, 15], [-19, 11], [-12, 5]], [[24, 6], [28, 3], [20, 4], [12, 5]]];
export function buildSearch(m, g, o = {}) {
  onTable(m, g, () => table(m));
  m.push().move(15.8, g(0, 0) + 24.5, 0.9); m.box(-0.35, -0.2, -0.9, 0.35, 0.5, 1.6, NIGHT); m.move(0, -0.4, 0.5); coat(m); m.pop();
  { const x = 46, z = 25; m.push().move(x, g(x, z) + 2.6, z).rotY(0.9).rotX(-Math.PI / 2 + 0.12); const w = T(0.32); m.box(-3.6, 0, -3.4, 3.6, 0.9, 3.4, T(0.56)); for (const sx of [-1, 1]) { m.box(sx * 3 - 0.5, -8, -3.2, sx * 3 + 0.5, 0, -2.2, w); m.box(sx * 3 - 0.5, -8, 2.2, sx * 3 + 0.5, 0, 3.2, w); m.box(sx * 3 - 0.5, 0.9, -3.2, sx * 3 + 0.5, 10, -2.2, w); } for (const y of [5, 8.4]) m.box(-3, y, -3, 3, y + 1.6, -2.4, w); m.pop(); }   // стул опрокинут
  for (const [x, z, a] of [[21, 26, 0.4], [24, 31, 1.9], [38, 30, 2.6], [15, 21, 0.9], [29, 34, 3.4], [9, 33, 2.2]]) paper(m, g, x, z, a);
  { const x = 19, z = 34, y = g(x, z); m.push().move(x, y + 1.4, z).rotY(0.8).rotX(Math.PI + 0.24); m.box(-3.8, -1.4, -3, 3.8, 1.3, 3, { ...T(0.56), skip: 'u' }); m.pop(); }                                                          // третий ящик — вверх дном
  LOOPS.forEach((P, i) => prints(m, g, P, i + 11, 1, 5.6)); prints(m, g, TRAIL, 3); prints(m, g, HOME, 5, 3);
  return m;
}
// ── шнур ── сгоревшая часть — чёрная дорожка в снегу; от огонька до щели под дверью — ещё целый
export const CORD = [[3, 39], [10, 33], [9, 26], [1, 22], [-5, 17], [-3, 11], [3, 7], [2.4, 3.2]];
function line(m, g, P, w, up, o) { for (let k = 0; k < P.length - 1; k++) { const [x0, z0] = P[k], [x1, z1] = P[k + 1], L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w, nz = (x1 - x0) / L * w; m.quad([x0 - nx, g(x0 - nx, z0 - nz) + up, z0 - nz], [x1 - nx, g(x1 - nx, z1 - nz) + up, z1 - nz], [x1 + nx, g(x1 + nx, z1 + nz) + up, z1 + nz], [x0 + nx, g(x0 + nx, z0 + nz) + up, z0 + nz], o); } }
const bend = (P, n = 5) => { const out = []; for (let k = 0; k < P.length - 1; k++) { const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; for (let i = 0; i < n; i++) { const t = i / n; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } out.push(P[P.length - 1]); return out; };
const TIP = CORD[CORD.length - 1];

// ── лыжи ── три пары стоят в снегу: пришли, ждут
const SKIS = [[-14.5, 9.5, 0.1], [-18.5, 12.2, -0.07], [-11, 13.4, 0.05]];
function skis(m, g) { for (const [i, [x, z, lean]] of SKIS.entries()) { m.push().move(x, g(x, z), z).rotY(0.5 - i * 0.5).rotZ(lean); for (const s of [-1, 1]) { m.push().rotZ(-s * 0.035); const id = m.id(), o = T(0.14, { id }), x0 = s * 1.15; m.box(x0 - 0.75, -2, -0.2, x0 + 0.75, 27, 0.3, { ...o, skip: 'du' }); const P = [[27, 0, 0.75], [29, 0.5, 0.7], [30.8, 1.5, 0.5], [32, 2.8, 0.12]]; for (let k = 0; k < 3; k++) { const [y0, q0, w0] = P[k], [y1, q1, w1] = P[k + 1]; m.quad([x0 - w0, y0, q0 + 0.3], [x0 + w0, y0, q0 + 0.3], [x0 + w1, y1, q1 + 0.3], [x0 - w1, y1, q1 + 0.3], o); m.quad([x0 + w0, y0, q0 - 0.2], [x0 - w0, y0, q0 - 0.2], [x0 - w1, y1, q1 - 0.2], [x0 + w1, y1, q1 - 0.2], o); } m.box(x0 - 0.95, 11.5, 0.3, x0 + 0.95, 14.5, 1.1, BONE); m.pop(); }
  const px = 3.4; m.tube([[px, -2, 0.6], [px - 1, 22, 0.2]], 0.28, 5, { ...T(0.4), cap: true }); m.push().move(px - 0.1, 2.2, 0.6); m.lathe([[1.7, -0.12], [1.7, 0.12]], 10, { cap: 'ud', ...T(0.2) }); m.pop(); m.pop(); } }
// ушли: лыжня через дорогу и вверх, в поле
const AWAY = [[-13, 12], [-10, 22], [-14, 34], [-30, 46], [-54, 52], [-84, 50], [-120, 40], [-160, 36]];
function tracks(m, g) { const P = bend(AWAY, 4); for (const [i, o] of [-7, 0, 6].entries()) for (const s of [-1, 1]) line(m, g, P.map(([x, z], k) => { const q = P[Math.min(P.length - 1, k + 1)], b = P[Math.max(0, k - 1)], L = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, w = o * (0.25 + 0.75 * cl(k / 9)) + s * 1.15 + Math.sin(k * 0.8 + i * 2) * 0.5; return [x - (q[1] - b[1]) / L * w, z + (q[0] - b[0]) / L * w]; }), 0.3, 0.45, MARK); }

// ── снег на карнизе и он же внизу ──
function cap(m, g, fall) {
  const y = g(0, 0) + GL.H, o = { ...snow(g), id: m.id() }, W = GL.W + 1.5, n = 12, top = k => 3 + 1.4 * Math.sin(k * 0.9) + roll(k, 3), lip = k => 3.6 + 1.3 * roll(k, 8);
  for (let k = 0; k < n; k++) { if (fall && k > 1 && k < 11) continue; const x0 = -W + 2 * W * k / n, x1 = -W + 2 * W * (k + 1) / n, a = [lip(k), lip(k + 1)], t = [top(k), top(k + 1)].map((v, i) => (fall ? v * ((k < 2 ? 1 - i : i) ? 0.75 : 0.15) : v)), edge = k === 0 ? 0.4 : 1, end = k === n - 1 ? 0.4 : 1;
    m.quad([x0, y - 1.1 * edge, a[0]], [x1, y - 1.1 * end, a[1]], [x1, y + t[1] * end * 0.7, a[1] * 0.8], [x0, y + t[0] * edge * 0.7, a[0] * 0.8], o); m.quad([x0, y + t[0] * edge * 0.7, a[0] * 0.8], [x1, y + t[1] * end * 0.7, a[1] * 0.8], [x1, y + t[1] * end, -6], [x0, y + t[0] * edge, -6], o); m.quad([x1, y - 1, -6], [x0, y - 1, -6], [x0, y + t[0] * edge, -6], [x1, y + t[1] * end, -6], o); }
  if (fall) for (const [x, z, r, h] of [[-12, 5, 5.5, 4], [-5, 7.5, 3.4, 2.2], [9, 6.5, 4.6, 3], [14, 9, 3, 1.8], [-16, 9, 3, 2]]) { const yy = g(x, z); m.push().move(x, yy - 0.8, z).lathe([[r, 0], [r * 0.8, h * 0.55], [r * 0.42, h * 0.9], [0, h]], 7, { ...o, id: m.id(), ph: x }).pop(); }
}
// ── очки ── круглые, в стальной оправе: днём чёрные на снегу, ночью сталь ловит луну; одна дужка ушла в снег. k — блик 0…1
function specs(m, g, k, night) {
  const [x, z] = GL.EYES; m.push().move(x, g(x, z) + 1.05, z).rotY(0.12).rotZ(0.1).rotX(-0.22); const id = m.id(), rim = night ? { ...BONE, id } : { ...NIGHT, id }, gl = k > 0.35 ? { ...BONE, id } : { ...NIGHT, id: m.id() }, n = 14, R = 1.12, c = 1.45;
  for (const s of [-1, 1]) { const P = Array.from({ length: n }, (_, i) => [s * c + Math.cos(i / n * TAU) * R, Math.sin(i / n * TAU) * R, 0]); m.poly(P.map(p => [p[0], p[1], 0.03]), gl).poly(P.map(p => [p[0], p[1], -0.03]).reverse(), gl); m.tube([...P, P[0]], 0.16, 5, rim); m.poly([[s * c - 0.7, 0.35, 0.06], [s * c - 0.45, 0.7, 0.06], [s * c - 0.05, 0.85, 0.06], [s * c - 0.42, 0.5, 0.06]], BONE); m.tube([[s * (c + R), 0.3, 0], [s * (c + R + 0.15), 0.3, -2.2], [s * (c + R - 0.1), s > 0 ? -1.6 : -0.3, -4.2]], 0.13, 4, rim); }
  m.tube([[-0.34, 0.2, 0], [0, 0.48, 0.1], [0.34, 0.2, 0]], 0.14, 4, rim);
  if (k > 0.35) { const L = 1 + 3.2 * k, w = 0.12; for (const s of [-1, 1]) for (const a of [0, 1, 2, 3]) { m.push().move(s * c, 0, 0.12).rotZ(a * Math.PI / 2 + 0.3); m.tri([0, -w, 0], [L, 0, 0], [0, w, 0], { ...BONE, id }).tri([0, w, -0.2], [L, 0, -0.2], [0, -w, -0.2], { ...BONE, id }); m.pop(); } }
  m.pop();
}
// подняли: в снегу два круглых следа и перемычка
function dents(m, g) { const [x, z] = GL.EYES, o = MARK, P = (u, v) => [x + u, g(x + u, z + v) + 0.4, z + v]; for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, q = (r, t) => P(s * 1.5 + Math.cos(t) * r, -Math.sin(t) * r); m.quad(q(0.75, a), q(1.25, a), q(1.25, b), q(0.75, b), o); } } m.quad(P(-0.35, 0.18), P(0.35, 0.18), P(0.35, -0.18), P(-0.35, -0.18), o); }
// ── футляр ── раскрыт и пуст — или закрыт
function caseOf(m, g, shut) {
  onTable(m, g, () => { m.move(1.4, TB.h, 3.1).rotY(shut ? 0.02 : 0.3); const id = m.id(), o = T(0.06, { id }), L = 3.1, half = (up, y0, lid) => { const n = 7, R = (w, h) => Array.from({ length: n }, (_, k) => { const a = Math.PI * k / (n - 1); return [Math.cos(a) * w, up * Math.sin(a) * h]; }), A = R(1.45, 1.15), S = [[-L, 0.35], [-L + 0.7, 0.9], [-L + 1.6, 1], [L - 1.6, 1], [L - 0.7, 0.9], [L, 0.35]];
    m.loft(S.map(([x, s]) => A.map(([z, y]) => [x, y0 + y * s, (lid ? 0 : 0) + z * s])).map(r => (up > 0 ? r : r.slice().reverse())), { ...o, open: true }); };
    if (shut) { half(1, 1.05); m.push().move(0, 1.05, 0); half(-1, 0); m.pop(); m.box(-0.4, 0.75, 1.35, 0.4, 1.35, 1.6, BONE); return; }
    m.push().move(0, 1.1, 0); half(-1, 0); const rim = (up) => { m.poly([[-L + 0.35, 0.03, 0.5], [-L + 1.2, 0.03, 1.15], [L - 1.2, 0.03, 1.15], [L - 0.35, 0.03, 0.5], [L - 0.35, 0.03, -0.5], [L - 1.2, 0.03, -1.15], [-L + 1.2, 0.03, -1.15], [-L + 0.35, 0.03, -0.5]].map(p => (up ? [p[0], -p[1], -p[2]] : p)), { ...BONE, id: m.id() }); m.poly([[-L + 1, 0.06, 0.25], [-L + 1.7, 0.06, 0.6], [L - 1.7, 0.06, 0.6], [L - 1, 0.06, 0.25], [L - 1, 0.06, -0.25], [L - 1.7, 0.06, -0.6], [-L + 1.7, 0.06, -0.6], [-L + 1, 0.06, -0.25]].map(p => (up ? [p[0], -p[1], -p[2]] : p)), T(0.4)); }; rim(false);
    m.move(0, 0.1, -1.45).rotX(-1.95).move(0, 0, 1.45); half(1, 0, true); rim(true); m.pop(); });
}
// ── мокрый порог ── натекло из-под двери и тянется вниз, к дороге
const WET = [[0, 1.5, 8.5], [-0.5, 5, 9.5], [1, 9, 7], [0, 13, 4], [-2, 18, 2.4], [-1.4, 24, 1.8], [-3.4, 30, 1.3], [-3, 35, 0.4]];
function wet(m, g) { const y0 = g(0, 0), o = { tone: 0.1, code: C.WATER, emis: 0, id: m.id() }, W = bend(WET.map(([x, z]) => [x, z]), 3), H = bend(WET.map(([, z, w]) => [w, z]), 3); for (let k = 0; k < W.length - 1; k++) { const q = (i, s) => { const r = Math.max(0.3, H[i][0]) * (0.82 + 0.36 * roll(i, s + 4)), x = W[i][0] + s * r, z = W[i][1]; return [x, (z < 2.3 ? Math.max(y0 + 0.03, g(x, z)) : g(x, z)) + 0.4, z]; }; m.quad(q(k, -1), q(k + 1, -1), q(k + 1, 1), q(k, 1), o); }
  m.quad([-GL.DW, y0 + 0.08, 2.1], [GL.DW, y0 + 0.08, 2.1], [GL.DW, y0 + 0.08, -GL.DEEP], [-GL.DW, y0 + 0.08, -GL.DEEP], o); }
// ── дым ── вытолкнуло из-под двери понизу клубом: его видно и от очков, поверх склона. Следом с четверть минуты тянет оттуда, где под дверь уходил шнур, — и тянет, как всякий дым: сперва
// ровно, тонкими лентами, что вьются друг около друга то плашмя, то ребром; выше карниза ленты срываются в клубы, клубы нагоняют друг друга и редеют. Иссякает — и клубов
// нет, лента доходит выше; под конец — нитка. Одним пятном: ни граней, ни контура
const PUFFS = 30, BURST = 11, LAST_S = 30, STEP = 0.24, CALM_H = 22, BANDS = [[1, 0, 0, 16.5, 6], [0.55, 2.4, 0.4, 12, 5], [0.42, 4.3, 1, 9.5, 5]];   // CALM_H — докуда дым идёт ровно; ленты: толщина, сдвиг волны, когда пошла и иссякла, граней
const drift = (c, s) => { const i = Math.floor(c); return mix(roll(i, s), roll(i + 1, s), smooth(c - i)); };                                       // гладкий жребий: соседние мерки сходятся
const gas = e => ({ tone: 0, code: C.GROUND, emis: e, id: 0 });
// где дым, вышедший t секунд назад: вперёд из-под двери и вверх; h — высота, вьётся волной, что едет вместе с ним
const rise = t => 6.5 * t * (1 - Math.exp(-t * 2.6)) + 0.2 * t * t, stem = (s, t, h, wx, ph) => { const k = smooth(h / 13); return [1.6 - 2.4 * smooth(h / 20) + wx * (t * 0.12) ** 2 + 2.7 * k * Math.sin(0.27 * h - 1.75 * s + ph) + 3.4 * smooth(h / 36) * Math.sin(0.1 * h - 0.65 * s + 1 + ph * 0.35), 0.4 + h, -3 + 7.8 * (1 - Math.exp(-t * 1.5)) + 1.2 * k * Math.sin(0.25 * h - 1.65 * s + 1.9 + ph)]; };
// клуб: ком с рваным краем
const lump = (m, x, y, z, r, i, prof, o) => m.loft(prof.map(([q, h], j) => Array.from({ length: 7 }, (_, k) => { const a = i + k / 7 * TAU, n = roll(k + j * 7, i + 31), e = r * q * (0.8 + 0.42 * n); return [x + Math.sin(a) * e, y + r * h * (0.88 + 0.28 * n), z + Math.cos(a) * e]; })), o);
const BIG = [[0.04, -0.86], [0.62, -0.66], [1, -0.05], [0.7, 0.6], [0.04, 0.86]], SMALL = [[0.04, -0.86], [0.9, -0.38], [0.94, 0.34], [0.04, 0.88]];
function smoke(m, g, s, E) {
  const y0 = g(0, 0), wx = (E.wx || 0.2) * 9;
  for (let i = 0; i < PUFFS; i++) {
    const burst = i < BURST, j = i - BURST, t = s - (burst ? 0.12 + i * 0.045 : 0.45 + j * 0.4), life = burst ? 9 + 2 * roll(i, 2) : 11 - j * 0.09; if (t <= 0 || t > life) continue;
    const u = t / life, push = 1 - Math.exp(-t * 2.6), h = rise(t), r = (burst ? 1 + 8.5 * Math.sqrt(u) : (1 - (j / 26) ** 2) * (0.75 + 0.5 * roll(i, 6)) * (1 + 6.5 * Math.sqrt(u)) * smooth((h - CALM_H) / 14)) * (1 - smooth((u - 0.6) / 0.4)); if (r < 0.2) continue;
    if (burst) lump(m, (roll(i, 3) - 0.5) * 2 * (7.5 + 7 * push) + wx * (t * 0.12) ** 2 + Math.sin(t * 0.8 + i * 1.7) * 1.6 * push, y0 + 0.6 + r * 0.6 + 8.5 * t * push * push + 0.28 * t * t, 1 + 15 * push * (0.5 + 0.7 * roll(i, 4)), r, i, BIG, gas(0.62 * (1 - 0.5 * u)));
    else { const [x, y, z] = stem(s, t, h, wx, 0), o = 0.35 * r; lump(m, x + (roll(i, 3) - 0.5) * 2 * o, y0 + y, z + (roll(i, 4) - 0.5) * 2 * o, r, i, SMALL, gas(0.62 * (1 - 0.5 * u))); } }
  BANDS.forEach((q, i) => band(m, y0, s, wx, q, i));
}
// лента собрана из мерок: каждая вышла из щели в свой миг b и дальше едет сама — с толщиной и разрывами, что ей достались
function band(m, y0, s, wx, [w, ph, b0, b1, K], i) {
  let P = []; const B = [], out = () => { const Q = P; P = []; if (Q.length > 2) m.sweep(Q.map(p => p.at), (u, a, j) => { const p = Q[j], c = Math.cos(a - p.turn), n = Math.sin(a - p.turn); return p.r * 0.4 / Math.hypot(0.4 * c, n) * (0.85 + 0.3 * roll(Math.round(a / TAU * K), p.n)); }, K, gas(0.7)); };
  for (let j = Math.max(0, Math.ceil((s - 8.4) / STEP)); j * STEP < Math.min(s, b1); j++) if (j * STEP >= b0) B.push([j * STEP, j]); if (s > b0 && s < b1) B.push([s, 0]);
  for (const [b, n] of B) {
    const t = s - b, h = rise(t), top = 34 + 26 * smooth((b - 4) / 6), age = b - b0; if (h > top * 1.25) { out(); continue; } const give = smooth(age / 0.4) * mix(1.6, 1, smooth((age - 1) / 2.5)) * (1 - 0.8 * smooth((age - 4) / (b1 - b0 - 4))) * (b > b1 - 0.4 ? 0.3 : 1);
    const r = w * (0.5 + 0.036 * h) * give * (0.72 + 0.56 * drift(b * 1.1, 70 + i)) * smooth((drift(b * 1.35, 60 + i) + 1.1 - 1.15 * h / top) * 4) * (1 - smooth((h / top - 0.85) / 0.4)); if (r < 0.06 && t > 0.1) { out(); continue; }
    const at = stem(s, t, h, wx, ph); at[1] += y0; P.push({ at, r: Math.max(0.1, r), turn: 0.17 * h - 1.2 * s + ph, n }); }
  out();
}
// ── огонёк ── сидит на конце шнура: язычок, искры, ниточка дыма. Стоит на месте: ждёт
function spark(m, g, tk, E) {
  const [x, z] = TIP, y = Math.max(g(x, z), g(0, 0)) + 0.8, f = Math.floor(tk / (E.calm ? 12 : 4)), id = m.id(); m.tube([[x, y - 0.2, z], [x - 0.5, y - 0.3, 1], [x - 0.8, y - 0.4, -GL.DEEP]], 0.32, 5, { ...T(0.85), cap: true });
  m.push().move(x, y, z); m.lathe([[0.3, -0.5], [0.95, 0.2], [0.6, 1.2], [0, 2.4 + 0.7 * roll(f, 1)]], 6, { ...FIRE, smooth: true, id }); for (let k = 0; k < (E.calm ? 4 : 8); k++) { const a = roll(f, k + 2) * TAU, e = 0.15 + 1.1 * roll(f, k + 12), r0 = 1.2 + 1.2 * roll(f, k + 22), r1 = r0 + 1 + 2.2 * roll(f, k + 32), P = r => [Math.cos(a) * Math.cos(e) * r, 0.4 + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r]; m.tube([P(r0), P(r1)], 0.13, 3, { ...FIRE, id }); } m.pop();
  for (let h = 3, k = 0; h < 30; k++) { const u = h / 30, at = q => [x + Math.sin(q * 0.3 - tk * 0.03) * 1.6 * q / 30 + (E.wx || 0) * 6 * (q / 30) ** 2, y + q, z + 0.5]; m.tube([at(h), at(h + 1.3), at(h + 2.6 - 1.2 * u)], 0.16, 3, { ...T(0.55), id: 0 }); h += 3.4 + 2.2 * u; }
}
// ── память ──
const KEY = 'ardet3d_glasses'; const was = () => { try { return localStorage.getItem(KEY) !== null; } catch (e) { return false; } }, keep = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится — подождут ещё раз */ } };
let found = false; const THUD = [2.2, b => b.hit(1, [[36, 1, 0.26], [58, 0.8, 0.18], [91, 0.4, 0.1], [150, 0.12, 0.05]], 11).hiss(0.1, 60, 320, 1.4, 0.05, 0.05, 2.2, 14)], FUSE = [0.8, b => b.hiss(1, 2400, 7600, 0.72, 0, 0.25, 0.9, 90).grit(0.22, 9, 2600, 7000, 0.5, 0.6)];
// видит ли странник точку: угол до неё от середины взгляда — с запасом на край кадра. taken — забраны ли уже: мир пересобрался у него на глазах — очки на месте
const FAR = 400, sees = (E, x, z) => { const dx = x - E.x, dz = z - E.z; return dx * (E.fx || 0) + dz * (E.fz || 0) > 0.2 * Math.hypot(dx, dz) * Math.hypot(E.fx || 0, E.fz || 0); }; let taken = true;
export function liveGlasses(m, tk, E, g, mem) {
  const t = tk / 60; if (mem.done === undefined) { mem.done = was(); mem.gone = mem.done && taken; mem.from = null; mem.at = null; } const [ex, ez] = GL.EYES, d = Math.hypot(E.x - ex, E.z - ez), D = Math.hypot(E.x, E.z);
  // дошёл — нашлись; удар чуть погодя: он успел их увидеть
  if (!mem.done && mem.at === null && d < GL.NEAR && !E.paper) mem.at = t;
  if (!mem.done && mem.at !== null && t - mem.at > GL.WAIT) { mem.done = true; mem.from = t; taken = false; keep(); sound(E, 'thud', THUD, 0, 0, { R: 460, lv: 0.42 }); }
  found = mem.done; const s = mem.from === null ? 1e9 : t - mem.from;
  if (mem.done && !mem.gone && (d > FAR || (d > 9 && !sees(E, ex, ez)))) { mem.gone = true; taken = true; }                                       // очки забирают, когда странник от них отвернулся, — на любой дальности: пятится и смотрит — лежат
  const kit = mem.kit || (mem.kit = {}), part = (k, f) => { let q = kit[k]; if (!q) { q = kit[k] = new Mesh(); f(q); } m.stamp(q); };
  if (!mem.done) { part('ждут', q => { line(q, g, bend(CORD), 0.55, 0.4, { ...NIGHT, id: 0 }); skis(q, g); cap(q, g, false); caseOf(q, g, false); }); spark(m, g, tk, E);
    if (D < 150 && !E.paper && !(t < mem.hiss)) { mem.hiss = t + 0.52; sound(E, 'fuse', FUSE, ...TIP, { R: 150, lv: 0.05, rate: 0.9 + 0.2 * roll(tk) }); } }
  else { if (s < 0.35) { part('снег', q => cap(q, g, false)); } else part('ушли', q => { line(q, g, bend(CORD), 0.55, 0.4, { ...NIGHT, id: 0 }); cap(q, g, true); wet(q, g); tracks(q, g); caseOf(q, g, true); }); if (s < LAST_S) smoke(m, g, s, E); }
  if (!mem.gone) { const a = Math.atan2(E.x - ex, E.z - ez), k = d < 700 ? Math.max(0, Math.sin(a * 21 + d * 0.085)) ** 14 : 0; specs(m, g, k, !!E.sky && (E.sky.night || E.sky.sun < 0.4)); } else part('ямка', q => { dents(q, g); prints(q, g, LAST, 9, 5); });
}
const SKI_FEET = SKIS.map(([x, z]) => [x, z, 2.2]), dark = p => (p < 0.42 ? 0.25 : p < 0.55 ? 0.25 + (p - 0.42) / 0.13 * 0.55 : p < 0.92 ? 0.8 : 0.8 - (p - 0.92) / 0.08 * 0.55);
// стена и крылья — на три-четыре единицы дальше бетона
const DOOR_FEET = [[-25, 25, -36, 3.6], [-37, -25, -36, -13], [25, 39, -36, 3], ...[1, 2, 3, 4, 5, 6].map(k => [-GL.W - k * WING, -k * WING * 0.75, 4])];
export const ROWS = [
  ['path_glasses', GL.AT, {}, buildSearch, 1, [0, 0], [[21, 43, 7, 22], [46, 24, 4.5], ...SKI_FEET], [-46, 58, -70, 44], { live: liveGlasses, lives: [], view: [120, 8], feetOn: i => i < 2 || !found, lamps: [{ x: TIP[0], y: 3.5, z: TIP[1] + 1.5, r: 46, k: 0.8, breath: 0.1, flicker: 0.35, ph: 0.3, dot: false, at: k => ({ x: TIP[0], y: 3.5, z: TIP[1] + 1.5, k }), stop: (p, hot) => (hot || found ? 0 : dark(p)) }] }],
  ['path_glasses_door', GL.AT, { stone: true, of: 'path_glasses' }, buildDoor, 1, [0, 0], DOOR_FEET, null, {}],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [KEY];
