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
//   тупик наружу с узелком станции у упора. Пасхальные ветки (обрубок, петля) не нарисованы, пока их не нашли; найденные —
//   «карандашом» в кадре: нить в одну точку, без ночного русла, чуть дрожит;
//   вещи — вагонетка: брус вдоль нити в кайме, фигурка качает рычаг; уголёк — одна точка СВЕЧИ, единственное тепло; свет уголька —
//   круг: внутри тон на ступень выше, снаружи на ступень ниже; мёртвые диоды — искры строчкой позади вагонетки (только в виде
//   перегона); стук — кольцо поднятого тона.
// Виды (решение сборки §4.1): весь диск (94 % кадра) — на круге, на стоянке и на выезде до ближней развилки; вид перегона — радиус
// со своими отводами или дуга кольца между дальними станциями со своими отводами и пасхальными ветками: ×2 к общему, меньше — если не
// входит в 90 % кадра. Лицо мира видов ×2 — вырезка из одного общего лика ×2 на весь диск (сетка точек общая), у видов мельче — свой
// лик; считаются по кускам (prepareSome). Неподвижное собирается только при смене вида; каждый кадр — вагонетка, уголёк, свет, искры,
// волна, перья стрелок и найденные ветки. Ни слова, ни числа, ни знака навигатора; карта не поворачивается.
// Стили (?cartStyle=, решение сборки §4.2): STYLES ниже, по умолчанию — atlas. Набор красок у всех один — коды C; тепло одно — уголёк.
// Слой пасхалок для следующих рук: M.layers — функции (ctx) => {}, зовутся каждый кадр поверх света и до вагонетки (ctx — ниже, в draw).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TOWN, RINGS_D, FIRE_W, townDist, warpedDist, ringOfD, RING_EDGE } from '../src/world/disc.js';
import { CART, cartPos, mouthAngle, solidOf, edgeAt } from './cart.js';

// коды краски в канале G: только из C — растр, ночь, кость, LIT (квадратики открытых станций), свеча (уголёк). Киновари нет
export const CODE = { RASTER: 0, NIGHT: Math.round(C.NIGHT * 255), BONE: Math.round(C.BONE * 255), LIT: Math.round(C.LIT * 255), CANDLE: Math.round(C.CANDLE * 255) };
// тон лица (доля кости в растре): мгла и пепел, кольца через одно чуть гуще; свет уголька — ступень вверх внутри круга, ступень
// вниз снаружи. Городок в свету — ниже половины: на половине синий шум складывается в лабиринт
export const TONE = { FACE: [0.18, 0.26], TOWN: 0.34, EDGE: 0.52, ROAD: 0.62, FIRE: 0.8, FIRE_GAP: 0.06, UP: 0.1, DOWN: 0.06 };
// величины — в точках кадра (кроме лица): знаки карты не растут с масштабом, растёт только мир.
// CART — длина бруса вагонетки, CART_B — полуширина (брус 9×3), FIG — фигурка 2×2, FIG_SWING — её размах в каждую сторону,
// POCKET — кайма ночи вокруг вагонетки; CUT — полудлина среза поперёк трубы, CUT_A — его полуширина вдоль; DOT, DOT_STEP — точки
// «· · ·» и их шаг; ROAD_DASH — пунктир дорог; GAP — щёлка пера: точки ветки на этом удалении от стрелки (по Чебышёву) — [GAP, GAP+1];
// BUFFER — полудлина бруса упора поперёк нити
export const SIZE = { KNOT: 5, HUB_R: 6, MOUTH: 4, CUT: 8, CUT_A: 2, CART: 9, CART_B: 1, FIG: 2, FIG_SWING: 2, POCKET: 1, DRAW_DISC: 18, DRAW_TUBE: 22, DRAW_MINW: 7,
  SPARK_OFF: 3, WAVE_W: 1.5, LANE: 2, DOT: 2, DOT_STEP: 5, ROAD_DASH: 4, GAP: 2, BUFFER: 2 };
// свет уголька на карте (§5.2): круг ≈1200 ед.; тускнеет, как велит канон: «за четыре минуты круг сжимается на четверть, но не гаснет»
export const LIGHT = { R: 1200, FADE: 240, LOSS: 0.25 };
// искра мёртвого диода — точки кости [вдоль, поперёк] от своего места за краем русла: 2×2 (одна-две точки у русла на растре лица
// не читались)
export const SPARK = [[0, 0], [1, 0], [0, 1], [1, 1]];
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

// ── рисовка: стили (?cartStyle= в main.js; по умолчанию — atlas, решение сборки §4.2: ближе всех к карте KRZ, автор ещё не выбрал) ──
//   raster  — этап 0: ночь вокруг диска, лицо тоном растра, подземное костью в ночном русле;
//   atlas   — «атлас», ближе к карте KRZ: чёрный лист, одни нити — кромки колец тонкой ниткой растра, дороги — ниткой твёрже,
//             огонь — косым штрихом, городок — редкой точкой; заливок нет (свет уголька — редкой точкой); сеть костью вдвое жирнее;
//   sheet   — «оборот листа» (weave/KRZ_2026-11-21.md:282 — «оборот кадастрового листа…, карандашом только пройденные трубы
//             и комнаты, без шапки и штампа»): лист — кость, карандаш — ночь; пройденное твёрдо, непройденное бледно (растром);
//             кольца, дороги и огонь — едва, городок — косой штриховкой застройки; места — контуром; свет уголька — лист в круге
//             чище, за кругом серее, карандаш в круге твёрже;
//   engrave — «гравюра по времени»: кромок нет (слово автора: «Эпохи не выделяй границами, пусть это будет заметно другими
//             средствами»), кольцо узнаётся штрихом — линии идут вдоль времени (изолинии рельефного расстояния диска, той же
//             волной, что рвёт кромки), кольцо через одно (чётные — пустые: STEP); городок — редкой точкой; огонь — косым штрихом;
//             дороги — просекой в штрихе с ниткой посередине; свет уголька — штрих в круге сплошной, за кругом рвётся.
// ink — краска линий сети (нити, узелки, вагонетка), ground — краска русла и каймы (0 — растр тоном листа); lane — полуширина русла
// (нет — SIZE.LANE); thick — толщина нити сети (точек); pale — бледная нить непройденного тоном растра (0 — «· · ·» точками 2×2);
// halo — кайма рисунка места, точек; outline — место на листе контуром; cart — вагонетка [длина, полуширина, кайма] (нет — 9×3 в кайме
// в точку, как на этапе 0); pencil — тон карандаша найденной ветки (0 — краской сети)
export const STYLES = ['raster', 'atlas', 'sheet', 'engrave'];
export const styleOf = s => (STYLES.includes(s) ? s : 'atlas');
const NIGHT_C = Math.round(C.NIGHT * 255), BONE_C = Math.round(C.BONE * 255);
export const LOOK = {
  raster: { ink: BONE_C, ground: NIGHT_C, thick: 1, pale: 0 },
  atlas: { ink: BONE_C, ground: NIGHT_C, thick: 2, pale: 0, halo: 2, cart: [11, 2, 2], EDGE: 0.38, TOWN: 0.1, ROAD: 0.9, FIRE: 0.82, GLOW: 0.12, UP: 0.25, DOWN: 0.06 },
  sheet: { ink: NIGHT_C, ground: 0, thick: 1, pale: 0.3, lane: 1, halo: 1, outline: true, PAPER: 0.99, EDGE: 0.55, TOWN: 0.72, ROAD: 0.6, FIRE: 0.45, KNOT: 0.3, UP: 0.16, DOWN: 0.04, LIFT: [0.55, 0.45] },
  engrave: { ink: BONE_C, ground: NIGHT_C, thick: 2, pale: 0, halo: 2, cart: [11, 2, 2], STEP: [0, 4], WOB: 0.25, LINE: 0.94, TOWN: 0.1, FIRE: 0.9, GLOW: 0.08, UP: 0.1, DOWN: 0.1, ROAD_W: 1.5, ROAD: 0.85 },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fr = x => x - Math.floor(x);
const h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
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
// sprites ({ id станции: { w, h, data RGBA } }), style (STYLES; нет — atlas), share (false — без общего лика ×2: для проверки
// вырезки) }; w×h — кадр. Найденные пасхальные ветки — st.found (cart.js), рисуются в кадре
export function makeCartMap(geo, w, h) {
  const N = w * h, buf = new Uint8Array(N * 4);
  // русло и кайма: у ночных — ночь, у листа — сам лист (растр тоном бумаги: за кругом света он сереет вместе с листом, белой
  // каймы вокруг карандаша нет)
  const SK = styleOf(geo.style), L = LOOK[SK], INK = L.ink, GROUND = L.ground, G_TONE = GROUND === CODE.NIGHT ? 0 : GROUND === CODE.RASTER ? Math.round(L.PAPER * 255) : 255;
  const M = { w, h, buf, view: null, V: null, views: new Map(), ms: { layout: 0, frame: 0, face: 0 }, style: SK, layers: [] };
  const net = geo.net, open = geo.open || new Set(), solid = solidOf(net, open);
  const dots = {};                                                   // рисунки мест в двух величинах — по запросу
  // на листе рисунок — карандашом как есть (тон по яркости, без подъёма: подъём нужен, чтобы постройка не тонула в ночи)
  const dotsOf = (id, hp) => { const k = id + ':' + hp; if (!(k in dots)) { const sp = geo.sprites && geo.sprites[id]; dots[k] = sp ? spriteDots(sp, drawH(sp, hp), L.LIFT || SPRITE.LIFT) : null; } return dots[k]; };
  const kDisc = 0.94 * Math.min(w / DISC.w, h / DISC.h), K2 = 2 * kDisc;
  M.kDisc = kDisc;
  const EIDS = Object.keys(net.edges), EIX = Object.fromEntries(EIDS.map((id, i) => [id, i]));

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
        const t = edgeAt(E, S.s), c = drawSpots(S, [S.x * k, S.y * k], d, { ux: t.ux, uy: t.uy })[0], HB = L.halo || 1;   // рисунок — на первом месте
        add(c.x, c.y, d.w / 2 + HB + 1, d.h / 2 + HB + 1);
      }
    }
    if (run.kind === 'radius') { const R = SIZE.HUB_R + SIZE.MOUTH + 2; add(net.hub.x * k, net.hub.y * k, R, R); }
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
  const jobOf = key => { let J = faces.get(key); if (!J) { const V = frameOf(key); J = { key, V, B: lickOf(V), ring: null, d: null, tone: null, code: null, fy: 0, F: null, ms: 0 }; faces.set(key, J); } return J; };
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
    while (J.fy < h) { row(J, J.fy++); if (now() - t0 > budget) { J.ms += now() - t0; return J.fy >= h && finish(J); } }
    finish(J); J.ms += now() - t0; M.ms.face = J.ms;
    return true;
  }
  function finish(J) {
    if (J.F) return true;
    (SK === 'atlas' ? roadsAtlas : SK === 'sheet' ? roadsSheet : SK === 'engrave' ? roadsEngrave : roadsRaster)(J);
    J.F = { ring: J.ring, tone: J.tone, code: J.code };
    return true;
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
  // оборот листа: весь кадр — лист (растр почти кость: волокно бумаги), карандаш — ночь; кольца, городок, дороги и огонь — едва
  function rowSheet(J, y) {
    const ring = J.ring, tone = J.tone, gx = gxOf(J), gy = gyOf(J), P = T8(L.PAPER);
    for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      tone[i] = P;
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
  M.prepareSome = (key, budget = 4) => faceStep(jobOf(key), budget);   // кусок счёта; true — лицо готово
  M.faceReady = key => { const J = faces.get(key); return !!(J && J.F); };
  M.frameOf = frameOf;
  M.lickInfo = () => [...licks.entries()].map(([k, B]) => ({ key: k, k: B.k, W: B.W, H: B.H, done: B.y >= B.H }));

  // ── где лежит рисунок места: кандидаты вокруг узелка, по порядку предпочтения; берётся первый, что не задевает нитей и узелков
  // (меньше всех задевает — если все задевают). У проходной — сбоку, на той стороне, где место стоит наверху; у станции на конце
  // ребра — сбоку и вглубь (не дальше узелка по ребру: там огонь и край диска) ──
  function drawSpots(S, q, d, u) {
    const nx = -u.uy, ny = u.ux, en = Math.abs(nx) * d.w / 2 + Math.abs(ny) * d.h / 2 + (S.cut ? SIZE.CUT : SIZE.KNOT >> 1) + 2, out = [];
    if (S.end) {
      // ось ребра u — к упору; рисунок — сбоку и назад, дальним краем вровень с узелком; ещё назад — за кольцом и стрелкой
      const eu = Math.max(0, Math.abs(u.ux) * d.w / 2 + Math.abs(u.uy) * d.h / 2 - (SIZE.KNOT >> 1)), pref = Math.abs(ny) >= 0.3 ? (ny < 0 ? 1 : -1) : (nx > 0 ? 1 : -1);
      for (const back of [eu, eu + 8, eu + 16, eu + 26]) for (const side of [pref, -pref]) out.push({ x: q[0] + side * nx * en - u.ux * back, y: q[1] + side * ny * en - u.uy * back });
      return out;
    }
    const side = (S.place.x - S.x) * nx + (S.place.y - S.y) * ny >= 0 ? 1 : -1;
    for (const extra of [0, 4, 9]) for (const sd of [side, -side]) for (const al of [0, 6, -6]) out.push({ x: q[0] + sd * nx * (en + extra) + u.ux * al, y: q[1] + sd * ny * (en + extra) + u.uy * al });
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
  function build(key) {
    const t0 = now(), fc = faceOf(key), V = { ...fc.V, key }, F = fc.F, base = new Uint8Array(N * 4), mark = new Uint8Array(N), chan = new Uint8Array(N), own = new Int16Array(N);
    for (let i = 0; i < N; i++) own[i] = -1;                            // чья нить в точке (номер ребра; −1 — ничья)
    for (let i = 0; i < N; i++) { base[i * 4] = F.code[i] === CODE.NIGHT ? 0 : F.tone[i]; base[i * 4 + 1] = F.code[i]; base[i * 4 + 3] = 255; }
    const P = (x, y) => [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)];
    const inF = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255, m = MARK.FACE) => { if (!inF(x, y)) return; const i = (y * w + x) * 4; base[i] = tone; base[i + 1] = code; base[i + 3] = 255; mark[i >> 2] = m; };
    // подземное лежит в ночном русле: растр лица вокруг нити, узелка и круга вынут на точку — кость читается и на «пепле»
    // (на листе русло — чистый лист: карандаш лица вокруг нити стёрт)
    const clear = (x, y, m) => { if (!inF(x, y)) return; const i = (y * w + x) * 4; chan[i >> 2] = 1; if (base[i + 1] === CODE.RASTER) { base[i] = G_TONE; base[i + 1] = GROUND; } if (m !== undefined && mark[i >> 2] === MARK.FACE) mark[i >> 2] = m; };
    V.hub = P(net.hub.x, net.hub.y);
    const gap = hubGap();
    V.hubKnot = [Math.round(V.hub[0] + gap.cx * HUB_KNOT), Math.round(V.hub[1] + gap.cy * HUB_KNOT)];
    // нити рёбер: протяжка гуляет на точку вбок (шум вдоль нити); у узлов, стрелок и концов — ровно (нити сходятся в точке)
    V.threads = {};
    for (const eid of EIDS) {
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
      V.threads[eid] = { px: Int16Array.from(pts), s: Float32Array.from(ss) };
    }
    const drawn = EIDS.filter(id => net.edges[id].kind !== 'egg');            // пасхальные ветки — в кадре и только найденные
    // рисунки открытых станций — до нитей: нить всегда поверх. Место выбирается по нитям и узелкам, чтобы их не закрыть
    const occ = new Uint8Array(N), occAt = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (inF(X, Y)) occ[Y * w + X] = 1; } };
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
      let best = null;
      for (const c of drawSpots(S, q, d, u)) { const sc = overlap(d, c.x, c.y); if (!best || sc < best.sc) best = { ...c, sc }; if (sc === 0) break; }
      stamp(d, best.x, best.y, S.id);
    }
    const LN = L.lane !== undefined ? L.lane : SIZE.LANE;
    const lane = T => { for (let i = 0; i < T.s.length; i++) for (let dy = -LN; dy <= LN; dy++) for (let dx = -LN; dx <= LN; dx++) if (dx * dx + dy * dy <= LN * LN + 1) clear(T.px[i * 2] + dx, T.px[i * 2 + 1] + dy); };
    for (const eid of drawn) lane(V.threads[eid]);
    // нить: сплошь — краской сети (у жирной — вторая точка поперёк хода); непройденное — «· · ·» 2×2 или бледной нитью растра
    const ink = (x, y, e) => { put(x, y, INK); if (inF(x, y)) own[y * w + x] = e; };
    const thick = (T, i, x, y, e) => {
      if (L.thick < 2) return;
      const j = Math.min(i + 1, T.s.length - 1), k0 = Math.max(0, j - 2), dx = T.px[j * 2] - T.px[k0 * 2], dy = T.px[j * 2 + 1] - T.px[k0 * 2 + 1];
      if (Math.abs(dx) >= Math.abs(dy)) ink(x, y + 1, e); else ink(x + 1, y, e);
    };
    const paleOn = L.pale ? Math.round(L.pale * 255) : 0;
    for (const eid of drawn) {
      const T = V.threads[eid], E = net.edges[eid], sol = solid[eid], e = EIX[eid];
      let nDot = 0;
      for (let i = 0; i < T.s.length; i++) {
        if (E.kind === 'tube' && T.s[i] * V.k < SIZE.HUB_R + 1) continue;      // в круге нити нет
        const x = T.px[i * 2], y = T.px[i * 2 + 1];
        if (sol && T.s[i] >= sol[0] - 1e-6 && T.s[i] <= sol[1] + 1e-6) { ink(x, y, e); thick(T, i, x, y, e); continue; }
        if (paleOn) { put(x, y, CODE.RASTER, paleOn); if (inF(x, y)) own[y * w + x] = e; continue; }
        if (nDot++ % SIZE.DOT_STEP === 0) for (let dy = 0; dy < SIZE.DOT; dy++) for (let dx = 0; dx < SIZE.DOT; dx++) ink(x + dx, y + dy, e);
      }
    }
    // перья: у каждого устья узла — точки его нити в GAP…GAP+1 от узла (по Чебышёву), со стороны устья. Неподвижное: стрелка в
    // нормальном положении — щёлка (русло) на ветке; у перекрёстка в нормальном — щёлок нет (прямо по обеим нитям)
    V.legs = {};
    for (const Nd of Object.values(net.nodes)) {
      if (Nd.kind !== 'switch' && Nd.kind !== 'cross' && Nd.kind !== 'neck') continue;
      const j = P(Nd.x, Nd.y), legs = [];
      for (const p of Nd.ports) {
        const T = V.threads[p.e], E = net.edges[p.e], q0 = edgeAt(E, p.s), ux = q0.ux * p.out, uy = q0.uy * p.out, out = [];
        for (let i = 0; i < T.s.length; i++) {
          const x = T.px[i * 2], y = T.px[i * 2 + 1], dx = x - j[0], dy = y - j[1], c = Math.max(Math.abs(dx), Math.abs(dy));
          if (c < SIZE.GAP || c > SIZE.GAP + 1 || dx * ux + dy * uy < 0.3 * c || (T.s[i] - p.s) * p.out < 0) continue;
          out.push(x, y);
          if (L.thick >= 2) { if (Math.abs(ux) >= Math.abs(uy)) out.push(x, y + 1); else out.push(x + 1, y); }
        }
        legs.push(out);
      }
      V.legs[Nd.id] = { x: j[0], y: j[1], legs };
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
    // LIT (на листе закрытый — бледная кайма растром по чистому листу: непройденное бледно)
    V.knots = [];
    const knot = (id, q, isOpen, seed) => {
      const R = SIZE.KNOT >> 1, RK = R + 1, paleRim = !isOpen && L.pale;
      for (let y = -RK; y <= RK; y++) for (let x = -RK; x <= RK; x++) clear(q[0] + x, q[1] + y);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const rim = Math.abs(x) === R || Math.abs(y) === R, corner = Math.abs(x) === R && Math.abs(y) === R;
        if (corner && h2(q[0] + x, q[1] + y + seed) < 0.7) continue;                  // узелок неровный: углы то есть, то нет
        if (rim) put(q[0] + x, q[1] + y, paleRim ? CODE.RASTER : INK, paleRim ? Math.round(L.KNOT * 255) : undefined, MARK.KNOT);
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
          const on = S.cut === 'limestone' ? mod(x, 3) < 2 && mod(y, 3) < 2 : S.cut === 'brick' ? mod(x, 4) !== 3 && mod(y, 4) !== 3 && (mod(x, 4) === 0 || mod(y, 4) === 0 || mod(x, 4) === 2 || mod(y, 4) === 2) : mod(Math.round(a + b), 4) < 2;
          if (on) put(x, y, INK, undefined, MARK.CUT);
        }
      }
      knot(S.id, q, open.has(S.id), S.s);
      const R = SIZE.KNOT >> 1;
      if (h2(q[0], S.s) < 0.5) put(q[0] + (h2(S.s, 1) < 0.5 ? R + 1 : -R - 1), q[1] + (h2(S.s, 2) < 0.5 ? 1 : -1), INK, undefined, MARK.KNOT);   // хвостик нити у узла
    }
    // свет уголька: два буфера — лицо ступенью ниже (за кругом) и ступенью выше (в круге); краски, кроме растра, те же
    V.lo = new Uint8Array(base); V.hi = new Uint8Array(base); V.mark = mark; V.ring = F.ring; V.own = own;
    if (SK === 'raster') {
      const up = Math.round(TONE.UP * 255), dn = Math.round(TONE.DOWN * 255);
      for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { V.lo[i * 4] = Math.max(0, base[i * 4] - dn); V.hi[i * 4] = Math.min(255, base[i * 4] + up); }
    } else if (SK === 'sheet') {
      // лист: в круге — чистый, карандаш твёрже; за кругом лист серее (волокно гуще), карандаш как есть
      const P0 = Math.round((L.PAPER - 0.01) * 255), up = Math.round(L.UP * 255), dn = Math.round(L.DOWN * 255);
      for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { const t = base[i * 4]; if (t >= P0) { V.lo[i * 4] = Math.max(0, t - dn); V.hi[i * 4] = 255; } else V.hi[i * 4] = Math.max(0, t - up); }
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
    M.ms.layout = now() - t0;
    return V;
  }
  // точка нити ребра при s (ед. от начала ребра) — та же, что на рисунке: вагонетка лежит на нити
  function threadPx(V, key, s) {
    const T = V.threads[key], S = T.s; let lo = 0, hi = S.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; }
    if (lo > 0 && Math.abs(S[lo - 1] - s) < Math.abs(S[lo] - s)) lo--;
    return [T.px[lo * 2], T.px[lo * 2 + 1]];
  }
  M.threadPx = (key, s) => threadPx(M.V, key, s);

  // перестановка: вид сменился — неподвижное из памяти вида (или собрать)
  // в памяти — весь диск и вид, что сейчас (свет — два буфера кадра на вид); лицо прочих видов остаётся, их буферы — нет
  M.layout = key => {
    if (M.view === key && M.V) return M.V;
    let V = M.views.get(key);
    if (!V) { V = build(key); M.views.set(key, V); }
    for (const k of [...M.views.keys()]) if (k !== key && k !== 'disc') M.views.delete(k);
    M.view = key; M.V = V;
    return V;
  };
  M.toPx = (x, y) => { const V = M.V; return [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)]; };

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
    const ember = at(CL + 1, 0);
    // свет: ряд за рядом — за кругом буфер ниже ступенью, в круге — выше
    const R = lightR(o.t || 0) * k, R2 = R * R;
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
    const ground = (x, y) => put(x, y, GROUND, G_TONE);
    // найденные пасхальные ветки — карандашом: нить в одну точку краской сети (у листа — ночью), без русла; чуть дрожит — точка нити
    // через раз сдвигается поперёк на точку, узор дрожи меняется дважды в секунду
    const found = st.found || new Set(), tq = Math.floor((o.now || 0) * 2);
    for (const id of found) {
      const eg = net.eggs[id]; if (!eg) continue;
      for (const eid of id === 'loop' ? [eg.stem, eg.edge] : [eg.edge]) {
        const T = V.threads[eid], E = net.edges[eid];
        for (let i = 0; i < T.s.length; i++) {
          const x = T.px[i * 2], y = T.px[i * 2 + 1], q = edgeAt(E, T.s[i]), j = h2(i * 0.37 + tq, T.s[i] * 0.01) < 0.12 ? (h2(i, tq) < 0.5 ? 1 : -1) : 0;
          put(Math.round(x - q.uy * j), Math.round(y + q.ux * j), INK);
        }
        if (E.kind === 'egg' && !E.closed && eid === eg.edge) {             // брус в конце обрубка — поперёк, глухой упор
          const [x, y] = threadPx(V, eid, E.L), q = edgeAt(E, E.L);
          for (let b = -SIZE.BUFFER; b <= SIZE.BUFFER; b++) put(Math.round(x - q.uy * b), Math.round(y + q.ux * b), INK);
        }
      }
    }
    // стук: кольцо поднятого тона от вагонетки; последний стук, частые мутят эхо (сила делится, как у волны изнанки)
    const kn = o.knocks || [], tn = o.now || 0;
    if (kn.length) {
      const t1 = kn[kn.length - 1], s = tn - t1;
      if (s >= 0 && s <= WAVE.LIFE) {
        const recent = kn.filter(q => t1 - q < 3 && q <= t1).length, a = (1 - s / WAVE.LIFE) / recent, r = s / WAVE.LIFE * WAVE.R * k, up = Math.round(WAVE.UP * a * 255);
        const y0 = Math.max(0, Math.floor(cq[1] - r - 2)), y1 = Math.min(h - 1, Math.ceil(cq[1] + r + 2));
        for (let y = y0; y <= y1; y++) for (let x = Math.max(0, Math.floor(cq[0] - r - 2)); x <= Math.min(w - 1, Math.ceil(cq[0] + r + 2)); x++) {
          const d = Math.hypot(x - cq[0], y - cq[1]);
          if (Math.abs(d - r) > SIZE.WAVE_W) continue;
          const i = (y * w + x) * 4, c = out[i + 1];
          if (SK === 'sheet') { if (c === CODE.RASTER) out[i] = Math.max(0, out[i] - up); continue; }   // на листе волна — карандашом
          if (c === CODE.RASTER) out[i] = Math.min(255, out[i] + up);
          else if (SK !== 'raster' && c === CODE.NIGHT && mark[i >> 2] === MARK.FACE && V.ring[i >> 2] <= 10) { out[i] = up; out[i + 1] = CODE.RASTER; }   // по пустому — редкой точкой
        }
      }
    }
    // брус круга в узле — по выбранному устью (на повороте — между устьями)
    {
      const a = mouthAngle(net, st), bx = Math.cos(a), by = Math.sin(a), [hx, hy] = V.hub;
      for (let r = -SIZE.HUB_R + 1; r <= SIZE.HUB_R - 1; r += 0.5) put(Math.round(hx + bx * r), Math.round(hy + by * r), INK);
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
        for (let pi = 0; pi < Nd.ports.length; pi++) {
          const A = Nd.appr[pi], b = st.blades && st.blades[A.key]; if (!b || (b.at === A.normal && b.to === A.normal)) continue;
          paint(legOf(nid, A.opts[A.normal]), ground);                                            // прямо — щёлка
          if (b.at !== b.to) paint(legOf(nid, A.opts[b.to]), ground);
        }
      } else if (Nd.kind === 'neck') {
        // шейка петли: перо «на круг» — щёлка на стебле; на выходе — на петле у шейки; на размахе вздрагивает (на миг — наоборот)
        const nk = st.neck || { at: 0, twitch: -9 }, twitch = st.t - nk.twitch >= 0 && st.t - nk.twitch < 0.18, exit = (nk.at >= 1) !== twitch;
        if (exit) { paint(legOf(nid, Nd.l1), ground); paint(legOf(nid, Nd.l2), ground); } else paint(legOf(nid, Nd.stem), ground);
      }
    }
    // слой пасхалок (следующие руки): ctx — буфер кадра и всё, чем на нём рисуют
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
      M.cartCells = cells.size;
      M.cartPx = { cells: [...cells.keys()], pocket: [...pocket], fig: sh.fig.map(([a, b]) => at(a, b)), bar: sh.bar.map(([a, b]) => at(a, b)) };   // для проверок
    }
    // уголёк — одна сплошная точка СВЕЧИ, единственное тепло; R — тон под ним (приводка сдвигает тёплое, на его месте — что было)
    {
      const [x, y] = ember;
      if (inF(x, y)) { const i = (y * w + x) * 4, c = out[i + 1]; out[i] = c === CODE.RASTER ? out[i] : c === CODE.NIGHT ? 0 : 255; out[i + 1] = CODE.CANDLE; out[i + 3] = 0; }
      M.ember = ember;
    }
    M.cart = cq;
    M.ms.frame = now() - t0;
    return out;
  };
  return M;
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
