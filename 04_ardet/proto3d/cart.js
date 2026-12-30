// ═══════════════════════════════════════
// ВАГОНЕТКА — сеть-граф, ход, руки на стрелках, станции (план weave/UNDERGROUND_CART_2026-12-19.md; этап 0 — слово автора 21.12
// «вагонетка!»; вторая редакция — слово автора 21.12: «сейчас слишком простая дорога, усложни, добавь пасхалок. возможно, можно
// попробовать изменить рисовку / добавь развилок и неровное кольцо между крайними пунктами»). Чистый модуль: без DOM и GL — его
// считают и игра (main.js под ?cart=1|all), и проверки (test/proto3d.mjs).
//   сеть   — граф: узлы (узел «Вавилон» с поворотным кругом, перекрёстки у дальних станций, стрелки, шейка петли, упоры) и рёбра —
//            ломаные с длиной; где вагонетка — ребро и s по ломаной. Звезда этапа 0 — точка в точку внутри графа: пять прямых труб
//            из подвала «Вавилона» (рёбра W, N, P, E, S с прежними длинами, пеленгами и кромками колец), проходные на западной —
//            затопленный подвал, крипта, собор (срез U2) и срез U3 у газового фонаря. Точки — подножия мест мира (footOf).
//            Кольцо — след кружки на плане (пасхалка A, решение сборки §1.2): r(θ) вокруг центра наименьших квадратов по пяти дальним
//            станциям проходит точно через них; между ними — периодический сплайн, поверх — дрожь края в 3 и 5 волн (у станций —
//            ноль), ломаная с шагом ≤ 60 ед. Дальние станции — перекрёстки на 4 устья: радиус, кольцо в обе стороны и платформа —
//            короткий тупик наружу с упором, это и есть станция. Отводы — с радиусов (гауптвахта, ставкирка → обсерватория, нилометр)
//            и со следа (станции кольца дальше 150 ед. от него; ближе — проходные на самом кольце). Пасхальные ветки — обрубок по
//            второму следу (A) и петля в кольце 9 востока (B): стрелки у них настоящие, но в руку не идут, пока ветку не нашли (F).
//            Кромки колец вдоль рёбер — из геометрии диска (src/world/disc.js ringAt), а не таблицей.
//   ход    — руками, этапа 0 без изменений (§5.4): рычаг ходит своим тактом — размах 1,0 с, рабочая часть 0,35 с; толчок до 70 ед/с,
//            но не быстрее самого рычага (380); держишь «вперёд» — качает сам, отпустил — накат с постоянной 16 с; «назад» — тормоз
//            160 ед/с². Нажатия чаще такта не считаются («брейнрот — это состояние постоянного нажимания, которое чревато», слово
//            автора). Упор — брус поперёк, глухой удар; сойти с пути нельзя. Трубы ровные (G = 0): без рук не едет.
//   круг   — в узле, этапа 0 (§5.5): защёлка 0,5 с; A/D — на одно устье за 0,8 с, храповик; W — выехать; дальше в ту же сторону —
//            не раньше 0,3 с после щелчка. Круг один — в «Вавилоне».
//   стрелки— (решение сборки §2) A — налево, D — направо по ходу; ничего не нажал — прямо (нормальное положение). «В руке» — ближняя
//            стрелка с выбором впереди по ходу; против шерсти выбора нет (пружина пропускает). Переводят только свободными руками:
//            пока «вперёд» держат — перо не идёт (strain). Ход пера 0,6 с, запор 40 + v·0,6 ед.; держишь — следующий шаг через 0,3 с
//            после щелчка, как у круга. Перевод на один проход: прошёл стрелку на 200 ед. или развернулся прочь — перо само в
//            нормальное. Перекрёсток у дальней станции — те же стрелки; шейка петли — пружина без ручки: пока рычаг ходит, перо
//            «на круг»; рычаг стоит 4 с — перо на выходе.
//   тормоз — «назад» на ходу; встал на тормозе — стоит, пока «назад» держат. Развернуться — отпустить и держать снова ≈0,6 с.
//   станции— городские открыты всегда; прочие открываются только сверху (§4.3) — входов ещё нет: ?cart=1 — закрыты, ?cart=all —
//            открыты все (обе картины для автора).
// Чисел на экране нет: всё это — рисунок карты (cartmap.js) и звук (undersound.js).
// ═══════════════════════════════════════
import { ringAt } from '../src/world/disc.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = 2 * Math.PI, EPS = 1e-6;

// ход и круг (§5.4, §5.5; модель разбора — krz_ride_copy.mjs с аргументами 380 70 16 0)
export const CART = {
  T: 1.0, WORK: 0.35, DV: 70, VMAX: 380, TAU: 16, B: 160,   // размах, рабочая часть, толчок, предел рычага, накат, тормоз
  STOP: 5,                                                  // тише этого накат встаёт: ниже пешего шага (46) в десять раз — ход кончился
  LATCH: 0.5, TURN: 0.8, REVERSE: 0.35,                     // защёлка круга, поворот на устье, разворот на стоянке («назад» держать; у упора — сразу)
  WAIT: 0.3,                                                // держат A/D после щелчка храповика — к следующему устью только через столько
  CATCH: 200, HARD: 4,                                      // станция «под вагонеткой» — в стольких ед. по ребру (брус ещё касается узелка: один размах — сто семьдесят); во сколько раз крепче тормоз у станции
  JOINT: 180,                                               // стыки колеи (§8, совет плана к вопросу 5 — колея)
  DIODE: 100, GLOW: 1.4,                                    // мёртвые диоды по своду через 100 ед.; отблеск уголька держится 1,4 с (брус вагонетки
                                                            // проходит диод за ≈0,5 с — искре остаётся строчка позади)
  MIX: 120,                                                 // пластина на кромке кольца переходит на ±120 ед. (plateMix)
  SUB: 0.005,                                               // шаг счёта, с (как у модели разбора)
};
// стрелки (решение сборки §2.2–2.4): BLADE — ход пера, с; запор — LOCK0 + v·BLADE ед. до стрелки; BACK — перо возвращается, когда
// вагонетка ушла за стрелку на столько ед.; BUSY — «руки заняты» и «поздно» не чаще раза в столько с; шейка петли: рычаг стоит
// PULL с — перо тянется к выходу, CALM с — перо на выходе («4 секунды покоя — отпустило», src/world/brainrot.js:59); TWITCH — сколько
// длится вздрагивание пера на размахе (рисунок — cartmap.js; 0,18 с на 1:1 не замечали — правка по проверке глазами); «в руке» — не
// дальше AHEAD ед. по ходу; HOLD — на выезде со стоянки общий вид держится, пока не проехал развилку ближе стольких ед.
export const SW = { BLADE: 0.6, LOCK0: 40, BACK: 200, BUSY: 1.0, CALM: 4.0, PULL: 2.5, TWITCH: 0.3, AHEAD: 6000, HOLD: 600 };
// стик телефона в трубе (§2.5): вбок — если |s| > S и |s| > DOM·|f|, держать HOLD с; одно движение — один шаг, следующее — после
// возврата к |s| < REARM; пока стик вбок, «вперёд» не считается. На круге — как этап 0 (вперёд > 0,35, вбок > 0,5)
export const STICK = { S: 0.6, DOM: 1.2, HOLD: 0.12, REARM: 0.3, FWD: 0.35, TURN: 0.5 };

// узел и трубы: подвал «Вавилона» (pizzeria) — «Подвал «Вавилона» — отсюда начинается линия.» (weave/UNDERGROUND.md:231)
export const HUB = 'pizzeria';
export const TUBES = [
  { key: 'W', side: 'west', end: 'ar_114' },                // «Бездна», 7·З — через подвал, крипту, собор и срез U3
  { key: 'N', side: 'north', end: 'ar_112' },               // мачта дирижабля №3, 7·С
  { key: 'P', side: 'plain', end: 'factory_cellar' },       // срез U4 в убежище, 7·Р; наверх — подвал завода
  { key: 'E', side: 'east', end: 'ar_156' },                // стеклянная пагода, 9·В
  { key: 'S', side: 'south', end: 'ar_123' },               // отель-пластина, 8·Ю
];
// станции. town — городская, открыта всегда; cut — срез старого хода и его материал (поперечная нить узором: известняк — точкой,
// кирпич — клеткой, бетон — косой штриховкой, §5.2); tube — проходная на трубе (проекцией места); far — дальняя, платформа
// перекрёстка своей трубы; spur — на отводе (по порядку от стрелки, последняя — у упора); ring — станция кольца (ближе NEAR к следу —
// проходная на нём, дальше — отводом со стрелкой; face — с какой стороны стрелку берут по шерсти: +1 — по часовой). canon — строка
// канона о низе места, дословно (путь от 04_ardet:строка) — решение сборки §1, «каждая станция — со строкой канона»
export const STATIONS = [
  { id: 'pizzeria', hub: true, town: true, canon: ['src/world/useActions.js:55', 'Люк за стойкой, тринадцать ступеней (Архивариус посчитал).'] },
  { id: 'basement', tube: 'W', town: true, canon: ['src/content/looks.js:34', 'Бетонный спуск в темноту. Вода стоит по пояс.'] },
  { id: 'crypt', tube: 'W', town: true, canon: ['src/world/useActions.js:266', 'Ты спускаешься до девятого яруса.'] },
  { id: 'cathedral', tube: 'W', cut: 'limestone', canon: ['src/world/useActions.js:332', 'Ступени ведут в крипту.'] },          // срез U2 у чёрного собора
  { id: 'gas_grate', tube: 'W', cut: 'brick', canon: ['src/world/useActions.js:339', 'Ты поддеваешь решётку у фонаря. Под ней — скобы вниз, в кирпичный свод.'] },   // срез U3
  { id: 'ar_114', far: 'W', canon: ['src/content/arch_backs.js:40', 'Со двора служебная лестница и бак для бумаги, полный черновиков.'] },
  { id: 'ar_112', far: 'N', canon: ['src/content/arch_backs.js:31', 'Раненую лифтёршу повезли вниз, тросы оборвались, и кабина упала с семьдесят пятого этажа.'] },
  { id: 'factory_cellar', far: 'P', cut: 'concrete', canon: ['weave/UNDERGROUND.md:663', 'Внизу линия прошла сквозь убежище, и срез стал развилкой.'] },
  { id: 'ar_156', far: 'E', canon: ['src/content/arch_backs.js:98', 'С тыла грузовой лифт и пропуска на шнурках.'] },
  { id: 'ar_123', far: 'S', canon: ['src/content/arch_backs.js:92', 'Сзади лифтовая шахта открыта на все этажи, тросы срезаны.'] },
  // гауптвахта под Пропастью: «Ступени вырублены изнутри.» (weave/UNDERGROUND.md:226–228 — строка разбита переносом; здесь — осмотр)
  { id: 'pit', spur: 'pit', town: true, canon: ['src/content/looks.js:161', 'Края обвалились — но обвал слишком ровный, будто копали изнутри.'] },
  { id: 'ar_41', spur: 'stave', cut: 'limestone', canon: ['src/world/useActions.js:320', 'За алтарём — дверца вниз, низкая, чёрная от смолы, как стены.'] },   // ставкирка, U1
  { id: 'ar_56', spur: 'stave', canon: ['src/content/arch_backs.js:156', 'Под садом — второй замок, в земле: приборы ниже травы, от ветра.'] },             // обсерватория 4·С
  { id: 'nilometer', spur: 'nilo', cut: 'limestone', canon: ['src/world/oldways.js:77', 'Нилометр — сухая цистерна у бассейна. Колодец со шкалой паводков; по стене — винтовая лестница вниз.'] },   // U1
  { id: 'ar_139', ring: true, sid: 'kamch', face: 1, canon: ['src/content/arch_looks.js:83', 'Полуподвал: ступени вниз, окно топки у самой земли, уголь кучей.'] },          // «Камчатка», 8·Р — от мачты
  // Останкино, 8·Р — от среза U4. Вход — служебная дверь: лифт по канону «для своих» — нам не дают, лифтом не делаем (решение сборки §1.5)
  { id: 'ar_141', ring: true, sid: 'ostank', face: -1, canon: ['src/content/arch_backs.js:86', 'С тыла, у одной из ног, служебная дверь и лифт для своих.'] },
  { id: 'park_freezer', ring: true, sid: 'freezer', face: 1, cut: 'concrete', canon: ['src/world/useActions.js:371', 'Пусто. На задней стенке иней лёг стрелкой вниз.'] },   // морозилка U7, 8·З — от «Бездны»
  { id: 'st_152', ring: true, sid: 'shelter', face: -1, canon: ['src/content/eggs_transfer.js:94', 'Лестница приводит к двери винного подвала. Хозяйская табличка: «ТЕМНО. ПРОХЛАДНО. СТЕНЫ — МЕТР».'] },   // «УКРЫТИЕ», 7·Ю
  // бункер для вождя, 8·З — стрелка со стороны отеля: так дуга отель → «Бездна» (17 тыс.) режется посередине (мерка ритма §1.7)
  { id: 'st_209', ring: true, sid: 'bunker', face: 1, canon: ['src/content/cover_layer.js:50', 'Вход в гору. Пять этажей вниз, комнат за сотню.'] },
];
// отводы с радиусов (решение сборки §1.4; геометрия — net2.json: прямая от стрелки к подножию; стрелка гауптвахты — в 616 ед. за
// подвалом и 1061 до крипты: мерка ритма «к станции не ближе 600»; шатровую церковь, колоннаду, отвод U8 и тупик юго-востока не строим)
export const SPURS = [
  { id: 'pit', tube: 'W', s: 2200 },                         // → гауптвахта под Пропастью (городок)
  { id: 'stave', tube: 'N', s: 3700 },                       // → ставкирка U1 (проходная) → обсерватория 4·С
  { id: 'nilo', tube: 'S', s: 1050 },                        // → нилометр U1
];
// кольцо — след кружки: дрожь края (доля радиуса, 3 и 5 волн, фазы), шаг ломаной, ед.; NEAR — станция кольца ближе стольких ед. к
// следу проходная; FIRE — до огня (кольца 10–11) не ближе стольких ед.; угол отвода от следа, град
export const RING = { J3: 0.0095, J5: 0.0055, P3: 0.7, P5: 2.1, STEP: 50, NEAR: 150, FIRE: 300, SPUR: 45 };   // дрожь: J3 + J5 ≤ 1,5 %
// платформа дальней станции: наружу по ходу радиуса, не длиннее L; от её конца до огня — не ближе FIRE; короче MIN — ложится вдоль
// кольца внутрь
export const PLAT = { L: 250, FIRE: 300, MIN: 120 };
// пасхальные ветки (решение сборки §3, A и B; скрыты до находки — F). Белый список id — для кармана ardet3d_under.
//   stub — обрубок по второму следу: та же r(θ), сдвинутая на MAG ед. в сторону DIR (пеленг, град: 180 — запад, 90 — юг); виден только
//          дугой LEN ед. от пересечения с первым следом над дугой «Бездна» → мачта; брус в конце — там, где кончилось пятно. К
//          северо-западу (решение сборки §1.2) пересечения над этой дугой нет ни при каком сдвиге 1,5–2,5 тыс. (пеленги 195–250°:
//          следы пересекаются над NP и SW); при 183° обрубок шёл вдоль кромки эпох 7/8 у мачты (весь — ближе 120 ед.) и к концу
//          отходил от кольца лишь на 351 ед. — читался двойной кромкой. При 150° и 2 тыс. (к юго-западу, прежняя сборка) след
//          пересекал первый посередине дуги, но под углом в 12°: обрубок первые 35 % длины шёл в 0–4 точках общего вида от нити
//          кольца, конец — в 528 ед. от кольца и в 13 точках от узелка морозилки, клубок (проверка глазами 21.12). Сдвиг 4 тыс. на
//          165° (решение сборки 21.12 — вне прежних 1,5–2 тыс.): пересечение — посередине дуги (8,1 тыс. от «Бездны»), угол вдвое
//          круче, обрубок отходит от кольца отдельной дугой; конец — в 947 ед. от кольца (≈ 23 точки общего вида), в 2,3 тыс. от
//          морозилки и в 510 ед. от кромки эпохи; у кромок — 15 % длины, до огня — дальше 400 ед.;
//   loop — петля «ракеткой» с дуги пагода → отель: стрелка в AT ед. от пагоды (кольцо 9), стебель STEM ед. внутрь под углом ANGLE,
//          петля ≈ LEN ед.: горло — две касательные под углом THROAT, голова вытянута вдоль следа (ось — на долю AXIS от стебля к
//          следу), полуширина WIDE ед.
export const EGGS = ['stub', 'loop'];
export const EGG = {
  stub: { DIR: 165, MAG: 4000, LEN: 2500 },
  loop: { arc: 'ES', AT: 1900, STEM: 550, ANGLE: 45, LEN: 3000, THROAT: 35, WIDE: 200, AXIS: 0.8 },
};

// подножие места — как у разбора плана (straight.mjs foot): постройка эпохи — по своей опоре, прочее — середина низа рамки
export function footOf(l) { return l.archDraw ? { x: l.archX, y: l.archGy } : { x: l.x + l.w / 2, y: l.y + l.h }; }
const byId = (locs, id) => locs.find(l => l.id === id || l.upKey === id);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// кольца вдоль отрезка: [[кольцо, с какой ед. от узла], …] — по геометрии диска, шагом step
export function ringsAlong(a, b, step = 10, ring = ringAt) {
  const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / step)), out = [];
  let pr = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = ring(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    if (r !== pr) { out.push([r, Math.round(L * t)]); pr = r; }
  }
  return out;
}

// ── ломаные ──
function cumOf(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i])); return c; }
// точка ребра в s ед. от его начала и направление (единичный вектор по ходу ребра)
export function edgeAt(E, s) {
  const P = E.pts, Cm = E.cum, n = P.length; s = clamp(s, 0, E.L);
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Cm[m] <= s) lo = m; else hi = m; }
  const a = P[lo], b = P[hi], l = Cm[hi] - Cm[lo];
  if (l < 1e-9) return { x: a.x, y: a.y, ux: 1, uy: 0 };
  const t = (s - Cm[lo]) / l;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ux: (b.x - a.x) / l, uy: (b.y - a.y) / l };
}
// ближайшая к точке p точка ребра: { d, s }
export function nearOn(E, p) {
  let best = { d: Infinity, s: 0 };
  for (let i = 1; i < E.pts.length; i++) {
    const a = E.pts[i - 1], b = E.pts[i], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1) : 0, d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
    if (d < best.d) best = { d, s: E.cum[i - 1] + Math.sqrt(l2) * t };
  }
  return best;
}
function cutPoly(pts, L) {                                          // первые L ед. ломаной
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = dist(pts[i - 1], pts[i]);
    if (acc + l >= L) { const t = (L - acc) / l; out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t }); return out; }
    acc += l; out.push(pts[i]);
  }
  return out;
}
function segX(a, b, c, d) {                                         // пересечение отрезков ab и cd: { x, y, t, u } или null
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + rx * t, y: a.y + ry * t, t, u } : null;
}
// до огня (кольца 10–11) ближе R ед.? — по кругу проб (за огнём — тоже огонь: изнутри к нему не подойти, не задев кромку)
function fireNear(p, R, ring) { for (const rr of [R, R * 0.5]) for (let a = 0; a < 48; a++) if (ring(p.x + rr * Math.cos(a / 48 * TAU), p.y + rr * Math.sin(a / 48 * TAU)) >= 10) return true; return false; }

// ── след кружки (решение сборки §1.2) ──
// центр — окружность наименьших квадратов по пяти дальним (алгебраическая, Каса)
function lsqCircle(Q) {
  let Sx = 0, Sy = 0, Sxx = 0, Syy = 0, Sxy = 0, Sxz = 0, Syz = 0, Sz = 0;
  for (const { x, y } of Q) { const z = x * x + y * y; Sx += x; Sy += y; Sxx += x * x; Syy += y * y; Sxy += x * y; Sxz += x * z; Syz += y * z; Sz += z; }
  const A = [[Sxx, Sxy, Sx, Sxz], [Sxy, Syy, Sy, Syz], [Sx, Sy, Q.length, Sz]];
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k < 4; k++) A[j][k] -= f * A[i][k]; }
  const s = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let v = A[i][3]; for (let k = i + 1; k < 3; k++) v -= A[i][k] * s[k]; s[i] = v / A[i][i]; }
  const x = s[0] / 2, y = s[1] / 2; return { x, y, R: Math.sqrt(s[2] + x * x + y * y) };
}
// периодический кубический сплайн через (xs, ys), период per
function pspline(xs, ys, per) {
  const n = xs.length, h = [], M = new Array(n).fill(0), A = [], b = [];
  for (let i = 0; i < n; i++) h.push((i + 1 < n ? xs[i + 1] : xs[0] + per) - xs[i]);
  for (let i = 0; i < n; i++) {
    const im = (i - 1 + n) % n, ip = (i + 1) % n, row = new Array(n).fill(0);
    row[im] += h[im] / 6; row[i] += (h[im] + h[i]) / 3; row[ip] += h[i] / 6;
    A.push(row); b.push((ys[ip] - ys[i]) / h[i] - (ys[i] - ys[im]) / h[im]);
  }
  for (let i = 0; i < n; i++) {
    let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; }
  }
  for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k < n; k++) v -= A[i][k] * M[k]; M[i] = v / A[i][i]; }
  return th => {
    let t = th - xs[0]; t = ((t % per) + per) % per + xs[0];
    let i = n - 1; for (let j = 0; j + 1 < n; j++) if (t < xs[j + 1]) { i = j; break; }
    const ip = (i + 1) % n, a = (xs[i] + h[i] - t) / h[i], c = (t - xs[i]) / h[i];
    return a * ys[i] + c * ys[ip] + ((a * a * a - a) * M[i] + (c * c * c - c) * M[ip]) * h[i] * h[i] / 6;
  };
}
// след: knots — дальние станции { k, x, y }; отдаёт центр, r(θ), дуги (ломаные между соседними станциями по часовой) и длину
function cupTrace(knots, ring) {
  const C = lsqCircle(knots), K = knots.map(q => ({ ...q, th: Math.atan2(q.y - C.y, q.x - C.x), r: dist(q, C) }));
  K.sort((a, b) => a.th - b.th);
  const i0 = K.findIndex(q => q.k === 'N'); const O = [...K.slice(i0), ...K.slice(0, i0)];   // от мачты — по часовой
  for (let i = 1; i < O.length; i++) while (O[i].th <= O[i - 1].th) O[i].th += TAU;
  const xs = O.map(q => q.th), ys = O.map(q => q.r), base = pspline(xs, ys, TAU), Rm = ys.reduce((a, b) => a + b, 0) / ys.length;
  const span = i => [xs[i], i + 1 < xs.length ? xs[i + 1] : xs[0] + TAU];
  const arcIdx = th => { let t = th - xs[0]; t = ((t % TAU) + TAU) % TAU + xs[0]; for (let i = 0; i < xs.length; i++) { const [a, b] = span(i); if (t >= a && t < b) return { i, u: (t - a) / (b - a) }; } return { i: 0, u: 0 }; };
  const amp = O.map(() => 1);                                   // дрожь по дугам: выпирает к огню — ослабить на этой дуге, станции не двигать
  const rAt = th => { const { i, u } = arcIdx(th), w = Math.sin(Math.PI * u) ** 2; return base(th) + amp[i] * w * Rm * (RING.J3 * Math.sin(3 * th + RING.P3) + RING.J5 * Math.sin(5 * th + RING.P5)); };
  const at = th => { const r = rAt(th); return { x: C.x + Math.cos(th) * r, y: C.y + Math.sin(th) * r }; };
  for (let it = 0; it < 6; it++) {
    let bad = false;
    for (let i = 0; i < O.length; i++) {
      const [a, b] = span(i);
      for (let k = 1; k < 120; k++) { const th = a + (b - a) * k / 120; if (fireNear(at(th), RING.FIRE, ring)) { amp[i] *= 0.5; bad = true; break; } }
    }
    if (!bad) break;
  }
  const arcs = [];
  for (let i = 0; i < O.length; i++) {
    const [a, b] = span(i); let L = 0, pv = at(a);
    for (let k = 1; k <= 400; k++) { const q = at(a + (b - a) * k / 400); L += dist(pv, q); pv = q; }
    const n = Math.ceil(L / (RING.STEP * 0.9)), pts = [{ x: O[i].x, y: O[i].y }];
    for (let k = 1; k < n; k++) pts.push(at(a + (b - a) * k / n));
    const B = O[(i + 1) % O.length]; pts.push({ x: B.x, y: B.y });
    arcs.push({ id: O[i].k + B.k, a: O[i].k, b: B.k, pts });
  }
  return { C: { x: C.x, y: C.y }, Rm, rAt, base, arcs };          // base — сплайн без дрожи: им проверка меряет дрожь края
}

// ── сеть ──
// сеть из мест мира (W.locations): узел, пять труб, кольцо-след, платформы, отводы, пасхальные ветки, станции; ring — кольцо в
// точке карты (по умолчанию — диска игры)
export function makeNet(locs, ring = ringAt) {
  const hubL = byId(locs, HUB); if (!hubL) throw new Error('нет узла: ' + HUB);
  const hub = { id: HUB, key: HUB, ...footOf(hubL), hub: true, town: true, s: 0, tube: null, edge: null, name: hubL.name || '', canon: STATIONS[0].canon };
  const nodes = {}, edges = {}, tubes = {};
  const addEdge = (id, kind, run, pts, o = {}) => {
    const cum = cumOf(pts), E = { id, kind, run, pts, cum, L: cum[cum.length - 1], a: { x: pts[0].x, y: pts[0].y }, b: { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y }, joints: [], stations: [], ...o };
    edges[id] = E; return E;
  };
  const addNode = (id, kind, p, o = {}) => { const N = { id, kind, x: p.x, y: p.y, ports: [], ...o }; nodes[id] = N; return N; };
  const port = (N, e, s, out) => {
    const E = edges[e], q = edgeAt(E, s);
    N.ports.push({ e, s, out, b: Math.atan2(q.uy * out, q.ux * out) });
    if (!E.joints.some(j => j.node === N.id && Math.abs(j.s - s) < EPS)) E.joints.push({ s, node: N.id });
    return N.ports.length - 1;
  };
  // трубы этапа 0 — прямые из узла к подножию конечной
  for (const T of TUBES) {
    const el = byId(locs, T.end); if (!el) throw new Error('нет конечной трубы ' + T.key + ': ' + T.end);
    const b = footOf(el), dx = b.x - hub.x, dy = b.y - hub.y, L = Math.hypot(dx, dy);
    const E = addEdge(T.key, 'tube', T.key, [{ x: hub.x, y: hub.y }, b], { key: T.key, side: T.side, ux: dx / L, uy: dy / L, bearing: Math.atan2(dy, dx) * 180 / Math.PI, rings: ringsAlong(hub, b, 10, ring) });
    E.L = L; tubes[T.key] = E;
  }
  // устья круга — по пеленгу (0° — восток, +90° — юг): по возрастанию пеленга — по часовой стрелке на карте
  const mouths = TUBES.map(T => T.key).sort((a, b) => tubes[a].bearing - tubes[b].bearing);
  const H = addNode('hub', 'hub', hub);
  for (const k of mouths) port(H, k, 0, 1);
  // кольцо — след кружки через пять дальних
  const cup = cupTrace(TUBES.map(T => ({ k: T.key, x: tubes[T.key].b.x, y: tubes[T.key].b.y })), ring);
  for (const A of cup.arcs) addEdge(A.id, 'arc', A.id, A.pts, { from: A.a, to: A.b });
  // перекрёстки и платформы: платформа — по ходу радиуса наружу; до огня тесно — короче; совсем тесно — вдоль кольца внутрь
  const cross = {};
  for (const T of TUBES) {
    const tb = tubes[T.key], f = tb.b;
    let L = PLAT.L; const end = l => ({ x: f.x + tb.ux * l, y: f.y + tb.uy * l });
    while (L > PLAT.MIN && fireNear(end(L), PLAT.FIRE, ring)) L -= 10;
    let pts = [{ x: f.x, y: f.y }, end(L)];
    if (fireNear(end(L), PLAT.FIRE, ring)) {                       // вдоль кольца внутрь: биссектриса кольца (в сторону от радиуса) и «внутрь»
      const arcIn = cup.arcs.find(a => a.b === T.key), q = arcIn.pts[arcIn.pts.length - 2], tx = f.x - q.x, ty = f.y - q.y, tl = Math.hypot(tx, ty) || 1;
      const ix = -tb.ux, iy = -tb.uy, dx = tx / tl + ix * 0.5, dy = ty / tl + iy * 0.5, dl = Math.hypot(dx, dy) || 1;
      pts = [{ x: f.x, y: f.y }, { x: f.x + dx / dl * PLAT.L, y: f.y + dy / dl * PLAT.L }];
    }
    addEdge('plat:' + T.key, 'plat', T.key, pts, { far: T.key });
    const N = addNode('x:' + T.key, 'cross', f, { far: T.key });
    const arcOut = cup.arcs.find(a => a.a === T.key).id, arcIn = cup.arcs.find(a => a.b === T.key).id;
    const pr = port(N, T.key, tb.L, -1), pc = port(N, arcOut, 0, 1), pa = port(N, arcIn, edges[arcIn].L, -1), pp = port(N, 'plat:' + T.key, 0, 1);
    N.pair = { [pr]: pp, [pp]: pr, [pc]: pa, [pa]: pc };              // прямо: радиус ↔ платформа, кольцо ↔ кольцо
    N.radius = pr; N.cw = pc; N.ccw = pa;
    cross[T.key] = N;
    const B = addNode('end:plat:' + T.key, 'end', edges['plat:' + T.key].b); port(B, 'plat:' + T.key, edges['plat:' + T.key].L, -1);
  }
  // стрелка на ребре E в точке s: ветка B начинается в ней; по шерсти — та сторона E, куда ветка уходит вперёд
  const tap = (id, E, s, B, o = {}) => {
    const q = edgeAt(E, s), qb = edgeAt(B, 0), face = q.ux * qb.ux + q.uy * qb.uy >= 0 ? 1 : -1;
    const N = addNode(id, 'switch', q, { face, ...o });
    N.toe = port(N, E.id, s, -face); N.main = port(N, E.id, s, face); N.branch = port(N, B.id, 0, 1);
    return N;
  };
  const endAt = (id, E, o = {}) => { const N = addNode(id, 'end', E.b, o); port(N, E.id, E.L, -1); return N; };
  // отводы с радиусов
  for (const R of SPURS) {
    const tb = tubes[R.tube], p0 = { x: tb.a.x + tb.ux * R.s, y: tb.a.y + tb.uy * R.s };
    const pts = [p0, ...STATIONS.filter(S => S.spur === R.id).map(S => { const l = byId(locs, S.id); if (!l) throw new Error('нет станции ' + S.id); return footOf(l); })];
    const B = addEdge('spur:' + R.id, 'spur', R.tube, pts, { parent: R.tube });
    tap('sw:' + R.id, tb, R.s, B); endAt('end:' + R.id, B);
  }
  // станции кольца: ближе NEAR к следу — проходные; дальше — отвод под углом SPUR к следу, стрелка — по шерсти со стороны face
  const ringStops = [];
  const arcList = cup.arcs.map(a => edges[a.id]);
  for (const S of STATIONS.filter(q => q.ring)) {
    const l = byId(locs, S.id); if (!l) throw new Error('нет станции ' + S.id);
    const F = footOf(l); let best = null;
    for (const E of arcList) { const q = nearOn(E, F); if (!best || q.d < best.d) best = { ...q, E }; }
    if (best.d < RING.NEAR) { ringStops.push({ S, F, E: best.E, s: best.s, pass: true }); continue; }
    // по шерсти едут в сторону face (по ребру дуги +1 — по часовой); стрелка — раньше проекции, где ветка к станции уходит под углом SPUR
    const E = best.E, f = S.face || 1, want = Math.cos(RING.SPUR * Math.PI / 180);
    const cosAt = s => { const q = edgeAt(E, s), vx = F.x - q.x, vy = F.y - q.y, vl = Math.hypot(vx, vy) || 1; return (q.ux * f * vx + q.uy * f * vy) / vl; };
    // lo — далеко до проекции (ветка уходит почти вдоль следа), hi — сама проекция (поперёк): угол растёт от lo к hi
    let lo = clamp(best.s - f * 6000, 1, E.L - 1), hi = best.s;
    for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (cosAt(m) > want) lo = m; else hi = m; }
    const s = clamp((lo + hi) / 2, 1, E.L - 1), q = edgeAt(E, s), id = S.sid;
    const B = addEdge('spur:' + id, 'spur', E.id, [{ x: q.x, y: q.y }, F], { parent: E.id });
    tap('sw:' + id, E, s, B); endAt('end:' + id, B);
    ringStops.push({ S, F, E: B, s: B.L, pass: false, spur: id });
  }
  // ── пасхальные ветки ──
  // A: второй след — та же r(θ), сдвинутая; пересечение с первым над дугой «Бездна» → мачта; обрубок — по второму следу наружу
  const eggs = {};
  {
    const G = EGG.stub, dx = Math.cos(G.DIR * Math.PI / 180) * G.MAG, dy = Math.sin(G.DIR * Math.PI / 180) * G.MAG, NPT = 2880;
    const trace2 = []; for (let i = 0; i < NPT; i++) { const th = i / NPT * TAU, r = cup.rAt(th); trace2.push({ x: cup.C.x + Math.cos(th) * r + dx, y: cup.C.y + Math.sin(th) * r + dy }); }
    const WN = edges.WN; let X = null;
    for (let i = 0; i < NPT && !X; i++) for (let j = 1; j < WN.pts.length; j++) {
      const x = segX(trace2[i], trace2[(i + 1) % NPT], WN.pts[j - 1], WN.pts[j]);
      if (x) { X = { ...x, i, s: WN.cum[j - 1] + dist(WN.pts[j - 1], WN.pts[j]) * x.u }; break; }
    }
    if (!X) throw new Error('второй след не пересекает дугу «Бездна» → мачта');
    // от пересечения — по второму следу в ту сторону, где он снаружи первого
    const outside = p => dist(p, cup.C) > cup.rAt(Math.atan2(p.y - cup.C.y, p.x - cup.C.x));
    const walk = step => { const out = [{ x: X.x, y: X.y }]; let m = step > 0 ? X.i + 1 : X.i; for (let n = 0; n < NPT; n++, m += step) out.push(trace2[((m % NPT) + NPT) % NPT]); return out; };
    const fw = walk(1), bw = walk(-1), path = outside(fw[6]) ? fw : bw, pts = cutPoly(path, G.LEN);
    const B = addEdge('egg:stub', 'egg', 'WN', pts, { egg: 'stub', parent: 'WN' });
    tap('sw:stub', WN, X.s, B, { egg: 'stub' }); endAt('end:stub', B, { egg: 'stub' });
    eggs.stub = { edge: B.id, sw: 'sw:stub', shift: { x: dx, y: dy } };
  }
  // B: петля «ракеткой» — стебель внутрь, горло (две касательные) и вытянутая вдоль следа голова; въезд со стебля — по часовой.
  // В кольце 9 места нет: у пагоды внутрь от следа кольца 9 ≈250 ед., наружу — огонь; стрелка — в кольце 9, петля — в кольце 8
  {
    const G = EGG.loop, E = edges[G.arc], q = edgeAt(E, G.AT), a = G.ANGLE * Math.PI / 180;
    const nx = -q.uy, ny = q.ux, inn = (cup.C.x - q.x) * nx + (cup.C.y - q.y) * ny > 0 ? 1 : -1;   // «внутрь» — к центру следа
    const dx = Math.cos(a) * q.ux + Math.sin(a) * nx * inn, dy = Math.cos(a) * q.uy + Math.sin(a) * ny * inn;
    const J = { x: q.x + dx * G.STEM, y: q.y + dy * G.STEM };
    let ux = dx + (q.ux - dx) * G.AXIS, uy = dy + (q.uy - dy) * G.AXIS; const ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
    const vx = -uy, vy = ux, be = G.THROAT * Math.PI / 180, d0 = 1 / Math.sin(be), g = Math.PI / 2 - be;
    // голова: круг радиуса 1 с горлом из касательных под углом THROAT, растянутый вдоль оси в A раз и поперёк — в WIDE; рука, не циркуль
    const head = A => {
      const out = [{ x: J.x, y: J.y }], n = 72;
      for (let k = 0; k <= n; k++) {
        const ph = Math.PI + g + (TAU - 2 * g) * k / n, w = 1 + 0.035 * Math.sin(2 * (ph - Math.PI - g)) * Math.sin(Math.PI * k / n);
        const lx = (d0 + Math.cos(ph) * w) * A, ly = Math.sin(ph) * w * G.WIDE;
        out.push({ x: J.x + ux * lx + vx * ly, y: J.y + uy * lx + vy * ly });
      }
      out.push({ x: J.x, y: J.y });
      return out;
    };
    let A = G.WIDE * 2; for (let it = 0; it < 60; it++) A *= Math.pow(G.LEN / cumOf(head(A)).pop(), 0.8);
    let lp = head(A);
    // по часовой на карте (y вниз): площадь по Гауссу > 0; иначе — обратный ход
    let S2 = 0; for (let i = 1; i < lp.length; i++) S2 += lp[i - 1].x * lp[i].y - lp[i].x * lp[i - 1].y;
    if (S2 < 0) lp = lp.reverse();
    const stem = addEdge('egg:stem', 'egg', G.arc, [{ x: q.x, y: q.y }, J], { egg: 'loop', parent: G.arc });
    tap('sw:loop', E, G.AT, stem, { egg: 'loop' });
    const loop = addEdge('egg:loop', 'egg', G.arc, lp, { egg: 'loop', parent: G.arc, closed: true });
    const N = addNode('neck', 'neck', J, { egg: 'loop' });
    N.stem = port(N, stem.id, stem.L, -1); N.l1 = port(N, loop.id, 0, 1); N.l2 = port(N, loop.id, loop.L, -1);
    eggs.loop = { edge: loop.id, stem: stem.id, sw: 'sw:loop', neck: 'neck' };
  }
  // ── станции ──
  const stations = [hub];
  for (const S of STATIONS) {
    if (S.hub) continue;
    const l = byId(locs, S.id); if (!l) throw new Error('нет станции ' + S.id);
    const p = footOf(l), base = { ...S, id: l.id, key: S.id, place: p, name: l.name || '', canon: S.canon };
    let st;
    if (S.tube) {                                                    // проходная — проекцией на трубу (подвал в 335 ед. сбоку, крипта — в 94, собор — в 52)
      const tb = tubes[S.tube], s = clamp((p.x - tb.a.x) * tb.ux + (p.y - tb.a.y) * tb.uy, 0, tb.L), off = Math.abs((p.x - tb.a.x) * tb.uy - (p.y - tb.a.y) * tb.ux);
      st = { ...base, edge: S.tube, tube: S.tube, s, off, x: tb.a.x + tb.ux * s, y: tb.a.y + tb.uy * s };
    } else if (S.far) {                                              // дальняя — у упора платформы
      const E = edges['plat:' + S.far];
      st = { ...base, edge: E.id, tube: E.id, s: E.L, off: dist(p, E.b), x: E.b.x, y: E.b.y, end: true };
      tubes[S.far].far = st;
    } else if (S.spur) {
      const E = edges['spur:' + S.spur], q = nearOn(E, p), last = STATIONS.filter(q2 => q2.spur === S.spur).pop() === S;
      st = { ...base, edge: E.id, tube: E.id, s: last ? E.L : q.s, off: q.d, x: last ? E.b.x : edgeAt(E, q.s).x, y: last ? E.b.y : edgeAt(E, q.s).y, end: last };
    } else {
      const R = ringStops.find(q => q.S === S), E = R.E, q = edgeAt(E, R.s);
      st = { ...base, edge: E.id, tube: E.id, s: R.s, off: dist(p, q), x: q.x, y: q.y, end: !R.pass, pass: R.pass };
    }
    edges[st.edge].stations.push(st); stations.push(st);
  }
  for (const k in edges) edges[k].stations.sort((a, b) => a.s - b.s);
  // ── узлы: устья по ходу (левое → правое), нормальное положение ──
  for (const N of Object.values(nodes)) {
    N.appr = N.ports.map(() => null);
    const turn = (pi, po) => { let d = N.ports[po].b - (N.ports[pi].b + Math.PI); while (d <= -Math.PI) d += TAU; while (d > Math.PI) d -= TAU; return d; };
    if (N.kind === 'switch') {
      const legs = [N.main, N.branch].sort((a, b) => turn(N.toe, a) - turn(N.toe, b));
      N.appr[N.toe] = { opts: legs, normal: legs.indexOf(N.main), key: N.id };
    } else if (N.kind === 'cross') {
      for (let pi = 0; pi < N.ports.length; pi++) {
        const opts = N.ports.map((_, j) => j).filter(j => j !== pi).sort((a, b) => turn(pi, a) - turn(pi, b));
        N.appr[pi] = { opts, normal: opts.indexOf(N.pair[pi]), key: N.id + ':' + pi };
      }
    }
  }
  for (const k in edges) edges[k].joints.sort((a, b) => a.s - b.s);
  // кромки колец вдоль рёбер (у труб — прежним счётом этапа 0)
  for (const k in edges) if (!edges[k].rings) edges[k].rings = ringsOf(edges[k], ring);
  // виды «лист на перегон» (решение сборки §4.1): общий, пять радиусов, пять дуг; рёбра вида — радиус или дуга со своими отводами,
  // пасхальными ветками и платформами на концах
  const runs = {};
  for (const k of mouths) runs[k] = { key: k, kind: 'radius', edges: [k, 'plat:' + k], ends: [k] };
  for (const A of cup.arcs) runs[A.id] = { key: A.id, kind: 'arc', edges: [A.id, 'plat:' + A.a, 'plat:' + A.b], ends: [A.a, A.b] };
  for (const E of Object.values(edges)) if ((E.kind === 'spur' || E.kind === 'egg') && runs[E.run]) runs[E.run].edges.push(E.id);
  const views = ['disc', ...mouths, ...cup.arcs.map(a => a.id)];
  return { hub, tubes, stations, mouths, nodes, edges, cup, eggs, runs, views, cross };
}
function ringsOf(E, ring, step = 10) {
  const n = Math.max(1, Math.ceil(E.L / step)), out = []; let pr = null;
  for (let i = 0; i <= n; i++) { const s = E.L * i / n, p = edgeAt(E, s), r = ring(p.x, p.y); if (r !== pr) { out.push([r, Math.round(s)]); pr = r; } }
  return out;
}

// открытые станции: городские — всегда; прочие — только сверху: been — где странник уже спускался (carttrip.js); ?cart=all — все
export function openSet(net, mode = '1', been = []) {
  return new Set(net.stations.filter(S => S.town || mode === 'all' || been.includes(S.id)).map(S => S.id));
}
// до какой ед. трубы нить сплошная: дальше по ходу от узла есть открытая станция (на трубе, на её отводе или дальняя) — до неё
// сплошная, дальше «· · ·»
export function solidTo(net, key, open) {
  const tb = net.tubes[key]; let s = 0;
  for (const S of tb.stations) if (open.has(S.id)) s = Math.max(s, S.s);
  for (const N of Object.values(net.nodes)) if (N.kind === 'switch' && !N.egg && N.ports[N.main].e === key && net.edges[N.ports[N.branch].e].stations.some(S => open.has(S.id))) s = Math.max(s, N.ports[N.main].s);
  if (tb.far && open.has(tb.far.id)) s = tb.L;
  return s;
}
// сплошные куски рёбер: { id ребра: [s0, s1] | null }. Труба — до дальней открытой (solidTo); отвод и платформа — от начала до дальней
// открытой станции на нём; дуга — между крайними открытыми точками на ней (дальняя станция конца, проходная, стрелка отвода к
// открытой). Пасхальные ветки сюда не входят: их рисует карандаш
export function solidOf(net, open) {
  const out = {};
  for (const E of Object.values(net.edges)) {
    if (E.kind === 'egg') { out[E.id] = null; continue; }
    if (E.kind === 'tube') { const s = solidTo(net, E.id, open); out[E.id] = s > 0 ? [0, s] : null; continue; }
    if (E.kind === 'spur' || E.kind === 'plat') { let s = -1; for (const S of E.stations) if (open.has(S.id)) s = Math.max(s, S.s); out[E.id] = s >= 0 ? [0, s] : null; continue; }
    const marks = [];
    if (open.has(net.tubes[E.from].far.id)) marks.push(0);
    if (open.has(net.tubes[E.to].far.id)) marks.push(E.L);
    for (const S of E.stations) if (open.has(S.id)) marks.push(S.s);
    for (const j of E.joints) { const N = net.nodes[j.node]; if (N.kind === 'switch' && !N.egg && net.edges[N.ports[N.branch].e].stations.some(S => open.has(S.id))) marks.push(j.s); }
    out[E.id] = marks.length >= 2 ? [Math.min(...marks), Math.max(...marks)] : null;
  }
  return out;
}

// ── ход ──
// состояние: at — 'hub' (на круге) или 'tube' (на пути — на любом ребре); edge — ребро (tube — то же, имя этапа 0; на круге — выбранное
// устье); s — ед. от начала ребра (у трубы — от узла); dir — куда стоит лицом по ребру (+1 — к его концу: у трубы — наружу); v — ход,
// ед/с (не меньше нуля, по dir); ph — такт рычага (−1 — стоит); mouth — устье круга; turn… — поворот круга (этап 0); latch — защёлка, с;
// rev — сколько держат «назад» на стоянке; lockFwd, lockBack — клавишу держат с прошлого дела; glints — отблески уголька на диодах
// ({ e, s, t }); ev — события последнего шага.
// Вторая редакция: blades — перья стрелок, что не в нормальном положении или идут ({ ключ подхода: { at, to, normal, n, passedAt,
// back } }; в карман не пишутся); armed — ключ стрелки «в руке», armedD — сколько до неё; sw… — шаг пера как у круга; calm — сколько
// секунд рычаг стоит; neck — перо шейки петли; found — найденные пасхальные ветки (без них их стрелки в руку не идут); view —
// вид в пути, holdD — сколько ещё держать общий вид на выезде со стоянки; walked — опись пройденного (решение сборки §4.4: «пройденные
// рёбра — опись странника»): { id ребра: [[от, до], …] } ед. по ребру, слитые; walkN — сколько раз опись прирастала (карман пишут
// по нему, а не каждый кадр)
export function cartState(net, at = { tube: net.mouths[0] }) {
  const tube = at.tube || net.mouths[0];
  const st = { at: 'hub', tube, edge: tube, s: 0, dir: 1, v: 0, ph: -1, strokes: 0, mouth: Math.max(0, net.mouths.indexOf(tube)),
    turn: 0, turnTo: 0, turnDir: 0, turnWait: 0, turnHeld: false, turnQueue: false, latch: 0, rev: 0, lockFwd: false, lockBack: false, goal: -1, aim: null, tap: 0, off: 0, t: 0, glints: [], ev: [], braking: false, pushing: false, dist: 0,
    blades: {}, armed: null, armedD: Infinity, swDir: 0, swWait: 0, swHeld: false, swQueue: false, swPrev: 0, busyAt: -9, calm: 0, neck: { at: 0, lock: null, twitch: -9, strokes: 0 },
    found: new Set(), view: tube, holdD: 0, walked: new Map(), walkN: 0 };
  if (at.s !== undefined && at.s > 0) placeCart(net, st, tube, at.s, at.dir || 1, at.v || 0);
  return st;
}

// шаг хода; keys — { fwd, back, left, right } (W/↑, S/↓, A, D; стик — stickKeys ниже)
export function cartStep(net, st, dt, keys = {}) {
  st.ev = [];
  const n = Math.max(1, Math.ceil(dt / CART.SUB)), h = dt / n;
  for (let i = 0; i < n; i++) sub(net, st, h, keys);
  st.glints = st.glints.filter(g => st.t - g.t < CART.GLOW);
  return st;
}
const turnKey = K => K.right && !K.left ? 1 : K.left && !K.right ? -1 : 0;   // куда ведут круг и перо: D — по часовой (направо), A — против (налево)
function sub(net, st, h, K) {
  st.t += h;
  const C = CART;
  if (!K.fwd) st.lockFwd = false;
  if (!K.back) st.lockBack = false;
  if (st.at === 'hub') {
    st.v = 0; st.braking = false; st.pushing = false; st.ph = -1; st.calm += h;
    if (st.latch > 0) { st.latch = Math.max(0, st.latch - h); return; }      // защёлка: стоишь, круг не идёт
    if (st.turnTo) {
      if (st.goal >= 0 && turnKey(K)) { st.goal = -1; st.tap = turnKey(K); }        // круг шёл сам, а его повели: дойдёт до щелчка — и шаг туда, куда повели
      st.turn += h / C.TURN;
      if (st.turn >= 1) {                                                         // круг дошёл до устья: храповик — и круг встал
        st.mouth = (st.mouth + st.turnTo + net.mouths.length) % net.mouths.length; st.tube = st.edge = net.mouths[st.mouth]; st.turn = 0;
        st.ev.push({ k: 'click' }); if (st.mouth === st.goal) st.goal = -1;
        if (st.tap) { st.turnTo = st.tap; st.tap = 0; st.turnWait = 0; st.ev.push({ k: 'turn', d: st.turnTo }); return; }
        // круг встал. Дальше в ту же сторону — не раньше WAIT после щелчка: держат через щелчок или нажали снова — пойдёт, когда
        // выйдет срок; отпустили по щелчку — стоит (и на стике). Частить и тут бесполезно: касания не быстрее, чем держать
        st.turnDir = st.turnTo; st.turnTo = 0; st.turnWait = C.WAIT; st.turnHeld = turnKey(K) === st.turnDir; st.turnQueue = false;
      }
      return;
    }
    const d = turnKey(K); if (d) st.goal = -1;                                     // повели рукой — дальше круг слушается руки
    if (st.turnWait > 0) {
      st.turnWait = Math.max(0, st.turnWait - h);
      if (d !== st.turnDir) st.turnHeld = false; else if (!st.turnHeld) st.turnQueue = true;
      if (st.turnWait === 0 && (st.turnHeld || st.turnQueue)) { st.turnHeld = st.turnQueue = false; st.turnTo = st.turnDir; st.turn = 0; st.ev.push({ k: 'turn', d: st.turnTo }); return; }
      if (d === st.turnDir) return;                                                // ждут срока
    }
    if (d) {                                                                       // свободен (или повели в другую сторону) — сразу
      st.turnWait = 0; st.turnHeld = st.turnQueue = false;
      st.turnTo = d; st.turn = 0; st.ev.push({ k: 'turn', d }); return;
    }
    // приехал — круг сам идёт к устью, что назвала поездка (st.aim: carttrip.js mouthOf); «вперёд» зажато — дойдёт и поедет
    if (st.goal >= 0 && st.goal !== st.mouth && !(st.turnWait > 0)) { const n = net.mouths.length, k = (st.goal - st.mouth + n) % n; st.turnTo = k <= n / 2 ? 1 : -1; st.turn = 0; st.ev.push({ k: 'turn', d: st.turnTo, auto: true }); return; }
    if (K.fwd && !K.back && !st.lockFwd) {                                     // выехать в выбранное устье (приехал с зажатым «вперёд» — отпусти)
      st.at = 'tube'; st.tube = st.edge = net.mouths[st.mouth]; st.s = 0; st.dir = 1; st.v = 0; st.rev = 0; st.turnWait = 0; st.turnHeld = st.turnQueue = false;
      st.view = st.edge; st.holdD = 0; st.swPrev = turnKey(K);
      st.ev.push({ k: 'depart', tube: st.tube });
    } else return;
  }
  // у упора вперёд ехать некуда: новое нажатие «вперёд» или «назад» разворачивает сразу (30.12: новичок стоял в тупике, и ничего не отвечало)
  if (st.v === 0 && ((K.fwd && !K.back && !st.lockFwd) || (K.back && !K.fwd && !st.lockBack)) && atEnd(net, st)) { flip(st); if (K.back) st.lockBack = true; }
  if (st.off > 0) st.off = Math.max(0, st.off - h);
  // рычаг: такт свой; новый размах — только с концом прежнего и только если держат «вперёд» (тормоз — нет). off — руки на стрелке: рычаг ждёт, пока перо не встанет
  const want = K.fwd && !K.back && !st.lockFwd && !(st.off > 0);
  if (st.ph >= 0) {
    const was = st.ph; st.ph += h;
    if (was < C.WORK && st.ph >= C.WORK) st.ev.push({ k: 'peak' });              // перелом размаха: лязг
    if (st.ph >= C.T) { if (want) { st.ph -= C.T; st.strokes++; st.ev.push({ k: 'stroke' }); } else st.ph = -1; }
  } else if (want) { st.ph = 0; st.strokes++; st.ev.push({ k: 'stroke' }); }
  st.calm = st.ph < 0 ? st.calm + h : 0;                                         // покой рычага (шейка петли)
  st.pushing = st.ph >= 0 && st.ph < C.WORK && !K.back;
  st.braking = !!K.back && st.v > 0;
  let a = -st.v / C.TAU;
  if (st.braking) a = -brakeAt(net, st);
  else if (st.pushing) a += Math.max(0, Math.min(C.DV, C.VMAX - st.v)) / C.WORK;
  const v0 = st.v;
  st.v = Math.max(0, st.v + a * h);
  if (st.braking && st.v === 0) st.lockBack = true;                            // встал на тормозе: «назад» держат — стоит; развернуться — отпустив
  if (!st.pushing && !st.braking && st.v < C.STOP && st.v < v0) st.v = 0;     // накат кончился — стоит; дрейфа нет
  // тронулся со стоянки у станции: развилка ближе HOLD — общий вид держится, пока её не проехал (без двойного прыжка кадра)
  if (v0 < 1 && st.v >= 1 && stationUnder(net, st)) { const F = forkAhead(net, st); st.holdD = F && F.d < SW.HOLD ? F.d + 1 : 0; }
  hands(net, st, h, K);
  neckStep(net, st, h);
  const ds = st.v * h;
  st.dist += ds;
  if (st.holdD > 0) st.holdD = Math.max(0, st.holdD - ds);
  if (ds > 0) move(net, st, ds, K);
  if (st.at === 'hub') return;
  // разворот на стоянке: держат «назад», а ход уже ноль
  if (st.v === 0 && K.back && !K.fwd && !st.lockBack) {
    st.rev += h;
    if (st.rev >= C.REVERSE) { flip(st); st.lockBack = true; }                                   // ещё раз — только отпустив
  } else st.rev = 0;
}
// развернуться на месте. Перевод на один проход: пройденные перья возвращаются сразу, не дожидаясь 200 ед. (иначе за спиной у перекрёстка
// оставалась щёлка на той ноге, куда теперь везёт «прямо» — правка по проверке кода)
function flip(st) {
  st.dir = -st.dir; st.rev = 0; st.ph = -1; st.ev.push({ k: 'reverse' });
  for (const k in st.blades) if (st.blades[k].passedAt !== undefined) st.blades[k].passedAt = -Infinity;
}
const atEnd = (net, st) => { const J = nextJoint(net.edges[st.edge], st.s, st.dir); return Math.abs(J.s - st.s) < 1e-3 && net.nodes[J.node].kind === 'end'; };
// тормоз у станции: тормозят, когда она впереди или только что под вагонеткой, — вагонетка встаёт у неё, а не в пятистах единицах за ней (30.12: на полном ходу
// поймать станцию посреди трубы можно было за три четверти секунды). Крепче обычного — не больше чем в HARD раз; станции рядом нет — тормоз прежний
function brakeAt(net, st) {
  const C = CART, full = st.v * st.v / (2 * C.B); let d = Infinity;
  for (const S of net.edges[st.edge].stations) { const q = (S.s - st.s) * st.dir; if (q > -0.88 * C.CATCH && q < d) d = q; }
  if (!(d < full + 0.5 * C.CATCH)) return C.B;
  return clamp(st.v * st.v / (2 * (d > 1 ? d : 0.9 * C.CATCH + d)), 0.7 * C.B, C.HARD * C.B);
}

// ── граф: следующий узел по ходу, сквозь узел, ход по рёбрам ──
// ближайший узел ребра строго впереди по ходу; стоит в самом конце ребра — узел конца
function nextJoint(E, s, dir) {
  const J = E.joints;
  if (dir > 0) { for (const j of J) if (j.s > s + EPS) return j; return J[J.length - 1]; }
  for (let i = J.length - 1; i >= 0; i--) if (J[i].s < s - EPS) return J[i];
  return J[0];
}
// через какое устье узла N вагонетка в него входит (устье смотрит туда, откуда она пришла)
function portIn(N, e, s, dir) { return N.ports.findIndex(p => p.e === e && Math.abs(p.s - s) < 1e-3 && p.out === -dir); }
// куда ведёт узел N из устья pi: по перу (стрелка, перекрёсток), к острию (против шерсти), по шейке; commit — вагонетка проходит
// узел сейчас: события (крестовина, пружина) и отметка «прошёл» для возврата пера
function routeOf(net, st, N, pi, commit = false) {
  if (N.kind === 'neck') {
    if (pi === N.stem) { if (commit) st.ev.push({ k: 'frog', node: N.id }); return N.l1; }
    const exit = st.neck.lock !== null ? st.neck.lock : st.calm >= SW.CALM;
    if (commit) { st.ev.push({ k: 'frog', node: N.id }); st.ev.push({ k: exit ? 'exit' : 'lap', node: N.id }); st.neck.lock = null; }
    return exit ? N.stem : pi === N.l1 ? N.l2 : N.l1;
  }
  const A = N.appr[pi];
  if (A) {                                                                        // по шерсти: куда стоит перо
    const b = st.blades[A.key], pos = b ? Math.round(b.at) : A.normal, po = A.opts[pos];
    if (commit) { st.ev.push({ k: 'frog', node: N.id }); if (b) b.passedAt = st.dist; }
    return po;
  }
  if (N.kind === 'switch') {                                                      // против шерсти: к острию; перо не сюда — пружина
    if (commit) {
      const T = N.appr[N.toe], b = st.blades[T.key], pos = b ? Math.round(b.at) : T.normal;
      st.ev.push({ k: 'frog', node: N.id });
      if (T.opts[pos] !== pi) st.ev.push({ k: 'spring', node: N.id });
    }
    return N.toe;
  }
  return -1;
}
// сквозь узел: перенести вагонетку на ребро выхода; упор и круг узла — встать
function through(net, st, N, K) {
  const pi = portIn(N, st.edge, st.s, st.dir);
  if (N.kind === 'end' || pi < 0) { if (st.v > 2) st.ev.push({ k: 'bump', v: st.v }); st.v = 0; st.ph = -1; st.lockFwd = !!(K && K.fwd); return false; }   // упор: брус поперёк, глухой удар; рычаг стоит, пока «вперёд» не нажмут снова
  if (N.kind === 'hub') {                                                         // узел: защёлка ловит
    st.ev.push({ k: 'latch', v: st.v });
    st.at = 'hub'; st.s = 0; st.v = 0; st.ph = -1; st.latch = CART.LATCH; st.mouth = net.mouths.indexOf(st.edge); st.turn = 0; st.turnTo = 0; st.dir = 1; st.lockFwd = !!K.fwd;
    st.turnDir = 0; st.turnWait = 0; st.turnHeld = st.turnQueue = false; st.goal = st.aim ? net.mouths.indexOf(st.aim(st.edge)) : -1;
    st.braking = false; st.pushing = false; st.rev = 0; st.holdD = 0;
    return false;
  }
  const po = routeOf(net, st, N, pi, true), P = N.ports[po];
  st.edge = st.tube = P.e; st.s = P.s; st.dir = P.out;
  if (N.kind === 'cross' && net.edges[P.e].kind !== 'plat') st.view = net.edges[P.e].run;   // вид меняется только на перекрёстке
  return true;
}
// пройти ds ед. по графу: стыки колеи и диоды по своду — что прошли; узлы — сквозь
function move(net, st, ds, K) {
  for (let guard = 0; ds > 1e-9 && guard < 32; guard++) {
    const E = net.edges[st.edge], J = nextJoint(E, st.s, st.dir), gap = Math.abs(J.s - st.s);
    const s0 = st.s, s1 = gap > ds ? st.s + st.dir * ds : J.s;
    marks(st, E, s0, s1);
    st.s = s1;
    if (gap > ds) return;
    ds -= gap;
    if (!through(net, st, net.nodes[J.node], K)) return;
  }
}
function marks(st, E, s0, s1) {
  if (s0 === s1) return;
  if (E.kind !== 'egg') walkAdd(st.walked, E.id, s0, s1) && st.walkN++;      // опись пройденного (пасхальные ветки — карандашом, F)
  const j0 = Math.floor(s0 / CART.JOINT), j1 = Math.floor(s1 / CART.JOINT);
  if (j0 !== j1) st.ev.push({ k: 'joint', v: st.v });
  const d0 = Math.floor(s0 / CART.DIODE), d1 = Math.floor(s1 / CART.DIODE);
  if (d0 !== d1) for (let d = Math.min(d0, d1) + 1; d <= Math.max(d0, d1); d++) st.glints.push({ e: E.id, s: d * CART.DIODE, t: st.t });
}
// ── опись пройденного (решение сборки §4.4; лист рисует пройденное твёрдо, непройденное бледно). W — Map: id ребра → слитые отрезки
// [от, до] (ед. по ребру). Пустой отрезок не пишется; соседние ближе WALK_JOIN ед. сливаются. Отдаёт true, если опись приросла ──
export const WALK_JOIN = 2;
export function walkAdd(W, id, a, b) {
  if (a > b) [a, b] = [b, a];
  if (!(b - a >= 1e-6)) return false;
  const L = W.get(id) || [];
  for (const q of L) if (q[0] <= a + 1e-6 && q[1] >= b - 1e-6) return false;        // уже в описи
  const out = []; let lo = a, hi = b;
  for (const q of L) { if (q[1] < lo - WALK_JOIN || q[0] > hi + WALK_JOIN) out.push(q); else { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[1]); } }
  out.push([lo, hi]); out.sort((p, q) => p[0] - q[0]); W.set(id, out);
  return true;
}
// пройдено ли ребро в точке s
export function walkedAt(W, id, s) { const L = W && W.get(id); if (!L) return false; for (const q of L) if (s >= q[0] - 1e-6 && s <= q[1] + 1e-6) return true; return false; }
// опись → карман ([[id, от, до], …], целыми ед.) и обратно: белый список — рёбра сети (пасхальных веток в описи нет), отрезки — в
// пределах ребра; мусор отбрасывается
export function walkPack(W) { const out = []; for (const [id, L] of W) for (const q of L) out.push([id, Math.floor(q[0]), Math.ceil(q[1])]); return out; }
export function walkUnpack(net, rows) {
  const W = new Map();
  if (!Array.isArray(rows)) return W;
  for (const r of rows) {
    if (!Array.isArray(r) || r.length !== 3 || typeof r[0] !== 'string' || typeof r[1] !== 'number' || typeof r[2] !== 'number') continue;   // числа — только числами
    const E = net.edges[r[0]], a = r[1], b = r[2];
    if (!E || E.kind === 'egg' || !Number.isFinite(a) || !Number.isFinite(b)) continue;
    walkAdd(W, E.id, clamp(Math.min(a, b), 0, E.L), clamp(Math.max(a, b), 0, E.L));
  }
  return W;
}

// ближайшая стрелка с выбором впереди по ходу («в руке»): сквозь узлы без выбора — по их перу, до AHEAD ед. Пасхальная стрелка, чью ветку
// не нашли, в руку не идёт — едешь по её нормальному положению. Отдаёт { key, node, pi, opts, normal, d } или null
export function ahead(net, st, limit = SW.AHEAD) {
  if (st.at === 'hub') return null;
  let e = st.edge, s = st.s, dir = st.dir, d = 0;
  for (let n = 0; n < 24; n++) {
    const E = net.edges[e], J = nextJoint(E, s, dir); d += Math.abs(J.s - s); if (d > limit) return null;
    const N = net.nodes[J.node], pi = portIn(N, e, J.s, dir);
    if (pi < 0 || N.kind === 'hub' || N.kind === 'end' || N.kind === 'neck') return null;   // за шейкой — как ляжет перо: руки там ничего не решают
    const A = N.appr[pi];
    if (A && !(N.egg && !st.found.has(N.egg))) return { key: A.key, node: N.id, pi, opts: A.opts, normal: A.normal, d };
    const po = routeOf(net, st, N, pi), P = N.ports[po]; e = P.e; s = P.s; dir = P.out;
  }
  return null;
}
// пройти по ходу от вагонетки — сквозь узлы так, как их сейчас пройдёт она (по перу, к острию, по шейке); fn(узел, ед. до него,
// ребро и s, откуда в него входят) — на каждом узле; fn вернул true — стоп. Упор и круг узла — конец пути. Для следующих рук (эхо
// тупика, кот, ниши): что впереди и как далеко
export function walkAhead(net, st, limit, fn) {
  if (st.at === 'hub') return;
  let e = st.edge, s = st.s, dir = st.dir, d = 0;
  for (let n = 0; n < 32; n++) {
    const E = net.edges[e], J = nextJoint(E, s, dir); d += Math.abs(J.s - s); if (d > limit) return;
    const N = net.nodes[J.node], pi = portIn(N, e, J.s, dir);
    if (fn(N, d, e, J.s) === true || pi < 0 || N.kind === 'hub' || N.kind === 'end') return;
    const P = N.ports[routeOf(net, st, N, pi)]; e = P.e; s = P.s; dir = P.out;
  }
}
// путь от вагонетки ломаной мира (пасхалка D: кот выходит по нити из-за края круга света): sgn = +1 — куда стоит лицом, −1 — за
// спиной; сквозь узлы — так, как их сейчас прошла бы вагонетка (по перу, к острию, по шейке; перья не трогает); упор и круг узла —
// конец. Точки через step ед., первая — сама вагонетка
export function trackFrom(net, st, sgn, len, step = 40) {
  if (st.at === 'hub') return [];
  let e = st.edge, s = st.s, dir = st.dir * sgn, d = 0;
  const p0 = edgeAt(net.edges[e], s), out = [{ x: p0.x, y: p0.y }], rs = sgn > 0 ? st : { ...st, dir };
  for (let n = 0; n < 32; n++) {
    const E = net.edges[e], J = nextJoint(E, s, dir), gap = Math.abs(J.s - s);
    for (let u = step; u < gap && d + u < len; u += step) { const q = edgeAt(E, s + dir * u); out.push({ x: q.x, y: q.y }); }
    if (d + gap >= len) { const q = edgeAt(E, s + dir * (len - d)); out.push({ x: q.x, y: q.y }); return out; }
    d += gap; { const q = edgeAt(E, J.s); out.push({ x: q.x, y: q.y }); }
    const N = net.nodes[J.node], pi = portIn(N, e, J.s, dir);
    if (pi < 0 || N.kind === 'hub' || N.kind === 'end') return out;
    const P = N.ports[routeOf(net, rs, N, pi)]; e = P.e; s = P.s; dir = P.out;
  }
  return out;
}
// кольцо одной длиной (для следующих рук: звон по кольцу): s ед. по часовой от перекрёстка мачты → { edge, s, x, y, ux, uy }; и обратно —
// где по кольцу точка ребра дуги
export function ringPos(net, s) {
  const arcs = net.cup.arcs.map(a => net.edges[a.id]), L = arcs.reduce((q, E) => q + E.L, 0); s = ((s % L) + L) % L;
  for (const E of arcs) { if (s <= E.L) return { edge: E.id, s, ...edgeAt(E, s) }; s -= E.L; }
  const E = arcs[arcs.length - 1]; return { edge: E.id, s: E.L, ...edgeAt(E, E.L) };
}
export function ringS(net, edge, s) { let acc = 0; for (const a of net.cup.arcs) { if (a.id === edge) return acc + s; acc += net.edges[a.id].L; } return -1; }
// ближайшая развилка впереди (любой узел, кроме упора и круга): { node, d } или null
function forkAhead(net, st) {
  const E = net.edges[st.edge], J = nextJoint(E, st.s, st.dir), N = net.nodes[J.node], d = Math.abs(J.s - st.s);
  return N.kind === 'switch' || N.kind === 'cross' || N.kind === 'neck' ? { node: N.id, d } : null;
}

// ── руки на стрелках (решение сборки §2.2–2.3) ──
function hands(net, st, h, K) {
  const A = ahead(net, st), key = A ? A.key : null;
  if (key !== st.armed) { st.armed = key; st.swWait = 0; st.swHeld = st.swQueue = false; st.swDir = 0; }
  st.armedD = A ? A.d : Infinity;
  if (A && !st.blades[key]) st.blades[key] = { at: A.normal, to: A.normal, normal: A.normal, n: A.opts.length, back: false };
  // перо идёт своим ходом BLADE с на шаг; дошло — щелчок (у пера «в руке» дальше — как у круга: держат — шаг через WAIT, нажали снова — тоже)
  for (const k in st.blades) {
    const b = st.blades[k]; if (b.at === b.to) continue;
    const step = h / SW.BLADE, dd = b.to - b.at;
    if (Math.abs(dd) > step + 1e-9) { b.at += Math.sign(dd) * step; continue; }
    {
      b.at = b.to; st.ev.push({ k: b.back ? 'return' : 'blade', key: k });
      if (k === st.armed && !b.back) { st.swWait = CART.WAIT; st.swHeld = turnKey(K) === st.swDir; st.swQueue = false; }
      b.back = false;
    }
  }
  // перевод на один проход: не «в руке» — перо назад в нормальное, когда вагонетка ушла за стрелку на BACK ед. или развернулась прочь
  for (const k in st.blades) {
    if (k === st.armed) continue;
    const b = st.blades[k];
    if (b.at === b.normal && b.to === b.normal) { delete st.blades[k]; continue; }
    if (b.to !== b.normal && (b.passedAt === undefined || st.dist - b.passedAt >= SW.BACK)) { b.to = b.normal; b.back = true; }
  }
  // шаг пера — как у круга узла: A/D, держишь — следующий через WAIT после щелчка, нажал снова в срок — тоже
  const d = turnKey(K), press = d !== 0 && d !== st.swPrev; st.swPrev = d;
  if (!A) return;
  const b = st.blades[key];
  if (b.at !== b.to) return;                                                      // перо идёт: до щелчка нажатия не считаются
  if (st.swWait > 0) {
    st.swWait = Math.max(0, st.swWait - h);
    if (d !== st.swDir) st.swHeld = false; else if (!st.swHeld) st.swQueue = true;
    if (st.swWait === 0 && (st.swHeld || st.swQueue)) { st.swHeld = st.swQueue = false; throwBlade(st, b, st.swDir, K, false); return; }
    if (d === st.swDir) return;
  }
  if (d) throwBlade(st, b, d, K, press);
}
// перевести перо на шаг в сторону d — не в запоре; «поздно» — strain не чаще BUSY с
function throwBlade(st, b, d, K, press) {
  const lock = SW.LOCK0 + st.v * SW.BLADE;
  if (st.armedD <= lock) {
    if (press && st.t - st.busyAt >= SW.BUSY) { st.busyAt = st.t; st.ev.push({ k: 'late', key: st.armed }); }
    return;
  }
  const to = clamp(b.to + d, 0, b.n - 1);
  if (to === b.to) return;                                                        // крайнее положение — упор
  if (K.fwd) { st.off = SW.BLADE; st.ph = -1; }                                      // рычаг в руках — отпускает его сам и берётся снова, как перо встанет (30.12: W с A — обычный хват, и стрелка на него молчала)
  b.to = to; b.back = false; st.swDir = d; st.swWait = 0; st.swHeld = st.swQueue = false;
  st.ev.push({ k: 'throw', key: st.armed, d });
}
// шейка петли (решение сборки §3 B): пружина без ручки. Пока рычаг ходит — перо «на круг» и на каждом размахе вздрагивает; рычаг
// стоит PULL с — перо тянется к выходу, CALM с — на выходе. Решает запор: подъехал к шейке ближе LOCK0 + v·BLADE — как стоит перо,
// так и пойдёт. Запор взят — перо заперто: покой, добранный уже за запором, его не двигает (ни скрипа, ни щелчка «на выходе», рисунок —
// по запору: правка по проверке кода — звук и рисунок говорили «выход», а вагонетка шла на круг); прошёл шейку — перо снова идёт за
// покоем. Развернулся — та же шейка и то же правило
function neckStep(net, st, h) {
  const E = net.edges[st.edge], nk = st.neck;
  if (!E || E.egg !== 'loop' || st.at === 'hub') { nk.at = 0; nk.lock = null; nk.strokes = st.strokes; return; }
  if (nk.strokes !== st.strokes) { nk.strokes = st.strokes; st.ev.push({ k: 'snap' }); nk.twitch = st.t; }   // размах — перо вздрагивает
  if (nk.lock === null) {
    const was = nk.at;
    nk.at = st.calm >= SW.CALM ? 1 : st.calm >= SW.PULL ? (st.calm - SW.PULL) / (SW.CALM - SW.PULL) * 0.85 : 0;
    if (was === 0 && nk.at > 0 && nk.at < 1) st.ev.push({ k: 'pull' });
    if (was < 1 && nk.at === 1) st.ev.push({ k: 'open' });
  }
  // запор шейки: впереди по ходу — шейка с конца петли
  if (E.kind === 'egg' && E.closed) {
    const J = nextJoint(E, st.s, st.dir), d = Math.abs(J.s - st.s);
    if (nk.lock === null && d <= SW.LOCK0 + st.v * SW.BLADE && st.v > 0) nk.lock = st.calm >= SW.CALM;
    if (nk.lock !== null && d > SW.LOCK0 + st.v * SW.BLADE + 60) nk.lock = null;  // развернулся прочь
  } else nk.lock = null;
}

// пасхальные ветки находит свет уголька (решение сборки §3 F): круг света (R ед.) накрыл стрелку ветки — нашёл навсегда. p — где
// уголёк (точка мира; игра берёт его с рисунка: он на носу вагонетки, на 5–6 точек кадра впереди); нет — середина вагонетки. Отдаёт
// новые id
export function discover(net, st, R, p = cartPos(net, st)) {
  const out = [];
  for (const id of EGGS) {
    if (st.found.has(id)) continue;
    const N = net.nodes[net.eggs[id].sw];
    if (Math.hypot(N.x - p.x, N.y - p.y) <= R) { st.found.add(id); out.push(id); }
  }
  return out;
}

// стик телефона → стороны (решение сборки §2.5). sk — память стика { side, t, armed }; f, s — вперёд и вбок после мёртвой зоны и кривой
// (main.js); onHub — на круге узла (там — как этап 0)
export function stickKeys(sk, f, s, dt, onHub) {
  if (onHub) return { fwd: f > STICK.FWD, back: f < -STICK.FWD, right: s > STICK.TURN, left: s < -STICK.TURN };
  const side = Math.abs(s) > STICK.S && Math.abs(s) > STICK.DOM * Math.abs(f) ? Math.sign(s) : 0;
  if (Math.abs(s) < STICK.REARM) sk.armed = true;
  if (side && side === sk.side) sk.t += dt; else { sk.side = side; sk.t = side ? dt : 0; }
  let left = false, right = false;
  if (side && sk.armed && sk.t >= STICK.HOLD - 1e-9) { sk.armed = false; if (side > 0) right = true; else left = true; }
  return { fwd: !side && f > STICK.FWD, back: f < -STICK.FWD, left, right };
}

// поставить вагонетку (снимки и проверки): ребро (труба — и этапа 0: s от узла; s = 0 — на круге), ед. от начала, лицом куда, ход
export function placeCart(net, st, edge, s, dir = 1, v = 0) {
  const E = net.edges[edge]; if (!E) throw new Error('нет ребра ' + edge);
  const onHub = E.kind === 'tube' && !(s > 0);
  Object.assign(st, { at: onHub ? 'hub' : 'tube', tube: edge, edge, s: clamp(s, 0, E.L), dir, v: onHub ? 0 : clamp(v, 0, CART.VMAX), ph: -1, latch: 0, turn: 0, turnTo: 0, turnDir: 0, turnWait: 0, turnHeld: false, turnQueue: false, rev: 0, goal: -1, off: 0,
    mouth: Math.max(0, net.mouths.indexOf(E.kind === 'tube' ? edge : net.mouths[0])), blades: {}, armed: null, armedD: Infinity, swDir: 0, swWait: 0, swHeld: false, swQueue: false, swPrev: 0, calm: 0,
    neck: { at: 0, lock: null, twitch: -9, strokes: st.strokes || 0 }, view: E.kind === 'plat' ? E.far : E.run, holdD: 0 });
  if (!st.found) st.found = new Set();
  if (!st.walked) { st.walked = new Map(); st.walkN = 0; }
  return st;
}

// станция под вагонеткой: на круге — узел; на ребре — ближняя на нём в CATCH ед.
export function stationUnder(net, st) {
  if (st.at === 'hub') return net.hub;
  let best = null, bd = Infinity;
  for (const S of net.edges[st.edge].stations) { const d = Math.abs(S.s - st.s); if (d <= CART.CATCH && d < bd) { best = S; bd = d; } }
  return best;
}
// вид карты (решение сборки §4.1): весь диск — на круге, на стоянке у станции и на выезде, пока не проехал ближнюю развилку; в пути —
// вид перегона (радиус или дуга кольца), меняется только на перекрёстке у дальней станции
export function viewOf(net, st) {
  if (st.at === 'hub') return 'disc';
  if (st.v < 1 && stationUnder(net, st)) return 'disc';
  if (st.holdD > 0) return 'disc';
  const E = net.edges[st.edge];
  return st.view || (E.kind === 'plat' ? E.far : E.run);
}
// где вагонетка на карте мира и куда смотрит (единичный вектор); на круге — по устью, на повороте — между устьями
export function cartPos(net, st) {
  if (st.at === 'hub') {
    const a = mouthAngle(net, st);
    return { x: net.hub.x, y: net.hub.y, ux: Math.cos(a), uy: Math.sin(a) };
  }
  const E = net.edges[st.edge];
  if (E.kind === 'tube') return { x: E.a.x + E.ux * st.s, y: E.a.y + E.uy * st.s, ux: E.ux * st.dir, uy: E.uy * st.dir };
  const q = edgeAt(E, st.s);
  return { x: q.x, y: q.y, ux: q.ux * st.dir, uy: q.uy * st.dir };
}
// угол бруса круга, рад (0 — восток, по часовой — плюс): у устья — его пеленг, на повороте — по кратчайшей дуге к соседнему
export function mouthAngle(net, st) {
  const m = net.mouths, n = m.length, a0 = net.tubes[m[st.mouth]].bearing;
  if (!st.turnTo) return a0 * Math.PI / 180;
  let a1 = net.tubes[m[(st.mouth + st.turnTo + n) % n]].bearing, d = a1 - a0;
  if (st.turnTo > 0 && d < 0) d += 360; if (st.turnTo < 0 && d > 0) d -= 360;
  const k = st.turn * st.turn * (3 - 2 * st.turn);
  return (a0 + d * k) * Math.PI / 180;
}
// кольцо под вагонеткой и переход пластины на кромке — по ребру: { a, b, t } — plateMix(plateOf(a), plateOf(b), t)
export function ringUnder(net, st) {
  if (st.at === 'hub') return { a: 0, b: 0, t: 0, ring: 0 };
  const R = net.edges[st.edge].rings, s = st.s;
  let i = 0; while (i + 1 < R.length && R[i + 1][1] <= s) i++;
  const ring = R[i][0];
  // ближняя кромка: впереди (к следующему кольцу) или позади (от прежнего)
  if (i + 1 < R.length && R[i + 1][1] - s < CART.MIX) { const e = R[i + 1][1]; return { a: ring, b: R[i + 1][0], t: smooth((s - (e - CART.MIX)) / (2 * CART.MIX)), ring }; }
  if (i > 0 && s - R[i][1] < CART.MIX) { const e = R[i][1]; return { a: R[i - 1][0], b: ring, t: smooth((s - (e - CART.MIX)) / (2 * CART.MIX)), ring }; }
  return { a: ring, b: ring, t: 0, ring };
}
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// прямая без узлов (проверки и модели хода): ребро X длиной L, упоры с обоих концов
export function lineNet(L = 1e9) {
  const E = { id: 'X', kind: 'tube', run: 'X', pts: [{ x: 0, y: 0 }, { x: L, y: 0 }], cum: [0, L], L, a: { x: 0, y: 0 }, b: { x: L, y: 0 }, ux: 1, uy: 0, bearing: 0, rings: [[0, 0]], stations: [],
    joints: [{ s: 0, node: 'a' }, { s: L, node: 'b' }] };
  const end = (id, s, out) => ({ id, kind: 'end', x: s, y: 0, ports: [{ e: 'X', s, out, b: out > 0 ? 0 : Math.PI }], appr: [null] });
  return { tubes: { X: E }, edges: { X: E }, nodes: { a: end('a', 0, 1), b: end('b', L, -1) }, mouths: ['X'], hub: { x: 0, y: 0 }, stations: [], eggs: {}, runs: {} };
}
// установившийся ход — для проверок и записки: держишь «вперёд» sec секунд на бесконечной ровной трубе; вершина хода за последний размах
export function steadyV(sec = 40) {
  const net = lineNet();
  const st = placeCart(net, cartState(net, { tube: 'X' }), 'X', 1, 1, 0);
  let top = 0;
  for (let t = 0; t < sec; t += 0.01) { cartStep(net, st, 0.01, { fwd: true }); if (t > sec - CART.T) top = Math.max(top, st.v); }
  return top;
}
