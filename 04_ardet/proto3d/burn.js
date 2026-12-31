// ═══════════════════════════════════════
// КОСТЁР РАСТЁТ — огонь городка медленно сжигает мир от середины (weave/BURN_2026-12-27.md). Слова автора 27.12: «пусть костёр
// расширяется с течением времени, по логике сжигая эпохи от безвременного городка до наших дней / но небыстро»; «костёр пусть пока остаётся
// после любых приключений, но идея с пропажей объектов актуальная»; «нужен обход колец всех и всей огромной карты во все стороны»;
// «по мере прохождения игры, чем дальше к новому времени и множеству падений в брейнрот»; «пусть когда игрок дойдет до последнего кольца…» — ниже.
//   Где: по городку — кругом от костра; дальше — по кольцам эпох, от первого к девятому, той же рваной кромкой, что у самих колец (disc.js warpedDist).
//   Мера одна на всех — burnAt(x, y): сколько пути осталось огню; в городке меньше нуля, за ним — глубина колец. Точка сгорела, когда burnAt < фронта.
//   Когда: «пусть когда игрок дойдет до последнего кольца и немного походит, вернувшись, огонь начнётся и только съест первые пару зданий». Пока странник не
//   ходил в последнее кольцо, костёр — просто костёр, и мир цел. Сходил и вернулся — ногами или упал — огонь вышел из ямы и ест дом №7 и каланчу; доел —
//   круг стоит и ждёт. Каждый следующий поход и каждое падение отдают ему ещё кусок (BITES). Дочиста городок сгорает, только когда карта обойдена: все
//   девять колец со всех пяти сторон, — и вернувшийся застаёт костёр, W и Сола среди развалин (слово автора 9.07 и 28.12). Дальше — эпоха за эпохой, и огонь
//   разгоняется: первая горит полчаса, девятая — минут пять; каждое падение торопит его там ещё. Закрыл игру — огонь ждёт.
//   Костёр, W и взошедший Сол остаются всегда. Счёта, подсказок и слов об этом нет.
// Для снимков: ?trips=1 — вернулся из последнего кольца в первый раз (?trips=2, 3, 4 — ещё раз и ещё); ?burn=0…10 (0 — костёр как костёр, 1 — городок догорел, 1.5 — первая эпоха наполовину) или ?front= — сам фронт; ?tour=all — карта обойдена, огонь
// выходит из ямы сейчас; ?tour=last — обойдено всё, кроме юга первого кольца; ?burnspeed=4 — обойдена, и огонь вчетверо быстрее. Память браузера они не меняют.
// ?burn=new — забыть обход, огонь и падения: единственный, что память меняет.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
import { TOWN, RINGS, RINGS_D, RING_EDGE, RING_WS, warpedDist, rimPoint, rimPerim, rimFrac } from '../src/world/disc.js';
import { locations } from '../src/world/locations.js';
import { FIRE_PARTS } from '../src/sprites/locations/canon.js';
import { BITES, LANES, TOWN_R, REACH, pathOf, farOf, sideOf } from './burnpath.js';                         // путь огня по городку: куски и паузы между ними
export { BITES, REACH };
import { edgeMem, saveEdge } from './edge.js';                                                              // сколько раз странник упал за край

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CF = locations.find(l => l.id === 'campfire');
export const HEART = { x: CF.x + FIRE_PARTS.FX, y: CF.y + FIRE_PARTS.FY };                         // костёр городка: отсюда всё
// R0 — свой круг костра, его огонь и так держит; TOWN_H — часов игры на городок (при страннике), RING_H — на первую эпоху; RUSH — во сколько раз огонь у
// наших дней быстрее, чем у ворот городка (разгон плавный, ни на одной границе эпох шага нет); FALL — сколько прибавляет скорости за воротами каждое падение, FALLS —
// после скольких падений больше не прибавляет; AWAY — во сколько раз быстрее догорает
// городок, пока странника рядом нет; EASE — в городке сперва медленно;
// WOB — насколько кромка рваная: размах крупной волны и мелкой, единиц (вместе они гуляют положе самого луча — огонь нигде не перескакивает
// вперёд себя), и с какого расстояния от костра они в полную силу; LEAVE — за сколько единиц до огня съезжают жители; CELL — сколько
// единиц пути по кольцу с одной стороны, чтобы она считалась пройденной, а не задетой; столько же ходить по последнему кольцу, чтобы это был поход
export const BURN = { R0: 12, TOWN_H: 0.75, RING_H: 0.5, RUSH: 3.4, FALL: 0.25, FALLS: 8, AWAY: 8, EASE: 1.8, WOB: [90, 22, 420], LEAVE: 140, CELL: 300 };
export const farF = r => pathOf(r) - REACH;                                // farF — мера на дали r от костра
// TAIL — сколько ещё пути после девятой эпохи: земля дальше не горит, там огонь края, а высокое у него догорает до своего остатка
export const F_MIN = -REACH + BURN.R0, TOWN_S = BURN.TOWN_H * 3600, TAIL = 900, F_END = RINGS_D + TAIL;
// до какой меры огонь дойдёт после похода n и где он, когда странник вернулся; дальше четвёртого — всё то же
const biteOf = n => BITES[Math.min(n, BITES.length) - 1], biteLane = n => LANES[Math.min(n, BITES.length) - 1];
export const biteEnd = n => (n < 1 ? F_MIN : biteLane(n)[0] + biteLane(n)[1] + biteOf(n)[1] - REACH);
export const biteAt = n => { if (n < 1) return F_MIN; const k = Math.min(n, BITES.length) - 1, L = LANES[k - 1]; return (k ? L[0] + L[1] + L[2] : BURN.R0) + BITES[k][2] - REACH; };
// за воротами скорость растёт с каждой единицей пути: v = V0·e^(K·F). GROW — на сколько за единицу, V0 — у ворот, единиц в секунду
const GROW = Math.log(BURN.RUSH) / RINGS_D, V0 = (1 - Math.exp(-GROW * RING_EDGE[1])) / (GROW * BURN.RING_H * 3600);
const ringTime = F => (1 - Math.exp(-GROW * F)) / (GROW * V0), ringFront = t => -Math.log(1 - GROW * V0 * t) / GROW;
// BURNT_S — когда догорело всё; END — и ещё час после: ветер приносит мох и чистый песок и на последнюю эпоху
export const BURNT_S = TOWN_S + ringTime(F_END), END = BURNT_S + 3600;

// ── где: сколько единиц пути осталось огню до точки ──
const gh = (ix, iy) => { const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453; return n - Math.floor(n); };
export function vnoise(x, y, cell) {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = gh(gx, gy), b = gh(gx + 1, gy), c = gh(gx, gy + 1), d = gh(gx + 1, gy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// расстояние от костра с рваной кромкой: у костра — круг, дальше гуляет
const far = (x, y) => { const r = Math.hypot(x - HEART.x, y - HEART.y), k = Math.min(1, r / BURN.WOB[2]); return r + k * ((vnoise(x, y, 260) - 0.5) * BURN.WOB[0] + (vnoise(x * 2.3, y * 2.3, 260) - 0.5) * BURN.WOB[1]); };
const rawAt = (x, y) => { const d = warpedDist(x, y); return d > RINGS_D ? 1e9 : d > 0 ? d : far(x, y) - TOWN_R; }, ofRaw = q => (q < 0 ? farF(Math.max(0, q + TOWN_R)) : q);
// burnAt — мера вещи, landAt — мера земли: разница только на черте куска (burnpath.js sideOf). За девятой эпохой — огонь края и пустошь: этот туда не идёт
export const landAt = (x, y) => ofRaw(rawAt(x, y));
export const burnAt = (x, y) => { const q = rawAt(x, y); return q < 0 ? farF(sideOf(Math.max(0, q + TOWN_R))) : q; };
// мера внутри одной вещи: она не рвётся ни на черте городка — задняя стена театра, что вышла за неё, горит вместе с театром, а не после ворот, — ни там, где круг
// медлит: дом горит весь тем куском, на чьей земле стоит. laneOf — ряд вещи по её подошве (в кольцах — false), с ним и спрашивают меру
export const laneOf = (x, y) => { if (!inTown(x, y)) return false; const r = far(x, y); return pathOf(sideOf(r)) - r; };
export const burnIn = lane => (Number.isFinite(lane) ? (x, y) => far(x, y) + lane - REACH : (x, y) => Math.max(0, burnAt(x, y)));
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
    const c = Math.cos(u * TAU), s = Math.sin(u * TAU), q = farOf(F + REACH), b = border(c, s), w = (BURN.WOB[0] + BURN.WOB[1]) / 2 * Math.min(1, (q + 60) / BURN.WOB[2]);
    let r = q - w >= b ? b : root(t => far(HEART.x + c * t, HEART.y + s * t) - q, Math.max(0, q - w), Math.min(b, q + w + 1), 30);
    const held = r >= b - 0.03; if (held) r = b;
    return { x: HEART.x + c * r, y: HEART.y + s * r, nx: c, ny: s, r, held };
  }
  const p = rimPoint(u * rimPerim(F), F), w = Math.min(F, WAVE), t = root(q => warpedDist(p.x + p.nx * q, p.y + p.ny * q) - F, -w, WAVE, 45);
  return { x: p.x + p.nx * t, y: p.y + p.ny * t, nx: p.nx, ny: p.ny, r: F, held: false };
}
// длина кромки — мера обхода, единиц
export const frontLen = F => (F < 0 ? TAU * Math.max(BURN.R0, farOf(F + REACH)) : rimPerim(F));
// круг медлит, пока начатое догорает: 0 — идёт, 1 — стоит
export const restOf = F => { if (!(F < 0)) return 0; const p = F + REACH; for (const [q, sh, w] of LANES) if (w && p > q + sh && p < q + sh + w) return clamp(Math.min((p - q - sh) / 120, (q + sh + w - p) / 60), 0, 1); return 0; };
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
  return t >= BURNT_S ? F_END : ringFront(t - TOWN_S);
}
export function timeOf(F) {
  if (F <= F_MIN) return 0;
  if (F < 0) return TOWN_S * Math.pow((F - F_MIN) / -F_MIN, 1 / BURN.EASE);
  return F >= F_END ? BURNT_S : TOWN_S + ringTime(F);
}
// снимок: 0 — костёр, 1 — городок догорел, n + 1 — догорело кольцо n
export const frontStage = k => (k >= RINGS + 1 ? F_END : k <= 1 ? F_MIN * (1 - clamp(k, 0, 1)) : RING_EDGE[Math.min(RINGS, Math.floor(k - 1))] + (k - 1 - Math.floor(k - 1)) * (RING_WS[Math.floor(k - 1)] || 0));

// ── обход: девять колец с пяти сторон ──
export const SIDES = ['south', 'east', 'north', 'west', 'plain'];
export const cellKey = (ring, side) => ring + ':' + side;
export const CELLS = Array.from({ length: RINGS }, (_, k) => SIDES.map(s => cellKey(k + 1, s))).flat();
const CELL_SET = new Set(CELLS);

// ── память: пройденные стороны, наигранное огнём время, что остаётся стоять, просыпался ли уже в сгоревшем доме ──
// kept — «осмотренное остаётся» (канон 16.11): место осмотрели до огня — его целая вещь стоит на пепелище сразу; вещь поднялась из груды под
// неподвижным взглядом (ruins.js) — тоже остаётся, и в следующий раз
const KEY = 'ardet3d_burn', VER = 3;
// прежние записи: огонь остаётся там, где стоял. Первая — ещё без номера: в тот день городок горел и без обхода, четыре часа; вторая — полчаса, а эпохи — ровно по часу
const V1_S = 4 * 3600, V2_S = 1800;
const fromV1 = t => (t < V1_S ? t * V2_S / V1_S : t - V1_S + V2_S);
function fromV2(t) {
  if (t <= V2_S) return t > 0 ? timeOf(farF(BURN.R0 + (TOWN_R - BURN.R0) * Math.pow(t / V2_S, BURN.EASE))) : 0;
  const k = (t - V2_S) / 3600, n = Math.floor(k); return n > RINGS ? END : timeOf(n === RINGS ? RINGS_D + (k - n) * TAIL : RING_EDGE[n] + (k - n) * RING_WS[n]);
}
// way — сколько пути уже пройдено по стороне, что ещё не засчитана: закрыл игру — не начинать сначала; far — странник наверху и далеко от городка;
// trips — сколько раз ходил в последнее кольцо; out — сходил, а к костру ещё не вернулся (1 — далеко, 2 — уже у городка); trail — сколько прошёл по нему в этот раз
export const burnMem = { t: 0, cells: new Set(), kept: new Set(), woke: false, way: new Map(), far: false, trips: 0, out: 0, trail: 0, hand: 0 };   // hand — после которого похода уже доставал руку и видел в ней уголёк (ember.js)
const LAST = q => q.startsWith(RINGS + ':');
const pick = d => {
  const o = d && typeof d === 'object' ? d : {}, arr = a => (Array.isArray(a) ? a.filter(q => typeof q === 'string') : []), cells = [...new Set(arr(o.cells).filter(q => CELL_SET.has(q)))], all = cells.length === CELLS.length;
  let t = Number.isFinite(o.t) && o.t > 0 ? o.t : 0; if (o.v !== VER) t = fromV2(o.v === 2 ? t : fromV1(t));
  // записи, где о походах ещё не знали: горел городок только после обхода, а не обошёл — всё начнётся со следующего похода
  const trips = Number.isInteger(o.trips) && o.trips >= 0 ? o.trips : 0; if (o.v !== VER && !all) t = 0;
  return { t: Math.min(t, all ? END : timeOf(biteEnd(trips))), cells, kept: arr(o.kept), woke: (all || t > 0) && o.woke === true, trips, hand: Number.isInteger(o.hand) ? clamp(o.hand, 0, trips) : 0, out: trips && (o.out === 1 || o.out === 2) ? o.out : 0, trail: Number.isFinite(o.trail) ? clamp(o.trail, 0, BURN.CELL - 1) : 0, far: o.far === true, way: Object.entries(o.way && typeof o.way === 'object' && !Array.isArray(o.way) ? o.way : {}).filter(([k, v]) => CELL_SET.has(k) && Number.isFinite(v) && v > 0).map(([k, v]) => [k, Math.min(v, BURN.CELL - 1)]) };
};
export function loadBurn(d) { const o = pick(d); burnMem.t = o.t; burnMem.cells = new Set(o.cells); burnMem.kept = new Set(o.kept); burnMem.woke = o.woke; burnMem.far = o.far; burnMem.way = new Map(o.way); burnMem.trips = o.trips; burnMem.out = o.out; burnMem.trail = o.trail; burnMem.hand = o.hand; }
let burnQ = null, speedQ = null, tourQ = null, tripsQ = null, oldQ = false;
export const burnShot = () => burnQ !== null || tourQ !== null || speedQ !== null || tripsQ !== null; const shot = burnShot;                                             // снимок — в память ни слова
// две вкладки не стирают друг друга: из того, что лежит, и того, что здесь, пишется большее — огонь назад не ходит. Пройденное в другой вкладке — пройдено и
// здесь: закрыли карту вдвоём — огонь выходит в обеих. fresh — начать заново (?burn=new)
export function saveBurn(fresh = false) {
  if (shot() || before !== null) return;                                                       // за заглавной ещё ничего не случилось
  try {
    let o = null; if (!fresh) { try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } }
    const p = pick(o), cells = new Set([...p.cells, ...burnMem.cells]), way = {}; for (const [k, v] of [...p.way, ...burnMem.way]) if (!cells.has(k)) way[k] = Math.round(Math.max(way[k] || 0, v));
    burnMem.trips = Math.max(p.trips, burnMem.trips); burnMem.hand = Math.max(p.hand, burnMem.hand); burnMem.cells = cells; burnMem.way = new Map(Object.entries(way).map(([k, v]) => [k, Math.max(v, burnMem.way.get(k) || 0)]));
    localStorage.setItem(KEY, JSON.stringify({ v: VER, t: Math.round(Math.max(p.t, burnMem.t)), cells: [...cells], kept: [...new Set([...p.kept, ...burnMem.kept])], woke: p.woke || burnMem.woke, far: burnMem.far, trips: burnMem.trips, out: burnMem.out, trail: Math.round(burnMem.trail), hand: burnMem.hand, way }));
  } catch (e) { /* не помнится */ }
}
try { loadBurn(JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'null')); } catch (e) { /* не помнится */ }
// game — лист игры; проба без флагов — целый мир, как всегда: огонь растёт только в игре
export function burnFlags(Q, game = true) {
  if (Q.get('burn') === 'new') { loadBurn(null); burnQ = null; tourQ = null; speedQ = null; tripsQ = null; oldQ = false; edgeMem.falls = 0; saveEdge(); saveBurn(true); return; }        // ?burn=new — забыть всё, и падения тоже: костёр снова просто костёр
  const b = Q.get('burn'), v = Q.get('burnspeed'), t = Q.get('town');
  const f = Q.get('front'); burnQ = f !== null && f !== '' && Number.isFinite(+f) ? clamp(+f, F_MIN, F_END) : b !== null && b !== '' && Number.isFinite(+b) ? frontStage(clamp(+b, 0, RINGS + 1)) : t === 'ruins' ? 0 : t === 'whole' || (!game && v === null && !Q.get('tour') && !Q.get('trips')) ? F_MIN : null;
  oldQ = burnQ === 0 && t === 'ruins' && f === null && b === null; speedQ = v !== null && +v > 0 ? +v : null; tourQ = ['last', 'all'].includes(Q.get('tour')) ? Q.get('tour') : null;
  tripsQ = +Q.get('trips') >= 1 ? Math.floor(+Q.get('trips')) : null;
  if (tourQ || tripsQ || speedQ !== null) { burnMem.far = false; burnMem.out = 0; burnMem.trail = 0; burnMem.hand = 0; }
  if (tripsQ) { burnMem.trips = tripsQ; burnMem.out = 1; burnMem.cells = new Set(CELLS.filter(k => SIDES.indexOf(k.split(':')[1]) < Math.min(tripsQ, SIDES.length - 1))); burnMem.t = timeOf(biteAt(tripsQ)); return; }
  if (tourQ) burnMem.t = 0; if (tourQ === 'last') { burnMem.cells = new Set(CELLS.filter(k => k !== cellKey(1, 'south'))); burnMem.trips = BITES.length; burnMem.t = timeOf(biteEnd(BITES.length)); } else if (tourQ || speedQ !== null) burnMem.cells = new Set(CELLS);
}

// фронт сейчас; есть ли что показать; обойдена ли карта
export const burnNow = () => (burnQ !== null ? burnQ : frontOf(burnMem.t));
export const burnsAt = F => F > F_MIN + 0.5;
export const allWalked = () => burnMem.cells.size === CELLS.length;
// вернулся в горящее, а руки ещё не доставал; достал и увидел — до следующего похода
export const handDue = () => burnQ === null && burnMem.trips > burnMem.hand;
export function noteHand() { if (!handDue()) return; burnMem.hand = burnMem.trips; saveBurn(); }
// докуда огню гореть, в его секундах: карта обойдена — до конца; иначе — по походам в последнее кольцо. К костру ещё не вернулся — огонь ждёт его там, где
// застанет: что горит, горит при нём, и Сол восходит при нём
export const topTime = () => (allWalked() ? END : burnMem.trips ? timeOf((burnMem.out ? biteAt : biteEnd)(burnMem.trips)) : 0);
// время идёт — только наигранное. near — странник у городка: при нём огонь идёт своим шагом, без него — в AWAY раз быстрее: за время обратной дороги. Падения
// в городке отдают ему куски, а торопят — эпохи: горящий городок своего шага не меняет, иначе дома мелькали бы, а Сол вставал в один вдох.
// Пишется раз в SAVE секунд. Отдаёт фронт
export const SAVE = 20;
export const haste = () => 1 + BURN.FALL * clamp(edgeMem.falls || 0, 0, BURN.FALLS);                     // ×1 — ни разу не падал, ×3 — восемь раз и больше
export const burnRate = (near = true) => (speedQ ?? 1) * (burnMem.t < TOWN_S ? (near ? 1 : BURN.AWAY) : haste());
// сколько настоящих секунд огню до фронта F, если стоять рядом
export const secsTo = F => (F === Infinity || burnQ !== null || timeOf(F) > topTime() ? Infinity : (timeOf(F) - burnMem.t) / burnRate());
let unsaved = 0;
// up — странник наверху: под землёй и в вагонетке не «далеко», а «там, откуда спустился»; at — у костра: тут поход и кончается. Прошёл через городок, а к костру не
// заглянул, — кончается, когда уйдёт
export function burnTick(dt, near = true, up = true, at = near) {
  before = null; if (up) { burnMem.far = !near; const out = burnMem.out && (at ? 0 : near ? 2 : burnMem.out === 2 ? 0 : 1), trail = near ? 0 : burnMem.trail; if (out !== burnMem.out || trail !== burnMem.trail) { burnMem.out = out; burnMem.trail = trail; saveBurn(); } }   // мир пошёл — странник вошёл
  const top = topTime(); if (burnQ !== null || !(dt > 0) || burnMem.t >= top) return burnNow();
  burnMem.t = Math.min(top, burnMem.t + dt * burnRate(near));
  if ((unsaved += dt) >= SAVE) { unsaved = 0; saveBurn(); }
  return burnNow();
}
// упал за край, очнулся дома (fell): сколько пролежал — неизвестно, а огонь за это время своё съел: карта обойдена — весь городок, нет — столько, сколько положено
// вернувшемуся. Упасть — тоже сходить в последнее кольцо, хоть бы и не пройдя там трёхсот единиц. burnBack — вернулся в городок издалека и не ногами (поезд, нора,
// новый вход в игру, закрытую далеко отсюда): то же самое. Ушёл из игры, глядя на пожар, — он ждёт там, где стоял
// first — мир собирается за заглавной, и странник ещё не вошёл: обновилась страница у него под рукой — он встанет, где стоял, и никуда не возвращался (burnStay)
let before = null;
export function burnBack(first = false) { before = null; if (!burnMem.far) return; if (first) before = { t: burnMem.t, trail: burnMem.trail }; burnLay(); }
export function burnStay() { if (before !== null) Object.assign(burnMem, before); before = null; }
export function burnLay(fell = false) {
  if (burnQ !== null) return; if (fell && !burnMem.out) { burnMem.trips++; burnMem.out = 1; }
  burnMem.trail = 0; burnMem.t = Math.max(burnMem.t, allWalked() ? TOWN_S : timeOf(biteAt(burnMem.trips))); if (before === null) saveBurn();
}
// сколько секунд игры прошло с тех пор, как огонь F прошёл меру b: мох, песок и чистая кладка возвращаются по времени, а не по пути огня.
// ?town=ruins — городок давно в развалинах
export const ashAge = (b, F) => (oldQ ? Infinity : b > F_END ? 0 : (F < F_END ? timeOf(F) : burnQ !== null ? END : Math.max(BURNT_S, burnMem.t)) - timeOf(b));   // дальше девятой эпохи ничего не горело
// на сколько пути огня вперёд сцене собирать и целое, и сгоревшее. Мир грузится по местам, и место, где горит, собирается сразу вместе со своим пожаром: эпоха —
// до её дальнего края, городок — вместе с первой, а пока карта не обойдена — тот его кусок, что огню отдан. Пока огонь в нём, мир ради него не
// пересобирается. Огонь ещё в яме — ничего: сцена о нём не знает
const SOON = 200;                                                                                   // до края эпохи осталось меньше — сцена берёт и следующую
export function aheadOf(F) {
  if (burnQ !== null ? !burnsAt(F) : !allWalked()) return burnQ !== null ? 0 : Math.max(0, biteEnd(burnMem.trips) - F);
  return (RING_EDGE.find(e => e >= Math.max(F, 0) + SOON) ?? F_END) - F;
}
// мера ближайшей к огню точки прямоугольника, с запасом: сцена, собранная до огня, пересоберётся, когда он к ней подойдёт
export function firstIn({ x0, y0, x1, y1 }, n = 16) {
  const dx = (x1 - x0) / n, dy = (y1 - y0) / n; let b = Infinity; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) b = Math.min(b, rawAt(x0 + dx * i, y0 + dy * j)); return ofRaw(b - 0.75 * Math.hypot(dx, dy));
}
// путь по кольцу с одной стороны: набрал CELL единиц — сторона пройдена. true — в тот миг, когда пройдена
export function walkCell(ring, side, step) {
  const k = cellKey(ring, side); if (!CELL_SET.has(k) || !(step > 0)) return false;
  if (LAST(k) && !burnMem.out && (burnMem.trail += step) >= BURN.CELL) { burnMem.out = 1; burnMem.trips++; saveBurn(); }       // походил по последнему кольцу: огонь выходит
  if (burnMem.cells.has(k)) return false;
  const was = burnMem.way.get(k) || 0, d = was + step; burnMem.way.set(k, d);
  if (d < BURN.CELL) { if (Math.floor(d / 100) > Math.floor(was / 100)) saveBurn(); return false; }                       // недобранное пишется раз в сотню единиц
  burnMem.way.delete(k); burnMem.cells.add(k); saveBurn(); return true;
}
export const noteKept = id => { if (burnMem.kept.has(id)) return; burnMem.kept.add(id); saveBurn(); };
export const noteWoke = () => { if (burnMem.woke) return; burnMem.woke = true; saveBurn(); };
export const _resetBurn = () => { before = null; loadBurn(null); burnQ = null; speedQ = null; tourQ = null; tripsQ = null; oldQ = false; unsaved = 0; };
