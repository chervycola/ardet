// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Зеркала (север 9). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Рьюкан, Норвегия: полгода долина без солнца; 30 октября 2013 года на горе встали три гелиостата по 17 м² и привезли свет на площадь.
//   Щит — 64 × 54 единицы, те же 17 м². Каждый сам держит свой свет: нормаль — посередине между источником и овалом, как у настоящих. Днём источник — солнце
//   неба, ночью — то, что горит в середине мира; в сумерки щиты медленно поворачиваются от одного к другому, и овала в это время нет.
//   Свет — три пятна, по одному от щита. Городок цел — дышат вместе с костром; горит — мечутся вразнобой; взошёл Сол — сошлись в одно и стоят.
//   Источник виден в щите только тому, кто сам в его свете: у зеркала так и есть. Пламени в нём не рисуем — ровный кружок.
// Оси: +x — восток, +z — юг; начало — середина овала на дороге.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { HEART, burnNow, burnsAt } from './burn.js';
import { breathAt } from '../src/render/breath.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.8, code: C.CANDLE, emis: 2 };
const G = (tone, emis, id) => ({ tone, code: C.GROUND, emis: Math.max(0.002, emis), id });                                    // свет без контура: печатается растром
const v = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

// ── место ── овал — полуоси A и B, вытянут по лучам (AX — поворот); щиты — подошвы на гребне, W × H, ось на высоте UP; OUT — вынос стекла перед стойкой
export const AT = [12622, 1908], OVAL = { A: 54, B: 66, AX: 0.36 }, SH = { W: 64, H: 54, UP: 58, OUT: 10, AT: [[-144, -86], [-37, -133], [38, -157]] };
const CA = Math.cos(OVAL.AX), SA = Math.sin(OVAL.AX);
// овал ↔ земля: p — поперёк, q — вдоль лучей (к щитам — минус)
const ground = (p, q) => [p * CA + q * SA, -p * SA + q * CA]; export const inOval = (x, z) => [(x * CA - z * SA) / OVAL.A, (x * SA + z * CA) / OVAL.B];
const HOME = v.unit([HEART.x - AT[0], 180, HEART.y - AT[1]]);                                                        // середина мира: далеко на юге, у самой земли
// дорога мира в мерах вещи (world.js arteryLines road:north): через овал и дальше, между щитами — чтобы ни скамья, ни трава, ни валик на неё не встали и тропа не пропала под проталиной
const ROAD = [[82, 124], [28, 59], [14, 33], [0, -6], [-11, -28], [-29, -52], [-65, -92], [-81, -117], [-87, -141], [-84, -194], [-90, -260]];
const offLine = ([x0, z0], [x1, z1], x, z) => { const dx = x1 - x0, dz = z1 - z0, t = cl(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
const offRoad = (x, z) => { let b = 1e9; for (let i = 0; i < ROAD.length - 1; i++) b = Math.min(b, offLine(ROAD[i], ROAD[i + 1], x, z)); return b; };

// ── свет ── k — сила 0…1, each — у каждого щита своя, off — на сколько ушло его пятно (в долях овала)
export function lightOf(E, tk) {
  const s = E.sky, moon = s ? s.moon || 0 : 0, day = !s ? 1 : moon > 0 || s.night ? 0 : cl((s.sun || 0) / 0.45), t = tk / 60, burning = burnsAt(burnNow()), rise = smooth(E.rise || 0), calm = E.calm ? 0.35 : 1, br = breathAt(tk, 0);
  if (!(moon > 0 || (s && s.night))) return { day: true, k: day, off: [[0, 0], [0, 0], [0, 0]], each: [1, 1, 1], rise };
  // костёр цел: один вдох на всех. Пожар: у каждого щита свой, быстрый и рваный
  const fire = i => 0.52 + calm * (0.3 * Math.sin(t * (4.1 + i * 1.3) + i * 2) * Math.sin(t * 1.7 + i) + 0.26 * Math.sin(t * (7.7 - i) + i * 4) * Math.sin(t * 2.6 + i * 1.7));
  const each = [0, 1, 2].map(i => mix(burning ? 0.26 + 0.82 * cl(fire(i)) : 0.24 + 0.24 * br, 1, rise)), wild = (burning ? 0.3 : 0.06) * (1 - rise) * calm;
  return { day: false, k: smooth(moon * 1.3), rise, each, off: [0, 1, 2].map(i => [wild * (Math.sin(t * (1.7 + i * 0.4) + i * 2.1) + 0.5 * Math.sin(t * (3.6 - i * 0.6) + i)), wild * (Math.sin(t * (1.3 + i * 0.4) + i * 1.3) + 0.4 * Math.sin(t * 4.1 + i * 2.6))]) };
}

// ── щит ── оси: n — куда смотрит, r — вправо для смотрящего в лицо, u — вверх; M — середина стекла
const axes = (P, src) => { const n = v.unit(v.add(v.unit(v.sub([0, 0, 0], P)), src)), r = v.unit(v.cross([0, 1, 0], n)); return { M: v.add(P, n, SH.OUT), n, r, u: v.cross(n, r) }; };
const onto = (F, x, y, z = 0) => v.add(v.add(v.add(F.M, F.r, x), F.u, y), F.n, z);
const heads = gm => SH.AT.map(([x, z]) => [x, gm(x, z) + SH.UP, z]);
const inside = (m, F, f) => { const M = m.M, D = p => [M[0] * p[0] + M[3] * p[1] + M[6] * p[2], M[1] * p[0] + M[4] * p[1] + M[7] * p[2], M[2] * p[0] + M[5] * p[1] + M[8] * p[2]], O = D(F.M); m.push(); m.M = [...D(F.r), ...D(F.u), ...D(F.n), O[0] + M[9], O[1] + M[10], O[2] + M[11]]; f(); m.pop(); };
// eye — где идущий в долях овала (или null): в свету щита в стекле стоит кружок источника и ползёт по нему вслед за идущим
function plate(m, F, L, i, eye, far) {
  const { W, H } = SH, w = W / 2, h = H / 2, e = L.each[i] * L.k;
  inside(m, F, () => {
    m.box(-w, -h, -1.8, w, h, 0, { ...T(0.24), skip: 'f' });
    const ea = eye ? eye[0] - L.off[i][0] : 9, eb = eye ? L.off[i][1] - eye[1] : 9, hit = e > 0.08 ? smooth((1 - Math.max(Math.abs(ea), Math.abs(eb))) * 6) : 0;                      // стою ли я в его свете
    const fr = { ...(L.day ? T(0.12) : BONE), id: m.id() };
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const x0 = -w + 1 + (W - 2) * a / 3, x1 = x0 + (W - 2) / 3 - 0.7, y0 = -h + 1 + (H - 2) * b / 2, y1 = y0 + (H - 2) / 2 - 0.7; m.quad([x0, y0, 0.05], [x1, y0, 0.05], [x1, y1, 0.05], [x0, y1, 0.05], G(0.3, L.day ? 0.95 - 0.8 * hit : 0.1 + 0.95 * e, m.id())); }   // ночью стекло светлеет и темнеет вместе с тем, что ловит: по нему за триста шагов видно, что дома
    m.quad([-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0], { ...NIGHT, id: m.id() }); m.box(-w, -h - 0.9, -1.8, w, -h, 0.5, { ...fr, skip: 'db' }); m.box(-w, -h - 0.9, -1.8, w, -h, 0.5, { ...T(0.16), skip: 'uflr' }); m.box(-w, h, -1.8, w, h + 0.9, 0.5, fr);
    if (!far) { for (const x of [-w * 0.62, 0, w * 0.62]) m.box(x - 0.8, -h + 2, -5, x + 0.8, h - 2, -1.8, T(0.34)); for (const y of [-h * 0.55, h * 0.55]) m.box(-w + 2, y - 0.8, -4.4, w - 2, y + 0.8, -1.8, T(0.42)); }
    m.box(-w * 0.7, -1.7, -7.4, w * 0.7, 1.7, -4.4, T(0.3));
    if (hit > 0.05) { const R = (L.day ? 8 : 5 + 3 * L.each[i]) * hit, cx = cl(ea * w, -w + R + 2, w - R - 2), cy = cl(eb * h, -h + R + 2, h - R - 2), disc = (r, z, o) => m.poly(Array.from({ length: 18 }, (_, k) => [cx + Math.cos(k / 18 * TAU) * r, cy + Math.sin(k / 18 * TAU) * r, z]), o); disc(R + 2.2 * hit, 0.25, { ...G(1, 0.95, m.id()) }); disc(R, 0.4, { ...(L.day ? BONE : FIRE), id: m.id() }); }
  });
}
// нить света от точки к точке: лента к глазу, тоньше стали
function thread(m, a, b, w0, w1, eye, o) { const d = v.unit(v.sub(b, a)), e = v.unit(v.sub(eye, a)), s = v.unit(v.cross(d, e)); m.quad(v.add(a, s, -w0), v.add(b, s, -w1), v.add(b, s, w1), v.add(a, s, w0), o); }
const mote = (m, P, q, eye, o) => { const dx = P[0] - eye[0], dz = P[2] - eye[2], l = Math.hypot(dx, dz) || 1, rx = -dz / l * q, rz = dx / l * q; m.quad([P[0] - rx, P[1], P[2] - rz], [P[0], P[1] - q * 1.3, P[2]], [P[0] + rx, P[1], P[2] + rz], [P[0], P[1] + q * 1.3, P[2]], o); };
// луч: штрихи света от нижней кромки щита к овалу и алмазная пыль внутри — ледяные иглы, что висят в мороз в воздухе и блестят только в свету. Мельче точки кадра их нет — издали крупнее.
// Штрих — как в гравюре: прерывистый, к глазу тоньше, а ближе NEAR его нет совсем — свет, а не трос, под ним не проходят
const DUST = 60, RAYS = 9, DASH = 8, NEAR = 72;
const rayOf = (gm, F, L, i) => (a, b, u, low = false) => { const A = onto(F, a * SH.W / 2, b * SH.H / 2, 1.5), [x, z] = ground((a + L.off[i][0]) * OVAL.A * 0.94, (-b + L.off[i][1]) * OVAL.B * 0.94), B = [x, (low ? gm(x, z) : gm(0, 0)) + 0.8, z]; return v.add(A, v.sub(B, A), u); };
const rayEnds = (at, i, k) => { const c = -1 + 2 * (k + 0.5 + 0.6 * (roll(k, i + 80) - 0.5)) / RAYS; return [at(c, -1, 0), at(c * 0.94, 0.5 + 0.4 * roll(k, i + 90), 1, true)]; };
const dashes = (at, i, f, n = DASH, more = 0) => { for (let k = 0; k < RAYS; k++) { const [A, B] = rayEnds(at, i, k), D = v.sub(B, A); for (let j = 0; j < n; j++) { const q = k * 17 + j, u0 = (j + 0.45 * roll(q, i + 60)) / n, u1 = u0 + (0.38 + more + 0.34 * roll(q, i + 61)) / n; f(v.add(A, D, u0), v.add(A, D, u1), q); } } };
function beam(m, gm, F, L, i, eye, tk, calm) {
  const e = L.each[i] * L.k, at = rayOf(gm, F, L, i);
  if (e > 0.06) { const o = G(1, 0.95, 246), wide = (P, q) => { const d = Math.hypot(...v.sub(P, eye)); return Math.min(0.36, d * 0.0016) * (0.55 + 0.6 * roll(q, i + 70)) * (L.day ? 1 : 0.4 + 0.7 * e) * smooth((d - NEAR) / 60); }; dashes(at, i, (P, Q, q) => { const w0 = wide(P, q), w1 = wide(Q, q); if (Math.max(w0, w1) > 0.02) thread(m, P, Q, w0, w1, eye, o); }); }
  const s = calm ? 0 : tk / 60, dust = G(1, 0.95, 249);
  for (let k = 0; k < DUST; k++) {
    const u = (roll(k, i) + s * 0.004 * (0.5 + roll(k, 5))) % 1, a = 1.8 * (roll(k, i + 20) - 0.5), b = 1.8 * (((roll(k, i + 40) - s * 0.012 * (0.6 + roll(k, 7))) % 1 + 1) % 1 - 0.5), P = at(a, b, u), d = Math.hypot(P[0] - eye[0], P[1] - eye[1], P[2] - eye[2]);
    const tw = Math.abs(Math.sin(s * (0.7 + roll(k, 9)) + k * 1.7)), q = Math.max(0.14, Math.min(1.3, d * 0.0027)) * (0.3 + 0.7 * tw) * (0.5 + 0.5 * e); if (q < d * 0.0009 || d < 5) continue;
    mote(m, P, q, eye, dust);
  }
}

// ── земля овала ── чёрная проталина с рваной кромкой; свет ложится клетками
const RINGS_ = [0, 0.17, 0.33, 0.47, 0.59, 0.7, 0.79, 0.86, 0.91, 0.955, 1], BED = [...RINGS_, 1.08, 1.2, 1.36, 1.55];
// столбцы клеток: у гребня на севере-востоке земля крутая — там они втрое чаще
const STEEP = [1.95, 2.8, 24], ANG = (() => { const [a, b, n] = STEEP, L = [], rest = 40; for (let k = 0; k < n; k++) L.push(mix(a, b, k / n)); for (let k = 0; k < rest; k++) L.push(b + (TAU - (b - a)) * k / rest); return L; })(), SEG = ANG.length, angOf = k => ANG[k % SEG] + (k >= SEG ? TAU : 0);
const rag = a => 1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7 + 2) + 0.025 * Math.sin(a * 13), edge = (r, a) => ground(Math.sin(a) * r * rag(a) * OVAL.A, Math.cos(a) * r * rag(a) * OVAL.B);
const shine = (L, p, q) => { let e = 0; for (let i = 0; i < 3; i++) e += L.each[i] * (1 - smooth((Math.hypot(p - L.off[i][0], q - L.off[i][1]) - 0.86) / 0.4)); return e / 3 * L.k; };
// клетки проталины и снега вокруг неё — один раз на землю: высота, тон, место; каждый кадр меняется только свет.
// Углы у соседних клеток общие. Высота угла — такая, чтобы земля не вышла сквозь клетку нигде: каждую щупаем частой сеткой (шаг мельче шага земли) и, где бугор выше, поднимаем её углы
const LIE = 0.35, FEEL = 6;
export function bedOver(gm, R) {
  const V = R.map(r => Array.from({ length: SEG }, (_, k) => { const [x, z] = edge(r, angOf(k)); return [x, gm(x, z) + LIE, z]; })), at = (j, k) => V[j][R[j] === 0 ? 0 : k % SEG];
  const cells = []; for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < SEG; k++) cells.push({ r0: R[j], r1: R[j + 1], k, pts: R[j] === 0 ? [at(j, 0), at(j + 1, k), at(j + 1, k + 1)] : [at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1)] });
  for (let pass = 0; pass < 6; pass++) { let worst = 0; for (const { pts: q } of cells) for (let t = 1; t < q.length - 1; t++) { const A = q[0], B = q[t], D = q[t + 1]; for (let i = 0; i <= FEEL; i++) for (let j = 0; j <= FEEL - i; j++) { const u = i / FEEL, w = j / FEEL, o = 1 - u - w, e = gm(A[0] * o + B[0] * u + D[0] * w, A[2] * o + B[2] * u + D[2] * w) + LIE * 0.6 - (A[1] * o + B[1] * u + D[1] * w); if (e > 0) { worst = Math.max(worst, e); const f = e / (o * o + u * u + w * w); A[1] += f * o; B[1] += f * u; D[1] += f * w; } } } if (worst < 0.03) break; }
  return cells;
}
// клетка снаружи овала у дороги режется по её кромкам: полотно и под светом идёт ровной полосой, а не углами клеток → [[точки, дорога ли], …]
const WAY_W = 7, split = (P, f) => { const A = [], B = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = f(p), b = f(q); (a >= 0 ? A : B).push(p); if ((a < 0) !== (b < 0)) { const c = v.add(p, v.sub(q, p), a / (a - b)); A.push(c); B.push(c); } }); return [A, B]; };
function byWay(pts) {
  const cx = pts.reduce((n, p) => n + p[0], 0) / pts.length, cz = pts.reduce((n, p) => n + p[2], 0) / pts.length; let best = 1e9, S = null; for (let i = 0; i < ROAD.length - 1; i++) { const d = offLine(ROAD[i], ROAD[i + 1], cx, cz); if (d < best) { best = d; S = [ROAD[i], ROAD[i + 1]]; } }
  const [[x0, z0], [x1, z1]] = S, l = Math.hypot(x1 - x0, z1 - z0), side = p => ((p[0] - x0) * (z1 - z0) - (p[2] - z0) * (x1 - x0)) / l, [L, rest] = split(pts, p => side(p) - WAY_W), [M, R] = split(rest, p => side(p) + WAY_W); return [[L, false], [M, true], [R, false]].filter(q => q[0].length > 2);
}
const beds = new WeakMap(), NIGHT_WAY = 1.15;                                             // светлота полотна дорог ночью — как у земли (render.js NIGHT_ROAD_TONE): клетки снаружи овала видны только ночью
function bedOf(gm) {
  let B = beds.get(gm); if (B) return B; const snow = gm.tone ?? 0.84;
  // дорога в проталине талая — темнее той же дороги снаружи, но светлее голой земли по бокам: тропа не теряется. rime — светлота ночью: край проталины схватывает инеем, клетками, и к снегу он сходит
  // постепенно, а не чёрным серпом там, откуда ушёл свет
  B = bedOver(gm, BED).flatMap(c => { const a = (angOf(c.k) + angOf(c.k + 1)) / 2, rm = (c.r0 + c.r1) / 2, wet = c.r1 <= 1, rim = !wet && c.r0 === 1, [x, z] = edge(rm, a), tone = wet ? mix(0.3, 0.16 + 0.14 * roll(c.k, Math.round(c.r0 * 50)), smooth((offRoad(x, z) - 5) / 8)) * (c.r1 > 0.95 ? 0.6 : 1) : snow, one = { wet, under: rim && c.pts.every(p => offRoad(p[0], p[2]) > 15), tone, rime: mix(tone, (offRoad(x, z) < WAY_W ? NIGHT_WAY : snow) * (0.26 + 0.34 * roll(c.k, 57)), smooth((rm - 0.82) / 0.16)), p: Math.sin(a) * rm * rag(a), q: Math.cos(a) * rm * rag(a), pts: c.pts }; return wet || one.under || c.pts.every(p => offRoad(p[0], p[2]) > 16) ? [one] : byWay(c.pts).map(([pts, way]) => ({ ...one, pts, tone: way ? NIGHT_WAY : snow })); });
  beds.set(gm, B); return B;
}
// снежный валик по краю проталины: внутри срез, снаружи скат. У дороги сходит на нет — там его стоптали
const RIM = 64, ridge = a => 1.5 + 0.9 * Math.sin(a * 5) + 0.6 * Math.sin(a * 11), LAMP = [SH.AT.reduce((s, p) => s + p[0] / 3, 0), SH.UP, SH.AT.reduce((s, p) => s + p[1] / 3, 0)];
function rimOf(gm) {
  const B = bedOf(gm); if (B.rim) return B.rim; const R = B.rim = { m: new Mesh(), of: [] }, snow = { tone: (gm.tone ?? 0.84) * 1.05, code: C.GROUND, emis: 0, id: 0 }, P = (r, a, up) => { const [x, z] = edge(r, a); return [x, gm(x, z) + up, z]; };
  // k — сколько света берёт бок: к щитам лицом — весь, от них — половину; dusk — светлота ночью: днём срез печатается штрихом, а ночью он — тот же снег, что рядом, и той же печатью
  const side = (pts, o, r, a, dusk) => { const at = R.m.a.length; R.m.quad(...pts, o); const n = R.m.n.slice(-3), c = [0, 1, 2].map(i => (pts[0][i] + pts[1][i] + pts[2][i] + pts[3][i]) / 4); R.of.push({ at, to: R.m.a.length, tone: o.tone, code: o.code, dusk, p: Math.sin(a) * r * rag(a), q: Math.cos(a) * r * rag(a), k: 0.5 + 0.5 * Math.max(0, v.dot(n, v.unit(v.sub(LAMP, c)))) }); };
  const at = Array.from({ length: RIM + 1 }, (_, k) => { const a = k / RIM * TAU, w = smooth((offRoad(...edge(1.04, a)) - 8) / 9), on = (r, up) => P(1 + r * w, a, mix(0.3, up, w)); return { a, w, foot: on(0, 0.3), top: on(0.035, ridge(a)), out: on(0.12, 0.2) }; });
  for (let k = 0; k < RIM; k++) { const A = at[k], E = at[k + 1], a = (A.a + E.a) / 2; if (A.w + E.w < 0.02) continue; side([A.foot, E.foot, E.top, A.top], { ...T(0.3), id: 250 }, 1.02, a, 0.7); side([A.top, E.top, E.out, A.out], snow, 1.08, a, snow.tone); }
  return R;
}
export function bedMesh(gm) { const m = new Mesh(); for (const c of bedOf(gm)) if (c.wet) m.poly(c.pts, G(c.tone, 0, 1)); return m; }
function patch(m, gm, L) {
  const B = bedOf(gm), id = m.id();
  if (!B.T) { B.T = new Mesh(); for (const c of B) if (c.wet) { c.at = B.T.a.length; B.T.poly(c.pts, G(c.tone, 0, 1)); c.to = B.T.a.length; } }
  const A = B.T.a, up = L.day ? 0.16 : 0.9; for (const c of B) if (c.wet) { const e = Math.max(0.002, shine(L, c.p, c.q) * up), tone = L.day ? c.tone : mix(c.tone, c.rime, L.k); for (let k = c.at; k < c.to; k += 4) { A[k] = tone; A[k + 3] = e; } } m.stamp(B.T, { id });
  if (!L.day) for (const c of B) if (!c.wet && !c.under) { const e = shine(L, c.p, c.q); if (e > 0.03) m.poly(c.pts, G(c.tone, e * 0.6, id)); }
  // валик: днём — снег и тёмный срез, как всякий снег; ночью светится вместе с соседями — без этого он лежал между двумя светлыми полями чёрной лентой
  const K = rimOf(gm); for (const c of K.of) { const e = L.day ? 0 : shine(L, c.p, c.q) * 0.9 * c.k, tone = L.day ? c.tone : mix(c.tone, c.dusk, L.k); for (let k = c.at; k < c.to; k += 4) { K.m.a[k] = tone; K.m.a[k + 1] = L.day ? c.code : C.GROUND; K.m.a[k + 3] = e > 0.03 ? e : 0; } } m.stamp(K.m, { keep: true });
}
// после огня: щиты светят на пепел. Свет лежит клетками — внутри овала гуще, к краю редеет до ничего; под ним пятна гари и линии земли, как на пепелище кругом, только ночью по светлому
const GLOW = Array.from({ length: 21 }, (_, k) => k * 0.066), LINE = 2.8;
const flake = (x, z) => { const q = (s, n) => { const i = Math.floor(x / s), j = Math.floor(z / s), u = smooth(x / s - i), w = smooth(z / s - j), r = (a, b) => roll(i + a + n, j + b); return mix(mix(r(0, 0), r(1, 0), u), mix(r(0, 1), r(1, 1), u), w); }; return 0.6 * q(11, 3) + 0.4 * q(4.5, 9); };
function glow(m, g) {
  const id = m.id(), ink = { ...NIGHT, id: 0 };
  for (const c of bedOver(g, GLOW)) {
    const a = (angOf(c.k) + angOf(c.k + 1)) / 2, r = (c.r0 + c.r1) / 2, [x, z] = edge(r, a), n = flake(x, z), full = 1 - smooth((r - 0.62) / 0.62), e = 0.62 * full * mix(0.46, 1.1, smooth(n * 1.4 - 0.2)) - 0.1 * roll(c.k, r * 60) * (1 - full); if (e < 0.05) continue;
    m.poly(c.pts, G(0.12 + 0.2 * n, e, id));
    if (e > 0.2) for (let t = 1; t < c.pts.length - 1; t++) { const T3 = [c.pts[0], c.pts[t], c.pts[t + 1]], lo = Math.min(...T3.map(p => p[1])), hi = Math.max(...T3.map(p => p[1])); for (let h = Math.ceil(lo / LINE) * LINE; h < hi; h += LINE) { const X = []; for (let i = 0; i < 3; i++) { const P = T3[i], Q = T3[(i + 1) % 3]; if ((P[1] < h) !== (Q[1] < h)) X.push(v.add(P, v.sub(Q, P), (h - P[1]) / (Q[1] - P[1]))); } if (X.length < 2) continue; const [P, Q] = X, l = Math.hypot(Q[0] - P[0], Q[2] - P[2]); if (l < 0.05) continue; const w = 0.24, nx = -(Q[2] - P[2]) / l * w, nz = (Q[0] - P[0]) / l * w, up = 0.12, q = [[P[0] - nx, P[1] + up, P[2] - nz], [Q[0] - nx, Q[1] + up, Q[2] - nz], [Q[0] + nx, Q[1] + up, Q[2] + nz], [P[0] + nx, P[1] + up, P[2] + nz]]; m.quad(...((nx * (Q[2] - P[2]) - nz * (Q[0] - P[0])) < 0 ? q : q.reverse()), ink); } }
  }
}
// и бледные нити к щитам. Неподвижное не умеет сходить на нет у глаза — кроме проводов: их толщину даёт краска, от дали до глаза (render.js MODEL_VS, метка −1 в графе узора: точка сдвигается по
// нормали, и чем нормаль длиннее, тем круче нить толстеет). Так и здесь: подошёл — волос, отошёл — черта; свет, а не трос. Каждая черта — две полоски крест-накрест: видна и с дороги, и с поля. Что прошло бы у самых глаз идущего по дороге — не рисуем
const HAIR = 0.02, SWELL = 6, WAY = ROAD.slice(1).flatMap((p, i) => Array.from({ length: 8 }, (_, k) => [mix(ROAD[i][0], p[0], k / 8), mix(ROAD[i][1], p[1], k / 8)]));
function paleRays(m, g, F, L) {
  const o = G(0, 0.9, 246), eyes = WAY.map(([x, z]) => [x, g(x, z) + 21, z]); F.forEach((f, i) => dashes(rayOf(g, f, L, i), i, (P, Q, q) => {
    const d = v.sub(Q, P); if (eyes.some(e => Math.hypot(...v.sub(e, v.add(P, d, cl(v.dot(v.sub(e, P), d) / v.dot(d, d))))) < 14)) return;
    const s = v.unit(v.cross(d, [0, 1, 0])), t = v.unit(v.cross(s, d)), w = SWELL * (0.75 + 0.5 * roll(q, i + 70));
    for (const [e, up] of [[s, t], [t, s]]) { m.quad(v.add(P, e, -HAIR), v.add(Q, e, -HAIR), v.add(Q, e, HAIR), v.add(P, e, HAIR), o); const n0 = m.n.length - 12, q0 = m.q.length - 16, E = m.D(...e), U = m.D(...up); for (let j = 0; j < 4; j++) { for (let c = 0; c < 3; c++) m.n[n0 + j * 3 + c] = E[c] * (j < 2 ? -w : w) + U[c] * 0.02; m.q[q0 + j * 4 + 3] = -1; } }
  }, 7, 0.16));
}
// лужицы талой воды: в них стоит то же, что в щитах, — днём белое, ночью тёплое
const POOLS = [[-0.42, -0.35, 5.5, 2.8], [0.5, 0.1, 6.5, 3.2], [-0.2, 0.42, 4.6, 2.4], [0.34, -0.55, 4, 2.2], [0.62, 0.42, 3.4, 2]].map(([p, q, a, b], i) => [...ground(p * OVAL.A, q * OVAL.B), a, b, i]);
// видит ли глаз в воде щит: луч от глаза отражается от воды и попадает в стекло
const inPool = (F, P, eye) => { const d = [P[0] - eye[0], eye[1] - P[1], P[2] - eye[2]], den = v.dot(d, F.n); if (den > -1e-6) return false; const t = v.dot(v.sub(F.M, P), F.n) / den, H = v.sub(v.add(P, d, t), F.M); return t > 0 && Math.abs(v.dot(H, F.r)) < SH.W * 0.62 && Math.abs(v.dot(H, F.u)) < SH.H * 0.75; };
// тёплых пятен в кадре — не больше трёх: стою в свету — оно в щитах, со стороны — в воде
function pools(m, gm, L, F, eye, lit) { for (const [x, z, a, b, i] of POOLS) { const y = gm(x, z) + 1.05, e = shine(L, ...inOval(x, z)), P = k => Array.from({ length: 12 }, (_, j) => { const u = -j / 12 * TAU, r = (1 + 0.09 * Math.sin(u * 3 + i) + 0.07 * Math.sin(u * 2 + i * 2)) * k; const X = x + Math.cos(u) * a * r, Z = z + Math.sin(u) * b * r; return [X, gm(X, Z) + (k < 1 ? 1.35 : 1.1), Z]; }), see = e > 0.06 && F.some(f => inPool(f, [x, y, z], eye)); m.poly(P(1), { ...NIGHT, id: m.id() }); if (e > 0.06) m.poly(P(see ? 0.86 : 0.5), { ...(see && !L.day && !lit ? FIRE : BONE), id: m.id() }); } }

// ── снег над дорогой ── идёт всегда; над овалом до земли не долетает
const FALL = 130, SKY = 74, falls = new WeakMap();
function snow(m, gm, L, eye, tk, calm) {
  let Y = falls.get(gm); if (!Y) falls.set(gm, Y = Array.from({ length: FALL }, (_, k) => gm((roll(k, 61) * 2 - 1) * 128, (roll(k, 62) * 2 - 1) * 128)));
  const t = calm ? 40 : tk / 60, o = G(1, 0.95, 248);
  for (let k = 0; k < FALL; k++) {
    const R = 128, x = (roll(k, 61) * 2 - 1) * R + 5 * Math.sin(t * 0.5 + k), z = (roll(k, 62) * 2 - 1) * R + 4 * Math.cos(t * 0.4 + k * 2), y0 = Y[k], y = SKY * (1 - ((t * (0.055 + 0.03 * roll(k, 63)) + roll(k, 64)) % 1)), [p, q] = inOval(x, z), warm = L.k * (1 - smooth((Math.hypot(p, q) - 0.85) / 0.25));
    const melt = warm > 0 ? mix(1, smooth((y - 13) / 16), warm) : 1, d = Math.hypot(x - eye[0], y0 + y - eye[1], z - eye[2]); if (melt < 0.08 || d < 14) continue; mote(m, [x, y0 + y, z], Math.max(0.2, d * 0.002) * (0.7 + 0.6 * roll(k, 65)) * melt, eye, o);
  }
}

// ── скамьи ── полукруг спинами к городку, лицом к щитам; проход дороги свободен. Шезлонг — один
const BENCH = [-72, -34, 61, 96].map(a => { const u = a * Math.PI / 180, [x, z] = ground(Math.sin(u) * 0.86 * OVAL.A, Math.cos(u) * 0.86 * OVAL.B), [bx, bz] = ground(Math.sin(u) * 0.3 * OVAL.A, Math.cos(u) * 0.3 * OVAL.B); return { x, z, yaw: Math.atan2(bx - x, bz - z), L: 15 }; });
const CHAIR = (() => { const [x, z] = ground(-0.5 * OVAL.A, 0.06 * OVAL.B); return { x, z, yaw: Math.atan2(SH.AT[1][0] - x, SH.AT[1][1] - z) }; })();
const along = (b, k, f = 0) => [b.x + Math.cos(b.yaw) * k + Math.sin(b.yaw) * f, b.z - Math.sin(b.yaw) * k + Math.cos(b.yaw) * f];
function bench(m, g, b) {
  const y = g(b.x, b.z); m.push().move(b.x, y, b.z).rotY(b.yaw);
  for (const x of [-b.L + 3, b.L - 3]) { m.box(x - 0.7, -4, 2, x + 0.7, 6, 3.4, T(0.16)); m.box(x - 0.7, -4, -3.4, x + 0.7, 13.6, -2, T(0.16)); m.box(x - 0.6, 5, -3, x + 0.6, 6, 3, T(0.16)); }
  for (let k = 0; k < 3; k++) m.box(-b.L, 6, -2.8 + k * 2.3, b.L, 7, -1 + k * 2.3, T(0.6)); for (let k = 0; k < 2; k++) m.box(-b.L, 9 + k * 2.7, -3.9, b.L, 11 + k * 2.7, -3, T(0.6));
  m.box(-b.L + 0.6, 13.7, -4.6, b.L - 0.8, 14.7, -2.6, { ...T(0.95), code: C.GROUND, emis: 0.004 });                                        // снег на спинке — с той стороны, куда свет не достаёт
  m.pop();
}
function deckchair(m, g) {
  m.push().move(CHAIR.x, g(CHAIR.x, CHAIR.z), CHAIR.z).rotY(CHAIR.yaw); const o = T(0.18);
  for (const s of [-1, 1]) { m.tube([[s * 4.4, -0.5, 8.5], [s * 4.4, 13.5, -7]], 0.42, 5, { ...o, cap: true }); m.tube([[s * 3.7, -0.5, -7.5], [s * 3.7, 6.2, 8.8]], 0.42, 5, { ...o, cap: true }); }
  m.tube([[-4.4, 13.4, -6.9], [4.4, 13.4, -6.9]], 0.4, 5, o); m.tube([[-4.4, 6, 8.4], [4.4, 6, 8.4]], 0.4, 5, o);
  const id = [m.id(), m.id()], S = u => [mix(13.2, 5.9, u) - 5.2 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.9, mix(-6.8, 8.2, u)]; for (let k = 0; k < 8; k++) for (let j = 0; j < 5; j++) { const [y0, z0] = S(k / 8), [y1, z1] = S((k + 1) / 8), x0 = -3.6 + j * 1.44, x1 = x0 + 1.44, i = { ...(j % 2 ? NIGHT : BONE), id: id[j % 2] }; m.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], i); m.quad([x0, y0 - 0.12, z0], [x1, y0 - 0.12, z0], [x1, y1 - 0.12, z1], [x0, y1 - 0.12, z1], i); }
  m.pop();
}
const DRIPS = BENCH.flatMap((b, i) => [[-9, i], [4, i + 7], [11, i + 13]].map(([k, s]) => [...along(b, k, 4.4), s]));

let seen = null;
export function liveMirrors(m, tk, E, gm, mem) {
  const L = lightOf(E, tk), H = heads(gm), eye = [E.x, E.y ?? 24, E.z], sun = E.sun ? v.unit([E.sun[0], Math.max(0.15, E.sun[1]), E.sun[2]]) : v.unit([0.3, 0.5, 0.8]), want = L.day ? sun : HOME, d = Math.hypot(E.x, E.z);
  // щиты поворачиваются за своим светом не быстрее, чем тянет мотор
  const dt = cl((tk - (mem.tk ?? tk)) / 60, 0, 0.2); mem.tk = tk; if (!mem.src) mem.src = want; else { const a = Math.acos(cl(v.dot(mem.src, want), -1, 1)); mem.src = a < 0.002 ? want : v.unit(v.add(mem.src, v.sub(want, mem.src), Math.min(1, 0.06 * dt / a))); }
  L.k *= 1 - smooth(Math.acos(cl(v.dot(mem.src, want), -1, 1)) / 0.22); seen = L; mem.k = L.k;
  const me = inOval(E.x, E.z), F = H.map(M => axes(M, mem.src)); F.forEach((f, i) => plate(m, f, L, i, me, d > 420));
  patch(m, gm, L); if (d < 500) pools(m, gm, L, F, eye, Math.max(Math.abs(me[0]), Math.abs(me[1])) < 1);
  if (L.k > 0.03) F.forEach((f, i) => beam(m, gm, f, L, i, eye, tk, E.calm));
  if (d < 330) snow(m, gm, L, eye, tk, E.calm);
  // капель: снег на спинках тает там, где до него достаёт свет
  if (d < 130 && L.k > 0.5 && !E.calm) DRIPS.forEach(([x, z, s], i) => { const T0 = 2.6 + 2.2 * roll(s, 3), u = (tk / 60 / T0 + roll(s, 4)) % 1, y = gm(x, z), f = u * T0; if (f < 0.42) mote(m, [x, y + 6.4 * (1 - (f / 0.42) ** 2) + 0.5, z], 0.24, eye, G(1, 0.95, 247)); else if (f < 0.9) { const r = (f - 0.42) * 5, o = { ...BONE, id: m.id() }; for (let k = 0; k < 10; k++) { const a = -k / 10 * TAU, b = -(k + 1) / 10 * TAU, q = 0.13; m.quad([x + Math.cos(a) * r, y + 0.7, z + Math.sin(a) * r], [x + Math.cos(a) * (r + q), y + 0.7, z + Math.sin(a) * (r + q)], [x + Math.cos(b) * (r + q), y + 0.7, z + Math.sin(b) * (r + q)], [x + Math.cos(b) * r, y + 0.7, z + Math.sin(b) * r], o); } }
    const n = Math.floor(tk / 60 / T0 + roll(s, 4) - 0.42 / T0); (mem.drip ||= [])[i] ??= n; if (n !== mem.drip[i]) { mem.drip[i] = n; sound(E, 'капля', [0.12, b => b.drops(1, 2, 900, 2100, 0.03)], x, z, { R: 110, lv: 0.03, rate: 0.85 + 0.35 * roll(s, n) }); } });
}

// ── неподвижное ── стойки щитов; после огня — и сами щиты со своим светом: он приходит не отсюда
export function buildMirrors(m, g, o = {}) {
  for (const [x, z] of SH.AT) { const y = g(x, z); m.push().move(x, y, z); m.box(-8, -8, -8, 8, 2.6, 8, T(0.62)); m.lathe([[4, 2.6], [4, 3.8], [3, 4.2], [2.6, SH.UP - 8]], 12, { smooth: true, ...T(0.4) }); m.lathe([[3.6, SH.UP - 9], [3.6, SH.UP - 4]], 10, { smooth: true, cap: 'ud', ...T(0.2) }); m.lathe([[2.2, SH.UP - 4], [2.2, SH.UP + 2.4]], 8, { cap: 'u', ...T(0.3) });
    m.box(-2.6, 12, 2.6, 2.6, 21, 5.2, T(0.5)); m.tube([[1.4, 12, 4], [1.6, 5, 5.4], [3.4, 2.7, 6.4]], 0.4, 5, T(0.12)); for (let k = 0; k < 7; k++) m.box(-2.4, 24 + k * 4, -3.4, 2.4, 24.6 + k * 4, -2.8, T(0.2)); m.pop(); }   // шкаф мотора, кабель, скобы лестницы
  if (o.hot) { const L = { day: false, k: 1, each: [1, 1, 1], off: [[0, 0], [0, 0], [0, 0]], rise: 1 }, F = heads(g).map(M => axes(M, HOME)); F.forEach((f, i) => { plate(m, f, L, i, null, false); }); glow(m, g); paleRays(m, g, F, L); return m; }
  return m;
}
export function buildBenches(m, g) {
  for (const b of BENCH) bench(m, g, b); deckchair(m, g);
  // трава, что успела взойти
  for (let k = 0; k < 90; k++) { const a = roll(k, 71) * TAU, r = 0.93 * Math.sqrt(roll(k, 72)), [x, z] = edge(r, a); if (offRoad(x, z) < 11 || POOLS.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 1)) continue; const y = g(x, z), h = 2.4 + 3 * roll(k, 73), id = m.id(), o = { ...NIGHT, id }; for (let j = 0; j < 3; j++) { const u = roll(k, 74 + j) * TAU, dx = Math.cos(u), dz = Math.sin(u), w = 0.32; m.tri([x - dz * w, y, z + dx * w], [x + dz * w, y, z - dx * w], [x + dx * h * 0.45, y + h * (0.75 + 0.25 * j / 2), z + dz * h * 0.45], o); m.tri([x + dz * w, y, z - dx * w], [x - dz * w, y, z + dx * w], [x + dx * h * 0.45, y + h * (0.75 + 0.25 * j / 2), z + dz * h * 0.45], o); } }
  return m;
}
const lamp = () => { const L = seen, e = L ? (L.each[0] + L.each[1] + L.each[2]) / 3 * L.k : 0; return { x: L ? L.off[1][0] * 40 : 0, y: 26, z: L ? L.off[1][1] * 40 : 0, k: L && !L.day ? 0.75 * e : 0 }; };
const FEET = [...BENCH.flatMap(b => [-11, 0, 11].map(k => [...along(b, k).map(q => +q.toFixed(1)), 4.4])), [+CHAIR.x.toFixed(1), +CHAIR.z.toFixed(1), 6]];
export const ROWS = [
  ['path_mirrors', AT, { stone: true }, buildMirrors, 1, [0, 0], SH.AT.map(([x, z]) => [x, z, 7]), [-70, 70, -76, 76], { live: liveMirrors, lives: [], own: d => (d < 700 ? 0 : d < 1600 ? 8 : 40), clears: SH.AT.map(([x, z]) => [x - 34, x + 34, z - 16, z + 34]), view: [130, 3], lamps: [{ x: 0, y: 26, z: 0, r: 118, k: 0.5, dot: false, at: lamp, stop: p => p }] }],
  ['path_mirrors_seats', AT, { of: 'path_mirrors' }, buildBenches, 1, [0, 0], FEET, null, {}],
];
export const KEYS = [];
