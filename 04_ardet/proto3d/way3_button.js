// ═══════════════════════════════════════
// КНОПКА — путь «Рука», 2004 год (кольцо 9, запад). Слово автора 31.12: «ну и жги дальше по списку»; его же: «брейнрот — это состояние постоянного нажимания, которое чревато».
//   Нью-Йорк: из 3250 кнопок у переходов больше 2500 ничего не делали. Город давно отключил их, когда светофоры отдал компьютеру, но снимать не стал, — и люди всё жали
//   (Майкл Луо, New York Times, 27.02.2004, «For Exercise in New York Futility, Push Button»; там же: «mechanical placebos»). Красная ладонь и белый человечек — тамошние же.
//   Дорога странника пересекает здесь сеть: так зовётся кольцевая девятого кольца (src/world/arteries.js), и ездить по ней некому. Два столба, зебра, на той стороне горит ладонь.
//   Ладонь на стекле — твоя: жмёшь — горит. Щелчок, огонёк на коробке, и всё; жать можно сколько угодно. Отнял руку, постоял — гаснет, и вместо неё идёт человечек. Он тоже ты: шагнул —
//   идёт в ногу, побежал — бежит, встал посреди — стоит, повернул — и он назад. Нажал ещё раз — опять ладонь. Перешёл и обернулся — та же ладонь машет вслед; не обернулся — помашет навстречу, когда пойдёт домой.
//   Кто посмотрел не на стекло, а под ноги, видит шнур от коробки: он кончается вилкой на обочине сети. А идти можно было и на ладонь: никто не едет.
//   Подходит огонь — человечек бежит сам, ладони больше не будет. Прошёл — столбы оплыли и свесили головы, стёкла тёмные.
//   Рука — та же, что на обороте договора (path_contract.js): там её взяли, чтобы не отпёрся, здесь она держит себя сама.
// Наше: столбы белые, коробка и кнопка крупнее настоящих, шнур с вилкой (на деле кнопку просто отключили); человечек шаг в шаг с идущим (ходить и бегать светофорный человечек умеет с 1999 года, Тайбэй); ладонь, что машет.
// Свои оси: +z — навстречу идущему из городка, +x — вправо от него; начало — середина перехода. Второй столб — первый, повёрнутый на пол-оборота.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound, PRESS } from './roadkit.js';
import { strideOf } from './oversound.js';
import { burnNow, burnAt } from './burn.js';
import { HAND } from './path_contract.js';                                                  // отпечаток правой руки: ладонь и пальцы
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 2 }, WHITE = { tone: 1, code: C.LIT, emis: 2 };
// HW — полуширина улицы, X0…X1 — сколько от неё осталось асфальта; POLE — столб у ближней обочины, в шаге от неё: перед кнопкой стоят, не мешая идущим (упоры — STOP), HEAD — середина его стекла, BOX — кнопка; LOOK — куда повёрнута коробка (к тому, кто ждёт).
// WAIT — сколько не трогать; REST — темно между ладонью и человечком; WALK — сколько он ждёт на месте; WAVE — сколько машет
export const CROSS = { AT: [1553, 11963], TURN: 1.3326, HW: 36, X0: -82, X1: 118, POLE: [26, 43], HEAD: 41.6, BOX: 15.4, LOOK: -0.7, WAIT: 6.5, REST: 0.5, WALK: 14, WAVE: 4.6, REACH: 36 };
const CA = Math.cos(CROSS.TURN), SA = Math.sin(CROSS.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
const SIDES = [1, -1], onSide = (m, G, s, f) => { m.push(); if (s < 0) m.rotY(Math.PI); f((x, z) => G(s * x, s * z)); m.pop(); };         // тот же столб — и там, и тут

// ── улица ── асфальт, кромки, осевая, стоп-линии: сплошной краской — в тоне у печати этого кольца свои светлые клетки
const ZEBRA = { X0: -17, X1: 12, N: 5, W: 8.2, STEP: 14.6 };
const NX = 24, NZ = 9, LAID = 0.55;                                                        // плиты асфальта поперёк и вдоль, и насколько он выше земли
// сколько до асфальта в точке: по его граням, а не по земле под ними — склон здесь крутой, и плита в восемь единиц его срезает
const deckOf = G => { const { HW, X0, X1 } = CROSS, a = (X1 - X0) / NX, b = 2 * HW / NZ; return (x, z) => { const p = (x - X0) / a, q = (z + HW) / b, i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, h = (di, dj) => G(X0 + (i + di) * a, (j + dj) * b - HW) + LAID; return u + v < 1 ? h(0, 0) * (1 - u - v) + h(1, 0) * u + h(0, 1) * v : h(1, 1) * (u + v - 1) + h(0, 1) * (1 - u) + h(1, 0) * (1 - v); }; };
export function buildStreet(m, g0) {
  const G = turned(g0), D = deckOf(G), { HW, X0, X1 } = CROSS, y = (x, z, e = LAID) => [x, G(x, z) + e, z]; m.push().rotY(CROSS.TURN);
  const id = m.id(), nx = NX, nz = NZ, end = (x, j) => (x === X0 || x === X1 ? x + Math.sign(x) * 7 * (roll(j, x > 0 ? 3 : 8) - 0.6) : x), P = (i, j) => { const x = end(mix(X0, X1, i / nx), j); return y(x, mix(-HW, HW, j / nz)); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), { ...NIGHT, id });
  // полоса краски по земле: вдоль x (или z), кусками
  const paint = (xa, xb, za, zb, o, e = 0.8) => { const n = Math.max(1, Math.round(Math.max(xb - xa, zb - za) / 9)), wide = xb - xa > zb - za; for (let k = 0; k < n; k++) { const [a, b, c, d] = wide ? [mix(xa, xb, k / n), mix(xa, xb, (k + 1) / n), za, zb] : [xa, xb, mix(za, zb, k / n), mix(za, zb, (k + 1) / n)]; m.quad(y(a, d, e), y(b, d, e), y(b, c, e), y(a, c, e), o); } };
  const bone = { ...BONE, id: m.id() }, { X0: a, X1: b } = ZEBRA;
  for (let k = 0; ; k++) { const x = b + 16 + k * 19; if (x + 10 > X1) break; paint(x, x + 10, -0.55, 0.55, bone); } for (let k = 0; ; k++) { const x = a - 16 - k * 19; if (x - 10 < X0) break; paint(x - 10, x, -0.55, 0.55, bone); }
  paint(b + 5.5, b + 8.5, -HW + 3, -2, bone); paint(a - 8.5, a - 5.5, 2, HW - 3, bone);
  // бордюр: против перехода опущен
  for (const s of SIDES) { const o = { ...BONE, id: m.id() }, f = T(0.4, { id: m.id() }), n = 26; for (let k = 0; k < n; k++) { const x0 = mix(X0, X1, k / n), x1 = mix(X0, X1, (k + 1) / n), h = x => 0.75 + 1.1 * smooth((Math.abs(x + 2) - 19) / 7), z0 = s * HW, z1 = s * (HW + 2.1), A = [y(x0, z0, h(x0)), y(x1, z0, h(x1)), y(x1, z1, h(x1)), y(x0, z1, h(x0))]; m.quad(...(s > 0 ? A.slice().reverse() : A), o); const B = [y(x0, z0, 0.3), y(x1, z0, 0.3), y(x1, z0, h(x1)), y(x0, z0, h(x0))]; m.quad(...(s > 0 ? [B[1], B[0], B[3], B[2]] : B), f); } }
  for (const s of SIDES) onSide(m, G, s, g => cord(m, g, (x, z) => D(s * x, s * z)));
  m.pop(); return m;
}
// шнур от коробки: по столбу вниз, петлёй по траве и через бордюр; на асфальте — вилка с двумя штырями, и шнур кончается в ней. PLUG — её середина, AIM — куда смотрят штыри: от столба
export const PLUG = [37.5, 29.5]; const AIM = Math.PI + 0.28, LONG = { TAIL: 3.2, NOSE: 1.7 };
// как вилка лежит: под ней склон и вдоль, и вбок; хвост тоньше носа, поэтому ось чуть задрана. end — середина хвоста, X, N, F — её оси
export function plugOn(D) {
  const dx = Math.sin(AIM), dz = Math.cos(AIM), [px, pz] = PLUG, at = (k, e) => [px + dx * k + dz * e, pz + dz * k - dx * e], h = (k, e) => D(...at(k, e)), tail = at(-LONG.TAIL, 0), sf = (h(LONG.NOSE, 0) - h(-LONG.TAIL, 0)) / (LONG.NOSE + LONG.TAIL), se = (h(0, 1.4) - h(0, -1.4)) / 2.8;
  const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, N = unit([-(sf * dx + se * dz), 1, -(sf * dz - se * dx)]), F = unit([dx, sf, dz]), X = [N[1] * F[2] - N[2] * F[1], N[2] * F[0] - N[0] * F[2], N[0] * F[1] - N[1] * F[0]];
  return { end: [tail[0] + N[0] * 0.36, D(...tail) + N[1] * 0.36, tail[1] + N[2] * 0.36], X, N, F };
}
function cord(m, g, D) {
  const [px, pz] = CROSS.POLE, [bx, bz] = [px + 1.7, pz + 0.9], id = m.id(), o = { ...BONE, id }, E = (x, z, e = 0.55) => [x, g(x, z) + e, z], A = (x, z, e = 0.3) => [x, D(x, z) + e, z], { end, X, N, F } = plugOn(D), into = end.map((v, c) => v + F[c] * 0.3);
  const P = spline([[bx, g(px, pz) + CROSS.BOX - 4.2, bz], [bx + 0.4, g(px, pz) + 6, bz + 0.2], [bx + 0.9, g(bx, bz) + 1.6, bz + 0.6], E(bx + 3, bz + 1.8), E(bx + 7.4, bz + 2.2), E(bx + 10.6, bz - 0.6), E(bx + 9.6, bz - 4), E(bx + 6.4, bz - 4.4, 0.7), E(bx + 5.6, bz - 6.9, 2.2), A(bx + 6.3, bz - 8.9, 0.5), A(bx + 8.1, bz - 9.7), A(bx + 10, bz - 9.3), A(end[0] + 0.75, end[2] + 1.5), into], 4);
  m.tube(P.map(([x, y, z]) => (z < CROSS.HW - 0.6 ? [x, Math.max(y, D(x, z) + 0.29), z] : [x, y, z])), 0.27, 5, { ...o, cap: true });
  // вилка лежит штырями от столба
  m.push().move(...end).mul([...X, ...N, ...F]).rotX(-0.1).move(0, 0, LONG.TAIL); m.loft([[-3.2, 0.32, 0.32], [-2.5, 0.55, 0.5], [-1.4, 0.85, 0.62], [0.4, 1.35, 0.72], [1.5, 1.4, 0.74], [1.7, 1.25, 0.66]].map(([z, a, b]) => Array.from({ length: 10 }, (_, k) => { const u = k / 10 * TAU; return [Math.cos(u) * a, Math.sin(u) * b, z]; })), { ...BONE, id: m.id(), cap: 'ab' });
  for (const s of SIDES) m.push().move(s * 0.68, 0, 1.6).rotX(Math.PI / 2).lathe([[0.2, 0], [0.2, 2.2], [0.1, 2.45]], 6, { ...T(0.7), smooth: true, cap: 'u', id: m.id() }).pop(); m.pop();
}
// копоть на белом, что легло плашмя: сперва оплывает, потом чернеет — к концу на две пятых темнее. Тон у литого — высота рисунка, краску он гасит только ниже 0,3 (matter_plastic.js ink), оттого и спускается почти до нуля
export const soot = e => mix(0.92, 0.06, smooth(e));
// зебра: пять плит; e — сколько оплыло: края поплыли языками, верх осел
function zebra(m, G, e) {
  const { X0, X1, N, W, STEP } = ZEBRA, nx = e > 0 ? 12 : 4, h = 1.05 - 0.1 * e, run = (k, q, u) => e * (0.4 + 1.5 * roll(Math.floor(u * 5 + q), k + 3) ** 2 * Math.sin(Math.PI * ((u * 5 + q) % 1))); m.tri([0, -40, 0], [0, -40, 0], [0, -40, 0], T(0.9));                     // точка без площади глубоко внизу: печать темнит литое у подошвы, а плиты — вся подошва (matter_plastic_room.js lumpOf)
  for (let k = 0; k < N; k++) { const zc = (k - (N - 1) / 2) * STEP, id = m.id(), o = T(soot(e), { id }), a = X0 - 1.6 * e * roll(k, 1), c = X1 + 1.6 * e * roll(k, 2), at = (i, z, y, b = 0) => { const X = mix(a, c, i / nx) + (i === 0 ? b : i === nx ? -b : 0); return [X, G(X, z) + y, z]; }, R = i => { const up = W / 2 + run(k, 0, i / nx), dn = W / 2 + run(k, 0.4, i / nx); return [at(i, zc + up, -0.8), at(i, zc + up, h - 0.35), at(i, zc + up - 0.4, h, 0.4), at(i, zc - dn + 0.4, h, 0.4), at(i, zc - dn, h - 0.35), at(i, zc - dn, -0.8)]; };
    for (let i = 0; i < nx; i++) { const A = R(i), B = R(i + 1); for (let q = 0; q < 5; q++) m.quad(A[q], B[q], B[q + 1], A[q + 1], o); } for (const [i, r] of [[0, false], [nx, true]]) { const A = R(i); m.poly(r ? A : A.slice().reverse(), o); } }
}
export const buildZebra = (m, g0, o = {}) => { if (!o.hot) { m.push().rotY(CROSS.TURN); zebra(m, turned(g0), 0); m.pop(); } return m; };
const meltZebra = (m, g0) => { m.push().rotY(CROSS.TURN); zebra(m, turned(g0), (heat(1) + heat(-1)) / 2); m.pop(); return m; };

// ── столб ── белое литьё: стойка, голова со стеклом в глубокой рамке, коробка с воротничком под кнопку. e — сколько оплыло: стойка клонится, как стебель, голова — на её конце
const square = (w, h, r, z, n = 4) => { const P = []; for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w - r), cy = (q < 2 ? 1 : -1) * (h - r); for (let i = 0; i <= n; i++) { const a = (q + i / n) * TAU / 4; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); } } return P; };      // скруглённый квадрат, против часовой, если смотреть с +z
const STEM = CROSS.HEAD - 5.4, LEAN = 1.95;
const spine = (e, n = 18) => { const P = [[0, 0, 0]]; for (let i = 0; i < n; i++) { const [y, f] = P[i], a = LEAN * e * smooth(((i + 0.5) / n - 0.2) / 0.8), d = STEM / n * (1 - 0.12 * e); P.push([y + Math.cos(a) * d, f + Math.sin(a) * d, a]); } return P; };                                        // [высота, вперёд, наклон]
const REACHED = (([, f]) => -f - 11)(spine(1).at(-1));
// голова: лицом туда, где ждут с той стороны (от столба — в −z)
const onHead = (m, e) => { const S = spine(e), [y, f, a] = S[S.length - 1]; return m.push().move(0, y, -f).rotX(-a).move(0, CROSS.HEAD - STEM, 0).rotY(Math.PI); };
function pole(m, g, e = 0) {
  const [px, pz] = CROSS.POLE, y0 = g(px, pz), o = T(0.9), S = spine(e); m.push().move(px, y0, pz);
  m.lathe([[3.6 + 2.2 * e, -3], [3.6 + 2.4 * e, 0.5], [3.2 + 1.2 * e, 1.2], [1.9 + 0.7 * e, 2], [1.4 + 0.4 * e, 4.2]], 16, { ...o, smooth: true }); m.tube(S.map(([y, f]) => [0, y, -f]), u => (1.4 - 0.2 * u) * (1 + 0.35 * e * Math.max(0, 1 - 3 * u)), 12, { ...o, id: m.id() });
  onHead(m, e); const sag = 1 + 0.07 * e; m.loft([square(4.2, 4.2, 1.6, -3.6), square(5.3, 5.3, 1.7, -3.1), square(5.8, 5.8 * sag, 1.7, -1.8), square(5.9, 5.9 * sag, 1.6, 3.8), square(5.6, 5.6 * sag, 1.4, 4.5), square(5.05, 5.05, 1, 4.4), square(4.8, 4.8, 0.7, 1.5)], { ...o, id: m.id(), cap: 'a' }); m.pop();
  onBox(m, e); m.loft([square(2.2, 3.4, 0.9, -1.6), square(3, 4.4, 1.1, -1.2), square(3.05, 4.5, 1.1, 1.5), square(2.7, 4.1, 0.9, 2)], { ...o, id: m.id(), cap: 'ab' }); m.push().move(0, BTN.Y, 2).rotX(Math.PI / 2).lathe([[2.25, -0.2], [2.25, 0.5], [2.05, 0.75], [1.8, 0.75], [1.75, 0]], 20, { ...o, smooth: true }).pop(); m.pop();
  for (const x of [-6, 6]) m.tri([x, 12, REACHED], [x, 12, REACHED], [x, 12, REACHED], o); m.pop();                      // точки без площади там, куда свесится голова: печать не выпускает литое за первую его мерку (matter_plastic.js frameOf)
}
const BTN = { Y: -0.6, R: 1.66 };                                                          // кнопка на коробке; выше неё огонёк и стрелка
const onBox = (m, e) => m.push().move(0, CROSS.BOX - 3.5 * e, 0).rotY(CROSS.LOOK).move(0, 0, 1.9);
// красная кнопка: грибок. down — насколько утоплена
function knob(m, g, down, e = 0) { const [px, pz] = CROSS.POLE, r = BTN.R; m.push().move(px, g(px, pz), pz); onBox(m, e); m.move(0, BTN.Y, 2.1 - 0.75 * down).rotX(Math.PI / 2 + 0.5 * e).lathe([[r * 0.8, 0], [r, 0.3], [r * 1.02, 0.7], [r * 0.9, 1.15], [r * 0.6, 1.5], [r * 0.25, 1.64], [0, 1.66 + 1.6 * e]], 20, { ...(PRESS.cast ? T(0.8) : { ...RED, emis: 0 }), smooth: true, id: m.id() }); m.pop(); m.pop(); }

// ── стекло ── чёрное, на нём — рука или человечек. Точка — [вправо, вверх] от середины, стекло — ±4,9
const PLATE = 4.95, KH = 0.33, palmAt = (x, y, a) => { const X = (x + 2.6) * KH, Y = (y + 8.7) * KH, c = Math.cos(a), s = Math.sin(a); return [X * c + Y * s, -X * s + Y * c - 4.35]; };        // a — на сколько отклонилась от запястья
function palm(m, a, o) {
  const Z = 0.12, n = HAND.RIM.length, P = HAND.RIM.map(([x, y]) => [...palmAt(x, y, a), Z]), c = [...palmAt(-0.4, 0, a), Z]; for (let k = 0; k < n; k++) m.tri(c, P[(k + 1) % n], P[k], o);
  for (const [x, y, lean, L, r] of HAND.FIN) { const s = Math.sin(lean), q = Math.cos(lean), at = t => [x + s * t, y + q * t], w = r * 0.9; capsule(m, palmAt(...at(-1.6), a), palmAt(...at(L - w), a), w * KH * 1.06, w * KH * 0.94, Z, o); }
}
function capsule(m, a, b, r0, r1, z, o) { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = 5, P = []; for (let i = 0; i <= n; i++) { const u = t - TAU / 4 + i / n * TAU / 2; P.push([b[0] + Math.cos(u) * r1, b[1] + Math.sin(u) * r1, z]); } for (let i = 0; i <= n; i++) { const u = t + TAU / 4 + i / n * TAU / 2; P.push([a[0] + Math.cos(u) * r0, a[1] + Math.sin(u) * r0, z]); } m.poly(P, o); }
// человечек: ph — шаги (целое — нога на земле), go — идёт (1) или стоит (0), run — бежит, way — куда лицом. Голова отдельно от плеч, как у них принято
export function manJoints(ph, go, run) {
  const u = ph * Math.PI, A = go * mix(0.62, 0.92, run) + 0.05, K = go * mix(0.95, 1.8, run), lean = go * mix(0.09, 0.32, run), leg = s => { const a = A * Math.sin(u) * s, k = K * Math.max(0, Math.cos(u) * s) ** 0.8 + 0.06, kx = Math.sin(a + lean * 0.4) * 1.75, ky = -Math.cos(a + lean * 0.4) * 1.75; return [[kx, ky], [kx + Math.sin(a - k) * 1.8, ky - Math.cos(a - k) * 1.8], a - k]; };
  const legs = [leg(1), leg(-1)], low = Math.min(...legs.map(q => q[1][1])), hip = [0, -low], up = (x, y) => [hip[0] + x * Math.cos(lean) + y * Math.sin(lean), hip[1] + y * Math.cos(lean) - x * Math.sin(lean)], sh = up(0, 2.15), arm = s => { const a = -A * 1.05 * Math.sin(u) * s + lean, k = mix(0.12, mix(0.55, 1.5, run), go), e = [sh[0] + Math.sin(a) * 1.25, sh[1] - Math.cos(a) * 1.25]; return [e, [e[0] + Math.sin(a + k) * 1.2, e[1] - Math.cos(a + k) * 1.2]]; };
  return { hip, sh, head: up(0.12, 4.05), legs: legs.map(([k, f, a]) => [[hip[0] + k[0], hip[1] + k[1]], [hip[0] + f[0], hip[1] + f[1]], a]), arms: [arm(1), arm(-1)] };
}
function man(m, ph, go, run, way, o) {
  const J = manJoints(ph, go, run), y0 = -3.9, Z = 0.12, V = ([x, y]) => [x * way, y + y0], seg = (a, b, r0, r1) => capsule(m, V(a), V(b), r0, r1, Z, o), H = V(J.head); m.poly(Array.from({ length: 14 }, (_, k) => [H[0] + Math.cos(k / 14 * TAU) * 0.98, H[1] + Math.sin(k / 14 * TAU) * 0.98, Z]), o);
  seg(J.hip, J.sh, 0.78, 1.02); for (const [k, f, a] of J.legs) { seg(J.hip, k, 0.68, 0.6); seg(k, f, 0.6, 0.46); seg(f, [f[0] + Math.cos(a) * 0.75, f[1] + Math.sin(a) * 0.75 + 0.04], 0.44, 0.32); } for (const [e, h] of J.arms) { seg(J.sh, e, 0.5, 0.42); seg(e, h, 0.42, 0.34); }
}
// что на обоих стёклах и коробках. led — горит ли огонёк
function faces(m, G, show, led, melt = null) {
  for (const s of SIDES) onSide(m, G, s, g => {
    const [px, pz] = CROSS.POLE, e = melt ? melt(s) : 0; m.push().move(px, g(px, pz), pz); onHead(m, e).move(0, 0, 1.6); m.poly(square(PLATE, PLATE, 0.8, 0), { ...NIGHT, id: m.id() }); if (show) show(m, s); m.pop();
    onBox(m, e).move(0, 0, 2.08); const u = 3.0; m.poly(Array.from({ length: 10 }, (_, k) => [1.55 + Math.cos(k / 10 * TAU) * 0.42, u + Math.sin(k / 10 * TAU) * 0.42, 0]), led ? { ...RED, id: m.id() } : { ...NIGHT, id: m.id() }); { const o = { ...NIGHT, id: m.id() }; m.quad([-1.1, u - 0.22, 0], [0.7, u - 0.22, 0], [0.7, u + 0.22, 0], [-1.1, u + 0.22, 0], o); m.tri([-2.1, u, 0], [-1, u - 0.72, 0], [-1, u + 0.72, 0], o); } m.pop(); m.pop(); });        // стрелка: туда
}

// ── живое ── show: hand — ладонь, dark — ничего, man — человечек, wave — ладонь машет
// calm — сколько не трогают; from — с какой стороны ждал; ph, go, run, way — шаги человечка; on — ступил ли на зебру; bye — перешёл и ещё не обернулся
const START = { show: 'hand', t0: 0, calm: 0, press: -1e9, side: 1, from: 0, ph: 0, go: 0, run: 0, way: 1, step: false, on: false, left: 0, bye: false, ez: null, last: -1e9, tick: 0 };
export const S = { ...START }, forget = () => Object.assign(S, START);
const near = () => { const d = burnAt(...CROSS.AT) - burnNow(); return d < 900; };           // огонь подходит к кольцу
const CLICK = [0.2, b => b.hit(1, [[1320, 0.8, 0.006], [2450, 0.7, 0.004], [560, 0.6, 0.011]], 0.5).hit(0.62, [[1750, 0.8, 0.005], [3100, 0.6, 0.003], [690, 0.4, 0.008]], 0.35, 0.095)], TOK = [0.06, b => b.hit(1, [[930, 1, 0.007], [1480, 0.5, 0.005]], 0.7)], STEP = [0.05, b => b.hit(1, [[1650, 0.8, 0.004], [2900, 0.5, 0.0025], [720, 0.5, 0.006]], 0.4)];
// ход светофора: что сделал странник — то и на стекле. pressed — нажал сейчас; looks — смотрит на стекло, что обращено к нему
export function turnOf(t, dt, v, ex, ez, pressed, looks) {
  const { HW, WAIT, REST, WALK, WAVE } = CROSS, set = k => { S.show = k; S.t0 = t; }, u = t - S.t0, dz = S.ez === null || !(dt > 0) ? 0 : (ez - S.ez) / dt, on = Math.abs(ez) < HW && Math.abs(ex + 2) < 26; S.ez = ez; S.step = false;
  if (near()) { const was = Math.floor(S.ph); if (pressed) Object.assign(S, { press: t, side: ez > 0 ? 1 : -1 }); Object.assign(S, { show: 'man', go: 1, run: 1, way: 1, ph: S.ph + dt * 3.4 }); S.step = Math.floor(S.ph) > was; return; }
  if (pressed) { Object.assign(S, { press: t, calm: 0, side: ez > 0 ? 1 : -1, bye: false }); if (S.show !== 'hand') set('hand'); return; }
  if (S.show === 'hand') {
    const wait = !on && Math.abs(ex) < 46 && Math.abs(ez) < 100 && v < 6; S.calm = wait ? S.calm + dt : 0; if (S.bye && looks && Math.abs(ez) > HW + 2 && u > 0.3) { S.bye = false; set('wave'); } else if (S.calm > WAIT) { set('dark'); S.from = ez > 0 ? 1 : -1; }
  } else if (S.show === 'dark') { if (u > REST) { set('man'); Object.assign(S, { ph: 0.5, go: 1, run: 0, way: 1, on: false, left: 0, calm: 0, bye: false }); } }
  else if (S.show === 'wave') { if (u > WAVE) set('hand'); }
  else {
    // пошёл — в ногу: тот же счёт, что у шагов под ногами (main.js S.bob); ждёт на краю — перебирает на месте; встал посреди — встал и он
    if (on) S.on = true; const goes = v > 6, idle = !(S.on && on), way = goes && Math.abs(dz) > 5 ? (dz * S.from < 0 ? 1 : -1) : S.way, was = Math.floor(S.ph); if (way !== S.way) { S.way = way; S.ph = Math.round(S.ph); }
    S.ph += goes ? v * dt / strideOf(v) : idle ? dt * 1.75 : 0; S.step = Math.floor(S.ph) > was; S.go = cl(S.go + (goes || idle ? dt : -dt) * 6); S.run = cl(S.run + (v > 74 ? dt : -dt) * 5);
    const over = S.on && (S.from > 0 ? ez < -HW : ez > HW); S.left = over || (S.on && !on) ? S.left + dt : 0; if (S.left > (over ? 0.9 : 2)) { S.bye = over; set('hand'); } else if (!S.on && u > WALK) set('hand');
  }
}
export function liveCross(m, tk, E, g0, mem) {
  const G = turned(g0), t = tk / 60, [ex, ez] = own(E.x, E.z), d = Math.hypot(ex, ez), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.1); mem.t = t; if (Math.abs(t - S.last) > 6) forget(); S.last = t;
  const age = E.deed ?? Infinity, pressed = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4; mem.age = age;
  const s = ez > 0 ? -1 : 1, hx = s * CROSS.POLE[0] - ex, hz = s * CROSS.POLE[1] - ez, L = Math.hypot(hx, hz) || 1, looks = L < 420 && (hx * (E.fx * CA - E.fz * SA) + hz * (E.fx * SA + E.fz * CA)) / (L * (Math.hypot(E.fx || 0, E.fz || 0) || 1)) > 0.93; turnOf(t, dt, E.vel || 0, ex, ez, pressed, looks);
  const mute = !!E.paper || !!E.seam, snd = (k, make, x, z, o) => { if (!mute) sound(E, k, make, ...out(x, z), o); }, at = [S.side * CROSS.POLE[0], S.side * CROSS.POLE[1]]; if (pressed) snd('кнопка', CLICK, ...at, { R: 90, lv: 0.09, rate: 0.96 + 0.08 * roll(Math.floor(t * 9) % 97, 3) });
  if (d < 150) { if (S.show === 'man') { if (S.step) snd('человечек', STEP, 0, -S.from * 43, { R: 170, lv: 0.05, rate: Math.floor(S.ph) % 2 ? 1 : 0.9 }); } else if (S.show !== 'dark' && !(t < S.tick)) { S.tick = t + 1.5; snd('ждите', TOK, ...at, { R: 80, lv: 0.022 }); } }
  const u = t - S.t0, sway = S.show === 'wave' ? (E.calm ? 0.1 : 0.27) * Math.sin(u * TAU * (E.calm ? 0.5 : 0.95)) * smooth(u / 0.3) * smooth((CROSS.WAVE - u) / 0.5) : 0, led = t - S.press < 1.6;
  m.push().rotY(CROSS.TURN); faces(m, G, S.show === 'dark' ? null : S.show === 'man' ? (q => man(q, S.ph, S.go, S.run, -S.way, { ...WHITE, id: q.id() })) : (q => palm(q, sway, { ...RED, id: q.id() })), led); m.pop();
}
export function liveKnob(m, tk, E, g0) { const t = tk / 60, u = t - S.press, down = u < 0 ? 0 : u < 0.1 ? smooth(u / 0.045) : 1 - smooth((u - 0.1) / 0.16), G = turned(g0); m.push().rotY(CROSS.TURN); for (const s of SIDES) onSide(m, G, s, g => knob(m, g, s === S.side ? down : 0)); m.pop(); }

// ── огонь ── белое не горит, а течёт: стебли клонятся, головы свисают. До него человечек бежит, а накрыло — гаснет
const HEAT = { FROM: 2, LONG: 74 }, heat = s => { const [x, z] = out(s * CROSS.POLE[0], s * CROSS.POLE[1]); return smooth((burnNow() - burnAt(CROSS.AT[0] + x, CROSS.AT[1] + z) - HEAT.FROM) / HEAT.LONG); };
const flows = k => d => { const e = k(); return e >= 1 ? 1e9 : e > 0 ? (d < 500 ? 3 : 9) : 60; };
export const buildPole = s => (m, g0, o = {}) => { if (!o.hot) { m.push().rotY(CROSS.TURN); onSide(m, turned(g0), s, g => pole(m, g)); m.pop(); } return m; };
const meltPole = s => (m, g0, e = heat(s)) => { m.push().rotY(CROSS.TURN); onSide(m, turned(g0), s, g => pole(m, g, e)); m.pop(); return m; };
const meltKnob = (m, g0, e) => { m.push().rotY(CROSS.TURN); for (const s of SIDES) onSide(m, turned(g0), s, g => knob(m, g, 0, e ?? heat(s))); m.pop(); return m; };
let clock = 0; const fireFaces = (m, g0) => { const u = burnNow() - burnAt(...CROSS.AT), G = turned(g0); m.push().rotY(CROSS.TURN); faces(m, G, u < 6 ? q => man(q, clock * 3.4, 1, 1, -1, { ...WHITE, id: q.id() }) : null, false, heat); m.pop(); return m; };

// упоры у столба: [вперёд, куда смотрит коробка; вбок, прочь от дороги; радиус]. С одного круга идущий на кнопку соскальзывает и проходит мимо; два передних сходятся ложбиной — в ней (NOOK) он и встаёт.
// Цель у кнопки — веером, четыре точки в EYE от ложбины: с какой стороны на кнопку ни шёл, упёршись, видит её прямо перед собой, и F не гаснет (ux.js FOCUS: ближе четырёх единиц и сбоку взгляд цель теряет)
const STOP = [[0.6, 0, 4.4], [3.2, 5.4, 5.9], [5, -2.6, 4]], NOOK = [7.1, 0.9], EYE = 6.2, FAN = [-0.28, 0.1, 0.49, 0.87], LX = Math.sin(CROSS.LOOK), LZ = Math.cos(CROSS.LOOK);
const by = (s, f, b) => out(s * (CROSS.POLE[0] + LX * f + LZ * b), s * (CROSS.POLE[1] + LZ * f - LX * b)).map(v => +v.toFixed(2)), FEET = SIDES.flatMap(s => STOP.map(([f, b, r]) => [...by(s, f, b), r]));
const BTN_AT = SIDES.flatMap(s => FAN.map(a => { const [x, z] = by(s, NOOK[0] - Math.cos(a) * EYE, NOOK[1] - Math.sin(a) * EYE); return { x, z, y: CROSS.BOX + BTN.Y, r: 8, size: 6, reach: CROSS.REACH }; }));                // подписи своей нет: дело как дело (main.js)
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_button', CROSS.AT, { stone: true }, buildStreet, 1, [0, 0], FEET, [-66, 70, -124, 82], { live: liveCross, lives: [], view: [150, 6], press: BTN_AT, flow: fireFaces, own: d => (Math.min(heat(1), heat(-1)) >= 1 ? 1e9 : d < 420 ? 0 : 20), lamps: [{ x: 0, y: 0, z: 0, r: 1, k: 0, dot: false, at: () => ({ x: 0, y: 0, z: 0, k: 0 }), stop: (p, hot) => { if (hot) clock = p * 720; return p; } }] }],
  ['path_button_near', CROSS.AT, { stone: true, of: 'path_button' }, buildPole(1), 1, [0, 0], [], null, { cast: 0, flow: meltPole(1), own: flows(() => heat(1)) }],
  ['path_button_far', CROSS.AT, { stone: true, of: 'path_button' }, buildPole(-1), 1, [0, 0], [], null, { cast: 0, flow: meltPole(-1), own: flows(() => heat(-1)) }],
  ['path_button_zebra', CROSS.AT, { stone: true, of: 'path_button' }, buildZebra, 1, [0, 0], [], null, { cast: 0, flow: meltZebra, own: flows(() => (heat(1) + heat(-1)) / 2) }],
  ['path_button_red', CROSS.AT, { stone: true, of: 'path_button' }, m => m, 1, [0, 0], [], null, { cast: 4, live: liveKnob, lives: [], flow: meltKnob, own: d => { const e = Math.min(heat(1), heat(-1)), any = Math.max(heat(1), heat(-1)); return e >= 1 ? 1e9 : any > 0 ? 3 : d < 90 ? 0 : 60; } }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
