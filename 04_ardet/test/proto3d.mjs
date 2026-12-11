// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ (proto3d/) — чистые части: сборка мира дословно как в main.js, таблица растра,
// раскладка листа рисунков, сетка земли по высоте игры, объём из рисунка (с поворотом и мерой), сборщик форм
// и сами формы (костёр, W, постройки и вещи у костра), физика деталей (цепочки), фигуры (Sol, Старец, Лунный, жители —
// и те, что по всему миру: фигура по таблице игры, вещь рисунком), сцена «житель», малый костёр W у края, деревья по породам
// игры, следы выросших построек на карте мира; и сборка листа:
// без своих <html>/<head>/<body>, без чужих адресов. Сам кадр (WebGL) проверяется снимком:
// node proto3d/shot.mjs. Run: node build.js --proto3d && node test/proto3d.mjs
// ═══════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs';
import { blueNoise, bayer } from '../proto3d/noise.js';
import { shelfPack, tightBox } from '../proto3d/atlas.js';
import { ZS, makeLevel, levelHeight } from '../proto3d/terrain.js';
import { extrude } from '../proto3d/solid.js';
import { M4, shadowMatrices } from '../proto3d/render.js';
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

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n    ' + (e && e.message || e)); }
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
  for (let k = 0; k < o.att.length; k += 4) { if (!codes.has(o.att[k + 1].toFixed(1))) throw new Error('краска не из набора: ' + o.att[k + 1]); const id = o.att[k + 2] * 255; if (id < 0.5 || id > 250.5) throw new Error('номер грани вне 1…250: ' + id); }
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
  // полумесяц держится лицом к смотрящему: с двух сторон — разный
  const c1 = new Mesh(), c2 = new Mesh(); MD.fireLive(c1, new Mesh(), 0, [0, 20, 100]); MD.fireLive(c2, new Mesh(), 0, [100, 20, 0]);
  ok(c1.p.some((v, k) => Math.abs(v - c2.p[k]) > 1), 'полумесяц поворачивается за смотрящим');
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
  eq(MD.GROW, { theater: 2.4, church: 3, radio: 4 }, 'постройки посёлка рисунком в толщину:'); ok(!('tent' in MD.GROW) && !('bus' in MD.GROW), 'палатка и автобус — не дома, не растут');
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

test('фигуры объёмом: Sol, Старец, Лунный — в мерах рисунков, со своими красками и своей жизнью', () => {
  const codeN = (m, c) => m.a.filter((v, k) => k % 4 === 1 && v === c).length;
  // Sol: диск вместо головы, четырнадцать лучей, свеча — сплошным и без контура; с изнанки диска лица нет
  const sol = FG.buildSol(new Mesh(), 500), bs = bounds(sol);
  ok(sol.count > 500 && bs[3] > 46 && bs[3] < 50 && bs[0] > -14 && bs[1] < 16, 'Sol (28×44, лучи выше): ' + bs);
  ok(codeN(sol, C.CANDLE) > 150, 'золото Sol — свечой');
  const o = sol.out(), is = (v, c) => Math.abs(v - c) < 1e-4; let rays = 0, backMarks = 0;
  for (let k = 0; k < o.att.length; k += 4) { const i = (k / 4) * 3, y = o.pos[i + 1], z = o.pos[i + 2], r = Math.hypot(o.pos[i], y - 37); if (is(o.att[k + 1], C.CANDLE) && Math.abs(z) < 1e-6 && r > 7.9) { rays++; ok(o.att[k + 3] > 1.5, 'луч без своего света — по нему пойдёт контур'); } if (y > 29.5 && y < 44.5 && r < 7.3 && z < -0.5 && (is(o.att[k + 1], C.CANDLE) || is(o.att[k + 1], C.NIGHT) || is(o.att[k + 1], C.BONE))) backMarks++; }
  eq(rays, 14 * 3, 'четырнадцать лучей (число несущее):'); eq(backMarks, 0, 'на изнанке диска отметины лица:');
  const s2 = FG.buildSol(new Mesh(), 2500); ok(sol.p.some((v, k) => Math.abs(v - s2.p[k]) > 0.3), 'лучи вращаются');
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
  eq((mn.match(/if \(l\.id === whoId\) who = /g) || []).length, 3, 'встаём к тому, кого выбрали (W у края, фигура со своей формой, житель общего кроя):');
  ok(/whoId = SCENES\[key\] \? null : String\(key\)\.slice\(4\)/.test(mn), 'кого выбрали — из названия сцены');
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
  ok(/figs\.push\(\{ p: fp, yaw: 0, l, build: \(m, tk\) => buildSmallFire\(m, tk\) \}\);/.test(mn) && /const fp = at\(l\.x - 16, l\.y \+ 46\);/.test(mn), 'костёр — на месте из игры (FIRE: на 16 точек левее места)');
  ok(/yaw: a0 \+ Math\.sign\(da\) \* Math\.min\(Math\.abs\(da\), -W_YAW\)/.test(mn) && /a0 = faceOf\(l\.x \+ 12, l\.y \+ 46\)/.test(mn), 'W за городком — лицом к городку, к костру вполоборота');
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

test('правила пробы по слову автора 11.12: растр по экрану и вещи объёмом — с порога; вещи к идущему не поворачиваются', () => {
  const mn = read('../proto3d/main.js'), sd = read('../proto3d/solid.js'), rn = read('../proto3d/render.js');
  ok(/mode: qn\('mode', 1\)/.test(mn) && /mode: \[1, 0, 2\]\[S\.mode\]/.test(mn) && /MODES = \['растр по взгляду', 'растр по экрану', 'без растра'\]/.test(mn), 'с порога — растр по экрану');
  ok(/vol: qn\('vol', 1\) > 0/.test(mn), 'с порога — вещи объёмом');
  ok(/rotY\(W_YAW\)/.test(mn) && /const W_YAW = -?[\d.]+;/.test(mn) && /clamp\(d, -0\.7, 0\.7\)/.test(mn), 'W: тело стоит как стоит, голова — не дальше 0,7 радиана');
  ok(/T\.kind !== 'место' \|\| hidden\.has\(c\) \|\| \(T\.loc && T\.loc\.npc\)\) continue;/.test(mn), 'рисунком в толщину встаёт каждое место, кроме фигур');
  ok(/const F = FIGURES\[l\.npc\];/.test(mn) && /if \(!F\) continue;/.test(mn) && /figs\.push\(\{ p, yaw: F\.yaw, l, build: F\.build \}\);\s*hidden\.add\(c\);/.test(mn), 'фигуры встают формами, их карточки прячутся');
  ok(/name: F\.named \? T\.name : ''/.test(mn), 'фигуры без имён: название остаётся только у места');
  ok(/stepWSim\(live\.sim, tk, S\.wHead\)/.test(mn) && /buildW\(live\.wm, tk, S\.wHead, live\.sim\)/.test(mn), 'цепочки W считаются в кадре');
  ok(/inTown\(gx, gy\) \? 0 : Math\.atan2\(TC\[0\] - gx, \(TC\[1\] - gy\) \* ZS\)/.test(mn), 'в городке — лицом на юг, за городком — лицом к городку');
  ok(/back \? 2 : 0/.test(sd) && /bool back = vUV\.x > 1\.5/.test(rn), 'изнанку рисунка краска узнаёт по своему знаку, а не по стороне света');
  ok(/strokes\(f1, D\)/.test(rn) && /uniform float uHatch/.test(rn) && /hatch: qn\('hatch', 1\) > 0/.test(mn), 'штрих по форме включён с порога');
});

test('лист пробы: название первым, без своих <html>/<head>/<body>, чужих адресов нет, легче 16 МБ', () => {
  ok(existsSync(new URL('../build/proto3d.html', import.meta.url)), 'нет build/proto3d.html — сперва node build.js --proto3d');
  const h = read('../build/proto3d.html'), mark = h.slice(0, h.indexOf('<script>'));
  ok(/^<title>[^<]{3,40}<\/title>/.test(h), 'лист начинается с названия');
  ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(mark), 'своих <html>/<head>/<body> нет');
  ok(/color-scheme:\s*dark/.test(mark), 'тёмная схема названа');
  ok(/<meta name="claude:search"/.test(mark), 'строка для поиска есть');
  const links = [...mark.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]);
  ok(links.length > 0 && links.every(u => u.startsWith('https://fonts.googleapis.com/')), 'чужие адреса в разметке: ' + links.join(' '));
  ok(Buffer.byteLength(h) < 16 * 1024 * 1024, 'лист тяжелее 16 МБ');
  ok(!/border-radius:\s*[1-9]/.test(mark), 'скруглений нет (канон)');
  ok(/System\.import\("proto3d\/main"\)|proto3d/.test(h), 'вход — проба, не игра');
  for (const id of ['p3bPhase', 'p3bMode', 'p3bVol', 'p3bScene', 'p3bFine', 'p3bWho', 'p3bLook']) ok(mark.includes('id="' + id + '"'), 'нет кнопки ' + id);
});

console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
