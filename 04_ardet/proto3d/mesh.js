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
// SHADE и SCREEN — ночь и кость, которых не берёт красный полдень: тень, что не от солнца, и экран, который «поправляет» небо; DAY — дневное небо в воде подлинника (rainfall.js)
export const C = { RASTER: 0, WATER: 0.03, GROUND: 0.05, NIGHT: 0.2, SHADE: 0.25, BONE: 0.4, SCREEN: 0.43, LIT: 0.46, CANDLE: 0.6, DAY: 0.66, OIL: 0.69, CINNABAR: 0.8, CINNABAR_RASTER: 1.0 };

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
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit: v => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : null; } };
const far3 = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); };
// гладкая линия через точки (Катмулл — Ром): между соседними — m отрезков; крайние точки — те же
export function spline(pts, m = 4) {
  const n = pts.length, out = []; if (n < 3 || m < 2) return pts.map(p => p.slice());
  for (let k = 0; k < n - 1; k++) {
    const p1 = pts[k], p2 = pts[k + 1], p0 = k ? pts[k - 1] : null, p3 = k + 2 < n ? pts[k + 2] : null;
    for (let i = 0; i < m; i++) {
      const t = i / m, t2 = t * t, t3 = t2 * t, q = [0, 0, 0];
      for (let c = 0; c < 3; c++) { const a = p1[c], b = p2[c], z = p0 ? p0[c] : 2 * a - b, d = p3 ? p3[c] : 2 * b - a; q[c] = 0.5 * (2 * a + (b - z) * t + (2 * z - 5 * a + 4 * b - d) * t2 + (3 * a - z - 3 * b + d) * t3); }
      out.push(q);
    }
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
// полуоси; n — точек по кругу. Кольца — одним рядом чисел { J, K, p } (J колец по K точек): W собирается каждый кадр, мусор в памяти дорог
export function sweepRings(pts, R, n = 8, { front = [0, 0, 1] } = {}) {
  const F = framesOf(pts, front), J = pts.length, L = new Float64Array(J), out = new Float64Array(J * n * 3), fn = typeof R === 'function'; for (let k = 1; k < J; k++) L[k] = L[k - 1] + far3(pts[k], pts[k - 1]);
  const all = L[J - 1] || 1; let i = 0;
  for (let j = 0; j < J; j++) {
    const u = L[j] / all, { f, r } = F[j], p = pts[j];
    for (let k = 0; k < n; k++) { const a = k / n * TAU, q = fn ? R(u, a, j) : R, two = typeof q !== 'number', s = SIN(k, n) * (two ? q[0] : q), c = COS(k, n) * (two ? q[1] : q); out[i++] = p[0] + r[0] * s + f[0] * c; out[i++] = p[1] + r[1] * s + f[1] * c; out[i++] = p[2] + r[2] * s + f[2] * c; }
  }
  return { J, K: n, p: out };
}
// синус и косинус точек круга — по таблице на каждое n
const CIRC = new Map(), circ = n => { let t = CIRC.get(n); if (!t) { t = [new Float64Array(n), new Float64Array(n)]; for (let k = 0; k < n; k++) { t[0][k] = Math.sin(k / n * TAU); t[1][k] = Math.cos(k / n * TAU); } CIRC.set(n, t); } return t; };
const SIN = (k, n) => circ(n)[0][k], COS = (k, n) => circ(n)[1][k];
const STAMP_ID = new Uint8Array(256);
const LEAF5 = [[-1, -0.5], [-0.5, 0.35], [0, 1], [0.5, 0.35], [1, -0.5]], LEAF3 = [[-1, -0.4], [0, 1], [1, -0.4]];                 // поперечник лоскута: пять точек; у мелких (o.thin) — три
let WB = new Float64Array(3 * 1024), NB = new Float64Array(3 * 1024);                                   // точки и нормали оболочки в мире — на один вызов

export class Mesh {
  constructor() {
    this.p = []; this.n = []; this.a = []; this.q = []; this.i = [];
    this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];           // столбцы поворота и сдвиг
    this.st = []; this.idc = 0; this.o = { tone: 0.5, code: 0, emis: 0 };
  }
  get count() { let n = this.i.length; if (this.done) for (const q of this.done) n += q.i.length; return n / 3; }
  clear() { this.p.length = 0; this.n.length = 0; this.a.length = 0; this.q.length = 0; this.i.length = 0; this.done = null; this.idc = 0; this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st.length = 0; return this; }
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
  //   o.open — не замыкать (лоскут, полотнище); o.cap — донца: 'a' у первого кольца, 'b' у последнего; o.inks(k, j) — своя краска грани,
  //   o.gores(k) — своя краска полосы (клина) от первого кольца до последнего;
  //   o.hatch — 'ring' | 'along', o.slant — скос обвивающих линий; o.crease — номера точек, где сгиб острый (нормаль не сглаживать)
  loft(rings, o = {}) {
    const flat = !!rings.p, J = flat ? rings.J : rings.length, K = flat ? rings.K : rings[0].length, open = !!o.open, id = o.id ?? this.id(), m = this.M, N = J * K;
    if (WB.length < N * 3) { WB = new Float64Array(N * 6); NB = new Float64Array(N * 6); }
    for (let j = 0, i = 0; j < J; j++) for (let k = 0; k < K; k++, i += 3) {
      const q = flat ? rings.p : rings[j][k], b = flat ? i : 0, x = q[b], y = q[b + 1], z = q[b + 2];
      WB[i] = m[0] * x + m[3] * y + m[6] * z + m[9]; WB[i + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; WB[i + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    }
    // нормаль в точке: поперёк кольца × вдоль оболочки; ka, kb — соседи по кругу (у сгиба — с одной стороны)
    const at = (j, k) => (j * K + k) * 3, NN = [0, 0, 0];
    const nrm = (j, k, ka, kb) => {
      const j0 = j ? j - 1 : 0, j1 = j < J - 1 ? j + 1 : j, C = at(j0, k), D = at(j1, k), vx = WB[D] - WB[C], vy = WB[D + 1] - WB[C + 1], vz = WB[D + 2] - WB[C + 2];
      for (let t = 0; t < 2; t++) {                          // остриё (кольцо стянуто в точку) — по соседнему кольцу
        const jr = t ? (j ? j - 1 : Math.min(1, J - 1)) : j, A = at(jr, ka), B = at(jr, kb), ux = WB[B] - WB[A], uy = WB[B + 1] - WB[A + 1], uz = WB[B + 2] - WB[A + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (l > 1e-9) { NN[0] = nx / l; NN[1] = ny / l; NN[2] = nz / l; return; }
      }
      const l = Math.hypot(vx, vy, vz); if (l > 1e-9) { NN[0] = vx / l; NN[1] = vy / l; NN[2] = vz / l; } else { NN[0] = 0; NN[1] = 1; NN[2] = 0; }
    };
    // свои линии: вдоль — путь по середине колец, по кругу — средняя окружность (к острию линии сходятся, как складки)
    const h = o.hatch ? HATCH : 0, along = o.hatch === 'along', slant = o.slant || 0, E = open ? K - 1 : K, arc = h ? new Float64Array(J) : null; let round = 0;
    if (h) {
      let px = 0, py = 0, pz = 0;
      for (let j = 0; j < J; j++) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < K; k++) { const i = at(j, k); cx += WB[i]; cy += WB[i + 1]; cz += WB[i + 2]; if (k < E) { const q = at(j, k + 1 < K ? k + 1 : 0); round += Math.sqrt((WB[q] - WB[i]) ** 2 + (WB[q + 1] - WB[i + 1]) ** 2 + (WB[q + 2] - WB[i + 2]) ** 2); } } cx /= K; cy /= K; cz /= K; if (j) arc[j] = arc[j - 1] + Math.sqrt((cx - px) ** 2 + (cy - py) ** 2 + (cz - pz) ** 2); px = cx; py = cy; pz = cz; }
      round /= J;
    }
    const base0 = o.tone ?? this.o.tone, code0 = (o.code ?? this.o.code) || 0, emis0 = (o.emis ?? this.o.emis) || 0, idv = id / 255, P = this.p, Q = this.n, A = this.a, U = this.q, I = this.i, sharp = o.crease || null, inks = o.inks, gores = o.gores;
    const put = (i, tone, code, emis, j, k) => { P.push(WB[i], WB[i + 1], WB[i + 2]); Q.push(NN[0], NN[1], NN[2]); A.push(tone, code, idv, emis); if (h) { const sv = k / E * round; if (along) U.push(arc[j], sv, h, 0); else U.push(sv, arc[j] + slant * sv, h, 0); } else U.push(0, 0, 0, 0); };
    const kl = k => (open ? (k ? k - 1 : 0) : (k ? k - 1 : K - 1)), kr = k => (open ? (k < K - 1 ? k + 1 : k) : (k + 1) % K);
    if (inks) {                                             // краска своя у каждой грани (заплаты обода, белила лица): вершины не общие, нормали — всё те же гладкие
      for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { nrm(j, k, kl(k), kr(k)); const i = at(j, k); NB[i] = NN[0]; NB[i + 1] = NN[1]; NB[i + 2] = NN[2]; }
      const one = (j, k, kn, tone, code, emis) => { const i = at(j, kn); NN[0] = NB[i]; NN[1] = NB[i + 1]; NN[2] = NB[i + 2]; put(i, tone, code, emis, j, k); };
      for (let j = 0; j < J - 1; j++) for (let k = 0; k < E; k++) {
        const q = inks(k, j), tone = q.tone ?? base0, code = q.code ?? code0, emis = q.emis ?? emis0, k2 = (k + 1) % K, v = P.length / 3; one(j, k, k, tone, code, emis); one(j, k + 1, k2, tone, code, emis); one(j + 1, k + 1, k2, tone, code, emis); one(j + 1, k, k, tone, code, emis);
        I.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
    } else {
      // столбцы вершин: у сгиба (crease) и там, где меняется клин (gores(k) — краска полосы k), столбец двойной
      const col = [], ink = gores ? Array.from({ length: E }, (_, k) => gores(k)) : null, g = k => (ink ? ink[k] : null), cut = k => (sharp && sharp.includes(k)) || (ink && k > 0 && k < E && ink[k] !== ink[k - 1] && ['tone', 'code', 'emis'].some(q => ink[k][q] !== ink[k - 1][q]));
      for (let k = 0; k <= E; k++) { const c = cut(k); if (k > 0) col.push([k, c ? 1 : 0, g(k - 1), k < E && !c]); if (k < E && (k === 0 || c)) col.push([k, c ? 2 : 0, g(k), true]); }
      const base = P.length / 3, wide = col.length;
      for (let j = 0; j < J; j++) for (let c = 0; c < wide; c++) { const [k, side, q] = col[c], kn = k < K ? k : 0, s2 = sharp ? side : 0; nrm(j, kn, s2 === 2 ? kn : kl(kn), s2 === 1 ? kn : kr(kn)); if (q) put(at(j, kn), q.tone ?? base0, q.code ?? code0, q.emis ?? emis0, j, k); else put(at(j, kn), base0, code0, emis0, j, k); }
      for (let j = 0; j < J - 1; j++) for (let c = 0; c < wide - 1; c++) { if (!col[c][3]) continue; const a = base + j * wide + c, b = a + wide; I.push(a, a + 1, b + 1, a, b + 1, b); }
    }
    const cap = o.cap || '', ring = j => Array.from({ length: K }, (_, k) => (flat ? [rings.p[at(j, k)], rings.p[at(j, k) + 1], rings.p[at(j, k) + 2]] : rings[j][k])), co = cap ? { tone: base0, code: code0, emis: emis0, id } : null;
    if (cap.includes('a')) this.poly(ring(0).reverse(), co); if (cap.includes('b')) this.poly(ring(J - 1), co);
    return this;
  }
  // мягкая конечность, рукав, рог: гладкая линия через точки (o.fine — отрезков между ними), радиус — R(u, a), n — точек по кругу
  sweep(pts, R, n = 8, o = {}) { return this.loft(sweepRings(o.fine ? spline(pts, o.fine) : pts, R, n, { front: o.front }), o); }
  // лоскут: полоса вдоль линии pts, half(u) — полуширина, across — куда смотрит ширина (вектор или функция доли), fold — глубина сгиба
  // посередине (в долях полуширины; + — ребром к «переду» out); o.fine — сгладить линию
  leaf(pts, half, across, out, o = {}) {
    const P = o.fine ? spline(pts, o.fine) : pts, n = P.length, fold = o.fold ?? 0.45, H = typeof half === 'function' ? half : u => half * (1 - u), fnA = typeof across === 'function', L = new Float64Array(n), W5 = o.thin ? LEAF3 : LEAF5, K = W5.length, R = new Float64Array(n * K * 3);
    for (let k = 1; k < n; k++) L[k] = L[k - 1] + far3(P[k], P[k - 1]);
    const all = L[n - 1] || 1; let i = 0;
    for (let j = 0; j < n; j++) {
      const u = L[j] / all, p = P[j], a = P[Math.max(0, j - 1)], b = P[Math.min(n - 1, j + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const w0 = fnA ? across(u) : across, q = w0[0] * tx + w0[1] * ty + w0[2] * tz; let wx = w0[0] - tx * q, wy = w0[1] - ty * q, wz = w0[2] - tz * q; const wl = Math.sqrt(wx * wx + wy * wy + wz * wz); if (wl > 1e-6) { wx /= wl; wy /= wl; wz /= wl; } else { wx = 1; wy = 0; wz = 0; }
      let cx = wy * tz - wz * ty, cy = wz * tx - wx * tz, cz = wx * ty - wy * tx; if (cx * out[0] + cy * out[1] + cz * out[2] < 0) { cx = -cx; cy = -cy; cz = -cz; }
      const h = Math.max(0, H(u)), g = h * fold; for (let k = 0; k < K; k++) { const x = h * W5[k][0], y = g * W5[k][1]; R[i++] = p[0] + wx * x + cx * y; R[i++] = p[1] + wy * x + cy * y; R[i++] = p[2] + wz * x + cz * y; }
    }
    return this.loft({ J: n, K, p: R }, { ...o, open: true, crease: o.soft ? null : [K >> 1] });
  }
  // готовая форма T (другой Mesh, собранный раз) — на место: те же грани под нынешним поворотом; номера — свои (id — один на всё, keep — как в заготовке)
  stamp(T, o = {}) {
    const P = this.p, N = this.n, A = this.a, U = this.q, I = this.i, m = this.M, base = P.length / 3, n = T.p.length / 3, map = STAMP_ID.fill(0), one = o.id !== undefined ? o.id / 255 : 0;
    // длина поворота (штамп бывает с масштабом): нормаль — единичная
    const sc = 1 / (Math.hypot(m[0], m[1], m[2]) || 1);
    for (let i = 0, a = 0; i < n * 3; i += 3, a += 4) {
      const x = T.p[i], y = T.p[i + 1], z = T.p[i + 2], u = T.n[i] * sc, v = T.n[i + 1] * sc, w = T.n[i + 2] * sc, g = Math.round(T.a[a + 2] * 255);
      P.push(m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]); N.push(m[0] * u + m[3] * v + m[6] * w, m[1] * u + m[4] * v + m[7] * w, m[2] * u + m[5] * v + m[8] * w);
      A.push(T.a[a], T.a[a + 1], one || (o.keep ? T.a[a + 2] : (map[g] || (map[g] = this.id())) / 255), T.a[a + 3]); U.push(T.q[a], T.q[a + 1], T.q[a + 2], T.q[a + 3]);
    }
    const t = T.i; for (let i = 0; i < t.length; i += 3) I.push(base + t[i], base + t[i + 1], base + t[i + 2]);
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
  // то же, но в свои же массивы — без мусора каждый кадр: для форм, что пересобираются на ходу (W, жители). Годны до следующего вызова
  flush() {
    const put = (key, src, T) => { let b = (this.buf ||= {})[key]; const n = src.length; if (!b || b.length < n) b = this.buf[key] = new T(Math.ceil(n * 1.25) + 64); for (let i = 0; i < n; i++) b[i] = src[i]; return b.subarray(0, n); };
    return { pos: put('pos', this.p, Float32Array), nrm: put('nrm', this.n, Float32Array), att: put('att', this.a, Float32Array), pat: put('pat', this.q, Float32Array), idx: put('idx', this.i, Uint32Array) };
  }
  // закрыть собранное: числа — в плотные массивы (обычный держит каждое вдвое дороже), дальше набор растёт с нуля. Номера вершин — от начала куска, сдвигает их out.
  // Для большого неподвижного набора сцены: пока мир собирается, на телефоне это двадцать пять мегабайт (замер 02.01.2027)
  seal() { if (!this.i.length) return; (this.done ||= []).push({ p: new Float32Array(this.p), n: new Float32Array(this.n), a: new Float32Array(this.a), q: new Float32Array(this.q), i: new Uint32Array(this.i) }); this.p = []; this.n = []; this.a = []; this.q = []; this.i = []; }
  // готовые массивы для рисовальщика; free — набор больше не нужен: каждый кусок отпускается, как только переписан
  out(free = false) {
    if (!this.done) { const take = (k, T) => { const v = new T(this[k]); if (free) this[k] = []; return v; }; return { pos: take('p', Float32Array), nrm: take('n', Float32Array), att: take('a', Float32Array), pat: take('q', Float32Array), idx: take('i', Uint32Array) }; }
    this.seal(); const L = this.done, first = []; let v = 0; for (const s of L) { first.push(v); v += s.p.length / 3; }
    const all = (k, T) => { const o = new T(L.reduce((s, q) => s + q[k].length, 0)); let at = 0; L.forEach((s, j) => { const S = s[k], n = S.length; if (k === 'i') for (let t = 0; t < n; t++) o[at + t] = S[t] + first[j]; else o.set(S, at); at += n; if (free) s[k] = []; }); return o; };
    return { pos: all('p', Float32Array), nrm: all('n', Float32Array), att: all('a', Float32Array), pat: all('q', Float32Array), idx: all('i', Uint32Array) };
  }
  // набор отдан рисовальщику — рабочие массивы больше не нужны (у сцены с огнём это десятки мегабайт)
  drop() { this.p = []; this.n = []; this.a = []; this.q = []; this.i = []; this.done = null; }
}
