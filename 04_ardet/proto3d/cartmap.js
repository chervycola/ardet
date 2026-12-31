// ═══════════════════════════════════════
// КАРТА ВАГОНЕТКИ — рисунок в буфер кодов (план weave/UNDERGROUND_CART_2026-12-19.md §5.2, §7; этап 0 и вторая редакция — решение
// сборки 21.12 §4). Чистый модуль: без DOM и GL. Буфер — кадр целиком, w×h точек, RGBA: R — тон, G — код краски C (mesh.js) ×255,
// B = 0, A = 255 (у тепла — 0: тепло без контура, как в SOLID_FS и MODEL_FS). Дальше его кладёт в буфер сцены R.cartMap (render.js),
// и печатает тот же оттиск, что сцену: растр по экрану, носитель, пластина. Пишется только целыми точками: путей, текста, градиентов,
// сглаживания нет — сглаженный край дал бы чужую краску. Чистого вектора нет: нити гуляют, узелки неровные (канон).
//   лицо мира — по стилю (ниже): кромки колец, городок, пять дорог по их настоящему ходу, огонь штриховкой;
//   подземное — краской сети по рёбрам графа (cart.js): нити по ломаным (сплошь — к открытым станциям, дальше «· · ·»), станции
//   узелками (закрытая — ночь в кайме, открытая — квадратик LIT и рисунок места), узел — розетка из пяти устьев и круг с брусом,
//   срезы — поперечной полосой узором материала (известняк — точкой, кирпич — клеткой, бетон — косой штриховкой). Стрелка — перо:
//   в нормальном положении ветка отделена от главной щёлкой в 2 точки у самой стрелки; переведённое и идущее перо — в кадре
//   (щёлка на главной, на обеих — пока перо идёт). Перекрёсток у дальней станции — нити сходятся в точке, платформа — короткий
//   тупик наружу с узелком станции у упора; переведённое перо перекрёстка — путь от острия на выбранную ногу карандашом, на прочих
//   ногах щёлка. Пасхальные ветки (обрубок, петля) не нарисованы, пока их не нашли; найденные — «карандашом» в кадре: нить в одну
//   точку (на телефоне — толщиной сети), без ночного русла (у шейки петли — русло в точку), чуть дрожит; у ветки кромка эпохи стёрта,
//   в общем виде обрубок у самой нити дуги не рисуется;
//   вещи — вагонетка: брус вдоль нити в кайме, фигурка качает рычаг; уголёк — одна точка СВЕЧИ, единственное тепло; свет уголька —
//   круг: внутри тон на ступень выше, снаружи на ступень ниже; мёртвые диоды — искры строчкой позади вагонетки (только в виде
//   перегона); стук — кольцо поднятого тона.
// Виды (решение сборки §4.1): весь диск (94 % кадра) — на круге, на стоянке и на выезде до ближней развилки; вид перегона — радиус
// со своими отводами или дуга кольца между дальними станциями со своими отводами и пасхальными ветками: ×2 к общему, меньше — если не
// входит в 90 % кадра. Лицо мира видов ×2 — вырезка из одного общего лика ×2 на весь диск (сетка точек общая), у видов мельче — свой
// лик; считаются по кускам (prepareSome). Неподвижное собирается только при смене вида; каждый кадр — вагонетка, уголёк, свет, искры,
// волна, перья стрелок и найденные ветки. Ни слова, ни числа, ни знака навигатора; карта не поворачивается.
// Пасхалки (решение сборки §3, carteggs.js) — тоже кодами сети, тепла не прибавляя: пятно-след у кольца и второй, неполный след (A) —
// в лице вида, поверх русла и под нитями; ниши с мёртвым телефоном (H) — в неподвижном; в кадре — черта звона по нити кольца (K),
// волны от затопленного подвала (C) и кот у уголька (D: силуэт ночи, глаз — кость; за кругом света его нет).
// Стили (?cartStyle=, решение сборки §4.2 и поправка — слово автора 21.12: «Оборот листа»): STYLES ниже, по умолчанию — sheet. Набор
// красок у всех один — коды C; тепло одно — уголёк.
// Слой для следующих рук: M.layers — функции (ctx) => {}, зовутся каждый кадр поверх света и до вагонетки (ctx — ниже, в draw).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TOWN, RINGS_D, FIRE_W, townDist, warpedDist, ringOfD, RING_EDGE } from '../src/world/disc.js';
import { CART, SW, cartPos, mouthAngle, solidOf, edgeAt, ringPos, walkedAt } from './cart.js';
import { stainField, nichesOf, RINGK, WET, CAT, catEye } from './carteggs.js';

// коды краски в канале G: только из C — растр, ночь, кость, LIT (квадратики открытых станций), свеча (уголёк). Киновари нет
export const CODE = { RASTER: 0, NIGHT: Math.round(C.NIGHT * 255), BONE: Math.round(C.BONE * 255), LIT: Math.round(C.LIT * 255), CANDLE: Math.round(C.CANDLE * 255) };
// тон лица (доля кости в растре): мгла и пепел, кольца через одно чуть гуще; свет уголька — ступень вверх внутри круга, ступень
// вниз снаружи. Городок в свету — ниже половины: на половине синий шум складывается в лабиринт
export const TONE = { FACE: [0.18, 0.26], TOWN: 0.34, EDGE: 0.52, ROAD: 0.62, FIRE: 0.8, FIRE_GAP: 0.06, UP: 0.1, DOWN: 0.06 };
// величины — в точках кадра (кроме лица): знаки карты не растут с масштабом, растёт только мир.
// CART — длина бруса вагонетки, CART_B — полуширина (брус 9×3), FIG — фигурка 2×2, FIG_SWING — её размах в каждую сторону,
// POCKET — кайма ночи вокруг вагонетки; CUT — полудлина среза поперёк трубы, CUT_A — его полуширина вдоль; DOT, DOT_STEP — точки
// «· · ·» и их шаг; ROAD_DASH — пунктир дорог; GAP — щёлка пера: точки ветки на этом удалении от стрелки (по Чебышёву) — [GAP, GAP+1];
// XGAP — у перекрёстка нога пера шире: [GAP, GAP+XGAP] (щёлка в 2 точки налево и направо на 1:1 не различалась — правка по проверке
// глазами); BUFFER — полудлина бруса упора поперёк нити; EGG_CLEAR — у найденной ветки кромку эпохи стирают в стольких точках, в общем
// виде обрубок не рисуют ближе стольких точек к нити дуги (второй след не путается с кольцом и кромками); NECK_LANE — у шейки найденной
// петли русло в точку на столько точек вокруг (пятно и бумага там чистые: вздрагивание видно); TWITCH — перо шейки на вздрагивании —
// черта карандашом поперёк входа в петлю, точек
export const SIZE = { KNOT: 5, HUB_R: 6, MOUTH: 4, AIM: 36, CUT: 8, CUT_A: 2, CART: 9, CART_B: 1, FIG: 2, FIG_SWING: 2, POCKET: 1, DRAW_DISC: 18, DRAW_TUBE: 22, DRAW_MINW: 7,
  SPARK_OFF: 3, WAVE_W: 1.5, LANE: 2, DOT: 2, DOT_STEP: 5, ROAD_DASH: 4, GAP: 2, XGAP: 5, BUFFER: 2, EGG_CLEAR: 3, NECK_LANE: 6, TWITCH: 4 };
// свет уголька на карте (§5.2): круг ≈1200 ед.; тускнеет, как велит канон: «за четыре минуты круг сжимается на четверть, но не гаснет»
export const LIGHT = { R: 1200, FADE: 240, LOSS: 0.25 };
// искра мёртвого диода — точки кости [вдоль, поперёк] от своего места за краем русла: 2×2 (одна-две точки у русла на растре лица
// не читались)
export const SPARK = [[0, 0], [1, 0], [0, 1], [1, 1]];
// прогар листа: обугленная кромка и рваность края, точек кадра
// WARP — на сколько единиц мира край уходит от ровной кромки огня волнами по WAVE: городок — прямоугольник, а прожжённая дыра прямоугольной не бывает; у самого костра (CALM) — не уходит: дыра там, где он горит
export const SCORCH = { BAND: 14, RAG: 7, WARP: 430, WAVE: 700, CALM: 1100 };
// насколько место прогорело, единиц мира: внутрь — плюс. Одно на обе стороны листа: дыра в плане местности (plan.js) — та же, что в его обороте
export function scorchDepth(X, Y, { front, burn, heart }) { const u = X / SCORCH.WAVE, v = Y / SCORCH.WAVE, A = SCORCH.WARP * Math.min(1, Math.hypot(X - heart.x, Y - heart.y) / SCORCH.CALM), wob = s => 1.4 * (vn(u + s, v) - 0.5) + 0.9 * (vn(u * 2.7 + s, v * 2.7) - 0.5); return front - burn(X + A * wob(3), Y + A * wob(57)); }
// стук (§5.2, §5.7): кольцо поднятого тона расходится на ≈2500 ед. за 2 с и гаснет; частый стук мутит эхо
export const WAVE = { R: 2500, LIFE: 2, UP: 0.35 };
export const lightR = t => LIGHT.R * (1 - LIGHT.LOSS * Math.min(1, Math.max(0, t) / LIGHT.FADE));
// диск целиком: городок и кольца с огнём — в мерах карты мира
export const DISC = { cx: (TOWN.x0 + TOWN.x1) / 2, cy: (TOWN.y0 + TOWN.y1) / 2, w: TOWN.x1 - TOWN.x0 + 2 * (RINGS_D + FIRE_W), h: TOWN.y1 - TOWN.y0 + 2 * (RINGS_D + FIRE_W) };
// точка кадра — целое число точек экрана (main.js resize, «fine»): pix = round(√(w·h / (960·540)))
export const pixOf = (dw, dh) => Math.max(1, Math.round(Math.sqrt(dw * dh / (960 * 540))));
// чья точка в неподвижном рисунке: вагонетка со своей каймой ложится только на лицо, нить и срез; узелок и рисунок места — поверх
// вагонетки (на стоянке видно, открыта ли станция); по кругу узла вагонетка едет, но кайма его не стирает
export const MARK = { FACE: 0, KNOT: 1, CUT: 2, DRAW: 3, HUB: 4 };

// ── рисовка: стили (?cartStyle= в main.js; по умолчанию — sheet: «Оборот листа», слово автора 21.12 — поправка к решению сборки §4.2) ──
//   raster  — этап 0: ночь вокруг диска, лицо тоном растра, подземное костью в ночном русле;
//   atlas   — «атлас», ближе к карте KRZ: чёрный лист, одни нити — кромки колец тонкой ниткой растра, дороги — ниткой твёрже,
//             огонь — косым штрихом, городок — редкой точкой; заливок нет (свет уголька — редкой точкой); сеть костью вдвое жирнее;
//   sheet   — «оборот листа» (weave/KRZ_2026-11-21.md:282 — «оборот кадастрового листа…, карандашом только пройденные трубы
//             и комнаты, без шапки и штампа»): лист — кость, карандаш — ночь; пройденное твёрдо, непройденное бледно (растром):
//             пройденное — опись странника (geo.walked: cart.js walkAdd; под ?cart=all — всё); кольца, дороги и огонь — едва, городок —
//             косой штриховкой застройки; места — контуром; узелок станции — в кайме карандаша; свет уголька — лист в круге чище, за
//             кругом серее, карандаш в круге твёрже. Старость бумаги — растром в буфере (AGE: побуревшая кайма листа с рваным краем,
//             след сгиба, крап), а не виньеткой пластины: на кости та ложилась гладкой серой (решение сборки §4.4; main.js гасит её
//             на листе). Мелкая точка (телефон: точка кадра меньше точки экрана, geo.small) — SMALL: сеть в 2 точки, непройденное —
//             «· · ·» 2×2, без волокна бумаги (оно было той же величины, что карандаш, и сеть в нём тонула);
//   engrave — «гравюра по времени»: кромок нет (слово автора: «Эпохи не выделяй границами, пусть это будет заметно другими
//             средствами»), кольцо узнаётся штрихом — линии идут вдоль времени (изолинии рельефного расстояния диска, той же
//             волной, что рвёт кромки), кольцо через одно (чётные — пустые: STEP); городок — редкой точкой; огонь — косым штрихом;
//             дороги — просекой в штрихе с ниткой посередине; свет уголька — штрих в круге сплошной, за кругом рвётся.
// ink — краска линий сети (нити, узелки, вагонетка), ground — краска русла и каймы (0 — растр тоном листа); lane — полуширина русла
// (нет — SIZE.LANE); thick — толщина нити сети (точек); pale — бледная нить непройденного тоном растра (0 — «· · ·» точками 2×2);
// halo — кайма рисунка места, точек; outline — место на листе контуром; cart — вагонетка [длина, полуширина, кайма] (нет — 9×3 в кайме
// в точку, как на этапе 0); SMALL — что иначе, когда точка кадра мельче точки экрана (телефон).
// AGE (лист) — старость бумаги растром в буфере: RIM — побуревшая кайма листа (доля меньшей стороны кадра), TONE — тон бумаги у самого
// края, RAG — насколько рвётся внутренний край каймы; FOLD — след сгиба (столбец на этой доле ширины, тон FOLD_T, чуть гуляет);
// SPECK — крап: доля точек, с которых начинается пятнышко тона SPECK_T (в 1–3 точки).
// STAIN — пятно-след (A): у растра этапа 0 — доля точек ночи у кромки и ступень тона; у листа — насколько темнеет бумага у кромки
// (растром: гладкой серой нет); у атласа — тон редкой точки по ночи (едва заметно: кольцо не должно читаться границей эпох); у
// гравюры — тон штриха, которым пятно проштриховано наискось («/»: огонь штрихуют «\»; у кромки штрих сплошной, внутрь рвётся)
export const STYLES = ['raster', 'atlas', 'sheet', 'engrave'];
export const styleOf = s => (STYLES.includes(s) ? s : 'sheet');
const NIGHT_C = Math.round(C.NIGHT * 255), BONE_C = Math.round(C.BONE * 255);
export const LOOK = {
  raster: { ink: BONE_C, ground: NIGHT_C, thick: 1, pale: 0, STAIN: [0.85, 0.1] },
  atlas: { ink: BONE_C, ground: NIGHT_C, thick: 2, pale: 0, halo: 2, cart: [11, 2, 2], EDGE: 0.38, TOWN: 0.1, ROAD: 0.9, FIRE: 0.82, GLOW: 0.12, UP: 0.25, DOWN: 0.06, STAIN: 0.4 },
  sheet: { ink: NIGHT_C, ground: 0, thick: 1, pale: 0.3, lane: 1, halo: 1, outline: true, PAPER: 0.99, EDGE: 0.55, TOWN: 0.72, ROAD: 0.6, FIRE: 0.45, UP: 0.16, DOWN: 0.04, LIFT: [0.55, 0.45], STAIN: 0.25,
    AGE: { RIM: 0.07, TONE: 0.78, RAG: 0.35, FOLD: 0.62, FOLD_T: 0.9, SPECK: 0.0008, SPECK_T: 0.5 }, SMALL: { thick: 2, pale: 0, PAPER: 1, SPECK: 0 } },
  engrave: { ink: BONE_C, ground: NIGHT_C, thick: 2, pale: 0, halo: 2, cart: [11, 2, 2], STEP: [0, 4], WOB: 0.25, LINE: 0.94, TOWN: 0.1, FIRE: 0.9, GLOW: 0.08, UP: 0.1, DOWN: 0.1, ROAD_W: 1.5, ROAD: 0.85, STAIN: 0.7 },
};
// пасхалки в кадре: DASH — подъём тона черты звона (K) у нити, на возврате — вполсилы (RINGK.HALF); RIPPLE — подъём тона волны от
// подвала (C); NICHE — выемка ниши снаружи у нити (H): [вдоль нити, от нити] → что в точке: G — выемка (русло: ночь, на листе — лист),
// K — стенка выемки (краска сети: кость, на листе — карандаш), T — мёртвая трубка (кость; на листе — карандашом), «.» — лицо как есть.
// Скобкой «⊐», открытой к нити, 5×3 точки, дно — без углов (чашкой, а не квадратом узелка станции); 2 точки ночи и точку кости на
// 1:1 не различали — правка по проверке глазами; CAT — силуэт кота
// [вдоль, поперёк], глаз и край вокруг силуэта [к угольку — сплошь костью, прочий — тоном растра] (D: на ночи чёрного кота видно
// только против света); CAT_SHEET — на листе силуэт 5×3 карандашом, глаз — точка листа внутри силуэта (на кости глаз-кость с краю
// силуэта не читался глазом)
export const EGG_LOOK = { DASH: 0.8, RIPPLE: 0.9,
  NICHE: ['KGGGK', 'KGTGK', '.KKK.'],
  CAT: { body: [[-2, 0], [-1, 0], [0, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1]], eye: [1, 1], rim: [1, 0.8] },
  CAT_SHEET: { body: [[-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [-3, 2], [-2, 2], [-1, 2], [0, 2], [1, 2]], eye: [0, 1] } };
// кольцо-след и кромка эпохи: ближе CHANNEL ед. к нити кольца кромку не рисуем (правка по проверке глазами: у мачты и у «УКРЫТИЯ» след
// шёл в 1–3 точках от кромки 7/8 и удваивал её — кольцо читалось ещё одной границей эпох; слово автора: «Эпохи не выделяй
// границами», weave/DECISIONS_2026-11-16.md:115). Увести сам след от кромок дрожью нельзя: она ±1,5 % (≈145 ед.), а кольца 8 и 9
// у пагоды и отеля уже 800 ед. — дуга ES вся в 250 ед. от какой-нибудь кромки
export const CHANNEL = 125;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fr = x => x - Math.floor(x);
const h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i + 9, j) * (1 - u) + h2(i + 10, j) * u) * (1 - v) + (h2(i + 9, j + 1) * (1 - u) + h2(i + 10, j + 1) * u) * v; };   // мягкий шум по плоскости, 0…1
const n1 = (x, seed) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return h2(i, seed) * (1 - s) + h2(i + 1, seed) * s; };
const mod = (a, n) => ((a % n) + n) % n;
const hashOf = id => { let a = 7; for (let i = 0; i < id.length; i++) a = (a * 31 + id.charCodeAt(i)) % 9973; return a / 97; };

// рисунок места → точки карты: уменьшить до высоты hp точек, тон по яркости — тем же счётом, что у рисунка в объёме (render.js
// spriteTone: l^0,8 · 1,25); СВЕЧА, LIT и киноварь — тоже в тон по яркости (тепло на карте одно — уголёк). Самое тёмное (линии туши) —
// ночью, самое светлое — костью, прочее — растром, тон поднят (LIFT): постройка в ночи темна, и на «пепле» лица её силуэт иначе
// не читается — рисунок стоит светлее лица, а точка ночи вокруг даёт ему край. Узкий рисунок (башня) выше, но не больше чем
// в полтора раза: уже DRAW_MINW точек он становится щепкой. Отдаёт { w, h, code, tone }
export const SPRITE = { NIGHT: 0.12, BONE: 0.82, LIFT: [0.3, 0.7] };
export const drawH = (sp, hp) => Math.min(Math.round(hp * 1.5), Math.max(hp, Math.ceil(SIZE.DRAW_MINW * sp.h / Math.max(1, sp.w))));
export function spriteDots(sp, hp, lift = SPRITE.LIFT) {
  const f = hp / sp.h, W = Math.max(1, Math.round(sp.w * f)), H = Math.max(1, Math.round(hp));
  const code = new Uint8Array(W * H), tone = new Uint8Array(W * H);
  for (let j = 0; j < W * H; j++) code[j] = 255;                     // 255 — пусто
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x / f), x1 = Math.max(x0 + 1, Math.floor((x + 1) / f)), y0 = Math.floor(y / f), y1 = Math.max(y0 + 1, Math.floor((y + 1) / f));
    let a = 0, l = 0, n = 0;
    for (let yy = y0; yy < Math.min(y1, sp.h); yy++) for (let xx = x0; xx < Math.min(x1, sp.w); xx++) {
      const i = (yy * sp.w + xx) * 4, al = sp.data[i + 3] / 255;
      a += al; l += al * (0.299 * sp.data[i] + 0.587 * sp.data[i + 1] + 0.114 * sp.data[i + 2]) / 255; n++;
    }
    if (!n || a / n < 0.45) continue;
    const lum = Math.min(1, Math.pow(l / a, 0.8) * 1.25), j = y * W + x;
    if (lum < SPRITE.NIGHT) code[j] = CODE.NIGHT; else if (lum > SPRITE.BONE) code[j] = CODE.BONE; else { code[j] = CODE.RASTER; tone[j] = Math.round(clamp(lift[0] + lift[1] * lum, 0, 1) * 255); }
  }
  return { w: W, h: H, code, tone };
}

// вагонетка в точках кадра, относительно точки нити: a — вдоль (к носу), b — поперёк (к левому борту). Брус 9×3; фигурка 2×2 стоит
// над левым бортом и качает рычаг: на рабочей части размаха (ph < WORK) подаётся от носа к корме на FIG_SWING·2 точек, дальше —
// обратно; стоит — посередине. Отдаёт { bar, fig } — списки [a, b]
export function cartShape(ph, len = SIZE.CART, half = SIZE.CART_B) {
  const L = len >> 1, B = half, bar = [], fig = [];
  for (let a = -L; a <= L; a++) for (let b = -B; b <= B; b++) bar.push([a, b]);
  const A = SIZE.FIG_SWING, arm = ph < 0 ? 0 : ph < CART.WORK ? A * (1 - 2 * ph / CART.WORK) : A * (-1 + 2 * (ph - CART.WORK) / (CART.T - CART.WORK));
  const f0 = Math.round(arm - 0.5);
  for (let a = f0; a < f0 + SIZE.FIG; a++) for (let b = B + 1; b <= B + SIZE.FIG; b++) fig.push([a, b]);
  return { bar, fig, arm };
}

// карта: geo — { net (cart.js makeNet), open (Set открытых станций), ring (кольцо в точке карты), roads (ломаные [{x, y}]),
// sprites ({ id станции: { w, h, data RGBA } }), style (STYLES; нет — sheet), share (false — без общего лика ×2: для проверки
// вырезки), small (точка кадра мельче точки экрана — телефон: LOOK.SMALL), walked (лист: опись пройденного — Map из cart.js,
// 'all' — всё пройдено; нет — сплошь путь к открытым станциям, как у прочих стилей) }; w×h — кадр. Найденные пасхальные ветки —
// st.found (cart.js), рисуются в кадре
export function makeCartMap(geo, w, h) {
  const N = w * h, buf = new Uint8Array(N * 4);
  // русло и кайма: у ночных — ночь, у листа — сам лист (растр тоном бумаги: за кругом света он сереет вместе с листом, белой
  // каймы вокруг карандаша нет)
  const SK = styleOf(geo.style), L = geo.small && LOOK[SK].SMALL ? { ...LOOK[SK], ...LOOK[SK].SMALL, AGE: { ...LOOK[SK].AGE, ...LOOK[SK].SMALL } } : LOOK[SK];
  const INK = L.ink, GROUND = L.ground, G_TONE = GROUND === CODE.NIGHT ? 0 : GROUND === CODE.RASTER ? Math.round(L.PAPER * 255) : 255;
  // русло за кругом света и в нём — [тон, краска], как в неподвижном (лист: бумага за кругом ступенью ниже, в круге чистая; ночь — ночь)
  const G_LO = GROUND === CODE.RASTER ? [Math.max(0, G_TONE - Math.round(L.DOWN * 255)), CODE.RASTER] : [0, CODE.NIGHT], G_HI = GROUND === CODE.RASTER ? [255, CODE.RASTER] : [0, CODE.NIGHT];
  const M = { w, h, buf, view: null, V: null, views: new Map(), ms: { layout: 0, frame: 0, face: 0 }, style: SK, layers: [] };
  // телефон: метки пасхалок — в величинах сети (клетки кота и ниш 2×2, черта звона шире, найденные ветки — толщиной сети): правка по
  // проверке глазами — в величинах стола их на 1:1 почти не было видно. Уголёк — одна точка кадра и тут (слово автора: одна точка СВЕЧИ)
  const SMALL = !!geo.small, Z = SMALL ? 2 : 1;
  const net = geo.net, open = geo.open || new Set(), solid = solidOf(net, open);
  // лист: твёрдо — пройденное (опись), бледно — прочее; у прочих стилей и без описи — путь к открытым станциям (этап 0)
  const WALK = SK === 'sheet' && geo.walked ? geo.walked : null;
  const dots = {};                                                   // рисунки мест в двух величинах — по запросу
  // на листе рисунок — карандашом как есть (тон по яркости, без подъёма: подъём нужен, чтобы постройка не тонула в ночи)
  const dotsOf = (id, hp) => { const k = id + ':' + hp; if (!(k in dots)) { const sp = geo.sprites && geo.sprites[id]; dots[k] = sp ? spriteDots(sp, drawH(sp, hp), L.LIFT || SPRITE.LIFT) : null; } return dots[k]; };
  const kDisc = 0.94 * Math.min(w / DISC.w, h / DISC.h), K2 = 2 * kDisc;
  M.kDisc = kDisc;
  const EIDS = Object.keys(net.edges), EIX = Object.fromEntries(EIDS.map((id, i) => [id, i]));
  // пасхалки: пятно-след (A) — поле силы в точке мира; ниши (H) — где у нити дуги мачта → U4
  const SF = net.cup && net.eggs && net.eggs.stub ? stainField(net) : null, NICH = net.edges.NP ? nichesOf(net) : [];

  // ── вид: мера и середина. Общий — весь диск; перегон — ×2, но не больше, чем входит перегон с рисунками мест в 90 % кадра; сетка
  // точек вида ×2 — общая (середина вида — к точке общего лика), иначе вырезка из лика не совпала бы с видом ──
  const frames = {};
  function frameOf(key) {
    if (frames[key]) return frames[key];
    if (key === 'disc') return (frames[key] = { key, k: kDisc, ox: DISC.cx, oy: DISC.cy, aligned: false });
    const run = net.runs[key]; if (!run) throw new Error('нет вида ' + key);
    let k = K2;
    for (let it = 0; it < 80; it++) { const bb = bboxOf(run, k); if (bb.x1 - bb.x0 <= 0.9 * w && bb.y1 - bb.y0 <= 0.9 * h) break; k *= 0.985; }
    const bb = bboxOf(run, k), gx0 = Math.round((bb.x0 + bb.x1) / 2 - w / 2), gy0 = Math.round((bb.y0 + bb.y1) / 2 - h / 2);
    return (frames[key] = { key, k, ox: (gx0 + w / 2) / k, oy: (gy0 + h / 2) / k, gx0, gy0, aligned: true, shared: k === K2 });
  }
  // охват перегона в точках кадра (мера k, от начала мира): все рёбра вида, узел с розеткой у радиуса, рисунки открытых станций
  function bboxOf(run, k) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (x, y, rx, ry) => { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); };
    for (const eid of run.edges) {
      const E = net.edges[eid];
      for (const p of E.pts) add(p.x * k, p.y * k, 2, 2);
      for (const S of E.stations) {
        add(S.x * k, S.y * k, SIZE.CUT + 1, SIZE.CUT + 1);
        const d = open.has(S.id) && dotsOf(S.id, SIZE.DRAW_TUBE); if (!d) continue;
        const t = edgeAt(E, S.s), c = drawSpots(S, [S.x * k, S.y * k], d, { ux: t.ux, uy: t.uy })[0], HB = 2;   // рисунок — на первом месте; кайма — широкая у всех стилей: мера вида от стиля не зависит
        add(c.x, c.y, d.w / 2 + HB + 1, d.h / 2 + HB + 1);
      }
    }
    if (run.kind === 'radius') {
      const R = SIZE.HUB_R + SIZE.MOUTH + 2; add(net.hub.x * k, net.hub.y * k, R, R);
      // и рисунок «Вавилона» у круга (правка по проверке глазами: в видах радиусов его резал край кадра)
      const d = open.has(net.hub.id) && dotsOf(net.hub.id, SIZE.DRAW_TUBE), HB = 2;
      if (d) { const c = hubDrawAt(d); add(net.hub.x * k + c.x, net.hub.y * k + c.y, d.w / 2 + HB + 1, d.h / 2 + HB + 1); }
    }
    return { x0, x1, y0, y1 };
  }

  // ── лицо мира: кольцо в каждой точке лика (из геометрии диска) → тон и краска по стилю. Лик ×2 — один на все виды ×2 (вид —
  // вырезка), у общего вида и у видов мельче ×2 — свой. Считается рядами: на сборке — сразу, дальше — по кусокам за кадр ──
  const far = RINGS_D + FIRE_W + 600;
  const licks = new Map();
  const lickAlloc = B => { B.ring = new Uint8Array(B.W * B.H); B.d = SK === 'engrave' ? new Float32Array(B.W * B.H) : null; B.y = 0; B.ms = 0; return B; };
  function lickOf(F) {
    if (F.shared && geo.share !== false) {                            // geo.share = false — у каждого вида свой лик (проверка вырезки)
      let B = licks.get('×2');
      if (!B) {                                                       // охват всех видов ×2
        let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
        for (const key of net.views) { if (key === 'disc') continue; const G = frameOf(key); if (!G.shared) continue; gx0 = Math.min(gx0, G.gx0); gy0 = Math.min(gy0, G.gy0); gx1 = Math.max(gx1, G.gx0 + w); gy1 = Math.max(gy1, G.gy0 + h); }
        B = lickAlloc({ k: K2, gx0, gy0, W: gx1 - gx0, H: gy1 - gy0 }); licks.set('×2', B);
      }
      return B;
    }
    let B = licks.get(F.key);
    if (!B) { B = lickAlloc(F.aligned ? { k: F.k, gx0: F.gx0, gy0: F.gy0, W: w, H: h } : { k: F.k, ox: F.ox, oy: F.oy, W: w, H: h, free: true }); licks.set(F.key, B); }
    return B;
  }
  function lickRows(B, t0, budget) {
    while (B.y < B.H) {
      const y = B.y, wy = B.free ? B.oy + (y + 0.5 - B.H / 2) / B.k : (B.gy0 + y + 0.5) / B.k;
      for (let x = 0; x < B.W; x++) {
        const wx = B.free ? B.ox + (x + 0.5 - B.W / 2) / B.k : (B.gx0 + x + 0.5) / B.k, i = y * B.W + x;
        if (townDist(wx, wy) > far) { B.ring[i] = 11; continue; }
        if (B.d) { const dd = warpedDist(wx, wy); B.d[i] = dd; B.ring[i] = ringOfD(dd); } else B.ring[i] = geo.ring(wx, wy);
      }
      B.y++;
      if (now() - t0 > budget) break;
    }
    return B.y >= B.H;
  }
  // лицо вида: вырезка из лика (за его краем — за огнём), потом стиль рядами, дороги — разом
  const faces = new Map();
  // urgent — вид нужен сейчас (смена величины кадра в пути): у вида ×2, пока общий лик не посчитан, — свой лик в кадр величиной (втрое
  // меньше общего); общий лик досчитают прочие виды в очереди (вырезка из него и свой лик совпадают побайтно)
  const jobOf = (key, urgent = false) => {
    let J = faces.get(key);
    if (!J) {
      const V = frameOf(key), shared = licks.get('×2'), own = urgent && V.shared && geo.share !== false && !(shared && shared.y >= shared.H);
      J = { key, V, B: own ? lickAlloc({ k: V.k, gx0: V.gx0, gy0: V.gy0, W: w, H: h }) : lickOf(V), ring: null, d: null, tone: null, code: null, fy: 0, F: null, ms: 0 }; faces.set(key, J);
    }
    return J;
  };
  function crop(J) {
    const B = J.B, V = J.V;
    if (B.W === w && B.H === h && (B.free || (B.gx0 === V.gx0 && B.gy0 === V.gy0))) { J.ring = B.ring; J.d = B.d; }
    else {
      J.ring = new Uint8Array(N); J.d = B.d ? new Float32Array(N) : null;
      for (let i = 0; i < N; i++) J.ring[i] = 11;                       // за краем лика — за огнём
      const px0 = V.gx0 - B.gx0, py0 = V.gy0 - B.gy0, xa = Math.max(0, -px0), xb = Math.min(w, B.W - px0);
      for (let y = 0; y < h; y++) {
        const yy = py0 + y; if (yy < 0 || yy >= B.H || xb <= xa) continue;
        J.ring.set(B.ring.subarray(yy * B.W + px0 + xa, yy * B.W + px0 + xb), y * w + xa);
        if (J.d) J.d.set(B.d.subarray(yy * B.W + px0 + xa, yy * B.W + px0 + xb), y * w + xa);
      }
    }
    J.tone = new Uint8Array(N); J.code = new Uint8Array(N);
  }
  function faceStep(J, budget) {
    const t0 = now();
    if (J.F) return true;
    if (J.B.y < J.B.H && !lickRows(J.B, t0, budget)) { J.ms += now() - t0; return false; }
    if (!J.ring) crop(J);
    const row = SK === 'atlas' ? rowAtlas : SK === 'sheet' ? rowSheet : SK === 'engrave' ? rowEngrave : rowRaster;
    while (J.fy < h) { row(J, J.fy); stainRow(J, J.fy); J.fy++; if (now() - t0 > budget) { J.ms += now() - t0; return false; } }
    const done = finish(J, t0, budget); J.ms += now() - t0; if (done) M.ms.face = J.ms;
    return done;
  }
  // лицо готово: дороги; нити рёбер вида и стирание кромки эпохи у кольца — тоже здесь, раз на вид (сборка вида берёт их готовыми:
  // стирание в сборке съедало выигрыш её цены — правка по проверке кода). По шагам: срок куска вышел — следующий шаг в следующем куске
  function finish(J, t0 = now(), budget = Infinity) {
    if (J.F) return true;
    const over = () => now() - t0 > budget;
    if (!J.roads) { (SK === 'atlas' ? roadsAtlas : SK === 'sheet' ? roadsSheet : SK === 'engrave' ? roadsEngrave : roadsRaster)(J); J.roads = true; if (over()) return false; }
    if (!J.threads) { J.threads = threadsOf(J.V); if (over()) return false; }
    if (J.hole === undefined && !holeStep(J, over)) return false;
    if (SK !== 'engrave') eraseEdges(J, J.threads);
    J.F = { ring: J.ring, tone: J.tone, code: J.code, stain: J.stain || null, stainAt: J.stainAt ? Int32Array.from(J.stainAt) : new Int32Array(0), threads: J.threads, hole: J.hole };
    return true;
  }
  // нити рёбер: протяжка гуляет на точку вбок (шум вдоль нити); у узлов, стрелок и концов — ровно (нити сходятся в точке). Ребро, что
  // не заходит в кадр вида, нитью не считается
  function threadsOf(V) {
    const out = {}, P = (x, y) => [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)];
    const mx = 40 / V.k, wx0 = V.ox - w / 2 / V.k - mx, wx1 = V.ox + w / 2 / V.k + mx, wy0 = V.oy - h / 2 / V.k - mx, wy1 = V.oy + h / 2 / V.k + mx;
    for (const eid of EIDS) {
      const bb = EBB[eid];
      if (bb.x1 < wx0 || bb.x0 > wx1 || bb.y1 < wy0 || bb.y0 > wy1) { out[eid] = NO_THREAD; continue; }
      const E = net.edges[eid], pins = [0, E.L, ...E.joints.map(j => j.s)].map(s => s * V.k), seed = E.kind === 'tube' ? E.bearing : hashOf(eid);
      const pts = [], ss = [], step = 0.5 / V.k; let lx = null, ly = null;
      for (let s = 0; ; s += step) {
        if (s > E.L) s = E.L;
        const sp = s * V.k; let taper = 1;
        for (const p of pins) taper = Math.min(taper, Math.abs(sp - p) / 6);
        if (E.kind === 'tube') taper = Math.min(taper, (sp - SIZE.HUB_R - SIZE.MOUTH) / 6);
        const off = Math.round(1.25 * (2 * n1(sp / 9, seed) - 1) * clamp(taper, 0, 1)), q = edgeAt(E, s), pp = P(q.x - q.uy * off / V.k, q.y + q.ux * off / V.k);
        if (pp[0] !== lx || pp[1] !== ly) { lx = pp[0]; ly = pp[1]; pts.push(pp[0], pp[1]); ss.push(s); }
        if (s >= E.L) break;
      }
      out[eid] = { px: Int16Array.from(pts), s: Float32Array.from(ss) };
    }
    return out;
  }
  // кольцо-след и кромка эпохи: ближе CHANNEL ед. к нити кольца кромку не рисуем — лицо там, как в самом кольце (растр этапа 0 — тон
  // кольца, атлас — ночь, лист — бумага). Кромка уходит под кольцо и выходит из-под него, рядом с ним второй линией не идёт. Русло, узелки
  // и рисунки мест сборка кладёт поверх — стёртое под ними не видно, как и раньше
  function eraseEdges(J, threads) {
    const CH = Math.max(2, Math.round(CHANNEL * J.V.k)), EDGE_T = T8(SK === 'raster' ? TONE.EDGE : L.EDGE), ring = J.ring, tone = J.tone, code = J.code;
    for (const A of net.cup.arcs) {
      const T = threads[A.id];
      for (let i = 0; i < T.s.length; i++) for (let dy = -CH; dy <= CH; dy++) for (let dx = -CH; dx <= CH; dx++) {
        const X = T.px[i * 2] + dx, Y = T.px[i * 2 + 1] + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || dx * dx + dy * dy > CH * CH) continue;
        const q = Y * w + X, r = ring[q];
        if (code[q] !== CODE.RASTER || tone[q] !== EDGE_T || r < 1 || r > 9 || !edgeAt2(ring, X, Y, q, r)) continue;
        if (SK === 'raster') tone[q] = T8(TONE.FACE[r & 1]); else if (SK === 'atlas') { tone[q] = 0; code[q] = CODE.NIGHT; } else tone[q] = paperAt(X, Y);
      }
    }
  }
  // пятно-след (A) — в лице вида: сила пятна в каждой точке (0…255) по миру точки, на сетке вида (у видов ×2 — общей: вырезка из
  // общего лика и свой лик дают одно и то же). Кладётся в неподвижное поверх русла и под нити (build)
  function stainRow(J, y) {
    if (!SF) return;
    if (!J.stain) { J.stain = new Uint8Array(N); J.stainAt = []; }      // и список точек пятна: сборка вида идёт по нему, а не по кадру
    const V = J.V, k = V.k, wy = V.aligned ? (V.gy0 + y + 0.5) / k : V.oy + (y + 0.5 - h / 2) / k, row = y * w;
    for (let x = 0; x < w; x++) {
      const m = SF.at(V.aligned ? (V.gx0 + x + 0.5) / k : V.ox + (x + 0.5 - w / 2) / k, wy);
      if (m > 0) { J.stain[row + x] = Math.max(1, Math.round(m * 255)); J.stainAt.push(row + x); }
    }
  }
  // ход дорог в точках кадра вида: fn(x, y, run) — run — счёт точек вдоль дороги (от её начала, и за краем кадра — чтобы пунктир
  // не зависел от вида)
  function roadWalk(V, fn) {
    for (const pts of geo.roads || []) {
      let run = 0, lx = null, ly = null;
      for (let i = 1; i < pts.length; i++) {
        const ax = (pts[i - 1].x - V.ox) * V.k + w / 2, ay = (pts[i - 1].y - V.oy) * V.k + h / 2, bx = (pts[i].x - V.ox) * V.k + w / 2, by = (pts[i].y - V.oy) * V.k + h / 2;
        const Ls = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(Ls * 2));
        for (let j = 0; j <= n; j++) {
          const x = Math.floor(ax + (bx - ax) * j / n), y = Math.floor(ay + (by - ay) * j / n);
          if (x === lx && y === ly) continue;
          lx = x; ly = y; run++;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          fn(x, y, run);
        }
      }
    }
  }
  // узор лица привязан к сетке точек вида (у видов ×2 — общей): gx, gy — номер точки на общей сетке
  const gxOf = J => (J.V.aligned ? J.V.gx0 : 0), gyOf = J => (J.V.aligned ? J.V.gy0 : 0);
  // кромка кольца в точке: сосед справа или снизу — другое кольцо эпох; городок и огонь кромкой не обводятся
  const edgeAt2 = (ring, x, y, i, r) => r >= 1 && ((x + 1 < w && ring[i + 1] !== r && ring[i + 1] >= 1 && ring[i + 1] <= 9) || (y + 1 < h && ring[i + w] !== r && ring[i + w] >= 1 && ring[i + w] <= 9));
  const T8 = v => Math.round(v * 255);
  // растр (этап 0): кольца через одно, кромка — рваная, городок пятном, огонь штриховкой наискось
  function rowRaster(J, y) {
    const ring = J.ring, tone = J.tone, code = J.code, gx = gxOf(J), gy = gyOf(J);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      if (r >= 11) { code[i] = CODE.NIGHT; continue; }
      if (r === 10) { tone[i] = T8(mod(x + gx + y + gy, 4) === 0 ? TONE.FIRE : TONE.FIRE_GAP); continue; }
      if (r === 0) { tone[i] = T8(TONE.TOWN); continue; }
      tone[i] = T8(edgeAt2(ring, x, y, i, r) ? TONE.EDGE : TONE.FACE[r & 1]);
    }
  }
  // дороги — пунктиром по настоящему ходу, длинным шагом (ROAD_DASH точек есть, столько же нет): рваная кромка кольца — сплошь,
  // «· · ·» трубы — точками; три пунктира карты не путаются
  function roadsRaster(J) {
    const D = SIZE.ROAD_DASH, ring = J.ring, tone = J.tone;
    roadWalk(J.V, (x, y, run) => { if (run % (2 * D) >= D) return; const q = y * w + x; if (ring[q] >= 1 && ring[q] <= 9) tone[q] = T8(TONE.ROAD); });
  }
  // атлас: чёрный лист, одни нити — кромки колец тонкой ниткой растра, дороги — ниткой твёрже, огонь — косым штрихом; заливок нет
  function rowAtlas(J, y) {
    const ring = J.ring, tone = J.tone, code = J.code, gx = gxOf(J), gy = gyOf(J);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      code[i] = CODE.NIGHT;
      if (r >= 11) continue;
      if (r === 10) { if (mod(x + gx + y + gy, 3) === 0) { code[i] = CODE.RASTER; tone[i] = T8(L.FIRE); } continue; }
      if (r === 0) { code[i] = CODE.RASTER; tone[i] = T8(L.TOWN); continue; }                  // городок — редкой точкой, пятном
      if (edgeAt2(ring, x, y, i, r)) { code[i] = CODE.RASTER; tone[i] = T8(L.EDGE); }
    }
  }
  function roadsAtlas(J) { const ring = J.ring, tone = J.tone, code = J.code; roadWalk(J.V, (x, y) => { const q = y * w + x; if (ring[q] <= 9) { code[q] = CODE.RASTER; tone[q] = T8(L.ROAD); } }); }
  // оборот листа: весь кадр — лист (растр почти кость: волокно бумаги), карандаш — ночь; кольца, городок, дороги и огонь — едва.
  // Лист старый — растром, в точках кадра (это бумага, а не мир): у края кадра бумага побурела каймой с рваным внутренним краем, через
  // лист — след сгиба, по листу — редкий крап. Гладкой серой нет: тон бумаги идёт в растр, как всё на карте
  const AG = L.AGE || null;
  let PAPER_T = null;                                                // тон бумаги в каждой точке кадра — один раз на карту
  function paperTable() {
    if (PAPER_T) return PAPER_T;
    const T = new Uint8Array(N), P0 = T8(L.PAPER); for (let i = 0; i < N; i++) T[i] = P0;
    if (AG) {
      const rim = AG.RIM * Math.min(w, h), top = rim * (1 + AG.RAG);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dd = Math.min(x, y, w - 1 - x, h - 1 - y); if (dd >= top) { x = Math.max(x, w - 1 - Math.ceil(top)); continue; }
        const r = rim * (1 + AG.RAG * (2 * n1((x + y) / 23, 5.1) - 1));
        if (dd < r) { const f = 1 - dd / r, t = L.PAPER + (AG.TONE - L.PAPER) * f * f; T[y * w + x] = Math.min(T[y * w + x], T8(t)); }
      }
      for (let y = 0; y < h; y++) { const fx = Math.round(AG.FOLD * w + 1.2 * (2 * n1(y / 37, 7.7) - 1)); if (fx >= 0 && fx < w) T[y * w + fx] = Math.min(T[y * w + fx], T8(AG.FOLD_T)); }
      if (AG.SPECK > 0) for (let i = 0; i < N; i++) {
        if (h2((i % w) * 0.913 + 3.1, Math.floor(i / w) * 1.171 + 8.3) >= AG.SPECK) continue;
        const x = i % w, y = (i - x) / w, n = 1 + Math.floor(h2(x, y) * 3);        // пятнышко в 1–3 точки
        for (let k = 0; k < n; k++) { const X = x + (k === 1 ? 1 : 0), Y = y + (k === 2 ? 1 : 0); if (X < w && Y < h) T[Y * w + X] = Math.min(T[Y * w + X], T8(AG.SPECK_T)); }
      }
    }
    return (PAPER_T = T);
  }
  const paperAt = (x, y) => paperTable()[y * w + x];
  function rowSheet(J, y) {
    const ring = J.ring, tone = J.tone, gx = gxOf(J), gy = gyOf(J);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      tone[i] = paperAt(x, y);
      if (r >= 11) continue;
      if (r === 10) { if (mod(x + gx + y + gy, 3) === 0) tone[i] = T8(L.FIRE); continue; }
      if (r === 0) { if (mod(x + gx - y - gy, 4) === 0) tone[i] = T8(L.TOWN); continue; }        // городок — косой штриховкой застройки
      if (edgeAt2(ring, x, y, i, r)) tone[i] = T8(L.EDGE);
    }
  }
  function roadsSheet(J) { const ring = J.ring, tone = J.tone; roadWalk(J.V, (x, y, run) => { const q = y * w + x; if (ring[q] <= 9 && run % 10 < 6) tone[q] = T8(L.ROAD); }); }
  // гравюра по времени: в кольце — линии вдоль рельефного расстояния (изолинии; кромка — одна из них, но линией не проведена),
  // шаг STEP у соседних колец разный; городок и за огнём — пусто; огонь — косым штрихом; дороги — просекой с ниткой посередине
  function rowEngrave(J, y) {
    // шаг штриха растёт с видом (на виде ×2 — вдвое реже): штрих — часть лица мира, а не знак карты
    const V = J.V, ring = J.ring, d = J.d, k = V.k, zs = Math.max(1, k / kDisc), tone = J.tone, code = J.code, LN = T8(L.LINE), gx = gxOf(J), gy = gyOf(J);
    const wy = V.aligned ? (gy + y + 0.5) / k : V.oy + (y + 0.5 - h / 2) / k;
    for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      code[i] = CODE.NIGHT;
      if (r >= 11) continue;
      if (r === 0) { code[i] = CODE.RASTER; tone[i] = T8(L.TOWN); continue; }                // городок вне времени — редкой точкой
      if (r === 10) { if (mod(x + gx - y - gy, 3) === 0) { code[i] = CODE.RASTER; tone[i] = T8(L.FIRE); } continue; }
      const wx = V.aligned ? (gx + x + 0.5) / k : V.ox + (x + 0.5 - w / 2) / k, td = townDist(wx, wy), qd = td + L.WOB * (d[i] - td);
      const P = L.STEP[r & 1] * zs, q = (qd - RING_EDGE[r - 1]) * k + P / 2;
      if (P > 0 && mod(q, P) < 1) { code[i] = CODE.RASTER; tone[i] = LN; }
    }
  }
  function roadsEngrave(J) {
    const ring = J.ring, tone = J.tone, code = J.code, RW = L.ROAD_W, RT = T8(L.ROAD);
    roadWalk(J.V, (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || dx * dx + dy * dy > RW * RW + 0.5) continue; const q = Y * w + X; if (ring[q] >= 1 && ring[q] <= 9) code[q] = CODE.NIGHT; } });
    roadWalk(J.V, (x, y) => { const q = y * w + x; if (ring[q] >= 1 && ring[q] <= 9) { code[q] = CODE.RASTER; tone[q] = RT; } });
  }
  const faceOf = key => { const J = jobOf(key); if (!J.F) faceStep(J, Infinity); return { V: J.V, F: J.F }; };
  M.prepare = key => { faceOf(key); };
  M.prepareNow = key => { const J = jobOf(key, true); if (!J.F) faceStep(J, Infinity); };
  M.prepareSome = (key, budget = 4) => faceStep(jobOf(key), budget);   // кусок счёта; true — лицо готово
  M.faceReady = key => { const J = faces.get(key); return !!(J && J.F); };
  M.face = key => { const J = faces.get(key); return J && J.F ? J.F : null; };   // лицо вида (для проверок): тон, краска, кольцо, нити
  M.frameOf = frameOf;
  M.lickInfo = () => [...licks.entries()].map(([k, B]) => ({ key: k, k: B.k, W: B.W, H: B.H, done: B.y >= B.H }));

  // ── где лежит рисунок места: кандидаты вокруг узелка, по порядку предпочтения; берётся первый, что не задевает нитей и узелков
  // (меньше всех задевает — если все задевают). У проходной — сбоку, на той стороне, где место стоит наверху; у станции на конце
  // ребра — сбоку и вглубь (не дальше узелка по ребру: там огонь и край диска) ──
  const SPOT = new Map();                                                  // станция → с какой стороны ребра её рисунок (выбрал общий вид)
  function drawSpots(S, q, d, u) {
    const nx = -u.uy, ny = u.ux, en = Math.abs(nx) * d.w / 2 + Math.abs(ny) * d.h / 2 + (S.cut ? SIZE.CUT : SIZE.KNOT >> 1) + 2, out = [];
    if (S.end) {
      // ось ребра u — к упору; рисунок — сбоку и назад, дальним краем вровень с узелком; ещё назад — за кольцом и стрелкой
      const eu = Math.max(0, Math.abs(u.ux) * d.w / 2 + Math.abs(u.uy) * d.h / 2 - (SIZE.KNOT >> 1)), pref = Math.abs(ny) >= 0.3 ? (ny < 0 ? 1 : -1) : (nx > 0 ? 1 : -1);
      // станция в конце отвода: рисунок — за упором, по ходу. «Назад» на общем виде короткий отвод кончался раньше рисунка, и он ложился по другую сторону трубы, у чужого узелка
      if (net.edges[S.edge].kind === 'spur') { const far = eu + SIZE.KNOT + 2; for (const more of [0, 5]) out.push({ x: q[0] + u.ux * (far + more), y: q[1] + u.uy * (far + more), sd: 2 }); }
      for (const back of [eu, eu + 8, eu + 16, eu + 26]) for (const side of [pref, -pref]) out.push({ x: q[0] + side * nx * en - u.ux * back, y: q[1] + side * ny * en - u.uy * back, sd: side });
      return out;
    }
    const side = (S.place.x - S.x) * nx + (S.place.y - S.y) * ny >= 0 ? 1 : -1;
    for (const extra of [0, 4, 9]) for (const sd of [side, -side]) for (const al of [0, 6, -6]) out.push({ x: q[0] + sd * nx * (en + extra) + u.ux * al, y: q[1] + sd * ny * (en + extra) + u.uy * al, sd });
    return out;
  }
  // узел: самый широкий просвет между устьями — там узелок «Вавилона» у круга и дальше рисунок
  function hubGap() {
    const B = net.mouths.map(m => net.tubes[m].bearing).sort((a, b) => a - b);
    let best = 0, at = 0;
    for (let i = 0; i < B.length; i++) { const a = B[i], b = i + 1 < B.length ? B[i + 1] : B[0] + 360, g = b - a; if (g > best) { best = g; at = a + g / 2; } }
    const u = at * Math.PI / 180;
    return { cx: Math.cos(u), cy: Math.sin(u) };
  }
  const HUB_KNOT = SIZE.HUB_R + 1 + (SIZE.KNOT >> 1) + 1;            // узелок узла — у круга, через точку ночи от обода
  function hubDrawAt(d) {
    const { cx, cy } = hubGap(), e = Math.abs(cx) * d.w / 2 + Math.abs(cy) * d.h / 2 + HUB_KNOT + (SIZE.KNOT >> 1) + 2;
    return { x: cx * e, y: cy * e };
  }

  // ── неподвижное вида: лицо, рисунки мест, нити, щёлки перьев, узелки, срезы, розетка; из него — два буфера света ──
  // буферы: рабочие (лист сборки, русло, занятость, пятно) — одни на карту; свет, метки и «чья нить» — у вида, из запаса ушедших
  // видов (сборка вида не родит восемь новых буферов: на них уходила сборка мусора — разбор цены по проверке кода)
  const SCR = {}, POOL = [];
  // чистят копией готового нуля и «ничьей» нити (−1): быстро и без пути «fill» в исходнике (проверка «ни одного знака» ищет и его)
  const scratch = () => {
    if (!SCR.base) { SCR.base = new Uint8Array(N * 4); SCR.chan = new Uint8Array(N); SCR.occ = new Uint8Array(N); SCR.stained = new Uint8Array(N); SCR.zero = new Uint8Array(N); SCR.none = new Int16Array(N); for (let i = 0; i < N; i++) SCR.none[i] = -1; }
    else { SCR.chan.set(SCR.zero); SCR.occ.set(SCR.zero); SCR.stained.set(SCR.zero); }
    return SCR;
  };
  const takeBufs = () => POOL.pop() || { lo: new Uint8Array(N * 4), hi: new Uint8Array(N * 4), mark: new Uint8Array(N), own: new Int16Array(N) };
  const recycle = V => { if (V && V.bufs) { POOL.push(V.bufs); V.bufs = null; V.lo = V.hi = V.mark = V.own = null; } };
  // охват ребра в мире — для нитей: ребро, что не заходит в кадр вида, нитью не считается
  const EBB = Object.fromEntries(EIDS.map(id => { const P2 = net.edges[id].pts; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const p of P2) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return [id, { x0, x1, y0, y1 }]; }));
  const NO_THREAD = { px: new Int16Array(0), s: new Float32Array(0) };
  // вторая точка жирной нити — поперёк хода: у пологой — снизу, у крутой — справа
  const secondPx = (T, i) => { const j = Math.min(i + 1, T.s.length - 1), k0 = Math.max(0, j - 2), dx = T.px[j * 2] - T.px[k0 * 2], dy = T.px[j * 2 + 1] - T.px[k0 * 2 + 1], x = T.px[i * 2], y = T.px[i * 2 + 1]; return Math.abs(dx) >= Math.abs(dy) ? [x, y + 1] : [x + 1, y]; };
  function build(key) {
    const t0 = now(), fc = faceOf(key), V = { ...fc.V, key }, F = fc.F, S0 = scratch(), base = S0.base, chan = S0.chan, bufs = takeBufs(), mark = bufs.mark, own = bufs.own;
    V.bufs = bufs; mark.set(S0.zero); own.set(S0.none);                  // own — чья нить в точке (номер ребра; −1 — ничья)
    { const FC = F.code, FT = F.tone, NC = CODE.NIGHT; for (let i = 0, j = 0; i < N; i++, j += 4) { const c = FC[i]; base[j] = c === NC ? 0 : FT[i]; base[j + 1] = c; base[j + 2] = 0; base[j + 3] = 255; } }
    const P = (x, y) => [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)];
    const inF = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255, m = MARK.FACE) => { if (!inF(x, y)) return; const i = (y * w + x) * 4; base[i] = tone; base[i + 1] = code; base[i + 3] = 255; mark[i >> 2] = m; };
    // подземное лежит в ночном русле: растр лица вокруг нити, узелка и круга вынут на точку — кость читается и на «пепле»
    // (на листе русло — чистый лист: карандаш лица вокруг нити стёрт)
    const clear = (x, y, m) => { if (!inF(x, y)) return; const i = (y * w + x) * 4; chan[i >> 2] = 1; if (base[i + 1] === CODE.RASTER) { base[i] = G_TONE; base[i + 1] = GROUND; } if (m !== undefined && mark[i >> 2] === MARK.FACE) mark[i >> 2] = m; };
    V.hub = P(net.hub.x, net.hub.y);
    const gap = hubGap();
    V.hubKnot = [Math.round(V.hub[0] + gap.cx * HUB_KNOT), Math.round(V.hub[1] + gap.cy * HUB_KNOT)];
    V.threads = F.threads;                                             // нити рёбер вида — из его лица (threadsOf)
    const drawn = EIDS.filter(id => net.edges[id].kind !== 'egg');            // пасхальные ветки — в кадре и только найденные
    // рисунки открытых станций — до нитей: нить всегда поверх. Место выбирается по нитям и узелкам, чтобы их не закрыть
    const occ = S0.occ, occAt = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (inF(X, Y)) occ[Y * w + X] = 1; } };
    for (const eid of drawn) { const T = V.threads[eid]; for (let i = 0; i < T.s.length; i++) occAt(T.px[i * 2], T.px[i * 2 + 1]); }
    for (const eid of EIDS) if (net.edges[eid].kind === 'egg') { const T = V.threads[eid]; for (let i = 0; i < T.s.length; i++) occAt(T.px[i * 2], T.px[i * 2 + 1]); }
    for (let y = -SIZE.HUB_R - SIZE.MOUTH - 2; y <= SIZE.HUB_R + SIZE.MOUTH + 2; y++) for (let x = -SIZE.HUB_R - SIZE.MOUTH - 2; x <= SIZE.HUB_R + SIZE.MOUTH + 2; x++) if (inF(V.hub[0] + x, V.hub[1] + y)) occ[(V.hub[1] + y) * w + V.hub[0] + x] = 1;
    const hp = key === 'disc' ? SIZE.DRAW_DISC : SIZE.DRAW_TUBE;
    V.draws = [];
    const HB = L.halo || 1;                                            // кайма рисунка: в штрихе и нитях — шире
    const stamp = (d, cx, cy, id) => {
      const x0 = Math.round(cx - d.w / 2), y0 = Math.round(cy - d.h / 2);
      for (let y = -HB; y < d.h + HB; y++) for (let x = -HB; x < d.w + HB; x++) {
        const inside = x >= 0 && y >= 0 && x < d.w && y < d.h && d.code[y * d.w + x] !== 255;
        if (inside) {
          const j = y * d.w + x;
          // на листе место — контуром карандаша по силуэту, внутри — лёгкая тень растром (комната обведена, а не залита)
          if (L.outline) { const edge = x === 0 || y === 0 || x === d.w - 1 || y === d.h - 1 || d.code[j - 1] === 255 || d.code[j + 1] === 255 || d.code[j - d.w] === 255 || d.code[j + d.w] === 255; put(x0 + x, y0 + y, edge ? INK : CODE.RASTER, edge ? undefined : d.code[j] === CODE.RASTER ? d.tone[j] : d.code[j] === CODE.NIGHT ? Math.round(L.LIFT[0] * 255) : G_TONE, MARK.DRAW); continue; }
          put(x0 + x, y0 + y, d.code[j], d.code[j] === CODE.RASTER ? d.tone[j] : undefined, MARK.DRAW); continue;
        }
        let nb = false;
        for (let dy = -HB; dy <= HB && !nb; dy++) for (let dx = -HB; dx <= HB && !nb; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < d.w && Y < d.h && d.code[Y * d.w + X] !== 255) nb = true; }
        if (nb) put(x0 + x, y0 + y, GROUND, G_TONE, MARK.DRAW);
      }
      V.draws.push({ id, x0, y0, w: d.w, h: d.h });
      for (let y = y0 - HB; y < y0 + d.h + HB; y++) for (let x = x0 - HB; x < x0 + d.w + HB; x++) if (inF(x, y)) occ[y * w + x] = 2;
    };
    const overlap = (d, cx, cy) => { const x0 = Math.round(cx - d.w / 2) - HB, y0 = Math.round(cy - d.h / 2) - HB; let n = 0, out = 0; for (let y = y0; y < y0 + d.h + 2 * HB; y++) for (let x = x0; x < x0 + d.w + 2 * HB; x++) { if (!inF(x, y)) { out++; continue; } if (occ[y * w + x]) n++; } return n * 4 + out; };
    for (const S of net.stations) {
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, hp); if (!d) continue;
      if (S.hub) { const c = hubDrawAt(d); stamp(d, V.hub[0] + c.x, V.hub[1] + c.y, S.id); continue; }
      const E = net.edges[S.edge], q = threadPx(V, S.edge, S.s), t = edgeAt(E, S.s), u = { ux: t.ux, uy: t.uy };
      // сторону выбирает общий вид и держат все прочие: тронулся — и рисунок перескакивал через трубу. Ближе к чужому узелку, чем к своему, рисунок не встаёт: по нему узнают станцию
      const held = key !== 'disc' && SPOT.get(S.id), alien = c => { const own = Math.hypot(c.x - q[0], c.y - q[1]); for (const O of net.stations) { if (O === S || O.hub) continue; const p = threadPx(V, O.edge, O.s); if (Math.hypot(c.x - p[0], c.y - p[1]) < own) return 400; } return 0; };
      let best = null;
      for (const c of drawSpots(S, q, d, u)) { if (held && c.sd !== held) continue; const sc = overlap(d, c.x, c.y) + alien(c); if (!best || sc < best.sc) best = { ...c, sc }; if (sc === 0) break; }
      if (key === 'disc') SPOT.set(S.id, best.sd); stamp(d, best.x, best.y, S.id);
    }
    const LN = L.lane !== undefined ? L.lane : SIZE.LANE;
    const lane = T => { for (let i = 0; i < T.s.length; i++) for (let dy = -LN; dy <= LN; dy++) for (let dx = -LN; dx <= LN; dx++) if (dx * dx + dy * dy <= LN * LN + 1) clear(T.px[i * 2] + dx, T.px[i * 2 + 1] + dy); };
    for (const eid of drawn) lane(V.threads[eid]);
    // пятно-след (A): после русла и мимо него (край пятна — сразу за руслом нити: нить и черта звона читаются), под нитями, узелками и
    // рисунками мест — только по лицу. Узор точек — от сетки вида (у видов ×2 — общей), сила — из лица. Растр этапа 0: точки ночи у
    // кромки гуще, внутрь — реже, тон — ступенью ниже; лист: бумага темнеет растром (у кромки — сильнее, с зерном); атлас: по ночи —
    // едва заметной редкой точкой, нитки лица под пятном тускнеют; гравюра: пятно проштриховано наискось, у кромки гуще
    const stained = S0.stained;                                       // где лист потемнел от пятна (свет его не «вытирает» и не густит)
    if (F.stain) {
      const sgx = V.aligned ? V.gx0 : 0, sgy = V.aligned ? V.gy0 : 0, ST = L.STAIN, SI = F.stainAt;
      for (let n = 0; n < SI.length; n++) {
        const i = SI[n], sv = F.stain[i]; if (!sv || mark[i] !== MARK.FACE) continue;
        const m = sv / 255, x = i % w, y = (i - x) / w, gx = x + sgx, gy = y + sgy, j = i * 4, c = base[j + 1], r = h2(gx * 0.731, gy * 1.313);
        if (chan[i]) continue;                                                // русло — чистое: карандаш нити и черта звона читаются
        if (SK === 'sheet') { if (c === CODE.RASTER) { base[j] = Math.max(0, Math.round(base[j] - 255 * ST * m * (0.75 + 0.5 * r))); stained[i] = 1; } continue; }
        if (SK === 'raster' && c !== CODE.RASTER) continue;
        if (SK === 'raster') { if (r < ST[0] * m) { base[j] = 0; base[j + 1] = CODE.NIGHT; } else base[j] = Math.max(0, base[j] - T8(ST[1] * m)); }
        else if (SK === 'atlas') { if (c === CODE.NIGHT) { base[j] = T8(ST * m * (0.7 + 0.6 * r)); base[j + 1] = CODE.RASTER; } else if (c === CODE.RASTER) base[j] = Math.round(base[j] * (1 - 0.55 * m)); }
        else if (c === CODE.NIGHT && mod(gx + gy, m > 0.5 ? 2 : 3) === 0 && n1((gx - gy) * 0.25, gx + gy) < 1.7 * m - 0.05) { base[j] = T8(ST); base[j + 1] = CODE.RASTER; }   // «/» — огонь штрихуют «\»
      }
    }
    // нить: сплошь — краской сети (у жирной — вторая точка поперёк хода); непройденное — «· · ·» 2×2 или бледной нитью растра
    const ink = (x, y, e) => { put(x, y, INK); if (inF(x, y)) own[y * w + x] = e; };
    const thick = (T, i, e) => { if (L.thick >= 2) { const [X, Y] = secondPx(T, i); ink(X, Y, e); } };
    // лист с описью: точки нити, что не закрашены (между «· · ·»), закреплены за ребром — кодом −2 − e, не крася (черта звона их
    // поднимает, «чужую нить не рвать» их не бережёт): проехал — опись дорисует их в кадре сразу (правка по проверке кода: на телефоне
    // только что пройденное оставалось «· · ·» до пересборки вида)
    const PIN = WALK && WALK !== 'all', pin = (x, y, e) => { if (inF(x, y) && own[y * w + x] === -1) own[y * w + x] = -2 - e; };
    const paleOn = L.pale ? Math.round(L.pale * 255) : 0;
    for (const eid of drawn) {
      const T = V.threads[eid], E = net.edges[eid], sol = solid[eid], e = EIX[eid];
      let nDot = 0;
      for (let i = 0; i < T.s.length; i++) {
        if (E.kind === 'tube' && T.s[i] * V.k < SIZE.HUB_R + 1) continue;      // в круге нити нет
        const x = T.px[i * 2], y = T.px[i * 2 + 1];
        if (WALK ? WALK === 'all' || walkedAt(WALK, eid, T.s[i]) : sol && T.s[i] >= sol[0] - 1e-6 && T.s[i] <= sol[1] + 1e-6) { ink(x, y, e); thick(T, i, e); continue; }
        if (paleOn) { put(x, y, CODE.RASTER, paleOn); if (inF(x, y)) own[y * w + x] = e; continue; }
        if (PIN) { pin(x, y, e); if (L.thick >= 2) { const [X, Y] = secondPx(T, i); pin(X, Y, e); } }
        if (nDot++ % SIZE.DOT_STEP === 0) for (let dy = 0; dy < SIZE.DOT; dy++) for (let dx = 0; dx < SIZE.DOT; dx++) ink(x + dx, y + dy, e);
      }
    }
    // ниши (H): две на дуге мачта → U4 — выемка в стене трубы снаружи у нити: скобка «⊐», открытая к нити (стенка — краской сети,
    // внутри — русло), в глубине — мёртвая трубка точкой (кость; на листе — карандашом). Ламп нет: тепло одно. Ниши — часть плана (по
    // канону трубы), видны сразу; вагонетка проезжает поверх; выемка в свету не сереет
    V.niches = [];
    for (const q of NICH) {
      const [x0, y0] = threadPx(V, q.edge, q.s), nx = -q.uy * q.side, ny = q.ux * q.side, B = L.thick + (SK === 'sheet' ? 0 : 1), cells = [];
      const ax = Math.abs(q.ux) >= Math.abs(q.uy) ? Math.sign(q.ux) : 0, ay = ax ? 0 : Math.sign(q.uy), bx = Math.abs(nx) >= Math.abs(ny) ? Math.sign(nx) : 0, by = bx ? 0 : Math.sign(ny);
      const cx = Math.round(x0 + bx * B), cy = Math.round(y0 + by * B);
      // на телефоне клетка ниши — 2×2 (Z): скобка в точку при сети в две на 1:1 не читалась
      EGG_LOOK.NICHE.forEach((row, b) => { for (let a = -2; a <= 2; a++) {
        const ch = row[a + 2]; if (ch === '.') continue;
        const code = ch === 'G' ? GROUND : SK === 'sheet' || ch === 'K' ? INK : CODE.BONE;
        for (let za = 0; za < Z; za++) for (let zb = 0; zb < Z; zb++) {
          const A = a * Z + za, Bb = b * Z + zb, x = cx + ax * A + bx * Bb, y = cy + ay * A + by * Bb;
          put(x, y, code, ch === 'G' ? G_TONE : undefined); if (inF(x, y)) chan[y * w + x] = 1; cells.push([x, y, code, ch]);
        }
      } });
      V.niches.push({ i: q.i, x: x0, y: y0, cells });
    }
    // перья: у каждого устья узла — точки его нити в GAP…GAP+1 от узла (по Чебышёву), со стороны устья. Неподвижное: стрелка в
    // нормальном положении — щёлка (русло) на ветке; у перекрёстка в нормальном — щёлок нет (прямо по обеим нитям). У перекрёстка и шейки
    // — и широкие ноги (wide): перекрёсток кладёт по ним щёлки и путь пера (GAP…GAP+XGAP), шейка вздрагивает (GAP…GAP+3)
    V.legs = {};
    for (const Nd of Object.values(net.nodes)) {
      if (Nd.kind !== 'switch' && Nd.kind !== 'cross' && Nd.kind !== 'neck') continue;
      const j = P(Nd.x, Nd.y), legs = [], wide = [], dirs = [], WG = SIZE.GAP + (Nd.kind === 'neck' ? 3 : Nd.kind === 'cross' ? SIZE.XGAP : 1);
      for (const p of Nd.ports) {
        const T = V.threads[p.e], E = net.edges[p.e], q0 = edgeAt(E, p.s), ux = q0.ux * p.out, uy = q0.uy * p.out, out = [], ow = [];
        for (let i = 0; i < T.s.length; i++) {
          const x = T.px[i * 2], y = T.px[i * 2 + 1], dx = x - j[0], dy = y - j[1], c = Math.max(Math.abs(dx), Math.abs(dy));
          if (c < SIZE.GAP || c > WG || dx * ux + dy * uy < 0.3 * c || (T.s[i] - p.s) * p.out < 0) continue;
          const add = a => { a.push(x, y); if (L.thick >= 2) { if (Math.abs(ux) >= Math.abs(uy)) a.push(x, y + 1); else a.push(x + 1, y); } };
          add(ow); if (c <= SIZE.GAP + 1) add(out);
        }
        legs.push(out); wide.push(ow); dirs.push([ux, uy]);
      }
      V.legs[Nd.id] = Nd.kind === 'switch' ? { x: j[0], y: j[1], legs } : { x: j[0], y: j[1], legs, wide };
      // шейка: перо на вздрагивании — черта карандашом поперёк входа в петлю (устье l1: со стебля едут в него), TWITCH точек в длину и
      // две в толщину, сразу за широкой щёлкой (GAP+4 от узла): правка по проверке глазами — щёлки в 2–4 точки тонули в крапе пятна,
      // вздрагивания на 1:1 не было видно
      if (Nd.kind === 'neck') {
        const [ux, uy] = dirs[Nd.l1], dd = (SIZE.GAP + 4) / Math.max(Math.abs(ux), Math.abs(uy)), nx = -uy, ny = ux, bl = new Set();
        for (const r of [0, 1]) for (let t = 0; t < SIZE.TWITCH; t++) {
          const f = t - (SIZE.TWITCH - 1) / 2; bl.add(Math.round(j[0] + ux * (dd + r) + nx * f) + ',' + Math.round(j[1] + uy * (dd + r) + ny * f));
        }
        V.legs[Nd.id].blade = [...bl].flatMap(k => k.split(',').map(Number));
      }
      if (Nd.kind === 'switch' && !Nd.egg) for (let i = 0; i < legs[Nd.branch].length; i += 2) {
        const x = legs[Nd.branch][i], y = legs[Nd.branch][i + 1]; if (!inF(x, y)) continue;
        const q = y * w + x; if (own[q] >= 0 && own[q] !== EIX[Nd.ports[Nd.branch].e]) continue;      // чужую нить не рвать
        put(x, y, GROUND, G_TONE); own[q] = -1;
      }
    }
    // узел: розетка из пяти устьев — у каждого устья нить и пара щёк; круг — ночь в костяном ободе (брус по нему — в кадре)
    const [hx, hy] = V.hub, RR = SIZE.HUB_R + SIZE.MOUTH + 1;
    for (let y = -RR; y <= RR; y++) for (let x = -RR; x <= RR; x++) if (x * x + y * y <= RR * RR) clear(hx + x, hy + y, MARK.HUB);
    for (const m of net.mouths) {
      const tb = net.tubes[m], nx = -tb.uy, ny = tb.ux;
      for (let r = SIZE.HUB_R; r <= SIZE.HUB_R + SIZE.MOUTH; r++) put(Math.round(hx + tb.ux * r), Math.round(hy + tb.uy * r), INK, undefined, MARK.HUB);
      for (const sg of [-1, 1]) for (let r = SIZE.HUB_R + 1; r <= SIZE.HUB_R + 2; r++) put(Math.round(hx + tb.ux * r + nx * sg * 1.6), Math.round(hy + tb.uy * r + ny * sg * 1.6), INK, undefined, MARK.HUB);
    }
    for (let y = -SIZE.HUB_R - 1; y <= SIZE.HUB_R + 1; y++) for (let x = -SIZE.HUB_R - 1; x <= SIZE.HUB_R + 1; x++) {
      const d = Math.hypot(x, y) + 0.35 * (h2(x + hx, y + hy) - 0.5);
      if (d <= SIZE.HUB_R - 0.6) put(hx + x, hy + y, GROUND, G_TONE, MARK.HUB);
      else if (d <= SIZE.HUB_R + 0.4) put(hx + x, hy + y, INK, undefined, MARK.HUB);
    }
    // станции: срез — поперечная полоса узором материала; узелок — неровный: закрытый — ночь в костяной кайме, открытый — квадратик
    // LIT. На листе кайма — карандашом и у закрытой (бледная кайма растром тонула в зерне — правка по проверке глазами): станция стоит
    // на плане, бледным бывает только непройденный путь
    V.knots = [];
    const knot = (id, q, isOpen, seed) => {
      const R = SIZE.KNOT >> 1, RK = R + 1;
      for (let y = -RK; y <= RK; y++) for (let x = -RK; x <= RK; x++) clear(q[0] + x, q[1] + y);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const rim = Math.abs(x) === R || Math.abs(y) === R, corner = Math.abs(x) === R && Math.abs(y) === R;
        if (corner && h2(q[0] + x, q[1] + y + seed) < 0.7) continue;                  // узелок неровный: углы то есть, то нет
        if (rim) put(q[0] + x, q[1] + y, INK, undefined, MARK.KNOT);
        else if (!isOpen && SK === 'sheet') put(q[0] + x, q[1] + y, CODE.RASTER, 0, MARK.KNOT);   // на листе закрытая залита тушью, открытая пуста: на бумаге обе были пустой рамкой, и до запертой двери ехали полминуты. Растром нулевого тона: под прогаром он остаётся ночью, а рамка — костью
        else put(q[0] + x, q[1] + y, isOpen ? CODE.LIT : GROUND, isOpen ? undefined : G_TONE, MARK.KNOT);
      }
      V.knots.push({ id, x: q[0], y: q[1], open: isOpen });
    };
    knot(net.hub.id, V.hubKnot, open.has(net.hub.id), 0.5);
    for (const S of net.stations) {
      if (S.hub) continue;
      const E = net.edges[S.edge], q = threadPx(V, S.edge, S.s), t = edgeAt(E, S.s), tx = t.ux, ty = t.uy, nx = -ty, ny = tx;
      if (S.cut) {
        // срез: полоса поперёк ребра (CUT_A вдоль, CUT поперёк) в своей ночи; узор крупный — одиночные точки сливались с растром лица:
        // известняк — точками 2×2 через точку, кирпич — клеткой (рамки 3×3 через точку), бетон — косой штриховкой в две точки
        const cells = new Set();
        for (let a = -SIZE.CUT_A - 1; a <= SIZE.CUT_A + 1; a += 0.5) for (let b = -SIZE.CUT - 1; b <= SIZE.CUT + 1; b += 0.5) {
          const x = Math.round(q[0] + tx * a + nx * b), y = Math.round(q[1] + ty * a + ny * b);
          clear(x, y, MARK.CUT);
          // за краем кадра — не в счёт: номер точки y·w + x иначе заворачивал срез с левого края на правый ряд выше
          if (Math.abs(a) <= SIZE.CUT_A && Math.abs(b) <= SIZE.CUT && inF(x, y)) cells.add(y * w + x);
        }
        for (const c of cells) {
          const x = c % w, y = (c - x) / w;
          const a = (x - q[0]) * tx + (y - q[1]) * ty, b = (x - q[0]) * nx + (y - q[1]) * ny;
          // узор — от точки станции, а не от сетки кадра: срез в любом виде выходит тем же узором (сдвиг вида на точку его не менял бы)
          const ux0 = x - q[0] + 1, uy0 = y - q[1] + 1;
          const on = S.cut === 'limestone' ? mod(ux0, 3) < 2 && mod(uy0, 3) < 2 : S.cut === 'brick' ? mod(ux0, 4) !== 3 && mod(uy0, 4) !== 3 && (mod(ux0, 4) === 0 || mod(uy0, 4) === 0 || mod(ux0, 4) === 2 || mod(uy0, 4) === 2) : mod(Math.round(a + b), 4) < 2;
          if (on) put(x, y, INK, undefined, MARK.CUT);
        }
      }
      knot(S.id, q, open.has(S.id), S.s);
      const R = SIZE.KNOT >> 1;
      if (h2(q[0], S.s) < 0.5) put(q[0] + (h2(S.s, 1) < 0.5 ? R + 1 : -R - 1), q[1] + (h2(S.s, 2) < 0.5 ? 1 : -1), INK, undefined, MARK.KNOT);   // хвостик нити у узла
    }
    // ноги перекрёстка — только по лицу и не впритык к узелку платформы и рисунку места: точка и её соседи — лицо
    const bare = (x, y) => { if (!inF(x, y)) return false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (inF(X, Y) && mark[Y * w + X] !== MARK.FACE) return false; } return true; };
    for (const nid in V.legs) if (net.nodes[nid].kind === 'cross') V.legs[nid].wide = V.legs[nid].wide.map(a => { const o = []; for (let i = 0; i < a.length; i += 2) if (bare(a[i], a[i + 1])) o.push(a[i], a[i + 1]); return o; });
    eggClear(V, F, mark, chan, own);
    // свет уголька: два буфера — лицо ступенью ниже (за кругом) и ступенью выше (в круге); краски, кроме растра, те же
    V.lo = bufs.lo; V.hi = bufs.hi; V.lo.set(base); V.hi.set(base); V.mark = mark; V.ring = F.ring; V.own = own;
    if (SK === 'raster') {
      const up = Math.round(TONE.UP * 255), dn = Math.round(TONE.DOWN * 255);
      for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { V.lo[i * 4] = Math.max(0, base[i * 4] - dn); V.hi[i * 4] = Math.min(255, base[i * 4] + up); }
    } else if (SK === 'sheet') {
      // лист: в круге — чистый, карандаш твёрже; за кругом лист серее (волокно гуще), карандаш как есть
      const P0 = Math.round((L.PAPER - 0.01) * 255), up = Math.round(L.UP * 255), dn = Math.round(L.DOWN * 255);
      // пятно — не карандаш: в свету не твердеет (как стояло), за кругом сереет с листом. Старость бумаги (кайма, сгиб, крап — тон листа
      // в этой точке, PAPER_T) — тоже бумага: в круге чище на ступень, за кругом серее (правка по проверке кода: в свету она темнела, как
      // карандаш)
      const lo = V.lo, hi = V.hi, RC = CODE.RASTER, FM = MARK.FACE, PT = paperTable();
      for (let i = 0, j = 0; i < N; i++, j += 4) {
        if (base[j + 1] !== RC) continue;
        const t = base[j];
        if (t >= P0) { lo[j] = t > dn ? t - dn : 0; if (!(stained[i] && mark[i] === FM)) hi[j] = 255; }
        else if (stained[i] && mark[i] === FM) lo[j] = t > dn ? t - dn : 0;
        else if (t === PT[i] && mark[i] === FM && !chan[i]) { lo[j] = t > dn ? t - dn : 0; hi[j] = t + up < 255 ? t + up : 255; }
        else hi[j] = t > up ? t - up : 0;
      }
    } else {
      // атлас и гравюра: нити и штрих в круге твёрже, за кругом рвутся; по пустому лицу в круге — редкая точка (свет виден и там,
      // где нечего поднимать); русло сети — без точек
      const up = Math.round(L.UP * 255), dn = Math.round(L.DOWN * 255), glow = Math.round(L.GLOW * 255);
      for (let i = 0; i < N; i++) {
        const c = base[i * 4 + 1];
        // пятно городка в круге — на редкую точку, а не на ступень нитей: на ступень оно густело до лабиринта синего шума
        if (c === CODE.RASTER) { V.lo[i * 4] = Math.max(0, base[i * 4] - dn); V.hi[i * 4] = Math.min(255, base[i * 4] + (F.ring[i] === 0 && mark[i] === MARK.FACE ? glow : up)); }
        else if (c === CODE.NIGHT && mark[i] === MARK.FACE && !chan[i] && F.ring[i] <= 10) { V.hi[i * 4] = glow; V.hi[i * 4 + 1] = CODE.RASTER; }
      }
    }
    V.hole = F.hole;
    M.ms.layout = now() - t0;
    return V;
  }
  // найденные пасхальные ветки рисуются в кадре; что у них расчистить, когда нашли, — считается при сборке вида (правка по проверке
  // глазами: второй след путался с кольцом, кромкой эпохи и отводом морозилки; вздрагивание шейки тонуло в крапе пятна):
  //   eggSkip — в общем виде точки обрубка ближе EGG_CLEAR к нити дуги не рисуют (обрубок читается второй, отдельной дугой);
  //   eggEdge — пары [точка кромки эпохи ближе EGG_CLEAR к ветке, соседняя точка лица того же кольца]: кадр кладёт в кромку лицо соседа
  //             (с его бумагой, пятном и светом) — у ветки кромка не идёт второй линией;
  //   eggLane — русло в точку у шейки петли (NECK_LANE точек вокруг): пятно и бумага там чистые, щёлки и перо шейки видны
  function eggClear(V, F, mark, chan, own) {
    V.eggSkip = {}; V.eggEdge = {}; V.eggLane = {};
    if (!net.eggs) return;
    const EC = SIZE.EGG_CLEAR, EC2 = EC * EC, inF = (x, y) => x >= 0 && y >= 0 && x < w && y < h, ring = F.ring, EDGE_T = T8(SK === 'raster' ? TONE.EDGE : L.EDGE);
    const isEdge = q => SK !== 'engrave' && F.code[q] === CODE.RASTER && F.tone[q] === EDGE_T && ring[q] >= 1 && ring[q] <= 9 && edgeAt2(ring, q % w, (q - q % w) / w, q, ring[q]);
    const free = q => mark[q] === MARK.FACE && !chan[q] && own[q] === -1;
    let ringPx = null;
    if (V.key === 'disc') {
      ringPx = SCR.tmp || (SCR.tmp = new Uint8Array(N)); ringPx.set(SCR.zero);
      for (const A of net.cup.arcs) { const T = V.threads[A.id]; for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (inF(x, y)) ringPx[y * w + x] = 1; } }
    }
    const NB = []; for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) NB.push([dx, dy]);
    NB.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]);
    for (const [id, eg] of Object.entries(net.eggs)) for (const eid of !eg ? [] : eg.stem ? [eg.stem, eg.edge] : [eg.edge]) {
      const T = V.threads[eid]; if (!T || !T.s.length) continue;
      let skip = null;
      if (ringPx && id === 'stub') {
        skip = new Uint8Array(T.s.length);
        for (let i = 0; i < T.s.length; i++) {
          const x = T.px[i * 2], y = T.px[i * 2 + 1];
          for (let dy = 1 - EC; dy < EC && !skip[i]; dy++) for (let dx = 1 - EC; dx < EC; dx++) { const X = x + dx, Y = y + dy; if (dx * dx + dy * dy < EC2 && inF(X, Y) && ringPx[Y * w + X]) { skip[i] = 1; break; } }
        }
        V.eggSkip[eid] = skip;
      }
      const cand = new Set();
      for (let i = 0; i < T.s.length; i++) {
        if (skip && skip[i]) continue;
        const x = T.px[i * 2], y = T.px[i * 2 + 1];
        for (let dy = -EC; dy <= EC; dy++) for (let dx = -EC; dx <= EC; dx++) { const X = x + dx, Y = y + dy; if (dx * dx + dy * dy > EC2 || !inF(X, Y)) continue; const q = Y * w + X; if (free(q) && isEdge(q)) cand.add(q); }
      }
      const pairs = [];
      for (const q of cand) {
        const x = q % w, y = (q - x) / w;
        for (const [dx, dy] of NB) { const X = x + dx, Y = y + dy; if (!inF(X, Y)) continue; const s2 = Y * w + X; if (ring[s2] !== ring[q] || !free(s2) || cand.has(s2) || isEdge(s2)) continue; pairs.push(q, s2); break; }
      }
      if (pairs.length) V.eggEdge[eid] = Int32Array.from(pairs);
      if (eg.stem && V.legs.neck) {                                       // русло у шейки
        const jx = V.legs.neck.x, jy = V.legs.neck.y, lane = new Set();
        for (let i = 0; i < T.s.length; i++) {
          const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (Math.max(Math.abs(x - jx), Math.abs(y - jy)) > SIZE.NECK_LANE) continue;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (!inF(X, Y)) continue; const q = Y * w + X; if (mark[q] === MARK.FACE && own[q] === -1) lane.add(q); }
        }
        if (lane.size) V.eggLane[eid] = Int32Array.from(lane);
      }
    }
  }
  // ── лист прогорает ── карта — оборот листа мира, а мир горит от середины (burn.js): прогорает и лист. Где огонь прошёл, бумаги нет — ночь, а подземное под ней цело и чертится костью; край обугленный,
  // рваный. geo.burn(x, y) — мера места, geo.front — где огонь; нет их (мир цел) — нет и прогара. Мера берётся по сетке в четыре точки: один вид — тридцать тысяч мест, а не полмиллиона
  // Считается вместе с лицом вида, по кускам (faceStep): в сборке вида он стоил вчетверо дороже всего прочего, и кадр запинался у развилки. over() — срок куска вышел. J.hole — null: в этом виде лист цел
  function holeStep(J, over) {
    if (!geo.burn || SK !== 'sheet') { J.hole = null; return true; }
    const V = J.V, ST = 4, gw = Math.ceil(w / ST) + 2, gh = Math.ceil(h / ST) + 2, q0 = J.scorch || (J.scorch = { D: new Float32Array(gw * gh), j: 0, any: false, y: 0, H: null }), D = q0.D;
    for (; q0.j < gh;) { const j = q0.j++; for (let i = 0; i < gw; i++) { const X = V.ox + (i * ST + 0.5 - w / 2) / V.k, Y = V.oy + (j * ST + 0.5 - h / 2) / V.k, d = clamp(scorchDepth(X, Y, geo) * V.k, -60, 60); D[j * gw + i] = d; if (d > -SCORCH.BAND) q0.any = true; } if (over() && q0.j < gh) return false; }
    if (!q0.any) { J.hole = null; J.scorch = null; return true; }
    const H = q0.H || (q0.H = new Uint8Array(N));
    for (; q0.y < h;) { const y = q0.y++, v = y / ST, j = Math.floor(v), fv = v - j; for (let x = 0, q = y * w; x < w; x++, q++) {
      const u = x / ST, i = Math.floor(u), fu = u - i, a = j * gw + i, d0 = (D[a] * (1 - fu) + D[a + 1] * fu) * (1 - fv) + (D[a + gw] * (1 - fu) + D[a + gw + 1] * fu) * fv; if (d0 < -SCORCH.BAND - SCORCH.RAG) continue; if (d0 > SCORCH.RAG) { H[q] = 255; continue; }
      const d = d0 + SCORCH.RAG * (n1(x / 6.3 + n1(y / 5, 71) * 3, 72 + Math.floor(y / 7)) + n1(y / 6.3, 90 + Math.floor(x / 7)) - 1); H[q] = d > 0 ? 255 : d > -SCORCH.BAND ? 1 + Math.round(252 * (1 + d / SCORCH.BAND)) : 0;
    } if (over() && q0.y < h) return false; }
    J.hole = H; J.scorch = null; return true;
  }
  function scorch(out, H, own) {
    for (let q = 0, i = 0; q < N; q++, i += 4) {
      const c = H[q]; if (!c) continue; const code = out[i + 1]; if (code === CODE.CANDLE) continue;
      if (c < 255) { if (code === CODE.RASTER) out[i] = Math.round(out[i] * (1 - 0.94 * (c / 255) ** 1.6)); continue; }               // край — побурело, обуглилось
      if (code === CODE.NIGHT) { out[i] = 255; out[i + 1] = CODE.BONE; }                                                               // карандаш сети, вагонетка — костью
      else if (code === CODE.RASTER) { if (own[q] !== -1) out[i] = 255 - out[i]; else if (out[i] > 250) out[i] = 24; else { out[i] = 0; out[i + 1] = CODE.NIGHT; } }   // бледная нить — бледной костью; в круге уголька — отсвет; прочее — ночь
    }
  }
  // точка нити ребра при s (ед. от начала ребра) — та же, что на рисунке: вагонетка лежит на нити
  function threadPx(V, key, s) {
    const T = V.threads[key], S = T.s; let lo = 0, hi = S.length - 1;
    if (hi < 0) return [-9999, -9999];                                 // ребро не заходит в кадр вида
    while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; }
    if (lo > 0 && Math.abs(S[lo - 1] - s) < Math.abs(S[lo] - s)) lo--;
    return [T.px[lo * 2], T.px[lo * 2 + 1]];
  }
  M.threadPx = (key, s) => threadPx(M.V, key, s);

  // перестановка: вид сменился — неподвижное из памяти вида (или собрать). В памяти — весь диск и последний вид перегона (свет —
  // два буфера кадра на вид): стоянка у станции и выезд с неё перегон заново не собирают; ушедший вид отдаёт буферы в запас.
  // Лицо прочих видов остаётся
  M.layout = key => {
    if (M.view === key && M.V) return M.V;
    let V = M.views.get(key);
    if (!V) { V = build(key); M.views.set(key, V); }
    if (key !== 'disc') for (const k of [...M.views.keys()]) if (k !== key && k !== 'disc') { recycle(M.views.get(k)); M.views.delete(k); }
    M.view = key; M.V = V;
    return V;
  };
  // забыть все собранные виды, буферы — в запас (проверка цены: тёплая сборка); cold — и запас тоже: следующая сборка — в новые
  // буферы, как первая (холодная). Смена величины кадра карту собирает заново (main.js cartFrame) — ей это не нужно
  M.drop = (cold = false) => { for (const V of M.views.values()) recycle(V); M.views.clear(); M.view = null; M.V = null; if (cold) POOL.length = 0; };
  M.toPx = (x, y) => { const V = M.V; return [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)]; };
  // точка кадра → мир (середина точки): где уголёк на карте мира — его свет находит пасхальные ветки (cart.js discover)
  M.fromPx = (x, y) => { const V = M.V; return { x: V.ox + (x + 0.5 - w / 2) / V.k, y: V.oy + (y + 0.5 - h / 2) / V.k }; };
  // D · где кот в кадре и куда смотрит (дробные точки кадра; { x, y, fx, fy } или null). c — кот (carteggs.js), cq — вагонетка, u — куда
  // она стоит лицом, nose — сколько точек от неё до уголька, off — на сколько точек кот в стороне от нити (за руслом и каймой
  // вагонетки), ember — уголёк, Rpx — круг света, точек. Идёт вдоль нити (c.path — мир, от края круга к вагонетке) сбоку от неё —
  // спереди или из-за спины, вдоль вагонетки; садится сбоку от уголька мордой к нему
  function catPose(c, cq, u, nose, off, ember, Rpx) {
    const V = M.V, F = p => [(p.x - V.ox) * V.k + w / 2 - 0.5, (p.y - V.oy) * V.k + h / 2 - 0.5];
    const nx = u[1] * c.side, ny = -u[0] * c.side, along = p => (p[0] - cq[0]) * u[0] + (p[1] - cq[1]) * u[1];
    const S = [cq[0] + u[0] * nose + nx * off, cq[1] + u[1] * nose + ny * off], route = [];
    for (const p of c.path.map(F)) { if (c.from > 0 ? along(p) <= nose : along(p) >= nose) break; route.push([p[0] + nx * off, p[1] + ny * off]); }
    route.push(S);
    const at = f => {                                                     // точка пути на доле f длины и направление там
      const seg = []; let L0 = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); seg.push(l); L0 += l; }
      let d = f * L0;
      for (let i = 1; i < route.length; i++) { const l = seg[i - 1]; if (d <= l || i === route.length - 1) { const t = l > 0 ? Math.min(1, d / l) : 1, a = route[i - 1], b = route[i]; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, fx: l > 0 ? (b[0] - a[0]) / l : -nx, fy: l > 0 ? (b[1] - a[1]) / l : -ny }; } d -= l; }
      return { x: S[0], y: S[1], fx: -nx, fy: -ny };
    };
    if (c.phase === 'walk') { const f = Math.min(1, c.t / CAT.WALK); return at(f * f * (3 - 2 * f)); }
    if (c.phase === 'sit') return { x: S[0], y: S[1], fx: -nx, fy: -ny };     // мордой к угольку — к нити
    if (c.phase === 'flee') {
      const f0 = c.flee0 === undefined ? 1 : c.flee0, p0 = f0 >= 1 ? { x: S[0], y: S[1] } : at(f0 * f0 * (3 - 2 * f0));
      let dx = p0.x - ember[0], dy = p0.y - ember[1]; const dl = Math.hypot(dx, dy); if (dl < 0.5) { dx = nx; dy = ny; } else { dx /= dl; dy /= dl; }
      const run = Rpx * 1.15 * Math.min(1, c.t / CAT.FLEE);
      return { x: p0.x + dx * run, y: p0.y + dy * run, fx: dx, fy: dy };
    }
    return null;
  }

  // ── кадр: свет, найденные ветки карандашом, волна стука, брус круга, перья стрелок, слой пасхалок, искры, вагонетка с фигуркой,
  // уголёк. o — { t (с от начала спуска — свет тускнеет), knocks (времена стуков, с), now (с) } ──
  M.draw = (st, o = {}) => {
    const t0 = now(), V = M.V, out = buf, k = V.k, W4 = w * 4, mark = V.mark;
    const cp = cartPos(net, st);
    const cq = st.at === 'hub' ? V.hub : threadPx(V, st.edge, st.s);
    // уголёк — в руке у фигурки, на носу вагонетки: свет — от него
    // у жирной нити вагонетка крупнее (брус 11×5, кайма в две точки): брус 9×3 на нити в две точки — только утолщение
    const CS = LOOK[SK].cart || [SIZE.CART, SIZE.CART_B, SIZE.POCKET];
    const ux = cp.ux, uy = cp.uy, nx = uy, ny = -ux, CL = CS[0] >> 1;               // n — к левому борту (на карте y вниз)
    const at = (a, b) => [Math.round(cq[0] + ux * a + nx * b), Math.round(cq[1] + uy * a + ny * b)];
    const ember = o.leaf ? [w >> 1, h >> 1] : at(CL + 1, 0);              // o.leaf — просто лист, без вагонетки и её света: оборот плана местности в руках (plan.js)
    // свет: ряд за рядом — за кругом буфер ниже ступенью, в круге — выше
    const R = o.leaf ? w + h : lightR(o.t || 0) * (o.flare ?? 1) * k, R2 = R * R;             // flare — уголёк разгорается: только что сел
    for (let y = 0; y < h; y++) {
      const row = y * W4, dy = y + 0.5 - (ember[1] + 0.5);
      if (dy * dy >= R2) { out.set(V.lo.subarray(row, row + W4), row); continue; }
      const half = Math.sqrt(R2 - dy * dy), xa = clamp(Math.ceil(ember[0] + 0.5 - half - 0.5), 0, w), xb = clamp(Math.floor(ember[0] + 0.5 + half - 0.5) + 1, 0, w);
      if (xa > 0) out.set(V.lo.subarray(row, row + xa * 4), row);
      if (xb > xa) out.set(V.hi.subarray(row + xa * 4, row + xb * 4), row + xa * 4);
      if (xb < w) out.set(V.lo.subarray(row + xb * 4, row + W4), row + xb * 4);
    }
    const inF = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255) => { if (!inF(x, y)) return; const i = (y * w + x) * 4; out[i] = tone; out[i + 1] = code; out[i + 3] = 255; };
    const ground = (x, y) => put(x, y, GROUND, G_TONE), inkAt = (x, y) => put(x, y, INK);
    const lit = (x, y) => { const dy = y - ember[1]; if (dy * dy >= R2) return false; const half = Math.sqrt(R2 - dy * dy); return x >= Math.ceil(ember[0] - half) && x < Math.floor(ember[0] + half) + 1; };
    // найденные пасхальные ветки: у ветки — расчистка (eggClear): кромка эпохи — лицом соседней точки, у шейки петли — русло в точку
    // (тон русла — как в неподвижном: в круге света и за ним свой)
    const found = st.found || new Set(), eggEdges = id => (net.eggs[id] ? (net.eggs[id].stem ? [net.eggs[id].stem, net.eggs[id].edge] : [net.eggs[id].edge]) : []);
    for (const id of found) for (const eid of eggEdges(id)) {
      const PR = V.eggEdge[eid]; if (PR) for (let n = 0; n < PR.length; n += 2) { const i = PR[n] * 4, s2 = PR[n + 1] * 4; out[i] = out[s2]; out[i + 1] = out[s2 + 1]; }
      const LA = V.eggLane[eid]; if (LA) for (const q of LA) { const x = q % w, g = lit(x, (q - x) / w) ? G_HI : G_LO; out[q * 4] = g[0]; out[q * 4 + 1] = g[1]; }
    }
    // лист: пройденное — карандашом сразу, как проехал (неподвижное собирается только при смене вида — опись дописывается поверх):
    // по точкам нити ребра, что лежат в описи и принадлежат его нити (закрашенные или закреплённые за ним, −2 − e: на телефоне между
    // «· · ·»); щёлки перьев, узелки и рисунки мест — как стояли
    if (WALK && WALK !== 'all') for (const [eid, segs] of WALK) {
      const T = V.threads[eid], e = EIX[eid]; if (!T || !T.s.length || e === undefined) continue;
      const S = T.s, tube = net.edges[eid].kind === 'tube', mine = q => (V.own[q] === e || V.own[q] === -2 - e) && mark[q] === MARK.FACE;
      for (const [a, b] of segs) {
        let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < a - 1e-6) lo = m + 1; else hi = m; }
        for (let i = lo; i < S.length && S[i] <= b + 1e-6; i++) {
          if (tube && S[i] * k < SIZE.HUB_R + 1) continue;
          const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (!inF(x, y) || !mine(y * w + x)) continue;
          put(x, y, INK);
          if (L.thick >= 2) { const [X, Y] = secondPx(T, i); if (inF(X, Y) && mine(Y * w + X)) put(X, Y, INK); }
        }
      }
    }
    // найденные пасхальные ветки — карандашом: нить краской сети (у листа — ночью; на телефоне — толщиной сети), без русла; чуть
    // дрожит — точка нити через раз сдвигается поперёк на точку, узор дрожи меняется дважды в секунду. В общем виде обрубок у самой
    // нити дуги не рисуют (eggSkip)
    const tq = Math.floor((o.now || 0) * 2);
    for (const id of found) for (const eid of eggEdges(id)) {
      const T = V.threads[eid], E = net.edges[eid], skip = V.eggSkip[eid], eg = net.eggs[id];
      const two = (X, Y, ux, uy) => { put(X, Y, INK); if (L.thick >= 2) { if (Math.abs(ux) >= Math.abs(uy)) put(X, Y + 1, INK); else put(X + 1, Y, INK); } };
      for (let i = 0; i < T.s.length; i++) {
        if (skip && skip[i]) continue;
        const x = T.px[i * 2], y = T.px[i * 2 + 1], q = edgeAt(E, T.s[i]), j = h2(i * 0.37 + tq, T.s[i] * 0.01) < 0.12 ? (h2(i, tq) < 0.5 ? 1 : -1) : 0;
        two(Math.round(x - q.uy * j), Math.round(y + q.ux * j), q.ux, q.uy);
      }
      if (E.kind === 'egg' && !E.closed && eid === eg.edge) {               // брус в конце обрубка — поперёк, глухой упор
        const [x, y] = threadPx(V, eid, E.L), q = edgeAt(E, E.L);
        for (let b = -SIZE.BUFFER; b <= SIZE.BUFFER; b++) two(Math.round(x - q.uy * b), Math.round(y + q.ux * b), -q.uy, q.ux);
      }
    }
    if (o.leaf) { if (V.hole) scorch(out, V.hole, V.own); return out; }
    // подъём тона в точке (байт i буфера): растр — светлее; на листе — темнее (волна — карандашом); по пустой ночи лица — редкой точкой
    // (night: у растра этапа 0 по ночи волна не идёт — у черты звона идёт: она у самой нити, в русле)
    const lift = (i, up, night = SK !== 'raster') => {
      const c = out[i + 1];
      if (SK === 'sheet') { if (c === CODE.RASTER) out[i] = Math.max(0, out[i] - up); return; }
      if (c === CODE.RASTER) out[i] = Math.min(255, out[i] + up);
      else if (night && c === CODE.NIGHT && mark[i >> 2] === MARK.FACE && V.ring[i >> 2] <= 10) { out[i] = up; out[i + 1] = CODE.RASTER; }
    };
    const band = (cx, cy, r, up, bw = SIZE.WAVE_W) => {                 // кольцо волны радиуса r точек (полуширина bw) вокруг (cx, cy)
      const y0 = Math.max(0, Math.floor(cy - r - 3)), y1 = Math.min(h - 1, Math.ceil(cy + r + 3));
      for (let y = y0; y <= y1; y++) for (let x = Math.max(0, Math.floor(cx - r - 3)); x <= Math.min(w - 1, Math.ceil(cx + r + 3)); x++) {
        if (Math.abs(Math.hypot(x - cx, y - cy) - r) > bw) continue;
        lift((y * w + x) * 4, up);
      }
    };
    // стук: кольцо поднятого тона от вагонетки; последний стук, частые мутят эхо (сила делится, как у волны изнанки)
    const kn = o.knocks || [], tn = o.now || 0;
    if (kn.length) {
      const t1 = kn[kn.length - 1], s = tn - t1;
      if (s >= 0 && s <= WAVE.LIFE) {
        const recent = kn.filter(q => t1 - q < 3 && q <= t1).length, a = (1 - s / WAVE.LIFE) / recent, r = s / WAVE.LIFE * WAVE.R * k, up = Math.round(WAVE.UP * a * 255);
        band(cq[0], cq[1], r, up);
      }
    }
    // пасхалки стука (carteggs.js). K — черта звона: бежит по нити кольца по часовой, поднятым тоном у самой нити (в русле), DASH точек
    // кадра; к возврату — вполсилы. C — волны от затопленного подвала: по одной на удар из-за воды
    const eg = o.eggs || null;
    M.dash = null;
    if (eg && eg.ring) {
      const tau = tn - eg.ring.t0;
      if (tau >= 0 && tau < eg.ring.lap) {
        const head = eg.ring.s0 + RINGK.V * tau, len = RINGK.DASH / k, a = 1 - (1 - RINGK.HALF) * tau / eg.ring.lap, up = Math.round(EGG_LOOK.DASH * a * 255), RW = (L.thick >= 2 || SK === 'sheet' ? 2 : 1) + (SMALL ? 1 : 0), seen = new Set();
        for (let s = head - len; s <= head + 1e-6; s += 0.5 / k) {
          const rp = ringPos(net, s), [x, y] = threadPx(V, rp.edge, rp.s);
          for (let dy = -RW; dy <= RW; dy++) for (let dx = -RW; dx <= RW; dx++) {
            const X = x + dx, Y = y + dy; if (!inF(X, Y)) continue;
            const q = Y * w + X; if (seen.has(q) || V.own[q] >= 0 || mark[q] !== MARK.FACE) continue;
            seen.add(q); lift(q * 4, up, true);
          }
        }
        M.dash = { head, a, px: [...seen] };
      }
    }
    if (eg && eg.wet && eg.basement) {
      const bx = (eg.basement.x - V.ox) * k + w / 2 - 0.5, by = (eg.basement.y - V.oy) * k + h / 2 - 0.5;
      for (const hit of eg.wet.hits) { const tau = tn - hit; if (tau < 0 || tau >= WET.LIFE) continue; band(bx, by, tau / WET.LIFE * WET.WAVE * k, Math.round(EGG_LOOK.RIPPLE * (1 - 0.7 * tau / WET.LIFE) * 255), 2); }   // шире стука: у подвала тесно (узелок, рисунок)
    }
    // брус круга в узле — по выбранному устью (на повороте — между устьями)
    {
      const a = mouthAngle(net, st), bx = Math.cos(a), by = Math.sin(a), [hx, hy] = V.hub;
      for (let r = -SIZE.HUB_R + 1; r <= SIZE.HUB_R - 1; r += 0.5) put(Math.round(hx + bx * r), Math.round(hy + by * r), INK);
      // круг стоит — первые AIM точек трубы, куда он смотрит, прочерчены вдвое жирнее: устья рядом отличались одной точкой, а ошибка стоит полминуты
      if (st.at === 'hub' && !st.turnTo) { const T = V.threads[net.mouths[st.mouth]]; if (T) for (let i = 0; i < T.s.length; i++) { const r = T.s[i] * k; if (r < SIZE.HUB_R + 2) continue; if (r > SIZE.HUB_R + SIZE.AIM) break; const x = T.px[i * 2], y = T.px[i * 2 + 1], sx = Math.abs(bx) > Math.abs(by) ? 0 : 1; put(x, y, INK); put(x + sx, y + 1 - sx, INK); if (r > SIZE.HUB_R + SIZE.AIM - 6) put(x - sx, y - 1 + sx, INK); } }
    }
    // перья стрелок (2–6 точек): переведённое — щёлка переходит на главную (у перекрёстка — на прямую), ветка смыкается; пока перо
    // идёт — щёлки на обеих. Щёлка пасхальной стрелки в нормальном положении — тоже в кадре (её ветка — карандашом)
    const legOf = (nid, pi) => (V.legs[nid] ? V.legs[nid].legs[pi] : null);
    const paint = (L2, fn) => { if (L2) for (let i = 0; i < L2.length; i += 2) fn(L2[i], L2[i + 1]); };
    for (const nid of Object.keys(V.legs)) {
      const Nd = net.nodes[nid];
      if (Nd.egg && !found.has(Nd.egg)) continue;
      if (Nd.kind === 'switch') {
        const A = Nd.appr[Nd.toe], b = st.blades && st.blades[A.key], pos = b ? b.at : A.normal, moving = b && b.at !== b.to;
        const sel = moving ? -1 : A.opts[Math.round(pos)];
        if (Nd.egg && sel === Nd.main) paint(legOf(nid, Nd.branch), ground);                   // ветка карандашом — щёлка у её начала
        if (sel === Nd.branch || moving) { if (!Nd.egg && !moving) paint(legOf(nid, Nd.branch), (x, y) => put(x, y, INK)); paint(legOf(nid, Nd.main), ground); }
        if (moving) paint(legOf(nid, Nd.branch), ground);
      } else if (Nd.kind === 'cross') {
        // перо переведено — сплошной путь один: от острия на выбранную ногу — карандашом поверх бледного (и поверх «· · ·»), на прочих
        // ногах щёлка; ноги широкие (GAP…GAP+XGAP): налево и направо на 1:1 — разные рисунки (правка по проверке глазами: щёлка в две
        // точки тонула, а на телефоне ложилась в пропуск «· · ·»). Перо идёт — щёлки на всех ногах; в нормальном положении щёлок нет
        // (прямо по обеим нитям)
        const wl = V.legs[nid].wide;
        for (let pi = 0; pi < Nd.ports.length; pi++) {
          const A = Nd.appr[pi], b = st.blades && st.blades[A.key]; if (!b || (b.at === A.normal && b.to === A.normal)) continue;
          const sel = b.at === b.to ? A.opts[b.at] : -1;
          for (const o of A.opts) if (o !== sel) paint(wl[o], ground);
          if (sel >= 0) { paint(wl[sel], inkAt); paint(wl[pi], inkAt); }
        }
      } else if (Nd.kind === 'neck') {
        // шейка петли: перо «на круг» — щёлка на стебле; на выходе — на петле у шейки. Запор взят — как запер (cart.js neckStep: покой,
        // добранный за запором, перо не двигает). На размахе вздрагивает: на SW.TWITCH с — наоборот, щёлка вдвое шире (GAP…GAP+3) и перо
        // чертой карандашом поперёк входа в петлю (так вздрагивание видно на 1:1)
        const nk = st.neck || { at: 0, lock: null, twitch: -9 }, twitch = st.t - nk.twitch >= 0 && st.t - nk.twitch < SW.TWITCH;
        const held = nk.lock !== null && nk.lock !== undefined ? nk.lock : nk.at >= 1, exit = held !== twitch, LG = V.legs[nid];
        const lg = twitch ? (pi => LG.wide[pi]) : (pi => legOf(nid, pi));
        if (exit) { paint(lg(Nd.l1), ground); paint(lg(Nd.l2), ground); } else paint(lg(Nd.stem), ground);
        if (twitch) paint(LG.blade, inkAt);
      }
    }
    // D · кот у уголька: силуэт 4×2 ночи, глаз — точка кости (не СВЕЧА); по нити от края круга света к угольку, садится перед ним
    // мордой к нему, раз моргает; тронулся — отскок прочь. За кругом света не рисуется — как настоящего, его там не видно
    M.catPx = null;
    if (eg && eg.cat) {
      const LNc = L.lane !== undefined ? L.lane : SIZE.LANE, Rpx = lightR(o.t || 0) * k, pose = catPose(eg.cat, cq, [ux, uy], CL + 1 + CAT.SEAT, Math.max(LNc, CS[1] + CS[2]) + CAT.ASIDE, ember, Rpx);
      if (pose) {
        const X = Math.round(pose.x), Y = Math.round(pose.y), hor = Math.abs(pose.fx) >= Math.abs(pose.fy), hd = Math.sign(hor ? pose.fx : pose.fy) || 1, sd = eg.cat.side;
        // клетка силуэта — Z×Z точек (на телефоне 2×2: глаз в точку кадра там 0,67 точки экрана — моргания не видно)
        const cell = ([a, b]) => (hor ? [X + a * hd, Y + b * sd] : [X + b * sd, Y + a * hd]);
        const cellsZ = ([a, b]) => { const o = []; for (let i = 0; i < Z; i++) for (let j = 0; j < Z; j++) o.push(cell([a * Z + i, b * Z + j])); return o; };
        const seen = { body: [], eye: null }, vis = (x, y) => inF(x, y) && Math.hypot(x - ember[0], y - ember[1]) <= Rpx - 1 && mark[y * w + x] === MARK.FACE;
        const CT = SK === 'sheet' ? EGG_LOOK.CAT_SHEET : EGG_LOOK.CAT, eyes = cellsZ(CT.eye), [ex, ey] = eyes[0], body = CT.body.flatMap(cellsZ);
        const isEye = (x, y) => eyes.some(q => q[0] === x && q[1] === y);
        // на ночи (растр этапа 0, атлас, гравюра) чёрного кота видно только против света: вокруг силуэта — край, со стороны уголька —
        // сплошь костью (огонь освещает морду и бок), прочий — светлым растром; у самого глаза — ночь: глаз отделён. На листе силуэт
        // крупнее, карандашом, глаз — точка листа внутри силуэта; края не надо
        if (SK !== 'sheet') {
          const cx = body.reduce((a, q) => a + q[0], 0) / body.length, cy = body.reduce((a, q) => a + q[1], 0) / body.length;
          let dx = ember[0] - cx, dy = ember[1] - cy; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const inBody = (x, y) => body.some(q => q[0] === x && q[1] === y), rim = new Map();
          for (const [bx, by] of body) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
            const x = bx + ox, y = by + oy; if (inBody(x, y) || eyes.some(q => Math.abs(x - q[0]) + Math.abs(y - q[1]) <= 1) || (x === ember[0] && y === ember[1]) || !vis(x, y)) continue;
            rim.set(y * w + x, (x - cx) * dx + (y - cy) * dy > 0.25 ? EGG_LOOK.CAT.rim[0] : EGG_LOOK.CAT.rim[1]);
          }
          for (const [q, t] of rim) { const x = q % w, y = (q - x) / w; if (t >= 1) put(x, y, CODE.BONE); else put(x, y, CODE.RASTER, Math.round(t * 255)); }
          seen.rim = [...rim.keys()].map(q => [q % w, Math.floor(q / w)]);
        }
        for (const [x, y] of body) { if (!vis(x, y) || isEye(x, y)) continue; put(x, y, CODE.NIGHT); seen.body.push([x, y]); }
        if (vis(ex, ey)) { const open = catEye(eg.cat); for (const [x, y] of eyes) if (vis(x, y)) put(x, y, open ? CODE.BONE : CODE.NIGHT); seen.eye = [ex, ey, open]; }
        M.catPx = seen;
      }
    }
    // слой для следующих рук: ctx — буфер кадра и всё, чем на нём рисуют
    if (M.layers.length) {
      const ctx = { out, w, h, V, k, st, o, net, SK, INK, GROUND, G_TONE, CODE, mark, put, ground, inF, cart: cq, ember, toPx: M.toPx, threadPx: (e, s) => threadPx(V, e, s) };
      for (const f of M.layers) f(ctx);
    }
    // мёртвые диоды по своду ловят отблеск уголька — только в виде перегона (диоды через 100 ед. — 4,8 точки); гаснут за GLOW: позади
    // вагонетки бежит строчка искр, чем быстрее ход — тем она длиннее (спидометр без шкалы). Искра — точки кости 2×2 сразу за краем
    // русла, одной стороной, в своей точке ночи
    if (V.key !== 'disc' && st.at === 'tube') {
      const sp = [];
      for (const g of st.glints) {
        const age = st.t - g.t; if (age < 0 || age >= CART.GLOW || !V.threads[g.e]) continue;
        if (h2(g.s, Math.floor(st.t * 14)) > 1.25 * (1 - age / CART.GLOW)) continue;       // искра мигает и гаснет
        const q = threadPx(V, g.e, g.s), t = edgeAt(net.edges[g.e], g.s), tnx = -t.uy, tny = t.ux;
        for (const [a, b] of SPARK) sp.push([Math.round(q[0] + tnx * (SIZE.SPARK_OFF + b) + t.ux * a), Math.round(q[1] + tny * (SIZE.SPARK_OFF + b) + t.uy * a)]);
      }
      for (const [x, y] of sp) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (!inF(X, Y)) continue;
        const i = (Y * w + X) * 4; if (out[i + 1] === CODE.RASTER && mark[i >> 2] === MARK.FACE) { out[i] = G_TONE; out[i + 1] = GROUND; }
      }
      for (const [x, y] of sp) put(x, y, INK);
    }
    // вагонетка: брус вдоль нити, без марки и надписи; фигурка над левым бортом качает рычаг в такт размаха; вокруг — кайма (по
    // лицу, нити и срезу). Узелок станции и рисунок места лежат поверх вагонетки; круг узла кайма не стирает
    {
      const sh = cartShape(st.ph, CS[0], CS[1]), cells = new Map(), PK = CS[2];
      const add = (a, b, c) => { for (const da of [-0.25, 0, 0.25]) for (const db of [-0.25, 0, 0.25]) { const [x, y] = at(a + da, b + db); if (!inF(x, y)) continue; cells.set(y * w + x, c); } };
      for (const [a, b] of sh.bar) add(a, b, INK);
      for (const [a, b] of sh.fig) add(a, b, INK);
      const pocket = new Set();
      for (const c of cells.keys()) { const x = c % w, y = (c - x) / w; for (let dy = -PK; dy <= PK; dy++) for (let dx = -PK; dx <= PK; dx++) { const X = x + dx, Y = y + dy; if (inF(X, Y) && !cells.has(Y * w + X)) pocket.add(Y * w + X); } }
      for (const c of pocket) { const m = mark[c]; if (m === MARK.FACE || m === MARK.CUT) { const i = c * 4; out[i] = G_TONE; out[i + 1] = GROUND; out[i + 3] = 255; } }
      for (const [c, code] of cells) { const m = mark[c]; if (m === MARK.KNOT || m === MARK.DRAW) continue; const i = c * 4; out[i] = code === CODE.NIGHT ? 0 : 255; out[i + 1] = code; out[i + 3] = 255; }
      M.cartPx = { cells: [...cells.keys()], pocket: [...pocket], fig: sh.fig.map(([a, b]) => at(a, b)), bar: sh.bar.map(([a, b]) => at(a, b)) };   // для проверок
    }
    // лист только что повернулся (carttrip.js revealAt): дальше reveal точек от уголька карандаша ещё нет — чистая бумага; край проступает зерном
    if (o.reveal !== undefined && o.reveal < Infinity) {
      const Rv = o.reveal, a2 = Math.max(0, Rv - 26) ** 2, b2 = Rv * Rv, [ex, ey] = ember;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const d2 = (x - ex) * (x - ex) + (y - ey) * (y - ey); if (d2 <= a2 || (d2 < b2 && h2(x * 3.1 + 7, y * 5.7 + 3) > (Math.sqrt(d2) - Rv + 26) / 26)) continue; out[i] = G_TONE; out[i + 1] = GROUND; out[i + 3] = 255; }
    }
    // уголёк — одна сплошная точка СВЕЧИ, единственное тепло; R — тон под ним (приводка сдвигает тёплое, на его месте — что было)
    {
      const [x, y] = ember;
      if (inF(x, y)) { const i = (y * w + x) * 4, c = out[i + 1]; out[i] = c === CODE.RASTER ? out[i] : c === CODE.NIGHT ? 0 : 255; out[i + 1] = CODE.CANDLE; out[i + 3] = 0; }
      M.ember = ember;
      // в игре уголёк — фонарём: три на три в тёмной оправе, на телефоне, где точка мельче, — пять на пять (одну точку на листе не нашёл бы и тот, кто её зажёг)
      const LR = o.lamp ? (geo.small ? 2 : 1) : 0;
      if (LR) for (let dy = -LR - 1; dy <= LR + 1; dy++) for (let dx = -LR - 1; dx <= LR + 1; dx++) {
        const X = x + dx, Y = y + dy, a = Math.max(Math.abs(dx), Math.abs(dy)); if (!inF(X, Y) || !a || Math.abs(dx) + Math.abs(dy) === 2 * LR + 2) continue; const i = (Y * w + X) * 4;
        if (a > LR) put(X, Y, CODE.NIGHT); else { out[i] = 0; out[i + 1] = CODE.CANDLE; out[i + 3] = 0; }
      }
    }
    if (V.hole) scorch(out, V.hole, V.own);
    M.cart = cq;
    M.ms.frame = now() - t0;
    return out;
  };
  return M;
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
