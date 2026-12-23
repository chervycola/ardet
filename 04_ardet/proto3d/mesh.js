// ═══════════════════════════════════════
// СБОРЩИК ФОРМ — вещи пробы собираются из граней прямо в коде: брус, призма, труба по ломаной,
// тело вращения, многоугольник. У каждой грани свой тон, своя «сплошная краска» и свой номер:
// по смене номера оттиск проводит контур (ребро видно линией, как в гравюре).
//   tone — насколько грань светла на свету (0 ночь … 1 кость); code — сплошная краска (C.*), 0 — растр;
//   id   — номер грани для контура (одинаковый — без линии между гранями); emis — свой свет;
//   узор (pat) — ромбы арлекина по развёртке трубы: рисовальщик красит клетки через одну.
//   штрих по телу (hatch) — у формы свои координаты линий: 'ring' — линия обвивает её (slant — косо), 'along' — идёт вдоль складки.
//   Без него штрих лежит в мире: ровными горизонталями, одними на всю сцену.
// Оси формы: x — вправо для смотрящего вещи в лицо, y — вверх, z — к смотрящему.
// Обход грани — против часовой, если смотреть снаружи: нормаль наружу.
// ═══════════════════════════════════════
//   GROUND — грань-земля: красится как земля пробы — растром по свету, без штриха (берег, вал, дно: чтобы не стоять гипсом)
//   LIT — кость, которая светит сама (бумага на дневном проёме, табличка с подсветкой): в темноте изнанки видна и вдали
export const C = { RASTER: 0, WATER: 0.03, GROUND: 0.05, NIGHT: 0.2, BONE: 0.4, LIT: 0.46, CANDLE: 0.6, CINNABAR: 0.8, CINNABAR_RASTER: 1.0 };

// краска рисунка игры → тон и сплошная краска (как в рисовальщике: тёплое и киноварь — сплошным)
export function inkOf(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0.001 ? (mx - mn) / mx : 0;
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  let code = 0;
  if (r > 0.66 && sat > 0.52 && g > 0.34 && g < 0.72 && b < 0.42) code = C.CANDLE;
  else if (r > 0.5 && sat > 0.6 && g < 0.36 && b < 0.34) code = C.CINNABAR;
  return { tone: Math.min(1, Math.pow(l, 0.8) * 1.25), code };
}

// ── мягкие формы: гладкая линия через точки и кольца вокруг неё ──
const TAU = Math.PI * 2, HATCH = 0.25;                                          // метка своего штриха в графе узора (render.js MODEL_FS OWN)
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit: v => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : null; } };
// гладкая линия через точки (Катмулл — Ром): между соседними — m отрезков; крайние точки — те же
export function spline(pts, m = 4) {
  const n = pts.length, out = []; if (n < 3 || m < 2) return pts.map(p => p.slice());
  for (let k = 0; k < n - 1; k++) {
    const p1 = pts[k], p2 = pts[k + 1], p0 = k ? pts[k - 1] : [0, 1, 2].map(c => 2 * p1[c] - p2[c]), p3 = k + 2 < n ? pts[k + 2] : [0, 1, 2].map(c => 2 * p2[c] - p1[c]);
    for (let i = 0; i < m; i++) { const t = i / m, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3))); }
  }
  out.push(pts[n - 1].slice()); return out;
}
// оси вдоль линии: t — куда идёт, f — «перёд» (от заданного, дальше ведётся без скручивания), r — вправо, если смотреть спереди
export function framesOf(pts, front = [0, 0, 1]) {
  const n = pts.length, T = pts.map((p, k) => v3.unit(v3.sub(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])) || [0, 1, 0]), out = [];
  let f = front;
  for (let k = 0; k < n; k++) {
    const t = T[k]; let q = v3.dot(f, t), g = v3.unit([f[0] - t[0] * q, f[1] - t[1] * q, f[2] - t[2] * q]);
    if (!g) { const alt = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; q = v3.dot(alt, t); g = v3.unit([alt[0] - t[0] * q, alt[1] - t[1] * q, alt[2] - t[2] * q]); }
    f = g; out.push({ t, f, r: v3.cross(t, f) });
  }
  return out;
}
// кольца вокруг линии: R(u, a) — радиус на доле пути u (0…1) в сторону a (0 — перёд, четверть — вправо, половина — зад) или [поперёк, вперёд] —
// полуоси; n — точек по кругу. Кольца отдаются как есть: их можно поправить перед loft
export function sweepRings(pts, R, n = 8, { front = [0, 0, 1] } = {}) {
  const F = framesOf(pts, front), L = [0]; for (let k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(...v3.sub(pts[k], pts[k - 1]))); const all = L[L.length - 1] || 1;
  return pts.map((p, j) => { const u = L[j] / all, { f, r } = F[j]; return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, q = typeof R === 'function' ? R(u, a, j) : R, [rx, rz] = Array.isArray(q) ? q : [q, q], s = Math.sin(a) * rx, c = Math.cos(a) * rz; return [p[0] + r[0] * s + f[0] * c, p[1] + r[1] * s + f[1] * c, p[2] + r[2] * s + f[2] * c]; }); });
}

export class Mesh {
  constructor() {
    this.p = []; this.n = []; this.a = []; this.q = []; this.i = [];
    this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];           // столбцы поворота и сдвиг
    this.st = []; this.idc = 0; this.o = { tone: 0.5, code: 0, emis: 0 };
  }
  get count() { return this.i.length / 3; }
  clear() { this.p.length = 0; this.n.length = 0; this.a.length = 0; this.q.length = 0; this.i.length = 0; this.idc = 0; this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st.length = 0; return this; }
  // ── положение ──
  push() { this.st.push(this.M.slice()); return this; }
  pop() { this.M = this.st.pop(); return this; }
  mul(r) {                                                  // r — девять чисел поворота (столбцами) справа
    const m = this.M, o = m.slice();
    for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) o[c * 3 + k] = m[k] * r[c * 3] + m[3 + k] * r[c * 3 + 1] + m[6 + k] * r[c * 3 + 2];
    this.M = o; return this;
  }
  move(x, y, z) { const m = this.M; m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return this; }
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, 0, -s, 0, 1, 0, s, 0, c]); }
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([1, 0, 0, 0, c, s, 0, -s, c]); }
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, s, 0, -s, c, 0, 0, 0, 1]); }
  scale(x, y = x, z = x) { return this.mul([x, 0, 0, 0, y, 0, 0, 0, z]); }
  V(x, y, z) { const m = this.M; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  D(x, y, z) { const m = this.M, v = [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z], l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  // ── краска ──
  id() { this.idc = this.idc % 250 + 1; return this.idc; }
  ink(o) { this.o = { ...this.o, ...o }; return this; }
  st8(o) { const q = o ? { ...this.o, ...o } : this.o; return [q.tone, q.code || 0, (q.id ?? this.id()) / 255, q.emis || 0]; }
  // ── грани ──
  vert(w, n, a, pu = 0, pv = 0, pk = 0) { this.p.push(w[0], w[1], w[2]); this.n.push(n[0], n[1], n[2]); this.a.push(a[0], a[1], a[2], a[3]); this.q.push(pu, pv, pk, 0); return this.p.length / 3 - 1; }
  // выпуклый многоугольник (точки — в осях формы), одна грань
  poly(pts, o) {
    const w = pts.map(q => this.V(q[0], q[1], q[2])), a = this.st8(o);
    let nx = 0, ny = 0, nz = 0;                             // нормаль по Ньюэллу — годится и для слегка неплоских
    for (let k = 0; k < w.length; k++) { const u = w[k], v = w[(k + 1) % w.length]; nx += (u[1] - v[1]) * (u[2] + v[2]); ny += (u[2] - v[2]) * (u[0] + v[0]); nz += (u[0] - v[0]) * (u[1] + v[1]); }
    const l = Math.hypot(nx, ny, nz) || 1, n = [nx / l, ny / l, nz / l];
    const b = w.map(q => this.vert(q, n, a));
    for (let k = 1; k < b.length - 1; k++) this.i.push(b[0], b[k], b[k + 1]);
    return this;
  }
  quad(a, b, c, d, o) { return this.poly([a, b, c, d], o); }
  tri(a, b, c, o) { return this.poly([a, b, c], o); }
  // брус по осям формы; у каждой грани свой номер (o.id — один на все); o.skip — строка из букв граней: l r d u b f
  box(x0, y0, z0, x1, y1, z1, o = {}) {
    const s = o.skip || '', f = (k, pts) => { if (!s.includes(k)) this.poly(pts, o); };
    f('f', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    f('b', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    f('l', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    f('r', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    f('u', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    f('d', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    return this;
  }
  // усечённая пирамида: низ (x0..x1, z0..z1) на высоте y0, верх (X0..X1, Z0..Z1) на высоте y1
  taper(x0, z0, x1, z1, y0, X0, Z0, X1, Z1, y1, o = {}) {
    const s = o.skip || '', f = (k, pts) => { if (!s.includes(k)) this.poly(pts, o); };
    f('f', [[x0, y0, z1], [x1, y0, z1], [X1, y1, Z1], [X0, y1, Z1]]);
    f('b', [[x1, y0, z0], [x0, y0, z0], [X0, y1, Z0], [X1, y1, Z0]]);
    f('l', [[x0, y0, z0], [x0, y0, z1], [X0, y1, Z1], [X0, y1, Z0]]);
    f('r', [[x1, y0, z1], [x1, y0, z0], [X1, y1, Z0], [X1, y1, Z1]]);
    f('u', [[X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0]]);
    f('d', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    return this;
  }
  // кольцо точек вокруг оси y: n сторон, радиусы rx, rz, поворот ph
  ring(n, y, rx, rz = rx, ph = 0) {
    const out = [];
    for (let k = 0; k < n; k++) { const u = ph + k / n * Math.PI * 2; out.push([Math.sin(u) * rx, y, Math.cos(u) * rz]); }
    return out;
  }
  // тело вращения: prof — [[радиус, высота], …] снизу вверх; гладкое (один номер, нормали по кругу) или гранёное;
  // o.sz — сплющить по глубине; o.cap — 'u', 'd', 'ud' — донца; o.inks(k, j) — своя краска грани (сторона k, пояс j)
  lathe(prof, n, o = {}) {
    const sz = o.sz ?? 1, ph = o.ph ?? 0, smooth = !!o.smooth, one = smooth ? { ...o, id: o.id ?? this.id() } : o;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1];
      const A = this.ring(n, y0, r0, r0 * sz, ph), B = this.ring(n, y1, r1, r1 * sz, ph);
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n, oo = o.inks ? { ...one, ...o.inks(k, j) } : one;
        if (smooth) this.smoothQuad([A[k], A[k2], B[k2], B[k]], [[A[k][0], 0, A[k][2]], [A[k2][0], 0, A[k2][2]], [B[k2][0], 0, B[k2][2]], [B[k][0], 0, B[k][2]]], r1 - r0, y1 - y0, oo);
        else if (r1 < 1e-6) this.tri(A[k], A[k2], [0, y1, 0], oo);
        else if (r0 < 1e-6) this.tri([0, y0, 0], B[k2], B[k], oo);
        else this.quad(A[k], A[k2], B[k2], B[k], oo);
      }
    }
    const cap = o.cap || '';
    if (cap.includes('u')) { const [r, y] = prof[prof.length - 1]; if (r > 1e-6) this.poly(this.ring(n, y, r, r * sz, ph), o); }
    if (cap.includes('d')) { const [r, y] = prof[0]; if (r > 1e-6) this.poly(this.ring(n, y, r, r * sz, ph).reverse(), o); }
    return this;
  }
  smoothQuad(pts, radial, dr, dy, o) {
    const a = this.st8(o), b = [];
    for (let k = 0; k < 4; k++) {
      const rl = Math.hypot(radial[k][0], radial[k][2]) || 1, sl = Math.hypot(dr, dy) || 1;
      const n = this.D(radial[k][0] / rl * dy / sl, -dr / sl, radial[k][2] / rl * dy / sl);
      b.push(this.vert(this.V(pts[k][0], pts[k][1], pts[k][2]), n, a));
    }
    this.i.push(b[0], b[1], b[2], b[0], b[2], b[3]);
  }
  // труба по ломаной: pts — точки оси, rad — радиус (число или функция доли пути), n сторон; гладкая, один номер;
  // o.flat — сплющить поперёк (доля), o.cap — закрыть концы
  tube(pts, rad, n = 5, o = {}) {
    const one = { ...o, id: o.id ?? this.id() }, a = this.st8(one), R = typeof rad === 'function' ? rad : () => rad, rings = [];
    const pk = o.pat || 0, pn = o.patN ?? 3, pl = o.patL ?? 2.5;       // узор: клеток по окружности, длина клетки вдоль
    const hk = !pk && o.hatch ? HATCH : 0, round = hk ? TAU * (R(0.2) + R(0.5) + R(0.8)) / 3 : 0;   // свой штрих: линии обвивают трубу или идут вдоль
    let up = [0, 1, 0], arc = 0;
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k], q0 = pts[Math.max(0, k - 1)], q1 = pts[Math.min(pts.length - 1, k + 1)];
      if (k) arc += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2]);
      let t = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]; const tl = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
      if (Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > 0.95) up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; const ul = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / ul, u[1] / ul, u[2] / ul];
      const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      up = v;
      const r = R(pts.length > 1 ? k / (pts.length - 1) : 0), fl = o.flat ?? 1, ring = [];
      for (let s = 0; s <= n; s++) {
        const an = s / n * Math.PI * 2, cu = Math.cos(an), cv = Math.sin(an) * fl;
        const d = [u[0] * cu + v[0] * cv, u[1] * cu + v[1] * cv, u[2] * cu + v[2] * cv];
        const c = s / n * round;
        ring.push(this.vert(this.V(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r), this.D(d[0], d[1], d[2]), a, hk ? (o.hatch === 'along' ? arc : c) : s / n * pn, hk ? (o.hatch === 'along' ? c : arc + (o.slant || 0) * c) : arc / pl, hk || pk));
      }
      rings.push(ring);
    }
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < n; s++) {
      const A = rings[k], B = rings[k + 1];
      this.i.push(A[s], B[s + 1], B[s], A[s], A[s + 1], B[s + 1]);
    }
    if (o.cap) for (const [ring, flip] of [[rings[0], true], [rings[rings.length - 1], false]]) for (let s = 1; s < n - 1; s++) flip ? this.i.push(ring[0], ring[s + 1], ring[s]) : this.i.push(ring[0], ring[s], ring[s + 1]);
    return this;
  }
  // оболочка по кольцам: rings[j][k] — точки (в осях формы); кольца — вдоль, точки — по кругу, как у ring(): от +z к +x. Нормали гладкие,
  // по самой поверхности: складка, впавшая щека или икра отвечают свету. Один номер — внутри линий нет.
  //   o.open — не замыкать (лоскут, полотнище); o.cap — донца: 'a' у первого кольца, 'b' у последнего; o.inks(k, j) — своя краска грани;
  //   o.hatch — 'ring' | 'along', o.slant — скос обвивающих линий; o.crease — номера точек, где сгиб острый (нормаль не сглаживать)
  loft(rings, o = {}) {
    const J = rings.length, K = rings[0].length, open = !!o.open, one = { ...o, id: o.id ?? this.id() }, W = rings.map(r => r.map(p => this.V(p[0], p[1], p[2])));
    const kk = k => (open ? Math.max(0, Math.min(K - 1, k)) : (k + K) % K), mid = r => { const c = [0, 0, 0]; for (const p of r) { c[0] += p[0] / K; c[1] += p[1] / K; c[2] += p[2] / K; } return c; };
    const nrm = (j, k, a = -1, b = 1) => {                  // a, b — с какой стороны брать соседей по кругу (сгиб — с одной)
      const dk = v3.sub(W[j][kk(k + b)], W[j][kk(k + a)]), dj = v3.sub(W[Math.min(J - 1, j + 1)][k], W[Math.max(0, j - 1)][k]); let n = v3.unit(v3.cross(dk, dj));
      if (!n) { const i = j ? j - 1 : Math.min(1, J - 1), d2 = v3.sub(W[i][kk(k + b)], W[i][kk(k + a)]); n = v3.unit(v3.cross(d2, dj)) || v3.unit(v3.sub(mid(W[j]), mid(W[i]))) || [0, 1, 0]; }   // остриё: по соседнему кольцу
      return n;
    };
    // свои линии: вдоль — путь по середине колец, по кругу — средняя окружность (к острию линии сходятся, как складки)
    const h = o.hatch ? HATCH : 0, arc = [0], M = W.map(mid); for (let j = 1; j < J; j++) arc.push(arc[j - 1] + Math.hypot(...v3.sub(M[j], M[j - 1])));
    let round = 0; if (h) { for (const r of W) for (let k = 0; k < K - (open ? 1 : 0); k++) round += Math.hypot(...v3.sub(r[(k + 1) % K], r[k])); round /= J; }
    const own = (j, k) => { if (!h) return [0, 0, 0]; const s = k / (open ? K - 1 : K) * round; return o.hatch === 'along' ? [arc[j], s, h] : [s, arc[j] + (o.slant || 0) * s, h]; };
    const E = open ? K - 1 : K, sharp = new Set(o.crease || []);
    if (o.inks || sharp.size) {
      for (let j = 0; j < J - 1; j++) for (let k = 0; k < E; k++) {
        const a = this.st8(o.inks ? { ...one, ...o.inks(k, j) } : one), k2 = (k + 1) % K, L = sharp.has(k), Q = sharp.has(k + 1) || (!open && sharp.has(k2)), v = (jj, kq, kn, l, r) => { const q = own(jj, kq); return this.vert(W[jj][kn], nrm(jj, kn, l ? 0 : -1, r ? 0 : 1), a, q[0], q[1], q[2]); };
        const b = [v(j, k, k, L, false), v(j, k + 1, k2, false, Q), v(j + 1, k + 1, k2, false, Q), v(j + 1, k, k, L, false)]; this.i.push(b[0], b[1], b[2], b[0], b[2], b[3]);
      }
    } else {
      const a = this.st8(one), base = this.p.length / 3, wide = K + (open ? 0 : 1);
      for (let j = 0; j < J; j++) for (let k = 0; k < wide; k++) { const kn = k % K, q = own(j, k); this.vert(W[j][kn], nrm(j, kn), a, q[0], q[1], q[2]); }
      for (let j = 0; j < J - 1; j++) for (let k = 0; k < E; k++) { const A = base + j * wide + k, B = A + wide; this.i.push(A, A + 1, B + 1, A, B + 1, B); }
    }
    const cap = o.cap || ''; if (cap.includes('a')) this.poly(rings[0].slice().reverse(), { ...one, hatch: null }); if (cap.includes('b')) this.poly(rings[J - 1], { ...one, hatch: null });
    return this;
  }
  // мягкая конечность, рукав, рог: гладкая линия через точки (o.fine — отрезков между ними), радиус — R(u, a), n — точек по кругу
  sweep(pts, R, n = 8, o = {}) { return this.loft(sweepRings(o.fine ? spline(pts, o.fine) : pts, R, n, { front: o.front }), o); }
  // лоскут: полоса вдоль линии pts, half(u) — полуширина, across — куда смотрит ширина (вектор или функция доли), fold — глубина сгиба
  // посередине (в долях полуширины; + — ребром к «переду» out); o.fine — сгладить линию
  leaf(pts, half, across, out, o = {}) {
    const P = o.fine ? spline(pts, o.fine) : pts, n = P.length, fold = o.fold ?? 0.45, H = typeof half === 'function' ? half : u => half * (1 - u), L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(...v3.sub(P[k], P[k - 1]))); const all = L[n - 1] || 1;
    const rings = P.map((p, j) => {
      const u = L[j] / all, t = v3.unit(v3.sub(P[Math.min(n - 1, j + 1)], P[Math.max(0, j - 1)])) || [0, -1, 0], w0 = typeof across === 'function' ? across(u) : across, q = v3.dot(w0, t);
      const w = v3.unit([w0[0] - t[0] * q, w0[1] - t[1] * q, w0[2] - t[2] * q]) || [1, 0, 0]; let c = v3.cross(w, t); if (v3.dot(c, out) < 0) c = [-c[0], -c[1], -c[2]];
      const h = Math.max(0, H(u)), g = h * fold, at = (x, y) => [p[0] + w[0] * x + c[0] * y, p[1] + w[1] * x + c[1] * y, p[2] + w[2] * x + c[2] * y];
      return [at(-h, -g * 0.5), at(-h * 0.5, g * 0.35), at(0, g), at(h * 0.5, g * 0.35), at(h, -g * 0.5)];
    });
    return this.loft(rings, { ...o, open: true, crease: o.soft ? null : [2] });
  }
  // готовая форма T (другой Mesh, собранный раз) — на место: те же грани под нынешним поворотом; номера — свои
  stamp(T, o = {}) {
    const base = this.p.length / 3, n = T.p.length / 3, map = new Map();
    for (let i = 0; i < n; i++) {
      const w = this.V(T.p[i * 3], T.p[i * 3 + 1], T.p[i * 3 + 2]), d = this.D(T.n[i * 3], T.n[i * 3 + 1], T.n[i * 3 + 2]), id0 = T.a[i * 4 + 2]; let id = map.get(id0); if (id === undefined) map.set(id0, id = this.id() / 255);
      this.p.push(w[0], w[1], w[2]); this.n.push(d[0], d[1], d[2]); this.a.push(T.a[i * 4], T.a[i * 4 + 1], o.id !== undefined ? o.id / 255 : id, T.a[i * 4 + 3]); this.q.push(T.q[i * 4], T.q[i * 4 + 1], T.q[i * 4 + 2], T.q[i * 4 + 3]);
    }
    for (const k of T.i) this.i.push(base + k);
    return this;
  }
  // рельеф из карты точек (как рисунки игры: строки букв, краска по букве): точка — единица; середина толще, край тоньше
  // (толщина — по расстоянию до края рисунка), один номер на весь рельеф; лицо — к смотрящему, низ карты — y = 0
  relief(rows, pal, o = {}) {
    const H = rows.length, Wd = Math.max(...rows.map(r => r.length)), D = o.depth ?? 3, k = o.swell ?? 1.1, id = o.id ?? this.id();
    const on = (x, y) => y >= 0 && y < H && x >= 0 && x < rows[y].length && rows[y][x] !== '.';
    const dist = [];
    for (let y = 0; y < H; y++) { dist.push([]); for (let x = 0; x < Wd; x++) dist[y].push(on(x, y) ? 99 : 0); }
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) if (dist[y][x]) dist[y][x] = Math.min(dist[y][x], (y > 0 ? dist[y - 1][x] : 0) + 1, (x > 0 ? dist[y][x - 1] : 0) + 1);
      for (let y = H - 1; y >= 0; y--) for (let x = Wd - 1; x >= 0; x--) if (dist[y][x]) dist[y][x] = Math.min(dist[y][x], (y < H - 1 ? dist[y + 1][x] : 0) + 1, (x < Wd - 1 ? dist[y][x + 1] : 0) + 1);
    }
    const half = (x, y) => on(x, y) ? Math.min(D, 0.5 + (dist[y][x] - 1) * k) / 2 + (o.min ?? 0.25) : 0;
    const x0 = -Wd / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
      if (!on(x, y)) continue;
      const c = pal[rows[y][x]] || { tone: 0.5, code: 0 }, oo = { tone: c.tone, code: c.code, id }, h = half(x, y);
      const X0 = x0 + x, X1 = X0 + 1, Y1 = H - y, Y0 = Y1 - 1;
      this.quad([X0, Y0, h], [X1, Y0, h], [X1, Y1, h], [X0, Y1, h], oo);
      this.quad([X1, Y0, -h], [X0, Y0, -h], [X0, Y1, -h], [X1, Y1, -h], oo);
      // ступень к соседу потоньше: спереди и сзади; у края рисунка — одна стенка на всю толщину
      const wall = (g, mk) => { if (g >= h) return; if (g > 0) { this.quad(...mk(g, h), oo); this.quad(...mk(-h, -g), oo); } else this.quad(...mk(-h, h), oo); };
      wall(half(x - 1, y), (a, b) => [[X0, Y0, a], [X0, Y0, b], [X0, Y1, b], [X0, Y1, a]]);
      wall(half(x + 1, y), (a, b) => [[X1, Y0, b], [X1, Y0, a], [X1, Y1, a], [X1, Y1, b]]);
      wall(half(x, y - 1), (a, b) => [[X0, Y1, b], [X1, Y1, b], [X1, Y1, a], [X0, Y1, a]]);
      wall(half(x, y + 1), (a, b) => [[X0, Y0, a], [X1, Y0, a], [X1, Y0, b], [X0, Y0, b]]);
    }
    return this;
  }
  // готовые массивы для рисовальщика
  out() { return { pos: new Float32Array(this.p), nrm: new Float32Array(this.n), att: new Float32Array(this.a), pat: new Float32Array(this.q), idx: new Uint32Array(this.i) }; }
}
