// ═══════════════════════════════════════
// ЛИЦО СОЛНЦА — в красный полдень «антропоморфное лицо солнца едва различимо в мареве» (ART_BIBLE; world_cells.js red-noon). Лицо — с референса автора
// («Sol, оттиск — лицо в трещинах»): каменный шар, строгие брови, глаза без зрачков, потёки, углы рта вниз, шестнадцать острых лучей на ровном красном листе.
// Нарисовано одной линией: виток за витком от кончика носа, а черты — её толщиной. Так Клод Меллан в 1649 году вырезал лицо на «Плате Вероники» — одним
// резом, без штриховки. Линию кладёт оттиск (render.js POST_FS, ветка полудня); здесь — только тени черт: сколько линии в каждой точке.
// Лицо стоит на юге, над дорогой, и за идущим не поворачивается: глядит туда, куда глядит.
// ═══════════════════════════════════════
export const FACE = { N: 320, HALF: 2.2, EL: 34, R: 21 };                // точек по стороне; полуразмах листа в радиусах; высота над горизонтом и радиус шара, градусов
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); };
const G = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
// до отрезка
const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9)); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
const line = (x, y, P, w) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, seg(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1])); return 1 - sm((d - w * 0.5) / (w * 0.7)); };

// рельеф: шар и то, что на нём; лицо сделано симметрично, трещины — нет
const NOSE = 0.15;                                                       // кончик носа — в середине шара: оттуда линия и начинается
function high(x0, y0) {
  const r2 = x0 * x0 + y0 * y0; if (r2 >= 1) return 0;
  const x = Math.abs(x0), y = y0 - NOSE; let h = Math.sqrt(1 - r2) * 0.8;
  h += 0.115 * G(x, y, 0.31, 0.235 + 0.12 * (x - 0.31), 0.25, 0.062);                                              // надбровье: к носу ниже
  h -= 0.13 * G(x, y, 0.33, 0.085, 0.2, 0.11);                                                                    // глазница
  h += 0.1 * G(x, y, 0.335, 0.07, 0.135, 0.075);                                                                  // яблоко под веком
  const ny = cl((0.24 - y) / 0.42), nw = 0.05 + 0.06 * ny;                                                         // нос: спинка, кончик, крылья
  if (y < 0.3 && y > -0.26) h += 0.24 * sm(ny * 1.05) * Math.exp(-((x / nw) ** 2)) * sm((y + 0.26) / 0.07) + 0.07 * Math.exp(-((x / 0.05) ** 2)) * sm((0.3 - y) / 0.1) * sm((y + 0.2) / 0.1);
  h += 0.06 * G(x, y, 0.085, -0.165, 0.045, 0.045);
  h += 0.055 * G(x, y, 0.45, -0.17, 0.2, 0.17);                                                                    // скула
  h -= 0.05 * G(x, y, 0.32, -0.4, 0.1, 0.16);                                                                      // щека под ней
  const my = -0.43 - 0.5 * x * x;                                                                                   // рот: углы вниз
  h += 0.07 * Math.exp(-(((y - my - 0.045) / 0.035) ** 2)) * sm((0.24 - x) / 0.12) + 0.09 * Math.exp(-(((y - my + 0.05) / 0.045) ** 2)) * sm((0.2 - x) / 0.12);
  h += 0.085 * G(x, y, 0, -0.7, 0.17, 0.11) - 0.05 * G(x, y, 0, -0.565, 0.16, 0.04);                                // подбородок
  return h;
}
const CRACKS = [[[0.62, 0.78], [0.47, 0.68], [0.54, 0.58], [0.44, 0.5]], [[0.47, 0.6], [0.34, 0.62], [0.2, 0.52]], [[-0.25, 0.97], [-0.18, 0.72], [-0.28, 0.55], [-0.19, 0.4]], [[-0.95, 0.12], [-0.76, 0.06], [-0.66, -0.1], [-0.52, -0.12]], [[-0.66, -0.1], [-0.7, -0.3], [-0.6, -0.42]],
  [[0.86, -0.42], [0.66, -0.36], [0.56, -0.48], [0.4, -0.52]], [[-0.36, -0.92], [-0.3, -0.74], [-0.4, -0.62]], [[0.95, 0.2], [0.8, 0.14], [0.7, 0.2]]];
const DRIPS = [[-0.4, 0.0, 0.42], [-0.33, -0.01, 0.62], [-0.25, 0.0, 0.34], [0.29, -0.01, 0.55], [0.37, 0.0, 0.7], [0.44, 0.01, 0.3]];

// сколько линии в точке листа (x, y — в радиусах шара): 0 — нет, 1 — сплошь
export function shadeAt(x, y0) {
  const r = Math.hypot(x, y0);
  if (r >= 1) {
    // лучи: шестнадцать клиньев, через один короче; у луча тёмная сторона одна — от света
    const n = 16, a = Math.atan2(y0, x) / (Math.PI * 2) * n, i = Math.round(a), f = (a - i) / n * Math.PI * 2 * r, long = i & 1 ? 1.62 : 2.02, w = 0.105 * (1 - (r - 1.05) / (long - 1.05));
    if (r < 1.035) return 0.95; if (r < 1.05 || r > long) return 0;
    const e = Math.abs(f) / Math.max(w, 1e-3); return e > 1 ? 0 : e > 0.74 ? 0.9 : f > 0 ? 0.62 : 0.16;
  }
  const y = y0 - NOSE, e = 0.012, nx = -(high(x + e, y0) - high(x - e, y0)) / (2 * e), ny = -(high(x, y0 + e) - high(x, y0 - e)) / (2 * e), l = 1 / Math.hypot(nx, ny, 1);
  const lit = (nx * -0.42 + ny * 0.62 + 0.66) * l;
  let k = cl(0.74 - lit * 0.86, 0, 1) * 1.1 + 0.05, ax = Math.abs(x);
  // то, что резец ведёт чертой: веки, ноздри, рот, складка у рта, край
  const lid = (up, w) => line(ax, y, Array.from({ length: 9 }, (_, i) => { const u = i / 8 * 2 - 1; return [0.335 + 0.165 * u, 0.066 + up * 0.078 * (1 - u * u) + (up > 0 ? 0.012 * u : 0)]; }), w);
  k = Math.max(k, lid(1, 0.034), 0.8 * lid(-1, 0.02), line(ax, y, [[0.1, 0.215], [0.2, 0.26], [0.34, 0.305], [0.52, 0.29]], 0.042));
  k = Math.max(k, G(ax, y, 0.062, -0.205, 0.032, 0.018) * 1.3, line(ax, y, [[0, -0.43], [0.1, -0.434], [0.19, -0.45], [0.265, -0.485]], 0.03), 0.62 * line(ax, y, [[0.135, -0.2], [0.235, -0.3], [0.3, -0.42]], 0.022));
  k = Math.max(k, 0.55 * line(ax, y, [[0.03, 0.33], [0.045, 0.24]], 0.024));                                        // складка между бровей
  for (const P of CRACKS) k = Math.max(k, 0.85 * line(x, y0, P, 0.017));
  for (const [dx, dy, len] of DRIPS) { const t = (dy - y) / len; if (t > 0 && t < 1) k = Math.max(k, 0.8 * (1 - sm((Math.abs(x - dx - 0.012 * Math.sin(y * 21 + dx * 40)) - 0.012) / 0.014)) * (1 - 0.35 * t)); else if (t >= 1) k = Math.max(k, G(x, y, dx, dy - len, 0.02, 0.026)); }
  return cl(Math.max(k, sm((r - 0.93) / 0.07) * 0.8));
}
let made = null;
export function faceSheet(n = FACE.N) {
  if (made && made.n === n) return made;
  if (!half || half.n !== n) half = { n, data: new Uint8Array(n * n), row: 0 };
  rows(half, n); const { data } = half; half = null; return (made = { n, data });
}
// лист загодя, по полосе за раз (faceWarm): к первому полудню он готов. Отдаёт, весь ли
let half = null;
const rows = (h, k) => { const { n, data } = h, to = Math.min(n, h.row + k); for (let j = h.row; j < to; j++) for (let i = 0; i < n; i++) data[j * n + i] = Math.round(255 * shadeAt(((i + 0.5) / n * 2 - 1) * FACE.HALF, ((j + 0.5) / n * 2 - 1) * FACE.HALF)); h.row = to; };
export function faceWarm(k = 24, n = FACE.N) { if (made && made.n === n) return true; if (!half || half.n !== n) half = { n, data: new Uint8Array(n * n), row: 0 }; rows(half, k); if (half.row < n) return false; made = { n, data: half.data }; half = null; return true; }
// оси лица в сцене: x — восток, y — вверх, z — юг. Лицо — на юге (вторая доля, side, — сдвиг к востоку, градусов). Столбцы: вправо от смотрящего, вверх, куда
export function faceAxes(el = FACE.EL, side = 0) {
  const e = el * Math.PI / 180, a = side * Math.PI / 180, d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], right = [-Math.cos(a), 0, Math.sin(a)];
  const up = [d[1] * right[2] - d[2] * right[1], d[2] * right[0] - d[0] * right[2], d[0] * right[1] - d[1] * right[0]], s = up[1] < 0 ? -1 : 1;
  return new Float32Array([...right, up[0] * s, up[1] * s, up[2] * s, ...d]);
}
export const FACE_TAN = Math.tan(FACE.R * Math.PI / 180);
