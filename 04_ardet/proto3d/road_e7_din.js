// ═══════════════════════════════════════
// САД ЗА СТЕНОЙ · ШУМ (road_e7.js). Верёвка поперёк дороги, у щиколотки; за ней вдоль обочины на бечеве посуда — то, что было в доме. Задел — верёвка дёрнула бечеву, крайний
// таз качнулся и стукнул соседа, тот — следующего: волна уходит от странника вперёд, к гонгу. Обойти колышек — и тихо. От ветра не звенит: загонщик здесь он.
//   Чучела в поле — тоже тех дней; они единственные стоят смирно.
// Всё — в мерах сада: начало — корень дерева (road_e7_yard.js).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, cl, mix, smooth, hit, sound } from './roadkit.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };
// дорога мимо сада: через каждые тридцать единиц, первая точка — за пятьсот сорок до ближней
const ROAD = [[-518, -145], [-488.7, -138.7], [-458.9, -140.6], [-429.2, -144.9], [-399.7, -140.9], [-373.5, -126.4], [-350.2, -107.6], [-326.7, -88.9], [-301.2, -73.3], [-273.6, -61.3], [-246.6, -48.4], [-222.4, -30.8], [-200.7, -10], [-179.6, 11.3], [-156.9, 30.9], [-130.6, 45], [-101.4, 51.8], [-72.2, 58.4], [-45.3, 71.5], [-20.9, 89], [3.3, 106.8], [29.7, 120.8], [58.7, 128.4], [88, 134.7], [115.3, 146.9], [139.8, 164.2]], S0 = -540, STEP = 30;
export const roadAt = s => { const u = cl((s - S0) / STEP, 0, ROAD.length - 1.001), i = Math.floor(u), k = u - i; return [mix(ROAD[i][0], ROAD[i + 1][0], k), mix(ROAD[i][1], ROAD[i + 1][1], k)]; };
// куда идёт дорога у точки s, и точка в стороне от неё: off > 0 — правая рука идущего из городка
const dirAt = s => { const a = roadAt(s - 14), b = roadAt(s + 14), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
export const beside = (s, off) => { const [x, z] = roadAt(s), [dx, dz] = dirAt(s); return [x - dz * off, z + dx * off]; };

// ── РЯДЫ ── s — где верёвка, side — с какой руки ряд; посуда — от верёвки к саду
export const DIN = { H: 22.5, OFF: 20, GAP: 9.4, PEG: 15, ROPE: 3.3, STEP: 0.2, REST: 5, FAR: 700, NEAR: 100 };
const ROWS7 = [
  { s: -386, side: 1, L: ['basin', 'lid', 'kettle', 'basin', 'pot', 'lid', 'cauldron', 'gong'] },
  { s: -234, side: 1, L: ['lid', 'basin', 'pan', 'basin', 'kettle', 'cauldron', 'gong'] },
  { s: -82, side: 1, L: ['basin', 'pot', 'lid', 'basin', 'kettle', 'lid', 'cauldron', 'gong'] },
];
// ряд идёт за дорогой: шесты на обочине, посуда — на бечеве между ними; у каждой своё место, поворот и ход волны
export const ROWS_AT = ROWS7.map((q, i) => { const len = (q.L.length + 0.6) * DIN.GAP, n = Math.ceil(q.L.length / 2), posts = Array.from({ length: n + 1 }, (_, k) => beside(q.s + len * k / n, q.side * DIN.OFF)); return { ...q, i, len, posts, near: beside(q.s, q.side * DIN.PEG), far: beside(q.s, -q.side * DIN.PEG), mid: beside(q.s + len / 2, q.side * DIN.OFF), items: q.L.map((kind, k) => { const v = (k + 0.8) * DIN.GAP / len * n, j = Math.min(n - 1, Math.floor(v)), f = v - j, a = posts[j], b = posts[j + 1], ax = b[0] - a[0], az = b[1] - a[1]; return { kind, k, j, f, x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw: q.side < 0 ? Math.atan2(-az, ax) : Math.atan2(az, -ax) }; }) }; });
export const POST_FEET = ROWS_AT.flatMap(q => q.posts.map(([x, z]) => [+x.toFixed(1), +z.toFixed(1), 1.6]));
export const rowGlades = () => ROWS_AT.map(q => { const X = [...q.posts, q.near, q.far].map(p => p[0]), Z = [...q.posts, q.near, q.far].map(p => p[1]); return [Math.min(...X) - 9, Math.max(...X) + 9, Math.min(...Z) - 9, Math.max(...Z) + 9]; });

// ── ПОСУДА ── середина — в начале, лицом к +z, висит за верх (0, r)
const RAD = { basin: 4.3, lid: 3.7, kettle: 4, pot: 3.8, pan: 4.2, cauldron: 5, gong: 5.8 };
const disc = (m, r, z, n, o, back) => { const q = Array.from({ length: n }, (_, k) => [Math.sin(k / n * TAU) * r, Math.cos(k / n * TAU) * r, z]); m.poly(back ? q : q.reverse(), o); };
const band = (m, r0, z0, r1, z1, n, o, back) => { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, q = [[Math.sin(a) * r0, Math.cos(a) * r0, z0], [Math.sin(b) * r0, Math.cos(b) * r0, z0], [Math.sin(b) * r1, Math.cos(b) * r1, z1], [Math.sin(a) * r1, Math.cos(a) * r1, z1]]; m.quad(...(back ? q.reverse() : q), o); } };
const MAKE = {
  // таз: белая эмаль, тёмный кант, на дне цветок
  basin(m, n) { const id = m.id(), rim = m.id(); band(m, 4.3, 0.9, 2.9, -1.2, n, { ...BONE, id }); disc(m, 2.9, -1.2, n, { ...BONE, id }); band(m, 4.7, 0.95, 4.2, 0.95, n, { ...NIGHT, id: rim }); band(m, 4.7, 0.95, 3.1, -1.6, n, T(0.5), true); disc(m, 3.1, -1.6, n, T(0.42), true); if (n < 9) return; const f = m.id(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, P = (r, b) => [Math.sin(b) * r, Math.cos(b) * r, -1.05]; m.quad(P(0.5, a), P(1.35, a - 0.42), P(1.85, a), P(1.35, a + 0.42), { ...NIGHT, id: f }); m.quad(P(1.35, a + 0.42), P(1.85, a), P(1.35, a - 0.42), P(0.5, a), { ...NIGHT, id: f }); } },
  lid(m, n) { band(m, 3.7, 0, 1.2, 1.2, n, T(0.7)); disc(m, 1.2, 1.2, n, T(0.7)); band(m, 0.7, 1.2, 0.9, 2.4, 6, NIGHT); disc(m, 0.9, 2.4, 6, NIGHT); band(m, 3.7, 0, 1.2, 0.8, n, T(0.3), true); disc(m, 1.2, 0.8, n, T(0.3), true); },
  pan(m, n) { band(m, 3.4, 0.6, 2.8, -0.4, n, T(0.12)); disc(m, 2.8, -0.4, n, T(0.12)); band(m, 3.4, 0.6, 2.8, -0.7, n, T(0.22), true); disc(m, 2.8, -0.7, n, T(0.2), true); m.box(-0.45, 3.2, -0.1, 0.45, 8, 0.4, T(0.3)); },
  // чайник: висит за дужку, носик по ряду
  kettle(m, n) { m.push().move(0, -4.4, 0).lathe([[2.6, 0], [3.3, 1.4], [3.1, 3.2], [1.9, 4.4]], n, { ...T(0.62), smooth: true, cap: 'ud' }).lathe([[1.6, 4.4], [1.2, 5], [0.45, 5.1], [0.5, 5.8]], 6, { ...T(0.3), cap: 'u' }); m.tube([[2.8, 1.6, 0], [4.4, 2.6, 0], [5.2, 4.4, 0]], u => 0.85 - 0.4 * u, 5, { ...T(0.62), cap: true }); m.tube([[-2.4, 3.8, 0], [-2.2, 7, 0], [0, 8.3, 0], [2.2, 7, 0], [2.4, 3.8, 0]], 0.28, 4, T(0.12)); m.pop(); },
  pot(m, n) { m.push().move(0, -3.4, 0).lathe([[2.7, 0], [3.1, 0.5], [3.1, 4.6]], n, { ...T(0.34), smooth: true, cap: 'd' }).lathe([[3.4, 4.6], [3.4, 5]], n, { ...BONE, cap: 'ud' }); m.tube([[-3, 4.4, 0], [-1.7, 7, 0], [1.7, 7, 0], [3, 4.4, 0]], 0.25, 4, T(0.12)); m.pop(); },
  // котёл: чугун, дном к дороге
  cauldron(m, n) { const id = m.id(); band(m, 5, -0.8, 4.4, 1.2, n, T(0.1, { id })); band(m, 4.4, 1.2, 2.6, 2.6, n, T(0.1, { id })); disc(m, 2.6, 2.6, n, T(0.1, { id })); band(m, 5.4, -1, 5, -0.8, n, T(0.4)); band(m, 5.4, -1, 4.4, 0.6, n, NIGHT, true); disc(m, 4.4, 0.6, n, NIGHT, true); for (const s of [-1, 1]) m.box(s * 5 - 0.5, -1, -1.4, s * 5 + 0.9 * s + 0.5, 1, -0.6, T(0.3)); },
  // гонг: бронза, выпуклая шишка, край завёрнут
  gong(m, n) { const id = m.id(), k = n + 4; band(m, 5.8, 0, 5.2, 0.6, k, T(0.34)); band(m, 5.2, 0.6, 2.3, 0.75, k, T(0.8, { id })); band(m, 2.3, 0.75, 1.5, 1.5, k, T(0.6)); disc(m, 1.5, 1.5, k, BONE); band(m, 5.8, 0, 5.8, -1.2, k, T(0.3), true); disc(m, 5.8, -1.2, k, T(0.2), true); },
};
// издали — кружок с лица и с тыла, у чайника и кастрюли — тулово
const FACE = { basin: [BONE, T(0.45)], lid: [T(0.7), T(0.3)], pan: [T(0.12), T(0.2)], cauldron: [T(0.12), NIGHT], gong: [T(0.8), T(0.25)] };
function plain(m, kind) { const f = FACE[kind], r = RAD[kind]; if (f) { disc(m, r, 0.4, 8, f[0]); disc(m, r, -0.8, 8, f[1], true); } else { m.push().move(0, -r, 0).lathe([[2.5, 0], [3.2, 2], [2.4, 4.6]], 5, { ...T(kind === 'kettle' ? 0.62 : 0.34), cap: 'u' }).pop(); if (kind === 'kettle') m.tri([2.6, -2.6, 0], [5.2, 0.4, 0], [2.4, -0.8, 0], T(0.62)); } }
const stock = new Map(), ware = (kind, far) => { const k = kind + (far ? '·' : ''); let q = stock.get(k); if (!q) { q = new Mesh(); if (far) plain(q, kind); else MAKE[kind](q, 10); stock.set(k, q); } return q; };

// ── НЕПОДВИЖНОЕ ── шесты и колышки; чучела
export function rowPosts(m, g) {
  for (const q of ROWS_AT) {
    q.posts.forEach(([x, z], k) => { const y = g(x, z), id = m.id(), lx = (roll(k, q.i) - 0.5) * 1.2, lz = (roll(k, q.i + 5) - 0.5) * 1.2; m.tube([[x, y - 2, z], [x + lx * 0.5, y + 13, z + lz * 0.5], [x + lx, y + DIN.H + 3.4, z + lz]], u => 0.95 - 0.3 * u, 5, { ...T(0.4), id, cap: true }); for (const h of [6, 12, 18]) m.push().move(x + lx * h / 26, y + h, z + lz * h / 26).lathe([[1.05, -0.3], [1.05, 0.3]], 5, { ...T(0.18), id: id + 1 }).pop(); });   // бамбук: коленца
    for (const [x, z] of [q.near, q.far]) { const y = g(x, z); m.push().move(x, y, z).rotZ((roll(x, 1) - 0.5) * 0.24); m.taper(-0.8, -0.8, 0.8, 0.8, -2, -0.6, -0.6, 0.6, 0.6, 8.4, { ...T(0.24), id: m.id(), skip: 'd' }); m.pop(); }
  }
}

// ── ЖИВОЕ РЯДА ── t0 — когда дёрнули, at — где задели (доля верёвки), dir — куда шёл
const cord = (m, a, b, r, o, sag = 0) => m.tube(sag ? [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b] : [a, b], r, 3, o);
const rag = (m, x, y, z, yaw, l, w, id) => { m.push().move(x, y, z).rotY(yaw); const q = [[-0.2, 0.3, 0], [0.2, -l, 0.35], [w * 0.55, -l * 0.62, 0.1], [w, -l * 0.9, -0.3], [w * 0.75, 0.2, 0]]; for (const L of [[q[0], q[1], q[2], q[4]], [q[2], q[3], q[4]]]) { m.poly(L, { ...RED, id }); m.poly(L.slice().reverse(), { ...RED, id }); } m.pop(); };
export function rowDraw(m, g, q, t, J, d, calm = false) {
  const far = d > DIN.NEAR, k0 = J ? t - J.t : 1e9, Y = q.posts.map(([x, z]) => g(x, z) + DIN.H), tug = k0 < 3 ? Math.exp(-2.2 * k0) * Math.cos(k0 * 17) * (calm ? 0.5 : 1) : 0, line = m.id(), cordO = { ...T(0.62), id: line };
  // верёвка: от дальнего колышка через дорогу к ближнему и вверх, к бечеве. Лежит над землёй ровно, где бугор — приподнята
  { const [x0, z0] = q.far, [x1, z1] = q.near, n = far ? 5 : 8, L = [], pull = k0 < 1.6 ? Math.exp(-3.4 * k0) * Math.cos(k0 * 21) * 5.5 * (calm ? 0.6 : 1) : 0, wide = Math.hypot(x1 - x0, z1 - z0); const ya = g(x0, z0), yb = g(x1, z1); let lift = 0; for (let k = 0; k <= n; k++) { const u = k / n, x = mix(x0, x1, u), z = mix(z0, z1, u); lift = Math.max(lift, g(x, z) + 1.9 - mix(ya, yb, u) - DIN.ROPE); }
    for (let k = 0; k <= n; k++) { const u = k / n, w = J ? Math.max(0, 1 - Math.abs(u - J.at) * (u < J.at ? 1 / Math.max(0.1, J.at) : 1 / Math.max(0.1, 1 - J.at))) : 0; L.push([mix(x0, x1, u) + (J ? J.dir[0] : 0) * pull * w, mix(ya, yb, u) + DIN.ROPE + lift * Math.min(1, Math.sin(Math.PI * u) * 1.6) - 0.5 * Math.sin(Math.PI * u) + pull * w * 0.14, mix(z0, z1, u) + (J ? J.dir[1] : 0) * pull * w]); }
    m.tube(L, far ? 0.34 : 0.26, far ? 3 : 4, { ...BONE, id: line }); const red = m.id(), yaw = Math.atan2(-(z1 - z0), x1 - x0), fl = tug * 0.8;
    for (const [x, z, y] of [[x0, z0, ya], [x1, z1, yb]]) { m.push().move(x, y + 7.4, z).lathe([[0.95, -0.6], [0.95, 0.6]], 5, { ...RED, id: red }).pop(); rag(m, x, y + 7.4, z, yaw + 0.5, 3.6, 2.2, red); }
    for (const u of [0.27, 0.5, 0.74]) { const i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, p = L[i].map((v, j) => mix(v, L[i + 1][j], f)); rag(m, p[0], p[1], p[2], yaw + fl, 2.1, 1.5, red); }
    const top = [q.posts[0][0], Y[0] + 1 + tug, q.posts[0][1]]; cord(m, [x1, L[n][1], z1], top, 0.24, { ...BONE, id: line }); }
  // бечева с посудой
  for (let k = 0; k < q.posts.length - 1; k++) { const [x0, z0] = q.posts[k], [x1, z1] = q.posts[k + 1]; cord(m, [x0, Y[k] + 1, z0], [x1, Y[k + 1] + 1, z1], 0.24, cordO, 1.6 + tug * 1.6 * Math.exp(-k * 0.5)); }
  for (const it of q.items) {
    const { x, z, f, j: i } = it, y = mix(Y[i], Y[i + 1], f) + 1 - (1.6 + tug * 1.6 * Math.exp(-i * 0.5)) * 2 * Math.min(f, 1 - f), tau = k0 - 0.1 - it.k * DIN.STEP, r = RAD[it.kind], amp = (it.kind === 'gong' ? 0.34 : 0.72) * (calm ? 0.4 : 1), sw = tau > 0 ? amp * Math.exp(-0.75 * tau) * Math.sin(tau * 6.6) * Math.min(1, tau * 9) : 0, fl = tau > 0 ? 0.55 * (calm ? 0.4 : 1) * Math.exp(-0.6 * tau) * Math.sin(tau * 9.3 + it.k) : 0, len = 2.2;
    // качается вдоль ряда — по ходу волны: сосед бьёт соседа
    m.push().move(x, y, z).rotY(it.yaw).rotZ(sw * (q.side < 0 ? 1 : -1)).rotX(fl * 0.5 + 0.06 * (roll(it.k, q.i) - 0.5));
    if (!far || d < 320) for (const s of it.kind === 'gong' ? [-1, 1] : [0]) cord(m, [s * 3, 0, 0], [s * 3, -len - (s ? r - Math.sqrt(r * r - 9) : 0), 0], 0.17, cordO);
    m.push().move(0, -len - r, 0).rotY(fl * 0.7).stamp(ware(it.kind, far)); m.pop();
    if (it.kind === 'gong' && !far) { const bk = tau > -0.3 && tau < 2 ? Math.exp(-2.2 * Math.max(0, tau)) * Math.cos(Math.max(0, tau) * 8) : 0; m.push().move(1.2, 0, 3.4).rotX(0.05 + 0.32 * (1 - bk) * (bk ? 1 : 0)); cord(m, [0, 0, 0], [0, -7, 0], 0.14, cordO); m.box(-0.35, -11.6, -0.35, 0.35, -7, 0.35, T(0.3)); m.box(-0.9, -8.6, -0.9, 0.9, -6.8, 0.9, T(0.62)); m.pop(); }
    m.pop();
  }
}
// шаг странника через верёвку: был по одну сторону, стал по другую, между колышками. Отдаёт долю верёвки и куда шёл
export function crossed(q, x0, z0, x1, z1) {
  const step = Math.hypot(x1 - x0, z1 - z0); if (!(step > 0) || step > 60) return null; const [ax, az] = q.far, bx = q.near[0] - ax, bz = q.near[1] - az, side = (x, z) => bx * (z - az) - bz * (x - ax), s0 = side(x0, z0), s1 = side(x1, z1); if ((s0 > 0) === (s1 > 0)) return null;
  const k = s0 / (s0 - s1), x = mix(x0, x1, k), z = mix(z0, z1, k), u = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz); return u > 0 && u < 1 ? { at: u, dir: [(x1 - x0) / step, (z1 - z0) / step] } : null;
}
// ── ЗВОН ── у каждой вещи свой голос; волна — ударами по очереди, потом дребезг
const VOICE = { basin: ['tin', 1.15, 0.062], lid: ['tin', 1.7, 0.045], kettle: ['tin', 0.92, 0.05], pot: ['iron', 1.25, 0.04], pan: ['iron', 1.5, 0.045], cauldron: ['iron', 0.62, 0.075] };
const GONG = [3.4, b => b.hit(1, [[139, 0.9, 0.75], [221, 0.8, 0.95], [312, 0.7, 0.8], [448, 0.5, 0.6], [631, 0.42, 0.42], [903, 0.3, 0.3], [1290, 0.2, 0.2], [1840, 0.12, 0.12]], 3).hiss(0.05, 900, 4200, 0.7, 0.03, 0.4, 1.6, 90)];
export function rowRing(q, t, dt, J, E) {
  const k0 = t - J.t; for (const it of q.items) { const { x, z } = it, due = 0.1 + it.k * DIN.STEP; if (it.kind === 'gong') { if (k0 >= due && k0 - dt < due) sound(E, 'гонг', GONG, x, z, { R: 700, lv: 0.085 }); continue; }
    const [body, rate, lv] = VOICE[it.kind]; for (const [w, a] of [[0, 1], [0.31, 0.5], [0.58, 0.32], [0.95, 0.2], [1.45, 0.11], [2.1, 0.06]]) { const at = due + w * (0.85 + 0.3 * roll(it.k, w)); if (k0 >= at && k0 - dt < at) hit(E, body, x, z, { R: 460, lv: lv * a, rate: rate * (0.97 + 0.06 * roll(it.k, w * 7)) }); } }
}

// ── ПОСУДА НА ЗЕМЛЕ ── шесты сгорели — лежит там, где висела
export function rowFallen(m, g) { for (const q of ROWS_AT) for (const it of q.items) { const x = it.x + (roll(it.k, 3) - 0.5) * 3, z = it.z + (roll(it.k, 5) - 0.5) * 4; m.push().move(x, g(x, z) + (it.kind === 'kettle' || it.kind === 'pot' ? 3 : 1.4), z).rotY(roll(it.k, 7) * 6).rotX(-Math.PI / 2 + (roll(it.k, 9) - 0.5) * 0.5).stamp(ware(it.kind, false)); m.pop(); } }

// ── ЧУЧЕЛА ── у каждого своё. s, off — место у дороги; a — куда лицом
const SCARE = [
  { s: -338, off: -46, kind: 'hat', a: -0.8 }, { s: -272, off: 58, kind: 'straw', a: -2.2 }, { s: -302, off: -76, kind: 'pole', a: -0.5 },
  { s: -146, off: 62, kind: 'coat', a: -2.3 }, { s: -182, off: -104, kind: 'child', a: -0.7 }, { s: -332, off: 94, kind: 'arms', a: -2.0 },
];
export const SCARE_AT = SCARE.map(q => { const [x, z] = beside(q.s, q.off); return { ...q, x: +x.toFixed(1), z: +z.toFixed(1) }; });
// рубаха на перекладине: плечи, складки, пустой низ
function shirt(m, w, y0, y1, dp, tone, s, open = true) { const id = m.id(), n = 10, rows = 5, R = []; for (let j = 0; j <= rows; j++) { const u = j / rows, y = mix(y1, y0, u), row = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, fold = 1 + 0.16 * u * Math.sin(a * 4 + s), rx = w * (j ? 0.86 + 0.18 * u : 0.8) * fold, rz = dp * (j ? 0.7 + 0.5 * u : 0.35) * fold; row.push([Math.sin(a) * rx, y + (j === rows ? (roll(k, s) - 0.5) * 1.8 : 0), Math.cos(a) * rz]); } R.push(row); } m.loft(R.slice().reverse(), { ...T(tone), id, hatch: 'along' }); if (open) m.loft(R.map(r => r.slice().map(([x, y, z]) => [x * 0.94, y, z * 0.94])), { ...NIGHT, id: m.id() }); m.poly(R[0], T(tone, { id })); }
const sleeve = (m, L, r, tone) => { m.sweep(L, u => [r * (0.85 + 0.35 * u), r * (0.6 + 0.3 * u)], 6, { ...T(tone), id: m.id(), hatch: 'along' }); const e = L[L.length - 1], p = L[L.length - 2]; m.sweep([p.map((v, j) => mix(v, e[j], 0.6)), e.map((v, j) => v + (e[j] - p[j]) * 0.02)], r * 0.95, 6, { ...NIGHT, id: m.id(), cap: 'b' }); };
const pole = (m, h, r = 0.6) => m.tube([[0, -3, 0], [0.2, h * 0.5, 0], [0, h, 0]], r, 5, { ...T(0.2), id: m.id(), cap: true }), bar = (m, w, y, tilt = 0) => m.tube([[-w, y - tilt, 0], [w, y + tilt, 0]], 0.5, 5, { ...T(0.22), id: m.id(), cap: true });
const strawEnd = (m, x, y, z, dx, dy, s) => { const id = m.id(); for (let k = 0; k < 6; k++) { const a = roll(k, s) - 0.5, b = roll(k, s + 1) - 0.5; m.tri([x, y - 0.3, z + b * 0.6], [x + dx * 3.2 + a * 1.4, y + dy * 3.2 + b * 1.6, z + b * 2.6], [x, y + 0.3, z + b * 0.6], { ...BONE, id }); m.tri([x, y + 0.3, z + b * 0.6], [x + dx * 3.2 + a * 1.4, y + dy * 3.2 + b * 1.6, z + b * 2.6], [x, y - 0.3, z + b * 0.6], { ...BONE, id }); } };
const FORMS = {
  // шляпа на палке, куртка, рукава висят пустые
  hat(m) { pole(m, 29); bar(m, 8, 22.4); shirt(m, 6, 8.5, 23, 3.4, 0.3, 1); for (const s of [-1, 1]) sleeve(m, [[s * 5.4, 22.2, 0], [s * 8.2, 20.6, 0.3], [s * 8.8, 15, 0.8], [s * 8.4, 9.8, 0.6]], 1.7, 0.3); m.push().move(0, 27.4, 0).rotZ(0.12).lathe([[7.2, 0], [6.8, 0.35], [2.9, 1.0], [2.5, 3.6], [1.6, 4.4], [0, 4.5]], 12, { ...BONE, id: m.id() }).lathe([[2.96, 1.1], [2.8, 2.0]], 12, { ...NIGHT, id: m.id() }).pop(); m.push().move(0, 27.3, 0).rotZ(0.12); m.poly(m.ring(12, 0, 7.2).reverse(), T(0.12)); m.pop(); },
  // соломенный плащ и конус-шляпа: копна с шестом
  straw(m) { pole(m, 27); for (const [y0, y1, r0, r1, n, s] of [[4, 13, 7.6, 4.4, 15, 1], [10, 19, 6.8, 3.6, 13, 2], [16, 24, 6.0, 1.6, 12, 3]]) { const id = m.id(); for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, am = (a0 + a1) / 2, d = (roll(k, s) - 0.5) * 3, P3 = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r * 0.8]; m.poly([P3(r0 * 0.98, a0, y0 + 1.6), P3(r0 * 1.06, am, y0 - 1 + d), P3(r0 * 0.98, a1, y0 + 1.6), P3(r1, a1, y1), P3(r1, a0, y1)], T(k % 2 ? 0.62 : 0.44, { id: id + (k % 2) })); } } m.push().move(0, 23.6, 0).rotX(0.1).lathe([[8.6, 0], [4, 3.2], [0, 6.2]], 14, { ...BONE, id: m.id() }); m.poly(m.ring(14, 0, 8.6).reverse(), T(0.1)); m.pop(); },
  // один шест с перекладиной, на ней две тряпки
  pole(m) { pole(m, 30, 0.7); bar(m, 7.5, 24.5, 1.1); for (const [x, l, w] of [[-5.4, 9, 2.4], [5, 6.5, 1.8]]) { const id = m.id(), y = 24.3 + x * 0.147, q = [[x - w, y, 0.4], [x - w * 0.8, y - l, 1], [x - w * 0.1, y - l * 0.8, 0.2], [x + w * 0.5, y - l * 1.06, 0.8], [x + w, y, 0.4]]; m.poly(q, T(0.7, { id })); m.poly(q.slice().reverse(), T(0.5, { id })); } },
  // шинель с ушанкой: полы до земли
  coat(m) { pole(m, 26); bar(m, 7, 21.6, 0.5); shirt(m, 5.8, 3, 22.4, 3.8, 0.13, 4); sleeve(m, [[5, 21.6, 0], [8, 20.4, 0], [9.6, 15.6, 1], [9, 10.4, 1.4]], 1.8, 0.13); sleeve(m, [[-5, 21, 0], [-7.8, 18.4, 0], [-8.2, 13, 0.4], [-7.4, 8, 0]], 1.8, 0.13); for (let k = 0; k < 4; k++) m.push().move(0.9, 18.6 - k * 3.2, 2.9 + k * 0.42).lathe([[0.5, -0.4], [0.5, 0.4]], 6, { ...BONE, cap: 'ud' }).pop(); m.push().move(0, 25.4, 0).lathe([[2.3, -1.6], [2.7, 0.2], [2.5, 1.8], [1.2, 2.8], [0, 2.9]], 8, { ...T(0.4), smooth: true, cap: 'd' }).pop(); for (const s of [-1, 1]) m.push().move(s * 2.6, 25, 0).rotZ(s * 0.35).box(-0.5, -3.6, -1.2, 0.5, 0, 1.2, T(0.32)).pop(); },
  // детская рубашка, ростом по грудь, покосилась
  child(m) { m.rotZ(0.13); pole(m, 20); bar(m, 6.4, 15.6); shirt(m, 4, 7.4, 16.2, 2.6, 0.86, 7); for (const s of [-1, 1]) { sleeve(m, [[s * 3.6, 15.6, 0], [s * 5, 15.6, 0], [s * 6.4, 15, 0.2]], 1.4, 0.86); strawEnd(m, s * 6.3, 15, 0.2, s, -0.2, 9 + s); } m.push().move(0, 18.8, 0).lathe([[0.9, -2], [2.1, -1], [2.2, 0.6], [1.2, 1.9], [0, 2.1]], 8, { ...T(0.6), smooth: true }).pop(); strawEnd(m, 0, 20.4, 0, 0, 1, 5); },
  // руки в стороны, голова — мешок
  arms(m) { pole(m, 25); bar(m, 11, 20.8, -0.7); shirt(m, 5.2, 6.4, 21.6, 3.2, 0.5, 11); for (const s of [-1, 1]) { sleeve(m, [[s * 4.6, 20.9 - s * 0.3, 0], [s * 8, 20.6 - s * 0.5, 0.2], [s * 10.6, 20 - s * 0.7, 0.4]], 1.9, 0.5); strawEnd(m, s * 10.4, 20 - s * 0.7, 0.4, s, -0.35, 15 + s); } m.push().move(0, 25.2, 0).rotX(0.2).rotZ(-0.12).lathe([[0.9, -3.4], [1.3, -2.8], [2.7, -1], [2.6, 0.9], [1.5, 2.4], [0, 2.7]], 9, { ...T(0.72), id: m.id(), smooth: true, inks: (k, j) => (j === 2 && k % 3 === 0 ? { tone: 0.3 } : null) }).lathe([[1.36, -2.95], [1.36, -2.3]], 9, NIGHT).pop(); },
};
export function scarecrows(m, g) { for (const q of SCARE_AT) { m.push().move(q.x, g(q.x, q.z), q.z).rotY(q.a); FORMS[q.kind](m); m.pop(); } return m; }
const GIRTH = { hat: 9.4, straw: 11, pole: 4, coat: 9.6, child: 7, arms: 8 };             // в копну и в шинель не входят: край упора — за полами
export const SCARE_FEET = SCARE_AT.map(q => [q.x, q.z, GIRTH[q.kind]]);
