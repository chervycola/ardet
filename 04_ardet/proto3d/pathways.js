// ═══════════════════════════════════════
// ВЕЩИ ПУТЕЙ — станции восьми путей идей (weave/IDEAS_2026-12-28.md, atlas/paths.json) там, где в мире их не было. Слово автора 28.12: «и дальше по очереди го думать
// и делать объекты. попутно записывай связи для след подходов».
//   Вещь молчит: ни имени, ни осмотра, ни строки в описи — «часть может молчать» (слово автора 4.12). Понятно должно быть глазами. Связь видит тот, кто был в обоих
//   местах, и мир её не называет (weave/MOTIFS.md, «Правила пересечений»); что с чем рифмуется — weave/LINKS.md.
//   Есть они только в объёме: плоская игра о них не знает.
// Чистый модуль: форма и числа, ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import { buildContract, liveContract, buildHeap, CONTRACT_FEET, HEAP_FEET } from './path_contract.js';
import { buildBoat, buildBoatPot, liveBoat, boatFeetOn, BOAT_FEET, BOAT_LAMP, POT_FEET } from './path_boat.js';
import { buildMap, liveMap, MAP_FEET } from './path_map.js';
import { buildSeat, buildSeatStone, liveSeat, SEAT_FEET } from './path_seat.js';
import { buildSun, liveSun, cartFeet, goldLight, stopAt, CART_R, RING } from './path_sun.js';
import { BOARDS, buildBoard, liveBoard, buildMan, liveMan, manGone, manFeet, boardFloor, filHome } from './path_fil.js';
import { QUEUE, buildQueue, buildMounds, liveQueue, queueFeetOn, QUEUE_FEET } from './path_queue.js';
import { ROAD_ROWS, ROAD_KEYS } from './roads.js';

const T = (tone, more) => ({ tone, code: 0, ...more }), NIGHT = T(0.03), BONE = T(0.86), STONE = T(0.26);
const roll = (a, b) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };

// ── МЕСТА ── вещь, которой в плоской игре нет: id, подошва (x — середина, y — низ), stone — каменная: огонь оставит её стоять в копоти (burnrings.js ringShare), прочее сгорит
// дотла. Имени и осмотра нет намеренно. Строка формы — PATH_BUILDS, как у прочих мест: [id, сборщик, мера, сдвиг, упоры, поляна, { … }] (models.js BUILDS)
export const PATH_THINGS = [], PATH_BUILDS = [];
// что вещи путей и стены помнят о страннике — в его браузере; ?burn=new забывает всё разом (main.js)
export const PATH_KEYS = ['ardet3d_first', 'ardet3d_queue', 'ardet3d_boat', 'ardet3d_sun', ...ROAD_KEYS];
export { filHome };                                                                       // проснулся дома — фигуры с досок снова на местах
const put = (id, [x, y], more, ...row) => { PATH_THINGS.push({ id, name: '', look: '', x: x - 10, y: y - 10, w: 20, h: 10, zone: 'street', path: true, ...more }); PATH_BUILDS.push([id, ...row]); };

// Унесённый огонь · головня с общего очага: лодка у мостика на пустом лугу западной дороги; горшок — своей вещью, глина не сгорит
put('path_boat', [10436, 11926], {}, buildBoat, 1, [0, 0], BOAT_FEET, [-85, 85, -50, 48], { live: liveBoat, view: [130, 3], feetOn: boatFeetOn, lamps: [{ x: BOAT_LAMP[0], y: BOAT_LAMP[1], z: BOAT_LAMP[2], r: 135, k: 0.8, breath: 0.26, flicker: 0.1, ph: 0, dot: false }] });
put('path_boat_pot', [10436, 11926], { stone: true, of: 'path_boat' }, buildBoatPot, 1, [0, 0], POT_FEET, null, {});
// Пустое место · трон без Будды: бугор на северной обочине, на который дорога от заставы идёт прямо; камень — своей вещью: белое и зонт сгорят, плита со следами останется
put('path_seat', [15692, 11838], {}, buildSeat, 1, [0, 0], [], [-26, 22, -20, 24], { live: liveSeat, view: [150, 2], lamps: [13, -13].map((x, i) => ({ x, y: 7, z: 20, r: 58, k: 0.5, breath: 0.1, flicker: 0.12, ph: 0.2 + i * 0.4 })) });
put('path_seat_stone', [15692, 11838], { stone: true, of: 'path_seat' }, buildSeatStone, 1, [0, 0], SEAT_FEET, null, {});
// Колесница · диск с тёмным боком: круг у пустого отрезка северной дороги. Повозка едет по часу: своя модель, упор и огонь идут с ней; сгорит кольцо — стоит, где застал огонь
put('path_sun', [RING.X, RING.Y], { stone: true }, buildSun, 1, [0, 0], [], [-72, 72, -72, 72], { live: liveSun, lives: [], own: d => (d < 160 ? 3 : d < 500 ? 10 : d < 1400 ? 40 : 150), view: [150, 8], roam: { r: CART_R, at: cartFeet, stop: stopAt }, lamps: [{ x: 0, y: 12, z: 0, r: 62, k: 0.9, breath: 0.08, flicker: 0, ph: 0.1, dot: false, at: goldLight, stop: stopAt }] });
// Слон и шут · четыре доски третьего кольца: доска каменная, фигура — своей вещью: уходит, пока не смотришь, и сгорает, а доска со следами остаётся
for (const [side, B] of Object.entries(BOARDS)) {
  put('path_fil_' + side, B.at, { stone: true }, buildBoard(side), 1, [0, 0], [], [-B.half, B.half, -B.half, B.half], { live: liveBoard(side), view: [150, 6], floor: boardFloor(side) });
  put('path_fil_' + side + '_man', B.at, { of: 'path_fil_' + side }, buildMan(side), 1, [0, 0], manFeet(side), null, { live: liveMan(side), lives: [], own: () => Infinity, away: manGone(side) });
}
// Рай · рай за кольцом огня: складень на ровной площадке к северу от западной дороги, лицом к идущему из городка
put('path_map', [7050, 11822], {}, buildMap, 1, [0, 0], MAP_FEET, [-46, 46, -40, 44], { live: liveMap, view: [96, 3] });
// Рука · ладонь Конаи: лист на пустом куске восточной дороги, вал камня — своей вещью: договор сгорит, а он останется (of — часть чего: своей карточки у него нет)
put('path_contract', [20884, 11998], {}, buildContract, 1, [0, 0], CONTRACT_FEET, [-40, 40, -24, 50], { live: liveContract, view: [104, 2] });
put('path_contract_heap', [20884, 11998], { stone: true, of: 'path_contract' }, buildHeap, 1, [0, 0], HEAP_FEET, null, {});
// Счёт · мёртвые души: ряд уходит от дороги в поле. Три дерева мешают видеть его с дороги — вынуты по одному; крест на старом кургане рядом не тронут: он в очередь не встал
put('path_queue', [19697, 8155], {}, buildQueue, 1, [0, 0], QUEUE_FEET, [-56, 34, -22, 338], { live: liveQueue, view: [118, 1], feetOn: queueFeetOn, clears: [[-134, -122, -16, -2], [-157, -145, 63, 77], [5, 17, 164, 178]], lamps: [{ x: 11.5, y: QUEUE.TOP + 6.4, z: -1.4, r: 78, k: 0.85, breath: 0.12, flicker: 0.08, ph: 0.4 }] });
put('path_queue_mounds', [19697, 8155], { stone: true, of: 'path_queue' }, buildMounds, 1, [0, 0], [], null, {});
// Пустые дороги колец 7–9: у каждой вещи свой файл (roads.js)
for (const r of ROAD_ROWS) put(...r);

// ── ОГОНЬ ОБХОДИТ ── поле, которое не горит: в строке spared — (x, z, запас) → внутри ли, в осях мира от подошвы, у места — spared: true. Правило одно на всё: земля там не чернеет и не ложится пеплом (main.js: мера огня в узлах
// земли), языки кромки туда не заходят, шаг не хрустит гарью, вещь цела (burnrings.js ringBurns) — как у воды
const SPARED = PATH_BUILDS.flatMap(([, , , , , c, o], i) => (o && o.spared ? [{ x: PATH_THINGS[i].x + 10, y: PATH_THINGS[i].y + 10, r: Math.max(...c.map(Math.abs)), in: o.spared }] : []));
export const sparedAt = (x, y, m = 0) => SPARED.some(q => Math.abs(x - q.x) < q.r + m && Math.abs(y - q.y) < q.r + m && q.in(x - q.x, y - q.y, m));

// ── ЩЕЛИ МЕЖДУ УПОРАМИ ── уже полутора единиц (десять сантиметров) — не проход, а ловушка: странник протискивается в карман, игра считает его запертым и снимает упоры вокруг (main.js looseStep) — и он идёт
// сквозь камень (проверка 30.12, памятник с конусом: 11 сторон из 120). В каждую такую щель — пробка. Ищем по всей вещи сразу, со всеми её частями; ползучие и навесные упоры не считаем
export const SLIT = 1.6;
const near = (a, b) => { if (a.r !== undefined && b.r !== undefined) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, g = d - a.r - b.r, m = a.r + g / 2; return [g, a.x + dx / d * m, a.y + dy / d * m]; }
  if (b.r !== undefined) return near(b, a); if (a.r !== undefined) { const x = Math.max(b.x0, Math.min(b.x1, a.x)), y = Math.max(b.y0, Math.min(b.y1, a.y)), d = Math.hypot(x - a.x, y - a.y), g = d - a.r; return [g, x + (a.x - x) / (d || 1) * g / 2, y + (a.y - y) / (d || 1) * g / 2]; }
  const ax = Math.max(a.x0, b.x0), bx = Math.min(a.x1, b.x1), ay = Math.max(a.y0, b.y0), by = Math.min(a.y1, b.y1); return [Math.hypot(Math.max(0, ax - bx), Math.max(0, ay - by)), (ax + bx) / 2, (ay + by) / 2]; };
// упоры вещи id на карте, от её подошвы: круги { x, y, r } и прямоугольники { x0, x1, y0, y1 }; row — чья это строка; slits — щели между ними, что ничем не закрыты: [зазор, x, y, чьи упоры по краям]
export function feetOf(id) {
  const o = PATH_THINGS.find(l => l.id === id), L = []; PATH_THINGS.forEach((l, i) => { if (l.id !== id && l.of !== id) return; const [, , k, [dx, dy], feet] = PATH_BUILDS[i], x = l.x - o.x + dx, y = l.y - o.y + dy; for (const f of feet || []) if (!(f.length > 5 && f[5] > 20)) L.push(f.length === 3 ? { row: i, x: x + f[0] * k, y: y + f[1] * k, r: f[2] * k } : { row: i, x0: x + f[0] * k, x1: x + f[1] * k, y0: y + f[2] * k, y1: y + f[3] * k }); });
  return L;
}
export function slits(L, sq = SLIT) {
  const out = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [g, x, y] = near(L[i], L[j]); if (g > 0 && g < sq && !L.some(q => (q.r !== undefined ? Math.hypot(x - q.x, y - q.y) < q.r : x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1))) out.push([g, x, y, L[i].row, L[j].row]); }
  return out;
}
// пробка — в строке той части, что сгорит раньше (не каменной): нет соседа — нет и щели. Сама она может встать к третьему щелью — потому до четырёх раз
for (const l of PATH_THINGS) { if (l.of) continue; const own = new Map();
  for (let n = 0; n < 4; n++) { const add = slits(feetOf(l.id)); if (!add.length) break; for (const [g, x, y, a, b] of add) { const i = PATH_THINGS[a].stone ? b : a, q = PATH_THINGS[i], row = PATH_BUILDS[i], k = row[2]; if (!own.has(i)) own.set(i, row[4].length); row[4] = [...row[4], [+((l.x + x - q.x - row[3][0]) / k).toFixed(2), +((l.y + y - q.y - row[3][1]) / k).toFixed(2), +((g / 2 + 1.5) / k).toFixed(2)]]; } }
  for (const [i, n] of own) { const o = PATH_BUILDS[i][6] || {}, on = o.feetOn; if (on) o.feetOn = q => on(Math.min(q, n - 1)); } }                 // свои упоры вещи знают, держат ли они; пробка — вместе с последним: у лыж — с лыжами

// ── КОСТЬ С ЗАРУБКАМИ ── путь «Счёт», первая ступень: кость из гор Лебомбо, около 43 000 лет, двадцать девять зарубок, резаны разными лезвиями в разное время; что ими
// считали, неизвестно. Лежит у камней костра перед бревном, на двух голышах. За просветом — зарубки посвежее: по одной на каждое возвращение странника из последнего
// кольца. Кто их режет, не говорим: у W нож, у Старца опись, а кость была здесь до обоих.
export const TALLY = { OLD: 29, L: 21, K: 0.75, AT: [-17.4, 27.6], MAX: 40 };
// середины зарубок вдоль кости: [где, наклон, ширина, свежая ли]
export function tallyMarks(n) {
  const L = []; let x = -9.4; [[10, 0.36, -0.1, 0.15], [10, 0.4, 0.07, 0.22], [9, 0.33, 0, 0.12]].forEach(([k, step, lean, w], g) => { for (let i = 0; i < k; i++) { L.push([x, lean + 0.05 * (roll(i, g) - 0.5), w * (0.85 + 0.3 * roll(i, g + 5)), false]); x += step * (0.9 + 0.2 * roll(i, g + 9)); } x += 0.14; });
  const m = Math.max(0, Math.min(TALLY.MAX, Math.floor(n) || 0)), from = x + 0.95, step = Math.min(0.55, (9.3 - from) / Math.max(1, m - 1)); for (let i = 0; i < m; i++) L.push([from + i * step, 0.3 + 0.08 * (roll(i, 31) - 0.5), Math.min(0.26, step * 0.5), true]);
  return L;
}
export function buildTally(m, n = 0) {
  const id = m.id(), rad = u => 0.86 - 0.16 * Math.sin(Math.PI * u) + 0.42 * Math.exp(-(((u - 0.015) / 0.045) ** 2)) + 0.36 * Math.exp(-(((u - 0.985) / 0.04) ** 2)), yc = x => 0.35 * (1 - (x / 10.5) ** 2);
  for (const [x, r] of [[-6.6, 1.7], [6.8, 1.45]]) m.push().move(x, 0, 0).lathe([[r, -0.6], [r * 1.05, 0.1], [r * 0.6, 0.62], [0, 0.72]], 7, { ...STONE, id: m.id(), sz: 0.8 }).pop();   // два голыша
  m.push().move(0, 1.5, 0);
  m.sweep([[-10.5, 0, 0], [-6, yc(-6), 0], [0, yc(0), 0], [6, yc(6), 0], [10.5, 0, 0]], rad, 9, { ...BONE, id, fine: 3, cap: 'ab' });
  const cut = { ...NIGHT, id: m.id() };
  for (const [x, lean, w] of tallyMarks(n)) { const r = rad((x + 10.5) / 21) + 0.05, P = a => [Math.sin(a) * r, Math.cos(a) * r], A = [-0.5, 0.05, 0.6, 1.15]; for (let i = 0; i < 3; i++) { const [z0, y0] = P(A[i]), [z1, y1] = P(A[i + 1]), sh = a => lean * (a - 0.3); m.quad([x - w / 2 + sh(A[i]), yc(x) + y0, z0], [x + w / 2 + sh(A[i]), yc(x) + y0, z0], [x + w / 2 + sh(A[i + 1]), yc(x) + y1, z1], [x - w / 2 + sh(A[i + 1]), yc(x) + y1, z1], cut); m.quad([x - w / 2 + sh(A[i]), yc(x) + y0, z0], [x - w / 2 + sh(A[i + 1]), yc(x) + y1, z1], [x + w / 2 + sh(A[i + 1]), yc(x) + y1, z1], [x + w / 2 + sh(A[i]), yc(x) + y0, z0], cut); } }
  m.pop();
  return m;
}
