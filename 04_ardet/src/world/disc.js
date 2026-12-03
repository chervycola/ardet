// ═══════════════════════════════════════
// DISC — открытый мир по форме world-map: городок в центре,
// эпохи — кольца-рамки вокруг него (расстояние до границы городка =
// время), идти можно в любую сторону: наружу — вперёд по эпохам,
// вдоль кольца — вдоль эпохи, внутрь — назад к вне-временью.
// Все четыре стороны открыты; за кольцом огня — стихии краёв.
// ═══════════════════════════════════════
import { SEGMENTS } from '../content/ulitsa_db.js';

// Кольца — по длительности эпохи (weave/SCALE.md, вариант Б): ширина — по
// логарифму лет эпохи (600, 800, 1100, трижды по 100, 60, 40, 25). Долгие
// древние шире и пустее, короткие новые уже и гуще: «просветы часты» в
// начале, «шум нарастает к краю». Внутри кольца — по дате: начало эпохи у
// внутренней кромки, конец у внешней.
// Ширина — одним числом (слово автора 3.12: «надо существенно расширить каждое
// кольцо, сейчас карта больше похожа на лук»; weave/SCALE.md §10): RING_BASE —
// мера варианта Б (в сумме 3150), RING_K — во сколько раз кольца шире неё.
// Городок, огонь и пустыня за огнём — прежней величины. Проба другой ширины:
// ?rings=2 в адресе, ARDET_RINGS=2 в node (стенд, тесты).
export const RINGS = SEGMENTS.length;   // 9 эпох
export const RING_BASE = [449, 469, 491, 323, 323, 323, 287, 259, 226];
const RING_K_DEFAULT = 3;               // втрое шире меры Б (решение помощника по слову автора «существенно»; сменить — одно число)
function ringsFlag() {
  let s = '';
  try { if (typeof location !== 'undefined' && location.search) s = new URLSearchParams(location.search).get('rings') || ''; } catch (e) { /* адреса нет — флага нет */ }
  try { if (!s && typeof process !== 'undefined' && process.env && process.env.ARDET_RINGS) s = process.env.ARDET_RINGS; } catch (e) { /* в браузере process нет */ }
  const k = parseFloat(s);
  return k >= 1 && k <= 6 ? k : 0;
}
export const RING_K = ringsFlag() || RING_K_DEFAULT;
export const RING_TRIAL = RING_K !== RING_K_DEFAULT;   // ширина — пробная (флагом): запечённое под ширину по умолчанию к ней не подходит
export const rk = v => v * RING_K;        // расстояние, заданное в мере варианта Б поперёк кольца, — в нынешней
const cum = ws => ws.reduce((a, w) => (a.push(a[a.length - 1] + w), a), [0]);
export const RING_WS = RING_BASE.map(w => Math.round(w * RING_K));
export const RING_EDGE = cum(RING_WS);    // кромки колец: 0 … RINGS_D
export const RINGS_D = RING_EDGE[RINGS];   // где начинается огонь (мера Б — 3150)
export const FIRE_W = 150;              // край — кольцо огня
export const EDGE_BAND = 1200;          // пустыня брейнрота за огнём: широкая, распад нарастает
// мера варианта Б — постоянная: в ней записаны озеро, горы и каньоны, записки и стоянки странников
export const BASE_EDGE = cum(RING_BASE), BASE_D = BASE_EDGE[RINGS], BASE_OFF = BASE_D + FIRE_W + EDGE_BAND;   // 3150, 4500
// поля вокруг городка. Против меры Б городок сдвинут на SHIFT — кратно 32: сетки, по которым считан
// городок (трассировщик троп — 8 точек), ложатся в те же клетки, и городок остаётся точка в точку прежним
const RAW_OFF = RINGS_D + FIRE_W + EDGE_BAND;
export const OFF = RAW_OFF + (32 - (RAW_OFF - BASE_OFF) % 32) % 32;   // мера Б — 4500
export const SHIFT = OFF - BASE_OFF;

// кольцо по расстоянию от кромки городка: 0 — городок, 1..9 — эпохи, 10 — огонь, 11 — за краем
export function ringOfD(d) {
  if (d <= 0) return 0;
  for (let n = 1; n <= RINGS; n++) if (d <= RING_EDGE[n]) return n;
  return d <= RINGS_D + FIRE_W ? RINGS + 1 : RINGS + 2;
}
// ── прежняя мера: кольца по 200 точек. Раскладка колец писалась в ней: отступ D
// от внутренней кромки кольца n (0…200) встаёт на ту же долю нынешнего кольца;
// огонь и пустыня за ним — те же точки
export const OLD_RW = 200;
export function newD(od) {
  if (od <= 0) return od;
  const R = RINGS * OLD_RW;
  if (od >= R) return RINGS_D + od - R;
  const n = Math.ceil(od / OLD_RW);
  return RING_EDGE[n - 1] + (od - (n - 1) * OLD_RW) * RING_WS[n - 1] / OLD_RW;
}
export function oldD(d) {
  if (d <= 0) return d;
  if (d >= RINGS_D) return RINGS * OLD_RW + d - RINGS_D;
  const n = ringOfD(d);
  return (n - 1) * OLD_RW + (d - RING_EDGE[n - 1]) * OLD_RW / RING_WS[n - 1];
}
export const ringD = (n, D) => RING_EDGE[n - 1] + D * RING_WS[n - 1] / OLD_RW;   // отступ D прежней меры — в кольце n
export const ringFrac = d => oldD(d) / OLD_RW;   // мера колец сплошь: 0 у городка, n — на внешней кромке кольца n

// Прямоугольник городка (вне-время, кольцо 0) — в центре полного диска.
// Городок ×1,25 (вариант Б): прежняя раскладка растягивается от угла,
// размеры вещей прежние. Контент мест исторически — 0..3000 × 160..1800;
// линии, проложенные руками, — в мировых точках прежнего поля (3150)
export const TS = 1.25;
export const TOWN = { x0: OFF, y0: OFF, x1: OFF + 3000 * TS, y1: OFF + 1640 * TS };
export const townX = x => TOWN.x0 + x * TS;             // контент городка → мир
export const townY = y => TOWN.y0 + (y - 160) * TS;
export const OLD_OFF = 3150;
export const oldX = x => TOWN.x0 + (x - OLD_OFF) * TS;  // прежний мир (городок) → нынешний
export const oldY = y => TOWN.y0 + (y - OLD_OFF) * TS;
export const oldPt = ([x, y]) => [oldX(x), oldY(y)];

// Ядро вне времени — круг вокруг места пробуждения (костёр).
// Остальной городок временем уже тронут: ранние и средние века
// живут прямо в его локациях (см. ERA_HINT в world_frame).
export const CORE = { x: townX(800), y: townY(900), r: 430 * TS };
export function inCore(x, y) {
  return Math.hypot(x - CORE.x, y - CORE.y) <= CORE.r;
}

// расстояние от точки до границы городка (0 внутри)
export function townDist(x, y) {
  const dx = Math.max(0, TOWN.x0 - x, x - TOWN.x1);
  const dy = Math.max(0, TOWN.y0 - y, y - TOWN.y1);
  return Math.hypot(dx, dy);
}

// ── пространственный шум: границы эпох рваные, как береговая линия ──
function gh(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x, y, cell) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  const fx = x / cell - gx, fy = y / cell - gy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = gh(gx, gy), b = gh(gx + 1, gy), c = gh(gx, gy + 1), d = gh(gx + 1, gy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// расстояние с рельефом: им живут визуал, титры и стихии
// Кромка эпохи гуляет в долю ширины кольца: кольца шире — волна шире и выше (иначе на карте кромки — ровные
// обручи). К огню волна сходит к мере варианта Б: огонь и пустыня за ним — прежней ширины, и всё, что в них
// считано от рельефа (срок стоянки, распад, столб горизонта), остаётся в прежних числах
export function warpedDist(x, y) {
  const d = townDist(x, y);
  if (d <= 0) return 0;
  if (RING_K === 1 || d >= RINGS_D) {
    const w = (vnoise(x, y, 260) - 0.5) * 110 + (vnoise(x * 2.17, y * 2.17, 260) - 0.5) * 44;
    // у самой кромки городка рельеф стихает, чтобы город не рвало
    const k = Math.min(1, d / 160);
    return Math.max(0.001, d + w * k);
  }
  let w = (vnoise(x, y, 260 * RING_K) - 0.5) * 110 * RING_K + (vnoise(x * 2.17, y * 2.17, 260 * RING_K) - 0.5) * 44 * RING_K;
  const out = (RINGS_D - d) / RING_WS[RINGS - 1];
  if (out < 1) {                                                   // последнее кольцо: от широкой волны к мелкой
    const fine = (vnoise(x, y, 260) - 0.5) * 110 + (vnoise(x * 2.17, y * 2.17, 260) - 0.5) * 44;
    w = fine + (w - fine) * out * out * (3 - 2 * out);
  }
  return Math.max(0.001, d + w * Math.min(1, d / (160 * RING_K)));
}

// номер кольца эпохи (1..9), 0 — городок, 10 — огонь, 11 — за краем
export function ringAt(x, y) {
  return ringOfD(warpedDist(x, y));
}

export function epochAt(x, y) {
  const n = ringAt(x, y);
  if (n < 1 || n > RINGS) return null;
  return SEGMENTS[n - 1];
}

// тропы из городка на четыре стороны: вьются — дорога помнит, что её
// протаптывали, а не чертили. d — расстояние от кромки городка.
const TRAIL_PH = { south: 0.7, north: 2.3, east: 4.1, west: 5.6 };
// Кольца шире — дорога длиннее: долгая волна растягивается вместе с кольцами (размах — корнем), мелкая
// остаётся шагом человека, между ними — средняя, чтобы на карте дорога не шла ровной синусоидой.
// У кромки городка (первые 60 точек) тропа идёт как в мере варианта Б — из городка она выходит там же;
// до 400 точек одна волна переходит в другую. К огню размах сходит к мере Б, а от кромки огня дорога — точка
// в точку как в ней: проход Шута, пожарные щиты и разрывы барьера считаны по этому изгибу
const windB = (q, ph) => Math.sin(q * 0.011 + ph) * (26 + q * 0.03) + Math.sin(q * 0.037 + ph * 2.1) * 9;   // к огню размах ~120, как до просторных колец
export function trailWind(d, ph) {
  if (RING_K === 1 || d <= 60) return windB(d, ph);
  if (d >= RINGS_D) return windB(BASE_D + d - RINGS_D, ph);
  const q = d * BASE_D / RINGS_D, out = Math.min(1, (RINGS_D - d) / RING_WS[RINGS - 1]), calm = out * out * (3 - 2 * out);
  const wide = Math.sin(q * 0.011 + ph) * (26 + q * 0.03) * (1 + (Math.sqrt(RING_K) - 1) * calm)
    + Math.sin((d - (RINGS_D - BASE_D)) * 0.037 + ph * 2.1) * 9
    + Math.sin(d * 0.0153 + ph * 1.7) * 16 * (1 - 1 / RING_K) * calm;
  if (d >= 400) return wide;
  const t = (d - 60) / 340, r = t * t * (3 - 2 * t), b0 = windB(d, ph);
  return b0 + (wide - b0) * r;
}
export function trailPoint(side, d) {
  const cx = (TOWN.x0 + TOWN.x1) / 2, cy = (TOWN.y0 + TOWN.y1) / 2;
  const w = trailWind(d, TRAIL_PH[side] ?? 0);
  if (side === 'south') return { x: cx + w, y: TOWN.y1 + d };
  if (side === 'north') return { x: cx + w, y: TOWN.y0 - d };
  if (side === 'east') return { x: TOWN.x1 + d, y: cy + w };
  return { x: TOWN.x0 - d, y: cy + w };
}

// где тропа стороны идёт кольцом n — по рваной кромке, а не по ровному расстоянию: [вход, выход] в
// точках от городка. На широком кольце кромка гуляет шире, и «доля ширины от ровной кромки» может
// оказаться в соседнем кольце — вещам у тропы (вёрсты, афиши, камеры) нужен настоящий отрезок
const TRAIL_SPAN = new Map();
export function trailSpan(side, n) {
  const key = side + n;
  if (TRAIL_SPAN.has(key)) return TRAIL_SPAN.get(key);
  let d0 = null, d1 = null;
  for (let d = Math.max(0, RING_EDGE[n - 1] - rk(140)); d <= RING_EDGE[n] + rk(140); d += 4) {
    const p = trailPoint(side, d);
    if (ringAt(p.x, p.y) !== n) continue;
    if (d0 === null) d0 = d;
    d1 = d;
  }
  const out = d0 === null ? [RING_EDGE[n - 1], RING_EDGE[n]] : [d0, d1];
  TRAIL_SPAN.set(key, out);
  return out;
}
// запасные глубины для вещи у тропы в кольце n: по долям настоящего отрезка, с запасом от кромок
export function trailFallback(side, n, fracs = [0.5, 0.35, 0.65, 0.2, 0.8]) {
  const [d0, d1] = trailSpan(side, n), m = Math.min(40, (d1 - d0) / 4);
  return fracs.map(f => d0 + m + f * (d1 - d0 - 2 * m));
}

// раскладка южной стороны: полоса эпохи n по нижней кромке
export function southBand(n) {
  return { y0: TOWN.y1 + RING_EDGE[n - 1], y1: TOWN.y1 + RING_EDGE[n] };
}
// восточная сторона: полоса эпохи n по правой кромке
export function eastBand(n) {
  return { x0: TOWN.x1 + RING_EDGE[n - 1], x1: TOWN.x1 + RING_EDGE[n] };
}

// где на стороне стоят таблички и постройки — world/sites.js (раскладка по истории, weave/SCALE.md §9)

// полоса кольца n по вертикали через x вокруг y: [верх, низ]
export function ringSpanY(n, x, y) {
  let y0 = y, y1 = y;
  while (y0 > y - rk(400) && ringAt(x, y0 - 4) === n) y0 -= 4;
  while (y1 < y + rk(400) && ringAt(x, y1 + 4) === n) y1 += 4;
  return [y0, y1];
}
// петля ленты СКРОЛЛа — по вертикали через место входа, внутри девятого кольца; ноги входа —
// всегда внутри полосы (у кромки — с запасом в 30). Полоса — для ног (y + 23 странника)
export function loopBandAt(x, footY) {
  const [r0, r1] = ringSpanY(9, x, footY);
  if (r1 - r0 < 120) return { y0: footY - 80, y1: footY + 80 };
  return { y0: Math.min(r0 + 10, footY - 30), y1: Math.max(r1 - 10, footY + 30) };
}

// ── обход вокруг городка на расстоянии D (скруглённые углы), по часовой
// стрелке от левого конца северной кромки: точка по длине s, длина обхода,
// и где на обходе точка (доля 0…1)
export const rimPerim = D => 2 * (TOWN.x1 - TOWN.x0) + 2 * (TOWN.y1 - TOWN.y0) + 2 * Math.PI * D;
export function rimPoint(s, D) {
  const W = TOWN.x1 - TOWN.x0, H = TOWN.y1 - TOWN.y0, Q = Math.PI * D / 2;
  s = ((s % rimPerim(D)) + rimPerim(D)) % rimPerim(D);
  const arc = (cx, cy, a) => ({ x: cx + D * Math.cos(a), y: cy - D * Math.sin(a), nx: Math.cos(a), ny: -Math.sin(a) });
  if (s <= W) return { x: TOWN.x0 + s, y: TOWN.y0 - D, nx: 0, ny: -1 };
  s -= W; if (s <= Q) return arc(TOWN.x1, TOWN.y0, Math.PI / 2 - s / D);
  s -= Q; if (s <= H) return { x: TOWN.x1 + D, y: TOWN.y0 + s, nx: 1, ny: 0 };
  s -= H; if (s <= Q) return arc(TOWN.x1, TOWN.y1, -s / D);
  s -= Q; if (s <= W) return { x: TOWN.x1 - s, y: TOWN.y1 + D, nx: 0, ny: 1 };
  s -= W; if (s <= Q) return arc(TOWN.x0, TOWN.y1, -Math.PI / 2 - s / D);
  s -= Q; if (s <= H) return { x: TOWN.x0 - D, y: TOWN.y1 - s, nx: -1, ny: 0 };
  s -= H; return arc(TOWN.x0, TOWN.y0, Math.PI - s / D);
}
export function rimFrac(x, y, D) {
  const W = TOWN.x1 - TOWN.x0, H = TOWN.y1 - TOWN.y0, Q = Math.PI * D / 2, P = rimPerim(D);
  let s;
  if (y < TOWN.y0 && x >= TOWN.x0 && x <= TOWN.x1) s = x - TOWN.x0;
  else if (x > TOWN.x1 && y < TOWN.y0) s = W + (Math.PI / 2 - Math.atan2(TOWN.y0 - y, x - TOWN.x1)) * D;
  else if (x > TOWN.x1 && y <= TOWN.y1) s = W + Q + (y - TOWN.y0);
  else if (x > TOWN.x1) s = W + Q + H - Math.atan2(TOWN.y1 - y, x - TOWN.x1) * D;
  else if (y > TOWN.y1 && x >= TOWN.x0) s = W + 2 * Q + H + (TOWN.x1 - x);
  else if (y > TOWN.y1) s = 2 * W + 2 * Q + H + (-Math.PI / 2 - Math.atan2(TOWN.y1 - y, x - TOWN.x0)) * D;
  else if (y >= TOWN.y0) s = 2 * W + 3 * Q + H + (TOWN.y1 - y);
  else s = 2 * W + 3 * Q + 2 * H + (Math.PI - Math.atan2(TOWN.y0 - y, x - TOWN.x0)) * D;
  return (((s / P) % 1) + 1) % 1;
}

// полный мир: кольца и стихии со всех четырёх сторон
export const WORLD_W = TOWN.x1 + OFF;   // мера Б — 12750
export const WORLD_H = TOWN.y1 + OFF;   // мера Б — 11050

// ── сектор стороны на обходе D: [начало, длина] в точках обхода (rimPoint: от левого конца
// северной кромки по часовой). Швы: углы городка под 45°, клин равнины — 18°…72° дуги СВ
export const SIDE_ORDER = ['north', 'plain', 'east', 'south', 'west'];   // по часовой: закон смежности
export function sectorSpan(side, D) {
  const W = TOWN.x1 - TOWN.x0, H = TOWN.y1 - TOWN.y0, Q = Math.PI * D / 2, P = rimPerim(D);
  if (side === 'north') return [P - 0.5 * Q, W + 0.7 * Q];
  if (side === 'plain') return [W + 0.2 * Q, 0.6 * Q];
  if (side === 'east') return [W + 0.8 * Q, H + 0.7 * Q];
  if (side === 'south') return [W + 1.5 * Q + H, W + Q];
  return [2 * W + 2.5 * Q + H, H + Q];
}

// ── перенос точки между двумя мерами колец (городок один и тот же): в городке — от его угла;
// снаружи — та же доля сектора своей стороны (от шва до шва) и та же доля кольца. Так стоят и места
// клеток (world/geoplace.js): записанное в одной мере остаётся у тех же соседей в другой
const geoOf = (off, edge) => ({ off, edge });
const BASE_G = geoOf(BASE_OFF, BASE_EDGE), CUR_G = geoOf(OFF, RING_EDGE);
const sameGeo = (A, B) => A.off === B.off && A.edge.length === B.edge.length && A.edge.every((e, i) => e === B.edge[i]);
function mapD(d, A, B) {
  const R = A.edge[RINGS];
  if (d >= R) return B.edge[RINGS] + d - R;                         // огонь и пустыня за ним — те же точки
  let n = 1;
  while (n < RINGS && d > A.edge[n]) n++;
  return B.edge[n - 1] + (d - A.edge[n - 1]) * (B.edge[n] - B.edge[n - 1]) / (A.edge[n] - A.edge[n - 1]);
}
function mapGeo(x, y, A, B) {
  const W = TOWN.x1 - TOWN.x0, H = TOWN.y1 - TOWN.y0;
  const u = x - A.off, v = y - A.off, cu = Math.max(0, Math.min(W, u)), cv = Math.max(0, Math.min(H, v)), d = Math.hypot(u - cu, v - cv);
  if (d <= 0) return { x: B.off + u, y: B.off + v };
  const D = mapD(d, A, B), P = rimPerim(d), s = rimFrac(TOWN.x0 + u, TOWN.y0 + v, d) * P;
  for (const side of SIDE_ORDER) {
    const [s0, len] = sectorSpan(side, d), rel = (((s - s0) % P) + P) % P;
    if (rel > len) continue;
    const [t0, tl] = sectorSpan(side, D), p = rimPoint(t0 + rel / len * tl, D);
    return { x: p.x - TOWN.x0 + B.off, y: p.y - TOWN.y0 + B.off };
  }
  const k = D / d;                                                  // точно на шве — по лучу от кромки городка
  return { x: B.off + cu + (u - cu) * k, y: B.off + cv + (v - cv) * k };
}
// из меры варианта Б (и обратно): при RING_K = 1 — та же точка
export const fromBase = (x, y) => (sameGeo(BASE_G, CUR_G) ? { x, y } : mapGeo(x, y, BASE_G, CUR_G));
export const toBase = (x, y) => (sameGeo(BASE_G, CUR_G) ? { x, y } : mapGeo(x, y, CUR_G, BASE_G));
// вещь меры Б, которая переезжает целиком (озеро, каньон): сдвиг её опорной точки
export function baseShift(x, y) { const p = fromBase(x, y); return { dx: Math.round(p.x - x), dy: Math.round(p.y - y) }; }

// ── перенос точки первой геометрии (кольца по 200, городок 3000×1640 при поле off): в городке — от
// угла ×1,25; снаружи — от ближайшей точки кромки городка по той же прямой, расстояние — по долям
// колец; так выходит точка меры Б, из неё — в нынешнюю. Им живут сохранения и записки странников,
// оставленные до просторных колец
export const GEO = 3;
const OLD_TW = 3000, OLD_TH = 1640;
function baseNewD(od) {
  if (od <= 0) return od;
  const R = RINGS * OLD_RW;
  if (od >= R) return BASE_D + od - R;
  const n = Math.ceil(od / OLD_RW);
  return BASE_EDGE[n - 1] + (od - (n - 1) * OLD_RW) * RING_BASE[n - 1] / OLD_RW;
}
function baseOldD(d) {
  if (d <= 0) return d;
  if (d >= BASE_D) return RINGS * OLD_RW + d - BASE_D;
  let n = 1;
  while (d > BASE_EDGE[n]) n++;
  return (n - 1) * OLD_RW + (d - BASE_EDGE[n - 1]) * OLD_RW / RING_BASE[n - 1];
}
export function fromOldGeo(x, y, off = OLD_OFF) {
  const X = x + OLD_OFF - off, Y = y + OLD_OFF - off;
  const cx = Math.max(OLD_OFF, Math.min(OLD_OFF + OLD_TW, X)), cy = Math.max(OLD_OFF, Math.min(OLD_OFF + OLD_TH, Y));
  const vx = X - cx, vy = Y - cy, d = Math.hypot(vx, vy);
  const k = d > 0 ? baseNewD(d) / d : 1;
  return fromBase(BASE_OFF + (cx - OLD_OFF) * TS + vx * k, BASE_OFF + (cy - OLD_OFF) * TS + vy * k);
}
export function toOldGeo(x, y) {
  const p = toBase(x, y);
  const cx = Math.max(BASE_OFF, Math.min(BASE_OFF + OLD_TW * TS, p.x)), cy = Math.max(BASE_OFF, Math.min(BASE_OFF + OLD_TH * TS, p.y));
  const vx = p.x - cx, vy = p.y - cy, d = Math.hypot(vx, vy);
  const k = d > 0 ? baseOldD(d) / d : 1;
  return { x: OLD_OFF + (cx - BASE_OFF) / TS + vx * k, y: OLD_OFF + (cy - BASE_OFF) / TS + vy * k };
}
// место из сохранения: сохранение помнит свою меру (geo, поле off, ширины колец ws) — другая мера
// переносится по долям. geo 1 — кольца по 200 (поле по умолчанию 2300); geo 2 — мера Б; geo 3 — с ws
function savedGeo(saved) {
  const ws = saved.geo >= 3 && Array.isArray(saved.ws) && saved.ws.length === RINGS && saved.ws.every(w => w > 0) ? saved.ws : RING_BASE;
  const edge = cum(ws);
  return geoOf(saved.off || edge[RINGS] + FIRE_W + EDGE_BAND, edge);
}
export const sameMeasure = (saved = {}) => saved.geo >= 2 && sameGeo(savedGeo(saved), CUR_G);   // сохранение — в нынешней мере
export function fromSave(x, y, saved = {}) {
  if (!(saved.geo >= 2)) return fromOldGeo(x, y, saved.off || 2300);
  const G = savedGeo(saved);
  return sameGeo(G, CUR_G) ? { x, y } : mapGeo(x, y, G, CUR_G);
}

// площадь кольца n (скруглённый прямоугольник вокруг городка). Заполнение по площади (рощи, поля,
// ткань) держит густоту меры Б: в ней оно поредело против колец по 200 во столько раз, во сколько
// кольцо стало просторнее (RING_GROW, weave/SCALE.md §8). Кольца шире меры Б — земли больше, а рощ,
// полей и ткани на кадр столько же (§10)
const ringArea = (W, H, d0, d1) => 2 * (W + H) * (d1 - d0) + Math.PI * (d1 * d1 - d0 * d0);
export const RING_GROW = RING_BASE.map((w, i) => ringArea(TOWN.x1 - TOWN.x0, TOWN.y1 - TOWN.y0, BASE_EDGE[i], BASE_EDGE[i + 1])
  / ringArea(OLD_TW, OLD_TH, i * OLD_RW, (i + 1) * OLD_RW));
export const thinAt = n => (n >= 1 && n <= RINGS ? 1 / RING_GROW[n - 1] : 1);
// во сколько раз кольцо n меры Б шире кольца в 200: что стоит вдоль линии поперёк кольца (дорога, река), держит шаг меры Б
export const stretchAt = n => (n >= 1 && n <= RINGS ? RING_BASE[n - 1] / OLD_RW : 1);
// во сколько раз кольцо n просторнее, чем в мере Б: что считано «столько-то на клетку» (приметы), растёт во столько же
export const RING_AREA_K = RING_BASE.map((w, i) => ringArea(TOWN.x1 - TOWN.x0, TOWN.y1 - TOWN.y0, RING_EDGE[i], RING_EDGE[i + 1])
  / ringArea(TOWN.x1 - TOWN.x0, TOWN.y1 - TOWN.y0, BASE_EDGE[i], BASE_EDGE[i + 1]));
export const areaK = n => (n >= 1 && n <= RINGS ? RING_AREA_K[n - 1] : 1);
