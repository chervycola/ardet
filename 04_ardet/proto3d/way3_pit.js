// ═══════════════════════════════════════
// ЯМА — кольцо 9, юг: закопали в сентябре 1983-го, вскрыли в апреле 2014-го, свалка в Нью-Мексико; до стены огня отсюда триста единиц. Слова автора: «брейнрот — это состояние постоянного нажимания, которое чревато»; «метафоры в нашем устройстве очень важны и двойное дно».
//   Как было. Игру, герой которой то и дело проваливается в ямы и вылезает, вытягивая шею, сделали за пять с половиной недель к Рождеству 1982-го и напечатали с запасом. Сперва раскупали: к концу года продали больше 2,6 млн. Потом понесли обратно: вернули не меньше 669 тысяч, а по словам главы
//   фирмы — около трёх с половиной миллионов из четырёх. В конце сентября 1983 года в Аламогордо свезли больше десятка грузовиков картриджей — около семисот тысяч, как потом говорила фирма, или 728 тысяч, как назвал управляющий, который вёл
//   захоронение; разных игр, — раздавили, ссыпали в яму, а сверху залили бетоном: местные дети уже начали копать. Зрителей не пускали. Фирма отпиралась, рассказ тридцать лет ходил как байка; 26 апреля 2014 года
//   яму вскрыли, подняли около тысячи трёхсот (New York Times, 28.09.1983; NPR, 26.04.2014; The Henry Ford; адреса — в отчёте и карточке). Игра о том, как падают в яму, лежала в яме.
//   Здесь. Бетонная плита в гребне бархана, край отколот; под ним, как окаменелость в обрыве, — пласт битого пластика. В провале горит экран: крошечный и шеястый стоит на дне ямы, тянет шею, смотрит. Дело F — кнопка: жмёшь — поднимается. Перестал —
//   съехал. Дожал до верха — вылез, прошёл десять шагов, и там яма. А песок под тобой всё это время тоже сыпался: он наверху, ты — по грудь, и экран теперь против твоих глаз. Перестал жать — вышел.
//   Огонь прошёл поверху: бетон не горит. Всё, что хранили, сгорело; то, что закопали, — играет.
// Наше: плита у дороги и её отколотый край, пласт у самой поверхности (на деле — метры мусора), телевизор в нём, песок, который уходит из-под жмущего. Фигура и ямы на экране свои: чужих рисунков, имён и знаков здесь нет.
// Свои оси: +z — к дороге, к тому, кто подошёл; +x — вправо от него (в мире — на запад). Ноль — у подошвы обрыва. Чистый модуль (test/way3_pit.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 }, LIT = { tone: 1, code: C.LIT, emis: 2 }, SAND = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });

// Место: крутой северный бок бархана, что смотрит на идущего из городка; до Единственного дерева (road_s8.js) — четыреста пятьдесят. Стояла в восьмом кольце, в ста семидесяти от «Лица на тросе», — развёл 01.01 при сведении.
// AT — подошва обрыва; TOP — верх плиты, LOW — её низ; X — обрыв слева направо; HOLE — провал: [слева, справа, низ, верх, вглубь]; TV — середина экрана; SINK — где стоят: середина и полуширина осыпи, DEEP — на сколько уходят; PUSH — за одно нажатие
export const PT = { AT: [12670, 22004], TOP: 22.4, LOW: 17.3, X: [-25, 23], BOTTOM: -17, HOLE: [-7.6, 7.2, 1.2, 13], TV: [-1, 7.3], SINK: [0, 9], R: 17.5, DEEP: 14, PUSH: 0.55, REACH: 30, STICK: [5, 3.4] };
const own = g0 => { const g = (x, z) => g0(-x, -z); g.tone = g0.tone; return g; };                     // свои оси — мир, повёрнутый на пол-оборота

// ── ПЛИТА ── очерк сверху; перед отколот. Трещины, прутья из скола, кусок, что упал
const EDGE = [[-25, -2], [-20, 1.4], [-14.5, 0.2], [-9, 2.7], [-3.5, 1.3], [1.5, 3.1], [6.5, 1], [11.5, 2.2], [17, -0.6], [22.5, -3]], SLAB = [...EDGE, [23.7, -12.5], [15.5, -20.3], [4.4, -25.3], [-2.8, -32], [-20.6, -33], [-25.7, -17]];
// под плитой: очерк тела, что её держит, — от правого угла назад и кругом
const BASE = [[23, 0], [23.1, -12.1], [15.1, -19.7], [4, -24.7], [-3, -31.4], [-20.3, -32.4], [-25.1, -16.8], [-25, 0]];
export const onSlab = (x, z) => { let s = 0; for (let i = 0; i < SLAB.length; i++) { const [a, b] = SLAB[i], [c, d] = SLAB[(i + 1) % SLAB.length]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s ^= 1; } return !!s; };
function slab(m, G) {
  const { TOP, LOW } = PT, id = m.id(), id2 = m.id(); // верх — веером от середины, чтобы край был ломаным
  const c = [-1, -15], top = (x, z) => TOP - 0.035 * (x + 1) + 0.02 * (z + 15); for (let i = 0; i < SLAB.length; i++) { const [a, b] = SLAB[i], [x, z] = SLAB[(i + 1) % SLAB.length]; m.tri([c[0], top(...c), c[1]], [a, top(a, b), b], [x, top(x, z), z], T(0.62, { id })); }
  for (let i = 0; i < SLAB.length; i++) { const [a, b] = SLAB[i], [x, z] = SLAB[(i + 1) % SLAB.length], front = i < EDGE.length - 1, n = front ? 3 : 1, k = m.id(); for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n, P = (u, h) => { const X = mix(a, x, u), Z = mix(b, z, u), t = top(X, Z), y = mix(LOW, t, h), bump = front && h > 0 && h < 1 ? 0.9 * (roll(i * 7 + Math.round(u * 9), 3) - 0.35) : 0; return [X, y, Z + bump]; }; for (const [h0, h1] of front ? [[0, 0.45], [0.45, 1]] : [[0, 1]]) m.quad(P(u0, h0), P(u1, h0), P(u1, h1), P(u0, h1), T(front ? 0.5 + 0.1 * roll(i * 5 + j, 4) : 0.4, { id: front ? id2 : k, emis: front ? 0.15 + 0.1 * roll(i * 5 + j + (h0 ? 40 : 0), 5) : 0.1 })); } }
  // скол: щебень в бетоне и две-три трещины
  for (let i = 0; i < 46; i++) { const x = mix(EDGE[0][0] + 1, EDGE.at(-1)[0] - 1, roll(i, 6)), y = mix(LOW + 0.6, TOP - 0.7, roll(i, 7)), z = zEdge(x) + 0.5, r = 0.28 + 0.4 * roll(i, 8), a = roll(i, 9) * TAU; m.poly(Array.from({ length: 5 }, (_, k) => [x + Math.cos(a + k / 5 * TAU) * r * (0.7 + 0.5 * roll(i * 5 + k, 10)), y + Math.sin(a + k / 5 * TAU) * r * 0.8, z]), { ...(i % 3 ? T(0.16, { emis: 0.04 }) : BONE), id: id2 }); }
  for (const P of [[[-15, 1], [-14.2, 0.55], [-15.4, 0]], [[1.5, 1], [0.6, 0.6], [1.9, 0.3], [1, 0]], [[12, 1], [12.8, 0.45], [11.9, 0.2]]]) for (let i = 0; i + 1 < P.length; i++) { const [a, u] = P[i], [b, v] = P[i + 1], w = 0.2 * (1 - i * 0.25), z = Math.max(zEdge(a), zEdge(b)) + 0.55; m.quad([b - w, mix(LOW, TOP, v), z], [b + w, mix(LOW, TOP, v), z], [a + w, mix(LOW, TOP, u), z], [a - w, mix(LOW, TOP, u), z], { ...NIGHT, id: id2 }); }
  { const u = m.id(); for (let i = 0; i + 1 < EDGE.length; i++) { const [a, b] = EDGE[i], [x, z] = EDGE[i + 1]; m.quad([a, LOW, -3.4], [x, LOW, -3.4], [x, LOW, z], [a, LOW, b], T(0.26, { id: u })); } }
  const crack = (P, w) => { const q = { ...NIGHT, id: m.id() }; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [x, z] = P[i + 1], l = Math.hypot(x - a, z - b), n = [-(z - b) / l * w, (x - a) / l * w], k = 1 - i / P.length; m.quad([a + n[0] * k, top(a, b) + 0.06, b + n[1] * k], [x + n[0] * k * 0.8, top(x, z) + 0.06, z + n[1] * k * 0.8], [x - n[0] * k * 0.8, top(x, z) + 0.06, z - n[1] * k * 0.8], [a - n[0] * k, top(a, b) + 0.06, b - n[1] * k], q); } }; crack([[1.5, 3], [0, -3], [3.5, -8], [1, -15], [5, -23]], 0.42); crack([[3.2, -7.6], [9, -10], [12, -15]], 0.25); crack([[-14, 0.2], [-15.5, -6], [-12, -12]], 0.3);
  // прутья
  for (let i = 0; i < 7; i++) { const x = -21 + i * 6.3 + 2 * (roll(i, 11) - 0.5), z = zEdge(x) - 0.6, y = mix(LOW, TOP, 0.35 + 0.3 * roll(i, 12)), l = 3.4 + 3.4 * roll(i, 13), b = roll(i, 14) - 0.4; m.tube([[x, y, z], [x + 0.3 * b, y + 0.2, z + l * 0.5], [x + 1.6 * b, y - 1.8 * roll(i, 15) * (i % 3 ? 1 : -0.7), z + l]], 0.26, 4, { ...T(0.2), id: m.id(), cap: true }); }
  // отколотое: лежит у подошвы справа, углом в песке
  { const x = 15.5, z = 9.5; m.push().move(x, G(x, z) + 0.6, z).rotY(0.5).rotX(-0.5).rotZ(0.22); m.taper(-6, -3.4, 5.4, 3.6, -2.6, -5, -3, 5, 2.6, 2.4, T(0.55)); m.pop(); m.push().move(-16, G(-16, 8) + 0.1, 8).rotY(1.2).rotX(0.3); m.taper(-2.4, -1.7, 2, 1.9, -1.2, -1.9, -1.4, 1.8, 1.3, 1.3, T(0.5)); m.pop(); }
}
const zEdge = x => { for (let i = 0; i + 1 < EDGE.length; i++) if (x <= EDGE[i + 1][0]) return mix(EDGE[i][1], EDGE[i + 1][1], (x - EDGE[i][0]) / (EDGE[i + 1][0] - EDGE[i][0])); return EDGE.at(-1)[1]; };

// ── ОБРЫВ ── снизу глина, посередине пласт, сверху песок под плитой; границы волной. S(x, v) — точка лица: v — ряд
const lowOf = x => 2.2 + 1.3 * Math.sin(x * 0.17 + 1) + 0.6 * Math.sin(x * 0.43), upOf = x => 13.6 + 0.9 * Math.sin(x * 0.21 + 2.4) + 0.5 * Math.sin(x * 0.5 + 1), ROWS_Y = [() => PT.BOTTOM, () => -8, () => -2.4, lowOf, x => mix(lowOf(x), upOf(x), 0.25), x => mix(lowOf(x), upOf(x), 0.5), x => mix(lowOf(x), upOf(x), 0.75), upOf, () => PT.LOW + 0.1];
const NX = 20, wallZ = (x, j) => 0.9 * (roll(Math.round(x * 3), j + 21) - 0.5) - (j > 6 ? 0.9 : 0) + (j < 3 ? 0.5 : 0);
function cliff(m) {
  const [x0, x1] = PT.X, [a, b, lo, hi] = PT.HOLE, X = i => mix(x0, x1, i / NX), P = (i, j) => { const x = X(i), y = ROWS_Y[j](x); return [x, y, wallZ(x, j)]; }, ids = [m.id(), m.id(), m.id()], layer = (j, n) => T(j > 6 ? 0.62 : 0.46, { id: ids[j > 6 ? 2 : 0], emis: (j > 6 ? 0.2 : 0.1) + 0.05 * roll(n, j + 28) });
  for (let i = 0; i < NX; i++) for (let j = 0; j < 8; j++) { const A = P(i, j), B = P(i + 1, j), D = P(i + 1, j + 1), E = P(i, j + 1), cx = (A[0] + B[0]) / 2, cy = (A[1] + E[1]) / 2; if (cx > a && cx < b && cy > lo - 1 && cy < hi + 0.6) continue; const mid = j > 2 && j < 7; m.quad(A, B, D, E, mid ? T(0.1 + 0.07 * roll(i * 9 + j, 22), { id: ids[1] }) : layer(j, i)); }
  // бока и тыл: те же слои кругом; больше их под барханом
  for (let i = 0; i + 1 < BASE.length; i++) { const [a1, b1] = BASE[i], [x, z] = BASE[i + 1], n = Math.max(1, Math.round(Math.hypot(x - a1, z - b1) / 4.5)); for (let k = 0; k < n; k++) for (let j = 1; j < 8; j++) { const Q = (u, r) => { const X = mix(a1, x, u), Z = mix(b1, z, u), e = u > 0 && u < 1 ? 0.5 * (roll(i * 9 + Math.round(u * n), r + 24) - 0.5) : 0; return [X + e, ROWS_Y[r](X), i === 0 && !u ? wallZ(x1, r) : i === BASE.length - 2 && u === 1 ? wallZ(x0, r) : Z + e]; }, q = j > 2 && j < 7 ? T(0.1 + 0.06 * roll(k * 9 + j + i * 5, 25), { id: ids[1] }) : layer(j, k + i * 7); m.quad(Q(k / n, j), Q((k + 1) / n, j), Q((k + 1) / n, j + 1), Q(k / n, j + 1), q); } }
  // провал: тёмная ниша, края обломаны
  const Z = -12, o = { ...NIGHT, id: m.id() }, n = 12, rim = Array.from({ length: n }, (_, k) => { const u = (k + 0.5) / n * TAU, c = Math.cos(u), s = Math.sin(u), q = 0.93 + 0.14 * roll(k, 26), p = (v, e) => Math.sign(v) * Math.abs(v) ** e; return [(a + b) / 2 + p(c, 0.6) * (b - a) / 2 * q, (lo + hi) / 2 + p(s, 0.6) * (hi - lo) / 2 * q]; });
  for (let k = 0; k < n; k++) { const [x, y] = rim[k], [u, v] = rim[(k + 1) % n]; m.quad([x, y, 0.4], [u, v, 0.4], [u, v, Z], [x, y, Z], o); const far = (px, py) => [(px - (a + b) / 2) * 1.6 + (a + b) / 2, (py - (lo + hi) / 2) * 1.5 + (lo + hi) / 2]; const [X1, Y1] = far(x, y), [X2, Y2] = far(u, v); m.quad([x, y, 0.45], [X1, Y1, -0.5], [X2, Y2, -0.5], [u, v, 0.45], T(0.12 + 0.06 * roll(k, 27), { id: ids[1] })); } m.poly(rim.map(([x, y]) => [x, y, Z]), o);
}
// картридж: коробочка с наклейкой; flat — раздавлен
function cart(m, k, flat = false) { const w = 0.78, h = 0.62, d = flat ? 0.1 : 0.17, body = k % 7 === 3 ? T(0.55) : k % 3 ? NIGHT : T(0.24), id = m.id(); m.box(-w, -h, -d, w, h, d, { ...body, id }); if (k % 2) m.quad([-w * 0.8, -h * 0.35, d + 0.02], [w * 0.8, -h * 0.35, d + 0.02], [w * 0.8, h * 0.78, d + 0.02], [-w * 0.8, h * 0.78, d + 0.02], { ...(k % 4 === 1 ? BONE : T(0.7)), id: m.id() }); }
function plastic(m) {
  const [a, b, lo, hi] = PT.HOLE, free = (x, y) => !(x > a - 0.6 && x < b + 0.6 && y > lo - 1.2 && y < hi + 0.8);
  for (let i = 0; i < 168; i++) { const side = i % 6 === 5, x = side ? PT.X[1] + 0.2 : mix(PT.X[0] + 0.8, PT.X[1] - 0.8, roll(i, 31)), z = side ? -13 * roll(i, 32) : wallZ(x, 4) + 0.25, v = roll(i, 33), y = mix(lowOf(x) + 0.5, upOf(x) - 0.5, v); if (!side && !free(x, y)) continue; const lie = roll(i, 34) < 0.6; m.push().move(x, y, z); if (side) m.rotY(Math.PI / 2); m.rotZ((lie ? 0.35 : 1.6) * (roll(i, 35) - 0.5) * 2).rotX((lie ? 1.1 : 0.5) * (roll(i, 36) - 0.35)).rotY(0.9 * (roll(i, 37) - 0.5)).scale(1.15 + 0.5 * roll(i, 38)); cart(m, i, roll(i, 39) < 0.35); m.pop(); }
  // сплющенные коробки — светлыми жилами по пласту; шнуры
  for (let i = 0; i < 26; i++) { const x = mix(PT.X[0] + 2, PT.X[1] - 2, roll(i, 41)), y = mix(lowOf(x), upOf(x), (Math.floor(roll(i, 42) * 5) + 0.5) / 5), l = 1.6 + 3 * roll(i, 43); if (!free(x - l, y) || !free(x + l, y)) continue; const z = 0.75, t = 0.12 + 0.12 * roll(i, 44), q = { ...(i % 3 ? T(0.72) : BONE), id: m.id() }; m.quad([x - l, y - t, z], [x + l, y - t + 0.2, z], [x + l * 0.9, y + t + 0.2, z], [x - l * 0.95, y + t, z], q); }
  for (const P of [[[10, 9, 0.8], [11, 6.4, 1.8], [12.6, 5.6, 1.2], [13, 8, 1.6], [15, 7.2, 0.9]], [[-18, 11, 0.8], [-16.8, 8.2, 2], [-15.6, 8.8, 1.1], [-15, 5, 1.7]]]) m.tube(P.flatMap((p, i) => (i + 1 < P.length ? [p, p.map((v, c) => (v + P[i + 1][c]) / 2)] : [p])), 0.16, 4, { ...T(0.5), id: m.id() });
}
// телевизор в нише: ящик, рамка, две ручки, решётка; на пороге рычаг с кнопкой, от него шнур
const SCR = { W: 3.9, H: 3, Z: -0.5 }, px = 0.2;
function box(m) {
  const [cx, cy] = PT.TV, z = SCR.Z, q = T(0.36), x0 = cx - 4.6, x1 = cx + 6.9, y0 = cy - 4, y1 = cy + 4, id = m.id(); m.box(x0, y0, z - 9, x1, y1, z - 0.2, { ...T(0.3), skip: 'f' }); const fr = (a, b, c, d, t) => m.quad([a, c, z + 0.5], [b, c, z + 0.5], [b, d, z + 0.5], [a, d, z + 0.5], { ...T(t), id });
  fr(x0, x1, y0, cy - SCR.H - 0.25, 0.44); fr(x0, x1, cy + SCR.H + 0.25, y1, 0.44); fr(x0, cx - SCR.W - 0.25, cy - SCR.H - 0.25, cy + SCR.H + 0.25, 0.44); fr(cx + SCR.W + 0.25, x1, cy - SCR.H - 0.25, cy + SCR.H + 0.25, 0.44); m.box(x0, y0, z - 0.2, x1, y1, z + 0.49, { ...T(0.3), skip: 'fb' });
  for (const s of [1.5, -0.4]) m.push().move(cx + SCR.W + 1.6, cy + s, z + 0.5).rotX(Math.PI / 2).lathe([[0.62, 0], [0.55, 0.5]], 9, { ...T(0.7), cap: 'u', id: m.id() }).pop(); for (let k = 0; k < 4; k++) m.quad([cx + SCR.W + 0.8, cy - 2.7 + k * 0.38, z + 0.52], [cx + SCR.W + 2.5, cy - 2.7 + k * 0.38, z + 0.52], [cx + SCR.W + 2.5, cy - 2.55 + k * 0.38, z + 0.52], [cx + SCR.W + 0.8, cy - 2.55 + k * 0.38, z + 0.52], { ...NIGHT, id });
  // порог — плоский обломок бетона, на нём рычаг
  const [sx, sz] = PT.STICK, y = PT.HOLE[2] + 0.5; m.push().move(sx - 1.2, y - 1.3, sz - 0.8).rotY(0.12); m.taper(-3.4, -3.2, 3.6, 2.3, -1.4, -3.1, -3, 3.3, 2, 0.95, T(0.52)); m.pop(); m.push().move(sx, y - 0.3, sz - 0.4).rotY(-0.3); m.taper(-1.35, -1.35, 1.35, 1.35, 0, -1.2, -1.2, 1.2, 1.2, 1, NIGHT); m.pop(); m.tube([[sx - 0.6, y + 0.1, sz - 1.8], [sx - 1.8, y - 0.1, sz - 2.9], [cx + 3, y + 0.4, 0]], 0.17, 4, { ...T(0.45), id: m.id() });
}
export function buildPit(m, g0) { const G = own(g0); m.push().rotY(Math.PI); cliff(m); plastic(m); slab(m, G); box(m); m.pop(); return m; }

// ── ПЕСОК ПОД НОГАМИ ── перед провалом земля — наша: с каждым нажатием уходит вниз воронкой. d — на сколько ушла середина
const [FX, FZ] = PT.SINK, WALL = 0.6, reachR = a => { const c = Math.cos(a); return c < 0 ? Math.min(PT.R, (FZ - WALL) / -c) : PT.R; };
const depthAt = (x, z, d) => { const q = ((x - FX) ** 2 + (z - FZ) ** 2) / (PT.R * PT.R); return q < 1 ? d * (1 - q) ** 1.6 : 0; }, inSink = (x, z, e = 0) => z > WALL + e && Math.hypot(x - FX, z - FZ) < PT.R - e;
const RIM = Array.from({ length: 15 }, (_, k) => { const a0 = Math.acos(-(FZ - WALL) / PT.R), a = mix(-a0, a0, k / 14); return [FX + Math.sin(a) * PT.R, FZ + Math.cos(a) * PT.R]; });
export function pitFloor(X, Z, g0) { const x = -X, z = -Z; if (inSink(x, z)) return g0(X, Z) - depthAt(x, z, S.d); if (onSlab(x, z)) return PT.TOP; return undefined; }
const BN = 26, BJ = 7, BOWL = { key: null, P: null };
function bowlAt(G) { const key = G(0, 9) * 7 + G(-9, 14) * 3 + G(8, 4); if (BOWL.key === key) return BOWL.P; BOWL.key = key; return (BOWL.P = Array.from({ length: BN }, (_, k) => Array.from({ length: BJ + 1 }, (_, j) => { const a = k / BN * TAU, r = reachR(a) * (j / BJ) ** 0.85, x = FX + Math.sin(a) * r, z = Math.max(WALL - 0.3, FZ + Math.cos(a) * r); return [x, G(x, z) + (j === BJ ? 0.03 : 0), z, depthAt(x, z, 1)]; }))); }
function bowl(m, G, tone, dark) {
  const id = 251, B = bowlAt(G), P = (k, j) => { const [x, y, z, q] = B[k % BN][j]; return [x, y - q * S.d, z]; }, o = Array.from({ length: BJ }, (_, j) => SAND(dark ? 0.06 : cl(tone - 0.012 * S.d * (1 - j / BJ), 0.08, 1), { id }));
  for (let k = 0; k < BN; k++) for (let j = 0; j < BJ; j++) { const A = P(k, j), C1 = P(k, j + 1), D = P(k + 1, j + 1), E = P(k + 1, j); if (j) m.quad(A, C1, D, E, o[j]); else m.tri(A, C1, D, o[j]); }
}

// высыпались к подошве: лежат на песке и съезжают вместе с ним
function spill(m, G) { for (let i = 0; i < 17; i++) { const s = roll(i, 51) < 0.5 ? -1 : 1, x0 = s * (9 + 12 * roll(i, 52)), z0 = 1.5 + 6 * roll(i, 53), q = depthAt(x0, z0, S.d), k = 0.3 * q / PT.DEEP, x = mix(x0, FX, k), z = mix(z0, FZ, k), lean = Math.min(0.7, q * 0.09), a = Math.atan2(FX - x0, FZ - z0); m.push().move(x, G(x, z) - depthAt(x, z, S.d) + 0.16 + 0.3 * lean, z).rotY(a).rotX(lean).rotY(TAU * roll(i, 54) - a).rotX(-Math.PI / 2 + 0.5 * (roll(i, 55) - 0.5)).scale(1.25); cart(m, i * 2 + 1); m.pop(); } }

// ── ИГРА ── сетка крупных точек: W × H; земля светлая, яма в ней чёрная. h — на сколько точек он поднялся, neck — шея
export const GM = { W: 39, H: 30, GROUND: 22, FLOOR: 4, L: 13, R: 26, DEPTH: 18, WALK: 0.085 };
const S = { t: null, d: 0, to: 0, h: 0, v: 0, press: -1e9, n: 0, mode: 'pit', at: 0, x: 19, neck: 0, down: 0, best: 0, thud: -1e9 };
export const _S = S, START = { ...S }, forget = () => Object.assign(S, START);
// шаг игры: pressed — нажали сейчас, near — жмёт тот, кто стоит на песке
export function gameStep(t, dt, pressed, near) {
  const ev = []; if (pressed) { S.n++; S.press = t; ev.push('push'); if (near) S.to = Math.min(PT.DEEP, S.to + PT.PUSH); } const idle = t - S.press;
  if (S.mode === 'pit') {
    if (pressed) { S.h = Math.min(GM.DEPTH, S.h + 1.02); S.v = 0; } else if (idle > 0.5) { S.v = idle > 1.3 ? S.v + 90 * dt : 2.2; const h0 = S.h; S.h = Math.max(0, S.h - S.v * dt); if (h0 > 0 && S.h === 0) { if (h0 > 0.02 && S.v > 6) { ev.push('thud'); S.thud = t; } S.v = 0; } }
    S.best = Math.max(S.best, S.h); if (S.h >= GM.DEPTH) { S.mode = 'walk'; S.at = t; S.x = GM.R + 2; ev.push('out'); }
    const q = (t * 0.19) % 1, look = idle > 2.5 && S.h === 0 ? smooth((q - 0.3) / 0.14) * (1 - smooth((q - 0.8) / 0.1)) : 0, want = idle < 0.9 ? 1.2 + 4.2 * Math.exp(-idle * 4.2) : 4.6 * look; S.neck += (want - S.neck) * (1 - Math.exp(-dt * 16));
  } else if (S.mode === 'walk') { // вышел — прошёл — край экрана — следующий экран, а посреди него яма
    const k = Math.floor((t - S.at) / GM.WALK), x = GM.R + 2 + k; S.neck += (0.8 - S.neck) * (1 - Math.exp(-dt * 10)); S.x = x < GM.W - 2 ? x : x - GM.W + 4; if (x >= GM.W - 2 && S.x > GM.L + 1) { S.mode = 'fall'; S.at = t; S.x = (GM.L + GM.R) / 2; S.v = 0; ev.push('fall'); }
  } else { S.v += 95 * dt; S.h = Math.max(0, S.h - S.v * dt); S.neck = Math.min(5, S.neck + 20 * dt); if (S.h === 0) { S.mode = 'pit'; S.v = 0; S.press = t; S.thud = t; S.best = 0; ev.push('thud'); } }
  if (S.mode === 'pit') S.x = (GM.L + GM.R) / 2; S.d += (S.to - S.d) * (1 - Math.exp(-dt * 5)); S.down = pressed ? 1 : Math.max(0, S.down - dt * 7); return ev;
}
function play(m, t) {
  const [cx, cy] = PT.TV, z = SCR.Z + 0.3, X = x => cx - SCR.W + x * px, Y = y => cy - SCR.H + y * px, dark = { ...NIGHT, id: m.id() }, lit = { ...LIT, id: dark.id }, r = (x0, y0, x1, y1, o, e = 0.02) => m.quad([X(x0), Y(y0), z + e], [X(x1), Y(y0), z + e], [X(x1), Y(y1), z + e], [X(x0), Y(y1), z + e], o); m.quad([X(0), Y(0), z], [X(GM.W), Y(0), z], [X(GM.W), Y(GM.H), z], [X(0), Y(GM.H), z], dark);
  // земля уступами: яма книзу чуть уже
  r(0, 0, GM.W, GM.FLOOR, lit); const step = 3, n = 6; for (let k = 0; k < n; k++) { const y0 = GM.FLOOR + k * step, e = Math.round((n - 1 - k) * 0.5); r(0, y0, GM.L + e, y0 + step, lit); r(GM.R - e, y0, GM.W, y0 + step, lit); } for (const [x, y] of [[4, 27], [11, 25], [30, 28], [35, 25]]) r(x, y, x + 1, y + 1, lit);
  // он: ноги, тело, шея, голова с глазом. Стоит на целой точке — так ходят по экрану
  const y = Math.round(S.mode === 'walk' ? GM.GROUND : GM.FLOOR + S.h), x = Math.round(S.x), leg = S.mode === 'walk' ? Math.floor((t - S.at) / GM.WALK) % 2 : 0, ne = Math.round(S.neck), q = (t * 0.19) % 1, face = S.mode === 'walk' ? 1 : q > 0.46 && q < 0.6 ? -1 : 1, squash = S.mode === 'pit' && t - S.thud < 0.16 ? 1 : 0; r(x - 2 + (leg ? 1 : 0), y, x - 1 + (leg ? 1 : 0), y + 1, lit); r(x + 1 - (leg ? 1 : 0), y, x + 2 - (leg ? 1 : 0), y + 1, lit); r(x - 2 - squash, y + 1, x + 2 + squash, y + 4 - squash, lit); r(x - 1, y + 4 - squash, x + 1, y + 5 + ne - squash, lit); const hy = y + 5 + ne - squash; r(x - 2 + (face < 0 ? -1 : 0), hy, x + 2 + (face > 0 ? 1 : 0), hy + 2, lit); r(face > 0 ? x + 1 : x - 2, hy + 1, face > 0 ? x + 2 : x - 1, hy + 2, dark, 0.04);
}
function stick(m, t) { const [sx, sz] = PT.STICK, y = PT.HOLE[2] + 0.5; m.push().move(sx, y + 0.7, sz - 0.4).rotY(-0.3); m.push().rotZ(0.05 - 0.12 * S.down); m.tube([[0.15, 0, 0], [0.15, 1.9, 0]], u => 0.3 - 0.06 * u, 6, { ...NIGHT, id: m.id(), cap: true }); m.pop(); m.push().move(-0.78, -0.08 * S.down, 0.76).lathe([[0.3, 0], [0.3, 0.3], [0.2, 0.36]], 9, { ...RED, cap: 'u', smooth: true, id: m.id() }).pop(); m.pop(); }

// ── ЗВУК ── кнопка; песок; игра — одним дешёвым голосом: вверх, вниз, стук о дно
const square = (f, sec) => b => { const M = []; for (const k of [1, 3, 5, 7]) M.push([f * k, 1 / k, sec]); return b.hit(1, M, 0.3); };
export const SND = {
  click: [0.08, b => b.hit(1, [[1240, 0.8, 0.005], [2300, 0.6, 0.004], [480, 0.6, 0.009]], 0.5)], sand: [0.7, b => b.hiss(1, 380, 2700, 0.62, 0, 0.18, 1.5).grit(0.3, 60, 900, 4800, 0.3, 0.5)], up: [0.16, square(220, 0.05)], thud: [0.2, b => b.hit(1, [[82, 1, 0.05], [164, 0.5, 0.03], [246, 0.3, 0.02]], 3)],
  fall: [0.5, b => { for (let k = 0; k < 9; k++) b.hit(0.9 - 0.05 * k, [[560 * 0.84 ** k, 1, 0.03], [1680 * 0.84 ** k, 0.33, 0.02]], 0.3, k * 0.05); }], out: [0.4, b => { for (const [k, f] of [330, 415, 494].entries()) b.hit(0.8, [[f, 1, 0.05], [f * 3, 0.33, 0.03]], 0.3, k * 0.09); }],
};
const say = (E, k, o) => { if (!E.paper && !E.seam) sound(E, 'pit-' + k, SND[k], -PT.TV[0], 0, { R: 130, ...o }); };

// ── ЖИВОЕ ──
// песчинки: съезжают к ногам после нажатия
function grains(m, G, t) { const u = t - S.press; if (u > 1.3 || S.to < 0.3) return; const o = SAND(0.85, { id: 251 }); for (let k = 0; k < 30; k++) { const v = u / (0.7 + 0.6 * roll(k, 61 + S.n % 7)); if (v >= 1) continue; const a = TAU * roll(k, 62 + S.n % 5), R = reachR(a), r = R * mix(0.95, 0.22, v * (0.5 + 0.5 * roll(k, 63))), x = FX + Math.sin(a) * r, z = Math.max(WALL + 0.2, FZ + Math.cos(a) * r), y = G(x, z) - depthAt(x, z, S.d) + 0.12, l = 0.9 + 1.1 * roll(k, 64), dx = Math.sin(a) * l, dz = Math.cos(a) * l; m.tri([x - dz * 0.12, y, z + dx * 0.12], [x + dx, y + 0.35, z + dz], [x + dz * 0.12, y, z - dx * 0.12], o); } }
export function livePit(m, tk, E, g0, mem) {
  const G = own(g0), t = tk / 60, ex = -E.x, ez = -E.z, D = Math.hypot(ex - FX, ez - FZ); if (S.t === null || t < S.t || t - S.t > 20) { S.t = t; S.d = S.to = 0; S.h = 0; S.mode = 'pit'; } const dt = cl(t - S.t, 0, 0.25); S.t = t; const age = E.deed ?? Infinity, pressed = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4; mem.age = age;
  if (D > 45) S.to = Math.max(0, S.to - dt * (D > 90 ? 6 : 0.8)); const near = inSink(ex, ez, 0.5); for (let k = Math.ceil(dt / 0.034) || 1, i = 0; i < k; i++) for (const e of gameStep(t - dt + dt * (i + 1) / k, dt / k, pressed && !i, near)) { if (e === 'push') { say(E, 'click', { lv: 0.05 }); if (S.mode === 'pit') say(E, 'up', { lv: 0.022, rate: 1 + S.h / GM.DEPTH }); if (near && S.to < PT.DEEP) say(E, 'sand', { lv: 0.05, rate: 0.85 + 0.3 * roll(S.n, 71) }); } else say(E, e, { lv: e === 'thud' ? 0.06 : 0.03 }); }
  if (D > 1200) return; m.push().rotY(Math.PI); bowl(m, G, g0.tone ?? 0.34); if (D < 700) spill(m, G); if (D < 140) grains(m, G, t); play(m, t); if (D < 260) stick(m, t); m.pop();
}
// огонь прошёл поверху: земля чёрная, а под плитой всё то же. Нажать больше нечего — он тянет шею сам
const EAR = { tk: 0 }, burnt = () => burnNow() > burnAt(PT.AT[0], PT.AT[1] - 9);
export function flowPit(m, g0) { const t = EAR.tk / 60; if (S.t === null) S.t = t; const dt = cl(t - S.t, 0, 0.25); S.t = t; S.to = Math.max(0, S.to - dt); gameStep(t, dt, false, false); m.push().rotY(Math.PI); bowl(m, own(g0), g0.tone ?? 0.34, burnt()); spill(m, own(g0)); play(m, t); stick(m, t); m.pop(); return m; }
const listen = (m, tk) => { EAR.tk = tk; };

// ── УПОРЫ ── обрыв держит снизу, на плиту заходят с гребня; обломки
const rect = (x0, x1, z0, z1, top) => [-x1, -x0, -z1, -z0, ...(top === undefined ? [] : [top])], FEET = [rect(PT.X[0] - 1, PT.X[1] + 1, -3, 3.4, 17), rect(PT.X[1] - 2, PT.X[1] + 3, -12, 0, 15), rect(2, 8.4, 2, 6, 9), [-15.5, -9.5, 7.4], [16, -8, 3]];
// жмёт тот, кто смотрит на экран, а не под руку: рычаг сбоку, и с середины песка он вне кадра. Прицел считает по горизонтали — песок ушёл, а кнопка всё под пальцем. near, times — где встать и сколько раз нажать тому, кто идёт сам (autorun.js)
export const ROWS = [
  ['path_pit', PT.AT, { stone: true }, buildPit, 1, [0, 0], FEET, [-30, 32, -30, 36], { view: [-44, -8], live: livePit, lives: [], flow: flowPit, own: d => (d < 420 ? 0 : d < 1200 ? 6 : 60), glow: { build: listen, every: () => 0 }, holes: [['p', ...RIM.map(([x, z]) => [-x, -z])]], floor: pitFloor, floorBox: [-26, 27, -28, 35], step: 'sand', press: [{ x: -PT.TV[0], z: -1, y: PT.TV[1], r: 11, size: 11, reach: PT.REACH, near: 12, times: 30, from: Math.PI }] }],
];
// что помнит о страннике: ничего
export const KEYS = [];
