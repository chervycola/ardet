// ЗАПИСКИ, группа E: земля, камни, грибы, лёд, колёса (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит)
//   Вещи этой группы растут из земли: сидят в ней, а не лежат сверху. Где бумагу держит камень, лёд дна, рог или живой побег, огонь её не уносит — у таких нет paper: лист рисует сама вещь.
import { LOD, C, PAPER, INK, STONE, RUST, IRON, TIN, WOOD, T, TAU, FLAT, at, sheet, write, patch, stroke, stampOn, mix, cl, smooth, roll, kick, done, sway, rock, cinders, nail } from './scrapkit.js';
import { SCRAP_AT } from './scraptable.js';

// ── СВОЁ, ЧЕГО НЕТ В НАБОРЕ ─────────────────────────────────────────────────
const RAD = Math.PI / 180, EARTH = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more }), POOL = { tone: 0.1, code: C.WATER, emis: 0 };
// чужой держатель (бак, пропасть, вагон): точка мира → оси вещи. Передвинут записку в таблице — к держателю она всё равно приложится верно
const facing = id => -SCRAP_AT.find(q => q[0] === id)[3] * RAD, spot = (id, X, Y) => { const [, x, y, a] = SCRAP_AT.find(q => q[0] === id), c = Math.cos(a * RAD), s = Math.sin(a * RAD), dx = X - x, dz = Y - y; return [dx * c - dz * s, dx * s + dz * c]; };
// сколько уже съел огонь: 0 — цело, 1 — пепел. Рядом — на глазах, за восемнадцать секунд: и пока бумага в воздухе, и у вещей без летящего листа; издали форма собрана раз — сразу пепел
const eaten = q => (q.ash ? (q.near || q.live ? cl(q.age / 18) : 1) : q.state === 1 ? cl(q.age / 18) : 0), regrown = q => (q.ash && !q.near && !q.live ? 1 : q.ash || q.state === 1 ? smooth((q.age - 20) / 11) : 0);
// пятно на земле горит вместе с землёй: кромка прошла — за три секунды оно чёрное, как всё вокруг
const scorched = q => (q.ash ? (q.near || q.live ? smooth(q.age / 3) : 1) : q.state === 1 ? smooth(q.age / 3) : 0);
// копоть ложится постепенно (в наборе — сразу)
const soot = (o, q, k = 0.38) => { const e = Math.min(1, eaten(q) * 1.6); return e > 0 ? { ...o, tone: o.tone * mix(1, k, e) } : o; }, fallen = (q, at0 = 17.6) => (q.ash ? 1 : q.state === 1 ? cl((q.age - at0) / 0.5) ** 2 : 0),
  char = (o, k) => (k > 0 ? { ...o, tone: mix(o.tone, 0.03, Math.min(1, k * 2.5)) } : o);
// поворот точки: вокруг x, z, y — в том же порядке, что scrapkit at(): сперва roll, потом pitch, потом yaw
const turned = ([x, y, z], yaw = 0, pitch = 0, rl = 0) => { let c = Math.cos(rl), s = Math.sin(rl); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(pitch); s = Math.sin(pitch); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(yaw); s = Math.sin(yaw);
  return [x * c + z * s, y, -x * s + z * c]; };
// лечь на землю по склону: heading — куда повёрнут лист, up — на сколько над землёй
const lie = (q, x, z, heading = 0, up = 0.14) => { const d = 2.4, gx = (q.ground(x + d, z) - q.ground(x - d, z)) / (2 * d), gz = (q.ground(x, z + d) - q.ground(x, z - d)) / (2 * d), s = Math.hypot(gx, gz), Y = s > 1e-4 ? Math.atan2(-gx, -gz) : 0;
  return { p: [x, (q.ground(x, z) * 2 + (q.ground(x + d, z) + q.ground(x - d, z) + q.ground(x, z + d) + q.ground(x, z - d)) / 2) / 4 + up, z], yaw: Y, pitch: FLAT + Math.atan(s), roll: heading - Y }; };
// ответ на пепле, где держателя уже нет: дальний край листа приподнялся к подошедшему и лёг; ближний с земли не сходит
const stir = (q, o, w, h) => { const a = 0.24 * kick(q, 0, 0.9), r = o.roll || 0, far = Math.cos(o.yaw || 0) < 0 ? -1 : 1; if (!(a > 0)) return o;
  return { ...o, p: [o.p[0], o.p[1] + Math.sin(a) * (Math.abs(Math.cos(r)) * h + Math.abs(Math.sin(r)) * w) / 2, o.p[2]], pitch: o.pitch + a * far }; };
// бирка на земле: выше самой высокой точки под собой, чтобы номер не ушёл в склон; узел — у самого края вещи (не дальше 0,4), картонка — наружу
const tagAt = (q, x, z, yaw = -0.35) => ({ p: [x, Math.max(q.ground(x, z), q.ground(x - 1.2, z + 1.4), q.ground(x + 1.2, z + 1.4), q.ground(x - 1, z + 3), q.ground(x + 1.4, z + 2.8)) + 0.13, z], yaw, lies: true });
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// пятно на земле: кругами от середины, ложится по рельефу. R — радиус или функция угла; o — краска или функция номера кольца
function spill(m, q, cx, cz, R, o, { n = 12, rings = [0, 0.55, 1], up = 0.08, y = null } = {}) {
  const r = typeof R === 'function' ? R : () => R, P = (k, f) => { const a = (k % n) / n * TAU, d = r(a, k % n) * f, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; return [x, (y === null ? q.ground(x, z) : y) + up, z]; };
  for (let j = 0; j + 1 < rings.length; j++) { const a = typeof o === 'function' ? o(j) : o; for (let k = 0; k < n; k++) if (rings[j]) m.quad(P(k, rings[j]), P(k, rings[j + 1]), P(k + 1, rings[j + 1]), P(k + 1, rings[j]), a); else m.tri(P(k, 0), P(k, rings[1]), P(k + 1, rings[1]), a); }
}
// лист по своей кривой: F(x, y) → [точка, нормаль]; отдаёт on(x, y, up), как sheet
//   edge(доля поперёк, край: 1 — верх, −1 — низ) → [доля, y края] — рваный край
function skin(m, w, h, nx, ny, F, face = PAPER, edge = null) {
  const a = { ...face, id: face.id ?? m.id() }, P = (i, j) => { const u = i / nx, t = edge ? edge(u, 1)[1] : h / 2, b = edge ? edge(u, -1)[1] : -h / 2; return F(-w / 2 + w * u, mix(t, b, j / ny))[0]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), a);
  // чернила — по граням, а не по гладкой кривой (scrapkit.js facet): в точке листа — та же треугольная грань, что нарисована
  const on = (x, y, up = 0.05) => { const [p0, n] = F(x, y), u = cl((x / w + 0.5) * nx, 0, nx), i = Math.min(nx - 1, Math.floor(u)), a = u - i, E = (k, s) => (edge ? edge(k / nx, s)[1] : s * h / 2), t = mix(E(i, 1), E(i + 1, 1), a), b = mix(E(i, -1), E(i + 1, -1), a), v = cl((t - y) / ((t - b) || 1) * ny, 0, ny), j = Math.min(ny - 1, Math.floor(v)), c = v - j;
    const A = P(i, j + 1), D = P(i + 1, j), O = a + c >= 1 ? P(i + 1, j + 1) : P(i, j), p = O.map((o, k) => (a + c >= 1 ? o + (1 - a) * (A[k] - o) + (1 - c) * (D[k] - o) : o + a * (D[k] - o) + c * (A[k] - o))), low = Math.max(0, p0.reduce((s, q, k) => s + (q - p[k]) * n[k], 0)); return p.map((q, k) => q + n[k] * (up + low)); }; on.w = w; on.h = h; on.cell = LOD.near ? Math.min(w / nx, h / ny) * 0.5 : 0; return on;
}
// очерк построчно: [y, слева, справа] снизу вверх — профиль, голова на фотографии
const outline = (m, on, L, o, up) => { for (let k = 0; k + 1 < L.length; k++) { const [y0, a, b] = L[k], [y1, c, d] = L[k + 1]; m.quad(on(a, y0, up), on(b, y0, up), on(d, y1, up), on(c, y1, up), o); } };
const loop = (m, on, x, y, r, w, o, n = 10, up) => { const P = []; for (let k = 0; k <= n; k++) P.push([x + Math.sin(k / n * TAU) * r, y + Math.cos(k / n * TAU) * r]); stroke(m, on, P, w, o, up); };
// прядь пара, как её режет гравёр: тонкая лента завитком. Поднимается вся: хвост идёт за головой; u — доля пути, H — рост, w — ширина
function wisp(m, q, [x, y, z], H, w, u, seed = 0) {
  const a = cl(u * 1.9 - 0.9), b = cl(u * 1.9), n = 14, yw = Math.atan2(q.ex - x, q.ez - z), c = Math.cos(yw), s = Math.sin(yw), drift = (q.wx || 0) * (0.5 + 1.6 * (q.wind || 0)); if (b - a < 0.02) return; const id = m.id();
  const P = v => { const l = H * 0.13 * (0.25 + v) * Math.sin(v * 7.5 + seed * 2.3 + u * 2) + drift * v * v * H * 0.22; return [x + c * l, y + H * v, z - s * l]; }, R = v => w * Math.sin(Math.PI * cl((v - a) / (b - a))) ** 0.8; let was = null;
  for (let k = 0; k <= n; k++) { const v = mix(a, b, k / n), p = P(v), r = R(v), L = [p[0] - c * r, p[1], p[2] + s * r], M = [p[0] + c * r, p[1], p[2] - s * r]; if (was) m.quad(was[0], was[1], M, L, { ...PAPER, id }); was = [L, M]; }
}
// ── БУКВЫ ── только слова из самих записок, когда слово и есть вещь. Черты — по клетке 0…1; ширина — своя у каждой
const ABC = {
  'А': [[0, 0, 0.34, 1, 0.68, 0], [0.13, 0.36, 0.55, 0.36]], 'Б': [[0.56, 1, 0, 1, 0, 0, 0.44, 0, 0.6, 0.26, 0.44, 0.54, 0, 0.54]], 'В': [[0, 0, 0, 1, 0.4, 1, 0.54, 0.78, 0.4, 0.55, 0, 0.55], [0.4, 0.55, 0.6, 0.28, 0.44, 0, 0, 0]], 'Г': [[0, 0, 0, 1, 0.56, 1]],
    'Д': [[0, -0.2, 0, 0, 0.7, 0, 0.7, -0.2], [0.1, 0, 0.22, 1, 0.6, 1, 0.6, 0]],
  'Е': [[0.56, 1, 0, 1, 0, 0, 0.56, 0], [0, 0.52, 0.46, 0.52]], 'И': [[0, 1, 0, 0, 0.6, 1, 0.6, 0]], 'Л': [[0, 0, 0.14, 0.12, 0.2, 1, 0.62, 1, 0.62, 0]], 'М': [[0, 0, 0, 1, 0.36, 0.34, 0.72, 1, 0.72, 0]], 'Н': [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.52, 0.6, 0.52]],
    'О': [[0.2, 0, 0, 0.24, 0, 0.76, 0.2, 1, 0.46, 1, 0.66, 0.76, 0.66, 0.24, 0.46, 0, 0.2, 0]],
  'Р': [[0, 0, 0, 1, 0.42, 1, 0.58, 0.8, 0.42, 0.5, 0, 0.5]], 'С': [[0.6, 0.84, 0.42, 1, 0.18, 1, 0, 0.76, 0, 0.24, 0.18, 0, 0.42, 0, 0.6, 0.16]], 'Т': [[0, 1, 0.64, 1], [0.32, 1, 0.32, 0]], 'Х': [[0, 0, 0.6, 1], [0, 1, 0.6, 0]], 'Ч': [[0, 1, 0, 0.6, 0.12, 0.44, 0.58, 0.5], [0.58, 1, 0.58, 0]],
    'Ь': [[0, 1, 0, 0, 0.42, 0, 0.58, 0.26, 0.42, 0.54, 0, 0.54]], 'Я': [[0.58, 0, 0.58, 1, 0.16, 1, 0, 0.78, 0.16, 0.5, 0.58, 0.5], [0.3, 0.5, 0, 0]],
  'а': [[0.04, 0.6, 0.24, 0.68, 0.46, 0.56, 0.46, 0], [0.46, 0.4, 0.14, 0.34, 0, 0.16, 0.14, 0, 0.46, 0.12]], 'д': [[0, -0.2, 0, 0, 0.58, 0, 0.58, -0.2], [0.1, 0, 0.18, 0.66, 0.48, 0.66, 0.48, 0]], 'е': [[0, 0.36, 0.48, 0.36, 0.4, 0.62, 0.2, 0.66, 0, 0.46, 0, 0.2, 0.18, 0, 0.46, 0.08]],
    'и': [[0, 0.66, 0, 0, 0.48, 0.66, 0.48, 0]], 'й': [[0, 0.66, 0, 0, 0.48, 0.66, 0.48, 0], [0.1, 0.94, 0.24, 0.82, 0.38, 0.94]], 'л': [[0, 0, 0.12, 0.1, 0.16, 0.66, 0.5, 0.66, 0.5, 0]], 'н': [[0, 0, 0, 0.66], [0.48, 0, 0.48, 0.66], [0, 0.35, 0.48, 0.35]],
  'т': [[0, 0.66, 0.5, 0.66], [0.25, 0.66, 0.25, 0]], 'ч': [[0, 0.66, 0, 0.42, 0.1, 0.3, 0.46, 0.34], [0.46, 0.66, 0.46, 0]], 'ш': [[0, 0.66, 0, 0, 0.7, 0, 0.7, 0.66], [0.35, 0.66, 0.35, 0]], 'ь': [[0, 0.66, 0, 0, 0.34, 0, 0.46, 0.18, 0.34, 0.36, 0, 0.36]],
  '0': [[0.16, 0, 0, 0.3, 0, 0.7, 0.16, 1, 0.38, 1, 0.54, 0.7, 0.54, 0.3, 0.38, 0, 0.16, 0]], '1': [[0.04, 0.74, 0.3, 1, 0.3, 0]], '%': [[0, 0, 0.7, 1], [0.12, 0.98, 0, 0.8, 0.14, 0.62, 0.28, 0.8, 0.12, 0.98], [0.58, 0.38, 0.44, 0.2, 0.56, 0.02, 0.72, 0.2, 0.58, 0.38]],
    '∞': [[0.6, 0.5, 0.36, 0.78, 0.1, 0.72, 0, 0.5, 0.1, 0.28, 0.36, 0.22, 0.6, 0.5, 0.84, 0.78, 1.1, 0.72, 1.2, 0.5, 1.1, 0.28, 0.84, 0.22, 0.6, 0.5]],
};
const dense = (P, l) => P.flatMap((p, i) => { if (!i) return [p]; const o = P[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / l)); return Array.from({ length: n }, (_, k) => [mix(o[0], p[0], (k + 1) / n), mix(o[1], p[1], (k + 1) / n)]); });
const wide = c => (ABC[c] ? Math.max(...ABC[c].flatMap(S => S.filter((_, i) => i % 2 === 0))) : 0.3);
// строка настоящими буквами: x — середина (или левый край, если left), y — строка, h — рост, w — толщина, gap — просвет, fit — не шире стольких единиц; hand — рука дрожит; fine — дробить черту: на крутом валике она иначе тонет
function letters(m, on, s, { x = 0, y = 0, h = 1, w = 0.12, gap = 0.24, o = INK, up, left = false, fit = 0, hand = 0, seed = 1, fine = 0 } = {}) {
  const L = [...s], all = L.reduce((a, c) => a + wide(c) + gap, -gap) * h, k = fit && all > fit ? fit / all : 1, a = { ...o, id: o.id ?? m.id() }; let X = left ? x : x - all * k / 2;
  L.forEach((c, i) => { const dy = hand * h * (roll(seed, i) - 0.5), tl = hand * 0.5 * (roll(seed, i + 40) - 0.5); for (const S of ABC[c] || []) { const P = []; for (let j = 0; j < S.length; j += 2) P.push([X + (S[j] + tl * S[j + 1]) * h * k, y + S[j + 1] * h + dy]);
        stroke(m, on, fine ? dense(P, fine) : P, w, a, up); } X += (wide(c) + gap) * h * k; });
}
// ── ГРИБ ── ножка по точкам, на конце шляпка: r — размах, b — выпуклость, lx и lz — наклон вбок и к нам. rich — вблизи: испод пластинками
const CAP = T(0.6), LEG = T(0.92);
function shroom(m, leg, { r = 2, b = 0.45, s = 0.5, lx = 0, lz = 0, cap = CAP, foot = LEG, rich = false, n = rich ? 13 : 6 } = {}) {
  m.tube(leg, u => s * (1.4 - 0.55 * u), rich ? 7 : 3, { ...foot, id: m.id() }); m.push().move(...leg[leg.length - 1]).rotZ(-lx).rotX(lz); const id = m.id(), H = b * r;
  m.lathe(rich ? [[r, -0.06 * r], [r * 0.97, H * 0.3], [r * 0.7, H * 0.78], [r * 0.32, H * 0.97], [0, H]] : [[r, 0], [r * 0.66, H * 0.8], [0, H]], n, { ...cap, smooth: true, id });
  if (rich) m.lathe([[s * 0.8, -0.2 * r], [r, -0.06 * r]], n * 2, { ...cap, id: m.id(), inks: k => ({ tone: (k & 1 ? 0.12 : 0.5) * (cap.tone > 0.3 ? 1 : 0.3) }) }); m.pop();
}
// ── ЯЗЫК ОГНЯ ── тот же, что у мусорки (wrecks.js tongue): низ свечой, верх киноварью
const HOT = { tone: 1, code: C.CANDLE, emis: 2 }, RED = { tone: 1, code: C.CINNABAR, emis: 2 };
function tongue(m, bx, by, bz, H, w, i, tk, lo, hi) {
  const J = 6, N = 5; let was = null; for (let j = 0; j <= J; j++) { const u = j / J, r = j === J ? 0.06 : Math.max(0.3, w * (1 - u) ** 0.85) * (u < 0.12 ? 0.75 + 2 * u : 1), cx = bx + Math.sin(tk * 0.055 + i * 1.3 + u * H * 0.32) * u * 1.8,
    cz = bz + Math.sin(tk * 0.047 + i * 2.1 + u * H * 0.29) * u, L = []; for (let k = 0; k < N; k++) { const A = k / N * TAU + i; L.push([cx + Math.sin(A) * r, by + u * H, cz + Math.cos(A) * r * 0.7]); }
    if (was) for (let k = 0; k < N; k++) { const b = (k + 1) % N; m.quad(was[k], was[b], L[b], L[k], u <= 0.5 ? lo : hi); } was = L; }
}
const flick = (tk, i) => 0.74 + 0.26 * (0.5 + 0.5 * Math.sin(tk * (0.07 + i * 0.013) + i * 2.3) * Math.sin(tk * 0.029 + i * 1.7));

// ── l1 ── рукопись стоит торчком в огне горящей мусорки, у левого края бака: держит её тяга. Белая, края чистые. Догорело — лежит в баке на золе
const BIN = spot('l1', 14234, 10912), PACK = { w: 5.4, h: 7.4, n: 9 }, NOOK = spot('l1', 14219.6, 10919.6), COLD = spot('l1', 14223.6, 10890), BACK = facing('l1');
const fan = q => (q.state ? 0 : kick(q, 0, 0.85) ** 0.8), leafOf = (q, i) => (i / (PACK.n - 1) - 0.5) * -1.5 * fan(q);
const packAt = (q, i = 0) => { const live = q.near && !q.calm, t = q.t, y = q.ground(...BIN) + 36.1 + (live ? 0.4 * Math.sin(t * 2.3) + 0.2 * Math.sin(t * 5.3) : 0), yaw = 0.1 + (live ? 0.07 * Math.sin(t * 1.7) : 0), pitch = 0.16, a = leafOf(q, i) + (live ? 0.03 * Math.sin(t * 3.1) : 0),
  v = turned([0, PACK.h / 2, 0], yaw, pitch, a); return { p: [NOOK[0] + v[0], y + v[1], NOOK[1] + v[2]], yaw, pitch, roll: a }; };
const ruinY = q => Math.max(...[-16, 0, 16].map(d => q.ground(...spot('l1', 14234 + d, 10903))));
const l1 = {
  r: 7, size: 6, reach: 74, view: 150, hit: 'shell', soft: 2.6, lv: 0.05, before: 0.9, eye: q => (q.ash ? [COLD[0], 19.6, COLD[1]] : [NOOK[0], 40, NOOK[1]]),
  tag: q => { const [x, z] = spot('l1', 14215.6, 10924.9); return { p: [x, q.ground(...BIN) + 34.2, z], yaw: BACK }; }, tagAsh: q => { const [x, z] = spot('l1', 14214.6, 10905.9); return { p: [x, ruinY(q) + 18.4, z], yaw: BACK }; },
  paper: { look: { w: PACK.w, h: PACK.h, curl: 0.06, nx: 1, ny: 2 }, words: { size: 0.5, lead: 0.8, top: 2.5, left: -2.1, right: 2.1 }, held: q => packAt(q), ash: q => stir(q, { p: [COLD[0], ruinY(q) + 19.5, COLD[1]], yaw: BACK * 0.6, pitch: -0.95, roll: 0.16 }, PACK.w, PACK.h),
    // остальные листы пачки — в осях верхнего
    draw(m, on, q) { const n = q.near ? PACK.n : 3; for (let i = 1; i < n; i++) { m.push().move(0, -PACK.h / 2, 0).rotZ(leafOf(q, i) - leafOf(q, 0)).move(0.16 * (roll(7, i) - 0.5), PACK.h / 2 + 0.12 * (roll(9, i) - 0.5), -0.13 * i); sheet(m, { w: PACK.w, h: PACK.h, nx: 1, ny: 1, curl: 0.03 });
        m.pop(); } } },
  build(m, q) {
    if (q.state || q.ash) return; const tk = q.t * 60, y = q.ground(...BIN) + 34.8, low = 1 - 0.6 * kick(q, 0, 0.9), lo = { ...HOT, id: m.id() }, hi = { ...RED, id: m.id() };
    for (const [dx, dz, H, w, i] of [[-0.6, -1.9, 15.5, 3.1, 1], [2.9, -1.2, 11, 1.8, 2], [-3.1, -0.9, 9.4, 1.7, 3], ...(q.near ? [[-1.9, 1.1, 3.3, 1, 4], [1.6, 1.2, 2.8, 0.9, 5]] : [])]) { const [x, z] = turned([dx, 0, dz], BACK).filter((_, k) => k !== 1);
      tongue(m, NOOK[0] + x, y, NOOK[1] + z, H * flick(tk, i) * low, w, i, tk, lo, hi); }
  },
};

// ── l4 ── монета упала на ребро и вплавилась: ни одна сторона не выиграла. По разные стороны — два бога, каждый смотрит в свою. Трещина в асфальте идёт по спору
const ASPH = EARTH(0.13), COIN = 3.9, COIN_YAW = 0.6, HALVES = [[[11.4, 0.5], [10.4, 3.4], [7.6, 6.6], [5.2, 7.4], [4.4, 8.4], [-1.8, 8.7], [-6.8, 6.6], [-7.6, 4.9], [-10.4, 3.8], [-10, 0.5], [-6.6, 0.9], [-3.8, 0.35], [3.4, 0.35], [6.4, 0.95]],
  [[-10.1, -0.2], [-11, -2.8], [-8.6, -5.9], [-4.8, -7.9], [-3.4, -7.4], [1.8, -8.3], [6.6, -6.2], [7.4, -5], [10, -4.2], [11.3, -0.1], [6.4, 0.2], [3.4, -0.35], [-3.8, -0.35], [-6.6, 0.3]]];
// Зевс — с бородой и в венке; Гелиос — безбородый, в лучах. Очерк — построчно, снизу вверх
const ZEUS = [[-2.3, -0.75, 0.2], [-1.8, -0.85, 0.55], [-1.45, -0.95, 1.15], [-1, -1.15, 1.42], [-0.62, -1.3, 1.3], [-0.45, -1.36, 1.05], [-0.25, -1.4, 1.2], [0, -1.46, 1.62], [0.3, -1.5, 1.34], [0.55, -1.5, 1.12], [1, -1.46, 1.12], [1.5, -1.2, 0.86], [1.9, -0.75, 0.42], [2.1, -0.3, 0.05]],
  SUN = [[-2.3, -0.7, 0.15], [-1.7, -0.62, 0.3], [-1.3, -0.72, 0.95], [-1, -0.95, 1.06], [-0.78, -1.1, 0.9], [-0.55, -1.2, 1.08], [-0.2, -1.32, 1.42], [0.15, -1.38, 1.1], [0.5, -1.4, 0.98], [0.95, -1.3, 0.96], [1.35, -1.05, 0.7], [1.65, -0.65, 0.3]];
const l4 = {
  r: 9, eye: [0, 3, 0], reach: 64, hit: 'chain', soft: 1.6, lv: 0.06, before: 0.9, feet: [[0, 0, 3.2]], tag: q => tagAt(q, 5.6, 6.8), tagAsh: q => tagAt(q, 6.8, 6.8),
  build(m, q) {
    const melt = eaten(q), s = q.open, w = s < 0 ? 0 : 0.2 * Math.exp(-3.2 * s) * Math.sin(38 * s), cy = Math.cos(COIN_YAW), sy = Math.sin(COIN_YAW), G = (x, z) => q.ground(x * cy + z * sy, -x * sy + z * cy); m.push().rotY(COIN_YAW);
    // асфальт лежит по земле двумя половинами: одна вздыблена к трещине, другая осела
    HALVES.forEach((P, i) => { const k = 1 + 0.08 * melt, Y = (x, z) => Math.max(G(x, z), 0.6 * G(x, z)) + mix(0.55 + (i ? 0.75 : 0.3) * Math.max(0, 1 - Math.abs(z) / 6.5), 0.3, melt), a = { ...soot(ASPH, q, 0.6), id: m.id() }, e = { ...T(0.07), id: m.id() },
        V = P.map(([x, z]) => [x * k, Y(x, z), z * k]), c = z => [0, Y(0, z), z];
      for (let j = 0; j < V.length; j++) { const A = V[j], B = V[(j + 1) % V.length]; m.tri(c(i ? -0.4 : 0.4), A, B, a); m.quad([A[0] * 1.02, G(A[0], A[2]) - 1, A[2] * 1.02], [B[0] * 1.02, G(B[0], B[2]) - 1, B[2] * 1.02], B, A, e); }
      // щебень в битуме и белая полоса разметки: на половинах она уже не сходится
      const o = { ...T(0.6), id: m.id() }; for (let j = 0; j < (q.near ? 24 : 0); j++) { const x = (roll(i + 3, j) - 0.5) * 17, z = (i ? -1 : 1) * (1.2 + 5.2 * roll(i + 5, j) * (1 - Math.abs(x) / 13)), r = 0.09 + 0.13 * roll(i + 8, j), y = Y(x, z) + 0.07; if (x < -5) continue;
        m.quad([x - r, y, z + r], [x + r, y, z + r * 0.8], [x + r * 0.7, y, z - r], [x - r * 0.8, y, z - r * 0.7], o); }
      const L = i ? [[-7.7, -0.4], [-5.7, -0.5], [-6.1, -3.6], [-7.5, -4]] : [[-8.6, 0.8], [-8, 3.9], [-6.6, 4.2], [-6.6, 1.1]]; m.poly(L.map(([x, z]) => [x, Y(x, z) + 0.06, z]), { ...soot(T(0.86), q, 0.45), id: m.id() }); });
    if (q.near) for (const [x, z, r] of [[12.4, 4.4, 0.9], [-9.4, 7.2, 1.1], [7.6, -8.4, 0.8]]) { m.push().move(x, G(x, z) - 0.1, z).rotY(x); m.taper(-r, -r * 0.7, r, r * 0.8, 0, -r * 0.8, -r * 0.6, r * 0.6, r * 0.7, 0.55, { ...soot(ASPH, q, 0.6), id: m.id(), skip: 'd' }); m.pop(); }
    // монета: битум поднялся к ней языками и застыл
    const top = 1.25 - 0.45 * melt; { const o = { ...soot(T(0.22), q, 0.6), id: m.id() }; for (const [x, z, r] of [[-2.6, 0.5, 0.9], [-0.9, 0.75, 1.1], [1.1, 0.7, 0.95], [2.8, 0.4, 0.8], [-1.6, -0.7, 1], [0.6, -0.8, 1.1], [2.3, -0.6, 0.8]]) { m.push().move(x, top - 0.5, z).rotY(x);
        m.lathe([[r, 0], [r * 0.6, 0.62], [0, 0.85]], q.near ? 7 : 4, { ...o, smooth: true, sz: 0.8 }); m.pop(); } }
    m.push().move(0, top, 0).rotX(-0.19 + w).rotZ(0.14 + w * 0.6).move(0, COIN * 0.6, 0);
    const n = q.near ? 32 : 16, t = 0.36, P = (k, z, r = COIN) => [Math.sin(k / n * TAU) * r, Math.cos(k / n * TAU) * r, z], e = m.id(); for (let k = 0; k < n; k++) m.quad(P(k, t), P(k, -t), P(k + 1, -t), P(k + 1, t), { ...T(k & 1 ? 0.16 : 0.8), id: e });
    for (const [L, back] of [[ZEUS, 0], [SUN, 1]]) { m.push().rotY(back * Math.PI); const f = { ...PAPER, id: m.id() }, on = (x, y, up = 0) => [x, y, t + 0.02 + up], a = { ...INK, id: m.id() }; m.poly(Array.from({ length: n }, (_, k) => P(n - k, t)), f);
      loop(m, on, 0, 0, COIN * 0.93, 0.12, a, n, 0.02); m.push().move(-0.1, 0.18, 0).scale(1.1, 1.1, 1); outline(m, on, L, a, 0.03); const l = { ...PAPER, id: a.id };
      if (!back) { const N = 7; for (let k = 0; k < N; k++) { const u = k / (N - 1), x = mix(-1.42, 0.78, u), y = 0.62 + 0.62 * Math.sin(Math.PI * (0.12 + 0.6 * u)), A = 0.55 - 0.9 * u;
          for (const d of [1, -1]) { const B = A + d * 0.85, c = Math.cos(B) * 0.5, t = Math.sin(B) * 0.5; m.tri(on(x, y, 0.05), on(x + c * 0.5 + t * 0.26, y + t * 0.5 - c * 0.26, 0.05), on(x + c, y + t, 0.05), l);
            m.tri(on(x, y, 0.05), on(x + c, y + t, 0.05), on(x + c * 0.5 - t * 0.26, y + t * 0.5 + c * 0.26, 0.05), l); } }
        stroke(m, on, [[-0.55, 0.12], [-0.42, -0.35], [0.05, -0.62], [0.62, -0.5]], 0.11, l, 0.05); if (q.near) for (const [x, y] of [[-0.35, -0.95], [0.3, -1.05], [0.78, -0.95]]) stroke(m, on, [[x, y], [x + 0.2, y - 0.2], [x + 0.05, y - 0.42], [x + 0.2, y - 0.6]], 0.09, l, 0.05); }
      else { stroke(m, on, [[-1.36, 0.5], [-0.3, 1.0], [0.85, 0.9]], 0.13, l, 0.05); for (let k = 0; k < 7; k++) { const A = -1.25 + k * 0.36; stroke(m, on, [[Math.sin(A) * 1.6 - 0.2, 0.35 + Math.cos(A) * 1.5], [Math.sin(A) * 2.7 - 0.2, 0.35 + Math.cos(A) * 2.45]], 0.16, a, 0.03); } }
      stroke(m, on, [[0.42, 0.28], [0.86, 0.3]], 0.16, l, 0.05); m.pop(); m.pop(); }
    m.pop(); m.pop();
  },
};

// ── l5 ── жалоба на гвозде кола, а кол вбит снизу: остриём к нам, дёрн вокруг взломан наружу. Стоит у самого края пропасти
const PIT = spot('l5', 10899.3, 12737.3), LIP = spot('l5', 10895.2, 12739.5), STAKE = { yaw: -0.32, lean: 0.2, nail: 13 }, COMPL = { w: 5.6, h: 7.6 }, LAID = 0.42, droop = { v: 0 };
const stakeTop = (q, up, out = 0) => plus([PIT[0], q.ground(...PIT), PIT[1]], turned([0, up, out], STAKE.yaw, STAKE.lean));
const l5 = {
  r: 7, from: 8, reach: 70, hit: 'plank', soft: 1.8, before: 0.8, eye: q => (q.ash ? [LIP[0], 0.4, LIP[1]] : [PIT[0] + 1, 9.6, PIT[1] + 2.4]), feet: q => (q.ash ? [] : [[...PIT, 1.4]]), tag: q => ({ p: stakeTop(q, 5.2, 0.9), yaw: STAKE.yaw }),
    tagAsh: q => tagAt(q, LIP[0] - 4.6, LIP[1] + 4.4, 0),
  paper: { look: { ...COMPL, ny: 5, z: (x, y) => 0.32 * ((x / 2.8) ** 2) * (1 - y / 8) * 0.6 - droop.v * Math.max(0, y) ** 2 }, words: { size: 0.44, lead: 0.72, top: 1.9, left: -2.2, right: 2.2, bottom: -1.7 },
    ash: q => stir(q, { p: [LIP[0], q.ground(...LIP) + 0.2, LIP[1]], yaw: LAID, pitch: FLAT, roll: 0 }, COMPL.w, COMPL.h),
    held: q => { const a = 0.08 + Math.max(0, sway(q, 0.16, 1.1)) + 1.15 * kick(q, 0.05, 0.95), v = turned([0, -COMPL.h / 2 + 0.4, 0], STAKE.yaw, -a + STAKE.lean * 0.2), p = plus(stakeTop(q, STAKE.nail, 1.05), v); return { p, yaw: STAKE.yaw, pitch: -a + STAKE.lean * 0.2, roll: 0.05 }; },
    draw(m, on, q) { const a = { ...INK, id: m.id() }; patch(m, on, 0.2, 3.05, 2.2, 3.25, a); patch(m, on, 0.7, 2.7, 2.2, 2.86, a); patch(m, on, -1.2, 2.16, 1.2, 2.44, a);
      if (q.near) { stroke(m, on, [[-2.1, -2.7], [-1.5, -2.7]], 0.08, a); stroke(m, on, [[0.4, -2.9], [0.8, -2.3], [1, -3], [1.4, -2.4], [1.7, -2.9], [2.2, -2.6]], 0.1, a); } } },
  build(m, q) {
    const k = eaten(q), g = q.ground(...PIT); droop.v = q.ash ? 0.05 : 0; m.push().move(PIT[0], g, PIT[1]);
    // дёрн, взломанный снизу: пласты торчат наружу лепестками, вокруг комья
    { const n = 7, a = { ...EARTH(0.2), id: m.id() }, u = { ...EARTH(0.46), id: m.id() }; for (let i = 0; i < n; i++) { const A = (i + 0.3 * roll(5, i)) / n * TAU, h = (1.9 + 1.6 * roll(6, i)) * (1 - 0.6 * k), w = 0.36, P = (d, r, y) => [Math.sin(A + d) * r, y, Math.cos(A + d) * r];
        m.quad(P(-w * 0.9, 1.15, h), P(w * 0.9, 1.2, h * 0.86), P(w * 0.8, 0.7, -0.3), P(-w * 0.8, 0.7, -0.3), a); m.quad(P(-w * 1.1, 4.1, -0.25), P(w * 1.1, 4.3, -0.25), P(w * 0.9, 1.3, h * 0.86 + 0.2), P(-w * 0.9, 1.25, h + 0.2), u);
        m.tri(P(-w * 1.1, 4.1, -0.25), P(-w * 0.9, 1.25, h + 0.2), P(-w * 0.8, 0.7, -0.3), a); m.tri(P(w * 1.1, 4.3, -0.25), P(w * 0.8, 0.7, -0.3), P(w * 0.9, 1.3, h * 0.86 + 0.2), a); }
      // куда ляжет лист, там комьев нет: сквозь бумагу они читались бы дырами
      const under = (x, z) => { const X = PIT[0] + x - LIP[0], Z = PIT[1] + z - LIP[1], c = Math.cos(LAID), s = Math.sin(LAID); return Math.abs(X * c - Z * s) < COMPL.w / 2 + 0.9 && Math.abs(X * s + Z * c) < COMPL.h / 2 + 0.9; };
      if (q.near) for (let i = 0; i < 6; i++) { const A = roll(8, i) * TAU, d = 4.6 + 2 * roll(9, i); if ((q.ash || (q.state && q.age > 30)) && under(Math.sin(A) * d, Math.cos(A) * d)) continue;
        m.push().move(Math.sin(A) * d, q.ground(PIT[0] + Math.sin(A) * d, PIT[1] + Math.cos(A) * d) - g, Math.cos(A) * d); rock(m, 0.5 + 0.4 * roll(10, i), 0.6, i + 3, EARTH(0.4)); m.pop(); } }
    // кол: круглый, в коре; остриё стёсано топором в три удара — неровно
    m.rotY(STAKE.yaw).rotX(STAKE.lean); const H = 14.6 * (1 - 0.86 * smooth((k - 0.25) / 0.75)), N = q.near ? 9 : 6, R = 1.02, sh = i => H + (k < 1 ? [1.5, 0.2, 1.1, 2.2, 0.6, 1.4, 0.1, 1.8, 0.9][i % N] : 0.6 * roll(4, i % N)),
      V = (i, r, y) => [Math.sin(i / N * TAU) * r, y, Math.cos(i / N * TAU) * r], bark = { ...char(T(0.36), k), id: m.id() }, cutT = { ...char(T(0.86), k) }, tip = [0.34, H + 4.6, -0.3]; let id2 = 0;
    for (let i = 0; i < N; i++) { m.quad(V(i, R * 0.94, -2.4), V(i + 1, R * 0.94, -2.4), V(i + 1, R, sh(i + 1)), V(i, R, sh(i)), bark); if (i % 3 === 0) id2 = m.id(); if (k < 1) m.tri(V(i, R, sh(i)), V(i + 1, R, sh(i + 1)), tip, { ...cutT, id: id2 });
      else m.tri(V(i, R, sh(i)), V(i + 1, R, sh(i + 1)), [0, H - 0.6, 0], { ...T(0.03), id: bark.id }); }
    if (!q.ash && k < 0.4) nail(m, 0, STAKE.nail, R, 0.5); m.pop();
  },
};

// ── l6 ── резюме под валуном, который и есть место работы. Борозда уходит за камень и возвращается. Лист повёрнут к тому, кто с другой стороны
const BOULD = { R: 7.6, z: -2.4 }, FURROW = [[2.6, -4], [8.6, -10], [15, -19], [22, -29], [27, -40], [23.6, -47], [16, -46.4], [9.6, -38], [2.6, -27], [-2.4, -16], [-3, -5]];
const bezier = (P, n) => { const L = [], N = P.length - 1; for (let k = 0; k <= n; k++) { const u = k / n * N, i = Math.min(N - 1, Math.floor(u)), t = u - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)];
    L.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } return L; };
// валун: каток, а не самоцвет — круглый, внизу шире, бока в сколах
const bouldAt = (t, f) => { const c = Math.cos(f), k = 1 + 0.07 * Math.sin(3 * t + 1.3 + 0.6 * f) + 0.05 * Math.sin(2 * t - 1.7 * f + 0.4) + 0.045 * Math.sin(5 * t + 2.6 * f) + 0.02 * Math.sin(9 * t - 4 * f), r = BOULD.R * c * k;
  return [Math.sin(t) * r * 1.1, BOULD.R * (0.62 + 0.8 * Math.sin(f) * (1 + 0.05 * Math.sin(2 * t + 1))), Math.cos(t) * r]; };
const l6 = {
  r: 9, eye: [0, 4.4, 3], reach: 64, hit: 'stone', soft: 2.2, lv: 0.07, before: 0.9, feet: [[0, BOULD.z, 7]], tag: q => tagAt(q, 3.8, 7, 0), tagAsh: q => tagAt(q, 3.8, 7, 0),
  build(m, q) {
    // борозда: дно тёмное, по краям вал — столько раз тут прокатили
    { const n = q.near ? 34 : 18, L = bezier(FURROW, n), dirt = { ...EARTH(0.12), id: m.id() }, bank = { ...EARTH(0.42), id: m.id() },
      S = L.map((p, k) => { const a = L[Math.max(0, k - 1)], b = L[Math.min(n, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return (d, up) => { const x = p[0] + nx * d, z = p[1] + nz * d; return [x, q.ground(x, z) + up, z]; }; });
      for (let k = 0; k < n; k++) { const A = S[k], B = S[k + 1], w = 2.1; for (const [d0, u0, d1, u1, o] of [[-w, 0.08, w, 0.08, dirt], [w, 0.08, w + 0.7, 0.7, bank], [w + 0.7, 0.7, w + 1.9, -0.05, bank], [-w - 0.7, 0.7, -w, 0.08, bank], [-w - 1.9, -0.05, -w - 0.7, 0.7, bank]]) m.quad(A(d0, u0),
          B(d0, u0), B(d1, u1), A(d1, u1), o); } }
    // лист: верхом к страннику, низ под камнем
    m.push(); at(m, lie(q, 0.9, 6.4, Math.PI - 0.34)); { const on = sheet(m, { w: 5.8, h: 8, curl: 0.16, seed: q.seed }), a = { ...INK, id: m.id() }; stroke(m, on, [[-2.4, 1.6], [-0.7, 1.6], [-0.7, 3.5], [-2.4, 3.5], [-2.4, 1.6]], 0.09, a);
      outline(m, on, [[1.65, -2.24, -0.86], [2.1, -2.02, -1.08], [2.25, -1.72, -1.38], [2.45, -1.9, -1.2], [2.8, -1.96, -1.14], [3.15, -1.76, -1.34]], a); patch(m, on, -0.3, 3, 2.3, 3.32, a); patch(m, on, -0.3, 2.4, 1.5, 2.58, a);
      if (q.near) { patch(m, on, -2.4, 0.72, -1.1, 0.92, a); letters(m, on, '∞', { x: 0.2, y: 0.44, h: 0.8, w: 0.13 }); patch(m, on, 1.1, 0.72, 1.9, 0.92, a); } write(m, on, { text: q.text, near: q.near, size: 0.44, lead: 0.7, top: 0, left: -2.4, right: 2.3 }); } m.pop();
    const s = q.open, a = s < 0 ? 0 : 0.12 * Math.exp(-2.4 * s) * Math.sin(8.5 * s); m.push().move(0, q.ground(0, BOULD.z) - 0.4, BOULD.z).move(0, 0, 3).rotX(-a).move(0, 0, -3); const K = q.near ? 18 : 10, J = q.near ? 10 : 6;
      m.loft(Array.from({ length: J + 1 }, (_, j) => Array.from({ length: K }, (_, k) => bouldAt(k / K * TAU, mix(-0.85, 1.52, j / J)))), { ...soot(T(0.42), q, 0.5), id: m.id(), cap: 'b' });
    // с той стороны — два места, вытертые ладонями
    if (q.near) { const chip = (t0, f0, dt, df, o) => { const c = []; for (let k = 0; k < 8; k++) { const u = k / 8 * TAU, p = bouldAt(t0 + dt * Math.sin(u), f0 + df * Math.cos(u)); c.push([p[0] * 1.03, p[1] + 0.12, p[2] * 1.03]); } m.poly(c, { ...o, id: m.id() }); };
      for (const x of [-1, 1]) chip(Math.PI + x * 0.25, 0.4, 0.13, 0.17, soot(T(0.95), q, 0.7)); } m.pop();
  },
};

// ── l7 ── шар врос в землю: гладкий, без швов. Печатается точкой, как земля: точкой гравёры и обозначали золото. Рекламка липнет сама; мелкий шрифт — у самой земли
const BALL = { R: 7.2, y: 2.7 }, onBall = (a0, e0) => (x, y) => { const e = e0 + y / BALL.R, a = a0 + x / BALL.R / Math.max(0.5, Math.cos(e)), n = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]; return [n.map((v, i) => v * (BALL.R + 0.08) + (i === 1 ? BALL.y : 0)), n]; };
const l7 = {
  r: 9, eye: [0, 4.6, 5], reach: 64, hit: 'iron', soft: 5, lv: 0.09, before: 1, feet: [[0, 0, 6.8]], tag: q => tagAt(q, 6.8, 6), tagAsh: q => tagAt(q, 6.8, 6),
  build(m, q) {
    const hum = kick(q, 0, 1.6), jit = 0.06 * hum * Math.sin(q.t * 90), n = q.near ? 28 : 14, J = q.near ? 12 : 7; m.push().move(jit, 0, 0);
    m.loft(Array.from({ length: J + 1 }, (_, j) => { const e = mix(-0.55, Math.PI / 2 - 0.02, j / J); return m.ring(n, BALL.y + Math.sin(e) * BALL.R, Math.cos(e) * BALL.R); }), { ...EARTH(0.6), id: m.id(), cap: 'b' });
    // блик окном: полировка
    { const F = onBall(-0.8, 0.95), on = (x, y, up = 0.07) => { const [p, k] = F(x, y); return plus(p, k.map(v => v * up)); }, o = { ...PAPER, id: m.id() };
      for (let k = 0; k < 4; k++) m.quad(on(-1.4 + k * 0.7, -0.55 - 0.1 * k), on(-0.7 + k * 0.7, -0.65 - 0.1 * k), on(-0.7 + k * 0.7, 0.55 - 0.16 * k), on(-1.4 + k * 0.7, 0.7 - 0.16 * k), o); }
    { const on = skin(m, 5.8, 7.6, 6, 8, onBall(0.12, 0.2)), a = { ...INK, id: m.id() }, up = 0.09; if (q.near) { letters(m, on, 'СЧАСТЬЕ', { y: 2.35, h: 0.95, w: 0.15, fit: 4.9, up }); letters(m, on, 'ДЛЯ ВСЕХ', { y: 1.0, h: 0.95, w: 0.15, fit: 4.9, up });
        letters(m, on, 'ДАРОМ', { y: -1.25, h: 1.6, w: 0.3, fit: 5, up }); for (const y of [-2.95, -3.2, -3.45]) for (let k = 0; k < 22; k++) { const x = -2.5 + k * 0.23; if (roll(k, y) < 0.82) patch(m, on, x, y, x + 0.17, y + 0.1, a, up);
          } } else { for (const [y, h] of [[2.7, 0.5], [1.4, 0.5], [-0.5, 1.2]]) for (let k = 0; k < 4; k++) patch(m, on, -2.2 + k * 1.15, y - h / 2, -1.25 + k * 1.15, y + h / 2, a, up); } } m.pop();
    // гул виден по земле: два круга расходятся и тают
    if (q.near && q.open >= 0 && q.open < 2) for (const d of [0, 0.42]) { const u = (q.open - d) / 1.3; if (u <= 0 || u >= 1) continue;
      const o = { ...PAPER, id: m.id() }, R = 7.4 + 8 * u, w = 0.15 * (1 - u), N = 36, P = (k, r) => { const A = k / N * TAU, x = Math.sin(A) * r, z = Math.cos(A) * r; return [x, q.ground(x, z) + 0.2, z]; };
      for (let k = 0; k < N; k++) if (roll(k, d * 9) > u * 0.8) m.quad(P(k, R - w), P(k, R + w), P(k + 1, R + w), P(k + 1, R - w), o); }
    // сор вокруг: шар загудел — запрыгал
    { const o = { ...EARTH(0.3), id: m.id() }; spill(m, q, 0, 0, a => 9.4 + 0.5 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 7), j => EARTH(j ? 0.26 : 0.14, { id: 0 }), { n: 26, rings: [0.7, 0.88, 1], up: 0.12 });
      for (let k = 0; k < (q.near ? 24 : 8); k++) { const A = roll(3, k) * TAU, d = 7.9 + 2 * roll(4, k), x = Math.sin(A) * d, z = Math.cos(A) * d, r = 0.2 + 0.24 * roll(5, k), y = q.ground(x, z) + 0.15 + 2.6 * hum * Math.abs(Math.sin(q.t * (19 + 6 * roll(6, k)) + k)) * roll(7, k);
        m.push().move(x, y, z).rotY(k); m.taper(-r, -r, r, r, 0, -r * 0.5, -r * 0.6, r * 0.6, r * 0.5, r * 1.2, { ...o, skip: 'd' }); m.pop(); } }
  },
};

// ── l14 ── визитка на шляпке: гриб вырос под ней и поднял. Сгорел — рядом вылез новый и держит ту же
const TEN = { w: 5.8, h: 3.5 }, OLDCAP = { x: 0, z: 0, h: 7.8, r: 4.7, lz: 0.44, dx: 0.7, dz: 0.4 }, NEWCAP = { x: 5.6, z: 2.8, h: 5.4, r: 3.5, lz: 0.42, dx: 0.3, dz: 0.3 };
const capSway = q => (q.open < 0 || q.ash ? 0 : 0.26 * Math.exp(-1.9 * q.open) * Math.sin(8 * q.open)) + (q.ash ? 0 : sway(q, 0.02, 1));
const capAt = (q, K, k = 1) => { const s = K === OLDCAP ? capSway(q) : 0, y = q.ground(K.x, K.z); return { leg: [[K.x, y - 0.7, K.z], [K.x + (K.dx + 4 * s) * 0.2, y + K.h * 0.45 * k, K.z + K.dz * 0.2], [K.x + K.dx + 5 * s, y + K.h * k, K.z + K.dz]], lx: s, lz: K.lz }; };
const cardOnCap = (q, K, b = 0.42) => { const { leg, lx, lz } = capAt(q, K), t = leg[2], n = [Math.cos(lz) * Math.sin(lx), Math.cos(lz) * Math.cos(lx), Math.sin(lz)], u = K.r * b + 0.24; return { p: [t[0] + n[0] * u, t[1] + n[1] * u, t[2] + n[2] * u], yaw: 0.14, pitch: FLAT + lz, roll: -lx }; };
const l14 = {
  r: 7, reach: 62, eye: q => (q.ash ? [5.6, 6.2, 2.8] : [0.6, 8, 0.8]), hit: 'clay', soft: 1.2, lv: 0.05, before: 0.8, feet: q => (q.ash ? [[NEWCAP.x, NEWCAP.z, 2.6]] : [[0, 0, 3.4]]), tag: q => tagAt(q, -3.6, 6.6), tagAsh: q => tagAt(q, -2.6, 6.6),
  paper: { look: { ...TEN, curl: 0, nx: 1, ny: 1 }, words: { ink: 'print', size: 0.36, lead: 0.52, top: 0.2, left: -2.5, right: 2.5, max: 3 }, held: q => cardOnCap(q, OLDCAP), ash: q => stir(q, cardOnCap(q, NEWCAP), TEN.w, TEN.h),
    draw(m, on, q) { const a = { ...INK, id: m.id() }; patch(m, on, -0.6, 1.08, 2.4, 1.34, a); patch(m, on, -0.6, 0.68, 1.3, 0.82, a); const P = [[-1.7, 1], [-2.45, 1.4], [-1.55, 1.5], [-0.98, 1.16], [-1.24, 0.56], [-2.2, 0.6]];
      for (const [i, j] of [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [2, 3]]) stroke(m, on, [P[i], P[j]], 0.08, a); if (q.near) for (const [x, y] of P) patch(m, on, x - 0.12, y - 0.12, x + 0.12, y + 0.12, a); } },
  build(m, q) {
    const k = eaten(q), K = capAt(q, OLDCAP, 1 - 0.5 * k), G = (x, z) => q.ground(x, z);
    // подстилка: игла, веточки и бугор, который гриб взломал
    if (k < 1) { spill(m, q, 0.4, 0.4, a => 3.4 + 0.5 * Math.sin(a * 4), EARTH(mix(0.16, 0.03, scorched(q)), { id: 0 }), { n: 14, up: 0.1 }); const o = { ...EARTH(0.3), id: m.id() };
      for (const [A, d] of [[0.4, 2], [1.7, 2.3], [2.9, 1.9], [4.1, 2.2], [5.3, 2.1]]) { const x = Math.sin(A) * d, z = Math.cos(A) * d; m.push().move(x, G(x, z), z).rotY(A).rotX(-0.5); m.taper(-1, -0.7, 1, 0.9, -0.3, -0.8, -0.5, 0.7, 0.6, 0.55, { ...o, id: o.id, skip: 'd' }); m.pop(); } }
    if (q.near) { const o = { ...char(T(0.2), k), id: m.id() }; for (let i = 0; i < 22; i++) { const A = roll(2, i) * TAU, d = 2.4 + 5 * roll(3, i), x = Math.sin(A) * d, z = Math.cos(A) * d, a = roll(4, i) * TAU, l = 0.8 + 0.7 * roll(5, i), c = Math.sin(a) * l, s = Math.cos(a) * l, w = 0.07;
        m.quad([x - s * w, G(x, z) + 0.16, z + c * w], [x + c - s * w, G(x + c, z + s) + 0.16, z + s + c * w], [x + c + s * w, G(x + c, z + s) + 0.16, z + s - c * w], [x + s * w, G(x, z) + 0.16, z - c * w], o); } }
    const cap = T(0.31); shroom(m, K.leg, { r: OLDCAP.r * (1 - 0.42 * k), b: 0.42 - 0.2 * k, s: 0.95 * (1 - 0.4 * k), lx: K.lx + 0.7 * k, lz: K.lz, cap: char(cap, k), foot: char(LEG, k), rich: q.near });
    for (const [x, z, h, r, d] of [[-5.8, 2.4, 3.3, 1.8, 0.2], [4.9, 3.9, 2.3, 1.3, -0.2], [6.6, -2.8, 4.3, 2.1, 0.3], [-3.6, -5, 3.7, 1.9, -0.3], [-8, -1.6, 1.7, 1, 0]]) { const y = G(x, z), b = 1 - 0.6 * k; if (q.ash && x > 4) continue;
      shroom(m, [[x, y - 0.5, z], [x + d * 0.4, y + h * 0.5 * b, z], [x + d, y + h * b, z]], { r: r * b, s: 0.42 * b, lz: 0.16, lx: d * 0.5 + 0.5 * k, cap: char(cap, k), foot: char(LEG, k), rich: false, n: q.near ? 10 : 5 }); }
    const up = regrown(q); if (up > 0) { const N = capAt(q, NEWCAP, 0.1 + 0.9 * up); shroom(m, N.leg, { r: NEWCAP.r * (0.35 + 0.65 * up), b: 0.42 + 0.4 * (1 - up), s: 0.8, lz: N.lz, cap, rich: q.near });
      if (q.ash) for (const [x, z, h, r] of [[8.6, 0.6, 2.4, 1.3], [2.8, 5.4, 1.6, 0.9]]) { const y = G(x, z); shroom(m, [[x, y - 0.4, z], [x, y + h, z + 0.1]], { r, s: 0.36, lz: 0.2, cap, n: q.near ? 9 : 5 }); } }
    // споры: сыплются с пластинок и облаком выходят из-под края; ветер относит
    if (q.near && q.open >= 0 && !q.ash) { const id = m.id(), t = K.leg[2]; for (let i = 0; i < 70; i++) { const a = q.open - 0.06 - 0.5 * roll(2, i), l = 1.5 + roll(3, i); if (a < 0 || a > l) continue;
        const A = roll(4, i) * TAU, d = OLDCAP.r * (0.8 + 0.25 * roll(5, i)) + (3 + 3.4 * roll(8, i)) * (1 - Math.exp(-2.4 * a));
      const x = t[0] + Math.sin(A) * d + a * (0.8 + 1.4 * roll(6, i)) * (q.wx || 0), y = Math.max(q.ground(t[0], t[2]) + 0.4, t[1] - 0.3 - Math.cos(A) * 1.6 - a * (0.8 + 1.5 * roll(7, i))), z = t[2] + Math.cos(A) * d, s = (0.11 + 0.08 * roll(9, i)) * (1 - a / l * 0.6);
        m.quad([x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z], { ...PAPER, id }); } }
  },
};

// ── l17 ── компас на треноге землемера, стрелка крутится. Карта под камешком сдвинута со своего следа в пыли; по зазору кто-то ходил
const LEGS = { x: -4.8, z: -2.2, h: 11.2 }, HEAD = 0.52, MAP = { w: 10, h: 7.2, x: 5.2, z: 4.4, yaw: -0.14 }, onMap = (x, y) => turned([x, 0, -y], MAP.yaw), GAP = 1.2;
const needleAt = q => { const free = 1.9 * q.t + 0.5 * Math.sin(q.t * 0.7); if (q.open < 0) return free; const c = [LEGS.x, LEGS.z], to = Math.atan2(q.ex - c[0], q.ez - c[1]), k = smooth(q.open / 0.3) * (1 - smooth((q.open - 1.3) / 0.7)), d = Math.atan2(Math.sin(to - free), Math.cos(to - free));
  return free + d * k + (k > 0.9 ? 0.06 * Math.sin(q.open * 30) * Math.exp(-3 * q.open) : 0); };
const l17 = {
  r: 9, eye: [0.4, 4.4, 1.6], reach: 62, hit: 'latch', soft: 1.4, lv: 0.04, before: 1, feet: q => (q.ash ? [] : [[LEGS.x, LEGS.z, 4]]), tag: q => ({ p: [LEGS.x - 1.47, q.ground(LEGS.x, LEGS.z) + 9.8, LEGS.z + 2.56], yaw: 0.1 }), tagAsh: q => tagAt(q, 11.6, 7.8),
  paper: { look: { w: MAP.w, h: MAP.h, nx: 4, ny: 4, z: (x, y) => 0.26 * Math.abs(((x / MAP.w + 0.5) * 2) % 1 - 0.5) + 0.16 * Math.abs(((y / MAP.h + 0.5) * 2) % 1 - 0.5) }, words: { ink: 'print', size: 0.3, lead: 0.42, top: -2.35, left: -4.4, right: -1.2, bottom: -3.3, up: 0.09 },
    held: q => lie(q, MAP.x, MAP.z, MAP.yaw, 0.18), ash: q => lie(q, MAP.x + 2.4, MAP.z + 1, MAP.yaw + 0.5, 0.18),
    draw(m, on, q) { const a = { ...INK, id: m.id() }, up = 0.09; stroke(m, on, [[-4.7, -3.3], [4.7, -3.3], [4.7, 3.3], [-4.7, 3.3], [-4.7, -3.3]], 0.09, a, up);
      for (const [cx, cy, r, s] of [[1.6, 0.9, 1, 1.3], [1.6, 0.9, 1.75, 1.35], [1.6, 0.9, 2.5, 1.45], [-2.6, 1.3, 0.7, 1], [-2.6, 1.3, 1.35, 1]]) { const n = q.near ? 14 : 8, P = [];
        for (let k = 0; k <= n; k++) { const A = k / n * TAU, d = r * (1 + 0.13 * Math.sin(3 * A + cx) + 0.08 * Math.sin(5 * A)); P.push([cl(cx + Math.sin(A) * d * s, -4.6, 4.6), cl(cy + Math.cos(A) * d, -3.2, 3.2)]); } stroke(m, on, P, 0.07, a, up); }
      if (q.near) { const R = [[-4.2, -1.5], [-3, -0.9], [-1.8, -1.3], [-0.6, -0.6], [0.6, -0.9], [1.6, 0.2]]; for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < 3; j++) { const p = (j + 0.1) / 3, s = (j + 0.6) / 3, A = R[k], B = R[k + 1];
          stroke(m, on, [[mix(A[0], B[0], p), mix(A[1], B[1], p)], [mix(A[0], B[0], s), mix(A[1], B[1], s)]], 0.16, a, up); } stroke(m, on, [[1.2, -0.1], [2, 0.7]], 0.2, a, up); stroke(m, on, [[1.2, 0.7], [2, -0.1]], 0.2, a, up); } } },
  build(m, q) {
    const k = eaten(q), y0 = q.ground(LEGS.x, LEGS.z), g = q.ground(MAP.x, MAP.z);
    // пыль, в ней чистый след карты; карта от него отошла, и по полосе следы: маленькие, туда и дальше
    const sc = scorched(q); if (sc < 1) { spill(m, q, MAP.x + 0.6, MAP.z, a => 7.2 + 1.4 * Math.abs(Math.sin(a)) + 0.3 * Math.sin(a * 4 + 1), j => EARTH(mix(j ? 0.44 : 0.54, 0.03, sc), { id: 0 }), { n: 26, up: 0.06, rings: [0, 0.86, 1] });
      const P = (x, y, up) => { const v = onMap(x, y); return [MAP.x + v[0], q.ground(MAP.x + v[0], MAP.z + v[2]) + up, MAP.z + v[2]]; }, W = MAP.w / 2, H = MAP.h / 2;
      if (sc < 0.7) { const o = { ...EARTH(0.05), id: m.id() }; for (let j = 0; j < 4; j++) { const a = -H - 0.1 + MAP.h * j / 4, b = -H - 0.1 + MAP.h * (j + 1) / 4; m.quad(P(W - 0.3, a, 0.1), P(W + GAP, a, 0.1), P(W + GAP, b, 0.1), P(W - 0.3, b, 0.1), o); } }
      if (q.near && sc < 0.5) { const o = { ...PAPER, id: m.id() }, d = { ...INK, id: m.id() }; for (let i = 0; i < 17; i++) { const s = i & 1 ? 0.19 : -0.19, y = -H + 0.4 + i * 0.5, bend = Math.max(0, i - 13), a = P(W + GAP * 0.54 + s + bend * 0.45, y, 0.17), r = 0.14;
          m.quad([a[0] - r, a[1], a[2] + r * 1.5], [a[0] + r, a[1], a[2] + r * 1.5], [a[0] + r * 0.7, a[1], a[2] - r * 1.5], [a[0] - r * 0.7, a[1], a[2] - r * 1.5], y < H - 0.2 ? o : d); } } }
    { const v = onMap(-3.4, 2.5), x = MAP.x + v[0], z = MAP.z + v[2]; m.push().move(x, g + 0.3, z); rock(m, 1.3, 1.3, 6, soot(STONE, q)); m.pop(); }
    const f = fallen(q, 15); m.push().move(LEGS.x + f, y0, LEGS.z + f); const h = LEGS.h * (1 - f) + 0.3 * f; if (q.ash) cinders(m, 4.6, 7);
    else { for (let i = 0; i < 3; i++) { const A = 0.9 + i / 3 * TAU, r = 5, x = Math.sin(A) * r, z = Math.cos(A) * r, y = q.ground(LEGS.x + x, LEGS.z + z) - y0;
        m.tube([[x * 1.03, y - 0.6 * (1 - f), z * 1.03], [Math.sin(A) * 0.7, h - 0.8 * (1 - f), Math.cos(A) * 0.7]], u => (0.32 + 0.12 * u) * (1 - 0.4 * k), 4, { ...char(WOOD, k), id: m.id() }); }
      if (!f) m.lathe([[1.2, h - 1.4], [1.2, h - 0.5], [0.5, h - 0.4], [0.5, h]], 8, { ...IRON, smooth: true, id: m.id() }); }
    // чаша компаса стоит на шарнире с наклоном к тому, кто смотрит; по бокам диоптры — землемер глядел сквозь щель
    m.move(0, h, 0.3 * (1 - f)).rotX(mix(HEAD, 0.2, f)).rotZ(-0.12 * f); const br = soot(TIN, q), N = q.near ? 20 : 10; m.lathe([[1.2, -0.1], [3.2, 0.2], [3.35, 1.2], [2.9, 1.24]], N, { ...br, smooth: true, id: m.id() }); m.poly(m.ring(N, 0.95, 2.95), { ...PAPER, id: m.id() });
    { const y = 1, a = { ...INK, id: m.id() }, on = (x, z, up = 0) => [x, y + up, -z], S = (A, r) => [Math.sin(A) * r, Math.cos(A) * r]; if (q.near) for (let i = 0; i < 40; i++) stroke(m, on, [S(i / 40 * TAU, i % 5 ? 2.62 : 2.4), S(i / 40 * TAU, 2.84)], 0.07, a);
      for (let i = 0; i < 4; i++) { const A = i / 4 * TAU; stroke(m, on, [S(A - TAU / 8, 0.62), S(A, 2.1), S(A + TAU / 8, 0.62)], 0.08, a); if (q.near) stroke(m, on, [[0, 0], S(A, 2.1)], 0.05, a); } }
    m.push().move(0, 1.16, 0).rotY(needleAt(q)); m.tri([-0.62, 0, 0], [0.62, 0, 0], [0, 0, 2.7], { ...INK, id: m.id() }); m.tri([0.62, 0, 0], [-0.62, 0, 0], [0, 0, -2.7], { ...PAPER, id: m.id() });
      { const a = { ...INK, id: m.id() }, on = (x, z, up = 0) => [x, 0.02 + up, z]; stroke(m, on, [[-0.62, 0], [0, -2.7], [0.62, 0]], 0.09, a); } m.box(-0.2, 0, -0.2, 0.2, 0.2, 0.2, { ...INK, id: m.id() }); m.pop();
    for (const s of [-1, 1]) { const o = { ...br, id: m.id() }; for (const [a, b] of [[-0.6, -0.14], [0.14, 0.6]]) m.box(s * 3.2 - 0.12, 1.1, a, s * 3.2 + 0.12, 3.5, b, o); m.box(s * 3.2 - 0.12, 3.5, -0.6, s * 3.2 + 0.12, 3.8, 0.6, o); } m.pop();
  },
};

// ── l24 ── квитанция под болтом и гайкой, рядом «пустышка»: два медных диска, верхний висит над нижним, и между ними ничего — видно поле
const VOID = { x: 5.6, z: -1.4, R: 3.8, gap: 5.9 };
function copper(m, y, R, rich) {
  const n = rich ? 32 : 14, r = R - 0.12; m.lathe([[r, y - 0.25], [R, y - 0.1], [R, y + 0.12], [r, y + 0.25]], n, { ...T(0.34), smooth: true, id: m.id() }); m.poly(m.ring(n, y - 0.25, r).reverse(), T(0.1, { id: m.id() }));
  // медь — точкой, как шар у l7: вещи из одного места печатаются одинаково; поперёк — два узких блика, у края канавка
  m.poly(m.ring(n, y + 0.25, r), { ...EARTH(0.74), id: m.id() }); const on = (x, z, up = 0) => [x, y + 0.28 + up, -z]; if (rich) loop(m, on, 0, 0, R * 0.84, 0.09, { ...INK, id: m.id() }, 28); const w = { ...PAPER, id: m.id() };
    for (const A of [-0.75, -0.75 + Math.PI]) m.quad(on(Math.sin(A) * 0.5, Math.cos(A) * 0.5), on(Math.sin(A + 0.16) * r * 0.8, Math.cos(A + 0.16) * r * 0.8), on(Math.sin(A) * r * 0.82, Math.cos(A) * r * 0.82), on(Math.sin(A - 0.13) * r * 0.8, Math.cos(A - 0.13) * r * 0.8), w);
}
const l24 = {
  r: 8, eye: [1.2, 2.8, 0.6], hit: 'glass', soft: 4, lv: 0.05, before: 1, feet: [[VOID.x, VOID.z, 3.6]], tag: q => tagAt(q, 1.7, 5.4), tagAsh: q => tagAt(q, 1.7, 5.4),
  build(m, q) {
    const y = q.ground(VOID.x, VOID.z), dip = kick(q, 0, 1.15), hang = q.near && !q.calm ? 0.08 * Math.sin(q.t * 0.9) : 0; m.push().move(VOID.x, y, VOID.z); copper(m, 0.42, VOID.R, q.near);
      m.push().move(0.25 * Math.sin(q.open * 9) * dip, 0.42 + VOID.gap * (1 - 0.8 * dip) + hang, 0).rotZ(0.05 * dip * Math.sin(q.open * 13)); copper(m, 0, VOID.R, q.near); m.pop(); m.pop();
    m.push(); at(m, lie(q, -3.9, 2.4, 0.16, 0.16)); const on = sheet(m, { w: 6.2, h: 8.2, curl: 0.2, seed: q.seed }), a = { ...INK, id: m.id() };
    patch(m, on, -2.6, 2.2, -0.4, 2.42, a); patch(m, on, -1.6, 1.3, 1.6, 1.68, a); stroke(m, on, [[-2.6, 0.85], [2.6, 0.85]], 0.1, a);
    // три строки приёма: каждой вещи — по одной
    [[1.4, 0.3], [1.1, -0.45], [2.3, -1.2]].forEach(([w, y1]) => { patch(m, on, -2.6, y1 - 0.13, -2.6 + w, y1 + 0.13, a); if (q.near) { for (let x = -2.35 + w; x < 1.6; x += 0.36) patch(m, on, x, y1 - 0.12, x + 0.1, y1 - 0.02, a); letters(m, on, '1', { x: 2.1, y: y1 - 0.28, h: 0.6, w: 0.13 });
          } }); stroke(m, on, [[-2.6, -1.65], [2.6, -1.65]], 0.1, a); patch(m, on, -2.6, -2.25, -0.7, -2.05, a); patch(m, on, -2.6, -2.85, 0.1, -2.65, a); stampOn(m, on, 1.5, -2.85, 2.1, 1.9, 0.2, true); m.pop();
    const st = soot(IRON, q);
    // болт лёг поперёк верха, гайка — на угол; на гайке хвост бинта: её сюда бросили
    m.push().move(-3.9, q.ground(-3.9, -0.4) + 1.05, -0.35).rotY(0.2).rotZ(-Math.PI / 2); m.lathe([[1.35, -3.9], [1.45, -3.7], [1.45, -2.8], [1.35, -2.6]], 6, { ...T(0.46), cap: 'ud', id: m.id() });
      m.lathe([[0.62, -2.6], [0.62, 3.6], [0.4, 3.8]], q.near ? 10 : 5, { ...st, smooth: true, cap: 'u', id: m.id() }); if (q.near) { const id = m.id();
      for (let k = 0; k < 9; k++) m.lathe([[0.63, 0.3 + k * 0.36], [0.76, 0.46 + k * 0.36], [0.63, 0.62 + k * 0.36]], 9, { ...T(0.7), id, smooth: true }); } m.pop();
    m.push().move(-1.2, q.ground(-1.2, 5.6) + 0.2, 5.5).rotY(0.4); { const o = { ...T(0.5), id: m.id() }, i2 = { ...INK, id: m.id() };
      for (let k = 0; k < 6; k++) { const P = (r, y1, j) => [Math.sin(j / 6 * TAU) * r, y1, Math.cos(j / 6 * TAU) * r], b = k + 1; m.quad(P(1.5, -0.1, k), P(1.5, -0.1, b), P(1.5, 1.2, b), P(1.5, 1.2, k), T([0.5, 0.3, 0.2][k % 3], { id: m.id() }));
        m.quad(P(1.5, 1.2, k), P(1.5, 1.2, b), P(0.75, 1.2, b), P(0.75, 1.2, k), o); m.quad(P(0.75, 1.2, k), P(0.75, 1.2, b), P(0.75, 0.2, b), P(0.75, 0.2, k), i2); } }
      { const o = { ...PAPER, id: m.id() }, L = [[1.1, 1, 0.5], [2.2, 0.14, 1.3], [3.8, 0.2, 1], [5.2, 0.12, 2.3]]; for (let k = 0; k < 3; k++) { const [x0, y1, z0] = L[k], [x1, y2, z1] = L[k + 1]; m.quad([x0, y1, z0 + 0.4], [x1, y2, z1 + 0.4], [x1, y2, z1 - 0.4], [x0, y1, z0 - 0.4], o); } }
      m.pop();
  },
};

// ── l28 ── девятый круг: лёд сошёл, осталась лужа, девять стоят в ней по пояс, лицом к середине. В середине никого: к подошедшему круг раздвинут, и это видно. Листок вмёрз в последний кусок сбоку, на краю: между ними и подошедшим — никого
const POND = 10.6, HERE = [-6.5, -2.5], under = q => ({ ...q, ground: (x, z) => q.ground(x + HERE[0], z + HERE[1]) }), here = o => ({ ...o, p: [o.p[0] + HERE[0], o.p[1], o.p[2] + HERE[1]] }), rimY = q0 => { const q = under(q0); let y = -9;
  for (let k = 0; k < 12; k++) y = Math.max(y, q.ground(Math.sin(k / 12 * TAU) * POND, Math.cos(k / 12 * TAU) * POND)); return y + 0.12; }, FLOE = { x: 11.6, z: 5.2, yaw: 0.16 };
// стоящий в воде: рост, разворот плеч и наклон головы — у каждого свои; руки — вдоль тела, обхватил себя, за спиной. Свет — в просвете между рукой и боком
const STAND = [[1.12, 0.25, 0.5, 1], [0.86, -0.4, 0.75, 0], [1.02, 0.1, 0.35, 2], [1.2, -0.15, 0.6, 0], [0.9, 0.45, 0.7, 1], [1.08, -0.3, 0.45, 2], [0.8, 0.2, 0.3, 0], [1.16, -0.45, 0.72, 1], [0.96, 0.35, 0.55, 2]];   // рост, плечи, голова, руки
const ARMS = [s => [[s * 1.42, 2.7, 0], [s * 1.78, 1.3, 0.1], [s * 1.5, -0.4, 0.45]], s => [[s * 1.42, 2.7, 0], [s * 1.86, 1.35, 0.55], [s * -0.35, 1.75 + 0.2 * s, 1.15]], s => [[s * 1.42, 2.7, 0], [s * 1.9, 1.35, -0.45], [s * 0.2, 0.7, -1.1]]];
function sinner(m, i, rich, o) {
  const [h, turn, bow, arms] = STAND[i], n = rich ? 7 : 5, id = m.id(); m.rotY(turn).rotZ(0.05 * Math.sin(i * 2.3)).scale(1.42, 1.5 * h, 1.42); m.lathe(rich ? [[0.92, -0.8], [0.94, 0.7], [1.3, 2.1], [1.36, 2.65], [0.86, 3.05], [0.4, 3.2]] : [[0.95, -0.8], [1.4, 2.5], [0.4, 3.2]], n, { ...o, smooth: true, sz: 0.6, id });
  if (rich) { const a = m.id(); for (const s of [-1, 1]) m.tube(ARMS[arms](s), u => 0.36 - 0.1 * u, 4, { ...o, id: a, cap: true }); } m.push().move(0, 3.05, 0.1).scale(1, 1 / h, 1).rotX(bow).rotZ(0.24 * (roll(5, i) - 0.5)).rotY(0.4 * (roll(6, i) - 0.5));
    m.lathe(rich ? [[0.36, -0.1], [0.4, 0.3], [0.7, 0.72], [0.74, 1.2], [0.5, 1.68], [0, 1.82]] : [[0.4, 0], [0.74, 0.9], [0, 1.8]], n, { ...o, smooth: true, id: m.id() }); m.pop();
}
const l28 = {
  r: 12, eye: q => (q.ash ? [HERE[0] + 0.7, 1.4, HERE[1] + 2.6] : [HERE[0] + 7, 3, HERE[1] + 3.4]), reach: 66, hit: 'glass', soft: 1.2, lv: 0.06, before: 0.9, onOpen({ mem }) { mem.cracked = true; },
    feet: q => (q.ash ? [[...HERE, 9.4]] : [[...HERE, 9.4], [HERE[0] + FLOE.x + 0.4, HERE[1] + FLOE.z, 4]]), tag: q => tagAt(q, -8.6, 11.6),
    tagAsh: q => tagAt(q, -8.6, 11.6),
  paper: { look: { w: 5, h: 6.6, curl: 0.02 }, words: { ink: 'print', size: 0.5, lead: 0.8, top: 2, left: -2, right: 2 }, held: q => here({ p: [FLOE.x + 0.1, rimY(q) + 1.42, FLOE.z + 0.1], yaw: FLOE.yaw, pitch: FLAT + 0.1, roll: 0 }),
    ash: q => stir(q, here({ p: [0.7, rimY(q) + 0.12, 2.2], yaw: 0.16, pitch: FLAT, roll: 0 }), 5, 6.6) },
  build(m, q0) {
    const y = rimY(q0), q = under(q0), n = q.near ? 24 : 12, k = eaten(q), dry = k >= 1; m.move(HERE[0], 0, HERE[1]); { const lip = { ...EARTH(0.5), id: m.id() }, out = { ...EARTH(0.3), id: m.id() },
      R = (k, r, Y) => { const a = (k % n) / n * TAU, w = r + 0.35 * Math.sin(a * 5 + 1) * (r > POND ? 1 : 0.4); return [Math.sin(a) * w, Y ?? q.ground(Math.sin(a) * w, Math.cos(a) * w) - 0.1, Math.cos(a) * w]; };
      for (let k = 0; k < n; k++) { m.quad(R(k, POND, y), R(k, POND + 1, y + 0.4), R(k + 1, POND + 1, y + 0.4), R(k + 1, POND, y), lip); m.quad(R(k, POND + 1, y + 0.4), R(k, POND + 3.6), R(k + 1, POND + 3.6), R(k + 1, POND + 1, y + 0.4), out); }
      m.poly(Array.from({ length: n }, (_, k) => R(k, POND, y)), dry ? { ...EARTH(0.34), id: m.id() } : { ...POOL, id: m.id() }); }
    // высохло: дно пошло плитками
    if (dry && q.near) { const o = { ...INK, id: m.id() }, on = (x, z, up = 0) => [x, y + 0.05 + up, -z]; for (let i = 0; i < 9; i++) { const A = i / 9 * TAU + 0.3, B = A + 0.35 * (roll(6, i) - 0.5), r = 3 + roll(7, i);
        stroke(m, on, [[Math.sin(A) * 1.6, Math.cos(A) * 1.6], [Math.sin(B) * r, Math.cos(B) * r], [Math.sin(A + 0.2) * 10.2, Math.cos(A + 0.2) * 10.2]], 0.16, o); const C2 = A + TAU / 9;
        stroke(m, on, [[Math.sin(B) * r, Math.cos(B) * r], [Math.sin(C2) * (3 + roll(7, i + 1)), Math.cos(C2) * (3 + roll(7, i + 1))]], 0.14, o); stroke(m, on, [[Math.sin(A + 0.12) * 7.4, Math.cos(A + 0.12) * 7.4], [Math.sin(C2 + 0.1) * 7.9, Math.cos(C2 + 0.1) * 7.9]], 0.13, o); } }
    const o = { ...T(0.6 - 0.3 * k) }; for (let i = 0; i < 9; i++) { const A = 0.74 + i / 8 * 5.18, r = 7.5 + 0.7 * (roll(8, i) - 0.5), x = Math.sin(A) * r, z = Math.cos(A) * r; m.push().move(x, y, z).rotY(A + Math.PI); sinner(m, i, q.near, o); m.pop();
      if (q.near && !dry) { const on = (u, v) => [x + u, y + 0.05, z - v]; loop(m, on, 0, 0, 2.05, 0.08, { ...PAPER, id: m.id() }, 12); } }
    if (dry) return;
    // круг по воде от льдинки: дошёл до всех, никто не шелохнулся
    if (q.near && q.open >= 0 && q.open < 2.2) { const a = q.open - 0.12; if (a > 0) for (const [d, w] of [[0, 0.16], [1.3, 0.1]]) { const r = a * 8 - d; if (r < 0.6) continue; const w2 = { ...PAPER, id: m.id() }, L = [];
        for (let k = 0; k <= 30; k++) { const A = k / 30 * TAU; L.push([FLOE.x - 1 + Math.sin(A) * r, FLOE.z - 2 + Math.cos(A) * r]); } for (let k = 0; k < 30; k++) { const A = L[k], B = L[k + 1]; if (Math.hypot(...A) > POND - 0.3 || Math.hypot(...B) > POND - 0.3) continue;
          const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w; m.quad([A[0] - nx, y + 0.06, A[1] - nz], [B[0] - nx, y + 0.06, B[1] - nz], [B[0] + nx, y + 0.06, B[1] + nz], [A[0] + nx, y + 0.06, A[1] + nz], w2); } } }
    // льдинка: лист внутри, трещины идут поверх льда и бумаги
    m.push().move(FLOE.x, y - 1.2 * k, FLOE.z).rotY(FLOE.yaw).scale(1 - 0.4 * k, 1 - 0.3 * k, 1 - 0.4 * k); const P = [[-4.6, 1.4], [-3.4, 4.9], [-0.4, 4.6], [2.2, 5.6], [4.9, 3.4], [4.1, 0.2], [5.1, -2.8], [1.4, -5.2], [-2.6, -4.4], [-3.7, -1.8]], top = (x, z) => 1.3 + 0.1 * z * -1,
      ice = { ...T(0.96), id: m.id() }, side = { ...T(0.7), id: m.id() }; m.poly(P.map(([x, z]) => [x, top(x, z), z]), ice); P.forEach((A, k) => { const B = P[(k + 1) % P.length];
        m.quad([A[0] * 1.06, -0.6, A[1] * 1.06], [B[0] * 1.06, -0.6, B[1] * 1.06], [B[0], top(...B), B[1]], [A[0], top(...A), A[1]], side); });
    { const c = { ...T(0.3), id: m.id() }, on = (x, z, up = 0) => [x, top(x, -z) + 0.2 + up, -z], go = q.open >= 0 && !q.got ? done(q, 0, 0.18) : q.got || (q.mem && q.mem.cracked) ? 1 : 0;
      for (const L of [[[-4, -0.4], [-2.2, 0.3], [-0.9, 1.7], [0.4, 4.7]], [[-0.9, 1.7], [1.6, 0.9], [4.2, 1.5]]]) stroke(m, on, L, 0.08, c);
      if (go > 0) { const L = [[-3.2, -3.6], [-1.5, -1.9], [0.1, -2.3], [1.6, -0.3], [2.4, 1.1], [4.2, 1.6]], n2 = Math.max(1, Math.ceil(go * 5)); stroke(m, on, L.slice(0, n2 + 1), 0.24, { ...INK, id: m.id() }); } } m.pop();
    if (q.near) for (const [A, r] of [[2.2, 1.5], [3.9, 1.1], [5.2, 1.7]]) { m.push().move(Math.sin(A) * (POND + 0.3), y + 0.1, Math.cos(A) * (POND + 0.3)).rotY(A); m.poly([[-r, 0.5, 0.7], [r * 0.7, 0.55, 0.9], [r, 0.45, -0.3], [-0.2 * r, 0.4, -0.9]], { ...T(0.9), id: m.id() }); m.pop(); }
  },
};

// ── l33 ── угол фундамента, из трещины — грибы; предписание висело рядом, и они прошли сквозь него. Клей отсох, держат грибы. Сгорели — рядом лезут новые
const WALL = [[-10.6, 5.6], [-8.4, 7.4], [-6.2, 7], [-4.6, 11.2], [-1, 12.6], [3.4, 12.2], [8.2, 12.6]];
const BUNCH = [[[0.1, 5.9, -0.4], [0.7, 5.8, 1.5], [2.6, 6.3, 2.7], [4.1, 7.9, 3.1], 2.1, 0.5], [[-0.1, 6, -0.4], [-0.6, 5.7, 1.4], [-2.2, 5.6, 2.3], [-3.3, 6.7, 2.6], 1.6, 0.42], [[0, 5.6, -0.4], [0, 4.8, 1.6], [0.3, 3.7, 2.7], [0.5, 4, 3.7], 1.25, 0.36]];
const l33 = {
  r: 11, eye: [0, 6.6, 1], reach: 66, hit: 'clay', soft: 1.6, lv: 0.05, before: 0.8, feet: [[-8.8, -1.6, 2.4], [-5.6, -1.6, 2.4], [-2.4, -1.6, 2.4], [0.8, -1.6, 2.4], [4, -1.6, 2.4], [6.8, -1.8, 2.4], [6.8, -5, 2.4], [6.8, -8.2, 2.4], [6.8, -11.4, 2.4], [-1.6, 1.6, 2], [1.6, 1.8, 2],
    [4, 1.6, 2]],
  tag: { p: [-10.6, 9.7, -0.9] }, tagAsh: { p: [-10.6, 9.7, -0.9] },
  build(m, q) {
    const con = soot(T(0.52), q), top = soot(T(0.8), q, 0.45), sd = soot(T(0.4), q), id = m.id(), it = m.id(), D = -3.6, k = kick(q, 0, 0.9), dead = eaten(q), up = regrown(q), y0 = Math.min(q.ground(-10, 0), q.ground(8, 0), q.ground(7, -13)) - 2.4;
    for (let j = 0; j + 1 < WALL.length; j++) { const [a, ya] = WALL[j], [b, yb] = WALL[j + 1]; m.quad([a, y0, 0], [b, y0, 0], [b, yb, 0], [a, ya, 0], { ...con, id }); m.quad([a, ya, 0], [b, yb, 0], [b, yb - 0.4, D], [a, ya + 0.3, D], { ...top, id: it });
      m.quad([b, y0, D], [a, y0, D], [a, ya + 0.3, D], [b, yb - 0.4, D], { ...sd, id }); } m.quad([-10.6, y0, D], [-10.6, y0, 0], [-10.6, 5.6, 0], [-10.6, 5.9, D], { ...sd, id: m.id() });
    { const L = [[0, 12.6], [-4, 12.2], [-7, 9.4], [-10, 9.8], [-14, 5]], s1 = m.id(); for (let j = 0; j + 1 < L.length; j++) { const [a, ya] = L[j], [b, yb] = L[j + 1]; m.quad([8.2, y0, a], [8.2, y0, b], [8.2, yb, b], [8.2, ya, a], { ...sd, id: s1 });
        m.quad([8.2, ya, a], [8.2, yb, b], [4.8, yb - 0.3, b], [4.8, ya - 0.3, a], { ...top, id: it }); m.quad([4.8, y0, b], [4.8, y0, a], [4.8, ya - 0.3, a], [4.8, yb - 0.3, b], { ...sd, id: s1 }); } m.quad([8.2, y0, -14], [4.8, y0, -14], [4.8, 4.7, -14], [8.2, 5, -14], { ...sd, id: m.id() }); }
    const on = (x, y, up = 0) => [x, y, 0.05 + up], a = { ...INK, id: m.id() }; for (const [x0, x1, y] of [[-10.4, -3.8, 4.1], [3.8, 8.1, 4.1], [-4.4, -3.8, 8.2], [3.8, 8.1, 8.3]]) patch(m, on, x0, y - 0.1, x1, y + 0.1, a);
      for (const [x, u, v] of [[-7.2, 0, 4], [5.6, 4.2, 8.2], [6.4, 0, 4], [-5.6, 4.2, 7]]) patch(m, on, x - 0.09, Math.max(u, y0), x + 0.09, v, a);
    for (const [x, y, z, l, t] of [[-9.6, 6.4, -1.4, 3.4, -0.3], [-7.6, 7.2, -2.2, 2.6, 0.24]]) m.tube([[x, y - 0.6, z], [x + t, y + l * 0.6, z], [x + t * 3.4, y + l, z + 0.4]], 0.17, 4, { ...soot(RUST, q), id: m.id() });
    // трещина: сверху донизу, у грибов шире
    { const L = [[-0.9, 12.5, 0.5], [-0.2, 11.4, 0.34], [-0.8, 10.2, 0.42], [0.1, 7, 0.5], [0, 5.4, 0.7], [0.4, 2.2, 0.4], [-0.2, 1.2, 0.3], [0.7, -0.4, 0.2]];
      for (let j = 0; j + 1 < L.length; j++) { const [x0, a0, w0] = L[j], [x1, a1, w1] = L[j + 1]; m.quad(on(x1 - w1, a1, 0.01), on(x1 + w1, a1, 0.01), on(x0 + w0, a0, 0.01), on(x0 - w0, a0, 0.01), a); } }
    // предписание: углы отошли, середину тянут грибы
    const PX = 0, PY = 6.2, W = 7, H = 8.2, F = (x, y) => { const c = Math.hypot(x / (W / 2), y / (H / 2)), r = Math.hypot(x, y + 0.4), z = 0.12 + (0.7 - 0.5 * k) * Math.max(0, c - 0.55) ** 1.6 * 1.7 + (0.5 + 0.8 * k) * Math.exp(-(r * r) / 3.2); return [[x, y, z], [0, 0, 1]]; };
      m.push().move(PX, PY, 0).rotZ(0.05 + (q.near && !q.calm ? 0.008 * Math.sin(q.t * 2.1) : 0)); const pn = skin(m, W, H, q.near ? 10 : 4, q.near ? 11 : 4, F), over = 0.07, b = { ...INK, id: m.id() }; patch(m, pn, -3, 3.5, -0.8, 3.7, b, over);
      if (q.near) letters(m, pn, 'О СНОСЕ', { y: 1.95, h: 1.15, w: 0.22, fit: 5.6, up: over }); else { patch(m, pn, -2.6, 1.95, -1.9, 3, b, over); patch(m, pn, -1.3, 1.95, 2.7, 3, b, over); }
    write(m, pn, { text: q.text, ink: 'print', near: q.near, size: 0.42, lead: 0.68, top: 1.35, left: -3, right: 3, bottom: 1.2, up: over }); write(m, pn, { text: q.text.slice(40), ink: 'print', near: q.near, size: 0.42, lead: 0.68, top: -2.2, left: -3, right: 3, bottom: -3.6, max: 3, up: over });
    if (q.near) { stampOn(m, (x, y, u) => pn(x, y, (u || 0) + 0.03), 2.1, -3.1, 1.6, 1.2, -0.2, true); const t = { ...PAPER, id: m.id() }, n = { ...INK, id: m.id() };
      for (let i = 0; i < 8; i++) { const A = i / 8 * TAU + 0.2, c = F(0, -0.4)[0][2], p = (d, r, z) => [Math.sin(A + d) * r, -0.4 + Math.cos(A + d) * r, z]; m.tri(p(-0.4, 1, c - 0.1), p(0.4, 1, c - 0.1), p(0.1, 1.5 + 0.3 * roll(5, i), c + 0.85), t);
        m.tri(p(-0.4, 1.02, c), p(0.4, 1.02, c), [0, -0.4, c + 0.12], n); } } m.pop();
    BUNCH.forEach(([A, B, D2, E, r, s], i) => { const lift = 0.75 * k, br = q.near && !q.calm ? 0.05 * Math.sin(q.t * 1.3 + i) : 0, d = dead * 0.9;
        shroom(m, [A, B, D2, [E[0] * (1 - 0.12 * dead) + br, E[1] + lift - d, E[2]]], { r: r * (1 - 0.32 * dead), b: 0.4, s: s * (1 - 0.2 * dead), lz: 0.28 + 0.5 * dead, lx: (E[0] > 1 ? 0.14 : E[0] < -1 ? -0.16 : 0) - 0.3 * dead * Math.sign(E[0]), cap: char(T(0.4), dead), foot: char(LEG, dead),
          rich: q.near }); });
    if (up > 0) { const g = (a, v) => a.map((p, i) => p.map((c, j) => mix(a[0][j], c, i ? v : 0))); shroom(m, g([[0.3, 2.2, -0.3], [0.2, 2.1, 1], [-0.4, 2.6, 1.9], [-0.7, 3.6, 2.2]], up), { r: 1.7 * up, s: 0.42 * up + 0.05, lz: 0.24, lx: -0.1, cap: T(0.4), rich: q.near });
      shroom(m, g([[0.4, 1.6, -0.3], [1, 1.5, 1], [1.5, 2.2, 1.6]], up), { r: 1.05 * up, s: 0.3 * up + 0.05, lz: 0.24, lx: 0.14, cap: T(0.4), n: q.near ? 9 : 5 }); }
  },
};

// ── l49 ── ведьмин круг: войдёшь — та сторона, где стоишь, проседает, и все кланяются к тебе: сеть учла вес. Карточку держат белые нити. Выгорел — из пепла вышел новый, на шаг шире
const RING = 15.4, WIDER = 21, HYPH = 13;
const weigh = q => (q.near ? smooth((RING + 9 - q.d) / 12) : 0);
function hyphae(m, q, k, grow = 1) {
  const id = m.id(), o = { ...PAPER, id }, seg = (x0, z0, x1, z1, w0, w1) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, y = (x, z) => q.ground(x, z) + 0.13;
    m.quad([x0 - nx * w0, y(x0, z0), z0 - nz * w0], [x1 - nx * w1, y(x1, z1), z1 - nz * w1], [x1 + nx * w1, y(x1, z1), z1 + nz * w1], [x0 + nx * w0, y(x0, z0), z0 + nz * w0], o); };
  for (let i = 0; i < HYPH; i++) { const A = i / HYPH * TAU + 0.2 * roll(3, i), c = Math.sin(A), s = Math.cos(A), r0 = 1.5 / Math.max(Math.abs(c) / 1.75, Math.abs(s) / 1.15), L = (4 + 3.4 * roll(4, i) + 1.6 * k) * grow; let x = c * r0, z = s * r0, a = A;
    for (let j = 0; j < 4; j++) { const st = L / 4, w = 0.15 * (1 - j / 4.6); a += 0.5 * (roll(i + 5, j) - 0.5); const x1 = x + Math.sin(a) * st, z1 = z + Math.cos(a) * st; seg(x, z, x1, z1, w, w * 0.75);
      if (j > 0) { const b = a + (roll(i, j) < 0.5 ? -0.8 : 0.8); seg(x, z, x + Math.sin(b) * st * 0.7, z + Math.cos(b) * st * 0.7, w * 0.7, 0.03); } x = x1; z = z1; } }
}
const l49 = {
  r: 9, eye: [0, 1, 0], reach: 60, hit: 'clay', soft: 2.4, lv: 0.05, before: 1, tag: q => tagAt(q, 2.5, 5, 0), tagAsh: q => tagAt(q, 2.5, 5, 0),
  paper: { look: { w: 6.4, h: 4.4, curl: 0, nx: 1, ny: 1 }, words: { ink: 'hand', size: 0.5, lead: 0.72, top: 1.45, left: -2.7, right: 2.7, bottom: -1.8 }, held: q => lie(q, 0, 0, 0.12, 0.3), ash: q => lie(q, 0, 0, -0.2, 0.3) },
  build(m, q) {
    const fire = eaten(q), n = q.near ? 22 : 18, w = weigh(q), th = Math.atan2(q.ex, q.ez), wave = q.open < 0 ? 0 : Math.exp(-1.7 * q.open) * Math.sin(7 * q.open), up = regrown(q);
    const one = (i, N, R, sd, big, k, alive) => { const A = (i + 0.36 * (roll(sd, i) - 0.5)) / N * TAU, r = R * (1 + 0.05 * (roll(sd + 1, i) - 0.5)), x = Math.sin(A) * r, z = Math.cos(A) * r, y = q.ground(x, z), h0 = big * (3 + 2.6 * roll(sd + 2, i)), near = Math.cos(A - th),
      h = h0 * (1 - 0.62 * k) * (1 - alive * w * 0.42 * near), dx = q.ex - x, dz = q.ez - z, l = Math.hypot(dx, dz) || 1, b = alive * w * (0.5 + 0.35 * near), lx = b * dx / l + 0.28 * wave * Math.cos(A), lz = b * dz / l - 0.28 * wave * Math.sin(A) + 0.1,
      rr = big * (1.35 + 0.95 * roll(sd + 3, i)) * (1 - 0.4 * k);
      shroom(m, [[x, y - 0.5, z], [x + lx * h * 0.35, y + h * 0.55, z + lz * h * 0.35], [x + lx * h * 0.8, y + h, z + lz * h * 0.8]], { r: rr, b: 0.5, s: 0.36 * big * (1 - 0.3 * k), lx: lx * 0.9, lz: lz * 0.9 + 0.08, cap: char(T(0.52 + 0.2 * roll(sd + 4, i)), k), foot: char(LEG, k),
          n: q.near ? 8 : 5 }); };
    if (fire < 1) for (let i = 0; i < n; i++) one(i, n, RING, 11, 1, fire, 1 - fire); else { const o = { ...T(0.04), id: m.id() };
      for (let i = 0; i < 18; i++) { const A = i / 18 * TAU, x = Math.sin(A) * RING, z = Math.cos(A) * RING; m.push().move(x, q.ground(x, z), z); m.lathe([[0.42, -0.2], [0.3, 0.7 + 0.5 * roll(2, i)]], 4, { ...o, cap: 'u' }); m.pop(); } }
    if (up > 0) for (let i = 0; i < 24; i++) one(i, 24, WIDER, 31, 0.3 + 0.62 * up, 0, q.ash ? 1 : 0);
    if (q.near && fire < 0.4) hyphae(m, q, wave); else if (q.ash && q.near && q.age > 34.5) hyphae(m, q, wave, smooth((q.age - 34.5) / 7));
  },
};

// ── l54 ── ржавое колесо лежит на ступице. Крутанёшь — идёт легко, как смазанное: полный оборот и ещё чуть-чуть. Под ободом — вытертая дорожка, на ободе перегнута бумажка
const RIM = 13, SPIN = 3.6;
const l54 = {
  r: 13, eye: [0, 3, 0], reach: 66, hit: 'iron', soft: 2.6, lv: 0.03, before: 1.1, rest: SPIN + 0.4, onOpen({ mem }) { mem.from = mem.at ?? 0; mem.to = mem.from + 1.12; }, tag: q => tagAt(q, 13.1, 2.6, 0), tagAsh: q => tagAt(q, 13.1, 2.6, 0), feet: [[0, 0, 11]],
  build(m, q) {
    const M = q.mem || {}, turns = q.open < 0 ? M.to ?? 0 : mix(M.from ?? 0, M.to ?? 1.12, 1 - (1 - smooth(Math.min(1, q.open / SPIN))) ** 2), a = TAU * turns, o = { ...RUST }, N = 24; if (q.near) M.at = turns;
      { const d = EARTH(0.2, { id: 0 }), P = (k, r) => { const A = k / N * TAU, x = Math.sin(A) * r, z = Math.cos(A) * r; return [x, q.ground(x, z) + 0.1, z]; };
      for (let k = 0; k < N; k++) m.quad(P(k, RIM - 1.5), P(k, RIM + 0.3), P(k + 1, RIM + 0.3), P(k + 1, RIM - 1.5), d); }
    m.push().move(0, 3, 0).rotX(0.06).rotZ(0.05).rotY(a);
    const id = m.id(), R = (k, r, y) => [Math.sin(k / N * TAU) * r, y, Math.cos(k / N * TAU) * r]; for (let k = 0; k < N;
      k++) for (const [A, B] of [[[RIM, -0.7], [RIM, 0.7]], [[RIM, 0.7], [RIM - 1.2, 0.7]], [[RIM - 1.2, 0.7], [RIM - 1.2, -0.7]], [[RIM - 1.2, -0.7], [RIM, -0.7]]]) m.quad(R(k, ...A), R(k + 1, ...A), R(k + 1, ...B), R(k, ...B), { ...o, id });
    for (let k = 0; k < 10; k++) { const A = k / 10 * TAU + 0.16; m.tube([[Math.sin(A) * 1.3, 0.2, Math.cos(A) * 1.3], [Math.sin(A) * (RIM - 1), 0, Math.cos(A) * (RIM - 1)]], 0.24, 4, { ...o, id: m.id() }); }
    m.lathe([[1.9, -1.5], [2, 1.1], [1.2, 1.3], [0, 1.35]], 12, { ...IRON, id: m.id() });
    // бумажка: сверху обода, края свесились внутрь и наружу
    { const L = [[RIM - 1.9, -0.3], [RIM - 1.28, 0.82], [RIM + 0.1, 0.82], [RIM + 0.5, 0.1], [RIM + 0.62, -1.2]], p = { ...PAPER, id: m.id() }, W = 2.2, at0 = (x, v) => { const i = Math.min(3, Math.floor(v * 4)), t = v * 4 - i, [z0, y0] = L[i], [z1, y1] = L[i + 1];
        return [x + 0.12 * (v - 0.5), mix(y0, y1, t), mix(z0, z1, t)]; }; for (let i = 0; i < 4; i++) m.quad(at0(-W, (i + 1) / 4), at0(W, (i + 1) / 4), at0(W, i / 4), at0(-W, i / 4), p); const k = { ...INK, id: m.id() };
      for (const [v, l] of [[0.3, 1.7], [0.42, 1.7], [0.6, 1.7], [0.72, 1.7], [0.84, 0.4]]) { const A = at0(-1.7, v), B = at0(l, v), C2 = at0(l, v + 0.05), D = at0(-1.7, v + 0.05); m.quad(...[D, C2, B, A].map(([x, y, z]) => [x, y + 0.07, z + (v > 0.5 ? 0.07 : 0)]), k); } } m.pop();
    m.lathe([[2.6, -1], [2.2, 1.2], [1.6, 1.7]], 9, { ...soot(T(0.24), q), id: m.id() });
  },
};

// ── l59 ── тележное колесо вкопано стоймя. Спицы по четвертям: целые, обломаны до трёх четвертей, до половины, до четверти. Каждый поворот — следующая четверть вниз. Страница, сложенная вчетверо, зажата целыми
const CART = { R: 10.4, y: 7.2, yaw: -0.36 }, QUARTERS = [1, 0.74, 0.5, 0.24], ROLL = 1;
const rolled = q => { const M = q.mem || {}, to = M.to ?? (q.open >= 0 ? 1 : 0), from = M.from ?? 0; if (q.open < 0) return to; const u = cl(q.open / ROLL), late = cl((q.open - 0.6) / 0.8); return mix(from, to, smooth(u)) + 0.05 * Math.sin(late * TAU) * (1 - late); };
const FOLD = { w: 4.7, h: 5.2, r: 5.7 };
const l59 = {
  r: 10, eye: q => (q.ash ? [1, 2.4, 3] : [0, 6, 0]), reach: 66, hit: 'beam', soft: 1.6, lv: 0.07, before: 1.05, onOpen({ mem }) { mem.from = mem.at ?? 0; mem.to = Math.round(mem.to ?? 0) + 1; }, feet: [[-6.6, -2.6, 1.6], [-3.6, -1.4, 1.7], [-0.6, -0.2, 1.7], [2.4, 0.9, 1.7], [5.4, 2, 1.7]],
    tag: q => tagAt(q, -7.6, 5, 0), tagAsh: q => tagAt(q, -5.2, 5),
  paper: { look: { w: FOLD.w, h: FOLD.h, nx: 6, ny: 1, z: (x, y) => 0.62 - 0.95 * (x / 2.35) ** 2 }, words: { size: 0.42, lead: 0.62, top: 2, left: -0.9, right: 2.1, bottom: -2.2, up: 0.06 }, ash: q => stir(q, lie(q, 3, 6, -0.3, 0.18), FOLD.w, FOLD.h),
    held: q => { const a = -rolled(q) * TAU / 4, v = turned([Math.sin(a) * FOLD.r, -Math.cos(a) * FOLD.r, 0], CART.yaw); return { p: [v[0], CART.y + v[1], v[2]], yaw: CART.yaw, pitch: 0, roll: a + 0.05 }; },
    // вчетверо: за верхней четвертью — остальные три; на полях карандашом «да» — по пунктам
    draw(m, on, q) { const z = (x, y) => 0.62 - 0.95 * (x / 2.35) ** 2; for (let i = 1; i < 4; i++) { m.push().move(0.09 * i, -0.1 * i, -0.13 * i); sheet(m, { w: FOLD.w, h: FOLD.h, nx: 6, ny: 1, z }); m.pop(); }
      if (q.near) for (const [k, y] of [1.35, 0.05, -1.35].entries()) letters(m, on, 'да', { x: -2.1, y, h: 1, w: 0.12, left: true, gap: 0.16, hand: 0.14, seed: k + 3, up: 0.07 }); else for (const y of [1.6, 0.35, -1]) patch(m, on, -2, y - 0.15, -1.2, y + 0.2, INK, 0.07); } },
  build(m, q) {
    const k = eaten(q), n = rolled(q), N = q.near ? 32 : 16, R = CART.R, iron = soot(T(0.24), q); if (q.mem && q.near) q.mem.at = n;
    // земля привалена к ободу
    { const o = { ...EARTH(0.34), id: m.id() }; for (const [x, z, r] of [[-6.6, 4, 2.2], [6.4, -0.4, 2], [5.4, 3.6, 1.6], [-6.8, -1.4, 1.6]]) { m.push().move(x, q.ground(x, z), z).rotY(x); m.lathe([[r, -0.3], [r * 0.6, 0.6], [0, 0.9]], 8, { ...o, smooth: true, sz: 0.7 }); m.pop(); } }
    const down = fallen(q); m.push().move(0, CART.y - 1.6 * down, 0).rotY(CART.yaw).rotX(-0.2 * down).rotZ(-n * TAU / 4);
      const P = (i, r, z) => [Math.sin(i / N * TAU) * r, Math.cos(i / N * TAU) * r, z], band = (r0, r1, w, o, inner) => { for (let i = 0; i < N; i++) { const c = o(i); m.quad(P(i, r0, w), P(i, r1, w), P(i + 1, r1, w), P(i + 1, r0, w), c);
        m.quad(P(i + 1, r0, -w), P(i + 1, r1, -w), P(i, r1, -w), P(i, r0, -w), c); m.quad(P(i, r1, w), P(i, r1, -w), P(i + 1, r1, -w), P(i + 1, r1, w), c); m.quad(P(i + 1, r0, w), P(i + 1, r0, -w), P(i, r0, -w), P(i, r0, w), inner(i)); } };
    { const o = { ...iron, id: m.id() }; band(R - 0.32, R, 0.62, () => o, () => o); }
    if (k < 1) { const ids = Array.from({ length: 8 }, () => m.id()), w = 1.15 * (1 - 0.6 * k), of = i => ({ ...char(T(0.52), k), id: ids[Math.floor(i / N * 8)] }); band(R - 0.32 - w, R - 0.32, 0.5, of, i => ({ ...of(i), tone: of(i).tone * 0.7 }));
      for (let i = 0; i < 12; i++) { const f = QUARTERS[Math.floor(((i + 1) % 12) / 3)], A = Math.PI - (i % 12) * TAU / 12, L = 1.3 + (R - 1.4 - 1.3) * f * (f < 1 ? 0.9 + 0.2 * roll(4, i) : 1), o = { ...char(T(0.6), k), id: m.id() }; m.push().rotZ(-A);
        if (q.near) m.taper(-0.36, -0.28, 0.36, 0.28, 1.1, -0.3, -0.24, 0.3, 0.24, L, { ...o, skip: 'du' }); else m.quad([-0.36, 1.1, 0.2], [0.36, 1.1, 0.2], [0.3, L, 0.2], [-0.3, L, 0.2], o);
        if (f < 1 && q.near) { const t = { ...char(T(0.95), k), id: m.id() }, a = 0.5 + roll(5, i), b = 0.3 + 0.9 * roll(6, i); m.tri([-0.3, L, 0.24], [0.05, L, 0.24], [-0.2, L + a, 0.05], t); m.tri([0, L, 0.24], [0.3, L, 0.24], [0.22, L + b, -0.05], t);
          m.tri([0.3, L, -0.24], [-0.3, L, -0.24], [0, L + a * 0.6, 0], t); } m.pop(); } }
    m.pop();
    // ступица на месте, пока есть спицы; сгорели — лежит в круге
    m.push().move(-1.6 * down, mix(CART.y, q.ground(-1.6, 3) + 1.1, down), 3 * down).rotY(mix(CART.yaw, 0.9, down)).rotX(Math.PI / 2);
      m.lathe([[0.85, -2.3], [1.25, -1.9], [1.6, -0.6], [1.6, 0.6], [1.25, 1.9], [0.85, 2.3]], q.near ? 14 : 8, { ...char(T(0.42), k), smooth: true, cap: 'ud', id: m.id() }); for (const y of [-1.7, 1.3]) m.lathe([[1.42, y], [1.42, y + 0.4]], q.near ? 14 : 8, { ...iron, smooth: true, id: m.id() });
      m.lathe([[0.5, 2.3], [0.5, 2.8]], 8, { ...iron, cap: 'u', id: m.id() }); m.pop();
    if (q.ash) { m.push().move(1.6, q.ground(1.6, 1), 1); cinders(m, 5, 9); m.pop(); }
  },
};

// ── l64 ── полоса голой земли вдоль вагона и листок, на который колесо уже наехало краем. Трава подошла к полосе и дальше не идёт. После огня вагон сдвинулся — отдал: лист лежит там же, на нём след обода
const UNDER = spot('l64', 13717, 11512.6), RAILS = spot('l64', 13717.6, 11509.4), AWAY = Math.hypot(...UNDER);
// полоса и трава — от колеса, а не от места записки: место подвинут, а трава у вагона останется где была. VERGE — середина полосы и её край от вагона
const VERGE = [RAILS[0] - 3.6, RAILS[1] + 11.2], TUFT = Array.from({ length: 64 }, (_, i) => [VERGE[0] + (roll(i, 1) - 0.5) * 66, VERGE[1] + 1 + 27 * roll(i, 2) ** 2.6, 2.2 + 2.6 * roll(i, 3)]).filter(([x, z]) => Math.abs(x - UNDER[0] - 0.8) > 4.2 + 0.12 * (z - VERGE[1] - 0.4));
const l64 = {
  r: 7, from: 26 - AWAY, eye: [UNDER[0], 0.6, UNDER[1]], reach: 56 + AWAY * 0.35, hit: 'iron', soft: 1.1, lv: 0.05, before: 0.9, tag: q => tagAt(q, UNDER[0] + 5, UNDER[1] + 2.6, 0), tagAsh: q => tagAt(q, UNDER[0] + 5, UNDER[1] + 2.6, 0),
  paper: { look: { w: 5.4, h: 7.4, curl: 0.12 }, words: { size: 0.46, lead: 0.74, top: 1.5, left: -2.2, right: 2.2 }, held: q => lie(q, ...UNDER, 0.1, 0.24),
    ash: q => stir(q, lie(q, ...UNDER, 0.1, 0.24), 5.4, 7.4),
    draw(m, on, q) { if (!q.state && !q.ash) return; const o = { ...INK, id: m.id() }, P = []; for (let k = 0; k <= 8; k++) { const u = k / 8 * 2 - 1; P.push([u * 2.6, 2.1 + 0.9 * u * u]); } stroke(m, on, P, 0.34, o, 0.06); stroke(m, on, P.map(([x, y]) => [x, y + 0.6]), 0.1, o, 0.06); } },
  build(m, q) {
    const k = eaten(q), a = { ...T(0.24), id: m.id() }, b = { ...T(0.5), id: m.id() }, fl = kick(q, 0, 0.95);
    { const o = { ...EARTH(0.5), id: 0 }, n = 14, W = u => Math.min(1, (1 - Math.abs(u) / 33) * 3.4) ** 0.6, P = (u, j) => { const x = VERGE[0] + u, z = j ? mix(RAILS[1] + 1, VERGE[1] + 0.7 * Math.sin((u + 2) * 0.4), W(u)) : RAILS[1] + 1; return [x, q.ground(x, z) + 0.07, z]; };
      for (let i = 0; i < n; i++) { const u0 = mix(-32.8, 32.8, i / n), u1 = mix(-32.8, 32.8, (i + 1) / n); m.quad(P(u0, 1), P(u1, 1), P(u1, 0), P(u0, 0), o); } }
    TUFT.forEach(([x, z, h], i) => { if (!q.near && i % 2) return; const y = q.ground(x, z), n = q.near ? 5 : 3, d = Math.hypot(x - RAILS[0], z - RAILS[1]), back = fl * 0.9 * Math.exp(-(d - 9) / 16), wv = sway(q, 0.12, 1, x * 0.2);
        if (k >= 1) { if (i % 2) return; m.push().move(x, y, z); m.lathe([[0.5, -0.1], [0.2, 0.5]], 4, { ...T(0.04), id: a.id }); m.pop(); return; }
      for (let j = 0; j < n; j++) { const A = j / n * TAU + i, H = h * (0.6 + 0.5 * roll(i, j + 5)) * (1 - 0.85 * k), px = x + Math.sin(A) * 0.5, pz = z + Math.cos(A) * 0.4, lx = Math.sin(A) * H * 0.34 + wv * H * 0.5 + back * H * (x - RAILS[0]) / d,
        lz = Math.cos(A) * H * 0.2 + back * H * (z - RAILS[1]) / d, w = 0.2, o = char(j & 1 ? b : a, k); m.quad([px - w, y - 0.3, pz], [px + w, y - 0.3, pz], [px + lx * 0.4 + w * 0.8, y + H * 0.6, pz + lz * 0.4], [px + lx * 0.4 - w * 0.8, y + H * 0.6, pz + lz * 0.4], o);
        m.tri([px + lx * 0.4 - w * 0.8, y + H * 0.6, pz + lz * 0.4], [px + lx * 0.4 + w * 0.8, y + H * 0.6, pz + lz * 0.4], [px + lx, y + H * (1 - 0.35 * back), pz + lz], o); } });
  },
};

// ── l67 ── чашка Петри на свинцовом кубике, сзади подпёрта бруском — лицом к подошедшему: чёрный гриб кольцами, и растёт он в одну сторону — от солнца. Нити перевалили через край и ушли по земле туда же, причёсанные. Этикетка зажата под чашкой
const LEAD = 6.6, TURN = -0.3, TIP = 0.44, SHADE = 2.1 - TURN;                                                       // SHADE — куда от солнца, в осях кубика; в осях вещи — вправо и назад
const l67 = {
  r: 7, eye: [0.4, 7, 0.6], hit: 'glass', soft: 1.6, lv: 0.05, before: 1, feet: [[0, 0, 4.4]], tag: q => tagAt(q, 4.6, 2.8), tagAsh: q => tagAt(q, 4.6, 2.8),
  build(m, q) {
    const s = 3.9, H = LEAD, o = soot(T(0.3), q, 0.6), g = kick(q, 0, 1.9) ** 0.8; m.push().rotY(TURN); m.taper(-s, -s, s, s, -1.6, -s + 0.1, -s + 0.1, s - 0.1, s - 0.1, H - 0.4, { ...o, skip: 'd' });
      m.taper(-s + 0.1, -s + 0.1, s - 0.1, s - 0.1, H - 0.4, -s + 0.5, -s + 0.5, s - 0.5, s - 0.5, H, { ...soot(T(0.44), q, 0.6), skip: 'd' }); m.box(-2.4, H - 0.1, -3.3, 2.4, H + 2.1, -1.9, { ...soot(T(0.36), q, 0.6), skip: 'd' });
    // свинец мягкий: углы смяты, по граням — следы щипцов
    if (q.near) { const d = { ...T(0.5), id: m.id() }; for (const [x, y, l, a] of [[-3, 1.4, 0.8, 0.5], [2.7, 3.7, 0.7, -0.6], [2.9, 1.1, 0.9, 0.3], [-3.1, 4.4, 0.6, -0.4]]) { const c = Math.cos(a) * l / 2, t = Math.sin(a) * l / 2, z = s + 0.04 - 0.1 * (y / H);
        m.quad([x - c, y - t - 0.06, z], [x + c, y + t - 0.06, z], [x + c, y + t + 0.08, z], [x - c, y - t + 0.08, z], d); } }
    // бумага: край под чашкой, остальное свесилось с грани
    { const W = 4.8, L = 6.8, bend = 2.4, z1 = s + 0.12, F = (x, y) => { const d = L / 2 - y; return d < bend ? [[x, H + 0.07, z1 - 0.35 - (bend - d)],
          [0, 1, 0]] : [[x, H - 0.1 - (d - bend) * 0.985, z1 - 0.05 + 0.03 * (d - bend) + 0.05 * Math.sin((d - bend) * 1.3 + (q.near && !q.calm ? q.t * 1.1 : 0)) * (d - bend) * 0.4], [0, 0.03, 1]]; }, on = skin(m, W, L, 2, 10, F), a = { ...INK, id: m.id() };
      patch(m, on, -1.9, 0.4, 0.6, 0.62, a, 0.08); stroke(m, on, [[-1.9, 0.02], [1.9, 0.02]], 0.08, a, 0.08); write(m, on, { text: q.text, ink: 'print', near: q.near, size: 0.32, lead: 0.5, top: -0.4, left: -1.9, right: 1.9, bottom: -3, up: 0.08 }); }
    const n = q.near ? 32 : 14, R = 3.5, y = H + 0.16, E = R * 0.9, ct = Math.cos(TIP), st = Math.sin(TIP), tilt = (x, v, z) => [x, H + (v - H) * ct - (z - E) * st, E + (v - H) * st + (z - E) * ct];
    m.push().move(0, H, E).rotX(TIP).move(0, -H, -E); m.lathe([[R + 0.12, H], [R + 0.12, H + 1]], n, { ...T(0.86), smooth: true, id: m.id() }); m.poly(m.ring(n, y + 0.28, R), { ...PAPER, id: m.id() });
    // кольца — как годовые: к солнцу тесно, от солнца широко, полумесяцами; край в лопастях, от солнца — в нитях. Середина светлая: чтобы не глаз
    { const ux = Math.sin(SHADE), uz = Math.cos(SHADE), cx = -ux * 1.7, cz = -uz * 1.7, ring = (sun, far, lift, o2, wild) => { const P = [];
        for (let k = 0; k < n; k++) { const A = k / n * TAU, c = ((1 + Math.cos(A - SHADE)) / 2) ** 1.35, rr = (sun + (far * (1 + 0.16 * g) - sun) * c) * (1 + wild * (0.6 * Math.sin(5 * A + far) + 0.5 * Math.sin(8 * A + 2.1) + 0.3 * Math.sin(k * 2.7))); P.push([Math.sin(A) * rr + cx, y + 0.3 + lift, Math.cos(A) * rr + cz]); }
        m.poly(P, o2); return P; };
      const outer = ring(1.02, 3.95, 0.01, { ...INK, id: m.id() }, 0.07); [[0.88, 3.35, PAPER], [0.74, 2.75, INK], [0.6, 2.12, PAPER], [0.46, 1.5, INK], [0.3, 0.86, PAPER]].forEach(([a, b, o2], k) => ring(a, b, 0.03 + 0.02 * k, { ...o2, id: m.id() }, 0.06 - 0.008 * k));
      if (q.near) { const h = { ...INK, id: m.id() }; outer.forEach(([x, yy, z], k) => { const A = k / n * TAU, c = Math.cos(A - SHADE); if (c < 0.1) return;
            for (const d of [0, 0.5]) { const B = A + d * TAU / n, sx = Math.sin(B), cz2 = Math.cos(B), q2 = outer[(k + (d ? 1 : 0)) % n], X = d ? (x + q2[0]) / 2 : x, Z = d ? (z + q2[2]) / 2 : z, l = Math.min((0.3 + 1.1 * c * (0.4 + 0.7 * roll(k, d * 2))) * (1 + 0.5 * g), R - 0.1 - Math.hypot(X, Z)); if (l < 0.1) continue;
            m.tri([X - cz2 * 0.08, yy, Z + sx * 0.08], [X + cz2 * 0.08, yy, Z - sx * 0.08], [X + sx * l, yy, Z + cz2 * l], h); } }); } }
    // крышка: ободок и блик на стекле
    m.lathe([[R + 0.42, H + 0.62], [R + 0.42, H + 1.2], [R + 0.16, H + 1.22]], n, { ...T(0.92), smooth: true, id: m.id() });
      { const w = { ...PAPER, id: m.id() }, Y = H + 1.24; for (const [x, l, d] of [[-2.3, 1.5, 0.26], [-1.75, 1, 0.12]]) m.quad([x - d, Y, l * 0.5 - 0.9], [x + d, Y, l * 0.5 - 1.3], [x + d + l * 0.4, Y, -l * 0.6 - 1.5], [x - d + l * 0.4, Y, -l * 0.6 - 1.1], w); } m.pop();
    // нити: через край чашки, по боку кубика и дальше по земле — все в одну сторону; на E ползут дальше
    { const N = q.near ? 9 : 4, a = { ...INK, id: m.id() }, b = { tone: 0.01, code: C.GROUND, emis: 0.002, id: m.id() }, ux = Math.sin(SHADE), uz = Math.cos(SHADE), c0 = Math.cos(TURN), s0 = Math.sin(TURN), G = (x, z) => [x, q.ground(x * c0 + z * s0, z * c0 - x * s0) + 0.13, z];
      const vein = (x, z, ang, L, w, wob, K) => { const P = []; for (let k = 0; k <= K; k++) { const t = k / K, e = wob * Math.sin(t * 6 + x * 2 + z) * t, dx = Math.sin(ang), dz = Math.cos(ang); P.push([x + dx * L * t + dz * e, z + dz * L * t - dx * e]); }
        for (let k = 0; k < K; k++) { const [x0, z0] = P[k], [x1, z1] = P[k + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, w0 = w * (1 - 0.85 * k / K), w1 = w * (1 - 0.85 * (k + 1) / K); m.quad(G(x0 + nx * w0, z0 + nz * w0), G(x0 - nx * w0, z0 - nz * w0), G(x1 - nx * w1, z1 - nz * w1), G(x1 + nx * w1, z1 + nz * w1), b); } return P; };
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, A = mix(1.0, 2.55, u) + 0.16 * (roll(i, 3) - 0.5), sA = Math.sin(A), cA = Math.cos(A), z = cl(cA * 3.7, -3.4, 2.4), fat = [0.2, 0.09, 0.14, 0.08, 0.18, 0.1, 0.16, 0.07, 0.13][i], X = s + 0.12, from = 2.2 + 0.9 * roll(i, 4);
        m.tube([tilt(sA * from, y + 0.36, cA * from), tilt(sA * 3.5, y + 0.6, cA * 3.5), tilt(sA * 3.86, H + 1.36, cA * 3.86), tilt(sA * 4.05, H + 0.7, cA * 4.05), [X, H - 0.5, z - 0.1], [X + 0.05, H * 0.45, z - 0.35 + 0.3 * Math.sin(i * 2.1)], [X + 0.25, G(X + 0.25, z - 0.6)[1], z - 0.6]], t => fat * (1.1 - 0.3 * t), 3, a);
        const L = (7 + 7 * roll(i, 5)) * (1 + 0.35 * g), P = vein(X + 0.2, z - 0.6, SHADE - 0.24 + 0.4 * u, L, fat * 1.5, 0.9, q.near ? 7 : 3); if (q.near) for (const [k, sg] of [[2, 1], [3, -1], [5, 1]]) if (roll(i, k) < 0.75) vein(...P[k], SHADE + sg * (0.35 + 0.3 * roll(i, k + 9)), L * (0.24 + 0.16 * roll(i, k + 4)), fat * 0.9, 0.3, 3); } }
    m.pop();
  },
};

// ── l92 ── пень оливы в три обхвата, спилен; от него живой побег, и он прошёл сквозь листок дневника. Край листка обуглен — давно. Без шутки: побег качнёт лист, и всё
const STUMP = { h: 6.4, z: -1.6 }, girth = (A, y) => (7.5 + 1.9 * Math.exp(-(Math.max(y, -1.5) + 1) / 1.5)) * (1 + 0.11 * Math.sin(3 * A + 0.5 + 0.22 * y) + 0.07 * Math.sin(5 * A - 0.3 * y + 1.1) + 0.04 * Math.sin(9 * A + 0.4 * y));
const OLIVE = T(0.62);
// верёвка бирки зажата в трещине спила: у подножия её не видно, земля там уходит вниз
const SPLIT = 0.55, NOTCH = f => { const r = girth(SPLIT, STUMP.h) * 0.97 * f; return [Math.sin(SPLIT) * r, STUMP.h, STUMP.z + Math.cos(SPLIT) * r]; }, HANG = { p: plus(NOTCH(1.03), [0, -0.05, 0]), yaw: SPLIT, string: 0.5 };
const l92 = {
  r: 9, eye: [-1.4, 7.6, 3], reach: 66, hit: 'string', soft: 3, lv: 0.012, before: 0.6, feet: [[0, STUMP.z, 7.8]], tag: HANG, tagAsh: HANG,
  build(m, q) {
    const n = q.near ? 30 : 14, J = q.near ? [-4.4, -1.6, -0.4, 1, 2.6, 4.4, 5.8, STUMP.h] : [-4.4, 0, 2.6, STUMP.h], bark = soot(T(0.4), q, 0.4), at0 = (A, y, f = 1) => { const r = girth(A, y) * f * (y > 5.9 ? 0.97 : 1); return [Math.sin(A) * r, y, Math.cos(A) * r]; }; m.push().move(0, 0, STUMP.z);
    m.loft(J.map(y => Array.from({ length: n }, (_, k) => at0(k / n * TAU, y))), { ...bark, id: m.id(), hatch: 'along' });
    { const cut = soot(T(0.8), q, 0.32), c = [-0.9, STUMP.h, 0.8], id = m.id(), P = Array.from({ length: n }, (_, k) => at0(k / n * TAU, STUMP.h)); for (let k = 0; k < n; k++) m.tri(c, P[k], P[(k + 1) % n], { ...cut, id });
      const o = { ...(eaten(q) > 0.45 ? T(0.62) : INK), id: m.id() }, on = (x, z, up = 0) => [x, STUMP.h + 0.04 + up, -z];
      // кольца: сердцевина сбилась к одной стороне
      for (const f of q.near ? [0.88, 0.76, 0.65, 0.53, 0.42, 0.31, 0.2, 0.09] : [0.7, 0.35]) { const L = []; for (let k = 0; k <= n; k++) { const p = P[k % n]; L.push([c[0] + (p[0] - c[0]) * f, -(c[2] + (p[2] - c[2]) * f)]); } stroke(m, on, L, 0.09, o); }
        if (q.near) for (const [A, a, b] of [[SPLIT, 0.12, 0.98], [3.6, 0.1, 0.7], [5.1, 0.35, 0.98]]) { const p = at0(A, STUMP.h), d = [p[0] - c[0], p[2] - c[2]], l = Math.hypot(...d), w = 0.2;
        m.tri([c[0] + d[0] * a, STUMP.h + 0.06, c[2] + d[1] * a], [c[0] + d[0] * b - d[1] / l * w, STUMP.h + 0.06, c[2] + d[1] * b + d[0] / l * w], [c[0] + d[0] * b + d[1] / l * w, STUMP.h + 0.06, c[2] + d[1] * b - d[0] / l * w], o); } }
    if (q.got && q.near) m.tube([plus(NOTCH(0.8), [0, 0.05, 1.6]), plus(NOTCH(1), [0, 0.1, 1.6]), plus(HANG.p, [0, 0, 1.6])], 0.055, 3, { ...PAPER, id: m.id() });
    // дупло: такие стволы внутри пусты
    { const A0 = 0.62, L = [[-0.24, 0.6], [-0.3, 2], [-0.2, 3.6], [0, 4.4], [0.16, 3.4], [0.22, 1.8], [0.12, 0.4]]; m.poly(L.map(([d, y]) => at0(A0 + d, y, 1.012)), { ...INK, id: m.id() }); } m.pop();
    const s = sway(q, 0.05, 1) + 0.2 * kick(q, 0, 0.9), B = [-4.2, 5.6, 4.4], S = [[0, -1.4, -0.7], [-0.5, 1.4, 0.5], [-0.3, 4.4, 1.2], [0.4, 7.4, 1.3], [0.9, 10.6, 0.8]].map((p, i) => plus(plus(B, p), [s * 5 * (i / 4) ** 2, 0, s * 1.2 * (i / 4) ** 2]));
    m.tube(S, u => 0.36 - 0.22 * u, 5, { ...T(0.7), id: m.id() });
    // листья оливы: узкие, парами, верх темнее, испод серебряный
    const along = u => { const t = cl(u) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(t)); return S[i].map((v, j) => mix(v, S[i + 1][j], t - i)); },
      leaf = (p, A, l, up) => { const d = [Math.sin(A) * Math.cos(up), Math.sin(up), Math.cos(A) * Math.cos(up)], w = 0.17 * l, sx = Math.cos(A) * w, sz = -Math.sin(A) * w, a = p.map((v, i) => v + d[i] * l * 0.3), b = p.map((v, i) => v + d[i] * l * 0.72), t = p.map((v, i) => v + d[i] * l),
      id = m.id(), o = { ...OLIVE, id }, i2 = { ...PAPER, id: m.id() }; m.poly([p, [a[0] + sx, a[1], a[2] + sz], [b[0] + sx * 0.8, b[1], b[2] + sz * 0.8], t], o); m.poly([p, t, [b[0] - sx * 0.8, b[1], b[2] - sz * 0.8], [a[0] - sx, a[1], a[2] - sz]], i2); };
    for (let i = 0; i < (q.near ? 6 : 3); i++) { const u = i ? (q.near ? 0.62 + i * 0.07 : 0.56 + i * 0.18) : 0.1, p = along(u); for (const b of [0, Math.PI]) leaf(p, 1.35 + i * 0.75 + b, 3.1 - 1.3 * u, 0.55 + 0.3 * u); } leaf(along(1), 0.9, 1.9, 1.35);
    // листок: дырка от побега; низ и угол съел давний огонь — по краю чёрная кайма
    { const hole = along(0.5), pitch = -0.46 + s * 0.6, yaw = 0.08 + s * 0.5, off = turned([0.1, 1.7, 0], yaw, pitch, 0.06); m.push(); at(m, { p: hole.map((v, i) => v - off[i]), yaw, pitch, roll: 0.06 });
      const W = 5.8, H = 7.6, N = q.near ? 14 : 7, id = m.id(), Z = (x, y) => 0.32 * ((2 * x / W) ** 2 * 0.6 + (2 * y / H) ** 2 * 0.4), on = (x, y, up = 0.05) => [x, y, Z(x, y) + up], eat = i => -H / 2 + 0.3 + 0.5 * roll(3, i) + 3 * (i / N) ** 3 + 0.5 * Math.sin(i * 1.3),
      X = i => -W / 2 + W * i / N, a = { ...INK, id: m.id() };
      for (let i = 0; i < N; i++) { const y0 = eat(i), y1 = eat(i + 1), c = 0.34 + 0.22 * roll(6, i), d = 0.34 + 0.22 * roll(6, i + 1); let A = [on(X(i), H / 2, 0), on(X(i + 1), H / 2, 0)];
        for (const t of [0.66, 0.33, 0]) { const B0 = [on(X(i), mix(y0 + c, H / 2, t), 0), on(X(i + 1), mix(y1 + d, H / 2, t), 0)]; m.quad(B0[0], B0[1], A[1], A[0], { ...PAPER, id }); A = B0; } m.quad(on(X(i), y0, 0), on(X(i + 1), y1, 0), A[1], A[0], a); }
      on.w = W; on.h = H; write(m, on, { text: q.text, ink: 'hand', near: q.near, size: 0.52, lead: 0.78, top: 0.75, left: -2.4, right: 2.3, bottom: -1.6, seed: 5, up: 0.06 }); stroke(m, on, [[-2.4, 3.1], [-1.1, 3.16]], 0.11, a, 0.06);
        m.poly([[-0.26, 1.55], [0.2, 1.4], [0.45, 1.7], [0.15, 2.1], [-0.2, 1.95]].map(([x, y]) => on(x, y, 0.06)), a); m.pop(); }
  },
};

// ── eg_Л6 ── оленьи рога из пятна мерзлоты, справка наколота на отросток. Земля вокруг чуть дышит паром. Взялись — из трещины вышел вздох
const HORN = [[0.9, 0.2, -0.4], [2.5, 2.6, -2], [4.7, 6, -3.1], [6.6, 9.8, -2.7], [7.1, 13.2, -0.9], [6, 16, 1.2], [4.6, 17.4, 2.8]],
  TINES = [[[[1, 0.6, -0.2], [1.5, 2.3, 1.6], [1.3, 4.4, 3.3]], 0.36], [[[2.8, 3, -2.1], [3.7, 4.6, -0.2], [3.7, 7, 1.3]], 0.34], [[[6.6, 9.9, -2.7], [8, 11.3, -3.8], [8.8, 13.6, -4]], 0.3], [[[7.1, 13.2, -0.9], [8.7, 15.2, -0.7], [9.2, 17.4, 0.2]], 0.28],
  [[[6.4, 15.3, 0.7], [7.4, 17.6, 1.9], [7.2, 19.4, 3]], 0.24]];
const eg_Л6 = {
  r: 10, eye: [2.4, 6, 1], reach: 66, hit: 'glass', soft: 5, lv: 0.03, before: 1, feet: [[0.4, -0.6, 4]], tag: q => tagAt(q, -5.4, 8.8), tagAsh: q => tagAt(q, -5.4, 8.8),
  build(m, q) {
    const n = q.near ? 30 : 16, thaw = eaten(q), R = a => 9.8 + 1.1 * Math.sin(a * 3 + 0.4) + 0.6 * Math.sin(a * 5) + 0.3 * Math.sin(a * 9 + 2), bone = soot(T(0.86), q, 0.5), y = (x, z) => q.ground(x, z);
    spill(m, q, 0.4, 0.6, a => R(a) + 1.7 + 0.5 * Math.sin(a * 4), j => EARTH(j > 2 ? 0.24 : 0.16, { id: 0 }), { n, up: 0.06, rings: [0, 0.3, 0.6, 0.9, 1] });
    if (thaw < 1) spill(m, q, 0.4, 0.6, a => R(a) * (1 - 0.45 * thaw ** 2), EARTH(mix(0.56, 0.2, thaw), { id: m.id() }), { n, up: 0.34, rings: [0, 0.25, 0.5, 0.75, 1] });
      else spill(m, q, 0.4, 0.6, a => R(a) * 0.62, { ...POOL, id: m.id() }, { n, y: Math.max(...[0, 1.6, 3.1, 4.7].map(a => y(Math.sin(a) * 6, Math.cos(a) * 6))), up: 0.02 });
    // трещины многоугольниками: так трескается мёрзлая земля
    const on = (x, z, up = 0) => [x, y(x, -z) + 0.4 + up, -z], crack = { ...INK, id: m.id() }; if (thaw < 0.3) { const V = Array.from({ length: 7 }, (_, i) => { const A = i / 7 * TAU + 0.3, r = 4.4 + 1.4 * roll(6, i); return [Math.sin(A) * r, Math.cos(A) * r]; });
      for (let i = 0; i < 7; i++) { const A = V[i], B = V[(i + 1) % 7], M = [(A[0] + B[0]) / 2 + 0.5 * (roll(9, i) - 0.5), (A[1] + B[1]) / 2 + 0.5 * (roll(10, i) - 0.5)], l = Math.hypot(...A); stroke(m, on, [A, M, B], 0.26, crack);
        stroke(m, on, [A, [A[0] / l * 7.2 + 0.4, A[1] / l * 7.2], [A[0] / l * 8.9, A[1] / l * 8.7]], 0.22, crack); if (i % 2 === 0) stroke(m, on, [M, [M[0] * 0.35, M[1] * 0.35]], 0.18, crack); } }
    // темя и рога: левый — зеркалом, чуть иначе
    m.push().move(0, y(0, 0), 0); m.push().rotX(0.3); m.lathe([[1.9, -0.6], [1.7, 0.5], [0.9, 1.1], [0, 1.2]], q.near ? 9 : 6, { ...bone, smooth: true, sz: 1.3, id: m.id() }); m.pop();
    for (const s of [1, -1]) { const w = p => [p[0] * s * (s < 0 ? 0.94 : 1), p[1] * (s < 0 ? 0.95 : 1), p[2] + (s < 0 ? 0.3 : 0)], id = m.id(); m.tube(HORN.map(w), u => 0.7 * (1 - 0.7 * u), q.near ? 7 : 4, { ...bone, id });
      for (const [L, r] of TINES) m.tube(L.map(w), u => r * (1.1 - 0.8 * u), q.near ? 5 : 3, { ...bone, id }); if (q.near) m.tri(w([1.3, 4.4, 3.3]), w([1.4, 3.6, 3.8]), w([1.45, 2.6, 2.1]), { ...bone, id }); }
    // справка на среднем отростке правого рога
    { const t = [3.72, 6.1, 0.8], a = 0.1 + Math.max(0, sway(q, 0.12, 1.2)) + 0.3 * kick(q, 0.2, 1.4), off = turned([0, 2.9, 0], 0.1, -a); m.push(); at(m, { p: t.map((v, i) => v - off[i]), yaw: 0.1, pitch: -a, roll: -0.05 });
      const f = sheet(m, { w: 5.8, h: 7.6, curl: 0.24, seed: q.seed }), k = { ...INK, id: m.id() }; patch(m, f, -2.3, 2.05, 0.2, 2.25, k); patch(m, f, -1, 1.35, 1, 1.62, k); write(m, f, { text: q.text, near: q.near, size: 0.4, lead: 0.58, top: 0.85, left: -2.3, right: 2.3, bottom: -1.7 });
      // две строки для подписи: расписались на одной
      stroke(m, f, [[-2.3, -2.5], [-0.3, -2.5]], 0.08, k); stroke(m, f, [[-2.3, -3.25], [-0.3, -3.25]], 0.08, k); if (q.near) stroke(m, f, [[-2, -2.4], [-1.7, -2], [-1.5, -2.6], [-1.2, -2.1], [-0.9, -2.45], [-0.4, -2.2]], 0.1, k); stampOn(m, f, 1.2, -2.6, 1.9, 1.5, 0.16, true);
        m.poly([[-0.3, 2.6], [0.2, 2.6], [0.3, 3.1], [-0.1, 3.3], [-0.4, 3]].map(([x, z]) => f(x, z, 0.05)), k); m.pop(); m.tube([[3.66, 5.8, 0.55], [3.7, 7, 1.3]], u => 0.24 - 0.14 * u, q.near ? 5 : 3, { ...bone, id: m.id() }); }
    m.pop();
    // пар: из трещин тянет прядями; на E — выдох
    if (q.near && thaw < 1) { for (let i = 0; i < 5; i++) { const u = (q.t * (0.13 + 0.03 * roll(2, i)) + roll(3, i)) % 1, A = i * 1.35 + 0.4; wisp(m, q, [Math.sin(A) * 6.4, y(Math.sin(A) * 6.4, Math.cos(A) * 6.4) + 0.3, Math.cos(A) * 6.4], 6 + 3 * roll(4, i), 0.1, u, i); }
      if (q.open >= 0) [[-7.4, 2.6], [-4.4, 5.4], [-0.6, 6.6], [3.6, 6.4], [7.2, 3.4], [-2.6, -6], [5, -5.4]].forEach(([x, z], i) => { const u = (q.open - 0.06 * i) / (1.5 + 0.4 * roll(5, i)); if (u > 0 && u < 1) wisp(m, q, [x, y(x, z) + 0.3, z], 13 + 6 * roll(6, i), 0.14, u, i * 1.7 + 7); }); }
  },
};

// ── eg_А15 ── полосатый столб у дороги, на нём лист в одну строку; ниже оборвано ровно — по горизонту: низ листа стоит на уровне глаз, где бы ты ни стоял. Дальше листа нет, дальше местность
const MILE = 27.4, sees = q => (q.near ? cl(q.ey, 19.4, 22.6) : 21), curlUp = q => { const s = q.open; return s < 0 ? 0 : smooth(s / 0.4) * (1 - smooth((s - 0.75) / 0.5)); };
const eg_А15 = {
  r: 7, eye: [0, 21.4, 1], reach: 66, view: 150, hit: 'plank', soft: 2, lv: 0.03, before: 1.1, feet: [[0, 0, 1.3]], tag: { p: [0.2, 14.6, 1.4] }, tagAsh: { p: [0.2, 14.6, 1.4] },
  build(m, q) {
    // столб: чёрно-белая полоса идёт винтом; верх под листом — чёрный. Сгорел — весь чёрный, в трещинах
    const n = q.near ? 10 : 6, J = q.near ? 20 : 10, H = MILE + 1.4, r0 = u => 1.18 - 0.16 * u, twist = u => u * 13, up = 0.78, dark = { ...T(0.05), id: m.id() }, id = m.id(), e = eaten(q), P = (k, u) => { const A = k / n * TAU + twist(u), r = r0(u);
      return [Math.sin(A) * r, -2 + H * u, Math.cos(A) * r]; };
    for (let j = 0; j < J; j++) { const u0 = up * j / J, u1 = up * (j + 1) / J; for (let k = 0; k < n; k++) m.quad(P(k, u0), P(k + 1, u0), P(k + 1, u1), P(k, u1), k < n / 2 ? (e > 0 ? { ...T(mix(0.8, 0.07, Math.min(1, e * 2))), id } : { ...PAPER, id }) : { ...INK, id }); }
      m.lathe([[r0(up), -2 + H * up], [r0(1), -2 + H]], n, dark); m.lathe([[1, MILE - 0.6], [1.35, MILE - 0.5], [1.35, MILE + 0.1], [0, MILE + 1]], n, { ...soot(T(0.5), q, 0.3), id: m.id() });
    if (e > 0.5 && q.near) { const o = { ...T(0.3), id: m.id() }; for (let i = 0; i < 12; i++) { const A = roll(2, i) * TAU, y = 0.6 + 18 * roll(3, i), l = 0.8 + 1.6 * roll(4, i), r = 1.17 - 0.006 * y;
        m.quad([Math.sin(A) * r, y, Math.cos(A) * r], [Math.sin(A + 0.12) * r, y, Math.cos(A + 0.12) * r], [Math.sin(A + 0.16) * r, y + l, Math.cos(A + 0.16) * r], [Math.sin(A + 0.05) * r, y + l, Math.cos(A + 0.05) * r], o); } }
    const cut = sees(q), W = 8.6, Y1 = MILE - 0.7, h = Y1 - cut, c = curlUp(q), s0 = h - c * (h - 1.1), r = 0.62, F = (x, y) => { const s = h / 2 - y, z = 1.42 + 0.02 * Math.abs(x) + (q.near && !q.calm ? 0.05 * Math.sin(q.t * 2) * Math.abs(x) * (s / h) * (1 - c) : 0);
      if (s <= s0) return [[x, Y1 - s, z], [0, 0, 1]]; const f = (s - s0) / r, rr = r * (1 - 0.05 * f); return [[x, Y1 - s0 - rr * Math.sin(f), z + 0.06 + rr * (1 - Math.cos(f))], [0, Math.sin(f), Math.cos(f)]]; };
    m.push().rotY(0.04); const on = skin(m, W, h, 2, q.near ? 12 : 2, F), a = { ...INK, id: m.id() }; if (q.near) letters(m, on, 'не читай дальше', { y: -0.35, h: 1.25, w: 0.18, fit: 7.6, up: 0.09 });
      else for (const [x0, x1] of [[-3.8, -2.8], [-2.2, 0], [0.6, 3.7]]) patch(m, on, x0, -0.35, x1, 0.45, a, 0.09);
    for (const x of [-0.6, 0.6]) m.box(x - 0.2, Y1 - 0.6, 1.4, x + 0.2, Y1 - 0.22, 1.66, { ...IRON, id: m.id() });
    // оборот: печать — «согласовано с местностью»
    { const bk = (x, y, up2 = 0.05) => { const [p] = F(-x, y); return [p[0], p[1], p[2] - up2 - 0.02]; }; stroke(m, bk, [[1.4, -1.5], [4, -1.5], [4, 1.1], [1.4, 1.1], [1.4, -1.5]], 0.12, a, 0.06);
      for (const [y, l] of [[0.6, 2], [0, 2.1], [-0.6, 1.7]]) patch(m, bk, 1.65, y - 0.2, 1.65 + l, y + 0.06, a, 0.06); } m.pop();
    m.push().move(0, q.ground(0, 0), 0); m.lathe([[2.6, -0.4], [1.9, 0.5], [1, 0.9]], 8, { ...EARTH(mix(0.34, 0.16, e)), smooth: true, id: m.id() }); m.pop();
  },
};

// ── eg_Ж85 ── береста в грязи у доски мостовой: буквы прописи, а с середины строки — всадник; пальцев у него по три на руке (Новгород, грамота 200: Онфим нарисовал себя трёхпалым). Держит грязь. Доски сгорели, береста нет
const BARK = { w: 13.4, h: 6.4, x: 0.4, z: 3.8, yaw: -0.16 };
// Д в прописях — домиком на ножках: книзу шире, ножки врозь, иначе это П
const DE = [[-0.08, -0.32, -0.02, 0, 0.92, 0, 0.98, -0.32], [0.1, 0, 0.4, 1, 0.52, 1, 0.82, 0]];
const eg_Ж85 = {
  r: 8, eye: [0.4, 1.4, 3], reach: 62, hit: 'shell', soft: 3, lv: 0.05, before: 0.9, tag: q => tagAt(q, 8.4, 7.6), tagAsh: q => tagAt(q, 8.4, 7.6),
  build(m, q) {
    const k = kick(q, 0, 1.1), e = eaten(q), y = (x, z) => q.ground(x, z), mud = 0; spill(m, q, BARK.x, BARK.z, a => 8.2 + 1.7 * Math.abs(Math.sin(a)) + 0.6 * Math.sin(a * 4 + 2.6) + 0.35 * Math.sin(a * 7 + 1), EARTH(mix(0.09, 0.13, e), { id: 0 }), { n: 28, up: 0.07 });
    // мостовая: три плахи, край утоп; сгоревшие — угольные рёбра
    for (const [z, a, x0, x1, s] of [[-3.4, 0.03, -12, 11, 0], [-7.4, -0.02, -11, 13, 1], [-11.4, 0.05, -13, 10, 2]]) { m.push().move(0, y(0, z) + mix(0.2, -0.1, e), z).rotY(a).rotX(0.05 * (s - 1));
      if (e >= 1) { const o = { ...T(0.04), id: m.id() }; let u = x0 + 2 * roll(s, 9); while (u < x1 - 2) { const l = 2.4 + 5.4 * roll(s + 1, u), w = 0.4 + 0.7 * roll(s + 2, u);
          m.taper(u, -w, u + l, w * 0.7, 0, u + 0.4, -w * 0.4, u + l - 0.8, w * 0.3, 0.3 + 0.5 * roll(s + 5, u), { ...o, skip: 'd' }); u += l + 0.5 + 2.4 * roll(s + 6, u); } m.pop(); continue; }
      m.box(x0, -0.9, -1.75 * (1 - 0.4 * e), x1, 0.7 * (1 - 0.6 * e), 1.75 * (1 - 0.4 * e), { ...char(T([0.42, 0.34, 0.46][s]), e), id: m.id() }); const g = { ...INK, id: m.id() };
        if (q.near && !e) for (let i = 0; i < 4; i++) { const zz = -1.3 + i * 0.8, u0 = x0 + 0.4 + 5 * roll(s, i), u1 = x1 - 0.6 - 6 * roll(s + 9, i); m.quad([u0, 0.73, zz + 0.05], [u1, 0.73, zz + 0.12], [u1, 0.73, zz + 0.04], [u0, 0.73, zz - 0.05], g); } m.pop(); }
    // береста: сама скручивается краями; на E чуть раскрылась и опять. Испод завитков — белая кора в чечевичках
    const r = mix(1.25, 3.2, k), flat = 4.5, F = (x, z) => { const s = Math.sign(x) || 1, d = Math.abs(x) - flat; if (d <= 0) return [[x, z, 0.04 * Math.sin(z * 1.4)], [0, 0, 1]]; const f = d / r;
      return [[s * (flat + r * Math.sin(f)), z, r * (1 - Math.cos(f))], [-s * Math.sin(f), 0, Math.cos(f)]]; }; m.push(); at(m, lie(q, BARK.x, BARK.z, BARK.yaw, 0.26));
      const on = skin(m, BARK.w, BARK.h, q.near ? 24 : 8, 2, F, PAPER, (u, v) => [u, v > 0 ? BARK.h / 2 - 0.5 * roll(3, Math.round(u * 24)) - 2.6 * Math.max(0, u - 0.8) * 5 * 0.4 : -BARK.h / 2 + 0.45 * roll(4, Math.round(u * 24))]), a = { ...INK, id: m.id() }, w = 0.14;
    if (q.near) { const c = { ...T(0.34), id: m.id() }; for (let i = 0; i < 34; i++) { const x = (roll(i, 3) - 0.5) * 13, z = (roll(i, 4) - 0.5) * 6, l = 0.2 + 0.5 * roll(i, 5); if (Math.abs(x) > 5.4) patch(m, on, x - 0.08, z - l / 2, x + 0.08, z + l / 2, c, -0.05);
        if (Math.abs(x) > 5.4 || Math.abs(z) > 2.6) patch(m, on, x - 0.05, z - l / 2, x + 0.05, z + l / 2, c, 0.04); } }
    const up = 0.08; if (q.near) [...'АБВГД'].forEach((c, i) => { const x = -4.6 + (i % 3) * 1.45, y = i < 3 ? 0.95 : -1.05; if (c !== 'Д') return letters(m, on, c, { x, y, h: 1.3, w: 0.16, hand: 0.2, seed: i, up, id: a.id }); for (const S of DE) { const P = []; for (let j = 0; j < S.length; j += 2) P.push([x - 0.4 + S[j] * 1.3, y + S[j + 1] * 1.3]); stroke(m, on, P, 0.16, a, up); } });
      else for (const [x, z] of [[-4.5, 1.5], [-3.1, 1.5], [-1.7, 1.5], [-4.5, -0.4], [-3, -0.4]]) patch(m, on, x - 0.42, z - 0.48, x + 0.42, z + 0.48, a);
    const T0 = [2.2, -0.85], K = 1.08, d = (P, ww = 0.16) => stroke(m, on, P.map(([x, z]) => [T0[0] + x * K, T0[1] + z * K]), ww, a, up);
    // конь: спина, шея и голова одной чертой, ухо, глаз, грива; ноги гребёнкой, хвост
    d([[1.45, -0.42], [-1.65, -0.5], [-1.7, 0.12], [1.12, 0.12], [1.62, 1.12], [1.98, 1.14], [2.76, 0.62], [2.6, 0.34], [2.06, 0.5], [1.45, -0.42]]); d([[1.66, 1.1], [1.62, 1.5], [1.94, 1.14]]); for (const x of [-1.5, -0.95, 0.75, 1.25]) d([[x, -0.46], [x - 0.1, -1.5]]); d([[-1.7, 0.08], [-2.1, -0.2], [-2.22, -0.85]]);
    if (q.near) { patch(m, on, T0[0] + 1.98 * K, T0[1] + 0.8 * K, T0[0] + 2.14 * K, T0[1] + 0.94 * K, a, up); for (const [x, z] of [[1.24, 0.38], [1.37, 0.64], [1.5, 0.9]]) d([[x, z], [x - 0.28, z + 0.14]], 0.1); }
    // всадник: туловище, лицо, руки — граблями; копьё в руке — мимо коня
    d([[-0.2, 0.12], [-0.2, 1.2]], 0.22); if (q.near) { loop(m, (x, z, u) => on(T0[0] + x, T0[1] + z, u), -0.22, 1.9, 0.56, 0.15, a, 10, up); d([[-0.42, 1.84], [-0.32, 1.84]], 0.15); d([[-0.08, 1.84], [0.02, 1.84]], 0.15); d([[-0.36, 1.52], [-0.04, 1.52]], 0.1); } else patch(m, on, T0[0] - 0.7, T0[1] + 1.4, T0[0] + 0.3, T0[1] + 2.4, a);
    d([[-0.2, 1], [-1.25, 1.3]]); d([[-0.2, 1], [0.8, 1.42]]); if (q.near) { for (let i = 0; i < 3; i++) { const u = (i - 1) * 0.55; d([[-1.25, 1.3], [-1.25 - Math.cos(u) * 0.62, 1.37 + Math.sin(u) * 0.75]], 0.1); }
      for (let i = 0; i < 3; i++) { const u = 0.42 + (i - 1) * 0.55; d([[0.8, 1.42], [0.8 + Math.cos(u) * 0.58, 1.42 + Math.sin(u) * 0.72]], 0.1); } } d([[0.6, 0.16], [0.95, 2.9]], 0.12); d([[0.76, 2.55], [0.95, 2.95], [1.04, 2.5]], 0.12); m.pop();
    // грязь наползла на край: она и держит
    { const o = { ...EARTH(mix(0.12, 0.17, e)), id: mud }; for (const [x, z, rr] of [[-3.6, 6.9, 1.5], [-1, 7.4, 1.2], [5.3, 8.2, 1.4], [2.4, 7.9, 1], [-6.2, 3, 1.2]]) { m.push().move(x, y(x, z), z).rotY(x); m.lathe([[rr, -0.1], [rr * 0.7, 0.4], [0, 0.56]], 9, { ...o, sz: 0.62, smooth: true });
        m.pop(); } }
  },
};

// ── eg_И19 ── письмо, окаменевшее вместе со складками: свиток развёрнут, на валике адрес, строка уцелела одна, под ней две печати, вторая бледнее. Держит собственный вес
const PETRA = { w: 13.4, top: [6.4, -4.6], low: [2.3, 4.6] };
const eg_И19 = {
  r: 10, eye: [0, 3.6, 1.4], reach: 66, hit: 'stone', soft: 3, lv: 0.03, before: 0.9, feet: [[-4.8, -0.6, 4], [0, -0.6, 4.4], [4.8, -0.6, 4]], tag: q => tagAt(q, 7.4, 6), tagAsh: q => tagAt(q, 7.4, 6),
  build(m, q) {
    const st = soot(T(0.44), q, 0.5), g0 = Math.max(q.ground(-5, 3), q.ground(5, 3), q.ground(0, -4)) - 0.5, N = q.near ? 12 : 6, id = m.id(), side = { ...soot(T(0.34), q, 0.5), id: m.id() }; m.push().move(0, g0, 0).rotY(0.14).rotZ(0.03);
    const [Y0, Z0] = PETRA.top, [Y1, Z1] = PETRA.low, L = Math.hypot(Y0 - Y1, Z1 - Z0), nz = (Y0 - Y1) / L, ny = (Z1 - Z0) / L, fold = t => 0.42 * Math.max(0, 1 - Math.abs(t - 0.34) / 0.07) - 0.34 * Math.max(0, 1 - Math.abs(t - 0.68) / 0.07) + 0.12 * Math.sin(t * 9),
      F = (x, y) => { const t = cl(0.5 - y / L), u = fold(t); return [[x, mix(Y0, Y1, t) + ny * u, mix(Z0, Z1, t) + nz * u], [0, ny, nz]]; }, eL = j => -PETRA.w / 2 + 0.3 + 1.1 * roll(2, j) * (j % 3 === 1 ? 1.5 : 0.4), eR = j => PETRA.w / 2 - 0.3 - 1.2 * roll(4, j) * (j % 4 === 2 ? 1.8 : 0.35);
    for (let j = 0; j < N; j++) { const t0 = L / 2 - L * j / N, t1 = L / 2 - L * (j + 1) / N, a = F(eL(j), t0)[0], b = F(eR(j), t0)[0], c = F(eR(j + 1), t1)[0], d = F(eL(j + 1), t1)[0]; m.quad(d, c, b, a, { ...st, id });
      for (const [p, r] of [[a, d], [c, b]]) { const o = Math.sign(p[0]) * 0.5; m.quad([p[0] + o, -2, p[2]], [r[0] + o, -2, r[2]], r, p, side); } }
    m.quad([-6, -2, Z0 - 1.4], [6, -2, Z0 - 1.4], [6.2, Y0 - 0.4, Z0 - 0.6], [-6.2, Y0 - 0.4, Z0 - 0.6], side);
    // валики: верхний толще
    const NR = q.near ? 24 : 10, ends = (y, z, r, w, s) => { m.push().move(0, y, z).rotZ(-Math.PI / 2).rotY(s); m.lathe([[r * 0.97, -w / 2], [r, -w / 2 + 0.4], [r * 0.98, 0], [r, w / 2 - 0.4], [r * 0.95, w / 2]], NR, { ...st, smooth: true, cap: 'ud', id: m.id() });
      if (q.near) for (const e of [-1, 1]) { const P = [], on = (x, zz, up = 0) => [x, e * (w / 2 + 0.04 + up), zz]; for (let k = 0; k <= 22; k++) { const f = k / 22, A = f * TAU * 2.2; P.push([Math.sin(A) * r * (0.9 - 0.72 * f), Math.cos(A) * r * (0.9 - 0.72 * f)]); }
        stroke(m, on, P, 0.13, { ...INK, id: m.id() }); } m.pop(); };
    ends(Y0 + 0.5, Z0 - 0.8, 1.9, PETRA.w + 0.9, 0.3); ends(Y1 - 0.5, Z1 + 0.9, 1.7, PETRA.w + 0.5, 0.9);
    const on = (x, y, up = 0.05) => { const [p, n] = F(x, y); return plus(p, n.map(v => v * (up + 0.03))); }, black = eaten(q) > 0.45, cutIn = black ? T(0.86) : INK, a = { ...cutIn, id: m.id() }, pale = { ...(black ? T(0.5) : T(0.12)), id: m.id() }; on.w = PETRA.w; on.h = L;
    // адрес — на валике, к подошедшему
    { const r = 1.74, face = (x, y, up = 0.05) => { const f = 0.68 + y / r; return [x, Y1 - 0.5 + Math.sin(f) * (r + up), Z1 + 0.9 + Math.cos(f) * (r + up)]; }; if (q.near) letters(m, face, 'РИМ', { x: -3.2, y: -0.9, h: 1.9, w: 0.32, gap: 0.42, o: cutIn, fine: 0.35 });
      else for (let k = 0; k < 3; k++) for (const v of [-0.8, 0, 0.6]) patch(m, face, -5.2 + k * 1.6, v, -4.1 + k * 1.6, v + 0.62, a); }
    // строка, что уцелела; прочие стёрлись до обрывков
    { const s = 'я здесь варвар — меня никто не понимает'.split(' '), cw = 0.27; let x = -5.4; for (const w of s) { const l = w.length * cw;
        if (w !== '—') { if (q.near) { const P = []; for (let k = 0; k <= w.length * 2; k++) P.push([x + l * k / (w.length * 2), 0.32 + (k % 2 ? 0.36 : -0.12) * (0.7 + 0.5 * roll(x * 9, k))]); stroke(m, on, P, 0.15, a); } else patch(m, on, x, 0.2, x + l, 0.62, a);
          } else patch(m, on, x, 0.42, x + 0.5, 0.54, a); x += l + 0.3; } if (q.near) for (const [y, L2] of [[3.7, [[-5, -3.6], [-2.8, -2.2], [1.4, 3]]], [2.8, [[-4.4, -3.9], [0.4, 1.2], [3.6, 4.4]]], [1.5, [[-5.2, -4.7], [2.2, 3.4]]], [-0.9, [[-5.1, -4], [-3.2, -2.8]]],
          [-1.9, [[-4.8, -4.4], [-2.6, -1.4]]]]) for (const [u, v] of L2) patch(m, on, u, y - 0.05, v, y + 0.06, pale); }
    stampOn(m, on, 2.7, -1.5, 5, 1.7, -0.07, false, cutIn); stroke(m, on, [[0.7, -1.05], [4.5, -1.32]], 0.2, a); { const c = Math.cos(-0.12), s = Math.sin(-0.12), P = (u, v) => [2.4 + u * c - v * s, -3.5 + u * s + v * c];
      stroke(m, on, [P(-1.9, -0.6), P(1.9, -0.6), P(1.9, 0.6), P(-1.9, 0.6), P(-1.9, -0.6)], 0.07, pale); stroke(m, on, [P(-1.4, 0), P(1.3, 0)], 0.1, pale); }
    m.pop();
    // крошка у подножия и то, что ссыпается
    { const o = { ...soot(T(0.44), q, 0.5), id: m.id() }; for (let i = 0; i < (q.near ? 10 : 4); i++) { const A = roll(5, i) * TAU, d = 7.6 + 1.6 * roll(6, i), x = Math.sin(A) * d * 1.1, z = Math.cos(A) * d * 0.8, r = 0.3 + 0.5 * roll(7, i); m.push().move(x, q.ground(x, z), z).rotY(i);
        m.taper(-r, -r * 0.8, r, r * 0.8, -0.2, -r * 0.6, -r * 0.4, r * 0.5, r * 0.5, r * 0.9, { ...o, skip: 'd' }); m.pop(); }
      if (q.near && q.open >= 0 && q.open < 1.9) { const id2 = m.id(); for (let i = 0; i < 60; i++) { const a0 = q.open - 0.9 * roll(8, i), x = (roll(9, i) - 0.5) * 13, w = i % 3, z = w === 2 ? -4 + 8 * roll(10, i) : 6.4, x1 = w === 2 ? (x > 0 ? 7.1 : -7.1) : x,
          h = (w === 2 ? 5.4 : 3) - 5 * a0 * a0, s = 0.12 + 0.09 * roll(11, i); if (a0 < 0 || h < 0.1) continue; m.quad([x1 - s, g0 + h - s, z], [x1 + s, g0 + h - s, z], [x1 + s, g0 + h + s, z], [x1 - s, g0 + h + s, z], { ...PAPER, id: id2 }); } } }
  },
};

export const THINGS = { l1, l4, l5, l6, l7, l14, l17, l24, l28, l33, l49, l54, l59, l64, l67, l92, eg_Л6, eg_А15, eg_Ж85, eg_И19 };
// с девяноста единиц мелочей не разглядеть: дальняя из ближних собирается каждый кадр, но просто
for (const K of Object.values(THINGS)) { const whole = K.build; K.build = (m, q) => whole.call(K, m, q.near && q.d > 90 ? { ...q, near: false } : q); }
