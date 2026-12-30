// ═══════════════════════════════════════
// ПИСЬМО 4 · КАИРСКИЙ ШАР — из XVIII века в кольцо XVII.
// Был случай: Каир, 30 ноября 1798. Французы пустили тёплый шар без людей. Записал очевидец, аль-Джабарти: полотнище красное, белое и синее, внизу обод «как у решета», посреди
// обода масляный светильник с фитилём на железных проволоках крест-накрест, верёвки. Немного пролетел, обод с огнём отвалился, ткань упала, «и посыпалось из неё множество листков» —
// оттиски того самого объявления, что шар полетит. Размера источник не называет: поперечник (60 единиц, четыре метра) наш. Людей, корзины и водорода не было.
//   Ход: издали точками → над головой странника, решетом вниз → за его спиной рвутся верёвки обода, решето падает, прыгает, катится и приваливается к ткани; огонёк гаснет о землю →
//   ткань без груза вздувается, теряет вид и ложится; сыплются листки. Письмо привязано к решету ленточкой и лежит в нуле.
//   Полёт — формулой. Падение ткани — настоящая ткань: её один раз считает make() (точки на нитях, вес, воздух, земля), понемногу, пока шар летит; дальше это таблица «секунда → места точек»,
//   и форма в любой миг берётся из неё. Счёт всегда один и тот же и ни от места, ни от странника не зависит; склон земли прибавляется к готовому.
// Чистый модуль: ни холста, ни страницы (test/letters_c.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { T, TAU, cl, mix, smooth, part, roll } from './postkit.js';

// ── секунды ── SEE — проступил; OFF — рвутся верёвки обода; DROP — сорвался и падает; HIT — о землю; LEAN — приваливается; LIE — всё лежит
export const AT = { SEE: 2.6, OFF: 12.6, DROP: 12.94, HIT: 13.46, ROLL: 1.75, LEAN: 14.95, LIE: 17.6 };
// ── мера ── NG — долей, GU — клеток в доле, NV — рядов от макушки до горла; R — радиус, RIM — радиус решета, MY — от решета до горла
export const M = { NG: 9, GU: 5, NV: 26, R: 30, RIM: 8.6, MY: 5.5, FROM: 900, TOP: 170, LOW: 42.5, X: 8.5, Z: 30 };
const NU = M.NG * M.GU, N = NU * M.NV, ROPES = [[1, 74], [3, 47], [6, 60], [8, 68]], RP = 20, ALL = N + ROPES.length * RP, JR = 15;

// краски: полотнище — киноварью (сплошная, со штрихом ночи по складкам), костью и синим. Синего у гравюры нет, но есть обычай гербов: синее — это частый поперечный штрих. Глухой ночью его печатать нельзя: чёрное, белое и красное вместе — уже другой флаг
const RED = { tone: 0.8, code: C.CINNABAR_RASTER, emis: 0.3 }, SEAL = { tone: 1, code: C.CINNABAR, emis: 0 }, WHITE = { tone: 0.92, code: 0, emis: 0 }, BLUE = { tone: 0.44, code: 0, emis: 0 };
const FIRE = { tone: 1, code: C.CANDLE, emis: 2 }, LINE = { tone: 1, code: C.BONE, emis: 0 }, DARK = { tone: 0, code: C.NIGHT, emis: 0 }, SHEET = { tone: 0.9, code: 0, emis: 0.1 };

// ── ВЫКРОЙКА ── шар, снизу сходящий на горло: s — путь по ткани от макушки
const TH = 2.27, L1 = M.R * TH, r1 = M.R * Math.sin(TH), y1 = M.R * Math.cos(TH), L2 = (r1 - M.RIM) / -Math.cos(TH), LM = L1 + L2, YC = M.MY - y1 + Math.sin(TH) * L2;
const prof = s => (s < L1 ? [M.R * Math.sin(s / M.R), YC + M.R * Math.cos(s / M.R)] : [r1 + Math.cos(TH) * (s - L1), YC + y1 - Math.sin(TH) * (s - L1)]), rowS = j => 1.1 + (LM - 1.1) * j / (M.NV - 1);

// ── ПОЛЁТ ── где середина решета: издали быстро, к страннику — медленно
export function path(t) {
  const { OFF } = AT, v1 = 30, v0 = 2 * (M.FROM - M.Z) / OFF - v1, a = (v0 - v1) / OFF, q = Math.min(Math.max(t, 0), OFF), z = M.FROM - v0 * q + a * q * q / 2, e = Math.max(0, (z - M.Z) / (M.FROM - M.Z));
  return [M.X * (1 - e) ** 2 + 34 * e * Math.sin(0.6 + e * 2.8), M.LOW + (M.TOP - M.LOW) * e ** 0.85, z];
}
const slack = t => 0.3 + 0.7 * smooth((t - 6.5) / 6);                                                // насколько остыл: вмятины, складки
const swing = (t, k) => [0.05 * k * Math.sin(t * 1.15), 0.06 * k * Math.sin(t * 0.97 + 1.3)];
// вмятины, что ходят по бокам: [где по кругу, где от макушки, ширина, глубина, как быстро дышит, фаза]
const DENTS = [[0.7, 36, 15, 5.4, 0.9, 0], [2.6, 50, 17, 6, 0.62, 2], [4.3, 41, 16, 5.6, 0.74, 4], [5.6, 58, 13, 4.4, 1.1, 1]];
function skin(t, out, calm) {
  const quiet = calm ? mix(0.35, 1, smooth((t - AT.OFF + 2.5) / 2.5)) : 1, sag = slack(t), br = quiet * (Math.sin(t * 1.5) + Math.sin(t * 0.93 + 1)) / 2, [hx, hy, hz] = path(t), [ax, az] = swing(t, quiet), ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(az), sb = Math.sin(az);
  let q = 0;
  for (let j = 0; j < M.NV; j++) {
    const s = rowS(j), u = s / LM, [r0, y0] = prof(s), low = smooth((u - 0.52) / 0.26) * (1 - 0.8 * smooth((u - 0.84) / 0.16)), top = smooth(u / 0.12) * (1 - smooth((u - 0.6) / 0.3)), flat = sag * 2.8 * Math.exp(-((s / 24) ** 2)) * (1 + 0.3 * br);
    for (let i = 0; i < NU; i++) {
      const f = i / NU * TAU, g = Math.floor(i / M.GU), e = (i % M.GU) / M.GU, b = Math.sin(Math.PI * e), w = Math.sin(TAU * (e + 0.12 * Math.sin(t * 0.8 + g))), rg = roll(g, 3), go = quiet * Math.sin(t * (0.7 + 0.5 * roll(g, 5)) + roll(g, 7) * TAU);
      let r = r0 * (1 + 0.07 * top * (b - 0.5) - sag * low * (0.09 * b * (0.6 + rg + 0.3 * go) + 0.055 * w)) * (1 + 0.012 * br), y = y0 - flat;
      for (const [f0, s0, wd, d, sp, ph] of DENTS) { let df = f - f0; if (df > Math.PI) df -= TAU; else if (df < -Math.PI) df += TAU; df *= Math.max(r0, 6); const n = (df * df + (s - s0) ** 2) / (wd * wd); if (n < 6) { const k = d * sag * (0.72 + 0.28 * quiet * Math.sin(t * sp + ph)) * Math.exp(-n); r -= k; y -= 0.25 * k; } }
      const x = Math.sin(f) * r, z = Math.cos(f) * r, yy = y - YC, y2 = yy * ca - z * sa, z2 = yy * sa + z * ca;
      out[q++] = hx + x * cb - y2 * sb; out[q++] = hy + YC + x * sb + y2 * cb; out[q++] = hz + z2;
    }
  }
  // верёвки: висят от швов, концы отстают и ходят
  ROPES.forEach(([g, len], k) => {
    const c = (JR * NU + g * M.GU) * 3; let x = out[c], y = out[c + 1], z = out[c + 2]; const d = len / (RP - 1), side = Math.sin(g * M.GU / NU * TAU);
    for (let n = 0; n < RP; n++) { out[q++] = x; out[q++] = y; out[q++] = z; const u = n / RP, a = 0.1 + 0.62 * u * u + 0.2 * quiet * u * Math.sin(u * 5 - t * 1.7 + k * 2), b = side * 0.12 + 0.24 * quiet * u * Math.sin(u * 4 - t * 1.25 + k * 1.3), c1 = Math.cos(a); x += d * Math.sin(b) * c1; y -= d * Math.cos(b) * c1; z += d * Math.sin(a); }
  });
  return out;
}

// ── ТКАНЬ ── оболочка без обода: точки на нитях; рывок вверх без груза, воздух вытекает, верх садится зонтом, бока ложатся складками. Шаг — шестидесятая секунды
export const CLOTH = { DUR: 5.6, FPS: 20, SUB: 8, G: 140, WX: -7.06, WZ: -30, KEEP: 0.346, UP: 1.93, SUCK: 98, GAP: 2.99, FENCE: 1.7, KN: 8, FAST: 140 };
export function make() {
  const { G, SUB, FAST } = CLOTH, h = 1 / 60 / SUB, last = Math.round(CLOTH.DUR * 60), every = 60 / CLOTH.FPS, W = ALL * 3, x = new Float64Array(W), xp = new Float64Array(W), v = new Float64Array(W), nr = new Float64Array(W), rest = new Float64Array(W), tab = new Float32Array((last / every + 1) * W);
  const id = (i, j) => j * NU + i % NU, A = [], B = [], D = [], S = [];
  // синус у браузеров разнится в последнем знаке, а ткань такое помнит. Вход округлён, дальше — только + − × ÷ √: ворох у всех один и тот же
  const even = a => { for (let k = 0; k < W; k++) a[k] = Math.round(a[k] * 1e5) / 1e5; };
  skin(AT.OFF, x, false); skin(AT.OFF - 0.01, xp, false); even(x); even(xp); for (let k = 0; k < W; k++) v[k] = (x[k] - xp[k]) / 0.01; tab.set(x);
  for (let j = 0, q = 0; j < M.NV; j++) { const s = rowS(j), [r0, y0] = prof(s); for (let i = 0; i < NU; i++) { const f = i / NU * TAU, r = r0 * (1 + 0.07 * smooth(s / LM / 0.12) * (Math.sin(Math.PI * (i % M.GU) / M.GU) - 0.5)); rest[q++] = Math.sin(f) * r; rest[q++] = y0; rest[q++] = Math.cos(f) * r; } } even(rest);
  const tie = (a, b, k) => { A.push(a * 3); B.push(b * 3); const [u, w, q] = [0, 1, 2].map(c => rest[a * 3 + c] - rest[b * 3 + c]); D.push(Math.sqrt(u * u + w * w + q * q)); S.push(k); };
  for (let j = 0; j < M.NV; j++) for (let i = 0; i < NU; i++) { const k = id(i, j), wide = prof(rowS(j))[0] > 5; tie(k, id(i + 1, j), 0.45); if (j < M.NV - 1) { tie(k, id(i, j + 1), 0.45); tie(k, id(i + 1, j + 1), 0.13); tie(id(i + 1, j), id(i, j + 1), 0.13); } if (j < M.NV - 2) tie(k, id(i, j + 2), 0.012); if (wide) tie(k, id(i + 2, j), 0.012); }
  const cloth = A.length; ROPES.forEach(([g, len], k) => { for (let n = 0; n < RP; n++) { const a = N + k * RP + n; if (n) { A.push(a * 3 - 3); B.push(a * 3); D.push(len / (RP - 1)); S.push(0.5); } else { A.push(id(g * M.GU, JR) * 3); B.push(a * 3); D.push(0.01); S.push(0.5); } } });
  const cn = A.length, ca = Int32Array.from(A), cb = Int32Array.from(B), cd = Float64Array.from(D), cs = Float64Array.from(S);
  const normals = () => { nr.fill(0); for (let j = 0; j < M.NV - 1; j++) for (let i = 0; i < NU; i++) { const a = id(i, j) * 3, b = id(i + 1, j) * 3, c = id(i + 1, j + 1) * 3, d = id(i, j + 1) * 3, ux = x[c] - x[a], uy = x[c + 1] - x[a + 1], uz = x[c + 2] - x[a + 2], wx = x[b] - x[d], wy = x[b + 1] - x[d + 1], wz = x[b + 2] - x[d + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; nr[a] += nx; nr[a + 1] += ny; nr[a + 2] += nz; nr[b] += nx; nr[b + 1] += ny; nr[b + 2] += nz; nr[c] += nx; nr[c + 1] += ny; nr[c + 2] += nz; nr[d] += nx; nr[d + 1] += ny; nr[d + 2] += nz; }
    for (let k = 0; k < N * 3; k += 3) { const l = Math.sqrt(nr[k] * nr[k] + nr[k + 1] * nr[k + 1] + nr[k + 2] * nr[k + 2]) || 1; nr[k] /= l; nr[k + 1] /= l; nr[k + 2] /= l; } };
  const volume = () => { let V = 0, ox = 0, oy = 0, oz = 0; for (let k = 0; k < N * 3; k += 3) { ox += x[k]; oy += x[k + 1]; oz += x[k + 2]; } ox /= N; oy /= N; oz /= N; for (let k = 0; k < (M.NV - 1) * NU; k++) { const a = k * 3, b = id(k % NU + 1, (k / NU) | 0) * 3, c = b + NU * 3, d = a + NU * 3; for (const [p, q, r] of [[a, c, b], [a, d, c]]) V += (x[p] - ox) * ((x[q + 1] - oy) * (x[r + 2] - oz) - (x[q + 2] - oz) * (x[r + 1] - oy)) + (x[p + 1] - oy) * ((x[q + 2] - oz) * (x[r] - ox) - (x[q] - ox) * (x[r + 2] - oz)) + (x[p + 2] - oz) * ((x[q] - ox) * (x[r + 1] - oy) - (x[q + 1] - oy) * (x[r] - ox)); } return Math.abs(V) / 6; };
  // слои не сходятся ближе THICK: пары, что рядом по месту, но не соседи по ткани, — по клеткам пространства
  const THICK = 1.5, HN = 4096, head = new Int32Array(HN), next = new Int32Array(N), cx = new Int32Array(N), cy = new Int32Array(N), cz = new Int32Array(N), pair = new Int32Array(24000); let pn = 0;
  const hash = (a, b, c) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (HN - 1);
  const layers = () => { pn = 0; head.fill(-1); for (let k = 0; k < N; k++) { cx[k] = Math.floor(x[k * 3] / THICK); cy[k] = Math.floor(x[k * 3 + 1] / THICK); cz[k] = Math.floor(x[k * 3 + 2] / THICK); }
    for (let k = NU * 2; k < N; k++) { const i1 = k % NU, j1 = (k / NU) | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (let m = head[hash(cx[k] + a, cy[k] + b, cz[k] + c)]; m >= 0; m = next[m]) { if (cx[m] !== cx[k] + a || cy[m] !== cy[k] + b || cz[m] !== cz[k] + c) continue; let di = Math.abs(i1 - m % NU); if (di > NU / 2) di = NU - di; if (di < 2 && j1 - ((m / NU) | 0) < 2) continue; if (pn < 23998) { pair[pn++] = k * 3; pair[pn++] = m * 3; } }
      const q = hash(cx[k], cy[k], cz[k]); next[k] = head[q]; head[q] = k; } };
  normals(); const V0 = volume(); let f = 0;
  function step() {
    f++; const t = f / 60, wz = CLOTH.WZ * (1 - (1 - CLOTH.KEEP) * smooth(t / 1.5)), wx = CLOTH.WX * smooth(t / 0.9) * (1 - smooth((t - 2.5) / 0.9)), up = G * CLOTH.UP * (1 - smooth(t / 1.15)) - G, want = V0 * mix(1.03, 0.03, smooth((t - 0.25) / CLOTH.GAP)), p = cl((want / Math.max(volume(), 1) - 1) * 900, -CLOTH.SUCK, 420), damp = 1 - (t > 3.4 ? 5 : 0.3) * h;
    normals(); if (t > 0.9 && f % 3 === 0) layers();
    const o = t > AT.HIT - AT.OFF ? rim(AT.OFF + t, () => 0, false) : null, r5 = v5 => Math.round(v5 * 1e5) / 1e5, [ox, oy, oz] = o ? o.p.map(r5) : [0, 0, 0], ax = o ? r5(Math.sin(o.a) * Math.sin(o.w)) : 0, ay = o ? r5(Math.cos(o.a)) : 0, az = o ? r5(Math.sin(o.a) * Math.cos(o.w)) : 0, R2 = (M.RIM + 1.4) ** 2;
    for (let s = 0; s < SUB; s++) {
      for (let k = 0; k < W; k += 3) {
        const cl_ = k < N * 3, lay = x[k + 1] < 1.2 ? 0.2 : 1, rx = v[k] - wx, ry = v[k + 1], rz = v[k + 2] - wz, a = cl_ ? nr[k] : 0, b = cl_ ? nr[k + 1] : 0, c = cl_ ? nr[k + 2] : 0, dn = CLOTH.KN * h * lay * (rx * a + ry * b + rz * c), kt = (cl_ ? 0.7 : 2.2) * h * lay, pp = cl_ ? p * h : 0;
        v[k] += pp * a - dn * a - rx * kt; v[k + 1] += (cl_ ? up : -G) * h + pp * b - dn * b - ry * kt; v[k + 2] += pp * c - dn * c - rz * kt;
        xp[k] = x[k]; xp[k + 1] = x[k + 1]; xp[k + 2] = x[k + 2]; x[k] += v[k] * h; x[k + 1] += v[k + 1] * h; x[k + 2] += v[k + 2] * h;
      }
      for (let c = 0; c < cn; c++) { const a = ca[c], b = cb[c], dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; let e = (l - cd[c]) / l * cs[c]; if (e < 0) e *= c < cloth ? 0.05 : 0; x[a] += dx * e; x[a + 1] += dy * e; x[a + 2] += dz * e; x[b] -= dx * e; x[b + 1] -= dy * e; x[b + 2] -= dz * e; }
      for (let c = 0; c < pn; c += 2) { const a = pair[c], b = pair[c + 1], dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 >= THICK * THICK || l2 < 1e-9) continue; const e = (THICK / Math.sqrt(l2) - 1) * 0.25; x[a] -= dx * e; x[a + 1] -= dy * e; x[a + 2] -= dz * e; x[b] += dx * e; x[b + 1] += dy * e; x[b + 2] += dz * e; }
      if (o) for (let k = 0; k < N * 3; k += 3) { const dx = x[k] - ox, dy = x[k + 1] - oy, dz = x[k + 2] - oz, d = dx * ax + dy * ay + dz * az; if (d < -CLOTH.FENCE || d > 26 || dx * dx + dy * dy + dz * dz - d * d > R2) continue; const e = Math.min(0.09, d + CLOTH.FENCE); x[k] -= ax * e; x[k + 1] -= ay * e; x[k + 2] -= az * e; }      // решето стоит перед тканью
      for (let k = 0; k < W; k += 3) { const lo = k < N * 3 ? 0.45 : 0.25; if (x[k + 1] < lo) { x[k + 1] = lo; x[k] = mix(x[k], xp[k], 0.6); x[k + 2] = mix(x[k + 2], xp[k + 2], 0.6); } }
      for (let k = 0; k < W; k += 3) { const a = (x[k] - xp[k]) / h, b = (x[k + 1] - xp[k + 1]) / h, c = (x[k + 2] - xp[k + 2]) / h, l = Math.sqrt(a * a + b * b + c * c), q = l > FAST ? damp * FAST / l : damp; v[k] = a * q; v[k + 1] = b * q; v[k + 2] = c * q; }       // хлёсткий угол не быстрее FAST
    }
    if (f % every === 0) tab.set(x, f / every * W);
  }
  return { last, get f() { return f; }, step, point(k, t) { const u = cl((t - AT.OFF) * CLOTH.FPS, 0, last / every - 1e-4), a = Math.floor(u), i = a * W + k * 3; return [0, 1, 2].map(c => mix(tab[i + c], tab[i + W + c], u - a)); }, at(t, out) {
    const u = cl((t - AT.OFF) * CLOTH.FPS, 0, last / every - 1e-4), a = Math.floor(u), k = u - a, i = a * W, end = last / every * W, set = smooth((t - AT.LIE + 1.6) / 1.5);      // под конец складки не ёрзают, а сходятся туда, где лягут
    for (let q = 0; q < W; q++) { const v = tab[i + q] * (1 - k) + tab[i + W + q] * k; out[q] = v + (tab[end + q] - v) * set; } return out;
  } };
}
let SAG = null;
// к миру t нужно столько-то шагов: пока летит, считается понемногу — к падению всё готово; стоп-кадр считает разом
function sagTo(t) { SAG ||= make(); const need = t >= AT.OFF ? SAG.last : Math.ceil(part(t, 0.5, AT.OFF - 0.6) * SAG.last); while (SAG.f < need) SAG.step(); return SAG; }

const X = new Float64Array(ALL * 3), NN = new Float64Array(N * 3);
// оболочка в этот миг, с землёй и ветром: лежит и чуть дышит
function envelope(Q, G) {
  const t = Q.t; if (t < AT.OFF) { sagTo(t); skin(t, X, Q.calm); for (let k = N * 3; k < ALL * 3; k += 3) X[k + 1] = Math.max(X[k + 1], G(X[k], X[k + 2]) + 0.3); return; }
  sagTo(t).at(t, X); const live = smooth((t - AT.LIE + 1.5) / 3) * (0.25 + 1.1 * Math.min(1, Q.wind || 0)) * (Q.calm ? 0.4 : 1), w = Q.tk / 60;
  for (let k = 0; k < ALL * 3; k += 3) { const x = X[k], y = X[k + 1], z = X[k + 2], hang = k < N * 3 ? smooth((y - 1.4) / 7) : 0; if (y < 30) X[k + 1] += G(x, z) * (1 - smooth(y / 30)); if (hang > 0 && live > 0) { const a = live * hang * (0.55 + 0.45 * Math.sin(w * 0.9 - x * 0.07)); X[k + 1] += a * 0.75 * Math.sin(w * 1.9 + x * 0.16 + z * 0.12); X[k] += a * 0.45 * Math.sin(w * 1.6 + z * 0.17 + 1); } }
}
// полотнище — в сборщик: нормаль своя в каждой точке, доля — своей краской и своим номером: шов виден линией. Штрих идёт по ткани поперёк долей и гнётся со складками
function cloth(m, Q) {
  const E = m.M, P = m.p, nn = m.n, A = m.a, U = m.q, I = m.i, glow = Q.night ? (1 - part(Q.t, AT.HIT - 0.06, AT.HIT + 0.06)) * (0.9 + 0.1 * Math.sin(Q.tk * 0.13) * Math.sin(Q.tk * 0.31)) : 0; NN.fill(0);
  for (let j = 0; j < M.NV - 1; j++) for (let i = 0; i < NU; i++) { const a = (j * NU + i) * 3, b = (j * NU + (i + 1) % NU) * 3, c = b + NU * 3, d = a + NU * 3, ux = X[c] - X[a], uy = X[c + 1] - X[a + 1], uz = X[c + 2] - X[a + 2], wx = X[b] - X[d], wy = X[b + 1] - X[d + 1], wz = X[b + 2] - X[d + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const q of [a, b, c, d]) { NN[q] += x; NN[q + 1] += y; NN[q + 2] += z; } }
  for (let g = 0; g < M.NG; g++) {
    const o = [RED, WHITE, BLUE][g % 3], id = m.id() / 255, base = P.length / 3, w = M.GU + 1;
    for (let j = 0; j < M.NV; j++) { const s = rowS(j), lamp = glow * 0.5 * smooth((s / LM - 0.4) / 0.6); for (let e = 0; e < w; e++) { const k = (j * NU + (g * M.GU + e) % NU) * 3, x = X[k], y = X[k + 1], z = X[k + 2], a = NN[k], b = NN[k + 1], c = NN[k + 2], l = Math.sqrt(a * a + b * b + c * c) || 1; P.push(E[0] * x + E[3] * y + E[6] * z + E[9], E[1] * x + E[4] * y + E[7] * z + E[10], E[2] * x + E[5] * y + E[8] * z + E[11]); nn.push((E[0] * a + E[3] * b + E[6] * c) / l, (E[1] * a + E[4] * b + E[7] * c) / l, (E[2] * a + E[5] * b + E[8] * c) / l); A.push(o.tone, o.code, id, o.emis + lamp); U.push((g * M.GU + e) * 3.6, s, 0.25, 0); } }
    for (let j = 0; j < M.NV - 1; j++) for (let e = 0; e < M.GU; e++) { const a = base + j * w + e, d = a + w; I.push(a, d + 1, a + 1, a, d, d + 1); }
  }
  m.poly(Array.from({ length: NU }, (_, i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]).reverse(), { ...WHITE, id: m.id() });       // заплата на макушке
}
// нитка: издали не тоньше точки кадра
const far = (Q, p) => Math.hypot(p[0] - Q.ex, p[1] - Q.ey, p[2] - Q.ez), thin = (Q, p, r) => Math.max(r, far(Q, p) * 0.00095);
function ropes(m, Q, G) {
  ROPES.forEach((_, k) => { let L = []; for (let n = 0; n < RP; n++) { const i = (N + k * RP + n) * 3; L.push([X[i], X[i + 1], X[i + 2]]); } const r = thin(Q, L[RP >> 1], 0.24), id = m.id(), e = L[RP - 1], b = L[RP - 2]; if (far(Q, L[0]) < 260) L = spline(L, 2).map(p => [p[0], Math.max(p[1], G(p[0], p[2]) + 0.16), p[2]]); m.tube(L, r, 3, { ...LINE, id });
    if (far(Q, e) < 170) for (const a of [-0.5, 0.1, 0.6]) m.tube([e, [e[0] + (e[0] - b[0]) * 0.3 + a, Math.max(e[1] + (e[1] - b[1]) * 0.3, G(e[0], e[2]) + 0.15), e[2] + (e[2] - b[2]) * 0.3 + a * a]], 0.12, 3, { ...LINE, id }); });      // обрезаны ножом: конец расходится
}

// ── РЕШЕТО ── p — середина; w — куда лицом, a — наклон оси (0 — плашмя, как несут; четверть — на ребре, лицом к страннику), b — крен, s — сколько прокатилось
const BACK = 0.98, END = [1.3, -1.7];                                                                                 // как стоит, привалившись; где стоит
const hop = q => { for (const [T_, h] of [[0.42, 3], [0.23, 0.9], [0.13, 0.28]]) { if (q < T_) return 4 * h * (q / T_) * (1 - q / T_); q -= T_; } return 0; };
function rim(t, G, calm) {
  const R = M.RIM, { OFF, DROP, HIT, ROLL, LEAN } = AT, k1 = calm ? 0.35 : 1, near = calm ? mix(k1, 1, smooth((t - OFF + 2.5) / 2.5)) : 1;
  if (t < OFF) { const [x, y, z] = path(t), [a, b] = swing(t, near); return { p: [x + YC * Math.cos(a) * Math.sin(b), y + YC - YC * Math.cos(a) * Math.cos(b), z - YC * Math.sin(a)], w: 0, a, b, s: 0 }; }
  const q0 = rim(OFF - 1e-6, G, false), a1 = 1.28, tail = t2 => [q0.p[0], q0.p[1] + R * Math.sin(q0.a) + 4 * (t2 - OFF), q0.p[2] - R * Math.cos(q0.a) - 30 * (t2 - OFF)];                   // задний край ещё держится за ткань
  const fall = t2 => { const k = part(t2, OFF, DROP), a = mix(q0.a, a1, k * k), e = tail(t2); return { p: [e[0], e[1] - R * Math.sin(a), e[2] + R * Math.cos(a)], w: 0, a, b: q0.b * (1 - k), s: 0 }; };
  if (t < DROP) return fall(t);
  const c = fall(DROP), n = HIT - DROP, g1 = G(c.p[0], c.p[2] - 24 * n), y1 = g1 + R * Math.sin(1.45) + 0.6, vy = (y1 - c.p[1] + 70 * n * n) / n, u = Math.min(t, HIT) - DROP;
  if (t < HIT) return { p: [c.p[0], c.p[1] + vy * u - 70 * u * u, c.p[2] - 24 * u], w: 0, a: mix(a1, 1.45, u / n), b: 0.1 * Math.sin(u * 5), s: 0 };
  // прыгнуло, катится влево, теряет ход, приваливается к вороху
  const q = t - HIT, z0 = c.p[2] - 24 * n + R * Math.cos(1.45), roll1 = 1 - (1 - part(q, 0, ROLL)) ** 2, x = mix(c.p[0], END[0], roll1), z = mix(END[1], z0, Math.exp(-q / 0.24)), v = t - LEAN, tip = v < 0 ? 0 : v < 0.7 ? (v / 0.7) ** 2 : 1 + 0.16 * Math.exp(-(v - 0.7) * 5) * Math.sin((v - 0.7) * 13);
  const a = mix(1.5 + 0.1 * k1 * Math.exp(-q * 0.8) * Math.sin(q * 5.2 + 0.6), BACK, Math.min(1.1, tip)), w = 0.16 * roll1 + 0.12 * k1 * Math.sin(q * 3.1) * Math.exp(-q * 1.1);
  return { p: [x - R * Math.cos(a) * Math.sin(w), G(x, z) + R * Math.sin(a) + 0.7 + hop(q), z - R * Math.cos(a) * Math.cos(w)], w, a, b: 0, s: (c.p[0] - x) / R };
}
const stand = (m, q) => m.push().move(q.p[0], q.p[1], q.p[2]).rotY(q.w).rotZ(q.b).rotX(q.a).rotY(q.s);
const on = (q, x, y, z) => { const c1 = Math.cos(q.s), s1 = Math.sin(q.s), x1 = x * c1 + z * s1, z1 = -x * s1 + z * c1, ca = Math.cos(q.a), sa = Math.sin(q.a), y2 = y * ca - z1 * sa, z2 = y * sa + z1 * ca, cb = Math.cos(q.b), sb = Math.sin(q.b), x3 = x1 * cb - y2 * sb, y3 = x1 * sb + y2 * cb, cw = Math.cos(q.w), sw = Math.sin(q.w); return [q.p[0] + x3 * cw + z2 * sw, q.p[1] + y3, q.p[2] - x3 * sw + z2 * cw]; };      // точка решета — в мире письма
const WICK = [0, 1.35, 0], TIED = -0.93;                                                                               // фитиль; где на ободе завязана лента
function sieve(m, Q, q) {
  const t = Q.t, R = M.RIM, iron = thin(Q, q.p, 0.2), d = far(Q, q.p); stand(m, q);
  // обод — гнутая доска внахлёст, на двух гвоздях
  m.lathe([[R - 0.55, -1.25], [R, -1.25], [R, 1.25], [R - 0.55, 1.25], [R - 0.55, -1.25]], 26, { ...T(0.62), hatch: 'ring', smooth: false, id: m.id() });
  if (d < 200) { const id = m.id(), lap = []; for (let i = 0; i <= 4; i++) lap.push(2.0 + i * 0.1); for (let i = 0; i < 4; i++) { const [f, g] = [lap[i], lap[i + 1]].map(a => [Math.sin(a) * (R + 0.18), Math.cos(a) * (R + 0.18)]); m.quad([f[0], -1.25, f[1]], [g[0], -1.25, g[1]], [g[0], 1.25, g[1]], [f[0], 1.25, f[1]], { ...T(0.74), id }); } for (const y of [-0.55, 0.55]) { const a = 2.34, r = R + 0.24; m.box(Math.sin(a) * r - 0.14, y - 0.14, Math.cos(a) * r - 0.14, Math.sin(a) * r + 0.14, y + 0.14, Math.cos(a) * r + 0.14, { ...DARK, id }); } }
  // проволоки крест-накрест, светильник, фитиль
  for (const a of [0.5, 0.5 + TAU / 4]) { const s = Math.sin(a) * (R - 0.3), c = Math.cos(a) * (R - 0.3); m.tube([[-s, 0.5, -c], [-s * 0.5, 0.12, -c * 0.5], [0, -0.1, 0], [s * 0.5, 0.12, c * 0.5], [s, 0.5, c]], iron, 4, { ...LINE, id: m.id() }); }
  m.lathe([[0, -1.7], [1.1, -1.45], [2, -0.5], [2.25, 0.45], [1.85, 0.45], [1.5, -0.2], [0, -0.5]], 12, { ...T(0.42), smooth: true, hatch: 'ring', id: m.id() });
  m.tube([[0, -0.4, 0], [0.1, 0.5, 0], [0, WICK[1], 0]], 0.26, 5, { ...DARK, cap: true, id: m.id() }); m.pop();
}
// верёвочки от горла к ободу: по одной на шов. Передние лопнули — падает передний край, следом рвутся задние; на ободе остаются хвостики
function strings(m, Q, q, G) {
  const t = Q.t, id = m.id(), r = thin(Q, q.p, 0.13);
  for (let g = 0; g < M.NG; g++) {
    const f = g / M.NG * TAU, back = Math.cos(f) < -0.2, a = on(q, Math.sin(f) * (M.RIM - 0.25), 1.2, Math.cos(f) * (M.RIM - 0.25)), i = ((M.NV - 1) * NU + g * M.GU) * 3;
    if (t < (back ? AT.DROP : AT.OFF)) { m.tube([a, [X[i], X[i + 1], X[i + 2]]], r, 3, { ...LINE, id }); continue; }
    const up = 1 - smooth((t - AT.HIT + 0.05) / 0.5), l = 1.3 + 1.5 * roll(g, 21), o = on(q, Math.sin(f) * (M.RIM + 0.35), 1.7, Math.cos(f) * (M.RIM + 0.35)), e = [o[0] + (roll(g, 23) - 0.5) * 0.9, Math.max(o[1] + mix(-l, l, up), G(o[0], o[2]) + 0.2), o[2] + 0.3 + (roll(g, 25) - 0.5) * 0.6]; m.tube([a, o, [(o[0] + e[0]) / 2 + 0.15, mix(o[1], e[1], 0.55), (o[2] + e[2]) / 2 + 0.2], e], r, 3, { ...LINE, id });
  }
}
function flame(m, Q, q) {
  const t = Q.t, k = 1 - part(t, AT.HIT - 0.03, AT.HIT + 0.09); if (k <= 0) return; const p = on(q, ...WICK), w = Q.tk * (Q.calm ? 0.3 : 1), big = Math.max(1, far(Q, p) / 230), h = (4.7 + 0.55 * Math.sin(w * 0.21) + 0.35 * Math.sin(w * 0.37)) * k * big, lean = smooth((t - AT.OFF) / 0.2) * 1.8, id = m.id(), L = [];
  for (const [u, r] of [[0, 0.36], [0.18, 1.02], [0.42, 0.9], [0.7, 0.44], [1, 0.02]]) { const x = p[0] + 0.42 * u * Math.sin(w * 0.16 - u * 3) * big, z = p[2] + (0.36 * u * Math.sin(w * 0.13 - u * 2.4 + 1) + lean * u * u) * big, y = p[1] - 0.2 + h * u; L.push(m.ring(7, y, r * big * k ** 0.5, r * big * k ** 0.5, 0.3).map(c => [c[0] + x, c[1], c[2] + z])); }
  m.loft(L, { ...FIRE, id });
}
// дымок с фитиля — волосом, как его режут резцом: внизу сплошной, выше рвётся на чёрточки. Каждая частица помнит, откуда вышла (решето ещё катилось)
function smoke(m, Q, G) {
  const t0 = AT.HIT + 0.05, LAST = 9, AGE = 5; if (Q.t <= t0 || Q.t > t0 + LAST + AGE) return;
  const n = 30, wx = (Q.wx || 0) * (4 + 14 * (Q.wind || 0)), w = Q.tk / 60 * (Q.calm ? 0.4 : 1), L = [];
  for (let i = 0; i <= n; i++) { const old = i / n * AGE, born = Q.t - old; if (born < t0) break; const u = i / n, p = on(rim(born, G, Q.calm), ...WICK), h = 7.4 * old * (1 - 0.05 * old); L.push({ on: born < t0 + LAST, u, p: [p[0] + wx * old * 0.8 + (Math.sin(h * 0.3 - w * 1.5) * 1.1 + Math.sin(h * 0.14 - w * 0.8 + 1) * 1.9) * u ** 0.8, p[1] + h, p[2] - 0.7 * old + Math.sin(h * 0.25 - w * 1.2 + 2) * 1.7 * u ** 0.8] }); }
  const id = m.id(), o = { ...T(0.75, { emis: 0.25 }), id }, W = L.length ? thin(Q, L[0].p, 0.12) : 0, run = (a, b, r) => { const q = L.slice(a, b + 1); if (q.length > 1 && q.every(c => c.on)) m.tube(q.map(c => c.p), v => r * (1 - 0.7 * Math.abs(2 * v - 1) ** 3), 3, o); };
  const solid = Math.min(L.length - 1, 13); let a = L.findIndex(c => c.on); if (a < 0) return; if (a < solid) run(a, solid, W * 1.5);
  for (let i = Math.max(a, solid + 1); i < L.length - 1; i += 3) run(i, Math.min(L.length - 1, i + (i < 21 ? 2 : 1)), W * (1.5 + 0.8 * L[i].u));
}

// ── ЛИСТКИ ── афиша самого полёта. Набор — штрихами, справа налево, в рамке: читать нельзя. Вылетают из горла, пока оно падает, и из-под края, когда легло
export const LEAVES = 18;
const LW = 1.55, LH = 2.15;
function leafAt(i, t, G) {
  const ts = 13.1 + 1.75 * (i + roll(i, 1)) / LEAVES; if (t < ts) return null;
  const S = sagTo(1e3), k0 = (M.NV - 1) * NU + (i * 7) % NU, p = S.point(k0, ts), side = (i % 2 ? 1 : -1) * (0.32 + 1.75 * roll(i, 3)), r = 10.5 + 17 * Math.sqrt(roll(i, 5)), ex = Math.sin(side) * r, ez = Math.cos(side) * r * 0.86 - 1, len = cl(p[1] / 15 + 0.7 + 0.5 * roll(i, 7), 1.15, 17.5 - ts), k = cl((t - ts) / len), out = 1 - (1 - k) ** 1.7, live = 1 - smooth((k - 0.86) / 0.14), wf = 5.2 + 1.6 * roll(i, 9), ph = (t - ts) * wf + roll(i, 11) * TAU, dir = roll(i, 13) * TAU, sway = 2.6 * live * Math.sin(ph) * smooth(k * 5);
  const x = mix(p[0], ex, out) + Math.sin(dir) * sway, z = mix(p[2], ez, out) + Math.cos(dir) * sway, g = G(x, z), y = mix(p[1], G(ex, ez), k ** 1.15) + (p[1] < 8 ? 4 * Math.sin(Math.PI * k) * (1 - k) : 0) + 0.7 * live * Math.cos(ph * 2) * smooth(k * 4);
  const turns = roll(i, 15) < 0.35 ? 2 : roll(i, 15) < 0.55 ? 1 : 0;                       // кто кувыркается; одни ложатся лицом, другие — изнанкой
  return { x, y: Math.max(y, g + 0.12), z, dir, tilt: 0.95 * live * Math.cos(ph), spin: turns * Math.PI * (1 - (1 - k) ** 1.4), yaw: roll(i, 17) * TAU + 1.2 * live * Math.sin(ph * 0.31 + i), live, i, k };
}
// земля под листом: наклон — по четырём сторонам, высота — чтобы ни один бугорок не прошёл сквозь
function lie(G, x, z, e = 1.7) { const a = G(x + e, z), b = G(x - e, z), c = G(x, z + e), d = G(x, z - e), gx = (a - b) / (2 * e), gz = (c - d) / (2 * e), g = G(x, z); let up = 0; for (const [u, v] of [[e, e], [-e, e], [e, -e], [-e, -e], [e, 0], [-e, 0], [0, e], [0, -e]]) up = Math.max(up, G(x + u, z + v) - g - gx * u - gz * v); return { gx, gz, y: g + up }; }
function leaflet(m, Q, L, G) {
  const { x, z, live, i } = L, seen = 1 - smooth((Math.hypot(x - Q.ex, z - Q.ez) - 90) / 70), id = m.id(), rest = 1 - live, { gx, gz, y: soil } = live > 0 ? lie(G, x, z) : (Q.mem.lie ||= [])[i] ||= lie(G, x, z), y = Math.max(L.y, soil + 0.12), w = Q.tk / 60, puff = rest * Math.max(0, Math.sin(w * 1.7 + i * 1.9)) * Math.min(1, (Q.wind || 0) * 2.2) * (roll(i, 31) < 0.45 ? 0.8 : 0.12);
  m.push().move(x, y, z).rotZ(Math.atan(gx) * rest).rotX(-Math.atan(gz) * rest).rotY(L.dir).rotX(L.tilt).rotY(L.yaw - L.dir).rotZ(L.spin);
  const c1 = 0.42 * live * Math.sin(w * 6 + i) + rest * 0.16 * (roll(i, 33) - 0.3), c2 = 0.3 * live * Math.cos(w * 5 + i * 2), back = Math.cos(L.spin) < 0 ? -1 : 1, S = (u, v, n = 0) => [u, back * (c1 * (v / LH) ** 2 * 1.4 + c2 * (u / LW) ** 2 + puff * smooth((u / LW + v / LH - 0.5) / 1.5)) + n, v], V = [-LH, -LH * 0.45, LH * 0.1, LH * 0.6, LH];
  for (let a = 0; a < 4; a++) for (const [u0, u1] of [[-LW, 0], [0, LW]]) m.quad(S(u0, V[a + 1]), S(u1, V[a + 1]), S(u1, V[a]), S(u0, V[a]), { ...SHEET, id });
  if (seen > 0) {                                                                             // издали набор сходит на нет, а не пропадает разом
    const ink = { ...DARK, id }, bar = (u0, u1, a0, a1) => { const c = (a0 + a1) / 2, h = (a1 - a0) / 2 * seen, v0 = c - h, v1 = c + h; m.quad(S(u0, v1, 0.05), S(u1, v1, 0.05), S(u1, v0, 0.05), S(u0, v0, 0.05), ink); }, l = 0.022 * seen;                                    // рамка — две тонкие линейки, как у парижских афиш: одна толстая читалась траурной
    for (const [e, q] of [[0.2, 1], [0.2, -1], [0.36, 1], [0.36, -1]]) { const a = LW - e, b = LH - e; m.quad(S(-a, q * b + l, 0.05), S(a, q * b + l, 0.05), S(a, q * b - l, 0.05), S(-a, q * b - l, 0.05), ink); for (const [v0, v1] of [[-b, 0], [0, b]]) m.quad(S(q * a - l, v1, 0.05), S(q * a + l, v1, 0.05), S(q * a + l, v0, 0.05), S(q * a - l, v0, 0.05), ink); }
    bar(-0.75, 0.8, -1.62, -1.36);                                                          // заголовок; дальше строки: правый край ровный, левый — как вышло
    for (let n = 0; n < 8; n++) { const v = -1.02 + n * 0.36, end = n === 7 ? 0.35 : -1.12 + 0.35 * roll(i, 41 + n), cut = mix(1.12, end, 0.3 + 0.4 * roll(n, 47)); bar(cut + 0.12, 1.14, v, v + 0.13); if (n < 7) bar(end, cut, v, v + 0.13); }
  }
  m.pop();
}

// ── ПИСЬМО ── лист, сложенный сам в себя, под красным сургучом; к ободу привязан лентой. Прочитано — сургуч сломан, клапан отогнут
function letter(m, Q, q, G) {
  const t = Q.t, a = on(q, Math.sin(TIED) * M.RIM, -0.9, Math.cos(TIED) * M.RIM), k = smooth((t - AT.LEAN + 0.75) / 1.05), w = Q.tk / 60, sw = (1 - k) * (Q.calm ? 0.3 : 1), h = 3.3, g = G(0, 0), P = [mix(a[0] + 0.6 * sw * Math.sin(w * 2.3), 0, k), Math.max(mix(a[1] - h, g + 0.3, k), G(a[0], a[2]) + 0.35), mix(a[2] + 0.5 * sw * Math.sin(w * 1.9 + 1), 0.5, k)];
  const gx = (G(2, 0) - G(-2, 0)) / 4, gz = (G(0, 2) - G(0, -2)) / 4, id = m.id(), o = { ...LINE, id }, open = Q.read >= 0 ? smooth(Q.read / 0.5) : 0, A = 1.9, B = 1.3, H = 0.2, ribbon = { ...LINE, id: m.id() };
  m.push().move(...P).rotY(mix(0.4 + 0.5 * Math.sin(w * 0.7) * sw, -0.28, k)).rotZ(Math.atan(gx) * k).rotX(mix(1.45, -Math.atan(gz), k));
  m.box(-A, -H, -B, A, H, B, o);
  // клапаны: левый подвёрнут под правый; край не по линейке
  const flap = m.id(); m.push().move(-A, H + 0.02, 0).rotZ(open * 2.1); m.poly([[0, 0, B], [2.35, 0.04, B - 0.03], [2.2, 0.04, -B + 0.05], [0, 0, -B]], { ...LINE, id: flap }); if (open > 0.02) for (let n = 0; n < 5; n++) m.quad([0.4, -0.05, 0.9 - n * 0.42], [0.4, -0.05, 0.78 - n * 0.42], [2, -0.05, 0.78 - n * 0.42], [2, -0.05, 0.9 - n * 0.42], { ...DARK, id: flap });
  const wax = (x, z, r, f0, f1, y) => { const n = 9, ring = Array.from({ length: n + 1 }, (_, i) => { const f = mix(f0, f1, i / n), rr = r * (0.88 + 0.2 * roll(i % n, 51)); return [x + Math.sin(f) * rr, y, z + Math.cos(f) * rr]; }), s = m.id(); m.poly(ring, { ...SEAL, id: s }); const inn = m.id(); m.poly(ring.map(p => [mix(x, p[0], 0.55), y + 0.03, mix(z, p[2], 0.55)]), { ...SEAL, id: inn }); };
  if (open > 0.02) wax(2.28, 0, 0.62, Math.PI, TAU, 0.08); else wax(2.28, 0, 0.62, 0, TAU, 0.08); m.pop();
  if (open > 0.02) wax(-A + 2.28, 0, 0.62, 0, Math.PI, H + 0.06);
  // лента: опоясывает и завязана бантом
  const band = (x, y0) => { m.quad([x - 0.2, y0, B + 0.03], [x + 0.2, y0, B + 0.03], [x + 0.2, y0, -B - 0.03], [x - 0.2, y0, -B - 0.03], ribbon); };
  if (!open) band(-1.05, H + 0.1); m.quad([-1.25, -H, B + 0.03], [-0.85, -H, B + 0.03], [-0.85, H + 0.1, B + 0.03], [-1.25, H + 0.1, B + 0.03], ribbon);
  if (!open) for (const s of [-1, 1]) { m.leaf([[-1.05, H + 0.14, -0.2], [-1.05 + s * 0.55, H + 0.55, -0.35], [-1.05 + s * 1.05, H + 0.2, -0.5]], 0.3, [0, 0.2, 1], [0, 1, 0], { ...ribbon, fine: 2, fold: 0.1 }); m.leaf([[-1.05, H + 0.14, -0.2], [-1.05 + s * 0.35, H + 0.16, 0.35], [-1.05 + s * 0.5, H + 0.12, 0.85]], u => 0.17, [1, 0, 0], [0, 1, 0], { ...ribbon, thin: true, fold: 0 }); }
  m.pop();
  // от банта к ободу
  const e = [P[0] - 1.05 * Math.cos(0.28) * k, P[1] + mix(1.3, 0.35, k), P[2] - mix(0, 1.1, k)], md = [(a[0] + e[0]) / 2 + 0.3, Math.max(G(e[0], e[2]) + 0.12, (a[1] + e[1]) / 2 - 0.9 * k), (a[2] + e[2]) / 2 + 0.3 * k]; m.leaf([a, md, e], () => Math.max(0.2, far(Q, a) * 0.0009), [0.9, 0.1, 0.3], [0, 0.3, 1], { ...(t < AT.HIT ? LINE : DARK), id: ribbon.id, fine: 3, thin: true, fold: 0 });
}

export const _balloon = { paint: (m, Q) => cloth(m, Q), skin, prof, rowS, NU, N, ALL, LM, YC, ROPES, RP, JR, X, NN, envelope, sagTo, make, rim, on, leafAt };
export const K = {
  warm: () => { SAG ||= make(); }, lands: AT.LIE, slope: 0.2, body: [[-8, -21, 23], [2, 4, 9]], see: [[-8, -21, 27], [4, 6, 32]], air: { from: 850, h: 26, up: 0.1, w: 45 }, sift: Q => cl(Q.t / AT.SEE),
  build(m, Q) {
    const G = Q.ground; envelope(Q, G); cloth(m, Q); ropes(m, Q, G); const q = rim(Q.t, G, Q.calm); sieve(m, Q, q); strings(m, Q, q, G); flame(m, Q, q); smoke(m, Q, G); letter(m, Q, q, G);
    if (Q.t > 13) for (let i = 0; i < LEAVES; i++) { const L = leafAt(i, Q.t, G); if (L) leaflet(m, Q, L, G); }
  },
  take: Q => [0, Q.ground(0, 0) + 0.8, 0.4],
  // огонёк: светит в горло и на решето, пока не ударился
  lamps(Q) { const k = 1 - part(Q.t, AT.HIT - 0.03, AT.HIT + 0.09); if (k <= 0) return []; const [x, y, z] = on(rim(Q.t, Q.ground, Q.calm), ...WICK); return [{ x, y: y + 1.5, z, r: 118, k: 1.15 * k, warm: true, flicker: 0.1 }]; },
  cues: [[AT.OFF + 0.3, 'sag'], [AT.HIT, 'bump']], onRead: 'sheet',
  loops: [{ name: 'burner', every: Q => (Q.t > 0.8 && Q.t < AT.HIT ? 1.6 : 0) }, { name: 'silk', every: Q => (Q.t < AT.OFF ? 2 : Q.t < AT.LIE - 0.4 ? 0.8 : 0), more: Q => ({ v: Q.t < AT.OFF ? 0.3 : 1 - 0.7 * part(Q.t, 15.5, AT.LIE) }) }],
  voice: Q => (Q.t < AT.HIT ? rim(Q.t, Q.ground, Q.calm).p : [0, 6, -12]),
  feet: [[-8, -25, 13], [-22, -25, 9.5], [6, -22, 9.5], [1.3, -9, 5.5]],
  still: Q => Q.t > AT.HIT + 15 && !(Q.read >= 0 && Q.read < 0.8),                        // дым кончился: ткань дышит медленно, восьми раз в секунду ей хватает
  bye() { SAG = null; },
};
