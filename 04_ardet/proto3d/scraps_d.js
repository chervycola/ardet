// ЗАПИСКИ, группа D: стены, двери, таблички (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит)
// Самые крупные вещи архива: каждая — силуэт в пустом поле. Буквы на самих вещах — только из текста записки: рукой — прописи wallfont.js, казённое и афиша — набор type.js.
import { PAPER, INK, WOOD, OLD, IRON, RUST, TIN, MOSS, T, C, TAU, FLAT, mix, ease, smooth, roll, pose, at, sheet, write, patch, stroke, stampOn, rope, cinders, kick, done, sway, soot } from './scrapkit.js';
import { Mesh } from './mesh.js';
import { GLYPH, wideOf } from './wallfont.js';
import { setType } from './type.js';

// ── СВОЁ ДЛЯ ГРУППЫ ── плоские фигуры любого очерка, буквы рукой, кирпич под осыпавшейся побелкой, крошка, мох
let FAR = false;                                                                                  // собираем готовую форму: издали изнанок и лишних граней не видно
// что не меняется, собирается раз и дальше ставится готовым (mesh.js stamp): буквы и кладка — сотни граней, а кадр один. Внутри — ни времени, ни земли, ни бирки
const READY = new Map();
function once(m, q, key, make) { if (!q.near) return make(m); if (q.ash) key += '/пепел'; let S = READY.get(key); if (!S) { S = new Mesh(); make(S); READY.set(key, S); } m.stamp(S); }
const g0 = (q, x, z) => q.ground(x, z), wall = z => (x, y, up = 0.05) => [x, y, z + up], LIGHT = (emis, tone = 1) => ({ tone, code: C.GROUND, emis }), or = (q, live, dead) => (q.ash ? dead : live);
// земля под полосой: сколько она уходит вправо и вдоль — чтобы низкое и лежащее не висело краем
const lean = (q, w, z = 0) => Math.atan2(g0(q, w / 2, z) - g0(q, -w / 2, z), w), bed = (q, x0, x1, z0, z1) => { let y = -Infinity; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) y = Math.max(y, g0(q, mix(x0, x1, i / 4), mix(z0, z1, j / 4))); return y; };
// ── УПАВШЕЕ ── лежит по уклону: плоскость — по земле под ним (x0…x1, z0…z1) и поднята до высшей точки, чтобы ни край не висел, ни середина не тонула. [высота в нуле вещи, подъём к +x, подъём к +z]
const LIES = new WeakMap();
function lieOn(q, x0, x1, z0, z1) {
  const M = LIES.get(q.ground) || new Map(), key = [x0, x1, z0, z1].join(), N = 6, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; LIES.set(q.ground, M); if (M.has(key)) return M.get(key); let g = 0, b = 0, c = 0, up = -Infinity, sx = 0, sz = 0; const L = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = mix(x0, x1, i / N), z = mix(z0, z1, j / N), y = g0(q, x, z); L.push([x, z, y]); g += y / (N + 1) ** 2; b += (x - xm) * y; sx += (x - xm) ** 2; c += (z - zm) * y; sz += (z - zm) ** 2; }
  b /= sx; c /= sz; for (const [x, z, y] of L) up = Math.max(up, y - g - b * (x - xm) - c * (z - zm)); const P = [g + up - b * xm - c * zm, b, c]; M.set(key, P); return P;
}
// оси упавшего навзничь: y — от основания (оно на z0) назад по земле, лицо — вверх; up — на сколько поднята середина его толщины
const prone = (m, [a, b, c], up, z0 = 0) => m.move(0, a + c * z0 + up, z0).rotZ(Math.atan(b)).rotX(FLAT - Math.atan(c));
// лист на той же плоскости: (x, z) — его середина, up — над землёй
const onLies = ([a, b, c], x, z, up, turn = 0) => { const s = Math.atan(Math.hypot(b, c)), f = s > 1e-4 ? Math.atan2(-b, -c) : 0; return { p: [x, a + b * x + c * z + up, z], yaw: f, pitch: FLAT + s, roll: turn - f, lies: true }; }, flatOn = (q, x, z, w, h, up, turn = 0) => onLies(lieOn(q, x - w / 2, x + w / 2, z - h / 2, z + h / 2), x, z, up, turn);
// бирка на земле: узел — у самого края вещи (не дальше 0,4), картонка — наружу
const flatTag = (q, x, z, yaw = 0) => ({ p: [x, bed(q, x - 1.6, x + 1.6, z - 0.2, z + 3.2) + 0.14, z], yaw, lies: true });
// фигура, порезанная на треугольники (уши), — один раз на каждый очерк
const CUT = new WeakMap();
function cutUp(P) {
  let T3 = CUT.get(P); if (T3) return T3; T3 = []; const I = P.map((_, i) => i), cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]), same = (a, b) => Math.abs(P[a][0] - P[b][0]) + Math.abs(P[a][1] - P[b][1]) < 1e-9;
  let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; s += p[0] * r[1] - r[0] * p[1]; } if (s < 0) I.reverse();
  for (let guard = 0; I.length > 3 && guard < 900; guard++) { let hit = -1; for (let i = 0; i < I.length && hit < 0; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(a, b, c) <= 1e-9) continue; if (I.some(p => p !== a && p !== b && p !== c && !same(p, a) && !same(p, b) && !same(p, c) && cr(a, b, p) >= -1e-9 && cr(b, c, p) >= -1e-9 && cr(c, a, p) >= -1e-9)) continue; T3.push([a, b, c]); hit = i; } if (hit < 0) break; I.splice(hit, 1); }
  if (I.length === 3) T3.push([...I]); CUT.set(P, T3); return T3;
}
const flatOf = (m, P, z, o) => { const a = { ...o, id: o.id ?? m.id() }; for (const [i, j, k] of cutUp(P)) m.tri([P[i][0], P[i][1], z], [P[j][0], P[j][1], z], [P[k][0], P[k][1], z], a); };
// доска по очерку: лицо, изнанка, торец. skip: 'b' — без изнанки, 's' — без торца
function slab(m, P, z0, z1, o, side = o, skip = '') { flatOf(m, P, z1, o); if (!FAR && !skip.includes('b')) flatOf(m, P, z0, { ...side, id: m.id() }); if (skip.includes('s')) return; const a = { ...side, id: m.id() }; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; m.quad([p[0], p[1], z1], [p[0], p[1], z0], [r[0], r[1], z0], [r[0], r[1], z1], a); } }
const arch = (x0, y0, x1, y1, r, n = 4) => { const P = [[x0, y0], [x1, y0]]; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI / 2; P.push([x1 - r + r * Math.cos(a), y1 - r + r * Math.sin(a)]); } for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * (1 + k / n); P.push([x0 + r + r * Math.cos(a), y1 - r + r * Math.sin(a)]); } return P; };
const circle = (x, y, r, n = 12, a0 = 0) => Array.from({ length: n }, (_, k) => [x + Math.cos(a0 + k / n * TAU) * r, y + Math.sin(a0 + k / n * TAU) * r]);
const disc = (m, on, x, y, r, o = INK, n = 10, up) => m.poly(circle(x, y, r, FAR ? Math.max(5, Math.round(n * 0.55)) : n).map(p => on(p[0], p[1], up)), { ...o, id: o.id ?? m.id() });
const ring = (m, on, x, y, r, w, o = INK, n = 14, up) => { const P = circle(x, y, r, FAR ? Math.max(6, Math.round(n * 0.55)) : n), a = { ...o, id: o.id ?? m.id() }; stroke(m, on, [...P, P[0]], w, a, up); };
const fig = (m, on, P, o = INK, up) => { const a = { ...o, id: o.id ?? m.id() }; for (const [i, j, k] of cutUp(P)) m.tri(on(P[i][0], P[i][1], up), on(P[j][0], P[j][1], up), on(P[k][0], P[k][1], up), a); };
// кривизна листа — по его же граням: рисунок на отогнутом крае не тонет в бумаге. f — кривизна, nx, ny — как у листа
const bent = (f, w, h, nx, ny) => (x, y) => { const u = Math.max(0, Math.min(nx, (x / w + 0.5) * nx)), v = Math.max(0, Math.min(ny, (0.5 - y / h) * ny)), i = Math.min(nx - 1, Math.floor(u)), j = Math.min(ny - 1, Math.floor(v)), a = u - i, b = v - j, F = (p, r) => f((p / nx - 0.5) * w, (0.5 - r / ny) * h), A = F(i, j + 1), C = F(i + 1, j), up = f(x, y); if (a + b >= 1) { const B = F(i + 1, j + 1); return Math.max(up, B + (1 - a) * (A - B) + (1 - b) * (C - B)); } const D = F(i, j); return Math.max(up, D + a * (C - D) + b * (A - D)); };
// лист, который держит и огонь (железо, клей, мох): рисуем сами. Прочие листы — K.paper, их уносит жар
function leaf(m, q, P) { m.push(); at(m, P.at); const L = P.look || {}, fl = q.near && !q.calm ? 0.05 + 0.22 * (q.wind || 0) : 0, on = sheet(m, { seed: q.seed, ...L, curl: (L.curl ?? 0.3) * (1 + fl * 1.6 * Math.sin(q.t * 3.1 + q.seed)) }); if (P.words) write(m, on, { text: q.text, near: q.near, seed: q.seed, ...P.words }); if (P.draw) P.draw(m, on, q); m.pop(); }
// ── БУКВЫ РУКОЙ ── одной чертой. line — чем ведут: pen — краска, coal — уголь, nailed — гвоздь по камню
const pen = (m, on, L, w, o, up) => { for (let k = 0; k + 1 < L.length; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, e = w * 0.42 / l; stroke(m, on, [[x0 - (x1 - x0) * e, y0 - (y1 - y0) * e], [x1 + (x1 - x0) * e, y1 + (y1 - y0) * e]], w, o, up); } };
const coal = (m, on, L, w, o, up) => { for (let k = 0; k + 1 < L.length; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l; for (const [d, s] of [[-0.3, 1], [0.3, 7]]) { const r = roll(x0 * 3 + y0 + s, x1 + y1 * 5), a = 0.02 + 0.16 * r, b = 1 - 0.18 * roll(r, s); stroke(m, on, [[mix(x0, x1, a) + nx * d * w, mix(y0, y1, a) + ny * d * w], [mix(x0, x1, b) + nx * d * w, mix(y0, y1, b) + ny * d * w]], w * (0.42 + 0.3 * r), o, up); } } };
const nailed = (m, on, L, w, o, up = 0.05) => { const dark = { ...INK, id: o.id }; for (let k = 0; k + 1 < L.length; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, e = 0.12 * w / l + 0.06 * roll(x0 + k, y1), dx = (x1 - x0) * e, dy = (y1 - y0) * e; stroke(m, on, [[x0 - dx + w * 0.4, y0 - dy - w * 0.4], [x1 + dx + w * 0.4, y1 + dy - w * 0.4]], w * 2.3, dark, up); stroke(m, on, [[x0 - dx, y0 - dy], [x1 + dx, y1 + dy]], w, o, up + 0.03); } };
const inkW = (s, h, gap = 1.5) => { let u = 0; for (const ch of s) u += ((GLYPH[ch] ? wideOf(GLYPH[ch]) : 2.2) + gap) * h / 6; return u - gap * h / 6; };
function hand(m, on, s, { x = 0, y = 0, h = 1, w = 0.15, gap = 1.5, align = 'l', o = INK, up = 0.05, slant = 0, dance = 0, seed = 1, line = pen, fit = 0, dot = 0.72 } = {}) {
  if (fit) { const W = inkW(s, h, gap); if (W > fit) h *= fit / W; } const k = h / 6, W = inkW(s, h, gap), a = { ...o, id: o.id ?? m.id() }; let u = x - (align === 'c' ? W / 2 : align === 'r' ? W : 0), i = 0;
  for (const ch of s) { const g = GLYPH[ch]; i++; if (!g) { u += (2.2 + gap) * k; continue; } if (ch === '.') { const z = w * h * dot; if (line === nailed) patch(m, on, u - z * 0.5, y - z * 0.8, u + z * 2.7, y + z * 2.4, { ...INK, id: a.id }, up); patch(m, on, u, y, u + 2 * z, y + 2 * z, a, up + 0.03); u += (0.6 + gap) * k; continue; } const dy = dance * h * (roll(seed, i) - 0.5), tilt = slant + dance * 0.6 * (roll(seed, i + 40) - 0.5); for (const L of g) { const P = [], n = L.length; for (let j = 0; j < n; j += 2) if (!FAR || n < 10 || j % 4 === 0 || j === n - 2) P.push([u + (L[j] + L[j + 1] * tilt) * k, y + dy + L[j + 1] * k]); line(m, on, P, w * h, a, up); } u += (wideOf(g) + gap) * k; }
  return W;
}
// ── КЛАДКА ── пятно, где побелка сошла: раствор и кирпичи рядами, обрезанные по краю пятна
const spans = (P, y) => { const X = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > y) !== (b[1] > y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } X.sort((a, b) => a - b); const R = []; for (let i = 0; i + 1 < X.length; i += 2) R.push([X[i], X[i + 1]]); return R; };
function bricks(m, P, z, { L = 3.5, H = 1.35, o = T(0.5), base = INK } = {}) { if (FAR) { L *= 1.5; H *= 1.8; } flatOf(m, P, z, base); const Y = P.map(p => p[1]), y1 = Math.max(...Y); for (let j = Math.floor(Math.min(...Y) / H); j * H < y1; j++) { const y = (j + 0.5) * H; for (const [a, b] of spans(P, y)) for (let i = Math.floor(a / L) - 1; i * L < b; i++) { const u = (i + (j & 1 ? 0.5 : 0)) * L, x0 = Math.max(a + 0.12, u), x1 = Math.min(b - 0.12, u + L - 0.24); if (x1 - x0 > 0.5) m.quad([x0, y - H * 0.4, z + 0.05], [x1, y - H * 0.4, z + 0.05], [x1, y + H * 0.4, z + 0.05], [x0, y + H * 0.4, z + 0.05], { ...o, id: m.id() }); } } }
// ── КРОШКА ── сыплется, когда вещь тронули, и остаётся у её ног. L — откуда: [x, y, z, размер]; y0 — насколько сама вещь опущена
const fell = q => { if (q.open >= 0) q.mem.fell = 1; return q.open >= 0 ? q.open : q.got || q.mem.fell ? 99 : -1; };
function crumbs(m, q, L, o, { span = 0.45, out = 2.4, thin = 0.3, y0 = 0 } = {}) { const t = fell(q); if (t < 0) return; const id = m.id(); L.forEach(([x, y, z, s], i) => { const u = t - span * roll(i, 5); if (u < 0) return; const zz = z + out * (0.4 + roll(i, 6)), gy = g0(q, x, zz) + 0.08 - y0, d = Math.sqrt(2 * Math.max(0.01, y - gy) / 130), k = Math.min(1, u / d), a = 5 * roll(i, 7) * k * d * 8; m.push().move(x + 0.9 * (roll(i, 8) - 0.5) * k, mix(y, gy, k * k), mix(z, zz, k)).rotY(6 * roll(i, 9)).rotX(k < 1 ? a : 0); m.box(-s, 0, -s * 0.7, s, s * thin, s * 0.7, { ...o, id }); m.pop(); }); }
// ── МОХ ── подушечки по точкам [x, y, размер]: по стене (on) или по земле
function tufts(m, L, z, k = 1, near = true, o = MOSS) { const id = m.id(); for (const [x, y, s] of L) { const r = s * k; m.push().move(x, y, z).rotX(Math.PI / 2); m.lathe(near ? [[r, -0.05], [r * 0.78, r * 0.62], [0, r * 0.95]] : [[r, 0], [0, r * 0.9]], near ? 6 : 4, { ...o, id }); m.pop(); } }

// ── l8 ── дверь в косяке посреди поля, стен нет. Шурупов три из четырёх, и табличка чуть просела. Порог стёрт: ходят. Ночью под дверью свет, а за дверью поле
const l8 = {
  r: 13, size: 11, falls: true, eye: q => (q.ash ? [-0.6, 1, -16.4] : [0, 15, 0]), reach: 80, view: 170, hit: 'latch', before: 0.8, tag: { p: [5.35, 13.72, 1.42] }, feet: q => (q.ash ? [] : [[-9, 0, 1.6], [-5, 0, 1.6], [-1, 0, 1.6], [3, 0, 1.6], [7, 0, 1.6], [9, 0, 1.6]]), tagAsh: q => ({ p: onLies(lieOn(q, -7, 7, -28, 0), 5.3, -13, 1.45).p, yaw: -0.35, lies: true }),
  paper: { look: { w: 8.2, h: 5.6, curl: 0 }, words: null, held: pose(-0.6, 17.4, 1, 0, 0, -0.035), ash: q => onLies(lieOn(q, -7, 7, -28, 0), -0.6, -17.4, 1.1, -0.035),
    draw(m0, on, q) { once(m0, q, 'l8', m => { const a = { ...INK, id: m.id() }; stroke(m, on, [[-3.85, -2.55], [3.85, -2.55], [3.85, 2.55], [-3.85, 2.55], [-3.85, -2.55]], 0.12, a); for (const [x, y] of [[-3.5, 2.2], [3.5, 2.2], [-3.5, -2.2]]) disc(m, on, x, y, 0.26, IRON, 6, 0.12); disc(m, on, 3.5, -2.2, 0.17, INK, 6);
      if (q.near) setType(m, on, 'НИИЧАВО', a, { face: 'sign', h: 1.15, x: 0, y: 1, align: 'c', n: 0.05 }); else patch(m, on, -2.9, 1.05, 2.9, 2.1, a); const L = ['Пн — магия', 'Вт — наука', 'Ср—Вс — хаос (штатно)']; if (q.near) L.forEach((s, i) => hand(m, on, s, { x: -3.2, y: 0.12 - i * 0.92, h: 0.62, w: 0.17, gap: 1.2, fit: 6.4 })); else L.forEach((s, i) => patch(m, on, -3.2, 0.2 - i * 0.92, [0.2, 0.2, 3.1][i], 0.52 - i * 0.92, a)); }); } },
  build(m, q) {
    const shut = 0.5 * kick(q, 0.12, 0.5), panel = () => { m.box(-7, 0, -0.45, 7, 28, 0.45, { ...soot(WOOD, q), id: m.id() }); for (const [y0, y1] of [[2, 11.5], [22.4, 26.5]]) for (const [x0, x1] of [[-5.6, -0.6], [0.6, 5.6]]) m.box(x0, y0, 0.45, x1, y1, 0.72, { ...soot(OLD, q), id: m.id() });
      const k = q.ash ? 0 : 0.9 * kick(q, 0, 0.8); m.push().move(5.4, 13.4, 0.45); m.box(-0.5, -1.3, 0, 0.5, 1, 0.14, { ...soot(T(0.7), q, 0.6), id: m.id() }); m.rotZ(-k); m.box(-2.2, -0.25, 0.4, 0.2, 0.25, 0.85, { ...soot(T(0.7), q, 0.6), id: m.id() }); m.pop(); };
    if (q.ash) { m.push(); prone(m, lieOn(q, -7, 7, -28, 0), 0.5); panel();
      // косяк сгорел там, где лёг вокруг двери
      const k = { ...T(0.05), id: m.id() }; for (const [x, y0, y1, w] of [[-8.3, 1.5, 9.4, 0.7], [-8.5, 11, 15.6, 0.5], [-8.2, 19.8, 27.4, 0.65], [8.4, 0.8, 6.2, 0.6], [8.2, 9.8, 18.6, 0.7], [8.5, 22, 26.2, 0.5]]) m.box(x - w, y0, -0.6, x + w, y1, 0.1, k); for (const [x0, x1] of [[-7.6, -2.2], [0.6, 8.8]]) m.box(x0, 29, -0.6, x1, 30.2, 0.1, k); m.pop(); for (const s of [-1, 1]) { m.push().move(s * 8.4, g0(q, s * 8.4, 0), 0); cinders(m, 2, 4 + s); m.pop(); } return; }
    for (const s of [-1, 1]) { m.box(s * 8.4 - 1, -1.5, -1.1, s * 8.4 + 1, 28.6, 1.1, { ...OLD, id: m.id(), skip: 'f' }); m.quad([s * 8.4 - 1, -1.5, 1.1], [s * 8.4 + 1, -1.5, 1.1], [s * 8.4 + 1, 28.6, 1.1], [s * 8.4 - 1, 28.6, 1.1], { ...PAPER, id: m.id() }); stroke(m, wall(1.1), [[s * 8.9, 0], [s * 8.9, 28.4]], 0.1, INK); } m.box(-9.4, 28.6, -1.1, 9.4, 30.6, 1.1, { ...PAPER, id: m.id() }); m.box(-10.2, 30.6, -1.6, 10.2, 31.3, 1.7, { ...T(0.5), id: m.id() });
    // порог: серединой ниже краёв — столько раз переступили
    const S = [[-7.4, 0.6], [-4.6, 0.5], [-1.8, 0.2], [1.8, 0.2], [4.6, 0.5], [7.4, 0.6]], sid = m.id(), fid = m.id(); for (let i = 0; i < 5; i++) { const [a, ya] = S[i], [b, yb] = S[i + 1]; m.quad([a, ya, 1.7], [b, yb, 1.7], [b, yb, -1.4], [a, ya, -1.4], { ...T(0.6), id: sid }); m.quad([a, -1.5, 1.7], [b, -1.5, 1.7], [b, yb, 1.7], [a, ya, 1.7], { ...T(0.36), id: fid }); }
    m.push().move(shut * 0.06, 0.6, 0); panel(); m.pop();
    if (q.night) { const f = 0.8 + (q.near ? 0.14 * Math.sin(q.t * 0.7) : 0); m.quad([-6.9, 0.62, 0.5], [6.9, 0.62, 0.5], [6.9, 1.05, 0.5], [-6.9, 1.05, 0.5], LIGHT(f)); for (const [z0, z1, w0, w1, e] of [[1.8, 4.4, 7, 7.8, 0.34], [4.4, 8, 7.8, 9, 0.15]]) { const y = (x, z) => g0(q, x, z) + 0.1; m.quad([-w0, y(-w0, z0), z0], [-w1, y(-w1, z1), z1], [w1, y(w1, z1), z1], [w0, y(w0, z0), z0], LIGHT(e * f)); } }
  },
};

// ── l10 ── окно разбитого автобуса прислонено к нему же; рисунок прижат к стеклу изнутри — ранцем. Люди тонкие, собака крупнее всех
const onGlass = (q, x, y, z) => { const GLASS = -0.36 + 0.15 * kick(q, 0, 0.75) - 0.03 * kick(q, 0.75, 1.1), r = lean(q, 12, 1), c = Math.cos(r), s = Math.sin(r), X = x * c - y * s, Y = x * s + y * c; return { p: [X, g0(q, 0, 1) + 0.1 + Y * Math.cos(GLASS) - z * Math.sin(GLASS), 1.2 + Y * Math.sin(GLASS) + z * Math.cos(GLASS)], yaw: 0, pitch: GLASS, roll: r }; };
const DOG = { body: [[0, -0.75], [0.05, 0.1], [0.6, 0.42], [2.1, 0.42], [2.75, 0.2], [2.85, -0.7], [2.1, -0.88], [0.7, -0.88]], head: [[2.05, 0.1], [2.1, 1.02], [2.4, 1.42], [2.95, 1.5], [3.2, 1.22], [3.8, 1.04], [3.82, 0.72], [3.1, 0.58], [2.8, 0]], ear: [[2.5, 1.44], [2.12, 1.3], [1.82, 0.62], [2.12, 0.5], [2.36, 0.9]] };
const l10 = {
  r: 9, size: 9, eye: q => (q.ash ? [0, 1, 3] : [0, 6, 0]), reach: 64, hit: 'glass', soft: 1.6, lv: 0.035, before: 0.8, tag: q => ({ p: [5.7, g0(q, 5.7, 2) + 3.9, 0.88], string: 0.7 }), tagAsh: q => flatTag(q, 6.4, 5.4, 0.35), feet: q => (q.ash ? [] : [[0, -1.5, 5.4]]),
  paper: { look: { w: 8, h: 5.8, curl: 0 }, words: null, held: q => { const k = kick(q, 0.08, 0.9), p = onGlass(q, 0.35 * k, 6.3 - 1.1 * k, -0.45); return { ...p, roll: p.roll - 0.13 * k }; }, ash: q => onLies(lieOn(q, -6.2, 6.2, -3.4, 9.6), 0, 3.4, 0.2),
    draw(m0, on, q) { once(m0, q, 'l10', m => {
      const a = { ...INK, id: m.id() }, L = (P, w = 0.1) => stroke(m, on, P, w, a, 0.05); ring(m, on, -1.5, 2.05, 0.48, 0.11, a, 10); for (let k = 0; k < 8; k++) { const A = k / 8 * TAU; L([[-1.5 + Math.cos(A) * 0.66, 2.05 + Math.sin(A) * 0.62], [-1.5 + Math.cos(A) * 1.02, 2.05 + Math.sin(A) * 0.86]]); }
      for (const [x, y, r, skirt] of [[-3.2, 0.72, 0.32, 0], [-1.35, 0.5, 0.3, 1], [-2.25, -0.35, 0.25, 0]]) { ring(m, on, x, y, r, 0.1, a, 8); const n = y - r, h = n + 1.95; L([[x, n], [x, n - h * 0.5]]); if (skirt) L([[x, n - 0.1], [x - 0.5, n - h * 0.62], [x + 0.5, n - h * 0.62], [x, n - 0.1]]); for (const s of [-1, 1]) L([[x + s * 0.06, n - h * 0.5], [x + s * 0.26, -1.95]]); }
      L([[-3.2, 0.05], [-2.66, -0.72], [-2.25, -0.72]]); L([[-1.35, -0.1], [-1.84, -0.72], [-2.25, -0.72]]); L([[-3.2, 0.05], [-3.7, -0.5]]); L([[-1.35, -0.1], [-0.8, -0.5]]);
      for (const P of [DOG.body, DOG.head, DOG.ear]) fig(m, on, P, a); for (const x of [0.25, 0.85, 1.95, 2.5]) patch(m, on, x, -1.98, x + 0.38, -0.7, a); L([[0.2, 0], [-0.3, 0.6], [-0.2, 1.2]], 0.24); disc(m, on, 2.78, 1.16, 0.13, PAPER, 6, 0.09); stroke(m, on, [[3.75, 0.82], [3.2, 0.82], [2.96, 0.92]], 0.08, PAPER, 0.09); stroke(m, on, [[2.5, 1.36], [2.42, 0.86], [2.2, 0.56]], 0.07, PAPER, 0.09); L([[-3.8, -2.02], [3.8, -2.02]], 0.08);
      if (q.near) hand(m, on, 'мама, папа, я, собака', { x: 0, y: -2.62, h: 0.42, w: 0.17, align: 'c', dance: 0.25, seed: 4 }); else patch(m, on, -2.6, -2.55, 2.6, -2.4, a);
    }); } },
  build(m, q) {
    const RUB = { ...T(0.05), id: m.id() }, W = 6.2, H = 13, frame = () => { m.box(-W, 0, -0.5, W, 0.9, 0.5, RUB); m.box(-W, H - 0.9, -0.5, W, H, 0.5, RUB); for (const s of [-1, 1]) m.box(s * W - (s > 0 ? 0.9 : 0), 0.9, -0.5, s * W + (s < 0 ? 0.9 : 0), H - 0.9, 0.5, RUB); m.box(-W + 0.9, 10, -0.3, W - 0.9, 10.5, 0.3, { ...T(0.12), id: m.id() });
      const on = wall(0.3), b = { ...PAPER, id: m.id() }; for (const P of [[[3.1, 11.9], [4.7, 10.9]], [[2.2, 11.8], [3.9, 10.8]], [[-5.2, 12], [-3.4, 11.2], [-2.6, 11.7]], [[-3.4, 11.2], [-3.7, 10.6]]]) stroke(m, on, P, 0.11, b); };
    if (q.ash) { m.push(); prone(m, lieOn(q, -6.2, 6.2, -3.4, 9.6), 0.55, 9.6); frame(); m.pop(); m.push().move(-1, g0(q, -1, -5), -5); cinders(m, 2.6, 3); m.pop(); for (const s of [-1, 1]) m.box(s * 2 - 0.5, g0(q, s * 2, -4) + 0.05, -4.4, s * 2 + 0.5, g0(q, s * 2, -4) + 0.3, -3.6, { ...IRON, id: m.id() }); return; }
    m.push(); at(m, onGlass(q, 0, 0, 0)); frame(); m.move(0, 0, -0.15);
    // ранец за стеклом: крышка, ручка, пряжки, лямка по земле
    const LE = T(0.3), id = m.id(); m.box(-4.9, 0.6, -4.9, 4.9, 9.6, -0.9, { ...LE, id }); m.box(-5, 5.4, -1.05, 5, 9.75, -0.78, { ...T(0.4), id: m.id() }); m.box(-5, 9.6, -5, 5, 9.85, -0.78, { ...T(0.4), id: m.id() }); m.tube([[-1.4, 9.8, -2.6], [-1, 11, -2.6], [1, 11, -2.6], [1.4, 9.8, -2.6]], 0.24, 5, { ...LE, id: m.id() }); for (const s of [-1, 1]) { m.box(s * 3.2 - 0.45, 3, -0.86, s * 3.2 + 0.45, 6, -0.74, { ...LE, id: m.id() }); m.box(s * 3.2 - 0.6, 2.6, -0.88, s * 3.2 + 0.6, 3.6, -0.7, { ...PAPER, id: m.id() }); }
    if (q.near) m.tube([[4.6, 8.8, -4.6], [6.6, 5, -4.4], [6.4, 1.4, -3.2], [7.6, 0.5, -1.2]], 0.3, 4, { ...LE, flat: 0.5, id: m.id() }); m.pop();
  },
};

// ── l11 ── кусок белёной церковной стены: полукруглый верх обломан по кладке. Две руки, одна под другой, и строка по трафарету
const ARC11 = [-3, 10.5, 14.6], SPAN = Array.from({ length: 15 }, (_, k) => Math.PI - k / 14 * 2.27), TORN = [[18.4, -2], [18.4, 1.6], [16.8, 1.6], [16.8, 4.4], [14, 4.4], [14, 7.2], [15.8, 7.2], [15.8, 10], [13.6, 10], [13.6, 12.6], [10.9, 12.6], [10.9, 15.4], [12.2, 15.4], [12.2, 18], [9.4, 18], [9.4, 20.4]];
const ZAK = [[-17.6, -2], ...TORN, ...SPAN.slice().reverse().map(a => [ARC11[0] + Math.cos(a) * ARC11[2], ARC11[1] + Math.sin(a) * ARC11[2]])], BARE = [[...TORN, [6.5, 21.6], [5.2, 20], [7.3, 18.8], [9.1, 17.2], [10.3, 15.1], [9.9, 12.2], [12.4, 11.4], [12.9, 9.4], [13.7, 8], [12.7, 4.9], [11, 3.4], [12.2, 1], [10.4, -2]], [[-17.6, -2], [-9.6, -2], [-10.6, 0.6], [-13, 1.2], [-14.2, 3.2], [-17.6, 4.2]]], CHIP = [[9.2, 3], [11, 3.4], [12.7, 4.9], [11.7, 5.7], [10, 5]];
const l11 = {
  r: 18, size: 16, falls: true, eye: q => (q.ash ? [-1, 2.6, -10] : [-1, 11, 0]), reach: 84, view: 180, hit: 'stone', soft: 2.2, lv: 0.05, before: 0.9, tag: { p: [15.1, 9.95, 2.55] }, tagAsh: q => flatTag(q, 16.6, 2.3, -0.35), feet: q => (q.ash ? [[-14, -4, 4], [-7, -4, 4], [0, -4, 4], [7, -4, 4], [14, -4, 4], [-12, -14, 5], [-3, -17, 5], [6, -15, 5]] : [[-15, 0, 3], [-10, 0, 3], [-5, 0, 3], [0, 0, 3], [5, 0, 3], [10, 0, 3], [15, 0, 3]]),
  build(m, q) {
    const Z = 2.2, on = wall(Z), side = T(0.5), [ax, ay, ar] = ARC11; if (q.ash) prone(m, lieOn(q, -17, 17, -24, 0), 0.8);
    once(m, q, 'l11', m => {
    slab(m, ZAK, -Z, Z, PAPER, soot(side, q)); for (const P of BARE) bricks(m, P, Z + 0.05, { o: soot(T(0.56), q) });
    // тяга над полукругом и лопатка под ней
    const A = { ...PAPER, id: m.id() }, B = { ...T(0.24), id: m.id() }, top = { ...soot(T(0.7), q), id: m.id() }, R = (k, r, z) => [ax + Math.cos(SPAN[k]) * r, ay + Math.sin(SPAN[k]) * r, z]; for (let k = 0; k < 14; k++) { m.quad(R(k, ar - 2.2, Z + 0.7), R(k, ar + 0.3, Z + 0.7), R(k + 1, ar + 0.3, Z + 0.7), R(k + 1, ar - 2.2, Z + 0.7), A); m.quad(R(k, ar - 2.2, Z), R(k, ar - 2.2, Z + 0.7), R(k + 1, ar - 2.2, Z + 0.7), R(k + 1, ar - 2.2, Z), B); m.quad(R(k, ar + 0.3, Z + 0.7), R(k, ar + 0.3, -Z), R(k + 1, ar + 0.3, -Z), R(k + 1, ar + 0.3, Z + 0.7), top); }
    m.box(-17.9, 4.4, -Z, -15.3, 10, Z + 0.6, { ...PAPER, id: m.id(), skip: 'lb' }); m.box(-18.3, 9.6, -Z, -14.9, 10.8, Z + 1, { ...PAPER, id: m.id() });
    { const a = { ...INK, id: m.id() }; for (const P of [[[9.9, 13.6], [7.4, 13.3], [5.2, 13.9], [2.6, 13.5]], [[-14.6, 5.6], [-12.2, 5], [-10.4, 5.5]], [[5.4, 19.6], [3.6, 20.4], [2.6, 21.8]]]) stroke(m, on, P, 0.08, a); }
    // первый писал быстро и криво, второй — ровно, как по линейке
    hand(m, on, 'Бог умер. — Ницше', { x: -2.4, y: 14.7, h: 2.3, w: 0.13, align: 'c', slant: 0.24, dance: 0.16, seed: 7, fit: 20.4 }); hand(m, on, 'Ницше умер. — Бог', { x: -2.6, y: 10.5, h: 2.3, w: 0.18, align: 'c', fit: 22.8 });
    const o = { ...INK, id: m.id() }; if (q.near) setType(m, on, 'Сведения подтверждены. — Учёт', o, { face: 'sign', h: 1.44, x: -1.6, y: 6.7, align: 'c', n: 0.06, bridge: { ...PAPER, id: o.id } }); else for (const [a, b] of [[-14.1, -8], [-7.2, 2.1], [2.8, 4.2], [5, 9.2]]) patch(m, on, a, 6.8, b, 7.8, o);
    });
    if (!q.ash) { if (fell(q) >= 0) bricks(m, CHIP, Z + 0.06, { o: T(0.56) }); crumbs(m, q, Array.from({ length: 16 }, (_, i) => [9.8 + 3 * roll(i, 1), 3.4 + 2 * roll(i, 2), Z + 0.2, 0.28 + 0.34 * roll(i, 3)]), PAPER); }
  },
};

// ── l23 ── трансформаторная будка в рост человека; вытяжка на крыше — градирней, и из неё пар. На крыльце коробка из-под пончиков: пудра и кружок
const BOOTH = { W: 6.6, D: 6, H: 21.5 };
const l23 = {
  r: 14, size: 13, eye: [0, 12, 5], reach: 80, view: 190, hit: 'iron', soft: 2.6, lv: 0.05, before: 1, tag: { p: [5.5, 8.2, 7], string: 0.7 }, tagAsh: { p: [5.5, 8.2, 7], string: 0.7 }, feet: [[0, -1, 8], [0, 9.4, 3.4]],
  loop: { every: 0.9, body: 'iron', soft: 3.4, lv: 0.012, R: 100, rate: 0.36 },
  build(m, q) {
    const { W, D, H } = BOOTH, k = kick(q, 0, 1.7), y0 = Math.min(0, bed(q, -7, 7, -6, 6)), shake = q.near && !q.calm ? (0.012 + 0.17 * k) * Math.sin(q.t * 83) : 0, on = wall(D + 0.36), S = o => soot(o, q);
    m.box(-W - 0.8, -3, -D - 0.8, W + 0.8, 1.2, D + 0.8, { ...S(T(0.62)), id: m.id() }); m.push().move(shake, y0, 0);
    once(m, q, 'l23', m => { m.box(-W, 1, -D, W, H, D, { ...S(T(0.5)), skip: 'ud' }); { const g = { ...S(T(0.5)), id: m.id() }; m.tri([-W, H, D], [W, H, D], [0, H + 4.6, D], g); m.tri([W, H, -D], [-W, H, -D], [0, H + 4.6, -D], g); }
    for (const s of [-1, 1]) { const a = [s * (W + 1.4), H - 0.7], b = [0, H + 5], R = { ...S(T(0.34)), id: m.id() }, u = [[a[0], a[1], D + 1.2], [b[0], b[1], D + 1.2], [b[0], b[1], -D - 1.2], [a[0], a[1], -D - 1.2]]; m.quad(...(s > 0 ? u : u.slice().reverse()), R); m.quad([a[0], a[1], D + 1.2], [b[0], b[1], D + 1.2], [b[0], b[1] - 0.8, D + 1.2], [a[0], a[1] - 0.6, D + 1.2], { ...S(T(0.2)), id: m.id() }); for (let i = 1; i < (q.near ? 4 : 1); i++) { const x = mix(a[0], b[0], i / 4), y = mix(a[1], b[1], i / 4); m.tube([[x, y + 0.14, D + 1.2], [x, y + 0.14, -D - 1.2]], 0.14, 3, { ...S(T(0.4)), id: m.id() }); } } });
    // вытяжка: перехват, горло, пар
    m.push().move(0, H + 3.4, -1.5); m.lathe([[2.6, 0], [2, 1.7], [1.62, 3.6], [1.6, 4.7], [1.95, 6]], q.near ? 12 : 7, { smooth: true, ...S(T(0.78)), id: m.id() }); if (q.near) m.lathe([[1.5, 5.9], [0, 5.5]], 10, { ...INK, id: m.id() });
    for (let i = 0; i < 4; i++) { const u = (q.t * 0.16 + i / 4) % 1, r = (0.8 + 2.3 * u) * (1 + 0.7 * k), id = m.id(); m.push().move(1.6 * u * (q.wx || 1) + 0.4 * Math.sin(i * 2 + u * 5), 6.4 + 10 * u, 0); m.lathe([[r * 0.6, -r * 0.7], [r, 0], [r * 0.6, r * 0.7], [0, r * 0.9]], q.near ? 7 : 5, { ...LIGHT(0.5 * (1 - u) * Math.min(1, u * 6), 0.7), id }); m.pop(); } m.pop();
    // дверь: жалюзи светятся изнутри, знак, табличка, щеколда
    { const g = (q.night ? 0.5 : 0.3) + 0.1 * Math.sin(q.t * 2.6) + 0.5 * k; m.quad([-3.4, 3, D + 0.4], [3.4, 3, D + 0.4], [3.4, 7, D + 0.4], [-3.4, 7, D + 0.4], LIGHT(g, 0.6)); }
    once(m, q, 'l23/дверь', m => { m.box(-4.9, 1.2, D, 4.9, 20.4, D + 0.3, { ...S(T(0.3)), id: m.id() }); m.box(-4.4, 1.6, D + 0.3, 4.4, 20, D + 0.36, { ...S(T(0.42)), id: m.id() }); for (let i = 0; i < 6; i += q.near ? 1 : 2) m.box(-3.6, 2.8 + i * 0.75, D + 0.41, 3.6, 3.16 + i * 0.75, D + 0.5, { ...S(T(0.24)), id: m.id() });
    { const a = { ...INK, id: m.id() }; disc(m, on, 0, 17.4, 2.15, PAPER, 18, 0.05); for (let s = 0; s < 3; s++) { const A = Math.PI / 2 + s * TAU / 3, B = u => A - Math.PI / 6 + u * Math.PI / 3; for (let i = 0; i < 3; i++) { const P = (u, r) => on(Math.cos(B(u)) * r, 17.4 + Math.sin(B(u)) * r, 0.1); m.quad(P(i / 3, 0.62), P(i / 3, 1.8), P((i + 1) / 3, 1.8), P((i + 1) / 3, 0.62), a); } } disc(m, on, 0, 17.4, 0.36, a, 8, 0.1); }
    { const x = 0, y = 11.2, w = 8, h = 5.2; m.box(x - w / 2, y - h / 2, D + 0.36, x + w / 2, y + h / 2, D + 0.56, { ...PAPER, id: m.id() }); const p = (u, v, up = 0) => on(x + u, y + v, 0.24 + up), a = { ...INK, id: m.id() }; stroke(m, p, [[-3.75, -2.35], [3.75, -2.35], [3.75, 2.35], [-3.75, 2.35], [-3.75, -2.35]], 0.12, a, 0.02);
      if (q.near) { setType(m, p, 'СЕКТОР 7-G', a, { face: 'poster', h: 1.2, x: 0, y: 0.75, align: 'c', n: 0.03 }); setType(m, p, 'ЯДЕРНЫЙ РЕАКТОР', a, { face: 'poster', h: 0.66, x: 0, y: -0.45, align: 'c', n: 0.03 }); setType(m, p, 'ОБЕД С 12:00 ДО 13:00', a, { face: 'poster', h: 0.56, x: 0, y: -1.65, align: 'c', n: 0.03 }); } else { patch(m, p, -3.3, 0.8, 3.3, 1.8, a, 0.03); patch(m, p, -3.2, -0.4, 3.2, 0.1, a, 0.03); patch(m, p, -3.2, -1.6, 3.2, -1.15, a, 0.03); } } });
    m.push().move(4.5, 8.2, D + 0.6).rotZ(0.5 * kick(q, 0.1, 0.5)); m.box(-1.2, -0.25, 0, 1.3, 0.25, 0.3, { ...S(TIN), id: m.id() }); m.pop(); m.pop();
    // крыльцо и коробка
    m.box(-5, -3, D + 0.8, 5, 0.9, D + 5.6, { ...S(T(0.56)), id: m.id() }); m.push().move(1.6, 0.95, 9.2).rotY(-0.22); const box = w => { const a = { ...PAPER, id: m.id() }; for (let i = 0; i < 6; i++) if (i !== 1) disc(m, (x, z, up) => [x, 0.1 + up, z], -1.8 + 1.8 * (i % 3), -0.9 + 1.8 * Math.floor(i / 3), w * (0.2 + 0.3 * roll(i, 4)), a, 5, 0.02); ring(m, (x, z, up) => [x, 0.1 + up, z], 0, -0.9, 0.62, 0.24, a, 10, 0.03); };
    if (q.ash) { cinders(m, 2.4, 5); m.move(0, 0.05, 0); ring(m, (x, z, up) => [x, 0.1 + up, z], 0, -0.9, 0.62, 0.24, PAPER, 10, 0.03); } else { m.box(-2.9, 0, -2, 2.9, 0.08, 2, { ...T(0.5), id: m.id() }); for (const [a, b, c, d] of [[-2.9, 1.9, 2.9, 2], [-2.9, -2, 2.9, -1.9], [-2.9, -1.9, -2.8, 1.9], [2.8, -1.9, 2.9, 1.9]]) m.box(a, 0, b, c, 1, d, { ...T(0.8), id: m.id() }); m.push().move(0, 1, -2).rotX(-0.35); m.box(-2.9, 0, -0.08, 2.9, 3.9, 0, { ...T(0.8), id: m.id() }); m.pop(); box(1); }
    m.pop();
  },
};

// ── l26 ── строительный забор в три щита, третий упал; паспорт объекта под плёнкой: дом нарисован, срок переправлен четырнадцать раз. За забором колышки, верёвка и половик у входа
const PLOT = { x0: -8, x1: 25, z0: -9, z1: -32, d0: 10, d1: 16 };
const l26 = {
  r: 20, size: 18, eye: q => (q.ash ? [8, 1, -20] : [0, 13, 0]), reach: 84, view: 190, hit: 'plank', soft: 1.6, before: 0.8, tag: { p: [5.9, 8.9, 0.9] }, tagAsh: q => flatTag(q, 13.4, -17, -0.35), feet: q => (q.ash ? [] : Array.from({ length: 8 }, (_, i) => [-18.5 + i * 3.6, 0, 1.9])),
  paper: { look: { w: 10.4, h: 7.6, curl: 0 }, words: null, held: pose(0, 13.2, 0.72), ash: q => flatOn(q, 8, -20, 10.4, 7.6, 0.16, 0.05),
    draw(m0, on, q) { once(m0, q, 'l26', m => { const a = { ...INK, id: m.id() }, L = (P, w = 0.1) => stroke(m, on, P, w, a); L([[-4.9, -3.5], [4.9, -3.5], [4.9, 3.5], [-4.9, 3.5], [-4.9, -3.5]], 0.12); L([[0.9, -3.5], [0.9, 3.5]]);
      // дом: пять этажей, подъезд
      L([[-4.2, -2.4], [-4.2, 2], [-0.8, 2], [-0.8, -2.4]]); L([[-4.2, 2], [-3.6, 2.6], [-0.2, 2.6], [-0.8, 2]]); L([[-0.2, 2.6], [-0.2, -2], [-0.8, -2.4]]); L([[-4.8, -2.4], [0.7, -2.4]]); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) if (j || i !== 1) patch(m, on, -3.95 + i * 0.82, -2 + j * 0.8, -3.5 + i * 0.82, -1.52 + j * 0.8, a); patch(m, on, -3.2, -2.4, -2.6, -1.5, a);
      // сроки: четырнадцать зачёркнуты, пятнадцатый — пока нет
      for (let i = 0; i < 15; i++) { const y = 3.05 - i * 0.43, w = 2.2 + 0.7 * roll(i, 2); patch(m, on, 1.4, y - 0.09, 1.4 + w, y + 0.09, a); if (i < 14) stroke(m, on, [[1.2, y - 0.12 + 0.2 * roll(i, 3)], [1.7 + w, y + 0.16 - 0.24 * roll(i, 5)]], 0.1, a, 0.07); }
      for (const [x, y] of [[-4.6, 3.2], [4.6, 3.2], [-4.6, -3.2], [4.6, -3.2]]) disc(m, on, x, y, 0.24, IRON, 6, 0.14); }); } },
  build(m, q) {
    // колышки и верёвка: там, где дом. Вход оставлен, и половик постелен
    const y = (x, z) => g0(q, x, z), { x0, x1, z0, z1, d0, d1 } = PLOT, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, P = [[d0, z0], [(x0 + d0) / 2, z0], [x0, z0], [x0, zm], [x0, z1], [xm, z1], [x1, z1], [x1, zm], [x1, z0], [d1, z0]], pid = m.id();
    for (const [x, z] of P) { m.tube([[x, y(x, z) - 1, z], [x + 0.2, y(x, z) + 5.2, z]], 0.22, 4, { ...soot(T(0.62), q), id: pid }); if (!q.ash) m.box(x - 0.2, y(x, z) + 4.6, z - 0.4, x + 0.7, y(x, z) + 5.5, z + 0.4, { ...PAPER, id: pid, skip: q.near ? '' : 'dlrb' }); }
    if (!q.ash) { const rid = m.id(); for (let i = 0; i + 1 < P.length; i++) rope(m, [P[i][0], y(...P[i]) + 3.8, P[i][1]], [P[i + 1][0], y(...P[i + 1]) + 3.8, P[i + 1][1]], 0.3, 0.1, { ...PAPER, id: rid }, q.near ? 3 : 1); const mz = z0 + 2.2, a = y(d0, mz) + 0.16, b = y(d1, mz) + 0.16; m.quad([d0 + 0.4, a, mz + 1.6], [d1 - 0.4, b, mz + 1.6], [d1 - 0.4, b, mz - 1.6], [d0 + 0.4, a, mz - 1.6], { ...INK, id: m.id() }); { const id = m.id(); for (let i = 0; i < 4; i++) { const u = d0 + 1 + i * 1.12, yy = mix(a, b, i / 4) + 0.05; m.quad([u, yy, mz + 1.2], [u + 0.5, yy, mz + 1.2], [u + 0.5, yy, mz - 1.2], [u, yy, mz - 1.2], { ...PAPER, id }); } } }
    // щиты: доски врозь; третий упал лицом вниз, планками вверх
    for (const [cx, yaw, s] of [[-13.1, 0.12, 1], [0, 0, 2], [17.4, 0.3, 3]]) { const down = s === 3, bz = cx ? -0.8 : 0; m.push(); if (down) { const gy = Math.max(bed(q, 10, 26, 0, 6), bed(q, 14, 28, 6, 20)) + 0.7; m.move(cx, q.ash ? 0 : gy, 1.6).rotY(yaw); if (!q.ash) m.rotX(-FLAT - 0.02); } else m.move(cx, 0, bz).rotY(yaw); const gy = down ? 0 : Math.min(y(cx - 6, 0), y(cx + 6, 0)); if (!down) for (const x of [-5.4, 5.4]) m.box(x - 1.1, gy - 1, -1.6, x + 1.1, gy + 1.5, 1.3, { ...soot(T(0.66), q), id: m.id() }); if (q.ash) { m.push().move(0, y(cx, 0), 0); cinders(m, 4, s); m.pop(); m.pop(); continue; }
      for (let i = 0; i < 5; i++) { if (down && i === 3) continue; const x = -6.3 + i * 2.54, h = 18.4 + 1.3 * roll(s, i), o = { ...T(0.36 + 0.16 * roll(s + 4, i)), id: m.id() }; m.box(x, gy + 0.7, 0, x + 2.4, h, 0.5, { ...o, skip: q.near ? '' : 'dlb' }); } for (const yy of [4.2, 15.6]) if (q.near || down) m.box(-6.4, yy, -0.7, 6.4, yy + 1.5, 0, { ...OLD, id: m.id() }); m.pop(); }
    // плёнка: край и блики; хлопает
    if (!q.ash) { const f = 0.25 + (q.near && !q.calm ? 0.1 * Math.sin(q.t * 5.2) * (0.4 + q.wind) : 0) + 2.1 * kick(q, 0, 0.5) + 0.7 * kick(q, 0.5, 0.85), z = (x, yy) => 0.9 + f * Math.max(0, 1 - (x / 5.6) ** 2) * (0.45 + 0.55 * Math.max(0, (13.2 - yy) / 4 + 0.2)) + f * 0.5 * Math.max(0, x / 5.6) * Math.max(0, (13.4 - yy) / 4.2), on = (x, yy) => [x, yy, z(x, yy)], b = { ...PAPER, id: m.id() }, W = 5.7, y1 = 9, y2 = 17.5, E = [[-W, y1], [-W / 2, y1], [0, y1], [W / 2, y1], [W, y1], [W, 12], [W, 15], [W, y2], [0, y2], [-W, y2], [-W, 13], [-W, y1]]; stroke(m, on, E, 0.1, b); if (q.near) for (const P2 of [[[2.6, 16.8], [3.8, 14.4], [4.4, 12]], [[3.4, 16.9], [4.6, 14.3]], [[-5, 10.4], [-4.2, 9.5]]]) stroke(m, on, P2, 0.13, b); }
  },
};

// ── l32 ── холодильник посреди поля, вилка на земле. Дверца приоткрыта, внутри темно и пусто; распорядок держат четыре магнита
const FR = { W: 10.8, H: 23, D: 9.4 }, FR_DOOR = arch(0, 0, FR.W, FR.H - 2.4, 2.8, 4), FR_BODY = arch(-FR.W / 2, 1.4, FR.W / 2, FR.H, 2.8, 4), FR_IN = arch(-FR.W / 2 + 1, 3, FR.W / 2 - 1, FR.H - 1.2, 2, 3);
// приоткрыта на палец; тронешь — отойдёт и захлопнется, а потом сама отстанет снова
const doorOf = q => { const a = 0.26 + sway(q, 0.03, 0.5), t = q.open, wide = 1.05; if (t < 0) return a; if (t < 0.42) return mix(0.26, wide, ease(t, 0, 0.42)); if (t < 0.64) return wide * (1 - ((t - 0.42) / 0.22) ** 2); if (t < 0.8) return 0.09 * Math.sin((t - 0.64) / 0.16 * Math.PI); return t < 2.2 ? 0 : 0.26 * ease(t, 2.2, 3.8); };
const onDoor = (a, x, y, z) => { const c = Math.cos(a), s = Math.sin(a); return { p: [-FR.W / 2 + x * c - z * s, y, FR.D / 2 - 1.4 + x * s + z * c], yaw: -a }; };
const l32 = {
  r: 13, size: 13, eye: [0, 15.4, 5], reach: 80, view: 180, hit: 'tin', soft: 1.8, lv: 0.06, before: 1, tag: q => { const g = onDoor(doorOf(q), 9.3, 11, 1.8); return { p: g.p, yaw: g.yaw }; }, tagAsh: q => { const g = onDoor(doorOf(q), 9.3, 11, 1.8); return { p: g.p, yaw: g.yaw }; }, feet: [[-1.6, -0.6, 5.4], [1.6, -0.6, 5.4]],
  build(m, q) {
    const { W, H, D } = FR, a = doorOf(q), EN = { ...T(q.ash ? 0.16 : 0.74), id: 0 }, S = o => soot(o, q), y0 = Math.min(0, bed(q, -5, 5, -4, 4)), slid = q.open >= 0 ? done(q, 0.6, 0.86) : q.got || q.mem.slid ? 1 : 0; if (q.open > 0.6) q.mem.slid = 1; m.move(0, y0, 0);
    for (const s of [-1, 1]) for (const z of [-3.6, 2.6]) m.box(s * 4 - 0.5, -1.6, z - 0.5, s * 4 + 0.5, 1.5, z + 0.5, { ...IRON, id: m.id() });
    slab(m, FR_BODY, -D / 2, D / 2 - 1.5, { ...EN, id: m.id() }, { ...EN, id: undefined }); flatOf(m, FR_IN, D / 2 - 1.47, { ...INK }); for (const y of [8.6, 14.2]) m.box(-W / 2 + 1.1, y, D / 2 - 1.46, W / 2 - 1.1, y + 0.22, D / 2 - 1.4, { ...S(TIN), id: m.id() });
    // дверца со своими осями: петля слева
    m.push(); const g = onDoor(a, 0, 1.6, 0); m.move(...g.p).rotY(g.yaw); slab(m, FR_DOOR, 0, 1.5, { ...EN, id: m.id() }, { ...EN, tone: EN.tone * 0.8, id: undefined }); m.box(0.7, 3, 1.5, W - 0.7, 3.4, 1.62, { ...S(TIN), id: m.id() });
    m.push().move(9.5, 9.4, 1.5); m.box(-0.5, -0.4, 0, 0.5, 0.4, 0.7, { ...S(IRON), id: m.id() }); m.box(-0.42, -0.6, 0.6, 0.42, 3.2, 1.1, { ...S(T(0.7)), id: m.id() }); m.pop();
    // лист под магнитами; нижний правый съезжает, и угол остаётся без него
    leaf(m, q, { at: pose(5, 14.6, 1.6), look: { w: 6, h: 7.6, nx: 4, ny: 4, z: (x, y) => 0.02 + slid * 1.3 * Math.max(0, x / 3 - y / 3.8 - 1.1) ** 1.3 }, draw(m2, on) { const o = { ...INK, id: m2.id() }; ['7:00', '7:15', '7:30', '8:00'].forEach((s, i) => { const y = 2.1 - i * 1.55, w = [2.7, 3.4, 3.2, 2.6][i]; if (q.near) hand(m2, on, s, { x: -2.6, y, h: 0.92, w: 0.17, gap: 1, o }); else patch(m2, on, -2.6, y, -0.9, y + 0.8, o); patch(m2, on, -0.55, y + 0.28, -0.55 + w * 0.92, y + 0.6, o); }); } });
    for (const [x, y, k] of [[2.4, 17.9, 0], [7.6, 17.9, 0], [2.4, 11.4, 0], [7.6, 11.4, 1]]) { m.push().move(x + k * 0.5 * slid, y - k * 2.6 * slid, 1.62).rotX(Math.PI / 2); m.lathe(q.near ? [[0.42, 0], [0.42, 0.3], [0, 0.34]] : [[0.42, 0.2], [0, 0.34]], q.near ? 8 : 5, { ...INK, id: m.id() }); m.pop(); }
    m.pop();
    // шнур и вилка: включать некуда
    if (!q.ash) { const G = (x, z) => g0(q, x, z) - y0 + 0.16; m.tube([[4.6, 3, -4.6], [6.4, G(6.4, -4), -4], [8.6, G(8.6, -0.6), -0.6], [7.4, G(7.4, 3), 3], [9.6, G(9.6, 5.6), 5.6]], 0.17, 4, { ...INK, id: m.id() }); m.push().move(9.6, G(9.6, 5.6), 5.6).rotY(0.7); m.box(-0.6, -0.1, 0, 0.6, 0.7, 1.5, { ...T(0.12), id: m.id() }); for (const s of [-1, 1]) m.box(s * 0.32 - 0.1, 0.2, 1.5, s * 0.32 + 0.1, 0.4, 2.5, { ...PAPER, id: m.id() }); m.pop(); }
  },
};

// ── l36 ── картинка в золочёной раме прислонена к борту грузовика: обезьяна из крупных квадратов, в профиль. На ценнике был миллион; единицу зачеркнули
const APE = ['................', '....xxxxxx......', '...xxxxxxxxx....', '..xxxxxxxxxxx...', '..xxxxxxxxxxxx..', '..xxxxxxxoooo...', '.xxooxxxooeoo...', '.xooooxxooooo...', '.xooxoxxoooooo..', '.xxooxxxooooooo.', '..xxxxxoooooono.', '..xxxxooooooooo.', '..xxxxoommmmmm..', '..xxxxxoooooo...', '.xxxxxxxxoo.....', 'xxxxxxxxxxx.....'];
const l36 = {
  r: 13, size: 13, eye: q => (q.ash ? [0, 1, 4] : [0, 7.4, 1]), reach: 76, view: 170, hit: 'plank', soft: 1.8, before: 0.95, tag: { p: [10.3, 12.2, -2.4] }, tagAsh: q => flatTag(q, 6.2, 7.4, -0.35), feet: q => (q.ash ? [] : [[-10.6, -1.4, 2.4], [-6.4, -1, 2.8], [-2, -0.6, 2.8], [2.5, -0.6, 2.8], [7, -1, 2.8], [11.4, -1.4, 2.4]]),
  paper: { look: { w: 10.6, h: 10.6, curl: 0 }, words: null, held: q => pose(0, g0(q, 0, 2) + 7, 1.02, 0.06, -0.24), ash: q => flatOn(q, 0.4, 4, 10.6, 10.6, 0.16, 0.12),
    draw(m0, on, q) {
      const k = kick(q, 0, 0.9), all = m => { const N = 16, s = 10.2 / N, gap = k > 0 ? 0.02 : 0, INKS = { x: { ...INK, id: m.id() }, e: { ...INK, id: m.id() }, m: { ...INK, id: m.id() }, n: { ...INK, id: m.id() } }, ids = [m.id(), m.id(), m.id()];
      const cell = (i, j, n, c) => { const f = k * (1 + 1.6 * roll(i, j)), dx = (i + n / 2 - N / 2) * s * 0.36 * f, dy = (N / 2 - j - 0.5) * s * 0.36 * f + 1.2 * k * (roll(j, i) - 0.4), a = k * 3 * (roll(i + 3, j) - 0.5), up = 0.05 + 3.4 * f * roll(i, j + 5), cx = (i + n / 2 - N / 2) * s + dx, cy = (N / 2 - j - 0.5) * s + dy, w = n * s / 2 - gap, h = s / 2 - gap, ca = Math.cos(a), sa = Math.sin(a), o = c === 'o' ? { ...PAPER, id: ids[(i + j) % 3] } : INKS[c]; m.quad(...[[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => on(cx + u * ca - v * sa, cy + u * sa + v * ca, up)), o); };
      APE.forEach((row, j) => { for (let i = 0; i < N; i++) { const c = row[i]; if (c === '.') continue; let n = 1; if ((!k && c !== 'o') || (!q.near && c === 'o')) while (i + n < N && row[i + n] === c) n++; cell(i, j, n, c); i += n - 1; } }); }; if (k > 0) all(m0); else once(m0, q, 'l36', all);
    } },
  build(m, q) {
    const y = g0(q, 0, 2); if (q.ash) { m.push().move(0, g0(q, 0, -1), -1); cinders(m, 6, 2); m.pop(); for (const s of [-1, 1]) m.box(s * 8.6 - 0.7, g0(q, s * 8.6, -2) + 0.1, -7, s * 8.6 + 0.7, g0(q, s * 8.6, -2) + 0.4, 5, { ...IRON, id: m.id() }); return; }
    // борт: пять досок, накладки, петли по верху; стоит на ребре, подпёрт колом
    m.push().move(0.6, Math.min(y, g0(q, 12, -2), g0(q, -12, -2)) - 0.4, -2.4).rotY(-0.05).rotX(-0.1); for (let i = 0; i < 5; i++) m.box(-13, i * 2.9, -0.6, 13, i * 2.9 + 2.72, 0.2, { ...T([0.4, 0.5, 0.36, 0.52, 0.42][i]), id: m.id() }); for (const x of [-9.6, 0, 9.6]) { m.box(x - 0.65, -0.2, 0.2, x + 0.65, 14.9, 0.55, { ...IRON, id: m.id() }); m.push().move(x, 15, 0).rotZ(Math.PI / 2); m.lathe([[0.6, -1.1], [0.6, 1.1]], 6, { ...RUST, cap: 'ud', id: m.id() }); m.pop(); } m.pop(); m.tube([[6, 11, -3.8], [7, g0(q, 7, -10), -10]], 0.4, 5, { ...OLD, id: m.id() });
    // рама: пояс за поясом, на ус
    m.push(); at(m, pose(0, y + 7, 1, 0.06, -0.24)); const ringOf = (r0, z0, r1, z1, o) => { const id = m.id(), id2 = m.id(); for (let k = 0; k < 4; k++) { m.push().rotZ(k * Math.PI / 2); m.quad([-r0, -r0, z0], [r0, -r0, z0], [r1, -r1, z1], [-r1, -r1, z1], { ...o, id: k & 1 ? id : id2 }); m.pop(); } };
    ringOf(7.4, -0.3, 7.4, 0.8, T(0.3)); ringOf(7.4, 0.8, 6.9, 1.4, T(0.84)); ringOf(6.9, 1.4, 6.5, 0.8, INK); ringOf(6.5, 0.8, 5.7, 1, PAPER); ringOf(5.7, 1, 5.3, 0.1, T(0.36)); flatOf(m, [[-7.4, -7.4], [7.4, -7.4], [7.4, 7.4], [-7.4, 7.4]], -0.3, OLD);
    if (q.near) { const id = m.id(); for (let k = 0; k < 4; k++) { m.push().rotZ(k * Math.PI / 2); for (let i = -2; i <= 2; i++) disc(m, wall(0.94), i * 2.35, -6.1, 0.24, { ...INK, id }, 6, 0.04); m.pop(); } }
    // ценник на нитке
    m.push().move(-8.2, 5.4, 1.5).rotZ(0.1 + sway(q, 0.05, 1.1)); m.tube([[1.2, 2.2, -0.2], [0, 0, 0.1]], 0.07, 3, { ...PAPER, id: m.id() }); m.poly([[-3, -2.6, 0.1], [3, -2.6, 0.1], [3, -0.6, 0.1], [2.4, 0, 0.1], [-2.4, 0, 0.1], [-3, -0.6, 0.1]], { ...PAPER, id: m.id() }); const on = wall(0.1); if (q.near) hand(m, on, '1000000', { x: 0.15, y: -2.05, h: 1.16, w: 0.15, gap: 1, align: 'c' }); else { patch(m, on, -2.4, -2, -2.1, -0.9, INK); patch(m, on, -1.5, -2, 2.5, -0.95, INK); } stroke(m, on, [[-2.85, -2.2], [-1.5, -0.7]], 0.2, INK, 0.08); m.pop(); m.pop();
  },
};

// ── l43 ── карта на щите у «Вавилона»: девять кругов, лучи, точка в середине. Внизу сорок семь столов — все нарисованы одинаково
let peel43 = 0;
const l43 = {
  r: 12, size: 12, eye: q => (q.ash ? [0, 1, 2] : [0, 14.6, 0]), reach: 74, view: 160, hit: 'plank', soft: 1.4, before: 0.85, tag: { p: [6.6, 9.6, 0.9] }, tagAsh: q => flatTag(q, 5.4, 6, 0.35), feet: q => (q.ash ? [] : [[-5.4, 0, 1.4], [-1.8, 0, 1.4], [1.8, 0, 1.4], [5.4, 0, 1.4]]),
  paper: { look: { w: 9.8, h: 12.8, nx: 7, ny: 8, z: bent((x, y) => 0.03 + 0.012 * Math.abs(x / 5) + peel43 * 4.4 * Math.max(0, x / 4.9 + y / 6.4 - 1) ** 1.5, 9.8, 12.8, 7, 8) }, words: null, held: q => { peel43 = 0.06 + 1.1 * kick(q, 0, 0.8); return pose(0, 14.8, 0.66); }, ash: q => flatOn(q, 0.6, 3, 9.8, 12.8, 0.16, -0.1),
    draw(m0, on, q) { const all = m => {
      const a = { ...INK, id: m.id() }, CY = 0.55, N = q.near ? 9 : 5, n = q.near ? 24 : 12; stroke(m, on, [[-4.55, -6.05], [4.55, -6.05], [4.55, 6.05], [-4.55, 6.05], [-4.55, -6.05]], 0.1, a); for (let r = 1; r <= N; r++) ring(m, on, 0, CY, 4.25 * r / N, 0.075, a, n); for (const A of [0.3, 1.9, 2.75, 4.1, 5.3]) stroke(m, on, [[Math.cos(A) * 0.35, CY + Math.sin(A) * 0.35], [Math.cos(A + 0.1) * 2.2, CY + Math.sin(A + 0.1) * 2.2], [Math.cos(A - 0.04) * 4.4, CY + Math.sin(A - 0.04) * 4.4]], 0.17, a, 0.06); disc(m, on, 0, CY, 0.3, a, 8, 0.07);
      if (q.near) for (let i = 0; i < 46; i++) { const r = 4.25 * (1 + Math.floor(i / 5.2)) / 9 - 0.03, A = i * 2.4 + roll(i, 3), s = 0.09 + 0.09 * roll(i, 4), x = Math.cos(A) * r, y = CY + Math.sin(A) * r; patch(m, on, x - s, y - s, x + s, y + s, a, 0.06); }
      if (q.near) { hand(m, on, 'все объекты', { x: 0, y: 5.05, h: 0.92, w: 0.16, align: 'c', o: a }); for (let i = 0; i < 47; i++) { const x = -4 + (i % 16) * 0.533, y = -4.6 - Math.floor(i / 16) * 0.46; patch(m, on, x - 0.15, y - 0.12, x + 0.15, y + 0.12, a); } } else { patch(m, on, -2.6, 5.05, 2.6, 5.55, a); for (const y of [-4.6, -5.06, -5.52]) patch(m, on, -4.1, y - 0.1, y < -5.4 ? 3.6 : 4.1, y + 0.1, a); }
      for (const [x, y] of [[-4.4, 6], [4.4, 6], [-4.4, -6], [4.4, -6]]) disc(m, on, x, y, 0.3, IRON, 7, 0.16);
    }; if (peel43 > 0.061) all(m0); else once(m0, q, 'l43', all); } },
  build(m, q) {
    if (q.ash) { for (const s of [-1, 1]) { m.push().move(s * 5.2, g0(q, s * 5.2, 0), 0); cinders(m, 2, 3 + s); m.pop(); } return; }
    for (const s of [-1, 1]) m.box(s * 5.6 - 0.55, -2, -0.9, s * 5.6 + 0.55, 22.6, 0.1, { ...OLD, id: m.id() }); m.box(-6.8, 7, 0.1, 6.8, 22, 0.55, { ...T(0.5), id: m.id() }); m.box(-7.3, 22, -1.2, 7.3, 22.7, 1.5, { ...T(0.4), id: m.id() }); m.tube([[-5.6, 3, -0.4], [5.6, 5.6, -0.4]], 0.35, 4, { ...OLD, id: m.id() });
  },
};

// ── l48 ── бетонная плита у дороги: ряд слов ржавым гвоздём, и последнее слово — уже не царапина, а мох
const PLATE = [[-18, -2.5], [17, -2.5], [17.3, 3.4], [18.6, 7.8], [16.8, 10.2], [17.2, 12.6], [11.4, 13.6], [9.6, 15.2], [-3, 15], [-11, 15.6], [-17.4, 14.6], [-18.5, 8]];
const MOX = (() => { const L = [], k = 3 / 3.8; let u = 0; for (const ch of 'мох') { const g = GLYPH[ch]; for (const P of g) for (let i = 0; i + 3 < P.length; i += 2) { const d = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]) * k, n = Math.max(1, Math.round(d / 0.62)); for (let j = 0; j <= n; j++) L.push([(u + mix(P[i], P[i + 2], j / n)) * k, mix(P[i + 1], P[i + 3], j / n) * k]); } u += wideOf(g) + 1.7; } const seen = new Set(); return L.filter(([x, y]) => { const c = Math.round(x * 2.2) + ':' + Math.round(y * 2.2); return !seen.has(c) && seen.add(c); }).map(([x, y], i) => [x, y, 0.42 + 0.2 * roll(i, 2)]); })();
const l48 = {
  r: 18, size: 16, eye: q => [0, 7.6, 1], reach: 80, view: 180, hit: 'stone', soft: 1.2, lv: 0.035, before: 0.7, tag: { p: [11.6, 4.9, 1.3] }, tagAsh: { p: [11.6, 4.9, 1.3] }, feet: [[-15, 0, 2.8], [-10, 0, 2.8], [-5, 0, 2.8], [0, 0, 2.8], [5, 0, 2.8], [10, 0, 2.8], [15, 0, 2.8]],
  build(m, q) {
    const Z = 1.4, on = wall(Z), y0 = Math.min(0, bed(q, -17, 17, -1, 2) - 0.4), up48 = kick(q, 0, 1.4), grow = 1 + 0.26 * up48 + (q.got ? 0.08 : 0); m.move(0, y0, 0); m.push().rotX(-0.07);
    once(m, q, 'l48', m => { const id = m.id(); slab(m, PLATE, -Z, Z, soot(T(0.56), q, 0.2), soot(T(0.4), q, 0.4));
      for (const x of [-6.2, 6.4]) m.quad([x, -2, Z + 0.03], [x + 0.18, -2, Z + 0.03], [x + 0.18, 14.4, Z + 0.03], [x, 14.4, Z + 0.03], { ...soot(T(0.2), q), id }); for (let i = 0; i < (q.near ? 3 : 1); i++) m.tube([[10.6 + i * 2.4, 13.4 - i * 0.6, 0], [11 + i * 2.7, 16 - i * 0.7, 0.4], [12.2 + i * 2.7, 17 - i, 1.2]], 0.22, 4, { ...RUST, id: m.id() });
      // ряд: слово, стрелка, слово; у каждого своя сила нажима
      const w = { line: nailed, w: 0.1, dance: 0.18, o: PAPER, dot: 1.15 }, S = (s, x, y, h, fit, seed) => { if (q.near) hand(m, on, s, { ...w, x, y, h, fit, seed }); else hand(m, on, s, { x, y, h, fit, seed, w: 0.12, o: PAPER, dance: 0.18, dot: 1.15, line: stroke }); }; S('.dna → .epub → .apk', -16.4, 10.6, 2.5, 31, 3); S('→ .onnx → .safetensors', -16.4, 6.2, 2.5, 32.4, 5); S('→', -16.4, 1.9, 2.5, 9, 6); });
    const moss = m => { m.push().move(-11.6, 1.5, 0); tufts(m, q.near ? MOX : MOX.filter((_, i) => i % 3 === 0), Z, (q.near ? 1 : 1.6) * grow, q.near); m.pop(); tufts(m, Array.from({ length: q.near ? 22 : 8 }, (_, i) => [-13 + 14 * roll(i, 31), -0.9 + 1.7 * roll(i, 32) ** 2, 0.45 + 0.55 * roll(i, 33)]), Z - 0.1, grow, q.near); }; if (up48 > 0) moss(m); else once(m, q, 'l48/мох' + (q.got ? 1 : 0), moss); m.pop();
    // гвоздь — под последним словом
    m.push().move(1.4, g0(q, 1.4, 5) - y0 + 0.24, 5).rotY(0.42); m.tube([[-2, 0, 0], [1.8, 0, 0]], 0.2, 5, { ...RUST, id: m.id() }); m.tube([[1.8, 0, 0], [2.7, 0, 0]], u => 0.2 * (1 - u), 5, { ...PAPER, id: m.id() }); m.box(-2.2, -0.45, -0.45, -1.95, 0.45, 0.45, { ...RUST, id: m.id() }); m.pop();
  },
};

// ── l57 ── обломок стены с проёмом окна. Углём — строка, ниже, тем же углём, четыре в рифму: прочесть нельзя, видно, что концы сходятся. Без шутки
const RUIN = [[-15, -2.5], [15, -2.5], [15.4, 3], [14.2, 6.5], [15.6, 10], [14.6, 14], [15.2, 17], [13.4, 20.5], [13.8, 22.4], [10.4, 23.6], [8.6, 22.6], [8.6, 18.8], [-5.4, 18.8], [-5.4, 25], [-7.4, 27], [-10.2, 25.8], [-12.6, 27.4], [-15.4, 24], [-14.6, 17], [-15.6, 9], [-14.8, 3]], RUIN_BARE = [[[10.2, -2.5], [15, -2.5], [15.4, 3], [14.2, 6.5], [15.6, 10], [13.4, 8.6], [12.2, 5], [12.6, 2], [10.6, 0.6]], [[-15.4, 24], [-14.6, 17], [-13.2, 19.4], [-11.6, 21.8], [-10.2, 25.8], [-12.6, 27.4]]];
// концы строк: у первой и третьей — один росчерк, у второй и четвёртой — другой. Начала стёрты рукавом
const RHYME = [[0, 0.1, 0.35, 1, 0.7, 0, 1.1, 0.9, 1.5, 0.05, 1.75, 1.9, 2.1, 0.2, 2.5, 0.8, 2.8, 0], [0, 0.8, 0.4, 0, 0.8, 0.9, 1.2, 0, 1.6, 0.9, 1.9, 0, 2.2, -0.9, 2.5, 0.1, 2.8, 0.9]], VERSE = [[-12.4, [5, 2, 6, 3, 4]], [-12.1, [3, 6, 4, 2, 5]], [-12.5, [2, 4, 3, 7, 4]], [-12.2, [6, 3, 2, 5, 4]]];
function scrawl(m, on, x, y, n, w, gone, seed, o, line) { let P = [[x, y + 0.3]]; const k = 0.42, put = () => { if (P.length > 1) line(m, on, P, w, o, 0.05); }; for (let i = 1; i <= n * 2; i++) { const r = roll(seed, i), up = i % 2 ? (r > 0.8 ? 1.6 : 0.62 + 0.4 * r) : (r > 0.86 ? -0.7 : 0.06 + 0.16 * r); if (roll(seed + 7, i) < gone) { put(); P = []; } P.push([x + i * k, y + up]); } put(); return x + n * 2 * k; }
const l57 = {
  r: 17, size: 16, eye: [0, 10.4, 1], reach: 80, view: 180, hit: 'stone', soft: 3, lv: 0.02, before: 0.7, tag: { p: [13, 13.4, 2] }, tagAsh: { p: [13, 13.4, 2] }, feet: [[-13, 0, 2.6], [-8.4, 0, 2.6], [-3.8, 0, 2.6], [0.8, 0, 2.6], [5.4, 0, 2.6], [10, 0, 2.6], [13.6, 0, 2.2]],
  build(m, q) {
    const Z = 1.7, on = wall(Z), y0 = Math.min(0, bed(q, -14, 14, -2, 2) - 0.6), ln = q.near ? coal : pen; m.move(0, y0, 0); once(m, q, 'l57', m => {
    slab(m, RUIN, -Z, Z, or(q, PAPER, INK), soot(T(0.5), q)); for (const P of RUIN_BARE) bricks(m, P, Z + 0.04, { o: soot(T(0.5), q), base: or(q, INK, T(0.02)) }); m.box(-6.2, 18.7, -Z - 0.5, 9.4, 19.5, Z + 1, { ...soot(T(0.72), q), id: m.id() });
    if (!q.ash) { const a = { ...INK, id: m.id() }; for (const P of [[[11.2, 19], [12, 17.4], [11.4, 15.8], [12.4, 14.4], [12.2, 13.2]], [[-14.6, 13.6], [-13.4, 13], [-12.6, 13.4]], [[-5.6, 18.7], [-6.4, 17.7], [-6.2, 17]]]) stroke(m, on, P, 0.08, a); }
    const o = { ...(q.ash ? LIGHT(0.16, 0.8) : INK), id: m.id() }; hand(m, on, 'Писать стихи после —', { x: -11.6, y: 15.2, h: 2.1, w: 0.17, dance: 0.12, seed: 11, o, line: ln, fit: 23 }); hand(m, on, 'варварство', { x: -11.6, y: 12, h: 2.1, w: 0.17, dance: 0.12, seed: 12, o, line: ln });
    VERSE.forEach(([x, W], i) => { const y = 8.7 - i * 2.05; W.forEach((n, j) => { const gone = [0.62, 0.42, 0.2, 0.06, 0][j]; if (q.near || j > 2) x = scrawl(m, on, x, y, n, [0.1, 0.13, 0.17, 0.21, 0.24][j], gone, i * 11 + j, o, ln) + 0.55; else x += n * 0.84 + 0.55; }); const R = RHYME[i % 2], P = []; for (let j = 0; j < R.length; j += 2) P.push([8.1 + R[j], y + R[j + 1]]); ln(m, on, P, 0.3, o, 0.06); });
    });
    if (!q.ash) { crumbs(m, q, Array.from({ length: 8 }, (_, i) => [10.4 + 0.7 * roll(i, 1), 2.7 + 0.6 * roll(i, 2), Z + 0.1, 0.12 + 0.09 * roll(i, 3)]), INK, { out: 1.2, thin: 1, y0 }); m.push().move(5.4, g0(q, 5.4, 4) - y0 + 0.2, 4).rotY(0.5); m.box(-0.9, -0.1, -0.26, 0.9, 0.4, 0.26, { ...INK, id: m.id() }); m.pop(); }
  },
};

// ── l62 ── дверной косяк «Вавилона»: сквозь него видны столы. Сорок семь зарубок снизу вверх, последняя — чуть выше глаз и глубже прочих. Сгорит всё, кроме него
const CUTS = Array.from({ length: 47 }, (_, i) => 3.4 + i * 0.46), DEEP = CUTS[46];
const l62 = {
  r: 14, size: 13, eye: [4.4, 17.4, 1.4], reach: 78, view: 180, hit: 'plank', soft: 1, lv: 0.045, before: 0.9, tag: { p: [8.1, 13.8, 1.9] }, tagAsh: { p: [8.1, 13.8, 1.9] },
  // упоры — стойки, кладка по бокам и распахнутая створка; сам проём свободен: сквозь него и ходят
  pad: 1.2, feet: q => [[-7.1, 0, 1.8], [7.3, 0, 1.9], ...(q.ash ? [] : [[-10.8, -0.1, 1.7], [11.2, -0.1, 1.8], [-6.1, -4, 0.7], [-6.7, -7, 0.7], [-7.4, -10, 0.7], [-7.8, -12, 0.7]])],
  build(m, q) {
    const S = o => soot(o, q, 0.5), WD = { ...S(T(0.62)), id: m.id() }, tid = m.id(), y0 = Math.min(0, bed(q, -8, 8, -1, 1) - 0.4), X = 5.6, D = 1.7; m.move(0, y0, 0);
    m.box(-8.6, -2, -D, -X, 29, D, { ...S(T(0.62)), id: m.id() }); m.box(-9.6, 29, -D - 0.2, 10, 32.2, D + 0.2, { ...S(T(0.62)), id: m.id() }); m.box(-10.4, 32.2, -D - 0.8, 10.8, 33, D + 0.8, { ...S(T(0.5)), id: m.id() }); m.box(-8.6, -2, -D - 0.4, 9, 0.9, D + 0.6, { ...S(T(0.5)), id: m.id() });
    // стойка с зарубками: край — пилой, каждая пятая длиннее; глубже всех — последняя
    m.box(X + 1.1, 0.9, -D, 9, 29, D, WD); m.box(X, 0.9, -D, X + 1.1, CUTS[0] - 0.1, D, { ...WD, id: tid, skip: 'r' }); m.box(X, DEEP + 0.5, -D, X + 1.1, 29, D, { ...WD, id: tid, skip: 'r' });
    for (let i = 0; i < 46; i++) { const a = CUTS[i] + 0.1, b = CUTS[i + 1] - (i === 45 ? 0.36 : 0.1); if (q.near) m.box(X, a, -D, X + 1.1, b, D, { ...WD, id: tid, skip: 'rb' }); else if (i % 2 === 0) m.quad([X, a, D], [X + 1.1, a, D], [X + 1.1, b + 0.2, D], [X, b + 0.2, D], { ...WD, id: tid }); }
    const cut = { ...INK, id: m.id() }; for (let i = 0; i < 46; i += q.near ? 1 : 5) { const y = CUTS[i], x = i % 5 === 4 ? X + 2.4 : X + 1.5 + 0.2 * roll(i, 4); m.quad([X + 1, y - 0.12, D + 0.03], [x, y - 0.03, D + 0.03], [x, y + 0.03, D + 0.03], [X + 1, y + 0.12, D + 0.03], cut); }
    m.tri([X - 0.02, DEEP - 0.46, D + 0.04], [X + 3, DEEP + 0.06, D + 0.04], [X - 0.02, DEEP + 0.56, D + 0.04], cut); m.tri([X, DEEP - 0.44, D + 0.08], [X + 2.6, DEEP - 0.02, D + 0.08], [X, DEEP - 0.04, D + 0.08], { ...PAPER, id: m.id() });
    for (const y of [6, 24]) { m.box(-X - 1.1, y, D, -X, y + 2.6, D + 0.16, { ...S(T(0.34)), id: m.id() }); m.tube([[-X, y - 0.2, D + 0.16], [-X, y + 2.8, D + 0.16]], 0.24, 5, { ...S(IRON), id: m.id() }); }
    if (q.ash) return;
    // створка распахнута; по бокам ещё держится кладка — до огня
    m.push().move(-X, 1.1, -D).rotY(1.78); m.box(0, 0, -0.4, 11, 27.6, 0.4, { ...T(0.4), id: m.id() }); for (const s of [-1, 1]) for (const [a, b, c, d] of [[1.4, 2, 9.6, 11], [1.4, 13.6, 9.6, 25.6]]) m.quad(...[[a, b], [c, b], [c, d], [a, d]].map(([u, v]) => [u, v, s * 0.44]), { ...(b > 12 ? INK : T(0.3)), id: m.id() }); m.pop();
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const y = -1 + i * 2.75, w = 1.2 + 3 * roll(i, 3 + s); if (s < 0 ? y < 21 && roll(i, 8) > 0.16 : i < 2 || i > 8) m.box(s < 0 ? -8.6 - w : 9, y, -1.5, s < 0 ? -8.6 : 9 + w, y + 2.5, 1.3, { ...T(0.42 + 0.14 * roll(i, 1 + s)), id: m.id() }); }
    crumbs(m, q, [[X + 0.6, DEEP, 2.1, 0.66], [X + 0.3, DEEP, 2.1, 0.36], [X + 0.9, DEEP, 2, 0.28]], PAPER, { span: 0.12, out: 3.2, thin: 0.2, y0 });
  },
};

// ── l65 ── афишная тумба. Три звезды по углам, четвёртого угла будто и не было; над колпаком — голый штырь
const TUM = 5.2;
const star = (m, on, x, y, r, o, up) => { const a = { ...o, id: o.id ?? m.id() }, P = k => { const A = Math.PI / 2 + k * Math.PI / 5, R = k % 2 ? r * 0.4 : r; return [x + Math.cos(A) * R, y + Math.sin(A) * R]; }; for (let k = 0; k < 10; k += 2) m.quad(on(x, y, up), on(...P(k + 9), up), on(...P(k), up), on(...P(k + 1), up), a); };
const wrap = (x, y) => Math.sqrt(TUM * TUM - x * x) - TUM + 0.12;
function bill(m, on, q, under) {
  const a = { ...INK, id: m.id() }; if (!under) { stroke(m, on, [[-4.1, -5.8], [0, -5.8], [4.1, -5.8]], 0.14, a); for (const x of [-4.1, 4.1]) stroke(m, on, [[x, -5.8], [x, 5.8]], 0.14, a); stroke(m, on, [[-4.1, 5.8], [0, 5.8], [4.1, 5.8]], 0.14, a); for (const [x, y] of [[-3.05, 4.7], [-3.05, -4.7]]) star(m, on, x, y, 0.95, a, 0.05); }
  star(m, on, 3.05, 4.7, 0.95, a, 0.05); if (under) { for (const [y, h, x] of [[1.6, 1.7, 1.2], [-0.4, 1.1, 1.6], [-2, 0.9, 1.9]]) for (let k = 0; k * 0.8 + x < 3.6; k++) patch(m, on, x + k * 0.8, y, x + k * 0.8 + 0.5, y + h, a); return; }
  if (q.near) { setType(m, on, 'ЗВЁЗДЫ', a, { face: 'poster', h: 1.75, x: 0, y: 1.55, align: 'c', fit: 0, n: 0.05 }); setType(m, on, 'ТРИ ВЕЧЕРА', a, { face: 'poster', h: 1.12, x: 0, y: -0.4, align: 'c', n: 0.05 }); setType(m, on, 'ТОЛЬКО У НАС', a, { face: 'poster', h: 0.9, x: 0, y: -1.95, align: 'c', n: 0.05 }); }
  else { hand(m, on, 'ЗВЁЗДЫ', { x: 0, y: 1.55, h: 1.7, w: 0.2, align: 'c', fit: 7.6, o: a, line: stroke }); patch(m, on, -3.5, -0.3, 0, 0.6, a); patch(m, on, 0, -0.3, 3.5, 0.6, a); patch(m, on, -3.3, -1.9, 0, -1.2, a); patch(m, on, 0, -1.9, 3.3, -1.2, a); }
  // шесть рядов: шестой распродан
  for (let j = 0; j < 6; j++) for (let i = 0; i < (q.near ? 9 : 1); i++) { const y = -2.75 - j * 0.42, x = -1.9 + i * 0.475, w = q.near ? 0.36 : 4.2; if (j === 5) patch(m, on, x, y - 0.15, x + w, y + 0.15, a); else if (q.near) { patch(m, on, x, y - 0.15, x + w, y - 0.08, a); } else patch(m, on, x, y - 0.12, x + w, y - 0.04, a); }
}
const l65 = {
  r: 14, size: 12, eye: [0, 12, 5], reach: 80, view: 180, hit: 'bakelite', soft: 1.8, lv: 0.04, before: 0.95, tag: { p: [5.6, 20.9, 3.4], yaw: 0.7 }, tagAsh: { p: [5.6, 20.9, 3.4], yaw: 0.7 }, feet: [[0, 0, 5.8]],
  build(m, q) {
    const S = o => soot(o, q), y0 = Math.min(0, bed(q, -5, 5, -5, 5) - 0.4), n = q.near ? 18 : 11; m.move(0, y0, 0); once(m, q, 'l65', m => { m.lathe([[6.4, -3], [6.4, 1.3], [5.7, 2]], n, { ...S(T(0.4)), smooth: true, cap: '', id: m.id() }); m.lathe([[TUM, 2], [TUM, 21]], n, { ...S(T(0.5)), smooth: true, id: m.id() }); m.lathe([[TUM, 20.4], [6.2, 21], [6.4, 21.8], [5.9, 22.3]], n, { ...S(T(0.8)), smooth: true, id: m.id() });
    m.lathe([[5.9, 22.3], [5.2, 24.4], [3.5, 26.2], [1.5, 27.3], [0.7, 28.4]], n, { ...S(T(0.3)), smooth: true, id: m.id() }); m.lathe([[0.4, 28.2], [0.95, 28.9], [0.95, 29.3], [0.3, 30]], q.near ? 9 : 5, { ...S(T(0.8)), smooth: true, id: m.id() }); m.tube([[0, 29.8, 0], [0, 33, 0]], 0.17, 4, { ...S(T(0.7)), id: m.id() });
    // обрывки прежних афиш по бокам
    for (const [A, y, w, h, s] of [[1.75, 12.6, 5.6, 8.6, 3], [3.1, 10.8, 6.4, 9.6, 5], [-1.8, 13.8, 6, 7.4, 8]]) { if (!q.near && A > 3) continue; m.push().rotY(A).move(0, y, TUM); const on = sheet(m, { w, h, nx: 6, ny: 4, seed: s, torn: 'lrtb', face: S(T(0.86)), z: (x, yy) => wrap(x, yy) - 0.05 }); if (q.near) for (let k = 0; k < 4; k++) patch(m, on, -w * 0.32, h * 0.24 - k * 1.2, w * (0.05 + 0.25 * roll(s, k)), h * 0.24 + 0.6 - k * 1.2, S(INK)); m.pop(); } });
    // наша: край отходит, под ним — точно такая же
    const up = kick(q, 0, 1), P = 0.05 + up; m.push().move(0, 11.7, TUM); const ours = m => { if (up > 0) { const on = sheet(m, { w: 9.2, h: 12.8, nx: 8, ny: 2, z: (x, y) => wrap(x, y) }); bill(m, on, q, true); } const on = sheet(m, { w: 9.2, h: 12.8, nx: q.near ? 9 : 6, ny: q.near ? 5 : 1, z: !q.near ? (x, y) => wrap(x, y) + 0.06 : bent((x, y) => wrap(x, y) + 0.06 + P * 5.4 * Math.max(0, (x + 0.6) / 5.2) ** 1.8 * (0.35 + 0.65 * Math.max(0, 0.5 - y / 12.8)), 9.2, 12.8, 9, 5) }); bill(m, on, q); }; if (up > 0) ours(m); else once(m, q, 'l65/афиша', ours); m.pop();
  },
};

// ── l77 ── кирпичная стенка в пять рядов, чья-то работа; к ней под углом — доска с описью. Мох приклеил доску, лист и нижнюю строку
const DAMP = { ...T(0.3), code: C.GROUND }, GREEN = Array.from({ length: 58 }, (_, i) => { const y = 3.5 * roll(i, 51) ** 1.7; return [-4.4 + 8.6 * roll(i, 52) ** (1 - 0.4 * y / 3.4), -0.6 + y, 0.34 + 0.36 * roll(i, 53) * (1 - 0.2 * y)]; });
const l77 = {
  r: 14, size: 13, eye: [2.6, 6.4, 4], reach: 76, view: 170, hit: 'stone', soft: 1.6, before: 0.8, tag: { p: [-7.4, 10, 1.8] }, tagAsh: { p: [-7.4, 10, 1.8] }, feet: [[-11, 0, 2.4], [-6.6, 0, 2.4], [-2.2, 0, 2.4], [2.2, 0, 3], [6.6, 1.4, 3.6], [11, 0, 2.4]],
  build(m, q) {
    const y0 = Math.min(0, bed(q, -13, 13, -1, 1) - 0.5), L = 5.2, H = 2.36, S = o => soot(o, q); m.move(0, y0, 0); once(m, q, 'l77', m => { m.box(-13, -2.5, -1.25, 13, 5 * H - 0.5, 1.25, { ...INK, id: m.id() });
    for (let j = 0; j < 5; j++) { let x = -13; for (let i = 0; x < 12.9; i++) { const w = j % 2 && i === 0 ? L / 2 : Math.min(L, 13 - x), e = 0.12 * roll(i, j); m.box(x + 0.14, j * H + 0.13, -1.5 - e, x + w - 0.14, (j + 1) * H - 0.13, 1.45 + e, { ...S(T(0.5 + 0.16 * roll(j, i + 4))), id: m.id(), skip: q.near ? 'd' : 'dlrb' }); x += w; } } });
    m.push().move(4.6, 0, 6.4).rotY(-0.3).rotX(-0.4); once(m, q, 'l77/доска', m => { const W1 = q.ash ? T(0.05) : null; for (let i = 0; i < 3; i++) m.box(-5 + i * 3.36, -1.2, -0.6, -5 + i * 3.36 + 3.26, 12.4 + 0.5 * roll(i, 3) - (q.ash ? 1.4 * roll(i, 7) : 0), 0, { ...(W1 || T([0.42, 0.34, 0.46][i])), id: m.id() });
    leaf(m, { ...q, calm: true }, { at: pose(0, 6.4, 0.12, 0, 0, 0.03), look: { w: 7.4, h: 9.6, curl: 0.12 }, draw(m2, on) { const a = { ...INK, id: m2.id() }; if (q.near) setType(m2, on, 'Опись произведённого.', a, { face: 'sign', h: 0.52, x: -3.2, y: 3.6, n: 0.04 }); else patch(m2, on, -3.2, 3.6, 3.1, 4, a); stroke(m2, on, [[-3.2, 3.2], [3.2, 3.2]], 0.09, a); [[1.7, 2.5], [2.2, 3.1], [1.6, 2.2], [0.8, 3], [3.2, 2.2], [1.8, 2.6]].forEach(([l, r], i) => { const y = 2.3 - i * 0.92; patch(m2, on, -3.2, y, -3.2 + l, y + 0.3, a); patch(m2, on, 3.2 - r * 0.92, y, 3.2, y + 0.3, a); }); stroke(m2, on, [[-3.2, -3.4], [-1.7, -3.4]], 0.3, a); } }); });
    // мох: идёт волной снизу, когда тронут; а так — стоит
    const w = q.open < 0 || q.open > 1 ? 0 : q.open, G = q.near ? GREEN : GREEN.filter((_, i) => i % 3 === 0), moss = m => { const id = m.id(); for (const [x, y, s] of G) { const k = 1 + 0.85 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (w - 0.05 - (y + 0.5) * 0.09) / 0.45)))), r = s * k * (q.near ? 1 : 1.5); m.push().move(x, y, 0.16).rotX(Math.PI / 2 - 0.3); m.lathe(q.near ? [[r, -0.1], [r * 0.78, r * 0.6], [0, r * 0.95]] : [[r, 0], [0, r]], q.near ? 5 : 4, { ...DAMP, id }); m.pop(); } }; if (w > 0) moss(m); else once(m, q, 'l77/мох', moss); m.pop();
    once(m, q, 'l77/верх', m => { const id = m.id(); for (let i = 0; i < (q.near ? 12 : 4); i++) { const x = 7.6 + 5.2 * roll(i, 61), r = 0.5 + 0.6 * roll(i, 62); m.push().move(x, 5 * H - 0.1, 1.3 - 2.2 * roll(i, 63)); m.lathe([[r, -0.1], [r * 0.7, r * 0.5], [0, r * 0.8]], 5, { ...DAMP, id }); m.pop(); } });
  },
};

// ── l83 ── тантамареска: фанерный герой в плаще, вместо лица дыра в железном ободе. На груди у него пост — сердце вместо эмблемы
const FACE = [0, 25.2, 2.5], HERO = {
  cape: [[-4.4, 21.7], [4.4, 21.7], [7.4, 18.4], [9.4, 12.4], [14.6, 4.4], [10.4, 5.4], [8.4, 1.8], [4.6, 4.4], [0, 2.6], [-5.2, 4.4], [-8.8, 1.6], [-8.6, 9], [-7.6, 16], [-6.2, 20]], torso: [[-2.9, 13.2], [2.9, 13.2], [5.6, 20], [4.4, 21.9], [1.4, 22.6], [-1.4, 22.6], [-4.4, 21.9], [-5.6, 20]],
  legL: [[-6.4, 0.6], [-3, 0.6], [-0.1, 9.6], [-0.1, 11.4], [-3.4, 11.4]], legR: [[3, 0.6], [6.4, 0.6], [3.4, 11.4], [0.1, 11.4], [0.1, 9.6]], bootL: [[-7, 0.4], [-2.8, 0.4], [-1.55, 5], [-5.4, 5.3]], bootR: [[2.8, 0.4], [7, 0.4], [5.4, 5.3], [1.55, 5]], trunk: [[0, 8.8], [3.5, 11.2], [3.1, 13.2], [-3.1, 13.2], [-3.5, 11.2]],
  armL: [[-4.4, 21.9], [-5.9, 20.9], [-10.2, 15.6], [-8.6, 13.7], [-3.3, 13.1], [-3.3, 14.9], [-7.4, 15.9], [-4.8, 18.6]], armR: [[4.4, 21.9], [4.8, 18.6], [7.4, 15.9], [3.3, 14.9], [3.3, 13.1], [8.6, 13.7], [10.2, 15.6], [5.9, 20.9]],
  hair: (() => { const L = []; for (let k = 0; k <= 14; k++) { const A = 0.1 + k / 14 * (Math.PI - 0.2), t = 0.3 + 1.35 * Math.sin(A) ** 1.3 + 1.5 * Math.exp(-(((A - 1.05) / 0.3) ** 2)), R = 3.05 + t; L.push([Math.cos(A - 0.12 * t) * R, 25.2 + Math.sin(A - 0.12 * t) * R]); } for (let k = 0; k <= 8; k++) { const A = Math.PI - 0.24 - k / 8 * (Math.PI - 0.48); L.push([Math.cos(A) * 2.92, 25.2 + Math.sin(A) * 2.92]); } return L; })(),
};
// луна в дыре: неполная, кратеры — у края тени, где их и видно: [к тени, вверх, размер]; парами и столбиком «глаза и рот» не стоят
const MOON = [[0.86, 0.52, 0.46], [0.3, -0.3, 0.24], [1.02, -0.62, 0.3], [0.42, -1.28, 0.36], [0.36, 1.42, 0.27], [-0.12, 0.62, 0.15]];
const rock83 = q => (q.open < 0 ? sway(q, 0.012, 0.7) : 0.085 * Math.exp(-2.2 * q.open) * Math.sin(8.5 * q.open));
const l83 = {
  r: 15, size: 14, eye: q => (q.ash ? [0, 6, 3] : [0, 19, 1]), reach: 80, view: 180, hit: 'plank', soft: 2.2, before: 1, tag: { p: [7.4, 15.4, 0.8] }, tagAsh: q => ({ p: [2.6, 23.6, -0.3] }), feet: q => (q.ash ? [[0, -1, 1.2]] : [[-7, 0, 1.8], [-3, 0, 1.8], [1, 0, 1.8], [5, 0, 1.8], [9, 0, 1.8], [12.6, 0, 1.6], [0, -5.4, 0.8]]),
  paper: { look: { w: 5, h: 5.8, curl: 0.16 }, words: null, held: q => { const a = rock83(q), y = 17.8, z = 1.1; return pose(0, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a), 0, a, 0.03); }, ash: q => pose(1.4, bed(q, -2, 4, 2, 8) + 0.18, 5, 0.2, FLAT),
    draw(m, on, q) { const a = { ...INK, id: m.id() }, H = []; for (let k = 0; k < 16; k++) { const t = k / 16 * TAU; H.push([0.105 * 16 * Math.sin(t) ** 3, 0.75 + 0.105 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } fig(m, on, H.reverse(), a); write(m, on, { text: q.text, near: q.near, ink: 'print', size: 0.5, lead: 0.6, top: -1.35, left: -2, right: 1.2, max: 2, seed: 3 });
      // комментарии отключены: пустое облачко, зачёркнуто
      stroke(m, on, [[1.45, -1.9], [2.15, -1.9], [2.15, -1.3], [1.35, -1.3], [1.35, -2.2]], 0.09, a); stroke(m, on, [[1.15, -2.2], [2.3, -1.1]], 0.12, a, 0.07); } },
  build(m, q) {
    const [fx, fy, fr] = FACE, rim = z => { const P = circle(fx, fy, fr + 0.1, q.near ? 16 : 9).map(([x, y]) => [x, y, z]); m.tube([...P, P[0]], 0.24, q.near ? 5 : 3, { ...soot(TIN, q), id: m.id() }); }, y0 = g0(q, 0, 0); m.move(0, Math.min(0, y0), 0); m.tube([[0, -1, -1.4], [0, fy - fr - 0.2, -0.7]], 0.32, 5, { ...soot(IRON, q), id: m.id() });
    if (q.ash) { rim(-0.6); m.push().move(0, 0, 1); cinders(m, 6, 3); m.pop(); return; }
    m.push().rotX(rock83(q)); m.box(-9, -1, -0.5, 9, 0.8, 0.5, { ...OLD, id: m.id() }); const back = T(0.5), Z = 0.32; slab(m, HERO.cape, -Z, Z, PAPER, back); const fold = { ...INK, id: m.id() }, on = wall(Z); for (const P of [[[-6.4, 18], [-6.9, 10], [-6.4, 4.4]], [[6, 17.6], [7.6, 11], [9.4, 5.6]], [[4.9, 15.2], [6, 9.6], [6.4, 4]], [[7.4, 14.6], [9.6, 8.6], [12, 5.2]]]) stroke(m, on, P, 0.16, fold);
    const suit = { ...INK, id: m.id() }, part = (P, o, z = Z + 0.24) => slab(m, P, -Z - 0.02, z, o, { ...T(0.3) }, q.near ? 'b' : 'bs'); for (const k of ['legL', 'legR', 'torso']) part(HERO[k], { ...suit, id: m.id() }); part(HERO.trunk, T(0.62), Z + 0.36); for (const k of ['bootL', 'bootR']) part(HERO[k], T(0.62), Z + 0.36); for (const k of ['armL', 'armR']) part(HERO[k], { ...suit, id: m.id() }, Z + 0.44); for (const s of [-1, 1]) disc(m, wall(Z + 0.46), s * 3.5, 14, 1.15, T(0.7), 8);
    m.box(-3.1, 12.7, Z, 3.1, 13.7, Z + 0.6, { ...PAPER, id: m.id() }); { const id = m.id(), P = circle(fx, fy, fr, 16), O = circle(fx, fy, fr + 0.95, 16); for (let k = 0; k < 16; k++) { const j = (k + 1) % 16; m.quad([...P[k], Z], [...O[k], Z], [...O[j], Z], [...P[j], Z], { ...PAPER, id }); if (q.near) m.quad([...P[k], -Z], [...P[j], -Z], [...O[j], -Z], [...O[k], -Z], { ...back, id }); if (q.near) m.quad([...O[k], Z], [...O[k], -Z], [...O[j], -Z], [...O[j], Z], { ...back, id }); } } slab(m, HERO.hair, -Z - 0.05, Z + 0.3, PAPER, T(0.3)); { const on3 = wall(Z + 0.3), a = { ...INK, id: m.id() }; for (let k = 0; k < 6; k++) { const A = 0.62 + k * 0.38, d = 0.34 + 0.3 * roll(k, 3); stroke(m, on3, [[Math.cos(A) * 3.2, 25.2 + Math.sin(A) * 3.2], [Math.cos(A - 0.12) * (3.5 + d), 25.2 + Math.sin(A - 0.12) * (3.5 + d)], [Math.cos(A - 0.32) * (3.9 + d), 25.2 + Math.sin(A - 0.32) * (3.9 + d)]], 0.13, a); } } for (const s of [-1, 1]) disc(m, wall(Z - 0.02), s * 3.5, 24.8, 0.62, PAPER, 8); rim(Z + 0.1);
    m.box(-0.5, 22.2, Z + 0.5, 0.5, 23.2, Z + 0.95, { ...WOOD, id: m.id() });
    // кто-то показался — и нет: луна
    { const k = kick(q, 0.08, 1); if (k > 0) { const y = mix(17.4, fy, Math.min(1, k * 1.25)), c = Math.cos(-0.42), s = Math.sin(-0.42), on2 = (u, v, up = 0) => [u * c - v * s, y + u * s + v * c, -Z - 0.7 + up]; m.poly(circle(0, 0, 2.36, 24).map(([u, v]) => on2(u > 0 ? u * 0.68 : u, v)), { ...PAPER, id: m.id() });
      for (const [u, v, r] of MOON) { disc(m, on2, u, v, r, INK, 10, 0.05); if (r > 0.25) disc(m, on2, u + r * 0.3, v - r * 0.12, r * 0.6, PAPER, 8, 0.1); } } } m.pop();
    m.tube([[0, 14, -0.5], [0, g0(q, 0, -8), -8]], 0.45, 4, { ...OLD, id: m.id() });
  },
};

// ── l84 ── подушка для наград на каменной подставке: три значка на пенсии, от четвёртого — светлый кружок и иголка. Иголкой и приколот лист
const TILT = 0.6, PADS = [-5.5, -1.85, 1.85, 5.5];
function badge(m, on, i, q) {                                                                       // 0 — крик, 2 — рука, 3 — череп
  const a = { ...INK, id: m.id() }; disc(m, on, 0, 0, 1.65, PAPER, 16, 0.02); ring(m, on, 0, 0, 1.5, 0.09, a, 16, 0.05);
  if (i === 0) { for (const s of [-1, 1]) { disc(m, on, s * 0.52, 0.42, 0.27, a, 8, 0.06); fig(m, on, [[s * 1.36, -1.1], [s * 1.42, -0.2], [s * 1.12, 0.12], [s * 0.86, -0.5], [s * 0.95, -1.25]], a, 0.06); } m.poly(circle(0, -0.62, 1, 10).map(([x, y]) => on(x * 0.36, -0.62 + (y + 0.62) * 0.62, 0.06)), a); for (const y of [1.15, 0.92]) stroke(m, on, [[-0.7, y], [0.7, y]], 0.08, a, 0.05); }
  if (i === 2) { fig(m, on, [[-0.75, -1.2], [0.5, -1.2], [0.72, -0.3], [0.62, 0.1], [-0.78, 0.1], [-0.86, -0.4]], a, 0.06); for (let k = 0; k < 4; k++) { const x = -0.62 + k * 0.4, h = [0.72, 0.98, 0.9, 0.6][k]; patch(m, on, x - 0.15, 0, x + 0.15, 0.1 + h, a, 0.06); patch(m, on, x - 0.1, h - 0.22, x + 0.1, h + 0.05, PAPER, 0.1); } stroke(m, on, [[0.6, -0.5], [1.1, 0.05]], 0.28, a, 0.06); }
  if (i === 3) { m.poly(circle(0, 0.25, 1.05, 12).map(p => on(p[0], p[1], 0.06)), a); patch(m, on, -0.58, -1.2, 0.58, -0.4, a, 0.06); for (const s of [-1, 1]) disc(m, on, s * 0.42, 0.22, 0.3, PAPER, 8, 0.1); fig(m, on, [[-0.13, -0.32], [0.13, -0.32], [0, -0.02]], PAPER, 0.1); if (q.near) for (const x of [-0.3, 0, 0.3]) patch(m, on, x - 0.035, -1.16, x + 0.035, -0.72, PAPER, 0.1); }
}
// подушка: углы оттянуты, бока впали, верх взбит
const PILLOW = [[0.62, 0], [0.9, 0.7], [1, 1.7], [0.95, 2.7], [0.78, 3.5], [0.45, 4], [0.02, 4.15]], pillowRing = (k, y, n) => Array.from({ length: n }, (_, i) => { const A = i / n * TAU, c = Math.cos(A), s = Math.sin(A), u = Math.sign(s) * Math.abs(s) ** 0.42, v = Math.sign(c) * Math.abs(c) ** 0.42, pin = 0.93 + 0.17 * Math.abs(Math.sin(2 * A)) ** 5; return [u * 8.6 * k * pin, y, v * 4.7 * k * pin]; });
const l84 = {
  r: 11, size: 11, eye: q => (q.ash ? [0, 4, 4] : [0, 11, 3]), reach: 68, view: 160, hit: 'string', soft: 1.6, lv: 0.03, before: 0.85, tag: { p: [6.6, 6, 4.88], string: 0.9 }, tagAsh: { p: [6.6, 6, 4.88], string: 0.9 }, feet: [[-3.4, 0, 4.6], [3.4, 0, 4.6]],
  paper: { look: { w: 6.8, h: 5.2, curl: 0.16 }, words: null, held: q => pose(0.6, 4.9 + Math.min(0, bed(q, -7, 7, -4, 5) - 0.3), 5.5 + sway(q, 0.08, 1.2), 0, 0.03 + sway(q, 0.03, 1.2), -0.03), ash: q => pose(-1.4, bed(q, -5, 2, 6, 11) + 0.17, 8.8, 0.16, FLAT),
    draw(m, on, q) { const a = { ...INK, id: m.id() }, D = ['18', '22', '24', '25']; for (let i = 0; i < 4; i++) { const y = 1.6 - i * 1.05; ring(m, on, -2.6, y, 0.31, 0.09, a, 8); if (i === 1) stroke(m, on, [[-3, y - 0.36], [-2.2, y + 0.36]], 0.13, a, 0.06); if (q.near) hand(m, on, D[i], { x: -1.95, y: y - 0.33, h: 0.68, w: 0.16, gap: 0.9, o: a }); else patch(m, on, -1.95, y - 0.2, -1.1, y + 0.2, a); stroke(m, on, [[-0.7, y - 0.24], [i === 1 ? 0.6 : 3, y - 0.24]], 0.07, a); if (i === 1) for (const [x0, x1] of [[0.8, 1.5], [1.7, 3]]) patch(m, on, x0, y - 0.16, x1, y + 0.16, a); } } },
  build(m, q) {
    const S = o => soot(o, q), y0 = Math.min(0, bed(q, -7, 7, -4, 5) - 0.3); m.move(0, y0, 0); m.box(-8, -2.6, -4.6, 8, 1.2, 5.6, { ...S(T(0.6)), id: m.id() });
    // подставка с наклонным верхом, как пюпитр; по нижней кромке — бортик
    const top = z => 10.6 - z * Math.tan(TILT) * 0.92, B = [[-3.6, 1.2], [4.6, 1.2], [4.6, top(4.6)], [-3.6, top(-3.6)]]; for (const s of [-1, 1]) m.poly((s > 0 ? B.slice().reverse() : B).map(([z, y]) => [s * 6.6, y, z]), { ...S(T(0.5)), id: m.id() }); m.quad([-6.6, 1.2, 4.6], [6.6, 1.2, 4.6], [6.6, B[2][1], 4.6], [-6.6, B[2][1], 4.6], { ...S(T(0.5)), id: m.id() }); m.quad([6.6, 1.2, -3.6], [-6.6, 1.2, -3.6], [-6.6, B[3][1], -3.6], [6.6, B[3][1], -3.6], { ...S(T(0.5)), id: m.id() }); m.quad([-6.6, B[2][1], 4.6], [6.6, B[2][1], 4.6], [6.6, B[3][1], -3.6], [-6.6, B[3][1], -3.6], { ...S(T(0.66)), id: m.id() });
    m.push().move(0, top(0.5), 0.5).rotX(TILT * 0.96); m.box(-7.2, -0.3, 4.9, 7.2, 0.8, 5.5, { ...S(T(0.62)), id: m.id() });
    if (!q.ash) { once(m, q, 'l84', m => { const n = q.near ? 28 : 16, L = q.near ? PILLOW : PILLOW.filter((_, i) => i % 2 === 0); m.loft(L.map(([k, y]) => pillowRing(k, y, n)), { ...T(0.22), id: m.id(), hatch: 'along' }); const P = pillowRing(1.01, 1.7, n); if (q.near) m.tube([...P, P[0]], 0.16, 3, { ...PAPER, id: m.id() }); });
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.push().move(x * 8.35, 1.7, z * 4.6).rotX(-TILT * 0.96).rotZ(x * 0.2 + sway(q, 0.12, 1.3, x + z)); m.lathe(q.near ? [[0.12, 0.3], [0.5, 0], [0.42, -0.4], [0.72, -2.1], [0, -2]] : [[0.3, 0.2], [0.72, -2.1]], q.near ? 6 : 4, { ...PAPER, id: m.id() }); m.pop(); } }
    const pins = m => PADS.forEach((x, i) => { const sw = q.open < 0 ? 0 : 0.42 * Math.exp(-2.4 * q.open) * Math.sin(9 * q.open + i * 0.7), far = Math.abs(x) > 3; m.push().move(x, q.ash ? 0.16 : far ? 3.72 : 4.18, q.ash ? 2.8 : 0.1); if (!q.ash) m.rotZ(far ? -Math.sign(x) * 0.2 : 0); m.rotX(FLAT); m.move(0, 1.2, 0).rotZ(sw).move(0, -1.2, 0); const on = wall(0.06); if (i !== 1) badge(m, on, i, q); else if (!q.ash) { disc(m, on, 0, 0, 1.65, T(0.46), 16, 0.02); ring(m, on, 0, 0, 1.65, 0.1, PAPER, 16, 0.05); m.tube([[-0.6, 0.3, 0.05], [0, 0.05, 0.8], [0.75, -0.3, 0.05]], 0.1, 4, { ...PAPER, id: m.id() }); } else m.tube([[-0.9, -0.2, 0.12], [0.9, 0.3, 0.12]], 0.1, 4, { ...PAPER, id: m.id() }); m.pop(); }); if (q.open >= 0) pins(m); else once(m, q, 'l84/значки', pins); m.pop();
    if (!q.ash) m.tube([[1.4, 6.9, 4.6], [1.4, 7.05, 6.3]], 0.11, 4, { ...INK, id: m.id() });
  },
};

// ── l85 ── кладбище слов: шесть дощечек с эмалевыми табличками. У «pog» дощечка упала, из ямки росток; дальше — ямка для следующего. На пне книга записей, лист — закладкой
const WORDS = ['yeet', 'OK boomer', 'stonks', 'sus', 'simp', 'pog'], YEARS = ['2016-2019', '2019-2021', '2020-2022', '2020-2022', '2020-2022', '2020-2023'], SLAT = arch(-2.9, -1.6, 2.9, 7.6, 2, 3), GX = i => -19 + i * 6.9, GZ = i => -2.4 + 0.12 * (i - 3) ** 2, STUMP = [-26, 7.4];
const plate85 = (m0, q, i, z) => once(m0, { near: q.near }, 'l85/' + i + '/' + z, m => { m.box(-2.65, 2.9, z, 2.65, 6, z + 0.14, { ...PAPER, id: m.id(), skip: 'b' }); const on = wall(z + 0.14), o = { ...INK, id: m.id() }; hand(m, on, WORDS[i], { x: 0, y: q.near ? 4.25 : 3.9, h: 1.3, w: 0.17, gap: 1.2, align: 'c', fit: 4.8, o, line: q.near ? pen : stroke }); if (q.near) hand(m, on, YEARS[i], { x: 0, y: 3.25, h: 0.52, w: 0.16, gap: 1, align: 'c', o, line: stroke }); });
const l85 = {
  r: 28, size: 22, eye: [0, 4.4, 0], reach: 84, view: 180, hit: 'string', soft: 2.8, lv: 0.018, before: 0.8, tag: q => flatTag(q, STUMP[0] + 2.2, STUMP[1] + 2.5, -0.35), tagAsh: q => flatTag(q, STUMP[0] + 5.6, STUMP[1] + 3.8), feet: q => [[...STUMP, 3], [GX(5), GZ(5), 1.2], ...(q.ash ? [] : [...[0, 1, 2, 3, 4].map(i => [GX(i), GZ(i), 2.4]), [GX(5) + 0.4, GZ(5) + 4.4, 2.4], [GX(5) + 0.4, GZ(5) + 8.6, 2.4], [GX(6) + 6, GZ(5) + 3.9, 1.4]])],
  paper: { look: { w: 3.4, h: 5.6, curl: 0.1 }, words: { size: 0.44, lead: 0.6, top: 2.1, left: -1.3, right: 1.3 }, held: q => pose(STUMP[0] + 1.2, g0(q, ...STUMP) + 7, STUMP[1] - 1.5, 0.12, -0.42 + sway(q, 0.05, 1.3), -0.05), ash: q => pose(STUMP[0] + 3.4, g0(q, STUMP[0] + 3.4, STUMP[1] + 3) + 0.18, STUMP[1] + 3, 0.3, FLAT) },
  build(m, q) {
    const EARTH = { ...T(0.36), code: C.GROUND }; WORDS.forEach((w, i) => { const x = GX(i), z = GZ(i), y = g0(q, x, z), t = 0.09 * (roll(i, 1) - 0.5); m.push().move(x, g0(q, x, z + 5) - 0.1, z + 5).scale(1, 1, 1.75); once(m, { near: q.near }, 'l85/холмик', m => m.lathe(q.near ? [[2.7, -0.3], [2.3, 0.7], [1.2, 1.25], [0, 1.35]] : [[2.7, -0.3], [0, 1.6]], q.near ? 9 : 7, { ...EARTH, smooth: true, id: m.id() })); m.pop();
      if (q.ash) { if (q.near && i < 5) { m.push().move(x, y, z); cinders(m, 1.5, i); m.pop(); } m.push().move(x + 0.6 * (roll(i, 5) - 0.5), (i === 5 ? g0(q, x, z + 5) + 1.4 : bed(q, x - 2, x + 2, z - 1, z + 2) + 0.25), i === 5 ? z + 8.8 : z + 5).rotY(0.5 * (roll(i, 6) - 0.5)).rotX(FLAT + (i === 5 ? 0 : 0.22)); plate85(m, q, i, 0); m.pop(); return; }
      if (i === 5) { m.push().move(x + 0.4, g0(q, x, z + 6) + 1.2, z + 9.6).rotY(0.14).rotX(FLAT + 0.05); slab(m, SLAT, -0.35, 0.35, T(0.42), T(0.3), 'b'); plate85(m, q, i, 0.35); m.pop(); return; }
      m.push().move(x, y, z).rotY(t).rotZ(t * 0.9).rotX(-0.05 - 0.05 * roll(i, 3)); slab(m, SLAT, -0.35, 0.35, T(0.36 + 0.12 * roll(i, 4)), T(0.3), q.near ? '' : 's'); plate85(m, q, i, 0.35); m.pop(); });
    // росток «pog»: жив
    { const x = GX(5), z = GZ(5), y = g0(q, x, z), s = sway(q, 0.5, 1.4) + 3 * (q.open < 0 ? 0 : Math.exp(-1.8 * q.open) * Math.sin(6.5 * q.open)), G = { ...T(0.6), id: m.id() }; disc(m, (u, v, up = 0) => [x + u, y + 0.1 + up, z - v], 0, 0, 1.5, INK, 10, 0); m.tube([[x, y - 0.3, z], [x + 0.1 + s * 0.2, y + 2.6, z], [x + 0.2 + s * 0.7, y + 5.2, z + 0.1]], u => 0.24 - 0.1 * u, 5, G); for (const [d, h, l] of [[-1, 4.9, 2.7], [1, 5.1, 3.1]]) m.leaf([[x + 0.2 + s * 0.6, y + h, z], [x + 0.2 + s * 0.8 + d * l * 0.55, y + h + 1.5, z + 0.3], [x + 0.2 + s + d * l, y + h + 1, z + 0.6]], u => 0.95 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)), [0, 0.3, 1], [0, 1, 0.4], { ...G, id: m.id(), thin: !q.near }); }
    // место для следующего
    { const x = GX(6) + 0.8, z0 = GZ(5) + 0.4, P = [[-2.4, 0], [2.4, 0], [2.4, 8.4], [-2.4, 8.4]], y = (u, v) => g0(q, x + u, z0 + v) + 0.12; m.poly(P.slice().reverse().map(([u, v]) => [x + u, y(u, v), z0 + v]), { ...INK, id: m.id() }); m.quad(...[[-2.4, 0.02], [2.4, 0.02], [2.4, 1.5], [-2.4, 1.5]].map(([u, v]) => [x + u, y(u, v) + 0.02, z0 + v]), { ...EARTH, tone: 0.2, id: m.id() });
      const hx = x + 5.2, hz = z0 + 4; m.push().move(hx, g0(q, hx, hz) - 0.2, hz).scale(1, 1, 1.6); m.lathe([[2.5, -0.2], [1.8, 1.3], [0.7, 2], [0, 2.1]], 8, { ...EARTH, tone: 0.24, smooth: true, id: m.id() }); m.pop(); if (!q.ash) { m.push().move(hx, g0(q, hx, hz) + 1.2, hz - 0.5).rotZ(-0.16).rotX(-0.1); m.tube([[0, 0, 0], [0, 9, 0]], 0.26, 5, { ...T(0.5), id: m.id() }); m.box(-0.9, 8.9, -0.22, 0.9, 9.4, 0.22, { ...T(0.5), id: m.id() }); m.pop(); } }
    // пень и книга
    { const [x, z] = STUMP, y = g0(q, x, z); m.push().move(x, y, z); m.lathe([[3.7, -1], [3, 0.8], [2.8, 4.4]], q.near ? 11 : 6, { ...T(q.ash ? 0.05 : 0.36), id: m.id() }); m.poly(circle(0, 0, 2.8, 11).map(([a, b]) => [a, 4.4, -b]), { ...T(q.ash ? 0.05 : 0.62), id: m.id() }); m.move(0, 4.5, 0).rotY(0.12).rotX(0.14); once(m, { near: q.near }, 'l85/книга', m => { for (const s of [-1, 1]) { m.push().rotZ(s * 0.07); m.box(Math.min(0, s * 3), 0, -2.2, Math.max(0, s * 3), 0.7, 2.2, { ...PAPER, id: m.id() }); m.box(Math.min(0, s * 3.2), -0.16, -2.4, Math.max(0, s * 3.2), 0, 2.4, { ...INK, id: m.id() }); const on = (u, v, up = 0) => [u, 0.72 + up, -v], a = { ...INK, id: m.id() }; for (let i = 0; i < 6; i++) patch(m, on, s * 1.55 - 1.1, 1.6 - i * 0.6, s * 1.55 + (0.3 + 0.8 * roll(i, 2 + s)), 1.76 - i * 0.6, a, 0.02); m.pop(); } }); m.pop(); }
  },
};

// ── l90 ── пилон ограды у библиотеки, закопчённый ещё тем пожаром: на нём светлый прямоугольник и четыре дыры. Снятая доска стоит лицом к камню. Без шутки
const l90 = {
  r: 14, size: 14, eye: [0, 11, 3], reach: 78, view: 180, hit: 'plank', soft: 2.6, lv: 0.03, before: 0.8, tag: { p: [8.4, 9.6, 2.6] }, tagAsh: { p: [8.4, 9.6, 2.6] }, feet: q => [[-6, 0, 3], [-2, 0, 3], [2, 0, 3], [6, 0, 3], ...(q.ash ? [] : [[-3.4, 3.6, 2.8], [3.4, 3.6, 2.8]])],
  build(m, q) {
    const Z = 2.2, on = wall(Z), y0 = Math.min(0, bed(q, -9, 9, -2, 2) - 0.4), top = 27.6, K = q.ash ? 0.25 : 1; m.move(0, y0, 0); m.box(-9, -2.5, -Z, 9, top, Z - 0.02, { ...T(0.1 * K), id: m.id() });
    // камни рядами; выше — чернее
    for (let j = 0; j < 6; j++) { const a = -1 + j * 4.75, w = j % 2 ? [-9, -4.6, 3.8, 9] : [-9, -1, 4.6, 9]; for (let i = 0; i < 3; i++) m.box(w[i] + 0.1, a + 0.1, Z - 0.3, w[i + 1] - 0.1, a + 4.65, Z + 0.02, { ...T((0.5 - 0.075 * j) * K), id: m.id(), skip: 'b' }); }
    m.box(-9.9, top, -Z - 0.9, 9.9, top + 1.3, Z + 0.9, { ...T(0.4 * K), id: m.id() }); m.box(-9.3, top + 1.3, -Z - 0.3, 9.3, top + 2, Z + 0.3, { ...T(0.3 * K), id: m.id() }); m.box(-10, -2.5, -Z - 0.8, 10, 1.4, Z + 0.8, { ...T(0.44 * K), id: m.id() });
    const p = (x, y, up = 0) => on(x, y, 0.06 + up); fig(m, p, [[-6.2, 15.6], [6.2, 15.6], [6.2, 22.8], [-6.2, 22.8]], PAPER, 0.02); for (const [x, y] of [[-5.3, 22], [5.3, 22], [-5.3, 16.4], [5.3, 16.4]]) { disc(m, p, x, y, 0.36, INK, 8, 0.05); stroke(m, p, [[x, y - 0.3], [x + 0.05, y - 1 - roll(x, y)]], 0.13, INK, 0.05); }
    // доска: изнанка, две планки, четыре дыры
    const rk = q.open < 0 ? 0 : 0.2 * Math.exp(-1.9 * q.open) * Math.abs(Math.sin(4.6 * q.open)); m.push(); if (q.ash) m.move(0.6, bed(q, -6, 6, 3, 11) - y0 + 0.9, 11).rotY(0.05).rotX(FLAT); else m.move(0.3, Math.min(g0(q, -5, 6.2), g0(q, 5, 6.2)) - y0 - 0.05, 6.4).rotZ(0.02).rotX(-0.46 + rk);
    m.box(-6.2, 0, -0.5, 6.2, 7.2, 0, { ...T(q.ash ? 0.2 : 0.62), id: m.id() }); for (const y of [1.5, 4.9]) m.box(-5.9, y, 0, 5.9, y + 0.8, 0.4, { ...T(q.ash ? 0.05 : 0.36), id: m.id() }); for (const [x, y] of [[-5.3, 6.4], [5.3, 6.4], [-5.3, 0.8], [5.3, 0.8]]) disc(m, wall(0), x, y, 0.36, INK, 8, 0.04); m.pop();
  },
};

// ── eg_М6 ── крюк подъёмной машины: трос спущен из ниоткуда и уходит вверх, пока не теряется. На крюке лист описи
const ROPE = [[0, 250], [256, 272], [281, 294], [305, 315], [328, 335], [351, 355]];
const eg_М6 = {
  r: 12, size: 12, eye: [0, 9, 0.6], reach: 80, view: 200, hit: 'chain', soft: 2, lv: 0.05, before: 1, tag: q => ({ p: [2.3, 20.4 + lift6(q), 1.2] }), tagAsh: q => ({ p: [2.3, 20.4 + lift6(q), 1.2] }), feet: [[0, 0, 1.6]],
  build(m, q) {
    const S = o => soot(o, q), up = lift6(q), dx = sway(q, 0.9, 0.35), dz = sway(q, 0.5, 0.29, 1); m.move(0, up, 0);
    for (const s of [-1, 1]) { const o = { ...PAPER, id: m.id() }; for (const [a, b] of ROPE) { const X = y => s * mix(1.3, 0.5, Math.min(1, y / 250)) + dx * (1 - y / 400), Zz = y => dz * (1 - y / 400), r = y => 0.17 + 0.0021 * y; m.tube([[X(a), 24 + a, Zz(a)], [X((a + b) / 2), 24 + (a + b) / 2, Zz((a + b) / 2)], [X(b), 24 + b, Zz(b)]], u => r(mix(a, b, u)), 4, o); } }
    m.move(dx, 0, dz).rotZ(dx * 0.02);
    // обойма: щёки в косую полосу, блок, шейка
    const CH = [[-1.5, 17.4], [1.5, 17.4], [2.7, 20], [2.6, 23], [1.7, 24.2], [-1.7, 24.2], [-2.6, 23], [-2.7, 20]]; slab(m, CH, -1.1, 1.1, S(T(0.16)), S(T(0.3))); { const on = wall(1.1), a = { ...or(q, PAPER, T(0.3)), id: m.id() }; for (const k of [0, 1, 2]) fig(m, on, [[-2.5 + k * 0.1, 18.4 + k * 1.9], [2.2, 20.1 + k * 1.9 - 1.0], [2.2, 21 + k * 1.9 - 1.0], [-2.5 + k * 0.1, 19.3 + k * 1.9]], a); disc(m, on, 0, 21, 0.85, S(TIN), 10, 0.12); disc(m, on, 0, 21, 0.36, INK, 8, 0.16); }
    m.lathe([[0.9, 15.6], [1.15, 16], [1.15, 17], [0.8, 17.5]], 10, { ...S(T(0.6)), id: m.id() });
    // сам крюк; защёлка
    m.tube([[0, 15.8, 0], [0.3, 14.9, 0], [1.7, 14, 0], [2.9, 12.4, 0], [3, 10.4, 0], [1.9, 8.8, 0], [0, 8.2, 0], [-1.9, 8.8, 0], [-2.9, 10.3, 0], [-3, 11.8, 0], [-3.5, 12.9, 0]].filter((_, i) => q.near || i % 2 === 0), u => (u < 0.12 ? 0.72 : u < 0.66 ? mix(0.72, 1.02, (u - 0.12) / 0.54) : mix(1.02, 0.16, (u - 0.66) / 0.34)), q.near ? 8 : 5, { ...S(T(0.5)), cap: 'x', id: m.id() }); m.tube([[1.2, 14, 0], [-2.7, 11.9, 0]], 0.22, 4, { ...S(TIN), id: m.id() });
    // лист надет дырой на крюк
    const sg = sway(q, 0.05, 1.1) + (q.open < 0 ? 0 : 0.1 * Math.sin(q.open * 6) * Math.exp(-1.2 * q.open)); m.push().move(-0.3, 8.2, 0).rotY(0.08).rotX(sg); leaf(m, q, { at: pose(0, -3.5, 1.12), look: { w: 6.2, h: 8, nx: 3, ny: 4, curl: 0.2 }, draw(m2, on) { const a = { ...INK, id: m2.id() }; disc(m2, on, 0.3, 3.4, 0.42, INK, 10, 0.04); if (q.near) setType(m2, on, 'МАШИНА ДЛЯ БОГА', a, { face: 'poster', h: 0.56, x: 0, y: 2, align: 'c', n: 0.05 }); else patch(m2, on, -2.6, 2, 2.6, 2.5, a); write(m2, on, { text: q.text.replace(/^.*?БОГА, /, ''), near: q.near, ink: 'type', size: 0.5, lead: 0.7, top: 1.2, left: -2.6, right: 2.6, bottom: -2.6, seed: 4 }); stroke(m2, on, [[-2.6, -3], [0.4, -3]], 0.07, a); stroke(m2, on, [[-2.6, -3.5], [2.6, -3.5]], 0.07, a); } }); m.pop();
  },
};
function lift6(q) { const t = q.open; return t < 0 ? 0 : 2 * ease(t, 0, 0.42) * (1 - ease(t, 0.58, 1.3)); }

// ── eg_М7 ── столбик у фонтана, под жестяным козырьком распоряжение. В торце столбика, в трещине, ребром стоит монета: подпрыгнет — и сядет другой стороной
const turn7 = q => { const n = q.mem.n ?? (q.got ? 1 : 0), k = q.open < 0 ? 1 : ease(q.open, 0.02, 0.62); return Math.PI * (q.open < 0 ? n : n - 1 + 3 * k); };
const eg_М7 = {
  r: 11, size: 11, eye: [0, 13, 1], reach: 70, view: 160, hit: 'chain', soft: 0.5, lv: 0.05, before: 0.95, onOpen: ({ mem, got }) => { mem.n = (mem.n ?? (got ? 1 : 0)) + 1; }, tag: { p: [4.45, 8.2, 1.3] }, tagAsh: { p: [4.45, 8.2, 1.3] }, feet: [[0, 0, 1.8]],
  build(m, q) {
    const S = o => soot(o, q), y0 = Math.min(0, g0(q, 0, 0)), W1 = q.ash ? T(0.06) : T(0.44); m.move(0, y0, 0); m.box(-1.3, -2, -1.3, 1.3, 19, 1.1, { ...W1, id: m.id() }); m.quad([-0.22, 17.4, 1.12], [0.22, 17.4, 1.12], [0.3, 19.02, 1.12], [-0.3, 19.02, 1.12], { ...INK, id: m.id() }); m.box(-4.2, 5.6, 0.9, 4.2, 14.8, 1.2, { ...S(T(0.3)), id: m.id() });
    leaf(m, q, { at: pose(0, 10, 1.3, 0, 0, 0.015), look: { w: 7, h: 8, curl: 0 }, draw(m0, on) { once(m0, q, 'eg_М7', m2 => { const a = { ...INK, id: m2.id() }; if (q.near) { setType(m2, on, 'ВХОД К ФОНТАНУ —', a, { face: 'poster', h: 0.6, x: 0, y: 2.7, align: 'c', n: 0.04 }); setType(m2, on, 'ОДНА МОНЕТА', a, { face: 'poster', h: 0.6, x: 0, y: 1.75, align: 'c', n: 0.04 }); } else { patch(m2, on, -2.8, 2.7, 2.8, 3.25, a); patch(m2, on, -2, 1.75, 2, 2.3, a); } write(m2, on, { text: q.text.replace(/^.*?МОНЕТА; /, ''), near: q.near, ink: 'print', size: 0.52, lead: 0.74, top: 1.05, left: -2.9, right: 2.9, bottom: -2.9, seed: 5 }); stampOn(m2, on, 1.9, -2.9, 1.5, 1.2, -0.2, true); }); } });
    // козырёк: два ската и фартук
    const K = { ...S(T(0.7)), id: m.id() }, K2 = { ...S(T(0.4)), id: m.id() }; for (const s of [-1, 1]) { m.quad([0, 16.9, 4], [s * 5.6, 14.5, 4], [s * 5.6, 14.5, -1.6], [0, 16.9, -1.6], K); m.quad([0, 16.9, 4], [s * 5.6, 14.5, 4], [s * 5.6, 14, 4], [0, 16.4, 4], K2); }
    // монета
    const t = q.open, up = t < 0 || t > 0.66 ? 0 : 5.6 * 4 * (t / 0.66) * (1 - t / 0.66), jig = t > 0.66 && t < 1 ? 0.12 * Math.sin((t - 0.66) * 40) * (1 - t) / 0.34 : 0; m.push().move(0, 20 + up, 0).rotY(turn7(q) + jig).rotZ(up * 0.1); const R = 1.75, id = m.id(), P = circle(0, 0, R, 16); for (let k = 0; k < 16; k++) { const a = P[k], b = P[(k + 1) % 16]; m.quad([...a, 0.18], [...a, -0.18], [...b, -0.18], [...b, 0.18], { ...S(T(0.7)), id }); }
    for (const s of [1, -1]) { const on = (x, y, h = 0) => [s * x, y, s * (0.18 + h)]; disc(m, on, 0, 0, R, or(q, PAPER, T(0.44)), 16, 0.01); ring(m, on, 0, 0, R - 0.3, 0.1, INK, 14, 0.04); const a = { ...INK, id: m.id() }; if (s > 0) { stroke(m, on, [[0, -0.8], [0, 0.4]], 0.18, a, 0.05); for (const d of [-1, 1]) for (const [w, h] of [[0.45, 0.9], [0.85, 0.5]]) stroke(m, on, [[0, 0.35], [d * w * 0.4, h * 0.9], [d * w, h * 0.35], [d * w * 1.05, -0.45]], 0.12, a, 0.05); stroke(m, on, [[-0.95, -0.8], [0.95, -0.8]], 0.2, a, 0.05); } else fig(m, on, [[-0.5, -1], [0.55, -1], [0.45, -0.35], [0.75, -0.2], [0.62, 0.05], [0.95, 0.12], [0.62, 0.55], [0.5, 0.95], [-0.2, 1.1], [-0.75, 0.7], [-0.8, 0], [-0.45, -0.45]], a, 0.05); } m.pop();
  },
};

// ── eg_К24 ── обрывок барной перегородки у путей: на полке круги от стаканов, на гвозде рамка с выпиской
const RAG = [[-8.6, -2], [8.6, -2], [8.6, 12], [8.1, 16.5], [9, 19], [7.5, 22.8], [8.3, 25.4], [5, 27.4], [1.4, 26.2], [-2.6, 28], [-6.4, 26.6], [-9, 23], [-8, 18], [-8.7, 12]];
const eg_К24 = {
  r: 13, size: 12, eye: q => (q.ash ? [0, 1, 4] : [0, 17, 1]), reach: 76, view: 170, hit: 'glass', soft: 1.8, lv: 0.03, before: 1, tag: { p: [5.2, 15.4, 0.7] }, tagAsh: q => flatTag(q, 4.6, 7.8, -0.35), feet: q => (q.ash ? [] : [[-7, 2.2, 2.8], [-3.4, 2.2, 2.8], [0, 2.2, 2.8], [3.4, 2.2, 2.8], [7, 2.2, 2.8]]),
  paper: { look: { w: 6.6, h: 8.4, curl: 0 }, words: null, held: q => pose(0, 18.6 + Math.min(0, g0(q, 0, 0)), 1.12, 0, 0, 0.03), ash: q => flatOn(q, 0, 4, 7.8, 9.6, 0.42, 0.12),
    draw(m, on, q) { const a = { ...INK, id: m.id() }, L = (x0, x1, y, h = 0.3) => patch(m, on, x0, y, x1, y + h, a); L(-2.7, 1.2, 3.1, 0.4); stroke(m, on, [[-2.8, 2.6], [2.8, 2.6]], 0.08, a); for (const [y, w, s] of [[1.6, 1.3, 'БУДУЩЕЕ'], [0.4, 2.1, ''], [-0.8, 1.4, 'ПОТОМ']]) { L(-2.7, -2.7 + w, y); if (s && q.near) setType(m, on, s, a, { face: 'sign', h: 0.62, x: 2.7, y: y - 0.05, align: 'r', n: 0.05 }); else L(s ? -0.4 : 0.1, 2.7, y); stroke(m, on, [[-2.8, y - 0.34], [2.8, y - 0.34]], 0.06, a); }
      stampOn(m, on, 0.5, -2.5, 3.9, 1.5, 0.12); stampOn(m, on, 0.5, -2.5, 3.5, 1.1, 0.12); } },
  build(m, q) {
    const fr = () => { const F = { ...soot(T(0.3), q), id: m.id() }, w = 3.9, h = 4.8; m.box(-w, -h, -0.4, w, -h + 0.8, 0.35, F); m.box(-w, h - 0.8, -0.4, w, h, 0.35, F); m.box(-w, -h + 0.8, -0.4, -w + 0.8, h - 0.8, 0.35, F); m.box(w - 0.8, -h + 0.8, -0.4, w, h - 0.8, 0.35, F); };
    if (q.ash) { m.push(); at(m, flatOn(q, 0, 4, 7.8, 9.6, 0.36, 0.12)); fr(); for (const P of [[[1.6, 3.6], [2.9, 2.2]], [[0.9, 3.7], [2.9, 1.5]]]) stroke(m, wall(0.3), P, 0.12, PAPER); m.pop(); m.push().move(0, g0(q, 0, -1.5), -1.5); cinders(m, 6, 7); m.pop(); return; }
    m.move(0, Math.min(0, g0(q, 0, 0)), 0); once(m, q, 'eg_К24', m => { slab(m, RAG, -0.5, 0.4, T(0.56), OLD);
    // обои в полоску, ниже — вагонка; полка, на ней круги
    { const id = m.id(); for (let i = 0; i < 9; i++) { const x = -7.4 + i * 1.8, t = 24.2 - 1.8 * roll(i, 2); m.quad([x, 11.6, 0.44], [x + 0.55, 11.6, 0.44], [x + 0.55, t, 0.44], [x, t, 0.44], { ...T(0.16), id }); } } for (let i = 0; i < 8; i++) m.box(-8.6 + i * 2.15, -2, 0.4, -8.6 + i * 2.15 + 2.03, 10.4, 0.7, { ...T(0.36 + 0.1 * roll(i, 5)), id: m.id() });
    m.box(-9.4, 10.6, 0.3, 9.4, 11.2, 5.2, { ...T(0.5), id: m.id() }); for (const x of [-6, 6]) m.tri([x, 10.6, 0.7], [x, 7.4, 0.7], [x, 10.6, 4.4], { ...OLD, id: m.id() }); const sh = (x, z, up = 0) => [x, 11.24 + up, z]; for (const [x, z, r] of [[-6.2, 3, 1.15], [-4.7, 2.4, 1.15], [0.8, 3.6, 1.15], [4.6, 2.5, 1.15], [5.6, 3.5, 1.15]]) ring(m, sh, x, z, r, 0.17, PAPER, 14, 0.02); });
    m.push().move(0, 18.6, 0.9).rotZ(0.03); fr(); m.tube([[-1.6, 4.7, 0], [0, 6.4, 0], [1.6, 4.7, 0]], 0.1, 3, { ...INK, id: m.id() }); m.box(-0.22, 6.2, -0.4, 0.22, 6.7, 0.5, { ...IRON, id: m.id() }); { const id = m.id(); for (const P of [[[1.5, 3.4], [2.9, 1.9]], [[0.8, 3.5], [2.9, 1.2]]]) stroke(m, wall(0.3), P, 0.11, { ...PAPER, id }); }
    // стекло запотело: точки растут и тают
    { const k = kick(q, 0, 0.98); if (k > 0) { const a = { ...PAPER, id: m.id() }; for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) { const x = -2.75 + i * 0.78 + (j & 1 ? 0.2 : -0.2), y = -3.7 + j * 0.82, r = 0.62 * Math.max(0, Math.min(1, 1.9 * k - 0.05 * Math.hypot(x, y) ** 1.6)); if (r > 0.04) disc(m, wall(0.32), x, y, r, a, 7, 0); } } } m.pop();
  },
};

// ── eg_К4 ── счёт за рекламу у рухнувшего щита: воткнут в грязь палочкой от мороженого
const STICK = [[-0.9, -3], [0.9, -3], [0.9, 11], [0.6, 11.7], [0, 12], [-0.6, 11.7], [-0.9, 11]];
const eg_К4 = {
  r: 7, size: 7, eye: q => (q.ash ? [0, 0.6, 2] : [0, 6, 0]), reach: 58, hit: 'string', soft: 1.6, lv: 0.03, before: 1, tag: q => flatTag(q, 0.9, 0.35, 0.1), tagAsh: q => flatTag(q, 4, 2.8), feet: q => (q.ash ? [] : [[0, 0, 1]]),
  paper: { look: { w: 6.2, h: 7.8, nx: 3, ny: 4, curl: 0.3 }, words: null, held: q => { const t = q.open, a = t < 0 ? sway(q, 0.12, 1) : Math.PI * (ease(t, 0, 0.36) - ease(t, 0.52, 0.98)) * 0.98; return { p: [0.45 * Math.sin(a) + 0.1, 6.3, 0.45 * Math.cos(a)], yaw: a, pitch: -0.05, roll: 0.05 }; }, ash: q => pose(0.4, bed(q, -3, 3, -1, 5) + 0.18, 2, -0.2, FLAT),
    draw(m, on, q) { const a = { ...INK, id: m.id() }; patch(m, on, -2.2, 2.55, 0.4, 3, a); for (const [y, l, r] of [[1.6, 1.4, 1.2], [0.8, 2.2, 0.9], [0, 1.1, 1.6]]) { patch(m, on, -2.2, y, -2.2 + l, y + 0.3, a); patch(m, on, 2.2 - r, y, 2.2, y + 0.3, a); } stroke(m, on, [[-2.3, -0.5], [2.3, -0.5]], 0.09, a); patch(m, on, 0.6, -1.3, 2.2, -0.85, a);
      // поперёк, от руки
      const W = [[2, 0.3], [3, 0.9], [2, 0.2], [1.6, 0.5]]; let u = -2.4; for (const [i, [n, h]] of W.entries()) { const P = []; for (let k = 0; k <= n * 2; k++) P.push([u + k * 0.28, -2.6 + (u + 2.4 + k * 0.28) * 0.36 + (k % 2 ? 0.5 : 0) * (0.6 + 0.6 * roll(i, k)) + h * 0.1]); stroke(m, on, P, 0.13, a, 0.07); u += n * 0.56 + 0.3; } } },
  build(m, q) {
    // грязь: лепёшка и брызги
    const y = (x, z, up = 0.1) => [x, g0(q, x, z) + up, z], MUD = { ...T(0.1), code: C.GROUND }; for (const [cx, cz, rx, rz, n, s] of [[0, 0, 5.8, 4, 14, 9], [6.4, -3.6, 1.9, 1.2, 8, 4], [-6.8, 2.4, 1.4, 1, 7, 6]]) m.poly(Array.from({ length: n }, (_, k) => { const A = k / n * TAU, r = 0.78 + 0.36 * roll(k, s); return y(cx + Math.sin(A) * r * rx, cz + Math.cos(A) * r * rz); }), { ...MUD, id: m.id() });
    { const a = { ...T(0.5), id: m.id() }; for (const [r, A0, A1] of [[1.5, 0.3, 2.6], [2.3, 1, 2.4], [1.7, 3.6, 5.4], [3, 4, 5.2]]) { const P = []; for (let k = 0; k <= 7; k++) { const A = mix(A0, A1, k / 7); P.push([Math.sin(A) * r * 1.3, -Math.cos(A) * r * 0.85]); } stroke(m, (u, v, up) => y(u, -v, 0.12 + up), P, 0.13, a, 0.02); } }
    if (q.ash) { m.push().move(-1.6, g0(q, -1.6, -3.4), -3.4); cinders(m, 1.1, 6); m.pop(); return; }
    m.push().move(0, g0(q, 0, 0), 0).rotZ(-0.07).rotX(0.04); slab(m, STICK, -0.14, 0.14, T(0.84), T(0.5)); m.pop();
  },
};

for (const K of [l8, l10, l11, l23, l26, l32, l36, l43, l48, l57, l62, l65, l77, l83, l84, l85, l90, eg_М6, eg_М7, eg_К24, eg_К4]) { const build = K.build; K.build = (m, q) => { FAR = !q.near; build(m, q); }; }
export const THINGS = { l8, l10, l11, l23, l26, l32, l36, l43, l48, l57, l62, l65, l77, l83, l84, l85, l90, eg_М6, eg_М7, eg_К24, eg_К4 };
