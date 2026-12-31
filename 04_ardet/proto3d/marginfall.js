// ═══════════════════════════════════════
// НА ПОЛЯХ — ПАДЕНИЕ, ЖУРНАЛ, ПАМЯТЬ (weave/MARGIN_ROT_2026-12-31.md §2, шаги 9–10; §4.4). То, что странник принял за мир, — рисунок в углу страницы журнала, который лежит у его же
// кровати. Канон про журнал — два слова: «Журнал на табурете. Пуст.» (src/world/house.js h_journal), и это остаётся правдой: страницы пусты, исчирканы одни поля.
//   ОТЪЕЗД. Последний кадр замирает и оказывается рисунком; глаз уходит от него — страница, корешок, стопка, табурет, комната — и останавливается там, где странник очнётся через две секунды: на краю
//   своей кровати (wakehouse.js HS.SEAT, main.js EYE_SIT). Комната — та же самая, её собирает тот же сборщик (wakehouse.js buildWakeHouse), а сгорел дом — та, что в развалинах (ruin_home.js): туда он и
//   упадёт. Печатает её здесь свой маленький рисовальщик граней:
//   холст слов — плоский, а отъезд должен быть настоящим. Точка холста — точка кадра, тон кладётся тем же зерном, что в игре (noise.js), гладкого и полупрозрачного нет.
//   Фигурка на рисунке — он сам, со спины: глаз вышел и из него. Она оборачивается и поднимает голову; под капюшоном — два уголька (канон странника: src/sprites/wardrobe.js). Дальше журнал листает себя
//   назад, на страницах та же фигурка бежит обратно, и обложка падает. Последней гаснет закладка — «единственный красный в доме»; той же краской встанет подпись.
//   ПАМЯТЬ. loadRuns, saveRun — двенадцать последних записей хода (margin.js marginEnd). Лист в руках — marginflip.js.
// ═══════════════════════════════════════
import { HS, ROOM_MOON as MOON, buildWakeHouse, moonPanes } from './wakehouse.js';
import { buildRuinHouse } from './ruin_home.js';
import { Mesh, C } from './mesh.js';
import { blueNoise } from './noise.js';
import { manStand, soften } from './marginman.js';
import { storyOf, strokesOf } from './marginflip.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); }, span = (t, a, b) => cl((t - a) / (b - a));
const roll = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ── сроки падения, секунды ── всё движение — одно; под подпись (rot.js FALL.WORDS — 2,75) кадр уже ночь
export const PULL = {
  // путь глаза: [секунда, доля]. Рванулось — рисунок ещё велик, глаз почти висит: он оборачивается; дальше — прочь, до края кровати, всё медленнее. Доля — в логарифме расстояния: уменьшается ровно
  WAY: [[0.1, 0], [0.2, 0.15], [0.32, 0.24], [0.5, 0.288], [0.75, 0.322], [1.0, 0.364], [1.25, 0.476], [1.55, 0.69], [1.9, 0.905], [2.25, 1]],
  MAN: [0.02, 0.44], TURN: [0.5, 0.76], HEAD: [0.76, 0.92],  // глаз выходит из фигурки; она оборачивается; подняла голову
  LEAVES: [1.16, 2.12], COVER: [1.98, 2.34], DARK: [2.44, 2.67], LEN: 2.7,
  CUES: [['riffle', 1.2], ['shut', 2.34]],                 // что в это время слышно (marginsound.js); листам — RUSTLE секунд
  RUSTLE: 0.86,
  GAZE: 1.0,                                               // он смотрит: дали падению больше времени — всё лишнее достаётся этой секунде
};
// часы отъезда: len — сколько секунд он идёт в самой игре (не короче LEN). Лишнее не растягивает всё поровну, а почти останавливает глаз, пока фигурка смотрит
const HANG = 0.15;
export const pullClock = (t, len = PULL.LEN) => { const lag = Math.max(0, len - PULL.LEN) / (1 - HANG), a = PULL.GAZE; return t < a ? t : t < a + lag ? a + (t - a) * HANG : t - lag * (1 - HANG); }, cuesOf = (len = PULL.LEN) => { const lag = Math.max(0, len - PULL.LEN) / (1 - HANG), a = PULL.GAZE; return PULL.CUES.map(([k, q]) => [k, q < a ? q : q < a + lag * HANG ? a + (q - a) / HANG : q + lag * (1 - HANG)]); };
const TAN = Math.tan(29 * Math.PI / 180);                  // поле зрения игры — 58° по высоте (main.js FOV_Y)
// журнал на табурете: корешок, верх листа, низ обложки; лист, толщина блока и крышки. Закрытый — ровно тот, что стоит дома (wakehouse.js stool)
export const BOOK = { x: HS.STOOL.x - 1.12, z: HS.STOOL.z - 0.92, y: HS.FL + 3.3, W: 2.15, H: 1.74, T: 0.34, B: 0.08, EDGE: 0.03, FIELD: 0.42, PAD: 0.08 };
const EYE_END = [HS.SEAT.x, HS.FL + 8.5, HS.SEAT.z];                   // глаз сидящего: 17 единиц мира — 8,5 точек дома

// ── краски ── ABGR: так лежат точки картинки
const abgr = (r, g, b) => (0xFF000000 | b << 16 | g << 8 | r) >>> 0;
const NIGHT = abgr(13, 11, 10), BONE = abgr(217, 207, 184), PAPER = [232, 220, 195], LEAD = abgr(58, 48, 38), BLUE = abgr(104, 156, 190), CINN = abgr(194, 59, 43), CANDLE = abgr(226, 138, 58);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let NOISE = null; const noise = () => (NOISE ||= blueNoise(64));
const GRAIN = Float32Array.from({ length: 64 }, (_, j) => roll(j, 3));

// ═══ РИСОВАЛЬЩИК ГРАНЕЙ ═══ треугольники в осях камеры ([x, y, z — вдаль, u, v, тон]); у точки — глубина, номер грани и тон: по ним потом контур. Место на листе считается через шестнадцать
// точек, между ними — ровно: кадр телефона — четверть миллиона точек, и на всё у него тридцатая доля секунды
const BLOCK = 16;
export function makeRaster(w, h, N) {
  const n = w * h, R = { w, h, F: h / 2 / TAN, px: new Uint32Array(n), z: new Float32Array(n), id: new Uint8Array(n), tn: new Uint8Array(n), N, shot: null, leaf: null, paper: null, clip: null, only: 0 };
  const NEAR = 0.04, V = [new Float64Array(6), new Float64Array(6), new Float64Array(6), new Float64Array(6)], G = new Float64Array(12);
  // откуда берёт краску точка мелкого рисунка: сдвиги по тому же зерну, трое на точку
  const SHIFT = new Float32Array(4096 * 6); for (let i = 0; i < 4096; i++) for (let k = 0; k < 3; k++) { SHIFT[i * 6 + k * 2] = (N[(i + k * 1493 + k * 23) & 4095] + 0.5) / 256 - 0.5; SHIFT[i * 6 + k * 2 + 1] = (N[(i + k * 2741 + 1216 + k * 41 + 17) & 4095] + 0.5) / 256 - 0.5; }
  R.clear = () => { R.px.fill(NIGHT); R.z.fill(0); R.id.fill(0); R.tn.fill(0); };
  // o: { id, light, dark, kind: 0 тон — растром; 1 лист — клетка, поля, рисунок; 2 обрез — листы кромками; 3 дерево — белым штрихом; emis — светит: контура не даёт; face — изнанкой не печатать }
  R.tri = (a, b, c, o) => {
    const near = (a[2] < NEAR) + (b[2] < NEAR) + (c[2] < NEAR); if (near === 3) return; if (!near) { one(a, b, c, o); return; }
    const P = [a, b, c]; let m = 0; for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3], ip = p[2] >= NEAR, iq = q[2] >= NEAR; if (ip) V[m++].set(p); if (ip !== iq) { const k = (NEAR - p[2]) / (q[2] - p[2]); for (let j = 0; j < 6; j++) V[m][j] = p[j] + (q[j] - p[j]) * k; m++; } }
    if (m > 2) one(V[0], V[1], V[2], o); if (m > 3) one(V[0], V[2], V[3], o);
  };
  R.quad = (a, b, c, d, o) => { R.tri(a, b, c, o); R.tri(a, c, d, o); };
  function one(a, b, c, o) {
    const F = R.F, cx = w / 2, cy = h / 2, ia = 1 / a[2], ib = 1 / b[2], ic = 1 / c[2], ax = cx + a[0] * F * ia, ay = cy - a[1] * F * ia, bx = cx + b[0] * F * ib, by = cy - b[1] * F * ib, qx = cx + c[0] * F * ic, qy = cy - c[1] * F * ic;
    const D = (bx - ax) * (qy - ay) - (qx - ax) * (by - ay); if (!(D > 1e-9 || D < -1e-9) || (o.face && D > 0)) return;
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, qy) - 0.5)), y1 = Math.min(h, Math.ceil(Math.max(ay, by, qy) - 0.5)); if (y1 <= y0 || Math.max(ax, bx, qx) < 0 || Math.min(ax, bx, qx) > w) return;
    const kind = o.kind || 0, lin = (k, p, q, r) => { const gx = G[k] = ((q - p) * (qy - ay) - (r - p) * (by - ay)) / D, gy = G[k + 1] = ((r - p) * (bx - ax) - (q - p) * (qx - ax)) / D; G[k + 2] = p - gx * ax - gy * ay; };
    lin(0, ia, ib, ic); lin(3, a[5], b[5], c[5]); if (kind) { lin(6, a[3] * ia, b[3] * ib, c[3] * ic); lin(9, a[4] * ia, b[4] * ib, c[4] * ic); }
    const { px, z, id, tn } = R, ID = o.id, light = o.light, dark = o.dark ?? NIGHT, bias = o.bias || 1, dz = G[0], dt = G[3], mark = !o.emis;
    for (let y = y0; y < y1; y++) {
      const Y = y + 0.5; let x0 = 1e9, x1 = -1e9;
      if ((ay <= Y) !== (by <= Y)) { const x = ax + (bx - ax) * (Y - ay) / (by - ay); if (x < x0) x0 = x; if (x > x1) x1 = x; }
      if ((by <= Y) !== (qy <= Y)) { const x = bx + (qx - bx) * (Y - by) / (qy - by); if (x < x0) x0 = x; if (x > x1) x1 = x; }
      if ((qy <= Y) !== (ay <= Y)) { const x = qx + (ax - qx) * (Y - qy) / (ay - qy); if (x < x0) x0 = x; if (x > x1) x1 = x; }
      const from = x0 <= 0 ? 0 : Math.ceil(x0 - 0.5), to = x1 >= w ? w : Math.ceil(x1 - 0.5); if (to <= from) continue;
      const row = (y & 63) << 6; let i = y * w + from, iz = dz * (from + 0.5) + G[1] * Y + G[2], t = dt * (from + 0.5) + G[4] * Y + G[5];
      if (kind) { span16(kind, i, from, to, row, iz, t, G[6] * (from + 0.5) + G[7] * Y + G[8], G[9] * (from + 0.5) + G[10] * Y + G[11], o, light, dark); continue; }
      for (let x = from; x < to; x++, i++, iz += dz, t += dt) if (iz * bias > z[i]) { z[i] = iz; if (mark) id[i] = ID; tn[i] = t < 0 ? 0 : t > 255 ? 255 : t; px[i] = t > N[row | (x & 63)] ? light : dark; }
    }
  }
  // строка грани с рисунком на ней. Лист: бумага, голубая клетка (мельчает — точек в линии меньше: лист не синеет, а под конец тает), красная черта полей, в углу — рисунок. Клетка листа продолжает клетку неба: небо там и было листом (marginprint.js: стоит вместе с кадром)
  function span16(kind, i, x, to, row, iz, t, uz, vz, o, light, dark) {
    const { px, z, id, tn, F, paper } = R, ID = o.id, L = R.leaf, S = L && L.pic, sh = S ? S.data : null, dz = G[0], dt = G[3], du = G[6], dv = G[9], C2 = L ? L.cell : 1, bar = L && L.bar;
    let zA = 1 / iz, uA = uz * zA, vA = vz * zA;
    while (x < to) {
      const m = Math.min(BLOCK, to - x), zB = 1 / (iz + dz * m), uB = (uz + du * m) * zB, vB = (vz + dv * m) * zB, su = (uB - uA) / m, sv = (vB - vA) / m, f = (zA + zB) * 0.5 / F, end = x + m;
      let u = uA, v = vA;
      if (kind === 1) {
        const um = (uA + uB) * 0.5, vm = (vA + vB) * 0.5, zm = (zA + zB) * 0.5, eu = Math.abs(su) + Math.abs((G[7] - um * G[1]) * zm), ev = Math.abs(sv) + Math.abs((G[10] - vm * G[1]) * zm), rule = Math.max(0.55 * eu, 0.0045);
        const a = eu / C2, b = ev / C2, am = a > b ? a : b, k = 256 * Math.min(1, 0.05 / am) * Math.min(1, 1.6 - 5 * am), ha = 0.52 * a, hb = 0.52 * b, inv = 1 / C2, sgu = su * inv, sgv = sv * inv; let gu = (u - L.gu) * inv, gv = (v - L.gv) * inv;
        const kx = S ? S.w / S.du : 0, ky = S ? S.h / S.dv : 0, s = f * kx, sky = f * ky, inside = S && uA > S.u - 1 && vA > S.v - 1;
        for (; x < end; x++, i++, iz += dz, t += dt, u += su, v += sv, gu += sgu, gv += sgv) {
          if (iz <= z[i]) continue; z[i] = iz; id[i] = ID; const c0 = row | (x & 63), th = N[c0], t1 = bar && Math.abs(u - bar[0] - bar[1] * v) < bar[2] ? t * bar[3] : t; tn[i] = t1 > 255 ? 255 : t1;
          if (t1 < th) { px[i] = NIGHT; continue; }
          if (inside && u >= S.u && v >= S.v && u < S.u + S.du && v < S.v + S.dv) {
            const sx = (u - S.u) * kx, sy = (v - S.v) * ky; if (s < 1.12) { px[i] = sh[(sy | 0) * S.w + (sx | 0)]; continue; }
            // рисунок мельче кадра: точка берёт краску с одного из мест, что под ней, — и тёмное важнее: линия карандаша не должна пропасть
            let best = 0, low = 1e9; for (let q = c0 * 6, e = q + 6; q < e; q += 2) { let X = sx + SHIFT[q] * s | 0, Y = sy + SHIFT[q + 1] * sky | 0; X = X < 0 ? 0 : X >= S.w ? S.w - 1 : X; Y = Y < 0 ? 0 : Y >= S.h ? S.h - 1 : Y; const c = sh[Y * S.w + X], l = (c & 255) * 3 + (c >> 8 & 255) * 6 + (c >> 16 & 255); if (l < low) { low = l; best = c; } }
            px[i] = best; continue;
          }
          if (th < 205 && Math.abs(u - L.field) < rule) { px[i] = CINN; continue; }
          if (th < k) { const p = gu - Math.floor(gu), q = gv - Math.floor(gv); if (p < ha || p > 1 - ha || q < hb || q > 1 - hb) { px[i] = paper.rule; continue; } }
          px[i] = paper[N[((row + 1088) & 4032) | ((x + 17) & 63)] >> 5];
        }
      } else if (kind === 2) {
        const most = 255 * Math.min(0.9, 73.6 * f); for (; x < end; x++, i++, iz += dz, t += dt, v += sv) if (iz > z[i]) { z[i] = iz; id[i] = ID; tn[i] = t; const th = N[row | (x & 63)], q = v * 46; px[i] = (q - Math.floor(q) < 0.34 && th > most) || t < th ? dark : light; }
      } else {
        const wide = 15 * f, w2 = (u, v) => v * 15 + 0.42 * Math.sin(u * 2.3 + v * 1.1) + 0.12 * Math.sin(u * 7.1 + v * 9), qA = w2(uA, vA), sq = (w2(uB, vB) - qA) / m, much = Math.min(1, 0.3 / wide + 0.25); let q = qA;
        for (; x < end; x++, i++, iz += dz, t += dt, u += su, q += sq) if (iz > z[i]) { z[i] = iz; id[i] = ID; tn[i] = 40; const j = Math.floor(q), g = GRAIN[j & 63], d = Math.abs(q - j - 0.5); px[i] = d < Math.max(0.055 + 0.075 * g, wide * 0.5) && N[row | (x & 63)] < t * much && Math.sin(u * (3 + 4 * g) + (j & 63) * 5.3) > -0.72 + 0.5 * g ? light : dark; }
      }
      uz += du * m; vz += dv * m; zA = zB; uA = uB; vA = vB;
    }
  }
  // линия поверх грани: точки — в осях камеры; w1 — толщина в точках кадра; закрыта тем, что ближе; only — ложится лишь на грань с этим номером: рисунок страницы не просвечивает сквозь лист, что на неё опустился. drop — какая доля точек пропущена: грифель ложится на зубцы бумаги
  R.line = (P, wide, color, drop = 0) => { if (color === -1) color = R.paper[4]; for (let k = 0; k + 1 < P.length; k++) seg(P[k], P[k + 1], wide, color, drop); };
  function seg(a, b, wide, color, drop) {
    if (a[2] < NEAR || b[2] < NEAR) return; const F = R.F, x0 = w / 2 + a[0] * F / a[2], y0 = h / 2 - a[1] * F / a[2], x1 = w / 2 + b[0] * F / b[2], y1 = h / 2 - b[1] * F / b[2], l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l * (wide > 1.6 ? 1.4 : 1))), r = wide / 2, big = wide > 1.6; if (Math.max(x0, x1) < -wide || Math.max(y0, y1) < -wide || Math.min(x0, x1) > w + wide || Math.min(y0, y1) > h + wide || n > 6000) return;
    for (let k = 0; k <= n; k++) { const q = k / n, X = x0 + (x1 - x0) * q, Y = y0 + (y1 - y0) * q, iz = 1 / a[2] + (1 / b[2] - 1 / a[2]) * q; if (!big) { dot(Math.floor(X), Math.floor(Y), iz, color, drop); continue; } for (let v = Math.ceil(Y - r - 0.5); v + 0.5 <= Y + r; v++) { const e = Math.sqrt(Math.max(0, r * r - (v + 0.5 - Y) ** 2)); for (let u = Math.ceil(X - e - 0.5); u + 0.5 <= X + e; u++) dot(u, v, iz, color, drop); } }
  }
  const dot = (x, y, iz, color, drop) => { if (x < 0 || y < 0 || x >= w || y >= h || (R.clip && (x < R.clip[0] || y < R.clip[1] || x >= R.clip[2] || y >= R.clip[3]))) return; const i = y * w + x; if (R.only ? R.id[i] !== R.only : iz * 1.012 < R.z[i]) return; if (drop && N[((y & 63) << 6) | (x & 63)] < drop * 256) return; R.px[i] = color; };
  R.dot = (p, r, color) => { if (p[2] < NEAR) return; const X = w / 2 + p[0] * R.F / p[2], Y = h / 2 - p[1] * R.F / p[2], q = r; if (r < 1.5) { const n = r < 0.6 ? 1 : 2, x0 = Math.round(X - n / 2), y0 = Math.round(Y - n / 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) dot(x0 + x, y0 + y, 1 / p[2], color, 0); return; } for (let y = Math.floor(Y - q); y <= Y + q; y++) for (let x = Math.floor(X - q); x <= X + q; x++) if ((x + 0.5 - X) ** 2 + (y + 0.5 - Y) ** 2 <= q * q) dot(x, y, 1 / p[2], color, 0); };
  // заливка плоской фигуры на листе: P — точки кадра [x, y], iz — её глубина
  R.area = (P, iz, color, keep = 1) => { let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(h, Math.ceil(y1 - 0.5)); for (let y = y0; y < y1; y++) { const X = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], Y = y + 0.5; if ((a[1] <= Y) !== (b[1] <= Y)) X.push(a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1])); } X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.ceil(X[k] - 0.5)), e = Math.min(w, Math.ceil(X[k + 1] - 0.5)); x < e; x++) if (keep >= 1 || (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16 < keep) dot(x, y, iz, color === -1 ? R.paper[N[(((y + 17) & 63) << 6) | ((x + 17) & 63)] >> 5] : color, 0); } };
  // контур: где сошлись две грани — на тёмном костью, на светлом ночью; между светлым и тёмным линии не надо
  R.edges = () => { const { px, id, tn } = R; for (let y = 0; y < h - 1; y++) for (let x = 0, i = y * w; x < w - 1; x++, i++) { const a = id[i], r = id[i + 1], d = id[i + w]; if (a === r && a === d) continue; const j = a !== r ? i + 1 : i + w, m = tn[i], q = tn[j]; if (a && id[j] && Math.abs(m - q) < 140) px[i] = m < 64 && q < 64 ? BONE : a > 199 ? LEAD : NIGHT; } };
  return R;
}

// ── повороты ── оси камеры (вправо, вверх, назад) → четвёрка чисел и обратно: отъезд ведёт взгляд сверху к взгляду с кровати одной дугой
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function toQ(r, u, f) { const m = [r, u, f], T = r[0] + u[1] + f[2]; if (T > 0) { const s = Math.sqrt(T + 1) * 2; return [s / 4, (m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s]; } const i = r[0] > u[1] && r[0] > f[2] ? 0 : u[1] > f[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2, q = [0, 0, 0, 0]; q[0] = (m[k][j] - m[j][k]) / s; q[i + 1] = s / 4; q[j + 1] = (m[j][i] + m[i][j]) / s; q[k + 1] = (m[k][i] + m[i][k]) / s; return q; }
function fromQ([w, x, y, z]) { return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]; }
function slerp(a, b, k) { let d = a.reduce((s, v, i) => s + v * b[i], 0); const B = d < 0 ? b.map(v => -v) : b; d = Math.abs(d); if (d > 0.9995) return unit(a.map((v, i) => mix(v, B[i], k))); const o = Math.acos(d), s = Math.sin(o), p = Math.sin((1 - k) * o) / s, q = Math.sin(k * o) / s; return a.map((v, i) => v * p + B[i] * q); }

// ── рисунок в углу листа ── a — ширина кадра к высоте; доли листа. Клетка неба в печати (marginprint.js) — двадцать шестая доля высоты кадра, ровно в целое число точек, считая от нижнего левого угла
export const SKY_CELLS = 26, cellOf = h => Math.floor(h / SKY_CELLS + 0.5) / h;
export function picAt(a) { const d = Math.hypot(a, 1), du = a / d, dv = 1 / d; return { u: BOOK.W - BOOK.PAD - du, v: BOOK.H - BOOK.PAD - dv, du, dv }; }
const DOWN = [[1, 0, 0], [0, 0, -1], [0, 1, 0]], TARGET = [BOOK.x + 0.15, BOOK.y + 0.3, BOOK.z + BOOK.H * 0.52];
const SEATED = (() => { const f = unit(TARGET.map((v, i) => v - EYE_END[i])), r = unit(cross(f, [0, 1, 0])), u = cross(r, f); return { q: toQ(r, u, f.map(v => -v)), d: Math.hypot(...TARGET.map((v, i) => v - EYE_END[i])) }; })();
// доля пути в секунду t — гладко через вехи и без возвратов (Фритш — Карлсон)
const slopes = P => { const n = P.length, d = P.slice(1).map((q, i) => (q[1] - P[i][1]) / (q[0] - P[i][0])), m = P.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? 0 : (d[i - 1] + d[i]) / 2)); d.forEach((v, i) => { const a = m[i] / v, b = m[i + 1] / v, k = Math.hypot(a, b); if (k > 3) { m[i] = 3 * a / k * v; m[i + 1] = 3 * b / k * v; } }); return m; }, SLOPE = slopes(PULL.WAY);
export function pullEase(t) { const P = PULL.WAY, n = P.length; if (t <= P[0][0]) return 0; if (t >= P[n - 1][0]) return 1; let i = 0; while (t > P[i + 1][0]) i++; const [a, p] = P[i], [b, q] = P[i + 1], h = b - a, k = (t - a) / h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * h * SLOPE[i] + (3 * k2 - 2 * k3) * q + (k3 - k2) * h * SLOPE[i + 1]; }
export function camAt(e, pic, top) {
  const at = [BOOK.x + pic.u + pic.du / 2, top, BOOK.z + pic.v + pic.dv / 2], d0 = pic.dv / 2 / TAN, d = d0 * (SEATED.d / d0) ** e, k = ((d - d0) / (SEATED.d - d0)) ** 0.8,
    // на узком кадре рисунок не должен уйти за край, пока на него смотрят: глаз сдвигается к корешку не дальше, чем позволяет ширина
    room = Math.max(0.001, d * TAN * (pic.du / pic.dv) - pic.du / 2 - 0.04) / Math.abs(TARGET[0] - at[0]), kx = k / (1 + (k / room) ** 5) ** 0.2, T = at.map((v, i) => mix(v, TARGET[i], i ? k : kx)), [r, u, back] = fromQ(slerp(toQ(...DOWN), SEATED.q, smooth((e - 0.3) / 0.7))), f = back.map(v => -v);
  return { r, u, f, E: T.map((v, i) => v - f[i] * d), d };
}

// ═══ КОМНАТА И ЖУРНАЛ ═══ комната собирается один раз: треугольники [9 чисел места, три тона, номер, краска]
const ROOMS = [null, null];
function room(gone = false) {
  const kind = gone ? 1 : 0; if (ROOMS[kind]) return ROOMS[kind]; const m = new Mesh(), out = []; (gone ? buildRuinHouse : buildWakeHouse)(m, () => 0, { live: true, journal: false }); journalAfter(m, 1);
  // целый дом освещён окном: оно светит от себя, и стена, в которой оно прорезано, — чёрная; в развалинах крыши нет — луна кладёт свет сверху, ровно
  const win = [(HS.WIN_N[0] + HS.WIN_N[1]) / 2, 10.5, -HS.D + 1], lit = (p, n) => { if (gone) return 0.06 + 0.165 * Math.max(0, dot3(n, MOON)); const d = win.map((v, i) => v - p[i]), l = Math.hypot(...d) || 1; return 0.045 + 1.9 * Math.max(0, dot3(n, d) / l) * Math.max(0, -d[2] / l) / (1 + (l / 9.5) ** 2); }, curve = l => smooth((l - 0.1) / 0.75);
  for (let i = 0; i < m.i.length; i += 3) {
    const P = [0, 1, 2].map(k => { const j = m.i[i + k] * 3; return [m.p[j], m.p[j + 1], m.p[j + 2]]; }), j = m.i[i], tone = m.a[j * 4], code = m.a[j * 4 + 1], id = Math.round(m.a[j * 4 + 2] * 255), n = [m.n[j * 3], m.n[j * 3 + 1], m.n[j * 3 + 2]], c = [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3);
    if (c[1] > (gone ? 26 : 17.1) || c[1] < (gone ? -0.5 : 0.5) || Math.abs(c[0]) > (gone ? 30 : 17.05) || c[2] < -30.6 || c[2] > -8) continue; const paint = code > 0.7 ? CINN : code > 0.5 ? CANDLE : BONE, solid = code > 0.3 && code < 0.5 ? 255 : code > 0.1 && code < 0.3 ? 0 : -1;
    // длинная доска — кусками: свет окна ложится пятном, а не полосой
    const cut = (T, k) => { let far = 0, e = 0; for (let q = 0; q < 3; q++) { const a = T[q], b = T[(q + 1) % 3], l = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (l > far) { far = l; e = q; } } if (k && far > 16) { const a = T[e], b = T[(e + 1) % 3], q = T[(e + 2) % 3], h = a.map((v, i2) => (v + b[i2]) / 2); cut([a, h, q], k - 1); cut([h, b, q], k - 1); return; } out.push({ P: T, t: T.map(p => (code > 0.5 ? 255 : solid >= 0 ? solid * (solid ? 0.62 : 1) : 255 * curve(tone * lit(p, n) * 3.1))), id: 1 + id % 198, light: paint }); };
    cut(P, 6);
  }
  // крышка табурета: дерево белым штрихом по ночи — вдоль волокна
  { const { x, z } = HS.STOOL, y = HS.FL + 3.303, S = [[x - 1.5, y, z + 1.5], [x + 1.5, y, z + 1.5], [x + 1.5, y, z - 1.5], [x - 1.5, y, z - 1.5]]; for (const T of [[0, 1, 2], [0, 2, 3]]) out.push({ P: T.map(k => S[k]), t: [236, 236, 236], id: 194, light: BONE, wood: true }); }
  const n = out.length, P = new Float64Array(n * 9), t = new Float32Array(n * 3), id = new Uint8Array(n), ink = new Uint32Array(n), wood = new Uint8Array(n), face = new Float64Array(n * 4);
  out.forEach((q, i) => { q.P.forEach((v, k) => P.set(v, i * 9 + k * 3)); t.set(q.t, i * 3); id[i] = q.id; ink[i] = q.light; wood[i] = q.wood ? 1 : 0; const [a, b, c] = q.P, f = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])); face.set([...f, dot3(f, a)], i * 4); });
  // лунные стёкла: на полу, на кровати — и одно на самом журнале: ляжет на обложку, когда та закроется, — ровно там, где он увидит его, проснувшись
  const all = gone ? [] : moonPanes(MOON), top = q => q.every(p => Math.abs(p[1] - (HS.FL + 3.83)) < 0.02);
  return ROOMS[kind] = { n, P, t, id, ink, wood, face, panes: all.filter(q => !top(q)), lid: all.filter(top) };
}
// собрать загодя, пока мир и так занят: комната и зерно — пятая доля секунды на телефоне
export function warmPull(gone = false) { room(gone); noise(); }
// поверхность лежащей стопки: у корешка лист ныряет в разворот; u — от корешка, top — верх стопки
const GUT = BOOK.y + BOOK.B + 0.05, sag = (u, top) => top - Math.max(0, top - GUT) * Math.exp(-((u / 0.13) ** 2)), STRIPS = [0, 0.05, 0.11, 0.18, 0.28, 0.5, 1.1, 1.7, BOOK.W];
// тень переплёта окна на левой странице: где, наклон, полуширина, сколько света остаётся. Луна — там же, где стоит для всей комнаты (wakehouse.js ROOM_MOON)
const BAR = (() => { const k = MOON[0] / -MOON[2], x = v => (HS.WIN_N[0] + HS.WIN_N[1]) / 2 - k * (BOOK.z + v + HS.D) - BOOK.x + BOOK.W; return [x(0), (x(BOOK.H) - x(0)) / BOOK.H, 0.15, 0.4]; })();
// летящий лист: f — угол (π — лежит слева, 0 — справа); угол листа ведёт, поле у корешка догоняет. Лежит он по той стопке, с которой встал и на которую ляжет
const NU = 7, NV = 3;
function leafAt(f, topL, topR) {
  const G = [], side = (1 + Math.cos(f)) / 2; for (let j = 0; j <= NV; j++) {
    const v = j / NV * BOOK.H, ph = f + 0.42 * (0.5 - j / NV) * Math.sin(f), L = [[0, GUT + 0.008, v]]; let x = 0, y = 0;
    for (let i = 1; i <= NU; i++) { const s = (i - 0.5) / NU, a = ph - 0.95 * Math.sin(f) * (s ** 1.4 - 0.25); x += Math.cos(a) * BOOK.W / NU; y += Math.sin(a) * BOOK.W / NU; const u = Math.abs(x); L.push([x, mix(sag(u, topL), sag(u, topR), side) + 0.008 + Math.max(y, 0), v]); } G.push(L); } return G;
}
// точка листа (u, v) на летящем листе
const onLeaf = (G, u, v) => { const a = cl(u / BOOK.W * NU, 0, NU - 1e-6), b = cl(v / BOOK.H * NV, 0, NV - 1e-6), i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, M = k => mix(mix(G[j][i][k], G[j][i + 1][k], p), mix(G[j + 1][i][k], G[j + 1][i + 1][k], p), q); return [M(0), M(1), M(2)]; };

// звук отъезда: зовут каждый шаг падения. F — { t, log }, snd — marginsound.js, len — сколько идёт отъезд
export function pullSound(F, snd, len = PULL.LEN) { for (const [k, at] of cuesOf(len)) if (F.t >= at && !(F.cues ||= {})[k]) { F.cues[k] = true; if (k === 'shut') snd.shut(); else snd.riffle(leavesOf(F.log).length, false, PULL.RUSTLE); } }

// какие листы пробегут назад — последние из его же хода (marginflip.js storyOf): шёл — их тринадцать, через один; бежал — сколько уцелело
export function leavesOf(log) { const P = storyOf(cleanRun(log) || { n: 24, skip: '0'.repeat(24) }).filter(p => p.pose && p.pose !== 'over').reverse(), by = P.length > 24 ? 2 : 1; return P.filter((_, i) => i % by === 0).slice(0, 13); }

// ═══ КАДР ОТЪЕЗДА ═══ всё состояние — от часов t: стоп-кадр и плёнка сходятся
let KEPT = null; const CALM_AT = 0.57, CALM_OUT = 0.4;    // «меньше движения»: глаз сразу там, где видны и страница, и табурет, и рисунок; прежний кадр сперва гаснет — столько секунд
export function paintPull(R, t, { log = null, calm = false, horizon = 0.5, gone = false } = {}) {
  const pic = picAt(R.w / R.h), { W, H, T, B, EDGE } = BOOK, LV = KEPT && KEPT.leaves || leavesOf(log), LN = LV.length, LEAF_ID = 202;
  const tm = calm ? 0 : t, q0 = 0.6, L0 = PULL.LEAVES[0], L1 = PULL.LEAVES[1], fly = 0.4, leaves = [];
  for (let j = 0; j < LN; j++) { const s = L0 + (L1 - fly - L0) * (j / Math.max(1, LN - 1)) ** 0.8, k = span(tm, s, s + fly * (j ? 1 : 1.25)); leaves.push({ j, k, f: Math.PI * (1 - (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)) }); }
  const left = leaves.filter(q => q.k > 0).length / LN, down = leaves.filter(q => q.k >= 1).length, qL = q0 * (1 - left), topR = BOOK.y + B + T * (1 - q0 + q0 * down / LN), topL = BOOK.y + B + T * qL, top0 = BOOK.y + B + T * (1 - q0);
  const cv = span(tm, ...PULL.COVER), cover = Math.PI * (1 - cv * cv * (0.35 + 0.65 * cv)), e = calm ? CALM_AT : pullEase(t), cam = camAt(e, pic, top0), { r, u, f, E } = cam;
  const view = p => { const x = p[0] - E[0], y = p[1] - E[1], z = p[2] - E[2]; return [x * r[0] + y * r[1] + z * r[2], x * u[0] + y * u[1] + z * u[2], x * f[0] + y * f[1] + z * f[2], 0, 0, 255]; }, bk = (x, y, v, U = 0, V = 0, tone = 255) => { const p = view([BOOK.x + x, y, BOOK.z + v]); p[3] = U; p[4] = V; p[5] = tone; return p; };
  R.clear(); const S = R.shot; if (S) Object.assign(pic, S);
  const PAGE = (o = null, left = false) => ({ pic: o, cell: pic.dv * cellOf(R.h), gu: pic.u + 0.5 * pic.dv / R.h, gv: pic.v + pic.dv * (1 - 0.5 / R.h), field: left ? BOOK.FIELD : W - BOOK.FIELD, bar: left ? BAR : null }), light = R.paper[4];
  // крышки и стопки
  const box = (x0, x1, y0, y1, v0, v1, o) => { const A = (x, y, v) => bk(x, y, v, 0, 0, o.tone); R.quad(A(x0, y1, v1), A(x1, y1, v1), A(x1, y1, v0), A(x0, y1, v0), o); R.quad(A(x0, y0, v1), A(x1, y0, v1), A(x1, y1, v1), A(x0, y1, v1), { ...o, id: o.id - 1 }); R.quad(A(x0, y0, v0), A(x0, y0, v1), A(x0, y1, v1), A(x0, y1, v0), { ...o, id: o.id - 2 }); R.quad(A(x1, y0, v1), A(x1, y0, v0), A(x1, y1, v0), A(x1, y1, v1), { ...o, id: o.id - 2 }); };
  const dk = { id: 199, light: BONE, tone: 5 }; box(-0.02, W + EDGE, BOOK.y, BOOK.y + B, -EDGE, H + EDGE, dk); if (cv <= 0) box(-W - EDGE, -0.02, BOOK.y, BOOK.y + B, -EDGE, H + EDGE, { ...dk, id: 196 });
  const pile = (side, top, ID) => {
    R.leaf = side > 0 ? PAGE(down || !S ? null : pic) : PAGE(null, true); const Ptone = x => 257 - 95 * Math.exp(-((x / 0.1) ** 2)) * smooth((e - 0.2) * 3);
    for (let k = 0; k + 1 < STRIPS.length; k++) { const a = STRIPS[k], b = STRIPS[k + 1], ya = sag(a, top), yb = sag(b, top), ua = side > 0 ? a : W - a, ub = side > 0 ? b : W - b; R.quad(bk(side * a, ya, H, ua, H, Ptone(a)), bk(side * b, yb, H, ub, H, Ptone(b)), bk(side * b, yb, 0, ub, 0, Ptone(b)), bk(side * a, ya, 0, ua, 0, Ptone(a)), { id: ID, kind: 1 }); if (k > 1) R.quad(bk(side * a, BOOK.y + B, H, a, 0, 225), bk(side * b, BOOK.y + B, H, b, 0, 225), bk(side * b, yb, H, b, yb - BOOK.y - B, 225), bk(side * a, ya, H, a, ya - BOOK.y - B, 225), { id: ID + 20, kind: 2, light: light, dark: LEAD }); }
    R.quad(bk(side * W, BOOK.y + B, H, 0, 0, 170), bk(side * W, BOOK.y + B, 0, 1, 0, 170), bk(side * W, top, 0, 1, top - BOOK.y - B, 170), bk(side * W, top, H, 0, top - BOOK.y - B, 170), { id: ID + 21, kind: 2, light: light, dark: NIGHT });
  };
  pile(1, topR, 201); if (qL > 0.004 && cv <= 0) pile(-1, topL, 210);
  // листы в воздухе
  const air = leaves.filter(q => q.k > 0 && q.k < 1), G = air.map(q => leafAt(q.f, topL, topR));
  G.forEach((L, n) => { const q = air[n], turned = Math.cos(q.f); R.leaf = PAGE(); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = L[j][i], b = L[j][i + 1], c = L[j + 1][i + 1], d = L[j + 1][i], uA = i / NU * W, uB = (i + 1) / NU * W, vA = j / NV * H, vB = (j + 1) / NV * H, tone = 262 - 84 * Math.sin(q.f) ** 2 * cl(0.35 + 0.9 * Math.abs(i / NU - 0.45) + 0.25 * turned) - (i ? 0 : 70); R.quad(bk(a[0], a[1], a[2], uA, vA, tone), bk(b[0], b[1], b[2], uB, vA, tone), bk(c[0], c[1], c[2], uB, vB, tone), bk(d[0], d[1], d[2], uA, vB, tone), { id: LEAF_ID + (q.j % 7), kind: 1 }); } });
  // обложка падает последней: снаружи — чистая этикетка
  if (cv > 0) {
    const hy = BOOK.y + B * 0.5 + (T + B) * (1 - cover / Math.PI), c = Math.cos(cover), s = Math.sin(cover), A = (x, y, v, tone) => bk(c * x - s * y, hy + s * x + c * y, v, 0, 0, tone), w1 = W + EDGE, q = (P, o) => R.quad(...P, o), fc = (y, tone, ID) => q([A(0, y, H + EDGE, tone), A(w1, y, H + EDGE, tone), A(w1, y, -EDGE, tone), A(0, y, -EDGE, tone)], { id: ID, light: BONE });
    fc(B / 2, 10, 199); fc(-B / 2, 90, 196); q([A(w1, -B / 2, H + EDGE, 8), A(w1, -B / 2, -EDGE, 8), A(w1, B / 2, -EDGE, 8), A(w1, B / 2, H + EDGE, 8)], { id: 198, light: BONE }); q([A(0, -B / 2, H + EDGE, 8), A(w1, -B / 2, H + EDGE, 8), A(w1, B / 2, H + EDGE, 8), A(0, B / 2, H + EDGE, 8)], { id: 197, light: BONE });
    q([A(0.37, B / 2 + 0.006, 1.27, 150), A(1.37, B / 2 + 0.006, 1.27, 150), A(1.37, B / 2 + 0.006, 0.72, 150), A(0.37, B / 2 + 0.006, 0.72, 150)], { id: 195, light: BONE });
  }
  if (cv >= 1) for (const q of room(gone).lid) { const V = q.map(view); for (let k = 1; k + 1 < V.length; k++) R.tri(V[0], V[k], V[k + 1], { id: 199, light: BONE, emis: true, bias: 1.02 }); }
  if (e > 0.02) roomIn(R, cam, view, room(gone));
  R.edges();
  // ── фигурки ── на последнем рисунке — он сам, со спины; на прежних — сбоку, бежит обратно
  const onPage = (uu, vv, lift = 0.004) => bk(uu, sag(uu, topR) + lift, vv), px = z => R.F / z;
  R.only = 201; if (!down) { manInPicture(R, t, calm, pic, horizon, onPage, px); frameLine(R, pic, onPage, px, e); } else runner(R, LV[down - 1], onPage, px);
  G.forEach((L, n) => { const q = air[n]; R.only = LEAF_ID + (q.j % 7); if (q.f < 2.2) runner(R, LV[q.j], (a, b) => { const p = onLeaf(L, a, b); return bk(p[0], p[1] + 0.006, p[2]); }, px); });
  R.only = 0; return cam;
}
// комната — после журнала: что за листом, то и не печатается
const RV = [new Float64Array(6), new Float64Array(6), new Float64Array(6)], RO = { id: 0, light: 0, face: true, kind: 0 };
function roomIn(R, { E, r, u, f }, view, M) {
  const { P, t, face } = M;
  for (let i = 0; i < M.n; i++) {
    if (face[i * 4] * E[0] + face[i * 4 + 1] * E[1] + face[i * 4 + 2] * E[2] <= face[i * 4 + 3]) continue; const wood = M.wood[i];
    for (let k = 0; k < 3; k++) { const j = i * 9 + k * 3, x = P[j] - E[0], y = P[j + 1] - E[1], z = P[j + 2] - E[2], v = RV[k]; v[0] = x * r[0] + y * r[1] + z * r[2]; v[1] = x * u[0] + y * u[1] + z * u[2]; v[2] = x * f[0] + y * f[1] + z * f[2]; v[5] = t[i * 3 + k]; if (wood) { v[3] = P[j]; v[4] = P[j + 2]; } }
    RO.id = M.id[i]; RO.light = M.ink[i]; RO.kind = wood ? 3 : 0; R.tri(RV[0], RV[1], RV[2], RO);
  }
  for (const q of M.panes) { const V = q.map(view); for (let k = 1; k + 1 < V.length; k++) R.tri(V[0], V[k], V[k + 1], { id: 0, light: BONE, emis: true, bias: 1.004 }); }
}
// рамка рисунка: карандашом от руки, на углах линии проскочили друг за друга
function frameLine(R, pic, at, px, e) {
  const { u, v, du, dv } = pic, o = 0.02 * Math.min(du, dv) + 0.006, k = smooth(e / 0.06), sides = [[u - o * 1.6, v, u + du + o, v], [u + du, v - o * 1.3, u + du, v + dv + o * 1.7], [u + du + o * 1.4, v + dv, u - o, v + dv], [u, v + dv + o * 1.2, u, v - o * 1.5]]; if (k <= 0) return;
  sides.forEach(([a, b, c, d], n) => { const P = []; for (let i = 0; i <= 24; i++) { const q = i / 24; P.push(at(mix(a, c, q) + (b === d ? 0 : 0.0022 * Math.sin(q * 5 + n * 2)), mix(b, d, q) + (b === d ? 0.0022 * Math.sin(q * 6 + n) : 0))); } const wide = 0.0075 * px(P[12][2] > 0.05 ? P[12][2] : 0.05); R.line(P, cl(wide, 1, 3.2) * k, LEAD, 0.12); });
}
// линия без того, что внутри овала [x, y, a, b]
const outside = (Q, [x, y, a, b]) => { const out = []; let run = []; for (const p of Q) if (((p[0] - x) / a) ** 2 + ((p[1] - y) / b) ** 2 < 1) { if (run.length > 1) out.push(run); run = []; } else run.push(p); if (run.length > 1) out.push(run); return out; };
// штрихи фигурки — точками кадра. at(x, y) — точка фигуры (в ростах) в осях камеры; H — её рост в точках кадра. У мелкой голубое в тьму капюшона не заходит: там место уголькам
function inkMan(R, L, at, H, { blue = 0.3, thin = false, fill = 1, halo = 0 } = {}) {
  const scr = p => [R.w / 2 + p[0] * R.F / p[2], R.h / 2 - p[1] * R.F / p[2]];
  if (halo) for (const q of L) if (q.ink === 'lead' && !q.fill) { const P = soften(q.pts, 3).map(at); if (!P.some(p => p[2] < 0.05)) R.line(P, 1.4 + halo * 2, -1); }                 // просвет: фигурка не тонет в том, что нарисовано за ней
  const dark = H < 120 && L.find(q => q.ink === 'dark' && q.fill && q.pts[0][1] > 0.8), hood = dark ? [0, 1].map(k => dark.pts.map(p => p[k])).map(v => [Math.min(...v), Math.max(...v)]) : null, face = hood && [(hood[0][0] + hood[0][1]) / 2, (hood[1][0] + hood[1][1]) / 2, (hood[0][1] - hood[0][0]) / 2 + 0.012, (hood[1][1] - hood[1][0]) / 2 + 0.012];
  for (const pass of [0, 1, 2]) for (const q of L) {
    const b = q.ink === 'blue', fire = q.ink === 'ember'; if ((fire ? 2 : b ? 1 : 0) !== pass || (b && thin)) continue;
    if (fire) { R.dot(at(q.pts[0]), H < 26 ? 0.5 : Math.max(1, q.w * H * 0.5), CANDLE); continue; }
    const Q = soften(q.pts, H > 60 ? 5 : 3), P = Q.map(at); if (P.some(p => p[2] < 0.05)) continue;
    if (q.fill) { if (q.ink === 'paper' && fill <= 0) continue; R.area(P.map(scr), 1 / P[0][2], q.ink === 'paper' ? -1 : LEAD, q.ink === 'paper' ? fill : 1); continue; }
    const most = R.h / 150, ink = P => R.line(P, Math.max(1, Math.min(q.w * H * (b ? 1 : 1.45), b ? most * 0.8 : most)), b ? BLUE : LEAD, b ? blue : H > 60 ? 0.06 : 0); if (q.close) { P.push(P[0]); Q.push(Q[0]); }
    if (b && face) for (const run of outside(Q, face)) ink(run.map(at)); else ink(P);
  }
}
function manInPicture(R, t, calm, pic, horizon, page, px) {
  const T = calm ? { a: 1, turn: Math.floor(4 * span(t, 0.95, 1.3)) / 4, up: Math.floor(3 * span(t, 1.35, 1.6)) / 3 } : { a: 1 - (1 - span(t, ...PULL.MAN)) ** 2.6, turn: Math.floor(5 * span(t, ...PULL.TURN)) / 5, up: Math.floor(3 * span(t, ...PULL.HEAD)) / 3 };
  const D = 1.1 * (42 / 1.1) ** T.a, size = 24 / (2 * D * TAN), hz = cl(horizon, 0.04 + 0.13 * size, 0.955 - 0.875 * size), at = p => page(pic.u + pic.du / 2 + p[0] * size * pic.dv, pic.v + (hz + (0.875 - p[1]) * size) * pic.dv, 0.006), H = size * pic.dv * px(page(pic.u, pic.v)[2]);
  // пока он велик, его обрезает рамка: он в рисунке, а не поверх. Лист в это время ещё ровно под глазом — рамка стоит прямо
  if (D < 36) { const s2 = p => [R.w / 2 + p[0] * R.F / p[2], R.h / 2 - p[1] * R.F / p[2]], [a, b] = [s2(page(pic.u, pic.v)), s2(page(pic.u + pic.du, pic.v + pic.dv))]; R.clip = [Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1])]; }
  const yaw = Math.PI * (1 - 0.94 * T.turn), hyaw = Math.PI * (1 - Math.min(1, T.turn * 1.18 + (T.turn > 0 ? 0.08 : 0))); inkMan(R, manStand({ yaw, hyaw, up: T.up, eyes: T.up, sway: Math.sin(t * 3) }), at, H, { fill: cl((D - 12) / 16), blue: H < 60 ? 0.45 : 0.25, halo: D > 28 ? 1 : 0 }); R.clip = null;
}
function runner(R, p, page, px) {
  const s = 0.235, u = BOOK.W - BOOK.FIELD + p.x * s, v = BOOK.H - 0.17, z = page(u, v)[2]; if (z < 0.05) return; const H = s * px(z), L = []; for (let x = Math.max(0.15, u - 0.6); x < BOOK.W - BOOK.FIELD; x += 0.15) L.push(page(x, v + 0.004 * Math.sin(x * 9)));
  if (L.length > 1) R.line(L, 1, LEAD, 0.3); inkMan(R, strokesOf(p), p2 => page(u + p2[0] * s, v - p2[1] * s), H, { thin: H < 34, blue: 0.4 });
}

// ═══ НА ХОЛСТ ═══ g — холст слов (main.js #p3dream), t — секунды падения; shot — последний кадр; pitch — куда он смотрел: по нему горизонт рисунка; gone — дом сгорел: журнал лежит в развалинах
export function drawPull(g, w, h, t, { shot = null, log = null, calm = false, pitch = 0, len = PULL.LEN, gone = false } = {}) {
  t = pullClock(t, len);
  if (t >= PULL.LEN || !(w > 1 && h > 1)) { KEPT = null; g.fillStyle = '#0D0B0A'; g.fillRect(0, 0, w, h); return; }
  let K = KEPT; if (!K || K.w !== w || K.h !== h || K.src !== shot) {
    const R = makeRaster(w, h, noise()), im = g.createImageData(w, h); K = KEPT = { w, h, src: shot, R, im, at: -1, leaves: leavesOf(log) }; if (im.data.buffer && im.data.buffer.byteLength === w * h * 4) R.px = new Uint32Array(im.data.buffer);
    room(gone); if (shot) try { const q = shot.getContext('2d').getImageData(0, 0, shot.width, shot.height); R.shot = { data: new Uint32Array(q.data.buffer, q.data.byteOffset, shot.width * shot.height), w: shot.width, h: shot.height }; } catch (e) { R.shot = null; }
    R.paper = paperOf(R.shot);
  }
  const S = K.R.shot, last = calm && t < CALM_OUT && S && S.w === w && S.h === h; if (last && K.at !== t) { K.R.px.set(S.data); sift(K.R, 1 - smooth(t / CALM_OUT), 1 - smooth(t / CALM_OUT)); }
  else if (K.at !== t) {
    paintPull(K.R, t, { log, calm, gone, horizon: 0.5 + Math.tan(cl(pitch, -1.2, 1.2)) / TAN / 2 });
    // темнеет растром; закладка — последней. «Меньше движения» — прежний кадр погас, лист проступил, полежал и погас
    const on = calm ? smooth(span(t, S ? CALM_OUT : 0, 0.95)) * (1 - smooth(span(t, 2.0, 2.6))) : 1 - span(t, ...PULL.DARK), red = calm ? on : 1 - span(t, PULL.DARK[0] + 0.12, PULL.DARK[1] + 0.02); if (on < 1) sift(K.R, on, red);
  }
  if (K.at !== t) { K.at = t; if (K.R.px.buffer !== K.im.data.buffer) new Uint32Array(K.im.data.buffer || new ArrayBuffer(w * h * 4)).set(K.R.px); }
  g.putImageData(K.im, 0, 0);
}
// под подписью — ночь: слова проступают, выбивая точки всего холста (fall.js sift), и сквозь дыры был бы виден лист, с которого упали
export function nightUnder(g, w, h) { g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#0D0B0A'; g.fillRect(0, 0, w, h); g.restore(); }
function sift(R, a, red) { const { px, w, h } = R; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (px[i] !== NIGHT && (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16 >= (px[i] === CINN ? red : a)) px[i] = NIGHT; }
// бумага листа — та же, что на снимке: восемь соседних оттенков зерном; rule — её клетка: голубое на две пятых (marginprint.js)
export function paperOf(S) {
  let c = PAPER; if (S) { const H = [0, 1, 2].map(() => new Uint32Array(256)); let n = 0; for (let i = 0; i < S.data.length; i += 97) { const v = S.data[i], q = [v & 255, v >> 8 & 255, v >> 16 & 255]; if (q.every((p, k) => Math.abs(p - PAPER[k]) < 16) && Math.abs(q[0] / q[2] - PAPER[0] / PAPER[2]) < 0.04) { q.forEach((p, k) => H[k][p]++); n++; } } if (n > 40) c = H.map(h => { let k = 0, m = 0; while ((m += h[k]) < n / 2) k++; return k; }); }      // середина по чистой бумаге: клетка и дымка у горизонта её не синят
  return Object.assign(Array.from({ length: 8 }, (_, i) => { const d = (i / 7 - 0.5) * 11.5; return abgr(...c.map(v => Math.round(cl(v - d, 0, 255)))); }), { rule: abgr(...c.map((v, i) => Math.round(mix(v, [104, 156, 190][i], 0.4)))) });
}

// ═══ ДОМА ═══ что осталось на табурете после такого падения: огрызок карандаша у журнала и сдвинутая закладка. m — в мерах дома; n — сколько таких падений
// закладка: сдвинута к корешку, и с каждым падением — на волос дальше (0 — как всегда лежала)
export function ribbon(m, n = 0) { const { x, z } = HS.STOOL, y = HS.FL + 3.3, id = m.id(), red = { tone: 0.62, code: C.CINNABAR, id }, dx = n ? 0.34 + 0.05 * Math.min(4, n) : 0, dy = n ? -0.09 : 0, long = n ? 0.34 : 0, a = x + 0.5 - dx, b = a + 0.18; m.box(a, y + 0.2 + dy, z + 0.85, b, y + 0.26 + dy, z + 1.52, red); m.box(a, y - 0.9 - long, z + 1.5, b, y + 0.26 + dy, z + 1.56, red); }
// огрызок — тот самый карандаш, исписанный до конца: чёрный, гранёный, погрызен; без красной полосы — закладка в доме единственный красный. Форма своя, попроще marginform.js buildStub: тот хорош в руке, а здесь
// он в десяток точек, на светлой от луны доске, и должен читаться пятном — чёрное тело, светлая очинка, светлый укус. Лежит вдоль x, остриём в начале; длина — пятнадцать сантиметров
const LEFT = [['lead', [0, 0], [0.018, 0.045]], ['wood', [0.018, 0.045], [0.078, 0.2]], ['coat', [0.078, 0.2], [0.078, 0.56]], ['wood', [0.078, 0.56], [0.054, 0.595], [0.058, 0.63], [0.078, 0.655]], ['coat', [0.078, 0.655], [0.078, 0.74]], ['wood', [0.078, 0.74], [0.066, 0.785], [0.07, 0.81], [0.05, 0.84]]];
export function stub(m) { const ink = { lead: { tone: 0, code: C.NIGHT }, wood: { tone: 0.92, code: 0 }, coat: { tone: 0.06, code: 0 } }; m.push().scale(1.3).rotZ(-Math.PI / 2); for (const [k, ...P] of LEFT) m.lathe(P, 6, { ...ink[k], id: m.id(), cap: P.at(-1)[1] > 0.83 ? 'u' : undefined }); m.pop(); }
export function journalAfter(m, n) { if (!n) return; ribbon(m, n); m.push().move(HS.STOOL.x - 1.3, HS.FL + 3.3 + 0.088, HS.STOOL.z + 1.23).rotY(0.13); stub(m); m.pop(); }

// ═══ ПАМЯТЬ ═══ двенадцать последних записей. Запрещена браузером — помнится, пока открыт лист; битое — отброшено
export const RUNS = { KEY: 'ardet3d_margin', KEEP: 12, PAGES: 96 };
let session = null;
// запись хода, какой её можно листать: чужих букв в met нет, место рисунка (at) идёт за своей буквой
export function cleanRun(q) {
  if (!q || typeof q !== 'object') return null; const n = Number.isInteger(q.n) ? q.n : 0; if (n < 1 || n > RUNS.PAGES || typeof q.skip !== 'string' || q.skip.length !== n || /[^01]/.test(q.skip)) return null; const met = (typeof q.met === 'string' ? [...q.met] : []).map((c, i) => [c, i]).filter(([c]) => 'hosr'.includes(c)).slice(0, 8), at = Array.isArray(q.at) ? met.map(([, i]) => q.at[i]) : null;
  return { n, skip: q.skip, far: Number.isFinite(q.far) ? cl(q.far, 0, 1.2) : 0, met: met.map(([c]) => c).join(''), ...(at && at.every(Number.isInteger) ? { at: at.map(v => cl(v, 0, n)) } : null) }; }
const store = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
export function loadRuns() { let raw = null; try { raw = store().getItem(RUNS.KEY); } catch (e) { return session ? [...session] : []; } if (raw === null) return session ? [...session] : []; try { const v = JSON.parse(raw); return Array.isArray(v) ? v.map(cleanRun).filter(Boolean).slice(-RUNS.KEEP) : []; } catch (e) { return []; } }
// sham — чужие глаза (?beyond=, снимки): ни слова в память
export function saveRun(log, { sham = false } = {}) { const q = cleanRun(log); if (!q || sham) return false; const L = [...loadRuns(), q].slice(-RUNS.KEEP); session = L; try { store().setItem(RUNS.KEY, JSON.stringify(L)); } catch (e) { /* не помнится */ } return true; }
export { makeFlip, demoRuns, bookOf, storyOf } from './marginflip.js';
