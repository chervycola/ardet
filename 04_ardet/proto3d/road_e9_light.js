// ═══════════════════════════════════════
// НИША · СВЕТ И ТЕНЬ (road_e9.js). Будда — строки света на стене ниши; странник — тело между линзой и стеной. Ничего не нарисовано «тенью»: каждая строка идёт лучом от линзы, и
// где на её пути стоит человек, строки нет. Отсюда место, рост и край тени: ближе к линзе — больше и мягче, у самой стены — в рост.
//   Очерк человека — основной крой плоской игры (src/sprites/wardrobe.js, пыльник; котомка — у паломника): точка рисунка — 1,05 единицы. Чистый модуль.
// ═══════════════════════════════════════
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); }, fr = v => v - Math.floor(v);
const lerpAt = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * sm(0, 1, (y - a) / (b - a)); } return T[T.length - 1][1]; };

// ── будда ── мера рисунка: 0 — подошвы, 104 — темя; x — вправо для смотрящего. Плечи широки, ткань на обоих, складки висят дугами от плеч и расходятся по ногам; предплечий нет —
// тёмные гнёзда, где они держались; лицо снято плоско выше губ (так он и стоял веками до взрыва)
export const FIG = { H: 104, ROW: 1.72 };
const BODY = [[3, 11.2], [8, 12], [22, 12], [38, 12.8], [50, 14.8], [58, 17.2], [64, 17.4], [71, 16.6], [76.5, 15], [80, 12], [82.6, 8], [85, 4.2]];
// сила света в точке рисунка: 0 — пусто, 1 — полная строка
export function glowAt(x, y) {
  const ax = Math.abs(x);
  // темя и голова
  const hd = Math.hypot(x / (y < 94 ? 6.3 - 0.1 * (94 - y) : 6.3), (y - 94) / 7.6), us = Math.hypot(x / 3.1, (y - 102.6) / 3.4), ear = Math.hypot((ax - 7.6) / 1.35, (y - 91.4) / 5.4) < 1;
  if (us < 1 && hd >= 1) return y < 101.9 ? 0 : 0.9;
  if (hd < 1) {
    if (y > 98.4 - 0.05 * x * x) return 0.62 + 0.38 * (fr((x + 40) / 2.3 + (Math.floor(y / FIG.ROW) & 1) * 0.5) > 0.3 ? 1 : -1.2);      // волосы — крошкой
    if (ax < 5 && y > 90.2) return 0.34;                                                                                                   // срез: ровно, ничего
    if (ax < 5.3 && y > 88.9) return 0;                                                                                                                     // кромка среза
    return x < 2.6 ? 0.95 : 0.6;                                                                                                                          // щёки, подбородок
  }
  if (ear) return ax > 8 ? 0.45 : 0.8;
  if (y > 82 && y < 88 && ax < 3.7) return y > 84.6 ? 0.3 : x < 1.5 ? 0.75 : 0.45;                                                                // шея
  // ступни
  if (y < 3.6) { const f = Math.abs(ax - 5.4); return f < 3.7 - 0.5 * y ? (x < 0 ? 0.9 : 0.65) : 0; }
  const w = lerpAt(BODY, y); if (ax > w || y > 86) return 0;
  const u = x / w, side = 0.74 - 0.42 * u - 0.3 * u * u;
  // гнёзда предплечий
  for (const [cx, cy] of [[-13.2, 58.5], [13.2, 55.5]]) { const q = Math.hypot((x - cx) / 3.1, (y - cy) / 3.9); if (q < 0.72) return 0; if (q < 1) return 0.95; }
  // край накидки у бедра: ткань, что висит с рук, — отвесные складки
  const drape = y < 56 ? sm(0.66, 0.72, Math.abs(u)) : 0; if (drape > 0.5) { if (Math.abs(u) < 0.725) return 0; return fr((Math.abs(u) - 0.72) * 6.4 + 0.18 * Math.sin(y * 0.09)) < 0.3 ? 0.12 : 0.3 + side * 0.75; }
  // дуги: выше бёдер — одна от плеча до плеча, ниже — своя на каждой ноге
  const leg = 1 - sm(34, 50, y), one = 19 * Math.pow(Math.abs(u), 1.7), lx = (ax - 4.9) / 4.9, two = 4.4 * lx * lx + 1.6 * (ax < 4.9 ? lx * lx : 0), arc = one * (1 - leg) + two * leg, f = fr((y - arc) / 6.3);
  if (leg > 0.5 && ax < 0.75) return 0;                                                                                                                       // меж ног
  if (f < 0.27) return 0; return cl((f < 0.55 ? 1 : f < 0.8 ? 0.74 : 0.42) * (0.42 + side), 0.22, 1);
}
// строки: [y, x0, x1, сила] — куски одной силы; сила трёх ступеней
export function rowsOf(step = 0.5) {
  const out = []; let r = 0;
  for (let y = 1; y < FIG.H + 2; y += FIG.ROW, r++) { let was = 0, from = 0; for (let x = -21; x <= 21; x += step) { const g = glowAt(x, y), q = g < 0.2 ? 0 : g < 0.5 ? 0.42 : g < 0.76 ? 0.7 : 1; if (q !== was) { if (was && x - from > step * 1.1) out.push([y, from - step / 2, x - step / 2, was, r]); was = q; from = x; } } }
  return out;
}

// подсветка кадра: чёрный у проектора — не чёрный, и вся ниша вокруг фигуры тлеет редкими штрихами. На ней и виден человек целиком: тень его шире будды
export function spillRows(half) {
  const out = [], rnd = (a, b) => fr(Math.sin(a * 91.7 + b * 217.3) * 24634.6345); let r = 0;
  for (let y = 1; y < FIG.H + 8; y += FIG.ROW, r++) { for (let x = -26 + 2 * rnd(r, 1); x < 26; x += 3.3 + 1.6 * rnd(r, x)) { const l = 2.3 + 0.9 * rnd(x, r), a = x, b = x + l; if (Math.max(Math.abs(a), Math.abs(b)) > half(y) - 0.8) continue; if ([-1.4, 1.4].some(d => [-1.8, 0, 1.8].some(e => glowAt(a + d, y + e) > 0 || glowAt(b + d, y + e) > 0))) continue; out.push([y, a, b, 0, r]); } }
  return out;
}

// ── странник ── половина ширины по высоте: [высота, поперёк, вдоль]. Рисунок шире (двенадцать точек на двадцать пять): в тени, увеличенной втрое, такой человек расплылся бы, — взято 0,8. Полы, пояс, рукава с кистями, плечи, капюшон с острым верхом
const MAN = [[0, 4.9, 3.9], [2.4, 4.9, 3.8], [5, 4.4, 3.3], [8.0, 3.7, 2.7], [8.2, 5.1, 2.8], [9.6, 5.3, 2.8], [13.2, 5.1, 2.9], [15.2, 4.7, 2.9], [16.2, 3.6, 2.7], [17, 2.5, 2.6], [18.4, 2.75, 3.0], [21.4, 2.8, 3.1], [23.1, 2.3, 2.6], [24.6, 1.3, 1.6], [25.9, 0.2, 0.4]];
export const MAN_H = 27;
const manW = (h, k) => { if (h < 0 || h > 25.9) return -1; for (let i = 1; i < MAN.length; i++) if (h <= MAN[i][0]) { const a = MAN[i - 1], b = MAN[i], t = (h - a[0]) / (b[0] - a[0] || 1); return a[k] + (b[k] - a[k]) * t; } return -1; };
// тело поперёк луча на высоте h: куски [от, до]. c, s — косинус и синус поворота тела к лучу (c = 1 — спиной или лицом к линзе), ph — шаг, amp — сила хода
export function manSpans(h0, c, s, ph = 0, amp = 0) {
  const h = h0 / 1.05 + 0.35 * amp * Math.abs(Math.cos(ph)), out = [], half = k => { const a = manW(h, 1), b = manW(h, 2); return a < 0 ? -1 : Math.hypot(a * c, b * s) + k; };
  const lean = s * amp * 0.09 * Math.max(0, h - 2), w = half(0); if (w > 0) {
    const peak = h > 17 ? -s * 0.9 * sm(17, 24, h) : 0;
    if (h < 2.5) { for (const f of [-1, 1]) { const lift = amp * 1.6 * Math.max(0, f * Math.sin(ph)), st = f * amp * 3.4 * Math.cos(ph) * s; if (h >= lift) out.push([f * 2.2 * c + st - 1.35 - Math.abs(s) * 0.7, f * 2.2 * c + st + 1.35 + Math.abs(s) * 0.7]); } }   // ступни из-под пол
    else { const flare = h < 7 ? amp * (1 - h / 7) * 1.1 * Math.sin(ph) : 0; out.push([lean + peak - w + Math.min(0, flare), lean + peak + w + Math.max(0, flare)]); } }
  if (h > 4.6 && h < 10.6) { const b = 1 - ((h - 7.4) / 3.3) ** 4, sw = amp * 0.35 * Math.sin(ph); if (b > 0) { const cx = 5.7 * c + 1.4 * s + sw, r = (2.3 * Math.abs(c) + 3 * Math.abs(s)) * Math.pow(b, 0.35); out.push([cx - r, cx + r]); } }   // котомка у бедра
  return out.map(q => [q[0] * 1.05, q[1] * 1.05]);
}
