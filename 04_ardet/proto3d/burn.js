// ═══════════════════════════════════════
// КОСТЁР РАСТЁТ — огонь городка медленно сжигает мир от середины (weave/BURN_2026-12-27.md). Слова автора 27.12: «пусть костёр
// расширяется с течением времени, по логике сжигая эпохи от безвременного городка до наших дней / но небыстро»; «костёр пусть пока остаётся
// после любых приключений, но идея с пропажей объектов актуальная»; «нужен обход колец всех и всей огромной карты во все стороны».
//   Где: по городку — кругом от костра; у кромки городка огонь стоит, пока не догорит весь городок; дальше — по кольцам эпох, от первого
//   к девятому, той же рваной кромкой, что у самих колец (disc.js warpedDist). Мера одна на всех — burnAt(x, y): сколько единиц пути
//   осталось огню; в городке меньше нуля, за ним — глубина колец. Точка сгорела, когда burnAt < фронта.
//   Когда: по наигранному времени (закрыл игру — огонь ждёт). Городок — четыре часа: сперва растёт только круг у самого костра, к концу
//   огонь идёт быстрее; каждая эпоха — ещё час.
//   Огонь не обгоняет странника: эпоха занимается, когда обойдена со всех пяти сторон. Обошёл всю карту — городок к возвращению догорел.
//   Костёр и W остаются всегда. Счёта, подсказок и слов об этом нет.
// Для снимков: ?burn=0…10 (0 — костёр как костёр, 1 — городок догорел, 1.5 — первая эпоха наполовину) или ?front= — сам фронт, ?burnspeed=60 — во столько раз
// быстрее, ?burn=new — начать заново (единственный, что память меняет), ?tour=last — обойдено всё, кроме юга первого кольца. Память браузера снимки не меняют.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { TOWN, RINGS, RINGS_D, RING_EDGE, RING_WS, warpedDist, rimPoint, rimPerim, rimFrac } from '../src/world/disc.js';
import { locations } from '../src/world/locations.js';
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CF = locations.find(l => l.id === 'campfire');
export const HEART = { x: CF.x + FIRE_PARTS.FX, y: CF.y + FIRE_PARTS.FY };                         // костёр городка: отсюда всё
// R0 — свой круг костра, его огонь и так держит; TOWN_H, RING_H — часов игры на городок и на эпоху; EASE — в городке сперва медленно;
// WOB — насколько кромка рваная: размах крупной волны и мелкой, единиц (вместе они гуляют положе самого луча — огонь нигде не перескакивает
// вперёд себя), и с какого расстояния от костра они в полную силу; LEAVE — за сколько единиц до огня съезжают жители; CELL — сколько
// единиц пути по кольцу с одной стороны, чтобы она считалась пройденной, а не задетой
export const BURN = { R0: 12, TOWN_H: 4, RING_H: 1, EASE: 1.8, WOB: [90, 22, 420], LEAVE: 140, CELL: 300 };
// самый дальний угол городка вместе с волной кромки: догорит он — догорел городок
export const REACH = Math.ceil(Math.max(...[[TOWN.x0, TOWN.y0], [TOWN.x1, TOWN.y0], [TOWN.x0, TOWN.y1], [TOWN.x1, TOWN.y1]].map(([x, y]) => Math.hypot(x - HEART.x, y - HEART.y))) + (BURN.WOB[0] + BURN.WOB[1]) / 2) + 1;
// TAIL — сколько ещё пути после девятой эпохи (ещё час): земля дальше не горит, там огонь края, а высокое у него догорает до своего остатка
export const F_MIN = -REACH + BURN.R0, TOWN_S = BURN.TOWN_H * 3600, RING_S = BURN.RING_H * 3600, TAIL = 900, F_END = RINGS_D + TAIL;

// ── где: сколько единиц пути осталось огню до точки ──
const gh = (ix, iy) => { const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453; return n - Math.floor(n); };
export function vnoise(x, y, cell) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = gh(gx, gy), b = gh(gx + 1, gy), c = gh(gx, gy + 1), d = gh(gx + 1, gy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// расстояние от костра с рваной кромкой: у костра — круг, дальше гуляет
const far = (x, y) => { const r = Math.hypot(x - HEART.x, y - HEART.y), k = Math.min(1, r / BURN.WOB[2]); return r + k * ((vnoise(x, y, 260) - 0.5) * BURN.WOB[0] + (vnoise(x * 2.3, y * 2.3, 260) - 0.5) * BURN.WOB[1]); };
export function burnAt(x, y) { const d = warpedDist(x, y); return d > RINGS_D ? 1e9 : d > 0 ? d : far(x, y) - REACH; }                  // за девятой эпохой — огонь края и пустошь: этот туда не идёт
// мера внутри одной вещи: она не рвётся на черте городка — задняя стена театра, что вышла за неё, горит вместе с театром, а не после ворот
export const burnIn = town => (town ? (x, y) => far(x, y) - REACH : (x, y) => Math.max(0, burnAt(x, y)));
// ── кромка: точка фронта F на месте u обхода (0…1). В городке u — угол от костра (0 — восток, по часовой на карте), за ним — доля обхода кольца.
// held — здесь огонь стоит у кромки городка и ждёт остальных; nx, ny — куда он идёт
const TAU = Math.PI * 2, WAVE = 240;                                                                 // WAVE — на сколько кромка кольца отходит от ровного обхода (disc.js warpedDist)
// первый от a корень f на отрезке [a, b]: шагом h до перемены знака, дальше — пополам и по хорде
function root(f, a, b, h) {
  let t0 = a, e0 = f(a); if (e0 >= 0) return a;
  for (let t = a + h; ; t += h) { const u = Math.min(t, b), e = f(u); if (e >= 0) { let lo = t0, hi = u, el = e0, eh = e; for (let k = 0; k < 12 && hi - lo > 0.02; k++) { const m = k % 3 === 2 ? (lo + hi) / 2 : lo + (hi - lo) * clamp(-el / (eh - el), 0.05, 0.95), em = f(m); if (em < 0) { lo = m; el = em; } else { hi = m; eh = em; } } return (lo + hi) / 2; } if (u >= b) return b; t0 = u; e0 = e; }
}
const border = (cx, sy) => Math.min(cx > 1e-9 ? (TOWN.x1 - HEART.x) / cx : cx < -1e-9 ? (TOWN.x0 - HEART.x) / cx : 1e9, sy > 1e-9 ? (TOWN.y1 - HEART.y) / sy : sy < -1e-9 ? (TOWN.y0 - HEART.y) / sy : 1e9);
export function frontAt(u, F) {
  if (F < 0) {
    const c = Math.cos(u * TAU), s = Math.sin(u * TAU), q = F + REACH, b = border(c, s), w = (BURN.WOB[0] + BURN.WOB[1]) / 2 * Math.min(1, (q + 60) / BURN.WOB[2]);
    let r = q - w >= b ? b : root(t => far(HEART.x + c * t, HEART.y + s * t) - q, Math.max(0, q - w), Math.min(b, q + w + 1), 30);
    const held = r >= b - 0.03; if (held) r = b;
    return { x: HEART.x + c * r, y: HEART.y + s * r, nx: c, ny: s, r, held };
  }
  const p = rimPoint(u * rimPerim(F), F), w = Math.min(F, WAVE), t = root(q => warpedDist(p.x + p.nx * q, p.y + p.ny * q) - F, -w, WAVE, 45);
  return { x: p.x + p.nx * t, y: p.y + p.ny * t, nx: p.nx, ny: p.ny, r: F, held: false };
}
// длина кромки — мера обхода, единиц
export const frontLen = F => (F < 0 ? TAU * Math.max(BURN.R0, Math.min(F + REACH, REACH)) : rimPerim(F));
// место обхода против точки. Огонь уже за воротами, а точка ещё в городке — против ближайшей его стороны: из городка огонь видно, как и снаружи
export const inTown = (x, y) => x >= TOWN.x0 && x <= TOWN.x1 && y >= TOWN.y0 && y <= TOWN.y1;
// frontSides — [место, вес] каждой стороны, что рядом: у угла городка светят обе, и ни одна не гаснет скачком
export function frontSides(x, y, F, near = 120) {
  if (F < 0) return [[(Math.atan2(y - HEART.y, x - HEART.x) / TAU + 1) % 1, 1]];
  if (!inTown(x, y)) return [[rimFrac(x, y, F), 1]];
  const L = [[x - TOWN.x0, TOWN.x0 - 1, y], [TOWN.x1 - x, TOWN.x1 + 1, y], [y - TOWN.y0, x, TOWN.y0 - 1], [TOWN.y1 - y, x, TOWN.y1 + 1]].sort((a, b) => a[0] - b[0]);
  return L.filter(q => q[0] < L[0][0] + near).map(q => [rimFrac(q[1], q[2], F), 1 - (q[0] - L[0][0]) / near]);
}
export const frontU = (x, y, F) => frontSides(x, y, F)[0][0];
// ── когда: наигранные секунды огня → фронт, и обратно ──
export function frontOf(t) {
  if (t <= 0) return F_MIN;
  if (t < TOWN_S) return F_MIN - F_MIN * Math.pow(t / TOWN_S, BURN.EASE);
  const k = (t - TOWN_S) / RING_S, n = Math.floor(k);
  return n >= RINGS ? Math.min(F_END, RINGS_D + (k - RINGS) * TAIL) : RING_EDGE[n] + (k - n) * RING_WS[n];
}
export function timeOf(F) {
  if (F <= F_MIN) return 0;
  if (F < 0) return TOWN_S * Math.pow((F - F_MIN) / -F_MIN, 1 / BURN.EASE);
  if (F >= RINGS_D) return TOWN_S + RING_S * (RINGS + clamp((F - RINGS_D) / TAIL, 0, 1));
  let n = 0; while (n < RINGS - 1 && F >= RING_EDGE[n + 1]) n++;
  return TOWN_S + RING_S * (n + clamp((F - RING_EDGE[n]) / RING_WS[n], 0, 1));
}
// снимок: 0 — костёр, 1 — городок догорел, n + 1 — догорело кольцо n
export const frontStage = k => (k >= RINGS + 1 ? F_END : k <= 1 ? F_MIN * (1 - clamp(k, 0, 1)) : RING_EDGE[Math.min(RINGS, Math.floor(k - 1))] + (k - 1 - Math.floor(k - 1)) * (RING_WS[Math.floor(k - 1)] || 0));

// ── обход: девять колец с пяти сторон ──
export const SIDES = ['south', 'east', 'north', 'west', 'plain'];
export const cellKey = (ring, side) => ring + ':' + side;
export const CELLS = Array.from({ length: RINGS }, (_, k) => SIDES.map(s => cellKey(k + 1, s))).flat();
const CELL_SET = new Set(CELLS);
// сколько колец подряд, считая от городка, обойдено со всех сторон: дальше огонь не идёт
export function ringsWalked(cells) { let n = 0; while (n < RINGS && SIDES.every(s => cells.has(cellKey(n + 1, s)))) n++; return n; }
export const limitOf = cells => { const n = ringsWalked(cells); return n >= RINGS ? F_END : RING_EDGE[n]; };

// ── память: наигранное огнём время, пройденные стороны, что остаётся стоять, просыпался ли уже в сгоревшем доме ──
// kept — «осмотренное остаётся» (канон 16.11): место осмотрели до огня — его целая вещь стоит на пепелище сразу; вещь поднялась из груды под
// неподвижным взглядом (ruins.js) — тоже остаётся, и в следующий раз
const KEY = 'ardet3d_burn', END = TOWN_S + (RINGS + 1) * RING_S;
// way — сколько пути уже пройдено по стороне, что ещё не засчитана: закрыл игру — не начинать сначала
export const burnMem = { t: 0, cells: new Set(), kept: new Set(), woke: false, way: new Map() };
const pick = d => { const o = d && typeof d === 'object' ? d : {}, arr = a => (Array.isArray(a) ? a.filter(q => typeof q === 'string') : []); return { t: Number.isFinite(o.t) && o.t > 0 ? Math.min(o.t, END) : 0, cells: arr(o.cells).filter(q => CELL_SET.has(q)), kept: arr(o.kept), woke: o.woke === true, way: Object.entries(o.way && typeof o.way === 'object' && !Array.isArray(o.way) ? o.way : {}).filter(([k, v]) => CELL_SET.has(k) && Number.isFinite(v) && v > 0).map(([k, v]) => [k, Math.min(v, BURN.CELL - 1)]) }; };
export function loadBurn(d) { const o = pick(d); burnMem.t = o.t; burnMem.cells = new Set(o.cells); burnMem.kept = new Set(o.kept); burnMem.woke = o.woke; burnMem.way = new Map(o.way); }
let burnQ = null, speedQ = 1, tourQ = false;
const shot = () => burnQ !== null || tourQ || speedQ !== 1;                                             // снимок — в память ни слова
// две вкладки не стирают друг друга: из того, что лежит, и того, что здесь, пишется большее — огонь назад не ходит. fresh — начать заново (?burn=new)
export function saveBurn(fresh = false) {
  if (shot()) return;
  try {
    let o = null; if (!fresh) { try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } }
    const p = pick(o), cells = new Set([...p.cells, ...burnMem.cells]), way = {}; for (const [k, v] of [...p.way, ...burnMem.way]) if (!cells.has(k)) way[k] = Math.round(Math.max(way[k] || 0, v));
    localStorage.setItem(KEY, JSON.stringify({ t: Math.round(Math.max(p.t, burnMem.t)), cells: [...cells], kept: [...new Set([...p.kept, ...burnMem.kept])], woke: p.woke || burnMem.woke, way }));
  } catch (e) { /* не помнится */ }
}
try { loadBurn(JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'null')); } catch (e) { /* не помнится */ }
// game — лист игры; проба без флагов — целый мир, как всегда: огонь растёт только в игре
export function burnFlags(Q, game = true) {
  if (Q.get('burn') === 'new') { loadBurn(null); burnQ = null; tourQ = false; speedQ = 1; saveBurn(true); return; }        // ?burn=new — забыть всё: костёр снова просто костёр
  const b = Q.get('burn'), v = Q.get('burnspeed'), t = Q.get('town');
  const f = Q.get('front'); burnQ = f !== null && f !== '' && Number.isFinite(+f) ? clamp(+f, F_MIN, F_END) : b !== null && b !== '' && Number.isFinite(+b) ? frontStage(clamp(+b, 0, RINGS + 1)) : t === 'ruins' ? 0 : t === 'whole' || (!game && v === null && !Q.get('tour')) ? F_MIN : null;
  speedQ = v !== null && +v > 0 ? +v : 1; tourQ = Q.get('tour') === 'last';
  if (tourQ) burnMem.cells = new Set(CELLS.filter(k => k !== cellKey(1, 'south')));
}

// фронт сейчас; есть ли что показать (первые минуты костёр — просто костёр); обошёл всё
export const burnNow = () => (burnQ !== null ? burnQ : frontOf(burnMem.t));
export const burnsAt = F => F > F_MIN + 0.5;
// докуда огню сейчас можно: у снимка (?front=, ?burn=) края нет
export const limitNow = () => (burnQ !== null ? Infinity : limitOf(burnMem.cells));
export const allWalked = () => burnMem.cells.size === CELLS.length;
// время идёт — только наигранное: огонь стоит у кромки непройденной эпохи. Обошёл всю карту — огонь догоняет: городок догорает за время обратной
// дороги (HURRY — во сколько раз быстрее). save — раз в SAVE секунд. Отдаёт фронт
export const HURRY = 60, SAVE = 20;
export const burnRate = () => Math.max(speedQ, allWalked() && burnMem.t < TOWN_S ? HURRY : 1);
// сколько настоящих секунд огню до фронта F
export const secsTo = F => (F === Infinity || burnQ !== null ? Infinity : (timeOf(F) - burnMem.t) / burnRate());
let unsaved = 0;
export function burnTick(dt) {
  if (burnQ !== null || !(dt > 0)) return burnNow();
  const top = timeOf(limitOf(burnMem.cells)); if (burnMem.t >= top) return burnNow();
  burnMem.t = Math.min(top, burnMem.t + dt * burnRate());
  if ((unsaved += dt) >= SAVE) { unsaved = 0; saveBurn(); }
  return burnNow();
}
// на сколько пути огня вперёд сцене собирать и целое, и сгоревшее: столько огонь пройдёт за четверть часа с небольшим — реже этого мир ради него не
// пересобирается. У непройденной эпохи огонь стоит — и дальше её кромки знать нечего
export function aheadOf(F) {
  if (burnQ !== null) return 420;
  const rate = Math.max(speedQ, allWalked() && F < 0 ? HURRY : 1), top = limitOf(burnMem.cells);
  return clamp(Math.min(top, frontOf(Math.min(END, timeOf(F) + 1000 * rate))) - F, 45, 460);
}
// путь по кольцу с одной стороны: набрал CELL единиц — сторона пройдена. true — в тот миг, когда пройдена
export function walkCell(ring, side, step) {
  const k = cellKey(ring, side); if (!CELL_SET.has(k) || burnMem.cells.has(k) || !(step > 0)) return false;
  const d = (burnMem.way.get(k) || 0) + step; burnMem.way.set(k, d); if (d < BURN.CELL) return false;
  burnMem.way.delete(k); burnMem.cells.add(k); saveBurn(); return true;
}
export const noteKept = id => { if (burnMem.kept.has(id)) return; burnMem.kept.add(id); saveBurn(); };
export const noteWoke = () => { if (burnMem.woke) return; burnMem.woke = true; saveBurn(); };
export const _resetBurn = () => { loadBurn(null); burnQ = null; speedQ = 1; tourQ = false; unsaved = 0; };
