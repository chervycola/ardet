// ═══════════════════════════════════════
// КОНЬ ПОД ЗОНТОМ — путь «Пустое место», кольца 1 и 2, восток (Санчи, I век до н. э.). Закон дня — weave/PHILOSOPHY_MAP.md §0¼; общее для дорог — roadkit.js
//   Как было: восточные ворота первой ступы в Санчи, середина лицевой балки — уход из дворца. Самого царевича там не вырезали: конь Кантхака идёт без всадника, копыта ему поддерживают якши, и с каждым разом он выше над землёй; над седлом конюх
//   Чхандака держит царский зонт — «чтобы было видно, что Сиддхартха на коне». Один и тот же конь вырезан несколько раз подряд. Справа зонт уже над двумя подошвами: он сошёл. И последний конь идёт обратно, по земле и без зонта
//   (en.wikipedia.org/wiki/Sanchi, Eastern Gateway, «Front architrave»; «четыре раза — конём без всадника», lonelyplanet.com, Eastern Gateway). Ворота ставили между 50 годом до н. э. и I веком (там же). Почему его не изображали, спорят.
//   В рассказе конь, вернувшись, умер: не вынес (en.wikipedia.org/wiki/Great_Renunciation).
//   В двухстах единицах отсюда — застава, с которой уехал на запад Лао-цзы (ar_12). По даосской легенде («Хуаху-цзин», около 300 года) он дошёл до Индии и обратил Будду, а то и сам им стал; книгу потом велели уничтожить (en.wikipedia.org/wiki/Huahujing). Рядом они встали случайно.
//   Что видно: за воротами городка, у дороги — белый конь, белый и ночью, осёдлан, седло пустое. Над седлом зонт, и его никто не держит: древко кончается в воздухе, на высоте руки. Копыта земли не касаются, и не слышно ничего. Зонт клонится за солнцем: тень его весь
//   день лежит на седле.
//   Что случается: подошёл и встал — зонт поднимается с места и встаёт над тобой. Тень теперь твоя. Конь опускает голову к твоим ногам. Идёшь — зонт идёт следом; отошёл от коня — он постоит и вернётся. Странника мы не видим никогда: он и сам
//   пустое место, и зонт в этом разбирается.
//   Дальше по дороге — каменное сиденье, и тот же зонт над ним (path_seat.js). А за ним, во втором кольце, тот же конь идёт домой: копыта на земле, голова низко, на седле — сложенная одежда и тюрбан. Поднимет голову, посмотрит — не в лицо, выше, туда, где
//   бывает зонт, — и опустит. Кто стоял под зонтом, того он узнаёт: кланяется и не поднимает головы, пока тот рядом. Кто не стоял, видит просто лошадь.
//   Огонь: первый конь уходит раньше, как всё живое, — вверх и прочь, шагом, пока не станет с искру. Зонт остаётся и клонится уже не от солнца, а от огня. Шёлк, белый с изнанки, он съедает клин за клином — остаются шестнадцать спиц над пеплом, и белый пепел под ними лёг, как падал: колесом.
//   А для второго гореть начинает там, куда он шёл: дома. Он поднимает голову, смотрит, поворачивает — сложенная одежда и тюрбан съезжают с седла — и уходит по дороге назад, на восток, где оставил хозяина. На пепле от них — бусы, камень, серьги.
//   Стоит он под стеной пещерного храма (ar_29), и храм тот не построен, а вынут из скалы. Дорога, по которой он уходит, в девятом кольце приходит к пустой нише (path_niche)
// Наше: что зонт держится сам и ходит; что он пережил пожар спицами; одежда на седле (в рассказе украшения уносит конюх) и поворот назад; ростом всё в натуру, зонт — тот же, что у сиденья.
// Свои оси коня: +z — куда идёт, +x — левый бок; ноль — под седлом на земле. В мире повёрнут на TURN. Чистый модуль (test/way3_horse.mjs)
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { burnNow, burnAt, burnsAt, timeOf } from './burn.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { SEAT, umbrella } from './path_seat.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const at4 = (L, u) => { const q = cl(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)); return mix(L[i], L[i + 1], q - i); };

const made = new Map(), part = (k, f) => { let q = made.get(k); if (!q) { q = new Mesh(); f(q); made.set(k, q); } return q; };

// шкура костью, одна на день и ночь; лепит её только тень — под брюхом, под горлом, под скулой, с изнанки ног: штрихом вдоль. Кольцами он к ночи печатался зеброй
const HIDE = BONE, UNDER = T(0.97, { emis: 0.34 }), shade = (...K) => k => (K.includes(k) ? UNDER : HIDE);

// ── КОНЬ ── копыта на y = 0; в холке двадцать две единицы — полтора метра. Такой, как его резали там: крут в шее, круглый в крупе, грива стрижена щёткой
// тело от крупа к груди: [z, верх, низ, полуширина]
const BODY = [[-15, 18.6, 15.6, 1], [-14.2, 20.6, 13, 3.4], [-12, 22.2, 11.4, 4.9], [-8.6, 22.9, 10.7, 5.5], [-4.8, 21.8, 10.6, 5.2], [-0.8, 20.9, 9.9, 5.5], [3.2, 21, 9.5, 5.5], [6.8, 22.2, 9.6, 5], [9.8, 22.4, 10.4, 4.7], [12.2, 20.6, 11.6, 4.2], [14, 18.4, 13.2, 2.9], [14.8, 16.8, 14.8, 1]];
const hoop = ([z, t, b, w], n) => { const cy = (t + b) / 2, h = (t - b) / 2; return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(s) * Math.abs(s) ** 0.9 * w, cy + c * h, z]; }); };
// шея: низ и верх её оси; bow 0 — круто поднята, 1 — голова у земли
const NECK = bow => { const a = mix(0.6, 2.24, bow), L = mix(15, 14.4, bow), B = [0, 17.8, 9.6], d = (q, l) => [Math.cos(q) * l, Math.sin(q) * l], m1 = d(mix(0.2, 1.95, bow), L * 0.5), e = d(a, L); return { B, M: [0, B[1] + m1[0], B[2] + m1[1] + mix(1.3, 0.3, bow)], E: [0, B[1] + e[0] + mix(0.8, 0, bow), B[2] + e[1] + mix(0.6, 0, bow)] }; };
// ноги: [поперёк, вдоль] радиусы по точкам сверху вниз; точки — [z, y]
const FORE = [[0.3, 0.8], [1.25, 2.5], [1.6, 2.5], [1.35, 1.7], [1.25, 1.45], [0.85, 1], [0.8, 0.95], [1.05, 1.25], [0.85, 0.95], [1.3, 1.5], [1.55, 1.9]], HIND = [[0.3, 1], [1.5, 3.4], [2.1, 3.9], [1.75, 2.6], [1.15, 1.7], [1.15, 1.5], [0.9, 1.15], [1.1, 1.3], [0.9, 1], [1.3, 1.5], [1.55, 1.9]];
// позы: шаг (поднята правая передняя) и стойка усталого (левая задняя — на зацепе)
export const WALK = { k: 'шаг', legs: [[3.1, FORE, [[8.6, 20.6], [9.3, 16.8], [9.8, 13], [10.1, 9.6], [10.2, 7.2], [9.9, 5.6], [9.7, 3.9], [9.7, 2.7], [10.3, 1.7], [10.6, 1.1], [11, 0]]], [-3.1, FORE, [[9, 20.6], [9.9, 17], [11.2, 13.6], [13.4, 11.4], [15.2, 10.4], [14.9, 8.7], [14.5, 7], [14.1, 5.9], [13.2, 5.1], [12.5, 4.9], [11.5, 4.4]]], [3.4, HIND, [[-10.4, 21], [-9.8, 17.8], [-9.6, 14.2], [-11.4, 11.2], [-14, 9], [-14.9, 8], [-15.2, 5.6], [-15.4, 3.1], [-14.8, 2], [-14.3, 1.3], [-13.7, 0]]], [-3.4, HIND, [[-10, 21], [-9, 17.8], [-7.4, 14], [-7.5, 11], [-9.2, 8.8], [-9.4, 7.6], [-8.2, 5.2], [-7.2, 3], [-6.4, 2], [-5.9, 1.3], [-5.2, 0]]]] };
export const STAND = { k: 'стойка', legs: [[3.1, FORE, [[8.6, 20.6], [9.3, 16.8], [9.7, 13], [9.8, 9.6], [9.9, 7.2], [9.7, 5.6], [9.5, 3.9], [9.5, 2.7], [10.1, 1.7], [10.4, 1.1], [10.8, 0]]], [-3.1, FORE, [[8.6, 20.6], [9.2, 16.8], [9.2, 13], [9, 9.6], [8.9, 7.2], [8.6, 5.6], [8.3, 3.9], [8.2, 2.7], [8.8, 1.7], [9.1, 1.1], [9.5, 0]]], [3.4, HIND, [[-10.4, 20.8], [-9.4, 17.2], [-8.4, 13.4], [-8.8, 10.2], [-10.6, 8], [-10.9, 7], [-10.3, 4.9], [-9.8, 3], [-10, 2.1], [-10, 1.6], [-9.9, 0.2]]], [-3.4, HIND, [[-10.4, 21], [-9.7, 17.8], [-9.4, 14.2], [-10.6, 11.2], [-12.8, 9], [-13.3, 8], [-13.2, 5.6], [-13.1, 3.1], [-12.5, 2], [-12, 1.3], [-11.4, 0]]]] };
// ── ШАГ ── две кости и бабка: копыто ставит и не скользит; переднее колено гнётся вперёд, скакательный сустав — назад. q — доля хода
export const GAIT = { STEP: 20, DUTY: 0.6, UP: [4.4, 3.4], AT: [0.25, 0.75, 0, 0.5], MID: [0.6, -1.4] };
const bone = (p, a, b, A, B) => { const dz = b[0] - a[0], dy = b[1] - a[1], l = dz * dz + dy * dy, Dz = B[0] - A[0], Dy = B[1] - A[1], c = (Dz * dz + Dy * dy) / l, s = (Dy * dz - Dz * dy) / l, z = p[0] - a[0], y = p[1] - a[1]; return [A[0] + c * z - s * y, A[1] + s * z + c * y]; };
export function stepLeg(P, hind, q) {
  const u = q - Math.floor(q), on = u < GAIT.DUTY, v = cl((u - GAIT.DUTY) / (1 - GAIT.DUTY)), S = GAIT.STEP * GAIT.DUTY / 2, h = hind ? 1 : 0, A = P[1], K0 = P[4], F0 = P[7], H0 = P[10], F = [A[0] + GAIT.MID[h] + (on ? mix(S, -S, u / GAIT.DUTY) : mix(-S, S, smooth(v))), F0[1] + (on ? 0 : GAIT.UP[h] * Math.sin(Math.PI * v))];
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), d = len(A, F), k = Math.max(1, d / ((len(A, K0) + len(K0, F0)) * 0.998)), a = len(A, K0) * k, b = len(K0, F0) * k, c = cl((a * a + d * d - b * b) / (2 * a * d), -1, 1), e = [(F[0] - A[0]) / d, (F[1] - A[1]) / d], n = hind ? [e[1], -e[0]] : [-e[1], e[0]], r = a * Math.sqrt(1 - c * c), K = [A[0] + e[0] * a * c + n[0] * r, A[1] + e[1] * a * c + n[1] * r];
  const t = on ? 0 : -1.1 * Math.sin(Math.PI * v ** 0.8), ct = Math.cos(t), st = Math.sin(t), hz = H0[0] - F0[0], hy = H0[1] - F0[1], H = [F[0] + hz * ct - hy * st, F[1] + hz * st + hy * ct]; return P.map((p, i) => (i < 2 ? p : i < 5 ? bone(p, A, K0, A, K) : i < 8 ? bone(p, K0, F0, K, F) : bone(p, F0, H0, F, H)));
}
// поза на ходу: q — сколько шагов прошёл, k — 0 стоит, 1 идёт
export const striding = (q, k = 1) => ({ legs: STAND.legs.map(([x, R, P], i) => [x, R, stepLeg(P, i > 1, q + GAIT.AT[i]).map((p, j) => [mix(P[j][0], p[0], k), mix(P[j][1], p[1], k)])]) });
const legRings = (x, R, P, n = 7) => P.map(([z, y], j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tz = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, [rx, rz] = R[j], flat = j === P.length - 1; return Array.from({ length: n }, (_, k) => { const q = k / n * TAU, c = Math.cos(q) * rz; return [x * [0.4, 0.84, 1.06][Math.min(j, 2)] * (j > 2 ? 1.05 - 0.005 * j : 1) + Math.sin(q) * rx, y + c * (flat ? 0 : tz), z + c * (flat ? 1 : -ty)]; }); });
// голова в своих осях: ноль — затылок, +z — к губам; кольца [z, полуширина, верх, низ, сдвиг]
const HEAD = [[-1.8, 1.5, 1.4, 2.2, 0.2], [0.4, 2.1, 2, 3.1, 0], [2.8, 2.2, 1.95, 3.5, -0.2], [5.2, 1.75, 1.6, 2.5, -0.2], [7.8, 1.35, 1.3, 1.75, -0.1], [9.9, 1.45, 1.35, 1.7, 0], [11.2, 1.1, 1, 1.2, 0], [11.7, 0.4, 0.3, 0.4, 0]], headAt = z => { let i = 0; while (i < HEAD.length - 2 && z > HEAD[i + 1][0]) i++; const k = (z - HEAD[i][0]) / (HEAD[i + 1][0] - HEAD[i][0]); return HEAD[i].map((v, c) => mix(v, HEAD[i + 1][c], k)); };
function headForm(m) {
  m.loft(HEAD.map(([z, w, u, d, c]) => Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU, y = Math.cos(a); return [Math.sin(a) * w, c + y * (y > 0 ? u : d), z]; })), { ...HIDE, id: m.id(), hatch: 'along', gores: shade(4, 5), cap: 'ab' });
  for (const s of [-1, 1]) { m.push().move(s * 2.02, 0.75, 2.1).rotY(s * 1.3); m.poly(Array.from({ length: 10 }, (_, k) => [Math.cos(k / 10 * TAU) * 0.9, Math.sin(k / 10 * TAU) * 0.55, 0.08]), { ...NIGHT, id: m.id() }); m.poly(Array.from({ length: 5 }, (_, k) => [0.22 * s + Math.cos(k / 5 * TAU) * 0.18, 0.18 + Math.sin(k / 5 * TAU) * 0.15, 0.13]), { ...BONE, id: m.id() }); m.pop(); m.push().move(s * 1.16, 0.3, 10.4).rotY(s * 0.9); m.poly(Array.from({ length: 7 }, (_, k) => [Math.cos(k / 7 * TAU) * 0.32, Math.sin(k / 7 * TAU) * 0.45, 0.06]), { ...NIGHT, id: m.id() }); m.pop(); }
  // уздечка: налобник, нахрапник, щёчный ремень, бляхи. Повод никто не держит
  const o = { ...NIGHT, id: m.id() }; for (const z of [0.9, 7.2]) { const [, w, u, d, c] = headAt(z); m.loft([z - 0.24, z + 0.24].map(q => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, y = Math.cos(a); return [Math.sin(a) * (w + 0.14), c + y * ((y > 0 ? u : d) + 0.14), q]; })), o); } for (const s of [-1, 1]) { m.tube([[s * 2.25, 0.1, 1], [s * 2.1, -0.4, 4], [s * 1.55, -0.3, 7.2]], 0.17, 3, o); m.push().move(s * 1.55, -0.5, 7.4).rotY(s * Math.PI / 2).lathe([[0.55, -0.1], [0.6, 0.1], [0.3, 0.22], [0, 0.24]], 8, { ...BONE, smooth: true, id: m.id() }).pop(); }
}
// bow — насколько опущена голова; br — вдох; ear — уши назад; tail — куда махнул; turn — повернул голову (влево +); load — что на седле
export function horse(m, pose = WALK, { bow = 0, br = 0, ear = 0, tail = 0, turn = 0, load = null } = {}) {
  m.push().move(0, 16, 0).scale(1 + br, 1 + 0.6 * br, 1).move(0, -16, 0); m.stamp(part('тело', q => { q.loft(BODY.map(v => hoop(v, 14)), { ...HIDE, id: q.id(), hatch: 'along', gores: shade(5, 6, 7, 8), cap: 'ab' }); tack(q); })); if (load) m.stamp(part('вьюк', load)); m.pop();
  const legs = q => { for (const [x, R, P] of pose.legs) { const L = legRings(x, R, P), n = L.length - 1; q.loft(L.slice(0, n).reverse(), { ...HIDE, id: q.id(), hatch: 'along', gores: x > 0 ? shade(4, 5) : shade(1, 2) }); q.loft([L[n], L[n - 1]], { ...T(0.16), id: q.id(), cap: 'a' }); } }; if (pose.k) m.stamp(part('ноги' + pose.k, legs)); else legs(m);
  // шея и голова — одним поворотом вокруг холки; грива — щёткой по гребню
  const { B, M, E } = NECK(bow), pts = spline([[0, 15.4, 7.4], B, M, E], 4), N = pts.length, R = [6.4, 5.8, 4.5, 3.4, 2.8]; m.push().move(0, 17, 9).rotY(turn * 0.45).move(0, -17, -9); m.sweep(pts, (u, a) => { const c = Math.cos(a); return [at4([4.4, 3.9, 3, 2.3, 1.95], u), at4(R, u) * (c < 0 ? 1.05 : 1)]; }, 10, { ...HIDE, id: m.id(), hatch: 'along', gores: shade(0, 9) });
  { const crest = [], id = m.id(); for (let k = 2; k < N; k++) { const a = pts[k - 1], b = pts[Math.min(N - 1, k + 1)], l = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1, ny = (b[2] - a[2]) / l, nz = -(b[1] - a[1]) / l, r = at4(R, k / (N - 1)) * 1.02, p = pts[k], h = 2.1 * Math.sin(Math.PI * (0.16 + 0.78 * (k - 2) / (N - 3))); crest.push([[p[1] + ny * r * 0.9, p[2] + nz * r * 0.9], [p[1] + ny * (r + h), p[2] + nz * (r + h)]]); } for (let k = 0; k + 1 < crest.length; k++) for (const s of [-1, 1]) { const [a, b] = crest[k], [c, d] = crest[k + 1], w = s * 0.55; m.quad([w, ...a], [w, ...c], [0, ...d], [0, ...b], { ...T(0.3, { emis: 0.04 }), id }); } }
  m.push().move(...E).rotY(turn * 0.55).rotX(mix(0.98, 1.16, bow)); m.stamp(part('голова', headForm));
  for (const s of [-1, 1]) { const t = [s * (1.1 + 1.3 + 0.7 * ear), 1.6 + 3 - 1.5 * ear, -0.1 - 2 * ear]; m.leaf([[s * 1.1, 1.5, -1], [(s * 1.1 + t[0]) / 2, (1.6 + t[1]) / 2 + 0.2, (t[2] - 1) / 2 + 0.3], t], u => 1.1 * Math.sin(Math.PI * (0.25 + 0.75 * u)) + 0.03, [0.9, 0, 0.45 * s], [0, 0, 1], { ...HIDE, id: m.id(), thin: true }); } m.pop(); m.pop();
  // хвост: подвязан узлом, как у парадных
  m.sweep(spline([[0, 20.4, -14], [0, 21.4, -16.6], [tail * 1.2, 18.6, -19], [tail * 2.4, 13, -19.4], [tail * 3.2, 7.6, -18.6]], 3), u => at4([0.9, 1.4, 1.1, 1.7, 1.9, 1.2, 0.15], u), 7, { ...T(0.34, { emis: 0.04 }), id: m.id(), hatch: 'along', cap: 'ab' });
}
// тот же конь без сбруи и вполцены — чужой вещи (тройка за помостом, way3_five_sled.js). coat — масть: белый (тень снизу), чёрный (один очерк, глаз костью), серый (штрих вдоль). lift — переступил левой задней, 0…1.
// Отдаёт, где ноздри: [влево, вверх, вперёд]. Меньше тысячи граней (test/way3_horse.mjs)
const COATS = { white: { ...HIDE }, black: { ...NIGHT }, grey: T(0.6, { emis: 0.1 }) }, LEG8 = [1, 2, 3, 4, 6, 7, 9, 10];
export function nag(m, { coat = 'white', bow = 0, br = 0, ear = 0, tail = 0, turn = 0, lift = 0 } = {}) {
  const ink = COATS[coat], white = coat === 'white', gores = (...K) => (white ? { gores: shade(...K) } : null), hair = coat === 'black' ? NIGHT : T(white ? 0.3 : 0.16, { emis: 0.04 }), mark = coat === 'black' ? BONE : NIGHT;
  m.push().move(0, 16, 0).scale(1 + br, 1 + 0.6 * br, 1).move(0, -16, 0).stamp(part('кляча' + coat, q => q.loft(BODY.map(v => hoop(v, 10)), { ...ink, id: q.id(), hatch: 'along', cap: 'ab', ...gores(4, 5) }))).pop();
  const leg = (q, [x, R, P]) => { const L = legRings(x, R, P, 5), K = LEG8.map(i => L[i]), n = K.length - 1; q.loft(K.slice(0, n).reverse(), { ...ink, id: q.id(), hatch: 'along', ...gores(...(x > 0 ? [3] : [1])) }); q.loft([K[n], K[n - 1]], { ...(coat === 'black' ? NIGHT : T(0.16)), id: q.id(), cap: 'a' }); }, step = lift > 0.01;
  m.stamp(part('клячьи ноги' + coat + step, q => STAND.legs.forEach((g, i) => { if (!step || i !== 3) leg(q, g); }))); if (step) { const [x, R, P] = STAND.legs[3], U = stepLeg(P, true, 0.78); leg(m, [x, R, P.map((p, j) => [mix(p[0], U[j][0], lift), mix(p[1], U[j][1], lift)])]); }
  const { B, M, E } = NECK(bow), pts = spline([[0, 15.4, 7.4], B, M, E], 2), N = pts.length, R = [6.4, 5.8, 4.5, 3.4, 2.8]; m.push().move(0, 17, 9).rotY(turn * 0.45).move(0, -17, -9); m.sweep(pts, (u, a) => [at4([4.4, 3.9, 3, 2.3, 1.95], u), at4(R, u) * (Math.cos(a) < 0 ? 1.05 : 1)], 8, { ...ink, id: m.id(), hatch: 'along', ...gores(0, 7) });
  { const id = m.id(), P = k => { const a = pts[k - 1], b = pts[Math.min(N - 1, k + 1)], l = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1, ny = (b[2] - a[2]) / l, nz = -(b[1] - a[1]) / l, r = at4(R, k / (N - 1)) * 1.02, h = 1.8 + 1.2 * Math.sin(Math.PI * (k - 1) / (N - 1)); return [[pts[k][1] + ny * r * 0.9, pts[k][2] + nz * r * 0.9], [pts[k][1] + ny * (r + h * 0.5), pts[k][2] + nz * (r + h * 0.5)], [pts[k][1] + ny * (r - h * 1.3), pts[k][2] + nz * (r - h * 1.3)]]; }; for (let k = 1; k + 1 < N; k++) { const [a, t, d] = P(k), [b, u, e] = P(k + 1); void a; void b; m.quad([0, ...t], [0, ...u], [2.7 - 0.25 * k, ...e], [2.7 - 0.25 * (k - 1), ...d], { ...hair, id }); m.quad([0, ...u], [0, ...t], [-0.5, ...d], [-0.5, ...e], { ...hair, id }); } }                     // грива — на левую сторону
  m.push().move(...E).rotY(turn * 0.55).rotX(mix(0.98, 1.16, bow)); m.stamp(part('клячья голова' + coat, q => { q.loft(HEAD.map(([z, w, u, d, c]) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU, y = Math.cos(a); return [Math.sin(a) * w, c + y * (y > 0 ? u : d), z]; })), { ...ink, id: q.id(), hatch: 'along', cap: 'ab', ...gores(3, 4) }); const o = { ...mark, id: q.id() };
    for (const s of [-1, 1]) { q.push().move(s * 2.06, 0.75, 2.1).rotY(s * 1.3).poly(Array.from({ length: 6 }, (_, k) => [Math.cos(k / 6 * TAU) * 0.8, Math.sin(k / 6 * TAU) * 0.5, 0.1]), { ...mark, id: q.id() }).pop(); q.push().move(s * 1.2, 0.3, 10.4).rotY(s * 0.9).poly(Array.from({ length: 5 }, (_, k) => [Math.cos(k / 5 * TAU) * 0.3, Math.sin(k / 5 * TAU) * 0.42, 0.08]), o).pop(); q.tube([[s * 2.2, 1.4, 0.4], [s * 2.3, -0.6, 3.4], [s * 1.66, -0.4, 7.2]], 0.2, 3, o); } for (const z of [0.5, 7.2]) { const [, w, u, d, c] = headAt(z); q.loft([z - 0.25, z + 0.25].map(y => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU, v = Math.cos(a); return [Math.sin(a) * (w + 0.16), c + v * ((v > 0 ? u : d) + 0.16), y]; })), o); } }));
  for (const s of [-1, 1]) { const t = [s * (2.4 + 0.7 * ear), 4.6 - 1.5 * ear, -0.1 - 2 * ear]; m.leaf([[s * 1.1, 1.5, -1], [(s * 1.1 + t[0]) / 2, (1.6 + t[1]) / 2 + 0.2, (t[2] - 1) / 2 + 0.3], t], u => 1.1 * Math.sin(Math.PI * (0.25 + 0.75 * u)) + 0.03, [0.9, 0, 0.45 * s], [0, 0, 1], { ...ink, id: m.id(), thin: true }); } m.pop(); m.pop();
  m.sweep(spline([[0, 20.4, -14], [0, 21, -16.4], [tail * 1.2, 17, -18.4], [tail * 2.4, 10, -18.6], [tail * 3.2, 4.4, -17.6]], 2), u => at4([0.9, 1.5, 2, 2.2, 1.5, 0.3], u), 5, { ...hair, id: m.id(), hatch: 'along', cap: 'ab' });
  const a = mix(0.98, 1.16, bow), y = -0.5 * Math.cos(a) - 12 * Math.sin(a), z = -0.5 * Math.sin(a) + 12 * Math.cos(a), q = turn * 0.55, r = turn * 0.45, X = E[0] + z * Math.sin(q), Z = E[2] + z * Math.cos(q) - 9; return [X * Math.cos(r) + Z * Math.sin(r), E[1] + y, 9 - X * Math.sin(r) + Z * Math.cos(r)];
}
// ── СБРУЯ ── чепрак с каймой и кистями, подушка седла, подпруги, ожерелье на груди. Седло пустое, подушка не примята
const skin = (z, a, up) => { let i = 0; while (i < BODY.length - 2 && z > BODY[i + 1][0]) i++; const k = cl((z - BODY[i][0]) / (BODY[i + 1][0] - BODY[i][0])), v = BODY[i].map((q, c) => mix(q, BODY[i + 1][c], k)), cy = (v[1] + v[2]) / 2, h = (v[1] - v[2]) / 2, s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.abs(s) ** 0.9 * (v[3] + up), cy + c * (h + up), z]; };
function tack(m) {
  const Z0 = -5.6, Z1 = 7.2, A = 1.75, grid = (z0, z1, a0, a1, up, o, nz = 4, na = 12) => m.loft(Array.from({ length: nz + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, k) => skin(mix(z0, z1, i / nz), mix(a0, a1, k / na), up))), { ...o, id: m.id(), open: true });
  grid(Z0, Z1, -A, A, 0.35, T(0.5, { emis: 0.05 })); for (const s of [-1, 1]) { grid(Z0, Z1, s * (A - 0.16), s * (A + 0.02), 0.5, BONE, 4, 1); for (let i = 0; i < 9; i++) { const p = skin(mix(Z0 + 0.6, Z1 - 0.6, i / 8), s * (A + 0.04), 0.5); m.tube([p, [p[0], p[1] - 1.5, p[2]]], u => mix(0.16, 0.3, u), 3, { ...RED, id: 244 }); } } for (const z of [Z0, Z1 - 0.9]) grid(z, z + 0.9, -A, A, 0.5, BONE, 1, 12);
  // подушка: круглая, полная
  m.loft([[-4.4, 0.02], [-4.1, 0.66], [-2.6, 0.97], [0.6, 1.04], [3.6, 0.97], [5.2, 0.68], [5.6, 0.02]].map(([z, f]) => Array.from({ length: 14 }, (_, k) => { const a = k / 14 * TAU, c = Math.cos(a), s = Math.sin(a), b = skin(z, s * 0.72 * f, 0.3); return [Math.sign(s) * Math.abs(s) ** 0.8 * 4.2 * f, mix(b[1], b[1] + 2.9 * f, smooth((c + 1) / 2)), z]; })), { ...T(0.98, { emis: 0.42 }), id: m.id(), hatch: 'along', cap: 'ab' });
  for (const z of [1.2, 3]) m.loft([z - 0.35, z + 0.35].map(q => Array.from({ length: 14 }, (_, k) => skin(q, k / 14 * TAU, 0.2))), { ...T(0.2), id: m.id() });
  for (let k = 0; k < 13; k++) { const a = mix(-2.1, 2.1, k / 12), p = skin(11.4, a + Math.PI, 0.5), r = 0.6; m.push().move(p[0], p[1], p[2] + 1.6 * Math.cos(a)).lathe([[0, -r], [r, 0], [0, r]], 6, { ...BONE, smooth: true, id: 243 }).pop(); }
}
// на обратном пути на седле — его одежда, сложена, и тюрбан: то, что вернулось
function folds(m) {
  for (const [y, w, l, t] of [[23.4, 4, 4.6, 0.9], [24.9, 3.7, 4.2, 0.6], [26.2, 3.5, 3.9, 0.86]]) m.loft([[-1, 0.02], [-0.94, 0.8], [0, 1], [0.94, 0.8], [1, 0.02]].map(([u, f]) => Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(s) * Math.abs(s) ** 0.5 * w * (0.7 + 0.3 * f), y + c * 0.72 * f, 0.6 + u * l]; })), { ...T(t, { emis: 0.14 }), id: m.id(), hatch: 'along', cap: 'ab' });
}
// тюрбан: валик, навитый вокруг узла, и камень спереди
function turban(m) {
  m.push().move(0, 28.6, 0.8); const P = Array.from({ length: 40 }, (_, k) => { const a = k / 13 * TAU, r = 2.3 - 0.45 * k / 39; return [Math.sin(a) * r, -0.9 + 1.9 * k / 39, Math.cos(a) * r]; }); m.tube(P, u => 0.82 * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.3, 6, { ...T(0.96, { emis: 0.3 }), id: m.id() }); m.lathe([[1.5, -0.6], [1.7, 0.9], [0.9, 1.9], [0, 2.1]], 9, { ...T(0.8, { emis: 0.2 }), smooth: true, id: m.id() }); m.push().move(0, 0.3, 2.9).lathe([[0.7, -0.5], [0.85, 0.2], [0.3, 1.2], [0, 1.9]], 7, { ...BONE, smooth: true, id: m.id() }).pop(); m.pop();
}
const clothes = m => { folds(m); turban(m); };

// ── ЗОНТ ── тот же, что над сидящим (path_seat.js): шестнадцать спиц. U — середина купола, n — куда он смотрит, H — нижний конец древка: там, где была бы рука
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
function onAxis(m, U, y) { const x = Math.hypot(y[0], y[1]) < 0.02 ? [1, 0, 0] : unit([y[1], -y[0], 0]), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return m.push().move(...U).mul([...x, ...y, ...z]); }
function shaft(m, U, n, H, soot = false) { const d = unit(U.map((v, i) => v - H[i])), g = u => H.map((v, i) => v + d[i] * u), E = U.map((v, i) => v + d[i] * (SEAT.UMB[2] - 1.6)); void n; m.tube([H, E], 0.36, 7, { ...(soot ? T(0.5) : BONE), id: m.id(), cap: true }); if (!soot) { m.tube([g(1.2), g(4.4)], 0.48, 7, { ...RED, id: m.id() }); m.push().move(...H).lathe([[0, -1], [0.4, -0.6], [0.48, 0], [0.38, 0.4]], 7, { ...T(0.5), smooth: true, id: m.id() }).pop(); } }
// подбой — свой: снизу шёлк белый, спицы по нему чёрные. Общий зонт снизу тёмен, и на чёрном небе от него видны одни спицы, — а это то, что оставит от него огонь
const BANDS = [[0.4, 0.35 * SEAT.UMB[1]], [0.35 * SEAT.UMB[1], 0.7 * SEAT.UMB[1]], [0.7 * SEAT.UMB[1], SEAT.UMB[1]]], silkAt = (rr, a, d = 0) => [Math.sin(a) * rr, SEAT.UMB[2] * (1 - (rr / SEAT.UMB[1]) ** 1.7) - d, Math.cos(a) * rr];
function lining(m) { const id = m.id(), D = 0.32; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, b = (k + 1) / 16 * TAU; for (const [r0, r1] of BANDS) m.quad(silkAt(r1, b, D), silkAt(r1, a, D), silkAt(r0, a, D), silkAt(r0, b, D), { ...BONE, id }); } }
export function parasol(m, U, n, H) { onAxis(m, U, n); m.stamp(part('зонт', umbrella)); m.stamp(part('подбой', lining)); m.pop(); shaft(m, U, n, H); }
// AT, TURN — где стоит и куда идёт; LIFT — копыта над землёй; SADDLE — седло, что он бережёт; ARM — от седла до купола; TILT — дальше не клонится; HAND — конец древка; NEAR — с какой дали берёт под зонт, OFF — где отпускает
export const HP = { AT: [15012, 11852], TURN: 1.157, LIFT: 3.4, SADDLE: [0, 27, 0.6], ARM: 23, TILT: 0.68, HAND: [11, 19, 4.6], NEAR: 38, OFF: 78, STAY: 2.2, OVER: 17 };
const AWAY = 140;                                                                         // живое уходит раньше огня на столько единиц его пути
export const HB = { AT: [16286, 11860], TURN: -1.284, NEAR: 52 };
const turnTo = (X, Z, a) => { const c = Math.cos(a), s = Math.sin(a); return [X * c - Z * s, X * s + Z * c]; }, turnFrom = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; };      // мир → свои оси, и обратно
const KEY = 'ardet3d_horse'; let been = null; export const shaded = () => { if (been === null) { been = false; try { been = localStorage.getItem(KEY) === '1'; } catch (e) { /* не помнится */ } } return been; }; const note = () => { if (shaded()) return; been = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не помнится */ } }; export const forget = () => { been = null; };
// к свету: единичный вектор, не круче TILT от отвеса
export function toward(v, top = HP.TILT) { if (!v || !(v[1] > 0.02)) return [0, 1, 0]; const h = Math.hypot(v[0], v[2]), a = Math.min(top, Math.atan2(h, v[1])); return h < 1e-6 ? [0, 1, 0] : [v[0] / h * Math.sin(a), Math.cos(a), v[2] / h * Math.sin(a)]; }
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// зонт и конь по часам: k — 0 над седлом, 1 над странником. Отдаёт всё, что рисовать; ev — что прозвучало
// где у странника древко: сбоку и со стороны крупа — голову коня не заслоняет; зашёл коню в лоб — древко обошло за спиной; стоит вплотную — древко вбок, а не в коня
export const staffAt = (x, z) => { const s = x / (Math.hypot(x, z) || 1), off = mix(Math.PI, mix(1.5, 0.72, smooth((Math.abs(x) - 11) / 12)), smooth(Math.abs(s) / 0.5)); return Math.atan2(x, z) + Math.PI - (s >= 0 ? off : -off); };
export const shadeNew = () => ({ k: 0, on: false, bow: 0, turn: 0, g: null, a: null, ev: [] });
export function shadeStep(K, dt, E) {
  const [x, z] = turnTo(E.x, E.z, HP.TURN), d = Math.hypot(x, z), busy = E.paper || E.seam; K.ev = [];
  if (!K.on && d < HP.NEAR && (E.still || 0) > HP.STAY && !busy && !(E.due < AWAY)) { K.on = true; K.ev.push('шёлк'); } if (K.on && (d > HP.OFF || E.due < AWAY)) { K.on = false; K.ev.push('шёлк'); }
  const was = K.k; K.k = cl(K.k + (K.on ? dt / 2.4 : -dt / 3)); if (was < 1 && K.k >= 1) K.ev.push('над тобой'); K.g = K.g && K.k > 0 ? mix3(K.g, [x, E.y ?? 21, z], 1 - Math.exp(-dt * 2.4)) : [x, E.y ?? 21, z]; { const a = staffAt(K.g[0], K.g[2]); if (K.a === null || !(K.k > 0)) K.a = a; else K.a += cl(Math.atan2(Math.sin(a - K.a), Math.cos(a - K.a)), -dt * 2.4, dt * 2.4); }
  const th = Math.atan2(x, z), front = Math.abs(th) < 2.1, want = K.on && K.k > 0.75 && front ? 0.9 : 0; if (want && K.bow < 0.05 && dt) K.ev.push('вздох'); K.bow += cl(want - K.bow, -dt * 0.6, dt * 0.45); K.turn += cl((K.on ? cl(th * 0.5, -0.7, 0.7) : 0) - K.turn, -dt * 0.5, dt * 0.5); return K;
}
// где зонт: U, n, H. sun — куда светит, в своих осях; heat — 0…1, огонь рядом, from — откуда он
export function shadeAt(K, sun, heat = 0, from = null) {
  const n0 = toward(sun), n = heat > 0 && from ? unit(mix3(n0, [from[0] * 0.9, 0.45, from[2] * 0.9], smooth(heat))) : n0, A = HP.SADDLE.map((v, i) => v + n[i] * HP.ARM), s = smooth(K.k); if (!(s > 0)) return { U: A, n, H: HP.HAND };
  // над странником: купол над головой, древко сбоку
  const [x, y, z] = K.g, a = K.a ?? staffAt(x, z), B = [x + n[0] * HP.OVER, y + n[1] * HP.OVER, z + n[2] * HP.OVER], H = [x + Math.sin(a) * 11, y - 7, z + Math.cos(a) * 11];
  // странник с другого бока — древко переносят через коня, а не сквозь него
  const over = mix(7, 19, smooth((5 - H[0]) / 8)) * Math.sin(Math.PI * s); return { U: mix3(A, B, s).map((v, i) => v + (i === 1 ? over : 0)), n, H: mix3(HP.HAND, H, s).map((v, i) => v + (i === 1 ? over : 0)) };
}
// heat — 0…1, как близко огонь; отдаёт, насколько поднялся и насколько ушёл. К концу он от земли в тысяче единиц и ростом с искру
export const flight = heat => [1000 * heat ** 2.2, 1400 * heat ** 1.9]; const RISE = { on: false };
// сколько единиц пути огню осталось до места; нет огня — бесконечно далеко
const ahead = AT => { const F = burnNow(); return burnsAt(F) ? burnAt(...AT) - F : 1e9; };
export const SND = { 'шёлк': [1.1, b => b.hiss(1, u => 500 + 700 * u, u => 2400 + 2200 * u, 0.5, 0, 0.3, 1.4, 30).hiss(0.7, 700, 3600, 0.45, 0.4, 0.4, 1.3, 24)], 'над тобой': [0.5, b => b.hiss(0.8, 300, 1500, 0.3, 0, 0.12, 1.8).hit(0.3, [[310, 0.6, 0.03], [640, 0.4, 0.016]], 2)], 'вздох': [1.3, b => b.hiss(1, u => 260 - 90 * u, u => 1100 - 500 * u, 1.1, 0, 0.22, 1.5, 16)], 'фырк': [0.7, b => b.hiss(1, 180, 1300, 0.6, 0, 0.08, 1.7, 62).rub(0.35, [[140, 1, 0.012], [320, 0.6, 0.008]], 34, 0.5)], 'одежда': [0.5, b => b.hit(1, [[64, 0.9, 0.05], [130, 0.6, 0.03]], 4).hiss(0.8, 200, 1900, 0.3, 0, 0.05, 1.9, 24)], 'копыто': [0.3, b => b.hit(1, [[92, 0.9, 0.03], [210, 0.8, 0.02], [460, 0.5, 0.01], [980, 0.3, 0.005]], 2.6).grit(0.5, 20, 500, 2400, 0.9, 0.09, 0.02)] };
export function liveHorse(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.1), K = mem.K ||= shadeNew(), d = Math.hypot(E.x, E.z); mem.t = t; shadeStep(K, dt, E); if (K.k >= 1) note(); for (const e of K.ev) sound(E, 'зонт: ' + e, SND[e], ...(e === 'вздох' ? turnFrom(0, 16, HP.TURN) : turnFrom(...(K.k > 0.5 ? [K.g[0], K.g[2]] : [0, 0]), HP.TURN)), { lv: e === 'вздох' ? 0.05 : 0.04, R: 150 });
  const calm = E.calm ? 0.3 : 1, heat = cl((AWAY - (E.due ?? 1e9)) / 110), L = E.sun ? (v => [v[0], E.sun[1], v[1]])(turnTo(E.sun[0], E.sun[2], HP.TURN)) : null, f = turnTo(-1, 0, HP.TURN); m.push().rotY(HP.TURN);
  // копыта в воздухе. Огонь близко — уходит вверх и прочь, как на рельефе: с каждым разом выше
  const up = smooth(heat / 0.3), [hi, far] = flight(heat); RISE.on = heat > 0; if (heat < 1) { m.push().move(0, HP.LIFT + 0.22 * calm * Math.sin(t * 0.9) + hi, far).rotX(-0.3 * smooth(heat / 0.4)); horse(m, WALK, { br: 0.014 * Math.sin(t * 1.5), bow: smooth(K.bow) * (1 - up), turn: K.turn, ear: 0.5 * smooth(1 - Math.abs((t % 8.3) - 7.9) / 0.22), tail: calm * (0.35 * Math.sin(t * 0.7) + smooth(1 - Math.abs((t % 11.7) - 10.9) / 0.5) * Math.sin(t * 6)) }); m.pop(); }
  const q = shadeAt(K, L, heat, [f[0], 0, f[1]]), sway = 0.16 * calm * Math.sin(t * 1.1); parasol(m, [q.U[0] + sway, q.U[1], q.U[2]], q.n, q.H); m.pop(); void d;
}
// ── ДОМОЙ ── стоит, отдыхает; подошли — поднял голову, посмотрел выше лица, опустил. Кто был под зонтом — тому поклон
export const homeNew = () => ({ bow: 0.82, turn: 0, at: null, look: 0, ev: [] });
export function homeStep(K, dt, t, E, knows) {
  const [x, z] = turnTo(E.x, E.z, HB.TURN), d = Math.hypot(x, z), th = Math.atan2(x, z); K.ev = []; if (d < HB.NEAR && K.at === null) { K.at = t; K.ev.push('фырк'); } if (d > HB.NEAR * 1.7) K.at = null;
  const u = K.at === null ? -1 : t - K.at, up = u >= 0 && u < (knows ? 3.4 : 5.2), want = up ? 0.2 : K.at !== null && knows ? 1 : 0.82; K.bow += cl(want - K.bow, -dt * 0.5, dt * 0.34); K.turn += cl((K.at !== null && (up || knows) ? cl(th * 0.5, -0.8, 0.8) : 0) - K.turn, -dt * 0.45, dt * 0.45); return K;
}
// ── НАЗАД ── огонь подходит оттуда, куда он шёл: домой. Поднял голову, посмотрел; развернулся — одежда съехала с седла — и пошёл шагом по дороге на восток, где оставил хозяина.
// Место — по огню, а не по часам: вернёшься позже — он и будет дальше
const LINE = [[0, 0], [-9.6, 2.8], [-20, -3], [-23, -17], [-17, -36], [-3, -60], [20, -85], [49, -103], [97, -108], [121, -107], [167, -117], [213, -132], [236, -134], [272, -104], [314, -83], [386, -82], [431, -65], [477, -51], [548, -57], [612, -26], [655, -4], [702, 4], [767, 35], [810, 55], [857, 50], [904, 43], [951, 54], [998, 58], [1045, 47], [1092, 52], [1138, 67], [1184, 58], [1227, 37], [1274, 26], [1320, 15], [1360, -12], [1400, -38], [1447, -45], [1495, -47]];
export const BACK = { LOOK: 4, PACE: 27, EASE: 1.6, DROP: [0.9, 0.7], LIES: [9.5, 2] }; let TRACK = null; const track = () => TRACK ||= (P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); return { P, L, N: L[L.length - 1] }; })(spline(LINE.map(([x, z]) => [x, 0, z]), 8));
const along = s => { const { P, L } = track(); let a = 0, b = L.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (L[c] <= s) a = c; else b = c; } const k = cl((s - L[a]) / (L[b] - L[a] || 1)); return [mix(P[a][0], P[b][0], k), mix(P[a][2], P[b][2], k)]; };
// due — сколько огню до него осталось: w — с тех пор, как повернул; s — сколько прошёл; x, z — где; yaw — куда идёт; gone — так далеко, что не видно
export function homeward(due) {
  const w = AWAY - BACK.LOOK - due, v = Math.max(0, w), s = BACK.PACE * (v - BACK.EASE * (1 - Math.exp(-v / BACK.EASE))), N = track().N, [x, z] = along(s), [ax, az] = along(Math.max(0, s - 5)), [bx, bz] = along(Math.min(N, s + 5)), yaw = s < 5 ? HB.TURN + smooth(s / 5) * (Math.atan2(along(10)[0] - 0, along(10)[1] - 0) - HB.TURN) : Math.atan2(bx - ax, bz - az); return { w, s, x, z, yaw, gone: s >= N - 6, k: smooth(s / 5) };
}
export const LEFT = { on: false, feet: [[1e5, 1e5], [1e5, 1e5], [1e5, 1e5]] }; const clear = () => { LEFT.on = false; for (const f of LEFT.feet) f[0] = f[1] = 1e5; };
// f — 0 ещё на седле, 1 на земле: сложенное легло как лежало, тюрбан откатился набок
function bundle(m, f, g, [sx, sz], yaw) {
  const put = (form, key, c, to, up, tilt, late) => { const q = cl(f * 1.3 - late), [x, z] = turnFrom(BACK.LIES[0] + to[0], BACK.LIES[1] + to[1], HB.TURN); m.push().move(mix(sx, x, q), mix(g(sx, sz) + c, g(x, z) + up, q * q), mix(sz, z, q)).rotY(yaw).rotZ(-tilt * smooth(q)).move(0, -c, -0.7); m.stamp(part(key, form)); m.pop(); };
  put(folds, 'сложенное', 25, [0, 0], 2.1, 0.1, 0); put(turban, 'тюрбан', 28.6, [7.4, 2.6], 2.9, 1.35, 0.3);
}
export function liveHome(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper || E.seam ? 0 : cl(t - mem.t, 0, 0.1), K = mem.K ||= homeNew(), calm = E.calm ? 0.3 : 1, ear = 0.35 + 0.6 * smooth(1 - Math.abs((t % 6.1) - 5.7) / 0.2), tail = calm * smooth(1 - Math.abs((t % 5.3) - 4.4) / 0.9) * 1.3 * Math.sin(t * 5.2), look = { br: 0.02 * Math.sin(t * 1.2) }; mem.t = t;
  if (E.due < AWAY) {
    const q = homeward(E.due), seen = smooth((AWAY - E.due) / 1.6), f = cl((q.w - BACK.DROP[0]) / BACK.DROP[1]), [lx, lz] = turnFrom(...BACK.LIES, HB.TURN), u = q.s / GAIT.STEP; if (mem.r === undefined) { mem.r = K.bow; if (!q.s) sound(E, 'конь: фырк', SND['фырк'], ...turnFrom(0, 20, HB.TURN), { lv: 0.07, R: 190 }); }
    // одежда: пока на седле; съехала; лежит
    if (f > 0) { const [sx, sz] = along(homeward(AWAY - BACK.LOOK - BACK.DROP[0]).s); bundle(m, f, g, [sx, sz], HB.TURN); if (f >= 1 && !mem.f && mem.was < 1) sound(E, 'конь: одежда', SND['одежда'], lx, lz, { lv: 0.06, R: 150 }); mem.f = f >= 1; } mem.was = f;
    LEFT.on = !q.gone; if (q.gone) { clear(); return; } const c = Math.cos(q.yaw), n = Math.sin(q.yaw), hb = g(q.x - 11 * n, q.z - 11 * c), hf = g(q.x + 11 * n, q.z + 11 * c); [-11, 0, 10].forEach((d, i) => { LEFT.feet[i][0] = q.x + d * n; LEFT.feet[i][1] = q.z + d * c; }); if (!q.s) for (const o of LEFT.feet) o[0] = o[1] = 1e5;
    const beat = Math.floor(u * 4); if (beat === mem.beat + 1) sound(E, 'конь: копыто', SND['копыто'], q.x, q.z, { lv: 0.06, R: 210, rate: 0.92 + 0.14 * roll(beat, 17) }); mem.beat = beat;
    m.push().move(q.x, mix(g(q.x, q.z), (hb + hf) / 2, 0.6) + 0.35 * q.k * Math.sin(u * 2 * TAU), q.z).rotY(q.yaw).rotX(-Math.atan2(hf - hb, 22)); horse(m, q.k > 0 ? striding(u, q.k) : STAND, { ...look, bow: mix(mix(mem.r, 0.06, seen), 0.42 + 0.06 * Math.sin(u * 2 * TAU), q.k), ear: mix(-0.1, ear * 0.5, q.k), tail: tail * (1 - 0.6 * q.k), load: f > 0 ? null : clothes }); m.pop(); return;
  }
  clear(); mem.r = undefined; mem.beat = NaN; mem.f = false; mem.was = NaN;
  homeStep(K, dt, t, E, shaded()); for (const e of K.ev) sound(E, 'конь: ' + e, SND[e], ...turnFrom(0, 20, HB.TURN), { lv: 0.06, R: 150 }); const c = t % 9.4; if (c < (mem.c ?? 9.4) && mem.c > 5) sound(E, 'конь: копыто', SND['копыто'], ...turnFrom(3, -10, HB.TURN), { lv: 0.05, R: 130 }); mem.c = c;
  m.push().rotY(HB.TURN); horse(m, STAND, { ...look, bow: K.bow, turn: K.turn, ear, tail, load: clothes }); m.pop();
}
// ── ПОД КОПЫТАМИ ── земля как земля, камни поодаль: следов ни под первым, ни под вторым
const pebbles = (m, g, k0) => { for (let i = 0; i < 12; i++) { const a = i * 2.4 + k0 * 0.1, r = 24 + 14 * roll(i + k0, 5), x = Math.sin(a) * r, z = Math.cos(a) * r, s = 0.7 + 0.9 * roll(i + k0, 7); m.push().move(x, g(x, z), z).rotY(roll(i + k0, 9) * 6).taper(-s, -s * 0.8, s, s * 0.8, -0.4, -s * 0.7, -s * 0.5, s * 0.7, s * 0.5, s * 0.7, { ...T(0.5), id: m.id(), skip: 'd' }).pop(); } return m; };
export const buildBare = (m, g) => pebbles(m, g, 0), buildPlain = (m, g) => pebbles(m, g, 30);

// ── ОГОНЬ ── шёлк сгорел, спицы и древко бронзовые — висят, как висели. Пепел от шёлка упал отвесно: под каждой спицей черта, по краю круг
const BURN = { SILK: 9, UP: 60 }; let b0 = null; const passed = () => { const F = burnNow(); return burnsAt(F) ? F - (b0 ??= burnAt(...HP.AT)) : -1e9; };
export function buildNone(m, g, o) { const s = 0.9; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.4, x = Math.sin(a) * 31, z = Math.cos(a) * 31; m.push().move(x, g(x, z), z).rotY(i).taper(-s, -s, s, s, -0.4, -s * 0.6, -s * 0.6, s * 0.6, s * 0.6, s * 0.8, { ...T(0.46), id: m.id(), skip: 'd' }).pop(); } void o; return m; }
// u — сколько единиц пути огонь прошёл отсюда, sec — сколько секунд тому
export function flowRibs(m, g, u = passed(), sec = Math.max(0, timeOf(burnNow()) - timeOf(b0 ?? 0))) {
  if (u < 0) return m; const k = smooth(u / BURN.UP), f = turnTo(-1, 0, HP.TURN), heat = unit([f[0] * 0.9, 0.45, f[1] * 0.9]), n = unit(mix3(heat, [0, 1, 0], k)), U = HP.SADDLE.map((v, i) => v + n[i] * HP.ARM), r = SEAT.UMB[1], N = 16; m.push().rotY(HP.TURN); onAxis(m, U, n);
  const q = silkAt, id = m.id(), top = m.id(), low = m.id(); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; m.tube([q(0.8, a), q(r * 0.5, a), q(r, a)], 0.26, 4, { ...T(0.5), id: m.id() }); m.tube([q(r, a), q(r, b)], 0.16, 3, { ...T(0.5), id }); const gone = (sec - BURN.SILK * roll(i, 91)) / 2.2; if (gone < 1) { const e = cl(gone), s0 = e > 0 ? Math.min(r, r * e + 2.6) : 0;
    // клин, до которого не дошло, тот же, что был; от середины его ест кайма, перед ней черно
    for (const [r0, r1] of BANDS) { const s = Math.max(r0, s0); if (s < r1) { m.quad(q(r1, a), q(r1, b), q(s, b), q(s, a), { ...T(SEAT.ST + 0.12 + (i % 2) * 0.1), id: top }); m.quad(q(r1, b, 0.32), q(r1, a, 0.32), q(s, a, 0.32), q(s, b, 0.32), { ...BONE, id: low }); } }
    if (e > 0) { const c = Math.min(r, r * e + 0.5); m.quad(q(s0, a), q(s0, b), q(c, b), q(c, a), { ...T(0.1), id: m.id() }); m.quad(q(c, a), q(c, b), q(r * e, b), q(r * e, a), { tone: 0.9, code: C.CANDLE, emis: 2, id: 250 }); } } }
  m.pop(); shaft(m, U, n, HP.HAND, true);
  // пепел колесом
  const S = HP.SADDLE, ash = cl((sec - 2) / (BURN.SILK + 4)), G = (x, z) => { const [X, Z] = turnFrom(x, z, HP.TURN); return g(X, Z) + 0.3; }, strip = (P, w, e) => { for (let j = 0; j + 1 < P.length; j++) { const [a, b] = [P[j], P[j + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, nz = (b[0] - a[0]) / l * w, c = (p, s) => [p[0] + s * nx, G(p[0] + s * nx, p[1] + s * nz), p[1] + s * nz]; m.quad(c(a, -1), c(a, 1), c(b, 1), c(b, -1), { tone: 0.9, code: C.GROUND, emis: e, id: 246 }); } }; if (ash > 0) { for (let i = 0; i < N; i++) { const a = i / N * TAU, P = [2.2, 6, 10, 14, r].map((rr, j) => [S[0] + Math.sin(a) * rr + 0.3 * (roll(i * 5 + j, 93) - 0.5), S[2] + Math.cos(a) * rr + 0.3 * (roll(i * 5 + j, 95) - 0.5)]); strip(P, 0.42 + 0.2 * roll(i, 97), 0.5 * ash); } for (const [rr, w] of [[r, 0.6], [2.2, 0.5]]) strip(Array.from({ length: 33 }, (_, k) => [S[0] + Math.sin(k / 32 * TAU) * rr, S[2] + Math.cos(k / 32 * TAU) * rr]), w, 0.5 * ash); }
  m.pop(); return m;
}
// у второго огонь оставит то, что он вёз домой: бусы и серьги — там, где легла одежда, камень — где остановился тюрбан. До огня на их месте — камешки поля
export function buildGold(m, g) { const at = (x, z) => turnFrom(x, z, HB.TURN); for (let i = 0; i < 8; i++) { const [x, z] = at([-20, 21, -17, 24, -26, -23, -20, -17][i], [14, -6, -20, 16, 22, 24, 26, 28][i]), s = i < 4 ? 1 + 0.6 * roll(i, 7) : 0.5; m.push().move(x, g(x, z), z).rotY(i * 1.7).taper(-s, -s * 0.8, s, s * 0.8, -0.4, -s * 0.7, -s * 0.5, s * 0.7, s * 0.5, s * 0.8, { ...T(0.5), id: m.id(), skip: 'd' }).pop(); } return m; }
const GOLD = { ...BONE, emis: 0.5 }; let b1 = null; const past = () => { const F = burnNow(); return burnsAt(F) ? F - (b1 ??= burnAt(...HB.AT)) : -1e9; };
export function flowGold(m, g, u = past()) {
  if (u < 3) return m; const [cx, cz] = BACK.LIES, at = (x, z) => turnFrom(cx + x, cz + z, HB.TURN), id = m.id(); for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, [x, z] = at(Math.sin(a) * (4 + 0.6 * Math.sin(3 * a)), Math.cos(a) * 3.4), r = 0.6; m.push().move(x, g(x, z) + 0.45, z).lathe([[0, -r], [r * 0.9, -r * 0.4], [r * 0.9, r * 0.4], [0, r]], 6, { ...GOLD, smooth: true, id }).pop(); }
  for (const [x0, z0, s] of [[-5, -2.4, 1.1], [-6.2, 0.2, 0.9], [7.4, 2.6, 1.8]]) { const [x, z] = at(x0, z0); m.push().move(x, g(x, z) + 0.5, z).rotX(1.1).scale(s).lathe([[0.5, -0.5], [0.85, 0.2], [0.3, 1.2], [0, 1.9]], 8, { ...GOLD, smooth: true, id: m.id() }).pop(); } return m;
}

const feet = (L, a) => L.map(([x, z, r]) => [...turnFrom(x, z, a).map(v => +v.toFixed(1)), r]);
export const ROWS = [
  ['path_horse', HP.AT, {}, buildBare, 1, [0, 0], feet([[0, -11, 8], [0, 0, 9.5], [0, 10, 8], [0, 21, 5]], HP.TURN), [-44, 44, -44, 40], { live: liveHorse, lives: [], view: [-92, 5], own: d => (d < 220 || RISE.on ? 0 : d < 600 ? 3 : 20), feetOn: () => !(ahead(HP.AT) < AWAY) }],
  ['path_horse_ribs', HP.AT, { stone: true, of: 'path_horse' }, buildNone, 1, [0, 0], [], null, { flow: flowRibs, own: () => 8 }],
  ['path_horse_home', HB.AT, {}, buildPlain, 1, [0, 0], feet([[0, -11, 8], [0, 0, 9.5], [0, 10, 8], [0, 19, 5.5]], HB.TURN), [-44, 44, -46, 44], { live: liveHome, lives: [], view: [-84, 1], own: d => (d < 220 || LEFT.on ? 0 : d < 600 ? 3 : 20), feetOn: () => !(ahead(HB.AT) < AWAY - BACK.LOOK), roam: { r: 8.5, stop: p => p, at: () => LEFT.feet } }],
  ['path_horse_home_gold', HB.AT, { stone: true, of: 'path_horse_home' }, buildGold, 1, [0, 0], [], null, { flow: flowGold, own: () => 30 }],
];
export const KEYS = [KEY];
