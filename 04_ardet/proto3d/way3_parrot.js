// ═══════════════════════════════════════
// ПОСЛЕДНИЙ, КТО ГОВОРИТ — кольцо 6, запад, 1800/1808. Слово автора 01.01.2027: «я думаю, безысходность и одиночество - тренд сезона». Без слезы.
//   Как было: Гумбольдт у порогов Ориноко. «An old parrot was shown at Maypures, of which the inhabitants related, and the fact is worthy of observation, that they did not understand what it said, because it spoke the language of
//   the Atures» («Путешествие в равноденственные области», английский перевод; то же — в «Картинах природы», 1808). Сам ли он его видел, текст не говорит; лингвист Д. Кристал считает рассказ «вероятно, апокрифом», В. Лантерман — опиской (Blätter aus dem Naumann-Museum 19, 90–93). Последние семьи атурес жили ещё в 1767 году, при миссионере Джили.
//   Сорок слов, что он будто бы записал от попугая, — поздняя легенда; по ним художница Рейчел Бервик в 1997 году учила говорить двух живых амазонов.
//   Горшки в Майпуресе расписывали меандром — тем же, что на погребальных урнах в пещере Атаруипе, где лежат атурес (там же, 1808).
//   Одинокие попугаи выщипывают себе грудь; у вольных этого не бывает (обзоры о feather-damaging behaviour).
//   Что видно: на пустом плато навес из пальмового листа, под ним четыре гамака, холодный очаг, горшки. На шесте — старый попугай. Он идёт по шесту к гамаку, смотрит на него, говорит — и ждёт, наклонив голову. Потом к следующему.
//   Голоса разные: старик, женщина, ребёнок, мужчина; у каждого гамака свой. Посмотрит на холодный очаг — и трещит, как трещал очаг. Здесь давно никого, а всё, что здесь звучало, цело — в одной птице.
//   Что случается: услышал шаги — умолк, подвинулся по шесту, повернулся боком и слушает, глядя одним глазом. Ты встал — он отдаёт тебе твои шаги: столько же и с тем же промежутком. Ушёл — и за спиной он смотрит туда, где ты стоял, и говорит твоими шагами: жильцов
//   теперь пятеро. Помнит и в следующий раз. Ночью спит и бормочет во сне, в дождь молчит.
//   Огонь: он слышит его раньше странника — в последние минуты трещит одним огнём — и улетает. Сгорает всё, кроме камней и горшков: горшки обожгло, они чёрные, а меандр на них теперь светлый. Остыло — попугай сидит на горле горшка над холодным очагом и трещит пожаром. Пожара давно нет.
// Наше: стоянка атурес — навес, гамаки по голосам, плато; на деле попугая показывали в Майпуресе, у чужих. И шаги странника — наши. Слов не сочиняли: языка не знает никто, звук слеплен программой (связки, рот, хрип) и ничего не значит. Чего мир не говорит: чьи это голоса.
// Свои оси: −z — к дороге, x — вдоль шеста; TURN разворачивает стоянку. Чистый модуль (test/way3_parrot.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, hear, sound, hit } from './roadkit.js';
import { mould } from './postsound.js';
import { play, strideOf } from './oversound.js';
import { ctx, ready } from './undersound.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// помост X × Z, открыт к дороге (−z своих осей); POLE — шест: высота над настилом, где он и докуда по нему ходят; HEARTH — очаг; EAVE, RIDGE — край и конёк крыши
export const CAMP = { AT: [4580, 11690], TURN: Math.PI, X: 29, Z: 17, UP: 1.5, POLE: { Y: 16.5, Z: 6, X: 11.5 }, HEARTH: [0, -4], EAVE: [25.5, 20.5], RIDGE: 42.5 };
const { POLE, HEARTH } = CAMP;
// гамаки: [откуда, куда — столб и столб, провис, чей голос]
export const BEDS = [[[-24, -13], [-24, 13], 9.5], [[-24, 13], [0, 13], 10.5], [[0, 13], [24, 13], 9], [[24, 13], [24, -13], 10]];
const CA = Math.cos(CAMP.TURN), SA = Math.sin(CAMP.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const SEEN = new WeakMap(), deck = g => { let y = SEEN.get(g); if (y === undefined) { y = -1e9; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) y = Math.max(y, g(...out(i / 3 * CAMP.X, j / 2 * CAMP.Z))); SEEN.set(g, y += CAMP.UP); } return y; };      // настил — над самой высокой точкой земли под ним
// ступени: настил спереди в семи с лишним единицах от земли, а шаг поднимается на три с половиной (main.js STAIR) — без них на помост было не взойти ниоткуда. Два ствола вдоль всего входа, оба по уровню: TREAD.Z — от настила к дороге, R — толщина
const TREAD = { X: 20, Z: [CAMP.Z, 20.2, 23.6], R: [1.6, 1.35] }, LOW = new WeakMap(), treadY = (g, i) => { let y = LOW.get(g); if (y === undefined) { y = 0; for (let k = -2; k <= 2; k++) y += g(...out(k / 2 * TREAD.X, -25)) / 5; LOW.set(g, y); } return mix(deck(g), y, (i + 1) / 3); };
export function campFloor(X, Z, g) { const [x, z] = own(X, Z); if (Math.abs(x) < CAMP.X && Math.abs(z) < CAMP.Z) return deck(g); if (Math.abs(x) < TREAD.X) for (const i of [0, 1]) if (-z >= TREAD.Z[i] && -z < TREAD.Z[i + 1]) return treadY(g, i); return undefined; }
const at = (m, g, f) => { m.push().move(0, deck(g), 0).rotY(CAMP.TURN); f(m, (x, z) => g(...out(x, z))); m.pop(); return m; };

// ── ПОМОСТ И НАВЕС ── расколотый ствол пальмы, столбы в коре, крыша из листа
const POSTS = [[-24, -13], [24, -13], [-24, 13], [0, 13], [24, 13]];
function floorOf(m, g, y, g0) {
  const { X, Z } = CAMP; for (const [x, z] of [...POSTS, [0, -15], [-27, 0], [27, 0]]) m.tube([[x, g(x, z) - y - 2, z], [x, -0.5, z]], 1.1, 6, T(0.28)); for (const z of [-15.5, 0, 15.5]) m.tube([[-X, -1.1, z], [X, -1.1, z]], 0.6, 6, { ...T(0.3), cap: true });
  const n = 19; for (let i = 0; i < n; i++) { const a = mix(-X, X, i / n) + 0.08, b = mix(-X, X, (i + 1) / n) - 0.08, l = 1.8 * (roll(i, 1) - 0.5), r = 1.8 * (roll(i, 2) - 0.5), d = 0.16 * roll(i, 3), o = T(0.5 + 0.22 * roll(i, 4), { id: m.id() }); m.box(a, -0.55, -Z + l, b, -d, Z + r, { ...o, skip: 'd' }); }
  for (const [i, r] of TREAD.R.entries()) { const v = treadY(g0, i) - y - r, c = -(TREAD.Z[i] + TREAD.Z[i + 1]) / 2, e = 0.9 * (roll(i, 61) - 0.5); m.tube([[-TREAD.X + e, v, c - 0.2], [-4, v, c], [7, v, c + 0.1], [TREAD.X + e, v, c - 0.1]], u => r * (1 - 0.07 * u), 9, { ...T(0.45), id: m.id(), cap: true }); }      // два бревна ступенями
  for (const s of [-1, 1]) { const x = s * 13, v = treadY(g0, 0) - y - 2 * TREAD.R[0] - 0.75; m.tube([[x, v, -Z - 0.2], [x, v, -TREAD.Z[1] - 0.5]], 0.85, 7, { ...T(0.34), cap: true }); }                                                        // верхнее — на чурбаках
}
function roof(m) {
  const [ye, ze] = CAMP.EAVE, yr = CAMP.RIDGE, X = CAMP.X + 3; for (const [x, z] of POSTS) m.tube([[x, -0.5, z], [x + 0.3 * (roll(x, z) - 0.5), 14, z], [x, 28, z]], u => mix(0.95, 0.7, u), 7, T(0.3, { id: m.id() }));
  for (const z of [-13, 13]) m.tube([[-X + 2, 28, z], [X - 2, 28, z]], 0.65, 6, { ...T(0.32), cap: true }); for (const x of [-24, 0, 24]) { m.tube([[x, 28.8, -14.5], [x, 28.8, 14.5]], 0.6, 6, { ...T(0.3), cap: true }); m.tube([[x, 28.8, 0], [x, yr - 0.6, 0]], 0.55, 6, T(0.28)); } m.tube([[-X + 1, yr - 0.7, 0], [X - 1, yr - 0.7, 0]], 0.6, 6, { ...T(0.3), cap: true });
  const P = (u, x, s, e = 0) => { const y = mix(yr, ye, u), z = s * mix(0, ze, u), l = Math.hypot(yr - ye, ze); return [x, y + e * ze / l, z + s * e * (yr - ye) / l]; };
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 8; k++) { const x = mix(-X + 2, X - 2, k / 8); m.tube([P(0.02, x, s, -0.5), P(0.98, x, s, -0.5)], 0.32, 4, T(0.24)); } const q = e => [P(0, -X, s, e), P(0, X, s, e), P(1, X, s, e), P(1, -X, s, e)], lo = q(-0.1), hi = q(0.22); m.poly(s > 0 ? lo : lo.reverse(), T(0.1)); m.poly(s > 0 ? hi.reverse() : hi, T(0.34, { id: m.id() }));      // изнанка и верх — порознь: в одной плоскости верх просвечивал снизу клетками
    // пальмовый лист слоями: у слоя один номер и рваный край — длинные концы вразнобой; по свесу торчат отдельные
    for (let j = 0; j < 5; j++) { const id = m.id(), n = 34, u0 = Math.max(0, j / 5 - 0.03), u1 = (j + 1) / 5 + 0.01; for (let i = 0; i < n; i++) { const a = mix(-X, X, i / n), b = mix(-X, X, (i + 1) / n), q = roll(i * 3 + j, 5 + s), c = mix(a, b, 0.2 + 0.6 * roll(i, j + s)), d = 0.03 + 0.1 * q * q, e = 0.35 + 0.16 * j, v = [P(u0, a, s, e), P(u0, b, s, e), P(u1 - 0.012 * roll(i + 1, j), b, s, e + 0.45), P(u1 + d, c, s, e + 0.4), P(u1 - 0.012 * roll(i, j), a, s, e + 0.45)], o = T(0.34 + 0.34 * roll(i, j * 7 + s), { id }); m.poly(s > 0 ? v.slice().reverse() : v, o); if (j === 4) { const w = [P(u0, a, s, e - 0.3), P(u0, b, s, e - 0.3), P(u1 - 0.012 * roll(i + 1, j), b, s, e + 0.15), P(u1 + d, c, s, e + 0.1), P(u1 - 0.012 * roll(i, j), a, s, e + 0.15)]; m.poly(s > 0 ? w : w.reverse(), T(0.14, { id })); } } }
    for (let i = 0; i < 15; i++) { const x = mix(-X + 1, X - 1, roll(i, 21 + s)), A = P(0.97, x, s, 0.8), l = 2.2 + 3.2 * roll(i, 22), B = [A[0] + 1.6 * (roll(i, 23) - 0.5), A[1] - l, A[2] + s * (0.5 + 0.8 * roll(i, 24))], id = m.id(); for (const f of [1, -1]) m.leaf([A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 0.3, (A[2] + B[2]) / 2 + s * 0.4], B], u => 0.34 * (1 - u) + 0.04, [1, 0, 0], [0, 0.2, f * s], { ...T(0.5), id, thin: true, fold: 0.3 }); }
  }
  m.tube([[-X - 0.4, yr + 0.7, 0], [0, yr + 0.4, 0], [X + 0.4, yr + 0.8, 0]], 1.3, 7, { ...T(0.5), cap: true }); for (let k = 0; k < 9; k++) { const x = mix(-X + 2, X - 2, k / 8); m.tube([[x - 1, yr - 1.8, -3], [x, yr + 2, 0], [x + 1, yr - 1.8, 3]], 0.28, 4, T(0.34)); }
}
// ── ШЕСТ ── висит на двух верёвках от крыши
const rod = m => { for (const s of [-1, 1]) m.tube([[s * 12, POLE.Y, POLE.Z], [s * 12, 34.5, POLE.Z]], 0.16, 4, T(0.6)); m.tube([[-14.2, POLE.Y, POLE.Z], [-4, POLE.Y - 0.25, POLE.Z], [5, POLE.Y - 0.2, POLE.Z], [14, POLE.Y + 0.1, POLE.Z]], 0.52, 8, { ...T(0.46), cap: true }); for (const s of [-1, 1]) m.tube([[s * 12 - 0.35, POLE.Y + 0.1, POLE.Z], [s * 12 + 0.35, POLE.Y - 0.1, POLE.Z]], 0.72, 7, { ...T(0.66), cap: true }); };
// ── ОЧАГ И ГОРШКИ ── три камня, зола, обгорелые концы. Горшки здешние: с меандром
const POTS = [[-13, -9, 1, 0.3], [-9.2, -12.4, 0.62, 1.7], [15, 4.5, 0.8, 0.9]];
function hearth(m, hot = false) {
  const [x, z] = HEARTH; m.push().move(x, 0, z); m.lathe([[6.4, -0.1], [6.1, 0.35], [5.4, 0.5]], 18, { ...T(hot ? 0.08 : 0.4), cap: 'u' }); m.lathe([[4.1, 0.5], [2.6, 0.85], [0, 1]], 14, { ...T(hot ? 0.3 : 0.72), smooth: true }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; m.push().move(Math.sin(a) * 3.9, 0.3, Math.cos(a) * 3.9).rotY(a * 1.7).scale(1 + 0.2 * roll(k, 2), 1, 0.85); m.lathe([[1.5, -0.4], [1.75, 0.6], [1.35, 1.8], [0.5, 2.35], [0, 2.4]], 7, { ...T(hot ? 0.1 : 0.5), id: m.id() }); m.pop(); }
  for (let k = 0; k < 5; k++) { const a = k * 1.31 + 0.3, r0 = 0.9, r1 = 3.4 + 2.2 * roll(k, 6); m.tube([[Math.sin(a) * r0, 1, Math.cos(a) * r0], [Math.sin(a) * mix(r0, r1, 0.55), 1.05, Math.cos(a) * mix(r0, r1, 0.55)]], 0.42, 5, { ...NIGHT, cap: true }); if (!hot) m.tube([[Math.sin(a) * mix(r0, r1, 0.55), 1.05, Math.cos(a) * mix(r0, r1, 0.55)], [Math.sin(a) * r1, 0.85, Math.cos(a) * r1]], 0.44, 5, { ...T(0.42), cap: true }); } m.pop();
}
const JAR = [[0, 0.1], [1.9, 0], [3.3, 1.3], [4.1, 3.4], [3.9, 5.6], [2.9, 7.2], [2.2, 7.9], [2.35, 8.7], [2.9, 9.2]];
// soot — побывал в огне: чёрный, а меандр на нём светлый
function jar(m, k, soot = false) {
  const id = m.id(), o = soot ? T(0.1, { id }) : T(0.72, { id, emis: 0.24 }), line = soot ? T(0.62, { id, emis: 0.1 }) : { ...NIGHT, id }; m.push().scale(k); m.lathe(JAR, 18, { ...o, smooth: true }); m.lathe([[2.9, 9.2], [2.5, 9.1], [1.9, 8.2]], 18, { ...NIGHT, id: m.id() }); const R = y => { let i = 0; while (i < JAR.length - 2 && y > JAR[i + 1][1]) i++; const [a, b] = [JAR[i], JAR[i + 1]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) + 0.05; }, P = (a, y) => [Math.sin(a) * R(y), y, Math.cos(a) * R(y)], bar = (a0, a1, y0, y1) => m.quad(P(a0, y0), P(a1, y0), P(a1, y1), P(a0, y1), line);
  // меандр: ход линии, что возвращается к себе
  const n = 11, w = TAU / n, l = 0.3, da = w * 0.13; for (let i = 0; i < n; i++) { const a = i * w; bar(a, a + w, 2.3, 2.3 + l); bar(a, a + w, 6.1, 6.1 + l); bar(a + 0.08 * w, a + 0.08 * w + da, 2.9, 5.6); bar(a + 0.08 * w, a + 0.8 * w, 5.3, 5.6); bar(a + 0.67 * w, a + 0.8 * w, 3.7, 5.6); bar(a + 0.38 * w, a + 0.8 * w, 3.7, 4); bar(a + 0.38 * w, a + 0.38 * w + da, 3.7, 4.7); bar(a + 0.08 * w, a + w * 1.08, 2.9, 3.2); } m.pop();
}
// ── ГАМАКИ ── сетка собрана в два узла; качает их ветер. Собраны раз, дальше только наклоняются вокруг своей верёвки
const HY = 18.5, kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
export function bed(m, i) {
  const [[x0, z0], [x1, z1], sag] = BEDS[i], L = Math.hypot(x1 - x0, z1 - z0), J = 12, K = 8, wide = 4.3 + 0.5 * roll(i, 1); m.stamp(part('гамак' + i, q => {
    const ring = (u, e = 0) => Array.from({ length: K }, (_, k) => { const s = k / (K - 1) * 2 - 1, w = wide * Math.sin(Math.PI * cl(u, 0.03, 0.97)) ** 0.7, y = HY - sag * (1 - (2 * u - 1) ** 2) + (0.34 * w * s * s) - e; return [s * w * (1 - 0.1 * s * s), y, mix(3.2, L - 3.2, u)]; }), R = Array.from({ length: J }, (_, j) => ring(j / (J - 1))), R2 = Array.from({ length: J }, (_, j) => ring(j / (J - 1), 0.12)), ink = k => (k % 2 ? T(0.5, { emis: 0.06 }) : BONE);
    q.loft(R, { open: true, gores: ink, id: q.id() }); q.loft(R2.map(r => r.slice().reverse()), { open: true, gores: k => ink(K - 2 - k), id: q.id() });
    for (const e of [0, 1]) for (let k = 0; k < K; k += 2) q.tube([R[e ? J - 1 : 0][k], [0, HY + 0.6, e ? L - 0.9 : 0.9]], 0.1, 3, T(0.8, { emis: 0.1 })); for (const e of [0, 1]) q.tube([[0, HY + 0.6, e ? L - 0.9 : 0.9], [0, HY + 1.2, e ? L : 0]], 0.3, 5, { ...T(0.7), cap: true });
  })); return [x0, z0, Math.atan2(x1 - x0, z1 - z0)];
}
const sway = (m, i, a) => { const [x0, z0] = BEDS[i][0], [x1, z1] = BEDS[i][1]; m.push().move(x0, 0, z0).rotY(Math.atan2(x1 - x0, z1 - z0)).move(0, HY + 1, 0).rotZ(a).move(0, -HY - 1, 0); bed(m, i); m.pop(); };

// ══ ПОПУГАЙ ══ ноль — верх шеста между лапами, +z — грудь. P: yaw, nod, tilt — голова; beak — раскрыт клюв; br — вдох; ruff — нахохлен; lift — [левая, правая] лапа поднята; shut — глаза
const TRUNK = [[0.55, -1.25, 0.45, 0.45], [1.3, -0.95, 1.25, 1.15], [2.5, -0.35, 1.72, 1.6], [3.6, 0.1, 1.66, 1.55], [4.5, 0.38, 1.3, 1.25], [5.2, 0.5, 1.02, 1.02]];
export function bird(m, P, D = 30) {
  const fine = D < 46, n = fine ? 16 : 9, r = 1 + 0.16 * (P.ruff || 0) + 0.03 * (P.br || 0), id = m.id(), body = T(0.58, { emis: 0.12, id }); m.loft(TRUNK.map(([y, z, rx, rz]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * rx * r, y, z + Math.cos(a) * rz * r]; })), { ...body, cap: 'a' });
  const skin = (y, a, e) => { let i = 0; while (i < TRUNK.length - 2 && y > TRUNK[i + 1][0]) i++; const A = TRUNK[i], B = TRUNK[i + 1], k = (y - A[0]) / (B[0] - A[0]), rx = mix(A[2], B[2], k) * r + e, rz = mix(A[3], B[3], k) * r + e; return [Math.sin(a) * rx, y, mix(A[1], B[1], k) + Math.cos(a) * rz]; };
  // грудь выщипана: так делают попугаи, когда одни. Голое — светлое, своим номером: вокруг него контур, и штриха на нём нет. По краю торчат последние перья
  { const bare = { ...BONE, id: m.id() }, C0 = skin(2.95, 0.14, 0.06), Q = Array.from({ length: 14 }, (_, k) => { const a = k / 14 * TAU, r = 0.72 + 0.34 * roll(k, 1) + 0.12 * Math.sin(a * 2 + 1); return skin(2.95 + 1.02 * Math.sin(a) * r, 0.14 + 0.46 * Math.cos(a) * r, 0.05); }); for (let k = 0; k < 14; k++) m.tri(C0, Q[k], Q[(k + 1) % 14], bare); for (let k = 0; k < 14; k += 1 + (k % 3 === 0 ? 1 : 0)) { const a = k / 14 * TAU + 0.2, u = 0.14 + 0.5 * Math.cos(a), y = 2.95 + 1.08 * Math.sin(a), w = 0.1; m.tri(skin(y + 0.24, u - w, 0.1), skin(y - 0.34 - 0.2 * roll(k, 5), u + 0.1 * (roll(k, 6) - 0.5), 0.26), skin(y + 0.24, u + w, 0.1), { ...T(k % 2 ? 0.3 : 0.7, { emis: 0.08 }), id }); } }
  const flake = (y, a, l, w, o, e = 0.12) => { const A = skin(y, a - w, e), B = skin(y, a + w, e), E = skin(y - l, a, e + 0.14); m.tri(A, E, B, o); }; for (let j = 0; j < 5; j++) for (let k = 0; k < (fine ? 9 : 5); k++) { const a = (k + 0.5 * (j % 2)) / (fine ? 9 : 5) * TAU, y = 4.7 - j * 0.75; if (Math.abs(Math.sin((a - 0.12) / 2)) < 0.3 && j > 0 && j < 4) continue; flake(y, a, 0.62, 0.2, { ...(k % 2 ? T(0.3) : T(0.74, { emis: 0.14 })), id }); }
  for (const s of [-1, 1]) {
    // крыло сложено: кроющие и шесть маховых до хвоста; у одного края обломаны
    for (let k = 0; k < 6; k++) { const a0 = [s * (1.5 - 0.06 * k) * r, 4.15 - 0.34 * k, 0.45 - 0.28 * k], a1 = [s * (0.55 + 0.13 * k), -0.35 - 0.35 * (5 - k) + 0.5 * roll(k, 7 + s), -2.1 - 0.1 * (5 - k)], h = [s * (1.72 - 0.05 * k) * r, 2.2 - 0.2 * k, -0.7 - 0.12 * k], q = { ...(k % 2 ? T(0.2) : T(0.34, { emis: 0.04 })), id: m.id() }; m.leaf([a0, h, a1], u => 0.5 * (u < 0.85 ? 0.7 + 0.3 * u : (1 - u) / 0.15 + 0.1), [0, 0.5, 1], [s, 0.1, 0], { ...q, thin: true, fold: 0.25, fine: fine ? 3 : 2 }); if (fine) m.tube([a0, h, a1].map(p => [p[0] + s * 0.14, p[1], p[2]]), 0.045, 3, { ...BONE, id: q.id }); }
    // лапа на шесте: два пальца вперёд, два назад
    const up = (P.lift || [0, 0])[s < 0 ? 0 : 1], x = s * 0.72; m.push().move(x, 1.1 * up, 0.5 * up); m.tube([[0, 1.5, -0.2], [0, 0.5, 0]], u => mix(0.5, 0.34, u), 6, { ...T(0.5, { emis: 0.1 }), id: m.id() }); for (const [dx, dz] of [[-0.2, 1], [0.22, 1], [-0.2, -1], [0.22, -1]]) m.tube([[dx * 0.5, 0.3, 0], [dx, 0.2, dz * 0.5], [dx * 1.1, -0.28, dz * 0.68], [dx * 1.1, -0.62, dz * 0.5]], u => mix(0.2, 0.06, u), fine ? 5 : 3, { ...T(0.18, { emis: 0.03 }), id: m.id() }); m.pop();
  }
  for (let k = -2; k <= 2; k++) m.leaf([[k * 0.28, 1, -1.3], [k * 0.4, -1.4, -2.3], [k * 0.46, -3.5 + 0.25 * Math.abs(k) + 0.7 * roll(k + 3, 9), -3]], u => 0.34 * (u < 0.9 ? 1 : 0.8), [1, 0, 0], [0, 0.3, -1], { ...(k % 2 ? T(0.24) : T(0.66, { emis: 0.12 })), id: m.id(), thin: true, fold: 0.2, fine: fine ? 2 : 0 });
  // голова
  m.push().move(0, 5.15, 0.5).rotY(P.yaw || 0).rotX(P.nod || 0).rotZ(P.tilt || 0); const hid = m.id(), H = [[-0.5, 0, 0.98, 0.95], [0.15, 0.22, 1.28, 1.35], [0.85, 0.34, 1.36, 1.5], [1.5, 0.3, 1.12, 1.25], [1.95, 0.18, 0.62, 0.75], [2.1, 0.12, 0.02, 0.02]]; m.loft(H.map(([y, z, rx, rz]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * rx, y, z + Math.cos(a) * rz]; })), { id: hid, tone: 1, code: C.BONE });
  for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) { const a = Math.PI + (k - 3 + 0.5 * (j % 2)) * 0.52, y = 1.75 - j * 0.6, rx = 1.3 - 0.18 * Math.abs(j - 1.4), p = [Math.sin(a) * rx, y, 0.28 + Math.cos(a) * rx * 1.08], w = [Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2], e = [Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1]; m.tri([p[0] - w[0] + e[0], p[1], p[2] - w[2] + e[2]], [p[0] + e[0] * 1.6, p[1] - 0.58, p[2] + e[2] * 1.6], [p[0] + w[0] + e[0], p[1], p[2] + w[2] + e[2]], { ...T(0.34), id: hid }); }
  for (const s of [-1, 1]) { m.push().move(s * 1.16, 0.98, 1.02).rotY(s * 1.02); const disc = (q, z, o, k = fine ? 14 : 8) => m.poly(Array.from({ length: k }, (_, i) => [Math.cos(i / k * TAU) * q, Math.sin(i / k * TAU) * q, z]), o); disc(0.56, 0.2, { ...NIGHT, id: m.id() }); if (P.shut > 0.5) { disc(0.47, 0.25, { ...BONE, id: m.id() }); m.quad([-0.42, -0.1, 0.3], [0.42, -0.1, 0.3], [0.42, 0.03, 0.3], [-0.42, 0.03, 0.3], { ...NIGHT, id: m.id() }); } else { disc(0.45, 0.25, { ...BONE, id: m.id() }); disc(0.24, 0.3, { ...NIGHT, id: m.id() }); } m.pop(); }
  const beak = { ...NIGHT, id: m.id() }, B = spline([[0, 1.05, 1.62], [0, 1.12, 2.35], [0, 0.72, 2.95], [0, -0.05, 2.98], [0, -0.55, 2.62]], 2); m.sweep(B, u => [mix(0.62, 0.05, u ** 1.3), mix(0.62, 0.06, u ** 1.2)], fine ? 9 : 6, { ...beak, cap: 'a' }); if (fine) m.sweep(B.map(([x, y, z]) => [x, y + 0.05, z]), u => [0.09, mix(0.64, 0.08, u ** 1.2)], 5, { ...T(0.55, { emis: 0.1 }), id: beak.id });
  m.push().move(0, 0.3, 1.5).rotX(0.62 * (P.beak || 0)); m.sweep([[0, 0, 0], [0, -0.22, 0.6], [0, -0.12, 1.02]], u => [mix(0.5, 0.2, u), mix(0.36, 0.1, u)], fine ? 7 : 5, { ...NIGHT, id: m.id(), cap: 'ab' }); if (P.beak > 0.15) m.sweep([[0, 0.2, 0.2], [0, 0.16, 0.85]], 0.17, 5, { ...T(0.6, { emis: 0.1 }), id: m.id(), cap: 'b' }); m.pop(); m.pop();
  return m;
}
export function buildCamp(m, g, o = {}) { const y = deck(g); return at(m, g, (m, G) => { floorOf(m, G, y, g); roof(m); rod(m); if (o.hot) for (let i = 0; i < BEDS.length; i++) sway(m, i, 0); }); }
export function buildClay(m, g, o = {}) { if (o.hot) return m; return at(m, g, () => { hearth(m); for (const [x, z, k, a] of POTS) { m.push().move(x, 0, z).rotY(a); jar(m, k); m.pop(); } }); }

// ══ ГОЛОСА ══ слова ничьи: языка не знает никто, и мы его не сочиняем. Слеплено, как оклик из окна (way3_address.js), — связки и рот; но горло одно на всех — птичье: узкое, с хрипом, низа в нём нет. Гамаков четыре, и голоса четыре:
//   старик, женщина, ребёнок, мужчина. [миг, длина, высота с… до, рот с… до, сила, чем начат: 1 — щелчок, 2 — выдох]; ASK — вверх, как спрашивают: конец каждой фразы ждёт ответа
const MOUTH = { a: [820, 1430], e: [600, 2150], i: [400, 2620], o: [590, 1050], u: [430, 930], y: [520, 1600] };
export const SAID = [
  { sec: 1.05, syl: [[0.01, 0.17, 134, 152, 'o', 'a', 0.8, 1], [0.22, 0.13, 150, 139, 'y', 'e', 0.65, 0], [0.4, 0.15, 146, 128, 'u', 'o', 0.75, 2], [0.6, 0.38, 131, 168, 'a', 'y', 1, 1]] },
  { sec: 1.15, syl: [[0.01, 0.12, 232, 251, 'i', 'a', 0.75, 2], [0.17, 0.11, 252, 236, 'a', 'e', 0.7, 0], [0.32, 0.12, 241, 262, 'u', 'a', 0.85, 1], [0.48, 0.1, 258, 232, 'e', 'y', 0.6, 0], [0.64, 0.42, 226, 318, 'o', 'i', 1, 2]] },
  { sec: 0.86, syl: [[0.01, 0.1, 392, 441, 'a', 'i', 0.8, 1], [0.15, 0.1, 398, 437, 'a', 'i', 0.8, 1], [0.34, 0.12, 421, 386, 'u', 'e', 0.7, 0], [0.5, 0.3, 380, 520, 'y', 'a', 1, 0]] },
  { sec: 1.1, syl: [[0.01, 0.24, 166, 178, 'u', 'o', 0.9, 2], [0.31, 0.12, 176, 160, 'a', 'y', 0.7, 1], [0.48, 0.12, 168, 158, 'e', 'a', 0.75, 1], [0.68, 0.36, 152, 196, 'o', 'e', 1, 0]] },
];
const clayOf = ({ sec, syl }) => [sec + 0.12, b => { b.hiss(0.0001, 400, 900, 0.01); for (const [t, , , , , , a, c] of syl) { if (c === 1) b.grit(0.5 * a, 5, 1300, 3600, 0.6, 0.012, Math.max(0, t - 0.014)); else if (c === 2) b.hiss(0.16 * a, 900, 3800, 0.06, Math.max(0, t - 0.04), 0.5, 1.2); } },
  v => { const p = v.R(0.97, 1.04); for (const [t, len, f0, f1, A, B, a] of syl) { const P = MOUTH[A], Q = MOUTH[B], bend = v.R(0.97, 1.05); v.throat({ t, len, f: u => p * mix(f0, f1, smooth(u)) * (1 + (bend - 1) * Math.sin(Math.PI * u)), a: u => a * smooth(u / 0.16) * smooth((1 - u) / 0.34), mouth: [[u => mix(P[0], Q[0], smooth(u * 1.2)), 130, 0.62], [u => mix(P[1], Q[1], smooth(u * 1.2)), 170, 1], [() => 3150, 260, 0.62], [() => 4350, 380, 0.34]], ms: 0.2, air: 0.05, wob: 0.03, skip: () => 0.24 }); } }, 24000];
// треск костра — горлом: щелчки языком, горстями, и сипло под ними
export const CRACK = { sec: 2.5, at: [0.06, 0.16, 0.2, 0.47, 0.78, 0.84, 0.88, 1.2, 1.31, 1.62, 1.66, 1.98, 2.06, 2.3] };
const thick = (R, n, lo, hi, tau, d = 0.6, tilt = 0.5) => Array.from({ length: n }, (_, i) => { const f = lo * (hi / lo) ** ((i + R(0, 1)) / n); return [f, (lo / f) ** tilt * R(0.35, 1) * (R(0, 1) < 0.5 ? -1 : 1), tau * (lo / f) ** d]; });
const crackOf = [CRACK.sec, b => { b.grit(0.45, 120, 1800, 6400, 0.3, 2.4, 0.03).grit(0.9, 20, 1200, 5200, 0.5, 2.3, 0.05).hiss(0.03, 400, 2600, 2.4, 0, 0.3, 0.9, 14); for (const t of CRACK.at) b.grit(1, 2, 1200, 4200, 0.6, 0.012, t); }, v => v.beat(CRACK.at.map(t => [t + v.R(-0.006, 0.006), v.R(0.1, 0.3), v.R(0.3, 0.7)]), [[910, 0.9, 0.006], [1680, 0.8, 0.0045], [2750, 0.55, 0.003], [3900, 0.3, 0.002]]), 24000];
// шаг по доскам — языком: пятка и носок
const TOK = [0.25, b => b.hit(1, [[236, 0.5, 0.02], [541, 0.9, 0.013], [1090, 0.8, 0.009], [2050, 0.45, 0.005]], 1).hit(0.7, thick(b.R, 14, 320, 4600, 0.01, 0.6, 0.4), 0.6).grit(0.3, 8, 900, 3200, 0.5, 0.03).hit(0.4, thick(b.R, 14, 300, 4200, 0.01), 0.8, 0.075)];
const FLUT = [1.4, b => { for (let k = 0; k < 8; k++) { const t = 0.01 + k * 0.155, a = 1 - 0.1 * k; b.hit(0.6 * a, thick(b.R, 12, 110, 1500, 0.013), 4.5, t).hiss(0.7 * a, u => 260 + 300 * u, u => 1500 + 900 * Math.sin(Math.PI * u), 0.09, t, 0.3, 1.5).grit(0.4 * a, 34, 700, 4200, 0.5, 0.07, t); } }];
const spoken = new Map(), clay = [...SAID.map(clayOf), crackOf];
export const _clay = clay, _grain = { 'шаг_попугая': TOK, 'взлёт': FLUT };                       // для проверок
// сказать: n — чей голос (4 — костёр), x, z — в осях стоянки
function utter(E, n, x, z, lv, rate = 1) { if (E.paper || !ready()) return; const [X, Z] = out(x, z), h = hear(E, X, Z, 210); if (!h) return; const key = n + ':' + Math.floor(Math.random() * 3), how = clay[n]; let q = spoken.get(key); if (!q || q.c !== ctx) { const d = mould(key, how[3], Math.random, how), b = ctx.createBuffer(1, d.length, how[3]); b.getChannelData(0).set(d); spoken.set(key, q = { c: ctx, b }); } play(q.b, { lv: lv * h.lv, rate, pan: h.pan, back: h.back * 0.6, top: 6500 }); }

// ══ ЧТО ОН ДЕЛАЕТ ══ говорит: подойдёт по шесту к гамаку, посмотрит на него, скажет — голосом того, чей он, — и ждёт, наклонив голову. Потом следующий. Посмотрит на холодный очаг — и трещит, как трещал очаг.
//   Пришёл человек — замолкает; подвинется поближе и слушает. Встал человек — слышит от него его же шаги, сколько было и с тем же промежутком. Ушёл — и на том месте, где он стоял, теперь тоже кто-то есть: попугай смотрит туда и
//   говорит его шагами. Ночью спит, голова на спине, и бормочет во сне. В дождь и в красный полдень молчит.
export const ROUND = [0, 4, 2, 1, 3], WHOSE = [[-22, 0, -8], [-12, 12, -5], [12, 12, 5], [22, 0, 8], [HEARTH[0], HEARTH[1], 0]], EAR = { HEAR: 165, NEAR: 36, FAR: 48, STOP: 1, GAP: 1.3, TWICE: 9, BORED: 26, MAX: 7 }, GAIT = 3.4;
const S0 = { mode: null, at: 0, t: 0, i: 0, said: false, x: 0, goal: 0, walk: 0, yaw: 0, nod: 0, tilt: 0, ph: 0, marks: [], run: [], stop: 0, heard: false, told: 0, side: 1, you: undefined, spot: null, out: false, n: 0 }, KEY = 'ardet3d_parrot'; export const S = { ...S0 }, forget = () => Object.assign(S, S0, { marks: [], run: [] });
const recall = () => { if (S.you !== undefined) return S.you; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); S.you = v && Array.isArray(v.r) && v.r.length && v.r.every(Number.isFinite) && Number.isFinite(v.x) && Number.isFinite(v.z) ? { x: cl(v.x, -20, 20), z: cl(v.z, -17, 10), r: v.r.slice(0, EAR.MAX - 1).map(q => cl(q, 0.14, 1)) } : null; } catch (e) { S.you = null; } return S.you; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S.you)); } catch (e) { /* не помнится */ } };
const lenOf = r => r.reduce((a, b) => a + b, 0), turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));
// шаг его дня: dt — секунд, p — где странник в осях стоянки: x, z, d — до середины, v — скорость; night, mute — ночь; дождь или полдень; due — сколько до огня. Отдаёт, что прозвучало: [что, сколько спустя]
export function stepParrot(dt, { x, z, d, v = 0, night = false, mute = false, due = Infinity }) {
  const ev = [], t = S.t += dt, go = m => { S.mode = m; S.at = t; S.said = false; }, items = () => (due < 420 ? [4] : [...ROUND, ...(recall() ? [5] : [])]), near = d < (S.mode === 'hush' || S.mode === 'echo' ? EAR.FAR : EAR.NEAR); if (S.mode === null) go(night ? 'sleep' : 'talk');
  if (S.mode === 'gone') return ev; if (due < 150 && S.mode !== 'fly') { go('fly'); ev.push(['fly', 0]); } if (S.mode === 'fly') { if (t - S.at > 9) go('gone'); return ev; }
  // шаги он слышит ещё с дороги: счёт тот же, что под ногами (oversound.js strideOf). Помнит последние, что шли подряд
  if (d < EAR.HEAR && v > 6) { const was = Math.floor(S.ph); S.ph += v * dt / strideOf(v); if (Math.floor(S.ph) > was) { if (t - (S.marks[S.marks.length - 1] ?? -9) > EAR.GAP) S.marks = []; S.marks.push(t); if (S.marks.length > EAR.MAX) S.marks.shift(); S.heard = false; S.told = 0; } S.stop = 0; } else S.stop += dt;
  if (near && !['hush', 'echo'].includes(S.mode) && !(S.out && S.stop > EAR.STOP)) { go('hush'); S.out = false; S.told = 0; S.side = x < 0 ? -1 : 1; }
  if (!near && (S.mode === 'hush' || S.mode === 'echo')) { if (S.run.length) { S.you = { x: S.spot[0], z: S.spot[1], r: S.run }; S.run = []; keep(); } go(night ? 'sleep' : 'talk'); S.i = -1; }
  const e = t - S.at; let look = null, tilt = 0, nod = 0;
  if (S.mode === 'hush') {
    S.goal = cl(x, -POLE.X, POLE.X); look = [x, z]; tilt = (Math.floor(t / 2.3) % 2 ? 1 : -1) * 0.42 * smooth(e / 0.6); if (v < 6) S.spot = [cl(x, -20, 20), cl(z, -17, 10)]; S.spot ||= [0, -12];
    if (S.marks.length > 1 && S.stop > EAR.STOP && Math.abs(S.x - S.goal) < 1.2 && (!S.heard || (S.told === 1 && e > EAR.TWICE))) { S.heard = true; S.told++; S.run = S.marks.slice(1).map((q, i) => +cl(q - S.marks[i], 0.14, 1).toFixed(2)); go('echo'); S.side = -S.side; S.marks.forEach((q, i) => ev.push(['tok', 0.35 + q - S.marks[0], S.told > 1 ? 0.55 : 1])); }
    else if (e > EAR.BORED && S.stop > EAR.STOP) { S.out = true; go(night ? 'sleep' : 'talk'); S.i = -1; }             // стоит и молчит — что ж, здесь все молчат
  } else if (S.mode === 'echo') { look = [x, z]; const u = e - 0.35; for (const q of S.marks) nod = Math.max(nod, pulse(u - (q - S.marks[0]))); tilt = 0.1; if (e > 1 + S.marks[S.marks.length - 1] - S.marks[0]) { go('hush'); } else if (S.stop < 0.1) go('hush'); }
  else if (S.mode === 'sleep') { S.goal = S.x; if (!night && !near) go('talk'); const n = Math.floor(t / 31), u = t - n * 31 - 9 - 14 * roll(n, 4); if (u > 0 && u < 0.3 && S.n !== n && !mute) { S.n = n; ev.push(['say', 0, 0.42, Math.floor(roll(n, 6) * 4)]); } }
  else if (S.mode === 'talk') {
    if (night) { go('sleep'); return ev; } const L = items(), k = S.i < 0 ? (L.includes(5) ? 5 : L[0]) : L[S.i % L.length], you = recall(), [tx, tz, gx] = k === 5 ? [you.x, you.z, cl(you.x * 0.5, -9, 9)] : WHOSE[k]; S.goal = mute ? S.x : gx; look = mute ? null : [tx, tz];
    if (mute) { S.at = t; return turnHead(dt, null, 0, 0), ev; } const len = k === 5 ? lenOf(you.r) + 0.4 : k === 4 ? CRACK.sec : SAID[k].sec, there = Math.abs(S.x - gx) < 0.15, wait = due < 420 ? 0.8 + due / 420 : k === 4 ? 1.8 : 2.7 + 1.5 * roll(S.n + S.i, 3);
    if (!S.said) { if (!there) S.at = t; else if (e > 0.75) { S.said = true; S.at = t; if (k === 5) { let q = 0; ev.push(['tok', 0, 0.9]); for (const r of you.r) ev.push(['tok', q += r, 0.9]); } else ev.push(['say', 0, 1, k]); } }
    else { if (e < len) { nod = k === 5 ? Math.max(pulse(e), ...you.r.map((_, i) => pulse(e - lenOf(you.r.slice(0, i + 1))))) : 0; } else { tilt = (S.i % 2 ? 1 : -1) * 0.5 * smooth((e - len) / 0.4); if (e > len + wait) { S.i = S.i < 0 ? 0 : (S.i + 1) % L.length; S.n++; go('talk'); } } }
    if (k === 4) nod += 0.45;
  }
  // по шесту — боком, лапа за лапой
  const dx = S.goal - S.x, st = Math.sign(dx) * Math.min(Math.abs(dx), GAIT * dt); S.x += st; S.walk += Math.abs(st) / 0.95; if (Math.abs(dx) < 0.02) S.walk = Math.round(S.walk); turnHead(dt, look, nod, tilt); return ev;
}
const pulse = u => (u > -0.03 && u < 0.17 ? 0.42 * Math.sin(Math.PI * (u + 0.03) / 0.2) : 0);
// голова: куда смотрит (в осях стоянки), кивок, наклон. Человека слушает одним глазом, как все попугаи: вполоборота, и клюв виден крючком; отдавая шаги, поворачивается другим. Спит — назад, на спину
export const ONE_EYE = 0.95;
function turnHead(dt, look, nod, tilt) { const asleep = S.mode === 'sleep', side = S.mode === 'hush' || S.mode === 'echo' ? S.side * ONE_EYE : 0, yaw = asleep ? 2.9 : look ? cl(turnTo(Math.atan2(look[0] - S.x, look[1] - POLE.Z) - Math.PI) + side, -2.7, 2.7) : 0, k = 1 - Math.exp(-dt * (asleep ? 2 : 7)); S.yaw += (yaw - S.yaw) * k; S.nod += ((asleep ? 0.55 : nod) - S.nod) * (1 - Math.exp(-dt * 26)); S.tilt += (tilt - S.tilt) * (1 - Math.exp(-dt * 6)); }
// насколько раскрыт клюв сейчас
function beakNow() {
  const e = S.t - S.at; if (S.mode === 'echo') { let q = 0; for (const a of S.marks) q = Math.max(q, pulse(e - 0.35 - (a - S.marks[0])) / 0.42); return 0.7 * q; } if (S.mode !== 'talk' || !S.said) return 0; const L = [...ROUND, 5], k = S.now ?? 0; if (k === 5) { let q = pulse(e), a = 0; for (const r of (S.you || { r: [] }).r) q = Math.max(q, pulse(e - (a += r))); return q / 0.6; } if (k === 4) { let q = 0; for (const a of CRACK.at) q = Math.max(q, pulse((e - a) * 1.4) / 0.42); return 0.55 * q; }
  for (const [a, l, , , A, B, f] of SAID[k].syl) if (e > a && e < a + l) return f * Math.sin(Math.PI * (e - a) / l) ** 0.6 * (/[ao]/.test(A + B) ? 1 : 0.65); return 0;
}
const WHAT = { tok: 'попугай шаг', fly: 'попугай взлетел' };
export function liveCamp(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.12); mem.t = t; const w = (E.wind || 0) * (E.calm ? 0.4 : 1), [ex, ez] = own(E.x, E.z), y0 = deck(g), D = Math.hypot(ex - S.x, ez - POLE.Z), night = !!(E.sky && E.sky.night), ev = dt || S.mode === null ? stepParrot(dt, { x: ex, z: ez, d: Math.hypot(ex, ez), v: E.seam || E.paper ? 0 : E.vel || 0, night, mute: AIR.rain > 0.2 || AIR.noon > 0.1, due: E.due ?? Infinity }) : [];
  if (S.mode === 'talk') { const L = (E.due ?? 1e9) < 420 ? [4] : [...ROUND, ...(S.you ? [5] : [])]; S.now = S.i < 0 ? (L.includes(5) ? 5 : L[0]) : L[S.i % L.length]; }
  const from = out(S.x, POLE.Z); if (!E.paper) for (const [what, after, k = 1, n] of ev) if (what === 'say') utter(E, n, S.x, POLE.Z, 0.05 * k, n === 4 ? 1 : 0.985 + 0.03 * roll(S.n, 8)); else sound(E, WHAT[what], what === 'tok' ? TOK : FLUT, ...from, { R: 170, lv: (what === 'tok' ? 0.06 : 0.05) * k, rate: what === 'tok' ? 1.04 + 0.1 * roll(Math.floor(after * 50), 2) : 1, at: after });
  at(m, g, () => {
    for (let i = 0; i < 4; i++) sway(m, i, (0.012 + 0.06 * w) * Math.sin(t * (1.05 + 0.07 * i) + i * 1.9)); if (S.mode === 'gone') return; const br = 0.5 + 0.5 * Math.sin(t * 2.6);
    if (S.mode === 'fly') { const u = S.t - S.at, h = smooth(u / 0.5), q = u * u * 14 / (1 + u * 0.35); m.push().move(S.x - 0.35 * q, POLE.Y + 2 + 10 * h + u * 5.5, POLE.Z - 24 * smooth(u / 1.2) - 0.9 * q).rotY(Math.PI + 0.38); wingbeat(m, t, D + q); m.pop(); return; }
    const a = S.walk * Math.PI, lift = [Math.max(0, Math.sin(a)) * 0.55, Math.max(0, -Math.sin(a)) * 0.55], asleep = S.mode === 'sleep', blink = Math.floor(t * 8) % 29 === 0; m.push().move(S.x, POLE.Y + 0.4, POLE.Z).rotY(Math.PI + 0.22 * cl(S.yaw, -1, 1)).rotZ(0.05 * Math.sin(a)); bird(m, { yaw: S.yaw * 0.85, nod: S.nod, tilt: S.tilt, beak: beakNow(), br, ruff: asleep || AIR.rain > 0.2 ? 1 : 0, lift: asleep ? [0.7, 0] : lift, shut: asleep || blink ? 1 : 0 }, D); m.pop();
  });
}
// летит: часто машет, голова вперёд
function wingbeat(m, t, D) {
  const n = D < 120 ? 9 : 6, id = m.id(); m.sweep([[0, 0.3, -2.4], [0, 0.1, -1], [0, 0.1, 0.8], [0, 0.35, 2]], u => [0.3, 1, 1.45, 1.1, 0.8][Math.round(u * 4)], n, { ...T(0.6, { emis: 0.14 }), id, cap: 'ab' }); m.push().move(0, 0.75, 2.5).scale(1.1, 1.05, 1.3).lathe([[0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1]], n, { ...BONE, smooth: true, id: m.id() }).pop(); m.sweep([[0, 0.95, 3.5], [0, 0.85, 4.3], [0, 0.1, 4.5]], u => mix(0.55, 0.06, u), 6, { ...NIGHT, id: m.id(), cap: 'a' });
  const f = Math.sin(t * TAU * 5.2); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const q = k / 5, a = 0.15 + 0.85 * f * (0.5 + 0.5 * q), r0 = mix(0.9, 4.4, q), l = mix(3.1, 4, q), b = mix(0.05, 1.05, q), p = [s * (0.9 + r0 * Math.cos(a)), 0.6 + r0 * Math.sin(a), 0.9 - 0.5 * q], e = [p[0] + s * Math.sin(b) * l, p[1] + Math.sin(a) * Math.sin(b) * l, p[2] - Math.cos(b) * l]; const fid = m.id(); for (const c of [1, -1]) m.leaf([p, e], u => 0.62 * (u < 0.9 ? 1 : 0.4), [s * Math.cos(b), 0, Math.sin(b)], [0, c, 0], { ...(k % 2 ? T(0.22, { emis: 0.03 }) : T(0.7, { emis: 0.16 })), id: fid, thin: true, fold: 0.1 }); }
  for (let k = -1; k <= 1; k++) { const fid = m.id(); for (const c of [1, -1]) m.leaf([[k * 0.3, 0.3, -2.2], [k * 0.9, 0.2, -5.6]], 0.42, [1, 0, 0], [0, c, 0], { ...T(0.5, { emis: 0.1 }), id: fid, thin: true, fold: 0.1 }); }
}

// ══ ОГОНЬ ══ издали попугай слышит его раньше странника: в последние минуты трещит одним огнём, потом улетает. Сгорает всё, кроме камней и горшков; помоста нет, и они стоят на земле. Огонь ушёл, всё остыло — и он возвращается на горло
//   большого горшка: гамаков больше нет, говорить не с кем, и над холодным очагом трещит пожар. Самого пожара давно нет, есть копия
const ASH = { AFTER: 220, JAR: 0 }, A0 = { t: null, said: -1, nod: 0 }; export const A = { ...A0 }; let b0 = null, far = 1e9; const passed = () => burnNow() - (b0 ??= burnAt(...CAMP.AT));
// глина и камни очага: пока помост держит, стоят на нём; прогорел — садятся на землю. GONE — через сколько единиц пути огня его нет (тем же счётом, что в мире: test/way3_parrot.mjs)
export const GONE = 72; let was = null;
function pots(m, g) {
  const F = passed(), y0 = deck(g), k0 = cl((F - GONE) / 0.3) ** 2, lay = (x, z, f) => { const [X, Z] = out(x, z), black = burnNow() > burnAt(CAMP.AT[0] + X, CAMP.AT[1] + Z) + 3; m.push().rotY(CAMP.TURN).move(x, mix(y0, g(X, Z) + 0.05, k0), z); f(black); m.pop(); };
  lay(HEARTH[0], HEARTH[1], black => { m.push().move(-HEARTH[0], 0, -HEARTH[1]); m.stamp(part('очаг' + black, q => hearth(q, black))); m.pop(); }); for (const [x, z, k, a] of POTS) lay(x, z, black => { m.rotY(a).scale(k); m.stamp(part('горшок' + black, q => jar(q, 1, black))); });
  if (was !== null && was < GONE && F >= GONE && F - was < 4) for (let i = 0; i < 3; i++) hit({ x: 0, z: far, yaw: 0 }, i ? 'stone' : 'cup', 0, 0, { R: 300, lv: 0.05, rate: 0.55 + 0.12 * i, at: 0.03 + 0.07 * i }); was = F;
}
export function flowAsh(m, g) {
  pots(m, g); if (passed() < ASH.AFTER) return m; const t = AIR.t || 0, n = Math.floor(t / 17), u = t - n * 17 - 2 - 4 * roll(n, 3), [jx, jz, k] = POTS[ASH.JAR], talks = u > 0 && u < CRACK.sec && !AIR.night && !(AIR.rain > 0.2); let q = 0; if (talks) for (const a of CRACK.at) q = Math.max(q, pulse((u - a) * 1.4) / 0.42);
  if (talks && A.said !== n) { A.said = n; if (u < 0.5) utter({ x: 0, z: far, yaw: 0 }, 4, 0, 0, 0.05); } m.push().rotY(CAMP.TURN).move(jx, g(...out(jx, jz)) + 9.2 * k + 0.1, jz - 2.3 * k).rotY(Math.PI - 1.9); const asleep = AIR.night, tilt = talks || asleep ? 0 : 0.45 * (n % 2 ? 1 : -1);
  bird(m, { yaw: asleep ? 2.7 : talks ? 0.15 : 0.5 * Math.sin(t * 0.4), nod: asleep ? 0.5 : 0.35 + 0.2 * q, tilt, beak: 0.55 * q, br: 0.5 + 0.5 * Math.sin(t * 2.6), ruff: asleep ? 1 : 0.25, lift: [0, 0], shut: asleep || Math.floor(t * 8) % 29 === 0 ? 1 : 0 }, Math.min(far, 60)); m.pop(); return m;
}
const { X, Z } = CAMP, turned = ([a, b, c, d]) => { const p = out(a, c), q = out(b, d); return [Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1])].map(v => +v.toFixed(2)); }, spot = (x, z, r) => [...out(x, z).map(v => +v.toFixed(2)), r], FEET = [turned([-27.2, -20.8, -16, 16]), turned([20.8, 27.2, -16, 16]), turned([-24, 24, 9.6, 16.4]), ...[-12, -6, 0, 6, 12].map(x => spot(x, POLE.Z, 3.6)), spot(HEARTH[0], HEARTH[1], 7.2), spot(POTS[0][0], POTS[0][1], 6.2)];
export const ROWS = [
  ['path_parrot', CAMP.AT, {}, buildCamp, 1, [0, 0], FEET, [-38, 38, -30, 34], { live: liveCamp, own: d => (d < 70 ? 0 : d < 240 ? 1 : d < 900 ? 5 : 60), clears: [[-10, 12, 84, 100], [-36, -20, 62, 80], [10, 26, 104, 120], [34, 46, 122, 136]] /* тополя между навесом и дорогой */, lives: [], floor: campFloor, floorBox: turned([-X, X, -TREAD.Z[2], Z]), step: 'wood', view: [90, 10] }],
  ['path_parrot_clay', CAMP.AT, { stone: true, of: 'path_parrot' }, buildClay, 1, [0, 0], [spot(HEARTH[0], HEARTH[1], 7.2), spot(POTS[0][0], POTS[0][1], 6.2)], null, { flow: flowAsh, own: d => { far = d; const F = passed(); return F > GONE - 3 && F < GONE + 3 ? 0 : F < ASH.AFTER ? 12 : d < 200 ? 1 : 12; } }],
];
export const KEYS = [KEY];
