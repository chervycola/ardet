// ═══════════════════════════════════════
// ОГОНЬ КОЛЬЦА ВБЛИЗИ — край диска горит сплошной стеной низкого пламени на чёрной гари («Жар ровный, без щели»). Здесь — где стоит
// каждый язык и какого он роста; шевелит и рисует их рисовальщик (render.js, FLAME_VS): на кадре ничего не пересобирается.
// Три ряда поперёк гари и стенки вдоль прохода (rimgeo.js). У мест костров прежней игры (W.fireSites) стена выше, между ними ниже.
// Места языков считаются от самой кромки, а не от середины сцены: мир дособрался — пламя стоит там же. До FULL от середины — в полную
// силу, дальше реже и шире, к REACH сходит на нет; ещё дальше огонь — точки W.fireSites (rimCovers — где они не нужны) и нитка на
// горизонте (render.js rimFar).
// Проход (edge.js): огонь ложится там, где fall > 0, — в самом проходе целиком, у W за спиной ниже обычного; на его месте угли.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { RINGS_D, FIRE_W, townDist, warpedDist, rimPoint, rimPerim, rimFrac } from '../src/world/disc.js';
import { fireSites } from '../src/render/fireRing.js';
import { OUTER, GATE_HALF, GATE_PTS, gateAt } from './rimgeo.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (a, b, c = 0) => { let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// N — чисел на язык; FULL, REACH — до какой дали от середины полная сила и до какой языки вообще есть; WALK — докуда идущий доходит от
// середины, пока мир не дособрался (main.js RECENTER): до неё языки реже немного — на них смотрят и вблизи; FALL — от оси прохода до
// места, где огонь уже не ложится; LIGHT — за сколько единиц огонь светит идущему
export const RIMF = { N: 8, MAX: 2600, FULL: 1400, WALK: 2430, REACH: 3300, FALL: 110, LIGHT: 420 };
// вид языка: целая часть — что это, дробная — куда «наружу» (доля круга, от оси X к оси Z)
export const KIND = { ROW: 0, WALL: 3, EMBER: 4 };       // 0, 1, 2 — ряды; 3 — стенка прохода; 4 — угли: на земле прохода (fall 1 — видны, когда огонь лёг) и у подошвы стены (fall 0 — всегда)
// подошва: редкие угли перед первым рядом и за последним — огонь не обрезан по земле начисто. IN, OUT — глубина от начала гари, STEP — через сколько единиц,
// SHARE — какая доля мест занята, NEAR — до какой дали от идущего (дальше их не видно), MAX — своя мера: языков они не вытесняют
export const FOOT = { IN: [8.6, 13.5], OUT: [FIRE_W - 9, FIRE_W - 3], STEP: 8, SHARE: 0.58, NEAR: 820, MAX: 300 };
// ряды: OFF — глубина от начала гари, ZIG — на сколько языки стоят вперёд и назад через одного (соседние не спорят, кто ближе),
// R — полуширина от мелкого до крупного (шаг — по ней: языки заходят друг за друга вполовину), H — рост, TOP — рост у места костра
export const ROWS = [
  { OFF: 17, ZIG: 2.4, R: [3.5, 7.4], H: [11, 18], TOP: 25 },
  { OFF: 60, ZIG: 3, R: [4.4, 9], H: [11, 18], TOP: 30 },
  { OFF: 130, ZIG: 3.4, R: [4.8, 9], H: [8, 13], TOP: 19 },
];
// гарь бугристая (у юга до девяти единиц на четырёх шагах): STEP — с какого перепада поперёк ряд встаёт на одну сторону; верх стены
// ровнее земли: по скольким единицам соседей (OVER), на сколько язык выше (UP) и во сколько раз ниже (LOW)
const LEVEL = { STEP: 3, OVER: 22, UP: 9, LOW: 0.72 };
const WALL = { OFF: 7.5, ZIG: 2, R: [3.8, 7], H: [20, 27] };
const TAU = Math.PI * 2, DM = RINGS_D + FIRE_W / 2, PERIM = rimPerim(DM);
const SEGS = Math.round(PERIM / 96), SEG = PERIM / SEGS;                      // кромка поделена на отрезки: у каждого свои языки

// точка на глубине want напротив места s обхода: от ровного обхода по нормали до рваной кромки (warpedDist). t — с чего начать
function onRim(s, want, t = want - DM) {
  const p = rimPoint(s, DM); let a = want - DM - 90, b = want - DM + 90, t0 = 0, e0 = 0;
  for (let k = 0; k < 16; k++) {
    if (!(t > a && t < b)) t = (a + b) / 2;
    const e = warpedDist(p.x + p.nx * t, p.y + p.ny * t) - want;
    if (Math.abs(e) < 0.004) break;
    if (e < 0) a = t; else b = t;
    const g = k ? clamp((e - e0) / (t - t0), 0.2, 2.2) : 1;
    t0 = t; e0 = e; t -= e / g;
  }
  return { x: p.x + p.nx * t, y: p.y + p.ny * t, nx: p.nx, ny: p.ny, t };
}
// гладкая волна по обходу, 0…1: n узлов на весь круг
function wave(s, n, salt) { const u = (s / PERIM - Math.floor(s / PERIM)) * n, i = Math.floor(u); return lerp(hash(i % n, salt, 7), hash((i + 1) % n, salt, 7), smooth(u - i)); }
const WIDE = Math.round(PERIM / 88), SHORT = Math.round(PERIM / 27);
const turn = (x, y) => Math.min(0.9999, (Math.atan2(y, x) / TAU + 1) % 1);

// насколько огонь в точке ложится, когда проход открыт: в проходе — целиком, к FALL единицам от оси — нет
const GX = GATE_PTS.map(p => p.x), GY = GATE_PTS.map(p => p.y);
const GBOX = [Math.min(...GX) - RIMF.FALL, Math.max(...GX) + RIMF.FALL, Math.min(...GY) - RIMF.FALL, Math.max(...GY) + RIMF.FALL];
const byGate = (x, y) => (x > GBOX[0] && x < GBOX[1] && y > GBOX[2] && y < GBOX[3] ? gateAt(x, y).d : Infinity);
export const fallAt = (x, y) => { const g = byGate(x, y); return g >= RIMF.FALL ? 0 : 1 - Math.pow(smooth((g - GATE_HALF - 4) / (RIMF.FALL - GATE_HALF - 4)), 1.4); };

// языки одного отрезка кромки: ряд ri, реже и шире в m раз. Отрезок считается раз и помнится: идущий вдоль кромки досчитывает только новые
const memo = new Map(), SITES = [];
function strip(k, ri, m) {
  const key = k * 64 + ri * 16 + Math.round(m * 4), got = memo.get(key); if (got) return got;
  if (!SITES.length) SITES.push(...fireSites.map(f => rimFrac(f.x, f.y, DM) * PERIM));
  const tall = s => { let b = 0; for (const q of SITES) { let d = Math.abs(q - s); d = Math.min(d, PERIM - d); if (d < 150) b = Math.max(b, Math.exp(-(d * d) / 2700)); } return b; };
  const r = ROWS[ri], want = RINGS_D + r.OFF, M = 24, q = [], out = []; let L = 0, t;
  // кромка рваная: шаг — по её настоящей длине
  for (let j = 0; j <= M; j++) { const s = (k + j / M) * SEG, p = onRim(s, want, t); t = p.t; if (j) L += Math.hypot(p.x - q[j - 1].x, p.y - q[j - 1].y); q.push({ x: p.x, y: p.y, s, t, L }); }
  // крупные языки вперемешку с мелкими; между соседями — половина их полуширин, всё вместе — ровно на длину отрезка
  const mid = (r.R[0] + (r.R[1] - r.R[0]) * 0.37) * m, n = Math.max(2, Math.round(L / mid)), big = i => Math.pow(hash(k * 64 + i, ri, 5), 1.7), wide = i => lerp(r.R[0], r.R[1], big(i)) * m;
  let sum = 0; const pos = []; for (let i = 0; i < n; i++) { sum += wide(i) / 2; pos.push(sum); sum += wide(i) / 2; }
  for (let i = 0, j = 1; i < n; i++) {
    const h = c => hash(k * 64 + i, ri, c), a = pos[i] * L / sum, u0 = big(i);
    while (j < M && q[j].L < a) j++;
    const A = q[j - 1], B = q[j], u = (a - A.L) / (B.L - A.L || 1), s = lerp(A.s, B.s, u), p = onRim(s, want, lerp(A.t, B.t, u));
    // вперёд и назад (z) — по нормали самой кромки (ex, ey): у крутого изгиба шаг по радиусу разорвал бы ряд. Глубина — в пределах ZIG
    const l = Math.hypot(B.x - A.x, B.y - A.y) || 1; let ex = -(B.y - A.y) / l, ey = (B.x - A.x) / l; if (ex * p.nx + ey * p.ny < 0) { ex = -ex; ey = -ey; }
    const steep = Math.max(1, (warpedDist(p.x + ex * 2, p.y + ey * 2) - want) / 2, (want - warpedDist(p.x - ex * 2, p.y - ey * 2)) / 2), z = (i % 2 ? 1 : -1) * r.ZIG * (0.7 + 0.3 * h(2)) / steep;
    // рост: медленная волна вдоль кромки и зубцы — крупный язык выше; у места костра стена поднимается
    const b = tall(s), w = 0.42 * wave(s, WIDE, 1) + 0.13 * wave(s, SHORT, 2) + 0.35 * u0 + 0.25 * h(3), H = lerp(r.H[0], r.H[1], clamp(1.45 * w - 0.2, 0, 1));
    out.push({ x: p.x, y: p.y, ex, ey, z, H: lerp(H, r.TOP * (0.72 + 0.16 * u0 + 0.12 * h(4)), b), R: wide(i) * (1 + 0.12 * b), seed: h(6), kind: KIND.ROW + ri + turn(p.nx, p.ny) });
  }
  if (memo.size > 1200) memo.clear();
  memo.set(key, out);
  return out;
}

// где языки отрезка встают на этой земле: на ровном соседи стоят вперебивку; на откосе «вперёд» и «назад» — разные полки, и ряд рвался бы
// на отдельные костры: там все встают на одну сторону, к смотрящему, — первые два ряда внутрь, третий наружу. Помнится, пока сцена та же
let placed = { ground: null, cx: 0, cy: 0, map: new Map() };
function stand(list, ri, ground) {
  const got = placed.map.get(list); if (got) return got;
  const out = list.map(q => {
    const a = Math.abs(q.z), h = z => ground(q.x + q.ex * z, q.y + q.ey * z), z = Math.abs(h(a) - h(-a)) > LEVEL.STEP ? (ri === 2 ? a : -a) * (q.z > 0 ? 1 : 0.5) : q.z, x = q.x + q.ex * z, y = q.y + q.ey * z;
    return { q, x, y, Y: ground(x, y), fall: fallAt(x, y) };
  });
  placed.map.set(list, out);
  return out;
}

let cover = null;                                         // где сейчас стоят языки: середина и даль — для точек огня вдали
// языки вокруг середины сцены (cx, cy); ground(x, y) — высота земли. Отдаёт по N чисел на язык: X, Y, Z, рост, полуширина у земли, зерно
// 0…1, fall 0…1, вид (KIND). at — откуда мерить даль, если идущий ушёл от середины (main.js тогда зовёт ещё раз): места языков от этого
// не меняются, только где они гуще
export function rimFlames({ cx, cy, ground, at = null }) {
  const [fx, fy] = at || [cx, cy];
  cover = null;
  if (placed.ground !== ground || placed.cx !== cx || placed.cy !== cy) placed = { ground, cx, cy, map: new Map() };
  if (Math.abs(townDist(fx, fy) - DM) - 150 > RIMF.REACH) return new Float32Array(0);
  const out = [], put = (x, y, H, R, seed, fall, kind, Y = ground(x, y)) => out.push(x - cx, Y, y - cy, H, R, seed, fall, kind);
  // отрезки кромки — от ближнего к идущему в обе стороны, пока не кончится даль
  const k0 = Math.floor(rimFrac(fx, fy, DM) * SEGS), segs = [];
  for (const dir of [1, -1]) for (let j = dir > 0 ? 0 : 1; j < SEGS / 2; j++) {
    const k = ((k0 + dir * j) % SEGS + SEGS) % SEGS, m = rimPoint((k + 0.5) * SEG, DM), d = Math.hypot(m.x - fx, m.y - fy);
    if (d > RIMF.REACH) break;
    segs.push({ k, d, o: dir * j });
  }
  segs.sort((a, b) => a.o - b.o);
  for (let ri = 0; ri < ROWS.length; ri++) {
    const row = [];
    for (const { k, d } of segs) {
      const m = d < RIMF.FULL + 70 ? 1 : d < RIMF.WALK ? 1.5 : 3.4;            // во сколько раз реже и шире
      if (m > 3 && ri === 2) continue;                                       // третий ряд издали за вторым не виден
      const far = 1 - smooth((d - RIMF.REACH + 750) / 700); if (far < 0.05) continue;
      for (const p of stand(strip(k, ri, m), ri, ground)) row.push({ ...p, far });
    }
    // и верх стены ведём ровнее земли: в яме язык выше, на гребне ниже — от среднего по соседям
    row.forEach(({ q, far, x, y, Y, fall }, i) => {
      let sum = 0, n = 0; for (const dir of [-1, 1]) for (let j = i + (dir > 0 ? 0 : -1); row[j] && Math.hypot(row[j].x - x, row[j].y - y) < LEVEL.OVER; j += dir) { sum += row[j].Y; n++; }
      put(x, y, clamp(q.H + sum / n - Y, q.H * LEVEL.LOW, Math.min(q.H + LEVEL.UP, 30)) * far, q.R, q.seed, fall, q.kind, Y);
    });
  }
  if (Math.hypot(GX[24] - fx, GY[24] - fy) < 2050) for (const q of gate()) put(...q);
  const N = RIMF.N; let data = Float32Array.from(out);
  if (data.length > RIMF.MAX * N) {                                          // больше меры — уходят самые дальние
    const ix = Array.from({ length: data.length / N }, (_, i) => i), dist = ix.map(i => Math.hypot(data[i * N] + cx - fx, data[i * N + 2] + cy - fy));
    const keep = new Set(ix.sort((a, b) => dist[a] - dist[b]).slice(0, RIMF.MAX));
    data = data.filter((_, i) => keep.has(Math.floor(i / N)));
  }
  const foot = footEmbers(segs, cx, cy, ground); if (foot.length) { const all = new Float32Array(data.length + foot.length); all.set(data); all.set(foot, data.length); data = all; }
  if (data.length) cover = { x: fx, y: fy, r: RIMF.REACH - 380 };
  return data;
}

// угли у подошвы: от ближних к идущему отрезков кромки, с обеих сторон огня; в проходе — свои (gate)
function footEmbers(segs, cx, cy, ground) {
  const out = [];
  for (const { k, d } of [...segs].sort((a, b) => a.d - b.d)) {
    if (d > FOOT.NEAR || out.length >= FOOT.MAX * RIMF.N) break;
    for (const [e, at] of [[0, FOOT.IN], [1, FOOT.OUT]]) for (let j = 0, n = Math.round(SEG / FOOT.STEP); j < n; j++) {
      const h = c => hash(k * 40 + j, e, 60 + c); if (h(1) > FOOT.SHARE) continue;
      const p = onRim((k + (j + h(2)) / n) * SEG, RINGS_D + lerp(at[0], at[1], h(3))); if (byGate(p.x, p.y) < GATE_HALF + 6) continue;
      out.push(p.x - cx, ground(p.x, p.y), p.y - cy, 0.55 + 0.45 * h(4), 2.2 + 2.6 * h(5), h(6), 0, KIND.EMBER + turn(p.nx, p.ny));
    }
  }
  return out.slice(0, FOOT.MAX * RIMF.N);
}

// проход: стенки по обе стороны оси — по плечо и выше; угли по его земле (видны, когда огонь лёг). Считается раз
let gateList = null;
function gate() {
  if (gateList) return gateList;
  const list = [], put = (...q) => list.push(q);
  const LEN = GATE_PTS[GATE_PTS.length - 1].s;
  const axis = a => { let i = 1; while (i < GATE_PTS.length - 1 && GATE_PTS[i].s < a) i++; const p = GATE_PTS[i - 1], q = GATE_PTS[i], u = (a - p.s) / (q.s - p.s); return [lerp(p.x, q.x, u), lerp(p.y, q.y, u)]; };   // за концом оси — прямо, как шла
  const along = a => { const p = axis(a - 10), q = axis(a + 10), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  for (const side of [-1, 1]) {
    let was = null, i = 0; const wide = i => lerp(WALL.R[0], WALL.R[1], Math.pow(hash(i, side, 25), 1.4));
    for (let a = 0; a <= LEN + 40; a += 0.8) {
      const [ax, ay] = axis(a), [tx, ty] = along(a), h = c => hash(i, side, 20 + c), g = GATE_HALF + WALL.OFF + (i % 2 ? WALL.ZIG : -WALL.ZIG);
      let x = ax - ty * side * g, y = ay + tx * side * g;
      const n = gateAt(x, y), lack = GATE_HALF + 4 - n.d;                     // на изгибе ось бывает ближе: стенка отступает
      if (lack > 0) { x += (x - n.x) / n.d * lack; y += (y - n.y) / n.d * lack; }
      const wd = warpedDist(x, y);
      if (wd < RINGS_D + 14 || wd > OUTER - 4) continue;
      if (was && Math.hypot(x - was[0], y - was[1]) < (wide(i) + wide(i - 1)) * 0.5) continue;
      put(x, y, lerp(WALL.H[0], WALL.H[1], 0.4 * wave(a * 3.1, SHORT, 9) + 0.35 * h(3) + 0.25 * (wide(i) - WALL.R[0]) / (WALL.R[1] - WALL.R[0])), wide(i), h(6), 0, KIND.WALL + turn(tx, ty));
      was = [x, y]; i++;
    }
  }
  for (let a = 0, i = 0; a <= LEN + 40; a += 2.4, i++) {
    const [tx, ty] = along(a), h = c => hash(i, 5, 40 + c), g = (h(1) * 2 - 1) * (GATE_HALF + 2), [ax, ay] = axis(a), x = ax - ty * g, y = ay + tx * g, wd = warpedDist(x, y) - RINGS_D;
    if (wd < 9 || wd > FIRE_W - 14) continue;
    const near = Math.min(...ROWS.map(r => Math.abs(wd - r.OFF - 6)));          // гуще там, где стоял ряд
    if (h(2) > (near < 15 ? 0.95 : 0.4)) continue;
    put(x, y, 0.7 + 0.5 * h(3), 3.5 + 3 * h(4), h(5), 1, KIND.EMBER + turn(tx, ty));
  }
  return (gateList = list);
}

// у этой точки кромки уже стоят языки: точку огня там не ставят (main.js warmPoints)
export const rimCovers = (x, y) => !!cover && Math.hypot(x - cover.x, y - cover.y) < cover.r && Math.abs(warpedDist(x, y) - DM) < FIRE_W;

// свет стены рядом с идущим: до трёх огней (вид — как у костра W, main.js). Стоят по кромке через GAP и сменяются плавно: пятно света
// на земле не едет за ногами, а остаётся на месте. Глубина — та, где идущий: изнутри светит первый ряд, снаружи — третий
const GAP = PERIM / Math.round(PERIM / 150);
export function rimLights(x, y, { cx, cy, ground, open = 0 }) {
  const deep = warpedDist(x, y) - RINGS_D, out = [];
  if (deep < -RIMF.LIGHT || deep > FIRE_W + RIMF.LIGHT) return out;
  const s = rimFrac(x, y, DM) * PERIM, k0 = Math.round(s / GAP), want = RINGS_D + clamp(deep, ROWS[0].OFF + 4, ROWS[2].OFF);
  for (let j = -1; j <= 1; j++) {
    const sk = (k0 + j) * GAP, p = onRim(sk, want), d = Math.hypot(p.x - x, p.y - y);
    let k = smooth(1.5 - Math.abs(s - sk) / GAP) * smooth((RIMF.LIGHT - d) / 200);
    k *= 1 - 0.65 * open * fallAt(p.x, p.y);                                 // огонь лёг — остались угли: свет слабее
    if (k > 0.02) out.push({ X: p.x - cx, Y: ground(p.x, p.y) + 13, Z: p.y - cy, r: 170, k: 0.42 * k, warm: true, breath: 0.2, ph: hash((k0 + j + 4096) & 4095, 3, 5), flicker: 0.08, fire: true });
  }
  return out;
}

// пламя расступается перед идущим: он возвращается снаружи («назад — всегда») или рассвет застал его в проходе и огонь встаёт вокруг.
// edge — состояние края (edge.js edgeStep), X, Z — где он в сцене; отдаёт F.flames.pass: [X, Z, k], k 0…1. Упёршемуся изнутри — нет
export function rimPass(edge, X, Z) {
  if (!edge) return null;
  const d = edge.cur - RINGS_D, k = smooth((FIRE_W + 44 - d) / 34) * (edge.out ? smooth((d + 2) / 13) : smooth((d - 10) / 8) * (1 - (edge.open || 0)));
  return k > 0.001 ? [X, Z, k] : null;
}
