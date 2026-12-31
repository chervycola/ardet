// ═══════════════════════════════════════
// ЗАПИСКИ: ОБЩЕЕ ДЛЯ ВЕЩЕЙ (scraps_a … scraps_f.js) — лист и строки на нём, бирка описи, позы, полёт в жару, простая утварь. Замысел — weave/NOTES_3D_2026-12-30.md.
//   Оси вещи: ноль — на земле, y — вверх, +z — к тому, кто подошёл, +x — вправо от него. 1 единица = 7 см, глаз — на 21.
//   Что приходит вещи (q): t — секунды мира; d — до странника; ex, ey, ez — его глаз; near — рядом ли (вблизи — слова на бумаге, издали — полосы); open — секунд, как взялись (−1 — нет);
//   got — номер в описи (0 — ещё не внесена); ash — огонь прошёл, осталось то, что не горит; age — сколько секунд, как прошёл; wind, wx — ветер; night; calm — «меньше движения»;
//   ground(x, z) — земля под точкой; mem — своя память вещи (только пока странник рядом).
// Чистый модуль: ни холста, ни страницы (test/scraps.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, TAU, cl, mix, smooth, ease, part, roll } from './postkit.js';
export { C, T, TAU, cl, mix, smooth, ease, part, roll };

// ── КРАСКИ ── бумага и тушь — сплошные: лист узнаётся на любой земле. Прочее — растром, по свету
export const PAPER = { tone: 1, code: C.BONE, emis: 0 }, INK = { tone: 0, code: C.NIGHT, emis: 0 }, WOOD = T(0.44), OLD = T(0.3), STONE = T(0.56), IRON = T(0.2), RUST = T(0.34), TIN = T(0.62), CLOTH = T(0.5), CLAY = T(0.48), WHITE = T(0.88), MOSS = T(0.3);
// что осталось после огня: закопчено. Сгоревшее вещь просто не строит (if (q.ash) return)
// sear — насколько уже закоптилась, 0…1 (ход темнит за секунды: scrapgame.js); без него — сгорела, значит, вся
export const soot = (o, q, k = 0.38) => { const s = !q ? 0 : q.sear ?? (q.ash ? 1 : 0); return s ? { ...o, tone: o.tone * (1 - (1 - k) * s) } : o; };
// ответ вещи на E: 0 → 1 → 0 между секундами a и b; и просто «сделано» — 0 → 1
export const kick = (q, a = 0, b = 0.7) => (q.open < a || q.open > b ? 0 : Math.sin(Math.PI * (q.open - a) / (b - a)));
export const done = (q, a = 0, b = 0.5) => (q.open < 0 ? 0 : smooth((q.open - a) / (b - a)));
export const sway = (q, a = 1, w = 1, ph = 0) => (q.near && !q.calm ? a * (0.25 + (q.wind || 0)) * Math.sin(q.t * 1.7 * w + ph) : 0);

// ── ПОЗА ── { p: [x, y, z], yaw, pitch, roll }: лист стоит лицом к +z; pitch −π/2 — лежит лицом вверх, верхом от странника
export const FLAT = -Math.PI / 2, pose = (x, y, z, yaw = 0, pitch = 0, roll2 = 0) => ({ p: [x, y, z], yaw, pitch, roll: roll2 }), lying = (x, z, yaw = 0, y = 0.12) => ({ p: [x, y, z], yaw, pitch: FLAT, roll: 0, lies: true });
export const at = (m, o) => m.move(...o.p).rotY(o.yaw || 0).rotX(o.pitch || 0).rotZ(o.roll || 0);
const turn = (a, b, k) => { let d = (b || 0) - (a || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); return (a || 0) + d * k; };
export const blend = (a, b, k) => ({ p: a.p.map((v, i) => mix(v, b.p[i], k)), yaw: turn(a.yaw, b.yaw, k), pitch: turn(a.pitch, b.pitch, k), roll: turn(a.roll, b.roll, k) });
// ── ЖАР ── «рукописи не горят»: что держало бумагу — сгорело, и горячий воздух уносит её вверх. Кружит, пока под ней горит, и ложится на пепел. t — секунды от огня, ALOFT — весь полёт
export const ALOFT = 34;
export function aloft(a, b, t, seed = 1, calm = false) {
  const s = k => roll(seed, k), up = ease(t, 0, 5), down = ease(t, ALOFT - 9, ALOFT), H = 62 + 70 * s(1), R = 10 + 16 * s(2), w = (calm ? 0.25 : 0.55) * (s(3) < 0.5 ? -1 : 1), A = s(4) * TAU + w * t, k = up * (1 - down), sw = Math.sin(t * 2.3 + 7 * s(5)) * (1 - k) * up * 5;
  const base = blend(a, b, smooth((t - 6) / 10)), q = calm ? 0.3 : 1;
  return { p: [base.p[0] + k * R * Math.sin(A) + sw * down * (1 - down) * 3, base.p[1] + H * k * (0.86 + 0.14 * Math.sin(t * 0.7 + 5 * s(6))), base.p[2] + k * R * Math.cos(A)], yaw: base.yaw + k * A * 0.8, pitch: base.pitch + q * k * 1.1 * Math.sin(t * 1.9 + s(7) * 6) + q * down * (1 - down) * 2.4 * Math.sin(t * 2.6), roll: base.roll + q * k * 0.9 * Math.sin(t * 1.3 + s(8) * 6) };
}

// издали черту не режут: сгибов всё равно не видно (ставит scrapgame.js buildScrap)
export const LOD = { near: true };
// ── ЛИСТ ── w × h, середина — в нуле, лицом к +z. curl — углы к зрителю, fold — сгиб посередине (+ — ребром к зрителю), torn — рваные края: 'l r t b'; z(x, y) — своя кривизна. Отдаёт on(x, y, up) — точку на листе
export function sheet(m, o = {}) {
  const { w = 4.2, h = 5.8, nx = 2, ny = 3, curl = 0.3, fold = 0, torn = '', seed = 1 } = o, id = o.id ?? m.id(), face = { ...(o.face || PAPER), id };
  const Z = o.z || ((x, y) => { const X = 2 * x / w, Y = 2 * y / h; return curl * (0.5 * X * X + 0.5 * Y * Y) ** 1.4 + fold * (1 - Math.abs(X)); }), tear = (side, k) => (torn.includes(side) ? Math.min(w, h) * 0.11 * (roll(seed + side.charCodeAt(0), k) - 0.15) : 0), NX = torn ? Math.max(nx, 4) : nx, NY = torn ? Math.max(ny, 5) : ny;
  const X = (i, j) => { const u = i / NX, l = -w / 2 + tear('l', j), r = w / 2 - tear('r', j); return l + (r - l) * u; }, Y = (i, j) => { const v = j / NY, t = h / 2 - tear('t', i), b = -h / 2 + tear('b', i); return t + (b - t) * v; }, P = (i, j) => { const x = X(i, j), y = Y(i, j); return [x, y, Z(x, y)]; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), face);
  // чернила — по тем же граням, какими нарисован лист: по гладкой кривой они местами уходили под бумагу. cell — шаг, с которым режут черту: через сгиб и волну одной гранью не провести
  const bend = fold || o.z ? 0.03 : 0, on = (x, y, up = 0.035) => [x, y, Math.max(Z(x, y), facet(Z, w, h, NX, NY, x, y)) + up + bend]; on.w = w; on.h = h; on.cell = bend && LOD.near ? Math.min(w / NX, h / NY) * 0.3 : 0; return on;
}
// высота грани листа w × h, поделённого на nx × ny, под точкой: mesh.js делит четырёхугольник от нижнего левого угла к верхнему правому
export function facet(Z, w, h, nx, ny, x, y) { const u = cl((x / w + 0.5) * nx, 0, nx), v = cl((0.5 - y / h) * ny, 0, ny), i = Math.min(nx - 1, Math.floor(u)), j = Math.min(ny - 1, Math.floor(v)), a = u - i, b = v - j, F = (p, r) => Z((p / nx - 0.5) * w, (0.5 - r / ny) * h), A = F(i, j + 1), D = F(i + 1, j); if (a + b >= 1) { const B = F(i + 1, j + 1); return B + (1 - a) * (A - B) + (1 - b) * (D - B); } const O = F(i, j); return O + a * (D - O) + b * (A - O); }
// прямоугольник на листе: чернила, штамп, фотография
export function patch(m, on, x0, y0, x1, y1, o = INK, up = 0.035) { const p = on.cell ? cl(Math.ceil(Math.abs(x1 - x0) / on.cell), 1, 12) : 1, r = on.cell ? cl(Math.ceil(Math.abs(y1 - y0) / on.cell), 1, 12) : 1; for (let j = 0; j < r; j++) for (let i = 0; i < p; i++) { const a = mix(x0, x1, i / p), b = mix(x0, x1, (i + 1) / p), c = mix(y0, y1, j / r), d = mix(y0, y1, (j + 1) / r); m.quad(on(a, c, up), on(b, c, up), on(b, d, up), on(a, d, up), o); } }
export function stroke(m, on, pts, w, o = INK, up = 0.035) { for (let k = 0; k + 1 < pts.length; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, n = on.cell ? cl(Math.ceil(l / on.cell), 1, 12) : 1; for (let i = 0; i < n; i++) { const X = mix(x0, x1, i / n), Y = mix(y0, y1, i / n), U = mix(x0, x1, (i + 1) / n), V = mix(y0, y1, (i + 1) / n); m.quad(on(X - nx, Y - ny, up), on(U - nx, V - ny, up), on(U + nx, V + ny, up), on(X + nx, Y + ny, up), o); } } }
// ── СТРОКИ ── букв не прочесть, но это её собственный текст: каждое слово своей длины (правило STYLE §12б, 14). ink: 'type' — машинка, 'print' — печать, 'hand' — рука. Издали (near — нет) — строка одной полосой
export function write(m, on, o = {}) {
  const { text = '', ink = 'type', size = 0.46, lead = 0.66, near = true, max = 99, seed = 1, face = INK, up } = o, L = o.left ?? -on.w / 2 + 0.45, R = o.right ?? on.w / 2 - 0.45, top = o.top ?? on.h / 2 - 0.75, bot = o.bottom ?? -on.h / 2 + 0.5, cw = size * (ink === 'hand' ? 0.4 : 0.46), id = o.id ?? m.id(), a = { ...face, id }, rows = [];
  let row = [], x = L; for (const para of String(text).split('\n')) { for (const word of para.split(/\s+/).filter(Boolean)) { const n = Math.max(1, word.replace(/[«».,:;—–!?()"]/g, '').length), l = n * cw; if (x + l > R && row.length) { rows.push(row); row = []; x = L; } row.push([x, Math.min(R, x + l), n]); x += l + cw * 0.9; } if (row.length) { rows.push(row); row = []; x = L; } }
  let y = top; for (const [i, r] of rows.entries()) { if (i >= max || y < bot) break; const slope = ink === 'hand' ? 0.05 * (roll(seed, i) - 0.5) : 0, H = size * (ink === 'type' ? 0.34 : ink === 'print' ? 0.4 : 0.2);
    if (!near) { const e = r[r.length - 1][1]; patch(m, on, L, y - H * 0.35, e, y + H * 0.35, a, up); y -= lead; continue; }
    for (const [x0, x1, n] of r) { if (ink !== 'hand') { patch(m, on, x0, y - H / 2, x1, y + H / 2, a, up); continue; }
      const k = Math.max(2, Math.min(5, Math.round(n * 0.7))), pts = []; for (let j = 0; j <= k; j++) pts.push([mix(x0, x1, j / k), y + slope * (x0 - L) + size * 0.24 * (j % 2 ? 1 : -1) * (0.5 + 0.6 * roll(seed + i, x0 * 9 + j))]); stroke(m, on, pts, 0.085, a, up); }
    y -= lead; }
  return y;
}
// печать: рамка или круг со строкой внутри — тушью: красное на вещах не ставим, красных точек в кадре и без того три
export function stampOn(m, on, x, y, w = 1.7, h = 0.8, rot = -0.14, round = false, o = INK) {
  const c = Math.cos(rot), s = Math.sin(rot), a = { ...o, id: m.id() }, P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  if (round) { const n = 10, pts = []; for (let k = 0; k <= n; k++) pts.push(P(Math.sin(k / n * TAU) * w / 2, Math.cos(k / n * TAU) * w / 2)); stroke(m, on, pts, 0.1, a, 0.05); }
  else stroke(m, on, [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), P(-w / 2, -h / 2)], 0.1, a, 0.05);
  stroke(m, on, [P(-w * 0.3, 0), P(w * 0.3, 0)], 0.16, a, 0.05);
}

// ── ЦИФРЫ ОТ РУКИ ── номер на бирке ставит странник: опись ведёт он (MOTIFS П1)
const DIG = [[[0.1, 0.5, 0.18, 0.9, 0.42, 0.92, 0.5, 0.5, 0.4, 0.08, 0.16, 0.1, 0.1, 0.5]], [[0.12, 0.7, 0.34, 0.95, 0.3, 0.04]], [[0.1, 0.76, 0.28, 0.95, 0.47, 0.76, 0.08, 0.06, 0.52, 0.09]], [[0.1, 0.88, 0.45, 0.86, 0.24, 0.56, 0.48, 0.32, 0.28, 0.06, 0.06, 0.16]], [[0.36, 0.95, 0.06, 0.36, 0.54, 0.38], [0.42, 0.66, 0.38, 0.02]],
  [[0.48, 0.93, 0.16, 0.9, 0.12, 0.55, 0.42, 0.56, 0.46, 0.2, 0.1, 0.07]], [[0.42, 0.94, 0.14, 0.5, 0.14, 0.14, 0.42, 0.08, 0.46, 0.36, 0.16, 0.44]], [[0.06, 0.92, 0.5, 0.92, 0.22, 0.03]], [[0.28, 0.52, 0.12, 0.76, 0.3, 0.95, 0.46, 0.76, 0.12, 0.26, 0.28, 0.05, 0.48, 0.26, 0.28, 0.52]], [[0.46, 0.66, 0.24, 0.54, 0.14, 0.78, 0.32, 0.95, 0.46, 0.7, 0.36, 0.05]]];
export function digits(m, on, n, { x = 0, y = 0, h = 0.8, w = 0.1, o = INK, up = 0.04 } = {}) { const s = String(n).padStart(3, '0'), k = h, all = s.length * 0.62 * k, a = { ...o, id: m.id() }; [...s].forEach((c, i) => { for (const S of DIG[+c]) { const pts = []; for (let j = 0; j < S.length; j += 2) pts.push([x - all / 2 + (i * 0.62 + S[j]) * k, y - h / 2 + S[j + 1] * k]); stroke(m, on, pts, w, a, up); } }); }
// ── БИРКА ── картонка на бечёвке: внесено. o: { p, yaw } — где узел; lies — лежит на земле; t — секунд, как привязана (падает и качается)
export function tag(m, q, o) {
  const id = m.id(), t = o.t ?? 9, drop = o.lies ? 1 : smooth(t / 0.35), a = (q.calm ? 0.3 : 1) * ((q.near ? 0.1 * Math.sin(q.t * 1.3 + o.p[0]) * (0.4 + (q.wind || 0)) : 0) + 0.7 * Math.exp(-t * 1.5) * Math.sin(t * 6.5)), S = o.string ?? 1.3;
  // лежит — по верхней точке земли под собой: на склоне не тонет
  const P0 = [...o.p]; if (o.lies && q.ground) { const s = Math.sin((o.yaw || 0) + 0.35), c = Math.cos((o.yaw || 0) + 0.35); for (const [u, v] of [[0, 0], [0, 1.6], [-1.25, 3], [1.25, 3], [0, 3]]) P0[1] = Math.max(P0[1], q.ground(P0[0] + u * c + v * s, P0[2] - u * s + v * c) + 0.12); }
  m.push().move(...P0).rotY(o.yaw || 0); if (o.lies) m.rotX(FLAT).rotZ(0.35); else m.rotZ(a);
  const y0 = -S * drop, on = (x, y, up = 0) => [x, y, up]; m.tube([[0, 0, 0], [0.05, y0 * 0.55, 0.03], [0, y0 - 0.12, 0.02]], 0.055, 3, { ...PAPER, id });
  const W = 1.25, H = 1.55, c = 0.36, P = [[-W, y0 - H], [W, y0 - H], [W, y0 - c], [W - 0.5, y0], [-W + 0.5, y0], [-W, y0 - c]]; m.poly(P.map(([x, y]) => [x, y, 0]), { ...PAPER, id: m.id() }); m.poly(P.map(([x, y]) => [-x, y, -0.04]), { ...PAPER, id: m.id() });
  if (q.near) digits(m, on, o.n, { x: 0, y: y0 - 0.95, h: 0.86, w: 0.11 }); else patch(m, on, -0.7, y0 - 1.15, 0.7, y0 - 0.8, INK, 0.04); m.pop();
}

// ── УТВАРЬ ── простое, что нужно многим. Всё стоит на земле в нуле, если не сказано иначе
export const peg = (m, h = 9, r = 0.55, o = WOOD) => m.taper(-r, -r, r, r, -1.5, -r * 0.8, -r * 0.8, r * 0.8, r * 0.8, h, { ...o, id: m.id() });
export const nail = (m, x, y, z, l = 0.7, o = IRON) => { m.tube([[x, y, z - 0.2], [x, y, z + l]], 0.09, 4, { ...o, id: m.id() }); m.box(x - 0.2, y - 0.2, z + l, x + 0.2, y + 0.2, z + l + 0.08, { ...o, id: m.id() }); };
export const rope = (m, a, b, sag = 1, r = 0.09, o = CLOTH, n = 5) => { const L = []; for (let i = 0; i <= n; i++) { const u = i / n; L.push([mix(a[0], b[0], u), mix(a[1], b[1], u) - 4 * sag * u * (1 - u), mix(a[2], b[2], u)]); } m.tube(L, r, 3, { ...o, id: m.id() }); };
// камень: r — размах, h — рост; грани свои у каждого seed
export function rock(m, r = 4, h = 3, seed = 1, o = STONE) { const n = 7, id = m.id(), R = [0, 1, 2, 3].map(j => Array.from({ length: n }, (_, k) => { const A = (k + 0.4 * roll(seed, k + j * 9)) / n * TAU, q = r * [1, 1.02, 0.72, 0.2][j] * (0.82 + 0.3 * roll(seed + 3, k + j * 7)); return [Math.sin(A) * q, h * [-0.15, 0.32, 0.8, 1][j] * (j ? 0.94 + 0.12 * roll(seed + 5, k + j) : 1), Math.cos(A) * q]; })); for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) { const b = (k + 1) % n; m.quad(R[j][k], R[j][b], R[j + 1][b], R[j + 1][k], { ...o, id }); } m.poly(R[3], { ...o, id }); }
// табурет: w — сиденье, h — рост
export function stool(m, w = 6, h = 7, o = WOOD) { const s = w / 2; m.box(-s, h - 0.6, -s, s, h, s, { ...o, id: m.id() }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.taper(x * s * 0.95 - 0.3, z * s * 0.95 - 0.3, x * s * 0.95 + 0.3, z * s * 0.95 + 0.3, -0.5, x * s * 0.75 - 0.3, z * s * 0.75 - 0.3, x * s * 0.75 + 0.3, z * s * 0.75 + 0.3, h - 0.6, { ...o, id: m.id(), skip: 'ud' }); }
export const board = (m, w, h, d = 0.5, o = WOOD) => m.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, { ...o, id: m.id() });
// мох: низкие бугорки в круге r
export function moss(m, r = 3, n = 7, seed = 1, h = 0.8) { const id = m.id(); for (let i = 0; i < n; i++) { const A = roll(seed, i) * TAU, d = r * Math.sqrt(roll(seed + 1, i)), s = r * (0.22 + 0.2 * roll(seed + 2, i)); m.push().move(Math.sin(A) * d, 0, Math.cos(A) * d).lathe([[s, -0.1], [s * 0.8, h * 0.6], [0, h * (0.8 + 0.4 * roll(seed + 4, i))]], 5, { ...MOSS, id }).pop(); } }
// кучка пепла на месте того, что сгорело
export const cinders = (m, r = 3, seed = 1) => { const id = m.id(); for (let i = 0; i < 5; i++) { const A = roll(seed, i + 40) * TAU, d = r * roll(seed, i + 50); m.push().move(Math.sin(A) * d, 0.05, Math.cos(A) * d).rotY(A * 3).box(-0.7, 0, -0.2, 0.7, 0.28, 0.2, { ...T(0.06), id }).pop(); } };
