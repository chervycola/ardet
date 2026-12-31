// ЗАПИСКИ, группа C: посуда, еда, быт (scraps.js — поля вещи; scrapkit.js — чем лепить; weave/NOTES_3D_2026-12-30.md — что это и что её держит)
//   Вещи мелкие, поэтому взяты крупнее настоящих в два — два с половиной раза, и у каждой свой очерк с тридцати единиц. Стекло пустое: видно ободком, краями и бликом (glass). Слова на вещах — только из текста этой записки.
import { buildCat as walking, POSE, blend } from './way_cat.js';
import { C, PAPER, INK, WOOD, OLD, IRON, TIN, T, TAU, FLAT, cl, mix, smooth, pose, write, patch, stroke, stampOn, nail, rock, cinders, kick, done, sway, soot, roll } from './scrapkit.js';
import { Mesh, spline } from './mesh.js';
import { setType } from './type.js';
import { GLYPH, wideOf } from './wallfont.js';
import { AIR } from './skyair.js';
import { hair, dropAt, ringAt } from './skydrop.js';

// ── ОБЩЕЕ ── bone, ink — сплошные краски своим номером; own — та же краска, свой номер; back — ответ сделан и к сроку R ушёл назад: вещь возвращается сама
const bone = m => ({ ...PAPER, id: m.id() }), ink = m => ({ ...INK, id: m.id() }), own = (m, o) => ({ ...o, id: m.id() }), SAND = { tone: 0.5, code: C.GROUND, emis: 0 }, DAMP = { tone: 0, code: C.GROUND, emis: 0.003 };
// (взялись снова, пока она ещё не вернулась, — идёт с того места, где была: mem.from)
const back = (q, a, b, R) => { const M = q.mem || {}, v = q.open < 0 ? 0 : mix(M.from || 0, 1, done(q, a, b)) * (1 - done(q, R - 1.2, R - 0.2)); M.was = v; return v; };
// уклон земли под точкой: лист лежит по ней, вещь стоит по ней же (k — насколько)
const slope = (q, x, z, e = 2.2) => { const g = q.ground, a = (g(x + e, z) - g(x - e, z)) / (2 * e), b = (g(x, z + e) - g(x, z - e)) / (2 * e), l = Math.hypot(a, b); return [Math.atan(l), l > 1e-4 ? Math.atan2(-a, -b) : 0]; };
const laid = (q, x, z, yaw = 0, up = 0.16) => { const [a, d] = slope(q, x, z); return { p: [x, q.ground(x, z) + up, z], yaw: d, pitch: FLAT + a, roll: yaw - d, lies: true }; };
const stand = (m, q, x, z, yaw = 0, k = 1) => { const [a, d] = slope(q, x, z); return m.move(x, q.ground(x, z), z).rotY(d).rotX(a * k).rotY(yaw - d); };
// узел бирки — на самой вещи (до грани — не дальше 0,4). down — лежит на земле: узел у края вещи, картонка — куда смотрит yaw; stood — точка вещи, поставленной stand: на склоне она уходит вместе с ней
const down = (q, x, z, yaw = 0, more) => ({ p: [x, q.ground(x, z) + 0.14, z], yaw: yaw - 0.35, lies: true, ...more }), stood = (q, x, z, p, yaw = 0) => stand(new Mesh(), q, x, z, yaw).V(...p);
// droop — край листа свесился: ниже y0 — вниз
const droop = (y0, k = 0.12) => (x, y) => (y < y0 ? -k * (y0 - y) ** 2 : 0.012 * y * y);
// бока круглого: x — по дуге, y — вверх; r — радиус на высоте y
const round = (r, a0 = 0) => (x, y, up = 0) => { const R = typeof r === 'function' ? r(y) : r, a = a0 + x / R; return [Math.sin(a) * (R + up), y, Math.cos(a) * (R + up)]; };
const flat = (x, y, up = 0) => [x, y, up];
// пятно на гнутом листе — клетками, чтобы не висело доской над прогибом; disc — кружок
const cover = (m, on, x0, y0, x1, y1, o, up = 0.035, nx = 4, ny = 3) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) patch(m, on, mix(x0, x1, i / nx), mix(y0, y1, j / ny), mix(x0, x1, (i + 1) / nx), mix(y0, y1, (j + 1) / ny), o, up); };
const disc = (m, on, x, y, rx, ry, o, up = 0.05, n = 8) => m.poly(Array.from({ length: n }, (_, i) => on(x + Math.cos(i / n * TAU) * rx, y + Math.sin(i / n * TAU) * ry, up)), o);
// буквы рукой (прописи wallfont.js): ломаные в своих мерах, рост h; step — на сколько дробить, если поверхность круглая; dash — стежками
function hand(m, on, s, { x = 0, y = 0, h = 1, w = 0.12, o = ink(m), gap = 1.3, slant = 0.08, up = 0.05, step = 0, dash = 0, seed = 1, sx = 1 } = {}) {
  const k = h / 6, L = []; let u = 0; for (const [i, ch] of [...s].entries()) { const g = GLYPH[ch]; if (!g) { u += 2.8; continue; } const dy = 0.7 * (roll(seed, i) - 0.5); for (const l of g) { const P = []; for (let j = 0; j < l.length; j += 2) P.push([(u + l[j] + l[j + 1] * slant) * k * sx, (l[j + 1] + dy) * k]); L.push(P); } u += wideOf(g) + gap; }
  const W = (u - gap) * k * sx; for (const P of L) { let Q = P.map(([a, b]) => [x - W / 2 + a, y + b]); const d = dash || step; if (d) { const R = [Q[0]]; for (let i = 1; i < Q.length; i++) { const [a, b] = [Q[i - 1], Q[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = 1; j <= n; j++) R.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]); } Q = R; }
    if (dash) for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]]; stroke(m, on, [[mix(a[0], b[0], 0.1), mix(a[1], b[1], 0.1)], [mix(a[0], b[0], 0.82), mix(a[1], b[1], 0.82)]], w, o, up); } else stroke(m, on, Q, w, o, up); }
  return W;
}
// рамка на листе
const frame = (m, on, w, h, t = 0.09, o = ink(m), up) => stroke(m, on, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]], t, o, up);
// яйцо: полуоси a, b, c
const EGG = [[0, -1], [0.5, -0.87], [0.87, -0.5], [1, 0], [0.87, 0.5], [0.5, 0.87], [0, 1]], EGG5 = [[0, -1], [0.72, -0.69], [1, 0], [0.72, 0.69], [0, 1]];
const egg = (m, x, y, z, a, b, c, o, n = 8, fine = true) => m.push().move(x, y, z).scale(a, b, c).lathe(fine ? EGG : EGG5, n, { smooth: true, ...o }).pop();

// ── СТЕКЛО ── тело вращения prof ([[r, y], …] снизу вверх) пустое: ободок, донце, два края — там, где их видит гость, — и блик. at — где стоит в осях вещи
function glass(m, q, prof, { at = [0, 0], n = q.near ? 18 : 10, w = 0.13, o = bone(m), glint = 1, base = 0.16, rim = 0.2, gl = [[0.24, 0.66, 0], [0.42, 0.58, 0.17]] } = {}) {
  const A = Math.atan2(q.ex - at[0], q.ez - at[1]), [r0, y0] = prof[0], [r1, y1] = prof[prof.length - 1], S = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < prof.length; i++) { const a = A + s * Math.PI / 2, [ra, ya] = prof[i], [rb, yb] = prof[i + 1]; m.quad(S(a, ra - w, ya), S(a, ra, ya), S(a, rb, yb), S(a, rb - w, yb), o); }
  m.lathe([[r1, y1 - rim], [r1 + 0.04, y1]], n, { ...o, smooth: true }); m.lathe([[r0, y0], [r0, y0 + base]], n, { ...o, smooth: true });
  if (glint) { const g = own(m, PAPER), P = (u, a) => { let i = 0; const y = mix(y0, y1, u); while (i < prof.length - 2 && y > prof[i + 1][1]) i++; const [ra, ya] = prof[i], [rb, yb] = prof[i + 1]; return S(A - 0.72 + a, mix(ra, rb, (y - ya) / (yb - ya || 1)) + 0.03, y); }; for (const [u0, u1, a] of gl) m.quad(P(u0, a), P(u0, a + 0.075), P(u1, a + 0.075), P(u1, a), g); }
}
// пар, дым и пыль: точками кости, без контура; днём гуще, чем земля, ночью реже. haze — краска; puff — клуб лицом к гостю; wisps — вьющиеся ленты: тают шириной, а не краской
const haze = (m, q, k = 1) => ({ tone: 0, code: C.GROUND, emis: (q.night ? 0.42 : 0.84) * k, id: m.id() });
const puff = (m, q, x, y, z, a, b, o) => { const A = Math.atan2(q.ex - x, q.ez - z), c = Math.cos(A), s = Math.sin(A); m.poly(Array.from({ length: 7 }, (_, i) => { const t = i / 7 * TAU + x * 3, r = 0.82 + 0.3 * roll(i, Math.round(y * 3)), u = Math.cos(t) * a * r; return [x + u * c, y + Math.sin(t) * b * r, z - u * s]; }), o); };
function wisps(m, q, x, y, z, { n = 2, h = 6, w = 0.4, v = 0.3, k = 1 } = {}) {
  const A = Math.atan2(q.ex - x, q.ez - z), c = Math.cos(A), s = Math.sin(A), N = 16, ph = (q.calm ? 0.4 : q.t * v) * TAU; for (let i = 0; i < n; i++) { const o = haze(m, q), X = u => (i - (n - 1) / 2) * 0.7 * w * 2 + (0.12 + 0.75 * u) * Math.sin(u * 7.5 - ph + i * 2.3) + 0.35 * u * Math.sin(u * 13 - ph * 1.6 + i) + (q.wx || 0) * u * u * 2, E = u => k * w * Math.sin(Math.PI * cl(u)) ** 0.55 * (0.45 + 0.55 * Math.sin(u * 5.2 - ph * 0.8 + i * 1.7) ** 2) * (1 - 0.35 * u), P = (u, e) => [x + (X(u) + e) * c, y + h * (1 - 0.14 * i) * u, z - (X(u) + e) * s];
    for (let j = 0; j < N; j++) { const a = j / N, b = (j + 1) / N, e = E(a), f = E(b); if (e + f > 0.02) m.quad(P(a, -e), P(a, e), P(b, f), P(b, -f), o); } }
}

// ── l16 ── уличная колонка: рычаг, носик, сухое ведро, а в землю уходит не труба, а кабель. Отчёт стоит в ведре
const PUMP = [2, -2.6, -0.2], PAIL = [-0.7, 3.2];
const l16 = {
  r: 9, eye: [0, 7.6, 1], reach: 66, hit: 'iron', soft: 1.5, before: 0.95, tag: q => ({ p: [0.35, 3.12 + q.ground(...PAIL), 6.62], yaw: 0.06, string: 0.8 }), tagAsh: q => ({ p: [0.35, 3.12 + q.ground(...PAIL), 6.62], yaw: 0.06, string: 0.8 }), feet: [[2, -2.6, 3], [-0.7, 3.2, 3.6]],
  paper: { look: { w: 4.6, h: 6.4, curl: 0.4 }, words: { size: 0.5, lead: 0.76 }, held: pose(-2.1, 7.1, 2.9, 0.16, -0.22, 0.17), ash: pose(-2.1, 7.1, 2.9, 0.16, -0.22, 0.17) },
  build(m, q) {
    const g = q.ground, k = kick(q, 0, 0.75), near = q.near, o = soot(IRON, q), lit = soot(T(0.42), q), n = near ? 12 : 7, [px, pz, yaw] = PUMP;
    m.push().move(px, g(px, pz), pz); m.lathe([[2.7, -1.2], [2.7, 0.7], [2, 1.1]], 8, own(m, soot(T(0.24), q))); m.push().rotY(yaw); m.lathe([[1.5, 1], [1.5, 9.6]], n, { smooth: true, ...own(m, o) }); m.lathe([[1.5, 9.4], [1.95, 9.8], [1.95, 10.8], [1.5, 11.2]], n, { smooth: true, ...own(m, lit) }); m.lathe([[1.5, 11], [1.5, 13.2], [1.9, 13.5], [1.8, 14.2], [1.1, 15.1], [0, 15.4]], n, { smooth: true, ...own(m, o) });
    m.tube([[0, 10.3, 1], [0, 10.9, 2.8], [0, 10.7, 4.8], [0, 9.8, 6.1], [0, 9.1, 6.3]], 0.6, near ? 7 : 5, own(m, o)); m.push().move(0, 8.8, 6.32); m.lathe([[0.78, 0], [0.78, 0.55]], near ? 8 : 5, { ...own(m, lit), cap: 'd' }); m.pop();
    // рычаг: на оси под шапкой, конец — шариком; нажали — пошёл вниз и вернулся
    m.push().move(0, 14, 0).rotZ(0.3 - 0.62 * k); m.tube([[-1.7, 0, 0.5], [0.4, 0.3, 1], [3.4, 0.5, 1], [7.2, 0.1, 1]], u => mix(0.5, 0.36, u), near ? 5 : 4, own(m, o)); egg(m, 7.6, 0, 1, 0.8, 0.8, 0.8, own(m, lit), near ? 8 : 5, false); m.pop(); m.pop();
    // кабель вместо трубы: гибкий, лёг петлёй и ушёл в землю
    const G = (x, z, y) => [x, g(x + px, z + pz) - g(px, pz) + y, z], P = [[1.2, 2.6, 0], [2.8, 2.8, 0.2], [4.6, 1.8, 0.8], G(6.6, 2.2, 0.62), G(8.6, 3.9, 0.6), G(8.8, 6.4, 0.6), G(6.9, 7.7, 0.62), G(5, 6.6, 0.7), G(5.2, 4.6, 1.3), G(7.4, 3.6, 1.75), G(10, 4.2, 0.9), G(11.8, 5.4, -1.2)]; m.tube(spline(P, near ? 3 : 1), q.ash ? 0.2 : 0.56, near ? (q.ash ? 5 : 7) : 4, { ...own(m, q.ash ? T(0.42) : T(0.1)), hatch: q.ash ? 0 : 'along' });
    m.push().move(1.4, 2.6, 0).rotZ(-Math.PI / 2); m.lathe([[1.1, -0.2], [1.1, 0.8], [0.7, 1.2]], near ? 8 : 5, own(m, lit)); m.pop(); m.push().move(...G(11.3, 5.1, 0)); m.lathe([[1.5, -0.4], [1.1, 0.35], [0.5, 0.6]], near ? 9 : 5, { smooth: true, ...own(m, { tone: 0.3, code: C.GROUND, emis: 0 }) }); m.pop(); m.pop();
    // ведро: сухое, дужка лежит на краю
    const b = near ? 16 : 9; m.push().move(PAIL[0], g(...PAIL), PAIL[1]); m.lathe([[2.3, 0], [3.2, 5.7]], b, { smooth: true, ...own(m, soot(TIN, q)) }); m.lathe([[3.1, 5.6], [2.3, 0.7], [0, 0.6]], b, { smooth: true, ...own(m, T(0.07)) }); m.lathe([[3.2, 5.4], [3.38, 5.5], [3.38, 5.85], [3.15, 5.95]], b, { smooth: true, ...own(m, soot(T(0.8), q)) }); m.tube([[-3.35, 5.5, 0.3], [-2.9, 4.2, 2.1], [-1.4, 3.3, 3.2], [1, 3.1, 3.3], [2.7, 4, 2.2], [3.35, 5.5, 0.3]], 0.13, near ? 4 : 3, own(m, soot(IRON, q))); if (near) for (const y of [2, 3.9]) m.lathe([[2.3 + 0.158 * y + 0.03, y], [2.3 + 0.158 * y + 0.05, y + 0.12]], b, ink(m)); m.pop();
    // капля: набухла, сорвалась — мимо листа
    if (q.open >= 0.05 && q.open < 1.05) { const t = q.open - 0.42, y0 = 8.5 + g(px, pz), y = t < 0 ? y0 : y0 - 45 * t * t, s = t < 0 ? 0.12 + 0.36 * smooth((q.open - 0.05) / 0.35) : 0.42, X = px + Math.sin(yaw) * 6.32, Z = pz + Math.cos(yaw) * 6.32; if (y > g(...PAIL) + 0.8) { m.push().move(X, y, Z).scale(s * 0.8, s * (t > 0.05 ? 1.7 : 1.1), s * 0.8); m.lathe([[0, -1], [0.8, -0.6], [1, 0], [0.5, 0.8], [0, 1.4]], 7, { smooth: true, ...bone(m) }); m.pop(); } }
  },
};

// ── l19 ── мешок, из него — крышки горкой и дорожкой. На мешке ярлык: сколько. Тронешь — съедут ещё две и останутся
const HEAP = [4.4, 1.6], heapY = (x, z) => 2.6 * Math.max(0, 1 - Math.hypot((x - HEAP[0]) / 5.2, (z - HEAP[1]) / 4.2)) ** 0.9;
function crown(m, x, y, z, s, { near, a = 0, tilt = 0, dir = 0, up = true, o }) {
  m.push().move(x, y, z).rotY(dir).rotX(tilt).rotY(a); const n = near ? 14 : 7, P = Array.from({ length: n }, (_, i) => { const A = i / n * TAU, r = s * (near && i % 2 ? 0.84 : 1); return [Math.sin(A) * r, 0.16, Math.cos(A) * r]; }), id = m.id(); m.poly(P, { ...o, id });
  if (near) { if (up) m.poly(P.map(([u, , w]) => [u * 0.62, 0.2, w * 0.62]).filter((_, i) => i % 2), own(m, o)); else m.poly(P.map(([u, , w]) => [u * 0.74, 0.2, w * 0.74]).filter((_, i) => i % 2), ink(m)); } m.pop();
}
const l19 = {
  r: 11, eye: [1, 2.4, 1.4], hit: 'chain', soft: 1.6, lv: 0.035, before: 0.8, onOpen({ mem }) { mem.k = Math.min(8, (mem.k || 0) + 1); }, tag: q => down(q, -10, -0.4, -0.05), tagAsh: q => down(q, -5.5, 2.5, -0.75), feet: q => (q.ash ? [] : [[-5.4, -1.4, 3.4], [-1.6, -0.6, 2.6]]),
  paper: { look: { w: 5, h: 3.4, curl: 0.12 }, words: null, held: q => pose(-4.4, 3.65 + q.ground(-4.4, -1), 2.35, -0.16, -0.42, 0.05), ash: q => laid(q, -3, 2.2, 0.2, 0.3),
    draw(m, on, q) { frame(m, on, 4.4, 2.8, 0.1); setType(m, (u, v, n) => on(u, v, n), '347', ink(m), { face: 'poster', h: 1.75, x: 0, y: -0.62, align: 'c', n: 0.05 }); patch(m, on, -1.6, -1.05, 1.6, -0.88, ink(m)); } },
  build(m, q) {
    const g = q.ground, near = q.near, tone = i => { const r = roll(7, i); return r < 0.62 ? (q.ash ? T(0.4) : PAPER) : r < 0.84 ? soot(T(0.5), q, 0.6) : T(0.12); };
    // мешок лежит на боку, горловиной к горке
    if (!q.ash) { const A = [[-9.4, 1.4, -2.6, 0.5], [-8.8, 2, -2.4, 2.2], [-6.8, 2.5, -1.9, 3], [-4, 2.55, -1.2, 3.15], [-1.4, 2.2, -0.5, 2.7], [0.2, 1.75, 0, 2.05], [1.6, 1.7, 0.4, 2.35]], n = near ? 14 : 8, yaw = 0.27, s = [-Math.sin(yaw), Math.cos(yaw)], ring = (P, k = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = 1 + 0.07 * Math.sin(a * 5 + P[0] * 1.7), u = Math.cos(a) * P[3] * 1.12 * w * k, v = Math.sin(a) * P[3] * 0.92 * w * k; return [P[0] - s[0] * u * 0.3, g(P[0], P[2]) + Math.max(0.02, P[1] + v), P[2] + u]; });
      m.loft(A.map(P => ring(P)), { ...own(m, T(0.5)), cap: 'a' }); m.loft([ring(A[6]), ring([1.9, 1.7, 0.5, 2.6]), ring([1.5, 1.7, 0.4, 2.7])], own(m, T(0.62))); const dark = ring(A[6], 0.94).map(([x, y, z]) => [x - 0.1, y, z]); m.poly(dark, ink(m)); m.poly(dark.slice().reverse(), ink(m));
      m.tube([[-9, g(-9, -2.4) + 3.6, -1.6], [-9.7, g(-9, -2.4) + 2, -1.4], [-9.75, g(-9.75, -1.1) + 0.7, -1.1], [-10, g(-10, -0.4) + 0.14, -0.4]], 0.13, 3, own(m, IRON)); } else { m.push().move(-5, g(-5, -1), -1); cinders(m, 3.4, 6); m.pop(); }
    // горка и дорожка
    const N = near ? 58 : 24, S = near ? 0.72 : 1; for (let i = 0; i < N; i++) { const a = roll(3, i) * TAU, d = Math.sqrt(roll(4, i)), x = HEAP[0] + Math.sin(a) * d * 5, z = HEAP[1] + Math.cos(a) * d * 4; crown(m, x, g(x, z) + heapY(x, z) + 0.05 * (i % 3), z, S, { near, a: i, tilt: 0.28 + 0.5 * roll(5, i), dir: Math.atan2(x - HEAP[0], z - HEAP[1]), up: roll(6, i) < 0.6, o: tone(i) }); }
    for (let i = 0; i < (near ? 13 : 7); i++) { const u = (i + 0.6) / (near ? 13 : 7), x = mix(7.2, 13.6, u) + 1.6 * (roll(8, i) - 0.5), z = mix(3.4, 9.4, u * u) + 2.4 * (roll(9, i) - 0.5); crown(m, x, g(x, z) + 0.04, z, S, { near, a: i, tilt: 0.1 * roll(5, i + 90), dir: i, up: roll(6, i + 90) < 0.5, o: tone(i + 90) }); }
    { const id = m.id(), n = 9, R = (k, y) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, x = HEAP[0] + Math.sin(a) * 4.6 * k, z = HEAP[1] + Math.cos(a) * 3.7 * k; return [x, g(x, z) + y, z]; }), A = R(1, -0.1), B = R(0.55, 1.05), D = R(0.15, 2.1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(A[i], A[j], B[j], B[i], { ...T(0.1), id }); m.quad(B[i], B[j], D[j], D[i], { ...T(0.1), id }); } m.poly(D, { ...T(0.1), id }); }
    // съехавшие: каждый раз две
    const k = (q.mem && q.mem.k) || 0; for (let j = 0; j < 2 * k; j++) { const last = q.open >= 0 && j >= 2 * (k - 1), u = last ? smooth((q.open - 0.05 - 0.16 * (j % 2)) / 0.62) : 1, X = 9 + 5.4 * roll(11, j), Z = 4.6 + 5 * roll(12, j), x = mix(HEAP[0] + 0.4, X, u), z = mix(HEAP[1] + 0.3, Z, u); crown(m, x, g(x, z) + Math.max(heapY(x, z) + 0.2, 0.05) + 0.5 * Math.abs(Math.sin(u * 9)) * (1 - u), z, S, { near: true, a: u * 5 + j, tilt: 1.5 * Math.sin(u * Math.PI), dir: 1, up: j % 2 === 0, o: tone(j + 200) }); }
  },
};

// ── l22 ── плоская жестянка, крышка откинута. Внутри песок, с верхом
const l22 = {
  r: 7, eye: [0, 4, 0], reach: 66, hit: 'tin', soft: 2.2, lv: 0.03, before: 0.9, rest: 5, tag: q => ({ p: stood(q, 0, 0, [-2.62, 2.42, 4.28], 0.12), yaw: -0.45, string: 0.42 }), tagAsh: q => ({ p: stood(q, 0, 0, [-2.62, 2.42, 4.28], 0.12), yaw: -0.45, string: 0.42 }), feet: [[0, 0, 4]],
  build(m, q) {
    const g = q.ground, near = q.near, n = near ? 24 : 12, base = g(0, 0); m.push(); stand(m, q, 0, 0, 0.12);
    m.lathe([[4.5, -0.2], [4.6, 0.1], [4.6, 2.2]], n, { smooth: true, ...own(m, soot(TIN, q)) }); m.lathe([[4.6, 2], [4.84, 2.1], [4.84, 2.45], [4.5, 2.5]], n, { smooth: true, ...own(m, soot(T(0.8), q)) }); if (near) m.lathe([[4.63, 1], [4.63, 1.15]], n, ink(m));
    // песок с верхом: гребень и рябь
    const H = (x, z) => 2.3 + 1.9 * Math.max(0, 1 - Math.hypot((x - 0.5) / 4.6, (z + 0.6) / 4.4)) ** 1.15, R = 4.45, K = near ? 5 : 3, id = m.id(), P = (i, j) => { const a = i / n * TAU, r = R * j / K, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, j === K ? 2.25 : H(x, z), z]; }; for (let j = 0; j < K; j++) for (let i = 0; i < n; i++) j ? m.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), { ...SAND, id }) : m.tri(P(i, 0), P(i, 1), P(i + 1, 1), { ...SAND, id });
    if (near) { const a = ink(m), on = (x, z, u = 0) => [x, H(x, z) + 0.07 + u, z]; for (const [z0, x0, x1] of [[1.1, -2.7, 0.9], [2.1, -1.3, 2.6], [3, -1.9, 1], [0.2, 0.9, 3.4]]) { const L = []; for (let i = 0; i <= 8; i++) { const x = mix(x0, x1, i / 8); L.push([x, z0 + 0.22 * Math.sin(x * 2.1 + z0)]); } stroke(m, on, L, 0.07, a, 0); } for (let i = 0; i < 26; i++) { const t = roll(1, i) * TAU, r = 3.9 * Math.sqrt(roll(2, i)), x = Math.sin(t) * r, z = Math.cos(t) * r; patch(m, on, x, z, x + 0.13, z + 0.1, a, 0); } }
    // крышка: петля сзади, изнутри наклейка с её словами
    m.push().move(0, 2.4, -4.7).rotX(-0.3); const L = 4.75, round1 = (r, z, o, k = n) => m.poly(Array.from({ length: k }, (_, i) => { const a = i / k * TAU; return [Math.sin(a) * r, L + Math.cos(a) * r, z]; }).reverse(), o), rim = own(m, soot(TIN, q)); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, Q = (t, r, z) => [Math.sin(t) * r, L + Math.cos(t) * r, z]; m.quad(Q(a, L, 0), Q(b, L, 0), Q(b, L, 0.8), Q(a, L, 0.8), rim); }
    round1(L, 0, own(m, soot(T(0.5), q))); round1(L, 0.05, own(m, soot(T(0.22), q))); round1(L * 0.88, 0.12, bone(m)); m.box(-1, -0.3, -0.25, 1, 0.3, 0.3, own(m, IRON));
    const on = (u, v, d = 0) => [u, L + v, 0.16 + d], a = ink(m); if (near) { const Q = []; for (let k = 0; k <= 24; k++) Q.push([Math.sin(k / 24 * TAU) * 3.85, Math.cos(k / 24 * TAU) * 3.85]); stroke(m, on, Q, 0.08, a, 0.02); setType(m, on, 'СПЕЦИЯ', a, { face: 'poster', h: 1.6, x: 0, y: 0.4, align: 'c', fit: 5.9, n: 0.03 }); setType(m, on, 'ПРОДЛЕВАЕТ ЖИЗНЬ', a, { face: 'sign', h: 0.58, x: 0, y: -0.78, align: 'c', fit: 5.6, n: 0.03 }); setType(m, on, 'ХРАНИТЬ', a, { face: 'sign', h: 0.46, x: 0, y: -1.66, align: 'c', n: 0.03 }); setType(m, on, 'В СУХОМ МЕСТЕ', a, { face: 'sign', h: 0.46, x: 0, y: -2.4, align: 'c', n: 0.03 }); }
    else { patch(m, on, -2.9, 0.4, 2.9, 1.9, a, 0.03); patch(m, on, -2.7, -0.8, 2.7, -0.3, a, 0.03); patch(m, on, -1.7, -2.1, 1.7, -1.6, a, 0.03); } m.pop(); m.pop();
    // сыплется через край, а меньше не стало
    const F = 6.4, grow = 0.35 * back(q, 0.1, 1.2, 5); m.push().move(1.5, g(1.5, F) - 0.05, F); m.lathe([[2.3 + grow, 0], [1.2 + grow * 0.6, 0.6 + grow], [0, 1.15 + grow * 1.4]], near ? 11 : 7, { smooth: true, ...own(m, SAND) }); m.pop();
    const k = kick(q, 0, 1.7); if (k > 0) { const o = bone(m); for (let i = 0; i < 44; i++) { const u = (q.open * 1.9 + i / 44 + roll(1, i) * 0.2) % 1, w = 2.1 * (roll(2, i) - 0.5), x = 1.5 + w * (0.55 + 0.8 * u), z = 4.8 + 1.9 * Math.sqrt(u), y = base + 2.7 - 2.1 * u * u, s = 0.12 + 0.1 * roll(3, i); if (roll(4, i) > k * 1.6) continue; m.quad([x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z], o); } { const o1 = own(m, SAND), W = k * 0.95; m.quad([1.5 - W, base + 2.66, 3.9], [1.5 + W, base + 2.66, 3.9], [1.5 + W * 0.9, base + 2.4, 5.05], [1.5 - W * 0.9, base + 2.4, 5.05], o1); m.quad([1.5 - W * 0.9, base + 2.4, 5.05], [1.5 + W * 0.9, base + 2.4, 5.05], [1.5 + W, base + 0.7, 6], [1.5 - W, base + 0.7, 6], o1); } }
  },
};

// ── l29 ── кот на ступеньке, на ошейнике бирка. Живой: сидит, умывается, смотрит мимо. Своя лепка, проще, чем у люка (way_cat.js): чехол от крупа к голове, ляжки, лапы, хвост кольцом.
// Оси кота: +z — куда сидит, +x — его левый бок. В пожар ушёл раньше огня и вернулся, когда остыло
const WASH = 23, NECK = [0, 5.5, 0.95], HEAD = [0, 6.75, 1.45], vmix = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
function cat(m, { near = true, turn = 0, nod = 0.1, cock = 0, paw = null, tip = 0, eye = 1, ear = 0, br = 0, swing = 0 }) {
  const fur = () => own(m, INK), n = near ? 10 : 6, f = near ? 3 : 2, b = 1 + 0.025 * br, W = [[0, 0.5], [0.14, 1.5], [0.36, 1.62], [0.62, 1.34], [0.84, 1], [1, 0.84]], rad = u => { let i = 0; while (i < W.length - 2 && u > W[i + 1][0]) i++; const [a, p] = W[i], [c, r] = W[i + 1]; return mix(p, r, smooth((u - a) / (c - a))) * b; };
  m.sweep(spline([[0, 0.75, -2.5], [0, 1.6, -2.1], [0, 3.4, -1.7], [0, 4.2, 0.3], NECK, vmix(NECK, HEAD, 0.4)], f), rad, n, { ...fur(), cap: 'ab', front: [0, 1, 0] });
  for (const s of [-1, 1]) { egg(m, s * 1.05, 1.5, -0.8, 0.98, 1.5, 1.8, fur(), n, near); if (near) egg(m, s * 1.3, 0.3, 0.8, 0.44, 0.32, 0.85, fur(), 7, false); }
  // передние лапы: стоят; одна — где надо (paw: [x, y, z, доля])
  for (const s of [-1, 1]) { const top = [s * 0.62, 3.9, 0.95], low = [s * 0.58, 0.5, 1.75]; let mid = [s * 0.72, 2.2, 1.15], end = low; if (paw && s > 0) { const k = paw[3], P = paw.slice(0, 3), d = Math.hypot(...P.map((v, i) => v - top[i])), h = Math.sqrt(Math.max(0, 1.95 ** 2 - d * d / 4)), M = [(top[0] + P[0]) / 2 + h * 0.75, (top[1] + P[1]) / 2 - h * 0.66, (top[2] + P[2]) / 2 + 0.1]; mid = vmix(mid, M, k); end = vmix(end, P, k); }
    m.sweep([top, mid, end], u => mix(0.62, 0.38, u), near ? 7 : 5, { ...fur(), cap: 'ab', fine: f }); const lift = paw && s > 0 ? paw[3] : 0; if (near) egg(m, end[0], end[1] - 0.18 * (1 - lift), end[2] + 0.22 * (1 - lift), 0.43, 0.34, 0.58, fur(), 7, false); }
  m.sweep([[-0.2, 0.7, -3], [-1.8, 0.42, -3.2], [-2.75, 0.4, -1.9], [-2.85, 0.4, 0], [-2.3, 0.4, 1.6], [-1.1 + 0.2 * tip, 0.42 + 0.75 * tip, 2.7 + 0.1 * tip]], u => mix(0.5, 0.33, u), near ? 6 : 4, { ...fur(), cap: 'ab', fine: f });
  // ошейник и бирка: висит спереди, качается; swing — навстречу взгляду
  const c = vmix(NECK, HEAD, 0.08), ring = []; for (let i = 0; i <= (near ? 14 : 8); i++) { const a = i / (near ? 14 : 8) * TAU; ring.push([c[0] + Math.sin(a) * 1.06, c[1] - 0.42 * Math.cos(a) * 1.06, c[2] + 0.9 * Math.cos(a) * 1.06]); } m.tube(ring, 0.15, 4, bone(m));
  m.push().move(c[0], c[1] - 0.5, c[2] + 1.05).rotX(swing); m.box(-0.1, -0.35, -0.08, 0.1, 0.05, 0.08, bone(m)); m.push().move(0, -1.2, 0.02); m.poly([[-1.15, -0.8, 0], [1.15, -0.8, 0], [1.15, 0.6, 0], [0.8, 0.9, 0], [-0.8, 0.9, 0], [-1.15, 0.6, 0]], bone(m)); const a = ink(m); for (const [y, x] of near ? [[0.38, 0.75], [0, 0.8], [-0.38, 0.35]] : [[0.1, 0.7]]) patch(m, flat, -0.8, y - 0.09, x, y + 0.09, a, 0.05); m.pop(); m.pop();
  // голова: череп, морда, уши, глаза миндалём, усы
  const hd = fur(), lit = { ...PAPER, id: hd.id }; m.push().move(...HEAD).rotY(turn).rotX(nod).rotZ(cock); egg(m, 0, 0, 0, 1.24, 1.12, 1.22, hd, near ? 11 : 7, near); egg(m, 0, -0.4, 0.95, 0.66, 0.5, 0.56, hd, near ? 8 : 4, false);
  for (const s of [-1, 1]) { m.push().move(s * 0.72, 0.7, -0.1).rotZ(-s * (0.22 + (s > 0 ? ear * 0.6 : 0))).rotY(s * 0.35); m.taper(-0.6, -0.28, 0.6, 0.28, 0, -0.06, -0.05, 0.06, 0.05, 1.22, hd); m.pop();
    m.push().move(s * 0.62, 0.12, 0.93).rotY(s * 0.6).rotX(-0.1); if (eye < 0.14) m.box(-0.36, -0.05, 0.12, 0.36, 0.05, 0.16, lit); else { const E = (x, y, o) => [s * x, y + 0.2 * x, 0.14 - 0.35 * x * x + o]; m.poly(Array.from({ length: near ? 9 : 5 }, (_, i) => { const A = i / (near ? 9 : 5) * TAU; return E(0.4 * Math.cos(A), 0.29 * eye * Math.sin(A), 0); }), lit); if (near) m.poly([E(-0.07, 0, 0.03), E(0, -0.27 * eye, 0.03), E(0.07, 0, 0.03), E(0, 0.27 * eye, 0.03)], { ...INK, id: hd.id }); } m.pop();
    if (near) for (const [y, e] of [[-0.32, 0.12], [-0.46, -0.1]]) m.tube([[s * 0.45, y, 1.32], [s * 1.2, y + e, 1.5], [s * 1.9, y + e * 2.2 - 0.12, 1.25]], 0.035, 3, { ...PAPER, id: hd.id }); }
  if (near) m.tri([-0.16, -0.2, 1.47], [0, -0.38, 1.5], [0.16, -0.2, 1.47], lit); m.pop();
}
const CATYAW = -0.5;
const l29 = {
  r: 8, eye: [-0.6, 7.2, 0.5], reach: 70, hit: 'chain', soft: 2.6, lv: 0.02, before: 0.9, rest: 4, flees: true, tag: { p: [4.7, 2.5, 1.4], lies: true }, tagAsh: { p: [4.7, 2.5, 1.4], lies: true }, feet: [[-3.4, -0.6, 3.4], [3.4, -0.6, 3.4]],
  build(m, q) {
    const lit = q.ash ? smooth(q.age / 5) : 0, sooty = v => T(mix(v, soot(T(v), { ...q, ash: true }).tone, lit)), o = sooty(0.24); m.push(); stand(m, q, 0, -0.4, 0, 0.6); m.box(-7.4, -1.6, -4, 7.4, 1.1, 3.9, own(m, o)); m.poly([[-7.1, 1.1, 3.7], [5.6, 1.1, 3.7], [6.4, 1.1, 2.9], [7.1, 1.1, 2.6], [7.1, 1.1, -3.7], [-7.1, 1.1, -3.7]], own(m, o)); m.box(-7.1, 1.1, -3.7, 7.1, 2.3, 3.4, own(m, sooty(0.3))); if (q.near) { const c = ink(m); for (const P of [[[2.4, 3.3], [3.1, 1.9], [2.8, 0.8], [3.9, -0.6]], [[-6.9, 1.6], [-5.8, 1.9], [-5, 1.5]]]) stroke(m, (x, y, u = 0) => [x, 2.3 + u, y], P, 0.09, c, 0.03); } m.pop();
    if (q.flee === Infinity) return;
    // огонь у порога: встал, повернулся от костра и побежал (scrapgame.js flees); бирка бренчит на бегу
    if (q.flee >= 0) { const u = q.flee, [ax, az] = q.away, to = Math.atan2(ax, az), turn = CATYAW + Math.atan2(Math.sin(to - CATYAW), Math.cos(to - CATYAW)) * smooth(u / 0.5), run = Math.max(0, u - 0.45), way = run < 1.1 ? 17 * run * run : 20.57 + 37.4 * (run - 1.1), X = -0.9 + ax * way, Z = -0.9 + az * way, low = mix(2.3, 0, smooth((way - 6) / 5)) + (way > 5 && way < 12 ? 1.1 * Math.sin((way - 5) / 7 * Math.PI) : 0);
      m.push().move(X, low + q.ground(X, Z), Z).rotY(turn); const P = blend(POSE.sit, POSE.stand, smooth(u / 0.4)), N = P.neck, hop = Math.sin(way / 6.4 * TAU); walking(m, P, { step: run > 0 ? way / 6.4 : null, gait: Math.min(1.5, run * 2) });
      m.push().move(N[0], N[1] + 0.1, N[2] + 0.1).rotX(0.75); m.tube(Array.from({ length: 11 }, (_, i) => [Math.sin(i / 10 * TAU) * 1.02, 0, Math.cos(i / 10 * TAU) * 1.08]), 0.15, 4, bone(m)); m.pop(); m.push().move(N[0], N[1] - 0.75, N[2] + 0.85).rotX(0.35 * hop); m.box(-1.05, -1.6, -0.05, 1.05, -0.1, 0.07, bone(m)); m.pop(); m.pop(); return; }
    const t = q.near ? q.t : 3, x = -0.9, z = -0.9, M = q.mem || {}, V = Math.atan2(q.ex - x, q.ez - z) - CATYAW, v = Math.atan2(Math.sin(V), Math.cos(V));
    // смотрит мимо: всегда на девять десятых радиана в сторону от гостя; гость обошёл — переведёт взгляд
    if (M.side === undefined) M.side = v > -0.2 ? -1 : 1; const want = cl(v + 0.95 * M.side, -1.25, 1.25); if (Math.abs(want - v) < 0.5) { M.side = -M.side; M.from = t; } const old = cl(v - 0.95 * M.side, -1.25, 1.25), gaze = mix(old, cl(v + 0.95 * M.side, -1.25, 1.25), M.from === undefined ? 1 : smooth((t - M.from) / 0.7));
    const u = t % WASH, E = back(q, 0, 0.4, 4), wash = (q.calm ? 0 : 1) * smooth((u - 9) / 0.7) * (1 - smooth((u - 17.4) / 0.8)) * (1 - E), rub = smooth((u - 12.4) / 0.6), r = Math.sin(t * 5.2), w = 0.5 - 0.5 * Math.cos((t % 1.25) / 1.25 * TAU);
    const lick = [0.5, 6 + 0.16 * r, 2.95], face = vmix([1.25, 7.9, 1.55], [0.75, 6.1, 2.7], w), P = vmix(lick, face, rub), blink = (t + 1.3) % 5.3 < 0.17 ? 0 : 1, idle = 0.12 * Math.sin(t * 0.37);
    m.push().move(x, 2.3, z).rotY(CATYAW + 0.36 * E * cl(v, -1, 1));
    cat(m, { near: q.near, turn: mix(mix(gaze + idle, 0.35 * (1 - rub) + 0.1, wash), gaze + 0.2 * Math.sign(gaze) - 0.3 * E * cl(v, -1, 1), E), nod: mix(mix(0.08, mix(0.16 + 0.07 * r, 0.06, rub), wash), -0.55, E), cock: wash * rub * -0.34, paw: [...P, wash], tip: q.calm ? 0 : Math.max(0, Math.sin(t * 1.15)) ** 5 * (1 - 0.6 * wash), eye: mix(mix(blink, 0.1, wash), 0.35, E), ear: (t * 10 | 0) % 83 < 3 ? 1 : 0, br: Math.sin(t * 1.9), swing: -0.12 + (q.near && !q.calm ? 0.05 * Math.sin(t * 2.1) : 0) - 0.95 * E });
    m.pop();
  },
};

// ── l30 ── обломок каменной ступени, на нём каталожная карточка под глиняным блюдцем. Блюдце тёмное, со сколом, — белого здесь два: молоко и бумага. Через скол перебежала капля. Молоко налито; кем — никогда
const STEP = 2.2, SAUCER = [-1.3, -0.9], CHIP = [-0.98, -0.3];
const l30 = {
  r: 7, eye: [0, STEP + 0.8, 0.6], reach: 66, hit: 'cup', soft: 1.4, before: 0.7, tag: q => ({ p: [1.85, STEP + 0.2 + q.ground(0, 0), -2.2], yaw: 0.25, lies: true }), tagAsh: q => ({ p: [1.85, STEP + 0.2 + q.ground(0, 0), -2.2], yaw: 0.25, lies: true }),
  paper: { look: { w: 5.8, h: 4, curl: 0.1 }, words: { ink: 'hand', size: 0.42, lead: 0.64, top: 0.95, left: -2.4, right: 2.4 }, held: q => pose(2.5, STEP + 0.09 + q.ground(0, 0), 2.6, -0.2, FLAT), ash: q => pose(2.5, STEP + 0.09 + q.ground(0, 0), 2.6, -0.2, FLAT),
    draw(m, on) { stroke(m, on, [[-2.6, 1.42], [2.6, 1.42]], 0.07, ink(m)); const a = ink(m); m.poly(Array.from({ length: 8 }, (_, i) => on(Math.sin(i / 8 * TAU) * 0.24, -1.6 + Math.cos(i / 8 * TAU) * 0.24, 0.05)), a); } },
  build(m, q) {
    const near = q.near; m.move(0, q.ground(0, 0), 0);
    // ступень: проступь с отбитым углом, под ней — кусок кладки
    const P = [[-6, 5], [5.2, 5], [6.4, 3.6], [6.1, -1.8], [4.2, -3], [3.6, -4.7], [-5.6, -4.7], [-6.3, -1]], st = soot(T(0.2), q), id = m.id(); m.poly(P.map(([x, z]) => [x, STEP, z]), { ...st, tone: st.tone * 0.8, id }); { const e = m.id(); P.forEach((p, i) => { const r = P[(i + 1) % P.length]; m.quad([p[0], STEP - 0.85, p[1]], [r[0], STEP - 0.85, r[1]], [r[0], STEP, r[1]], [p[0], STEP, p[1]], { ...st, id: i > 1 && i < 5 ? m.id() : e }); }); } m.box(-5.5, -2, -4.2, 4.9, STEP - 0.85, 4.4, { ...own(m, soot(T(0.13), q)), skip: 'ud' });
    // блюдце: глина, край отбит между углами CHIP
    m.push().move(SAUCER[0], STEP, SAUCER[1]); const N = near ? 28 : 14, R = 3.55, cl1 = soot(T(0.15), q), body = own(m, cl1), inside = own(m, { ...cl1, tone: cl1.tone * 0.6 }), raw = own(m, soot(T(0.66), q)), hit = a => { const b = a > Math.PI ? a - TAU : a; return b > CHIP[0] && b < CHIP[1]; }, rim = i => { const a = i / N * TAU, c = hit(a) ? 0.8 + 0.2 * roll(4, i) : 0; return { a, r: R - c, y: 1.3 - 0.42 * c }; }, S = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    for (let i = 0; i < N; i++) { const A = rim(i), B = rim(i + 1), h = hit((A.a + B.a) / 2); m.quad(S(A.a, 1.5, 0), S(B.a, 1.5, 0), S(B.a, 1.75, 0.35), S(A.a, 1.75, 0.35), body); m.quad(S(A.a, 1.75, 0.35), S(B.a, 1.75, 0.35), S(B.a, B.r, B.y), S(A.a, A.r, A.y), body); m.quad(S(A.a, A.r, A.y), S(B.a, B.r, B.y), S(B.a, B.r - 0.24, B.y + 0.06), S(A.a, A.r - 0.24, A.y + 0.06), h ? raw : body); m.quad(S(A.a, A.r - 0.24, A.y + 0.06), S(B.a, B.r - 0.24, B.y + 0.06), S(B.a, 2.4, 0.8), S(A.a, 2.4, 0.8), inside); }
    // молоко: рябь идёт сама, хотя никто не трогал
    const k = kick(q, 0, 2.4), milk = m.id(), W = 2.62, M = near ? 20 : 12, h = r => 0.92 + (k ? 0.1 * k * Math.sin(r * 5 - q.t * 14) : 0); for (const [r0, r1] of near ? [[0, 0.85], [0.85, 1.7], [1.7, W]] : [[0, W]]) for (let i = 0; i < M; i++) { const A = i / M * TAU, B = (i + 1) / M * TAU; m.quad(S(A, r0, h(r0)), S(A, r1, h(r1)), S(B, r1, h(r1)), S(B, r0, h(r0)), { ...PAPER, id: milk }); }
    if (k > 0.05) { const u = (q.open * 0.9) % 1; for (const v of [u, (u + 0.34) % 1, (u + 0.67) % 1]) { const r = 0.2 + v * 2.2, w = 0.13 * (1 - v) + 0.05; m.lathe([[r, 1.05], [r + w, 1.05]], M, own(m, INK)); } }
    // молоко ушло в скол: перелилось, стекло на камень и легло языком; взялись — следом сбегает ещё
    { const a = -0.62, o = { ...PAPER, id: milk }, L = [[2.4, 0.97, 0.34], [2.84, 0.98, 0.2], [2.9, 0.06, 0.13], [3.5, 0.06, 0.19], [4, 0.06, 0.4], [4.4, 0.06, 0.42], [4.72, 0.06, 0.18]], p = (i, k) => { const [r, y, w] = L[i], c = Math.sin(a), z = Math.cos(a); return [c * r + z * k * w, y, z * r - c * k * w]; }; for (let i = 0; i + 1 < L.length; i++) m.quad(p(i + 1, -1), p(i + 1, 1), p(i, 1), p(i, -1), o); const dot = (u, v, e, y = 0.07) => m.poly(Array.from({ length: near ? 9 : 5 }, (_, i) => { const t = i / (near ? 9 : 5) * TAU; return [u + Math.sin(t) * e, y, v + Math.cos(t) * e * 0.85]; }), o); dot(-3.45, 4.25, 0.2);
      if (q.open > 0.1 && q.open < 3.6) { const t = cl((q.open - 0.1) / 0.6), r = mix(2.5, 4.3, t), y = r < 2.9 ? 1.1 : 0.24, e = q.open < 0.7 ? 0.34 : 0.34 + 0.34 * smooth((q.open - 0.7) / 0.3) * (1 - done(q, 2.6, 3.6)); m.push().move(Math.sin(a) * r, y, Math.cos(a) * r).scale(e, t < 1 ? e * 0.7 : 0.12, e); m.lathe([[0.7, -0.6], [1, 0], [0.6, 0.75], [0, 1]], 8, { smooth: true, ...o }); m.pop(); } }
    m.pop();
  },
};

// ── l31 ── штендер кофейни у обгорелой паперти. У ножки стакан, полный пепла; он и держит лист
const BOARD = 14.4, ASH = { tone: 0.42, code: C.GROUND, emis: 0 };
const l31 = {
  r: 10, eye: q => (q.ash ? [3.6, 1.6, 7] : [0, 7.5, 2]), reach: 70, hit: 'hinge', soft: 1.4, before: 0.8, tag: q => ({ p: [-3.3, BOARD - 1.1 + Math.max(q.ground(0, 3), q.ground(0, 0)), 0.82], string: 0.8 }), tagAsh: q => down(q, 6.02, 5.75, 0.7), feet: q => (q.ash ? [[4.7, 5.3, 1.6]] : [[-2.4, 0, 3], [2.4, 0, 3], [4.7, 5.3, 1.6]]),
  paper: { look: { w: 4.4, h: 6, curl: 0.25 }, words: { ink: 'print', size: 0.46, lead: 0.7 }, held: q => laid(q, 3.1, 7.8, 0.24), ash: q => laid(q, 3.1, 7.8, 0.24) },
  build(m, q) {
    const g = q.ground, near = q.near;
    if (!q.ash) for (const s of [1, -1]) { const y = Math.max(g(0, 3 * s), g(0, 0)); const jolt = q.open < 0 || q.open > 1.6 ? 0 : Math.exp(-q.open * 2.6) * Math.sin(q.open * 11); m.push().move(-3.1, BOARD + y - 0.25, 0).rotX(-s * (0.21 + 0.05 * kick(q, 0, 0.7) * (s > 0 ? 1 : 0.3))).rotZ(s > 0 ? 0.085 * jolt : 0).move(3.1, 0, 0); const w = own(m, WOOD); for (const x of [-4.5, 4.5]) m.box(x - 0.5, -BOARD, -0.28, x + 0.5, 0.2, 0.28, w); m.box(-4, -0.9, -0.28, 4, 0.2, 0.28, w); m.box(-4, -13.2, -0.28, 4, -12.2, 0.28, w); m.box(-4, -12.2, -0.12, 4, -0.9, 0.12, ink(m)); if (s > 0) { m.box(-3.6, -0.1, 0.28, -2.6, 0.5, 0.42, own(m, IRON)); m.box(2.6, -0.1, 0.28, 3.6, 0.5, 0.42, own(m, IRON)); }
      // мел: чашка, под ней — почём
      if (s > 0) { const on = (u, v, d = 0) => [u, v, 0.13 + d], c = bone(m); if (near) { stroke(m, on, [[-1.5, -1.9], [-1.3, -3.5], [-0.7, -4], [0.7, -4], [1.3, -3.5], [1.5, -1.9], [-1.5, -1.9]], 0.18, c, 0.03); stroke(m, on, [[1.42, -2.3], [2.1, -2.3], [2.2, -3], [1.35, -3.2]], 0.16, c, 0.03); stroke(m, on, [[-2.1, -4.4], [2.1, -4.4]], 0.16, c, 0.03); for (const x of [-0.6, 0.2]) stroke(m, on, [[x, -1.6], [x + 0.25, -1.35], [x, -1.12]], 0.12, c, 0.03);
          hand(m, on, 'ЛАТТЕ', { x: 0, y: -6.4, h: 1.5, w: 0.21, o: c, up: 0.03, seed: 2 }); hand(m, on, '47', { x: 0, y: -9.7, h: 2.7, w: 0.34, o: c, up: 0.03, seed: 5 }); hand(m, on, 'мерит', { x: 0.1, y: -11.3, h: 1.35, w: 0.17, o: c, up: 0.03, seed: 7 }); } else { patch(m, on, -1.5, -4, 1.5, -1.9, c, 0.03); patch(m, on, -2.7, -6.2, 2.7, -5.2, c, 0.03); patch(m, on, -1.7, -9.7, -0.2, -7.2, c, 0.03); patch(m, on, 0.4, -9.7, 1.7, -7.2, c, 0.03); patch(m, on, -1.7, -11.3, 1.7, -10.7, c, 0.03); }
        if (q.open > 0.04 && q.open < 1.1) for (let i = 0; i < 26; i++) { const t = q.open - 0.05 - 0.28 * roll(3, i), v = -2 - 9 * roll(4, i) - 26 * t * t, e = 0.07 + 0.06 * roll(5, i), u = -3.2 + 6.4 * roll(6, i); if (t > 0 && v > -BOARD) m.quad(on(u - e, v - e, 0.3 + t), on(u + e, v - e, 0.3 + t), on(u + e, v + e, 0.3 + t), on(u - e, v + e, 0.3 + t), c); } } m.pop(); }
    else for (const [x, z, k] of [[-3.6, 2.6, 3], [3.4, 0, 8], [-1.6, -2.8, 5]]) { m.push().move(x, g(x, z), z); cinders(m, 2, k); m.pop(); }
    // стакан стоит на углу листа: пепла — с верхом, просыпалось и на бумагу
    m.push(); stand(m, q, 4.7, 5.3).move(0, 0.2, 0); glass(m, q, [[1.35, 0], [1.75, 4]], { at: [4.7, 5.3], glint: 0 }); m.lathe([[1.16, 0.25], [1.5, 3.4]], near ? 14 : 8, { smooth: true, ...own(m, { ...ASH, tone: 0.3 }) }); m.lathe([[1.56, 3.3], [1.05, 4.1], [0.4, 4.75], [0, 4.9]], near ? 11 : 7, own(m, ASH)); if (near) { const c = ink(m), b = bone(m); for (let i = 0; i < 20; i++) { const a = roll(5, i) * TAU, y = 0.5 + 2.8 * roll(6, i), r = mix(1.19, 1.5, y / 3.4) + 0.03; m.push().rotY(a).move(0, y, r); m.box(-0.14, -0.06, 0, 0.14, 0.06, 0.02, i % 3 ? c : b); m.pop(); } for (const [a, r, y] of [[0.4, 1.02, 4.12], [2.6, 0.7, 4.5], [5.2, 1.2, 3.92], [4, 0.6, 4.55]]) m.box(Math.sin(a) * r - 0.22, y, Math.cos(a) * r - 0.12, Math.sin(a) * r + 0.22, y + 0.16, Math.cos(a) * r + 0.12, c); } m.pop();
    if (near) { const c = ink(m); for (let i = 0; i < 12; i++) { const x = 3.2 + 3 * roll(8, i), z = 6.2 + 2.6 * roll(9, i), s = 0.07 + 0.09 * roll(10, i); m.quad([x - s, g(x, z) + 0.26, z - s], [x - s, g(x, z) + 0.26, z + s], [x + s, g(x, z) + 0.26, z + s], [x + s, g(x, z) + 0.26, z - s], c); } }
  },
};

// ── l38 ── бумажный стакан на тумбе; на боку от руки — чужое имя, одна буква и клякса. Пустой, а лист держит
const l38 = {
  r: 7, eye: q => (q.ash ? [0.5, 2.4, 1.6] : [0, 9.4, 1]), reach: 66, hit: 'shell', soft: 2.2, lv: 0.04, before: 1.05, rest: 3, tag: { p: [-3.1, 5.4, 3.95] }, tagAsh: q => down(q, -1.62, 1.86, -0.6), feet: q => (q.ash ? [[-0.4, 0.6, 2]] : [[0, 0, 4.4]]),
  paper: { look: { w: 4.4, h: 6, ny: 7, z: droop(-0.6, 0.13) }, words: { size: 0.5, lead: 0.74, top: 0.6 }, held: pose(1.5, 8.14, 3, 0.1, FLAT), ash: q => laid(q, 1.6, 2.6, 0.1) },
  build(m, q) {
    const g = q.ground, near = q.near, y0 = q.ash ? g(-0.4, 0.6) + 0.22 : 8.22;
    if (q.ash) { m.push().move(-1, g(-1, -4.4), -4.4); cinders(m, 3, 9); m.pop(); } else { const s = own(m, WOOD); m.box(-3.6, 0.4, -3.4, 3.6, 7.5, 3.4, s); m.box(-3.95, 7.5, -3.75, 3.95, 8.1, 3.75, own(m, WOOD)); m.box(-3.6, -1.2, -3.3, 3.6, 0.5, 3, own(m, OLD)); m.box(-3.1, 1, 3.4, 3.1, 7, 3.62, own(m, T(0.52))); egg(m, 2.3, 4.3, 3.8, 0.32, 0.32, 0.32, own(m, IRON), 6, false); if (near) { const o = ink(m); for (const [x, z] of [[-2, -1.7], [2, -2.2]]) { const P = []; for (let i = 0; i <= 14; i++) P.push([x + Math.sin(i / 14 * TAU * 0.86) * 1.2, z + Math.cos(i / 14 * TAU * 0.86) * 1.2]); stroke(m, (u, v, d = 0) => [u, 8.1 + d, v], P, 0.11, o, 0.03); } } }
    // пошёл кругом по донцу — и встал
    const u = q.open < 0 ? 1 : cl(q.open / 1), A = 0.4 * Math.sin(Math.PI * u) ** 0.7, F = TAU * 1.5 * smooth(u), R0 = 1.55, H = 5.4; m.push().move(-0.5, y0, 0.7).rotY(F).move(0, 0, R0).rotX(A).move(0, 0, -R0).rotY(-F);
    const r = y => mix(R0, 2.15, y / H), n = near ? 18 : 10; m.lathe([[R0, 0], [2.15, H]], n, { smooth: true, ...bone(m) }); m.lathe([[2.08, H - 0.1], [1.5, 0.5], [0, 0.45]], n, { smooth: true, ...own(m, T(0.08)) }); m.lathe([[2.15, H - 0.12], [2.32, H], [2.24, H + 0.2], [2.06, H + 0.16]], n, { smooth: true, ...bone(m) });
    const on = round(r, 0.1), a = ink(m); hand(m, on, 'К', { x: -0.45, y: 1.35, h: 2.7, w: 0.32, o: a, step: 0.45, up: 0.05, slant: 0.02 }); { const P = [[0.95, 2.1], [1.25, 1.75], [1.6, 1.85], [1.78, 2.2], [1.62, 2.55], [1.3, 2.7], [1.02, 2.5]]; m.poly(P.map(([x, y]) => on(x, y, 0.06)), a); if (near) { m.poly([on(1.24, 1.8, 0.06), on(1.4, 1.8, 0.06), on(1.36, 0.9, 0.06), on(1.28, 0.9, 0.06)], a); m.poly([on(1.95, 2.75, 0.06), on(2.1, 2.7, 0.06), on(2.12, 2.9, 0.06), on(2, 2.95, 0.06)], a); } }
    if (near) stroke(m, on, [[-1.6, 0.6], [-1.1, 0.6], [-0.6, 0.6], [0, 0.6], [0.6, 0.6], [1.1, 0.6], [1.6, 0.6]], 0.07, a, 0.05); m.pop();
  },
};

// ── l39 ── медицинская маска на сухой ветке: левая петля зацепилась за сук, правый угол лёг на другой, вторая петля висит свободно. Ткань помнит лицо: нос, рот.
//   PUFF — дыхание: меньше нуля — вдох (ткань втянуло, лицо проступило), больше — выдох (складки разошлись). Лист движка здесь — точка: маска лепится сама, но летит и ложится, как лист
let PUFF = 0;
const FACE = (x, y) => { const X = x / 3.7, Y = y / 2.7, e = Math.max(0, 1 - X * X) * Math.max(0, 1 - 0.5 * Y * Y), g = (a, b, s, t) => Math.exp(-(((x - a) / s) ** 2) - ((y - b) / t) ** 2); return Math.max(0.12, 1.35 + 1.5 * PUFF) * e ** 0.75 + (1.35 * g(0, 1.35, 0.62, 1.15) - 0.6 * g(0, -0.5, 1.25, 0.36) + 0.4 * g(0, -1.4, 0.95, 0.5)) * (1 - 0.75 * Math.max(0, PUFF) + 0.5 * Math.max(0, -PUFF)); };
const TWIG = [-1.2, 13, 0.4], TILT = -0.36;
const l39 = {
  r: 9, eye: q => (q.ash ? [2.6, 1.6, 0.6] : [2.2, 10.4, 0.6]), reach: 70, hit: 'string', soft: 3, lv: 0.02, before: 1, tag: { p: [-7.1, 12.2, 0.72], string: 1 }, tagAsh: q => down(q, 7.3, 0.3, 0.7), feet: q => (q.ash ? [] : [[-4.4, 0, 1.2]]),
  paper: { look: { w: 0.02, h: 0.02, curl: 0 }, words: null, held: q => { const r = TILT + sway(q, 0.06, 0.8) + 0.07 * PUFF, c = Math.cos(r), s = Math.sin(r), px = -5.5, py = 0.3; return pose(TWIG[0] - (px * c - py * s), TWIG[1] - (px * s + py * c), 0.8, 0.1 + sway(q, 0.1, 1.1, 2), 0.02, r); }, ash: q => pose(2.6, Math.max(q.ground(2.6, 0.4), q.ground(5, 0.4), q.ground(0.4, 0.4)) + 1.95, 0.4, 0.3, Math.PI / 2 + 0.55, 0.2),
    draw(m, on, q) {
      const near = q.near, NU = near ? 14 : 8, NV = near ? 12 : 6, W = 3.7, sx = 1 - 0.07 * Math.max(0, PUFF), sy = 1 + (PUFF > 0 ? 0.3 : 0.14) * PUFF, X = u => W * u, Y = (u, v) => v * 2.7 * (1 - 0.34 * u * u) + (v > 0 ? 0.3 * v * Math.exp(-((u / 0.28) ** 2)) : 0), P = (u, v, d = 0) => { const x = X(u), y = Y(u, v); return [x * sx, y * sy, FACE(x, y) + d]; }, lit = own(m, PAPER), dim = own(m, T(0.5, { emis: 0.2 }));
      // свет сверху слева: отвёрнутые от него клетки — штрихом, остальное — бумага
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const u0 = -1 + 2 * i / NU, u1 = -1 + 2 * (i + 1) / NU, v0 = -1 + 2 * j / NV, v1 = -1 + 2 * (j + 1) / NV, x = X((u0 + u1) / 2), y = Y((u0 + u1) / 2, (v0 + v1) / 2), e = 0.06, dx = (FACE(x + e, y) - FACE(x - e, y)) / (2 * e), dy = (FACE(x, y + e) - FACE(x, y - e)) / (2 * e), l = Math.hypot(dx, dy, 1), s = (0.42 * dx - 0.5 * dy + 0.75) / l; m.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), s < 0.36 ? dim : lit); }
      // складки поперёк: линия, а под ней — тень заложенной ткани; проволока на носу; швы — с обеих сторон
      const a = ink(m), S = (L, w, d, o = a) => { const Q = []; for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < 4; j++) Q.push(L[i].map((v, k) => mix(v, L[i + 1][k], j / 4))); Q.push(L[L.length - 1]); for (let i = 0; i + 1 < Q.length; i++) { const [A, B] = [Q[i], Q[i + 1]], p = P(...A, d), r = P(...B, d), h = w / 2; m.quad([p[0], p[1] - h, p[2]], [r[0], r[1] - h, r[2]], [r[0], r[1] + h, r[2]], [p[0], p[1] + h, p[2]], o); } }, pale = own(m, T(0.42, { emis: 0.12 }));
      for (const d of near ? [0.06, -0.06] : [0.06]) { for (const v of [0.46, 0, -0.46]) { const L = k => [[-0.98, v - k], [-0.5, v - 0.03 - k], [0, v - 0.05 - k], [0.5, v - 0.03 - k], [0.98, v - k]]; if (near) S(L(0.075), 0.3, d * 0.8, pale); S(L(0), near ? 0.13 : 0.17, d); } S([[-0.42, 0.84], [-0.2, 0.86], [0, 0.88], [0.2, 0.86], [0.42, 0.84]], 0.36, d); }
      for (const s of [-1, 1]) for (const [v0, v1] of [[-1, 1]]) { const p = P(s * 0.94, v0, 0.07), r = P(s * 0.94, v1, 0.07); m.quad([p[0] - 0.05, p[1], p[2]], [p[0] + 0.05, p[1], p[2]], [r[0] + 0.05, r[1], r[2]], [r[0] - 0.05, r[1], r[2]], a); }
      // петли: левая натянута до сука, правая висит — к земле, а не вдоль маски
      const th = own(m, PAPER), e = 3.6 * sx, k = near ? 3 : 1, sag = q.ash ? 0 : 1, sw = 0.5 * PUFF + sway(q, 0.5, 1.3, 1); m.tube(spline([[-e, 1.6 * sy, 0.05], [-4.6, 1.05, 0.28], [-5.5, 0.3, 0.3], [-4.7, -0.6, 0.28], [-e, -1.6 * sy, 0.05]], k), 0.14, 3, th);
      m.tube(spline(sag ? [[e, 1.6 * sy, 0.05], [4.5, 1.1, 0.3], [5.15 + 0.3 * sw, -1.1, 0.4], [5.1 + 0.8 * sw, -3.3, 0.4], [4.5 + sw, -4.3, 0.35], [3.85 + 0.7 * sw, -3.4, 0.3], [e, -1.6 * sy, 0.05]] : [[e, 1.5, 0.05], [4.7, 0.65, 0.9], [5.45, -0.2, 1.55], [4.8, -1.5, 1.3], [e, -1.5, 0.05]], k), 0.14, 3, th); } },
  build(m, q) {
    PUFF = q.state === 0 ? -0.95 * kick(q, 0, 0.46) + 1.15 * kick(q, 0.42, 1.05) - 0.4 * kick(q, 1.05, 1.7) + (q.near && !q.calm ? 0.07 * Math.sin(q.t * 1.3) : 0) : q.state === 1 ? -0.4 * smooth((q.age - 26) / 8) : -0.4 + 0.8 * kick(q, 0.02, 0.8);
    if (q.ash) { m.push().move(-1, q.ground(-1, 0), 0); cinders(m, 1.8, 3); m.pop(); return; }
    const o = own(m, OLD), n = q.near ? 6 : 3, br = (P, r0, r1) => m.tube(P, u => mix(r0, r1, u), n, o), a = sway(q, 0.05, 0.9);
    m.push().move(-3.2, 0, 0).rotZ(a * 0.2); br([[-1.8, -1.5, 0], [-1.3, 3, 0.2], [-0.8, 7, 0], [0.4, 10.4, 0.2], [1.5, 12.4, 0.3], [3, 14.2, 0.1]], 0.62, 0.2); br([[-0.8, 7, 0], [-2.6, 9.8, 0.3], [-3.9, 12.2, 0.5], [-4.3, 15.6, 0.2], [-5.4, 18, 0]], 0.42, 0.12); br([[3, 14.2, 0.1], [3.2, 16.4, -0.2], [4.6, 18.6, -0.4]], 0.2, 0.09); br([[3, 14.2, 0.1], [5.4, 14.9, 0.3], [7.4, 14.6, 0.4]], 0.18, 0.08); br([[-2.6, 9.8, 0.3], [-5, 10.4, 0.6], [-6.8, 11.8, 0.5]], 0.22, 0.09); br([[0.4, 10.4, 0.2], [0.2, 13, -0.4], [-1, 15.4, -0.5], [-0.8, 17.4, -0.4]], 0.26, 0.09); if (q.near) { br([[-4.1, 13.8, 0.4], [-3, 15, 0.8], [-2.9, 16.3, 0.7]], 0.14, 0.07); br([[-5.9, 11.1, 0.5], [-7.2, 10.8, 0.9]], 0.1, 0.06); br([[1.5, 12.4, 0.3], [1.1, 13.3, 1], [1.4, 14, 1.4]], 0.2, 0.12); }
    // сук под правым углом: на него она и легла
    br([[-1.05, 5.2, 0.1], [1.6, 6, 0.5], [5, 6.3, 0.9], [8, 6.6, 1.1], [9.6, 7.7, 1.25], [10.3, 9.6, 1.1]], 0.34, 0.11); if (q.near) br([[5, 6.3, 0.9], [6.6, 5.4, 1.2], [8.2, 5.3, 1.4]], 0.14, 0.07); m.pop();
  },
};

// ── l42 ── обломок балкона, на нём банка с окурками: два слоя, нижний старше. Банка держит лист.
//   Тронешь — прислонённый окурок упал на другой, и из горлышка вышло колечко дыма, как будто кто-то выдохнул. Никого
const JARX = -1.9, JARZ = 0.5;
const l42 = {
  r: 10, eye: [0, 4.8, 1.4], reach: 66, hit: 'glass', soft: 2.6, lv: 0.03, before: 1.05, rest: 5, tag: q => ({ p: [6.1, 9.6 + q.ground(0, 0), -3.1], string: 1 }), tagAsh: q => ({ p: [6.1, 9.6 + q.ground(0, 0), -3.1], string: 1 }), feet: [[-4.6, 0, 3.6], [0, 0, 4], [4.6, 0, 3.6]],
  paper: { look: { w: 4.6, h: 6, ny: 7, z: droop(-0.4, 0.14) }, words: { ink: 'hand', size: 0.46, lead: 0.72, top: 1 }, held: q => pose(1, 2.62 + q.ground(0, 0), 3.2, -0.12, FLAT), ash: q => pose(1, 2.62 + q.ground(0, 0), 3.2, -0.12, FLAT) },
  build(m, q) {
    const near = q.near, g0 = q.ground(0, 0), st = soot(T(0.42), q), fe = own(m, soot(IRON, q)); m.move(0, g0, 0);
    // плита: слева ровный край, справа излом с арматурой; перила — что осталось
    const P = [[-8.4, -4.2], [6.4, -4.2], [8.1, -2.2], [6.6, -0.6], [8.4, 1], [7, 2.4], [7.6, 4.2], [-8.4, 4.2]], id = m.id(); m.poly(P.map(([x, z]) => [x, 2.5, z]).reverse(), { ...st, id }); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; m.quad([a[0], -2.2, a[1]], [a[0], 2.5, a[1]], [b[0], 2.5, b[1]], [b[0], -2.2, b[1]], { ...st, tone: st.tone * (i > 0 && i < 6 ? 0.5 : 0.9), id: i > 0 && i < 6 ? m.id() : id }); });
    for (const [x, z, a, b] of [[7.2, -1.2, 2.6, 0.9], [7.6, 1.6, 2, -0.7], [7, 3.2, 1.5, 0.3]]) m.tube([[x - 1, 1.2, z], [x + a * 0.6, 1.3, z], [x + a, 1.3 + b, z + 0.4]], 0.17, 3, fe);
    for (let i = 0; i < 6; i++) { const x = -7.6 + i * 2.7, h = [12.4, 12.4, 12.4, 12.4, 11.6, 9.8][i]; m.tube(i > 3 ? [[x, 2.4, -3.4], [x + 0.12 * (i - 3), h * 0.6, -3.4], [x + 0.5 * (i - 3), h, -3.1]] : [[x, 2.4, -3.4], [x, h, -3.4]], 0.2, near ? 4 : 3, fe); } m.tube([[-8.2, 12.5, -3.4], [1.4, 12.5, -3.4], [3.6, 12, -3.3], [6.2, 10, -3.1]], 0.36, near ? 5 : 3, fe);
    // банка: снизу слежавшееся, сверху — свои, на виду фильтр и обугленный конец
    m.push().move(JARX, 2.62, JARZ); const R = 2.5, prof = [[R - 0.1, 0], [R, 0.3], [R, 4.8], [2, 5.6], [2, 6.2]], sides = near ? 6 : 4;
    const stub = (x, y, z, a, b, l, r = 0.25) => { m.push().move(x, y, z).rotY(a).rotX(b); m.tube([[0, 0, -l / 2], [0, 0, -l / 2 + 0.55]], r * 1.03, sides, { ...own(m, T(0.42, { emis: 0.05 })), cap: near }); m.tube([[0, 0, -l / 2 + 0.55], [0, 0, l / 2 - 0.22]], r, sides, bone(m)); m.tube([[0, 0, l / 2 - 0.22], [0, 0, l / 2]], r * 0.92, sides, { ...ink(m), cap: true }); m.pop(); };
    m.lathe([[R - 0.24, 0.25], [R - 0.22, 1.7]], near ? 14 : 8, { smooth: true, ...own(m, T(0.07)) }); m.lathe([[R - 0.22, 1.7], [1.2, 1.95], [0, 1.85]], near ? 9 : 6, own(m, T(0.16))); if (near) for (let i = 0; i < 26; i++) { const a = roll(1, i) * TAU, y = 0.45 + 1.1 * roll(2, i), l = 0.34 + 0.3 * roll(3, i), on = round(R - 0.22), x = a * (R - 0.22), t = 0.5 * (roll(4, i) - 0.5); m.quad(on(x - l, y - 0.09 - t * 0.3, 0.03), on(x + l, y - 0.09 + t * 0.3, 0.03), on(x + l, y + 0.09 + t * 0.3, 0.03), on(x - l, y + 0.09 - t * 0.3, 0.03), own(m, i % 4 ? T(0.34) : T(0.6))); }
    const TOP = [[-0.9, 2.2, 0.9, 0.5, 0.1], [0.7, 2.2, 1.1, 1.9, 0], [0.1, 2.25, -0.9, 0.1, 0.1], [-1.1, 2.6, -0.3, 2.6, 0.2], [1.2, 2.55, -0.1, 0.7, -0.15], [0.1, 2.75, 1.2, 1.3, 0.12], [-0.2, 3, 0.1, 2.2, -0.2], [1, 3.05, 0.9, 2.9, 0.15], [-1.2, 3.1, 0.7, 1.1, -0.25], [0.3, 3.4, 0.6, 0.4, 0.2], [-0.5, 3.5, -0.7, 1.8, 0.25]]; TOP.slice(0, near ? 11 : 6).forEach(([x, y, z, a, b], i) => stub(x, y, z, a, b, 1.7 + 0.5 * roll(6, i)));
    // прислонённый к стеклу падает на другой
    { const k = back(q, 0.08, 0.36, 5), h = q.open > 0.3 && q.open < 0.6 ? 0.16 * Math.sin(Math.PI * cl((q.open - 0.36) / 0.18)) : 0; m.push().move(1.35, 3.3 + h, 0.9).rotY(0.95).rotX(mix(-1.22, -0.1, k)).move(0, 0, 0.95); stub(0, 0, 0, 0, 0, 2.1); m.pop(); }
    if (q.ash) { const o = own(m, T(0.05)), n = near ? 20 : 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = Math.cos((a + b) / 2 - 0.1); if (c > 0.6) continue; for (let j = 0; j + 1 < prof.length; j++) { const S = (t, [r, y]) => [Math.sin(t) * r, y, Math.cos(t) * r]; m.quad(S(a, prof[j]), S(b, prof[j]), S(b, prof[j + 1]), S(a, prof[j + 1]), o); } } }
    glass(m, q, prof, { at: [JARX, JARZ] }); if (near) m.lathe([[2.05, 5.7], [2.18, 5.8], [2.18, 5.95], [2.05, 6.05]], 18, { smooth: true, ...bone(m) });
    // один ещё не погас
    if (near && !q.ash) wisps(m, q, 0.5, 4, 0.4, { n: 1, h: 9, w: 0.2, v: 0.2 });
    // колечко: из горлышка вверх, шире и тоньше. Сгорело — вместо дыма зола
    if (near && q.open > 0.26 && q.open < 2.3) { const t = (q.open - 0.26) / 2.04, u = 1 - (1 - t) ** 2.2, R1 = 1 + 2.9 * u, r1 = 0.62 * Math.min(1, t * 9) * (1 - t) ** 0.7, A = Math.atan2(q.ex - JARX, q.ez - JARZ), K = 20, L = [], h = haze(m, q, q.ash ? 0.7 : 1); for (let i = 0; i <= K; i++) { const a = i / K * TAU, e = 1 + 0.07 * Math.sin(a * 3 + q.open * 5); L.push([Math.sin(a) * R1 * e, 0.12 * Math.sin(a * 2 + q.open * 4), Math.cos(a) * R1 * e]); } m.push().move((q.wx || 0) * 1.4 * t, 6.6 + 10.5 * u, 0).rotY(A).rotX(0.62); m.tube(L, a => r1 * (0.75 + 0.5 * Math.sin(a * 19) ** 2), 5, h); m.pop();
      if (q.open < 0.95) for (let i = 0; i < 9; i++) { const v = (q.open - 0.26) / 0.69, a = roll(1, i) * TAU, d = (0.5 + 1.7 * v) * (0.4 + roll(2, i)), s = (0.3 + 0.55 * v) * (1 - v) ** 0.5; if (s > 0.06) puff(m, q, Math.sin(a) * d, 6.2 + 3.4 * v * (0.5 + roll(3, i)), Math.cos(a) * d, s, s * 0.85, h); } }
    m.pop();
  },
};

// ── l46 ── котелок у порога крипты; крышка сдвинута на палец, под донцем листок вместо салфетки. Ещё тёплый
const l46 = {
  r: 8, eye: [0, 3.6, 1], reach: 66, hit: 'tin', soft: 1.6, lv: 0.04, before: 0.75, tag: q => ({ p: stood(q, 0, 0, [0.95, 9.78, -2.86]), yaw: 0.1, string: 0.6 }), tagAsh: q => ({ p: stood(q, 0, 0, [0.95, 9.78, -2.86]), yaw: 0.1, string: 0.6 }), feet: [[0, 0, 3.8]],
  paper: { look: { w: 8.4, h: 8.4, curl: 0.3, nx: 3 }, words: { ink: 'hand', size: 0.52, lead: 0.78, top: -2.05, left: -3.4, right: 3.4, bottom: -3.8 }, held: q => laid(q, 0.3, 2.1, 0.16), ash: q => laid(q, 0.3, 2.1, 0.16), draw(m, on, q) { frame(m, on, 7.8, 7.8, 0.09); if (q.near) { const o = ink(m); for (const [x, y, r, a0, a1] of [[-0.9, 1.75, 3.1, 2.3, 4.7], [0.85, 1.6, 3.15, 1.7, 3.9]]) { const P = []; for (let i = 0; i <= 14; i++) { const t = mix(a0, a1, i / 14); P.push([x + Math.sin(t) * r, y + Math.cos(t) * r]); } stroke(m, on, P, 0.075, o, 0.04); } } } },
  build(m, q) {
    const near = q.near, n = near ? 22 : 11, j = Math.abs(Math.sin(q.open * 13)) * kick(q, 0, 0.6), lip = (P, o) => m.lathe(near ? P : P.filter((_, i) => i % 2 === 0 || i === P.length - 1), n, { smooth: true, ...own(m, o) }); stand(m, q, 0, 0).move(0, 0.24, 0);
    lip([[2.6, 0], [3.4, 0.45], [3.9, 1.7], [3.95, 3.4], [3.7, 4.9]], soot(TIN, q, 0.1)); lip([[3.7, 4.8], [3.95, 5], [3.95, 5.35], [3.6, 5.4]], soot(T(0.85), q, 0.24)); lip([[3.6, 5.3], [3.4, 4.2], [0, 4.1]], T(0.05)); if (near) lip([[3.98, 3.55], [3.94, 3.75]], INK);
    // дужка откинута назад; ушки
    for (const s of [-1, 1]) m.box(s * 3.95 - 0.35, 4, -0.5, s * 3.95 + 0.35, 5.1, 0.5, own(m, soot(IRON, q))); m.tube(spline([[-4.1, 4.7, 0], [-4.2, 7, -1.2], [-2.6, 9.2, -2.5], [0, 10, -3], [2.6, 9.2, -2.5], [4.2, 7, -1.2], [4.1, 4.7, 0]], near ? 3 : 1), 0.2, near ? 5 : 3, own(m, soot(IRON, q))); m.push().move(0, 10, -3).rotZ(Math.PI / 2); m.lathe([[0.42, -1.3], [0.42, 1.3]], near ? 6 : 4, { ...own(m, soot(WOOD, q, 0.2)), cap: 'ud' }); m.pop();
    // крышка: два пояска, ручка
    m.push().move(1.1, 5.42 + 0.95 * j, 0.6).rotZ(-0.08 - 0.13 * j).rotX(0.05 + 0.09 * j); const cap = soot(T(0.74), q, 0.14); lip([[3.75, 0], [4.05, 0.05], [4.05, 0.35]], cap); lip([[4.05, 0.35], [3.1, 0.62]], cap); lip([[3.1, 0.62], [2.8, 0.95], [1.2, 1.25], [0.5, 1.3]], cap); lip([[0.4, 1.2], [0.4, 1.55], [0.85, 1.75], [0.8, 2.15], [0, 2.35]], soot(IRON, q)); m.pop();
    if (near && !q.ash) wisps(m, q, -3, 5.5, 0.2, { n: 2, h: 9, w: 0.42, v: 0.2, k: 1 + 0.7 * j });
  },
};

// ── l50 ── сток трубопровода: колено выходит из глухого торца большой трубы (она слева, до торца — TORETS единиц), стояк уходит в землю, отвод заглушен фланцем; к нему присох мокрый лист.
//   Из-под листа капает, и расплылось ровно там, где имя. Место и поворот (scraptable.js) — под этот торец: сдвинешь одно — двигай и другое. Сгорело — труба ушла, стояк оборван
let BUBBLE = 0;
const DUCT = { y: 9.2, z: -5.4, r: 3, end: -8.4, top: 18.8 };
const l50 = {
  r: 9, eye: [0, 8.8, 2], reach: 76, hit: 'clay', soft: 2, lv: 0.05, before: 0.85, tag: q => ({ p: [4.02, DUCT.y + 1.66 + q.ground(0, 0), 2.74], yaw: 0.1, string: 1.2 }), tagAsh: q => ({ p: [4.02, DUCT.y + 1.66 + q.ground(0, 0), 2.74], yaw: 0.1, string: 1.2 }), feet: q => [[0, 0.2, 3.4], [0, -5, 3], ...(q.ash ? [] : [[-5.4, -5.4, 3]])], loop: { every: q => (q.ash ? 0 : 2.6), body: 'shell', soft: 3, lv: 0.012, R: 60, rate: 0.6 },
  paper: { look: { w: 6, h: 7.4, nx: 8, ny: 9, torn: 'lb', z: (x, y) => 0.02 + 1.7 * BUBBLE * Math.max(0, 1 - ((x + 0.3) / 2.5) ** 2) * Math.max(0, 1 - ((y - 0.2) / 2.9) ** 2) }, words: null, held: q => pose(-0.2, DUCT.y - 0.5 + q.ground(0, 0), 2.44, 0, 0, -0.05), ash: q => pose(-0.2, DUCT.y - 0.5 + q.ground(0, 0), 2.44, 0, 0, -0.05),
    draw(m, on, q) { const a = ink(m), up = 0.05 + 0.13 * BUBBLE, R = [['ТОКСИЧНОСТЬ', 2.35, 4.9], ['ПОДТВЕРЖДЕНА.', 1.4, 4.9], ['ПРОДОЛЖАЕМ.', 0.45, 4.3]]; for (const [s, y, w] of R) q.near ? setType(m, on, s, a, { face: 'sign', h: 0.62, x: -2.4, y, fit: w, n: up }) : patch(m, on, -2.4, y + 0.12, -2.4 + w, y + 0.5, a);
      // подпись: уцелели края, середина стекла вниз
      stroke(m, on, [[-2.3, -0.75], [-1.7, -0.75]], 0.12, a, up); if (q.near) { setType(m, on, 'D', a, { face: 'poster', h: 0.72, x: -1.35, y: -1.05, n: up }); setType(m, on, 'pon', a, { face: 'poster', h: 0.72, x: 0.05, y: -1.05, n: up }); setType(m, on, '196X', a, { face: 'poster', h: 0.62, x: 1.45, y: -2.2, n: up }); } else { patch(m, on, -1.35, -1, -0.95, -0.4, a); patch(m, on, 0.05, -1, 0.95, -0.5, a); }
      for (const [x, l, w] of [[-0.62, 1.7, 0.16], [-0.4, 2.5, 0.12], [-0.18, 1.2, 0.2], [1.12, 2, 0.16], [1.32, 1.3, 0.1]]) { patch(m, on, x - w, -1.05, x + w, -0.5, a, up); stroke(m, on, [[x, -1], [x + 0.04, -1 - l * 0.6], [x, -1 - l]], w * 0.9, a, up); }
      if (q.near) for (const P of [[[-2.6, -2.6], [-1.6, -2.9], [-0.9, -2.7]], [[2.7, 0.9], [2.3, 0.2], [2.5, -0.6]], [[0.6, -3.2], [1.6, -3], [2.4, -3.25]]]) stroke(m, on, P, 0.05, a, up); } },
  build(m, q) {
    BUBBLE = q.state === 1 ? 0 : kick(q, 0, 0.8) * (q.ash ? 0.25 : 1); const near = q.near, g = q.ground, n = near ? 14 : 7, F = near ? 3 : 1, o = soot(T(0.24), q); m.move(0, g(0, 0), 0);
    // стояк: из земли вверх и коленом — к торцу большой трубы; у торца — воротник на болтах. Без трубы он оборван, край рваный
    const { y: H, z: Z, r: R, end: E, top: Y } = DUCT, pipe = own(m, o), ring = own(m, soot(T(0.4), q)); m.push().move(0, 1, Z); m.lathe([[4.1, -2], [4.1, 0.5], [3.4, 0.6]], n, ring); m.pop();
    if (!q.ash) { m.sweep([[0, -3, Z], [0, 6, Z], [0, Y - 4.4, Z], [-0.7, Y - 1.8, Z], [-2.2, Y - 0.4, Z], [-4.4, Y, Z], [E - 0.6, Y, Z]], R, n, { ...pipe, fine: F }); m.push().move(E + 1.1, Y, Z).rotZ(Math.PI / 2); m.lathe([[4.3, 0], [4.3, 1]], near ? 16 : 9, { ...ring, id: m.id(), cap: 'd' }); m.pop(); if (near) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; m.push().move(E + 1.1, Y + Math.cos(a) * 3.65, Z + Math.sin(a) * 3.65).rotZ(-Math.PI / 2); m.lathe([[0.4, 0], [0.4, 0.4]], 5, { ...own(m, T(0.6)), cap: 'u' }); m.pop(); } }
    else { const N = near ? 14 : 8, top = i => 13.6 + 2.6 * roll(9, i % N), P = (i, y, r) => [Math.sin(i / N * TAU) * r, y, Z + Math.cos(i / N * TAU) * r], in1 = own(m, T(0.06)); m.sweep([[0, -3, Z], [0, 6, Z], [0, 13.6, Z]], R, n, { ...pipe, fine: 1 }); for (let i = 0; i < N; i++) { m.quad(P(i, 13.5, R), P(i + 1, 13.5, R), P(i + 1, top(i + 1), R + 0.25), P(i, top(i), R + 0.25), pipe); m.quad(P(i + 1, 13.5, R - 0.25), P(i, 13.5, R - 0.25), P(i, top(i), R), P(i + 1, top(i + 1), R), in1); } m.poly(m.ring(N, 13.5, R - 0.2).map(([x, y, z]) => [x, y, z + Z]), in1); }
    m.sweep([[0, H, Z], [0, H, 1]], R, n, { ...pipe, id: m.id(), fine: 1 });
    // фланец и болты
    const f = near ? 20 : 12; m.push().move(0, H, 0.6).rotX(Math.PI / 2); m.lathe([[5.2, 0], [5.2, 0.8]], f, { smooth: true, ...own(m, soot(T(0.36), q)) }); m.lathe([[5.2, 0.95], [5.2, 1.7]], f, { ...own(m, soot(T(0.42), q)), cap: 'u' }); if (near) m.lathe([[4.7, 0.7], [4.7, 1]], f, ink(m)); m.pop();
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; m.push().move(Math.sin(a) * 4.35, H + Math.cos(a) * 4.35, 2.3).rotX(Math.PI / 2); m.lathe([[0.46, 0], [0.46, 0.42]], near ? 6 : 4, { ...own(m, soot(T(0.6), q)), cap: 'u' }); m.pop(); }
    if (near && !q.ash && q.open > 0.2 && q.open < 1.2) { const o = bone(m); for (let i = 0; i < 6; i++) { const t = q.open - 0.22 - 0.09 * roll(2, i), y = H - 4.1 - 30 * t * t, x = -2.1 + i * 0.78, e = 0.2 + 0.12 * roll(3, i); if (t > 0 && y > g(x, 3.1) - g(0, 0) + 0.2) { m.push().move(x, y, 2.95 + 0.4 * t).scale(e, e * 1.6, e); m.lathe([[0, -1], [0.8, -0.6], [1, 0], [0.5, 0.8], [0, 1.4]], 6, { smooth: true, ...o }); m.pop(); } } }
    // лужа и капля: с нижней кромки фланца — в лужу; у лужи блик по краю, иначе в тени торца её не видно
    if (!q.ash) { const G = (x, z) => g(x, z) - g(0, 0), w = own(m, DAMP), N = 14, W = [2.9, 3.4, 3, 2.4, 2.9, 3.6, 3.3, 2.6, 3, 3.5, 3.1, 2.5, 2.8, 3.2], X = 0.5, V = 2.7, rim = (i, k = 1) => { const a = i / N * TAU, r = W[(i % N + N) % N] * 1.12 * k, x = Math.sin(a) * r, z = 4.2 + Math.cos(a) * r * 0.66; return [x, G(x, z) + 0.12, z]; }; m.poly(W.map((_, i) => rim(i)), w); { const o = bone(m); for (const L of near ? [[-1, 0, 1, 2, 3], [6, 7, 8]] : [[-1, 0, 1, 2]]) m.tube(L.map(i => rim(i, 0.97)), 0.07, 3, o); }
      if (near) { const u = (q.calm ? 0.3 : q.t % 2.6) / 2.6, y0 = H - 4.75, t = u * 2.6 - 1.7, y = t < 0 ? y0 : y0 - 32 * t * t, e = t < 0 ? 0.14 + 0.24 * smooth(u / 0.62) : 0.36; if (y > G(X, V) + 0.2) { m.push().move(X, y, V).scale(e, e * (t > 0.05 ? 1.9 : 1.4), e); m.lathe([[0, -1], [0.8, -0.6], [1, 0], [0.5, 0.8], [0, 1.4]], 7, { smooth: true, ...bone(m) }); m.pop(); } const r = (u * 2.6 - 2.14 + 2.6) % 2.6; if (r < 1) for (const d of [0, 0.22]) { const k = r - d; if (k <= 0) continue; const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; P.push([X + Math.sin(a) * (0.3 + 2.1 * k), G(X, V) + 0.2, 3.7 + Math.cos(a) * (0.2 + 1.35 * k)]); } m.tube(P, 0.08 * (1.15 - k), 3, bone(m)); } } }
  },
};

// ── l52 ── пузырёк из-под таблеток на бортике, в нём скрученный рецепт: край раскрутился и свесился. Дозы растут по строке на визит
const l52 = {
  r: 9, eye: [0.4, 5.4, 1.4], reach: 66, hit: 'bakelite', soft: 2, lv: 0.035, before: 0.95, rest: 3, tag: q => ({ p: [-6.4, 5.8 + q.ground(0, 0), 3.05], string: 1 }), tagAsh: q => ({ p: [-6.4, 5.8 + q.ground(0, 0), 3.05], string: 1 }), feet: [[-5.4, 0, 2.4], [-1.8, 0, 2.4], [1.8, 0, 2.4], [5.4, 0, 2.4]],
  build(m, q) {
    const near = q.near, n = near ? 16 : 8, TOP = 5.9; m.move(0, q.ground(0, 0), 0); m.box(-8.8, -1.6, -2.7, 8.8, TOP - 0.9, 2.6, own(m, soot(T(0.34), q))); m.box(-9.1, TOP - 0.9, -3, 9.1, TOP, 2.9, own(m, soot(T(0.3), q)));
    // пузырёк катится от края и назад; в огне оплыл — просел
    const r = 2.05, k = (q.ash ? 0.25 : 1) * kick(q, 0, 0.9), z = 0.8 - 2.2 * k, turn = -(z - 0.8) / r, S = q.ash ? 0.56 : 1, X0 = -6.6, X1 = -0.2; m.push().move(0, TOP + r * S, z);
    m.push(); if (q.ash) m.scale(1, S, 1.16); m.rotX(-turn).rotZ(-Math.PI / 2); const body = q.ash ? T(0.07) : T(0.17); m.lathe([[r - 0.25, X0], [r, X0 + 0.25], [r, X1], [r - 0.35, X1 + 0.35], [r - 0.35, X1 + 1.3]], n, { smooth: true, ...own(m, body) }); m.poly(m.ring(n, X0, r - 0.25).reverse(), own(m, body));
    if (!q.ash) { for (const y of [X1 + 0.6, X1 + 1.05]) m.lathe([[r - 0.32, y], [r - 0.2, y + 0.06], [r - 0.2, y + 0.18], [r - 0.32, y + 0.24]], n, bone(m)); const on = (x, y, u = 0) => { const a = x / r; return [Math.sin(a) * (r + u + 0.05), y, Math.cos(a) * (r + u + 0.05)]; }, L = bone(m), K = near ? 8 : 4, y0 = X0 + 1.5, y1 = X1 - 1; for (let i = 0; i < K; i++) { const a = mix(-3, 2.7, i / K), b = mix(-3, 2.7, (i + 1) / K); m.quad(on(a, y0), on(b, y0), on(b, y1), on(a, y1), L); } const a = ink(m); for (let i = 0; i < (near ? 5 : 2); i++) { const x = near ? -1.95 + i * 0.62 : -1.2 + i * 1.3, l = near ? [3, 2.4, 3.1, 1.7, 2.7][i] : 2.6; patch(m, on, x, y0 + 0.4, x + 0.2, y0 + 0.4 + l, a, 0.03); } }
    m.pop();
    // рецепт: виток в горлышке, край — вниз с бортика
    const W0 = 1.3, W1 = 7, R = 1.3 * (q.ash ? 0.85 : 1), o = bone(m), drop = 5.9, C1 = near ? 9 : 5, top = -r * S, z0 = 3.15 - z, wind = i => { const a = mix(-0.4, 4.9, i / C1); return [Math.cos(a) * R, Math.sin(a) * R]; };
    const F = []; for (let i = C1; i >= 0; i--) F.push(wind(i)); const y0 = F[F.length - 1][0], N = near ? 8 : 5; for (let i = 1; i <= N; i++) { const u = i / N; F.push(u < 0.3 ? [mix(y0, top + 0.2, (u / 0.3) ** 1.6), mix(R * 0.6, z0, smooth(u / 0.3))] : [mix(top + 0.2, top + 0.2 - drop, (u - 0.3) / 0.7), z0 + 0.4 * Math.sin(Math.PI * (u - 0.3) / 0.7) + 0.05]); }
    for (let i = 0; i + 1 < F.length; i++) { const [a, b] = [F[i], F[i + 1]], t = i < C1 ? 0 : (i - C1) / N, t1 = i < C1 ? 0 : (i + 1 - C1) / N; m.quad([W0 + 0.4 * t, a[0], a[1]], [W1 + 0.4 * t, a[0], a[1]], [W1 + 0.4 * t1, b[0], b[1]], [W0 + 0.4 * t1, b[0], b[1]], o); }
    const on = (u, v, d = 0) => [W0 + 0.35 + u, top + 0.2 + v, z0 + 0.4 * Math.sin(Math.PI * cl(-v / drop)) + 0.1 + d], a = ink(m); let v = 0.1; for (const [s, h, w] of [['10', 0.76, 1.9], ['20', 0.98, 2.3], ['40', 1.24, 2.6], ['80', 1.5, 2.7]]) { v -= h; if (near) setType(m, on, s, a, { face: 'sign', h, x: 0.25, y: v, n: 0.03 }); else patch(m, on, 0.25, v, 0.3 + h, v + h, a, 0.03); stroke(m, on, [0, 1, 2, 3, 4, 5].map(i => [5.25 - w + w * i / 5, v + h * 0.4 + 0.22 * (i % 2 ? 1 : -0.7)]), 0.11, a, 0.03); v -= 0.24; }
    m.pop();
    // крышка с насечкой — рядом, вверх донцем
    if (!q.ash) { m.push().move(-7.5, TOP + 0.02, 1.4).rotY(0.3); m.lathe([[1.35, 0], [1.35, 1]], near ? 14 : 7, { ...bone(m), cap: 'u' }); if (near) { const c = ink(m); for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; m.push().rotY(a); m.box(-0.06, 0.1, 1.33, 0.06, 0.85, 1.4, c); m.pop(); } m.lathe([[1.05, 1.02], [0.95, 1.02]], 14, c); } m.pop(); }
  },
};

// ── l58 ── склянка с пробой на штативе у озера, на нём же бирка протокола. Вода прозрачная, и в ней вверх ногами труба с дымом, которой напротив нет: висит от самой воды, дым стелется по донцу
const l58 = {
  r: 8, eye: [0.6, 7.4, 0], reach: 66, hit: 'glass', soft: 3, lv: 0.025, before: 0.9, tag: q => ({ p: [-4.75, 11.05 + q.ground(0, 0), -0.92], yaw: -0.1, string: 0.9 }), tagAsh: q => ({ p: [-4.75, 11.05 + q.ground(0, 0), -0.92], yaw: -0.1, string: 0.9 }), feet: [[-0.8, 0, 3.6]],
  paper: { look: { w: 4.2, h: 5.4, curl: 0.2 }, words: { size: 0.43, lead: 0.66, top: 1.65 }, held: q => pose(6.3, 7.9 + q.ground(0, 0), 0.9, -0.16 + sway(q, 0.1, 0.9), 0.02, -0.03 + sway(q, 0.04, 1.2)), ash: q => pose(6.3, 7.9 + q.ground(0, 0), 0.9, -0.16, 0.02, -0.03), draw(m, on) { disc(m, on, 0, 2.3, 0.18, 0.18, ink(m), 0.05, 6); } },
  build(m, q) {
    const near = q.near, w = own(m, soot(IRON, q)), n = near ? 22 : 10, hoop = (r, y, t) => { const P = []; for (let i = 0; i <= n; i++) P.push([Math.sin(i / n * TAU) * r, y, Math.cos(i / n * TAU) * r]); m.tube(P, t, near ? 4 : 3, w); }; m.move(0, q.ground(0, 0), 0);
    // штатив: стержень воткнут позади, внизу кольцо под донце, вверху — лапка за горло; крючок с биркой
    m.tube([[-4.4, -1.5, -1.6], [-4.4, 14.4, -1.6]], 0.3, near ? 6 : 4, w); egg(m, -4.4, 14.5, -1.6, 0.48, 0.48, 0.48, w, near ? 6 : 4, false); hoop(3, 1.9, 0.2); m.tube([[-4.4, 1.9, -1.6], [-2.6, 1.9, -0.9]], 0.24, 4, w); m.tube([[-4.4, 11.5, -1.6], [-1, 11.5, -0.4]], 0.24, 4, w); for (const y of [1.9, 11.5]) m.box(-5, y - 0.5, -2.2, -3.8, y + 0.5, -1, own(m, soot(T(0.4), q))); hoop(1.35, 11.5, 0.22); m.tube([[1.2, 11.5, 0.3], [4.2, 11.9, 0.7], [6.2, 11.7, 0.8], [6.3, 10.2, 0.9]], 0.15, 3, w);
    const prof = [[2.9, 2.1], [3.4, 2.6], [3.4, 8.8], [2.5, 10.2], [1.12, 11], [1.12, 12.8], [1.45, 13]], L = 9.6, A = Math.atan2(q.ex, q.ez), W = 2.86; m.push().move(0, 12.5, 0); m.lathe([[0.95, 0], [1.2, 0.9], [1.6, 1.1], [1.6, 1.8], [0, 2]], near ? 9 : 6, { smooth: true, ...own(m, soot(T(0.3), q)) }); m.pop();
    // вода: уровень качнулся и сразу стал ровным
    const k = kick(q, 0, 0.75), tilt = 0.3 * k * Math.sin(q.open * 16), up = x => L + tilt * x, wob = y => (near && !q.calm ? 0.045 * Math.sin(y * 5 + q.t * 2.2) : 0) + 0.36 * k * Math.sin(y * 4 + q.open * 19), P = []; m.push().rotY(A); for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.sin(a) * W; P.push([x, up(x), Math.cos(a) * W]); } m.tube(P, 0.09, 3, bone(m)); if (near) for (const [x0, x1, z] of [[-2, -0.4, 1.1], [0.5, 1.9, -0.6], [-1.3, -0.5, -1.6]]) m.quad([x0, up(x0), z], [x1, up(x1), z], [x1, up(x1), z - 0.12], [x0, up(x0), z - 0.12], bone(m));
    // отражение: одна труба во всю воду — подошва у поверхности, жерло внизу, у жерла два пояса; дым одним телом стелется по донцу. Картинка откинута к глазу: сверху она не сплющена. Рябь сдвигает полосы
    const a = ink(m), b = bone(m), on = (x, y, d = 0) => [x, y, d], C = 1.3, y0 = L - 0.1, y1 = 4.7, S = near ? 12 : 6, half = u => mix(0.86, 0.5, u) + 0.3 * Math.max(0, 1 - u * 8), dark = u => (u > 0.62 && u < 0.74) || (u > 0.84 && u < 0.96), cut = [...Array.from({ length: S + 1 }, (_, i) => i / S), 0.62, 0.74, 0.84, 0.96].sort((p, r) => p - r);
    m.move(0, 6.2, 0).rotX(-0.62 * Math.atan2(Math.max(0, q.ey - 7), Math.hypot(q.ex, q.ez) || 1)).move(0, -6.2, 0);
    for (let i = 0; i + 1 < cut.length; i++) { const u = cut[i], v = cut[i + 1]; if (v - u < 1e-3) continue; const y = mix(y0, y1, u), Y = mix(y0, y1, v), d = wob(y), d1 = wob(Y); m.quad(on(C - half(v) + d1, Y), on(C + half(v) + d1, Y), on(C + half(u) + d, y), on(C - half(u) + d, y), dark((u + v) / 2) ? a : b); } patch(m, on, C - 0.74 + wob(y1), y1 - 0.24, C + 0.74 + wob(y1), y1, b, 0.01);
    { const e = { ...b, id: m.id() }, D = near ? 10 : 6; for (const [x, y, r] of [[1.25, 4.1, 0.42], [0.85, 3.62, 0.64], [0.1, 3.34, 0.86], [-0.85, 3.42, 1.04], [-1.75, 3.86, 0.98], [-2.3, 4.6, 0.68]]) disc(m, on, x + wob(y), y, r, r * 0.9, e, 0.02, D); if (near) for (const [x, y, r] of [[0.35, 3.25, 0.46], [-0.8, 3.4, 0.6], [-1.7, 3.95, 0.56]]) stroke(m, on, [0, 1, 2, 3, 4].map(i => { const t = -0.7 - i * 0.62; return [x + Math.cos(t) * r + wob(y), y + Math.sin(t) * r * 0.86]; }), 0.1, a, 0.05); }
    m.pop(); glass(m, q, prof, { base: 0.3, w: 0.16, gl: [[0.42, 0.7, 0], [0.5, 0.62, 0.17]] });
  },
};

// ── l60 ── снимок под галькой на берегу, рядом сложенный зонт в полоску. E переворачивает: на обороте строка от руки
const l60 = {
  r: 9, eye: q => (q.ash ? [1, 0.8, 2.6] : [-0.6, 3, 1.6]), reach: 74, hit: 'shell', soft: 2.4, lv: 0.03, before: 1.05, rest: 7, tag: q => down(q, 5.3, 3.4, 0.95), tagAsh: q => down(q, 5.3, 3.4, 0.95), feet: q => (q.ash ? [] : [[-6.4, -2.6, 1.3]]),
  paper: { look: { w: 8, h: 6, curl: 0 }, words: null, held: q => l60.lie(q, Math.PI * back(q, 0.05, 0.85, 7)), ash: q => l60.lie(q, 0),
    draw(m, on, q) {
      const a = ink(m), b = bone(m), sea = [0.35, 1.25]; stroke(m, on, [[-3.5, -2.1], [3.5, -2.1], [3.5, 2.5], [-3.5, 2.5], [-3.5, -2.1]], 0.12, a); patch(m, on, -3.5, sea[0], 3.5, sea[1], a, 0.04); if (q.near) for (const [x, y, l] of [[-3, 0.98, 1.1], [-1, 1.04, 1.6], [1.5, 0.95, 1.2], [-2.2, 0.7, 1.7], [0.7, 0.66, 1.5], [-3.1, 0.48, 0.8]]) patch(m, on, x, y - 0.035, x + l, y + 0.035, b, 0.06);
      // пляж: зонт, под ним и рядом — немного
      const U = [1.75, -0.35], n = 6; for (let i = 0; i < n; i++) { const t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n; m.tri(on(U[0], U[1] + 0.05, 0.08), on(U[0] + Math.cos(t0) * 1.35, U[1] + Math.sin(t0) * 1.15, 0.08), on(U[0] + Math.cos(t1) * 1.35, U[1] + Math.sin(t1) * 1.15, 0.08), i % 2 ? b : a); } patch(m, on, U[0] - 0.05, U[1] - 1.35, U[0] + 0.05, U[1] + 0.1, a, 0.07);
      for (const [x, y, h] of q.near ? [[-2.5, -0.35, 1.1], [-1.95, -0.5, 0.85], [0.1, -0.05, 0.9]] : [[-2.3, -0.4, 1.1]]) { patch(m, on, x - 0.14, y - h / 2, x + 0.14, y + h * 0.3, a, 0.07); disc(m, on, x, y + h * 0.42, 0.17, 0.17, a, 0.07, 7); if (q.near) for (const s of [-1, 1]) stroke(m, on, [[x + s * 0.07, y - h * 0.45], [x + s * 0.17, y - h * 0.85]], 0.1, a, 0.07); }
      if (q.near) { for (let i = 0; i < 20; i++) { const x = -3.2 + 6.3 * roll(2, i), y = -1.95 + 0.8 * roll(3, i); patch(m, on, x, y, x + 0.13, y + 0.06, a, 0.055); } setType(m, on, '1982', a, { face: 'sign', h: 0.42, x: 3.5, y: -2.72, align: 'r', n: 0.05 }); }
      // оборот: писали, перевернув через верхний край
      const un = (x, y, u = 0.04) => on(x, -y, -u); write(m, un, { text: 'переполнено.\nне поедем больше', ink: 'hand', size: 0.76, lead: 1.25, top: 0.9, left: -3.1, right: 3.4, near: q.near, seed: 4 }); } },
  // лежит на песке; f — сколько перевернулся
  lie(q, f) { const z = 2.6, x = 1.2, g = q.ground, a = Math.atan((g(x, z - 2) - g(x, z + 2)) / 4); return pose(x, g(x, z) + 0.2 + 3.1 * Math.sin(f), z, 0.12, FLAT + a - f, 0); },
  build(m, q) {
    const g = q.ground, near = q.near, k = back(q, 0.05, 0.85, 7); m.push().move(-2.5, g(-2.5, 0.4) + 0.1 + 2.6 * Math.sin(Math.PI * k), 0.4).rotY(k * 2).scale(1.25, 1, 1); rock(m, 1.35, 1.25, 4, soot(T(0.42), q)); m.pop();
    if (q.ash) { m.push().move(-6.4, g(-6.4, -2.6), -2.6); cinders(m, 2.6, 4); m.pop(); return; }
    // зонт сложен, воткнут; полосы поперёк, внизу фестоны, перехвачен хлястиком
    m.push().move(-6.6, g(-6.6, -2.6) - 1.2, -2.6).rotZ(-0.2).rotX(-0.12); const pole = own(m, soot(T(0.5), q)); m.tube([[0, 0, 0], [0, 6.4, 0]], 0.34, near ? 6 : 4, pole); egg(m, 0, 18.9, 0, 0.42, 0.6, 0.42, own(m, IRON), near ? 6 : 4, false);
    const n = 8, Y = [5.4, 6.8, 8.5, 10.2, 11.9, 13.6, 15.3, 17, 18.5], R = y => mix(2.05, 0.36, ((y - 5.4) / 13.1) ** 0.9) * (y > 8 && y < 9 ? 0.86 : 1), P = (i, j) => { const y = Y[j], a = (i + 0.1 * j) / n * TAU, r = R(y) * (i % 2 ? 0.74 : 1); return [Math.sin(a) * r, y - (j ? 0 : i % 2 ? 0.5 : -0.35), Math.cos(a) * r]; }; for (let j = 0; j + 1 < Y.length; j++) { const o = j % 2 ? own(m, T(0.1)) : bone(m); for (let i = 0; i < n; i++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), o); } m.pop();
  },
};

// ── l63 ── три пустых блюдца на расстоянии шага; между ними накапано, а после третьего — следы. Под последним листок.
//   Тронешь — подпрыгнут по очереди, каждое плеснёт следующему, а следы пройдут заново и дальше прежнего; потом лишние пропадут
const DISH = [[-10, 5, 0.5], [-1, 1.4, 0.75], [7.6, -3.8, 1.1]];
const l63 = {
  r: 14, eye: [1, 1.4, 1], reach: 74, hit: 'cup', soft: 1.6, lv: 0.035, before: 1.05, rest: 4.6, tag: q => down(q, 0.45, 1.95, 0.95, { string: 2.1 }), tagAsh: q => down(q, 0.45, 1.95, 0.95, { string: 2.1 }),
  paper: { look: { w: 4.6, h: 6, curl: 0.2 }, words: { size: 0.46, lead: 0.7, top: 0.7 }, held: q => laid(q, 8.3, -0.8, 0.12), ash: q => laid(q, 8.3, -0.8, 0.12) },
  build(m, q) {
    const g = q.ground, near = q.near, n = near ? 20 : 9; DISH.forEach(([x, z, dir], i) => { const t0 = 0.22 * i, k = kick(q, t0, t0 + 0.42), t = q.open - t0 - 0.42, w = t > 0 && t < 0.7 ? 0.16 * Math.exp(-5 * t) * Math.sin(t * 26) : 0; m.push(); stand(m, q, x, z).move(0, 0.2 + 2.9 * k + 1.6 * Math.abs(w), 0).rotY(dir).rotX(-0.46 * k + w).rotY(-dir); m.lathe(near ? [[1.4, 0], [1.6, 0.3], [3.1, 1.05]] : [[1.5, 0], [3.1, 1.05]], n, { smooth: true, ...own(m, soot(T(0.6), q)) }); m.lathe(near ? [[3.1, 1.05], [2.98, 1.16], [2.1, 0.62], [1.7, 0.5], [0, 0.48]] : [[3.1, 1.05], [1.9, 0.5], [0, 0.48]], n, { smooth: true, ...bone(m) });
      // вылизано в одну сторону: у края остались капли
      const c = Math.cos(dir), s = Math.sin(dir), on = (u, v, d = 0) => [u * c + v * s, 0.53 + d + Math.max(0, Math.hypot(u, v) - 1.7) * 0.36, u * s - v * c], a = ink(m), N = near ? 18 : 7; { const P = []; for (let j = 0; j <= N; j++) P.push([Math.sin(j / N * TAU) * 1.95, Math.cos(j / N * TAU) * 1.95]); stroke(m, on, P, 0.09, a, 0.04); } if (near) for (const [u, v, r] of [[0.1, 1.35, 0.2], [0.55, 1.1, 0.12], [-0.45, 1.15, 0.1]]) { const L = []; for (let j = 0; j <= 7; j++) L.push([u + Math.sin(j / 7 * TAU) * r, v + Math.cos(j / 7 * TAU) * r]); stroke(m, on, L, 0.06, a, 0.04); } m.pop(); });
    // капли от блюдца к блюдцу, дальше — лапы
    const o = bone(m), dn = near ? 7 : 4, drop = (x, z, r) => m.poly(Array.from({ length: dn }, (_, i) => { const a = i / dn * TAU, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; return [u, g(u, v) + 0.12, v]; }), o); for (const [a, b] of [[0, 1], [1, 2]]) for (let i = 0; i < 4; i++) { const u = 0.36 + 0.09 * i + 0.04 * roll(a, i), x = mix(DISH[a][0], DISH[b][0], u), z = mix(DISH[a][1], DISH[b][1], u) + 0.7 * (roll(a + 3, i) - 0.5); drop(x, z, [0.34, 0.2, 0.28, 0.16][i]); }
    // плеснуло следующему: капли дугой
    if (near && q.open > 0.05 && q.open < 1.2) for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const t = (q.open - 0.22 * j - 0.1 - 0.035 * i) / 0.4; if (t <= 0 || t >= 1) continue; const A = DISH[j], B = DISH[j + 1], e = 0.34 - 0.04 * i, x = mix(A[0], B[0], 0.12 + 0.76 * t), z = mix(A[1], B[1], 0.12 + 0.76 * t) + 0.7 * (roll(7, i) - 0.5); m.push().move(x, g(x, z) + 1.6 + (4.6 + i * 0.5) * 4 * t * (1 - t) * 0.8, z).scale(e, e * 1.35, e); m.lathe([[0, -1], [0.8, -0.6], [1, 0], [0.5, 0.8], [0, 1.4]], 6, { smooth: true, ...o }); m.pop(); }
    const step = i => (q.open < 0 ? (i < 6 ? 1 : 0) : smooth((q.open - 0.5 - 0.09 * i) / 0.07) * (i < 6 ? 1 : 1 - smooth((q.open - 3.4 - 0.09 * (i - 6)) / 0.3)));
    for (let i = 0; i < 12; i++) { const n1 = step(i); if (n1 < 0.05) continue; const u = i + 0.4, x = DISH[2][0] + 3.6 + u * 2.3, z = DISH[2][1] - 2 - u * 1.9, h = 0.88, s = i % 2 ? 0.75 : -0.75, X = x + s * Math.sin(h), Z = z + s * Math.cos(h) * 0.9, f = Math.max(0.62, 1.15 - 0.09 * i) * n1, fx = Math.cos(h - 0.2), fz = -Math.sin(h - 0.2); drop(X, Z, 0.44 * f); if (near) for (const [p, t] of [[0.62, -0.52], [0.82, -0.18], [0.82, 0.18], [0.62, 0.52]]) drop(X + fx * p * f - fz * t * f, Z + fz * p * f + fx * t * f, 0.17 * f); }
  },
};

// ── l71 ── распечатка: одна линия, пик посередине. Лежит под простым камнем. Больше ничего
const l71 = {
  r: 7, eye: [0, 1.4, 1], hit: 'shell', soft: 5, lv: 0.015, before: 0.6, tag: q => down(q, 4.25, 2.9, 0.9), tagAsh: q => down(q, 4.25, 2.9, 0.9),
  paper: { look: { w: 7.6, h: 5.6, curl: 0.2 }, words: null, held: q => { const p = laid(q, 0.4, 1.6, 0.06); p.pitch += 0.05 * kick(q, 0, 0.6); return p; }, ash: q => laid(q, 0.4, 1.6, 0.06),
    draw(m, on, q) { const a = ink(m); stroke(m, on, [[-3.1, 2.1], [-3.1, -2], [3.2, -2]], 0.1, a); stroke(m, on, [[-3.1, -1.45], [-1.7, -1.4], [-0.95, -1.25], [-0.5, -0.4], [-0.05, 1.7], [0.4, -0.3], [0.9, -1.2], [1.7, -1.4], [3.1, -1.42]], 0.17, a); if (q.near) for (let i = 1; i < 7; i++) stroke(m, on, [[-3.1 + i * 0.9, -2], [-3.1 + i * 0.9, -2.16]], 0.07, a); } },
  build(m, q) { m.push().move(-2.5, q.ground(-2.5, -0.6) + 0.1, -0.7).rotY(0.4).scale(1.2, 1, 1); rock(m, 1.9, 1.9, 9, soot(T(0.3), q)); m.pop(); },
};

// ── l86 ── диплом на сковороде, края подрумянились. Плитка под ней холодная: вилка лежит на земле
const l86 = {
  r: 9, eye: q => [0, q.ash ? 2.4 : 6.6, 0.6], reach: 66, hit: 'iron', soft: 2.4, lv: 0.03, before: 0.85, tag: q => ({ p: [-3.4, 4.7 + q.ground(0, 0), 4.5], string: 1 }), tagAsh: q => down(q, -3.5, 3.95, -0.2), feet: [[0, 0, 4.8]],
  paper: { look: { w: 6.6, h: 4.8, nx: 5, ny: 4, curl: 1.15 }, words: null, held: q => l86.fry(q, 0), ash: q => l86.fry(q, 1),
    draw(m, on, q) { const a = ink(m); frame(m, on, 5.5, 3.7, 0.13, a); if (q.near) frame(m, on, 5.05, 3.25, 0.06, a);
      patch(m, on, -1.6, 0.75, 1.6, 1.15, a); for (const [y, l] of [[0.3, 2], [-0.05, 1.7], [-0.4, 2.1]]) patch(m, on, -l, y - 0.06, l, y + 0.06, a); { disc(m, on, 1.55, -1.05, 0.5, 0.5, a, 0.05, 9); m.quad(on(1.3, -1.4, 0.05), on(1.5, -1.4, 0.05), on(1.4, -2, 0.05), on(1.15, -1.95, 0.05), a); m.quad(on(1.6, -1.4, 0.05), on(1.8, -1.4, 0.05), on(1.95, -1.95, 0.05), on(1.7, -2, 0.05), a); } if (q.near) stroke(m, on, [[-2, -1.2], [-1.7, -0.95], [-1.5, -1.35], [-1.2, -1], [-0.9, -1.25], [-0.5, -1.1]], 0.08, a);
      // подгорело: край языками
      const N = q.near ? 9 : 5, t = own(m, T(0.16)); for (const s of [-1, 1]) { for (let i = 0; i < N; i++) { const u0 = -3.3 + 6.6 * i / N, u1 = -3.3 + 6.6 * (i + 1) / N, d = 0.16 + 0.42 * roll(q.seed + s, i); m.tri(on(u0, s * 2.4, 0.045), on(u1, s * 2.4, 0.045), on((u0 + u1) / 2, s * (2.4 - d), 0.045), t); } for (let i = 0; i < N - 2; i++) { const v0 = -2.4 + 4.8 * i / (N - 2), v1 = -2.4 + 4.8 * (i + 1) / (N - 2), d = 0.16 + 0.42 * roll(q.seed + s + 5, i); m.tri(on(s * 3.3, v0, 0.045), on(s * 3.3, v1, 0.045), on(s * (3.3 - d), (v0 + v1) / 2, 0.045), t); } } } },
  fry(q, ash) { const k = kick(q, 0, 0.9), b = (ash ? 2.75 : 7.55) + q.ground(0, 0); return pose(0, b + 0.35 + 0.16 * k * Math.abs(Math.sin(q.t * 41)), 0.2, 0.22 + 0.03 * k * Math.sin(q.t * 33), FLAT + 0.04 * k * Math.sin(q.t * 47), 0); },
  build(m, q) {
    const near = q.near, n = near ? 22 : 11, Y = q.ash ? 0 : 4.8, g0 = q.ground(0, 0); m.move(0, g0, 0);
    if (!q.ash) { const w = own(m, WOOD), a = own(m, T(0.36)), K = near ? 3 : 2, h = 4.9 / K; m.box(-5, -1, -4, 5, 4.8, 4, { ...T(0.07), id: m.id() }); for (let i = 0; i < K; i++) { const y = 0.1 + i * h, y1 = y + h * 0.78; for (const z of near ? [-4, 4] : [4]) m.box(-5.3, y, z - 0.25, 5.3, y1, z + 0.25, i % 2 ? a : w); for (const x of [-5, 5]) m.box(x - 0.25, y, -4, x + 0.25, y1, 4, w); } } else cinders(m, 4.6, 12);
    m.move(0, Y, 0); m.box(-4.2, 0, -3.8, 4.2, 1.5, 3.8, own(m, soot(T(0.78, { emis: 0.05 }), q))); m.lathe([[3.7, 1.5], [3.7, 1.95], [3, 2]], n, { ...own(m, soot(T(0.3), q)), cap: 'u' }); m.push().move(3.1, 0.8, 3.8).rotX(Math.PI / 2); m.lathe([[0.6, 0], [0.55, 0.45]], near ? 8 : 5, { ...own(m, soot(T(0.2), q)), cap: 'u' }); m.pop(); if (near) for (let i = 0; i < 4; i++) m.box(-3.2 + i * 0.7, 0.62, 3.8, -2.9 + i * 0.7, 0.98, 3.84, ink(m));
    // шнур с вилкой: ни во что не воткнута
    const G = (x, z) => q.ground(x, z) - g0 - Y; if (!q.ash) { m.tube(spline([[-4.2, 0.6, -2.4], [-5.7, 0.3, -2.6], [-6.2, G(-6.2, -2.4) + 1.6, -2.4], [-7.4, G(-7.4, -1.6) + 0.2, -1.6], [-10.2, G(-10.2, -2) + 0.2, -2], [-11.4, G(-11.4, 0) + 0.2, 0], [-10.6, G(-10.6, 1.8) + 0.25, 1.8]], near ? 3 : 1), 0.2, near ? 4 : 3, own(m, T(0.08))); m.push().move(-10.3, G(-10.3, 2.4) + 0.45, 2.4).rotY(0.5); m.box(-0.55, -0.4, -0.5, 0.55, 0.4, 0.9, own(m, T(0.08))); for (const s of [-0.28, 0.28]) m.box(s - 0.08, -0.08, 0.9, s + 0.08, 0.08, 1.7, bone(m)); m.pop(); }
    // сковорода
    m.move(0, 2, 0); const o = soot(T(0.16), q); m.lathe([[3.9, 0], [4.9, 1.5]], n, { smooth: true, ...own(m, o) }); m.lathe([[4.9, 1.45], [5.1, 1.5], [5.1, 1.75], [4.8, 1.8]], n, { smooth: true, ...own(m, soot(T(0.5), q)) }); m.lathe([[4.8, 1.75], [3.9, 0.5], [0, 0.45]], n, { smooth: true, ...own(m, T(0.06)) }); m.tube([[-3.5, 1.2, 2.6], [-5.4, 1.7, 3.6], [-8.4, 2.3, 5], [-10, 2.3, 5.8]], u => mix(0.42, 0.62, u), near ? 6 : 4, { ...own(m, o), cap: true, flat: 0.6 });
    // шкворчит, хотя холодная
    const k = kick(q, 0, 1.1); if (k > 0) { const b = bone(m); for (let i = 0; i < 26; i++) { const u = (q.open * (2.1 + roll(1, i)) + roll(2, i)) % 1, a = roll(3, i) * TAU, r = 3.2 + 1.2 * roll(4, i), y = 0.9 + 4.4 * u * (1 - u) * (1 + roll(5, i)), s = 0.1 + 0.08 * roll(6, i), x = Math.sin(a) * (r + 0.9 * u), z = Math.cos(a) * (r + 0.9 * u); m.quad([x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z], b); } wisps(m, q, -0.6, 1.2, -1.8, { n: 3, h: 8.5, k: k ** 0.6, w: 0.55, v: 0.7 }); }
  },
};

// ── l87 ── гипсовая болванка в деревянном кронциркуле: её меряют. Лба, носа и скул хватает — ни глаз, ни рта: мерить нечего. На темени молоточек; под ножкой зажат лист
const SKULL = [[0, 1.55, 1.35, -1.75], [1.1, 1.4, 1.15, -1.65], [1.75, 1.55, 2.1, -1.95], [2.3, 1.8, 2.75, -2.15], [2.9, 2.02, 2.6, -2.4], [3.35, 2.12, 2.85, -2.6], [3.85, 2.22, 2.68, -2.85], [4.6, 2.42, 2.62, -3.1], [5.25, 2.45, 2.3, -3.25], [5.85, 2.5, 2.85, -3.35], [6.7, 2.48, 2.72, -3.3], [7.5, 2.15, 2.15, -2.9], [8.1, 1.4, 1.2, -2.05], [8.4, 0.35, 0.2, -0.8]];
function bust(m, q, o, squeeze = 0, dent = false) {
  // лицо — одной плоскостью от надбровья до подбородка; скулы выступают (кольца 4,2…5 — точки 2 и n − 2)
  const near = q.near, n = near ? 14 : 8, rows = near ? SKULL : SKULL.filter((_, i) => [0, 2, 3, 6, 9, 11, 13].includes(i)), w1 = 1 - squeeze; m.loft(rows.map(([y, w, f, b]) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a), e = near && y > 4.2 && y < 5.4 ? (i === 2 || i === n - 2 ? 0.22 : i === 1 || i === n - 1 ? -0.1 : 0) : 0, d = dent && Math.abs(s) > 0.9 && y > 5 && y < 7 ? 0.8 : 0; return [s * (w - d + e) * w1, y, c * (c > 0 ? f + e : -b)]; })), { ...o, cap: 'b' });
  // нос — клином, грани своими номерами: ребро видно линией; под ним и под надбровьем — тень
  const nose = { ...o, id: m.id() }, side = { ...o, tone: o.tone * 0.55, emis: 0, id: m.id() }, T0 = [0, 4.2, 3.72], B = 5.78, L = [-0.55, 4.02, 2.5], R = [0.55, 4.02, 2.5]; m.quad([-0.17, 4.28, 3.66], [0.17, 4.28, 3.66], [0.26, B, 2.86], [-0.26, B, 2.86], nose); m.tri(R, [0.26, B, 2.7], [0.17, 4.28, 3.66], side); m.tri([-0.26, B, 2.7], L, [-0.17, 4.28, 3.66], nose); m.tri(L, R, T0, side);
  for (const s of [-1, 1]) egg(m, s * 2.42 * w1, 4.75, -0.5, 0.3, 0.75, 0.5, { ...o, id: m.id() }, near ? 6 : 4, false);
}
const POST = 5.6, ARM = [[0, 0], [1.7, -0.5], [4, -2.6], [5.35, -5.4], [5.1, -7.4], [4, -8.4], [2.7, -8.55]];
const l87 = {
  r: 9, size: 10, eye: q => [0.6, q.ash ? 4 : 11.4, 1], reach: 74, hit: 'latch', soft: 1.2, lv: 0.04, before: 0.8, rest: 4, tag: q => ({ p: [-5.5, 13 + q.ground(0, 0), 0.9] }), tagAsh: q => down(q, 4.6, 4.6, 0.9), feet: [[0, 0, 2.4]],
  paper: { look: { w: 4, h: 5.4, curl: 0.2 }, words: { size: 0.42, lead: 0.62 }, held: q => pose(4.5 + 0.62 * kick(q, 0, 0.36) - 0.16 * back(q, 0.24, 0.36, 4), 8.9 + q.ground(0, 0), 0.1, 0.1 + sway(q, 0.05, 1), 0, -0.04 + sway(q, 0.03, 1.2)), ash: q => laid(q, 2.6, 5.4, 0.3) },
  build(m, q) {
    const near = q.near, k = back(q, 0.24, 0.36, 4), wide = kick(q, 0, 0.36), G = T(0.93, { emis: q.night ? 0.5 : 0.13 }), g0 = q.ground(0, 0); m.move(0, g0, 0);
    if (q.ash) { cinders(m, 4.4, 21); m.push().move(0, 0.1, 0).rotX(-0.06).rotZ(0.04); bust(m, q, own(m, G), 0, true); if (near) for (const s of [-1, 1]) for (const [a, l] of [[0.5, 1], [1.7, 0.8], [2.9, 1.1], [4.2, 0.7]]) m.tube([[s * 1.85, 5.9, 0], [s * 2.2, 5.9 + Math.sin(a) * l * 0.6, Math.cos(a) * l * 0.6], [s * 2.42, 5.9 + Math.sin(a) * l, Math.cos(a) * l]], 0.05, 3, ink(m)); m.pop(); return; }
    // подставка
    m.box(-2.8, -1, -2.8, 2.8, 0.8, 2.8, own(m, OLD)); m.box(-1.7, 0.8, -1.7, 1.7, POST - 0.7, 1.7, own(m, WOOD)); m.box(-2.4, POST - 0.7, -2.4, 2.4, POST, 2.4, own(m, OLD));
    m.push().move(0, POST, -0.2); bust(m, q, own(m, G), 0.04 * k); m.pop();
    // кронциркуль: дуги от шарнира, кончиками в виски; деления — на дужке под шарниром
    const H = POST + 14.3, pale = T(0.7, { emis: 0.2 }), Z = 0.32; for (const s of [-1, 1]) { m.push().move(0, H, 0.35).rotZ(-s * (0.006 + 0.026 * k - 0.085 * wide)); const o = own(m, pale), L = spline(ARM.map(([x, y]) => [s * x, y, 0]), near ? 3 : 1), W = u => mix(0.5, 0.2, u) + 0.16 * Math.sin(Math.PI * u), E = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], nx = (b[1] - a[1]) * s, ny = (a[0] - b[0]) * s, l = Math.hypot(nx, ny) || 1, e = W(i / (L.length - 1)); return [[p[0] + nx / l * e, p[1] + ny / l * e], [p[0] - nx / l * e, p[1] - ny / l * e]]; }), side = { ...o, tone: 0.25, emis: 0, id: m.id() }; for (let i = 0; i + 1 < L.length; i++) { const [[a, b], [c, d]] = [E[i], E[i + 1]]; m.quad([...b, Z], [...a, Z], [...c, Z], [...d, Z], o); m.quad([...a, -Z], [...b, -Z], [...d, -Z], [...c, -Z], o); m.quad([...a, Z], [...a, -Z], [...c, -Z], [...c, Z], side); m.quad([...b, -Z], [...b, Z], [...d, Z], [...d, -Z], side); } m.pop(); }
    m.push().move(0, H, 0.75).rotX(Math.PI / 2); m.lathe([[0.85, 0], [0.85, 0.35], [0.4, 0.6]], near ? 10 : 6, { ...own(m, IRON), cap: 'u' }); m.pop(); { const N = near ? 12 : 5, o = bone(m), P = (u, d) => { const a = mix(-0.98, 0.98, u); return [Math.sin(a) * (3.5 + d), H - Math.cos(a) * (3.5 + d), 0.74]; }; for (let i = 0; i < N; i++) m.quad(P(i / N, 0.75), P((i + 1) / N, 0.75), P((i + 1) / N, 0), P(i / N, 0), o); if (near) { const a = ink(m); for (let i = 1; i < 20; i++) { const u = i / 20, h = i % 5 ? 0.3 : 0.55, e = 0.007, F = (v, d) => { const p = P(v, d); return [p[0], p[1], 0.78]; }; m.quad(F(u - e, h), F(u + e, h), F(u + e, 0.02), F(u - e, 0.02), a); } } }
    // молоточек на темени: лежит и не шевелится — бьют им по-настоящему, забавы здесь нет
    m.push().move(-0.5, POST + 8.42, 0.3).rotY(0.32).rotZ(0.05); m.tube([[0, 0.46, 0], [4.6, 0.62, 0]], u => mix(0.15, 0.22, u), near ? 5 : 3, { ...own(m, pale), cap: true }); m.push().move(-0.1, 0.46, 0).rotX(Math.PI / 2); m.lathe([[0.55, -1.05], [0.55, -0.55], [0.36, -0.4], [0.36, 0.4], [0.55, 0.55], [0.55, 1.05]], near ? 8 : 4, { ...own(m, IRON), cap: 'ud' }); m.pop(); m.pop();
  },
};

// ── l99 ── банка на перевёрнутой магазинной корзине; на крышке ценник поверх ценника, одиннадцать, ребром к подошедшему. Держит клей. Прежняя цена зачёркнута — и так на каждом.
//   Тронешь — три верхних откидываются крышкой: под третьим слоем слово. В огне корзина оплывает под банкой: банка садится вместе с ней
const TAGW = 3.7, TAGH = 2.35, PITCH = 0.32, LEDGE = 5, CAN = [3.75, 3.5], LEANS = 0.15;
const l99 = {
  r: 8, eye: q => [0, q.ash ? 5 : 8.8, 1.2], reach: 70, hit: 'string', soft: 3.4, lv: 0.03, before: 0.95, rest: 4.2, tag: q => ({ p: [4.1, 4.25 + q.ground(0, 0), 4.96], yaw: 0.05, string: 1 }), tagAsh: q => ({ p: [2.38, 3.7 + q.ground(0, 0), 3.42], yaw: 0.62, string: 0.55 }), feet: q => (q.ash ? [[0, 0, 3.4]] : [[-2, 0, 3.6], [2, 0, 3.6]]),
  build(m, q) {
    const near = q.near, n = near ? 22 : 12, g0 = q.ground(0, 0), melt = q.sear ?? (q.ash ? 1 : 0), Y = mix(LEDGE, 0.45, smooth(melt * 1.1)); m.move(0, g0, 0);
    if (!q.ash) { const d = own(m, T(0.07)), b = own(m, T(0.62 - 0.45 * melt)), h = Math.max(0.3, Y - 0.1), x0 = 5.9 + 0.9 * melt, z0 = 4.5 + 0.9 * melt, x1 = 4.9, z1 = 3.8; m.push().rotX(LEANS * (1 - melt)); m.taper(-x0, -z0, x0, z0, -1.2, -x1, -z1, x1, z1, h, { ...d, skip: 'd' }); const bar = (a, c) => m.tube([a, c], 0.18, near ? 4 : 3, b), at = (u, v, s) => { const x = mix(x0, x1, v) + 0.05, z = mix(z0, z1, v) + 0.05; return s === 0 ? [u * x, v * h, z] : s === 1 ? [x, v * h, u * z] : s === 2 ? [u * x, v * h, -z] : [-x, v * h, u * z]; };
      for (const s of near ? [0, 1, 2, 3] : [0, 1, 3]) { const K = s % 2 ? 3 : 5; for (let i = 0; i <= K; i++) { const u = -1 + 2 * i / K; bar(at(u, -0.1, s), at(u, 1, s)); } for (const v of near ? [0.34, 0.67, 1] : [0.5, 1]) bar(at(-1, v, s), at(1, v, s)); } m.box(-x0 - 0.3, -0.1, -z0 - 0.3, x0 + 0.3, 0.6, z0 + 0.3, { ...b, skip: 'ud', id: m.id() }); m.pop();
      m.tube(spline([[-5.8, 0.5, 4.6], [-6.1, 0.4, 6.8], [-3, 0.35, 8], [2.6, 0.35, 8.1], [6, 0.4, 6.9], [5.8, 0.5, 4.6]], near ? 3 : 1), 0.26, near ? 4 : 3, own(m, T(0.2))); }
    else { const o = own(m, T(0.05)), N = 13; m.poly(Array.from({ length: N }, (_, i) => { const a = i / N * TAU, r = 4.6 + 1.8 * roll(5, i), x = Math.sin(a) * r * 1.15, z = Math.cos(a) * r * 0.86; return [x, q.ground(x, z) - g0 + 0.22, z]; }), o); for (const [x, z, a] of [[-4.6, 2.6, 0.4], [3.6, -3.4, 1.2], [5, 1.6, 2.4]]) m.tube([[x, 0.3, z], [x + Math.sin(a) * 1.2, 0.9, z + Math.cos(a) * 1.2], [x + Math.sin(a) * 2.6, 0.3, z + Math.cos(a) * 2.6]], 0.2, 4, own(m, T(0.08))); }
    // банка: низкая, два пояска, рёбра жестянки
    const [R, H] = CAN; m.rotX(LEANS * (1 - melt)).move(0, Y, 0.1); m.lathe([[R, 0.2], [R, H - 0.2]], n, { smooth: true, ...own(m, soot(T(0.3), q, 0.3)) }); for (const y of [0, H - 0.4]) m.lathe([[R, y], [R + 0.22, y + 0.1], [R + 0.22, y + 0.3], [R, y + 0.4]], n, { smooth: true, ...own(m, soot(T(0.85), q)) }); m.lathe([[R, H - 0.05], [R - 0.3, H - 0.2], [0, H - 0.2]], n, { smooth: true, ...own(m, soot(T(0.42), q)) }); if (near) for (const y of [1.1, 1.75, 2.4]) m.lathe([[R + 0.03, y], [R + 0.03, y + 0.12]], n, own(m, soot(T(0.7), q)));
    // ценники: срезанные углы, дырка, прежняя цена зачёркнута. Каждый приклеен чуть криво и чуть дальше прежнего — сверху видно край каждого; между ними тёмная щель клея
    const k = back(q, 0.02, 0.42, 4), N = 11, C = 1.25, O = [[-TAGW, -TAGH + C], [-TAGW + C, -TAGH], [TAGW, -TAGH], [TAGW, TAGH], [-TAGW + C, TAGH], [-TAGW, TAGH - C]], glue = own(m, T(0.03));
    const plate = (o, y0, y1, e = 0) => { const L = O.map(([x, z]) => [x - Math.sign(x) * e, z - Math.sign(z) * e]); L.forEach((p, i) => { const r = L[(i + 1) % L.length]; m.quad([r[0], y0, r[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [r[0], y1, r[1]], o); }); };
    // цена — волной, рука торопилась; черта поперёк — крупно
    const price = (on, struck) => { const a = ink(m), Z = [[-1.55, -0.7], [-1.1, 0.95], [-0.6, -0.75], [-0.05, 0.95], [0.4, -0.7], [0.95, 0.9], [1.4, -0.7], [1.95, 0.75], [2.7, -0.55]]; stroke(m, on, Z, struck ? 0.2 : 0.3, a, 0.03); if (struck) stroke(m, on, [[-1.95, -1.45], [3.1, 1.55]], 0.52, a, 0.05); };
    for (let i = 0; i < N; i++) { const top = N - 1 - i, y = H - 0.18 + PITCH * i, u = smooth((k * 1.24 - 0.12 * (2 - top)) / 1), f = top < 3 ? u * (1.72 + 0.2 * (2 - top)) : 0, o = bone(m), dx = 0.42 * (roll(3, i) - 0.5), dz = 0.1 * (5 - i) + 0.14 * (roll(4, i) - 0.5), on = (x, v, h = 0) => [x, 0.21 + h, -v];
      m.push().move(dx, y, dz - TAGH).rotX(-f).rotY(f ? 0 : 0.11 * (roll(5, i) - 0.5)).move(0, 0, TAGH); if (i && !f) plate(glue, -PITCH + 0.2, 0, 0.16); plate(o, 0, 0.2);
      if (top < 4) { m.poly(O.map(([x, z]) => [x, 0.2, z]).reverse(), o); if (top === 0 || top === 3) { disc(m, on, -2.75, 0, 0.36, 0.36, ink(m), 0.03, near ? 9 : 6); price(on, top === 0); } }
      // изнанка отогнутых: на третьем — слово
      if (f > 0.05) { m.poly(O.map(([x, z]) => [x, 0, z]), o); const un = (x, v, h = 0) => [x, -0.02 - h, v]; disc(m, un, -2.75, 0, 0.36, 0.36, ink(m), 0.03, near ? 9 : 6); if (top === 2) hand(m, un, 'купить', { x: 0.62, y: -0.72, h: 2.05, sx: 0.6, w: 0.34, gap: 1.7, slant: 0.05, seed: 6 }); }
      m.pop(); }
    // нитка из верхней дырки: на чём ценник висел, пока их не стали клеить
    { const y = H - 0.18 + PITCH * (N - 1) + 0.24; if (k < 0.05) m.tube(spline([[-2.75, y, 0], [-3.7, y + 0.5, 0.5], [-4.6, y - 0.7, 1.3], [-4.5, y - 2.1, 1.9], [-4.85, y - 3, 2.1]], near ? 3 : 1), 0.08, 3, bone(m)); }
  },
};

// ── eg_М8 ── железный бок с монетной щелью: сверху прейскурант, под ним старый, проступает. Щель заклеена
const eg_М8 = {
  r: 12, size: 10, eye: q => [0, q.ash ? 11 : 12.6, -1], reach: 74, hit: 'tin', soft: 0.8, lv: 0.05, before: 0.95, rest: 4, tag: q => ({ p: [5.2, 20.1 + q.ground(0, -4), -1.35], yaw: 0.1 }), tagAsh: q => ({ p: [5.2, 20.1 + q.ground(0, -4), -1.35], yaw: 0.1 }), feet: [[-3, -4.4, 3.1], [0, -4.4, 3.1], [3, -4.4, 3.1]],
  paper: { look: { w: 7.4, h: 6.6, curl: 0.1, torn: 'b' }, words: null, held: q => pose(-0.5, 14.9 + q.ground(0, -4), -1.5, 0, 0, 0.035), ash: q => laid(q, 2.4, 4.4, 0.3),
    draw(m, on, q) { const a = ink(m); if (q.near) { setType(m, on, 'ЕДА', a, { face: 'poster', h: 1.9, x: 0, y: 0.95, align: 'c', n: 0.05 }); setType(m, on, 'ЗА МЕРИТЫ', a, { face: 'poster', h: 0.95, x: 0, y: -0.65, align: 'c', fit: 6, n: 0.05 }); setType(m, on, 'МОНЕТЫ НЕ ПРИНИМАЮТСЯ', a, { face: 'poster', h: 0.5, x: 0, y: -1.75, align: 'c', fit: 6.2, n: 0.05 }); } else { patch(m, on, -1.9, 0.95, 1.9, 2.8, a); patch(m, on, -3, -0.65, 3, 0.25, a); patch(m, on, -3.1, -1.75, 3.1, -1.3, a); } patch(m, on, -3.2, 0.48, 3.2, 0.6, a); } },
  build(m, q) {
    const near = q.near, g0 = q.ground(0, -4), Z = -2, o = soot(T(0.24), q), on = (x, y, u = 0) => [x, y, Z + u]; m.move(0, g0, 0); m.box(-6, -1.2, -7, 6, 1.4, -1.6, own(m, soot(T(0.12), q))); m.box(-5.6, 1.4, -6.8, 5.6, 20.4, Z, own(m, o)); m.box(-6, 20.4, -7.1, 6, 21.4, -1.5, own(m, soot(T(0.4), q)));
    // нижний, старый слой — от руки; пока цел верхний, видно только край. Сошла копоть — читается весь
    { const c = own(m, q.ash ? T(0.95, { emis: 0.35 }) : T(0.5, { emis: 0.26 })), P = [[-4.4, 7.4], [-1.6, 7.7], [1, 7.3], [4.4, 7.6], [4.5, 11], [4.2, 17.7], [-4.1, 18], [-4.5, 12]]; m.poly(P.map(([x, y]) => on(x, y, 0.12)), c); const a = ink(m), at = (x, y, u = 0) => on(x, y, 0.14 + u); if (near) { hand(m, at, 'СВЯТАЯ', { x: 0, y: 15.3, h: 1.6, w: 0.22, o: a, seed: 3, slant: 0 }); hand(m, at, 'ВОДА', { x: 0, y: 12.8, h: 1.6, w: 0.22, o: a, seed: 4, slant: 0 }); hand(m, at, '5 ДРАХМ', { x: 0, y: 8.7, h: 1.9, sx: 0.8, w: 0.27, o: a, seed: 5, slant: 0 }); } else { patch(m, at, -3, 8.8, 3, 10.5, a); if (q.ash) { patch(m, at, -2.8, 15.2, 2.8, 16.6, a); patch(m, at, -2, 12.7, 2, 14.1, a); } } }
    // щель: врезка, прорезь, поперёк — полоска бумаги; ниже — лоток, в нём дрогнула заслонка
    m.box(2, 3.6, Z, 4.8, 6.5, Z + 0.35, own(m, soot(T(0.6), q))); m.box(3.2, 4.1, Z + 0.35, 3.6, 6, Z + 0.4, ink(m)); m.push().move(3.4, 5.1, Z + 0.46).rotZ(0.5); m.quad([-1.7, -0.45, 0], [1.7, -0.45, 0], [1.7, 0.45, 0], [-1.7, 0.45, 0], bone(m)); m.pop();
    m.box(-4.8, 2, Z, -0.6, 5.4, Z + 0.5, own(m, soot(T(0.4), q))); m.box(-4.4, 2.4, Z + 0.5, -1, 5, Z + 0.52, ink(m)); const k = kick(q, 0.28, 0.75); m.push().move(-2.7, 4.9, Z + 0.62).rotX(-0.12 - 0.95 * k); m.box(-1.6, -2.3, -0.08, 1.6, 0, 0.08, own(m, soot(T(0.62), q))); m.pop(); if (q.open > 0.3 && q.open < 3) { const u = cl((q.open - 0.3) / 0.35), x = mix(-3.4, -2.2, u), s = 0.7; m.push().move(x, 2.95 + 0.5 * Math.abs(Math.sin(u * 5)) * (1 - u), Z + 0.95).rotX(-0.2).rotZ(-u * 5); disc(m, (a, b, c) => [a, b, c], 0, 0, s, s, bone(m), 0, 10); m.box(-0.08, -0.34, 0.02, 0.08, 0.34, 0.04, ink(m)); m.pop(); }
    // табличка канцелярии и заклёпки
    m.box(-4.4, 18.7, Z, 1.6, 20, Z + 0.15, own(m, soot(T(0.7), q))); for (const [y, x] of [[19.65, 1], [19.12, -0.4]]) m.box(-4, y - 0.12, Z + 0.15, x, y + 0.1, Z + 0.17, ink(m)); if (near) for (const x of [-5.1, 5.1]) for (const y of [2.2, 8, 14, 19.6]) egg(m, x, y, Z, 0.26, 0.26, 0.18, own(m, soot(T(0.5), q)), 6, false);
  },
};

// ── eg_Л5 ── лобовое стекло без машины, в резинке. Чистое: ни одной мухи. Под дворником протокол
const SWEEP = [0.82, 2.6], HUB = [-1.6, 1.7];
const eg_Л5 = {
  r: 12, size: 9, eye: [1, 6.6, 0.6], reach: 74, hit: 'bakelite', soft: 3, lv: 0.05, before: 1.1, rest: 3, tag: q => ({ p: [6.9, 11.3 + q.ground(0, 0), -2.36], yaw: 0.28, string: 0.8 }), tagAsh: q => ({ p: [6.9, 11.66 + q.ground(0, 0), -2.67], yaw: 0.3, string: 0.35 }), feet: [[-9, -0.8, 1.9], [-6, -0.8, 1.9], [-3, -0.8, 1.9], [0, -0.8, 1.9], [3, -0.8, 1.9], [6, -0.8, 1.9], [9, -0.8, 1.9]],
  paper: { look: { w: 4.6, h: 6.2, curl: 0.12 }, words: { size: 0.5, lead: 0.74 }, held: q => pose(3, 6.7 + q.ground(0, 0), -0.55, 0.12, -0.23, -0.12), ash: q => pose(3, 6.7 + q.ground(0, 0), -0.55, 0.12, -0.23, -0.12) },
  build(m, q) {
    const near = q.near, g0 = q.ground(0, 0), S = (u, v, d = 0) => { const w = mix(11, 8.6, v), x = u * w; return [x, 1 + v * 10.6, -v * 2.5 - 1.6 * u * u + 0.4 + d]; }; m.move(0, g0, 0);
    // контур: стекло в резинке; сгорела резинка — осталась кромка
    const E = [], K = near ? 8 : 4, c = 0.12; for (let i = 0; i <= K; i++) E.push([mix(-1 + c, 1 - c, i / K), 0]); E.push([1, 0.12]); for (let i = 1; i < 3; i++) E.push([1, mix(0.12, 0.86, i / 3)]); E.push([1, 0.86]); for (let i = 0; i <= K; i++) E.push([mix(1 - c, -1 + c, i / K), 1]); E.push([-1, 0.86]); for (let i = 1; i < 3; i++) E.push([-1, mix(0.86, 0.12, i / 3)]); E.push([-1, 0.12], E[0].slice());
    m.tube(E.map(([u, v]) => S(u, v)), q.ash ? 0.14 : 0.5, near ? 6 : 4, q.ash ? bone(m) : own(m, T(0.06))); if (!q.ash) m.tube(E.map(([u, v]) => S(u * 0.955, 0.05 + v * 0.9, 0.05)), 0.09, 3, bone(m));
    for (const s of [-1, 1]) { m.push().move(s * 7.4, 0, -0.9).rotY(s * 0.4); m.box(-1.5, -1.2, -1.6, 1.5, 1.3, 1.6, own(m, soot(T(0.4), q))); m.pop(); }
    // копоть: всё, кроме дуги под дворником; клетки, через которые идёт её край, срезаны по нему
    const arc = (x, y) => { const t = Math.atan2(y - HUB[1], x - HUB[0]), r = Math.hypot(x - HUB[0], y - HUB[1]); return Math.min(r - 2, 9.2 - r, (t - 0.3) * r, (2.75 - t) * r); };
    if (q.ash) { const NX = near ? 20 : 10, NY = near ? 10 : 6, o = own(m, T(0.08)), U = i => -0.99 + 1.98 * i / NX, V = j => 0.01 + 0.98 * j / NY, f = (u, v) => { const p = S(u, v); return arc(p[0], p[1]); }; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const Q = [[U(i), V(j)], [U(i + 1), V(j)], [U(i + 1), V(j + 1)], [U(i), V(j + 1)]], d = Q.map(p => f(...p)), P = []; for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; if (d[k] <= 0) P.push(Q[k]); if ((d[k] <= 0) !== (d[n] <= 0)) { let lo = 0, hi = 1; for (let t = 0; t < 8; t++) { const c1 = (lo + hi) / 2, e = f(mix(Q[k][0], Q[n][0], c1), mix(Q[k][1], Q[n][1], c1)); if ((e <= 0) === (d[k] <= 0)) lo = c1; else hi = c1; } P.push([mix(Q[k][0], Q[n][0], lo), mix(Q[k][1], Q[n][1], lo)]); } } if (P.length > 2) m.poly(P.map(p => S(...p)), o); } }
    else { const b = bone(m); for (const [u, v, l, w] of [[-0.82, 0.3, 0.42, 0.035], [-0.72, 0.24, 0.62, 0.02], [0.72, 0.5, 0.34, 0.028], [0.8, 0.42, 0.24, 0.016]]) m.quad(S(u, v, 0.02), S(u + w, v, 0.02), S(u + w + l * 0.34, v + l, 0.02), S(u + l * 0.34, v + l, 0.02), b); }
    // дворник: лежит поперёк листа, прошёл раз и вернулся на него
    const k = kick(q, 0, 1.05), a = mix(SWEEP[0], SWEEP[1], smooth(k)), ca = Math.cos(a), sa = Math.sin(a), at = (r, d = 0) => { const x = HUB[0] + ca * r, y = HUB[1] + sa * r, v = (y - 1) / 10.6; return [x, y, -v * 2.5 - 1.6 * (x / 10) ** 2 + 0.95 + d]; }, o = own(m, soot(T(0.12), q)); m.tube([at(0, -0.3), at(2.6, 0.15), at(5.6, 0.25)], 0.27, near ? 5 : 4, o); m.tube([at(2, 0), at(5.6, 0.05), at(9.3, -0.05)], 0.24, 4, own(m, soot(T(0.05), q))); if (near) m.tube([at(5.1, 0.35), at(6.1, 0.35)], 0.3, 5, own(m, soot(T(0.6), q))); m.push().move(...at(0, -0.4)); egg(m, 0, 0, 0, 0.62, 0.62, 0.62, own(m, soot(IRON, q)), 7, false); m.pop();
  },
};

// ── eg_В7 ── полка у подвала: чистые круги в пыли, где стояли банки, — и одна банка, шестьдесят первого года. Опись на гвозде
const JAR = [2.9, 9.35, 0.1];
const eg_В7 = {
  r: 11, eye: q => [0, q.ash ? 4 : 11, 0], reach: 70, hit: 'tin', soft: 0.7, lv: 0.035, before: 0.9, rest: 3, tag: q => ({ p: [8.4, 14.8 + q.ground(0, 0), 2.35], string: 1 }), tagAsh: q => down(q, 4, 2.05, 0.85), feet: q => (q.ash ? [[2.4, 0.6, 2.4]] : [[-6.9, -0.4, 2.3], [-3.4, -0.4, 2.3], [0, -0.4, 2.3], [3.4, -0.4, 2.3], [6.9, -0.4, 2.3]]),
  paper: { look: { w: 4.6, h: 6.2, curl: 0.35 }, words: { ink: 'hand', size: 0.5, lead: 0.8 }, held: q => pose(-6, 13.6, 2.35 + sway(q, 0.05, 1), 0.04, -0.03 + sway(q, 0.04, 1.1), 0.05), ash: q => laid(q, -3.6, 4.4, 0.24), draw(m, on, q) { const a = ink(m); if (q.near) stroke(m, on, [[1.15, 2.7], [1.15, -2.4]], 0.06, a); m.poly(Array.from({ length: 6 }, (_, i) => on(Math.sin(i / 6 * TAU) * 0.16, 2.72 + Math.cos(i / 6 * TAU) * 0.16, 0.05)), a); } },
  build(m, q) {
    const near = q.near, g = q.ground, n = near ? 20 : 11, puff = q.ash ? 0.5 : 0.25 + 0.6 * back(q, 0.02, 0.2, 3) - 0.0; m.push().move(0, q.ash ? 0 : g(0, 0), 0);
    if (!q.ash) { const w = own(m, WOOD), dust = own(m, T(0.62)); for (const x of [-8.4, 8.4]) m.box(x - 0.45, -1.4, -2.6, x + 0.45, 17.2, 2, own(m, WOOD)); for (const y of [2.6, 9]) { m.box(-8, y - 0.6, -2.5, 8, y, 2, w); m.poly([[-8, y + 0.03, 2], [8, y + 0.03, 2], [8, y + 0.03, -2.5], [-8, y + 0.03, -2.5]], dust); } m.box(-8, 15.9, -2.6, 8, 16.6, 1.8, own(m, OLD)); m.box(-8, 0, -2.7, 8, 16.6, -2.5, own(m, T(0.1)));
      // чистые круги: тёмное дерево и светлая кромка пыли
      const spot = (x, y, r = 1.95) => { const P = (k, e) => Array.from({ length: n }, (_, i) => [x + Math.sin(i / n * TAU) * r * k, y + 0.05 + e, -0.15 + Math.cos(i / n * TAU) * r * k]); m.poly(P(1, 0), own(m, T(0.12))); }; for (const x of [-5.4, -1.2]) spot(x, 9); for (const x of [-5.6, -1.3, 3, 6.4]) spot(x, 2.6, x > 6 ? 1.3 : 1.95);
      nail(m, -6, 16.2, 1.8, 0.6, bone(m)); } else { cinders(m, 5, 31); }
    // банка: закатана, крышка вздулась
    m.push(); if (q.ash) m.move(2.4, g(2.4, 0.6) + 0.1, 0.6); else m.move(...JAR).move(0, -0.3, 0); const R = 2.1, prof = [[R - 0.1, 0], [R, 0.3], [R, 4.2], [1.65, 4.8], [1.65, 5]]; m.lathe([[R - 0.22, 0.25], [R - 0.16, 4.1], [1.5, 4.55]], n, { smooth: true, ...own(m, T(0.05)) }); glass(m, q, prof, { at: q.ash ? [2.4, 0.6] : [JAR[0], JAR[2]], base: 0.25 });
    if (near) for (let i = 0; i < 7; i++) { const a = roll(2, i) * 2.6 - 1.3, y = 0.8 + 3 * roll(3, i), on = round(R - 0.14), x = a * R; m.poly(Array.from({ length: 6 }, (_, j) => on(x + Math.sin(j / 6 * TAU) * 0.42, y + Math.cos(j / 6 * TAU) * 0.42, 0.02)), own(m, T(0.24))); }
    { const on = round(R, 0.1), a = ink(m), L = bone(m), K = near ? 5 : 2; for (let i = 0; i < K; i++) { const x0 = mix(-1.65, 1.65, i / K), x1 = mix(-1.65, 1.65, (i + 1) / K); m.quad(on(x0, 1.35, 0.08), on(x1, 1.35, 0.08), on(x1, 3.25, 0.08), on(x0, 3.25, 0.08), L); } near ? hand(m, on, '1961', { x: 0, y: 1.85, h: 1.05, w: 0.15, o: a, step: 0.4, up: 0.12, gap: 1 }) : patch(m, on, -1.2, 1.9, 1.2, 2.8, a, 0.14); }
    m.lathe([[1.7, 4.75], [1.95, 4.85], [1.95, 5.25], [1.75, 5.35], [1.1, 5.35 + puff * 0.8], [0, 5.35 + puff]], n, { smooth: true, ...own(m, soot(T(0.82), q)) }); m.pop(); m.pop();
  },
};

// ── eg_Ж67 ── стул, на спинке камзол, подкладка распорота. Лоскут держит нитка с иглой; изнутри — слово, стежок к стежку, нитками разных лет
let GLOW = 0;
const eg_Ж67 = {
  r: 10, size: 9, eye: q => [0, q.ash ? 1.5 : 10.4, 0], reach: 74, hit: 'string', soft: 3.4, lv: 0.02, before: 1, tag: q => ({ p: [5.7, 7 + q.ground(0, 0), 1.5], string: 1 }), tagAsh: q => down(q, 5.2, 1.88, 0.6), feet: q => (q.ash ? [] : [[0, 0, 3.4]]),
  paper: { look: { w: 7.2, h: 4.4, curl: 0, torn: 'lrtb', nx: 6, ny: 4, z: (x, y) => 0.09 * Math.sin(x * 1.3 + 0.6) }, words: null, held: q => pose(0.1, 10.2 + q.ground(0, 0), 1.05 + sway(q, 0.06, 1), 0.02, -0.16 + sway(q, 0.05, 1.1), -0.05), ash: q => laid(q, 0, 3, 0.16),
    draw(m, on, q) {
      const dark = q.ash, face = own(m, dark ? T(0.1) : T(0.55 + 0.4 * GLOW, { emis: 0.7 * GLOW })), th = own(m, dark ? PAPER : INK); cover(m, on, -3.1, -1.8, 3.1, 1.8, face, 0.03, 6, 2);
      // нитки разные: одни темнее, другие выцвели — и шов у каждой буквы свой
      if (q.near) [...'ОГОНЬ'].forEach((ch, i) => hand(m, on, ch, { x: -2.36 + i * 1.18, y: -1 + 0.16 * (roll(5, i) - 0.5), h: 2 + 0.15 * (roll(6, i) - 0.5), sx: 0.66, w: 0.17 + 0.05 * GLOW, o: th, dash: 0.34 + 0.1 * roll(7, i), slant: 0, up: 0.06, seed: i })); else for (let i = 0; i < 5; i++) patch(m, on, -2.35 + i * 1.18 - 0.4, -0.9, -2.35 + i * 1.18 + 0.4, 0.9, own(m, dark ? PAPER : INK), 0.05);
      if (q.near) for (let i = 0; i < 14; i++) { const u = -2.95 + 5.9 * i / 13; for (const s of [-1, 1]) stroke(m, on, [[u, s * 1.62], [u + 0.2, s * (1.62 + 0.05 * (i % 3))]], 0.08, th, 0.06); if (i % 4 === 1) stroke(m, on, [[u, 1.8], [u + 0.15, 2.3 + 0.3 * roll(2, i)]], 0.06, own(m, dark ? PAPER : INK), 0.05); } } },
  build(m, q) {
    GLOW = q.state === 1 || q.ash ? 0 : kick(q, 0, 1.7); const near = q.near, g0 = q.ground(0, 0);
    if (q.ash) { m.push().move(-0.5, q.ground(-0.5, -4.6), -4.6); cinders(m, 3.4, 14); m.pop(); const g = q.ground; m.tube([[2.9, g(2.9, 1.9) + 0.25, 1.9], [3.9, g(3.9, 1.6) + 0.16, 1.5], [4.6, g(4.6, 2) + 0.16, 2.2], [5.6, g(5.6, 1.7) + 0.16, 1.6]], 0.07, 3, bone(m)); m.tube([[5.6, g(5.6, 1.7) + 0.2, 1.6], [7.4, g(7.4, 1.2) + 0.2, 1.1]], u => mix(0.12, 0.05, u), 3, bone(m)); return; }
    m.move(0, g0, 0); const w = own(m, WOOD), old = own(m, OLD), leg = (a, b, r = 0.42) => m.tube([a, b], r, near ? 5 : 4, w);
    // стул
    for (const s of [-1, 1]) { leg([s * 3.1, -0.8, 2.6], [s * 2.9, 6.2, 2.4]); m.tube([[s * 2.9, -0.8, -3.2], [s * 2.8, 6.4, -2.4], [s * 2.9, 15.4, -3.3]], 0.42, near ? 5 : 4, w); if (near) leg([s * 3, 2.6, 2.5], [s * 2.85, 2.6, -2.8], 0.24); } m.box(-3.5, 6, -2.8, 3.5, 6.8, 3, old); leg([-3, 3.2, 2.5], [3, 3.2, 2.5], 0.24);
    // камзол: плечи на спинке, подкладкой к нам; полы врозь, рукава висят
    const c = T(0.13), J = near ? 6 : 3, F = near ? 3 : 1; { const id = m.id(), I = near ? 6 : 3; for (let i = 0; i < I; i++) { const u = i / I, u1 = (i + 1) / I, X = v => mix(-3.3, 3.3, v), z = v => -1.3 - 0.5 * Math.sin(v * 9); m.quad([X(u) * 1.02, 6.9, z(u)], [X(u1) * 1.02, 6.9, z(u1)], [X(u1), 15.6 + 0.5 * Math.sin(Math.PI * u1), -2.5], [X(u), 15.6 + 0.5 * Math.sin(Math.PI * u), -2.5], { ...T(0.46), id }); } }
    // прореха: откуда лоскут выпорот
    { const o = ink(m), on = (x, y) => [x, y, mix(-1.35, -2.4, (y - 6.9) / 8.7) + 0.62]; m.poly([[-2.4, 13.9], [-1, 14.3], [0.8, 14], [2.3, 14.4], [2.5, 11], [-2.5, 11]].map(([x, y]) => on(x, y)).reverse(), o); }
    for (const s of [-1, 1]) { const id = m.id(), P = []; for (let j = 0; j <= J; j++) { const v = j / J, y = mix(16.2, 3.4, v), x0 = s * mix(2.3, 3.1, v), x1 = s * mix(4.7, 5.9, v), z0 = mix(-1.9, 0.5, v) + 0.3 * Math.sin(v * 7), z1 = mix(-3, -0.6, v); P.push([[x0, y, z0], [mix(x0, x1, 0.5), y - 0.1, mix(z0, z1, 0.5) + 0.55 + 0.25 * Math.sin(v * 5)], [x1, y - 0.2, z1]]); } for (let j = 0; j < J; j++) for (let i = 0; i < 2; i++) { const Q = [P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], P[j][i]]; m.quad(...(s > 0 ? Q : Q.reverse()), { ...c, id }); }
      if (near) for (let j = 1; j < 7; j++) { const v = j / 7.4, y = mix(16.2, 3.4, v), x = s * (mix(2.3, 3.1, v) + 0.42), z = mix(-1.9, 0.5, v) + 0.3 * Math.sin(v * 7) + 0.42; disc(m, (a, b) => [x + a, y + b, z], 0, 0, 0.24, 0.24, bone(m), 0, 7); }
      m.sweep([[s * 4.1, 15.7, -2.9], [s * 5.6, 14.6, -2.6], [s * 6.6, 11.6, -1.8], [s * 6.7, 8.6, -0.9], [s * 6.3, 6.4, -0.1]], u => mix(1.35, 1.1, u), near ? 9 : 5, { ...own(m, c), cap: 'ab', fine: F }); m.push().move(s * 6.25, 6.2, 0); m.lathe([[1.42, -0.2], [1.5, 1.5]], near ? 9 : 5, own(m, T(0.42))); m.pop(); if (near) for (const y of [0.3, 0.9]) egg(m, s * 6.25 + s * 0.7, 6.2 + y, 1.3, 0.2, 0.2, 0.2, bone(m), 5, false); }
    m.tube([[-2.6, 16.2, -2.3], [-1.4, 16.9, -2.9], [0, 17.1, -3.2], [1.4, 16.9, -2.9], [2.6, 16.2, -2.3]], 0.62, near ? 6 : 4, { ...own(m, c), flat: 1.4 });
    // нитка с иглой — от угла лоскута
    const a = sway(q, 0.35, 0.8), b = sway(q, 0.6, 0.8, -0.5); m.tube([[3.1, 8.5, 1.4], [3.4 + a * 0.4, 6.4, 2.6], [3.3 + a, 4.6, 3.1]], 0.08, 3, bone(m)); m.tube([[3.3 + a, 4.7, 3.1], [3.35 + a + b * 0.2, 2.6, 3.15]], u => mix(0.15, 0.06, u), 4, bone(m));
  },
};

// ── cv_акт_метеообеспечения ── мешок реагента пробил шифер и схватился. Акт приклеен к нему. «Над площадью — ясно, по плану. Облачность встречена на подступах»: вокруг льёт, а здесь сухой круг в пять шагов
// (sky_paper.js DRY). Край его обведён самим дождём: по кругу капли падают чаще и отвесно, как с края зонта, которого нет; внутри — ни одной. Подписчику «Дейли-Портик» остаётся только черта всплесков на земле
export const RING = { R: 52, N: 210, H: 44, V: 36, LINE: 130 };          // V — как падает оттиск, LINE — подлинник
function edgeOfRain(m, q, g0) {
  const k = AIR.drops, d = q.d || 60; if (!(k > 0.03) || !q.near) return; const { R, N, H } = RING, V = AIR.line ? RING.LINE : RING.V, n = Math.round(N * Math.min(1, 0.25 + k)), L = AIR.line ? 9 : Math.min(1.7, d * 0.04), o = bone(m), t = AIR.t, turn = AIR.line && AIR.lean ? (q.yaw || 0) : 0, lean = AIR.line && AIR.lean ? [AIR.lean[0] * Math.cos(turn) - AIR.lean[1] * Math.sin(turn), AIR.lean[0] * Math.sin(turn) + AIR.lean[1] * Math.cos(turn)] : null;
  for (let i = 0; i < n; i++) {
    const c = t * V / H * (0.88 + 0.24 * roll(i, 17)) + roll(i, 19) * 9, u = c - Math.floor(c), A = (i + 0.7 * roll(i + Math.floor(c) * 3, 23)) / n * TAU, r = R + 1.1 * roll(i, 29), x = Math.sin(A) * r, z = Math.cos(A) * r, l = Math.hypot(x - q.ex, z - q.ez) || 1, y0 = q.ground(x, z) - g0 + 0.1, y = y0 + H * (1 - u);
    if (!AIR.hide) dropAt(m, x - (lean ? lean[0] * (y - y0) : 0), y, z - (lean ? lean[1] * (y - y0) : 0), L, l, o, AIR.line, lean);          // подлинник — линией, оттиск — пунктиром (skydrop.js)
    // долетела — кольцо лёжа, как у всякой капли
    ringAt(m, x, y0 + 0.05, z, (u * H / V) * (AIR.line ? 3 : 2), l, o, 6);
  }
}
const cv_акт = {
  view: 210, r: 11, size: 9, eye: [0, 7, 2], reach: 74, hit: 'clay', soft: 0.9, lv: 0.08, before: 0.85, tag: q => ({ p: [3.92, 9.4 + q.ground(0, 0), 0.66], yaw: 0.15, string: 0.8 }), tagAsh: q => down(q, 2.08, 6.6, 0.15), feet: [[-5, 0, 3.6], [0, 0, 4.4], [5, 0, 3.6]],
  paper: { look: { w: 4.6, h: 6, curl: 0.05, z: (x, y) => 0.1 - 0.05 * x * x + 0.02 * y }, words: { size: 0.5, lead: 0.74 }, held: q => pose(-0.3, 7.4 + q.ground(0, 0), 2.35, 0.05, -0.3, 0.06), ash: q => pose(-0.3, 7.4 + q.ground(0, 0), 2.35, 0.05, -0.3, 0.06), draw(m, on) { stampOn(m, on, 0.9, -2, 1.9, 0.9, -0.16); } },
  build(m, q) {
    const near = q.near, g0 = q.ground(0, 0); m.move(0, g0, 0);
    // шифер: волна, кромки обломаны, посередине пробоина; сзади подпёрт стропилиной
    const NX = near ? 34 : 17, NY = near ? 6 : 3, W = 20, L = 13, tilt = q.ash ? 0.06 : 0.27, st = soot(T(0.5), q), S = (i, j) => { const x = -W / 2 + W * i / NX, v = j / NY, z = 6.6 - L * v; return [x, 0.55 + 0.42 * Math.sin(x * 2.2) + v * L * tilt + (q.ash ? 0 : 0.012 * x), z]; }, hole = (x, z) => Math.hypot(x / 5, (z - 0.2) / 4.1) < 1 + 0.2 * Math.sin(Math.atan2(x, z) * 5), gone = (i, j) => { const x = -W / 2 + W * (i + 0.5) / NX, z = 6.6 - L * (j + 0.5) / NY; return hole(x, z) || (j === NY - 1 && roll(3, Math.floor(i / 5)) < 0.35) || (j === 0 && Math.floor(i / (NX / 7)) === 5) || (x > W / 2 - 2.4 && z > 2.6); };
    // волна читается двумя тонами: скат к свету и скат в тень — своим номером каждый
    const A = own(m, st), B = own(m, { ...st, tone: st.tone * 0.42 }); for (let i = 0; i < NX; i++) { const x = -W / 2 + W * (i + 0.5) / NX, o = Math.cos(x * 2.2) > 0 ? A : B; for (let j = 0; j < NY; j++) if (!gone(i, j)) m.quad(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), o); }
    m.poly(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, z = 0.2 + Math.cos(a) * 4.9; return [Math.sin(a) * 6, 0.12 + (6.6 - z) * tilt * 0.55, z]; }), ink(m));
    if (!q.ash) { m.tube([[-8.6, 0.2, -4.6], [-1, 3.2, -5.4], [8.8, 3.5, -5]], 0.6, 4, own(m, WOOD)); m.tube([[-6.5, -1, -5.4], [-6.3, 3, -5.2]], 0.55, 4, own(m, OLD)); m.tube([[7.2, -1, -5.6], [6.9, 3.2, -5.2]], 0.55, 4, own(m, OLD)); }
    for (const [x, z, a, s] of [[-5.6, 7.8, 0.4, 1], [5, 8.2, 1.9, 0.8], [7.6, 6, 2.6, 1.1]]) { m.push().move(x, q.ground(x, z) - g0 + 0.1, z).rotY(a); m.tri([-1.1 * s, 0, -0.6 * s], [1.2 * s, 0.2, -0.2 * s], [0.1 * s, 0.1, 1.1 * s], own(m, st)); m.pop(); }
    // мешок стоймя в пробоине: углы, пузо, верх зашит. Сгорела бумага — остался цемент той же формы
    const n = near ? 16 : 8, b = q.ash ? T(0.3, { emis: 0.05 }) : T(0.22), k = kick(q, 0, 0.6), G = [[-1.4, 2.6, 1.3], [0, 3.3, 1.8], [2.6, 3.7, 2.1], [5.4, 3.6, 2.05], [8, 3.4, 1.8], [9.6, 3.2, 1.1], [10.3, 3.25, 0.45]]; m.push().move(-0.2, 0.2, 0.9).rotX(-0.3).rotZ(0.05); m.loft(G.map(([y, w, d], j) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, s = Math.sin(a), c = Math.cos(a), f = p => Math.sign(p) * Math.abs(p) ** 0.72; return [f(s) * w * (1 + 0.03 * k), y + (j === G.length - 1 ? 0.25 * Math.sin(s * 5) : 0), f(c) * d * (1 + 0.09 * k) + 0.08 * Math.sin(s * 7 + y)]; })), { ...own(m, b), cap: 'ab' });
    if (!q.ash) { const t = bone(m); for (let i = 0; i < (near ? 9 : 4); i++) { const x = mix(-2.8, 2.8, i / (near ? 8 : 3)); m.box(x - 0.2, 9.72, 0.95, x + 0.2, 9.94, 1.25, t); } m.tube(spline([[2.6, 9.85, 1.15], [3.7, 10.3, 1.5], [4.45, 9.9, 2.3], [4.6, 8.75, 2.55]], near ? 3 : 1), 0.1, 3, t); } if (near) { const a = q.ash ? ink(m) : bone(m); for (const P of [[[-3.3, 6.8, 1.4], [-2.8, 5.2, 1.9], [-3, 3.4, 1.75]], [[3.1, 7.4, 1.3], [2.9, 5.6, 1.85], [3.2, 4, 1.68]], [[-2.4, 9, 1.4], [-1.2, 8.7, 1.62], [0.6, 8.9, 1.6]], [[1.6, 2.2, 2.18], [2.5, 2.7, 2.02], [3.3, 2.4, 1.5]]]) m.tube(P, 0.07, 3, a); } m.pop();
    // пыль
    edgeOfRain(m, q, g0);
    if (q.open >= 0 && q.open < 1.3) { const u = q.open / 1.3, r = near ? 26 : 6, o = haze(m, q); for (let i = 0; i < r; i++) { const a = roll(1, i) * TAU, d = (1 + 5.6 * smooth(u * 1.6)) * (0.5 + 0.6 * roll(2, i)), y = 9.6 + 3 * u * (0.3 + roll(3, i)) + 1.4 * (roll(4, i) - 0.5), s = (0.35 + 0.75 * smooth(u * 3)) * (0.4 + 1.1 * roll(5, i) ** 2) * smooth(u * 9) * (1 - u) ** 0.6; if (s > 0.08) puff(m, q, Math.sin(a) * d - 0.2, y, -1.4 + Math.cos(a) * d * 0.7, s, s * 0.8, o); } }
  },
};

// ── cv_зонт_с_небом ── раскрытый зонт ручкой вверх: снаружи чёрный, изнутри на клиньях печатное небо. В куполе стоит вода, на ручке бирка: «ЯСНО. ПРИ ЛЮБОЙ ПОГОДЕ».
// Он собирает дождь, от которого его раскрыли: вода прибывает, по печатному небу идут круги; к середине дождя полон — через нижний край струйка; дождь кончился — убывает, пока сохнет мир, но не досуха
const DOME = { R: 9.6, D: 6.2, a: 0.4, y: 0.8, turn: 0.12, LOW: 0.22 }, bowl = r => DOME.D * (r / DOME.R) ** 1.9;
// клин k + доля, u — от штока до края: точка ткани в осях зонта; и она же — в осях вещи: зонт повёрнут и наклонён к гостю
const gore = (k, u, d = 0) => { const A = k / 8 * TAU, sc = Math.abs(Math.sin(k * Math.PI)), r = DOME.R * u * (1 - 0.1 * sc * u); return [Math.sin(A) * r, bowl(r) + d - 0.35 * sc * u, Math.cos(A) * r]; };
const leaned = ([x, y, z]) => { const { a, turn } = DOME, X = x * Math.cos(turn) + z * Math.sin(turn), Z = z * Math.cos(turn) - x * Math.sin(turn); return [X, y * Math.cos(a) - Z * Math.sin(a), y * Math.sin(a) + Z * Math.cos(a)]; };
// LIP — самое низкое место края: выше этого воде не стоять, здесь она и уходит
export const LIP = Array.from({ length: 65 }, (_, i) => leaned(gore(i / 8, 1))).reduce((a, b) => (b[1] < a[1] ? b : a));
// сколько в нём воды, 0…1: full — доля прошедшего дождя, wet — сколько ещё мокро
export const umbrellaFill = A => (A.rain > 0 || A.full > 0 ? smooth((A.full || A.wet) / 0.55) : smooth(A.wet));
export const umbrellaLevel = k => mix(DOME.LOW, LIP[1] - 0.05, k);
const cv_зонт = {
  r: 11, size: 9, eye: [0, 4.6, 1], reach: 74, hit: 'glass', soft: 5, lv: 0.02, before: 0.95, tag: q => ({ p: [3.2, 14 + q.ground(0, 0), 5.6], yaw: 0.1, string: 0.9 }), tagAsh: q => ({ p: [3.2, 14 + q.ground(0, 0), 5.6], yaw: 0.1, string: 0.9 }), feet: [[0, 0, 5.4]],
  build(m, q) {
    const near = q.near, N = 8, { R, a, y: Y, turn } = DOME, g0 = q.ground(0, 0); m.move(0, g0 + Y, 0); m.push().rotX(a).rotY(turn);
    const P = gore, J = near ? 4 : 2, I = near ? 3 : 2;
    if (!q.ash) { const out = own(m, T(0.05)); for (let k = 0; k < N; k++) { const sky = own(m, T(0.4)); for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const k0 = k + i / I, k1 = k + (i + 1) / I, u0 = j / J, u1 = (j + 1) / J; m.quad(P(k0, u1, 0.12), P(k1, u1, 0.12), P(k1, u0, 0.12), P(k0, u0, 0.12), sky); m.quad(P(k0, u0), P(k1, u0), P(k1, u1), P(k0, u1), out); } }
      // небо печатью: облако на каждом клине; на дальнем, что лицом к нам, читается и строка, на прочих — полоска
      for (let k = 0; k < N; k++) { const c = bone(m), on = (x, v, d = 0) => { const u = 0.7 + v / R, A = k + 0.5 + x / (TAU / N * R * u); return P(A, u, 0.3 + d); }; for (const [x, v, r] of near ? [[-0.95, 0.2, 0.55], [-0.2, 0.55, 0.8], [0.75, 0.3, 0.64], [1.4, 0.02, 0.36]] : [[-0.4, 0.3, 0.8], [0.8, 0.2, 0.55]]) disc(m, on, x, v, r, r * 0.62, c, 0, near ? 8 : 5);
        const un = (x, v, d = 0) => { const u = 0.86 + v / R, A = k + 0.5 - x / (TAU / N * R * u); return P(A, u, 0.36 + d); }; if (near && k === 4) setType(m, un, 'небо (голубое)', ink(m), { face: 'type', h: 0.74, x: 0, y: -0.25, align: 'c', fit: 5.7, n: 0.05 }); else { const t = ink(m); patch(m, un, -2.3, -0.1, -0.7, 0.14, t, 0.05); patch(m, un, -0.4, -0.1, 2.3, 0.14, t, 0.05); } } }
    // спицы, распорки, шток, ручка крюком
    const w = own(m, soot(T(0.12), q)); for (let k = 0; k < N; k++) { m.tube((near ? [0, 0.3, 0.6, 0.85, 1.04] : [0, 0.55, 1.04]).map(u => P(k, u, 0.3)), 0.12, 3, w); const b = P(k, 0.5, 0.35); m.tube([[0, 5.6, 0], b], 0.09, 3, w); if (near) { const [x, y, z] = P(k, 1.05, 0.3), e = 0.17; m.box(x - e, y - e, z - e, x + e, y + e, z + e, bone(m)); } } m.tube([[0, -0.9, 0], [0, 12.4, 0]], 0.2, near ? 5 : 3, own(m, soot(T(0.5), q))); m.push().move(0, 5.6, 0); m.lathe([[0.5, -0.4], [0.5, 0.4]], near ? 7 : 4, { ...own(m, soot(T(0.3), q)), cap: 'ud' }); m.pop();
    m.tube(spline([[0, 11, 0], [0, 14.2, 0], [0.7, 15.7, 0], [2.1, 15.9, 0], [3, 14.8, 0], [2.9, 13.7, 0]], near ? 3 : 1), 0.5, near ? 7 : 4, { ...own(m, soot(T(0.34), q)), cap: true });
    // бирка: слово и под ним мелко
    m.push().move(0.1, 11.5, 0.3).rotY(-turn).rotX(-a + 0.05 * sway(q, 1, 1)).rotY(-0.06 + sway(q, 0.12, 0.8)); m.tube([[0, 0, 0], [0.4, -0.7, 0.5], [0.9, -1.4, 0.5]], 0.07, 3, bone(m)); m.push().move(1.9, -2.7, 0.55); m.poly([[-2.9, -1.5, 0], [2.9, -1.5, 0], [2.9, 1.5, 0], [-2.4, 1.5, 0], [-2.9, 1, 0]], bone(m)); const t = ink(m); if (near) { setType(m, flat, 'ЯСНО.', t, { face: 'poster', h: 1.15, x: 0, y: 0.1, align: 'c', n: 0.05 }); setType(m, flat, 'ПРИ ЛЮБОЙ ПОГОДЕ', t, { face: 'poster', h: 0.5, x: 0, y: -0.9, align: 'c', fit: 4.9, n: 0.05 }); } else { patch(m, flat, -1.4, 0.1, 1.4, 1.1, t, 0.05); patch(m, flat, -2.4, -0.9, 2.4, -0.5, t, 0.05); } m.pop(); m.pop(); m.pop();
    // вода: стоит ровно, хотя купол наклонён; в ней — те же печатные облака. Уровень идёт за дождём не рывком
    if (!q.ash) {
      const M = q.mem || {}, want = near ? umbrellaFill(AIR) : 0, dt = M.ft === undefined ? 1e3 : Math.max(0, q.t - M.ft); M.ft = q.t; const fill = M.fill = M.fill === undefined ? want : M.fill + cl(want - M.fill, -dt / 7, dt / 7), h = umbrellaLevel(fill), ca = Math.cos(a), sa = Math.sin(a), wet = (x, z) => h * ca + z * sa > bowl(Math.hypot(x, z * ca - h * sa)) + 0.14, c0 = [0, 3.4], K = near ? 24 : 11;
      const edge = Array.from({ length: K }, (_, i) => { const A = i / K * TAU; let lo = 0, hi = 8; for (let j = 0; j < 14; j++) { const r = (lo + hi) / 2; if (wet(c0[0] + Math.sin(A) * r, c0[1] + Math.cos(A) * r)) lo = r; else hi = r; } return lo; }), rim = A => { const f = ((A / TAU % 1) + 1) % 1 * K, i = Math.floor(f) % K; return mix(edge[i], edge[(i + 1) % K], f - Math.floor(f)); }, W = (A, k, d = 0) => { const r = rim(A) * k; return [c0[0] + Math.sin(A) * r, h + d, c0[1] + Math.cos(A) * r]; };
      m.poly(Array.from({ length: K }, (_, i) => W(i / K * TAU, 1)), ink(m)); { const L = []; for (let i = 0; i <= K; i++) L.push(W(i / K * TAU, 0.985, 0.03)); m.tube(L, 0.08, 3, bone(m)); }
      // облака печатного неба: держатся своих мест на воде, сколько её ни есть; круги их ломают
      const c = bone(m), size = edge.reduce((v, e) => v + e, 0) / K / 5.2, rain = near ? AIR.drops : 0, s = near && !q.calm ? 0.12 * Math.sin(q.t * 0.7) : 0, jig = Math.max(q.open >= 0 && q.open < 1.8 ? 0.16 * (1 - q.open / 1.8) : 0, q.calm ? 0 : 0.13 * Math.min(1, rain * 1.6)), wave = q.open >= 0 && q.open < 1.8 ? q.open * 15 : AIR.t * 9;
      for (const [x, z, r] of near ? [[-2.6, -0.9, 0.85], [-1.6, -1.4, 1.15], [-0.4, -1, 0.9], [1.5, 1.1, 0.8], [2.4, 0.7, 1.05], [3.3, 1.2, 0.7], [-1.2, 2.5, 0.7], [-0.4, 2.2, 0.55]] : [[-1.6, -1.2, 1.5], [2.4, 0.9, 1.4]]) m.poly(Array.from({ length: near ? 10 : 6 }, (_, i) => { const A = i / (near ? 10 : 6) * TAU, v = z * size + Math.cos(A) * r * 0.5 * size; return [x * size + s + jig * Math.sin(v * 7 + wave) + Math.sin(A) * r * size, h + 0.04, c0[1] + v]; }), c);
      if (q.open >= 0 && q.open < 2.2) for (let i = 0; i < 3; i++) { const u = (q.open - 0.28 * i) / 1.4; if (u <= 0.02 || u >= 1) continue; const L = []; for (let j = 0; j <= K; j++) L.push(W(j / K * TAU, 0.08 + 0.88 * u, 0.07)); m.tube(L, 0.1 * (1.1 - u), 3, bone(m)); }
      // капля — круг: лёжа на воде, до её края. Сколько капель в небе, столько и кругов
      const drops = rain > 0.004 ? Math.max(1, Math.round((q.calm || q.open >= 0 ? 4 : 8) * Math.sqrt(rain))) : 0, thin = bone(m); for (let i = 0; i < drops; i++) { const T0 = 0.95 + 0.5 * roll(i, 7), f = AIR.t / T0 + roll(i, 3) * 9, n = Math.floor(f), u = f - n, A = roll(i * 7 + n, 11) * TAU, d = Math.sqrt(roll(i * 5 + n, 13)) * 0.86, ox = Math.sin(A) * rim(A) * d, oz = Math.cos(A) * rim(A) * d, r = 0.18 + 1.7 * Math.sqrt(u), w = 0.2 * (1 - u) + 0.03, S = near ? 12 : 8; if (rain < 0.05 && u > 0.999) continue;
        for (let j = 0; j < S; j++) { const p = [j, j + 1].map(v => { const t = v / S * TAU, x = ox + Math.sin(t) * r, z = oz + Math.cos(t) * r; return [x, z, Math.hypot(x, z) < rim(Math.atan2(x, z)) * 0.97, ox + Math.sin(t) * (r - w), oz + Math.cos(t) * (r - w)]; }); if (p[0][2] && p[1][2]) m.quad([c0[0] + p[0][3], h + 0.08, c0[1] + p[0][4]], [c0[0] + p[0][0], h + 0.08, c0[1] + p[0][1]], [c0[0] + p[1][0], h + 0.08, c0[1] + p[1][1]], [c0[0] + p[1][3], h + 0.08, c0[1] + p[1][4]], thin); } }
      // полон: через нижний край — струйка (у края вода ещё цела, ниже рвётся на капли), под ней на земле — круг за кругом
      const over = near ? smooth((fill - 0.955) / 0.04) * smooth((rain - 0.02) / 0.2) : 0; if (over > 0.02) { const [x, y, z] = LIP, gx = x - 0.1, gz = z + 0.95, gy = q.ground(gx, gz) - g0 - Y, k = q.calm ? 0 : 0.07 * Math.sin(AIR.t * 23) + 0.05 * Math.sin(AIR.t * 41), t = (AIR.t * 2.6) % 1, o = bone(m); const wr = hair(q.d || 40) * (1.5 + over), W4 = [[x, y - 0.02, z - 0.75], [x, y + 0.1, z + 0.02], [gx + k * 0.5, mix(y, gy, 0.35), z + 0.6], [gx + k, gy, gz]], at4 = u => { const f = Math.min(2.999, u * 3), i = Math.floor(f); return W4[i].map((v, j) => mix(v, W4[i + 1][j], f - i)); }; m.tube([at4(0), at4(0.17), at4(0.33), at4(0.45)], wr, 3, o); for (let j = 0; j < 5; j++) { const a = 0.48 + 0.52 * ((j / 5 + AIR.t * 1.7) % 1), b = Math.min(1, a + 0.055); if (b > a) m.tube([at4(a), at4(b)], wr, 3, o); } const L = []; for (let j = 0; j <= 10; j++) { const A = j / 10 * TAU, r = 0.3 + 1.2 * t; L.push([gx + Math.sin(A) * r, gy + 0.14, gz + Math.cos(A) * r * 0.8]); } m.tube(L, 0.09 * (1.1 - t), 3, o); }
    }
  },
};

// ── cv_муляж_колбасы ── витринка на ножке, в ней на крюке гипсовая колбаса. Краска сгорит, гипс останется
let KNOCK = 0;
const HOOK = [-2.2, 20, 0.2], LEAN = 0.3, LONG = 7.6;
const cv_муляж = {
  r: 9, size: 9, eye: [0.4, 14.4, 0], reach: 74, hit: 'cup', soft: 3.2, lv: 0.05, before: 0.9, tag: q => ({ p: [-6.2, 9 + q.ground(0, 0), 3.7], yaw: 0 }), tagAsh: q => ({ p: [-6.2, 9 + q.ground(0, 0), 3.7], yaw: 0 }), feet: [[0, 0, 1.6]],
  paper: { look: { w: 5, h: 2.9, curl: 0.1 }, words: null, held: q => pose(3.35 + 4 * Math.sin(KNOCK), 15.4 + q.ground(0, 0), 1.9, -0.04 - KNOCK, 0.02, -0.05 + KNOCK * 0.9), ash: q => pose(3.35, 15.4 + q.ground(0, 0), 1.9, -0.04, 0.02, -0.05),
    draw(m, on, q) { const a = ink(m); if (q.near) { setType(m, on, 'ОБРАЗЕЦ', a, { face: 'sign', h: 0.9, x: 0.05, y: 0.05, align: 'c', fit: 4.2, n: 0.05 }); setType(m, on, 'Не продаётся', a, { face: 'sign', h: 0.56, x: 0.05, y: -0.95, align: 'c', fit: 3.7, n: 0.05 }); } else { patch(m, on, -2, 0.05, 2.1, 0.95, a); patch(m, on, -1.7, -0.9, 1.8, -0.55, a); } disc(m, on, -2.15, 1.12, 0.17, 0.17, a, 0.05, 7); } },
  build(m, q) {
    const near = q.near, g0 = q.ground(0, 0); KNOCK = q.open < 0 || q.state === 1 ? (near && !q.calm ? 0.012 * Math.sin(q.t * 1.1) : 0) : 0.26 * Math.exp(-q.open * 1.7) * Math.sin(q.open * 7.2); m.move(0, g0, 0);
    // ножка и короб: рёбра железные, задняя стенка — эмаль, стекло — двумя бликами; лопнуло — осталась рама
    const fe = own(m, soot(IRON, q)), X = 6.4, Z = 3.2, y0 = 9, y1 = 21.4; m.box(-2.6, -1, -2.2, 2.6, 0.7, 2.2, own(m, soot(T(0.3), q))); m.box(-0.8, 0.7, -0.8, 0.8, y0, 0.8, own(m, soot(T(0.34), q))); m.box(-X - 0.3, y0 - 0.9, -Z - 0.3, X + 0.3, y0, Z + 0.3, own(m, soot(T(0.3), q))); m.box(-X - 0.4, y1, -Z - 0.4, X + 0.4, y1 + 0.9, Z + 0.4, own(m, soot(T(0.4), q))); for (const x of [-X, X]) for (const z of [-Z, Z]) m.box(x - 0.24, y0, z - 0.24, x + 0.24, y1, z + 0.24, fe); m.quad([-X, y0, -Z], [X, y0, -Z], [X, y1, -Z], [-X, y1, -Z], own(m, q.ash ? T(0.1) : T(0.85, { emis: 0.42 })));
    if (!q.ash) { const b = bone(m); for (const [x, y, l, w] of [[4.2, 17.4, 2.8, 0.26], [4.9, 17.2, 3.2, 0.14], [-6, 10.4, 3, 0.24]]) m.quad([x, y, Z + 0.1], [x + w, y, Z + 0.1], [x + w + l * 0.3, y + l, Z + 0.1], [x + l * 0.3, y + l, Z + 0.1], b); } else { const b = bone(m); for (const [x, y, a, e] of [[-5.9, y0, 0.1, 1.7], [-3.6, y0, -0.3, 1.1], [5.7, y0, 0.2, 2.2], [4.2, y0, -0.2, 0.9], [-5.7, y1, -0.2, -1.6], [2.9, y1, 0.3, -1.1], [5.9, y1, 0.1, -1.9]]) m.tri([x - 0.45 * Math.abs(e), y, Z], [x + 0.5 * Math.abs(e), y, Z], [x + a * e, y + 1.25 * e, Z], b); }
    // крюк, хвостик, колбаса; срезана наискось — срез к нам
    m.push().move(...HOOK).rotZ(KNOCK); m.tube([[0, 1.4, 0], [0, 0.3, 0], [0.5, -0.4, 0], [0, -0.9, 0], [-0.4, -0.5, 0]], 0.17, near ? 5 : 3, fe); m.move(0, -1, 0).rotZ(LEAN).rotY(0.1);
    const R0 = 2.1, from = -3.1, steep = 1.7 * R0 / (LONG + from), n = near ? 18 : 9, Rad = y => { const Q = [[0, 0.3], [-0.4, 0.55], [-0.85, 1.35], [-1.9, 2.05], [-4.2, R0 + 0.08], [-LONG, 2.05]]; let i = 0; while (i < Q.length - 2 && y < Q[i + 1][0]) i++; const [u, p] = Q[i], [v, r] = Q[i + 1]; return mix(p, r, cl((y - u) / (v - u))); }, plane = y => (y > from ? 9 : R0 - (from - y) * steep), ys = near ? [0, -0.4, -0.85, -1.9, -3.1, -4, -4.9, -5.8, -6.7, -LONG] : [0, -0.85, -1.9, -3.1, -5.4, -LONG], skin = q.ash ? T(0.95, { emis: 0.16 }) : T(0.2);
    m.loft(ys.map(y => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = Rad(y); return [Math.sin(a) * r, y, Math.min(Math.cos(a) * r, plane(y))]; })).reverse(), { ...own(m, skin), cap: 'a' }); m.tube([[0, 0.5, 0], [0.1, -0.3, 0]], u => mix(0.5, 0.3, u), near ? 5 : 3, own(m, q.ash ? PAPER : T(0.7)));
    { const K = near ? 9 : 4, oval = (k, d, o) => { const side = []; for (let i = 0; i <= K; i++) { const y = mix(from - 0.02, -LONG, i / K), z = plane(y), r = Rad(y), x = Math.sqrt(Math.max(0, r * r - z * z)); side.push([x, y, z]); } const mid = (from - LONG) / 2, L = [...side, ...side.slice().reverse().map(([x, y, z]) => [-x, y, z])].map(([x, y]) => { const Y = mid + (y - mid) * k; return [x * k, Y, plane(Y) + d]; }); m.poly(L.reverse(), o); }; oval(1, 0.03, bone(m)); if (!q.ash) { oval(0.84, 0.06, own(m, T(0.62, { emis: 0.16 }))); if (near) { const b = bone(m), d = ink(m), mid = (from - LONG) / 2; for (let i = 0; i < 20; i++) { const t = roll(5, i) * TAU, r = 0.74 * Math.sqrt(roll(6, i)), x = Math.sin(t) * r * 1.6, y = mid + 0.1 + Math.cos(t) * r * 2, e = 0.1 + 0.09 * roll(7, i), z = v => plane(v) + 0.09; m.quad([x - e, y - e, z(y - e)], [x + e, y - e * 0.8, z(y - e * 0.8)], [x + e * 0.8, y + e, z(y + e)], [x - e, y + e * 0.7, z(y + e * 0.7)], i % 4 ? b : d); } } } }
    if (near) for (const y of [-2, -4.4, -6.5]) { const P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = Rad(y) + 0.06; P.push([Math.sin(a) * r, y, Math.min(Math.cos(a) * r, plane(y) + 0.1)]); } m.tube(P, 0.09, 3, own(m, q.ash ? INK : PAPER)); } m.pop();
    // шпагат к бирке
    const s = Math.sin(KNOCK); m.tube([[HOOK[0] + 0.3, 19.2, 0.8], [0.2 + 2 * s, 17.9, 1.8], [1.25 + 4 * s, 16.5, 1.95]], 0.08, 3, bone(m));
  },
};

// лист ещё кружит (state 1), а дерево и ткань под ним прогорают раньше: с восьмой секунды вещь стоит такой, какой останется
const charred = q => (q.state === 1 && q.age > 8 ? { ...q, ash: true } : q), burning = L => Object.fromEntries(Object.entries(L).map(([id, K]) => [id, { ...K, ...(K.paper && K.paper.draw ? { paper: { ...K.paper, draw: (m, on, q) => K.paper.draw(m, on, charred(q)) } } : null), build: (m, q) => K.build(m, charred(q)), onOpen: x => { x.mem.from = x.mem.was || 0; if (K.onOpen) K.onOpen(x); } }]));
export const THINGS = burning({ l16, l19, l22, l29, l30, l31, l38, l39, l42, l46, l50, l52, l58, l60, l63, l71, l86, l87, l99, eg_М8, eg_Л5, eg_В7, eg_Ж67, cv_акт_метеообеспечения: cv_акт, cv_зонт_с_небом: cv_зонт, cv_муляж_колбасы: cv_муляж });
