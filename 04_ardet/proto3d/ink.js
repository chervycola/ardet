// ═══════════════════════════════════════
// ЧЕМ ПИСАНО — рука своего времени. Слово автора 29.12: «надписи по городу должны выглядеть, как естественно созданные людьми, жившими в то время: наскальные
// рисунки, графити, афиши, архитектурные решения». Поэтому у надписи нет ни ореола, ни своего света: краска лежит на стене и видна ровно настолько, насколько
// видна стена; резьба видна гранью; бумага — листом. Набранное — type.js. Штрих, как от шкрябанья ключами, остаётся только на двери дома изнутри (wakehouse.js).
//   at(u, v, n) — точка поверхности: u вправо для читающего, v вверх, n от неё. Линии — ломаные [[x, y], …]. Мера — единицы мира: единица — семь сантиметров.
// Чистый модуль: ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { GLYPH, RUNE, runesOf, wideOf } from './wallfont.js';
// что написано: пока SAID.on пуст, ничего не стоит; им собирают буквы набора (tools/type/collect.mjs) и проверяют слова (test/proto3d.mjs)
// spotOf — где строка легла: середина и нормаль в осях формы, ширина и рост
export const SAID = { on: null };
export const spotOf = (m, at, cx, cy, w, h) => { const [p, a, b] = [at(cx, cy, 0), at(cx + 0.1, cy, 0), at(cx, cy + 0.1, 0)].map(q => m.V(...q)), u = a.map((v, i) => v - p[i]), v = b.map((q, i) => q - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return { p, n: n.map(q => q / l), w, h }; };
const TAU = Math.PI * 2, rnd = s => { let a = (Math.imul(s | 0, 2654435761) ^ 0x5bd1e995) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// краски: лежат на стене и светятся не сильнее её. Чёрное — сплошь
export const PAINT = {
  white: { tone: 1, code: 0, emis: 0.03 }, lime: { tone: 0.8, code: 0, emis: 0 }, ash: { tone: 0.36, code: 0, emis: 0 }, dim: { tone: 0.2, code: 0, emis: 0 }, paper: { tone: 0.95, code: 0, emis: 0.02 }, old: { tone: 0.66, code: 0, emis: 0 }, burnt: { tone: 0.16, code: 0, emis: 0 },
  black: { tone: 0, code: C.NIGHT, emis: 0 }, soot: { tone: 0.09, code: 0, emis: 0 }, red: { tone: 0.8, code: C.CINNABAR_RASTER, emis: 0 }, moss: { tone: 0.44, code: 0, emis: 0 },
};
// ── линия ──
// скруглить: рука ведёт дугу дугой, а угол оставляет углом (излом круче turn градусов)
export function soft(P, it = 2, turn = 78) {
  const lim = Math.cos(turn * Math.PI / 180), shut = P.length > 3 && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 0.02; let L = P;
  for (let k = 0; k < it; k++) { const R = [], n = L.length, one = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; if ((ux * vx + uy * vy) / (lu * lv) < lim) { R.push(b); return; } R.push([b[0] - ux * 0.25, b[1] - uy * 0.25], [b[0] + vx * 0.25, b[1] + vy * 0.25]); }; if (shut) { one(L[n - 2], L[0], L[1]); for (let i = 1; i < n - 1; i++) one(L[i - 1], L[i], L[i + 1]); R.push(R[0]); } else { R.push(L[0]); for (let i = 1; i < n - 1; i++) one(L[i - 1], L[i], L[i + 1]); R.push(L[n - 1]); } L = R; }
  return L;
}
// лишние точки долой: точка держится, только если уводит линию дальше, чем на e, — глазу дуга та же, треугольников вдвое меньше
export const lean = (P, e) => { if (P.length < 4) return P; const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = out.at(-1), b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6 || Math.abs((P[i][0] - a[0]) * (b[1] - a[1]) - (P[i][1] - a[1]) * (b[0] - a[0])) / l > e) out.push(P[i]); } out.push(P.at(-1)); return out; };
export const lenOf = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
// точки через равный шаг, с направлением: [x, y, dx, dy, доля пути]
export function walk(P, step, t0 = 0, t1 = 1) { const L = lenOf(P), n = Math.max(1, Math.round(L * (t1 - t0) / step)), out = []; let i = 1, s = 0, seg = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]); for (let k = 0; k <= n; k++) { const f = t0 + (t1 - t0) * k / n, d = L * f; while (d > s + seg + 1e-9 && i < P.length - 1) { s += seg; i++; seg = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); } const a = P[i - 1], b = P[i], l = seg || 1, q = Math.min(1, Math.max(0, (d - s) / l)); out.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, (b[0] - a[0]) / l, (b[1] - a[1]) / l, f]); } return out; }
// ── поверхность ── лист, на который кладутся мазки: одна нормаль, вершины — общим рядом
class Skin {
  constructor(m, at) { this.m = m; this.at = at; this.fine = at.fine || 0; const p = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)].map(q => m.V(...q)), a = p[1].map((v, i) => v - p[0][i]), b = p[2].map((v, i) => v - p[0][i]), q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...q) || 1; this.N = q.map(v => v / l); }
  v(x, y, n, A) { return this.m.vert(this.m.V(...this.at(x, y, n)), this.N, A); }
  fan(pts, n, A) { const b = pts.map(p => this.v(p[0], p[1], n, A)), I = this.m.i; let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } for (let i = 1; i < b.length - 1; i++) s > 0 ? I.push(b[0], b[i], b[i + 1]) : I.push(b[0], b[i + 1], b[i]); }
  // лента вдоль линии: hw(доля пути, dx, dy) — полуширина слева и справа
  strip(P, hw, n, A) { if (this.fine && lenOf(P) > this.fine) P = walk(P, this.fine); const I = this.m.i, k = P.length; let L = 0; const D = [0]; for (let i = 1; i < k; i++) D.push(L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); let pa = -1, pb = -1; for (let i = 0; i < k; i++) { const a = P[Math.max(0, i - 1)], c = P[Math.min(k - 1, i + 1)], b = P[i]; let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (!lu) { ux = vx; uy = vy; lu = lv; } if (!lv) { vx = ux; vy = uy; lv = lu; } ux /= lu || 1; uy /= lu || 1; vx /= lv || 1; vy /= lv || 1; let nx = -(uy + vy), ny = ux + vx; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln; const mit = Math.min(2.2, 1 / Math.max(0.3, nx * -vy + ny * vx)), [l, r] = hw(L ? D[i] / L : 0, vx, vy), qa = this.v(b[0] + nx * l * mit, b[1] + ny * l * mit, n, A), qb = this.v(b[0] - nx * r * mit, b[1] - ny * r * mit, n, A); if (pa >= 0) I.push(pb, qb, qa, pb, qa, pa); pa = qa; pb = qb; } }
  dot(x, y, r, n, A, k = 7, sq = 1) { const p = []; for (let i = 0; i < k; i++) p.push([x + Math.cos(i / k * TAU) * r, y + Math.sin(i / k * TAU) * r * sq]); this.fan(p, n, A); }
  bit(x, y, a, b, n, A) { this.fan([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]], n, A); }
}
export const skin = (m, at) => new Skin(m, at);
// ── ПЕРЬЯ ── lines — ломаные, w — ширина черты; o — краска (PAINT или своя, с номером); n — на сколько от стены. seed — та же рука ведёт так же
export const PEN = {
  // баллончик: ровная круглая черта, пыль по краю, потёки там, где рука задержалась
  spray(K, lines, w, o, n, R, { drip = 0.5, dust = 1 } = {}) {
    const A = K.m.st8(o), D = o.dust === undefined ? A : K.m.st8({ ...o, id: o.dust });
    for (const P0 of lines) { const P = lean(soft(P0, 2, 100), w * 0.04), r = w / 2; K.strip(P, () => [r, r], n, A); for (const q of [P[0], P.at(-1)]) K.dot(q[0], q[1], r * (1 + 0.12 * R()), n, A, 8); for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1]; if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0.2 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1])) K.dot(b[0], b[1], r, n, A, 8); }
      for (const [x, y, dx, dy] of walk(P, Math.max(0.35, w * 0.45))) for (let i = 0; i < 2 * dust; i++) { const s = R() < 0.5 ? -1 : 1, d = r * (1.05 + R() * R() * 1.5), e = (R() - 0.5) * w, z = w * (0.035 + 0.05 * R()); K.bit(x - dy * s * d + dx * e, y + dx * s * d + dy * e, z, z, n, D); }
      if (R() < drip) { const W = walk(P, 0.5), q = W.reduce((a, b) => (b[1] - 0.25 * R() < a[1] ? b : a)), l = w * (1.6 + 6 * R() * R()), z = w * (0.11 + 0.07 * R()); K.strip([[q[0], q[1]], [q[0] + 0.03, q[1] - l * 0.6], [q[0], q[1] - l]], t => { const h = z * (1.5 - 0.7 * t); return [h, h]; }, n, A); K.dot(q[0], q[1] - l, z * 1.35, n, A, 6, 1.5); }
    }
  },
  // кисть плоская, малярная: щетина ложится врозь, к концу мазка краски не хватает
  brush(K, lines, w, o, n, R, { drip = 0.12, hair = 5 } = {}) {
    const A = K.m.st8(o);
    for (const P0 of lines) { const P = soft(P0, 2), W = walk(P, Math.max(0.4, w * 0.7)), L = lenOf(P) || 1, g = w / hair; for (let k = 0; k < hair; k++) { const c = (k + 0.5) / hair - 0.5, s0 = R() * w * 0.35 / L, s1 = 1 - R() * R() * Math.min(0.5, w * 1.6 / L), Q = walk(P, Math.max(0.4, w * 0.7), Math.min(s0, 0.4), Math.max(s1, 0.6)).map(([x, y, dx, dy]) => [x - dy * c * w * (0.94 + 0.12 * R()), y + dx * c * w * (0.94 + 0.12 * R())]); if (Q.length > 1) K.strip(Q, t => { const h = g * (0.66 - 0.36 * Math.max(0, t - 0.75) * 4 * R()); return [h, h]; }, n, A); }
      if (R() < drip) { const q = W.reduce((a, b) => (b[1] < a[1] ? b : a)), l = w * (1 + 3 * R()); K.strip([[q[0], q[1]], [q[0], q[1] - l]], () => [w * 0.09, w * 0.09], n, A); K.dot(q[0], q[1] - l, w * 0.14, n, A, 6); } }
  },
  // мел, уголь: крошится — черта из прерывистых ниток
  chalk(K, lines, w, o, n, R, { grain = w < 0.3 ? 2 : 3, crumb = 0.2 } = {}) {
    const A = K.m.st8(o);
    for (const P0 of lines) { const W = walk(soft(P0, 1), Math.max(0.28, w * 0.9)); for (let k = 0; k < grain; k++) { const c = ((k + 0.5) / grain - 0.5) * w; for (let i = 1; i < W.length; i++) { if (R() < crumb) continue; const a = W[i - 1], b = W[i], h = w / grain * (0.4 + 0.3 * R()); K.strip([[a[0] - a[3] * c, a[1] + a[2] * c], [b[0] - b[3] * c + b[2] * 0.08, b[1] + b[2] * c + b[3] * 0.08]], () => [h, h], n, A); } } }
  },
  // остриё: тонкая черта, проведённая дважды; прямые чуть проскакивают угол. o — светлая крошка, dark — тень борозды
  scratch(K, lines, w, o, n, R, { dark = PAINT.black, over = 0.22 } = {}) {
    const A = K.m.st8(o), B = K.m.st8({ ...dark, id: o.id });
    for (const P of lines) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, e = Math.min(over, l * 0.12); for (let k = 0; k < (l > 1.2 && R() < 0.4 ? 2 : 1); k++) { const j = () => (R() - 0.5) * w * (k ? 1.6 : 0.5), S = [[a[0] - dx * e * R() + j(), a[1] - dy * e * R() + j()], [(a[0] + b[0]) / 2 + j() * 0.6, (a[1] + b[1]) / 2 + j() * 0.6], [b[0] + dx * e * R() + j(), b[1] + dy * e * R() + j()]], h = t => { const v = w * 0.5 * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.76 * t))); return [v, v]; }; K.strip(S.map(q => [q[0] + w * 0.45, q[1] - w * 0.45]), h, n, B); K.strip(S, h, n + 0.02, A); } }
  },
  // зубило: борозда клином — верхняя грань в тени, нижняя на свету; на концах — засечка. fill — краска на дне (у римлян — киноварь)
  chisel(K, lines, w, o, n, R, { lit = PAINT.white, fill = null, serif = 0.55, round = 1 } = {}) {
    const D = K.m.st8(fill ? { ...fill, id: o.id } : o), L = K.m.st8({ ...lit, id: o.id }), up = (x, y) => 0.42 * -x + 0.9 * y;
    for (const P0 of lines) { const P = soft(P0, round, 60); K.strip(P, (t, dx, dy) => { const s = up(-dy, dx) > 0; return s ? [w * 0.5, w * 0.08] : [w * 0.08, w * 0.5]; }, n, D); K.strip(P, (t, dx, dy) => { const s = up(-dy, dx) > 0; return s ? [-w * 0.08, w * 0.5] : [w * 0.5, -w * 0.08]; }, n + 0.01, L);
      if (serif && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) > 0.3) for (const [q, r] of [[P[0], P[1]], [P.at(-1), P.at(-2)]]) { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, dx = (r[0] - q[0]) / l, dy = (r[1] - q[1]) / l, s = w * (0.5 + serif); K.fan([[q[0] - dy * s, q[1] + dx * s], [q[0] + dy * s, q[1] - dx * s], [q[0] + dx * w * 0.8, q[1] + dy * w * 0.8]], n, D); } }
  },
  // выбивка камнем о камень: ямка к ямке
  peck(K, lines, w, o, n, R, { step = 0.75 } = {}) { const A = K.m.st8(o); for (const P of lines) for (const [x, y, dx, dy] of walk(soft(P, 1), w * step)) for (let k = 0; k < (w > 1.1 ? 3 : 2); k++) { const c = (R() - 0.5) * w * 1.05, e = (R() - 0.5) * w * 0.7, r = w * (0.2 + 0.16 * R()), a = R() * TAU, p = []; for (let i = 0; i < 4; i++) p.push([x - dy * c + dx * e + Math.cos(a + i / 4 * TAU) * r * (0.7 + 0.5 * R()), y + dx * c + dy * e + Math.sin(a + i / 4 * TAU) * r * (0.7 + 0.5 * R())]); K.fan(p, n, A); } },
  // палец, широкое перо: ровная черта с круглыми концами
  finger(K, lines, w, o, n, R) { const A = K.m.st8(o); for (const P0 of lines) { const P = lean(soft(P0, 2, 90), w * 0.08), v = 0.85 + 0.3 * R(), k = w < 0.16 ? 5 : 7; K.strip(P, t => { const h = w * 0.5 * v * (1 - 0.18 * t); return [h, h]; }, n, A); K.dot(P[0][0], P[0][1], w * 0.52 * v, n, A, k); K.dot(P.at(-1)[0], P.at(-1)[1], w * 0.41 * v, n, A, k); } },
  // плоское перо под углом: толстое и тонкое — от поворота черты
  nib(K, lines, w, o, n, R, { slant = 0.6, thin = 0.16 } = {}) { const A = K.m.st8(o), bx = Math.cos(slant) * w / 2, by = Math.sin(slant) * w / 2; for (const P0 of lines) { const P = lean(soft(P0, 2), w * 0.08); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; K.fan([[a[0] - bx, a[1] - by], [a[0] + bx, a[1] + by], [b[0] + bx, b[1] + by], [b[0] - bx, b[1] - by]], n, A); } K.strip(P, () => [w * thin, w * thin], n, A); } },
};
// ── СТРОКА РУКОЙ ── буквы — прописи wallfont.js; у руки — наклон, пляска, разный рост, просвет
export function handLines(text, h, { seed = 1, slant = 0, dance = 0, size = 0, gap = 1.5, runes = false, space = 3.2, forms = null } = {}) {
  const R = rnd(seed), k = h / 6, out = []; let u = 0;
  for (const ch of runes ? runesOf(text) : text) { const g = (forms && forms[ch]) || (runes ? RUNE[ch] : GLYPH[ch]); if (!g) { u += space * k * (0.85 + 0.3 * R()); continue; } const kk = k * (1 + (R() - 0.5) * 2 * size), dy = (R() - 0.5) * dance * k, tilt = (R() - 0.5) * 0.1 * Math.min(1, dance * 2); for (const L of g) { const P = []; for (let i = 0; i < L.length; i += 2) P.push([u + (L[i] + L[i + 1] * (slant + tilt)) * kk, L[i + 1] * kk + dy]); out.push(P); } u += (wideOf(g) + gap) * kk; }
  return { lines: out, w: u - gap * k };
}
// написать строку: pen — чем, w — ширина черты в долях роста; x, y — низ строки; align; rot — уклон строки в радианах; fit — уместить в ширину
export function write(m, at, text, o, { pen, h, w = 0.13, x = 0, y = 0, align = 'l', rot = 0, n = 0.1, seed = 1, fit = 0, soften = true, ...more }) {
  let { lines, w: W } = handLines(text, h, { seed, ...more }); if (fit && W > fit) { const r = fit / W; h *= r; ({ lines, w: W } = handLines(text, h, { seed, ...more })); }
  const u0 = align === 'c' ? -W / 2 : align === 'r' ? -W : 0, c = Math.cos(rot), s = Math.sin(rot);
  if (SAID.on) SAID.on({ pen, text, miss: [...(more.runes ? '' : text)].filter(q => q !== ' ' && !GLYPH[q] && !(more.forms && more.forms[q])), ...spotOf(m, at, x + (u0 + W / 2) * c - h / 2 * s, y + (u0 + W / 2) * s + h / 2 * c, W, h) });
  PEN[pen](skin(m, at), lines.map(P => P.map(([a, b]) => [x + (a + u0) * c - b * s, y + (a + u0) * s + b * c])), w * h, o, n, rnd(seed * 7 + 3), more); return W;
}
// рисунок: ломаные в своих мерах → на стену. place: x, y — куда его ноль, k — мера, rot, flip
export function draw(m, at, lines, o, { pen, w, x = 0, y = 0, k = 1, rot = 0, flip = 1, n = 0.1, seed = 1, ...more }) { const c = Math.cos(rot) * k, s = Math.sin(rot) * k; PEN[pen](skin(m, at), lines.map(P => { const L = Array.isArray(P[0]) ? P : P.reduce((a, v, i) => (i % 2 ? a.at(-1).push(v) : a.push([v]), a), []); return L.map(([a, b]) => [x + a * flip * c - b * s, y + a * flip * s + b * c]); }), w, o, n, rnd(seed), more); }
// закрашенная фигура точками-ямками или сплошь: контур → пятно. way: solid — сплошь (выпуклые куски режет сама), peck — выбивкой, blow — краской, выдутой вокруг ладони (вне контура)
export function fill(m, at, P, o, { x = 0, y = 0, k = 1, rot = 0, flip = 1, n = 0.1, seed = 1, way = 'peck', step = 0.5, spread = 3 } = {}) {
  const K = skin(m, at), A = m.st8(o), R = rnd(seed), c = Math.cos(rot) * k, s = Math.sin(rot) * k, Q = P.map(([a, b]) => [x + a * flip * c - b * s, y + a * flip * s + b * c]), inn = (u, v) => { let r = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > v) !== (Q[j][1] > v) && u < (Q[j][0] - Q[i][0]) * (v - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) r = !r; return r; };
  const near = (u, v) => { let d = 1e9; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const ax = Q[j][0], ay = Q[j][1], bx = Q[i][0] - ax, by = Q[i][1] - ay, t = Math.max(0, Math.min(1, ((u - ax) * bx + (v - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, Math.hypot(u - ax - bx * t, v - ay - by * t)); } return d; };
  const X = Q.map(q => q[0]), Y = Q.map(q => q[1]), pad = way === 'blow' ? spread : 0, x0 = Math.min(...X) - pad, x1 = Math.max(...X) + pad, y0 = Math.min(...Y) - pad, y1 = Math.max(...Y) + pad;
  for (let v = y0; v <= y1; v += step) for (let u = x0; u <= x1; u += step) { const a = u + (R() - 0.5) * step, b = v + (R() - 0.5) * step, i = inn(a, b); if (way === 'blow') { if (i) continue; const d = near(a, b); if (R() < Math.max(0, 1 - d / spread) ** 1.3 * 1.15) K.dot(a, b, step * (0.34 + 0.34 * R()) * (1.15 - 0.6 * d / spread), n, A, 5); } else if (i && R() < 0.93) K.dot(a, b, step * (0.4 + 0.3 * R()), n, A, 5); }
}
// ── БУМАГА ── лист с рваным краем: x, y — левый низ, torn — насколько оборван (0 — резаный), rot — уклон; miss — оторванный угол: 'ne', 'se'… Возвращает поверхность листа
export function paper(m, at, { x = 0, y = 0, w, h, seed = 1, torn = 0.25, rot = 0, n = 0.06, o = PAINT.paper, miss = '', part = 0.3 }) {
  const R = rnd(seed), K = skin(m, at), c = Math.cos(rot), s = Math.sin(rot), P = [], put = (u, v) => P.push([x + u * c - v * s, y + u * s + v * c]), side = (a, b, dx, dy, L) => { const k = Math.max(1, Math.round(L / 1.7)); for (let i = 0; i < k; i++) { const t = i / k, j = i ? (R() - 0.35) * torn : torn * 0.3 * R(); put(a[0] + (b[0] - a[0]) * t - dx * j, a[1] + (b[1] - a[1]) * t - dy * j); } };
  const C0 = { sw: [0, 0], se: [w, 0], ne: [w, h], nw: [0, h] }, order = ['sw', 'se', 'ne', 'nw'], out = { sw: [0, -1], se: [1, 0], ne: [0, 1], nw: [-1, 0] };
  order.forEach((q, i) => { const r = order[(i + 1) % 4], a = C0[q], b = C0[r], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = miss === q ? part : 0, t1 = miss === r ? 1 - part : 1, A = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], B = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]; side(A, B, out[q][0], out[q][1], L * (t1 - t0)); if (miss === r) { const Z = [b[0] + (C0[order[(i + 2) % 4]][0] - b[0]) * part, b[1] + (C0[order[(i + 2) % 4]][1] - b[1]) * part]; for (let k = 0; k < 5; k++) { const t = k / 5; put(B[0] + (Z[0] - B[0]) * t + (R() - 0.5) * 0.9, B[1] + (Z[1] - B[1]) * t + (R() - 0.5) * 0.9); } } });
  // середина — общая точка: лист звёздный от неё
  const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cy = P.reduce((a, q) => a + q[1], 0) / P.length, A = m.st8(o), z = K.v(cx, cy, n, A), b = P.map(q => K.v(q[0], q[1], n, A)); b.forEach((v, i) => m.i.push(z, v, b[(i + 1) % b.length]));
  return (u, v, d) => at(x + u * c - v * s, y + u * s + v * c, n + 0.03 + d);
}
// мелкий текст издали: строки полосками разной длины
export function bars(m, at, o, { x, y, w, rows, lead = 0.9, t = 0.28, seed = 1, n = 0.02, justify = true }) { const K = skin(m, at), A = m.st8(o), R = rnd(seed); for (let i = 0; i < rows; i++) { let u = x; const end = x + w * (i === rows - 1 ? 0.35 + 0.4 * R() : justify ? 1 : 0.75 + 0.25 * R()); while (u < end - 0.2) { const l = Math.min(end - u, 0.6 + 1.9 * R()); K.bit(u + l / 2, y - i * lead, l / 2, t / 2, n, A); u += l + 0.32; } } }
// черта, рамка, печать: линейкой
export function rule(m, at, o, x0, y0, x1, y1, t = 0.2, n = 0.03) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = -(y1 - y0) / l * t / 2, b = (x1 - x0) / l * t / 2; skin(m, at).fan([[x0 - a, y0 - b], [x1 - a, y1 - b], [x1 + a, y1 + b], [x0 + a, y0 + b]], n, m.st8(o)); }
export function frame(m, at, o, x, y, w, h, t = 0.2, n = 0.03) { rule(m, at, o, x - t / 2, y, x + w + t / 2, y, t, n); rule(m, at, o, x - t / 2, y + h, x + w + t / 2, y + h, t, n); rule(m, at, o, x, y, x, y + h, t, n); rule(m, at, o, x + w, y, x + w, y + h, t, n); }
// поверхность, повёрнутая и сдвинутая: печать криво, наклейка, табличка
// полоса вдоль линии P: u — сколько пройдено по ней, v — в сторону (влево от хода). Руны в теле змея, слова по своду и по ободу; за концы линия продолжается прямо
export function bend(at, P0, fine = 0.6) {
  const P = walk(P0, fine), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const f = (u, v, n = 0) => { let i = 0, j = S.length - 1; while (j - i > 1) { const k = (i + j) >> 1; if (S[k] <= u) i = k; else j = k; } const a = P[i], b = P[i + 1] || a, l = S[i + 1] - S[i] || 1, t = (u - S[i]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return at(a[0] + dx * (u - S[i]) - dy * v, a[1] + dy * (u - S[i]) + dx * v, n + 0 * t); }; f.len = S.at(-1); f.fine = Math.max(at.fine || 0, 0); f.lum = at.lum; return f;
}
export const turned = (at, x, y, rot, d = 0) => { const c = Math.cos(rot), s = Math.sin(rot); return (u, v, n) => at(x + u * c - v * s, y + u * s + v * c, n + d); };
export { rnd };
