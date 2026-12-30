// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Пальма (равнина 9). Общее для всех — roadkit.js; литьё — matter_plastic.js
//   Почти в каждом городе страны есть двор с пальмой из пластиковых бутылок. Ствол — бурые: донце срезано, край надрезан и отогнут, каждая вложена в прежнюю. Листья — зелёные,
//   нарезаны полосками и нанизаны горлышками на проволоку. Клумбу делают из старой шины, край вырезают зубцами, белят; обводят бутылками, вкопанными горлышком вниз. Всё — из того, что
//   выпито, своими руками, для себя и соседей, и никого не спросив: с 2021 года за шину во дворе штрафуют.
//   Здесь: палисадник без дома посреди холодной степи. Издали — просто пальма. Ближе — бутылки: на стволе остались этикетки, на концах листьев висят горлышки с крышками, а в круге, где
//   все вкопаны горлышком вниз, одна стоит как стояла. А вблизи видно главное: земля под ней чёрная от воды, с лейки ещё капает, и к калитке ведут мокрые кляксы, шаг за шагом. Воду
//   принесли издалека: от лунки, вырубленной во льду озерца (road_p9.js), — у озерца плескало через край, у калитки уже нет. Кто — не видно. Пластиковую пальму не показывают: её берегут.
//   Кольцо сгорело — остались проволока, на которой всё держалось, чёрная шина и лейка в копоти. Проволока — та же пальма, и ветер качает её по-прежнему.
// Наше: степь вместо двора и палисадник без дома; полив; капли на дороге; одна вертушка на столбе (их ставят на грядках от кротов); что после огня проволока держит прежний изгиб.
// Рифмы (мир их не называет): единственное дерево (path_tenere) — железо на месте живого; рай на складне (path_map) — круг и дерево в середине; контейнер под замком на этой же дороге (am_bin).
//   Дорогой от городка у неё застаёт странника второе солнце (road_p9.js): единственный раз, когда над этой пальмой светит, как над пальмой, — и тень её обходит двор.
// Место: дорога тут прямая, и за кроной с обеих сторон небо; ради него вынуты пять последних тополей аллеи и остановка (clears). До неё — полторы сотни единиц целого кадра (main.js LINES).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, roll, smooth, sound } from './roadkit.js';
import { LAKE, overIce } from './road_p9_lake.js';
const TAU = Math.PI * 2, RAD = Math.PI / 180, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const P3 = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// ── МЕСТО И МЕРЫ ── начало — у корня; −z — к дороге, −x — городок. BED — где стоит бордюр, TIRE — шина, POT — земля в ней
export const PALM = { AT: [22648, 6601], H: 36.6, FOOT: 1.2, LEAN: [1.4, 4.6], BED: 12, TIRE: 6.2, POT: 2.3, N: 9 };
export const YARD = { X0: -25, X1: 17.5, Z0: -17.5, Z1: 17.5, G0: -15.5, G1: -3, H: 7.4, OPEN: 1.42 };
// ось ствола: у земли наклонён, кверху выпрямляется
const axis = u => { const k = 1 - (1 - u) * (1 - u); return [PALM.LEAN[0] * k, PALM.FOOT + (PALM.H - PALM.FOOT) * u, PALM.LEAN[1] * k]; };
const axisDir = u => unit([PALM.LEAN[0] * 2 * (1 - u), PALM.H - PALM.FOOT, PALM.LEAN[1] * 2 * (1 - u)]);
const toAxis = (m, d) => m.rotY(Math.atan2(d[0], d[2])).rotX(Math.acos(cl(d[1], -1, 1)));

// мера литого для печати (matter_plastic_room.js lumpOf): подошвой она берёт самый частый уровень точек, и у кроны им выходила середина листьев — крона печаталась в тени собственного подножия.
// Грань без площади глубоко под землёй ставит меру на место: подошва — у земли
const sill = m => m.tri([0, -24, 0], [0, -24, 0], [0, -24, 0], T(0.5));
// ── БУТЫЛКА ── узнают её по горлышку: плечи, шейка, кольцо, крышка в рубчик. Всё — в долях радиуса; горлышко крупнее настоящего в полтора раза, иначе за пять шагов его нет.
// Краски у частей разные, поэтому части — по своим строкам: бурое — в стволе, зелёное — в листьях, белое (этикетки, крышки) — в бордюре
const HEAD = [[1, 0], [0.88, 0.6], [0.54, 1.2], [0.38, 1.48], [0.37, 1.92], [0.57, 1.96], [0.57, 2.12]], LID = [[0.53, 2.12], [0.53, 2.62], [0.44, 2.72]], TOP = LID[2][1];
const head = (m, r, K, o) => m.lathe(HEAD.map(([a, y]) => [a * r, y * r]), K, { ...o, id: m.id(), smooth: true });
function lid(m, r, K = 14) { const id = m.id(); m.lathe(LID.map(([a, y]) => [a * r, y * r]), K, { id, inks: k => T(k % 2 ? 0.95 : 0.3) }); m.poly(m.ring(K, TOP * r, LID[2][0] * r), { ...T(0.9), id }); }
// полоса по боку бутылки, от угла a0 до a1; ys — низ и верх, cut — докуда доходит рваный край на каждой высоте
function strip(m, r, a0, a1, ys, o, cut = null) { const n = Math.max(2, Math.ceil((a1 - a0) / 0.5)); for (let k = 0; k < n; k++) for (let j = 0; j + 1 < ys.length; j++) { const e = (q, i) => (k + q === n && cut ? a1 + cut[i] : a0 + (a1 - a0) * (k + q) / n); m.quad(P3(e(0, j), r, ys[j]), P3(e(1, j), r, ys[j]), P3(e(1, j + 1), r, ys[j + 1]), P3(e(0, j + 1), r, ys[j + 1]), o); } }

// ── БОРДЮР ── бутылки вкопаны горлышком вниз: наружу смотрят донца, а донце у такой бутылки — цветок о пяти лепестках. Что выпито, из того и круг: зелёные, бурые, изредка белая.
// Одна стоит как стояла, горлышком вверх, — кто-то помогал; по ней узнаёшь и прочие
const RIM = 34, UP = { K: 9, R: 0.94, H: 2.7 }, inRim = i => { const a = i / RIM * TAU; return [Math.sin(a) * PALM.BED, Math.cos(a) * PALM.BED]; }, kindOf = i => { const q = roll(i, 63); return q < 0.17 ? 0 : q < 0.6 ? 1 : 2; };      // 0 — белая, 1 — зелёная, 2 — бурая
function sole(m, r, h, o, d) {
  const O = [0, h - 0.3, 0];
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = TAU / 10, V0 = P3(a - b, r * 0.94, h - 0.46), V1 = P3(a + b, r * 0.94, h - 0.46), F = P3(a, r, h - 0.3), E0 = P3(a - 0.34, r * 0.74, h), E1 = P3(a + 0.34, r * 0.74, h), B = q => [q[0], -0.7, q[2]];
    m.quad(B(V0), B(F), F, V0, o); m.quad(B(F), B(V1), V1, F, o); m.tri(V0, F, E0, o); m.tri(F, E1, E0, o); m.tri(F, V1, E1, o); m.tri(V0, E0, O, d); m.tri(E0, E1, O, o); m.tri(E1, V1, O, d); }
}
function rimOf(m, g, kind) {
  for (let i = 0; i < RIM; i++) { if (i === UP.K || kindOf(i) !== kind) continue; const [x, z] = inRim(i), id = m.id(); m.push().move(x, g(x, z), z).rotX((roll(i, 5) - 0.5) * 0.18).rotZ((roll(i, 7) - 0.5) * 0.18).rotY(roll(i, 9) * TAU); sole(m, 0.9, 2.1 + 0.7 * roll(i, 3), { ...T(0.9), id }, { ...T(0.3), id }); m.pop(); }
}
const onUp = (m, g) => { const [x, z] = inRim(UP.K); return m.move(x, g(x, z), z).rotZ(-0.07).rotX(0.05); };

// ── СТВОЛ ── бурые бутылки без донца, горлышком вниз: каждая вложена в прежнюю, край надрезан зубцами и отогнут. Внизу — самые большие
const SEG = (() => { const { N } = PALM, L = Array.from({ length: N }, (_, i) => mix(1.14, 0.84, i / (N - 1))), all = L.reduce((a, b) => a + b, 0); let s = 0; return L.map((v, i) => { const u = s / all; s += v; return { i, u, h: (PALM.H - PALM.FOOT) * v / all, r: mix(1.46, 0.86, Math.pow(i / (N - 1), 0.7)) }; }); })();
const onSeg = (m, q) => toAxis(m.move(...axis(q.u)), axisDir(q.u)), turnOf = q => { const d = axisDir(q.u); return Math.atan2(d[0], d[2]); };                                               // turnOf — на сколько повёрнуты оси бутылки: этикетка смотрит в свою сторону света
// этикетки: одна цела, у другой половину сорвали и угол отстал, от третьей — клок. a — сторона (0 — юг, −90° — к калитке), w — полширины, tear — рваный ли край; на бумаге — овал и полоса, слов нет
export const LABELS = [{ seg: 2, a: -118, w: 172, y: [1.5, 3.2], mark: [-118, 62] }, { seg: 4, a: -84, w: 74, y: [1.4, 3], mark: [-112], tear: true }, { seg: 6, a: 74, w: 42, y: [1.5, 2.6], mark: [], tear: true }];
function paper(m) {
  for (const L of LABELS) { const q = SEG[L.seg], R = q.r * 1.045, a = L.a * RAD - turnOf(q), w = L.w * RAD, [y0, y1] = L.y, o = { ...T(0.95), id: m.id() }, ys = [y0, mix(y0, y1, 0.35), mix(y0, y1, 0.7), y1]; m.push(); onSeg(m, q); strip(m, R, a - w, a + w, ys, o, L.tear ? [0.28, -0.1, 0.34, 0.06] : null);
    if (L.tear) { const e = a - w, c = [[0, 0], [-0.3, 0.32], [-0.42, 0.86]], E = (k, y) => P3(e + c[k][0], R + c[k][1], y - 0.42 * c[k][1]); for (let k = 0; k < 2; k++) m.quad(E(k + 1, y1), E(k + 1, mix(y0, y1, 0.42)), E(k, mix(y0, y1, 0.36)), E(k, y1), o); }
    m.pop(); }
}
function print(m) { for (const L of LABELS) { const q = SEG[L.seg], R = q.r * 1.075, w = L.w * RAD, [y0, y1] = L.y, y = mix(y0, y1, 0.6), o = { ...T(0.5), id: m.id() }; m.push(); onSeg(m, q); strip(m, R, L.a * RAD - turnOf(q) - w + 0.06, L.a * RAD - turnOf(q) + w - 0.12, [y0 + 0.12, y0 + 0.34], o);
  for (const c of L.mark) { const a = c * RAD - turnOf(q), W = 0.62 / q.r, H = 0.46; for (let k = -3; k < 3; k++) { const u = v => Math.sqrt(Math.max(0, 1 - (v / 3) ** 2)) * H; m.quad(P3(a + W * k / 3, R, y - u(k)), P3(a + W * (k + 1) / 3, R, y - u(k + 1)), P3(a + W * (k + 1) / 3, R, y + u(k + 1)), P3(a + W * k / 3, R, y + u(k)), o); } }
  m.pop(); } }
export function buildTrunk(m, g) {
  for (const q of SEG) {
    const { i, h, r } = q, K = i < 5 ? 9 : 8, id = m.id(), y = h - 0.2, body = { id, smooth: true }; m.push(); onSeg(m, q).rotY(i * 1.3 + roll(i, 2));
    m.lathe([[r * 0.7, -0.45], [r * 0.95, 0.42], [r, 0.92], [r * 0.94, 1.06], [r, 1.2], [r * 1.02, y]], K, { ...body, inks: (_, j) => T([0.3, 0.46, 0.2, 0.2, 0.66][j]) });
    const n = 8, w = Math.PI / n * 0.9; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, e = 0.86 + 0.3 * roll(k, i + 5), b = a + (roll(k, i + 9) - 0.5) * 0.16, o = { ...T(0.92), id: m.id() }, L = P3(a - w, r * 1.02, y), R = P3(a + w, r * 1.02, y), l = P3(b - w * 0.6, r * (1 + 0.5 * e), y + 0.9 * e), t = P3(b + w * 0.6, r * (1 + 0.5 * e), y + 0.9 * e); m.quad(L, R, t, l, o); m.tri(l, t, P3(b, r * (1 + 1.14 * e), y + 1.02 * e), o); }
    m.pop();
  }
  print(m); m.push(); onUp(m, g); strip(m, UP.R * 1.05, 0, TAU, [0.9, 2.1], { ...T(0.62), id: m.id() }); m.pop();                                                                          // и этикетка у той, что стоит
  sill(m); rimOf(m, g, 2); return m;
}
// ── ЛИСТЬЯ ── на верхушке — зелёная бутылка горлышком вверх; из горлышка веером выходят проволоки, на каждую горлышками к стволу нанизаны бутылки, распущенные на полоски. Крайняя цела: проволока
// продета в её крышку и завязана, на ней всё и держится. Висит горлышком вниз
// куда, насколько вверх, длина, куда смотрит конец
export const LEAF = [[56, 21, 76], [24, 22, 80], [46, 23, 78], [14, 20, 84], [58, 20.5, 74], [20, 22.5, 82], [44, 22, 78], [12, 20.5, 86]].map(([up, L, down], i) => ({ i, a: (i * 45 + 12 + (roll(i, 3) - 0.5) * 12) * RAD, up: up * RAD, down: down * RAD, L }));
const HUB = 2.3, FROM = 1.5, STEP = 2.62, END = 0.64, LONG = 1.9;                                  // END, LONG — крайняя бутылка: радиус и длина боков
// проволока листа: из горлышка вверх и наружу, дальше клонится сама
function rib(q) { const n = 28, p0 = axis(1), P = [[p0[0], p0[1] + HUB, p0[2]]], ds = q.L / n; for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, th = q.up - (q.up + q.down) * Math.pow(s, 1.05), p = P[k]; P.push([p[0] + Math.sin(q.a) * Math.cos(th) * ds, p[1] + Math.sin(th) * ds, p[2] + Math.cos(q.a) * Math.cos(th) * ds]); } return P; }
const at = (P, L, s) => { const f = cl(s / L, 0, 0.9999) * (P.length - 1), k = Math.floor(f), v = f - k; return [add(P[k], add(P[k + 1], P[k], -1), v), unit(add(P[k + 1], P[k], -1))]; };
// крайняя бутылка листа: где у неё начинаются плечи и куда смотрит крышка
const onEnd = (m, q) => { const P = rib(q), s = q.L + 0.6 - TOP * END, [p] = at(P, q.L, s - LONG), [e] = at(P, q.L, q.L); return toAxis(m.move(...p), unit(add(e, p, -1))).move(0, LONG, 0); };
// ветер в кроне — тот же, что качает деревья (render.js MODEL_VS): в графе узора у вершины — у какого ствола она, размах пряди и вес. Ствол стоит; лист — на пружинной проволоке, и чем дальше
// бутылка, тем шире она ходит; ходит целиком, а полоски на ней дрожат каждая сама. blow(вес…) — тем вершинам, что прибавились с прошлого раза: один на всех или каждой свой, [вес, размах]
const SWING = 1.7, swing = s => SWING * Math.pow(cl(s / 22, 0, 1.1), 1.5);
const windOn = m => { const X = m.M[9], Z = m.M[11]; let v = m.p.length / 3; return (...L) => { const v0 = v, n = m.p.length / 3; for (; v < n; v++) { const [w, free = 0] = L[(v - v0) % L.length], k = v * 4; m.q[k] = X; m.q[k + 1] = Z; m.q[k + 2] = -free; m.q[k + 3] = w; } }; };
export function buildLeaves(m, g) {
  { const p = axis(1), o = { ...T(0.8), smooth: true }; m.push().move(...p); toAxis(m, axisDir(1)).lathe([[0.86, -0.3], [0.86, 0.7]], 8, { ...o, id: m.id() }).move(0, 0.7, 0); head(m, 0.86, 8, o); m.pop(); }
  for (const q of LEAF) {
    const P = rib(q), n = Math.floor((q.L - FROM - 1.2) / STEP), blow = windOn(m);
    for (let j = 0; j < n; j++) {
      const [p, t] = at(P, q.L, FROM + j * STEP), k = mix(1.06, 0.64, j / (n - 1)), h = unit(cross([0, 1, 0], t)), up = cross(t, h), id = m.id(), S = j < 4 ? 8 : 7, seed = j + q.i * 9, side = a => add(h.map(v => v * Math.sin(a)), up, Math.cos(a)), w0 = swing(FROM + j * STEP + 0.8);
      const ring = (d, rr) => Array.from({ length: 5 }, (_, c) => add(add(p, t, d * k), side(c / 5 * TAU), rr * k)), belt = (A, B, o) => { for (let c = 0; c < 5; c++) m.quad(A[c], A[(c + 1) % 5], B[(c + 1) % 5], B[c], o); };
      const R1 = ring(0.5, 0.29); belt(ring(0, 0.27), R1, { ...T(0.95), id }); belt(R1, ring(1.5, 0.8), { ...T(0.8), id });
      blow([w0]);
      for (let c = 0; c < S; c++) {
        const a = (c + 0.5 + (roll(c, seed) - 0.5) * 0.4) / S * TAU, rad = side(a), w = add(h.map(v => v * Math.cos(a)), up, -Math.sin(a)), len = 3.05 * k * (0.84 + 0.3 * roll(c, seed + 7)), sg = (40 + 16 * roll(c, seed + 31)) * RAD, W = 0.31 * k, root = add(add(p, t, 1.45 * k), rad, 0.8 * k), dir = add(t.map(v => v * Math.cos(sg)), rad, Math.sin(sg)), pt = v => add(add(root, dir, len * v), [0, -1, 0], len * 0.44 * v * v), mid = pt(0.55), tip = pt(1), o = { ...T(Math.cos(a) < -0.35 ? 0.22 : 0.62 + 0.3 * roll(c, seed + 3)), id };
        const free = 0.6 + 0.8 * roll(c, seed + 41), M = [w0 + 0.25 * free, 0.1 * free], E = [w0 + 0.8 * free, 0.28 * free];
        m.quad(add(root, w, -W), add(root, w, W), add(mid, w, W * 0.92), add(mid, w, -W * 0.92), o); blow([w0], [w0], M, M); m.tri(add(mid, w, -W * 0.92), add(mid, w, W * 0.92), add(tip, w, W * 0.4), o); blow(M, M, E);
      }
    }
    m.push(); onEnd(m, q); m.lathe([[END * 0.94, -LONG], [END, 0]], 7, { ...T(0.75), id: m.id(), smooth: true }); head(m, END, 7, T(0.85)); m.pop(); blow([swing(q.L)]);
  }
  m.push(); onUp(m, g).move(0, UP.H, 0); lid(m, UP.R); m.pop();
  sill(m); rimOf(m, g, 1); return m;
}
// белое: что в круге, та бутылка, что стоит, бумага на стволе и крышки на концах листьев — на том же ветру
export function buildRing(m, g) {
  rimOf(m, g, 0); m.push(); onUp(m, g).lathe([[UP.R * 0.98, -0.8], [UP.R, 0.4], [UP.R, UP.H]], 10, { ...T(0.9), id: m.id(), smooth: true }).move(0, UP.H, 0); head(m, UP.R, 10, T(0.9)); m.pop(); paper(m);
  const blow = windOn(m); for (const q of LEAF) { m.push(); onEnd(m, q); lid(m, END, 8); m.pop(); blow([swing(q.L)]); }
  sill(m); return m;
}
// ── ДВОР ── подметённая земля, забор, калитка, дорожка к дороге; политое — чёрное
const DRY = { tone: 0.62, code: C.GROUND, emis: 0.03 }, WET = { tone: 0, code: C.GROUND, emis: 0.003 };
const dome = r => (r < PALM.BED ? 0.5 + 1.05 * (1 - (r / PALM.BED) ** 2) : 0.5);
// докуда мокро: по кругу неровно, у носика лейки — лужей, под уклон, к югу, вода ушла языком
export const CAN = -1.67;
const LIP = [8.16, 5.75];                                                                   // край сетки: сколько вперёд от середины лейки и какой высоты
// стоит боком к дороге: носик, ручка — лейку узнают по ним; h — куда носик, wet — против какого места бордюра она льёт
const canAt = () => { const a = CAN, x = Math.sin(a) * 15.6, z = Math.cos(a) * 15.6, h = Math.atan2(-z, -x) - 0.66, px = x + Math.cos(h) * LIP[0], pz = z + Math.sin(h) * LIP[0]; return { x, z, h, px, pz, wet: Math.atan2(px, pz) }; };
const bump = (a, b, w) => { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)); return Math.exp(-((d / w) ** 2)); };
const wetTo = (a, ca) => 12.9 + 0.5 * Math.sin(a * 5 + 1) + 0.45 * Math.sin(a * 11 + 2) + 2 * bump(a, ca, 0.26) + 4.4 * bump(a, 0.4, 0.2) + 1.4 * bump(a, 0.86, 0.13);
// штакетина: x — поперёк, низ на земле; верх — уголком
function picket(m, w, h, o) { const t = 0.2, F = z => [[-w, -0.6, z], [w, -0.6, z], [w, h - w, z], [0, h, z], [-w, h - w, z]], A = F(t), B = F(-t); m.poly(A, o); m.poly(B.slice().reverse(), o); for (const k of [2, 3]) m.quad(A[k + 1], A[k], B[k], B[k + 1], { ...o, tone: o.tone * 1.3 }); }
const bar = (m, a, b, w, h, o) => { const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d) || 1, n = [-d[1] / l * w, d[0] / l * w], q = (p, s, y) => [p[0] + n[0] * s, p[1] + y, p[2] + n[1] * s]; m.quad(q(a, 1, -h), q(b, 1, -h), q(b, 1, h), q(a, 1, h), o); m.quad(q(b, -1, -h), q(a, -1, -h), q(a, -1, h), q(b, -1, h), o); m.quad(q(a, 1, h), q(b, 1, h), q(b, -1, h), q(a, -1, h), o); };
function fence(m, g, a, b, s, lean = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.65), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), R = u => { const x = mix(a[0], b[0], u), z = mix(a[1], b[1], u); return [x, g(x, z), z]; }, id = m.id();
  for (const y of [2, 5.1]) for (let k = 0; k < 2; k++) { const p = R(k / 2), q = R((k + 1) / 2); p[1] += y + (roll(k, s + y) - 0.5) * 0.5; q[1] += y + (roll(k + 1, s + y) - 0.5) * 0.5; bar(m, p, q, 0.22, 0.42, { ...T(0.3), id }); }
  for (let k = 0; k < n; k++) { if (roll(k, s + 7) < 0.045) continue; const u = (k + 0.5) / n, [x, y, z] = R(u); m.push().move(x, y, z).rotY(yaw).move(0, 0, 0.45).rotX(lean).rotZ((roll(k, s) - 0.5) * (roll(k, s + 9) > 0.86 ? 0.5 : 0.14)); picket(m, 0.62 + 0.16 * roll(k, s + 1), YARD.H + (roll(k, s + 2) - 0.5) * 1.7, { ...T(0.3 + 0.24 * roll(k, s + 3)), id: m.id() }); m.pop(); }
}
const post = (m, g, x, z, h, s) => { m.push().move(x, g(x, z), z).rotZ((roll(s, 1) - 0.5) * 0.12).rotX((roll(s, 2) - 0.5) * 0.12); m.box(-0.75, -1, -0.75, 0.75, h, 0.75, { ...T(0.36), id: m.id(), skip: 'd' }); m.pop(); };
// дорожка: от калитки к дороге, навстречу идущему от городка
export const LANE = spline([[-20, -8.6, 3.4], [-25, -9.3, 2.7], [-33, -10, 2.6], [-42, -12, 2.3], [-51, -15.6, 1.8], [-61, -21, 0.3]], 3);
// след воды: от лунки у берега (road_p9_lake.js WELL) — на дугу, дугой к дороге, дорогой мимо забора и в калитку
const here = ([x, y]) => [x - PALM.AT[0], y - PALM.AT[1]];
export const TRAIL = [...[[LAKE.X + LAKE.WELL.X, LAKE.Y + LAKE.WELL.Z], [22717, 6640], [22714, 6627], [22705, 6602], [22688, 6579], [22670, 6567], [22648, 6566], [22618, 6569], [22602, 6575]].map(here), [-54, -18.6], [-46, -13.6], [-37, -10.9], [-31, -9.9], [-24.5, -9.3]];
const along = (P, step) => { const out = []; let left = 0; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = left; while (s < d) { const u = s / d; out.push([mix(a[0], b[0], u), mix(a[1], b[1], u)]); s += step(out.length); } left = s - d; } return out; };
const spot = (m, g, x, z, r, s, y, o) => { const Q = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU + s, q = r * (0.75 + 0.5 * roll(k, s)); const X = x + Math.sin(a) * q * 1.25, Z = z + Math.cos(a) * q; return [X, g(X, Z) + y, Z]; }); m.poly(Q, o); };
// несли полную: в такт шагу плескало через край — клякса, а впереди неё брызги. dx, dz — куда шли, r — сколько выплеснуло
function splash(m, g, x, z, dx, dz, r, s, y, o) {
  const blot = (u0, v0, a, b, n) => m.poly(Array.from({ length: n }, (_, k) => { const t = -k / n * TAU, q = 0.8 + 0.4 * roll(k, s + u0), u = u0 + Math.cos(t) * a * q, v = v0 + Math.sin(t) * b * q, X = x + dx * u - dz * v, Z = z + dz * u + dx * v; return [X, g(X, Z) + y, Z]; }), o);
  blot(0, 0, r * 1.5, r * 0.85, 7); for (let k = 0; k < 3; k++) if (roll(s, k + 21) > 0.25) blot(r * (1.9 + 0.8 * k + 0.6 * roll(s, k + 24)), r * (roll(s, k + 27) - 0.5) * 2.4, r * (0.5 - 0.1 * k), r * (0.34 - 0.06 * k), 4);
}
// подметённая земля двора и дорожка
function sand(m, g, o, up) {
  const { X0, X1, Z0, Z1 } = YARD, nx = 10, nz = 8, P = (i, j) => { const x = mix(X0 + 0.6, X1 - 0.6, i / nx), z = mix(Z0 + 0.6, Z1 - 0.6, j / nz); return [x, g(x, z) + up, z]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), o);
  const W = LANE.map((p, k) => { const a = LANE[Math.max(0, k - 1)], b = LANE[Math.min(LANE.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = p[2] * (0.88 + 0.28 * roll(k, 3)), n = [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; return [1, -1].map(s => { const x = p[0] + n[0] * s, z = p[1] + n[1] * s; return [x, g(x, z) + up + 0.02, z]; }); }); for (let k = 0; k + 1 < W.length; k++) m.quad(W[k][0], W[k][1], W[k + 1][1], W[k + 1][0], o);
}
export function buildYard(m, g, o = {}) {
  const { X0, X1, Z0, Z1, G0, G1 } = YARD, can = canAt();
  sand(m, g, { ...DRY, id: m.id() }, 0.36);
  // мокрое
  { const id = m.id(), w = { ...WET, id }, P = (r, a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, g(x, z) + dome(r), z]; }, belt = (L, A, B) => L.forEach((a, k) => { const b = L[(k + 1) % L.length] + (k + 1 < L.length ? 0 : TAU); m.quad(P(A(a), a), P(B(a), a), P(B(b), b), P(A(b), b), w); }), even = Array.from({ length: 16 }, (_, k) => k / 16 * TAU), edge = [...Array.from({ length: 46 }, (_, k) => k / 46 * TAU), ...[0.24, 0.31, 0.42, 0.48, 0.6, 0.66, 0.82, 0.88], ...[-0.34, -0.2, -0.07, 0.07, 0.2, 0.34].map(q => (can.wet + q + TAU) % TAU)].sort((a, b) => a - b);     // у языка и у лужи край нарезан чаще
    belt(even, () => 5.8, () => 9); belt(even, () => 9, () => 12.2); belt(edge, () => 11.8, a => wetTo(a, can.wet));
    const y = g(0, 0) + PALM.POT; m.poly(m.ring(14, y, 6), w);
    { const P = along([...TRAIL, [can.x - 3.6, can.z - 2]], k => (k < 16 ? 9 : 6.6) + 1.6 * roll(k, 17)), n = P.length; P.forEach(([x, z], k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, side = (k % 2 ? 1 : -1) * (1.1 + 0.9 * roll(k, 19)); splash(m, g, x - dz * side, z + dx * side, dx, dz, mix(1.5, 0.55, k / n) * (0.82 + 0.36 * roll(k, 18)), k, overIce(x + PALM.AT[0] - LAKE.X, z + PALM.AT[1] - LAKE.Y) < 0 ? 0.6 : 0.5, w); }); }       // на льду — поверх льда
    for (let k = 0; k < 26; k++) { const a = can.wet - 0.1 + (roll(k, 51) - 0.5) * 1.3, r = 13.6 + 4.6 * roll(k, 53) ** 1.4; spot(m, g, Math.sin(a) * r, Math.cos(a) * r, 0.16 + 0.42 * roll(k, 55) ** 2, k, 0.5, w); } }
  m.push().move(0, g(0, 0), 0); tire(m, 0.05, T(0.96, { emis: 0.18 }), BONE); m.pop();                       // побелка: и ночью светлая
  // забор и калитка
  fence(m, g, [X0, Z0], [X1, Z0], 11, -0.05); fence(m, g, [X1, Z0], [X1, Z1], 23, -0.09); fence(m, g, [X1, Z1], [X0, Z1], 37, 0.02); fence(m, g, [X0, Z1], [X0, G1], 41, -0.04); fence(m, g, [X0, G0], [X0, Z0], 53, -0.04);
  post(m, g, X0, Z0, YARD.H + 1, 1); post(m, g, X1, Z0, YARD.H + 0.6, 2); post(m, g, X1, Z1, YARD.H + 0.8, 3); post(m, g, X0, Z1, YARD.H + 0.4, 4); post(m, g, X0, G0, YARD.H + 1.4, 5); post(m, g, X0, G1, YARD.H + 1.7, 6);
  { const L = G1 - G0 - 1.6, y = g(X0, G1); m.push().move(X0 - 0.6, y + 0.7, G1 - 0.2).rotY(Math.PI / 2 + YARD.OPEN).rotZ(-0.045); const id = m.id(); for (const h of [1.6, 5]) m.box(0.2, h - 0.42, -0.25, L, h + 0.42, 0.2, { ...T(0.3), id }); m.push().move(0.4, 1.6, -0.45).rotZ(Math.atan2(3.4, L - 0.8)); m.box(0, -0.35, -0.2, Math.hypot(3.4, L - 0.8), 0.35, 0.1, { ...T(0.26), id: m.id() }); m.pop(); for (let k = 0; k < 5; k++) { m.push().move(1 + k * (L - 1.6) / 4, 0.4, 0.4).rotZ((roll(k, 61) - 0.5) * 0.06); picket(m, 0.72, YARD.H - 0.8 + (roll(k, 62) - 0.5), { ...T(k === 3 ? 0.9 : 0.34 + 0.2 * roll(k, 63)), id: m.id() }); m.pop(); } m.pop(); }
  return m;
}

// ── ЖЕЛЕЗО И РЕЗИНА ── шина, лейка, проволока
const SIDE = [[0.4, 0.1], [1.2, 0.3], [2.3, 0.1], [2.9, -0.35]], wall = y => { let k = 0; while (k < 2 && y > SIDE[k + 1][0]) k++; const [y0, r0] = SIDE[k], [y1, r1] = SIDE[k + 1]; return PALM.TIRE + mix(r0, r1, (y - y0) / (y1 - y0)); };
// шина лежит, вкопана наполовину; боковину надрезали зубцами и отогнули. up — кожица поверх (побелка)
function tire(m, up, body, tooth) {
  const n = 13, w = Math.PI / n, q = { ...tooth, id: m.id() }; m.lathe(SIDE.slice(up ? 1 : 0).map(([y, r]) => [PALM.TIRE + r + up, y]), 20, { ...body, id: m.id(), smooth: true });
  for (const e of up ? [1, -1] : [0]) for (let k = 0; k < n; k++) { const a = k / n * TAU, r = PALM.TIRE - 0.35 + e * up; m.tri(P3(a - w, r, 2.9), P3(a + w, r, 2.9), P3(a + (roll(k, 71) - 0.5) * 0.1, r + 0.8 + 0.25 * roll(k, 73), 4.8 + 0.5 * roll(k, 72)), q); }
}
// жесть: и в темноте светлее дерева
export function canForm(m) {
  const K = 14, tin = k => T(k, { id: m.id(), emis: 0.2 }), rim = { ...BONE, id: m.id() }, R = P => P.map(([r, y]) => m.ring(K, y, r)), ring = { hatch: 'along' };
  m.loft(R([[1.9, 0], [1.9, 0.45], [1.8, 0.55], [1.8, 2.05]]), { ...tin(0.97), ...ring }); m.loft(R([[1.8, 2.05], [1.91, 2.22], [1.8, 2.4], [1.8, 3.95]]), { ...tin(0.97), ...ring }); m.lathe([[1.8, 3.95], [1.95, 4], [1.95, 4.22]], K, { ...rim, smooth: true });
  m.poly(m.ring(K, 3.2, 1.79), { ...NIGHT, id: m.id() }); m.poly(m.ring(K, 4.12, 1.86).filter(q => q[0] > -0.1), tin(0.7));                                                       // нутро; спереди верх наполовину закрыт
  m.tube([[1.5, 0.75, 0], [3.5, 2.6, 0], [5.3, 4.9, 0]], u => 0.62 - 0.3 * u, 8, { ...tin(0.9), hatch: 'along' });
  m.push().move(5.2, 4.75, 0).rotZ(-0.98); m.lathe([[0.32, 0], [1.05, 1.05], [1.05, 1.25]], 12, { ...tin(0.86), smooth: true }); m.poly(m.ring(12, 1.25, 1.05), rim); { const id = m.id(); for (let k = 0; k < 9; k++) { const a = k / 8 * TAU, r = k === 8 ? 0 : 0.66; m.poly(m.ring(4, 1.29, 0.12).map(q => [q[0] + Math.sin(a) * r, q[1], q[2] + Math.cos(a) * r]), { ...NIGHT, id }); } } m.pop();
  m.tube([[3.7, 2.95, 0], [1.7, 3.8, 0]], 0.12, 4, tin(0.4)); m.tube([[1.5, 4.1, 0], [0.9, 5.7, 0], [-0.6, 6.4, 0], [-2.2, 5.8, 0], [-3.05, 4.2, 0], [-2.75, 2.3, 0], [-1.75, 1.2, 0]], 0.19, 5, tin(0.8));
}
const CK = 1.2;
const placeCan = (m, g, c) => m.push().move(c.x, g(c.x, c.z) + 0.3, c.z).rotY(-c.h).scale(CK);
export function buildIron(m, g, o = {}) {
  const y = g(0, 0), hot = !!o.hot; m.push().move(0, y, 0); tire(m, 0, T(0.1), T(0.12));
  { const d = { ...NIGHT, id: m.id() }, q = (a, yy) => P3(a, wall(yy) + 0.12, yy), n = 26; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const a = (k + (e > 0 ? 0.5 : 0)) / n * TAU, w = 0.034, y0 = e > 0 ? 1.68 : 1.05, y1 = e > 0 ? 2.26 : 1.6; m.quad(q(a - w - e * 0.05, y0), q(a + w - e * 0.05, y0), q(a + w + e * 0.05, y1), q(a - w + e * 0.05, y1), d); } } m.pop();       // протектор ёлочкой: побелка в канавки не легла
  placeCan(m, g, canAt()); canForm(m); m.pop();
  // проволока: до огня вся внутри бутылок; после — одна она и стоит, прутом в земле, и качается, как качались листья
  if (hot) { const w = { ...T(0.34), id: m.id() }, blow = windOn(m); for (const q of LEAF) { const P = rib(q), n = P.length - 1, K = P.map((_, k) => k).filter(k => k % 2 === 0); m.tube(K.map(k => P[k]), 0.15, 3, w); blow(...K.flatMap(k => Array(4).fill([swing(q.L * k / n)]))); }
    m.tube([add(axis(0), axisDir(0), -4.6), ...Array.from({ length: 9 }, (_, k) => axis(k / 8)), add(axis(1), [0, HUB, 0])], 0.3, 5, { ...T(0.3), id: m.id() }); }
  return m;
}

// ── ЖИВОЕ ── капля с лейки, блеск мокрого, вертушка, сухой шелест
// в мокром стоит шина, зубцами вниз: точка борта видна там, где её луч к глазу встречает землю, — обошёл пальму, и блеск обошёл вместе с тобой. Рябь рвёт его на ломти
function gleam(m, E, g, t) {
  const y0 = g(0, 0) + 1.15, H = E.y - y0, d = Math.hypot(E.x, E.z); if (d < PALM.BED + 2 || d > 220 || !(H > 3)) return;
  const id = m.id(), pale = e => ({ tone: 0, code: C.GROUND, emis: e, id }), spark = { ...BONE, id: m.id() }, R = PALM.TIRE, me = Math.atan2(E.x, E.z), n = 13;
  const mir = (a, r, y) => { const s = H / (H + y), b = a + 0.022 * Math.sin(t * 1.1 + y * 4.1) * Math.min(1, y); return [E.x + (Math.sin(b) * r - E.x) * s, E.z + (Math.cos(b) * r - E.z) * s]; };
  const lay = (o, ...Q) => { for (const q of Q) { const r = Math.hypot(...q); if (r > PALM.BED - 0.9 || r < R + 0.3) return; } m.poly(Q.map(([x, z]) => [x, g(x, z) + dome(Math.hypot(x, z)) + 0.07, z]), o); };
  for (let i = 0; i < 16; i++) { const a = me + ((i + 0.5) / 16 * 2 - 1) * 1.35, w = 1.35 / 16; for (const [p, q, e] of [[0.05, 0.8, 0.34], [0.95, 1.72, 0.27]]) lay(pale(e), mir(a - w, R + 0.25, p), mir(a + w, R + 0.25, p), mir(a + w, R + 0.25, q), mir(a - w, R + 0.25, q)); const j = i % 3; if (roll(i, 81) + 0.3 * Math.sin(t * 0.7 + i * 1.9) > 0.55) lay(spark, mir(a - w * 0.7, R + 0.25, 0.3 + j * 0.55), mir(a + w * 0.7, R + 0.25, 0.3 + j * 0.55), mir(a + w * 0.7, R + 0.25, 0.42 + j * 0.55), mir(a - w * 0.7, R + 0.25, 0.42 + j * 0.55)); }
  for (let k = 0; k < 64; k++) { const c = Math.cos(roll(k, 82) * TAU - me * 3 + 0.5 * Math.sin(t * 0.5 + k)); if (c < 0.9) continue; const a = me + (roll(k, 83) - 0.5) * 2.6, r = 7 + 4 * roll(k, 84), x = Math.sin(a) * r, z = Math.cos(a) * r, w = (0.12 + 0.3 * roll(k, 85)) * smooth((c - 0.9) * 14), ux = Math.cos(me) * w, uz = -Math.sin(me) * w, vx = Math.sin(me) * 0.07, vz = Math.cos(me) * 0.07; lay(spark, [x - ux, z - uz], [x + vx, z + vz], [x + ux, z + uz], [x - vx, z - vz]); }   // влага искрит: у каждой точки своя сторона
  for (let k = 0; k < n; k++) { const a = k / n * TAU, w = Math.PI / n; if (Math.cos(a - me) < 0.25) continue; for (const [p, q, e] of [[0, 0.3, 0.24], [0.38, 0.62, 0.2], [0.7, 0.96, 0.16]]) { const at = (e, v) => mir(a + e * w * (1 - v), mix(R - 0.35, R + 0.55, v), mix(1.75, 3.85, v)); lay(pale(e), at(-1, p), at(1, p), at(1, q), at(-1, q)); } }
}
// капля: набухает на краю сетки и падает; кто поставил лейку, ушёл только что
const DRIP = 4.3;
function drip(m, E, g, t, mem) {
  const c = canAt(), x = c.px, z = c.pz, y1 = g(c.x, c.z) + LIP[1], y0 = g(x, z) + dome(Math.hypot(x, z)) + 0.08, n = Math.floor(t / DRIP), u = t - n * DRIP - 3.2 * (0.5 + 0.5 * roll(n, 91)), fall = Math.sqrt(2 * (y1 - y0) / 140), o = { ...BONE, id: m.id() };
  if (mem.drop === undefined) mem.drop = n - 1; const drop = (y, r, l) => m.push().move(x, y, z).lathe([[0, -r], [r, 0], [r * 0.55, r * 0.9 * l], [0, r * 2.2 * l]], 5, o).pop();
  if (u < 0) drop(y1 - 0.2, 0.06 + 0.18 * smooth(1 + u / 2), 1); else if (u < fall) drop(y1 - 0.2 - 70 * u * u, 0.24, 1.6);
  else { if (mem.drop < n) { mem.drop = n; sound(E, 'пальма-капля', SND.drop, x, z, { R: 90, lv: 0.05, rate: 0.9 + 0.3 * roll(n, 93) }); }
    const v = (u - fall) / 0.7; if (v < 1) for (const q of [v, v - 0.3]) if (q > 0) { const r = 0.2 + 1.7 * smooth(q), w = 0.14 * (1 - q); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU, P = (s, e) => [x + Math.sin(s) * e, y0, z + Math.cos(s) * e]; m.quad(P(a, r - w), P(a, r), P(b, r), P(b, r - w), o); } } }
}
// вертушка: бутылка горлышком вниз на пруте, на угловом столбе, — их ставят на грядках, чтобы трещала. Прозрачная: видно её по контуру, по белой крышке и этикетке; три окна надрезаны и отогнуты
let spinner = null; function spinForm() {
  const m = spinner = new Mesh(), R = 0.88, up = y => (TOP - y) * R, glass = { ...T(0.05), smooth: true }, B = TOP * R, H = 5.7;
  m.lathe([[LID[2][0] * R, 0], [LID[1][0] * R, 0.09], [LID[1][0] * R, up(LID[0][1])]], 10, { ...BONE, id: m.id() }); m.lathe(HEAD.slice().reverse().map(([a, y]) => [a * R, up(y)]), 10, { ...glass, id: m.id() });
  m.lathe([[R, B], [R, H - 0.6]], 12, { ...glass, id: m.id() }); m.lathe([[R, H - 0.6], [R * 0.92, H - 0.2], [R * 0.6, H], [0, H - 0.3]], 10, { ...glass, id: m.id() }); strip(m, R * 1.03, 0, TAU, [B + 0.3, B + 1.35], { ...BONE, id: m.id() }); strip(m, R * 1.05, 0, TAU, [B + 0.52, B + 0.74], { ...NIGHT, id: m.id() });
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, p = y => P3(a, R, y), f = y => P3(a + 0.62, R * 2.05, y), y0 = B + 1.6, y1 = H - 0.7; m.quad(p(y0), f(y0 + 0.1), f(y1 - 0.1), p(y1), { ...BONE, id: m.id() }); }
  return m;
}
// листья не шумят, а трещат: полоски сухо щёлкают друг о друга, вразнобой; капля — тихо, в мокрую землю
const SND = { leaf: [0, 1, 2, 3].map(i => { const l = 0.16 + 0.07 * i; return [l * 1.3 + 0.12, b => b.grit(1, 16 + 9 * i, 1900, 7600, 0.9, l, 0, u => u ** (0.7 + 0.2 * i)).hiss(0.22, 2600, 9000, l, 0, 0.3, 1.1, 260).grit(0.6, 7, 1300, 4200, 1.6, l * 1.3, 0.03)]; }), drop: [0.16, b => b.drops(1, 2, 900, 1700, 0.02, 0.002).hit(0.5, [[190, 1, 0.016], [420, 0.5, 0.008]], 3)], tick: [0.09, b => b.hit(1, [[640, 0.5, 0.012], [1480, 0.8, 0.008], [2900, 0.6, 0.005], [4700, 0.3, 0.003]], 0.7).grit(0.3, 4, 2200, 6000, 0.7, 0.03, 0.004)] };
export const SOUNDS = [...SND.leaf.map((q, i) => ['лист ' + i, q]), ['капля', SND.drop], ['вертушка', SND.tick]];
export function livePalm(m, tk, E, g, mem) {
  const t = tk / 60, w = cl((E.wind || 0) * 1.5), slow = E.calm ? 0.3 : 1, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; const d = Math.hypot(E.x, E.z);
  if (d < 1200) { const x = YARD.X1, z = YARD.Z0, y = g(x, z) + YARD.H + 0.5; const was = Math.floor((mem.spin || 0) / TAU); mem.spin = (mem.spin || 0) + dt * slow * (0.5 + 13 * w * (0.7 + 0.3 * Math.sin(t * 0.9))); if (Math.floor(mem.spin / TAU) > was && w > 0.08) sound(E, 'пальма-вертушка', SND.tick, x, z, { R: 110, lv: 0.016 + 0.018 * w, rate: 0.9 + 0.2 * roll(was, 94) }); m.tube([[x, y, z], [x + 0.1, y + 1.7, z]], 0.13, 3, { ...NIGHT, id: m.id() }); m.push().move(x + 0.1, y + 1.2, z).rotZ(0.05 * Math.sin(mem.spin * 0.5)).rotY(mem.spin).stamp(spinner || spinForm()).pop(); }
  // свет у литого — по датчику (matter_plastic_room.js): подошёл и шевелишься — горит, встал — гаснет. Земле вокруг он светит, а форме почти нет: двору — своим светом, той же мерой, иначе ночью сухое не отличить от политого
  const dark = smooth((E.sky ? E.sky.moon || 0 : 0) * 1.8); if (dark > 0 && d < 700) {                                  // к ночной светлоте — уже в сумерки: на полпути печать кольца рассыпает песок в шум
    // повернул голову на три градуса — датчик снова видит человека (matter_plastic_room.js SENSE.TURN): и двор тоже, иначе вокруг светло, а подметённое чернеет ямой (проверка 30.12)
    const fx = E.fx || 0, fz = E.fz || 0, F = [fx, fz, Math.sqrt(Math.max(0, 1 - fx * fx - fz * fz))]; if (!mem.aim || F[0] * mem.aim[0] + F[1] * mem.aim[1] + F[2] * mem.aim[2] < Math.cos(3 * Math.PI / 180)) { mem.aim = F; mem.turn = t; }
    const still = Math.min(E.still || 0, t - mem.turn), want = d > 262 ? 0 : still < 5 ? 1 : still < 8 ? 0.5 : E.calm ? 0.35 : 0; mem.lamp = mem.lamp === undefined ? want : mem.lamp + cl(want - mem.lamp, -dt / 1.5, dt / 0.6);
    const e = DRY.emis + Math.round(dark * (0.01 + 0.43 * mem.lamp) * 50) / 50; if (mem.lit !== e) { mem.lit = e; mem.sand = (mem.sand || new Mesh()).clear(); sand(mem.sand, g, { ...DRY, emis: e, id: 1 }, 0.39); } m.stamp(mem.sand);
  }
  if (d < 260) { drip(m, E, g, t, mem); gleam(m, E, g, t); }
  if (mem.next === undefined) mem.next = t + 1; if (t > mem.next) { const n = Math.floor(t * 7), a = roll(n, 95) * TAU; mem.next = t + mix(2.8, 0.32, w) * (0.45 + roll(n, 96)); if (w > 0.05) sound(E, 'пальма-лист' + (n % 4), SND.leaf[n % 4], Math.sin(a) * 14, Math.cos(a) * 14, { R: 190, lv: 0.022 + 0.05 * w * (0.5 + roll(n, 97)), rate: 0.85 + 0.35 * roll(n, 98) }); }
}

// упоры: забор, клумба и углы за ней; в калитку входят — до лейки. Полотно калитки — кругами по тому, как распахнуто
const { X0, X1, Z0, Z1, G0, G1, OPEN } = YARD, GATE_FEET = [0.25, 0.6, 0.95].map(u => [+(X0 - 0.6 - Math.sin(OPEN) * 10.6 * u).toFixed(1), +(G1 - 0.2 - Math.cos(OPEN) * 10.6 * u).toFixed(1), 2.2]);
const YARD_FEET = [[0, 0, 13.2], [X0 - 2, X1 + 2, Z0 - 2, Z0 + 1.8], [X1 - 1.9, X1 + 2, Z0 - 2, Z1 + 2], [X0 - 2, X1 + 2, Z1 - 1.8, Z1 + 2], [X0 - 2, X0 + 1.8, G1 - 1, Z1 + 2], [X0 - 2, X0 + 1.8, Z0 - 2, G0 + 1], [-8, X1, Z0, -10], [-8, X1, 10, Z1], ...GATE_FEET];
const CAN_FEET = (c => [+c.x.toFixed(1), +c.z.toFixed(1), 2.8])(canAt());
// поляна: двор (на ней стояла остановка), кусок старой ограды рядом и пять тополей в конце аллеи — они вставали за кроной, когда идёшь домой. Она и у железа: двор сгорит, а небо за проволокой останется
const GLADE = [-54, 32, -28, 32], SKY = [[22577, 6650, 15], [22292, 6773, 8], [22269, 6760, 8], [22178, 6847, 8], [22164, 6875, 8], [22152, 6902, 8]].map(([x, y, r]) => { const [u, v] = here([x, y]); return [u - r, u + r, v - r, v + r]; });
export const ROWS = [
  ['path_palm', PALM.AT, {}, buildYard, 1, [0, 0], YARD_FEET, GLADE, { live: livePalm, lives: [livePalm], view: [120, 24], clears: SKY }],
  ['path_palm_iron', PALM.AT, { stone: true, of: 'path_palm' }, buildIron, 1, [0, 0], [[0, 0, PALM.TIRE + 1.6], CAN_FEET], GLADE, { clears: SKY }],
  ['path_palm_trunk', PALM.AT, { of: 'path_palm' }, buildTrunk, 1, [0, 0], [], null, { cast: 6 }],
  ['path_palm_leaf', PALM.AT, { of: 'path_palm' }, buildLeaves, 1, [0, 0], [], null, { cast: 2 }],
  ['path_palm_ring', PALM.AT, { of: 'path_palm' }, buildRing, 1, [0, 0], [], null, { cast: 0 }],
];
export const KEYS = [];
