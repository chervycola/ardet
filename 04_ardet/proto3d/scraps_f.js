// ЗАПИСКИ, группа F: отъезд и память (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит)
//   Тихая группа. Одна точная вещь и правда в мелочах: как завязано, что истёрлось, где держали рукой. Где память о погибших — вещь молчит.
//   Держит то, что не горит (кирпич, щель, замок, лёд), — лист в пожар не улетает, его рисует сама вещь (page); держит дерево, верёвка, бинт — улетает (paper).
import { C, PAPER, INK, WOOD, OLD, STONE, IRON, RUST, TIN, WHITE, T, TAU, FLAT, mix, smooth, roll, pose, at, sheet, write, patch, stroke, stampOn, digits, peg, rope, rock, cinders, kick, sway, soot } from './scrapkit.js';

// ── СВОЁ НА ГРУППУ ──
const own = (m, o) => ({ ...o, id: m.id() });
// ответ, который держится и возвращается сам: 0 → 1 на [a, b], 1 → 0 на [c, d] — пока открыта карточка
const hold = (q, a, b, c, d) => (q.open < 0 ? 0 : smooth((q.open - a) / (b - a)) * (1 - smooth((q.open - c) / (d - c))));
// дрожь, что затухает: гул железа, звяк, хруст; «меньше движения» — вчетверо тише
const quiver = (q, a, w, d) => (q.open < 0 ? 0 : (q.calm ? 0.25 : 1) * a * Math.sin(q.open * w) * Math.exp(-q.open * d));
// земля под вещью: подъём к +x и к +z; лист кладём по склону, а не по ватерпасу; вещь ставим по нему же
const slope = (q, x, z, R = 2) => [(q.ground(x + R, z) - q.ground(x - R, z)) / (2 * R), (q.ground(x, z + R) - q.ground(x, z - R)) / (2 * R)];
function lay(q, x, z, yaw = 0, up = 0.16, R = 2, W = 0, H = 0) {
  const [sx, sz] = slope(q, x, z, R), s = Math.atan(Math.hypot(sx, sz)), f = s > 1e-4 ? Math.atan2(-sx, -sz) : 0, y0 = q.ground(x, z), c = Math.cos(yaw), n = Math.sin(yaw); let over = 0;
  if (W) for (const u of [-1, 0, 1]) for (const v of [-1, -0.5, 0.5, 1]) { const X = u * W / 2, Z = v * H / 2, dx = X * c + Z * n, dz = Z * c - X * n; over = Math.max(over, q.ground(x + dx, z + dz) - y0 - sx * dx - sz * dz); }   // бугор под листом W × H — лист выше: углом в землю не уходит
  return { p: [x, y0 + up + over, z], yaw: f, pitch: FLAT + s, roll: yaw - f, lies: true };
}
// бирка на земле: набор кладёт её ровно, на склоне она тонет — берём высшую точку под ней; узел — у самого края вещи (не дальше 0,4), картонка — наружу
function low(q, x, z, yaw = -0.35) { const a = yaw + 0.35, s = Math.sin(a), c = Math.cos(a); let y = -99; for (const [u, v] of [[0, 0], [0, 1.6], [-1.25, 3], [1.25, 3], [0, 3]]) y = Math.max(y, q.ground(x + u * c + v * s, z - u * s + v * c)); return { p: [x, y + 0.12, z], yaw, lies: true }; }
const bed = (m, q, x, z, R = 3, up = 0) => { const [sx, sz] = slope(q, x, z, R); return m.move(x, q.ground(x, z) + up, z).rotZ(Math.atan(sx)).rotX(-Math.atan(sz)); };
// лист, который огонь не поднимает; дышит так же, как главный (scrapgame.js buildScrap)
function page(m, q, p, look, words, draw) {
  m.push(); at(m, p); const fl = q.near && !q.calm ? 0.05 + 0.22 * (q.wind || 0) : 0, on = sheet(m, { nx: q.near ? 4 : 2, ny: q.near ? 4 : 3, seed: q.seed, ...look, curl: (look.curl ?? 0.3) * (1 + fl * 1.6 * Math.sin(q.t * 3.1 + q.seed)) });
  if (words) write(m, on, { text: q.text, near: q.near, seed: q.seed, ...words }); if (draw) draw(m, on, q); m.pop(); return on;
}
// лист уже в воздухе, а под ним догорает то, что его держало: с седьмой секунды вещь — сгоревшая
const after = q => (q.state === 1 && q.age > 7 ? { ...q, ash: true } : q);
// оборот того же листа: рисунок с той стороны читается не задом наперёд
const rear = on => { const f = (x, y, up = 0.035) => on(-x, y, -up); f.w = on.w; f.h = on.h; return f; };
// точка листа — в осях вещи (как at у набора): куда дотянется карандаш
const spot = (o, x, y, z = 0) => { let c = Math.cos(o.roll || 0), s = Math.sin(o.roll || 0); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(o.pitch || 0); s = Math.sin(o.pitch || 0); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(o.yaw || 0); s = Math.sin(o.yaw || 0); [x, z] = [x * c + z * s, -x * s + z * c]; return [o.p[0] + x, o.p[1] + y, o.p[2] + z]; };
// лист на наклонённой вещи: наклон вещи (yaw, roll), потом свой pitch — тремя углами в порядке набора (at)
const within = (o, p) => { const a = o.roll || 0, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(p), sb = Math.sin(p); return { yaw: (o.yaw || 0) + Math.atan2(sa * sb, cb), pitch: Math.asin(ca * sb), roll: Math.atan2(sa, ca * cb) }; };
// лист, что перегнут через край: пока держат — свисает, в полёте распрямляется и на пепел ложится ровно. Ставит held, берёт look.z того же листа — в том же кадре
let hang = 1; const drape = q => { hang = q.state === 2 ? 0 : q.state === 1 ? 1 - smooth(q.age / 3) : 1; };
// плоское по очерку P ([x, y], против часовой) толщиной z0…z1
function cut(m, P, z0, z1, o) { const a = own(m, o); m.poly(P.map(([x, y]) => [x, y, z1]), a); m.poly([...P].reverse().map(([x, y]) => [x, y, z0]), own(m, o)); const b = own(m, o); P.forEach(([x0, y0], k) => { const [x1, y1] = P[(k + 1) % P.length]; m.quad([x0, y0, z1], [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], b); }); }
// своя плоскость для patch и stroke: лицом к +z на z0; s = −1 — изнанкой
const face = (z0, s = 1) => (x, y, up = 0.035) => [x, y, z0 + s * up];
// снег: светлая земля со своим слабым светом — тень на нём видна, контура нет; бок пятна темнее
const SNOW = q => ({ tone: 0.92, code: C.GROUND, emis: q.night ? 0.34 : 0.22 }), RIM = q => ({ tone: 0.8, code: C.GROUND, emis: q.night ? 0.2 : 0.03 });
const disc = (m, x, y, z, r, n, o) => m.poly(Array.from({ length: n }, (_, k) => [x + Math.sin(-k / n * TAU) * r, y + Math.cos(k / n * TAU) * r, z]), o);
// кольцо-черта на плоскости z
const hoop = (m, x, y, z, r, w, n, o) => { for (let k = 0; k < n; k++) { const A = k / n * TAU, B = (k + 1) / n * TAU, p = (a, q) => [x + Math.sin(a) * q, y + Math.cos(a) * q, z]; m.quad(p(A, r - w), p(B, r - w), p(B, r), p(A, r), o); } };
// то же лёжа: круг и кольцо на высоте y
const disc3 = (m, x, y, z, rx, rz, n, o) => m.poly(m.ring(n, y, rx, rz).map(p => [p[0] + x, p[1], p[2] + z]), o);
const hoop3 = (m, y, rx, rz, w, n, o) => { const A = m.ring(n, y, rx, rz), B = m.ring(n, y, rx - w, rz - w); for (let k = 0; k < n; k++) m.quad(A[k], A[(k + 1) % n], B[(k + 1) % n], B[k], o); };
// уголь: чёрный, и видно его рёбрами — у каждой грани свой номер
function coal(m, r, h, seed, n = 6) { const P = (j, k) => { const A = (k + 0.5 * j + 0.5 * roll(seed, k % n + j * 9)) / n * TAU, q = r * [0.86, 1, 0.55][j] * (0.84 + 0.3 * roll(seed + 3, k % n + j * 7)); return [Math.sin(A) * q, h * [-0.1, 0.46, 0.92][j] * (j ? 0.86 + 0.24 * roll(seed + 5, k % n + j) : 1), Math.cos(A) * q]; }; for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) m.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), own(m, T(0.05))); m.poly(Array.from({ length: n }, (_, k) => P(2, k)), own(m, T(0.05))); }
// земляной холмик: круг R, рост H, по земле
function mound(m, q, cx, cz, R, H, seed, o, n = 11, J = 4) {
  const a = own(m, o), G = [], P = (j, k) => { const i = (k % n + n) % n; return (G[j * n + i] ||= at0(j, i)); }, at0 = (j, i) => { const u = j / J, A = (i + 0.5 * (j % 2)) / n * TAU, r = j === J ? 0 : R * (1 - u) * (0.86 + 0.28 * roll(seed + j, i)), x = cx + Math.sin(A) * r, z = cz + Math.cos(A) * r; return [x, q.ground(x, z) - (j ? 0 : 0.4) + H * (1 - (1 - u) ** 2) * (j && j < J ? 0.88 + 0.24 * roll(seed + 7, i + j * 13) : 1), z]; };
  for (let j = 0; j < J; j++) for (let k = 0; k < n; k++) { const s = j % 2, A = P(j, k), B = P(j, k + 1); if (j === J - 1) m.tri(A, B, P(J, 0), a); else { const c = P(j + 1, k + s - (s ? 1 : 0)), d = P(j + 1, k + s); s ? (m.tri(A, d, c, a), m.tri(A, B, d, a)) : (m.tri(A, B, d, a), m.tri(A, d, P(j + 1, k - 1), a)); } }
}
// снежное пятно по земле: середина ровная, край — уступом в толщину снега; drift — черты наста [x, z, длина, поворот]
function snow(m, q, cx, cz, rx, rz, h, seed, up = null, drift = []) {
  const n = q.near ? 26 : 13, J = [1, 0.93, 0.7, 0.42, 0.18], id = m.id(), rim = own(m, RIM(q)), lay2 = { ...SNOW(q), id }, H = (x, z) => q.ground(x, z) + h + (up ? up(x, z) : 0), at0 = (j, k) => { const A = k / n * TAU, r = J[j] * (0.86 + (0.2 * roll(seed, k % n) + 0.09 * Math.sin(A * 3 + seed)) * (j < 2 ? 1 : 0.5)), x = cx + Math.sin(A) * rx * r, z = cz + Math.cos(A) * rz * r; return [x, j ? H(x, z) - (j === 1 ? 0.12 : 0) : q.ground(x, z) - 0.12, z]; };
  const G = J.map((_, j) => Array.from({ length: n }, (_, k) => at0(j, k))), P = (j, k) => G[j][k % n];
  for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) m.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), j ? lay2 : rim); m.poly(Array.from({ length: n }, (_, k) => P(4, k)), lay2);
  if (q.near) { const a = own(m, INK); for (const [x, z, l, t] of drift) { const L = [-1, -0.4, 0.3, 1].map(u => { const X = cx + x + u * l / 2 * Math.cos(t), Z = cz + z + u * l / 2 * Math.sin(t) + 0.16 * (1 - u * u); return [X, H(X, Z) + 0.05, Z]; }); for (let k = 0; k < 3; k++) { const w = [0.02, 0.07, 0.06, 0.02], A = L[k], B = L[k + 1]; m.quad([A[0], A[1], A[2] - w[k]], [B[0], B[1], B[2] - w[k + 1]], [B[0], B[1], B[2] + w[k + 1]], [A[0], A[1], A[2] + w[k]], a); } } }
}
// ── ГЛУБИНА, КОТОРОЙ НЕТ ── яму в земле не вырыть и лёд не просветить: то, что за плоскостью, рисуем на ней так, как его видит глаз
const clip = (A, B) => { let P = A; for (let k = 0; k < B.length && P.length; k++) { const a = B[k], b = B[(k + 1) % B.length], s = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = []; P.forEach((p, i) => { const r = P[(i + P.length - 1) % P.length], u = s(r), v = s(p); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); out.push([r[0] + (p[0] - r[0]) * t, r[1] + (p[1] - r[1]) * t]); } if (v >= 0) out.push(p); }); P = out; } return P; };

// ── l2 ── ящики от подъезда дома №7: дверцы настежь, закрыт один, и номера на нём нет. Письмо без адреса торчит из его щели — возвращать его больше некуда
const BW = 5.2, BH = 5.8, BY = 9, BX = -10.4, DOORS = [[2.35, 1.25, null, 1.75], [1.6, 2.6, 0, 1.15]];
const l2 = {
  r: 11, size: 9, eye: [2, 18.5, 0], hit: 'tin', soft: 1.2, before: 0.7, tag: { p: [10.1, 10.6, 0.1], yaw: 0.15 }, tagAsh: { p: [10.1, 10.6, 0.1], yaw: 0.15 }, feet: [[-8.6, -1.2, 2.3], [-4.3, -1.2, 2.3], [0, -1.2, 2.3], [4.3, -1.2, 2.3], [8.6, -1.2, 2.3]],
  build(m, q) {
    const rust = soot(RUST, q), dark = soot(T(0.1), q), leaf = soot(T(0.7), q, 0.45), clap = kick(q, 0, 0.3) + 0.4 * kick(q, 0.3, 0.5), out = hold(q, 0.08, 0.45, 2.6, 3.8);
    m.push().rotZ(0.022).rotX(-0.02);
    for (const x of [-7.6, 7.6]) { m.box(x - 0.4, -1.6, -1.9, x + 0.4, BY, -1.1, own(m, rust)); if (q.near) m.box(x - 1, q.ground(x, -1.5) + 0.02, -2.5, x + 1, q.ground(x, -1.5) + 0.3, -0.5, own(m, rust)); } m.tube([[-7.6, 3.2, -1.5], [7.6, 7.6, -1.5]], 0.2, 4, own(m, rust));
    m.box(BX - 0.25, BY - 0.25, -2.9, -BX + 0.25, BY + 2 * BH + 0.25, -0.02, { ...own(m, rust), skip: 'f' });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x0 = BX + i * BW, x1 = x0 + BW, y0 = BY + j * BH, y1 = y0 + BH, a = DOORS[j][i], w = BW - 0.5, h = BH - 2;
      m.quad([x0, y0, -2.6], [x1, y0, -2.6], [x1, y1, -2.6], [x0, y1, -2.6], own(m, T(0.03))); m.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, -2.6], [x0, y0, -2.6], own(m, soot(T(0.5), q))); if (q.near) { const s = own(m, dark); m.quad([x0 + 0.02, y0, 0], [x0 + 0.02, y0, -2.6], [x0 + 0.02, y1, -2.6], [x0 + 0.02, y1, 0], s); m.quad([x1 - 0.02, y0, 0], [x1 - 0.02, y0, -2.6], [x1 - 0.02, y1, -2.6], [x1 - 0.02, y1, 0], s); }
      // верхняя планка со щелью и козырьком
      m.box(x0 + 0.12, y1 - 1.55, -0.1, x1 - 0.12, y1 - 0.1, 0.1, own(m, leaf)); m.quad([x0 + 0.45, y1 - 1.1, 0.13], [x1 - 0.45, y1 - 1.1, 0.13], [x1 - 0.45, y1 - 0.62, 0.13], [x0 + 0.45, y1 - 0.62, 0.13], own(m, INK));
      const up = a === 0 ? 0.95 + 0.5 * clap : 0.12; m.push().move(0, y1 - 0.5, 0.14).rotX(-up); m.box(x0 + 0.4, -0.85, 0, x1 - 0.4, 0, 0.09, own(m, leaf)); m.pop();
      if (a === null) continue;
      m.push().move(x0 + 0.25, y0 + 0.2, 0.12).rotY(-a).rotZ(a > 2 ? -0.05 : a > 1 ? 0.03 : 0); m.box(0, 0, -0.1, w, h, 0.1, own(m, leaf));
      if (q.near) { for (const s of a === 0 ? [1] : [-1]) { const k = own(m, INK); for (const x of [1.3, 2.35, 3.4]) disc(m, x, 0.75, s * 0.14, 0.26, 6, k); if (a !== 0) patch(m, face(s * 0.1, s), 1.5, 2.2, 3.1, 3, own(m, PAPER)); }
        // закрытый: номера нет — две дырки от винтов и светлое место, где он был
        if (a === 0) { patch(m, face(0.1), 1.45, 2.1, 3.25, 3.05, own(m, soot(T(0.95), q, 0.7))); const k = own(m, INK); for (const x of [1.65, 3.05]) disc(m, x, 2.57, 0.16, 0.11, 5, k); } }
      m.pop();
    }
    const L = 0.5, h = 3.5, c = h / 2 - 1 + 0.95 * out, cx = BX + 2.5 * BW, ys = BY + 2 * BH - 0.85; page(m, q, pose(cx + 0.05, ys + c * Math.cos(L), 0.12 + c * Math.sin(L), 0, L, 0.045 - 0.03 * out), { w: 4.5, h, curl: 0.06, nx: 2, ny: 2 }, null, (m, on) => {
      // адреса нет: место для марки, строки «кому», «куда» и клетки индекса — всё пустое
      const a = own(m, INK); stroke(m, on, [[1.2, 0.5], [1.9, 0.5], [1.9, 1.4], [1.2, 1.4], [1.2, 0.5]], 0.07, a); if (!q.near) return; for (const y of [0, -0.45, -0.9]) stroke(m, on, [[-0.2, y], [1.95, y]], 0.05, a); for (let k = 0; k < 5; k++) stroke(m, on, [[-1.95 + k * 0.36, -1.45], [-1.7 + k * 0.36, -1.45], [-1.7 + k * 0.36, -1.02], [-1.95 + k * 0.36, -1.02], [-1.95 + k * 0.36, -1.45]], 0.04, a);
      const b = rear(on); stroke(m, b, [[-2.2, 1.7], [0, -0.1], [2.2, 1.7]], 0.07, a); }); m.pop();
  },
};

// ── l18 ── яма под фундамент, лопата в отвале, под кирпичом листок. Больше ничего
const PIT = [[-6, -9.5], [5.2, -9.5], [5.2, -2.2], [-6, -2.2]];
const l18 = {
  r: 9, size: 7, eye: [-1, 0.5, 0], hit: 'clay', soft: 1.6, lv: 0.04, before: 0.9, tag: q => low(q, -2.2, 4, 0), tagAsh: q => low(q, -2.2, 4, 0), feet: [[-3.4, -6, 3.4], [2.4, -6, 3.4], [9.6, -7.3, 4.2]],
  build(m, q) {
    let y0 = -9; for (const [x, z] of PIT) y0 = Math.max(y0, q.ground(x, z)); y0 += 0.35; const D = 11, ey = Math.max(q.ey, y0 + 5), see = (x, y, z) => { const t = (ey - y0) / (ey - y); return [q.ex + (x - q.ex) * t, q.ez + (z - q.ez) * t]; }, put = (A, up, o) => { const L = clip(A, PIT); if (L.length > 2) m.poly(L.map(([x, z]) => [x, y0 + up, z]), o); }, soil = { tone: 0.3, code: C.GROUND, emis: 0 };
    // кромка: рыли лопатой — край ровный, снаружи осыпь
    { const a = own(m, soil), n = 20, cx = -0.4, cz = -5.85, hx = 5.6, hz = 3.65, P = k => { const A = (k + 0.5) / n * TAU, s = Math.sin(A), c = Math.cos(A), t = Math.min(hx / Math.max(1e-6, Math.abs(s)), hz / Math.max(1e-6, Math.abs(c))), e = t + 1.5 + 1.3 * roll(18, k % n), x = cx + s * e, z = cz + c * e; return [[cx + s * t, y0, cz + c * t], [x, q.ground(x, z) - 0.12, z]]; }; for (let k = 0; k < n; k++) { const [a0, b0] = P(k), [a1, b1] = P((k + 1) % n); m.quad(a0, b0, b1, a1, a); } for (const [x, z] of PIT) { const [ux, uz] = [Math.sign(x + 0.4), Math.sign(z + 5.85)]; m.tri([x, y0, z], [x + ux * 0.1 - ux * 2, y0, z], [x + ux * 1.2, q.ground(x + ux, z + uz) - 0.05, z + uz * 1.2], a); m.tri([x, y0, z], [x, y0, z - uz * 2], [x + ux * 1.2, q.ground(x + ux, z + uz) - 0.05, z + uz * 1.2], a); } }
    m.poly(PIT.map(([x, z]) => [x, y0 + 0.02, z]), own(m, INK));
    PIT.forEach((a, k) => { const b = PIT[(k + 1) % 4], w = own(m, T(0.1)); put([a, b, see(b[0], y0 - D, b[1]), see(a[0], y0 - D, a[1])], 0.05, w); const c = own(m, PAPER); for (const [d, u0, u1] of [[1.7, 0, 0.62], [1.9, 0.7, 1], [4.1, 0.08, 0.5], [4.4, 0.56, 0.97], [7, 0.2, 0.8]]) { const p = u => [mix(a[0], b[0], u), mix(a[1], b[1], u)], [A, B] = [p(u0), p(u1)]; put([see(A[0], y0 - d, A[1]), see(B[0], y0 - d - 0.2, B[1]), see(B[0], y0 - d - 0.36, B[1]), see(A[0], y0 - d - 0.13, A[1])], 0.08, c); } });
    // земля осыпалась со стенки
    if (q.open >= 0) { const c = own(m, PAPER); for (let k = 0; k < 16; k++) { const t = (q.open - 0.06 - 0.5 * roll(3, k)) / 0.55; if (t < 0 || t > 1) continue; const x = 3.6 - 2.8 * roll(5, k) + 0.6 * t * (roll(6, k) - 0.5), y = y0 - D * t * t, z = -9.4 + 1.2 * t, s = 0.12 + 0.16 * roll(7, k), [X, Z] = see(x, y, z); put([[X - s, Z - s], [X + s, Z - s * 0.6], [X + s * 0.7, Z + s], [X - s, Z + s * 0.6]], 0.11, c); } }
    mound(m, q, 10.6, -7.6, 5.4, 3, 5, soil, 11, 3);
    // лопата: черенок у верха светлый — там держали
    m.push().move(10.2, q.ground(10.2, -6.6) + 2.4, -6.4).rotZ(-0.12).rotX(-0.1); cut(m, [[-1.5, 0.6], [-1.35, -1.6], [1.35, -1.6], [1.5, 0.6], [1.45, 0.75], [-1.45, 0.75]], -0.1, 0.1, soot(IRON, q)); m.taper(-0.34, -0.3, 0.34, 0.3, 0.3, -0.3, -0.3, 0.3, 0.3, 2.6, own(m, soot(IRON, q)));
    if (q.ash) m.taper(-0.26, -0.26, 0.26, 0.26, 2.5, -0.1, -0.12, 0.16, 0.14, 3.7, own(m, T(0.04))); else { m.box(-0.27, 2.5, -0.27, 0.27, 9.6, 0.27, own(m, OLD)); m.box(-0.28, 9.6, -0.28, 0.28, 14.4, 0.28, own(m, WHITE)); } m.pop();
    const p = lay(q, -4.6, 3, 0.16, 0.16, 2, 4.4, 6); page(m, q, p, { w: 4.4, h: 6, curl: 0.22 }, { ink: 'hand', size: 0.6, lead: 0.86, top: 0.5, left: -1.75, right: 1.8 });
    m.push(); at(m, p); m.move(-0.1, 2, 0.1).rotZ(0.2); const b = own(m, soot(T(0.42), q)); m.box(-2.4, -1.15, 0, 2.4, 1.15, 1.35, soot(T(0.42), q)); if (q.near) for (const x of [-1.2, 0.1, 1.3]) m.box(x, -0.4, 1.35, x + 0.3, 0.5, 1.37, b); m.pop();
  },
};

// ── l44 ── пять книг, перевязаны бечёвкой: нижняя — с кирпич, верхняя — с палец. Список торчит закладкой из толстой
const BOOKS = [[5.6, 7.8, 2.7, 0.14, 0, 0, 0, [3, 3, 2, 11, 10]], [5, 7.2, 1.45, 0.7, 0.05, 0.1, -0.1, [8, 4]], [5.2, 7.4, 1.3, 0.3, -0.04, 0, 0.1, [3, 8, 2, 3, 3, 2, 3, 5]], [4.4, 6.6, 0.62, 0.84, 0.09, 0.2, 0, [3, 7, 7]], [4.2, 6.4, 0.55, 0.12, -0.06, 0.15, 0.1, [10, 7]]], PILE = BOOKS.reduce((s, b) => s + b[2], 0), TURN = 0.62;
const slip = (x, z) => [x * Math.cos(TURN) + z * Math.sin(TURN), -x * Math.sin(TURN) + z * Math.cos(TURN)];
const l44 = {
  r: 7, eye: [0.5, 3, 0.5], hit: 'string', soft: 2.6, lv: 0.022, before: 0.7, tag: q => { const [sx, sz] = slope(q, 0, 0, 3); return { p: [0.3 - sx * PILE, PILE + 0.5, 0.55 - sz * PILE], yaw: 0, lies: true }; }, tagAsh: q => low(q, -2.8, 1.4), feet: [[0, 0, 3.8]],
  paper: { look: { w: 3.2, h: 8.6, curl: 0, nx: 2, ny: 7, z: (x, y) => hang * 1.42 * smooth((y + 0.6) / 2.6) + 0.05 * Math.sin(x * 2) }, words: { size: 0.44, lead: 0.64, top: 3.5, bottom: -3.9, left: -1.3, right: 1.3 }, held: q => { drape(q); const [x, z] = slip(0.5, 5.4 + 0.95 * hold(q, 0.1, 0.5, 2.6, 3.7)); return lay(q, x, z, TURN, 0.2, 3); }, ash: q => { const [sx, sz] = slope(q, 0, 0, 3), o = lay(q, 0, 0, TURN - 0.28, 0, 3); return { ...o, p: [0.3 - sx * PILE, q.ground(0, 0) + PILE + 0.22, 0.2 - sz * PILE] }; } },
  build(m, q) {
    q = after(q); m.push(); bed(m, q, 0, 0, 3).rotY(TURN); let y = 0;
    for (const [i, [w, l, h, tone, yaw, dx, dz, words]] of BOOKS.entries()) {
      m.push().move(dx, y, dz).rotY(yaw); const c = own(m, soot(T(tone), q)), t = 0.17; m.box(-w / 2, 0, -l / 2, w / 2, t, l / 2, soot(T(tone), q)); m.box(-w / 2, h - t, -l / 2, w / 2, h, l / 2, soot(T(tone), q)); m.box(-w / 2 - 0.14, 0, -l / 2, -w / 2 + 0.1, h, l / 2, c);
      m.box(-w / 2 + 0.1, t, -l / 2 + 0.22, w / 2 - 0.24, h - t, l / 2 - 0.22, own(m, PAPER));
      if (q.near) { const a = own(m, INK), N = Math.max(1, Math.round(h * 2.2)); for (let k = 1; k <= N; k++) { const Y = t + (h - 2 * t) * k / (N + 1); m.quad([-w / 2 + 0.12, Y - 0.03, l / 2 - 0.2], [w / 2 - 0.3 - 0.8 * roll(i, k), Y - 0.03, l / 2 - 0.2], [w / 2 - 0.3 - 0.8 * roll(i, k), Y + 0.03, l / 2 - 0.2], [-w / 2 + 0.12, Y + 0.03, l / 2 - 0.2], a); }
        // название на корешке: слова — своей длины
        const pen = own(m, tone < 0.5 ? PAPER : INK), all = words.reduce((s, n) => s + n + 1, -1), k = Math.min(0.3, (l - 1.2) / all), H = Math.min(0.42, h * 0.3); let z = -l / 2 + 0.6; for (const n of words) { m.quad([-w / 2 - 0.17, h / 2 - H / 2, z], [-w / 2 - 0.17, h / 2 - H / 2, z + n * k], [-w / 2 - 0.17, h / 2 + H / 2, z + n * k], [-w / 2 - 0.17, h / 2 + H / 2, z], pen); z += (n + 1) * k; } }
      m.pop(); y += h;
    }
    if (q.ash) { m.pop(); return; }
    // бечёвка: крестом, вязана на верхней — бантом
    const s = own(m, WHITE), Y = PILE + 0.08; m.tube([[-2.86, 0, 0.4], [-2.95, 2.7, 0.35], [-2.6, Y - 0.5, 0.2], [-2, Y, 0.15], [2.2, Y, 0], [2.6, Y - 0.6, 0.1], [2.9, 2.6, 0.3], [2.9, 0, 0.4]], 0.11, 3, s); m.tube([[0.1, 0, 4], [0.15, 2.8, 4], [0.3, Y - 0.5, 3.5], [0.3, Y, 3.1], [0, Y, -3.1], [0, Y - 0.6, -3.4], [0, 0, -4]], 0.11, 3, s);
    if (q.near) { for (const k of [-1, 1]) { m.tube([[0.1, Y + 0.05, 0.1], [0.1 + k * 0.9, Y + 0.5, 0.7], [0.1 + k * 1.5, Y + 0.25, 1.1], [0.1 + k * 1, Y + 0.1, 0.45], [0.1, Y + 0.08, 0.1]], 0.09, 3, s); m.tube([[0.1, Y + 0.05, 0.1], [0.1 + k * 0.5, Y + 0.12, -0.8], [0.1 + k * 1.2, Y + 0.04, -1.5]], 0.09, 3, s); } m.box(-0.12, Y - 0.05, -0.14, 0.36, Y + 0.28, 0.34, own(m, WHITE)); }
    m.pop();
  },
};

// ── l47 ── бирка из роддома: клеёнка на бинтике, привязана к колышку у тропы от дома. Первая записка на пути. На обороте — та же строка
const l47 = {
  r: 6, eye: q => (q.ash ? [-0.6, 1, 2.4] : [0, 7, 0]), hit: 'string', soft: 2.4, lv: 0.02, before: 0.7, tag: { p: [-0.95, 10.4, 0.7], yaw: -0.35, string: 0.7 }, feet: [[0, 0, 1]], tagAsh: q => low(q, 2.6, 3),
  paper: { look: { w: 5.6, h: 3.5, curl: 0.2, nx: 4 }, words: { ink: 'hand', size: 0.52, lead: 0.74, top: 0.55, left: -2.2, right: 2.3 }, held: q => { const f = q.open < 0 ? 0 : Math.PI * 2 * Math.min(1, q.open / 1.3) ** 0.7; return pose(0.55 + sway(q, 0.15, 1, 1), 5.5, 1.15 + sway(q, 0.2, 1, 1), f + sway(q, 0.35, 0.8), sway(q, 0.1, 1.3)); }, ash: q => lay(q, -0.6, 2.4, 0.3, 0.16, 2, 5.6, 3.5),
    draw(m, on, q) { const b = rear(on), a = own(m, INK); for (const f of [on, b]) { stroke(m, f, [[-2.5, -1.45], [2.5, -1.45], [2.5, 1.05], [-2.5, 1.05], [-2.5, -1.45]], 0.07, a); hoop(m, 0, 1.38, on(0, 1.38)[2] + (f === on ? 0.05 : -0.05), 0.24, 0.13, 7, a); } if (q.near) write(m, b, { text: q.text, near: true, seed: q.seed, ink: 'hand', size: 0.52, lead: 0.74, top: 0.55, left: -2.2, right: 2.3 }); } },
  build(m, q) {
    q = after(q); const g = own(m, WHITE);
    if (q.ash) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 1.4, 4); m.pop(); const y = (x, z) => q.ground(x, z) + 0.2; m.leaf([[-0.4, y(-0.4, 1), 1], [-1.6, y(-1.6, 0.6) + 0.2, 0.6], [-3, y(-3, 1.4), 1.4], [-3.8, y(-3.8, 0.7) + 0.15, 0.7], [-5, y(-5, 1.2), 1.2]], 0.32, [0, 0.3, 1], [0, 1, 0], { ...g, fold: 0, thin: true }); return; }
    m.push().rotZ(0.05); peg(m, 13, 0.62);
    // бинт: два витка, узел сбоку, концы распушились; от узла — петля в дырку бирки
    for (const [y, a] of [[10.6, 0.09], [11.1, -0.07]]) { m.push().move(0, y, 0).rotZ(a); m.box(-0.72, 0, -0.72, 0.72, 0.55, 0.72, own(m, WHITE)); m.pop(); }
    m.box(0.45, 10.5, 0.55, 1.05, 11.25, 1.1, own(m, WHITE)); m.pop();
    const p = l47.paper.held(q), h = spot(p, 0, 1.38, 0.1), k = [0.72, 10.6, 1.15]; for (const s of [-1, 1]) m.leaf([k, [mix(k[0], h[0], 0.4) + s * 0.4, (k[1] + h[1]) / 2, k[2] + 0.12], [h[0] + s * 0.06, h[1], h[2] + s * 0.05]], u => 0.2 - 0.06 * u, [1, 0, 0.2], [0, 0, 1], { ...g, fold: 0.1, thin: true });
    const w = sway(q, 0.5, 1.4, 2); for (const [x, y, z] of [[1.7, 8.9, 1.2], [2.3, 9.7, 0.9]]) m.leaf([[0.7, 10.8, 0.9], [mix(0.7, x, 0.6), y + 1.1, z], [x + w * 0.4, y, z + w * 0.3]], u => 0.17 + 0.12 * u, [0.6, 0, 1], [1, 0, 0.6], { ...g, fold: 0.1, thin: true });
  },
};

// ── l61 ── журнал наблюдений на колу у тёмной равнины. Три записи — одна и та же, слово в слово; напротив двух стоят галочки. Карандаш на верёвочке, третью ставит он
const DESK = pose(0, 12.2, 0.7, 0, -0.98), TICK = (y, k = 1) => { const P = [[-0.95, y], [-0.68, y - 0.42], [0.02, y + 0.55]], n = Math.max(0, Math.min(1, k)) * 2; return n >= 2 ? P : n > 1 ? [P[0], P[1], [mix(P[1][0], P[2][0], n - 1), mix(P[1][1], P[2][1], n - 1)]] : [P[0], [mix(P[0][0], P[1][0], n), mix(P[0][1], P[1][1], n)]]; };
const gutter = (x, y) => 0.42 * Math.sin(Math.min(1, Math.abs(x) / 2) * Math.PI / 2) - 0.018 * x * x + 0.012 * y;
const l61 = {
  r: 7, size: 6, eye: q => (q.ash ? [-1.3, 1.5, 2.4] : [0, 11, 1.4]), hit: 'shell', soft: 2.6, lv: 0.014, before: 0.9, tag: { p: [-4.7, 10.1, 4.35], yaw: -0.1, string: 0.8 }, tagAsh: q => low(q, -6.1, 2.6, -0.9), feet: [[0, 0, 1.6]],   // справа после огня наползает чёрный песок равнины: журнал, бирка и грифель — левее
  paper: { look: { w: 9.4, h: 6.2, curl: 0, nx: 8, ny: 2, z: gutter }, words: { ink: 'hand', size: 0.5, lead: 0.78, top: 1.7, left: 0.95, right: 4.1 }, held: () => ({ ...DESK, p: spot(DESK, 0, 0, 0.12) }), ash: q => lay(q, -1.3, 2.4, 0.22, 0.22, 2, 9.4, 6.2),
    draw(m, on, q) {
      const a = own(m, INK); stroke(m, on, [[-3.75, 2.85], [-3.75, -2.85]], 0.06, a);
      // три записи одной рукой и одними словами
      for (let k = 0; k < 3; k++) { const y = 1.65 - k * 1.6; patch(m, on, -4.35, y - 0.16, -4.05, y + 0.16, a); write(m, on, { text: 'показания совпали', near: q.near, ink: 'hand', size: 0.46, lead: 0.72, top: y, left: -3.5, right: -1.3, seed: 61, id: a.id }); }
      for (const k of [0, 1]) stroke(m, on, TICK(1.55 - k * 1.6), 0.13, a); if (q.near && q.open > 0.62) q.mem.tick = true; const done = q.got || q.ash || (q.near && q.mem.tick) ? 1 : q.open < 0 ? 0 : smooth((q.open - 0.28) / 0.34); if (done > 0) stroke(m, on, TICK(1.55 - 3.2, done), 0.13, a); } },
  build(m, q) {
    q = after(q); const body = T(0.74), lead = own(m, T(0.03));
    if (q.ash) { m.push().move(0, q.ground(0, -1.4), -1.4); cinders(m, 2, 6); m.pop(); const y = (x, z) => q.ground(x, z) + 0.14; m.tube([[-1.6, y(-1.6, 7), 7], [0.6, y(0.6, 6.3), 6.3]], 0.1, 3, lead); return; }
    m.push().rotZ(-0.035); peg(m, 11.6, 0.75); m.pop(); m.push(); at(m, DESK); m.box(-5.5, -3.8, -0.85, 5.5, 3.7, -0.4, own(m, WOOD)); m.box(-5.5, -4.1, -0.85, 5.5, -3.7, 0.25, own(m, WOOD)); m.box(-4.95, -3.35, -0.4, 4.95, 3.35, -0.2, own(m, T(0.1))); m.box(-4.75, -3.15, -0.2, 4.75, 3.12, 0.02, own(m, PAPER)); m.pop();
    // карандаш: висит на верёвочке; взялись — поднялся, черкнул, повис
    const nail = spot(DESK, 4.6, -4.1, 0), J = l61.paper.held(q), w = sway(q, 0.35, 1.2, 1), end = [nail[0] + 0.1 + w, nail[1] - 2.2, nail[2] + 0.25 + w * 0.4], tip = [end[0] + w * 0.5, end[1] - 3.2, end[2] + w * 0.3], u = q.open < 0 ? 0 : smooth(q.open / 0.26) * (1 - smooth((q.open - 0.66) / 0.5)), P = TICK(1.55 - 3.2, q.open < 0 ? 0 : (q.open - 0.28) / 0.34).at(-1), A = spot(J, P[0], P[1], gutter(...P) + 0.05), B = [A[0] + 1.7, A[1] + 1.9, A[2] + 1.9], lift = 1.4 * Math.sin(Math.PI * Math.min(1, u)) * (u < 1 ? 1 : 0), a = tip.map((v, i) => mix(v, A[i], u) + (i === 1 ? lift : i === 2 ? lift : 0)), b = end.map((v, i) => mix(v, B[i], u) + (i === 1 ? lift : i === 2 ? lift : 0)), at2 = k => a.map((v, i) => mix(v, b[i], k));
    m.tube([at2(0.22), b], 0.2, 6, { ...own(m, body), cap: true }); m.tube([a, at2(0.22)], k => 0.03 + 0.17 * k, 6, own(m, PAPER)); m.tube([a, at2(0.08)], k => 0.04 + 0.06 * k, 4, lead); rope(m, nail, b, 0.25 + 0.5 * u, 0.055, WHITE, q.near ? 6 : 2);
  },
};

// ── l70 ── невысокая гора мусора, на ней запрет без слов: перечёркнутая лопата. Настоящая — на цепи с замком. Диск — там: иногда слышно
const JUNK = [[-9.4, 1.2, 0.5], [8.6, 4.2, -0.5], [-3.4, 6, 0.25], [8.4, -1.6, 1.2], [1.6, 2.2, 0.4], [3.6, -2.4, 1.8], [-5.6, -2.8, 2.6]];
const l70 = {
  r: 13, size: 9, eye: q => (q.ash ? [1, 2.5, 9] : [1, 9, 6]), reach: 64, hit: 'latch', soft: 2, lv: 0.022, before: 0.9, tag: { p: [-7.7, 9.2, 5.3], yaw: 0.1 }, tagAsh: { p: [-7.7, 9.2, 5.3], yaw: 0.1 }, feet: [[0, -1, 9.5], [-7.7, 4.8, 1.2], [3.6, 9.2, 1.5]],
  loop: { every: 9, body: 'latch', soft: 2.6, lv: 0.006, R: 58, rate: 1.6 },
  paper: { look: { w: 4.4, h: 6, curl: 0.3, nx: 4, ny: 4 }, words: { size: 0.44, lead: 0.62, top: 1.9 }, held: q => pose(3.3, 10.1 + q.ground(3.6, 9.2), 9.75, 0.05, 0.05 + sway(q, 0.05, 1.3), -0.05), ash: q => lay(q, 1.8, 11.6, 0.35, 0.16, 2, 4.4, 6), draw(m, on) { const a = own(m, IRON); patch(m, on, -0.16, 2.3, 0.16, 2.62, a, 0.1); } },
  build(m, q) {
    q = after(q); const g = (x, z) => q.ground(x, z), jolt = q.open < 0 ? 0 : kick(q, 0, 0.12) + 0.5 * kick(q, 0.2, 0.3), H = (x, z) => 6.6 * Math.max(0, 1 - (x * x + (z + 1) ** 2) / 156);
    mound(m, q, 0, -1, 12.6, 6.8, 9, { tone: q.ash ? 0.14 : 0.36, code: C.GROUND, emis: 0 }, q.near ? 15 : 11, 4);
    // что торчит: покрышка, коробка, телевизор, труба, банка, ножка стула, канистра
    JUNK.forEach(([x, z, yaw], i) => { const y = g(x, z) + H(x, z); m.push().move(x, y, z).rotY(yaw);
      if (i === 0) { m.rotX(1.1).rotZ(0.3); if (!q.ash) m.lathe([[1.7, -0.6], [2.9, -0.8], [3.2, 0], [2.9, 0.8], [1.7, 0.6]], 12, { ...own(m, T(0.06)), smooth: true }); else m.lathe([[2.2, 0], [2.4, 0.1]], 12, own(m, T(0.2))); }
      if (i === 1 && !q.ash) { m.rotZ(0.32).rotX(0.2); m.box(-1.9, -1.2, -1.4, 1.9, 1.6, 1.4, own(m, T(0.6))); m.quad([-1.9, 1.6, 1.4], [1.9, 1.6, 1.4], [2.3, 2.6, 2.3], [-1.5, 2.6, 2.3], own(m, T(0.6))); }
      if (i === 2) { m.rotZ(-0.35).rotX(-0.25 + 0.05 * jolt); m.box(-2.2, -1.6, -1.6, 2.2, 1.9, 1.3, own(m, soot(T(0.3), q))); m.quad([-1.7, -1.1, 1.34], [1, -1.1, 1.34], [1, 1.4, 1.34], [-1.7, 1.4, 1.34], own(m, T(0.04))); if (q.near) { const k = own(m, soot(TIN, q)); for (const Y of [0.9, 0]) disc(m, 1.6, Y, 1.34, 0.28, 6, k); } }
      if (i === 3) m.tube([[-0.5, -1.5, 0], [0.6, 2.4, 0.4], [1.9, 3.5, 0.6]], 0.55, 6, own(m, soot(RUST, q)));
      if (i === 4) { m.move(0, 0.6 * jolt, 0).rotZ(1.2 + 0.25 * jolt); m.lathe([[0.95, -1.2], [0.95, 1.2]], 9, { ...own(m, soot(TIN, q)), cap: 'ud' }); }
      if (i === 5 && !q.ash) { m.rotZ(0.4); m.box(-0.25, -1, -0.25, 0.25, 4, 0.25, own(m, WOOD)); m.box(-0.25, 2.2, -0.2, 2.4, 2.6, 0.2, own(m, WOOD)); }
      if (i === 6) m.box(-1.4, -1, -0.8, 1.4, 2.4, 0.8, own(m, soot(T(0.5), q))); m.pop(); });
    if (q.open >= 0 && q.near) { const c = own(m, WHITE); for (let k = 0; k < 9; k++) { const t = (q.open - 0.05 * k) / 0.8; if (t < 0 || t > 1) continue; const x = -2.6 + 5.2 * roll(70, k), z = 1.4 + (4.6 + 3 * roll(71, k)) * t * (0.4 + 0.6 * t), r = 0.14 + 0.14 * roll(72, k); m.push().move(x, g(x, z) + H(x, z) + 0.25 + 0.5 * Math.abs(Math.sin(t * 9 + k)) * (1 - t), z).rotX(t * 9); m.box(-r, -r, -r, r, r, r, c); m.pop(); } }
    // запрет: столбик железный, круг белый
    const sx = -7.7, sz = 4.8, sy = g(sx, sz); m.push().move(sx, sy, sz).rotZ(0.045); m.box(-0.3, -1.4, -0.3, 0.3, 17.6, 0.3, own(m, soot(T(0.5), q))); m.move(0, 14.4, 0.34).rotY(0.08); const K = own(m, INK); disc(m, 0, 0, 0, 3.4, 18, own(m, PAPER)); disc(m, 0, 0, -0.06, 3.4, 18, own(m, soot(IRON, q))); hoop(m, 0, 0, 0.04, 3.25, 0.55, 18, K); m.push().rotZ(-0.62); m.box(-0.17, -0.6, 0.03, 0.17, 2.2, 0.05, K); m.box(-0.55, 2.1, 0.03, 0.55, 2.35, 0.05, K); m.poly([[-0.75, -0.5, 0.05], [-0.7, -1.7, 0.05], [0, -2.2, 0.05], [0.7, -1.7, 0.05], [0.75, -0.5, 0.05]], K); m.pop(); m.push().rotZ(0.78); m.box(-0.42, -2.85, 0.06, 0.42, 2.85, 0.07, own(m, PAPER)); m.box(-0.26, -2.85, 0.08, 0.26, 2.85, 0.1, K); m.pop(); m.pop();
    // лопата на цепи
    const px = 3.6, pz = 9.2, py = g(px, pz); m.push().move(px, py, pz).rotZ(-0.05).rotX(-0.06); cut(m, [[-1.5, 2.3], [-1.35, -1.2], [1.35, -1.2], [1.5, 2.3]], -0.1, 0.1, soot(IRON, q)); m.taper(-0.34, -0.3, 0.34, 0.3, 1.9, -0.3, -0.3, 0.3, 0.3, 4.4, own(m, soot(IRON, q))); if (q.ash) m.taper(-0.26, -0.26, 0.26, 0.26, 4.3, -0.1, -0.12, 0.16, 0.14, 5.3, own(m, T(0.04))); else m.box(-0.27, 4.3, -0.27, 0.27, 15.6, 0.27, own(m, WOOD)); m.pop();
    const a = [sx + 0.2, sy + 4.6, sz + 0.3], b = [px, py + (q.ash ? 3.4 : 4.9), pz + 0.1], sag = 1.15 + 0.12 * jolt; if (!q.near) rope(m, a, b, sag, 0.14, soot(TIN, q), 6); else { const c = [own(m, soot(TIN, q)), own(m, soot(T(0.4), q))], n = 19; for (let k = 0; k < n; k++) { const f = u => [mix(a[0], b[0], u), Math.max(g(mix(a[0], b[0], u), mix(a[2], b[2], u)) + H(mix(a[0], b[0], u), mix(a[2], b[2], u)) * 1.06 + 0.3, mix(a[1], b[1], u) - 4 * sag * u * (1 - u)), mix(a[2], b[2], u)], A = f((k + 0.02) / n), B = f((k + 0.98) / n), d = Math.hypot(B[0] - A[0], B[2] - A[2]); m.push().move(...A).rotY(-Math.atan2(B[2] - A[2], B[0] - A[0])).rotZ(Math.atan2(B[1] - A[1], d)).rotX(k % 2 ? 1.57 : 0); const l = Math.hypot(d, B[1] - A[1]); m.box(-0.08, -0.2, -0.06, l + 0.08, 0.2, 0.06, c[k % 2]); m.pop(); } }
    m.push().move(b[0], b[1], b[2] + 0.35); m.tube([[-0.42, -0.5, 0], [-0.42, 0.3, 0], [0, 0.62, 0], [0.42, 0.3, 0], [0.42, -0.5, 0]], 0.12, 4, own(m, soot(TIN, q))); m.box(-0.75, -1.8, -0.3, 0.75, -0.45, 0.3, own(m, soot(T(0.24), q))); m.box(-0.12, -1.35, 0.3, 0.12, -0.9, 0.33, own(m, PAPER)); m.pop();
  },
};

// ── l78 ── скамья повёрнута к поезду. Два чемодана, большой и маленький; в ремне листок. Стоят сорок семь лет
function trunk(m, q, w, h, d, tone, o = {}) {
  const c = soot(T(tone), q), t = soot(TIN, q), s = own(m, soot(T(0.12), q)); m.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, c); m.box(-w / 2 - 0.05, 0, -0.06, w / 2 + 0.05, h + 0.05, 0.06, s);
  if (q.near) { const k = own(m, t); for (const x of [-1, 1]) for (const y of [0, 1]) { const X = x * w / 2, Y = y * h; m.poly([[X, Y, d / 2 + 0.05], [X - x * 1, Y, d / 2 + 0.05], [X, Y + (y ? -1 : 1), d / 2 + 0.05]], k); } }
  for (const x of o.belts || []) { m.box(x - 0.32, -0.04, -d / 2 - 0.08, x + 0.32, h + 0.08, d / 2 + 0.08, s); if (q.near) { m.box(x - 0.5, h * 0.66, d / 2 + 0.08, x + 0.5, h * 0.66 + 0.75, d / 2 + 0.2, own(m, t)); m.box(x - 0.24, h * 0.66 + 0.2, d / 2 + 0.2, x + 0.24, h * 0.66 + 0.55, d / 2 + 0.22, s); } }
  if (q.near) for (const x of [-w * 0.3, w * 0.3]) m.box(x - 0.35, h - 0.12, d / 2 - 0.05, x + 0.35, h + 0.1, d / 2 + 0.14, own(m, t));
  m.tube([[-w * 0.13, h, 0], [-w * 0.11, h + 0.75, 0], [w * 0.11, h + 0.75, 0], [w * 0.13, h, 0]], 0.17, 4, own(m, soot(T(0.3), q)));
}
const l78 = {
  r: 12, size: 9, eye: q => (q.ash ? [2, 3.4, 0] : [2, 8.4, 0]), hit: 'string', soft: 2.8, lv: 0.012, before: 0.8, tag: { p: [7.18, 7.22, 2.35], yaw: 0.1, string: 0.8 }, tagAsh: q => low(q, 10.2, 2.8), feet: [[-9, 0, 3], [-4.5, 0, 3], [0, 0, 3], [4.5, 0, 3], [9, 0, 3]],
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 8); const S = 6.6, iron = soot(IRON, q), seat = q.ash ? 0.1 : S + 0.25;
    for (const x of [-9.8, 9.8]) { const a = own(m, iron); m.tube([[x, -1, 3], [x, 2.6, 2.4], [x, S - 0.2, 2.9]], 0.3, 4, a); m.tube([[x, -1, -3.4], [x, 3, -2.4], [x, S, -2.3], [x, 10, -3], [x, 13.2, -3.9]], 0.3, 4, a); m.tube([[x, S - 0.1, 3], [x, S - 0.1, -2.4]], 0.28, 4, a); m.tube([[x, S, 2.8], [x, 9.2, 2.8], [x, 9.8, 1.8], [x, 9.7, -2.8]], 0.24, 4, a); }
    if (!q.ash) { const b = soot(T(0.4), q); for (const z of [2.5, 1.1, -0.3, -1.7]) { m.box(-11, S, z - 0.58, 11, S + 0.3, z + 0.58, own(m, b)); if (q.near && z > -1) m.box(-10.2, S + 0.3, z - 0.55, -6.6, S + 0.32, z + 0.55, own(m, WHITE)); } for (const [y, z] of [[8.6, -2.5], [10.3, -2.9], [12, -3.4]]) { m.push().move(0, y, z).rotX(-0.22); m.box(-11, -0.6, 0, 11, 0.6, 0.28, own(m, b)); m.pop(); } } else { m.push().move(-5, 0, 1); cinders(m, 3.4, 8); m.pop(); m.push().move(6, 0, -2); cinders(m, 3.4, 3); m.pop(); }
    m.push().move(4.6, seat, 0.3).rotY(-0.05).rotX(q.ash ? -0.04 : 0); trunk(m, q, 9.8, 7, 2.9, 0.46, { belts: [-2.7, 2.7] });
    // листок заложен за ремень: сложен вдвое, верх торчит
    page(m, q, pose(2.4, 4.6, 1.52, 0, -0.03, -0.2), { w: 3.6, h: 5.2, curl: 0.12 }, { size: 0.42, lead: 0.62, top: 1.95 }); { const s = own(m, soot(T(0.12), q)); m.box(2.38, 0, 1.53, 3.02, 6.6, 1.74, s); m.box(2.2, 4.62, 1.72, 3.2, 5.37, 1.86, own(m, soot(TIN, q))); m.box(2.46, 4.82, 1.86, 2.94, 5.17, 1.88, s); }
    // своя бирка на ручке: качнулась только она
    { const a = 0.75 * kick(q, 0, 0.6) - 0.4 * kick(q, 0.6, 1.1) + 0.2 * kick(q, 1.1, 1.6) + sway(q, 0.16, 1.1); m.push().move(-0.9, 7.6, 0.2).rotZ(a); m.tube([[0, 0, 0], [0, -0.8, 1.35]], 0.05, 3, own(m, WHITE)); m.move(0, -0.8, 1.6); m.box(-0.6, -2, -0.05, 0.6, 0, 0.05, own(m, soot(T(0.86), q))); if (q.near) { const k = own(m, INK); for (const y of [-0.7, -1.1, -1.5]) m.box(-0.38, y, 0.05, y < -1.2 ? 0.1 : 0.38, y + 0.1, 0.07, k); } m.pop(); }
    m.pop(); m.push().move(-3.6, seat, 0.75).rotY(0.16); trunk(m, q, 4.7, 3.7, 1.9, 0.62, { belts: [] }); m.pop(); m.pop();
  },
};

// ── l89 ── три тома, слипшиеся от воды: корешками к подошедшему. Разбухли у обреза, крышки повело волной, угол обуглен, у верхнего крышка отстала. Лист между страницами. Огонь здесь уже был
// w — ширина крышки, l — длина корешка, h — толщина у корешка, fat — на сколько разбух обрез; yaw, dx, dz — как лежит на нижнем
const TOMES = [{ w: 7.4, l: 10.2, h: 2.2, fat: 0.55, tone: 0.13, yaw: 0, dx: 0, dz: 0 }, { w: 6.7, l: 9.2, h: 1.7, fat: 0.5, tone: 0.24, yaw: 0.1, dx: 0.25, dz: 0.25 }, { w: 7, l: 9.7, h: 2, fat: 0.7, tone: 0.16, yaw: -0.08, dx: -0.1, dz: -0.2 }];
// крышка: картон толщиной t, от корешка (x = 0) к обрезу; низ — Y(x, z). Угол у обреза выгорел
function lidOf(m, q, w, l, t, Y, tone, seed) {
  const nx = q.near ? 3 : 2, nz = q.near ? 6 : 3, P = (i, j, up) => { const u = i / nx, v = j / nz, b = (u * v) ** 5, x = w * u - b * (1.2 + 1.5 * roll(seed, j)), z = l * (v - 0.5) - b * (1.2 + 1.5 * roll(seed + 4, i)); return [x, Y(x, z) + up, z]; }, c = own(m, T(tone)), d = own(m, T(tone)), k = { ...INK, id: c.id }, hot = (i, j) => (i + 0.5) / nx * (j + 0.5) / nz > 0.6;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { m.quad(P(i, j + 1, t), P(i + 1, j + 1, t), P(i + 1, j, t), P(i, j, t), hot(i, j) ? k : c); m.quad(P(i, j, 0), P(i + 1, j, 0), P(i + 1, j + 1, 0), P(i, j + 1, 0), d); }
  const e = own(m, T(tone)), f = own(m, T(tone)), g = own(m, T(tone)); for (let i = 0; i < nx; i++) { m.quad(P(i, nz, 0), P(i + 1, nz, 0), P(i + 1, nz, t), P(i, nz, t), e); m.quad(P(i + 1, 0, 0), P(i, 0, 0), P(i, 0, t), P(i + 1, 0, t), f); } for (let j = 0; j < nz; j++) m.quad(P(nx, j + 1, 0), P(nx, j, 0), P(nx, j, t), P(nx, j + 1, t), g);
}
// том: лежит на нижней крышке, корешок — у x = 0, выпуклый; up — насколько отстала верхняя крышка, breath — страницы расходятся
function tome(m, q, { w, l, h, fat, tone }, i, up, breath) {
  const t = 0.4, near = q.near, s = Math.atan(fat / w) + (up ? 0.1 + 0.05 * breath : 0), wave = (x, z) => x / w * (0.26 * Math.sin(z * 0.8 + i * 1.9) + 0.12 * Math.sin(z * 1.9 + i)); lidOf(m, q, w, l, t, (x, z) => wave(x, z) * 0.5, tone, 20 + i);
  // блок: белый, слоями; у сгоревшего угла — чёрный
  const X = w - 0.45, Z = l / 2 - 0.4, top = x => h - t + x * Math.tan(s), L = [[0.05, Z], [X - 1.7, Z], [X - 0.6, Z - 0.6], [X, Z - 1.9], [X, -Z], [0.05, -Z]], pap = own(m, PAPER), dark = own(m, INK); m.poly(L.map(([x, z]) => [x, top(x), z]), pap);
  for (let k = 0; k < 5; k++) { const [[x0, z0], [x1, z1]] = [L[k], L[k + 1]], burnt = k === 1 || k === 2; m.quad([x0, t, z0], [x1, t, z1], [x1, top(x1), z1], [x0, top(x0), z0], burnt ? dark : pap); if (burnt || (!near && k !== 0)) continue;
    const d = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / -d * 0.04, nz = (x1 - x0) / d * 0.04, K = near ? Math.round(h * 2.2) : 1, n = near ? 7 : 2, at2 = (u, r, e) => { const x = mix(x0, x1, u), y = mix(t, top(x), r) + (0.03 + 0.1 * x / w) * Math.sin(u * 13 + i * 2 + r * 1.5) * Math.min(1, 4 * r * (1 - r)) + e; return [x + nx, y, mix(z0, z1, u) + nz]; }; for (let j = 1; j <= K; j++) for (let g = 0; g < n; g++) if (!near || roll(j * 7 + k, g + i) > 0.12) m.quad(at2(g / n, j / (K + 1), -0.035), at2((g + 1) / n, j / (K + 1), -0.035), at2((g + 1) / n, j / (K + 1), 0.035), at2(g / n, j / (K + 1), 0.035), dark); }
  // копоть ушла по страницам языками
  if (near) for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 1) / 5, y = (x, r) => mix(t, top(x), r), xe = X - 1.7, ze = Z - 1.9, u = 0.3 + 1.7 * roll(i + 41, k), v = 0.3 + 1.7 * roll(i + 47, k), r = mix(a, b, 0.3 + 0.4 * roll(k, i)); m.tri([xe, y(xe, a), Z + 0.05], [xe, y(xe, b), Z + 0.05], [xe - u, y(xe - u, r), Z + 0.05], dark); m.tri([X + 0.05, y(X, a), ze], [X + 0.05, y(X, r), ze - v], [X + 0.05, y(X, b), ze], dark); }
  // корешок: выпуклый, четыре бинта, наклейка
  const n = near ? 5 : 2, S = (k, z, d = 0) => [-(0.72 + d) * Math.sin(Math.PI * k / n) ** 0.8 - d * 0.4, h * k / n, z], back = own(m, T(tone)), rib = own(m, T(0.5)); for (let k = 0; k < n; k++) { m.quad(S(k, -l / 2), S(k, l / 2), S(k + 1, l / 2), S(k + 1, -l / 2), back); if (near) for (const z of [-0.36, -0.14, 0.14, 0.36]) m.quad(S(k, z * l - 0.13, 0.1), S(k, z * l + 0.13, 0.1), S(k + 1, z * l + 0.13, 0.1), S(k + 1, z * l - 0.13, 0.1), rib); }
  for (const e of [-1, 1]) { const C = Array.from({ length: n + 1 }, (_, k) => S(e > 0 ? n - k : k, e * l / 2)); m.poly(C, back); } { const y = near ? [1, 4] : [0, 2], lab = own(m, PAPER), Zl = 0.115 * l; for (let k = y[0]; k < y[1]; k++) m.quad(S(k, -Zl, 0.08), S(k, Zl, 0.08), S(k + 1, Zl, 0.08), S(k + 1, -Zl, 0.08), lab); if (near) for (const [f, r] of [[0.6, 0.8], [0.4, 0.45]]) m.quad([-0.9, h * f - 0.07, -Zl * r], [-0.9, h * f - 0.07, Zl * r], [-0.88, h * f + 0.07, Zl * r], [-0.88, h * f + 0.07, -Zl * r], dark); }
  m.move(0, h - t, 0).rotZ(up ? s + up : s); lidOf(m, q, w, l, t, wave, tone, 30 + i);
  if (i === 2) { const on = (x, y, e = 0.05) => [x, wave(x, -y) + t + 0.09 + e, -y], lab = own(m, PAPER), dark2 = own(m, INK); patch(m, on, 1.9, 0.9, 4.7, 2.7, lab, 0); if (near) for (const [y, a, b] of [[2.2, 2.2, 4.4], [1.75, 2.6, 4], [1.25, 2.9, 3.7]]) patch(m, on, a, y - 0.08, b, y + 0.08, dark2, 0.04); }
  m.move(0, t, 0);
}
const l89 = {
  r: 7, eye: [0.4, 3.4, 1], hit: 'clay', soft: 2.4, lv: 0.03, before: 0.8, tag: q => low(q, -2.8, 3), tagAsh: q => low(q, -2.8, 3), feet: [[0, 0, 5.2]],
  build(m, q) {
    const o = kick(q, 0, 1.3); m.push(); bed(m, q, 0, 0, 4).rotY(0.86);
    m.push().move(-3.4, 0, 0); TOMES.forEach((b, i) => { m.move(b.dx, 0, b.dz).rotY(b.yaw); tome(m, q, b, i, i === 2 ? 0.24 + 0.16 * o : 0, o); }); m.pop();
    // лист выбился наискось у ближнего конца корешков
    page(m, q, pose(-1, 2.8 + 0.2 * o, 5.7, -0.58, FLAT + 0.2), { w: 4.3, h: 5.8, curl: 0.12, nx: 3, ny: 5, z: (x, y) => 0.12 * Math.sin(x * 1.5 + y * 0.7) - 0.11 * (y + 0.2) ** 2 * (y < -0.2 ? 1 : 0) }, { ink: 'print', size: 0.42, lead: 0.6, top: 0.9 }); m.pop(); },
};

// ── l91 ── доска от забора, одна; в щели открытка без марки. На обороте — статуя среди стен
const FENCE = 0.92, SLOT = pose(0, 0, 0, FENCE - Math.PI / 2);
const l91 = {
  r: 7, size: 6, eye: q => (q.ash ? [0.8, 1, 2.6] : [0.6, 11.5, 0]), hit: 'plank', soft: 2.4, lv: 0.022, before: 0.8, tag: { p: [-2.75, 5.55, 2.58], yaw: 0.1, string: 0.8 }, tagAsh: q => low(q, -3, 4), feet: [[0, 0, 1.8]],
  paper: { look: { w: 6.4, h: 4.4, curl: 0.1 }, words: { ink: 'hand', size: 0.46, lead: 0.66, top: 1.3, left: -2.8, right: 0.1 }, held: q => { const k = hold(q, 0.05, 0.45, 2.4, 3.6), s = 1.3 - 2.9 * k; return pose(0.2 + s * Math.cos(SLOT.yaw), 11.7 - 0.5 * k, 0.1 - s * Math.sin(SLOT.yaw), SLOT.yaw, sway(q, 0.02, 2), 0.07 + sway(q, 0.05, 1.5) - 0.42 * kick(q, 0, 0.5) + 0.2 * kick(q, 0.5, 0.8)); }, ash: q => lay(q, 0.8, 2.6, -0.25, 0.16, 2, 6.4, 4.4),
    draw(m, on, q) {
      const a = own(m, INK); stroke(m, on, [[0.4, 1.9], [0.4, -1.9]], 0.06, a); stroke(m, on, [[1.95, 0.75], [2.85, 0.75], [2.85, 1.85], [1.95, 1.85], [1.95, 0.75]], 0.07, a); for (const y of [0, -0.55, -1.1]) stroke(m, on, [[0.8, y], [2.85, y]], 0.05, a);
      // оборот: стены обвалились, статуя цела
      const b = rear(on), p = L => m.poly(L.map(([x, y]) => b(x, y, 0.04)), a); stroke(m, b, [[-2.95, -1.95], [2.95, -1.95], [2.95, 1.95], [-2.95, 1.95], [-2.95, -1.95]], 0.07, a); const X = -1.62; p([[-2.9, -1.9], [-2.45, -1.9], [-2.4, -0.2], [-2.6, 0.5], [-2.9, 1.5]]); p([[-0.75, -1.9], [2.9, -1.9], [2.9, 0.9], [2.3, 0.1], [0.4, -0.7], [-0.3, -1.1]]); p([[0.2, -0.9], [1.1, -0.6], [1, 1.3], [0.5, 0.9], [0.25, 0.2]]); p([[X - 0.62, -1.9], [X + 0.62, -1.9], [X + 0.5, -1.35], [X - 0.5, -1.35]]); p([[X - 0.36, -1.35], [X + 0.36, -1.35], [X + 0.3, 0.4], [X - 0.28, 0.4]]); p([[X - 0.2, 0.45], [X + 0.18, 0.45], [X + 0.2, 0.92], [X, 1.06], [X - 0.18, 0.92]]); stroke(m, b, [[X + 0.52, -1.35], [X + 0.42, 0.75]], 0.09, a); } },
  build(m, q) {
    q = after(q); if (q.ash) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 1.8, 4); m.pop(); const k = own(m, IRON); for (const [x, z, a] of [[-1.6, 1.4, 0.4], [2.6, -0.6, 2]]) { m.push().move(x, q.ground(x, z) + 0.12, z).rotY(a); m.box(-0.7, -0.07, -0.07, 0.7, 0.07, 0.07, k); m.pop(); } return; }
    m.push().rotY(FENCE).rotZ(-0.03).rotX(0.04); const X = (y, s) => (y < 7.4 ? 0.2 : 0.2 + s * (0.03 + 0.21 * smooth((y - 7.4) / 9)) + 0.1 * Math.sin(y * 1.1)), Y = [7.4, 9, 10.6, 12.2, 13.8, 15.4], z = 0.32;
    cut(m, [[-2.2, -1.5], [2.2, -1.5], [2.2, 7.4], [-2.2, 7.4]], -z, z, WOOD); for (const s of [-1, 1]) { const f = own(m, WOOD), b = own(m, WOOD), e = own(m, WOOD), w = own(m, WOOD), edge = y => [s * 2.2, Math.min(15, y)]; for (let k = 0; k + 1 < Y.length; k++) for (const [Z, o] of [[z, f], [-z, b]]) m.poly([[X(Y[k], s), Y[k]], [X(Y[k + 1], s), Y[k + 1]], edge(Y[k + 1]), edge(Y[k])].map(([x, y]) => [x, y, Z]), o); for (const [Z, o] of [[z, f], [-z, b]]) m.tri([X(15.4, s), 15.4, Z], [X(17, s), 17, Z], [s * 2.2, 15, Z], o); m.quad([s * 2.2, 7.4, z], [s * 2.2, 7.4, -z], [s * 2.2, 15, -z], [s * 2.2, 15, z], e); m.quad([s * 2.2, 15, z], [s * 2.2, 15, -z], [X(17, s), 17, -z], [X(17, s), 17, z], w); }
    // от забора остались обломки двух прожилин, гвозди и ржавчина под ними
    for (const [y, l, r] of [[4.4, -3.6, 4.4], [13.2, -4.6, 3.4]]) { m.box(l, y, -1.35, r, y + 1.25, -z, own(m, OLD)); if (q.near) { const k = own(m, IRON), t = own(m, INK); for (const x of [-1.2, 1.3]) { m.box(x - 0.16, y + 0.45, z, x + 0.16, y + 0.77, z + 0.12, k); m.box(x - 0.05, y - 0.7, z, x + 0.05, y + 0.45, z + 0.02, t); } } }
    if (q.near) { const g = own(m, INK); for (const [x, y0, y1] of [[-1.5, 0.6, 5], [-0.7, 2.6, 7], [1.1, 0.4, 3.6], [1.7, 5.6, 9.4], [-1.6, 8.6, 12.6]]) m.box(x, y0, z, x + 0.06, y1, z + 0.015, g); }
    m.pop();
  },
};

// ── l93 ── сундук, на котором спали: подушки нет — книга; одеяла нет — пальто. Карточка — под замком
const l93 = {
  r: 11, size: 9, eye: [0, 5, 3], hit: 'hinge', soft: 1.6, lv: 0.035, before: 0.8, tag: { p: [6.6, 3.8, 4.15], yaw: 0.1, string: 0.9 }, tagAsh: { p: [6.6, 3.8, 4.15], yaw: 0.1, string: 0.9 }, feet: [[-7, 0, 3.6], [-3.5, 0, 3.6], [0, 0, 3.6], [3.5, 0, 3.6], [7, 0, 3.6]],
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 7); const wood = soot(T(0.36), q), iron = soot(T(0.14), q), W = 9, D = 3.7, H = 5.4, a = 0.075 * kick(q, 0, 0.45) + 0.025 * kick(q, 0.45, 0.7);
    m.box(-W, -0.8, -D, W, H, D, own(m, wood)); const band = (x, w, y0, y1) => m.box(x - w, y0, -D - 0.1, x + w, y1, D + 0.12, own(m, iron)); for (const x of [-W + 0.55, -3.2, 3.2, W - 0.55]) band(x, 0.5, -0.8, H); if (q.near) { const k = own(m, soot(TIN, q)); for (const x of [-W + 0.55, -3.2, 3.2, W - 0.55]) for (const y of [0.7, 2.6, 4.5]) m.box(x - 0.12, y, D + 0.12, x + 0.12, y + 0.24, D + 0.2, k); m.tube([[W, 3.6, -1], [W + 0.75, 2.7, -0.8], [W + 0.75, 2.7, 0.8], [W, 3.6, 1]], 0.16, 4, own(m, iron)); m.tube([[-W, 3.6, -1], [-W - 0.75, 2.7, -0.8], [-W - 0.75, 2.7, 0.8], [-W, 3.6, 1]], 0.16, 4, own(m, iron)); }
    // крышка: замок не пускает её дальше щели
    m.push().move(0, H, -D).rotX(-a).move(0, 0, D); m.box(-W - 0.2, 0.05, -D - 0.2, W + 0.2, 1.3, D + 0.2, own(m, wood)); for (const x of [-W + 0.55, -3.2, 3.2, W - 0.55]) m.box(x - 0.5, 0.02, -D - 0.28, x + 0.5, 1.38, D + 0.3, own(m, iron)); const Y = 1.42;
    { const id = m.id(), o = { ...PAPER, id }, n = [[-8.4, -2.9], [-1.2, -3.3], [0.4, 2.2], [-0.4, 3.75], [-8, 3.6]]; m.poly(n.map(([x, z]) => [x, Y, z]).reverse(), o); m.quad([-7.6, Y, 3.62], [-0.8, Y, 3.72], [-1.2, Y - 2, 4.05], [-7.2, Y - 1.5, 4], o); if (q.near) { const k = own(m, INK); for (let j = 0; j < 4; j++) for (const x of [-4.4, -2.4]) m.box(x, Y - 0.2 - j * 0.34, 3.86 + j * 0.05, x + 1.6, Y - 0.08 - j * 0.34, 3.9 + j * 0.06, k); m.box(-6.8, Y - 0.75, 3.92, -4.9, Y - 0.2, 3.95, k); } }
    m.push().move(-6.3, Y + 0.02, -0.2).rotY(0.16); m.box(-1.9, 0, -2.6, 1.9, 0.2, 2.6, own(m, soot(T(0.16), q))); m.box(-1.75, 0.2, -2.45, 1.7, 1.35, 2.4, own(m, PAPER)); m.box(-1.9, 1.35, -2.6, 1.9, 1.55, 2.6, own(m, soot(T(0.16), q))); m.box(-2, 0, -2.6, -1.75, 1.55, 2.6, own(m, soot(T(0.16), q))); m.pop();
    if (!q.ash) {
      // пальто: откинуто, как встали; рукав свесился
      const N = q.near ? 11 : 6, L = [-3.3, -2.2, -0.6, 1.2, 2.6, 3.7, 4.12, 4.3], top = Y + 0.18, P = (i, j) => { const u = i / N, x = -2.6 + 11.2 * u, z = L[j], f = 0.32 * Math.sin(u * 13 + j * 0.8) * (j > 5 ? 0.6 : 1) + 0.16 * Math.sin(u * 27 + j); return [x + (j > 5 ? 0.5 * Math.sin(u * 5) : 0) + (i === 0 ? 0.6 * Math.sin(j * 1.4) : 0), j < 6 ? top + 0.34 + f + 0.9 * Math.exp(-(((x + 1.6) / 1.1) ** 2)) : top - (j - 5) * 1.35 + 0.4 * Math.sin(u * 9), z + (j > 4 ? 0.3 * Math.sin(u * 17) * (j - 4) * 0.4 : 0) + (j > 5 ? 0.25 : 0)]; }; m.loft(L.map((_, j) => Array.from({ length: N + 1 }, (_, i) => P(i, j))), { ...own(m, T(0.2)), open: true, hatch: 'ring' });
      m.sweep([[1.8, top + 0.7, 3.5], [2.3, top + 0.1, 4.75], [2.2, top - 2.2, 4.95], [2.7, top - 4.9, 4.85]], u => [0.95 - 0.1 * u, 0.5], 8, { ...own(m, T(0.24)), hatch: 'along', fine: 3, cap: 'b' }); m.push().move(-2, top + 1.2, -0.2).rotZ(-0.35).rotY(0.1); cut(m.rotX(FLAT), [[-0.9, -2.6], [0.9, -2.2], [1.3, 0], [0.8, 2.4], [-0.9, 2.5], [-0.5, 0]], 0, 0.3, T(0.1)); m.pop();
      if (q.near) { const k = own(m, WHITE); for (const x of [4.6, 6.4]) { m.push().move(x, top - 0.6, 4.95); m.lathe([[0.26, 0], [0.26, 0.12], [0, 0.14]], 6, k); m.pop(); } }
    } else { m.push().move(3.4, Y, 0); cinders(m, 3, 5); m.pop(); const k = own(m, WHITE); for (const [x, z] of [[2.1, 2.7], [4.3, 2.9], [6.3, 2.5]]) { m.push().move(x, Y, z); m.lathe([[0.34, 0], [0.34, 0.14], [0, 0.16]], 7, k); m.pop(); } }
    m.box(-0.62, -1.7, D + 0.24, 0.62, 0.9, D + 0.42, own(m, iron)); m.pop();
    // карточка каталога: дырка от стержня внизу, сверху — накладка и замок
    page(m, q, pose(0.25, 2.5 + 0.2 * a * 20, D + 0.3, 0, -0.03 - a, -0.06 + a), { w: 5.6, h: 3.8, curl: 0.06 }, { size: 0.42, lead: 0.62, top: -0.15, bottom: -1.3, left: -2.4, right: 2.4 }, (m, on) => { const k = own(m, INK); disc(m, 0, -1.52, on(0, -1.52)[2] + 0.05, 0.2, 7, k); patch(m, on, -2.4, 1.05, -1.2, 1.35, k); patch(m, on, 1.4, 1.05, 2.4, 1.3, k); });
    m.push().move(0.1, 4 + a * 14, D + 0.62).rotZ(0.05 + 1.5 * a); m.tube([[-0.5, -0.2, 0], [-0.5, 0.45, 0], [0, 0.85, 0], [0.5, 0.45, 0], [0.5, -0.2, 0]], 0.14, 4, own(m, soot(TIN, q))); m.box(-0.85, -1.6, -0.24, 0.85, -0.1, 0.24, own(m, iron)); m.box(-0.12, -1.1, 0.24, 0.12, -0.55, 0.27, own(m, PAPER)); m.pop(); m.pop();
  },
};

// ── l94 ── часы станции на столбе: 6:05. Вырезка под стеклом
const l94 = {
  r: 7, size: 6, eye: [0, 22, 0], reach: 72, view: 160, hit: 'latch', soft: 1.6, lv: 0.035, before: 0.8, tag: { p: [0.62, 14.25, 0.62], yaw: 0.2 }, tagAsh: { p: [0.62, 14.25, 0.62], yaw: 0.2 }, feet: [[0, 0, 1.8]],
  build(m, q) {
    const iron = soot(T(0.16), q), Y = 24, R = 5; m.lathe([[1.9, -1], [1.9, 0.7], [1.2, 1.3], [1.1, 2.6], [0.62, 3.4], [0.56, 13], [0.9, 13.3], [0.9, 13.9], [0.52, 14.2], [0.48, Y - R - 1.6], [1.3, Y - R - 0.9], [1.5, Y - R - 0.1]], q.near ? 8 : 5, { ...own(m, iron), smooth: !q.near }); m.lathe([[1.4, Y + R - 0.1], [1, Y + R + 0.5], [0.35, Y + R + 0.9], [0.3, Y + R + 1.6], [0, Y + R + 1.9]], q.near ? 8 : 5, own(m, iron));
    for (const s of [-1, 1]) m.tube([[s * 0.4, 14.1, 0], [s * 2.3, 15.4, 0], [s * 2.6, 17.4, 0], [s * 1.1, 18.4, 0]], 0.16, 4, own(m, iron));
    m.push().move(0, Y, 0).rotX(Math.PI / 2); m.lathe([[R + 0.05, -1.7], [R + 0.35, -1.4], [R + 0.35, 1.4], [R + 0.05, 1.7]], q.near ? 22 : 14, { ...own(m, iron), smooth: true }); if (q.near) for (const s of [-1, 1]) m.lathe([[R - 0.35, s * 1.62], [R + 0.05, s * 1.7]], 22, own(m, soot(T(0.3), q))); m.pop();
    const jerk = q.open < 0 ? 0 : 0.11 * Math.abs(Math.sin(q.open * 13)) * Math.exp(-q.open * 2.6);
    for (const s of [1, -1]) { m.push().move(0, Y, 0); if (s < 0) m.rotY(Math.PI); m.move(0, 0, 1.5); disc(m, 0, 0, 0, R - 0.2, q.near ? 22 : 14, own(m, PAPER)); const k = own(m, INK); for (let i = 0; i < 12; i++) { m.push().rotZ(-i / 12 * TAU); const b = i % 3 === 0; m.box(b ? -0.27 : -0.13, R - (b ? 1.35 : 1), 0.03, b ? 0.27 : 0.13, R - 0.45, 0.05, k); m.pop(); }
      if (s > 0) page(m, q, pose(-1.95, 0.35, 0.05, 0, 0, 0.13), { w: 3, h: 3.7, curl: 0.02, torn: 'lrtb', nx: 4, ny: 5 }, { ink: 'print', size: 0.36, lead: 0.5, top: 0.5, left: -1.2, right: 1.2 }, (m, on) => { const a = own(m, INK); patch(m, on, -1.15, 0.95, 1.1, 1.35, a); });
      const hand = (a, l, w, t) => { m.push().rotZ(-a); m.poly([[-w * 0.6, -t, 0.14], [w * 0.6, -t, 0.14], [w, l * 0.62, 0.14], [0, l, 0.14], [-w, l * 0.62, 0.14]], k); m.pop(); }; hand((6 + 5 / 60) / 12 * TAU, 2.9, 0.32, 0.7); hand(5 / 60 * TAU + jerk, 4.1, 0.2, 0.9); disc(m, 0, 0, 0.16, 0.34, 8, k); m.pop(); }
  },
};

// ── l95 ── камень-дикарь, на нём записка углём: четыре строки, четыре руки. У начала каждой — свой уголёк: чем писали, тем и придавили
// строка: слова, рост букв, нажим, наклон, откуда начата, высота на листе, уголёк
const HANDS = [['Первый построил.', 0.8, 0.24, 0.02, -2.15, 2.65, 0.74], ['Второй запер.', 0.74, 0.17, -0.05, -0.95, 0.85, 0.6], ['Третий возлёг.', 0.78, 0.1, 0.09, -2.2, -0.95, 0.5], ['Четвёртый не понял вопроса.', 0.42, 0.055, -0.03, -1.75, -2.6, 0.32]];
// верх камня: точки кромки [x, z, высота]; два скола — сзади и у правого ближнего угла
const SLAB = [[-7, -0.6, 2.3], [-6.2, -3.4, 2.1], [-4.4, -5.2, 2.35], [-1.8, -4.8, 2.1], [-0.8, -6, 2.3], [2.9, -5.7, 2.05], [5.3, -4.3, 2.2], [5.8, -2.1, 1.9], [7.5, -0.8, 1.7], [7, 2.3, 1.9], [4.5, 3, 2.05], [4.9, 5, 1.65], [1.6, 6, 1.95], [-2.2, 5.4, 2.15], [-5, 4.7, 1.9], [-6.5, 2.2, 2.25]];
const l95 = {
  r: 6, eye: [0, 2, 0], hit: 'stone', soft: 2.2, lv: 0.022, before: 0.8, tag: q => low(q, 2, 6.5), tagAsh: q => low(q, 2, 6.5), feet: [[0, 0, 5.8]],
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 5);
    { const n = SLAB.length, top = own(m, soot(T(0.4), q)), low2 = own(m, soot(T(0.24), q)), A = k => { const [x, z, y] = SLAB[k % n]; return [x, y, z]; }, B = k => { const [x, z] = SLAB[k % n], f = 1.05 + 0.07 * roll(95, k % n); return [x * f, 0.5 + 0.9 * roll(96, k % n), z * f]; }, D = k => { const [x, z] = SLAB[k % n], f = 1.08 + 0.1 * roll(97, k % n); return [x * f, -1.2, z * f]; };
      for (let k = 0; k < n; k++) { m.tri([0, 2.2, 0], A(k + 1), A(k), top); m.quad(B(k + 1), B(k), A(k), A(k + 1), own(m, soot(T(0.34 + 0.2 * roll(98, k)), q))); m.quad(D(k + 1), D(k), B(k), B(k + 1), low2); }
      // отколовшиеся куски — рядом, как упали
      for (const [x, z, r, sd] of [[8.1, 4.9, 1.5, 7], [6.4, 6.8, 0.8, 11]]) { m.push().move(x, 0, z).rotY(sd); rock(m, r, r * 0.9, sd, soot(T(0.38), q)); m.pop(); } }
    const p = pose(0.2, 2.36, 0.2, 0.1, FLAT); page(m, q, p, { w: 7.4, h: 7.8, curl: 0.16 }, null, (m, on) => { HANDS.forEach(([s, size, w, slant, x0, y], i) => { const a = own(m, INK); let x = x0; for (const word of s.split(' ')) { const n = word.length, l = n * size * 0.42, k = q.near ? Math.max(3, Math.round(n * 1.1)) : 2, L = []; for (let j = 0; j <= k; j++) L.push([x + l * j / k, y + slant * (x - x0 + l * j / k) + size * (q.near ? 0.42 : 0) * (j % 2 ? 1 : -1) * (0.45 + 0.7 * roll(i * 7 + 2, j + (x + 2.35 - x0) * 3))]); stroke(m, on, L, w, a); x += l + size * 0.42; } }); });
    // первый уголь — с кулак, последний — крошка; она и откатывается
    HANDS.forEach(([, , , , x0, y, r], i) => { const a = i === 3 ? 1.5 * hold(q, 0, 0.35, 0.5, 1.1) : 0, c = spot(p, x0 - r - 0.22 - a * 0.7, y - a * 0.25, 0); m.push().move(c[0], c[1] + 0.02, c[2]).rotY(i * 1.7).rotZ(a * 2.2); coal(m, r, r * 1.25, 31 + i, i < 2 ? 6 : 5); m.pop(); }); m.pop();
  },
};

// ── l96 ── причальная тумба посреди поля: канат обрывается, сходни поднимаются в никуда. Квитанция под канатом
const l96 = {
  r: 12, size: 9, eye: [-0.5, 6, 1], hit: 'beam', soft: 2, lv: 0.05, before: 1, tag: q => low(q, 5.2, 2.6), tagAsh: q => low(q, 5.2, 2.6), feet: q => (q.ash ? [[0, 0, 4.4]] : [[0, 0, 4.4], [-5.8, -3.2, 2.4], [-9.6, -5.6, 2.4], [-13, -7.8, 2.4]]),
  paper: { look: { w: 4.4, h: 6, curl: 0, nx: 4, ny: 2, z: x => -(0.045 + 0.085 * hang) * x * x }, words: { ink: 'print', size: 0.44, lead: 0.66, top: 0.9 }, held: q => { drape(q); return pose(0.1, 5.1 + q.ground(0, 0), 3.1, 0.03, -0.03, 0.05); }, ash: q => pose(0.2, 10.3 + q.ground(0, 0), 0.2, 0.4, FLAT), draw(m, on) { const a = own(m, INK); stroke(m, on, [[-1.8, -2.5], [1.8, -2.5], [1.8, 2.6], [-1.8, 2.6], [-1.8, -2.5]], 0.07, a); } },
  build(m, q) {
    q = after(q); const g = (x, z) => q.ground(x, z), iron = soot(T(0.17), q), pull = hold(q, 0.02, 0.4, 0.75, 1.5);
    m.push(); m.move(0, q.ground(0, 0), 0); m.box(-5, -3, -4.6, 5, 1.1, 4.6, own(m, soot(STONE, q))); m.lathe([[3.6, 1], [3.6, 1.7], [2.5, 2.3], [2.2, 3.4], [2.25, 6.6], [2.9, 7.4], [3.9, 7.8], [4, 8.8], [3.2, 9.6], [1.4, 10], [0, 10.05]], q.near ? 14 : 9, { ...own(m, iron), smooth: true }); if (q.near) { const k = own(m, iron); for (let i = 0; i < 6; i++) { m.push().rotY(i / 6 * TAU + 0.3).move(3.05, 1.7, 0); m.box(-0.28, 0, -0.28, 0.28, 0.35, 0.28, k); m.pop(); } }
    m.pop(); const z0 = g(0, 0);
    if (q.ash) { for (const [x, z, s] of [[-9, -5, 4], [-14, -8, 9]]) { m.push().move(x, g(x, z), z); cinders(m, 2.6, s); m.pop(); } return; }
    // канат: три витка поверх квитанции, дальше — конец; натянулся, будто там ещё есть кому тянуть
    const hemp = own(m, T(0.62)), n = q.near ? 40 : 18, L = []; for (let k = 0; k <= n; k++) { const u = k / n, A = 0.6 - u * TAU * 3.1, r = 2.75 + 0.05 * Math.sin(A * 3) + 0.38 * Math.max(0, Math.cos(A)) ** 3 * 0.5; L.push([Math.sin(A) * r, z0 + 5.6 + 0.95 * u * 1.9 + 0.12 * Math.sin(A), Math.cos(A) * r]); }
    const T0 = [[4.6, 3.6, -2.6], [7.4, 0.5, -4.2], [10.2, 0.45, -3.4], [12.6, 0.45, -5.4], [14.6, 0.5, -4.8]], T1 = [[6, 8.2, -4.2], [8.6, 8.8, -5.9], [11, 9.4, -7.5], [13.4, 10, -9.1], [15.8, 10.6, -10.7]], tail = T0.map((p, i) => { const y0 = g(p[0], p[2]) + p[1], b = T1[i]; return [mix(p[0], b[0], pull), mix(y0, z0 + b[1], pull) + (q.calm ? 0 : 0.2) * pull * Math.sin(q.t * 40 + i), mix(p[2], b[2], pull)]; }); m.tube([...L, ...tail], 0.46, q.near ? 6 : 4, { ...hemp, hatch: 'ring', slant: 1.1 });
    { const a = tail[4], b = tail[3], d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.hypot(...d); for (let k = 0; k < (q.near ? 7 : 3); k++) { const s = i => 0.55 * (roll(k, i) - 0.5) * 2; m.tube([a, [a[0] + d[0] / l * 0.8 + s(1), a[1] + d[1] / l * 0.8 + s(2) * 0.7, a[2] + d[2] / l * 0.8 + s(3)], [a[0] + d[0] / l * 1.6 + s(1) * 2.4, Math.max(a[1] - 0.4, a[1] + d[1] / l * 1.6 + s(2)), a[2] + d[2] / l * 1.6 + s(3) * 2.4]], 0.1, 3, hemp); } }
    // сходни: три доски с набитыми планками на козлах; верхний край висит — там был борт
    const S = [-5, g(-5, -2.6) + 0.4, -2.6], E = [-19, z0 + 13, -11.4], dx = E[0] - S[0], dy = E[1] - S[1], dz = E[2] - S[2], len = Math.hypot(dx, dy, dz); m.push().move(...S).rotY(-Math.atan2(dz, dx)).rotZ(Math.atan2(dy, Math.hypot(dx, dz))); for (const [i, z] of [-1.75, 0, 1.75].entries()) m.box(i === 1 ? -0.4 : 0, -0.25, z - 0.8, len - [0.9, 0, 1.6][i], 0.25, z + 0.8, own(m, WOOD)); for (let x = 1.6; x < len - 1; x += 2.3) m.box(x, 0.25, -2.5, x + 0.4, 0.55, 2.5, own(m, OLD)); m.pop();
    { const u = 0.62, X = S[0] + dx * u, Z = S[2] + dz * u, Y = S[1] + dy * u - 0.4; m.push().move(X, 0, Z).rotY(-Math.atan2(dz, dx)); m.box(-0.35, Y - 0.6, -3.2, 0.35, Y, 3.2, own(m, OLD)); for (const z of [-2.6, 2.6]) for (const s of [-1, 1]) m.tube([[0, Y - 0.2, z], [s * 2, g(X, Z) - 1.2, z * 1.1]], 0.26, 4, own(m, OLD)); m.pop(); }
  },
};

// ── l97 ── ослиная тележка, осла нет: оглобли в землю. На ней жестяной сундук, рукописи не дают ему закрыться. Список — под ремнём и свисает до дна: графа «на чём» длиннее крышки
const LW = 5.4, LD = 3.3, LH = 4.9, lid = (q, z) => { const a = 0.2 - 0.11 * hold(q, 0.05, 0.4, 2.6, 3.7) - (q.ash ? 0.02 : 0), l = z + LD; return [LH + 0.1 + 0.95 * Math.cos(a) + l * Math.sin(a), -LD - 0.95 * Math.sin(a) + l * Math.cos(a), a]; };   // верх крышки над глубиной z: высота, глубина, сколько приподнята
// список: складка (LIST.f от верха) — на переднем крае крышки; верх — на крышке, под ремнём, низ висит вдоль стенки. Снятый — длиннее: сгиба нет
const LIST = { f: 3 / 11, k: 1, h: () => mix(9, 5.9, hang) };
const l97 = {
  r: 13, size: 10, eye: q => (q.ash ? [0.8, 3, 3] : [0.6, 9, 3]), hit: 'tin', soft: 1.6, lv: 0.045, before: 0.8, tag: { p: [6.9, 9.5, 3.46], yaw: 0.15, string: 1 }, tagAsh: q => low(q, 7.8, 4.2), feet: q => (q.ash ? [[1.5, 0, 4], [-2.4, 0, 3.4]] : [[1.5, 0, 6], [-5, 0, 4.4], [-10.4, 0, 3.4], [-15.2, 0, 3.2]]),
  paper: { look: { w: 4.6, get h() { return LIST.h(); }, curl: 0, nx: 2, ny: 11, z: (x, y) => -hang * LIST.k * (Math.hypot(y - (0.5 - LIST.f) * LIST.h(), 0.14) - 0.14) + 0.03 * Math.sin(y * 2.1) }, words: null,
    held: q => { drape(q); const b = l97.box(q), [y, z, a] = lid(q, LD + 0.24), p = -Math.PI / 4 - a / 2, n = (0.5 - LIST.f) * LIST.h(); LIST.k = Math.tan(Math.PI / 4 + a / 2); return { ...within(b, p), p: spot(b, 1.4, y + 0.04 - n * Math.cos(p), z + 0.16 - n * Math.sin(p)) }; }, ash: q => lay(q, 0.6, 9.4, 0.2, 0.18, 3, 4.6, 9),
    // строки: «вывезено», «куда» — по одной; «на чём» — до нижнего края и мельче
    draw(m, on, q) { const a = own(m, INK), H = on.h, row = (f, x0, x1, t) => { const y = (0.5 - f) * H, h = t * H / 5.9; if (!q.near) return patch(m, on, x0, y - h / 2, x1, y + h / 2, a); let x = x0, k = 0; while (x < x1) { const X = Math.min(x1, x + 0.35 + 0.9 * roll(f * 41, k++)); patch(m, on, x, y - h / 2, X, y + h / 2, a); x = X + 0.17; } }; row(0.36, -1.9, 1.1, 0.17); row(0.425, -1.9, 1.5, 0.17); row(0.49, -1.9, 0.1, 0.17); for (let f = 0.55; f < 0.975; f += q.near ? 0.042 : 0.07) row(f, -1.95, 2.05, 0.085); } },
  box: q => (q.ash ? { p: [0.6, q.ground(0.6, 0) + 0.1, 0], yaw: 0.1, pitch: 0, roll: 0.04 } : { p: [1.9, 6.7, 0], yaw: 0.02, pitch: 0, roll: 0.2 }),
  build(m, q) {
    q = after(q); const g = (x, z) => q.ground(x, z), tin = soot(T(0.4), q), rib = soot(T(0.7), q);
    if (!q.ash) {
      m.push().move(1.5, 0, 0).rotZ(0.2); m.box(-8.5, 5.6, -4.4, 7.4, 6.1, 4.4, own(m, WOOD)); if (q.near) { const a = own(m, INK); for (const x of [-6.2, -3.9, -1.6, 0.7, 3, 5.3]) m.box(x, 6.1, -4.4, x + 0.1, 6.12, 4.4, a); } for (const z of [-3.2, 3.2]) { m.box(-8.5, 5, z - 0.35, 7.4, 5.6, z + 0.35, own(m, OLD)); m.tube([[-8, 5.3, z], [-13, 5, z * 0.92], [-19.4, 4.5, z * 0.8]], u => 0.34 - 0.1 * u, 5, own(m, OLD)); } m.box(-0.35, 3.8, -5.2, 0.35, 5, 5.2, own(m, OLD)); m.pop();
      for (const s of [-1, 1]) { const y = g(1.5, s * 5.9) + 3.9; m.push().move(1.5, y, s * 5.9).rotX(Math.PI / 2); m.lathe([[2.5, -0.8], [3.7, -0.85], [4.1, -0.4], [4.1, 0.4], [3.7, 0.85], [2.5, 0.8]], 16, { ...own(m, T(0.07)), smooth: true }); m.lathe([[2.5, s * 0.55], [1, s * 0.4], [0.9, s * 0.95], [0, s * 1]], 12, own(m, TIN)); m.pop(); }
    } else {
      // от тележки — ось и два железных диска: резина выгорела
      for (const [x, z, a, b] of [[8.4, 1.6, 0.16, 0.5], [-8.2, -3.4, -0.12, 0.2]]) { m.push().move(x, g(x, z) + 0.4, z).rotY(b).rotX(a); m.lathe([[2.7, -0.3], [2.7, 0.3], [1.1, 0.1], [0.9, 0.6], [0, 0.65]], 12, own(m, T(0.2))); m.pop(); } m.tube([[7.4, g(7.4, 0) + 0.7, 0.6], [2, g(2, -5.4) + 0.5, -5.4], [-3.4, g(-3.4, -8) + 0.4, -8]], 0.26, 4, own(m, T(0.16))); m.push().move(-6.6, g(-6.6, 1.6), 1.6); cinders(m, 3, 4); m.pop();
    }
    m.push(); at(m, l97.box(q)); m.box(-LW, 0, -LD, LW, LH, LD, own(m, tin)); if (q.near) { const r = own(m, rib); for (const x of [-4.4, -2.9, 4.3]) m.box(x, 0.3, LD, x + 0.35, LH - 0.3, LD + 0.14, r); m.box(-LW - 0.08, 0, -LD - 0.08, LW + 0.08, 0.4, LD + 0.1, r); for (const y of [1.6, 3.2]) m.box(LW, y, -LD + 0.5, LW + 0.12, y + 0.35, LD - 0.5, r); }
    // рукописи: стопа выше края, края врозь
    for (let i = 0; i < (q.near ? 5 : 3); i++) { m.push().move(0.2 * (roll(i, 1) - 0.5), LH - 0.35 + i * (q.near ? 0.24 : 0.4), 0.12 * roll(i, 2)).rotY(0.03 * (roll(i, 3) - 0.5)); m.box(-LW + 0.35, 0, -LD + 0.3, LW - 0.4, 0.2, LD - 0.28 + 0.24 * roll(i, 4), own(m, PAPER)); m.pop(); }
    m.push().move(0, LH + 0.1, -LD).rotX(-lid(q, 0)[2]).move(0, 0, LD); m.box(-LW - 0.15, 0, -LD - 0.1, LW + 0.15, 0.95, LD + 0.2, own(m, tin)); if (q.near) { const r = own(m, rib); for (const x of [-3.6, 4.5]) m.box(x - 0.45, -0.7, LD + 0.2, x + 0.45, 0.6, LD + 0.34, r); } m.pop();
    // ремень — вдоль сундука, поверх списка; затянут, пряжка сбоку
    if (!q.ash) { const [y, z] = lid(q, 1.35), a = own(m, T(0.1)); m.leaf([[-LW - 0.3, 0, z], [-LW - 0.32, y - 0.5, z], [-LW + 0.1, y + 0.14, z], [-1.3, y + 0.14, z], [-0.8, y + 0.34, z], [3.6, y + 0.34, z], [4.1, y + 0.14, z], [LW - 0.1, y + 0.14, z], [LW + 0.32, y - 0.5, z], [LW + 0.3, 0, z]], 0.42, [0, 0, 1], [0, 1, 0], { ...a, fold: 0, thin: true }); if (q.near) m.box(-3.3, y + 0.16, z - 0.62, -2.4, y + 0.3, z + 0.62, own(m, TIN)); }
    m.pop();
  },
};

// ── l98 ── валенок на снегу, один. Снег вокруг не тронут. Обрывок — в голенище
const LAST = [[0, 1.95, 2.2], [0.25, 1.88, 2.08], [0.48, 1.78, 1.98], [0.6, 1.72, 1.78], [0.72, 1.8, 1.62], [0.86, 1.98, 1.5], [0.94, 1.7, 1.28], [1, 0.9, 0.62]], last = u => { let k = 0; while (k < LAST.length - 2 && LAST[k + 1][0] < u) k++; const [a, b] = [LAST[k], LAST[k + 1]], t = (u - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
const l98 = {
  r: 8, eye: [0, 6, 0], hit: 'shell', soft: 2.4, lv: 0.026, before: 0.8, tag: q => low(q, 7, 6.8), tagAsh: q => low(q, 7, 6.8), feet: [[0.4, 0.6, 2.6]],
  build(m, q) {
    snow(m, q, 0, 0, 11.5, 9, 0.6, 98, null, [[-6.4, 3.6, 3.2, 0.1], [-4.6, 4.8, 2.4, 0.16], [5.6, -4.4, 2.8, 0.05], [6.8, 2.2, 2, 0.2], [-6.2, -3, 2.2, 0]]); const y = q.ground(0, 0) + 0.66 - 0.26 * kick(q, 0, 0.7), felt = q.ash ? T(0.2) : T(0.32), top = q.ash ? 7.2 : 9.8; m.push().move(-0.6, y, -1.4).rotY(0.66);
    m.sweep([[0, top, 0], [0, 6.2, 0.02], [0, 3.7, 0.08], [0, 2.4, 0.6], [0, 1.78, 1.9], [0, 1.58, 3.4], [0, 1.42, 4.8], [0, 1.2, 5.9]], last, q.near ? 14 : 8, { ...own(m, felt), fine: q.near ? 3 : 1, cap: 'b' });
    disc3(m, 0, top - 0.04, 0, 1.7, 1.95, 12, own(m, INK)); hoop3(m, top + 0.03, 1.97, 2.22, 0.34, 14, own(m, q.ash ? T(0.03) : T(0.7)));
    if (q.ash) { const a = own(m, T(0.03)); for (let k = 0; k < 11; k++) { const A = k / 11 * TAU, B = (k + 1) / 11 * TAU, h = 0.12 + 0.55 * roll(98, k), P = (a, r, y) => [Math.sin(a) * r * 1.98, y, Math.cos(a) * r * 2.2]; m.quad(P(A, 1.02, top - 1.3), P(B, 1.02, top - 1.3), P(B, 1, top), P(A, 1, top), a); m.tri(P(A, 1, top), P(B, 1, top), P((A + B) / 2, 0.97, top + h), a); } }
    // подшит: вторая подошва; на голенище заплата, пришита вручную
    { const a = own(m, soot(T(0.1), q)), S = Array.from({ length: 14 }, (_, k) => { const A = k / 14 * TAU, c = Math.cos(A); return [Math.sin(A) * (c > 0 ? 1.95 : 1.7) * (1 - 0.12 * Math.max(0, c) ** 4), 2.1 + c * 4.3]; }); S.forEach(([x, z], k) => { const [X, Z] = S[(k + 1) % 14]; m.quad([x, -0.2, z], [X, -0.2, Z], [X, 0.36, Z], [x, 0.36, z], a); }); m.poly(S.map(([x, z]) => [x, 0.36, z]), a); }
    if (q.near) { const p = own(m, soot(T(0.66), q)), k = own(m, INK), P = (a, h, r = 1.03) => { const [rx, rz] = last(0.18 + (6 - h) * 0.1); return [Math.sin(a) * rx * r, h, Math.cos(a) * rz * r]; }; for (const [a0, a1] of [[-0.75, -0.3], [-0.3, 0.15]]) m.quad(P(a0, 4.4), P(a1, 4.5), P(a1, 6.4), P(a0, 6.2), p); for (let i = 0; i < 5; i++) for (const a of [-0.78, 0.1]) m.quad(P(a, 4.6 + i * 0.36, 1.05), P(a + 0.1, 4.6 + i * 0.36, 1.05), P(a + 0.1, 4.68 + i * 0.36, 1.05), P(a, 4.68 + i * 0.36, 1.05), k); }
    m.pop(); page(m, q, pose(-0.5, y + top + 1.3, -1.1, 0.1, -0.1 + sway(q, 0.05, 1.2), 0.1), { w: 3.9, h: 5.2, curl: 0.4, torn: 'lrtb', nx: 4, ny: 5 }, { size: 0.44, lead: 0.64, top: 1.8, bottom: -0.9 });
  },
};

// ── l100 ── ступень, одна: плита с выступом, под ней подступенок. На ней под камешком фотография. Вещь не отвечает
// На снимке — ступени и тёмное место на камне: сплошной растр в три слоя, к середине темнее, край мягкий, очерка нет. На ребре тень переламывается, как всякая: по проступи — наискось, по подступенку — отвесно.
// Тон у снимка свой: ни солнце, ни ночь его не меняют
const RIB = [[1.66, 0.02], [1.28, 0.03], [-0.12, 0.045], [-1.08, 0.055], [-1.86, 0]], GREY = e => ({ tone: 0, code: C.GROUND, emis: e });   // рёбра ступеней: высота и наклон
// полосы тени: между какими рёбрами, куда уходит ось (от ребра до конца), где конец по слоям (0 — тянется до следующего ребра), тон по слоям
const SHADE = [[1, 1, [0, 1.25], [0.86, 0.7, 0.52], [0.5, 0.37, 0.2]], [2, 0, [0, 0], null, [0.4, 0.27, 0.12]], [3, 0, [0, -0.9], [0.5, 0.34, 0.16], [0.5, 0.37, 0.2]]], WIDTH = [1.2, 0.92, 0.62];
const l100 = {
  r: 11, size: 9, eye: [1.5, 3, 0], before: 0.6, tag: q => low(q, 7.6, 3.6), tagAsh: q => low(q, 7.6, 3.6), feet: [[-9, 0, 3.8], [-4.5, 0, 3.8], [0, 0, 3.8], [4.5, 0, 3.8], [9, 0, 3.8]],
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 9); m.box(-12.2, -2, -4, 12.2, 2.05, 3.35, { ...own(m, STONE), skip: 'u' }); m.box(-12.5, 2.05, -4, 12.5, 3, 4, { ...own(m, STONE), skip: 'u' }); m.quad([-12.5, 3, 4], [12.5, 3, 4], [12.5, 3, -4], [-12.5, 3, -4], own(m, T(0.44)));
    const p = pose(2.8, 3.14, 0.9, 0.14, FLAT); page(m, q, p, { w: 6.4, h: 4.7, curl: 0.05 }, null, (m, on) => {
      const k = own(m, INK), y = (i, x) => RIB[i][0] + RIB[i][1] * x, riser = own(m, GREY(0.6)); for (const i of [0, 2]) m.quad(on(-2.75, y(i + 1, -2.75), 0.045), on(2.75, y(i + 1, 2.75), 0.045), on(2.75, y(i, 2.75), 0.045), on(-2.75, y(i, -2.75), 0.045), riser);
      for (const i of [0, 1, 2, 3]) stroke(m, on, [[-2.75, y(i, -2.75)], [2.75, y(i, 2.75)]], i % 2 ? 0.05 : 0.09, k, 0.06);
      // near — у какого ребра полоса начинается: 1 — у нижнего и уходит вглубь, 0 — у верхнего и идёт к зрителю
      for (const [i, near, [x0, x1], end, tone] of SHADE) WIDTH.forEach((w, j) => { const o = own(m, GREY(tone[j])), E = end ? end[j] : 1, n = end ? 6 : 1, at = (u, s) => { const v = E * u, x = mix(x0, x1, v) + s * w * (end ? Math.sqrt(1 - u ** 3) : 1) + (end && u > 0 ? 0.1 * (roll(100 + j, Math.round(u * 6) + 3 * s + i * 11) - 0.5) : 0); return on(x, near ? mix(y(i + 1, x), y(i, x), v) : mix(y(i, x), y(i + 1, x), v), 0.075 + 0.02 * j); }; for (let g = 0; g < n; g++) { const a = at(g / n, -1), b = at(g / n, 1), c = at((g + 1) / n, 1), d = at((g + 1) / n, -1); near ? m.quad(a, b, c, d, o) : m.quad(d, c, b, a, o); } });
      stroke(m, on, [[-0.98, y(2, -0.98)], [0.98, y(2, 0.98)]], 0.055, own(m, GREY(0.7)), 0.15);                                                    // ребро видно и сквозь тень: лёг свет
      stroke(m, on, [[-2.75, -1.9], [2.75, -1.9], [2.75, 1.9], [-2.75, 1.9], [-2.75, -1.9]], 0.08, k, 0.05); });
    m.push(); at(m, p); m.move(-2.3, 1.5, 0.05).rotX(Math.PI / 2); rock(m, 0.85, 0.75, 12, T(0.3)); m.pop(); m.pop();
  },
};

// ── l101 ── школьная дощечка на шнурке. Колышек — ростом с того, на ком она висела. С одной стороны стёрта
const l101 = {
  r: 6, eye: q => (q.ash ? [0.4, 1, 3] : [0, 9.5, 0]), hit: 'plank', soft: 2.4, lv: 0.016, before: 0.9, tag: q => low(q, 0.8, 0.6), tagAsh: q => low(q, 3.2, 3.4), feet: [[0, 0, 1]],
  build(m, q) {
    const cord = own(m, WHITE), W = 2.7, H = 1.75, f = Math.PI * hold(q, 0.05, 0.7, 2.7, 3.7) + sway(q, 0.22, 0.7), back = own(m, T(0.9));
    const plate = () => { cut(m, [[-W, -H], [W, -H], [W, H - 0.35], [W - 0.4, H], [-W + 0.4, H], [-W, H - 0.35]], -0.24, 0.24, T(0.2)); const k0 = own(m, PAPER);
      // лицо вырезано ножом; изнанка стёрта: от букв одни начала
      for (const [x, y, l] of [[-1.9, 0.42, 1.3], [-0.25, 0.42, 2.1], [-1.35, -0.45, 2.7]]) stroke(m, face(0.24), [[x, y], [x + l, y + 0.05]], 0.34, k0); m.quad([W - 0.3, -H + 0.3, -0.26], [-W + 0.3, -H + 0.3, -0.26], [-W + 0.3, H - 0.75, -0.26], [W - 0.3, H - 0.75, -0.26], back); const d = own(m, T(0.4)); if (q.near) for (const [x, y, l] of [[1.55, 0.44, 0.34], [-1.6, 0.46, 0.25], [0.95, -0.42, 0.3]]) stroke(m, face(-0.27, -1), [[x, y], [x + l, y]], 0.2, d);
      const h = own(m, INK); for (const x of [-1.9, 1.9]) for (const s of [-1, 1]) disc(m, x, H - 0.42, s * 0.28, 0.2, 6, h); };
    if (q.ash) { m.push().move(0, q.ground(0, 0), 0); cinders(m, 1.4, 3); m.pop(); const p = lay(q, 0.4, 3, 0.25, 0.32, 2, 5.4, 3.5); m.push(); at(m, p); plate(); m.pop(); const w = (x, z) => [x, q.ground(x, z) + 0.2, z]; m.tube([spot(p, -1.9, H - 0.42, 0.3), w(-2.8, 0.2), w(-1.4, -1.6), w(1.2, -1.2), w(3.2, -0.4), spot(p, 1.9, H - 0.42, 0.3)], 0.11, 4, cord); return; }
    m.push().rotZ(-0.03); peg(m, 14.6, 0.62); m.pop(); const y = 9.6, z = 1.25 + sway(q, 0.12, 0.9), hang = [[-1.9, H - 0.42], [1.9, H - 0.42]].map(([X, Y]) => [X * Math.cos(f), y + Y, z - X * Math.sin(f)]), n = [[-0.75, 13.9, 0.5], [0.75, 13.9, 0.5]];
    // шнурок надет, как на шею: петлёй через верх, протёрт там, где лежал
    m.tube([hang[0], [mix(hang[0][0], n[0][0], 0.5), 12.4, mix(hang[0][2], n[0][2], 0.5)], n[0], [-0.55, 14.1, -0.6], [0.55, 14.1, -0.6], n[1], [mix(hang[1][0], n[1][0], 0.5), 12.4, mix(hang[1][2], n[1][2], 0.5)], hang[1]], 0.11, 4, cord); m.push().move(0, y, z).rotY(f); plate(); m.pop();
  },
};

// ── eg_В6 ── капсула времени: стальной цилиндр вынут из ниши, крышка с годом свинчена раньше года. Внутри — акт о том, что внутри
const eg_В6 = {
  r: 8, eye: [0.8, 4.6, 1.5], hit: 'iron', soft: 2.6, lv: 0.05, before: 0.9, tag: { p: [-5.6, 3.3, 4.2], yaw: 0, string: 0.7 }, tagAsh: { p: [-5.6, 3.3, 4.2], yaw: 0, string: 0.7 }, feet: [[-3, 0, 4.4], [3, 0, 4.4], [8.7, 4.4, 2.9]],
  build(m, q) {
    const st = soot(T(0.84), q), dark = soot(T(0.2), q), conc = soot(STONE, q), Q = [-2, 3.8, -1.2], TW = 0.46, R = 2.2, hum = quiver(q, 0.03, 60, 4); m.push(); bed(m, q, 0, 0, 5);
    // блок: ниша, где она была замурована, выбита; крошка под ней
    m.box(-6.4, -1.6, -4, 6.4, 3.8, 4, own(m, conc)); m.poly([[-2.9, 0.5, 4.04], [2.4, 0.3, 4.04], [3, 1.4, 4.04], [2.5, 2.9, 4.04], [0.2, 3.2, 4.04], [-2.6, 2.8, 4.04], [-3.3, 1.7, 4.04]], own(m, INK)); if (q.near) { const c = own(m, soot(T(0.7), q)); for (let k = 0; k < 7; k++) { const x = -3 + 6 * roll(6, k), z = 4.6 + 1.7 * roll(7, k), r = 0.18 + 0.3 * roll(8, k); m.push().move(x, 0, z).rotY(k); m.box(-r, -0.2, -r * 0.7, r, r, r * 0.7, c); m.pop(); } }
    // лежит на двух брусках горлом к подошедшему; на горле резьба
    m.push().move(...Q).rotY(TW); for (const z of [-3.6, 2.6]) { m.box(-1.7, 0, z - 0.4, 1.7, 0.55, z + 0.4, own(m, soot(OLD, q))); } m.move(0, R + 0.5 + hum, 0).rotX(Math.PI / 2); m.lathe([[R, -6.3], [R, 3.9], [R - 0.25, 4.05]], q.near ? 20 : 12, { ...own(m, st), smooth: true }); m.lathe([[0, -6.5], [R - 0.3, -6.5], [R + 0.14, -6.45], [R + 0.14, -6], [R, -5.95]], q.near ? 20 : 12, { ...own(m, dark), smooth: true }); { const a = own(m, dark), b = own(m, st); m.lathe([[R - 0.3, 4.05], [R - 0.3, 6]], 16, a); if (q.near) for (const y of [4.35, 4.8, 5.25, 5.7]) m.lathe([[R - 0.3, y - 0.12], [R - 0.08, y], [R - 0.3, y + 0.12]], 16, b); m.lathe([[R - 0.3, 6], [R - 0.62, 6]], 16, b); } disc3(m, 0, 5.95, 0, R - 0.6, R - 0.6, 14, own(m, INK)); m.tube([[-0.7, -6.45, 0], [-0.7, -7.2, 0], [0.7, -7.2, 0], [0.7, -6.45, 0]], 0.17, 4, own(m, dark)); m.pop();
    // акт: свёрнут по стенке, конец отстал и свесился
    m.push().move(...Q).rotY(TW); page(m, q, { p: [0, 1.62 + hum * 3, 7.1], yaw: 0, pitch: FLAT + 0.16, roll: 0.03 }, { w: 3.1, h: 5.6, curl: 0, nx: 6, ny: 3, z: (x, y) => 0.3 * x * x - 0.45 - 0.05 * Math.min(0, y + 0.5) ** 2 }, { size: 0.38, lead: 0.56, top: 0.5, left: -1.2, right: 1.25 }); if (q.open >= 0 && q.near) { const d = own(m, PAPER); for (let k = 0; k < 9; k++) { const t = (q.open - 0.03 * k) / 1.1; if (t < 0 || t > 1) continue; const u = 1 - (1 - t) ** 2, r = 0.05 + 0.07 * roll(33, k) * (1 - t), x = (roll(34, k) - 0.5) * (1.6 + 2.6 * u), y = R + 0.9 + 0.8 * roll(35, k) + 0.9 * u, z = 6 + 3.4 * u * (0.5 + roll(36, k)); m.box(x - r, y - r, z - r, x + r, y + r, z + r, { ...d, skip: 'bd' }); } } m.pop(); m.pop();
    // крышка: год вскрытия, которого не дождались
    m.push(); bed(m, q, 8.7, 4.4, 2).rotY(-0.34).move(0, 2.35, 0).rotX(-0.36); m.push().rotX(Math.PI / 2); m.lathe([[0, -1], [2.5, -1], [2.6, -0.8]], 18, own(m, dark)); for (let k = 0, a = own(m, st), b = own(m, dark), n = q.near ? 26 : 13; k < n; k++) { const A = k / n * TAU, B = (k + 1) / n * TAU, P = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; m.quad(P(A, 2.6, -0.8), P(B, 2.6, -0.8), P(B, 2.6, 0.6), P(A, 2.6, 0.6), k % 2 ? a : b); } m.lathe([[2.6, 0.6], [2.35, 0.78], [0, 0.78]], 20, { ...own(m, st) }); m.pop(); if (q.near) digits(m, face(0.79), 2033, { h: 1.15, w: 0.16 }); else patch(m, face(0.79), -1.4, -0.35, 1.4, 0.35); m.pop();
  },
};

// ── eg_Д27 ── лёд отдаёт стрелу. Охотник промахнулся, она ушла в снег и три тысячи лет пролежала целой, с перьями; олень — ушёл. Бирка привязана к древку
const eg_Д27 = {
  r: 8, eye: [1, 7, 1], hit: 'glass', soft: 1.8, lv: 0.035, before: 0.8, tag: q => low(q, -6.2, 4.2), tagAsh: q => low(q, -6.2, 4.2), feet: [[0, -0.4, 5.2]],
  paper: { look: { w: 5, h: 3.3, curl: 0.1, nx: 3 }, words: { size: 0.4, lead: 0.58, top: 0.15, left: -2.1, right: 2.2 }, held: q => { const s = sway(q, 0.12, 1.1); return pose(ARROW(0.8)[0] + s, 6.9, ARROW(0.8)[2] + 0.45, 0.1 + sway(q, 0.3, 0.8), 0, s * 0.5); }, ash: q => lay(q, 7.6, 4.6, 0.3, 0.2, 2, 5, 3.3),
    draw(m, on) { const a = own(m, INK); stroke(m, on, [[-2.2, 0.45], [2.2, 0.45], [2.2, 1.25], [-2.2, 1.25], [-2.2, 0.45]], 0.09, a); patch(m, on, -1.9, 0.68, -0.2, 1.02, a); patch(m, on, 0.1, 0.68, 1.9, 1.02, a); hoop(m, 0, 1.46, on(0, 1.46)[2] + 0.05, 0.16, 0.1, 6, a); } },
  build(m, q) {
    q = after(q); const g = q.ground, ice = { tone: 0.95, code: 0, emis: q.night ? 0.6 : 0.36 }, B = [[-5, -3.6], [4.4, -4.2], [5.2, 1.6], [2.6, 3.8], [-4.2, 3.4], [-5.8, 0.4]], U = [[-3.6, -2.6], [3, -3.2], [3.7, 0.6], [2, 2.3], [-2.8, 2.2], [-4.4, -0.2]], y0 = g(0, 0), TOP = [6.6, 7.8, 7.2, 6.4, 7.4, 7.9].map(v => v + y0);
    // мокрое вокруг
    { const n = 16, w = Array.from({ length: n }, (_, k) => { const A = k / n * TAU, r = 1 + 0.25 * roll(27, k), x = Math.sin(A) * 7.4 * r, z = Math.cos(A) * 5.9 * r; return [x, g(x, z) + 0.07, z]; }), c = [0, y0 + 0.07, 0], a = { tone: 0.13, code: C.GROUND, emis: 0, id: m.id() }; for (let k = 0; k < n; k++) m.tri(c, w[k], w[(k + 1) % n], a); }
    const F = B.map((p, k) => { const j = (k + 1) % 6; return [[p[0], g(...p) - 0.4, p[1]], [B[j][0], g(...B[j]) - 0.4, B[j][1]], [U[j][0], TOP[j], U[j][1]], [U[k][0], TOP[k], U[k][1]]]; }), cap = U.map((p, k) => [p[0], TOP[k], p[1]]), eye = [q.ex, q.ey, q.ez], tris = []; [...F, cap].forEach((f, k) => { const o = own(m, ice); m.poly(f, o); for (let i = 1; i + 1 < f.length; i++) tris.push([[f[0], f[i], f[i + 1]], k]); });
    // стрела внутри: проекцией на каждую грань, со сдвигом от грани к грани — лёд преломляет
    const S = [ARROW(0), ARROW(0.55)], pen = own(m, INK), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    for (const [f, k] of tris) {
      let n = unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))); const mid = [0, 1, 2].map(i => (f[0][i] + f[1][i] + f[2][i]) / 3); if (dot(n, sub(mid, [0, y0 + 3, 0])) < 0) n = n.map(v => -v); if (dot(n, sub(eye, mid)) < 0.4) continue; const u = unit(sub(f[1], f[0])), v = cross(n, u), to2 = p => [dot(sub(p, mid), u), dot(sub(p, mid), v)], thru = p => { const d = sub(p, eye), t = dot(sub(mid, eye), n) / (dot(d, n) || 1e-6); return to2(eye.map((e, i) => e + d[i] * t + (i === 0 ? 0.13 * (k - 3) : 0))); }, turn = P => (P.reduce((s, p, i) => { const r = P[(i + 1) % P.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0) < 0 ? [...P].reverse() : P), ring = turn(f.map(to2)), draw = P => { const L = clip(P, ring); if (L.length > 2) m.poly(L.map(([a, b]) => mid.map((c, i) => c + u[i] * a + v[i] * b + n[i] * 0.05)), pen); };
      const [a, b] = S.map(thru), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, w = [-d[1] / l, d[0] / l], P = (t, h) => [a[0] + d[0] * t + w[0] * h, a[1] + d[1] * t + w[1] * h]; draw([P(0.2, 0.15), P(1, 0.15), P(1, -0.15), P(0.2, -0.15)]); draw([P(0, 0), P(0.18, 0.55), P(0.27, 0), P(0.18, -0.55)]);
    }
    // трещины; нажали — пошла ещё одна
    { const c = own(m, INK), f = F[3], P = ([a, b]) => f[0].map((_, i) => (a > b ? f[0][i] + a * (f[1][i] - f[0][i]) + b * (f[2][i] - f[1][i]) : f[0][i] + a * (f[2][i] - f[3][i]) + b * (f[3][i] - f[0][i])) + (i === 2 ? 0.08 : 0)), line = (L, w) => { for (let k = 0; k + 1 < L.length; k++) { const a = P(L[k]), b = P(L[k + 1]); m.quad([a[0] - w, a[1] - w, a[2]], [b[0] - w, b[1] - w, b[2]], [b[0] + w, b[1] + w, b[2]], [a[0] + w, a[1] + w, a[2]], c); } }; if (q.near) line([[0.98, 0.2], [0.84, 0.3], [0.74, 0.27], [0.62, 0.4]], 0.04); if (q.open >= 0) { const k = Math.min(1, q.open / 0.18), L = [[0.06, 0.9], [0.18, 0.7], [0.13, 0.55], [0.32, 0.36], [0.28, 0.14]], n = k * 4, i = Math.floor(n), run = L.slice(0, i + 1); if (i < 4) run.push(L[i].map((v, j) => mix(v, L[i + 1][j], n - i))); line(run, 0.06); } }
    // древко снаружи: перья целы; после огня — головешка у самого льда
    const j = 0.05 * kick(q, 0, 0.1) - 0.05 * kick(q, 0.1, 0.2) + 0.03 * kick(q, 0.2, 0.3), A = t => { const p = ARROW(t); return [p[0], p[1] + j * 12 * Math.max(0, t - 0.5), p[2]]; }; if (q.ash) { m.tube([A(0.5), A(0.6)], u => 0.17 - 0.1 * u, 5, own(m, T(0.03))); return; }
    m.tube([A(0.5), A(1)], 0.17, 5, own(m, T(0.5))); const d = unit(sub(ARROW(1), ARROW(0))); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, r = unit(cross(d, [0, 0, 1])), s = cross(d, r), o = r.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)), p = (t, h) => A(t).map((v, i) => v + o[i] * h); m.poly([p(0.83, 0.12), p(0.845, 0.75), p(0.965, 0.95), p(0.985, 0.12)], own(m, k ? T(0.8) : WHITE)); }
    if (q.near) { const w = own(m, T(0.12)); for (const t of [0.825, 0.985]) m.tube([A(t - 0.006), A(t + 0.006)], 0.22, 5, w); }
    const k = A(0.72), h = spot(eg_Д27.paper.held(q), 0, 1.46, 0.05); m.tube([k, [k[0] - 0.12, k[1] - 0.6, k[2] + 0.3], h], 0.06, 3, own(m, WHITE)); m.tube([A(0.71), A(0.73)], 0.24, 5, own(m, WHITE));
  },
};
// ось стрелы: 0 — остриё во льду, 1 — ушко
function ARROW(t) { return [mix(-2.6, 8.2, t), mix(2.4, 14.2, t), mix(0.4, 1.6, t)]; }

// ── eg_Ж14 ── барабан от колонны, на нём ведомость, на ведомости чаша. Выпита
const eg_Ж14 = {
  r: 7, eye: [0, 5, 0], hit: 'cup', soft: 1.8, lv: 0.035, before: 0.9, tag: q => low(q, 5, 2.8), tagAsh: q => low(q, 5, 2.8), feet: [[0, 0, 5.6]],
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 5).rotZ(0.075).rotX(0.03); const N = 18, H = 4.2, R = 5.8, sub = q.near ? 4 : 1, M = N * sub, st = soot(T(0.62), q), ids = Array.from({ length: N }, () => m.id()), chip = own(m, soot(T(0.8), q)), hurt = k => { const u = (k / M - 0.17) / 0.2; return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.6 : 0; }, P = Array.from({ length: M }, (_, k) => { const A = k / M * TAU, r = R - 0.42 * Math.sin(Math.PI * (k % sub) / sub) ** 0.7; return [Math.sin(A) * r, Math.cos(A) * r, hurt(k)]; }), up = P.map(([x, z, h], k) => { const d = 1 - h * (0.3 + 0.1 * roll(14, k)); return [x * d, H, z * d]; });
    // барабан: каннелюры острыми рёбрами; осел набок, и край сколот
    P.forEach(([x, z, h], k) => { const n = (k + 1) % M, [X, Z, g] = P[n], y0 = H - 2 * h * (0.8 + 0.4 * roll(15, k)), y1 = H - 2 * g * (0.8 + 0.4 * roll(15, n)); m.quad([x, -1.6, z], [X, -1.6, Z], [X, y1, Z], [x, y0, z], { ...st, id: ids[Math.floor(k / sub)] }); if (h || g) m.quad([x, y0, z], [X, y1, Z], up[n], up[k], chip); }); m.poly(up, own(m, soot(T(0.36), q)));
    page(m, q, pose(0.7, H + 0.14, 1.3, 0.12, FLAT), { w: 5.2, h: 6.6, curl: 0.1 }, { size: 0.42, lead: 0.7, top: 0.5, bottom: -1.6, left: -2.1, right: 2.1 }, (m, on) => { const a = own(m, INK); stroke(m, on, [[-2.2, -1.75], [0.2, -1.75]], 0.06, a); stampOn(m, on, 1.1, -2.15, 1.9, 1.5, -0.2, true); });
    // килик: ножка, широкая чаша, две ручки; внутри чёрная, на дне по кругу — ободок и последняя капля
    const a = kick(q, 0, 0.32) * 0.17 - 0.1 * kick(q, 0.32, 0.56) + 0.05 * kick(q, 0.56, 0.75); m.push().move(-1.1, H + 0.2, -0.9).rotY(0.35).move(a > 0 ? 1.4 : -1.4, 0, 0).rotZ(-a).move(a > 0 ? -1.4 : 1.4, 0, 0); const cl = soot(T(0.1), q), n = q.near ? 16 : 10; m.lathe([[1.5, 0], [1.4, 0.2], [0.45, 0.45], [0.4, 1], [1.2, 1.25], [2.7, 1.9], [3.35, 2.75], [3.2, 2.8]], n, { ...own(m, cl), smooth: true }); m.lathe([[3.2, 2.8], [2.5, 2], [1.35, 1.6]], n, { ...own(m, cl), smooth: true }); disc3(m, 0, 1.6, 0, 1.4, 1.4, n, own(m, cl)); if (q.near) { const k = own(m, soot(T(0.85), q, 0.7)); hoop3(m, 1.64, 1.3, 1.3, 0.13, n, k); hoop3(m, 1.64, 0.95, 0.95, 0.07, n, k); for (let i = 0; i < 5; i++) { const f = (t, r) => [Math.sin(t) * r + 0.2, 1.65, Math.cos(t) * r], A = -0.9 + 0.36 * i; m.quad(f(A, 0.62), f(A + 0.36, 0.62), f(A + 0.36, 0.62 - 0.16 * Math.sin((i + 1) / 5 * Math.PI)), f(A, 0.62 - 0.16 * Math.sin(i / 5 * Math.PI)), k); } }
    for (const s of [-1, 1]) m.tube([[s * 2.9, 2.15, -0.9], [s * 4.3, 2.75, -0.8], [s * 4.6, 2.95, 0], [s * 4.3, 2.75, 0.8], [s * 2.9, 2.15, 0.9]], 0.2, 5, own(m, cl)); if (q.near) { const b = own(m, soot(T(0.8), q)); for (let k = 0; k < n; k++) { const A = k / n * TAU, B = (k + 0.5) / n * TAU, P = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; m.quad(P(A, 2.98, 2.2), P(B, 2.98, 2.2), P(B, 3.14, 2.4), P(A, 3.14, 2.4), b); } } m.pop(); m.pop();
  },
};

// ── eg_Ж35 ── кружка для пожертвований на ножке: железо, замок, щель в крышке натёрта до блеска. Записка торчит
const eg_Ж35 = {
  r: 7, size: 6, eye: [0, 15.5, 0], hit: 'tin', soft: 1, lv: 0.045, before: 0.9, tag: { p: [2.6, 10.3, 2.8], yaw: 0.12, string: 0.8 }, tagAsh: { p: [2.6, 10.3, 2.8], yaw: 0.12, string: 0.8 }, feet: [[0, 0, 1.8]],
  build(m, q) {
    const iron = soot(T(0.24), q), dark = soot(T(0.12), q), shake = quiver(q, 0.03, 42, 5), dip = kick(q, 0, 0.3); m.push(); bed(m, q, 0, 0, 2); m.lathe([[2.4, -0.6], [2.4, 0.4], [1.2, 0.8], [0.55, 1.4], [0.5, 4.6], [0.8, 4.9], [0.8, 5.3], [0.5, 5.6], [0.5, 9], [1.4, 9.8]], 8, own(m, dark));
    m.move(0, 9.8, 0).rotZ(shake); const W = 3.3, D = 2.5, H = 5.6; m.box(-W, 0, -D, W, H, D, own(m, iron)); for (const y of [0, H - 0.7]) m.box(-W - 0.12, y, -D - 0.12, W + 0.12, y + 0.7, D + 0.14, own(m, dark)); m.box(-0.75, 0.7, D, 0.75, H - 0.7, D + 0.1, own(m, dark));
    // крышка домиком, скат к подошедшему; щель — на скате
    const h = 2.2, S = Math.hypot(h, D + 0.3), an = Math.atan2(h, D + 0.3); m.poly([[-W - 0.2, H, D + 0.3], [W + 0.2, H, D + 0.3], [W + 0.2, H + h, 0], [-W - 0.2, H + h, 0]], own(m, iron)); m.poly([[W + 0.2, H, -D - 0.3], [-W - 0.2, H, -D - 0.3], [-W - 0.2, H + h, 0], [W + 0.2, H + h, 0]], own(m, iron)); for (const s of [-1, 1]) m.tri([s * (W + 0.2), H, D + 0.3], [s * (W + 0.2), H, -D - 0.3], [s * (W + 0.2), H + h, 0], own(m, iron));
    m.push().move(0, H, D + 0.3).rotX(-(Math.PI / 2 - an)); m.quad([-2.3, S * 0.26, 0.04], [2.3, S * 0.26, 0.04], [2.3, S * 0.8, 0.04], [-2.3, S * 0.8, 0.04], own(m, soot(T(0.96), q, 0.6))); m.quad([-2, S * 0.44, 0.08], [2, S * 0.44, 0.08], [2, S * 0.62, 0.08], [-2, S * 0.62, 0.08], own(m, INK)); m.pop();
    // записка сложена вдвое и до конца не ушла
    page(m, q, pose(0.1, H + h * 0.53 + 1.35 - 0.7 * dip, (D + 0.3) * 0.47 + 0.35, 0.04, 0.26, 0.09), { w: 3.6, h: 4.4, curl: 0.12, fold: 0.18 }, { ink: 'hand', size: 0.46, lead: 0.7, top: 1.55, bottom: -0.7, left: -1.45, right: 1.5 });
    // замок
    m.push().move(0, H * 0.62, D + 0.3).rotZ(6 * shake); m.tube([[-0.5, -0.2, 0], [-0.5, 0.5, 0], [0, 0.95, 0], [0.5, 0.5, 0], [0.5, -0.2, 0]], 0.15, 4, own(m, soot(TIN, q))); m.box(-0.95, -1.75, -0.2, 0.95, -0.1, 0.35, own(m, soot(T(0.5), q))); m.box(-0.13, -1.25, 0.35, 0.13, -0.6, 0.38, own(m, INK)); m.pop(); m.pop();
  },
};

// ── eg_Ж81 ── конверт промёрз до хруста и стоит в сугробике, как поставили. Рядом бамбуковая лыжная палка
const eg_Ж81 = {
  r: 8, eye: [0, 5, 0], hit: 'shell', soft: 1.6, lv: 0.034, before: 0.8, tag: q => low(q, 6.6, 6, -0.2), tagAsh: q => low(q, 6.6, 6, -0.2), feet: [[0, 0, 3.6], [5.4, -1.6, 2.1]],
  build(m, q) {
    const up = (x, z) => 2 * Math.exp(-((x / 5.4) ** 2 + ((z + 0.6) / 2.9) ** 2)), y0 = q.ground(0, 0); snow(m, q, 0, 0, 10, 7.4, 0.5, 81, up, [[-4.6, 3.4, 3.4, 0.08], [1.2, 4.2, 4, 0.12], [-1.4, 5.3, 2.6, 0.1], [5, 3.2, 2.2, 0.2], [-6.6, 1.2, 2, -0.1]]); const s = quiver(q, 0.03, 70, 7);
    m.push().move(-0.4, y0 + 4.5, -0.1).rotY(-0.1).rotX(-0.09).rotZ(0.05 + s); m.box(-3.9, -2.8, -0.3, 3.9, 2.7, 0.02, own(m, T(0.8))); page(m, q, pose(0, -0.05, 0.05), { w: 7.8, h: 5.5, curl: 0 }, { ink: 'hand', size: 0.62, lead: 0.92, top: 0.4, bottom: -1.2, left: -2.9, right: 3, max: 2, text: 'ЕГО ВЕЛИЧЕСТВУ. ПЕРЕДАТЬ, ЕСЛИ НЕ ВЕРНУСЬ' }, (m, on) => { m.push().move(1.4, 1.65, 0.06).rotZ(0.16); const a = own(m, INK), f = face(0); stroke(m, f, [[-2.1, -0.62], [2.1, -0.62], [2.1, 0.62], [-2.1, 0.62], [-2.1, -0.62]], 0.12, a); patch(m, f, -1.8, 0.1, 1.2, 0.34, a); patch(m, f, -1.8, -0.36, 1.75, -0.12, a); m.pop(); if (q.open >= 0) { const c = own(m, INK), k = Math.min(1, q.open / 0.14), L = [[-3.9, 1.1], [-2.7, 0.6], [-2.2, 1], [-1.1, 0.35]].map(([x, y]) => [-3.9 + (x + 3.9) * k, y]); stroke(m, on, L, 0.09, c); } });
    // снег лёг шапкой по верхнему краю; справа его сдуло
    { const a = own(m, SNOW(q)), X = [-4, -3.2, -2.2, -1.1, 0.1, 1.1, 1.9], Y = [0.25, 0.75, 0.95, 0.7, 0.85, 0.5, 0.12]; for (let k = 0; k < 6; k++) { m.quad([X[k], 2.5, 0.22], [X[k + 1], 2.5, 0.22], [X[k + 1], 2.66 + Y[k + 1], 0.05], [X[k], 2.66 + Y[k], 0.05], a); m.quad([X[k + 1], 2.5, -0.5], [X[k], 2.5, -0.5], [X[k], 2.66 + Y[k], 0.05], [X[k + 1], 2.66 + Y[k + 1], 0.05], a); } } m.pop();
    if (q.open >= 0 && q.near) { const a = own(m, PAPER); for (let k = 0; k < 7; k++) { const t = (q.open - 0.05 * k) / 0.5; if (t < 0 || t > 1) continue; const x = -3.4 + 6 * roll(83, k); m.push().move(x, y0 + 7.2 - 4.6 * t * t, 0.4 + 0.6 * t); m.box(-0.1, -0.1, -0.1, 0.1, 0.1, 0.1, a); m.pop(); } }
    // палка: бамбук с коленцами, кольцо с ремешками, петля
    m.push().move(5.6, q.ground(5.6, -1.6), -1.6).rotZ(-0.13).rotX(-0.05); const b = q.ash ? T(0.04) : T(0.6), L = q.ash ? 5.4 : 18; m.tube([[0, -1.6, 0], [0, L, 0]], u => 0.24 - 0.04 * u, 6, own(m, b)); if (!q.ash) { const k = own(m, T(0.2)); for (const y of [4.4, 7.6, 10.6, 13.4]) m.lathe([[0.24, y - 0.09], [0.33, y], [0.24, y + 0.09]], 6, k); m.box(-0.28, 15.2, -0.28, 0.28, 18.1, 0.28, own(m, T(0.16))); m.tube([[0.1, 17.2, 0.2], [0.9, 16.4, 0.6], [1.1, 14.6 + sway(q, 0.1, 1), 0.7], [0.5, 14.2 + sway(q, 0.1, 1), 0.5], [0.1, 16.4, 0.3]], 0.1, 3, own(m, T(0.2))); }
    { const o = own(m, q.ash ? T(0.04) : T(0.5)), y = 1.5, n = 12; m.tube(Array.from({ length: n + 1 }, (_, k) => [Math.sin(k / n * TAU) * 2, y + 0.12 * Math.sin(k), Math.cos(k / n * TAU) * 2]), 0.17, 4, o); const c = own(m, T(0.16)); for (const [x, z] of [[1, 0], [0, 1]]) m.tube([[x * 2, y, z * 2], [0, y + 0.5, 0], [-x * 2, y, -z * 2]], 0.09, 3, c); } m.pop();
  },
};

// ── cv_письмо_в_клетку ── шпала. На ней конверт, прижат куском угля. Вещь не отвечает
const cv = {
  r: 11, size: 8, eye: [0, 2.5, 0], before: 0.6, tag: q => low(q, 6.8, 1.6), tagAsh: q => low(q, 8.4, 2), feet: q => (q.ash ? [] : [[-11, 0, 2.2], [-7.4, 0, 2.2], [-3.7, 0, 2.2], [0, 0, 2.2], [3.7, 0, 2.2], [7.4, 0, 2.2], [11, 0, 2.2]]),
  build(m, q) {
    m.push(); bed(m, q, 0, 0, 9).rotY(0.06); const y = q.ash ? 0.16 : 2.3;
    if (!q.ash) { cut(m, [[-13.5, -1.2], [13.5, -1.2], [13.6, 1.4], [13.3, 2.25], [-13.2, 2.25], [-13.6, 1.3]], -1.9, 1.9, T(0.16)); m.quad([-13.2, 2.27, 1.9], [13.3, 2.27, 1.9], [13.3, 2.27, -1.9], [-13.2, 2.27, -1.9], own(m, T(0.3))); if (q.near) { const k = own(m, INK); for (const [x, z, l] of [[-12.9, 0.7, 5.2], [-13, -0.5, 3.4], [9, 0.9, 4.2], [10.2, -0.8, 3], [-5.6, -1.2, 3], [3.4, 1.3, 3.8], [-6.4, 0.9, 2.4]]) m.box(x, 2.27, z, x + l, 2.29, z + 0.13, k); } }
    else { const a = own(m, T(0.04)); for (let k = 0; k < 9; k++) { const x = -12 + 3 * k + 1.2 * roll(7, k); m.push().move(x, 0, 0.7 * (roll(8, k) - 0.5)).rotY(0.5 * (roll(9, k) - 0.5)); m.box(-1.3, -0.3, -0.9 + 0.4 * roll(10, k), 1.2, Math.abs(x) < 5 ? 0.1 : 0.25 + 0.4 * roll(11, k), 0.8, a); m.pop(); } }
    // подкладки от рельса и костыли
    for (const x of [-9, 9]) { m.push().move(x, y, 0).rotY(q.ash ? 0.5 * Math.sign(x) : 0); m.box(-1.9, 0, -1.6, 1.9, 0.34, 1.6, own(m, soot(T(0.7), q))); const k = own(m, soot(T(0.2), q)); for (const [a, b] of [[-1.35, 0.9], [1.35, -0.9]]) { m.box(a - 0.28, 0.3, b - 0.28, a + 0.28, q.ash ? 0.5 : 0.95, b + 0.28, k); m.box(a - 0.42, q.ash ? 0.5 : 0.95, b - 0.34, a + 0.42, q.ash ? 0.7 : 1.15, b + 0.34, k); } m.pop(); }
    const p = pose(0.2, y + 0.16, 0.35, -0.13, FLAT); page(m, q, { ...p, p: [1.7, y + 0.1, 0.1], yaw: -0.02 }, { w: 4.8, h: 3.2, curl: 0.02 }, null, (m, on) => { const a = own(m, INK); if (q.near) { for (let x = -2.1; x < 2.4; x += 0.42) stroke(m, on, [[x, -1.6], [x, 1.6]], 0.035, a, 0.02); for (let z = -1.4; z < 1.6; z += 0.42) stroke(m, on, [[-2.4, z], [2.4, z]], 0.035, a, 0.02); } });
    page(m, q, { ...p, p: [0, y + 0.2, 0.4] }, { w: 6.2, h: 4.2, curl: 0.05 }, null, (m, on) => { const a = own(m, INK); stroke(m, on, [[1.9, 0.6], [2.75, 0.6], [2.75, 1.75], [1.9, 1.75], [1.9, 0.6]], 0.08, a); hoop(m, 1.7, 1.0, on(1.7, 1)[2] + 0.06, 0.95, 0.11, q.near ? 12 : 8, a); patch(m, on, 1, 0.9, 2.4, 1.12, a, 0.06); for (const [z, l] of [[-0.35, 2.7], [-0.85, 1.9], [-1.35, 2.7]]) stroke(m, on, q.near ? [[0, z], [0.5, z + 0.14], [0.9, z - 0.1], [1.4, z + 0.12], [Math.min(l, 1.9), z]] : [[0, z], [l, z]], 0.1, a); });
    m.push().move(-1.35, y + 0.24, 0.35).rotY(0.7); coal(m, 1.5, 1.8, 58, 7); m.pop(); m.pop();
  },
};

export const THINGS = { l2, l18, l44, l47, l61, l70, l78, l89, l91, l93, l94, l95, l96, l97, l98, l100, l101, eg_В6, eg_Д27, eg_Ж14, eg_Ж35, eg_Ж81, cv_письмо_в_клетку: cv };
