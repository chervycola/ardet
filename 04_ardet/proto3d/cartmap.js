// ═══════════════════════════════════════
// КАРТА ВАГОНЕТКИ — рисунок в буфер кодов (план weave/UNDERGROUND_CART_2026-12-19.md §5.2, §7; этап 0). Чистый модуль: без DOM
// и GL. Буфер — кадр целиком, w×h точек, RGBA: R — тон, G — код краски C (mesh.js) ×255, B = 0, A = 255 (у тепла — 0: тепло без
// контура, как в SOLID_FS и MODEL_FS). Дальше его кладёт в буфер сцены R.cartMap (render.js), и печатает тот же оттиск, что
// сцену: растр по экрану, носитель, пластина. Пишется только целыми точками: путей, текста, градиентов, сглаживания нет —
// сглаженный край дал бы чужую краску. Чистого вектора нет: нити гуляют, узелки неровные (канон: «чистый вектор» запрещён).
//   лицо мира — тоном: рваные кромки девяти колец, городок пятном, пять дорог пунктиром по их настоящему ходу, огонь штриховкой;
//   подземное — костью: трубы протяжками (сплошь — до дальней открытой станции, дальше «· · ·» — точками 2×2), станции узелками
//   (закрытая — ночь в костяной кайме, открытая — квадратик LIT и рисунок места), узел — розетка из пяти устьев и круг с брусом,
//   его узелок — у круга, со стороны рисунка «Вавилона»; срезы — поперечной полосой узором материала (известняк — точкой,
//   бетон — косой штриховкой), крупным, чтобы не слиться с растром;
//   вещи — вагонетка: брус кости 9×3 вдоль трубы в кайме ночи (на растре лица и на нити не тонет), фигурка 2×2 над бортом качает
//   рычаг в такт; узелок станции лежит поверх вагонетки — открыта ли станция, видно и на стоянке; уголёк — одна точка СВЕЧИ,
//   единственное тепло; свет уголька — круг: тон лица внутри на ступень выше, снаружи на ступень ниже; мёртвые диоды — искры
//   кости 2×2 в своей ночи за краем русла, строчкой позади вагонетки (только на виде трубы); стук — кольцо поднятого тона.
// Два вида: весь диск (94 % кадра) — на круге и на станции; вид трубы (×2, меньше, если труба с рисунком не входит в 90 % кадра) —
// в пути. Смена — перестановкой; неподвижное перерисовывается только при перестановке, каждый кадр — вагонетка, уголёк, свет,
// искры, волна. Ни слова, ни числа, ни знака навигатора; карта не поворачивается: север сверху, восток справа.
// Проба рисовки (слово автора 21.12: «возможно, можно попробовать изменить рисовку»): geo.style — STYLES ниже, по умолчанию
// raster (этап 0, точка в точку прежний). Набор красок у всех один — коды C; тепло одно — уголёк. geo.extra — набросок сети v2
// (cartsketch.js: неровное кольцо, отводы, стрелки) — рисуется тем же языком, что трубы; по нему не ездят.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TOWN, RINGS_D, FIRE_W, townDist, warpedDist, ringOfD, RING_EDGE } from '../src/world/disc.js';
import { CART, cartPos, mouthAngle, solidTo } from './cart.js';

// коды краски в канале G: только из C — растр, ночь, кость, LIT (квадратики открытых станций), свеча (уголёк). Киновари нет
export const CODE = { RASTER: 0, NIGHT: Math.round(C.NIGHT * 255), BONE: Math.round(C.BONE * 255), LIT: Math.round(C.LIT * 255), CANDLE: Math.round(C.CANDLE * 255) };
// тон лица (доля кости в растре): мгла и пепел, кольца через одно чуть гуще; свет уголька — ступень вверх внутри круга, ступень
// вниз снаружи. Городок в свету — ниже половины: на половине синий шум складывается в лабиринт
export const TONE = { FACE: [0.18, 0.26], TOWN: 0.34, EDGE: 0.52, ROAD: 0.62, FIRE: 0.8, FIRE_GAP: 0.06, UP: 0.1, DOWN: 0.06 };
// величины — в точках кадра (кроме лица): знаки карты не растут с масштабом, растёт только мир.
// CART — длина бруса вагонетки, CART_B — полуширина (брус 9×3), FIG — фигурка 2×2, FIG_SWING — её размах в каждую сторону,
// POCKET — кайма ночи вокруг вагонетки;
// CUT — полудлина среза поперёк трубы, CUT_A — его полуширина вдоль; DOT, DOT_STEP — точки «· · ·» и их шаг; ROAD_DASH — пунктир дорог
export const SIZE = { KNOT: 5, HUB_R: 6, MOUTH: 4, CUT: 8, CUT_A: 2, CART: 9, CART_B: 1, FIG: 2, FIG_SWING: 2, POCKET: 1, DRAW_DISC: 18, DRAW_TUBE: 22, DRAW_MINW: 7,
  SPARK_OFF: 3, WAVE_W: 1.5, LANE: 2, DOT: 2, DOT_STEP: 5, ROAD_DASH: 4 };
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

// ── рисовка: стили пробы (?cartStyle= в main.js) ──
//   raster  — этап 0: ночь вокруг диска, лицо тоном растра, подземное костью в ночном русле (по умолчанию);
//   atlas   — «атлас», ближе к карте KRZ: чёрный лист, одни нити — кромки колец тонкой ниткой растра, дороги — ниткой твёрже,
//             огонь — косым штрихом, городок — редкой точкой; заливок нет (свет уголька — редкой точкой); сеть костью вдвое жирнее;
//   sheet   — «оборот листа» (weave/KRZ_2026-11-21.md:282 — «оборот кадастрового листа…, карандашом только пройденные трубы
//             и комнаты, без шапки и штампа»): лист — кость, карандаш — ночь; пройденное твёрдо, непройденное бледно (растром);
//             кольца, дороги и огонь — едва, городок — косой штриховкой застройки; места — контуром; свет уголька — лист в круге
//             чище, за кругом серее, карандаш в круге твёрже;
//   engrave — «гравюра по времени»: кромок нет (слово автора: «Эпохи не выделяй границами, пусть это будет заметно другими
//             средствами»), кольцо узнаётся штрихом — линии идут вдоль времени (изолинии рельефного расстояния диска, той же
//             волной, что рвёт кромки), кольцо через одно (чётные — пустые, как поздняя древесина у годичных колец: STEP);
//             городок вне времени — без штриха, редкой точкой; огонь — косым штрихом;
//             дороги — просекой в штрихе с ниткой посередине; свет уголька — штрих в круге сплошной и редкая точка по пустому,
//             за кругом штрих рвётся.
// ink — краска линий сети (нити, узелки, вагонетка), ground — краска русла и каймы (0 — растр тоном листа); lane — полуширина русла
// (нет — SIZE.LANE); thick — толщина нити сети (точек);
// pale — бледная нить непройденного тоном растра (0 — «· · ·» точками 2×2, как на этапе 0); halo — кайма рисунка места, точек;
// outline — место на листе контуром; cart — вагонетка [длина, полуширина, кайма] (нет — 9×3 в кайме в точку, как на этапе 0)
export const STYLES = ['raster', 'atlas', 'sheet', 'engrave'];
export const styleOf = s => (STYLES.includes(s) ? s : 'raster');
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
// обратно; стоит — посередине.
// Отдаёт { bar, fig } — списки [a, b]
export function cartShape(ph, len = SIZE.CART, half = SIZE.CART_B) {
  const L = len >> 1, B = half, bar = [], fig = [];
  for (let a = -L; a <= L; a++) for (let b = -B; b <= B; b++) bar.push([a, b]);
  const A = SIZE.FIG_SWING, arm = ph < 0 ? 0 : ph < CART.WORK ? A * (1 - 2 * ph / CART.WORK) : A * (-1 + 2 * (ph - CART.WORK) / (CART.T - CART.WORK));
  const f0 = Math.round(arm - 0.5);
  for (let a = f0; a < f0 + SIZE.FIG; a++) for (let b = B + 1; b <= B + SIZE.FIG; b++) fig.push([a, b]);
  return { bar, fig, arm };
}

// карта: geo — { net (cart.js makeNet), open (Set открытых станций), ring (кольцо в точке карты), roads (ломаные [{x, y}]),
// sprites ({ id станции: { w, h, data RGBA } }), style (STYLES; нет — raster), extra (набросок сети v2, cartsketch.js) }; w×h — кадр
export function makeCartMap(geo, w, h) {
  const N = w * h, buf = new Uint8Array(N * 4);
  // русло и кайма: у ночных — ночь, у листа — сам лист (растр тоном бумаги: за кругом света он сереет вместе с листом, белой
  // каймы вокруг карандаша нет)
  const SK = styleOf(geo.style), L = LOOK[SK], INK = L.ink, GROUND = L.ground, G_TONE = GROUND === CODE.NIGHT ? 0 : GROUND === CODE.RASTER ? Math.round(L.PAPER * 255) : 255;
  const M = { w, h, buf, view: null, V: null, views: new Map(), ms: { layout: 0, frame: 0, face: 0 }, style: SK };
  const net = geo.net, open = geo.open || new Set(), extra = geo.extra || null;
  const dots = {};                                                   // рисунки мест в двух величинах — по запросу
  // на листе рисунок — карандашом как есть (тон по яркости, без подъёма: подъём нужен, чтобы постройка не тонула в ночи)
  const dotsOf = (id, hp) => { const k = id + ':' + hp; if (!(k in dots)) { const sp = geo.sprites && geo.sprites[id]; dots[k] = sp ? spriteDots(sp, drawH(sp, hp), L.LIFT || SPRITE.LIFT) : null; } return dots[k]; };
  const kDisc = 0.94 * Math.min(w / DISC.w, h / DISC.h);
  M.kDisc = kDisc;

  // ── вид: мера и середина; у трубы — ×2, но не больше, чем входит труба с рисунком места в 90 % кадра ──
  function frameOf(key) {
    if (key === 'disc') return { key, k: kDisc, ox: DISC.cx, oy: DISC.cy };
    const tb = net.tubes[key];
    let k = 2 * kDisc;
    for (let it = 0; it < 80; it++) {
      const bb = bboxOf(tb, k);
      if (bb.x1 - bb.x0 <= 0.9 * w && bb.y1 - bb.y0 <= 0.9 * h) return { key, k, ox: (bb.x0 + bb.x1) / 2 / k + tb.a.x, oy: (bb.y0 + bb.y1) / 2 / k + tb.a.y, bb };
      k *= 0.985;
    }
    const bb = bboxOf(tb, k);
    return { key, k, ox: (bb.x0 + bb.x1) / 2 / k + tb.a.x, oy: (bb.y0 + bb.y1) / 2 / k + tb.a.y, bb };
  }
  // охват трубы в точках кадра от узла (мера k): узел с розеткой, конечная, рисунки открытых станций
  function bboxOf(tb, k) {
    const R = SIZE.HUB_R + SIZE.MOUTH + 2;
    let x0 = -R, x1 = R, y0 = -R, y1 = R;
    const add = (x, y, rx, ry) => { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); };
    add(tb.ux * tb.L * k, tb.uy * tb.L * k, SIZE.KNOT, SIZE.KNOT);
    for (const S of tb.stations) {
      const p = { x: tb.ux * S.s * k, y: tb.uy * S.s * k };
      add(p.x, p.y, SIZE.CUT + 1, SIZE.CUT + 1);
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, SIZE.DRAW_TUBE); if (!d) continue;
      const c = drawAt(tb, S, p, d);
      add(c.x, c.y, d.w / 2 + 1, d.h / 2 + 1);
    }
    return { x0, x1, y0, y1 };
  }
  // где лежит рисунок места (центр, точки кадра от узла). У проходной — сбоку, на той стороне, где место стоит наверху. У конечной —
  // тоже сбоку от узелка (а не дальше по трубе: там кольцо огня и край диска), внутрь диска: дальним краем вровень с узелком;
  // сторона — северная, у трубы, идущей с севера на юг, — восточная. Нить и полосу среза рисунок не закрывает
  // С наброском кольца (geo.extra) кольцо идёт через конечную поперёк трубы — рисунок конечной уходит внутрь ещё на ENDGAP точек
  const ENDGAP = extra ? 5 : 0;
  function drawAt(tb, S, p, d) {
    const nx = -tb.uy, ny = tb.ux, en = Math.abs(nx) * d.w / 2 + Math.abs(ny) * d.h / 2 + (S.cut ? SIZE.CUT : SIZE.KNOT >> 1) + 2;   // у среза — за его полосой
    if (S.end) {
      const side = Math.abs(ny) >= 0.3 ? (ny < 0 ? 1 : -1) : (nx > 0 ? 1 : -1);
      const eu = Math.max(0, Math.abs(tb.ux) * d.w / 2 + Math.abs(tb.uy) * d.h / 2 - (SIZE.KNOT >> 1)) + ENDGAP;
      return { x: p.x + side * nx * en - tb.ux * eu, y: p.y + side * ny * en - tb.uy * eu };
    }
    const side = (S.place.x - S.x) * nx + (S.place.y - S.y) * ny >= 0 ? 1 : -1;
    return { x: p.x + side * nx * en, y: p.y + side * ny * en };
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

  // ── лицо мира: кольцо в каждой точке кадра (из геометрии диска) → тон и краска; одно на вид. Считается рядами: на сборке — сразу
  // целиком, после смены величины кадра — по кускам за кадр (prepareSome), чтобы в пути ничего не грузилось ──
  const far = RINGS_D + FIRE_W + 600;
  // гравюре нужно и само рельефное расстояние (штрих идёт вдоль него): ringAt = ringOfD(warpedDist) — то же кольцо, счёт один
  function faceJob(V) { return { V, y: 0, ring: new Uint8Array(N), d: SK === 'engrave' ? new Float32Array(N) : null, F: null, ms: 0 }; }
  function faceRows(J, budget) {
    const t0 = now(), V = J.V;
    while (J.y < h) {
      const y = J.y, wy = V.oy + (y + 0.5 - h / 2) / V.k;
      if (J.d) for (let x = 0; x < w; x++) { const wx = V.ox + (x + 0.5 - w / 2) / V.k, i = y * w + x; if (townDist(wx, wy) > far) { J.ring[i] = 11; continue; } const dd = warpedDist(wx, wy); J.d[i] = dd; J.ring[i] = ringOfD(dd); }
      else for (let x = 0; x < w; x++) { const wx = V.ox + (x + 0.5 - w / 2) / V.k; J.ring[y * w + x] = townDist(wx, wy) > far ? 11 : geo.ring(wx, wy); }
      J.y++;
      if (now() - t0 > budget) break;
    }
    J.ms += now() - t0;
    if (J.y < h) return false;
    J.F = SK === 'atlas' ? faceAtlas(J) : SK === 'sheet' ? faceSheet(J) : SK === 'engrave' ? faceEngrave(J) : faceFinish(J); M.ms.face = J.ms;
    return true;
  }
  // ход дорог в точках кадра: fn(x, y, run, nx, ny) — run — счёт точек вдоль дороги, (nx, ny) — поперёк отрезка
  function roadWalk(V, fn) {
    for (const pts of geo.roads || []) {
      let run = 0, lx = null, ly = null;
      for (let i = 1; i < pts.length; i++) {
        const ax = (pts[i - 1].x - V.ox) * V.k + w / 2, ay = (pts[i - 1].y - V.oy) * V.k + h / 2, bx = (pts[i].x - V.ox) * V.k + w / 2, by = (pts[i].y - V.oy) * V.k + h / 2;
        const Ls = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(Ls * 2)), nx = Ls > 0 ? -(by - ay) / Ls : 0, ny = Ls > 0 ? (bx - ax) / Ls : 0;
        for (let j = 0; j <= n; j++) {
          const x = Math.floor(ax + (bx - ax) * j / n), y = Math.floor(ay + (by - ay) * j / n);
          if (x === lx && y === ly) continue;
          lx = x; ly = y; run++;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          fn(x, y, run, nx, ny);
        }
      }
    }
  }
  // кромка кольца в точке: сосед справа или снизу — другое кольцо эпох; городок и огонь кромкой не обводятся (городок — пятном,
  // а не прямоугольником в нитку; у огня край — его штрих)
  const edgeAt = (ring, x, y, i, r) => r >= 1 && ((x + 1 < w && ring[i + 1] !== r && ring[i + 1] >= 1 && ring[i + 1] <= 9) || (y + 1 < h && ring[i + w] !== r && ring[i + w] >= 1 && ring[i + w] <= 9));
  // атлас: чёрный лист, одни нити — кромки колец тонкой ниткой растра (у городка — твёрже), дороги — ниткой твёрже, огонь — косым
  // штрихом; заливок нет
  function faceAtlas(J) {
    const ring = J.ring, tone = new Uint8Array(N), code = new Uint8Array(N), T = v => Math.round(v * 255);
    for (let i = 0; i < N; i++) code[i] = CODE.NIGHT;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      if (r >= 11) continue;
      if (r === 10) { if ((x + y) % 3 === 0) { code[i] = CODE.RASTER; tone[i] = T(L.FIRE); } continue; }
      if (r === 0) { code[i] = CODE.RASTER; tone[i] = T(L.TOWN); continue; }                  // городок — редкой точкой, пятном
      if (edgeAt(ring, x, y, i, r)) { code[i] = CODE.RASTER; tone[i] = T(L.EDGE); }
    }
    roadWalk(J.V, (x, y) => { const q = y * w + x; if (ring[q] <= 9) { code[q] = CODE.RASTER; tone[q] = T(L.ROAD); } });
    return { ring, tone, code };
  }
  // оборот листа: весь кадр — лист (растр почти кость: волокно бумаги), карандаш — ночь; кольца, городок, дороги и огонь — едва
  function faceSheet(J) {
    const ring = J.ring, tone = new Uint8Array(N), code = new Uint8Array(N), T = v => Math.round(v * 255), P = T(L.PAPER);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      tone[i] = P;
      if (r >= 11) continue;
      if (r === 10) { if (mod(x + y, 3) === 0) tone[i] = T(L.FIRE); continue; }
      if (r === 0) { if (mod(x - y, 4) === 0) tone[i] = T(L.TOWN); continue; }                  // городок — косой штриховкой застройки, без рамки
      if (edgeAt(ring, x, y, i, r)) tone[i] = T(L.EDGE);
    }
    roadWalk(J.V, (x, y, run) => { const q = y * w + x; if (ring[q] <= 9 && run % 10 < 6) tone[q] = T(L.ROAD); });
    return { ring, tone, code };
  }
  // гравюра по времени: в кольце — линии вдоль рельефного расстояния (изолинии: кромка кольца — одна из них, но линией не
  // проведена — первая линия на полшага от неё), шаг STEP у соседних колец разный; городок и за огнём — пусто; огонь — косым
  // штрихом; дороги — просекой шириной 2·ROAD_W
  function faceEngrave(J) {
    // шаг штриха растёт с видом (на виде трубы ×2 — вдвое реже): штрих — часть лица мира, а не знак карты
    const V = J.V, ring = J.ring, d = J.d, k = V.k, zs = Math.max(1, k / kDisc), tone = new Uint8Array(N), code = new Uint8Array(N), T = v => Math.round(v * 255), LN = T(L.LINE);
    for (let i = 0; i < N; i++) code[i] = CODE.NIGHT;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      if (r >= 11) continue;
      if (r === 0) { code[i] = CODE.RASTER; tone[i] = T(L.TOWN); continue; }               // городок вне времени — без штриха, редкой точкой
      if (r === 10) { if (mod(x - y, 3) === 0) { code[i] = CODE.RASTER; tone[i] = T(L.FIRE); } continue; }
      // штрих — вдоль времени: изолинии расстояния до городка с долей WOB той же волны, что рвёт кромки (полной волной линии
      // дрожат, как кромка, — рябь; без волны — ровные обручи)
      const td = townDist(V.ox + (x + 0.5 - w / 2) / k, V.oy + (y + 0.5 - h / 2) / k), qd = td + L.WOB * (d[i] - td);
      const P = L.STEP[r & 1] * zs, q = (qd - RING_EDGE[r - 1]) * k + P / 2;
      if (P > 0 && mod(q, P) < 1) { code[i] = CODE.RASTER; tone[i] = LN; }
    }
    // дороги — просекой в штрихе, по её середине — нитка (как у атласа): в пустых полосах дорога иначе пропадала
    const RW = L.ROAD_W, RT = T(L.ROAD);
    roadWalk(J.V, (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || dx * dx + dy * dy > RW * RW + 0.5) continue; const q = Y * w + X; if (ring[q] >= 1 && ring[q] <= 9) code[q] = CODE.NIGHT; } });
    roadWalk(J.V, (x, y) => { const q = y * w + x; if (ring[q] >= 1 && ring[q] <= 9) { code[q] = CODE.RASTER; tone[q] = RT; } });
    return { ring, tone, code };
  }
  function faceFinish(J) {
    const V = J.V, ring = J.ring, tone = new Uint8Array(N), code = new Uint8Array(N), T = v => Math.round(v * 255);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      if (r >= 11) { code[i] = CODE.NIGHT; continue; }
      if (r === 10) { tone[i] = T((x + y) % 4 === 0 ? TONE.FIRE : TONE.FIRE_GAP); continue; }   // огонь — штриховкой наискось
      if (r === 0) { tone[i] = T(TONE.TOWN); continue; }                                        // городок — пятном
      const e = (x + 1 < w && ring[i + 1] !== r && ring[i + 1] >= 1 && ring[i + 1] <= 9) || (y + 1 < h && ring[i + w] !== r && ring[i + w] >= 1 && ring[i + w] <= 9);
      tone[i] = T(e ? TONE.EDGE : TONE.FACE[r & 1]);                                             // кромка кольца — рваная, как у диска
    }
    // дороги — пунктиром по настоящему ходу, длинным шагом (ROAD_DASH точек есть, столько же нет): рваная кромка кольца — сплошь,
    // «· · ·» трубы — точками; три пунктира карты не путаются
    const D = SIZE.ROAD_DASH;
    for (const pts of geo.roads || []) {
      let run = 0, lx = null, ly = null;
      for (let i = 1; i < pts.length; i++) {
        const ax = (pts[i - 1].x - V.ox) * V.k + w / 2, ay = (pts[i - 1].y - V.oy) * V.k + h / 2, bx = (pts[i].x - V.ox) * V.k + w / 2, by = (pts[i].y - V.oy) * V.k + h / 2;
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L * 2));
        for (let j = 0; j <= n; j++) {
          const x = Math.floor(ax + (bx - ax) * j / n), y = Math.floor(ay + (by - ay) * j / n);
          if (x === lx && y === ly) continue;
          lx = x; ly = y; run++;
          if (x < 0 || y < 0 || x >= w || y >= h || run % (2 * D) >= D) continue;
          const q = y * w + x; if (ring[q] >= 1 && ring[q] <= 9) tone[q] = T(TONE.ROAD);
        }
      }
    }
    return { ring, tone, code };
  }

  // ── неподвижное вида: лицо, рисунки мест, нити, узелки, срезы, розетка; из него — два буфера света (ниже и выше ступенью) ──
  const faces = new Map();                                            // лицо вида — одно на вид (дорого: кольцо в каждой точке)
  const jobOf = key => { let J = faces.get(key); if (!J) { J = faceJob(frameOf(key)); faces.set(key, J); } return J; };
  const faceOf = key => { const J = jobOf(key); if (!J.F) faceRows(J, Infinity); return { V: J.V, F: J.F }; };
  M.prepare = key => { faceOf(key); };
  M.prepareSome = (key, budget = 4) => { const J = jobOf(key); return J.F ? true : faceRows(J, budget); };   // кусок счёта; true — лицо готово
  M.faceReady = key => { const J = faces.get(key); return !!(J && J.F); };
  function build(key) {
    const t0 = now(), fc = faceOf(key), V = { ...fc.V }, F = fc.F, base = new Uint8Array(N * 4), mark = new Uint8Array(N), chan = new Uint8Array(N);
    for (let i = 0; i < N; i++) { base[i * 4] = F.code[i] === CODE.NIGHT ? 0 : F.tone[i]; base[i * 4 + 1] = F.code[i]; base[i * 4 + 3] = 255; }
    const P = (x, y) => [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)];
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255, m = MARK.FACE) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; base[i] = tone; base[i + 1] = code; base[i + 3] = 255; mark[i >> 2] = m; };
    // подземное лежит в ночном русле: растр лица вокруг нити, узелка и круга вынут на точку — кость читается и на «пепле»
    // (на листе русло — чистый лист: карандаш лица вокруг нити стёрт)
    const clear = (x, y, m) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; chan[i >> 2] = 1; if (base[i + 1] === CODE.RASTER) { base[i] = G_TONE; base[i + 1] = GROUND; } if (m !== undefined && mark[i >> 2] === MARK.FACE) mark[i >> 2] = m; };
    V.hub = P(net.hub.x, net.hub.y);
    const gap = hubGap();
    V.hubKnot = [Math.round(V.hub[0] + gap.cx * HUB_KNOT), Math.round(V.hub[1] + gap.cy * HUB_KNOT)];
    // рисунки открытых станций — до нитей: нить всегда поверх. Вокруг рисунка — точка ночи: на растре лица он не тонет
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
    };
    for (const S of net.stations) {
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, hp); if (!d) continue;
      if (S.hub) { const c = hubDrawAt(d); stamp(d, V.hub[0] + c.x, V.hub[1] + c.y, S.id); continue; }
      const tb = net.tubes[S.tube], p = { x: tb.ux * S.s * V.k, y: tb.uy * S.s * V.k }, c = drawAt(tb, S, p, d);
      stamp(d, V.hub[0] + c.x, V.hub[1] + c.y, S.id);
    }
    // набросок v2: рисунок места у конца отвода — дальше по отводу, за узелком
    if (extra) for (const S of extra.stations) {
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, hp), ln = extra.lines.find(q => q.id === S.line); if (!d || !ln) continue;
      const a = ln.pts[ln.pts.length - 2], b = ln.pts[ln.pts.length - 1], ul = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / ul, uy = (b.y - a.y) / ul;
      const q = P(S.x, S.y), e = Math.abs(ux) * d.w / 2 + Math.abs(uy) * d.h / 2 + (SIZE.KNOT >> 1) + 3;
      stamp(d, q[0] + ux * e, q[1] + uy * e, S.id);
    }
    // нити труб: протяжка гуляет на точку вбок (шум вдоль нити), у концов — ровно; сплошь до дальней открытой станции, дальше «· · ·» —
    // точками 2×2 через DOT_STEP: одиночная точка кости в ночном русле на 1:1 не видна, русло читалось тёмной бороздой
    V.threads = {};
    for (const m of net.mouths) {
      const tb = net.tubes[m], pts = [], ss = [], step = 0.5 / V.k, nx = -tb.uy, ny = tb.ux, Lp = tb.L * V.k;
      let lx = null, ly = null;
      for (let s = 0; s <= tb.L + 1e-6; s += step) {
        const sp = s * V.k, taper = clamp(Math.min(sp - SIZE.HUB_R - SIZE.MOUTH, Lp - sp) / 6, 0, 1);
        const off = Math.round(1.25 * (2 * n1(sp / 9, tb.bearing) - 1) * taper);
        const wx = tb.a.x + tb.ux * s, wy = tb.a.y + tb.uy * s, q = P(wx + nx * off / V.k, wy + ny * off / V.k);
        if (q[0] === lx && q[1] === ly) continue;
        lx = q[0]; ly = q[1]; pts.push(q[0], q[1]); ss.push(s);
      }
      V.threads[m] = { px: Int16Array.from(pts), s: Float32Array.from(ss) };
    }
    // набросок v2: кольцо и отводы — нитью того же языка (протяжка гуляет, у концов ровно); сплошь, если обе станции перегона
    // (у отвода — его конечная) открыты, иначе — как непройденное
    V.extra = [];
    if (extra) for (const ln of extra.lines) {
      const pts = [], ss = [], seed = h2(ln.pts[0].x * 1e-3, ln.pts[0].y * 1e-3) * 97;
      let Lw = 0; for (let j = 1; j < ln.pts.length; j++) Lw += Math.hypot(ln.pts[j].x - ln.pts[j - 1].x, ln.pts[j].y - ln.pts[j - 1].y);
      let lx = null, ly = null, acc = 0;
      for (let j = 1; j < ln.pts.length; j++) {
        const a = ln.pts[j - 1], b = ln.pts[j], sl = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6, n = Math.max(1, Math.ceil(sl * V.k * 2)), nx = -(b.y - a.y) / sl, ny = (b.x - a.x) / sl;
        for (let i = 0; i <= n; i++) {
          const s = acc + sl * i / n, sp = s * V.k, taper = clamp(Math.min(sp, Lw * V.k - sp) / 6, 0, 1), off = Math.round(1.25 * (2 * n1(sp / 9, seed) - 1) * taper);
          const q = P(a.x + (b.x - a.x) * i / n + nx * off / V.k, a.y + (b.y - a.y) * i / n + ny * off / V.k);
          if (q[0] === lx && q[1] === ly) continue;
          lx = q[0]; ly = q[1]; pts.push(q[0], q[1]); ss.push(s);
        }
        acc += sl;
      }
      V.extra.push({ id: ln.id, kind: ln.kind, px: Int16Array.from(pts), s: Float32Array.from(ss), L: Lw, solid: ln.need.every(id => open.has(id)) });
    }
    const LN = L.lane !== undefined ? L.lane : SIZE.LANE;
    const lane = T => { for (let i = 0; i < T.s.length; i++) for (let dy = -LN; dy <= LN; dy++) for (let dx = -LN; dx <= LN; dx++) if (dx * dx + dy * dy <= LN * LN + 1) clear(T.px[i * 2] + dx, T.px[i * 2 + 1] + dy); };
    for (const m of net.mouths) lane(V.threads[m]);
    for (const T of V.extra) lane(T);
    // нить: сплошь — краской сети (у жирной — вторая точка поперёк хода); непройденное — «· · ·» 2×2 или бледной нитью растра
    const thick = (T, i, x, y) => {
      if (L.thick < 2) return;
      const j = Math.min(i + 1, T.s.length - 1), k0 = Math.max(0, j - 2), dx = T.px[j * 2] - T.px[k0 * 2], dy = T.px[j * 2 + 1] - T.px[k0 * 2 + 1];
      if (Math.abs(dx) >= Math.abs(dy)) put(x, y + 1, INK); else put(x + 1, y, INK);
    };
    const paleOn = L.pale ? Math.round(L.pale * 255) : 0;
    for (const m of net.mouths) {
      const T = V.threads[m], solid = solidTo(net, m, open);
      let nDot = 0;
      for (let i = 0; i < T.s.length; i++) {
        if (T.s[i] * V.k < SIZE.HUB_R + 1) continue;                                // в круге нити нет
        const x = T.px[i * 2], y = T.px[i * 2 + 1];
        if (T.s[i] <= solid + 1e-6) { put(x, y, INK); thick(T, i, x, y); continue; }
        if (paleOn) { put(x, y, CODE.RASTER, paleOn); continue; }
        if (nDot++ % SIZE.DOT_STEP === 0) for (let dy = 0; dy < SIZE.DOT; dy++) for (let dx = 0; dx < SIZE.DOT; dx++) put(x + dx, y + dy, INK);
      }
    }
    for (const T of V.extra) {
      let nDot = 0;
      for (let i = 0; i < T.s.length; i++) {
        const x = T.px[i * 2], y = T.px[i * 2 + 1];
        if (T.solid) { put(x, y, INK); thick(T, i, x, y); continue; }
        if (paleOn) { put(x, y, CODE.RASTER, paleOn); continue; }
        if (nDot++ % SIZE.DOT_STEP === 0) for (let dy = 0; dy < SIZE.DOT; dy++) for (let dx = 0; dx < SIZE.DOT; dx++) put(x + dx, y + dy, INK);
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
    // узелок узла — станция городка, открыта всегда: у круга, в самом широком просвете между устьями (там и рисунок «Вавилона»);
    // в середине круга его закрывали бы брус и вагонетка
    // станции: срез — поперечная полоса узором материала; узелок — неровный: закрытый — ночь в костяной кайме, открытый — квадратик LIT
    // (на листе закрытый — бледная кайма растром по чистому листу: непройденное бледно)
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
      const tb = net.tubes[S.tube], q = threadPx(V, S.tube, S.s), nx = -tb.uy, ny = tb.ux;
      if (S.cut) {
        // срез: полоса поперёк трубы (CUT_A вдоль, CUT поперёк) в своей ночи; узор крупный — одиночные точки сливались с растром лица:
        // известняк — точками 2×2 через точку (точкам стороны нет — в точках кадра), бетон — косой штриховкой в две точки (наискось
        // к самой полосе, иначе штрих лёг бы вдоль неё и стал бы ещё одной нитью)
        const cells = new Set();
        for (let a = -SIZE.CUT_A - 1; a <= SIZE.CUT_A + 1; a += 0.5) for (let b = -SIZE.CUT - 1; b <= SIZE.CUT + 1; b += 0.5) {
          const x = Math.round(q[0] + tb.ux * a + nx * b), y = Math.round(q[1] + tb.uy * a + ny * b);
          clear(x, y, MARK.CUT);
          // за краем кадра — не в счёт: номер точки y·w + x иначе заворачивал срез с левого края на правый ряд выше (этап 0:
          // на виде восточной трубы узор среза у собора стоял в ночи за огнём)
          if (Math.abs(a) <= SIZE.CUT_A && Math.abs(b) <= SIZE.CUT && x >= 0 && y >= 0 && x < w && y < h) cells.add(y * w + x);
        }
        for (const c of cells) {
          const x = c % w, y = (c - x) / w;
          const a = (x - q[0]) * tb.ux + (y - q[1]) * tb.uy, b = (x - q[0]) * nx + (y - q[1]) * ny;
          const on = S.cut === 'limestone' ? mod(x, 3) < 2 && mod(y, 3) < 2 : mod(Math.round(a + b), 4) < 2;
          if (on) put(x, y, INK, undefined, MARK.CUT);
        }
      }
      knot(S.id, q, open.has(S.id), S.s);
      const R = SIZE.KNOT >> 1;
      if (h2(q[0], S.s) < 0.5) put(q[0] + (h2(S.s, 1) < 0.5 ? R + 1 : -R - 1), q[1] + (h2(S.s, 2) < 0.5 ? 1 : -1), INK, undefined, MARK.KNOT);   // хвостик нити у узла
    }
    // набросок v2: стрелка на развилке — ромб краской сети в своём русле (меньше и иначе узелка: станция — квадрат с окошком);
    // узелки конечных отводов — как у станций
    V.forks = [];
    if (extra) {
      for (const f of extra.forks) {
        const q = P(f.x, f.y);
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) <= 3) clear(q[0] + x, q[1] + y);
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) <= 2) put(q[0] + x, q[1] + y, INK, undefined, MARK.KNOT);
        V.forks.push({ x: q[0], y: q[1] });
      }
      for (const S of extra.stations) knot(S.id, P(S.x, S.y), open.has(S.id), h2(S.x, S.y));
    }
    // свет уголька: два буфера — лицо ступенью ниже (за кругом) и ступенью выше (в круге); краски, кроме растра, те же
    V.lo = new Uint8Array(base); V.hi = new Uint8Array(base); V.mark = mark; V.ring = F.ring;
    if (SK === 'raster') {
      const up = Math.round(TONE.UP * 255), dn = Math.round(TONE.DOWN * 255);
      for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { V.lo[i * 4] = Math.max(0, base[i * 4] - dn); V.hi[i * 4] = Math.min(255, base[i * 4] + up); }
    } else if (SK === 'sheet') {
      // лист: в круге — чистый, карандаш твёрже; за кругом лист серее (волокно гуще), карандаш как есть
      const P0 = Math.round((L.PAPER - 0.01) * 255), up = Math.round(L.UP * 255), dn = Math.round(L.DOWN * 255);
      for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { const t = base[i * 4]; if (t >= P0) { V.lo[i * 4] = Math.max(0, t - dn); V.hi[i * 4] = 255; } else V.hi[i * 4] = Math.max(0, t - up); }
    } else {
      // атлас и гравюра: нити и штрих в круге твёрже, за кругом рвутся; по пустому лицу в круге — редкая точка (свет виден и там,
      // где нечего поднимать: городок гравюры, ночь атласа); русло сети — без точек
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
  // точка нити трубы при s (ед. от узла) — та же, что на рисунке: вагонетка лежит на нити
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

  // ── кадр: свет, волна стука, брус круга, искры, вагонетка с фигуркой, уголёк. o — { t (с от начала спуска — свет тускнеет),
  // knocks (времена стуков, с), now (с), tick } ──
  M.draw = (st, o = {}) => {
    const t0 = now(), V = M.V, out = buf, k = V.k, W4 = w * 4, mark = V.mark;
    const cp = cartPos(net, st);
    const cq = st.at === 'hub' ? V.hub : threadPx(V, st.tube, st.s);
    // уголёк — в руке у фигурки, на носу вагонетки: свет — от него
    // у жирной нити вагонетка крупнее (брус 11×5, кайма в две точки): брус 9×3 на нити в две точки — только утолщение
    const CS = LOOK[SK].cart || [SIZE.CART, SIZE.CART_B, SIZE.POCKET];
    const ux = cp.ux, uy = cp.uy, nx = uy, ny = -ux, L = CS[0] >> 1;               // n — к левому борту (на карте y вниз)
    const at = (a, b) => [Math.round(cq[0] + ux * a + nx * b), Math.round(cq[1] + uy * a + ny * b)];
    const ember = at(L + 1, 0);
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
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; out[i] = tone; out[i + 1] = code; out[i + 3] = 255; };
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
    // мёртвые диоды по своду ловят отблеск уголька — только на виде трубы (диоды через 100 ед. — 4,8 точки); гаснут за GLOW: позади
    // вагонетки бежит строчка искр, чем быстрее ход — тем она длиннее (спидометр без шкалы). Искра — точки кости 2×2 сразу за краем
    // русла, одной стороной, в своей точке ночи: одиночная точка у русла на растре лица не читалась
    if (V.key !== 'disc' && st.at === 'tube' && V.threads[st.tube]) {
      const tb = net.tubes[st.tube], tnx = -tb.uy, tny = tb.ux, sp = [];
      for (const g of st.glints) {
        const age = st.t - g.t; if (age < 0 || age >= CART.GLOW) continue;
        if (h2(g.s, Math.floor(st.t * 14)) > 1.25 * (1 - age / CART.GLOW)) continue;       // искра мигает и гаснет
        const q = threadPx(V, st.tube, g.s);
        for (const [a, b] of SPARK) sp.push([Math.round(q[0] + tnx * (SIZE.SPARK_OFF + b) + tb.ux * a), Math.round(q[1] + tny * (SIZE.SPARK_OFF + b) + tb.uy * a)]);
      }
      for (const [x, y] of sp) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const i = (Y * w + X) * 4; if (out[i + 1] === CODE.RASTER && mark[i >> 2] === MARK.FACE) { out[i] = G_TONE; out[i + 1] = GROUND; }
      }
      for (const [x, y] of sp) put(x, y, INK);
    }
    // вагонетка: брус кости 9×3 вдоль трубы, без марки и надписи; фигурка 2×2 над левым бортом качает рычаг в такт размаха; вокруг —
    // кайма ночи в точку (по лицу, нити и срезу): в свету городка и на сплошной нити брусок иначе тонул. Узелок станции и рисунок
    // места лежат поверх вагонетки; круг узла кайма не стирает
    {
      const sh = cartShape(st.ph, CS[0], CS[1]), cells = new Map(), PK = CS[2];
      const add = (a, b, c) => { for (const da of [-0.25, 0, 0.25]) for (const db of [-0.25, 0, 0.25]) { const [x, y] = at(a + da, b + db); if (x < 0 || y < 0 || x >= w || y >= h) continue; cells.set(y * w + x, c); } };
      for (const [a, b] of sh.bar) add(a, b, INK);
      for (const [a, b] of sh.fig) add(a, b, INK);
      const pocket = new Set();
      for (const c of cells.keys()) { const x = c % w, y = (c - x) / w; for (let dy = -PK; dy <= PK; dy++) for (let dx = -PK; dx <= PK; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && !cells.has(Y * w + X)) pocket.add(Y * w + X); } }
      for (const c of pocket) { const m = mark[c]; if (m === MARK.FACE || m === MARK.CUT) { const i = c * 4; out[i] = G_TONE; out[i + 1] = GROUND; out[i + 3] = 255; } }
      for (const [c, code] of cells) { const m = mark[c]; if (m === MARK.KNOT || m === MARK.DRAW) continue; const i = c * 4; out[i] = code === CODE.NIGHT ? 0 : 255; out[i + 1] = code; out[i + 3] = 255; }
      M.cartCells = cells.size;
      M.cartPx = { cells: [...cells.keys()], pocket: [...pocket], fig: sh.fig.map(([a, b]) => at(a, b)), bar: sh.bar.map(([a, b]) => at(a, b)) };   // для проверок
    }
    // уголёк — одна сплошная точка СВЕЧИ, единственное тепло; R — тон под ним (приводка сдвигает тёплое, на его месте — что было)
    {
      const [x, y] = ember;
      if (x >= 0 && y >= 0 && x < w && y < h) { const i = (y * w + x) * 4, c = out[i + 1]; out[i] = c === CODE.RASTER ? out[i] : c === CODE.NIGHT ? 0 : 255; out[i + 1] = CODE.CANDLE; out[i + 3] = 0; }
      M.ember = ember;
    }
    M.cart = cq;
    M.ms.frame = now() - t0;
    return out;
  };
  return M;
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
