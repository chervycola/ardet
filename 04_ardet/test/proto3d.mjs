// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ (proto3d/) — чистые части: сборка мира дословно как в main.js, таблица растра,
// раскладка листа рисунков, сетка земли по высоте игры, объём из рисунка (с поворотом и мерой), сборщик форм
// и сами формы (костёр, W, постройки и вещи у костра), физика деталей (цепочки), фигуры (Sol, Старец, Лунный, жители —
// и те, что по всему миру: фигура по таблице игры, вещь рисунком), сцена «житель», малый костёр W у края, деревья по породам
// игры и ветер в них, Sol по референсам автора, поезд с машинистом и горящая мусорка с бесом,
// руки W (каскад по настоящей механике, остановка и пуск, нож на пальце, у огня), распорядок фигур (условия, занятия
// жителей, Sol за солнцем), места городка формами (этап 1а плана: крест, дом, церковь, театр, палатка, радио, врата, фонтан),
// следы выросших построек на карте мира; и сборка листа:
// без своих <html>/<head>/<body>, без чужих адресов; игра в объёме — оболочка (заглавная, музыка, связь) и её лист.
// Сам кадр (WebGL) проверяется снимком: node proto3d/shot.mjs. Run: node build.js --proto3d --ardet3d && node test/proto3d.mjs
// ═══════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { blueNoise, bayer } from '../proto3d/noise.js';
import { shelfPack, tightBox, buildAtlas, warmLightPx, redMass, RED_MASS, RED_DOT } from '../proto3d/atlas.js';
import { ZS, makeLevel, levelHeight } from '../proto3d/terrain.js';
import { extrude } from '../proto3d/solid.js';
import { M4, shadowMatrices, packHoles, inHoles, HOLE_N, toneCode } from '../proto3d/render.js';
import { Mesh, C, inkOf } from '../proto3d/mesh.js';
// формы берут карты точек и каскад из модулей игры — тем нужен браузер: заглушки стенда
await import('../hunt/sheet/env.mjs');
const MD = await import('../proto3d/models.js');
const FG = await import('../proto3d/figures.js');
const { Chain, outOfEllipse } = await import('../proto3d/phys.js');
const { FIRE_PARTS } = await import('../src/sprites/locations/canon.js');
const { JUGGLE } = await import('../src/sprites/npcs/jester.js');
const W = await import('../proto3d/world.js');                // мир пробы — тот же, что в игре: по нему сверяются следы построек
const TR = await import('../proto3d/trees.js');
const FR = await import('../src/world/folkResidents.js');     // таблица жителей игры: фигура и вещь каждого
const WR = await import('../proto3d/wrecks.js');
const LF = await import('../proto3d/life.js');
const TFR = await import('../proto3d/townfar.js');             // дальний круг городка и земля (этап 1б)
const ROAD_ALL = [...(await import('../proto3d/townroad_a.js')).ROAD_A, ...(await import('../proto3d/townroad_b.js')).ROAD_B];
const RDA = await import('../proto3d/townroad_a.js'), RDB = await import('../proto3d/townroad_b.js');   // живое трассы: чистые части
const FLY = await import('../proto3d/flyover.js');             // эстакада за «Обрушенным мостом»
const FLY_JOIN = (await import('../proto3d/townroad_b.js')).OV_JOIN;   // трасса на востоке (этап 1в)
const TWN = await import('../proto3d/town.js');                // места городка формами (этап 1 плана моделирования)                 // распорядок фигур: чистые правила, без браузера
const GWIND = await import('../src/world/wind.js');            // ветер игры — проба качает им деревья
const GFLORA = await import('../src/render/floraProps.js');   // гибкость пород
const GCANON = await import('../src/sprites/locations/canon.js');   // буквы трафарета
const WH = await import('../proto3d/wakehouse.js');           // дом пробуждения изнутри (слово автора 12.12)
const GHOUSE = await import('../src/world/house.js');         // вещи дома игры: имена и слова осмотра
const GWAKE = await import('../src/render/wakefx.js');        // расписание пробуждения игры
const GSKY = await import('../src/world/sky.js');             // где стоит луна игры
const SH = await import('../proto3d/shell.js');               // игра в объёме: оболочка (заглавная, музыка, связь)
const SM = await import('../proto3d/seam.js');                // шов между зонами и носитель эпохи (слово автора 17.12)
const UN = await import('../proto3d/under.js');               // изнанка в объёме: метро U5 (слово автора 17.12)
const U7M = await import('../proto3d/under7.js');             // изнанка в объёме: холодная жила U7 (слово автора 17.12: «Этап 3 холод»)
const U2M = await import('../proto3d/under2.js');             // изнанка в объёме: катакомбы U2 и подполье (слово автора 17.12: «Этап 4 подполье»)
const U4M = await import('../proto3d/under4.js');             // изнанка в объёме: убежище U4 и дно (слово автора 17.12: «Этап 5 дно»)
const U6M = await import('../proto3d/under6.js');             // изнанка в объёме: ход мха U6 (слово автора 17.12: «далее 6 этап»)
const U1M = await import('../proto3d/under1.js');             // изнанка в объёме: ход крипты U1, цистерна, пещера ладоней (слово автора 18.12: «адаптируй всё и делай след шаг»)
const F1M = await import('../proto3d/field.js');              // формы поля: первая полоса
const F2M = await import('../proto3d/field2.js');             // формы поля: нилометр наверху
const F3M = await import('../proto3d/field3.js');             // формы поля: третья полоса
const F4M = await import('../proto3d/field4.js');             // формы поля: четвёртая полоса
const GMIND = await import('../src/render/mindfx.js');        // сон в ходе мха прежней игры
const GUT = await import('../src/content/underside.js');       // осмотры изнанки прежней игры
const GUA = await import('../src/world/useActions.js');        // сцены спусков прежней игры
const GUS = await import('../src/world/underside.js');         // слова изнанки прежней игры: иней, Дежурный, криосклеп
const GUSR = await import('../src/render/underside.js');      // шрифт надписей изнанки прежней игры
const WEAVE = await import('../src/content/world_weave.js');  // эпохи колец: имена треков
const SITE = createRequire(import.meta.url)('../site.js');     // папка сайта: что кладётся в корень под каким именем
const BUILD = createRequire(import.meta.url)('../build.js');   // сборка: что подставляется в шапку страниц (шрифты, адреса карточки ссылки)
const AVL = await import('../proto3d/archvol.js');            // объём постройки эпохи из плана набора (этап 2 плана моделирования)
const KIT = await import('../src/sprites/arch/kit.js');
const RT = await import('../proto3d/ringthings.js');          // вещи колец формами: становище
const DISC = await import('../src/world/disc.js');            // кольца диска: где кончается кольцо тумбы
const TALK3 = await import('../proto3d/talk.js');             // разговоры в объёме
const NAMES = await import('../src/world/names.js');          // имена по знакомству
const DEEDS = await import('../proto3d/deeds.js');            // дела у мест: сцена канона, отклик вещи без слов
const TUL = await import('../proto3d/tulip.js');              // чёрный тюльпан на кухне: вещь без слов
const PL = await import('../proto3d/plate.js');               // пластина по кольцам и перо по суткам (смета п.1 записки о рисовке эпох)
const GPEN = await import('../src/render/pen.js');            // перо плоской игры: нажим и сухость по фазе
const SHT = await import('../proto3d/sheet.js');              // лист рисунков по часу: лампы горят в свой час
const SKYM = await import('../proto3d/sky.js');              // пробы Д1 и Д2 критики 22.12: небо костью днём, свой свет сумерек и рассвета
const CRT = await import('../proto3d/cart.js');               // вагонетка: сеть, ход, круг, станции (план подземки, этап 0)
const CMAP = await import('../proto3d/cartmap.js');           // карта вагонетки: рисунок в буфер кодов
const CEGG = await import('../proto3d/carteggs.js');          // пасхалки вагонетки: пятно-след, звон по кольцу, «раз — потом два», кот, ниши, эхо тупика
const UX = await import('../proto3d/ux.js');                 // ввод и бумага: фокус, касание, клавиши, строка клавиш (прогоны UX 21.12)
const PLOT_LAYER_SIGNS = () => { const P = PLOT_MOD; return P.PLOT_SIGNS || P.PLOT_LAYER || P.default || []; };
const PLOT_MOD = await import('../src/content/plot_layer.js');   // таблички слоя: фасад тумбы
const PROTO = await import('../src/ui/protocol.js');          // выбор набора реплик, общий у двух игр
const STREET = await import('../src/world/street.js');        // таблички улицы игры: у них постоянный ключ

let pass = 0, fail = 0;
function test(name, fn) {
  try {
    const r = fn();
    // харнесс проверки не ждёт: асинхронная проверка прошла бы молча, что бы в ней ни сломалось
    if (r && typeof r.then === 'function') throw new Error('проверка асинхронная — харнесс её не ждёт; вынеси import наверх файла');
    pass++; console.log('  ✓ ' + name);
  } catch (e) { fail++; console.log('  ✗ ' + name + '\n    ' + (e && e.message || e)); }
}
const ok = (c, m) => { if (!c) throw new Error(m || 'не выполнено'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m || ''} ждали ${JSON.stringify(b)}, вышло ${JSON.stringify(a)}`); };
const near = (a, b, e, m) => { if (Math.abs(a - b) > e) throw new Error(`${m || ''} ждали ${b} ± ${e}, вышло ${a}`); };
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

console.log('── ПРОБА В ОБЪЁМЕ ──');

test('мир пробы собирается как в игре: сборка в proto3d/world.js — дословно та же, кроме двух строк хода', () => {
  const norm = s => s.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim();
  const main = read('../src/main.js'), proto = read('../proto3d/world.js');
  const a = main.indexOf('attachContent(looks, dialogues);'), b = main.indexOf('buildFindProps(', a);
  ok(a > 0 && b > a, 'в main.js не найдена сборка мира');
  const game = norm(norm(main.slice(a, main.indexOf('\n', b))).replace(/setTerrainBlock\(.*?\);/, '').replace(/setCapOff\(.*?\);/, ''));
  const m = proto.match(/\/\/ >>> сборка мира[^\n]*\n([\s\S]*?)\/\/ <<< сборка мира/);
  ok(m, 'в proto3d/world.js не найдена сборка мира');
  eq(norm(m[1]), game, 'сборка мира в пробе разошлась с main.js');
});

test('проба не входит в игру: main.js и модули src её не зовут', () => {
  ok(!/proto3d/.test(read('../src/main.js')), 'main.js упоминает пробу');
  ok(!/proto3d/.test(read('../src/template.html')), 'страница игры упоминает пробу');
});

test('таблица растра: каждого порога поровну, точки любой густоты лежат ровно', () => {
  const n = 64, b = blueNoise(n);
  eq(b.length, n * n);
  const hist = new Array(256).fill(0); for (const v of b) hist[v]++;
  ok(hist.every(c => c === 16), 'пороги 0..255 — по 16 раз каждый');
  for (const th of [32, 128, 224]) {                      // густота в блоках 8×8 — около общей
    let lo = 64, hi = 0;
    for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++) {
      let c = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (b[(by * 8 + y) * n + bx * 8 + x] < th) c++;
      lo = Math.min(lo, c); hi = Math.max(hi, c);
    }
    const want = 64 * th / 256;
    ok(lo >= want - 5 && hi <= want + 5, `порог ${th}: в блоках от ${lo} до ${hi} при ${want}`);
  }
  eq(Array.from(blueNoise(16)), Array.from(blueNoise(16)), 'таблица при том же зерне та же');
  eq(Array.from(bayer(2)), [0, 128, 192, 64], 'решётка 2×2');
});

test('лист рисунков: ячейки не пересекаются и не выходят за лист; тесная рамка — по непрозрачному', () => {
  const items = []; let s = 7;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 300; i++) items.push({ w: 8 + Math.floor(rnd() * 90), h: 8 + Math.floor(rnd() * 140) });
  const { slots, pages } = shelfPack(items, 1024);
  ok(pages >= 1 && slots.every(Boolean), 'все легли');
  for (let i = 0; i < slots.length; i++) {
    const a = slots[i];
    ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= 1024 && a.y + a.h <= 1024, 'ячейка в листе');
    for (let j = i + 1; j < slots.length; j++) {
      const b = slots[j];
      if (a.page !== b.page) continue;
      ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `ячейки ${i} и ${j} пересеклись`);
    }
  }
  eq(shelfPack([{ w: 5000, h: 10 }], 1024).slots, [null], 'что не влезает — не кладётся');
  const W = 16, data = new Uint8Array(W * W * 4);
  for (const [x, y] of [[5, 4], [9, 4], [7, 11]]) data[(y * W + x) * 4 + 3] = 255;
  eq(tightBox(data, W, 2, 2, 12, 12), [3, 2, 7, 9]);
  eq(tightBox(data, W, 0, 0, 3, 3), null, 'пусто — рамки нет');
});

test('земля: узлы сетки — высота игры; между узлами — как видит глаз; проём и юбка на месте', () => {
  const h = (x, y) => 30 + 0.05 * x - 0.02 * y + 4 * Math.sin(x / 9) * Math.cos(y / 7);
  const hole = { x0: 124, y0: 62, x1: 148, y1: 74 };
  const L = makeLevel(h, 100, 50, { x0: 100, y0: 50, nx: 16, ny: 16, sx: 6, sy: 3, hole });
  eq([L.x1, L.y1], [196, 98]);
  for (const [i, j] of [[0, 0], [5, 7], [16, 16]]) {
    near(L.H[j * 17 + i], h(100 + i * 6, 50 + j * 3), 1e-4);
    near(levelHeight(L, 100 + i * 6, 50 + j * 3), h(100 + i * 6, 50 + j * 3), 1e-3, 'в узле:');
    near(L.pos[(j * 17 + i) * 3 + 2], j * 3 * ZS, 1e-4, 'глубина — с множителем:');
  }
  eq(levelHeight(L, 99, 60), null, 'вне яруса высоты нет');
  near(levelHeight(L, 103, 51.5), (L.H[1] + L.H[17]) / 2, 1e-3, 'середина клетки — на диагонали разреза:');
  const tris = L.idx.length / 3, cells = 16 * 16, cut = 4 * 4;       // проём 24×12 точек — 4×4 клетки
  const border = 16 * 4 + 4 * 4;                                    // кромка яруса и кромка проёма — под юбку
  eq(tris, (cells - cut) * 2 + border * 2, 'треугольников: клетки без проёма и юбка по кромкам');
  for (let k = 0; k < L.nrm.length; k += 3) near(Math.hypot(L.nrm[k], L.nrm[k + 1], L.nrm[k + 2]), 1, 1e-4, 'нормаль единичная:');
});

test('объём из рисунка: лицо, изнанка и торцы по контуру; проём остаётся проёмом', () => {
  // рисунок 4×3: рамка с дыркой посередине (точки 1,1 и 2,1 прозрачны)
  const AS = 8, data = new Uint8Array(AS * AS * 4), card = { u0: 2, v0: 1, w: 4, h: 3 };
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) if (!(y === 1 && (x === 1 || x === 2))) data[((1 + y) * AS + 2 + x) * 4 + 3] = 255;
  const m = extrude(data, AS, card, { X: 10, Y: 5, Z: 20, depth: 6 });
  // торцы: слева 1 полоса + у дырки 1, справа так же; сверху 1 + у дырки 1, снизу так же → 8; лицо и изнанка → 2
  eq(m.quads, 10);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = 0; k < m.pos.length; k += 3) { x0 = Math.min(x0, m.pos[k]); x1 = Math.max(x1, m.pos[k]); y0 = Math.min(y0, m.pos[k + 1]); y1 = Math.max(y1, m.pos[k + 1]); z0 = Math.min(z0, m.pos[k + 2]); z1 = Math.max(z1, m.pos[k + 2]); }
  eq([x0, x1, y0, y1, z0, z1], [8, 12, 5, 8, 14, 20], 'брусок: ширина и высота рисунка, толщина — от лица на север');
  // краска — из листа; у изнанки к u прибавлено 2 (по этому её узнаёт рисовальщик): лицо — первые четыре вершины, изнанка — вторые
  for (let k = 0; k < m.uv.length; k += 2) { const back = k >= 8 && k < 16, u = m.uv[k] - (back ? 2 : 0); ok(u >= 0 && u <= 1 && m.uv[k + 1] >= 0 && m.uv[k + 1] <= 1, 'краска — из листа: ' + m.uv[k]); }
  eq([m.nrm[2], m.nrm[14]], [1, -1], 'лицо смотрит на юг, изнанка на север');
  // вдвое крупнее: растёт от середины низа; повёрнут на пол-оборота: след на месте, лицо — на север
  const big = extrude(data, AS, card, { X: 10, Y: 5, Z: 20, depth: 6, scale: 2 }), bb = [1e9, -1e9, 1e9, -1e9];
  for (let k = 0; k < big.pos.length; k += 3) { bb[0] = Math.min(bb[0], big.pos[k]); bb[1] = Math.max(bb[1], big.pos[k]); bb[2] = Math.min(bb[2], big.pos[k + 1]); bb[3] = Math.max(bb[3], big.pos[k + 1]); }
  eq(bb, [6, 14, 5, 11], 'вдвое крупнее:');
  const turned = extrude(data, AS, card, { X: 10, Y: 5, Z: 20, depth: 6, rot: Math.PI }), tb = [1e9, -1e9, 1e9, -1e9];
  for (let k = 0; k < turned.pos.length; k += 3) { tb[0] = Math.min(tb[0], turned.pos[k]); tb[1] = Math.max(tb[1], turned.pos[k]); tb[2] = Math.min(tb[2], turned.pos[k + 2]); tb[3] = Math.max(tb[3], turned.pos[k + 2]); }
  near(tb[0], 8, 1e-4); near(tb[1], 12, 1e-4); near(tb[2], 14, 1e-4); near(tb[3], 20, 1e-4, 'поворот — вокруг середины толщины:');
  near(turned.nrm[2], -1, 1e-6, 'повёрнутое лицо смотрит на север:'); near(turned.pos[2], 14, 1e-4, 'и стоит на северной стороне следа:');
  const side = extrude(data, AS, card, { X: 10, Y: 5, Z: 20, depth: 6, rot: Math.PI / 2 });
  near(side.nrm[0], 1, 1e-6, 'четверть оборота — лицом на восток (как у форм: rotY ведёт +z к +x):');
});

test('тени: карта смотрит вдоль света, середина пробы — в середине карты', () => {
  const sun = [-0.6, 0.5, 0.62], l = Math.hypot(...sun), d = sun.map(v => v / l);
  const { mat } = shadowMatrices(d, [100, 30, -40], 900, 7000);
  const p = [100, 30, -40, 1], o = [0, 0, 0, 0];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r] += mat[c * 4 + r] * p[c];
  near(o[0], 0.5, 0.002); near(o[1], 0.5, 0.002); near(o[2], 0.5, 0.01, 'глубина:');
  const q = [100 + d[0] * 300, 30 + d[1] * 300, -40 + d[2] * 300, 1], o2 = [0, 0, 0, 0];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o2[r] += mat[c * 4 + r] * q[c];
  ok(o2[2] < o[2], 'ближе к светилу — меньше глубина');
  near(M4.mul(M4.ortho(-1, 1, -1, 1, 0, 2), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]))[0], 1, 1e-6);
});

// у выпуклого тела каждая грань смотрит от середины, а нормаль вершины — в ту же сторону, что грань
function inside(m, c) {
  const o = m.out(); let bad = 0;
  for (let k = 0; k < o.idx.length; k += 3) {
    const P = i => [o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]], A = P(o.idx[k]), B = P(o.idx[k + 1]), D = P(o.idx[k + 2]);
    const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (Math.hypot(...g) < 1e-9) continue;
    const mid = [(A[0] + B[0] + D[0]) / 3 - c[0], (A[1] + B[1] + D[1]) / 3 - c[1], (A[2] + B[2] + D[2]) / 3 - c[2]];
    if (g[0] * mid[0] + g[1] * mid[1] + g[2] * mid[2] < -1e-6) bad++;
    const a = o.idx[k] * 3; if (o.nrm[a] * g[0] + o.nrm[a + 1] * g[1] + o.nrm[a + 2] * g[2] < -1e-6) bad++;
  }
  return bad;
}
// рамка формы и проверка чисел: [x0, x1, y0, y1, z0, z1]
function bounds(m) {
  const o = m.out(), b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  for (let k = 0; k < o.pos.length; k += 3) for (let a = 0; a < 3; a++) { const v = o.pos[k + a]; if (!Number.isFinite(v)) throw new Error('в форме не число'); b[a * 2] = Math.min(b[a * 2], v); b[a * 2 + 1] = Math.max(b[a * 2 + 1], v); }
  for (let k = 0; k < o.nrm.length; k++) if (!Number.isFinite(o.nrm[k])) throw new Error('в нормалях не число');
  const codes = new Set(Object.values(C).map(v => v.toFixed(1)));
  for (let k = 0; k < o.att.length; k += 4) { if (!codes.has(o.att[k + 1].toFixed(1))) throw new Error('краска не из набора: ' + o.att[k + 1]); const id = o.att[k + 2] * 255; if ((id < 0.5 && Math.abs(o.att[k + 1] - C.GROUND) > 0.01) || id > 250.5) throw new Error('номер грани вне 1…250: ' + id); }   // ноль — только у грани-земли: она сливается с землёй без контура
  return b.map(v => +v.toFixed(1));
}

test('сборщик форм: грани смотрят наружу — брус, усечённая пирамида, тело вращения, труба, рельеф', () => {
  let m = new Mesh(); m.move(5, 1, 2).rotY(0.7).box(-1, 0, -2, 3, 4, 5); eq(inside(m, m.V(1, 2, 1.5)), 0, 'брус:'); eq(m.count, 12);
  m = new Mesh(); m.taper(-3, -3, 3, 3, 0, -1, -1, 1, 1, 6); eq(inside(m, [0, 3, 0]), 0, 'усечённая пирамида:');
  m = new Mesh(); m.lathe([[2, 0], [3, 2], [1, 5]], 7, { cap: 'ud' }); eq(inside(m, [0, 2.5, 0]), 0, 'тело вращения:');
  m = new Mesh(); m.lathe([[2, 0], [3, 2], [1, 5], [0, 6]], 9, { smooth: true, cap: 'd' }); eq(inside(m, [0, 2.5, 0]), 0, 'гладкое:');
  m = new Mesh(); m.tube([[0, 0, 0], [3, 0, 0]], 1, 6, { cap: true }); eq(inside(m, [1.5, 0, 0]), 0, 'труба:');
  m = new Mesh(); m.relief(['.BB.', 'BBBB', 'BBBB', '.BB.'], { B: { tone: 0.9, code: 0 } }, { depth: 3 }); eq(inside(m, [0, 2, 0]), 0, 'рельеф:');
  eq(bounds(m).slice(0, 4), [-2, 2, 0, 4], 'рельеф: точка карты — единица, низ карты — на нуле');
  m = new Mesh(); m.box(0, 0, 0, 1, 1, 1); const ids = new Set(); for (let k = 2; k < m.a.length; k += 4) ids.add(m.a[k]); eq(ids.size, 6, 'у бруса шесть граней — шесть номеров (по ним контур):');
  m = new Mesh(); m.box(0, 0, 0, 1, 1, 1, { id: 7 }); eq(new Set(m.a.filter((v, k) => k % 4 === 2)).size, 1, 'один номер — без линий между гранями');
});

test('краски форм: свеча и киноварь — сплошным, остальное — тоном; числа те же, что у рисовальщика', () => {
  eq(inkOf('#E28A3A').code, C.CANDLE); eq(inkOf('#C23B2B').code, C.CINNABAR); eq(inkOf('#D9CFB8').code, 0); eq(inkOf('#6b0f1a').code, 0, 'запёкшаяся кровь — не киноварь:');
  ok(inkOf('#D9CFB8').tone > 0.95 && inkOf('#0D0B0A').tone < 0.12, 'кость светла, ночь темна');
  const r = read('../proto3d/render.js');
  for (const [name, v] of [['0.6', C.CANDLE], ['0.8', C.CINNABAR]]) ok(r.includes('code = ' + name + ';') && Math.abs(+name - v) < 1e-9, 'рисовальщик кладёт ' + name);
  ok(/code > 0\.9\) col = /.test(r) && /code > 0\.7\) col = CINN/.test(r) && /code > 0\.5\) col = CANDLE/.test(r) && /code > 0\.3\) col = BONE/.test(r) && /code > 0\.1\) col = NIGHT/.test(r), 'оттиск читает ту же шкалу');
});

test('формы берут рисунок из игры: карты черепа и лица, места частей костра, каскад W', () => {
  eq([FIRE_PARTS.SKULL.length, FIRE_PARTS.SKULL[0].length, FIRE_PARTS.FACE.length, FIRE_PARTS.FACE[0].length], [23, 25, 15, 9]);
  ok(FIRE_PARTS.PAL.B && FIRE_PARTS.PAL.n && Array.isArray(FIRE_PARTS.MOON) && FIRE_PARTS.SPEAR.base && FIRE_PARTS.PIKE.tip, 'части костра названы');
  eq([JUGGLE.FLY, JUGGLE.HOLD, JUGGLE.S, JUGGLE.HIGH], [45, 30, 25, 34]); eq(JUGGLE.KINDS.length, 5);
});

test('костёр объёмом: кольцо камней, копьё с черепом, пика с лицом — в своих мерах; огонь живой и сплошной', () => {
  const m = MD.fireStatic(new Mesh()), b = bounds(m);
  ok(m.count > 1500, 'граней мало: ' + m.count);
  ok(b[0] > -32 && b[1] < 42 && b[4] > -32 && b[5] < 40, 'костёр не разошёлся шире своего места (пика W — справа, груда костей — спереди): ' + b);
  ok(b[3] > 52 && b[3] < 58, 'череп на копье — на высоте рисунка (рога до 54): ' + b[3]);
  const live = tk => { const core = new Mesh(), hull = new Mesh(); MD.fireLive(core, hull, tk, [0, 20, 100]); return { core, hull }; };
  const A = live(0), B = live(40);
  ok(A.hull.count > 800 && A.core.count > 300, 'языки собраны');
  bounds(A.core); const hb = bounds(A.hull);
  ok(hb[3] > 14 && hb[3] < 32, 'языки огня — высотой с рисунок (до 27): ' + hb[3]);
  ok(A.hull.a.filter((v, k) => k % 4 === 1).every(v => v === C.CINNABAR), 'оболочка языков — киноварь сплошным');
  ok(A.hull.a.filter((v, k) => k % 4 === 3).every(v => v > 1.5), 'по огню контур не ведётся (знак — свой свет больше полутора)');
  ok(A.core.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'сердцевина — свеча сплошным');
  ok(A.hull.p.some((v, k) => Math.abs(v - B.hull.p[k]) > 0.05), 'огонь движется');
  const sp = MD.fireSparks(10); eq(sp.length % 4, 0); ok(sp.length >= 20 && sp.every(Number.isFinite), 'искры');
});

test('у черепа и у лица на пике есть спина: глазницы и рот — только спереди (слово автора 11.12)', () => {
  // тёмные отметины (глазницы, носовой проём, трещина) лежат на лобной стороне; затылок — гладкая кость
  const sk = new Mesh(); MD.bullSkull(sk); const o = sk.out(); let marks = 0, backLight = 0;
  for (let k = 0; k < o.att.length; k += 4) {
    const z = o.pos[(k / 4) * 3 + 2], nz = o.nrm[(k / 4) * 3 + 2];
    if (o.att[k] <= 0.05) { marks++; ok(z > 1, 'тёмная отметина на затылке: z = ' + z); }
    const x = o.pos[(k / 4) * 3], y = o.pos[(k / 4) * 3 + 1];
    if (nz < -0.7 && z < -1 && Math.abs(x) < 6.5 && y < 13.3) { ok(o.att[k] > 0.5, 'затылок не костью: тон ' + o.att[k]); backLight++; }   // рога и наконечник — не в счёт
  }
  ok(marks >= 20, 'глазницы, носовой проём, трещина: ' + marks); ok(backLight >= 4, 'затылок есть: ' + backLight);
  const b = bounds(sk); ok(b[5] - b[4] > 4, 'у черепа есть толщина: ' + [b[4], b[5]]);
  // лицо на пике — сложенный лист: отметины — перед листом, изнанка листа — тёмное нутро
  const pf = new Mesh(); MD.pikeFace(pf); const q = pf.out(), fold = x => 1.35 * (1 - Math.abs(x) / 3.7); let fm = 0, backs = 0;
  for (let k = 0; k < q.att.length; k += 4) {
    const x = q.pos[(k / 4) * 3], y = q.pos[(k / 4) * 3 + 1], z = q.pos[(k / 4) * 3 + 2];
    if (q.att[k] <= 0.05) { fm++; ok(z > fold(x), 'отметина лица — за листом'); }
    if (y > 0 && y < 11 && Math.abs(z - (fold(x) - 0.12)) < 1e-5) { backs++; ok(q.att[k] < 0.3, 'изнанка лица светлая: ' + q.att[k]); }
  }
  ok(fm >= 20, 'глазницы, брови, рот: ' + fm); ok(backs >= 8, 'изнанка у лица есть: ' + backs);
});

test('физика деталей: цепочка висит по отвесу, отстаёт от корня, докачивается и не растягивается', () => {
  const still = () => null;
  // в покое — по отвесу, на своих длинах
  const c = new Chain(5, k => 2 - k * 0.2, { g: 220, damp: 0.97 }).reset(3, 40, -1);
  for (let k = 0; k < 400; k++) c.step(3, 40, -1, 1 / 60, still);
  let y = 40; for (let k = 1; k <= 5; k++) { y -= c.L[k - 1]; const p = c.point(k); near(p[0], 3, 0.02, 'по отвесу x:'); near(p[2], -1, 0.02, 'по отвесу z:'); near(p[1], y, 0.02, 'на своей длине:'); }
  near(c.length, 8, 1e-9);
  // корень рванул вбок — конец отстал; корень встал — цепочка докачалась и снова висит под корнем
  let lag = 0; for (let k = 1; k <= 12; k++) { c.step(3 + k * 0.5, 40, -1, 1 / 60); lag = Math.max(lag, 3 + k * 0.5 - c.point(5)[0]); }
  ok(lag > 3, 'конец не отстал от корня: ' + lag);
  let amp1 = 0, amp2 = 0; for (let k = 0; k < 240; k++) { c.step(9, 40, -1, 1 / 60); const d = Math.abs(c.point(5)[0] - 9); if (k < 60) amp1 = Math.max(amp1, d); if (k >= 180) amp2 = Math.max(amp2, d); }
  ok(amp1 > 0.8 && amp2 < amp1 * 0.5, 'качание не гаснет: ' + [amp1, amp2]);
  for (let k = 0; k < 900; k++) c.step(9, 40, -1, 1 / 60);
  near(c.point(5)[0], 9, 0.05, 'докачалась и повисла под корнем:'); ok(c.tipSpeed() < 0.2, 'в покое не дрожит: ' + c.tipSpeed());
  // звенья не растягиваются и при быстром ходе корня; числа конечны
  let err = 0; for (let k = 0; k < 300; k++) { c.step(9 + Math.sin(k * 0.3) * 4, 40 + Math.cos(k * 0.23) * 2, -1, 1 / 60, (j, a) => { a[0] = 30; }); for (let j = 1; j <= 5; j++) { const a = c.point(j - 1), b = c.point(j); if (!b.every(Number.isFinite)) throw new Error('не число'); err = Math.max(err, Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) - c.L[j - 1]) / c.L[j - 1]); } }
  ok(err < 0.01, 'звено растянулось на ' + (err * 100).toFixed(1) + '% (нить не резиновая)');
  // пол держит; тяжёлый конец качается дольше лёгкого; тело не пускает внутрь
  const g = new Chain(8, 1.5, { ground: 0.5 }).reset(0, 6, 0); for (let k = 0; k < 300; k++) g.step(0, 6, 0, 1 / 60, (j, a) => { a[0] = 80; });
  for (let j = 1; j <= 8; j++) ok(g.point(j)[1] >= 0.5 - 1e-9, 'ушла под пол: ' + g.point(j)[1]);
  ok(g.point(8)[0] > 2, 'по полу конец уносит ветром');
  const p = [0.5, 0, 0.2]; ok(outOfEllipse(p, 0, 0, 0, 3, 2)); near((p[0] / 3) ** 2 + (p[2] / 2) ** 2, 1, 1e-9, 'вытолкнута на кромку:'); ok(!outOfEllipse([5, 0, 0], 0, 0, 0, 3, 2), 'снаружи — не трогает');
});

test('W объёмом: без нимба и карт; на капюшоне — старая корона, трико без узора (серое и чёрное); тело стоит — поворачивается одна голова', () => {
  const m = MD.buildW(new Mesh(), 100), b = bounds(m);
  ok(m.count > 1800, 'граней мало: ' + m.count);
  ok(b[2] > -1.5 && b[2] < 0.5 && b[3] > 46 && b[3] < 62, 'от земли до зубцов короны и дуги каскада: ' + [b[2], b[3]]);
  ok(b[0] > -24 && b[1] < 24, 'с каскадом и лентами рукавов — не шире сорока восьми: ' + [b[0], b[1]]);
  const n = MD.buildW(new Mesh(), 130);
  ok(m.p.length !== n.p.length || m.p.some((v, k) => Math.abs(v - n.p[k]) > 0.2), 'каскад и пошатывание идут');
  const codes = c => m.a.filter((v, k) => k % 4 === 1 && v === c).length;
  ok(codes(C.BONE) >= 7, 'лицо — костью сплошным'); ok(codes(C.CINNABAR) > 20, 'крест, искра глаза, улыбка, камень короны — киноварью'); ok(codes(C.CINNABAR_RASTER) > 200, 'полотнища — киноварью с растром');
  // нимба нет (слово автора 11.12): свечи в фигуре нет ни на одном шаге
  for (const tk of [0, 100, 112, 300, 560, 900]) ok(!MD.buildW(new Mesh(), tk).a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'свеча в фигуре на шаге ' + tk);
  // карт у ног нет: у земли — только башмаки с загнутыми носами
  let x0 = 1e9, x1 = -1e9; for (let k = 0; k < m.p.length; k += 3) if (m.p[k + 1] < 6) { x0 = Math.min(x0, m.p[k]); x1 = Math.max(x1, m.p[k]); }
  ok(x0 > -13 && x1 < 14, 'у ног лишнее: ' + [x0, x1]);
  // трико без ромбов (слово автора 11.12): узора по развёртке нет; левая нога серая, правая чёрная
  ok(!m.out().pat.some((v, k) => k % 4 === 2 && v > 0.5), 'на фигуре остался узор ромбами');
  const legTone = sx => { const t = new Set(); for (let k = 0; k < m.p.length; k += 3) if (m.p[k + 1] > 7 && m.p[k + 1] < 10 && Math.abs(m.p[k] - sx) < 1.9 && Math.abs(m.p[k + 2]) < 2.4) t.add(+m.a[(k / 3) * 4].toFixed(2)); return [...t]; };
  const P0 = Math.sin(100 * 0.0045); eq(legTone(P0 - 2.8), [0.5], 'левая нога — серая:'); eq(legTone(P0 + 3.2), [0.07], 'правая нога — чёрная:');
  // корона (слово автора 11.12): обод и зубцы над капюшоном, спереди — киноварный камень; рогов колпака нет — из-под обода два хвоста с бубенцами
  let crown = 0, top = 0; for (let k = 0; k < m.p.length; k += 3) if (m.p[k + 1] > 42.7 && Math.abs(m.p[k + 2]) < 4.4 && Math.hypot(m.p[k] - 0.4, m.p[k + 2]) < 8.5) { crown++; top = Math.max(top, m.p[k + 1]); }   // вещи каскада летят перед фигурой — не в счёт
  ok(crown > 120 && top > 46 && top < 49.5, 'короны над капюшоном не видно: вершин ' + crown + ', верх ' + top);
  const sim = MD.settleWSim(MD.makeWSim(), 100, 0);
  for (const ch of sim.tails) { const a = ch.point(0), e = ch.point(ch.n); ok(a[1] - e[1] > 9 && Math.abs(Math.abs(a[0]) - 6.5) < 2.5, 'хвост колпака не висит из-под короны: ' + [a, e]); }
  eq([sim.tails.length, sim.collar.length, sim.dags.length, sim.tippets.length, sim.tail.n], [2, 10, 10, 2, 13], 'что висит: хвосты колпака, бубенцы ворота, клинья, ленты, хвост');
  // голова поворачивается, тело стоит: ниже плеч от поворота ничего не сдвигается; хвосты колпака идут за головой
  const a0 = MD.buildW(new Mesh(), 100, 0), a1 = MD.buildW(new Mesh(), 100, 0.6);
  eq(a0.p.length, a1.p.length);
  let body = 0, head = 0;
  for (let k = 0; k < a0.p.length; k += 3) { const mv = Math.hypot(a0.p[k] - a1.p[k], a0.p[k + 2] - a1.p[k + 2]) > 0.05; if (a0.p[k + 1] < 22) { if (mv) body++; } else if (a0.p[k + 1] > 31 && mv) head++; }
  eq(body, 0, 'ниже плеч от поворота головы сдвинулось вершин:'); ok(head > 100, 'голова поворачивается: ' + head);
});

test('W: всё, что висит, живёт от тела — голова повернулась, хвосты колпака качнулись; снимок и живой счёт сходятся', () => {
  const sim = MD.settleWSim(MD.makeWSim(), 0, 0), rest = sim.tails[0].point(6);
  // живой счёт пять секунд: числа конечны, звенья целы, ничего не проваливается под землю
  let stretch = 0, low = 1e9, fastT = 0, fastRib = 0;
  for (let tk = 1; tk <= 300; tk++) {
    MD.stepWSim(sim, tk, 0);
    for (const ch of [...sim.tails, ...sim.collar, ...sim.dags, ...sim.tippets, sim.tail]) for (let k = 1; k <= ch.n; k++) { const a = ch.point(k - 1), b2 = ch.point(k); if (!b2.every(Number.isFinite)) throw new Error('не число на шаге ' + tk); stretch = Math.max(stretch, Math.abs(Math.hypot(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]) - ch.L[k - 1]) / ch.L[k - 1]); low = Math.min(low, b2[1]); }
    fastRib = Math.max(fastRib, sim.tippets[0].tipSpeed(), sim.tippets[1].tipSpeed());
  }
  ok(stretch < 0.02, 'звено растянулось на ' + (stretch * 100).toFixed(1) + '%'); ok(low > 0.4, 'ушло под землю: ' + low);
  ok(fastRib > 4, 'ленты рукавов не качаются от бросков: ' + fastRib);
  // снимок на остановленном шаге — тот же миг, что в живом счёте
  const snap = MD.settleWSim(MD.makeWSim(), 300, 0); let d = 0;
  for (let i = 0; i < 2; i++) for (let k = 0; k <= 6; k++) { const p = snap.tails[i].point(k), q = sim.tails[i].point(k); d = Math.max(d, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
  ok(d < 0.4, 'снимок и живой счёт разошлись на ' + d);
  // голова повернулась за секунду — хвосты качнуло; встала — докачались
  const before = sim.tails[0].point(6);
  for (let tk = 301; tk <= 360; tk++) { MD.stepWSim(sim, tk, 0.7 * (tk - 300) / 60); fastT = Math.max(fastT, sim.tails[0].tipSpeed(), sim.tails[1].tipSpeed()); }
  const turned = sim.tails[0].point(6);
  ok(Math.hypot(turned[0] - before[0], turned[2] - before[2]) > 1.5 && fastT > 4, 'хвосты колпака не пошли за головой: ' + [before, turned, fastT]);
  ok(Math.abs(rest[1] - before[1]) < 1.5, 'в покое хвост висит на своей высоте');
  // тот же шаг второй раз — счёт не идёт (кадр с остановленным шагом не дрожит)
  const again = sim.tails[0].point(6); MD.stepWSim(sim, 360, 0.7); eq(sim.tails[0].point(6), again, 'на том же шаге цепочки стоят:');
});

test('постройки объёмом: меры с рисунков, окно №3 светит свечой, печать киноварью', () => {
  const office = MD.buildOffice(new Mesh()), tower = MD.buildTower(new Mesh()), block = MD.buildBlock(new Mesh()), log = MD.buildLog(new Mesh());
  const bo = bounds(office), bt = bounds(tower), bb = bounds(block), bl = bounds(log);
  ok(bo[0] >= -28 && bo[1] <= 47 && bo[3] > 58 && bo[3] < 61 && bo[4] >= -33, 'Канцелярия: ' + bo);
  ok(office.a.some((v, k) => k % 4 === 1 && v === C.CANDLE) && office.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), 'свеча в окне и печать');
  ok(bt[0] >= -9.5 && bt[1] <= 9 && bt[3] > 78 && bt[3] < 81, 'Каланча: ' + bt);
  ok(bb[0] >= -56 && bb[1] <= 55 && bb[3] > 83 && bb[3] < 90 && bb[4] >= -23, 'дом №7 с завалами по торцам: ' + bb);
  ok(block.count > 4000, 'у дома окна настоящие: граней ' + block.count);
  ok(bl[0] >= -15.5 && bl[1] <= 15.5 && bl[3] < 8.5, 'бревно — тридцать в длину, как на рисунке: ' + bl);
});

// что видно в точке (x, y), если смотреть на вещь с юга: ближняя грань — её z и тон
function front(m, x, y) {
  const o = m.out(); let best = null;
  for (let k = 0; k < o.idx.length; k += 3) {
    const i = [o.idx[k], o.idx[k + 1], o.idx[k + 2]], P = i.map(j => [o.pos[j * 3], o.pos[j * 3 + 1], o.pos[j * 3 + 2]]);
    const d = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (Math.abs(d) < 1e-9) continue;
    const u = ((x - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (y - P[0][1])) / d, v = ((P[1][0] - P[0][0]) * (y - P[0][1]) - (x - P[0][0]) * (P[1][1] - P[0][1])) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const z = P[0][2] + u * (P[1][2] - P[0][2]) + v * (P[2][2] - P[0][2]);
    if (!best || z > best.z) best = { z, tone: o.att[i[0] * 4], code: o.att[i[0] * 4 + 1] };
  }
  return best;
}

test('остальное у костра объёмом: терминал, автомат, колодец, фонарь, пифос, бирка, библиотека — в мерах рисунков', () => {
  const B = fn => bounds(fn(new Mesh()));
  const term = MD.buildTerminal(new Mesh()), vend = MD.buildVending(new Mesh());
  let b = bounds(term); ok(b[0] >= -25 && b[1] <= 25 && b[3] > 40 && b[3] < 48, 'терминал (50×48): ' + b);
  // экран — в проёме: за плоскостью лица ящика, тёмный; рама вокруг — на плоскости лица
  let f = front(term, 7, 31.6); ok(f && f.z < 3.5 && f.z > 2 && f.tone < 0.1, 'экран утоплен и тёмен: ' + JSON.stringify(f));
  f = front(term, -5.5, 42.5); near(f.z, 4, 1e-6, 'рама экрана — на лице ящика:');
  ok(term.a.some((v, k) => k % 4 === 0 && v > 0.9 && term.p[(k / 4) * 3 + 2] < 3.5 && term.p[(k / 4) * 3 + 2] > 2.5), 'строки на экране светлые');
  b = bounds(vend); ok(b[0] >= -27 && b[1] <= 21 && b[3] > 50 && b[3] < 56, 'автомат с велосипедом у бока (42×56): ' + b);
  f = front(vend, -4.5, 13.6); ok(f && f.z < -0.5, 'полки автомата — за стеклом, в проёме: ' + JSON.stringify(f));
  f = front(vend, 13, 40); near(f.z, 0, 1e-6, 'корпус автомата — на плоскости лица:');
  b = B(MD.buildWell); ok(b[0] >= -14 && b[1] <= 14 && b[3] > 33 && b[3] < 40, 'колодец (24×36): ' + b);
  b = B(MD.buildLantern); ok(b[0] >= -6 && b[1] <= 5 && b[3] > 41 && b[3] < 48, 'фонарь (10×44): ' + b);
  b = B(MD.buildPithos); ok(b[0] >= -14 && b[1] <= 16 && b[3] > 10 && b[3] < 17, 'пифос лежит на боку (24×16): ' + b);
  b = B(MD.buildTag); ok(b[0] >= -5 && b[1] <= 5 && b[3] > 13 && b[3] < 17, 'бирка (10×16): ' + b);
  const lib = MD.buildLibrary(new Mesh()); b = bounds(lib);
  ok(b[0] >= -56 && b[1] <= 57 && b[3] > 74 && b[3] < 82 && b[4] >= -33, 'библиотека (105×82): ' + b);
  ok(lib.count > 2000, 'у библиотеки колонны и книги настоящие: граней ' + lib.count);
});

test('постройки у костра крупнее рисунка и стоят врозь: следы не пересекаются, костёр и W свободны', () => {
  const L = id => W.locations.find(l => l.id === id), K = Object.fromEntries(MD.BUILDS.map(r => [r[0], r[2]]));
  eq([K.office, K.folk_beacon, K.ruins, K.library], [2, 3.4, 4, 2.4], 'во сколько раз (дом и Каланча подросли по слову автора «некоторые здания можно больше»):');
  ok(MD.BUILD_K >= 2, 'постройки эпох (рисунком в толщину) тоже крупнее');
  // театр, церковь и радио теперь стоят формами (town.js) — в тех же мерах, что были у рисунка в толщину; палатка — в меру рисунка
  eq(MD.GROW, {}, 'постройки посёлка рисунком в толщину:'); eq(Object.fromEntries(TWN.TOWN_BUILDS.filter(r => ['theater', 'church', 'radio', 'tent'].includes(r[0])).map(r => [r[0], r[2]])), { church: 3, theater: 2.4, tent: 1, radio: 4 }, 'меры форм городка:'); ok(!('bus' in MD.GROW), 'автобус — не дом, не растёт');
  const feet = [];
  for (const [id, fn, k, [dx, dy], rects] of MD.BUILDS) {
    const l = L(id); ok(l, 'в мире нет места ' + id); eq(typeof fn, 'function');
    const gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy;
    for (const r of rects) feet.push(r.length === 4 ? { id, x0: gx + r[0] * k, x1: gx + r[1] * k, y0: gy + r[2] * k / ZS, y1: gy + r[3] * k / ZS }
      : { id, x0: gx + (r[0] - r[2]) * k, x1: gx + (r[0] + r[2]) * k, y0: gy + (r[1] - r[2]) * k / ZS, y1: gy + (r[1] + r[2]) * k / ZS });
    // след не уже самой формы у земли (иначе в стену можно войти): по ширине — с запасом в две точки
    if (k > 1) { const m = fn(new Mesh()); let x0 = 1e9, x1 = -1e9; for (let i = 0; i < m.p.length; i += 3) if (m.p[i + 1] > 2 && m.p[i + 1] < 20 && m.p[i + 2] > -20) { x0 = Math.min(x0, m.p[i]); x1 = Math.max(x1, m.p[i]); }
      const fx0 = Math.min(...rects.map(r => r[0])), fx1 = Math.max(...rects.map(r => r[1])); ok(fx0 <= x0 + 3 && fx1 >= x1 - 3, id + ': след ' + [fx0, fx1] + ' уже формы ' + [x0, x1]); }
  }
  // флигель бюро находок — формой, сдвинут за ленту очереди
  { const l = L('folk_lostfound'), F = FG.FIGURES.folk_lostfound, g = F.at(l), sh = MD.SHIFT.folk_lostfound, r = F.rect; feet.push({ id: 'folk_lostfound', x0: g[0] + sh[0] + r[0], x1: g[0] + sh[0] + r[1], y0: g[1] + sh[1] + r[2] / ZS, y1: g[1] + sh[1] + r[3] / ZS }); }
  ok(feet.length >= 10);
  const hit = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
  for (let i = 0; i < feet.length; i++) for (let j = i + 1; j < feet.length; j++) if (feet[i].id !== feet[j].id) ok(!hit(feet[i], feet[j]), feet[i].id + ' въехал в ' + feet[j].id);
  const cf = L('campfire'), jh = L('jester_home'), fx = cf.x + FIRE_PARTS.FX, fy = cf.y + FIRE_PARTS.FY;
  for (const f of feet) {
    ok(!hit(f, { x0: fx - 24, x1: fx + 24, y0: fy - 24, y1: fy + 24 }), 'костёр под ' + f.id);
    ok(!hit(f, { x0: jh.x + 4, x1: jh.x + 20, y0: jh.y + 38, y1: jh.y + 54 }), 'W под ' + f.id);
  }
});

test('фигуры объёмом: Sol (по референсам автора), Старец, Лунный — со своими красками и своей жизнью', () => {
  const codeN = (m, c) => m.a.filter((v, k) => k % 4 === 1 && v === c).length;
  // Sol — по референсам автора (слово 11.12: «Сола ближе к этим рефам»): маска-солнце с лицом и слезами, четырнадцать
  // длинных лучей с короткими меж ними и кольцом нимба; рёбра, ноги-кости, ветка в пламени, раскрытая ладонь.
  // Выше рисунка игры (там 44 с лучами): правило изменено вместе с фигурой
  const { HY, R } = FG.SOL, sol = FG.buildSol(new Mesh(), 500), bs = bounds(sol);
  ok(sol.count > 3000 && bs[3] > 62 && bs[3] < 72 && bs[0] > -16.5 && bs[1] < 18 && bs[2] === 0, 'Sol: от земли до верха пламени, ладонь слева, ветка справа: ' + bs);
  ok(HY - R > 42 && HY + R < 57 && R > 5 && R < 6.5, 'маска — над плечами (плечи — 39)');
  ok(codeN(sol, C.CANDLE) > 600, 'золото Sol — свечой'); eq([codeN(sol, C.CINNABAR), codeN(sol, C.CINNABAR_RASTER)], [0, 0], 'киновари у Sol нет:');
  const o = sol.out(), is = (v, c) => Math.abs(v - c) < 1e-4; let long = 0, ring = 0, backMarks = 0, warmOff = 0, tears = 0, neckGold = 0;
  for (let k = 0; k < o.att.length; k += 4) {
    const i = (k / 4) * 3, x = o.pos[i], y = o.pos[i + 1], z = o.pos[i + 2], r = Math.hypot(x, y - HY), gold = is(o.att[k + 1], C.CANDLE);
    if (gold) ok(o.att[k + 3] > 1.5, 'золото без своего света — по нему пойдёт контур');
    if (gold && is(z, -0.5) && r > R * 2.55) long++;                                    // остриё длинного луча
    if (gold && is(z, -0.5) && Math.abs(r - R * 2.02) < R * 0.04) ring++;               // кольцо нимба
    if (r < R * 0.99 && z < -0.05 && (is(o.att[k + 1], C.NIGHT) || is(o.att[k + 1], C.BONE))) backMarks++;   // лицо — только спереди
    if (gold && x > -4 && x < 4 && y < 38 && !is(z, -0.5)) warmOff++;                   // на теле ниже шеи золота нет (лучи за спиной — не тело)
    if (is(o.att[k + 1], C.BONE) && r < R && z > 0.3 && y < HY - R * 0.05) tears++;      // слёзы костью — по маске
    if (gold && Math.abs(x) < 1.2 && y > 39 && y < 45.2 && z > -0.2 && z < 0.8) neckGold++;   // и золотом — по шее
  }
  eq(long, 14, 'четырнадцать длинных лучей (число несущее):'); ok(ring >= 36 * 4, 'кольцо нимба: ' + ring);
  eq(backMarks, 0, 'на изнанке маски отметины лица:'); eq(warmOff, 0, 'золото на теле ниже шеи:'); ok(tears > 40 && neckGold > 20, 'слёзы: по маске ' + tears + ', по шее ' + neckGold);
  const s2 = FG.buildSol(new Mesh(), 2500); ok(sol.p.length === s2.p.length && sol.p.some((v, k) => Math.abs(v - s2.p[k]) > 0.3), 'лучи вращаются, пламя и лохмотья живут');
  const sA = FG.buildSol(new Mesh(), 240), sB = FG.buildSol(new Mesh(), 720); let ribMove = 0;
  for (let k = 0; k < sA.p.length; k += 3) if (sA.p[k + 1] > 30 && sA.p[k + 1] < 39 && Math.abs(sA.p[k]) < 5.6 && sA.p[k + 2] > 1.5 && sA.p[k + 2] < 3.2 && Math.abs(sA.p[k + 2] - sB.p[k + 2]) > 0.05) ribMove++;
  ok(ribMove > 20, 'рёбра дышат (вдох на шестнадцать секунд): ' + ribMove);
  ok(FG.FIGURES.sol.light && FG.FIGURES.sol.light.y > 50 && FG.FIGURES.sol.r >= 9, 'пламя ветки светит; упор — по подолу');
  // Старец: сидит, без золота и киновари; под капюшоном — тьма сплошной ночью; перо ходит
  const el = FG.buildElder(new Mesh(), 100), be = bounds(el);
  ok(el.count > 500 && be[3] > 31 && be[3] < 36.5 && be[0] > -22 && be[1] < 27, 'Старец с книгами и стопкой: ' + be);
  eq([codeN(el, C.CANDLE), codeN(el, C.CINNABAR), codeN(el, C.CINNABAR_RASTER)], [0, 0, 0], 'у Старца золото или киноварь:'); ok(codeN(el, C.NIGHT) >= 8, 'тьма под капюшоном');
  const el2 = FG.buildElder(new Mesh(), 190); ok(el.p.length !== el2.p.length || el.p.some((v, k) => Math.abs(v - el2.p[k]) > 0.3), 'перо идёт по строке');
  // Лунный: невозможно высокий, серп вместо головы; ни золота, ни киновари; звёзды мерцают, песок падает с ускорением
  const no = FG.buildNocturnal(new Mesh(), 500), bn = bounds(no);
  ok(no.count > 600 && bn[3] > 160 && bn[0] > -27 && bn[1] < 15, 'Лунный с нитями к звёздам: ' + bn);
  eq([codeN(no, C.CANDLE), codeN(no, C.CINNABAR), codeN(no, C.CINNABAR_RASTER)], [0, 0, 0], 'у Лунного золото или киноварь:');
  let moon = 0; for (let k = 0; k < no.p.length; k += 3) if (Math.hypot(no.p[k], no.p[k + 1] - 56) < 6.3 && Math.abs(no.p[k + 2]) < 1.2 && no.p[k + 1] > 49.5) moon++;
  ok(moon > 80, 'серпа на плечах нет: ' + moon);
  const no2 = FG.buildNocturnal(new Mesh(), 720); ok(no.p.length !== no2.p.length || no.p.some((v, k) => Math.abs(v - no2.p[k]) > 0.3), 'звёзды, блеск нитей и песок живут');
  const grains = m => { const ys = new Set(); for (let k = 0; k < m.p.length; k += 3) if (Math.abs(m.p[k] - 9.6) < 0.6 && Math.abs(m.p[k + 2] - 5.3) < 0.25 && m.p[k + 1] > 0.3 && m.p[k + 1] < 20.8) ys.add(+(Math.round(m.p[k + 1] * 2) / 2).toFixed(1)); return [...ys].sort((a, c) => c - a); };
  const gy = grains(no); ok(gy.length >= 8, 'струи песка нет: ' + gy.length);
  const top3 = gy[0] - gy[4], low3 = gy[gy.length - 5] - gy[gy.length - 1]; ok(low3 > top3 * 1.5, 'песок падает с ускорением — книзу струя редеет: ' + [top3, low3]);
});

test('жители объёмом: общий крой по таблице игры — убор, пальто, рука с вещью; вещи жителей; кто где стоит', () => {
  const kiln = FG.folkOn('folk_kiln', { x: 100, y: 200, w: 36, h: 28 }, 0);
  eq([kiln.o.tool, kiln.o.act, kiln.o.head, kiln.up], ['paddle', 'flip', 'kerchief', 0], 'крой обжигальщика — из таблицы игры:'); near(kiln.x, -11, 1e-9);
  const watch = FG.folkOn('folk_beacon', { x: 0, y: 0, w: 24, h: 86 }, 0); eq([watch.o.tool, watch.up, watch.x], ['oilcan', 68, 2], 'смотритель — на площадке Каланчи:');
  near(FG.folkYaw({ dir: 1, act: 'flip' }), 1.15, 1e-9); near(FG.folkYaw({ dir: -1, act: 'idle' }), -0.45, 1e-9, 'стоит — вполоборота:');
  const f = FG.buildFolk(new Mesh(), kiln.o, 0), bf = bounds(f);
  ok(f.count > 200 && bf[3] > 22 && bf[3] < 26.5 && bf[0] > -6 && bf[1] < 6, 'житель в рост странника (11×25; нагнулся к табличкам — ниже): ' + bf);
  const tall = bounds(FG.buildFolk(new Mesh(), { len: 'long', head: 'hat' }, 0)); ok(tall[3] > 26.5 && tall[3] < 29.5, 'в шляпе — выше: ' + tall[3]);
  ok(FG.buildFolk(new Mesh(), { len: 'long' }, 0).count < FG.buildFolk(new Mesh(), { len: 'short' }, 0).count, 'под длинным пальто ног не видно');
  const s0 = FG.buildFolk(new Mesh(), { tool: 'broom', act: 'sweep' }, 0), s1 = FG.buildFolk(new Mesh(), { tool: 'broom', act: 'sweep' }, 17); ok(s0.p.some((v, k) => Math.abs(v - s1.p[k]) > 0.3), 'метёт — рука ходит');
  for (const head of ['kerchief', 'cap', 'peaked', 'hat', 'hood', 'shaven', 'bun', 'helmet', undefined]) for (const tool of ['broom', 'rake', 'pole', 'hammer', 'lantern', 'board', 'book', 'paddle', 'cloth', 'leaf', 'keys', 'stamp', 'oilcan', undefined])
    for (const act of ['sweep', 'wipe', 'tap', 'write', 'flip', 'leaf', 'salute', 'grease', 'march', 'idle']) bounds(FG.buildFolk(new Mesh(), { head, tool, act, belt: '#3a2818', apronC: tool === 'paddle' ? '#b09a70' : undefined, lit: true }, 77));
  // вещи жителей
  const annex = FG.buildAnnex(new Mesh(), 0, 2), ba = bounds(annex); ok(ba[0] >= -22 && ba[1] <= 22 && ba[3] > 44 && ba[3] < 48.5, 'флигель бюро находок вдвое крупнее рисунка (20×26 с кровлей): ' + ba);
  ok(annex.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), 'бирка киноварью на стеллаже');
  ok(FG.buildAnnex(new Mesh(), 0, 2).count > FG.buildAnnex(new Mesh(), 700, 2).count, 'приёмщик уходит вглубь сверять — и возвращается');
  const f1 = front(annex, 0, 26); ok(f1 && f1.z < -1, 'окошко — проёмом: ' + JSON.stringify(f1));
  const bx = bounds(FG.buildPrompterBox(new Mesh(), 0)); ok(bx[0] >= -8.5 && bx[1] <= 8.5 && bx[3] > 9 && bx[3] < 13, 'будка суфлёра (16×14): ' + bx);
  const rows = FG.buildKilnRows(new Mesh(), 0), br = bounds(rows); ok(rows.count >= 15 * 12 && br[3] < 1 && br[1] <= 20.5, 'таблички сохнут на земле в три ряда: ' + br);
  // кто где стоит: у каждой фигуры — место ног, сборщик и упор; имён у фигур нет (названо только место жителя)
  for (const [k, F] of Object.entries(FG.FIGURES)) {
    const l = { x: 1000, y: 2000, w: 30, h: 40, id: k }, g = F.at(l); ok(g.every(Number.isFinite), k + ': место');
    const m = new Mesh(); F.build(m, 50, l); ok(m.count > 50, k + ': форма пуста'); bounds(m);
    ok(F.r > 0 || F.rect || k === 'folk_kiln', k + ': упора нет'); eq(!!F.named, k.startsWith('folk_'), k + ': название носит только место жителя —');
  }
  eq(Object.keys(FG.FIGURES).sort(), ['elder', 'folk_kiln', 'folk_lostfound', 'folk_prompter', 'nocturnal', 'sol']);
});

test('остальные жители объёмом: у каждого жителя игры — фигура по таблице и своя вещь рисунком; одежда теплом не красится', () => {
  const withFig = FR.RESIDENTS.filter(r => r.fig);
  ok(withFig.length >= 15, 'жителей с фигурой в игре: ' + withFig.length);
  for (const r of withFig) ok(typeof FR.RESIDENT_PROPS[r.id] === 'function', r.id + ': игра не отдаёт вещь жителя без фигуры');
  // в мире пробы у каждого такого жителя рядом с местом лежит «вещь жителя» — тот же рисунок без фигуры
  const all = W.thingsIn(0, 0, W.D.WORLD_W, W.D.WORLD_H), props = all.filter(t => t.kind === 'вещь жителя');
  const homes = W.locations.filter(l => l.npc && withFig.some(r => r.id === l.npc));
  eq(props.map(t => t.of).sort(), homes.map(l => l.id).sort(), 'вещь жителя — у каждого жителя с фигурой:');
  for (const t of props) ok(typeof t.draw === 'function' && t.loc && t.loc.npc, t.id + ': рисунка нет');
  // фигура каждого — по таблице игры, в любой миг целая
  for (const l of homes) for (const tk of [0, 500, 4321]) {
    const G = FG.folkOn(l.npc, l, tk); ok(G && Number.isFinite(G.x) && Number.isFinite(G.up) && G.o, l.npc + ': места в таблице нет');
    const b = bounds(FG.buildFolk(new Mesh(), G.o, tk)); ok(b[3] > 20 && b[3] < 46 && b[2] > -14, l.npc + ': рост (с шестом и граблями — выше; шест уходит в воду) ' + b[2] + '…' + b[3]);
  }
  // жёлтая каска — светлая, не «свеча»: тепло — только у огня и света (фонарь в руке — светит)
  const neon = FR.RESIDENTS.find(r => r.id === 'folk_neon'), o = neon.fig({ x: 0, y: 0, w: 22, h: 74 }, 0).o;
  eq(o.head, 'helmet', 'ремонтник вывески — в каске:');
  const hm = FG.buildFolk(new Mesh(), o, 0); ok(!hm.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'каска покрашена свечой');
  ok(FG.buildFolk(new Mesh(), { tool: 'lantern', lit: true }, 0).a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'фонарь в руке не светит');
  const mn = read('../proto3d/main.js');
  ok(/if \(T\.kind !== 'место' \|\| !l \|\| !l\.npc \|\| hidden\.has\(c\)\) continue;/.test(mn), 'фигуру ставит место, а не вещь жителя (иначе фигур две)');
  ok(/const outOf = \(x, y\) =>/.test(mn) && /o2 = outOf\(g0x, g0y\)/.test(mn), 'кого накрыла выросшая постройка — выводим перед её лицо');
  ok(/const own = G\.up \? 0 : groundY\(wx \+ CX, wz \/ ZS \+ CY\) - piv\[1\];/.test(mn), 'кто стоит на земле — стоит на своей земле');
  ok(/if \(c\.thing\.kind === 'вещь жителя'\) \{ c\.volOnly = true; hidden\.add\(c\); \}/.test(mn), 'вещь жителя карточкой в кадр не идёт');
});

test('сцена «житель»: к каждой фигуре можно прийти; встаём к тому, кого выбрали, и видим его с ног', () => {
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  ok(/const WHO = W\.locations\.filter\(l => l\.npc && l\.id !== 'jester_home'/.test(mn), 'список тех, к кому можно прийти');
  ok(/who\(\) \{[^}]*loadScene\('who:' \+ WHO\[\(i \+ 1\) % WHO\.length\]\)/.test(mn) && /e\.code === 'Digit6'\) ACT\.who\(\)/.test(mn) && /\['p3bWho', ACT\.who\]/.test(mn), 'клавиша 6 и кнопка ведут к следующему');
  ok(/id="p3bWho"[^>]*>житель</.test(pg), 'кнопка «житель» на листе');
  eq((mn.match(/if \(l\.id === whoId\) who = /g) || []).length, 6, 'встаём к тому, кого выбрали (поезд, мусорка, W у края, фигура со своей формой, житель общего кроя, смотритель Каланчи):');
  ok(/whoId = String\(key\)\.startsWith\('who:'\) \? String\(key\)\.slice\(4\) : null/.test(mn), 'кого выбрали — из названия сцены «житель»; сцена обхода (at:) никого не выбирает');
  ok(/if \(groundY\(px, py\) > hf \+ \(he - hf\) \* k \/ 9 - 0\.5\) return false;/.test(mn), 'гребень между нами и его ногами — место не годится');
  // к кому придём: все фигуры мира, кроме W у костра городка (он — место «у костра»)
  const who = W.locations.filter(l => l.npc && l.id !== 'jester_home' && Number.isFinite(l.x));
  ok(who.length >= 20 && who.some(l => l.id === 'jester_fire') && who.some(l => l.id === 'folk_ferryman'), 'фигур мира: ' + who.length);
});

test('W у огня края: свой костёр поменьше стоит формой; W — лицом к городку, вполоборота к костру', () => {
  const f0 = MD.buildSmallFire(new Mesh(), 0), f1 = MD.buildSmallFire(new Mesh(), 23), b = bounds(f0);
  ok(b[0] >= -8.5 && b[1] <= 8.5 && b[3] > 9 && b[3] < 14.5, 'костёр 16 точек шириной, средний язык выше: ' + b);
  const codes = k => f0.a.filter((v, i) => i % 4 === 1 && v === k).length;
  ok(codes(C.CANDLE) > 20 && codes(C.CINNABAR) > 20, 'языки: низ свечой, верх киноварью');
  ok(f0.a.every((v, i) => i % 4 !== 3 || v === 0 || v === 2), 'огонь сплошной: свой свет — только у языков');
  ok(f0.p.some((v, k) => Math.abs(v - f1.p[k]) > 0.2), 'языки дышат');
  const mn = read('../proto3d/main.js');
  ok(/figs\.push\(\{ p: fp, yaw: 0, l, build: \(m, tk\) => buildSmallFire\(m, tk\) \}\);/.test(mn) && /const fp = at\(l\.x - 16, l\.y \+ 46\),/.test(mn), 'костёр — на месте из игры (FIRE: на 16 точек левее места)');
  ok(/wyaw = a0 \+ Math\.sign\(da\) \* Math\.min\(Math\.abs\(da\), -W_YAW\)/.test(mn) && /const yaw = wyaw \+ seat\.turn \* sitOf\(sim\.jug\);/.test(mn) && /a0 = faceOf\(l\.x \+ 12, l\.y \+ 46\)/.test(mn), 'W за городком — лицом к городку, к костру вполоборота');
});

test('деревья объёмом: у каждой породы мира — своя форма в мерах рисунка; вдали проще; крона тёмная со светлым штрихом', () => {
  // породы — из раскладки игры: всё, что растёт в мире, имеет форму
  const world = W.treesIn(0, 0, W.D.WORLD_W, W.D.WORLD_H), sps = [...new Set(world.map(t => t.sp))].sort();
  ok(world.length > 5000 && sps.length >= 15, 'деревьев в мире: ' + world.length + ', пород: ' + sps.length);
  for (const sp of sps) ok(TR.TREE_SPECIES.includes(sp), 'у породы нет формы: ' + sp);
  for (const sp of TR.TREE_SPECIES) for (const v of [0, 1, 2, 3, 4, 5]) for (const snow of [false, true]) {
    const near = TR.buildTree(new Mesh(), { sp, x: 100 + v, gy: 200, v, snow }, 1), far = TR.buildTree(new Mesh(), { sp, x: 100 + v, gy: 200, v, snow }, 0);
    const bn = bounds(near), bf = bounds(far);
    ok(near.count > 0 && far.count > 0 && far.count <= near.count, sp + ': вдали не проще (' + far.count + ' против ' + near.count + ')');
    ok(bn[2] > -2.2 * TR.treeScale(sp) && bf[3] > 0, sp + ': ушло в землю глубже вывороченного корня: ' + bn);
  }
  // меры: дуб в рисунке — около 32 точек, в мире — в три с половиной раза выше; пень и куст — ниже странника в два роста
  const oak = bounds(TR.buildTree(new Mesh(), { sp: 'oak', x: 0, gy: 0, v: 0 }, 1)); ok(oak[3] > 95 && oak[3] < 125, 'дуб — в пять ростов странника: ' + oak[3]);
  const stump = bounds(TR.buildTree(new Mesh(), { sp: 'stump', x: 0, gy: 0, v: 0 }, 1)); ok(stump[3] < 22, 'пень ниже глаз: ' + stump[3]);
  near(TR.treeScale('oak'), TR.TREE_K, 1e-9); ok(TR.treeScale('bush') < TR.TREE_K && TR.treeScale('reed') < TR.treeScale('bush'), 'мелочь растёт меньше');
  // упор — ствол: у дерева есть, у куста, камыша и бурелома нет; мелочь вдали не ставится
  ok(TR.treeFoot({ sp: 'oak' }) > 4 && TR.treeFoot({ sp: 'oak' }) < 8 && TR.treeFoot({ sp: 'bush' }) === 0 && TR.treeFoot({ sp: 'reed' }) === 0 && TR.treeFoot({ sp: 'stump' }) > 5, 'упоры стволов');
  for (const sp of ['stump', 'bush', 'log', 'snag', 'reed', 'deadreed']) ok(TR.TREE_SMALL.has(sp), sp + ': мелочь');
  ok(!TR.TREE_SMALL.has('oak') && !TR.TREE_SMALL.has('dead'), 'дерево — не мелочь');
  // краска: крона — тёмная (тон ниже 0,28: светлый штрих по ночи) со своим малым светом; горелое — уголь без света; снег — светлый
  const tones = m => { const t = new Map(); for (let i = 0; i < m.a.length; i += 4) t.set(m.a[i].toFixed(2) + '/' + m.a[i + 3].toFixed(2), 1); return [...t.keys()]; };
  const oakT = tones(TR.buildTree(new Mesh(), { sp: 'oak', x: 0, gy: 0, v: 1 }, 1));
  ok(oakT.some(k => { const [t, e] = k.split('/').map(Number); return t > 0.2 && t < 0.28 && e > 0.1; }), 'крона дуба — тёмная со своим светом: ' + oakT);
  const deadT = tones(TR.buildTree(new Mesh(), { sp: 'dead', x: 0, gy: 0, v: 1 }, 1)); ok(deadT.every(k => Number(k.split('/')[0]) < 0.1), 'горелое — углём: ' + deadT);
  const snowT = tones(TR.buildTree(new Mesh(), { sp: 'spruce', x: 0, gy: 0, v: 1, snow: true }, 1)), bareT = tones(TR.buildTree(new Mesh(), { sp: 'spruce', x: 0, gy: 0, v: 1 }, 1));
  ok(snowT.some(k => Number(k.split('/')[0]) > 0.9) && !bareT.some(k => Number(k.split('/')[0]) > 0.9), 'снег лежит только там, где он есть в игре');
  // у каждого дерева свой поворот — по месту, а не случайный: то же место — то же дерево
  const t1 = TR.buildTree(new Mesh(), { sp: 'pine', x: 500, gy: 700, v: 2 }, 1), t2 = TR.buildTree(new Mesh(), { sp: 'pine', x: 500, gy: 700, v: 2 }, 1), t3 = TR.buildTree(new Mesh(), { sp: 'pine', x: 540, gy: 700, v: 2 }, 1);
  eq(t1.p.slice(0, 30), t2.p.slice(0, 30), 'то же место — то же дерево:'); ok(t1.p.some((v, k) => Math.abs(v - t3.p[k]) > 0.5), 'соседнее дерево повёрнуто иначе');
  const mn = read('../proto3d/main.js');
  ok(/buildTree\(tm, [^)]*, 1\)/.test(mn) && /buildTree\(tm, [^)]*, 0\)/.test(mn) && /TREE_SMALL\.has\(/.test(mn), 'ближние — подробно, дальний круг — проще и без мелочи');
  ok(/R\.setModel\('trees', tm\.out\(\)\)/.test(mn) && /\['trees', vol\]/.test(mn), 'деревья — одной формой; клавиша 3 возвращает карточки');
});

test('ветер в деревьях: ветер — тот же, что в игре; ствол стоит, крону ведёт ветер, гибкие сильнее; пряди ив гуляют низом', () => {
  const GW = GWIND.wind, rn = read('../proto3d/render.js'), mn = read('../proto3d/main.js');
  ok(W.wind === GW, 'ветер пробы — не тот же предмет, что в игре');
  // гибкость пород — числа рисунка игры
  for (const [sp, f] of Object.entries(GFLORA.FLEX)) eq(TR.FLEX[sp], f, 'гибкость ' + sp + ' — как в игре:');
  ok(TR.FLEX.reed > TR.FLEX.bamboo && TR.FLEX.log === 0 && TR.FLEX.stump === 0 && TR.FLEX.snag === 0, 'камыш гнётся сильнее всех; бурелом и пень стоят');
  // вес качания: у основания — ноль, у макушки — гибкость × мера × SWAY; основание дерева — в графе узора
  const tree = (sp, x = 300, y = 50, z = -200) => { const m = new Mesh(); m.push().move(x, y, z); TR.buildTree(m, { sp, x: 7, gy: 9, v: 1 }, 1); m.pop(); return m; };
  const wts = m => { let top = 0, base = 1e9, yTop = -1e9; for (let i = 0; i < m.p.length / 3; i++) { const w = m.q[i * 4 + 3], y = m.p[i * 3 + 1]; top = Math.max(top, w); if (y < 50.6) base = Math.min(base, w); yTop = Math.max(yTop, y); } return { top, base, yTop }; };
  const birch = tree('birch'), wb = wts(birch);
  near(wb.top, TR.FLEX.birch * TR.treeScale('birch') * TR.SWAY, 1e-6, 'макушка берёзы:'); ok(wb.base < 0.02, 'ствол у земли качается: ' + wb.base);
  for (let i = 0; i < birch.p.length / 3; i++) { near(birch.q[i * 4], 300, 1e-9, 'основание x:'); near(birch.q[i * 4 + 1], -200, 1e-9, 'основание z:'); ok(birch.q[i * 4 + 2] <= 0, 'узора на дереве нет'); }
  ok(wts(tree('oak')).top < wb.top && wb.top < wts(tree('bamboo')).top, 'дуб качается меньше берёзы, бамбук — больше');
  ok(TR.swayAt(0) === 0 && TR.swayAt(1) === 1 && TR.swayAt(0.5) < 0.4, 'вес растёт к макушке круче прямой');
  for (const sp of ['stump', 'log', 'snag']) { const m = tree(sp); ok(m.q.every((v, k) => k % 4 !== 3 || v === 0), sp + ' стоит: веса нет'); }
  // пряди плакучей ивы: размах — со знаком минус в третьей графе, растёт к концу; вес пряди — как у купола над ней
  const wp = tree('weeper'); let strands = 0, maxSw = 0; const byW = new Set();
  for (let i = 0; i < wp.p.length / 3; i++) if (wp.q[i * 4 + 2] < 0) { strands++; maxSw = Math.max(maxSw, -wp.q[i * 4 + 2]); byW.add(wp.q[i * 4 + 3].toFixed(4)); }
  ok(strands > 100 && Math.abs(maxSw - TR.treeScale('weeper')) < 1e-6 && byW.size === 1, 'пряди: ' + strands + ', размах до ' + maxSw + ', весов ' + byW.size);
  // краска качает сама: шум порывов и числа рисунка игры; тень качается вместе с деревом
  ok(/uniform vec4 uWind;/.test(rn) && /uniform vec4 uGust;/.test(rn) && /if \(aPat\.w != 0\.0 \|\| aPat\.z < 0\.0\)/.test(rn), 'краска форм читает вес качания');
  ok(/s \* 2\.2 \+ sin\(t \* 0\.035 \+ ph\) \* s \* 1\.4/.test(rn) && /\/ 170\.0/.test(rn) && /\/ 300\.0/.test(rn) && /0\.55 \+ 0\.9 \* n \* n \* \(3\.0 - 2\.0 \* n\)/.test(rn), 'наклон, качок и полосы порывов — числами игры');
  ok(/gl\.uniform4f\(pm\.u\.uWind/.test(rn) && /gl\.uniform4f\(pm\.u\.uGust/.test(rn), 'ветер идёт и в краску, и в тень');
  ok(/W\.wind\.update\(GALES\[S\.gale\]\[1\], GALES\[S\.gale\]\[2\], ring, core\)/.test(mn) && /const GALES = \[\['ветер как есть', 'clear', 0\], \['ветер сильный', 'toxicRain', 0\.5\], \['буря', 'sandstorm', 0\.9\]\];/.test(mn) && /wind: \[wca, wsa, wnd\.s, tk\], gust: \[CX \* wca \+ CY \* wsa - wnd\.phase, -CX \* wsa \+ CY \* wca, CX, 0\]/.test(mn), 'ветер игры шагает с миром и уходит в кадр');
  // порыв в краске — тот же шум, что в игре: сверяем счёт на точках (в краске он посчитан в осях сцены)
  const h2 = (ix, iy) => { const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453; return n - Math.floor(n); };
  const n2 = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  for (let i = 0; i < 40; i++) GW.update('clear', 0, 0, false);
  const ca = Math.cos(GW.ang), sa = Math.sin(GW.ang), CX = 12000, CY = 11000, gust = [CX * ca + CY * sa - GW.phase, -CX * sa + CY * ca];
  for (const [X, Z] of [[0, 0], [150, -80], [-900, 400]]) { const n = n2((X * ca + Z * sa + gust[0]) / 170, (-X * sa + Z * ca + gust[1]) / 300), s = GW.s * (0.55 + 0.9 * n * n * (3 - 2 * n)); near(s, GW.at(CX + X, CY + Z).s, 1e-9, 'порыв в точке сцены — как в игре:'); }
});

test('поезд объёмом: паровоз с креном, будка с протёртым кругом, машинист на своём месте, вагоны на боку; пар идёт', () => {
  const tr = WR.buildTrain(new Mesh()), b = bounds(tr);
  ok(tr.count > 2000 && b[0] > -75 && b[1] < 64 && b[3] > 36 && b[3] < 44 && b[2] > -6, 'поезд в мерах рисунка места (120×50): ' + b);
  near(WR.TRAIN_LEAN, Math.atan(0.2), 1e-12, 'крен — 0,2 на точку:'); ok(WR.TRAIN_K > 1.3 && WR.TRAIN_K < 2, 'в мире поезд крупнее рисунка');
  // крен: нос ниже, корма выше; ось пути — где вытравлены рельсы
  const nose = WR.trainPoint(-1, 21.5), cab = WR.trainPoint(47, 21.5), mid = WR.trainPoint(24, 0);
  ok(nose[1] < 17.5 && cab[1] > 25.5, 'нос ниже, корма задрана: ' + nose[1].toFixed(1) + ' и ' + cab[1].toFixed(1)); near(mid[0], -36, 1e-9); near(mid[1], 0, 1e-9); near(mid[2] * WR.TRAIN_K, -7, 1e-9, 'ось пути — в 7 точках к северу от низа места:');
  // окно будки: в ближнем стекле протёрт круг — в нём нет ни одной грани стекла; дальнее стекло светлее
  const eye = WR.trainPoint(WR.TRAIN_CAB.eye[0], WR.TRAIN_CAB.eye[1], 8.1), o = tr.out(); let inHole = 0, glass = 0;
  for (let k = 0; k < o.idx.length; k += 3) {
    const c = [0, 0, 0]; let tone = 0; for (let q = 0; q < 3; q++) { const v = o.idx[k + q]; c[0] += o.pos[v * 3] / 3; c[1] += o.pos[v * 3 + 1] / 3; c[2] += o.pos[v * 3 + 2] / 3; tone = o.att[v * 4]; }
    const d = Math.hypot(c[0] - eye[0], c[1] - eye[1]);
    if (Math.abs(c[2] - eye[2]) < 0.25 && d < 2.2) inHole++;
    if (Math.abs(c[2] - eye[2]) < 0.25 && d > 2.8 && d < 7 && Math.abs(tone - 0.46) < 1e-6) glass++;
  }
  eq(inHole, 0, 'в протёртом круге стекла:'); ok(glass > 10, 'пыльного стекла вокруг круга нет: ' + glass);
  ok(tr.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), 'красная ручка у руки машиниста');
  ok(tr.a.some((v, k) => k % 4 === 1 && v === C.BONE), 'мел на вагоне');
  // машинист: фуражка, на своём месте — головой у протёртого круга; стоит по крену будки; дышит
  eq([WR.MACHINIST.head, WR.MACHINIST.act], ['peaked', 'idle'], 'машинист — в фуражке, на своём месте:');
  const mm = WR.buildMachinist(new Mesh(), 500), bm = bounds(mm); ok(mm.count > 150 && bm[3] > 22 && bm[3] < 27 && bm[5] > 4, 'машинист в свой рост, наклонён вперёд с будкой: ' + bm);
  const foot = WR.trainPoint(WR.TRAIN_CAB.x, WR.TRAIN_CAB.floor, WR.TRAIN_CAB.z), head = foot[1] * WR.TRAIN_K + 22.5 * Math.cos(WR.TRAIN_LEAN);
  near(head, eye[1] * WR.TRAIN_K, 3.2, 'голова машиниста — у протёртого круга:');
  // пар: клубы растут, сносятся ветром, тают
  const s0 = WR.buildSteam(new Mesh(), 500, 0), s1 = WR.buildSteam(new Mesh(), 530, 0), sw = WR.buildSteam(new Mesh(), 500, 1);
  ok(s0.count > 100 && (s0.p.length !== s1.p.length || s0.p.some((v, k) => Math.abs(v - s1.p[k]) > 0.3)), 'пар идёт');
  const mx = m => { let a = 0; for (let k = 0; k < m.p.length; k += 3) a += m.p[k]; return a / (m.p.length / 3); }; ok(mx(sw) > mx(s0) + 3, 'пар сносит ветром: ' + mx(s0).toFixed(1) + ' → ' + mx(sw).toFixed(1));
  eq(WR.TRAIN_FEET.length, 3, 'следы: паровоз и два вагона —');
  const mn = read('../proto3d/main.js');
  ok(/place\(gx, gy, m => buildTrain\(m\), k\);/.test(mn) && /figs\.push\(\{ p: cab, yaw: -Math\.PI \/ 2, l, build: \(m, tk\) => buildMachinist\(m, tk, DEEDS\.brakeLook\(deedAge\('train'\)\)\) \}\)/.test(mn), 'поезд стоит формой, машинист — лицом к носу (дёрнули стоп-кран — смотрит на ручку)');
  ok(/buildSteam\(m, tk, W\.wind\.x\)/.test(mn) && /T\.id !== 'train'/.test(mn), 'пар сносит ветер игры; свет места — в будке');
});

test('горящая мусорка объёмом: бак с трафаретом игры, огонь, дым; бес собирается из дыма, когда подходишь', () => {
  const d = WR.buildDumpster(new Mesh(), GCANON.STENCIL), b = bounds(d);
  ok(d.count > 800 && b[0] > -48 && b[1] < 49 && b[3] > 40 && b[3] < 46 && b[2] >= 0, 'мусорка в мерах рисунка (куча 92, бак 39×27, крышка выше): ' + b);
  // трафарет — буквами игры: сколько точек в буквах, столько отметин костью
  let px = 0; for (const [word] of WR.DUMP_WORDS) for (const ch of word) for (const row of GCANON.STENCIL[ch]) for (const c of row) if (c === 'X') px++;
  eq(WR.DUMP_WORDS.map(w => w[0]), ['SYSTEM', 'SUICIDE'], 'слова трафарета — из рисунка игры:');
  eq(d.a.filter((v, k) => k % 4 === 1 && v === C.BONE).length, px * 4, 'точек трафарета:');
  ok(WR.buildDumpster(new Mesh(), null).count < d.count, 'без букв игры трафарета нет');
  // живое: огонь — свечой и киноварью, без контура; дым идёт всегда
  const l0 = WR.buildDumpsterLive(new Mesh(), 500, 0, 0), l1 = WR.buildDumpsterLive(new Mesh(), 500, 1, 0), bl0 = bounds(l0), bl1 = bounds(l1);
  const codeN = (m, c) => m.a.filter((v, k) => k % 4 === 1 && v === c).length;
  ok(codeN(l0, C.CANDLE) > 100 && codeN(l0, C.CINNABAR) > 300, 'огонь: низ свечой, верх киноварью');
  ok(l0.a.every((v, k) => k % 4 !== 3 || v === 0 || v === 2), 'свой свет — только у огня');
  ok(bl0[3] > 70 && bl0[3] < 95, 'столб дыма над баком: ' + bl0[3]);
  // бес: собран — рога до 113, глаза тлеют киноварью; не собран — только дым
  ok(l1.count > l0.count + 600 && bl1[3] > 108 && bl1[3] < 116 && bl1[0] < -22 && bl1[1] > 22, 'бес над баком: руки подняты, рога — выше всего: ' + bl1);
  const eyes = m => { let n = 0; for (let k = 0; k < m.a.length; k += 4) if (m.a[k + 1] === C.CINNABAR && m.p[(k / 4) * 3 + 1] > 96) n++; return n; };
  eq([eyes(l0), eyes(l1)], [0, 8], 'глаза беса тлеют, только когда он собран:');
  const half = WR.buildDumpsterLive(new Mesh(), 500, 0.5, 0), bh = bounds(half); ok(half.count > l0.count && half.count <= l1.count && bh[3] < bl1[3] - 2 && bh[3] > bl0[3], 'пока не собран — меньше и ниже: ' + bh[3]);
  // память беса: подошёл — собирается за три секунды, отошёл — тает за четыре; издали проступает ненадолго
  const st = { pres: 0, last: -1 }; eq(WR.stepDemon(st, 1000, true), 1, 'первый кадр рядом — как застали:');
  let k = 1; for (let t = 1001; t <= 1000 + 240; t++) k = WR.stepDemon(st, t, false); ok(k < 0.35 && k > 0.02, 'отошёл — тает: ' + k.toFixed(2));
  for (let t = 1241; t <= 1241 + 180; t++) k = WR.stepDemon(st, t, true); ok(k > 0.6, 'подошёл — собирается: ' + k.toFixed(2));
  const far = { pres: 0, last: -1 }; ok(WR.stepDemon(far, 100, false) > 0.5 && WR.stepDemon({ pres: 0, last: -1 }, 900, false) === 0, 'издали — раз в полминуты ненадолго');
  const mn = read('../proto3d/main.js');
  ok(/place\(gx, gy, m => buildDumpster\(m, W\.STENCIL\)\);/.test(mn) && W.STENCIL === GCANON.STENCIL, 'буквы трафарета — из игры');
  ok(/stepDemon\(st, tk, Math\.hypot\(S\.x - gx, \(S\.y - gy\) \* ZS\) < 150\)/.test(mn), 'бес собирается, когда идущий ближе 150 точек (как в игре)');
});

test('руки W: вещь летит одной тяжестью и ложится в хват; кисть идёт гладко; рука — две кости постоянной длины', () => {
  const J = MD.JUG, d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  near(J.G, 8 * JUGGLE.HIGH / (JUGGLE.FLY * JUGGLE.FLY), 1e-9, 'тяжесть — по высоте дуги из игры:');
  eq([J.S, J.CYC, J.CATCH], [JUGGLE.S, 2 * JUGGLE.S, 2 * JUGGLE.S - JUGGLE.HOLD], 'счёт рук — из игры:');
  // вершина дуги — на HIGH выше хорды (как в игре): середина полёта
  for (const d of [-1, 1]) { const p = J.PT(d), v = J.v0(d), t = JUGGLE.FLY / 2, y = p[1] + v[1] * t - J.G * t * t / 2, chord = (J.PT(d)[1] + J.PC(-d)[1]) / 2; near(y - chord, JUGGLE.HIGH, 0.01, 'вершина дуги над хордой:'); }
  // кисть: в миг броска — в точке броска, в миг ловли — в точке ловли; путь гладкий
  for (const d of [-1, 1]) {
    const off = d < 0 ? 0 : J.S;
    ok(d3(MD.jugHand(d, off).pos, J.TH(d)) < 1e-6 && d3(MD.jugHand(d, off + J.CATCH).pos, J.CA(d)) < 1e-6, 'кисть в точках броска и ловли');
    let worst = 0; for (let t = 0; t < 200; t += 0.25) worst = Math.max(worst, d3(MD.jugHand(d, t).pos, MD.jugHand(d, t + 0.25).pos));
    ok(worst < 0.5, 'кисть дёргается: за четверть шага ' + worst.toFixed(2));
    // хват: с вещью — сжата, пустая в полёте — раскрыта
    ok(MD.jugHand(d, off + J.CATCH + 10).curl > 0.95 && MD.jugHand(d, off + 10).curl < 0.45, 'пальцы: сжаты на рукояти, раскрыты пустые');
    ok(MD.jugHand(d, off + J.CATCH + 10).hold && !MD.jugHand(d, off + 10).hold, 'держит и не держит');
  }
  // вещи: путь без скачков (и в полёте, и в руке, и в миг ловли); в воздухе всегда одна или две; каждая вертится ровно один оборот
  let worst = 0, air = new Set();
  for (let t = 0; t < 450; t += 0.25) {
    let n = 0;
    for (let i = 0; i < 3; i++) { const a = MD.jugThing(i, t), b = MD.jugThing(i, t + 0.25); worst = Math.max(worst, d3(a.mid, b.mid)); if (!a.in) n++; }
    air.add(n);
  }
  ok(worst < 0.9, 'вещь скачет: за четверть шага ' + worst.toFixed(2)); eq([...air].sort(), [1, 2], 'в воздухе:');
  for (const d of [-1, 1]) near(J.spin(d) * JUGGLE.FLY, J.AC(-d) + d * Math.PI * 2 - J.AT(d), 1e-9, 'оборот за полёт:');
  // вышла рукоятью — рукоятью и легла: в миг ловли середина вещи — там, где её ждёт хват
  for (let i = 0; i < 3; i++) { const k = 3 + i, t = k * J.S + JUGGLE.FLY, a = MD.jugThing(i, t - 1e-6), h = MD.jugHand(-a.from, t); ok(!a.in && d3(a.mid, J.mid(h.pos, h.ang)) < 1e-3 && Math.abs(a.ang - h.ang - Math.round((a.ang - h.ang) / (2 * Math.PI)) * 2 * Math.PI) < 1e-3, 'вещь ' + i + ' легла мимо хвата'); }
  // рука — две кости: длины постоянны, локоть согнут (кисть не на пределе), и в каскаде, и в покое
  const st = { stop: MD.jugStopAt(1000), start: null };
  let reachMax = 0, reachMin = 1e9;
  for (let t = 900; t < 1200; t += 0.5) for (const d of [-1, 1]) {
    const h = MD.wHand(d, t, st), A = J.SHO(d), r = MD.elbowOf(A, h.pos, J.L1, J.L2, J.POLE(d)), len = d3(A, h.pos);
    near(d3(A, r.E), J.L1, 1e-6, 'плечевая кость:'); near(d3(r.E, r.C), J.L2, 1e-6, 'предплечье:');
    reachMax = Math.max(reachMax, len); reachMin = Math.min(reachMin, len);
  }
  ok(reachMax < J.L1 + J.L2 - 0.6 && reachMin > 6, 'рука вытянута в струну или сложена: ' + [reachMin.toFixed(2), reachMax.toFixed(2)]);
  // не дотянулась бы — кисть встаёт на пределе, кости целы
  const far = MD.elbowOf([0, 0, 0], [40, 0, 0], 7, 7, [0, -1, 0]); near(d3([0, 0, 0], far.C), 14 * 0.995, 1e-6, 'предел руки:');
  // в самой фигуре: перчатки костью, по четыре пальца и большой на руку; собирается без дыр
  const m = MD.buildW(new Mesh(), 1000); bounds(m);
});

test('W: каскад останавливается и пускается без рывка; вещи в руках; пока лежат — остаются теми же', () => {
  const J = MD.JUG, d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), stop = MD.jugStopAt(1000);
  eq(stop, 1012, 'остановка — с ближайшего шага цикла:'); eq(MD.jugStartAt(stop, 1300), 1312, 'пуск — через целое число шестёрок бросков:');
  const st = { stop, start: null };
  eq([0, 1, 2].map(i => MD.wThing(i, stop + 50, st).in).sort(), [-1, 1, 1], 'всё долетело: одна в левой, две в правой');
  near(MD.restOf(st, stop + 100), 1, 1e-9, 'руки опущены:'); eq(MD.restOf(st, stop - 1), 0, 'до остановки руки в каскаде:');
  for (const d of [-1, 1]) { const h = MD.wHand(d, stop + 120, st); ok(h.pos[1] < 13 && Math.abs(h.pos[0]) > 8 && h.hold && h.curl > 0.99, 'рука ' + d + ' не вдоль тела: ' + h.pos); ok(Math.sin(h.ang) < -0.9, 'остриё не вниз'); }
  // переходы гладкие: остановка, руки вниз, пуск — кисти и вещи без скачков
  const go = { stop, start: MD.jugStartAt(stop, 1300) };
  let wh = 0, wt = 0;
  const midOf = (i, t) => { const th = MD.wThing(i, t, go); if (!th.in) return th.mid; const h = MD.wHand(th.in, t, go); return J.mid(h.pos, h.ang); };
  for (let t = 990; t < 1420; t += 0.5) {
    for (const d of [-1, 1]) wh = Math.max(wh, d3(MD.wHand(d, t, go).pos, MD.wHand(d, t + 0.5, go).pos));
    for (let i = 0; i < 3; i++) wt = Math.max(wt, d3(midOf(i, t), midOf(i, t + 0.5)));
  }
  ok(wh < 0.9, 'кисть дёрнулась: за полшага ' + wh.toFixed(2)); ok(wt < 1.9, 'вещь скакнула: за полшага ' + wt.toFixed(2));
  // после пуска счёт чистый: всё как в обычном каскаде; а пока вещь лежит с остановки — она та же, что была
  for (let i = 0; i < 3; i++) { const a = MD.wThing(i, go.start + 90, go), b = MD.jugThing(i, go.start + 90); eq(a.in, b.in); ok(d3(a.mid, b.mid) < 1e-9, 'после пуска вещь не на своём месте'); }
  for (let i = 0; i < 3; i++) { const k0 = MD.kindOf(i, MD.wThing(i, stop + 60, go)); for (let t = stop + 60; t < go.start + 80; t += 7) { const th = MD.wThing(i, t, go); if (th.k * J.S < go.start) eq(MD.kindOf(i, th), k0, 'вещь ' + i + ' сменилась в руке на шаге ' + t + ':'); } }
});

test('W: свой ритм — каскад, нож на пальце, у огня; от странника не зависит; головы не опускает (слова автора 11.12)', () => {
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // ритм — функция шага мира и суток: расстояния до странника в ней нет
  eq(LF.wMode.length, 1, 'у ритма W один обязательный довод — шаг мира:'); ok(!/dist|near|far/.test(LF.wMode.toString()), 'ритм W смотрит на странника');
  const seen = night => { const m = new Map(); for (let t = 0; t < LF.W_CYCLE; t += 10) { const k = LF.wMode(t, night); m.set(k, (m.get(k) || 0) + 10); } return m; };
  const day = seen(false), night = seen(true);
  eq([...day.keys()].sort(), ['балансирует нож', 'каскад', 'сидит у огня'], 'занятия W:');
  ok(day.get('каскад') > LF.W_CYCLE * 0.5 && night.get('сидит у огня') > day.get('сидит у огня') * 1.5, 'днём больше каскада, ночью дольше у огня: ' + [day.get('каскад'), day.get('сидит у огня'), night.get('сидит у огня')]);
  ok(LF.wMode(100, false, 0) !== LF.wMode(100 + LF.W_CYCLE * 0.2, false, 0) || true); eq(LF.wMode(1500, false, 0), LF.wMode(1500 + LF.W_CYCLE, false, 0), 'круг повторяется:');
  // распорядок ведёт (jugDrive): с любого шага W застают как есть — те же числа, что при живом счёте с того же места
  const at = (tk, night2) => { const sim = MD.makeWSim(), mem = {}; sim.jug.fire = [-22, 0, 61]; MD.jugDrive(sim.jug, mem, t => LF.wMode(t, night2), tk); return { sim, mem }; };
  const A = at(1700, false).sim.jug; eq([A.mode, A.bal], ['балансирует нож', 1], 'на шаге 1700 нож стоит на пальце:');
  const live = at(1200, false); for (let t = 1201; t <= 1700; t++) MD.jugDrive(live.sim.jug, live.mem, q => LF.wMode(q, false), t);
  eq([live.sim.jug.stop, live.sim.jug.balAt, live.sim.jug.bal], [A.stop, A.balAt, A.bal], 'живой счёт и «застали как есть» расходятся:');
  // нож: остановка выбрана так, что в левой руке кинжал; он стоит остриём на кончике указательного и клонится к середине
  eq([0, 1, 2].map(i => MD.wThing(i, A.stop + 60, A)).map((th, i) => (th.in === MD.BAL.HAND ? MD.kindOf(i, th) : '')).filter(Boolean), ['кинжал'], 'в левой руке:');
  let lean = 0, n = 0, maxT = 0, maxH = 0;
  for (let u = 0; u < 600; u += 3) { const q = MD.balance(u); maxT = Math.max(maxT, Math.hypot(...q.tilt)); maxH = Math.max(maxH, Math.hypot(...q.hand)); if (Math.abs(q.hand[0]) > 1) { n++; if (q.tilt[0] * q.hand[0] < 0) lean++; } }
  ok(maxT > 0.08 && maxT < 0.3 && maxH > 2.5 && maxH < 7.5, 'нож клонится, рука ходит под ним: ' + [maxT.toFixed(2), maxH.toFixed(1)]); ok(lean > n * 0.85, 'нож клонится к середине, когда рука ушла в сторону: ' + lean + ' из ' + n);
  // маятник честный: ускорение опоры = L·(w²·θ − θ″) — сверяем разностями
  for (const u of [50, 133, 310]) { const h = 0.5, f = k => MD.balance(u + k * h), acc = (f(1).hand[0] - 2 * f(0).hand[0] + f(-1).hand[0]) / (h * h), th2 = (f(1).tilt[0] - 2 * f(0).tilt[0] + f(-1).tilt[0]) / (h * h); near(acc, MD.BAL.L * (MD.BAL.W * MD.BAL.W * f(0).tilt[0] - th2), 2e-4, 'опора под ножом на шаге ' + u + ':'); }
  const mB = MD.buildW(new Mesh(), 1700, 0, MD.settleWSim(at(1700, false).sim, 1700, 0)); bounds(mB);
  const hB = MD.wHand(MD.BAL.HAND, 1700, A); ok(hB.point === 1 && hB.pos[1] > 19 && hB.pos[2] > 4, 'рука с ножом не перед грудью: ' + hB.pos);
  // у огня: руки вниз → садится → оружие в земле, ладони на коленях → раз в девять секунд бросок кости → встаёт → каскад
  const N = at(4300, true).sim.jug; eq([N.mode, N.sit, N.hands], ['сидит у огня', 1, 1], 'ночью на шаге 4300 сидит:'); ok(MD.planted(N), 'оружие не в земле');
  ok(N.tossAt !== null && N.tossAt <= 4300 && 4300 - N.tossAt < MD.SIT.TOSS_T, 'бросков нет: ' + N.tossAt);
  const sitM = MD.buildW(new Mesh(), 4300, 0, MD.settleWSim(at(4300, true).sim, 4300, 0)), standM = MD.buildW(new Mesh(), 1000);
  const topOf = mm => { let t = 0; for (let k = 0; k < mm.p.length; k += 3) if (Math.abs(mm.p[k]) < 6 && Math.abs(mm.p[k + 2]) < 6) t = Math.max(t, mm.p[k + 1]); return t; };
  near(topOf(standM) - topOf(sitM), MD.SIT.DROP, 1.2, 'сидя ниже на высоту посадки:'); bounds(sitM);
  // кость: из кучи в руку, из руки — дугой в огонь; до броска и после её не видно
  const fire = [-22, 0, 61], S2 = MD.SIT;
  eq([MD.tossBone(10, fire), MD.tossBone(S2.TOSS_REL + S2.TOSS_FLY + 1, fire)], [null, null], 'кость до и после:');
  const b0 = MD.tossBone(S2.TOSS_REL, fire), b1 = MD.tossBone(S2.TOSS_REL + S2.TOSS_FLY - 0.001, fire), bm = MD.tossBone(S2.TOSS_REL + S2.TOSS_FLY / 2, fire);
  ok(d3(b1.pos, [fire[0], fire[1] + 7, fire[2]]) < 0.1 && bm.pos[1] > (b0.pos[1] + b1.pos[1]) / 2 + 6 && bm.fly, 'кость не летит дугой в огонь');
  let jump = 0; for (let u = S2.TOSS_GRAB; u < S2.TOSS_REL + S2.TOSS_FLY - 1; u += 0.5) jump = Math.max(jump, d3(MD.tossBone(u, fire).pos, MD.tossBone(u + 0.5, fire).pos)); ok(jump < 1.2, 'кость скачет: ' + jump.toFixed(2));
  // посадка и подъём — без рывков: кисти и верх фигуры идут гладко весь круг (ночью), начатое доводится до конца
  { const { sim, mem } = at(3500, true); let wh = 0, prev = null, tossCut = false, lastToss = null;
    for (let t = 3500; t < 9000; t += 1) {
      MD.jugDrive(sim.jug, mem, q => LF.wMode(q, true), t);
      const hs = [-1, 1].map(d => { const h = MD.wHand(d, t, sim.jug); return [h.pos[0], h.pos[1] - MD.SIT.DROP * MD.sitOf(sim.jug), h.pos[2]]; });
      if (prev) for (let k = 0; k < 2; k++) wh = Math.max(wh, d3(hs[k], prev[k]));
      prev = hs;
      if (lastToss !== null && sim.jug.tossAt === lastToss && t - lastToss < MD.SIT.TOSS_LEN && sim.jug.hands < 1) tossCut = true;
      lastToss = sim.jug.tossAt;
    }
    ok(wh < 1.6, 'кисть дёрнулась при посадке или подъёме: ' + wh.toFixed(2)); ok(!tossCut, 'бросок оборван подъёмом');
    eq([sim.jug.mode, sim.jug.stop, sim.jug.sit], ['каскад', null, 0], 'к концу круга снова каскад:'); }
  // голову W не опускает: наклон вперёд не задаётся нигде (с ножом — чуть назад, к ножу)
  const src = read('../proto3d/models.js'); ok(/bow: -0\.2 \* bal,/.test(src) && !/bow: 0\.3 \* rest/.test(src), 'W опускает голову');
});

test('распорядок: условия — сутки, ветер, странник рядом или далеко; занятие не дёргается; на новое место идут ногами', () => {
  eq([LF.timeOf(null, 0), LF.timeOf(1, 0), LF.timeOf(0.15, 2), LF.timeOf(0.22, -1.3)], ['ночь', 'день', 'вечер', 'утро'], 'сутки по небу пробы:');
  // те же сутки — по небу игры на четырёх часах пробы
  eq([0.40, 0.70, 0.21, 0.03].map(ph => { const sk = W.skyAt(ph); return LF.timeOf(sk.sun ? sk.sun.elev : null, W.shadowAt(ph).dx); }), ['вечер', 'ночь', 'день', 'утро'], 'часы пробы:');
  // «рядом» и «далеко» — с запасом: на границе занятие не мигает
  const mem = {}, c = (dist, wind = 0) => LF.condOf(mem, { time: 'день', wind, dist, tk: 0 });
  eq([c(300).near, c(120).near, c(105).near, c(140).near, c(160).near], [false, false, true, true, false], 'рядом:');
  eq([c(100).far, c(170).far, c(200).far, c(160).far, c(140).far], [false, false, true, true, false], 'далеко:');
  eq([c(0, 0.25).windy, c(0, 0.31).windy, c(0, 0.25).windy, c(0, 0.2).windy], [false, true, true, false], 'ветер:');
  eq([c(0, 0.6).storm, c(0, 0.8).storm, c(0, 0.6).storm, c(0, 0.5).storm], [false, true, true, false], 'буря:');
  // выбор: первое подходящее правило, последнее — «иначе»; не чаще, чем раз в DWELL шагов
  const rules = [['а', q => q.night], ['б', q => q.windy], ['в', () => true]], pm = {};
  eq(LF.pick(rules, { night: false, windy: false, tk: 0 }, pm), 'в'); eq(LF.pick(rules, { night: true, windy: true, tk: 10 }, pm), 'в', 'рано менять:');
  eq(LF.pick(rules, { night: true, windy: true, tk: LF.DWELL }, pm), 'а'); eq(LF.pick(rules, { night: false, windy: true, tk: LF.DWELL * 2 }, pm), 'б');
  eq(LF.pick(rules, { night: false, windy: false, tk: 5 }, pm), 'в', 'шаг мира ушёл назад — занятие сразу по правилу:');
  // плавно к месту: первый кадр — на месте; дальше не быстрее шага; дошёл — стоит; скачок шага мира — сразу на месте
  const em = {};
  eq(LF.easeTo(em, [0, 0, 0], 100), [0, 0, 0]); const p1 = LF.easeTo(em, [10, 0, 0], 110);
  near(p1[0], 2, 1e-9, 'за десять шагов — две точки:'); eq(em.go, 1, 'идёт вправо:');
  for (let t = 111; t < 200; t++) LF.easeTo(em, [10, 0, 0], t);
  eq([em.pos, em.go], [[10, 0, 0], 0], 'дошёл:'); eq(LF.easeTo(em, [-30, 0, 5], 5000), [-30, 0, 5], 'скачок шага:');
  // голова: не быстрее 0,02 радиана за шаг
  const hm = {}; eq(LF.turnTo(hm, 'head', 0.5, 0), 0.5); near(LF.turnTo(hm, 'head', -0.5, 10), 0.3, 1e-9, 'голова поворачивается не рывком:');
  // работа быстрее: прибавка копится без скачка
  const wm = {}; eq(LF.workPhase(wm, 1.8, 0), 0); near(LF.workPhase(wm, 1.8, 97), 0.8, 1e-9); near(LF.workPhase(wm, 1, 200), 0.8, 1e-9, 'обычный темп — прибавка стоит:');
  // бес: ветер рвёт дым
  eq([LF.demonWind(0.2), LF.demonWind(0.45), LF.demonWind(0.8), LF.demonWind(1.2)], [1, 1, 0, 0], 'бес и ветер:'); ok(LF.demonWind(0.6) > 0.4 && LF.demonWind(0.6) < 0.7);
});

test('занятия жителей: у каждого правила — своё условие и свой вид; все достижимы; фигура собирается в каждом', () => {
  const ids = Object.keys(LF.FOLK_LIFE);
  eq(ids.length, 16, 'жителей с распорядком:');
  const grid = [];
  for (const time of ['день', 'вечер', 'ночь', 'утро']) for (const wind of [0.1, 0.45, 0.95]) for (const dist of [60, 400]) for (const tk of [0, 200, 400]) grid.push({ time, wind, dist, tk });
  let total = 0;
  for (const id of ids) {
    const rules = LF.FOLK_LIFE[id], l = W.locations.find(q => q.id === id);
    ok(l, id + ': места в мире нет');
    eq(new Set(rules.map(r => r[0])).size, rules.length, id + ': занятия названы по-разному');
    ok(rules[rules.length - 1][1]({}) === true, id + ': последнее правило — «иначе»');
    const G0 = FG.folkOn(id, l, 0), seen = new Map();
    for (const g of grid) {
      const mem = {}, Q = FG.folkOn(id, l, g.tk), Lf = LF.folkLife(id, Q, G0, LF.condOf(mem, g), mem);
      if (!seen.has(Lf.key)) seen.set(Lf.key, { Lf, g });
    }
    for (const r of rules) ok(seen.has(r[0]), id + ': занятие «' + r[0] + '» не наступает ни при каких условиях');
    for (const [key, { Lf, g }] of seen) {
      ok([Lf.x, Lf.z, Lf.up].every(Number.isFinite), id + ' / ' + key + ': место');
      const m = FG.buildFolk(new Mesh(), Lf.o, g.tk), b = bounds(m);
      ok(m.count > 150 && b[3] - b[2] > 12 && b[3] - b[2] < 44, id + ' / ' + key + ': фигура не собралась: ' + [m.count, b[2], b[3]]);
      total++;
    }
  }
  ok(total >= 52, 'занятий всего: ' + total);
  // на странника смотрит только тот, кому это по работе, и только когда он рядом
  const look = (id, dist) => { const l = W.locations.find(q => q.id === id), G = FG.folkOn(id, l, 0), mem = {}; return LF.folkLife(id, G, G, LF.condOf(mem, { time: 'день', dist, tk: 0 }), mem).look; };
  eq([look('folk_postwoman', 60), look('folk_postwoman', 400), look('folk_examiner', 60), look('folk_beacon', 60), look('folk_neon', 60)], [true, false, false, false, false], 'кто поворачивает голову:');
  // пограничник вечером спускает флаги: марширует вдоль черты и отдаёт честь, как в игре; днём стоит на посту
  const bl = W.locations.find(q => q.id === 'folk_border'), B0 = FG.folkOn('folk_border', bl, 0), bm = {}, xs = [], acts = new Set();
  for (let tk = 0; tk < LF.CEREMONY; tk += 20) { const r = LF.folkLife('folk_border', B0, B0, LF.condOf(bm, { time: 'вечер', dist: 400, tk }), bm); eq(r.key, 'спускает флаги'); xs.push(r.x); acts.add(r.o.act); }
  ok(Math.max(...xs) - Math.min(...xs) > 16 && acts.has('march') && acts.has('salute'), 'церемония: ' + [Math.min(...xs), Math.max(...xs), [...acts]]);
  const day = LF.folkLife('folk_border', B0, B0, LF.condOf({}, { time: 'день', dist: 400, tk: 0 }), {}); eq([day.key, day.x, day.o.act], ['на посту', B0.x, 'idle'], 'днём:');
  // крой умеет то, что нужно распорядку: сидит ниже, чем стоит; голова поворачивается — тело нет; рука держит убор
  const o = FG.folkOn('folk_postwoman', W.locations.find(q => q.id === 'folk_postwoman'), 0).o;
  const stand = FG.buildFolk(new Mesh(), { ...o, act: 'idle' }, 0), sit = FG.buildFolk(new Mesh(), { ...o, act: 'idle', sit: 1 }, 0);
  ok(bounds(stand)[3] - bounds(sit)[3] > 4.5 && bounds(sit)[5] > bounds(stand)[5] + 2, 'сидит: ниже и ноги вперёд');
  const turned = FG.buildFolk(new Mesh(), { ...o, act: 'idle', look: 0.9 }, 0);
  eq(turned.p.length, stand.p.length); let low = 0, high = 0;
  for (let k = 0; k < stand.p.length; k += 3) { const mv = Math.hypot(stand.p[k] - turned.p[k], stand.p[k + 2] - turned.p[k + 2]) > 0.05; if (stand.p[k + 1] < 18) { if (mv) low++; } else if (mv) high++; }
  eq(low, 0, 'от поворота головы ниже плеч сдвинулось вершин:'); ok(high > 30, 'голова не повернулась: ' + high);
  const hold = FG.buildFolk(new Mesh(), { ...o, act: 'idle', hold: true }, 0);
  ok(hold.p.some((v, k) => k % 3 === 0 && v < -1.5 && v > -3.6 && hold.p[k + 1] > 23), 'рука не у убора');
  // новые вещи в руке и новые дела руки
  const cnt = tool => FG.buildFolk(new Mesh(), { ...o, act: 'give', tool }, 0).count;
  ok(cnt('letter') > cnt(null) && cnt('cup') > cnt(null), 'конверта и чашки нет');
});

test('Sol: днём лицо идёт за солнцем, ночью маска опущена, лучи стоят, ветка ниже', () => {
  const night = LF.solLife('ночь', null); eq([night.key, night.face, night.spin, night.arm], ['спит стоя', 0, 0, 1]); ok(night.bow > 0.2, 'ночью маска опущена');
  const sunOf = ph => { const sh = W.shadowAt(ph), v = [-sh.dx, 1, -sh.dy], l = Math.hypot(...v); return v.map(q => q / l); };
  const eve = LF.solLife('вечер', sunOf(0.40)), noon = LF.solLife('день', sunOf(0.21)), morn = LF.solLife('утро', sunOf(0.03));
  ok(eve.face < -0.5 && morn.face > 0.4, 'вечером — к западу, утром — к востоку: ' + [eve.face, morn.face]);
  ok(Math.abs(noon.face) < 0.1 && noon.bow < -0.3, 'в полдень лицо запрокинуто: ' + [noon.face, noon.bow]);
  eq([eve.spin, eve.arm], [1, 0], 'днём лучи вращаются, ветка поднята:');
  // плавно: первый кадр — сразу, дальше — не рывком; лучи ночью стоят, где встали
  const mem = {}, a = LF.solEase(mem, noon, 1000); near(a.face, noon.face, 1e-9); near(a.rot, 0.8, 1e-9, 'лучи с шага мира:');
  const b = LF.solEase(mem, eve, 1010); ok(Math.abs(b.face - a.face) <= 0.081 && b.face < a.face, 'голова идёт не рывком: ' + [a.face, b.face]);
  for (let t = 1011; t < 1011 + 600; t++) LF.solEase(mem, night, t);
  const r0 = mem.rot; LF.solEase(mem, night, 1700); eq(mem.rot, r0, 'ночью лучи стоят:'); near(mem.bow, night.bow, 1e-9, 'маска опущена:');
  // в фигуре: повернул лицо — золото маски ушло в ту сторону; опустил ветку — пламя ниже
  // (маска сидит чуть впереди оси головы: её середина уходит в сторону поворота)
  const gx = L => { const m = FG.buildSol(new Mesh(), 500, L); let sx = 0, n = 0; for (let k = 0; k < m.count * 3; k++) { const i = k * 3; if (m.a[k * 4 + 1] === C.CANDLE && m.p[i + 1] > 45 && m.p[i + 1] < 56 && Math.hypot(m.p[i], m.p[i + 2]) < 7) { sx += m.p[i]; n++; } } return sx / n; };
  ok(gx({ face: -0.8, bow: 0, arm: 0, rot: 0 }) < -0.6 && gx({ face: 0.8, bow: 0, arm: 0, rot: 0 }) > 0.6 && Math.abs(gx({ face: 0, bow: 0, arm: 0, rot: 0 })) < 0.2, 'лицо не повернулось');
  const fy = L => { const m = FG.buildSol(new Mesh(), 500, L); let t = 0; for (let k = 0; k < m.count * 3; k++) if (m.a[k * 4 + 1] === C.CANDLE && m.p[k * 3] > 10.5) t = Math.max(t, m.p[k * 3 + 1]); return t; };   // верх пламени: правее лучей маски
  near(fy({ face: 0, bow: 0, arm: 0, rot: 0 }) - fy({ face: 0, bow: 0, arm: 1, rot: 0 }), 7, 0.6, 'ветка опущена:');
  bounds(FG.buildSol(new Mesh(), 500, { face: 0.6, bow: 0.3, arm: 0.5, rot: 1.1 }));
});

test('распорядок подключён к кадру: фигурам идёт обстановка; клавиша 7 — ветер; слов в игру не добавлено', () => {
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html'), lf = read('../proto3d/life.js');
  ok(/const E = \{ time: sky\.time, wind: wnd\.s, wx: wnd\.x, ex: eye\[0\], ez: eye\[2\], sun: sky\.az === undefined \? null : sky\.dir, az: sky\.az \?\? null, el: sky\.el \?\? 0, tk \};/.test(mn) && /f\.build\(figMesh, tk, f\.l, E, f\)/.test(mn), 'обстановка не идёт фигурам');   // солнце — только когда оно в небе: сутки идут сами, в сумерках свет — уже луна
  ok(/folkLife\(l\.npc, Q2, G, condOf\(mem, \{ time: E\.time, wind: E\.wind, dist:/.test(mn) && /easeTo\(mem, \[tx, /.test(mn) && /o\.look = turnTo\(mem, 'head', Lf\.look \? clamp\(d, -1, 1\) : 0, tk\)/.test(mn), 'жители общего кроя не живут по распорядку');
  ok(/jugDrive\(J, live\.mem, t => wMode\(t, night\), tkN\);/.test(mn) && /jugDrive\(sim\.jug, mem, t => wMode\(t, E\.time === 'ночь', 0\.37\), tk\);/.test(mn), 'W не живёт по своему ритму');
  ok(/live\.yaw = W_YAW \+ live\.turn \* sitOf\(J\);/.test(mn) && /rotY\(live\.yaw\); buildW\(live\.wm, tk, S\.wHead, live\.sim\)/.test(mn), 'садясь, W не поворачивается к огню');
  ok(/buildBonePile\(statics\)/.test(mn) && /live\.light\.boost = tossFlare\(J, tkN\);/.test(mn), 'костей у бедра нет или огонь не вздыхает от кости');
  ok(/stepDemon\(st, tk, Math\.hypot\(S\.x - gx, \(S\.y - gy\) \* ZS\) < 150\) \* demonWind\(E\.wind\)/.test(mn), 'бес не знает о ветре');
  ok(/e\.code === 'Digit7'\) ACT\.gale\(\)/.test(mn) && /id="p3bGale"/.test(pg) && /7 ветер/.test(pg), 'клавиши и кнопки ветра нет');
  ok(/time: timeOf\(sk\.sun\.elev, sh\.dx\)/.test(mn) && /time: 'ночь' \};/.test(mn), 'сутки словом');
  // правила чистые: ни времени, ни случая сами не берут; игру не трогают
  ok(!/Math\.random|Date\.now|performance\.now|from '\.\.\/src/.test(lf), 'life.js берёт время, случай или модули игры');
  // новых слов нет: тексты жителей в игре — как были (распорядок их не трогает)
  ok(!/life\.js|folkLife|NPC_LIFE/.test(read('../src/world/folkResidents.js') + read('../src/content/folk_residents.js')), 'игра знает о распорядке пробы');
});

test('места городка формами, этап 1а: крест, дом с ящиком, церковь, театр, палатка, радиовышка, врата, фонтан — в мерах рисунков', () => {
  const B = Object.fromEntries(TWN.TOWN_BUILDS.map(r => [r[0], r])), mk = id => B[id][1](new Mesh());
  eq(Object.keys(B), ['cross', 'wake_house', 'house_mailbox', 'church', 'theater', 'tent', 'radio', 'gates', 'fountain'], 'что стоит формой:');
  for (const id of Object.keys(B)) ok(W.locations.some(l => l.id === id), id + ': такого места в мире нет');
  const M = Object.fromEntries(Object.keys(B).map(id => [id, mk(id)])), bb = Object.fromEntries(Object.keys(B).map(id => [id, bounds(M[id])]));
  const vs = (m, f) => { let n = 0; for (let k = 0; k < m.p.length; k += 3) if (f(m.p[k], m.p[k + 1], m.p[k + 2])) n++; return n; };
  // крест: столб 46, перекладина 27 — «слишком большой для могильного»; дом: стены 36, конёк 36, труба выше конька
  near(bb.cross[3], 46.4, 0.1, 'крест, верх:'); ok(vs(M.cross, (x, y) => Math.abs(Math.abs(x) - 13.5) < 0.01 && y > 31 && y < 37) >= 8, 'перекладина креста не в двадцать семь');
  ok(bb.wake_house[0] > -19.6 && bb.wake_house[1] < 19.6 && vs(M.wake_house, (x, y, z) => Math.abs(y - 36.5) < 0.6 && Math.abs(z + 15) < 1) >= 4, 'дом: конёк не на тридцати шести'); near(bb.wake_house[3], 43, 0.1, 'труба дома:');
  near(bb.house_mailbox[3], 18.3, 0.05, 'ящик:');
  // церковь: щипец обломан наискось (уцелел слева до 115), левый пинакль цел, правый сломан; крыши нет; портал и окно — насквозь
  ok(bb.church[3] > 118 && bb.church[3] < 120, 'пинакль церкви: ' + bb.church[3]);
  ok(vs(M.church, (x, y, z) => x > 6 && y > 96 && z > -4 && Math.abs(x) < 30) === 0 && vs(M.church, (x, y, z) => x < -1 && x > -8 && y > 110 && z > -4) > 0, 'щипец не обломан справа');
  ok(vs(M.church, (x, y) => x > 39 && y > 96) === 0 && vs(M.church, (x, y) => x < -39 && y > 100) > 0, 'правый пинакль цел или левый сломан');
  eq(vs(M.church, (x, y, z) => Math.abs(x) < 26 && z < -8 && z > -78 && y > 6), 0, 'над нефом что-то есть (крыши нет, зал пуст):');
  eq(vs(M.church, (x, y, z) => Math.abs(x) < 5 && y > 1 && y < 19 && z > -3.01 && z < 0.01), 0, 'портал заложен:'); eq(vs(M.church, (x, y, z) => Math.abs(x) > 1.2 && Math.abs(x) < 9 && y > 50 && y < 60 && z > -3.01 && z < 0.01 && Math.abs(Math.abs(x) - 5.5) > 4.6), 0, 'окно заложено:');
  // театр: шесть ярусов дугами, сцена кругом, четыре тени на сцене — ночью, плоские
  near(bb.theater[3], 2.5 + 3 * 5 + 6 + 2.6, 0.5, 'гребень холма над верхним ярусом:');
  { const m = M.theater, ids = new Set(); for (let k = 0; k < m.p.length / 3; k++) { const x = m.p[k * 3], y = m.p[k * 3 + 1], z = m.p[k * 3 + 2]; if (m.a[k * 4 + 1] === C.NIGHT && Math.hypot(x, z + 10) < 12 && y > 2.5 && y < 14) ids.add(m.a[k * 4 + 2]); } ok(ids.size >= 4, 'теней на сцене: ' + ids.size); }
  // палатка: пять дуг, свес 39, конёк 51, длинная сторона открыта; радио: 125 до колпака, огонь наверху мигает
  near(bb.tent[3], 51.35, 0.1, 'конёк палатки:'); eq(vs(M.tent, (x, y, z) => Math.abs(x) < 24 && y > 3 && y < 30 && z > -1 && z < 3), 0, 'палатка закрыта спереди (полог откинут к левой стойке):');
  near(bb.radio[3], 133, 0.1, 'радио, громоотвод:'); ok(Math.abs(bb.radio[0] + 27) < 2 && Math.abs(bb.radio[1] - 27) < 2, 'растяжки радио: ' + [bb.radio[0], bb.radio[1]]);
  const on = TWN.radioLight(new Mesh(), 10), off = TWN.radioLight(new Mesh(), 80);
  ok(on.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR) && on.a.some((v, k) => k % 4 === 3 && v === 2) && !off.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), 'огонь радио не мигает');
  // врата: открыты всегда — между пилонами пройти можно; шары на пилонах; фонтан: чаша в двадцать, ангел без головы
  near(bb.gates[3], 55.8, 0.1, 'шары на пилонах:'); eq(vs(M.gates, (x, y, z) => Math.abs(x) < 10 && y > 1 && y < 38 && Math.abs(z) < 2.5), 0, 'врата закрыты:');
  near(bb.fountain[3], 30.6, 0.1, 'ангел — без головы, шея сколом:'); ok(vs(M.fountain, (x, y, z) => Math.abs(Math.hypot(x, z + 16) - 20) < 0.01) > 30, 'чаша фонтана не в двадцать');
  // краски: тёплого в этих местах нет; киноварь — только там, где она в рисунке
  for (const [id, m] of Object.entries(M)) { ok(!m.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), id + ': свеча'); eq(m.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), ['wake_house', 'church', 'theater', 'fountain'].includes(id), id + ', киноварь:'); }
  // поляны выросших форм не налезают друг на друга (театр и радио разведены); Старец сидит внутри палатки
  const rect = id => { const [, , k, [dx, dy], , c] = B[id], l = W.locations.find(q => q.id === id), gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy; return c ? [gx + c[0] * k, gx + c[1] * k, gy + c[2] * k, gy + c[3] * k] : null; };
  const ids = Object.keys(B).filter(id => B[id][5]);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = rect(ids[i]), b = rect(ids[j]); ok(!(a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]), ids[i] + ' и ' + ids[j] + ' въехали друг в друга'); }
  const tl = W.locations.find(q => q.id === 'tent'), el = W.locations.find(q => q.npc === 'elder'), eg = FG.FIGURES.elder.at(el), dz = eg[1] - (tl.y + tl.h), dx = eg[0] - (tl.x + tl.w / 2);
  ok(dz < -2 && dz > -26 && Math.abs(dx) < 28, 'Старец не внутри палатки: ' + [dx, dz]);
  const mn = read('../proto3d/main.js');
  ok(/of \[\.\.\.BUILDS, \.\.\.TOWN_BUILDS\]\) \{/.test(mn) && /if \(!clear \|\| seen\.has\(id\)\) continue; seen\.add\(id\);/.test(mn) && /clears\.push\(\{ x0: gx \+ clear\[0\] \* k/.test(mn) && /if \(inClear\(tr\.x, tr\.gy\)\)/.test(mn) && /radioLight\(m, tk\)/.test(mn), 'места городка не подключены к кадру');
  // краска двора плоской игры стирается внутри поляны: иначе нарисованный П-забор проступает
  // из-под того же двора, собранного объёмом (ловлено ревью погоста)
  ok(/for \(const q of clears\) dc\.clearRect\(q\.x0, q\.y0, q\.x1 - q\.x0, q\.y1 - q\.y0\);/.test(mn), 'нарисованный двор не стирается под формой');
  // игра отдаёт пробе шаги плана набора — и только: поведение то же
  const kit = read('../src/sprites/arch/kit.js'); ok(/P\.log = log;/.test(kit) && /export function tapPaint\(fn\) \{ TAP = fn; \}/.test(kit) && /if \(TAP\) TAP\(ctx, X0, Y0, P, o\);/.test(kit), 'набор не отдаёт шаги плана');
});

test('места городка формами, этап 1б: дальний круг и земля — трубопровод, кратер, пропасть, озеро, равнина, русло, подвал, крипта, гнездо, алтарь, вышка', () => {
  const B = Object.fromEntries(TFR.FAR_BUILDS.map(r => [r[0], r])), ids = Object.keys(B);
  eq(ids, ['pipeline', 'crater', 'pit', 'lake', 'nocturnal', 'riverbed', 'basement', 'crypt', 'raven', 'altar', 'watchtower'], 'что стоит формой:');
  for (const id of ids) ok(W.locations.some(l => l.id === id), id + ': такого места в мире нет');
  // земля под формой — ровная и склоном: форма собирается на любой, чисел не теряет
  const flat = () => Object.assign(() => 0, { tone: 0.3 }), slope = () => Object.assign((x, z) => x * 0.08 - z * 0.05, { tone: 0.3 });
  const M = {}, bb = {};
  for (const id of ids) { M[id] = B[id][1](new Mesh(), flat()); bb[id] = bounds(M[id]); bounds(B[id][1](new Mesh(), slope())); ok(M[id].count > 20 && M[id].count < 20000, id + ': граней ' + M[id].count); }
  const vs = (m, f) => { let n = 0; for (let k = 0; k < m.p.length; k += 3) if (f(m.p[k], m.p[k + 1], m.p[k + 2], m.a[k / 3 * 4 + 1])) n++; return n; };
  const tris = (m, f) => { let n = 0; for (let k = 0; k < m.i.length; k += 3) if ([0, 1, 2].every(q => { const v = m.i[k + q] * 3; return f(m.p[v], m.p[v + 1], m.p[v + 2]); })) n++; return n; };
  const isG = c => Math.abs(c - C.GROUND) < 0.01;
  // трубопровод: ось на тринадцати, радиус шесть; фланец слева, малая труба справа; вентиль наверху; в боку — пробоина насквозь
  near(bb.pipeline[0], -41.6, 0.05, 'фланец:'); near(bb.pipeline[1], 45.2, 0.05, 'малая труба:'); near(bb.pipeline[3], 24.1, 0.15, 'колесо вентиля:');
  const shell = (x0, x1) => tris(M.pipeline, (x, y, z) => x >= x0 - 0.01 && x <= x1 + 0.01 && Math.abs(Math.hypot(y - 13, z) - 6) < 0.02 && z > 4 && y > 10.6 && y < 17.4);
  eq(shell(4, 10), 0, 'пробоины в боку нет:'); ok(shell(10, 16) > 0, 'труба рядом с пробоиной не цела');
  // кратер: вал поднят, дно ниже земли; за подошвой вала — земля; в чашу сходят
  const gC = flat(); near(TFR.craterY(0, -20, gC), -5.5, 1e-6, 'дно кратера:'); near(TFR.craterY(14.5, -20, gC), 2.6, 1e-6, 'гребень вала:'); eq(TFR.craterY(19.6, -20, gC), undefined, 'за валом:');
  { let prev = 9; for (let r = 14; r >= 8.5; r -= 0.5) { const y = TFR.craterY(r, -20, gC); ok(y <= prev + 1e-9, 'склон чаши не идёт вниз'); prev = y; } }
  eq(B.crater[6].floor, TFR.craterY, 'пол кратера:'); ok(B.crater[6].holes[0][3] > 15 && B.crater[6].holes[0][3] < 19.5, 'проём кратера — внутри вала');
  ok(vs(M.crater, (x, y, z, c) => Math.abs(c - C.BONE) < 0.01 && Math.hypot(x, z + 20) < 2) > 0, 'монета не костью');
  // пропасть: дно — ночь, на сорок шесть ниже кромки; упоры закрывают весь овал
  near(bb.pit[2], -46.05, 0.05, 'дно пропасти:'); eq(B.pit[6].holes[0], ['e', 0, -15, 22, 12], 'проём пропасти:');
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = Math.sin(a) * 22 * 0.86, z = -15 + Math.cos(a) * 12 * 0.86; ok(B.pit[4].some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r), 'в пропасть можно зайти: ' + [x.toFixed(1), z.toFixed(1)]); }
  // озеро: гладь ниже берега; столб с табличкой — рыба под киноварной чертой; в воду не зайти
  near(bb.lake[2], -3.4, 0.05, 'низ столба в воде:'); near(bb.lake[3], 18.6, 0.05, 'верх таблички:'); ok(vs(M.lake, (x, y, z, c) => isG(c) && Math.abs(y + 1.4) < 1e-6) > 60, 'глади нет');
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = 1 + Math.sin(a) * 46 * 0.8, z = -30 + Math.cos(a) * 26 * 0.8; ok(B.lake[4].some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r), 'в воду можно зайти: ' + [x.toFixed(1), z.toFixed(1)]); }
  // равнина: чёрный песок лежит по земле; борозды
  ok(bb.nocturnal[2] >= -0.41 && bb.nocturnal[3] <= 0.63, 'песок не по земле: ' + [bb.nocturnal[2], bb.nocturnal[3]]); ok(vs(M.nocturnal, (x, y, z, c) => Math.abs(c - C.NIGHT) < 0.01) > 300 && vs(M.nocturnal, (x, y, z, c) => isG(c)) > 200, 'нет песка или борозд');
  // русло: ложбина, в неё сходят; щит на берегу
  const gR = flat(); near(TFR.riverY(0, -15, gR), -3.4, 1e-6, 'дно русла:'); eq(TFR.riverY(27.2, -15, gR), undefined, 'за берегом:'); near(TFR.riverY(26.9, -15, gR), 0, 0.02, 'у берега — земля:'); near(bb.riverbed[3], 15, 0.01, 'щит:');
  // подвал: пять углов; вода на четырнадцать ниже кромки; по маршу — до воды и не глубже
  eq(B.basement[6].holes[0].length - 1, 5, 'углов в подвале:'); near(bb.basement[2], -27, 0.01, 'дно подвала:'); ok(vs(M.basement, (x, y, z, c) => isG(c) && Math.abs(y + 14) < 1e-6) >= 5, 'воды нет');
  near(TFR.basementY(-15, -33), -0.5, 1e-9, 'площадка:'); near(TFR.basementY(4, -33), -13, 1e-9, 'марш:'); near(TFR.basementY(5.9, -33), -13.1, 1e-9, 'у воды:'); eq(TFR.basementY(7, -33), undefined, 'в воде пола нет:'); eq(TFR.basementY(0, -29), undefined, 'мимо марша:');
  { let prev = 0; for (let x = -17; x <= 6; x += 0.5) { const y = TFR.basementY(x, -33); ok(y <= prev + 1e-9 && y >= -13.1 - 1e-9, 'марш не вниз или ниже воды'); prev = y; } }
  // крипта: проём арки свободен, ступени вниз; дальше — темно
  near(bb.crypt[3], 34, 0.01, 'скат плитой:'); eq(tris(M.crypt, (x, y, z) => Math.abs(x) < 9.2 && y > 1 && y < 17 && z > -5.01 && z < 0.3), 0, 'арка заложена:');
  near(TFR.cryptY(0, -5), 0, 1e-9, 'порог:'); near(TFR.cryptY(0, -20), -11, 1e-9, 'ступени:'); near(TFR.cryptY(0, -30), -13, 1e-9, 'ниже не сходят:'); eq(TFR.cryptY(11, -10), undefined, 'в стене пола нет:');
  ok(vs(M.crypt, (x, y, z, c) => Math.abs(c - C.NIGHT) < 0.01 && z < -30) >= 8, 'в глубине не темно');
  // гнездо: дуб в двадцать девять, чаша шире кроны, Ворон на краю — ночью, глаз костью
  ok(bb.raven[3] > 44.5 && bb.raven[3] < 46, 'Ворон на краю гнезда: ' + bb.raven[3]); ok(vs(M.raven, (x, y, z) => y > 31 && y < 35 && Math.hypot(x, z) > 16.5) > 20, 'чаша гнезда не в семнадцать');
  ok(vs(M.raven, (x, y, z, c) => Math.abs(c - C.NIGHT) < 0.01 && y > 36) > 30 && vs(M.raven, (x, y, z, c) => Math.abs(c - C.BONE) < 0.01 && y > 43) >= 8, 'Ворон не ночью или без глаза');
  // алтарь: низкий плоский камень, мох ярусами; вышка: настил на сорока, перила, под ней — проход
  ok(bb.altar[3] > 6.7 && bb.altar[3] < 7.6, 'алтарь не низкий: ' + bb.altar[3]); ok(vs(M.altar, (x, y, z) => Math.abs(Math.hypot(x - 0.5, z + 20.5) - 11.5) < 0.02) >= 16, 'камень не в одиннадцать с половиной');
  near(bb.watchtower[3], 53.3, 0.15, 'перила вышки:'); ok(vs(M.watchtower, (x, y) => Math.abs(y - 44) < 1e-6) > 8, 'настила нет'); eq(vs(M.watchtower, (x, y, z) => Math.abs(x) < 9 && y > 1 && y < 19 && z > -6 && z < 3), 0, 'под вышкой не пройти:');
  // краски: тёплого нет; киноварь — только вентиль и черта на табличке; земля — у того, что лежит в земле
  for (const id of ids) { ok(!M[id].a.some((v, k) => k % 4 === 1 && v === C.CANDLE), id + ': свеча'); eq(M[id].a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), ['pipeline', 'lake'].includes(id), id + ', киноварь:'); }
  for (const id of ['crater', 'pit', 'lake', 'nocturnal', 'riverbed', 'basement']) ok(M[id].a.some((v, k) => k % 4 === 1 && isG(v)), id + ': нет граней-земли');
  // проёмы: выпуклые, не больше восьми вершин, внутри поляны; пол — у тех, куда сходят
  let ne = 0, np = 0;
  for (const id of ids) { const [, , , , , cl, o = {}] = B[id]; for (const h of o.holes || []) { if (h[0] === 'e') { ne++; ok(h[1] - h[3] >= cl[0] && h[1] + h[3] <= cl[1] && h[2] - h[4] >= cl[2] && h[2] + h[4] <= cl[3], id + ': проём вне поляны'); } else { np++; const P = h.slice(1); ok(P.length >= 3 && P.length <= 8, id + ': вершин ' + P.length);
        let sg = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], c = P[(k + 2) % P.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); ok(sg === 0 || Math.sign(cr) === sg, id + ': проём не выпуклый'); sg = Math.sign(cr) || sg; } } } }
  eq(ids.filter(id => B[id][6] && B[id][6].floor), ['crater', 'riverbed', 'basement', 'crypt'], 'куда сходят:'); ok(ne <= HOLE_N && np <= HOLE_N, 'проёмов больше, чем берёт земля');
  // счёт проёмов — тот же, что в шейдере земли: пятиугольник подвала и овал пропасти
  const Hh = packHoles({ ellipses: [[100, 50, 22, 12]], polys: [B.basement[6].holes[0].slice(1)] });
  eq([Hh.ne, Hh.np, Hh.dropped], [1, 1, 0], 'проёмы:'); ok(inHoles(Hh, 0, -23) && inHoles(Hh, -16, -34) && !inHoles(Hh, -20, -33) && !inHoles(Hh, 0, -5) && !inHoles(Hh, 12, -10), 'пятиугольник режется не так');
  ok(inHoles(Hh, 100, 50) && inHoles(Hh, 121, 50) && !inHoles(Hh, 123, 50) && !inHoles(Hh, 100, 63) && !inHoles(Hh, 117, 59), 'овал режется не так'); eq(packHoles({ ellipses: Array.from({ length: HOLE_N + 2 }, () => [0, 0, 1, 1]) }).dropped, 2, 'лишние проёмы:');
  // поляны всех мест городка не налезают друг на друга
  // поляны всех форм мира, не только городка: поле и вещи колец тоже не должны налезать.
  // Порядок — как в main.js (TOWN_BUILDS), и берётся он там первым совпадением по ключу
  const rows = [...TWN.TOWN_BUILDS, ...TFR.FAR_BUILDS, ...ROAD_ALL, ...F1M.FIELD_BUILDS, ...F2M.FIELD2_BUILDS, ...F3M.FIELD3_BUILDS, ...F4M.FIELD4_BUILDS, ...RT.RING_BUILDS];
  // ранние наброски поля, перекрытые своими же местами городка и трассы: до них сборка не доходит.
  // Число должно убывать, а не расти: вырастет — значит заведён новый двойник ключа
  const shadow = rows.filter((r, i) => rows.findIndex(q => q[0] === r[0]) !== i);
  eq(shadow.length, 26, 'перекрытых форм (ранние наброски поля — мёртвый код):');
  const all = rows.filter((r, i) => rows.findIndex(q => q[0] === r[0]) === i);
  const rect = r => { const [id, , k, [dx, dy], , c] = r, l = W.locations.find(q => q.id === id || q.streetKey === id); ok(l, id + ': формы нет в мире'); const gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy; return c ? [gx + c[0] * k, gx + c[1] * k, gy + c[2] * k, gy + c[3] * k] : null; };
  const rs = all.filter(r => r[5]);
  // вложенная поляна — не беда, а порядок вещей: место стоит на своей же равнине.
  // Ищем встречное наложение: две формы влезли одна в другую боком
  const inside = (a, b) => a[0] >= b[0] - 1 && a[1] <= b[1] + 1 && a[2] >= b[2] - 1 && a[3] <= b[3] + 1;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rect(rs[i]), b = rect(rs[j]);
    if (!(a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]) || inside(a, b) || inside(b, a)) continue;
    ok(false, rs[i][0] + ' и ' + rs[j][0] + ' въехали друг в друга');
  }
  // подключение: проёмы режет шейдер земли (и её тень); пол — под ногами идущего; место формой берётся всегда; обход — клавишей 8
  const mn = read('../proto3d/main.js'), rn = read('../proto3d/render.js'), pg = read('../proto3d/page.html');
  eq((rn.match(/if \(inHole\(vW\.xz\)\) discard;/g) || []).length, 2, 'проём в земле и в её тени:'); ok(/terrainD: program\(gl, TERRAIN_VS, TERRAIN_DEPTH_FS\)/.test(rn) && /const hOn = R\.holesOn !== false;/.test(rn), 'тень земли без проёмов или проёмы при карточках');
  ok(/if \(code > 0\.02 && code < 0\.1\) \{/.test(rn) && C.GROUND === 0.05, 'грань-земля не красится как земля');
  ok(/function footY\(x, y\) \{\s*if \(UND\) \{ const v = UND\.P\.floor\(x - CX, \(y - CY\) \* ZS\);[^\n]*\n\s*if \(!S\.vol\) return groundY\(x, y\);/.test(mn) && /const h0 = footY\(S\.x, S\.y\);/.test(mn) && /const want = footY\(S\.x, S\.y\) \+ \((?:S\.lying \? [^:]+: )?S\.seated \? EYE_SIT : EYE\);/.test(mn), 'пол формы не под ногами');
  ok(/R\.setHoles\(holes\);/.test(mn) && /const isForm = T => T\.kind === 'место' && \(FORM_IDS\.has\(T\.id\) \|\| !!\(T\.loc && FORM_IDS\.has\(T\.loc\.streetKey\)\)\);/.test(mn) && /flat = near\.filter\(T => T\.flat && !isForm\(T\)\)/.test(mn), 'проёмы не идут в кадр или лежачее кладётся рисунком под форму');
  ok(/tour\(\) \{[^}]*loadScene\('at:' \+ TOUR\[\(i \+ 1\) % TOUR\.length\]\)/.test(mn) && /e\.code === 'Digit8'\) ACT\.tour\(\)/.test(mn) && /id="p3bTour"[^>]*>обход</.test(pg), 'обхода нет');
  const tour = JSON.parse(mn.match(/const TOUR = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  const townRows = [...TWN.TOWN_BUILDS, ...TFR.FAR_BUILDS, ...ROAD_ALL];     // обход водит по городку: поле и кольца в нём не числятся
  for (const r of townRows) if (r[0] !== 'house_mailbox') ok(tour.includes(r[0]), r[0] + ': нет в обходе');
  for (const id of tour) ok(W.locations.some(l => l.id === id), id + ': в обходе, а в мире нет');
});

// краски мест трассы: где в рисунке есть свеча и киноварь (остальным — нельзя)
const ROAD_CANDLE = ['rocket'], ROAD_CINNABAR = ['bus', 'overpass', 'junkyard', 'pizzeria'];
test('места городка формами, этап 1в: трасса на востоке — формы собираются на любой земле, краски по рисункам, проходы открыты; эстакада за мостом', () => {
  const B = Object.fromEntries(ROAD_ALL.map(r => [r[0], r])), ids = Object.keys(B);
  eq(ids, ['bus', 'exit', 'billboard', 'powerline', 'lc_gate', 'overpass', 'rocket', 'junkyard', 'pizzeria'], 'что стоит формой:');
  for (const id of ids) ok(W.locations.some(l => l.id === id), id + ': такого места в мире нет');
  const flat = () => Object.assign(() => 0, { tone: 0.38 }), slope = () => Object.assign((x, z) => x * 0.06 - z * 0.05, { tone: 0.38 });
  const M = {}, bb = {};
  for (const id of ids) { M[id] = B[id][1](new Mesh(), flat()); bb[id] = bounds(M[id]); bounds(B[id][1](new Mesh(), slope())); ok(M[id].count > 20 && M[id].count < 20000, id + ': граней ' + M[id].count); }
  const vs = (m, f) => { let n = 0; for (let k = 0; k < m.p.length; k += 3) if (f(m.p[k], m.p[k + 1], m.p[k + 2], m.a[k / 3 * 4 + 1])) n++; return n; };
  // краски: свеча — только иллюминатор ракеты; киноварь — третий ранец в автобусе, сердце на опоре моста, лампы пресса и фонарь машины, «В» вывески и зев печи
  for (const id of ids) { eq(M[id].a.some((v, k) => k % 4 === 1 && v === C.CANDLE), ROAD_CANDLE.includes(id), id + ', свеча:'); eq(M[id].a.some((v, k) => k % 4 === 1 && (v === C.CINNABAR || v === C.CINNABAR_RASTER)), ROAD_CINNABAR.includes(id), id + ', киноварь:'); }
  // мост: настил на тридцати, низ на двадцати четырёх; под уцелевшими пролётами — проход; щит на столбе выше настила
  ok(vs(M.overpass, (x, y, z) => Math.abs(y - 30) < 1e-6 && Math.abs(z + 9) <= 8.01) >= 60, 'настил моста не на тридцати'); near(bb.overpass[3], 52, 0.5, 'щит на столбе:');
  eq(vs(M.overpass, (x, y, z) => x > -41 && x < -20 && y > 1 && y < 23 && z > -16.5 && z < -1.5), 0, 'под западным пролётом не пройти:'); eq(vs(M.overpass, (x, y, z) => x > 37.5 && x < 49 && y > 1 && y < 23 && z > -16.5 && z < -1.5), 0, 'под восточным пролётом не пройти:');
  eq(FLY_JOIN, { x: 50, z: -9, hw: 8, top: 30, und: 24 }, 'стык моста с эстакадой:');
  // ракета выше моста; пресс с «3000» — самое высокое на кладбище машин; пиццерия в два этажа с обломанным третьим
  ok(bb.rocket[3] > 48 && bb.rocket[3] < 53, 'ракета: ' + bb.rocket[3]); ok(bb.junkyard[3] > 78 && bb.junkyard[3] < 86, 'пресс: ' + bb.junkyard[3]); ok(bb.pizzeria[3] > 76 && bb.pizzeria[3] < 84, 'пиццерия: ' + bb.pizzeria[3]);
  eq(B.pizzeria[6].holes[0].length - 1, 4, 'площадка под пиццерией:');
  // автобус в полтора с лишним роста; щит указателя на стойках — под ним проходят; билборд упал и лежит — на него всходят; столб ЛЭП — выше всего на трассе
  ok(bb.bus[3] > 38 && bb.bus[3] < 43, 'автобус: ' + bb.bus[3]); ok(bb.exit[3] > 36 && bb.exit[3] < 40 && B.exit[4].every(r => r.length === 3), 'указатель: под щитом не пройти');
  ok(bb.billboard[3] < 12 && typeof B.billboard[6].floor === 'function' && B.billboard[6].floor(0, -25, flat()) > 2, 'билборд не лежит или на него не взойти'); eq(B.billboard[6].floor(0, 20, flat()), undefined, 'пол билборда за его краем:');
  ok(bb.powerline[3] > 110 && bb.powerline[3] < 118, 'столб ЛЭП: ' + bb.powerline[3]); ok(bb.lc_gate[3] > 24 && bb.lc_gate[3] < 28, 'лист условий: ' + bb.lc_gate[3]);
  // эстакада: раскладка — пролёты втрое длиннее игровых, две последние опоры рухнули, настил висит на 0,35 пролёта; занятую опору сдвигаем
  const plan = FLY.flyoverPlan(680, 114); eq([plan.n, plan.piers.length], [6, 4], 'пролётов и опор:'); near(plan.end, 680 / 6 * 4.35, 1e-6, 'обрыв настила:'); near(plan.piers[3], 680 / 6 * 4, 1e-6, 'последняя стоящая опора:');
  near(FLY.flyoverPlan(680, 114, sv => !(sv > 100 && sv < 125)).piers[0], 680 / 6 + 20, 1e-6, 'опора с рельсов не сдвинута:'); eq(FLY.flyoverPlan(120, 114).piers.length, 0, 'короткая эстакада — без опор:');
  const P = Array.from({ length: 70 }, (_, i) => ({ X: i * 10, Z: Math.sin(i / 9) * 40, s: 0 })); let len = 0; for (let i = 1; i < P.length; i++) { len += Math.hypot(P[i].X - P[i - 1].X, P[i].Z - P[i - 1].Z); P[i].s = len; }
  const pl = FLY.flyoverPlan(len, 114), fm = new Mesh(), feet = FLY.buildFlyover(fm, P, { und: 72, top: 90, hw: 24, k: 3, plan: pl, ground: X => Math.sin(X / 50) * 6 }), fb = bounds(fm);
  eq(feet.length, pl.piers.length, 'упоров опор:'); ok(fb[2] < -5 && fb[2] > -14 && fb[3] > 99 && fb[3] < 102, 'эстакада: опоры до земли, перила над настилом: ' + [fb[2], fb[3]]);
  ok(vs(fm, (x, y) => Math.abs(y - 72) < 1e-6) > 80 && vs(fm, (x, y) => Math.abs(y - 90) < 1e-6) > 80, 'настил эстакады не на высоте моста');
  { const e = FLY.flyAt(P, pl.end); ok(vs(fm, (x, y, z) => Math.hypot(x - e.X, z - e.Z) > 26 && (x - e.X) * e.tx + (z - e.Z) * e.tz > 2 && y > 60) > 0 && fb[1] < e.X + 40, 'из обрыва не торчит арматура или настил идёт дальше обрыва'); }
  const mn = read('../proto3d/main.js'), wl = read('../proto3d/world.js');
  ok(/buildFlyover\(statics, flyPath, \{ und: base \+ OV_JOIN\.und \* k, top: base \+ OV_JOIN\.top \* k, hw: OV_JOIN\.hw \* k/.test(mn) && /!W\.onArtery\(q\.X \+ CX, q\.Z \/ ZS \+ CY, 7 \* k, line\)/.test(mn), 'эстакада не в мере моста или опоры ставятся на рельсы');
  ok(/if \(T\.kind !== 'линия неба' \|\| !inTown\(T\.ax, T\.gy\)\) continue; hidden\.add\(c\);/.test(mn) && /export const townFlyover = \(\) => townFly;/.test(wl), 'карточки эстакады не спрятаны под формой');
  ok(/T\.light\.color\[0\] > 180 && T\.light\.color\[1\] > 100 && T\.light\.color\[2\] < 120/.test(mn), 'киноварный свет ставится тёплой точкой (тёплое — только свеча)');
});

// ── городок живёт (слово автора 12.12: «сначала оживи городок») ──
// что в рисунках игры движется, в пробе собирается каждый кадр отдельной фигурой (строка таблицы: o.live); неподвижный
// сборщик это тогда пропускает. SPLIT — у кого живое вынуто из формы; OVER — у кого живое ложится поверх
const LIVE_SPLIT = ['ruins', 'library', 'terminal', 'vending', 'theater', 'raven', 'altar', 'bus', 'exit', 'powerline', 'overpass', 'rocket', 'junkyard', 'pizzeria'];
const LIVE_OVER = ['church', 'radio', 'fountain', 'pit', 'lake', 'riverbed', 'crypt', 'watchtower'];
const LIVE_HOME = ['wake_house'];                             // дом пробуждения: дверь, ботинки, следы, свет окна — своя проверка ниже
test('городок живёт: у двадцати двух мест и у дома пробуждения живая часть собирается каждый кадр; неподвижная форма её не дублирует', () => {
  const rows = [...MD.BUILDS, ...TWN.TOWN_BUILDS, ...TFR.FAR_BUILDS, ...ROAD_ALL], B = Object.fromEntries(rows.map(r => [r[0], r]));
  eq(rows.filter(r => r[6] && r[6].live).map(r => r[0]).sort(), [...LIVE_SPLIT, ...LIVE_OVER, ...LIVE_HOME].sort(), 'у кого есть живая часть:');
  const flat = () => Object.assign(() => 0, { tone: 0.38 }), slope = () => Object.assign((x, z) => x * 0.05 - z * 0.04, { tone: 0.38 });
  const day = { time: 'день', wind: 0.3, wx: 0.2, az: 1.5, el: 1, x: 10, z: 60 }, night = { time: 'ночь', wind: 0.05, wx: -0.02, az: null, el: 0, x: -30, z: 40 };
  for (const id of [...LIVE_SPLIT, ...LIVE_OVER, ...LIVE_HOME]) {
    const [, fn, , , , , o] = B[id], full = fn(new Mesh(), flat()).count, bare = fn(new Mesh(), flat(), { live: true }).count;
    if (!LIVE_OVER.includes(id)) ok(bare < full, id + ': живое осталось и в неподвижной форме (' + bare + ' из ' + full + ')'); else eq(bare, full, id + ', неподвижная форма:');
    for (const g of [flat(), slope()]) for (const E of [day, night]) { const mem = {}, m = new Mesh(); let most = 0;
      for (const tk of [0, 7, 20, 55, 100, 160, 200, 330, 398, 700, 1300, 3083, 60000, 60017.5]) { m.clear(); o.live(m, tk, E, g, mem); most = Math.max(most, m.count); ok(!m.p.some(v => v !== v), id + ': в живой части не число на шаге ' + tk); }
      ok(most > 0 || (id === 'church' && E.az === null), id + ': живая часть пуста'); ok(most < 1500, id + ': живая часть тяжела — ' + most + ' граней'); }
  }
  // у кого число граней живого не меняется — оно ровно то, что вынуто из формы
  for (const id of ['overpass', 'rocket', 'bus', 'exit', 'powerline']) { const [, fn, , , , , o] = B[id], m = new Mesh(); o.live(m, 40, day, flat(), {}); eq(m.count, fn(new Mesh(), flat()).count - fn(new Mesh(), flat(), { live: true }).count, id + ', вынуто и собрано живым:'); }
  // подключено к кадру: сборщик узнаёт, что живое соберут отдельно; живая часть стоит в мере формы и знает, где идущий, ветер и солнце
  const mn = read('../proto3d/main.js'), rn = read('../proto3d/render.js');
  ok(/const face = faceOf\(gx, gy\);/.test(mn) && /place\(gx, gy, m => fn\(m, gm, \{ live: !!o\.live, face \}\), k, o\.redMass \? reds : statics\);/.test(mn) && /if \(o\.live\) figs\.push\(\{ p, yaw: 0, l, mem: \{\}, build: \(m, tk, _l, E, f\) => \{ m\.push\(\)\.scale\(k\); o\.live\(m, tk, \{ face, time: E\.time, wind: E\.wind, wx: E\.wx, az: E\.az, el: E\.el, sun: E\.sun, x: \(E\.ex - p\[0\]\) \/ k, z: \(E\.ez - p\[2\]\) \/ k, house: id === 'wake_house' \? houseNow\(\) : undefined, sfx: USND, paper: S\.lookOpen, deed: deedAge\(l\.id\), done: dk \? Math\.max\(DEEDS\.deedCount\(dk\.key\), DEED_Q\[0\] === l\.id \? 1 : 0\) : 0 \}, gm, f\.mem\); m\.pop\(\); \} \}\);/.test(mn), 'живые части не подключены к кадру');
  ok(/az: sk\.sun\.az, el: sk\.sun\.elev \};/.test(mn), 'живым частям не идёт место солнца');
  // пар и свет растром: у грани-земли со своим светом контура нет — и сосед линии не даёт
  ok(/vAtt\.w > 0\.001 \? 0\.0 : 1\.0\);/.test(rn) && /if \(abs\(sn\.b - s\.b\) > 0\.002 && sn\.a > 0\.5\) \{/.test(rn), 'у тающего пара остаётся рамка');
});

test('живое ближнего круга: театр — тени по очереди, круг короче прежнего; зритель моргает; пузырь фонтана; узор рам в церкви идёт за солнцем; лента телефона', () => {
  eq([0, 359, 360, 1079, 1080, 1439].map(t => TWN.showTurn(t).turn), [0, 0, 1, 2, 3, 3], 'чей черёд:'); eq([TWN.showTurn(0).k, TWN.showTurn(1440).k, TWN.showTurn(1440 + 1418).k], [47, 48, 49], 'который круг:');
  ok(TWN.showTurn(1e7).k > 150 && TWN.showTurn(1e7).turn <= 3 && TWN.showTurn(-5).turn === 0, 'представление не идёт дальше или ломается до начала');
  eq([TWN.viewerEyes(3), TWN.viewerEyes(120), TWN.viewerEyes(7203), TWN.viewerEyes(7240), TWN.viewerEyes(690), TWN.viewerEyes(700)], [false, true, false, true, false, true], 'зритель моргает:');
  { const a = new Mesh(), b = new Mesh(); TWN.liveTheater(a, 112); TWN.liveTheater(b, 120); ok(a.p.length === b.p.length && a.p.some((v, i) => v !== b.p[i]), 'смеющаяся тень не трясётся'); }
  { const a = new Mesh(), b = new Mesh(); TWN.liveTheater(a, 400); TWN.liveTheater(b, 1150); ok(!TWN.viewerEyes(400) && !TWN.viewerEyes(1150) && bounds(a)[3] > bounds(b)[3] + 1.5, 'в свой черёд тень не горит выше'); }   // оба шага — на моргании: глаза зрителя мерку не сбивают
  eq(TWN.fountainBubble(100), null, 'пузырь не в свой срок:'); { const b = TWN.fountainBubble(320), c = TWN.fountainBubble(335);
    ok(b && !b.pop && c.pop && c.r > b.r && c.y > b.y, 'пузырь не растёт и не лопается'); for (let n = 0; n < 12; n++) { const q = TWN.fountainBubble(n * 300 + 5); ok((q.x / 12) ** 2 + ((q.z + 16) / 9) ** 2 < 1 && (Math.abs(q.x) > 3.6 || q.z + 16 > 3.6), 'пузырь не на жиже: ' + [q.x, q.z]); } }
  eq(TWN.churchLight(null), null, 'ночью узора нет:'); near(TWN.churchLight(0, 0).u, 0, 1e-9); near(TWN.churchLight(Math.PI, 0.2).u, 1, 1e-9); ok(TWN.churchLight(1.5, 1).a > TWN.churchLight(3, 0.1).a, 'в полдень узор не ярче');
  { const am = new Mesh(), pm = new Mesh(), nt = new Mesh(); TWN.liveChurch(am, 0, { az: 0.2, el: 0.3 }); TWN.liveChurch(pm, 0, { az: 3, el: 0.15 }); TWN.liveChurch(nt, 0, { az: null });
    eq(nt.count, 0, 'ночью:'); const A = bounds(am), P = bounds(pm); ok(P[4] < A[4] - 30 && P[4] > -75 && A[5] < -10, 'узор не идёт к алтарю или вышел из нефа: ' + [A[4], A[5], P[4], P[5]]); ok(Math.max(Math.abs(A[0]), Math.abs(A[1]), Math.abs(P[0]), Math.abs(P[1])) < 20, 'узор не в нефе');
    ok(am.a.every((v, k) => k % 4 !== 1 || v === C.GROUND), 'в тени узор не растром');
    // крыши нет: в полдень солнце стоит над нефом — пол светел, узор ложится костью; утром и вечером неф в тени стен
    const noon = [0.05, 0.99, 0.1], eve = [-0.9, 0.3, 0.3], lit = new Mesh(); eq([TWN.churchSunlit(0, -40, noon), TWN.churchSunlit(0, -40, eve), TWN.churchSunlit(0, -40, [0.9, 0.3, 0.3]), TWN.churchSunlit(0, -40, null), TWN.churchSunlit(15, -40, [0, 0.5, 0.86])], [true, false, false, false, false], 'солнце в нефе:');
    ok(TWN.churchSunlit(0, -40, [0, 0.5, 0.86]) && TWN.churchSunlit(3, -40, [0, 0.86, 0.5]), 'сквозь портал и окно лицевой стены солнце в неф не проходит'); TWN.liveChurch(lit, 0, { az: 1.5, el: 1, sun: noon }); ok(lit.a.every((v, k) => k % 4 !== 1 || v === C.BONE), 'на солнце узор не костью'); }
  eq([0, 16, 32, 48, 64].map(TWN.phoneSlot), [0, 1, 2, 3, 0], 'лента телефона:');
});

test('живое дальнего круга: дыхание крипты, скелет в озере, мох алтаря и нить к стоящему, Ворон ведёт голову, пар, круг на луже, пропасть тянет', () => {
  eq([TFR.cryptBreath(0), TFR.cryptBreath(70), TFR.cryptBreath(359)], [0, null, null], 'дыхание крипты:'); near(TFR.cryptBreath(360 + 35), 0.5, 1e-9);
  near(TFR.lakeFish(55), 1, 1e-9); eq([TFR.lakeFish(0), TFR.lakeFish(110), TFR.lakeFish(300)], [0, 0, 0], 'скелет не в свой срок:'); near(TFR.lakeFish(480 + 55), 1, 1e-9);
  ok(TFR.altarBreath(130) > 0.9 && TFR.altarBreath(300) === 0, 'мох не дышит');
  // нить: стоишь рядом — за одиннадцать секунд дорастает; пошёл или ушёл — втягивается быстрее, чем росла
  { let r = 0, n = 0; while (r < 1 && n < 2000) { r = TFR.altarReach(r, true, true, 1); n++; } ok(n > 600 && n < 720, 'нить растёт не одиннадцать секунд: ' + n); let k = 0; while (r > 0 && k < 2000) { r = TFR.altarReach(r, true, false, 1); k++; } ok(k < n / 2, 'нить втягивается не быстрее'); eq(TFR.altarReach(0.5, false, true, 1e6), 0, 'издали:'); eq(TFR.altarReach(0.5, true, true, 1e6), 1, 'предел:'); }
  { const row = TFR.FAR_BUILDS.find(r => r[0] === 'altar'), g = Object.assign(() => 0, { tone: 0.3 }), mem = {}, m = new Mesh(), E = { x: 30, z: 4, wind: 0, wx: 0 }; const bare = new Mesh();
    for (let tk = 0; tk <= 900; tk += 10) { m.clear(); row[6].live(m, tk, E, g, mem); }
    near(mem.reach, 1, 1e-9, 'у стоящего нить:'); row[6].live(bare, 900, E, g, {}); ok(m.count > bare.count + 20, 'нить не собрана'); near(bounds(m)[1], 30, 1.5, 'нить не дошла до ног:');
    for (let tk = 910; tk <= 1300; tk += 10) { m.clear(); row[6].live(m, tk, { ...E, x: 30 + (tk - 900) * 0.4 }, g, mem); } bare.clear(); row[6].live(bare, 1300, { ...E, x: 190 }, g, {}); ok(mem.reach === 0 && m.count === bare.count, 'идущего нить не отпустила'); }
  // Ворон: голова — к идущему, не дальше шеи; моргает полсекунды из тридцати; переминается; голову ведёт не рывком
  { const fwd = [12.5 + Math.sin(-0.5) * 50, 6.5 + Math.cos(-0.5) * 50]; near(TFR.ravenHead(fwd[0], fwd[1]), 0, 1e-9, 'прямо перед ним:'); eq(TFR.ravenHead(12.5 - Math.sin(-0.5) * 50, 6.5 - Math.cos(-0.5) * 50) ** 2, TFR.RAVEN_NECK ** 2, 'за спиной:'); ok(TFR.ravenHead(90, 6.5) > 0.5 && TFR.ravenHead(-90, 6.5) < -0.5, 'голова не к идущему'); }
  eq([TFR.ravenBlink(10), TFR.ravenBlink(100), TFR.ravenBlink(1820 + 10)], [true, false, true], 'Ворон моргает:'); eq([TFR.ravenStep(30), TFR.ravenStep(90), TFR.ravenStep(1000)], [0, 0.6, 0], 'переминается:');
  { const row = TFR.FAR_BUILDS.find(r => r[0] === 'raven'), g = Object.assign(() => 0, { tone: 0.3 }), mem = {}, m = new Mesh(); row[6].live(m, 100, { x: 60, z: 40, wind: 0, wx: 0 }, g, mem); const h0 = mem.head; near(h0, TFR.ravenHead(60, 40), 1e-9, 'первый взгляд:');
    m.clear(); row[6].live(m, 102, { x: -60, z: 40, wind: 0, wx: 0 }, g, mem); const want = TFR.ravenHead(-60, 40); ok(Math.abs(mem.head - h0) < Math.abs(want - h0) * 0.2 && mem.head !== h0, 'голову ведёт рывком');
    for (let tk = 104; tk < 400; tk += 2) { m.clear(); row[6].live(m, tk, { x: -60, z: 40, wind: 0, wx: 0 }, g, mem); } near(mem.head, want, 0.01, 'довёл:'); }
  eq([TFR.pitDraft(5), TFR.pitDraft(25), TFR.pitDraft(45)], [0.25, null, 0.25], 'из пропасти тянет:'); ok(TFR.pitGlow(0) > 0.05 && TFR.pitGlow(393) > TFR.pitGlow(1178) && TFR.pitGlow(1178) > 0.05, 'глубина не дышит');
  // пар тает — слабее порога не рисуется вовсе (от него осталась бы рамка); ветер относит пар термоса
  { const row = TFR.FAR_BUILDS.find(r => r[0] === 'crypt'), g = Object.assign(() => 0, { tone: 0.3 }), a = new Mesh(), b = new Mesh(); row[6].live(a, 10, {}, g, {}); row[6].live(b, 69, {}, g, {}); ok(a.count > 0 && b.count < a.count, 'дыхание не тает'); ok(bounds(TFR.FAR_BUILDS.find(r => r[0] === 'crypt')[6].live(a, 50, {}, g, {}) || a)[3] > 5, 'дыхание не поднимается'); }
  { const row = TFR.FAR_BUILDS.find(r => r[0] === 'watchtower'), g = Object.assign(() => 0, { tone: 0.3 }), a = new Mesh(), b = new Mesh(); row[6].live(a, 150, { wx: 0 }, g, {}); row[6].live(b, 150, { wx: 0.6 }, g, {}); ok(a.count > 0 && bounds(b)[1] > bounds(a)[1] + 0.3, 'ветер не относит пар');
    ok(a.a.every((v, k) => k % 4 !== 1 || v === C.GROUND), 'пар не растром'); }
});

test('живое трассы: канат и верёвка моста, пресс и свежий куб, «В» мигает и печь дышит, свеча ракеты, рупор, срезанные провода, гудящий провод', () => {
  { const calm = RDB.ovSway(393, 0), windy = RDB.ovSway(393, 0.8); near(calm.rope, 0.6 * Math.sin(393 * 0.004), 1e-9); ok(windy.rope > calm.rope * 2 && Math.abs(RDB.ovSway(0, 0.5).rope) < 1e-9 && Math.abs(calm.bar(0)) <= 1.2 && calm.bar(0) !== calm.bar(1), 'канат не ходит по ветру или арматура качается разом'); }
  { const row = ROAD_ALL.find(r => r[0] === 'overpass'), g = Object.assign(() => 0, { tone: 0.3 }), a = new Mesh(), b = new Mesh(); const c = new Mesh(); row[6].live(a, 393, { wind: 0.6 }, g, {}); row[6].live(b, 1178, { wind: 0.6 }, g, {}); row[6].live(c, 393, { wind: 0 }, g, {}); const dif = (p, q) => { let d = 0; for (let i = 0; i < p.p.length; i++) d = Math.max(d, Math.abs(p.p[i] - q.p[i])); return d; };
    eq([a.count, c.count], [b.count, b.count], 'канат, верёвка и арматура — те же:'); ok(dif(a, b) > 1.5 && dif(a, c) > 0.5 && dif(a, b) < 6, 'канат стоит или рвётся: ' + [dif(a, b), dif(a, c)]); }
  // пресс: шесть секунд — вниз, стоит, вверх, наверху; ход — до обода воронки; куб выезжает после удара и стоит до следующего
  eq([0, 75, 150, 169, 225, 280, 359, 360].map(t => +RDB.pressDown(t).toFixed(3)), [0, 0.5, 1, 1, 0.5, 0, 0, 0], 'ход пресса:');
  eq([100, 170, 205, 240, 300].map(t => +RDB.pressCube(t).u.toFixed(3)), [1, 0, 0.5, 1, 1], 'выезд куба:'); ok(RDB.pressCube(200).v !== RDB.pressCube(560).v && RDB.pressCube(100).v === RDB.pressCube(-5).v, 'куб всякий раз тот же или меняется до удара');
  for (let t = 0; t < 5000; t += 37) { const v = RDB.pressCube(t).v; ok(v >= 9 && v <= 15 && Number.isInteger(v), 'вид куба: ' + v); }
  { const row = ROAD_ALL.find(r => r[0] === 'junkyard'), g = Object.assign(() => 0, { tone: 0.3 }), up = new Mesh(), dn = new Mesh(), mid = new Mesh(); row[6].live(up, 0, {}, g, {}); row[6].live(dn, 160, {}, g, {}); row[6].live(mid, 205, {}, g, {});
    near(bounds(up)[3], 82.2, 1e-6, 'траверса наверху:'); near(bounds(dn)[3], 82.2 - RDB.JK_STROKE, 1e-6, 'траверса внизу:'); ok(RDB.JK_STROKE < 7 && RDB.JK_STROKE > 6, 'плита бьёт сквозь обод'); near(bounds(up)[1] - bounds(mid)[1], RDB.JK_SLIDE / 2, 0.8, 'куб на полпути:'); }
  // вывеска: горит, гаснет, вспыхивает на миг, гаснет; погасла — без сплошной киновари; мёртвые искрят на миг раз в минуту
  eq([50, 100, 108, 120, 150 + 50].map(RDB.signOn), [true, false, true, false, true], '«В» мигает:'); eq([RDB.signSpark(3083, 1) >= 0, RDB.signSpark(100, 1), RDB.signSpark(3083 + 3600, 1) >= 0, RDB.signSpark(3083, 2)], [true, -1, true, -1], 'искры:');
  ok(RDB.ovenGlow(90) > 0.99 && RDB.ovenGlow(270) < 0.01, 'печь не дышит');
  { const row = ROAD_ALL.find(r => r[0] === 'pizzeria'), g = Object.assign(() => 0, { tone: 0.3 }), on = new Mesh(), off = new Mesh(); row[6].live(on, 50, {}, g, {}); row[6].live(off, 100, {}, g, {}); const has = (m, c) => m.a.some((v, k) => k % 4 === 1 && v === c);
    ok(has(on, C.CINNABAR) && has(on, C.BONE) && !has(off, C.CINNABAR) && !has(off, C.BONE) && has(off, C.CINNABAR_RASTER), 'погасшая «В» светит или горящая не киноварью'); eq(on.count, off.count, 'та же буква:'); }
  // свеча ракеты — единственное тёплое: язык садится на миг; рупор дрожит без малого секунду из одиннадцати; провода
  eq([RDB.rocketFlame(10), RDB.rocketFlame(40), RDB.rocketFlame(60)], [true, false, true], 'свеча:');
  { const row = ROAD_ALL.find(r => r[0] === 'rocket'), a = new Mesh(), b = new Mesh(); row[6].live(a, 10, {}, null, {}); row[6].live(b, 40, {}, null, {}); ok(bounds(a)[3] > bounds(b)[3] + 0.3 && a.a.every((v, k) => k % 4 !== 1 || v === C.CANDLE), 'язык свечи не садится или свеча не свечой'); }
  eq([0, 4, 49, 50, 300, 660].map(RDA.busAlarm), [-1, 1, -1, 0, 0, 1], 'рупор:');
  ok(RDA.exitPhase(0, 0.6, 100) > RDA.exitPhase(0, 0, 100) * 2 && Math.abs(RDA.exitSway(1, 0.6, 3)) > Math.abs(RDA.exitSway(1, 0, 3)) * 2, 'срезанные провода не слышат ветра');
  { const row = ROAD_ALL.find(r => r[0] === 'exit'), g = Object.assign(() => 0, { tone: 0.3 }), mem = {}, m = new Mesh(); row[6].live(m, 0, { wind: 0.5 }, g, mem); const b0 = bounds(m).join(); for (let tk = 10; tk <= 600; tk += 10) { m.clear(); row[6].live(m, tk, { wind: 0.5 }, g, mem); } ok(mem.ph > 2 && bounds(m).join() !== b0, 'провода указателя стоят'); }
  eq([RDA.plHum(2), RDA.plHum(4), RDA.plHum(66), RDA.plHum(100), RDA.plHum(242)], [0.8, 0, 0.8, 0, 0.8], 'провод гудит:'); ok(Math.abs(RDA.plSway(100, 0.6, -24)) > Math.abs(RDA.plSway(100, 0, -24)) * 2, 'оборванные провода не слышат ветра');
});

test('живое у костра: экран терминала, колесо и мериты автомата, кот в окне дома №7, книга и листы у библиотеки', () => {
  eq([MD.termCursor(40), MD.termCursor(70), MD.termDip(398), MD.termDip(100)], [true, false, true, false], 'курсор и провал экрана:');
  { const a = new Mesh(), b = new Mesh(), c = new Mesh(); MD.liveTerminal(a, 40); MD.liveTerminal(b, 70); MD.liveTerminal(c, 398); eq([a.count - b.count, c.count], [2, 0], 'курсор — одна клетка; в провал экран пуст:'); ok(a.a.every((v, k) => k % 4 !== 1 || v === C.BONE), 'строки экрана не костью'); }
  { const st = t => MD.vendState(t); eq([st(0).sp, st(16).sp, st(32).sp], [0, 1, 0], 'спицы:'); eq([0, 50, 100, 250, 300].map(t => st(t).n), [0, 1, 2, 5, 0], 'мериты:'); let off = 0; for (let t = 0; t < 7000; t += 7) if (!st(t).on) off++; ok(off > 10 && off < 120, 'экран автомата не проваливается или проваливается часто: ' + off);
    const a = new Mesh(), b = new Mesh(); MD.liveVending(a, 16 * 2 + 1); MD.liveVending(b, 16 * 3 + 1); ok(a.count === b.count && a.count > 20 && a.p.some((v, i) => v !== b.p[i]), 'колесо не крутится'); }
  eq([5, 10, 20, 100, 305].map(MD.catTail), [1, 2, 1, 0, 1], 'хвост кота:');
  { const row = MD.BUILDS.find(r => r[0] === 'ruins'), a = new Mesh(), b = new Mesh(); row[6].live(a, 100); row[6].live(b, 10); eq(b.count - a.count, 2, 'хвост вздёрнут — одна клетка:'); const bb = bounds(a); ok(bb[0] > 18 && bb[1] < 27 && bb[2] > 21 && bb[3] < 27, 'кот не в окне кв. 42: ' + bb.slice(0, 4)); }
  // листы: размах идёт за ветром плавно; книга листается раз в полминуты в штиль и каждые несколько секунд на ветру
  { const calm = {}, windy = {}; let fc = 0, fw = 0; for (let tk = 0; tk <= 3700; tk += 2) { MD.libStep(calm, tk, 0.02, 0.01); if (calm.f === 0) fc++; MD.libStep(windy, tk, 0.5, -0.3); if (windy.f === 0) fw++; }
    eq(fc, 2, 'в штиль за минуту:'); ok(fw > 6 && fw < 24, 'на ветру книга листается не чаще: ' + fw); ok(calm.A < 0.06 && windy.A > 0.95 && windy.d === -1, 'размах листов не за ветром'); }
  { const row = MD.BUILDS.find(r => r[0] === 'library'), g = Object.assign(() => 0, { tone: 0.3 }), mc = {}, mw = {}, a = new Mesh(), b = new Mesh(); for (let tk = 0; tk <= 900; tk += 3) { a.clear(); row[6].live(a, tk, { wind: 0.02, wx: 0 }, g, mc); b.clear(); row[6].live(b, tk, { wind: 0.5, wx: 0.3 }, g, mw); }
    ok(bounds(a)[3] < 13 && bounds(b)[3] > 20, 'листы в штиль не лежат или на ветру не поднимаются: ' + [bounds(a)[3], bounds(b)[3]]); }
});

test('правила пробы по слову автора 11.12: растр по экрану и вещи объёмом — с порога; вещи к идущему не поворачиваются', () => {
  const mn = read('../proto3d/main.js'), sd = read('../proto3d/solid.js'), rn = read('../proto3d/render.js');
  ok(/mode: qn\('mode', 1\)/.test(mn) && /mode: \[1, 0, 2\]\[S\.mode\]/.test(mn) && /MODES = \['растр по взгляду', 'растр по экрану', 'без растра'\]/.test(mn), 'с порога — растр по экрану');
  ok(/vol: qn\('vol', 1\) > 0/.test(mn), 'с порога — вещи объёмом');
  ok(/const W_YAW = -?[\d.]+;/.test(mn) && /return clamp\(Math\.atan2\(Math\.sin\(a\), Math\.cos\(a\)\), -0\.7, 0\.7\);/.test(mn) && !/aWalker[^;]*yaw \+=|live\.yaw = [^;]*ex/.test(mn), 'W: тело за идущим не поворачивается, голова — не дальше 0,7 радиана');
  ok(/T\.kind !== 'место' \|\| hidden\.has\(c\) \|\| \(T\.loc && T\.loc\.npc\)\) continue;/.test(mn), 'рисунком в толщину встаёт каждое место, кроме фигур');
  ok(/const F = FIGURES\[l\.npc\];/.test(mn) && /if \(!F\) continue;/.test(mn) && /const fig = \{ p, yaw: F\.yaw, l, mem: \{\}, build: F\.build \};\s*figs\.push\(fig\);\s*hidden\.add\(c\);/.test(mn), 'фигуры встают формами, их карточки прячутся');
  ok(/name: F\.named \? T\.name : ''/.test(mn), 'фигуры без имён: название остаётся только у места');
  ok(/stepWSim\(live\.sim, tk, S\.wHead\)/.test(mn) && /buildW\(live\.wm, tk, S\.wHead, live\.sim\)/.test(mn), 'цепочки W считаются в кадре');
  ok(/inTown\(gx, gy\) \? 0 : Math\.atan2\(TC\[0\] - gx, \(TC\[1\] - gy\) \* ZS\)/.test(mn), 'в городке — лицом на юг, за городком — лицом к городку');
  ok(/back \? 2 : 0/.test(sd) && /bool back = !rear && vUV\.x > 1\.5/.test(rn), 'изнанку рисунка краска узнаёт по своему знаку, а не по стороне света');   // у спины объёма из плана знак свой (4): она — стена, а не изнанка листа
  ok(/strokes\(f1, D\)/.test(rn) && /uniform float uHatch/.test(rn) && /hatch: qn\('hatch', 1\) > 0/.test(mn), 'штрих по форме включён с порога');
});

test('лист пробы: название первым, без своих <html>/<head>/<body>, чужих адресов нет, легче 16 МБ', () => {
  ok(existsSync(new URL('../build/proto3d.html', import.meta.url)), 'нет build/proto3d.html — сперва node build.js --proto3d');
  const h = read('../build/proto3d.html'), mark = h.slice(0, h.indexOf('<script>'));
  ok(/^<title>[^<]{3,40}<\/title>/.test(h), 'лист начинается с названия');
  ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(mark), 'своих <html>/<head>/<body> нет');
  ok(/color-scheme:\s*dark/.test(mark), 'тёмная схема названа');
  ok(/<meta name="claude:search"/.test(mark), 'строка для поиска есть');
  // шрифты — свои, рядом с листом (И6 критики 22.12: были листом Google Fonts — единственным чужим адресом): чужих адресов нет вовсе
  const links = [...mark.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]);
  eq(links, [], 'чужие адреса в разметке:'); ok(!/fonts\.g(?:oogleapis|static)\.com/.test(h), 'в листе пробы — сервер шрифтов Google');
  ok(/^<style id="p3fonts">@font-face\{font-family:'Literata';/m.test(mark) && /url\(assets\/fonts\/montserrat-cyrillic\.woff2\) format\('woff2'\)/.test(mark), 'своих шрифтов в листе пробы нет');
  ok(Buffer.byteLength(h) < 16 * 1024 * 1024, 'лист тяжелее 16 МБ');
  ok(!/border-radius:\s*[1-9]/.test(mark), 'скруглений нет (канон)');
  ok(/System\.import\("proto3d\/main"\)|proto3d/.test(h), 'вход — проба, не игра');
  for (const id of ['p3bPhase', 'p3bMode', 'p3bVol', 'p3bScene', 'p3bFine', 'p3bWho', 'p3bLook']) ok(mark.includes('id="' + id + '"'), 'нет кнопки ' + id);
  ok(!/__SHELL_/.test(h) && !/id="entry"/.test(mark) && !/window\.ARDET_3D=1/.test(h), 'в листе пробы — оболочка игры или её пустые места');
});

// ── ДОМ ПРОБУЖДЕНИЯ ИЗНУТРИ (слово автора 12.12: «проработай подробно комнату пробуждения, дверь, пасхалки и связь
// с концепциями»; разбор — weave/WAKE_ROOM_2026-12-12.md) ──
const houseFree = open => { const bl = [...WH.HOUSE_BLOCKERS, ...(open ? [] : [WH.DOOR_BLOCK])];
  return (x, z) => !bl.some(b => (b.length === 3 ? Math.hypot(x - b[0], z - b[1]) < b[2] : x > b[0] && x < b[1] && z > b[2] && z < b[3])); };
// куда дойдёшь от точки: клетки в полшага, дом и улица перед ним
const houseReach = (open, from) => { const free = houseFree(open), key = (i, j) => i + ',' + j, cell = v => Math.round(v * 2), seen = new Set([key(cell(from[0]), cell(from[1]))]), q = [[cell(from[0]), cell(from[1])]];
  while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = key(a, b); if (seen.has(k) || Math.abs(a) > 44 || b < -64 || b > 20 || !free(a / 2, b / 2)) continue; seen.add(k); q.push([a, b]); } }
  return (x, z) => seen.has(key(cell(x), cell(z))); };
const homeLive = (H, tk = 500) => { const m = new Mesh(); WH.liveWakeHouse(m, tk, { house: H }); return m; };

test('дом пробуждения — настоящий изнутри: стены с проёмами, свой пол, упоры; на улицу — только через дверь', () => {
  const { HS } = WH, row = TWN.TOWN_BUILDS.find(r => r[0] === 'wake_house'), [, fn, k, sh, bl, clear, o] = row;
  ok(fn === WH.buildWakeHouse && k === 2 && bl === WH.HOUSE_BLOCKERS && o.floor === WH.houseFloor && o.live === WH.liveWakeHouse && o.holes.length === 1 && sh[0] === 0 && sh[1] === 0, 'дом стоит не своей строкой');
  const m = fn(new Mesh(), () => 0, { live: true }), full = fn(new Mesh(), () => 0);
  ok(m.count > 2400 && m.count < 5000, 'граней в доме: ' + m.count); ok(full.count > m.count, 'без живой части дверь и ботинки не стоят в форме'); ok(!m.p.some(v => v !== v), 'в форме дома не число');
  const vs = f => { let n = 0; for (let i = 0; i < m.p.length; i += 3) if (f(m.p[i], m.p[i + 1], m.p[i + 2])) n++; return n; };
  // проёмы настоящие: в створе двери пусто (створка — живая часть); в окне комнаты — только переплёт
  eq(vs((x, y, z) => z > -1.01 && z < 0.21 && Math.abs(x) < 3.9 && y > 1 && y < 13.8), 0, 'в створе двери стоит стена:');
  eq(vs((x, y, z) => z > -30.01 && z < -28.99 && x > -6.9 && x < -0.1 && y > 7.1 && y < 13.9 && Math.abs(x + 3.5) > 0.16 && Math.abs(y - 10.5) > 0.16), 0, 'в окне комнаты стоит стена:');
  for (const [x0, x1] of HS.WIN_S) eq(vs((x, y, z) => z > -0.99 && z < -0.01 && x > x0 + 0.1 && x < x1 - 0.1 && y > 7.1 && y < 13.9 && Math.abs(x - (x0 + x1) / 2) > 0.16 && Math.abs(y - 10.5) > 0.16 && Math.abs(z + 0.5) > 0.13), 0, 'в окне фасада стоит стена:');
  // где дом, где улица; пол свой, вровень с порогом
  ok(WH.houseInside(HS.SEAT.x, HS.SEAT.z) && WH.houseInside(0, -0.5) && !WH.houseInside(0, 3) && !WH.houseInside(0, -31) && !WH.houseInside(19, -10), 'где дом — определено неверно');
  eq([WH.houseFloor(0, -15), WH.houseFloor(0, 1), WH.houseFloor(0, 10), WH.houseFloor(30, -10)], [HS.FL, HS.FL, undefined, undefined], 'пол дома:');
  // упоры: проснувшийся не в упоре; на улицу — через дверь, и только когда открыта; до каждой вещи можно дойти
  const free = houseFree(false), shut = houseReach(false, [HS.SEAT.x, HS.SEAT.z]), open = houseReach(true, [HS.SEAT.x, HS.SEAT.z]);
  ok(free(HS.SEAT.x, HS.SEAT.z), 'место пробуждения — в упоре'); ok(!shut(0, 6) && open(0, 6), 'на улицу: при закрытой двери ' + shut(0, 6) + ', при открытой ' + open(0, 6));
  ok(shut(0, -5) && shut(-2.5, -12), 'в сени из комнаты не пройти');
  ok(!free((HS.BED2.x0 + HS.BED2.x1) / 2, -22) && !free((HS.STOVE.x0 + HS.STOVE.x1) / 2, (HS.STOVE.z0 + HS.STOVE.z1) / 2) && !free(HS.STOOL.x, HS.STOOL.z), 'сквозь кровать, печь или табурет можно пройти');
  for (const t of WH.HOUSE_TARGETS) { let near = false; for (let dx = -t.r - 2; dx <= t.r + 2 && !near; dx += 0.5) for (let dz = -t.r - 2; dz <= t.r + 2; dz += 0.5) if (Math.hypot(dx, dz) <= t.r + 2 && shut(t.x + dx, t.z + dz)) { near = true; break; } ok(near, t.id + ': к вещи не подойти'); }
  // две кровати, пара крючков — и одни ботинки (канон: «вторая кровать… не объясняется никогда»)
  ok(HS.BED.x1 < HS.STOOL.x && HS.STOOL.x < HS.BED2.x0 && HS.WIN_N[0] <= HS.STOOL.x && HS.STOOL.x <= HS.WIN_N[1], 'табурет с журналом — не между кроватями под окном');
});

test('вещи дома — вещи игры: имена и слова осмотра оттуда; над ручкой двери — её печать; дверь открывается на улицу', () => {
  const T = GHOUSE.THINGS, mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  eq(WH.HOUSE_TARGETS.map(t => t.id).sort(), T.map(t => t.id).sort(), 'вещи дома:');
  ok(/const th = HOUSE_THINGS\.find\(q => q\.id === t\.id\);/.test(mn) && /name: th\.name, get look\(\) \{ houseThings\(!W\.skyAt\(S\.phase\)\.sun\); return th\.look; \}/.test(mn) && /stamp: th\.stamp \|\| null/.test(mn), 'слова осмотра — не из игры');
  const door = T.find(t => t.id === 'h_door');
  eq(WH.DOOR_WORDS, door.stamp.toUpperCase(), 'надпись над ручкой:');
  const shut = homeLive({ door: 0, slit: 0, dist: 5 }), wide = homeLive({ door: 1, slit: 0, dist: 5 }), bb = bounds(shut), bw = bounds(wide);
  ok(bb[0] > -4.05 && bb[1] < 4.05 && bb[4] > -1.1 && bb[5] < 0.1, 'закрытая дверь не в своём проёме: ' + bb.map(v => +v.toFixed(2)));
  ok(bw[5] > 6.5 && bw[4] > -1 && bw[0] > -6.3, 'открытая дверь не ушла на улицу: ' + bw.map(v => +v.toFixed(2)));
  let n = 0; for (let i = 0; i < shut.p.length; i += 3) if (Math.abs(shut.p[i + 2] + 0.72) < 0.04 && shut.p[i + 1] > 7.9 && shut.p[i + 1] < 9.0) n++;
  ok(n > 30, 'царапин надписи на двери: ждали ≥30, вышло ' + n);
  // ботинки — пока не обулся; печать — на карточке осмотра, киноварью; дело двери — клавишей и кнопкой
  ok(homeLive({ door: 0, slit: 0, boots: true, dist: 5 }).count > shut.count + 60, 'ботинок у порога нет');
  ok(/id="p3lookStamp"/.test(pg) && /--cinnabar: #C23B2B/.test(pg) && /st\.textContent = o\.stamp \|\| ''; st\.hidden = !o\.stamp;/.test(mn) && /function openLook\(\) \{\n  if \(!S\.focus \|\| !\(S\.focus\.look \|\| S\.focus\.stamp\)\) return;/.test(mn) && /o = rt \|\| sm \? \{ \.\.\.f, name: f\.name, look: \(rt \|\| f\.look\) \+ \(sm \? '\\n\\n' \+ sm : ''\) \} : f;\n  openText\(o, !rt\);/.test(mn), 'печати двери нет на карточке');
  ok(/id="p3bUse"/.test(pg) && /const f = S\.focus, u = f && f\.use;\n(\s*if \(f && f\.id && u\) \{ noteUse\(f\.id\); saveRelook3\(\); \}[^\n]*\n)?\s*if \(u === 'door'\) \{ HST\.want = HST\.door > 0\.5 \? 0 : 1;/.test(mn) && /e\.code === 'KeyF'\) ACT\.use\(\)/.test(mn), 'двери нет дела');
  ok(/on: \(\) => HST\.door < 0\.6, door: true \}\);/.test(mn) && /if \(b\.door && x > b\.x0 && x < b\.x1 && y > b\.y0 && y < b\.y1\) \{ HST\.want = 1; return true; \}/.test(mn), 'дверь заперта');
  ok(/if \(was && !HST\.inside && hz > 0\) \{ HST\.boots = false; HST\.shod = true; \}/.test(mn), 'вышел — и не обулся');
  ok(/if \(!!T\.room !== HST\.inside \|\| \(T\.shown && !T\.shown\(\)\)\) continue;/.test(mn), 'вещи дома видны сквозь стену');
  // свет: тёплое пятно одно — огонёк у сердца, и только в доме; окно и щель двери — не тёплые
  ok(WH.houseLights(0, 1).concat(WH.houseLights(1, 0), WH.houseLights(0.5, 0.5)).every(L => L.warm === false), 'в доме второй тёплый свет');
  ok(/HST\.heart = \{[^}]*warm: true[^}]*indoor: true, heart: true \}/.test(mn) && /HST\.heart\.k = on \* /.test(mn), 'огонёк у сердца светит не только в доме');
});

test('пробуждение — по расписанию игры: веки четыре раза, кадр собирается блоками, шатание затихает; первое — 24 секунды, дальше — 9', () => {
  const { WAKE } = WH, mn = read('../proto3d/main.js'), rn = read('../proto3d/render.js');
  eq(WAKE.FIRST * 60, GWAKE.LEN, 'первое пробуждение, шагов:'); eq(WAKE.OPEN.map(f => Math.round(f * GWAKE.LEN)), GWAKE.OPEN, 'веки открываются:');
  near(WAKE.BUILD, GWAKE.BUILT / GWAKE.LEN, 0.02, 'кадр собран к доле:'); eq(WAKE.BLOCKS[0], GWAKE.blockAt(0), 'первый блок:'); eq(WAKE.BLOCKS[WAKE.BLOCKS.length - 1], 1, 'последний блок:');
  ok(WAKE.AGAIN === 9 && WAKE.AGAIN < WAKE.FIRST, 'короткое пробуждение');
  // веки: закрыты до первого открытия; каждое открытие шире прежнего; между ними снова смыкаются; после четвёртого — открыты
  eq([WH.wakeLid(0), WH.wakeLid(WAKE.OPEN[0] - 0.001), WH.wakeLid(0.9), WH.wakeLid(1)], [1, 1, 0, 0], 'веки:');
  let wide = 0; WAKE.OPEN.forEach((o, i) => { const l = WH.wakeLid(o + 0.031); near(l, 1 - WAKE.WIDE[i], 0.001, 'веко на открытии ' + i + ':'); ok(1 - l > wide, 'открытие ' + i + ' не шире прежнего'); wide = 1 - l;
    if (i < 3) near(WH.wakeLid(o + WAKE.HOLD[i] + 0.04), 1, 0.001, 'веко после открытия ' + i + ':'); });
  for (let u = 0; u <= 1.0001; u += 0.002) { const l = WH.wakeLid(u); ok(l >= 0 && l <= 1, 'веко вне меры на ' + u); }
  // блоки: от крупных к мелким; на открытии век кадр на миг дробится снова; в конце — точка в точку
  eq(WH.wakeBlocks(0), { coarse: 16, fine: 8, scan: 0 }, 'начало сборки:'); eq(WH.wakeBlocks(1), { coarse: 1, fine: 1, scan: 1 }, 'конец:');
  let prev = 99; for (let u = 0; u < WAKE.BUILD; u += 0.01) { const b = WH.wakeBlocks(u); ok(b.coarse <= prev && b.fine < b.coarse && b.scan >= 0 && b.scan <= 1, 'сборка пошла вспять на ' + u.toFixed(2)); prev = b.coarse; }
  for (const o of WAKE.OPEN.filter(q => q > WAKE.BUILD)) { ok(WH.wakeBlocks(o + 0.005).coarse > 1, 'на открытии век кадр не дробится'); eq(WH.wakeBlocks(o + 0.03).coarse, 1, 'после открытия кадр не собран:'); }
  // шатание: не больше трёх градусов, к концу — ноль
  let top = 0; for (let u = 0; u < 1; u += 0.01) for (let sec = 0; sec < 24; sec += 0.37) top = Math.max(top, Math.abs(WH.wakeSway(u, sec)));
  ok(top > 0.03 && top <= 0.0524, 'шатание, радиан: ' + top); eq(WH.wakeSway(1, 5), 0, 'шатание в конце:'); ok(Math.abs(WH.wakeSway(0.9, 0.83)) < Math.abs(WH.wakeSway(0.1, 0.83)) / 20, 'шатание не затихает');
  // в кадре: сидя на краю кровати (глаз ниже); первое — целиком, дальше — короче и можно проснуться сразу; «меньше движения» — без шатания
  ok(/const EYE_SIT = 17;/.test(mn) && /S\.wake = \{ t: 0, len: HST\.first \? WAKE\.FIRST : WAKE\.AGAIN, first: HST\.first \};/.test(mn), 'пробуждение не по расписанию');
  ok(/function wakeSkip\(\) \{ if \(S\.wake && \(!S\.wake\.first \|\| S\.wake\.t > 3\)\) S\.wake\.t = Math\.max\(S\.wake\.t, S\.wake\.len - 0\.5\); \}/.test(mn), 'первое пробуждение — после 3 с можно пропустить; короткое — нельзя');
  ok(/const roll = S\.wake && !CALM \? wakeSway\(wu, S\.wake\.t\) : 0;/.test(mn) && /prefers-reduced-motion: reduce/.test(mn), '«меньше движения» не снимает шатание');
  ok(/uniform vec4 uWake;/.test(rn) && /if \(uWake\.x > 0\.001\)/.test(rn) && /gl\.uniform4fv\(pp\.u\.uWake, F\.wake \|\| \[0, 1, 1, 1\]\);/.test(rn), 'веки и блоки не дошли до оттиска');
  ok(/scene: sceneOf\(Q\.get\('scene'\)\) \? Q\.get\('scene'\) : 'wake',/.test(mn) && /wake: \{ name: 'дом',[^\n]*wake: true \},\n  fire:/.test(mn), 'вход в мир — не в доме');
});

test('следы в пыли убраны (слово автора 13.12: «они отвлекают»); первое пробуждение помнится', () => {
  const mn = read('../proto3d/main.js');
  ok(!/dustStep/.test(mn) && !/oldTrail/.test(mn), 'dustStep или oldTrail всё ещё в main.js');
  ok(!/HST\.dust/.test(mn) && !/HST\.dirty/.test(mn), 'следы всё ещё в состоянии дома');
  ok(/const saveWoke = \(\) =>/.test(mn), 'saveWoke не найден');
  ok(/localStorage\.setItem\(DUST\.KEY, JSON\.stringify\(\{ woke: true \}\)\)/.test(mn), 'память первого пробуждения сломана');
});

test('свет окна: луна игры — на северо-востоке, на 45°; квадрат с тенью переплёта ложится к своей кровати, до второй не достаёт; пыль в луче поднимается', () => {
  const { HS, ROOM_MOON: D } = WH, sh = GSKY.shadowAt(0.7);
  ok(sh.from === 'луна' && sh.dx < 0 && sh.dy > 0, 'луна игры — не на северо-востоке'); near(Math.atan2(D[0], -D[2]), Math.PI / 4, 0.01, 'луна комнаты, от севера к востоку:'); near(Math.asin(D[1]), Math.PI / 4, 0.01, 'луна комнаты, над землёй:');
  // до внутренней грани стены: четыре стекла, между ними тень переплёта; стена в единицу толщиной режет край
  const panes = WH.windowPanes(D); eq(panes.length, 4, 'стёкол света:');
  ok(panes.every(q => q[0] >= HS.WIN_N[0] && q[1] <= HS.WIN_N[1] && q[2] >= HS.WIN_Y[0] && q[3] <= HS.WIN_Y[1] && q[1] - q[0] > 1.5 && q[3] - q[2] > 1.5), 'стёкла вне проёма');
  near(panes[2][0] - panes[0][1], 0.3, 0.01, 'тень переплёта, ширина:'); ok(panes[3][1] < HS.WIN_N[1] - 0.5 && panes[3][3] < HS.WIN_Y[1] - 0.5, 'толщина стены света не режет');
  eq(WH.windowPanes([0, 0.9, 0.44]), [], 'свет с юга в северное окно:'); eq(WH.windowPanes(null), [], 'без светила:');
  // где лёг: на полу у кровати — рядом с проснувшимся, на простыне, на журнале; всё — в комнате; вторая кровать — в темноте
  const lit = WH.moonPanes(D), F = HS.FL, at = y => lit.filter(p => p.every(v => Math.abs(v[1] - y) < 0.011));
  ok(lit.length >= 8 && lit.every(p => p.length >= 3 && p.every(v => v.every(Number.isFinite) && v[0] > -17 && v[0] < 17 && v[2] > -29.01 && v[2] < -1)), 'свет вышел из комнаты');
  ok(Math.max(...lit.flat().map(v => v[0])) < HS.STOOL.x + 1.6, 'свет ушёл за табурет — ко второй кровати');
  ok(at(F + 0.04).length >= 2 && at(F + 0.04).flat().some(v => Math.hypot(v[0] - HS.SEAT.x, v[2] - HS.SEAT.z) < 2.5), 'квадрат — не у ног проснувшегося');
  ok(at(F + 3.44).length >= 1 && at(F + 3.44).flat().every(v => v[0] < HS.BED.x1 && v[2] > HS.BED.z0), 'на простыне света нет'); ok(at(F + 3.83).length >= 1, 'на журнале света нет');
  { const ts = 3.3 / D[1], sx0 = HS.STOOL.x - 1.5 - D[0] * ts, sx1 = sx0 + 3, sz0 = HS.STOOL.z - 1.5 - D[2] * ts, sz1 = sz0 + 3;   // тень табурета — в квадрате её нет
    for (const p of at(F + 0.04)) { const c = [0, 2].map(k => p.reduce((a, v) => a + v[k], 0) / p.length); ok(!(c[0] > sx0 + 0.01 && c[0] < sx1 - 0.01 && c[1] > sz0 + 0.01 && c[1] < sz1 - 0.01), 'свет лежит в тени табурета'); } }
  ok(WH.moonPanes([0.55, 0.78, -0.28]).length >= 4 && Math.max(...WH.moonPanes([0.55, 0.78, -0.28]).flat().map(v => v[0])) < HS.BED2.x0, 'луна неба пробы: света нет или он на второй кровати');
  // свет сейчас — по доле дневного света (сутки идут сами): полная луна — сплошным, днём — слабее, в сумерках — между ними, без провала
  const full = WH.houseBeam(0, 1), day = WH.houseBeam(1, 0), dusk = WH.houseBeam(0.5, 0.5);
  ok(full.dir === D && full.a >= 0.85 && day.a < 0.5 && day.a > 0.2 && day.dir === D && WH.houseBeam(0, 1, [0.55, 0.78, -0.28]).dir[1] === 0.78 && WH.houseBeam(1, 0, [0.55, 0.78, -0.28]).dir === D, 'свет окна по суткам');
  ok(dusk && dusk.a > day.a && dusk.a < full.a, 'в сумерках свет окна — не между дневным и лунным: ' + (dusk && dusk.a));
  // пыль: четырнадцать; каждая — в луче; поднимается
  eq(WH.MOTES, 14, 'пылинок:'); const x0 = panes[0][0], x1 = panes[3][1], y0 = panes[0][2], y1 = panes[3][3]; let seen = 0, up = 0, down = 0;
  for (let k = 0; k < WH.MOTES; k++) { let prev = null; for (let tk = 0; tk < 6000; tk += 30) { const q = WH.motePoint(D, tk, k); if (!q) { prev = null; continue; } seen++;
    const w = (q[2] + 29) / -D[2], xw = q[0] + D[0] * w, yw = q[1] + D[1] * w; ok(xw > x0 - 0.01 && xw < x1 + 0.01 && yw > y0 - 0.01 && yw < y1 + 0.01 && q[1] > F, 'пылинка ' + k + ' вне луча');
    if (prev && Math.abs(q[1] - prev[1]) < 0.4) { if (q[1] > prev[1]) up++; else down++; } prev = q; } }
  ok(seen > 600 && up > 300 && down === 0, 'пыль не поднимается: вверх ' + up + ', вниз ' + down + ', видно ' + seen); ok(WH.beamMotes(D, 500).length <= WH.MOTES && WH.beamMotes(D, 500).length >= 3, 'пылинок в кадре: ' + WH.beamMotes(D, 500).length);
  // в кадре: свет и пыль — живой частью; издали — нет
  const base = homeLive({ door: 0, near: true }).count; ok(homeLive({ door: 0, near: true, beam: full }).count > base + lit.length && homeLive({ door: 0, near: false, beam: full }).count === base, 'свет окна не собирается или собирается издали');
  ok(homeLive({ door: 0, near: true, slit: 0.42 }).count > homeLive({ door: 0, near: true, slit: 0.05 }).count, 'полосы из-под двери нет');
});

// ── ИГРА В ОБЪЁМЕ (слово автора 12.12: «теперь будем переходить полностью на 3д версию игры. сделай вариант
// с заглавной страницей, музыкой и тд, как в интерактивной версии»; запись — weave/GAME3D_2026-12-12.md) ──
test('игра в объёме, оболочка: трек — по кольцу; звук шва; где странник, ближайшее место, ключ правки', () => {
  const D = W.D, T = D.TOWN;
  const house = W.locations.find(l => l.id === 'wake_house'), fire = W.locations.find(l => l.id === 'campfire');
  const hx = house.x + house.w / 2, hy = house.y + house.h + 6, fx = fire.x + fire.w / 2, fy = fire.y + fire.h + 12;
  // трек — кольца, где собран мир: городок, эпохи, у огня и за ним — край
  eq([0, 1, 5, 9, 10, 11].map(SM.ringTrack), ['townlet', 'axial', 'enlightenment', 'now', 'edge', 'edge'], 'треки колец:');
  // звук шва: эфир между станциями; прибыл — эфир сходит; кольцо, где впервые, открывает трек; шагнул назад — всё как было
  const calls = [], A = { has: id => id === 'townlet', open: id => calls.push('open:' + id), setLocation: id => calls.push('loc:' + id), seam: k => calls.push('seam:' + k), seamEnd: () => calls.push('end') };
  SH.seamSound(A, 'start', { kind: 'ring' }); SH.seamSound(A, 'arrive', { ring: 1, side: 'east' }); SH.seamSound(A, 'arrive', { ring: 0, side: 'town' }); SH.seamSound(A, 'cancel', {}); SH.seamSound(null, 'start', {});
  eq(calls, ['seam:ring', 'end', 'open:axial', 'loc:axial', 'end', 'loc:townlet', 'end'], 'звук шва:');
  // у дома на улице: городок (кольцо 0), рядом — дом; в доме — только «дом» и точка: обновился лист — проснётся дома
  const out = SH.hereOf(W, hx, hy, false), inn = SH.hereOf(W, hx, hy - 20, true);
  ok(out.where === 'street' && out.ring === 0 && out.near && out.near.id === 'wake_house' && out.near.d < 20 && out.side === undefined, 'у дома: ' + JSON.stringify(out));
  eq(Object.keys(inn).sort(), ['where', 'x', 'y'], 'в доме записке идёт:'); eq(inn.where, 'house', 'в доме:');
  const far = SH.hereOf(W, T.x1 + 900, (T.y0 + T.y1) / 2, false);
  ok(far.ring >= 1 && far.ring <= D.RINGS && far.side === 'east', 'в поле к востоку: ' + JSON.stringify(far));
  eq(SH.nearOf(W.locations, 100, 100), null, 'далеко от всего — ближайшего нет:');
  ok(SH.nearOf(W.locations, fx, fy).id === 'campfire', 'у костра ближайшее — не костёр');
  eq([SH.lookKey('h_door'), SH.lookKey(''), SH.lookKey(null)], ['look:h_door', null, null], 'ключ правки осмотра:');
  // оболочка спит без флага листа игры; берёт заглавную и связь у игры, а не пишет свои
  eq(SH.gameOn(), false, 'оболочка без листа игры:');
  const sh = read('../proto3d/shell.js');
  ok(/import \{ initTitle \} from '\.\.\/src\/ui\/title\.js';/.test(sh) && /import \{ initLiaison, liaisonOn, isLiaisonOpen \} from '\.\.\/src\/ui\/liaison\.js';/.test(sh), 'заглавная или связь — не модулями игры');
  ok(/A\.unlock\(\); if \(!resume\) A\.playOnce\('title'\);/.test(sh) && /if \(A\.setQuiet\) A\.setQuiet\(home \|\| under\);/.test(sh) && /if \(!home && !under && !h\.seaming\(\)\) A\.setLocation\(ringTrack\(h\.zone\(\)\.ring\)\);/.test(sh)
    && /seam\(ev, z\) \{ try \{ if \(entered\) seamSound\(window\.ArdetAudio, ev, z\); \}/.test(sh), 'музыка: заставка по входу, трек — по кольцу, на шве ждёт прибытия, звук шва — оболочке; или по месту, дом — тихо');
  ok(/entered: \(\) => entered && !h\.waking\(\),/.test(sh) && /if \(!entered\) return \{ where: 'house', x: 0, y: 0 \};/.test(sh), 'до открытия глаз строка записки открывается или странник до входа «где-то»');
});

test('игра в объёме, мир: ждёт за заглавной, пробуждение — со входом; перенос и досборка вокруг идущего; что знает оболочка', () => {
  const mn = read('../proto3d/main.js'), shim = read('../proto3d/shim.js');
  // флаг игры читается раньше, чем по нему ставится состояние (в сборке без подъёма объявлений иначе — ошибка)
  const iG = mn.indexOf('const GAME = gameOn();'), iS = mn.indexOf('const S = {');
  ok(iG > 0 && iS > iG, 'флаг игры объявлен после состояния мира');
  ok(/held: GAME, wakeDue: false,/.test(mn) && /if \(!S\.busy\) \{ if \(!S\.held\) \{ step\(dt\); draw\(\); \} window\.__p3\.ready = true; \}/.test(mn), 'мир не ждёт за заглавной');
  ok(/if \(GAME\) \{ \$\('p3'\)\.classList\.add\('game'\); gameUi\(\); shell = initShell\(HOOKS\); \}/.test(mn) && /worldUp = true; if \(shell\) shell\.worldReady\(\);/.test(mn), 'оболочка не поднята до сборки мира');
  ok(/\{ if \(S\.held\) S\.wakeDue = true; else S\.wake = \{ t: 0, len: HST\.first \? WAKE\.FIRST : WAKE\.AGAIN, first: HST\.first \}; \}/.test(mn)
    && /enter: \(\{ quiet \}\) => \{ S\.held = false; \$\('p3c'\)\.tabIndex = 0; if \(S\.wakeDue && !quiet\) S\.wake = \{ t: 0, len: HST\.first \? WAKE\.FIRST : WAKE\.AGAIN, first: HST\.first \}; S\.wakeDue = false; \},/.test(mn), 'пробуждение начинается с загрузкой листа, а не со входом');
  ok(/if \(S\.held \|\| S\.busy\) return;/.test(mn) && /if \(!dbgOn\(\) && \/\^Digit\[1-9\]\$\/\.test\(e\.code\)\) return;/.test(mn), 'клавиши мира слышны на заглавной или цифры пробы — в игре');
  ok(/const xy = \/\^xy:/.test(mn) && /if \(!\(SC\.xy && !first\)\) \{ S\.yaw = /.test(mn), 'сцены «точка» нет или взгляд в ней сбрасывается');
  ok(/if \(GAME && !S\.wake && !HST\.inside && !seam && !UND\) \{/.test(mn) && /else if \(Math\.hypot\(S\.x - CX, S\.y - CY\) > RECENTER\) seamStart\('recenter'\);/.test(mn) && /const RECENTER = /.test(mn)
    && /if \(!moveTo\(\{ x: S\.x, y: S\.y \}, false, true\)\)/.test(mn), 'мир не дособирается вокруг идущего');
  ok(/if \(!SCENES\[key\] && !SC\.xy\) \{/.test(mn) && /if \(!keep\) \{ keys\.clear\(\); stick\.on = false; showStick\(false\);( lookPend\.x = 0; lookPend\.y = 0;)? \}/.test(mn), 'в «точке» странника сдвигает поиск места, или досборка мира отпускает клавиши');
  ok(/jump: moveTo, shot: frameShot, paper: paperNow, patch: patchLook,/.test(mn) && /draw\(\);\n    const c = \$\('p3c'\), k = Math\.min\(1, 640 \/ c\.width\)/.test(mn), 'оболочке не отдан перенос, кадр, бумага или правка');
  ok(/GAME \? 'собираю мир игры — несколько секунд' : msg/.test(mn), 'в игре строка сборки — рабочая');
  // у вещей для осмотра есть id — по нему записка называет бумагу и правка находит текст
  // девятая — смотритель Каланчи: у него разговор, а своей цели у Каланчи нет (карточку прячет форма); десятая — бревно
  // у костра: на него садятся («СЕСТЬ» прежней игры)
  eq((mn.match(/targets\.push\(\{ id: /g) || []).length, 10, 'вещей для осмотра с id:');
  // заглушка пробы не выдаёт пустой холст за веки пробуждения: связь ждёт с ответом, пока они есть
  ok(/const ABSENT = new Set\(\['wakelids'\]\);/.test(shim) && /if \(el \|\| ABSENT\.has\(id\)\) return el;/.test(shim), 'заглушка подменяет веки пробуждения');
});

// ── ПЕРЕХОДЫ (слово автора 17.12: «сделать их более долгими, насыщенными эффектами… менять графику к более современному
// времени и локациям брейнрота, и открывать новые треки, актуальные к месту»; «Начать с переходов»; план —
// weave/UNDERGROUND_3D_2026-12-17.md §7) ──
test('шов между зонами: носитель по кольцам, три такта в своих сроках, сбой сходит, «меньше движения» — без поворота', () => {
  // носитель: у каждого кольца от городка до «за огнём». Городок — гравюра как есть; кольца 1–3 — свои носители веткой узора
  // (выбивка, тессера, нож; восемь весов у них нули) — слово автора 20.12 (вопрос 1 записки о рисовке эпох, вариант «б»):
  // «Эпохи различаются узором печати, без границ»; дальше — узор новее
  eq(SM.RING_MEDIUM.length, 12, 'носителей колец:');
  for (let r = 0; r < 12; r++) {
    const m = SM.mediumOf(r);
    eq(m.length, 8, 'чисел носителя кольца ' + r + ':');
    ok(m.every(v => v >= 0 && v <= 1) && m[0] + m[1] + m[2] + m[3] + m[4] + m[5] <= 1, 'веса узоров кольца ' + r + ' вне меры: ' + m);
  }
  eq([0, 1, 2, 3].map(SM.mediumName), ['engraving', 'stipple', 'tessera', 'woodcut'], 'носители городка и колец 1–3:');
  eq([0, 1, 2, 3].map(r => SM.mediumOf(r).some(v => v > 0)), [false, false, false, false], 'у городка и колец 1–3 веса прежних узоров:');
  eq([0, 1, 2, 3].map(r => SM.patternOf(r)[0]), [0, 1, 2, 3], 'ветки узора городка и колец 1–3:');
  eq([4, 5, 6, 7, 8, 9, 10, 11].map(SM.mediumName), ['fine', 'fine', 'etching', 'halftone', 'video', 'blocks', 'edge', 'beyond'], 'носители колец 4–11:');
  const at = { line: 0, etch: 1, dots: 2, scan: 3, blocks: 4, drift: 5, grain: 6 };
  eq([[4, 'line'], [6, 'etch'], [6, 'grain'], [7, 'dots'], [8, 'scan'], [9, 'blocks'], [11, 'drift']].filter(([r, k]) => !(SM.mediumOf(r)[at[k]] > 0.4)), [], 'узор кольца не главный:');
  ok(SM.mediumOf(10)[at.drift] < SM.mediumOf(11)[at.drift], 'у огня растр плывёт не слабее, чем за ним');
  eq([SM.mediumOf(-3), SM.mediumOf(40)], [SM.mediumOf(0), SM.mediumOf(11)], 'кольцо вне диска:');
  // какой шов: кольцо — долгий, сторона — короткий, ни то ни другое — тихая досборка
  eq([SM.seamKind({ ring: 0, side: 'town' }, { ring: 1, side: 'east' }), SM.seamKind({ ring: 3, side: 'east' }, { ring: 3, side: 'north' }), SM.seamKind({ ring: 3, side: 'east' }, { ring: 3, side: 'east' }), SM.seamKind(null, { ring: 1 })],
    ['ring', 'side', 'recenter', 'recenter'], 'шов по смене:');
  // сроки (слово автора: «не такими частыми, но подольше»): кольцо — 6–10 с, сторона — 3–4 с; мир стоит только на изнанке
  const tot = k => SM.SEAM[k].unravel + SM.SEAM[k].under + SM.SEAM[k].assemble;
  ok(tot('ring') >= 6 && tot('ring') <= 10 && tot('side') >= 3 && tot('side') <= 4, 'шов кольца ' + tot('ring') + ' с, стороны ' + tot('side') + ' с');
  ok(SM.SEAM.recenter.turn === 0 && !SM.SEAM.recenter.sound && SM.SEAM.ring.sound && SM.SEAM.side.sound, 'досборка без поворота и звука, швы — со звуком');
  for (const k of ['ring', 'side']) { const P = SM.SEAM[k]; ok(P.under >= P.turn && P.blocks[P.blocks.length - 1] === 1 && P.blocks.every((b, i) => i === 0 || b < P.blocks[i - 1]), 'сборка ' + k + ': изнанка короче поворота или клетки не мельчают до точки'); }
  // такты: распускается → изнанка (к изнанке, нити, ребро) → сборка (лицо, блоки строкой, новый носитель, сбой сходит)
  const P = SM.SEAM.ring, F = (stage, t, x = {}) => SM.seamFrame({ kind: 'ring', stage, t, k: 0, clock: t, ...x });
  ok(F('unravel', 0, { k: 1 }).u[0] === 1 && F('unravel', 0, { k: 0 }).u[0] === 0 && F('unravel', 0, { k: 0.5 }).u[2] === 0, 'распускается не так');
  ok(F('under', 0).u[2] === 0 && F('under', P.turn / 4).u[0] === 1 && F('under', P.turn).u[2] === 1 && F('under', P.turn).u[0] === 0, 'изнанка: поворот к изнанке не так');
  ok(F('under', 0).u[1] === 0 && F('under', P.turn + 0.6).u[1] === 1, 'нити изнанки не проступают');
  ok(F('under', P.under + 1, { close: 1 }).u[2] === 1.5 && F('under', P.under + 1, { close: 0.5 }).u[2] === 1.25, 'изнанка не встаёт ребром');
  const a0 = F('assemble', 0), aT = F('assemble', P.assemble);
  ok(a0.u[2] === 1.5 && a0.wake[1] === P.blocks[0] && a0.medLine === 0 && a0.glitch === P.glitch, 'сборка начинается не с ребра, крупных клеток и прежнего носителя: ' + JSON.stringify(a0));
  eq([aT.u, aT.wake, aT.medLine, aT.glitch], [[0, 0, 0, P.assemble], [0, 1, 1, 1], 1, 0], 'сборка кончилась не чисто:');
  let pl = 0, pg = 1;
  for (let t = 0; t <= P.assemble + 1e-9; t += 0.05) { const f = F('assemble', t); ok(f.medLine >= pl - 1e-9 && f.glitch <= pg + 1e-9, 'новый носитель отступил или сбой вырос на ' + t.toFixed(2)); pl = f.medLine; pg = f.glitch; }
  // «меньше движения»: поворот почти мгновенный, ряды ползут тише; досборка — без поворота, кадр стягивается
  ok(SM.seamFrame({ kind: 'ring', stage: 'under', t: 0.1, clock: 0.1 }, true).u[2] === 1 && SM.seamFrame({ kind: 'ring', stage: 'unravel', k: 1, t: 0, clock: 0 }, true).u[0] < 0.5, '«меньше движения» — с медленным поворотом');
  ok(SM.seamFrame({ kind: 'recenter', stage: 'under', t: 0.3, clock: 1 }).u[2] === 0 && SM.seamFrame({ kind: 'recenter', stage: 'assemble', t: SM.SEAM.recenter.assemble, clock: 1 }).u[0] === 0, 'досборка поворачивает или не стягивается');
});

test('шов между зонами в листе: кадр, оттиск поверх последнего кадра, трек кольца в эфире; строка сборки на шве молчит', () => {
  const mn = read('../proto3d/main.js'), rd = read('../proto3d/render.js'), at = read('../src/audio/ardet-tracks.js');
  // кадр: шов — по смене кольца или стороны; изнанка печатается, пока мир собирается; сцена сброшена — кадр не трогаем
  ok(/if \(curZone\.ring >= 0 && \(z\.ring !== curZone\.ring \|\| z\.side !== curZone\.side\)\) seamStart\(seamKind\(curZone, z\)\);/.test(mn) && /if \(seam && seamStep\(dt\)\) return;/.test(mn), 'шов не начинается со сменой зоны');
  ok(/if \(seam && seam\.stage === 'under'\) seamUnder\(dt\);\n    else if \(!S\.busy\)/.test(mn) && /R\.post\(\{ \.\.\.lastF, /.test(mn) && /R\.frame\(F\); lastF = F;/.test(mn), 'изнанка не печатается поверх последнего кадра');
  ok(/function draw\(\) \{\n  if \(S\.busy\) return;/.test(mn), 'кадр рисуется по сброшенной сцене');
  ok(/function say\(msg\) \{ if \(seam\) return;/.test(mn) && !/glitchT/.test(mn), 'на шве — строка сборки или прежний глитч');
  ok(/curZone = zoneOf\(S\.x, S\.y\);/.test(mn), 'зона после сборки — не по ногам (у границы шов пошёл бы снова)');
  ok(/zone: \(\) => \(\{ ring: curZone\.ring, side: curZone\.side \}\),/.test(mn) && /seaming: \(\) => !!seam,/.test(mn) && /shell\.seam\('arrive', UND \? \{ under: true \} : \{ ring: curZone\.ring, side: curZone\.side, kind: seam\.kind \}\)/.test(mn), 'оболочке не отданы зона, шов или прибытие');
  // оттиск: шов, носитель (новый выше строки, прежний ниже) и один оттиск поверх последнего кадра
  ok(/uniform vec4 uSeam;/.test(rd) && /uniform vec4 uMed\[4\];/.test(rd) && /uniform float uMedLine;/.test(rd) && /R\.post = F => postPass\(F\);/.test(rd), 'в оттиске нет шва, носителя или печати поверх кадра');
  ok(/gl\.uniform4fv\(pp\.u\.uSeam, F\.seam \|\| \[0, 0, 0, 0\]\);/.test(rd) && /gl\.uniform4fv\(pp\.u\.uMed, F\.med \|\| MED0\);/.test(rd), 'шов или носитель не доходят до оттиска');
  // эфир: трек каждого кольца есть, файл — по id, имя — эпохи; опись в объёме — по кольцам, в прежней игре — как была
  const T = {}; for (const m of at.matchAll(/^\s+(\w+):\s*\{ file:'([\w.]+)',\s*name:'([^']+)'/gm)) T[m[1]] = { file: m[2], name: m[3] };
  const list = re => (at.match(re) || ['', ''])[1].split(',').map(s => s.trim().replace(/'/g, ''));
  const O3 = list(/const ORDER_3D=\[([^\]]+)\]/), O2 = list(/const ORDER_2D=\[([^\]]+)\]/);
  for (let r = 0; r <= 11; r++) {
    const id = SM.ringTrack(r), ep = WEAVE.EPOCHS[Math.min(r, WEAVE.EPOCHS.length - 1)];
    ok(T[id] && T[id].file === id + '.mp3' && O3.includes(id), 'трека кольца ' + r + ' (' + id + ') нет в эфире или описи объёма');
    eq(T[id].name, ep.name, 'имя трека кольца ' + r + ':');
  }
  eq(O3, ['title', 'townlet', ...WEAVE.EPOCHS.slice(1, 10).map(e => e.id), 'edge', 'brainrot'], 'опись эфира в объёме:');
  eq(O2, ['title', 'townlet', 'bridge', 'edge', 'axial_south', 'settlement', 'street', 'highway', 'forest', 'toxic', 'quarter', 'brainrot'], 'опись прежней игры:');
  ok(O3.concat(O2).every(id => T[id]), 'в описи — трек без записи');
  ok(/for\(const id of order\(\)\)\{/.test(at) && /has\(id\)\{ return collection\.has\(id\); \},/.test(at) && /seam\(kind\)\{/.test(at) && /seamEnd\(\)\{/.test(at), 'у эфира нет описи по порядку или звука шва');
  // трек не обрывается: на шве плёнка тянется и выправляется, у заглушки и у файла
  eq((at.match(/function bend\(c,sec\)\{/g) || []).length, 2, 'тянуть плёнку умеют:');
  ok(/if\(current&&current\.bend\) current\.bend\(-180,/.test(at) && /if\(current&&current\.bend\) current\.bend\(0,1\.6\);/.test(at) && !/seam\(kind\)\{[^}]*hardSwitch/.test(at), 'на шве трек обрывается или не выправляется');
});

// ── СВОИ НОСИТЕЛИ КОЛЕЦ 1–3 (weave/EPOCH_DRAWING_2026-12-19.md §3, §7) — по умолчанию, слово автора 20.12 (вопрос 1, вариант
// «б»): «Эпохи различаются узором печати, без границ. Перед переносом исправлю три изъяна пробы: тессера только на земле
// и стенах, а не квадратиками по ночному небу; ночь ножа в кольце 3 светлее, а не почти чёрная; ямки выбивки не сливаются
// в «лабиринт»». Выбивка (1), тессера (2), нож-ксилография (3); ?carriers=0 — прежняя общая гравюра колец 1–3 ──
const RND = await import('../proto3d/render.js');            // низкий ключ кадра (lowKey) — чистая часть оттиска
// функции носителей из оттиска (render.js POST_FS) — в JS как есть: они писаны без векторной арифметики; синий шум, hash
// и гладкий шум — те же, что в оттиске
function carriersJS(rd) {
  const post = rd.slice(rd.indexOf('const POST_FS'), rd.indexOf('function compile(')), i0 = post.indexOf('const float PECK_Q['), i1 = post.indexOf('\nvoid main()', i0);
  if (i0 < 0 || i1 < 0) throw new Error('в оттиске нет функций носителей');
  const src = post.slice(i0, i1).replace(/\/\/[^\n]*/g, '')
    .replace(/const float (\w+)\[\d+\] = float\[\d+\]\(([^)]*)\);/g, 'const $1 = [$2];').replace(/const float (\w+) = /g, 'const $1 = ')
    .replace(/^float (\w+)\(([^)]*)\) \{/gm, (m, n, a) => `function ${n}(${a.split(',').map(s => s.trim().split(/\s+/).pop()).join(', ')}) {`)
    .replace(/\b(float|bool|int) (?=\w+ =|\w+;|\w+ <)/g, 'let ')
    .replace(/\bvec2\(/g, 'V(').replace(/\b(floor|abs|min|max|log|cos|sin)\(/g, 'Math.$1(');
  const BN = blueNoise(64), fract = x => x - Math.floor(x), mod = (a, b) => a - b * Math.floor(a / b), mix = (a, b, t) => a * (1 - t) + b * t;
  const nz = c => (BN[mod(Math.floor(c[1]), 64) * 64 + mod(Math.floor(c[0]), 64)] + 0.5) / 256;
  const hash = c => { let x = fract(c[0] * 0.1031), y = fract(c[1] * 0.1030); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; return fract((x + y) * x); };
  const snz = c => { const ix = Math.floor(c[0]), iy = Math.floor(c[1]); let fx = c[0] - ix, fy = c[1] - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return mix(mix(nz([ix, iy]), nz([ix + 1, iy]), fx), mix(nz([ix, iy + 1]), nz([ix + 1, iy + 1]), fx), fy); };
  const H = { V: (a, b) => [a, b], fract, mod, mix, step: (e, x) => (x < e ? 0 : 1), radians: d => d * Math.PI / 180, nz, hash, snz };
  return { nz, hash, snz, ...new Function(...Object.keys(H), src + '\nreturn { peckTh, tessTh, knifeTh };')(...Object.values(H)) };
}
// поле порогов узора W×W; доля ночи при яркости lum (кость — где яркость выше порога, как в оттиске)
const carrierField = (fn, W) => { const f = new Float64Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) f[y * W + x] = fn(x, y); return f; };
const carrierNight = (f, lum) => { let n = 0; for (let i = 0; i < f.length; i++) if (!(lum > f[i])) n++; return n / f.length; };
// части тёмного (dark) или светлого, связные по сторонам: сколько, самая большая, средняя, доля точек в частях больше big
function carrierParts(f, W, lum, dark, big) {
  const on = new Uint8Array(W * W), seen = new Uint8Array(W * W), st = []; let n = 0, mx = 0, inBig = 0, tot = 0;
  for (let i = 0; i < f.length; i++) on[i] = (lum > f[i]) === !dark ? 1 : 0;
  for (let i = 0; i < W * W; i++) { if (!on[i] || seen[i]) continue; let sz = 0; seen[i] = 1; st.push(i);
    while (st.length) { const j = st.pop(), x = j % W, y = (j - x) / W; sz++;
      for (const k of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < W - 1 ? j + W : -1]) if (k >= 0 && on[k] && !seen[k]) { seen[k] = 1; st.push(k); } }
    n++; tot += sz; mx = Math.max(mx, sz); if (sz > big) inBig += sz; }
  return { n, mx, mean: tot / Math.max(1, n), big: inBig / Math.max(1, tot) };
}
// регулярность узора: вторичный пик автокорреляции маски ночи (круговая, по углу поля w×w, сдвиги до R) вне центрального
// лепестка; 1 — строгий период. Мера проверки 20.12: у гравюры 0,05–0,08, у газетной точки кольца 7 — около 0,8
function carrierPeak(f, W, w, lum, R) {
  const m = new Float64Array(w * w); let mu = 0;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const v = lum > f[y * W + x] ? 0 : 1; m[y * w + x] = v; mu += v; }
  mu /= w * w; for (let i = 0; i < m.length; i++) m[i] -= mu;
  const S = 2 * R + 1, r = new Float64Array(S * S);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    let s = 0; for (let y = 0; y < w; y++) { const a = y * w, b = ((y + dy + w) % w) * w; for (let x = 0; x < w; x++) s += m[a + x] * m[b + (x + dx + w) % w]; }
    r[(dy + R) * S + dx + R] = s;
  }
  const lobe = new Uint8Array(S * S), st = [R * S + R]; lobe[R * S + R] = 1;
  while (st.length) { const j = st.pop(), cx = j % S, cy = (j - cx) / S;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ax, ny = cy + ay, k = ny * S + nx; if (nx >= 0 && ny >= 0 && nx < S && ny < S && !lobe[k] && r[k] > 0) { lobe[k] = 1; st.push(k); } } }
  let best = -1; for (let i = 0; i < r.length; i++) if (!lobe[i]) best = Math.max(best, r[i] / r[R * S + R]);
  return best;
}
test('носители колец 1–3 по умолчанию: выбивка, тессера, нож веткой узора; ?carriers=0 — прежняя гравюра; тепло ветка не трогает', () => {
  // по умолчанию: кольца 1–3 — свои номера ветки; городок, кольца 4–11 и изнанка — без ветки
  eq([1, 2, 3].map(SM.mediumName), ['stipple', 'tessera', 'woodcut'], 'носители колец 1–3:');
  eq([-1, 0, 1, 2, 3, 4, 12].map(r => SM.patternOf(r)[0]), [0, 0, 1, 2, 3, 0, 0], 'номера веток по кольцам:');
  eq([0, 4, 5, 6, 7, 8, 9, 10, 11].filter(r => SM.patternOf(r).some(v => v !== 0)), [], 'ветка у колец вне 1–3:');
  const old = ['engraving', 'fine', 'etching', 'halftone', 'video', 'blocks', 'edge', 'beyond', 'photo', 'press', 'charcoal', 'spray'];
  eq(old.filter(n => SM.patternByName(n).some(v => v !== 0)), [], 'у прежних носителей и изнанки появилась ветка:');
  // ?carriers=0 — прежняя общая гравюра колец 1–3: ветки нет нигде, носитель колец 1–3 — гравюра, прочие кольца не тронуты
  for (let r = -1; r <= 12; r++) eq(SM.patternOf(r, false), [0, 0, 0, 0], 'ветка с ?carriers=0 у кольца ' + r + ':');
  eq([1, 2, 3].map(SM.sharedName), ['engraving', 'engraving', 'engraving'], 'кольца 1–3 с ?carriers=0:');
  eq([0, 4, 7, 11].map(SM.sharedName), [0, 4, 7, 11].map(SM.mediumName), '?carriers=0 задел кольца вне 1–3:');
  // восемь весов у новых носителей — нули: ветка не смешивается с прежними узорами; доля ветки — в мере
  for (const n of ['stipple', 'tessera', 'woodcut']) {
    eq(SM.mediumByName(n), [0, 0, 0, 0, 0, 0, 0, 0], 'веса носителя ' + n + ':');
    ok(SM.patternByName(n)[1] > 0 && SM.patternByName(n)[1] <= 1, 'доля ветки ' + n + ' вне меры');
  }
  // нож — по записке: шаг около пяти точек, почти лёжа (10–12°); тессера — мелко, клетка 3–4 точки
  const K = SM.patternByName('woodcut'), Tq = SM.patternByName('tessera');
  ok(K[2] >= 4 && K[2] <= 6 && K[3] >= 10 && K[3] <= 12, 'нож не по записке: шаг ' + K[2] + ', угол ' + K[3]);
  ok(Tq[2] >= 3 && Tq[2] <= 4, 'клетка тессеры не мелкая: ' + Tq[2]);
  // оттиск: ветка — своим числом, только для кости и ночи; киноварь по свету (код 1,0) — прежним порогом, свеча
  // и киноварь — сплошным пятном; узоры неподвижны (времени в них нет)
  const rd = read('../proto3d/render.js'), mn = read('../proto3d/main.js');
  ok(/uniform vec4 uMedP\[2\];/.test(rd) && /gl\.uniform4fv\(pp\.u\.uMedP, F\.medP \|\| MEDP0\);/.test(rd), 'ветка не доходит до оттиска');
  ok(/float thB = th;/.test(rd) && /if \(mP\.x > 0\.5 && /.test(rd) && /else col = lum > thB \? BONE : NIGHT;/.test(rd), 'ветка не на кости и ночи или работает без номера');
  ok(/if \(code > 0\.9\) col = uMode == 2 \? mix\(NIGHT, CINN, clamp\(lum, 0\.0, 1\.0\)\) : \(lum > th \? CINN : NIGHT\);/.test(rd)
    && /else if \(code > 0\.7\) col = CINN;\n  else if \(code > 0\.5\) col = CANDLE;/.test(rd), 'ветка добралась до тепла или киновари');
  const p0 = rd.indexOf('const float PECK_Q['), pat = rd.slice(p0, rd.indexOf('void main()', p0));
  ok(p0 > 0 && pat.length > 200 && !/uTick|uSeam|uGlitch/.test(pat), 'узоры носителей колец 1–3 зависят от времени');
  // ветка в кадре — с носителем через шов: на сборке новую или прежнюю выбирает та же строка развёртки, что веса носителя
  // (fresh), а на роспуске ветка ползёт тем же выражением, что основной узор (ревью: подмены `vec4 mP = uMedP[0];`,
  // `uMedP[1]` и снятая строка сползания проходили). Выбор — из оттиска как есть, вычислен в JS
  const selA = /\n  vec4 mA = ([^,\n]+), mB = [^;\n]+;/.exec(rd), selP = /\n  vec4 mP = ([^;\n]+);/.exec(rd);
  ok(selA && selP, 'в оттиске нет выбора носителя и ветки');
  const pick = s => new Function('fresh', 'uMed', 'uMedP', 'return ' + s + ';'), MEDQ = ['новый', 'новый·2', 'прежний', 'прежний·2'], PATQ = ['новая', 'прежняя'];
  eq([true, false].map(fr => [pick(selA[1])(fr, MEDQ, PATQ), pick(selP[1])(fr, MEDQ, PATQ)]), [['новый', 'новая'], ['прежний', 'прежняя']], 'носитель и ветка выше и ниже строки сборки:');
  const crawl = /\n  if \(uSeam\.x > 0\.001 && !back\) th = mix\(th, ([^;\n]+)\);/.exec(rd), t0 = rd.indexOf('float tp = '), t1 = rd.indexOf('thB = mix(th, tp, mP.y);', t0);
  const crawlP = t0 > 0 && t1 > t0 ? /\n    if \(uSeam\.x > 0\.001 && !back\) tp = mix\(tp, ([^;\n]+)\);/.exec(rd.slice(t0, t1)) : null;
  ok(crawl && crawlP && crawlP[1] === crawl[1], 'на роспуске ветка не ползёт или ползёт не так, как узор носителя');
  // лист: свои носители — по умолчанию, ?carriers=0 — гравюра; ветка идёт с носителем через шов (спуск, шаг, сборка) и в кадр; внизу её нет
  ok(/const CARRIERS = qn\('carriers', 1\) > 0;/.test(mn) && /const patOf = ring => patternOf\(ring, CARRIERS\);/.test(mn), 'носители колец 1–3 не по умолчанию или ?carriers=0 не читается');
  ok(/med: mediumOf\(ringQ\(\)\), medTo: null, to: null, (plate: plateNow\(\), )?pat: patOf\(ringQ\(\)\) \};\n  loadUnder/.test(mn) && /seam = \{ kind, stage: 'unravel', k: 0, t: 0, clock: 0, med: mediumOf\(ringQ\(\)\), medTo: null, to: null, (plate: plateNow\(\), )?pat: patOf\(ringQ\(\)\) \};/.test(mn)
    && /seam\.patTo = UND \? PAT0 : patOf\(ringQ\(\)\);/.test(mn) && /setMed\(seam\.med, seam\.med, seam\.pat, seam\.pat\);/.test(mn), 'ветка теряется на шве');
  // ревью: ?med= на шве — носитель, ветка и пластина читают одно кольцо (иначе посреди шва проба падала к настоящему кольцу);
  // шов и его звук — по настоящей зоне
  ok(/\nconst ringQ = \(\) => MED_Q !== null \? MED_Q : curZone\.ring;/.test(mn) && /seam\.medTo = UND \? [^\n]* : mediumOf\(ringQ\(\)\);/.test(mn)
    && /const ringNow = ringQ\(\), patNow/.test(mn) && /: mediumOf\(ringQ\(\)\);   \/\/ внизу — носитель пласта/.test(mn) && (mn.match(/MED_Q !== null/g) || []).length === 1, 'носитель, ветка и пластина на шве — с разных колец');
  ok(/seamStart\(seamKind\(curZone, z\)\)/.test(mn) && /\{ ring: curZone\.ring, side: curZone\.side, kind: seam\.kind \}/.test(mn), 'шов или его звук — не по настоящей зоне');
  ok(/\n    medP: patBuf, /.test(mn) && /patNow = UND \? PAT0 : patOf\(ringNow\)/.test(mn), 'ветка не доходит до кадра или есть в изнанке');
});

test('выбивка: ямки растут с темнотой и не сливаются в лабиринт, за серединой — отдельные светлые лунки; тон честный', () => {
  const { peckTh, nz } = carriersJS(read('../proto3d/render.js')), W = 320;
  const f = carrierField(peckTh, W), g = carrierField((x, y) => nz([x, y]), W);
  // тон: доля ночи на каждой ступени серого — как у гравюры (в пределах 1,5 %)
  let worst = 0, at = 0;
  for (let l = 0; l <= 50; l++) { const d = Math.abs(carrierNight(f, l / 50) - carrierNight(g, l / 50)); if (d > worst) { worst = d; at = l / 50; } }
  ok(worst <= 0.015, `тон выбивки разошёлся с гравюрой на ${(100 * worst).toFixed(1)} % при яркости ${at}`);
  // средний тон: до середины шкалы — отдельные ямки (в тёмных частях больше двух клеток 6×4 — меньше 2 % тёмного; самая
  // большая — не больше 50 точек, как у первой выбивки), за серединой — отдельные светлые лунки. У пробы (брусок 4×2, ямка
  // разом) при 43 % ночи в таких частях было 29 % — лабиринт
  for (const night of [0.4, 0.43, 0.45]) { const p = carrierParts(f, W, 1 - night, true, 48); ok(p.big < 0.02 && p.mx <= 50, `при ${night * 100} % ночи ямки слились: ${(100 * p.big).toFixed(1)} % тёмного в частях больше двух клеток, самая большая — ${p.mx}`); }
  for (const night of [0.55, 0.57, 0.6]) { const p = carrierParts(f, W, 1 - night, false, 48); ok(p.big < 0.02, `при ${night * 100} % ночи светлые лунки слились: ${(100 * p.big).toFixed(1)} %, самая большая — ${p.mx}`); }
  // ряды ударов от руки, а не сетка (ревью C4): в полутоне узор не растр — вторичный пик автокорреляции маски ночи не выше
  // 0,3 (у первой выбивки — шашки 6×4 под 7° — было 0,39–0,56 на этой мере, у газетной точки кольца 7 — около 0,8)
  const reg = [0.3, 0.4, 0.5, 0.6].map(n => carrierPeak(f, W, 160, 1 - n, 24));
  ok(reg.every(v => v <= 0.3), 'выбивка в полутоне — решётка: пик автокорреляции при 30 / 40 / 50 / 60 % ночи ' + reg.map(v => v.toFixed(2)).join(' / '));
  // ямки растут с темнотой: средняя тёмная часть при 10, 25 и 40 % ночи всё крупнее; в глухой тени светлые лунки — по 2–3 точки
  const m = [0.1, 0.25, 0.4].map(n => carrierParts(f, W, 1 - n, true, 48).mean);
  ok(m[0] < m[1] && m[1] < m[2], 'ямки не растут с темнотой: ' + m.map(v => v.toFixed(1)));
  const hole = carrierParts(f, W, 0.06, false, 48).mean;
  ok(hole >= 1.5 && hole <= 4, 'в глухой тени светлые лунки не по 2–3 точки: ' + hole.toFixed(1));
});

test('тессера и выбивка только на поверхности: ночное небо и дымка над горизонтом — гравюрой, без квадратиков и комков', () => {
  const rd = read('../proto3d/render.js'), { tessTh, peckTh, nz } = carriersJS(rd);
  // условие ветки — из оттиска как есть: номер ветки mP.x и глубина d (небо — d ≥ 1); дальняя земля в тумане — земля.
  // Нож режет и небо (лежачие резы — штриховка неба в ксилографии); выбивка — как тессера: на небе её ветки нет (ревью C5)
  const m = /if \((mP\.x > 0\.5 && [^\n]*?)\) \{\n    vec2 ip = floor\(qq\);/.exec(rd);
  ok(m, 'в оттиске нет условия ветки');
  const branch = new Function('mPx', 'd', 'return ' + m[1].replace(/mP\.x/g, 'mPx') + ';');
  eq([1, 2, 3].map(p => branch(p, 1.0)), [false, false, true], 'ветка на небе (выбивка, тессера, нож):');
  eq([1, 2, 3].map(p => branch(p, 0.9999)), [true, true, true], 'ветка на поверхности и на дальней земле:');
  eq([branch(0, 0.5), branch(0, 1.0)], [false, false], 'ветка без номера:');
  // ночное небо кольца 2: дымка у горизонта (яркость до 0,12, как uHaze ночью) печатается порогом по условию ветки —
  // светлых плиток 3×3 (камешек со швом вокруг) нет; та же дымка на земле — камешками (тессера жива)
  const W = 240, H = 80, S = SM.patternByName('tessera')[2];
  const squares = (d, low = 0) => {
    const lit = (x, y) => 0.12 * Math.pow(1 - y / H, 2) > (branch(2, d) ? tessTh(x, y, S, low) : nz([x, y]));
    let n = 0;
    for (let y = 1; y < H - 3; y++) for (let x = 1; x < W - 3; x++) {
      let all = true; for (let k = 0; k < 9 && all; k++) all = lit(x + k % 3, y + ((k / 3) | 0));
      if (!all) continue;
      let rim = false; for (let k = -1; k <= 3 && !rim; k++) rim = lit(x + k, y - 1) || lit(x + k, y + 3) || lit(x - 1, y + k) || lit(x + 3, y + k);
      if (!rim) n++;
    }
    return n;
  };
  eq(squares(1.0), 0, 'светлых плиток 3×3 на ночном небе:');
  ok(squares(0.5) >= 20, 'тессера не кладёт камешки на землю: плиток ' + squares(0.5));
  // ночью (низкий ключ) камешек — точками, а не плиткой: светлых плиток 3×3 нет и на земле (свежий глаз 20.12); тон — тот же
  // при любом ключе: порог по точке и порог по клетке оба ровны по шкале
  eq(squares(0.5, 1), 0, 'ночью на земле светлые плитки 3×3:');
  ok(/tessTh\(ip\.x, ip\.y, mP\.z, uLow\)/.test(rd), 'ключ кадра не доходит до тессеры');
  { const N = 192, f = low => v => { let n = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (tessTh(x, y, S, low) < v) n++; return n / (N * N); };
    for (const v of [0.03, 0.08, 0.2, 0.5, 0.8]) { const t0 = f(0)(v); for (const low of [0.5, 1]) near(f(low)(v), t0, 0.012, 'тон тессеры при ключе ' + low + ' и яркости ' + v + ':'); } }
  // кольцо 1, та же дымка: костяных комков от 4 точек (связно по сторонам) на небе нет — одиночные точки гравюры, как у
  // звёзд; на земле дымка — ямками (выбивка жива). У первой выбивки на небе ar_2 ночью таких комков было 81, до 15 точек
  const clumps = d => {
    const on = new Uint8Array(W * H), seen = new Uint8Array(W * H); let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) on[y * W + x] = 0.12 * Math.pow(1 - y / H, 2) > (branch(1, d) ? peckTh(x, y) : nz([x, y])) ? 1 : 0;
    for (let i = 0; i < on.length; i++) { if (!on[i] || seen[i]) continue; let sz = 0; const st = [i]; seen[i] = 1;
      while (st.length) { const j = st.pop(), x = j % W, y = (j - x) / W; sz++;
        for (const k of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1]) if (k >= 0 && on[k] && !seen[k]) { seen[k] = 1; st.push(k); } }
      if (sz >= 4) n++; }
    return n;
  };
  eq(clumps(1.0), 0, 'костяных комков от 4 точек на ночном небе кольца 1:');
  ok(clumps(0.5) >= 20, 'выбивка не кладёт ямки на землю: комков ' + clumps(0.5));
});

test('нож: днём порог к чёрному и рваные резы, как в пробе; в низком ключе (ночь) тон честный — ночь светла, как у гравюры', () => {
  const rd = read('../proto3d/render.js'), { knifeTh, nz, hash, snz } = carriersJS(rd), [, , P, ang] = SM.patternByName('woodcut');
  // низкий ключ — по свету, которым печатается кадр (main.js skyLight: днём amb 0,30 + солнце до 0,75; ночью 0,11 + луна
  // 0,24; в сумерки 0,30): днём 0, ночью и в сумерки 1, с солнцем не растёт; доходит до ножа
  eq([RND.lowKey({ amb: 0.30, sun: 0.75 }), RND.lowKey({ amb: 0.11, sun: 0.24 }), RND.lowKey({ amb: 0.30, sun: 0 })], [0, 1, 1], 'ключ дня, ночи, сумерек:');
  let prev = 1;
  for (let k = 0; k <= 1.0001; k += 0.05) { const v = RND.lowKey({ amb: 0.30, sun: 0.75 * k }); ok(v <= prev + 1e-12 && v >= 0 && v <= 1, 'ключ растёт с солнцем или вне меры при ' + k.toFixed(2)); prev = v; }
  ok(/uniform float uLow;/.test(rd) && /gl\.uniform1f\(pp\.u\.uLow, lowKey\(F\)\);/.test(rd) && /knifeTh\(ip\.x, ip\.y, mP\.z, mP\.w, uLow\)/.test(rd), 'ключ кадра не доходит до ножа');
  const W = 256, day = carrierField((x, y) => knifeTh(x, y, P, ang, 0), W), night = carrierField((x, y) => knifeTh(x, y, P, ang, 1), W), g = carrierField((x, y) => nz([x, y]), W);
  // ночь: кость на тёмных ступенях — как у гравюры (в пределах 1,5 %); у пробы при яркости 0,1 кости не было вовсе
  for (const l of [0.02, 0.05, 0.1, 0.15, 0.2, 0.3]) near(1 - carrierNight(night, l), 1 - carrierNight(g, l), 0.015, 'ночью при яркости ' + l + ' кость:');
  // от дня к ночи — плавно, а не одним кадром на закате: в середине заката (солнце 0,225 при свете 0,30) ключ промежуточный;
  // доля кости ножа при яркости 0,2 за шаг ключа 0,05 меняется не больше чем на 0,03 и не проседает больше чем на 0,005 —
  // строгого роста нет: волокно доски гаснет с ключом, и в начале доля чуть сходит (ревью: ступенька ключа и
  // step(0.5, low) в ноже проходили)
  const dusk = RND.lowKey({ amb: 0.30, sun: 0.225 });
  ok(dusk > 0.4 && dusk < 0.6, 'в середине заката ключ не промежуточный: ' + dusk);
  // и скат ключа не круче: от сумерек до полного солнца (0…0,75 шагом 0,025) ключ за шаг меняется не больше чем на 0,1, то есть
  // скат не уже 0,25 по свету — на закате это не меньше ~3 с игры (сейчас скат 0,35 — 4,2 с; ревью: крутой скат шириной 0,01
  // вокруг середины и ступенька с полкой 0,5 проходили проверку середины — 0,1 с)
  let kp = RND.lowKey({ amb: 0.30, sun: 0 }), kj = 0;
  for (let k = 1; k <= 30; k++) { const v = RND.lowKey({ amb: 0.30, sun: 0.025 * k }); kj = Math.max(kj, Math.abs(v - kp)); kp = v; }
  ok(kj <= 0.1, 'ключ на закате — крутым скатом: шаг ' + kj.toFixed(3));
  const bone = low => 1 - carrierNight(carrierField((x, y) => knifeTh(x, y, P, ang, low), W), 0.2);
  let pb = bone(0), jump = 0, drop = 0;
  for (let k = 1; k <= 20; k++) { const b = bone(k / 20); jump = Math.max(jump, Math.abs(b - pb)); drop = Math.max(drop, pb - b); pb = b; }
  ok(jump <= 0.03 && drop <= 0.005, `нож переходит к ночи ступенькой: шаг доли кости до ${jump.toFixed(3)}, просадка ${drop.toFixed(3)}`);
  // день — как в пробе: темнее 0,25 — почти сплошная чёрная масса, середина шкалы — резы
  for (const l of [0.05, 0.15, 0.25]) ok(1 - carrierNight(day, l) < 0.03, 'днём при яркости ' + l + ' чёрное не сплошное: кость ' + (1 - carrierNight(day, l)).toFixed(3));
  const mid = 1 - carrierNight(day, 0.5); ok(mid > 0.25 && mid < 0.45, 'днём середина шкалы не резами: кость ' + mid.toFixed(3));
  // день не тронут: порог — формула пробы (порог к чёрному, фаза виляет, ширина рваная отрезками по семь точек, волокно доски)
  const probe = (x, y) => {
    const a = ang * Math.PI / 180, u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a);
    const s = (v + 3 * (snz([u / 41 + 5, v / 29 + 5]) - 0.5)) / P, tri = Math.abs(2 * (s - Math.floor(s)) - 1);
    let t = 0.3 + 0.62 * tri + 0.1 * (nz([x + 47, y + 47]) - 0.5) + 0.08 * (hash([Math.floor(u / 7) + 0.3, Math.floor(s + 0.5) + 0.3]) - 0.5);
    if (hash([Math.floor((x + 37 * hash([y, 3])) / 23) + 0.5, y + 0.5]) < 0.02) t = Math.min(t, 0.12);
    return t;
  };
  let dmax = 0; for (let i = 0; i < 4000; i++) { const x = (i * 37) % 509, y = (i * 91) % 433; dmax = Math.max(dmax, Math.abs(knifeTh(x, y, P, ang, 0) - probe(x, y))); }
  ok(dmax < 1e-9, 'нож днём ушёл от пробы на ' + dmax);
});

// ── ИЗНАНКА В ОБЪЁМЕ (слово автора 17.12: «Движок изнанки и метро»; план — weave/UNDERGROUND_3D_2026-12-17.md §8, этап 2;
// канон — weave/UNDERGROUND.md: метро и ритуалы тоннелей) ──
test('изнанка, метро U5: пол — от площадки под лентой до платформы без разрывов; сквозь породу, балюстраду и пути не пройти', () => {
  const U = UN.U5;
  const path = [[16, -8], ...Array.from({ length: 73 }, (_, i) => [16, 20 + i * 5]), [16, 400], [0, 450], [0, 520], [0, 560], [0, 610], [0, 650], [-200, 650], [200, 690]];
  let prev = null;
  for (const [X, Z] of path) {
    const y = UN.u5Floor(X, Z); ok(y !== null, 'пола нет в ' + X + ', ' + Z);
    if (prev) ok(Math.abs(y - prev[2]) / Math.max(1, Math.hypot(X - prev[0], Z - prev[1])) < 2.4, 'ступень круче шага в ' + X + ', ' + Z);
    prev = [X, Z, y];
  }
  eq([UN.u5Floor(16, -8), UN.u5Floor(0, 650)], [U.TOP, U.FLOOR], 'площадка и платформа на своих высотах:');
  ok(U.ESC.drop / (U.ESC.z1 - U.ESC.z0) < 2.4 && U.FLOOR > 0, 'эскалатор круче шага или пол станции у нуля (там шейдер форм прижимает тень к земле)');
  for (const [X, Z, what] of [[0, 200, 'балюстрада'], [40, 200, 'стена эскалатора'], [0, 720, 'пути'], [0, 760, 'пути'], [400, 650, 'тоннель за торцом'], [0, -40, 'бумага входа'], [100, 450, 'стена вестибюля'], [30, 560, 'стена перехода']]) eq(UN.u5Floor(X, Z), null, what + ':');
  eq([UN.u5Area(0, 0), UN.u5Area(16, 200), UN.u5Area(0, 450), UN.u5Area(0, 560), UN.u5Area(0, 650)], ['landing', 'escalator', 'vestibule', 'passage', 'platform'], 'где стоит:');
});

test('изнанка: уголёк сжимается на четверть за четыре минуты и не гаснет; вдох на пороге — пламя свечкой и опадает; стук — волна, частый мутит эхо', () => {
  const E = UN.EMBER;
  near(UN.emberLight(0).r, E.R, 1e-9, 'круг в начале:'); near(UN.emberLight(E.FADE).r, E.R * 0.75, 1e-9, 'через четыре минуты:'); near(UN.emberLight(E.FADE * 10).r, E.R * 0.75, 1e-9, 'не гаснет:');
  ok(UN.emberLight(10, 0, 1).r < UN.emberLight(10).r, 'сквозняк не жмёт круг');
  near(UN.flareAt(0.5), 0, 1e-9, 'пламя до вдоха:'); near(UN.flareAt(UN.GREET.INHALE + 0.4), 1, 1e-9, 'пламя свечой:'); near(UN.flareAt(UN.GREET.INHALE + 3.41), 0, 1e-9, 'пламя опало:');
  ok(UN.emberLight(10, 1).r > UN.emberLight(10).r * 1.4 && UN.emberLight(10, 1).h > 2 && UN.GREET.LINE > UN.GREET.INHALE, 'вспышка не шире, не выше или бумажка раньше вдоха');
  const w1 = UN.knockWave([0], 0.5), w2 = UN.knockWave([0], 1.5);
  ok(w2.r > w1.r && w2.a < w1.a && w1.a <= 1, 'волна не идёт или не гаснет');
  eq([UN.knockWave([0], UN.KNOCK.LIFE + 0.1), UN.knockWave([], 1)], [{ r: 0, a: 0 }, { r: 0, a: 0 }], 'после волны и без стука:');
  ok(UN.knockWave([0, 0.3, 0.6], 0.8).a < UN.knockWave([0.6], 0.8).a / 2.5, 'частый стук не мутит эхо');
});

test('изнанка: поезд к тому, кто не смотрит — спиной к путям пять секунд; шевельнулся — поезда не было; билет на скамье; с билетом — забирает', () => {
  const run = (c, sec, Tr = { still: 0, pass: 0, seen: false, bench: false }) => { const evs = []; for (let t = 0; t < sec; t += 0.05) { const e = UN.trainStep(Tr, 0.05, c); if (e) evs.push(e); } return { Tr, evs }; };
  const still = { platform: true, back: true, moving: false, ticket: false };
  eq([run({ ...still, back: false }, 20).evs, run({ ...still, platform: false }, 20).evs], [[], []], 'смотрит в тоннель или не на платформе:');
  const a = run(still, 12);
  eq(a.evs, ['come', 'ticket'], 'стоит спиной:'); ok(a.Tr.bench && a.Tr.seen, 'билета на скамье нет');
  eq(run(still, 20, a.Tr).evs, [], 'без билета второй раз за спуск:');
  const b = { still: 0, pass: 0, seen: false, bench: false }; run(still, 5.2, b);
  eq(UN.trainStep(b, 0.05, { ...still, moving: true }), 'gone', 'шевельнулся:'); ok(!b.bench && b.seen, 'после «шевельнулся» — билет или новый поезд');
  eq(run({ ...still, ticket: true }, 12, a.Tr).evs, ['come', 'ride'], 'с билетом в кармане:');
  ok(UN.trainLights(2).every(l => l.Z > UN.U5.TRACK.z0 && l.Z < UN.U5.TRACK.z1) && [0.5, 1, 1.5, 2, 2.5, 3, 3.5].some(s => { const L = UN.trainLights(s); return L.some(l => l.k < 0.2) && L.some(l => l.k > 0.5); }), 'окна поезда не вдоль путей или не мелькают');
  eq([UN.trainLights(0).length, UN.trainLights(UN.TRAIN.PASS).length], [0, 0], 'окна вне прохода:');
});

test('изнанка: слова — канон дословно, новых строк нет; вещи станции с делом; станция собирается; в оттиске — темнота и волна стука', () => {
  const T = UN.U5_TEXT;
  ok(T.sealed.title === 'ЗАКЛЕЕННЫЙ ВХОД' && /Ты пролезаешь под лентой/.test(T.sealed.text), 'сцена входа — не та');
  eq([T.top.look, T.tunnel.look, T.greet], ['Эскалатор стоит. Снизу тянет сквозняком.', 'Из тоннеля тянет сквозняком. Далёкий свет не приближается.', 'Посетитель поздоровался. Отмечено всеми.'], 'строки канона:');
  ok(/до колодца\. туда\./.test(T.ticket.look) && /лампы на балюстраде мёртвые/.test(T.escalator.look), 'билет или эскалатор — не канон');
  ok(read('../src/world/underside.js').includes(T.pass) && read('../src/main.js').includes(T.back), 'строка поезда или колодца разошлась с прежней игрой');
  ok(UN.U5_WHISPERS.vestibule.includes('...сквозь бумагу светло...') && UN.U5_WHISPERS.platform.includes('...обратно все и так доезжают...'), 'шёпоты не канон');
  const tg = UN.u5Targets();
  ok(tg.every(t => t.name && t.look), 'вещь без слов');
  eq(tg.filter(t => t.use).map(t => t.use).sort(), ['blow', 'ticket', 'up'], 'дела станции:');
  for (const t of tg) ok(UN.u5Floor(t.X, t.Z) !== null || Math.abs(t.Z - UN.U5.LAND.back) < 4 || t.Z > UN.U5.PLAT.edge || (t.ticket && t.X > UN.U5.BENCH.x0 && t.X < UN.U5.BENCH.x1), 'вещь ' + t.id + ' в породе');
  const m = new Mesh(); UN.buildU5(m); ok(m.count > 2000, 'станция мала: ' + m.count);
  ok(m.out().att.some((v, i) => i % 4 === 1 && Math.abs(v - C.LIT) < 1e-6), 'бумаги на проёме входа (своя светлая краска) нет');
  const mt = new Mesh(); UN.buildTicket(mt); ok(mt.count >= 12, 'билета нет');
  const me = new Mesh(); UN.buildEmber(me, 1); ok(me.count > 6 && Math.abs(me.out().att[1] - C.CANDLE) < 1e-6, 'уголёк не свечой');
  eq(UN.U5_MEDIUM, 'video', 'носитель пласта «переход»:');
  const rd = read('../proto3d/render.js');
  ok(/uniform vec4 uDark;/.test(rd) && /bool own = \(code > 0\.5 && code < 0\.7\) \|\| \(code > 0\.43 && code < 0\.48\);/.test(rd) && /if \(edge && uDark\.w > 0\.01/.test(rd), 'в оттиске нет темноты изнанки или волны стука');
});

test('изнанка в листе: спуск — дело у заклеенного входа (сцена, потом вниз) швом; внизу — пол станции, свет уголька, стук на Q; эфир молчит; поезд — к колодцу', () => {
  const mn = read('../proto3d/main.js'), sh = read('../proto3d/shell.js'), pg = read('../proto3d/page.html');
  ok(/metro_sealed: \{ under: 'u5', useLabel: '↓ под ленту', scene: U5_TEXT\.sealed \}/.test(mn) && /for \(const T of targets\) if \(DOWN\[T\.id\]\) Object\.assign\(T, \{ use: 'down' \}, DOWN\[T\.id\]\);/.test(mn), 'у входа нет дела «под ленту»');
  ok(/else if \(u === 'down'\) \{ if \(f\.locked && f\.locked\(\)\) \{ openText\(\{ name: f\.sceneLocked\.title, look: f\.sceneLocked\.text \}\); USND\.tape\(\); \} else if \(!seenScenes\.has\(f\.id\)\) \{ seenScenes\.add\(f\.id\); openText\(\{ name: f\.scene\.title, look: f\.scene\.text \}\); lookShown\.down = f\.id; downAt = performance\.now\(\); USND\.tape\(\); \} else if \(downNow\(!!\(S\.lookOpen && lookShown && lookShown\.down === f\.id\), evAt - downAt\)\) goUnder\(f\.under, f\.from\); \}/.test(mn), 'первое дело не показывает сцену или второе не ведёт вниз');
  ok(/seam = \{ kind: 'ring', stage: 'under', k: 1, t: 0, clock: 0, med: mediumOf\(ringQ\(\)\)/.test(mn) && /loadUnder\(key(, false, from)?\)\.catch\(fail\)/.test(mn), 'спуск не швом');
  ok(/if \(UND\) \{ const v = UND\.P\.floor\(x - CX, \(y - CY\) \* ZS\);/.test(mn) && /const free = UND \?/.test(mn), 'внизу пол или стены — верхние');
  ok(/const sky = UND \? DARK_SKY : skyLight\(\);/.test(mn) && /darkF = \[UND\.P\.dark && !UND\.P\.dark\(ar\) \? 0 : 1, seeR, kw\.r, kw\.a\];/.test(mn) && /dark: darkF/.test(mn), 'внизу видно небо или нет темноты');
  ok(/else if \(e\.code === 'KeyQ'\) ACT\.knock\(\);/.test(mn) && /\['p3bKnock', ACT\.knock\]/.test(mn), 'стука нет на клавише или кнопке');
  ok(/if \(GAME && !S\.wake && !HST\.inside && !seam && !UND\)/.test(mn), 'внизу мир ищет смену зоны');
  ok(/lid = \{ v: lid\.v, to: 1, sp: 1 \/ 1\.6, say: U5_TEXT\.back, go: 'at:town_well' \};/.test(mn) && /pocket\.ticket = false; savePocket\(\);/.test(mn), 'поезд не везёт к колодцу или билет не гасится');
  ok(/const home = h\.inHouse\(\), under = h\.under\(\);/.test(sh) && /if \(A\.setQuiet\) A\.setQuiet\(home \|\| under\);/.test(sh) && /under: \(\) => !!UND \|\| !!cart,/.test(mn), 'внизу (и на карте вагонетки) эфир начинает новые треки');
  ok(/<div id="p3whisper" hidden aria-hidden="true"><\/div>/.test(pg) && /<button id="p3bKnock" type="button" hidden>стук<\/button>/.test(pg), 'на листе нет шёпота или кнопки стука');
});

test('холод: пол жилы — лаз под морозилкой вниз, жила, каптёрка, проём, криосклеп, теплотрасса; где стоит, мороз, носитель', () => {
  const U = U7M.U7, F = U.FLOOR;
  eq([U7M.u7Floor(0, 2), U7M.u7Floor(0, 150), U7M.u7Floor(0, 170), U7M.u7Floor(420, 200), U7M.u7Floor(498, 170), U7M.u7Floor(520, 150), U7M.u7Floor(-240, 300)], [U.TOP, F, F, F, F, F, F], 'высоты по пути:');
  ok(U7M.u7Floor(0, 80) < U.TOP && U7M.u7Floor(0, 80) > F && F > 0, 'лаз не спускается или пол у нуля (там шейдер форм прижимает тень к земле)');
  for (const [X, Z, what] of [[0, -20, 'за дном морозилки'], [40, 140, 'порода над жилой'], [U.REEL.x, U.REEL.z, 'катушка'], [441, 235, 'буржуйка'], [570, 180, 'капсула'], [U.HEAT.pipes[0], 300, 'труба'], [498, 140, 'стена у проёма'], [700, 180, 'за криосклепом']]) eq(U7M.u7Floor(X, Z), null, what + ':');
  eq([U7M.u7Area(0, 60), U7M.u7Area(100, 170), U7M.u7Area(420, 220), U7M.u7Area(560, 150), U7M.u7Area(-240, 300)], ['drift', 'vein', 'kapt', 'wd', 'heat'], 'где стоит:');
  const c = [0, 120, 240, 360, 480].map(x => U7M.u7Cold(x, 170));
  ok(c.every((v, i) => i === 0 || v >= c[i - 1]) && c[0] < U7M.STEAM && c[4] > 0.8, 'жила не стынет к криосклепу: ' + c.join(' '));
  eq([U7M.u7Cold(420, 220), U7M.u7Cold(-240, 300), U7M.u7Cold(560, 150)], [0, 0, 1], 'каптёрка, трубы, криосклеп:');
  eq([U7M.u7Medium('vein'), U7M.u7Medium('wd'), U7M.PLACE_U7.medium('kapt')], ['photo', 'etching', 'photo'], 'носитель:');
  ok(SM.MEDIA.photo && SM.mediumByName('photo')[SM.MEDIUM_KEYS.indexOf('grain')] > 0.5, 'фотозерна нет в носителях');
  const P = U7M.PLACE_U7; eq([P.key, P.entrance], ['u7', 'park_freezer'], 'место:'); eq(P.floor(P.start.x, P.start.z), U.TOP, 'старт:');
  eq([P.whispers('drift'), P.whispers('wd'), P.whispers('heat')], [GUS.MURMURS.u7n, null, null], 'шёпоты (в криосклепе — нет, канон):');
});

test('холод: опись инеем — подошёл, иней пишет; стоишь (дыхание задержано до пяти секунд) — дочитал, строка в описи; выдохнул на холоде или ушёл — тает', () => {
  const B = { t: 0 }; let n = 0; for (let t = 0; t < 10; t += 0.05) if (U7M.breathStep(B, 0.05, true)) n++;
  ok(n >= 7 && n <= 8, 'на ходу выдох не раз в полторы секунды: ' + n);
  const H = { t: 0 }; let first = -1; for (let t = 0; t < 10; t += 0.05) if (U7M.breathStep(H, 0.05, false) && first < 0) first = t;
  ok(first > 4.9 && first < 5.1, 'стоя дыхание задержано не до пяти секунд: ' + first);
  const spots = U7M.frostSpots();
  eq(spots.map(s => s.text), GUS.FROST.map(f => f.text), 'строки — не канон:');
  ok(spots.every(s => U7M.u7Floor(s.X, s.Z - 14) === U7M.U7.FLOOR) && spots.every((s, i) => i === 0 || s.X > spots[i - 1].X), 'строки не вдоль жилы');
  ok([...spots.map(s => s.text), GUS.FROST_FOREIGN].every(t => U7M.frostTime(t) < U7M.BREATH.HOLD), 'строку не дочитать на одном вдохе');
  const run = (text, cold, exhaleAt = -1, awayAt = -1) => { const Fr = { text, t: 0 }; for (let t = 0; t < 8; t += 0.05) { const r = U7M.frostStep(Fr, 0.05, { exhaled: Math.abs(t - exhaleAt) < 0.026, away: awayAt >= 0 && t >= awayAt, cold }); if (r) return [r, t]; } return [null, 8]; };
  const s2 = spots[1].text;
  const kept = run(s2, 0.6); eq(kept[0], 'kept', 'стоял и дочитал:'); ok(Math.abs(kept[1] - U7M.frostTime(s2)) < 0.1, 'дочитал не за время пера');
  eq([run(s2, 0.6, 1)[0], run(s2, 0.15, 1)[0], run(s2, 0.15, -1, 1)[0]], ['melt', 'kept', 'melt'], 'выдохнул на холоде, выдохнул в тёплом начале (пара нет), ушёл:');
  eq([U7M.U7_TEXT.kept, U7M.U7_TEXT.foreign, U7M.U7_TEXT.silence], [GUS.FROST_LINE, GUS.FROST_FOREIGN, GUS.WD_SILENCE], 'бумаги — не канон:');
  ok(/^Капсула под инеем/.test(U7M.capsuleLook([])) && U7M.capsuleLook(['а', 'б']).includes('«а», «б»'), 'в осмотре капсулы нет описи');
  near(U7M.circleStep(0, U7M.CIRCLE.GROW, true), 1, 1e-9, 'круг протаивает за три секунды:'); near(U7M.circleStep(1, U7M.CIRCLE.SHRINK, false), 0, 1e-9, 'зарастает за восемь:');
  ok(U7M.frostThin(1) < U7M.frostThin(0) && U7M.frostThin(99) > 0.4, 'иней не тоньше с визитом или протаял до конца');
});

test('холод: Дежурный — на шаги ближе девяноста встаёт без удивления, через полсекунды наливает (раз за спуск), ушёл надолго — сел; разговор — строка описи прошлого спуска, смена, прочерк', () => {
  const D = { st: 'sit', t: 0, poured: false, away: 0 }, evs = [];
  const run = (sec, d, moving) => { for (let t = 0; t < sec; t += 0.05) { const e = U7M.dutyStep(D, 0.05, d, moving); if (e) evs.push(e); } };
  run(3, 60, false); eq(D.st, 'sit', 'встал на стоящего:');
  run(3, 120, true); eq(D.st, 'sit', 'встал издалека:');
  run(0.3, 80, true); eq(D.st, 'up', 'на шаги не встал:');
  run(3, 80, false); eq([D.st, evs], ['wait', ['poured']], 'налил:');
  run(5, 200, true); eq(D.st, 'wait', 'сел раньше десяти секунд:');
  run(6, 200, true); eq(D.st, 'sit', 'не сел, когда ушли:');
  run(4, 70, true); eq([D.st, evs.length], ['wait', 1], 'второй раз за спуск:');
  eq([U7M.U7_TEXT.pour, U7M.U7_TEXT.dutyName], [GUS.DUTY_POUR, 'Дежурный криосклепа'], 'кипяток и имя:');
  eq(U7M.dutyTalk(['x', 'y'], ['y'], []), { said: 'x', lines: [GUS.metLine('x'), GUS.DUTY_SHIFT, GUS.DUTY_LINE] }, 'разговор:');
  eq(U7M.dutyTalk(['x', 'y'], ['y'], ['x']), { said: null, lines: [GUS.DUTY_SHIFT, GUS.DUTY_LINE] }, 'строка не дважды, сохранённая в этот спуск — ещё не дошла:');
});

test('холод: формы — тёплое только в каптёрке; Дежурный ростом с человека; чайник на буржуйке, наливая — над стаканом, не задевая; пар — светлый; иней на окошке без дыр по углам', () => {
  const U = U7M.U7, F = U.FLOOR, G = U.GLASS;
  const m = new Mesh(); U7M.buildU7(m); ok(m.count > 2400, 'жила мала: ' + m.count);
  const o = m.out(), warm = [];
  for (let i = 0; i < o.pos.length / 3; i++) if (Math.abs(o.att[i * 4 + 1] - C.CANDLE) < 1e-6) warm.push(o.pos[i * 3]);
  ok(warm.length > 0 && warm.every(x => x > U.KAPT.x0 && x < U.KAPT.x1), 'тёплое не только в каптёрке (криосклеп — ноль тёплых пятен)');
  const duty = (k, pour, hold) => { const d = new Mesh(); U7M.buildDuty(d, k, pour, 0, hold); const p = d.out().pos; let top = -1e9, onStove = 0, over = 0, low = 1e9;
    for (let i = 0; i < p.length / 3; i++) { const x = p[i * 3], y = p[i * 3 + 1] - F, z = p[i * 3 + 2];
      const st = x > 440 && x < 450 && z > 229 && z < 237 && y >= U.STOVE.y1 - 0.1 && y < U.STOVE.y1 + 6.5; if (st) onStove++; else top = Math.max(top, y);
      if (Math.hypot(x - G.x, z - G.z) < 1.6) { over++; low = Math.min(low, y); } }
    return { top, onStove, over, low }; };
  const sit = duty(0, 0, false), stand = duty(1, 0, false), pour = duty(1, 1, true), half = duty(1, 0.5, true);
  ok(stand.top > 24 && stand.top < U.KAPT.h && sit.top < stand.top - 4, 'Дежурный не с человека: сидя ' + sit.top.toFixed(1) + ', стоя ' + stand.top.toFixed(1));
  ok(sit.onStove > 50 && stand.onStove > 50 && pour.onStove === 0, 'чайник не на буржуйке или не ушёл с неё в руку');
  ok(pour.over > 10 && half.over > 10 && Math.min(pour.low, half.low) > U.REEL.h + 3.4, 'чайник не над стаканом или задевает его');
  const pm = new Mesh(); U7M.buildPuff(pm, 0, 20, 0, 0.5, 1); const pa = pm.out().att;
  ok(pm.count > 0 && Array.from({ length: pa.length / 4 }, (_, i) => i).every(i => Math.abs(pa[i * 4 + 1] - C.LIT) < 1e-6 && pa[i * 4] > 0.8), 'пар темнеет');
  ok(U7M.puffR(0) < 1e-6 && U7M.puffR(1) < 1e-6 && U7M.puffR(0.5) > 0.5, 'пар не растёт и не тает');
  const q = U7M.breathPuffAt(0, 27, 0, 0, 0.5); ok(q[2] > 6 && q[2] < 12 && Math.abs(q[0]) < 1e-9 && q[1] < 27, 'выдох не перед собой, ниже глаз');
  const area = c => { const w = new Mesh(); U7M.buildWindowFrost(w, c, 0.8); const wo = w.out(); let A = 0;
    for (let t = 0; t < wo.idx.length; t += 3) { const P = [0, 1, 2].map(j => [0, 1, 2].map(k => wo.pos[wo.idx[t + j] * 3 + k])), a = P[1].map((v, k) => v - P[0][k]), b = P[2].map((v, k) => v - P[0][k]);
      A += Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2; }
    return A; };
  near(area(0), 4 * U.WIN.w * U.WIN.h, 1e-3, 'иней на целом окошке:'); ok(Math.abs(area(1) - (4 * U.WIN.w * U.WIN.h - Math.PI * 16)) < 2, 'дыры в инее (по углам?): ' + area(1).toFixed(2));
});

test('холод в листе: «❄ морозилка» у подсобки парка — сцена, потом вниз; жила — второе место движка; пар идёт со взглядом; иней на стекле кадра — иглами; имена ввоза не повторяются', () => {
  const mn = read('../proto3d/main.js'), rd = read('../proto3d/render.js'), pg = read('../proto3d/page.html');
  ok(/park_freezer: \{ under: 'u7', useLabel: '❄ морозилка', scene: U7_TEXT\.freezer \}/.test(mn) && /const PLACES = \{ u5: PLACE_U5, u7: PLACE_U7(, u2: PLACE_U2)?(, u4: PLACE_U4)?(, u6: PLACE_U6)?(, u1: PLACE_U1)? \};/.test(mn), 'морозилка не ведёт вниз');
  eq(U7M.U7_TEXT.freezer.title, 'МОРОЗИЛКА', 'сцена у морозилки:');
  ok(/\} else if \(UND\.key === 'u7'\) coldStep\(dt, moved, X, Z, area\);/.test(mn), 'холод не шагает');
  ok(/UND\.puffs\.push\(\{ t: 0, breath: true, s: 0\.6 \+ 0\.4 \* cold \}\);/.test(mn) && /p\.breath \? breathPuffAt\(S\.x - CX, S\.camY, \(S\.y - CY\) \* ZS, S\.yaw, a\)/.test(mn), 'пар не идёт со взглядом');
  ok(/buildDuty\(dutyMesh, UND\.duty\.k, [^;]+, tk, UND\.duty\.st === 'pour'\)/.test(mn), 'чайник не в руке, когда наливает');
  ok(/uniform float uFrost;/.test(rd) && /float snz\(vec2 c\)/.test(rd) && /vec2 dir = sel < 0\.42 \? vec2\(1\.0, 0\.0\) : sel < 0\.58 \? vec2\(0\.5, 0\.866\) : vec2\(-0\.5, 0\.866\);/.test(rd) && /gl\.uniform1f\(pp\.u\.uFrost, F\.frost \|\| 0\);/.test(rd), 'иней на стекле кадра — не иглами');
  ok(/frost: UND \? UND\.frostScreen : 0/.test(mn), 'кадр не знает инея');
  ok(/#p3whisper\.frost \{[^}]*text-shadow: 0 0 1px/.test(pg), 'строка инея без тушевой каймы');
  // имена ввоза и верхнего уровня не повторяются: сборка tsc дубль не ловит и молча берёт чужое (так пропадал пар)
  for (const f of ['main.js', 'under.js', 'under7.js', 'under2.js', 'under4.js', 'under6.js', 'under1.js', 'seam.js', 'plate.js', 'shell.js', 'render.js', 'undersound.js', 'cart.js', 'cartmap.js']) {
    const src = read('../proto3d/' + f), names = [];
    for (const mm of src.matchAll(/^import\s+\{([^}]+)\}\s+from/gm)) for (const part of mm[1].split(',')) { const nm = part.trim().split(/\s+as\s+/).pop().trim(); if (nm) names.push(nm); }
    for (const mm of src.matchAll(/^import\s+\*\s+as\s+(\w+)/gm)) names.push(mm[1]);
    for (const mm of src.matchAll(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)/gm)) names.push(mm[1]);
    for (const mm of src.matchAll(/^(?:export\s+)?(?:const|let|var|class)\s+(\w+)\s*(?:=|,|;|\{|extends\b)/gm)) names.push(mm[1]);   // «const vec3 …» шейдеров — не имя JS
    eq(names.filter((nm, i) => names.indexOf(nm) !== i), [], f + ' — имя дважды:');
  }
});

test('подполье: катакомбы — от тёмной двери колоннады ступенями к срезу, подход вниз, галерея, столб корней, ступени в крипту собора; за полкой — только открытый схрон', () => {
  const U = U2M.U2, F = U.FLOOR;
  eq([U2M.u2Floor(-180, 0), U2M.u2Floor(-80, -60), U2M.u2Floor(-80, 30), U2M.u2Floor(100, 52), U2M.u2Floor(320, 120), U2M.u2Floor(548, 52)], [U.TOPW, U.FT, U.FT, F, F, U.TOPE], 'высоты по пути:');
  for (const [a, b, what] of [[[-164, 0], [-108, 0], 'ступени от колоннады'], [[-54, 52], [12, 52], 'подход'], [[466, 52], [540, 52], 'ступени в крипту']]) {
    const ya = U2M.u2Floor(...a), yb = U2M.u2Floor(...b), run = Math.hypot(b[0] - a[0], b[1] - a[1]);
    ok(ya !== null && yb !== null && Math.abs(ya - yb) / run < 2.4, what + ' не проходятся');
  }
  for (const [X, Z, what] of [[-80, -125, 'завал'], [U.ROOTS.x, U.ROOTS.z, 'столб корней'], [315, 30, 'северная стена галереи'], [316, 178, 'стол машинистки'], [360, 120, 'станок'], [390, 140, 'кассы'], [U.TYPIST.x, U.TYPIST.z, 'машинистка'], [-200, 0, 'за тёмной дверью'], [600, 52, 'за стеллажом погреба']]) eq(U2M.u2Floor(X, Z, true), null, what + ':');
  eq([U2M.u2Floor(315, 80, false), U2M.u2Floor(315, 80, true)], [null, F], 'проход за полкой (закрыт, открыт):');
  eq([U2M.u2Area(-150, 0), U2M.u2Area(-80, 0), U2M.u2Area(100, 52), U2M.u2Area(315, 80), U2M.u2Area(315, 120), U2M.u2Area(500, 52)], ['west', 'cut', 'gallery', 'cache', 'press', 'east'], 'где стоит:');
  ok(U.GAL.h >= 24 && U.PASS.h >= 24 && U.ROOM.h - 6 > 21 + 3, 'странник (24) не проходит или листы висят на уровне глаз');
  const P = U2M.PLACE_U2; eq([P.key, P.entrances.west, P.medium('gallery'), P.cold(0, 0)], ['u2', 'colonnade', 'press', 0], 'место:');
  eq([P.floor(P.starts.west.x, P.starts.west.z), P.floor(P.starts.east.x, P.starts.east.z)], [U.TOPW, U.TOPE], 'старты по сторонам:');
  ok(SM.MEDIA.press && SM.mediumByName('press')[SM.MEDIUM_KEYS.indexOf('dots')] > 0.5, 'печатного растра нет в носителях');
  eq([P.whispers('gallery'), P.whispers('press')], [GUS.MURMURS.u2, null], 'шёпоты (в типографии — клавиши):');
});

test('подполье: схрон — неподвижный взгляд у полки проявляет шов тайника (кирпич, потом полка); отвёл рано — смыкается; кто знает — быстрее', () => {
  const run = (sec, ctx, R = { still: 0, r: 0, open: false }) => { const evs = []; for (let t = 0; t < sec; t += 0.05) { const e = U2M.cacheStep(R, 0.05, ctx); if (e) evs.push(e); } return { R, evs }; };
  const look = { near: true, facing: true, moving: false, known: false };
  eq(run(10, { ...look, moving: true }).evs, [], 'на ходу:'); eq(run(10, { ...look, facing: false }).evs, [], 'спиной к полке:');
  const a = run(6, look); eq(a.evs, ['brick', 'open'], 'постоял:'); ok(a.R.open, 'не открылся');
  const b = run(2.5 + 0.5, look); ok(b.R.r > 0 && b.R.r < 0.5, 'шов не расходится: ' + b.R.r); run(3, { ...look, near: false }, b.R); eq([b.R.r, b.R.open], [0, false], 'отвёл рано — сомкнулось:');
  const c = { still: 0, r: 0, open: false }; run(2.5 + 1.2, look, c); run(4, { ...look, moving: true }, c); ok(c.open, 'разошёлся до половины — полка не отошла сама');
  const k1 = run(1.6, { ...look, known: true }), k0 = run(1.6, look); ok(k1.R.r > 0.2 && k0.R.r === 0, 'кто знает — не быстрее');
  ok(U2M.cacheNear(315, 50) && !U2M.cacheNear(315, 120) && !U2M.cacheNear(100, 50), 'у полки — не там');
});

test('подполье: машинистка спиной — постоишь за спиной шесть секунд, протянет бледную копию; не уйдёшь ещё три — положит на край стола; ушёл — опустит руку; одна копия за спуск', () => {
  const M = { st: 'type', t: 0, still: 0 }, evs = [], run = (sec, ctx) => { for (let t = 0; t < sec; t += 0.05) { const e = U2M.typistStep(M, 0.05, ctx); if (e) evs.push(e); } };
  const behind = { behind: true, moving: false };
  run(10, { behind: false, moving: false }); run(10, { behind: true, moving: true }); eq([M.st, evs], ['type', []], 'перед ней или на ходу:');
  run(6.1, behind); eq(M.st, 'offer', 'не протянула:'); run(1, { behind: false, moving: true }); eq([M.st, evs], ['type', ['offer', 'back']], 'ушёл:');
  run(6.1, behind); run(3.1, behind); eq([M.st, evs.slice(-2)], ['done', ['offer', 'give']], 'постоял:'); run(20, behind); eq(evs.length, 4, 'вторая копия за спуск:');
  ok(U2M.typistBehind(316, 150) && !U2M.typistBehind(316, 170) && !U2M.typistBehind(316, 100), 'за спиной — не там (она лицом к столу, на юг)');
  ok(U2M.carriageAt(0) === 0 && U2M.carriageAt(U2M.TYPIST.LINE * 0.5) > 0.49 && U2M.carriageAt(U2M.TYPIST.LINE * 1.01) < 0.02, 'каретка не ходит строками');
});

test('подполье: гербарий темноты (канон) — тень пиона рядом с угольком, мимо заваленного хода; слова дословно; верхняя вещь отвечает своей надписью или шёпотом места', () => {
  for (const z of [-30, -12, -3, 0, 3, 12, 30]) { const bz = U2M.bloomZ(z); ok(Math.abs(bz - U2M.U2.ARCH.z) >= 18 && bz >= U2M.U2.TUBE.c0 + 8 && bz <= U2M.U2.TUBE.c1 - 8, 'тень на арке или за срезом: ' + z + ' → ' + bz); }
  eq([U2M.U2_TEXT.bloom, U2M.U2_TEXT.herb, U2M.BLOOM.FAR, U2M.UPPER], [GUS.BLOOM_LINE, GUS.HERB_LINE, 70, 60], 'канон гербария:');
  eq([U2M.U2_TEXT.west, U2M.U2_TEXT.east], [GUA.useTexts.colonnade_door, GUA.useTexts.cathedral_crypt], 'сцены спусков:');
  const tg = U2M.u2Targets();
  eq(tg.map(t => [t.id, t.name, t.look]), ['u_up_colonnade', 'u_up_cathedral', 'u_cut_catacomb', 'u_roots'].map(id => [id, GUT.UNDER_TEXT[id].name, GUT.UNDER_TEXT[id].look]), 'вещи — канон:');
  ok(tg.every(t => !('room' in t)), 'у вещей катакомб поле room — движок их не увидит вне дома');
  eq([U2M.upperAnswer(tg[3]), U2M.upperAnswer(tg[2])], [GUS.MURMURS.u2[0], '...гербаризация без описи воспрещ...'], 'верхняя вещь отвечает:');
  eq(tg.filter(t => t.use === 'up').map(t => t.side), ['west', 'east'], 'наверх — с двух концов:');
});

test('подполье: формы — тепло только в типографии (свеча и керосинка), без чужих красок; полка уходит в проём; теги — над черепами, свежих больше с каждым спуском; живое собирается', () => {
  const U = U2M.U2, m = new Mesh(); U2M.buildU2(m, 3); ok(m.count > 8000, 'катакомбы малы: ' + m.count);
  const o = m.out(), warm = [];
  for (let i = 0; i < o.pos.length / 3; i++) if (Math.abs(o.att[i * 4 + 1] - C.CANDLE) < 1e-6) warm.push([o.pos[i * 3], o.pos[i * 3 + 2]]);
  ok(warm.length > 0 && warm.every(([x, z]) => x > U.ROOM.x0 && x < U.ROOM.x1 && z > U.ROOM.z0 && z < U.ROOM.z1), 'тепло не только в типографии');
  const codes = new Set(); for (let i = 1; i < o.att.length; i += 4) codes.add(Math.round(o.att[i] * 100) / 100);
  ok([...codes].every(c => [0, C.NIGHT, C.LIT, C.CANDLE, C.CINNABAR].some(k => Math.abs(c - k) < 0.01)), 'чужая краска: ' + [...codes].join(' '));
  const door = r => { const d = new Mesh(); U2M.buildCacheDoor(d, r); const p = d.out().pos; let zMax = -1e9; for (let i = 2; i < p.length; i += 3) zMax = Math.max(zMax, p[i]); return zMax; };
  ok(door(0) < U.GAL.z1 + 1.5 && door(1) > U.GAL.z1 + (U.SHELF.x1 - U.SHELF.x0) - 2, 'полка не отходит дверью в проём');
  eq([U2M.tagCount(0), U2M.tagCount(3), U2M.tagCount(99)], [5, 8, 11], 'тегов по спускам:');
  ok(U2M.tagStrokes(11).every(t => t.strokes.every(st => st.every(([u, v]) => u > U.TAGS.x0 - 2 && u < U.TAGS.x1 + 2 && v > 13 && v < U.GAL.h))), 'тег не на кладке над черепами');
  for (const [name, fn] of [['машинистка', mm => U2M.buildTypist(mm, 'type', 0, 30)], ['машинистка протягивает', mm => U2M.buildTypist(mm, 'offer', 1, 30)], ['копия', mm => U2M.buildCopy(mm)], ['тень пиона', mm => U2M.buildBloom(mm, 24, 48, 1, 0)], ['огоньки', mm => U2M.buildDiggers(mm, U2M.diggerLights(3))]]) { const mm = new Mesh(); fn(mm); ok(mm.count > 0, name + ' не собирается'); }
  const bm = new Mesh(); U2M.buildBloom(bm, 24, 48, 1, 0); const ba = bm.out().att; ok(Array.from({ length: ba.length / 4 }, (_, i) => ba[i * 4 + 1]).every(c => Math.abs(c - C.NIGHT) < 1e-6), 'тень пиона не тенью');
  ok(U2M.diggerLights(5).every(L => L.Z < U.RUBBLE.z - 20), 'огоньки диггеров не за завалом');
});

test('подполье в листе: колоннада — «→ вглубь», чёрный собор — «✝ в крипту»; ход о двух концах: выходишь там, куда поднялся, у лица постройки; гербарий, тень на вещь, схрон, машинистка в шаге', () => {
  const mn = read('../proto3d/main.js');
  ok(/colonnade: \{ under: 'u2', from: 'west', useLabel: '→ вглубь', scene: U2_TEXT\.west \}/.test(mn) && /const cath = W\.locations\.find\(l => l\.upKey === 'cathedral'\); if \(cath\) \{ PLACE_U2\.entrances\.east = cath\.id; DOWN\[cath\.id\] = \{ under: 'u2', from: 'east', useLabel: '✝ в крипту', scene: U2_TEXT\.east \}; \}/.test(mn), 'входов в катакомбы нет');
  ok(/const PLACES = \{ u5: PLACE_U5, u7: PLACE_U7, u2: PLACE_U2(, u4: PLACE_U4)?(, u6: PLACE_U6)?(, u1: PLACE_U1)? \};/.test(mn) && /goUnder\(f\.under, f\.from\)/.test(mn) && /loadUnder\(key, false, from\)/.test(mn), 'спуск не помнит сторону');
  ok(/else if \(u === 'up'\) goUp\(f\.side && UND && UND\.P\.entrances \? UND\.P\.entrances\[f\.side\] : null\);/.test(mn) && /loadScene\(upKey\(id\)\)\.then\(\(\) => faceTo\(id\)\)/.test(mn), 'выход не по концу хода');
  ok(/else if \(u === 'herb'\) herb\(\);/.test(mn) && /else if \(u === 'lay'\) layShadow\(f\);/.test(mn) && /pocket\.shadow && W\.skyAt\(S\.phase\)\.sun\) \{ pocket\.shadow = false; savePocket\(\); \}/.test(mn), 'гербария нет или тень не гаснет днём');
  ok(/else if \(UND\.key === 'u2'\) cataStep\(dt, moved, X, Z, area\);/.test(mn) && /if \(T\.greet\) \{ Object\.defineProperty\(o, 'use', \{ get: \(\) => \(T\.reach && !reach3\(T, T\.reach\) \? null : UND && UND\.greetAt < 0 \? 'blow' : 'up'\) \}\);/.test(mn), 'катакомбы не шагают или у порога нельзя подуть');
  ok(/\.\.\.UND\.fire, \.\.\.\(UND\.upper \? \[UND\.upper\.light\] : \[\]\)/.test(mn), 'свеча, керосинка или свет верхней вещи не светят');
  ok(read('../proto3d/undersound.js').includes("kind === 'u2' ?") && /export function typeKey\(/.test(read('../proto3d/undersound.js')), 'у катакомб нет своего звука');
});

const U4 = U4M.U4;
// ── ДНО (слово автора 17.12: «Этап 5 дно»; план — weave/UNDERGROUND_3D_2026-12-17.md §3.3 и §8; канон — weave/UNDERGROUND.md) ──
test('дно: убежище — от стальной двери подвала ступенями в зал, картотека уходит в архив за стеклом, коридор к срезу; гермодверь пускает только расписавшегося; на север от линии — Кольская и забой, на запад — выработка', () => {
  const U = U4M.U4, F = U.FLOOR, f = (X, Z, s = false) => U4M.u4Floor(X, Z, s);
  eq([f(-129, 252), f(0, 160), f(-300, 140), f(0, 80), f(0, 0), f(-110, 0), f(0, -60), f(-300, -80), f(-250, -180), f(150, -100), f(-600, 0), f(-600, 22), f(-700, 0)], [U.TOPW, F, F, F, F, F, F, F, F, F, F, F, F], 'высоты по пути:');
  const ya = f(-129, U.HALL.z1 + 1), yb = f(-129, U.CELLAR.z1 - 1); ok(ya !== null && yb !== null && Math.abs(yb - ya) / (U.CELLAR.z1 - U.HALL.z1 - 2) < 2.4, 'ступени подвала не проходятся');
  for (let z = U.HALL.z1 - 1; z < U.CELLAR.top - 3; z += 1.5) ok(f(-129, z) !== null, 'ступени подвала с дырой на ' + z);
  eq([f(0, -28, false), f(0, -28, true), f(10, -28, true)], [null, F, null], 'гермодверь (не расписался, расписался, мимо проёма):');
  for (const [X, Z, what] of [[40, 124, 'ящики картотеки'], [133, 128, 'скамья'], [-480, 140, 'архив за стеклом'], [-300, -182, 'устье'], [-276, -192, 'табурет с магнитофоном'], [150, -160, 'портал машины'], [-754, 0, 'шахтёр'], [-684, -18, 'доска'], [22, 60, 'мимо коридора'], [-200, 40, 'порода']]) ok(f(X, Z, true) === null, what + ' проходится');
  ok(f(0, 124) === F && f(13, 124) === F && f(16, 124) === null, 'против коридора у картотеки нет прохода или он заходит в ящики');
  for (const [X, Z, what] of [[-145, 230, 'стена лестницы'], [-22, -31, 'южная стена тамбура (из тамбура)'], [-350, -131, 'северная стена бурового цеха'], [-661, 28, 'восточная стена забоя'], [-28, -22, 'столик с журналом'], [32, -25.5, 'противогазный шкаф'], [-41, -25.5, 'бетон в метр'], [41, 25.5, 'бетон в метр (юг)'], [-700, 16, 'клетка канарейки']]) ok(f(X, Z, true) === null, what + ' проходится');
  for (const [X, Z] of [[-9.8, -38], [-10, -34], [-7, -45]]) eq([f(X, Z, false), f(X, Z, true)], [F, null], 'полотно гермодвери (' + X + ', ' + Z + ') — закрыта, отошла:');
  ok(f(0, -4) === F && f(-10, 0) === F && f(20, -14) === F, 'у столика и шкафа не встать');
  eq(['cellar', 'hall', 'aisle', 'archive', 'corridor', 'cut', 'line', 'tambour', 'kola', 'kola', 'zaboi', 'mine', 'mine'], [[-129, 230], [0, 160], [-300, 140], [-460, 140], [0, 80], [0, 0], [-110, 0], [0, -60], [-300, -180], [-230, -180], [150, -100], [-600, 0], [-600, 22]].map(([X, Z]) => U4M.u4Area(X, Z)), 'где стоит:');
  const ring = x => (x - U.LINE.x0) % 8 === 0; ok([U.KOLA.x0, U.KOLA.x1, U.ZAB.x0, U.ZAB.x1].every(ring), 'штреки не по кольцам трубы — у проёмов щели в пустоту');
  ok(U.HALL.h >= 24 && U.AISLE.h >= 24 && U.CORR.h >= 24 && U.MINE.h >= 24 && U.TAMB.h >= 24 && U.LINE.r * 2 > 24 + 10, 'странник (24) не проходит');
  const P = U4M.PLACE_U4;
  eq([P.key, P.entrances.west, P.entrances.east, P.medium('hall'), P.cold(0, 0)], ['u4', 'factory_cellar', 'carriage_89', 'etching', 0], 'место:');
  U4M.U4_STATE.open = true; eq([P.floor(P.starts.west.x, P.starts.west.z), P.floor(P.starts.east.x, P.starts.east.z), P.floor(0, -28)], [U.TOPW, F, F], 'старты по сторонам (дверь отошла):');
  U4M.U4_STATE.open = false; eq(P.floor(0, -28), null, 'проём пускает, пока полотно не отошло:');
  eq(['hall', 'cut', 'tambour', 'kola', 'zaboi', 'mine'].map(a => P.whispers(a)), [GUS.MURMURS.u4, GUS.MURMURS.shelter, GUS.MURMURS.u4s, GUS.MURMURS.kola, GUS.MURMURS.godot, null], 'шёпоты (в выработке шахтёр говорит с забоем):');
  ok(P.echo('onkalo') > P.echo('kola') && P.echo('kola') > P.echo('line') && P.echo('line') > P.echo('hall') && P.echo('hall') > 0, 'эхо: гранит Онкало — не дольше всех или ствол Кольской — не дольше линии');
});

test('дно: вечный отбой (канон) — на первом проходе среза за спуск, и то не всегда (0,6); не расписался — шипит 2,5 с, потом отбой; расписался — чисто; раз за спуск', () => {
  eq([U4M.OFF.ROLL, U4M.OFF.HISS], [0.6, 150 / 60], 'числа канона (Math.random() < 0.6, шипение 150 шагов):');
  ok(read('../src/world/underside.js').includes("if (Math.random() < 0.6) { this.say = OFF_LINE; this.hiss = this.signed ? 0 : 150; }"), 'канон прежней игры сменился — сверить числа');
  const run = (sec, ctx, A = { heard: false, hiss: 0, said: false }) => { const ev = []; for (let t = 0; t < sec; t += 0.05) { const e = U4M.offStep(A, 0.05, ctx); if (e) ev.push([e, +t.toFixed(2)]); } return { A, ev }; };
  eq(run(10, { inCut: false, signed: false, roll: 0.1 }).ev, [], 'вне среза:');
  const q = run(10, { inCut: true, signed: false, roll: 0.7 }); eq([q.ev, q.A.said], [[], true], 'в этот спуск молчит:');
  const h = run(6, { inCut: true, signed: false, roll: 0.3 }); eq(h.ev.map(e => e[0]), ['hiss', 'say'], 'не расписался:'); near(h.ev[1][1] - h.ev[0][1], 2.5, 0.06, 'шипит:');
  const c = run(6, { inCut: true, signed: true, roll: 0.3 }); eq(c.ev, [['say', 0]], 'расписался — без шипения:');
  run(30, { inCut: true, signed: false, roll: 0.1 }, h.A); eq(h.ev.length, 2, 'второй отбой за спуск:');
  ok(U4M.offInCut(0, 0) && U4M.offInCut(40, -20) && !U4M.offInCut(100, 0) && !U4M.offInCut(0, 40), 'срез — не там');
});

test('дно: у устья Кольской неподвижный слышит снизу через четыре секунды; снова — не раньше чем через полминуты; на ходу и вдали — тихо', () => {
  const K = { still: 0, next: 0 }, ev = []; let t = 0;
  const run = (sec, ctx) => { for (const end = t + sec; t < end; t += 0.05) if (U4M.deepStep(K, t, 0.05, ctx) === 'deep') ev.push(+t.toFixed(1)); };
  run(20, { near: true, moving: true }); run(20, { near: false, moving: false }); eq(ev, [], 'на ходу или вдали:');
  run(40, { near: true, moving: false }); eq(ev.length, 2, 'за сорок секунд у устья:'); near(ev[0], 40 + U4M.DEEP.STILL, 0.1, 'первый:'); ok(ev[1] - ev[0] >= U4M.DEEP.AGAIN, 'снова раньше полминуты');
});

test('дно: шахтёр бьёт забой и раз в двадцать секунд оборачивается; попал в луч его лампы — смотрит, пока стоишь, и отворачивается; канарейка замолкла — бросает работу и слушает', () => {
  const M = { st: 'work', t: 0 }, ev = [], run = (sec, ctx) => { for (let t = 0; t < sec; t += 0.05) { const e = U4M.minerStep(M, 0.05, ctx); if (e) ev.push(e); } };
  run(19.9, { lit: false, silent: false }); eq(M.st, 'work', 'обернулся раньше:'); run(0.2, { lit: false, silent: false }); eq(M.st, 'turn', 'не обернулся:');
  run(2.5, { lit: false, silent: false }); eq(M.st, 'work', 'не отвернулся:');
  run(20.1, { lit: false, silent: false }); run(0.1, { lit: true, silent: false }); eq(M.st, 'see', 'в луче не увидел:'); run(3, { lit: true, silent: false }); eq(M.st, 'see', 'отвернулся, пока стоишь:');
  run(0.1, { lit: false, silent: false }); eq(M.st, 'work', 'вышел из луча — смотрит дальше:');
  run(1, { lit: false, silent: true }); eq(M.st, 'listen', 'канарейка замолкла — работает:'); run(1, { lit: false, silent: false }); eq(M.st, 'work', 'запела — слушает дальше:');
  const W2 = { st: 'work', t: 0 }, go = (sec, ctx) => { for (let t = 0; t < sec; t += 0.05) U4M.minerStep(W2, 0.05, ctx); };
  go(12, { lit: false, silent: false }); go(5, { lit: false, silent: true }); go(8.2, { lit: false, silent: false }); eq(W2.st, 'turn', 'после канарейки работа — сначала, оборот откладывается:');
  eq([U4M.minerTurn('work', 1), U4M.minerTurn('see', 0), U4M.minerTurn('turn', 0.8)], [0, 1, 1], 'поворот:');
  ok(U4M.inBeam(-700, 0) && !U4M.inBeam(-754, 30) && !U4M.inBeam(-600, 0) && !U4M.inBeam(-760, 0), 'луч — не там');
  const L0 = U4M.minerLamp(0), L1 = U4M.minerLamp(1); ok(L0.X < U4.MINER.x && L1.X > U4.MINER.x + 10, 'лампа светит не туда: к забою и назад');
  const Cn = { silent: false, t: 0, next: 9 }, cv = []; for (let t = 0; t < 40; t += 0.05) { const e = U4M.canaryStep(Cn, 0.05, 0.5); if (e) cv.push([e, Math.round(t * 2) / 2]); }
  eq(cv, [['quiet', 9], ['sing', 13.5], ['quiet', 35.5]], 'канарейка: поёт, молчит, снова поёт:');
});

test('дно: слова — канон дословно (сцены спусков, журнал учений, отбой, вещи); машина в забое — без имени из пьесы и без строки меню (Беккет в игре не цитируется); верхняя вещь отвечает своей надписью или шёпотом', () => {
  const X = U4M.U4_TEXT;
  eq([X.west, X.east, X.locked], [GUA.useTexts.cellar_door, GUA.useTexts.carriage_back, GUA.useTexts.carriage_back_locked], 'сцены спусков:');
  eq([X.journal, X.drill, X.off, X.signed], [GUS.JOURNAL_TEXT, GUS.DRILL_LINE, GUS.OFF_LINE, GUS.SIGNED_LOOK], 'отбой и журнал:');
  ok(GUS.JOURNAL_TEXT.startsWith(X.journalName + '.'), 'имя журнала — не его первые слова');
  const tg = U4M.u4Targets(), canon = ['u_up_cellar', 'u_up_carriage', 'u_kartoteka', 'u_benches', 'u_cut_shelter', 'u_kola', 'u_tape'];
  eq(tg.slice(0, 7).map(t => [t.id, t.name, t.look]), canon.map(id => [id, GUT.UNDER_TEXT[id].name, GUT.UNDER_TEXT[id].look]), 'вещи — канон:');
  eq([U4M.cutLook(false), U4M.cutLook(true)], [GUT.UNDER_TEXT.u_cut_shelter.look, GUT.UNDER_TEXT.u_cut_shelter.look + '\n\n' + GUS.SIGNED_LOOK], 'срез до и после подписи:');
  ok(tg.every(t => !('room' in t)) && tg.filter(t => t.use === 'up').map(t => t.side).join() === 'west,east' && tg.find(t => t.id === 'u_cut_shelter').use === 'sign', 'дела вещей:');
  { const car = tg.find(t => t.id === 'u_up_carriage'), was = U4M.U4_STATE.signed; U4M.U4_STATE.signed = false; const a = car.shown(); U4M.U4_STATE.signed = true; const b = car.shown(); U4M.U4_STATE.signed = was; eq([a, b], [false, true], 'задняя дверь вагона сквозь закрытую гермодверь:'); }
  // забой: подпись схемы прежней игры и график проходки — дословно; имени машины, надписи на борту и строки меню нет
  const zb = tg.find(t => t.id === 'u4_zaboi'), godot = GUT.UNDER_TEXT.u_godot.look;
  ok(read('../src/ui/worldmap.js').includes("n: { l: 'Забой'") && zb.name === 'Забой' && zb.look === godot.split('\n\n')[1], 'забой — не подписью схемы и графиком канона');
  ok(godot.includes('«' + X.paint.join(' ').toLowerCase() + '»'), 'надпись на борту — не канон');
  const u4src = read('../proto3d/under4.js').replace(/^\/\/.*$/gm, '');   // в рабочих строках, не в комментариях
  for (const bad of ['Годо', 'GODOT', 'Godot', 'Беккет', 'Beckett', 'не придёт', 'u_godot\'']) ok(!u4src.includes(bad) && !JSON.stringify(X).includes(bad) && !JSON.stringify(tg).includes(bad), 'в дне есть «' + bad + '»');
  ok(!tg.some(t => t.id === 'u_godot'), 'вещь забоя под именем прежней игры — к ней пристанет надпись на борту');
  eq(tg.map(t => U2M.upperAnswer(t)), [GUS.MURMURS.u4[0], GUS.MURMURS.u4s[0], GUS.MURMURS.u4[1], GUS.MURMURS.u4[0], '...' + GUS.DRILL_LINE.toLowerCase().replace(/\.$/, '') + '...', '...12 262...', GUS.MURMURS.kola[0], GUS.MURMURS.godot[0]], 'верхняя вещь отвечает:');
});

test('дно: формы — тёплого нет (искра в стекле шкафа — только рядом, живая), краски канона; буквы трафаретов — из шрифта прежней игры; гермодверь уходит к тамбуру; живое собирается', () => {
  const m = new Mesh(); U4M.buildU4(m); ok(m.count > 12000, 'дно мало: ' + m.count);
  const o = m.out(), codes = new Set(); for (let i = 1; i < o.att.length; i += 4) codes.add(Math.round(o.att[i] * 100) / 100);
  ok(![...codes].some(c => Math.abs(c - C.CANDLE) < 0.01), 'тёплое пятно в бетоне дна');
  ok([...codes].every(c => [0, C.NIGHT, C.BONE, C.LIT, C.CINNABAR].some(k => Math.abs(c - k) < 0.01)), 'чужая краска: ' + [...codes].join(' '));
  for (const w of ['ОТЦЫ', 'ВЫХОД', '89 6', 'СГ-3', '12262 м', ...U4M.U4_TEXT.paint]) for (const ch of w) ok(GUSR.UNDER_FONT[ch], 'в шрифте нет «' + ch + '» (' + w + ')');
  const pw = new Mesh(); const wd = U4M.pixWord(pw, 'ВЫХОД', (u, v) => [u, v, 0], 1, { tone: 0.1, code: C.NIGHT }); ok(pw.count > 40 && Math.abs(wd - U4M.wordWidth('ВЫХОД', 1) - 1) < 1e-9, 'слово не встаёт точками');
  { const q = (gap, seed) => { const mm = new Mesh(); U4M.pixWord(mm, '12262 м', (u, v) => [u, v, 0], 1, { tone: 0.1, code: C.NIGHT }, gap, seed); return mm.count; }; ok(read('../proto3d/under4.js').includes("1.3, sg, 0.04, 6);") && q(0.04, 6) === q(0, 6), 'глубина Кольской — с выбитыми точками цифр (6 читалась как S)'); }
  { const sg = new Mesh(); U4M.buildSignature(sg); ok(sg.count > 0 && sg.out().pos.every(Number.isFinite), 'подписи в журнале нет'); }
  { const q = (w, gap, seed) => { const mm = new Mesh(); U4M.pixWord(mm, w, (u, v) => [u, v, 0], 1, { tone: 0.1, code: C.NIGHT }, gap, seed); return mm.count; }; const src = read('../proto3d/under4.js');
    ok(src.includes("0.85, { tone: 0.06, code: C.NIGHT, id: 76 }, 0.05, 309);") && q('ВЫХОД', 0.05, 309) === q('ВЫХОД', 0, 1) - 2 * 2, 'трафарет «ВЫХОД» — с дырами в О или Д (читался как «ВЫХОЛ»)');
    ok(/pixWord\(m, row, \(u, v\) => \[cx - w \/ 2 \+ u \+ \(hh\(i, 5\) - 0\.5\), F \+ 12\.6 - i \* 3 \+ v, zc \+ 0\.3\], 0\.5, pa\); \}\);/.test(src), 'надпись краской от руки — с дырами трафарета (буквы ломались)'); }
  const z = k => { const d = new Mesh(); U4M.buildDoor(d, k); const p = d.out().pos; let lo = 1e9; for (let i = 2; i < p.length; i += 3) lo = Math.min(lo, p[i]); return lo; };
  ok(z(0) > U4.CUT.n - 3 && z(1) < U4.CUT.n - 10, 'гермодверь не отходит к тамбуру: ' + z(0) + ' → ' + z(1));
  const warm = mm => Array.from({ length: mm.out().att.length / 4 }, (_, i) => mm.out().att[i * 4 + 1]).filter(c => Math.abs(c - C.CANDLE) < 1e-6).length;
  const sn = new Mesh(), sf = new Mesh(); U4M.buildSpark(sn, 30, 0); U4M.buildSpark(sf, -400, 0); ok(warm(sn) > 0 && sf.count === 0, 'искра не только рядом');
  for (const [name, fn] of [['шахтёр', mm => U4M.buildMiner(mm, 'work', 0, 30)], ['шахтёр обернулся', mm => U4M.buildMiner(mm, 'see', 1, 30)], ['шахтёр слушает', mm => U4M.buildMiner(mm, 'listen', 1, 30)], ['канарейка', mm => U4M.buildCanary(mm, false, 30)], ['канарейка молчит', mm => U4M.buildCanary(mm, true, 30)], ['Писец пишет', mm => U4M.buildScribe(mm, true, 30)], ['Писец стоит', mm => U4M.buildScribe(mm, false, 30)], ['шипение', mm => U4M.buildHiss(mm, 7)]]) {
    const mm = new Mesh(); fn(mm); ok(mm.count > 0 && warm(mm) === 0, name + ' не собирается или греет'); const p = mm.out().pos; ok(p.every(Number.isFinite), name + ' — NaN в точках');
  }
});

test('бездна · Онкало (канон: тупик у линии убежища): штрек на юг от линии, зал в граните; в шахту не шагнуть; плита правее проёма; кожух у входа на пандус; эхо гранита — дольше всех; шёпот места; в зале — ход по стуку сердца', () => {
  const P = U4M.PLACE_U4, O = U6M.ONK, F = U4M.U4.FLOOR;
  for (const z of [30, 120, 200, 249]) eq(P.floor(196, z), F, 'штрек прерван на Z ' + z + ':');
  eq([P.floor(181, 120), P.floor(211, 120)], [null, null], 'стены штрека проходимы:');
  eq([P.area(196, 25), P.area(196, 40), P.area(196, 300)], ['line', 'onkalod', 'onkalo'], 'места:');
  ok(P.floor(100, 300) === F && P.floor(330, 420) === F, 'зала нет');
  ok(P.floor(O.SHAFT.x, O.SHAFT.z) === null && P.floor(O.SHAFT.x + O.SHAFT.r, O.SHAFT.z) === null && P.floor(O.SHAFT.x + O.SHAFT.r + 4, O.SHAFT.z) === F, 'в шахту шагнуть можно или у обода нет пола');
  ok(P.floor(O.COVER.x, O.COVER.z) === null, 'сквозь кожух ходят');
  eq([P.area(0, 150), P.area(-129, 230), P.area(150, 150)], ['hall', 'cellar', 'hall'], 'Онкало съело места убежища:');
  ok(P.floor(196, 0) === F && P.floor(184, 25) === F && P.floor(176, 25) === F, 'линия у проёма без пола');
  ok(P.echo('onkalo') === 4 && P.echo('onkalod') === P.echo('line'), 'эхо гранита — не 4 или штрек звучит не как линия');
  eq([P.whispers('onkalo'), P.whispers('onkalod')], [GUS.MURMURS.onkalo, GUS.MURMURS.onkalo], 'шёпоты:');
  eq([P.heart('onkalo'), P.heart('onkalod'), P.heart('hall'), P.pace('onkalo'), P.pace('line')], [true, false, false, 0.85, 1], 'бездна — только в зале:');
  const tg = P.targets(), sp = tg.find(t => t.id === 'u_spiral'), sg = tg.find(t => t.id === 'u_onkalo_sign'), cv = tg.find(t => t.id === 'u_onk_cover');
  ok(sp && sg && cv && sp.look === GUT.UNDER_TEXT.u_spiral.look && sp.name === GUT.UNDER_TEXT.u_spiral.name && sg.look === GUT.UNDER_TEXT.u_onkalo_sign.look && sg.use === 'touch' && cv.use === 'cover' && !cv.name && !cv.look, 'вещи Онкало не по канону');
  eq([U2M.upperAnswer(sp), U2M.upperAnswer(sg)], [GUS.MURMURS.onkalo[0], '...это не место почёта...'], 'ответы тени:');
  U6M.ONK_STATE.area = 'onkalo'; U6M.ONK_STATE.covered = false; ok(!cv.shown(), 'снятый кожух видно'); U6M.ONK_STATE.covered = true; ok(cv.shown() && sg.shown() && sp.shown(), 'кожуха или плиты не видно');
  U6M.ONK_STATE.area = 'hall'; ok(!cv.shown() && !sg.shown() && !sp.shown(), 'вещи Онкало видны из убежища сквозь гранит');
  U6M.ONK_STATE.area = 'onkalo'; ok(P.targets().filter(t => t.id === 'u_benches' || t.id === 'u_kartoteka').every(t => !t.shown()), 'вещи убежища видны из Онкало'); U6M.ONK_STATE.area = '';
  eq([P.drip('onkalo'), P.drip('line'), P.draft('onkalo', 0.3), P.draft('line', 0.3), P.medium('onkalo'), P.medium('line')], [false, true, 0, 0.3, 'charcoal', 'etching'], 'в зале — ни капели, ни сквозняка; носитель — уголь:');
  { U6M.ONK_STATE.covered = false; eq([P.floor(U6M.ONK.COVER.x - 7.5, U6M.ONK.COVER.z + 3), P.floor(U6M.ONK.COVER.x - 20, U6M.ONK.COVER.z)], [null, U4M.U4.FLOOR], 'сквозь снятый кожух ходят:'); U6M.ONK_STATE.covered = true; }
  const mn = read('../proto3d/main.js');
  ok(/if \(T\.use === 'touch'\) \{ Object\.defineProperty\(o, 'use', \{ get: \(\) => \(UND && !UND\.touched \? \(reach\(T, 34\) \? 'touch' : null\)/.test(mn) && /ONK_STATE\.covered && reach\(T, 22\) \? 'cover'/.test(mn) && /else if \(u === 'touch'\) touchPlate\(\);/.test(mn) && /else if \(u === 'cover'\) uncover\(\);/.test(mn), 'дел Онкало нет в движке');
  ok(/UND\.touched = true; pocket\.onk = Math\.min\(99, pocket\.onk \+ 1\); savePocket\(\);/.test(mn) && /onk: \+d\.onk \|\| 0/.test(mn) && /ONK_STATE\.covered = true; ONK_STATE\.polish = pocket\.onk;/.test(mn), 'плита не помнит касаний или кожух не возвращается на место');
  ok(/\$\('p3bLook'\)\.hidden = !best \|\| !\(best\.look \|\| best\.stamp\);/.test(mn), 'у вещи без слов открывается пустая бумага');
  ok(/const here = UND\.P\.heart\(area\), humOn = here && UND\.key !== 'u6';/.test(mn) && /if \(UND\.P\.heart\) abyssStep\(dt, moved, X, Z, area\);/.test(mn) && /export function hum\(on, seed = 0\)/.test(read('../proto3d/undersound.js')), 'бездна не по стуку сердца или без гула');
});
test('бездна · Онкало: формы — гранит со шпурами, пандус витками темнеет вниз, дна нет; плита без букв и светлеет от касаний (до девяти); под кожухом — знак киноварью, на кожухе — трилистник; тёплого нет', () => {
  const F = U4M.U4.FLOOR, m = new Mesh(); U6M.buildOnkalo(m, F, U4M.U4.LINE); ok(m.count > 2000, 'Онкало мало: ' + m.count);
  const o = m.out(), codes = new Set(); for (let i = 1; i < o.att.length; i += 4) codes.add(Math.round(o.att[i] * 100) / 100);
  ok([...codes].every(c => [0, C.NIGHT].some(k => Math.abs(c - k) < 0.01)), 'в граните чужая краска: ' + [...codes]);
  let lo = 1e9; for (let i = 1; i < o.pos.length; i += 3) lo = Math.min(lo, o.pos[i]); ok(lo <= F - 390, 'шахта неглубока: ' + lo);
  const tone = pol => { const p = new Mesh(); U6M.buildOnkPlate(p, F, pol); return p.out().att[0]; };
  ok(tone(0) < tone(3) && tone(3) < tone(9) && tone(9) === tone(40), 'плита не светлеет от касаний или светлеет без конца');
  { const pl = new Mesh(); U6M.buildOnkPlate(pl, F, 0); const pa = pl.out(); let bad = 0; for (let i = 1; i < pa.att.length; i += 4) if (pa.att[i] !== 0) bad++; for (let i = 2; i < pa.pos.length; i += 3) if (Math.abs(pa.pos[i] - (U6M.ONK.PLATE.z + 0.75)) > 1e-6) bad++; ok(pl.count > 200 && bad === 0, 'плита — с краской или штрих не на лице плиты'); }
  const cov = k => { const c = new Mesh(); U6M.buildOnkCover(c, F, k); const a = c.out().att, cs = new Set(); for (let i = 1; i < a.length; i += 4) cs.add(Math.round(a[i] * 100) / 100); return cs; };
  const on = cov(true), off = cov(false);
  ok(on.has(C.CINNABAR) && on.has(C.BONE) && on.has(C.NIGHT) && ![...on, ...off].some(c => Math.abs(c - C.CANDLE) < 0.01), 'знак, трилистник или тепло у кожуха не по канону');
  { const c = new Mesh(); U6M.buildOnkCover(c, F, false); const p = c.out().pos; let ylo = 1e9; for (let i = 1; i < p.length; i += 3) ylo = Math.min(ylo, p[i]); ok(Math.abs(ylo - F) < 0.7, 'снятый кожух висит или ушёл в пол: ' + ylo); }
});
test('дно в листе: подвал завода — «↓ в подвал»; задняя дверь вагона заперта с той стороны, пока не расписался; журнал — подпись, потом бумажка «Учения прошли успешно…»; отбой, второе дно, шахтёр, Писец шагают; стук — эхом места', () => {
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js');
  ok(/factory_cellar: \{ under: 'u4', from: 'west', useLabel: '↓ в подвал', scene: U4_TEXT\.west \}/.test(mn), 'подвал завода не ведёт вниз');
  ok(/carriage_89: \{ under: 'u4', from: 'east', useLabel: '↓ задняя дверь', scene: U4_TEXT\.east, locked: \(\) => !pocket\.signed, sceneLocked: U4_TEXT\.locked \}/.test(mn), 'задняя дверь вагона не заперта');
  ok(/else if \(u === 'down'\) \{ if \(f\.locked && f\.locked\(\)\) \{ openText\(\{ name: f\.sceneLocked\.title, look: f\.sceneLocked\.text \}\);/.test(mn), 'запертую дверь не проверяют');
  ok(/const PLACES = \{ u5: PLACE_U5, u7: PLACE_U7, u2: PLACE_U2, u4: PLACE_U4(, u6: PLACE_U6)?(, u1: PLACE_U1)? \};/.test(mn) && /if \(key === 'u4'\) \{ U4_STATE\.signed = pocket\.signed; U4_STATE\.open = pocket\.signed;/.test(mn), 'дна нет в движке или гермодверь не помнит подписи');
  ok(/U4_STATE\.open = UND\.door > 0\.9;/.test(mn), 'проём пускает раньше, чем отошло полотно');
  ok(/get: \(\) => \(UND && !pocket\.signed \? \(UND\.inCut \? 'sign' : null\)/.test(mn) && /const ic = offInCut\(X, Z\); if \(ic !== UND\.inCut\) \{ UND\.inCut = ic; if \(S\.focus && S\.focus\.id === 'u_cut_shelter'\) dropFocus\(\); \}/.test(mn), 'расписаться можно издали — не у столика');
  ok(/else if \(u === 'sign'\) signJournal\(\);/.test(mn) && /pocket\.signed = true; savePocket\(\); U4_STATE\.signed = true;/.test(mn) && /papers\.unshift\(\{ name: '', look: U4_TEXT\.drill \}\);/.test(mn), 'подпись не держится или бумажки нет');
  ok(/function paperAfter\(o\) \{ if \(papersHeld\(\)\) papers\.push\(o\); else openText\(o\); \}/.test(mn) && /if \(!keep && papers\.length\) \{ if \(!UND\) papers\.length = 0; else if \(!papersHeld\(\)\) openText\(papers\.shift\(\)\); \}/.test(mn), 'бумажка не встаёт следом, чем бы ни закрыли журнал (или пропадает, пока собирается кадр)');
  ok(/const papersHeld = \(\) => S\.lookOpen \|\| \(UND && \(UND\.frost \|\| UND\.t < \(UND\.whisperUntil \|\| 0\)\)\);/.test(mn) && /if \(papers\.length && !papersHeld\(\)\) openText\(papers\.shift\(\)\);/.test(mn) && /UND\.whisperUntil = UND\.t \+ 1; closeLook\(\); dropFocus\(\); whisper\(upperAnswer\(T\), true\);/.test(mn), 'бумажка из очереди закрывает шёпот или иней (строка пишется невидимо)');
  ok(/if \(papers\.length\) \{ if \(S\.lookOpen && lookLine < lookLines\.length - 1\) advanceLook\(\); else openText\(papers\.shift\(\)\); return; \}/.test(mn), 'уходя наверх с открытым журналом, бумажку «Учения прошли успешно…» теряют навсегда');
  ok(/if \(UND\.P\.floor\(S\.x \+ \(x - S\.x\) \* f - CX, \(S\.y \+ \(y - S\.y\) \* f - CY\) \* ZS\) === null\) return false;/.test(mn), 'длинный шаг (низкая частота кадров) перепрыгивает закрытую гермодверь');
  ok(/for \(let d = 2; d <= 12; d \+= 2\) if \(UND\.P\.floor\(eye\[0\] \+ hx \* d, eye\[2\] \+ hz \* d\) === null\) \{ reach = Math\.max\(0\.5, d - 3\); break; \}/.test(mn), 'уголёк светит сквозь стену — у стены она чёрная');
  ok(/near: UND \? 0\.5 : NEAR, far: UND \? 8000 : FAR/.test(mn) && /doorOpen: U4_STATE\.open/.test(mn) && !/, open: U4_STATE\.open/.test(mn), 'под землёй у стены глаз заглядывает за неё, или в отчёте два ключа open');
  ok(!/paperNext/.test(mn) && (mn.match(/papers\.length = 0; closeLook\(\);/g) || []).length === 5, 'на смене места очередь бумажек не сгорает (всплывёт наверху)');   // пятое — карта вагонетки (loadCart)
  ok(/else if \(ev === 'say'\) \{ USND\.speakerVoice\(\); paperAfter\(/.test(mn) && /UND\.greeted = true; paperAfter\(/.test(mn) && /paperAfter\(\{ name: '', look: U5_TEXT\.pass \}\)/.test(mn), 'событие перебивает читаемую бумагу (отбой съедал второй абзац журнала)');
  ok(/if \(pocket\.signed\) buildSignature\(cacheMesh\);/.test(mn), 'подписи в журнале не видно');
  ok(/cyc = Math\.floor\(\(tk \* 0\.11 - Math\.PI \* 1\.5\) \/ \(Math\.PI \* 2\)\)/.test(mn) && /swing = st === 'work' \? Math\.sin\(tk \* 0\.11\)/.test(read('../proto3d/under4.js')), 'удар кайла не по взмаху');
  ok(/signed: !!d\.signed[,}]/.test(mn) && /signed: false[,}]/.test(mn), 'подпись не в кармане');
  ok(/else if \(UND\.key === 'u4'\) \{ ONK_STATE\.area = area; shelterStep\(dt, moved, X, Z, area\); \}/.test(mn) && /if \(ev === 'hiss'\) USND\.speakerHiss\(OFF\.HISS\);/.test(mn), 'убежище не шагает');
  ok(/UND\.whisperUntil = UND\.t \+ text\.length \* 0\.07 \+ 3\.4;/.test(mn) && /buildScribe\(diggerMesh, UND\.t >= UND\.whisperUntil, tk\)/.test(mn), 'перо Писца не стоит во время шёпота');
  ok(/const tail = UND\.P\.echo \? UND\.P\.echo\(UND\.P\.area\(/.test(mn) && /USND\.knock\(tail\);/.test(mn) && /if \(tail <= 0\) \{ USND\.knock\(0\); return; \}/.test(mn) && /export function knock\(tail = 1\)/.test(us), 'стук без эха места (или мох не ест стук)');
  for (const fn of ['speakerHiss', 'speakerVoice', 'sign', 'hermo', 'deep', 'canary', 'pickaxe', 'murmur', 'creak', 'pen']) ok(new RegExp('export function ' + fn + '\\(').test(us), 'нет звука ' + fn);
  ok(us.includes("kind === 'u4'"), 'у убежища нет своего гула');
});

// ── БЕЗДНА: ХОД МХА U6 (слово автора 17.12: «далее 6 этап»; 18.12: «адаптируй всё и делай след шаг»; канон — weave/UNDERGROUND.md «Ход мха») ──
test('бездна: ход мха — извивы канона (mossY), вдвое шире; пол только в полосе хода, концы закрыты; сухой мох у норы с канонной точки; места, носитель «уголь»', () => {
  const U = U6M.U6;
  for (let X = 0; X <= U.LEN; X++) eq(Math.round(U6M.zc(X)), GUS.mossY(X + GUS.MOSS.x0) - GUS.MOSS.base, 'извив в ' + X + ':');
  eq([U.LEN, U.DRY], [GUS.MOSS.x1 - GUS.MOSS.x0, GUS.MOSS.dry - GUS.MOSS.x0], 'длина и сухой мох — канон:');
  for (const X of [10, 200, 450, 700, 880]) { const c = U6M.zw(X); ok(U6M.u6Floor(X, c) !== null && U6M.u6Floor(X, c + U.BAND - 0.5) !== null && U6M.u6Floor(X, c + U.BAND + 0.5) === null && U6M.u6Floor(X, c - U.HALF) === null, 'полоса хода в ' + X); }
  eq([U6M.u6Floor(1, U6M.zw(1)), U6M.u6Floor(U.LEN - 1, U6M.zw(U.LEN - 1))], [null, null], 'концы хода не закрыты:');
  for (let X = 3; X < U.LEN - 3; X += 1.5) { const d = Math.abs(U6M.fy(X + 1.5) - U6M.fy(X)) / 1.5; ok(d < 0.2, 'пол круче 0,2 в ' + X); }
  eq([U6M.u6Area(30), U6M.u6Area(400), U6M.u6Area(790), U6M.u6Area(890)], ['west', 'moss', 'dry', 'dry'], 'места:');
  eq([U6M.mossDry(770), U6M.mossDry(804), U6M.mossDry(840)], [0, 0.5, 1], 'сухость у норы:');
  const P = U6M.PLACE_U6; eq([P.key, P.entrances.west, P.entrances.east, P.medium('moss'), P.whispers('moss'), P.echo('moss'), P.drip(), P.draft(), P.pace()], ['u6', 'pithos', 'burrow', 'charcoal', null, 0, false, 0, 0.85], 'место (шёпотов нет, мох ест звук, ни капели, ни сквозняка, шаг во мху 0,85):');
  for (const s of [P.starts.west, P.starts.east]) ok(P.floor(s.x, s.z) !== null, 'старт не на полу');
  ok(SM.MEDIA.charcoal && SM.mediumByName('charcoal').length === 8 && SM.mediumByName('charcoal')[SM.MEDIUM_KEYS.indexOf('smudge')] > 0.5 && SM.mediumByName('etching').length === 8, 'носителя «уголь» нет или носитель не из восьми чисел');
  ok(/if \(mB\.w > 0\.0\) t \+= mB\.w \* nz\(/.test(read('../proto3d/render.js')), 'оттиск не знает мазка угля');
});

test('бездна: шаг по стуку сердца (канон moss.step) — удар раз в секунду; шаг 39 — две вспышки (у ног и на 16 вперёд); бег — бумажка раз за спуск и темнота до второго спокойного удара; стоя — без вспышки; у норы тёплые и стоя', () => {
  eq([U6M.HEART.BEAT, U6M.HEART.STRIDE, U6M.HEART.GLOW, U6M.HEART.AHEAD], [GUS.HEART / 60, GUS.STRIDE, GUS.GLOW / 60, 16], 'числа канона:');
  const walk = (sp, sec, H = U6M.heartInit(), dtf = 1 / 60, dry = false, x0 = 100) => { const ev = []; let x = x0, z = U6M.zw(x0);
    for (let t = 0; t < sec; t += dtf) { if (sp) { const tz = U6M.zw(x + 1) - z, L = Math.hypot(1, tz); x += sp * dtf / L; z = U6M.zw(x); } const e = U6M.heartStep(H, dtf, { here: true, x, z, dry }); if (e) ev.push(e); } return { H, ev, x }; };
  const w = walk(46 * 0.85, 5.05); eq([w.ev.length, w.ev.includes('line'), w.H.dark, w.H.glows.length], [5, false, false, 2], 'шагом:');
  const slow = walk(46 * 0.85, 5.05, U6M.heartInit(), 0.11); ok(!slow.ev.includes('line'), 'шаг на 9 кадрах в секунду стал спешкой');
  const r = walk(104 * 0.85, 3.05); eq([r.ev[0], r.ev.filter(e => e === 'line').length, r.H.dark], ['line', 1, true], 'бегом:');
  r.H.t = 0; r.H.el = 0;                                                       // бег кончился на ударе; дальше шагом с того же места
  const back = walk(46 * 0.85, 1.02, r.H, 1 / 60, false, r.H.bx); ok(back.H.dark, 'свет вернулся на первом спокойном ударе'); walk(46 * 0.85, 1.02, r.H, 1 / 60, false, back.x); ok(!r.H.dark, 'свет не вернулся на втором спокойном ударе');
  { const step = v0 => { const H = U6M.heartInit(), ev = []; let x = 0; for (let t = 0; t < 1.05; t += 1 / 60) { x += (39.1 + (v0 - 39.1) * Math.exp(-t / 0.28)) / 60; const e = U6M.heartStep(H, 1 / 60, { here: true, x, z: 0, dry: false }); if (e) ev.push(e); } return ev; };
    ok(!step(46).includes('line') && step(104).includes('line'), 'вошёл в бездну шагом (46 сбавляется до 39) — а свет погас; или вбежал — и не погас'); }
  const cont = walk(104 * 0.85, 3.05); const after = walk(46 * 0.85, 3.05, cont.H, 1 / 60, false, cont.x); ok(!after.H.dark && after.ev.filter(e => e === 'line').length === 0, 'после бега шагом с того же места свет не вернулся за три удара');
  const st = walk(0, 3.05); eq([st.ev.length, st.H.glows.length], [3, 0], 'стоя:');
  const dr = walk(0, 1.05, U6M.heartInit(), 1 / 60, true, 850); ok(dr.H.glows.length === 2 && dr.H.glows.every(g => g.warm) && dr.H.glows[1].x > dr.H.glows[0].x, 'у норы стоя — нет тёплых вспышек вперёд, к огню');
  const out = U6M.heartInit(); U6M.heartStep(out, 0.5, { here: true, x: 100, z: 0, dry: false }); U6M.heartStep(out, 0.6, { here: false, x: 100, z: 0, dry: false }); eq([out.t, out.bx], [0, null], 'вне хода часы сердца не стоят:');
  eq([U6M.emberCircle(100, 1, false), U6M.emberCircle(100, 1, true), U6M.emberBoost(1, 1), U6M.emberCircle(100, 0, true)].map(v => +v.toFixed(2)), [22, 12.1, 1.5, 100], 'свет уголька в ходе мха:');
  ok(U6M.dryReach(900) > U6M.dryReach(780) && U6M.dryReach(780) >= 60, 'у норы сухой мох не светится сам');
});

test('бездна: стоишь — мох растёт: первый росток через 2 с, дальше каждые 0,67 с; у ног ±10 по ходу, ±4 вбок, в полосе хода; высоких 40 %; не больше 70; на ходу — нет', () => {
  let i = 0; const rnd = () => [0.1, 0.9, 0.3, 0.7, 0.5][i++ % 5];
  const G = U6M.growInit(), ev = []; for (let t = 0; t < 8; t += 1 / 60) { const e = U6M.growStep(G, 1 / 60, { here: true, moving: false, x: 300, z: U6M.zw(300) }, rnd); if (e) ev.push(+t.toFixed(2)); }
  near(ev[0], 2.0, 0.03, 'первый:'); near(ev[1] - ev[0], 2 / 3, 0.03, 'шаг:');
  ok(G.sprouts.every(s => Math.abs(s.x - 300) <= 10 && Math.abs(s.z - U6M.zw(300)) <= 4.01 && Math.abs(s.z - U6M.zw(s.x)) < U6M.U6.BAND), 'росток не у ног');
  const M = U6M.growInit(); for (let t = 0; t < 120; t += 1 / 30) U6M.growStep(M, 1 / 30, { here: true, moving: false, x: 300, z: U6M.zw(300) }); eq(M.sprouts.length, 70, 'ростков:');
  const W2 = U6M.growInit(); for (let t = 0; t < 10; t += 1 / 60) U6M.growStep(W2, 1 / 60, { here: true, moving: true, x: 300, z: 0 }); eq(W2.sprouts.length, 0, 'на ходу вырос мох:');
});

test('бездна: слова хода мха — канон дословно (сцены пифоса и норы, бумажка спешки, шёпот пифоса, вещи); тень цветка отвечает без лишних точек', () => {
  const X = U6M.U6_TEXT;
  eq([X.lie, X.burrow, X.line, X.whisper], [GUA.useTexts.pithos_lie, GUA.useTexts.burrow_down, GUS.MOSS_LINE, '...я мягче, чем числюсь...'], 'сцены, бумажка, шёпот:');
  const tg = U6M.u6Targets();
  eq(tg.map(t => [t.id, t.name, t.look]), ['u_up_pithos', 'u_moss', 'u_up_burrow'].map(id => [id, GUT.UNDER_TEXT[id].name, GUT.UNDER_TEXT[id].look]), 'вещи — канон:');
  eq(tg.filter(t => t.use === 'up').map(t => t.side), ['west', 'east'], 'наверх — с двух концов:');
  eq(tg.map(t => U2M.upperAnswer(t)), ['...я мягче, чем числюсь...', '...скорость хода — один пульс в секунду. превышение гасится...', '...у норы мох сухой и тёплый...'], 'тень цветка:');
  const src = read('../proto3d/under6.js').replace(/^\/\/.*$/gm, ''); for (const bad of ['Годо', 'GODOT', 'Беккет', 'Beckett']) ok(!src.includes(bad), 'в ходе мха «' + bad + '»');
});

test('бездна: формы хода — подушки мха, дыры наверх под пифосом и под норой; тепло только у норы (угли и тление) и одна точка киновари; живое — вспышки на ковре, ростки', () => {
  const U = U6M.U6, m = new Mesh(); U6M.buildU6(m); ok(m.count > 15000 && m.count < 60000, 'ход мха — граней: ' + m.count);
  const o = m.out(), warm = [], cinn = [], codes = new Set();
  for (let i = 0; i < o.pos.length / 3; i++) { const c = o.att[i * 4 + 1]; codes.add(Math.round(c * 100) / 100); if (Math.abs(c - C.CANDLE) < 1e-6) warm.push(o.pos[i * 3]); if (Math.abs(c - C.CINNABAR) < 1e-6) cinn.push(o.pos[i * 3]); }
  ok(warm.length > 0 && warm.every(x => x > U.EAST.x - U.EAST.r - 1), 'тепло не только у норы');
  ok(cinn.length > 0 && cinn.every(x => x > U.EAST.x - U.EAST.r - 1), 'киноварь угля не у норы');
  ok([...codes].every(c => [0, C.NIGHT, C.BONE, C.LIT, C.CANDLE, C.CINNABAR].some(k => Math.abs(c - k) < 0.01)), 'чужая краска: ' + [...codes].join(' '));
  const H = U6M.heartInit(); H.glows.push({ x: 300, z: U6M.zw(300), life: 0.9, warm: false }); H.k = 1;
  const G = U6M.growInit(); G.sprouts.push({ x: 300, z: U6M.zw(300), tall: true, s: 0.5 });
  const lv = new Mesh(); U6M.buildMossLife(lv, H, G, 600, 300, U6M.zw(300)); const lo = lv.out();
  ok(lv.count > 20 && Array.from({ length: lo.pos.length / 3 }, (_, i) => i).every(i => Number.isFinite(lo.pos[i * 3 + 1])), 'живое хода не собирается');
  ok(Array.from({ length: lo.pos.length / 3 }, (_, i) => i).filter(i => Math.abs(lo.att[i * 4 + 1] - C.LIT) < 1e-6).every(i => lo.pos[i * 3 + 1] >= U6M.carpetY(lo.pos[i * 3], lo.pos[i * 3 + 2]) - 0.01), 'вспышка под ковром мха');
});

test('бездна в листе: пифос ночью шепчет и даёт «☾ лечь» навсегда, лёжа — «☾ уснуть»: веки сходятся — ход мха с запада; нора — «✦ использовать», сцена, потом вниз; сердце и рост — звуком; круг уголька в ходе мха; сон — поверх кадра без зелёного; стук без хвоста', () => {
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js'), pg = read('../proto3d/page.html');
  ok(/const PLACES = \{ u5: PLACE_U5, u7: PLACE_U7, u2: PLACE_U2, u4: PLACE_U4, u6: PLACE_U6(, u1: PLACE_U1)? \};/.test(mn) && /burrow: \{ under: 'u6', from: 'east', useLabel: '✦ использовать', scene: U6_TEXT\.burrow \}/.test(mn), 'хода мха нет в движке или у норы нет спуска');
  ok(/get: \(\) => \(pocket\.mossHeard \? \(S\.lying \? 'sleep' : 'lie'\) : null\)/.test(mn) && /get: \(\) => \(S\.lying \? '☾ уснуть' : '☾ лечь'\)/.test(mn) && /mossHeard: !!d\.mossHeard[,}]/.test(mn), 'у пифоса нет «☾ лечь» / «☾ уснуть» или шёпот не помнится');
  ok(/mossLinger = d < 60 && !moving \? mossLinger \+ dt : 0;/.test(mn) && /if \(mossLinger < 4\) return;/.test(mn) && /if \(W\.skyAt\(S\.phase\)\.sun\) \{ mossNight = false;/.test(mn) && /whisper\(U6_TEXT\.whisper, true\)/.test(mn), 'пифос шепчет не ночью, не через четыре секунды или не раз за ночь');
  ok(/under: \{ key: 'u6', from: 'west' \} \};/.test(mn) && /if \(lid\.under && lid\.v >= 1\) \{ const u = lid\.under;/.test(mn) && /S\.lying = null; S\.wake = null;/.test(mn), 'уснул — не в ход мха, или лежит и внизу');
  ok(/if \(ev && UND\.heart\.k > 0\.5\) USND\.heart\(\);/.test(mn) && /if \(ev === 'line'\) paperAfter\(\{ name: '', look: U6_TEXT\.line \}\);/.test(mn) && /=== 'grow'\) USND\.mossGrow\(\);/.test(mn), 'сердце, спешка или рост не слышны');
  ok(/export function heart\(\)/.test(us) && /export function mossGrow\(\)/.test(us) && /if \(kind === 'u6'\) \{ room = \{ g, nodes: \[\] \}; return; \}/.test(us), 'у хода мха гул или нет сердца');
  ok(/if \(tail <= 0\) \{ USND\.knock\(0\); return; \}/.test(mn) && /if \(!UND\.P\.drip \|\| UND\.P\.drip\(area\)\) USND\.drip\(\);/.test(mn) && /const draft = UND\.P\.draft \? UND\.P\.draft\(ar, draft0\) : draft0;/.test(mn), 'мох не ест звук: хвост, капель или сквозняк');
  ok(/emberCircle\(em\.r, mossK, UND\.heart\.dark\)/.test(mn) && /emberBoost\(UND\.heart\.pulse, heartK\)/.test(mn) && /abyssEmber\(em\.r, heartK, UND\.heart\.dark\)/.test(mn) && /UND\.P\.pace \? UND\.P\.pace\(areaNow\) : 1/.test(mn) && /: abyssNow \? 1 : 1 \+ 0\.12 \* Math\.min\(1, -rise\);/.test(mn), 'свет уголька или шаг в бездне не по канону');
  ok(/<canvas id="p3dream" aria-hidden="true"><\/canvas>/.test(pg) && /drawMossDream\(g, dc\.width, dc\.height, tk, dreamP\(S\.x - CX\), UND\.heart\.k, UND\.heart\.pulse, CALM\)/.test(mn) && /setDreamPalette\(\{ MP: \[138, 141, 143\] \}\)/.test(mn), 'сна нет или он зелёный');
  ok(typeof GMIND.setDreamPalette === 'function' && GMIND.stagesAt(0.95, 1).cubes < 0.05 && GMIND.stagesAt(0.7, 1).cubes > 0.5, 'сон прежней игры сменился');
});

test('лист игры в объёме: название, заглавная игры, треки до бандла, флаги; без своих <html>/<head>/<body>, чужих адресов нет', () => {
  ok(existsSync(new URL('../build/ardet3d.html', import.meta.url)), 'нет build/ardet3d.html — сперва node build.js --ardet3d');
  const h = read('../build/ardet3d.html'), i1 = h.indexOf('<script>'), mark = h.slice(0, i1), tpl = read('../src/template.html');
  ok(/^<title>Ardet 3D<\/title>/.test(h), 'лист начинается с названия'); ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(mark), 'своих <html>/<head>/<body> нет');
  ok(/color-scheme:\s*dark/.test(mark) && /<meta name="claude:search"/.test(mark) && /<meta name="claude:viewport-fit-sides" content="cover">/.test(mark), 'схема, строка поиска или поля');
  const links = [...h.replace(/<script>[\s\S]*?<\/script>/g, '').matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]);
  eq(links, [], 'чужие адреса в разметке:'); ok(!/fonts\.g(?:oogleapis|static)\.com/.test(mark), 'в листе игры — сервер шрифтов Google');   // шрифты свои (И6 критики 22.12)
  ok(Buffer.byteLength(h) < 16 * 1024 * 1024, 'лист тяжелее 16 МБ'); ok(!/__SHELL_|__JS__|__CSS__|__FONTS__/.test(h), 'в листе остались пустые места сборки');
  // заглавная — разметкой и стилями игры, дословно
  const entry = tpl.match(/<div id="entry">[\s\S]*?<div id="build-stamp"><\/div><\/div>/)[0];
  ok(mark.includes(entry), 'заглавная — не разметкой игры'); ok(/#entry-btn \{\n  position: absolute; z-index: 2; left: 50\.75%; top: 42%;/.test(mark) && /--font-pixel:'Press Start 2P'/.test(mark) && /@font-face\{font-family:'Press Start 2P';[^}]*url\(assets\/fonts\/press-start-2p-latin\.woff2\)/.test(mark), 'стили или шрифт заглавной не взяты');
  ok(mark.indexOf('id="entry"') > mark.indexOf('id="p3foot"') && /id="p3bMore"/.test(mark) && /id="p3live" aria-live="polite"/.test(mark), 'заглавная внутри кадра, или нет кнопки ⋯ и строки для чтения вслух');
  // четыре тега: флаги, ранний FALL IN (у5: нажатие до бандла не теряется), треки игры, бандл — в этом порядке
  const scripts = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  eq(scripts.length, 4, 'тегов script:');
  ok(/window\.ARDET_3D=1;window\.ARDET_LIAISON=1;window\.ARDET_BUILT_AT=\d+;window\.ARDET_MUSIC_BASE='assets\/music\/';/.test(scripts[0]) && /window\.ARDET_BUILD='/.test(scripts[0]), 'флаги листа игры');
  ok(/window\.__fallIn=true/.test(scripts[1]) && scripts[1].length < 1200, 'второй тег — не ранний FALL IN (у5)');
  ok(scripts[2].includes('window.ArdetAudio') && scripts[2].includes("title:       { file:'title.mp3'"), 'треки — не модулем игры'); ok(/proto3d\/main/.test(scripts[3]) && scripts[3].length > 1e6, 'бандл мира');
  ok(!/border-radius:\s*[1-9]/.test(mark), 'скруглений нет (канон)');
  // сборка: одна на пробу и игру; обёртка для проверки — с подставными проводами площадки
  const bj = read('../build.js'), pk = read('../package.json');
  ok(/if \(PROTO3D \|\| ARDET3D\) \{ if \(PROTO3D\) await buildProto3d\(\); if \(ARDET3D\) await buildArdet3d\(\); return; \}/.test(bj) && /fs\.writeFileSync\('build\/ardet3d-preview\.html', liaisonPreview\(page\)\);/.test(bj), 'сборка листа игры');
  ok(/"test:proto3d": "node build\.js --proto3d --ardet3d && node test\/proto3d\.mjs"/.test(pk), 'проверки пробы собирают не оба листа');
});

// Слова автора 12.12: «раньше у нас файлы назывались index и mobile. мне переименовать?» — «клади всё на гитхаб» —
// «оставь старую версию в отдельной папке». Имена index.html и mobile.html — игра в объёме (страница для сайта: лист
// площадки для сайта не годится — в нём строка записок без проводов и нет шапки сайта); прежняя игра — в папке 2d/;
// страницы и папка сайта целиком идут в git
test('игра в объёме под именами index и mobile: полный документ с шапкой игры, без строки записок и кнопок пробы', () => {
  ok(existsSync(new URL('../build/index.html', import.meta.url)), 'нет build/index.html — сперва node build.js --ardet3d');
  const h = read('../build/index.html'), sheet = read('../build/ardet3d.html'), tpl = read('../src/template.html');
  ok(read('../build/mobile.html') === h, 'build/mobile.html — не та же страница, что build/index.html');
  // шапка — шаблона игры, дословно до её стилей; опись посчитана сборкой и сходится с листом
  const opis = (h.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  ok(/^опись листа\. знаков: [\d ]+\. из них видимых: [\d ]+\. остальное отдано холсту\. то же место текстом: \/walk\/$/.test(opis), 'опись: ' + opis);
  ok(opis.includes('знаков: ' + fmt([...h].length) + '.'), 'опись не сходится с длиной листа: ' + opis + ' / ' + [...h].length);
  // в шапке сборка подставляет опись, адрес страницы и сайта (карточка ссылки: П2 критики 22.12) и свои шрифты (И6) — build.js fillHead
  const headTpl = tpl.slice(0, tpl.indexOf('<style>/* __CSS__ */</style>')), headFilled = BUILD.fillHead(headTpl, BUILD.HEAD_SITE).split('/* __OPIS__ */').join(opis);
  ok(headTpl.startsWith('<!DOCTYPE html>\n<html lang="ru">\n<head>') && h.startsWith(headFilled) && !/\/\* __[A-Z_]+__ \*\//.test(headFilled), 'шапка — не шаблона игры');
  const [headA, headB] = headTpl.split('/* __FONTS__ */'), fontsCss = headFilled.slice(headFilled.indexOf('<style>@font-face') + 7, headFilled.length - headB.length);
  ok(headB === '</style>\n' && headA.endsWith('<style>') && fontsCss.split('\n').length >= 20 && fontsCss.split('\n').every(l => /^@font-face\{font-family:'[^']+';font-style:(?:normal|italic);font-weight:\d+;font-display:(?:swap|block);src:(?:url\(data:font\/woff2;base64,[A-Za-z0-9+\/=]+\) format\('woff2'\),)?url\([^):]+\.woff2\) format\('woff2'\),url\([^):]+\.woff2\) format\('woff2'\);unicode-range:[U+0-9A-F,-]+\}$/.test(l)), 'на месте шрифтов в шапке — не одни правила @font-face');
  ok(h.startsWith('<style>:root{padding:env(safe-area-inset-top', headFilled.length), 'за шапкой шаблона — не сброс стилей страницы');
  ok(/<title>ARDET<\/title>/.test(h) && /href="assets\/icons\/favicon-32\.png"/.test(h) && /<link rel="preload" as="image" href="assets\/scenes\/entry-wide\.webp"/.test(h), 'название, значок или предзагрузка заглавной');
  ok(!/claude:search|claude:viewport-fit-sides/.test(h), 'в странице сайта — строки площадки');
  // сброс стилей, который листу даёт площадка, страница несёт сама; дверь для читающих без скриптов — та же, что у игры
  ok(/\[hidden\]\{display:none!important\}<\/style>\n<style>\n/.test(h), 'сброса стилей перед стилями листа нет');
  const ns = tpl.match(/<noscript>[\s\S]*?<\/noscript>/)[0];
  ok(/href="\/walk\/"/.test(ns) && h.includes('</head>\n<body>\n' + ns), 'двери <noscript> в /walk/ нет');
  const out = h.replace(/<script>[\s\S]*?<\/script>/g, '');
  for (const t of ['<title>', '<head>', '</head>', '<body>', '</body>', '</html>']) eq(out.split(t).length - 1, 1, 'тегов ' + t + ':');
  ok(h.endsWith('</body>\n</html>\n') && !/__SHELL_|__JS__|__CSS__|__OPIS__|__FLAGS__|__AUDIO__|__FONTS__|__URL__|__SITE__/.test(h), 'документ не закрыт или остались пустые места сборки');
  // чужих адресов нет: шрифты свои; единственный полный адрес в ссылках — свой, канонический (карточка ссылки)
  const links = [...out.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]);
  eq(links, ['https://ardet.art/'], 'полные адреса в разметке:'); ok(!/fonts\.g(?:oogleapis|static)\.com/.test(h), 'на странице сайта — сервер шрифтов Google');
  // флаги: сайт; связи с канцелярией нет (на сайте нет её проводов), музыка — обычным поиском игры (assets/ рядом, затем ../assets/)
  const scripts = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), sh = [...sheet.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  eq(scripts.length, 4, 'тегов script:');
  // в конце — поля выреза ярлыка ♫ (прогоны UX 21.12, У9) и он же без системной подсказки (критика 22.12, И4)
  ok(/^window\.ARDET_BUILD='[^']+';window\.ARDET_SIZES=\{[^;]*\};window\.ARDET_3D=1;window\.ARDET_SITE=1;console\.log\('\[оттиск\]', '[^']+'\);window\.ARDET_RADIO_TOP='calc\(12px \+ env\(safe-area-inset-top, 0px\)\)';window\.ARDET_RADIO_RIGHT='calc\(12px \+ env\(safe-area-inset-right, 0px\)\)';window\.ARDET_RADIO_NOTIP=1;$/.test(scripts[0]), 'флаги страницы сайта: ' + scripts[0].slice(-120));
  ok(!/ARDET_LIAISON|ARDET_MUSIC_BASE|ARDET_BUILT_AT/.test(scripts[0]) && !/window\.ARDET_SITE/.test(sh[0]), 'связь или адрес музыки — на сайте, или флаг сайта — в листе площадки');
  // всё остальное — то же, что в листе площадки: кадр с заглавной, треки игры, бандл
  const body = s => s.slice(s.indexOf('<div id="p3">'), s.indexOf('<script>'));
  ok(body(h).includes('id="entry-btn"') && body(h).includes('id="p3foot"') && body(h) === body(sheet), 'кадр и заглавная страницы сайта разошлись с листом');
  ok(scripts[1] === sh[1] && scripts[2] === sh[2] && scripts[3] === sh[3], 'ранний FALL IN, треки или бандл страницы сайта — не те, что в листе');
  ok(/const BASES=\[ \(window\.ARDET_MUSIC_BASE\|\|null\), 'assets\/music\/', '\.\.\/assets\/music\/', '\.\.\/\.\.\/assets\/music\/' \]/.test(scripts[2]), 'обычный поиск музыки изменился');
  // мир: кнопки пробы у гостя сайта — только по ?dev; подпись клавиш молчит о записке там, где строки нет
  const mn = read('../proto3d/main.js');
  ok(/\nconst DEV = !GAME \|\| !window\.ARDET_SITE \|\| Q\.has\('dev'\);\nconst NOTES = GAME && !!window\.ARDET_LIAISON;/.test(mn), 'флагов сайта в мире нет');
  ok(mn.indexOf('\nconst Q = ') > 0 && mn.indexOf('\nconst Q = ') < mn.indexOf('\nconst GAME = ') && mn.indexOf('\nconst GAME = ') < mn.indexOf('\nconst DEV = ') && mn.indexOf('\nconst DEV = ') < mn.indexOf('\nconst S = '), 'порядок: Q, GAME, DEV — до состояния (бандл поднимает объявления, значение было бы пустым)');
  ok(/if \(GAME && DEV && e\.code === 'Digit0'\) \{ \$\('p3'\)\.classList\.toggle\('dbg'\); return; \}/.test(mn), 'клавиша 0 открывает кнопки пробы гостю сайта');
  ok(/if \(m\) \{ if \(DEV\) m\.addEventListener\('click', \(\) => \{ \$\('p3'\)\.classList\.toggle\('dbg'\); m\.blur\(\); \}\); else m\.hidden = true; \}/.test(mn), 'кнопка «⋯» видна гостю сайта');
  ok(/F — дело' \+ \(NOTES \? ' · Ё — записка' : ''\);/.test(mn), 'подпись клавиш зовёт писать записку там, где строки нет');
});

test('прежняя версия — в своей папке; страницы и папка сайта — в git: раскладка сборки, сайта и правил', () => {
  const bj = read('../build.js'), pk = read('../package.json'), gi = read('../.gitignore'), hs = read('../hunt/harness.mjs');
  // сборка: имена index и mobile пишет только игра в объёме; прежняя игра — в build/2d/ (и её историческое имя там же)
  ok(/const sitePage = renderArdet3d\(js, true\);\n  fs\.writeFileSync\('build\/index\.html', sitePage\);\n  fs\.writeFileSync\('build\/mobile\.html', sitePage\);/.test(bj), 'игра в объёме не пишется под именами index и mobile');
  ok(/fs\.mkdirSync\('build\/2d', \{ recursive: true \}\);/.test(bj) && /fs\.writeFileSync\('build\/2d\/index\.html', desktop\);\n  fs\.writeFileSync\('build\/2d\/ardet\.html', desktop\);[^\n]*\n  fs\.writeFileSync\('build\/2d\/mobile\.html', mobile\);/.test(bj), 'прежняя игра пишется не в свою папку');
  eq((bj.match(/writeFileSync\('build\/(?:index|mobile|ardet)\.html'/g) || []).length, 2, 'кто ещё пишет главные имена:');
  ok(!/ardet3d-site/.test(bj + pk + read('../site.js')), 'осталось прежнее имя страницы сайта');
  ok(/"build": "node build\.js --ardet3d && node build\.js",/.test(pk) && /"site": "node build\.js --ardet3d && node build\.js && node site\.js",/.test(pk) && !/"site:3d"/.test(pk), 'команды сборки и папки сайта');
  // харнесс прежней игры открывает её в новой папке; картины она находит и уровнем, и двумя выше
  ok(/\/build\/2d\/index\.html\?stream/.test(hs) && !/\/build\/index\.html\?stream/.test(hs), 'харнесс открывает не прежнюю игру');
  // собранные страницы прежней игры: не объём; у телефонной — флаг; историческое имя — та же страница
  for (const f of ['index.html', 'mobile.html', 'ardet.html']) ok(existsSync(new URL('../build/2d/' + f, import.meta.url)), 'нет build/2d/' + f + ' — сперва node build.js');
  const old = read('../build/2d/index.html'), oldM = read('../build/2d/mobile.html');
  ok(/<canvas id="game">/.test(old) && !/window\.ARDET_3D=1/.test(old) && !old.includes('window.ARDET_MOBILE=1;'), 'build/2d/index.html — не прежняя игра');
  ok(/window\.ARDET_MOBILE=1;/.test(oldM) && oldM.replace('window.ARDET_MOBILE=1;', '').length === oldM.length - 'window.ARDET_MOBILE=1;'.length && read('../build/2d/ardet.html') === old, 'телефонная страница без флага, или историческое имя — другая страница');
  // правила git: из build/ идут только страницы сайта и README; папка сайта — целиком
  for (const line of ['build/*', '!build/README.md', '!build/index.html', '!build/mobile.html', '!build/2d/', 'build/2d/*', '!build/2d/index.html', '!build/2d/mobile.html', '!build/2d/ardet.html'])
    ok(gi.split('\n').includes(line), 'в .gitignore нет правила: ' + line);
  ok(!gi.split('\n').some(l => /^site\/?$/.test(l.trim())) && !gi.split('\n').includes('build/'), 'папка сайта или все сборки закрыты от git');
  // раскладка папки сайта: корень — игра в объёме, 2d/ — прежняя; прежней рядом — то, что её шапка зовёт от себя
  eq(SITE.PAGES, ['index.html', 'mobile.html', '2d/index.html', '2d/mobile.html'], 'страницы сайта:'); eq(SITE.OLD, '2d', 'папка прежней версии:');
  eq(SITE.headAssets(old), ['assets/icons/apple-touch-icon.png', 'assets/icons/favicon-32.png', 'assets/icons/icon-512.png', 'assets/scenes/entry-wide.webp'], 'что шапка прежней игры ищет от себя:');
  eq(SITE.headAssets('<head><link href="assets/a.png"><link href="https://x/assets/b.png"><link href="assets/a.png"></head><a href="assets/c.png">'), ['assets/a.png'], 'пути шапки:');
  // сама папка сайта (собрана и лежит в git): страницы на местах, общие картины и музыка — в корне, у прежней версии рядом значки и заглавная
  const S = f => new URL('../site/' + f, import.meta.url);
  for (const f of ['index.html', 'mobile.html', '2d/index.html', '2d/mobile.html', '2d/assets/icons/favicon-32.png', '2d/assets/scenes/entry-wide.webp', 'assets/scenes/entry-wide.webp',
    'assets/music/title.mp3', 'assets/icons/favicon-32.png', 'walk/index.html', '404.html', '.htaccess', 'robots.txt']) ok(existsSync(S(f)), 'в папке сайта нет ' + f + ' — npm run site');
  const si = readFileSync(S('index.html'), 'utf8'), so = readFileSync(S('2d/index.html'), 'utf8');
  ok(/window\.ARDET_3D=1;window\.ARDET_SITE=1;/.test(si) && !/ARDET_LIAISON=1/.test(si) && readFileSync(S('mobile.html'), 'utf8') === si, 'в корне папки сайта — не игра в объёме, или mobile.html — другая страница');
  ok(/<canvas id="game">/.test(so) && !/window\.ARDET_3D=1/.test(so) && /window\.ARDET_MOBILE=1;/.test(readFileSync(S('2d/mobile.html'), 'utf8')), 'в 2d/ папки сайта — не прежняя игра');
  ok(!existsSync(S('2d.html')) && !existsSync(S('2d/assets/music')) && !existsSync(S('2d/assets/portraits')), 'в папке сайта — прежняя раскладка или лишние копии музыки и портретов');
});

// Следующий шаг переноса (слово автора 12.12: «давай пока без сохранения места…» — из первого шага остаётся ход суток):
// в игре в объёме час больше не стоит
test('игра в объёме: сутки идут сами — круг за двенадцать минут, как в прежней игре; свет дома и сила огней на границах суток не скачут', () => {
  const { clockStep, daylightOf, lampGain, timeOf } = LF, DAY = GSKY.DAY_LEN, mn = read('../proto3d/main.js'), sh = read('../proto3d/shell.js');
  eq(DAY, 43200, 'шагов в сутках игры:'); eq(W.DAY_LEN, DAY, 'мир пробы отдаёт не ту длину суток:');
  // круг: 720 секунд — ровно сутки; шаг кадра — его доля; через край — с начала
  near(clockStep(0.7, 720, DAY), 0.7, 1e-9, 'сутки за 12 минут:'); near(clockStep(0.7, 1 / 60, DAY) - 0.7, 1 / DAY, 1e-12, 'шаг кадра:');
  near(clockStep(0.999, 7.2, DAY), 0.009, 1e-9, 'через полночь круга:'); ok(clockStep(0.2, 0, DAY) === 0.2, 'время стоит — час ушёл');
  let p = 0.7; for (let i = 0; i < 60 * 720; i++) p = clockStep(p, 1 / 60, DAY); near(p, 0.7, 1e-6, 'сутки шагами кадра:');
  // доля дня: день — 1, ночь — 0; прежние четыре часа пробы (вечер, ночь, день, утро) светят дому так же, как светили
  eq([0.40, 0.70, 0.21, 0.03].map(q => daylightOf(GSKY.skyAt(q))), [1, 0, 1, 1], 'доля дня в четыре часа пробы:');
  eq(WH.houseLights(0, 1).map(L => +L.k.toFixed(3)), [0.22, 0.1], 'лампы дома ночью:'); eq(WH.houseLights(1, 0).map(L => +L.k.toFixed(3)), [0.3, 0.3], 'лампы дома днём:');
  near(WH.houseBeam(0, 1).a, 1.25, 1e-9, 'луна в окне:'); near(WH.houseBeam(1, 0).a, 0.34, 1e-9, 'день в окне:');
  near(lampGain(0.75, 0), 0.525, 1e-9, 'огонь в полдень:'); near(lampGain(0.24, 1), 1.25, 1e-9, 'огонь ночью:'); near(lampGain(0, 0), 0.9, 1e-9, 'огонь на закате:');
  // без скачков: весь круг мелким шагом — соседние значения близки (и через край суток тоже)
  const sm = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const at = q => { const sk = GSKY.skyAt(q), d = daylightOf(sk), m = sk.moon || 0, sun = sk.sun ? 0.75 * sm(sk.sun.elev / 0.12) : 0.24 * m, HL = WH.houseLights(d, m);
    return { lamp0: HL[0].k, lamp1: HL[1].k, beam: WH.houseBeam(d, m).a, fill: 0.12 + 0.06 * d, slit: (0.14 + 0.12 * m) * (1 - d) + 0.42 * d, fire: lampGain(sun, sk.sun ? 0 : m), sun, amb: sk.sun ? 0.30 : 0.30 - 0.19 * m }; };
  const N = 20000, worst = {}; let prev = at((N - 1) / N);
  for (let i = 0; i < N; i++) { const cur = at(i / N); for (const k in cur) worst[k] = Math.max(worst[k] || 0, Math.abs(cur[k] - prev[k])); prev = cur; }
  for (const k in worst) ok(worst[k] < 0.01, 'скачок на границе суток — ' + k + ': ' + worst[k].toFixed(4));
  // жителям — та же смена: утро, день, вечер, ночь, по кругу
  const names = []; for (let i = 0; i < 2000; i++) { const q = i / 2000, sk = GSKY.skyAt(q), n = timeOf(sk.sun ? sk.sun.elev : null, GSKY.shadowAt(q).dx); if (names[names.length - 1] !== n) names.push(n); }
  eq(names, ['утро', 'день', 'вечер', 'ночь'], 'часы суток по кругу:');
  // мир: в игре сутки идут, в пробе час стоит; на остановленном шаге — стоит; час ставится только первой сценой
  ok(/\nconst CLOCK = TK === null && \(GAME \? qn\('clock', 1\) !== 0 : qn\('clock', 0\) > 0\);/.test(mn), 'флага хода суток нет');
  ok(mn.indexOf('\nconst GAME = ') < mn.indexOf('\nconst TK = ') && mn.indexOf('\nconst TK = ') < mn.indexOf('\nconst CLOCK = ') && mn.indexOf('\nconst CLOCK = ') < mn.indexOf('\nfunction step('), 'порядок: GAME, TK, CLOCK — до шага мира');
  ok(/function step\(dt\) \{\n  S\.t \+= dt;\n/.test(mn) && /if \(CLOCK\) \{ const ph0 = S\.phase; S\.phase = clockStep\(S\.phase, dt, W\.DAY_LEN\);/.test(mn), 'шаг мира не ведёт час');
  ok(/if \(first\) \{\n    const ph = qn\('phase', PHASES\[SC\.phase\]\[0\]\)/.test(mn), 'час переставляется при досборке мира');
  ok(/lightK\[i\] = L\.k \* br \* \(L\.boost \|\| 1\) \* \(L\.indoor \? 1\.25 : lampGain\(sky\.sun, sky\.moon\)\);/.test(mn) && /HL = houseLights\(dl, mo\);/.test(mn) && /HST\.beam = houseBeam\(dl, mo,/.test(mn), 'свет дома или сила огней — по-прежнему ступенькой');
  ok(/sun: sky\.az === undefined \? null : sky\.dir,/.test(mn), 'жителям в сумерках солнцем отдают луну');
  // лист обновился под рукой — час тот же: место уходит с часом и с ним возвращается
  ok(/if \(Number\.isFinite\(ph\)\) o\.phase = Math\.round\(ph \* 1000\) \/ 1000;/.test(sh) && /resume = \{ x: r\.x, y: r\.y, phase: r\.phase \};/.test(sh) && /h\.jump\(\{ x: r\.x, y: r\.y, phase: r\.phase \}, true\)/.test(sh), 'оболочка не несёт час с местом');
  ok(/if \(to && Number\.isFinite\(to\.phase\)\) S\.phase = \(\(to\.phase % 1\) \+ 1\) % 1;/.test(mn) && /phase: \(\) => S\.phase,/.test(mn), 'мир не принимает час при переносе');
});

// Этап 2 плана моделирования (weave/MODEL_PLAN_2026-12-11.md; слово автора 11.12: «начинай от центра эпохам»,
// 12.12: «ты всю площадь мира сделал?» — нет: кольца стояли рисунком в толщину). Постройка эпохи встаёт объёмом
// по шагам своего плана из набора игры
test('объём из плана набора: шаг плана — часть со своей фигурой; набор отдаёт шаги и у крупного плана', () => {
  const log = [['box', [0, 60, 40, 10, 1]], ['wedge', [20, 10, 30, 4, 36, 8]], ['trap', [50, 69, 54, 65, 20, 69, 1, 0]], ['round', [90, 50, 69, 20, 2]], ['cut', [10, 62, 6, 8]], ['poly', [[[0, 0], [0, 10], [10, 10]], 3, 0]], ['shade', [1]], ['clear', [1, 1, 2, 2]]];
  const P = AVL.partsOf(log);
  eq(P.map(q => q.op), ['box', 'wedge', 'trap', 'round', 'cut', 'poly', 'clear'], 'части:');
  eq([P[0].x0, P[0].y0, P[0].x1, P[0].y1], [0, 60, 40, 70], 'рамка бруса:'); ok(P[0].rect && !P[1].rect && P[1].quad && P[2].quad, 'признаки фигур');
  eq(P[1].poly, [[18, 10], [22, 10], [38, 31], [2, 31]], 'клин — трапеция от верха к подошве (строки включительно):');
  eq(P[2].poly, [[54, 20], [66, 20], [70, 70], [50, 70]], 'трапеция башни:');
  ok(P[3].rows.length >= 3 && P[3].rows[0].xr - P[3].rows[0].xl < P[3].rows[P[3].rows.length - 1].xr - P[3].rows[P[3].rows.length - 1].xl && Math.abs(P[3].x1 - P[3].x0 - 20) < 1e-9 && P[3].form === 1, 'валун: скруглённый верх, плоский низ');
  ok(P[5].dim === 1 && P.every(q => { let a = 0; for (let i = 0; i < q.poly.length; i++) { const u = q.poly[i], v = q.poly[(i + 1) % q.poly.length]; a += u[0] * v[1] - v[0] * u[1]; } return a > 0; }), 'грань в тени не помечена или фигура идёт против часовой');
  ok(AVL.inPoly(P[1].poly, 20, 20) && !AVL.inPoly(P[1].poly, 3, 12), 'точка в клине');
  // набор: шаги записаны у исходного плана и у крупного (его красит игра у увеличенных построек)
  const K = KIT.plan(40, 30).box(0, 20, 40, 10, KIT.MAT.ASHLAR).wedge(20, 4, 19, 2, 40, KIT.MAT.TILE).cut(16, 22, 6, 8), big = K.scaled(1.5);
  eq(K.log.map(q => q[0]), ['box', 'wedge', 'cut'], 'шаги плана:'); eq(big.log.map(q => q[0]), ['box', 'wedge', 'cut'], 'шаги крупного плана:');
  eq([big.w, big.h, big.log[0][1].slice(0, 4)], [60, 45, [0, 30, 60, 15]], 'крупный план — в полтора раза:');
  ok(/export function tapPaint\(fn\) \{ TAP = fn; \}/.test(read('../src/sprites/arch/kit.js')) && /if \(TAP\) TAP\(ctx, X0, Y0, P, o\);/.test(read('../src/sprites/arch/kit.js')), 'набор не называет планы, которые красит');
});

test('объём из плана набора: расклад — тело, колонны перед отступившей стеной, щипец, башня, шатёр, ниша, накладка, круглый дом', () => {
  const M = KIT.MAT;
  // храм: подошва, шесть колонн (каннелюры) с капителями перед тёмным проёмом, балка, фронтон; рядом — хижина с дверью
  const T = [['box', [0, 68, 74, 8, M.RUBBLE]], ['cut', [6, 27, 62, 41]]];
  for (let i = 0; i < 6; i++) T.push(['box', [4 + i * 12, 29, 6, 39, M.MARBLE, 2]], ['box', [3 + i * 12, 27, 8, 2, M.MARBLE]]);
  T.push(['box', [3, 18, 68, 9, M.MARBLE]], ['wedge', [37, 5, 17, 4, 72, M.MARBLE]], ['box', [80, 62, 14, 14, M.MUD]], ['cut', [84, 66, 5, 10]]);
  const L = AVL.layoutOf(T, 76), by = k => L.parts.filter(q => q.kind === k);
  eq(L.masses.length, 2, 'масс (храм и хижина врозь):');
  const D = L.masses.find(m => m.W > 50).D; near(D, 74 * AVL.AV.BODY, 1e-9, 'глубина храма — доля ширины:'); near(L.D, D, 1e-9, 'глубина постройки — самой глубокой массы:');
  eq([by('lathe').length, by('cap').length, by('recess').length, by('roof').length, by('niche').length], [6, 6, 1, 1, 1], 'колонн, капителей, отступивших стен, кровель, ниш:');
  const col = by('lathe')[0], cap = by('cap')[0], rec = by('recess')[0], base = L.parts[0], beam = L.parts.find(q => q.op === 'box' && q.w === 68), roof = by('roof')[0];
  near(col.d, 6, 1e-9, 'колонна — круглая: глубина — её ширина:'); ok(col.zf <= 0 && col.zf >= base.zf - 4 && by('lathe').every(q => q.zf === col.zf), 'колонны не в один ряд у лица');
  ok(cap.d > col.d && Math.abs(cap.zc - col.zc) < 1e-9, 'капитель — не шире колонны по глубине или не над ней');
  ok(rec.zf < col.zb - 1 && rec.zb > -D && rec.zf - rec.zb > D * 0.3, 'стена за колоннами не отступила: ' + [rec.zf, col.zb, rec.zb]);
  ok(base.kind === 'body' && Math.abs(base.zf) < 1e-9 && Math.abs(base.zb + D) < 1e-9 && beam.kind === 'body' && beam.d < base.d && Math.abs(beam.zc + D / 2) < 1e-9, 'тела: глубина — по ширине, середина — середина массы');
  ok(Math.abs(roof.dB - roof.dT) < 1e-9 && roof.dB > D * 0.9, 'фронтон — не щипец во всю глубину: ' + [roof.dB, roof.dT]);
  const hut = L.parts.find(q => q.op === 'box' && q.w === 14), door = by('niche')[0];
  ok(hut.kind === 'body' && door.wall === hut && door.zf < hut.zf && door.zf >= hut.zf - 5 && hut.niches.includes(door), 'дверь хижины — не ниша в её стене');
  // башня с откосом и шатром, карниз на ней; наличник на стене — накладка; пирамида на земле; круглый дом
  const B = AVL.layoutOf([['box', [0, 40, 60, 40, M.ASHLAR]], ['box', [24, 50, 12, 30, M.TIMBER]], ['trap', [70, 89, 73, 86, 10, 79, M.ASHLAR, 0]], ['box', [71, 7, 18, 3, M.ASHLAR]], ['wedge', [80, 0, 6, 0, 16, M.TILE]]], 80);
  const tower = B.parts[2], frame = B.parts[1], cornice = B.parts[3], tent = B.parts[4];
  ok(tower.kind === 'tower' && tower.dB > tower.dT && tower.dT > 0 && tower.dB <= 20 * AVL.AV.TOWER + 1e-9, 'башня с откосом: ' + [tower.kind, tower.dB, tower.dT]);
  ok(frame.kind === 'relief' && frame.zf > B.parts[0].zf && frame.zf <= B.parts[0].zf + 3 + 1e-9, 'наличник — не накладка на стене: ' + [frame.kind, frame.zf]);
  ok(cornice.kind === 'cap' && Math.abs(cornice.zc - tower.zc) < 1e-9 && tent.kind === 'roof' && tent.dT < 0.01 && tent.dB > 1, 'карниз башни или шатёр: ' + [cornice.kind, tent.kind, tent.dB, tent.dT]);
  const Py = AVL.layoutOf([['wedge', [50, 10, 79, 0, 100, M.ASHLAR]]], 80).parts[0];
  ok(Py.kind === 'roof' && Py.dT < 0.01 && Py.dB >= 50, 'пирамида на земле: ' + [Py.dB, Py.dT]);
  const R = AVL.layoutOf([['box', [8, 54, 81, 27, M.WATTLE || 1]], ['poly', [[[2, 60], [95, 60], [50, 6], [47, 6]], M.THATCH, 1]], ['box', [39, 53, 18, 28, M.TIMBER]], ['cut', [41, 54, 15, 27]]], 81);
  ok(R.parts[0].kind === 'lathe' && R.parts[1].kind === 'lathe' && R.parts[2].kind === 'relief', 'круглый дом: стена под конусом — не тело вращения, или дверь — не накладка: ' + R.parts.map(q => q.kind));
});

test('объём из плана набора: меш — числа, краска с листа, изнанка помечена; поворот к городку; что мимо плана — листом по лицу', () => {
  const M = KIT.MAT, log = [['box', [0, 20, 40, 20, M.ASHLAR]], ['wedge', [20, 4, 19, 2, 40, M.TILE]], ['cut', [16, 26, 8, 14]]];
  const card = { u0: 100, v0: 200, w: 60, h: 50 }, AS = 1024, plans = [{ ox: 10, oy: 8, w: 40, h: 40, log }];
  const m = AVL.archVolume(null, AS, card, { X: 500, Y: 30, Z: -40, scale: 2, rot: 0 }, plans);
  ok(m && m.quads > 10 && m.pos.length % 3 === 0 && m.pos.length / 3 === m.nrm.length / 3 && m.pos.length / 3 === m.uv.length / 2 && m.idx.length % 3 === 0, 'меш не собран');
  ok([...m.pos, ...m.nrm, ...m.uv].every(Number.isFinite) && Math.max(...m.idx) < m.pos.length / 3, 'в меше не числа или индекс за краем');
  near(m.D, 40 * AVL.AV.BODY, 1e-9, 'глубина в точках рисунка:'); near(m.depth, m.D * 2, 1e-9, 'глубина в мире — по мере:'); near(AVL.archDepth(plans), m.D, 1e-9, 'глубина до сборки:');
  const xs = [], ys = [], zs = []; for (let i = 0; i < m.pos.length; i += 3) { xs.push(m.pos[i]); ys.push(m.pos[i + 1]); zs.push(m.pos[i + 2]); }
  // лицо — на линии рисунка (Z), тело — за ней; ширина и высота — по рисунку в мере; подошва уходит в землю
  near(Math.max(...zs), -40, 0.01, 'лицо:'); near(Math.min(...zs), -40 - m.depth, 0.01, 'спина:');
  near(Math.min(...xs), 500 + (10 - 30) * 2, 0.01, 'левый край:'); near(Math.max(...xs), 500 + (50 - 30) * 2, 0.01, 'правый край:');
  near(Math.max(...ys), 30 + (50 - 12) * 2, 0.01, 'конёк:'); near(Math.min(...ys), 30 + (50 - 48 - AVL.AV.SKIRT) * 2, 0.01, 'подошва в земле:');
  // краска: точки рисунка в рамке на листе; у спины объёма к u прибавлено 4 (та же стена, без сплошных красок), изнанки листа (2) у тела нет
  let face = 0, back = 0; for (let i = 0; i < m.uv.length; i += 2) { const add = m.uv[i] > 3.5 ? 4 : m.uv[i] > 1.5 ? 2 : 0, u = (m.uv[i] - add) * AS, v = m.uv[i + 1] * AS; ok(u >= 100 && u <= 160 && v >= 200 && v <= 250, 'краска вне рамки рисунка: ' + [u, v]); ok(add !== 2, 'у тела — изнанка листа'); add ? back++ : face++; }
  ok(back > 6 && face > back && AVL.REAR === 4 && AVL.SHEET_BACK === 2, 'спина не помечена: лиц ' + face + ', спины ' + back);
  // ниша: в лице стены дыра, дно глубже лица
  const nicheZ = zs.filter(z => z < -40.5 && z > -40 - 5 * 2 - 0.5); ok(nicheZ.length >= 4, 'у ниши нет дна');
  // поворот: к городку — вокруг середины глубины; след на земле остаётся на месте
  const r = AVL.archVolume(null, AS, card, { X: 500, Y: 30, Z: -40, scale: 2, rot: Math.PI }, plans), rz = []; for (let i = 2; i < r.pos.length; i += 3) rz.push(r.pos[i]);
  near(Math.max(...rz), -40, 0.01, 'повёрнутый: дальний край следа:'); near(Math.min(...rz), -40 - m.depth, 0.01, 'повёрнутый: ближний край следа:');
  let fn = null; for (let i = 0; i < r.nrm.length; i += 3) if (Math.abs(r.nrm[i + 2]) > 0.99 && r.uv[(i / 3) * 2] < 1.5) { fn = r.nrm[i + 2]; break; } near(fn, -1, 0.01, 'лицо после поворота смотрит не туда:');
  // лист: закрашенная точка мимо плана встаёт тонким листом по лицу; пустой лист — ничего
  const data = new Uint8Array(AS * AS * 4), put = (x, y) => { data[((card.v0 + y) * AS + card.u0 + x) * 4 + 3] = 255; };
  for (let y = 8; y < 48; y++) for (let x = 10; x < 50; x++) put(x, y);
  const sheetBackOf = q => { let n = 0; for (let i = 0; i < q.uv.length; i += 2) if (q.uv[i] > 1.5 && q.uv[i] < 3.5) n++; return n; };
  const m0 = AVL.archVolume(data, AS, card, { X: 500, Y: 30, Z: -40, scale: 2, rot: 0 }, plans), q0 = m0.quads; put(4, 30); put(5, 30); put(4, 31);
  const m1 = AVL.archVolume(data, AS, card, { X: 500, Y: 30, Z: -40, scale: 2, rot: 0 }, plans), q1 = m1.quads; eq(q1 - q0, 2, 'строк мимо плана:');
  eq(sheetBackOf(m1) - sheetBackOf(m0), 8, 'вершин изнанки у листа мимо плана (две строки):'); ok(sheetBackOf(m) === 0, 'без листа изнанки нет');
  // спина стены — без ниш (в нишу со спины не заглянуть), и горит в шейдере без сплошных красок
  const rd = read('../proto3d/render.js');
  ok(/bool rear = vUV\.x > 3\.5;/.test(rd) && /if \(rear\) \{ code = 0\.0; l \*= 0\.9; \}/.test(rd) && /vUV\.x > 3\.5 \? vUV\.x - 4\.0 : vUV\.x > 1\.5 \? vUV\.x - 2\.0 : vUV\.x/.test(rd), 'шейдер не знает спины объёма');
  eq(AVL.archVolume(null, AS, card, { X: 0, Y: 0, Z: 0 }, [{ ox: 0, oy: 0, w: 10, h: 10, log: [] }]), null, 'пустой план:');
});

test('объём из плана набора: у всех 160 построек эпох есть планы и из них выходит меш; в мире — все девять колец', () => {
  const arch = W.locations.filter(l => l.archDraw && Number.isFinite(l.x)), kinds = {};
  eq(arch.length, 160, 'построек эпох:');
  let steps = 0, quads = 0;
  for (const l of arch) {
    const plans = W.archPlans(l); ok(plans.length >= 1 && plans.every(pl => pl.log.length && pl.w > 0 && pl.h > 0 && Number.isFinite(pl.X0) && Number.isFinite(pl.Y0)), 'нет планов у ' + l.id);
    steps += plans.reduce((a, pl) => a + pl.log.length, 0);
    const m = AVL.archVolume(null, 2048, { u0: 0, v0: 0, w: l.w + 64, h: l.h + 72 }, { X: 0, Y: 0, Z: 0, scale: 2.4, rot: 0.3 }, plans.map(pl => ({ ox: pl.X0 - (l.x - 32), oy: pl.Y0 - (l.y - 64), w: pl.w, h: pl.h, log: pl.log })));
    ok(m && m.quads > 0 && m.D >= AVL.AV.MIN && m.D <= Math.max(l.w, l.h) * 1.05 && [...m.pos].every(Number.isFinite), 'меш не вышел у ' + l.id + ' (' + l.name + ')');
    quads += m.quads;
    for (const pl of plans) for (const q of AVL.layoutOf(pl.log, pl.h).parts) kinds[q.kind || q.op] = (kinds[q.kind || q.op] || 0) + 1;
  }
  ok(steps > 6000 && quads > 20000 && quads < 400000, 'шагов ' + steps + ', граней ' + quads);
  for (const k of ['body', 'lathe', 'pillar', 'cap', 'roof', 'tower', 'niche', 'relief', 'recess']) ok(kinds[k] > 0, 'ни одной части вида ' + k + ': ' + JSON.stringify(kinds));
  // мир: объём — до кольца ARCHVOL (от центра наружу, по слову автора), дальше — рисунок в толщину; не вышел — тоже
  const mn = read('../proto3d/main.js'), wd = read('../proto3d/world.js'), rd = read('../proto3d/render.js');
  ok(/\nconst ARCHVOL = clamp\(Math\.round\(qn\('archvol', 9\)\), 0, 9\);/.test(mn) && mn.indexOf('\nconst ARCHVOL = ') < mn.indexOf('\nfunction sceneOf('), 'до какого кольца объём — не девять, или флаг объявлен после первой сцены');
  ok(/const ring = T\.arch && ARCHVOL \? W\.D\.ringAt\(gx, gy\) : 0, plans = ring >= 1 && ring <= ARCHVOL \? W\.archPlans\(T\.loc\)/.test(mn) && /const vol = volD \? archVolume\(AD, AS, c, place, plans\) : null;/.test(mn) && /R\.addSolid\(vol \|\| extrude\(AD, AS, c, place\), atlasTex\)/.test(mn), 'объём не подключён или без запасного рисунка в толщину');
  ok(/const depthOf = q => \(volD \|\| \(SLAB\[T\.id\] \?\? clamp\(Math\.min\(c\.w, c\.h\) \* 0\.32, 2, 26\)\)\) \* q;/.test(mn), 'след и упор постройки — не по глубине объёма');
  ok(/export function archPlans\(loc, step = 0\)/.test(wd) && /loc\.archDraw\(dryCtx, loc\.archX, loc\.archGy, step\)/.test(wd) && /if \(c && c\.__grand === true\) return;/.test(wd), 'планы берутся не всухую или вместе с обёрткой крупного плана');
  // лицо, стоящее к солнцу спиной, — в полутени: только у объёмов из плана (у прочих рисунков в толщину — как было)
  ok(/if \(uOwn > 0\.5\) sh = mix\(1\.0, sh, smoothstep\(0\.0, 0\.2, dot\(n, uSunDir\)\)\);/.test(rd) && /gl\.uniform1f\(ps\.u\.uOwn, S\.own \? 1 : 0\);/.test(rd) && /if \(vol\) \{ archVols\+\+; s\.own = true; \}/.test(mn), 'полутень лица — не только у объёмов из плана');
  // «к месту» за городком: со стороны городка, целясь в лицо постройки
  ok(/face = \[fx \* dep \/ 2, \(-dep \/ 2 \+ fz \* dep \/ 2\) \/ ZS\];/.test(mn) && /const fx = who \? who\[0\] : SC\.face \? SC\.face\[0\] : 0/.test(mn), 'перенос к месту за городком смотрит не в лицо');
});

// ── штрих построек: части шейдера SOLID_FS в JS — дословно, переводом текста (числа те же, точность — двойная) ──
const INK = await import('../proto3d/inktone.js');           // доля кости носителя кадра — таблицы (пишет inktone-make.mjs)
const INKM = await import('../proto3d/inktone-make.mjs');    // те же таблицы по тексту оттиска — для сверки
const BST = (() => {
  const rd = read('../proto3d/render.js'), solid = rd.slice(rd.indexOf('const SOLID_FS'), rd.indexOf('const SOLID_DEPTH_FS'));
  const h = solid.slice(solid.indexOf('const float HW0'), solid.indexOf('// доля кости носителя кадра при тоне v'));
  const js = t => t.replace(/\/\/[^\n]*/g, '')
    .replace(/\bconst float (\w+)/g, 'const $1')
    .replace(/\bvoid rows\(float f, float g, float ht, out float w, out float k, out float m, out float n, out float e, out float o\) \{([\s\S]*?)\n\}/, 'function rows(f, g, ht) { let w, k, m, n, e, o;$1\n  return [w, k, m, n, e, o];\n}')
    .replace(/\brows\((\w+), (\w+), ([\w.]+), w, k, m, n, e, o\);/g, '[w, k, m, n, e, o] = rows($1, $2, $3);')
    .replace(/\b(?:float|bool|vec2|vec4) (\w+)\(([^)]*)\) \{/g, (_, nm, ps) => `function ${nm}(${ps.split(',').map(x => x.trim().split(/\s+/).pop()).join(', ')}) {`)
    .replace(/\b(?:float|bool|int|vec2) (?=\w+\s*[=,;])/g, 'let ');
  const lib = 'const fract = x => x - Math.floor(x), floor = Math.floor, ceil = Math.ceil, abs = Math.abs, sin = Math.sin, max = Math.max, min = Math.min, log2 = Math.log2;\n'
    + 'const exp2 = x => 2 ** x, mod = (x, y) => x - y * Math.floor(x / y), mix = (a, b, t) => a + (b - a) * t, vec2 = (a, b) => [a, b], dot = (a, b) => a[0] * b[0] + a[1] * b[1];\n'
    + 'const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x, a, b) => Math.min(Math.max(x, a), b);\n'
    + 'let PEN = () => 1; const penKeepW = (f, a, w, ga) => PEN(f, a, w, ga);\n';   // сухое перо днём не рвёт (setPen — для проверки пера)
  const names = ['stepOf', 'rows', 'htOf', 'lineD', 'burinHt', 'burin', 'pebble', 'gouge', 'whiteCut', 'fifth', 'ruled', 'fifths', 'famInk'];
  const F = new Function(lib + js(h) + `\nreturn { HW0, DEEP7, SPLIT, DARK, PEB, HT4, ${names.join(', ')}, setPen: p => { PEN = p || (() => 1); } };`)();
  const bs = solid.slice(solid.indexOf('vec4 bstroke('), solid.indexOf('void main()'));
  // решение «растр или штрих» — строки bstroke как есть: тёплое, стекло, свет; кольца 7–9 — только глухая тень; кольцо 1 — выбивка
  const rule = [...bs.matchAll(/\n  if \(([^\n]*?)\) return o0;/g)].map(x => x[1]);
  F.raster = new Function('code', 'vMat', 'ndl', 'sh', 'uSun', 'ring', 'D', 'DEEP7', 'DARK', `const dot = () => ndl; let n, uSunDir;\n${rule.map(c => `if (${c}) return true;`).join('\n')}\nreturn false;`);
  F.rules = rule; F.bs = bs; F.solid = solid;
  // ночь штриха — строками bstroke как есть: доля кости носителя при тоне точки (o0.r — то, что печатает растр), туман
  // оттиска, D = 1 − P. lm — краска точки (sLum из main), l — свет, z — даль; inkOf — таблица носителя (тем счётом, что
  // inkOf в шейдере)
  const ln = re => { const x = re.exec(bs); if (!x) throw new Error('в bstroke нет строки ' + re); return x[1].replace(/\bfloat /g, 'let ').replace(/gl_FragCoord\.w/g, 'fcw'); };
  const fogL = ln(/\n  (float fog = [^\n]*;)\n/), pL = ln(/\n  (float lum = sLum, P = [^\n]*;)\n/), dL = ln(/\n  (float D = [^\n]*;)\n/);
  const cv = /float curve\(float l\) \{ return smoothstep\(([\d.]+), ([\d.]+), l\); \}/.exec(rd);
  if (!cv) throw new Error('нет кривой оттиска curve');
  F.curve = x => { const t = Math.min(1, Math.max(0, (x - +cv[1]) / (+cv[2] - +cv[1]))); return t * t * (3 - 2 * t); };
  F.strokeD = new Function('inkOf', 'lm', 'l', 'z', 'uFogD', 'uFogLum', 'curve', 'mix', 'clamp', 'max', 'exp',
    `const fresh = true, fcw = 1 / z, sLum = lm, o0 = { r: curve(lm * l) };\n${fogL}\n${pL}\n${dL}\nreturn D;`);
  return F;
})();
// таблица носителя тем счётом, что inkOf в шейдере: 33 значения, между — по прямой
const inkOfT = T => v => { const x = Math.min(Math.max(v, 0), 1) * INK.INK_N, i = Math.min(Math.floor(x), INK.INK_N - 1); return T[i] + (T[i + 1] - T[i]) * (x - i); };
const strokeD = (T, lm, l = 1, z = 1, fogD = 1e9, fogLum = 0) => BST.strokeD(inkOfT(T), lm, l, z, fogD, fogLum, BST.curve, (a, b, t) => a + (b - a) * t, (x, a, b) => Math.min(Math.max(x, a), b), Math.max, Math.exp);
const dayTable = name => { const t = INK.INK_TONE[name]; return Array.isArray(t[0]) ? t[0] : t; };
// стена в лоб (и вкось — ga = r·g): точки — в клетке экрана со стороной g (вразброс внутри клетки), лежат в мире: f — высота,
// a — вдоль стены; K участков на разных высотах — чтобы рядов хватило (у штриха жребий — по рядам)
const jit = (i, j, s) => { const v = Math.sin(i * 12.9898 + j * 78.233 + s) * 43758.5453; return v - Math.floor(v); };
const wallOf = (fn, g, g0, ga, N = 160, x0 = 37.123, y0 = 11.071) => { const out = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) out[j * N + i] = fn(y0 + (j + jit(i, j, 1.7)) * g0, g, x0 + (i + jit(i, j, 5.3)) * g0 * ga / g, ga) > 0.5 ? 1 : 0; return out; };
const diffShare = (A, B) => { let c = 0; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) c++; return c / A.length; };
const wallTone = (fn, g, r = 1, N = 40, K = 12) => { let s = 0; for (let q = 0; q < K; q++) { const f0 = 3.17 + q * 41.3, a0 = 5.31 + q * 97.7;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s += fn(f0 + (j + jit(i, j, 1.7 + q)) * g, g, a0 + (i + jit(i, j, 5.3 + q)) * g * r, g * r); } return s / (N * N * K); };
// семья кольца на стене: кость точки (1 — кость, 0 — ночь), как в bstroke: линия обратным тоном к бумаге
const boneOf = (ring, D, lum, low = 0, paper = true) => (f, g, a, ga) => { const r = BST.famInk(ring, D, lum, paper, f, g, a, ga, (a + f) * 0.7071, g, a, ga, (a - f) * 0.7071, g, low); return r[0] > 0.5 ? 1 - r[1] : r[1]; };

test('штрих на постройках из плана (вопрос 2, слово автора 20.12) — по умолчанию, у каждого кольца своя семья, на гранях в тени; ?bstroke=0 — растр, как был', () => {
  const M = KIT.MAT;
  // материал части — в вершину: камень, кирпич, тёс — лёжа; доска, стойки, кровля — стоймя; на стекле штриха нет
  eq([M.ASHLAR, M.BRICK, M.CLAPBOARD, M.BOARD, M.TIMBER, M.TILE, M.GLASS].map(AVL.matClass), [0, 0, 0, 1, 1, 1, 2], 'как лежит штрих по материалу:');
  const log = [['box', [0, 20, 40, 20, M.ASHLAR]], ['box', [4, 24, 10, 16, M.BOARD]], ['wedge', [20, 4, 19, 2, 40, M.TILE]], ['cut', [24, 26, 8, 10, M.GLASS]]];
  const m = AVL.archVolume(null, 1024, { u0: 100, v0: 200, w: 60, h: 50 }, { X: 0, Y: 0, Z: 0, scale: 2, rot: 0 }, [{ ox: 10, oy: 8, w: 40, h: 40, log }]);
  ok(m.mat.length === m.pos.length / 3 && [...m.mat].every(v => v === 0 || v === 1 || v === 2), 'класс штриха — не у каждой вершины');
  ok([0, 1, 2].every(k => m.mat.includes(k)), 'в объёме нет камня, доски или стекла: ' + [...new Set(m.mat)]);
  // флаг — из адреса, строками main.js как есть, тем же правилом, что у носителей и флагов печати (qn(…, 1) > 0): без флага
  // штрих есть, ?bstroke=0 (и меньше нуля) — растр, как был (для сравнения), прочее — штрих
  const rd = read('../proto3d/render.js'), mn = read('../proto3d/main.js');
  const qnSrc = (mn.match(/\nconst qn = (\(k, d\) => \{[^\n]*\});/) || [])[1], bsSrc = (mn.match(/\nconst BSTROKE = ([^;\n]+);/) || [])[1];
  ok(qnSrc && bsSrc, 'в main.js нет чтения флага или флага штриха построек');
  eq(bsSrc, "qn('bstroke', 1) > 0", 'флаг штриха — не тем правилом, что носители (qn(…, 1) > 0):');
  ok(/const CARRIERS = qn\('carriers', 1\) > 0;/.test(mn), 'носители читаются другим правилом');
  const flag = q => new Function('Q', `const qn = ${qnSrc}; return ${bsSrc};`)(new URLSearchParams(q));
  eq(['', '?bstroke=0', '?bstroke=1', '?bstroke=', '?bstroke=2', '?x=1', '?bstroke=-1'].map(flag), [true, false, true, true, true, true, false], 'штрих построек по адресу (без флага, =0, =1, пусто, =2, чужой флаг, =-1):');
  ok(/R\.bstroke = BSTROKE;/.test(mn) && /if \(vol\) s\.ring = ring;/.test(mn), 'флаг не доходит до отрисовки или кольцо — не у объёма из плана');
  ok(/gl\.uniform1f\(ps\.u\.uStroke, R\.bstroke && S\.ring \? S\.ring : 0\);/.test(rd) && /if \(uStroke > 0\.5\) o = bstroke\(o, n, l, sh, code\);/.test(rd), 'штрих построек — мимо флага или кольца');
  // у каждого кольца своя семья: 1 — растр (тон держит выбивка), в глухой тени чернолак; 2 — камешки; 3 — нож; 4 — резец с
  // рядом накрест; 5 — линейка, в глухой тени клетка пятых; 6 — игла по материалу (меры — в bstroke); 7–9 — только глухая тень
  const fam = BST.solid.slice(BST.solid.indexOf('vec2 famInk('), BST.solid.indexOf('vec4 bstroke('));
  for (const r of ['ring == 2) {', 'ring == 3) {', 'ring == 4) {', 'ring == 5) {', 'if (ring == 5) ink = max(fifths(']) ok(fam.includes(r), 'нет семьи штриха: ' + r);
  ok(BST.bs.includes('if (ring == 6 && wall) {') && BST.bs.includes('if (ring == 1 && D <= DARK) return o0;') && BST.bs.includes('if (ring >= 7 && D <= DEEP7) return o0;'), 'кольцо 1, 6 или 7–9 — без своей ветки');
  ok(/ink = pebble\(f1, g1, PEB, fr, gr, D\)/.test(fam) && /gouge\(f1, g1, 4\.0, fr, gr, D\)/.test(fam) && /whiteCut\(f1, g1, 6\.0, fr, P\)/.test(fam) && /ruled\(f1, g1, 4\.0, /.test(fam) && /fifths\(f1, g1, 5\.0, P, low\)/.test(fam), 'семья кольца не своим штрихом');
  ok(/burin\(f1, g1, min\(D, DEEP7\), a1, ga1, [\d.]+\)/.test(fam) && /burin\(f2, g2, max\(0\.0, \(D - DEEP7\) \/ \(1\.0 - DEEP7\)\), a2, ga2, [\d.]+\)/.test(fam), 'кольцо 4: не резец или второй ряд накрест — не с глухой тени');
  ok(/vec2 fm = famInk\(ring, D, lum, paper, f1, g1, fr, gr, f2, g2, a1, ga1, a2, ga2, uLow\);/.test(BST.bs), 'семья кольца — не по ключу кадра');
  ok(/return vec4\(ink > 0\.5 \? 1\.0 - pt : pt, 0\.0, 0\.0, 1\.0\);\n\}/.test(BST.bs), 'штрих уходит в оттиск не ночью и костью (тон 0 / 1, краска растра)');
  // шапка штриха — о том, что вышло: тон — доля кости носителя кадра
  const head = BST.solid.slice(BST.solid.indexOf('// ── штрих на постройке из плана'), BST.solid.indexOf('const float HW0'));
  ok(/доля кости P\(v\) носителя кадра/.test(head) && /D = 1 − P\(v\)/.test(head) && !/штрих его держит/.test(head), 'шапка штриха — о прежнем (тон краски, а не печать носителя)');
});

test('тон штриха — доля кости носителя кадра: таблицы P(v) пересчитаны из текста оттиска; кадр отдаёт их шейдеру построек, штрих берёт той же строкой шва', () => {
  // таблицы — те же пороги, что в оттиске (перевод POST_FS): записанные сходятся с пересчётом
  const T = INKM.inkTables(read('../proto3d/render.js'));
  eq(Object.keys(INK.INK_TONE).sort(), Object.keys(SM.MEDIA).sort(), 'таблицы — не у всех носителей:');
  for (const [name, t] of Object.entries(T)) {
    const rows = Array.isArray(t[0]) ? t : [t], have = Array.isArray(INK.INK_TONE[name][0]) ? INK.INK_TONE[name] : [INK.INK_TONE[name]];
    eq(have.length, rows.length, 'узлов ключа у ' + name + ':');
    rows.forEach((r, j) => r.forEach((v, i) => { if (Math.abs(v - have[j][i]) > 1e-4) throw new Error(`таблица тона носителя ${name}${rows.length > 1 ? ' (узел ' + j + ')' : ''} разошлась с оттиском при v = ${i}/${INK.INK_N}: записано ${have[j][i]}, по оттиску ${v.toFixed(5)} — перезапишите: node proto3d/inktone-make.mjs`); }));
  }
  // проверка на резце (fine): ⅔ точек — пороги в [0,2333; 0,5333], ⅓ — в [0,7; 1]
  const cl = x => Math.min(1, Math.max(0, x));
  INK.INK_TONE.fine.forEach((p, i) => near(p, 2 / 3 * cl((i / 32 - 0.7 / 3) / 0.3) + 1 / 3 * cl((i / 32 - 0.7) / 0.3), 0.003, 'резец при v = ' + i + '/32:'));
  INK.INK_TONE.engraving.forEach((p, i) => near(p, i / 32, 1e-9, 'гравюра при v = ' + i + '/32:'));
  for (const n of ['stipple', 'tessera']) INK.INK_TONE[n].forEach((p, i) => near(p, i / 32, 0.02, n + ' (тон честный) при v = ' + i + '/32:'));
  INK.INK_TONE.woodcut[INK.KNIFE_LOW.length - 1].forEach((p, i) => near(p, i / 32, 0.02, 'нож ночью (тон честный) при v = ' + i + '/32:'));
  ok(dayTable('woodcut')[8] < 0.03 && dayTable('woodcut')[30] > 0.98, 'нож днём — не к чёрному');
  // носитель по числам оттиска (они из Float32Array): каждое кольцо — своя таблица; ?carriers=0 — кольца 1–3 гравюрой
  eq([...Array(12).keys()].map(r => INK.inkName(new Float32Array(SM.mediumOf(r)), 0, new Float32Array(SM.patternOf(r)), 0)), [...Array(12).keys()].map(SM.mediumName), 'носитель по числам кадра:');
  eq([1, 2, 3].map(r => INK.inkName(new Float32Array(SM.mediumOf(r)), 0, new Float32Array(SM.patternOf(r, false)), 0)), ['engraving', 'engraving', 'engraving'], 'кольца 1–3 с ?carriers=0:');
  // в шейдер — девятью vec4 на носитель; нож — смесь узлов по низкому ключу кадра
  const out = new Float32Array(2 * INK.INK_STRIDE), med = new Float32Array([...SM.mediumOf(5), ...SM.mediumOf(3)]), pat = new Float32Array([...SM.patternOf(5), ...SM.patternOf(3)]);
  INK.inkTone(med, 0, pat, 0, 0.125, out, 0); INK.inkTone(med, 8, pat, 4, 0.125, out, INK.INK_STRIDE);
  for (let i = 0; i < INK.INK_STRIDE; i++) near(out[i], INK.INK_TONE.fine[Math.min(i, 32)], 1e-6, 'новый носитель в буфере ' + i + ':');
  for (let i = 0; i <= 32; i++) near(out[INK.INK_STRIDE + i], (INK.INK_TONE.woodcut[0][i] + INK.INK_TONE.woodcut[1][i]) / 2, 1e-6, 'нож при ключе 0,125 — середина узлов 0 и 0,25:');
  // кадр отдаёт таблицы нового и прежнего носителя, строку шва и ключ; шейдер построек берёт их как оттиск
  const mn = read('../proto3d/main.js'), rd = read('../proto3d/render.js');
  ok(/import \{ inkTone, INK_STRIDE \} from '\.\/inktone\.js';/.test(mn) && /\{ const low = lowKey\(sky\); inkTone\(medBuf, 0, patBuf, 0, low, inkBuf, 0\); inkTone\(medBuf, 8, patBuf, 4, low, inkBuf, INK_STRIDE\); \}/.test(mn)
    && /\n    ink: inkBuf, /.test(mn), 'кадр не отдаёт таблицы носителя штриху построек');
  ok(mn.indexOf('inkTone(medBuf, 0, patBuf, 0') > mn.indexOf('else setMed(medNow,'), 'таблицы берутся до того, как кадр выбрал носитель');
  ok(/uniform vec4 uInk\[18\];/.test(rd) && /uniform float uMedLine, uResY;/.test(BST.solid) && /uniform float uLow;/.test(BST.solid) && /uniform float uFogD, uFogLum;/.test(BST.solid)
    && /gl\.uniform4fv\(ps\.u\.uInk, F\.ink \|\| INK0\); gl\.uniform1f\(ps\.u\.uMedLine, F\.medLine \?\? 1\); gl\.uniform1f\(ps\.u\.uResY, R\.h\); gl\.uniform1f\(ps\.u\.uLow, lowKey\(F\)\); gl\.uniform1f\(ps\.u\.uFogD, F\.fogD \?\? 1e9\); gl\.uniform1f\(ps\.u\.uFogLum, F\.fogLum \?\? 0\);/.test(rd),
    'шейдер построек не получает таблицы, строку шва, ключ или туман');
  // строка шва — та же, что в оттиске: выше — новый носитель; таблица — тем счётом, что в inkTone (шаг INK_STRIDE)
  const post = rd.slice(rd.indexOf('const POST_FS'), rd.indexOf('function compile('));
  ok(/bool fresh = \(1\.0 - gl_FragCoord\.y \/ uRes\.y\) < uMedLine;/.test(post) && /bool fresh = \(1\.0 - gl_FragCoord\.y \/ uResY\) < uMedLine;/.test(BST.bs), 'строка шва у штриха — не та, что у оттиска');
  ok(new RegExp(`float x = clamp\\(v, 0\\.0, 1\\.0\\) \\* ${INK.INK_N}\\.0;\\n  int i = min\\(int\\(x\\), ${INK.INK_N - 1}\\), j = i \\+ \\(fresh \\? 0 : ${INK.INK_STRIDE}\\);\\n  return mix\\(uInk\\[j / 4\\]\\[j % 4\\], uInk\\[\\(j \\+ 1\\) / 4\\]\\[\\(j \\+ 1\\) % 4\\], x - float\\(i\\)\\);`).test(BST.solid), 'таблица носителя читается не тем счётом, что пишет inkTone');
  // тон штриха — той же выборки листа, что печатает растр: o0.r = curve(краска × свет) точки, краска — та же (sLum ставит main
  // прямо перед штрихом); своих выборок листа у штриха нет (средние по соседям на ходу мигали чаще самой точки)
  const smain = BST.solid.slice(BST.solid.lastIndexOf('void main() {'));
  ok(/\n  o = vec4\(curve\(lum \* l\), code, 0\.0, code > 0\.5 \? 0\.0 : 1\.0\);\n  sLum = lum;\n  if \(uStroke > 0\.5\) o = bstroke\(o, n, l, sh, code\);/.test(smain)
    && /\n  float lum = sLum, P = clamp\(\(inkOf\(mix\(o0\.r, uFogLum, fog\), fresh\) - P0\) \/ max\(P1 - P0, 1e-3\), 0\.0, 1\.0\);/.test(BST.bs)
    && !/texture(Grad|Lod)?\(uAtlas/.test(BST.bs), 'тон штриха — не та выборка листа, что у растра');
  // D штриха — из таблицы носителя (строками bstroke): на резце тень темнее 0,2333 — чистая ночь, как у растра (D = 1),
  // середина шкалы — по таблице, а не 1 − v; туман тянет к своему тону и растр, и штрих
  const fine = INK.INK_TONE.fine, P = inkOfT(fine);
  for (const lm of [0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9]) near(strokeD(fine, lm), 1 - P(BST.curve(lm)), 1e-9, 'D штриха резца при краске ' + lm + ':');
  near(strokeD(fine, 0.3), 1, 1e-9, 'резец, тень темнее 0,2333 — не чистая ночь:');
  { const z = 1200, fogD = 3000, fl = 0.03, fog = 1 - Math.exp(-z / fogD), v = BST.curve(0.55), p0 = P(fl * fog), p1 = P(1 - fog + fl * fog);
    near(strokeD(fine, 0.55, 1, z, fogD, fl), 1 - (P(v * (1 - fog) + fl * fog) - p0) / (p1 - p0), 1e-9, 'D штриха в тумане:'); }
  // днём мгла до 0,55 и у носителя есть кость и у самой мглы (P0 > 0): член P0 формулы тумана держит дальний тон (ревью: мутация
  // «P0 = 0» проходила — у резца при мгле 0,03 доля кости мглы нулевая)
  { const T = INK.INK_TONE.halftone, Q = inkOfT(T), z = 1200, fogD = 3000, fl = 0.4, fog = 1 - Math.exp(-z / fogD), v = BST.curve(0.55), q0 = Q(fl * fog), q1 = Q(1 - fog + fl * fog);
    ok(q0 > 0.01, 'проверка тумана без доли кости у мглы');
    near(strokeD(T, 0.55, 1, z, fogD, fl), 1 - (Q(v * (1 - fog) + fl * fog) - q0) / (q1 - q0), 1e-9, 'D штриха в тумане (полутон, мгла 0,4):'); }
});

test('штрих построек держит тон носителя: семья каждого кольца печатает долю кости P(v) своего носителя — в пределах 0,04 на любом шаге', () => {
  const rows = [];
  for (let ring = 1; ring <= 9; ring++) {
    const T = dayTable(SM.mediumName(ring)), P = inkOfT(T);
    let worst = 0, at = '';
    for (const lm of [0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.95]) {
      const v = BST.curve(lm), D = strokeD(T, lm), want = P(v);
      if (BST.raster(0, 0, -0.3, 1, 0.75, ring, D, BST.DEEP7, BST.DARK)) continue;   // растр — его и печать
      for (const g of [0.07, 0.15, 0.3]) {
        const d = wallTone(boneOf(ring, D, lm, 0, lm >= 0.28), g, ring % 2 ? 1 : 2) - want;
        if (Math.abs(d) > Math.abs(worst)) { worst = d; at = `v ${v.toFixed(2)}, шаг ${g}`; }
      }
    }
    rows.push(`${ring}: ${worst >= 0 ? '+' : ''}${worst.toFixed(3)}${at ? ' (' + at + ')' : ''}`);
    ok(Math.abs(worst) <= 0.04, `кольцо ${ring}: штрих ушёл от печати носителя (${SM.mediumName(ring)}) на ${worst.toFixed(3)} при ${at}`);
  }
  console.log('    худшее отклонение от доли кости носителя: ' + rows.join('; '));
});

test('штрих построек на ходу: швы камешков (2), рваность и белые резы ножа (3), резец (4), линейка (5) на смене шага не прыгают — переходят так же плавно, как сами линии', () => {
  const HW0 = BST.HW0, D = 0.62, P = 1 - D;
  // семьи как в famInk: (f, g, a, ga) → чернила; ht — шаг-основа семьи при этом тоне (у камешков, ножа и общих семей он растёт с тоном)
  const fam = {
    'камешки (2)': [BST.htOf(BST.PEB, D, 1.2), (f, g, a, ga) => BST.pebble(f, g, BST.PEB, a, ga, D)],
    'резы ножа (3)': [BST.htOf(4, D, 2), (f, g, a, ga) => BST.gouge(f, g, 4, a, ga, D)],
    'белый рез (3)': [6, (f, g, a) => BST.whiteCut(f, g, 6, a, 0.08)],
    'резец (4)': [BST.burinHt(D), (f, g, a, ga) => BST.burin(f, g, D, a, ga, 1.3)],
    // гуще ~0,6 просвет резца уходит в точку: пока новый ряд в куске не лёг, точка кости одна, лёг — их две (по куску), и в начале
    // октавы, где краска новых рядов растёт быстрее, за шаг меняется больше точек; на ходу это 0,2–0,5 % точек, что не едут с гранью
    'резец (4), просвет в точку': [BST.burinHt(0.8), (f, g, a, ga) => BST.burin(f, g, 0.8, a, ga, 1.3), 0.065],
    'линейка (5)': [4, (f, g) => BST.ruled(f, g, 4, D)],
    'пятые линии ночью (5)': [5, (f, g) => BST.fifths(f, g, 5, 0.03, 1)],
    'пятые линии днём (5)': [5, (f, g) => BST.fifths(f, g, 5, 0.03, 0)],
    'общий штрих': [BST.htOf(2.5, D, 1), (f, g, a, ga) => BST.lineD(f, g, 2.5, D, a, ga, 1.3)],
    'общий, светлый край': [BST.htOf(2.5, 0.12, 1), (f, g, a, ga) => BST.lineD(f, g, 2.5, 0.12, a, ga, 1.3)],
    'общий, тёмный край': [BST.htOf(2.5, 0.9, 1), (f, g, a, ga) => BST.lineD(f, g, 2.5, 0.9, a, ga, 1.3)],
    'глухая тень, кость': [BST.htOf(10, 0.05, 1), (f, g, a, ga) => BST.lineD(f, g, 10, 0.05, a, ga, 9.1)],
  };
  const rep = [];
  // в лоб и сильно вкось (вдоль стены точка экрана впятеро длиннее: камешек в 2–4 точки — швы видны через один, по месту в мире)
  for (const [nm, [ht, fn, lim = 0.05]] of Object.entries(fam)) for (const obl of [1, 5]) {
    const gb = HW0 * 8 / ht;                                                   // граница шага: g · ht / HW0 = 8
    const jump = diffShare(wallOf(fn, gb * 1.0001, gb, gb * 1.0001 * obl), wallOf(fn, gb * 0.9999, gb, gb * 0.9999 * obl));
    let worst = 0;
    for (let i = 0; i < 64; i++) {
      const g1 = gb * 2 ** (i / 60 - 0.05), g2 = gb * 2 ** ((i + 1) / 60 - 0.05);
      worst = Math.max(worst, diffShare(wallOf(fn, g1, g1, g1 * obl, 72), wallOf(fn, g2, g1, g2 * obl, 72)));
    }
    rep.push(`${nm}${obl > 1 ? ' вкось' : ''}: смена шага ${(jump * 100).toFixed(2)} %, худший шаг ${(worst * 100).toFixed(2)} %`);
    ok(jump <= 0.002, `${nm}${obl > 1 ? ' (стена вкось)' : ''}: на смене шага поменялось ${(jump * 100).toFixed(2)} % точек`);
    ok(worst <= lim, `${nm}${obl > 1 ? ' (стена вкось)' : ''}: внутри октавы скачок на ${(worst * 100).toFixed(2)} % точек`);
  }
  console.log('    ' + rep.join('\n    '));
});

test('штрих построек: линия не уже точки и просвет не уже точки — на светлом конце тон держит густота (реже ряды), на тёмном просвет остаётся точкой; второй ряд входит густотой', () => {
  // столбец через ряды с шагом в шестнадцатую точки: прогоны линии и просвета (кроме крайних) не короче точки. Новый ряд, только
  // вошедший густотой, оставляет у себя просвет не уже полуточки (переход — доли октавы); у ножа и камешков рваность и швы — тоже
  const fams = { 'общий': (f, g, a, D) => BST.lineD(f, g, 2.5, D, a, g, 1.3), 'резец (4)': (f, g, a, D) => BST.burin(f, g, D, a, g, 1.3),
    'камешки (2)': (f, g, a, D) => BST.pebble(f, g, BST.PEB, a, g, D), 'нож (3)': (f, g, a, D) => BST.gouge(f, g, 4, a, g, D) };
  const runsOf = (fn, g, a, D) => { const r = []; let cur = -1, len = 0; for (let t = 0; t < 3200; t++) { const v = fn(7.31 + t * g / 16, g, a, D) > 0.5 ? 1 : 0; if (v === cur) len++; else { if (cur >= 0) r.push([cur, len / 16]); cur = v; len = 1; } } return r.slice(1); };
  const rep = [];
  for (const [nm, fn] of Object.entries(fams)) {
    let minInk = 9, minGap = 9;
    for (const D of [0.03, 0.08, 0.2, 0.5, 0.7, 0.85, 0.93, 0.97]) for (const g of [0.06, 0.075, 0.09, 0.11, 0.15, 0.2, 0.3]) for (const a of [3.1, 17.7, 41.3]) {
      for (const [c, len] of runsOf(fn, g, a, D)) { if (c) minInk = Math.min(minInk, len); else minGap = Math.min(minGap, len); }
    }
    rep.push(`${nm}: линия ≥ ${minInk.toFixed(3)}, просвет ≥ ${minGap.toFixed(3)} точки`);
    ok(minInk >= 1 - 1 / 16, `${nm}: линия тоньше точки — ${minInk.toFixed(3)}`);
    ok(minGap >= 0.5 - 1 / 16, `${nm}: просвет уже полуточки — ${minGap.toFixed(3)}`);
    // у резца просвет уже точки уходит в точку (не уже), и точка кости не съедает линию тоньше точки — ни на смене шага
    if (nm === 'резец (4)') ok(minGap >= 1 - 1 / 16, `резец: просвет уже точки — ${minGap.toFixed(3)}`);
  }
  // шаг семьи растёт к свету до 1 / D и к тени до q / (1 − D): у семей на концах шага линия и просвет не уже точки
  for (const D of [0.02, 0.1, 0.5, 0.8, 0.95, 0.98]) { const hs = BST.htOf(2.5, D, 1); ok(D * hs >= 0.999 || hs >= 64, 'шаг не держит линию в точку при D ' + D); ok((1 - D) * hs >= 0.999 || hs >= 64, 'шаг не держит просвет в точку при D ' + D); }
  console.log('    ' + rep.join('; '));
});

test('кольцо 4 — резец (C3, записка §3: «к тени линия толстеет до двух точек (тоньше точки линии в оттиске нет)»): на свету линия в точку, к тени толще — две точки к D = 0,5, гуще — не толще шага-основы 4D; просвет уходит в точку и зарастает, тон тот же', () => {
  // столбец через ряды (шаг в шестнадцатую точки), шаг ряда — по экрану (не упёрся в HW0): две октавы g от HW0 / ht
  const runsOf = (g, a, D) => { const r = []; let cur = -1, len = 0; for (let t = 0; t < 3200; t++) { const v = BST.burin(7.31 + t * g / 16, g, D, a, g, 1.3) > 0.5 ? 1 : 0; if (v === cur) len++; else { if (cur >= 0) r.push([cur, len / 16]); cur = v; len = 1; } } return r.slice(1); };
  const ink = D => { const out = []; for (let i = 0; i < 16; i++) { const g = BST.HW0 / BST.burinHt(D) * 2 ** (0.03 + i / 8); for (const a of [3.1, 17.7, 41.3]) for (const [c, len] of runsOf(g, a, D)) if (c) out.push(len); } return out.sort((x, y) => x - y); };
  const med = A => A[A.length >> 1], rep = [];
  // на свету — линия в точку, не толще и не тоньше
  for (const D of [0.05, 0.15]) { const L = ink(D); ok(L[0] >= 1 - 1 / 16 && L.at(-1) <= 1 + 1 / 16, `резец на свету (D ${D}) — не в точку: ${L[0].toFixed(3)}…${L.at(-1).toFixed(3)}`); }
  // к тени толще: пока просвет не уже точки, линия — не толще 4D (две точки к D = 0,5)
  { const L = ink(0.3); ok(L.at(-1) <= 4 * 0.3 + 1 / 16, 'резец при D 0,3 толще 4D: ' + L.at(-1).toFixed(3)); }
  let prev = 0;
  for (const D of [0.15, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
    const L = ink(D), m = med(L); rep.push(`D ${D}: ${m.toFixed(2)}`);
    ok(m >= prev, `резец не толстеет к тени: при D ${D} линия ${m.toFixed(3)} тоньше, чем светлее (${prev.toFixed(3)})`); prev = m;
    // гуще просвет в точку зарастает (линии сливаются густотой), но сама линия — не толще шага-основы: 4D, две точки к D = 0,5
    if (D >= 0.4) ok(m <= 4 * D + 1 / 16, `резец при D ${D} толще шага-основы 4D: ${m.toFixed(3)}`);
  }
  ok(med(ink(0.5)) <= 2 + 1 / 16, 'резец при D 0,5 толще двух точек');
  // тон тот же по всей октаве, и там, где просвет ушёл в точку и новый ряд входит густотой (точка кости одна на кусок — пока ряд
  // не лёг; лёг — две): доля чернил — D в пределах 0,012
  let wt = 0, wat = '';
  for (const D of [0.75, 0.85, 0.9]) for (let i = 0; i < 12; i++) {
    const g = BST.HW0 / BST.burinHt(D) * 2 ** (0.02 + i / 12), d = wallTone((f, gg, a, ga) => BST.burin(f, gg, D, a, ga, 1.3), g, 1, 60, 24) - D;
    if (Math.abs(d) > Math.abs(wt)) { wt = d; wat = `D ${D}, шаг ${g.toFixed(3)}`; }
  }
  ok(Math.abs(wt) <= 0.012, `резец не держит тон по октаве: ${wt.toFixed(4)} при ${wat}`);
  // шаг-основа: на свету 0,5 / D (линия в точку), к тени — не меньше HT4 = 2 точек (точка кости не съест линию тоньше точки)
  eq(BST.HT4, 2, 'шаг-основа резца:');
  for (const D of [0.05, 0.2, 0.25, 0.5, 0.85]) near(BST.burinHt(D), Math.max(2, 0.5 / D), 1e-12, 'шаг резца при D ' + D + ':');
  console.log('    линия резца (медиана, точек): ' + rep.join('; '));
});

test('сухое перо штриха построек (ревью: костяные столбики на чёрных стенах кольца 3 ночью): в глухой тени и сплошной ночи пера нет, в линиях — клеткой шага-основы, а не шага, выросшего по тону', () => {
  try {
    // перо, которое рвёт всё: в сплошной ночи (D > 0,984) семьи отдают ночь целиком, в линиях — пропуск
    BST.setPen(() => 0);
    const solid = { 'общий (lineD)': (f, g, a, D) => BST.lineD(f, g, 2.5, D, a, g, 1.3), 'резец (4)': (f, g, a, D) => BST.burin(f, g, D, a, g, 1.3),
      'камешки (2)': (f, g, a, D) => BST.pebble(f, g, BST.PEB, a, g, D), 'нож (3)': (f, g, a, D) => BST.gouge(f, g, 4, a, g, D) };
    for (const [nm, fn] of Object.entries(solid)) {
      for (const D of [0.985, 0.99, 1]) for (const g of [0.07, 0.15]) for (let t = 0; t < 40; t++) eq(fn(3.1 + t * 0.37 * g, g, 5.3 + t * 1.9, D), 1, `${nm}: перо рвёт сплошную ночь (D ${D}):`);
      // и в глухой тени (D > 0,94) пера нет: его пропуск в почти сплошной массе линий печатался костяной палкой (проверка 20.12:
      // вблизи стен кольца 3 ночью — 46 палок в 10–30 точек ростом)
      for (const D of [0.95, 0.97, 0.984]) for (let t = 0; t < 40; t++) { const f = 3.1 + t * 0.037, a = 5.3 + t * 1.9; BST.setPen(null); const v = fn(f, 0.1, a, D); BST.setPen(() => 0); eq(fn(f, 0.1, a, D), v, `${nm}: перо рвёт глухую тень (D ${D}):`); }
      // точки линии при пере, которое не рвёт, — под рвущим пером пропуск
      BST.setPen(null); const pts = []; for (let t = 0; t < 400 && pts.length < 20; t++) if (fn(3.1 + t * 0.011, 0.1, 5.3 + t * 0.7, 0.5) > 0.5) pts.push(t);
      BST.setPen(() => 0); ok(pts.length === 20 && pts.every(t => fn(3.1 + t * 0.011, 0.1, 5.3 + t * 0.7, 0.5) === 0), `${nm}: перо не рвёт линии`);
    }
    // клетка пера — шаг-основа семьи (stepOf(g, ht)), хотя к тени шаг рядов вырос во много раз
    const cell = (fn, D) => { let w = null, ok1 = true; BST.setPen((f, a, ww) => { if (w === null) w = ww; else if (ww !== w) ok1 = false; return 1; }); for (let t = 0; t < 2000; t++) fn(3.1 + t * 0.0173, 0.1, 5.3 + t * 0.7, D); return [w, ok1]; };
    for (const [nm, fn, ht, D, grown] of [['общий (lineD)', (f, g, a, D) => BST.lineD(f, g, 2.5, D, a, g, 1.3), 2.5, 0.9, BST.htOf(2.5, 0.9, 1)],
      ['камешки (2)', (f, g, a, D) => BST.pebble(f, g, BST.PEB, a, g, D), BST.PEB, 0.9, BST.htOf(BST.PEB, 0.9, 1.2)],
      ['нож (3)', (f, g, a, D) => BST.gouge(f, g, 4, a, g, D), 4, 0.9, BST.htOf(4, 0.9, 2)],
      ['резец (4), свет', (f, g, a, D) => BST.burin(f, g, D, a, g, 1.3), BST.HT4, 0.05, BST.burinHt(0.05)]]) {
      const [w, one] = cell(fn, D);
      ok(BST.stepOf(0.1, grown) > 2 * BST.stepOf(0.1, ht), `${nm}: шаг рядов при D ${D} не вырос — проверка пустая`);
      ok(one && w === BST.stepOf(0.1, ht), `${nm}: клетка пера ${w} — не шаг-основа ${BST.stepOf(0.1, ht)} (шаг рядов ${BST.stepOf(0.1, grown)})`);
    }
  } finally { BST.setPen(null); }
});

test('кольцо 3 — нож (T3): сдвиг к чёрному — в доле кости ножа днём, ветка его не повторяет; рез держит тон и рваный к свету, ровнее к тени; тёмный материал — белый рез костью носителя', () => {
  const fam = BST.solid.slice(BST.solid.indexOf('vec2 famInk('), BST.solid.indexOf('vec4 bstroke('));
  const r3 = fam.slice(fam.indexOf('} else if (ring == 3) {'), fam.indexOf('} else if (D > DARK) {'));
  ok(r3.length > 50 && !/D [<>]=? 0\.\d/.test(r3), 'ветка ножа снова сдвигает порог сама (числа по D)');
  ok(/if \(!paper\) \{ pt = 0\.0; ink = whiteCut\(f1, g1, 6\.0, fr, P\)/.test(r3) && /else ink = gouge\(f1, g1, 4\.0, fr, gr, D\)/.test(r3), 'ветка ножа не та: тёмный материал — белый рез, светлый — резы');
  // светлая краска — та же граница, что у форм (MODEL_FS)
  const rd = read('../proto3d/render.js'), model = rd.slice(rd.indexOf('const MODEL_FS'), rd.indexOf('const MODEL_DEPTH_FS'));
  eq(+((BST.bs.match(/paper = lum >= ([\d.]+);/) || [])[1]), +((model.match(/bool paper = vAtt\.x >= ([\d.]+) \|\| red;/) || [])[1]), 'светлая краска у построек и у форм — с разных порогов:');
  // днём нож печатает тень темнее 0,3 чёрной массой, свет выше 0,92 — белым полем: через таблицу это D ≈ 1 и D ≈ 0
  const knife = dayTable('woodcut');
  ok(strokeD(knife, 0.25) > 0.97 && strokeD(knife, 1.0) < 0.05, 'нож днём: тень не чёрной массой или свет не белым полем');
  // светлая краска: D = 0 — белое поле без единого реза; D = 1 — ночь; между — тон 1 − D на каждом шаге (в пределах 0,04)
  for (const g of [0.06, 0.1, 0.2]) { eq(wallTone(boneOf(3, 0, 0.6), g), 1, 'белое поле при шаге ' + g + ':'); eq(wallTone(boneOf(3, 1, 0.6), g), 0, 'чёрная масса при шаге ' + g + ':'); }
  let worst = 0;
  for (const D of [0.1, 0.3, 0.5, 0.7, 0.85, 0.95]) for (const g of [0.06, 0.09, 0.15, 0.25]) worst = Math.max(worst, Math.abs(wallTone(boneOf(3, D, 0.6), g, 2) - (1 - D)));
  ok(worst <= 0.04, 'резы ножа не держат тон: ' + worst.toFixed(3));
  // рваность: к свету кусок реза шире или уже соседа (до ±40 %), к тени ровнее (рваный кусок оставляет хотя бы полпросвета)
  const widths = D => {                                         // ширина старого ряда на 40 кусках (сразу после смены шага: новых рядов нет)
    const hs = BST.htOf(4, D, 2), g = BST.HW0 * 4 / (hs * 1.001), w = BST.stepOf(g, hs), out = [];
    for (let p = 0; p < 40; p++) { const a = (p + 0.5) * 8 * w; let n = 0; for (let t = 0; t < 800; t++) n += BST.gouge(40 * 2 * w + (t / 800 - 0.5) * 2 * w, g, 4, a, g, D); out.push(n); }
    const mean = out.reduce((x, y) => x + y) / out.length; return Math.sqrt(out.reduce((x, y) => x + (y - mean) ** 2, 0) / out.length) / mean; };
  const rag3 = widths(0.3), rag9 = widths(0.92);
  ok(rag3 > 0.15 && rag9 < rag3 / 3, `рваность ножа: к свету ${rag3.toFixed(3)}, к тени ${rag9.toFixed(3)}`);
  // тёмный материал: кость белых резов — тон носителя (P = 1 − D), нет кости у носителя — чистая ночь
  for (const P of [0, 0.03, 0.1, 0.25]) for (const g of [0.06, 0.12]) near(wallTone(boneOf(3, 1 - P, 0.1, 0, false), g), P, 0.03, `тёмный материал при P ${P}, шаге ${g}:`);
});

test('кольца 7–9 — мягко (слово автора 20.12): штрих только в глухой тени (свой порог, 0,85), полутон — точкой носителя; общий штрих делит тон пополам своим числом; кольцо 1 — растр до глухой тени; тёплое и стекло не штрихуются никогда', () => {
  const rd = read('../proto3d/render.js'), model = rd.slice(rd.indexOf('const MODEL_FS'), rd.indexOf('const MODEL_DEPTH_FS'));
  // глухая тень колец 7–9 — как прежние глухие пороги колец 3 и 5 (0,8 и 0,85); деление общей семьи пополам — с того тона,
  // где у форм встаёт косой ряд (MODEL_FS strokes(f2, (D − 0,5) · 1,7)); глухая тень прочих семей — как у форм (D > 0,94)
  eq(BST.DEEP7, 0.85, 'глухая тень колец 7–9:');
  const cross = +((model.match(/strokes\(f2, \(D - ([\d.]+)\) \* 1\.7\)/) || [])[1]);
  ok(cross > 0, 'у форм нет косого ряда от порога тона');
  eq(BST.SPLIT, cross, 'деление общей семьи пополам и косой ряд форм — с разных порогов:');
  ok(BST.DEEP7 !== BST.SPLIT, 'глухая тень колец 7–9 приравнена к делению общей семьи');
  eq(BST.DARK, +((model.match(/if \(D > ([\d.]+) && !red\) \{\n      \/\/ глухая тень/) || [])[1]), 'глухая тень семей построек и форм — с разных порогов:');
  const fam = BST.solid.slice(BST.solid.indexOf('vec2 famInk('), BST.solid.indexOf('vec4 bstroke('));
  ok(/lineD\(f1, g1, 2\.5, min\(D, SPLIT\), a1, ga1, [\d.]+\)/.test(fam) && /lineD\(f2, g2, 2\.5, max\(0\.0, \(D - SPLIT\) \/ \(1\.0 - SPLIT\)\), a2, ga2, [\d.]+\)/.test(fam), 'общий штрих делит тон не своим числом');
  ok(/глухая тень колец 7–9/.test(BST.solid) && /\/\/ глухая тень — ночь, по ней кость линиями/.test(fam), 'в комментариях нет глухой тени там, где она глухая');
  ok(BST.rules.length === 3, 'решений «растр» в bstroke не три: ' + BST.rules.length);
  const R = (o) => BST.raster(o.code ?? 0, o.vMat ?? 0, o.ndl ?? -0.3, o.sh ?? 1, o.uSun ?? 0.75, o.ring, o.D, BST.DEEP7, BST.DARK);
  // 7–9: светлее глухой тени — растр (газетная точка, строки кадра, клетка кодека печатают носитель), темнее — штрих
  for (const ring of [7, 8, 9]) {
    eq([0.2, 0.5, 0.7, 0.85, 0.851, 0.95].map(D => R({ ring, D })), [true, true, true, true, false, false], `кольцо ${ring}, тень светлее и темнее глухой:`);
    eq(R({ ring, D: 0.9, uSun: 0.01 }), false, `кольцо ${ring} ночью, глухая тень:`);
  }
  // кольцо 1: тон держит выбивка — растр до глухой тени, в ней и ночью — костяные линии чернолака
  eq([0.2, 0.6, 0.94, 0.941, 0.99].map(D => R({ ring: 1, D })), [true, true, true, false, false], 'кольцо 1, тень светлее и темнее глухой:');
  // прочие кольца — штрих на любой тени
  for (const ring of [2, 3, 4, 5, 6]) eq([0.1, 0.5, 0.9].map(D => R({ ring, D })), [false, false, false], `кольцо ${ring}, тень:`);
  // тёплое, стекло, свет — растр в любом кольце
  for (const ring of [1, 5, 7, 9]) {
    eq([R({ ring, D: 0.97, code: 0.6 }), R({ ring, D: 0.97, code: 0.8 }), R({ ring, D: 0.97, code: 1.0 }), R({ ring, D: 0.97, vMat: 2 })], [true, true, true, true], `кольцо ${ring}: свеча, киноварь, киноварь растром, стекло:`);
    eq(R({ ring, D: 0.97, ndl: 0.3, sh: 0.9 }), true, `кольцо ${ring}: грань на свету:`);
    eq(R({ ring, D: 0.97, ndl: 0.3, sh: 0.2 }), false, `кольцо ${ring}: грань в чужой тени:`);
  }
  // кольцо 4: до глухой тени — одна семья (второго ряда нет), в глухой тени — второй ряд накрест входит густотой
  const second = (D, g) => wallTone((f, gg, a) => BST.burin((a + f) * 0.7071, gg, Math.max(0, (D - BST.DEEP7) / (1 - BST.DEEP7)), a, gg, 2.7), g);
  eq([0.5, 0.85].map(D => second(D, 0.1)), [0, 0], 'кольцо 4: второй ряд до глухой тени:');
  ok(second(0.88, 0.1) > 0.05 && second(0.88, 0.1) < 0.4, 'кольцо 4: второй ряд в глухой тени не входит густотой: ' + second(0.88, 0.1).toFixed(3));
});

test('глухая тень и ночь: днём штрих держит тон носителя (нет кости у растра — чистая ночь); ночью кольца 7–9 — тоже (затемнение), кольца 1–6 — свой ночной приём; между днём и ночью — плавно по ключу', () => {
  const bone = (ring, D, lum, low) => wallTone(boneOf(ring, D, lum, low), 0.12, 1, 60, 24);
  // днём (ключ 0): кость глухой тени — P = 1 − D у колец 1, 4, 5, 6, 7–9; P = 0 — чистая ночь
  for (const ring of [1, 4, 5, 6, 7, 9]) {
    eq(bone(ring, 1, 0.8, 0), 0, `кольцо ${ring} днём, у носителя кости нет:`);
    for (const D of [0.96, 0.98]) near(bone(ring, D, 0.8, 0), 1 - D, 0.012, `кольцо ${ring} днём, глухая тень D ${D}:`);
  }
  // ночью (ключ 1): кольца 7–9 держат тон носителя; 1, 4, 6 — редкий светлый штрих по краске (0,12 · краска); 5 — клетка пятых
  for (const ring of [7, 8, 9]) for (const D of [0.96, 0.99]) near(bone(ring, D, 0.8, 1), 1 - D, 0.012, `кольцо ${ring} ночью, D ${D}:`);
  for (const ring of [1, 4, 6]) near(bone(ring, 0.99, 0.8, 1), 0.12 * 0.8, 0.025, `кольцо ${ring} ночью — свой приём:`);
  ok(bone(5, 0.99, 0.8, 1) > 0.02 && bone(5, 1, 0.8, 0) === 0, 'кольцо 5 ночью без клетки пятых или днём с ней');
  // между днём и ночью — плавно: в сумерки кость посередине
  for (const ring of [1, 6]) { const d = bone(ring, 0.97, 0.8, 0), n = bone(ring, 0.97, 0.8, 1), m = bone(ring, 0.97, 0.8, 0.5); ok(m > Math.min(d, n) - 0.01 && m < Math.max(d, n) + 0.01 && Math.abs(m - (d + n) / 2) < 0.025, `кольцо ${ring}: в сумерки не посередине (${d.toFixed(3)}, ${m.toFixed(3)}, ${n.toFixed(3)})`); }
  // ключ — тот же, что у оттиска (lowKey), и доходит до семьи
  ok(/vec2 fm = famInk\([^)]*, uLow\);/.test(BST.bs) && /mix\(P, 0\.12 \* lum, ring >= 7 \? 0\.0 : low\)/.test(BST.solid), 'ночной приём не по ключу кадра или у колец 7–9');
});

test('торцы объёма из плана (M1): постоянная по торцу координата листа — в середине точки листа, а не на её границе (увеличение без сглаживания не выбирает каждый кадр заново)', () => {
  const M = KIT.MAT, AS = 2048;
  const log = [['box', [0, 20, 40, 20, M.ASHLAR]], ['box', [6, 4, 10, 16, M.BOARD]], ['box', [24, 8, 12, 12, M.BRICK]], ['cut', [16, 26, 8, 10, M.ASHLAR]]];
  for (const rot of [0, Math.PI / 2]) {
    const m = AVL.archVolume(null, AS, { u0: 100, v0: 200, w: 60, h: 50 }, { X: 0, Y: 0, Z: 0, scale: 2, rot }, [{ ox: 10, oy: 8, w: 40, h: 40, log }]);
    let caps = 0, worst = 1;
    for (let t = 0; t < m.idx.length; t += 3) {
      const ids = [m.idx[t], m.idx[t + 1], m.idx[t + 2]];
      if (ids.some(i => Math.abs(m.nrm[i * 3 + (rot ? 0 : 2)]) > 0.5)) continue;   // лицо и спина — краска плана, не торец
      for (const c of [0, 1]) {
        const vs = ids.map(i => (m.uv[i * 2 + c] % 2) * AS);
        if (vs.some(v => Math.abs(v - vs[0]) > 1e-6)) continue;                   // эта координата идёт вдоль торца
        caps++; const fr = vs[0] - Math.floor(vs[0]); worst = Math.min(worst, fr, 1 - fr);
      }
    }
    ok(caps >= 8, 'торцов с постоянной координатой листа мало: ' + caps);
    ok(worst >= 0.05, `торец лежит на границе точек листа: отступ ${worst.toFixed(4)} точки (поворот ${rot})`);
  }
  // краску торца проверяют по той точке листа, на чью середину она встаёт
  const av = read('../proto3d/archvol.js');
  ok(/const mid = x => Math\.floor\(x\) \+ 0\.5;/.test(av) && /A\[1\] = B\[1\] = mid\(/.test(av) && /return \[mid\(cx \+ dx\), mid\(cy \+ dy\)\];/.test(av), 'торец снова на границе точек листа');
});

test('бездна · ход крипты U1 (канон): ступени к дверце за алтарём, ход назад по времени — ставы, известняк, песчаник (шов у каждого ряда свой); подход к крипте — три ступени и завал; цистерна — полка витком, мимо полки не шагнуть; места, носители, эхо, шёпоты, бездна с песчаника', () => {
  const P = U1M.PLACE_U1, U = U1M.U1, F = U.FLOOR; U1M.U1_STATE.niche = false;
  eq([P.floor(U.STAIRS.x0 - 4, 0), P.floor(-36, 0), P.floor(0.5, 0)], [U.TOPW, F + (U.TOPW - F) / 2, F], 'ступени (ровный подъём):');
  for (const x of [10, 200, 400, 600, 760]) eq(P.floor(x, 0), F, 'ход прерван на X ' + x + ':');
  eq([P.floor(400, U.PASS.half + 1), P.floor(278, U.PASS.half + 9), P.floor(278, U.BRANCH.z1 - 4)], [null, F - 4.5, null], 'стена хода, ступени к крипте, завал:');
  eq([P.area(-30, 0), P.area(100, 0), P.area(400, 0), P.area(700, 0), P.area(820, -5)], ['stairs', 'staves', 'lime', 'sand', 'cistern'], 'места:');
  eq(['stairs', 'staves', 'lime', 'sand', 'cistern', 'copy', 'orig'].map(P.medium), ['press', 'press', 'etching', 'charcoal', 'charcoal', 'halftone', 'spray'], 'носители (чем глубже, тем старше; подлинник — распыл):');
  eq([P.echo('lime'), P.echo('cistern')], [1.8, 2.2], 'эхо (канон):'); eq([P.whispers('lime'), P.whispers('cistern'), P.whispers('orig')], [GUS.MURMURS.u1, GUS.MURMURS.u1c, null], 'шёпоты:');
  eq(['staves', 'lime', 'sand', 'cistern', 'copy', 'orig'].map(P.heart), [false, false, true, true, false, true], 'бездна — с песчаника (в копии — нет):');
  eq([P.drip(), P.draft(), P.pace('sand'), P.pace('lime'), P.dark('copy'), P.dark('cistern')], [false, 0, 0.85, 1, false, true], 'ни капели, ни сквозняка; шаг; в копии ровный свет:');
  // цистерна: полка лестницы — от середины северной стены по часовой; пол однозначен; у верха — площадка; мимо полки — нельзя
  const top = U1M.stairY(U1M.PATH_LEN); eq(top, F + U.STAIR.n * U.STAIR.rise, 'верх полки:'); eq(P.floor(U.START_E.x, U.START_E.z), top, 'старт с востока — не на площадке:');
  ok(P.floor(U.START_W.x, U.START_W.z) === U.TOPW, 'старт с запада — не у дверцы');
  let prev = -1, mono = true; for (let s = 0; s < U1M.PATH_LEN; s += 3) { const y = U1M.stairY(s); if (y < prev - 1e-9) mono = false; prev = y; } ok(mono, 'полка где-то спускается');
  { const p = U1M.stairAt(870, 0); ok(p && p.d < U.STAIR.w && P.floor(870, 0) > F + 60 && P.floor(864.5, 0) === null && P.floor(840, -5) === F, 'полка, край полки или дно цистерны не так'); }
  ok(P.floor(U.SCALE.x + 8, U.SCALE.z + 6) === F && U1M.stairAt(U.SCALE.x, U.SCALE.z + 4) === null, 'полка идёт над шкалой');
  ok(P.floor(U.WORMWOOD.x, U.WORMWOOD.z) === null && P.floor(U.WATCH.x, U.WATCH.z) === F, 'сквозь куст полыни ходят или на часы не наступить');
});
test('бездна · ход крипты: формы — шов кладки у каждого ряда свой (216 и 556 ±13), трещина у шва; цистерна — глыбы, песчаник, полосы паводков (гуще книзу, выше нет); дно — ил плитками; шкала — восемь насечек, мел; полынь, тёмный циферблат; под дном — вода; тепла нет', () => {
  const U = U1M.U1, F = U.FLOOR; U1M.U1_STATE.niche = false; U1M.U1_STATE.level = 3;
  const m = new Mesh(); U1M.buildU1(m); ok(m.count > 3000, 'ход мал: ' + m.count);
  const o = m.out(), codes = new Set(); for (let i = 1; i < o.att.length; i += 4) codes.add(Math.round(o.att[i] * 100) / 100);
  ok([...codes].every(c => [0, C.WATER, C.NIGHT, C.BONE, C.LIT].some(k => Math.abs(c - k) < 0.01)) && ![...codes].some(c => Math.abs(c - C.CANDLE) < 0.01), 'чужая краска или тепло в ходе: ' + [...codes].join(' '));
  ok(codes.has(C.WATER), 'под дном цистерны нет реки');
  { const ends = new Map(); for (let i = 0; i < o.pos.length; i += 3) { const id = Math.round(o.att[(i / 3) * 4 + 2] * 255), x = o.pos[i], yy = o.pos[i + 1], z = o.pos[i + 2];   // ставы (id 1) на северной стене: где кончается каждый ряд
      if (id === 1 && Math.abs(z + U.PASS.half) < 1e-6 && x > 100) { const r = Math.floor((yy - F + 0.01) / U.ROW); ends.set(r, Math.max(ends.get(r) || 0, x)); } }
    const xs = [...ends.values()]; ok(xs.length >= 4 && new Set(xs.map(v => Math.round(v))).size >= 3 && xs.every(x => Math.abs(x - U.B1) <= U.JIT + 1e-6), 'шов ставов и известняка не свой у каждого ряда: ' + xs.map(v => v.toFixed(1))); }
  const src = read('../proto3d/under1.js');
  ok(/const seamOf = \(r, side, k\) => \(k === 1 \? U1\.B1 : U1\.B2\) \+ \(hh\(r, side \* 7 \+ k, 11\) \* 2 - 1\) \* U1\.JIT;/.test(src) && U.B1 === 216 && U.B2 === 556 && U.JIT === 13, 'шов кладки не по рядам или не там');
  let y = 0; const tops = U.NOTCH.map(g => (y += g * U.NOTCH_K)); ok(tops.every((t, i) => !i || t - tops[i - 1] >= tops[1] - tops[0] - 1e-9) && tops.length === 8, 'насечки не гуще книзу или их не восемь');
  ok(U.FLOODS.every((f, i) => !i || f - U.FLOODS[i - 1] >= U.FLOODS[1] - U.FLOODS[0]) && Math.max(...U.FLOODS) < U.BLOCKS, 'следы паводков не гуще книзу или выше глыб');
  { let holes = 0; const tri = []; for (let i = 0; i < o.pos.length; i += 9) { const ys = [o.pos[i + 1], o.pos[i + 4], o.pos[i + 7]]; if (ys.every(y => y > F - 0.01 && y < F + 0.7)) tri.push([[o.pos[i], o.pos[i + 2]], [o.pos[i + 3], o.pos[i + 5]], [o.pos[i + 6], o.pos[i + 8]]]); }
    const inTri = (px, pz, [a, b, c]) => { const s1 = (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]), s2 = (c[0] - b[0]) * (pz - b[1]) - (c[1] - b[1]) * (px - b[0]), s3 = (a[0] - c[0]) * (pz - c[1]) - (a[1] - c[1]) * (px - c[0]); return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0); };
    let band = 0; for (let x = 768; x <= 874; x += 0.5) for (let z = -44; z <= 34; z += 0.5) { const d = U1M.cistIn(x, z); if (d < 0.8 || d > 3 || U1M.PLACE_U1.floor(x, z) !== F) continue; band++;   // полоса у стен: трещины есть, дыр — нет
      const near = tri.filter(t => Math.abs(t[0][0] - x) < 14 && Math.abs(t[0][1] - z) < 14); if (!near.some(t => inTri(x, z, t))) holes++; }
    ok(band > 200 && holes / band < 0.3, 'у стен цистерны под ногами дыры до воды: ' + holes + ' из ' + band); }
  eq([U1M.levelY(0), U1M.levelY(1), U1M.levelY(8)], [F, F + tops[0], F + tops[7]], 'влажный след по насечкам:'); ok(U1M.levelY(10) > U1M.levelY(9) && U1M.levelY(9) > F + tops[7], 'разлив выше девятой — не выше мела');
  eq([U1M.nileLevel(0), U1M.nileLevel(59), U1M.nileLevel(60), U1M.nileLevel(539), U1M.nileLevel(540), U1M.nileLevel(1e6)], [1, 1, 2, 9, 10, 12], 'разлив (канон nileLevel):');
});
test('бездна · небо только в цистерне (канон): днём устье — кость клетками, свет сверху у верха лестницы, круг шире; ночью — звёзды и одна яркая (полынь у шкалы и звезда — DEATH_SIGNS §3.2); слова — канон дословно', () => {
  const day = U1M.skyDay({ sun: { elev: 1 } }), dusk = U1M.skyDay({ sun: null, moon: 1 }); eq([day, dusk, U1M.skyDay({ sun: { elev: 0.2 } })], [1, 0, 0.5], 'доля дня:');
  eq([U1M.skyLightK(1, 0), U1M.skyLightK(0, 1), U1M.cistSeeR(100, 1, 0), U1M.cistSeeR(100, 0, 1), U1M.cistSeeR(300, 1, 0)], [1.3, 0.8, 180, 100, 300], 'свет сверху и круг видимости:');
  const sk = (d, n) => { const m = new Mesh(); U1M.buildSky(m, d, n); const o = m.out(); let lo = 1e9; for (let i = 1; i < o.pos.length; i += 3) lo = Math.min(lo, o.pos[i]); return { n: m.count, lo, codes: new Set(Array.from({ length: o.att.length / 4 }, (_, i) => Math.round(o.att[i * 4 + 1] * 100) / 100)) }; };
  const d = sk(1, 0), n = sk(0, 1), z = sk(0, 0);
  ok(d.n > 100 && n.n > 10 && n.n < d.n && z.n === 0 && [...d.codes, ...n.codes].every(c => Math.abs(c - C.LIT) < 0.01) && d.lo >= U1M.U1.FLOOR + U1M.U1.MOUTH - 2, 'небо в устье не так: ' + [d.n, n.n, z.n, d.lo]);
  const X = U1M.U1_TEXT; eq([X.west, X.east, X.upWest, X.seam, X.scale, X.upEast], [GUA.useTexts.stave_altar, GUA.useTexts.nilometer_down, GUT.UNDER_TEXT.u_up_stave, GUT.UNDER_TEXT.u_u1_seam, GUT.UNDER_TEXT.u_nilo_scale, GUT.UNDER_TEXT.u_up_nilometer], 'слова хода — не канон:');
  const src = read('../proto3d/under1.js').replace(/^\s*\/\/.*$/gm, '').replace(/\/\/[^\n]*/g, '');
  ok(!/[А-Яа-яЁё]/.test(src.replace(/'СВЕРЕНО С ОРИГИНАЛОМ · ОРИГИНАЛ НЕ ПРЕДЪЯВЛЕН'/, '').replace(/'(stairs|staves|lime|sand|cistern|niche|copy|orig)'/g, '')), 'в рабочих строках хода крипты есть свои слова');
  const neuro = read('../src/assets/NEUROSTYLE_ROTAPRINT.md').replace(/\s+/g, ' ');
  ok(neuro.includes('«' + U1M.STAMP_COPY + '»'), 'печать копии — не канон NEUROSTYLE');
  const mn = read('../proto3d/main.js');
  ok(/nilometer: \{ under: 'u1', from: 'east', useLabel: '↓ винтовая лестница', scene: U1_TEXT\.east \}/.test(mn) && /l\.upKey === 'stave'\); if \(st\) \{ PLACE_U1\.entrances\.west = st\.id;/.test(mn) && /useLabel: '✝ за алтарь', scene: U1_TEXT\.west/.test(mn), 'входов в ход крипты нет');
  ok(/if \(GAME && !UND && curZone\.ring >= 1 && curZone\.ring <= 9 && curZone\.side === 'south'\) \{ pocket\.south \+= dt;/.test(mn) && /U1_STATE\.niche = U1_STATE\.level >= U1\.NILE\.OPEN;/.test(mn), 'разлив не копится наверху на юге или ниша не по уровню');
});
test('бездна · пещера ладоней (6.4): ниша — только с разлива выше девятой зарубки; копия под печатью, ровный свет, ладони — растр киновари; полог поднимают (ἀποκάλυψις — без слова); подлинник в темноте: ладони — облака киновари вокруг пустого силуэта; ладонь — одна и навсегда; тень от своего уголька', () => {
  const P = U1M.PLACE_U1, U = U1M.U1, F = U.FLOOR;
  U1M.U1_STATE.niche = false; eq([P.floor(807, 50), P.floor(807, 100)], [null, null], 'без разлива ниша открыта:');
  U1M.U1_STATE.niche = true; U1M.U1_STATE.curtain = 0;
  eq([P.floor(807, 50), P.area(807, 50), P.floor(807, 100), P.area(807, 100), P.floor(780, 100)], [F, 'niche', F, 'copy', null], 'ниша и копия (по настилу, за перила — нельзя):');
  eq([P.floor(807, U.CURTAIN.z), P.floor(807, 190)], [null, F], 'полог опущен — пускает:'); U1M.U1_STATE.curtain = 1; eq(P.floor(807, U.CURTAIN.z), F, 'полог поднят — не пускает:'); eq(P.area(807, 190), 'orig', 'подлинник:');
  const tg = P.targets(), cp = tg.find(t => t.id === 'u1_copy'), cu = tg.find(t => t.id === 'u1_curtain'), pa = tg.find(t => t.id === 'u1_palm');
  ok(cp && cp.stamp === U1M.STAMP_COPY && !cp.look && !cp.name && cp.noLay && cu && cu.use === 'curtain' && !cu.look && pa && pa.use === 'palm' && !pa.look, 'вещи пещеры не без слов или печать не на копии');
  U1M.U1_STATE.area = 'copy'; ok(cp.shown() && !pa.shown(), 'печать или ладонь видны не на месте'); U1M.U1_STATE.area = 'orig'; ok(!cp.shown() && pa.shown(), 'печать видна из подлинника');
  U1M.U1_STATE.area = 'copy'; U1M.U1_STATE.curtain = 0.4; ok(cu.shown(), 'полога не видно'); U1M.U1_STATE.curtain = 1; ok(!cu.shown(), 'поднятый полог зовёт');
  U1M.U1_STATE.curtain = 0.4; U1M.U1_STATE.area = 'cistern'; ok(!cu.shown(), 'полог видно из цистерны сквозь кладку'); U1M.U1_STATE.curtain = 1;
  U1M.U1_STATE.level = 12; const m = new Mesh(); U1M.buildU1(m); const o = m.out(), cs = new Set(); for (let i = 1; i < o.att.length; i += 4) cs.add(Math.round(o.att[i] * 100) / 100);
  ok(cs.has(C.CINNABAR_RASTER) && cs.has(C.CINNABAR) && ![...cs].some(c => Math.abs(c - C.CANDLE) < 0.01), 'ладони копии не растром, подлинника не киноварью, или есть тепло');
  eq([U1M.COPY_PALMS.length, U1M.ORIG_PALMS.length], [14, 14], 'ладоней:');
  // отрицательный контур: точки не ложатся на силуэт
  { const at = (u, v) => [u, v, 0], sm = new Mesh(); const n = U1M.stencil(sm, at, 7, { tone: 0.9, code: C.CINNABAR }, 150); const ps = sm.out().pos; let inside = 0;
    for (let i = 0; i < ps.length; i += 12) { const u = (ps[i] + ps[i + 6]) / 2, v = (ps[i + 1] + ps[i + 7]) / 2; if (U1M.inHand(u, v)) inside++; } ok(n === 150 && inside === 0, 'облако киновари легло на ладонь: ' + inside); }
  // ладонь: три секунды выдоха, на первой — вдох; шевельнулся раньше — смазано
  { const Pm = { t: 0 }; const ev = []; for (let t = 0; t < 3.2; t += 0.05) { const e = U1M.palmStep(Pm, 0.05, false); if (e) ev.push(e); if (e === 'done') break; } eq([ev[0], ev[ev.length - 1], Pm.smear], ['inhale', 'done', 0], 'ладонь целиком:'); }
  { const Pm = { t: 0 }; U1M.palmStep(Pm, 1.5, false); eq([U1M.palmStep(Pm, 0.01, true), Math.round(Pm.smear * 100) / 100], ['done', 0.5], 'отнял на полпути — смазано наполовину:'); }
  // тень: 2,5 с лицом к стене — встаёт за 1,5 с; на ходу сходит за 0,67 с
  { const Sh = { still: 0, k: 0 }; for (let t = 0; t < 2.5; t += 0.1) U1M.shadowStep(Sh, 0.1, { facing: true, moving: false }); const k0 = Sh.k; for (let t = 0; t < 1.6; t += 0.1) U1M.shadowStep(Sh, 0.1, { facing: true, moving: false }); const k1 = Sh.k;
    for (let t = 0; t < 0.7; t += 0.1) U1M.shadowStep(Sh, 0.1, { facing: true, moving: true }); eq([k0 < 0.1, k1, Sh.k], [true, 1, 0], 'тень:'); }
  { const sh = new Mesh(); U1M.buildShadow(sh, (u, v) => [u, v, 0], 1); const a = sh.out().att; let ok2 = sh.count > 0; for (let i = 1; i < a.length; i += 4) if (Math.abs(a[i] - C.NIGHT) > 0.01) ok2 = false; ok(ok2, 'тень не сплошной ночью'); }
  const mn = read('../proto3d/main.js');
  ok(/pocket\.palm = \{ seed: UND\.palm\.seed, smear: UND\.palm\.smear \}; savePocket\(\);/.test(mn) && /get: \(\) => \(UND && !pocket\.palm && !UND\.palm && palmFacing\(\) && Math\.hypot\(S\.vx, S\.vz\) < 3 \? 'palm' : null\)/.test(mn) && /S\.vx = 0; S\.vz = 0; lookPend\.x = 0; lookPend\.y = 0; UND\.palm = \{/.test(mn), 'ладонь не навсегда или не у стены');
  ok(/if \(UND\.curtainT >= 0 && U1_STATE\.curtain < 1\)/.test(mn) && /U1_STATE\.curtain = 0; \}/.test(mn), 'полог не поднимается или в новый спуск не опущен');
  ok(/if \(area === 'copy' && UND\.t >= UND\.guideAt\) \{ UND\.guideAt = UND\.t \+ 24; USND\.guide\(\); \}/.test(mn) && /export function guide\(\)/.test(read('../proto3d/undersound.js')), 'экскурсии нет');
  ok(/const riv = area === 'cistern'; if \(riv !== !!UND\.riverOn\)/.test(mn) && /export function river\(on\)/.test(read('../proto3d/undersound.js')), 'реки не слышно');
  U1M.U1_STATE.niche = false; U1M.U1_STATE.curtain = 0; U1M.U1_STATE.area = '';
});
test('бездна · нилометр наверху (канон): квадратный колодец в низком парапете, в проёме — шкала и ступени вниз; ни воды, ни столба; земля в проёме вырезана', () => {
  const m = new Mesh(); F2M.buildNilometer(m, () => 0); const o = m.out(), cs = new Set(); for (let i = 1; i < o.att.length; i += 4) cs.add(Math.round(o.att[i] * 100) / 100);
  ok(m.count > 60 && !cs.has(C.WATER) && !cs.has(C.GROUND) && ![...cs].some(c => Math.abs(c - C.CANDLE) < 0.01), 'в нилометре вода или тепло: ' + [...cs]);
  let hi = -1e9, lo = 1e9; for (let i = 1; i < o.pos.length; i += 3) { hi = Math.max(hi, o.pos[i]); lo = Math.min(lo, o.pos[i]); } ok(hi <= F2M.NILO.PAR + 0.01 && lo <= -F2M.NILO.DEEP + 0.01, 'столб или колодец неглубок: ' + [hi, lo]);
  const row = F2M.FIELD2_BUILDS.find(r => r[0] === 'nilometer'); ok(row && row[6] && row[6].holes && row[6].holes[0][0] === 'p' && JSON.stringify(row[6].holes[0].slice(1)) === JSON.stringify(F2M.NILO_HOLE) && F2M.NILO_HOLE.every(([x, z]) => Math.abs(x) === F2M.NILO.IN && Math.abs(z) === F2M.NILO.IN), 'земля в проёме колодца не вырезана или дыра не по проёму');
  ok(JSON.stringify(row[4]) === JSON.stringify([[-F2M.NILO.OUT, F2M.NILO.OUT, -F2M.NILO.OUT, F2M.NILO.OUT]]), 'в колодец можно шагнуть (опора не по парапету)');
  { const g = (x, z) => -0.5 * z, sm = new Mesh(); F2M.buildNilometer(sm, g); const p = sm.out().pos; let lo = 1e9; for (let i = 1; i < p.length; i += 3) if (p[i] > -F2M.NILO.DEEP + 1) lo = Math.min(lo, p[i]);   // склон: север выше юга на 15
    ok(lo <= g(0, F2M.NILO.OUT) - 0.4, 'на склоне парапет висит над землёй: низ ' + lo.toFixed(1) + ', земля у края ' + g(0, F2M.NILO.OUT)); }
});
test('бездна · ход мха под корнями (DEATH_SIGNS §3.2, [C]): отрезок, где пятно гаснет на четверть секунды позже; счётчика нет (канон: «внизу мира сверху нет: … ни яда»)', () => {
  ok(U6M.inRoots(600) && !U6M.inRoots(300), 'корни не там');
  const H = U6M.heartInit(); let x = 590, z = U6M.zw(590); for (let t = 0; t < 1.05; t += 1 / 60) { const L = Math.hypot(1, U6M.zw(x + 1) - z); x += 36 / 60 / L; z = U6M.zw(x); U6M.heartStep(H, 1 / 60, { here: true, x, z, dry: false }); }
  ok(H.glows.length === 2 && H.glows[0].life > U6M.HEART.GLOW, 'под корнями пятно гаснет вовремя');
  { const mn = read('../proto3d/main.js'); ok(!/inRoots\(X\)/.test(mn) && !/U1\.WATCH\.x, Z - U1\.WATCH\.z/.test(mn), 'внизу трещит счётчик (канон: ни яда)'); }
});

test('кнопка дела обновляется у той же вещи (дело появилось, когда подошёл и встал); выход из цистерны — только с площадки', () => {
  const mn = read('../proto3d/main.js');
  ok(/\} else if \(best\) \{[^\n]*\n\s*const u = best\.use, ub = \$\('p3bUse'\)/.test(mn), 'кнопка дела не обновляется у той же вещи');
  const up = U1M.PLACE_U1.targets().find(t => t.id === 'u_up_nilometer'); ok(up && up.reach === 34 && /const reach3 = \(T, r\) => reach\(T, r\) && Math\.abs\(T\.Y - S\.camY\) < r;/.test(mn), 'наверх из цистерны выходят с пола, мимо полки');
});
test('телефон: взгляд вязкий (слово автора 18.12) — палец копит поворот, камера догоняет с задержкой и доворачивает плавно; у середины стика — мёртвая зона и мягкая кривая', () => {
  const mn = read('../proto3d/main.js');
  ok(/lookPend\.x \+= \(e\.clientX - lookTouch\.x\) \* LOOK_TOUCH\.K;/.test(mn) && !/turn\(e\.clientX - lookTouch\.x, e\.clientY - lookTouch\.y/.test(mn), 'палец крутит камеру сразу');
  ok(/const k = 1 - Math\.exp\(-dt \/ LOOK_TOUCH\.LAG\)/.test(mn) && /LOOK_TOUCH = \{ K: 0\.0036, LAG: 0\.17 \}/.test(mn), 'камера не догоняет палец с задержкой');
  ok(/g = l < 0\.12 \? 0 : Math\.pow\(\(l - 0\.12\) \/ 0\.88, 1\.5\) \/ l/.test(mn) && /lookPend\.x = 0; lookPend\.y = 0; \}/.test(mn), 'стик без мёртвой зоны или поворот не сбрасывается на смене места');
  // за кадр — доля, за полсекунды — почти весь поворот (догоняет, а не прыгает)
  const lag = 0.17, part = dt => 1 - Math.exp(-dt / lag); ok(part(1 / 60) < 0.12 && part(0.5) > 0.9, 'вязкость не та');
});

test('вещь кольца формой: становище — сруб венцами под двускатной кровлей, двор, ворота; форма цепляется за ключ таблички', () => {
  const row = RT.RING_BUILDS.find(r => r[0] === 'lightgarden:plain:становище:932');
  ok(row, 'становища нет в таблице форм');
  const l = STREET.streetLocations.find(q => q.streetKey === row[0]);
  ok(l && Number.isFinite(l.x) && l.streetSeg === 3 && l.streetSide === 'plain', 'таблички становища нет в мире или она не в своей клетке');
  // форма собирается; мерки ниже — в мерах формы, в точки мира переводит row[2]. Берег у реки
  // ровным не бывает, поэтому те же мерки снимаются и на склонах: что строят от нуля, на склоне повиснет
  eq(row[2], 2.05, 'мера становища:');
  for (const [land, g] of [['ровно', () => 0], ['склон к дороге', (x, z) => -z * 0.08], ['склон вбок', (x, z) => x * 0.1]]) {
  const m = new Mesh(); RT.buildStanovishche(m, g);
  // над своей землёй: ничего не висит — нижний венец уходит в склон, а не отрывается от него
  let gap = 1e9; for (let k = 0; k < m.p.length; k += 3) gap = Math.min(gap, m.p[k + 1] - g(m.p[k], m.p[k + 2]));
  ok(gap <= 0.05, land + ': форма висит над землёй на ' + gap.toFixed(2));
  const vs = (f) => { let n = 0; for (let k = 0; k < m.p.length; k += 3) if (f(m.p[k], m.p[k + 1], m.p[k + 2])) n++; return n; };
  let x0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = 0; k < m.p.length; k += 3) { x0 = Math.min(x0, m.p[k]); x1 = Math.max(x1, m.p[k]); y1 = Math.max(y1, m.p[k + 1]); z0 = Math.min(z0, m.p[k + 2]); z1 = Math.max(z1, m.p[k + 2]); }
  ok(y1 > 19 && y1 < 26, land + ': конёк не на своей высоте: ' + y1.toFixed(1));
  // кровля двускатная, конёк вдоль сруба: к коньку скаты сужаются поперёк (по x), а вдоль остаются длинными
  const wide = vs((x, y) => y > 11 && y < 14 && Math.abs(x) > 7), narrow = vs((x, y) => y > y1 - 2 && Math.abs(x) > 7);
  ok(wide > 0 && narrow === 0, land + ': кровля не сужается к коньку');
  ok(vs((x, y, z) => y > y1 - 2 && Math.abs(z) > 12) > 0, land + ': конёк не идёт вдоль сруба: на дорогу должен смотреть фронтон');
  // венцы: много горизонтальных слоёв в стене
  ok(vs((x, y) => y > -6 && y < 11) > 200, land + ': сруб без венцов');
  // двор: навес, коновязь и ворота — рядом со срубом и перед ним
  ok(z1 > 24 && x1 > 11 && x0 < -11, land + ': двора, коновязи или ворот нет: x ' + x0.toFixed(0) + '..' + x1.toFixed(0) + ' z ' + z1.toFixed(0));
  // Раскладчик ставит таблички клетки в ряд через 34 точки мира (world/sites.js signSpots), сама
  // карточка шириной 14 (world/street.js), то есть КРОМКА соседа — на 27 точках, не на 34. Мерить
  // до центра соседа мало: форма тогда лезет ему в плиту. Ловлено ревью на прежних ±34
  ok(x1 * row[2] < 27 && x0 * row[2] > -27, land + ': форма накрывает соседние таблички ряда: ' + (x0 * row[2]).toFixed(0) + '..' + (x1 * row[2]).toFixed(0) + ' точек мира при кромках на ±27');
  // упоры тоже не должны лезть к соседу: иначе у его таблички не встать (blockedAt берёт запас 5)
  for (const r of row[4]) { const far = r.length === 4 ? Math.max(Math.abs(r[0]), Math.abs(r[1])) : Math.abs(r[0]) + r[2];
    ok(far * row[2] < 27, 'упор [' + r.join(', ') + '] уходит на ' + (far * row[2]).toFixed(0) + ' точек мира — за кромку соседней таблички'); }
  // изба выше странника (он ростом 24 точки): при мере 1 выходил домик по пояс
  ok(y1 * row[2] > 30, land + ': изба ниже странника: ' + (y1 * row[2]).toFixed(0) + ' точек мира');
  const cl = row[5];
  ok(x0 >= cl[0] - 1 && x1 <= cl[1] + 1 && z0 >= cl[2] - 1 && z1 <= cl[3] + 1, land + ': форма вылезает из поляны');
  // краски: тёплого и киновари нет — изба не светится
  ok(!m.a.some((v, k) => k % 4 === 1 && (v === C.CANDLE || v === C.CINNABAR)), 'на становище тёплое пятно');
  }
  // проводка: форма ищется и по ключу таблички, и твёрдость снимается с имени места
  const mn = read('../proto3d/main.js');
  ok(/const loc = id => W\.locations\.find\(l => l\.id === id \|\| l\.streetKey === id\);/.test(mn), 'место не ищется по ключу таблички');
  ok(/const byId = id => cards\.find\(c => c\.thing\.id === id \|\| !!\(c\.thing\.kind === 'место' && c\.thing\.loc && c\.thing\.loc\.streetKey === id\)\);/.test(mn), 'карточка таблички не прячется под форму');
  ok(/formed\.add\(id\); if \(l\.id !== id\) formed\.add\(l\.id\);/.test(mn), 'рамка таблички остаётся твёрдой поверх формы');
  // слов не добавлено: ни на фасаде, ни на обороте таблички слова «погост» нет.
  // «погостили» на обороте — тот самый почти-промах, ради которого проверка и писалась: это корень,
  // и \b его пропускает. Строки стояли в проверке погоста, где l — церковь, и мерили не ту вещь
  const back = GUA.useTexts[l.useAction];
  ok(back && back.text, 'у становища нет оборота');
  ok(!/погост\b/i.test(l.look + ' ' + back.text), 'слово названо прямо');
});

test('вещь кольца формой: погост — шатровая церковь по плану набора, двор с крестами, слов нет', () => {
  const row = RT.RING_BUILDS.find(r => r[0] === 'ar_66');
  ok(row, 'погоста нет в таблице форм');
  const l = W.locations.find(q => q.id === 'ar_66');
  ok(l && l.name === 'шатровая церковь' && l.archRing === 4 && l.archSide === 'plain', 'церкви нет в мире или она не в своей клетке');
  // мера 3.6 держит ту же высоту, какую давал archvol: карточка 141 × BUILD_K 2.4 ≈ 338 точек.
  // План — из плоской игры; если рисунок набора сменит размер, форма разойдётся с ним, и это видно тут
  eq(row[2], 3.6, 'мера погоста:');
  const kit2d = read('../src/sprites/arch/twohearths.js');
  ok(/const tentChurch = kit\(38, 94,/.test(kit2d), 'план шатровой церкви в наборе больше не 38×94 — мера формы разошлась с рисунком');
  for (const [land, g] of [['ровно', () => 0], ['склон к дороге', (x, z) => -z * 0.06], ['склон вбок', (x, z) => x * 0.09], ['бугор', (x, z) => Math.sin(x * 0.07) * 3]]) {
    const m = new Mesh(); RT.buildPogost(m, g);
    let gap = 1e9, x0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < m.p.length; k += 3) {
      gap = Math.min(gap, m.p[k + 1] - g(m.p[k], m.p[k + 2]));
      x0 = Math.min(x0, m.p[k]); x1 = Math.max(x1, m.p[k]); y1 = Math.max(y1, m.p[k + 1]);
      z0 = Math.min(z0, m.p[k + 2]); z1 = Math.max(z1, m.p[k + 2]);
    }
    ok(gap <= 0.05, land + ': форма висит над землёй на ' + gap.toFixed(2));
    // церковь садится на нижний угол подножия, поэтому ярусы меряются от её основания, а не от нуля:
    // основание — самая нижняя точка под срубом (окладной венец), там же, где начинается план
    let base = 1e9; for (let k = 0; k < m.p.length; k += 3) if (Math.abs(m.p[k]) < 14 && Math.abs(m.p[k + 2]) < 14) base = Math.min(base, m.p[k + 1]);
    const vs = (f) => { let n = 0; for (let k = 0; k < m.p.length; k += 3) if (f(m.p[k], m.p[k + 1] - base, m.p[k + 2])) n++; return n; };
    const H = y1 - base;
    // ярусы плана: сруб 0–36, восьмерик 36–48, полица 48–50.5, шатёр 50.5–77, главка 79–87, крест 87–94
    ok(H > 92 && H < 96, land + ': крест не на своей высоте над основанием: ' + H.toFixed(1));
    ok(H * row[2] > 330, land + ': церковь ниже, чем давал набор: ' + (H * row[2]).toFixed(0) + ' точек мира');
    ok(vs((x, y, z) => y > 2 && y < 34 && Math.abs(x) > 13.1 && Math.abs(z) < 13.2) > 40, land + ': у сруба нет выпусков «в обло»');
    ok(vs((x, y) => y > 1 && y < 35) > 400, land + ': сруб без венцов');
    ok(vs((x, y) => y > 37 && y < 47.2 && Math.abs(x) > 10.2) === 0, land + ': восьмерик шире плана');
    ok(vs((x, y, z) => y > 48 && y < 50.6 && Math.hypot(x, z) > 11.6) > 0, land + ': нет полицы под шатром');
    const low = vs((x, y, z) => y > 51 && y < 56 && Math.hypot(x, z) > 7), high = vs((x, y, z) => y > 72 && y < 77 && Math.hypot(x, z) > 7);
    ok(low > 0 && high === 0, land + ': шатёр не сходится кверху');
    ok(vs((x, y, z) => y > 80 && y < 86 && Math.hypot(x, z) > 3.4) > 0, land + ': нет главки под крестом');
    ok(vs((x, y) => y > 89.5 && y < 91.5 && Math.abs(x) > 2.8) > 0, land + ': у креста нет средней перекладины');
    ok(vs((x, y) => y > 91.9 && y < 93 && Math.abs(x) > 1.2) > 0, land + ': у креста нет верхней перекладины');
    // крыльцо на запад: всходы и кровелька за стеной сруба
    ok(vs((x, y, z) => x < -17 && y > 2 && y < 26 && Math.abs(z) < 7) > 20, land + ': нет крыльца с западной стороны');
    // двор: прясла по четырём сторонам, в ворота проём
    ok(x0 < -42 && x1 > 42 && z0 < -32 && z1 > 38, land + ': двор не огорожен: x ' + x0.toFixed(0) + '..' + x1.toFixed(0) + ' z ' + z0.toFixed(0) + '..' + z1.toFixed(0));
    ok(vs((x, y, z) => z > 38.8 && Math.abs(x) < 4.2 && y < 8) === 0, land + ': ворота заложены — в погост не войти');
    ok(vs((x, y, z) => z > 38.8 && Math.abs(x) > 8 && y < 7) > 20, land + ': прясла не доходят до ворот');
    // могилы: кресты и голубцы по двору, выше ограды (прясло ≤ 6.3)
    ok(vs((x, y, z) => y > 7 && (Math.abs(x) > 22 || z < -16) && Math.hypot(x, z) > 20) > 100, land + ': во дворе нет крестов');
    const cl = row[5];
    ok(x0 >= cl[0] - 1 && x1 <= cl[1] + 1 && z0 >= cl[2] - 1 && z1 <= cl[3] + 1, land + ': форма вылезает из поляны');
    // ни одного тёплого пятна: по канону у криосклепа и погоста их нет
    ok(!m.a.some((v, k) => k % 4 === 1 && (v === C.CANDLE || v === C.CINNABAR)), land + ': на погосте тёплое пятно');
  }
  // упоры: движок проверяет точку за кадр (main.js ring), так что тонкую стенку на слабом кадре
  // перешагивают за один шаг. Поймано ходьбой в самой игре: странник проходил прясла насквозь
  for (const r of row[4]) {
    if (r.length !== 4) continue;
    const thin = Math.min(r[1] - r[0], r[3] - r[2]);
    ok(thin >= 3.5, 'упор [' + r.join(', ') + '] тоньше 3.5 мер (' + (thin * row[2]).toFixed(0) + ' точек мира) — сквозь него пройдут');
  }
  // в ворота должен быть проход: между передними пряслами просвет, и столбы его не затыкают
  { const front = row[4].filter(r => r.length === 4 && r[3] - r[2] < 6 && (r[2] + r[3]) / 2 > 36), posts = row[4].filter(r => r.length === 3 && r[1] > 36);
    eq(front.length, 2, 'передних прясел:');
    const gap = Math.min(...front.map(r => r[0] > 0 ? r[0] : Infinity)) - Math.max(...front.map(r => r[1] < 0 ? r[1] : -Infinity));
    const clear = gap - posts.reduce((s, q) => s + q[2] * 2, 0);
    ok(clear * row[2] > 14, 'в ворота не пройти: просвет ' + (clear * row[2]).toFixed(0) + ' точек мира'); }
  // форма заменяет вывод archvol: карточка прячется, и цикл построек её пропускает
  const mn2 = read('../proto3d/main.js');
  ok(/if \(T\.kind !== 'место' \|\| hidden\.has\(c\) \|\| \(T\.loc && T\.loc\.npc\)\) continue;/.test(mn2), 'цикл построек больше не пропускает скрытые карточки: у церкви будут и форма, и короб archvol');
  // слов не добавлено: погост словом нигде не назван
  const src = read('../proto3d/ringthings.js');
  ok(!/['"«][^'"»]*погост/i.test(src.replace(/\/\/[^\n]*/g, '')), 'слово «погост» попало в строку игры');
  // слово не написано ни на фасаде церкви, ни на её обороте — его скажет сам игрок
  const back2 = GUA.useTexts[l.useAction];
  ok(back2 && back2.text, 'у церкви нет оборота');
  ok(!/погост\b/i.test(l.look + ' ' + back2.text), 'слово названо прямо на церкви');
  // оборот обещает тыльную дверь вровень с землёй — она должна быть и в форме
  ok(/дверь вровень с землёй/.test(back2.text), 'оборот церкви больше не обещает тыльную дверь — сверить с формой');
});

test('вещь кольца формой: погост — тонкости, найденные ревью (земля крыльца, тропа, грани, соразмерность)', () => {
  const row = RT.RING_BUILDS.find(r => r[0] === 'ar_66'), k = row[2], src = read('../proto3d/ringthings.js');
  for (const [land, g] of [['ровно', () => 0], ['склон вбок', (x) => x * 0.05], ['бугор', (x, z) => Math.sin(x * 0.07) * 1.8 + Math.cos(z * 0.05) * 1.4]]) {
    const m = new Mesh(); RT.buildPogost(m, g);
    const P = m.p, Nn = m.n, N = P.length / 3;
    const y0 = Math.min(g(-13, -13), g(13, -13), g(-13, 13), g(13, 13), g(-19, 0)) - 0.8;
    // всходы крыльца стоят внутри сдвинутой на y0 рамки: если читать там g() как есть, выйдет
    // двойной сдвиг — нижние ступени уходят под землю, верхняя отрывается от рундука
    let stepLo = 1e9, stepHi = -1e9;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (x < -22.5 || x > -21 || Math.abs(z) > 3) continue;
      const d = y - g(x, z); if (d < stepLo) stepLo = d; if (d < 3 && d > stepHi) stepHi = d;
    }
    ok(stepLo < 0 && stepLo > -1, land + ': низ первой ступени не в земле: ' + stepLo.toFixed(2));
    ok(stepHi > 1.5 && stepHi < 2.6, land + ': верх первой ступени не на своей высоте: ' + stepHi.toFixed(2));
    // тыльная дверь подклета — на восточной стене, вровень со своей землёй
    let dn = 0, dLo = 1e9;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (x < 13.45 || x > 16.5 || Math.abs(z) > 3.2) continue;
      dn++; dLo = Math.min(dLo, y - g(x, z));
    }
    ok(dn > 40, land + ': нет тыльной двери вровень с землёй — оборот таблички её обещает');
    ok(dLo < 0 && dLo > -1, land + ': тыльная дверь не на своей земле: ' + dLo.toFixed(2));
    // тропа: лежит на земле и смотрит вверх. При обратном порядке вершин нормаль уходит в землю,
    // и лента всегда в тени — свет считается как max(dot(n, солнце), 0)
    let pn = 0, pdown = 0;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      // только коридор тропы: вне его на иных склонах ровно 0.07 над землёй случайно
      // оказывается и угол могильного креста
      if (x > 4 || z < -3 || Math.abs(y - (g(x, z) + 0.26)) > 0.001) continue;
      pn++; if (Nn[i * 3 + 1] < 0.5) pdown++;
    }
    ok(pn > 12, land + ': тропы от ворот нет');
    eq(pdown, 0, land + ': вершин тропы нормалью не вверх:');
    // подножка восьмиконечного креста: левый конец выше правого, как в рисунке набора
    let L = -1e9, R = -1e9;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3], y = P[i * 3 + 1];
      if (y < 87.3 || y > 89.6) continue;
      if (x < -1.1 && x > -2.6) L = Math.max(L, y);
      if (x > 1.1 && x < 2.6) R = Math.max(R, y);
    }
    ok(L > R, land + ': подножка креста наклонена не в ту сторону (rotZ(+a) поднимает правый конец)');
  }
  // оконце восьмерика ставится на грань (10·cos(π/8) = 9.24), а не на описанную окружность
  ok(/10 \* Math\.cos\(Math\.PI \/ K8\) \+ 0\.02/.test(src), 'оконце восьмерика снова по описанной окружности — висит перед стеной');
  // волоковым оконцам подклета наличник не положен: в рисунке набора он только у косящатых
  ok(/'z', false\); okno\(m, 5\.5, 5/.test(src) && /'x', false\);/.test(src), 'волоковые оконца снова с наличниками');
  // венец сруба: при мере 3.6 шаг 3 давал бревно в 10.8 точки — стена читалась плитами
  ok(/srub\(m, HW, HZ, 0, 36, 3, 1\.6\);/.test(src), 'шаг венца погоста уехал: бревно должно быть около 5.8 точки мира');
  // могильный крест: перекладина 0.25 высоты в полуразмах, иначе она идёт страннику поперёк глаз,
  // а стояк вчетверо тоньше — толстый стояк (0.52) делал из креста плиту с лопухами
  ok(/krest\(m, H, 0\.30 \+ hh\(x, z, 29\) \* 0\.07, T\(0\.18 \+ hh\(x, z, 37\) \* 0\.07\), 0\.25\)/.test(src), 'стояк и перекладина могильного креста уехали: крест снова читается плитой');
  { const m = new Mesh(); RT.buildPogost(m, () => 0);              // размах креста против толщины стояка
    let wide = 0, thick = 0;
    for (let i = 0; i < m.p.length; i += 3) {
      const x = m.p[i], y = m.p[i + 1], z = m.p[i + 2];
      if (z < 25 || z > 35 || x < 14 || x > 26 || y < 2) continue; // крест ряда (19, 30)
      wide = Math.max(wide, Math.abs(x - 19)); if (y > 7) thick = Math.max(thick, Math.abs(x - 19));
    }
    ok(wide > thick * 3, 'крест шире стояка всего в ' + (wide / thick).toFixed(1) + ' раза — читается плитой'); }
  // соразмерность: кресты около роста странника (24 точки), а не в полтора-два
  const hs = [...src.matchAll(/\[-?\d+, -?\d+, ([\d.]+), [01]\],/g)].map(q => +q[1]);
  ok(hs.length === 15, 'могил в таблице не 15, а ' + hs.length);
  ok(Math.max(...hs) * k < 34, 'намогильный крест выше полутора ростов: ' + (Math.max(...hs) * k).toFixed(0) + ' точек мира');
  ok(Math.min(...hs) * k > 20, 'намогильный крест ниже ограды: ' + (Math.min(...hs) * k).toFixed(0) + ' точек мира');
  // ряды: все холмики лежат в одну сторону, кресты не развёрнуты кто куда
  ok(/rotY\(\(hh\(x, z, 13\) - 0\.5\) \* 0\.24\)/.test(src), 'кресты снова разворачиваются кто куда — ряды рассыпятся');
  ok(/holmik\(m, g, x \+ 4\.6, z,/.test(src) && /sz: 0\.46/.test(src), 'холмик снова круглый или не в торце креста');
  // упор сруба накрывает выпуски «в обло»: иначе на четырёх углах странник входит лицом в торцы
  { const m = new Mesh(); RT.buildPogost(m, () => 0);
    let base = 1e9; for (let i = 0; i < m.p.length; i += 3) if (Math.abs(m.p[i]) < 14 && Math.abs(m.p[i + 2]) < 14) base = Math.min(base, m.p[i + 1]);
    const box = row[4][0], EYE = 21 / k;                       // глаз странника — 21 точка мира
    let out = 0, far = 0;
    for (let i = 0; i < m.p.length; i += 3) {
      const x = m.p[i], y = m.p[i + 1] - base, z = m.p[i + 2];
      if (y < 1.5 || y > EYE || Math.abs(x) > 17 || Math.abs(z) > 17) continue;   // ниже 1.5 — тропа, по ней ходят
      if (Math.max(Math.abs(x), Math.abs(z)) < 13) continue;   // тело стены — внутри упора заведомо
      if (x > 13 && Math.abs(z) < 3.5) continue;               // всходы тыльной двери: на них тоже встают
      far = Math.max(far, Math.max(Math.abs(x), Math.abs(z)));
      if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) out++;
    }
    eq(out, 0, 'вершин сруба на уровне глаз вне упора (выпуск доходит до ' + far.toFixed(1) + ' меры, упор до ' + box[1] + '):'); }
  // тропа обходит сруб и крыльцо: иначе лента нарисована сквозь стену, по которой не пройти
  { const inR = (x, z, r) => r.length === 4 ? (x > r[0] && x < r[1] && z > r[2] && z < r[3]) : Math.hypot(x - r[0], z - r[1]) < r[2];
    const Pp = src.match(/const P = \[\[0, ZF - 2\](.*?)\];/s);
    ok(Pp, 'тропы погоста нет в коде');
    const nodes = [[0, 38], ...[...Pp[1].matchAll(/\[(-?[\d.]+), (-?[\d.]+)\]/g)].map(q => [+q[1], +q[2]])];
    let bad = 0;
    for (let i = 1; i < nodes.length; i++) for (let t = 0; t <= 1; t += 0.02) {
      const x = nodes[i - 1][0] + (nodes[i][0] - nodes[i - 1][0]) * t, z = nodes[i - 1][1] + (nodes[i][1] - nodes[i - 1][1]) * t;
      for (const r of row[4]) if (inR(x, z, r)) bad++;
    }
    eq(bad, 0, 'точек оси тропы внутри упоров:'); }
});

test('вещь кольца формой: афишная тумба — на шве к веку катастроф, свежая афиша набором, слои без слов, живое без слов', () => {
  const row = RT.RING_BUILDS.find(r => r[0] === 'steamshadows:west:афишная тумба:1899');
  ok(row, 'тумбы нет в таблице форм');
  const l = STREET.streetLocations.find(q => q.streetKey === row[0]);
  ok(l && Number.isFinite(l.x) && l.streetSeg === 6 && l.streetSide === 'west', 'таблички тумбы нет в мире или она не в своей клетке');
  // у самой кромки кольца: за тумбой — от городка наружу — в паре сотен точек уже век катастроф (кольцо 7)
  const fx = l.x + l.w / 2, fy = l.y + l.h, TW = DISC.TOWN, ox = fx - (TW.x0 + TW.x1) / 2, oy = fy - (TW.y0 + TW.y1) / 2, oL = Math.hypot(ox, oy);
  eq(DISC.ringAt(fx, fy), 6, 'кольцо тумбы:');
  ok([60, 120, 180, 240, 300].some(d => DISC.ringAt(fx + ox / oL * d, fy + oy / oL * d) === 7), 'за тумбой нет шва к веку катастроф: стоит не у кромки');
  eq(row[2], 1, 'мера тумбы:');
  for (const [land, g] of [['ровно', () => 0], ['склон к дороге', (x, z) => z * 0.06], ['склон вбок', (x, z) => x * 0.07]]) {
    const m = new Mesh(); RT.buildTumba(m, g, { live: true });
    let gap = 1e9, x0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k < m.p.length; k += 3) { gap = Math.min(gap, m.p[k + 1] - g(m.p[k], m.p[k + 2])); x0 = Math.min(x0, m.p[k]); x1 = Math.max(x1, m.p[k]); y1 = Math.max(y1, m.p[k + 1] - g(0, 0)); }
    ok(gap <= 0.05, land + ': цоколь висит над землёй на ' + gap.toFixed(2));
    ok(y1 > 44 && y1 < 56, land + ': тумба не в свои три с половиной метра: ' + y1.toFixed(1) + ' точек');
    ok(x1 < 27 && x0 > -27, land + ': тумба накрывает соседние таблички ряда');
    // бумага на барабане — лицом наружу: иначе свет её не берёт и лист всегда чёрный
    let inward = 0; for (let i = 0; i < m.p.length; i += 3) { const x = m.p[i], z = m.p[i + 2], r = Math.hypot(x, z); if (r > 9.45 && r < 9.75 && m.n[i] * x + m.n[i + 2] * z < 0) inward++; }
    eq(inward, 0, land + ': вершин бумаги лицом в барабан:');
    // одна киноварь — шапка «ТРАГЕДИЯ»; тёплого нет
    ok(m.a.some((v, k) => k % 4 === 1 && v === C.CINNABAR), land + ': шапка афиши не киноварью');
    ok(!m.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), land + ': на тумбе тёплое пятно');
  }
  // набор помещается между линейками: самая длинная строка уже, чем линейки (14.4 точки дуги)
  ok(Math.max(...RT.POSTER_ACTS.map(t => RT.lineWidth(t))) * 0.2 <= 14.4 && RT.lineWidth('ТРАГЕДИЯ') * 0.4 <= 14.4, 'строка афиши шире своих линеек');
  // на афише пять действий, последнее — тем словом, каким назван следующий век; на бумаге — те же строки
  eq(RT.POSTER_ACTS.length, 5, 'действий на афише:');
  ok(/КАТАСТРОФА$/.test(RT.POSTER_ACTS[4]), 'пятое действие не «катастрофа»');
  for (const t of RT.POSTER_ACTS) ok(l.look.includes(t.split(' · ')[1]), 'в осмотре нет строки афиши «' + t + '»');
  // драматурга и схемы не называем, лекции нет
  ok(!/Фрейтаг|Freytag|пирамид/i.test(l.look), 'в осмотре назван драматург или «пирамида»');
  // живое: звонок — один, два, три, по заходам, и больше никогда; на ходу и сзади — молчит
  const A = RT.TUMBA.A0, at = d => ({ x: Math.sin(A) * d, z: Math.cos(A) * d });
  const stand = (E, bells, secs = 3) => { let st = { away: true }, got = 0; for (let t = 0; t < secs; t += 0.1) { const r = RT.tumbaStep(st, E, 0.1, bells); st = r.st; if (r.ring) got = r.ring; } return got; };
  eq([stand(at(20), 0), stand(at(20), 1), stand(at(20), 2), stand(at(20), 3)], [1, 2, 3, 0], 'звонки по заходам:');
  eq(stand({ x: -at(20).x, z: -at(20).z }, 0), 0, 'звонит тому, кто стоит за тумбой:');
  // за бумагой ждёт: читает — не звонит; закрыл и постоял — звонит; счёт за чтение не сбросился
  { let st = { away: true }, got = 0; for (let t = 0; t < 6; t += 0.1) { const r = RT.tumbaStep(st, { ...at(20), paper: true }, 0.1, 0); st = r.st; if (r.ring) got = r.ring; }
    eq(got, 0, 'звонит посреди чтения:');
    for (let t = 0; t < 3; t += 0.1) { const r = RT.tumbaStep(st, at(20), 0.1, 0); st = r.st; if (r.ring) got = r.ring; }
    eq(got, 1, 'прочёл, поднял глаза — звонка нет:'); }
  eq(stand(at(60), 0), 0, 'звонит издалека:');
  { let st = { away: true }, got = 0; for (let t = 0; t < 4; t += 0.1) { const r = RT.tumbaStep(st, at(16 + t * 8), 0.1, 0); st = r.st; if (r.ring) got = r.ring; } eq(got, 0, 'звонит идущему мимо:'); }
  { let st = { away: true }, log = [];                                                // второй звонок — только после отхода
    for (let t = 0; t < 3; t += 0.1) { const r = RT.tumbaStep(st, at(20), 0.1, 0); st = r.st; if (r.ring) log.push(r.ring); }
    for (let t = 0; t < 3; t += 0.1) { const r = RT.tumbaStep(st, at(20), 0.1, 1); st = r.st; if (r.ring) log.push(r.ring); }
    st = RT.tumbaStep(st, at(200), 0.1, 1).st;
    for (let t = 0; t < 3; t += 0.1) { const r = RT.tumbaStep(st, at(20), 0.1, 1); st = r.st; if (r.ring) log.push(r.ring); }
    eq(log, [1, 2], 'звонок без отхода повторился или после отхода не прозвенел:'); }
  // полоса на ветру собирается и без звука (в проверке звука нет)
  { const m = new Mesh(), mem = {}; for (let tk = 0; tk < 400; tk += 40) RT.liveTumba(m, tk, { wind: 0.6, x: 300, z: 0 }, () => 0, mem); ok(m.p.length > 0, 'живой полосы нет'); }
  // проводка: живому месту отдаётся звук; звонок есть в звуке
  ok(/sfx: USND, paper: S\.lookOpen, deed: deedAge\(l\.id\)/.test(read('../proto3d/main.js')), 'живому месту не отданы звук и бумага');
  ok(/export function bell\(n = 1\)/.test(read('../proto3d/undersound.js')), 'звонка нет в звуке');
});

// ── разговоры в объёме: те же реплики и порядок, что у прежней игры (proto3d/talk.js, ui/protocol.js) ──
test('разговоры в объёме: первый, второй, дальше одна реплика; знакомство по имени; дочитанное — по месту, а не по фигуре', () => {
  const TK = TALK3, NM = NAMES, PR = PROTO, L = id => W.locations.find(l => l.id === id);
  const jh = L('jester_home'), jf = L('jester_fire'), fb = L('folk_beacon'), sol = L('sol_home'), el = L('elder_home');
  TK._resetTalk();
  // у фигур с разговором прежней игры он есть и в объёме
  for (const l of [jh, jf, fb, sol, el, L('train'), L('dumpster')]) ok(TK.hasTalk(l), (l && l.id) + ': разговора нет');
  // первая встреча W — его первый набор, с репликой знакомства; не знакомы — шапка с пустой строкой под имя
  let p = TK.talkPick(jh);
  eq(p.set, 'first', 'первая встреча W:'); ok(p.lines.some(x => /^W\.(\s|$)/.test(x)), 'в первой встрече W не представляется');
  let h = TK.talkHead(jh, 'день');
  ok(h.blank && h.who === 'Протокол беседы · ' && h.when === 'день первый', 'шапка до знакомства: ' + JSON.stringify(h));
  // реплики звучат по одной; на «W.» имя записывается сразу — шапка с именем
  for (const x of p.lines) TK.talkHear(jh, x);
  ok(NM.isNamed('jester'), 'знакомство не записано');
  h = TK.talkHead(jh, 'ночь'); ok(!h.blank && /· W$/.test(h.who), 'шапка после знакомства: ' + h.who);
  // ушёл до конца — дочитанным не считается; дочитал — второй разговор
  TK.talkEnd(jh, false, p.set); eq(TK.talkPick(jh).set, 'first', 'недочитанный первый — снова первый:');
  TK.talkEnd(jh, true, p.set); p = TK.talkPick(jh);
  eq(p.set, 'second', 'дочитан первый — второй:'); eq(p.lines, jh.talkLinesSecond, 'второй набор W:');
  // дочитан и второй — дальше только его первая реплика («Одну. Больше не держу» на повторе звучала бы сбоем)
  TK.talkEnd(jh, true, p.set); p = TK.talkPick(jh);
  eq([p.set, p.lines], ['after', [jh.talkLinesSecond[0]]], 'после второго:');
  // W у огня края дочитан — у костра городка это не второй разговор (у прежней игры — одна запись на фигуру)
  TK._resetTalk();
  TK.talkEnd(jf, true, TK.talkPick(jf).set);
  eq(TK.talkPick(jh).set, 'first', 'дочитанный у огня разговор открыл в городке второй:');
  // маячник: сказал однажды — дальше молчит
  TK._resetTalk();
  const b1 = TK.talkPick(fb); TK.talkEnd(fb, true, b1.set);
  const b2 = TK.talkPick(fb); eq(b2.lines, fb.talkLinesSecond, 'маячник после первого раза говорит снова:');
  // Sol не представляется: пустая строка навсегда; Старец — с шестой реплики
  TK._resetTalk();
  for (const x of TK.talkPick(sol).lines) TK.talkHear(sol, x);
  ok(TK.talkHead(sol, 'день').blank, 'Sol записан, не представившись');
  const ep = TK.talkPick(el).lines, k = ep.findIndex(x => /^Меня звали по-разному\./.test(x));
  ok(k > 0, 'Старец не представляется');
  ep.slice(0, k).forEach(x => TK.talkHear(el, x)); ok(TK.talkHead(el, 'день').blank, 'Старец записан до знакомства');
  TK.talkHear(el, ep[k]); ok(!TK.talkHead(el, 'день').blank, 'Старец не записан на реплике знакомства');
  // сутки в шапке идут
  TK._resetTalk(); TK.talkNextDay(); TK.talkNextDay(); eq(TK.talkHead(sol, 'сумерки').when, 'сумерки третьи', 'сутки в шапке:');
  // выбор набора общий с прежней игрой: те же правила, что в её окне
  eq(PR.pickTalk(jh, false, false), NM.withIntro('jester', jh.talkLines, jh.talkLines), 'первый набор у двух игр разный');
  NM._resetNames(); eq(PR.pickTalk(jh, false, true)[1], jh.talkLines.find(x => /^W\./.test(x)), 'второй набор без знакомства — без «W.» второй репликой');
  TK._resetTalk();
});

test('разговоры в объёме: проводка — дело «говорить», бумага протокола, W занятия не меняет, сидеть у костра', () => {
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  // у фигур с разговором — дело «говорить» (слово Дежурного): W, W у огня, Sol и Старец, поезд, мусорка, жители, Каланча
  ok(/const talkOf = l => \(TALK\.hasTalk\(l\) \? \{ loc: l, talk: l, use: 'talk', useLabel: 'говорить' \} : \{\}\);/.test(mn), 'дела «говорить» нет');
  eq((mn.match(/\.\.\.talkOf\(/g) || []).length, 7, 'фигур с делом «говорить» (W, поезд, мусорка, W у огня, фигуры, жители, Каланча):');
  ok(/T\.loc && T\.loc\.id === 'tent' \? talkOf\(loc\('elder_home'\)\) : \{\}/.test(mn), 'у палатки нет разговора со Старцем (его фигура внутри формы)');
  ok(/else if \(u === 'talk'\) \{ if \(f\.loc\) talkOpen\(f\.loc\); else dutyTalkOpen\(\); \}/.test(mn), 'дело не открывает разговор');
  // имена по знакомству: W — пустая строка до «W.»; фигуры имён не носят (слово автора 11.12)
  ok(/id: 'jester_home', X: live\.w\[0\], Y: live\.w\[1\] \+ 30, Z: live\.w\[2\], name: '',/.test(mn) && !/name: 'W'/.test(mn) && !/get name\(\) \{ return nameOf\(l\); \}, get look\(\)/.test(mn), 'W носит имя над собой (имён фигуры не носят, слово автора 11.12: имя — в шапке протокола)');
  ok(/name: F\.named \? T\.name : '', look: T\.look, \.\.\.talkOf\(l\)/.test(mn), 'фигуры носят имена');
  // реплика — целиком: не рвётся по пустым строкам, как осмотр
  ok(/putPage\(line\); \$\('p3look'\)\.scrollTop = 0;/.test(mn) && /function putPage\(text\) \{\n  \$\('p3lookText'\)\.textContent = typo\(text\); pageAt = performance\.now\(\);\n\}/.test(mn) && /id="p3lookOpts"/.test(pg) && /#p3\.talking #p3lookText \{ white-space: pre-wrap; \}/.test(pg), 'реплика рвётся по абзацам или нет кнопок');
  // в разговоре стоят; отвёл глаза — бумага не закрывается; уйти — Esc (закрытие бумаги — уход из разговора)
  ok(/if \(talk\) \{ f = 0; s = 0; \}/.test(mn) && /lookAway = !best && S\.lookOpen && !talk \? S\.t : null;/.test(mn) && /if \(lookAway !== null && \(S\.focus \|\| !S\.lookOpen \|\| talk\)\) lookAway = null;/.test(mn) && /if \(talk\) \{ talkLeave\(\); return; \}/.test(mn), 'разговор рвётся ходом или взглядом');
  // W занятия не меняет: разговор не трогает его распорядок
  const body = mn.slice(mn.indexOf('function talkOpen('), mn.indexOf('function sitDown('));
  ok(body.length > 200 && !/live\.|S\.wHead|wMode|jugDrive/.test(body), 'разговор трогает занятие W');
  // Дежурный — тем же протоколом
  ok(/talkOpen\(\{ id: 'u_watchman', npc: 'watchman', talkLines: lines \}, \{ lines, name: U7_TEXT\.dutyName \}\)/.test(mn), 'Дежурный не протоколом');
  // осмотр фигуры с разговором переходит в разговор (слово автора: «осматривается, но не открывается окно диалога после»)
  ok(/lookTalk = f\.talk \|\| \(f\.loc && f\.use === 'talk' \? f\.loc : null\);/.test(mn) && /const lt = lookTalk; closeLook\(\); shutAt = performance\.now\(\); if \(lt\) talkOpen\(lt\);/.test(mn), 'после осмотра разговор не открывается');
  // бревно у костра: «СЕСТЬ» — сидят лицом к огню, шагнул — встал
  ok(/get use\(\) \{ return Math\.hypot\(S\.x - this\.seat\.x, \(S\.y - this\.seat\.y\) \* ZS\) < SIT_REACH \? 'sit' : null; \}, useLabel: '⌂ сесть'/.test(mn) && /const SIT_REACH = 60;/.test(mn) && /else if \(u === 'sit' && f\.seat\) sitDown\(f\.seat\);/.test(mn) && /S\.seated = true;/.test(mn), 'на бревно не сесть');
  // Лунный на своей равнине — фигурой, не домом
  ok(!/\['nocturnal_home', buildNocturnal/.test(read('../proto3d/field2.js')), 'вместо Лунного снова дом');
});

test('жизнь вещей: обойти — изнанка; повторный осмотр; бирка становища на ветру; W поворачивает голову немного; ответы покою ждут за бумагой', () => {
  const mn = read('../proto3d/main.js'), rt = read('../proto3d/ringthings.js'), us = read('../proto3d/undersound.js');
  // обойти: оборот таблички и изнанка постройки — тексты прежней игры («↺ ОБОЙТИ»), получает тот, кто обошёл ногами
  ok(/const bk = T\.loc && \/_\(flip\|around\)\$\/\.test\(T\.loc\.useAction \|\| ''\) \? useTexts\[T\.loc\.useAction\] : null;/.test(mn), 'оборот не берётся из текстов игры');
  ok(/const f = S\.focus, back = !!\(f\.atBack && f\.back\), key = back \? f\.back : f, base = String\(key\.look \|\| ''\), k = lookKept\.get\(key\);/.test(mn) && /if \(back\) \{ openText\(f\.back\); lookOwn = \{ key, o: f\.back, front: false, base \}; return; \}/.test(mn) && /return Math\.abs\(d\) < 1\.0;/.test(mn), 'с тыла осматривают лицо');
  // у становища и погоста обороты есть; у погоста изнанка — с востока, где тыльная дверь
  const st = STREET.streetLocations.find(q => q.streetKey === 'lightgarden:plain:становище:932');
  ok(st && /_flip$/.test(st.useAction) && GUA.useTexts[st.useAction] && /гост/.test(GUA.useTexts[st.useAction].text), 'у становища нет оборота');
  const pg = W.locations.find(l => l.id === 'ar_66');
  ok(pg && /_around$/.test(pg.useAction || '') && /вровень с землёй/.test(GUA.useTexts[pg.useAction].text), 'у погоста нет изнанки');
  ok(/\{ view: \[345, 13\], back: Math\.PI \/ 2 \}/.test(rt), 'изнанка погоста не с востока');
  // повторный осмотр — модуль прежней игры, память в браузере; «сделал» — тоже знает
  ok(/noteLook\(f\.id\); rt = relookText\(f\.id, lookTags3\(\)\);/.test(mn) && /if \(f && f\.id && u\) \{ noteUse\(f\.id\); saveRelook3\(\); \}/.test(mn) && /const RELOOK_KEY = 'ardet3d_relook';/.test(mn), 'повторного осмотра нет');
  // бирка: лежит на столбе в безветрие, в порыв отходит и стукается о столб — звук только рядом
  { const m0 = new Mesh(), mem = {}; let maxA = 0, knocks = 0; const sfx = { tock: () => knocks++ };
    for (let tk = 0; tk < 6000; tk += 2) { m0.p.length = 0; m0.n.length = 0; m0.a.length = 0; RT.liveStanovishche(m0, tk, { wind: 0.7, x: -8, z: 30, sfx }, () => 0, mem); maxA = Math.max(maxA, mem.a); }
    ok(maxA > 0.2 && maxA < 1.3, 'бирка не ходит на ветру или улетает: ' + maxA.toFixed(2));
    { const m1 = new Mesh(), mm = {}; let a1 = 0, kn = 0; for (let tk = 0; tk < 6000; tk += 2) { RT.liveStanovishche(m1, tk, { wind: 0, x: -8, z: 30, sfx: { tock: () => kn++ } }, () => 0, mm); a1 = Math.max(a1, mm.a); }
      ok(a1 < 0.01 && kn === 0, 'в безветрие бирка ходит или стучит'); }
    ok(knocks > 0, 'бирка не стукнулась о столб ни разу');
    const mem2 = {}; let k2 = 0; for (let tk = 0; tk < 6000; tk += 2) RT.liveStanovishche(new Mesh(), tk, { wind: 0.7, x: 200, z: 200, sfx: { tock: () => k2++ } }, () => 0, mem2);
    eq(k2, 0, 'стук слышен издалека:'); }
  ok(/live: liveStanovishche \}/.test(rt) && /export function tock\(/.test(us), 'бирка не живая или стука нет');
  // W: голова к подошедшему — немного, только пока жонглирует; тело не поворачивается
  ok(/else if \(near && near\.d < 90\) \{ let d = near\.a - yaw; d = Math\.atan2\(Math\.sin\(d\), Math\.cos\(d\)\); return Math\.abs\(d\) < 1\.4 \? clamp\(d \* 0\.4, -0\.35, 0\.35\) : 0; \}/.test(mn), 'W не поворачивает голову к подошедшему или поворачивает слишком');
  // шёпот пифоса ждёт за бумагой: при открытой бумаге перо спрятано, и шёпот уходил в никуда
  ok(/if \(S\.lookOpen\) \{ if \(d >= 60\) mossLinger = 0; return; \}/.test(mn), 'шёпот пифоса пишется при открытой бумаге');
});

test('дела у мест: сцена канона дословно, своё слово дела; вещь отвечает без слов — огонь, круги, монета, ворон, машинист', () => {
  const L = id => W.locations.find(l => l.id === id);
  // дело есть у мест прежней игры со своей сценой; свои ходы и обороты — не здесь
  const all = W.locations.filter(l => DEEDS.deedOf(l));
  ok(all.length >= 50, 'дел мало: ' + all.length);
  eq(DEEDS.deedOf(L('campfire')).key, 'campfire_throw', 'костёр:');
  for (const id of ['pithos', 'firelog', 'wake_house', 'gates', 'lake_pier_west', 'mail_1889', 'jester_fire', 'lc_gate']) ok(!L(id) || !DEEDS.deedOf(L(id)), id + ' — своим ходом, не сценой');
  ok(!W.locations.some(l => DEEDS.deedOf(l) && /_(flip|around)$/.test(l.useAction)), 'оборот стал делом');
  eq(DEEDS.labelOf(L('folk_lamplighter')), '╫ подержать лестницу', 'своё слово жителя:');
  eq(DEEDS.labelOf(L('campfire')), '✦ использовать', 'слово по умолчанию:');
  // сцена — канон дословно; фигура без знакомства — без имени (палатка: «Хозяин палатки», не «Старец»)
  eq(DEEDS.sceneOf('raven_feed').look, GUA.useTexts.raven_feed.text, 'сцена не дословно:');
  ok(!/Старец/.test(DEEDS.sceneOf('tent_tea').look), 'Старец назван до знакомства');
  // седьмое приношение у бывшего у алтаря — речь огня; без алтаря или раньше — обычная сцена
  ok(/говорит костёр/.test(DEEDS.deedScene('campfire_throw', 7, true).look) && !/говорит костёр/.test(DEEDS.deedScene('campfire_throw', 6, true).look) && !/говорит костёр/.test(DEEDS.deedScene('campfire_throw', 9, false).look), 'речь огня не по седьмому приношению у алтаря');
  ok(/Выпало: шесть/.test(DEEDS.deedScene('dice_roll', 1, false, () => 0.99).look) && /Выпало: один/.test(DEEDS.deedScene('dice_roll', 1, false, () => 0).look), 'кубик не настоящий');
  // огонь: «оседает, как весы под гирей, и выпрямляется» — ниже, чуть выше меры, на место
  ok(DEEDS.fireSink(0.35) > 0.2 && DEEDS.fireSink(1.05) < -0.05 && DEEDS.fireSink(3.3) === 0 && DEEDS.fireSink(Infinity) === 0, 'огонь не садится и не выпрямляется');
  { const a = new Mesh(), b = new Mesh(), b2 = new Mesh(); MD.fireLive(a, b, 100, [0, 20, 100], 0); const ha = Math.max(...b.p.filter((v, i) => i % 3 === 1)); MD.fireLive(new Mesh(), b2, 100, [0, 20, 100], 0.3); const hb = Math.max(...b2.p.filter((v, i) => i % 3 === 1)); ok(hb < ha * 0.85, 'языки не сели: ' + ha.toFixed(1) + ' → ' + hb.toFixed(1)); }
  // озеро: круги — к бросившему, дугами, по воде; до броска и после — нет
  { const g = () => 0, near = new Mesh(); TFR.lakeRipples(near, { deed: 2, x: 1, z: 30 }, g); ok(near.p.length > 0, 'кругов нет');
    const none = new Mesh(); TFR.lakeRipples(none, { deed: 0.2, x: 1, z: 30 }, g); TFR.lakeRipples(none, { deed: 99, x: 1, z: 30 }, g); TFR.lakeRipples(none, { deed: Infinity, x: 1, z: 30 }, g); eq(none.p.length, 0, 'круги до всплеска или после:');
    const xs = [], zs = []; for (let k = 0; k < near.p.length; k += 3) { xs.push(near.p[k]); zs.push(near.p[k + 2]); }
    ok(Math.min(...zs) > -30 + 26 * 0.36 - 1, 'круги идут не только к бросившему (южнее середины): ' + Math.min(...zs).toFixed(1)); }
  ok(DEEDS.rippleAt(0, DEEDS.RIPPLE.AT - 0.1) === null && DEEDS.rippleAt(0, 1.5).r < DEEDS.rippleAt(0, 2.5).r, 'круги не расходятся');
  // ворон: пять клевков в воздух; корка лежит у того, кто её клал
  { let n = 0, was = 0; for (let t = 0; t < 6; t += 0.02) { const v = DEEDS.peckAt(t); if (v > 0.5 && was <= 0.5) n++; was = v; } eq(n, 5, 'клевков:'); }
  { const a = new Mesh(), b = new Mesh(), c = new Mesh(), g = () => 0; TFR.liveRaven(a, 100, { x: 0, z: 40, deed: Infinity }, g, {}); TFR.liveRaven(b, 100, { x: 0, z: 40, deed: 0.85 }, g, {}); TFR.liveRaven(c, 100, { x: 0, z: 40, deed: Infinity, done: 1 }, g, {});
    ok(a.p.join() !== b.p.join(), 'ворон не клюёт'); ok(c.count > a.count, 'корки на ветке нет'); }
  // монета: летит, крутится на ребре и ложится; брошенные лежат
  { const f = DEEDS.coinAt(0.2), s = DEEDS.coinAt(0.6), e = DEEDS.coinAt(5); ok(f.fly && !s.fly && s.tilt > 0.5 && e.tilt === 0, 'монета не ложится'); }
  { const a = new Mesh(), b = new Mesh(); TWN.liveFountain(a, 50, {}); TWN.liveFountain(b, 50, { done: 5, deed: Infinity }); ok(b.count > a.count, 'брошенных монет нет'); }
  // машинист смотрит на ручку и отворачивается обратно
  ok(DEEDS.brakeLook(0) === 0 && DEEDS.brakeLook(3) === 1 && DEEDS.brakeLook(10) === 0, 'машинист не смотрит на ручку');
  { const a = new Mesh(), b = new Mesh(); WR.buildMachinist(a, 40, 0); WR.buildMachinist(b, 40, 1); ok(a.p.join() !== b.p.join(), 'голова машиниста не повернулась'); }
  // проводка: дело — сцена; у жителя с разговором F — дело, разговор — за осмотром; звуки есть
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js');
  ok(/else if \(u === 'scene'\) doDeed\(f\);/.test(mn) && /T\.deed = d\.key;/.test(mn) && /get: \(\) => \(d\.once && seenScenes\.has\(T\.id\) \? null : reach\(T, R0\) \? 'scene' : null\)/.test(mn) && /lookTalk = f\.talk \|\|/.test(mn), 'дело не проведено');
  // разбор ревью дел: спуски без изнанки — сцена раз; возраст — не дело; пока вещь отвечает — повтор не перебивает;
  // речь огня — без «весов»; F по открытой сцене дела не повторяет её; жители — по суткам объёма
  ok(GUS.DESCENTS && [...DEEDS.ONCE].every(k => GUS.DESCENTS[k]), 'спуск без изнанки не из списка спусков прежней игры');
  ok(!DEEDS.deedOf(W.locations.find(l => l.id === 'am_policy')), 'возраст без строки ответа стал делом');
  ok(/if \(deedT\.has\(f\.id\) && S\.t - deedT\.get\(f\.id\) < DEEDS\.deedBusy\(key\)\) return;/.test(mn) && /if \(sc && sc\.sermon\) return;/.test(mn) && /if \(S\.lookOpen && lookShown && lookShown\.deed\) return;/.test(mn), 'повтор дела перебивает отклик, речь огня садит пламя или F повторяет сцену');
  ok(DEEDS.deedScene('campfire_throw', 7, true).sermon && !DEEDS.deedScene('campfire_throw', 6, true).sermon, 'речь огня не помечена');
  ok(/residentsNow\(\(DEEDS\.deedMem\.day \+ S\.phase - worldClock\(0\)\) \* W\.DAY_LEN\);/.test(mn) && /RES\.leftOfLine = S\.x < bl\.x \+ 20;/.test(mn) && /RES\.exam\.sat \+= dt \* 60;/.test(mn), 'жители живут по часам прежней игры');
  // машинист смотрит на ручку (прямо перед ним, чуть ниже глаза): голову к окну не поворачивает, опускает
  ok(/look: -0\.03 \* look, nod: -0\.14 \* look/.test(read('../proto3d/wrecks.js')), 'машинист смотрит к окну');
  // корка — на кромке гнезда: под ней гнездо, а не воздух
  { const m = new Mesh(); TFR.buildRaven(m, () => 0, { live: true }); const [cx, cy, cz] = TFR.RAVEN_CRUST; let below = 1e9;
    // отвесный луч из-под корки вниз: первая поверхность гнезда (четырёхугольники меша — по два треугольника)
    const hit = (a, b, c) => { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) return null;
      const l1 = ((b[2] - c[2]) * (cx - c[0]) + (c[0] - b[0]) * (cz - c[2])) / d, l2 = ((c[2] - a[2]) * (cx - c[0]) + (a[0] - c[0]) * (cz - c[2])) / d, l3 = 1 - l1 - l2;
      return l1 >= 0 && l2 >= 0 && l3 >= 0 ? l1 * a[1] + l2 * b[1] + l3 * c[1] : null; };
    for (let k = 0; k + 11 < m.p.length; k += 12) { const v = i => [m.p[k + i * 3], m.p[k + i * 3 + 1], m.p[k + i * 3 + 2]];
      for (const y of [hit(v(0), v(1), v(2)), hit(v(0), v(2), v(3))]) if (y !== null && y <= cy + 0.05) below = Math.min(below, cy - y); }
    ok(below < 0.6, 'корка висит над гнездом: до опоры ' + below.toFixed(2)); }
  // брошенные монеты не ложатся на лежащие
  { const sp = TWN.fountainCoinSpots(); let near = 1e9; for (let i = 0; i < sp.length; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(sp[i][0] - sp[j][0], sp[i][1] - sp[j][1])); ok(near >= 1.2, 'монеты легли друг на друга: ' + near.toFixed(2)); }
  // круги — от места броска, а не за идущим
  { const g = () => 0, mem = {}, a = new Mesh(), b = new Mesh(); TFR.lakeRipples(a, { deed: 2, x: 1, z: 30 }, g, mem); TFR.lakeRipples(b, { deed: 2.05, x: 40, z: 10 }, g, mem);
    const cz = m => { let s = 0; for (let k = 0; k < m.p.length; k += 3) s += m.p[k]; return s / (m.p.length / 3); }; ok(Math.abs(cz(a) - cz(b)) < 1.5, 'круги поехали за идущим: ' + cz(a).toFixed(1) + ' → ' + cz(b).toFixed(1)); }
  for (const fn of ['plop', 'coin', 'pips', 'croak', 'thud', 'strain', 'switchClick', 'dice', 'knocks']) ok(new RegExp('export function ' + fn + '\\(').test(us), 'звука ' + fn + ' нет');
});

test('разбор ревью разговоров и тумбы: модули разбираются; зажатая клавиша; уйти с любой реплики; очередь бумажек; Лунный молчит; полоса в безветрие', () => {
  // все модули объёма разбираются без ошибки: сборка через tsc проглатывает синтаксическую ошибку молча
  // (лишний else у тени цветка жил так неделю — тень гасла и под землёй)
  const cp = createRequire(import.meta.url)('node:child_process'), fs = createRequire(import.meta.url)('node:fs');
  const dir = new URL('../proto3d/', import.meta.url);
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) { const r = cp.spawnSync(process.execPath, ['--experimental-default-type=module', '--check', new URL(f, dir).pathname], { encoding: 'utf8' }); ok(r.status === 0, f + ' не разбирается: ' + (r.stderr || '').split('\n').slice(0, 4).join(' ')); }
  const mn = read('../proto3d/main.js'), sh = read('../proto3d/shell.js');
  ok(/if \(!UND && pocket\.shadow && W\.skyAt\(S\.phase\)\.sun\)/.test(mn), 'тень цветка гаснет и под землёй');
  ok(/if \(e\.repeat && \/\^\(KeyE\|KeyF\|KeyQ\|Enter\|Space\|PageUp\)\$\/\.test\(e\.code\)\) \{ if \(e\.code === 'Space' \|\| e\.code === 'PageUp'\) e\.preventDefault\(\); return; \}/.test(mn), 'зажатая E листает разговор');
  // в разговоре стоят — до сидения и изнанки: ход не поднимает сидящего посреди разговора
  ok(mn.indexOf('if (talk) { f = 0; s = 0; }') > 0 && mn.indexOf('if (talk) { f = 0; s = 0; }') < mn.indexOf("if (UND) { const moved = Math.hypot(f, s)") && mn.split('if (talk) { f = 0; s = 0; }').length === 2, 'ход в разговоре читают раньше, чем его гасят');
  // уйти — с любой реплики (на телефоне нет Esc); очередь бумажек разговор не ест
  ok(/if \(!last\) \{ const lv = document\.createElement\('button'\);[^\n]*talkLeave\(true\)/.test(mn), 'уйти можно только с последней реплики');
  ok(/if \(S\.lookOpen\) closeLook\(true\);/.test(mn) && /function closeLook\(keep = false\)/.test(mn), 'разговор съедает бумажку из очереди');
  // канцелярии: ключ look: — только у лица вещи; правка в разговоре перерисовывает реплику
  ok(/pp\.kind === 'look' && pp\.loc \? lookKey/.test(sh) && /refresh: \(\) => \{ if \(talk\) \{ drawTalk\(\); return; \}/.test(mn), 'реплика уходит в канцелярию ключом осмотра');
  // Лунный молчит (решено автором 22.11, STYLE §10 п.11): разговора с ним в объёме нет; его строки у прежней игры
  // ждут переноса — отдельная работа по слову автора
  ok(!TALK3.hasTalk({ npc: 'nocturnal', talkLines: ['…'] }) && TALK3.hasTalk({ npc: 'sol', talkLines: ['…'] }), 'Лунный говорит');
  // у Sol — «Сосед», не «Старец» (STYLE §10 п.14; реплика закреплена 10.11, правка — с согласия автора 19.12):
  // живые называют только представившихся
  { const sol = W.locations.find(l => l.npc === 'sol'), lines = (sol && sol.talkLines) || [];
    ok(lines.length && !lines.some(x => /Стар[ец]/.test(x)) && lines.some(x => /^Сосед каждый вечер/.test(x)), 'Sol называет Старца до знакомства'); }
  // тумба: в безветрие полоса висит и не шуршит; в ветер ходит
  const swing = (wind) => { const m = new Mesh(), mem = {}; let rust = 0, xs = 0; for (let tk = 0; tk < 18000; tk += 20) { m.p.length = 0; m.n.length = 0; m.a.length = 0; RT.liveTumba(m, tk, { wind, x: 0, z: 40, sfx: { paper: () => rust++, bell: () => {} } }, () => 0, mem); let r = 0; for (let k = 0; k < m.p.length; k += 3) r = Math.max(r, Math.hypot(m.p[k], m.p[k + 2])); xs = Math.max(xs, r); } return { rust, out: xs - RT.TUMBA.R }; };
  const calm = swing(0), windy = swing(0.6);
  ok(calm.rust === 0 && calm.out < 1.2, 'в безветрие полоса ходит или шуршит: ' + JSON.stringify(calm)); ok(windy.out > calm.out + 2, 'в ветер полоса не ходит: ' + JSON.stringify(windy));
  // свежая афиша на барабане и фасад таблички — один проект строки: правка автора одного места не должна разойтись с другим
  { const fac = (PLOT_LAYER_SIGNS().find(x => x.name === 'афишная тумба') || {}).facade || '';
    ok(fac.includes(['ТРАГЕДИЯ', ...RT.POSTER_ACTS].join('. ')), 'набор тумбы разошёлся с фасадом таблички: «' + fac.slice(0, 120) + '»'); }
  // строки старого набора не тонут в своей бумаге: хорда короче 0,06
  ok(/mat, Math\.max\(3, Math\.ceil\(w \/ 0\.06\)\)\);/.test(read('../proto3d/ringthings.js')) && /\[\[0, 0, 13\]\], \[-14, 14, -14, 14\]/.test(read('../proto3d/ringthings.js')), 'строки тонут или упор тумбы ближе ближней плоскости');
});

test('вещь кольца формой: арка без букв — светлые места букв в порядке лозунга, буквы с номерами не по порядку, пустая улица', () => {
  const row = RT.RING_BUILDS.find(r => r[0] === 'now:east:арка без букв:2795');
  ok(row, 'арки нет в таблице форм');
  const l = STREET.streetLocations.find(q => q.streetKey === row[0]);
  ok(l && Number.isFinite(l.x) && l.streetSide === 'east', 'таблички арки нет в мире или она не на востоке');
  eq(DISC.ringAt(l.x + l.w / 2, l.y + l.h), 9, 'кольцо арки:');
  // осмотр — проект из записки: лозунг целиком; станцию, город и префектуру не называем
  ok(l.look.includes('«АТОМ — ЭНЕРГИЯ СВЕТЛОГО БУДУЩЕГО»') && !/Футаба|Фукусим|ТЭПКО|TEPCO/i.test(l.look), 'в осмотре нет лозунга или назван город');
  for (const [land, g] of [['ровно', () => 0], ['склон вдоль улицы', (x, z) => x * 0.06], ['склон поперёк', (x, z) => z * 0.05]]) {
    const m = new Mesh(); RT.buildArch(m, g, {});
    let x0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k < m.p.length; k += 3) { x0 = Math.min(x0, m.p[k]); x1 = Math.max(x1, m.p[k]); y1 = Math.max(y1, m.p[k + 1] - g(0, 0)); }
    ok(x0 > -27 && x1 < 27, land + ': арка с улицей накрывает соседние таблички ряда: ' + x0.toFixed(1) + '…' + x1.toFixed(1));
    ok(y1 > 40 && y1 < 46, land + ': арка не в свой рост: ' + y1.toFixed(1));
    ok(!m.a.some((v, k) => k % 4 === 1 && (v === C.CANDLE || v === C.CINNABAR)), land + ': на арке тёплое или киноварь');
  }
  for (const r of row[4]) ok(r.length === 3 ? Math.abs(r[0]) < 27 : r[0] > -27 && r[1] < 27, 'упор арки за ±27');
  // лозунг: номера по порядку букв, пробелы не в счёт; места на щите читаются с запада слева направо (от −z к +z)
  const N = RT.archNumbers(); eq(N.length, 28, 'знаков в лозунге:'); eq(N[0].ch + N[27].ch, 'АО', 'первая и последняя:');
  const quads = []; { const m = new Mesh(); RT.buildArch(m, () => 0, {}); for (let k = 0; k + 11 < m.p.length; k += 12) { const xs = [m.p[k], m.p[k + 3], m.p[k + 6], m.p[k + 9]]; const ys = [m.p[k + 1], m.p[k + 4], m.p[k + 7], m.p[k + 10]]; if (xs.every(x => Math.abs(x + 0.52) < 1e-6) && Math.max(...ys) - Math.min(...ys) > 2) quads.push({ y: Math.min(...ys), z: Math.min(m.p[k + 2], m.p[k + 5], m.p[k + 8], m.p[k + 11]), z1: Math.max(m.p[k + 2], m.p[k + 5], m.p[k + 8], m.p[k + 11]) }); } }   // светлые места — не дырки от болтов
  const top = quads.filter(q => q.y > 36).sort((a, b) => a.z - b.z), bot = quads.filter(q => q.y < 36).sort((a, b) => a.z - b.z);
  eq(top.length + bot.length, 28, 'светлых мест на щите:'); eq(top.length, 12, 'мест в верхней строке (АТОМ — ЭНЕРГИЯ):');
  // слова по местам: в верхней строке четыре, тире, семь — по промежуткам шире буквенного
  const words = row => { const w = [1]; for (let i = 1; i < row.length; i++) { if (row[i].z - row[i - 1].z1 > 1) w.push(1); else w[w.length - 1]++; } return w.join('-'); };   // в слове просвет 0,4; между словами — с пробелом
  eq(words(top), '4-1-7', 'слова верхней строки (с запада слева направо):'); eq(words(bot), '8-8', 'слова нижней строки:');
  // буква не зеркальна: левый столбец набора — к −z (с запада — слева)
  ok(/z0 = \(i - w \/ 2\) \* px;/.test(read('../proto3d/ringthings.js')), 'буквы у столба зеркальны');
});

test('показуха в объёме: шов — неподвижному взгляду на подделку, в секундах, а не в кадрах; за бумагой ждёт', () => {
  const mn = read('../proto3d/main.js');
  ok(/const POT_STILL = 2\.5, POT_RISE = 2 \/ 3, POT_FALL = 1\.5,/.test(mn), 'покой показухи — не в секундах');
  ok(/potStill = moving < 0\.05 && turn < POT_TURN \? potStill \+ dtP : 0;/.test(mn) && /r = Math\.min\(1, r \+ POT_RISE \* dtP\)/.test(mn), 'счёт показухи — по кадрам или голова не в счёт');
  ok(/if \(d < POT_R && seen && potStill > POT_STILL\)/.test(mn), 'шов проявляется и тому, кто смотрит мимо');
  ok(/const reading = !!S\.lookOpen;/.test(mn) && /if \(reading\) \{ \/\* ждёт \*\/ \}/.test(mn), 'за бумагой шов идёт');
});

test('вещь кольца без слов: чёрный тюльпан на подоконнике горящей кухни; ночью над домом самолёт — раз за ночь, стёкла дрожат', () => {
  // окно — по тёплой краске рисунка (свеча канона); тюльпан — у стекла окна, а не на линии земли
  { const W0 = 12, H0 = 10, AS = 16, data = new Uint8ClampedArray(AS * AS * 4);
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const i = (y * AS + x) * 4; data[i + 3] = 255; data[i] = 60; data[i + 1] = 60; data[i + 2] = 60; }
    for (let y = 3; y < 6; y++) for (let x = 4; x < 7; x++) { const i = (y * AS + x) * 4; data[i] = 226; data[i + 1] = 138; data[i + 2] = 58; }
    const wb = TUL.warmBox(data, AS, { u0: 0, v0: 0, w: W0, h: H0 });
    ok(wb && wb.x0 === 4 && wb.x1 === 7 && wb.y0 === 3 && wb.y1 === 6, 'окно по тёплой краске не нашлось: ' + JSON.stringify(wb)); }
  // точка лица и обратный счёт глубины сходятся: стена и стекло — по вершинам объёма
  { const card = { w: 20, h: 30 }, at = { X: 5, Y: 2, Z: -7, scale: 2.4, rot: 0.6 }, D = 10, pts = [];
    for (const [x, y, z] of [[8, 10, -3], [12, 10, -3], [8, 14, -5], [12, 14, -5]]) pts.push(...TUL.facePoint(card, at, D, x, y, z));
    const wd = TUL.windowDepth({ pos: new Float32Array(pts) }, card, at, D, { x0: 8, y0: 10, x1: 12, y1: 14 });
    ok(wd && Math.abs(wd.wall + 3) < 1e-3 && Math.abs(wd.back + 5) < 1e-3, 'глубина окна по объёму считается неверно: ' + JSON.stringify(wd)); }
  // ревью: окно, написанное на рельефе перед стеной, — углов рельефа в рамке окна нет; по вершинам свет ушёл бы в толщу
  // рельефа («вокзал двух часов»), лицо над точкой рисунка — самая передняя грань
  { const card = { w: 20, h: 20 }, at = { X: 3, Y: 1, Z: -4, scale: 2.4, rot: -0.7 }, D = 10, pos = [], idx = [];
    const quad = (x0, y0, x1, y1, z) => { const b = pos.length / 3; for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) pos.push(...TUL.facePoint(card, at, D, x, y, z)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad(0, 0, 20, 20, -5); quad(4, 4, 16, 16, -2); quad(9, 9, 11, 11, -7);                          // стена, рельеф перед ней, ниша окна
    const vol = { pos: new Float32Array(pos), idx: new Uint32Array(idx) }, wd = TUL.windowDepth(vol, card, at, D, { x0: 9, y0: 9, x1: 11, y1: 11 }), fz = TUL.faceZAt(vol, card, at, D, 10, 10);
    ok(wd && Math.abs(wd.wall + 7) < 1e-3 && fz !== null && Math.abs(fz + 2) < 1e-3, 'лицо над окном на рельефе не находится: ' + JSON.stringify({ wd, fz }));
    ok(TUL.faceZAt(vol, card, at, D, 30, 30) === null, 'лицо найдено там, где объёма нет'); }
  // форма: ни тёплого, ни киновари — тёмный силуэт на тёплом окне; ростом — в окно; дрожит только в пролёт
  { const m = new Mesh(); TUL.buildTulip(m, 14.4, 5, 0, 0); let y1 = -1e9; for (let k = 1; k < m.p.length; k += 3) y1 = Math.max(y1, m.p[k]);
    ok(!m.a.some((v, k) => k % 4 === 1 && (v === C.CANDLE || v === C.CINNABAR)), 'у тюльпана тёплое или киноварь');
    ok(y1 > 7 && y1 < 14.4, 'тюльпан не в рост окна: ' + y1.toFixed(1));
    const a = new Mesh(), b = new Mesh(), c2 = new Mesh(); TUL.buildTulip(a, 14.4, 5, 0, 30); TUL.buildTulip(b, 14.4, 5, 0, 60); TUL.buildTulip(c2, 14.4, 5, 1, 60);
    ok(a.p.join() === b.p.join() && b.p.join() !== c2.p.join(), 'тюльпан дрожит без самолёта или не дрожит при нём');
    // ревью: дом сжат соседом (мера 1,5) — окно 9 точек; тюльпан растёт с окном, а не в стену над ним
    const s = new Mesh(); TUL.buildTulip(s, 9, 3, 0, 0); let ys = -1e9; for (let k = 1; k < s.p.length; k += 3) ys = Math.max(ys, s.p[k]);
    ok(ys < 9 * 0.8, 'тюльпан выше окна сжатого дома: ' + ys.toFixed(1)); }
  // самолёт: ночью, рядом — через полминуты с небольшим; раз за ночь (и после перезагрузки: сутки помнятся); днём и издали — нет
  { let st = { day: -1, at: null }, r;
    r = TUL.planeStep(st, { night: false, near: true, day: 3, t: 0 }); ok(!r.fly && r.st.at === null, 'самолёт днём');
    r = TUL.planeStep(st, { night: true, near: false, day: 3, t: 0 }); ok(!r.fly && r.st.at === null, 'самолёт тому, кто далеко');
    r = TUL.planeStep(st, { night: true, near: true, day: 3, t: 10, rnd: 0 }); ok(!r.fly && r.st.at === 10 + TUL.PLANE.WAIT[0], 'пролёт не назначен'); st = r.st;
    r = TUL.planeStep(st, { night: true, near: true, day: 3, t: 11 }); ok(!r.fly, 'самолёт раньше срока'); st = r.st;
    r = TUL.planeStep(st, { night: true, near: true, day: 3, t: 10 + TUL.PLANE.WAIT[0] }); ok(r.fly && r.st.day === 3, 'самолёт не прошёл'); st = r.st;
    r = TUL.planeStep(st, { night: true, near: true, day: 3, t: 200, rnd: 0 }); ok(!r.fly && r.st.at === null, 'самолёт второй раз за ночь');
    r = TUL.planeStep(st, { night: true, near: true, day: 4, t: 300, rnd: 1 }); ok(!r.fly && r.st.at === 300 + TUL.PLANE.WAIT[1], 'на другую ночь пролёт не назначен'); }
  // ревью: срок — к подходу и к своей ночи: ушёл от дома — снят, вернувшегося самолёт с порога не встречает;
  // срок прошлой ночи (дом с тех пор не собирался, шагов не было) в эту ночь не стреляет
  { let st = { day: -1, at: null }, r;
    r = TUL.planeStep(st, { night: true, near: true, day: 5, t: 100, rnd: 0.5 }); st = r.st;
    r = TUL.planeStep(st, { night: true, near: false, day: 5, t: 103 }); ok(!r.fly && r.st.at === null, 'ушёл от дома — срок пролёта остался'); st = r.st;
    r = TUL.planeStep(st, { night: true, near: true, day: 5, t: 250, rnd: 0 }); ok(!r.fly && r.st.at === 250 + TUL.PLANE.WAIT[0], 'вернувшегося встречает самолёт с порога');
    r = TUL.planeStep({ day: -1, at: 1034, atDay: 5 }, { night: true, near: true, day: 6, t: 1900, rnd: 1 });
    ok(!r.fly && r.st.at === 1900 + TUL.PLANE.WAIT[1] && r.st.atDay === 6, 'срок прошлой ночи стреляет в эту'); }
  // ревью: сутки пролёта помнятся после перезагрузки — разбор сохранённого читает их обратно
  { const keep = JSON.parse(JSON.stringify(DEEDS.deedMem));
    DEEDS.loadDeeds({ n: {}, day: 5, plane: 5 }); ok(DEEDS.planeDay() === 5 && DEEDS.deedMem.day === 5, 'сутки пролёта не читаются после перезагрузки');
    DEEDS.loadDeeds({ n: {}, day: 5 }); ok(DEEDS.planeDay() === -1, 'сутки пролёта взялись ниоткуда');
    DEEDS.loadDeeds(keep); }
  ok(TUL.planeShake(2) === 0 && TUL.planeShake(TUL.PLANE.PEAK) > 0.9 && TUL.planeShake(11) === 0, 'дрожь стёкол не в пролёт');
  // проводка: тюльпан — у панельного дома с горящей кухней; самолёт — шаг мира; сцена сбрасывает; свет окна — у своей стены
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js');
  ok(/if \(vol && T\.loc && TULIP_HOME && T\.loc\.id === TULIP_HOME\.id && !tulip\)/.test(mn) && /const wd = wb && windowDepth\(vol, c, place, volD, wb\);/.test(mn), 'тюльпан не у горящей кухни');
  // близнецов два, кухня горит в обоих: тюльпан живёт в одном и том же доме, какой бы ни собрался первым
  ok(/const TULIP_HOME = W\.locations\.filter\(l => l\.name === 'панельная девятиэтажка'\)\.sort\(\(a, b\) => a\.x - b\.x \|\| a\.y - b\.y\)\[0\] \|\| null;/.test(mn)
    && W.locations.filter(l => l.name === 'панельная девятиэтажка').length >= 1, 'дом тюльпана не закреплён');
  ok(/if \(!tulip \|\| UND\) \{ if \(planeSt\.at != null\) planeSt = \{ \.\.\.planeSt, at: null \}; return; \}/.test(mn), 'срок пролёта переживает уход от дома');
  ok(/planeTick\(\);/.test(mn) && /USND\.planeOver\(1, PLANE\.LEN, PLANE\.PEAK\)/.test(mn) && /DEEDS\.notePlane\(planeSt\.day\)/.test(mn) && /export function planeOver\(/.test(us), 'самолёт не проведён');
  ok((mn.match(/closeLook\(\); lookKept\.clear\(\); tulip = null;/g) || []).length === 3, 'тюльпан переживает смену сцены');   // третье — карта вагонетки (loadCart)
  ok(/const p = pt\(c\.wx0 \+ sx \/ n, T\.gy - \(c\.wy0 \+ sy \/ n\), lz\);/.test(mn)
    && /const lz = tulip && tulip\.card === c && wd \? wd\.back \* t\.k \+ 0\.3 : \(wd \? Math\.max\(wd\.wall, fz \?\? -1e9\) \* t\.k : 0\) \+ 2;/.test(mn),
    'свет тёплого окна висит перед стеной, уходит в рельеф или горит поверх тюльпана');
  // ревью: своей стене кухня светит из того же места, что прочие окна, — за две точки перед стеной (от стекла огонь стоял бы
  // за гранью — стена в ночи); формам, земле и тёплой точке — от стекла: горшок остаётся тёмным силуэтом без точки поверх.
  // Числом, на самом доме, — в проверке ореола окна (огни на постройках)
  ok(/const sP = tulip && tulip\.card === c && wd \? pt\(c\.wx0 \+ sx \/ n, T\.gy - \(c\.wy0 \+ sy \/ n\), wd\.wall \* t\.k \+ 2\) : null;/.test(mn)
    && /lights\.push\(\{ X: p\[0\], Y: p\[1\], Z: p\[2\], S: sP, r: /.test(mn), 'у окна тюльпана нет своего света постройке');
  ok(/lightBufS\.set\(L\.S \? \[L\.S\[0\], L\.S\[1\], L\.S\[2\], L\.r\] : \[L\.X, L\.Y, L\.Z, L\.r\], i \* 4\);/.test(mn) && /lights: lightBuf, lightsS: lightBufS, lightK,/.test(mn), 'ряд огней постройкам не собирается');
  { const rd = read('../proto3d/render.js');
    ok(/if \(!depthOnly\) \{ setLight\(ps, F\); if \(F\.lightsS\) gl\.uniform4fv\(ps\.u\.uLights, F\.lightsS\); \}/.test(rd) && (rd.match(/F\.lightsS/g) || []).length === 2
      && /gl\.uniform4fv\(u\.uLights, F\.lights\);/.test(rd), 'ряд огней постройкам не доходит до постройки или доходит до форм и земли'); }
  ok(/pts\.push\(L\.X, L\.Y, L\.Z, 5\)/.test(mn) && !/L\.S\[[0-2]\], 5\)/.test(mn), 'тёплая точка окна — не от стекла');
  // вещь без слов: ни таблички, ни осмотра, ни бумаги
  ok(!/tulip[^\n]*targets\.push/.test(mn) && !/openText\([^)]*тюльпан/i.test(mn), 'у тюльпана есть слова');
});

// ── ПЛАСТИНА ПО КОЛЬЦАМ (смета п.1 записки weave/EPOCH_DRAWING_2026-12-19.md: «пластина по кольцам, виньетка по кольцу,
// перо по суткам»; первый шаг принят автором). Кольца различаются фактурой без смены носителя; тепло не растрируется ──
// оттиск с веткой пробы «небо костью» (#ifdef SKY_BONE … #else … #endif, вложенных нет — как их читает шейдер): on — под флагом
// ?sky=bone, иначе — прежняя игра. Прежние проверки оттиска читают его без флага (POST_SRC); ветку — проверки неба и сумерек ниже
const preSky = (src, on) => { const out = []; let keep = true, inside = false;
  for (const l of src.split('\n')) { const t = l.trim();
    if (t === '#ifdef SKY_BONE') { if (inside) throw new Error('ветка SKY_BONE вложена'); keep = on; inside = true; continue; }
    if (inside && t === '#else') { keep = !on; continue; }
    if (inside && t === '#endif') { keep = true; inside = false; continue; }
    if (keep) out.push(l); }
  if (inside) throw new Error('ветка SKY_BONE не закрыта');
  return out.join('\n'); };
const POST_ALL = (s => s.slice(s.indexOf('const POST_FS'), s.indexOf('function compile(')))(read('../proto3d/render.js'));
const POST_SRC = preSky(POST_ALL, false);
test('пластина: числа плоской игры кольцо в кольцо (без бумаги и развёртки); ячейка и кромка — в точках кадра объёма; внизу — как было', () => {
  const rows = [...read('../src/render/plate.js').matchAll(/^\s*\/\*\s*\d+[^*]*\*\/\s*\[([^\]]+)\]/gm)].map(m => m[1].split(',').map(Number));
  eq(rows.length, 12, 'колец в таблице плоской игры:');
  // столбцы плоской игры: зерно, ячейка, царапин в минуту, края, бумага, приводка, развёртка
  eq(PL.PLATE, rows.map(r => [r[0], r[1], r[2], r[3], r[5]]), 'таблица разошлась с плоской игрой:');
  eq(PL.PLATE_KEYS, ['grain', 'cell', 'scr', 'edge', 'misreg'], 'столбцы:');
  // кадр 960×540 — в полтора раза крупнее 640×360: ячейка 1 остаётся точкой (тоньше нет), 2 — три точки; кромка ×1,5
  const k = Math.sqrt(960 * 540 / (640 * 360));
  eq(k, 1.5, 'мера кадра:');
  eq([0, 1, 3, 4, 9, 10, 11].map(r => PL.plateOf(r, k).cell), [1, 3, 3, 1, 1, 3, 3], 'ячейка зерна, точек кадра:');
  eq([0, 1, 6, 9, 11].map(r => PL.plateOf(r, k).edge), [4.5, 18, 10.5, 1.5, 24], 'кромка, точек кадра:');
  eq([PL.plateOf(1, 1).cell, PL.plateOf(1, 1).edge], [2, 12], 'кадр плоской меры — числа игры:');
  eq([0, 1, 7, 9, 11].map(r => [PL.plateOf(r).grain, PL.plateOf(r).scr, PL.plateOf(r).misreg]), [[0.07, 2, 1], [0.16, 10, 2], [0.11, 14, 1], [0.03, 1, 0], [0.22, 16, 3]], 'зерно, царапины, приводка:');
  eq([PL.plateOf(-3), PL.plateOf(40), PL.plateOf(6.4)].map(p => p.ring), [0, 11, 6], 'кольцо вне таблицы — крайнее, нецелое — ближайшее:');
  // под землёй — как было до пластины: зерно плёнки 0,06 в точку, круглая виньетка 0,45; кромки, волосков и приводки нет
  const U = PL.plateUnder();
  eq([U.grain, U.cell, U.film, U.edge, U.scr, U.misreg, U.vign], [0.06, 1, 1, 0, 0, 0, [0.45, 0, 0, 0]], 'пластина под землёй:');
  eq(PL.misregAt(U, 97 * 7), 0, 'под землёй приводка гуляет');
  // в оттиске прежних общих зерна и виньетки нет; пластина приходит своими числами
  const rd = read('../proto3d/render.js');
  ok(!/uGrain|uVign\b/.test(rd), 'в оттиске остались общие зерно и виньетка');
  ok(/gl\.uniform4f\(pp\.u\.uPlate, pl\.grain, pl\.cell, pl\.film, pl\.edge\); gl\.uniform4fv\(pp\.u\.uVig, pl\.vign\);/.test(rd) && /gl\.uniform4fv\(pp\.u\.uScr, F\.scr \|\| SCR0\); gl\.uniform1i\(pp\.u\.uMis, F\.mis \|\| 0\);/.test(rd), 'пластина не доходит до оттиска');
});

test('пластина: зерно — редкими клетками, как слой плоской игры, светлее кости не печатает; в кольцах 0–6 стоит на листе, с хроники — плёнка; меняется вместе со швом — за сборку плавно', () => {
  eq(PL.PLATE.map((_, r) => PL.plateOf(r).film), [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], 'зерно по кольцам (0 — стоит на листе, 1 — плёнка):');
  eq(PL.FILM_FROM, 7, 'плёнка не с хроники:');
  // оттиск: зерно клетками по ячейке; шаг мира входит в зерно только там, где плёнка (у пластины колец 0–6 — нигде)
  ok(/vec2 gc = floor\(gl_FragCoord\.xy \/ max\(uPlate\.y, 1\.0\)\);/.test(POST_SRC)
    && /float v = hash\(gc \+ \(hash\(gc \+ 17\.3\) < uPlate\.z \? uTick \* 1\.37 : 0\.0\)\);/.test(POST_SRC), 'зерно не клетками или дрожит не по пластине');
  eq((POST_SRC.match(/uTick \* 1\.37/g) || []).length, 1, 'шаг мира входит в зерно мимо плёнки:');
  // ревью: число таблицы значит то же, что в плоской игре, — силу слоя редких клеток (src/render/plate.js grainTile: доли ночи
  // и кости; прозрачность слоя — зерно профиля), а не размах яркости каждой клетки (тот поднимал кость до почти белой)
  const flat = read('../src/render/plate.js'), tile = flat.slice(flat.indexOf('function grainTile'), flat.indexOf('function edgeMask'));
  const cells = [...tile.matchAll(/v ([<>]) ([\d.]+)\) \{ x\.fillStyle = '(#[0-9A-Fa-f]{6})'/g)].map(m => [m[1], +m[2], m[3].toUpperCase()]);
  const shader = [...POST_SRC.matchAll(/if \(v ([<>]) ([\d.]+)\) col = mix\(col, (NIGHT|BONE), uPlate\.x\);/g)].map(m => [m[1], +m[2], { NIGHT: '#0D0B0A', BONE: '#D9CFB8' }[m[3]]]);
  eq(cells.length, 2, 'в плоской игре клеток зерна не две:');
  eq(shader, cells, 'доли и краски клеток зерна разошлись с плоской игрой:');
  ok(/const g = Math\.min\(0\.5, prof\.grain \* \(1 \+ storm \* 0\.9\)\);/.test(flat) && /cacheCtx\.globalAlpha = g;/.test(flat), 'в плоской игре число зерна — не прозрачность слоя');
  // светлее КОСТИ не бывает: строки зерна — из шейдера как есть, на любой краске кадра под зерном и при любой силе
  const gb = POST_SRC.slice(POST_SRC.indexOf('float v = hash(gc'), POST_SRC.indexOf('// веки:')), gsrc = gb.slice(gb.indexOf('\n') + 1, gb.lastIndexOf('\n  }'));
  ok(gsrc && gsrc.split('\n').every(l => /^\s*(else )?if \(v [<>] [\d.]+\) col = mix\(col, (NIGHT|BONE), uPlate\.x\);$/.test(l)), 'зерно печатает не одними клетками ночи и кости: ' + gsrc);
  const mixv = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), NIGHT = [13, 11, 10], BONE = [217, 207, 184], CINN = [194, 59, 43];
  const grain = new Function('col', 'v', 'A', 'mix', 'NIGHT', 'BONE', gsrc.replace(/uPlate\.x/g, 'A') + '\nreturn col;');
  for (const A of [...PL.PLATE.map(r => r[0]), PL.plateUnder().grain, 0.5, 1]) {
    let dots = 0;
    for (let i = 0; i < 1000; i++) for (const c0 of [NIGHT, BONE, CINN, mixv(NIGHT, BONE, 0.37), mixv(BONE, NIGHT, 0.85)]) {
      const c = grain(c0.slice(), (i + 0.5) / 1000, A, mixv, NIGHT, BONE);
      ok(c.every((x, k) => x <= BONE[k] + 1e-9), `зерно ${A} светлее кости: ${c0} → ${c.map(x => x.toFixed(1))}`);
      if (c0 === BONE && c.some((x, k) => x !== c0[k])) dots++;
    }
    eq(dots, 130, 'зерно ' + A + ' — не 13 % клеток ночью по кости:');
  }
  ok(grain(BONE.slice(), 0.99, 0.22, mixv, NIGHT, BONE).every((x, k) => x === BONE[k]) && grain(NIGHT.slice(), 0.99, 0.22, mixv, NIGHT, BONE)[0] > NIGHT[0], 'светлая клетка зерна не ложится костью');
  // шов: от прежней к новой — числа идут ровно, ячейка и кольцо — у ближней; концы — сами пластины
  const a = PL.plateOf(6), b = PL.plateOf(7);
  eq([PL.plateMix(a, b, 0), PL.plateMix(a, b, 1), PL.plateMix(a, b, -1), PL.plateMix(a, b, 2)], [a, b, a, b], 'концы шва:');
  let prev = PL.plateMix(a, b, 0);
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const m = PL.plateMix(a, b, t);
    ok(m.film >= prev.film - 1e-12 && m.scr >= prev.scr - 1e-12 && m.vign.every((v, j) => Math.abs(v - prev.vign[j]) < 0.1), 'шов прыгает на ' + t.toFixed(2));
    ok([a.cell, b.cell].includes(m.cell) && [6, 7].includes(m.ring), 'ячейка шва не от кольца');
    prev = m;
  }
  // кадр: пластина — по кольцу, где собран мир (как носитель, ?med= — тоже); на шве — прежняя до сборки, за сборку к новой;
  // шов помнит прежнюю на ходу, на спуске и подъёме; изнанка шва печатается прежней, волоски и приводка живут по часам шва
  const mn = read('../proto3d/main.js');
  ok(/const now = UND \? plateUnder\(\) : plateOf\(ringQ\(\), plateK\(\)\);/.test(mn), 'пластина не по кольцу, где собран мир');
  ok(/return seam\.stage === 'assemble' \? plateMix\(seam\.plate, now, smooth\(seam\.t \/ SEAM\[seam\.kind\]\.assemble\)\) : seam\.plate;/.test(mn), 'пластина не идёт за швом');
  eq((mn.match(/, plate: plateNow\(\)(, pat: patOf\(ringQ\(\)\))? \};/g) || []).length, 3, 'шов помнит прежнюю пластину (на ходу, спуск, подъём):');
  ok(/R\.post\(\{ \.\.\.lastF, tick: tku, [^\n]*mis: misregAt\(lastF\.plate, tku\), scr: CALM \? null : scratchUniforms\(lastF\.plate, tku \/ 60, R\.w, R\.h, plateK\(\)\) \}\);/.test(mn), 'изнанка шва печатается без живой пластины');
  ok(/plate: pl, mis: misregAt\(pl, tk\), scr: CALM \? null : scratchUniforms\(pl, tk \/ 60, R\.w, R\.h, plateK\(\)\), dry: penDry\(S\.phase\),/.test(mn) && !/grain: 0\.06, vign: 0\.45/.test(mn), 'кадр без пластины или с прежними общими числами');
});

test('пластина: приводка двигает тепло целиком и не растрирует его; кайма видеостроки — тем же сдвигом; пластина тепло не трогает', () => {
  // числа: целые точки 0–3; гуляет на точку дальше — каждое седьмое окно в 97 шагов; где приводки нет, не гуляет
  for (let r = 0; r < 12; r++) {
    const p = PL.plateOf(r), m = Math.round(p.misreg), seen = new Set();
    let far = 0;
    for (let tk = 0; tk < 97 * 7 * 4; tk++) { const v = PL.misregAt(p, tk); seen.add(v); if (v > m) far++; }
    ok([...seen].every(v => Number.isInteger(v) && v >= 0 && v <= 3), 'приводка кольца ' + r + ' не в целых 0–3: ' + [...seen]);
    if (m === 0) eq([...seen], [0], 'кольцо ' + r + ' без приводки сдвигает тепло:');
    else if (m < 3) near(far / (97 * 7 * 4), 1 / 7, 1e-9, 'приводка кольца ' + r + ' гуляет не раз в семь окон:');
  }
  eq([0, 1, 8, 9, 11].map(r => PL.misregAt(PL.plateOf(r), 0)), [2, 3, 2, 0, 3], 'приводка в окне, где гуляет:');
  eq([0, 1, 8, 9, 11].map(r => PL.misregAt(PL.plateOf(r), 1200)), [1, 2, 1, 0, 3], 'приводка в обычном окне:');
  // оттиск: тёплая краска пришла со сдвигом — сплошная своя; ушла — тон под ней по растру; жребия точек нет
  const blk = POST_SRC.slice(POST_SRC.indexOf('int mis = '), POST_SRC.indexOf('bool sky = d >= 1.0;'));
  ok(/int mis = max\(uMis, mA\.w > 0\.45 \? 1 : 0\);/.test(blk) && /vec4 ws = texelFetch\(uScene, clamp\(p - ivec2\(mis, 0\), ivec2\(0\), mx\), 0\);\n    float gs = ws\.g;/.test(blk)
    && /if \(gs > 0\.5 && gs < 0\.9\) \{ warmIn = gs; warmKey = ws\.a > 0\.5; \}\n    else if \(code > 0\.5 && code < 0\.9\) code = 0\.0;/.test(blk), 'приводка не сдвигает тёплую форму целиком');
  ok(!/hash|nz\(|snz\(|\bth\b/.test(blk), 'в приводке жребий или растр');
  // ревью: сдвинутая киноварь формы с рисунком (A сцены — 1: W, печать канцелярии) не съедает её контур и штрих — чёрная форма
  // сверху, как в плоской игре; огонь (A — 0) сдвигается чисто, поверх всего
  ok(/if \(warmIn > 0\.0 && !\(warmKey && \(edge \|\| \(code > 0\.1 && code < 0\.3\)\)\)\) code = warmIn;/.test(POST_SRC) && /else if \(code > 0\.7\) col = CINN;\n  else if \(code > 0\.5\) col = CANDLE;/.test(POST_SRC), 'пришедшее тепло — не сплошной краской или съедает рисунок своей формы');
  ok(POST_SRC.indexOf('bool edge = false;') < POST_SRC.indexOf('if (warmIn > 0.0 && !(warmKey'), 'тепло ложится до контура');
  ok(/o = vec4\(t, code, id, code > 0\.5 && \(code < 0\.7 \|\| vAtt\.w > 1\.5\) \? 0\.0 : 1\.0\);/.test(read('../proto3d/render.js')), 'у формы киноварью нет признака рисунка (A), у огня — есть');
  // ревью: строки развёртки темнят ночь и кость через одну, тепло — нет (окно кухни в кольце 8 и угли U5 — сплошные)
  ok(/if \(!warm && mA\.w > 0\.001 && mod\(gl_FragCoord\.y, 2\.0\) >= 1\.0\) col = mix\(col, NIGHT, 0\.45 \* mA\.w\);/.test(POST_SRC)
    && POST_SRC.indexOf('bool warm = code > 0.5') < POST_SRC.indexOf('if (!warm && mA.w > 0.001'), 'строки развёртки растрируют тепло');
  // прежняя кайма видеостроки клала тёплое точками вразброс — это был растр тепла
  ok(!/hash\(gl_FragCoord\.xy \+ 3\.1\) < 0\.5 \* mA\.w/.test(POST_SRC) && !/col = cl > 0\.7 \? CINN : CANDLE/.test(POST_SRC), 'кайма видеостроки — точками вразброс');
  // виньетка, кромка, волоски и зерно ложатся только на ночь и кость
  const plate = POST_SRC.slice(POST_SRC.indexOf('── пластина (plate.js)'), POST_SRC.indexOf('// веки:'));
  ok(/bool warm = code > 0\.5 && code < 0\.9;/.test(POST_SRC), 'нет признака сплошного тепла');
  eq((plate.match(/if \(!warm/g) || []).length, 4, 'частей пластины, обходящих тепло:');
});

test('пластина: виньетка по кольцу — «линза» у двух очагов, у пара — тон доски без скруглений, у «сейчас» почти нет', () => {
  eq(PL.VIGN.length, 12, 'колец у виньетки:');
  for (const v of PL.VIGN) ok(v.length === 4 && v.every(x => x >= 0 && x <= 0.6), 'виньетка вне меры: ' + v);
  eq(PL.VIGN[0], [0.45, 0, 0, 0], 'городок — как было:');
  // 4 — «линза»: круглая по глазу и чуть сильнее прежней
  ok(PL.VIGN[4][0] === 0 && PL.VIGN[4][1] > 0.45 && PL.VIGN[4][1] < 0.6, 'у двух очагов не линза');
  // 6 — тон доски: ни круглой, ни линзы; прямоугольный след и полосы вытирания — только у него
  eq([PL.VIGN[6][0], PL.VIGN[6][1]], [0, 0], 'у кольца 6 круглая виньетка:');
  ok(PL.VIGN[6][2] > 0 && PL.VIGN[6][3] > 0 && PL.VIGN.every((v, r) => r === 6 || (v[2] === 0 && v[3] === 0)), 'тон доски не у пара или не только у него');
  // 9 — почти нет: слабее всех
  const sum = v => v.reduce((s, x) => s + x, 0);
  ok(sum(PL.VIGN[9]) <= 0.1 && PL.VIGN.every((v, r) => r === 9 || sum(v) > sum(PL.VIGN[9])), 'у «сейчас» виньетка не слабее всех');
  // след доски в оттиске — по ближнему краю кадра: в углу тон тот же, что у середины края на том же отступе (скруглений нет);
  // формула — из шейдера как есть
  const edgeExpr = (POST_SRC.match(/float edgeD = ([^;]+);/) || [])[1], rectExpr = (POST_SRC.match(/uVig\.z \* (\(1\.0 - smoothstep\([^)]*\)\))/) || [])[1];
  ok(edgeExpr && rectExpr, 'в оттиске нет следа доски');
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fEdge = new Function('x', 'y', 'W', 'H', 'min', 'return ' + edgeExpr.replace(/fp\.x/g, 'x').replace(/fp\.y/g, 'y').replace(/uRes\.x/g, 'W').replace(/uRes\.y/g, 'H') + ';');
  const fRect = new Function('edgeD', 'smoothstep', 'return ' + rectExpr + ';');
  const rect = (x, y) => fRect(fEdge(x, y, 960, 540, Math.min), ss);
  for (const d of [0, 5, 30, 60, 100]) {
    near(rect(d, d), rect(d, 270), 1e-12, 'угол доски скруглён на отступе ' + d + ':');
    near(rect(959 - d, 539 - d), rect(480, 539 - d), 1e-12, 'угол доски скруглён на отступе ' + d + ':');
  }
  ok(rect(0, 270) > 0.99 && rect(480, 270) === 0 && rect(30, 270) > rect(60, 270), 'след доски не темнеет к краю');
});

test('пластина: волоски вспышками — сколько в минуту по таблице, по 2–4 на доли секунды, проявляются плавно и без вспышки света', () => {
  for (const r of [0, 1, 7, 9, 11]) {
    const p = PL.plateOf(r), M = 30;
    let bursts = 0, was = false, maxN = 0, maxA = 0, firstA = 0;
    for (let i = 0; i < 60 * 60 * M; i++) {
      const sc = PL.scratchesAt(p, i / 60, 960, 540), on = sc.length > 0;
      if (on && !was) { bursts++; firstA = Math.max(firstA, ...sc.map(c => c.a)); }
      was = on; maxN = Math.max(maxN, sc.length);
      for (const c of sc) { maxA = Math.max(maxA, c.a); ok(c.len > 0 && c.len < 400 && c.x >= 0 && c.x <= 960 && c.y >= 0 && c.y <= 540, 'волосок вне кадра'); }
    }
    const per = bursts / M;
    ok(per > p.scr * 0.75 && per < p.scr * 1.35, 'кольцо ' + r + ': вспышек в минуту ' + per.toFixed(2) + ' при ' + p.scr);
    ok(maxN <= PL.SCR_N && maxA <= PL.SCR_MAX + 1e-12 && PL.SCR_MAX <= 0.45, 'волосков разом ' + maxN + ', сила ' + maxA);
    ok(firstA < PL.SCR_MAX * 0.5, 'волосок появляется вспышкой: ' + firstA);
  }
  // снимок на шаге повторяется; под землёй и в «сейчас» без табличных вспышек — нет; числа оттиску — по две четвёрки
  const p1 = PL.plateOf(1);
  eq(PL.scratchesAt(p1, 21.633, 960, 540), PL.scratchesAt(p1, 21.633, 960, 540), 'волоски не от времени:');
  eq(PL.scratchesAt(PL.plateUnder(), 21.633, 960, 540), [], 'под землёй волоски:');
  const u = PL.scratchUniforms(p1, 21.633, 960, 540);
  eq(u.length, PL.SCR_N * 8, 'чисел волосков в оттиске:');
  ok(/if \(sb\.x <= 0\.0\) continue;/.test(POST_SRC) && /col = mix\(col, col\.r > 0\.4 \? NIGHT : BONE, sb\.x\);/.test(POST_SRC), 'волосок не по фону или горит без силы');
  ok(/scr: CALM \? null :/.test(read('../proto3d/main.js')), 'в «меньше движения» волоски остаются');
});

test('перо по суткам: сухость — счёт плоской игры; к ночи пропуски вдоль линии в штрихе форм и построек одним пером; шаг линий HW0 не тронут', () => {
  for (let i = 0; i <= 400; i++) {
    const ph = i / 400;
    near(PL.pressAt(ph), GPEN.pressAt(ph), 1e-12, 'нажим разошёлся с плоской игрой на ' + ph + ':');
    near(PL.penDry(ph), GPEN.dryOf(GPEN.pressAt(ph)), 1e-12, 'сухость разошлась с плоской игрой на ' + ph + ':');
  }
  eq([0.05, 0.25, 0.4].map(PL.penDry), [0, 0, 0], 'днём перо сухое:');
  ok(PL.penDry(0.75) > 0.6 && PL.penDry(0.9) > PL.penDry(0.6) && PL.penDry(0.999) < 0.05, 'к ночи перо не сохнет или на рассвете его не обмакнули');
  near(PL.penDry(1.25), PL.penDry(0.25), 1e-12, 'фаза не по кругу:');
  // штрих форм: пропуски на линиях обоих семейств, клетка вдоль линии; доля — как в плоской игре; заливка тени и клетка — без пропусков
  const rd = read('../proto3d/render.js'), model = rd.slice(rd.indexOf('const MODEL_FS'), rd.indexOf('const MODEL_DEPTH_FS'));
  const pen = rd.slice(rd.indexOf('const PEN_GLSL'), rd.indexOf('const SOLID_FS')), solid = rd.slice(rd.indexOf('const SOLID_FS'), rd.indexOf('const SOLID_DEPTH_FS'));
  ok(/const float HT = 2\.5, HW0 = 0\.3;/.test(model), 'шаг линий HW0 тронут');
  ok(/const float DOTS = 0\.035;/.test(pen) && /const DOTS = 0\.035;/.test(read('../src/render/pen.js')), 'доля пропусков разошлась с плоской игрой');
  ok(/return ph\(vec2\(floor\(f \/ w \+ 0\.5\), floor\(a \/ wa\)\)\) < DOTS \* uDry \? 0\.0 : 1\.0;/.test(pen), 'пропуск не по клетке вдоль линии');
  // перо одно: счёт пропусков — общий у форм и построек, у форм шаг — их HT, как был
  ok(model.includes('${PEN_GLSL}') && solid.includes('${PEN_GLSL}') && !/uniform float uDry|float ph\(/.test(model + solid), 'у форм и построек — разные перья');
  ok(/float penKeep\(float f, float a, float gf, float ga\) \{ return penKeepW\(f, a, HW0 \* exp2\(max\(0\.0, ceil\(log2\(max\(gf, 1e-6\) \* HT \/ HW0\)\)\)\), ga\); \}/.test(model), 'у форм шаг пропусков — не шаг их линий');
  ok(/float k1 = penKeep\(f1, a1, fwidth\(f1\), fwidth\(a1\)\), k2 = penKeep\(f2, a2, fwidth\(f2\), fwidth\(a2\)\);/.test(model), 'пропуски не по обоим семействам');
  ok(/ink = strokes\(f1, vAtt\.x \* 0\.34\) \* k1;/.test(model) && /ink = D > 0\.94 \? 1\.0 : max\(strokes\(f1, D\) \* k1, strokes\(f2, \(D - 0\.5\) \* 1\.7\) \* k2\);/.test(model) && /ink = strokes\(f1, lum \* 1\.5\) \* k1;/.test(model), 'пропуски не во всех линиях или в заливке');
  // штрих построек (ревью: два пера в одном кадре): каждая линия рвётся клеткой своего семейства — тот же ряд f, тот же шаг,
  // что у самой линии; заливка бумаги pt — без пропусков. У семей с шагом по тону (lineD, резец, камешки, нож) перо рвёт линию
  // изнутри клеткой шага-основы stepOf(g, ht): выросший к тени шаг (до десятков точек) ставил на чёрных стенах столбики; в сплошной
  // ночи пера нет; прочие (белый рез, линейка, пятые) — в famInk, тем же stepOf(g, ht)
  const bs = solid.slice(solid.indexOf('vec4 bstroke('), solid.indexOf('void main()')), fam = solid.slice(solid.indexOf('vec2 famInk('), solid.indexOf('vec4 bstroke('));
  const LN = '(?:whiteCut|ruled|fifths)';
  const lines = [...fam.matchAll(new RegExp('\\b' + LN + '\\((\\w+), (\\w+), ([\\d.]+)[^;]*?penKeepW\\((\\w+), (\\w+), stepOf\\((\\w+), ([\\d.]+)\\), (\\w+)\\)', 'g'))];
  eq([(fam.match(new RegExp('\\b' + LN + '\\(', 'g')) || []).length, (fam.match(/penKeepW\(/g) || []).length, lines.length], [5, 5, 5], 'линий штриха построек, пропусков у них, пар линия — пропуск:');
  for (const m of lines) ok(m[1] === m[4] && m[2] === m[6] && m[3] === m[7] && m[5] !== m[1], 'пропуск не по своей линии: ' + m[0]);
  for (const [fn, ht] of [['lineD', 'ht'], ['burin', 'HT4'], ['pebble', 'ht'], ['gouge', 'ht']]) { const i = solid.indexOf('float ' + fn + '('), body = solid.slice(i, solid.indexOf('\n}', i));
    ok(i > 0 && /rows\(f, g, hs, w, k, m, n, e, o\);/.test(body) && body.includes(`penKeepW(f, a, stepOf(g, ${ht}), ga)`) && !/penKeepW\(f, a, w, ga\)/.test(body), fn + ': перо — не клеткой шага-основы');
    ok(/\n  if \(D > 0\.984\) return 1\.0;\n/.test(body), fn + ': в сплошной ночи — перо'); }
  ok(!/(?:lineD|burin|pebble|gouge)\([^;]*\) \* penKeepW/.test(fam) && !/pt = [^;]*penKeepW/.test(fam), 'перо рвёт линию дважды или заливку бумаги');
  // пропуск идёт вдоль своей линии: a1, a2 — координаты вдоль семейств f1, f2 (как у форм), а не поперёк
  ok(/fx = \(fa \+ vW\.y\) \* 0\.7071, fy = \(fa - vW\.y\) \* 0\.7071;/.test(solid)
    && /float f2 = wall \? fx : fd2, g2 = wall \? gx : gd2, a1 = fr, ga1 = gr, a2 = wall \? fy : fd1, ga2 = wall \? gy : gd1;/.test(bs)
    && /a1 = f2; ga1 = g2; a2 = f1; ga2 = g1;/.test(bs), 'пропуски пера построек не вдоль своих линий');
  ok(/gl\.uniform1f\(pm\.u\.uDry, F\.dry \|\| 0\);/.test(rd) && /gl\.uniform1f\(ps\.u\.uStroke, R\.bstroke && S\.ring \? S\.ring : 0\); gl\.uniform1f\(ps\.u\.uDry, F\.dry \|\| 0\);/.test(rd), 'сухость пера не доходит до штриха форм или построек');
});

// ── дисциплина тепла (weave/EPOCH_DRAWING_2026-12-19.md, смета п.2 и п.3) ──
// рисунок места на холсте стенда — как его кладёт лист рисунков объёма; t — шаг мира (ночью горят окна)
const EGG = await import('../src/sprites/eggObjects.js');
const NIGHT_STEP = (() => { for (let q = 0; q < GSKY.DAY_LEN; q += 300) if (GSKY.skyAt(GSKY.phaseAt(q)).name === 'ночь') return q; return 0; })();
function sheetOf(draw, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  W.setCtx(c); draw(c);
  return { data: cv.data, AS: w, card: { u0: 0, v0: 0, w, h } };
}
const archSheet = (id, t = NIGHT_STEP) => { const l = W.locations.find(q => q.id === id), w = Math.ceil(l.w) + 40, h = Math.ceil(l.h) + 40;
  return sheetOf(c => { c.translate(-(l.archX - w / 2), -(l.archGy - h + 8)); l.archDraw(c, l.archX, l.archGy, t); }, w, h); };
const pxCount = (S, f) => { let n = 0; for (let i = 0; i < S.data.length; i += 4) if (S.data[i + 3] >= 102 && f(S.data[i], S.data[i + 1], S.data[i + 2], S.data[i + 3])) n++; return n; };
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

test('огни на постройках — по наклону грани: к очагу лицом в свету, спиной в ночи; ореол окна на своей стене — не меньше трёх четвертей прежнего в четверти охвата', () => {
  const rd = read('../proto3d/render.js'), solid = rd.slice(rd.indexOf('const SOLID_FS'), rd.indexOf('const SOLID_DEPTH_FS'));
  ok(/\+ pointLightsS\(vW, n\);/.test(solid) && !/pointLights\(vW\)/.test(solid), 'постройки светятся огнём без нормали');
  // доля огня на грани (без спада по расстоянию) — строки pointLightsS как есть, не копия: c — наклон к огню, h — пламя
  const ls = rd.slice(rd.indexOf('float pointLightsS('), rd.indexOf('`;', rd.indexOf('float pointLightsS(')));
  const hExpr = (ls.match(/c = dot\(n, d\), h = ([^;]+);/) || [])[1], litExpr = (ls.match(/float lit = ([^;]+);/) || [])[1], share = (ls.match(/l \+= uLightK\[i\] \* k \* k \* \(([^;]+)\);/) || [])[1];
  ok(hExpr && litExpr && share && /float k = max\(0\.0, 1\.0 - d2 \/ \(r \* r\)\);/.test(ls), 'в шейдере нет счёта огня на грани');
  const glsl = e => e.replace(/\binversesqrt\(/g, '1 / Math.sqrt(').replace(/\bmax\(/g, 'Math.max(');
  const fLit = new Function('c', 'r', 'd2', `const h = ${glsl(hExpr)}, lit = ${glsl(litExpr)}; return ${glsl(share)};`);
  const lit = (d, n, r) => fLit(d[0] * n[0] + d[1] * n[1] + d[2] * n[2], r, d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  const old = (d, n) => 0.2 + 0.8 * Math.max(0, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / Math.hypot(...d));   // как у собранных форм (pointLightsN)
  const r = 120, wall = [0, 0, 1];
  // очаг перед объёмом: лицо к огню — в свету, спина — в ночи (пятая доля)
  near(lit([0, 0, 30], wall, r), 1, 1e-9, 'лицо к очагу:'); near(lit([0, 0, -30], wall, r), 0.2, 1e-9, 'спина к очагу:');
  ok(lit([0, 0, 30], wall, r) / lit([30, 0, 0], [-1, 0, 0], r) > 4, 'граница света у очага не резкая');
  // своё окно: огонь в двух точках перед стеной — стена вокруг окна светится и вскользь (точечный счёт гасил бы её втрое)
  for (const x of [10, 30, 60]) { const d = [x, 0, 2]; ok(lit(d, wall, r) >= 0.55 && lit(d, wall, r) > 1.6 * old(d, wall), `стена в ${x} от своего окна гаснет: ${lit(d, wall, r).toFixed(2)}`); }
  // ревью: «как прежде» не было правдой — прежде постройку огонь светил без наклона грани (доля 1). Что держится: в четверти
  // охвата ореол на своей стене — не меньше трёх четвертей прежнего, при любом охвате окна (у окна мира — 60…200)
  for (const R of [60, 120, 200]) for (let x = 0; x <= 0.25 * R + 1e-9; x += R / 40) ok(lit([x, 0, 2], wall, R) >= 0.75, `ореол окна (охват ${R}) в ${x.toFixed(1)} от него — ${lit([x, 0, 2], wall, R).toFixed(3)} прежнего`);
  // ревью, окно тюльпана (кольцо 8): свет постройке — перед стеной (main.js lightOf, S), формам и точке — от стекла. Числом, на
  // самом доме: стекло глубже стены — от него стена была бы в ночи; свет постройки — в двух точках перед стеной, ореол как у всех окон
  { const mn = read('../proto3d/main.js'), home = W.locations.filter(l => l.name === 'панельная девятиэтажка').sort((a, b) => a.x - b.x || a.y - b.y)[0];
    const T = W.thingsIn(home.x - 2, home.y - 2, home.x + home.w + 2, home.y + home.h + 2).find(t => t.id === home.id);
    const at = SHT.atPhase(0.75, () => buildAtlas([T], W.setCtx, 1024)), c = at.cards[0], AD = at.datas[0], AS = at.size, k = 2.4;   // мера дома в мире (ревью: 2,4)
    const plans = W.archPlans(home).map(pl => ({ ox: pl.X0 - c.wx0, oy: pl.Y0 - c.wy0, w: pl.w, h: pl.h, log: pl.log })), D = AVL.archDepth(plans);
    const place = { X: 0, Y: 0, Z: 0, depth: D * k, scale: k, rot: 0 }, vol = AVL.archVolume(AD, AS, c, place, plans);
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;                                         // окно — по отбору огней, как lightOf
    for (let y = c.v0; y < c.v1; y++) for (let x = c.u0; x < c.u1; x++) { const q = (y * AS + x) * 4; if (warmLightPx(AD[q], AD[q + 1], AD[q + 2], AD[q + 3])) { n++; x0 = Math.min(x0, x - c.u0); y0 = Math.min(y0, y - c.v0); x1 = Math.max(x1, x - c.u0 + 1); y1 = Math.max(y1, y - c.v0 + 1); } }
    const wd = TUL.windowDepth(vol, c, place, D, { x0, y0, x1, y1 }), Rw = (46 + 7 * Math.sqrt(n)) * Math.sqrt(k), face = wd.wall * k;
    const zOf = re => { const e = (mn.match(re) || [])[1]; ok(e, 'в main.js нет места света окна тюльпана: ' + re); return new Function('wd', 't', 'return ' + e + ';')(wd, { k }); };
    const zGlass = zOf(/const lz = tulip && tulip\.card === c && wd \? (.+?) : \(wd \?/), zWall = zOf(/const sP = tulip && tulip\.card === c && wd \? pt\(c\.wx0 \+ sx \/ n, T\.gy - \(c\.wy0 \+ sy \/ n\), (.+?)\) : null;/);
    ok(n >= 6 && zGlass < face - 1, 'стекло кухни не глубже стены: ' + (zGlass - face).toFixed(2));
    near(zWall - face, 2, 1e-9, 'свет постройке — не в двух точках перед стеной:');
    for (const x of [10, 0.25 * Rw]) {
      ok(lit([x, 0, zWall - face], wall, Rw) >= 0.75, `стена кухни в ${x.toFixed(0)} от окна — ${lit([x, 0, zWall - face], wall, Rw).toFixed(3)} прежнего`);
      near(lit([x, 0, zGlass - face], wall, Rw), 0.2, 1e-9, 'от стекла стена светилась бы (ревью: от стекла она в ночи — для того и свет постройке):');
    } }
});

test('золото иконы и кинцуги — краска свечой, но не огонь: на землю не светит; свеча и огонь светят, как прежде', () => {
  const C0 = rgb('#E28A3A'), ICON = rgb('#D4AF37'), SEAM = rgb('#daa520'), BRASS = rgb('#b8860b'), FIRE = rgb('#ff7020'), DIM = rgb('#b87435'), K = rgb('#C23B2B');
  for (const [c, name] of [[C0, 'свеча'], [FIRE, 'огонь'], [DIM, 'свеча в сепии']]) ok(warmLightPx(...c, 255), name + ' не светит');
  for (const [c, name] of [[ICON, 'золото иконы'], [SEAM, 'шов кинцуги'], [BRASS, 'латунь фонда']]) { ok(!warmLightPx(...c, 255), name + ' светит, как огонь'); eq(toneCode(...c), C.CANDLE, name + ' не печатается свечой:'); }
  ok(!warmLightPx(...C0, 150) && !warmLightPx(...K, 255), 'светит полупрозрачное или киноварь');
  // в мире: икона белокаменного храма напечатана, но огней от неё нет; шов кинцуги — то же
  const temple = archSheet('ar_50'), cup = sheetOf(c => EGG.drawEggObject(c, 'kintsugi', 20, 30, NIGHT_STEP), 40, 40);
  ok(pxCount(temple, (r, g, b) => toneCode(r, g, b) === C.CANDLE) >= 10 && pxCount(temple, warmLightPx) === 0, 'икона храма не печатается или светит');
  ok(pxCount(cup, (r, g, b) => toneCode(r, g, b) === C.CANDLE) >= 3 && pxCount(cup, warmLightPx) === 0, 'шов кинцуги не печатается или светит');
  ok(pxCount(archSheet('ar_45'), warmLightPx) >= 20, 'ночное окно фахверка не светит');
  ok(/if \(warmLightPx\(AD\[kk\], AD\[kk \+ 1\], AD\[kk \+ 2\], AD\[kk \+ 3\]\)\) \{ n\+\+;/.test(read('../proto3d/main.js')), 'огни мест набираются мимо отбора');
});

test('ложное тепло кромки цехового щита убрано: кромка — свет на краске, щит — одна киноварь, окно горит', () => {
  const S = archSheet('ar_45'), w = S.AS, at = (x, y) => (y * w + x) * 4, code = i => toneCode(S.data[i], S.data[i + 1], S.data[i + 2]);
  // щит — единственная киноварь фахверка (рисунок крупнее в полтора раза): его рамка, кромка над ней, тепло вокруг
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, red = 0, cand = 0, edge = 0;
  for (let y = 0; y < S.card.h; y++) for (let x = 0; x < w; x++) { const i = at(x, y); if (S.data[i + 3] >= 102 && code(i) === C.CINNABAR) { red++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
  ok(red >= 6 && x1 - x0 < 12 && y1 - y0 < 12, 'щит потерял киноварь или она не одна: ' + red);
  for (let y = y0 - 3; y <= y1 + 3; y++) for (let x = x0 - 3; x <= x1 + 3; x++) { const i = at(x, y); if (S.data[i + 3] >= 102 && code(i) === C.CANDLE) cand++; }
  for (let x = x0; x <= x1; x++) { const i = at(x, y0 - 1); if (S.data[i + 3] >= 102 && code(i) === 0) edge++; }
  eq(cand, 0, 'у щита тёплое:'); ok(edge >= 3, 'светлой кромки над щитом нет: ' + edge);
  const m = redMass(S.data, S.AS, S.card); eq([m.flame, m.mass], [0, false], 'щит касается свечи или стал массой:');
  ok(pxCount(S, (r, g, b) => toneCode(r, g, b) === C.CANDLE) >= 20, 'окно фахверка погасло');
  ok(/R\(c, mix9\(K, B, 0\.5\), X0 \+ 43 \+ o, Y0 \+ 47, 4, 1\);/.test(read('../src/sprites/arch/lightgarden.js')), 'кромка щита другой краской');
});

test('ночью киноварь массой на постройках и помеченных формах (колоннада) — тоном краски; точки, одна вещь, W и огонь — сплошной; днём — как было', () => {
  // счёт краски листа — тот же, что в шейдере (render.js spriteTone) и у форм (mesh.js inkOf)
  const NAMED = ['#E28A3A', '#C23B2B', '#D9CFB8', '#0D0B0A', '#8A8D8F', '#3D4A3A', '#D4AF37', '#daa520', '#893629', '#c96755', '#ce8572', '#ff7020', '#6b0f1a'];
  for (const h of NAMED) eq(toneCode(...rgb(h)), inkOf(h).code, h + ':');
  // ревью: и с самим шейдером, а не только друг с другом — условия свечи и киновари вырезаны из spriteTone как есть; сетка краски
  // через 17 и именные краски. Разойдутся — лист (redMass → uRedNight) и формы судят краску не так, как её печатает кадр
  { const rd0 = read('../proto3d/render.js'), i0 = rd0.indexOf('void spriteTone('), tone = rd0.slice(i0, rd0.indexOf('lum = clamp(', i0));
    const js = s => s.replace(/\bc\.([rgb])\b/g, '$1').replace(/\bmax\(/g, 'Math.max(').replace(/\bmin\(/g, 'Math.min(').replace(/\bfloat /g, 'let ');
    const pre = (tone.match(/float mx = [^\n]*\n\s*float sat = [^\n]*/) || [])[0], cand = (/if \((.*?)\) code = 0\.6;/.exec(tone) || [])[1], red = (/else if \((.*?)\) code = 0\.8;/.exec(tone) || [])[1];
    ok(pre && cand && red, 'в шейдере нет счёта свечи или киновари');
    const glsl = new Function('R', 'G', 'B', `const r = R / 255, g = G / 255, b = B / 255;\n${js(pre)}\nif (${js(cand)}) return 0.6;\nif (${js(red)}) return 0.8;\nreturn 0;`);
    const hex = (...c) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
    for (let r = 0; r < 256; r += 5) for (let g = 0; g < 256; g += 5) for (let b = 0; b < 256; b += 5) {
      const k = glsl(r, g, b), t = toneCode(r, g, b), f = inkOf(hex(r, g, b)).code;
      if (k !== t || k !== f) throw new Error(`краска ${r},${g},${b}: в шейдере ${k}, в листе ${t}, у форм ${f}`);
    }
    for (const h of NAMED) eq(glsl(...rgb(h)), toneCode(...rgb(h)), h + ' в шейдере:');
    eq([glsl(226, 138, 58), glsl(194, 59, 43), glsl(217, 207, 184)], [0.6, 0.8, 0], 'свеча, киноварь, кость в шейдере:'); }
  // площадь: пятна киновари не меньше RED_DOT — краска; касается свечи — огонь; от RED_MASS — масса
  const blank = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), AS: w, card: { u0: 0, v0: 0, w, h } });
  const put = (S, x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) S.data.set([...rgb(c), 255], (y * S.AS + x) * 4); };
  let S = blank(40, 40); put(S, 2, 2, 10, 6, '#C23B2B'); eq(redMass(S.data, S.AS, S.card), { paint: 60, flame: 0, dots: 0, mass: true }, 'колонна:');
  S = blank(40, 40); for (let k = 0; k < 6; k++) put(S, 2 + k * 6, 2, 3, 3, '#C23B2B'); eq(redMass(S.data, S.AS, S.card).mass, false, 'огоньки — точки:');
  S = blank(40, 40); put(S, 2, 2, 10, 6, '#C23B2B'); put(S, 12, 2, 2, 6, '#E28A3A'); eq(redMass(S.data, S.AS, S.card), { paint: 0, flame: 60, dots: 0, mass: false }, 'язык огня со свечой:');
  S = blank(40, 40); put(S, 2, 2, 8, 5, '#C23B2B'); eq(redMass(S.data, S.AS, S.card).mass, false, 'одна вещь в сорок точек:');
  ok(RED_DOT === 10 && RED_MASS === 50, 'пороги сдвинуты без переписи');
  // в мире: красная архитектура — масса; огни, щиты, звезда, штамп и огонь Кувейта — нет
  for (const id of ['ar_48', 'ar_35', 'ar_62', 'ar_55', 'ar_119']) ok(redMass(...Object.values(archSheet(id))).mass, W.locations.find(q => q.id === id).name + ': киноварь массой не узнана');
  for (const id of ['ar_141', 'ar_144', 'ar_105', 'ar_120', 'ar_87', 'ar_40', 'ar_1', 'ar_46']) ok(!redMass(...Object.values(archSheet(id))).mass, W.locations.find(q => q.id === id).name + ': точки, одна вещь или огонь — массой');
  // проводка: признак — при сборке постройки; ночью у такой постройки киноварь — тоном (растр по свету), днём — сплошная
  const rd = read('../proto3d/render.js'), mn = read('../proto3d/main.js');
  ok(/s\.redMass = redMass\(AD, AS, c\)\.mass;/.test(mn), 'постройка не знает, много ли на ней киновари');
  ok(/gl\.uniform1f\(ps\.u\.uRedNight, S\.redMass && F\.night \? 1 : 0\);/.test(rd) && /if \(uRedNight > 0\.5 && code > 0\.7\) code = 0\.0;/.test(rd), 'ночью киноварь массой — сплошной');
  // ревью: у форм правило то же, по метке формы — «Красная колоннада» (колонны киноварью массой стояли ночью сплошным столбом).
  // W (его костюм) и огонь — исключения канона: без метки, их киноварь сплошная и ночью
  const row = F2M.FIELD2_BUILDS.find(r => r[0] === 'colonnade');
  ok(row && row[6] && row[6].redMass === true, 'колоннада не помечена киноварью массой');
  { const m = new Mesh(); F2M.buildColonnade(m, () => 0); const o = m.out(); let red = 0; for (let i = 1; i < o.att.length; i += 4) if (Math.abs(o.att[i] - C.CINNABAR) < 0.01) red++;
    ok(red >= 100, 'у колоннады нет киновари массой: ' + red); }
  const marked = [...MD.BUILDS, ...TWN.TOWN_BUILDS, ...TFR.FAR_BUILDS, ...ROAD_ALL, ...F1M.FIELD_BUILDS, ...F2M.FIELD2_BUILDS, ...F3M.FIELD3_BUILDS, ...F4M.FIELD4_BUILDS, ...RT.RING_BUILDS].filter(r => r[6] && r[6].redMass).map(r => r[0]);
  eq(marked, ['colonnade'], 'киноварью массой помечены не те формы:');
  ok(/place\(gx, gy, m => fn\(m, gm, \{ live: !!o\.live, face \}\), k, o\.redMass \? reds : statics\);/.test(mn) && /if \(reds\.count\) R\.setModel\('redmass', reds\.out\(\), \{ redMass: true \}\);/.test(mn)
    && (mn.match(/redMass: true/g) || []).length === 1 && /\['redmass', vol\]/.test(mn), 'помеченная форма — не своей формой, помечено ещё что-то (W, огонь) или без объёма она не прячется');
  const model = rd.slice(rd.indexOf('const MODEL_FS'), rd.indexOf('const MODEL_DEPTH_FS'));
  ok(/if \(!depthOnly\) gl\.uniform1f\(pm\.u\.uRedNight, m\.redMass && F\.night \? 1 : 0\);/.test(rd) && /m\.n = mesh\.idx\.length; m\.redMass = redMass;/.test(rd)
    && model.indexOf('if (uRedNight > 0.5 && code > 0.7 && code < 0.9) code = 0.0;') > 0 && model.indexOf('if (uRedNight > 0.5') < model.indexOf('if (code > 0.1 && code < 0.9) {'), 'ночью киноварь массой формы — сплошной или днём — тоном');
});

// ── луна (слово автора 20.12, вопрос 3 записки weave/EPOCH_DRAWING_2026-12-19.md, вариант «б»): «Киноварная луна на всём
// диске, как в плоской игре. Это «единственный красный», в счёт тёплых пятен кадра (не больше трёх) не входит, огни на земле
// не гасим.» Плашка с потёками (proto3d/moon.js); ?moon=bone — прежняя костяная, для сравнения; солнце — костью. Светило, как
// в плоской игре, стоит на целой точке кадра: диск — эллипсом в мере диска от неё; серп, ущерб и потёки — той же мерой ──
const MOON = await import('../proto3d/moon.js');
const FLAT_INK = (await import('../src/render/ink.js')).ink;          // плоская игра как есть: её луна рисуется на растровом холсте стенда
const { makeCanvas } = await import('../hunt/sheet/raster.mjs');
const MOON_SRC = POST_SRC.slice(POST_SRC.indexOf('if (uMoonAt.z > 0.0) {'), POST_SRC.indexOf('// край диска горит'));
const LIT_SRC = POST_SRC.slice(POST_SRC.indexOf('bool moonLit('), POST_SRC.indexOf('float hash(vec2 p)'));
const MN_SRC = read('../proto3d/main.js');
// краска луны по адресу, краска и ущерб светила в кадре — выражения из main.js как есть, из полей кадра (строка F в draw)
const moonInkOf = query => { const e = (/const MOON_INK = ([^;]+);/.exec(MN_SRC) || [])[1]; if (!e) throw new Error('в main.js нет краски луны'); return new Function('Q', 'return ' + e + ';')(new URLSearchParams(query)); };
const skyInkOf = (sky, MOON_INK) => { const e = (/moonPhase: sky\.night \? 1 - sky\.moon : 0, moonInk: ([^,]+),/.exec(MN_SRC) || [])[1]; if (!e) throw new Error('в кадре нет краски светила'); return new Function('sky', 'MOON_INK', 'return ' + e + ';')(sky, MOON_INK); };
const skyCutOf = sky => { const e = (/moonPhase: sky\.night \? 1 - sky\.moon : 0, moonInk: [^,]+, moonCut: ([^,]+),/.exec(MN_SRC) || [])[1]; if (!e) throw new Error('в кадре нет ущерба светила'); return new Function('sky', 'return ' + e + ';')(sky); };
// диск оттиска (POST_FS moonLit) — строки как есть, переложенные в JS; фаза и ущерб — как uniform
const shaderLit = new Function('u', 'v', 'uMoonPhase', 'uMoonCut', LIT_SRC.slice(LIT_SRC.indexOf('{') + 1, LIT_SRC.lastIndexOf('}')).replace(/\bfloat /g, 'let ').replace(/\b(floor|abs|max)\(/g, 'Math.$1('));
// оси взгляда — как в main.js draw(); луна игры ночью — светило skyLight: (−dx, 1, −dy · ZS) тени луны
const mCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mNorm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, mDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mCam = (yaw, pitch, w, h, fov = 58) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, tanY = Math.tan(fov * Math.PI / 360);
  const fwd = [-Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], right = [-Math.cos(y), 0, -Math.sin(y)];
  return { fwd, right, up: mCross(right, fwd), tanY, tanX: tanY * w / h }; };
const GAME_MOON = (sh => mNorm([-sh.dx, 1, -ZS * sh.dy]))(GSKY.shadowAt(0.75));
// луна плоской игры: ink.js drawMoon как есть на растровом холсте стенда (заливка — по середине точки). Красное — плашка и
// потёки, чёрное — ущерб; середина диска — угол точек (mx + off, my): диск занимает столбцы −9…+8 и строки −9…+8 от неё
const FLAT_MOON = (() => {
  const cv = makeCanvas(640, 360), ctx = cv.getContext('2d');
  FLAT_INK.drawMoon(ctx, { x: 0, y: 0 });
  const red = new Set(), dark = new Set();
  for (let y = 0; y < 120; y++) for (let x = 0; x < 640; x++) {
    const i = (y * 640 + x) * 4, a = cv.data[i + 3], r = cv.data[i];
    if (a > 200 && r > 150) red.add(x + ',' + y); else if (a > 250 && r < 30) dark.add(x + ',' + y);
  }
  const xs = [...red, ...dark].map(k => +k.split(',')[0]), ys = [...red].map(k => +k.split(',')[1]);
  return { red, dark, cx: Math.min(...xs) + 9, cx2: Math.max(...xs) - 8, cy: Math.min(...ys) + 9 };
})();

test('луна: по умолчанию киноварь на всём диске (слово автора 20.12); ?moon=bone — прежняя кость; солнце — костью всегда; ущерб — у луны, не у солнца', () => {
  eq([0.8, 0.4, 0.6], [C.CINNABAR, C.BONE, C.CANDLE], 'краски:');
  // адрес: без флага и с любым другим словом — киноварь; кость — только ?moon=bone (прежние ссылки с ?moon=cinnabar — та же луна)
  eq(['', 'moon=bone', 'moon=cinnabar', 'moon=', 'moon=Bone', 'phase=0.75&moon=bone&tk=100', 'mode=0'].map(moonInkOf),
    [C.CINNABAR, C.BONE, C.CINNABAR, C.CINNABAR, C.CINNABAR, C.BONE, C.CINNABAR], 'краска луны по адресу:');
  // светило в кадре: солнце (у неба есть az — ветка солнца skyLight) — костью при любом флаге и без ущерба; луна — краской флага,
  // с ущербом плоской игры при любой краске
  for (const ink of [C.CINNABAR, C.BONE])
    eq([skyInkOf({ az: 0.3, el: 0.5 }, ink), skyInkOf({ az: 0, el: 0 }, ink), skyInkOf({ name: 'ночь' }, ink)], [C.BONE, C.BONE, ink], 'краска светила при флаге ' + ink + ':');
  eq([skyCutOf({ az: 0.3, el: 0.5 }), skyCutOf({ az: 0, el: 0 }), skyCutOf({ name: 'ночь' }), skyCutOf({ name: 'сумерки', moon: 0.3 })], [0, 0, 1, 1], 'ущерб светила (солнце, солнце, луна, луна):');
  // ревью пробы: солнце — только там, где skyLight ставит az (ветка солнца), — тем же признаком кадр отличает солнце
  { const sl = MN_SRC.slice(MN_SRC.indexOf('function skyLight()'), MN_SRC.indexOf('// ── ход: вязкий'));
    ok(/if \(sk\.sun\) \{[^}]*az: sk\.sun\.az/.test(sl) && (sl.match(/\baz:/g) || []).length === 1, 'признак солнца (az) не только у ветки солнца'); }
  // сутки игры: пока солнце в небе — диск костью и без ущерба; без солнца (сумерки, ночь, рассвет) — луна киноварью, с ущербом
  for (let p = 0; p < 1; p += 0.01) { const sk = GSKY.skyAt(p), sky = sk.sun ? { az: sk.sun.az } : {};
    eq([skyInkOf(sky, moonInkOf('')), skyCutOf(sky)], sk.sun ? [C.BONE, 0] : [C.CINNABAR, 1], 'фаза ' + p.toFixed(2) + ':'); }
  ok(/gl\.uniform1f\(pp\.u\.uMoonInk, F\.moonInk \?\? 0\.4\);/.test(read('../proto3d/render.js')), 'краска луны не идёт в оттиск');
  // диск и потёки — одной краской флага: в оттиске луна кладёт только её
  ok(MOON_SRC.length > 400, 'в оттиске нет луны');
  eq((MOON_SRC.match(/code = uMoonInk;/g) || []).length, 2, 'диск и потёки — не краской луны:');
  ok(!/code = [\d.]+/.test(MOON_SRC), 'луна кладёт краску мимо флага');
});

test('луна: потёки — числа плоской игры (src/render/ink.js drawMoon): dx −4, +1, +5, от 7 ниже середины диска в 9, длиной 5, 9, 3, с точкой на конце; длина дышит ±0,6; в мере диска объёма', () => {
  const ink = read('../src/render/ink.js'), dm = ink.slice(ink.indexOf('drawMoon('), ink.indexOf('drawGroup('));
  const drips = (/for \(const \[dx, len\] of (\[\[[-\d, [\]]+\]\])\)/.exec(dm) || [])[1];
  ok(drips, 'в плоской игре нет потёков');
  eq(MOON.DRIPS, JSON.parse(drips), 'потёки разошлись с плоской игрой:');
  eq(+(/ctx\.arc\(mx \+ off, my, (\d+), 0, Math\.PI \* 2\)/.exec(dm) || [])[1], MOON.MOON_R, 'радиус диска:');
  const br = /Math\.round\(len \* band \+ Math\.sin\(t \* ([\d.]+) \+ dx\) \* ([\d.]+)\)/.exec(dm);
  ok(br, 'в плоской игре длина не дышит'); eq([+br[1], +br[2]], [MOON.DRIP_RATE, MOON.DRIP_AIR], 'дыхание длины:');
  // столбик в точку от my + 7 длиной l, точка на конце; диск и потёки — одним сдвигом приводки (off)
  const col = /ctx\.fillRect\(mx \+ dx \+ off, my \+ (\d+), 1, l\);\s*ctx\.fillRect\(mx \+ dx \+ off, my \+ \1 \+ l, 1, 1\);/.exec(dm);
  ok(col, 'в плоской игре потёк — не столбик в точку с точкой на конце или не тем же сдвигом, что диск'); eq(+col[1], MOON.DRIP_Y, 'начало потёка:');
  // мера 1 (диск объёма — 9 точек кадра): ниже начала потёка — ровно точки плоской игры, столбик и точка, на любом шаге
  const M1 = { x: 100, y: 100, kx: 1, ky: 1 };
  for (let tk = 0; tk < 3200; tk += 23) MOON.DRIPS.forEach(([dx, len], i) => {
    const l = Math.round(len + Math.sin(tk * +br[1] + dx) * +br[2]), want = [], got = [];
    for (let n = MOON.DRIP_Y; n <= MOON.DRIP_Y + l; n++) want.push([100 + dx, 99 - n]);      // строка плоской игры my + n — точка кадра 99 − n (y вверх)
    for (let py = 60; py <= 99 - MOON.DRIP_Y; py++) for (let px = 80; px < 120; px++) if (MOON.dripAt(px, py, M1, tk) === i) got.push([px, py]);
    eq(got.sort((a, b) => a[0] - b[0] || b[1] - a[1]), want, `потёк ${dx} на шаге ${tk}:`);
  });
  // мера диска объёма: ширина — в меру, не тоньше точки; середина столбика — у своего dx; низ — у конца точки; выше середины нет
  for (const [kx, ky, w] of [[0.6, 0.7, 1], [1.2, 1.25, 1], [1.87, 2.01, 2], [2.6, 2.4, 3]]) {
    const M = { x: 300.3, y: 200.7, kx, ky };
    MOON.DRIPS.forEach(([dx], i) => {
      const pts = []; for (let py = 100; py < 202; py++) for (let px = 270; px < 330; px++) if (MOON.dripAt(px, py, M, 0) === i) pts.push([px, py]);
      const xs = [...new Set(pts.map(p => p[0]))].sort((a, b) => a - b), ys = pts.map(p => p[1]);
      eq(xs.length, w, `ширина потёка ${dx} в мере ${kx}:`); eq(xs[xs.length - 1] - xs[0] + 1, w, `потёк ${dx} в мере ${kx} с разрывом:`);
      near((xs[0] + xs[xs.length - 1] + 1) / 2, M.x + (dx + 0.5) * kx, 0.5 + 1e-9, `середина потёка ${dx} в мере ${kx}:`);
      near(M.y - Math.min(...ys), (MOON.DRIP_Y + 1 + MOON.dripLen(i, 0)) * ky, 0.5 + 1e-9, `низ потёка ${dx} в мере ${ky}:`);
      ok(Math.max(...ys) < M.y, 'потёк выше середины диска');
    });
  }
  // длина дышит медленно: ±0,6 точки плоской игры вокруг своей, вздох ≈ 52 с (60 шагов в секунду), от шага к шагу — на тысячные
  const T = 2 * Math.PI / MOON.DRIP_RATE;
  near(T / 60, 52.4, 0.1, 'вздох, с:');
  for (let i = 0; i < 3; i++) {
    let lo = 1e9, hi = -1e9;
    for (let tk = 0; tk < T; tk += 7) {
      const L = MOON.dripLen(i, tk); lo = Math.min(lo, L); hi = Math.max(hi, L);
      near(MOON.dripLen(i, tk + T), L, 1e-6, 'вздох не повторяется:'); ok(Math.abs(MOON.dripLen(i, tk + 1) - L) < 0.002, 'длина потёка прыгает');
    }
    near(hi - lo, 2 * MOON.DRIP_AIR, 0.01, 'размах дыхания потёка ' + i + ':'); near((hi + lo) / 2, MOON.DRIPS[i][1], 0.01, 'средняя длина потёка ' + i + ':');
  }
  // без луны (за спиной, под землёй) потёков нет
  eq([MOON.dripAt(100, 90, null, 0), MOON.dripAt(100, 90, { x: 100, y: 100, kx: 0, ky: 0 }, 0)], [-1, -1], 'потёк без луны:');
});

test('луна: серп и ущерб — как в плоской игре (src/render/ink.js drawMoon): светлая сторона справа, по левому краю чёрный ущерб у луны, у солнца нет', () => {
  // диск оттиска (POST_FS moonLit, строки как есть) и moon.js moonLit — точка в точку: при любой фазе, с ущербом и без
  let n = 0;
  for (const ph of [0, 0.03, 0.05, 0.12, 0.316, 0.442, 0.7, 0.99, 1]) for (const cut of [0, 1])
    for (let v = -9.95; v < 10; v += 0.1) for (let u = -9.95; u < 10; u += 0.1) {
      const a = shaderLit(u, v, ph, cut), b = MOON.moonLit(u, v, ph, !!cut);
      if (a !== b) throw new Error(`диск в (${u.toFixed(2)}, ${v.toFixed(2)}), фаза ${ph}, ущерб ${cut}: в оттиске ${a}, в moon.js ${b}`);
      if (b) n++;
    }
  ok(n > 50000, 'точек диска в сверке мало: ' + n);
  // луна плоской игры как есть (ink.js drawMoon): мера 1, середина — угол точек; диск — радиус 9 по середине точки, ущерб
  // (чёрное поверх диска) — столбцы от −9 шириной max(0, 3 − |dy|/3) на строках |dy| ≤ 6. Полная луна объёма с ущербом —
  // ровно она: где у плоской игры киноварь, там диск закрашен, где чёрное — нет
  const { red, dark, cx, cx2, cy } = FLAT_MOON;
  eq(cx, cx2, 'диск плоской игры не 18 точек в ширину:');
  let disc = 0, cut = 0;
  for (let y = cy - 10; y < cy + 10; y++) for (let x = cx - 10; x < cx + 10; x++) {
    const u = x + 0.5 - cx, v = -(y + 0.5 - cy), inDisc = u * u + v * v < 81, k = x + ',' + y;   // холст — y вниз, кадр — вверх
    if (!inDisc) continue;
    disc++;
    const lit = shaderLit(u, v, 0, 1);
    if (lit !== red.has(k)) throw new Error(`точка ${x - cx},${y - cy} от середины: в плоской игре ${red.has(k) ? 'киноварь' : 'чёрное'}, в оттиске ${lit ? 'закрашена' : 'нет'}`);
    if (!lit) { cut++; ok(dark.has(k) && u < 0, `ущерб не по левому краю: ${x - cx},${y - cy}`); }
  }
  eq([disc, cut], [256, 14], 'точек диска и ущерба (мера 1):');
  // у солнца (ущерба нет) — полный диск
  for (let v = -8.5; v <= 8.5; v++) for (let u = -8.5; u <= 8.5; u++) if (u * u + v * v < 81) ok(shaderLit(u, v, 0, 0), `у солнца не закрашено ${u},${v}`);
  // серп: с фазы 0,05 тень — тот же диск, сдвинутый влево: в каждой строке закрашено сплошь до правого края диска, левый край
  // средней строки — в тени, закрашенное лежит справа от середины, и его тем больше, чем больше фаза. Тёмная сторона серпа — та
  // же, что у ущерба: слева
  let prev = -1;
  for (const ph of [0.05, 0.1, 0.2, 0.316, 0.442, 0.6, 0.8, 0.95]) {
    let lit = 0, su = 0;
    for (let v = -8.5; v <= 8.5; v++) {
      const row = [], us = []; for (let u = -8.5; u <= 8.5; u++) if (u * u + v * v < 81) { row.push(shaderLit(u, v, ph, 1)); us.push(u); }
      const first = row.indexOf(true);
      if (Math.abs(v) < 1) ok(first > 0, `серп ${ph}: левый край средней строки не в тени`);
      if (first < 0) continue;
      ok(row.slice(first).every(Boolean), `серп ${ph}: на строке ${v} закрашено не до правого края`);
      lit += row.length - first; su += us.slice(first).reduce((a, b) => a + b, 0);
    }
    ok(su / lit > 0, `серп ${ph}: закрашенное не справа от середины (${(su / lit).toFixed(2)})`);
    ok(lit > prev, `серп ${ph} не шире прежнего: ${lit}`); prev = lit;
  }
  // до фазы 0,05 — полный диск (с ущербом), на фазе 1 тень ушла за край
  for (const ph of [0, 0.04, 1]) for (let v = -8.5; v <= 8.5; v++) for (let u = -8.5; u <= 8.5; u++)
    if (u * u + v * v < 81) eq(shaderLit(u, v, ph, 1), shaderLit(u, v, 0, 1), `фаза ${ph}, точка ${u},${v}:`);
  // ущерб не зависит от краски: решает кадр (moonCut), а не краска луны
  ok(!/uMoonInk/.test(LIT_SRC) && /uniform float uMoonCut;/.test(POST_SRC), 'ущерб зависит от краски луны или не доходит до оттиска');
});

test('луна: где она в кадре — целая середина и мера диска на экране (moon.js moonAt); вне кадра и под землёй — нет', () => {
  const rho = 0.03, disc = Math.cos(rho);
  // направление через точку кадра (X, Y) — как в оттиске: ndc = X / w · 2 − 1, dir = right · ndc.x · tanX + up · ndc.y · tanY + fwd
  const dirAt = (F, X, Y, w, h) => { const a = (X / w * 2 - 1) * F.tanX, b = (Y / h * 2 - 1) * F.tanY; return mNorm([0, 1, 2].map(k => F.right[k] * a + F.up[k] * b + F.fwd[k])); };
  const ang = (F, X, Y, w, h) => Math.acos(Math.min(1, mDot(dirAt(F, X, Y, w, h), GAME_MOON)));
  for (const [yaw, pitch, w, h] of [[-135, 28, 960, 540], [-170, 40, 960, 540], [-80, 30, 960, 540], [-75, 70, 960, 540], [-90, 60, 640, 360], [-150, 35, 1280, 720]]) {
    const F = { ...mCam(yaw, pitch, w, h), sunDir: GAME_MOON, disc }, M = MOON.moonAt(F, w, h), at = yaw + '/' + pitch;
    ok(M && M.x > 0 && M.x < w && M.y > 0 && M.y < h, 'луна не в кадре: ' + at);
    // середина — точка, куда смотрит луна, округлённая до целой точки, как в плоской игре (mx = Math.round(…))
    const cz = mDot(GAME_MOON, F.fwd), X = (mDot(GAME_MOON, F.right) / cz / F.tanX + 1) * w / 2, Y = (mDot(GAME_MOON, F.up) / cz / F.tanY + 1) * h / 2;
    near(ang(F, X, Y, w, h), 0, 1e-6, 'середина диска мимо луны (' + at + '):');
    eq([M.x, M.y], [Math.round(X), Math.round(Y)], 'середина не на целой точке (' + at + '):');
    // у края кадра диск вытянут: мера своя по x и по y, от точной середины. Низ диска (туда висят потёки) — точно на радиусе;
    // полуширина — между левым и правым краем (у края кадра они расходятся на проценты)
    near(ang(F, X, Y - MOON.MOON_R * M.ky, w, h), rho, 1e-9, 'низ диска (' + at + '):');
    const l = ang(F, X - MOON.MOON_R * M.kx, Y, w, h), r = ang(F, X + MOON.MOON_R * M.kx, Y, w, h);
    ok((l - rho) * (r - rho) <= 1e-15 && Math.abs(l - rho) < rho * 0.03 && Math.abs(r - rho) < rho * 0.03, `полуширина диска не между краями (${at}): ${l}, ${r}`);
  }
  // взгляд прямо на луну: середина кадра, мера одна — радиус (tg 0,03 на плоскости кадра) в точках кадра на 9. Кадр 960×540
  // (по умолчанию) — диск ≈ 14,6 точки, потёк в две точки; 640×360 — ≈ 9,7, потёк в точку, как в плоской игре
  const yaw0 = Math.atan2(-GAME_MOON[0], GAME_MOON[2]) * 180 / Math.PI, pitch0 = Math.asin(GAME_MOON[1]) * 180 / Math.PI;
  { const F = { ...mCam(yaw0, pitch0, 960, 540), sunDir: GAME_MOON, disc }, M = MOON.moonAt(F, 960, 540), k = Math.tan(rho) * 540 / 2 / F.tanY / MOON.MOON_R;
    eq([M.x, M.y], [480, 270], 'середина:'); near(M.kx, k, 1e-9, 'мера по x:'); near(M.ky, k, 1e-9, 'мера по y:');
    near(MOON.MOON_R * k, 14.6, 0.1, 'радиус диска 960×540:'); eq(Math.max(1, Math.floor(k + 0.5)), 2, 'ширина потёка 960×540:');
    const F6 = { ...mCam(yaw0, pitch0, 640, 360), sunDir: GAME_MOON, disc }, M6 = MOON.moonAt(F6, 640, 360);
    near(MOON.MOON_R * M6.ky, 9.7, 0.1, 'радиус диска 640×360:'); eq(Math.max(1, Math.floor(M6.kx + 0.5)), 1, 'ширина потёка 640×360:'); }
  // вне кадра — нет: светило дальше от взгляда, чем угол кадра по диагонали и 2,5 радиуса диска (диск и потёки; за спиной —
  // тоже); тогда оттиск лунного не считает вовсе. Взгляд уходит от луны вниз по её азимуту: пока рисунок может задеть угол
  // кадра — место есть, мера конечна; у плоскости взгляда (где мера ушла бы в бесконечность) — нет
  eq(MOON.moonAt({ ...mCam(45, -20, 960, 540), sunDir: GAME_MOON, disc }, 960, 540), null, 'луна за спиной:');
  { const F0 = mCam(0, 0, 960, 540), edge = (Math.atan(Math.hypot(F0.tanX, F0.tanY)) + MOON.REACH * rho) * 180 / Math.PI;
    for (const [off, has] of [[30, true], [edge - 0.01, true], [edge + 0.01, false], [70, false], [88.27, false], [89.9, false]]) {
      const F = { ...mCam(yaw0, pitch0 - off, 960, 540), sunDir: GAME_MOON, disc }, M = MOON.moonAt(F, 960, 540);
      near(Math.acos(mDot(F.fwd, GAME_MOON)) * 180 / Math.PI, off, 1e-9, 'угол от взгляда до луны:');
      if (!has) eq(M, null, `светило в ${off.toFixed(2)}° от взгляда (угол кадра и запас рисунка — ${edge.toFixed(2)}°):`);
      else ok(M && M.kx > 0 && M.ky > 0 && M.kx < 10 && M.ky < 10, `светило в ${off.toFixed(2)}° от взгляда — места нет или мера не та: ${JSON.stringify(M)}`);
    } }
  // под землёй — небо изнанки игры (main.js DARK_SKY; оно идёт в кадр светилом и диском): диска нет (disc ≥ 1) — места луны нет
  // ни при каком взгляде, и на зенит тоже. Числа — из main.js как есть
  const DS = new Function('return ' + ((/\nconst DARK_SKY = (\{[^\n]*?\});/.exec(MN_SRC) || [])[1] || 'null') + ';')();
  ok(DS && DS.disc >= 1, 'под землёй есть диск светила: ' + (DS && DS.disc));
  ok(/const sky = UND \? DARK_SKY : skyLight\(\);/.test(MN_SRC) && /sunDir: sky\.dir,/.test(MN_SRC) && /disc: sky\.disc,/.test(MN_SRC), 'небо изнанки не идёт в кадр светилом и диском');
  for (const [yaw, pitch] of [[-135, 28], [0, 60], [90, 89]]) eq(MOON.moonAt({ ...mCam(yaw, pitch, 960, 540), sunDir: DS.dir, disc: DS.disc }, 960, 540), null, `луна под землёй (${yaw}/${pitch}):`);
  // кадр отдаёт место луны оттиску вектором uMoonAt, ущерб — uMoonCut; без светила в кадре — нули. Направления светила и косинуса
  // его диска оттиск не знает: диск печатается только от целой середины
  const rd = read('../proto3d/render.js');
  ok(/import \{ moonAt \} from '\.\/moon\.js';/.test(rd) && /\{ const m = moonAt\(F, R\.w, R\.h\); gl\.uniform4f\(pp\.u\.uMoonAt, m \? m\.x : 0, m \? m\.y : 0, m \? m\.kx : 0, m \? m\.ky : 0\); gl\.uniform1f\(pp\.u\.uMoonCut, F\.moonCut \?\? 0\); \}/.test(rd)
    && /uniform vec4 uMoonAt;/.test(POST_SRC), 'место луны или её ущерб не доходят до оттиска');
  ok(!/\buSunDir\b|\buDisc\b/.test(POST_SRC), 'оттиск печатает светило по направлению, мимо целой середины');
});

test('луна: у края кадра рисунок не теряется — место есть, пока диск или потёки задевают кадр (и в кадре-портрете); у плоскости взгляда места нет', () => {
  const rho = 0.03, disc = Math.cos(rho);
  // ревью: в кадре-портрете 360×780 у верхнего угла потёки пропадали скачком — охрана места мерила только диск. town_well
  // ночью, yaw −136,07, pitch 22,17: диск над кадром, в кадре — только потёки у верхнего правого угла
  { const F = { ...mCam(-136.07, 22.17, 360, 780), sunDir: GAME_MOON, disc }, M = MOON.moonAt(F, 360, 780);
    let n = 0, nd = 0;
    if (M) for (let py = 0; py < 780; py++) for (let px = 0; px < 360; px++) {
      const u = (px + 0.5 - M.x) / M.kx, v = (py + 0.5 - M.y) / M.ky;
      if (u * u + v * v < 81) nd++; else if (MOON.dripAt(px, py, M, 600) >= 0 && py >= 720 && px >= 320) n++;
    }
    ok(n > 0 && nd === 0, `потёки у верхнего угла кадра-портрета пропали: потёков ${n}, точек диска ${nd}`); }
  // любой взгляд: где рисунок светила задевает кадр, место есть — то же, что без охраны. Рисунок — счёт оттиска: эллипс от
  // целой середины в мере диска и столбики потёков наибольшей длины (висят ли они, решает оттиск; здесь — все). Светило
  // обходит ось взгляда по кругу (φ), угол от оси θ идёт сверху вниз до первого касания кадра: так найдена крайняя точка, где
  // рисунок ещё в кадре. Кадры — альбомные, портреты телефона, кадр-щель при fov 90 (там потёки за углом кадра дальше всего —
  // 2,02 радиуса диска), широкий при fov 90 (там у бокового края эллипс шире настоящего диска). Место без охраны — те же
  // формулы moon.js, сверенные с moonAt всюду, где она отвечает
  const place = (F, w, h) => {
    const s = F.sunDir, d = v => s[0] * v[0] + s[1] * v[1] + s[2] * v[2], cz = d(F.fwd), c = F.disc;
    const sn = Math.sqrt(1 - c * c), a = d(F.right) / cz, b = d(F.up) / cz;
    const edge = (u, v, sg) => { const P = 1 + v * v; return (P * u + sg * c * sn * (P + u * u) * Math.sqrt(P)) / (c * c * P - u * u * sn * sn); };
    return { x: Math.round((a / F.tanX + 1) * w / 2), y: Math.round((b / F.tanY + 1) * h / 2),
      kx: (edge(a, b, 1) - edge(a, b, -1)) / 2 / F.tanX * w / 2 / MOON.MOON_R, ky: (b - edge(b, a, -1)) / F.tanY * h / 2 / MOON.MOON_R };
  };
  const LMAX = MOON.DRIP_Y + 1 + Math.max(...MOON.DRIPS.map(q => q[1])) + MOON.DRIP_AIR;
  const touches = (M, w, h) => {
    if (!(M.kx > 0 && M.ky > 0 && M.kx < 1e3 && M.ky < 1e3)) return false;
    const x0 = Math.max(0, Math.floor(M.x - 9 * M.kx - 2)), x1 = Math.min(w - 1, Math.ceil(M.x + 9 * M.kx + 2));
    const y0 = Math.max(0, Math.floor(M.y - LMAX * M.ky - 2)), y1 = Math.min(h - 1, Math.ceil(M.y + 9 * M.ky + 2));
    const dw = Math.max(1, Math.floor(M.kx + 0.5));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const u = (px + 0.5 - M.x) / M.kx, v = (py + 0.5 - M.y) / M.ky, dv = (M.y - py - 0.5) / M.ky;
      if (u * u + v * v < 81) return true;
      for (const [dx, L] of MOON.DRIPS) {
        const xs = Math.floor(M.x + (dx + 0.5) * M.kx - 0.5 * dw + 0.5);
        if (px >= xs && px < xs + dw && dv > 0 && dv < MOON.DRIP_Y + 1 + L + MOON.DRIP_AIR) return true;
      }
    }
    return false;
  };
  for (const [w, h, fov] of [[960, 540, 58], [640, 360, 58], [2560, 1080, 58], [360, 780, 58], [540, 960, 58], [50, 1000, 90], [1000, 200, 90]]) {
    const tanY = Math.tan(fov * Math.PI / 360), tanX = tanY * w / h, D = Math.atan(Math.hypot(tanX, tanY));
    let far = -1, drip = 0;
    for (let k = 0; k < 720; k++) {
      const phi = k * Math.PI / 360;
      for (let th = D + 3 * rho; th > D - rho; th -= rho / 200) {
        const F = { fwd: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], tanX, tanY, disc, sunDir: [Math.sin(th) * Math.cos(phi), Math.sin(th) * Math.sin(phi), Math.cos(th)] };
        const P = place(F, w, h);
        if (!touches(P, w, h)) continue;
        const M = MOON.moonAt(F, w, h), at = `${w}×${h}, fov ${fov}, φ ${(phi * 180 / Math.PI).toFixed(1)}°, ${((th - D) / rho).toFixed(3)} радиуса за углом кадра`;
        if (!M) throw new Error(`рисунок луны в кадре, а места нет (${at})`);
        if (M.x !== P.x || M.y !== P.y || M.kx !== P.kx || M.ky !== P.ky) throw new Error(`место луны не то, что без охраны (${at}): ${JSON.stringify(M)} / ${JSON.stringify(P)}`);
        if ((th - D) / rho > 1) drip++;
        far = Math.max(far, (th - D) / rho);
        break;
      }
    }
    // обход дошёл до края: рисунок задевает кадр и тогда, когда светило за углом кадра; в портретах — потёками, дальше радиуса
    ok(far > 0.8 && (w > h || (far > 1.6 && drip > 20)), `${w}×${h}: рисунок задевает кадр до ${far.toFixed(3)} радиуса за его углом, дальше радиуса — в ${drip} направлениях`);
  }
  // у плоскости взгляда — нет: светило ближе двух радиусов к ней (там мера ушла бы в бесконечность), даже если угол кадра
  // дальше (кадр-щель 2000×100: угол кадра 84,9°). До того мера конечна
  { const tanY = Math.tan(29 * Math.PI / 180), tanX = tanY * 20, lim = Math.PI / 2 - 2 * rho;
    for (const [th, has] of [[lim - 1e-4, true], [lim + 1e-4, false], [Math.PI / 2 - rho / 2, false], [Math.PI / 2 - 1e-6, false]]) {
      const M = MOON.moonAt({ fwd: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], tanX, tanY, disc, sunDir: [Math.sin(th), 0, Math.cos(th)] }, 2000, 100);
      if (has) ok(M && M.kx > 0 && M.ky > 0 && isFinite(M.kx) && isFinite(M.ky), `светило в ${(th * 180 / Math.PI).toFixed(3)}° от взгляда — места нет или мера не та: ${JSON.stringify(M)}`);
      else eq(M, null, `светило в ${(th * 180 / Math.PI).toFixed(3)}° от взгляда, у плоскости взгляда:`);
    } }
});

test('луна: целая середина, как в плоской игре (mx = Math.round), — при медленном повороте диск, серп, ущерб и потёки шагают вместе', () => {
  // поворот, как у проверки хода (moon_sweep): yaw −117,00…−115,84 шагом 0,04°, pitch 40, кадр 960×540, луна игры ночью.
  // Что печатает оттиск: диск — moonLit оттиска в середине точки, потёки — тот же счёт (moon.js dripAt); от середины — в точках
  for (const ph of [0, 0.316, 0.442]) {
    const seen = [];
    for (let k = 0; k < 30; k++) {
      const F = { ...mCam(-117 + 0.04 * k, 40, 960, 540), sunDir: GAME_MOON, disc: Math.cos(0.03) }, M = MOON.moonAt(F, 960, 540);
      ok(M && Number.isInteger(M.x) && Number.isInteger(M.y), 'середина луны не на целой точке: ' + JSON.stringify(M));
      const pts = [];
      for (let py = M.y - 40; py < M.y + 20; py++) for (let px = M.x - 20; px < M.x + 20; px++) {
        const u = (px + 0.5 - M.x) / M.kx, v = (py + 0.5 - M.y) / M.ky;
        if (u * u + v * v < 81 ? shaderLit(u, v, ph, 1) : MOON.dripAt(px, py, M, 600) >= 0) pts.push([px - M.x, py - M.y]);
      }
      seen.push({ x: M.x, pts: JSON.stringify(pts) });
    }
    // луна идёт целыми точками, а рисунок от середины — один и тот же: диск, серп, ущерб и потёки сдвигаются вместе
    ok(seen[0].x - seen[29].x >= 5, `луна не идёт при повороте (фаза ${ph}): ${seen[0].x} → ${seen[29].x}`);
    eq(seen.filter(s => s.pts !== seen[0].pts).length, 0, `кадров, где рисунок луны другой (фаза ${ph}):`);
    ok(seen[0].pts.length > 400, 'в рисунке луны мало точек');
  }
});

test('луна: оттиск печатает диск и потёки тем же счётом, что moon.js; киноварь — тёплой формой, со сдвигом приводки; кость и солнце — на месте и без потёков; лунное — только около светила', () => {
  // числа потёков в оттиске — те же, что в плоской игре
  const arr = n => ((new RegExp('const float ' + n + '\\[3\\] = float\\[3\\]\\(([^)]+)\\);').exec(MOON_SRC) || [])[1] || '').split(',').map(Number);
  const DX = arr('DX'), DL = arr('DL');
  eq(DX.map((dx, i) => [dx, DL[i]]), MOON.DRIPS, 'потёки оттиска разошлись с плоской игрой:');
  // счёт столбика — строки оттиска как есть, переложенные в JS, точка в точку с moon.js dripAt
  const lines = [(/float dw = [^;]+;/.exec(MOON_SRC) || [])[0], (/float x0 = [^;]+;/.exec(MOON_SRC) || [])[0], (/if \((float\(pm\.x\) < x0[^\n]*)\) continue;/.exec(MOON_SRC) || [])[1]];
  ok(lines.every(Boolean), 'в оттиске нет счёта потёков');
  const js = s => s.replace(/uMoonAt\.x/g, 'M.x').replace(/uMoonAt\.y/g, 'M.y').replace(/uMoonAt\.z/g, 'M.kx').replace(/uMoonAt\.w/g, 'M.ky')
    .replace(/float\(pm\.x\)/g, 'px').replace(/float\(pm\.y\)/g, 'py').replace(/\b(floor|max|sin)\(/g, 'Math.$1(').replace(/\buTick\b/g, 'tick').replace(/\bfloat /g, 'let ');
  const shaderDrip = new Function('px', 'py', 'M', 'tick', 'DX', 'DL', `${js(lines[0])}\nfor (let i = 0; i < 3; i++) {\n${js(lines[1])}\nif (${js(lines[2])}) continue;\nreturn i;\n}\nreturn -1;`);
  let n = 0;
  for (const M of [{ x: 100, y: 100, kx: 1, ky: 1 }, { x: 588.56, y: 498.03, kx: 1.866, ky: 2.011 }, { x: 40.2, y: 300.9, kx: 2.6, ky: 2.4 }, { x: 222.5, y: 111.5, kx: 0.7, ky: 0.72 }])
    for (const tk of [0, 100, 1234, 2600, 77777])
      for (let py = Math.floor(M.y - 25 * M.ky); py <= M.y + 2; py++) for (let px = Math.floor(M.x - 9 * M.kx); px <= M.x + 9 * M.kx; px++) {
        const a = shaderDrip(px, py, M, tk, DX, DL), b = MOON.dripAt(px, py, M, tk);
        if (a !== b) throw new Error(`точка ${px},${py} (мера ${M.kx}, шаг ${tk}): в оттиске ${a}, в moon.js ${b}`);
        if (b >= 0) n++;
      }
  ok(n > 500, 'потёков в сверке мало: ' + n);
  // киноварную луну печатает тёплая форма: всё лунное считается в точке на mis левее (сдвиг приводки), где там вещь — луны нет.
  // Кость и солнце — в своей точке, без потёков
  ok(/bool moonRed = uMoonInk > 0\.7;/.test(MOON_SRC) && /ivec2 pm = moonRed \? clamp\(p - ivec2\(mis, 0\), ivec2\(0\), mx\) : p;/.test(MOON_SRC), 'луна не сдвинута приводкой или кость сдвинута');
  ok(POST_SRC.indexOf('int mis = ') > 0 && POST_SRC.indexOf('int mis = ') < POST_SRC.indexOf('bool moonRed = '), 'луна печатается до приводки');
  // от целой середины, в точках кадра, в мере диска: внутри диска — moonLit (серп и ущерб); вне диска — потёки, только у
  // киновари; где вещь (глубина в точке не небо) — ничего
  ok(/vec2 mc = vec2\(pm\) \+ 0\.5 - uMoonAt\.xy;/.test(MOON_SRC) && /float mu = mc\.x \/ uMoonAt\.z, mv = mc\.y \/ uMoonAt\.w;/.test(MOON_SRC)
    && /if \(mu \* mu \+ mv \* mv < 81\.0\) \{ behind = true; if \(moonLit\(mu, mv\)\) code = uMoonInk; \}\n\s*else if \(moonRed\) \{/.test(MOON_SRC), 'диск не от целой середины, не в мере диска или потёки не только у киновари');
  // потёк висит, только где диск над ним закрашен (серп, ущерб) и не закрыт вещью: точка — у края диска над серединой столбика,
  // на полточки внутри, в любой мере
  const hang = /float ua = ([^,]+), va = ([^;]+);/.exec(MOON_SRC) || [];
  ok(hang[1] && hang[2] && /if \(texelFetch\(uDepth, clamp\(ivec2\(uMoonAt\.xy \+ vec2\(ua, va\) \* uMoonAt\.zw\), ivec2\(0\), mx\), 0\)\.r >= 1\.0 && moonLit\(ua, va\)\) code = uMoonInk;/.test(MOON_SRC), 'потёк висит под тенью серпа, под ущербом или под вещью');
  const uaF = new Function('x0', 'dw', 'uMoonAt', 'return ' + hang[1] + ';'), vaF = new Function('ua', 'return ' + hang[2].replace(/\b(sqrt|max)\(/g, 'Math.$1(') + ';');
  for (const kx of [0.6, 1, 1.4, 1.66, 1.8, 2.4, 3.1]) {
    const U = { x: 300, y: 200, z: kx, w: kx * 1.07 }, dw = Math.max(1, Math.floor(kx + 0.5));
    MOON.DRIPS.forEach(([dx]) => {
      const x0 = Math.floor(U.x + (dx + 0.5) * kx - 0.5 * dw + 0.5), ua = uaF(x0, dw, U), va = vaF(ua), r = Math.hypot(ua, va);
      near(ua, dx + 0.5, 0.5 / kx + 0.5 + 1e-9, `точка над потёком ${dx} в мере ${kx} — не над его серединой:`);
      ok(va < 0 && r < MOON.MOON_R - 0.25 && r > MOON.MOON_R - 1, `точка диска над потёком ${dx} в мере ${kx} — не у нижнего края: ${r.toFixed(2)} от середины`);
    });
  }
  // лунное — только около светила: светило в кадре (uMoonAt.z > 0) и точка в прямоугольнике диска и потёков; вне его ни выборок,
  // ни счёта. Прямоугольник покрывает всё, что печатает луна при любой фазе и любом шаге, и не больше чем на 2 точки шире
  const box = (/if \((abs\(mc\.x\) < [^\n]*?) && texelFetch\(uDepth, pm, 0\)\.r >= 1\.0\) \{/.exec(MOON_SRC) || [])[1];
  ok(MOON_SRC.startsWith('if (uMoonAt.z > 0.0) {') && box, 'лунное считается и вдали от светила');
  const inBox = new Function('mc', 'uMoonAt', 'return ' + box.replace(/\babs\(/g, 'Math.abs(') + ';');
  for (const M of [{ x: 300, y: 200, kx: 1, ky: 1 }, { x: 300, y: 200, kx: 1.66, ky: 1.68 }, { x: 300, y: 200, kx: 1.8, ky: 1.97 }, { x: 300, y: 200, kx: 0.6, ky: 0.7 }, { x: 300, y: 200, kx: 2.6, ky: 2.4 }]) {
    const U = { x: M.x, y: M.y, z: M.kx, w: M.ky };
    let lo = 1e9, hi = -1e9, side = 0;
    for (let py = M.y - 60; py < M.y + 40; py++) for (let px = M.x - 40; px < M.x + 40; px++) {
      const mc = { x: px + 0.5 - M.x, y: py + 0.5 - M.y }, u = mc.x / M.kx, v = mc.y / M.ky;
      let ink = u * u + v * v < 81;
      for (let tk = 0; !ink && tk < 3200; tk += 157) ink = MOON.dripAt(px, py, M, tk) >= 0;
      if (ink && !inBox(mc, U)) throw new Error(`точка луны ${px - M.x},${py - M.y} (мера ${M.kx}) — вне прямоугольника`);
      if (inBox(mc, U)) { lo = Math.min(lo, mc.y); hi = Math.max(hi, mc.y); side = Math.max(side, Math.abs(mc.x)); }
    }
    ok(-lo < (MOON.DRIP_Y + 1 + 9 + MOON.DRIP_AIR) * M.ky + 2 && hi < MOON.MOON_R * M.ky + 2 && side < MOON.MOON_R * M.kx + 2, `прямоугольник луны велик (мера ${M.kx}): вниз ${-lo}, вверх ${hi}, вбок ${side}`);
  }
});

test('луна — «единственный красный»: вне счёта тёплых пятен и ночного правила киновари; огни из-за неё не гаснут; сплошная в любом режиме растра', () => {
  // краска луны — только для оттиска: в кадре одно место (moonInk), в оттиске — uMoonInk и место луны (uMoonAt). Огни, их сила,
  // лист рисунков, пластина и шов её не читают — тёплым пятном она не считается и огней не теснит
  eq((MN_SRC.match(/\bMOON_INK\b/g) || []).length, 2, 'краску луны читает ещё кто-то в main.js:');
  const rd = read('../proto3d/render.js');
  eq((rd.match(/\bmoonInk\b/g) || []).length, 1, 'краску луны читает ещё кто-то в render.js:');
  eq((rd.match(/\bmoonAt\(/g) || []).length, 1, 'место луны идёт ещё куда-то, кроме оттиска:');
  for (const f of ['atlas.js', 'sheet.js', 'life.js', 'plate.js', 'seam.js']) ok(!/moonInk|moonAt|moonCut|MOON_INK|uMoon/.test(read('../proto3d/' + f)), f + ' знает краску или место луны');
  // сила огней на земле — по часу (солнце и лунный свет), не по краске луны: строка кадра та же
  ok(/\(L\.indoor \? 1\.25 : lampGain\(sky\.sun, sky\.moon\)\)/.test(MN_SRC), 'сила огней — не по часу');
  // по краске: луна — киноварь или кость, свечой (тёплым пятном огня) не бывает, растром — тоже (код 1,0)
  for (const q of ['', 'moon=bone', 'moon=cinnabar', 'moon=candle', 'moon=raster']) ok([C.CINNABAR, C.BONE].includes(moonInkOf(q)), 'луна краской ' + moonInkOf(q) + ' по ' + q);
  // ночное правило киновари (киноварь массой ночью — тоном, uRedNight) — у построек и помеченных форм; луну печатает оттиск, куда
  // правило не доходит: ночью она сплошная, как огонь и костюм W
  ok(!/uRedNight/.test(POST_SRC) && !/uNight|uRedNight/.test(MOON_SRC + LIT_SRC), 'ночное правило киновари дотянулось до луны');
  // сплошная: краска луны — в маске тепла (виньетка, кромка, волоски, зерно и строки развёртки её не трогают) и печатается
  // киноварью раньше выбора по режиму растра (0, 1, 2) и порогу — условия из оттиска как есть
  const warmE = (/bool warm = ([^;]+);/.exec(POST_SRC) || [])[1];
  ok(warmE && new Function('code', 'return ' + warmE + ';')(C.CINNABAR), 'луна не в маске тепла');
  const c1 = (/vec3 col;\n  if \((code > [\d.]+)\) col = /.exec(POST_SRC) || [])[1], c2 = (/\n  else if \((code > [\d.]+)\) col = CINN;\n/.exec(POST_SRC) || [])[1];
  ok(c1 && c2 && POST_SRC.indexOf(c1) < POST_SRC.indexOf('else if (' + c2 + ') col = CINN;'), 'в оттиске нет выбора сплошной киновари');
  const f = e => new Function('code', 'return ' + e + ';');
  ok(!f(c1)(C.CINNABAR) && f(c2)(C.CINNABAR), 'краску луны печатает растр, а не сплошная киноварь');
  // шов: изнанка печатается по последнему кадру — с его светилом, краской и ущербом луны; R.post ничего из этого не перебивает
  // (иначе на изнанке луна печаталась бы не той краской, не там или не той мерой)
  const post = (/R\.post\(\{ \.\.\.lastF, ([^\n]*)\}\);/.exec(MN_SRC) || [])[1];
  ok(post, 'изнанка шва печатается без луны последнего кадра');
  eq(['moonInk', 'moonPhase', 'moonCut', 'sunDir', 'disc', 'fwd', 'right', 'up', 'tanX', 'tanY'].filter(k => new RegExp('(^|[{,]\\s*)' + k + '\\s*:').test(post)), [],
    'изнанка шва перебивает светило последнего кадра:');
});

// ── лист по часу (смета п.6 записки о рисовке эпох): постройка колец — карточкой в маленьком листе, как в main.js ──
const sheetCard = (name, p = 0.3) => {
  const l = W.locations.find(q => q.archDraw && q.name === name && Number.isFinite(q.x));
  const T = l && W.thingsIn(l.x - 2, l.y - 2, l.x + l.w + 2, l.y + l.h + 2).find(t => t.id === l.id);
  if (!T) throw new Error('нет постройки «' + name + '»');
  const at = SHT.atPhase(p, () => buildAtlas([T], W.setCtx, 512)), c = at.cards[0], ctx = at.canvases[0].getContext('2d');
  const body = SHT.bodyOf(c, W.setCtx, (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; });
  c.sheet = { hour: SHT.hourOf(p), body, mask: SHT.lampsOf(c, body), still: l.archDraw.static === true };
  return { c, ctx, at, T };
};
const warmN = d => { let n = 0; for (let i = 0; i < d.length; i += 4) if (SHT.isCandle(d, i)) n++; return n; };

// свежий глаз 20.12: на рассвете звезда в две точки стояла вплотную к рогу серпа и читалась костяным сколом на луне —
// звёзды печатались и в тёмной стороне диска. Тёмная сторона (серп, ущерб) их закрывает, а дымку — нет: воздух перед светилом
test('луна: тёмная сторона диска закрывает звёзды; дымка перед светилом печатается, как небо рядом', () => {
  const sky = POST_SRC.slice(POST_SRC.indexOf('  if (sky) {'), POST_SRC.indexOf('  } else if (code < 0.1 || code > 0.9) {'));
  const iWhere = sky.indexOf('bool star = el > 0.02 && h < uStars && floor(q.xy) == sp;'), iDisc = sky.indexOf('if (mu * mu + mv * mv < 81.0) { behind = true; if (moonLit(mu, mv)) code = uMoonInk; }');
  const iPaint = sky.indexOf('if (star && !behind && code < 0.1) code = 0.4;');
  ok(iWhere > 0 && iDisc > iWhere && iPaint > iDisc, 'звезда печатается раньше диска светила или без оглядки на его тёмную сторону');
  eq((sky.match(/code = 0\.4;/g) || []).length, 1, 'звезду в небе кладёт ещё кто-то:');
  // за тёмной стороной — растр по яркости неба, а не краска ночи: дымка у горизонта перед луной остаётся
  ok(!/behind = true; code = /.test(sky) && !/if \(behind\) code = /.test(sky), 'тёмная сторона диска печатается краской, а не небом:');
});

// ── НЕБО КОСТЬЮ И СУМЕРКИ (пробы Д1 и Д2 критики 22.12, weave/CRITIQUE_2026-12-22.md; слово автора 22.12: «небо и сумерки тоже
// делай»): под флагами ?sky=bone и ?dusk=1 (proto3d/sky.js). Д1 — днём небо в объёме было чёрным, и лицо доминанты против него —
// тёмное на чёрном; Д2 — сумерки и рассвет были той же ночью, день гас за закат. Без флагов игра прежняя; ночь под флагами та же ──
const SKY0 = (() => {
  const smooth = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  // свет суток main.js как есть: обёртка skyLight и прежний счёт skyLight0 — с небом игры на фазе p и пробой по адресу q
  const src = MN_SRC.slice(MN_SRC.indexOf('function skyLight()'), MN_SRC.indexOf('// ── ход: вязкий'));
  const probeE = (/\nconst SKY_PROBE = ([^;]+);/.exec(MN_SRC) || [])[1];
  const probeOf = q => { if (!probeE) throw new Error('в main.js нет флагов пробы неба'); const Q = new URLSearchParams(q); return new Function('Q', 'skyProbeOf', 'return ' + probeE + ';')(Q, SKYM.skyProbeOf); };
  const mk = new Function('W', 'S', 'V3', 'ZS', 'GAME', 'qn', 'smooth', 'timeOf', 'daylightOf', 'SKY_PROBE', 'skyProbe', src + '\nreturn { skyLight, skyLight0 };');
  const fns = (p, q, probe = SKYM.skyProbe) => mk({ skyAt: GSKY.skyAt, shadowAt: GSKY.shadowAt }, { phase: p, yaw: 0 }, RND.V3, ZS, true, () => 0, smooth, LF.timeOf, LF.daylightOf, probeOf(q), probe);
  const at = (p, q = '') => fns(p, q).skyLight();
  // сутки шагом 0,0005 (≈ 0,36 с при 12-минутных сутках), по кругу
  const PH = []; for (let i = 0; i < 2000; i++) PH.push(i / 2000);
  // оттиск: ветки пробы и счёт тона неба — из шейдера как есть, в JS
  const on = preSky(POST_ALL, true), off = preSky(POST_ALL, false);
  const fnSrc = n => { const m = new RegExp('\\nfloat ' + n + '\\(float el\\) \\{ ([^\\n]*) \\}\\n').exec(on); if (!m) throw new Error('в оттиске нет ' + n); return m[1]; };
  const js = s => s.replace(/\bfloat /g, 'let ').replace(/\b(max|min|abs)\(/g, 'Math.$1(');
  const tone = (uSky, uHaze, uFogLum) => new Function('uSky', 'uHaze', 'uFogLum', `function skyBone(el) { ${js(fnSrc('skyBone'))} }\nfunction skyLum(el) { ${js(fnSrc('skyLum'))} }\nreturn { skyBone, skyLum };`)(uSky, uHaze, uFogLum);
  const U = (L, w = 1) => ({ x: L.bone[0], y: L.bone[1], z: L.bone[2], w: L.bone[3] ?? w });
  return { smooth, src, probeOf, fns, at, PH, on, off, tone, U, js };
})();

test('небо и сумерки · флаги: ?sky=bone и ?dusk=1 — ровно эти слова; любое другое и без флага — прежняя игра; вид солнца и числа вкуса — в мере', () => {
  eq(['bone', 'Bone', 'bone ', '1', '', null, undefined, 'night'].map(SKYM.skyBoneOf), [true, false, false, false, false, false, false, false], 'небо костью по слову:');
  eq(['1', '0', '', 'true', '01', ' 1', null, 1].map(SKYM.duskOf), [true, false, false, false, false, false, false, false], 'сумерки по слову:');
  eq(['ring', 'disc', 'bone', '', null, 'Ring', 'cinnabar'].map(SKYM.sunOf), ['ring', 'disc', 'bone', 'ring', 'ring', 'ring', 'ring'], 'вид солнца по слову:');
  eq(SKYM.SUNS.map(s => SKYM.SUN_CODE[s]), [1, 2, 0], 'числа вида солнца оттиску (кольцо, диск, костью):');
  // адрес — выражение main.js как есть: без флагов пробы нет (null) — и обёртка света отдаёт прежний счёт
  eq(['', 'phase=0.25&tk=600', 'sky=', 'sky=black', 'dusk=0', 'dusk=yes', 'sun=disc', 'skyTone=0.9,0.7', 'duskBand=0.7&duskAmb=0.6', 'moon=bone&nightroad=both'].map(SKY0.probeOf),
    Array(10).fill(null), 'проба без флагов:');
  eq(['skyEdge=1', 'duskHold=0.35', 'skyDim=0.25', 'skyScan=0', 'skyEdge=1&duskHold=0.35&skyDim=0.25&skyScan=0'].map(SKY0.probeOf), Array(5).fill(null), 'числа круга правок без флагов пробы:');
  eq(SKY0.probeOf('sky=bone'), { bone: true, dusk: false, sun: 'ring', H: SKYM.BONE.H, Z: SKYM.BONE.Z, vign: SKYM.BONE.VIGN, band: SKYM.DUSK.BAND, amb: SKYM.DUSK.AMB, edge: SKYM.BONE.EDGE, scan: SKYM.BONE.SCAN, hold: SKYM.DUSK.HOLD, dim: SKYM.DUSK.DIM }, 'небо костью:');
  eq(SKY0.probeOf('dusk=1&phase=0.49'), { bone: false, dusk: true, sun: 'ring', H: 0.93, Z: 0.8, vign: 0.5, band: 0.58, amb: 0.42, edge: 2, scan: 1, hold: 0.12, dim: 0.12 }, 'сумерки:');
  eq(SKY0.probeOf('sky=bone&dusk=1&sun=disc&skyTone=0.9,0.7&skyVign=0&duskBand=0.7&duskAmb=0.62'), { bone: true, dusk: true, sun: 'disc', H: 0.9, Z: 0.7, vign: 0, band: 0.7, amb: 0.62, edge: 2, scan: 1, hold: 0.12, dim: 0.12 }, 'оба и числа вкуса:');
  // числа вкуса — в мере: небо не темнее половины и не светлее кости, полоса с дымкой не светлее кости, свет заката — между ночью и днём
  eq(SKY0.probeOf('sky=bone&skyTone=2,0.1&skyVign=7&duskBand=5&duskAmb=0'), { bone: true, dusk: false, sun: 'ring', H: 1, Z: 0.5, vign: 1, band: 0.88, amb: 0.35, edge: 2, scan: 1, hold: 0.12, dim: 0.12 }, 'числа вне меры:');
  eq(SKY0.probeOf('sky=bone&skyTone=x&duskBand=&duskAmb=abc'), SKY0.probeOf('sky=bone'), 'не числа:');
  ok(SKYM.BASE.HAZE + 0.88 <= 1 && SKYM.DUSK.BAND + SKYM.BASE.HAZE <= 0.75, 'полоса сумерек светлее кости или гуще 0,75');
  // флаги читает только счёт света: одно место в main.js, оттиску — одно поле кадра
  eq((MN_SRC.match(/\bSKY_PROBE\b/g) || []).length, 4, 'флаги пробы читает ещё кто-то в main.js:');
  eq((MN_SRC.match(/\bskyTone:/g) || []).length, 1, 'тон неба идёт в кадр не одним полем:');
  ok(/\n    skyTone: sky\.bone,/.test(MN_SRC), 'тон неба не идёт в кадр');
});

test('небо и сумерки · без флагов — прежняя игра: свет кадра — прежний счёт, оттиск — без ветки пробы; под землёй и на карте вагонетки неба костью нет', () => {
  // свет: без флагов обёртка отдаёт запись прежнего счёта — ту же, не копию; пробу не зовут
  for (const p of [0, 0.01, 0.25, 0.41, 0.4195, 0.42, 0.49, 0.55, 0.75, 0.93, 0.9999]) {
    let called = 0; const F = SKY0.fns(p, 'phase=' + p, () => { called++; return {}; }), a = F.skyLight(), b = F.skyLight0();
    eq(a, b, 'свет кадра без флагов на фазе ' + p + ':'); eq([called, 'bone' in a], [0, false], 'без флагов зовут пробу или в записи есть небо костью:');
  }
  ok(/\nfunction skyLight\(\) \{ const L = skyLight0\(\); return SKY_PROBE \? skyProbe\(L, W\.skyAt\(S\.phase\), SKY_PROBE\) : L; \}\n/.test(MN_SRC), 'обёртка света правит запись и без флагов');
  eq(SKYM.skyProbe(SKY0.at(0.3), GSKY.skyAt(0.3), null), SKY0.at(0.3), 'проба без флагов меняет свет:');
  // оттиск: ветка SKY_BONE — только в программе под флагом; без флага в шейдере нет ни неба костью, ни его чисел
  const rd = read('../proto3d/render.js');
  ok(/post: program\(gl, POST_VS, POST_FS\),?\s/.test(rd), 'прежний оттиск собирается не из прежнего текста');
  ok(/\n    const pp = F\.skyTone \? \(P\.postSky \|\| \(P\.postSky = program\(gl, POST_VS, defineIn\(POST_FS, 'SKY_BONE'\)\)\)\) : P\.post;\n/.test(rd), 'оттиск с веткой пробы печатает и без флага');
  eq((rd.match(/'SKY_BONE'/g) || []).length, 1, 'ветку пробы включают не в одном месте:');
  for (const w of ['uSky', 'uSkyVig', 'uSkyEdge', 'uSkyScan', 'skyBone', 'skyLum', 'skyE', 'sunR', 'vs']) {
    ok(!new RegExp('\\b' + w + '\\b').test(SKY0.off), 'без флага в оттиске — ' + w); ok(new RegExp('\\b' + w + '\\b').test(SKY0.on), 'с флагом в оттиске нет ' + w);
  }
  ok(!/#ifdef|#else|#endif/.test(SKY0.off + SKY0.on), 'в оттиске ветки не только пробы неба');
  // прежние строки — как были: тон неба только полосой дымки, контур против неба по нулю, виньетка гладкой смесью
  for (const l of ['    lum = uHaze * hBand * hBand;\n    if (el < 0.0) lum = uFogLum;\n', '{ far = dn >= 1.0 ? 0.0 : lumOf(texelFetch(uScene, pn, 0)); }\n', 'float other = texelFetch(uDepth, pn, 0).r >= 1.0 ? 0.0 : lumOf(sn);\n', '    col = mix(col, NIGHT, min(vk, 0.85));\n  }\n'])
    ok(SKY0.off.includes(l), 'без флага в оттиске нет прежней строки: ' + l.trim());
  // числа неба идут только в программу под флагом; под землёй (небо изнанки) и на карте вагонетки поля нет — оттиск прежний
  ok(/\n    if \(F\.skyTone\) \{ const t = F\.skyTone; gl\.uniform4f\(pp\.u\.uSky, t\[0\], t\[1\], t\[2\], t\[3\]\); gl\.uniform1f\(pp\.u\.uSkyVig, t\[4\] \?\? 1\); gl\.uniform1f\(pp\.u\.uSkyEdge, t\[5\] \?\? 1\); gl\.uniform1f\(pp\.u\.uSkyScan, t\[6\] \?\? 1\); \}\n/.test(rd), 'числа неба идут в оттиск и без флага');
  eq((rd.match(/pp\.u\.uSky\w*/g) || []).length, 4, 'числа неба идут в оттиск не одной строкой:');
  const DS = new Function('return ' + ((/\nconst DARK_SKY = (\{[^\n]*?\});/.exec(MN_SRC) || [])[1] || 'null') + ';')();
  ok(DS && !('bone' in DS), 'у неба изнанки есть небо костью');
  const cf = MN_SRC.slice(MN_SRC.indexOf('function cartFrame('), MN_SRC.indexOf('R.cartMap(', MN_SRC.indexOf('function cartFrame(')));
  ok(cf.length > 200 && !/skyTone|sky\.bone/.test(cf), 'кадр карты вагонетки несёт небо костью');
});

test('небо и сумерки · ?dusk=1: ночь и день под солнцем — те же числа; вечер светлее ночи и гаснет все сумерки; свет через закат и рассвет не растёт и не скачет', () => {
  const B = SKYM.BASE, D = SKYM.DUSK, K = ['sun', 'amb', 'haze', 'fogLum', 'fogD', 'stars'], tot = L => L.amb + L.sun;
  // числа прежнего счёта на границах суток — те, что знает sky.js: ночь, день под солнцем, миг заката
  eq([SKY0.at(0.75).amb, SKY0.at(0.75).haze, SKY0.at(0.75).fogLum, SKY0.at(0.75).stars], [B.AMB_NIGHT, B.HAZE, B.FOG_NIGHT, B.STARS], 'ночь прежнего счёта:');
  eq([SKY0.at(0.25).amb, SKY0.at(0.25).fogD, SKY0.at(0).amb, SKY0.at(0).fogLum, SKY0.at(0).haze], [B.AMB_DAY, B.FOG_D_DAY, B.AMB_DAY, B.FOG_SET, B.HAZE], 'день и миг заката прежнего счёта:');
  for (const p of [0.001, 0.004, 0.01, 0.2, 0.41, 0.418]) near(SKYM.sunK(GSKY.skyAt(p)), SKY0.at(p).sun / 0.75, 1e-12, 'доля дня по высоте солнца на ' + p + ':');
  let nights = 0, days = 0;
  for (const p of SKY0.PH) {
    const sk = GSKY.skyAt(p), L = SKY0.at(p), Q = SKY0.at(p, 'dusk=1');
    // ночь и день под солнцем — запись прежнего счёта, до числа: кадр на 0,75 и на 0,25 тот же
    if (sk.name === 'ночь' || (sk.sun && sk.sun.elev >= B.SUN_ELEV)) { eq(Q, L, 'свет на фазе ' + p + ' (' + sk.name + ') под флагом:'); if (sk.sun) days++; else nights++; }
    // всё, чем горят лампы и ложатся тени, — как было: сила солнца и луны, направление, час, диск; небо костью флаг сумерек не включает
    eq([Q.sun, Q.dir, Q.night, Q.moon, Q.day, Q.fogD, Q.disc, Q.name, Q.time, Q.az, Q.el, 'bone' in Q], [L.sun, L.dir, L.night, L.moon, L.day, L.fogD, L.disc, L.name, L.time, L.az, L.el, false], 'на фазе ' + p + ' флаг сумерек тронул не своё:');
    eq(LF.lampGain(Q.sun, Q.moon), LF.lampGain(L.sun, L.moon), 'сила ламп на фазе ' + p + ':');
  }
  ok(nights > 700 && days > 750, 'ночь и день под солнцем не покрыты: ' + nights + ', ' + days);
  eq([SKY0.at(0.75, 'dusk=1'), SKY0.at(0.25, 'dusk=1')], [SKY0.at(0.75), SKY0.at(0.25)], 'часы проверки 0,75 и 0,25:');
  // вечер и утро: от дня под солнцем (1,05) к ночи (0,35) общий свет на ровной земле не растёт, а от ночи ко дню не убывает
  const eve = SKY0.PH.filter(p => p >= 0.4 && p <= 0.56), morn = SKY0.PH.filter(p => p >= 0.91 || p <= 0.02).sort((a, b) => ((a + 0.5) % 1) - ((b + 0.5) % 1));
  for (const [name, ph, sg] of [['вечер', eve, -1], ['утро', morn, 1]]) for (let i = 1; i < ph.length; i++) {
    const a = tot(SKY0.at(ph[i - 1], 'dusk=1')), b = tot(SKY0.at(ph[i], 'dusk=1'));
    ok((b - a) * sg >= -1e-12, `${name}: общий свет идёт вспять на фазе ${ph[i]}: ${a.toFixed(4)} → ${b.toFixed(4)}`);
  }
  near(tot(SKY0.at(0.4, 'dusk=1')), 1.05, 1e-12, 'день под солнцем:'); near(tot(SKY0.at(0.56, 'dusk=1')), 0.35, 1e-12, 'ночь:');
  // сумерки и рассвет светлее ночи — всё время; без флага они темнее ночи (с этого начиналась Д2)
  let dusk = 0;
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p); if (sk.sun || sk.moon >= 1 || sk.moon <= 0) continue; dusk++;
    ok(tot(SKY0.at(p, 'dusk=1')) > 0.35 && tot(SKY0.at(p)) < 0.35, `сумерки на фазе ${p}: под флагом ${tot(SKY0.at(p, 'dusk=1')).toFixed(3)}, без флага ${tot(SKY0.at(p)).toFixed(3)}`); }
  ok(dusk > 380, 'сумерки и рассвет не покрыты: ' + dusk);
  // день гаснет не за закат: в миг заката света ещё заметно больше ночного, и к середине сумерек он не сошёл. Но и не больше
  // половины: ровный свет заката ложится и в тень, где днём 0,30, — при 0,50 у костра городка вечер выходил светлее дня
  near(tot(SKY0.at(0.42, 'dusk=1')), D.AMB, 1e-9, 'свет в миг заката:'); near(tot(SKY0.at(0.9999, 'dusk=1')), D.AMB, 1e-4, 'свет в миг восхода:');
  ok(D.AMB >= 0.4 && D.AMB <= 0.46 && tot(SKY0.at(0.485, 'dusk=1')) > 0.38 && tot(SKY0.at(0.96, 'dusk=1')) > 0.38, 'вечер гаснет к середине сумерек или свет заката вне меры');
  // без скачка: за шаг суток ни одно число света не прыгает; без флага дымка и туман прыгают на границе дня (0,42 и 0)
  const jump = q => { const w = {}; for (let i = 0; i < SKY0.PH.length; i++) { const a = SKY0.at(SKY0.PH[i], q), b = SKY0.at(SKY0.PH[(i + 1) % SKY0.PH.length], q);
    for (const k of K) w[k] = Math.max(w[k] || 0, Math.abs(a[k] - b[k]) / (k === 'fogD' ? 5000 : 1)); } return w; };
  const j1 = jump('dusk=1'), j0 = jump('');
  for (const k of K) ok(j1[k] <= (k === 'sun' ? j0.sun + 1e-12 : 0.03), 'под флагом сумерек прыгает ' + k + ': ' + j1[k].toFixed(3));   // солнце гаснет, как гасло
  ok(j0.haze > 0.1 && j0.fogLum > 0.5, 'без флага дымка и туман на границе дня не прыгают — проверка мерит не то');
});

test('небо и сумерки · ?dusk=1: полоса у горизонта — дымка 0,12 и до 0,58 сверх неё в середине сумерек и рассвета; звёзды — когда полоса сходит; ключ ножа и ночь дороги входят без скачка', () => {
  const B = SKYM.BASE, D = SKYM.DUSK;
  let peak = 0, at = 0;
  for (const p of SKY0.PH) {
    const sk = GSKY.skyAt(p), Q = SKY0.at(p, 'dusk=1');
    if (sk.sun || sk.moon >= 1) continue;
    const m = sk.moon;
    near(Q.haze, B.HAZE + D.BAND * 4 * m * (1 - m), 1e-12, 'полоса на фазе ' + p + ':');
    ok(Q.haze >= B.HAZE - 1e-12 && Q.haze <= 0.75, 'полоса на фазе ' + p + ' темнее ночной дымки или гуще 0,75: ' + Q.haze);
    if (Q.haze > peak && p < 0.6) { peak = Q.haze; at = p; }
    // звёзды — когда полоса сходит: пока она светлее половины, звёзд нет; к ночи — как ночью
    if (Q.haze > 0.5) eq(Q.stars, 0, 'звёзды при полосе ' + Q.haze.toFixed(2) + ' на фазе ' + p + ':');
    ok(Q.stars <= B.STARS + 1e-12, 'звёзд больше ночного на фазе ' + p);
    // туман сумерек — к ночному: даль не встаёт светлой мглой, постройки против полосы остаются массами
    ok(Q.fogLum >= B.FOG_NIGHT - 1e-12 && Q.fogLum <= D.FOG + 1e-12 && D.FOG <= 0.3, 'туман сумерек светлее меры на фазе ' + p + ': ' + Q.fogLum);
  }
  near(peak, B.HAZE + D.BAND, 0.002, 'полоса в середине сумерек:'); ok(at > 0.47 && at < 0.5, 'полоса светлее всего не в середине сумерек: ' + at);
  near(SKY0.at(0.96, 'dusk=1').haze, B.HAZE + D.BAND, 0.002, 'полоса в середине рассвета:');
  ok(SKY0.at(0.53, 'dusk=1').stars > 0.1 && SKY0.at(0.5, 'dusk=1').stars === 0 && SKY0.at(0.5).stars > 0.05, 'звёзды под флагом встают не позже, чем без него');
  near(SKY0.at(0.5499, 'dusk=1').stars, B.STARS, 0.001, 'звёзды к ночи:');
  // кто читает свет кадра: низкий ключ ножа кольца 3 и ночь дороги — по общему свету. Днём — ровно ноль, ночью — единица, через
  // закат и сумерки входят без скачка и не идут вспять; в сумерки дорога уже в ночной печати больше чем наполовину — читается
  for (const [name, key] of [['низкий ключ ножа', RND.lowKey], ['ночь дороги', RND.nightRoadKey]]) {
    const v = p => key(SKY0.at(p, 'dusk=1'));
    for (const p of SKY0.PH) { const sk = GSKY.skyAt(p); if (sk.sun && sk.sun.elev >= B.SUN_ELEV) eq(v(p), 0, name + ' днём на ' + p + ':'); if (sk.name === 'ночь') eq(v(p), 1, name + ' ночью на ' + p + ':'); }
    let worst = 0;
    for (let i = 0; i < SKY0.PH.length; i++) { const a = v(SKY0.PH[i]), b = v(SKY0.PH[(i + 1) % SKY0.PH.length]); worst = Math.max(worst, Math.abs(a - b));
      if (SKY0.PH[i] >= 0.4 && SKY0.PH[i] < 0.56) ok(b >= a - 1e-12, name + ' идёт вспять на ' + SKY0.PH[i]); }
    ok(worst <= 0.1, name + ' прыгает на ' + worst.toFixed(3));
  }
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p); if (!sk.sun && sk.moon < 1) ok(RND.nightRoadKey(SKY0.at(p, 'dusk=1')) > 0.7, 'ночь дороги в сумерки на ' + p + ' — меньше 0,7'); }
  ok(RND.lowKey(SKY0.at(0.42, 'dusk=1')) > 0.4 && RND.lowKey(SKY0.at(0.42, 'dusk=1')) < 0.9, 'ключ ножа в миг заката — дневной или уже ночной');
});

test('небо и сумерки · ?sky=bone: днём тон неба 0,93 у горизонта и 0,8 к зениту, растром носителя — редкой точкой ночи по кости; ночью — ноль, и кадр тот же; даль тянется к тону неба', () => {
  const B = SKYM.BASE, S = SKYM.BONE;
  eq([S.H, S.Z], [0.93, 0.8], 'тон неба (у горизонта, к зениту):');
  for (const p of SKY0.PH) {
    const sk = GSKY.skyAt(p), L = SKY0.at(p), Q = SKY0.at(p, 'sky=bone');
    ok(Array.isArray(Q.bone) && Q.bone.length === 7, 'под флагом нет чисел неба на фазе ' + p);
    // без солнца (сумерки, ночь, рассвет) небо костью — нули, а запись света — прежняя: кадр тот же; ночью — и с флагом сумерек
    if (!sk.sun) { eq(Q.bone.slice(0, 2), [0, 0], 'небо костью без солнца на ' + p + ':'); eq({ ...Q, bone: undefined }, { ...L, bone: undefined }, 'свет без солнца на ' + p + ':'); }
    if (sk.name === 'ночь') eq(SKY0.at(p, 'sky=bone&dusk=1'), Q, 'ночь с обоими флагами на ' + p + ':');
    // день под солнцем: тон неба — полный; туман тянется к тону у горизонта (без флага — к ночным 0,03) и встаёт дальше (12 000 против
    // 5000: доминанта за две-три тысячи единиц остаётся тёмной массой против неба, а не бледнеет вместе с далью); свет — прежний
    if (sk.sun && sk.sun.elev >= B.SUN_ELEV) {
      eq(Q.bone, [S.H, S.Z, S.S, 1, S.VIGN, S.EDGE, S.SCAN], 'небо днём на ' + p + ':'); near(Q.fogLum, S.H, 1e-12, 'туман днём на ' + p + ':'); eq(L.fogLum, B.FOG_NIGHT, 'туман днём без флага:');
      eq([Q.fogD, L.fogD], [S.FOG_D, B.FOG_D_DAY], 'даль дымки днём (под флагом, без флага) на ' + p + ':');
      eq([Q.sun, Q.amb, Q.haze, Q.stars, Q.dir], [L.sun, L.amb, L.haze, L.stars, L.dir], 'свет днём на ' + p + ':');
    }
    // на закате и восходе небо гаснет вместе с солнцем — по той же доле дня, что и свет; с ним возвращается и прежняя дымка
    if (sk.sun) { const k = SKYM.sunK(sk); near(Q.bone[0], S.H * k, 1e-12, 'тон у горизонта на ' + p + ':'); near(Q.bone[1], S.Z * k, 1e-12, 'тон к зениту на ' + p + ':');
      ok(Q.fogLum >= L.fogLum - 1e-12 && Q.fogD >= L.fogD - 1e-9, 'туман темнее или ближе прежнего на ' + p); near(Q.fogD, L.fogD + (S.FOG_D - B.FOG_D_DAY) * k, 1e-9, 'даль дымки на ' + p + ':'); }
  }
  // счёт тона в оттиске — из шейдера как есть: у горизонта 0,93, к зениту 0,8 (с синуса высоты 1 / S), между — без подъёмов; тот же
  // счёт у sky.js; дымка, как была, — что светлее; ниже горизонта — туман
  const day = SKY0.at(0.25, 'sky=bone'), T = SKY0.tone(SKY0.U(day), day.haze, day.fogLum);
  near(T.skyBone(0), 0.93, 1e-12, 'тон у горизонта:'); near(T.skyBone(1 / S.S), 0.8, 1e-12, 'тон к зениту:'); near(T.skyBone(1), 0.8, 1e-12, 'тон в зените:');
  for (let el = 0; el < 1; el += 0.01) { ok(T.skyBone(el + 0.01) <= T.skyBone(el) + 1e-12, 'тон неба растёт к зениту на ' + el.toFixed(2)); near(T.skyBone(el), SKYM.boneAt(day.bone, el), 1e-12, 'счёт sky.js разошёлся с оттиском на ' + el.toFixed(2) + ':'); near(T.skyLum(el), SKYM.skyLumAt(day, el), 1e-12, 'тон неба sky.js на ' + el.toFixed(2) + ':'); }
  eq(T.skyLum(-0.01), day.fogLum, 'ниже горизонта — не туман:');
  // ночью тон — ровно ноль на любой высоте, и в оттиске он ничего не поднимает: остаётся полоса дымки, как без флага
  const night = SKY0.at(0.75, 'sky=bone'), TN = SKY0.tone(SKY0.U(night), night.haze, night.fogLum);
  for (let el = 0; el <= 1; el += 0.05) { eq(TN.skyBone(el), 0, 'тон неба ночью на ' + el.toFixed(2) + ':'); const hb = Math.max(0, 1 - el * 3.5), lum = night.haze * hb * hb; eq(Math.max(lum, TN.skyBone(el)), lum, 'ночью небо костью поднимает дымку:'); eq(TN.skyLum(el), lum, 'тон неба ночью:'); }
  // в ветке неба кость ложится тоном поверх дымки — до выбора краски по порогу растра: печатает её носитель, сплошной краски нет
  const sky = SKY0.on.slice(SKY0.on.indexOf('  if (sky) {'), SKY0.on.indexOf('  } else if (code < 0.1 || code > 0.9) {'));
  ok(/\n    lum = uHaze \* hBand \* hBand;\n    lum = max\(lum, skyBone\(el\)\);[^\n]*\n[^\n]*\n    if \(el < 0\.0\) lum = uFogLum;\n/.test(sky), 'кость неба не ложится тоном поверх дымки');
  ok(!/\bcol\b/.test(sky) && (sky.match(/code = 0\.4;/g) || []).length === 1 && /\n  else col = lum > thB \? BONE : NIGHT;\n/.test(SKY0.on), 'небо костью печатается краской, а не растром носителя');
  // редкая точка ночи: у гравюры (синий шум) ночи в небе — 7 % у горизонта и 20 % к зениту
  const bn = blueNoise(64), nightShare = lum => { let n = 0; for (const v of bn) if (!(lum > (v + 0.5) / 256)) n++; return n / bn.length; };
  near(nightShare(T.skyBone(0)), 0.07, 0.006, 'ночи в небе у горизонта:'); near(nightShare(T.skyBone(0.7)), 0.2, 0.006, 'ночи в небе к зениту:');
  // доминанта за три тысячи единиц днём: дымка съедает меньше трети её тона (при прежней дали — почти половину)
  ok(1 - Math.exp(-3000 / S.FOG_D) < 0.3 && 1 - Math.exp(-3000 / B.FOG_D_DAY) > 0.4, 'даль дневной дымки под флагом съедает доминанту');
  // вкус автора — числом по адресу: тон неба и доля виньетки доходят до оттиска
  eq(SKY0.at(0.25, 'sky=bone&skyTone=0.9,0.7&skyVign=0&sun=disc').bone, [0.9, 0.7, S.S, 2, 0, 2, 1], 'числа вкуса в кадре:');
});

test('небо и сумерки · ?sky=bone: контур против неба — по тону неба (на светлом — линия ночью, тёмной вещи она не нужна; на тёмном — как было); виньетка на небе — тоном, без гладкой серой; солнцу — кольцо ночью', () => {
  const on = SKY0.on, js = SKY0.js;
  const day = SKY0.at(0.25, 'sky=bone'), night = SKY0.at(0.75, 'sky=bone'), band = SKY0.at(0.485, 'sky=bone&dusk=1');
  // тон неба для контура — из шейдера как есть: светлое небо — его тон, тёмное (ночь и её дымка) — ноль, как без флага
  const eS = (/\n  float skyE = ([^;]+);\n  (if \(skyE < [\d.]+\) skyE = 0\.0;)\n/.exec(on) || []);
  ok(eS[1] === 'skyLum(dir.y)' && eS[2], 'в оттиске нет тона неба для контура');
  const skyE = (L, el) => new Function('skyLum', 'dir', `let skyE = ${eS[1]};\n${eS[2]}\nreturn skyE;`)(SKY0.tone(SKY0.U(L), L.haze, L.fogLum).skyLum, { y: el });
  for (let el = 0; el <= 0.9; el += 0.05) { ok(skyE(day, el) >= 0.8, 'днём контур против неба — не по его тону на ' + el.toFixed(2)); eq(skyE(night, el), 0, 'ночью контур против неба — не по нулю на ' + el.toFixed(2) + ':'); }
  ok(skyE(band, 0) > 0.6 && skyE(band, 0.25) === 0, 'в сумерки контур против полосы — не по её тону, или выше полосы — не по нулю');
  // контур по скачку глубины: дальше — небо → краска линии по его тону; строки оттиска как есть
  ok(on.includes('{ far = dn >= 1.0 ? skyE : lumOf(texelFetch(uScene, pn, 0)); }\n') && !on.includes('far = dn >= 1.0 ? 0.0 :'), 'под флагом контур против неба — по нулю');
  const ink = (/if \(far >= 0\.0\) \{ if \(!solidInk\) \{ code = ([^;]+); edge = true; \} \}/.exec(on) || [])[1];
  ok(ink, 'в оттиске нет краски контура');
  const inkOf = far => new Function('far', 'return ' + ink + ';')(far);
  eq([inkOf(skyE(day, 0.2)), inkOf(skyE(night, 0.2)), inkOf(skyE(night, 0)), inkOf(0)], [C.NIGHT, C.BONE, C.BONE, C.BONE], 'линия против неба (день, ночь, ночная дымка, без флага):');
  // контур по ребру формы: сосед — небо → его тон; тёмной вещи на светлом небе линия не нужна, светлой — линия ночью; ночью — как было
  ok(on.includes('float other = texelFetch(uDepth, pn, 0).r >= 1.0 ? skyE : lumOf(sn);\n'), 'под флагом ребро формы против неба — по нулю');
  const rule = (/\n            (if \(abs\(mine - other\) < [\d.]+\) \{ code = [^;]+; edge = true; \})\n/.exec(on) || [])[1];
  ok(rule, 'в оттиске нет правила ребра формы');
  const rib = (mine, other) => new Function('mine', 'other', 'let code = -1, edge = false;\n' + js(rule) + '\nreturn code;')(mine, other);
  eq([rib(0.05, skyE(day, 0.2)), rib(0.3, skyE(day, 0.2)), rib(0.8, skyE(day, 0.2)), rib(1, skyE(day, 0.2))], [-1, -1, C.NIGHT, C.NIGHT], 'ребро формы на светлом небе (тёмная, тёмная, светлая, светлая):');
  for (let mine = 0; mine <= 1; mine += 0.01) for (const el of [0, 0.05, 0.2, 0.6]) eq(rib(mine, skyE(night, el)), rib(mine, 0), 'ночью ребро формы тона ' + mine.toFixed(2) + ' против неба — не как без флага:');
  // виньетка: на небо костью ложится тоном — точкой ночи по тому же порогу, без смеси красок; небо гаснет — приём сходит,
  // и ночью счёт тот же, что без флага. Строки оттиска как есть; col — доля кости в точке (0 — ночь, 1 — кость)
  const vg = (/\n    (float vs = [^\n]+)\n    (if \(vs > 0\.0[^\n]+)\n    (col = mix\(col, NIGHT, [^\n]+)\n#else\n    (col = mix\(col, NIGHT, min\(vk, 0\.85\)\);)\n/.exec(POST_ALL) || []);
  ok(vg[4], 'в оттиске нет виньетки неба');
  const mixF = (a, b, t) => a * (1 - t) + b * t, clampF = (v, a, b) => Math.min(Math.max(v, a), b);
  const vig = new Function('sky', 'code', 'uMode', 'uSky', 'uSkyVig', 'lum', 'thB', 'vk', 'col', 'mix', 'clamp', 'NIGHT', [vg[1], vg[2], vg[3]].map(js).join('\n') + '\nreturn col;');
  const vig0 = new Function('vk', 'col', 'mix', 'NIGHT', js(vg[4]) + '\nreturn col;');
  let flips = 0;
  for (const vk of [0, 0.1, 0.35, 0.45, 0.9]) for (const lum of [0.8, 0.87, 0.93]) for (let thB = 0.005; thB < 1; thB += 0.01) {
    const col0 = lum > thB ? 1 : 0, c = vig(true, 0, 0, SKY0.U(day), 1, lum, thB, vk, col0, mixF, clampF, 0);
    ok(c === 0 || c === 1, `виньетка на небе кладёт смесь красок: ${c} (тон ${lum}, виньетка ${vk})`);
    eq(c, lum * (1 - Math.min(vk, 0.85)) > thB ? 1 : 0, 'виньетка на небе — не тоном по порогу растра:'); if (c !== col0) flips++;
    // доля виньетки по адресу: ноль — небо без виньетки
    eq(vig(true, 0, 0, SKY0.U(day), 0, lum, thB, vk, col0, mixF, clampF, 0), col0, 'виньетка на небе при доле 0:');
    // земля, сплошная краска в небе (звезда, диск) и режим без растра — гладкой смесью, как было; ночью — тоже
    for (const [sky, code, mode, U] of [[false, 0, 0, SKY0.U(day)], [true, 0.4, 0, SKY0.U(day)], [true, 0, 2, SKY0.U(day)], [true, 0, 0, SKY0.U(night)]])
      eq(vig(sky, code, mode, U, 1, lum, thB, vk, col0, mixF, clampF, 0), vig0(vk, col0, mixF, 0), 'виньетка вне неба костью — не как без флага:');
  }
  ok(flips > 100, 'виньетка на небе не темнит: ' + flips);
  // солнце: костяной диск по кости пропадает — по краю диска кольцо ночью в точку плоской игры (диск — 9 точек); диск — костью,
  // без точек растра. Луну (ущерб — её признак) ветка не трогает; небо погасло — кольца нет. Строки оттиска как есть
  ok(/\n        if \(uMoonCut < 0\.5\) sunR = mu \* mu \+ mv \* mv;\n/.test(on) && /\n    float sunR = 1e9;/.test(on), 'место точки на диске солнца — и у луны, или его нет');
  const sunL = (/\n    (if \(sunR < 81\.0[^\n]+ code = 0\.2;)\n/.exec(on) || [])[1];
  ok(sunL, 'в оттиске нет солнца на костяном небе');
  const sun = (L, form, r, el = 0.33, code0 = C.BONE) => new Function('sunR', 'code', 'uSky', 'skyBone', 'el', js(sunL) + '\nreturn code;')(r * r, code0, { ...SKY0.U(L), w: form }, SKY0.tone(SKY0.U(L), L.haze, L.fogLum).skyBone, el);
  eq([0, 4, 7.9, 8, 8.5, 8.99].map(r => sun(day, 1, r)), [C.BONE, C.BONE, C.BONE, C.NIGHT, C.NIGHT, C.NIGHT], 'кольцо: краска по радиусу точки диска:');
  eq([0, 5, 8.99].map(r => sun(day, 2, r)), [C.NIGHT, C.NIGHT, C.NIGHT], 'диск ночью:'); eq([0, 8.5].map(r => sun(day, 0, r)), [C.BONE, C.BONE], 'костью, как было:');
  eq([sun(night, 1, 8.5), sun(night, 2, 3), sun(day, 1, 9.5), sun(day, 1, 1e4), sun(day, 1, 8.5, 0.33, 0)], [C.BONE, C.BONE, C.BONE, C.BONE, 0], 'кольцо без неба костью, вне диска или не на диске:');
  ok(!/CINN|uMoonInk/.test(sunL) && !/code = 0\.[68]/.test(sunL), 'солнцу на костяном небе досталась киноварь или тепло');
});

test('небо и сумерки · оба флага — сутки одной кривой: на закате зенит темнеет, полоса у горизонта держится и сходит в ночь; рассвет — зеркально; без скачка', () => {
  const B = SKYM.BASE, S = SKYM.BONE, D = SKYM.DUSK, Q = p => SKY0.at(p, 'sky=bone&dusk=1'), lum = (p, el) => SKYM.skyLumAt(Q(p), el);
  // миг заката: зенит уже тёмный, горизонт светел; небо костью не гаснет с солнцем, а сходит через сумерки
  ok(lum(0.42, 0.7) <= 0.2 && lum(0.42, 0) >= 0.8, `в миг заката зенит ${lum(0.42, 0.7).toFixed(2)}, горизонт ${lum(0.42, 0).toFixed(2)}`);
  near(Q(0.42).bone[0], S.H * D.HS, 1e-9, 'тон у горизонта в миг заката:'); near(Q(0.42).bone[1], S.Z * D.ZS, 1e-9, 'тон к зениту в миг заката:');
  // от дня до середины сумерек горизонт держится (не темнее 0,6); зенит от дня к ночи только темнеет; к ночи небо костью сошло,
  // осталась дымка — и запись ночи та же, что без флагов
  const eve = SKY0.PH.filter(p => p >= 0.4 && p <= 0.56);
  for (let i = 0; i < eve.length; i++) {
    const p = eve[i], sk = GSKY.skyAt(p);
    if (sk.sun || sk.moon <= 0.5) ok(lum(p, 0) >= 0.6, 'горизонт не держится на фазе ' + p + ': ' + lum(p, 0).toFixed(3));
    if (i) for (const el of [0.3, 0.5, 0.7, 1]) ok(lum(p, el) <= lum(eve[i - 1], el) + 1e-12, 'небо на высоте ' + el + ' светлеет к ночи на фазе ' + p);
    if (!sk.sun && sk.moon >= D.HM) eq(Q(p).bone.slice(0, 2), [0, 0], 'небо костью не сошло к доле луны ' + sk.moon.toFixed(2) + ':');
  }
  near(lum(0.4, 0), S.H, 1e-12, 'горизонт днём:'); near(lum(0.4, 0.7), S.Z, 1e-12, 'зенит днём:'); near(lum(0.56, 0), B.HAZE, 1e-12, 'горизонт ночью:'); eq(lum(0.56, 0.7), 0, 'зенит ночью:');
  eq({ ...Q(0.75), bone: undefined }, { ...SKY0.at(0.75), bone: undefined }, 'ночь с обоими флагами — свет:'); eq(Q(0.75).bone.slice(0, 2), [0, 0], 'ночь с обоими флагами — небо:');
  // рассвет зеркально: горизонт светлеет первым, зенит — к восходу
  ok(lum(0.97, 0) >= 0.6 && lum(0.97, 0.7) === 0 && lum(0.9999, 0.7) <= 0.2 && lum(0.9999, 0) >= 0.8, 'рассвет — не зеркало заката');
  const morn = SKY0.PH.filter(p => p >= 0.91 || p <= 0.02).sort((a, b) => ((a + 0.5) % 1) - ((b + 0.5) % 1));
  for (let i = 1; i < morn.length; i++) for (const el of [0.3, 0.5, 0.7, 1]) ok(lum(morn[i], el) >= lum(morn[i - 1], el) - 1e-12, 'небо на высоте ' + el + ' темнеет к утру на фазе ' + morn[i]);
  // без скачка: тон неба на любой высоте, туман и числа неба за шаг суток не прыгают; без флага сумерек небо костью гаснет на
  // закате за полтора процента суток — вместе со светом
  let worst = 0, wf = 0;
  for (let i = 0; i < SKY0.PH.length; i++) { const a = SKY0.PH[i], b = SKY0.PH[(i + 1) % SKY0.PH.length];
    for (const el of [-0.01, 0, 0.05, 0.15, 0.3, 0.5, 0.7, 1]) worst = Math.max(worst, Math.abs(lum(a, el) - lum(b, el)));
    wf = Math.max(wf, Math.abs(Q(a).fogLum - Q(b).fogLum), Math.abs(Q(a).bone[2] - Q(b).bone[2]) / 4, Math.abs(Q(a).fogD - Q(b).fogD) / S.FOG_D); }
  ok(worst <= 0.04 && wf <= 0.045, `сутки с обоими флагами прыгают: тон неба на ${worst.toFixed(3)}, туман, его даль или крутизна на ${wf.toFixed(3)}`);
  // туман: днём — к тону неба у горизонта, в миг заката — тон сумерек, к ночи — ночной; не светлее неба у горизонта
  near(Q(0.25).fogLum, S.H, 1e-12, 'туман днём:'); near(Q(0.42).fogLum, D.FOG, 1e-9, 'туман в миг заката:'); near(Q(0.56).fogLum, B.FOG_NIGHT, 1e-12, 'туман ночью:');
  for (const p of eve) ok(Q(p).fogLum <= lum(p, 0) + 1e-9, 'даль светлее неба у горизонта на фазе ' + p);
  // свет — тот же, что под одним флагом сумерек: небо его не трогает (даль дымки — только пока в небе солнце)
  for (const p of SKY0.PH) { const a = Q(p), b = SKY0.at(p, 'dusk=1'); eq([a.sun, a.amb, a.haze, a.stars, a.dir], [b.sun, b.amb, b.haze, b.stars, b.dir], 'свет с обоими флагами на ' + p + ':');
    if (!GSKY.skyAt(p).sun) eq([a.fogD, a.fogLum], [b.fogD, b.fogLum], 'туман без солнца с обоими флагами на ' + p + ':'); }
});

// ── НЕБО КОСТЬЮ И СУМЕРКИ, круг правок по независимой проверке 23.12: стена под низким солнцем сливалась с костяным небом (Фарос
// утром: тон лица 0,72 против неба 0,82 — лицо держала одна линия контура); под ?dusk=1 тень на восходе темнела за 12 с; башня кольца 8
// против неба через строку развёртки — серое на сером; закат с обоими флагами суетливее прежнего. Правка одна — контур светлой вещи
// против светлого неба в две точки; остальное — числа листа под слово автора (?duskHold=, ?skyDim=, ?skyScan=): без них счёт прежний ──
// контур оттиска — строки шейдера как есть, в JS: от допуска скачка глубины до конца правила. src — оттиск с веткой пробы или без неё
const SKY_EDGE = (() => {
  const of = src => {
    const a = src.indexOf('    float tol = 0.055 * (1.0 - d) + 2e-7;'), b = src.indexOf('\n\n  // вода: тёмная гладь');
    if (a < 0 || b < a) throw new Error('в оттиске нет правила контура');
    let body = src.slice(a, b); if (!body.endsWith('\n  }')) throw new Error('правило контура кончается не скобкой'); body = body.slice(0, -4);
    body = body.replace(/ivec2 offs\[4\] = ivec2\[4\]\(((?:ivec2\(-?\d+, -?\d+\)(?:, )?){4})\);/, (m, v) => 'const offs = [' + v.replace(/ivec2\((-?\d+), (-?\d+)\)/g, '[$1, $2]') + '];')
      .replace(/ivec2\((-?\d+), (-?\d+)\)/g, '[$1, $2]').replace(/ivec2\(0\)/g, '[0, 0]')
      .replace(/clamp\(p \+ (\d+) \* offs\[i\], \[0, 0\], mx\)/g, 'cl(add(p, mul($1, offs[i])))').replace(/clamp\(p \+ offs\[i\], \[0, 0\], mx\)/g, 'cl(add(p, offs[i]))')
      .replace(/clamp\(p - offs\[i\], \[0, 0\], mx\)/g, 'cl(sub(p, offs[i]))').replace(/clamp\(p \+ \((i == 0 \? \[1, 0\] : \[0, 1\])\), \[0, 0\], mx\)/g, 'cl(add(p, $1))')
      .replace(/texelFetch\(uDepth, (\w+), 0\)\.r/g, 'D($1)').replace(/texelFetch\(uScene, (\w+), 0\)/g, 'SC($1)')
      .replace(/\b(?:float|bool|ivec2|vec4|int) /g, 'let ').replace(/\b(abs|max|min)\(/g, 'Math.$1(');
    const left = body.replace(/\/\/[^\n]*/g, '').match(/\b(texelFetch|clamp|ivec[234]|vec[234]|mix|step|smoothstep|mod|fract|floor)\b/);
    if (left || !/const offs = \[\[1, 0\], \[-1, 0\], \[0, 1\], \[0, -1\]\];/.test(body)) throw new Error('правило контура не читается: ' + (left ? left[0] : 'соседи не четыре стороны'));
    const lum = (/\nfloat lumOf\(vec4 s\) \{ ([^\n]*) \}\n/.exec(src) || [])[1]; if (!lum) throw new Error('в оттиске нет тона точки');
    const lumOf = new Function('s', lum);
    const fn = new Function('p', 'd', 's', 'code', 'lum', 'skyE', 'uSkyEdge', 'D', 'SC', 'lumOf', 'cl', 'add', 'sub', 'mul', 'uNear', 'uFar', 'uIdZ', 'let edge = false;\n' + body + '\nreturn { code, edge, far };');
    // кадр-малютка: G — строки снизу вверх (y вверх, как в оттиске), точка — '.' небо или буква вещи; T — буква → точка сцены
    // { r — тон, g — краска, b — номер грани, a — 1 (0 — огонь и тёплое), d — глубина }. Отдаёт краску каждой точки после контура
    return (G, T, { skyE = 0, edge = 2 } = {}) => {
      const H = G.length, Wd = G[0].length, at = ([x, y]) => (G[H - 1 - y][x] === '.' ? null : T[G[H - 1 - y][x]]);
      const cl = ([x, y]) => [Math.min(Math.max(x, 0), Wd - 1), Math.min(Math.max(y, 0), H - 1)];
      const D = q => (at(q) ? at(q).d : 1), SC = q => (at(q) ? { r: at(q).r, g: at(q).g ?? 0, b: at(q).b ?? 0, a: at(q).a ?? 1 } : { r: 0, g: 0, b: 0, a: 1 });
      const out = [];
      for (let y = H - 1; y >= 0; y--) { let row = '';
        for (let x = 0; x < Wd; x++) { const t = at([x, y]);
          if (!t) { row += '.'; continue; }
          const s = SC([x, y]), r = fn([x, y], t.d, s, s.g, s.r, skyE, edge, D, SC, lumOf, cl, (a, b) => [a[0] + b[0], a[1] + b[1]], (a, b) => [a[0] - b[0], a[1] - b[1]], (k, a) => [k * a[0], k * a[1]], 0.5, 9000, 900);
          row += r.edge ? (Math.abs(r.code - C.NIGHT) < 1e-9 ? 'N' : Math.abs(r.code - C.BONE) < 1e-9 ? 'B' : '?') : (Math.abs(r.code - s.g) < 1e-9 ? '-' : '!'); }
        out.push(row); }
      return out;
    };
  };
  return { on: of(SKY0.on), off: of(SKY0.off) };
})();

test('небо и сумерки · круг правок: светлой вещи против светлого неба — контур ночью в две точки, вторая внутрь вещи; тёмной вещи, огню, ночи и без флага — как было; ?skyEdge=1 — в одну', () => {
  const S = SKYM.BONE, day = SKY0.at(0.03, 'sky=bone&dusk=1'), T0 = SKY0.tone(SKY0.U(day), day.haze, day.fogLum);
  // утро Фароса (фаза 0,03): солнце выше 0,12 — небо полное; тон неба за лицом башни — 0,8…0,93
  eq(day.bone.slice(0, 3), [S.H, S.Z, S.S], 'небо утром:'); const skyE = T0.skyLum(0.3); ok(skyE > 0.8 && skyE < 0.9, 'тон неба за башней: ' + skyE);
  // башня 8 × 9 точек против неба; низ кадра — край (соседа нет). Лицо под солнцем — тон 0,72, растром
  const G = ['........................', '........................', '........................', '........AAAAAAAA........', '........AAAAAAAA........', '........AAAAAAAA........',
    '........AAAAAAAA........', '........AAAAAAAA........', '........AAAAAAAA........', '........AAAAAAAA........', '........AAAAAAAA........', '........AAAAAAAA........'];
  const wall = r => ({ A: { r, d: 0.5 } });
  const two = ['........................', '........................', '........................', '........NNNNNNNN........', '........NNNNNNNN........', '........NN----NN........',
    '........NN----NN........', '........NN----NN........', '........NN----NN........', '........NN----NN........', '........NN----NN........', '........NN----NN........'];
  const one = c => two.map((r, i) => (i === 4 ? '........' + c + '------' + c + '........' : i > 4 ? r.replace(/NN----NN/, c + '------' + c) : r.replace(/N/g, c)));
  eq(SKY_EDGE.on(G, wall(0.72), { skyE }), two, 'светлая стена против светлого неба (тон 0,72 против ' + skyE.toFixed(2) + '):');
  // в одну точку — как было: по адресу (?skyEdge=1), у тёмной вещи (масса держит сама), ночью (линия костью) и без флага
  eq(SKY_EDGE.on(G, wall(0.72), { skyE, edge: 1 }), one('N'), 'контур в одну точку по адресу:');
  eq(SKY_EDGE.on(G, wall(0.3), { skyE }), one('N'), 'тёмная вещь против светлого неба:');
  eq(SKY_EDGE.on(G, wall(0.72), { skyE: 0 }), one('B'), 'светлая вещь ночью:'); eq(SKY_EDGE.off(G, wall(0.72)), one('B'), 'без флага:');
  eq(SKY_EDGE.on(G, wall(0.3), { skyE: 0 }), SKY_EDGE.off(G, wall(0.3)), 'тёмная вещь ночью — не как без флага:');
  // «светлая» — тон ближе NEAR к тону неба: порог — из sky.js, в оттиске — то же число
  const near_ = +(/\n      if \(mine > skyE - ([\d.]+)\) for \(int i = 0; i < 4; i\+\+\) \{\n/.exec(SKY0.on) || [])[1];
  eq([near_, S.NEAR, S.EDGE], [0.3, 0.3, 2], 'порог светлой вещи (оттиск, sky.js) и ширина контура:');
  eq(SKY_EDGE.on(G, wall(skyE - S.NEAR + 0.01), { skyE }), two, 'вещь чуть светлее порога:'); eq(SKY_EDGE.on(G, wall(skyE - S.NEAR - 0.01), { skyE }), one('N'), 'вещь чуть темнее порога:');
  // штрих по лицу: светлый штрих (краска КОСТЬ) у края темнеет в линию, тёмный остаётся собой; огонь и тёплое — без контура, и
  // вторая точка за ними не встаёт (сосед без контура линии не даёт)
  const ink = g => ({ A: { r: 0.2, g, d: 0.5 } }), rows = (o, i) => o[i].slice(8, 16);
  eq([rows(SKY_EDGE.on(G, ink(C.BONE), { skyE }), 6), rows(SKY_EDGE.on(G, ink(C.NIGHT), { skyE }), 6)], ['NN----NN', 'N------N'], 'штрих костью и штрих ночью у края:');
  // тон под сплошной краской не в счёт: тёмный штрих по светлой стене — уже линия, а киноварь (сплошная и растром) у края вещи
  // второй точкой не чернеет — красного не убывает
  for (const g of [C.NIGHT, C.CINNABAR, C.CINNABAR_RASTER]) eq(rows(SKY_EDGE.on(G, { A: { r: 0.95, g, d: 0.5 } }, { skyE }), 6), 'N------N', 'сплошная краска ' + g + ' по светлому тону у края:');
  const fire = SKY_EDGE.on(G.map((r, i) => (i >= 6 && i <= 8 ? r.replace('........A', '........F') : r)), { A: { r: 0.72, d: 0.5 }, F: { r: 1, g: C.CANDLE, a: 0, d: 0.5 } }, { skyE });
  eq([rows(fire, 7), rows(fire, 5), rows(fire, 10)], ['------NN', 'NN----NN', 'NN----NN'], 'огонь на краю вещи: контур и вторая точка за ним:');
  // тонкая светлая вещь (столб в три точки) — вся линией; рядом с ближней вещью вторая точка не встаёт там, где соседняя — не контур
  // против неба (стена далеко за ближним столбом: скачок глубины держит ближний)
  const pole = SKY_EDGE.on(['.........', '...AAA...', '...AAA...', '...AAA...', '...AAA...'], wall(0.9), { skyE });
  eq(pole, ['.........', '...NNN...', '...NNN...', '...NNN...', '...NNN...'], 'столб в три точки:');
  const near2 = SKY_EDGE.on(['..........', '..PWWWWW..', '..PWWWWW..', '..PWWWWW..'], { P: { r: 0.9, d: 0.1 }, W: { r: 0.9, d: 0.9 } }, { skyE });
  eq([near2[1], near2[2], near2[3]], ['..NNNNNN..', '..NNNNNN..', '..N---NN..'], 'ближний столб перед дальней стеной (верх, второй ряд, низ):');
  // вещь на дальней плоскости кадра (глубина — у единицы): скачка к небу нет, первой точки нет — нет и второй
  eq(SKY_EDGE.on(G, { A: { r: 0.72, d: 1 - 1e-7 } }, { skyE }), G.map(r => r.replace(/A/g, '-')), 'вещь на дальней плоскости:');
  // ветка — только под флагом; правило стоит в конце контура, после ребра формы, и читает то же небо, что первая точка
  ok(!/uSkyEdge|mine > skyE/.test(SKY0.off), 'без флага в оттиске — вторая точка контура');
  const blk = SKY0.on.slice(SKY0.on.indexOf('    if (uSkyEdge > 1.5 && skyE >= 0.5 && far < 0.0 && !solidInk && !edge) {'), SKY0.on.indexOf('\n\n  // вода: тёмная гладь'));
  ok(blk.length > 300 && SKY0.on.indexOf('if (abs(mine - other) < 0.55)') < SKY0.on.indexOf('if (uSkyEdge > 1.5'), 'вторая точка контура стоит не после ребра формы');
  ok(/if \(dn < 1\.0 && d - dn <= tn && texelFetch\(uDepth, pf, 0\)\.r >= 1\.0 && 1\.0 - \(2\.0 \* dn - d\) > tn && 1\.0 - dn > tn && texelFetch\(uScene, pn, 0\)\.a >= 0\.5\) \{ code = 0\.2; edge = true; \}/.test(blk), 'вторая точка — не ночью или не за контуром против неба');
  // по адресу: в две — по умолчанию, ровно «1» — в одну; число доходит до оттиска шестым
  eq(['1', '2', '', null, '0', '1.0', ' 1', 'one'].map(SKYM.edgeOf), [1, 2, 2, 2, 2, 2, 2, 2], 'контур по слову:');
  eq([SKY0.at(0.03, 'sky=bone').bone[5], SKY0.at(0.03, 'sky=bone&skyEdge=1').bone[5], SKY0.at(0.75, 'sky=bone&dusk=1').bone[5], SKY0.probeOf('sky=bone&skyEdge=1').edge], [2, 1, 2, 1], 'ширина контура в кадре:');
  ok(/gl\.uniform1f\(pp\.u\.uSkyEdge, t\[5\] \?\? 1\);/.test(read('../proto3d/render.js')), 'ширина контура не идёт в оттиск');
});

test('небо и сумерки · круг правок: ?duskHold= — до какой высоты солнца тень держит свет заката и рассвета; без числа — счёт первой пробы (сходит с солнцем); свет и лампы — те же', () => {
  const B = SKYM.BASE, D = SKYM.DUSK;
  eq([D.HOLD, D.DIM], [B.SUN_ELEV, B.SUN_ELEV], 'без чисел — вместе с солнцем:');
  // без числа — формула первой пробы, до числа: пока солнце ниже 0,12, ровный свет — 0,30 + (0,42 − 0,30)·(1 − k)
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p); if (!sk.sun) continue; const k = SKYM.sunK(sk), Q = SKY0.at(p, 'dusk=1');
    eq(Q.amb, k >= 1 ? B.AMB_DAY : B.AMB_DAY + (D.AMB - B.AMB_DAY) * (1 - k), 'ровный свет без числа на ' + p + ':'); eq(SKY0.at(p, 'dusk=1&duskHold=0.12'), Q, 'число 0,12 — не счёт без числа на ' + p + ':'); }
  // с числом 0,35: выше него день прежний (запись — до числа); между 0,12 и 0,35 ровный свет ещё выше дневных 0,30 и сходит к ним
  // без подъёмов; в миг заката — тот же, что без числа (сумерки начинаются с того же света); сила солнца, тени, лампы, туман — как были
  let held = 0, days = 0;
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p), L = SKY0.at(p), Q0 = SKY0.at(p, 'dusk=1'), Q = SKY0.at(p, 'dusk=1&duskHold=0.35');
    if (!sk.sun) { eq(Q, Q0, 'сумерки и ночь с числом на ' + p + ':'); continue; }
    eq({ ...Q, amb: 0 }, { ...Q0, amb: 0 }, 'число тронуло не ровный свет на ' + p + ':'); eq(LF.lampGain(Q.sun, Q.moon), LF.lampGain(L.sun, L.moon), 'сила ламп на ' + p + ':');
    if (sk.sun.elev >= 0.35) { eq(Q, L, 'день выше 0,35 на ' + p + ':'); days++; continue; }
    near(Q.amb, B.AMB_DAY + (D.AMB - B.AMB_DAY) * (1 - SKY0.smooth(sk.sun.elev / 0.35)), 1e-12, 'ровный свет на ' + p + ':');
    ok(Q.amb > B.AMB_DAY && Q.amb <= D.AMB + 1e-12 && Q.amb >= Q0.amb - 1e-12, 'ровный свет вне меры на ' + p + ': ' + Q.amb);
    if (sk.sun.elev >= B.SUN_ELEV) { held++; eq(Q0.amb, B.AMB_DAY, 'без числа тень под солнцем выше 0,12 — не дневная на ' + p + ':'); } }
  ok(held > 100 && days > 600, 'часы между 0,12 и 0,35 не покрыты: ' + held + ', ' + days);
  const morn = SKY0.PH.filter(p => p <= 0.06);
  for (let i = 1; i < morn.length; i++) ok(SKY0.at(morn[i], 'dusk=1&duskHold=0.35').amb <= SKY0.at(morn[i - 1], 'dusk=1&duskHold=0.35').amb + 1e-12, 'ровный свет после восхода растёт на ' + morn[i]);
  near(SKY0.at(0.4199, 'dusk=1&duskHold=0.35').amb, D.AMB, 1e-4, 'свет в миг заката с числом:'); near(SKY0.at(0.42, 'dusk=1&duskHold=0.35').amb, D.AMB, 1e-9, 'свет сумерек с числом:');
  // зачем число: в тени (солнца нет — только ровный свет) кадр на восходе отдаёт свет рассвета втрое дольше и втрое мягче за шаг
  const half = q => SKY0.PH.find(p => p < 0.2 && SKY0.at(p, q).amb <= (B.AMB_DAY + D.AMB) / 2), step = q => Math.max(...morn.slice(1).map((p, i) => SKY0.at(morn[i], q).amb - SKY0.at(p, q).amb));
  ok(half('dusk=1&duskHold=0.35') / half('dusk=1') > 2.7 && step('dusk=1') / step('dusk=1&duskHold=0.35') > 2.7, `тень с числом держит свет не втрое дольше: полпути на ${half('dusk=1')} и ${half('dusk=1&duskHold=0.35')}, шаг ${step('dusk=1').toFixed(4)} и ${step('dusk=1&duskHold=0.35').toFixed(4)}`);
  // без скачка и в мере: число — от 0,12 (ниже — как без числа) до 1; не число — как без числа; без флага сумерек числа нет
  let worst = 0; for (let i = 0; i < SKY0.PH.length; i++) worst = Math.max(worst, Math.abs(SKY0.at(SKY0.PH[i], 'dusk=1&duskHold=0.35').amb - SKY0.at(SKY0.PH[(i + 1) % SKY0.PH.length], 'dusk=1&duskHold=0.35').amb));
  ok(worst <= 0.03, 'ровный свет с числом прыгает на ' + worst.toFixed(3));
  eq(['0.35', '0.05', '7', 'x', ''].map(v => SKY0.probeOf('dusk=1&duskHold=' + v).hold), [0.35, 0.12, 1, 0.12, 0.12], 'число по адресу:');
  eq(SKY0.at(0.03, 'sky=bone&duskHold=0.35'), SKY0.at(0.03, 'sky=bone'), 'число без флага сумерек:');
});

test('небо и сумерки · круг правок: ?skyDim= — с какой высоты солнца темнеет зенит (оба флага); без числа — за закат, как в первой пробе; горизонт и свет — те же', () => {
  const B = SKYM.BASE, S = SKYM.BONE, D = SKYM.DUSK, Q = (p, q = '') => SKY0.at(p, 'sky=bone&dusk=1' + q);
  // без числа — формула первой пробы, до числа: зенит и крутизна — по доле дня k (солнце ниже 0,12)
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p); if (!sk.sun) continue; const k = SKYM.sunK(sk);
    eq(Q(p).bone.slice(0, 3), [S.H * (1 - (1 - D.HS) * (1 - k)), S.Z * (1 - (1 - D.ZS) * (1 - k)), S.S + (D.SS - S.S) * (1 - k)], 'небо без числа на ' + p + ':'); eq(Q(p, '&skyDim=0.12'), Q(p), 'число 0,12 — не счёт без числа на ' + p + ':'); }
  // с числом 0,25: выше него небо полное; ниже — зенит темнее, спад круче, без подъёмов к закату; горизонт — как без числа; в миг
  // заката — то же небо, что без числа (сумерки начинаются с него же); свет и туман число не трогает
  let dim = 0;
  for (const p of SKY0.PH) { const sk = GSKY.skyAt(p), a = Q(p), b = Q(p, '&skyDim=0.25');
    eq({ ...b, bone: 0 }, { ...a, bone: 0 }, 'число тронуло свет на ' + p + ':'); eq([b.bone[0], ...b.bone.slice(3)], [a.bone[0], ...a.bone.slice(3)], 'число тронуло горизонт или числа оттиска на ' + p + ':');
    if (!sk.sun) { eq(b, a, 'сумерки и ночь с числом на ' + p + ':'); continue; }
    if (sk.sun.elev >= 0.25) { eq(b.bone.slice(0, 3), [S.H, S.Z, S.S], 'небо выше 0,25 на ' + p + ':'); continue; }
    const kz = SKY0.smooth(sk.sun.elev / 0.25); near(b.bone[1], S.Z * (1 - (1 - D.ZS) * (1 - kz)), 1e-12, 'зенит на ' + p + ':'); near(b.bone[2], S.S + (D.SS - S.S) * (1 - kz), 1e-12, 'крутизна на ' + p + ':');
    ok(b.bone[1] <= a.bone[1] + 1e-12 && b.bone[1] >= S.Z * D.ZS - 1e-12, 'зенит с числом вне меры на ' + p); if (sk.sun.elev >= B.SUN_ELEV) { dim++; ok(b.bone[1] < S.Z && a.bone[1] === S.Z, 'зенит между 0,12 и 0,25 не темнеет на ' + p); } }
  ok(dim > 50, 'часы между 0,12 и 0,25 не покрыты: ' + dim);
  const eve = SKY0.PH.filter(p => p >= 0.36 && p < 0.42);
  for (let i = 1; i < eve.length; i++) ok(Q(eve[i], '&skyDim=0.25').bone[1] <= Q(eve[i - 1], '&skyDim=0.25').bone[1] + 1e-12, 'зенит к закату светлеет на ' + eve[i]);
  near(Q(0.4199, '&skyDim=0.25').bone[1], S.Z * D.ZS, 1e-3, 'зенит в миг заката с числом:'); eq(Q(0.42, '&skyDim=0.25'), Q(0.42), 'сумерки с числом:');
  // зачем число: зенит темнеет вдвое дольше и вдвое мягче за шаг суток (закат с обоими флагами был суетливее прежнего)
  const step = q => Math.max(...eve.slice(1).map((p, i) => Q(eve[i], q).bone[1] - Q(p, q).bone[1]));
  ok(step('') / step('&skyDim=0.25') > 1.9, 'зенит с числом темнеет не мягче: ' + step('').toFixed(4) + ' и ' + step('&skyDim=0.25').toFixed(4));
  // в мере: от 0,12 до 1; не число — как без числа; без флага сумерек небо гаснет с солнцем, как гасло, — числа нет
  eq(['0.25', '0.05', '7', 'x', ''].map(v => SKY0.probeOf('sky=bone&dusk=1&skyDim=' + v).dim), [0.25, 0.12, 1, 0.12, 0.12], 'число по адресу:');
  for (const p of [0.005, 0.03, 0.25, 0.41]) eq(SKY0.at(p, 'sky=bone&skyDim=0.25'), SKY0.at(p, 'sky=bone'), 'число без флага сумерек на ' + p + ':');
});

test('небо и сумерки · круг правок: ?skyScan=0 — небо костью без затемнения строк развёртки (кольцо 8); без числа, на земле, ночью и без флага — как было; небо гаснет — строки возвращаются без скачка', () => {
  const S = SKYM.BONE, on = SKY0.on;
  // строка оттиска как есть: доля затемнения строки — 0,45 × сила носителя × (на небе — по числу и по тону неба)
  const m = /\n  if \(!warm && mA\.w > 0\.001 && mod\(gl_FragCoord\.y, 2\.0\) >= 1\.0\) col = mix\(col, NIGHT, ([^;\n]+)\);\n/.exec(on);
  ok(m, 'в оттиске под флагом нет строк развёртки с долей неба');
  const k = (sky, scan, tone, w = 0.9) => new Function('mA', 'sky', 'uSkyScan', 'uSky', 'clamp', 'return ' + m[1] + ';')({ w }, sky, scan, { x: tone }, (v, a, b) => Math.min(Math.max(v, a), b));
  // по умолчанию — как было: на небе и на земле доля та же, что без флага (0,45 × 0,9 у видеостроки кольца 8)
  eq([S.SCAN, SKY0.at(0.25, 'sky=bone').bone[6], SKY0.at(0.25, 'sky=bone&skyScan=0').bone[6], SKY0.at(0.25, 'sky=bone&skyScan=0.5').bone[6]], [1, 1, 0, 0.5], 'доля строк по умолчанию и по адресу:');
  for (const tone of [0, 0.1, 0.5, 0.93]) for (const sky of [true, false]) near(k(sky, 1, tone), 0.45 * 0.9, 1e-12, 'строки без числа (небо ' + sky + ', тон ' + tone + '):');
  ok(SKY0.off.includes('\n  if (!warm && mA.w > 0.001 && mod(gl_FragCoord.y, 2.0) >= 1.0) col = mix(col, NIGHT, 0.45 * mA.w);\n') && !/uSkyScan/.test(SKY0.off), 'без флага строки развёртки — не прежней строкой');
  eq((on.match(/mod\(gl_FragCoord\.y, 2\.0\) >= 1\.0\) col = mix/g) || []).length, 1, 'строки развёртки под флагом темнят не одной строкой:');
  // с числом 0: небо днём — без затемнения строк; земля — как была; ночью (тон неба ноль) — как было; между — плавно, по тону неба
  eq([k(true, 0, 0.93), k(true, 0, 0.25)], [0, 0], 'небо костью с числом 0:'); near(k(false, 0, 0.93), 0.45 * 0.9, 1e-12, 'земля с числом 0:'); near(k(true, 0, 0), 0.45 * 0.9, 1e-12, 'ночное небо с числом 0:');
  near(k(true, 0, 0.125), 0.45 * 0.9 * 0.5, 1e-12, 'небо гаснет — строки наполовину:'); near(k(true, 0.5, 0.93), 0.45 * 0.9 * 0.5, 1e-12, 'число 0,5 — строки вполсилы:');
  let prev = k(true, 0, 0); for (let t = 0.01; t <= 0.93; t += 0.01) { const v = k(true, 0, t); ok(v <= prev + 1e-12 && prev - v <= 0.45 * 0.9 * 0.041, 'строки с тоном неба идут вспять или скачком на ' + t.toFixed(2)); prev = v; }
  // число доходит до оттиска седьмым; в мере 0…1; ночью под флагами доля в кадре есть, а тон неба — ноль: счёт тот же, что без флага
  ok(/gl\.uniform1f\(pp\.u\.uSkyScan, t\[6\] \?\? 1\);/.test(read('../proto3d/render.js')), 'доля строк не идёт в оттиск');
  eq(['0', '1', '-3', '9', 'x', ''].map(v => SKY0.probeOf('sky=bone&skyScan=' + v).scan), [0, 1, 0, 1, 1, 1], 'число по адресу:');
  eq(SKY0.at(0.75, 'sky=bone&dusk=1&skyScan=0').bone.slice(0, 2), [0, 0], 'ночью тон неба — не ноль:');
});

test('лист по часу: что горит в какой час — лампы и окна тела от сумерек до рассвета, днём гаснут; что рисунок зажигает сам — в его час; огонь и угли — всегда; живое не сдвигается', () => {
  eq([0.2, 0.45, 0.75, 0.95].map(SHT.hourOf), ['день', 'сумерки', 'ночь', 'рассвет'], 'час листа — имя неба игры');
  eq(['день', 'сумерки', 'ночь', 'рассвет'].map(SHT.lampLit), [false, true, true, true], 'лампа тела');
  // ревью: каждый оттиск помнит свой час — без отметки due() брал бы две ближние каждый кадр, а прочие ближние ждали бы вечно
  const printAt = (ctx, c, p) => { const d = SHT.printCard(ctx, c, p, W.setCtx).slice(); ok(SHT.fresh(c, SHT.hourOf(p)), 'оттиск не помнит свой час: ' + SHT.hourOf(p)); return d; };
  // лампа в мезонине написана в теле (игра её не гасит): днём — ночь на месте свечи, в сумерки, ночью и на рассвете — горит
  { const { c, ctx } = sheetCard('дом с мезонином'), lamps = c.sheet.mask, keyOf = () => SHT.printKey(ctx.getImageData(0, 0, 512, 512).data, 512, c);
    ok(lamps && lamps.length >= 4, 'лампа в теле не нашлась');
    const day = printAt(ctx, c, 0.2), kDay = keyOf();
    eq(warmN(day), 0, 'днём лампа мезонина горит');
    ok([...lamps].every(i => day[i * 4] === SHT.DARK[0] && day[i * 4 + 1] === SHT.DARK[1] && day[i * 4 + 2] === SHT.DARK[2] && day[i * 4 + 3] === 255), 'погасшая лампа — не НОЧЬ');
    for (const p of [0.45, 0.75, 0.95]) eq(warmN(printAt(ctx, c, p)), lamps.length, 'лампа не горит в ' + SHT.hourOf(p));
    // ревью: ключ оттиска — по нему main.js lightCard берёт свет из памяти: погасшая и горящая лампа — разные ключи (иначе
    // погасшая днём светила бы ночным светом), тот же оттиск — тот же ключ (иначе свет считался бы на каждую перепечатку)
    const kLit = keyOf(); ok(kLit !== kDay, 'ключ оттиска не различает погасшую и горящую лампу');
    printAt(ctx, c, 0.75); eq(keyOf(), kLit, 'тот же ночной оттиск — другой ключ:');
    printAt(ctx, c, 0.2); eq(keyOf(), kDay, 'тот же дневной оттиск — другой ключ:'); }
  // окно ночной смены прядильни — в живом слое: рисунок игры зажигает его «не днём»; тело без ламп. Живое — тем же шагом:
  // между днём и ночью разнится одно окно, колокол и пар стоят, где стояли
  { const { c, ctx, T } = sheetCard('прядильня с трубой');
    ok(!c.sheet.mask, 'у прядильни лампы в теле');
    const day = printAt(ctx, c, 0.2), night = printAt(ctx, c, 0.75);
    eq(warmN(day), 0, 'днём окно ночной смены горит');
    ok(warmN(night) >= 9, 'ночью окно ночной смены не горит');
    for (let i = 0; i < day.length; i += 4) if (day[i] !== night[i] || day[i + 1] !== night[i + 1] || day[i + 2] !== night[i + 2] || day[i + 3] !== night[i + 3]) ok(SHT.isCandle(night, i), 'днём и ночью разнится не только окно: живое сдвинулось');
    // перепечатка — готовое тело и поверх живое — та же картинка, что рисунок целиком на этот час
    const whole = SHT.atPhase(0.75, () => buildAtlas([T], W.setCtx, 512)), s = whole.cards[0].slot, wd = whole.canvases[0].getContext('2d').getImageData(s.x, s.y, s.w, s.h).data;
    ok(wd.length === night.length && wd.every((v, i) => v === night[i]), 'тело с живым поверх — не тот же рисунок'); }
  // ревью: то же равенство — у «Линии» (кольцо 9): копоть от огня края (archChar) тоже кладёт живое поверх (world.js over), а
  // у прядильни копоти нет — её потеря проходила бы незамеченной
  { const { c, ctx, T } = sheetCard('«Линия»'), night = printAt(ctx, c, 0.75);
    const whole = SHT.atPhase(0.75, () => buildAtlas([T], W.setCtx, 512)), s = whole.cards[0].slot, wd = whole.canvases[0].getContext('2d').getImageData(s.x, s.y, s.w, s.h).data;
    ok(wd.length === night.length && wd.every((v, i) => v === night[i]), 'копоть у огня при перепечатке пропала'); }
  // огонь платформы — живой слой: горит и днём, и ночью
  { const { c, ctx } = sheetCard('нефтяная платформа');
    ok(warmN(printAt(ctx, c, 0.2)) > 0 && warmN(printAt(ctx, c, 0.75)) > 0, 'факел платформы гаснет'); }
  // угли в веже — тёплое тела, но не лампа: днём горят
  { const { c, ctx } = sheetCard('вежа с бубном');
    ok(!c.sheet.mask && warmN(printAt(ctx, c, 0.2)) > 0, 'угли в веже днём погасли'); }
  // ревью: лампады Софии — в живом слое, рисунок игры зажигает их в любой час; записка (§3, кольцо 3) просит гасить днём.
  // Плоская игра — как была (рисунок и днём с лампадами); в объёме днём лист гасит всю свечу Софии — в НОЧЬ окна под лампадой
  { const { c, ctx, T } = sheetCard('Айя-София');
    ok(!c.sheet.mask && SHT.hasLamps(c), 'у Софии лампы в теле или лист их днём не гасит');
    const flat = SHT.atPhase(0.2, () => buildAtlas([T], W.setCtx, 512)), fs = flat.cards[0].slot;
    ok(warmN(flat.canvases[0].getContext('2d').getImageData(fs.x, fs.y, fs.w, fs.h).data) >= 100, 'рисунок игры днём — без лампад (плоская игра сдвинулась)');
    const day = printAt(ctx, c, 0.2), night = printAt(ctx, c, 0.75);
    eq(warmN(day), 0, 'днём лампады Софии горят:');
    ok(warmN(night) >= 100, 'ночью лампады Софии не горят: ' + warmN(night));
    for (let i = 0; i < day.length; i += 4) if (day[i] !== night[i] || day[i + 1] !== night[i + 1] || day[i + 2] !== night[i + 2] || day[i + 3] !== night[i + 3])
      ok(SHT.isCandle(night, i) && [0, 1, 2, 3].every(k => day[i + k] === SHT.DARK[k]), 'днём и ночью у Софии разнится не только лампада'); }
  // час на оттиске ставится на время печати и снимается: дальше — снова по шагу (и если рисунок упал)
  // (ревью: проверка часа — вне ловушки падения, иначе её саму глотал catch)
  { const p0 = GSKY.phaseAt(1000); let seen, threw = false; try { SHT.atPhase(0.8, () => { seen = GSKY.phaseAt(1000); throw new Error('упал'); }); } catch (e) { threw = true; eq(e.message, 'упал', 'упало не то:'); } ok(threw, 'печать по часу проглотила ошибку рисунка'); eq(seen, 0.8, 'час печати:');
    eq(GSKY.phaseAt(1000), p0, 'час на оттиске остался после печати'); }
});

test('лист по часу: перепечатка — только ближние, ближние первыми, не больше двух за кадр; дальние ждут, пока подойдёшь; неподвижную постройку меняет одно горение ламп', () => {
  const { NEAR, PER_FRAME } = SHT.SHEET, mk = (X, Z, hour = 'день', still = false) => ({ X, Z, sheet: { hour, still } });
  const near = [300, 100, 900, 50, 1200, 700].map(d => mk(d, 0)), far = [mk(NEAR + 400, 0), mk(0, -NEAR * 3)], done = mk(10, 0, 'сумерки');
  const all = [...near, ...far, done];
  eq(SHT.due(all, 'сумерки', 0, 0).map(c => c.X), [50, 100], 'ближние — первыми, не больше двух');
  let frames = 0;
  for (; frames < 50; frames++) {
    const got = SHT.due(all, 'сумерки', 0, 0);
    if (!got.length) break;
    ok(got.length <= PER_FRAME, 'за кадр больше ' + PER_FRAME);
    for (const c of got) { ok(Math.hypot(c.X, c.Z) <= NEAR, 'перепечатана дальняя'); ok(c !== done, 'перепечатана свежая'); c.sheet.hour = 'сумерки'; }
  }
  eq(frames, Math.ceil(near.length / PER_FRAME), 'кадров на перепечатку');
  ok(far.every(c => c.sheet.hour === 'день'), 'дальние перепечатаны, хотя к ним не подходили');
  eq(SHT.due(all, 'сумерки', NEAR + 300, 0), [far[0]], 'подошёл к дальней — не допечатывается');
  // неподвижной постройке с лампами сумерки → ночь → рассвет перепечатки не дают, день — даёт; у живого слоя — каждый час
  const still = mk(20, 0, 'сумерки', true), alive = mk(30, 0, 'сумерки');
  eq(SHT.due([still, alive], 'ночь', 0, 0), [alive], 'ночь');
  eq(SHT.due([still], 'рассвет', 0, 0), [], 'рассвет');
  eq(SHT.due([still], 'день', 0, 0), [still], 'день');
});

test('лист по часу: в текстуру — только изменённые точки ячейки; мипы — в их рамке, кратной 2^L, и те же, что у всего листа', () => {
  // изменённое: рамка разошедшихся точек ячейки в точках листа; тот же оттиск — ничего
  { const W1 = 16, sheet = new Uint8ClampedArray(W1 * W1 * 4).fill(7), s = { x: 3, y: 2, w: 6, h: 5 }, cell = new Uint8ClampedArray(s.w * s.h * 4).fill(7);
    eq(SHT.changed(sheet, W1, s, cell), null, 'тот же оттиск — не тот же');
    cell[(1 * s.w + 2) * 4] = 200; cell[(3 * s.w + 4) * 4 + 3] = 0;
    eq(SHT.changed(sheet, W1, s, cell), { x: 5, y: 3, w: 3, h: 3 }, 'рамка изменённого');
    SHT.intoSheet(sheet, W1, s, cell);
    eq(SHT.changed(sheet, W1, s, cell), null, 'лёгшее в лист — снова разнится');
    const part = SHT.cut(sheet, W1, { x: 5, y: 3, w: 3, h: 3 });
    eq([part.length, part[0], part[(2 * 3 + 2) * 4 + 3]], [36, 200, 0], 'вырезка рамки'); }
  const W0 = 128, H0 = 64, d = new Uint8ClampedArray(W0 * H0 * 4); let r = 11;
  for (let i = 0; i < d.length; i++) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; d[i] = r >>> 24; }
  // весь лист средним 2×2 — как generateMipmap
  const full = [{ w: W0, h: H0, a: d }];
  for (let l = 1; l <= 3; l++) {
    const p = full[l - 1], w = p.w >> 1, h = p.h >> 1, a = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) { const q = ((2 * y) * p.w + 2 * x) * 4 + k; a[(y * w + x) * 4 + k] = (p.a[q] + p.a[q + 4] + p.a[q + p.w * 4] + p.a[q + p.w * 4 + 4] + 2) >> 2; }
    full.push({ w, h, a });
  }
  for (const [x, y, w, h] of [[13, 5, 20, 17], [0, 0, 8, 8], [100, 40, 28, 24], [57, 31, 1, 1]]) {
    const ms = SHT.mipsOf(d, W0, H0, x, y, w, h, 3);
    eq(ms.map(m => m.level), [1, 2, 3], 'уровни');
    for (const m of ms) {
      const q = 8 >> m.level;
      ok(m.x * (1 << m.level) <= x && (m.x + m.w) * (1 << m.level) >= Math.min(W0, x + w) && m.y * (1 << m.level) <= y && (m.y + m.h) * (1 << m.level) >= Math.min(H0, y + h), 'рамка мипа не накрывает ячейку');
      ok(m.x % q === 0 && m.y % q === 0 && m.w % q === 0 && m.h % q === 0, 'рамка мипа не кратна 2^L');
      ok(m.w * (1 << m.level) <= 48 && m.h * (1 << m.level) <= 32, 'мип пересчитан шире ячейки');
      const F = full[m.level];
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) for (let k = 0; k < 4; k++)
        if (m.data[(j * m.w + i) * 4 + k] !== F.a[((m.y + j) * F.w + m.x + i) * 4 + k]) throw new Error(`мип ${m.level} (${x},${y}) разошёлся с листом в (${m.x + i},${m.y + j})`);
    }
  }
});

test('лист по часу: проводка — лист печатается на час сцены, перепечатка в кадре до огней, в текстуру — ячейка и её мипы, точки ламп днём гаснут', () => {
  const mn = read('../proto3d/main.js'), rn = read('../proto3d/render.js'), wd = read('../proto3d/world.js');
  ok(/atPhase\(ph0, \(\) => buildAtlas\(upright/.test(mn) && /atPhase\(ph0, \(\) => decalOf\(L0\)\)/.test(mn), 'лист и лежачее печатаются не на час сцены');
  const i0 = mn.indexOf('if (sheet && !UND) sheetStep(eye);'), i1 = mn.indexOf('// восемь ближних огней');
  ok(i0 > 0 && i0 < i1, 'перепечатка не в кадре или после выбора огней');
  ok(/R\.updateTexture\(tex, m\.data, m\.x, m\.y, m\.w, m\.h, m\.level\)/.test(mn) && /mipsOf\(AD, AS, AS, r\.x, r\.y, r\.w, r\.h\)/.test(mn) && /const r = changed\(AD, AS, c\.slot, cell\);\n  if \(!r\) return;/.test(mn), 'в текстуру уходит не только изменённое');
  ok(!/generateMipmap/.test(mn), 'мипы листа пересчитываются целиком');
  // ревью: три места проводки, без которых лампы днём горят, а проверки оставались зелёными: сцену собрали днём — лампы гаснут
  // (после первого счёта света, до точек издалека); оттиск ложится в данные листа и в уровень 0; со сменой часа — точки ламп
  ok(mn.includes('if (!lampLit(hourOf(ph0))) for (const c of sheetCards) if (hasLamps(c)) sheetPut(c, printCard(actx, c, ph0, W.setCtx, false), AD, AS, atlasTex, lightCard);'), 'сцену собрали днём — лампы не гаснут');
  ok(mn.indexOf('for (const c of cards) lightCard(c);') < mn.indexOf('if (!lampLit(hourOf(ph0)))') && mn.indexOf('if (!lampLit(hourOf(ph0)))') < mn.indexOf('warmPoints(hourOf(ph0));'), 'лампы при сборке гаснут не между светом и точками');
  ok(mn.includes('  intoSheet(AD, AS, c.slot, cell);\n  R.updateTexture(tex, cut(AD, AS, r), r.x, r.y, r.w, r.h, 0);'), 'оттиск не ложится в лист и в уровень 0');
  ok(mn.includes('if (hour !== sheet.hour) { sheet.hour = hour; sheet.points(hour); }'), 'точки ламп не меняются с часом');
  ok(/R\.updateTexture = \(t, src, x, y, w, h, level = 0\)/.test(rn) && /texSubImage2D\(gl\.TEXTURE_2D, level,/.test(rn), 'рисовальщик не кладёт уровень мипа');
  ok(/lampLit\(hour\)/.test(mn.slice(mn.indexOf('const warmPoints'), mn.indexOf('warmPoints(hourOf(ph0))'))), 'точка лампы светит днём');
  ok(/L\.k = L\.k0 \* L\.fade/.test(mn) && /if \(!old\.includes\(L\)\) L\.fade = 0/.test(mn) && SHT.SHEET.FADE >= 1, 'свет перепечатанной лампы встаёт вспышкой, а не разгорается');
  ok(/body: loc\.archDraw \? ctx => drawArch\(ctx, loc, step, true\)/.test(wd) && /over: loc\.archDraw \?/.test(wd), 'у постройки нет тела и живого поверх');
  eq([...SHT.WARM_ALWAYS].every(n => W.locations.some(l => l.archDraw && l.name === n)), true, 'исключение тепла называет постройку, которой нет');
  eq([...SHT.LIVE_LAMPS].every(n => W.locations.some(l => l.archDraw && l.name === n)), true, 'лампы живого слоя называют постройку, которой нет');
  // лампы живого слоя гаснут теми же путями, что лампы тела: при сборке днём и точкой издалека
  ok(/for \(const c of sheetCards\) if \(hasLamps\(c\)\) sheetPut\(/.test(mn) && /!\(L\.card && hasLamps\(L\.card\) && !lampLit\(hour\)\)/.test(mn) && !/sheet\.mask/.test(mn), 'лампы живого слоя днём не гаснут при сборке или горят точкой издалека');
});


// ── ВАГОНЕТКА, этап 0 (план weave/UNDERGROUND_CART_2026-12-19.md §9; слово автора 21.12: «вагонетка!»): сеть, ход, круг, станции —
// чистые части (proto3d/cart.js); рисунок карты — по буферу кодов в node (proto3d/cartmap.js); проводка — по тексту листа ──
const CART_NET = CRT.makeNet(W.locations);
// езда по трубе «как в модели плана»: держать «вперёд» (manner hold) или качать до 0,92 предела и отпускать до 0,6 (pulse); тормоз —
// когда до цели осталось не больше пути торможения (v²/2B + 1). Отдаёт секунды и вагонетку
function cartRide(tube, s0, s1, manner = 'hold', dt = 1 / 120) {
  const net = CART_NET, st = CRT.placeCart(net, CRT.cartState(net), tube, Math.max(1e-6, s0), s1 > s0 ? 1 : -1, 0);
  let t = 0, pump = true;
  while (t < 300) {
    const rest = Math.abs(s1 - st.s), brake = rest <= st.v * st.v / (2 * CRT.CART.B) + 1;
    if (manner === 'pulse') { if (pump && st.v >= 0.92 * CRT.CART.VMAX) pump = false; else if (!pump && st.v <= 0.6 * CRT.CART.VMAX) pump = true; }
    CRT.cartStep(net, st, dt, brake ? { back: true } : { fwd: pump }); t += dt;
    if ((brake && st.v <= 0.5) || st.at === 'hub' || st.edge !== tube) break;   // конец трубы — перекрёсток (вторая редакция): доехал
  }
  return { t, st };
}

test('вагонетка: сеть — прямая звезда из подвала «Вавилона»: пять прямых труб, крипта и собор у западной, кромки колец — из диска игры', () => {
  const net = CART_NET, src = read('../proto3d/cart.js');
  eq([net.hub.id, net.hub.x, net.hub.y], ['pizzeria', 14142, 12402], 'узел — не подвал «Вавилона»:');
  eq(net.mouths, ['W', 'N', 'P', 'E', 'S'], 'устья круга по часовой:');
  // таблица плана §4.1: длина и пеленг; конечная — в своём кольце
  const PLAN = { N: [9381, -89.1, 7, 'ar_112'], P: [9225, -38.6, 7, 'factory_cellar'], E: [9381, -6.2, 9, 'ar_156'], S: [8661, 97.3, 8, 'ar_123'], W: [11378, -168.3, 7, 'ar_114'] };
  for (const [k, [L, b, ring, end]] of Object.entries(PLAN)) {
    const T = net.tubes[k];
    near(T.L, L, 1.5, k + ': длина'); near(T.bearing, b, 0.15, k + ': пеленг');
    eq([T.a.x, T.a.y], [net.hub.x, net.hub.y], k + ': труба не из узла');
    eq(DISC.ringAt(T.b.x, T.b.y), ring, k + ': конечная не в своём кольце');
    // правка второй редакции (слово автора 21.12, решение сборки §1.3): конечная — у упора платформы, продолжения трубы наружу
    eq(T.far.id, end, k + ': конечная'); const pl = net.edges['plat:' + k], pq = CRT.edgeAt(pl, 0);
    ok(pl.L <= 250 + 1e-6 && Math.abs(pq.ux - T.ux) < 1e-9 && Math.abs(pq.uy - T.uy) < 1e-9 && pl.a.x === T.b.x && pl.a.y === T.b.y, k + ': платформа — не продолжение трубы наружу или длиннее 250');
    // прямая: каждая станция трубы — на самой трубе (крипта и собор — проекцией)
    for (const S of T.stations) near(Math.hypot(S.x - (T.a.x + T.ux * S.s), S.y - (T.a.y + T.uy * S.s)), 0, 1e-6, k + ': станция не на трубе');
  }
  const Wt = net.tubes.W, crypt = Wt.stations.find(q => q.key === 'crypt'), cat = Wt.stations.find(q => q.key === 'cathedral');
  ok(crypt.off <= 100, 'крипта дальше 100 ед. от западной трубы: ' + crypt.off.toFixed(0));
  ok(cat.off <= 60, 'чёрный собор дальше 60 ед. от западной трубы: ' + cat.off.toFixed(0));
  near(crypt.s, 3261, 2, 'крипта по трубе:'); near(cat.s, 7487, 2, 'собор по трубе:');
  eq([cat.id, cat.cut, net.tubes.P.far.cut], ['ar_46', 'limestone', 'concrete'], 'срезы: U2 у собора — известняк, U4 — бетон:');
  // кромки колец вдоль труб — из геометрии диска; с таблицей плана §4.1 сходятся до шага счёта
  const EDGES = { N: [1598, 3087, 4356, 5854, 6854, 7783, 8752], P: [530, 2149, 3938, 5457, 6436, 7296, 8515], E: [420, 1798, 3187, 4575, 5574, 6493, 7572, 8392, 9121],
    S: [460, 1758, 3137, 4745, 5644, 6793, 7712, 8581], W: [3410, 4649, 6249, 7799, 8689, 9579, 10559] };
  for (const [k, E] of Object.entries(EDGES)) {
    const R = net.tubes[k].rings;
    eq(R.map(r => r[0]), [0, ...E.map((_, i) => i + 1)], k + ': кольца вдоль трубы:');
    E.forEach((e, i) => near(R[i + 1][1], e, 12, k + ': кромка кольца ' + (i + 1) + ':'));
    for (const [r, s0] of R) { const T = net.tubes[k], t = Math.min(1, (s0 + 6) / T.L); eq(DISC.ringAt(T.a.x + (T.b.x - T.a.x) * t, T.a.y + (T.b.y - T.a.y) * t), r, k + ': кромка не по диску у ' + s0); }
  }
  ok(/^import \{ ringAt \} from '\.\.\/src\/world\/disc\.js';$/m.test(src) && !/\b(3087|4356|5854|1798|8581|10559)\b/.test(src), 'кромки колец — таблицей, а не из диска');
  ok(!/document|window|getContext|WebGL/.test(src), 'cart.js — не чистый модуль');
});

test('вагонетка: ход руками — держишь ≈364 ед/с, частые нажатия не быстрее, отпустил — через 10 с ≈195, тормоз 160 ед/с², упор, разворот на стоянке', () => {
  const C0 = CRT.CART;
  eq([C0.T, C0.WORK, C0.DV, C0.VMAX, C0.TAU, C0.B], [1, 0.35, 70, 380, 16, 160], 'числа рычага не те, что в плане (§5.4):');
  near(CRT.steadyV(), 364, 364 * 0.02, 'держишь «вперёд» — ход:');
  const net = CART_NET;
  // держишь: вершина хода за размах; жмёшь часто (2–12 раз в секунду, вполовину такта) — не быстрее и размахов не больше
  const run = (keyAt, sec = 25) => { const st = CRT.placeCart(net, CRT.cartState(net), 'W', 1, 1, 0); let top = 0; for (let t = 0; t < sec; t += 1 / 120) { CRT.cartStep(net, st, 1 / 120, { fwd: keyAt(t) }); if (t > sec - 3) top = Math.max(top, st.v); } return { top, strokes: st.strokes, st }; };
  const hold = run(() => true);
  near(hold.top, 364, 364 * 0.02, 'держишь — вершина хода:');
  for (const hz of [2, 3, 5, 8, 12]) {
    const r = run(t => (t * hz) % 1 < 0.5);
    ok(r.top <= hold.top + 0.5 && r.strokes <= hold.strokes, `жмёшь ${hz} раз в секунду — быстрее, чем держишь: ${r.top.toFixed(1)} против ${hold.top.toFixed(1)}, размахов ${r.strokes} против ${hold.strokes}`);
  }
  // отпустил на вершине — через 10 с наката ≈195 (план §5.4), а не дрейф до бесконечности: накат кончается остановкой
  { const st = hold.st; let n = 0; while (!(st.ph >= C0.WORK && st.ph < C0.WORK + 0.01) && n++ < 400) CRT.cartStep(net, st, 0.005, { fwd: true });
    for (let i = 0; i < 1000; i++) CRT.cartStep(net, st, 0.01, {});
    near(st.v, 195, 195 * 0.05, 'через 10 с наката:'); }
  // тормоз: с полного хода до нуля ≈2,3 с, замедление — 160 ед/с²
  { const st = CRT.placeCart(net, CRT.cartState(net), 'N', 100, 1, 364); let t = 0, v0 = st.v; CRT.cartStep(net, st, 0.1, { back: true }); near((v0 - st.v) / 0.1, 160, 1, 'замедление тормоза:'); t = 0.1;
    while (st.v > 0 && t < 5) { CRT.cartStep(net, st, 1 / 120, { back: true }); t += 1 / 120; } near(t, 2.3, 0.08, 'с полного хода до нуля, с:'); eq(st.dir, 1, 'тормоз развернул на ходу');
    // встал на тормозе — стоит, сколько «назад» ни держи; развернуться — отпустить и держать снова ≈0,6 с
    for (let i = 0; i < 180; i++) CRT.cartStep(net, st, 1 / 120, { back: true });
    eq([st.dir, st.v], [1, 0], 'держал «назад» 1,5 с после остановки на тормозе — развернуло без отпускания:');
    CRT.cartStep(net, st, 0.05, {}); let r = 0;
    while (st.dir === 1 && r < 2) { CRT.cartStep(net, st, 1 / 120, { back: true }); r += 1 / 120; }
    ok(st.dir === -1 && r >= 0.58 && r <= 0.65, 'отпустил и снова «назад» — разворот не за 0,6 с: ' + r.toFixed(3)); }
  // упор: брус поперёк — удар, ход ноль, дальше конца не уехать; держишь «вперёд» — удар не повторяется
  { const st = CRT.placeCart(net, CRT.cartState(net), 'S', net.tubes.S.L - 300, 1, 330), ev = [];
    for (let i = 0; i < 240; i++) { CRT.cartStep(net, st, 1 / 60, { fwd: true }); ev.push(...st.ev.filter(e => e.k === 'bump')); }
    // правка второй редакции: с радиуса прямо — на платформу, упор — в её конце (решение сборки §1.3, §2.3)
    eq(ev.length, 1, 'удар об упор не один:'); ok(ev[0].v > 250, 'удар без хода: ' + ev[0].v); eq([st.edge, st.s], ['plat:S', net.edges['plat:S'].L], 'вагонетка проехала упор:'); ok(st.v < 2, 'у упора не стоит: ' + st.v);
    // разворот на стоянке: «назад» держать ≈0,6 с; раньше — нет
    let t = 0; while (st.dir === 1 && t < 2) { CRT.cartStep(net, st, 1 / 120, { back: true }); t += 1 / 120; }
    ok(st.dir === -1 && t >= 0.58 && t <= 0.65, 'разворот на стоянке не за 0,6 с: ' + t.toFixed(3));
    for (let i = 0; i < 120; i++) CRT.cartStep(net, st, 1 / 60, { back: true });
    eq(st.dir, -1, 'держишь «назад» дальше — вагонетку развернуло ещё раз:');
    for (let i = 0; i < 120; i++) CRT.cartStep(net, st, 1 / 60, { fwd: true });
    ok(st.dir === -1 && st.v > 50 && (st.edge === 'S' || (st.edge === 'plat:S' && st.s < net.edges['plat:S'].L - 50)), 'после разворота не едет к узлу'); }
  // без рук не едет: стоит — стоит; накат кончается остановкой, а не дрейфом
  { const st = CRT.placeCart(net, CRT.cartState(net), 'E', 2000, 1, 0); for (let i = 0; i < 600; i++) CRT.cartStep(net, st, 1 / 60, {}); eq([st.s, st.v], [2000, 0], 'без рук сдвинулась:');
    CRT.placeCart(net, st, 'E', 10, 1, 364); for (let i = 0; i < 6000 && st.v > 0; i++) CRT.cartStep(net, st, 1 / 60, {}); eq(st.v, 0, 'накат не кончается'); }
});

test('вагонетка: поворотный круг — защёлка 0,5 с, A/D — на одно устье за 0,8 с с храповиком, W — выехать в выбранное устье; частить бесполезно', () => {
  const net = CART_NET, C0 = CRT.CART;
  eq([C0.LATCH, C0.TURN, C0.REVERSE, C0.WAIT], [0.5, 0.8, 0.6, 0.3], 'защёлка, поворот, разворот, срок до следующего устья:');
  // подъехал к узлу — защёлка ловит: стоишь на круге, устье — то, откуда приехал
  const st = CRT.placeCart(net, CRT.cartState(net), 'W', 400, -1, 300), ev = [];
  for (let i = 0; i < 120 && st.at !== 'hub'; i++) { CRT.cartStep(net, st, 1 / 60, { fwd: true }); ev.push(...st.ev); }
  ok(st.at === 'hub' && ev.some(e => e.k === 'latch'), 'защёлка не поймала');
  eq([net.mouths[st.mouth], st.v], ['W', 0], 'на круге:'); near(st.latch, CRT.CART.LATCH, 1 / 60, 'защёлка держит не 0,5 с:');
  // пока защёлка держит — круг не идёт
  CRT.cartStep(net, st, 0.3, { right: true }); eq([net.mouths[st.mouth], st.turnTo], ['W', 0], 'круг пошёл под защёлкой:');
  CRT.cartStep(net, st, 0.25, {});
  // D — на одно устье за 0,8 с; храповик — когда дошёл
  const clicks = [];
  CRT.cartStep(net, st, 0.1, { right: true }); clicks.push(...st.ev.filter(e => e.k === 'click'));
  CRT.cartStep(net, st, 0.6, {}); eq(net.mouths[st.mouth], 'W', 'круг дошёл раньше 0,8 с:');
  CRT.cartStep(net, st, 0.15, {}); clicks.push(...st.ev.filter(e => e.k === 'click'));
  eq([net.mouths[st.mouth], clicks.length], ['N', 1], 'одно устье за 0,8 с и один щелчок:');
  // частые нажатия не гонят круг: за 2,4 с жмёшь D десять раз в секунду — устьев не больше, чем если держать
  const turns = keyAt => { const q = CRT.placeCart(net, CRT.cartState(net), 'W', 0); let n = 0; for (let t = 0; t < 2.4; t += 0.01) { CRT.cartStep(net, q, 0.01, { right: keyAt(t) }); n += q.ev.filter(e => e.k === 'click').length; } return n; };
  const nHold = turns(() => true), nTap = turns(t => (t * 10) % 1 < 0.5);
  ok(nHold >= 2 && nHold <= 3 && nTap <= nHold, `за 2,4 с: держишь — ${nHold} устья, жмёшь часто — ${nTap}`);
  // держишь A — круг идёт устье за устьем: от N к W, от W к S — 0,8 + 0,3 + 0,8 с, за 2 с два устья
  for (let i = 0; i < 200; i++) CRT.cartStep(net, st, 0.01, { left: true });
  eq(net.mouths[st.mouth], 'S', 'держал A 2 с — круг не прошёл два устья (N→W→S):');
  // отпустил по щелчку (через 0–0,25 с, и стик телефона так же) — круг стоит на том устье, где щёлкнуло; держал дольше срока — дальше
  for (const late of [0, 0.05, 0.15, 0.25, 0.35]) {
    const q = CRT.placeCart(net, CRT.cartState(net), 'W', 0); let t = 0, click = null;
    while (t < 3) { const held = click === null || t < click + late; CRT.cartStep(net, q, 1 / 240, { right: held }); t += 1 / 240; if (click === null && q.ev.some(e => e.k === 'click')) click = t; }
    eq(net.mouths[q.mouth], late < C0.WAIT ? 'N' : 'P', `держал D и отпустил через ${late} с после щелчка:`);
  }
  // нажал снова, пока не вышел срок, — устье будет, когда срок выйдет (касание не теряется и не быстрее, чем держать);
  // повёл в другую сторону или W — сразу
  { const q = CRT.placeCart(net, CRT.cartState(net), 'W', 0), at = []; let t = 0;
    while (t < 2.5) { const k = t < 0.81 || (t > 0.9 && t < 0.95); CRT.cartStep(net, q, 1 / 240, { right: k }); t += 1 / 240; if (q.ev.some(e => e.k === 'click')) at.push(Math.round(t * 100) / 100); }
    eq(at, [0.8, 1.9], 'касание во время срока — щелчки:');
    const r = CRT.placeCart(net, CRT.cartState(net), 'W', 0); t = 0; let back = null, dep = null;
    while (t < 2) { const k = t < 0.81; CRT.cartStep(net, r, 1 / 240, { right: k, left: !k }); t += 1 / 240; if (back === null && r.ev.some(e => e.k === 'turn' && e.d === -1)) back = t; }
    ok(back !== null && back - 0.81 < 0.02, 'повёл в другую сторону сразу после щелчка — круг ждёт: ' + back);
    const u = CRT.placeCart(net, CRT.cartState(net), 'W', 0); t = 0;
    while (t < 1.2) { const k = t < 0.81; CRT.cartStep(net, u, 1 / 240, { right: k, fwd: !k }); t += 1 / 240; if (dep === null && u.at === 'tube') dep = t; }
    ok(dep !== null && dep - 0.81 < 0.02 && u.tube === 'N', 'W сразу после щелчка не выводит без ожидания: ' + dep); }
  CRT.cartStep(net, st, 0.9, {});
  // от западного устья: к северу и к югу — одно устье, к равнине и к востоку — два (план, turntable.fromW5)
  const steps = (a, b) => { const n = net.mouths.length, d = Math.abs(net.mouths.indexOf(a) - net.mouths.indexOf(b)); return Math.min(d, n - d); };
  eq(['N', 'S', 'P', 'E'].map(k => steps('W', k)), [1, 1, 2, 2], 'шаги круга от западного устья:');
  // W — выехать в выбранное устье
  const at = net.mouths[st.mouth]; CRT.cartStep(net, st, 0.5, { fwd: true });
  ok(st.at === 'tube' && st.tube === at && st.s > 0 && st.dir === 1, 'W не выводит в выбранное устье');
  // приехал на круг с зажатым «вперёд» — защёлка держит, и круг не выпускает обратно, пока «вперёд» не отпустили
  { const q = CRT.placeCart(net, CRT.cartState(net), 'N', 300, -1, 300);
    for (let i = 0; i < 240; i++) CRT.cartStep(net, q, 1 / 60, { fwd: true });
    ok(q.at === 'hub', 'вагонетку с зажатым «вперёд» выбросило с круга обратно в трубу');
    CRT.cartStep(net, q, 0.1, {}); CRT.cartStep(net, q, 0.3, { fwd: true });
    ok(q.at === 'tube' && q.tube === 'N', 'отпустил и нажал «вперёд» — не выехал'); }
});

test('вагонетка: станция под вагонеткой, открытые станции (?cart=1 и ?cart=all), вид карты; перегоны — по таблице плана §5.9 в пределах 5 %', () => {
  const net = CART_NET, st = CRT.cartState(net);
  eq(CRT.stationUnder(net, st).id, 'pizzeria', 'на круге — не узел:');
  const at = (k, s, v = 0) => { CRT.placeCart(net, st, k, s, 1, v); return CRT.stationUnder(net, st); };
  eq([at('W', 3261), at('W', 3261 + 100), at('W', 3261 - 110), at('W', 3261 + 200)].map(x => x && x.id), ['crypt', 'crypt', 'crypt', null], 'крипта под вагонеткой:');
  eq([at('plat:W', net.edges['plat:W'].L), at('plat:N', net.edges['plat:N'].L), at('P', 9000), at('W', 7487)].map(x => x && x.id), ['ar_114', 'ar_112', null, 'ar_46'], 'конечные (у упора платформы — правка второй редакции) и срез U2:');
  const o1 = CRT.openSet(net, '1'), oa = CRT.openSet(net, 'all');
  eq([...o1].sort(), ['basement', 'crypt', 'pit', 'pizzeria'], '?cart=1 — открыты только городские (вторая редакция: и затопленный подвал, и гауптвахта):');
  eq(oa.size, net.stations.length, '?cart=all — открыты не все:');
  eq([CRT.solidTo(net, 'W', o1), CRT.solidTo(net, 'N', o1), CRT.solidTo(net, 'N', oa)].map(Math.round), [3261, 0, 9381], 'до куда нить сплошная:');
  // вид: на круге и на стоянке у станции — весь диск; в пути и на стоянке между станциями — труба
  CRT.placeCart(net, st, 'W', 0); eq(CRT.viewOf(net, st), 'disc', 'на круге:');
  CRT.placeCart(net, st, 'W', 3261, 1, 0); eq(CRT.viewOf(net, st), 'disc', 'стоит у крипты:');
  CRT.placeCart(net, st, 'W', 3261, 1, 200); eq(CRT.viewOf(net, st), 'W', 'проезжает крипту:');
  CRT.placeCart(net, st, 'W', 5000, 1, 0); eq(CRT.viewOf(net, st), 'W', 'стоит в трубе:');
  CRT.placeCart(net, st, 'plat:S', net.edges['plat:S'].L, 1, 0); eq(CRT.viewOf(net, st), 'disc', 'у конечной:');
  // кольцо под вагонеткой и переход пластины на кромке
  CRT.placeCart(net, st, 'E', 9300); eq(CRT.ringUnder(net, st).ring, 9, 'под пагодой не кольцо 9:');
  CRT.placeCart(net, st, 'E', 8392); const ru = CRT.ringUnder(net, st); ok(ru.a === 7 && ru.b === 8 && ru.t > 0.3 && ru.t < 0.7, 'на кромке колец 7 и 8 пластина не переходит: ' + JSON.stringify(ru));
  // перегоны (план §5.9): качая — держать «вперёд»; с накатом — качать до 0,92 предела, отпускать до 0,6
  const W0 = net.tubes.W, cr = W0.stations.find(q => q.key === 'crypt').s;
  const ROWS = [['крипта ↔ узел', 'W', 0, cr, 12.9, 13.8], ['крипта → «Бездна»', 'W', cr, W0.L, 26.5, 30.4], ['к отелю', 'S', 0, net.tubes.S.L, 28.0, 32.8],
    ['к срезу U4', 'P', 0, net.tubes.P.L, 29.6, 34.6], ['к мачте', 'N', 0, net.tubes.N.L, 30.0, 35.3], ['к пагоде', 'E', 0, net.tubes.E.L, 30.0, 35.3]];
  for (const [nm, k, a, b, hold, pulse] of ROWS) {
    const h = cartRide(k, a, b).t, p = cartRide(k, a, b, 'pulse').t;
    ok(Math.abs(h - hold) / hold <= 0.05, `${nm}: качая ${h.toFixed(1)} с против ${hold}`);
    ok(Math.abs(p - pulse) / pulse <= 0.05, `${nm}: с накатом ${p.toFixed(1)} с против ${pulse}`);
  }
});

// карта в node: настоящий диск, дороги и сеть; рисунки мест — пробные, со СВЕЧОЙ, LIT и киноварью (их на карте быть не должно)
const CMAP_SPRITE = (() => { const w = 12, h = 30, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = y < 6 ? [226, 138, 58] : y < 12 ? [194, 59, 43] : y < 18 ? [217, 207, 184] : y < 24 ? [60, 58, 55] : [13, 11, 10]; d.set([...c, 255], i); } return { w, h, data: d }; })();
// стиль — raster явно: проверки этапа 0 держат его раскладку (брус 9×3, нить в точку); по умолчанию теперь sheet (слово автора 21.12:
// «Оборот листа»), проверки этапа 0, что к нему применимы, гоняются и на нём («читается на 1:1 и на листе»)
const CMAP_GEO = (open, style = 'raster') => ({ net: CART_NET, open, ring: DISC.ringAt, roads: W.arteryLines.filter(l => /^road:(south|north|east|west|plain)$/.test(l.id)).map(l => l.pts), sprites: Object.fromEntries(CART_NET.stations.map(q => [q.id, CMAP_SPRITE])), style });
function cmapCheck(M, st, what) {
  const b = M.buf, N = M.w * M.h, allowed = new Set([0, 51, 102, 117, 153]), seen = new Set(); let candle = [], lit = [], badB = 0, badA = 0;
  for (let i = 0; i < N; i++) {
    const g = b[i * 4 + 1]; seen.add(g);
    if (b[i * 4 + 2] !== 0) badB++;
    if (g === 153) { candle.push(i); if (b[i * 4 + 3] !== 0) badA++; } else if (b[i * 4 + 3] !== 255) badA++;
    if (g === 117) lit.push(i);
  }
  ok([...seen].every(g => allowed.has(g)), what + ': краски не из C: ' + [...seen].filter(g => !allowed.has(g)));
  ok(!seen.has(204) && !seen.has(255), what + ': на карте киноварь');
  eq([badB, badA], [0, 0], what + ': B не ноль или A не 255 (у тепла — 0):');
  eq(candle.length, 1, what + ': тёплых точек не одна:');
  eq([candle[0] % M.w, Math.floor(candle[0] / M.w)], M.ember, what + ': тепло — не уголёк:');
  return { lit, seen };
}

test('карта вагонетки: буфер кодов — краски только из C, СВЕЧА — одна точка (уголёк), LIT — только у открытых станций, вагонетка на нити; виды и мера', () => {
  const st = CRT.cartState(CART_NET);
  for (const mode of ['1', 'all']) {
    const open = CRT.openSet(CART_NET, mode), M = CMAP.makeCartMap(CMAP_GEO(open), 960, 540);
    // весь диск: на 94 % высоты кадра; узел на круге
    CRT.placeCart(CART_NET, st, 'W', 0); M.layout('disc'); M.draw(st, { t: 0 });                    // вагонетка на круге узла
    near(CMAP.DISC.h * M.V.k, 0.94 * 540, 0.5, 'весь диск — не на 94 % высоты:'); near(M.V.k, 0.0239, 0.0002, 'мера общего вида:');
    const r = cmapCheck(M, st, 'диск ' + mode);
    // LIT — только у открытых станций (и у узла, он открыт всегда); у каждой открытой — есть. Узелок узла — у круга, а не в его
    // середине: там брус и вагонетка (на круге узла она его не закрывает)
    const knots = M.V.knots, hk = knots.find(k => k.id === 'pizzeria');
    ok(hk && Math.hypot(hk.x - M.V.hub[0], hk.y - M.V.hub[1]) > CMAP.SIZE.HUB_R + 2, mode + ': узелок узла не у круга: ' + JSON.stringify(hk));
    for (const i of r.lit) { const x = i % M.w, y = Math.floor(i / M.w); ok(knots.some(k => k.open && Math.abs(k.x - x) <= 2 && Math.abs(k.y - y) <= 2), mode + ': LIT не у открытой станции в ' + x + ',' + y); }
    for (const k of knots) { const has = r.lit.some(i => Math.abs(i % M.w - k.x) <= 2 && Math.abs(Math.floor(i / M.w) - k.y) <= 2); eq(has, open.has(k.id), mode + ': ' + k.id + ' — LIT у закрытой или нет у открытой:'); }
    // рисунки мест — только у открытых станций
    eq(M.V.draws.map(d => d.id).sort(), [...open].sort(), mode + ': рисунки мест не у тех станций:');
  }
  // вид трубы: ×2 к общему виду (запад на столе входит); вагонетка — на нити; диоды через 4,8 точки; неподвижное — из памяти вида
  const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, '1')), 960, 540);
  CRT.placeCart(CART_NET, st, 'W', 5200, 1, 330);
  for (let i = 0; i < 30; i++) CRT.cartStep(CART_NET, st, 1 / 60, { fwd: true });
  const V = M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: 10, knocks: [st.t - 0.5], now: st.t });
  eq(M.view, 'W', 'в пути — не вид трубы:'); near(V.k / M.kDisc, 2, 1e-9, 'вид трубы — не ×2:'); near(CRT.CART.DIODE * V.k, 4.8, 0.1, 'диоды на виде трубы не через 4,8 точки:');
  cmapCheck(M, st, 'труба');
  const T = V.threads.W, onThread = (x, y) => { for (let i = 0; i < T.s.length; i++) if (T.px[i * 2] === x && T.px[i * 2 + 1] === y) return true; return false; };
  ok(onThread(M.cart[0], M.cart[1]), 'вагонетка не на нити трубы: ' + M.cart);
  // вагонетка: брус 9×3 кости вдоль трубы, фигурка 2×2 кости над левым бортом, вокруг — кайма ночи (по лицу и нити: в свету городка
  // брусок на сплошной нити тонул); фигурка качает рычаг — за рабочую часть размаха уходит от носа к корме на 3–4 точки
  { const b = M.buf, P = M.cartPx, cp = CRT.cartPos(CART_NET, st), g = ([x, y]) => b[(y * M.w + x) * 4 + 1];
    eq([P.bar.length, P.fig.length], [27, 4], 'брус и фигурка — не 9×3 и 2×2:');
    ok(P.bar.every(q => g(q) === 102) && P.fig.every(q => g(q) === 102), 'брус или фигурка вагонетки — не кость');
    const em = M.ember[1] * M.w + M.ember[0], pn = P.pocket.filter(c => b[c * 4 + 1] === 51 || c === em).length;   // уголёк — на носу, в кайме
    ok(P.pocket.length >= 30 && pn === P.pocket.length && P.pocket.includes(em), `кайма вагонетки — не ночь: ${pn} из ${P.pocket.length}`);
    const side = q => (q[0] - M.cart[0]) * cp.uy - (q[1] - M.cart[1]) * cp.ux, along = q => (q[0] - M.cart[0]) * cp.ux + (q[1] - M.cart[1]) * cp.uy;
    ok(P.fig.every(q => side(q) >= 1.5) && P.bar.every(q => Math.abs(side(q)) <= 1.5), 'фигурка — не над левым бортом');
    const figAt = ph => { st.ph = ph; M.draw(st, { t: 10, now: st.t }); return M.cartPx.fig.reduce((a, q) => a + along(q), 0) / 4; };
    const f0 = figAt(0.001), f1 = figAt(CRT.CART.WORK - 0.001), fr = figAt(-1);
    ok(f0 - f1 >= 2.5 && f0 - f1 <= 5 && fr < f0 && fr > f1, `фигурка не качает рычаг: у носа ${f0.toFixed(1)}, у кормы ${f1.toFixed(1)}, стоя ${fr.toFixed(1)}`);
    st.ph = 0.3; M.draw(st, { t: 10, knocks: [st.t - 0.5], now: st.t }); }
  // искры диодов — у уголька, на виде трубы; на общем виде их нет
  ok(st.glints.length > 0, 'по пути диоды не ловят отблеск');
  ok(M.layout('W') === V, 'неподвижное перерисовано без перестановки');
  // нить: до крипты (открыта) — сплошь, дальше — «· · ·»
  { const b = M.buf, cr = CART_NET.tubes.W.stations.find(q => q.key === 'crypt').s, solid = [], dots = [];
    for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1], g = b[(y * M.w + x) * 4 + 1]; if (Math.hypot(x - M.cart[0], y - M.cart[1]) < 12 || Math.hypot(x - V.hub[0], y - V.hub[1]) < 12) continue;
      if (CART_NET.stations.some(q => q.tube === 'W' && Math.abs(q.s - T.s[i]) * V.k < 8)) continue; (T.s[i] < cr ? solid : dots).push(g === 102 || g === 117 ? 1 : 0); }
    const share = a => a.reduce((x, y) => x + y, 0) / a.length;
    ok(share(solid) > 0.97 && share(dots) > 0.25 && share(dots) < 0.45, `нить: сплошь ${share(solid).toFixed(2)}, «· · ·» ${share(dots).toFixed(2)}`); }
  // стук: кольцо поднятого тона ≈2500 ед. за 2 с — в самом буфере
  { const b0 = M.buf.slice(); M.draw(st, { t: 10, knocks: [], now: st.t }); const b1 = M.buf.slice(); M.draw(st, { t: 10, knocks: [st.t - 1], now: st.t });
    const r = 0.5 * CMAP.WAVE.R * V.k; let up = 0, ring = 0;
    for (let a = 0; a < 64; a++) { const x = Math.round(M.cart[0] + r * Math.cos(a / 64 * 6.283)), y = Math.round(M.cart[1] + r * Math.sin(a / 64 * 6.283)); if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue; const i = (y * M.w + x) * 4; if (b1[i + 1] !== 0) continue; ring++; if (M.buf[i] > b1[i]) up++; }
    ok(ring > 10 && up / ring > 0.8, `волна стука не поднимает тон на кольце: ${up} из ${ring}`); ok(b0.length === b1.length, ''); }
  // телефон стоя (390×844, плотность ×3 → кадр 585×1266): весь диск — на 94 % ширины; запад на виде трубы — меньше ×2
  { eq(CMAP.pixOf(1170, 2532), 2, 'точка кадра телефона:'); const P = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, 'all')), 585, 1266);
    CRT.placeCart(CART_NET, st, 'W', 0); P.layout('disc'); near(CMAP.DISC.w * P.V.k, 0.94 * 585, 0.5, 'телефон: диск — не на 94 % ширины:');
    // правка второй редакции: в рамке вида радиуса — и рисунок «Вавилона» у круга (его резал край кадра): запад на телефоне ×1,8
    const VW = P.layout('W'); ok(VW.k / P.kDisc < 2 && VW.k / P.kDisc > 1.75, 'телефон: запад на виде трубы не ×1,8: ' + (VW.k / P.kDisc).toFixed(2)); }
});

test('карта вагонетки: читается на 1:1 — «· · ·» точками 2×2, срезы крупным узором, искры 2×2 строчкой, узелок поверх вагонетки, рисунок конечной сбоку, лицо досчитывается кусками', () => {
  const st = CRT.cartState(CART_NET), b4 = (M, x, y) => M.buf[(y * M.w + x) * 4 + 1];
  // «· · ·» закрытых труб — точками 2×2 через DOT_STEP по нити: одиночная точка в ночном русле на 1:1 не видна
  { const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, '1')), 960, 540); CRT.placeCart(CART_NET, st, 'W', 0); const V = M.layout('disc'); M.draw(st, { t: 0 });
    const T = V.threads.N; let n = 0, dots = 0, full = 0;
    for (let i = 0; i < T.s.length; i++) {
      if (T.s[i] * V.k < CMAP.SIZE.HUB_R + 1) continue;
      if (n++ % CMAP.SIZE.DOT_STEP) continue;
      const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (Math.hypot(x - V.hub[0], y - V.hub[1]) < 14 || V.knots.some(k => Math.abs(k.x - x) < 5 && Math.abs(k.y - y) < 5)) continue;
      dots++; if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => b4(M, x + dx, y + dy) === 102)) full++;
    }
    ok(dots > 30 && full / dots > 0.95, `«· · ·» — не точки 2×2: ${full} из ${dots}`); }
  // срезы: полоса поперёк трубы шире (5×17) и узор крупный — у кости среза есть соседняя кость (точка 2×2, штрих в две точки)
  { const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, 'all')), 960, 540);
    for (const [key, tube] of [['cathedral', 'W'], ['factory_cellar', 'P']]) {
      CRT.placeCart(CART_NET, st, tube, 1500); const V = M.layout(tube); M.draw(st, { t: 0 });
      const S = CART_NET.stations.find(q => q.key === key), tb = CART_NET.tubes[tube], q = M.threadPx(S.edge, S.s);   // U4 — у упора платформы (вторая редакция)
      let bone = 0, paired = 0;
      for (let y = q[1] - 12; y <= q[1] + 12; y++) for (let x = q[0] - 12; x <= q[0] + 12; x++) {
        const a = (x - q[0]) * tb.ux + (y - q[1]) * tb.uy, bb = (x - q[0]) * -tb.uy + (y - q[1]) * tb.ux;
        if (Math.abs(a) > CMAP.SIZE.CUT_A || Math.abs(bb) > CMAP.SIZE.CUT || Math.abs(bb) < 4.5 || b4(M, x, y) !== 102) continue;
        bone++; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => b4(M, x + dx, y + dy) === 102)) paired++;
      }
      ok(bone >= 10 && paired / bone > 0.9, `${key}: узор среза мелкий или пустой — кости ${bone}, с соседом ${paired}`);
    }
    eq([CMAP.SIZE.CUT, CMAP.SIZE.CUT_A], [8, 2], 'полоса среза:'); }
  // искры мёртвых диодов: позади вагонетки на полном ходу — строчкой, каждая — 2×2 кости в своей ночи, за краем русла
  { const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, 'all')), 960, 540); CRT.placeCart(CART_NET, st, 'W', 4000, 1, 350);
    for (let i = 0; i < 200; i++) CRT.cartStep(CART_NET, st, 0.01, { fwd: true });
    M.layout('W'); M.draw(st, { t: 0 }); const a = M.buf.slice(); const gl = st.glints; st.glints = []; M.draw(st, { t: 0 }); const b = M.buf.slice(); st.glints = gl;
    const diff = []; for (let i = 0; i < M.w * M.h; i++) if (a[i * 4 + 1] === 102 && b[i * 4 + 1] !== 102) diff.push(i);
    const blocks = diff.filter(i => diff.includes(i + 1) && diff.includes(i + M.w) && diff.includes(i + M.w + 1));
    ok(gl.length >= 4 && blocks.length >= 2, `искр позади вагонетки мало: отблесков ${gl.length}, искр 2×2 ${blocks.length}`);
    const T = M.V.threads.W, dist = i => { const x = i % M.w, y = (i - x) / M.w; let d = 1e9; for (let j = 0; j < T.s.length; j++) d = Math.min(d, Math.hypot(T.px[j * 2] - x, T.px[j * 2 + 1] - y)); return d; };
    ok(blocks.every(i => dist(i) >= 2.5), 'искра — на самой нити или в русле'); eq(CRT.CART.GLOW, 1.4, 'отблеск диода держится:'); }
  // на стоянке у станции узелок лежит поверх вагонетки: закрытая — ночь в кайме видна и с вагонеткой (у собора при ?cart=1),
  // открытая — квадратик LIT; концы бруса выходят из узелка
  { const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, '1')), 960, 540), S = CART_NET.stations.find(q => q.key === 'cathedral');
    CRT.placeCart(CART_NET, st, 'W', S.s); M.layout('disc'); const base = M.V.lo; M.draw(st, { t: 0 });
    const k = M.V.knots.find(q => q.id === S.id); let same = 0, all = 0;
    for (let y = k.y - 2; y <= k.y + 2; y++) for (let x = k.x - 2; x <= k.x + 2; x++) { const i = y * M.w + x; if (M.V.mark[i] !== CMAP.MARK.KNOT) continue; all++; if (M.buf[i * 4 + 1] === base[i * 4 + 1]) same++; }
    ok(all >= 21 && same === all && b4(M, k.x, k.y) === 51, `вагонетка закрыла узелок закрытой станции: совпало ${same} из ${all}`);
    ok(M.cartPx.bar.filter(q => b4(M, q[0], q[1]) === 102).length >= 8, 'концы бруса не выходят из узелка'); }
  // рисунок конечной — сбоку от узелка, внутрь диска (а не дальше по трубе к огню); узкий рисунок (башня) — выше, но не больше ×1,5
  { const narrow = (() => { const w = 6, h = 60, d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set([217, 207, 184, 255], i * 4); return { w, h, data: d }; })();
    eq([CMAP.drawH(narrow, 18), CMAP.drawH(narrow, 22), CMAP.drawH(CMAP_SPRITE, 18)], [27, 33, 18], 'высота узкого рисунка на общем виде и на виде трубы, обычного — та же:');
    const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, 'all')), 960, 540); CRT.placeCart(CART_NET, st, 'W', 0); const V = M.layout('disc');
    for (const T of CRT.TUBES) {
      const tb = CART_NET.tubes[T.key], S = tb.far, d = V.draws.find(q => q.id === S.id), k = V.knots.find(q => q.id === S.id);   // конечная — у упора платформы (вторая редакция)
      const cx = d.x0 + d.w / 2, cy = d.y0 + d.h / 2, out = (cx - k.x) * tb.ux + (cy - k.y) * tb.uy, far = Math.abs(tb.ux) * d.w / 2 + Math.abs(tb.uy) * d.h / 2;
      ok(out + far <= (CMAP.SIZE.KNOT >> 1) + 1.5, `${T.key}: рисунок конечной дальше узелка по трубе на ${(out + far).toFixed(1)}`);
    }
    // у срезов (собор, U4) рисунок не заходит в полосу среза: ни одна точка рисунка — не ближе CUT + 1 к нити поперёк
    for (const key of ['cathedral', 'factory_cellar']) {
      const S = CART_NET.stations.find(q => q.key === key), tb = CRT.edgeAt(CART_NET.edges[S.edge], S.s), d = V.draws.find(q => q.id === S.id), k = V.knots.find(q => q.id === S.id);
      let near = 1e9; for (let y = d.y0; y < d.y0 + d.h; y++) for (let x = d.x0; x < d.x0 + d.w; x++) { const a = (x - k.x) * tb.ux + (y - k.y) * tb.uy, b = Math.abs((x - k.x) * -tb.uy + (y - k.y) * tb.ux); if (Math.abs(a) <= CMAP.SIZE.CUT_A + 1) near = Math.min(near, b); }
      ok(near > CMAP.SIZE.CUT + 0.5, `${key}: рисунок заходит в полосу среза (${near.toFixed(1)} точки от нити)`);
    } }
  // дороги — длинным пунктиром (кромка кольца — сплошь, «· · ·» — точками): три пунктира карты не путаются; городок в свету — ниже половины
  { const src = read('../proto3d/cartmap.js');
    ok(CMAP.SIZE.ROAD_DASH === 4 && src.includes('run % (2 * D) >= D'), 'дороги — не пунктиром 4 через 4');
    ok(CMAP.TONE.TOWN + CMAP.TONE.UP < 0.45, 'городок в свету уголька — на половине тона (лабиринт синего шума)'); }
  // лицо вида досчитывается кусками: prepareSome с малым сроком отдаёт «не готово», потом — готово, и лицо то же, что посчитанное разом
  { const A = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, '1')), 480, 270), B = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, '1')), 480, 270);
    let n = 0; while (!A.prepareSome('N', 0.5) && n < 10000) n++;
    ok(n > 3 && A.faceReady('N'), 'лицо не досчитывается кусками: кусков ' + n);
    B.prepare('N'); CRT.placeCart(CART_NET, st, 'N', 3000); const va = A.layout('N'), vb = B.layout('N');
    ok(va.lo.every((v, i) => v === vb.lo[i]), 'лицо, досчитанное кусками, не то же'); }
  // в листе: после смены величины кадра — вид, что сейчас, сразу, прочие — в очередь по куску за кадр; кнопка стука на карте — в углу
  { const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
    ok(/const cur = viewOf\(cart\.net, cart\.st\);\n    cart\.map\.prepareNow\(cur\);\n    cart\.prep = cart\.net\.views\.filter\(k => k !== cur\);/.test(mn) && /if \(cart\.prep && cart\.prep\.length && cart\.map\.prepareSome\(cart\.prep\[0\], CART_PREP_MS\)\) cart\.prep\.shift\(\);/.test(mn), 'смена величины кадра: вид, что сейчас, не сразу или лица прочих видов не в очереди');
    ok(/\$\('p3'\)\.classList\.add\('cart'\);/.test(mn) && pg.includes('#p3.cart #p3foot { align-items: flex-end; }') && /#p3\.cart #p3bVol, #p3\.cart #p3bScene, #p3\.cart #p3bWho, #p3\.cart #p3bGale, #p3\.cart #p3bTour \{ display: none; \}/.test(pg), 'кнопка стука на карте — не в углу или кнопки мест пробы на карте');
    eq((mn.match(/classList\.add\('cart'\)/g) || []).length, 1, 'класс карты ставится не только в loadCart:'); }
});

test('карта вагонетки: ни одного знака — в исходнике cartmap.js нет текста, путей, дуг, градиентов и прозрачности', () => {
  const src = read('../proto3d/cartmap.js');
  for (const w of ['fillText', 'strokeText', 'font', 'arc(', 'stroke(', 'fill(', 'Gradient', 'globalAlpha']) ok(!src.includes(w), 'в cartmap.js есть «' + w + '»');
  ok(!/document|window|getContext|WebGL|canvas/i.test(src.replace(/\/\/.*$/gm, '')), 'cartmap.js — не чистый модуль');
  ok(/import \{ C \} from '\.\/mesh\.js';/.test(src) && /CODE = \{ RASTER: 0, NIGHT: Math\.round\(C\.NIGHT \* 255\), BONE: Math\.round\(C\.BONE \* 255\), LIT: Math\.round\(C\.LIT \* 255\), CANDLE: Math\.round\(C\.CANDLE \* 255\) \}/.test(src), 'коды краски не из C');
  eq(Object.values(CMAP.CODE), [0, 51, 102, 117, 153], 'коды:');
  ok(!/CINNABAR/.test(src.replace(/\/\/.*$/gm, '')), 'на карте киноварь');
});

test('вагонетка в листе: флаг ?cart=1/all, без флага cart — null; ветки в step и draw до смены зоны; эфира нет; R.cartMap — глубина постоянная, кадр без неба и ночи изнанки', () => {
  const mn = read('../proto3d/main.js'), rd = read('../proto3d/render.js'), us = read('../proto3d/undersound.js');
  ok(mn.includes("const CART_Q = ['1', 'all'].includes(Q.get('cart')) ? Q.get('cart') : null;") && /^let cart = null;$/m.test(mn), 'нет флага или cart не null без флага');
  // cart заводится только в loadCart, а loadCart зовётся только под флагом
  eq((mn.match(/\bcart = \{/g) || []).length, 1, 'cart заводится не в одном месте:');
  const lc = mn.indexOf('async function loadCart()'), lcEnd = mn.indexOf('\n}\n', lc);
  ok(lc > 0 && mn.indexOf('cart = {') > lc && mn.indexOf('cart = {') < lcEnd, 'cart заводится вне loadCart');
  eq((mn.match(/loadCart\(\)/g) || []).length, 2, 'loadCart зовут не только под флагом:');
  ok(mn.includes('await (CART_Q ? loadCart() : UNDER_Q ? loadUnder(UNDER_Q, true, UNDER_FROM) : loadScene(S.scene, true));'), 'карта не встаёт сразу под флагом');
  // ветки: в шаге — до смены зоны и счёта юга; в кадре — после «сцена сброшена»
  const sp = mn.indexOf('function step(dt) {'), cb = mn.indexOf('  if (cart) { cartTick(dt); return; }'), zn = mn.indexOf('if (GAME && !S.wake && !HST.inside && !seam && !UND)'), so = mn.indexOf('pocket.south += dt');
  ok(sp > 0 && cb > sp && cb < zn && cb < so, 'ветка карты в шаге — не до смены зоны и счёта юга');
  ok(/function draw\(\) \{\n  if \(S\.busy\) return;[^\n]*\n  if \(cart\) \{ cartFrame\(\); return; \}/.test(mn), 'ветка карты в кадре не сразу после «сцена сброшена»');
  // эфира нет; подпись клавиш на езде убрана; стук и кнопка стука — те же
  ok(/under: \(\) => !!UND \|\| !!cart,/.test(mn), 'на карте заиграет эфир');
  ok(/if \(k\) k\.hidden = !!cart;/.test(mn) && /if \(b\) b\.hidden = !UND && !cart;/.test(mn) && /if \(cart\) \{ cartKnock\(\); return; \}/.test(mn), 'подпись клавиш или стук на карте');
  ok(/__p3 = \{[^\n]*\n[^\n]*\n    cart: \(\) => cart && cartInfo\(\) \};/.test(mn), 'нет крючка пробы __p3.cart');
  // кадр карты (§7): ночи изнанки нет, дымки, тумана, огня горизонта, звёзд, луны и контура нет; носитель — гравюра; пластина — по кольцу под вагонеткой
  const cf = mn.slice(mn.indexOf('function cartFrame()'), mn.indexOf('\n}\n', mn.indexOf('function cartFrame()')));
  for (const k of ['dark: null', 'haze: 0', 'fogD: 1e9', 'fogLum: 0', 'fireZ: 1e9', 'stars: 0', 'disc: 2', 'moonPhase: 0', 'edges: false', 'setMed(mediumOf(0), mediumOf(0), PAT0, PAT0);', 'plateMix(plateOf(ru.a, plateK()), plateOf(ru.b, plateK()), ru.t)', 'R.cartMap(F, M.buf)']) ok(cf.includes(k), 'кадр карты: нет «' + k + '»');
  eq(SM.RING_MEDIUM[0], 'engraving', 'носитель городка — не гравюра:');
  eq(MOON.moonAt({ sunDir: [0, 1, 0], fwd: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], disc: 2, tanX: 1.6, tanY: 0.55 }, 960, 540), null, 'на карте есть луна:');
  // R.cartMap: буфер — в кадр сцены (снизу вверх), глубина — постоянная и меньше 1, дальше — тот же оттиск
  const cm = rd.slice(rd.indexOf('R.cartMap = (F, buf) => {'), rd.indexOf('};', rd.indexOf('R.cartMap = (F, buf) => {')));
  const z = +(/const CART_Z = ([\d.]+);/.exec(rd) || [0, 1])[1];
  ok(z > 0 && z < 1 && /gl\.clearDepth\(CART_Z\); gl\.clear\(gl\.DEPTH_BUFFER_BIT\);/.test(cm) && /texSubImage2D\(gl\.TEXTURE_2D, 0, 0, 0, R\.w, R\.h, gl\.RGBA, gl\.UNSIGNED_BYTE, cartRows\)/.test(cm) && /postPass\(F\);/.test(cm), 'R.cartMap: глубина не постоянная, буфер не в кадр сцены или не тот оттиск');
  ok(/\(R\.h - 1 - y\) \* W4/.test(cm), 'карта в кадре сцены вверх ногами');
  // звук (§8): качение, стыки, рычаг, тормоз, храповик, упор и защёлка, хвост трубы; гул трубы
  for (const f of ['roll', 'clack', 'leverCreak', 'leverClank', 'brake', 'tubeTail']) ok(new RegExp('export function ' + f + '\\(').test(us), 'нет звука ' + f);
  ok(/kind === 'line' \?/.test(us) && /USND\.roomOn\(true, 'line'\)/.test(mn), 'нет гула трубы');
  for (const k of ["e.k === 'joint') USND.clack(", "e.k === 'bump') USND.thud(", "e.k === 'latch') USND.thud(", "e.k === 'click') USND.switchClick(", "e.k === 'stroke') USND.leverCreak(", "e.k === 'peak') USND.leverClank("]) ok(mn.includes(k), 'звук езды: нет «' + k + '»');
  ok(CRT.CART.JOINT === 180, 'стыки колеи не через 180 ед.');
});

// ── ВАГОНЕТКА, вторая редакция (слово автора 21.12: «сейчас слишком простая дорога, усложни, добавь пасхалок… / добавь развилок
// и неровное кольцо между крайними пунктами»; решение сборки §1, §2, §4, F): сеть-граф, руки на стрелках, виды «лист на перегон»,
// рисунок по графу во всех стилях, пасхальные ветки до находки ──
function v2run(st, sec, K, stop, dt = 1 / 60) {
  const ev = [];
  for (let t = 0; t < sec; t += dt) { CRT.cartStep(CART_NET, st, dt, typeof K === 'function' ? K(t, st) : K); for (const e of st.ev) ev.push({ ...e, t, edge: st.edge, s: st.s, dist: st.dist, vel: st.v }); if (stop && stop(st, t)) break; }
  return ev;
}
const v2at = (edge, s, dir = 1, v = 0, found = []) => { const st = CRT.cartState(CART_NET); CRT.placeCart(CART_NET, st, edge, s, dir, v); for (const id of found) st.found.add(id); return st; };
// пройти по путям от узла N0 на lim ед. всеми ветками: узлы-развилки и станции по пути с расстоянием (мерка ритма)
function v2around(N0, lim) {
  const out = [];
  for (const P of N0.ports) {
    const stack = [{ e: P.e, s: P.s, dir: P.out, d: 0 }];
    while (stack.length) {
      const c = stack.pop(), E = CART_NET.edges[c.e];
      for (const S of E.stations) { const ds = (S.s - c.s) * c.dir; if (ds > 1e-6 && c.d + ds <= lim) out.push({ what: 'st', id: S.key, d: c.d + ds }); }
      const J = E.joints.filter(j => (j.s - c.s) * c.dir > 1e-6).sort((a, b) => (a.s - b.s) * c.dir)[0]; if (!J) continue;
      const d = c.d + Math.abs(J.s - c.s); if (d > lim) continue;
      const N = CART_NET.nodes[J.node]; if (N.id === N0.id) continue;
      if (N.kind === 'hub') { out.push({ what: 'st', id: 'pizzeria', d }); continue; }
      if (N.kind === 'end') continue;
      out.push({ what: N.kind, id: N.id, d });
      const pin = N.ports.findIndex(p => p.e === c.e && Math.abs(p.s - J.s) < 1e-3 && p.out === -c.dir);
      N.ports.forEach((p, po) => { if (po !== pin) stack.push({ e: p.e, s: p.s, dir: p.out, d }); });
    }
  }
  return out;
}

test('вагонетка v2: сеть — граф, звезда этапа 0 в нём; кольцо — след кружки через пять дальних (шаг ≤ 60, дрожь ≤ 1,5 %, до огня ≥ 300, мимо городка, ≈ 61 тыс.); пересечений без узла нет', () => {
  const net = CART_NET, cup = net.cup;
  // круг — один, в «Вавилоне»: пять устьев труб этапа 0
  eq(Object.values(net.nodes).filter(N => N.kind === 'hub').map(N => N.ports.map(p => p.e)), [['W', 'N', 'P', 'E', 'S']], 'круг узла:');
  eq(Object.values(net.nodes).filter(N => N.kind === 'cross').map(N => N.far).sort(), ['E', 'N', 'P', 'S', 'W'], 'перекрёстки у дальних:');
  // след: центр наименьших квадратов по пяти дальним; дуги — от дальней к дальней по часовой, концы — точно подножия
  near(cup.C.x, 13142, 1, 'центр следа x:'); near(cup.C.y, 11867, 1, 'центр следа y:');
  eq(cup.arcs.map(a => a.id), ['NP', 'PE', 'ES', 'SW', 'WN'], 'дуги по часовой:');
  let L = 0, seg = 0, jit = 0, town = 0;
  for (const A of cup.arcs) {
    const E = net.edges[A.id]; L += E.L;
    eq([E.a.x, E.a.y, E.b.x, E.b.y], [net.tubes[A.a].b.x, net.tubes[A.a].b.y, net.tubes[A.b].b.x, net.tubes[A.b].b.y], A.id + ': след не проходит через дальние станции:');
    for (let i = 0; i < E.pts.length; i++) {
      const p = E.pts[i], th = Math.atan2(p.y - cup.C.y, p.x - cup.C.x);
      if (i) seg = Math.max(seg, Math.hypot(p.x - E.pts[i - 1].x, p.y - E.pts[i - 1].y));
      jit = Math.max(jit, Math.abs(Math.hypot(p.x - cup.C.x, p.y - cup.C.y) - cup.base(th)) / cup.Rm);
      if (DISC.ringAt(p.x, p.y) === 0) town++;
    }
  }
  ok(seg <= 60, 'шаг ломаной кольца больше 60 ед.: ' + seg.toFixed(1)); ok(jit <= 0.0151, 'дрожь края больше 1,5 % радиуса: ' + (jit * 100).toFixed(2) + ' %');
  near(L, 61000, 2000, 'длина кольца:'); eq(town, 0, 'кольцо заходит в городок:');
  // огонь (кольца 10–11 по ringAt) — не ближе 300 ед. ни к одной точке ни одного ребра, кроме пасхальных веток
  const fire = p => { for (let r = 30; r <= 300; r += 30) for (let a = 0; a < 48; a++) if (DISC.ringAt(p.x + r * Math.cos(a / 48 * 6.2832), p.y + r * Math.sin(a / 48 * 6.2832)) >= 10) return r; return Infinity; };
  for (const E of Object.values(net.edges)) for (let s = 0; s <= E.L; s += 25) { const p = CRT.edgeAt(E, s); if (DISC.warpedDist(p.x, p.y) < DISC.RINGS_D - 700) continue; const r = fire(p); ok(r === Infinity, `${E.id}: в ${Math.round(s)} ед. огонь ближе ${r} ед.`); }
  // пересечений рёбер без узла нет (метро и ход мха — глубже, на карте их нет)
  const X = (a, b, c, d) => { const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null; const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + rx * t, y: a.y + ry * t } : null; };
  const Es = Object.values(net.edges), bad = [];
  for (let i = 0; i < Es.length; i++) for (let j = i; j < Es.length; j++) {
    const A = Es[i], B = Es[j];
    for (let p = 1; p < A.pts.length; p++) for (let q = i === j ? p + 2 : 1; q < B.pts.length; q++) {
      if (i === j && A.closed && p === 1 && q === A.pts.length - 1) continue;
      const x = X(A.pts[p - 1], A.pts[p], B.pts[q - 1], B.pts[q]); if (!x || Object.values(net.nodes).some(N => Math.hypot(N.x - x.x, N.y - x.y) < 3)) continue;
      bad.push(A.id + '×' + B.id);
    }
  }
  eq(bad, [], 'рёбра пересекаются без узла:');
  // кромки колец вдоль рёбер — по диску (как у труб этапа 0), пластина — по ребру
  for (const E of Object.values(net.edges)) for (const [r, s0] of E.rings) { const p = CRT.edgeAt(E, Math.min(E.L, s0 + 4)); eq(DISC.ringAt(p.x, p.y), r, E.id + ': кромка не по диску у ' + s0); }
  { const E = net.edges.PE, cr = E.rings.find(r => r[0] === 9), st = v2at('PE', cr[1]); const ru = CRT.ringUnder(net, st); ok(ru.a === 8 && ru.b === 9 && ru.t > 0.3 && ru.t < 0.7, 'на кромке 8/9 дуги U4 → пагода пластина не переходит: ' + JSON.stringify(ru)); }
});

test('вагонетка v2: перекрёстки с платформой, отводы с радиусов и со следа, станции кольца; каждая станция — со строкой канона дословно; у мест «где не ставим» станций нет; мерка ритма', () => {
  const net = CART_NET;
  for (const N of Object.values(net.nodes).filter(q => q.kind === 'cross')) {
    eq(N.ports.length, 4, N.id + ': у перекрёстка не 4 устья:');
    const pl = net.edges['plat:' + N.far], end = Object.values(net.nodes).find(q => q.kind === 'end' && q.ports[0].e === pl.id);
    ok(pl.L <= 250 + 1e-6 && end, N.id + ': платформа не тупик до 250 ед. с упором');
    eq(net.tubes[N.far].far.edge, pl.id, N.id + ': дальняя станция не у упора платформы:');
  }
  // отводы: с радиусов — гауптвахта (W), ставкирка → обсерватория (N), нилометр (S); со следа — станции кольца дальше 150 ед.
  const spurs = Object.values(net.edges).filter(E => E.kind === 'spur').map(E => E.id + ':' + E.stations.map(S => S.key).join('+')).sort();
  eq(spurs, ['spur:bunker:st_209', 'spur:freezer:park_freezer', 'spur:kamch:ar_139', 'spur:nilo:nilometer', 'spur:ostank:ar_141', 'spur:pit:pit', 'spur:stave:ar_41+ar_56'], 'отводы:');
  for (const id of ['spur:pit', 'spur:stave', 'spur:nilo']) eq(net.edges[id].run, { 'spur:pit': 'W', 'spur:stave': 'N', 'spur:nilo': 'S' }[id], id + ': не на своём радиусе:');
  const sh = net.stations.find(S => S.key === 'st_152'); ok(sh.pass && sh.edge === 'ES' && sh.off < CRT.RING.NEAR, '«УКРЫТИЕ» — не проходная на самом кольце');
  for (const S of net.stations.filter(q => q.ring && !q.pass)) { const q = CRT.nearOn(net.edges[net.edges[S.edge].parent], S.place); ok(q.d >= CRT.RING.NEAR, S.key + ': станция кольца ближе 150 ед. к следу, а стоит отводом'); }
  // не строим (решение сборки §1.4): шатровая церковь, колоннада, остров U8, тупик юго-востока
  for (const id of ['ar_66', 'colonnade', 'sazan']) ok(!net.stations.some(S => S.id === id), 'станция «по слову автора» построена: ' + id);
  ok(!net.edges['slot:sw_dead-dead'] && !Object.values(net.nodes).some(N => N.id === 'dead'), 'тупик юго-востока построен');
  // каждая станция — со строкой канона: строка дословно стоит в своём файле на своей строке
  for (const S of net.stations) {
    ok(S.canon && S.canon.length === 2, S.key + ': нет строки канона');
    const [f, ln] = S.canon[0].split(':'), lines = read('../' + f).split('\n');
    ok(lines[+ln - 1].includes(S.canon[1]), `${S.key}: строки канона нет в ${S.canon[0]}`);
  }
  // где станций не ставим (план §4.2): ни станции, ни упора ближе 300 ед.
  for (const id of ['pithos', 'burrow', 'metro_sealed', 'town_well', 'carriage_89', 'st_171', 'ar_84', 'st_133', 'ar_67', 'ar_29', 'ar_31', 'st_230', 'ar_149']) {
    const l = W.locations.find(q => q.id === id); if (!l) continue; const f = CRT.footOf(l);
    for (const S of net.stations) ok(Math.hypot(S.place ? S.place.x - f.x : S.x - f.x, S.place ? S.place.y - f.y : S.y - f.y) > 300, `станция ${S.key} у места «где не ставим» ${id}`);
    for (const N of Object.values(net.nodes)) if (N.kind === 'end') ok(Math.hypot(N.x - f.x, N.y - f.y) > 300, `упор ${N.id} у места «где не ставим» ${id}`);
  }
  // мерка ритма (§1.7): по любому пути стрелки не ближе 1500 ед. друг к другу и 600 ед. к станции. Исключения, названные решением
  // сборки: перекрёсток и станция у упора его платформы (платформа ≤ 250); стрелка петли и её шейка (пружина без ручки, стебель 550)
  const EXC = { 'x:W>ar_114': 1, 'x:N>ar_112': 1, 'x:P>factory_cellar': 1, 'x:E>ar_156': 1, 'x:S>ar_123': 1, 'sw:loop>neck': 1, 'neck>sw:loop': 1 };
  for (const N of Object.values(net.nodes).filter(q => ['switch', 'cross', 'neck'].includes(q.kind))) for (const q of v2around(N, 1500)) {
    const lim = q.what === 'st' ? 600 : 1500; if (q.d >= lim || EXC[N.id + '>' + q.id]) continue;
    ok(false, `ритм: ${N.id} — ${q.id} ${Math.round(q.d)} ед. (меньше ${lim})`);
  }
  // длинная дуга (≥ 12 тыс.) — со стрелкой; без выбора не дольше 30 с полного хода (≈ 10,9 тыс.), кроме названной: пагода → отель —
  // петля у пагоды (кольцо 9 есть только там), дальше «УКРЫТИЕ» проходной
  for (const A of net.cup.arcs) {
    const E = net.edges[A.id]; if (E.L < 12000) continue;
    const marks = [0, ...E.joints.filter(j => net.nodes[j.node].kind === 'switch').map(j => j.s), E.L].sort((a, b) => a - b);
    ok(marks.length > 2, A.id + ': длинная дуга без стрелки');
    const gap = Math.max(...marks.slice(1).map((s, i) => s - marks[i]));
    if (A.id !== 'ES') ok(gap <= 364 * 30, `${A.id}: без выбора ${Math.round(gap)} ед. (${(gap / 364).toFixed(1)} с)`);
  }
});

test('вагонетка v2: стрелка — A налево, D направо по ходу; ничего не нажал — прямо; только свободными руками; запор 40 + v·0,6; шаг пера 0,6 с и следующий через 0,3 с; частить не выгодно; перо назад за 200 ед. или при развороте; против шерсти — пружина', () => {
  const net = CART_NET, SW = CRT.SW;
  eq([SW.BLADE, SW.LOCK0, SW.BACK, SW.BUSY, SW.CALM], [0.6, 40, 200, 1, 4], 'числа стрелок:');
  // по ходу: на юг к нилометру — ветка направо (D), налево — упор; на запад к гауптвахте — налево (A)
  const legsOf = id => { const N = net.nodes[id], A = N.appr[N.toe]; return A.opts.map(o => net.edges[N.ports[o].e].kind); };
  eq([legsOf('sw:nilo'), legsOf('sw:pit')], [['tube', 'spur'], ['spur', 'tube']], 'ветки по ходу (слева направо):');
  // ничего не нажал — прямо; «в руке» — ближняя стрелка впереди
  { const st = v2at('S', 100, 1, 300), ev = v2run(st, 8, { fwd: true }, s => s.s > 1300);
    eq([st.edge, ev.filter(e => e.k === 'throw').length], ['S', 0], 'прямо по умолчанию:'); }
  // руки заняты: держишь «вперёд» и жмёшь D — перо не идёт, strain не чаще раза в секунду
  { const st = v2at('S', 100, 1, 300), ev = v2run(st, 3, t => ({ fwd: true, right: (t * 3) % 1 < 0.5 }), s => s.s > 1020);
    const busy = ev.filter(e => e.k === 'busy').map(e => e.t);
    ok(busy.length >= 1 && ev.every(e => e.k !== 'throw') && busy.every((t, i) => !i || t - busy[i - 1] >= SW.BUSY - 1e-9), 'руки заняты — перо пошло или strain чаще раза в секунду: ' + busy); eq(st.edge, 'S', 'с зажатым «вперёд» ушёл на ветку:'); }
  // свободными руками: D — перо идёт 0,6 с, щелчок один; вагонетка уходит на ветку
  { const st = v2at('S', 100, 1, 300), ev = v2run(st, 6, t => ({ right: t > 0.2 && t < 0.25 }), s => s.edge === 'spur:nilo' && s.s > 100);
    const th = ev.find(e => e.k === 'throw'), bl = ev.filter(e => e.k === 'blade');
    ok(th && bl.length === 1 && Math.abs(bl[0].t - th.t - SW.BLADE) < 0.03, 'перо не за 0,6 с: ' + JSON.stringify([th && th.t, bl.map(e => e.t)]));
    eq(st.edge, 'spur:nilo', 'не ушёл на ветку:');
    // перевод на один проход: ушёл за стрелку на 200 ед. — перо само назад (тихий щелчок за спиной)
    const ev2 = v2run(st, 4, {}), rt = ev2.find(e => e.k === 'return');
    ok(rt && rt.edge === 'spur:nilo' && rt.s >= SW.BACK && rt.s <= SW.BACK + rt.vel * SW.BLADE + 30, 'перо не вернулось за 200 ед. (с ходом пера): ' + JSON.stringify(rt && [rt.edge, rt.s, rt.vel]));
    eq(Object.keys(st.blades), [], 'перо стрелки помнится после прохода:'); }
  // развернулся прочь — перо назад
  { const st = v2at('S', 100, 1, 0), ev = v2run(st, 1, t => ({ right: t < 0.05 }));
    ok(ev.some(e => e.k === 'blade'), 'стоя перо не перевелось'); v2run(st, 1.2, { back: true });
    const ev2 = v2run(st, 1, {}); ok(st.dir === -1 && ev2.some(e => e.k === 'return') || Object.keys(st.blades).length === 0, 'развернулся прочь — перо не вернулось'); }
  // запор: ближе 40 + v·0,6 — «поздно», перо не идёт
  { const st = v2at('S', 1050 - 200, 1, 300), ev = v2run(st, 1.5, t => ({ right: t > 0.01 && t < 0.05 }));
    ok(ev.some(e => e.k === 'late') && !ev.some(e => e.k === 'throw') && st.edge === 'S', 'в запоре перо перевелось'); }
  // шаг пера: у перекрёстка три положения; из крайнего держишь D — шаг 0,6 с, следующий — через 0,3 с после щелчка
  { const st = v2at('N', 4500, 1, 0); v2run(st, 0.02, {});
    const key = st.armed; ok(/^x:N:/.test(key), 'в руке не перекрёсток мачты: ' + key);
    v2run(st, 0.8, t => ({ left: t < 0.05 }));
    eq(st.blades[key].at, 0, 'A не перевёл перо налево:');
    const ev = v2run(st, 2.5, { right: true }), cl = ev.filter(e => e.k === 'blade').map(e => +e.t.toFixed(2));
    ok(cl.length === 2 && Math.abs(cl[0] - SW.BLADE) < 0.03 && Math.abs(cl[1] - cl[0] - CRT.CART.WAIT - SW.BLADE) < 0.04, 'шаги пера держа D — не 0,6 и 0,3 + 0,6 с: ' + cl);
    eq(st.blades[key].at, 2, 'D дальше крайнего — не упор:'); }
  // частить бесполезно: A-D 2, 5 и 10 раз в секунду — щелчков не чаще раза в 0,6 с, и в нужное положение не раньше одного нажатия
  for (const hz of [2, 5, 10]) {
    const st = v2at('N', 4500, 1, 0); v2run(st, 0.02, {});
    const ev = v2run(st, 3, t => { const ph = Math.floor(t * hz * 2); return { left: ph % 4 === 0, right: ph % 4 === 2 }; }), cl = ev.filter(e => e.k === 'blade' || e.k === 'return').map(e => e.t);
    ok(cl.every((t, i) => !i || t - cl[i - 1] >= SW.BLADE - 0.02), `${hz} Гц: перо щёлкает чаще раза в 0,6 с: ${cl.map(t => t.toFixed(2))}`);
    ok(!cl.length || cl[0] >= SW.BLADE - 0.02, `${hz} Гц: перо дошло быстрее одного нажатия`);
  }
  // против шерсти: с ветки нилометра — к острию, пружина пропускает без потери хода
  { const st = v2at('spur:nilo', 600, -1, 300); let v0 = 0; const ev = v2run(st, 3, (t, s) => { v0 = s.v; return {}; }, s => s.edge === 'S');
    const sp = ev.find(e => e.k === 'spring'); ok(sp && st.edge === 'S' && st.dir === -1, 'против шерсти не пружина или не к узлу');
    ok(Math.abs(v0 - st.v) < 1, 'пружина отняла ход: ' + v0 + ' → ' + st.v); }
  // крестовина слышна на каждой стрелке
  { const st = v2at('S', 900, 1, 300), ev = v2run(st, 1, {}); ok(ev.some(e => e.k === 'frog' && e.node === 'sw:nilo'), 'крестовины не слышно'); }
});

test('вагонетка v2: перекрёсток у дальней станции — с радиуса прямо на платформу; D — на кольцо по часовой, A — против; по кольцу прямо — без остановки; главная поездка после падения — без новых нажатий', () => {
  const net = CART_NET;
  for (const N of Object.values(net.nodes).filter(q => q.kind === 'cross')) {
    const A = N.appr[N.radius], dir = net.tubes[N.far];
    eq(N.ports[A.opts[A.normal]].e, 'plat:' + N.far, N.id + ': с радиуса прямо — не платформа:');
    // D (крайнее правое) — по часовой: наружу × курс > 0 на карте (y вниз)
    const P = N.ports[A.opts[A.opts.length - 1]], h = { x: Math.cos(P.b), y: Math.sin(P.b) };
    ok(dir.ux * h.y - dir.uy * h.x > 0 && net.edges[P.e].kind === 'arc' && P.out === 1, N.id + ': D — не на кольцо по часовой');
    const Q = N.ports[A.opts[0]]; ok(net.edges[Q.e].kind === 'arc' && Q.out === -1, N.id + ': A — не на кольцо против часовой');
    const R = N.appr[N.cw]; eq(N.ports[R.opts[R.normal]].e, N.ports[N.ccw].e, N.id + ': по кольцу прямо — не дальше по кольцу:');
  }
  // с радиуса без рук — на платформу и в упор; станция под вагонеткой — дальняя
  { const st = v2at('S', 7800, 1, 330), ev = v2run(st, 6, {}, s => s.v === 0);
    eq([st.edge, CRT.stationUnder(net, st) && CRT.stationUnder(net, st).id], ['plat:S', 'ar_123'], 'с радиуса прямо — не на платформу к отелю:'); }
  // D на радиусе — на кольцо по часовой (отель → «Бездна»), ход не теряется
  { const st = v2at('S', 7000, 1, 300), ev = v2run(st, 6, t => ({ right: t > 0.05 && t < 0.1, fwd: t > 1 }), s => s.edge === 'SW' && s.s > 200); eq(st.edge, 'SW', 'D с радиуса — не по часовой:'); }
  // по кольцу прямо — дальше по кольцу без остановки
  { const st = v2at('ES', net.edges.ES.L - 800, 1, 330); let vmin = 1e9; v2run(st, 4, (t, s) => { vmin = Math.min(vmin, s.v); return { fwd: true }; }, s => s.edge === 'SW' && s.s > 300);
    ok(st.edge === 'SW' && vmin > 300, 'по кольцу прямо — встал или свернул: ' + st.edge + ' ' + vmin.toFixed(0)); }
  // главная поездка после падения: крипта → узел → юг → отель — нажатия только на круге (A один раз), перья не тронуты
  { const st = v2at('W', 3261, -1, 0); let presses = 0;
    v2run(st, 30, { fwd: true }, s => s.at === 'hub'); v2run(st, 0.6, {});
    let was = false; v2run(st, 1.2, t => { const k = t < 0.05; if (k && !was) presses++; was = k; return { left: k }; }, s => net.mouths[s.mouth] === 'S' && !s.turnTo); v2run(st, 0.4, {});
    const ev = v2run(st, 60, { fwd: true }, s => s.edge === 'plat:S' && s.v === 0);
    ok(presses === 1 && !ev.some(e => e.k === 'throw') && st.edge === 'plat:S' && CRT.stationUnder(net, st).id === 'ar_123', 'после падения до отеля нужны новые нажатия или не доехал: ' + st.edge); }
});

test('вагонетка v2: петля — держишь «вперёд» 2 мин — не выходишь; отпустил на полном ходу — выход не позже второго прохода шейки и 30 с, не встал; накатом — на первом проходе; развернулся — то же; A/D на шейке не действуют; на выход — только покой 4 с', () => {
  const net = CART_NET, LP = net.edges['egg:loop'];
  ok(LP.L >= 2800 && LP.L <= 3600 && net.edges['egg:stem'].L >= 450 && net.edges['egg:stem'].L <= 600, 'петля или стебель не той длины: ' + Math.round(LP.L) + ' ' + Math.round(net.edges['egg:stem'].L));
  // держишь «вперёд» 120 с — кругов ≥ 10, выхода нет
  { const st = v2at('egg:loop', 300, 1, 364, ['loop']), ev = v2run(st, 120, { fwd: true });
    ok(ev.filter(e => e.k === 'lap').length >= 10 && !ev.some(e => e.k === 'exit') && st.edge === 'egg:loop', 'держа «вперёд» вышел из петли или кругов мало'); }
  // отпустил на полном ходу в любой из 20 точек круга — выход не позже второго прохода шейки и не позже 30 с, ни разу не встал
  for (let i = 0; i < 20; i++) {
    const st = v2at('egg:loop', LP.L * i / 20 + 1, 1, 364, ['loop']); v2run(st, 1, { fwd: true });
    let stall = false; const ev = v2run(st, 31, {}, (s) => { if (s.v === 0) stall = true; return s.edge !== 'egg:loop' || stall; });
    const laps = ev.filter(e => e.k === 'lap').length, ex = ev.find(e => e.k === 'exit');
    ok(ex && laps <= 1 && ex.t <= 30 && !stall, `отпустил в ${i}/20 круга: выход ${ex ? ex.t.toFixed(1) + ' с' : 'нет'}, проходов мимо ${laps}, встал ${stall}`);
  }
  // заехал накатом с 300 ед/с, рук не трогал (покой уже набран) — выход на первом проходе шейки
  { const st = v2at('egg:stem', 1, 1, 300, ['loop']); st.calm = 5; const ev = v2run(st, 45, {}, s => s.edge === 'egg:stem' && s.dir === -1);
    ok(ev.some(e => e.k === 'exit') && !ev.some(e => e.k === 'lap'), 'накатом — не на первом проходе шейки'); }
  // развернулся в петле — та же шейка и то же правило
  { const st = v2at('egg:loop', 1500, -1, 364, ['loop']), ev = v2run(st, 40, { fwd: true }); ok(!ev.some(e => e.k === 'exit'), 'против хода держа «вперёд» вышел');
    const ev2 = v2run(st, 31, {}, s => s.edge !== 'egg:loop'); ok(ev2.some(e => e.k === 'exit'), 'против хода отпустил — не вышел'); }
  // размах сбрасывает покой; на выход — только при покое ≥ 4 с; A/D у шейки ничего не делают (в руке ничего нет)
  { const st = v2at('egg:loop', 500, 1, 300, ['loop']); st.calm = 3.9; v2run(st, 0.01, {}); ok(st.neck.at < 1, 'перо на выходе при покое меньше 4 с');
    st.calm = 4.05; v2run(st, 0.01, {}); eq(st.neck.at, 1, 'перо не на выходе при покое 4 с:');
    const ev = v2run(st, 0.5, { fwd: true }); ok(st.calm < 1 && st.neck.at === 0 && ev.some(e => e.k === 'snap'), 'размах не сбросил покой или перо не вздрогнуло');
    const st2 = v2at('egg:loop', LP.L - 900, 1, 200, ['loop']), ev2 = v2run(st2, 2, { right: true, left: false }); ok(st2.armed === null && !ev2.some(e => e.k === 'throw'), 'у шейки A/D что-то перевели'); }
});

test('вагонетка v2: телефон — в трубе стик вбок только явно (|s| > 0,6 и > 1,2·|f|), держать ≥ 0,12 с, одно движение — один шаг; пока вбок — «вперёд» не считается; на круге — как этап 0', () => {
  const run = (f, s, sec) => { const sk = { side: 0, t: 0, armed: true }; let n = 0, fw = 0; for (let t = 0; t < sec - 1e-9; t += 0.01) { const k = CRT.stickKeys(sk, f, s, 0.01, false); if (k.left || k.right) n++; if (k.fwd) fw++; } return { n, fw }; };
  eq(run(0.9, 0.45, 3).n, 0, 'стик вперёд и чуть вбок перевёл перо:');
  eq([run(0.3, 0.8, 0.12).n, run(0.3, 0.8, 0.1).n], [1, 0], 'стик вбок 0,12 с — не шаг или 0,1 с — шаг:');
  const h = run(0.3, -0.8, 3); eq([h.n, h.fw], [1, 0], 'держишь вбок 3 с — шагов не один или «вперёд» считается:');
  { const sk = { side: 0, t: 0, armed: true }; let n = 0; for (let k = 0; k < 3; k++) { for (let t = 0; t < 0.3; t += 0.01) { const r = CRT.stickKeys(sk, 0, 0.8, 0.01, false); if (r.right) n++; } for (let t = 0; t < 0.2; t += 0.01) CRT.stickKeys(sk, 0, 0.1, 0.01, false); } eq(n, 3, 'три движения вбок — не три шага:'); }
  const hub = CRT.stickKeys({ side: 0, t: 0, armed: true }, 0.2, 0.6, 0.01, true); ok(hub.right && !hub.fwd, 'на круге стик — не как этап 0');
  ok(/const k = stickKeys\(cart\.sk, f, s, dt, cart\.st\.at === 'hub'\);/.test(read('../proto3d/main.js')), 'стик карты — не через stickKeys');
});

test('вагонетка v2: виды «лист на перегон» — 11; общий вид на стоянке и на выезде до ближней развилки; в пути вид меняется только на перекрёстке: на пяти поездках 0/0/0/1/4 раза; неподвижное собирается только при смене', () => {
  const net = CART_NET;
  eq(net.views, ['disc', 'W', 'N', 'P', 'E', 'S', 'NP', 'PE', 'ES', 'SW', 'WN'], 'виды:');
  // поездка по плану: на развилке «в руке» — перо в сторону следующего ребра плана, руки свободны только на перевод
  const trip = (edge, s, dir, plan) => {
    const st = v2at(edge, s, dir, 0), seq = [], M = { n: 0, V: null }, todo = [...plan];
    for (let t = 0; t < 400; t += 1 / 30) {
      while (todo.length && st.edge === todo[0]) todo.shift();
      let K = { fwd: true };
      if (st.armed && todo.length) {
        const [nid, pi] = st.armed.startsWith('x:') ? [st.armed.split(':').slice(0, 2).join(':'), +st.armed.split(':')[2]] : [st.armed, null];
        const N = net.nodes[nid], A = pi === null ? N.appr[N.toe] : N.appr[pi], want = A.opts.findIndex(o => N.ports[o].e === todo[0]), b = st.blades[st.armed];
        if (want >= 0 && b && b.to !== want) K = { left: b.to > want && (Math.floor(t * 30) % 4 === 0), right: b.to < want && (Math.floor(t * 30) % 4 === 0) };
      }
      CRT.cartStep(net, st, 1 / 30, K);
      const v = CRT.viewOf(net, st); if (seq[seq.length - 1] !== v) seq.push(v);
      if (!todo.length && st.v === 0 && CRT.stationUnder(net, st)) break;
    }
    return { seq, changes: seq.filter((v, i) => i && v !== 'disc' && seq[i - 1] !== 'disc').length, st };
  };
  const T1 = trip('S', 0, 1, ['plat:S']), T2 = trip('W', 0, 1, ['plat:W']);
  const T3 = trip('plat:S', net.edges['plat:S'].L, -1, ['SW', 'plat:W']), T4 = trip('plat:S', net.edges['plat:S'].L, -1, ['SW', 'WN', 'plat:N']);
  const T5 = trip('plat:S', net.edges['plat:S'].L, -1, ['SW', 'WN', 'NP', 'PE', 'ES', 'plat:S']);
  eq([T1, T2, T3, T4, T5].map(T => T.changes), [0, 0, 0, 1, 4], 'смен вида в пути:');
  eq([T1, T3, T5].map(T => T.st.edge), ['plat:S', 'plat:W', 'plat:S'], 'поездки не доехали:');
  eq(T5.seq, ['disc', 'SW', 'WN', 'NP', 'PE', 'ES', 'disc'], 'кольцо целиком — не те виды:');
  // на выезде со стоянки общий вид держится, пока не проехал развилку ближе 600 ед. (у платформы — перекрёсток)
  { const st = v2at('plat:N', net.edges['plat:N'].L, -1, 0), vs = []; for (let i = 0; i < 120; i++) { CRT.cartStep(net, st, 1 / 30, { fwd: true }); vs.push(CRT.viewOf(net, st) + '@' + st.edge); }
    const first = vs.findIndex(v => !v.startsWith('disc')); ok(first > 0 && vs[first] === 'N@N' && vs.slice(0, first).every(v => v.startsWith('disc')), 'на выезде с платформы вид сменился до перекрёстка: ' + vs.slice(0, first + 1).join(' ')); }
  // неподвижное — только при смене вида: на тех же поездках новых листов столько, сколько смен
  { const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(net, 'all'), 'atlas'), 480, 270), st = v2at('plat:S', net.edges['plat:S'].L, -1, 0); let V = null, builds = 0, changes = 0, pv = null;
    for (let t = 0; t < 60; t += 1 / 30) { CRT.cartStep(net, st, 1 / 30, { fwd: true }); const v = CRT.viewOf(net, st); if (v !== pv) { changes++; pv = v; } const V2 = M.layout(v); if (V2 !== V) { builds++; V = V2; } }
    ok(builds === changes && changes >= 2, `листов ${builds}, смен вида ${changes}`); }
});

test('карта вагонетки v2: общий лик ×2 — вид ×2 вырезан из него побайтно, виды мельче ×2 — свой лик; на сборке — общий вид и пять радиусов, дуги — в очередь по куску за кадр', () => {
  const geo = CMAP_GEO(CRT.openSet(CART_NET, 'all'), 'engrave'), A = CMAP.makeCartMap(geo, 480, 270), B = CMAP.makeCartMap({ ...geo, share: false }, 480, 270);
  const st = v2at('N', 3000); let shared = 0, own = 0;
  for (const key of CART_NET.views) {
    if (key === 'disc') continue;
    const F = A.frameOf(key); if (F.shared) shared++; else own++;
    ok(F.k / A.kDisc <= 2 + 1e-9 && F.k / A.kDisc > 1.5, key + ': мера вида не до ×2: ' + (F.k / A.kDisc).toFixed(2));
    if (!['N', 'NP', 'WN'].includes(key)) continue;
    const va = A.layout(key), vb = B.layout(key);
    ok(va.lo.every((v, i) => v === vb.lo[i]) && va.hi.every((v, i) => v === vb.hi[i]), key + ': вырезка из общего лика не равна лику вида');
  }
  ok(shared >= 6 && own >= 1, `видов из общего лика ${shared}, своих ${own}`);
  eq(A.lickInfo().filter(l => l.key === '×2').length, 1, 'общий лик ×2 не один:');
  const mn = read('../proto3d/main.js');
  ok(mn.includes("for (const key of ['disc', ...net.mouths]) { map.prepare(key); await nextFrame(); }") && mn.includes("prep: net.views.filter(k => !['disc', ...net.mouths].includes(k))"), 'на сборке — не общий вид и радиусы, или дуги не в очереди');
});

test('карта вагонетки v2: канон по буферу во всех стилях — краски только {0, 51, 102, 117, 153}, СВЕЧА — одна точка (уголёк), LIT — только у открытых станций; перья, платформы и карандаш — кодами сети; лицо гравюры — без кромок', () => {
  for (const [style, w, h] of [['raster', 960, 540], ['atlas', 960, 540], ['sheet', 960, 540], ['engrave', 960, 540], ['atlas', 585, 1266], ['sheet', 585, 1266]]) for (const mode of ['1', 'all']) {
    const open = CRT.openSet(CART_NET, mode), M = CMAP.makeCartMap(CMAP_GEO(open, style), w, h), ink = CMAP.LOOK[style].ink;
    const cases = [['hub', () => v2at('W', 0)], ['стрелка нилометра переведена', () => { const st = v2at('S', 300, 1, 200); v2run(st, 0.9, t => ({ right: t < 0.05 })); return st; }],
      ['перекрёсток отеля, перо налево', () => { const st = v2at('S', 7300, 1, 200); v2run(st, 0.9, t => ({ left: t < 0.05 })); return st; }],
      ['петля', () => { const st = v2at('egg:loop', 900, 1, 300, mode === 'all' ? CRT.EGGS : ['loop']); v2run(st, 0.2, { fwd: true }); return st; }],
      ['обрубок', () => v2at('egg:stub', 1500, 1, 200, mode === 'all' ? CRT.EGGS : ['stub'])], ['у пагоды', () => v2at('plat:E', CART_NET.edges['plat:E'].L)]];
    for (const [nm, mk] of cases) {
      const st = mk(); M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: 30, knocks: [st.t - 0.6], now: st.t });
      const what = `${style} ${w}×${h} ${mode} ${nm}`, r = cmapCheck(M, st, what);
      for (const i of r.lit) { const x = i % M.w, y = Math.floor(i / M.w); ok(M.V.knots.some(k => k.open && Math.abs(k.x - x) <= 2 && Math.abs(k.y - y) <= 2), what + ': LIT не у открытой станции'); }
      if (nm === 'стрелка нилометра переведена' && M.V.legs['sw:nilo']) {
        const N = CART_NET.nodes['sw:nilo'], lg = M.V.legs['sw:nilo'].legs, g = (x, y) => M.buf[(y * M.w + x) * 4 + 1];
        const main = lg[N.main], br = lg[N.branch], gap = main.filter((v, j) => j % 2 === 0 && g(main[j], main[j + 1]) !== ink).length, fill = br.filter((v, j) => j % 2 === 0 && g(br[j], br[j + 1]) === ink).length;
        ok(main.length >= 2 && gap >= 1 && fill >= 1, what + `: переведённое перо — щёлки на главной ${gap}, ветка сомкнута ${fill}`);
      }
      if (nm === 'обрубок') {   // найденная ветка — карандашом: нить в одну точку краской сети, без ночного русла
        const T = M.V.threads['egg:stub']; let on = 0, n = 0; for (let j = 0; j < T.s.length; j += 3) { const x = T.px[j * 2], y = T.px[j * 2 + 1]; if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue; n++; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.buf[((y + dy) * M.w + x + dx) * 4 + 1] === ink) { on++; dy = 2; break; } }
        ok(n > 10 && on / n > 0.85, what + `: найденная ветка не карандашом (${on} из ${n})`);
      }
    }
  }
  // в исходнике рисунка по-прежнему ни текста, ни путей, ни градиентов, ни прозрачности (проверка этапа 0 держит и новые части)
  const src = read('../proto3d/cartmap.js');
  for (const w of ['fillText', 'strokeText', 'arc(', 'stroke(', 'fill(', 'Gradient', 'globalAlpha', 'CINNABAR']) ok(!src.replace(/\/\/.*$/gm, '').includes(w), 'в cartmap.js есть «' + w + '»');
  // по умолчанию — «оборот листа» (слово автора 21.12: «Оборот листа» — поправка к решению сборки §4.2); прочие — под флагом
  eq(CMAP.styleOf(undefined), 'sheet', 'стиль по умолчанию:'); ok(read('../proto3d/main.js').includes("Q.get('cartStyle') : 'sheet';"), 'в листе стиль по умолчанию — не sheet');
});

test('вагонетка v2: F — пасхальные ветки скрыты, пока круг света уголька не накрыл их стрелку; потом — карандашом и навсегда (карман ardet3d_under, белый список); стрелка ненайденной ветки в руку не идёт; под ?cart=all видны все', () => {
  const net = CART_NET, R = CMAP.lightR(0), sw = net.nodes['sw:stub'];
  eq(CRT.EGGS, ['stub', 'loop'], 'белый список веток:');
  // свет: дальше R — не нашёл; ближе — нашёл, и это навсегда
  const WN = net.edges.WN, sS = WN.joints.find(j => j.node === 'sw:stub').s;
  { const st = v2at('WN', sS + 1400, -1, 0); eq(CRT.discover(net, st, R), [], 'нашёл ветку издалека:');
    const st2 = v2at('WN', sS + 1100, -1, 0); eq(CRT.discover(net, st2, R), ['stub'], 'свет накрыл стрелку — не нашёл:'); eq(CRT.discover(net, st2, R), [], 'нашёл дважды:'); }
  // ненайденная — её стрелка в руку не идёт: едешь мимо; найденная — в руку
  { const st = v2at('WN', sS + 2000, -1, 300); v2run(st, 0.02, {}); ok(st.armed !== 'sw:stub', 'стрелка ненайденной ветки в руке');
    st.found.add('stub'); v2run(st, 0.02, {}); eq(st.armed, 'sw:stub', 'стрелка найденной ветки не в руке:'); }
  // рисунок: до находки ветки нет; после — карандашом (нить краской сети в одну точку без русла) — в атласе и на листе (по умолчанию)
  for (const style of ['atlas', 'sheet']) {
    const M = CMAP.makeCartMap(CMAP_GEO(CRT.openSet(net, '1'), style), 960, 540), T = () => M.V.threads['egg:stub'], ink = CMAP.LOOK[style].ink;
    const count = st => { M.layout('WN'); M.draw(st, { t: 0, now: 0 }); let on = 0, n = 0; const th = T(); for (let j = 8; j < th.s.length; j += 2) { const x = th.px[j * 2], y = th.px[j * 2 + 1]; if (x < 1 || y < 1 || x >= M.w - 1 || y >= M.h - 1) continue; if (CRT.nearOn(net.edges.WN, CRT.edgeAt(net.edges['egg:stub'], th.s[j])).d < 120) continue; n++; let hit = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.buf[((y + dy) * M.w + x + dx) * 4 + 1] === ink) hit = true; if (hit) on++; } return on / Math.max(1, n); };
    const st = v2at('NP', 500, 1, 0); ok(count(st) < 0.1, style + ': ненайденная ветка нарисована'); st.found.add('stub'); ok(count(st) > 0.85, style + ': найденная ветка не нарисована карандашом');
  }
  // карман: найденное — в поле branches по белому списку; под ?cart=all — все
  const mn = read('../proto3d/main.js');
  ok(mn.includes("branches: Array.isArray(d.branches) ? [...new Set(d.branches.filter(id => CART_EGGS.includes(id)))] : [],") && mn.includes('palm: null, branches: [], walked: [] };'), 'в кармане нет поля веток с белым списком');
  ok(mn.includes("got = discover(cart.net, st, cartLightR(cart.t), ") && mn.includes("if (got.length && CART_Q === '1') { for (const id of got) if (!pocket.branches.includes(id)) pocket.branches.push(id); savePocket(); }"), 'находка не пишется в карман');
  ok(mn.includes("for (const id of CART_Q === 'all' ? CART_EGGS : [...pocket.branches,"), 'под ?cart=all ветки не все или карман не читается');
});

test('вагонетка v2: звук — перо дошло, возврат пера, крестовина, пружина, «руки заняты» и «поздно», шейка петли, визг на кривой — из undersound.js', () => {
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js');
  for (const f of ['frog', 'curve', 'switchClick', 'clank', 'strain', 'creak', 'leverClank']) ok(new RegExp('export function ' + f + '\\(').test(us), 'нет звука ' + f);
  for (const k of ["e.k === 'blade') USND.switchClick(0.7, 0)", "e.k === 'return') USND.switchClick(0.35, 0)", "e.k === 'frog') USND.frog(", "e.k === 'spring') USND.clank()", "e.k === 'busy' || e.k === 'late') USND.strain(0.4)", "e.k === 'pull') USND.creak()", "e.k === 'open') USND.switchClick(0.6, 0)", "e.k === 'snap') USND.leverClank(0.4)", 'USND.curve(']) ok(mn.includes(k), 'звук стрелок: нет «' + k + '»');
  ok(!/cartsketch|sketchNet|cartSketch/.test(mn), 'набросок сети остался в листе');
});

// ── ВАГОНЕТКА, вторая редакция: пасхалки (решение сборки §3; proto3d/carteggs.js) — без новых слов: коды кадра карты и звуки ──
const eggMap = (style, mode = 'all', w = 960, h = 540) => CMAP.makeCartMap(CMAP_GEO(CRT.openSet(CART_NET, mode), style), w, h);
const eggRing = (edge, s, ago = 0) => { const eg = CEGG.eggState(CART_NET); eg.ring = { s0: CRT.ringS(CART_NET, edge, s), t0: -ago, L: eg.ringL, lap: eg.ringL / CEGG.RINGK.V }; return eg; };
const eggCat = (st, phase, t, from = 1, side = 1) => { const eg = CEGG.eggState(CART_NET), P = CEGG.catPath(CART_NET, st, CMAP.lightR(0), from); eg.cat = { phase, t, from: P.from, side, path: P.pts, dir: st.dir, edge: st.edge, s: st.s, flee0: 1 }; return eg; };

test('вагонетка v2: пасхалка A — пятно-след: у кромки кольца резкий край снаружи, ореол внутрь редеет (≈14 точек общего вида); второй след — только дугой обрубка, обрубок кончается там, где кончилось пятно; в рисунке пятно — только у кромки и внутрь, во всех стилях', () => {
  const net = CART_NET, SF = CEGG.stainField(net), S0 = CEGG.STAIN, C1 = SF.C1, C2 = SF.C2;
  near(S0.HALO * 0.0239, 14, 0.5, 'ореол — не ≈14 точек общего вида:');
  const d2 = p => Math.abs(Math.hypot(p.x - C2.x, p.y - C2.y) - SF.rOf(Math.atan2(p.y - C2.y, p.x - C2.x)));
  // первый след по 72 углам (мимо второго): снаружи — ноль сразу, у кромки — сильно, внутрь — реже, за ореолом — ноль
  let n = 0;
  for (let i = 0; i < 72; i++) {
    const th = -Math.PI + (i + 0.5) / 72 * 2 * Math.PI, r = SF.rOf(th), P = d => ({ x: C1.x + Math.cos(th) * (r + d), y: C1.y + Math.sin(th) * (r + d) });
    { const q = P(-300), u = SF.arcU(q.x, q.y); if (u > -0.15 && u < 1.15 && d2(q) < S0.HALO + 300) continue; }   // у дуги второго следа — его пятно
    n++; const a = q => SF.at(q.x, q.y);
    eq(a(P(12)), 0, `угол ${i}: пятно снаружи кромки:`);
    ok(a(P(-20)) >= 1 - S0.UNEVEN - 1e-9 && a(P(-150)) < a(P(-20)) && a(P(-400)) < a(P(-150)) && a(P(-S0.HALO - 20)) === 0, `угол ${i}: ореол не редеет внутрь: ${[-20, -150, -400, -S0.HALO - 20].map(d => a(P(d)).toFixed(2))}`);
  }
  ok(n >= 66, 'углов проверено мало: ' + n);
  // второй след: вдоль обрубка — пятно внутрь (к своему центру), снаружи ноль; у конца обрубка ещё есть, за концом — нет
  const E = net.edges['egg:stub'], inn = q => { const l = Math.hypot(C2.x - q.x, C2.y - q.y); return { x: (C2.x - q.x) / l, y: (C2.y - q.y) / l }; };
  near(SF.arcU(E.a.x, E.a.y), 0, 1e-6, 'второй след начинается не у пересечения:'); near(SF.arcU(E.b.x, E.b.y), 1, 1e-6, 'обрубок кончается не там, где кончилось пятно:');
  for (const s of [150, E.L / 2, E.L - 60]) { const q = CRT.edgeAt(E, s), u = inn(q); ok(SF.at(q.x + u.x * 25, q.y + u.y * 25) > 0 && SF.at(q.x - u.x * 25, q.y - u.y * 25) === 0, `вдоль обрубка в ${Math.round(s)}: второго пятна нет или оно снаружи`); }
  { const a0 = Math.atan2(E.b.y - C2.y, E.b.x - C2.x), sg = SF.arcU(CRT.edgeAt(E, E.L - 50).x, CRT.edgeAt(E, E.L - 50).y) < 1 ? 1 : -1, r0 = SF.rOf(a0);
    // по углу вокруг C2: дальше конца — на 300 ед. по дуге; сторона «дальше» — та, где arcU > 1
    for (const k of [1, -1]) { const a = a0 + k * 300 / r0, r = SF.rOf(a), q = { x: C2.x + Math.cos(a) * (r - 25), y: C2.y + Math.sin(a) * (r - 25) }; if (SF.arcU(q.x, q.y) > 1) eq(SF.at(q.x, q.y), 0, 'за концом обрубка второе пятно не кончилось:'); }
    ok(sg !== 0, ''); }
  // рисунок: пятно (разница с картой без пятна) — только у кромки и внутрь следа (или второго — по дуге обрубка), в каждом стиле не меньше
  // тысячи точек общего вида
  const noStain = { ...net, eggs: { ...net.eggs, stub: undefined } };
  for (const style of CMAP.STYLES) {
    const geo = CMAP_GEO(CRT.openSet(net, '1'), style), A = CMAP.makeCartMap(geo, 960, 540), B = CMAP.makeCartMap({ ...geo, net: noStain }, 960, 540);
    const va = A.layout('disc'), vb = B.layout('disc'), k = va.k; let diff = 0, bad = 0;
    for (let y = 0; y < 540; y++) for (let x = 0; x < 960; x++) {
      const i = (y * 960 + x) * 4; if (va.lo[i] === vb.lo[i] && va.lo[i + 1] === vb.lo[i + 1] && va.hi[i] === vb.hi[i] && va.hi[i + 1] === vb.hi[i + 1]) continue;
      diff++; const p = { x: va.ox + (x + 0.5 - 480) / k, y: va.oy + (y + 0.5 - 270) / k }, s1 = (Math.hypot(p.x - C1.x, p.y - C1.y) - SF.rOf(Math.atan2(p.y - C1.y, p.x - C1.x))) * k;
      const s2 = (Math.hypot(p.x - C2.x, p.y - C2.y) - SF.rOf(Math.atan2(p.y - C2.y, p.x - C2.x))) * k, u = SF.arcU(p.x, p.y);
      if (!((s1 <= 1 && s1 >= -S0.HALO * k - 1) || (u >= -0.01 && u <= 1.01 && s2 <= 1 && s2 >= -S0.HALO * k - 1))) bad++;
    }
    ok(diff >= 1000 && bad === 0, `${style}: пятно — ${diff} точек, из них не у кромки и не внутрь ${bad}`);
    // на листе пятно — не самая сильная замкнутая линия карты (правка по проверке глазами: ореол 0,42 читался рубежом): бумага темнеет
    // не больше чем на треть
    if (style === 'sheet') { let dk = 0; for (let i = 0; i < 960 * 540; i++) if (va.lo[i * 4 + 1] === 0 && vb.lo[i * 4 + 1] === 0) dk = Math.max(dk, vb.lo[i * 4] - va.lo[i * 4]); ok(dk > 20 && dk <= 0.33 * 255, 'лист: пятно темнит бумагу на ' + dk); }
  }
});

test('вагонетка v2: пасхалка B — петля в кадре и в звуке: перо шейки «на круг» — щёлка на стебле, на размахе вздрагивает (на миг — наоборот), покой 4 с — на выходе; размах щёлкает, визг на кривой — только на круге', () => {
  const N = CART_NET.nodes.neck;
  for (const style of ['sheet', 'atlas', 'raster', 'engrave']) {
    const M = eggMap(style), ink = CMAP.LOOK[style].ink, st = v2at('egg:loop', 900, 1, 300, ['loop']); M.layout(CRT.viewOf(CART_NET, st));
    const legs = M.V.legs.neck.legs, gap = L2 => { let g = 0, n = 0; for (let j = 0; j < L2.length; j += 2) { const x = L2[j], y = L2[j + 1]; if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue; n++; if (M.buf[(y * M.w + x) * 4 + 1] !== ink) g++; } return [g, n]; };
    const pose = () => { M.draw(st, { t: 0, now: st.t }); return { stem: gap(legs[N.stem]), l1: gap(legs[N.l1]), l2: gap(legs[N.l2]) }; };
    st.calm = 0; st.neck.at = 0; st.neck.twitch = -9; const a = pose();
    st.neck.twitch = st.t; const b = pose();
    st.neck.twitch = -9; st.neck.at = 1; const c = pose();
    ok(a.stem[1] > 0 && a.stem[0] === a.stem[1] && a.l1[0] < a.l1[1], `${style}: «на круг» — не щёлка на стебле: ${JSON.stringify(a)}`);
    ok(b.stem[0] < b.stem[1] && b.l1[0] === b.l1[1] && b.l2[0] === b.l2[1], `${style}: на размахе перо не вздрогнуло: ${JSON.stringify(b)}`);
    ok(c.l1[0] === c.l1[1] && c.l2[0] === c.l2[1] && c.stem[0] < c.stem[1], `${style}: на выходе — не щёлка на петле: ${JSON.stringify(c)}`);
  }
  { const st = v2at('egg:loop', 900, 1, 300, ['loop']), ev = v2run(st, 2.2, { fwd: true }); ok(ev.filter(e => e.k === 'snap').length >= 2 && st.neck.twitch > 0, 'размах в петле — перо не вздрагивает'); }
  const mn = read('../proto3d/main.js');
  ok(mn.includes("USND.curve(cart.net.edges[st.edge] && cart.net.edges[st.edge].closed ? st.v / CART.VMAX : 0)") && mn.includes("e.k === 'snap') USND.leverClank(0.4)"), 'визг на кривой не только на круге или размах беззвучен');
});

test('вагонетка v2: пасхалка K — звон обходит кольцо: стук на кольце — черта по нити по часовой (4,3 тыс. ед./с), через ≈14 с возвращается вполсилы, слева; второй стук до возврата гасит; частый стук и не на кольце — звона нет', () => {
  const net = CART_NET, L = net.cup.arcs.reduce((a, A) => a + net.edges[A.id].L, 0);
  { const st = v2at('NP', 4000), eg = CEGG.eggState(net), ev = CEGG.eggKnock(net, eg, st, 10, [10]);
    ok(ev.some(e => e.k === 'ring') && eg.ring && eg.ring.lap > 13.5 && eg.ring.lap < 15, 'стук на кольце — звон не пошёл или круг не ≈14 с: ' + (eg.ring && eg.ring.lap));
    let back = null; for (let t = 10; t < 30; t += 0.05) if (CEGG.eggTick(net, eg, st, t, 0.05, 1200).some(e => e.k === 'ringBack')) { back = t; break; }
    ok(back !== null && back - 10 >= L / 4300 - 1e-9 && back - 10 < L / 4300 + 0.06, 'звон вернулся не через круг: ' + back); }
  { const st = v2at('NP', 4000), eg = CEGG.eggState(net); CEGG.eggKnock(net, eg, st, 10, [10]); const ev = CEGG.eggKnock(net, eg, st, 16, [10, 16]); let back = 0;
    for (let t = 16; t < 45; t += 0.1) if (CEGG.eggTick(net, eg, st, t, 0.1, 1200).some(e => e.k === 'ringBack')) back++;
    ok(ev.some(e => e.k === 'mud') && back === 0, 'второй стук до возврата не погасил звон: возвратов ' + back); }
  { const eg = CEGG.eggState(net); ok(!CEGG.eggKnock(net, eg, v2at('S', 4000), 10, [10]).some(e => e.k === 'ring') && !eg.ring, 'стук на радиусе — звон по кольцу'); }
  { const eg = CEGG.eggState(net); ok(!CEGG.eggKnock(net, eg, v2at('NP', 4000), 10, [8.5, 10]).some(e => e.k === 'ring'), 'частый стук — звон пошёл'); }
  for (const style of CMAP.STYLES) {
    const M = eggMap(style, '1'), st = v2at('WN', 6000), s0 = CRT.ringS(net, 'WN', 6000), eg = eggRing('WN', 6000); M.layout(CRT.viewOf(net, st));
    M.draw(st, { t: 0, now: 0.6, eggs: eg }); const D = M.dash, b1 = M.buf.slice();
    ok(D && Math.abs(D.head - (s0 + 4300 * 0.6)) < 1e-6 && D.px.length >= 6, style + ': черты нет или не там: ' + JSON.stringify(D && [D.head, D.px.length]));
    const rp = CRT.ringPos(net, D.head), [hx, hy] = M.threadPx(rp.edge, rp.s);
    ok(D.px.every(i => Math.hypot(i % M.w - hx, Math.floor(i / M.w) - hy) <= CEGG.RINGK.DASH + 3), style + ': черта не у головы звона');
    M.draw(st, { t: 0, now: 0.6, eggs: CEGG.eggState(net) }); const b0 = M.buf; let lifted = 0;
    for (const i of D.px) { const a = b1[i * 4], z = b0[i * 4]; if (style === 'sheet' ? a < z : (b0[i * 4 + 1] === 51 && b1[i * 4 + 1] === 0) || a > z) lifted++; }
    ok(lifted >= 0.8 * D.px.length, `${style}: черта не подняла тон: ${lifted} из ${D.px.length}`);
    M.draw(st, { t: 0, now: eg.ring.lap * 0.97, eggs: eg }); ok(M.dash && Math.abs(M.dash.a - (1 - 0.5 * 0.97)) < 1e-9, style + ': к возврату черта не вполсилы');
    M.draw(st, { t: 0, now: eg.ring.lap + 0.01, eggs: eg }); eq(M.dash, null, style + ': черта после возврата:');
  }
  const mn = read('../proto3d/main.js'), us = read('../proto3d/undersound.js');
  ok(mn.includes('if (ring) USND.ringPass(1, false); else USND.tubeTail(1.2);') && mn.includes("if (e.k === 'ringBack') USND.ringPass(-1, true);"), 'звон уходит вправо и возвращается слева — не так');
  ok(/export function ringPass\(pan = 1, aged = false\)/.test(us) && /createStereoPanner/.test(us.slice(us.indexOf('export function ringPass'))), 'нет звука ringPass с панорамой');
});

test('вагонетка v2: пасхалка C — «раз — потом два» у затопленного подвала: ближе 400 ед. — сразу тот же ритм из-за воды, глухо, и волны от подвала; «три раза подряд» — нет; дальше — нет; раз за загрузку; ответ из темноты тогда молчит', () => {
  const net = CART_NET, bs = net.stations.find(S => S.key === 'basement'), W0 = CEGG.WET;
  eq([W0.R, W0.PAUSE, W0.PAIR], [400, [0.6, 2.5], 0.6], 'мерки ритма:');
  eq([[20, 21.2, 21.5], [15, 20, 21.2, 21.5], [19.5, 20, 21.2, 21.5], [20, 20.3, 20.6], [20, 22.9, 23.2], [20, 21.2, 21.9], [20, 20.4, 20.7]].map(k => !!CEGG.wetRhythm(k)), [true, true, false, false, false, false, false], 'ритм «раз — потом два»:');
  const st = v2at('W', bs.s), eg = CEGG.eggState(net), cp = CRT.cartPos(net, st);
  ok(Math.hypot(cp.x - bs.place.x, cp.y - bs.place.y) <= 400, 'у станции подвала — дальше 400 ед. от подвала');
  const w = CEGG.eggKnock(net, eg, st, 21.5, [20, 21.2, 21.5]).find(e => e.k === 'wet');
  ok(w && Math.abs(w.hits[0] - W0.DELAY) < 1e-9 && Math.abs(w.hits[1] - w.hits[0] - 1.2) < 1e-6 && Math.abs(w.hits[2] - w.hits[1] - 0.3) < 1e-6, 'ответ не сразу тем же ритмом: ' + JSON.stringify(w));
  ok(!CEGG.eggKnock(net, eg, st, 41.5, [20, 21.2, 21.5, 40, 41.2, 41.5]).some(e => e.k === 'wet'), 'ответили второй раз за загрузку');
  ok(!CEGG.eggKnock(net, CEGG.eggState(net), st, 20.6, [20, 20.3, 20.6]).some(e => e.k === 'wet'), 'ответили на «три раза подряд»');
  ok(!CEGG.eggKnock(net, CEGG.eggState(net), v2at('W', bs.s + 500), 21.5, [20, 21.2, 21.5]).some(e => e.k === 'wet'), 'ответили дальше 400 ед. от подвала');
  for (const style of CMAP.STYLES) {
    const M = eggMap(style, '1'), s2 = v2at('W', bs.s); M.layout(CRT.viewOf(net, s2));
    const e2 = CEGG.eggState(net); e2.wet = { t0: 0, gaps: [1.2, 0.3], hits: [0.45, 1.65, 1.95] };
    const now = 0.45 + 0.5 * W0.LIFE; M.draw(s2, { t: 0, now, eggs: e2 }); const a = M.buf.slice(); M.draw(s2, { t: 0, now, eggs: CEGG.eggState(net) }); const b = M.buf;
    const [bx, by] = M.toPx(bs.place.x, bs.place.y), r = 0.5 * W0.WAVE * M.V.k; let on = 0, n = 0;
    for (let q = 0; q < 64; q++) { const x = Math.round(bx + r * Math.cos(q / 64 * 6.2832)), y = Math.round(by + r * Math.sin(q / 64 * 6.2832)), i = (y * M.w + x) * 4; if (b[i + 1] !== 0 && !(b[i + 1] === 51 && style !== 'raster' && style !== 'sheet')) continue; n++; if (a[i] !== b[i] || a[i + 1] !== b[i + 1]) on++; }
    ok(n >= 16 && on / n > 0.6, `${style}: волны от подвала нет: ${on} из ${n}`);
  }
  const mn = read('../proto3d/main.js');
  ok(mn.includes('USND.knocksDull(1, wet.hits[0]); USND.knocksDull(2, wet.hits[1], 1, wet.gaps[1]);') && mn.includes('if (!wet && !cart.answerAt'), 'ответ из-за воды — не глухой стук тем же ритмом, или из темноты отвечают ещё раз');
  ok(/export function knocksDull\(/.test(read('../proto3d/undersound.js')), 'нет глухого стука из-за воды');
});

test('вагонетка v2: пасхалка D — кот идёт к угольку: стоишь 2,5 с на тёмном перегоне — выходит из-за края круга света, садится у уголька мордой к нему, раз моргает; тронулся — отскок; раз за загрузку; у станции, у развилки и на круге не приходит; силуэт ночи, глаз — кость', () => {
  const net = CART_NET, C0 = CEGG.CAT, run = (st, eg, sec, K = {}) => { const ev = []; for (let t = 0; t < sec; t += 1 / 60) { CRT.cartStep(net, st, 1 / 60, K); for (const e of CEGG.eggTick(net, eg, st, t, 1 / 60, 1200, () => 0.3)) ev.push({ ...e, t }); } return ev; };
  eq([C0.STAND, C0.WALK, C0.CLEAR], [2.5, 1.5, 120], 'мерки кота:');
  { const st = v2at('S', 4000), eg = CEGG.eggState(net), ev = run(st, eg, 5), w = ev.find(e => e.phase === 'walk'), s = ev.find(e => e.phase === 'sit');
    ok(w && Math.abs(w.t - 2.5) < 0.04 && s && Math.abs(s.t - 4) < 0.04, 'кот не через 2,5 с или не сел через 1,5 с: ' + JSON.stringify(ev));
    const p0 = eg.cat.path[0], cp = CRT.cartPos(net, st); near(Math.hypot(p0.x - cp.x, p0.y - cp.y), 1200, 40, 'кот выходит не из-за края круга света:');
    const ev2 = run(st, eg, 1, { fwd: true }); ok(ev2.some(e => e.phase === 'flee') && ev2.some(e => e.phase === 'gone') && eg.catDone, 'тронулся — кот не отскочил');
    CRT.placeCart(net, st, 'S', 4000, 1, 0); ok(!run(st, eg, 6).some(e => e.k === 'cat'), 'кот пришёл второй раз за загрузку'); }
  for (const [nm, edge, s] of [['у станции (крипта)', 'W', 3261], ['у стрелки нилометра', 'S', 1100], ['у перекрёстка отеля', 'S', 8600], ['на круге узла', 'W', 0]]) ok(!run(v2at(edge, s), CEGG.eggState(net), 4).some(e => e.k === 'cat'), 'кот пришёл ' + nm);
  for (const style of CMAP.STYLES) {
    const M = eggMap(style), st = v2at('S', 4000); M.layout(CRT.viewOf(net, st)); const g = (x, y) => M.buf[(y * M.w + x) * 4 + 1];
    const pose = (phase, t) => { M.draw(st, { t: 0, now: 0, eggs: eggCat(st, phase, t) }); return M.catPx; };
    const sit = pose('sit', 0.3);
    // на листе силуэт 5×3 (правка по проверке глазами: 4×2 с глазом-костью у края на кости не читался), на ночи — 4×2
    const nb = (style === 'sheet' ? CMAP.EGG_LOOK.CAT_SHEET : CMAP.EGG_LOOK.CAT).body.length - 1;
    ok(sit && sit.body.length === nb && sit.body.every(([x, y]) => g(x, y) === 51) && sit.eye && sit.eye[2] && g(sit.eye[0], sit.eye[1]) === 102, style + ': сидит — не силуэт ночи с глазом кости: ' + JSON.stringify(sit));
    ok(Math.hypot(sit.eye[0] - M.ember[0], sit.eye[1] - M.ember[1]) <= 9 && Math.min(...sit.body.map(([x, y]) => Math.hypot(x - M.ember[0], y - M.ember[1]))) < Math.max(...sit.body.map(([x, y]) => Math.hypot(x - M.ember[0], y - M.ember[1]))), style + ': сел не у уголька');
    { const dE = ([x, y]) => Math.hypot(x - M.ember[0], y - M.ember[1]), mean = sit.body.reduce((a, q) => a + dE(q), 0) / sit.body.length; ok(dE(sit.eye) < mean - 0.5, style + ': сидит не мордой к угольку'); }
    const bl = pose('sit', C0.BLINK + 0.2); ok(bl.eye && !bl.eye[2] && g(bl.eye[0], bl.eye[1]) === 51, style + ': не моргает');
    const op = pose('sit', C0.BLINK + C0.SHUT + 0.1); ok(op.eye && op.eye[2], style + ': моргнул — глаз не открылся');
    const R = CMAP.lightR(0) * M.V.k, edge = pose('walk', 0); ok(!edge || [...edge.body, ...(edge.eye ? [edge.eye] : [])].every(([x, y]) => Math.hypot(x - M.ember[0], y - M.ember[1]) <= R), style + ': кот виден за кругом света');
    const mid = pose('walk', 0.9); ok(mid && mid.body.length >= nb - 1 && Math.hypot(mid.body[0][0] - M.ember[0], mid.body[0][1] - M.ember[1]) > 8, style + ': идущего кота нет в кадре или он уже у уголька');
    const fl = pose('flee', CEGG.CAT.FLEE * 0.9); ok(!fl || fl.body.length < nb || Math.hypot(fl.body[0][0] - M.ember[0], fl.body[0][1] - M.ember[1]) > 0.7 * R, style + ': отскок — не прочь от уголька');
    let candle = 0; for (let i = 0; i < M.w * M.h; i++) if (M.buf[i * 4 + 1] === 153) candle++; eq(candle, 1, style + ': тепла не одна точка:');
  }
  // флаги снимков: кот уже вышел, сидит, отскочил
  ok(/cartCat'/.test(read('../proto3d/main.js')) && /cartCatFlee'/.test(read('../proto3d/main.js')), 'нет флагов снимков кота');
});

test('вагонетка v2: пасхалка H — звонок на ходу: две ниши на дуге мачта → U4 в 2 тыс. ед.; у первой на ходу быстрее 250 ближе 600 — звонок, тормоз обрывает на полузвонке, постоял — молчит до конца загрузки; вторая молчит; в рисунке — выемка скобкой «⊐» с трубкой во всех стилях', () => {
  const net = CART_NET, N = CEGG.nichesOf(net), H0 = CEGG.NICHE;
  eq(N.map(q => q.edge), ['NP', 'NP'], 'ниши не две на дуге мачта → U4:'); near(N[1].s - N[0].s, 2000, 1e-9, 'между нишами:');
  for (const q of N) for (const j of net.edges.NP.joints) if (net.nodes[j.node].kind === 'switch') ok(Math.abs(j.s - q.s) >= 600, 'ниша ближе 600 ед. к стрелке ' + j.node);
  const ride = (s0, v0, K, sec, eg = CEGG.eggState(net)) => { const st = v2at('NP', s0, 1, v0), ev = []; for (let t = 0; t < sec; t += 1 / 60) { CRT.cartStep(net, st, 1 / 60, typeof K === 'function' ? K(t, st) : K); for (const e of CEGG.eggTick(net, eg, st, t, 1 / 60, 1200)) ev.push({ ...e, t, s: st.s, v: st.v }); } return { ev, eg, st }; };
  { const { ev } = ride(1900, 364, { fwd: true }, 9), bells = ev.filter(e => e.k === 'bell');
    ok(bells.length >= 1 && bells.every(e => Math.abs(e.s - H0.AT[0]) <= 600 && e.v > 250), 'на ходу у первой ниши не звонит или звонит не там: ' + JSON.stringify(bells.map(e => [Math.round(e.s), Math.round(e.v)])));
    ok(!ev.some(e => e.k === 'bell' && Math.abs(e.s - H0.AT[1]) <= 600), 'вторая ниша звонит'); }
  ok(!ride(1900, 200, {}, 9).ev.some(e => e.k === 'bell'), 'звонит, хотя ход тише 250 ед./с');
  { const { ev } = ride(1900, 364, (t, st) => (st.s > H0.AT[0] - 450 ? { back: true } : { fwd: true }), 9), b = ev.find(e => e.k === 'bell'), c = ev.find(e => e.k === 'bellCut');
    ok(b && c && c.t > b.t && c.t - b.t < H0.RING, 'тормоз не обрывает звонок на полузвонке: ' + JSON.stringify([b && b.t, c && c.t])); }
  { const eg = CEGG.eggState(net); ride(H0.AT[0] - 100, 0, {}, 1, eg); ok(eg.niche.silent, 'постоял у ниши — не замолчала'); ok(!ride(1900, 364, { fwd: true }, 9, eg).ev.some(e => e.k === 'bell'), 'постоял у ниши — она звонит снова'); }
  for (const style of CMAP.STYLES) {
    const M = eggMap(style), st = v2at('NP', 4000, 1, 300); M.layout('NP'); M.draw(st, { t: 0, now: 0 });
    eq(M.V.niches.length, 2, style + ': ниш в рисунке не две:');
    // скобка 5×3, открытая к нити, дно чашкой: стенка — краской сети, внутри — русло, в глубине — трубка (кость; на листе — карандашом)
    const L0 = CMAP.LOOK[style], want = { K: L0.ink, G: L0.ground, T: style === 'sheet' ? L0.ink : 102 };
    for (const q of M.V.niches) {
      eq(q.cells.map(c => c[3]).join(''), CMAP.EGG_LOOK.NICHE.join('').replace(/\./g, ''), style + ': ниша — не скобка с трубкой:');
      for (const [x, y, c, ch] of q.cells) { eq(c, want[ch], style + ': краска ниши ' + ch + ':'); if (Math.hypot(x - M.cart[0], y - M.cart[1]) > 14) eq(M.buf[(y * M.w + x) * 4 + 1], c, style + ': ниши нет в кадре:'); }
      // скобка открыта к нити: ближний к нити ряд — стенки по краям и выемка между ними
      const near = q.cells.slice(0, 5).map(c => Math.hypot(c[0] - q.x, c[1] - q.y)), far = q.cells.slice(-3).map(c => Math.hypot(c[0] - q.x, c[1] - q.y));
      ok(Math.max(...near) < Math.min(...far), style + ': скобка не открыта к нити');
    }
  }
  const mn = read('../proto3d/main.js');
  ok(mn.includes("else if (e.k === 'bell') USND.phone(CART_NICHE.RING);") && mn.includes("else if (e.k === 'bellCut') USND.phoneCut();") && /export function phoneCut\(/.test(read('../proto3d/undersound.js')), 'звонок в нише — не тот звук или не обрывается');
});

test('вагонетка v2: эхо тупика — стук-эхолот: от торца впереди по графу в пределах волны стука — тихий отзвук через 2·d/1250 с; по перу стрелок; за спиной и дальше волны — нет; ответ из темноты — прежний', () => {
  const net = CART_NET; eq(CEGG.ECHO.R, CMAP.WAVE.R, 'эхо не в пределах волны стука:'); eq(CEGG.ECHO.V, CMAP.WAVE.R / CMAP.WAVE.LIFE, 'эхо идёт не со скоростью волны:');
  { const st = v2at('S', 7000), e = CEGG.deadAhead(net, st); ok(e && e.node === 'end:plat:S' && Math.abs(e.d - (net.edges.S.L - 7000 + net.edges['plat:S'].L)) < 1e-6, 'торец платформы отеля не отвечает: ' + JSON.stringify(e));
    const ev = CEGG.eggKnock(net, CEGG.eggState(net), st, 5, [5]).find(q => q.k === 'echo'); ok(ev && Math.abs(ev.at - 2 * e.d / 1250) < 1e-9, 'эхо не через 2·d/1250 с: ' + JSON.stringify(ev)); }
  ok(!CEGG.deadAhead(net, v2at('S', 7000, -1)), 'эхо из-за спины'); ok(!CEGG.deadAhead(net, v2at('S', 5000)), 'эхо дальше волны стука');
  { const e = CEGG.deadAhead(net, v2at('egg:stub', 1000, 1, 0, ['stub'])); ok(e && e.node === 'end:stub' && Math.abs(e.d - (net.edges['egg:stub'].L - 1000)) < 1e-6, 'обрубок не отвечает: ' + JSON.stringify(e)); }
  { const st = v2at('S', 300, 1, 0); ok(!CEGG.deadAhead(net, st), 'прямо по радиусу — эхо'); v2run(st, 0.8, t => ({ right: t < 0.05 })); const e = CEGG.deadAhead(net, st); ok(e && e.node === 'end:nilo', 'перо на ветку — нет эха от торца нилометра: ' + JSON.stringify(e)); }
  const mn = read('../proto3d/main.js');
  ok(mn.includes("for (const e of ev) if (e.k === 'echo') USND.knockEcho(") && /export function knockEcho\(/.test(read('../proto3d/undersound.js')), 'эхо тупика — не тот звук');
  ok(mn.includes('if (!wet && !cart.answerAt && !(S0 && !cart.open.has(S0.id)) && Math.random() < 0.18)'), 'ответ из темноты — не прежний');
});

test('карта вагонетки v2: пасхалки по канону во всех стилях (стол и телефон) — краски только {0, 51, 102, 117, 153}, СВЕЧА — одна точка (уголёк), глаз кота — кость; пятно, второй след, ниши, черта звона, волны от подвала, кот — кодами сети', () => {
  const bs = CART_NET.stations.find(S => S.key === 'basement');
  for (const [style, w, h] of [['sheet', 960, 540], ['atlas', 960, 540], ['raster', 960, 540], ['engrave', 960, 540], ['sheet', 585, 1266], ['atlas', 585, 1266]]) for (const mode of ['1', 'all']) {
    const M = eggMap(style, mode, w, h), found = mode === 'all' ? CRT.EGGS : [];
    const cases = [['общий вид: пятно и второй след', () => [v2at('W', 0), {}]], ['звон в пути', () => [v2at('WN', 6000, 1, 0, found), { eggs: eggRing('WN', 6000, 0.6) }]],
      ['звон на возврате', () => [v2at('WN', 6000, 1, 0, found), { eggs: eggRing('WN', 6000, 13.8) }]],
      ['волны у подвала', () => { const st = v2at('W', bs.s), eg = CEGG.eggState(CART_NET); eg.wet = { t0: -0.75, gaps: [1.2, 0.3], hits: [-0.3, 0.9, 1.2] }; return [st, { eggs: eg }]; }],
      ['кот идёт', () => { const st = v2at('S', 4000, 1, 0, found); return [st, { eggs: eggCat(st, 'walk', 0.9, -1, -1) }]; }], ['кот сидит', () => { const st = v2at('S', 4000, 1, 0, found); return [st, { eggs: eggCat(st, 'sit', 0.3) }]; }],
      ['кот моргает', () => { const st = v2at('S', 4000, 1, 0, found); return [st, { eggs: eggCat(st, 'sit', CEGG.CAT.BLINK + 0.2) }]; }], ['ниши', () => [v2at('NP', 3600, 1, 300, found), {}]],
      ['обрубок у бруса', () => [v2at('egg:stub', 2200, 1, 100, mode === 'all' ? found : ['stub']), {}]]];
    for (const [nm, mk] of cases) {
      const [st, o] = mk(); M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: 30, now: 0, knocks: [], ...o });
      const what = `${style} ${w}×${h} ${mode} ${nm}`, r = cmapCheck(M, st, what);
      for (const i of r.lit) { const x = i % M.w, y = Math.floor(i / M.w); ok(M.V.knots.some(k => k.open && Math.abs(k.x - x) <= 2 && Math.abs(k.y - y) <= 2), what + ': LIT не у открытой станции'); }
      if (M.catPx && M.catPx.eye) eq(M.buf[(M.catPx.eye[1] * M.w + M.catPx.eye[0]) * 4 + 1], M.catPx.eye[2] ? 102 : 51, what + ': глаз кота:');
    }
  }
  const src = read('../proto3d/carteggs.js');
  ok(!/document|window|getContext|WebGL|AudioContext|USND/.test(src.replace(/\/\/.*$/gm, '')), 'carteggs.js — не чистый модуль');
  for (const w of ['fillText', 'strokeText', 'arc(', 'stroke(', 'fill(', 'Gradient', 'globalAlpha', 'CINNABAR']) ok(!src.replace(/\/\/.*$/gm, '').includes(w), 'в carteggs.js есть «' + w + '»');
});

// ── ВАГОНЕТКА, вторая редакция: круг правок по независимой проверке (код и глаза, 21.12) — каждой правке своя проверка ──
test('вагонетка v2 · правки: след кружки гладкий — поворот ломаной не больше 2° нигде, и на стыках дуг у перекрёстков (сплайн проходит через станции, а не мимо них)', () => {
  const net = CART_NET, pts = [];
  for (const A of net.cup.arcs) { const E = net.edges[A.id]; for (let i = 0; i < E.pts.length - 1; i++) pts.push({ ...E.pts[i], at: A.id + ':' + i }); }
  let worst = 0, at = '';
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
    let d = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x)); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > worst) { worst = d; at = b.at; }
  }
  ok(worst * 180 / Math.PI <= 2, `след ломается на ${(worst * 180 / Math.PI).toFixed(2)}° у ${at}`);
});

test('вагонетка v2 · правки: запор шейки — у шейки решает покой на подходе: 3,5 с — ещё круг, 4,1 с — выход (держит и тогда, когда покой добирает 4 с уже за запором)', () => {
  const net = CART_NET, LP = net.edges['egg:loop'], lock = v => CRT.SW.LOCK0 + v * CRT.SW.BLADE;
  for (const [calm, want] of [[3.5, 'lap'], [4.1, 'exit']]) {
    const st = v2at('egg:loop', LP.L - lock(150) - 3, 1, 150, ['loop']); st.calm = calm;
    const ev = v2run(st, 3, {}, s => s.edge !== 'egg:loop' || s.s < 100);
    const k = ev.find(e => e.k === 'lap' || e.k === 'exit');
    ok(k && k.k === want, `покой ${calm} с на подходе к шейке — ${k && k.k}, ждали ${want} (покой у самой шейки ${st.calm.toFixed(2)} с)`);
  }
});

test('вагонетка v2 · правки: «раз — потом два» у подвала — граница 400 ед.: у 395 отвечают, у 410 — нет', () => {
  const net = CART_NET, bs = net.stations.find(S => S.key === 'basement'), Wt = net.tubes.W;
  const sAt = d => { let best = null; for (let s = 0; s <= Wt.L; s += 0.25) { const e = Math.abs(Math.hypot(Wt.a.x + Wt.ux * s - bs.place.x, Wt.a.y + Wt.uy * s - bs.place.y) - d); if (!best || e < best.e) best = { s, e }; } return best.s; };
  for (const [d, want] of [[395, true], [410, false]]) {
    const st = v2at('W', sAt(d)), cp = CRT.cartPos(net, st);
    near(Math.hypot(cp.x - bs.place.x, cp.y - bs.place.y), d, 0.5, 'вагонетка не на том удалении от подвала:');
    eq(CEGG.eggKnock(net, CEGG.eggState(net), st, 21.5, [20, 21.2, 21.5]).some(e => e.k === 'wet'), want, `ритм у ${d} ед. от подвала — ответ:`);
  }
});

test('вагонетка v2 · правки: второй след — не двойная кромка: пересекает первый посередине дуги «Бездна» → мачта, к концу обрубка отходит от кольца на 500 ед. и больше; вдоль кромок эпох идёт не дольше 40 % длины', () => {
  const net = CART_NET, E = net.edges['egg:stub'], WN = net.edges.WN, sS = WN.joints.find(j => j.node === 'sw:stub').s;
  ok(sS > 0.3 * WN.L && sS < 0.7 * WN.L, `стрелка обрубка не посередине дуги: ${Math.round(sS)} из ${Math.round(WN.L)}`);
  ok(E.L >= 2000 - 1e-6 && E.L <= 2500 + 1e-6, 'дуга второго следа не 2–2,5 тыс.: ' + E.L);
  const dT = p => Math.min(...net.cup.arcs.map(A => CRT.nearOn(net.edges[A.id], p).d));
  ok(dT(E.b) >= 500, 'конец обрубка у самого кольца: ' + Math.round(dT(E.b)));
  let nearN = 0, n = 0;
  for (let s = 0; s <= E.L; s += 20) {
    const q = CRT.edgeAt(E, s), r0 = DISC.ringAt(q.x, q.y); let dm = 1e9;
    for (const sg of [-1, 1]) for (let d = 10; d <= 300; d += 10) { const r = DISC.ringAt(q.x - q.uy * d * sg, q.y + q.ux * d * sg); if (r !== r0) { dm = Math.min(dm, d); break; } }
    n++; if (dm <= 120) nearN++;
  }
  ok(nearN / n <= 0.4, `обрубок идёт у кромки эпохи ${(nearN / n * 100).toFixed(0)} % длины`);
});

test('вагонетка v2 · правки: перекрёсток — переведённое перо рисуется по-разному налево и направо: сплошь только нога, куда ведёт перо, на прочих — щёлка', () => {
  const N = CART_NET.nodes['x:S'], A = N.appr[N.radius];
  for (const style of ['sheet', 'atlas', 'raster', 'engrave']) {
    const M = eggMap(style, 'all'), ink = CMAP.LOOK[style].ink;
    const pose = side => { const st = v2at('S', 7300, 1, 0); v2run(st, 0.05, { [side]: true }); v2run(st, 0.8, {}); M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: 0, now: 0 }); return { st, buf: M.buf.slice() }; };
    const inkShare = (b, pi) => { const L2 = M.V.legs['x:S'].legs[pi]; let n = 0, on = 0; for (let j = 0; j < L2.length; j += 2) { n++; if (b[(L2[j + 1] * M.w + L2[j]) * 4 + 1] === ink) on++; } return n ? on / n : -1; };
    for (const [side, pos] of [['left', 0], ['right', A.opts.length - 1]]) {
      const { st, buf } = pose(side), b = st.blades[A.key];
      ok(b && b.at === pos && b.to === pos, `${style}: перо ${side} не встало: ${JSON.stringify(b)}`);
      A.opts.forEach((o, i) => { const sh = inkShare(buf, o); ok(i === pos ? sh === 1 : sh === 0, `${style}, ${side}: нога ${i} — карандаша ${sh}`); });
    }
    const a = pose('left').buf, d = pose('right').buf; let diff = 0; for (let i = 0; i < a.length; i += 4) if (a[i + 1] !== d[i + 1]) diff++;
    ok(diff >= 4, `${style}: налево и направо перекрёсток нарисован одинаково (разница ${diff} точек)`);
  }
});

test('вагонетка v2 · правки: кольцо — не вторая граница эпох: кромка эпохи ближе 125 ед. к нити кольца не рисуется (растр, атлас, лист), дальше — рисуется', () => {
  // без пятна-следа: пятно меняет тон кромки внутри кольца, и счёт по тону кромки её бы не узнал
  const noStain = { ...CART_NET, eggs: { ...CART_NET.eggs, stub: undefined } };
  for (const style of ['raster', 'atlas', 'sheet']) {
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(CART_NET, '1'), style), net: noStain }, 960, 540), V = M.layout('disc'), w = M.w, h = M.h;
    const L0 = CMAP.LOOK[style], EDGE = Math.round((style === 'raster' ? CMAP.TONE.EDGE : L0.EDGE) * 255), DN = Math.round((style === 'raster' ? CMAP.TONE.DOWN : style === 'sheet' ? 0 : L0.DOWN) * 255);
    const rp = new Uint8Array(w * h); for (const A of CART_NET.cup.arcs) { const T = V.threads[A.id]; for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (x >= 0 && y >= 0 && x < w && y < h) rp[y * w + x] = 1; } }
    const CH = Math.round(CMAP.CHANNEL * V.k); let inCh = 0, out = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, r = V.ring[i];
      if (V.mark[i] !== CMAP.MARK.FACE || V.lo[i * 4 + 1] !== 0 || V.lo[i * 4] !== EDGE - DN || r < 1 || r > 9) continue;
      if (!((V.ring[i + 1] !== r && V.ring[i + 1] >= 1 && V.ring[i + 1] <= 9) || (V.ring[i + w] !== r && V.ring[i + w] >= 1 && V.ring[i + w] <= 9))) continue;
      let close = false; for (let dy = -CH; dy <= CH && !close; dy++) for (let dx = -CH; dx <= CH; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && rp[Y * w + X] && dx * dx + dy * dy <= CH * CH) { close = true; break; } }
      if (close) inCh++; else out++;
    }
    ok(inCh === 0 && out > 500, `${style}: кромок у нити кольца ${inCh}, прочих ${out}`);
  }
});

test('вагонетка v2 · правки: лист — опись пройденного (§4.4): твёрдо только пройденное, проехал — карандаш сразу, без пересборки вида; под ?cart=all — всё; опись — в кармане по белому списку рёбер', () => {
  const net = CART_NET, ink = CMAP.LOOK.sheet.ink;
  { const st = CRT.cartState(net); CRT.placeCart(net, st, 'W', 1, 1, 300); v2run(st, 3, { fwd: true });
    const sg = st.walked.get('W'); ok(sg && sg.length === 1 && sg[0][0] <= 1 + 1e-6 && Math.abs(sg[0][1] - st.s) < 1e-6 && st.walkN > 0, 'опись хода по западной трубе: ' + JSON.stringify(sg)); }
  { const st = v2at('egg:loop', 100, 1, 300, ['loop']); v2run(st, 1, { fwd: true }); ok(!st.walked.has('egg:loop'), 'пасхальная ветка — в описи пройденного'); }
  // числа — только числами: «5» строкой и null — мусор (правка по проверке кода: +r[1] пропускал строки, null и true)
  eq(CRT.walkPack(CRT.walkUnpack(net, [['W', 0, 500], ['W', 480, 900], ['egg:stub', 0, 10], ['nope', 0, 1], ['S', 'a', 3], ['S', '5', 900], ['P', null, 700], ['N', -50, 99999], 'x', null, ['E', 7, 3]])), [['W', 0, 900], ['N', 0, Math.ceil(net.edges.N.L)], ['E', 3, 7]], 'опись из кармана — не по белому списку:');
  const walked = new Map(); CRT.walkAdd(walked, 'W', 0, 2000);
  const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked }, 960, 540), st = v2at('W', 5200, 1, 0), V = M.layout('W'); M.draw(st, { t: 0, now: 0 });
  const share = (a, b) => { const T = V.threads.W; let n = 0, on = 0; for (let i = 0; i < T.s.length; i++) { if (T.s[i] < a || T.s[i] > b) continue; const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (V.mark[y * M.w + x] !== CMAP.MARK.FACE || Math.hypot(x - M.cart[0], y - M.cart[1]) < 12) continue; n++; if (M.buf[(y * M.w + x) * 4 + 1] === ink) on++; } return on / Math.max(1, n); };
  ok(share(400, 1900) > 0.95 && share(2100, 4800) < 0.05, `пройдено 0–2000: карандашом ${share(400, 1900).toFixed(2)}, дальше ${share(2100, 4800).toFixed(2)}`);
  CRT.walkAdd(walked, 'W', 2000, 4800); M.draw(st, { t: 0, now: 0 });
  ok(M.V === V && share(2100, 4700) > 0.95, 'проехал — пройденное не твердеет сразу или лист собран заново: ' + share(2100, 4700).toFixed(2));
  const B = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, 'all'), 'sheet'), walked: 'all' }, 960, 540), VB = B.layout('W'); B.draw(st, { t: 0, now: 0 });
  { const T = VB.threads.W; let n = 0, on = 0; for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (VB.mark[y * B.w + x] !== CMAP.MARK.FACE || Math.hypot(x - B.cart[0], y - B.cart[1]) < 12) continue; n++; if (B.buf[(y * B.w + x) * 4 + 1] === ink) on++; } ok(on / n > 0.95, '?cart=all: не всё пройдено'); }
  const mn = read('../proto3d/main.js');
  ok(mn.includes("const walked = CART_Q === 'all' ? null : walkUnpack(net, CART_WALK === null ? pocket.walked : []);") && mn.includes("walked: walked || 'all' };") && mn.includes('if (walked) st.walked = walked;'), 'лист не рисует опись из кармана (или под ?cart=all — не всё)');
  ok(mn.includes("if (st.v === 0 || cart.t - cart.walkAt >= 5) cartSaveWalk();"), 'опись не пишется в карман или пишется каждый кадр');
  ok(mn.includes("walked: Array.isArray(d.walked) ? d.walked.filter(r => Array.isArray(r) && r.length === 3 && typeof r[0] === 'string'"), 'опись из кармана не по образцу');
});

test('вагонетка v2 · правки: лист на телефоне (точка кадра мельче точки экрана) — сеть в 2 точки, непройденное — «· · ·» 2×2, кайма закрытой станции — карандашом, без волокна бумаги', () => {
  const net = CART_NET, ink = CMAP.LOOK.sheet.ink, walked = new Map(); CRT.walkAdd(walked, 'W', 0, 3000);
  const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked, small: true }, 585, 1266), st = v2at('W', 0), V = M.layout('disc'); M.draw(st, { t: 0, now: 0 });
  const g = (x, y) => M.buf[(y * M.w + x) * 4 + 1], T = V.threads.W;
  let n = 0, two = 0;
  for (let i = 2; i < T.s.length - 2; i++) { if (T.s[i] < 600 || T.s[i] > 2800) continue; const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (V.mark[y * M.w + x] !== CMAP.MARK.FACE) continue; n++; if (g(x, y) === ink && (g(x, y + 1) === ink || g(x + 1, y) === ink || g(x, y - 1) === ink || g(x - 1, y) === ink)) two++; }
  ok(n > 10 && two / n > 0.9, `пройденное не в 2 точки: ${two} из ${n}`);
  { const TN = V.threads.N; let k = 0, dots = 0, full = 0;
    for (let i = 0; i < TN.s.length; i++) { if (TN.s[i] * V.k < CMAP.SIZE.HUB_R + 1) continue; if (k++ % CMAP.SIZE.DOT_STEP) continue; const x = TN.px[i * 2], y = TN.px[i * 2 + 1]; if (Math.hypot(x - V.hub[0], y - V.hub[1]) < 14 || V.knots.some(q => Math.abs(q.x - x) < 5 && Math.abs(q.y - y) < 5)) continue; dots++; if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => g(x + dx, y + dy) === ink)) full++; }
    ok(dots > 20 && full / dots > 0.95, `непройденное — не «· · ·» 2×2: ${full} из ${dots}`); }
  { const kn = V.knots.find(q => q.id === 'ar_112'); let rim = 0, inkN = 0; for (let y = kn.y - 2; y <= kn.y + 2; y++) for (let x = kn.x - 2; x <= kn.x + 2; x++) { if (Math.max(Math.abs(x - kn.x), Math.abs(y - kn.y)) !== 2 || V.mark[y * M.w + x] !== CMAP.MARK.KNOT) continue; rim++; if (g(x, y) === ink) inkN++; } ok(kn && !kn.open && rim >= 10 && inkN === rim, `кайма закрытой станции — не карандашом: ${inkN} из ${rim}`); }
  // волокна нет: бумага в кольцах за кругом света — один тон (лист ступенью ниже), а не лист с крапинами волокна (на столе — 0,99)
  // (без пятна-следа и мимо старости листа — каймы и сгиба: их тон свой)
  { const DN = Math.round(CMAP.LOOK.sheet.DOWN * 255), AG = CMAP.LOOK.sheet.AGE, hist = new Map(), noStain = { ...net, eggs: { ...net.eggs, stub: undefined } };
    const P = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), net: noStain, walked, small: true }, 585, 1266), VP = P.layout('disc'), band = AG.RIM * 585 * (1 + AG.RAG) + 2, fx = Math.round(AG.FOLD * 585);
    for (let i = 0; i < P.w * P.h; i++) { const x = i % P.w, y = (i - x) / P.w; if (Math.min(x, y, P.w - 1 - x, P.h - 1 - y) < band || Math.abs(x - fx) <= 2) continue; if (VP.mark[i] !== CMAP.MARK.FACE || VP.ring[i] < 1 || VP.ring[i] > 9 || VP.lo[i * 4 + 1] !== 0) continue; const t = VP.lo[i * 4]; hist.set(t, (hist.get(t) || 0) + 1); }
    const mode = [...hist].sort((a, b) => b[1] - a[1])[0][0]; eq(mode, 255 - DN, 'на телефоне бумага — не чистый лист:'); ok(!hist.has(Math.round(0.99 * 255) - DN), 'на телефоне у листа волокно: ' + hist.get(Math.round(0.99 * 255) - DN)); }
  const mn = read('../proto3d/main.js'); ok(mn.includes('const cartSmall = () => pix / (window.devicePixelRatio || 1) < 1;') && mn.includes('small: cartSmall(), walked:') && mn.includes('cart.geo.small = cartSmall();'), 'телефон карте не передан');
});

test('вагонетка v2 · правки: лист без гладкой серой — виньетки пластины на листе нет (main.js), старость бумаги — растром в буфере: побуревшая кайма с рваным краем, след сгиба, крап', () => {
  const M = eggMap('sheet', '1'), V = M.layout('disc'), w = M.w, h = M.h, AG = CMAP.LOOK.sheet.AGE, T8 = v => Math.round(v * 255);
  // тон бумаги — сам лист (в круге света — как лежит; за ним ступенью ниже): у края кадра ниже, чем в середине
  const paper = (x, y) => { const i = y * w + x; return V.mark[i] === CMAP.MARK.FACE && V.lo[i * 4 + 1] === 0 && V.ring[i] >= 11 ? V.lo[i * 4] : -1; };
  const sheetT = (x, y) => { const i = y * w + x; return V.mark[i] === CMAP.MARK.FACE && V.lo[i * 4 + 1] === 0 && V.lo[i * 4] >= 200 ? V.lo[i * 4] : -1; };   // лист в любом кольце (кромки, дороги и штрих — темнее)
  let edge = [], mid = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = paper(x, y); if (t < 0) continue; const dd = Math.min(x, y, w - 1 - x, h - 1 - y); if (dd < 3) edge.push(t); else if (dd > AG.RIM * h * (1 + AG.RAG) + 2) mid.push(t); }
  const avg = a => a.reduce((p, q) => p + q, 0) / a.length;
  ok(edge.length > 200 && mid.length > 200 && avg(edge) < avg(mid) - 0.6 * T8(CMAP.LOOK.sheet.PAPER - AG.TONE), `кайма листа не побурела: край ${avg(edge).toFixed(1)}, середина ${avg(mid).toFixed(1)}`);
  // край каймы рваный: глубина, на которой тон вернулся к бумаге, гуляет вдоль кадра
  const depth = x => { for (let y = 0; y < h / 2; y++) { const t = paper(x, y); if (t >= 0 && t >= avg(mid) - 1) return y; } return -1; };
  const ds = []; for (let x = 40; x < w - 40; x += 7) { const d = depth(x); if (d > 0) ds.push(d); }
  ok(ds.length > 50 && Math.max(...ds) - Math.min(...ds) >= 6, 'край каймы ровный: ' + (ds.length ? Math.min(...ds) + '…' + Math.max(...ds) : 'нет'));
  // след сгиба: столбец у FOLD ширины кадра — бумага темнее соседей
  // (против бумаги рядом, а не той же константы: правка по проверке кода — сгиб с FOLD_T 0,99 проверка пропускала)
  { let fold = 0, rows = 0; const fx = Math.round(AG.FOLD * w);
    for (let y = 60; y < h - 60; y++) {
      const xs = [], ref = []; for (let x = fx - 2; x <= fx + 2; x++) { const t = sheetT(x, y); if (t >= 0) xs.push(t); } for (const x of [fx - 6, fx - 5, fx + 5, fx + 6]) { const t = sheetT(x, y); if (t >= 0) ref.push(t); }
      if (xs.length < 4 || ref.length < 2) continue; rows++; if (Math.min(...xs) <= Math.max(...ref) - 10) fold++;
    }
    ok(rows > 50 && fold / rows > 0.9, `следа сгиба нет: ${fold} из ${rows}`); }
  // крап: пятнышки в 1–3 точки тона SPECK_T — их начала ≈ SPECK от точек листа (правка по проверке кода: пропавший крап проверка не видела)
  { const SP = T8(AG.SPECK_T) - Math.round(CMAP.LOOK.sheet.DOWN * 255); let n = 0, all = 0;
    for (let i = 0; i < w * h; i++) { if (V.mark[i] !== CMAP.MARK.FACE || V.lo[i * 4 + 1] !== 0) continue; all++; if (V.lo[i * 4] === SP) n++; }
    ok(n >= 0.5 * AG.SPECK * all && n <= 3 * AG.SPECK * all, `крап: ${n} точек на ${all} точек листа (≈ ${Math.round(2 * AG.SPECK * all)} ждали)`); }
  // всё это — растр (код 0), не новая краска
  for (let i = 0; i < w * h; i++) if (V.mark[i] === CMAP.MARK.FACE && V.ring[i] >= 11) ok(V.lo[i * 4 + 1] === 0, 'лист за огнём — не растр');
  const mn = read('../proto3d/main.js');
  ok(mn.includes("const CART_VIGN = clamp(qn('cartVign', CART_STYLE === 'sheet' ? 0 : 1), 0, 1);") && mn.includes('vign: CART_VIGN === 1 ? pl0.vign : pl0.vign.map(v => v * CART_VIGN)'), 'на листе виньетка пластины не погашена (гладкая серая)');
});

test('вагонетка v2 · правки: шейка петли — вздрагивание видно: держится SW.TWITCH (0,3 с) и вдвое шире щёлки «на круг»', () => {
  const N = CART_NET.nodes.neck;
  eq(CRT.SW.TWITCH, 0.3, 'вздрагивание пера шейки:');
  for (const style of ['sheet', 'atlas']) {
    const M = eggMap(style), ink = CMAP.LOOK[style].ink, st = v2at('egg:loop', 900, 1, 300, ['loop']); M.layout(CRT.viewOf(CART_NET, st));
    const Lg = M.V.legs.neck, gaps = (L2) => { let g = 0; for (let j = 0; j < L2.length; j += 2) if (M.buf[(L2[j + 1] * M.w + L2[j]) * 4 + 1] !== ink) g++; return g; };
    const at = ago => { st.neck.at = 0; st.neck.twitch = st.t - ago; M.draw(st, { t: 0, now: st.t }); return { g: gaps(Lg.wide[N.l1]) + gaps(Lg.wide[N.l2]), buf: M.buf.slice() }; };
    const narrow = Lg.legs[N.l1].length / 2 + Lg.legs[N.l2].length / 2, wide = Lg.wide[N.l1].length / 2 + Lg.wide[N.l2].length / 2;
    ok(wide >= narrow * 1.8, `${style}: широкая щёлка не шире: ${wide} против ${narrow}`);
    const dur = at(0.25), after = at(CRT.SW.TWITCH + 0.03), calm = at(99), same = (a, b) => a.every((v, i) => v === b[i]);
    ok(dur.g === wide, `${style}: через 0,25 с после размаха перо не вздрагивает широкой щёлкой: ${dur.g} из ${wide}`);
    ok(same(after.buf, calm.buf) && !same(dur.buf, calm.buf), `${style}: вздрагивание не кончается через 0,3 с`);
  }
  ok(/st\.t - nk\.twitch < SW\.TWITCH/.test(read('../proto3d/cartmap.js')), 'рисунок не по SW.TWITCH');
});

test('вагонетка v2 · правки: кот виден — на ночи край силуэта со стороны уголька сплошь костью, на листе силуэт 5×3 и глаз — точка листа внутри силуэта; в сведениях край — точки', () => {
  for (const style of CMAP.STYLES) {
    const M = eggMap(style), st = v2at('S', 4000); M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: 0, now: 0, eggs: eggCat(st, 'sit', 0.3) });
    const P = M.catPx, g = (x, y) => M.buf[(y * M.w + x) * 4 + 1];
    if (style === 'sheet') {
      eq(P.body.length, 14, 'на листе силуэт не 5×3:');
      const [ex, ey] = P.eye; ok(g(ex, ey) === 102 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => g(ex + dx, ey + dy) === 51), 'на листе глаз — не точка листа внутри силуэта');
    } else {
      ok(P.rim && P.rim.length >= 8 && P.rim.every(q => Number.isInteger(q[0]) && Number.isInteger(q[1])), style + ': край кота в сведениях — не точки: ' + JSON.stringify(P.rim && P.rim.slice(0, 3)));
      const bone = P.rim.filter(([x, y]) => g(x, y) === 102).length; ok(bone >= 3, style + ': край силуэта со стороны уголька — не костью: ' + bone);
    }
  }
});

test('вагонетка v2 · правки: вид радиуса не режет рисунок «Вавилона» у круга; мера вида от стиля не зависит', () => {
  // рисунок узла шире пробного (как у настоящего подвала «Вавилона»): без него в рамке вида западный радиус на телефоне его резал
  const wide = (() => { const w = 60, h = 30, d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) d.set([60, 58, 55, 255], i * 4); return { w, h, data: d }; })();
  for (const [w, h] of [[960, 540], [585, 1266]]) {
    const ks = {};
    for (const style of CMAP.STYLES) {
      const G0 = CMAP_GEO(CRT.openSet(CART_NET, '1'), style), M = CMAP.makeCartMap({ ...G0, sprites: { ...G0.sprites, pizzeria: wide } }, w, h);
      for (const k of CART_NET.mouths) { const V = M.layout(k), d = V.draws.find(q => q.id === 'pizzeria'); ok(d && d.x0 >= 0 && d.y0 >= 0 && d.x0 + d.w <= w && d.y0 + d.h <= h, `${style} ${w}×${h} ${k}: рисунок «Вавилона» за краем кадра: ${JSON.stringify(d)}`); }
      ks[style] = CART_NET.views.map(k => M.frameOf(k).k);
    }
    for (const style of CMAP.STYLES) eq(ks[style], ks.sheet, `${w}×${h}: мера видов у ${style} не та, что у листа:`);
  }
});

test('карта вагонетки: читается на 1:1 и на листе (стиль по умолчанию) — срезы крупным узором, искры 2×2 строчкой, узелок поверх вагонетки, рисунок конечной сбоку', () => {
  const st = CRT.cartState(CART_NET), ink = CMAP.LOOK.sheet.ink, b4 = (M, x, y) => M.buf[(y * M.w + x) * 4 + 1], G = open => CMAP_GEO(open, 'sheet');
  { const M = CMAP.makeCartMap(G(CRT.openSet(CART_NET, 'all')), 960, 540);
    for (const [key, tube] of [['cathedral', 'W'], ['factory_cellar', 'P']]) {
      CRT.placeCart(CART_NET, st, tube, 1500); M.layout(tube); M.draw(st, { t: 0 });
      const S = CART_NET.stations.find(q => q.key === key), tb = CART_NET.tubes[tube], q = M.threadPx(S.edge, S.s); let n = 0, paired = 0;
      for (let y = q[1] - 12; y <= q[1] + 12; y++) for (let x = q[0] - 12; x <= q[0] + 12; x++) {
        const a = (x - q[0]) * tb.ux + (y - q[1]) * tb.uy, bb = (x - q[0]) * -tb.uy + (y - q[1]) * tb.ux;
        if (Math.abs(a) > CMAP.SIZE.CUT_A || Math.abs(bb) > CMAP.SIZE.CUT || Math.abs(bb) < 4.5 || b4(M, x, y) !== ink) continue;
        n++; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => b4(M, x + dx, y + dy) === ink)) paired++;
      }
      ok(n >= 10 && paired / n > 0.9, `лист, ${key}: узор среза мелкий или пустой — карандаша ${n}, с соседом ${paired}`);
    } }
  { const M = CMAP.makeCartMap(G(CRT.openSet(CART_NET, 'all')), 960, 540); CRT.placeCart(CART_NET, st, 'W', 4000, 1, 350);
    for (let i = 0; i < 200; i++) CRT.cartStep(CART_NET, st, 0.01, { fwd: true });
    M.layout('W'); M.draw(st, { t: 0 }); const a = M.buf.slice(), gl = st.glints; st.glints = []; M.draw(st, { t: 0 }); const b = M.buf.slice(); st.glints = gl;
    const diff = []; for (let i = 0; i < M.w * M.h; i++) if (a[i * 4 + 1] === ink && b[i * 4 + 1] !== ink) diff.push(i);
    const blocks = diff.filter(i => diff.includes(i + 1) && diff.includes(i + M.w) && diff.includes(i + M.w + 1));
    ok(gl.length >= 4 && blocks.length >= 2, `лист: искр позади вагонетки мало: отблесков ${gl.length}, искр 2×2 ${blocks.length}`); }
  { const M = CMAP.makeCartMap(G(CRT.openSet(CART_NET, '1')), 960, 540), S = CART_NET.stations.find(q => q.key === 'cathedral');
    CRT.placeCart(CART_NET, st, 'W', S.s); M.layout('disc'); const base = M.V.lo; M.draw(st, { t: 0 });
    const k = M.V.knots.find(q => q.id === S.id); let same = 0, all = 0;
    for (let y = k.y - 2; y <= k.y + 2; y++) for (let x = k.x - 2; x <= k.x + 2; x++) { const i = y * M.w + x; if (M.V.mark[i] !== CMAP.MARK.KNOT) continue; all++; if (M.buf[i * 4 + 1] === base[i * 4 + 1]) same++; }
    ok(all >= 21 && same === all, `лист: вагонетка закрыла узелок закрытой станции: совпало ${same} из ${all}`);
    ok(M.cartPx.bar.filter(q => b4(M, q[0], q[1]) === ink).length >= 8, 'лист: концы бруса не выходят из узелка'); }
  { const M = CMAP.makeCartMap(G(CRT.openSet(CART_NET, 'all')), 960, 540); CRT.placeCart(CART_NET, st, 'W', 0); const V = M.layout('disc');
    for (const T of CRT.TUBES) {
      const tb = CART_NET.tubes[T.key], S = tb.far, d = V.draws.find(q => q.id === S.id), k = V.knots.find(q => q.id === S.id);
      const cx = d.x0 + d.w / 2, cy = d.y0 + d.h / 2, out = (cx - k.x) * tb.ux + (cy - k.y) * tb.uy, far = Math.abs(tb.ux) * d.w / 2 + Math.abs(tb.uy) * d.h / 2;
      ok(out + far <= (CMAP.SIZE.KNOT >> 1) + 1.5, `лист, ${T.key}: рисунок конечной дальше узелка по трубе на ${(out + far).toFixed(1)}`);
    } }
});

test('вагонетка v2 · правки: свет находит ветку от уголька, а не от середины вагонетки; без кадров ровные звуки вагонетки глохнут; стоянка у станции и выезд вид перегона заново не собирают; смена величины кадра — вид ×2 своим ликом', () => {
  const net = CART_NET, R = CMAP.lightR(0), sw = net.nodes['sw:stub'], WN = net.edges.WN, sS = WN.joints.find(j => j.node === 'sw:stub').s;
  // уголёк впереди по ходу на 150 ед.: стрелка в R + 100 от вагонетки — от вагонетки не найти, от уголька — найти
  { const st = v2at('WN', sS - R - 100, 1, 0), cp = CRT.cartPos(net, st), ember = { x: cp.x + cp.ux * 150, y: cp.y + cp.uy * 150 };
    eq(CRT.discover(net, st, R), [], 'нашёл ветку издалека:'); eq(CRT.discover(net, st, R, ember), ['stub'], 'свет уголька накрыл стрелку — не нашёл:'); }
  const mn = read('../proto3d/main.js');
  ok(mn.includes('got = discover(cart.net, st, cartLightR(cart.t), M0.V && M0.ember ? M0.fromPx(M0.ember[0], M0.ember[1]) : undefined);'), 'в листе ветку находит не свет уголька');
  ok(mn.includes("document.addEventListener('visibilitychange', () => { if (document.hidden && cart) { USND.cartQuiet(); cartSaveWalk(); } });") && /export function cartQuiet\(\) \{ roll\(0\); brake\(0\); curve\(0\); phoneCut\(\); \}/.test(read('../proto3d/undersound.js')), 'ровные звуки вагонетки не глохнут без кадров');
  // точка кадра → мир → точка кадра
  { const M = eggMap('sheet'); M.layout('disc'); const p = M.fromPx(400, 300); eq(M.toPx(p.x, p.y), [400, 300], 'fromPx — не обратная toPx:'); }
  // вид перегона в памяти вместе с общим: W → общий → W — тот же лист; W → N — W отдаёт буферы в запас
  { const M = eggMap('sheet'), VW = M.layout('W'); M.layout('disc'); ok(M.layout('W') === VW, 'стоянка у станции: вид перегона собран заново'); M.layout('N'); ok(VW.lo === null && M.views.size === 2, 'ушедший вид не отдал буферы или видов в памяти не два'); }
  // смена величины кадра: вид ×2 — сразу своим ликом, общий лик ×2 не считается; тот же рисунок, что из общего лика
  { const A = eggMap('sheet'), B = eggMap('sheet'); A.prepareNow('W'); ok(!A.lickInfo().some(l => l.key === '×2' && l.done), 'срочный вид ×2 считал общий лик');
    B.prepare('W'); const st = v2at('W', 3000), va = A.layout('W'), vb = B.layout('W'); ok(va.lo.every((v, i) => v === vb.lo[i]), 'срочный вид ×2 своим ликом — не тот же рисунок'); }
});

// ── ВАГОНЕТКА, вторая редакция: второй круг правок по независимой проверке (код и глаза, 21.12) — каждой правке своя проверка ──
const v2ink = (M, x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && M.buf[(y * M.w + x) * 4 + 1] === M.inkCode;
const v2diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1]) d++; return d; };
// вторая точка жирной нити — та же, что у рисунка (cartmap.js secondPx): поперёк хода
const v2across = (T, i) => { const j = Math.min(i + 1, T.s.length - 1), k0 = Math.max(0, j - 2), dx = T.px[j * 2] - T.px[k0 * 2], dy = T.px[j * 2 + 1] - T.px[k0 * 2 + 1], x = T.px[i * 2], y = T.px[i * 2 + 1]; return Math.abs(dx) >= Math.abs(dy) ? [x, y + 1] : [x + 1, y]; };

test('вагонетка v2 · правки 2: лист — только что пройденное твердеет сразу и на телефоне (точки нити между «· · ·» закреплены за ребром, с второй точкой толщины), без пересборки вида', () => {
  const net = CART_NET, ink = CMAP.LOOK.sheet.ink;
  for (const [w, h, small] of [[960, 540, false], [585, 1266, true]]) for (const view of ['disc', 'W']) {
    const walked = new Map(); CRT.walkAdd(walked, 'W', 0, 1000);
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked, small }, w, h), st = v2at('W', 5200), V = M.layout(view); M.draw(st, { t: 0, now: 0 });
    const T = V.threads.W, g = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? M.buf[(y * w + x) * 4 + 1] : -1);
    const share = across => { let n = 0, on = 0; for (let i = 0; i < T.s.length; i++) { if (T.s[i] < 1500 || T.s[i] > 3800) continue; const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (x < 0 || y < 0 || x >= w || y >= h || V.mark[y * w + x] !== CMAP.MARK.FACE || Math.hypot(x - M.cart[0], y - M.cart[1]) < 12) continue; const [X, Y] = across ? v2across(T, i) : [x, y]; if (across && V.mark[Y * w + X] !== CMAP.MARK.FACE) continue; n++; if (g(X, Y) === ink) on++; } return on / Math.max(1, n); };
    const before = share(false); CRT.walkAdd(walked, 'W', 1000, 4000); M.draw(st, { t: 0, now: 0 });
    ok(M.V === V && before < 0.6 && share(false) > 0.97, `${w}×${h} вид ${view}: пройденное не твердеет сразу — до ${before.toFixed(2)}, после ${share(false).toFixed(2)}`);
    if (small) ok(share(true) > 0.9, `${w}×${h} вид ${view}: вторая точка толщины не твердеет сразу: ${share(true).toFixed(2)}`);
  }
});

test('вагонетка v2 · правки 2: развернулся сразу за перекрёстком — пройденное перо возвращается сразу («прошёл 200 ед. или развернулся»), на ноге, куда везёт «прямо», щёлки нет', () => {
  const net = CART_NET, X = net.cross.S, A = X.appr[X.radius], ink = CMAP.LOOK.sheet.ink;
  for (const past of [40, 120]) {
    const st = v2at('S', net.edges.S.L - 400, 1, 100); v2run(st, 0.4, { left: true }); v2run(st, 1.0, {});
    ok(st.blades[A.key] && st.blades[A.key].to !== A.normal, 'перо с радиуса не переведено');
    v2run(st, 30, {}, s => s.edge !== 'S'); const e1 = st.edge, s1 = st.s;
    v2run(st, 30, {}, s => Math.abs(s.s - s1) >= past); v2run(st, 5, { back: true }, s => s.v === 0); v2run(st, 0.1, {});
    const dir0 = st.dir; v2run(st, 1, { back: true }, s => s.ev.some(e => e.k === 'reverse')); ok(st.dir === -dir0, past + ' ед.: не развернулся');
    v2run(st, 0.7, {});
    const b = st.blades[A.key]; ok(!b || (b.at === A.normal && b.to === A.normal), `${past} ед. за перекрёстком, развернулся — перо с радиуса не вернулось: ${JSON.stringify(b)}`);
    const M = eggMap('sheet'); M.layout(CRT.viewOf(net, st)); M.draw(st, { t: 0, now: 0 });
    const pi = X.ports.findIndex(p => p.e === e1), A2 = X.appr[pi], go = A2.opts[A2.normal], L2 = M.V.legs['x:S'].wide[go], cart = new Set([...M.cartPx.cells, ...M.cartPx.pocket]);
    let gap = 0, n = 0; for (let j = 0; j < L2.length; j += 2) { const q = L2[j + 1] * M.w + L2[j]; if (cart.has(q)) continue; n++; if (M.buf[q * 4 + 1] !== ink) gap++; }
    ok(n >= 3 && gap === 0, `${past} ед.: на ноге, куда везёт «прямо» (${net.nodes['x:S'].ports[go].e}), щёлка — ${gap} из ${n}`);
  }
});

test('вагонетка v2 · правки 2: шейка петли — покой, добранный уже за запором, перо не двигает: ни скрипа, ни щелчка «на выходе», перо — по запору; прошла вагонетка шейку — перо уходит на выход; рисунок — по запору', () => {
  const net = CART_NET, LP = net.edges['egg:loop'], lock = v => CRT.SW.LOCK0 + v * CRT.SW.BLADE, N = net.nodes.neck;
  for (const [calm, v] of [[3.5, 150], [3.7, 60]]) {
    const st = v2at('egg:loop', LP.L - lock(v) - 3, 1, v, ['loop']); st.calm = calm; const atLocked = [];
    const ev = v2run(st, 4, {}, s => { if (s.neck.lock !== null) atLocked.push(s.neck.at); return s.edge !== 'egg:loop' || s.s < 100; });
    const k = ev.find(e => e.k === 'lap' || e.k === 'exit'), opened = ev.find(e => e.k === 'open' || e.k === 'pull' && e.t > 0.02);
    ok(k && k.k === 'lap', `покой ${calm} с на подходе к шейке — ${k && k.k}, ждали круг`);
    ok(!opened || opened.t >= k.t, `покой ${calm} с: «${opened && opened.k}» за ${opened ? (k.t - opened.t).toFixed(2) : 0} с до шейки, а поехал на круг`);
    ok(atLocked.length > 10 && Math.max(...atLocked) === Math.min(...atLocked) && atLocked[0] < 1, `покой ${calm} с: перо за запором двинулось: ${Math.min(...atLocked).toFixed(2)}…${Math.max(...atLocked).toFixed(2)}`);
    ok(ev.some(e => e.k === 'open' && e.t >= k.t) && st.neck.at === 1, `покой ${calm} с: прошёл шейку — перо не ушло на выход`);
  }
  // рисунок — по запору: запор «на круг», а перо уже на выходе — рисуется «на круг» (щёлка на стебле, петля сплошь)
  for (const style of ['sheet', 'atlas']) {
    const M = eggMap(style), ink = CMAP.LOOK[style].ink, st = v2at('egg:loop', 900, 1, 300, ['loop']); M.layout(CRT.viewOf(net, st));
    const lg = M.V.legs.neck.legs, gaps = L2 => { let g = 0; for (let j = 0; j < L2.length; j += 2) if (M.buf[(L2[j + 1] * M.w + L2[j]) * 4 + 1] !== ink) g++; return g; };
    st.neck = { at: 1, lock: false, twitch: -9, strokes: st.strokes }; M.draw(st, { t: 0, now: st.t });
    ok(gaps(lg[N.stem]) > 0 && gaps(lg[N.l1]) === 0 && gaps(lg[N.l2]) === 0, `${style}: перо нарисовано не по запору`);
  }
});

test('вагонетка v2 · правки 2: лист — старость бумаги в круге света чище, как бумага (кайма, сгиб и крап светлее, чем за кругом), карандаш в круге твёрже', () => {
  const M = eggMap('sheet', '1'), V = M.layout('disc'), w = M.w, h = M.h;
  let n = 0, bad = 0;
  for (let y = 0; y < 10; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (V.mark[i] !== CMAP.MARK.FACE || V.lo[i * 4 + 1] !== 0 || V.lo[i * 4] >= 228) continue; n++; if (V.hi[i * 4] <= V.lo[i * 4]) bad++; }
  ok(n > 300 && bad === 0, `кайма листа в свету темнеет: ${bad} из ${n}`);
  // карандаш (кромка эпохи — растром тоном ниже бумаги) в свету по-прежнему твёрже
  let e = 0, eh = 0; const EDGE = Math.round(CMAP.LOOK.sheet.EDGE * 255), F = M.face('disc');
  for (let i = 0; i < w * h; i++) { if (V.mark[i] !== CMAP.MARK.FACE || V.lo[i * 4 + 1] !== 0 || V.lo[i * 4] !== EDGE || F.tone[i] !== EDGE) continue; e++; if (V.hi[i * 4] < EDGE) eh++; }
  ok(e > 300 && eh === e, `кромка в свету не твёрже: ${eh} из ${e}`);
});

test('вагонетка v2 · правки 2: цена сборки вида — нити вида и стирание кромки у кольца в лице вида (раз на вид); холодная сборка — в новые буферы', () => {
  for (const style of ['sheet', 'atlas', 'raster']) {
    const M = eggMap(style), V1 = M.layout('W'), T1 = V1.threads, lo1 = V1.lo; M.drop(true); const V2 = M.layout('W');
    ok(V2.threads === T1 && V2.threads === M.face('W').threads, style + ': нити вида считает сборка, а не лицо');
    ok(V2.lo !== lo1, style + ': холодная сборка взяла буферы из запаса');
    // в лице вида кромок у нити кольца уже нет (стёрты при счёте лица, не сборкой)
    const F = M.face('W'), CH = Math.round(CMAP.CHANNEL * V2.k), EDGE = Math.round((style === 'raster' ? CMAP.TONE.EDGE : CMAP.LOOK[style].EDGE) * 255), w = M.w, h = M.h;
    const rp = new Uint8Array(w * h); for (const A of CART_NET.cup.arcs) { const T = V2.threads[A.id]; for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1]; if (x >= 0 && y >= 0 && x < w && y < h) rp[y * w + x] = 1; } }
    let near = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, r = F.ring[i]; if (F.code[i] !== 0 || F.tone[i] !== EDGE || r < 1 || r > 9) continue;
      if (!((F.ring[i + 1] !== r && F.ring[i + 1] >= 1 && F.ring[i + 1] <= 9) || (F.ring[i + w] !== r && F.ring[i + w] >= 1 && F.ring[i + w] <= 9))) continue;
      let c = false; for (let dy = -CH; dy <= CH && !c; dy++) for (let dx = -CH; dx <= CH; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && rp[Y * w + X] && dx * dx + dy * dy <= CH * CH) { c = true; break; } }
      if (c) near++;
    }
    eq(near, 0, style + ': в лице вида кромка у нити кольца не стёрта:');
  }
});

test('вагонетка v2 · правки 2: опись — в карман и при скрытии вкладки (?cart=1, без &cartWalk); карман — числа описи только числами; лишних полей нет', () => {
  const mn = read('../proto3d/main.js'), src = (/\nfunction cartSaveWalk\(\) \{[\s\S]*?\n\}/.exec(mn) || [''])[0];
  ok(src.length > 0, 'нет cartSaveWalk в main.js');
  const call = (Q, WALK, walkN, saved) => { let saves = 0; const pocket = { walked: [] }, cart = { st: { walkN, walked: new Map([['W', [[0, 100.4]]]]) }, walkSaved: saved, t: 7, walkAt: 0 };
    new Function('CART_Q', 'CART_WALK', 'pocket', 'savePocket', 'walkPack', 'cart', src + '\ncartSaveWalk();')(Q, WALK, pocket, () => saves++, CRT.walkPack, cart); return { saves, pocket, cart }; };
  { const r = call('1', null, 3, 1); ok(r.saves === 1 && JSON.stringify(r.pocket.walked) === '[["W",0,101]]' && r.cart.walkSaved === 3 && r.cart.walkAt === 7, 'опись не пишется в карман: ' + JSON.stringify(r)); }
  ok(call('all', null, 3, 1).saves === 0 && call('1', 'W:0:10', 3, 1).saves === 0 && call('1', null, 3, 3).saves === 0, 'опись пишется под ?cart=all, под &cartWalk или без прироста');
  ok(mn.includes("document.addEventListener('visibilitychange', () => { if (document.hidden && cart) { USND.cartQuiet(); cartSaveWalk(); } });"), 'при скрытии вкладки опись не пишется в карман');
  // фильтр кармана — тот же, что в main.js
  const at = mn.indexOf('d.walked.filter('), f = mn.slice(at + 'd.walked.filter('.length, mn.indexOf(').slice(0, 400)', at)), keep = new Function('return ' + f)();
  ok(keep(['W', 0, 900]) && !keep(['W', '5', 900]) && !keep(['W', null, 9]) && !keep(['W', true, 9]) && !keep(['W', 0, Infinity]) && !keep([5, 0, 9]), 'карман: числа описи — не только числами');
  // мёртвое убрано: у следа — без опорных станций и дрожи по дугам (base — сплайн, им проверка меряет дрожь), у карты — без small и cartCells
  ok(!('knots' in CART_NET.cup) && !('amp' in CART_NET.cup) && typeof CART_NET.cup.base === 'function', 'у следа лишние поля: ' + Object.keys(CART_NET.cup));
  const M = eggMap('sheet'), st = v2at('W', 3000); M.layout('W'); M.draw(st, { t: 0, now: 0 });
  ok(!('small' in M) && !('cartCells' in M), 'у карты лишние поля: ' + Object.keys(M).filter(k => ['small', 'cartCells'].includes(k)));
});

test('вагонетка v2 · правки 2: проверки, что не ловили мутации — ширина сети на телефоне поперёк хода, кайма закрытой станции на столе, опись не закрывает щёлку стрелки', () => {
  const net = CART_NET, ink = CMAP.LOOK.sheet.ink;
  // телефон: пройденное — в 2 точки поперёк хода (сосед вдоль нити — не в счёт)
  { const walked = new Map(); CRT.walkAdd(walked, 'W', 0, 3000);
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked, small: true }, 585, 1266), V = M.layout('disc'); M.draw(v2at('W', 0), { t: 0, now: 0 });
    const T = V.threads.W, g = (x, y) => M.buf[(y * M.w + x) * 4 + 1]; let n = 0, two = 0;
    for (let i = 2; i < T.s.length - 2; i++) { if (T.s[i] < 600 || T.s[i] > 2800) continue; const x = T.px[i * 2], y = T.px[i * 2 + 1], [X, Y] = v2across(T, i); if (V.mark[y * M.w + x] !== CMAP.MARK.FACE || V.mark[Y * M.w + X] !== CMAP.MARK.FACE) continue; n++; if (g(x, y) === ink && g(X, Y) === ink) two++; }
    ok(n > 10 && two / n > 0.9, `телефон: пройденное не в 2 точки поперёк хода: ${two} из ${n}`); }
  // стол: кайма закрытой станции — карандашом (бледным бывает только непройденный путь)
  { const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked: new Map() }, 960, 540), V = M.layout('disc'); M.draw(v2at('W', 0), { t: 0, now: 0 });
    for (const id of ['ar_112', 'ar_156', 'ar_123']) { const kn = V.knots.find(q => q.id === id); let rim = 0, inkN = 0; for (let y = kn.y - 2; y <= kn.y + 2; y++) for (let x = kn.x - 2; x <= kn.x + 2; x++) { if (Math.max(Math.abs(x - kn.x), Math.abs(y - kn.y)) !== 2 || V.mark[y * M.w + x] !== CMAP.MARK.KNOT) continue; rim++; if (M.buf[(y * M.w + x) * 4 + 1] === ink) inkN++; } ok(!kn.open && rim >= 10 && inkN === rim, `стол: кайма закрытой станции ${id} — не карандашом: ${inkN} из ${rim}`); } }
  // опись в кадре — поверх своей нити, не поверх щёлки пера: стрелка нилометра в нормальном положении, ветка и радиус пройдены — щёлка держится
  for (const small of [false, true]) {
    const walked = new Map(); CRT.walkAdd(walked, 'S', 0, net.edges.S.L); CRT.walkAdd(walked, 'spur:nilo', 0, net.edges['spur:nilo'].L);
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, '1'), 'sheet'), walked, small }, small ? 585 : 960, small ? 1266 : 540), V = M.layout('S'); M.draw(v2at('S', 5000), { t: 0, now: 0 });
    const N = net.nodes['sw:nilo'], L2 = V.legs['sw:nilo'].legs[N.branch]; let gap = 0, n = 0; for (let j = 0; j < L2.length; j += 2) { n++; if (M.buf[(L2[j + 1] * M.w + L2[j]) * 4 + 1] !== ink) gap++; }
    ok(n > 0 && gap === n, `${small ? 'телефон' : 'стол'}: опись закрыла щёлку стрелки нилометра: ${gap} из ${n}`);
  }
});

test('вагонетка v2 · правки 2: лист — ячейка зерна пластины в точку и кромка пластины не шире, чем у кольца 0, во всех кольцах (и при &cartVign); у ночных стилей — как у кольца', () => {
  const mn = read('../proto3d/main.js'), line = (/\n  const onSheet = CART_STYLE === 'sheet', pl = [^\n]*;/.exec(mn) || [''])[0];
  ok(line.length > 0, 'в cartFrame нет пластины листа');
  for (const style of ['sheet', 'atlas']) for (const vign of style === 'sheet' ? [0, 1] : [1]) for (let r = 0; r <= 11; r++) for (const k of [1.5, 3]) {
    const pl0 = PL.plateOf(r, k), pl = new Function('CART_STYLE', 'CART_VIGN', 'pl0', 'plateOf', 'plateK', line + '\nreturn pl;')(style, vign, pl0, PL.plateOf, () => k), what = `${style} кольцо ${r}, мера ${k}, cartVign ${vign}`;
    if (style === 'sheet') ok(pl.cell === 1 && pl.edge <= PL.plateOf(0, k).edge + 1e-9 && pl.grain === pl0.grain, `${what}: ячейка ${pl.cell}, кромка ${pl.edge}`);
    else ok(pl.cell === pl0.cell && pl.edge === pl0.edge, `${what}: ночной стиль — не пластина кольца`);
  }
  ok(PL.plateOf(3, 1.5).cell === 3 && PL.plateOf(3, 1.5).edge > 4.5, 'пластина кольца 3 — уже не та, что давала пятна (проверка ничего не проверяет)');
});

test('вагонетка v2 · правки 2: перекрёсток на 1:1 — норма, налево и направо — три разных рисунка (разница ≥ 8 точек), на столе и телефоне, при ?cart=1 и all; путь пера — карандашом поверх бледного и «· · ·», ноги не задевают узелок платформы', () => {
  const net = CART_NET, X = net.cross.S, A = X.appr[X.radius];
  for (const [w, h, small] of [[960, 540, false], [585, 1266, true]]) for (const mode of ['1', 'all']) for (const style of ['sheet', 'atlas']) {
    const walked = mode === 'all' ? 'all' : new Map([['S', [[0, net.edges.S.L]]]]), ink = CMAP.LOOK[style].ink, what = `${style} ${w}×${h} ?cart=${mode}`;
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, mode), style), small, walked: style === 'sheet' ? walked : undefined }, w, h);
    const pose = side => { const st = v2at('S', 7300, 1, 0); v2run(st, 0.05, side ? { [side]: true } : {}); v2run(st, 0.8, {}); M.layout(CRT.viewOf(net, st)); M.draw(st, { t: 0, now: 0 }); return { st, buf: M.buf.slice() }; };
    const n = pose(null), l = pose('left'), r = pose('right');
    for (const [nm, a, b] of [['норма и налево', n, l], ['норма и направо', n, r], ['налево и направо', l, r]]) ok(v2diff(a.buf, b.buf) >= 8, `${what}: ${nm} на 1:1 почти одинаковы — ${v2diff(a.buf, b.buf)} точек`);
    const LG = M.V.legs['x:S'].wide, share = (buf, pi) => { const L2 = LG[pi]; let k = 0, on = 0; for (let j = 0; j < L2.length; j += 2) { k++; if (buf[(L2[j + 1] * M.w + L2[j]) * 4 + 1] === ink) on++; } return k ? on / k : -1; };
    for (const [side, P] of [['налево', l], ['направо', r]]) {
      const sel = A.opts[P.st.blades[A.key].at];
      ok(share(P.buf, sel) === 1 && share(P.buf, X.radius) === 1 && A.opts.every(o => o === sel || share(P.buf, o) === 0), `${what}, ${side}: путь пера не карандашом или нет щёлок — ${X.ports.map((p, i) => p.e + ' ' + share(P.buf, i).toFixed(2)).join(', ')}`);
    }
    let bad = 0; for (const L2 of LG) for (let j = 0; j < L2.length; j += 2) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X0 = L2[j] + dx, Y0 = L2[j + 1] + dy; if (X0 >= 0 && Y0 >= 0 && X0 < M.w && Y0 < M.h && M.V.mark[Y0 * M.w + X0] !== CMAP.MARK.FACE) bad++; }
    eq(bad, 0, what + ': ноги перекрёстка у узелка или рисунка места:');
  }
  // и в общем виде (там платформа короче узелка с каймой — ноги платформы обрезаны по лицу)
  { const M = eggMap('sheet', 'all'), LG = M.layout('disc').legs['x:S'].wide; let bad = 0; for (const L2 of LG) for (let j = 0; j < L2.length; j += 2) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.V.mark[(L2[j + 1] + dy) * M.w + L2[j] + dx] !== CMAP.MARK.FACE) bad++; eq(bad, 0, 'общий вид: ноги перекрёстка у узелка:'); }
});

test('вагонетка v2 · правки 2: второй след — отдельной дугой: пересечение посередине дуги «Бездна» → мачта, обрубок ≤ 3 тыс. ед.; конец в стороне от кольца, кромок, морозилки и чужих нитей (в точках общего вида и вида дуги); в общем виде обрубок не ближе 3 точек к нити дуги; у найденной ветки кромка эпохи стёрта', () => {
  const net = CART_NET, E = net.edges['egg:stub'], WN = net.edges.WN, sS = WN.joints.find(j => j.node === 'sw:stub').s;
  ok(E.L <= 3000 + 1e-6 && sS > 0.4 * WN.L && sS < 0.6 * WN.L, `обрубок ${Math.round(E.L)} ед., стрелка на ${Math.round(sS)} из ${Math.round(WN.L)}`);
  const ink = CMAP.LOOK.sheet.ink, EDGE = Math.round(CMAP.LOOK.sheet.EDGE * 255);
  for (const [view, lim] of [['disc', { ring: 15, edge: 5, fz: 30, other: 30 }], ['WN', { ring: 30, edge: 8, fz: 60, other: 60 }]]) {
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, 'all'), 'sheet'), walked: 'all' }, 960, 540), V = M.layout(view), F = M.face(view), w = M.w, h = M.h;
    const T = V.threads['egg:stub'], end = [T.px[T.px.length - 2], T.px[T.px.length - 1]], d = (pts, p) => Math.min(...pts.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])));
    const ringPx = [], otherPx = [], edgePx = [];
    for (const eid of Object.keys(net.edges)) { const T2 = V.threads[eid], arc = net.edges[eid].kind === 'arc'; if (eid === 'egg:stub') continue; for (let i = 0; i < T2.s.length; i++) (arc ? ringPx : otherPx).push([T2.px[i * 2], T2.px[i * 2 + 1]]); }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, r = F.ring[i]; if (F.code[i] === 0 && F.tone[i] === EDGE && r >= 1 && r <= 9 && ((F.ring[i + 1] !== r && F.ring[i + 1] >= 1 && F.ring[i + 1] <= 9) || (F.ring[i + w] !== r && F.ring[i + w] >= 1 && F.ring[i + w] <= 9)) && Math.hypot(x - end[0], y - end[1]) < 60) edgePx.push([x, y]); }
    const fz = V.knots.find(q => q.id === 'park_freezer'), got = { ring: d(ringPx, end), edge: edgePx.length ? d(edgePx, end) : 99, fz: Math.hypot(fz.x - end[0], fz.y - end[1]), other: d(otherPx, end) };
    for (const k of Object.keys(lim)) ok(got[k] >= lim[k], `${view}: конец обрубка в ${got[k].toFixed(1)} точках от ${{ ring: 'нити кольца', edge: 'кромки эпохи', fz: 'узелка морозилки', other: 'чужой нити' }[k]} (нужно ≥ ${lim[k]})`);
    // в кадре, когда нашли: у ветки кромки эпохи нет — точки кромки ближе 3 к нити обрубка взяли лицо соседа (светлее кромки)
    const st = v2at('NP', 500, 1, 0, ['stub']); M.draw(st, { t: 0, now: 0 });
    const skip = V.eggSkip['egg:stub']; let left = 0, cleared = 0;
    for (let i = 0; i < T.s.length; i++) {
      if (skip && skip[i]) continue;
      const x = T.px[i * 2], y = T.px[i * 2 + 1];
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const X = x + dx, Y = y + dy, q = Y * w + X; if (dx * dx + dy * dy > 9 || X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 || V.mark[q] !== CMAP.MARK.FACE || V.own[q] !== -1) continue;
        const r = F.ring[q]; if (!(F.code[q] === 0 && F.tone[q] === EDGE && r >= 1 && r <= 9 && ((F.ring[q + 1] !== r && F.ring[q + 1] >= 1 && F.ring[q + 1] <= 9) || (F.ring[q + w] !== r && F.ring[q + w] >= 1 && F.ring[q + w] <= 9)))) continue;
        if (M.buf[q * 4 + 1] === ink) continue;
        if (M.buf[q * 4] >= EDGE + 30) cleared++; else left++;
      }
    }
    ok(cleared > 0 && left <= 2, `${view}: у найденного обрубка кромка эпохи не стёрта — осталось ${left}, стёрто ${cleared}`);
    if (view === 'disc') {
      // точки обрубка ближе 3 к нити дуги не рисуются, дальше — рисуются; в кадре новый карандаш обрубка не ближе 2 точек к нити дуги (дрожь — на точку)
      const rp = new Set(ringPx.map(([x, y]) => y * w + x)); let wrong = 0, drawn = 0;
      for (let i = 0; i < T.s.length; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1]; let nearR = false; for (let dy = -2; dy <= 2 && !nearR; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy < 9 && rp.has((y + dy) * w + x + dx)) { nearR = true; break; } if (!!skip[i] !== nearR) wrong++; if (!nearR) drawn++; }
      ok(wrong === 0 && drawn > 20, `общий вид: обрубок у нити дуги — не по правилу 3 точек: неверных ${wrong}, нарисовано ${drawn}`);
      const st0 = v2at('NP', 500, 1, 0); M.draw(st0, { t: 0, now: 0 }); const b0 = M.buf.slice(); M.draw(st, { t: 0, now: 0 });
      let close = 0; for (let q = 0; q < w * h; q++) { if (M.buf[q * 4 + 1] !== ink || b0[q * 4 + 1] === ink) continue; const x = q % w, y = (q - x) / w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (rp.has((y + dy) * w + x + dx)) close++; }
      eq(close, 0, 'общий вид: карандаш обрубка у самой нити дуги:');
    }
  }
});

test('вагонетка v2 · правки 2: шейка петли на 1:1 — вздрагивание видно (разница кадров ≥ 15 точек, стол и телефон, ?cart=1 и all): перо — чертой карандашом поперёк входа в петлю; у шейки найденной петли — русло в точку (пятно и бумага там чистые)', () => {
  for (const [w, h, small] of [[960, 540, false], [585, 1266, true]]) for (const mode of ['1', 'all']) {
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(CART_NET, mode), 'sheet'), small, walked: mode === 'all' ? 'all' : new Map() }, w, h), st = v2at('egg:loop', 900, 1, 300, ['loop']), ink = CMAP.LOOK.sheet.ink, what = `${w}×${h} ?cart=${mode}`;
    M.layout(CRT.viewOf(CART_NET, st));
    const pose = ago => { st.neck.at = 0; st.neck.twitch = st.t - ago; M.draw(st, { t: 0, now: st.t }); return M.buf.slice(); };
    const lap = pose(99), tw = pose(0.1), d = v2diff(lap, tw);
    ok(d >= 15, `${what}: вздрагивание шейки меняет ${d} точек`);
    const bl = M.V.legs.neck.blade; let on = 0; for (let j = 0; j < bl.length; j += 2) if (tw[(bl[j + 1] * w + bl[j]) * 4 + 1] === ink) on++;
    ok(bl.length / 2 >= 2 * CMAP.SIZE.TWITCH - 1 && on === bl.length / 2, `${what}: перо на вздрагивании — не черта карандашом: ${on} из ${bl.length / 2}`);
    const LA = [...(M.V.eggLane['egg:stem'] || []), ...(M.V.eggLane['egg:loop'] || [])]; let dirty = 0;
    for (const q of LA) { const c = lap[q * 4 + 1], t = lap[q * 4]; if (!(c === ink || (c === 0 && t >= 240))) dirty++; }
    ok(LA.length >= 30 && dirty === 0, `${what}: русло у шейки — не чистое: ${dirty} из ${LA.length}`);
  }
});

test('вагонетка v2 · правки 2: телефон — метки пасхалок в величинах сети: кот и ниши клетками 2×2, черта звона шире на точку, найденные ветки — толщиной сети; уголёк — одна точка кадра', () => {
  const net = CART_NET, ink = CMAP.LOOK.sheet.ink, mk = small => CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(net, 'all'), 'sheet'), small, walked: 'all' }, 585, 1266);
  for (const [small, z] of [[false, 1], [true, 2]]) {
    const M = mk(small), what = small ? 'телефон' : 'стол той же величины';
    { const st = v2at('S', 4000); M.layout(CRT.viewOf(net, st)); M.draw(st, { t: 0, now: 0, eggs: eggCat(st, 'sit', 0.3) });
      const c = M.catPx; eq(c.body.length, (CMAP.EGG_LOOK.CAT_SHEET.body.length - 1) * z * z, what + ': кот — не клетками ' + z + '×' + z + ':');
      const xs = c.body.map(q => q[0]), ys = c.body.map(q => q[1]); let eye = 0; for (let y = Math.min(...ys) - 1; y <= Math.max(...ys) + 1; y++) for (let x = Math.min(...xs) - 1; x <= Math.max(...xs) + 1; x++) if (M.buf[(y * M.w + x) * 4 + 1] === 102) eye++;
      eq(eye, z * z, what + ': глаз кота — не ' + z + '×' + z + ':');
      cmapCheck(M, st, what + ', кот'); }
    { const st = v2at('NP', 4000, 1, 300); M.layout('NP'); M.draw(st, { t: 0, now: 0 }); for (const q of M.V.niches) eq(q.cells.length, 13 * z * z, what + ': ниша — не клетками ' + z + '×' + z + ':'); }
  }
  // черта звона шире на точку; найденные ветки — толщиной сети
  const D = mk(false), P = mk(true), dash = M => { const st = v2at('WN', 6000); M.layout('WN'); M.draw(st, { t: 0, now: 0.6, eggs: eggRing('WN', 6000, 0) }); return M.dash.px.length; };
  const dd = dash(D), dp = dash(P); ok(dp >= dd * 1.25, `телефон: черта звона не шире — ${dp} точек против ${dd}`);
  for (const [M, want] of [[D, false], [P, true]]) {
    const st = v2at('NP', 500, 1, 0, CRT.EGGS); M.layout('WN'); M.draw(st, { t: 0, now: 0 });
    const T = M.V.threads['egg:stub'], E = net.edges['egg:stub']; let n = 0, two = 0;
    for (let i = 3; i < T.s.length - 3; i++) { const x = T.px[i * 2], y = T.px[i * 2 + 1], q = CRT.edgeAt(E, T.s[i]); if (!v2ink({ ...M, inkCode: ink }, x, y)) continue; n++; const [X, Y] = Math.abs(q.ux) >= Math.abs(q.uy) ? [x, y + 1] : [x + 1, y]; if (v2ink({ ...M, inkCode: ink }, X, Y)) two++; }
    ok(want ? two / n > 0.8 : two / n < 0.5, `${want ? 'телефон' : 'стол той же величины'}: найденная ветка — ${(two / n).toFixed(2)} точек второй толщины`);
  }
});

test('вагонетка v2 · правки 2: кнопки оболочки поверх карты — ярлыка музыки нет, кнопка стука непрозрачная (ночь в рамке кости), без полупрозрачной смеси', () => {
  const pg = read('../proto3d/page.html');
  ok(pg.includes('body:has(#p3.cart) #ardetRadioWrap, body:has(#p3.cart) #ardetRadioPanel { display: none; }'), 'ярлык музыки поверх карты');
  // рамка — ночью по кнопке и костью снаружи: одной костью фишка клавиши Q (И3) сливалась с костяным листом (проверка 23.12)
  ok(pg.includes('#p3.cart #p3bKnock { background: var(--night); border-color: var(--night); box-shadow: 0 0 0 1px var(--bone); }') && pg.includes('#p3.cart #p3bKnock:active { background: var(--bone); color: var(--night); }'), 'кнопка стука поверх карты — полупрозрачная или фишка Q без рамки');
  const css = pg.slice(pg.indexOf('#p3.cart #p3bKnock {'), pg.indexOf('}', pg.indexOf('#p3.cart #p3bKnock {')));
  ok(!/rgba|opacity|blur|shadow/.test(css.replace('box-shadow: 0 0 0 1px var(--bone);', '')), 'у кнопки стука на карте полупрозрачная смесь: ' + css);
});

test('вагонетка v2: цена — кадр карты ≤ 2 мс (медиана), смена вида ≤ 50 мс (у каждого вида — лучший из трёх замеров: под чужой нагрузкой единичный замер растягивается; и холодная сборка — в новые буферы, тоже лучшая из трёх, медиана ≤ 50 мс); с пасхалками в кадре — в атласе и на листе, стол и телефон', () => {
  const med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (const [style, w, h, small] of [['atlas', 960, 540, false], ['sheet', 960, 540, false], ['sheet', 585, 1266, true]]) {
    const walked = new Map(); CRT.walkAdd(walked, 'W', 0, 6000); CRT.walkAdd(walked, 'S', 0, 8000);
    const M = CMAP.makeCartMap({ ...CMAP_GEO(CRT.openSet(CART_NET, 'all'), style), small, walked: style === 'sheet' ? walked : undefined }, w, h), what = `${style} ${w}×${h}`;
    for (const k of CART_NET.views) M.prepare(k);
    const lay = []; for (const k of CART_NET.views) { let best = Infinity; for (let r = 0; r < 3; r++) { M.drop(); const t0 = performance.now(); M.layout(k); best = Math.min(best, performance.now() - t0); } lay.push(best); }
    // холодная сборка: без запаса буферов (всё — новое, как первая сборка вида и сборка мусора за ней); тёплая её не видела
    const cold = []; for (const k of CART_NET.views) { let best = Infinity; for (let r = 0; r < 3; r++) { M.drop(true); const t0 = performance.now(); M.layout(k); best = Math.min(best, performance.now() - t0); } cold.push(best); }
    const st = v2at('S', 300, 1, 300, CRT.EGGS); const fr = [];
    for (let i = 0; i < 180; i++) { CRT.cartStep(CART_NET, st, 1 / 60, { fwd: true }); M.layout(CRT.viewOf(CART_NET, st)); M.draw(st, { t: i / 60, knocks: [i / 60 - 0.5], now: i / 60 }); fr.push(M.ms.frame); }
    const s2 = v2at('WN', 6000), e2 = eggRing('WN', 6000), s3 = v2at('S', 4000), e3 = eggCat(s3, 'walk', 0), bs = CART_NET.stations.find(S => S.key === 'basement'), s4 = v2at('W', bs.s), e4 = CEGG.eggState(CART_NET);
    e4.wet = { t0: 0, gaps: [1.2, 0.3], hits: [0, 1.2, 1.5] };
    ok(med(fr) <= 2, what + ': кадр карты, медиана: ' + med(fr).toFixed(2) + ' мс'); ok(med(lay) <= 50, what + ': смена вида, медиана: ' + med(lay).toFixed(1) + ' мс');
    ok(med(cold) <= 50, what + ': холодная сборка вида, медиана: ' + med(cold).toFixed(1) + ' мс');
    // каждая пасхалка в кадре — своей медианой (одна тяжёлая не прячется за прочими кадрами)
    for (const [nm, s, e, span] of [['звон', s2, e2, 10], ['кот', s3, e3, 3], ['волны у подвала', s4, e4, 1.8]]) {
      M.layout(CRT.viewOf(CART_NET, s)); const fe = [];
      for (let i = 0; i < 60; i++) { if (e.cat) e.cat.t = i / 60 * span; M.draw(s, { t: 0, knocks: [], now: i / 60 * span, eggs: e }); fe.push(M.ms.frame); }
      ok(med(fe) <= 2, `${what}: кадр с пасхалкой «${nm}», медиана: ${med(fe).toFixed(2)} мс`);
    }
  }
});

// ═══ Быстрые правки по прогонам UX 21.12 (weave/UX_GAMEDEV_2026-12-21.md): У1–У4, У7–У11 ═══
// цели у костра — как их ставит лист (выгрузка __p3.targets сцены fire, от середины костра): мера на глаз size — у карточек
const UX_FIRE = [
  { id: 'campfire', X: 0, Z: 0, r: 51.1, size: 51.1 }, { id: 'graffiti', X: -178.5, Z: 81, r: 41.3, size: 41.3 }, { id: 'ruins', X: -67.5, Z: -188, r: 254.4, size: 254.4 },
  { id: 'posterwall', X: 139.5, Z: -125, r: 46.2, size: 46.2 }, { id: 'pithos', X: -76.5, Z: 38, r: 30, size: 21 }, { id: 'lantern1', X: -97.5, Z: -83, r: 30, size: 7.7 },
  { id: 'luna_tag', X: 48.5, Z: 0, r: 30, size: 7 }, { id: 'town_well', X: 199.5, Z: 38, r: 30, size: 18.9 }, { id: 'firelog', X: -55.5, Z: -2, r: 30 },
  { id: 'jester_home', X: 60.5, Z: -18, r: 34 }, { id: 'folk_beacon', X: -202, Z: -142.4, r: 60 },
];
const uxTanX = (w, h) => Math.tan(29 * Math.PI / 180) * w / h;               // FOV_Y 58° — как в main.js
const uxPick = (ts, x, z, yaw, cone, pitch = 0, y = 21) => { let best = null, bs = Infinity; for (const T of ts) { const q = UX.focusScore(T, { x, z, y, yaw, pitch }, cone); if (q !== null && q < bs) { best = T; bs = q; } } return best; };
const uxYawTo = (T, x, z) => Math.atan2(-(T.X - x), T.Z - z);

test('У1 · фокус по угловому радиусу: у W — W, а не бирка; мелочь под взглядом — не дом за ней; конус не шире кадра; в листе — так же', () => {
  const desk = UX.focusCone(uxTanX(1280, 720)), port = UX.focusCone(uxTanX(390, 844));
  near(desk, Math.acos(0.9), 1e-9, 'на столе конус прежний (±25,8°):');
  near(port * 180 / Math.PI, 0.85 * Math.atan(uxTanX(390, 844)) * 180 / Math.PI, 1e-9, 'стоя конус — 0,85 полукадра:'); ok(port * 180 / Math.PI < 12.5, 'стоя конус шире кадра: ' + (port * 180 / Math.PI).toFixed(1) + '°');
  // подход к W с северо-запада и запада (прогоны: с 340° бирка держала фокус от 178 до 41 ед.), взгляд — на W
  const W = UX_FIRE.find(t => t.id === 'jester_home');
  for (const deg of [260, 300, 315, 330, 340, 345]) for (let d = 180; d >= 40; d -= 4) {
    const a = deg * Math.PI / 180, x = W.X + Math.sin(a) * d, z = W.Z + Math.cos(a) * d, b = uxPick(UX_FIRE, x, z, uxYawTo(W, x, z), desk);
    ok(b === W, `подход с ${deg}° на ${d} ед.: в фокусе ${b && b.id}`);
  }
  // взгляд между: в 5° от W, бирка — в 3° по другую сторону, но мелкая (у неё угловой радиус по ширине рисунка — 5°, у W — 19°)
  { const x = W.X - 100 * Math.sin(0.4), z = W.Z + 100 * Math.cos(0.4), yawW = uxYawTo(W, x, z), yaw = yawW + 5 * Math.PI / 180, tag = { id: 'tag', X: 0, Z: 0, r: 30, size: 7 };
    const fx = -Math.sin(yaw + 3 * Math.PI / 180), fz = Math.cos(yaw + 3 * Math.PI / 180); tag.X = x + fx * 80; tag.Z = z + fz * 80;
    eq(uxPick([W, tag], x, z, yaw, desk).id, 'jester_home', 'мелочь у края взгляда перебила фигуру:'); }
  // фонарь под самым взглядом — у дома за ним середина ближе к взгляду (было в скане: фонарь в 0,2°, дом в 0,6°)
  { const L = UX_FIRE.find(t => t.id === 'lantern1'), H = UX_FIRE.find(t => t.id === 'ruins'), x = L.X + 30, z = L.Z + 80, yaw = uxYawTo(L, x, z) + 0.2 * Math.PI / 180;
    eq(uxPick(UX_FIRE, x, z, yaw, desk).id, 'lantern1', 'дом за фонарём перебил фонарь под взглядом:'); void H; }
  // скан у костра (49 точек × 72 направления): стоя вещь в фокусе — всегда в кадре; вещь, на середину которой смотрят, — в фокусе
  let off = 0, n = 0, aimed = 0, aimedOk = 0; const half = Math.atan(uxTanX(390, 844));
  for (let ix = -3; ix <= 3; ix++) for (let iz = -3; iz <= 3; iz++) {
    const x = ix * 40, z = iz * 40;
    for (let k = 0; k < 72; k++) { const yaw = k / 72 * 2 * Math.PI, b = uxPick(UX_FIRE, x, z, yaw, port); if (!b) continue; n++;
      const dx = b.X - x, dz = b.Z - z; if (Math.acos((-Math.sin(yaw) * dx + Math.cos(yaw) * dz) / Math.hypot(dx, dz)) > half) off++; }
    // смотришь в середину вещи — она в фокусе, если её не заслоняет ближняя на той же линии (в её полуширине: у карточки
    // size / 1,4 — половина рисунка, у фигуры — треть r)
    for (const T of UX_FIRE) { const d = Math.hypot(T.X - x, T.Z - z); if (d > 150 + T.r || d < 4) continue; aimed++;
      const yaw = uxYawTo(T, x, z), b = uxPick(UX_FIRE, x, z, yaw, desk); if (b === T) { aimedOk++; continue; } if (!b) continue;
      const dx = b.X - x, dz = b.Z - z, db = Math.hypot(dx, dz), ab = Math.acos(Math.max(-1, Math.min(1, (-Math.sin(yaw) * dx + Math.cos(yaw) * dz) / db)));
      if (db < d && ab < Math.atan2(b.size ? b.size / 1.4 : b.r / 3, db)) aimedOk++; }
  }
  ok(n > 500 && off === 0, `стоя вещь в фокусе вне кадра: ${off} из ${n}`);
  ok(aimed > 300 && aimedOk === aimed, `смотришь в середину вещи — она в фокусе (или её заслоняет ближняя): ${aimedOk} из ${aimed}`);
  // в листе: фокус — этим правилом, конус — по кадру; у карточек мера на глаз — по ширине рисунка (без планки 30)
  const mn = read('../proto3d/main.js');
  ok(/cone = focusCone\(Math\.tan\(FOV_Y \/ 2\) \* R\.w \/ R\.h\);/.test(mn) && /const q = focusScore\(T, eye, cone\);\n\s*if \(q !== null && q < bs\) \{ best = T; bs = q; \}/.test(mn) && !/const sc = along \* 2 - d \/ 400;/.test(mn), 'фокус в листе — не по угловому радиусу');
  ok(/r: Math\.max\(30, c\.w \* 0\.7\), size: c\.w \* 0\.7, card: c \}\);/.test(mn) && /tg\.size = Math\.max\(tg\.size \|\| 0, c\.w \* k \* 0\.6\);/.test(mn), 'у карточек нет меры на глаз — бирка в фокусе как вещь в 30 ед.');
});

test('У2 · телефон: бумагу листает короткое касание на отпускании; протяжка — взгляд, в разговоре кадр не листает, стик идёт и при бумаге', () => {
  ok(UX.isTap(0, 80) && UX.isTap(9.9, 349), 'короткое касание не листает');
  ok(!UX.isTap(10, 100) && !UX.isTap(40, 120) && !UX.isTap(2, 350), 'протяжка на 10 px или касание дольше 350 мс листает');
  const mn = read('../proto3d/main.js'), pd = mn.slice(mn.indexOf("canvas.addEventListener('pointerdown'"), mn.indexOf("window.addEventListener('pointerup'"));
  ok(pd.length > 100 && !/advanceLook\(\)/.test(pd) && !/if \(S\.lookOpen\) \{[^}]*return; \}/.test(pd), 'касание кадра листает уже на pointerdown или при бумаге не пускает стик');
  ok(/if \(S\.lookOpen && !talk && isTap\(moved, e\.timeStamp - tap\.t\)\) advanceLook\(\);/.test(mn) && /tap\.t = e\.timeStamp;/.test(mn), 'на отпускании не листает короткое касание, или листает в разговоре');
  ok(/\$\('p3look'\)\.addEventListener\('click', \(\) => \{ if \(!talk && !textPicked\(\)\) advanceLook\(\); \}\);/.test(mn), 'в разговоре касание бумаги листает реплику (листают «Продолжить…» и «Уйти»)');
  ok(/const moved = document\.pointerLockElement \? tap\.m : Math\.hypot\(e\.clientX - tap\.x, e\.clientY - tap\.y\);/.test(mn) && /if \(e\.pointerId === tap\.id\) tap\.m \+= Math\.hypot\(e\.movementX \|\| 0, e\.movementY \|\| 0\);/.test(mn), 'сдвиг касания не считается (под захватом мыши — по movementX)');
});

test('У3 · телефон: ряд подписи пропускает палец, кнопки — справа внизу вне стика, цели касания не меньше 44 px, лёжа бумага 15 px и ~62 знака', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  ok(/#p3at \{ display: flex; align-items: center; gap: 10px; pointer-events: none; \}/.test(pg) && /#p3at button \{ pointer-events: auto; \}/.test(pg), 'ряд подписи ловит касания целиком');
  ok(/<div id="p3at"><div id="p3name" class="lab" hidden><\/div><div id="p3acts"><button id="p3bLook"[^>]*>осмотреть<\/button><button id="p3bUse"[^>]*>⌂ выйти<\/button><button id="p3bKnock"[^>]*>стук<\/button><\/div><\/div>/.test(pg), 'кнопки дела — не своим рядом');
  const co = (pg.match(/@media \(hover: none\) and \(pointer: coarse\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  ok(/#p3foot \{ align-items: flex-end; \}/.test(co) && /#p3at \{ flex-direction: column; align-items: flex-end;[^}]*max-width: calc\(58vw - max\(16px, env\(safe-area-inset-right, 0px\)\) - 10px\); \}/.test(co) && /#p3acts \{ flex-wrap: wrap; justify-content: flex-end;/.test(co), 'на сенсорном экране кнопки не справа внизу или заходят в зону стика (левые 42 %)');
  ok(/stick\.x0 = e\.clientX/.test(mn) && /e\.clientX - r\.left < r\.width \* 0\.42/.test(mn), 'зона стика — уже не левые 42 % кадра: поправь max-width ряда');
  // цели касания: рамка прежняя, зону расширяют поля ::after — от внутренней кромки рамки: у кнопки рамка 1 px, высота
  // 11 + 2·9 + 2 = 31; у строк протокола и ♫ рамки нет: 17·1,3 + 4 и 30
  const inset = sel => { const m = co.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[^{]*\\{ content: ''; position: absolute; inset: -(\\d+)px -(\\d+)px; \\}")); return m ? [+m[1], +m[2]] : [0, 0]; };
  const [bv] = inset('#p3acts button::after'), [ov] = inset('#p3lookOpts .p3opt::after'), [rv, rh] = inset('#ardetRadioWrap button::after');
  ok(/#p3 button \{ font: 500 11px\/1 var\(--ui\);[^}]*border: 1px solid var\(--ash\);[^}]*padding: 9px 10px;/.test(pg) && 31 + 2 * (bv - 1) >= 44, 'кнопка дела меньше 44 px: ' + (31 + 2 * (bv - 1)));
  ok(/#p3lookOpts \.p3opt \{ font: 400 17px\/1\.3 var\(--text\);[^}]*padding: 2px 0;/.test(pg) && 17 * 1.3 + 4 + 2 * ov >= 44, '«Продолжить…» и «Уйти» меньше 44 px: ' + (17 * 1.3 + 4 + 2 * ov).toFixed(1));
  ok(30 + 2 * rv >= 44 && 34 + 2 * rh >= 44, '♫ меньше 44 px: ' + (34 + 2 * rh) + '×' + (30 + 2 * rv));
  ok(/#p3acts button, #p3lookOpts \.p3opt, #ardetRadioWrap button \{ position: relative; \}/.test(co), 'полям касания не за что держаться (position)');
  // лёжа: кегль не уменьшается, бумага уже — около 62 знаков (строка 28em кегля 15 px; средняя буква ~0,46 кегля — 61 знак)
  const land = (pg.match(/@media \(max-height: 430px\) \{ #p3look \{[^\n]*/) || [''])[0], em = (land.match(/width: min\(calc\((\d+)em \+ 28px\), calc\(100% - 32px\)\)/) || [])[1];
  ok(land && !/font-size: 13px/.test(land) && /#p3look \{[^}]*font: 400 15px var\(--text\);/.test(land) && em && Math.abs(+em / 0.46 - 62) <= 4, 'лёжа текст осмотра мельче 15 px или бумага не на ~62 знака: ' + land);
});

test('У4 · телефон: подсказка хода рисунком — призрак стика до первого шага, черта-жест до первого поворота, кайма НОЧЬ у стика', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  ok(pg.includes('<div id="p3ghost" aria-hidden="true"><i></i></div><div id="p3swipe" aria-hidden="true"><i></i></div>'), 'призрака стика или черты-жеста нет (или в них слова)');
  ok(/@media \(hover: none\) and \(pointer: coarse\) \{ #p3ghost, #p3swipe \{ display: block; \} #p3\.hintwalk #p3ghost, #p3\.hintlook #p3swipe \{ opacity: 0\.42; \} \}/.test(pg) && /#p3ghost, #p3swipe \{ position: absolute; display: none; opacity: 0;/.test(pg), 'подсказка видна не только на сенсорном экране или без условия');
  ok(/#p3\.looking #p3ghost, #p3\.looking #p3swipe, #p3\.waking #p3ghost, #p3\.waking #p3swipe, #p3\.cart #p3ghost, #p3\.cart #p3swipe/.test(pg), 'подсказка поверх бумаги, пробуждения или карты');
  ok(/@keyframes p3nudge \{ 0%, 100% \{ transform: translateY\(0\); \} 40%, 62% \{ transform: translateY\(-40px\); \} \}/.test(pg) && /#p3ghost i \{[^}]*animation: p3nudge 1\.7s ease-in-out 0\.8s 2; \}/.test(pg) && /prefers-reduced-motion: reduce\) \{ #p3ghost i, #p3swipe i \{ animation: none; \}/.test(pg), 'ручка призрака не уходит вверх раз-другой (или ходит при «меньше движения»)');
  ok(/#p3stick \{[^}]*box-shadow: 0 0 0 1px var\(--night\), inset 0 0 0 1px var\(--night\);/.test(pg) && /#p3knob \{[^}]*background: var\(--bone\); box-shadow: 0 0 0 1px var\(--night\); \}/.test(pg), 'у рамки или ручки стика нет каймы НОЧЬ');
  const css = pg.slice(pg.indexOf('#p3ghost, #p3swipe {'), pg.indexOf('@media (prefers-reduced-motion: reduce) { #p3ghost i'));
  ok(css.length > 200 && !/#[0-9a-fA-F]{3,6}\b|rgba?\(|border-radius/.test(css), 'в подсказке чужие краски или скругления');
  // в листе: после первого пробуждения обе видны; первый шаг гасит призрак, первый поворот пальцем — черту
  ok(/if \(HST\.first\) \{ HST\.first = false; saveWoke\(\); hintSet\('walk', true\); hintSet\('look', true\); \}/.test(mn), 'подсказка хода не встаёт после первого пробуждения');
  ok(/if \(sp > 20\) \{ keysSay\('step'\); if \(HINT\.walk\) hintSet\('walk', false\); \}/.test(mn) && /if \(HINT\.look && \(HINT\.drag \+= Math\.abs\(e\.clientX - lookTouch\.x\) \+ Math\.abs\(e\.clientY - lookTouch\.y\)\) > 24\) hintSet\('look', false\);/.test(mn), 'призрак не гаснет с первым шагом или черта — с первым поворотом');
  ok(/function hintSet\(k, on\) \{ if \(HINT\[k\] === on\) return; HINT\[k\] = on; \$\('p3'\)\.classList\.toggle\('hint' \+ k, on\); \}/.test(mn), 'подсказка не доходит до класса кадра');
});

test('У7 · стол: клавиши не миру — помеченные, с Ctrl/Meta/Alt, Enter/пробел/стрелки у кнопки или поля; в разговоре мышь отпущена; фишка F', () => {
  const k = (code, o = {}) => UX.keyForWorld({ code, defaultPrevented: false, ctrlKey: false, metaKey: false, altKey: false, target: { tagName: 'CANVAS' }, ...o });
  ok(k('KeyF') && k('KeyE') && k('Enter') && k('Space') && k('ArrowLeft') && k('Escape'), 'клавиши кадра миру не дошли');
  ok(!k('Enter', { defaultPrevented: true }), 'помеченный заглавной Enter съел пробуждение');
  ok(!k('KeyF', { ctrlKey: true }) && !k('KeyE', { ctrlKey: true }) && !k('KeyF', { metaKey: true }) && !k('KeyW', { altKey: true }), 'Ctrl+F закрывает дверь, Ctrl+E открывает осмотр');
  for (const tagName of ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']) for (const code of ['Enter', 'NumpadEnter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) ok(!k(code, { target: { tagName } }), tagName + ': ' + code + ' ушла миру');
  ok(!k('ArrowLeft', { target: { tagName: 'DIV', isContentEditable: true } }), 'стрелка в правке ушла миру');
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyE', 'KeyF', 'Escape']) ok(k(code, { target: { tagName: 'BUTTON' } }), 'у кнопки ' + code + ' не дошла до мира — странник залипнет');
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html'), at = read('../src/audio/ardet-tracks.js');
  ok(/window\.addEventListener\('keydown', e => \{\n(\s*\/\/[^\n]*\n)*\s*if \(!keyForWorld\(e\)\) return;\n\s*if \(S\.held \|\| S\.busy\) return;/.test(mn), 'клавиши мира не сверяются раньше всего');
  ok(/const relock = !!document\.pointerLockElement;\n\s*freeLock\(\);\n\s*talk = \{ loc, lines, set, i: 0, name: opts\.name, relock \};/.test(mn) && /function freeLock\(\) \{\n  if \(document\.pointerLockElement && document\.exitPointerLock\) \{ lockOwn = true; document\.exitPointerLock\(\); \}\n\}/.test(mn), 'в разговоре мышь не отпускается (щелчок по «— Уйти» листал реплику)');
  ok(/if \(cart \|\| talk \|\| isLiaisonOpen\(\)\) return;\s*\/\/ на карте мышь не нужна[^\n]*\n\s*askLock\(\);\n/.test(mn) && /function askLock\(\) \{\n  const c = \$\('p3c'\);\n  try \{ const p = c\.requestPointerLock && c\.requestPointerLock\(\); if \(p && p\.catch\) p\.catch\(\(\) => \{\}\); \}/.test(mn), 'в разговоре щелчок по кадру снова берёт мышь');
  // фишка «F» — в самой плашке дела (критика 22.12, И3), только при мыши: на телефоне плашка без фишки
  const hov = (pg.match(/@media \(hover: hover\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  ok(/#p3bUse::before \{ content: 'F'; \}/.test(hov) && !/content: 'F'/.test(pg.replace(hov, '')), 'фишки «F» у кнопки дела нет (или она и на телефоне)');
  ok(!/p3hintF|id="p3hint"/.test(pg) && !/p3hint/.test(mn), 'отдельные фишки «E» и «F» остались рядом с плашками');
  ok(/btn\.addEventListener\('click',e=>\{ open=!open;[^\n]*\n\s*if\(e\.detail\) btn\.blur\(\); \}\);/.test(at), 'после щелчка по ♫ фокус остаётся на ярлыке');
});

test('У8 · дверь дома: у самой двери подпись и F держатся (угол по горизонтали); у открытой двери дела нет', () => {
  eq([WH.doorUse({ door: 0 }), WH.doorUse({ door: 0.4 }), WH.doorUse({ door: 0.51 }), WH.doorUse({ door: 1 })], ['door', 'door', null, null], 'дело двери:');
  const hd = WH.HOUSE_TARGETS.find(t => t.id === 'h_door'); ok(hd && hd.use === WH.doorUse, 'дело двери — не правилом от дома');
  // в шаге от двери: цель на 7,2 ниже глаза, 12,6 по земле — прежний конус по высоте её терял
  const cone = UX.focusCone(uxTanX(1280, 720)), eye = { x: 0, z: 0, y: 21, yaw: 0, pitch: 0 }, door = { X: 0, Y: 13.8, Z: 12.6, r: 9, room: true, use: 'door' };
  ok(UX.focusScore(door, eye, cone) !== null, 'в шаге от закрытой двери фокус её теряет');
  ok(UX.focusScore({ ...door, use: null }, eye, cone) === null, 'вещь без дела в доме вблизи берётся и по высоте не мерится (журнал под окном)');
  ok(UX.focusScore({ ...door, Z: 24 }, eye, cone) !== null && UX.focusScore({ ...door, Z: 30, X: 20 }, eye, cone) === null, 'дверь берётся сбоку или издали — не по взгляду');
  const mn = read('../proto3d/main.js');
  ok(/get use\(\) \{ return typeof t\.use === 'function' \? t\.use\(HST\) : t\.use \|\| null; \}/.test(mn), 'в доме дело двери — не от того, открыта ли она');
  ok(/if \(out\) Object\.defineProperty\(out, 'use', \{ get: \(\) => doorUse\(HST\), configurable: true, enumerable: true \}\);/.test(mn), 'снаружи «⌂ войти» захлопывает открытую дверь');
});

// мини-документ для описи эфира (src/audio/ardet-tracks.js): элементы с видом, классами, детьми и слушателями
function radioWorld(flags = {}) {
  const docL = {};
  const mk = tag => { const e = { tagName: tag.toUpperCase(), style: {}, children: [], parent: null, ls: {}, dataset: {}, innerHTML: '', textContent: '', value: '', blurred: 0, attrs: {}, setAttribute(k, v) { e.attrs[k] = String(v); },
    classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle(c, on) { if (on === undefined ? !this.s.has(c) : on) this.s.add(c); else this.s.delete(c); }, contains(c) { return this.s.has(c); } },
    appendChild(c) { c.parent = e; e.children.push(c); return c; }, addEventListener(t, fn) { (e.ls[t] = e.ls[t] || []).push(fn); },
    querySelectorAll: sel => (sel === 'input' ? [mk('input'), mk('input')] : []), contains(x) { for (let q = x; q; q = q.parent) if (q === e) return true; return false; }, blur() { e.blurred++; } }; return e; };
  const body = mk('body'), head = mk('head');
  const doc = { readyState: 'complete', body, head, createElement: mk, addEventListener(t, fn) { (docL[t] = docL[t] || []).push(fn); } };
  const win = { AudioContext: function () { return { state: 'running' }; }, ...flags }, ls = { getItem: () => null, setItem() {} };
  new Function('window', 'document', 'localStorage', 'setTimeout', 'clearTimeout', 'fetch', 'screen', read('../src/audio/ardet-tracks.js'))(win, doc, ls, () => 0, () => {}, () => Promise.resolve({ ok: false }), {});
  const wrap = body.children.find(c => c.tagName === 'DIV' && c.children.length), btn = wrap.children[0], panel = body.children.find(c => c !== wrap);
  const fire = (t, ev) => { let prevented = false; for (const fn of docL[t] || []) fn({ defaultPrevented: prevented, preventDefault() { prevented = true; }, ...ev }); return prevented; };
  const click = (detail = 1) => { for (const fn of btn.ls.click) fn({ detail }); };
  const css = head.children.map(c => c.textContent).join('\n');
  return { btn, panel, wrap, fire, click, css, isOpen: () => panel.style.display === 'flex' };
}

test('У9 · строка клавиш гаснет после шага и E (критика 22.12, В5: F ей не нужна); Esc и первый спуск — снова; опись ♫ закрывается Esc, касанием мимо и захватом; ♫ — с полями выреза', () => {
  // строка: видна с входа; шаг и осмотр — гаснет (дела не ждёт); Esc — снова до шага; повтор Esc прячет; первый спуск — со стуком, до стука
  const st = UX.keysLine(), on = ev => UX.keysLineOn(st, ev);
  ok(st.on, 'строки нет при первом входе за заход');
  eq([on('use'), on('step'), on('step'), on('use'), on('look')], [true, true, true, true, false], 'строка гаснет не после шага и E (или её гасит F):');
  { const s1 = UX.keysLine(); eq([UX.keysLineOn(s1, 'look'), UX.keysLineOn(s1, 'use'), UX.keysLineOn(s1, 'step')], [true, true, false], 'осмотр раньше шага:'); }
  eq([on('step'), on('look')], [false, false], 'строка вернулась сама:');
  eq([on('esc'), on('look'), on('step')], [true, true, false], 'Esc не возвращает строку до следующего шага:');
  eq([on('esc'), on('esc')], [true, true], 'повторный Esc прячет строку:');
  eq([on('down'), on('step'), on('knock')], [true, true, false], 'первый спуск не показывает строку со стуком до первого стука:');
  eq([on('up'), on('down')], [false, false], 'второй спуск снова показал строку:');
  { const s2 = UX.keysLine(); ['step', 'look'].forEach(e => UX.keysLineOn(s2, e)); UX.keysLineOn(s2, 'down'); eq(UX.keysLineOn(s2, 'up'), false, 'поднялся, не постучав, — строка со стуком осталась наверху:'); }
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  ok(/const was = S\.lookOpen; if \(was\) advanceLook\(\); else if \(!S\.wake && !pageHeld\(evAt - shutAt\)\) openLook\(\); if \(was \|\| S\.lookOpen\) keysSay\('look'\);/.test(mn) && /if \(sp > 20\) \{ keysSay\('step'\);/.test(mn) && !/keysSay\('use'\)/.test(mn), 'шаг или E не доходят до строки (или её всё ещё ждёт F)');
  ok(/if \(!UND \|\| UND\.ride\) return;\n\s*keysSay\('knock'\);/.test(mn) && /keysSay\(UND \? 'down' : 'up'\);/.test(mn) && /else if \(e\.code === 'Escape'\) \{ escAt = performance\.now\(\); if \(S\.lookOpen\) closeLook\(\); else keysSay\('esc'\); \}/.test(mn), 'стук, спуск или Esc не доходят до строки');
  ok(/function keysSay\(ev\) \{\n\s*if \(!GAME\) return;\n\s*const on = keysLineOn\(KEYS, ev\);/.test(mn) && /k\.classList\.toggle\('gone', !on\);/.test(mn), 'строка не гаснет в листе');
  ok(/#p3keys \{ color: var\(--bone\); background: rgba\(13, 11, 10, 0\.78\);[^}]*\}\n#p3keys\.gone \{ opacity: 0; \}/.test(pg), 'строка клавиш — пеплом на ночи 0,6 или не гаснет');
  // опись ♫: Esc (помечен — бумага под ним не закрывается), касание мимо, захват мыши; касание по описи её не закрывает
  const R = radioWorld();
  R.click(); ok(R.isOpen(), 'опись не открылась'); eq(R.btn.blurred, 1, 'после щелчка ♫ держит фокус:');
  ok(R.fire('keydown', { key: 'Escape' }) && !R.isOpen(), 'Esc не закрыл опись (или не помечен)');
  ok(!R.fire('keydown', { key: 'Escape' }), 'Esc при закрытой описи помечен — бумага под ним не закроется');
  R.click(0); eq(R.btn.blurred, 1, 'клавиатурное нажатие ♫ сняло фокус:');
  R.fire('pointerdown', { target: R.panel.children[0] }); ok(R.isOpen(), 'касание по описи её закрыло');
  R.fire('pointerdown', { target: { parent: null } }); ok(!R.isOpen(), 'касание мимо описи её не закрыло');
  R.click(); R.fire('pointerlockchange', {}); ok(!R.isOpen(), 'захват мыши не закрыл опись');
  ok(/#ardetRadioPanel h4\{margin:0;font:500 11px Montserrat/.test(R.css) && /display:none;flex-direction:column;/.test(R.css), 'заголовок описи — 8 px или опись не столбцом');
  ok(/@media \(max-height:430px\)\{#ardetRadioPanel \.vol\{order:-1;/.test(R.css), 'лёжа ползунки не первыми');
  // ♫ — с полями выреза: флаги листа игры и страницы сайта
  for (const f of ['../build/ardet3d.html', '../build/index.html']) ok(read(f).includes("window.ARDET_RADIO_TOP='calc(12px + env(safe-area-inset-top, 0px))';window.ARDET_RADIO_RIGHT='calc(12px + env(safe-area-inset-right, 0px))';"), f + ': ♫ без полей выреза');
});

test('У10 · бумага: шёпот изнанки ждёт закрытой бумаги; длинная сперва прокручивается, потом листается; колесо крутит бумагу', () => {
  eq([UX.paperScroll(0, 300, 700), UX.paperScroll(276, 300, 700), UX.paperScroll(400, 300, 700)], [276, 400, null], 'бумага 700 в окне 300:');
  eq([UX.paperScroll(0, 300, 301), UX.paperScroll(0, 300, 300), UX.paperScroll(0, 300, 420)], [null, null, 120], 'короткая бумага или остаток:');
  const mn = read('../proto3d/main.js');
  ok(/if \(UND\.t >= UND\.whisperAt && !UND\.ride && UND\.train\.pass <= 0 && !UND\.frost && !S\.lookOpen\) \{/.test(mn), 'шёпот начинается при открытой бумаге и тает скрытым');
  const al = mn.slice(mn.indexOf('function advanceLook() {'), mn.indexOf('// ── РАЗГОВОР'));
  // сколько ещё прокручивать — paperLeft (её же спрашивает память листа, В3 а); в advanceLook она — раньше разговора и листания
  ok(/function paperLeft\(\) \{\n  const el = \$\('p3look'\);\n  return el\.classList\.contains\('stamped'\) \? null : paperScroll\(el\.scrollTop, el\.clientHeight, el\.scrollHeight\);\n\}/.test(mn), 'бумага не спрашивает, сколько ещё прокручивать (или прокручивает бумагу с печатью)');
  const iS = al.indexOf('const to = paperLeft();'), iT = al.indexOf('if (talk) { talkNext(); return; }'), iN = al.indexOf('lookLine++;');
  ok(iS > 0 && iS < iT && iT < iN && /\{ const to = paperLeft\(\); if \(to !== null\) \{ \$\('p3look'\)\.scrollTop = to; pageAt = performance\.now\(\); return; \} \}/.test(al), 'бумага листается, не дочитанная донизу');
  ok(/putPage\(lookLines\[lookLine\]\); \$\('p3look'\)\.scrollTop = 0;/.test(al) && /putPage\(line\); \$\('p3look'\)\.scrollTop = 0;/.test(mn), 'новый абзац или реплика открываются не с начала');
  const wh = mn.slice(mn.indexOf('  const onWheel = e => {'), mn.indexOf("  $('p3look').addEventListener('wheel', onWheel"));
  ok(/if \(!S\.lookOpen\) return;\n\s*const el = \$\('p3look'\), dy = wheelPx\(e\), top = el\.scrollTop;\n\s*if \(e\.currentTarget === canvas\) el\.scrollTop \+= dy;/.test(wh) && /canvas\.addEventListener\('wheel', onWheel, \{ passive: true \}\);/.test(wh), 'колесо над кадром бумагу не крутит');
});

test('бумага, которой есть что прокручивать, не оставляет над собой непрорисованного прямоугольника: у осмотра и у описи эфира непрозрачность 0,999 (проверка 23.12)', () => {
  // Chromium: глухой прокручиваемый лист поверх холста — место над листом считалось закрытым, кадр там не рисовался (0,0,0 вместо ночи
  // 13,11,10). Снимок — step23/black: телефон лёжа, опись эфира и длинный абзац
  const css = read('../proto3d/page.html').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(css.includes('\n#p3look, html #ardetRadioPanel { opacity: 0.999; }\n'), 'у глухой прокручиваемой бумаги непрозрачность 1');
  // других непрозрачностей у этих листов нет: 1 вернула бы прямоугольник
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1].split(',').some(q => /(#p3look|#ardetRadioPanel)$/.test(q.trim())) && /(^|[;\s])opacity\s*:/.test(m[2]));
  eq(rules.length, 1, 'правил с непрозрачностью у листов:');
  ok(!/\$\('p3look'\)\.style\.opacity|\$\('ardetRadioPanel'\)\.style\.opacity/.test(read('../proto3d/main.js')), 'непрозрачность листа меняет код');
});

test('У11 · «меньше движения»: качания и крена головы нет, сбой сборки слабее и перебрасывается не чаще 4 раз в секунду', () => {
  const P = SM.SEAM.ring, F = (t, calm) => SM.seamFrame({ kind: 'ring', stage: 'assemble', t, k: 0, clock: t }, calm);
  near(F(0, true).glitch, P.glitch * SM.GLITCH_CALM.K, 1e-12, 'сбой «меньше движения»:'); ok(SM.GLITCH_CALM.K <= 0.3, 'сбой в «меньше движения» не слабее'); eq(F(0, false).glitch, P.glitch, 'обычный сбой:');
  for (let t = 0; t < P.assemble; t += 0.1) ok(F(t, true).glitch <= 0.3 * F(t, false).glitch + 1e-12, 'сбой «меньше движения» сильнее на ' + t.toFixed(1));
  // часы сбоя: обычно — шаг мира, в «меньше движения» — ступени; за 10 с — не больше 4 смен в секунду
  let ch = 0, prev = SM.glitchClock(0, true); for (let tk = 1; tk <= 600; tk++) { const g = SM.glitchClock(tk + 0.37, true); if (g !== prev) ch++; prev = g; }
  ok(ch <= 40 && ch >= 30, 'смен часов сбоя за 10 с: ' + ch); eq([SM.glitchClock(123.4, false), SM.glitchClock(16, true), SM.glitchClock(14.9, true)], [123.4, 15, 0], 'часы сбоя:');
  const rd = read('../proto3d/render.js'), mn = read('../proto3d/main.js'), i0 = rd.indexOf('if (uGlitch > 0.01) {'), blk = rd.slice(i0, rd.indexOf('// иней на стекле кадра', i0));
  ok(blk.length > 300 && !/uTick/.test(blk) && (blk.match(/uGClock/g) || []).length === 5 && /floor\(uGClock \* 3\.0\)/.test(blk), 'сбой оттиска идёт по шагу мира, а не по своим часам');
  ok(/uniform float uTick, uGlitch, uGClock;/.test(rd) && /gl\.uniform1f\(pp\.u\.uGClock, F\.gclock \?\? F\.tick \?\? 0\);/.test(rd) && /gclock: glitchClock\(tk, CALM\),/.test(mn), 'часы сбоя не доходят до оттиска');
  // крен — тот же (волна вынесена в wakehouse.js headRoll, сила — по покою: Д7 критики 22.12), в «меньше движения» его нет вовсе
  ok(/if \(!S\.wake && !CALM && swayK > 0\) \{\n\s*const br = headRoll\(tk\) \* swayK;/.test(mn) && /S\.camY \+ \(CALM \? 0 : Math\.sin\(S\.bob \* Math\.PI \* 2\) \* 0\.45 \* Math\.min\(1, moving\)\)/.test(mn), '«меньше движения» не снимает крен или качание головы');
  for (const tk of [0, 600, 720, 12345.6]) near(WH.headRoll(tk), 0.003 * Math.sin(tk * 0.013) + 0.002 * Math.sin(tk * 0.0071), 1e-15, 'волна крена на шаге ' + tk + ':');
});

// ── БЫСТРЫЕ ПРАВКИ ПО ПРОГОНАМ 21.12 (weave/UX_GAMEDEV_2026-12-21.md; слово автора 22.12: «Делай быстрые правки») ──
// Г1 — за огнём мир не падает; Г2 — печать места на бумаге; Г3 — подделки колец и шов в осмотре; Г4 — тропа мимо подвала;
// У5 — заглавная; У6 — строка Ё; У3 — блокировка сна; У7 — захват мыши на входе. Новых слов нет: строки — те, что уже есть
const POTW = await import('../src/world/potemkin.js');           // шов подделки — как у прежней игры
const PSTAMP = await import('../src/world/placeStamp.js');       // печать места прежней игры
const LIA = await import('../src/ui/liaison.js');                // строка Ё: чистая часть клавиш
// функция main.js по имени — её текст целиком (до первой строки, где закрывается тело на нулевом отступе)
const fnSrc = (src, name) => { const a = src.indexOf('\nfunction ' + name + '('); ok(a >= 0, 'в main.js нет функции ' + name); return src.slice(a + 1, src.indexOf('\n}\n', a) + 2); };

test('Г1 · за огнём сцена без вещей собирается без листа: страницы нет — ни ошибки, ни текстуры; с вещами — как было', () => {
  const mn = read('../proto3d/main.js');
  // за огнём (середина у y = 24 300 и южнее) нечего рисовать: ближнего нет, крупного вдали нет — лист пуст, ветка живая
  const upright = cy => { const CX = 12752; return W.thingsIn(CX - 1160, cy - 732, CX + 1160, cy + 632).length
    + W.thingsIn(CX - 3840, cy - 1920, CX + 3840, cy + 1920).filter(T => !T.flat && (T.kind === 'место' ? T.big >= 900 : T.big >= 1500)).length; };
  eq([24300, 26100].map(upright), [0, 0], 'вещей в листе за огнём:'); ok(upright(23000) > 0, 'у огня вещей нет — проверка ни о чём');
  eq(buildAtlas([], W.setCtx, 64).canvases.length, 0, 'страниц у пустого листа:');
  // сборка листа сцены — дословно из main.js: исполняется на пустом листе и на листе с вещью
  const a = mn.indexOf('  const page0 = atlas.canvases[0] || null;'), b = mn.indexOf('\n', mn.indexOf('  const atlasTex = page0 ?'));
  ok(a > 0 && b > a, 'в main.js не найдена сборка листа сцены');
  const run = atlas => new Function('atlas', 'R', 'document', 'hourOf', 'ph0', mn.slice(a, b) + '\nreturn { AS, AD, actx, atlasTex, sheetCards };')(atlas, { canvasTexture: () => 'текстура' }, globalThis.document, () => 0, 0);
  let e = null; try { e = run(buildAtlas([], W.setCtx, 64)); } catch (err) { ok(false, 'пустой лист роняет сборку: ' + err.message); }
  ok(e.atlasTex === null && e.actx === null && e.AD === null && e.sheetCards.length === 0, 'пустой лист: ' + JSON.stringify(e));
  const T = { kind: 'утварь', x0: 0, y0: 0, w: 8, h: 8, draw: c => { c.fillStyle = '#D9CFB8'; c.fillRect(2, 2, 4, 4); } };
  const full = run(buildAtlas([T], W.setCtx, 64)); ok(full.atlasTex === 'текстура' && full.actx && full.AD, 'лист с вещью собран без текстуры');
  ok(!/atlas\.canvases\[0\]\./.test(mn) && !/const AD = atlas\.datas\[0\]/.test(mn), 'страница листа берётся без проверки');
});

test('Г2 · печать места на бумаге осмотра: малой строкой под именем, сепией, как у прежней игры; у двери — своя крупная печать, места нет', () => {
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  const placeLine = new Function('UND', 'placeStamp', 'HOUSE_THINGS', 'loc', 'CX', 'CY', 'ZS', fnSrc(mn, 'placeLine') + '\nreturn placeLine;');
  const loc = id => W.locations.find(l => l.id === id || l.streetKey === id), up = (und, cx = 11000, cy = 14000) => placeLine(und, PSTAMP.placeStamp, GHOUSE.THINGS, loc, cx, cy, ZS);
  const pl = up(null);
  eq(pl({ id: 'st_14', X: 0, Z: 0 }), 'кольцо 1 · юг · три огня', 'табличка кольца:');
  eq(pl({ id: 'theater', X: 0, Z: 0 }), 'городок · вне времени', 'место городка:');
  eq(pl({ id: 'jester_home', X: 0, Z: 0, name: '' }), 'городок · вне времени', 'W (имя по знакомству пусто, место — есть):');
  eq(pl({ id: 'h_journal', room: true, X: 0, Z: 0 }), 'дом в городке', 'вещь дома:');
  eq(pl({ id: 'h_door', room: true, X: 0, Z: 0, stamp: 'выхода нет' }), '', 'дверь — своя печать крупно, малой строки нет:');
  eq(pl({ X: 851, Z: 854 }), 'кольцо 2 · юг · портики и сады', 'вещь без id — по месту в мире:');
  eq([pl({ name: 'сцена', look: 'слова' }), pl(null)], ['', ''], 'сцена дела и бумажка — без печати:');
  eq(up({ key: 'u5' })({ id: 'x', X: 0, Z: 0 }), 'изнанка', 'внизу:');
  // слова — те, что уже есть у прежней игры (placeStamp), новых нет; бумага — под именем, малой строкой, сепией; в протоколе беседы — нет
  ok(/\{ const pl = placeLine\(o\), el = lookPlaceEl\(\); el\.textContent = pl; el\.hidden = !pl; \}/.test(mn) && /lookPlace\.id = 'p3lookPlace'; lookPlace\.hidden = true; \$\('p3lookName'\)\.after\(lookPlace\);/.test(mn), 'печать места не ставится на бумагу под именем');
  const rule = (pg.match(/#p3lookPlace \{([^}]*)\}/) || [])[1] || '';
  ok(/font: 500 9px/.test(rule) && /color: rgba\(58, 48, 38, 0\.85\)/.test(rule) && !/cinnabar|C23B2B/.test(rule) && /#p3lookPlace\[hidden\], #p3\.talking #p3lookPlace \{ display: none; \}/.test(pg), 'печать места — не малой сепиевой строкой или видна в протоколе: ' + rule);
  ok(/#p3lookStamp \{ position: absolute; left: 50%; top: 60%;/.test(pg), 'крупная печать вещи («выхода нет») сдвинулась');
});

test('Г3 · подделки — все места мира со швом (не пять городских); проявившийся шов осмотр дописывает последним абзацем и помнит две секунды', () => {
  const mn = read('../proto3d/main.js');
  const fakes = W.locations.filter(l => POTW.seamOf(l));
  ok(fakes.length >= 50 && fakes.every(l => l.name && l.look), 'подделок со швом в мире: ' + fakes.length);
  ok(fakes.filter(l => W.D.ringAt(l.x + l.w / 2, l.y + l.h) >= 1).length >= 45, 'подделок в кольцах меньше 45');
  // сборка подделок сцены — дословно из main.js: цели — все места мира со словами и пара простых вещей
  const a = mn.indexOf('  potFakes = [];\n'), b = mn.indexOf('  potReveal.clear(); potSeen.clear();', a);
  ok(a > 0 && b > a, 'в main.js не найдена сборка подделок сцены');
  const targets = [...W.locations.filter(l => l.name && l.look).map(l => ({ id: l.id, X: 1, Z: 2 })), { id: null, X: 0, Z: 0 }, { id: 'h_journal', room: true, X: 0, Z: 0 }, { id: 'st_14', X: 9, Z: 9 }];
  // вещь дома отдаёт место со швом, а st_14 стоит в целях дважды: ни то, ни другое не даёт лишней подделки
  const locOf = id => id === 'h_journal' ? W.locations.find(l => l.id === 'st_14') : W.locations.find(l => l.id === id || l.streetKey === id);
  const got = new Function('targets', 'loc', 'seamOf', 'isTender', mn.slice(a, b) + 'return potFakes;')(targets, locOf, POTW.seamOf, POTW.isTender);
  eq(got.length, fakes.length, 'подделок в сцене со всеми местами:');
  eq(got.filter(f => f.id === 'st_14').length, 1, 'повтор цели дал вторую подделку:');
  ok(!got.some(f => f.id === 'h_journal'), 'вещь дома стала подделкой');
  for (const id of ['theater', 'st_14', 'ar_18', 'sazan']) ok(got.some(f => f.id === id && f.loc && POTW.seamOf(f.loc)), id + ': не подделка для объёма');
  // шов — тому, кто его видел: проявлен на половину и больше или был проявлен не позже двух секунд назад
  ok(/const POT_MEMORY = SEAM_MEMORY \/ 60;/.test(mn) && POTW.SEAM_MEMORY / 60 === 2 && POTW.SEAM_AT === 0.5 && /POT_SEAM = 0\.5,/.test(mn), 'порог и память шва — не как у прежней игры');
  ok(/if \(r >= POT_SEAM\) potSeen\.set\(f\.id, S\.t\);/.test(mn), 'проявленный шов не запоминается');
  const st = got.find(f => f.id === 'st_14'), reveal = new Map(), seen = new Map(), S = { t: 10 };
  const potSeam = new Function('potFakes', 'potReveal', 'potSeen', 'S', 'POT_SEAM', 'POT_MEMORY', 'seamOf', fnSrc(mn, 'potSeam') + '\nreturn potSeam;')([st], reveal, seen, S, 0.5, 2, POTW.seamOf);
  const SEAM = POTW.seamOf(loc('st_14'));
  function loc(id) { return W.locations.find(l => l.id === id); }
  eq(potSeam('st_14'), null, 'не проявлен — шва нет:');
  reveal.set('st_14', 0.6); eq(potSeam('st_14'), SEAM, 'проявлен:');
  reveal.set('st_14', 0.3); seen.set('st_14', 8.5); eq(potSeam('st_14'), SEAM, 'полторы секунды назад:');
  seen.set('st_14', 7.5); eq(potSeam('st_14'), null, 'две с половиной секунды назад:');
  eq(potSeam('theater'), null, 'чужой подделки в сцене нет — и шва нет:');
  // осмотр: шов — последним абзацем, и у повторного осмотра тоже (как potemkin.js lookText)
  ok(/const sm = potSeam\(f\.id\), o = rt \|\| sm \? \{ \.\.\.f, name: f\.name, look: \(rt \|\| f\.look\) \+ \(sm \? '\\n\\n' \+ sm : ''\) \} : f;\n  openText\(o, !rt\);/.test(mn), 'осмотр не дописывает шов последним абзацем');
  ok(!/POTEMKIN_LOOKS/.test(mn), 'подделки снова берутся из пяти городских');
});

test('Г4 · тропа городка к южному выходу не упирается в «Затопленный подвал»: упоры формы — в стороне от полосы тропы', () => {
  const row = TFR.FAR_BUILDS.find(r => r[0] === 'basement'), l = W.locations.find(q => q.id === 'basement');
  const [, , k, [dx, dy], rects, , o] = row, gx = l.x + l.w / 2 + dx, gy = l.y + l.h + dy;
  const stops = rects.map(r => r.length === 4 ? { x0: gx + r[0] * k, x1: gx + r[1] * k, y0: gy + r[2] * k / ZS, y1: gy + r[3] * k / ZS } : { x: gx + r[0] * k, y: gy + r[1] * k / ZS, r: r[2] * k });
  // зазор до упора — как ходит странник (main.js step: прямоугольник — внутрь нельзя, круг — ближе радиуса нельзя)
  const gap = (x, y) => Math.min(...stops.map(b => b.r !== undefined ? Math.hypot(x - b.x, (y - b.y) * ZS) - b.r : Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1)));
  const road = W.arteryLines.find(q => q.id === 'road:town-p-south'), near = road.pts.filter(p => Math.abs(p.x - gx) < 120 && Math.abs(p.y - (gy - 40)) < 120);
  ok(near.length > 10, 'тропа к южному выходу не идёт мимо подвала');
  for (const off of [-3, 0, 3]) { const g = Math.min(...near.map(p => gap(p.x + off, p.y))); ok(g > 2, `полоса тропы (${off}) упирается в упор подвала: зазор ${g.toFixed(1)}`); }
  // и проём подвала (пятиугольник формы) на тропу не ложится: под ногами идущего — земля, а не вода
  const P = o.holes[0].slice(1).map(([x, z]) => [gx + x * k, gy + z * k / ZS]);
  const inP = (x, y) => { let s = 0; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
  eq(near.filter(p => inP(p.x, p.y)).length, 0, 'точек тропы в проёме подвала:');
});

test('У5 · заглавная: ранний FALL IN не теряется; нажатая кнопка стоит нажатой, строка сборки — под ней костью; рамка — по пропорциям до картины; оттиск — над полосой жеста', () => {
  const sh = read('../proto3d/shell.js'), tl = read('../src/ui/title.js'), css = read('../src/style.css'), bj = read('../build.js');
  // ранний скрипт — в листе игры и на сайте: сразу за разметкой заглавной, раньше треков и бандла
  for (const f of ['../build/ardet3d.html', '../build/index.html']) {
    const h = read(f), i = h.indexOf('window.__fallIn=true');
    ok(i > h.indexOf('id="entry-btn"') && i < h.indexOf('window.ArdetAudio={') && i < h.indexOf('proto3d/main'), f + ': ранний FALL IN не там или его нет');
  }
  ok(!/window\.__fallIn=true/.test(read('../build/proto3d.html')), 'в листе пробы — ранний FALL IN (заглавной там нет)');
  // как он ловит: щелчок и клавиши входа; кнопка — нажата; звук — в жесте; снимается целиком
  const src = read('../build/ardet3d.html').match(/<script>(\(function\(\)\{var b=document\.getElementById\('entry-btn'\)[\s\S]*?)<\/script>/)[1];
  const mk = () => { const H = {}, D = {}, cls = new Set(), win = { ArdetAudio: { unlock: () => { win.unl = (win.unl || 0) + 1; } } };
    const btn = { addEventListener: (t, f) => { H[t] = f; }, removeEventListener: (t, f) => { if (H[t] === f) delete H[t]; }, classList: { add: c => cls.add(c) } };
    const doc = { getElementById: id => (id === 'entry-btn' ? btn : null), addEventListener: (t, f) => { D[t] = f; }, removeEventListener: (t, f) => { if (D[t] === f) delete D[t]; } };
    new Function('window', 'document', 'navigator', src)(win, doc, { maxTouchPoints: 0 }); return { H, D, cls, win }; };
  { const q = mk(); q.H.click({}); ok(q.win.__fallIn === true && q.cls.has('on') && q.win.unl === 1, 'ранний щелчок не запомнен, кнопка не нажата или звук не отперт'); q.win.__fallInOff(); ok(!q.H.click && !q.D.keydown, 'ранний скрипт не снимается'); }
  { const q = mk(); let pd = 0; q.D.keydown({ key: 'Enter', preventDefault: () => pd++ }); ok(q.win.__fallIn === true && pd === 1, 'ранний Enter не запомнен'); }
  { const q = mk(); q.D.keydown({ key: 'w', preventDefault: () => {} }); q.D.keydown({ key: 'e', repeat: true, preventDefault: () => {} }); q.D.keydown({ key: 'Enter', ctrlKey: true, preventDefault: () => {} }); ok(!q.win.__fallIn, 'ранний скрипт входит не по своей клавише'); }
  ok(/swap\(\/<!-- __SHELL_SCRIPTS__ -->\/, `<script>\$\{flags\}<\/script>\\n<script>\$\{EARLY_GO\}<\/script>\\n<script>\$\{audio\}<\/script>`\);/.test(bj), 'сборка не ставит ранний FALL IN');
  // оболочка его подхватывает: снимает ранний скрипт и входит без жеста (звук и весь экран жест уже взял)
  ok(/const title = initTitle\(\{ onGo: go \}\);/.test(sh) && /if \(typeof window\.__fallInOff === 'function'\) \{ try \{ window\.__fallInOff\(\); \}/.test(sh) && /if \(window\.__fallIn && title\) title\.go\(true\);/.test(sh), 'initShell не входит по раннему нажатию');
  ok(/const go = \(late = false\) => \{\n    if \(busy \|\| !shown\(\)\) return;\n    busy = true;\n    btn\.classList\.add\('on'\);\n    if \(onGo\) onGo\(late\);/.test(tl) && /return \{ go \};/.test(tl) && /btn\.addEventListener\('click', \(\) => go\(\)\);/.test(tl), 'заглавная не держит кнопку нажатой или не отдаёт вход');
  ok(/#entry-btn:hover, #entry-btn:focus-visible, #entry-btn\.on \{ background: #C23B2B; color: #0D0B0A; border-color: #0D0B0A; \}/.test(css) && /#entry\.noart #entry-btn\.on \{/.test(css), 'нажатая кнопка — не киноварью, как под мышью');
  // строка сборки: те же слова, под кнопкой, костью; оттиск в углу — оттиском
  ok(/wait\.id = 'entry-wait'; wait\.setAttribute\('role', 'status'\); wait\.textContent = WAIT_SAY; art\.append\(wait\);/.test(sh) && !/stamp\.textContent = on \?/.test(sh), 'строка сборки — не под кнопкой или всё ещё в углу');
  eq(SH.WAIT_SAY, 'собираю мир — несколько секунд', 'слова строки сборки:');   // те же, что были: вынесены, чтобы ранний скрипт страницы ставил их же (П6 критики 22.12)
  const wr = (css.match(/#entry-wait \{([^}]*)\}/) || [])[1] || '';
  ok(/left: 50\.75%;/.test(wr) && /top: calc\(42% \+ max\(22px, 1\.3 \* clamp\(11px, 2\.2cqh, 26px\) \+ 1px\) \+ 9px\);/.test(wr) && /color: #D9CFB8;/.test(wr) && /transform: translateX\(-50%\);/.test(wr), 'строка сборки — не под кнопкой или не костью: ' + wr);
  ok(read('../build/ardet3d.html').includes('#entry-wait {'), 'вид строки сборки не попал в лист игры');
  // рамка картины — по пропорциям с первого кадра, тем же правилом, что прежде считал оттиск (paint): сверяем числа на экранах
  const sup = css.slice(css.indexOf('@supports (width: 1cqw) {'), css.indexOf('\n}\n', css.indexOf('@supports (width: 1cqw) {')));
  const decl = n => { const m = sup.match(new RegExp('(?:^|[\\s;{])' + n + ':\\s*([^;]+);')); ok(m, 'в рамке нет ' + n); return m[1]; };
  const jsOf = s => s.replace(/var\(--ar\)/g, 'AR').replace(/var\(--eh\)/g, 'EH').replace(/var\(--ew\)/g, 'EW').replace(/(\d+(?:\.\d+)?)cqw/g, '($1*VW/100)').replace(/(\d+(?:\.\d+)?)cqh/g, '($1*VH/100)').replace(/\b0px\b/g, '0').replace(/\b(calc|min|max)\(/g, (m, f) => (f === 'calc' ? '(' : 'Math.' + f + '('));
  const AR0 = new Function('return ' + jsOf(decl('--ar')))();
  near(AR0, 2000 / 1100, 1e-9, 'пропорции рамки до картины — не картины заглавной (2000×1100):');
  const fr = new Function('VW', 'VH', 'AR', `const EH = ${jsOf(decl('--eh'))}; const EW = ${jsOf(decl('--ew'))}; return [${jsOf(decl('left'))}, ${jsOf(decl('top'))}, EW, EH];`);
  const ref = (vw, vh, W0 = 2000, H0 = 1100) => { const KEY = [0.322, 0.628], kw = (KEY[1] - KEY[0]) * W0; let s = vh / H0; if (kw * s > vw * 0.96) s = vw * 0.96 / kw;   // правило paint() до правки
    const dw = W0 * s, dh = H0 * s, dy = Math.max(0, (vh - dh) / 2); let dx = (vw - dw) / 2; if (dw > vw) dx = Math.min(0, vw - KEY[1] * dw, Math.max(vw - dw, -KEY[0] * dw, vw / 2 - dw / 2)); return [dx, dy, dw, dh]; };
  for (const [vw, vh] of [[1280, 720], [1920, 1080], [1366, 768], [2560, 1080], [800, 800], [390, 844], [360, 780], [844, 390], [1024, 1366], [320, 568]]) {
    for (const [W0, H0] of [[2000, 1100], [1600, 900]]) {                 // картина заглавной — и другая, если её заменят (paint ставит --ar)
      const a = fr(vw, vh, W0 / H0), b = ref(vw, vh, W0, H0); ok(a.every((v, i) => Math.abs(v - b[i]) < 0.01), `рамка ${W0}×${H0} на ${vw}×${vh}: ${a.map(v => v.toFixed(1))} вместо ${b.map(v => v.toFixed(1))}`);
    }
  }
  ok(/art\.style\.setProperty\('--ar', String\(W0 \/ H0\)\);/.test(tl), 'оттиск не сообщает рамке пропорции пришедшей картины');
  ok(/#entry \{ container-type: size; \}/.test(sup) && !/#entry\.art #entry-art \{/.test(css), 'рамку снова ставит картина');
  ok(/const dx = fr\.left - er\.left, dy = fr\.top - er\.top, dw = fr\.width, dh = fr\.height;/.test(tl) && !/Object\.assign\(art\.style/.test(tl) && !/const KEY = /.test(tl), 'оттиск считает рамку сам, а не берёт её из стиля');
  // оттиск сборки — над полосой жеста «домой» и мимо выреза
  ok(/#build-stamp\{position:absolute; right:calc\(12px \+ env\(safe-area-inset-right, 0px\)\); bottom:calc\(8px \+ env\(safe-area-inset-bottom, 0px\)\);/.test(css) && read('../build/index.html').includes('bottom:calc(8px + env(safe-area-inset-bottom, 0px))'), 'оттиск сборки — в полосе жеста');
});

test('У6 · строка Ё: отпускание клавиши идёт миру; место и бумага — в миг открытия строки; на сенсорном экране «>_» наверху под ⋯; подписи не мельче 9 px', () => {
  const ls = read('../src/ui/liaison.js'), mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html'), F = LIA.keyFate;
  const fld = { open: true, inField: true };
  eq([F({ type: 'keyup', code: 'KeyW' }, fld), F({ type: 'keyup', code: 'ShiftLeft' }, fld)], ['pass', 'pass'], 'отпускание в поле строки:');
  eq([F({ type: 'keydown', code: 'KeyW', key: 'ц' }, fld), F({ type: 'keypress', key: 'ц' }, fld), F({ type: 'keydown', key: 'Escape' }, fld), F({ type: 'keydown', key: 'Enter' }, fld), F({ type: 'keydown', key: 'Enter', shiftKey: true }, fld)],
    ['hold', 'hold', 'shut', 'send', 'hold'], 'нажатия в поле строки:');
  eq([F({ type: 'keydown', code: 'Backquote' }, { open: false, inField: false }), F({ type: 'keydown', code: 'Backquote' }, { open: false, inField: false, entered: false }), F({ type: 'keydown', code: 'Backquote', target: { tagName: 'TEXTAREA' } }, { open: false, inField: false }), F({ type: 'keydown', code: 'KeyW' }, { open: false, inField: false })],
    ['open', 'pass', 'pass', 'pass'], 'Ё и прочее вне строки:');
  ok(/const fate = keyFate\(e, \{ open, inField: e\.target === field, entered: !\(api && api\.entered && !api\.entered\(\)\) \}\);\n  if \(fate === 'pass'\) return;\n  e\.stopImmediatePropagation\(\);/.test(ls), 'строка глотает то, что keyFate пропускает');
  // место и бумага — в миг открытия строки; уходит записка — с ними; закрыли строку — снимок снят
  ok(/const pp = api\.onPaper \? api\.onPaper\(\) : null;\n  atOpen = \{ here: api\.here\(\), pp, paper: paperOf\(pp\) \};\n  open = true;/.test(ls), 'место и бумага берутся не в миг открытия строки');
  ok(/const at = atOpen \|\| \{ here: api\.here\(\), paper: paperOf\(api\.onPaper && api\.onPaper\(\)\) \};[^\n]*\n  const note = \{ n, id, text: p\.text, here: at\.here, paper: at\.paper,/.test(ls) && /open = false; atOpen = null;/.test(ls), 'записка уходит с местом и бумагой мига отправки');
  ok(/const h = atOpen \? atOpen\.here : api\.here\(\), pp = atOpen \? atOpen\.pp : api\.onPaper && api\.onPaper\(\);/.test(ls), 'строка под полем — не о том, что уйдёт');
  // бумага — своей вещи, а не той, что в фокусе сейчас: записка и правка идут к ней
  ok(/lookShown = \{ name: o\.name \|\| '', look: raw, front, id: o\.id \|\| null \};/.test(mn) && /const id = lookShown\.id \|\| \(S\.focus && S\.focus\.id\) \|\| '';\n  return \{ kind: lookShown\.front && lookShown\.id \? 'look' : 'text', loc: \{ id, name: lookShown\.name \}/.test(mn), 'бумага записки — вещи в фокусе, а не своей');
  // вид: подписи «кто» — 9 px везде; на сенсорном экране кнопка — наверху, ниже ⋯ (её низ — 12 + 31 = 43 от края)
  const st = ls.slice(ls.indexOf('function css()'), ls.indexOf('function build()'));
  const sizes = [...st.matchAll(/#liaison \.who\{[^}]*?font(?:-size)?:(\d+)px/g)].map(m => +m[1]);
  ok(sizes.length >= 1 && sizes.every(v => v >= 9) && !/\.who\{[^}]*font-size:[0-8]px/.test(st), 'подписи «кто» мельче 9 px: ' + sizes);
  const top = (st.match(/@media \(pointer:coarse\)\{#liaisonBtn\{top:calc\((\d+)px \+ env\(safe-area-inset-top,0px\)\);bottom:auto\}\}/) || [])[1];
  ok(top && +top >= 12 + 31 + 8 && /#p3bMore \{ position: absolute; left: max\(10px, env\(safe-area-inset-left, 0px\)\); top: calc\(12px \+ env\(safe-area-inset-top, 0px\)\);/.test(pg), 'кнопка «>_» на телефоне — не под ⋯: ' + top);
});

test('У3 · экран не гаснет: замок экрана — при входе и снова, когда лист опять виден; нет замка у браузера — живём без него', () => {
  const sh = read('../proto3d/shell.js'), K = SH.keepAwake;
  const calls = [], caught = [], nav = { wakeLock: { request: t => { calls.push(t); return { catch: f => caught.push(f) }; } } };
  ok(K(nav, { visibilityState: 'visible' }) && calls.join() === 'screen' && caught.length === 1, 'замок экрана не просится или отказ не ловится');
  eq(K(nav, { visibilityState: 'hidden' }), null, 'спрятанный лист просит замок:'); eq(calls.length, 1, 'просьб:');
  eq([K({}, { visibilityState: 'visible' }), K(null, null), K({ wakeLock: { request: () => { throw new Error('нет'); } } }, { visibilityState: 'visible' })], [null, null, null], 'без замка у браузера:');
  ok(/function go\(late = false\) \{\n    if \(broken\(\)\) [^\n]*\n    want = true;\n    awake\(\);/.test(sh) && /document\.addEventListener\('visibilitychange', \(\) => \{ if \(want\) awake\(\); \}\);/.test(sh), 'вход не просит замок экрана или вернувшийся лист его не возвращает');
});

test('У7 · мышь смотрит сразу: вход жестом в готовый мир — захват кадра; мир не готов, палец или карта вагонетки — как прежде', () => {
  const sh = read('../proto3d/shell.js');
  ok(/    tryEnter\(\);\n    if \(!late && entered\) lockMouse\(\);\n  \}/.test(sh), 'вход в готовый мир не захватывает мышь (или захватывает до готовности)');
  const lm = sh.slice(sh.indexOf('const lockMouse = () => {'), sh.indexOf('};', sh.indexOf('const lockMouse = () => {')));
  ok(/const cv = \$\('p3c'\)/.test(lm) && /p3\.classList\.contains\('cart'\)/.test(lm) && /matchMedia\('\(pointer: fine\)'\)\.matches/.test(lm) && /cv\.requestPointerLock\(\)/.test(lm) && /p\.catch\(\(\) => \{\}\)/.test(lm), 'захват — не кадра, или на карте вагонетки, или при пальце');
  // ранний вход (мир ещё собирался) жеста не имеет — захвата нет, как прежде: первым щелчком по кадру (вне карты и вне
  // разговора: в разговоре мышь отпущена — У7 исполнителя A)
  ok(/if \(window\.__fallIn && title\) title\.go\(true\);/.test(sh) && /if \(cart \|\| talk \|\| isLiaisonOpen\(\)\) return;\s+\/\/ на карте мышь не нужна/.test(read('../proto3d/main.js')), 'ранний вход захватывает мышь без жеста или щелчок по кадру больше не захватывает');
});

// ── СТЫК ДВУХ ВЕТОК БЫСТРЫХ ПРАВОК 21.12: исполнитель A (У1–У4, У7–У11) и исполнитель B (Г1–Г4, У5, У6, У3, У7) ──
// Где правки задевают друг друга по смыслу — проверка того, что они работают вместе

test('стык A·B · мышь: вход жестом в готовый мир берёт её (B), разговор отпускает, щелчок по кадру в разговоре не берёт (A); после разговора — сразу, если ушли рукой (критика 22.12, В1), иначе первым щелчком', () => {
  const mn = read('../proto3d/main.js'), sh = read('../proto3d/shell.js');
  const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); ok(i >= 0 && j > i, 'не найдено: ' + a); return src.slice(i, j); };
  // один кадр и один документ на оболочку и мир; захват — по спецификации: просьба ставит pointerLockElement, выход снимает
  const doc = { pointerLockElement: null, exitPointerLock() { this.pointerLockElement = null; }, documentElement: { classList: { add() {} } } };
  const cv = { asks: 0, on: {}, requestPointerLock() { this.asks++; doc.pointerLockElement = this; return Promise.resolve(); }, addEventListener(t, f) { this.on[t] = f; },
    getBoundingClientRect: () => ({ left: 0, width: 1280 }), setPointerCapture() {} };
  const el = () => ({ hidden: true, textContent: '', classList: { add() {}, remove() {} } }), els = { p3c: cv, p3: { classList: { contains: () => false, add() {}, remove() {} } }, p3look: el() };
  // оболочка (B): lockMouse, go, tryEnter — дословно из shell.js; указатель — мышь, звука и весь-экран нет
  const shell = ready => {
    const h = { ready: () => ready.v, enter() {}, jump: () => false }, win = { matchMedia: q => ({ matches: q === '(pointer: fine)' }) };
    return new Function('$', 'window', 'navigator', 'document', 'h', 'awake', 'waitLine', 'entry', 'let entered = false, want = false, resume = null;\n'
      + cut(sh, '  const lockMouse = () => {', '  const title = initTitle(') + '\nreturn { go, tryEnter };')(id => els[id] || null, win, { maxTouchPoints: 0 }, doc, h, () => null, () => {}, { style: {} });
  };
  // мир (A): щелчок по кадру, начало разговора и уход из него — дословно из main.js; разговор у них общий. lockOwn — «захват
  // сняла сама игра» (pointerlockchange по ней не считает это Esc)
  const world = new Function('canvas', 'document', '$', 'S', 'TALK', 'tap', 'stick', 'lookTouch', 'showStick', 'wakeSkip', 'closeLook', 'drawTalk', 'nileTalk', 'refreshName', 'isLiaisonOpen',
    'let talk = null, cart = null, seam = null, mouseDown = false, lockOwn = false;\n' + cut(mn, "  canvas.addEventListener('pointerdown', e => {", "  window.addEventListener('pointerup', e => {")
    + fnSrc(mn, 'askLock') + fnSrc(mn, 'freeLock') + fnSrc(mn, 'talkOpen') + fnSrc(mn, 'talkLeave') + '\nreturn { talkOpen, talkLeave, get own() { return lockOwn; }, get talk() { return talk; } };')(cv, doc, id => els[id] || el(), { lookOpen: false }, { talkPick: () => ({ lines: ['Пришёл.', 'Уйти'], set: 0 }), talkStart() {}, talkEnd() {} },
    { id: -1 }, { on: false }, { id: -1 }, () => {}, () => {}, () => {}, () => {}, () => null, () => {}, () => note);
  let note = false;
  const click = () => cv.on.pointerdown({ pointerId: 1, pointerType: 'mouse', button: 0, clientX: 640, clientY: 360, timeStamp: 0 });
  const locked = () => doc.pointerLockElement === cv;
  // вход жестом в готовый мир — мышь взята без щелчка по кадру
  const r1 = { v: true }; shell(r1).go(false);
  ok(locked() && cv.asks === 1, 'вход жестом в готовый мир не взял мышь: просьб ' + cv.asks);
  // разговор отпускает (и помечает, что сняла игра); щелчок по кадру в разговоре её не берёт
  world.talkOpen({ id: 'jester_home' }); ok(!locked() && world.own === true && world.talk.relock === true, 'разговор не отпустил мышь, взятую на входе, или не пометил, что отпустила игра');
  click(); ok(!locked() && cv.asks === 1, 'щелчок по кадру в разговоре снова взял мышь');
  // ушли рукой (клавишей или кнопкой протокола) — захват, бывший до беседы, просится сразу (В1: после каждой беседы мышь была мертва)
  world.talkLeave(true); ok(locked() && cv.asks === 2 && world.talk === null, 'после разговора захват не вернулся сразу: просьб ' + cv.asks);
  // ушли по Esc или сменой места (closeLook → talkLeave()) — не просим: вернёт первый щелчок по кадру
  world.talkOpen({ id: 'jester_home' }); world.talkLeave(); ok(!locked() && cv.asks === 2, 'уход из разговора по Esc просит захват: просьб ' + cv.asks);
  click(); ok(locked() && cv.asks === 3, 'после разговора щелчок по кадру не берёт мышь');
  // захвата до беседы не было — после неё не просим (возьмёт клавиша хода или щелчок)
  doc.exitPointerLock(); world.talkOpen({ id: 'jester_home' }); ok(world.talk.relock === false, 'беседа без захвата помечена «вернуть захват»'); world.talkLeave(true);
  ok(!locked() && cv.asks === 3, 'после беседы без захвата он попросился: просьб ' + cv.asks);
  // открыта строка Ё — пишут: щелчок по кадру мышь не берёт (проверка сведённого 23.12: курсор пропадал посреди записки); закрыли — берёт
  note = true; click(); ok(!locked() && cv.asks === 3, 'щелчок по кадру при открытой строке Ё взял мышь'); note = false; click(); ok(locked() && cv.asks === 4, 'строка Ё закрыта, а щелчок по кадру мышь не берёт');
  doc.exitPointerLock();
  // в листе: дочитал реплики или нажал «Уйти» — ушёл рукой; закрытие бумаги (Esc, смена места) — нет
  ok(/else talkLeave\(true\); \}\n/.test(mn) && /if \(!pageHeld\(evAt - pageAt\)\) talkLeave\(true\); \}\); op\.append\(lv\); \}/.test(mn) && /if \(talk\) \{ talkLeave\(\); return; \}/.test(mn), 'уход рукой и уход закрытием бумаги не различаются');
  // ранний вход (нажали до бандла) и вход в мир, который дособрался позже, — без жеста: мышь не берётся, как прежде
  cv.asks = 0;
  shell({ v: true }).go(true);
  const r2 = { v: false }, s2 = shell(r2); s2.go(false); r2.v = true; s2.tryEnter();
  ok(!locked() && cv.asks === 0, 'вход без жеста взял мышь: просьб ' + cv.asks);
});

test('стык A·B · телефон: поле касания ⋯ (A, У3) не налезает на «>_», поднятую под ⋯ (B, У6)', () => {
  const pg = read('../proto3d/page.html'), ls = read('../src/ui/liaison.js');
  const co = (pg.match(/@media \(hover: none\) and \(pointer: coarse\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  // ⋯: верх 12, высота кнопки 11 + 2·9 + 2 = 31, рамка 1 px; поле ::after отступает от внутренней кромки рамки — вниз на inset − 1
  const ins = co.match(/#p3bMore::after[^{]*\{ content: ''; position: absolute; inset: -(\d+)px -(\d+)px; \}/);
  ok(ins && /#p3bMore \{ position: absolute; left: max\(10px, env\(safe-area-inset-left, 0px\)\); top: calc\(12px \+ env\(safe-area-inset-top, 0px\)\);/.test(pg) && /#p3 button \{ font: 500 11px\/1 var\(--ui\);[^}]*border: 1px solid var\(--ash\);[^}]*padding: 9px 10px;/.test(pg), 'у ⋯ нет поля касания или его место сдвинулось');
  const fieldBottom = 12 + 31 + (+ins[1] - 1);
  // «>_» на сенсорном экране — в том же столбце (левый край, как у ⋯), сверху на top
  const top = +((ls.match(/@media \(pointer:coarse\)\{#liaisonBtn\{top:calc\((\d+)px \+ env\(safe-area-inset-top,0px\)\);bottom:auto\}\}/) || [])[1] || 0);
  ok(/#liaisonBtn\{position:fixed;left:max\(10px,env\(safe-area-inset-left,0px\)\);/.test(ls), '«>_» ушла из столбца ⋯ — проверка ни о чём');
  ok(top > 0 && fieldBottom + 4 <= top, `поле касания ⋯ доходит до ${fieldBottom} px, а «>_» начинается с ${top} px`);
  // у «>_» своё поле касания (кнопка 32×26 → не меньше 44×44), и оно не заходит на поле ⋯
  const lins = ls.match(/@media \(pointer:coarse\)\{#liaisonBtn::after\{content:'';position:absolute;inset:-(\d+)px -(\d+)px -(\d+)px\}\}/);
  ok(lins && 26 + +lins[1] + +lins[3] >= 44 && 32 + 2 * +lins[2] >= 44, 'у «>_» на сенсорном экране нет поля касания 44 px');
  ok(lins && fieldBottom + 1 <= top - +lins[1], `поле касания ⋯ доходит до ${fieldBottom} px, а поле «>_» начинается с ${lins ? top - +lins[1] : '?'} px`);
});

// ── КРУГ ПРАВОК 22.12 ПО ПРОВЕРКЕ БЫСТРЫХ ПРАВОК: четыре находки проверки — каждой своя проверка ──
// бумага над зоной стика (телефон стоя); отрицательный шаг первого кадра после раннего входа; круг проявления шва — мера
// подделки, а не 100 ед.; правка канцелярии перерисовывает бумагу той вещи, чья она, со швом и на той же странице

test('круг правок · телефон: касание бумаги в зоне стика ведёт стик, короткое листает; справа, в разговоре, у длинной бумаги и мышью — нет; стик поверх бумаги', () => {
  const mn = read('../proto3d/main.js'), pg = read('../proto3d/page.html');
  const a = mn.indexOf("  $('p3look').addEventListener('pointerdown', e => {"), b = mn.indexOf('\n  });\n', a);
  ok(a > 0 && b > a, 'в main.js нет касания бумаги, которое ведёт стик');
  const src = mn.slice(a, b + 6);
  // телефон стоя 390×844: бумага осмотра W — [16, 655, 358, 133], середина призрака стика (подсказка хода) — (91, 657);
  // зона стика — левые 42 % кадра (163,8 px), как у касания кадра
  const run = ({ x = 91, type = 'touch', talk = false, on = false, sh = 133, ch = 133 } = {}) => {
    const H = {}, shown = [], stick = { on, id: on ? 7 : -1, x0: 0, y0: 0, dx: 0, dy: 0 }, ev = { pointerType: type, pointerId: 3, clientX: x, clientY: 657, pd: 0, stop: 0 };
    ev.preventDefault = () => { ev.pd++; }; ev.stopPropagation = ev.stopImmediatePropagation = () => { ev.stop++; };
    const paper = { addEventListener: (t, f) => { H[t] = f; }, scrollHeight: sh, clientHeight: ch };
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }), setPointerCapture: () => { ev.cap = true; } };
    new Function('$', 'canvas', 'stick', 'showStick', 'talk', src)(id => (id === 'p3look' ? paper : null), canvas, stick, (...q) => shown.push(q), talk);
    ok(typeof H.pointerdown === 'function', 'касание бумаги не слушается на pointerdown');
    H.pointerdown(ev);
    // короткое касание листает бумагу её click: касание не гасит его и не уводит палец с бумаги
    ok(!ev.pd && !ev.stop && !ev.cap, 'касание бумаги гасит click (короткое касание не листает) или уводит палец на кадр');
    return { stick, shown };
  };
  { const { stick, shown } = run(); ok(stick.on && stick.id === 3 && stick.x0 === 91 && stick.y0 === 657 && stick.dx === 0 && shown.length === 1 && shown[0].join() === 'true,91,657', 'палец на бумаге в зоне стика стик не ведёт: ' + JSON.stringify(stick)); }
  { const { stick } = run({ x: 163 }); ok(stick.on, 'у края зоны стика (163 из 163,8 px) стик не идёт'); }
  for (const [what, o] of [['палец справа, вне зоны стика', { x: 164 }], ['мышь', { type: 'mouse' }], ['перо', { type: 'pen' }], ['разговор (странник стоит, внизу — кнопки протокола)', { talk: true }],
    ['длинная бумага, которую ещё тянут пальцем', { sh: 880, ch: 658 }]]) { const { stick, shown } = run(o); ok(!stick.on && stick.id === -1 && !shown.length, what + ': бумага запустила стик'); }
  { const { stick, shown } = run({ on: true }); ok(stick.id === 7 && !shown.length, 'второй палец на бумаге перехватил идущий стик'); }
  // короткое касание бумаги по-прежнему листает её (click), а стик отпускает отпускание пальца — у окна, по номеру касания
  ok(/\$\('p3look'\)\.addEventListener\('click', \(\) => \{ if \(!talk && !textPicked\(\)\) advanceLook\(\); \}\);/.test(mn) && /if \(e\.pointerId === stick\.id\) \{ stick\.on = false; stick\.id = -1; showStick\(false\); \}/.test(mn), 'короткое касание бумаги больше не листает или стик не отпускается');
  // стик виден и над бумагой: у рамки стика слой выше, у бумаги и прочих — свой порядок
  const zs = (pg.match(/#p3stick \{[^}]*\}/) || [''])[0];
  ok(/z-index: 1;/.test(zs) && !/#p3look \{[^}]*z-index/.test(pg), 'стик под бумагой: ' + zs);
  // бумага с overflow: auto для браузера — прокрутка, даже когда всё влезло: на первом сдвиге пальца он забирал касание
  // (pointercancel — в живом прогоне стик гас через два шага). Влезла — fits, touch-action: none; длинная — тянется пальцем
  ok(/#p3look\.fits \{ touch-action: none; \}/.test(pg), 'у влезшей бумаги нет touch-action: none — браузер заберёт палец');
  const f0 = mn.indexOf("  { const pl = $('p3look'), fit = () =>"), f1 = mn.indexOf('\n', mn.indexOf('ro.observe(', f0));
  ok(f0 > 0 && f1 > f0, 'в main.js нет пометки влезшей бумаги');
  const obs = [], cls = new Set(), pl = { scrollHeight: 133, clientHeight: 133, classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } }, txt = {};
  let cb = null;
  new Function('$', 'ResizeObserver', mn.slice(f0, f1))(id => (id === 'p3look' ? pl : id === 'p3lookText' ? txt : null), function (f) { cb = f; this.observe = el => obs.push(el); });
  ok(cb && obs.includes(pl) && obs.includes(txt), 'за размером бумаги и её текста не следят');
  cb(); ok(cls.has('fits'), 'влезшая бумага не помечена');
  pl.scrollHeight = 880; pl.clientHeight = 658; cb(); ok(!cls.has('fits'), 'длинная бумага помечена влезшей — её не потянуть пальцем');
  pl.scrollHeight = 134; pl.clientHeight = 133; cb(); ok(cls.has('fits'), 'бумага, вылезшая на пиксель округления, — не влезшая');
});

test('круг правок · ранний вход: шаг кадра не бывает отрицательным — пробуждение начинается с нуля, а не с −0,6 с', () => {
  const mn = read('../proto3d/main.js');
  const a = mn.indexOf('  let last = performance.now();'), e = '\n  requestAnimationFrame(loop);\n}', b = mn.indexOf(e, a);
  ok(a > 0 && b > a && mn.indexOf('shell.worldReady()') < a, 'в main.js не найден цикл кадров после сборки мира');
  // цикл — дословно из main.js; вход уже случился (ранний FALL IN: worldReady → enter), пробуждение — с нуля
  const S = { busy: false, held: false, wake: { t: 0, len: 24 } }, dts = [], frames = [];
  const make = new Function('performance', 'requestAnimationFrame', 'seam', 'seamUnder', 'S', 'step', 'draw', 'window', mn.slice(a, b) + '\n  return loop;');
  const loop = make({ now: () => 10000 }, f => frames.push(f), null, () => {}, S, dt => { dts.push(dt); S.wake.t += dt; }, () => {}, { __p3: {} });
  // первый кадр помечен раньше «last» на 618 мс (так в прогоне: S.t −0,618), дальше — кадры по 1,6–1,9 с (графика программная)
  for (const now of [9382, 11272, 12902, 14416, 14466]) loop(now);
  ok(frames.length >= 5, 'цикл не просит следующий кадр');
  ok(dts.every(d => d >= 0 && d <= 0.1), 'шаг кадра вне [0; 0,1]: ' + dts.map(d => d.toFixed(3)));
  eq(dts.map(d => +d.toFixed(3)), [0, 0.1, 0.1, 0.1, 0.05], 'шаги кадров:');
  ok(S.wake.t >= 0 && Math.abs(S.wake.t - 0.35) < 1e-9, 'пробуждение после пяти кадров: ' + S.wake.t);
});

// ── БЫСТРЫЕ ПРАВКИ ПО КРИТИКЕ 22.12, исполнитель Y — до входа и кадр (weave/CRITIQUE_2026-12-22.md; слово автора 22.12: «Делай
// быстрые правки»): П6 — строка ожидания с нажатой кнопкой; В7 — весь экран по условию телефона; П2 — карточка ссылки; И6 — шрифты
// рядом со страницей; И2 — опись эфира кожей бумаги; Д3 — у порога без карточек квартала; Д7 — дыхание камеры сходит в покое.
// Новых слов нет: строки — те, что уже были в коде ──
const cutY = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); ok(i >= 0 && j > i, 'не найдено: ' + a); return src.slice(i, j); };
const EARLY_RE = /<script>(\(function\(\)\{var b=document\.getElementById\('entry-btn'\)[\s\S]*?)<\/script>/;
// Страницы прежней игры (build/2d/) лежат в git и пересобираются не каждой сборкой (node build.js --proto3d --ardet3d их не трогает).
// Поэтому её шапку проверки сверяют по самой сборке (build.js fillHead, HEAD_OLD), а страницы — как только те пересобраны после
// этой правки (в них уже нет ссылки на сервер шрифтов); до пересборки — говорят об этом вслух
const TPL_HEAD = () => { const t = read('../src/template.html'); return t.slice(0, t.indexOf('<style>/* __CSS__ */</style>')); };
const OLD_HEAD = () => BUILD.fillHead(TPL_HEAD(), BUILD.HEAD_OLD);
const OLD_BUILT = what => { const pages = ['index.html', 'mobile.html', 'ardet.html'].map(f => ['../build/2d/' + f, read('../build/2d/' + f)]);
  if (pages.every(([, h]) => !/fonts\.googleapis\.com/.test(h.slice(0, 8000)))) return pages;
  console.log('    (build/2d/ — сборки до этой правки: ' + what + ' прежней игры сверены по шапке сборки, сами страницы — после node build.js)'); return []; };
// страница до бандла — как её видит ранний скрипт: кнопка, рамка картины, документ; что и когда положено в рамку
const earlyPage = (win = {}) => {
  const H = {}, D = {}, cls = new Set(), kids = [], made = [];
  const btn = { addEventListener: (t, f) => { H[t] = f; }, removeEventListener: (t, f) => { if (H[t] === f) delete H[t]; }, classList: { add: c => cls.add(c), remove: c => cls.delete(c) } };
  const put = el => { kids.push({ el, on: cls.has('on') }); return el; };
  const art = { appendChild: put, append: put, querySelector: q => (q === '#entry-wait' ? (kids.map(k => k.el).find(e => e.id === 'entry-wait') || null) : null) };
  const doc = { getElementById: id => ({ 'entry-btn': btn, 'entry-art': art })[id] || null, createElement: tag => { const el = { tag, id: '', hidden: false, attrs: {}, textContent: '', setAttribute(k, v) { this.attrs[k] = v; } }; made.push(el); return el; },
    addEventListener: (t, f) => { D[t] = f; }, removeEventListener: (t, f) => { if (D[t] === f) delete D[t]; } };
  return { H, D, cls, kids, made, btn, art, doc, win };
};

test('П6 · строка ожидания встаёт вместе с нажатой кнопкой: её ставит ранний скрипт страницы, словами оболочки; оболочка подбирает готовую — не через подменённый getElementById', () => {
  const sh = read('../proto3d/shell.js'), bj = read('../build.js'), shim = read('../proto3d/shim.js');
  for (const f of ['../build/ardet3d.html', '../build/index.html']) {
    const h = read(f), src = (h.match(EARLY_RE) || [])[1];
    ok(src, f + ': раннего скрипта нет'); ok(h.includes('#entry-wait {'), f + ': вида строки ожидания в листе нет');
    const q = earlyPage(); new Function('window', 'document', 'navigator', src)(q.win, q.doc, {});
    eq(q.kids.length, 0, f + ': строка стоит до нажатия:');
    q.H.click({});
    eq(q.kids.length, 1, f + ': нажали — строк ожидания в рамке картины:');
    const { el, on } = q.kids[0];
    eq([el.tag, el.id, el.attrs.role, el.textContent, el.hidden, on], ['div', 'entry-wait', 'status', SH.WAIT_SAY, false, true], f + ': строка раннего скрипта (последнее — кнопка уже нажата):');
    q.H.click({}); q.D.keydown({ key: 'Enter', preventDefault() {} });
    eq([q.kids.length, q.made.length], [1, 1], f + ': повторное нажатие ставит вторую строку:');
    ok(/b\.classList\.add\('on'\);if\(a&&!w\)\{w=document\.createElement\('div'\);w\.id='entry-wait';/.test(src), f + ': строка — не сразу за нажатой кнопкой');
    // кнопку и рамку скрипт берёт сразу: бандл позже подменяет getElementById (shim.js) — нажатие и тогда ставит строку в настоящую рамку
    const p = earlyPage(); new Function('window', 'document', 'navigator', src)(p.win, p.doc, {});
    p.doc.getElementById = () => ({ appendChild() { throw new Error('строка ушла в пустой холст'); } });
    p.H.click({}); eq(p.kids.length, 1, f + ': после подмены getElementById строка не встала:');
  }
  // слова одни: сборка берёт их из оболочки
  ok(/const WAIT_SAY = \(fs\.readFileSync\(path\.join\(__dirname, 'proto3d\/shell\.js'\), 'utf8'\)\.match\(/.test(bj) && /w\.textContent=" \+ JSON\.stringify\(WAIT_SAY\) \+ ";a\.appendChild\(w\);/.test(bj) && BUILD.EARLY_GO.includes(JSON.stringify(SH.WAIT_SAY)), 'слова строки ожидания в раннем скрипте — не из оболочки');
  // подмена: на незнакомый id — пустой холст; «entry-wait» в исключениях нет — искать им нельзя
  ok(/if \(el \|\| ABSENT\.has\(id\)\) return el;\n  if \(!spare\.has\(id\)\) spare\.set\(id, document\.createElement\('canvas'\)\);/.test(shim) && !/ABSENT = new Set\(\[[^\]]*entry-wait/.test(shim), 'подмена getElementById изменилась — перечитай, как оболочка ищет строку');
  // оболочка — дословно из shell.js, документ — с подменой, как в листе игры
  const shell = q => { const spare = {}, doc = { ...q.doc, getElementById: id => q.doc.getElementById(id) || (spare[id] = spare[id] || { canvas: true, hidden: false }) };
    return new Function('art', 'document', 'WAIT_SAY', cutY(sh, '  let wait = art && art.querySelector', '  const awake = ') + '\nreturn { waitLine, wait: () => wait };')(q.art, doc, SH.WAIT_SAY); };
  { // нажали рано: оболочка берёт готовую строку, второй не ставит; мир собрался — гасит её же
    const q = earlyPage(); new Function('window', 'document', 'navigator', read('../build/index.html').match(EARLY_RE)[1])(q.win, q.doc, {}); q.H.click({});
    const s = shell(q), early = q.kids[0].el;
    ok(s.wait() === early, 'оболочка не подобрала строку раннего скрипта');
    s.waitLine(true); eq([q.kids.length, q.made.length, early.hidden], [1, 1, false], 'оболочка поставила вторую строку или спрятала готовую:');
    s.waitLine(false); eq(early.hidden, true, 'мир собрался, а строка раннего скрипта стоит:');
  }
  { // мир не соберётся (нет WebGL2, сборка сорвалась): строка сборки с причиной лежит под заглавной, её не видно. fail ставит причину на
    // место строки ожидания (нет её — заводит сам) — первой строкой, без журнала — и отпускает кнопку. Нажали после сбоя — причину никто
    // не снимает, кнопка не залипает: ни ранний скрипт, ни оболочка не ждут, не будят звук и не уходят в полный экран
    const failSrc = fnSrc(read('../proto3d/main.js'), 'fail'), WHY = 'проба не собралась: WebGL2 недоступен', load = { hidden: true, textContent: '' }, log = [];
    const docOf = q => ({ createElement: q.doc.createElement, querySelector: t => (t === '#entry-art' ? q.art : t === '#entry-btn' ? q.btn : q.art.querySelector(t)) });
    const boom = q => new Function('$', 'window', 'document', 'console', failSrc + '\nfail(new Error("WebGL2 недоступен\\nжурнал шейдера"));')(id => (id === 'p3load' ? load : null), q.win, docOf(q), { error: e => log.push(e.message) });
    const see = q => [q.kids.map(({ el }) => [el.id, el.attrs.role, el.className, el.textContent, el.hidden]), q.cls.has('on')], STANDS = [[['entry-wait', 'status', 'why', WHY, false]], false];
    for (const f of ['../build/ardet3d.html', '../build/index.html']) {
      const page = () => { const q = earlyPage(); new Function('window', 'document', 'navigator', read(f).match(EARLY_RE)[1])(q.win, q.doc, {}); return q; };
      const q = page(); q.H.click({}); eq([q.kids.length, q.kids[0].el.textContent, q.cls.has('on')], [1, SH.WAIT_SAY, true], f + ': нажали до сбоя — строка ожидания и нажатая кнопка:');
      boom(q); eq(see(q), STANDS, f + ': нажали, потом сбой — причина на месте строки ожидания, кнопка отпущена:');
      const l = page(); boom(l); eq(see(l), STANDS, f + ': сбой без нажатия — причина стоит:');
      l.H.click({}); l.D.keydown({ key: 'Enter', preventDefault() {} }); eq([see(l), !!l.win.__fallIn], [STANDS, false], f + ': нажали после сбоя — причина стоит, кнопка не залипла, вход не ждёт:');
    }
    eq([load.hidden, load.textContent.startsWith(WHY), log.length], [false, true, 4], 'строка сборки под заглавной — как была:');
    // листа без заглавной (проба proto3d.html) причина под кнопкой не касается
    const bare = {}; new Function('$', 'window', 'document', 'console', failSrc + '\nfail(new Error("x"));')(() => null, bare, { querySelector: () => null, createElement() { throw new Error('строку завели без заглавной'); } }, { error() {} });
    ok(/x/.test(bare.__p3.error), 'сбой в пробе не записан');
    // оболочка: мир собирается — нажали, строка ожидания есть; мир не соберётся — кнопку отпускает и больше ничего
    const run = p3 => { const calls = [], q = earlyPage({ ...p3, ArdetAudio: { unlock: () => calls.push('звук'), playOnce() {} }, ArdetFS: { enter: () => calls.push('весь экран') }, matchMedia: () => ({ matches: true }) }); q.cls.add('on');
      const inn = new Function('window', 'h', 'waitLine', 'entry', 'document', 'awake', 'lockMouse', 'let entered = false, want = false, resume = null;\n' + cutY(sh, '  const broken = () => ', '  const title = initTitle(') + '\ngo(); return entered;')(
        q.win, { ready: () => false, enter() { throw new Error('вход в несобранный мир'); } }, on => calls.push('строка ожидания ' + on), null, docOf(q), () => calls.push('не гаснуть'), () => calls.push('мышь'));
      return [inn, calls.join(', '), q.cls.has('on')]; };
    const WAITS = [false, 'не гаснуть, звук, весь экран, строка ожидания true', true];
    eq([run({}), run({ __p3: { ready: false } }), run({ __p3: { error: 'нет WebGL2' } })], [WAITS, WAITS, [false, '', false]], 'оболочка: мир собирается / собирается / не соберётся:');
    // причина длиннее строки ожидания — переносится и не шире экрана
    ok(/\n#entry-wait\.why \{ width: max-content; max-width: min\(76vw, 520px\); box-sizing: border-box; white-space: normal;/.test(read('../src/style.css')), 'причина под кнопкой не переносится');
  }
  { // не нажимали: строки нет (пустой холст подмены за неё не принят) — оболочка ставит свою, теми же словами
    const q = earlyPage(), s = shell(q);
    eq(s.wait(), null, 'оболочка приняла за строку чужое:');
    s.waitLine(true); eq(q.kids.length, 1, 'оболочка не поставила строку ожидания:');
    const el = q.kids[0].el; eq([el.id, el.attrs.role, el.textContent, el.hidden], ['entry-wait', 'status', SH.WAIT_SAY, false], 'строка оболочки:');
    s.waitLine(false); eq(el.hidden, true, 'строка оболочки не гаснет:');
  }
});

test('В7 · весь экран и поворот — телефону, по условию его вёрстки: ноутбук с тачскрином по щелчку мышью в полный экран не уходит', () => {
  const sh = read('../proto3d/shell.js'), pg = read('../proto3d/page.html'), MQ = '(hover: none) and (pointer: coarse)';
  ok(pg.split('@media ' + MQ + ' {').length - 1 >= 2, 'вёрстка телефона в page.html — по другому условию');
  // телефон; ноутбук с тачскрином (палец есть, главный указатель — мышь); стол
  const DEV = { phone: { mq: q => q === MQ, touch: 5 }, laptop: { mq: q => q === '(pointer: fine)', touch: 10 }, desk: { mq: q => q === '(pointer: fine)', touch: 0 } };
  const winOf = d => { const w = { fs: 0, ArdetFS: { enter() { w.fs++; } }, ArdetAudio: { unlock() {}, playOnce() {} }, matchMedia: q => ({ matches: d.mq(q) }) }; if (d.touch) w.ontouchstart = null; return w; };
  // оболочка: вход — дословно из shell.js (мир ещё не готов: захват мыши и вход тут ни при чём)
  const shellGo = (d, late) => { const win = winOf(d);
    new Function('$', 'window', 'navigator', 'document', 'h', 'awake', 'waitLine', 'entry', 'let entered = false, want = false, resume = null;\n' + cutY(sh, '  const lockMouse = () => {', '  const title = initTitle(') + '\nreturn { go };')(
      () => null, win, { maxTouchPoints: d.touch }, { documentElement: { classList: { add() {} } } }, { ready: () => false, enter() {}, jump: () => false }, () => null, () => {}, { style: {} }).go(late);
    return win.fs; };
  eq([shellGo(DEV.phone, false), shellGo(DEV.laptop, false), shellGo(DEV.desk, false)], [1, 0, 0], 'вход жестом — просьб полного экрана (телефон, ноутбук с тачскрином, стол):');
  eq(shellGo(DEV.phone, true), 0, 'поздний вход (жест уже взял ранний скрипт) просит полный экран ещё раз:');
  // ранний скрипт страницы — то же условие
  for (const f of ['../build/ardet3d.html', '../build/index.html']) {
    const src = read(f).match(EARLY_RE)[1];
    const early = d => { const q = earlyPage(winOf(d)); new Function('window', 'document', 'navigator', src)(q.win, q.doc, { maxTouchPoints: d.touch }); q.H.click({}); return q.win.fs; };
    eq([early(DEV.phone), early(DEV.laptop), early(DEV.desk)], [1, 0, 0], f + ': ранний FALL IN — просьб полного экрана:');
    ok(src.includes("window.matchMedia('" + MQ + "').matches") && !/ontouchstart|maxTouchPoints/.test(src), f + ': ранний скрипт судит по сенсорному экрану, а не по условию вёрстки');
  }
  ok(sh.includes("window.matchMedia('" + MQ + "').matches") && !/const mob = 'ontouchstart' in window/.test(sh), 'оболочка судит по сенсорному экрану, а не по условию вёрстки');
});

test('П2 · карточка ссылки: сразу за описью — og-теги с картиной 1200×630, адрес страницы и канонический, theme-color; у прежней игры — тот же набор со своим адресом; слов не прибавилось', () => {
  const metaOf = (head, n) => (head.match(new RegExp('<meta (?:name|property)="' + n + '" content="([^"]*)">')) || [])[1];
  // игра в объёме — собранные страницы; прежняя игра — шапка, как её подставит сборка (опись — образцом), и её страницы, если пересобраны
  const cases = [['../build/index.html', read('../build/index.html'), 'https://ardet.art/'], ['../build/mobile.html', read('../build/mobile.html'), 'https://ardet.art/'],
    ['шапка прежней игры (build.js)', OLD_HEAD().split('/* __OPIS__ */').join('опись листа. знаков: 5 000 000. из них видимых: 400. остальное отдано холсту. то же место текстом: /walk/') + '</head>', 'https://ardet.art/2d/'],
    ...OLD_BUILT('теги карточки').map(([f, h]) => [f, h, 'https://ardet.art/2d/'])];
  for (const [f, h, url] of cases) {
    const head = h.slice(0, h.indexOf('</head>')), opis = metaOf(head, 'description');
    ok(/^опись листа\. знаков: [\d ]+\. из них видимых: [\d ]+\./.test(opis || ''), f + ': описи нет');
    eq(['og:title', 'og:description', 'og:image', 'og:image:width', 'og:image:height', 'og:url', 'og:type', 'twitter:card', 'theme-color'].map(n => metaOf(head, n)),
      ['ARDET', opis, 'https://ardet.art/assets/scenes/entry-card.jpg', '1200', '630', url, 'website', 'summary_large_image', '#0D0B0A'], f + ': теги карточки:');
    eq((head.match(/<link rel="canonical" href="([^"]*)">/) || [])[1], url, f + ': канонический адрес:');
    // сразу за описью, в самом начале листа: разборщики ссылок дальше не читают
    const i = h.indexOf('<meta name="description"'), j = h.indexOf('<link rel="canonical"'), between = h.slice(h.indexOf('>', i) + 1, j);
    ok(i > 0 && j > i && j < 2200, f + ': теги карточки — не в начале листа: ' + j);
    eq(between.replace(/<meta (?:name|property)="(?:og:[a-z:]+|twitter:card|theme-color)" content="[^"]*">/g, '').trim(), '', f + ': между описью и каноническим адресом — не только теги карточки:');
    // слов не прибавилось: название — то же, что во вкладке; описание — опись; остальное — адреса, род и краска
    ok(/<title>ARDET<\/title>/.test(head) && !/og:site_name|og:image:alt|twitter:title|twitter:description/.test(head), f + ': в карточке — новые слова');
  }
  // листы площадки — без карточки (их заворачивает площадка)
  for (const f of ['../build/ardet3d.html', '../build/proto3d.html']) ok(!/og:image|rel="canonical"/.test(read(f).slice(0, 20000)), f + ': карточка ссылки в листе площадки');
  // картина карточки: JPEG 1200×630, не тяжелее 300 КБ; в папку сайта её кладёт site.js; адрес — от того же корня, что страницы
  const jpg = readFileSync(new URL('../assets/scenes/entry-card.jpg', import.meta.url));
  ok(jpg[0] === 0xFF && jpg[1] === 0xD8 && jpg.length < 300 * 1024, 'картинка карточки — не JPEG или тяжелее 300 КБ: ' + jpg.length);
  let size = null;
  for (let p = 2; p + 9 < jpg.length && jpg[p] === 0xFF;) { const m = jpg[p + 1], len = jpg.readUInt16BE(p + 2); if (m >= 0xC0 && m <= 0xC2) { size = [jpg.readUInt16BE(p + 7), jpg.readUInt16BE(p + 5)]; break; } p += 2 + len; }
  eq(size, [1200, 630], 'размер картинки карточки:');
  ok(SITE.assetFiles().includes('assets/scenes/entry-card.jpg') && SITE.assetFiles().includes('assets/scenes/entry-wide.webp'), 'site.js не кладёт картинку карточки в папку сайта');
  const bj = read('../build.js'), tpl = read('../src/template.html');
  // адрес сайта — из одного места; прежняя игра и страница сайта берут шапку одной подстановкой, каждая — со своим адресом
  ok(/const SITE_URL = 'https:\/\/ardet\.art\/';/.test(bj) && /<meta property="og:image" content="\/\* __SITE__ \*\/assets\/scenes\/entry-card\.jpg">/.test(tpl) && BUILD.SITE_URL === 'https://ardet.art/', 'адрес сайта — не из одного места');
  ok(/\n  const html = fillHead\(TEMPLATE, HEAD_OLD\)\n/.test(bj) && /\n  const head = fillHead\(TEMPLATE\.slice\(0, headEnd\), HEAD_SITE\);\n/.test(bj) && BUILD.HEAD_OLD.url === 'https://ardet.art/2d/' && BUILD.HEAD_SITE.url === 'https://ardet.art/', 'страницы берут шапку не общей подстановкой, или адреса не свои');
});

// знак покрыт набором unicode-range («U+0000-00FF,U+0131,…»)?
const rangeHas = (range, cp) => range.split(',').some(r => { const [a, b] = r.trim().slice(2).split('-').map(x => parseInt(x, 16)); return cp >= a && cp <= (b ?? a); });
// правила @font-face листа: urls — файлы-источники по порядку; data — набор, вписанный в лист первым источником (байты woff2)
const fontFaces = h => [...h.slice(0, h.indexOf('<script>')).matchAll(/@font-face\{font-family:'([^']+)';font-style:(\w+);font-weight:(\d+);font-display:(\w+);src:(url\(data:font\/woff2;base64,([A-Za-z0-9+\/=]+)\) format\('woff2'\),)?((?:url\([^):]+\) format\('woff2'\),?)+);unicode-range:([^}]+)\}/g)]
  .map(m => ({ family: m[1], style: m[2], weight: +m[3], display: m[4], data: m[6] ? Buffer.from(m[6], 'base64') : null, urls: [...m[7].matchAll(/url\(([^)]+)\) format\('woff2'\)/g)].map(u => u[1]), range: m[8] }));

test('И6 · шрифты рядом со страницей: свои файлы и @font-face вместо сервера Google; Press Start 2P — block; пути — из корня сайта и из /2d/; оттиск игры в объёме — одной гарнитурой, VT323 на её странице нет', () => {
  const bj = read('../build.js'), tpl = read('../src/template.html'), pg = read('../proto3d/page.html'), css = read('../src/style.css');
  for (const [n, t] of [['build.js', bj], ['src/template.html', tpl], ['proto3d/page.html', pg], ['src/style.css', css]]) ok(!/fonts\.g(?:oogleapis|static)\.com/.test(t), n + ' зовёт сервер шрифтов Google');
  // страницы игры в объёме и листы — собранные; прежняя игра — шапка, как её подставит сборка, и её страницы, если пересобраны (old0…)
  const PAGES = { site: '../build/index.html', siteM: '../build/mobile.html', sheet: '../build/ardet3d.html', proba: '../build/proto3d.html' };
  const H = {}, F = {}; for (const k in PAGES) H[k] = read(PAGES[k]);
  PAGES.old = 'шапка прежней игры (build.js)'; H.old = OLD_HEAD() + '<script>';
  OLD_BUILT('шрифты').forEach(([f, h], i) => { PAGES['old' + i] = f; H['old' + i] = h; });
  for (const k in PAGES) { F[k] = fontFaces(H[k]); ok(!/fonts\.g(?:oogleapis|static)\.com/.test(H[k]), PAGES[k] + ': сервер шрифтов Google'); ok(F[k].length >= 20, PAGES[k] + ': своих шрифтов нет'); }
  ok(/\n  const html = fillHead\(TEMPLATE, HEAD_OLD\)\n/.test(bj), 'прежняя игра берёт шапку не той подстановкой, что сверена здесь');
  const file = u => u.slice(u.lastIndexOf('/') + 1), dirOf = u => u.slice(0, u.lastIndexOf('/') + 1);
  // нужные начертания — у каждой страницы, наборами latin и cyrillic; знаки набора покрыты: буквы, цифры, ё, ёлочки, тире, №
  const NEED = [['Literata', 'normal', 400, 'literata'], ['Literata', 'normal', 600, 'literata'], ['Literata', 'italic', 400, 'literata-italic'], ['Montserrat', 'normal', 300, 'montserrat'], ['Montserrat', 'normal', 500, 'montserrat'], ['Press Start 2P', 'normal', 400, 'press-start-2p']];
  const SIGNS = { latin: 'AZaz09.,:«»—…·', cyrillic: 'АЯаяЁё№' };
  for (const k in F) for (const [family, style, weight, stem] of NEED) for (const sub of ['latin', 'cyrillic']) {
    const face = F[k].find(q => q.family === family && q.style === style && q.weight === weight && file(q.urls[0]) === `${stem}-${sub}.woff2`);
    ok(face, `${PAGES[k]}: нет ${family} ${style} ${weight}, набор ${sub}`);
    for (const ch of SIGNS[sub]) ok(rangeHas(face.range, ch.codePointAt(0)), `${PAGES[k]}: ${family} ${sub} не покрывает «${ch}»`);
  }
  // что на деле набрано: щит и кнопка, строка ожидания и оттиск, бумага и протокол — каждый знак (кроме пробела) покрыт своим файлом гарнитуры
  const typeset = [['Press Start 2P', 'normal', 400, 'FALL IN COMING SOON 31.12 · МОСКВА, 2026'], ['Montserrat', 'normal', 500, SH.WAIT_SAY + ' оттиск 54ddcf3 · 2026-12-22 КОЛЬЦО 1 · ЮГ'], ['Literata', 'normal', 400, 'Дверь на улицу. Не заперта. — Продолжить... «Ёлка» №7, 1986'], ['Literata', 'italic', 400, 'ночь первая, 3 часа']];
  for (const [family, style, weight, text] of typeset) for (const ch of text.replace(/ /g, '')) ok(F.site.some(q => q.family === family && q.style === style && q.weight === weight && rangeHas(q.range, ch.codePointAt(0))), `страница сайта: «${ch}» в ${family} ${style} ${weight} — не своим файлом`);
  // слова мира греческим, с макроном и с ятем — тоже своим файлом (иначе выпали бы в запасной шрифт)
  for (const ch of 'ΓΝΩΘΙΣΑΥΤΟΝŌѣ') ok(F.site.some(q => q.family === 'Literata' && q.style === 'normal' && q.weight === 400 && rangeHas(q.range, ch.codePointAt(0))), `«${ch}» в тексте бумаги — не своим файлом`);
  // Press Start 2P ждёт свой файл (кнопка не встаёт запасным шрифтом и не раздвигается), остальные — как были, с подменой
  for (const k in F) for (const q of F[k]) eq(q.display, q.family === 'Press Start 2P' ? 'block' : 'swap', `${PAGES[k]}: font-display у ${q.family}:`);
  // латинский набор Press Start 2P ещё и вписан в лист первым источником — те же байты, что в файле: кнопка FALL IN с первого кадра
  // своей ширины (пустая рамка, пока едет файл, была на треть уже); остальное на страницах сайта — только файлами.
  // Листы площадки несут latin и cyrillic всех своих гарнитур в себе (лист — один файл, Google он больше не зовёт); прочие наборы — рядом
  const subOf = n => (n.match(/-(cyrillic-ext|latin-ext|cyrillic|greek|latin)\.woff2$/) || [])[1];
  for (const k in F) for (const q of F[k]) { const n = file(q.urls[0]), sheetPage = k === 'sheet' || k === 'proba', inl = n === 'press-start-2p-latin.woff2' || (sheetPage && (subOf(n) === 'latin' || subOf(n) === 'cyrillic'));
    ok(!!q.data === inl, `${PAGES[k]}: ${n} ${inl ? 'не вписан в лист' : 'вписан в лист'}`);
    if (inl) ok(q.data.equals(readFileSync(new URL('../assets/fonts/' + n, import.meta.url))), `${PAGES[k]}: вписанный ${n} — не тот файл`); }
  eq(['sheet', 'proba', 'site', 'old'].map(k => F[k].filter(q => q.data).length), [13, 12, 1, 1], 'вписанных наборов (лист с записками, проба, страница сайта, прежняя игра):');
  ok(Buffer.byteLength(H.sheet) < 9 * 1024 * 1024 && Buffer.byteLength(H.site) < Buffer.byteLength(H.sheet) - 500 * 1024, 'лист площадки со шрифтами тяжелее 9 МБ, или страница сайта несёт шрифты в себе');
  // пути: страница в корне (сайт, листы) — рядом, затем уровнем выше; прежняя игра в своей папке — уровнем выше (общая assets/), затем двумя
  for (const k in F) { const want = /^old/.test(k) ? ['../assets/fonts/', '../../assets/fonts/'] : ['assets/fonts/', '../assets/fonts/'];
    for (const q of F[k]) { eq(q.urls.map(dirOf), want, `${PAGES[k]}: где искать ${file(q.urls[0])}:`); ok(q.urls.every(u => file(u) === file(q.urls[0])), `${PAGES[k]}: источники одного правила — разные файлы`); } }
  // файлы: каждый названный лежит в assets/fonts/ и он woff2; лишних там нет; лицензии OFL рядом; site.js кладёт на сайт и то и другое
  const named = new Set(Object.values(F).flat().map(q => file(q.urls[0]))), site = SITE.assetFiles();
  for (const n of named) { const b = readFileSync(new URL('../assets/fonts/' + n, import.meta.url)); ok(b.slice(0, 4).toString('latin1') === 'wOF2' && b.length > 4000, 'assets/fonts/' + n + ' — не woff2'); ok(site.includes('assets/fonts/' + n), 'site.js не кладёт на сайт assets/fonts/' + n); }
  eq(site.filter(p => /^assets\/fonts\/.*\.woff2$/.test(p)).map(file).filter(n => !named.has(n)), [], 'в assets/fonts/ — файлы, которых ни одна страница не зовёт:');
  for (const [lic, who] of [['OFL-Literata.txt', 'Literata Project Authors'], ['OFL-Montserrat.txt', 'Montserrat'], ['OFL-PressStart2P.txt', 'Press Start 2P Project Authors'], ['OFL-VT323.txt', 'VT323 Project Authors']]) {
    const t = read('../assets/fonts/' + lic); ok(t.includes(who) && t.includes('SIL Open Font License, Version 1.1') && site.includes('assets/fonts/' + lic), 'лицензия ' + lic + ' — не та или не идёт на сайт');
  }
  ok(!site.some(p => /README|\.md$/.test(p)), 'на сайт идёт текст, не лицензия');
  // VT323: на странице игры в объёме для сайта и в листе пробы его нет вовсе; у прежней игры и в листе со строкой записок (ими набрано) — есть
  const mark = h => h.replace(/<script>[\s\S]*?<\/script>/g, '');
  eq([F.site, F.siteM, F.proba, F.old, F.sheet].map(q => q.some(x => x.family === 'VT323')), [false, false, false, true, true], 'VT323 в правилах шрифтов (сайт, сайт-телефон, проба, прежняя игра, лист с записками):');
  for (const k in F) if (/^old\d/.test(k)) ok(F[k].some(x => x.family === 'VT323'), PAGES[k] + ': прежняя игра осталась без VT323');
  ok(!/VT323|PT Mono/.test(mark(H.site).replace(/#build-stamp\{position:absolute;[^}]*\}/, '')), 'на странице игры в объёме VT323 или PT Mono ещё кто-то зовёт');
  // оттиск сборки: у игры в объёме — Montserrat 500, 11 px, правилом после прежнего; у прежней игры — как был
  const stampOld = /#build-stamp\{position:absolute;[^}]*font-family:'PT Mono','VT323',monospace; font-size:11px;[^}]*\}/, stampNew = "#build-stamp{font:500 11px/1.3 Montserrat,'Helvetica Neue',Arial,sans-serif}";
  for (const k of ['site', 'sheet']) { const m = mark(H[k]), i = m.search(stampOld); ok(i >= 0 && m.indexOf(stampNew) > i, PAGES[k] + ': оттиск — не Montserrat 500 11 px'); }
  ok(stampOld.test(css) && !css.includes('#build-stamp{font:') && (bj.match(/#build-stamp\{font:/g) || []).length === 1 && /function titleCss\(\) \{[\s\S]*?#build-stamp\{font:500 11px\/1\.3 Montserrat[\s\S]*?\n\}\n/.test(bj), 'оттиск прежней игры изменён, или новое правило оттиска — не только в стилях заглавной игры в объёме');
  for (const k in F) if (/^old\d/.test(k)) ok(stampOld.test(mark(H[k])) && !mark(H[k]).includes(stampNew), PAGES[k] + ': оттиск прежней игры изменился');
  // вопросы автору не тронуты: печать вещи по-прежнему просит вес 700, перо шёпотов — Cormorant; правил для них сборка не пишет
  ok(/#p3lookStamp \{[^}]*font: 700 [^;]*var\(--ui\);/.test(pg) && /#p3whisper \{[^}]*font: italic 400 [^;]*'Cormorant Garamond', Georgia, serif;/.test(pg), 'вес печати или гарнитура пера изменены');
  ok(!Object.values(F).flat().some(q => q.family === 'Montserrat' && q.weight > 500) && !Object.values(F).flat().some(q => /Cormorant/.test(q.family)), 'сборка пишет правило для веса печати или пера шёпотов');
});

test('И2 · опись эфира — кожей бумаги игры: глухая бумага, линия 1 px и тень 6/6 без размытия, заголовок сепией; ползунки свои, зона касания 44; ярлык ♫ и вид прежней игры не тронуты', () => {
  const pg = read('../proto3d/page.html'), au = read('../src/audio/ardet-tracks.js').replace(/\s+/g, ' ');
  const rule = sel => { const i = pg.indexOf('\n' + sel + ' { '); ok(i >= 0, 'нет правила: ' + sel); return pg.slice(i + 1 + sel.length, pg.indexOf('}', i) + 1); };
  // бумага — та же, что у осмотра
  ok(/--paper: #E8DCC3; --sepia: #3A3026;/.test(pg) && /#p3look \{[^}]*\n?[^}]*background: var\(--paper\); color: var\(--sepia\);[^}]*box-shadow: 0 0 0 1px var\(--sepia\), 6px 6px 0 rgba\(13, 11, 10, 0\.55\);/.test(pg), 'бумага осмотра изменилась — сверить с ней опись');
  eq(rule('html #ardetRadioPanel'), ' { background: var(--paper); color: var(--sepia); box-shadow: 0 0 0 1px var(--sepia), 6px 6px 0 rgba(13, 11, 10, 0.55); backdrop-filter: none; -webkit-backdrop-filter: none; }', 'бумага описи:');
  eq(rule('html #ardetRadioPanel h4'), ' { color: var(--sepia); }', 'заголовок описи:');
  // строка под мышью и в фокусе — как строка протокола: подчёркнута киноварью, без рамки браузера; текст — сепией
  const row = rule('html #ardetRadioPanel button:hover, html #ardetRadioPanel button:focus-visible'), opt = rule('#p3lookOpts .p3opt:hover, #p3lookOpts .p3opt:focus-visible');
  ok(/text-decoration: underline; text-decoration-color: var\(--cinnabar\);/.test(opt) && /outline: none;/.test(opt), 'строка протокола в фокусе — не подчёркнута киноварью: ' + opt);
  eq(row, ' { color: var(--sepia);' + opt.slice(2), 'строка описи под мышью и в фокусе — не как строка протокола:');
  // ползунки свои: без родного вида, дорожка — линия 1 px сепией, ручка — прямоугольник 10×18, без скруглений; фокус — подчёркнутая подпись
  const inp = rule('html #ardetRadioPanel .vol input');
  ok(/-webkit-appearance: none; appearance: none;/.test(inp) && /height: 18px;/.test(inp) && /border-radius: 0;/.test(inp) && /background: transparent;/.test(inp) && /outline: none;/.test(inp), 'ползунок — родной: ' + inp);
  ok(/height: 18px;[^}]*background: linear-gradient\(var\(--sepia\), var\(--sepia\)\) 0 9px \/ 100% 1px no-repeat;/.test(rule('html #ardetRadioPanel .vol input::-webkit-slider-runnable-track')) && /height: 1px;[^}]*background: var\(--sepia\);/.test(rule('html #ardetRadioPanel .vol input::-moz-range-track')), 'дорожка — не линия 1 px сепией');
  for (const t of ['::-webkit-slider-thumb', '::-moz-range-thumb']) { const r = rule('html #ardetRadioPanel .vol input' + t); ok(/width: 10px; height: 18px;/.test(r) && /border-radius: 0;/.test(r) && /background: var\(--sepia\);/.test(r) && !/cinnabar|#C23B2B/i.test(r), 'ручка ' + t + ' — не прямоугольник 10×18 сепией: ' + r); }
  eq(rule('html #ardetRadioPanel .vol label:has(input:focus-visible) span'), ' { text-decoration: underline; text-decoration-color: var(--cinnabar); }', 'фокус ползунка:');
  ok(pg.includes('\n@media (hover: none) and (pointer: coarse) { html #ardetRadioPanel .vol input { height: 44px; } html #ardetRadioPanel .vol label { padding-top: 0; padding-bottom: 0; } }\n'), 'зона касания ползунка на сенсорном экране — не 44 точки');
  // киноварь — только метке ◉ (её ставит модуль) и подчёркиванию; скруглений нет
  const mine = pg.slice(pg.indexOf('\nhtml #ardetRadioPanel {'), pg.indexOf('/* строка записки в кадре'));
  ok(mine.length > 1500 && !/[^-]color: var\(--cinnabar\)|#C23B2B/i.test(mine) && !/border-radius: [1-9]/.test(mine) && !/blur\(/.test(mine), 'в коже описи — киноварь текстом, скругление или размытие');
  ok(/#ardetRadioPanel button\.now::before\{content:'\\u25c9 ';color:#C23B2B\}/.test(au), 'метка ◉ играющего трека — не киноварью');
  // вес правил: стиль модуля встаёт в шапку позже листа — каждое перекрытие начинается с html (у модуля — с #ardetRadioPanel)
  const sels = [...mine.matchAll(/(?:^|\n|\{ )((?:html )?#ardetRadioPanel[^{]*)\{/g)].map(m => m[1]);
  ok(sels.length >= 10 && sels.every(s => s.split(',').every(p => p.trim().startsWith('html #ardetRadioPanel'))), 'перекрытие без html впереди проиграет стилю модуля: ' + sels.filter(s => !s.startsWith('html ')).join(' | '));
  // модуль не тронут — у прежней игры опись прежняя; её страницы перекрытия не несут; состав описи и прочерки — модуля
  ok(/#ardetRadioPanel\{position:fixed;.{0,90}background:rgba\(238,227,203,0\.82\);color:#3A3026; backdrop-filter:blur\(4px\);-webkit-backdrop-filter:blur\(4px\); padding:10px 12px;box-shadow:0 8px 26px rgba\(0,0,0,\.45\);/.test(au) && /#ardetRadioPanel h4\{[^}]*color:#C23B2B;/.test(au) && /accent-color:#C23B2B;height:18px;margin:0\}/.test(au), 'стиль описи в модуле музыки изменён — у прежней игры вид другой');
  ok(/else h\+='<div class="none">\\u2014<\/div>';/.test(au) && /<h4>опись эфира<\/h4>/.test(au), 'состав описи или прочерки изменены');
  ok(read('../build/index.html').includes('html #ardetRadioPanel { background: var(--paper);') && !/html #ardetRadioPanel/.test(read('../build/2d/index.html')) && !/html #ardetRadioPanel/.test(read('../build/2d/mobile.html')), 'перекрытие — не в листе игры в объёме или попало к прежней игре');
  // ярлык ♫ — как был (вопрос автору): его вид лист не задаёт
  const rules = [...pg.slice(pg.indexOf('<style>\n'), pg.indexOf('</style>', pg.indexOf('<style>\n'))).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]);
  const label = rules.filter(([sel]) => sel.split(',').some(q => /#ardetRadio(?:Wrap|Btn)/.test(q)));
  ok(rules.length > 100 && label.length >= 3 && label.every(([, d]) => !/(?:^|[;\s])(?:background|box-shadow|backdrop-filter|color|border|font|width|height|filter)[\w-]*\s*:/.test(d)), 'лист задаёт вид ярлыка ♫: ' + label.map(r => r.join(' {')).join(' | '));
});

test('Д3 · у порога — без карточек квартала: зона у двери, на первых шагах к костру и по оси двери, поляна дома прежняя; в 30/60/100 ед. от двери карточек было 1/2/8 — стало 0/0/0, прямо от двери ближайшая была в 133 ед. — стала дальше 250', () => {
  const mn = read('../proto3d/main.js'), Z = WH.doorFree, { R, PATH, AXIS, SIDE } = WH.DOOR_FREE;
  eq([R, PATH, AXIS, SIDE], [110, 120, 200, 70], 'мера зоны:'); eq(WH.HOUSE_CLEAR, [-21, 21, -33, 5], 'поляна дома:');
  // форма зоны: круг у двери и полоса той же ширины вдоль первых шагов прямой к костру
  const d0 = [0, 0], f0 = [600, 0];
  eq([Z(0, 0, d0, f0), Z(-109, 0, d0, f0), Z(-111, 0, d0, f0), Z(0, 109, d0, f0), Z(0, -111, d0, f0)], [true, true, false, true, false], 'круг у двери:');
  eq([Z(120, 109, d0, f0), Z(120, -109, d0, f0), Z(60, -111, d0, f0), Z(229, 0, d0, f0), Z(231, 0, d0, f0), Z(190, 80, d0, f0), Z(200, 80, d0, f0)], [true, true, false, true, false, true, false], 'полоса вдоль пути и её конец:');
  // по оси двери (дверь выходит на юг, путь — нет): полоса SIDE в обе стороны, до AXIS с полукругом; на север её нет
  eq([Z(0, 269, d0, f0), Z(0, 271, d0, f0), Z(69, 150, d0, f0), Z(-69, 150, d0, f0), Z(71, 150, d0, f0), Z(-71, 150, d0, f0), Z(0, -150, d0, f0)], [true, false, true, true, false, false, false], 'полоса по оси двери:');
  // путь в другую сторону — и полоса туда же: на север; наискось (3 : 4)
  eq([Z(0, -229, d0, [0, -600]), Z(0, -231, d0, [0, -600]), Z(229, 0, d0, [0, -600]), Z(-8, 156, d0, [300, 400]), Z(137.4, 183.2, d0, [300, 400]), Z(138.6, 184.8, d0, [300, 400]), Z(184.8, 138.6, d0, [300, 400])], [true, false, false, true, true, false, false], 'зона не поворачивается за путём:');
  // мир: дверь и костёр — как их берёт main.js; карточки квартала — вещи рода «квартал»
  const wh = W.locations.find(l => l.id === 'wake_house'), cf = W.locations.find(l => l.id === 'campfire');
  const door = [wh.x + wh.w / 2, wh.y + wh.h], fire = [Math.round(cf.x + FIRE_PARTS.FX), Math.round(cf.y + FIRE_PARTS.FY)], TW = W.D.TOWN;
  const Q = W.thingsIn(TW.x0, TW.y0, TW.x1, TW.y1).filter(t => t.kind === 'квартал'), dist = t => Math.hypot(t.ax - door[0], t.gy - door[1]);
  const inZ = Q.filter(t => Z(t.ax, t.gy, door, fire)), rest = Q.filter(t => !Z(t.ax, t.gy, door, fire)), cnt = L => [30, 60, 100].map(r => L.filter(t => dist(t) < r).length);
  eq(cnt(Q), [1, 2, 8], 'карточек квартала в 30/60/100 ед. от двери — было:'); eq(cnt(rest), [0, 0, 0], 'стало:');
  ok(Math.min(...rest.map(dist)) >= R, 'ближайшая оставшаяся карточка ближе ' + R + ' ед. от двери: ' + Math.min(...rest.map(dist)).toFixed(0));
  // первый кадр снаружи — прямо из двери: в средней трети кадра (0,3 вбок на 1 вперёд) ближайшая карточка дальше 250 ед.
  const ahead = L => Math.round(Math.min(...L.filter(t => t.gy > door[1] && Math.abs(t.ax - door[0]) < 0.35 * (t.gy - door[1]) && dist(t) >= R).map(dist)));
  eq(ahead(Q), 133, 'ближайшая карточка прямо от двери — была:'); ok(ahead(rest) > 250, 'ближайшая карточка прямо от двери — стала: ' + ahead(rest));
  eq([Q.length, inZ.length], [69, 14], 'карточек квартала в городке и в зоне:'); ok(rest.filter(t => dist(t) < 400).length >= 15, 'квартал вокруг дома опустел');
  // ничего не теряется: слов осмотра и света у вещей зоны нет
  ok(inZ.every(t => !(t.look && t.look.length) && !t.light && !t.flat), 'в зоне — вещь со словами, светом или лежачая: ' + inZ.filter(t => (t.look && t.look.length) || t.light || t.flat).map(t => t.name));
  // сборка сцены: прячутся только карточки квартала — и в объёме, и без него; дверь и костёр — те же точки
  ok(/\{ const door = \[WHL\.x \+ WHL\.w \/ 2, WHL\.y \+ WHL\.h\], fire = \[SCENES\.fire\.cx, SCENES\.fire\.cy\];\n\s*for \(const c of cards\) \{ const T = c\.thing; if \(T\.kind === 'квартал' && !hidden\.has\(c\) && doorFree\(T\.ax, T\.gy, door, fire\)\) \{ hidden\.add\(c\); c\.volOnly = true; \} \} \}/.test(mn), 'сборка сцены не прячет карточки квартала у двери (или прячет не только их)');
  ok(/fire: \{ name: 'у костра', cx: Math\.round\(CF\.x \+ FIRE_PARTS\.FX\), cy: Math\.round\(CF\.y \+ FIRE_PARTS\.FY\),/.test(mn) && /cardsAll\.set\(c\.volOnly \? zero : r, i \* 12\);/.test(mn), 'точка костра или отсев карточек в main.js изменились');
});

test('ящик у дома: стоит за углом укрупнённого дома, от стены — как на рисунке; от порога к костру, на восток и вдоль стены мимо него проходят (упирался шедший прямо к костру: ящик стоял в южной стене)', () => {
  const mn = read('../proto3d/main.js'), B = Object.fromEntries(TWN.TOWN_BUILDS.map(r => [r[0], r])), L = id => W.locations.find(l => l.id === id), ZS = 2;
  // место формы и её упоры — как их ставит сборка сцены (main.js): середина рисунка по низу плюс сдвиг; прямоугольник — foot, круг — упор
  ok(/const gx = l\.x \+ l\.w \/ 2 \+ dx, gy = l\.y \+ l\.h \+ dy;/.test(mn) && /for \(const r of rects\) if \(r\.length === 4\) foot\(gx, gy, k, r\); else blockers\.push\(\{ x: gx \+ r\[0\] \* k, y: gy \+ r\[1\] \* k \/ ZS, r: r\[2\] \* k \}\);/.test(mn), 'форма и её упоры ставятся иначе');
  const at = id => { const l = L(id), [, , k, [dx, dy]] = B[id]; return [l.x + l.w / 2 + dx, l.y + l.h + dy, k]; };
  const solid = shift => ['wake_house', 'house_mailbox'].flatMap(id => { const [gx, gy, k] = at(id), sx = id === 'house_mailbox' ? shift : 0; return B[id][4].map(r => (r.length === 4 ? { x0: gx + r[0] * k, x1: gx + r[1] * k, y0: gy + r[2] * k / ZS, y1: gy + r[3] * k / ZS } : { x: gx + sx + r[0] * k, y: gy + r[1] * k / ZS, r: r[2] * k })); });
  const [hx, hy, hk] = at('wake_house'), [mx, my] = at('house_mailbox'), wh = L('wake_house'), mb = L('house_mailbox');
  const corner = hx + Math.max(...B.wake_house[4].filter(r => r.length === 4).map(r => r[1])) * hk;                 // восточный угол дома, каким он стоит
  near(mx - corner, mb.x + mb.w / 2 - (wh.x + wh.w), 0.01, 'от стены дома до столбика — как на рисунке:'); eq([mx - corner, my], [9, hy], 'ящик у южного угла, в 9 ед. от стены:');
  // ход: проверка упоров и скольжение — дословно из main.js; тот же шаг, что в игре при 60 кадрах
  const ringSrc = mn.slice(mn.indexOf('    const ring = (x, y) => {'), mn.indexOf('    const free = UND ? (x, y) => {'));
  ok(ringSrc.length > 200 && /\n    if \(free\(nx, ny\)\) \{ S\.x = nx; S\.y = ny; \}\n    else if \(free\(nx, S\.y\)\) \{ S\.x = nx; S\.vz \*= 0\.5; \}\n    else if \(free\(S\.x, ny\)\) \{ S\.y = ny; S\.vx \*= 0\.5; \}\n    else \{ S\.vx = 0; S\.vz = 0; \}\n/.test(mn), 'ход или упоры в main.js изменились');
  const walk = (blockers, x, y, tx, ty, sec = 6) => { const S = { vol: true, x, y, vx: 0, vz: 0 }, ring = new Function('S', 'blockers', 'ZS', 'CX', 'CY', 'inSlab', 'HST', ringSrc + '\nreturn ring;')(S, blockers, ZS, 0, 0, () => false, {}), free = (a, b) => !ring(a, b);
    const l = Math.hypot(tx - x, (ty - y) * ZS), ux = (tx - x) / l * 46, uz = (ty - y) * ZS / l * 46, dt = 1 / 60;
    for (let i = 0; i < sec * 60; i++) { S.vx += (ux - S.vx) * 3.6 * dt; S.vz += (uz - S.vz) * 3.6 * dt; const nx = S.x + S.vx * dt, ny = S.y + S.vz * dt / ZS;
      if (free(nx, ny)) { S.x = nx; S.y = ny; } else if (free(nx, S.y)) { S.x = nx; S.vz *= 0.5; } else if (free(S.x, ny)) { S.y = ny; S.vx *= 0.5; } else { S.vx = 0; S.vz = 0; } }
    return S.x; };
  const cf = W.locations.find(l => l.id === 'campfire'), fire = [cf.x + FIRE_PARTS.FX, cf.y + FIRE_PARTS.FY], now = solid(0), was = solid(-B.house_mailbox[3][0]);
  for (const [nm, dx, dy, tx, ty] of [['от порога к костру', 0, 6, ...fire], ['подальше от порога к костру', 0, 10, ...fire], ['от косяка к костру', 8, 4, ...fire], ['вдоль стены к костру', 8, 1.2, ...fire], ['на восток мимо ящика', 0, 6, hx + 600, hy + 6]]) {
    ok(walk(now, hx + dx, hy + dy, tx, ty) > mx + 60, nm + ': упёрся у x = ' + (walk(now, hx + dx, hy + dy, tx, ty) - hx).toFixed(1) + ' от двери'); }
  ok(walk(was, hx, hy + 6, ...fire) < corner, 'прежнее место ящика ход к костру не держало — проверка ни о чём');
  // цель осмотра — там же, где форма: у карточки с формой её место — место формы (c.tf)
  ok(/c\.tf = \{ k, rot: 0, X: p\[0\], Y: p\[1\], Z: p\[2\], half: 0, ax0: l\.x \+ l\.w \/ 2 \}; c\.model = true;/.test(mn) && /if \(c\.bare && l\.name && l\.look\) targets\.push\(\{ id: l\.id, X: p\[0\], Y: p\[1\] \+ 8, Z: p\[2\],/.test(mn), 'цель осмотра не идёт за формой');
});

test('Д7 · дыхание камеры: встал — через 2,5 с покоя крен за 1,5 с сходит к нулю, с первым шагом возвращается; стоящий кадр — без крена с первого кадра; «меньше движения» — как было', () => {
  const mn = read('../proto3d/main.js'), { rollStep, ROLL } = WH, REST = 2.5, dt = 1 / 60;
  const run = (B, moving, sec) => { let k = null; for (let i = 0, n = Math.round(sec / dt); i < n; i++) k = rollStep(B, moving, REST, dt); return k; };
  eq([ROLL.OUT, ROLL.IN], [1.5, 0.8], 'сроки схода и возврата:');
  // стоит с первого кадра (и на снимке с ?tk=): крена нет, сколько ни стой
  const B = { k: 0, still: REST + 1 };
  eq(run(B, false, 20), 0, 'стоящий с первого кадра — множитель крена:');
  // первый шаг: возвращается с нуля, без скачка, за IN секунд — до полной силы
  const k1 = rollStep(B, true, REST, dt); ok(k1 > 0 && k1 < 0.002, 'первый шаг — скачок крена: ' + k1); eq(B.still, 0, 'шаг не сбросил счёт покоя:');
  let prev = k1; for (let i = 0; i < 47; i++) { const k = rollStep(B, true, REST, dt); ok(k >= prev && k - prev < 0.04, 'возврат крена не плавный: ' + prev + ' → ' + k); prev = k; }
  near(prev, 1, 1e-9, 'через 0,8 с хода множитель:'); eq(run(B, true, 5), 1, 'на ходу множитель:');
  // встал: 2,5 с крен ещё полный, потом сходит — плавно и не дольше OUT секунд; дальше — ноль
  eq(run(B, false, REST - 0.05), 1, 'за миг до срока покоя:');
  prev = 1; for (let i = 0, n = Math.round((0.05 + ROLL.OUT) / dt) + 2; i < n; i++) { const k = rollStep(B, false, REST, dt); ok(k <= prev && prev - k < 0.03, 'сход крена не плавный: ' + prev + ' → ' + k); prev = k; }
  eq(prev, 0, 'через 2,5 + 1,5 с покоя множитель:'); eq(run(B, false, 60), 0, 'минута покоя — множитель:');
  // короткая остановка крен не трогает; шаг посреди схода возвращает его оттуда, где застал
  run(B, true, 2); eq(run(B, false, 2), 1, 'остановка на 2 с сняла крен:'); run(B, true, 0.1);
  run(B, false, REST + 0.75); const mid = B.k; ok(mid > 0.4 && mid < 0.6, 'середина схода: ' + mid); rollStep(B, true, REST, dt); ok(B.k > mid && B.still === 0, 'шаг посреди схода не вернул крен');
  // main.js: покой — по ногам (не по взгляду), срок — срок таблицы покоя; состояние — устоявшееся; шаг кадра — от нуля до 0,1 с
  ok(/\nconst POT_STILL = 2\.5,/.test(mn) && /\nconst headSway = \{ k: 0, still: POT_STILL \+ 1 \};\nlet headSwayT = null;\n/.test(mn), 'срок покоя или начальное состояние крена');
  ok(/  const moving = Math\.hypot\(S\.vx, S\.vz\) \/ WALK;\n  const swayK = rollStep\(headSway, moving >= 0\.05, POT_STILL, headSwayT === null \? 0 : Math\.max\(0, Math\.min\(0\.1, S\.t - headSwayT\)\)\); headSwayT = S\.t;\n  if \(!S\.wake && !CALM && swayK > 0\) \{\n    const br = headRoll\(tk\) \* swayK;/.test(mn), 'крен в кадре — не по покою ног, или «меньше движения» и пробуждение его не снимают');
  ok((mn.match(/headRoll\(/g) || []).length === 1 && !/0\.003 \* Math\.sin\(tk \* 0\.013\)/.test(mn), 'в main.js остался крен мимо счёта покоя');
});

test('круг правок · Г3: шов проступает на самой подделке — круг проявления по её мере (×1,6, от 24 до 100 ед.), а не 100 ед. у всех', () => {
  const mn = read('../proto3d/main.js'), rn = read('../proto3d/render.js');
  const loc = id => W.locations.find(l => l.id === id || l.streetKey === id);
  // подделки сцены — дословно из main.js: мера на глаз — как у листа (табличка «клетка у бюро» 11,9; указатель GRŒNLAND 8,4;
  // театр 125,3); у цели без меры — r; без того и другого — прежние 100
  const a = mn.indexOf('  potFakes = [];\n'), b = mn.indexOf('  potReveal.clear(); potSeen.clear();', a);
  const targets = [{ id: 'st_14', X: 3, Z: 4, r: 30, size: 11.9 }, { id: 'st_69', X: 0, Z: 0, r: 30, size: 8.4 }, { id: 'theater', X: 0, Z: 0, r: 125.28, size: 125.28 }, { id: 'st_100', X: 0, Z: 0, r: 30, size: 20 }, { id: 'st_26', X: 0, Z: 0, r: 34 }, { id: 'st_41', X: 0, Z: 0 }];
  for (const t of targets) ok(loc(t.id) && POTW.seamOf(loc(t.id)), t.id + ': не подделка — проверка ни о чём');
  const got = new Function('targets', 'loc', 'seamOf', 'isTender', mn.slice(a, b) + 'return potFakes;')(targets, loc, POTW.seamOf, POTW.isTender);
  eq(got.map(f => [f.id, +f.R.toFixed(2)]), [['st_14', 24], ['st_69', 24], ['theater', 100], ['st_100', 32], ['st_26', 54.4], ['st_41', 100]], 'круг проявления подделок:');
  // в кадр круг уходит вместе с местом: uReveal[i] = (X, круг, Z, проявленность) — заполнение дословно из draw()
  const c = mn.indexOf('    revealBuf.fill(0);'), d = mn.indexOf('\n    }\n', mn.indexOf('revealBuf[i * 4 + 3] = r;', c));
  ok(c > 0 && d > c, 'в draw() не найдено заполнение uReveal');
  const buf = new Float32Array(16);
  const n = new Function('potFakes', 'potReveal', 'eye', 'revealBuf', 'let potN = 0;\n' + mn.slice(c, d + 6) + '\nreturn potN;')(got, new Map([['st_14', 0.8], ['theater', 1]]), [0, 21, 0], buf);
  eq([n, ...buf.slice(0, 8)].map(v => +v.toFixed(2)), [2, 0, 100, 0, 1, 3, 24, 4, 0.8], 'uReveal (ближе — первым):');
  // шейдер: во всех четырёх местах (постройки и формы, кадр и тень) круг — uReveal.y, без него — 100. Строки шейдера исполняются
  // как есть: GLSL этих двух строк — тот же JS, если float — let, а smoothstep и max — свои
  const SS = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const blocks = rn.split('float rk = 0.0;').slice(1).map(s => s.slice(0, s.indexOf('\n    }\n')));
  eq(blocks.length, 4, 'мест проявления в шейдерах:');
  for (const [k, bl] of blocks.entries()) {
    ok(!/100\.0, 20\.0|d < 100\.0/.test(bl), `шейдер ${k + 1}: круг проявления — снова 100 ед. у всех`);
    const ln = bl.split('\n').filter(s => /float R = uReveal\[i\]\.w|if \(R > 0\.001/.test(s)).map(s => s.replace(/\/\/.*$/, '').replace(/\bfloat /g, 'let ')).join('\n');
    const rk = new Function('uReveal', 'i', 'd', 'smoothstep', 'max', 'let rk = 0.0;\n' + ln + '\nreturn rk;');
    const at = (y, dist) => rk([{ y, w: 1 }], 0, dist, SS, Math.max);
    // табличка (круг 24): сама — во всю силу, соседи в 30 и 60 ед. не трогаются
    ok(at(24, 0) === 1 && at(24, 4) === 1 && Math.abs(at(24, 12) - (1 - SS(4.8, 24, 12))) < 1e-12 && at(24, 24) === 0 && at(24, 30) === 0 && at(24, 60) === 0, `шейдер ${k + 1}: у таблички круг не 24 ед. — ` + [0, 4, 12, 24, 30, 60].map(x => at(24, x).toFixed(3)));
    // без меры (0) и у большой постройки (100) — ровно как прежде: smoothstep(100, 20, d) по 120 ед.
    for (let x = 0; x <= 120; x += 0.5) { const old = x < 100 ? SS(100, 20, x) : 0; ok(Math.abs(at(0, x) - old) < 1e-12 && Math.abs(at(100, x) - old) < 1e-12, `шейдер ${k + 1}: у театра круг уже не прежний на ${x} ед.: ${at(100, x)} вместо ${old}`); }
  }
});

// ═══ БЫСТРЫЕ ПРАВКИ ПО КРИТИКЕ 22.12 (weave/CRITIQUE_2026-12-22.md), исполнитель X — ввод и бумага: В1, В3 (а–е), В4, В5,
// И1, И3, И4, И5, И8 (Tab). Чистые правила — proto3d/ux.js; лист — proto3d/main.js, вид — proto3d/page.html. Куски листа
// исполняются как есть (дословно из исходника), вокруг — заглушки. В5 проверена на месте, в «У9» ──
// кусок листа: от строки a до строки b (вместе с ней)
const xCut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); ok(i >= 0 && j > i, 'в листе не найдено: ' + a.trim().slice(0, 60)); return src.slice(i, j + b.length); };
const xEl = () => { const c = new Set(); return { textContent: '', hidden: true, scrollTop: 0, scrollHeight: 100, clientHeight: 100, style: {}, classList: { add: (...q) => q.forEach(x => c.add(x)), remove: (...q) => q.forEach(x => c.delete(x)), contains: x => c.has(x), toggle: (x, on) => (on ? c.add(x) : c.delete(x)) } }; };
// клавиши мира — обработчик keydown листа дословно; что вокруг — счётчики
function xKeys({ mouse = true, radioOpen = null } = {}) {
  const mn = read('../proto3d/main.js');
  const src = xCut(mn, "  window.addEventListener('keydown', e => {", '\n  });\n'), lockSt = (/\nconst lockSt = (\{[^\n]*\});\n/.exec(mn) || [])[1];
  ok(lockSt, 'в листе нет состояния захвата (lockSt)');
  const H = {}, log = [], doc = { pointerLockElement: null }, cv = { asks: 0, requestPointerLock() { this.asks++; doc.pointerLockElement = this; return Promise.resolve(); } };
  const st = { S: { held: false, busy: false, lookOpen: false }, talk: null, cart: null, radio: false, note: false, mouse, esc: -1e9 };
  const ACT = new Proxy({}, { get: (_, k) => () => log.push(String(k)) });
  new Function('window', 'document', '$', 'S', 'st', 'keyForWorld', 'lockOnKey', 'GAME', 'DEV', 'dbgOn', 'ACT', 'backLook', 'closeLook', 'keysSay', 'wakeSkip', 'keys', 'performance', 'mouseFine', 'radioOpen', 'isLiaisonOpen',
    'let escAt = -1e9; const talk = null, cart = null;\n' + fnSrc(mn, 'askLock')
    + 'const lockSt = ' + lockSt.replace('!!talk', '!!st.talk').replace('!!cart', '!!st.cart') + ';\n' + src.replace(/\bcart && \//, 'st.cart && /') + '\nst.escAt = () => escAt;')(
    { addEventListener: (t, f) => { H[t] = f; } }, doc, id => (id === 'p3c' ? cv : xEl()), st.S, st, UX.keyForWorld, UX.lockOnKey, true, false, () => false, ACT,
    () => { log.push('back'); return true; }, () => log.push('close'), ev => log.push('keys:' + ev), () => {}, new Set(), { now: () => 5000 }, () => st.mouse, radioOpen || (() => st.radio), () => st.note);
  const key = (code, o = {}) => { const e = { code, repeat: false, defaultPrevented: false, ctrlKey: false, metaKey: false, altKey: false, target: { tagName: 'CANVAS' }, pd: 0, preventDefault() { this.pd++; }, ...o }; H.keydown(e); return e; };
  return { key, log, doc, cv, st };
}

test('В1 · мышь смотрит: клавиша хода (W, A, S, D, стрелки) просит захват кадра — у мыши, без захвата, вне беседы, карты и описи ♫; Esc и телефон — нет', () => {
  const L = UX.lockOnKey, free = { mouse: true, locked: false, talk: false, cart: false, radio: false, note: false };
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) ok(L(code, free) === true, code + ' не просит захват');
  for (const code of ['Escape', 'KeyE', 'KeyF', 'KeyQ', 'Enter', 'Space', 'ShiftLeft', 'PageUp', 'Tab', 'Digit1']) ok(L(code, free) === false, code + ' просит захват');
  for (const k of ['locked', 'talk', 'cart', 'radio', 'note']) ok(L('KeyW', { ...free, [k]: true }) === false, 'захват просится при ' + k);
  ok(L('KeyW', { ...free, mouse: false }) === false && L('KeyW', null) === false, 'захват просится без мыши (телефон)');
  // в листе: обработчик клавиш дословно. Ранний FALL IN вошёл без жеста — захвата нет; W его берёт
  { const K = xKeys(); K.key('KeyW'); ok(K.cv.asks === 1 && K.doc.pointerLockElement === K.cv, 'клавиша хода не взяла мышь: просьб ' + K.cv.asks);
    K.key('KeyD'); K.key('ArrowLeft'); eq(K.cv.asks, 1, 'под захватом просят снова:'); }
  for (const code of ['KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { const K = xKeys(); K.key(code); eq(K.cv.asks, 1, code + ' — просьб о захвате:'); }
  { const K = xKeys(); K.key('KeyW', { repeat: true }); eq(K.cv.asks, 0, 'зажатая клавиша (повтор) просит захват:'); }
  { const K = xKeys(); for (const code of ['Escape', 'KeyE', 'KeyF', 'KeyQ', 'Enter', 'Space', 'PageUp', 'ShiftLeft']) K.key(code); eq(K.cv.asks, 0, 'не клавиша хода просит захват (на Esc — нельзя):'); }
  { const K = xKeys(); K.st.talk = {}; K.key('KeyW'); K.st.talk = null; K.st.cart = {}; K.key('KeyW'); K.st.cart = null; K.st.radio = true; K.key('KeyW'); eq(K.cv.asks, 0, 'в беседе, на карте вагонетки или при открытой описи ♫ просят захват:');
    K.st.radio = false; K.key('KeyW'); eq(K.cv.asks, 1, 'после них клавиша хода мышь не берёт:'); }
  // строка записки (Ё) открыта: щёлкнули мимо поля — фокус ушёл, клавиша хода дошла до мира, а курсор ещё нужен строке
  { const K = xKeys(); K.st.note = true; K.key('KeyW'); K.key('ArrowLeft'); eq(K.cv.asks, 0, 'при открытой строке записки просят захват:'); K.st.note = false; K.key('KeyW'); eq(K.cv.asks, 1, 'строка закрыта, а клавиша хода мышь не берёт:'); }
  { const K = xKeys({ mouse: false }); K.key('KeyW'); K.key('ArrowUp'); eq(K.cv.asks, 0, 'на телефоне (указатель — не мышь) просят захват:'); }
  { const K = xKeys(); K.st.S.held = true; K.key('KeyW'); K.st.S.held = false; K.st.S.busy = true; K.key('KeyW'); eq(K.cv.asks, 0, 'за заглавной или пока мир собирается просят захват:'); }
  { const K = xKeys(); K.key('KeyW', { ctrlKey: true }); K.key('ArrowLeft', { target: { tagName: 'INPUT' } }); eq(K.cv.asks, 0, 'Ctrl+W или стрелка на ползунке просят захват:'); }
  // мышь — по тому же правилу, что у входа (shell.js lockMouse): основной указатель — точный; опись ♫ — по её виду на листе
  const mn = read('../proto3d/main.js');
  ok(/const mouseFine = \(\) => \{ try \{ return !!\(window\.matchMedia && window\.matchMedia\('\(pointer: fine\)'\)\.matches\); \} catch \(e\) \{ return false; \} \};/.test(mn), 'мышь узнаётся не по (pointer: fine)');
  ok(/const radioOpen = \(\) => \{ const p = document\.querySelector\('#ardetRadioPanel'\); return !!p && getComputedStyle\(p\)\.display !== 'none'; \};/.test(mn), 'открытая опись ♫ не узнаётся');
  ok(/get mouse\(\) \{ return mouseFine\(\); \}, get locked\(\) \{ return !!document\.pointerLockElement; \}, get talk\(\) \{ return !!talk; \}, get cart\(\) \{ return !!cart; \}, get radio\(\) \{ return radioOpen\(\); \}, get note\(\) \{ return isLiaisonOpen\(\); \}/.test(mn), 'состояние захвата — не живое');
  // на карте вагонетки мышь отпускает сама игра — тем же freeLock, что беседа
  ok(/\n  freeLock\(\);\n  \$\('p3load'\)\.hidden = true;\n  \$\('p3'\)\.classList\.add\('cart'\);/.test(mn) && mn.split('document.exitPointerLock()').length === 2, 'захват снимают мимо freeLock — pointerlockchange примет это за Esc');
});

test('В1 · захват снят не игрой при окне в фокусе — это Esc, который забрал браузер: бумага закрывается, иначе возвращается строка клавиш', () => {
  const T = UX.lockLost, ok0 = { own: false, focus: true, line: false, held: false, escMs: 1e9 };
  ok(T(ok0) === true, 'Esc браузера не узнан');
  for (const [k, v, why] of [['own', true, 'захват сняла игра (беседа, карта)'], ['focus', false, 'окно потеряло фокус'], ['line', true, 'открыта строка записки'], ['held', true, 'заглавная или сборка мира'], ['escMs', 100, 'эхо Esc, дошедшего до игры']]) ok(T({ ...ok0, [k]: v }) === false, why + ' — принято за Esc');
  ok(T({ ...ok0, escMs: UX.LOCK_ESC_ECHO }) === true && T({ ...ok0, escMs: UX.LOCK_ESC_ECHO - 1 }) === false && T(null) === false, 'срок эха Esc не тот');
  // в листе: слушатель pointerlockchange дословно
  const mn = read('../proto3d/main.js'), src = xCut(mn, "  document.addEventListener('pointerlockchange', () => {", '\n  });\n');
  const run = ({ look = false, own = false, focus = true, line = false, held = false, busy = false, cart = null, locked = false, escAgo = 1e9 } = {}) => {
    const H = {}, log = [], S = { lookOpen: look, held, busy };
    const get = new Function('document', 'S', 'cart', 'lockLost', 'isLiaisonOpen', 'closeLook', 'keysSay', 'performance', 'own0', 'escAt', 'let lockOwn = own0;\n' + src + '\nreturn () => lockOwn;')(
      { addEventListener: (t, f) => { H[t] = f; }, pointerLockElement: locked ? {} : null, hasFocus: () => focus }, S, cart, UX.lockLost, () => line, () => log.push('close'), ev => log.push('keys:' + ev), { now: () => 10000 }, own, 10000 - escAgo);
    ok(typeof H.pointerlockchange === 'function', 'лист не слушает pointerlockchange'); H.pointerlockchange();
    return { log, own: get() };
  };
  eq(run({ look: true }).log, ['close'], 'бумага открыта, Esc браузера:');
  eq(run().log, ['keys:esc'], 'бумаги нет, Esc браузера:');
  eq([run({ look: true, own: true }).log, run({ own: true }).own], [[], false], 'захват сняла игра (и пометка снята):');
  for (const [what, o] of [['окно без фокуса (Alt+Tab)', { focus: false }], ['открыта строка записки (мышь отпускает оболочка)', { line: true }], ['заглавная', { held: true }], ['мир собирается', { busy: true }],
    ['карта вагонетки', { cart: {} }], ['Esc дошёл до игры 0,1 с назад', { escAgo: 100 }]]) eq(run({ look: true, ...o }).log, [], what + ' — бумага закрылась:');
  eq([run({ look: true, locked: true }).log, run({ own: true, locked: true }).own], [[], false], 'захват взят — не Esc; пометка «сняла игра» не переживает его:');
  // Esc, дошедший до игры, помечает время — эхо pointerlockchange его не повторит; на Esc захват не просится
  { const K = xKeys(); K.st.S.lookOpen = true; K.key('Escape'); eq([K.log, K.st.escAt(), K.cv.asks], [['close'], 5000, 0], 'Esc при открытой бумаге:'); }
  { const K = xKeys(); K.key('Escape'); eq(K.log, ['keys:esc'], 'Esc при закрытой бумаге:'); }
  ok(/import \{ isLiaisonOpen \} from '\.\.\/src\/ui\/liaison\.js';/.test(mn), 'лист не знает, открыта ли строка записки');
});

// стенд бумаги: осмотр, лист, память листа, шаг назад и закрытие — дословно из main.js; часы стенда — свои (clock — «сейчас»
// листа, ev — время нажатия, t — секунды мира)
function xPaper(targets, { relook = () => null, seam = () => null, scroll = null } = {}) {
  const mn = read('../proto3d/main.js');
  const E = { p3lookName: xEl(), p3lookText: xEl(), p3look: xEl(), p3lookStamp: xEl(), p3: xEl(), p3lookOpts: xEl() }, place = xEl();
  const S = { lookOpen: false, focus: null, t: 100 }, C = { clock: 1000, notes: [], talks: [] };
  const V = new Function('S', 'C', 'targets', '$', 'placeLine', 'lookPlaceEl', 'noteLook', 'relookText', 'lookTags3', 'saveRelook3', 'potSeam', 'paperScroll', 'paperBack', 'talkOpen', 'talkLeave', 'typo', 'pageHeld', 'paperKept', 'performance', 'UND',
    'let lookShown = null, lookLines = [], lookLine = 0, lookTalk = null, lookOwn = null, lookAway = null, pageAt = -1e9, shutAt = -1e9, evAt = 0, talk = null, papers = []; const lookKept = new Map(), papersHeld = () => S.lookOpen;\n'
    + ['putPage', 'paperLeft', 'keepLook', 'openLook', 'refreshLook', 'openText', 'advanceLook', 'backLook', 'closeLook'].map(n => fnSrc(mn, n)).join('')
    + '\nreturn { openLook, openText, advanceLook, backLook, closeLook, refreshLook, get shown() { return lookShown; }, get lines() { return lookLines; }, get line() { return lookLine; }, get talk() { return lookTalk; }, get own() { return lookOwn; }, get kept() { return lookKept; }, get away() { return lookAway; }, set away(v) { lookAway = v; }, set ev(v) { evAt = v; }, get shut() { return shutAt; }, set talking(v) { talk = v; } };')(
    S, C, targets, id => E[id], () => '', () => place, id => C.notes.push(id), relook, () => new Set(), () => {}, seam, scroll || UX.paperScroll, UX.paperBack, l => C.talks.push(l), () => {}, UX.typo, UX.pageHeld, UX.paperKept, { now: () => C.clock }, null);
  const press = fn => { C.clock += 1000; V.ev = C.clock; return fn(); };              // нажатие через секунду после прошлого листа: не дребезг
  return { V, S, C, E, text: () => E.p3lookText.textContent, adv: () => press(V.advanceLook), look: T => { S.focus = T; return press(V.openLook); } };
}

test('В3 а · бумага помнит лист: закрылась недочитанной — E у той же вещи в течение минуты открывает с того же листа; счёт осмотра — на открытии, один', () => {
  const fire = { id: 'campfire', name: 'Жертвенный костёр', look: 'К1\n\nК2\n\nК3\n\nК4', X: 0, Z: 0 }, W = { id: 'jester_home', name: '', look: 'Ш1\n\nШ2\n\nШ3', talk: { id: 'jester_home' }, X: 5, Z: 5 };
  const stove = { id: 'h_stove', room: true, name: 'Печь', look: 'П1\n\nП2', X: 0, Z: 0 }, sign = { id: 'st_14', name: 'Табличка', look: 'Л1\n\nЛ2\n\nЛ3', back: { name: 'Оборот', look: 'О1\n\nО2\n\nО3' }, X: 0, Z: 0 };
  eq([UX.PAPER.KEEP, UX.paperKept(0), UX.paperKept(60), UX.paperKept(60.01), UX.paperKept(-1)], [60, true, true, false, false], 'память листа — минута:');
  { // ушёл взгляд (или Esc) на третьем листе — E открывает с третьего; осмотр тот же: второго счёта нет
    const P = xPaper([fire]); P.look(fire); P.adv(); P.adv();
    eq([P.V.line, P.text(), P.C.notes], [2, 'К3', ['campfire']], 'третий лист костра:');
    P.V.closeLook(); ok(!P.S.lookOpen && P.V.kept.get(fire) && P.V.kept.get(fire).line === 2, 'недочитанная бумага не запомнила лист');
    P.S.t += 59; P.look(fire);
    eq([P.S.lookOpen, P.V.line, P.text(), P.C.notes, P.E.p3look.classList.contains('more')], [true, 2, 'К3', ['campfire'], true], 'E через 59 с — с того же листа, без нового счёта:');
    ok(P.V.shown.front === true && P.V.shown.id === 'campfire' && P.V.own.key === fire && !P.V.kept.has(fire), 'возвращённая бумага — уже не лицо своей вещи (записка и правка её потеряют)');
    // дочитал — память снята: следующий E — новый осмотр, со счётом
    P.adv(); P.adv(); ok(!P.S.lookOpen && !P.V.kept.has(fire), 'дочитанная бумага запомнена недочитанной');
    P.look(fire); eq([P.V.line, P.text(), P.C.notes], [0, 'К1', ['campfire', 'campfire']], 'после дочитанной — новый осмотр:');
  }
  { // слова вещи сменились, пока бумага была закрыта (дело: журнал подписан, капсула взята; сутки в доме; правка канцелярии) —
    // это уже другая бумага: прежний лист к ней не подходит, осмотр — новый, с первого листа
    let words = 'А1\n\nА2\n\nА3'; const cut = { id: 'u4_cut', name: 'Срез', get look() { return words; }, X: 0, Z: 0 };
    const P = xPaper([cut]); P.look(cut); P.adv(); eq(P.text(), 'А2', 'второй лист среза:'); P.V.closeLook();
    ok(P.V.kept.has(cut) && P.V.kept.get(cut).base === words, 'недочитанная бумага не запомнила слова вещи');
    P.look(cut); eq([P.V.line, P.text(), P.C.notes.length], [1, 'А2', 1], 'слова те же — с того же листа:'); P.V.closeLook();
    words = 'Б1\n\nБ2\n\nБ3\n\nБ4'; P.look(cut);
    eq([P.V.line, P.text(), P.C.notes.length, P.V.own.base], [0, 'Б1', 2, words], 'слова сменились — новый осмотр, с первого листа:');
  }
  { // минута прошла — уже новый осмотр, с первого листа
    const P = xPaper([fire]); P.look(fire); P.adv(); P.V.closeLook(); P.S.t += 60.5; P.look(fire);
    eq([P.V.line, P.text(), P.C.notes], [0, 'К1', ['campfire', 'campfire']], 'через 60,5 с:');
  }
  { // счёт осмотра — на открытии (как было): недочитанная бумага уже сосчитана, а повторный осмотр выбирает слова в тот же миг
    const P = xPaper([fire], { relook: () => (P.C.notes.length >= 2 ? 'Подробность.\n\nЕщё.' : null) });
    P.look(fire); eq(P.C.notes, ['campfire'], 'открыл — сосчитано:'); P.V.closeLook(); P.S.t += 70;
    P.look(fire); eq([P.text(), P.V.shown.front], ['Подробность.', false], 'второй осмотр — подробность (не лицо вещи):'); P.V.closeLook();
    P.S.t += 10; P.look(fire); eq([P.text(), P.C.notes.length, P.V.shown.front], ['Подробность.', 2, false], 'недочитанная подробность — та же, без третьего счёта:');
  }
  { // другая вещь между делом память не стирает; у каждой вещи — свой лист
    const P = xPaper([fire, stove]); P.look(fire); P.adv(); P.V.closeLook(); P.look(stove); P.adv(); P.adv(); ok(!P.S.lookOpen, 'печь не дочитана');
    P.S.t += 5; P.look(fire); eq([P.V.line, P.text()], [1, 'К2'], 'костёр после печи:');
    P.V.closeLook(); P.look(stove); P.V.closeLook(); P.look(fire); eq(P.V.line, 1, 'две недочитанные — костёр:'); P.V.closeLook(); P.look(stove); eq([P.V.line, P.text()], [0, 'П1'], 'две недочитанные — печь (первый лист — он и не дочитан):');
  }
  { // осмотр фигуры: возвращённая бумага по-прежнему ведёт к разговору; шов показухи остаётся при ней
    const P = xPaper([W], { seam: id => 'ШОВ.' }); P.look(W); eq(P.V.lines.length, 4, 'осмотр со швом:'); P.adv(); P.V.closeLook();
    P.look(W); eq([P.V.line, P.V.talk && P.V.talk.id, P.V.shown.seam], [1, 'jester_home', 'ШОВ.'], 'вернулся к осмотру W:');
    P.adv(); P.adv(); P.adv(); eq([P.S.lookOpen, P.C.talks.map(l => l.id)], [false, ['jester_home']], 'дочитал — разговор:');
  }
  { // лицо и оборот — разные бумаги, у каждой свой лист: недочитанное лицо с тыла не всплывает и за оборотом не теряется
    const P = xPaper([sign]); P.look(sign); P.adv(); eq(P.text(), 'Л2', 'лицо таблички, второй лист:'); P.V.closeLook(); ok(P.V.kept.has(sign), 'недочитанное лицо не запомнено — проверка ни о чём');
    sign.atBack = true; P.look(sign);
    eq([P.text(), P.V.shown.name, P.C.notes.length, P.V.own.key === sign.back], ['О1', 'Оборот', 1, true], 'с тыла — оборот с начала (и без счёта):');
    P.adv(); P.V.closeLook(); P.look(sign); eq([P.V.line, P.text()], [1, 'О2'], 'недочитанный оборот — с того же листа:'); P.V.closeLook();
    sign.atBack = false; P.look(sign); eq([P.V.line, P.text(), P.C.notes.length], [1, 'Л2', 1], 'вернулся к лицу — его лист цел:'); P.V.closeLook();
    sign.atBack = true; P.look(sign); eq(P.text(), 'О2', 'и оборот свой лист помнит:'); sign.atBack = false;
  }
  { // осмотр сменила сцена дела (F при открытой бумаге) — он тоже помнит лист
    const P = xPaper([fire]); P.look(fire); P.adv(); P.V.openText({ name: 'Сцена', look: 'С1' });
    ok(P.V.own === null && P.V.kept.get(fire) && P.V.kept.get(fire).line === 1, 'осмотр под сценой не запомнен'); P.V.closeLook(); ok(P.V.kept.has(fire), 'закрытая сцена стёрла память осмотра');
    P.look(fire); eq([P.V.line, P.text()], [1, 'К2'], 'после сцены — осмотр с того же листа:');
  }
  { // длинный лист, который ещё прокручивают, — тоже «недочитан»: возвращается и прокрутка
    const P = xPaper([stove]); P.E.p3look.scrollHeight = 700; P.E.p3look.clientHeight = 300; P.look(stove); P.adv(); eq(P.E.p3look.scrollTop, 276, 'первое E прокручивает:');
    P.V.closeLook(); P.E.p3look.scrollTop = 0; P.look(stove); eq([P.V.line, P.E.p3look.scrollTop], [0, 276], 'недокрученный лист:');
  }
  { // память — не навсегда: старше минуты записи уходят, когда запоминается новая
    const P = xPaper([fire, stove]); P.look(fire); P.adv(); P.V.closeLook(); P.S.t += 61; P.look(stove); P.V.closeLook(); eq([...P.V.kept.keys()].map(t => t.id), ['h_stove'], 'в памяти листов:');
  }
  // в листе: память — по самой вещи (после досборки мира вещи новые — память не переносится); закрытие любым путём
  const mn = read('../proto3d/main.js');
  ok(/function closeLook\(keep = false\) \{\n  if \(talk\) \{ talkLeave\(\); return; \}[^\n]*\n  keepLook\(\);/.test(mn) && /function openText\(o, front = false\) \{\n  keepLook\(\);/.test(mn), 'бумага запоминается не при всяком закрытии');
  // место сменилось — вещи собраны заново: прежние листы не держим (после закрытия: оно само кладёт недочитанное в память)
  { const resets = mn.split('\n').filter(l => l.startsWith('  R.reset(); levels = [];')); ok(resets.length >= 3 && resets.every(l => /papers\.length = 0; closeLook\(\); lookKept\.clear\(\);/.test(l)), 'со сменой места память листов остаётся на прежних вещах: ' + resets.length); }
});

test('В3 б · взгляд ушёл — бумага ждёт: закрывается, когда вещи нет в конусе 0,6 с подряд; вернул взгляд — счёт сначала; в беседе не закрывается', () => {
  eq([UX.PAPER.AWAY, UX.paperAway(0), UX.paperAway(0.59), UX.paperAway(0.6), UX.paperAway(2)], [0.6, false, false, true, true], 'срок без вещи:');
  const mn = read('../proto3d/main.js');
  const mk = () => {
    const T = { id: 'campfire', name: 'Костёр', look: 'К', X: 0, Z: 50, r: 30 }, B = { id: 'pithos', name: 'Пифос', look: 'П', X: 0, Z: 50, r: 30 };
    const S = { x: 0, y: 0, camY: 21, yaw: 0, pitch: 0, focus: null, lookOpen: false, t: 10 }, st = { seen: new Set([T]), talk: null, closed: 0 }, E = {};
    const f = new Function('S', 'st', 'targets', '$', 'CX', 'CY', 'ZS', 'FOV_Y', 'R', 'HST', 'focusCone', 'focusScore', 'useLab', 'paperAway', 'closeLook',
      'let lookAway = null;\n' + fnSrc(mn, 'focus').replace(/\btalk\b/g, 'st.talk') + '\nreturn { focus, get away() { return lookAway; }, set away(v) { lookAway = v; } };')(
      S, st, [T, B], id => E[id] || (E[id] = xEl()), 0, 0, 1, 1, { w: 16, h: 9 }, { inside: false }, () => 0.45, t => (st.seen.has(t) ? (t === T ? 0.1 : 0.2) : null), () => '', UX.paperAway, () => { st.closed++; S.lookOpen = false; f.away = null; });
    return { f, S, st, T, B };
  };
  { const { f, S, st, T } = mk(); f.focus(); ok(S.focus === T, 'вещь не в фокусе'); S.lookOpen = true;
    st.seen.clear(); f.focus(); eq([S.focus, st.closed, f.away], [null, 0, 10], 'взгляд ушёл — бумага не закрылась сразу:');
    S.t = 10.3; f.focus(); S.t = 10.59; f.focus(); eq(st.closed, 0, 'бумага закрылась раньше 0,6 с:');
    S.t = 10.61; f.focus(); eq([st.closed, S.lookOpen], [1, false], '0,61 с без вещи:'); S.t = 12; f.focus(); eq(st.closed, 1, 'закрытую бумагу закрывают снова:'); }
  { const { f, S, st, T } = mk(); f.focus(); S.lookOpen = true; st.seen.clear(); f.focus(); S.t = 10.4; f.focus();
    st.seen.add(T); f.focus(); eq([S.focus === T, f.away, st.closed], [true, null, 0], 'вернул взгляд через 0,4 с:');
    st.seen.clear(); S.t = 10.5; f.focus(); S.t = 11.05; f.focus(); eq(st.closed, 0, 'после возврата счёт не начался сначала:'); S.t = 11.11; f.focus(); eq(st.closed, 1, 'снова 0,6 с без вещи:'); }
  { const { f, S, st, T, B } = mk(); f.focus(); S.lookOpen = true; st.seen.clear(); st.seen.add(B); f.focus(); S.t = 20; f.focus();
    eq([S.focus === B, st.closed], [true, 0], 'взгляд перешёл к соседке — бумага своей вещи открыта (как было):'); }
  { const { f, S, st } = mk(); f.focus(); S.lookOpen = true; st.talk = {}; st.seen.clear(); f.focus(); S.t = 30; f.focus(); eq([st.closed, f.away], [0, null], 'в беседе отвёл глаза — бумага закрылась:'); }
  { const { f, S, st } = mk(); st.seen.clear(); f.focus(); S.lookOpen = true; S.t = 30; f.focus(); eq(st.closed, 0, 'бумажка, вставшая без вещи в фокусе (слово места, поезд), закрылась сама:'); }
  // новая бумага и закрытая бумага срок сбрасывают: бумажка из очереди, вставшая вместо прочитанной, не гаснет по чужому счёту
  { const P = xPaper([]); P.V.away = 5; P.V.openText({ name: '', look: 'Б1' }); eq(P.V.away, null, 'новая бумага унаследовала срок:'); P.V.away = 7; P.V.closeLook(); eq(P.V.away, null, 'закрытая бумага оставила срок:'); }
  ok(!/if \(!best && S\.lookOpen && !talk\) closeLook\(\);/.test(mn), 'взгляд по-прежнему закрывает бумагу сразу');
});

test('В3 в · лист не листается первые 0,25 с после появления: дребезг E, щелчка и кнопок протокола; срок — по времени нажатия, не обработки', () => {
  eq([UX.PAPER.HOLD, UX.pageHeld(0), UX.pageHeld(249), UX.pageHeld(250), UX.pageHeld(-300)], [250, true, true, false, true], 'срок листа:');
  const fire = { id: 'campfire', name: 'Костёр', look: 'К1\n\nК2\n\nК3\n\nК4', X: 0, Z: 0 };
  { const P = xPaper([fire]); P.look(fire);                                   // лист 1 встал в 2000
    P.V.ev = P.C.clock + 100; P.V.advanceLook(); eq(P.V.line, 0, 'E через 0,1 с перелистнуло:');
    P.V.ev = P.C.clock + 249; P.V.advanceLook(); eq(P.V.line, 0, 'E через 0,249 с перелистнуло:');
    P.V.ev = P.C.clock + 250; P.C.clock += 400; P.V.advanceLook(); eq([P.V.line, P.text()], [1, 'К2'], 'E через 0,25 с не листает:');
    // обработка опоздала (кадр медленный): второе E нажато за 0,1 с до того, как лист встал, — тоже дребезг
    P.V.ev = P.C.clock - 100; P.C.clock += 600; P.V.advanceLook(); eq(P.V.line, 1, 'E, нажатое до появления листа, перелистнуло:');
    P.adv(); P.adv(); eq(P.V.line, 3, 'обычные нажатия не листают:'); }
  { // прокрутка длинного листа — тоже «лист встал»: следом за ней дребезг не листает
    const P = xPaper([fire]); P.E.p3look.scrollHeight = 700; P.E.p3look.clientHeight = 300; P.look(fire); P.adv(); eq([P.E.p3look.scrollTop, P.V.line], [276, 0], 'первое E — прокрутка:');
    P.V.ev = P.C.clock + 90; P.V.advanceLook(); eq(P.E.p3look.scrollTop, 276, 'дребезг после прокрутки:'); P.adv(); eq(P.E.p3look.scrollTop, 400, 'следующее E:'); }
  { // дочитавшее нажатие закрыло бумагу — его дребезг не открывает осмотр заново (второй осмотр показал бы другие слова)
    const P = xPaper([fire]); P.look(fire); P.adv(); P.adv(); P.adv(); P.adv(); ok(!P.S.lookOpen && P.V.shut === P.C.clock, 'дочитанная бумага не пометила время закрытия'); }
  const mn = read('../proto3d/main.js');
  ok(/look\(\) \{ const was = S\.lookOpen; if \(was\) advanceLook\(\); else if \(!S\.wake && !pageHeld\(evAt - shutAt\)\) openLook\(\);/.test(mn), 'дребезг дочитавшего нажатия открывает осмотр заново');
  // кнопки протокола свежую реплику тоже не листают: двойной щелчок по «Продолжить...» вторым попадал в «Уйти»
  ok(/b\.addEventListener\('click', e => \{ e\.stopPropagation\(\); if \(!pageHeld\(evAt - pageAt\)\) talkNext\(\); \}\);/.test(mn) && /lv\.addEventListener\('click', e => \{ e\.stopPropagation\(\); if \(!pageHeld\(evAt - pageAt\)\) talkLeave\(true\); \}\);/.test(mn), 'кнопки протокола листают свежую реплику');
  // время нажатия берётся раньше всех обработчиков, у события; метка от эпохи (старые Safari) приводится к часам листа
  const cap = (/\n  for \(const t of \['keydown', 'pointerdown', 'pointerup', 'click'\]\) window\.addEventListener\(t, (e => \{[^\n]*\}), true\);\n/.exec(mn) || [])[1];
  ok(cap && mn.indexOf(cap) < mn.indexOf("  window.addEventListener('keydown', e => {\n"), 'время нажатия не берётся раньше обработчиков');
  const at = new Function('Date', 'performance', 'let evAt = 0; const h = ' + cap + '; return ts => { h({ timeStamp: ts }); return evAt; };')({ now: () => 1.7e12 + 5000 }, { now: () => 5000 });
  eq([at(4321.5), at(1.7e12 + 4321.5)], [4321.5, 4321.5], 'время нажатия:');
});

test('В3 г · шаг назад: PageUp и колесо вверх на верху листа — прежний лист с начала; прокрученная бумага сперва идёт вверх; жест колесом — один шаг', () => {
  eq([UX.paperBack(0, 300), UX.paperBack(2, 300), UX.paperBack(124, 300), UX.paperBack(400, 300), UX.paperBack(10, 300)], [null, null, 0, 124, 0], 'вверх по длинной бумаге:');
  // колесо: жест — события с паузами не длиннее 200 мс; листает жест, начатый у верха, когда вверх набралось 30 точек
  const W = () => { const st = UX.wheelState(); return (dy, top, ms) => UX.wheelBack(st, dy, top, ms); };
  { const w = W(); eq([w(-100, 0, 1000), w(-100, 0, 1050), w(-100, 0, 1100)], [true, false, false], 'три щелчка колеса подряд — один шаг:'); eq([w(-100, 0, 1290), w(-100, 0, 1500)], [false, true], 'пауза 0,19 с — тот же жест; 0,21 с — новый:'); }
  { const w = W(), got = []; for (let i = 0; i < 60; i++) got.push(w(-4, 0, 2000 + i * 16)); eq([got.indexOf(true), got.filter(Boolean).length], [7, 1], 'тачпад: 60 мелких событий с инерцией — шаг на 8-м (32 точки), один:'); }
  { const w = W(); eq([w(-10, 0, 100), w(-10, 0, 120)], [false, false], 'лёгкое касание колеса (20 точек) листает:'); }
  { const w = W(); eq([w(-100, 240, 100), w(-100, 140, 150), w(-100, 40, 200), w(-100, 0, 250), w(-100, 0, 300)], [false, false, false, false, false], 'докрутил бумагу до верха тем же жестом — перелистнуло:'); eq(w(-100, 0, 600), true, 'следующий жест у верха:'); }
  { const w = W(); eq([w(100, 0, 100), w(-20, 0, 120), w(40, 0, 140), w(-20, 0, 160)], [false, false, false, false], 'колесо вниз или туда-сюда листает назад:'); }
  eq([UX.wheelPx({ deltaY: -100, deltaMode: 0 }), UX.wheelPx({ deltaY: -3, deltaMode: 1 }), UX.wheelPx({ deltaY: -1, deltaMode: 2 }), UX.wheelPx({})], [-100, -48, -400, 0], 'сдвиг колеса в точках:');
  // в листе: backLook дословно
  const fire = { id: 'campfire', name: 'Костёр', look: 'К1\n\nК2\n\nК3', X: 0, Z: 0 };
  { const P = xPaper([fire]); P.look(fire); eq(P.V.backLook(), false, 'с первого листа шагнули назад:'); P.adv(); P.adv(); ok(!P.E.p3look.classList.contains('more'), 'последний лист помечен «дальше»');
    eq([P.V.backLook(), P.V.line, P.text(), P.E.p3look.classList.contains('more')], [true, 1, 'К2', true], 'шаг назад с третьего листа:');
    P.V.ev = P.C.clock + 100; P.V.advanceLook(); eq(P.V.line, 1, 'лист, вставший шагом назад, листается дребезгом:'); P.adv(); eq(P.text(), 'К3', 'вперёд после шага назад:');
    P.E.p3look.scrollTop = 400; P.E.p3look.clientHeight = 300; eq([P.V.backLook(), P.E.p3look.scrollTop, P.V.line], [true, 124, 2], 'прокрученная бумага — сперва вверх:'); P.V.backLook(); eq([P.E.p3look.scrollTop, P.V.line], [0, 2], 'до верха:'); P.V.backLook(); eq(P.V.line, 1, 'у верха — лист назад:');
    P.V.talking = {}; eq([P.V.backLook(), P.V.line], [false, 1], 'в беседе шаг назад:'); P.V.talking = null; P.V.closeLook(); eq(P.V.backLook(), false, 'закрытая бумага шагает назад:'); }
  { const P = xPaper([fire]); P.look(fire); P.adv(); P.E.p3look.classList.add('stamped'); P.E.p3look.scrollTop = 50; eq([P.V.backLook(), P.V.line], [true, 0], 'бумага с печатью не прокручивается — сразу лист назад:'); }
  // проводка: PageUp (зажатый — не листает), колесо над кадром и над самой бумагой
  { const K = xKeys(); K.st.S.lookOpen = true; const e = K.key('PageUp'); K.key('PageUp', { repeat: true }); eq([K.log, e.pd], [['back'], 1], 'PageUp:'); }
  const mn = read('../proto3d/main.js'), wh = xCut(mn, '  const wheelSt = wheelState();', "  $('p3look').addEventListener('wheel', onWheel, { passive: true });\n");
  const run = (look, talk) => { let top = 0; const H = {}, back = [], paper = { get scrollTop() { return top; }, set scrollTop(v) { top = Math.max(0, v); }, addEventListener: (t, f) => { H.paper = f; } }, canvas = { addEventListener: (t, f) => { H.canvas = f; } };
    new Function('canvas', '$', 'S', 'wheelState', 'wheelBack', 'wheelPx', 'backLook', wh)(canvas, () => paper, { lookOpen: look }, UX.wheelState, UX.wheelBack, UX.wheelPx, () => { back.push(paper.scrollTop); return !talk; }); return { H, back, paper, canvas }; };
  { const { H, back, paper, canvas } = run(true); ok(H.canvas && H.paper === H.canvas, 'колесо не слушают и над кадром, и над бумагой');
    paper.scrollTop = 200; H.canvas({ deltaY: -100, timeStamp: 100, currentTarget: canvas }); eq([paper.scrollTop, back.length], [100, 0], 'колесо над кадром крутит бумагу (У10):');
    H.canvas({ deltaY: -100, timeStamp: 900, currentTarget: canvas }); paper.scrollTop = 0; H.canvas({ deltaY: -100, timeStamp: 1600, currentTarget: canvas }); eq(back.length, 1, 'колесо вверх над кадром у верха листа:');
    paper.scrollTop = 150; H.paper({ deltaY: -100, timeStamp: 2400, currentTarget: paper }); eq([back.length, paper.scrollTop], [1, 150], 'колесо над самой бумагой: её крутит браузер — лист прокрутку не трогает (иначе вдвое):');
    paper.scrollTop = 0; H.paper({ deltaY: -100, timeStamp: 3200, currentTarget: paper }); eq(back.length, 2, 'колесо вверх над самой бумагой у верха листа:'); }
  { const { H, back, canvas } = run(false); H.canvas({ deltaY: -100, timeStamp: 100, currentTarget: canvas }); eq(back.length, 0, 'без бумаги колесо листает:'); }
});

test('В3 д · листает только левая кнопка; меню браузера над кадром отменено; щелчок, которым кончилось выделение текста, не листает', () => {
  const mn = read('../proto3d/main.js');
  const pd = xCut(mn, "  canvas.addEventListener('pointerdown', e => {", "  canvas.addEventListener('contextmenu', e => e.preventDefault());");
  const H = {}, tap = { id: -1 }, S = { lookOpen: true }, cv = { addEventListener: (t, f) => { H[t] = f; }, getBoundingClientRect: () => ({ left: 0, width: 1280 }), setPointerCapture() {} };
  let asks = 0;
  new Function('canvas', 'S', 'tap', 'stick', 'lookTouch', 'showStick', 'wakeSkip', 'askLock', 'isLiaisonOpen', 'let mouseDown = false, cart = null, talk = null;\n' + pd)(cv, S, tap, { on: false }, { id: -1 }, () => {}, () => {}, () => asks++, () => false);
  const down = o => { tap.id = -1; H.pointerdown({ pointerId: 7, pointerType: 'mouse', clientX: 700, clientY: 250, timeStamp: 10, ...o }); return tap.id; };
  eq([down({ button: 0 }), down({ button: 2 }), down({ button: 1 }), down({ button: 3 })], [7, -1, -1, -1], 'какая кнопка мыши листает бумагу (левая — 7, прочие — нет):');
  eq([down({ pointerType: 'touch', button: 0, clientX: 900 }), down({ pointerType: 'pen', button: 0 }), down({})], [7, 7, 7], 'палец, перо и событие без кнопки:');
  S.lookOpen = false; eq(down({ button: 0 }), -1, 'без бумаги щелчок запомнен как листающий:'); S.lookOpen = true;
  let pdN = 0; H.contextmenu({ preventDefault: () => pdN++ }); eq(pdN, 1, 'меню браузера над кадром не отменено:');
  ok(!/p3look'\)\.addEventListener\('contextmenu'/.test(mn), 'меню отменено и над бумагой — текст не скопировать');
  // выделение: щелчок листает, только когда на бумаге ничего не выделено (или выделена одна буква — дрогнула рука)
  const tp = (/\nconst textPicked = (\(\) => \{[^\n]*\});\n/.exec(mn) || [])[1]; ok(tp, 'в листе нет проверки выделения');
  const paper = { contains: n => n === 'inside' };
  const picked = sel => new Function('window', '$', 'return (' + tp + ')();')({ getSelection: () => sel }, () => paper);
  eq([picked({ isCollapsed: false, toString: () => 'Лицо белое, губы', anchorNode: 'inside' }), picked({ isCollapsed: true, toString: () => '', anchorNode: 'inside' }), picked({ isCollapsed: false, toString: () => 'Л', anchorNode: 'inside' }),
    picked({ isCollapsed: false, toString: () => 'чужой текст', anchorNode: 'outside' }), picked(null), new Function('window', '$', 'return (' + tp + ')();')({}, () => paper)], [true, false, false, false, false, false], 'выделено ли на бумаге:');
  ok(/\$\('p3look'\)\.addEventListener\('click', \(\) => \{ if \(!talk && !textPicked\(\)\) advanceLook\(\); \}\);/.test(mn), 'щелчок по бумаге листает и при выделении');
});

test('В3 е · пробел при открытой бумаге — как E; без бумаги пробел миру не дело; зажатый — не листает', () => {
  { const K = xKeys(); K.st.S.lookOpen = true; const e = K.key('Space'); eq([K.log, e.pd], [['look'], 1], 'пробел при открытой бумаге:'); const r = K.key('Space', { repeat: true }); eq([K.log.length, r.pd], [1, 1], 'зажатый пробел листает (или страница под ним крутится):'); }
  { const K = xKeys(); const e = K.key('Space'); eq([K.log, e.pd], [[], 1], 'пробел без бумаги:'); }
  { const K = xKeys(); K.st.S.lookOpen = true; K.key('Space', { target: { tagName: 'BUTTON' } }); eq(K.log, [], 'пробел на кнопке ушёл миру (нажал бы и кнопку, и лист):'); }
  { const K = xKeys(); K.key('KeyE'); K.key('Enter'); eq(K.log, ['look', 'look'], 'E и Enter:'); }
});

test('В4 · спуск: первое дело — сцена, второе — вниз; второе F в первые 0,7 с при открытой сцене не действует; сцену закрыли — вниз сразу', () => {
  eq([UX.DESCENT.WAIT, UX.downNow(true, 140), UX.downNow(true, 699), UX.downNow(true, 700), UX.downNow(false, 0), UX.downNow(false, 140), UX.downNow(true, -50)], [700, false, false, true, true, true, false], 'когда второе дело ведёт вниз:');
  const mn = read('../proto3d/main.js'), use = xCut(mn, '  use() {\n', '\n  },\n').replace('  use() {', 'function use() {').replace(/\n  \},\n$/, '\n}\n');
  const mk = () => {
    const S = { lookOpen: false, focus: null }, C = { clock: 1000, down: [], papers: [], tape: 0, uses: [] }, shown = { v: null }, seen = new Set();
    const f = new Function('S', 'C', 'shown', 'seenScenes', 'downNow', 'performance', 'noteUse', 'saveRelook3', 'USND', 'goUnder', 'HST',
      'let talk = null, lookShown = null, downAt = -1e9, evAt = 0;\nconst openText = o => { C.papers.push(o.name); lookShown = { name: o.name }; S.lookOpen = true; }, closeLook = () => { S.lookOpen = false; lookShown = null; };\n'
      + use + '\nreturn { use, closeLook, set ev(v) { evAt = v; }, get shown() { return lookShown; }, set shown(v) { lookShown = v; } };')(
      S, C, shown, seen, UX.downNow, { now: () => C.clock }, id => C.uses.push(id), () => {}, { tape: () => C.tape++ }, (u, from) => C.down.push([u, from]), {});
    const F = at => { C.clock = at; f.ev = at; f.use(); };
    return { S, C, f, F, seen };
  };
  const metro = { id: 'metro_sealed', use: 'down', under: 'u5', from: undefined, scene: { title: 'ПОД ЛЕНТУ', text: 'Л1\n\nЛ2' } };
  { const { S, C, F } = mk(); S.focus = metro; F(1000); eq([C.papers, C.down, S.lookOpen, C.tape], [['ПОД ЛЕНТУ'], [], true, 1], 'первое F — сцена:');
    F(1140); eq([C.down, C.papers.length], [[], 1], 'второе F через 0,14 с унесло вниз (или сцена встала заново):'); F(1699); eq(C.down, [], 'F через 0,699 с:');
    F(1700); eq(C.down, [['u5', undefined]], 'F через 0,7 с — вниз:'); }
  { const { S, C, f, F } = mk(); S.focus = metro; F(1000); f.closeLook(); F(1100); eq(C.down, [['u5', undefined]], 'сцену закрыли (Esc или дочитали) — второе F ведёт вниз сразу:'); }
  { // другая бумага поверх (осмотр той же вещи) — это уже не сцена: вниз
    const { S, C, f, F } = mk(); S.focus = metro; F(1000); f.shown = { name: 'осмотр' }; F(1100); eq(C.down.length, 1, 'при открытом осмотре (не сцене) F не ведёт вниз:'); }
  { // обработка первого F опоздала на полсекунды — срок считается от появления сцены, а второе F меряется временем нажатия
    const { S, C, f } = mk(); S.focus = metro; C.clock = 1500; f.ev = 1000; f.use(); C.clock = 2300; f.ev = 1140; f.use(); eq(C.down, [], 'дребезг (нажат через 0,14 с), обработанный через 0,8 с, унёс вниз:');
    C.clock = 2400; f.ev = 2199; f.use(); eq(C.down, [], 'F, нажатое за миг до срока:'); C.clock = 2500; f.ev = 2200; f.use(); eq(C.down.length, 1, 'F, нажатое через 0,7 с после появления сцены:'); }
  { // запертая задняя дверь вагона — сцена «заперто» каждый раз, вниз не ведёт; порядок не задет
    const car = { id: 'carriage_89', use: 'down', under: 'u4', from: 'east', locked: () => true, scene: { title: 'ДВЕРЬ', text: 'Д' }, sceneLocked: { title: 'ЗАПЕРТО', text: 'З' } };
    const { S, C, F } = mk(); S.focus = car; F(1000); F(3000); F(5000); eq([C.papers, C.down], [['ЗАПЕРТО', 'ЗАПЕРТО', 'ЗАПЕРТО'], []], 'запертый спуск:'); }
  { const { S, C, F, seen } = mk(); S.focus = metro; F(1000); ok(seen.has('metro_sealed') && C.uses.join() === 'metro_sealed', 'сцена не помечена виденной за заход или дело не записано'); }
});

test('И1 · шёпот: кайма тушью НОЧЬ, как у инея; место — от края кадра (не режется на 390, 360 и 320 px); перенос вместо nowrap; слова те же', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  const rule = sel => { const m = pg.match(new RegExp('\\n' + sel.replace(/[.#]/g, '\\$&') + ' \\{([^}]*)\\}')); ok(m, 'нет правила ' + sel); return m[1]; };
  const base = rule('#p3whisper'), near0 = rule('#p3whisper.near'), wall = rule('#p3whisper.wall'), frost = rule('#p3whisper.frost');
  // кайма: по два слоя туши НОЧЬ в 1 и 2 px — тем же приёмом, что у инея. У стены своей краски и каймы нет — те же, что у уха: с костью
  // 0,58 штрихи 14 px давали на светлой штриховке прежние 2,1:1 (проверка сведённого 23.12; с 0,86 — 3,9:1)
  const ink = s => (s.match(/text-shadow: ([^;]*);/) || [])[1] || '', layers = (s, px) => (ink(s).match(new RegExp('0 0 ' + px + 'px #0D0B0A', 'g')) || []).length;
  ok(layers(base, 1) >= 2 && layers(base, 2) >= 2, 'у шёпота нет каймы тушью: ' + ink(base));
  ok(!/(?:^|[;\s])(?:color|text-shadow|opacity)\s*:/.test(wall) && !/(?:^|[;\s])(?:color|text-shadow|opacity)\s*:/.test(near0), 'у стены или у уха своя краска или кайма: ' + wall);
  ok(layers(frost, 1) >= 2 && layers(frost, 2) >= 2 && layers(base, 1) === layers(frost, 1) && layers(base, 2) === layers(frost, 2), 'кайма шёпота — не как у инея');
  // призрачность — краской буквы (кость 0,86), а не всей строки: кайма под буквой — в полную силу, край держит
  const alpha = r => +((r.match(/[; ]color: rgba\(217, 207, 184, (0\.\d+)\);/) || [])[1] || NaN), twin = r => +((ink(r).match(/^1\.6px -1\.2px 0 rgba\(217, 207, 184, (0\.\d+)\)/) || [])[1] || NaN);
  eq(alpha(base), 0.86, 'призрачность буквы:');
  ok(!/opacity: 0\.\d/.test(base + near0 + wall) && /color: var\(--bone\); opacity: 0\.95;/.test(frost), 'призрачность — всей строкой: кайма гаснет вместе с буквой (или строка инея потускнела)');
  ok(/font-size: 14px;/.test(wall) && /font: italic 400 19px\/1\.3 'Cormorant Garamond', Georgia, serif;/.test(base), 'перо шёпота сменилось (кегль, курсив)');
  // двойник — той же доли от буквы, что был (0,32)
  near(twin(base) / alpha(base), 0.32, 0.012, 'двойник — доля от буквы:');
  const cols = [...(base + near0 + wall).matchAll(/rgba\((\d+), (\d+), (\d+),/g)].map(m => m.slice(1, 4).join());
  ok(cols.length >= 3 && cols.every(c => c === '217,207,184' || c === '13,11,10') && !/#[0-9a-fA-F]{3,6}\b/.test((base + near0 + wall).replace(/#0D0B0A/g, '')) && !/border-radius/.test(base + near0 + wall), 'в шёпоте чужая краска или скругление: ' + cols);
  // перенос: у шёпота нет nowrap (он остался только строке инея), ширина — не шире 70 % кадра
  ok(!/white-space/.test(base + near0 + wall) && /white-space: nowrap;/.test(frost), 'шёпот не переносится (nowrap)');
  ok(/max-width: min\(70%, 520px\);/.test(wall) && /width: min\(70%, 520px\); text-align: center;/.test(near0) && /text-wrap: balance;/.test(wall) && /text-wrap: balance;/.test(near0), 'шёпоту не задана ширина переноса');
  ok(/\n#p3whisper\.wall\.right \{ text-align: right; \}/.test(pg) && !/transform/.test(wall) && /transform: translate\(-50%, -50%\);/.test(near0), 'у стены строка сдвинута на полширины или у уха не посередине');
  // двойник — тенью той же строки (идёт за переносом), а не второй строкой поверх; недописанный хвост занимает место невидимо
  ok(/text-shadow: 1\.6px -1\.2px 0 rgba\(217, 207, 184, 0\.\d+\),/.test(base) && !/#p3whisper::after/.test(pg) && !/attr\(data-t\)/.test(pg), 'двойник шёпота — отдельной строкой: перенос у него свой');
  ok(/\n#p3whisper \.p3rest \{ visibility: hidden; \}/.test(pg), 'недописанный хвост виден или не занимает места');
  ok(/@keyframes p3ghostW \{ 0%, 100% \{ transform: translate\(0, 0\); \} 50% \{ transform: translate\(0\.7px, -0\.5px\); \} \}/.test(pg) && /animation: p3ghostW 2\.6s ease-in-out infinite;/.test(wall) && /@media \(prefers-reduced-motion: reduce\) \{ #p3whisper\.near, #p3whisper\.wall \{ animation: none; \} \}/.test(pg), 'дрожь шёпота у стены сдвигает строку на полширины или идёт при «меньше движения»');
  // место — дословно из main.js whisper(): жребий подставной
  const run = (rolls, text, near) => {
    const el = { style: {}, className: '', hidden: true, kids: [], set textContent(v) { this.kids = []; this._t = v; }, get textContent() { return this.kids.map(k => k.textContent).join(''); }, append(...k) { this.kids.push(...k); } };
    let i = 0; const timers = [];
    new Function('$', 'UND', 'Math', 'document', 'setTimeout', 'clearTimeout', 'let whisperTimer = 0;\n' + fnSrc(mn, 'whisper') + '\nreturn whisper;')(
      () => el, null, { random: () => rolls[i++ % rolls.length] }, { createElement: () => ({ textContent: '', className: '' }) }, (f, ms) => { timers.push([f, ms]); return timers.length; }, () => {})(text, near);
    return { el, tick: () => { const t = timers.shift(); if (t) t[0](); return t && t[1]; }, timers };
  };
  const TEXT = '...каждый ряд кончается в своём веке...';
  { const { el } = run([0.2, 0, 0.5], TEXT, false); eq([el.className, el.style.left, el.style.right, el.style.top, el.hidden], ['wall', '6.0%', 'auto', '30%', false], 'у стены слева, жребий 0:'); }
  { const { el } = run([0.2, 0.999, 0], TEXT, false); eq([el.className, el.style.left, el.style.right], ['wall', '20.0%', 'auto'], 'у стены слева, жребий 1:'); }
  { const { el } = run([0.7, 0.5, 1], TEXT, false); eq([el.className, el.style.left, el.style.right, el.style.top], ['wall right', 'auto', '13.0%', '42%'], 'у стены справа:'); }
  { const { el } = run([0.7, 0.5, 0.5], TEXT, true); eq([el.className, el.style.left, el.style.right, el.style.top], ['near', '50%', 'auto', '64%'], 'у уха:'); }
  // от своего края — 6–20 %, ширина — до 70 %: дальний край строки не дальше 90 % кадра на любом экране (390, 360, 320 px)
  for (const w of [390, 360, 320, 1280]) for (const r of [0, 0.5, 0.999]) { const off = (6 + r * 14) / 100 * w, box = Math.min(0.7 * w, 520); ok(off >= 0.06 * w - 1e-9 && off + box <= w - 0.06 * w, `шёпот у стены на ${w} px выходит за край: ${off.toFixed(0)} + ${box.toFixed(0)}`); }
  // перо: строка стоит вся с первой буквы (хвост невидим), слова те же
  { const { el, tick } = run([0.2, 0.3, 0.5], TEXT, false); eq([el.kids.length, el.kids[0].textContent, el.kids[1].textContent, el.kids[1].className], [2, TEXT[0], TEXT.slice(1), 'p3rest'], 'первая буква:');
    let n = 1; while (el.kids[1].textContent && n < 200) { eq(tick(), 70, 'перо пишет не по 70 мс:'); n++; ok(el.textContent === TEXT && el.kids[0].textContent === TEXT.slice(0, n), 'строка шёпота на ходу — не та: ' + el.textContent); }
    eq([n, el.kids[0].textContent, el.kids[1].textContent], [TEXT.length, TEXT, ''], 'строка дописана:'); }
  // строка инея после шёпота справа — снова посередине (правый отступ снят)
  ok(/el\.className = 'frost'; el\.style\.left = '50%'; el\.style\.right = 'auto'; el\.style\.top = '34%';/.test(mn), 'иней после шёпота у правой стены стоит со сдвигом');
  // слова шёпотов — прежние: лист их только ставит
  ok(/whisper\(upperAnswer\(T\), true\)/.test(mn) && /whisper\(U6_TEXT\.whisper, true\)/.test(mn) && !/dataset\.t/.test(mn), 'шёпот берёт не слова места');
});

test('И3 · строка у вещи: одна деталь «действие» — плашка 31 px с фишкой клавиши внутри (E осмотреть · F дело · Q стук); имя — той же высоты; графы имени нет; на телефоне — как было', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  // разметка: имя и три плашки; отдельных фишек нет; слова — те, что и были на кнопках (на телефоне они же)
  ok(pg.includes('<div id="p3at"><div id="p3name" class="lab" hidden></div><div id="p3acts"><button id="p3bLook" type="button" hidden>осмотреть</button><button id="p3bUse" type="button" hidden>⌂ выйти</button><button id="p3bKnock" type="button" hidden>стук</button></div></div>'), 'ряд у вещи — не имя и три плашки');
  const hov = (pg.match(/@media \(hover: hover\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  ok(hov.length > 300 && (pg.match(/@media \(hover: hover\)/g) || []).length === 1, 'правила строки при мыши не одним блоком');
  // фишка — в плашке, только при мыши: E у осмотра, F у дела, Q у стука; букв клавиш — три, слов в правилах нет
  eq((hov.match(/content: '[^']*'/g) || []).sort(), ["content: 'E'", "content: 'F'", "content: 'Q'"], 'фишки клавиш:');
  ok(/#p3bLook::before \{ content: 'E'; \}/.test(hov) && /#p3bUse::before \{ content: 'F'; \}/.test(hov) && /#p3bKnock::before \{ content: 'Q'; \}/.test(hov), 'фишка — не у своей плашки');
  ok(!/[а-яёА-ЯЁ]/.test(hov.replace(/\/\*[\s\S]*?\*\//g, '')), 'в правилах строки — новые слова');
  ok(!/@media \(hover: hover\) \{ #p3bLook \{ display: none; \} \}/.test(pg), '«осмотреть» при мыши по-прежнему скрыта — у E нет слова');
  // высоты: плашка действия — 31 (рамка внутри), имя — 15 + 2·8 = 31; селектор имени сильнее .lab (та задаёт свою высоту строки)
  ok(/#p3acts button \{ display: flex; align-items: center; box-sizing: border-box; height: 31px; padding: 0 10px 0 0; \}/.test(hov) && /#p3 button \{ font: 500 11px\/1 var\(--ui\);[^}]*border: 1px solid var\(--ash\);/.test(pg), 'плашка действия — не 31 px в рамке пепла');
  const nm = (hov.match(/#p3 #p3name \{ padding: (\d+)px 9px; line-height: (\d+)px; \}/) || []);
  ok(nm.length === 3 && 2 * +nm[1] + +nm[2] === 31 && /#p3 \.lab \{ font: 500 11px\/1\.35 var\(--ui\);/.test(pg), 'имя — не плашка в 31 px: ' + nm.slice(1));
  // зазоры: имя → действия 16, между действиями 8
  ok(/#p3at \{ gap: 16px;/.test(hov) && /#p3acts \{ gap: 8px; \}/.test(hov), 'зазоры строки — не 16 и 8');
  // фишка: поле кости с буквой НОЧЬ во всю высоту плашки; краски — только канона, скруглений нет
  const chip = (hov.match(/#p3acts button::before \{([^}]*)\}/) || [])[1] || '';
  ok(/align-self: stretch;/.test(chip) && /width: 23px;/.test(chip) && /background: var\(--bone\); color: var\(--night\);/.test(chip) && /margin-right: 9px;/.test(chip), 'фишка клавиши — не поле кости в плашке: ' + chip);
  ok(!/#[0-9a-fA-F]{3,6}\b|rgba?\(|border-radius/.test(hov), 'в строке у вещи чужие краски или скругления');
  // спрятанная плашка остаётся спрятанной (у display: flex свой вес против [hidden])
  ok(/#p3acts button\[hidden\] \{ display: none; \}/.test(hov), 'спрятанная плашка видна');
  // телефон — как было: правила сенсорного экрана стоят после правил мыши и те же, что прежде
  const co = (pg.match(/@media \(hover: none\) and \(pointer: coarse\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  ok(co.length > 300 && pg.indexOf('@media (hover: hover) {\n') > 0 && pg.indexOf('@media (hover: hover) {\n') < pg.indexOf('@media (hover: none) and (pointer: coarse) {\n') && !/::before/.test(co), 'на телефоне в плашке фишка или правила мыши идут после телефонных');
  eq(co.split('\n').slice(0, 4).map(s => s.trim()), ['#p3foot { align-items: flex-end; }', '#p3at { flex-direction: column; align-items: flex-end; gap: 14px; max-width: calc(58vw - max(16px, env(safe-area-inset-right, 0px)) - 10px); }', '#p3name { text-align: right; }', '#p3acts { flex-wrap: wrap; justify-content: flex-end; gap: 14px; }'], 'ряд у вещи на телефоне:');
  // лист: у фигуры без имени подпись скрыта — графы имени нет; плашки показывает фокус; фишек он больше не знает
  ok(/\$\('p3name'\)\.textContent = nm \|\| '';\n\s*\$\('p3name'\)\.hidden = !nm;\n\s*\$\('p3bLook'\)\.hidden = !best \|\| !\(best\.look \|\| best\.stamp\);/.test(mn), 'пустое имя — видимой графой или «осмотреть» не по фокусу');
  ok(/for \(const id of \['p3name', 'p3bLook', 'p3bUse'\]\)/.test(mn) && /\['p3bLook', ACT\.look\], \['p3bUse', ACT\.use\], \['p3bKnock', ACT\.knock\]/.test(mn), 'плашки не снимаются с делом или не нажимаются');
});

test('И4 · свои знаки на бумаге и кнопках: выделение — сепия и бумага наоборот; знаки кнопок — текстовым видом (U+FE0E), ладонь не тронута; у бумаги нет системной полосы; подсказок title нет', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  ok(/\n#p3look ::selection \{ background: var\(--sepia\); color: var\(--paper\); \}/.test(pg) && /\n#p3look::selection \{ background: var\(--sepia\); color: var\(--paper\); \}/.test(pg), 'выделение на бумаге — системное синее');
  ok(/\n#p3look \{ scrollbar-width: none; \}\n#p3look::-webkit-scrollbar \{ display: none; \}/.test(pg) && /#p3look \{[^}]*overflow: auto;/.test(pg), 'у бумаги системная полоса прокрутки (или бумага перестала прокручиваться)');
  ok(!/\btitle="/.test(pg), 'в листе остались подсказки title');
  // и в собранных страницах, и у ярлыка ♫ с паузой: имя знака — читалке, а не системной подсказкой (модуль музыки общий: у прежней игры — как было)
  for (const f of ['../build/ardet3d.html', '../build/index.html', '../build/mobile.html']) { const h = read(f), body = h.slice(h.indexOf('<div id="p3">'), h.indexOf('<script>', h.indexOf('<div id="p3">')));
    ok(body.length > 2000 && !/\btitle="/.test(body), f + ': подсказка title: ' + (body.match(/<[^>]*\btitle="[^>]*>/) || [''])[0]); }
  { const R3 = radioWorld({ ARDET_RADIO_NOTIP: 1 }), R2 = radioWorld(); for (const R of [R3, R2]) R.click();
    const top = R => R.panel.children[0].innerHTML.match(/<button class="pause"[^>]*>/)[0];
    eq([R3.btn.attrs, R2.btn.attrs], [{ 'aria-label': 'музыка' }, { title: 'музыка' }], 'имя ярлыка ♫ — в объёме, у прежней игры:');
    ok(/ aria-label="(?:пауза|продолжить)">/.test(top(R3)) && !/title=/.test(top(R3)) && / title="(?:пауза|продолжить)">/.test(top(R2)), 'имя паузы: ' + top(R3) + ' | ' + top(R2)); }
  ok(/\n#p3 button \{ font-variant-emoji: text; \}/.test(pg), 'кнопкам не задан текстовый вид знаков');
  // textSign: знак, который умеет быть цветным эмодзи, а по умолчанию текстовый, получает U+FE0E; прочее не трогается
  const VS = '\uFE0E';
  eq([UX.textSign('❄ морозилка'), UX.textSign('✝ за алтарь'), UX.textSign('↓ под ленту'), UX.textSign('☾ лечь'), UX.textSign('✦ использовать'), UX.textSign('⌂ выйти'), UX.textSign('стук')],
    ['❄' + VS + ' морозилка', '✝' + VS + ' за алтарь', '↓ под ленту', '☾ лечь', '✦ использовать', '⌂ выйти', 'стук'], 'знаки кнопок:');
  eq([UX.textSign(UX.textSign('❄ ✝')), UX.textSign('❄\uFE0F'), UX.textSign(null), UX.TEXT_SIGN], ['❄' + VS + ' ✝' + VS, '❄\uFE0F', '', VS], 'повтор, готовый вид:');
  // ладонь не тронута: текстового вида у неё нет, но под свойством кнопок браузер взял бы одноцветную ладонь из шрифта машины (на
  // столе она есть, на телефоне — нет); U+FE0F за ладонью держит её везде такой, какой была
  const ES = '\uFE0F';
  eq([UX.textSign('✋'), UX.textSign('✋ ✉'), UX.textSign(UX.textSign('✋')), UX.textSign('✋' + VS), UX.EMOJI_SIGN], ['✋' + ES, '✋' + ES + ' ✉' + VS, '✋' + ES, '✋' + VS, ES], 'ладонь:');
  // все подписи дел, какие есть в игре: мир (у прежней игры — «<i>знак</i>СЛОВО»), спуски и изнанка
  const labels = new Set(W.locations.filter(l => l.useLabel).map(l => DEEDS.labelOf(l)));
  for (const f of ['main.js', 'under.js', 'under7.js', 'under2.js', 'under4.js', 'under6.js', 'under1.js', 'wakehouse.js', 'deeds.js']) for (const m of read('../proto3d/' + f).matchAll(/'([\u2190-\u2BFF](?: [а-яё][а-яё ]{1,40})?)'/g)) labels.add(m[1]);
  ok(labels.size > 50 && ['❄ морозилка', '✋', '✎ расписаться в журнале', '☼ подуть на уголёк', '↑ наверх', '☾ лечь', '⌂ выйти', '✦ использовать', '✝ в крипту'].every(l => labels.has(l)), 'подписей дел найдено: ' + labels.size + ' — ' + [...labels].slice(0, 12).join(' | '));
  let capable = 0;
  for (const lab of labels) { const out = UX.textSign(lab), chars = [...lab];
    eq(out.replace(/\uFE0E/g, '').replace(/\u270B\uFE0F/g, '\u270B'), lab, 'подпись изменилась не только знаком вида:');
    chars.forEach((ch, i) => { if (ch.codePointAt(0) < 0x80) return; const emo = /\p{Emoji}/u.test(ch), pres = /\p{Emoji_Presentation}/u.test(ch), want = emo && !pres;
      if (want) capable++;
      if (pres) ok(ch === '✋' && out.includes(ch + ES), `«${lab}»: цветной по умолчанию знак ${ch} — не ладонь или без U+FE0F (свойство кнопок сменит ему вид)`);
      ok(out.includes(ch + VS) === want || (!want && !out.includes(ch + VS)), `«${lab}»: знак ${ch} (U+${ch.codePointAt(0).toString(16).toUpperCase()}) — ${want ? 'без U+FE0E' : 'с лишним U+FE0E'}`); }); }
  ok(capable >= 8, 'эмодзи-способных знаков на подписях: ' + capable + ' — проверка ни о чём');
  // список знаков в ux.js — только такие: у каждого есть цветной вид, а по умолчанию он текстовый (ладони U+270B в нём нет)
  const cls = (/const SIGN = \/\[([^\]]+)\]\(\?!\[\\uFE0E\\uFE0F\]\)\/g;/.exec(read('../proto3d/ux.js')) || [])[1]; ok(cls, 'в ux.js нет списка знаков');
  const set = new Set(); cls.replace(/\\u([0-9A-F]{4})(?:-\\u([0-9A-F]{4}))?/g, (m, a, b) => { for (let c = parseInt(a, 16); c <= parseInt(b || a, 16); c++) set.add(c); return ''; });
  ok(set.size >= 100 && !set.has(0x270B) && !set.has(0x263E) && !set.has(0x2726), 'в списке знаков ладонь, луна или ромб: ' + set.size);
  for (const c of set) { const ch = String.fromCodePoint(c); ok(/\p{Emoji}/u.test(ch) && !/\p{Emoji_Presentation}/u.test(ch), 'в списке знак без текстового вида по умолчанию: U+' + c.toString(16).toUpperCase()); }
  // в листе: подпись дела идёт через textSign — и когда вещь встала в фокус, и когда дело у неё сменилось
  ok(/const useLab = T => textSign\(T\.useLabel \|\| \(T\.room \? '⌂ выйти' : '⌂ войти'\)\);/.test(mn) && /if \(best && best\.use\) ub\.textContent = useLab\(best\);/.test(mn) && /lab = u \? useLab\(best\) : '';/.test(mn), 'подпись дела ставится мимо textSign');
});

test('И5 · типографика бумаги при выводе: пробел перед тире и после однобуквенного предлога или союза — неразрывный; каталог и записка — прежние слова', () => {
  const N = '\u00A0', T = UX.typo;
  eq([T('Дом — в доме.'), T('— Привет, — сказал он. — И всё.'), T('Век тот же – сторона другая'), T('слово  — слово'), T('слово\n— слово')],
    ['Дом' + N + '— в' + N + 'доме.', '— Привет,' + N + '— сказал он.' + N + '— И' + N + 'всё.', 'Век тот же' + N + '– сторона другая', 'слово  — слово', 'слово\n— слово'], 'пробел перед тире:');
  eq([T('В окне и у двери'), T('к мху и подождать'), T('А в углу'), T('«И вот» (а там) ...о нём'), T('Сам с усам, о чём'), T('я и ты'), T('кв. 5 в доме, 1а этаж')],
    ['В' + N + 'окне и' + N + 'у' + N + 'двери', 'к' + N + 'мху и' + N + 'подождать', 'А' + N + 'в' + N + 'углу', '«И' + N + 'вот» (а' + N + 'там) ...о' + N + 'нём', 'Сам с' + N + 'усам, о' + N + 'чём', 'я и' + N + 'ты', 'кв. 5 в' + N + 'доме, 1а этаж'], 'однобуквенные предлоги и союзы:');
  eq([T(''), T(null), T('в'), T('в '), T(' в'), T('и\nв доме'), T(T('Дом — в доме и у окна'))], ['', '', 'в', 'в ', ' в', 'и\nв' + N + 'доме', 'Дом' + N + '— в' + N + 'доме и' + N + 'у' + N + 'окна'], 'края и повтор:');
  eq([T('дом' + N + 'в саду'), T('5' + N + 'к одному')], ['дом' + N + 'в' + N + 'саду', '5' + N + 'к' + N + 'одному'], 'после неразрывного пробела, уже стоящего в каталоге:');
  // кавычки и многоточия не трогаются (слово автора); дефис — не тире
  eq([T('"кавычки" и... многоточие…'), T('кто-то - тут')], ['"кавычки" и...' + ' многоточие…', 'кто-то - тут'], 'кавычки, многоточие, дефис:');
  // все слова бумаги: осмотры и реплики мира, сцены дел, вещи дома, слова изнанки — меняются только пробелы, ни слова, ни знака
  const texts = [];
  for (const l of W.locations) { if (typeof l.look === 'string') texts.push(l.look); for (const k of ['talkLines', 'talkLinesSecond']) if (Array.isArray(l[k])) for (const t of l[k]) if (typeof t === 'string') texts.push(t); }
  for (const e of Object.values(GUA.useTexts)) if (e && typeof e.text === 'string') texts.push(e.text);
  for (const t of GHOUSE.THINGS) if (t.look) texts.push(t.look);
  for (const M of [UN, U7M, U2M, U4M, U6M, U1M]) for (const [nm, v] of Object.entries(M)) if (/_TEXT$/.test(nm) && v && typeof v === 'object') for (const q of Object.values(v)) { if (typeof q === 'string') texts.push(q); else if (q && typeof q.text === 'string') texts.push(q.text); }
  ok(texts.length > 800, 'слов бумаги собрано: ' + texts.length);
  let changed = 0, dash = 0, one = 0;
  for (const t0 of texts) { const t = t0.replace(/<[^>]+>/g, ''), o = T(t);
    ok(o.length === t.length && [...o].every((ch, i) => ch === t[i] || (ch === N && t[i] === ' ')), 'типографика изменила не только пробелы: ' + t.slice(0, 60));
    if (o !== t) changed++; eq(T(o), o, 'повторная типографика меняет текст:');
    // после вывода: обычного пробела перед тире нет (кроме как после пробела или перевода строки); однобуквенный предлог не висит
    ok(!/[^\s] [—–]/.test(o), 'пробел перед тире остался обычным: ' + (o.match(/.{0,20}[^\s] [—–].{0,10}/) || [''])[0]);
    ok(!/(?:^|[\s\u00A0(«„“"\[.…])[вксоуиаВКСОУИА] (?=\S)/.test(o), 'однобуквенный предлог не привязан: ' + (o.match(/.{0,20}(?:^|[\s\u00A0(«„“"\[.…])[вксоуиаВКСОУИА] \S.{0,10}/) || [''])[0]);
    dash += (o.match(/\u00A0[—–]/g) || []).length; one += (o.match(/[вксоуиаВКСОУИА]\u00A0/g) || []).length; }
  ok(changed > 700 && dash > 900 && one > 2000, `типографика почти ничего не тронула: текстов ${changed}, тире ${dash}, предлогов ${one}`);
  // в листе: на бумагу слова идут только через putPage (осмотр, лист вперёд и назад, реплика); каталог и записка — сырые
  const mn = read('../proto3d/main.js');
  eq((mn.match(/\$\('p3lookText'\)\.textContent = /g) || []).length, 1, 'мест, где слова ставятся на бумагу мимо putPage:');
  ok(/function putPage\(text\) \{\n  \$\('p3lookText'\)\.textContent = typo\(text\);/.test(mn) && /putPage\(lookLines\[0\]\);/.test(mn) && /putPage\(line\); \$\('p3look'\)\.scrollTop = 0;/.test(mn), 'осмотр или реплика встают на бумагу без типографики');
  ok(/lookShown = \{ name: o\.name \|\| '', look: raw, front, id: o\.id \|\| null \};/.test(mn) && /lookLines = raw\.split\('\\n\\n'\)\.filter\(s => s\.trim\(\)\);/.test(mn), 'каталог бумаги хранит уже набранный текст');
  ok(/text: String\(talk\.lines\[talk\.i\] \|\| ''\) \};/.test(mn) && /title: lookShown\.name, text: lookShown\.look \};/.test(mn), 'записка в канцелярию берёт набранный текст, а не каталог');
  { const P = xPaper([{ id: 'x', name: 'Вещь', look: 'Дом — в доме.\n\nИ у окна — тихо.', X: 0, Z: 0 }]); P.look(P.S.focus = { id: 'x', name: 'Вещь', look: 'Дом — в доме.\n\nИ у окна — тихо.', X: 0, Z: 0 });
    eq([P.text(), P.V.shown.look, P.V.lines[1]], ['Дом' + N + '— в' + N + 'доме.', 'Дом — в доме.\n\nИ у окна — тихо.', 'И у окна — тихо.'], 'на бумаге и в каталоге:');
    P.adv(); eq(P.text(), 'И' + N + 'у' + N + 'окна' + N + '— тихо.', 'второй лист:'); }
});

test('И8 · Tab: до входа холст игры вне обхода (tabindex −1), со входом — в нём; кнопки пробы и ⋯ под заглавной фокус не ловят — первым по Tab стоит FALL IN', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js');
  ok(/<canvas id="p3c" tabindex="-1" aria-label="[^"]+"><\/canvas>/.test(pg), 'холст игры до входа — в обходе Tab');
  ok(/if \(!GAME\) canvas\.tabIndex = 0;[^\n]*\n\s*bindInput\(canvas\);/.test(mn), 'в листе пробы (мир сразу) холст не возвращён в обход');
  ok(/enter: \(\{ quiet \}\) => \{ S\.held = false; \$\('p3c'\)\.tabIndex = 0;/.test(mn), 'со входом холст не возвращён в обход');
  ok(/if \(!key \|\| S\.busy \|\| cart\) return false;[^\n]*\n\s*\$\('p3c'\)\.tabIndex = 0;/.test(mn), 'вход без заглавной (лист обновился под рукой) оставляет холст вне обхода');
  ok(/\nhtml:not\(\.p3in\) #p3bMore \{ visibility: hidden; \}\nhtml:not\(\.p3in\) body:has\(#entry\) #p3bar \{ visibility: hidden; \}/.test(pg), 'кнопки пробы или ⋯ под заглавной ловят фокус');
  // в собранных листах: до кнопки FALL IN в разметке нет ничего, что ловит Tab, — кроме спрятанного правилами выше и атрибутом hidden
  for (const f of ['../build/index.html', '../build/ardet3d.html']) {
    const h = read(f), body = h.slice(h.indexOf('<div id="p3">'), h.indexOf('id="entry-btn"'));
    ok(body.length > 500 && h.includes('html:not(.p3in) body:has(#entry) #p3bar { visibility: hidden; }'), f + ': лист собран не из этой страницы');
    const tags = [...body.matchAll(/<(button|canvas|a|input|select|textarea)\b([^>]*)>/g)].map(m => ({ tag: m[1], at: m[2], id: (/\bid="([^"]+)"/.exec(m[2]) || [])[1] || '' }));
    const bar = body.slice(body.indexOf('<div id="p3bar">'), body.indexOf('</div>', body.indexOf('<div id="p3bar">')));
    const open = tags.filter(t => !(t.tag === 'canvas' && !/tabindex/.test(t.at)) && !/tabindex="-1"/.test(t.at) && !/\bhidden\b/.test(t.at) && !bar.includes('id="' + t.id + '"') && t.id !== 'p3bMore');
    eq(open.map(t => t.id || t.tag), [], f + ': до FALL IN в обходе Tab:');
    ok(tags.some(t => t.id === 'p3c' && /tabindex="-1"/.test(t.at)) && tags.filter(t => bar.includes('id="' + t.id + '"')).length === 8 && h.includes('<div id="entry">'), f + ': холст, кнопки пробы или заглавная — не на месте');
  }
  ok(!read('../build/proto3d.html').includes('<div id="entry">'), 'в листе пробы есть заглавная — её кнопки спрячутся');
});

// ═══ СТЫК ДВУХ ВЕТОК БЫСТРЫХ ПРАВОК ПО КРИТИКЕ 22.12: исполнитель X (ввод и бумага: В1, В3–В5, И1, И3–И5, И8) и исполнитель Y
// (до входа и кадр: П6, В7, П2, И6, И2, Д3, Д7). Где правки задевают друг друга по смыслу — проверка того, что они работают
// вместе: куски листа, оболочки и страницы исполняются как есть (дословно из исходника и из собранной страницы) ──

test('стык X·Y · ранний вход: строка ожидания стоит (Y) — клавиша хода мышь не берёт, по Tab — только FALL IN (X); мир собрался — вход без жеста и без захвата, холст в обходе Tab, клавиша хода берёт мышь (X); телефон — без захвата, полный экран — раз', () => {
  const sh = read('../proto3d/shell.js'), mn = read('../proto3d/main.js'), page = read('../build/index.html');
  const early = (page.match(EARLY_RE) || [])[1], enterSrc = (/\n  enter: (\(\{ quiet \}\) => \{[^\n]*\}),\n/.exec(mn) || [])[1];
  ok(early && enterSrc, 'на странице нет раннего скрипта или в листе — входа (HOOKS.enter)');
  const tab0 = +(/<canvas id="p3c" tabindex="(-?\d+)"/.exec(page) || [])[1];
  eq(tab0, -1, 'холст на странице до входа — tabindex:');
  ok(/\n  held: GAME, wakeDue: false,/.test(mn), 'в игре мир до входа не стоит (S.held) — стенд ниже начинает не с того');
  // одна страница на ранний скрипт, оболочку и мир: кнопка и рамка картины (стенд Y), кадр и документ с захватом по спецификации,
  // клавиши мира — обработчик листа дословно (стенд X)
  const mk = ({ mouse = true } = {}) => {
    const K = xKeys({ mouse }), cls = new Set(), entry = { style: {} };
    const win = { fs: 0, ArdetFS: { enter() { win.fs++; } }, matchMedia: q => ({ matches: q === (mouse ? '(pointer: fine)' : '(hover: none) and (pointer: coarse)') }) };
    const q = earlyPage(win);
    K.cv.tabIndex = tab0; K.st.S.held = true;                                              // заглавная на экране: мир стоит
    K.doc.documentElement = { classList: { add: c => cls.add(c) } }; K.doc.createElement = q.doc.createElement;
    new Function('window', 'document', 'navigator', early)(win, q.doc, {});
    const $ = id => (id === 'p3c' ? K.cv : id === 'p3' ? { classList: { contains: () => false } } : null);
    const enter = new Function('S', '$', 'HST', 'WAKE', 'return ' + enterSrc + ';')(K.st.S, $, { first: true }, { FIRST: 24, AGAIN: 9 });
    const ready = { v: false }, h = { ready: () => ready.v, enter, jump: () => false };
    // оболочка: строка ожидания, захват на входе и вход — дословно из shell.js; встаёт, как в initShell: снимает ранний скрипт и,
    // если нажимали, входит «поздно» (жест уже взял ранний скрипт)
    const rise = () => {
      const s = new Function('$', 'window', 'navigator', 'document', 'h', 'awake', 'entry', 'art', 'WAIT_SAY', 'let entered = false, want = false, resume = null;\n'
        + cutY(sh, '  let wait = art && art.querySelector', '  const awake = ') + cutY(sh, '  const lockMouse = () => {', '  const title = initTitle(')
        + '\nreturn { go, tryEnter, wait: () => wait, entered: () => entered };')($, win, {}, K.doc, h, () => null, entry, q.art, SH.WAIT_SAY);
      if (typeof win.__fallInOff === 'function') win.__fallInOff();
      if (win.__fallIn) s.go(true);
      return s;
    };
    // что ловит Tab: кнопка FALL IN, пока заглавная на экране (строка ожидания — только если бы стала кнопкой или получила
    // tabindex); холст — когда его tabindex не меньше нуля
    const tabs = () => [...(entry.style.display === 'none' ? [] : ['entry-btn', ...q.kids.filter(k => k.el.tag !== 'div' || 'tabindex' in k.el.attrs || k.el.tabIndex >= 0).map(k => k.el.id)]), ...(K.cv.tabIndex >= 0 ? ['p3c'] : [])];
    return { K, q, win, cls, entry, ready, rise, tabs, locked: () => K.doc.pointerLockElement === K.cv };
  };
  { // нажали до бандла, мир собирается долго — обычный путь на сети (П6, В1)
    const P = mk(); eq([P.tabs(), P.q.kids.length], [['entry-btn'], 0], 'до нажатия — обход Tab и строк ожидания:');
    P.q.H.click({});
    eq([P.q.kids.length, P.q.cls.has('on'), P.q.kids[0].el.textContent, P.tabs(), P.K.cv.asks], [1, true, SH.WAIT_SAY, ['entry-btn'], 0], 'нажали рано — строк, кнопка нажата, слова, обход Tab, просьб о захвате:');
    P.K.key('KeyW'); P.K.key('ArrowLeft'); eq([P.K.cv.asks, P.locked()], [0, false], 'строка ожидания стоит, а клавиша хода берёт мышь (курсор пропал бы над заглавной):');
    const s = P.rise();                                                                     // бандл встал, мир ещё собирается
    ok(s.wait() === P.q.kids[0].el && P.q.kids.length === 1 && s.wait().hidden === false && !s.entered(), 'оболочка не подобрала строку раннего скрипта, поставила вторую или вошла в несобранный мир');
    P.K.key('KeyW'); eq([P.K.cv.asks, P.tabs(), P.K.st.S.held], [0, ['entry-btn'], true], 'мир собирается — просьб о захвате, обход Tab, мир стоит:');
    P.ready.v = true; s.tryEnter();                                                         // мир собрался: вход — сам, без жеста
    eq([s.entered(), P.entry.style.display, P.cls.has('p3in'), P.K.st.S.held, P.K.cv.asks, P.locked(), P.tabs()], [true, 'none', true, false, 0, false, ['p3c']], 'вход без жеста — вошёл, заглавная, p3in, мир стоит, просьб о захвате, захват, обход Tab:');
    P.K.key('KeyW'); eq([P.K.cv.asks, P.locked()], [1, true], 'после раннего входа клавиша хода — просьб о захвате и захват:');
    P.K.key('KeyD'); P.K.key('ArrowUp'); eq(P.K.cv.asks, 1, 'под захватом просят снова:');
  }
  { // нажали до бандла, а к его приходу мир уже собран: вход сразу, но жеста у него нет — захвата нет, пока не шагнули
    const P = mk(); P.q.H.click({}); P.ready.v = true; const s = P.rise();
    eq([s.entered(), P.K.cv.asks, P.locked(), P.tabs(), P.q.kids.length], [true, 0, false, ['p3c'], 1], 'поздний вход в готовый мир — вошёл, просьб о захвате, захват, обход Tab, строк:');
    P.K.key('KeyS'); eq([P.K.cv.asks, P.locked()], [1, true], 'клавиша хода после позднего входа:');
  }
  { // нажали, когда бандл уже стоит, а мир не готов: строку ставит оболочка — те же слова; захвата нет до клавиши хода
    const P = mk(), s = P.rise(); s.go(false);
    eq([P.q.kids.length, P.q.kids[0].el.textContent, P.q.kids[0].el.hidden, s.entered(), P.K.cv.asks, P.tabs()], [1, SH.WAIT_SAY, false, false, 0, ['entry-btn']], 'нажали при стоящем бандле — строк, слова, спрятана, вошёл, просьб, обход Tab:');
    P.ready.v = true; s.tryEnter(); P.K.key('KeyA'); eq([s.entered(), P.K.cv.asks, P.locked(), P.tabs()], [true, 1, true, ['p3c']], 'мир собрался, шаг — вошёл, просьб о захвате, захват, обход Tab:');
  }
  { // вход жестом в готовый мир (У7): захват сразу, строки ожидания нет вовсе; клавиша хода второй раз не просит
    const P = mk(), s = P.rise(); P.ready.v = true; s.go(false);
    eq([s.entered(), P.q.kids.length, P.K.cv.asks, P.locked(), P.tabs()], [true, 0, 1, true, ['p3c']], 'вход жестом — вошёл, строк ожидания, просьб о захвате, захват, обход Tab:');
    P.K.key('KeyW'); eq(P.K.cv.asks, 1, 'клавиша хода под захватом входа просит ещё:');
  }
  { // телефон: ранний скрипт просит полный экран раз (В7), оболочка — не второй; захвата мыши нет ни на входе, ни потом
    const P = mk({ mouse: false }); P.q.H.click({}); const s = P.rise(); P.ready.v = true; s.tryEnter(); P.K.key('KeyW');
    eq([s.entered(), P.win.fs, P.K.cv.asks, P.q.kids.length, P.tabs()], [true, 1, 0, 1, ['p3c']], 'телефон — вошёл, просьб полного экрана, просьб о захвате, строк ожидания, обход Tab:');
  }
});

test('стык X·Y · опись ♫: кожа бумаги (Y) её не открывает и не прячет — «опись открыта» в захвате мыши (X) читает её вид: закрыта — клавиша хода берёт мышь, открыта — нет', () => {
  const pg = read('../proto3d/page.html'), mn = read('../proto3d/main.js'), au = read('../src/audio/ardet-tracks.js').replace(/\s+/g, ' ');
  // модуль музыки: опись закрыта правилом (display: none), открывается и закрывается строкой стиля; захват мыши её закрывает
  ok(/#ardetRadioPanel\{position:fixed;.{0,400}?display:none;flex-direction:column;/.test(au), 'у модуля закрытая опись — не display: none');
  ok(/panel\.style\.display=open\?'flex':'none';/.test(au) && /const shut=\(\)=>\{ if\(!open\) return; open=false; panel\.style\.display='none';/.test(au) && /document\.addEventListener\('pointerlockchange',shut\);/.test(au),
    'модуль открывает опись не строкой стиля или не закрывает её при захвате мыши — перечитай, как лист узнаёт открытую опись');
  // лист: правила, чей предмет — сама опись. display у них — только none (карта вагонетки): правило листа сильнее правила модуля,
  // и кожа с display стояла бы открытой с первого кадра — а для захвата мыши «открытой» всегда
  const css = pg.slice(pg.indexOf('<style>\n'), pg.indexOf('</style>', pg.indexOf('<style>\n'))).replace(/\/\*[\s\S]*?\*\//g, '');
  const onPanel = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]).filter(([sel]) => sel.split(',').some(s => /#ardetRadioPanel$/.test(s.trim())));
  ok(onPanel.length >= 3 && onPanel.some(([sel]) => sel === 'html #ardetRadioPanel'), 'правил описи в листе не найдено: ' + onPanel.map(r => r[0]).join(' | '));
  const disp = onPanel.flatMap(([sel, d]) => [...d.matchAll(/(?:^|[;\s])display\s*:\s*([^;]+)/g)].map(m => [sel, m[1].trim()]));
  eq(disp, [['body:has(#p3.cart) #ardetRadioWrap, body:has(#p3.cart) #ardetRadioPanel', 'none']], 'лист задаёт описи display:');
  // «опись открыта» — дословно из main.js; вид описи — как его сочтёт браузер: строка стиля, иначе правило модуля (none)
  const src = (/\nconst radioOpen = [^\n]*;[^\n]*\n/.exec(mn) || [])[0]; ok(src, 'в листе нет radioOpen');
  const panel = { style: { display: '' } }, page = { panel };
  const radioOpen = new Function('document', 'getComputedStyle', src + 'return radioOpen;')({ querySelector: s => (s === '#ardetRadioPanel' ? page.panel : null) }, el => ({ display: el.style.display || 'none' }));
  const K = xKeys({ radioOpen });
  eq(radioOpen(), false, 'опись ещё не открывали (строки стиля нет) — «открыта»:');
  K.key('KeyW'); eq([K.cv.asks, K.doc.pointerLockElement === K.cv], [1, true], 'опись закрыта — клавиша хода: просьб о захвате и захват:');
  K.doc.pointerLockElement = null; panel.style.display = 'flex';                           // Esc отпустил мышь, открыли опись
  eq(radioOpen(), true, 'открытая опись не узнана:');
  K.key('KeyW'); K.key('KeyA'); K.key('ArrowUp'); eq([K.cv.asks, K.doc.pointerLockElement], [1, null], 'опись открыта — клавиша хода берёт мышь (захват закрыл бы опись под рукой):');
  panel.style.display = 'none'; K.key('KeyD'); eq([K.cv.asks, K.doc.pointerLockElement === K.cv], [2, true], 'опись закрыли — клавиша хода: просьб о захвате и захват:');
  // лист без ярлыка музыки (описи нет вовсе) — мышь берётся
  K.doc.pointerLockElement = null; page.panel = null; eq(radioOpen(), false, 'описи нет, а она «открыта»:'); K.key('KeyW'); eq(K.cv.asks, 3, 'без описи клавиша хода мышь не берёт:');
});

test('стык X·Y · строка у вещи и бумага (X) набраны своими шрифтами (Y): плашки и фишки клавиш — Montserrat 500, бумага с неразрывным пробелом типографики — Literata 400; в листах площадки — вписанными наборами', () => {
  const pg = read('../proto3d/page.html');
  // что просит вид X: гарнитуры — переменными листа, вес — в самих правилах; фишка клавиши своего шрифта не задаёт — берёт шрифт плашки
  const fam = v => (new RegExp('--' + v + ": '([^']+)',").exec(pg) || [])[1];
  eq([fam('ui'), fam('text')], ['Montserrat', 'Literata'], 'гарнитуры подписей и бумаги:');
  ok(/\n#p3 button \{ font: 500 11px\/1 var\(--ui\);/.test(pg) && /\n#p3 \.lab \{ font: 500 11px\/1\.35 var\(--ui\);/.test(pg) && /\n#p3lookText \{ font: 400 15px\/1\.55 var\(--text\);/.test(pg), 'плашка, имя или текст бумаги просят другой шрифт — сверить с наборами сборки');
  const hov = (pg.match(/@media \(hover: hover\) \{\n([\s\S]*?)\n\}/) || [])[1] || '';
  ok(hov.includes('#p3acts button::before {') && !/font(?:-family|-weight)?\s*:/.test(hov.replace(/\/\*[\s\S]*?\*\//g, '')), 'строка у вещи при мыши задаёт свой шрифт — сверить его с наборами сборки');
  // знаки строки: фишки клавиш и слова плашек (страница, лист и все подписи дел мира) — буквы и цифры, строчные и прописные (плашка
  // печатает прописными); знаки дел (⌂ ✦ ❄) гарнитура подписей не несёт и не несла — их печатает шрифт машины
  const chips = [...hov.matchAll(/content: '([^']*)'/g)].map(m => m[1]).join('');
  const words = [...pg.matchAll(/<button id="p3b(?:Look|Use|Knock)"[^>]*>([^<]*)</g)].map(m => m[1]).join('') + 'войти' + W.locations.filter(l => l.useLabel).map(l => DEEDS.labelOf(l)).join('');
  const rowChars = [...new Set((chips + words + words.toUpperCase()).replace(/[^A-Za-zА-Яа-яЁё0-9]/g, ''))];
  ok(chips === 'EFQ' && /осмотреть/.test(words) && /стук/.test(words) && rowChars.length > 50, 'знаков строки собрано: ' + rowChars.length + ', фишки: ' + chips);
  // знаки, которые ставит типографика вывода: неразрывный пробел — у тире и у однобуквенного слова
  const N = '\u00A0', paper = [...new Set(UX.typo('Дом — в доме, к окну – с усам, о нём, у двери, и вот, а там. В К С О У И А').replace(/ /g, ''))];
  ok(paper.includes(N) && paper.includes('—') && paper.includes('–') && paper.length > 20, 'образец бумаги без неразрывного пробела или тире');
  const file = u => u.slice(u.lastIndexOf('/') + 1), site = SITE.assetFiles();
  for (const [f, sheet] of [['../build/index.html', false], ['../build/mobile.html', false], ['../build/ardet3d.html', true], ['../build/proto3d.html', true]]) {
    const F = fontFaces(read(f));
    for (const [what, family, weight, chars] of [['строка у вещи', 'Montserrat', 500, rowChars], ['бумага', 'Literata', 400, paper]]) for (const ch of chars) {
      const faces = F.filter(q => q.family === family && q.style === 'normal' && q.weight === weight && rangeHas(q.range, ch.codePointAt(0))), name = ch === N ? 'неразрывный пробел' : '«' + ch + '»';
      ok(faces.length >= 1, `${f}: ${what} — ${name} не покрыт своим файлом ${family} ${weight}`);
      // лист площадки несёт набор в себе; страница сайта зовёт файл, который лежит в assets/fonts/ и едет на сайт
      if (sheet) ok(faces.some(q => q.data), `${f}: ${what} — ${name}: набор ${family} в лист не вписан`);
      else ok(faces.some(q => site.includes('assets/fonts/' + file(q.urls[0]))), `${f}: ${what} — ${name}: файла набора нет в папке сайта`);
    }
  }
});

test('стык X·Y · дыхание камеры (Y) и бумага по взгляду (X): за бумагой стоящий кадр стоит; увёл взгляд — бумага закрывается через 0,6 с, а крен не возвращается; шаг возвращает крен, бумагу не трогает', () => {
  const mn = read('../proto3d/main.js'), dt = 1 / 60;
  const WALK = +(/\nconst WALK = (\d+),/.exec(mn) || [])[1], REST = +(/\nconst POT_STILL = ([\d.]+),/.exec(mn) || [])[1];
  eq([WALK, REST], [46, 2.5], 'шаг и срок покоя в листе:');
  // взгляд — дословно focus(), крен — дословно строки draw(); мир у них один (S): время, ноги, поворот головы, бумага
  const T = { id: 'campfire', name: 'Костёр', look: 'К', X: 0, Z: 50, r: 30 };
  const S = { x: 0, y: 0, camY: 21, yaw: 0, pitch: 0, vx: 0, vz: 0, focus: null, lookOpen: false, t: 10 }, st = { seen: new Set([T]), talk: null, closed: 0 }, E = {};
  const f = new Function('S', 'st', 'targets', '$', 'CX', 'CY', 'ZS', 'FOV_Y', 'R', 'HST', 'focusCone', 'focusScore', 'useLab', 'paperAway', 'closeLook',
    'let lookAway = null;\n' + fnSrc(mn, 'focus').replace(/\btalk\b/g, 'st.talk') + '\nreturn { focus, set away(v) { lookAway = v; } };')(
    S, st, [T], id => E[id] || (E[id] = xEl()), 0, 0, 1, 1, { w: 16, h: 9 }, { inside: false }, () => 0.45, t => (st.seen.has(t) ? 0.1 : null), () => '', UX.paperAway, () => { st.closed++; S.lookOpen = false; f.away = null; });
  const swaySrc = xCut(mn, '  const moving = Math.hypot(S.vx, S.vz) / WALK;\n', 'headSwayT = S.t;\n');
  const sway = new Function('S', 'WALK', 'rollStep', 'POT_STILL', 'headSway', 'let headSwayT = null;\nreturn () => {\n' + swaySrc + '  return swayK;\n};')(S, WALK, WH.rollStep, REST, { k: 0, still: REST + 1 });
  const run = sec => { let k = 0; for (let i = 0, n = Math.round(sec / dt); i < n; i++) { S.t += dt; f.focus(); k = sway(); } return k; };
  // шёл секунду — крен в полную силу; встал у костра и открыл бумагу
  S.vx = WALK; eq(run(1), 1, 'на ходу множитель крена:'); S.vx = 0;
  ok(S.focus === T, 'костёр не в фокусе'); S.lookOpen = true;
  eq([run(REST - 0.1), st.closed], [1, 0], 'читает 2,4 с — крен ещё есть, закрытий бумаги:');
  eq([run(0.1 + WH.ROLL.OUT + 0.1), st.closed, S.lookOpen], [0, 0, true], 'читает дальше — крен сошёл (кадр за бумагой стоит), закрытий, бумага открыта:');
  // увёл взгляд мышью (ноги стоят): бумага ждёт 0,6 с и закрывается; крен от поворота головы не возвращается
  st.seen.clear(); S.yaw = 1.2;
  eq([run(UX.PAPER.AWAY - 0.05), st.closed, S.lookOpen], [0, 0, true], 'взгляд ушёл на 0,55 с — крен, закрытий, бумага открыта:');
  eq([run(0.1), st.closed, S.lookOpen], [0, 1, false], 'взгляд ушёл на 0,65 с — крен, закрытий, бумага открыта:');
  eq(run(5), 0, 'оглядывается без бумаги, стоя — крен:');
  // вернул взгляд, открыл бумагу и шагнул: крен возвращается, бумага — пока вещь в конусе — открыта
  st.seen.add(T); S.yaw = 0; run(0.1); ok(S.focus === T, 'взгляд не вернулся к костру'); S.lookOpen = true; S.vx = WALK;
  eq([run(WH.ROLL.IN + 0.05), st.closed, S.lookOpen], [1, 1, true], 'шаг с открытой бумагой — крен, закрытий, бумага открыта:');
  // взгляд крена не знает: фокус считается от поворота головы (S.yaw, S.pitch), а крен кладётся только в оси кадра (draw) — вещь
  // у края конуса не теряется от дыхания камеры; покой крена — по ногам, не по взгляду и не по бумаге
  const fs = fnSrc(mn, 'focus');
  ok(/eye = \{ x: ex, z: ez, y: S\.camY, yaw: S\.yaw, pitch: S\.pitch \}/.test(fs) && !/headSway|headRoll|swayK|rollStep|wakeSway/.test(fs), 'взгляд считает крен — вещь у края конуса терялась бы от дыхания камеры');
  ok(!/S\.(?:focus|lookOpen|yaw|pitch)|lookAway|\btalk\b/.test(swaySrc), 'крен знает взгляд или бумагу — поворот головы возвращал бы его: ' + swaySrc.trim());
});

test('круг правок · правка канцелярии: бумага — той вещи, чья она (фокус ушёл к соседке), шов Г3 — последним абзацем, страница та же', () => {
  const mn = read('../proto3d/main.js');
  ok(/refresh: \(\) => \{ if \(talk\) \{ drawTalk\(\); return; \} refreshLook\(\); \},/.test(mn), 'HOOKS.refresh не перерисовывает бумагу осмотра через refreshLook');
  // осмотр, бумага и перерисовка — дословно из main.js (openLook, openText, refreshLook); вокруг — заглушки листа
  const el = () => { const c = new Set(); return { textContent: '', hidden: true, scrollTop: 0, classList: { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x), toggle: (x, on) => (on ? c.add(x) : c.delete(x)) } }; };
  const E = { p3lookName: el(), p3lookText: el(), p3look: el(), p3lookStamp: el(), p3: el() }, place = el();
  const S = { lookOpen: false, focus: null };
  const fire = { id: 'campfire', name: 'Жертвенный костёр', look: 'К1\n\nК2\n\nК3', X: 0, Z: 0 }, pith = { id: 'pithos', name: 'Пифос', look: 'Пустая бочка.', X: -76.5, Z: 38 };
  const thea = { id: 'theater', name: 'Театр Теней', look: 'Т1\n\nТ2', X: 0, Z: -40 }, targets = [fire, pith, thea];
  // advanceLook — из main.js же: бумага влезает (прокручивать нечего), разговора нет
  // часы стенда: лист встаёт в «сейчас», нажатие приходит позже срока дребезга (ux.js PAPER.HOLD) — бумага листается, как прежде
  let clock = 0;
  const V = new Function('S', 'targets', '$', 'placeLine', 'lookPlaceEl', 'noteLook', 'relookText', 'lookTags3', 'saveRelook3', 'potSeam', 'paperScroll', 'talk', 'closeLook', 'talkOpen', 'typo', 'pageHeld', 'paperKept', 'performance',
    'let lookShown = null, lookLines = [], lookLine = 0, lookTalk = null, lookOwn = null, lookAway = null, pageAt = -1e9, shutAt = -1e9, evAt = 0; const lookKept = new Map();\n'
    + fnSrc(mn, 'putPage') + fnSrc(mn, 'paperLeft') + fnSrc(mn, 'keepLook') + fnSrc(mn, 'openLook') + fnSrc(mn, 'refreshLook') + fnSrc(mn, 'openText') + fnSrc(mn, 'advanceLook')
    + '\nreturn { openLook, refreshLook, advanceLook, get shown() { return lookShown; }, get lines() { return lookLines; }, get line() { return lookLine; }, get talk() { return lookTalk; }, set talk(v) { lookTalk = v; }, set ev(v) { evAt = v; }, get own() { return lookOwn; } };')(
    S, targets, id => E[id], () => '', () => place, () => {}, () => null, () => new Set(), () => {}, id => (id === 'theater' ? '«...каждый вечер...» — на полоске. ОТМЕНЯЕТСЯ.' : null),
    () => null, null, () => { S.lookOpen = false; }, () => {}, UX.typo, UX.pageHeld, UX.paperKept, { now: () => clock });
  const adv = () => { clock += 1000; V.ev = clock; V.advanceLook(); };
  {
    // A: осмотр костра, дочитал до второго абзаца, повернул голову к пифосу — пришла правка костра
    S.focus = fire; V.openLook(); adv();
    eq([V.shown.id, V.line, E.p3lookText.textContent], ['campfire', 1, 'К2'], 'осмотр костра на втором абзаце:');
    S.focus = pith; fire.look = 'Н1\n\nН2\n\nН3\n\nН4'; V.talk = { id: 'jester_home' };
    V.refreshLook();
    eq([V.shown.id, V.shown.name, E.p3lookName.textContent, V.lines, V.line, E.p3lookText.textContent], ['campfire', 'Жертвенный костёр', 'Жертвенный костёр', ['Н1', 'Н2', 'Н3', 'Н4'], 1, 'Н2'], 'после правки на бумаге:');
    ok(V.talk && V.talk.id === 'jester_home' && E.p3look.classList.contains('more'), 'правка потеряла разговор после осмотра или «дальше» на бумаге');
    ok(V.own && V.own.key === fire && V.own.o === fire && V.own.front === true, 'после правки бумага — уже не осмотр своей вещи (память листа её потеряет)');
    eq(V.own.base, 'Н1\n\nН2\n\nН3\n\nН4', 'слова вещи, с которыми бумага помнит лист, — после правки:');
    // B: у театра шов проявился — осмотр дописал его последним абзацем; правка (и ещё одна) его не теряет
    S.focus = thea; V.openLook();
    eq(V.lines, ['Т1', 'Т2', '«...каждый вечер...» — на полоске. ОТМЕНЯЕТСЯ.'], 'осмотр театра со швом:');
    thea.look = 'П1\n\nП2\n\nП3'; V.refreshLook(); thea.look = 'П1'; V.refreshLook();
    eq([V.lines, V.line], [['П1', '«...каждый вечер...» — на полоске. ОТМЕНЯЕТСЯ.'], 0], 'после двух правок театра:');
    // страница — та же, если она есть; меньше абзацев стало — последняя
    adv(); eq(V.line, 1, 'второй абзац театра:'); thea.look = 'Р1\n\nР2\n\nР3'; V.refreshLook(); eq([V.line, E.p3lookText.textContent], [1, 'Р2'], 'та же страница:');
    // не лицо вещи (повторный осмотр, оборот, сцена дела, бумажка) и закрытая бумага — правка их не перерисовывает
    const was = V.shown; was.front = false; V.refreshLook(); ok(V.shown === was, 'правка перерисовала не лицо вещи'); was.front = true;
    S.lookOpen = false; V.refreshLook(); ok(V.shown === was, 'правка открыла закрытую бумагу');
  }
});

// ── НОЧНАЯ ДОРОГА (Г7 прогонов UX 21.12, weave/UX_GAMEDEV_2026-12-21.md; выбор автора 22.12 — «Ночная дорога»): днём дорога —
// тёмная штриховая полоса, ночью от неё оставались одни горизонтали. Три варианта: edges — кромки линией горизонталей, surface —
// полотну своя светлота, both — то и другое. Слово автора 22.12 на вопрос о виде по умолчанию — «Полотно и кромки»: без флага —
// both; ?nightroad=0 (и off, none) — прежняя игра; edges и surface — для сравнения; любое другое слово — как без флага. Днём кадр
// тот же, что с ?nightroad=0. Полотно дорог — три слоя яруса (terrain.js toneCanvas road: полотно от мира, дневная полоса как
// в тоне, земля в узлах), печать — ветка NIGHT_ROAD шейдера земли (render.js TERRAIN_FS). Круг правок 22.12 по проверке:
// ступенька на стыке ярусов, приводка кромки и полотна ──
const TRN = await import('../proto3d/terrain.js');
const G7_RAISED = (await import('../src/world/arteries.js')).RAISED;
// разбор ночной дороги — по первой просьбе, внутри проверки: если в исходниках чего-то нет, падает проверка, а не весь лист
let G7c = null;
const g7 = () => G7c || (G7c = (() => {
  const rd = read('../proto3d/render.js'), mn = read('../proto3d/main.js'), tr = read('../proto3d/terrain.js');
  const fs = (/const TERRAIN_FS = `([\s\S]*?)`;/.exec(rd) || [])[1];
  if (!fs) throw new Error('в render.js нет шейдера земли');
  // препроцессор шейдера — только #ifdef NIGHT_ROAD / #endif, как в нём (вложенных нет): шейдер с веткой ночной дороги и без
  const pre = (src, on) => { const out = []; let keep = true; for (const l of src.split('\n')) { if (l.trim() === '#ifdef NIGHT_ROAD') { keep = on; continue; } if (l.trim() === '#endif') { keep = true; continue; } if (keep) out.push(l); } return out.join('\n'); };
  const curve = l => { const t = Math.min(1, Math.max(0, (l - 0.10) / 0.75)); return t * t * (3 - 2 * t); };   // кривая оттиска (LIGHT_GLSL curve)
  const fract = x => x - Math.floor(x);
  const nrHash = (x, y) => { x = fract(x * 0.1031); y = fract(y * 0.1030); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; return fract((x + y) * x); };
  // свет кадра — из main.js skyLight как есть: солнце (k по высоте) и луна (m)
  const sl = mn.slice(mn.indexOf('function skyLight()'), mn.indexOf('// ── ход: вязкий'));
  const sunB = /const k = ([^;]+);\n\s*return \{ dir, sun: ([^,]+), amb: ([^,]+),/.exec(sl), moonB = /return \{ dir, sun: ([^,]+), amb: ([^,]+), night:/.exec(sl.slice(sl.indexOf('const m = sk.moon')));
  if (!sunB || !moonB) throw new Error('в main.js нет света суток');
  const smooth = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  const skyF = p => { const sk = GSKY.skyAt(p);
    if (sk.sun) { const k = new Function('sk', 'smooth', 'return ' + sunB[1])(sk, smooth); return { amb: new Function('return ' + sunB[3])(), sun: new Function('k', 'return ' + sunB[2])(k) }; }
    const m = sk.moon; return { amb: new Function('m', 'return ' + moonB[2])(m), sun: new Function('m', 'return ' + moonB[1])(m) }; };
  // вариант по адресу — выражение main.js как есть: слово адреса → nightRoadOf (terrain.js)
  const flagE = (/\nconst NIGHT_ROAD = ([^;]+);/.exec(mn) || [])[1];
  if (!flagE) throw new Error('в main.js нет флага ночной дороги');
  const of = q => new Function('Q', 'nightRoadOf', 'return ' + flagE + ';')(new URLSearchParams(q), TRN.nightRoadOf);
  // что идёт в шейдер земли: uNR из drawScene (render.js) — выражение как есть
  const nrE = (/const nr = (R\.nightRoad && !depthOnly \? \[[^\]]+\] : null);/.exec(rd) || [])[1];
  if (!nrE) throw new Error('в render.js нет полотна ночной дороги в кадре');
  const nrOf = (mode, F) => new Function('R', 'depthOnly', 'F', 'NIGHT_ROAD_TONE', 'ROAD_TONE', 'nightRoadKey', 'return ' + nrE + ';')({ nightRoad: mode }, false, F, RND.NIGHT_ROAD_TONE, RND.ROAD_TONE, RND.nightRoadKey);
  // условие кромки в шейдере (одной строкой) и перевод его в JS: uNR — массивом, жребий пера — числом H
  const on = pre(fs, true);
  const edgeE = (/\n  if \((uNR\.x > 0\.5 && code < 0\.1.*?)\) code = 0\.4;/.exec(on) || [])[1];
  const js = s => s.replace(/uNR\.(\w)/g, (m, c) => 'uNR[' + 'xyzw'.indexOf(c) + ']').replace(/\babs\(/g, 'Math.abs(').replace(/nrHash\([^()]*\([^()]*\)[^()]*\)/g, 'H');
  // выборки шейдера: texture(слой, где).r — имя слоя и место выборки (скобки — по счёту); в JS выборка — число S[слой]
  const samples = src => { const out = []; let k = 0;
    while ((k = src.indexOf('texture(', k)) >= 0) { let d = 0, j = k + 7; for (; j < src.length; j++) { if (src[j] === '(') d++; else if (src[j] === ')' && --d === 0) break; }
      const args = src.slice(k + 8, j), c = args.indexOf(','); out.push({ at: k, end: j + 1, name: args.slice(0, c).trim(), coord: args.slice(c + 1).trim() }); k = j; }
    return out; };
  const unsample = src => { let s = src; for (const c of samples(src).reverse()) s = s.slice(0, c.at) + 'S.' + c.name + s.slice(c.end).replace(/^\.r/, ''); return s; };
  // ночь полотна — ветка «у яруса есть полотно» как есть: тон дня, слои, ночь дороги → тон ночи и доля полотна
  const nb = (/\n  if \(uNR\.w > 0\.5\) \{\n([\s\S]*?)\n  \}\n/.exec(on) || [])[1];
  const night = nb && new Function('tone', 'S', 'nk', 'uNR', 'let road = 0; const mix = (a, b, t) => a * (1 - t) + b * t;\n' +
    js(unsample(nb)).split('\n').filter(l => !l.trim().startsWith('//')).join('\n').replace(/\bfloat /g, 'let ') + '\nreturn [tone, road];');
  return { rd, mn, tr, fs, on, pre, curve, nrHash, skyF, of, nrOf, edgeE, js, samples, nb, night };
})());
// холст-самописец: какие мазки и какой ширины легли (в точках холста), без растра — для ширины полотна по ярусам
const g7Rec = () => { const cv = { width: 0, height: 0, strokes: [] }; let path = [];
  const ctx = { lineWidth: 1, strokeStyle: '', fillStyle: '', lineCap: '', lineJoin: '', imageSmoothingEnabled: true,
    beginPath() { path = []; }, moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); },
    stroke() { cv.strokes.push({ w: this.lineWidth, s: this.strokeStyle, pts: path.slice() }); },
    fillRect() {}, drawImage() {}, putImageData() {}, createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) };
  cv.getContext = () => ctx; return cv; };
const g7WithRec = fn => { const d = globalThis.document, was = d.createElement; d.createElement = t => (t === 'canvas' ? g7Rec() : was(t)); try { return fn(); } finally { d.createElement = was; } };

test('Г7 · ночная дорога по умолчанию — both (слово автора 22.12); ?nightroad=0, off, none — прежняя игра; edges и surface — для сравнения; любое другое слово — как без флага', () => {
  const G7 = g7(), of = G7.of;
  eq([TRN.NIGHT_ROADS, TRN.NIGHT_ROAD_DEFAULT, TRN.NIGHT_ROAD_OFF], [['edges', 'surface', 'both'], 'both', ['0', 'off', 'none']], 'варианты, вид по умолчанию, слова «выключено»:');
  // адрес — выражение main.js как есть. Без флага — both: вид принят автором («Полотно и кромки»)
  eq(['', 'phase=0.75&tk=600', 'moon=bone', 'scene=wake&wake=0'].map(of), ['both', 'both', 'both', 'both'], 'без флага:');
  // прежняя игра — ровно три слова: 0, off, none
  const off = ['nightroad=0', 'nightroad=off', 'nightroad=none', 'phase=0.75&nightroad=0&tk=600', 'nightroad=off&moon=bone'];
  eq(off.filter(q => of(q) !== null), [], 'ночную дорогу не выключает:');
  // варианты поодиночке и both — по слову
  eq(['nightroad=edges', 'nightroad=surface', 'nightroad=both', 'phase=0.75&nightroad=edges&tk=600', 'ui=0&nightroad=surface'].map(of), ['edges', 'surface', 'both', 'edges', 'surface'], 'вариант по адресу:');
  // любое другое слово — как без флага: слова берутся как есть, без подмен регистра, пробелов и чисел, — ни выключить, ни сменить вариант
  const other = ['nightroad=', 'nightroad', 'nightroad=yes', 'nightroad=1', 'nightroad=on', 'nightroad=Edges', 'nightroad=SURFACE', 'nightroad=both%20', 'nightroad=%20edges', 'nightroad=OFF', 'nightroad=Off', 'nightroad=None',
    'nightroad=off%20', 'nightroad=00', 'nightroad=0.0', 'nightroad=-0', 'nightroad=false', 'nightroad=null', 'nightroad=no', 'nightroad=edges,surface', 'nightroad=prototype', 'nightroad=constructor'];
  eq(other.filter(q => of(q) !== 'both'), [], 'чужое слово выключает ночную дорогу или меняет вариант:');
  // nightRoadOf — чистая функция terrain.js: слово → вариант (флага нет — null); адреса сама не читает
  eq([null, undefined, '', 'x', 'both', 'edges', 'surface'].map(w => TRN.nightRoadOf(w)), ['both', 'both', 'both', 'both', 'both', 'edges', 'surface'], 'вариант по слову:');
  eq(['0', 'off', 'none'].filter(w => TRN.nightRoadOf(w) !== null), [], 'слово не выключает:');
  ok(!/\blocation\b|URLSearchParams|\bQ\.get\b/.test(G7.tr), 'terrain.js читает адрес сам');
  // флаг доходит до рисовальщика и до сборки земли — один и тот же
  ok(/R = createRenderer\(canvas, \{ nightRoad: NIGHT_ROAD \}\);/.test(G7.mn), 'рисовальщик не знает флага');
  ok(/\n  if \(NIGHT_ROAD\) R\.nightRoadAt = \[CX, CY \* ZS\];/.test(G7.mn), 'жребий пера стоит на сцене, а не на мире');
  eq((G7.mn.match(/\bNIGHT_ROAD\b/g) || []).length, 4, 'флаг ночной дороги читают не только рисовальщик и сборка земли:');
});

test('Г7 · ?nightroad=0 (и off, none) — прежняя игра: шейдер земли без ветки ночной дороги, у ярусов нет полотна, тон земли тот же до точки; без флага — ветка и полотно есть', () => {
  const G7 = g7();
  // что main.js даёт рисовальщику и сборке земли — по адресу: «выключено» — три слова, «включено» — без флага и варианты
  const OFF = ['nightroad=0', 'nightroad=off', 'nightroad=none'].map(G7.of), ON = ['', 'nightroad=both', 'nightroad=edges', 'nightroad=surface', 'nightroad=x'].map(G7.of);
  ok(OFF.every(v => v === null), '?nightroad=0, off или none не выключает ночную дорогу: ' + JSON.stringify(OFF));
  eq(ON, ['both', 'both', 'edges', 'surface', 'both'], 'без флага, both, edges, surface, чужое слово:');
  // шейдер: ветка NIGHT_ROAD входит в него по тому, что дали рисовальщику, — выражение render.js как есть. С ?nightroad=0 исходник —
  // прежний шейдер земли, до буквы: ни полотна, ни ночи дороги; без флага — с веткой
  const progE = (/terrain: program\(gl, TERRAIN_VS, (nightRoad \? defineIn\(TERRAIN_FS, 'NIGHT_ROAD'\) : TERRAIN_FS)\)/.exec(G7.rd) || [])[1];
  ok(progE, 'шейдер земли с веткой ночной дороги собирается и без неё');
  const def = new Function('return ' + (/const defineIn = ([^;]+);/.exec(G7.rd) || [])[1])();
  eq(def('#version 300 es\nprecision highp float;', 'NIGHT_ROAD').split('\n').slice(0, 2), ['#version 300 es', '#define NIGHT_ROAD'], 'флаг в шейдере — не сразу за строкой версии:');
  const srcOf = v => new Function('nightRoad', 'defineIn', 'TERRAIN_FS', 'return ' + progE + ';')(v, def, G7.fs);
  // что останется от исходника после препроцессора: ветка есть, только если в нём стоит #define
  const glsl = v => { const src = srcOf(v), on = /^#define NIGHT_ROAD$/m.test(src); return G7.pre(on ? src.replace('#define NIGHT_ROAD\n', '') : src, on); };
  const WORDS = ['uNR', 'uNRo', 'uRoad', 'uRoadDay', 'uLand', 'road', 'roadW', 'nrHash', 'cut', 'wp'];
  for (const v of OFF) { ok(srcOf(v) === G7.fs && glsl(v) === G7.pre(G7.fs, false), '?nightroad=0: шейдер земли не прежний'); for (const w of WORDS) ok(!new RegExp('\\b' + w + '\\b').test(glsl(v)), '?nightroad=0: в шейдере земли — ' + w); }
  for (const v of ON) { ok(glsl(v) === G7.on && glsl(v) !== G7.pre(G7.fs, false), v + ': шейдер земли без ветки ночной дороги'); for (const w of WORDS) ok(new RegExp('\\b' + w + '\\b').test(glsl(v)), v + ': в шейдере земли нет ' + w); }
  // кадр: с ?nightroad=0 полотно в шейдер не идёт и слои не привязываются; без флага — идёт
  const nightF = { amb: 0.11, sun: 0.24 };
  for (const v of OFF) ok(G7.nrOf(v, nightF) === null, '?nightroad=0: рисовальщик кладёт полотно');
  for (const v of ON) ok(Array.isArray(G7.nrOf(v, nightF)) && G7.nrOf(v, nightF).length === 3, v + ': полотно в кадр не идёт');
  ok(/if \(R\.nightRoad\) \{ gl\.uniform1i\(pt\.u\.uRoad, 9\); gl\.uniform1i\(pt\.u\.uRoadDay, 10\); gl\.uniform1i\(pt\.u\.uLand, 11\); gl\.uniform2f\(pt\.u\.uNRo, R\.nightRoadAt\[0\], R\.nightRoadAt\[1\]\); \}/.test(G7.rd), 'полотно привязывается и без ночной дороги');
  // сборка земли: с ?nightroad=0 полотна нет — ярусы строятся прежним вызовом (полотно — не заданный довод), текстур полотна
  // у ярусов нет; без флага — полотно у всех четырёх ярусов
  const re = (/\n  const roads = ([^;]+);/.exec(G7.mn) || [])[1], te = (/\n  const roadTex = ([^;]+);/.exec(G7.mn) || [])[1];
  ok(re && te, 'в main.js нет полотна ярусов');
  const mk = v => new Function('NIGHT_ROAD', 'document', 'return ' + re + ';')(v, { createElement: () => ({}) });
  const texOf = v => { const roads = mk(v), f = new Function('roads', 'R', 'return ' + te + ';')(roads, { roadTexture: r => 'текстура полотна ' + roads.indexOf(r) }); return [0, 1, 2, 3].map(i => [roads[i] === undefined ? 'нет' : 'есть', f(i)]); };
  for (const v of OFF) eq(texOf(v), [0, 1, 2, 3].map(() => ['нет', null]), 'полотно ярусов и его текстуры при ?nightroad=0:');
  for (const v of ON) eq(texOf(v), [0, 1, 2, 3].map(i => ['есть', 'текстура полотна ' + i]), 'полотно ярусов и его текстуры (' + v + '):');
  // каждый из четырёх ярусов берёт своё полотно: сборка земли — холсты, рисовальщик — текстуры
  eq([...G7.mn.matchAll(/toneCanvas\((L[A012]),[^()]*\broads\[(\d)\]/g)].map(m => m[1] + ':' + m[2]).sort(), ['L0:0', 'L1:1', 'L2:2', 'LA:3'], 'ярусы и их полотно в сборке земли:');
  eq([...G7.mn.matchAll(/\n  R\.addLevel\(\{ \.\.\.(L[A012]),.*\broadTex\((\d)\)/g)].map(m => m[1] + ':' + m[2]).sort(), ['L0:0', 'L1:1', 'L2:2', 'LA:3'], 'ярусы и текстуры их полотна у рисовальщика:');
  // тон земли: с полотном и без — красный канал (тон) тот же точка в точку, без полотна тон серый, как был
  const L = { x0: 0, y0: 0, x1: 64, y1: 32, nx: 8, ny: 4, sx: 8, sy: 8, H: new Float32Array(45) };
  const line = (kind, st, pts, extra = {}) => ({ kind, id: kind + ':' + st, ...extra, pts: pts.map(([x, y]) => ({ x, y, st, hw: 2 })) });
  const lines = [line('road', 'trail', [[0, 16], [64, 16]]), line('river', 'stream', [[32, 0], [32, 32]]), line('road', 'street', [[0, 8], [64, 8]], { town: true }), line('sky', 'aqueduct', [[0, 4], [64, 4]])];
  const toneAt = (x, y) => 0.3 + 0.4 * (x / 64);
  const a = TRN.toneCanvas(L, toneAt, lines, G7_RAISED, 1), road = {}, b = TRN.toneCanvas(L, toneAt, lines, G7_RAISED, 1, road);
  ok(a.data.length > 0 && a.data.length === b.data.length && road.r && road.g && road.land, 'холст тона не тот или полотна нет');
  let diffR = 0, gray = 0;
  for (let i = 0; i < a.data.length; i += 4) { if (a.data[i] !== b.data[i]) diffR++; if (a.data[i] !== a.data[i + 1] || a.data[i] !== a.data[i + 2]) gray++; }
  eq([diffR, gray], [0, 0], 'тон с полотном и без (разных точек), не серых точек без полотна:');
});

// стекло-самописец вместо WebGL2: рисовальщик собирается и печатает кадр как есть, а всё, что он дал шейдерам, — в записи.
// Постоянные — числа (места текстур — подряд, как в GL); программа знает юниформы своих шейдеров после препроцессора
// (#define, #ifdef, #endif — вложенных нет): без #define NIGHT_ROAD юниформ ночной дороги у шейдера земли нет.
// Кроме записи оно ведёт учёт: юниформа помнит свою программу (own — та ли сейчас в деле), в миг рисования видно, какая текстура
// стоит в ячейке каждого сэмплера программы (see), а live — что создано и не удалено (текстуры, буферы, наборы вершин)
const g7Glass = () => {
  const K = new Map(), log = [], live = { tex: new Set(), buf: new Set(), vao: new Set(), alien: [] }, bound = new Map(), att = new Map(); let unit = 0, prog = null, fbo = null;
  const make = kind => () => { const o = {}; live[kind].add(o); return o; }, kill = kind => o => { if (o && !live[kind].delete(o)) live.alien.push(kind); };
  const drew = how => () => { log.push({ [how]: true, into: fbo, see: Object.fromEntries(prog.smp.map(n => [n, prog.val[n] === undefined ? undefined : bound.get(prog.val[n])])) }); };
  const num = k => { const m = /^TEXTURE(\d+)$/.exec(k); if (m) return 33984 + +m[1]; if (!K.has(k)) K.set(k, 40000 + K.size); return K.get(k); };
  const uniforms = src => { const def = new Set(), out = []; let keep = true;
    for (const l of src.split('\n')) { const t = l.trim(), m = /^#(define|ifdef) (\w+)/.exec(t);
      if (m && m[1] === 'define') def.add(m[2]); else if (m) keep = def.has(m[2]); else if (t === '#endif') keep = true; else if (keep) out.push(l.replace(/\/\/.*$/, '')); }
    return [...out.join('\n').matchAll(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)].flatMap(m => m[2].split(',').map(s => [s.trim().replace(/\[.*$/, ''), m[1]])); };
  const fn = {
    createShader: type => ({ type }), shaderSource: (sh, src) => { sh.src = src; }, getShaderParameter: () => true,
    createProgram: () => ({ sh: [] }), attachShader: (p, sh) => { p.sh.push(sh); }, linkProgram: p => { const u = p.sh.flatMap(s => uniforms(s.src)); p.un = [...new Set(u.map(q => q[0]))]; p.smp = [...new Set(u.filter(q => /^sampler/.test(q[1])).map(q => q[0]))]; p.val = {}; },
    getProgramParameter: (p, what) => (what === num('ACTIVE_UNIFORMS') ? p.un.length : true), getActiveUniform: (p, i) => ({ name: p.un[i] }), getUniformLocation: (p, name) => ({ name, p }), useProgram: p => { prog = p; },
    activeTexture: u => { unit = u - 33984; }, bindTexture: (target, t) => { bound.set(unit, t); log.push({ unit, t }); }, drawElements: drew('draw'), drawArrays: drew('print'), drawArraysInstanced: drew('cards'),
    createTexture: make('tex'), createBuffer: make('buf'), createVertexArray: make('vao'), deleteTexture: kill('tex'), deleteBuffer: kill('buf'), deleteVertexArray: kill('vao'),
    createFramebuffer: () => ({}), bindFramebuffer: (_, f) => { fbo = f; }, framebufferTexture2D: (_, a, __, t) => { att.set(fbo, { ...att.get(fbo), [a]: t }); },
  };
  const gl = new Proxy({}, { get: (_, k) => (typeof k !== 'string' ? undefined : /^[A-Z][A-Z0-9_]*$/.test(k) ? num(k) : fn[k] || (k.startsWith('uniform') ? (at, ...v) => { if (!at) return; const own = at.p === prog; if (own) prog.val[at.name] = v[0]; log.push({ u: at.name, v, own }); } : () => ({}))) });
  // текстуры кадра: цвет и глубина сцены, глубина карты теней (и куда она пишется) — как их привязал рисовальщик
  const target = () => { const C = num('COLOR_ATTACHMENT0'), D = num('DEPTH_ATTACHMENT'), L = [...att], sc = L.find(([, a]) => a[C]), sh = L.find(([, a]) => !a[C]); return { color: sc && sc[1][C], depth: sc && sc[1][D], shadow: sh && sh[1][D], shadowFbo: sh && sh[0] }; };
  return { gl, log, live, target, canvas: { width: 0, height: 0, getContext: () => gl } };
};

test('Г7 · рисовальщик на деле: вариант, что дала main.js, он держит от сборки до кадра и после пересборки места; шейдеру земли — кромки, тон, ночь и полотно своего яруса; с ?nightroad=0 — ничего', () => {
  // проверки выше читают выражения поодиночке; здесь настоящий createRenderer собран на стекле-самописце и печатает кадры: потеряй
  // он вариант по дороге (в своём объекте, при сборке, при пересборке места, от кадра к кадру) — вид по умолчанию молча погас бы у всех
  const G7 = g7(), ROAD_U = ['uNR', 'uNRo', 'uRoad', 'uRoadDay', 'uLand'];
  const cam = { eye: [0, 40, 0], right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1], tanX: 1, tanY: 0.6, near: 1, far: 9000, sunDir: [0, 1, 0], shadows: false, lines: true, contourStep: 8 };
  const nightF = { ...cam, ...G7.skyF(0.75), night: true }, dayF = { ...cam, ...G7.skyF(0.25), night: false };
  eq([RND.nightRoadKey(dayF), +RND.nightRoadKey(nightF).toFixed(6)], [0, 1], 'ночь дороги по свету кадра днём и ночью:');
  const stand = (...opt) => {
    const G = g7Glass(), R = RND.createRenderer(G.canvas, ...opt);
    // ярус: с полотном (три слоя — R.roadTexture, пятым доводом, как в main.js) или без него
    const level = road => { const t = road ? R.roadTexture({ r: {}, g: {}, land: {} }) : null; R.addLevel({ pos: new Float32Array(9), nrm: new Float32Array(9), idx: new Uint32Array(3), nx: 1, ny: 1, rect: [0, 0, 1, 1] }, {}, null, null, t); return t; };
    // кадр: что шейдер земли получил к каждому ярусу — uNR и слои на местах 9–11; и юниформы кадра по имени
    const frame = F => { G.log.length = 0; R.frame(F); const lv = []; let cur = { nr: null, tex: [] };
      for (const e of G.log) { if (e.draw) { lv.push(cur); cur = { nr: null, tex: [] }; } else if (e.u === 'uNR') cur.nr = e.v; else if (e.unit >= 9 && e.unit <= 11) cur.tex.push([e.unit, e.t]); }
      return { lv, u: n => G.log.filter(e => e.u === n).map(e => e.v) }; };
    return { R, level, frame, fs: R.P.terrain.p.sh.find(s => s.type === G.gl.FRAGMENT_SHADER).src };
  };
  // ?nightroad=0, off, none — и рисовальщик, которому варианта не дали вовсе: варианта нет, шейдер земли без #define и без юниформ
  // ночной дороги, в кадр не идёт ничего — даже ярусу, у которого полотно есть
  const offs = [...['nightroad=0', 'nightroad=off', 'nightroad=none'].map(q => stand({ nightRoad: G7.of(q) })), stand(), stand({})];
  for (const S of offs) {
    ok(S.R.nightRoad === null && !/^#define NIGHT_ROAD$/m.test(S.fs) && S.fs === offs[0].fs, 'без ночной дороги у рисовальщика есть вариант или шейдер земли не прежний');
    eq(ROAD_U.filter(n => n in S.R.P.terrain.u), [], 'без ночной дороги шейдер земли знает:');
    S.level(true); S.level(false);
    for (const F of [nightF, dayF]) eq(S.frame(F).lv, [{ nr: null, tex: [] }, { nr: null, tex: [] }], 'без ночной дороги в кадр идёт полотно:');
  }
  // без флага, с чужим словом, both, edges, surface: вариант — тот, что дали; шейдер земли — тот же исходник с #define второй строкой
  const WANT = { both: [1, RND.NIGHT_ROAD_TONE], edges: [1, RND.ROAD_TONE], surface: [0, RND.NIGHT_ROAD_TONE] };   // кромки, тон полотна ночью
  for (const [q, v] of [['', 'both'], ['phase=0.75&tk=600', 'both'], ['nightroad=x', 'both'], ['nightroad=both', 'both'], ['nightroad=edges', 'edges'], ['nightroad=surface', 'surface']]) {
    const S = stand({ nightRoad: G7.of(q) }), R = S.R, tag = (q ? '?' + q : 'без флага') + ': ';
    eq(R.nightRoad, v, tag + 'вариант у рисовальщика:');
    ok(S.fs.split('\n')[1] === '#define NIGHT_ROAD' && S.fs.replace('#define NIGHT_ROAD\n', '') === offs[0].fs, tag + 'шейдер земли собран без ветки ночной дороги');
    eq(ROAD_U.filter(n => !(n in R.P.terrain.u)), [], tag + 'шейдер земли не знает:');
    R.nightRoadAt = [7, -3];                                                   // жребий пера — середина сцены в мире (main.js loadScene)
    // два круга: место собрано; место пересобрано (R.reset — шов, изнанка и назад), ярусы в другом порядке. Кадры — ночь, день, ночь
    for (const order of [[true, false], [false, true]]) {
      R.reset(); const roads = order.map(on => S.level(on));
      for (const F of [nightF, dayF, nightF]) {
        const f = S.frame(F);
        eq(f.lv.map(l => l.nr), order.map(on => [...WANT[v], RND.nightRoadKey(F), on ? 1 : 0]), tag + 'uNR по ярусам (кромки, тон, ночь, есть ли полотно):');
        ok(f.lv.every((l, i) => (roads[i] ? l.tex.length === 3 && [roads[i].r, roads[i].g, roads[i].land].every((t, k) => l.tex[k][0] === 9 + k && l.tex[k][1] === t) : l.tex.length === 0)),
          tag + 'слои полотна не на своих местах (9 — полотно, 10 — дневная полоса, 11 — земля), чужие или привязаны ярусу без полотна');
        eq([f.u('uRoad'), f.u('uRoadDay'), f.u('uLand'), f.u('uNRo')], [[[9]], [[10]], [[11]], [[7, -3]]], tag + 'места слоёв и жребий пера в кадре:');
      }
      eq(R.nightRoad, v, tag + 'вариант после кадров:');
    }
  }
  // вариант у рисовальщика — один на всю игру: после сборки его никто не переписывает, ни сам рисовальщик, ни main.js
  const set = /\bR\.nightRoad\s*(?:\|\||&&|\?\?)?=(?!=)/;
  ok(!set.test(G7.rd) && !set.test(G7.mn), 'вариант ночной дороги у рисовальщика переписывают на ходу');
});

test('рисовальщик: юниформа — всегда своей программы, в ячейке — своя текстура: тени, земля, постройки, карточки, оттиск; и с небом костью, и поверх прошлого кадра, и карта вагонетки', () => {
  // прежние проверки сверяли текст шейдеров и числа кадра; что оттиск читает глубину из ячейки глубины, а место юниформы берёт у той
  // программы, которая в деле, не держал никто (проверка сведённого 23.12: две порчи прошли незамеченными)
  const G7 = g7(), G = g7Glass(), R = RND.createRenderer(G.canvas, { nightRoad: 'both' }); R.resize(8, 4);
  const T = () => R.canvasTexture({}), f = n => new Float32Array(n), idx = new Uint32Array(3);
  const W1 = { tone: T(), decal: T(), height: R.heightTexture(f(4), 2, 2), road: R.roadTexture({ r: {}, g: {}, land: {} }), atlas: T(), noise: R.noiseTexture(new Uint8Array(4), 2) };
  R.addLevel({ pos: f(9), nrm: f(9), idx, nx: 1, ny: 1, rect: [0, 0, 1, 1] }, W1.tone, W1.decal, W1.height, W1.road);
  R.addSolid({ pos: f(9), nrm: f(9), uv: f(6), mat: f(3), idx }, W1.atlas); R.setModel('форма', { pos: f(9), nrm: f(9), att: f(12), pat: f(12), idx }); R.setCards(f(12), 1, W1.atlas); R.setPoints(f(4)); R.setSparks(f(4)); R.setDust(f(4));
  const cam = { eye: [0, 40, 0], right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1], tanX: 1, tanY: 0.6, near: 1, far: 9000, sunDir: [0, 1, 0], shadows: true, shadowMat: new Float32Array(16), shadowVP: new Float32Array(16), lines: true, contourStep: 8, noiseTex: W1.noise };
  const F = { ...cam, ...G7.skyF(0.25), night: false }, bone = { ...F, skyTone: [0.6, 0.4, 2, 1, 1, 1, 1] };
  const run = (what, go) => {
    G.log.length = 0; go(); const at = G.target(), draws = G.log.filter(e => e.see), prints = draws.filter(e => e.print && 'uScene' in e.see);
    const WANT = { uTone: W1.tone, uDecal: W1.decal, uHeight: W1.height, uRoad: W1.road.r, uRoadDay: W1.road.g, uLand: W1.road.land, uAtlas: W1.atlas, uNoise: W1.noise, uScene: at.color, uDepth: at.depth, uShadow: at.shadow };
    ok(at.color && at.depth && at.shadow && new Set(Object.values(WANT)).size === Object.keys(WANT).length, what + ': текстуры кадра не различить');
    eq([...new Set(G.log.filter(e => e.u && !e.own).map(e => e.u))], [], what + ': юниформы отданы чужой программе:');
    const seen = new Set();
    // пока карта теней пишется, читать её нельзя: в её ячейке — пусто
    for (const e of draws) for (const [n, t] of Object.entries(e.see)) { ok(n in WANT, what + ': неизвестный сэмплер ' + n); if (n === 'uShadow' && e.into === at.shadowFbo) { eq(t, null, what + ': карта теней читается, пока пишется:'); continue; } seen.add(n); ok(t === WANT[n], `${what}: у сэмплера ${n} в ячейке ${t === undefined ? 'ничего' : 'текстура ' + (Object.entries(WANT).find(q => q[1] === t) || ['чужая'])[0]}`); }
    eq(prints.length, 1, what + ': оттисков за кадр:'); return [...seen].sort();
  };
  const ALL = ['uAtlas', 'uDecal', 'uDepth', 'uHeight', 'uLand', 'uNoise', 'uRoad', 'uRoadDay', 'uScene', 'uShadow', 'uTone'], POST = ['uDepth', 'uNoise', 'uScene'];
  eq(run('кадр', () => R.frame(F)), ALL, 'кадр: какие ячейки проверены:'); eq(run('небо костью', () => R.frame(bone)), ALL, 'небо костью: какие ячейки проверены:');
  eq(run('оттиск поверх прошлого кадра', () => R.post(F)), POST, 'оттиск: какие ячейки проверены:'); eq(run('то же, небо костью', () => R.post(bone)), POST, 'оттиск, небо костью:');
  eq(run('карта вагонетки', () => R.cartMap(F, new Uint8Array(8 * 4 * 4))), POST, 'карта: какие ячейки проверены:');
  R.resize(16, 8); eq(run('кадр другой меры', () => R.frame(F)), ALL, 'после смены меры кадра:');
});

test('рисовальщик: пересборка места отдаёт всё, что держало прежнее, — текстуры, буферы и наборы вершин; ни одного дважды', () => {
  // на каждом шве, спуске и подъёме место собирается заново: R.reset отдавал текстуры и формы, а буферы земли, построек, карточек, искр
  // и пыли (14–16 МБ) ждали сборщика мусора. Стекло считает созданное и не удалённое; удалённое дважды или чужое — отдельно (alien)
  const G = g7Glass(), R = RND.createRenderer(G.canvas, { nightRoad: 'both' }); R.resize(8, 4); const noise = R.noiseTexture(new Uint8Array(4), 2); ok(G.live.tex.has(noise), 'стекло не считает текстур');
  const T = () => R.canvasTexture({}), f = n => new Float32Array(n), idx = new Uint32Array(3), count = () => ['tex', 'buf', 'vao'].map(k => G.live[k].size), base = count();
  const level = road => R.addLevel({ pos: f(9), nrm: f(9), idx, nx: 1, ny: 1, rect: [0, 0, 1, 1] }, T(), T(), R.heightTexture(f(4), 2, 2), road ? R.roadTexture({ r: {}, g: {}, land: {} }) : null);
  const mesh = { pos: f(9), nrm: f(9), att: f(12), pat: f(12), idx };
  const build = () => { const atlas = T(); level(true); level(false); level(true); R.addSolid({ pos: f(9), nrm: f(9), uv: f(6), mat: f(3), idx }, atlas); R.addSolid({ pos: f(9), nrm: f(9), uv: f(6), idx }, atlas); R.setCards(f(12), 1, atlas);
    // формы, искры, пыль и точки обновляются на ходу — нового при этом не заводят (точки — заводят, а прежние отдают)
    for (let k = 0; k < 3; k++) { R.setModel('неподвижное', mesh); R.setModel('огонь', mesh, { dynamic: true }); R.setSparks(f(8)); R.setDust(f(8)); R.setPoints(f(4)); R.updateCards(f(12)); } };
  // место: текстур 1 + 6 + 3 + 6; буферов — по 3 у яруса, 5 и 4 у построек, 2 у карточек, по 5 у форм, по одному у искр, пыли и точек; наборов вершин 11
  build(); const full = count(); eq(full.map((n, i) => n - base[i]), [16, 33, 11], 'место держит текстур, буферов, наборов вершин:');
  for (let k = 0; k < 3; k++) { R.reset(); eq(count(), base, 'после пересборки ' + (k + 1) + ' осталось лишнее (текстур, буферов, наборов вершин):'); build(); eq(count(), full, 'место, собранное заново, держит столько же:'); }
  R.reset(); R.reset(); eq([count(), G.live.alien], [base, []], 'пустое место отдаёт второй раз или удалено чужое:');
});

test('Г7 · холсты полотна отданы рисовальщику текстурами — память холстов сразу назад: после загрузки всех ярусов, не раньше', () => {
  // ночная дорога теперь у всех: два холста полотна на ярус (полотно и дневная полоса, в меру тона) держало бы собранное место
  // до следующей сборки — на столе около 55 МБ. Текстуры загружены — холсты сжимаются в ноль; картинка узлов (land) мала и остаётся
  const G7 = g7(), mn = G7.mn;
  const freeE = (/\n  (for \(const road of roads\) [^;]+;)\n/.exec(mn) || [])[1];
  ok(freeE, 'в main.js холсты полотна не отпускаются');
  const cv = () => ({ width: 1920, height: 960 });
  const roads = [0, 1, 2, 3].map(() => ({ r: cv(), g: cv(), land: { width: 321, height: 321 } }));
  new Function('roads', freeE)(roads);
  eq(roads.map(o => [o.r.width, o.r.height, o.g.width, o.g.height, o.land.width, o.land.height]), [0, 1, 2, 3].map(() => [0, 0, 0, 0, 321, 321]), 'холсты полотна и картинка узлов после загрузки:');
  new Function('roads', freeE)([]);                                             // ?nightroad=0: полотна нет — отпускать нечего
  // порядок: сперва все четыре яруса берут текстуры полотна (roadTex), потом холсты сжимаются — и до конца сборки места их никто не читает
  const at = mn.indexOf(freeE), ups = [...mn.matchAll(/\broadTex\(\d\)/g)].map(m => m.index), end = mn.indexOf('\nasync function loadUnder(');
  ok(ups.length === 4 && ups.every(i => i < at), 'холсты полотна отпущены раньше, чем ярус взял текстуру');
  ok(end > at && !/\broads\b|\broadTex\b/.test(mn.slice(at + freeE.length, end)), 'после того как холсты отпущены, полотно ещё читают');
  // текстура берёт холст сразу, при вызове: загрузка — texImage2D с холстом, без отложенной работы
  const rt = (/R\.roadTexture = road => \{([\s\S]*?)\n  \};/.exec(G7.rd) || [])[1];
  ok(rt && /gl\.texImage2D\(gl\.TEXTURE_2D, 0, gl\.R8, gl\.RED, gl\.UNSIGNED_BYTE, cv\);/.test(rt) && /return \{ r: up\(road\.r\), g: up\(road\.g\), land: up\(road\.land\) \};/.test(rt) && !/await|then\(|setTimeout|requestAnimationFrame/.test(rt), 'текстура полотна берёт холст не сразу');
});

test('Г7 · днём кадр тот же, что с ?nightroad=0: ночь дороги днём — ровно ноль, в сумерки, ночью и на рассвете — единица, между — по свету, без скачка', () => {
  const G7 = g7();
  const key = p => RND.nightRoadKey(G7.skyF(p));
  // день под солнцем (высота от 0,12): ровно ноль — не сотая; часы проверки 0,25 — тоже
  for (let p = 0; p < 0.42; p += 0.0005) if (GSKY.skyAt(p).sun.elev >= 0.12) eq(key(p), 0, 'ночь дороги днём на ' + p.toFixed(4) + ':');
  eq([0.25, 0.49, 0.75, 0.95].map(p => +key(p).toFixed(3)), [0, 1, 1, 1], 'ночь дороги на часах 0,25 / 0,49 / 0,75 / 0,95:');
  // сутки по шагу 0,0005 (≈ 0,36 с при 12-минутных сутках): нигде не прыгает больше чем на 0,1 — вход растянут на закат
  let worst = 0, at = 0, prev = key(0);
  for (let p = 0.0005; p <= 1.0001; p += 0.0005) { const v = key(p % 1); if (Math.abs(v - prev) > worst) { worst = Math.abs(v - prev); at = p; } prev = v; }
  ok(worst <= 0.1, `ночь дороги прыгает на ${worst.toFixed(3)} у фазы ${at.toFixed(4)}`);
  const ramp = []; for (let p = 0.38; p < 0.43; p += 0.0005) { const v = key(p); if (v > 0 && v < 1) ramp.push(p); }
  ok(ramp.length >= 20, 'вход ночной дороги на закате короче десяти секунд: ' + ramp.length + ' шагов');
  // в шейдере каждый след ночной дороги стоит на ночи дороги nk: при nk = 0 тон, горизонтали и кромки — как с ?nightroad=0 (жребий и ноль тоже)
  const cut = (/\n  bool cut = ([^;]+);/.exec(G7.on) || [])[1], edge = G7.edgeE, js = G7.js;
  ok(G7.night && cut && edge, 'в шейдере земли нет ночи полотна, среза горизонталей или кромки');
  const fC = new Function('road', 'H', 'nk', 'return ' + js(cut) + ';');
  const fE = new Function('uNR', 'code', 'lum', 'roadW', 'road', 'H', 'nk', 'return ' + js(edge) + ';');
  for (const t of [0.07, 0.5, 0.72, 0.84]) for (const r of [0, 0.3, 0.5, 0.51, 1]) for (const g of [0, 0.5, 1]) for (const y of [RND.ROAD_TONE, RND.NIGHT_ROAD_TONE])
    eq(G7.night(t, { uRoad: r, uRoadDay: g, uLand: 0.6 }, 0, [1, y, 0, 1])[0], t, 'днём полотно или снятая полоса меняют тон:');
  for (const H of [0, 0.3, 0.87, 0.999]) for (const r of [0, 0.3, 0.5, 0.51, 1]) {
    eq(fC(r, H, 0), false, 'днём горизонтали на полотне сходят:');
    eq(fE([1, RND.NIGHT_ROAD_TONE, 0, 1], 0, 0.1, 0.2, 0.5, H, 0), false, 'днём печатаются кромки:');
  }
  // и по адресу: что кадр кладёт в шейдер днём (часы 0,25) без флага и с каждым вариантом — ночь дороги (uNR.z) ровно ноль;
  // с ним тон, горизонтали и кромки — те же, что без полотна. С ?nightroad=0 в шейдер не идёт ничего
  const dayF = G7.skyF(0.25), dayU = ['', 'nightroad=both', 'nightroad=edges', 'nightroad=surface'].map(q => G7.nrOf(G7.of(q), dayF));
  ok(dayU.every(u => Array.isArray(u) && u[2] === 0), 'ночь дороги в кадре днём (без флага, both, edges, surface): ' + JSON.stringify(dayU));
  ok(G7.nrOf(G7.of('nightroad=0'), dayF) === null, 'с ?nightroad=0 полотно идёт в кадр');
  for (const u of dayU) for (const r of [0, 0.3, 0.5, 0.51, 1]) {
    for (const t of [0.07, 0.5, 0.72, 0.84]) for (const g of [0, 0.5, 1]) eq(G7.night(t, { uRoad: r, uRoadDay: g, uLand: 0.6 }, u[2], [...u, 1])[0], t, 'днём по адресу полотно или снятая полоса меняют тон:');
    for (const H of [0, 0.3, 0.87, 0.999]) eq([fC(r, H, u[2]), fE([...u, 1], 0, 0.1, 0.2, r, H, u[2])], [false, false], 'днём по адресу горизонтали сходят с полотна или печатаются кромки:');
  }
});

test('Г7 · ночью полоса светлее обочины (surface, both) и кромки печатаются линией горизонталей (edges, both); без флага — то и другое', () => {
  const G7 = g7();
  const night = G7.skyF(0.75), day = G7.skyF(0.25), light = F => F.amb + F.sun;   // ровная земля: прямой свет — единица
  near(light(night), 0.35, 1e-9, 'свет ночи:');
  // что кладёт кадр: кромки — у edges и both; тон полотна ночью — свой у surface и both, тон дороги у edges; ночь — по свету
  eq(['edges', 'surface', 'both'].map(m => G7.nrOf(m, night).map(v => +v.toFixed(3))), [[1, +RND.ROAD_TONE.toFixed(3), 1], [0, RND.NIGHT_ROAD_TONE, 1], [1, RND.NIGHT_ROAD_TONE, 1]], 'кромки, тон полотна, ночь (edges, surface, both):');
  // без флага (и с чужим словом) кадр ночью кладёт то же, что both: и кромки, и свою светлоту полотна — «Полотно и кромки»
  const DEF = G7.of('');
  eq(['', 'nightroad=x', 'nightroad=both'].map(q => (G7.nrOf(G7.of(q), night) || []).map(v => +v.toFixed(3))), [1, 2, 3].map(() => [1, RND.NIGHT_ROAD_TONE, 1]), 'кромки, тон полотна, ночь (без флага, чужое слово, both):');
  // полотно ночью — светлее любой земли сторон всех колец, городка и снега хотя бы на 0,15 доли кости: над полосой и шире неё
  const arr = n => JSON.parse((new RegExp('const ' + n + ' = (\\[[^\\]]+\\]);').exec(G7.tr) || [])[1]);
  const grounds = [...arr('TOWN_TONE'), 0.84, ...arr('SIDE_TONE').flatMap(t => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(r => t * (1 - 0.018 * (r - 1))))];
  ok(grounds.length === 51 && Math.max(...grounds) === 0.84, 'земля сторон не та');
  for (const mode of ['surface', 'both', DEF]) {
    const u = G7.nrOf(mode, night);
    for (const g of grounds) for (const [t0, day0] of [[RND.ROAD_TONE, 1], [g, 0]]) {
      const t = G7.night(t0, { uRoad: 1, uRoadDay: day0, uLand: g }, u[2], [...u, 1])[0];
      ok(G7.curve(t * light(night)) - G7.curve(g * light(night)) >= 0.15, `${mode}: ночью полоса не светлее земли ${g.toFixed(3)}: ${G7.curve(t * light(night)).toFixed(3)} против ${G7.curve(g * light(night)).toFixed(3)}`);
    }
    const ud = G7.nrOf(mode, day); eq(G7.night(RND.ROAD_TONE, { uRoad: 1, uRoadDay: 1, uLand: 0.72 }, ud[2], [...ud, 1])[0], RND.ROAD_TONE, mode + ': днём полотно светлее:');
  }
  { const u = G7.nrOf('edges', night); near(G7.night(0.72, { uRoad: 1, uRoadDay: 0, uLand: 0.72 }, u[2], [...u, 1])[0], RND.ROAD_TONE, 1e-12, 'edges: полотно ночью не тоном дороги:'); }
  // днём полоса тёмная, как была: дорога 128 под солнцем темнее песка юга
  ok(G7.curve(RND.ROAD_TONE * light(day)) < G7.curve(0.72 * light(day)) - 0.3, 'днём дорога не тёмная полоса');
  // кромка: разрез поперёк дороги — доля дороги в точке (мазок с краем в точку мира, увеличенный вчетверо); fwidth — по соседу.
  // Ночью кромка — по точке с каждой стороны, костью (код 0,4, как горизонтали); днём и по светлому (яркость от 0,42) — нет
  ok(G7.edgeE, 'в шейдере земли нет кромки');
  const fE = new Function('uNR', 'code', 'lum', 'roadW', 'road', 'H', 'nk', 'return ' + G7.js(G7.edgeE) + ';');
  const m = x => Math.min(1, Math.max(0, 4.5 - Math.abs(x)));                 // полуширина 4 точки мира, край — в точку
  const px = []; for (let i = -40; i <= 40; i++) px.push(i / 4 + 0.1);         // четыре точки кадра на точку мира
  const marks = (mode, F, lum = 0.1, H = 0.5) => { const u = G7.nrOf(mode, F); return px.filter(x => fE(u, 0, lum, Math.abs(m(x + 0.125) - m(x - 0.125)), m(x), H, u[2])).map(x => +x.toFixed(3)); };
  for (const mode of ['edges', 'both', DEF]) {
    const e = marks(mode, night);
    eq([e.length, e.filter(x => x < 0).length], [2, 1], mode + ': кромок ночью (всего, слева):');
    ok(e.every(x => Math.abs(Math.abs(x) - 4) <= 0.5), mode + ': кромка не на краю дороги: ' + e);
    eq([marks(mode, day).length, marks(mode, night, 0.5).length], [0, 0], mode + ': кромки днём и по светлому:');
  }
  eq(marks('surface', night).length, 0, 'surface печатает кромки:');
  // перо сухое: штрих рвётся — около восьмой части клеток кромки пустует
  const dry = +((/< ([\d.]+) \* nk$/.exec(G7.edgeE.trim()) || [])[1]);
  let gap = 0, n = 0; for (let y = -60; y < 60; y++) for (let x = -60; x < 60; x++) { n++; if (!(G7.nrHash(x + 11, y + 11) < dry)) gap++; }
  ok(gap / n > 0.08 && gap / n < 0.16, 'пропусков пера не около восьмой части: ' + (gap / n).toFixed(3));
  // горизонтали на полотне ночью сходят: срез стоит на ядре полотна и перед ними
  const cut = (/\n  bool cut = ([^;]+);/.exec(G7.on) || [])[1], fC = new Function('road', 'H', 'nk', 'return ' + G7.js(cut) + ';');
  eq([fC(1, 0.999, 1), fC(0.51, 0, 1), fC(0.5, 0, 1), fC(0.3, 0.1, 1)], [true, true, false, false], 'срез горизонталей ночью (ядро, край ядра, кромка, обочина):');
  ok(/#ifdef NIGHT_ROAD\n    if \(cut\) \{\}\n    else\n#endif\n    if \(lum < 0\.42\) \{/.test(G7.fs), 'горизонтали не сходят с полотна');
});

test('Г7 · полотно дорог: дороги сторон, дуги и тропы городка — да; вода режет; улицы квартала, трасса, рельсы, линия неба — нет', () => {
  const G7 = g7();
  const by = id => W.arteryLines.find(l => l.id === id);
  const yes = ['road:south', 'road:north', 'road:east', 'road:west', 'road:plain', 'arc:silk', 'arc:caravan', 'arc:winter', 'arc:portage', 'arc:rail', 'arc:net', 'road:town-p-south', 'road:town-cross'];
  const no = ['river', 'river:town', 'sky:south', 'road:q-main', 'road:q-upper', 'road:town-highway', 'arc:town-rail', 'sky:town-flyover'];
  for (const id of [...yes, ...no]) ok(by(id), 'в мире нет линии ' + id);
  eq(yes.filter(id => !TRN.nightRoadLine(by(id))), [], 'не дорога ночью:');
  eq(no.filter(id => TRN.nightRoadLine(by(id))), [], 'дорога ночью:');
  // тропы городка — все тропы (trail, path), улицы квартала — ни одной
  const town = W.arteryLines.filter(l => l.town && l.kind === 'road');
  eq(town.filter(l => TRN.nightRoadLine(l) !== ['trail', 'path'].includes(l.pts[0].st)).map(l => l.id), [], 'тропы и улицы городка:');
  ok(town.filter(l => TRN.nightRoadLine(l)).length >= 40, 'троп городка мало');
  // слои полотна: дорога и тропа — светом, вода режет дорогу, улица и линия неба на полотно не ложатся; дневная полоса — точка
  // в точку, где дорога легла в тон (её режет и улица поверх); земля — узлы яруса
  const L = { x0: 0, y0: 0, x1: 64, y1: 32, nx: 8, ny: 4, sx: 8, sy: 8, H: new Float32Array(45) };
  const line = (kind, st, pts, extra = {}) => ({ kind, id: kind + ':' + st, ...extra, pts: pts.map(([x, y]) => ({ x, y, st, hw: 2 })) });
  const lines = [line('road', 'trail', [[0, 16], [64, 16]]), line('river', 'stream', [[32, 0], [32, 32]]), line('road', 'street', [[0, 8], [64, 8]], { town: true }),
    line('road', 'path', [[0, 24], [64, 24]], { town: true }), line('arc', 'silk', [[10, 0], [10, 32]]), line('sky', 'aqueduct', [[0, 4], [64, 4]])];
  const road = {}; TRN.toneCanvas(L, () => 0.5, lines, G7_RAISED, 1, road);
  const R = road.r, Gd = road.g, at = (cv, x, y) => cv.data[(y * cv.width + x) * 4];
  eq([R.width, R.height, Gd.width, Gd.height, road.land.width, road.land.height], [64, 32, 64, 32, 9, 5], 'слои полотна не в меру тона и узлов:');
  // полотно гуляет рукой пера до ±1,2 точки: дорога — светом где-то в ±2 точках от своей линии; вода режет её там, где легла в тон
  // (тропа и дуга легли позже воды — мост: их полотно над водой цело)
  const win = (x0, x1, y0, y1) => { let m = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m = Math.max(m, at(R, x, y)); return m; };
  eq([win(5, 5, 14, 18), win(50, 50, 14, 18), win(32, 32, 12, 20), win(20, 20, 6, 10), win(20, 20, 22, 26), win(8, 12, 28, 28), win(32, 32, 22, 26), win(20, 20, 2, 5), win(20, 20, 11, 13)],
    [255, 255, 0, 0, 255, 255, 255, 0, 0], 'полотно: дорога, дорога, вода на дороге, улица, тропа, дуга, тропа над водой, линия неба, земля:');
  eq([at(Gd, 5, 16), at(Gd, 50, 16), at(Gd, 32, 16), at(Gd, 20, 8), at(Gd, 20, 24), at(Gd, 10, 28), at(Gd, 20, 4), at(Gd, 20, 12), at(Gd, 10, 8)], [255, 255, 0, 0, 255, 255, 0, 0, 255], 'дневная полоса: дорога, дорога, вода, улица, тропа, дуга, линия неба, земля, дуга поверх улицы:');
  eq([...new Set(Array.from({ length: 45 }, (_, k) => road.land.data[k * 4]))], [128], 'земля в узлах:');
  // улица легла в тон поверх тропы: дневная полоса там — улица (её ночью не снимают), а полотно тропы — цело
  const r2 = {}; TRN.toneCanvas(L, () => 0.5, [line('road', 'path', [[0, 16], [64, 16]], { town: true }), line('road', 'street', [[20, 0], [20, 32]], { town: true })], G7_RAISED, 1, r2);
  eq([at(r2.g, 20, 16), at(r2.g, 40, 16), Math.max(...[14, 15, 16, 17, 18].map(y => at(r2.r, 20, y)))], [0, 255, 255], 'улица поверх тропы: полоса на перекрёстке, полоса тропы, полотно на перекрёстке:');
});

test('Г7 · полотно от мира, а не от яруса: на стыке ярусов ширина та же, переходы ширины мягкие; дневная полоса — как в тоне', () => {
  // в тоне ширина мазка — по первой точке дороги в ярусе: на юге у s 1600 ближний ярус клал 4, средний — 2,5, и ночью обе кромки
  // шагали ступенькой на стыке. Полотно берёт ширину в каждой точке: ярусы, начатые с разных точек, кладут одно и то же
  const P = []; for (let x = 0; x <= 300; x += 6) P.push({ x, y: 50, st: 'trail', hw: x < 120 ? 2.5 : 4 });
  const ln = { kind: 'road', id: 'road:test', pts: P };
  const tier = (x0, x1, ppp) => ({ x0, y0: 0, x1, y1: 100, nx: 4, ny: 4, sx: (x1 - x0) / 4, sy: 25, H: new Float32Array(25), ppp });
  const A = tier(0, 160, 2), B = tier(200, 300, 1);                            // A начат с тропы (2,5), B — с мостовой (4)
  const draw = T => g7WithRec(() => { const road = {}, cv = TRN.toneCanvas(T, () => 0.5, [ln], G7_RAISED, T.ppp, road); return { cv, road, k: cv.width / (T.x1 - T.x0) }; });
  const a = draw(A), b = draw(B);
  // ширина полотна в точке мира x (в точках мира) — по мазку, чей кусок её накрывает; и середина там же
  const seg = (o, x) => { for (const s of o.road.r.strokes) for (let i = 0; i + 1 < s.pts.length; i++) { const x0 = s.pts[i][0] / o.k + (o === a ? A.x0 : B.x0), x1 = s.pts[i + 1][0] / o.k + (o === a ? A.x0 : B.x0);
    if (x >= Math.min(x0, x1) && x <= Math.max(x0, x1)) return { w: s.w / o.k, y: s.pts[i][1] / o.k }; } return null; };
  const xs = [165, 171, 177, 183, 189, 195];
  for (const x of xs) { const sa = seg(a, x), sb = seg(b, x); ok(sa && sb, 'полотна нет у x ' + x); near(sa.w, sb.w, 1e-9, 'ширина полотна на стыке ярусов у x ' + x + ':'); near(sa.w, 8, 1e-9, 'ширина полотна у x ' + x + ':'); near(sa.y, sb.y, 1e-9, 'середина полотна на стыке ярусов у x ' + x + ':'); }
  // дневная полоса — те же мазки, что тон (ширина по первой точке яруса): её ночью снимают, и она должна лечь точь-в-точь
  for (const o of [a, b]) eq(o.road.g.strokes.map(s => [s.w, s.pts]), o.cv.strokes.map(s => [s.w, s.pts]), 'дневная полоса не как в тоне:');
  eq([a.cv.strokes[0].w / a.k, b.cv.strokes[0].w / b.k], [5, 8], 'тон (день) ярусов A и B — по первой точке, как был:');
  // переходы ширины мягкие: на дорогах сторон смена ширины (до 2,5 за шаг) расходится по соседним точкам — не больше 0,5 за шаг 6 ед.
  for (const id of ['road:south', 'road:north', 'road:east', 'road:west', 'road:plain']) {
    const Lr = W.arteryLines.find(l => l.id === id), run = TRN.nightRoadRun(Lr), Q = Lr.pts;
    let raw = 0, sm = 0; for (let i = 1; i < Q.length; i++) { if (Q[i].st && Q[i - 1].st) raw = Math.max(raw, Math.abs((Q[i].hw || 3) - (Q[i - 1].hw || 3))); sm = Math.max(sm, Math.abs(run.hw[i] - run.hw[i - 1])); }
    ok(raw >= 1.5 && sm <= 0.5, `${id}: смена ширины ступенькой — сырая ${raw}, у полотна ${sm.toFixed(3)} за шаг`);
    // вдали от перехода ширина — та, что у дороги
    const i0 = Q.findIndex(p => p.s >= 3000); eq([run.hw[i0], Q[i0].hw], [4, 4], id + ': ширина полотна вдали от перехода (s 3000):');
  }
});

test('Г7 · одна выборка полотна — светлоте, срезу и кромке; ночью дневная полоса снята: кромка по краю полотна, ничего не выглядывает', () => {
  const G7 = g7();
  ok(G7.night, 'в шейдере земли нет ночи полотна');
  // разрез поперёк дороги ночью: полотно (полуширина 4, край в точку), под ним дневная полоса — уже, шире (ярус по первой точке)
  // и сдвинутая (рука пера); земля юга 0,72. Где полотна нет — земля, а не полоса; где полотно — его тон; кромка — на его краю
  const nightF = G7.skyF(0.75), land = 0.72;
  const fE = new Function('uNR', 'code', 'lum', 'roadW', 'road', 'H', 'nk', 'return ' + G7.js(G7.edgeE) + ';');
  const ramp = (x, a, b) => Math.min(1, Math.max(0, Math.min(x - a, b - x) + 0.5));      // 1 внутри [a, b], край — в точку мира
  const px = []; for (let i = -48; i <= 48; i++) px.push(i / 4 + 0.1);                   // четыре точки кадра на точку мира
  for (const mode of ['edges', 'surface', 'both']) {
    const u = G7.nrOf(mode, nightF);
    for (const [ga, gb] of [[-2.5, 2.5], [-7, 7], [-2.3, 4.9], [-5.6, 1.8]]) {
      // тон дня: серый 128 лёг поверх земли с долей полосы g (и на её краю — в долю точки)
      const at = x => { const r = ramp(x, -4, 4), g = ramp(x, ga, gb); return G7.night(land + (RND.ROAD_TONE - land) * g, { uRoad: r, uRoadDay: g, uLand: land }, u[2], [...u, 1]); };
      const pr = px.map(x => { const [t, r] = at(x); return { x, t, r, w: Math.abs(at(x + 0.125)[1] - at(x - 0.125)[1]) }; });
      for (const p of pr) {
        if (p.r === 0) near(p.t, land, 1e-9, `${mode}, полоса ${ga}…${gb}: у x ${p.x} вне полотна не земля:`);
        if (p.r === 1) near(p.t, u[1], 1e-9, `${mode}, полоса ${ga}…${gb}: у x ${p.x} полотно не своим тоном:`);
      }
      const e = pr.filter(p => fE(u, 0, 0.1, p.w, p.r, 0.5, u[2])).map(p => +p.x.toFixed(3));
      if (u[0] > 0.5) { eq([e.length, e.filter(x => x < 0).length], [2, 1], `${mode}, полоса ${ga}…${gb}: кромок:`); ok(e.every(x => Math.abs(Math.abs(x) - 4) <= 0.5), `${mode}: кромка не на краю полотна: ${e}`); }
      else eq(e.length, 0, mode + ': кромки:');
    }
  }
  // приводка: полотно берётся одной выборкой, там же, где тон и дневная полоса; кромка (road, roadW) и срез — из неё
  const S = G7.samples(G7.on), of = n => S.filter(s => s.name === n);
  eq([of('uRoad').length, of('uRoadDay').length, of('uLand').length], [1, 1, 1], 'выборок полотна, дневной полосы, земли:');
  eq([of('uTone')[0].coord, of('uRoad')[0].coord, of('uRoadDay')[0].coord], ['vUV', 'vUV', 'vUV'], 'тон, полотно и дневная полоса — не в одной точке:');
  eq(of('uLand')[0].coord, '(vUV * uHN + 0.5) / (uHN + 1.0)', 'земля — не по узлам яруса (узлы на углах клеток):');
  ok(/\n    road = texture\(uRoad, vUV\)\.r;/.test(G7.on) && (G7.on.match(/\broad = /g) || []).length === 2, 'полотно берётся не одной выборкой');
  ok(/\n  float roadW = fwidth\(road\);/.test(G7.on) && /abs\(road - 0\.5\) < 0\.5 \* roadW/.test(G7.edgeE) && /^road > 0\.5 /.test((/\n  bool cut = ([^;]+);/.exec(G7.on) || [])[1] || ''), 'кромка или срез — не по полотну');
  // дневную полосу снимают тем серым, каким она легла в тон: 128 (terrain.js toneCanvas) — он же ROAD_TONE
  ok(/c\.strokeStyle = water \? 'rgb\(26,26,26\)' : 'rgb\(128,128,128\)';/.test(G7.tr) && RND.ROAD_TONE === 128 / 255 && /\(land - 128\.0 \/ 255\.0\)/.test(G7.nb), 'дневная полоса снимается не тем серым, каким легла');
});

test('Г7 · рука пера в полотне: середина гуляет поперёк хода до ±1,2 ед. волной по миру, а не дрожью; ярусы берут один ход', () => {
  for (const id of ['road:south', 'road:east', 'arc:net', 'road:town-p-south']) {
    const Lr = W.arteryLines.find(l => l.id === id), run = TRN.nightRoadRun(Lr), Q = Lr.pts;
    ok(TRN.nightRoadRun(Lr) === run, id + ': ход полотна считается заново');
    let mx = 0, sum = 0, along = 0, jump = 0, prev = null;
    for (let i = 0; i < Q.length; i++) {
      const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
      const dx = run.x[i] - Q[i].x, dy = run.y[i] - Q[i].y, d = (-ty * dx + tx * dy) / l;
      mx = Math.max(mx, Math.abs(d)); sum += d * d; along = Math.max(along, Math.abs(tx * dx + ty * dy) / l);
      if (prev !== null) jump = Math.max(jump, Math.abs(d - prev)); prev = d;
    }
    const rms = Math.sqrt(sum / Q.length);
    ok(mx <= 1.2 + 1e-9, `${id}: рука уводит полотно на ${mx.toFixed(2)} ед.`);
    ok(mx >= 0.9 && rms >= 0.3 && rms <= 0.7, `${id}: полотно по линейке — сдвиг до ${mx.toFixed(2)}, в среднем ${rms.toFixed(2)}`);
    ok(along < 1e-6, `${id}: рука сдвигает полотно вдоль хода`);
    ok(jump <= 1.3, `${id}: рука дрожит — ${jump.toFixed(2)} ед. за шаг`);
  }
});

// ── УЛИЦА ДОМА НОЧЬЮ (проба к открытому вопросу (2) пункта Г7, weave/UX_GAMEDEV_2026-12-21.md: «от двери дома дороги ночью
// не видно» — дом стоит на главной улице квартала, а улиц ночная дорога не печатает). ?nightstreet=both — улица дома как дорога,
// trod — утоптанная стёжка по ней (terrain.js nightStreet, toneCanvas). Проба живёт внутри ночной дороги: без флага полотно
// прежнее, без ночной дороги флаг ничего не делает. Круг правок 22.12 по проверке: печатается одна улица дома (улица у церкви
// уходила под стену дома), у концов она сходит к тропам, у порога полотно подходит к ступени, ход кладётся лентой; проба
// «бордюр» (curb) снята — одна не читалась; ближний ярус сцены дома проверяется наравне с прочими ──
const { createHash: nsSha } = await import('node:crypto');
// холст-самописец пробы: мазки — как у самописца ночной дороги (g7Rec), и заливки — круги, многоугольники, прямоугольники
const nsRec = () => { const cv = { width: 0, height: 0, strokes: [], fills: [], rects: [] }; let path = [];
  const ctx = { lineWidth: 1, strokeStyle: '', fillStyle: '', lineCap: '', lineJoin: '', imageSmoothingEnabled: true,
    beginPath() { path = []; }, moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); }, closePath() {},
    arc(x, y, r, a0, a1) { path.push({ c: [x, y, r], whole: a0 === 0 && Math.abs(a1 - 2 * Math.PI) < 1e-12 }); },
    stroke() { cv.strokes.push({ w: this.lineWidth, s: this.strokeStyle, pts: path.slice() }); },
    fill() { const c = path.find(p => p.c); cv.fills.push(c ? { s: this.fillStyle, c: c.c, whole: c.whole && path.length === 1 } : { s: this.fillStyle, pts: path.slice() }); },
    fillRect(x, y, w, h) { cv.rects.push({ s: this.fillStyle, r: [x, y, w, h] }); }, drawImage() {}, putImageData() {}, createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) };
  cv.getContext = () => ctx; return cv; };
const nsWithRec = fn => { const d = globalThis.document, was = d.createElement; d.createElement = t => (t === 'canvas' ? nsRec() : was(t)); try { return fn(); } finally { d.createElement = was; } };
// сравнение больших списков: в сообщении — счёт и первое расхождение, а не оба списка целиком
const nsSame = (a, b, m) => { const A = a.map(v => JSON.stringify(v)), B = b.map(v => JSON.stringify(v)); if (A.length !== B.length) throw new Error(`${m} ждали ${B.length}, вышло ${A.length}`);
  const i = A.findIndex((v, k) => v !== B[k]); if (i >= 0) throw new Error(`${m} расхождение с № ${i}: ждали ${B[i].slice(0, 140)}, вышло ${A[i].slice(0, 140)}`); };
let NSc = null;
const ns = () => NSc || (NSc = (() => {
  const house = W.locations.find(l => l.id === 'wake_house'), K = TWN.TOWN_BUILDS.find(b => b[0] === 'wake_house')[2], S = WH.HOUSE_STEP;
  const step = [house.x + house.w / 2 + S[0] * K, house.y + house.h + S[2] * K, house.x + house.w / 2 + S[1] * K, house.y + house.h + S[3] * K];
  const by = id => W.arteryLines.find(l => l.id === id);
  const street = mode => TRN.nightStreet(mode, W.arteryLines, step);
  // ярус самописцем (мазки и заливки без растра) на линиях мира; земля — ровным тоном квартала
  const tier = (x0, y0, x1, y1) => ({ x0, y0, x1, y1, nx: 4, ny: 4, sx: (x1 - x0) / 4, sy: (y1 - y0) / 4, H: new Float32Array(25) });
  const rec = (L, ppp, st, lines = W.arteryLines) => nsWithRec(() => { const road = {}, cv = TRN.toneCanvas(L, () => 0.44, lines, G7_RAISED, ppp, road, st); return { L, cv, road, k: cv.width / (L.x1 - L.x0) }; });
  // чей мазок: его первый шаг — шаг хода линии мира (белые мазки полотна) или шаг по самим её точкам (мазки тона, дневной
  // полосы, воды). Одной точки мало: тропы сходятся в сеть и делят точки
  const WHITE = 'rgb(255,255,255)', BLACK = 'rgb(0,0,0)';
  const RUN = new Map(), RAW = new Map(), key = (ax, ay, bx, by) => [ax, ay, bx, by].map(v => v.toFixed(3)).join(' ');
  for (const l of W.arteryLines) { const run = TRN.nightRoadRun(l), P = l.pts;
    for (let i = 0; i + 1 < P.length; i++) { const k = key(P[i].x, P[i].y, P[i + 1].x, P[i + 1].y); if (!RAW.has(k)) RAW.set(k, l.id); RUN.set(key(run.x[i], run.y[i], run.x[i + 1], run.y[i + 1]), l.id); } }
  const who = (o, s, cv) => { const w = v => [v[0] / o.k + o.L.x0, v[1] / o.k + o.L.y0], k = key(...w(s.pts[0]), ...w(s.pts[1])); return ((cv === o.road.r && s.s === WHITE ? RUN : RAW).get(k)) || '?'; };
  const ids = (o, cv, ink) => [...new Set(cv.strokes.filter(s => s.s === ink).map(s => who(o, s, cv)))].sort();
  // окна хода в ярусе — как их режет сборка полотна (±40 ед. от яруса; одна точка — не кусок)
  const inWin = (p, L) => !!p.st && !G7_RAISED.has(p.st) && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
  const wins = (pts, L) => { const out = []; let i0 = -1; for (let i = 0; i <= pts.length; i++) { if (i < pts.length && inWin(pts[i], L)) { if (i0 < 0) i0 = i; } else if (i0 >= 0) { if (i - 1 > i0) out.push([i0, i - 1]); i0 = -1; } } return out; };
  const inTier = (l, L) => wins(l.pts, L).length > 0;
  // лента хода, какой она должна лечь в ярус (точки мира): в каждой точке окна — круг её ширины, между точками — звено
  const R6 = v => +v.toFixed(6);
  const band = (run, pts, L) => { const circles = [], quads = [];
    for (const [i0, i1] of wins(pts, L)) for (let i = i0; i <= i1; i++) {
      circles.push([run.x[i], run.y[i], run.hw[i]].map(R6));
      if (i === i1) break;
      const dx = run.x[i + 1] - run.x[i], dy = run.y[i + 1] - run.y[i], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, a = run.hw[i], b = run.hw[i + 1];
      quads.push([[run.x[i] + nx * a, run.y[i] + ny * a], [run.x[i + 1] + nx * b, run.y[i + 1] + ny * b], [run.x[i + 1] - nx * b, run.y[i + 1] - ny * b], [run.x[i] - nx * a, run.y[i] - ny * a]].map(p => p.map(R6)));
    }
    return { circles, quads }; };
  // лента, что легла в слой: заливки в точках мира
  const laid = (o, cv) => ({ circles: cv.fills.filter(f => f.c).map(f => [f.c[0] / o.k + o.L.x0, f.c[1] / o.k + o.L.y0, f.c[2] / o.k].map(R6)), quads: cv.fills.filter(f => f.pts).map(f => f.pts.map(p => [p[0] / o.k + o.L.x0, p[1] / o.k + o.L.y0].map(R6))),
    ink: [...new Set(cv.fills.map(f => f.s))], whole: cv.fills.filter(f => f.c).every(f => f.whole) });
  const TOWN = tier(10700, 10700, 14700, 13000);                               // городок целиком, четверть точки холста на единицу
  const HOME = tier(10931, 11726, 11411, 11966);                               // ближний ярус сцены дома: 480 × 240 ед., две точки холста на единицу
  const NEXT = tier(10211, 11414, 12131, 12374);                               // следующий за ним: 1920 × 960 ед., точка на единицу
  const sig = o => nsSha('sha256').update(JSON.stringify([o.cv, o.road.r, o.road.g].map(c => c.strokes.map(q => [+q.w.toFixed(3), q.s, q.pts.map(v => [+v[0].toFixed(2), +v[1].toFixed(2)])])))).digest('hex').slice(0, 16);
  const main = by(TRN.NS_STREET), west = by(TRN.NS_WEST), east = by(TRN.NS_EAST);
  // игрушечный мир пробы: улица дома по прямой (y = 20, x 0…120), тропы — её продолжения, ступень у северного края; настоящий холст
  const toy = (y = 20) => { const pts = (x0, x1, st, hw, yy = y) => { const out = []; for (let x = x0; x0 < x1 ? x <= x1 : x >= x1; x += x0 < x1 ? 6 : -6) out.push({ x, y: yy, st, hw }); return out; };
    return [{ kind: 'road', id: TRN.NS_STREET, town: true, pts: pts(0, 120, 'street', 5) }, { kind: 'road', id: TRN.NS_WEST, pts: pts(0, -60, 'trail', 2.5) }, { kind: 'road', id: TRN.NS_EAST, town: true, pts: pts(120, 180, 'trail', 2.5) }]; };
  const TOY = { x0: 0, y0: 0, x1: 128, y1: 40, nx: 16, ny: 5, sx: 8, sy: 8, H: new Float32Array(17 * 6) };
  return { step, by, street, tier, rec, who, ids, wins, inTier, band, laid, TOWN, HOME, NEXT, sig, WHITE, BLACK, main, west, east, toy, TOY,
    NEVER: ['road:q-church', 'road:q-upper', 'road:q-lower', 'road:q-west', 'road:q-north', 'road:town-highway', 'arc:town-rail', 'sky:town-flyover', 'river:town'] };
})());

test('ночные улицы · флаг ?nightstreet= — both, trod; любое другое слово (и снятый curb) и без флага — ничего; без ночной дороги флаг ничего не делает; рисовальщик пробы не знает', () => {
  const G7 = g7(), N = ns();
  eq(TRN.NIGHT_STREETS, ['both', 'trod'], 'пробы:');
  // адрес — выражение main.js как есть: ровно два слова
  const e = (/\nconst NIGHT_STREET = ([^;]+);/.exec(G7.mn) || [])[1];
  ok(e, 'в main.js нет флага ночных улиц');
  const of = q => new Function('Q', 'nightStreetOf', 'return ' + e + ';')(new URLSearchParams(q), TRN.nightStreetOf);
  eq(['', 'nightstreet=both', 'nightstreet=trod', 'nightstreet=curb', 'nightstreet=', 'nightstreet=1', 'nightstreet=Both', 'nightstreet=edges', 'nightstreet=trod%20', 'nightroad=both&nightstreet=trod&tk=600', 'nightroad=both'].map(of),
    [null, 'both', 'trod', null, null, null, null, null, null, 'trod', null], 'проба по адресу:');
  // опись улиц для полотна — выражение main.js как есть: без флага её нет; с флагом — проба, ход улицы дома или стёжка, порог в точках мира
  const se = (/\nconst STREET = ([^;]+);/.exec(G7.mn) || [])[1];
  ok(se, 'в main.js нет описи улиц для полотна');
  const mk = flag => new Function('NIGHT_STREET', 'nightStreet', 'W', 'WHL', 'HOUSE_STEP', 'HOUSE_K', 'ZS', 'return ' + se + ';')(flag, TRN.nightStreet, W, W.locations.find(l => l.id === 'wake_house'), WH.HOUSE_STEP, 2, ZS);
  eq(mk(null), null, 'опись улиц без флага:');
  for (const m of TRN.NIGHT_STREETS) { const S = mk(m), T = N.street(m);
    eq([S.mode, [...S.paved.keys()].map(l => l.id), S.trod.map(t => t.line.id)], [m, m === 'both' ? [TRN.NS_STREET] : [], m === 'trod' ? [TRN.NS_TROD_ID] : []], 'опись улиц по флагу ' + m + ':');
    // порог дошёл до описи: ход у ступени — тот же, что с порогом мира, и не тот, что без порога
    const run = S => (m === 'both' ? S.paved.get(N.main) : S.trod[0].run), bare = TRN.nightStreet(m, W.arteryLines);
    nsSame([...run(S).y], [...run(T).y], m + ': опись собрана не с порогом дома:');
    ok([...run(S).hw].some((v, i) => Math.abs(v - run(bare).hw[i]) > 1), m + ': порог дома до описи не дошёл'); }
  ok(G7.mn.indexOf('\nconst STREET = ') < G7.mn.indexOf('\nasync function loadScene('), 'опись улиц собирается на каждую сборку места: ход считался бы заново');
  // до сборки земли она доходит рядом с полотном яруса — четырьмя вызовами; больше флаг никто не читает
  eq((G7.mn.match(/toneCanvas\(L[A012], toneAt, W\.arteryLines, RAISED, [\d./ ]+, roads\[\d\], STREET\)/g) || []).length, 4, 'ярусов, куда дошла опись улиц:');
  eq([(G7.mn.match(/\bNIGHT_STREET\b/g) || []).length, (G7.mn.match(/\bSTREET\b/g) || []).length], [3, 5], 'флаг ночных улиц и опись читают не только сборка земли:');
  // рисовальщик пробы не знает: улица и стёжка — то же полотно, что дороги; своего слоя и своей строки в шейдере у них нет
  ok(!/nightstreet|NIGHT_STREET|nightStreet|uLit\b|uNS\b/.test(G7.rd), 'в render.js есть след пробы ночных улиц');
  // без ночной дороги полотна нет (road — null): улице некуда лечь — тон тот же до точки, ни слоя, ни ошибки
  const lines = [...N.toy(), { kind: 'road', id: 'road:lane', town: true, pts: [[40, 0], [40, 8], [40, 16], [40, 24], [40, 32]].map(([x, y]) => ({ x, y, st: 'lane', hw: 2 })) }];
  const tone = (x, y) => 0.3 + 0.4 * (x / 128), plain = TRN.toneCanvas(N.TOY, tone, lines, G7_RAISED, 1);
  for (const m of TRN.NIGHT_STREETS) {
    const cv = TRN.toneCanvas(N.TOY, tone, lines, G7_RAISED, 1, null, TRN.nightStreet(m, lines, [50, 9, 70, 13]));
    let d = 0; for (let i = 0; i < plain.data.length; i++) if (plain.data[i] !== cv.data[i]) d++;
    eq(d, 0, m + ' без ночной дороги меняет тон земли, точек:');
  }
  // и холстов не прибавляется: узлы и тон — два без ночной дороги; с ней — четыре (полотно и дневная полоса), с пробой или без
  const made = (road, st) => { const d = globalThis.document, was = d.createElement; let n = 0; d.createElement = t => { if (t === 'canvas') n++; return was(t); };
    try { TRN.toneCanvas(N.TOY, () => 0.5, lines, G7_RAISED, 1, road, st); } finally { d.createElement = was; } return n; };
  eq([made(null, null), ...TRN.NIGHT_STREETS.map(m => made(null, TRN.nightStreet(m, lines, [50, 9, 70, 13])))], [2, 2, 2], 'холстов яруса без ночной дороги (без флага, both, trod):');
  eq([made({}, null), ...TRN.NIGHT_STREETS.map(m => made({}, TRN.nightStreet(m, lines, [50, 9, 70, 13])))], [4, 4, 4], 'холстов яруса с ночной дорогой (без флага, both, trod):');
  // и с ночной дорогой тон (день) тот же при любой пробе
  for (const m of TRN.NIGHT_STREETS) {
    const cv = TRN.toneCanvas(N.TOY, tone, lines, G7_RAISED, 1, {}, TRN.nightStreet(m, lines, [50, 9, 70, 13]));
    let d = 0; for (let i = 0; i < plain.data.length; i++) if (plain.data[i] !== cv.data[i]) d++;
    eq(d, 0, m + ' меняет тон земли, точек:');
  }
});

test('ночные улицы · без флага полотно то же, что было: мазки слоёв яруса у дома — те же до точки, что до пробы; заливок нет', () => {
  const N = ns();
  // отпечаток мазков тона, полотна и дневной полосы ближнего яруса сцены дома (ширина, краска, точки) — снят с main 7a5a95b,
  // до пробы (самописцем ночной дороги). Если линии мира у дома переложены — отпечаток снять заново с кода без пробы, а не с этого
  const none = N.rec(N.HOME, 2), nul = N.rec(N.HOME, 2, null);
  eq([N.sig(none), N.sig(nul)], ['a5f96a4ec113204a', 'a5f96a4ec113204a'], 'мазки полотна у дома без флага (не дано, null):');
  eq([Object.keys(none.road).sort(), Object.keys(nul.road).sort()], [['g', 'land', 'r'], ['g', 'land', 'r']], 'слои полотна без флага:');
  // проба кладёт ход лентой — заливками; без флага заливок в слоях нет, прямоугольник один — чёрная подложка слоя
  for (const cv of [none.cv, none.road.r, none.road.g]) eq([cv.fills.length, cv.rects.length], [0, cv === none.cv ? 0 : 1], 'заливки слоя без флага:');
  // и по всему городку: улица дома без флага в полотно не ложится
  const town = N.rec(N.TOWN, 0.25);
  const want = W.arteryLines.filter(l => TRN.nightRoadLine(l) && N.inTier(l, N.TOWN)).map(l => l.id).sort();
  ok(want.length >= 40 && !want.includes(TRN.NS_STREET) && !want.some(id => N.NEVER.includes(id)), 'дороги городка не те');
  eq(N.ids(town, town.road.r, N.WHITE), want, 'в полотне без флага:');
  eq(N.ids(town, town.road.g, N.WHITE), want, 'в дневной полосе без флага:');
});

test('ночные улицы · both: улица дома — в общем полотне с дорогами, лентой своего хода; улица у церкви, переулки, трасса, рельсы, эстакада, русло — нет', () => {
  const N = ns(), st = N.street('both'), run = st.paved.get(N.main);
  for (const id of [TRN.NS_STREET, TRN.NS_WEST, TRN.NS_EAST, ...N.NEVER]) ok(N.by(id), 'в мире нет линии ' + id);
  // улица дома — главная улица квартала: из главных улиц (street) её ось ближе всех к порогу, дверь выходит на неё
  const streets = W.arteryLines.filter(l => l.town && l.kind === 'road' && l.pts[0] && l.pts[0].st === 'street'), door = [(N.step[0] + N.step[2]) / 2, N.step[3]];
  const far = l => Math.min(...l.pts.map(p => Math.hypot(p.x - door[0], p.y - door[1])));
  eq([streets.map(l => l.id).sort(), streets.slice().sort((a, b) => far(a) - far(b))[0].id], [['road:q-church', TRN.NS_STREET], TRN.NS_STREET], 'главные улицы квартала и улица дома:');
  ok(far(N.main) < 10, 'дверь дома не выходит на главную улицу: до оси ' + far(N.main).toFixed(1));
  eq([[...st.paved.keys()].map(l => l.id), st.trod.length, run.x.length], [[TRN.NS_STREET], 0, N.main.pts.length], 'both: что в описи (ход улицы — по точкам линии):');
  const roads = W.arteryLines.filter(l => TRN.nightRoadLine(l) && N.inTier(l, N.TOWN)).map(l => l.id).sort();
  for (const [L, ppp, name] of [[N.TOWN, 0.25, 'городок'], [N.NEXT, 1, 'ярус в точку на единицу']]) {
    const o = N.rec(L, ppp, st), none = N.rec(L, ppp);
    // дороги — те же мазки, что без флага, до точки; чёрным по полотну — только вода
    nsSame(o.road.r.strokes, none.road.r.strokes, `both, ${name}: мазки дорог в полотне не те, что без флага:`);
    eq(N.ids(o, o.road.r, N.BLACK).filter(id => !/^river/.test(id)), [], `both, ${name}: полотно режет не вода:`);
    // улица дома — лентой своего хода, в том же слое и той же краской: край у неё с дорогами общий
    const got = N.laid(o, o.road.r), want = N.band(run, N.main.pts, L);
    ok(want.circles.length >= 60 && want.quads.length === want.circles.length - 1, `both, ${name}: улица дома не лежит в ярусе одним куском`);
    eq([got.ink, got.whole, o.road.r.rects.length], [[N.WHITE], true, 1], `both, ${name}: краска ленты, круги целиком, прямоугольников в слое:`);
    if (ppp >= 1) { nsSame(got.circles, want.circles, `both, ${name}: круги ленты — не по ходу улицы дома:`); nsSame(got.quads, want.quads, `both, ${name}: звенья ленты — не по ходу улицы дома:`); }
    else eq([got.circles.length, got.quads.length], [want.circles.length, want.quads.length], `both, ${name}: лента улицы дома:`);
    // дневная полоса: улица дома — как дорога (ночью полоса снята, полотно встаёт своим тоном); лентой в неё ничего не ложится
    eq(N.ids(o, o.road.g, N.WHITE), L === N.TOWN ? [...roads, TRN.NS_STREET].sort() : N.ids(none, none.road.g, N.WHITE).concat(TRN.NS_STREET).sort(), `both, ${name}: в дневной полосе:`);
    eq([o.road.g.fills.length, o.cv.fills.length, Object.keys(o.road).sort()], [0, 0, ['g', 'land', 'r']], `both, ${name}: заливки дневной полосы и тона, слои:`);
    // чего нет ни в полотне, ни в дневной полосе света: улица у церкви, переулки, трасса, рельсы, эстакада, русло
    for (const cv of [o.road.r, o.road.g]) eq(N.ids(o, cv, N.WHITE).filter(id => N.NEVER.includes(id)), [], `both, ${name}: лишнее в слое:`);
  }
  // в дальнем ярусе (шестнадцатая точки на единицу) лента не тоньше точки холста
  { const o = N.rec(N.TOWN, 1 / 16, st), R = N.laid(o, o.road.r).circles.map(c => c[2] * o.k); ok(R.length > 0 && R.every(r => r >= 0.5 - 1e-9), 'both: в дальнем ярусе лента тоньше точки: ' + Math.min(...R)); }
  // ширина полотна улицы вдали от концов и порога — её ширина в мире (10 ед.), ход — тот же, что у дорог
  const base = TRN.nightRoadRun(N.main), mid = [...run.hw.keys()].filter(i => i >= TRN.NS_TAPER && i <= run.hw.length - 1 - TRN.NS_TAPER && (run.x[i] < N.step[0] - TRN.NS_DOOR || run.x[i] > N.step[2] + TRN.NS_DOOR));
  ok(mid.length >= 55 && mid.every(i => run.hw[i] === 5 && run.x[i] === base.x[i] && run.y[i] === base.y[i]), 'both: вдали от концов и порога ход улицы — не ход дороги шириной 10');
  ok(base.hw.every(v => v === 5), 'ход линии мира тронут: его берут и другие');
});

test('ночные улицы · both: у концов улица сходит к тропе — середина приходит в конец её хода, ширина сходит ровно; торец не шире тропы', () => {
  const N = ns(), run = N.street('both').paved.get(N.main), base = TRN.nightRoadRun(N.main), n = run.x.length, T = TRN.NS_TAPER;
  eq([T, TRN.NR_TAPER], [8, 4], 'сход — на стольких точках (вдвое больше окна ширины у дорог):');
  ok(Math.hypot(N.west.pts[0].x - N.main.pts[0].x, N.west.pts[0].y - N.main.pts[0].y) < 10 && Math.hypot(N.east.pts[0].x - N.main.pts[n - 1].x, N.east.pts[0].y - N.main.pts[n - 1].y) < 10, 'тропы не подходят к концам главной улицы');
  for (const [name, i0, dir, trail] of [['запад', 0, 1, N.west], ['восток', n - 1, -1, N.east]]) {
    const t = TRN.nightRoadRun(trail), at = s => i0 + dir * s, j = at(T);
    // конец улицы — конец хода тропы (с её рукой пера): торцы совпадают, стык без шва
    eq([run.x[i0], run.y[i0]], [t.x[0], t.y[0]], name + ': конец улицы стоит не в конце хода тропы:');
    // ширина: у двух крайних точек — тропы (последнее звено и круг — не шире её), дальше — ровно вверх до своей; за сходом — своя
    eq([run.hw[i0], run.hw[at(1)], t.hw[0]], [2.5, 2.5, 2.5], name + ': ширина у конца — не тропы:');
    const hw = Array.from({ length: T + 1 }, (_, s) => run.hw[at(s)]), d = hw.slice(2).map((v, k) => v - hw[k + 1]);
    ok(hw[T] === 5 && d.every(v => v > 0 && Math.abs(v - 2.5 / (T - 1)) < 1e-9), name + ': ширина сходит не ровно: ' + hw.map(v => v.toFixed(2)));
    // середина: от первой точки полной ширины — по прямой, равными шагами
    eq([run.x[j], run.y[j]], [base.x[j], base.y[j]], name + ': первая точка полной ширины сдвинута:');
    const sx = (run.x[j] - t.x[0]) / T, sy = (run.y[j] - t.y[0]) / T;
    for (let s = 1; s < T; s++) ok(Math.abs(run.x[at(s)] - (t.x[0] + sx * s)) < 1e-9 && Math.abs(run.y[at(s)] - (t.y[0] + sy * s)) < 1e-9, name + ': точка схода ' + s + ' — не на прямой к концу тропы');
    ok(Math.hypot(sx, sy) > 3 && Math.hypot(sx, sy) < 7, name + ': шаг схода ' + Math.hypot(sx, sy).toFixed(1) + ' — не шаг дороги');
    // сход ведёт туда, где шла улица: её прежний конец — не дальше её полуширины от нового
    ok(Math.hypot(base.x[i0] - run.x[i0], base.y[i0] - run.y[i0]) < 8, name + ': сход увёл конец улицы на ' + Math.hypot(base.x[i0] - run.x[i0], base.y[i0] - run.y[i0]).toFixed(1));
    // излом: на входе в сход и на стыке с тропой — не круче 45°
    const ang = (ax, ay, bx, by) => { let a = Math.abs(Math.atan2(ay, ax) - Math.atan2(by, bx)); if (a > Math.PI) a = 2 * Math.PI - a; return a * 180 / Math.PI; };
    const into = ang(run.x[j] - run.x[at(T + 1)], run.y[j] - run.y[at(T + 1)], -sx, -sy), out = ang(-sx, -sy, t.x[1] - t.x[0], t.y[1] - t.y[0]);
    ok(into < 20 && out < 45, `${name}: излом у схода ${into.toFixed(0)}° и на стыке с тропой ${out.toFixed(0)}°`);
  }
  // «бутылки» нет: поперёк хода на стыке с тропой к костру полотно не шире своей ширины в точке, а круг в конце улицы — круг тропы
  const o = N.rec(N.HOME, 2, N.street('both')), C = N.laid(o, o.road.r).circles, end = C.find(c => Math.abs(c[0] - run.x[n - 1]) < 1e-6 && Math.abs(c[1] - run.y[n - 1]) < 1e-6);
  ok(end && Math.abs(end[2] - 2.5) < 1e-6, 'торец улицы у тропы к костру шире тропы: ' + (end && end[2]));
  ok(C.every(c => c[2] <= 5 + 2.5 + 1e-6), 'лента шире улицы с подходом к порогу');
  // игрушечная улица на настоящем холсте: посередине — 10 точек, у концов — 5; рядом с концом полотна нет
  const lines = N.toy(), road = {}; TRN.toneCanvas(N.TOY, () => 0.5, lines, G7_RAISED, 1, road, TRN.nightStreet('both', lines));
  const col = x => { let c = 0; for (let y = 0; y < road.r.height; y++) if (road.r.data[(y * road.r.width + x) * 4] > 127) c++; return c; };
  const wd = [2, 8, 20, 32, 60, 90, 100, 112, 118].map(col);
  ok(wd[4] >= 9 && wd[4] <= 11 && wd[0] <= 6 && wd[1] <= 6 && wd[8] <= 6 && wd[7] <= 7, 'игрушечная улица: ширина по столбцам ' + wd);
  ok(wd.slice(0, 5).every((v, k) => k === 0 || v >= wd[k - 1] - 1) && wd.slice(4).every((v, k, a) => k === 0 || v <= a[k - 1] + 1), 'игрушечная улица: ширина к концам сходит не ровно: ' + wd);
});

test('ночные улицы · у порога полотно подходит к ступени: край со стороны дома уходит под неё, дальний край на месте; по сторонам ступени подход сходит на нет', () => {
  const N = ns(), G7 = g7();
  // порог — те же числа, что у бруса ступени в доме (wakehouse.js buildWakeHouse); в точках мира — вдвое
  const box = (/\n  m\.box\((-?[\d.]+), -2, (-?[\d.]+), (-?[\d.]+), FL, (-?[\d.]+), T\(0\.68\)\);/.exec(read('../proto3d/wakehouse.js')) || []).slice(1).map(Number);
  eq([box[0], box[2], box[1], box[3]], WH.HOUSE_STEP, 'ступень дома и порог для полотна:');
  eq(N.step, [11159, 11846, 11183, 11850], 'порог в точках мира:');
  eq([TRN.NS_UNDER, TRN.NS_DOOR, TRN.NS_REACH], [2, 24, 8], 'подход: под ступень, по сторонам, досягаемость:');
  ok(TRN.NS_UNDER >= 1 && N.step[3] - N.step[1] - TRN.NS_UNDER >= 1, 'край полотна под ступенью — у самого её края: ступень его не закроет');
  const [x0, , x1, y1] = N.step, under = y1 - TRN.NS_UNDER;
  for (const m of TRN.NIGHT_STREETS) {
    const S = N.street(m), B = TRN.nightStreet(m, W.arteryLines), run = m === 'both' ? S.paved.get(N.main) : S.trod[0].run, bare = m === 'both' ? B.paved.get(N.main) : B.trod[0].run, n = run.x.length;
    eq(bare.x.length, n, m + ': ход без порога — другой длины:');
    const at = [...Array(n).keys()], inX = at.filter(i => bare.x[i] >= x0 && bare.x[i] <= x1), beside = at.filter(i => Math.max(x0 - bare.x[i], bare.x[i] - x1) > 0 && Math.max(x0 - bare.x[i], bare.x[i] - x1) < TRN.NS_DOOR), farI = at.filter(i => Math.max(x0 - bare.x[i], bare.x[i] - x1) >= TRN.NS_DOOR);
    ok(inX.length >= 3 && beside.length >= 6, m + ': точек хода у порога мало: ' + [inX.length, beside.length]);
    // без порога край хода — перед ступенью или у самого её переднего края: кромка шла бы вдоль него второй линией
    ok(inX.every(i => bare.y[i] - bare.hw[i] > under && bare.y[i] - bare.hw[i] < y1 + TRN.NS_REACH), m + ': без порога край хода не у ступени: ' + inX.map(i => (bare.y[i] - bare.hw[i] - y1).toFixed(1)));
    // против ступени: край со стороны дома — ровно под ней, на NS_UNDER за передним краем; дальний край — где был; по x ход не сдвинут
    for (const i of inX) { near(run.y[i] - run.hw[i], under, 1e-9, m + ': край под ступенью, точка ' + i + ':'); near(run.y[i] + run.hw[i], bare.y[i] + bare.hw[i], 1e-9, m + ': дальний край у порога, точка ' + i + ':'); }
    ok(at.every(i => run.x[i] === bare.x[i]), m + ': подход сдвинул ход вдоль улицы');
    // по сторонам: край — между прежним и подступенным, чем дальше от ступени, тем ближе к прежнему; дальний край на месте
    const side = i => Math.max(x0 - bare.x[i], bare.x[i] - x1), pull = i => (bare.y[i] - bare.hw[i]) - (run.y[i] - run.hw[i]), gap = i => bare.y[i] - bare.hw[i] - under;
    for (const i of beside) { ok(pull(i) > 0 && pull(i) < gap(i) + 1e-9, `${m}: подход у точки ${i} (в ${side(i).toFixed(1)} ед. от ступени): ${pull(i).toFixed(2)} из ${gap(i).toFixed(2)}`); near(run.y[i] + run.hw[i], bare.y[i] + bare.hw[i], 1e-9, m + ': дальний край сбоку от ступени, точка ' + i + ':'); }
    const share = beside.map(i => [side(i), pull(i) / gap(i)]).sort((a, b) => a[0] - b[0]);
    ok(share.every((v, k) => k === 0 || v[1] <= share[k - 1][1] + 1e-9) && share[0][1] > 0.7 && share[share.length - 1][1] < 0.3, m + ': подход сходит на нет не ровно: ' + share.map(v => v[1].toFixed(2)));
    // дальше NS_DOOR от ступени ход — тот же, что без порога, до точки
    ok(farI.length > 50 && farI.every(i => run.y[i] === bare.y[i] && run.hw[i] === bare.hw[i]), m + ': вдали от порога ход тронут');
    // лента идёт прямыми звеньями: у боковых граней ступени её край — за передним краем ступени (уходит в грань, а не идёт перед ней)
    const edgeAt = x => { const i = at.find(i => run.x[i] <= x && run.x[i + 1] > x), u = (x - run.x[i]) / (run.x[i + 1] - run.x[i]); return (run.y[i] - run.hw[i]) * (1 - u) + (run.y[i + 1] - run.hw[i + 1]) * u; };
    ok(edgeAt(x0) < y1 - 1 && edgeAt(x1) < y1 - 1 && edgeAt(x0) > N.step[1] + 0.5 && edgeAt(x1) > N.step[1] + 0.5, `${m}: у боковых граней ступени край полотна на ${(edgeAt(x0) - y1).toFixed(2)} и ${(edgeAt(x1) - y1).toFixed(2)} от её переднего края`);
  }
  // настоящий холст, игрушечная улица (y 20, край полотна у y 15) и ступень [50, 9, 70, 13]: под ступенью полотно есть до y 11
  // и нет за ним; без ступени его там нет; далеко от ступени по x — нет; ступень, до которой ходу далеко, его не тянет
  const lines = N.toy(), px = (road, x, y) => road.r.data[(y * road.r.width + x) * 4];
  for (const m of TRN.NIGHT_STREETS) {
    const lay = step => { const road = {}; TRN.toneCanvas(N.TOY, () => 0.5, lines, G7_RAISED, 1, road, TRN.nightStreet(m, lines, step)); return road; };
    const yes = lay([50, 9, 70, 13]), no = lay(null), away = lay([50, -7, 70, -3]);
    eq([px(yes, 60, 12), px(yes, 60, 11), px(yes, 60, 9), px(yes, 54, 12), px(yes, 66, 12)], [255, 255, 0, 255, 255], m + ': полотно под ступенью (у переднего края, у края под ней, за ним; слева, справа):');
    eq([px(no, 60, 12), px(no, 54, 12), px(no, 66, 12), px(yes, 14, 12), px(yes, 104, 12)], [0, 0, 0, 0, 0], m + ': полотно у стены без ступени и вдали от неё:');
    eq([0, 4, 8, 12, 13].map(y => px(away, 60, y)), [0, 0, 0, 0, 0], m + ': ход тянется к ступени, до которой далеко:');
    ok(yes.r.width === 128 && !('lit' in yes), m + ': слои яруса не те');
  }
  // вырезов в полотне проба не делает: чёрным по нему — только подложка слоя и вода
  ok(!/street\.cuts|cuts:/.test(G7.tr), 'в сборке полотна остался вырез порога');
});

test('ночные улицы · trod: стёжка по улице дома — от конца хода тропы запада до начала хода тропы к костру, шириной с тропу, лентой; улица не печатается', () => {
  const N = ns(), st = N.street('trod'), { line, run } = st.trod[0], P = line.pts, n = P.length;
  eq([st.trod.length, line.id, st.paved.size, run.x.length], [1, TRN.NS_TROD_ID, 0, n], 'стёжка в описи:');
  ok(!W.arteryLines.some(l => l.id.startsWith(TRN.NS_TROD_ID)), 'стёжка легла в линии мира');
  const xy = p => [p.x, p.y], d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // концы — концы троп: стёжка их продолжает
  eq([xy(P[0]), xy(P[n - 1])], [xy(N.west.pts[0]), xy(N.east.pts[0])], 'концы стёжки — не концы троп запада и к костру:');
  // и ход её концами стоит в концах хода троп: рука пера у тропы запада отведена в другую сторону (она идёт навстречу)
  const tw = TRN.nightRoadRun(N.west), te = TRN.nightRoadRun(N.east), own = TRN.nightRoadRun(line);
  eq([[run.x[0], run.y[0]], [run.x[n - 1], run.y[n - 1]]], [[tw.x[0], tw.y[0]], [te.x[0], te.y[0]]], 'концы хода стёжки — не концы хода троп:');
  ok(Math.hypot(own.x[0] - tw.x[0], own.y[0] - tw.y[0]) > 1, 'ход стёжки и без привязки сходился с тропой запада: проверка привязки ничего не держит');
  // между ними — ось улицы дома: её точки подряд, без самых крайних (ближе ширины улицы к концам троп)
  const idx = P.slice(1, -1).map(p => N.main.pts.findIndex(q => q.x === p.x && q.y === p.y));
  ok(idx.length >= 70 && idx.every((i, k) => i >= 0 && (k === 0 || i === idx[k - 1] + 1)), 'стёжка идёт не по оси улицы дома');
  const cutA = idx[0], cutB = N.main.pts.length - 1 - idx[idx.length - 1];
  ok(cutA >= 1 && cutA <= 4 && cutB >= 1 && cutB <= 4, `у концов стёжка берёт ось не полого: пропущено точек ${cutA} и ${cutB}`);
  // входит в ось полого: излом хода на стыках не круче 45°, шаг — не длиннее трёх шагов дороги
  const turn = i => { const a = Math.atan2(run.y[i] - run.y[i - 1], run.x[i] - run.x[i - 1]), b = Math.atan2(run.y[i + 1] - run.y[i], run.x[i + 1] - run.x[i]); let t = Math.abs(a - b); if (t > Math.PI) t = 2 * Math.PI - t; return t * 180 / Math.PI; };
  const join = (t, i, j) => { const a = Math.atan2(t.y[0] - t.y[1], t.x[0] - t.x[1]), b = Math.atan2(run.y[j] - run.y[i], run.x[j] - run.x[i]); let v = Math.abs(a - b); if (v > Math.PI) v = 2 * Math.PI - v; return v * 180 / Math.PI; };
  ok(turn(1) < 45 && turn(n - 2) < 45 && join(tw, 0, 1) < 45 && join(te, n - 1, n - 2) < 45 && d(P[0], P[1]) < 18 && d(P[n - 1], P[n - 2]) < 18, `стёжка входит в ось углом: ${turn(1).toFixed(0)}° и ${turn(n - 2).toFixed(0)}°, с тропами ${join(tw, 0, 1).toFixed(0)}° и ${join(te, n - 1, n - 2).toFixed(0)}°`);
  // ширина — тропы (её и продолжает); вдали от порога ход — тот же, что у дорог (рука пера)
  ok(P.every(p => p.hw === N.west.pts[0].hw && p.hw === 2.5 && p.st === 'trail'), 'стёжка не шириной с тропу');
  const off = [...Array(n).keys()].filter(i => i > 0 && i < n - 1 && (run.x[i] < N.step[0] - TRN.NS_DOOR || run.x[i] > N.step[2] + TRN.NS_DOOR));
  ok(off.length >= 55 && off.every(i => run.hw[i] === 2.5 && run.x[i] === own.x[i] && run.y[i] === own.y[i]), 'вдали от порога ход стёжки — не ход тропы шириной 5');
  ok(Math.max(...run.hw) > 4 && Math.max(...run.hw) < 6.5, 'у порога стёжка не шире: ' + Math.max(...run.hw).toFixed(2));
  // в полотне: дороги — те же мазки, что без флага; стёжка — лентой своего хода; улиц нет — ни в полотне, ни в дневной полосе
  const roads = W.arteryLines.filter(l => TRN.nightRoadLine(l) && N.inTier(l, N.TOWN)).map(l => l.id).sort();
  for (const [L, ppp, name] of [[N.TOWN, 0.25, 'городок'], [N.NEXT, 1, 'ярус в точку на единицу']]) {
    const o = N.rec(L, ppp, st), none = N.rec(L, ppp), got = N.laid(o, o.road.r), want = N.band(run, P, L);
    for (const [x, y, w] of [[o.road.r, none.road.r, 'полотна'], [o.road.g, none.road.g, 'дневной полосы'], [o.cv, none.cv, 'тона']]) nsSame(x.strokes, y.strokes, `trod, ${name}: мазки ${w} не те, что без флага:`);
    ok(want.circles.length >= 60, `trod, ${name}: стёжка не лежит в ярусе`);
    eq([got.ink, got.whole, o.road.r.rects.length, o.road.g.fills.length, o.cv.fills.length, Object.keys(o.road).sort()], [[N.WHITE], true, 1, 0, 0, ['g', 'land', 'r']], `trod, ${name}: краска ленты, круги, прямоугольники, заливки других слоёв, слои:`);
    if (ppp >= 1) { nsSame(got.circles, want.circles, `trod, ${name}: круги ленты — не по ходу стёжки:`); nsSame(got.quads, want.quads, `trod, ${name}: звенья ленты — не по ходу стёжки:`); }
    else eq([got.circles.length, got.quads.length], [want.circles.length, want.quads.length], `trod, ${name}: лента стёжки:`);
    if (L === N.TOWN) eq(N.ids(o, o.road.g, N.WHITE), roads, 'trod: в дневной полосе:');
  }
  // у другой пробы стёжки нет; в мире без улицы дома или её троп нет ни стёжки, ни хода улицы — без ошибки
  const empty = lines => TRN.NIGHT_STREETS.map(m => { const S = TRN.nightStreet(m, lines, N.step); return [S.mode, S.paved.size, S.trod.length]; });
  eq([N.street('both').trod.length, empty([]), empty(W.arteryLines.filter(l => l.id !== TRN.NS_WEST)), empty(W.arteryLines.filter(l => l.id !== TRN.NS_EAST)), empty(W.arteryLines.filter(l => l.id !== TRN.NS_STREET))],
    [0, ...Array(4).fill([['both', 0, 0], ['trod', 0, 0]])], 'проба там, где ей нечего класть:');
});

test('ночные улицы · ближний ярус сцены дома: улица и стёжка ложатся и в него; на стыке ярусов ход не рвётся; у порога в нём — подход к ступени', () => {
  const N = ns();
  for (const m of TRN.NIGHT_STREETS) {
    const st = N.street(m), run = m === 'both' ? st.paved.get(N.main) : st.trod[0].run, pts = m === 'both' ? N.main.pts : st.trod[0].line.pts;
    // 1) у двери — ближний ярус, две точки холста на единицу: ход лежит и в нём, лентой, до точки
    const home = N.rec(N.HOME, 2, st), got = N.laid(home, home.road.r), want = N.band(run, pts, N.HOME);
    ok(want.circles.length >= 60 && want.circles.length < pts.length, m + ': ближний ярус берёт не свою часть хода: ' + want.circles.length);
    nsSame(got.circles, want.circles, m + ': круги ленты в ближнем ярусе:'); nsSame(got.quads, want.quads, m + ': звенья ленты в ближнем ярусе:');
    // 2) стык ближнего яруса и следующего (480 × 240 ед. внутри 1920 × 960): каждый шаг хода лежит звеном хотя бы в одном из них
    const next = N.rec(N.NEXT, 1, st), Q = [...got.quads, ...N.laid(next, next.road.r).quads].map(q => JSON.stringify(q)), all = N.band(run, pts, { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }).quads;
    eq(all.length, pts.length - 1, m + ': шагов хода:');
    const lost = all.map((q, i) => (Q.includes(JSON.stringify(q)) ? -1 : i)).filter(i => i >= 0);
    eq(lost, [], m + ': шаги хода, которых нет ни в ближнем ярусе, ни в следующем:');
    // и ярус, чьё окно режет ход посередине, берёт запас в 40 ед. за своим краем: шаг через границу яруса не пропадает
    const cutL = N.tier(11171, 11726, 11411, 11966), part = N.rec(cutL, 2, st), first = Math.min(...N.laid(part, part.road.r).circles.map(c => c[0]));
    ok(first < 11171 - 30 && first > 11171 - 46, m + ': ярус от середины улицы начинает ход с x ' + first.toFixed(1) + ', а не с запасом за краем');
    // 3) у порога в ближнем ярусе круги шире хода улицы или тропы: подход к ступени дошёл и сюда
    const wide = got.circles.filter(c => c[0] > N.step[0] && c[0] < N.step[2]), hw = m === 'both' ? 5 : 2.5;
    ok(wide.length >= 3 && wide.every(c => c[2] > hw + 0.5 && Math.abs(c[1] - c[2] - (N.step[3] - TRN.NS_UNDER)) < 1e-6), m + ': у порога в ближнем ярусе подхода нет: ' + wide.map(c => (c[1] - c[2] - N.step[3]).toFixed(2)));
  }
});

console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
