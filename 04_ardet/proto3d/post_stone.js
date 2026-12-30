// ═══════════════════════════════════════
// ПИСЬМО 3 · ПОЧТОВЫЙ КАМЕНЬ И ПИНГВИН — из XVII века в кольцо VI–XVI веков. Столовая бухта, мыс Доброй Надежды, города ещё нет: корабли в Индию и обратно расходятся здесь,
// не встречаясь. Письма оставляют под камнем, на камне режут имя корабля, командира и числа; следующий заберёт. «Где разминётесь — там тебе напишут» — это оно и есть.
//   Камень — подлинный (музей Изико, Кейптаун): с одной стороны голландцы из Батавии, 1632, с другой — англичане годом раньше. Других слов на нём нет.
//   Стоит с самого начала, за спиной: странник прошёл мимо и не заметил. Обернуться заставляет пингвин: идёт от края к городку, мимо, не взглянув, прыгает на камень и кричит ослом.
//   E: плиту приподнимают за край, под ней сухая ямка и просмолённый пакет. Прочли — пакет лежит развёрнутый, слой в слое, а плита так и стоит на подпорке.
// Оси почты — postgame.js: ноль — под камнем, +z — откуда пришёл пингвин и где странник, +x — вправо для читающего.
// Оси пингвина: +z — куда смотрит, +x — его левый бок, ноль — на земле между лапами. Оси плиты: x — вдоль строки, v — вверх по лицу, n — от лица.
// Чистый модуль: форма и числа.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { handLines } from './ink.js';
import { T, TAU, cl, mix, smooth, ease, part, roll } from './postkit.js';

const N = { tone: 0, code: C.NIGHT, emis: 0 }, B = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };
const PI = Math.PI, near0 = a => Math.atan2(Math.sin(a), Math.cos(a));                       // угол → от −π до π
const frame = new Mesh();                                                                    // оси без граней: где окажется точка формы

// ── ХОД ── FROM — откуда, STOP — где толкается, AT — к какой секунде; V — единиц в секунду у странника, CLEAR — на сколько обходит его; HOP — присел, AIR — в воздухе
export const GO = { FROM: 256, STOP: 5.6, AT: 9.4, SLOW: [2.2, 3.4], V: 19, STEP: 4.9, HOP: 0.2, AIR: 0.44, CLEAR: 17 };
// Таблица на весь путь. Издали — трусцой, крылья врозь; к SLOW берёт себя в руки и дальше идёт с достоинством. go(секунда) → d — сколько до камня, f — на котором шаге (доля — внутри него), hurry — спешит;
// print(k) — где стоит лапа шага k (тело над ней — на середине шага), landed[k] — когда встала. «Меньше движения» — выходит ближе и всю дорогу идёт ровно
const HZ = 120, track = from => {
  const [a, b] = GO.SLOW, brake = 0.35, n = Math.round(GO.AT * HZ), D = [from], F = [0];
  const V0 = Math.max(GO.V, (from - GO.STOP - GO.V * (GO.AT - b + (b - a) / 2 - brake / 2)) / (a + (b - a) / 2)), late = t => Math.min(1, (GO.AT - t) / brake);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / HZ, q = mix(V0, GO.V, smooth((t - a) / (b - a))) * late(t), long = GO.STEP * (1 + 0.62 * cl((q - GO.V) / Math.max(1, V0 - GO.V))) * (0.45 + 0.55 * cl(q / GO.V)); D.push(D[i] - q / HZ); F.push(F[i] + q / HZ / long); }
  const steps = Math.round(F[n]), k = steps / F[n]; for (let i = 0; i <= n; i++) F[i] *= k;                                                                                  // шагов — целое число: у камня обе лапы на земле
  const time = f => { let i = 0; while (i < n - 1 && F[i + 1] < f) i++; return i + cl((f - F[i]) / (F[i + 1] - F[i])); }, dist = u => { const i = Math.min(n - 1, Math.floor(u)); return mix(D[i], D[i + 1], u - i); };
  const landed = Array.from({ length: steps + 1 }, (_, i) => time(i) / HZ), prints = landed.map((_, i) => (i >= steps - 1 ? D[n] : dist(time(i + 0.5))));
  return { steps, landed, print: i => (i < 0 ? from - (i + 0.5) * 7 : prints[Math.min(i, steps)]), go(t) { const u = cl(t * HZ, 0, n), i = Math.min(n - 1, Math.floor(u)); return { d: dist(u), f: mix(F[i], F[i + 1], u - i), hurry: V0 > GO.V + 1 ? 1 - smooth((t - a) / (b - a)) : 0 }; } };
};
const RUSH = track(GO.FROM), CALM = track(GO.STOP + GO.V * (GO.AT - 0.18)), trackOf = Q => (Q.calm ? CALM : RUSH);
// где странник по отношению к дороге: сколько по ней до него и на сколько он в стороне
const roadOf = (Q, d) => { const [x, z, A] = Q.way ? Q.way(-d) : [0, d, 0], c = Math.cos(A), s = Math.sin(A); return { x, z, c, s, on: Q.ex * s + Q.ez * c, off: Q.ex * c - Q.ez * s }; };
// дорога: прямая к камню (Q.way) с лёгким вилянием; последние шаги — всегда к лицу камня, под насест. base → [x, z, поперёк дороги x и z, близко ли камень]
function base(Q, d) {
  const { x, z, c, s } = roadOf(Q, d), sway = (2.4 * Math.sin(d * 0.045 + 1) + 1.1 * Math.sin(d * 0.12)) * smooth((d - 6) / 60), e = 1 - smooth((d - 9) / 36), nx = mix(c, 1, e), nz = mix(-s, 0, e), l = Math.hypot(nx, nz) || 1;
  return [mix(x + c * sway, SLAB.PERCH[0] - 0.2, e), mix(z - s * sway, d, e), nx / l, nz / l, e];
}
// на сколько взять в сторону, чтобы обойти странника с той стороны (side), где его нет: на просторе — в двух шагах, у самого камня — в шаге. Не на дороге — идёт прямо
const need = (Q, d, side) => { const [X, Z, nx, nz, e] = base(Q, d), off = (Q.ex - X) * nx + (Q.ez - Z) * nz, clear = mix(GO.CLEAR, 9.5, e); return [Math.abs(off) >= clear ? 0 : off + side * clear, off, clear]; };
const lane = (Q, d, bend) => { const [X, Z, nx, nz, e] = base(Q, d), on = (Q.ez - Z) * nx - (Q.ex - X) * nz, k = bend * Math.exp(-((on / mix(40, 15, e)) ** 2)) * smooth((d - GO.STOP) / 15); return [X + nx * k, Z + nz * k]; };
const along = (Q, d, bend) => { const a = lane(Q, d + 1.5, bend), b = lane(Q, d - 1.5, bend); return [...lane(Q, d, bend), Math.atan2(b[0] - a[0], b[1] - a[1])]; };                       // [x, z, куда смотрит]

// ── ПИНГВИН ── очковый (Spheniscus demersus). Две сплошные краски: он уже отпечатан. Подкова на груди и по бокам, белая дуга от клюва над глазом за щёку, крепкий клюв с бледной перевязью
const COLS = 20, SIDE = [0, 0, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 0, 0];     // полоса вдоль тела: 0 — середина (внизу брюхо, выше горла — маска), 1 — ночь, 2 — кость
// кольцо: [высота, вперёд, полуширина, вперёд, назад, края по углу от груди: белого брюха, подковы, белого бока]
const ringOf = ([y, z, w, f, b, c1, c2, c3]) => {
  const q = (c3 - c2) / 3, e = (PI - c3) / 4, A = [0, c1 / 2, c1, c2, c2 + q, c2 + 2 * q, c3, c3 + e, c3 + 2 * e, c3 + 3 * e, PI], P = [];
  for (let k = 0; k < COLS; k++) { const a = A[k < 11 ? k : COLS - k], c = Math.cos(a); P.push((k < 11 ? 1 : -1) * Math.sin(a) * w, c * (c > 0 ? f : b)); } return { y, z, P };
};
const TRUNK = [
  [0.8, -0.55, 0.4, 0.36, 0.36, 0.7, 0.95, 1.15], [0.96, -0.45, 1.16, 1.06, 1, 0.72, 0.98, 1.2], [1.36, -0.28, 1.74, 1.62, 1.5, 0.74, 1, 1.27], [2.05, -0.1, 2.1, 2.04, 1.74, 0.72, 0.97, 1.3], [2.9, 0.02, 2.3, 2.28, 1.84, 0.7, 0.94, 1.31],
  [3.7, 0.06, 2.32, 2.28, 1.86, 0.69, 0.93, 1.31], [4.45, 0.08, 2.21, 2.14, 1.82, 0.65, 0.93, 1.31], [5.05, 0.08, 2.05, 1.97, 1.73, 0.54, 0.91, 1.31], [5.45, 0.08, 1.93, 1.85, 1.66, 0.36, 0.86, 1.31], [5.66, 0.08, 1.86, 1.79, 1.62, 0, 0.8, 1.31],
  [6, 0.08, 1.72, 1.66, 1.53, 0, 0.62, 1.31], [6.22, 0.08, 1.61, 1.56, 1.46, 0, 0.4, 1.31], [6.34, 0.08, 1.55, 1.5, 1.41, 0, 0, 1.31], [6.75, 0.08, 1.32, 1.3, 1.25, 0, 0, 1.33]].map(ringOf);
const NECK = [[0.3, 0, 1.15, 1.14, 1.11, 0, 0, 1.37], [0.44, 0, 1.07, 1.09, 1.06, 0.02, 0.02, 1.41], [0.62, 0, 0.99, 1.04, 1.01, 0.5, 0.5, 1.5], [0.84, 0, 0.98, 1.05, 0.97, 0.86, 0.86, 1.62], [1, 0, 0.74, 0.8, 0.78, 1, 1, 1.66]].map(ringOf);     // высота — доля пути от плеч к затылку
const SKULL = [[-0.98, 0, 0, 0, 0, 1, 1, 1.7], [-0.86, 0, 0.56, 0.6, 0.6, 1, 1, 1.7], [-0.55, 0, 0.94, 1.03, 1, 1.02, 1.02, 1.7], [-0.1, 0, 1.1, 1.2, 1.2, 1.06, 1.06, 1.68], [0.28, 0, 1.06, 1.17, 1.2, 0.96, 0.96, 1.5], [0.58, 0, 0.93, 1.03, 1.08, 0.58, 0.58, 1.14],
  [0.8, 0, 0.72, 0.8, 0.86, 0.34, 0.34, 0.66], [0.95, 0, 0.44, 0.5, 0.54, 0.3, 0.3, 0.34], [1.04, 0, 0, 0, 0, 0.3, 0.3, 0.3]].map(ringOf);
const MASK = TRUNK.length + 1, inkBody = (k, j) => (SIDE[k] === 2 || (SIDE[k] === 0 && j < MASK) ? B : N), inkSkull = (k, j) => (SIDE[k] === 2 && j > 1 ? B : N);
const BODY = { J: TRUNK.length + NECK.length, K: COLS, p: new Float64Array((TRUNK.length + NECK.length) * COLS * 3) }, HEAD = { J: SKULL.length, K: COLS, p: new Float64Array(SKULL.length * COLS * 3) };
SKULL.forEach((r, j) => { for (let k = 0; k < COLS; k++) HEAD.p.set([r.P[k * 2], r.y, r.P[k * 2 + 1]], (j * COLS + k) * 3); });
const SPOTS = [[0.16, 4.5, 0.12], [-0.3, 4.05, 0.09], [0.42, 3.75, 0.1], [-0.08, 3.3, 0.08], [-0.46, 4.75, 0.08], [0.3, 5.15, 0.09]];                                       // крапины на груди: у каждого очкового свои
const WING = [[-0.1, 0.05, -0.12, 0.1, -0.42], [0.25, 0.38, -0.5, 0.2, -0.16], [0.7, 0.55, -0.74, 0.19, 0], [1.4, 0.56, -0.82, 0.16, 0], [2.4, 0.38, -0.78, 0.12, 0], [3.2, 0.12, -0.66, 0.08, 0], [3.7, -0.16, -0.5, 0.05, 0], [3.86, -0.3, -0.36, 0.03, 0]].map(([l, f, k, h, sink]) => {
  const c = 0.02 * l * l + sink - 0.05, w = u => mix(k, f, u); return [[c, -l, f], [c + h, -l, w(0.5) + 0.1], [c + h * 0.7, -l, w(0.17)], [c, -l, k], [c - h * 0.7, -l, w(0.17)], [c - h, -l, w(0.5) + 0.1], [c - h * 0.5, -l, w(0.82)]]; });
const FOOT = [[0, -0.55], [0.34, -0.3], [0.62, 0.7], [0.86, 1.28], [0.42, 1.16], [0, 1.66], [-0.42, 1.16], [-0.86, 1.28], [-0.62, 0.7], [-0.34, -0.3]], SOLE = FOOT.map(([a, b]) => [a, b < 0 ? 0.26 : 0.15, b]).reverse(), WELT = SOLE.map(v => [v[0] * 1.04, 0.02, v[2]]);
const jaw = L => L.map(([z, w, y0, y1, y2]) => [[0, y2, z], [w, y1, z], [w * 0.8, y0, z], [-w * 0.8, y0, z], [-w, y1, z]]), pale = (k, j) => (j === 2 ? B : N);
const UPPER = jaw([[0, 0.42, -0.1, 0.12, 0.42], [0.55, 0.32, -0.1, 0.1, 0.36], [0.98, 0.24, -0.12, 0.06, 0.27], [1.16, 0.21, -0.13, 0.04, 0.22], [1.42, 0.14, -0.2, -0.04, 0.08], [1.6, 0.05, -0.42, -0.22, -0.12]]), LOWER = jaw([[0, 0.36, -0.3, -0.16, 0], [0.7, 0.24, -0.3, -0.14, 0], [1.05, 0.17, -0.24, -0.12, -0.02], [1.22, 0.14, -0.22, -0.12, -0.03], [1.5, 0.04, -0.16, -0.12, -0.08]]);
// поза: x, y, z, yaw — где и куда; twist, sway, bob, roll, lean — корпус; hy, hp, hr — голова (вбок, вверх, набок), st — шея вытянута, jut — подана вперёд; gape — клюв, puff — грудь, blink — веко, tail — хвост;
// wing — [вбок, назад] левое и правое; feet — [x, y, z, yaw, наклон] левой и правой, в осях почты (нет — под собой)
const REST = { x: 0, y: 0, z: 0, yaw: 0, twist: 0, sway: 0, bob: 0, roll: 0, lean: 0, hy: 0, hp: 0, hr: 0, st: 0, jut: 0, gape: 0, puff: 0, blink: 0, tail: 0, wing: [[0.2, 0.12], [0.2, 0.12]] }, ROOT = [0.9, -0.2];      // ROOT — вокруг чего переваливается
const torso = (M, p) => M.move(p.x, p.y, p.z).rotY(p.yaw + p.twist).move(p.sway, ROOT[0] + p.bob, ROOT[1]).rotZ(-p.roll).rotX(p.lean).move(0, -ROOT[0], -ROOT[1]);
export const feetOf = p => p.feet || [1, -1].map(s => [p.x + Math.cos(p.yaw) * 0.95 * s, p.y, p.z - Math.sin(p.yaw) * 0.95 * s, p.yaw + s * 0.25, 0]);
export function penguin(m, pose) {
  const p = { ...REST, ...pose }, id = m.id(), own = { ...N, id }, q = 1 + p.puff, J = [0, 7.9 + 1.2 * p.st, 0.1 + p.jut - 0.1 * p.st]; m.push(); torso(m, p); frame.clear(); torso(frame, p);
  // туловище и шея — одним чехлом; шея ведёт кольца за головой
  const R = BODY.p, top = TRUNK[TRUNK.length - 1]; let i = 0;
  for (const r of TRUNK) { const w = 1 + p.puff * Math.sin(PI * cl((r.y - 1) / 6)); for (let k = 0; k < COLS; k++) { R[i++] = r.P[k * 2] * w; R[i++] = r.y; R[i++] = r.z + r.P[k * 2 + 1] * w; } }
  for (const r of NECK) {
    const t = r.y, u = 1 - t, y = u * u * u * top.y + 3 * u * u * t * (top.y + 0.5 + 0.3 * p.st) + 3 * u * t * t * (J[1] - 0.45) + t * t * t * (J[1] + 0.2), z = u * u * (1 + 2 * t) * top.z + t * t * (3 - 2 * t) * J[2], a = p.hy * 0.8 * t, c = Math.cos(a), s = Math.sin(a), g = 1 - 0.13 * p.st * Math.sin(PI * cl(t * 0.8));
    for (let k = 0; k < COLS; k++) { const X = r.P[k * 2] * g, Z = r.P[k * 2 + 1] * g; R[i++] = X * c + Z * s; R[i++] = y; R[i++] = z - X * s + Z * c; }
  }
  m.loft(BODY, { id, inks: inkBody });
  for (const [a, y, r] of SPOTS) { let j = 0; while (TRUNK[j + 1].y < y) j++; const L = TRUNK[j], H = TRUNK[j + 1], u = (y - L.y) / (H.y - L.y), f = mix(L.P[1], H.P[1], u) * q + 0.05, w = f * 1.02, at = (g, h) => [Math.sin(a + g / w) * w, y + h, mix(L.z, H.z, u) + Math.cos(a + g / w) * f]; m.poly([at(-r, -r * 0.4), at(0, -r), at(r, -r * 0.3), at(r * 0.7, r), at(-r * 0.6, r * 0.9)], own); }
  m.push().move(0, 1.5, -1.5).rotX(0.62 - 0.5 * p.lean).rotY(p.tail).taper(-0.62, -0.2, 0.62, 0.2, 0, -0.2, -0.08, 0.2, 0.08, -2.05, own).pop();                               // хвост: короткий, жёсткий, им он подпирается
  // крылья — вёсла: снаружи ночь с белой кромкой, с изнанки кость; корень спрятан в плече
  for (const s of [1, -1]) { const [a, b] = p.wing[s > 0 ? 0 : 1]; m.push().scale(s, 1, 1).move(1.98 * q, 5.75, 0.06).rotZ(a).rotX(b).loft(WING, { id: m.id(), inks: k => (k < 2 || k === 6 ? N : B), cap: 'b' }).pop(); }
  // голова: череп, глаз, клюв
  m.push().move(...J).rotY(p.hy).rotX(-p.hp).rotZ(-p.hr).move(0, 0.5, 0.33).loft(HEAD, { id, inks: inkSkull });
  for (const s of [1, -1]) { const dot = (r, n, ink) => { const P = Array.from({ length: 7 }, (_, k) => { const a = 0.7 + Math.cos(k / 7 * TAU) * r / 1.1; return [s * Math.sin(a) * (1.08 + n), 0.2 + Math.sin(k / 7 * TAU) * r * (1 - 0.8 * p.blink), Math.cos(a) * (1.19 + n)]; }); m.poly(s > 0 ? P.reverse() : P, { ...ink, id }); }; dot(0.18, 0.03, B); if (p.blink < 0.5) dot(0.095, 0.05, N); }
  m.push().move(0, -0.06, 0.8).rotX(-0.28 * p.gape).loft(UPPER, { id: m.id(), cap: 'ab', inks: pale }).pop(); m.push().move(0, -0.18, 0.7).rotX(0.95 * p.gape).loft(LOWER, { id: m.id(), cap: 'ab', inks: pale }).pop(); m.pop(); m.pop();
  // лапы стоят там, где их поставили; голень — от тела к ним
  const hips = [1, -1].map(s => frame.V(s * 0.88, 1.3, -0.12));
  feetOf(p).forEach(([x, y, z, yaw, tip], n) => {
    const f = { ...N, id: m.id() }; m.push().move(x, y, z).rotY(yaw).rotX(tip).poly(SOLE, f); for (let k = 0; k < SOLE.length; k++) { const e = (k + 1) % SOLE.length; m.quad(WELT[k], WELT[e], SOLE[e], SOLE[k], f); } m.pop();
    const a = hips[n], b = frame.clear().move(x, y, z).rotY(yaw).rotX(tip).V(0, 0.2, -0.3); m.tube([a, [mix(a[0], b[0], 0.6), mix(a[1], b[1], 0.5), mix(a[2], b[2], 0.5)], b], u => mix(0.5, 0.27, u), 6, f);
  });
  return m;
}

// ── ШАГ ── f — на котором шаге, foot(k) → [x, z, yaw] — след шага k, at — [x, z, yaw] тела, y(x, z) — земля; big — размах 0…1, hurry — спешит
// Стоит на одной лапе, другую несёт; корпус переваливается через ту, что стоит, голова держится ровно. Лапа отрывается пяткой, опускается плашмя — шлёп
function gait({ f, foot, at, y, big = 1, hurry = 0 }) {
  const k = Math.floor(f), u = f - k, s = k & 1 ? -1 : 1, up = Math.sin(PI * u), sw = Math.cos(PI * u) * s, R = (0.2 - 0.05 * hurry) * big, a = foot(k - 1), b = foot(k + 1), e = smooth(u);
  const put = ([x, z, yaw], g, lift, tip) => { const X = x + Math.cos(yaw) * 0.95 * g, Z = z - Math.sin(yaw) * 0.95 * g; return [X, y(X, Z) + lift, Z, yaw + g * 0.25, tip]; };
  const stand = put(foot(k), s, 0, 0), air = put([mix(a[0], b[0], e), mix(a[1], b[1], e), a[2] + near0(b[2] - a[2]) * e], -s, (0.75 + 0.5 * hurry) * up * big, (u < 0.45 ? 0.75 * Math.sin(PI * u / 0.45) : -0.6 * Math.sin(PI * (u - 0.45) / 0.55)) * big);
  return { x: at[0], z: at[1], y: y(at[0], at[1]), yaw: at[2], roll: R * s * up, sway: 0.42 * s * up * big, twist: -0.24 * sw * big, bob: 0.16 * up * big - 0.1 * hurry, lean: 0.24 * hurry - 0.03, hy: 0.22 * sw * big, hr: -0.75 * R * s * up, hp: 0.12 - 0.16 * hurry, jut: 0.35 * hurry, tail: 0.3 * s * up * big,
    feet: s > 0 ? [stand, air] : [air, stand], wing: [1, -1].map(g => [mix(0.3, 0.85, hurry) + 0.13 * g * -s * up * big + 0.12 * hurry * sw * g, 0.25 + 0.3 * hurry]) };
}
// прыжок из a в b, u — доля пути (дальше единицы — приземлился); squat — присел. Сел — поймал себя крыльями
function hop(p, a, b, u, squat, calm) {
  const q = cl(u), k = Math.sin(PI * q), v = u - 1, L = v > 0 ? Math.exp(-7 * v) : 0, w = calm ? 0.4 : 1; p.x = mix(a[0], b[0], q); p.z = mix(a[2], b[2], q); p.y = mix(a[1], b[1], q) + 6 * q * (1 - q) + Math.max(0, b[1] - a[1]) * 0.3 * k;
  p.bob = -0.75 * squat - 0.6 * L * Math.cos(v * 9) * w; p.lean = -0.03 + 0.34 * squat + 0.2 * k * (1 - 2 * q) + 0.12 * L; p.roll = 0.17 * L * Math.sin(v * 11) * w; p.jut = 0.3 * squat; p.wing = [1, -1].map(g => [0.3 + 0.95 * k + 0.75 * L * (1 + 0.3 * g * Math.sin(v * 11)), 0.25 + 0.7 * squat + 0.2 * k]);
  if (u > 0 && u < 1) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), t = 1.1 * (1 - 2 * smooth(q)); p.feet = [1, -1].map(g => [p.x + c * 0.9 * g - s * 0.7 * t, p.y - 0.15, p.z - s * 0.9 * g - c * 0.7 * t, p.yaw + 0.2 * g, 0.7 * t]); }                // в воздухе лапы сперва сзади, потом впереди
  return p;
}

// ── ПЛИТА ── около шестидесяти сантиметров: сланец, лицо и оборот стёсаны, бока рваные; вросла наклонно, один край глубже. T — полтолщины, HINGE — угол, что остаётся в земле, PERCH — где сидит пингвин
const SLAB = { T: 1.3, LEAN: 0.62, TILT: -0.05, LIFT: 0.42, HINGE: [-5.6, -0.3], PERCH: [4.1, 6.42] };
// up — насколько приподнята за правый край, 0…1; lie — уклон земли под ней: [наискось, высота]
export const onSlab = (M, up, lie = [0, 0]) => M.move(0, lie[1], 0).rotX(-SLAB.LEAN).move(SLAB.HINGE[0], SLAB.HINGE[1], 0).rotZ(SLAB.TILT + lie[0] + SLAB.LIFT * up).move(-SLAB.HINGE[0], -SLAB.HINGE[1], 0);
// обвод: [x, v, на сколько отступает лицо] — где скол, где почти до края
export const EDGE = [[-5.7, -0.95, 0.1], [-6.2, 0.2, 0.3], [-5.95, 1.3, 0.12], [-6.25, 2.5, 0.42], [-6, 3.9, 0.18], [-6.3, 4.6, 0.55], [-5.9, 5.35, 0.3], [-5, 5.62, 0.42], [-4.66, 6.18, 0.24], [-3.4, 6.52, 0.16], [-1.9, 6.42, 0.36], [-1.2, 6.62, 0.2],
  [0.4, 6.56, 0.14], [1.9, 6.42, 0.3], [2.6, 6.56, 0.2], [3.8, 6.5, 0.16], [5.1, 6.42, 0.34], [5.95, 5.8, 0.62], [6.05, 4.5, 0.2], [6.4, 3.6, 0.5], [6.1, 2.2, 0.2], [6.3, 1.1, 0.42], [6, 0.1, 0.16], [6.1, -0.95, 0.1]];
// строки: [слова, x, низ, ширина, рост, рука]. Первые слова крупнее и глубже, дальше теснее: места не хватило. Англичанин резал годом раньше, один и просторно
const LEE = [['HIER ONDER', -4.55, 5.02, 7.5, 0.98, { q: 0.08, space: 3, up: 0.012, thick: 0.22, dance: 0.6 }], ['LEGGEN BRIEVEN', -5.35, 3.96, 10.3, 0.84, { q: 0.12, space: 2.4, up: -0.008, thick: 0.21 }], ['VAN D COMAND D V LEE EN VICE', -5.3, 3.24, 10.6, 0.54, { up: 0.006 }], ['COMD P CROOCK MET DE SCHEPEN', -5.35, 2.58, 10.75, 0.5, { up: 0.004 }],
  ['NASSAU FRE HENDRIK NIMMEGEN WESEL', -5.3, 1.96, 10.7, 0.47, { q: 0.26, space: 1.3 }], ['EN DE GALIAS ALHIER DEN 9 APRIL 1632 VAN', -5.35, 1.4, 10.85, 0.42, { q: 0.28, space: 1.2, gap: 1.2 }], ['BATTAVIA GEARIVEERT VTROCKEN DEN 15 DITTO', -5.3, 0.88, 10.85, 0.39, { q: 0.34, space: 1.1, gap: 1.1, up: 0.005 }]];
const ARNUTT = [['RICHARD ARNVTT', -5, 4.86, 9.7, 0.86], ['COM OF LONDON', -5.1, 3.86, 9.2, 0.82], ['ARRIVED JULY 4', -5.2, 2.9, 9.7, 0.78], ['AN 1631 DEP XXI', -5.1, 1.98, 9.8, 0.76]].map(L => [...L, { slant: 0.05, thick: 0.17 }]);
export const WORDS = { lee: LEE.map(L => L[0]).join(' '), arnutt: ARNUTT.map(L => L[0]).join(' ') };
// рез: длинная черта — щепой, острая с концов, короткая — клином. Резано неровно, слова слиты; q — насколько буквы к концу строки теснятся
function carve(M, [text, x, y, w, h, { q = 0.2, up = 0, thick = 0.16, ...hand }], side, ink, seed) {
  const { lines, w: W } = handLines(text, h, { seed, dance: 0.8, size: 0.07, gap: 1.3, space: 1.5, ...hand }), n = side * (SLAB.T + 0.03), t = Math.max(0.038, thick * h / 2), at = ([u, v]) => { const s = u / W, e = s * (1 + q) - q * s * s; return [side * (x + e * w), y + v * (1 - 0.7 * q * s) + up * e * w]; };
  for (const P of lines) for (let j = 1; j < P.length; j++) {
    const a = at(P[j - 1]), b = at(P[j]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, R = (u, g) => [a[0] + dx * u - dy * g * side, a[1] + dy * u + dx * g * side, n];
    if (l > 0.36 * h) M.poly([R(-0.9 * t, 0), R(0.16 * l, -t), R(0.62 * l, -0.95 * t), R(l + 0.9 * t, 0), R(0.62 * l, 0.8 * t), R(0.16 * l, t)], ink); else M.quad(R(-0.4 * t, -0.9 * t), R(l + 0.4 * t, -0.75 * t), R(l + 0.4 * t, 0.75 * t), R(-0.4 * t, 0.9 * t), ink);
  }
}
// заготовку, что с прошлого кадра не сдвинулась, второй раз не считать: её точки уже лежат в памяти. key — чьё это место
function lay(m, form, M, key) {
  const c = (M.lay ||= {})[key], base = m.p.length / 3, same = c && c.form === form && c.at.every((v, i) => v === m.M[i]);
  if (same && c.i) { for (const q of ['p', 'n', 'a', 'q']) for (let i = 0, L = c[q], to = m[q]; i < L.length; i++) to.push(L[i]); for (let i = 0; i < c.i.length; i++) m.i.push(base + c.i[i]); return; }
  const a = { p: m.p.length, n: m.n.length, a: m.a.length, q: m.q.length, i: m.i.length }; m.stamp(form, { keep: true }); M.lay[key] = same ? { ...c, p: m.p.slice(a.p), n: m.n.slice(a.n), a: m.a.slice(a.a), q: m.q.slice(a.q), i: m.i.slice(a.i).map(v => v - base) } : { form, at: m.M.slice() };
}
let stone = null;
// камень и буквы собираются один раз, тремя заготовками. Номера — свои, от двухсот: у буквы и поля под ней один, линии между ними нет
function quarry() {
  if (stone) return stone; const body = new Mesh(), front = new Mesh(), back = new Mesh(), n = EDGE.length, MID = 2.7;
  const ring = (cutIn, z, amp, seed) => EDGE.map(([x, v, cut], i) => { const l = Math.hypot(x, MID - v), k = cutIn * cut * 1.25 + amp * (roll(i, seed) - 0.5); return [x - x / l * k, v < -0.9 ? v : v + (MID - v) / l * k, z + (cutIn ? 0 : 0.4 * (roll(i, seed + 40) - 0.5))]; });
  const A = ring(1, SLAB.T, 0, 3), P1 = ring(0, 0.66, 0.16, 5), P2 = ring(0, -0.7, 0.2, 7), D = ring(1, -SLAB.T, 0.24, 9);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; body.tri([0, MID, SLAB.T], A[j], A[i], { ...B, id: 200 }); body.tri([0, MID, -SLAB.T], D[i], D[j], { ...B, id: 201 }); }
  // бока: три пояса сколов; номер меняется только на рёбрах cuts — там и ляжет линия
  for (const [U, V, tone, k, cuts] of [[A, P1, 0.8, 0, [3, 6, 9, 13, 17, 20]], [P1, P2, 0.5, 1, [5, 8, 11, 16, 19]], [P2, D, 0.66, 2, [2, 7, 10, 15, 18, 21]]]) for (let i = 0; i < n; i++) { const j = (i + 1) % n; body.quad(U[i], U[j], V[j], V[i], T(cl(tone + 0.3 * (roll(i, 11 + k) - 0.5), 0.3, 0.97), { id: 203 + k * 8 + cuts.filter(c => c <= i).length })); }
  LEE.forEach((L, i) => carve(front, L, 1, { ...N, id: 200 }, 31 + i * 7)); ARNUTT.forEach((L, i) => carve(back, L, -1, { ...N, id: 201 }, 71 + i * 4));       // камень светлый, рез тёмный: чёрная плита с белыми буквами читалась надгробием
  return stone = { body, front, back };
}

// ── ЗЕМЛЯ ВОКРУГ ── насыпь, что держит плиту: щель по её подошве, гребень, пологий скат. bank(x, z) — сколько насыпано над землёй, soil — где поверхность
const SLOT = [5.5, 0.8, 0.7], away = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - SLOT[0]), Math.max(0, Math.abs(z) - SLOT[1])) - SLOT[2], skirt = a => 3.1 + 0.8 * Math.sin(a * 2 + 0.6) + 0.5 * Math.sin(a * 5 + 2);
const bank = (x, z) => { const e = away(x, z), w = skirt(Math.atan2(x, z)); return e < 0 || e > w ? 0 : (0.55 + (z < 0 ? 0.12 : 0.36) * smooth(e / 0.6)) * (1 - smooth((e - 0.5) / (w - 0.5))); }, soil = (Q, x, z) => Q.ground(x, z) + bank(x, z);
function mound(m, Q) {
  const g = Q.ground, n = 30, sand = { tone: g.tone ?? 0.66, code: C.GROUND, emis: 0, id: 0 }, dark = { ...N, id: m.id() };                                                    // номер ноль — номер земли: шва между ними нет
  const row = (e, y) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, s = Math.sin(a), c = Math.cos(a), r = SLOT[2] + (e ?? skirt(a) + 0.3), x = SLOT[0] * cl(s * 1.7, -1, 1) + s * r, z = SLOT[1] * cl(c * 1.7, -1, 1) + c * r; return [x, y === undefined ? soil(Q, x, z) : g(x, z) + y, z]; });
  const R = [row(-0.02, 0.05), row(-0.02, 0.5), row(0.12, 0.72), row(0.6), row(1.3), row(2.1), row(3), row(null, -0.06)]; m.poly(R[0], dark);
  for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; m.quad(R[j + 1][k], R[j + 1][q], R[j][q], R[j][k], j ? sand : dark); }
}
// окатыш: приплюснут, но не кругл; четыре на всех
const COBBLE = [0, 1, 2, 3].map(v => { const J = [[0.62, -0.95], [0.95, -0.4], [1, 0.14], [0.8, 0.62], [0.42, 0.9], [0, 0.97]]; return J.map(([r, y], j) => Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU, q = r * (1 + 0.13 * Math.sin(a * 2 + v * 1.9) + 0.09 * Math.sin(a * 3 + v * 2.7 + j * 0.3)); return [Math.sin(a) * q, y + 0.08 * Math.sin(a + v), Math.cos(a) * q]; })); });
const pebble = (m, x, y, z, [a, b, c], turn, ink, v = 0, tip = 0) => m.push().move(x, y, z).rotY(turn).rotZ(tip).scale(a, b, c).loft(COBBLE[v % 4], { ...ink, id: m.id() }).pop();
const STONES = [[-7.8, 3.6, 0.98, N], [-9, -1.4, 0.72, T(0.4)], [-4.7, 5.1, 0.42, T(0.5)], [7.5, -3, 0.88, T(0.42)], [9.4, -0.6, 0.42, N], [-6.3, 6.4, 0.34, N], [-2.6, -4.7, 0.64, T(0.46)], [3.7, -5.2, 0.4, N], [10.4, 6.2, 0.56, T(0.4)], [-10.8, 2.8, 0.36, T(0.5)], [8.6, 9.4, 0.3, N]];
// что лежит не шевелясь, собирается один раз на место; земля под ним стала другой (сетка вблизи частая, издали редкая) — ещё раз
function bed(m, Q) {
  const M = Q.mem, key = [[9, 0], [-9, 0], [0, 7], [0, -7], [6, 5]].reduce((s, [x, z]) => s * 3 + Q.ground(x, z), 0); if (!M.bed || Math.abs(M.bedKey - key) > 0.02) {
    const b = M.bed = new Mesh(); M.bedKey = key; b.idc = 228; mound(b, Q); STONES.forEach(([x, z, r, ink], i) => pebble(b, x, soil(Q, x, z) + r * 0.2, z, [r * (1.1 + 0.35 * roll(i, 1)), r * (0.58 + 0.2 * roll(i, 2)), r], roll(i, 3) * 6, ink, i)); }
  lay(m, M.bed, M, 'bed');
}
const PROP = [[-2.2, 5.9, 0.5], [0.4, 0.1, 0.1]];                                          // подпорка: где лежала и куда её подсунули — [x, z, поворот]
function prop(m, Q) { const k = Q.read >= 0 ? 1 : ease(Q.open, 0.62, 1.06), x = mix(PROP[0][0], PROP[1][0], k), z = mix(PROP[0][1], PROP[1][1], k), y = mix(soil(Q, x, z) + 0.36, Q.ground(x, z) + 0.28, k); pebble(m, x, y + 1.1 * Math.sin(PI * k), z, [0.84, 0.6, 0.74], mix(PROP[0][2], PROP[1][2], k), T(0.44), 1, 1.3 * k); }
// сухая трава — тушью, пучком у левого края; ходит под ветром
function grass(m, Q) {
  const o = { ...N, id: m.id(), thin: true, fold: 0.15, fine: 3 }, w = (Q.calm ? 0.3 : 1) * Q.wind;
  for (let i = 0; i < 10; i++) {
    const a = roll(i, 21) * TAU, r = 0.55 * Math.sqrt(roll(i, 22)), x = -7.1 + Math.sin(a) * r, z = -0.3 + Math.cos(a) * r * 1.6, h = 2.2 + 3.6 * roll(i, 23), out = 0.3 + 2.4 * roll(i, 24) ** 1.6, b = -1.5 + (i / 9 - 0.5) * 3.4, s = (Math.sin(Q.tk * (0.045 + 0.02 * roll(i, 26)) + i) * 0.35 + 0.5 * (Q.wx || 0)) * w, y = soil(Q, x, z) - 0.2, dx = Math.sin(b) * out, dz = Math.cos(b) * out;
    m.leaf([[x, y, z], [x + dx * 0.12 + s * 0.1, y + h * 0.42, z + dz * 0.12], [x + dx * 0.45 + s * 0.45, y + h * 0.8, z + dz * 0.45], [x + dx * 1.05 + s, y + h * (1 - 0.12 * out), z + dz * 1.05]], u => 0.085 * (1 - u) ** 0.6 + 0.008, [Math.cos(b), 0, -Math.sin(b)], [0, 0, 1], o);
  }
}
// следы: из моря — мокрые; ночью блестят, сохнут за несколько секунд. Где лапа встала, там след и остаётся (mem.tr)
function prints(m, Q) {
  if (Q.t > GO.AT + 6) return; const M = Q.mem, L = trackOf(Q).landed, tr = M.leg ? M.tr || [] : trail(Q, M, trackOf(Q).go(Q.t).f), o = { tone: 0, code: C.GROUND, emis: Q.night ? 0.62 : 0.003, id: 0 };
  tr.forEach(([x, z, a], k) => {
    const age = Q.t - L[k], g = k & 1 ? -1 : 1, q = 0.96 * (1 - smooth((age - 2.4) / 3.6)) ** 0.6, X = x + Math.cos(a) * 0.95 * g, Z = z - Math.sin(a) * 0.95 * g, c = Math.cos(a + 0.25 * g), s = Math.sin(a + 0.25 * g); if (k < 1 || age < 0.02 || q < 0.12 || Math.hypot(X, Z) < 5) return;
    m.poly(FOOT.map(([u, v]) => { const f = 0.35 + (v - 0.35) * q, px = X + c * u * q + s * f, pz = Z - s * u * q + c * f; return [px, soil(Q, px, pz) + 0.17, pz]; }).reverse(), o);
  });
}
// мокрицы: были под плитой; разбегаются и ныряют в песок — [откуда x, z, куда, сколько пробегут]
const LICE = [[1.6, 0.35, -0.35, 4.6], [4.4, 0.2, 0.55, 5.4], [3, -0.4, 2.7, 4.9]];
function lice(m, Q) {
  LICE.forEach(([x0, z0, a0, len], i) => {
    const t = Q.open - 0.36 - i * 0.13, s = t * 3.1 - 0.55 * Math.sin(t * 5 + i); if (Q.open < 0 || t < 0 || s > len) return; const x = x0 + Math.sin(a0) * s + 0.25 * Math.sin(s * 1.7 + i), z = z0 + Math.cos(a0) * s, out = away(x, z) > -0.25, id = m.id(), w = q => 0.24 * Math.sqrt(Math.max(0, 1 - 3.76 * q * q));
    m.push().move(x, (out ? soil(Q, x, z) : Q.ground(x, z)) + 0.06 - 0.5 * smooth((s - len + 0.5) / 0.5), z).rotY(a0 + 0.4 * Math.sin(s * 1.5 + i * 2));
    for (let j = 0; j < 6; j++) { const u = j / 6 - 0.5, v = u + 1 / 6, o = { ...(j & 1 ? T(0.62) : N), id }, P = (g, h, q) => [g * w(q), h, q * 0.86]; m.quad(P(-1, 0, u), P(-1, 0, v), P(-0.5, 0.2, v), P(-0.5, 0.2, u), o); m.quad(P(-0.5, 0.2, u), P(-0.5, 0.2, v), P(0.5, 0.2, v), P(0.5, 0.2, u), o); m.quad(P(0.5, 0.2, u), P(0.5, 0.2, v), P(1, 0, v), P(1, 0, u), o); } m.pop();
  });
}

// ── ПАКЕТ ── просмолённая парусина, серый холст, лист свинца, красное сукно, письмо: слой в слое, как их и паковали. Дно a × b (половины), подъём h; полы: вправо, вперёд, влево, назад — длина len и насколько остались загнуты rest
const LAYERS = [{ a: 2.15, b: 1.02, h: 1, len: [2.7, 2.7, 2.6, 2.8], ink: N, turn: 0.1, warp: 1, rest: [0, 0, 0, 0] }, { a: 2, b: 0.95, h: 0.84, len: [1.7, 2, 1.9, 2.1], ink: T(0.58), turn: 0.36, warp: 0.7, rest: [0, 0, 0, 0] }, { a: 1.8, b: 0.86, h: 0.42, len: [0.75, 0.8, 2.5, 1.75], ink: T(0.33), turn: 0.12, warp: 0.16, rest: [0.06, 0.05, 0.96, 0.9] },
  { a: 1.7, b: 0.8, h: 0.24, len: [0.32, 0.3, 2.3, 1.3], ink: RED, turn: 0.12, warp: 0.1, rest: [0, 0, 1, 0.97] }, { a: 1.5, b: 0.78, h: 0, ink: B, turn: 0.02, dx: 0.52, dz: 0.34, rest: [] }];
// один слой: y — на чём лежит, fold[i] — насколько загнута пола i (1 — пакет закрыт), at(u, w, h) — место. У каждой полы свой номер: по сгибам останется линия
function sheet(m, L, y, fold, at, seed) {
  const co = Math.cos(L.turn), si = Math.sin(L.turn), one = m.id(), P = (u, w, h) => at((L.dx || 0) + u * co + w * si, (L.dz || 0) - u * si + w * co, y + h); m.quad(P(-L.a, L.b, 0), P(L.a, L.b, 0), P(L.a, -L.b, 0), P(-L.a, -L.b, 0), { ...L.ink, id: one });
  if (!L.h) { for (let i = 0; i < 4; i++) { const w = L.b - 0.2 - i * 0.24, u0 = L.a - 1.5, u1 = L.a - (i ? 0.16 + 0.3 * roll(i, 5) : 0.8); m.quad(P(u0, w, 0.02), P(u1, w, 0.02), P(u1, w - 0.055, 0.02), P(u0, w - 0.055, 0.02), { ...N, id: one }); } return; }      // письмо: строки на том уголке, что виден
  // расправленная ткань лежит неровно: край гуляет, углы загибаются; у соседних пол угол общий
  const [R, F, G, K1] = L.len, loose = (u, w, k) => { const e = Math.max(Math.abs(u) - L.a, 0) / (u > 0 ? R : G), f = Math.max(Math.abs(w) - L.b, 0) / (w > 0 ? F : K1), q = Math.max(e, f), v = L.warp * (1 - k), n = Math.sin(u * 0.9 + w * 1.7 + seed), n2 = Math.sin(u * 1.6 - w * 1.1 + seed * 2.1); return [u * (1 - 0.09 * v * f * e) + 0.34 * v * q * n, w * (1 - 0.12 * v * e * f) + 0.34 * v * q * n2, v * (0.1 * q * (1 + n) + 0.85 * (e * f) ** 2 + 0.3 * q ** 4 * (1 + n2))]; };
  fold.forEach((k, i) => {
    const x = i % 2 === 0, len = L.len[i], half = x ? L.b : L.a, base = x ? L.a : L.b, sg = i < 2 ? 1 : -1, grow = g => (x ? (g * sg < 0 ? F : K1) : (g * sg > 0 ? R : G)) / len, S = [0, Math.min(L.h, len * 0.4), 0, len], A = [1.62 * k, 3.08 * k, 3.14 * k], o = { ...L.ink, id: m.id() }, row = [[0, 0, 0]]; S[2] = (S[1] + len) / 2; let e = 0, h = 0;
    for (let j = 1; j < 4; j++) { const d = S[j] - S[j - 1]; e += d * Math.cos(A[j - 1]); h += d * Math.sin(A[j - 1]); row.push([e, h + 0.03 * i * k, S[j]]); }
    const V = ([q, h1, s1], g) => { const w = g * (half + (1 - k) * grow(g) * s1), u = base + q, [X, Z, H] = x ? loose(sg * u, -sg * w, k) : loose(sg * w, sg * u, k); return P(X, Z, Math.max(0.01, h1 + H)); };
    for (let j = 0; j < 3; j++) for (const g of [-1, -1 / 3, 1 / 3]) m.quad(V(row[j], g), V(row[j], g + 2 / 3), V(row[j + 1], g + 2 / 3), V(row[j + 1], g), o);
  });
}
// бечёвка крест-накрест, узел сверху — по точкам на закрытом пакете: [вдоль, вверх, поперёк]
const TWINE = (() => { const A = 2.28, D = 1.16, H = 1.12; return [[0.3, H + 0.1, 0.2], [0.1, H + 0.14, 0], [1.3, H, 0], [A, H * 0.85, 0], [A, 0.06, 0], [0, 0.02, 0], [-A, 0.06, 0], [-A, H * 0.85, 0], [-1.2, H, 0], [0.1, H + 0.14, 0], [0.1, H * 0.95, D * 0.8], [0.1, H * 0.5, D], [0.1, 0.05, D], [0.1, 0.02, 0], [0.1, 0.05, -D], [0.1, H * 0.5, -D], [0.1, H * 0.95, -D * 0.8], [0.1, H + 0.16, 0], [-0.3, H + 0.2, 0.4], [-0.7, H + 0.05, 0.75]]; })();
const PIT = [3.85, 0, -0.05], OUT = [2.5, 5.5, 0.1];                                            // где лежал и куда вынули: x, z, поворот
function packet(m, Q) {
  if (Q.open < 0 && Q.read < 0) return; const M = Q.mem; if (Q.read >= 0 && M.seal === undefined) M.seal = Q.tk - (Q.read > 0.3 ? 1e6 : Q.read * 60);                                // бумагу открыли — разворачивается сам, под ней; стоп-кадр — уже развёрнут
  const w = Q.read >= 0 ? Math.max(Q.read, (Q.tk - M.seal) / 60) / (Q.calm ? 1.7 : 1) : -1, go = ease(w, 0, 0.5), [x, z, a] = PIT.map((v, i) => mix(v, OUT[i], go)), c = Math.cos(a), s = Math.sin(a);
  const at = (u, v, h) => { const X = x + u * c + v * s, Z = z - u * s + v * c; return [X, mix(Q.ground(X, Z) + 0.08, soil(Q, X, Z) + 0.06, go) + h + 1.5 * Math.sin(PI * go), Z]; };
  LAYERS.forEach((L, i) => { if (i && w < 0.4 + (i - 1) * 0.15) return; const k = ease(w, 0.42 + i * 0.15, 0.8 + i * 0.17); sheet(m, L, i * 0.07, L.rest.map(r => mix(1, r, k)), at, 40 + i * 13); });
  const k = ease(w, 0.28, 0.66); m.tube(TWINE.map(([u, h, v], j) => { const q = at(u, v, h), t = j / 19; if (k <= 0) return q; const gx = -4.6 + 1.5 * Math.cos(t * 9.5 + 0.6) * (1 - 0.45 * t) - 1.6 * t, gz = 6.9 + 1.15 * Math.sin(t * 9.5 + 0.6) + 1.5 * t; return [mix(q[0], gx, k), mix(q[1], soil(Q, gx, gz) + 0.1 + 0.1 * (j % 3 === 1), k) + Math.sin(PI * k) * 0.8, mix(q[2], gz, k)]; }), 0.08, 4, { ...B, id: m.id() });     // развязали — лежит рядом петлёй
}

// ── КТО ГДЕ ── приход и крик — от секунды письма; память (Q.mem) — с какой стороны обошёл странника (side), куда вставали лапы (tr), куда ушёл с камня (leg)
// ON — на камне; BRAY — первый крик, CRY — сколько длится, AGAIN — через сколько снова; SHY — подошли ближе — уходит; YAW — как сидит; R — где встанет в стороне
export const ACT = { ON: GO.AT + GO.HOP + GO.AIR, BRAY: 11.4, CRY: 2.1, AGAIN: 13, SHY: 16, YAW: -0.95, R: 14, NEAR: 8.5 };
const STAND = { hp: 0.12, lean: -0.03, wing: [[0.3, 0.25], [0.3, 0.25]] }, cryAt = t => (t < ACT.BRAY ? -1 : (t - ACT.BRAY) % ACT.AGAIN);
const liftOf = Q => (Q.read >= 0 ? 1 : Q.open < 0 ? 0 : Q.calm ? ease(Q.open, 0, 1.15) : 0.26 * ease(Q.open, 0, 0.42) + 0.8 * ease(Q.open, 0.5, 1) - 0.06 * ease(Q.open, 1, 1.18));       // с двух рывков: сперва оторвать от земли
const jerk = (Q, s, every, V, n) => { const j = Math.floor(s / every), k = smooth((s - j * every) / (Q.calm ? 0.55 : 0.18)); return mix(V(j - 1, n), V(j, n), k); };                      // птица ведёт головой рывками: замерла — и вдруг другое
// где вставали лапы до шага f: встала — там и стоит, даже если странник за это время ушёл
function trail(Q, M, f) { const R = trackOf(Q), tr = M.tr ||= []; for (let k = 0; k <= Math.min(R.steps, Math.floor(f)); k++) tr[k] ||= along(Q, R.print(k), M.bend ?? need(Q, R.print(k), M.side || 1)[0]); return tr; }
// идёт к камню. Странник перешёл дорогу — берёт с другой стороны, но не прыжком: bend догоняет нужное не быстрее шага
function coming(Q, M) {
  const R = trackOf(Q), { d, f, hurry } = R.go(Q.t), { on, off } = roadOf(Q, d), dt = cl((Q.tk - (M.tk ?? Q.tk)) / 60, 0, 0.25); M.tk = Q.tk; M.side ||= need(Q, d, 1)[1] > 4 ? -1 : 1; let [want, gone, clear] = need(Q, d, M.side);
  if (gone * M.side > 0.7 * clear) { M.side = -M.side; [want] = need(Q, d, M.side); } M.bend = M.bend === undefined ? want : M.bend + cl(want - M.bend, -44 * dt, 44 * dt); const tr = trail(Q, M, f), bend = M.bend;
  const p = gait({ f, foot: k => tr[k] || along(Q, R.print(k), bend), at: along(Q, d, bend), y: Q.ground, hurry, big: (Q.calm ? 0.5 : 1) * smooth((GO.AT - Q.t) / 0.5) });
  const pass = Math.exp(-(((d - on) / 13) ** 2)) * smooth((GO.CLEAR * 2 - Math.abs(off)) / 10); p.hp += 0.16 * pass; p.blink = smooth((pass - 0.3) / 0.25);                      // мимо — подбородок вверх и веки вниз: не взглянул
  return { p, f, walks: Q.t < GO.AT - 0.1 };
}
// на камне: прыгнул, повернулся боком, встряхнулся — волной от хвоста к голове; кричит, между криками смотрит по сторонам
function perched(Q, top) {
  const t = Q.t, u = t - GO.AT, a = t - ACT.ON, C = Q.calm ? 0.45 : 1, [x0, z0, y0] = along(Q, GO.STOP, 0), from = [x0, Q.ground(x0, z0), z0], p = { ...STAND, yaw: y0 + near0(ACT.YAW - y0) * ease(a, 0.12, 0.72) };
  if (a < 0) return hop(p, from, top, (u - GO.HOP) / GO.AIR, u < GO.HOP ? smooth(u / GO.HOP) : 1 - cl((u - GO.HOP) / 0.12), Q.calm);
  if (a < 0.74) { const f = 4 * part(a, 0.12, 0.72), here = [top[0], top[2], p.yaw], g = gait({ f, foot: () => here, at: here, y: () => top[1], big: 0.6 * C * Math.sin(PI * cl(f / 4)) }); hop(p, from, top, 1 + a / GO.AIR, 0, Q.calm); return { ...p, feet: g.feet, roll: p.roll + g.roll }; }
  [p.x, p.y, p.z] = top; const s = a - 0.74, H = Q.calm ? 13 : 33, e = s < 0.66 ? Math.sin(PI * s / 0.66) ** 0.7 * C : 0, wave = lag => Math.sin(s * H - lag); p.tail = 0.6 * e * wave(-0.4); p.twist = 0.26 * e * wave(0); p.roll = 0.07 * e * wave(-1); p.hr = 0.3 * e * wave(0.5); p.hy = -0.5 * e * wave(0.9); p.puff = 0.07 * e; p.wing = [1, -1].map(g => [0.3 + 0.35 * e + 0.12 * e * wave(0) * g, 0.25]);
  // крик: шея вверх, клюв в небо, крылья назад; грудь ходит четыре раза — вдох со свистом, выдох ослом
  const b = cryAt(t), k = b < 0 ? 0 : ease(b, 0, 0.28) * (1 - ease(b, ACT.CRY - 0.35, ACT.CRY + 0.1)), v = k * Math.sin(PI * part(b, 0.24, ACT.CRY - 0.3) * 4) ** 2, i = Math.max(0, a - 1.6), look = (1 - k) * smooth(i * 2), W = (j, n) => roll(j, n) - 0.5;
  p.hy += 1.9 * look * jerk(Q, i, 1.9, W, 3); p.hp += 0.3 * look * jerk(Q, i, 1.9, W, 5) + 1.02 * k; p.hr += 0.5 * look * jerk(Q, i, 1.9, W, 7); p.blink = (i % 3.7) < 0.12 ? 1 : 0; p.hp -= 0.13 * v * C; p.st = k * (0.72 + 0.38 * v * C); p.gape = k * (0.1 + 0.5 * v); p.lean -= 0.1 * k + 0.05 * v * C; p.bob = 0.1 * v * C;
  p.puff += 0.015 * Math.sin(t * 2.1) + 0.02 * k + 0.12 * v * C; p.wing = p.wing.map(([x, y]) => [x + k * (0.4 + 0.5 * v * C), y + k * (0.6 + 0.3 * v * C)]); p.tail += 0.1 * Math.sin(t * 1.3); return p;
}
// в стороне: отрезок пути от того места, где был (from), к новому (to); дальше стоит боком. PLACES — где встать: вокруг камня, только не перед его лицом
const PLACES = [1.42, -1.42, 2.1, -2.1, 2.7, -2.7, 3.14].map(a => [Math.sin(a) * ACT.R, Math.cos(a) * ACT.R]);
const span = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = cl(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u); };      // от точки до отрезка
function leave(Q, from, jump, done) {
  const me = [Q.ex, Q.ez], via = q => (jump ? (q[0] > 8 ? [9.8, 1.6] : [1.6, -7.4]) : [from.x, from.z]), long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const to = PLACES.map((q, i) => { const v = via(q), way = [mix(v[0], q[0], 0.35), mix(v[1], q[1], 0.35)]; return [Math.min(13, long(me, q)) + 0.4 * Math.min(8, span(me, way, q)) + 0.6 * Math.min(8, span([0, 0], v, q)) - 0.12 * long(v, q) - 0.25 * i, q]; }).sort((a, b) => b[0] - a[0])[0][1], v = via(to);              // подальше от странника, не через камень, поближе
  const eye = Math.atan2(me[0] - to[0], me[1] - to[1]), dir = long(v, to) > 1 ? Math.atan2(to[0] - v[0], to[1] - v[1]) : from.yaw, s = Math.abs(near0(eye + 1.45 - dir)) < Math.abs(near0(eye - 1.45 - dir)) ? 1 : -1;
  return { tk: done ? Q.tk - 1e6 : Q.tk, from, jump, v, to, dir, yaw: eye + 1.45 * s, s, n: Math.max(2, Math.min(9, Math.round(long(v, to) / 4.4))) };
}
const TILT = [0.34, 0.1, 0.44, -0.08, 0.3], TURN = [0, 0.24, -0.18, 0.12, 0.3], peer = (j, n) => (n ? TURN : TILT)[((j % 5) + 5) % 5];
function aside(Q, L) {
  const s = (Q.tk - L.tk) / 60, C = Q.calm ? 0.5 : 1, cad = Q.calm ? 2.4 : 3.3, T0 = L.jump ? 0.7 : 0, y0 = L.from.yaw, f = cl((s - T0) * cad, 0, L.n), w = s - T0 - L.n / cad; let p, abs = 0;
  if (s < T0) p = hop({ ...STAND, yaw: y0 + near0(L.dir - y0) * ease(s, 0.05, 0.6) }, [L.from.x, L.from.y, L.from.z], [L.v[0], Q.ground(...L.v), L.v[1]], (s - 0.12) / 0.42, s < 0.12 ? smooth(s / 0.12) : 1 - cl((s - 0.12) / 0.1), Q.calm);
  else { const at = k => { const u = cl(k / L.n), e = smooth(u), a = L.jump ? L.dir : y0 + near0(L.dir - y0) * smooth(u * 2.4); return [mix(L.v[0], L.to[0], e), mix(L.v[1], L.to[1], e), a + near0(L.yaw - a) * smooth((u - 0.55) / 0.45)]; }; p = gait({ f, foot: k => at(k < 0 ? 0 : k >= L.n - 1 ? L.n : k + 0.5), at: at(f), y: Q.ground, big: C * Math.sqrt(Math.sin(PI * cl(f / L.n))) }); }
  if (w > 0) {                                                                                 // стоит боком и разглядывает одним глазом: клюв мимо, ближний глаз вверх. Плиту подняли — смотрит, что там
    const dirS = Math.atan2(Q.ex - p.x, Q.ez - p.z), pit = near0(Math.atan2(3 - p.x, -p.z) - p.yaw), peek = Q.read >= 0 ? 0 : ease(Q.open, 0.5, 0.75) * (1 - ease(Q.open, 2.6, 2.9)), k = smooth(w / 0.3); abs = near0(dirS + L.s * (1.2 + jerk(Q, w, 1.7, peer, 1)) - p.yaw);
    p.hy = k * mix(cl(abs, -1.75, 1.75), cl(pit, -1.75, 1.75), peek); p.hr = k * L.s * jerk(Q, w, 1.7, peer, 0) * (1 - peek); p.hp = 0.12 - 0.3 * peek * k; p.puff = 0.015 * Math.sin(Q.tk * 0.035); p.blink = (w % 4.3) < 0.13 ? 1 : 0; p.tail = 0.1 * Math.sin(Q.tk * 0.02) * k;
  }
  const h = smooth(s / 0.26); if (h < 1) for (const q of ['hy', 'hp', 'hr', 'st', 'gape', 'puff', 'lean', 'roll', 'twist', 'blink']) p[q] = mix(L.from[q] ?? 0, p[q] ?? 0, h);            // начал с той позы, в какой застали
  return { p, f, walks: s >= T0 && w <= 0, rest: w, abs };
}
export function stage(Q) {
  const M = Q.mem, c = M.now; if (c && c.t === Q.t && c.tk === Q.tk && c.open === Q.open && c.read === Q.read && c.ex === Q.ex && c.ez === Q.ez) return c.S;                           // спрашивают и форма, и звук: на один миг — один ответ
  const g = Q.ground, lie = [Math.atan((g(6, 0) - g(-6, 0)) / 12) * 0.8, (g(6, 0) + g(-6, 0)) / 2], near = Q.open >= 0 || Q.read >= 0 || Math.hypot(Q.ex, Q.ez) < ACT.SHY, was = c && c.S.pen.p; frame.clear(); const top = onSlab(frame, 0, lie).V(...SLAB.PERCH, 0); let pen;
  if (!M.leg && near && (Q.t < GO.AT ? trackOf(Q).go(Q.t).d < 24 : Q.t >= ACT.ON)) M.leg = leave(Q, was || { ...STAND, x: top[0], y: top[1], z: top[2], yaw: ACT.YAW }, !!was && Q.t >= ACT.ON, !was);
  if (M.leg) { pen = aside(Q, M.leg); if (pen.rest > 0.4 && (Math.hypot(Q.ex - pen.p.x, Q.ez - pen.p.z) < ACT.NEAR || Math.abs(pen.abs) > 2.2)) { M.leg = leave(Q, pen.p, false, false); pen = aside(Q, M.leg); } }          // подошли вплотную или обошли кругом — переступит
  else pen = Q.t < GO.AT ? coming(Q, M) : { p: perched(Q, top), f: 0, walks: false };
  const S = { lie, top, pen, up: liftOf(Q), met: !!M.leg }; M.now = { t: Q.t, tk: Q.tk, open: Q.open, read: Q.read, ex: Q.ex, ez: Q.ez, S }; return S;
}

export const K = {
  warm: quarry, lands: 1, unseen: true, before: 1.2, reach: 15, size: 9, slope: 0.18,                         // камень лежит с самого начала, его оставили до странника; пингвин на нём — к десятой секунде (ACT.ON)
  body: [[0, 0, 7], [2.5, 6.5, 6], [13.5, 2, 4]], see: [[0, 0, 9], [2.5, 6.5, 7], [13.8, 2, 6]], walk: { from: GO.FROM, to: 12, r: 8 }, feet: [[-4.4, -0.3, 2.6], [0, -0.3, 2.6], [4.4, -0.3, 2.6]],
  take: Q => (Q.read >= 0 ? [2, 2, 3.5] : [0, 3.4, 0.6]),
  build(m, Q) {
    const S = stage(Q), M = Q.mem, R = quarry(), face = Q.ey * Math.sin(SLAB.LEAN) + Q.ez * Math.cos(SLAB.LEAN) > 0, d = Math.hypot(Q.ex, Q.ez);                                // видна одна сторона — другую надпись не собираем
    m.push(); onSlab(m, S.up, S.lie); lay(m, R.body, M, 'body'); if (d < 24 || -(Q.ex * Q.fx + Q.ez * Q.fz) > -0.17 * d) { lay(m, face ? R.front : R.back, M, 'words'); m.pop(); bed(m, Q); prop(m, Q); grass(m, Q); } else m.pop();                 // камень за спиной: тень от него есть, а букв, гальки и травы не видно
    prints(m, Q); lice(m, Q); packet(m, Q); penguin(m, S.pen.p);
  },
  sift: Q => cl(Q.t / 1.8),                                                                       // камень ещё за кадром, а пингвин вдали проступает растром, как шар: на ровной земле прятаться не за чем
  still: Q => Q.t > ACT.ON + 2 && Math.hypot(Q.ex, Q.ez) > 260,
  // шлёп — когда лапа встала; крик — в свой миг, пока странник не подошёл
  loops: [{ name: 'flop', every: Q => { const { walks, f } = stage(Q).pen; return walks && f - Math.floor(f) < 0.42 ? 0.3 : 0; } }, { name: 'bray', every: Q => { const b = cryAt(Q.t); return !stage(Q).met && b >= 0.18 && b < 0.6 ? ACT.AGAIN : 0; } }],
  onOpen: 'slab', onRead: 'packet',
  voice(Q) { if ((Q.open >= 0 && Q.open < 1.6) || (Q.read >= 0 && Q.read < 0.6)) return [3, 1.5, 2]; const p = stage(Q).pen.p; return [p.x, p.y + 7, p.z]; },
};
