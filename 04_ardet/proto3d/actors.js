// ═══════════════════════════════════════
// ТРУППА — люди сцены в Театре Теней (weave/THEATER_2027-01-01.md): «один смеётся, один горит, один сидит, один молчит» (src/content/looks.js theater), пятый — с фонарём
// (src/world/useActions.js theater_stage: «У дальнего края — человек с зажжённым фонарём»), шестой — в зале. Здесь — как они собраны: скелет по позе, одежда по кольцам
// (mesh.js loft, sweep — тем же приёмом, что W, jester.js), кисти, головы, шапки. Что они делают — playact.js; что стоит вокруг — theater.js.
// Они тени: чёрное с костяным штрихом, лиц нет — у головы есть затылок, нос и подбородок, и этого хватает, чтобы видеть, куда она повёрнута.
// Меры — мира (1 ед. — 7 см): рост 25–26, как у жителей (figures.js). Оси фигуры: ноги на полу в начале, лицом по +z, +x — её левая рука.
// Чистая форма: ни часов, ни случая — поза приходит снаружи.
// ═══════════════════════════════════════
import { spline } from './mesh.js';
import { elbowOf } from './jester.js';
import { hh, TAU, BONE, BONE_D, NIGHT, T } from './inks.js';

// ── краски ── ночь с костяным штрихом вдоль складок; сукно у каждого чуть своё, чтобы соседи не слипались
export const INK = { CLOTH: { tone: 0.2, code: 0, emis: 0, hatch: 'along' }, WOOL: { tone: 0.15, code: 0, emis: 0, hatch: 'along' }, LEG: { tone: 0.13, code: 0, emis: 0, hatch: 'ring', slant: 0.2 }, SHOE: { tone: 0.07, code: 0, emis: 0, hatch: 'ring' }, SKIN: { tone: 0.16, code: 0, emis: 0, hatch: 'ring', slant: 0.2 }, HAND: { tone: 0.7, code: 0, emis: 0, hatch: 'ring', slant: 0.2 }, HAIR: { tone: 0.1, code: 0, emis: 0, hatch: 'along' } };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const knots = K => u => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1]; return p + (q - p) * sm((u - a) / (b - a)); };
// поворот вектора: сперва крен (z), потом наклон (x; + — вперёд), потом разворот (y) — как rotY(y).rotX(x).rotZ(z) сборщика
export function turn(y, x = 0, z = 0) { const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z); return v => { const a = v[0] * cz - v[1] * sz, b = v[0] * sz + v[1] * cz, c = b * cx - v[2] * sx, d = b * sx + v[2] * cx; return [a * cy + d * sy, c, d * cy - a * sy]; }; }

// ── СКЕЛЕТ ── высоты — от пола; длины костей
export const BONES = { HIP: 13.3, SPINE: 8.1, SHO: 2.62, UP: 4.7, FORE: 4.3, THIGH: 6.35, SHIN: 6.15, ANKLE: 1.05, PELVIS: 1.15 };
// поза в покое: стоит, вес на одной ноге. L и R — кисти: p — где запястье, f — куда пальцы, n — куда ладонь, c — насколько сжата (fc — каждый палец отдельно, от указательного), e — куда локоть; sink — голова ушла в ворот; fl и fr — ступни: x, y, z, разворот, насколько на носке, куда колено (если не вперёд)
export const stand = () => ({ hip: BONES.HIP, sway: 0.25, back: 0, pel: 0, tw: 0, lean: 0.02, side: 0, hunch: 0.14, hy: 0, hp: 0.04, hr: 0, sh: 0,
  L: { p: [4.15, 12.3, 0.9], f: [-0.05, -1, 0.12], n: [-1, 0, 0], c: 0.35, e: [0.6, -0.1, -1] }, R: { p: [-4.0, 12.2, 0.7], f: [0.05, -1, 0.12], n: [1, 0, 0], c: 0.35, e: [-0.6, -0.1, -1] },
  fl: [1.5, 0, 0.7, 0.3], fr: [-1.45, 0, -0.35, -0.38] });
// сидит на стуле: таз на сиденье (высота 6.4), колени вперёд
export const seated = () => ({ ...stand(), hip: 7.5, sway: 0, back: -0.5, lean: 0.1, hunch: 0.42, hp: 0.16, sit: 1,
  L: { p: [1.9, 9.0, 4.7], f: [-0.45, -0.35, 0.82], n: [0, -0.92, -0.4], c: 0.3, e: [1, -0.25, -0.5] }, R: { p: [-1.9, 9.0, 4.7], f: [0.45, -0.35, 0.82], n: [0, -0.92, -0.4], c: 0.3, e: [-1, -0.25, -0.5] },
  fl: [1.75, 0, 5.3, 0.2], fr: [-1.75, 0, 4.7, -0.24] });
const SN = 9;
// позвонки: точка и оси на каждой доле спины; сгиб набирается к лопаткам, разворот — к плечам
function spineOf(P) {
  const out = []; let p = [P.sway, P.hip, P.back];
  for (let i = 0; i <= SN; i++) { const s = i / SN, R = turn(P.pel + P.tw * sm(s / 0.85), P.lean + P.hunch * sm((s - 0.25) / 0.7), P.side * (0.4 + 0.6 * s)); out.push({ p, R }); if (i < SN) p = add(p, R([0, BONES.SPINE / SN, 0])); }
  return out;
}
const spineAt = (S, s) => { const f = cl(s, 0, 1) * SN, i = Math.min(SN - 1, Math.floor(f)), t = f - i, a = S[i], b = S[i + 1]; return { p: add(mix3(a.p, b.p, t), s < 0 ? a.R([0, s * BONES.SPINE, 0]) : [0, 0, 0]), R: t < 0.5 ? a.R : b.R }; };
// суставы по позе. hand(d) — плечо, локоть, запястье и оси кисти
export function rig(P) {
  const S = spineOf(P), top = S[SN], neck = top.p, B = BONES;
  const arm = d => { const H = d > 0 ? P.L : P.R, A = add(neck, top.R([d * B.SHO, -0.95 + P.sh, 0.05])), { E, C } = elbowOf(A, H.p, B.UP, B.FORE, H.e); return { d, A, E, W: C, f: unit(H.f), n: unit(H.n), c: H.c, fc: H.fc, H, in: top.R([-d * 0.95, 0.42, 0]) }; };
  const Rp = turn(P.pel), leg = d => { const F = d > 0 ? P.fl : P.fr, A = add([P.sway, P.hip, P.back], Rp([d * B.PELVIS, -0.2, 0.1])), K = [F[0] - Math.sin(F[3]) * 0.9, F[1] + B.ANKLE, F[2] - Math.cos(F[3]) * 0.9], g = Rp(F[5] || [d * 0.18 + Math.sin(F[3]) * 0.3, 0.12, 1]), { E, C } = elbowOf(A, K, B.THIGH, B.SHIN, g); return { d, A, E, W: C, yaw: F[3], lift: F[1], tip: F[4] || 0 }; };
  return { P, S, neck, R: top.R, arms: [arm(-1), arm(1)], legs: [leg(-1), leg(1)], head: add(neck, top.R([0, 0.35 - (P.sink || 0), 0.3])) };
}
// точка на теле: s — доля спины, o — вбок, вверх, вперёд в её осях (рука на груди, платок в кармане)
export const onBody = (P, s, o) => { const q = spineAt(spineOf(P), s); return add(q.p, q.R(o)); };
export const headAt = P => rig(P).head;

// ── ОДЕЖДА ──
// обхват: доля спины → полширины и полтолщины; HANG — пальто без человека: плечи держит вешалка, стан пустой
const TORSO = [[-0.06, 3.1, 2.2], [0.06, 2.95, 2.08], [0.24, 2.62, 1.85], [0.44, 2.82, 1.98], [0.62, 3.12, 2.08], [0.76, 3.1, 1.9], [0.87, 2.55, 1.56], [0.95, 1.8, 1.3], [1.0, 1.4, 1.22]];
export const HANG = [[-0.06, 3.15, 1.75], [0.24, 2.95, 1.6], [0.6, 3.15, 1.6], [0.78, 3.2, 1.45], [0.88, 2.7, 1.2], [0.96, 1.6, 0.95], [1.0, 1.15, 0.85]];
const torsoAt = (s, g, tab = TORSO) => { let i = 0; while (i < tab.length - 2 && s > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], t = sm((s - a[0]) / (b[0] - a[0])), w = 1 + (g - 1) * sm((0.95 - s) / 0.5); return [mix(a[1], b[1], t) * w, mix(a[2], b[2], t) * w]; };
const SIDE = a => { const s = Math.sin(a), c = Math.cos(a); return [Math.sign(s) * Math.pow(Math.abs(s), 0.86), Math.sign(c) * Math.pow(Math.abs(c), 0.94)]; };                        // сечение чуть квадратнее круга: плечи и полы
// складки подола: у каждой точки круга своя глубина; сумма по кругу — почти ноль
const pleat = (k, K, seed) => (k % 2 ? 1 : -1) * (0.35 + 0.65 * hh(k >> 1, seed, 3)) + 0.5 * Math.sin(k / K * TAU * 3 + seed);
// пальто: стан и подол одним куском, но двумя полами — каждая своим номером: кромка спереди и шов на спине рисуются сами. o: { hem — высота края, flare — насколько шире к низу,
// girth — полнота, seed, fold, tail — куда отстал край (x, z), ink, belt, vent — хлястик, collar, buttons, rag — край изъеден, shape — другой обхват, near }
export function coatForm(m, J, o = {}) {
  const { S, P } = J, near = o.near !== false, K = near ? 22 : 14, H2 = K / 2, rows = near ? 10 : 6, rings = [], girth = o.girth ?? 1, seed = o.seed ?? 1, fold = o.fold ?? 0.1, hem = o.hem ?? 6.5, ink = o.ink || INK.CLOTH, tail = o.tail || [0, 0], flare = o.flare ?? 1.3, TB = o.shape || TORSO;
  const hipR = torsoAt(-0.06, girth, TB), base = spineAt(S, -0.06), D = base.p[1] - hem, down = near ? 5 : 3, Rp = turn(P.pel), edge = [];
  // подол: от бёдер отвесно; кольцо за кольцом шире, складки глубже, край неровен
  const skirt = t => { const c = [base.p[0] + tail[0] * t * t, base.p[1] - D * t, base.p[2] + (o.hang ?? 0) * t + tail[1] * t * t], q = 1 + (flare - 1) * Math.pow(t, 0.8), A = fold * Math.pow(t, 0.75) + 0.012; return Array.from({ length: K }, (_, k) => { const [s, z] = SIDE(k / K * TAU), w = q * (1 + A * pleat(k, K, seed)), v = Rp([s * hipR[0] * w, 0, z * hipR[1] * w * 1.06]); return [c[0] + v[0], c[1] + (t > 0.99 ? 0.35 * (hh(k, seed, 7) - 0.5) + (o.rag ? o.rag * hh(k, seed, 8) ** 2 : 0) : 0), c[2] + v[2]]; }); };
  if (!o.noskirt) for (let j = down; j >= 1; j--) { const r = skirt(j / down); rings.push(r); if (j === down) edge.push(...r); }
  for (let j = 0; j < rows; j++) { const s = mix(-0.06, 1.0, j / (rows - 1)), q = spineAt(S, s), [rx, rz] = torsoAt(s, girth, TB), wr = o.belt ? 0.055 * Math.exp(-(((s - 0.24) / 0.13) ** 2)) : 0.02; rings.push(Array.from({ length: K }, (_, k) => { const [x, z] = SIDE(k / K * TAU), w = 1 + wr * (k % 2 ? 1 : -1), hump = z < 0 ? 1 + 0.16 * (o.hump ?? 1) * P.hunch * Math.exp(-(((s - 0.72) / 0.2) ** 2)) * -z : 1; return add(q.p, q.R([x * rx * w, 0, z * rz * w * hump])); })); }
  const half = k0 => rings.map(r => Array.from({ length: H2 + 1 }, (_, i) => r[(k0 + i) % K])); m.loft(half(1), { ...ink, open: true }); m.loft(half(1 + H2), { ...ink, tone: ink.tone * 1.08, open: true });
  const around = (s, a, e) => { const q = spineAt(S, s), [rx, rz] = torsoAt(s, girth, TB), [x, z] = SIDE(a); return add(q.p, q.R([x * rx * e, 0, z * rz * e])); };
  // на спине — хлястик на двух пуговицах: пальто со спины узнают по нему
  if (o.vent) { m.loft([0.2, 0.29].map(s => Array.from({ length: 7 }, (_, i) => around(s, Math.PI + (i - 3) / 3 * 0.85, 1.09))), { ...ink, tone: 0.17, hatch: 'ring', open: true }); for (const s of [-1, 1]) dot(m, around(0.245, Math.PI + s * 0.72, 1.14), 0.24, BONE_D); }
  if (o.buttons && near) for (const s of o.buttons) dot(m, around(s, 0.45, 1.05), 0.22, BONE_D);
  if (o.belt) m.loft([[0.17, 1.0], [0.2, 1.08], [0.29, 1.08], [0.32, 1.0]].map(([s, e]) => Array.from({ length: K }, (_, k) => around(s, k / K * TAU, e))), { ...ink, tone: 0.11, hatch: 'ring' });
  if (o.collar !== 'none') collarForm(m, J, o.collar || 'down', ink, seed, around);
  return edge;                                             // край подола: по нему у горящего тлеет (stagelife.js)
}
const dot = (m, p, r, ink) => m.push().move(p[0], p[1], p[2]).lathe([[0, -r], [r, 0], [0, r]], 5, { smooth: true, ...ink }).pop();
// ворот: 'up' — поднят до ушей, спереди раскрыт; 'down' — отложной, с лацканами
export function collarForm(m, J, how, ink = INK.CLOTH, seed = 1, around = null) {
  const q = spineAt(J.S, 0.93), N = 13, up = how === 'up', gap = up ? 0.45 : 0.55, id = m.id(), rows = up ? [[0, 1.85, 1.42, 0], [0.9, 1.95, 1.6, 0.05], [2.0, 2.1, 1.85, 0.05], [2.9, 2.35, 2.15, 0]] : [[0.3, 1.55, 1.3, 0], [1.15, 1.6, 1.42, 0], [1.25, 1.8, 1.62, 0], [0.2, 2.35, 1.95, 0]];
  const ring = ([y, rx, rz, z0], j) => Array.from({ length: N }, (_, i) => { const u = i / (N - 1), a = gap + u * (TAU - 2 * gap), back = 0.5 - 0.5 * Math.cos(a), low = up ? (1 - back) * 0.9 * (j / 3) : j === 3 ? 0.7 * (1 - back) : 0; return add(q.p, q.R([Math.sin(a) * rx, y - low + (up && j === 3 ? 0.25 * (hh(i, seed, 2) - 0.5) : 0), Math.cos(a) * rz + z0])); });
  m.loft(rows.map(ring), { ...ink, tone: ink.tone * 1.05, id, open: true });
  // лацкан: от ворота к первой пуговице; внутренний край уходит под полу
  if (!up && around) for (const d of [-1, 1]) { const L = [[0.93, 0.5, 1.03], [0.86, 0.98, 1.05], [0.79, 0.8, 1.08], [0.66, 0.5, 1.08], [0.5, 0.1, 1.07]], R = [[0.93, 0.36, 1.02], [0.85, 0.26, 1.04], [0.77, 0.16, 1.06], [0.64, 0.1, 1.07], [0.49, 0.06, 1.07]], id2 = m.id(); for (let i = 0; i < 4; i++) { const Q = [L[i], R[i], R[i + 1], L[i + 1]].map(([k, a, e]) => around(k, d * a, e)); m.poly(d > 0 ? Q : Q.reverse(), { ...ink, tone: 0.16, hatch: undefined, id: id2 }); } }
}
// полы сидящего: ткань лежит на бёдрах от пояса до колен и свисает ниже них; сзади — хвост за сиденье
export function lapForm(m, J, o = {}) {
  const { P, legs } = J, ink = o.ink || INK.CLOTH, seed = o.seed ?? 1, K = 15, girth = o.girth ?? 1, hem = o.hem ?? 3.4, A = [P.sway, P.hip, P.back], kn = mul(add(legs[0].E, legs[1].E), 0.5), an = mul(add(legs[0].W, legs[1].W), 0.5), spread = Math.abs(legs[1].E[0] - legs[0].E[0]) / 2, id = m.id();
  // дуга поперёк бёдер: от одного бока через верх к другому
  const arch = (c, w, h, dn, j) => Array.from({ length: K }, (_, i) => { const u = i / (K - 1) * 2 - 1, a = u * 1.5, f = 1 + 0.07 * j * (i % 2 ? 1 : -1) * (0.4 + hh(i, seed, 5)); return [c[0] + Math.sin(a) * w * f, c[1] + Math.cos(a) * h * f - Math.max(0, Math.abs(u) - 0.55) * dn, c[2]]; });
  const rows = [arch([A[0], A[1] + 1.4, A[2] + 0.6], 3.1 * girth, 1.0, 2.2, 0.2), arch([A[0], A[1] + 0.6, A[2] + 2.2], 3.35 * girth, 1.35, 3.0, 0.5), arch([kn[0], kn[1] + 0.15, kn[2] - 1.0], spread + 2.0, 1.45, 4.6, 0.8), arch([kn[0], kn[1] - 0.1, kn[2] + 0.55], spread + 1.95, 1.35, 5.0, 1)];
  const fall = t => { const c = mix3([kn[0], kn[1] - 0.6, kn[2] + 1.55], [an[0], hem, Math.max(an[2] + 0.6, kn[2] + 0.9)], t); return Array.from({ length: K }, (_, i) => { const u = i / (K - 1) * 2 - 1, f = (i % 2 ? 1 : -1) * (0.15 + 0.2 * hh(i, seed, 9)) * (0.4 + t); return [c[0] + u * (spread + 1.9 + 0.35 * t), c[1] - (t > 0.99 ? 0.5 * hh(i, seed, 4) : 0) + 0.25 * (1 - t) * (1 - u * u), c[2] + f - 1.5 * u * u * (1 - 0.3 * t)]; }); };
  for (const t of [0.12, 0.45, 0.75, 1]) rows.push(fall(t)); m.loft(rows, { ...ink, id, open: true });
  // хвост за спиной: свисает с сиденья
  const back = t => Array.from({ length: 9 }, (_, i) => { const u = i / 8 * 2 - 1, f = (i % 2 ? 1 : -1) * 0.18 * (0.3 + t); return [A[0] + u * (2.9 * girth + 0.5 * t), mix(A[1] + 1.2, hem + 0.6, t) - (t > 0.99 ? 0.6 * hh(i, seed, 6) : 0), A[2] - 2.0 - 0.9 * t - f + 0.7 * u * u]; }); m.loft([0, 0.3, 0.65, 1].map(back), { ...ink, open: true });
}
const SLEEVE = knots([[0, 1.0], [0.1, 1.34], [0.24, 1.38], [0.48, 1.2], [0.54, 1.32], [0.72, 1.16], [1, 0.98]]);
export function sleeveForm(m, a, o = {}) {
  const ink = o.ink || INK.CLOTH, g = o.girth ?? 1, near = o.near !== false, wr = mix3(a.E, a.W, 0.93), elb = unit(sub(a.E, mul(add(a.A, a.W), 0.5))), path = spline([add(a.A, mul(a.in, 1.25)), a.A, mix3(a.A, a.E, 0.5), add(a.E, mul(elb, 0.1)), mix3(a.E, wr, 0.5), wr], near ? 3 : 2);
  m.sweep(path, u => SLEEVE(u) * g * (1 + (near ? 0.035 * Math.sin(u * 38 + a.d) : 0)), near ? 9 : 6, { ...ink, front: mul(elb, -1) });
  if (near) { const F = unit(sub(a.W, a.E)), p = mix3(a.E, a.W, 0.84); m.sweep([p, add(p, mul(F, 0.3)), add(p, mul(F, 1.0))], u => 1.16 * g - 0.03 * u, 9, { ...ink, tone: ink.tone * 1.15, hatch: 'ring', front: mul(elb, -1) }); }
}
// ── КИСТЬ ── ладонь и четыре пальца с большим; c — насколько сжата
export function handForm(m, W, f, n0, d, c, ink = INK.HAND, k = 1, near = true, fc = null) {
  const n = unit(sub(n0, mul(f, n0[0] * f[0] + n0[1] * f[1] + n0[2] * f[2]))), t = mul(cross(f, n), -d), at = (a, b, e) => [0, 1, 2].map(i => W[i] + (f[i] * a + t[i] * b + n[i] * e) * k), id = m.id(), q = { ...ink, id };
  m.sweep([at(-0.5, 0, 0), at(0.15, 0, 0), at(0.8, 0.03, 0.02), at(1.45, 0, 0.05)], u => [mix(0.5, 0.86, sm(u * 1.6)) * k, mix(0.46, 0.36, u) * k], near ? 7 : 5, { ...q, front: n, cap: 'b' });
  const dir = a => [Math.cos(a), Math.sin(a)]; if (!near) { const [x, y] = dir(c * 1.5); m.sweep([at(1.3, 0, 0), at(1.3 + x * 1.3, 0, y * 1.3)], u => [0.75 * k * (1 - 0.3 * u), 0.28 * k], 5, { ...q, front: n }); return; }
  for (let i = 0; i < 4; i++) { const b = (1.5 - i) * 0.44, L = [0.95, 1.06, 1.0, 0.8][i], q1 = fc ? fc[i] : c, sp = b * 0.16 * (1 - q1), P = [at(1.25, b, 0.02)]; let a = 0.06 + q1 * 0.55, x = 1.25, y = 0.02, z = b; for (const l of [0.62, 0.5, 0.42]) { const [u, v] = dir(a); x += u * l * L; y += v * l * L; z += sp * 0.5; P.push(at(x, z, y)); a += q1 * 0.95 + 0.04; } m.sweep(P, u => (0.25 - 0.08 * u) * k, 5, { ...q, id: m.id() }); }
  m.sweep([at(0.25, 0.6, 0.05), at(0.85, 1.12 - 0.3 * c, 0.25 + 0.25 * c), at(1.35 - 0.2 * c, 1.28 - 0.75 * c, 0.5 + 0.5 * c)], u => (0.3 - 0.1 * u) * k, 5, { ...q, id: m.id() });
}
// ── НОГИ ──
const LEGR = knots([[0, 1.55], [0.3, 1.38], [0.5, 1.12], [0.56, 1.14], [0.82, 1.0], [1, 1.12]]);
export function legForm(m, L, o = {}) {
  const ink = o.ink || INK.LEG, g = o.girth ?? 1, near = o.near !== false, c = Math.cos(L.yaw), s = Math.sin(L.yaw), fr = unit(sub(L.E, mul(add(L.A, L.W), 0.5)));
  m.sweep(spline([L.A, mix3(L.A, L.E, 0.5), L.E, mix3(L.E, L.W, 0.5), [L.W[0], L.W[1] - 0.25, L.W[2]]], near ? 2 : 1), u => LEGR(u) * g, near ? 8 : 5, { ...ink, front: fr });
  // башмак: пятка, подъём, носок; подошва плоская. tip — на сколько приподнят на носок
  const ax = [[-0.55, 0.62, 0.55, 0.6], [0.1, 0.78, 0.82, 0.78], [1.1, 0.62, 0.86, 0.62], [2.1, 0.48, 0.8, 0.46], [2.95, 0.4, 0.42, 0.3]], ct = Math.cos(L.tip), st = Math.sin(L.tip), y0 = L.lift;
  m.loft(ax.map(([t, y, w, h]) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU, yy = Math.max(0.04, y + Math.cos(a) * h), tt = t - 2.4, fz = 2.4 + tt * ct + yy * st, fy = yy * ct - tt * st; return [L.W[0] + s * fz - Math.sin(a) * w * c, y0 + fy, L.W[2] + c * fz + Math.sin(a) * w * s]; })), { ...(o.shoe || INK.SHOE), cap: 'ab' });
}
// ── ГОЛОВА ── в своих осях: начало — где сидит на шее, нос по +z. Лица нет
const SKULL = [[0.3, 0.85, 0.85, 0.95], [0.85, 1.0, 1.42, 1.1], [1.35, 1.28, 1.5, 1.3], [2.1, 1.5, 1.5, 1.62], [2.9, 1.62, 1.55, 1.86], [3.7, 1.6, 1.6, 1.9], [4.4, 1.36, 1.35, 1.6], [4.85, 0.86, 0.8, 1.05], [5.05, 0.1, 0.1, 0.1]];
export function skullForm(m, near = true, ink = INK.SKIN) {
  const K = near ? 14 : 9, id = m.id(); m.loft(SKULL.map(([y, rx, a, b]) => Array.from({ length: K }, (_, k) => { const t = k / K * TAU, c = Math.cos(t); return [Math.sin(t) * rx, y, c * (c > 0 ? a : b)]; })), { ...ink, id });
  m.loft([[[-0.34, 2.75, 1.44], [0, 2.85, 1.62], [0.34, 2.75, 1.44]], [[-0.36, 2.25, 1.42], [0, 2.2, 2.05], [0.36, 2.25, 1.42]], [[-0.4, 1.9, 1.42], [0, 1.82, 2.12], [0.4, 1.9, 1.42]], [[-0.3, 1.72, 1.4], [0, 1.68, 1.5], [0.3, 1.72, 1.4]]].reverse(), { ...ink, id, open: true });      // нос — клином
  if (near) for (const s of [-1, 1]) m.push().move(s * 1.5, 2.3, -0.4).scale(0.34, 0.5, 0.3).lathe([[0, -1], [0.85, -0.5], [1, 0.2], [0, 1]], 6, { smooth: true, ...ink, id }).pop();      // уши — без контура: в профиль кружок читался глазом
}
const cap2 = (m, rows, K, ink, z = 1) => m.loft(rows.map(([y, rx, rzf, rzb, z0 = 0]) => Array.from({ length: K }, (_, k) => { const t = k / K * TAU, c = Math.cos(t); return [Math.sin(t) * rx, y, z0 + c * (c > 0 ? rzf : rzb) * z]; })), ink);
export const HATS = {
  // волосы человека, который один: венчик вокруг макушки, на темени — редко
  thin(m, near) { const K = near ? 16 : 8, row = (y, rx, zf, zb, from) => Array.from({ length: K }, (_, k) => { const a = from + k / (K - 1) * (TAU - 2 * from), c = Math.cos(a), w = 1 + (k % 2 ? 0.05 : -0.02); return [Math.sin(a) * rx * w, y + (hh(k, 3, 5) - 0.5) * 0.3, c * (c > 0 ? zf : zb) * w]; }); m.loft([row(1.25, 1.42, 1.2, 1.62, 1.95), row(2.0, 1.74, 1.4, 1.98, 1.72), row(2.9, 1.86, 1.5, 2.16, 1.5), row(3.7, 1.8, 1.55, 2.12, 1.42), row(4.3, 1.5, 1.45, 1.8, 1.5)], { tone: 0.66, code: 0, emis: 0, hatch: 'along', open: true }); },
  // кепка: блин набок и козырёк
  cap(m, near) { const K = near ? 16 : 9; cap2(m, [[3.35, 1.72, 1.7, 1.95], [3.75, 2.2, 1.95, 2.25], [4.45, 2.3, 2.1, 2.2, 0.1], [5.05, 1.75, 1.7, 1.6, 0.15], [5.25, 0.1, 0.1, 0.1, 0.2]], K, INK.WOOL); m.loft([[-1.5, 0.3], [-0.8, 0.85], [0, 1.0], [0.8, 0.85], [1.5, 0.3]].map(([x, z]) => [[x, 3.5, 1.45 + z * 0.1], [x * 1.05, 3.3, 1.7 + z * 1.15]]), { ...INK.WOOL, tone: 0.09, open: true }); },
  // шляпа с полями: тулья промята, поля чуть вниз спереди и сзади
  brim(m, near) { const K = near ? 20 : 10, B = (r, y) => Array.from({ length: K }, (_, k) => { const t = k / K * TAU, s = Math.sin(t), c = Math.cos(t); return [s * r * 0.98, y + 0.42 * s * s * (r - 1.9) / 1.5 - 0.2 * c * c * (r - 1.9) / 1.5, c * r * 1.08]; }); m.loft([B(1.72, 3.5), B(2.3, 3.44), B(3.45, 3.42), B(3.42, 3.56), B(2.3, 3.62), B(1.84, 3.72)], { ...INK.WOOL, tone: 0.12, hatch: 'ring' }); cap2(m, [[3.6, 1.84, 1.95, 2.0], [4.5, 1.78, 1.9, 1.9], [5.7, 1.45, 1.5, 1.6], [5.95, 1.0, 1.2, 1.3], [5.55, 0.25, 1.0, 1.1]], K, INK.WOOL); cap2(m, [[3.66, 1.9, 2.0, 2.06], [4.25, 1.87, 1.98, 2.0]], K, { tone: 0.06, code: 0, emis: 0, hatch: 'ring' }); },
  // котелок
  bowl(m, near) { const K = near ? 18 : 10; cap2(m, [[3.45, 1.75, 1.85, 1.95], [3.35, 2.3, 2.4, 2.5], [3.6, 2.72, 2.85, 2.95], [3.72, 2.66, 2.78, 2.88], [3.5, 2.2, 2.3, 2.4], [3.62, 1.9, 2.0, 2.1]], K, { ...INK.WOOL, tone: 0.1, hatch: 'ring' }); cap2(m, [[3.55, 1.9, 2.0, 2.1], [4.5, 1.92, 2.02, 2.1], [5.4, 1.62, 1.7, 1.75], [5.95, 0.95, 1.0, 1.05], [6.12, 0.1, 0.1, 0.1]], K, INK.WOOL); cap2(m, [[3.66, 1.96, 2.06, 2.16], [4.15, 1.97, 2.07, 2.16]], K, { tone: 0.05, code: 0, emis: 0, hatch: 'ring' }); },
  // фуражка старого служителя: прямой козырёк
  peak(m, near) { const K = near ? 16 : 9; cap2(m, [[3.3, 1.72, 1.72, 1.95], [4.1, 1.78, 1.78, 1.98]], K, { ...INK.WOOL, tone: 0.1, hatch: 'ring' }); cap2(m, [[4.1, 1.8, 1.8, 2.0], [4.75, 2.5, 2.35, 2.45], [5.1, 2.4, 2.2, 2.3, -0.1], [5.25, 0.1, 0.1, 0.1]], K, INK.WOOL); m.loft([[-1.45, 0.15], [-0.75, 0.75], [0, 0.95], [0.75, 0.75], [1.45, 0.15]].map(([x, z]) => [[x, 3.5, 1.55 + z * 0.15], [x * 1.1, 3.0, 1.75 + z * 1.0]]), { tone: 0.05, code: 0, emis: 0, open: true }); },
};
