// ═══════════════════════════════════════
// НАБОР ОБЛОМКОВ — из него сложены развалины городка (weave/TOWN_RUINS_2026-12-24.md): стена со сломом (кирпич — зубцами,
// панель — косым сколом), плита на арматуре, груда, балка, решётка мачты, труба, провод, печь с трубой, колонна, рама, песок языком, мох.
// Как печатать развалину (разбор художника 24.12): ночью от формы остаётся контур — он ложится там, где сменился номер грани (id) или скакнула
// глубина. Поэтому развалина — масса: лицо, спина и бока одним номером, срез вторым и светлее, прутья третьим; рядов кладки на стенах нет.
// Живой городок расчерчен, развалина — чёрное пятно с рваным светлым краем. Целая вещь — наоборот: у каждой грани свой номер (по умолчанию),
// и в чёрной груде она одна начерчена. Тона низкие (кирпич 0,3, бетон 0,42): светлая стена ночью покрывается полосами штриха.
// Кирпич ломается неровными ступенями, бетон — косо и прутьями, сталь не ломается, а гнётся. Мох — место, где пропадает линия.
// Оси — как у всех форм: x вправо, y вверх, z к смотрящему; g(x, z) — высота земли под точкой формы от её начала. Меры — единицы формы.
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, hh, TAU } from './inks.js';

export const BRICK = (v = 0, more) => T(0.3 + v, more), CONC = (v = 0, more) => T(0.42 + v, more), IRONW = (v = 0, more) => T(0.16 + v, more);   // кирпич, бетон, ржавое железо
export const CUT = (v = 0, more) => T(0.76 + v, more);                            // срез: свежий скол светлее стены
export const MOSSY = { tone: 0.16, code: C.GROUND, emis: 0.004 };                 // мох: грань-земля со своим слабым светом — контура по краю нет
export const HOLE = { tone: 0, code: C.NIGHT, emis: 0 };                         // тьма проёма: сплошная ночь
export const FLAT = () => 0;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// свой ряд случайных чисел 0…1 — по семени: форма одна и та же при каждой сборке
export function dice(seed) { let n = 0; return (a = 0, b = 1) => a + (b - a) * hh(++n, seed * 1.37 + 0.5, 9.1); }

// линия слома: высота стены вдоль неё по опорным точкам [[a, h], …]. Ступени неровные: ход 3–12 ед. (× run), у каждой своя высота в пределах
// rough — ровная лесенка читается лестницей, а не сломом
export function jag(pts, { rough = 1.6, run = 1, seed = 1 } = {}) {
  const P = pts.slice().sort((p, q) => p[0] - q[0]), a0 = P[0][0], a1 = P[P.length - 1][0], S = [];
  const base = a => { if (a <= a0) return P[0][1]; for (let i = 1; i < P.length; i++) if (a <= P[i][0]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return lerp(y0, y1, x1 > x0 ? (a - x0) / (x1 - x0) : 0); } return P[P.length - 1][1]; };
  for (let a = a0, k = 0; a < a1 && k < 400; k++) { const w = (3 + 9 * hh(k, seed, 5) ** 1.6) * run, e = Math.min(a1, a + w); S.push([e, base((a + e) / 2) + (hh(k, seed, 2) - 0.5) * 2 * rough]); a = e; }
  return a => { for (const [e, h] of S) if (a <= e) return h; return P[P.length - 1][1]; };
}

// ── КИРПИЧНАЯ СТЕНА СО СЛОМОМ ── ряды высотой step, край уступами в полкирпича (tooth). Вдоль оси along ('x' или 'z') от a0 до a1; at — где стоит
// лицо, t — толщина (лицо смотрит в +ось поперёк; t откладывается назад). top — высота по длине (jag или число). holes — проёмы { a0, a1, y0, y1,
// arch } (arch — подъём свода: верх проёма по дуге). ink — лицо, back — изнанка, brk — слом и откосы; seam — через сколько рядов линия шва (0 — без швов).
// fuse — одинаковые ряды одной гранью: вид тот же, граней вдвое меньше
export function brickWall(m, { along = 'x', a0, a1, at = 0, t = 3, y0 = -6, top, holes = [], step = 3, tooth = 2.4, ink = BRICK(), back = null, brk = null, seam = 0, fuse = false }) {
  const H = typeof top === 'function' ? top : () => top, n = Math.max(1, Math.round((a1 - a0) / tooth)), w = (a1 - a0) / n, cells = [];
  let hi = y0; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * w; cells.push(H(a)); hi = Math.max(hi, cells[i]); }
  const rows = Math.max(1, Math.ceil((hi - y0) / step)), on = (i, r) => {
    if (i < 0 || i >= n || r < 0 || r >= rows) return false;
    const y = y0 + (r + 0.5) * step, a = a0 + (i + 0.5) * w; if (cells[i] < y) return false;
    for (const h of holes) { if (a <= h.a0 || a >= h.a1 || y <= h.y0) continue; const u = (a - h.a0) / (h.a1 - h.a0) * 2 - 1, cap = h.y1 + (h.arch ? h.arch * Math.sqrt(Math.max(0, 1 - u * u)) : 0); if (y < cap) return false; }
    return true;
  };
  const F = { ...ink, id: ink.id ?? m.id() }, B = back ? { ...back, id: back.id ?? m.id() } : F, K = { ...(brk || CUT()) }, kid = K.id ?? m.id(), sid = m.id();
  const q = along === 'x' ? (a, y, d) => [a, y, at - d] : (a, y, d) => [at - d, y, a], turn = along === 'x';
  const face = (p, ink2) => m.poly(turn ? p : p.slice().reverse(), ink2);
  const same = (p, r) => { for (let i = 0; i < n; i++) if (on(i, p) !== on(i, r)) return false; return true; };
  for (let r = 0, up = 1; r < rows; r = up) {
    for (up = r + 1; fuse && !seam && up < rows && same(r, up);) up++;
    const y = y0 + r * step, y2 = y0 + up * step, fi = seam && Math.floor(r / seam) % 2 ? { ...F, id: sid } : F;
    for (let i = 0; i < n;) {
      if (!on(i, r)) { i++; continue; }
      let e = i; while (e < n && on(e, r)) e++;
      const x0 = a0 + i * w, x1 = a0 + e * w;
      face([q(x0, y, 0), q(x1, y, 0), q(x1, y2, 0), q(x0, y2, 0)], fi);
      face([q(x1, y, t), q(x0, y, t), q(x0, y2, t), q(x1, y2, t)], B);
      face([q(x0, y, t), q(x0, y, 0), q(x0, y2, 0), q(x0, y2, t)], { ...K, id: kid });
      face([q(x1, y, 0), q(x1, y, t), q(x1, y2, t), q(x1, y2, 0)], { ...K, id: kid });
      for (let u = i; u < e;) {                                                 // верх — только там, где над рядом пусто
        if (on(u, up)) { u++; continue; } let v = u; while (v < e && !on(v, up)) v++;
        const s0 = a0 + u * w, s1 = a0 + v * w; face([q(s0, y2, 0), q(s1, y2, 0), q(s1, y2, t), q(s0, y2, t)], { ...K, id: kid }); u = v;
      }
      for (const h of holes) if (h.y1 + (h.arch || 0) > y - 0.01 && y > h.y0) {                              // низ ряда над проёмом (перемычка)
        for (let u = i; u < e;) { if (on(u, r - 1)) { u++; continue; } let v = u; while (v < e && !on(v, r - 1)) v++; const s0 = a0 + u * w, s1 = a0 + v * w; face([q(s0, y, t), q(s1, y, t), q(s1, y, 0), q(s0, y, 0)], { ...K, id: kid }); u = v; }
        break;
      }
      i = e;
    }
  }
  return m;
}

// ── ПАНЕЛЬ СО СКОЛОМ ── бетон не крошится уступами, а ломается косо: верх — ломаная pts [[a, h], …] без зубцов. holes — окна { a0, a1, y0, y1 }
export function panelWall(m, { along = 'x', a0, a1, at = 0, t = 3, y0 = -6, pts, holes = [], ink = CONC(), back = null, brk = null, jamb = null }) {
  const P = pts.slice().sort((p, q) => p[0] - q[0]), H = a => { if (a <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (a <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (a - P[i - 1][0]) / Math.max(1e-6, P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
  const F = { ...ink, id: ink.id ?? m.id() }, B = back ? { ...back, id: back.id ?? m.id() } : F, K = { ...(brk || CUT()) }, kid = K.id ?? m.id(), J = { ...(jamb || { ...ink, tone: ink.tone * 0.6 }), id: m.id() };
  const cut = [...new Set([a0, a1, ...P.map(p => p[0]), ...holes.flatMap(h => [h.a0, h.a1])])].filter(a => a >= a0 && a <= a1).sort((p, q) => p - q);
  const q = along === 'x' ? (a, y, d) => [a, y, at - d] : (a, y, d) => [at - d, y, a], turn = along === 'x', face = (p, i2) => m.poly(turn ? p : p.slice().reverse(), i2);
  const bar = (x0, x1, l0, l1, h0, h1) => {                                      // кусок полосы: низ l0, l1, верх h0, h1
    if (h0 <= l0 + 0.02 && h1 <= l1 + 0.02) return;
    face([q(x0, l0, 0), q(x1, l1, 0), q(x1, Math.max(l1, h1), 0), q(x0, Math.max(l0, h0), 0)], F); face([q(x1, l1, t), q(x0, l0, t), q(x0, Math.max(l0, h0), t), q(x1, Math.max(l1, h1), t)], B);
  };
  for (let i = 0; i < cut.length - 1; i++) {
    const x0 = cut[i], x1 = cut[i + 1], c = (x0 + x1) / 2, h0 = H(x0), h1 = H(x1), hs = holes.filter(h => c > h.a0 && c < h.a1).sort((p, z) => p.y0 - z.y0); let lo = y0, open = false;
    for (const h of hs) { const u = Math.min(h.y0, h0), v = Math.min(h.y0, h1); bar(x0, x1, lo, lo, u, v); if (Math.min(h0, h1) > h.y0) face([q(x0, h.y0, 0), q(x1, h.y0, 0), q(x1, h.y0, t), q(x0, h.y0, t)], J); lo = h.y1; if (Math.max(h0, h1) <= h.y1) { open = true; break; } face([q(x0, h.y1, t), q(x1, h.y1, t), q(x1, h.y1, 0), q(x0, h.y1, 0)], J); }
    if (!open) { bar(x0, x1, lo, lo, h0, h1); if (Math.max(h0, h1) > lo) face([q(x0, Math.max(lo, h0), 0), q(x1, Math.max(lo, h1), 0), q(x1, Math.max(lo, h1), t), q(x0, Math.max(lo, h0), t)], { ...K, id: kid }); }
  }
  face([q(a0, y0, t), q(a0, y0, 0), q(a0, H(a0), 0), q(a0, H(a0), t)], B); face([q(a1, y0, 0), q(a1, y0, t), q(a1, H(a1), t), q(a1, H(a1), 0)], B);
  for (const h of holes) for (const [a, s] of [[h.a0, 1], [h.a1, -1]]) { const y1 = Math.min(h.y1, H(a)); if (y1 > h.y0) face(s > 0 ? [q(a, h.y0, 0), q(a, h.y0, t), q(a, y1, t), q(a, y1, 0)] : [q(a, h.y0, t), q(a, h.y0, 0), q(a, y1, 0), q(a, y1, t)], J); }   // откосы окна: тёмные, светлый — только слом
  return m;
}

// ── ПЛИТА ── выпуклый контур в плане pts [[x, z], …] (против часовой, если смотреть сверху при z на смотрящего), верх на y = 0, вниз на t. edge — краска ребра
export function plate(m, pts, t, ink = CONC(), edge = null) {
  let s = 0; for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
  const P = s > 0 ? pts.slice().reverse() : pts, id = ink.id ?? m.id(), E = { ...(edge || CUT(-0.04)) }, eid = E.id ?? m.id();
  m.poly(P.map(([x, z]) => [x, 0, z]), { ...ink, id }); m.poly(P.slice().reverse().map(([x, z]) => [x, -t, z]), { ...E, id: eid });
  for (let k = 0; k < P.length; k++) { const [ax, az] = P[k], [bx, bz] = P[(k + 1) % P.length]; m.quad([ax, -t, az], [bx, -t, bz], [bx, 0, bz], [ax, 0, az], { ...E, id: eid }); }
  return m;
}
// контур плиты w × d с отбитыми углами и рваным краем: broke — какие стороны рваные (n s w e)
export function plateOutline(w, d, { broke = 'e', seed = 1, bite = 0.22 } = {}) {
  const r = dice(seed), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, B = s => (broke.includes(s) ? 1 : 0), c = (b, l) => (b ? l * bite * r(0.35, 1) : 0);
  return [[x0 + c(B('w'), w), z1], [x1 - c(B('e'), w), z1], [x1 - c(B('e'), w) * 0.3, lerp(z1, z0, r(0.3, 0.6))], [x1 - c(B('e'), w), z0], [x0 + c(B('w'), w), z0], [x0 + c(B('w'), w) * 0.25, lerp(z1, z0, r(0.4, 0.7))]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.05);
}
// арматура из слома: n прутьев от точки at вдоль dir, разброс поперёк — spread [вдоль a, вдоль b]; концы гнёт вниз. len — длина
export function rebar(m, at, dir, spread, n, len, seed = 1, ink = IRONW(0.02), r = 0.26) {
  const q = dice(seed), id = m.id(), l = Math.hypot(...dir) || 1, d = dir.map(v => v / l);
  for (let k = 0; k < n; k++) {
    const u = n > 1 ? k / (n - 1) - 0.5 : 0, L = len * q(0.45, 1.1), p = at.map((v, i) => v + spread[i] * u), sx = q(-0.3, 0.3), sz = q(-0.3, 0.3), dr = q(0.1, 0.75) * L;
    m.tube([p, [p[0] + d[0] * L * 0.5 + sx, p[1] + d[1] * L * 0.5 - dr * 0.16, p[2] + d[2] * L * 0.5 + sz], [p[0] + d[0] * L + sx * L * 0.7, p[1] + d[1] * L - dr, p[2] + d[2] * L + sz * L * 0.7]], r, 3, { ...ink, id });
  }
  return m;
}
// обломок: скошенный брус величиной s; начало — середина его низа
export function chunk(m, s, seed, ink = CONC(-0.06)) {
  const q = dice(seed), w = s * q(0.6, 1.2), d = s * q(0.45, 0.95), h = s * q(0.35, 0.8), k = () => q(0.62, 1.02);
  return m.taper(-w / 2, -d / 2, w / 2, d / 2, -h * 0.35, -w / 2 * k(), -d / 2 * k(), w / 2 * k(), d / 2 * k(), h * 0.65, { ...ink, skip: 'd' });
}
// ── ГРУДА ── одно пятно: насыпь и обломки одним номером — линии внутри даёт только скачок глубины; наружу торчат slabs плит под 15–55° и long
// балок. n — обломков, size — [мелкий, крупный], tone — тон пятна. sx, sz — вытянуть. Возвращает радиус упора
export function heap(m, x, z, R, H, seed, { g = FLAT, n = 9, size = [2, 5], tone = 0.3, long = 1, slabs = 2, sx = 1, sz = 1 } = {}) {
  const q = dice(seed), Y = (px, pz) => g(px, pz), N = 11, o = T(tone, { id: m.id() }), at = (a, r) => [x + Math.sin(a) * r * sx, z + Math.cos(a) * r * sz];
  const rim = Array.from({ length: N }, (_, k) => { const [px, pz] = at(k / N * TAU, R * q(0.86, 1.12)); return [px, Y(px, pz) - 0.6, pz]; }), mid = Array.from({ length: N }, (_, k) => { const [px, pz] = at(k / N * TAU, R * q(0.4, 0.58)); return [px, Y(px, pz) + H * q(0.4, 0.62), pz]; }), top = [x, Y(x, z) + H * 0.74, z];
  for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quad(rim[k], rim[j], mid[j], mid[k], o); m.tri(mid[k], mid[j], top, o); }
  for (let k = 0; k < n; k++) { const u = Math.sqrt((k + 0.5) / n), a = k * 2.39996 + q(0, 0.7), [px, pz] = at(a, R * u * 0.96), s = lerp(size[1], size[0], u) * q(0.7, 1.15); m.push().move(px, Y(px, pz) + H * 0.62 * (1 - u) ** 0.8, pz).rotY(q(0, TAU)).rotZ(q(-0.45, 0.45)).rotX(q(-0.35, 0.35)); chunk(m, s, seed * 31 + k, o); m.pop(); }
  for (let k = 0; k < slabs; k++) { const a = q(0, TAU) + k * 2.1, [px, pz] = at(a, R * q(0.15, 0.5)), w = R * q(0.5, 0.85), d = R * q(0.36, 0.6); m.push().move(px, Y(px, pz) + H * q(0.45, 0.8), pz).rotY(a + q(-0.4, 0.4)).rotX(q(0.26, 0.95)); plate(m, plateOutline(w, d, { broke: 'ew', seed: seed * 3 + k }), Math.max(1.2, R * 0.05), CONC(q(-0.04, 0.1))); m.pop(); }
  for (let k = 0; k < long; k++) { const a = q(0, TAU), [px, pz] = at(a, R * q(0.1, 0.45)), L = R * q(0.7, 1.2), b = a + q(-0.6, 0.6), y = Y(px, pz) + H * 0.25; ibeam(m, [px, y, pz], [px + Math.sin(b) * L * 0.8, y + L * q(0.25, 0.6), pz + Math.cos(b) * L * 0.8], Math.max(0.9, R * 0.045), IRONW()); }
  return R * 0.72;
}

// оси вдоль отрезка a → b: внутри fn ось z идёт от a к b, y — вверх, насколько это возможно; отдаёт длину
export function span(m, a, b, fn) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, yaw = Math.atan2(d[0], d[2]), pit = -Math.asin(clamp(d[1] / L, -1, 1));
  m.push().move(a[0], a[1], a[2]).rotY(yaw).rotX(pit); fn(L); m.pop(); return L;
}
// двутавр от a до b, высота полки s; turn — поворот вокруг оси
export function ibeam(m, a, b, s = 1.6, ink = IRONW(), turn = 0) {
  span(m, a, b, L => { const id = ink.id ?? m.id(), o = { ...ink, id }, h = s, w = s * 0.72, k = s * 0.16, web = ink.id ? o : { ...ink, id: m.id() }; if (turn) m.rotZ(turn); m.box(-w / 2, h / 2 - k, 0, w / 2, h / 2, L, o); m.box(-w / 2, -h / 2, 0, w / 2, -h / 2 + k, L, o); m.box(-k / 2, -h / 2 + k, 0, k / 2, h / 2 - k, L, { ...web, skip: 'ud' }); });
  return m;
}
// ── РЕШЁТКА ── четыре пояса и раскосы от a до b: мачта, опора, стрела. w0, w1 — поперечник у концов; bays — секций; miss — доля выпавших прутьев
export function truss(m, a, b, w0, w1, bays, { r = 0.5, web = 0.3, miss = 0, seed = 1, ink = IRONW(0.04), n = 4 } = {}) {
  const q = dice(seed);
  span(m, a, b, L => {
    const id = m.id(), id2 = m.id(), W = u => lerp(w0, w1, u) / 2, P = (c, u) => { const w = W(u); return [[-w, -w], [w, -w], [w, w], [-w, w]][c & 3].concat(L * u); }, V = p => [p[0], p[1], p[2]];
    for (let c = 0; c < 4; c++) m.tube([V(P(c, 0)), V(P(c, 1))], r, n, { ...ink, id });
    for (let k = 0; k < bays; k++) { const u0 = k / bays, u1 = (k + 1) / bays;
      for (let c = 0; c < 4; c++) { if (q() >= miss) m.tube([V(P(c, u0)), V(P(c + 1, k % 2 ? u0 : u1))], web, 3, { ...ink, id: id2 }); if (q() >= miss) m.tube([V(P(c, u1)), V(P(c + 1, u1))], web, 3, { ...ink, id: id2 }); } }
  });
  return m;
}
// ── ТРУБА ── от a до b радиусом r: фланцы, концы открыты (в них темно); dent — смята
export function pipeRun(m, a, b, r, { n = 10, ink = IRONW(0.12), flange = [], dent = 1, open = 'ab', wall: tw = 0.12 } = {}) {
  span(m, a, b, L => {
    const id = m.id(), ring = (z, q) => Array.from({ length: n }, (_, k) => { const t = k / n * TAU; return [Math.sin(t) * q, Math.cos(t) * q * dent, z]; }), O = ring(0, r), P = ring(L, r), I = ring(0, r * (1 - tw)), J = ring(L, r * (1 - tw));
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(O[k], P[k], P[j], O[j], { ...ink, id }); if (open.includes('a')) m.quad(O[k], O[j], I[j], I[k], { ...ink, id: id }); if (open.includes('b')) m.quad(P[j], P[k], J[k], J[j], { ...ink, id: id }); }
    if (open.includes('a')) m.poly(ring(Math.min(L, r * 0.8), r * (1 - tw)).reverse(), HOLE); else m.poly(O.slice(), { ...ink, tone: ink.tone * 0.8 });
    if (open.includes('b')) m.poly(ring(L - Math.min(L, r * 0.8), r * (1 - tw)), HOLE); else m.poly(P.slice().reverse(), { ...ink, tone: ink.tone * 0.8 });
    if (open.includes('a')) for (let k = 0; k < n; k++) { const j = (k + 1) % n, D = ring(Math.min(L, r * 0.8), r * (1 - tw)); m.quad(I[k], I[j], D[j], D[k], { ...ink, tone: 0.05 }); }
    if (open.includes('b')) for (let k = 0; k < n; k++) { const j = (k + 1) % n, D = ring(L - Math.min(L, r * 0.8), r * (1 - tw)); m.quad(J[j], J[k], D[k], D[j], { ...ink, tone: 0.05 }); }
    for (const u of flange) { const f0 = ring(L * u - r * 0.1, r * 1.16), f1 = ring(L * u + r * 0.1, r * 1.16), fid = m.id(); for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(f0[k], f1[k], f1[j], f0[j], { ...ink, id: fid }); } m.poly(f0, { ...ink, id: fid }); m.poly(f1.slice().reverse(), { ...ink, id: fid }); }
  });
  return m;
}
// провод параболой: провис sag посередине
export function wire(m, a, b, sag, r = 0.16, ink = T(0.5), n = 12) {
  return m.tube(Array.from({ length: n + 1 }, (_, k) => { const u = k / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; }), r, 3, ink);
}

// ── ПЕЧЬ С ТРУБОЙ ── на пепелище стоит она одна. Начало — середина низа лица (устье — на +z). tall — высота трубы, broke — труба обломана.
// flue — что с трубой: 'tall' стоит, 'bare' нет её, 'lain' легла рядом тремя кусками в сторону side (1 — на +x); vent — где она на печи. Отдаёт, докуда она легла: [x0, x1, z0, z1]
export function stove(m, { w = 13, d = 11, h = 12, tall = 34, broke = 0.15, seed = 1, tone = 0.42, g = FLAT, flue = 'tall', side = 1, vent = [w * 0.16, -d * 0.62] } = {}) {
  const q = dice(seed), base = -4, x0 = -w / 2, x1 = w / 2, id = m.id(), ink = T(tone, { id });
  m.box(x0 - 0.6, base, -d - 0.6, x1 + 0.6, 1.6, 0.6, T(tone - 0.14)); m.box(x0, 1.6, -d, x1, h, 0, ink);                                 // подпечье и тело
  m.box(x0 - 0.8, h, -d - 0.4, x1 + 0.8, h + 1.1, 0.9, T(tone + 0.12));                                                                      // лежанка: плита шире тела
  { const aw = w * 0.22, y0 = 3.4, y1 = h * 0.62, k = 6, P = [[-aw, y0, 0.04], [aw, y0, 0.04]]; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI; P.push([Math.cos(a) * aw, y1 + Math.sin(a) * aw * 0.8, 0.04]); } m.poly(P, { ...HOLE, id: m.id() }); m.box(-aw - 1.2, y0 - 0.7, 0, aw + 1.2, y0, 1.5, T(tone + 0.1)); }   // устье под сводом и шесток
  const cw = Math.min(6, w * 0.42), [cx, cz] = vent, th = tall - q(0, tall * broke);
  const up = flue === 'tall' ? th : h + q(3, 5.4); brickWall(m, { a0: cx - cw / 2, a1: cx + cw / 2, at: cz + cw / 2, t: cw, y0: h + 1.1, top: jag([[cx - cw / 2, up], [cx + cw / 2, up - q(0.5, 4) - (flue === 'tall' ? broke * 14 : 0)]], { rough: 0.8, run: 0.3, seed }), step: 2, tooth: 1.5, ink: T(tone - 0.06) });
  if (flue === 'lain') { let x = side * (w / 2 + 3.4); for (const L of [q(9, 12), q(6.5, 9), q(4, 6)]) { const z = cz + 2 + q(-1.6, 1.6); m.push().move(x, g(x + side * L / 2, z) + cw / 2 - 0.7, z).rotY(q(-0.16, 0.16)).rotZ(-side * Math.PI / 2); brickWall(m, { a0: -cw / 2, a1: cw / 2, at: cw / 2, t: cw, y0: 0, top: jag([[-cw / 2, L], [cw / 2, L - q(0.6, 2.6)]], { rough: 0.6, run: 0.3, seed: seed + Math.round(L * 9) }), step: 2, tooth: 1.5, ink: T(tone - 0.06) }); m.pop(); x += side * (L + q(1.4, 3)); }
    const e = side * (w / 2 + 2.6); return [Math.min(e, x), Math.max(e, x), cz + 2 - cw * 0.7, cz + 2 + cw * 0.7]; }
  if (broke > 0.05) { const o = T(tone - 0.04, { id: m.id() }); for (let k = 0; k < 6; k++) { const px = cx + q(-9, 9), pz = q(1, 9); m.push().move(px, g(px, pz), pz).rotY(q(0, 6)); chunk(m, q(1.2, 2.4), seed * 7 + k, o); m.pop(); } }   // кирпич с трубы — у подошвы
  return null;
}
// ── КОЛОННА ── ствол с каннелюрами на базе: h — сколько осталось; broke — скол верха косой. Начало — середина низа
export function column(m, r, h, { n = 10, base = true, slant = 0.35, tone = 0.72, seed = 1 } = {}) {
  const q = dice(seed), id = m.id(), id2 = m.id(), dir = q(0, TAU), R = k => r * (k % 2 ? 0.93 : 1), top = k => h + Math.cos(k / (n * 2) * TAU - dir) * r * slant * 2, P = (k, y) => { const a = k / (n * 2) * TAU; return [Math.sin(a) * R(k), y, Math.cos(a) * R(k)]; };
  if (base) { m.box(-r * 1.35, -5, -r * 1.35, r * 1.35, r * 0.32, r * 1.35, T(tone - 0.06)); m.push().move(0, r * 0.32, 0).lathe([[r * 1.24, 0], [r * 1.28, r * 0.16], [r * 1.05, r * 0.34]], n, { smooth: true, ...T(tone) }).pop(); }
  const y0 = base ? r * 0.6 : 0;
  for (let k = 0; k < n * 2; k++) m.quad(P(k, y0), P(k + 1, y0), P(k + 1, top(k + 1)), P(k, top(k)), T(tone, { id: k % 2 ? id : id2 }));
  return m.poly(Array.from({ length: n * 2 }, (_, k) => P(k, top(k))), T(tone - 0.24));
}
// барабан колонны на боку: ось — вдоль x, лежит на y = 0
export function drum(m, r, len, { n = 10, tone = 0.7 } = {}) {
  const id = m.id(), id2 = m.id(), R = k => r * (k % 2 ? 0.93 : 1), P = (k, x) => { const a = k / (n * 2) * TAU; return [x, r + Math.cos(a) * R(k), Math.sin(a) * R(k)]; };
  for (let k = 0; k < n * 2; k++) m.quad(P(k, -len / 2), P(k + 1, -len / 2), P(k + 1, len / 2), P(k, len / 2), T(tone, { id: k % 2 ? id : id2 }));
  m.poly(Array.from({ length: n * 2 }, (_, k) => P(k, len / 2)), T(tone - 0.2)); return m.poly(Array.from({ length: n * 2 }, (_, k) => P(k, -len / 2)).reverse(), T(tone - 0.2));
}
// рама окна в проёме: переплёт, местами выбит; x0…x1 × y0…y1 в плоскости z. glass — сколько осколков осталось
export function sash(m, x0, x1, y0, y1, z, { nx = 2, ny = 2, bar = 0.5, miss = 0.3, glass = 2, seed = 1, ink = T(0.2) } = {}) {
  const q = dice(seed), id = m.id(), o = { ...ink, id }, b = bar;
  m.box(x0, y0, z - b / 2, x0 + b, y1, z + b / 2, o); m.box(x1 - b, y0, z - b / 2, x1, y1, z + b / 2, o); m.box(x0, y0, z - b / 2, x1, y0 + b, z + b / 2, o); m.box(x0, y1 - b, z - b / 2, x1, y1, z + b / 2, o);
  for (let i = 1; i < nx; i++) { const x = lerp(x0, x1, i / nx); if (q() >= miss) m.box(x - b / 2, y0, z - b / 2, x + b / 2, y1, z + b / 2, o); else m.box(x - b / 2, y0, z - b / 2, x + b / 2, lerp(y0, y1, q(0.2, 0.55)), z + b / 2, o); }
  for (let i = 1; i < ny; i++) { const y = lerp(y0, y1, i / ny); if (q() >= miss) m.box(x0, y - b / 2, z - b / 2, x1, y + b / 2, z + b / 2, o); }
  for (let k = 0; k < glass; k++) { const l = q() < 0.5, x = l ? x0 + b : x1 - b, s = l ? 1 : -1, y = y0 + b, w = (x1 - x0) / nx * q(0.4, 0.9), h = (y1 - y0) / ny * q(0.4, 1); m.tri([x, y, z], [x + s * w, y, z], [x, y + h, z], T(0.6)); m.tri([x, y + h, z], [x + s * w, y, z], [x, y, z], T(0.6)); }
  return m;
}

// ── ПЕСОК ── язык у стены: гребень у (x, z) вдоль угла yaw длиной len, спадает на ширину w вперёд; грань-земля — без контура стыка с двором
export function drift(m, x, z, len, w, h, { yaw = 0, g = FLAT, tone = 0.5, seed = 1, n = 7 } = {}) {
  const q = dice(seed), c = Math.cos(yaw), s = Math.sin(yaw), W = (u, v) => [x + u * c + v * s, z - u * s + v * c], id = m.id(), o = { tone: KIT.sand ?? tone, code: C.GROUND, emis: 0, id }, P = [];
  for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * len, k = Math.sin(Math.PI * i / n) ** 0.7, H = h * k * q(0.8, 1.12), row = []; for (const [v, y] of [[0, 1], [0.3, 0.62], [0.65, 0.2], [1, -0.06]]) { const [px, pz] = W(u, v * w * (0.45 + 0.55 * k)); row.push([px, g(px, pz) + H * y - 0.15, pz]); } P.push(row); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m.quad(P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], P[i][j], o);
  return m;
}
// ── МОХ ── подушка на земле или на камне: место, где пропадает линия (MOSSY: контура по краю нет). R — радиус, h — толщина; y — на чём лежит
// (по умолчанию земля); tufts — кустиков поверху
// свежее ли пепелище: на нём ещё не вырос мох, а намёты — из золы (main.js ставит на время сборки места)
export const KIT = { moss: true, sand: null };
export function mossPad(m, x, z, R, { g = FLAT, y = null, h = 0.8, seed = 1, n = 9, tufts = 5, sx = 1, sz = 1 } = {}) {
  if (!KIT.moss) return m;
  const q = dice(seed), Y = (px, pz) => (y === null ? g(px, pz) : y), o = { ...MOSSY, id: m.id() }, rim = [], mid = [];
  for (let k = 0; k < n; k++) { const a = k / n * TAU, r = R * q(0.72, 1.18), f = (rr, up) => { const px = x + Math.sin(a) * rr * sx, pz = z + Math.cos(a) * rr * sz; return [px, Y(px, pz) + up, pz]; }; rim.push(f(r, 0.05)); mid.push(f(r * 0.72, h * q(0.7, 1.1))); }
  const top = [x, Y(x, z) + h * 1.15, z];
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(rim[k], rim[j], mid[j], mid[k], o); m.tri(mid[k], mid[j], top, o); }
  for (let k = 0; k < tufts; k++) { const a = q(0, TAU), r = R * q(0.1, 0.7), px = x + Math.sin(a) * r * sx, pz = z + Math.cos(a) * r * sz, s = q(0.5, 1.1) * Math.min(1.4, h * 1.4); m.tri([px - s * 0.5, Y(px, pz) + h * 0.7, pz], [px + s * 0.5, Y(px, pz) + h * 0.7, pz], [px + q(-0.3, 0.3) * s, Y(px, pz) + h * 0.7 + s * 1.3, pz], { ...o, tone: 0.3 }); }
  return m;
}
// жесть: гнутый лист w × l, завернувшийся край; лежит от точки в мерах формы (поворот — снаружи)
export function tin(m, w, l, { curl = 0.6, waves = 6, seed = 1, ink = IRONW(0.1) } = {}) {
  const q = dice(seed), id = m.id(), n = 5, o = { ...ink, id }, P = [];
  for (let i = 0; i <= n; i++) { const u = i / n, z = l * (u - 0.5), y = curl * l * 0.3 * u * u * u + 0.2; const row = []; for (let k = 0; k <= waves; k++) row.push([w * (k / waves - 0.5), y + (k % 2 ? 0.5 : 0) + q(-0.08, 0.08), z]); P.push(row); }
  for (let i = 0; i < n; i++) for (let k = 0; k < waves; k++) { const a = P[i][k], b = P[i][k + 1], c = P[i + 1][k + 1], d = P[i + 1][k]; m.quad(d, c, b, a, o); m.quad(a, b, c, d, { ...o, tone: ink.tone * 0.7 }); }
  return m;
}
// лестничный марш: n ступеней от (0, 0) вверх вдоль −z; w — ширина, run — глубина ступени, rise — высота; снизу — косая плита толщиной t
export function flight(m, n, w, run, rise, { t = 1.6, ink = CONC(), side = CONC(-0.14) } = {}) {
  const id = m.id(), id2 = m.id(), sid = m.id();
  for (let k = 0; k < n; k++) { const z = -k * run, y = k * rise; m.quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y + rise, z], [-w / 2, y + rise, z], { ...ink, tone: ink.tone * 0.8, id: id2 }); m.quad([-w / 2, y + rise, z], [w / 2, y + rise, z], [w / 2, y + rise, z - run], [-w / 2, y + rise, z - run], { ...ink, id: k % 2 ? id : sid });
    for (const s of [-1, 1]) { const x = s * w / 2, p = [[x, y - t, z], [x, y + rise, z], [x, y + rise, z - run], [x, y + rise - t, z - run]]; m.poly(s < 0 ? p.slice().reverse().map(v => v) : p.map(v => v), { ...side, id: id2 }); } }
  return m.quad([-w / 2, n * rise - t, -n * run], [w / 2, n * rise - t, -n * run], [w / 2, -t, 0], [-w / 2, -t, 0], { ...side, id: id2 });
}
export { spline };
