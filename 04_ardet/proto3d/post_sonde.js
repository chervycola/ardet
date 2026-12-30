// ═══════════════════════════════════════
// ПИСЬМО 7 · РАДИОЗОНД — из 1960–80-х в кольцо «век катастроф».
// Был случай: станции СССР дважды в сутки отпускали шар с прибором. На тридцати километрах оболочка лопалась, и прибор падал куда придётся, часто в чужой огород; находили дети,
// а на станции он был уже не нужен. Белая картонная коробка 21,5 × 15 × 30 см, крест-накрест обвязана шнуром; сбоку держатель, на нём стерженёк на проволочках и натянутая
// плёнка — «усики»; вверх — тесьма до двадцати метров, на конце клочья тонкой резины. Парашюта, лампочек и надписи нет: подлинных слов не нашлось. Прибор молчит, слышен он только в приёмнике.
//   Ход: на чёрном небе проступает белая нитка → проходит над головой странника → коробка тычется в землю за его спиной, прыгает, ложится на бок → тесьма ещё шесть секунд
//   укладывается через дорогу петлями, последними ложатся клочья.
//   Тесьма — ломаная из равных звеньев: каждое следующее откладывается от прежнего на свою длину, куда бы ни вела форма. Поэтому она не тянется и не укорачивается ни в воздухе, ни на склоне.
// Чистый модуль: ни холста, ни страницы (test/letters_c.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, TAU, cl, mix, smooth, part, roll } from './postkit.js';
import { THREAD_NOTES } from '../src/content/thread_notes.js';

// ── секунды ── SEE — проступил; HIT — коробка о землю; LAY…END — ложится тесьма; LIE — лежит всё
export const AT = { SEE: 2.4, HIT: 10.4, LAY: 10.75, END: 16.8, LIE: 17.5 };
// ── мера ── коробка (ширина, рост, толщина — на седьмую долю крупнее настоящей, иначе с дороги её не видно), тесьма: LEN — двадцать метров, N — звеньев, W — ширина
export const M = { BW: 3.5, BH: 4.9, BD: 2.45, LEN: 285, N: 138, W: 0.72, FROM: 1040, TOP: 290 };
const STEP = M.LEN / M.N, K_UP = 0.55;                                                              // узел над крышкой
const LINE = { tone: 1, code: C.BONE, emis: 0 }, DARK = { tone: 0, code: C.NIGHT, emis: 0 }, RUBBER = { tone: 0.8, code: 0, emis: 0.26 };
const far = (Q, x, y, z) => Math.hypot(x - Q.ex, y - Q.ey, z - Q.ez);

// ── РОСЧЕРК ── как ляжет тесьма: от коробки влево, поворот — и петли поперёк дороги, слева направо, как пишут, каждая меньше прежней; потом хвост. Кривая на плоскости,
// точки — через равный путь; MX, MZ — её середина без петель: туда сносит то, что ещё в воздухе
const PEN = (() => {
  const X0 = -43, ZF = 5, ZB = -7, V = 3.35, F = 6 * Math.PI, R = (ZF - ZB) / 2, L = [], big = f => 1 - 0.43 * smooth(f / F), add = (x, z, mx = x, mz = z) => L.push([x, z, mx, mz]);
  for (let i = 0; i < 300; i++) { const u = i / 300; add(mix(-2.9, X0, u), ZF * smooth(u) + 1.6 * Math.sin(u * Math.PI * 2)); }
  for (let i = 0; i < 200; i++) { const a = i / 200 * Math.PI; add(X0 - R * Math.sin(a), (ZF + ZB) / 2 + R * Math.cos(a)); }
  for (let i = 0; i < 3000; i++) { const f = i / 3000 * F, b = big(f); add(X0 + V * f + 11.6 * b * Math.sin(f), ZB - 14.6 * b * (1 - Math.cos(f)) + 2.5 * smooth(f / F), X0 + V * f, ZB - 14.6 * b * smooth(f / 3)); }
  for (let i = 0; i <= 300; i++) { const u = i / 300; add(X0 + V * F + 34 * u, ZB + 2.5 - 5 * smooth(u) + 2.2 * Math.sin(u * 6), X0 + V * F + 34 * u, mix(ZB - 8.3, ZB - 2.5, smooth(u))); }
  const X = [L[0][0]], Z = [L[0][1]], MX = [L[0][2]], MZ = [L[0][3]]; let s = 0, k = 0;
  for (let i = 1; i < L.length && k < M.N + 6; i++) { const p = L[i - 1], q = L[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]); s += d; while (s >= (k + 1) * STEP && k < M.N + 6) { k++; const o = (s - k * STEP) / (d || 1), at = [0, 1, 2, 3].map(c => mix(q[c], p[c], o)); X.push(at[0]); Z.push(at[1]); MX.push(at[2]); MZ.push(at[3]); } }
  return { X, Z, MX, MZ, all: s };
})();
const pen = (s, A = PEN.X, B = PEN.Z) => { const k = cl(s / STEP, 0, A.length - 1.0001), i = k | 0, f = k - i; return [mix(A[i], A[i + 1], f), mix(B[i], B[i + 1], f)]; };

// ── КОРОБКА ── где середина и как повёрнута: yaw — вокруг, tilt — на бок, sway — качается под тесьмой
const REST = { yaw: 0.3, tilt: Math.PI / 2 };
function box(t, G, calm) {
  const { HIT } = AT, q = Math.min(t, HIT), v1 = 34, v0 = 2 * (M.FROM - 9) / HIT - v1, a = (v0 - v1) / HIT, z0 = M.FROM - v0 * q + a * q * q / 2, e = (z0 - 9) / (M.FROM - 9), w = calm ? 0.4 : 1, die = 1 - 0.75 * smooth((q - HIT + 1.2) / 1.2);
  const bx = x => 5 * (1 - e) + 30 * e * Math.sin(0.8 + 2.2 * e) + x;
  if (t < HIT) { const sx = 2.4 * w * die * Math.sin(t * 2.1), sz = 1.5 * w * die * Math.sin(t * 1.65 + 1); return { p: [bx(sx), G(5, 9) + M.BH / 2 + 250 * e + 40 * smooth((HIT - t) / 1.4), z0 + sz], yaw: REST.yaw - 0.9 * w * (HIT - t), tilt: 0.12 * w * die * Math.sin(t * 2.1 + 0.5), sway: 0.09 * w * die * Math.sin(t * 1.65 + 1.4) }; }
  // прыгнула, перевернулась на бок, ткнулась ещё раз, легла
  const s = t - HIT, h0 = box(HIT - 1e-6, G, calm), k1 = part(s, 0, 0.54), k2 = part(s, 0.54, 0.84), k3 = part(s, 0.84, 1.08), go = 0.74 * k1 + 0.2 * k2 + 0.06 * smooth(k3), x = mix(h0.p[0], 0, go), z = mix(h0.p[2], 0, go);
  const tilt = s < 0.54 ? mix(h0.tilt, 1.2, k1) : s < 0.84 ? mix(1.2, 1.74, k2) : mix(1.74, REST.tilt, smooth(k3)), hop = 4 * (s < 0.54 ? 4.4 * k1 * (1 - k1) : s < 0.84 ? 0.9 * k2 * (1 - k2) : 0), ext = Math.abs(M.BH / 2 * Math.cos(tilt)) + Math.abs(M.BW / 2 * Math.sin(tilt));
  return { p: [x, G(x, z) + ext + hop + 0.04, z], yaw: mix(h0.yaw, REST.yaw, smooth(s / 0.9)), tilt, sway: h0.sway * (1 - smooth(s / 0.4)) };
}
// точка коробки — в мире письма: сперва качается, потом на бок, потом вокруг
function inBox(b, x, y, z) { const cs = Math.cos(b.sway), ss = Math.sin(b.sway), y1 = y * cs - z * ss, z1 = y * ss + z * cs, ct = Math.cos(b.tilt), st = Math.sin(b.tilt), x2 = x * ct - y1 * st, y2 = x * st + y1 * ct, cy = Math.cos(b.yaw), sy = Math.sin(b.yaw); return [b.p[0] + x2 * cy + z1 * sy, b.p[1] + y2, b.p[2] - x2 * sy + z1 * cy]; }
const knot = b => inBox(b, 0, M.BH / 2 + K_UP, 0);

// ── ТЕСЬМА ── точки P: сперва те, что уже легли, потом поднимающиеся от земли вверх
const P = new Float64Array((M.N + 1) * 3), LOW = 0.07;
// лежащая: один раз на письмо. По росчерку, с шагом в своё звено по настоящей земле: на склоне проекция звена короче
function laid(Q) {
  if (Q.mem.laid) return Q.mem.laid; const G = Q.ground, b = box(1e3, G, false), a = knot(b), L = new Float64Array((M.N + 1) * 3), S = new Float64Array(M.N + 1), o = pen(0), dx = a[0] - o[0], dz = a[2] - o[1]; let s = 0; L.set(a);
  const put = (s2, i) => { const [x, z] = pen(s2), off = 1 - smooth(s2 / 26), X = x + dx * off, Z = z + dz * off, g = G(X, Z); return [X, g + LOW + 0.1 * i / M.N + Math.max(0, a[1] - g) * (1 - smooth(s2 / 5)), Z]; };
  for (let i = 1; i <= M.N; i++) { const j = i * 3 - 3; let lo = 0, hi = STEP * 1.8, q = null; for (let n = 0; n < 26; n++) { const h = (lo + hi) / 2; q = put(s + h, i); if (Math.hypot(q[0] - L[j], q[1] - L[j + 1], q[2] - L[j + 2]) < STEP) lo = h; else hi = h; } s += hi; S[i] = s; L.set(q, i * 3); }
  return (Q.mem.laid = { L, S });
}
const waves = (s, t, w) => [0.11 * Math.sin(s * 0.021 - t * 1.25 + 1) + 0.06 * Math.sin(s * 0.055 - t * 2.7) * w, 0.09 * Math.sin(s * 0.018 - t * 1.05 + 2.2) + 0.05 * Math.sin(s * 0.049 - t * 2.3 + 1) * w];
function tape(Q) {
  const t = Q.t, G = Q.ground, w = Q.calm ? 0.35 : 1, a = knot(box(t, G, Q.calm)), { L, S } = laid(Q), c = part(t, AT.LAY, AT.END) * M.N; if (t >= AT.END + 0.02) { P.set(L); return; }
  P.set(a); const down = Math.min(M.N, Math.floor(c)); let x = a[0], y = a[1], z = a[2];
  // легшее: за коробкой, пока она прыгает, тянется хвостом — звено за звеном
  for (let i = 1; i <= down; i++) { const j = i * 3; let ux = L[j] - x, uy = L[j + 1] - y, uz = L[j + 2] - z; const d = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1, k = STEP / d; x += ux * k; y += uy * k; z += uz * k; P[j] = x; P[j + 1] = y; P[j + 2] = z; }
  // остальное в воздухе: у земли звено уже смотрит туда, куда ляжет; выше тесьма тянется к своему столбу, который сносит ветром
  const s0 = mix(S[down], S[Math.min(M.N, down + 1)], c - down), soft = smooth((t - AT.HIT) / 0.5), [mx, mz] = pen(s0, PEN.MX, PEN.MZ), lean = 0.1 + 0.1 * smooth(t / 6);
  let hx = mix(a[0], mx, soft), hz = mix(a[2], mz, soft);
  for (let i = down + 1; i <= M.N; i++) {
    const j = i * 3, s = (i - c) * STEP, go = Math.min(STEP, s), [ax, az] = waves(s, t, w), sx = ax * w, sz = az * w - lean, near = soft * Math.exp(-((s / 8) ** 2)); hx += sx * go; hz += sz * go;
    let vx = sx + (hx - x) / 34 * soft, vz = sz + (hz - z) / 34 * soft; const v = Math.hypot(vx, vz), m = v > 0.86 ? 0.86 / v : 1; vx *= m; vz *= m; let vy = Math.sqrt(1 - vx * vx - vz * vz);
    vx = mix(vx, (L[j] - L[j - 3]) / STEP, near); vy = mix(vy, (L[j + 1] - L[j - 2]) / STEP, near); vz = mix(vz, (L[j + 2] - L[j - 1]) / STEP, near); let k = STEP / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    let X = x + vx * k, Y = y + vy * k, Z = z + vz * k; if (Y < 60) { const g = G(X, Z) + LOW; if (Y < g) { Y = g; const dy = Y - y, r = Math.sqrt(Math.max(0, STEP * STEP - dy * dy)) / (Math.hypot(X - x, Z - z) || 1); X = x + (X - x) * r; Z = z + (Z - z) * r; } }
    k = STEP / (Math.sqrt((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2) || 1); x += (X - x) * k; y += (Y - y) * k; z += (Z - z) * k; P[j] = x; P[j + 1] = y; P[j + 2] = z;
  }
}
// на тесьме — само письмо, азбукой Морзе, как на ленте аппарата, слово в слово (thread_notes.js, 7). От коробки идёт чистый хвост (LEAD), слова начинаются за поворотом, в петлях:
// там тесьма бежит слева направо от того, кто подошёл. Прочесть можно; открыть бумагу проще. MARKS — [где, длина]
const KEY = { А: '.-', Б: '-...', В: '.--', Г: '--.', Д: '-..', Е: '.', Ж: '...-', З: '--..', И: '..', Й: '.---', К: '-.-', Л: '.-..', М: '--', Н: '-.', О: '---', П: '.--.', Р: '.-.', С: '...', Т: '-', У: '..-', Ф: '..-.', Х: '....', Ц: '-.-.', Ч: '---.', Ш: '----', Щ: '--.-', Ъ: '--.--', Ы: '-.--', Ь: '-..-', Э: '..-..', Ю: '..--', Я: '.-.-' };
export const morse = text => text.toUpperCase().replace(/Ё/g, 'Е').split(/[^А-Я]+/).filter(Boolean).map(w => [...w].map(c => KEY[c]));
const LEAD = 61, MARKS = (() => {
  const L = []; let s = 0; for (const w of morse(THREAD_NOTES[7].text)) { for (const c of w) { for (const q of c) { const l = q === '-' ? 3 : 1; L.push([s, l]); s += l + 1; } s += 2; } s += 4; }      // точка — 1, тире — 3, между буквами — 3, между словами — 7
  const u = (M.LEN - LEAD - 10) / (s - 7); return L.map(([a, l]) => [LEAD + a * u, l * u]);
})();
const TWIST = [31, 88, 137, 203, 251];                                                                 // где тесьма перевернулась
const unit = a => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function ribbon(m, Q) {
  const id = m.id(), t = Q.t, w = Q.tk / 60, blow = (0.2 + Math.min(1, Q.wind || 0)) * (Q.calm ? 0.35 : 1), c = part(t, AT.LAY, AT.END) * M.N, S = [];
  for (let i = 0; i <= M.N; i++) {
    const j = i * 3, a = Math.max(0, i - 1) * 3, b = Math.min(M.N, i + 1) * 3, p = [P[j], P[j + 1], P[j + 2]], tg = unit([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]]), d = far(Q, ...p), see = unit([Q.ex - p[0], Q.ey - p[1], Q.ez - p[2]]), s = i * STEP, lies = smooth((c - i) / 5 + 0.5);
    const flat = unit(cross(tg, Math.abs(tg[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), O = cross(flat, tg), turn = f => { const cf = Math.cos(f), sf = Math.sin(f); return [flat[0] * cf + O[0] * sf, flat[1] * cf + O[1] * sf, flat[2] * cf + O[2] * sf]; }; let B = null;
    if (lies > 0) B = turn(TWIST.reduce((f, q) => f + Math.PI * smooth((s - q) / 5), 0.16 * blow * Math.sin(w * 2.3 + s * 0.31) * Math.max(0, Math.sin(w * 0.7 + s * 0.043))));      // лежит плашмя, край поддувает; кое-где перевернулась
    if (lies < 1) { const A = turn(s * 0.045 - w * 0.6 + 1.2 * Math.sin(s * 0.03 - w)); if (B) { const same = A[0] * B[0] + A[1] * B[1] + A[2] * B[2] < 0 ? -1 : 1; B = unit([0, 1, 2].map(q => mix(A[q] * same, B[q], lies))); } else B = A; }
    // издали — лицом к глазу и не тоньше полутора точек
    let F = unit(cross(tg, see)); if (F[0] * B[0] + F[1] * B[1] + F[2] * B[2] < 0) F = F.map(v => -v); const k = smooth((d - 24) / 60), D = unit([mix(B[0], F[0], k), mix(B[1], F[1], k), mix(B[2], F[2], k)]), hw = Math.max(M.W / 2, d * 0.00145), lift = lies * Math.abs(D[1]) * hw;
    S.push({ p: [p[0], p[1] + lift, p[2]], D, hw, d, tg });
  }
  // белая полоса по чёрной, чуть шире: на светлой земле её держит кромка, на чёрном небе и ночью кромки не видно
  for (const [ink, more, low] of [[DARK, d => Math.max(0.13, d * 0.0013), -0.03], [LINE, () => 0, 0]]) {
    const a = m.st8({ ...ink, id }), v = S.map(q => { const h = q.hw + more(q.d), e = unit([Q.ex - q.p[0], Q.ey - q.p[1], Q.ez - q.p[2]]), b = low * Math.max(1, q.d / 26); return [-1, 1].map(k => m.vert(m.V(q.p[0] + q.D[0] * h * k + e[0] * b, q.p[1] + q.D[1] * h * k + e[1] * b, q.p[2] + q.D[2] * h * k + e[2] * b), [0, 1, 0], a)); });
    for (let i = 0; i < M.N; i++) m.i.push(v[i][0], v[i][1], v[i + 1][1], v[i][0], v[i + 1][1], v[i + 1][0]);
  }
  // набор — на той стороне, что к глазу
  const ink = { ...DARK, id }; for (const [s, l] of MARKS) { const at = u => { const k = cl(u / STEP, 0, M.N - 1e-4), i = k | 0, f = k - i, A = S[i], B = S[i + 1]; return { p: A.p.map((v2, n) => mix(v2, B.p[n], f)), D: A.D, d: A.d, tg: A.tg }; }, A = at(s), B = at(s + l); const seen = 1 - smooth((A.d - 52) / 44); if (seen <= 0) continue;
    let n = cross(A.D, A.tg); if (n[0] * (Q.ex - A.p[0]) + n[1] * (Q.ey - A.p[1]) + n[2] * (Q.ez - A.p[2]) < 0) n = n.map(q => -q); const y = 0.15 * seen, pt = (q, k) => [0, 1, 2].map(c2 => q.p[c2] + q.D[c2] * k * y + n[c2] * 0.035); m.quad(pt(A, -1), pt(A, 1), pt(B, 1), pt(B, -1), ink); }
}
// ── КЛОЧЬЯ ── что осталось от шара: полосы тонкой резины, рваные по краю. В воздухе полощутся одним пучком, потом шлёпаются и лежат вповалку
const RAGS = [[0.3, 15, 1.5], [1.5, 11, 2.1], [2.7, 18, 1.25], [3.9, 10, 2.4], [5.1, 14, 1.7]];                    // куда, длина, полуширина
function rags(m, Q) {
  const t = Q.t, G = Q.ground, w = Q.tk / 60, j = M.N * 3, o = [P[j], P[j + 1], P[j + 2]], d = far(Q, ...o), big = Math.max(1, d / 260), cm = Q.calm ? 0.4 : 1;
  RAGS.forEach(([a, len, wide], k) => {
    const n = 8, h = len / n * Math.min(big, 2.4), L = [o]; let [x, y, z] = o; const ca = Math.cos(a), sa = Math.sin(a), beat = w * (5.2 + 0.6 * k);
    for (let i = 1; i <= n; i++) {
      const u = i / n, fall = smooth((t - AT.END + 0.4 - 0.5 * u) / 0.4), fl = cm * (0.25 + 0.75 * u), air = [ca * 0.16 + fl * 0.8 * Math.sin(beat - i * 0.95 + k * 1.7), 1, sa * 0.16 + fl * 0.65 * Math.cos(beat * 0.86 - i * 0.8 + k * 2.3)], turn = a + 2.1 * Math.sin(u * 2.6 + k * 1.9), down = [Math.cos(turn), y > G(x, z) + 1 ? -1.3 : 0, Math.sin(turn)];
      const v = unit([0, 1, 2].map(c => mix(air[c], down[c], fall))); x += v[0] * h; y += v[1] * h; z += v[2] * h; const g = G(x, z) + 0.09 + 0.07 * k + (fall > 0.9 ? 0.5 * Math.max(0, Math.sin(w * 1.7 + k * 2.1 + i * 0.6)) * u * Math.min(1, (Q.wind || 0) * 2) * cm : 0); if (y < g || (fall > 0.98 && t > AT.END + 0.8)) y = g; L.push([x, y, z]);
    }
    const lies = smooth((t - AT.END) / 0.4), half = u => wide * (0.35 + 0.65 * Math.min(1, u * 4)) * (0.72 + 0.2 * Math.sin(u * 13 + k * 2) + 0.12 * Math.sin(u * 29 + k)) * (u > 0.93 ? 0.45 : 1) * big ** 0.7, tw = w * 1.3 + k, side = u => { const f = a + Math.PI / 2 + (1 - lies) * (0.9 * Math.sin(tw + u * 4)), c = lies * Math.sin(u * 5 + k) * 0.35; return [Math.cos(f), c, Math.sin(f)]; }, F = spline(L, 2), id = m.id();
    m.leaf(F, half, side, [0, 1, 0.2], { ...RUBBER, emis: mix(RUBBER.emis, 1, smooth((d - 90) / 170)), hatch: 'along', thin: true, fold: 0.12, soft: true, id });
    // морщины вдоль полосы: тонкая резина вся в них
    if (d < 100) for (const [z0, i0, i1] of [[-0.5, 2, 9], [0.12, 4, 13], [0.5, 8, 14]]) for (let i = i0; i < i1; i++) { if (roll(i, k * 7 + z0) < 0.22) continue; const pt = (n, e) => { const u = n / (F.length - 1), p = F[n], q = F[Math.min(F.length - 1, n + 1)], g = F[Math.max(0, n - 1)], tg = unit([q[0] - g[0], q[1] - g[1], q[2] - g[2]]), s0 = side(u), dt = s0[0] * tg[0] + s0[1] * tg[1] + s0[2] * tg[2], sd = unit([s0[0] - tg[0] * dt, s0[1] - tg[1] * dt, s0[2] - tg[2] * dt]), h = half(u), o = z0 + 0.14 * Math.sin(n * 0.9 + k), l = h * o + e, up = h * 0.12 * (1 - 1.4 * Math.abs(o)) + 0.05; return [p[0] + sd[0] * l, p[1] + sd[1] * l + up, p[2] + sd[2] * l]; }; m.quad(pt(i, -0.05), pt(i, 0.05), pt(i + 1, 0.05), pt(i + 1, -0.05), { ...DARK, id }); }
  });
}
// ── ПРИБОР ── картонная коробка, шнур крест-накрест, «усики»
// угол, которым ткнулась, вмят внутрь
export function carton(m, X, Y, Z, hit) {
  if (!hit) { m.box(-X, -Y, -Z, X, Y, Z, LINE); return; }
  const A = [X - 1.25, -Y, Z], B = [X, -Y + 1.5, Z], D = [X, -Y, Z - 1.1], E = [X - 0.75, -Y + 0.8, Z - 0.7], face = (...L) => m.poly(L, { ...LINE, id: m.id() });
  face([-X, -Y, Z], A, B, [X, Y, Z], [-X, Y, Z]); face(D, [X, -Y, -Z], [X, Y, -Z], [X, Y, Z], B); face([-X, -Y, -Z], [X, -Y, -Z], D, A, [-X, -Y, Z]);
  m.box(-X, -Y, -Z, X, Y, Z, { ...LINE, skip: 'frd' }); face(A, E, B); face(B, E, D); face(D, E, A);
}
function sonde(m, Q, b) {
  const { BW, BH, BD } = M, X = BW / 2, Y = BH / 2, Z = BD / 2, d = far(Q, ...b.p), big = Math.max(1, d / 330), w = Q.tk / 60, tied = d < 330, air = (Q.t < AT.HIT ? 1 : 0.25 + Math.min(1, Q.wind || 0)) * (Q.calm ? 0.35 : 1);
  m.push().move(...b.p).rotY(b.yaw).rotZ(b.tilt).rotX(b.sway); if (big > 1) m.scale(big);
  if (tied) carton(m, X, Y, Z, Q.t >= AT.HIT); else m.box(-X, -Y, -Z, X, Y, Z, { ...LINE, id: m.id() });
  if (tied) {
    // крышка: край по кругу
    const e = 0.05, lid = m.id(), y = Y - 0.78, s = Math.max(0.055, d * 0.0005); for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) { const nx = Math.sign(q[1] - p[1]) * -1, nz = Math.sign(q[0] - p[0]), o = k => [k[0] + nx * e, 0, k[1] + nz * e], A = o(p), B = o(q); m.quad([A[0], y - s, A[2]], [B[0], y - s, B[2]], [B[0], y + s, B[2]], [A[0], y + s, A[2]], { ...DARK, id: lid }); }
    // шнур: два пояса, узел на крышке
    const r = Math.max(0.085, d * 0.0007), cord = { ...DARK, id: m.id() }, g = 0.07; m.tube([[-X - g, -Y - g, 0.12], [-X - g, Y + g, -0.1], [X + g, Y + g, 0.08], [X + g, -Y - g, -0.06], [-X - g, -Y - g, 0.12]], r, 3, cord); m.tube([[0.1, -Y - g, -Z - g], [-0.12, Y + g, -Z - g], [0.1, Y + g, Z + g], [-0.08, -Y - g, Z + g], [0.1, -Y - g, -Z - g]], r, 3, cord); m.tube([[-X - g, 0.2, -Z - g], [X + g, 0.34, -Z - g], [X + g, 0.2, Z + g], [-X - g, 0.3, Z + g], [-X - g, 0.2, -Z - g]], r, 3, cord);
    m.push().move(0, Y + 0.2, 0).lathe([[0, -0.2], [0.24, 0], [0, 0.24]], 5, { ...LINE, smooth: true, id: m.id() }).pop();
  }
  { const id = m.id(); for (const s of [-1, 1]) m.tube([[s * X * 0.72, Y + 0.05, 0], [0, Y + K_UP, 0]], Math.max(0.07, d * 0.0008), 3, { ...LINE, id }); }
  // держатель на боку: две проволоки, перекладина, между ними стерженёк на волосках; рядом — рамка с плёнкой, плёнка дрожит
  if (d < 300) {
    const r = Math.max(0.055, d * 0.0007), id = m.id(), o = { ...LINE, id }, x = X; m.box(x, 0.75, -0.75, x + 0.3, 1.05, 0.75, { ...T(0.4), id: m.id() });
    m.tube([[x + 0.15, 0.9, -0.62], [x + 1.5, 1.25, -0.72], [x + 3.1, 1.2, -0.66]], r, 3, o); m.tube([[x + 0.15, 0.9, 0.62], [x + 1.5, 1.25, 0.72], [x + 3.1, 1.2, 0.66]], r, 3, o); m.tube([[x + 3.1, 1.2, -0.66], [x + 3.1, 1.2, 0.66]], r, 3, o);
    {
      m.tube([[x + 2.35, 1.23, -0.7], [x + 2.3, 1.2, -0.22]], r * 0.6, 3, o); m.tube([[x + 2.3, 1.2, 0.22], [x + 2.35, 1.23, 0.7]], r * 0.6, 3, o); m.tube([[x + 2.3, 1.2, -0.24], [x + 2.3, 1.2, 0.24]], 0.11, 5, { ...DARK, cap: true, id: m.id() });
      const f = m.id(), q = (u, v) => [x + 0.55 + 1.45 * u, 1.13 + 0.1 * u + 0.1 * air * Math.sin(w * 13 + u * 5 + v * 3) * Math.sin(Math.PI * u) * Math.cos(v * 1.2), v * 0.6], n = 4; for (let i = 0; i < n; i++) for (const [v0, v1] of [[-1, 0], [0, 1]]) m.quad(q(i / n, v1), q((i + 1) / n, v1), q((i + 1) / n, v0), q(i / n, v0), { ...T(0.62, { emis: 0.12 }), id: f });
    }
  }
  m.pop();
}

export const _sonde = { MARKS, LEAD, pen, P, tape, laid, box, inBox, knot, STEP };
const height = Q => cl((box(Q.t, Q.ground, Q.calm).p[1] - Q.ground(0, 0)) / M.TOP);
export const K = {
  lands: AT.LIE, slope: 0.15, body: [[0, 0, 8], [-30, -6, 16], [-6, -18, 16], [16, -14, 14], [36, -9, 10]], see: [[-28, -14, 28], [4, -17, 27], [36, -12, 27]], air: { from: 900, h: 30, up: 0.22, w: 30 }, sift: Q => cl(Q.t / AT.SEE),
  build(m, Q) { tape(Q); const b = box(Q.t, Q.ground, Q.calm); sonde(m, Q, b); ribbon(m, Q); rags(m, Q); },
  take: Q => [0, Q.ground(0, 0) + 1.6, 0],
  cues: [[AT.HIT, 'foam'], [AT.END + 0.12, 'chute']], onRead: 'tape',
  // сам прибор молчит: его писк слышен только в приёмнике, а белая коробка, что лежит и пикает, — уже другая вещь. Слышно клочья резины на ветру, пока он в небе
  loops: [{ name: 'silk', every: Q => (Q.t > 0.5 && Q.t < AT.END ? 1.4 : 0), more: Q => ({ v: 0.35 + 0.4 * (1 - height(Q)) }) }],
  voice(Q) { if (Math.abs(Q.t - AT.END - 0.15) < 0.12) { const i = M.N * 3, { L } = laid(Q); return [L[i], L[i + 1], L[i + 2]]; } return box(Q.t, Q.ground, Q.calm).p; },
  feet: [[0, 0, 2.6]],
  still: Q => Q.t > AT.LIE + 14 && Math.hypot(Q.ex, Q.ez) > 170,
};
