// ═══════════════════════════════════════
// ПУСТОШЬ ЮГА — шесть вещей за огнём, формами и в свою величину (weave/EDGE_FALL_2026-12-23.md §5, часть Г). У прежней игры
// это таблички 14×26 точек (рисунки — src/sprites/eggObjects.js), слова — src/content/wasteland.js: форма отвечает словам
// осмотра, надписи на вещах берутся из них же (WASTE_SAY), своих слов тут нет.
// Мера 1: единица — точка мира, странник — 24 (1,75 м), 1 ед. ≈ 7,3 см. Вещи стоят лицом к городку — на север: форма
// собирается в осях смотрящего (x — вправо, z — к нему) и ставится поворотом (north). Барханы неровны, поэтому всё, что
// стоит, берёт землю своего места (g) и уходит ниже неё.
// Краски: ночь и кость, тепла за огнём нет; киноварь — три пломбы на баках перехватчика, точкой.
// Скалы и камни — выпуклые глыбы по плоскостям (hull): грань — плоскость, ребро — линия, как в гравюре.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { WASTE_SIGNS } from '../src/content/wasteland.js';
import { TOWN } from '../src/world/disc.js';
import { OUTER, BAND, depthOut, sideOut } from './rimgeo.js';

const TAU = Math.PI * 2;
const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const INK = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, SEAL = { tone: 1, code: C.CINNABAR, emis: 0 };
const IRON = T(0.17), TIN = T(0.52, { emis: 0.05 });
// песок формы — грань-земля: печатается, как земля вокруг, и без линии на стыке
const SAND = g => ({ tone: g.tone ?? 0.62, code: C.GROUND, emis: 0, id: 0 });

// ── слова на вещах — из осмотра (в кавычках; у указателя — цифра расстояния) ──
const lookOf = name => (WASTE_SIGNS.find(q => q.side === 'south' && q.name === name) || {}).facade || '';
const quoted = s => (/«([^»]+)»/.exec(s) || [])[1] || '';
export const WASTE_SAY = {
  ws_0: [(/расстояния:\s*(\S+?)\.?\s*$/.exec(lookOf('расстрелянный указатель')) || [])[1] || ''],
  ws_3: [quoted(lookOf('цистерна с вопросом'))],
  ws_4: (quoted(lookOf('купол-клетка')).match(/[^.]+\.?/g) || []).map(q => q.trim()),   // правило — в две строки
};

// ── кирпичи ──
// глыба: выпуклое тело по плоскостям [nx, ny, nz, d] (n·p ≤ d); грань — плоскость, обрезанная прочими. ink — краска или
// функция номера плоскости (null — грани нет)
export function facet(planes, i) {
  const [nx, ny, nz, d] = planes[i], l = Math.hypot(nx, ny, nz), n = [nx / l, ny / l, nz / l], c = [n[0] * d / l, n[1] * d / l, n[2] * d / l];
  const up = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], B = 900;
  let poly = [[-B, -B], [B, -B], [B, B], [-B, B]].map(([a, b]) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b]);
  for (let j = 0; j < planes.length && poly.length > 2; j++) {
    if (j === i) continue;
    const P = planes[j], dist = q => P[0] * q[0] + P[1] * q[1] + P[2] * q[2] - P[3], out = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length], da = dist(a), db = dist(b);
      if (da <= 1e-7) out.push(a);
      if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
    }
    poly = out;
  }
  return poly;
}
export function hull(m, planes, ink) {
  for (let i = 0; i < planes.length; i++) { const o = typeof ink === 'function' ? ink(i) : ink; if (!o) continue; const q = facet(planes, i); if (q.length > 2) m.poly(q, o); }
  return m;
}
// плоскости столба: K боков (наклон slope — рад., вверх), верх с наклоном, срезы верхних рёбер, низ
function block(cx, cz, y0, y1, r, s, { K = 7, slope = 0.06, tip = 0.1, cut = 2 } = {}) {
  const P = [], ph = hh(s, 1, 5) * TAU;
  for (let k = 0; k < K; k++) {
    const a = ph + (k + (hh(s, k, 7) - 0.5) * 0.7) / K * TAU, t = slope + (hh(s, k, 9) - 0.5) * 0.09, d = r * (0.8 + 0.28 * hh(s, k, 11));
    const n = [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)];
    P.push([...n, n[0] * (cx + Math.sin(a) * d) + n[1] * y0 + n[2] * (cz + Math.cos(a) * d)]);
  }
  const top = (a, t, y, at) => { const n = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)]; P.push([...n, n[0] * (cx + Math.sin(a) * at) + n[1] * y + n[2] * (cz + Math.cos(a) * at)]); };
  top(hh(s, 2, 13) * TAU, hh(s, 3, 13) * tip, y1, 0);
  for (let k = 0; k < cut; k++) top(hh(s, k, 17) * TAU, 0.55 + hh(s, k, 19) * 0.45, y1 - r * 0.1, r * (0.42 + 0.2 * hh(s, k, 21)));
  P.push([0, -1, 0, -y0]);
  return P;
}
// камень: плоскости вразброс по сфере, вытянутой по осям
function stone(cx, cy, cz, rx, ry, rz, s, N = 13) {
  const P = [];
  for (let k = 0; k < N; k++) {
    const y = 1 - 2 * (k + 0.5) / N, a = k * 2.39996 + hh(s, k, 23) * 0.9, q = Math.sqrt(1 - y * y), n = [Math.cos(a) * q / rx, (y + (hh(s, k, 25) - 0.5) * 0.3) / ry, Math.sin(a) * q / rz], l = Math.hypot(...n);
    const u = n.map(v => v / l), d = (0.82 + 0.2 * hh(s, k, 27)) * Math.sqrt((u[0] * rx) ** 2 + (u[1] * ry) ** 2 + (u[2] * rz) ** 2);
    P.push([...u, u[0] * cx + u[1] * cy + u[2] * cz + d]);
  }
  return P;
}
// краска камня: у каждой грани свой номер и чуть свой тон; низ не нужен
const rock = (m, tone, s, emis = 0.08, last = -1) => i => (i === last ? null : T(tone + (hh(i, s, 31) - 0.5) * 0.12, { emis, id: m.id() }));

// намёт: пологий бугор песка овалом, краем — в землю. G — земля в осях формы
function drift(m, g, G, cx, cz, rx, rz, h, { a = 0, sx = 0, sz = 0, n = 14 } = {}) {
  const ink = SAND(g), ca = Math.cos(a), sa = Math.sin(a), R = [1.04, 0.84, 0.62, 0.4, 0.2, 0];
  const ring = (q, j) => Array.from({ length: n }, (_, k) => { const u = k / n * TAU, lx = Math.sin(u) * rx * q + sx * (1 - q), lz = Math.cos(u) * rz * q + sz * (1 - q), x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca; return [x, G(x, z) + (j ? h * sm(1.02 - q) : -0.5), z]; });
  let A = ring(R[0], 0);
  for (let j = 1; j < R.length; j++) { const B = ring(R[j], j); for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; if (j === R.length - 1) m.tri(A[k], A[k2], B[0], ink); else m.quad(A[k], A[k2], B[k2], B[k], ink); } A = B; }
}
// цилиндр между двумя точками: бок гранями одним номером, торцы — своей краской
function cyl(m, a, b, r, n, side, cap, r1 = r) {
  let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...t); t = t.map(v => v / l);
  const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul);
  const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
  const ring = (c, q) => Array.from({ length: n }, (_, k) => { const w = k / n * TAU, x = Math.cos(w) * q, y = Math.sin(w) * q; return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y]; });
  const A = ring(a, r), B = ring(b, r1), o = { ...side, id: side.id ?? m.id() };
  for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; m.quad(A[k], A[k2], B[k2], B[k], o); }
  if (cap) { const c = { ...cap, id: cap.id ?? m.id() }; m.poly(B, c); m.poly(A.slice().reverse(), c); }
}
const bar = (m, a, b, r, ink, n = 4) => m.tube([a, b], r, n, ink);

// ── буквы: штрихи кистью в клетке высотой 1 (x — от 0 до w). Только те, что есть в словах осмотра ──
const ovalPts = (w, n = 11) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * TAU + 0.5; return [w / 2 + Math.sin(a) * w / 2, 0.5 + Math.cos(a) * 0.5]; });
export const GLYPH = {
  'К': [0.7, [[0, 0], [0, 1]], [[0.66, 1], [0.03, 0.46]], [[0.14, 0.55], [0.7, 0]]], 'Т': [0.76, [[0, 1], [0.76, 1]], [[0.38, 1], [0.38, 0]]],
  'О': [0.76, ovalPts(0.76)], '0': [0.62, ovalPts(0.62)], 'У': [0.7, [[0, 1], [0.38, 0.4]], [[0.7, 1], [0.26, 0.06], [0.06, 0]]],
  'Б': [0.62, [[0.58, 1], [0, 1], [0, 0], [0.36, 0], [0.6, 0.12], [0.62, 0.36], [0.4, 0.54], [0, 0.54]]], 'И': [0.72, [[0, 1], [0, 0], [0.72, 1], [0.72, 0]]],
  'Л': [0.76, [[0, 0], [0.14, 0.12], [0.24, 1], [0.76, 1], [0.76, 0]]], 'М': [0.92, [[0, 0], [0.06, 1], [0.46, 0.3], [0.86, 1], [0.92, 0]]],
  'Р': [0.62, [[0, 0], [0, 1], [0.4, 1], [0.62, 0.86], [0.62, 0.62], [0.4, 0.46], [0, 0.46]]], '?': [0.56, [[0, 0.76], [0.1, 0.94], [0.3, 1], [0.54, 0.86], [0.52, 0.64], [0.28, 0.46], [0.28, 0.24]], [[0.25, 0.03], [0.31, 0.03]]],
  'Д': [0.88, [[0.12, 0.2], [0.26, 1], [0.72, 1], [0.72, 0.2]], [[0, -0.06], [0, 0.2], [0.88, 0.2], [0.88, -0.06]]], 'Е': [0.58, [[0.56, 1], [0, 1], [0, 0], [0.58, 0]], [[0, 0.52], [0.46, 0.52]]],
  'В': [0.62, [[0, 0], [0, 1], [0.38, 1], [0.56, 0.86], [0.52, 0.62], [0.32, 0.54], [0, 0.54]], [[0.32, 0.54], [0.6, 0.4], [0.62, 0.16], [0.42, 0], [0, 0]]],
  'Х': [0.7, [[0, 1], [0.7, 0]], [[0.68, 1], [0, 0]]], 'Я': [0.64, [[0.64, 0], [0.64, 1], [0.24, 1], [0.02, 0.86], [0.02, 0.62], [0.24, 0.46], [0.64, 0.46]], [[0.3, 0.46], [0, 0]]],
  'Н': [0.68, [[0, 0], [0, 1]], [[0.68, 0], [0.68, 1]], [[0, 0.5], [0.68, 0.5]]], 'Ы': [0.94, [[0, 1], [0, 0], [0.34, 0], [0.56, 0.14], [0.56, 0.38], [0.34, 0.54], [0, 0.54]], [[0.94, 1], [0.94, 0]]],
  '.': [0.12, [[0.03, 0.03], [0.09, 0.03]]],
};
const SPACE = 0.5;
export const lineLen = (text, h, gap) => [...text].reduce((a, ch) => a + (ch === ' ' ? SPACE : GLYPH[ch] ? GLYPH[ch][0] : 0) * h + gap, -gap);
// строка кистью: at(u, v) — точка вещи (u — вдоль строки от её середины, v — вверх от строки набора); hw — половина мазка;
// wild — насколько буквы кривы, drip — сколько потёков, step — длина куска мазка (на кривом боку он гнётся)
function brush(m, text, at, { h, gap, hw, ink, wild = 0, drip = 0, step = 3, s = 1 }) {
  const o = { ...ink, id: m.id() }; let u = -lineLen(text, h, gap) / 2, n = 0;
  const seg = (a, b, wa, wb) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) return;
    const tx = dx / l, ty = dy / l, N = Math.max(1, Math.ceil(l / step));
    const p = (q, side) => { const w = lerp(wa, wb, clamp(q, 0, 1)), e = q < 0 ? -wa * 0.8 : q > 1 ? wb * 0.8 : 0, c = clamp(q, 0, 1); return at(a[0] + dx * c + tx * e - ty * w * side, a[1] + dy * c + ty * e + tx * w * side); };
    for (let k = 0; k < N; k++) { const q0 = k ? k / N : -1, q1 = k === N - 1 ? 2 : (k + 1) / N; m.quad(p(q0, -1), p(q1, -1), p(q1, 1), p(q0, 1), o); }
  };
  for (const ch of text) {
    const G = GLYPH[ch]; n++;
    if (ch === ' ' || !G) { u += (ch === ' ' ? SPACE * h : 0) + gap; continue; }
    const [w, ...st] = G, rot = (hh(n, s, 41) - 0.5) * 0.34 * wild, ky = 1 + (hh(n, s, 43) - 0.5) * 0.3 * wild, kx = 1 + (hh(n, s, 45) - 0.5) * 0.2 * wild, dy = (hh(n, s, 47) - 0.5) * 0.2 * h * wild, c = Math.cos(rot), q = Math.sin(rot);
    const P = ([x, y]) => { const X = (x - w / 2) * h * kx + (hh(n, x * 9 + y, s) - 0.5) * 0.05 * h * wild, Y = (y - 0.5) * h * ky; return [u + w * h / 2 + X * c - Y * q, h / 2 + dy + X * q + Y * c]; };
    st.forEach((pts, j) => { const Q = pts.map(P); for (let k = 0; k + 1 < Q.length; k++) seg(Q[k], Q[k + 1], hw * (1.12 - 0.3 * wild * k / Q.length), hw * (1.12 - 0.3 * wild * (k + 1) / Q.length));
      if (hh(n, j, s + 53) < drip) { const e = Q.reduce((a, b) => (b[1] < a[1] ? b : a)), len = h * (0.12 + 0.34 * hh(n, j, s + 55)); seg([e[0], e[1]], [e[0] + 0.1, e[1] - len], hw * 0.42, hw * 0.26); } });
    u += w * h + gap;
  }
}
// форма лицом к городку: ось z формы — на север; G — земля в этих же осях. a — насколько развёрнута (рад.)
const north = (m, g, a, fn) => { const t = Math.PI + a, c = Math.cos(t), s = Math.sin(t), G = (x, z) => g(x * c + z * s, -x * s + z * c); m.push().rotY(t); fn(G); m.pop(); return m; };
// точка формы, повёрнутой лицом на север, — в осях мира (упоры таблицы)
const NW = (x, z, a = 0) => { const t = Math.PI + a; return [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)]; };

// ── РАССТРЕЛЯННЫЙ УКАЗАТЕЛЬ ── «Указатель, прострелен решетом. Название города не уцелело. Уцелела цифра расстояния: 0».
// Щит стрелкой — жесть в эмали: клетками, у каждой пробоины свои края, дыры — насквозь; где было название — вырвано с
// краем. Цифра цела. Столб и щит пошли вкось; у столба гильзы
const SG = { X0: -16, X1: 10, TIP: 18.5, Y0: 25.4, Y1: 35.6, NX: 15, NY: 6 };
export function buildShotSign(m, g) {
  return north(m, g, 0, G => {
    const y0 = G(0, 0);
    drift(m, g, G, 0.6, 0.4, 8, 6.5, 1.8);
    m.push().move(0, y0, 0).rotZ(0.055).rotX(-0.03);
    m.taper(-1.15, -1.15, 1.15, 1.15, -6, -0.95, -0.95, 0.95, 0.95, 38.4, T(0.24)); m.taper(-0.95, -0.95, 0.95, 0.95, 38.4, -0.3, -0.3, 0.3, 0.3, 39.4, T(0.4));
    for (const [y, x, w] of [[19, 0.2, 1.1], [13.2, -0.5, 0.8], [9.8, 0.3, 0.9]]) m.poly([[x - w * 0.5, y, 1.16], [x + w * 0.4, y + 0.3, 1.16], [x + w * 0.5, y + 1.5, 1.14], [x - w * 0.3, y + 1.9, 1.14]], INK);   // щепа выбита
    m.move(0, 0, 1.3).rotZ(-0.12);
    const { X0, X1, TIP, Y0, Y1, NX, NY } = SG, dx = (X1 - X0) / NX, dy = (Y1 - Y0) / NY, face = { ...BONE, id: m.id() }, back = T(0.34, { id: m.id() }), rim = T(0.16, { id: m.id() }), line = { ...INK, id: m.id() }, Z = 0.34;
    const gone = (i, j) => (i > 0 && i < 6 && j > 0 && j < NY - 1 && hh(i, j, 61) < 0.95 - Math.abs(i - 2.6) * 0.17) || (i < 2 && j === NY - 1) || (i === 0 && j > 2) || (i === 3 && j === 0);   // место названия, обломанный угол
    const solid = new Set(), key = (i, j) => i * 10 + j; { const go = [[NX - 1, 2]]; while (go.length) { const [i, j] = go.pop(); if (i < 0 || j < 0 || i >= NX || j >= NY || gone(i, j) || solid.has(key(i, j))) continue; solid.add(key(i, j)); go.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } }   // что ни с чем не связано — отлетело
    const has = (i, j) => solid.has(key(i, j));
    const V = (i, j) => { const e = i === NX || ((j === 0 || j === NY) && i > 1) ? 0.1 : i <= 7 ? 1.05 : 0.46; return [X0 + i * dx + (hh(i, j, 63) - 0.5) * e, Y0 + j * dy + (hh(i, j, 65) - 0.5) * e]; };
    const zAt = (x, y) => (x < X0 + 8 ? (X0 + 8 - x) * 0.13 * (0.4 + 0.6 * hh(Math.round(y), 1, 67)) : 0);             // рваный край отогнут
    const two = (pts, inkF = face) => { m.poly(pts.map(([x, y]) => [x, y, Z + zAt(x, y)]), inkF); m.poly(pts.map(([x, y]) => [x, y, zAt(x, y)]).reverse(), back); };
    const wall = (a, b) => m.quad([a[0], a[1], zAt(...a)], [b[0], b[1], zAt(...b)], [b[0], b[1], Z + zAt(...b)], [a[0], a[1], Z + zAt(...a)], rim);
    const digit = (i, j) => i >= 11 && j >= 0 && j <= 5;                                                              // под цифрой жесть цела
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      if (!has(i, j)) continue;
      const A = V(i, j), B = V(i + 1, j), D = V(i + 1, j + 1), E = V(i, j + 1), open = (a, b) => i + a < NX && !has(i + a, j + b);
      // угол у рваного края, с двух сторон пустой, — срезан: жесть рвётся наискось, а не по клеткам
      { const l = open(-1, 0), r = open(1, 0), d = open(0, -1), u = open(0, 1), cut = i > 8 ? null : l && u ? [A, B, D] : l && d ? [B, D, E] : r && u ? [E, A, B] : r && d ? [D, E, A] : null; if (cut) { two(cut); for (let k = 0; k < 3; k++) wall(cut[k], cut[(k + 1) % 3]); continue; } }
      for (const [a, b, p, q] of [[-1, 0, A, E], [1, 0, B, D], [0, -1, A, B], [0, 1, E, D]]) if (open(a, b)) wall(p, q);
      const edge = j === 0 ? 1 : j === NY - 1 ? -1 : 0;
      if (digit(i, j) || hh(i, j, 71) > (edge ? 0.36 : 0.9)) { two([A, B, D, E]); if (edge) { const [p, q] = edge > 0 ? [A, B] : [E, D]; m.quad([p[0], p[1] + edge * 0.75, Z + zAt(...p) + 0.06], [q[0], q[1] + edge * 0.75, Z + zAt(...q) + 0.06], [q[0], q[1] + edge * 1.12, Z + zAt(...q) + 0.06], [p[0], p[1] + edge * 1.12, Z + zAt(...p) + 0.06], line); } continue; }
      // пробоина: восемь точек дыры против восьми точек клетки, края отогнуты лепестками
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], O = [B, mid(B, D), D, mid(D, E), E, mid(E, A), A, mid(A, B)], cx = (A[0] + D[0]) / 2 + (hh(i, j, 73) - 0.5) * 0.4, cy = (A[1] + D[1]) / 2 + (hh(i, j, 75) - 0.5) * 0.4, r = 0.36 + 0.36 * hh(i, j, 77);
      const H = O.map((p, k) => { const a = Math.atan2(p[1] - cy, p[0] - cx), q = r * (0.8 + 0.4 * hh(i * 7 + k, j, 79)); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
      for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8; two([O[k], O[k2], H[k2], H[k]]); }
      const out = hh(i, j, 81) < 0.6 ? -1 : 1;                                                                       // куда вышла пуля
      for (let k = 0; k < 8; k += 2) { const a = H[k], b = H[(k + 1) % 8], c = [cx + (a[0] - cx) * 1.5, cy + (a[1] - cy) * 1.5], z = zAt(cx, cy); m.tri([a[0], a[1], z + (out > 0 ? Z : 0)], [b[0], b[1], z + (out > 0 ? Z : 0)], [c[0], c[1], z + (out > 0 ? Z + 0.5 : -0.5)], rim); }
    }
    // остриё — целым листом, кромки; цифра
    { const b0 = V(NX, 0), b1 = V(NX, NY), tip = [TIP, (Y0 + Y1) / 2 + 0.2], ed = Array.from({ length: NY + 1 }, (_, j) => V(NX, j)); two([...ed.slice(0, 1), tip, ...ed.slice(1).reverse()]); wall(b0, tip); wall(tip, b1); for (const [e, q] of [[b0, 1], [b1, -1]]) { const a = [e[0], e[1] + q * 0.75], b = [tip[0] - 1.6, tip[1] - q * 0.18]; m.quad([a[0], a[1], Z + 0.06], [b[0], b[1], Z + 0.06], [b[0] - 0.5, b[1] + q * 0.36, Z + 0.06], [a[0], a[1] + q * 0.4, Z + 0.06], line); } }
    brush(m, WASTE_SAY.ws_0[0], (u, v) => [8.6 + u, Y0 + 1.9 + v, Z + 0.07], { h: 6.4, gap: 1, hw: 0.72, ink: INK, step: 9 });
    for (const y of [Y0 + 2.4, Y1 - 2.2]) m.box(-0.45, y - 0.45, Z, 0.45, y + 0.45, Z + 0.4, IRON);                    // болты
    for (const y of [Y0 + 2, Y1 - 2.6]) m.box(-6, y, -0.5, 6, y + 1, 0, IRON);                                         // планки сзади
    m.pop();
    const id = m.id(); for (let k = 0; k < 16; k++) { const x = -9 + hh(k, 1, 83) * 20, z = 5 + hh(k, 2, 83) * 15, y = G(x, z); m.push().move(x, y + 0.14, z).rotY(hh(k, 3, 83) * TAU).rotX(0.08); m.box(-0.17, -0.14, -0.7, 0.17, 0.2, 0.7, { ...BONE, id }); m.pop(); }   // гильзы
  });
}

// ── ОСТОВ ПЕРЕХВАТЧИКА ── «Остов чёрного перехватчика на боку. Баков три: основной, запасной, запасной к запасному. Все
// пустые. Все опечатаны». «Под капотом — нагнетатель, ремень снят». Лежит на боку, крышей к идущему: видны капот с
// нагнетателем, лобовое, крыша; днище — с той стороны. Корма ушла в песок. Колесо отдельно, ремень — кольцом на песке
const CAR = { YAW: -0.1, X: 3, Z: 0, LIFT: 5.6 };
// точка песка у машины: u — вдоль неё (к носу), n — от неё к идущему
const byCar = (u, n) => [CAR.X + u * Math.cos(CAR.YAW) + n * Math.sin(CAR.YAW), CAR.Z - u * Math.sin(CAR.YAW) + n * Math.cos(CAR.YAW)];
export function buildInterceptor(m, g) {
  return north(m, g, 0, G => {
    const y0 = Math.min(G(0, 0), G(-20, 6), G(20, -6)), BODY = T(0.12), SHUT = T(0.07), GLASS = INK;
    m.push().move(CAR.X, y0 + CAR.LIFT, CAR.Z).rotY(CAR.YAW).rotZ(0.085).rotX(-0.24);
    // оси машины: u — к носу, v — вверх от дороги, w — поперёк; лежит: v смотрит на идущего, w — в небо
    const P = (u, v, w) => [u, w, v - 8], q = (a, b, c, d, o) => m.quad(P(...a), P(...b), P(...c), P(...d), o);
    const S = [[-33, 11, 12, 10.6, 4.6, 8.4, 11], [-31.4, 12, 13, 11.6, 3.2, 8.6, 12.2], [-22, 12.4, 13.4, 11.8, 2.8, 8.8, 12.9], [-7, 12.4, 13.4, 11.6, 2.6, 8.8, 13], [9, 12.4, 13.4, 11.6, 2.6, 8.8, 12.9], [22, 12.4, 13.2, 11.4, 2.8, 8.6, 12.4], [31, 12, 12.8, 11.2, 3.4, 8.2, 11.5], [33.2, 11.2, 12, 10.4, 4.6, 7.8, 10.6]];
    const zone = [0, 0, 0, 1, 2, 2, 2], idT = [m.id(), m.id(), m.id()], idS = [m.id(), m.id(), m.id()], idL = [m.id(), m.id(), m.id()], idB = m.id();
    for (let i = 0; i + 1 < S.length; i++) {
      const [u0, a0, b0, c0, l0, k0, t0] = S[i], [u1, a1, b1, c1, l1, k1, t1] = S[i + 1], Zn = zone[i];
      q([u0, t0, -c0], [u1, t1, -c1], [u1, t1, c1], [u0, t0, c0], { ...BODY, id: idT[Zn] });                                    // капот, крышка
      for (const s of [-1, 1]) { q([u0, k0, s * b0], [u1, k1, s * b1], [u1, t1, s * c1], [u0, t0, s * c0], { ...BODY, tone: 0.15, id: idS[Zn] }); q([u0, l0, s * a0], [u1, l1, s * a1], [u1, k1, s * b1], [u0, k0, s * b0], { ...BODY, id: idL[Zn] }); }
      q([u0, l0, -a0], [u1, l1, -a1], [u1, l1, a1], [u0, l0, a0], { ...SHUT, id: idB });                                        // днище
    }
    for (const [i, e] of [[0, -1], [S.length - 1, 1]]) { const [u, a, b, c, l, k, t] = S[i]; m.poly([[-a, l], [a, l], [b, k], [c, t], [-c, t], [-b, k]].map(([w, v]) => P(u, v, w)), { ...BODY, id: m.id() });
      if (e > 0) { m.poly([[-6, 5.6], [6, 5.6], [6, 9.6], [-6, 9.6]].map(([w, v]) => P(u + 0.12, v, w)), GLASS); for (const w of [-4, -2, 0, 2, 4]) m.box(u, w - 0.2, 5.6 - 8, u + 0.35, w + 0.2, 9.6 - 8, { ...TIN, id: idB }); }   // решётка
      for (const s of [-1, 1]) { const w = s * 8.6, r = e > 0 ? 2 : 1.3; cyl(m, P(u - 0.4 * e, 7.6, w), P(u + 0.5 * e, 7.6, w), r + 0.6, 10, e > 0 ? { ...BONE, id: m.id() } : TIN, null); m.poly(Array.from({ length: 10 }, (_, j) => P(u + 0.3 * e, 7.6 + Math.sin(j / 10 * TAU) * r, w + Math.cos(j / 10 * TAU) * r)), INK); }   // фары пустые
      m.box(u + (e > 0 ? 0.6 : -2), -12.6, 3.4 - 8, u + (e > 0 ? 2 : -0.6), 12.6, 5.2 - 8, { ...TIN, tone: 0.4 }); }                // бампер
    // кабина: стойки, крыша; стёкол нет
    { const R = (u, w) => P(u, 18.6, w), Bs = (u, w) => P(u, 12.9, w), id = m.id(), roof = { ...BODY, tone: 0.16, id }, post = { ...BODY, tone: 0.2 };
      m.poly([R(1.2, -8.2), R(1.2, 8.2), R(-8.6, 8), R(-8.6, -8)], roof);
      const open = (a, b, c, d, inset) => { const mid = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4), I = [a, b, c, d].map(p => p.map((v, k) => lerp(v, mid[k], inset))), O = [a, b, c, d], o = { ...post, id: m.id() }; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; m.quad(O[k], O[k2], I[k2], I[k], o); } m.poly(I, GLASS); };
      open(Bs(9.6, -10.8), Bs(9.6, 10.8), R(1.2, 8.2), R(1.2, -8.2), 0.13);                                                     // лобовое
      open(Bs(-23, 10.4), Bs(-23, -10.4), R(-8.6, -8), R(-8.6, 8), 0.16);                                                       // заднее, пологое
      for (const s of [-1, 1]) { open(Bs(9.6, s * 10.8), Bs(-6, s * 11), R(-4.4, s * 8.1), R(1.2, s * 8.2), 0.15); m.quad(Bs(-6, s * 11), Bs(-23, s * 10.4), R(-8.6, s * 8), R(-4.4, s * 8.1), { ...BODY, id: m.id() }); } }
    // осколки лобового по углам — кость
    { const id = m.id(), Q = (a, b) => { const A = P(9.6, 12.9, -10.8 + 21.6 * a), B = P(1.2, 18.6, -8.2 + 16.4 * a); return [0, 1, 2].map(k => lerp(A[k], B[k], b) + (k === 2 ? 0.25 : k === 0 ? 0.12 : 0)); }; for (const t of [[[0.13, 0.13], [0.36, 0.13], [0.13, 0.4]], [[0.87, 0.87], [0.87, 0.5], [0.7, 0.87]], [[0.87, 0.13], [0.87, 0.34], [0.72, 0.13]], [[0.13, 0.87], [0.24, 0.87], [0.13, 0.62]]]) m.tri(...t.map(q => Q(...q)), { ...BONE, id }); }
    // нагнетатель из капота: корпус с рёбрами, раструб с тремя заслонками, шкивы — без ремня
    { const cx = 18, V = v => v - 8, sil = T(0.5, { emis: 0.06 }); m.box(13.6, -5, V(12), 22.6, 5, V(13.6), SHUT);
      m.box(cx - 4, -3.6, V(12.6), cx + 4, 3.6, V(18.2), { ...sil, id: m.id() }); const rid = m.id(); for (let k = 0; k < 6; k++) { const x = cx - 3.6 + k * 1.35; m.box(x, -3.95, V(13.4), x + 0.5, 3.95, V(17.6), { ...T(0.2), id: rid }); }
      m.box(cx - 4.6, -4.4, V(18.2), cx + 4.8, 4.4, V(18.9), SHUT);
      m.box(cx - 4, -4.8, V(18.9), cx + 4.6, 4.8, V(23.2), { ...T(0.36, { emis: 0.05 }), id: m.id() }); { const id = m.id(); for (const w of [-3.1, 0, 3.1]) m.poly(Array.from({ length: 10 }, (_, j) => [cx + 4.68, w + Math.cos(j / 10 * TAU) * 1.3, V(21) + Math.sin(j / 10 * TAU) * 1.3]), { ...INK, id }); }
      for (const [v, r] of [[16.4, 2.5], [12.9, 1.9]]) { cyl(m, [cx + 4, 0, V(v)], [cx + 5.8, 0, V(v)], r, 12, T(0.2), T(0.46)); cyl(m, [cx + 5.8, 0, V(v)], [cx + 6.2, 0, V(v)], r * 0.36, 6, INK, INK); } }
    // четыре выхлопа из порога (верхнего), колёса, днище
    for (let k = 0; k < 4; k++) m.tube([P(-3 + k * 3.4, 4, 11.6), P(-4 + k * 3.4, 4.6, 14.4), P(-6.4 + k * 3.4, 5.4, 15.4)], 0.8, 5, { ...TIN, id: m.id() });
    const wheel = (u, w, steer, n) => { m.push().move(...P(u, 4.8, w)).rotZ(steer); cyl(m, [0, -2, 0], [0, 2, 0], 4.9, n, T(0.09), T(0.13)); cyl(m, [0, 2, 0], [0, 2.2, 0], 2.9, n, TIN, TIN); { const id = m.id(); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; m.poly([[Math.cos(a) * 1, 2.26, Math.sin(a) * 1], [Math.cos(a - 0.36) * 2.5, 2.26, Math.sin(a - 0.36) * 2.5], [Math.cos(a + 0.36) * 2.5, 2.26, Math.sin(a + 0.36) * 2.5]], { ...INK, id }); } } m.pop(); };
    wheel(21, 13.2, 0.4, 14); wheel(-18.5, 12.2, 0, 12); wheel(-18.5, -11.2, 0, 8);
    { const id = m.id(), o = T(0.32, { id }); bar(m, P(16, 2.4, 0), P(-17, 2.8, 0), 0.9, o); bar(m, P(-18.5, 4.4, -10), P(-18.5, 4.4, 10), 1, o); bar(m, P(21, 4.2, -10), P(21, 4.2, 10), 0.8, o); m.tube([P(12, 2.2, 4), P(-8, 2, 4.6), P(-14, 2.2, 7), P(-32, 3, 7)], 0.7, 4, o); m.box(12, -3, 1 - 8, 21, 3, 3 - 8, o); }
    m.pop();
    // песок занёс корму и низ
    drift(m, g, G, ...byCar(-29, 2), 23, 15, 11.5, { a: CAR.YAW, sx: -2, sz: -2 }); drift(m, g, G, ...byCar(5, -1), 32, 9, 5.2, { a: CAR.YAW }); drift(m, g, G, ...byCar(25, -11), 17, 9, 6, { a: CAR.YAW });
    // колесо отдельно — плашмя; ремень кольцом
    { const x = 27, z = 18, y = G(x, z); m.push().move(x, y + 1.2, z).rotZ(0.16).rotX(0.2); cyl(m, [0, -1.6, 0], [0, 1.6, 0], 5, 14, T(0.1), T(0.13)); cyl(m, [0, 1.6, 0], [0, 1.85, 0], 3, 12, TIN, TIN); const id = m.id(); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; m.poly([[Math.cos(a), 1.92, Math.sin(a)], [Math.cos(a - 0.36) * 2.6, 1.92, Math.sin(a - 0.36) * 2.6], [Math.cos(a + 0.36) * 2.6, 1.92, Math.sin(a + 0.36) * 2.6]], { ...INK, id }); } m.pop(); }
    { const id = m.id(), n = 22, L = k => { const a = k / n * TAU, r = 1 + 0.28 * Math.sin(a * 2 + 0.6) + 0.12 * Math.sin(a * 3), x = 15 + Math.cos(a) * 6 * r, z = 25 + Math.sin(a) * 3.4 * r; return [x, G(x, z) + 0.12, z]; }; for (let k = 0; k < n; k++) { const a = L(k), b = L(k + 1); m.quad([a[0], a[1] - 0.4, a[2]], [b[0], b[1] - 0.4, b[2]], [b[0], b[1] + 1, b[2]], [a[0], a[1] + 1, a[2]], { ...INK, id }); m.quad([a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], [b[0] * 0.98 + 0.3, b[1] + 1, b[2] * 0.98 + 0.5], [a[0] * 0.98 + 0.3, a[1] + 1, a[2] * 0.98 + 0.5], T(0.3, { id })); } }
    // три бака в ряд: пробка, хомуты, на каждом — пломба на проволоке
    for (let k = 0; k < 3; k++) {
      const x = -27 + k * 9.6, z = 30 - k * 1.6, y = G(x, z), H = 12.6 - k * 0.7, R = 3.7 - k * 0.12;
      m.push().move(x, y, z).rotZ((hh(k, 1, 91) - 0.5) * 0.12).rotX((hh(k, 2, 91) - 0.5) * 0.1).rotY(k * 0.5);
      m.lathe([[R, -2.5], [R, H - 0.8], [R * 0.82, H], [0.01, H + 0.2]], 12, { ...T(0.56, { emis: 0.09 }), id: m.id() });
      for (const h of [2.2, H - 3]) m.lathe([[R + 0.18, h], [R + 0.18, h + 0.9]], 12, { ...T(0.14), id: m.id() });
      m.lathe([[1.1, H], [1.1, H + 1.3], [0.01, H + 1.3]], 8, { ...IRON, id: m.id() });
      m.pop();
      m.tube([[x, y + H + 0.9, z + 0.9], [x + 0.5, y + H - 0.6, z + R * 0.9], [x + 0.6, y + H - 2.6, z + R + 0.25]], 0.13, 3, INK); m.push().move(x + 0.6, y + H - 3.5, z + R + 0.2); cyl(m, [0, 0, 0], [0, 0, 0.45], 0.8, 9, SEAL, SEAL); m.pop();
    }
  });
}

// ── ЦИТАДЕЛЬ ── «Скала в три столба, на вершинах — сады. Внизу — толпа с вёдрами. Раз в день открывают трубу; вода идёт
// минуту». «С балкона перед минутой объявляют: к воде не привыкать». Людей нет (решение автора) — вёдра стоят в ряд сами.
// Начало формы — у подножия, под трубой: скала — за ним. Развёрнута к дороге на полчаса дуги (A): с дороги и от W видно три
// столба, а не один. Столб — связка глыб, поставленных одна на другую, каждая чуть своя: щели и уступы — рисунок скалы.
// Свет на скале — с востока, откуда ночью луна: днём солнце стоит над головой и стене не достаётся
export const CIT = {
  A: -0.5, P: [[0, -62, 40, 288, 9], [-106, -74, 33, 238, 8], [102, -72, 34, 214, 8]],     // столбы: x, z, радиус, высота, глыб в кольце
  W: 13, TOP: 126, PIPE: 62, DECK: 98,
};
const EAST = [0.78, 0.2, -0.59];
// краска глыбы: светлая сторона и тёмная — двумя номерами: линия идёт по ребру света, а не по каждой грани
const crag = (m, P, tone, s, last) => { const a = m.id(), b = m.id(); return i => { if (last && i === P.length - 1) return null; const w = m.D(P[i][0], P[i][1], P[i][2]), k = w[0] * EAST[0] + w[1] * EAST[1] + w[2] * EAST[2]; return T(tone + (hh(i, s, 31) - 0.5) * 0.1, { emis: 0.015 + 0.13 * sm((k - 0.12) / 0.75), id: k > 0.42 ? b : a }); }; };
// где кончается скала по лучу от точки (px, y, pz) в сторону (dx, dz): [сколько, плоскость]
function outer(hulls, px, y, pz, dx, dz) {
  let best = -1, face = null;
  for (const P of hulls) { let t0 = -1e9, t1 = 1e9, n1 = null; for (const q of P) { const nd = q[0] * dx + q[2] * dz, d = q[3] - q[0] * px - q[1] * y - q[2] * pz; if (Math.abs(nd) < 1e-9) { if (d < 0) t1 = -1e9; } else if (nd > 0) { if (d / nd < t1) { t1 = d / nd; n1 = q; } } else t0 = Math.max(t0, d / nd); } if (t1 > 0 && t1 >= t0 && t1 > best) { best = t1; face = n1; } }
  return [best, face];
}
const leaf = (id, dark) => ({ ...T(dark ? 0.2 : 0.27, { emis: dark ? 0.09 : 0.17 }), id });               // сад — одной массой: номер общий, линия — только по силуэту
// куст: ком листвы гранями, край — зубцами листьев
function bush(m, id, x, y, z, r, h, s, dark) {
  const o = leaf(id, dark), n = 6, R = [[0.7, -0.3], [1, 0.15], [0.74, 0.64], [0, 1]]; let A = null;
  for (const [q, v] of R) { const B = Array.from({ length: n }, (_, k) => { const a = k / n * TAU + s, l = 1 + (hh(k, s, v * 10) - 0.5) * 0.5; return [x + Math.sin(a) * r * q * l, y + h * (v + (hh(k, s, v * 7 + 3) - 0.5) * 0.2), z + Math.cos(a) * r * q * l]; });
    if (A) for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; if (q) m.quad(A[k], A[k2], B[k2], B[k], o); else m.tri(A[k], A[k2], [x, y + h, z], o); } A = B; }
  for (let k = 0; k < 8; k++) { const a = hh(k, s, 101) * TAU, v = 0.05 + hh(k, s, 103) * 0.85, q = r * (v < 0.64 ? lerp(0.82, 0.55, v / 0.64) : lerp(0.55, 0.05, (v - 0.64) / 0.36)), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q, py = y + h * v, t = 0.42 * r; m.tri([px - Math.cos(a) * t * 0.4, py, pz + Math.sin(a) * t * 0.4], [px + Math.cos(a) * t * 0.4, py + t * 0.2, pz - Math.sin(a) * t * 0.4], [px + Math.sin(a) * t * 0.8, py + t, pz + Math.cos(a) * t * 0.8], o); }
}
// подошва столба: скошенные глыбы вокруг — [x, z, радиус поверху]; те же места держат упоры
const skirt = ([cx, cz, R], s) => Array.from({ length: 7 }, (_, k) => { const a = (k + 0.7 * hh(k, s, 119)) / 7 * TAU, d = R * (0.92 + 0.22 * hh(k, s, 121)); return [cx + Math.sin(a) * d, cz + Math.cos(a) * d, R * (0.24 + 0.18 * hh(k, s, 125))]; });
function pillar(m, G, [cx, cz, R, H, N], s, y0) {
  const all = [], put = (P, tone, sd, last, hide) => { all.push(P); const f = crag(m, P, tone, sd, last); hull(m, P, i => (hide && hide(P[i]) ? null : f(i))); };
  const waist = t => (t < 0.5 ? lerp(1.12, 0.88, t * 2) : lerp(0.88, 1.03, t * 2 - 1));        // у земли шире, в поясе уже, верх нависает
  for (let c = 0; c <= N; c++) {
    const core = c === N, a = (c + 0.5 * hh(c, s, 105)) / N * TAU, w = core ? R * 0.74 : R * (0.35 + 0.13 * hh(c, s, 107)), out = [Math.sin(a), Math.cos(a)];
    const top = y0 + H * (core ? 0.985 : hh(c, s, 109) < 0.36 ? 0.97 + 0.03 * hh(c, s, 110) : 0.62 + 0.3 * hh(c, s, 109)), n = core ? 3 : 3 + Math.floor(hh(c, s, 111) * 2.6); let y = y0 - 24;
    for (let k = 0; k < n; k++) {
      const last = k === n - 1, y1 = last ? top : lerp(y0, top, (k + 1 + (hh(c, k, s + 113) - 0.5) * 0.7) / n), t = clamp(((y + y1) / 2 - y0) / H, 0, 1), sd = s * 100 + c * 10 + k;
      const o = core ? 0 : R * 0.6 * waist(t) * (0.95 + 0.12 * hh(c, k, s + 115)), ww = w * waist(t) * (1.08 - 0.05 * k) * (0.92 + 0.18 * hh(c, k, s + 117));
      put(block(cx + out[0] * o, cz + out[1] * o, y - 1.5, y1, ww, sd, { K: core ? 8 : 6, slope: k === 0 ? 0.13 : last ? 0.02 : 0.055, tip: last ? 0.1 : 0.35, cut: last ? 3 : 2 }), 0.36 + 0.2 * hh(c, k, s + 118), sd, !last,
        core || last ? null : q => q[0] * out[0] + q[2] * out[1] < -0.45);                                     // грань, обращённая внутрь связки, не видна
      y = y1 - 2;
    }
  }
  skirt([cx, cz, R], s).forEach(([x, z, r], k) => { const g0 = G(x, z), h = H * (0.05 + 0.13 * hh(k, s, 123)); put(block(x, z, g0 - 9, g0 + h, r + 3, s * 50 + k, { K: 6, slope: 0.3, tip: 0.5, cut: 2 }), 0.5, s * 50 + k, true); });
  for (let k = 0; k < 5; k++) { const a = hh(k, s, 127) * TAU, d = R * (1.4 + 0.3 * hh(k, s, 129)), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, r = 2 + 2.6 * hh(k, s, 130); hull(m, stone(x, G(x, z) + r * 0.2, z, r * 1.2, r * 0.9, r, s * 40 + k, 11), rock(m, 0.46, k + s, 0.05)); }
  // окна в скале: тёмные норы
  for (let k = 0, n = 0; k < 14 && n < 6; k++) {
    const a = hh(k, s, 171) * TAU, y = y0 + H * (0.22 + 0.6 * hh(k, s, 173)), [d, f] = outer(all, cx, y, cz, Math.sin(a), Math.cos(a)); if (!f || d < 0 || Math.abs(f[1]) > 0.35) continue; n++;
    const l = Math.hypot(f[0], f[2]), nx = f[0] / l, nz = f[2] / l, p = [cx + Math.sin(a) * d, y, cz + Math.cos(a) * d], w = 1.5 + hh(k, s, 175), h = 3.4 + 2 * hh(k, s, 177);
    m.poly([[-w, 0], [w, 0], [w, h], [w * 0.5, h + 1.5], [-w * 0.5, h + 1.5], [-w, h]].map(([u, v]) => [p[0] + nz * u + nx * 0.2, p[1] + v, p[2] - nx * u + nz * 0.2].map((q, i) => (i === 0 ? q - nx * f[1] / l * v : i === 2 ? q - nz * f[1] / l * v : q))), INK);
  }
  return all;
}
// пальма: ствол дугой, листья веером
function palm(m, id, x, y, z, h, s) {
  const lx = (hh(s, 1, 241) - 0.5) * h * 0.4, lz = (hh(s, 2, 241) - 0.5) * h * 0.4, o = leaf(id, false); m.tube([[x, y - 6, z], [x + lx * 0.3, y + h * 0.5, z + lz * 0.3], [x + lx, y + h, z + lz]], t => 1.5 - 0.6 * t, 4, T(0.2));
  for (let k = 0; k < 9; k++) { const a = (k + 0.6 * hh(k, s, 243)) / 9 * TAU, L = 11 + 5 * hh(k, s, 245), c = Math.sin(a), d = Math.cos(a), P = (t, e) => [x + lx + c * L * t + d * e, y + h + L * (0.5 * t - 1.05 * t * t), z + lz + d * L * t - c * e]; m.quad(P(0, -0.4), P(0, 0.4), P(0.55, 2.1), P(0.55, -2.1), o); m.tri(P(0.55, -2.1), P(0.55, 2.1), P(1, 0), o); }
}
function garden(m, [cx, cz, R, H], s, y0, all) {
  const y = y0 + H * 0.965, at = (a, d) => [cx + Math.sin(a) * d, cz + Math.cos(a) * d], id = m.id();
  for (let k = 0; k < 12; k++) { const [x, z] = at((k + 0.5 * hh(k, s, 131)) / 12 * TAU, R * (0.7 + 0.28 * hh(k, s, 133))), q = 6 + 5 * hh(k, s, 135); bush(m, id, x, y + 2, z, q, q * (0.9 + 0.7 * hh(k, s, 137)), k + s * 3, k % 3 === 0); }
  for (let k = 0; k < 3; k++) { const [x, z] = at((k + hh(k, s, 139)) / 3 * TAU, R * 0.45), q = 10 + 5 * hh(k, s, 143), h = 14 + 12 * hh(k, s, 145); m.tube([[x, y - 6, z], [x + 1.5, y + h * 0.6, z], [x, y + h, z + 1]], 1.2, 4, T(0.2)); bush(m, id, x - q * 0.4, y + h - 2, z, q, q * 0.8, k + s * 7, false); bush(m, id, x + q * 0.5, y + h + 3, z + q * 0.3, q * 0.8, q * 0.8, k + s * 11, true); }   // деревья
  for (let k = 0; k < 3; k++) { const [x, z] = at((k + 0.5 + hh(k, s, 147) * 0.5) / 3 * TAU, R * 0.72); palm(m, id, x, y, z, 24 + 16 * hh(k, s, 149), s * 9 + k); }
  for (let k = 0; k < 19; k++) {                                                              // плети — отвесно с края, мимо скалы
    const a = (k + 0.8 * hh(k, s, 151)) / 19 * TAU, sn = Math.sin(a), cs = Math.cos(a), L = 14 + 72 * hh(k, s, 155) ** 2, w = 1.5 + 2 * hh(k, s, 157), top = y + 6, o = leaf(id, k % 2 === 0);
    let d = R * 0.5; for (let v = top - L; v <= y; v += 9) d = Math.max(d, outer(all, cx, v, cz, sn, cs)[0]); d += 1;
    const P = (v, e) => { const q = 1 - 0.7 * (top - v) / L, sw = Math.sin(v * 0.3 + k) * 0.7; return [cx + sn * d + cs * (w * q * e + sw), v, cz + cs * d - sn * (w * q * e + sw)]; };
    m.quad([cx + sn * R * 0.6 - cs * w, top + 2, cz + cs * R * 0.6 + sn * w], [cx + sn * R * 0.6 + cs * w, top + 2, cz + cs * R * 0.6 - sn * w], P(top, 1), P(top, -1), o);
    for (let v = top; v > top - L; v -= 8) { const n = Math.max(top - L, v - 8); m.quad(P(v, -1), P(v, 1), P(n, 0.55), P(n, -0.55), o); }
  }
}
// висячий мостик: два каната, доски
function bridge(m, a, b, sag) {
  const n = 15, W = 2.6, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), px = -dz / l * W, pz = dx / l * W, at = (t, s) => [lerp(a[0], b[0], t) + px * s, lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t) + pz * s];
  for (const s of [-1, 1]) for (const up of [0, 6]) m.tube(Array.from({ length: 8 }, (_, k) => { const p = at(k / 7, s); return [p[0], p[1] + up, p[2]]; }), 0.4, 3, T(0.3));
  const id = m.id(); for (let k = 0; k < n; k++) { if (hh(k, 3, 159) < 0.14) continue; const t = (k + 0.15) / n, u = t + 0.68 / n; m.quad(at(t, -1.1), at(t, 1.1), at(u, 1.1), at(u, -1.1), T(0.4, { id, emis: 0.05 })); }
}
export function buildCitadel(m, g) {
  return north(m, g, CIT.A, G => {
    const { P, W, TOP, PIPE, DECK } = CIT, y0 = G(0, 0), rocks = [];
    P.forEach(([x, z, r, h, n], i) => { const yb = Math.min(y0, ...Array.from({ length: 12 }, (_, k) => G(x + Math.sin(k / 12 * TAU) * r, z + Math.cos(k / 12 * TAU) * r))), q = [x, z, r, h - yb, n]; rocks.push(pillar(m, G, q, i + 1, yb)); garden(m, q, i + 1, yb, rocks[i]); });
    // тёсаная стена в скале: ряды камня, труба с вентилем, известковый потёк, дверь на балкон, рупоры
    let zf = -60; for (let x = -W; x <= W; x += 4) for (let y = 4; y < 60; y += 8) zf = Math.max(zf, -62 + outer(rocks[0], x, y0 + y, -62, 0, 1)[0]); zf += 1.5;
    for (let k = 0, y = y0 - 10; y < y0 + TOP; k++, y += 13.6) { const e = k % 2 ? 0.6 : 0; m.box(-W - e, y, zf - 34, W + e, Math.min(y0 + TOP, y + 13.2), zf - (e ? 0 : 0.4), T(0.46 + (hh(k, 3, 161) - 0.5) * 0.1, { emis: 0.05 })); }
    { const y = y0 + PIPE, z = zf; cyl(m, [0, y, z - 4], [0, y, z + 13], 6.6, 14, T(0.18), T(0.2)); cyl(m, [0, y, z + 10.6], [0, y, z + 13.4], 8.2, 14, T(0.36, { emis: 0.04 }), T(0.42, { emis: 0.04 })); m.poly(Array.from({ length: 14 }, (_, k) => [Math.cos(k / 14 * TAU) * 5.6, y + Math.sin(k / 14 * TAU) * 5.6, z + 13.5]), INK);
      const o = T(0.36), c = [10.4, y + 8]; cyl(m, [c[0], c[1], z], [c[0], c[1], z + 5], 0.8, 5, o, o); m.tube(Array.from({ length: 11 }, (_, k) => [c[0] + Math.cos(k / 10 * TAU) * 4.4, c[1] + Math.sin(k / 10 * TAU) * 4.4, z + 5]), 0.6, 4, o); for (const a of [0.4, 0.4 + Math.PI / 2]) bar(m, [c[0] - Math.cos(a) * 4.4, c[1] - Math.sin(a) * 4.4, z + 5], [c[0] + Math.cos(a) * 4.4, c[1] + Math.sin(a) * 4.4, z + 5], 0.4, o, 3);   // вентиль
      const lime = { ...BONE, id: m.id() }; for (let k = 0; k < 6; k++) { const x0 = -4.6 + k * 1.8, end = y0 + 3 + 30 * hh(k, 1, 163), w0 = 0.5 + 0.55 * hh(k, 2, 163), n = 9, X = t => x0 + Math.sin(t * 5 + k * 2) * 0.55 * t, Wd = t => w0 * (t < 0.12 ? 0.5 + 4 * t : 1) * (1 - 0.8 * t * t); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ya = lerp(y - 7.4, end, a), yb = lerp(y - 7.4, end, b); m.quad([X(b) - Wd(b), yb, z + 0.14], [X(b) + Wd(b), yb, z + 0.14], [X(a) + Wd(a), ya, z + 0.14], [X(a) - Wd(a), ya, z + 0.14], lime); } } }   // потёк сух: вода была вчера
    { const y = y0 + DECK, z = zf, o = T(0.44, { emis: 0.05 }), rail = T(0.24); m.box(-5, y, z - 1, 5, y + 17, z + 0.25, INK); m.box(-6.4, y + 17, z - 0.5, 6.4, y + 19, z + 1.2, o); m.box(-15, y - 2.6, z - 1, 15, y, z + 10, o); for (const x of [-11, 0, 11]) m.poly([[x, y - 2.6, z], [x, y - 11, z], [x, y - 2.6, z + 8.5]], rail);
      const id = m.id(); for (let k = 0; k <= 8; k++) m.box(-14.6 + k * 3.6, y, z + 9, -14 + k * 3.6, y + 7.4, z + 9.5, { ...rail, id }); m.box(-15, y + 7.4, z + 8.8, 15, y + 8.4, z + 9.8, { ...rail, id });
      for (const s of [-1, 1]) { m.push().move(s * 11.5, y + 14.6, z + 0.5).rotY(s * 0.4).rotX(Math.PI / 2 + 0.2); m.lathe([[0.7, 0], [1.2, 2.4], [2.6, 5.4], [4.6, 8]], 10, { ...T(0.22), id: m.id() }); m.poly(m.ring(10, 7.4, 4), INK); m.pop(); } }
    // чаша под трубой и вёдра в ряд: очередь стоит, людей нет
    { const z = zf + 14, y = G(0, z); m.push().move(0, y, z); m.lathe([[10.8, -8], [11.2, 3.4], [9.6, 3.9], [9, 1.4]], 12, { ...T(0.44, { emis: 0.05 }), id: m.id() }); m.poly(m.ring(12, 1.6, 9.2), INK); m.pop(); }
    for (let k = 0; k < 14; k++) { const x = 3 + Math.sin(k * 0.33 + 0.4) * 9 + (hh(k, 1, 169) - 0.5) * 2.4, z = zf + 30 + k * 5.7 + (hh(k, 2, 169) - 0.5) * 1.6; bucket(m, x, G(x, z), z, k); }
    // мостики между столбами: от скалы до скалы; подъёмник на низком столбе
    const span = (i, j, y, sag) => { const a = P[i], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), A = outer(rocks[i], a[0], y, a[1], dx / l, dz / l)[0] - 2, B = outer(rocks[j], b[0], y - 6, b[1], -dx / l, -dz / l)[0] - 2; bridge(m, [a[0] + dx / l * A, y, a[1] + dz / l * A], [b[0] - dx / l * B, y - 6, b[1] - dz / l * B], sag); };
    span(0, 1, y0 + 152, 8); span(0, 2, y0 + 128, 7);
    { const [cx, cz, r, h] = P[2], x = cx + 8, z = cz + r + 14, o = T(0.24); bar(m, [x, h - 8, z - 30], [x, h + 20, z - 30], 1.5, o); bar(m, [x, h + 21, z - 40], [x, h + 15, z], 1.3, o); bar(m, [x, h + 15.4, z - 1], [x, h - 82, z - 1], 0.4, IRON, 3); m.box(x - 8, h - 98, z - 8, x + 8, h - 96, z + 6, T(0.34)); for (const [a, b] of [[-7, -7], [7, -7], [-7, 5], [7, 5]]) bar(m, [x, h - 82, z - 1], [x + a, h - 96, z + b], 0.3, IRON, 3); }
  });
}
function bucket(m, x, y, z, k) {
  const tone = [0.56, 0.2, 0.42, 0.62, 0.3][k % 5], fall = k === 8; m.push().move(x, y + (fall ? 1.9 : 0), z).rotY(k * 1.3); if (fall) m.rotZ(1.45); else m.rotZ((hh(k, 1, 167) - 0.5) * 0.16);
  m.lathe([[1.55, -0.6], [2.15, 4.4]], 7, { ...T(tone, { emis: 0.05 }), id: m.id() }); m.lathe([[2.3, 4.3], [2.3, 4.8]], 7, { ...T(0.2), id: m.id() }); m.poly(m.ring(7, 4.35, 2.1), INK);
  m.tube(Array.from({ length: 5 }, (_, j) => { const a = j / 4 * Math.PI; return [Math.cos(a) * 2.2, 4.4 + Math.sin(a) * (k % 3 ? 0.9 : 3), Math.sin(a) * (k % 3 ? 2.2 : 0.4)]; }), 0.16, 3, T(0.3)); m.pop();
}

// ── ЦИСТЕРНА С ВОПРОСОМ ── «На борту цистерны, кривыми буквами: „КТО УБИЛ МИР?“». «Под надписью — штамп, ровный…» — слова
// штампа в осмотре с изнанки, на борту от него — рамка. Полуприцеп без тягача: на опорных ногах, тележка на трёх осях;
// бак тёмный, буквы костью — вопрос виден раньше самой цистерны. Под ней можно пройти
export const TANK = { A: 0.36, L: 71, RY: 16.6, RZ: 15.4, LOW: 24, LEG: 36, AXLE: [-56, -40, -24] };
export function buildTanker(m, g) {
  return north(m, g, TANK.A, G => {
    const { L, RY, RZ, LOW, LEG, AXLE } = TANK, hi = Math.max(...[-66, -44, -22, 0, 22, 44, 66].flatMap(x => [-12, 0, 12].map(z => G(x, z)))), cy = hi + LOW + RY, N = 24, E = 2.5;
    const sec = (a, k = 1) => { const c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / E); return [q(s) * RY * k, q(c) * RZ * k]; };   // сечение — чемоданом: бока ровнее, буквы не уходят за край
    m.push().move(0, cy, 0).rotZ(-0.022);
    const xs = [[-L - 4.6, 0.5], [-L - 3.4, 0.8], [-L, 1], [L, 1], [L + 3.4, 0.8], [L + 4.6, 0.5]], ring = ([x, k]) => Array.from({ length: N }, (_, j) => { const [y, z] = sec(j / N * TAU, k); return [x, y, z]; }), o = T(0.17, { id: m.id() });
    let A = ring(xs[0]); m.poly(A, { ...o, id: m.id() });
    for (let i = 1; i < xs.length; i++) { const B = ring(xs[i]), oo = i === 3 ? o : { ...T(0.2), id: m.id() }; for (let j = 0; j < N; j++) { const j2 = (j + 1) % N, up = Math.sin((j + 0.5) / N * TAU); m.quad(A[j], A[j2], B[j2], B[j], { ...oo, tone: 0.15 + 0.11 * Math.max(0, up), emis: 0.05 * Math.max(0, up) }); } A = B; } m.poly(A, { ...o, id: m.id() });
    for (const x of [-L + 1, -47, -23.5, 0, 23.5, 47, L - 1]) { const id = m.id(), P = (w, k) => Array.from({ length: N }, (_, j) => { const [y, z] = sec(j / N * TAU, k); return [w, y, z]; }), a = P(x - 0.7, 1.025), b = P(x + 0.7, 1.025); for (let j = 0; j < N; j++) { if (Math.abs(x) < 60 && (j < N / 4 || j >= N * 3 / 4)) continue; const j2 = (j + 1) % N; m.quad(a[j], a[j2], b[j2], b[j], T(0.3, { id })); } }   // пояса; с лица закрашены под надпись
    // бок по дуге: v — вверх от середины бака по его обводу
    const side = (off = 0.14) => (u, v) => { const [y, z] = sec(v / 15.6, 1), l = Math.hypot(y / RY / RY, z / RZ / RZ) || 1; return [u, y + y / RY / RY / l * off, z + z / RZ / RZ / l * off]; };
    brush(m, WASTE_SAY.ws_3[0], (u, v) => side()(u, v - 3.9), { h: 12.2, gap: 2.2, hw: 1.08, ink: BONE, wild: 0.85, drip: 0.5, step: 2.6, s: 5 });
    { const S = side(0.16), id = m.id(), ln = { ...BONE, id }, x0 = -11, x1 = 21, y0 = -13.4, y1 = -8, w = 0.36, line = (a, b, c, d) => { const n = Math.ceil((b - a) / 9); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); m.quad(S(p, c), S(q, c), S(q, d), S(p, d), ln); } };   // штамп: рамка двойной линией, строки пусты
      line(x0, x1, y0, y0 + w); line(x0, x1, y1 - w, y1); for (const x of [x0, x1 - w]) for (let k = 0; k < 3; k++) m.quad(S(x, lerp(y0, y1, k / 3)), S(x + w, lerp(y0, y1, k / 3)), S(x + w, lerp(y0, y1, (k + 1) / 3)), S(x, lerp(y0, y1, (k + 1) / 3)), ln);
      line(x0 + 0.9, x1 - 0.9, y0 + 0.85, y0 + 1.05); line(x0 + 0.9, x1 - 0.9, y1 - 1.05, y1 - 0.85); }
    // верх: дорожка, люки; рама снизу
    m.box(-L + 6, RY - 0.2, -3, L - 8, RY + 0.9, 3, T(0.26)); for (const x of [-46, -2, 42]) { m.push().move(x, 0, 0); m.lathe([[4.6, RY + 0.6], [4.6, RY + 2.8], [3.6, RY + 3.6], [0.01, RY + 4]], 12, { ...T(0.3), id: m.id() }); m.pop(); }
    for (const s of [-1, 1]) m.box(-L + 2, -RY - 1.6, s * 5 - 0.9, L - 14, -RY + 2.4, s * 5 + 0.9, IRON);
    m.box(L - 22, -RY - 2, -7, L - 2, -RY + 1.4, 7, T(0.14));                                                                 // плита сцепки
    // лестница на корме, рукав вдоль бока с той стороны
    for (const s of [-1, 1]) bar(m, [-L - 5.4, -RY - 2, s * 3], [-L - 5.4, RY + 5, s * 3], 0.5, IRON); for (let k = 0; k < 9; k++) bar(m, [-L - 5.4, -RY + k * 4.2, -3], [-L - 5.4, -RY + k * 4.2, 3], 0.32, IRON, 3);
    cyl(m, [-L + 8, -RY * 0.52, -RZ - 0.6], [L - 26, -RY * 0.52, -RZ - 0.6], 1.9, 8, T(0.3), INK);
    m.box(-L - 3, -RY - 3.4, -14, -L - 1.4, -RY - 0.6, 14, T(0.4)); for (const s of [-1, 1]) m.poly(Array.from({ length: 8 }, (_, k) => [-L - 3.1, -RY - 2 + Math.sin(k / 8 * TAU) * 0.9, s * 11 + Math.cos(k / 8 * TAU) * 0.9]), INK);
    m.pop();
    // ноги: каждая — до своей земли; тележка: колёса осели в песок, подкрылки
    for (const s of [-1, 1]) { const z = s * 8, y = G(LEG, z); m.box(LEG - 1.7, y + 4, z - 1.7, LEG + 1.7, cy - RY + 1, z + 1.7, IRON); m.box(LEG - 1.1, y - 3, z - 1.1, LEG + 1.1, y + 5, z + 1.1, T(0.4)); m.box(LEG - 3.4, y - 1.4, z - 3.4, LEG + 3.4, y + 0.5, z + 3.4, T(0.3)); }
    bar(m, [LEG, G(LEG, -8) + 15, -8], [LEG, G(LEG, 8) + 9, 8], 0.6, IRON); bar(m, [LEG, G(LEG, 8) + 15, 8], [LEG, G(LEG, -8) + 9, -8], 0.6, IRON);
    const WR = 8, axY = AXLE.map(x => Math.max(G(x, -10), G(x, 10), G(x, 0)) + WR - 2);
    AXLE.forEach((x, i) => { bar(m, [x, axY[i], -11], [x, axY[i], 11], 1.1, T(0.24)); for (const s of [-1, 1]) { cyl(m, [x, axY[i], s * 7.4], [x, axY[i], s * 13.4], WR, 14, T(0.08), T(0.12)); cyl(m, [x, axY[i], s * 13.4], [x, axY[i], s * 13.9], 3.8, 10, TIN, TIN); m.poly(Array.from({ length: 7 }, (_, k) => [x + Math.cos(k / 7 * TAU) * 1.4, axY[i] + Math.sin(k / 7 * TAU) * 1.4, s * 14.02]), INK); } });
    { const y = Math.max(...axY), x0 = AXLE[0] - 7, x1 = AXLE[2] + 9, top = cy - RY + 1; m.box(x0, y + 5.4, -6, x1, top - 3, 6, T(0.1)); for (const s of [-1, 1]) { m.box(x0 - 1, y + 1.2, s * 6 - 0.8, x1 + 1, y + 4.6, s * 6 + 0.8, T(0.22)); for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 4]) m.box(x - 1, y + 4.6, s * 6 - 0.7, x + 1, top, s * 6 + 0.7, IRON); for (let i = 0; i < 2; i++) { const a = [x0 + 4, (x0 + x1) / 2, x1 - 4]; bar(m, [a[i], y + 5, s * 6.2], [a[i + 1], top - 3, s * 6.2], 0.6, IRON, 3); } } }   // рама тележки
    { const y = Math.max(...axY) + WR + 1.4; for (const s of [-1, 1]) { m.box(AXLE[0] - 9, y, s > 0 ? 6.6 : -14, AXLE[2] + 9, y + 0.7, s > 0 ? 14 : -6.6, T(0.32)); m.quad([AXLE[0] - 9, y, s * 6.6], [AXLE[0] - 9, y, s * 14], [AXLE[0] - 11, y - 9, s * 14], [AXLE[0] - 11, y - 9, s * 6.6], T(0.12)); } }
    for (const x of AXLE) for (const s of [-1, 1]) drift(m, g, G, x + s * 2, s * 11, 11, 7, 2.8, { n: 10 });
    drift(m, g, G, -58, -4, 18, 20, 4.4);
  });
}

// ── КУПОЛ-КЛЕТКА ── «Купол из прутьев. На воротах правило в две строки: „ДВОЕ ВХОДЯТ. ОДИН ВЫХОДИТ“». Стоит поперёк дороги
// между двумя гребнями: ворота — на северном, выход — на южном, внутри — ложбина. Нижнее кольцо ровное, прутья от него — до
// своей земли, где бы она ни была: песок ходит сквозь клетку, человек — нет, только в ворота. Ворота широки: лента уже сносит
// вбок, а пройти насквозь можно, не поворачивая. Внутри пусто; висят два пояса на ремнях (живое: ходят на ветру)
export const DOME = { R: 90, H: 76, N: 20, GATE: 19, TOP: 33, LAT: [0, 0.27, 0.55, 0.84, 1.12, 1.36] };
const domeRing = G => { const { R } = DOME; return Math.max(...Array.from({ length: 48 }, (_, k) => { const a = k / 48 * TAU; return Math.abs(Math.sin(a)) < 0.25 ? -1e9 : G(Math.sin(a) * R, Math.cos(a) * R); })) + 1.2; };
const ribAt = k => (k + 0.5) / DOME.N * TAU;                                       // ворота — в углах 0 (север) и π (юг), между двумя рёбрами
const onDome = (yr, a, f) => [Math.sin(a) * DOME.R * Math.cos(f), yr + DOME.H * Math.sin(f), Math.cos(a) * DOME.R * Math.cos(f)];
// сколько рёбер от середины ворот до ребра k (0 — ближайшее): рёбра у ворот стоят на их балке, пролёты рядом закрыты створками рамы
const fromGate = k => { const h = DOME.N / 2, n = ((k % h) + h) % h; return Math.min(n, h - 1 - n); };
const span3 = k => { const h = DOME.N / 2, n = ((k % h) + h) % h; return n === h - 1 || n === 0 || n === h - 2; };                 // пролёт k → k + 1: ворота и по одному с боков
export function buildDome(m, g, o = {}) {
  return north(m, g, 0, G => {
    const { R, H, N, GATE, TOP, LAT } = DOME, yr = domeRing(G), rib = T(0.2), thin = T(0.24), Z = R + 1;
    const gy = [1, -1].map(s => Math.max(G(-GATE, s * Z), G(GATE, s * Z), G(0, s * Z))), beam = z => gy[z > 0 ? 0 : 1] + TOP + 1.5;
    for (let k = 0; k < N; k++) {
      const a = ribAt(k), x = Math.sin(a) * R, z = Math.cos(a) * R;
      if (fromGate(k) === 0) { const yb = beam(z), f = Math.asin(clamp((yb - yr) / H, 0.1, 0.9)), q = onDome(yr, a, f); bar(m, [x, yb, Math.sign(z) * Z], q, 1.2, rib); m.tube([q, ...LAT.filter(l => l > f + 0.05).map(l => onDome(yr, a, l))], 1.4, 4, rib); continue; }   // ребро над воротами
      const pts = [[x, G(x, z) - 4, z]]; if (yr - G(x, z) > 6) pts.push([x, yr - 2, z]);
      m.tube([...pts, ...LAT.map(f => onDome(yr, a, f))], 1.4, 4, rib);                                                       // ребро: из песка до венца
    }
    LAT.forEach((f, j) => { for (let k = 0; k < N; k++) { if (j < 2 && span3(k)) continue; bar(m, onDome(yr, ribAt(k), f), onDome(yr, ribAt(k + 1), f), j === 0 || j === LAT.length - 1 ? 1.4 : 0.95, j === 0 ? rib : thin); } });
    for (let j = 0; j + 1 < LAT.length; j++) for (let k = 0; k < N; k++) { if ((j < 2 && span3(k)) || hh(k, j, 171) < 0.07) continue; const s = (j + k) % 2; bar(m, onDome(yr, ribAt(k + s), LAT[j]), onDome(yr, ribAt(k + 1 - s), LAT[j + 1]), 0.55, thin, 3); }   // раскосы: где-то выпали
    // частые прутья у земли — не пролезть; где земля низко — ещё одна перекладина
    const cage = (p, q, up) => { const lo = Math.max(G(p[0], p[2]), G(q[0], q[2])), mid = lo + (yr - lo) * 0.45; if (yr - lo > 16) bar(m, [p[0], mid, p[2]], [q[0], mid, q[2]], 0.9, thin);
      for (const t of [0.26, 0.5, 0.74]) { const x = lerp(p[0], q[0], t), z = lerp(p[2], q[2], t), bend = hh(x, z, 173) < 0.07 ? 5 : 0; m.tube([[x, G(x, z) - 3, z], [x * (1 + bend / R), (G(x, z) + yr) / 2 + 3, z * (1 + bend / R)], [0, 1, 2].map(k => lerp(p[k + 3], q[k + 3], t) - (k === 1 ? up : 0))], 0.6, 3, thin); } };
    for (let k = 0; k < N; k++) if (!span3(k)) cage([...onDome(yr, ribAt(k), 0), ...onDome(yr, ribAt(k), LAT[1])], [...onDome(yr, ribAt(k + 1), 0), ...onDome(yr, ribAt(k + 1), LAT[1])], 0);
    { const top = onDome(yr, 0, Math.PI / 2), hub = LAT[LAT.length - 1]; for (let k = 0; k < N; k += 4) bar(m, onDome(yr, ribAt(k), hub), top, 0.9, thin); m.push().move(...top).lathe([[2.6, -1.4], [3, 0], [2, 1.4], [0.01, 1.8]], 10, { ...rib, id: m.id() }); m.pop(); }
    // ворота: рама перед прутьями, по бокам — глухие пролёты до второго ребра, створки распахнуты; над северными — щит с правилом
    for (const s of [1, -1]) {
      const z = s * Z, y = gy[s > 0 ? 0 : 1], o2 = T(0.22);
      for (const x of [-1, 1]) {
        const px = x * GATE, a2 = s > 0 ? x * ribAt(1) : Math.PI - x * ribAt(1), r0 = onDome(yr, a2, 0), r1 = onDome(yr, a2, LAT[1]);
        m.box(px - 1.7, G(px, z) - 5, z - 1.7, px + 1.7, y + TOP + 1.7, z + 1.7, o2);
        bar(m, [px, yr, z], r0, 1.4, rib); bar(m, [px, r1[1], z], r1, 0.95, thin); bar(m, [px, y + TOP + 1, z], onDome(yr, a2, LAT[2]), 1, thin); bar(m, [px, r1[1], z], r0, 0.55, thin, 3);
        cage([px, yr, z, px, r1[1], z], [...r0, ...r1], 0);
      }
      m.box(-GATE - 3, y + TOP, z - 1.5, GATE + 3, y + TOP + 3, z + 1.5, o2);
      for (const x of [-1, 1]) { const w = 16, a = x * 1.25, hx = x * (GATE + 0.6); for (let k = 0; k <= 4; k++) { const d = w * k / 4, px = hx + x * d * 0.62, pz = z + s * d * 0.78, g0 = G(px, pz); bar(m, [px, g0 + (k % 4 ? 2 : -1.5), pz], [px, y + TOP - 6, pz], k % 4 ? 0.45 : 0.8, thin, 3); } for (const h of [3.4, TOP - 6.4]) bar(m, [hx, y + h, z], [hx + x * w * 0.62, y + h, z + s * w * 0.78], 0.7, thin, 3); }
      if (s < 0) continue;
      const W = 33, h0 = y + TOP + 4.4, B = 17.4, bd = { ...BONE, id: m.id() }; m.push().move(0, h0, z + 1.2).rotX(0.07);
      { const e = [[-W, 0.6], [-W + 5, -0.5], [W - 9, 0], [W, 1], [W - 0.7, B * 0.55], [W + 0.4, B - 0.7], [6, B + 0.4], [-W + 1, B - 0.4], [-W - 0.4, B * 0.5]]; m.poly(e.map(([x, v]) => [x, v, 0.9]), bd); m.poly(e.map(([x, v]) => [x, v, 0]).reverse(), T(0.24)); for (let k = 0; k < e.length; k++) { const p = e[k], q = e[(k + 1) % e.length]; m.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], 0.9], [p[0], p[1], 0.9], T(0.3)); }
        const id = m.id(); m.quad([-W + 0.6, B * 0.5 - 0.1, 0.94], [W - 0.6, B * 0.5 + 0.05, 0.94], [W - 0.6, B * 0.5 + 0.32, 0.94], [-W + 0.6, B * 0.5 + 0.17, 0.94], { ...INK, id }); for (const x of [-W + 2, W - 2.4]) for (const v of [2, B - 2.6]) m.box(x - 0.4, v - 0.4, 0.9, x + 0.4, v + 0.4, 1.2, { ...INK, id }); }
      WASTE_SAY.ws_4.forEach((t, i) => brush(m, t, (u, v) => [u - 0.6, (i ? 1.7 : 10.2) + v, 1], { h: 5.5, gap: 1.2, hw: 0.54, ink: INK, wild: 0.22, step: 20, s: 9 + i }));
      for (const x of [-GATE, GATE]) m.box(x - 0.9, -2, -1.2, x + 0.9, B - 1, 0, o2); m.pop();
    }
    if (!o.live) for (const s of [-1, 1]) sling(m, yr, G, s, 0, 0);
  });
}
// пояс на ремнях: два ремня от верхнего кольца держат петлю-сиденье за концы; dx, dz — куда отнесло ветром
function sling(m, yr, G, s, dx, dz) {
  const x = s * 25 + dx, z = s * 9 + dz, y = G(s * 25, s * 9) + 13.5, f = DOME.LAT[3], W = 5.4, st = { ...BONE, id: m.id() }, seat = T(0.2, { id: m.id() });
  const ex = s * 0.8, ez = 0.6, at = (a, b, h) => [x + ex * a - ez * b, y + h, z + ez * a + ex * b];                                                  // сиденье — вполоборота к воротам
  const U = (k, b) => { const a = Math.PI * k / 8; return at(-Math.cos(a) * W, b, 9.5 - Math.sin(a) * 9.5); };
  for (let k = 0; k < 8; k++) m.quad(U(k, -2.2), U(k, 2.2), U(k + 1, 2.2), U(k + 1, -2.2), seat);
  for (const k of [-1, 1]) {
    const A = onDome(yr, s * Math.PI / 2 - s * k * 0.55, f), B = at(k * W, 0, 9.5), M = [0.35, 0.7].map(t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 2.2 * 4 * t * (1 - t), lerp(A[2], B[2], t)]);
    m.tube([A, ...M, B], 0.42, 3, st); bar(m, at(k * W, -2.7, 9.5), at(k * W, 2.7, 9.5), 0.6, { ...TIN, id: m.id() });     // ремень и пряжка
  }
  m.tube([at(W, 1.4, 9.4), at(W + 1.2, 2.6, 3), at(W + 0.8, 2.4, -2.6)], 0.3, 3, st);                                 // конец ремня висит
}
const STILL = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
export function liveDome(m, tk, E, g, mem) {
  north(m, g, 0, G => {
    const yr = mem.yr ??= domeRing(G), w = STILL ? 0 : 1.2 + Math.min(1, E.wind || 0) * 5;
    for (const s of [-1, 1]) sling(m, yr, G, s, Math.sin(tk * 0.013 + s) * w * 0.5, Math.sin(tk * 0.017 + s * 2) * w);
  });
}
// упоры купола: кольцо кругами, в воротах — столбы и распахнутые створки
const DOME_FEET = (() => { const out = [], { R, GATE } = DOME, a0 = (GATE + 7.6) / R, n = 76; for (const c of [0, Math.PI]) for (let k = 0; k <= n; k++) { const a = c + a0 + (Math.PI - 2 * a0) * k / n; out.push([Math.sin(a) * R, Math.cos(a) * R, 6]); } for (const s of [-1, 1]) for (const x of [-1, 1]) { out.push([x * (GATE + 3.6), s * (R + 1), 6.6]); for (const [d, r] of [[0, 3], [3.4, 2.8], [7, 2.8], [10.2, 2.8], [13.5, 2.8]]) out.push([x * (GATE + d * 0.62), s * (R + 1 + d * 0.78), r]); } return out; })();   // у косяка — круг пошире: ни снаружи, ни изнутри нет кармана, где встал бы идущий

// ── ХРОМОВЫЙ ОТПЕЧАТОК ── «На камне — серебряный отпечаток губ. Рядом пустой баллончик хромовой краски. Следы шин — все в
// одну сторону, к краю». Дальше неё нет ничего: валун, губы — костью, баллончик в песке; следы — лентами, на юг
const LIPS = { up: [[-6, 0.35], [-4.9, 1.5], [-3.2, 2.7], [-1.5, 3.5], [-0.5, 3.1], [0, 2.8], [0.5, 3.1], [1.5, 3.5], [3.2, 2.7], [4.9, 1.5], [6, 0.35]], mid: [[-5.9, 0.15], [-4, 0.75], [-2, 0.6], [0, 0.25], [2, 0.6], [4, 0.75], [5.9, 0.15]], low: [[-5.6, -0.2], [-4, 0.2], [-2, 0], [0, -0.35], [2, 0], [4, 0.2], [5.6, -0.2]], bot: [[-5.6, -0.4], [-4.4, -2.2], [-2.5, -3.7], [0, -4.3], [2.5, -3.7], [4.4, -2.2], [5.6, -0.4]] };
export const TRACKS = [[[20, 120], [16, 60], [24, 16], [33, -26], [34, -84], [27, -180], [22, -300], [26, -440]], [[-74, 130], [-60, 84], [-44, 34], [-35, -14], [-31, -74], [-23, -170], [-18, -300], [-24, -430]], [[84, 96], [68, 50], [58, 6], [52, -46], [45, -112], [40, -220], [44, -340], [42, -420]]];   // в осях формы: юг — минус
export function buildChromeRock(m, g) {
  return north(m, g, 0, G => {
    const y0 = G(0, 0), F = [0.04, 0.12, 1], fl = Math.hypot(...F), D = 13.4, C0 = 16.4;                                                          // лицо камня — плоскость, на ней отпечаток (зерно 184 — грань просторная и неровная)
    const cut = P => P.filter(q => q[2] < 0.86), face = [F[0] / fl, F[1] / fl, F[2] / fl, (F[1] * (y0 + C0) + F[2] * D) / fl];
    const P = [...cut(stone(0, y0 + 10, -1, 21, 24, 18, 184, 34)), face], LX = 0, LY = 14.4, Q = cut(stone(-11, y0 + 5, -4, 15, 16, 14, 81, 24)); Q.push([0, 0.1, 1, D - 2.5 + 0.1 * (y0 + 6)]);
    const paint = (R, tone, k) => { const f = crag(m, R, tone, k, false); return i => (R[i] === face ? T(0.44, { emis: 0.015, id: m.id() }) : { ...f(i), id: m.id() }); };
    hull(m, P, paint(P, 0.42, 7)); hull(m, Q, paint(Q, 0.4, 8));
    hull(m, stone(-25, G(-25, 3) + 1, 3, 6.5, 5.4, 6, 78, 14), rock(m, 0.42, 78)); hull(m, stone(20, G(20, 4) + 1, 4, 5.4, 4.4, 5, 79, 13), rock(m, 0.46, 79));
    drift(m, g, G, 2, -12, 32, 22, 6); drift(m, g, G, -6, 12, 24, 9, 2.2);
    { const zAt = (x, y) => D - (y - C0) * F[1] - x * F[0], O = off => ([x, y]) => [x + LX, y0 + LY + y, zAt(x + LX, LY + y) + off], lip = O(0.12), ink = O(0.2), o = { ...BONE, id: m.id() }, d = { ...INK, id: m.id() };
      const on = (L, u) => { const f = u * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)), t = f - i; return [lerp(L[i][0], L[i + 1][0], t), lerp(L[i][1], L[i + 1][1], t)]; };
      const strip = (A, B, n) => { for (let k = 0; k < n; k++) m.quad(lip(on(A, k / n)), lip(on(A, (k + 1) / n)), lip(on(B, (k + 1) / n)), lip(on(B, k / n)), o); };
      strip(LIPS.up, LIPS.mid, 20); strip(LIPS.low, LIPS.bot, 18);
      for (const [A, B, n, tag] of [[LIPS.mid, LIPS.up, 13, 1], [LIPS.low, LIPS.bot, 12, 2]]) for (let k = 1; k < n; k++) { const u = (k + (hh(k, tag, 181) - 0.5) * 0.7) / n, a = on(A, u), b = on(B, u + (u - 0.5) * 0.05), r = 0.42 + 0.42 * hh(k, tag, 183), w = 0.13 + 0.12 * hh(k, tag, 185), e = [lerp(a[0], b[0], r), lerp(a[1], b[1], r)]; m.tri(ink([a[0] - w, a[1]]), ink([a[0] + w, a[1]]), ink(e), d); }   // складки губ — от смыкания к краю
      for (const [x, l, w] of [[-1.3, 5.4, 0.34], [2.2, 3.4, 0.26]]) m.poly([[x - w, -3.7], [x - w * 0.6, -3.7 - l], [x + w * 0.6, -3.9 - l], [x + w, -3.7]].map(lip), o); }   // краска потекла
    { const x = 13, z = 23, y = G(x, z) + 1; m.push().move(x, y, z).rotY(0.7).rotZ(Math.PI / 2 - 0.1); cyl(m, [0, -3.4, 0], [0, 3, 0], 1.25, 10, T(0.6, { emis: 0.08 }), T(0.3)); cyl(m, [0, 3, 0], [0, 3.9, 0], 1.25, 10, T(0.3), T(0.4), 0.5); cyl(m, [0, 3.9, 0], [0, 4.6, 0], 0.42, 6, INK, INK); m.lathe([[1.29, -2], [1.29, 1.2]], 10, { ...T(0.16), id: m.id() }); m.pop(); m.push().move(x - 7, G(x - 7, z + 4) + 0.6, z + 4).rotZ(0.5); m.lathe([[1.3, -0.6], [1.3, 1.3], [0.01, 1.3]], 9, { ...T(0.34), id: m.id() }); m.pop(); }   // баллончик и его колпачок
    // следы шин: по две ленты — примятый песок темнее, протектор ёлочкой; все — на юг, к краю
    const band = { ...SAND(g), tone: (g.tone ?? 0.62) * 0.5 };
    TRACKS.forEach((L, t) => {
      const at = u => { const f = u * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)), q = f - i, p = [L[Math.max(0, i - 1)], L[i], L[i + 1], L[Math.min(L.length - 1, i + 2)]], c = k => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * q + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * q * q + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * q * q * q); return [c(0), c(1)]; };
      // ось следа — точками, с поперечной в каждой: лента и протектор берут их, а не считают кривую заново
      const n = 104, id = m.id(), bid = m.id(), axis = Array.from({ length: n + 1 }, (_, k) => { const a = at(Math.max(0, k / n - 0.004)), b = at(Math.min(1, k / n + 0.004)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [...at(k / n), -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const pt = (u, off, up) => { const f = u * n, i = Math.min(n - 1, Math.floor(f)), q = f - i, a = axis[i], b = axis[i + 1], c = k => lerp(a[k], b[k], q), x = c(0) + c(2) * off, z = c(1) + c(3) * off; return [x, G(x, z) + up, z]; };
      for (const e of [-1, 1]) for (let k = 0; k < n; k++) {
        const u = k / n, v = (k + 1) / n, w = 1.9, c = e * 8.8; if (hh(Math.floor(k / 3), t * 2 + e, 185) < 0.1 + (k > n - 24 ? (k - n + 24) / 34 : k < 9 ? (9 - k) / 11 : 0)) continue;                                                       // местами задуло, вдали — чаще
        const up = k < 40 ? 0.3 : 0.6; m.quad(pt(u, c - w, up), pt(u, c + w, up), pt(v, c + w, up), pt(v, c - w, up), { ...band, id: bid });
        if (k > (t < 2 ? 46 : 30)) continue;
        { const a = u + 0.2 / n, b = a + 0.3 / n, d = 0.5 / n; for (const side of [-1, 1]) m.quad(pt(a + d, c, up + 0.14), pt(b + d, c, up + 0.14), pt(b, c + side * w * 0.9, up + 0.14), pt(a, c + side * w * 0.9, up + 0.14), { ...INK, id }); }
      }
    });
  });
}

// ── МЕЛОЧЬ ПУСТЫНИ ── кости и треснувшая корка — из первой заготовки пустоши (archive/ardet_wasteland.html: «Bones
// scattered at edges», «Cracked earth at edges»). Кучками, редко, только в песке за огнём; места — от мира, а не от сцены:
// откуда бы её ни собрали, кость лежит там же. Без слов и упоров. m — в осях сцены; ground(x, y) — земля мира
export const SCATTER = { CELL: 130, REACH: 900, MAX: 24, SKIP: 30, FACES: 6200 };   // FACES — столько граней набралось, и дальние кучки не ставятся
const CRUST = { D: 25, N: 19 };
// рёбра за южными воротами купола стоят всегда: их видно тому, кто выходит, — дальше до самого падения вещей почти нет
const BEHIND = { x: 12654, y: 23122, s: 28847, kind: 'ribs' };
// у самого выхода из огня дорога чистая: первое, что видно за огнём, — пустыня и купол, а не горсть костей под ногами
const CLEAR = { x: 12676, half: 95, depth: 0.2 };
export function wasteSpots(cx, cy, ground) {
  const { CELL, REACH, MAX, SKIP } = SCATTER, out = [], own = WASTE_AT, b = { ...BEHIND, far: Math.hypot(BEHIND.x - cx, BEHIND.y - cy) }; if (b.far < REACH - 40) out.push(b);
  for (let i = Math.floor((cx - REACH) / CELL); i <= (cx + REACH) / CELL; i++) for (let j = Math.floor((cy - REACH) / CELL); j <= (cy + REACH) / CELL; j++) {
    const r = hh(i, j, 191); if (r > 0.44) continue;
    let x = (i + 0.2 + 0.6 * hh(i, j, 193)) * CELL, y = (j + 0.2 + 0.6 * hh(i, j, 195)) * CELL;
    const crust = r < 0.13; if (depthOut(x, y) < 0 || sideOut(x, y) !== 'south') continue;
    if (crust) for (let k = 0; k < 7; k++) { let bx = x, by = y, bh = ground(x, y); for (let a = 0; a < 8; a++) { const px = x + Math.sin(a / 8 * TAU) * 9, py = y + Math.cos(a / 8 * TAU) * 9, h = ground(px, py); if (h < bh) { bh = h; bx = px; by = py; } } if (bx === x && by === y) break; x = bx; y = by; }   // корка — на дне ложбины
    const d = depthOut(x, y), far = Math.hypot(x - cx, y - cy);
    if (d < 0.035 || d > 0.93 || sideOut(x, y) !== 'south' || far > REACH - 40 || (d < CLEAR.depth && Math.abs(x - CLEAR.x) < CLEAR.half)) continue;
    if (own.some(q => x > q.x + q.box[0] - SKIP && x < q.x + q.box[1] + SKIP && y > q.y + q.box[2] - SKIP && y < q.y + q.box[3] + SKIP) || out.some(q => Math.hypot(q.x - x, q.y - y) < 70)) continue;
    out.push({ x, y, far, s: i * 57 + j * 131, kind: crust ? 'crust' : r < 0.23 ? 'ribs' : r < 0.31 ? 'skull' : r < 0.38 ? 'spine' : 'loose' });
  }
  return out.sort((a, q) => (q === b) - (a === b) || a.far - q.far).slice(0, MAX);
}
// старая кость: печатается по свету, как прочие вещи, а ночью чуть светит сама — иначе её не найти
const OLD = { tone: 0.95, code: 0, emis: 0.3 };
const RIB = (m, G, x, z, a, len, s, o) => { const c = Math.cos(a), q = Math.sin(a), n = 6; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { if (hh(k, s + e, 201) < 0.16) continue; const d = (k - (n - 1) / 2) * len / n, H = len * (0.5 - 0.05 * Math.abs(k - 2)) * (0.7 + 0.45 * hh(k, s + e, 203)), P = (u, h) => { const lx = d + 0.6 * h * 0.2, lz = e * u; const X = x + lx * c + lz * q, Z = z - lx * q + lz * c; return [X, G(X, Z) + h, Z]; }; m.sweep([P(H * 0.62, -1.4), P(H * 0.7, H * 0.36), P(H * 0.5, H * 0.78), P(H * 0.1, H)], t => 0.7 - 0.42 * t, 4, { ...o, fine: 3 }); } };
const VERT = (m, G, x, z, a, n, s, o) => { for (let k = 0; k < n; k++) { const t = a + Math.sin(k * 0.42 + s) * 0.35, X = x + Math.cos(a) * k * 2.7 + Math.sin(k * 0.5 + s) * 2.2 * Math.sin(a), Z = z - Math.sin(a) * k * 2.7 + Math.sin(k * 0.5 + s) * 2.2 * Math.cos(a), r = 1.1 - 0.05 * k; m.push().move(X, G(X, Z) + 0.35, Z).rotY(t).rotZ((hh(k, s, 205) - 0.5) * 0.4); m.box(-0.85, -0.6, -r * 0.7, 0.85, r, r * 0.7, { ...o, skip: 'd' }); m.tri([-0.5, r, 0], [0.6, r, 0], [0.9, r + 1.7, 0], o); m.quad([-0.35, 0.3, -r - 1.2], [0.35, 0.3, -r - 1.2], [0.35, 0.3, r + 1.2], [-0.35, 0.3, r + 1.2], o); m.pop(); } };
// череп копытного: длинная морда, глазницы, рога дугой
export function skull(m, k = 1, horn = 1) {
  const id = m.id(), o = { ...BONE, id }, L = [[-3.2, 2.1, 1.5, 3.6], [0, 2.5, 1.2, 4.6], [3.4, 1.7, 0.5, 3.9], [7.6, 1, 0, 2.6], [10.4, 1.15, 0, 1.9]], q = (a, b, c, d, i = o) => m.quad(...[a, b, c, d].map(p => p.map(v => v * k)), i);
  for (let i = 0; i + 1 < L.length; i++) { const [x0, w0, a0, b0] = L[i], [x1, w1, a1, b1] = L[i + 1]; q([x0, b0, -w0 * 0.66], [x0, b0, w0 * 0.66], [x1, b1, w1 * 0.66], [x1, b1, -w1 * 0.66]); for (const s of [-1, 1]) { q([x0, a0, s * w0], [x1, a1, s * w1], [x1, b1, s * w1 * 0.66], [x0, b0, s * w0 * 0.66], { ...BONE, id: id + 1 }); } }
  q([-3.2, 1.5, -2.1], [-3.2, 1.5, 2.1], [-3.2, 3.6, 1.4], [-3.2, 3.6, -1.4]); q([10.4, 0, -1.15], [10.4, 0, 1.15], [10.4, 1.9, 0.76], [10.4, 1.9, -0.76], INK);
  for (const s of [-1, 1]) { const E = [[-0.4, 2.4], [0.9, 2.1], [2, 2.7], [1.7, 3.7], [0.4, 4], [-0.6, 3.4]].map(([x, y]) => [x * k, y * k, s * (2.62 - (y - 1.2) * 0.26 - Math.max(0, x) * 0.16) * k]); m.poly(E, INK); q([4.4, 1.9, s * 1.5], [8.4, 1.1, s * 1.06], [8.6, 1.5, s * 1.0], [4.6, 2.5, s * 1.36], INK);
    if (horn) m.tube([[-2, 3.9, s * 1.6], [-3, 5.2, s * 4.4], [-2.4, 7.6, s * 6.6], [-0.4, 9.6, s * 7]].map(p => p.map(v => v * k)), t => (0.95 - 0.75 * t) * k, 5, { ...T(0.2), id: id + 2 }); }
}
function crustAt(m, G, x, z, s, tone) {
  // корка — тот же песок (грань-земля): плиты вокруг своих середин, между ними чёрные щели, края завёрнуты; к краю пятна мельче
  const pts = []; for (let k = 0; k < 160 && pts.length < CRUST.N; k++) { const a = hh(k, s, 211) * TAU, q = Math.sqrt(hh(k, s, 213)), d = CRUST.D * q, p = [Math.sin(a) * d * 1.35, Math.cos(a) * d * 0.85, lerp(6.2, 3.6, q) * (0.8 + 0.5 * hh(k, s, 214))]; if (pts.every(o => Math.hypot(o[0] - p[0], o[1] - p[1]) > (o[2] + p[2]) * 0.86)) pts.push(p); }
  pts.forEach((p, i) => {
    let c = Array.from({ length: 7 }, (_, k) => { const a = (k + 0.7 * hh(k, i + s, 217)) / 7 * TAU, r = p[2] * (1.05 + 0.35 * hh(k, i + s, 219)); return [p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r]; });
    for (let j = 0; j < pts.length && c.length > 2; j++) { if (j === i) continue; const q = pts[j], nx = q[0] - p[0], nz = q[1] - p[1], l = Math.hypot(nx, nz), D = l * p[2] / (p[2] + q[2]) - 0.3, out = []; for (let k = 0; k < c.length; k++) { const a = c[k], b = c[(k + 1) % c.length], da = ((a[0] - p[0]) * nx + (a[1] - p[1]) * nz) / l - D, db = ((b[0] - p[0]) * nx + (b[1] - p[1]) * nz) / l - D; if (da <= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } } c = out; }
    if (c.length < 3) return;
    const id = m.id(), X = x + p[0], Z = z + p[1], tilt = hh(i, s, 215), dir = hh(i, s, 216) * TAU, top = c.map(([a, b], k) => { const A = x + a, B = z + b; return [A, G(A, B) + 0.55 + 0.7 * hh(k, i + s, 218) + 0.12 * tilt * ((a - p[0]) * Math.sin(dir) + (b - p[1]) * Math.cos(dir)), B]; }), mid = [X, G(X, Z) + 0.35, Z], o = { tone: tone * (0.94 + 0.2 * hh(i, s, 220)), code: C.GROUND, emis: 0, id };
    for (let k = 0; k < top.length; k++) { const a = top[k], b = top[(k + 1) % top.length]; m.tri(mid, a, b, o); m.quad([a[0], G(a[0], a[2]) - 0.6, a[2]], [b[0], G(b[0], b[2]) - 0.6, b[2]], b, a, { ...INK, id }); }
  });
}
export function wasteScatter(m, { cx, cy, ground, tone = 0.62 }) {
  const G = (X, Z) => ground(X + cx, Z + cy), n0 = m.count, spots = [];
  for (const q of wasteSpots(cx, cy, ground)) {
    if (m.count - n0 > SCATTER.FACES) break;
    spots.push(q);
    const x = q.x - cx, z = q.y - cy, s = q.s, a = hh(s, 1, 221) * TAU, o = { ...OLD, id: m.id() }, put = (dx, dz, sink, turn, tilt, roll, fn) => { const X = x + dx, Z = z + dz; m.push().move(X, G(X, Z) - sink, Z).rotY(turn).rotZ(tilt).rotX(roll); fn(); m.pop(); };
    if (q.kind === 'crust') crustAt(m, G, x, z, s, tone);
    if (q.kind === 'ribs') { RIB(m, G, x, z, a, 22, s, o); VERT(m, G, x + Math.cos(a) * 14, z - Math.sin(a) * 14, a, 7, s, { ...OLD, id: m.id() }); }
    if (q.kind === 'skull') { put(0, 0, 0.7, a, -0.16, 0.3 * (hh(s, 2, 223) - 0.5), () => skull(m, 0.95)); VERT(m, G, x - Math.cos(a) * 9, z + Math.sin(a) * 9, a + Math.PI + 0.4, 4, s, { ...OLD, id: m.id() }); }
    if (q.kind === 'spine') { VERT(m, G, x, z, a, 13, s, o); put(-Math.cos(a) * 11, Math.sin(a) * 11, 1.2, a + Math.PI, -0.3, 0.5, () => skull(m, 0.7, 0)); }
    if (q.kind === 'loose' || (q.kind === 'crust' && s % 2)) for (let k = 0; k < 3; k++) { const dx = (hh(s, k, 225) - 0.5) * 34, dz = (hh(s, k, 227) - 0.5) * 26, t = hh(s, k, 229) * TAU, l = 2.2 + 2.2 * hh(s, k, 231), P = u => { const X = x + dx + Math.cos(t) * u, Z = z + dz + Math.sin(t) * u; return [X, G(X, Z) + 0.1 + 0.2 * (u / l), Z]; }; m.tube([P(-l), P(-l * 0.88), P(-l * 0.55), P(l * 0.55), P(l * 0.88), P(l)], u => [0.5, 0.86, 0.4, 0.4, 0.86, 0.5][Math.round(u * 5)], 6, { ...OLD, id: m.id() }); }   // мослы: полузанесены
  }
  return spots;
}

// ── ТАБЛИЦА ── строки — как в RING_BUILDS: [место, сборщик, мера, сдвиг, упоры, поляна, o]. Точка места — середина низа его
// карточки (y + 26). Сдвиги: перехватчик и цистерна с дороги стояли друг за другом — разведены; цистерна — на широком гребне;
// цитадель — подножием на гребне; купол — воротами на гребнях. back: 0 — изнанка с юга, лицо — к городку. view — откуда
// снимать (стенд): с севера, поэтому минус
const feetAt = (list, a = 0) => list.map(([x, z, r]) => { const [X, Z] = NW(x, z, a); return [X, Z, r]; });
export const WASTE_BUILDS = [
  ['ws_0', buildShotSign, 1, [0, 0], [[0, 0, 2.8]], [-22, 22, -22, 12], { view: [-70, 7], back: 0 }],
  ['ws_1', buildInterceptor, 1, [-30, 12], feetAt([...[-26, -15, -4, 7, 18, 28].map(u => [...byCar(u, 2), 10.5]), [...byCar(18, 12), 7], [-27, 30, 4.6], [-17.4, 28.4, 4.6], [-7.8, 26.8, 4.4]]), [-48, 50, -44, 30], { view: [-96, 4], back: 0 }],
  ['ws_2', buildCitadel, 1, [66, -20], feetAt([...CIT.P.flatMap((p, i) => [[p[0], p[1], p[2] * 1.12], ...skirt(p, i + 1).map(([x, z, r]) => [x, z, r + 9])]), [0, -30, 16], [0, 0, 12]], CIT.A), [-180, 130, -96, 180], { view: [-420, 14], back: CIT.A }],
  ['ws_3', buildTanker, 1, [20, -50], feetAt([[TANK.LEG, -8, 3.4], [TANK.LEG, 8, 3.4], ...TANK.AXLE.flatMap(x => [[x, -10, 7.6], [x, 10, 7.6], [x, 0, 8.2]]), [TANK.AXLE[0] - 8, 0, 6]], TANK.A), [-82, 82, -40, 40], { view: [-150, 9], back: TANK.A }],
  ['ws_4', buildDome, 1, [-12, -15], feetAt(DOME_FEET), [-100, 100, -112, 112], { view: [-190, 10], back: 0, live: liveDome }],
  ['ws_5', buildChromeRock, 1, [0, 0], feetAt([[2, -1, 17.5], [-12, -3, 13], [-25, 3, 5.5], [20, 4, 4.5]]), [-40, 40, -40, 30], { view: [-74, 4], back: 0 }],
];
// где вещи стоят — чтобы мелочь не легла под них: точка места (src/world/street.js: buildWasteLocations; низ карточки) и сдвиг таблицы
export const WASTE_AT = WASTE_SIGNS.filter(q => q.side === 'south').map((q, i) => { const [, , , [dx, dy], , c] = WASTE_BUILDS[i]; return { id: WASTE_BUILDS[i][0], x: TOWN.x0 + q.along * (TOWN.x1 - TOWN.x0) + dx, y: TOWN.y1 + OUTER + q.depth * BAND + 26 + dy, box: c }; });
