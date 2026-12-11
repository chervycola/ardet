// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ (proto3d/) — чистые части: сборка мира дословно как в main.js, таблица растра,
// раскладка листа рисунков, сетка земли по высоте игры, объём из рисунка, сборщик форм и сами формы
// (костёр, W, постройки); и сборка листа:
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
const { FIRE_PARTS } = await import('../src/sprites/locations/canon.js');
const { JUGGLE } = await import('../src/sprites/npcs/jester.js');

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
  for (let k = 0; k < m.uv.length; k++) ok(m.uv[k] >= 0 && m.uv[k] <= 1, 'краска — из листа');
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
  ok(m.count > 3000, 'граней мало: ' + m.count);
  ok(b[0] > -32 && b[1] < 42 && b[4] > -32 && b[5] < 40, 'костёр не разошёлся шире своего места (пика W — справа, груда костей — спереди): ' + b);
  ok(b[3] > 52 && b[3] < 58, 'череп на копье — на высоте рисунка (рога до 54): ' + b[3]);
  const live = tk => { const core = new Mesh(), hull = new Mesh(); MD.fireLive(core, hull, tk, [0, 20, 100]); return { core, hull }; };
  const A = live(0), B = live(40);
  ok(A.hull.count > 800 && A.core.count > 300, 'языки собраны');
  bounds(A.core); const hb = bounds(A.hull);
  ok(hb[3] > 14 && hb[3] < 32, 'языки огня — высотой с рисунок (до 27): ' + hb[3]);
  ok(A.hull.a.filter((v, k) => k % 4 === 1).every(v => v === C.CINNABAR), 'оболочка языков — киноварь сплошным');
  ok(A.core.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'сердцевина — свеча сплошным');
  ok(A.hull.p.some((v, k) => Math.abs(v - B.hull.p[k]) > 0.05), 'огонь движется');
  const sp = MD.fireSparks(10); eq(sp.length % 4, 0); ok(sp.length >= 20 && sp.every(Number.isFinite), 'искры');
  // полумесяц держится лицом к смотрящему: с двух сторон — разный
  const c1 = new Mesh(), c2 = new Mesh(); MD.fireLive(c1, new Mesh(), 0, [0, 20, 100]); MD.fireLive(c2, new Mesh(), 0, [100, 20, 0]);
  ok(c1.p.some((v, k) => Math.abs(v - c2.p[k]) > 1), 'полумесяц поворачивается за смотрящим');
});

test('W объёмом: рост и приметы с рисунка, каскад идёт, лицо белое при любом свете', () => {
  const m = MD.buildW(new Mesh(), 100), b = bounds(m);
  ok(m.count > 1500, 'граней мало: ' + m.count);
  ok(b[2] > -1.5 && b[2] < 0.5 && b[3] > 49 && b[3] < 76, 'от земли до рогов и дуги каскада: ' + [b[2], b[3]]);
  ok(b[0] > -22 && b[1] < 22, 'с картами-надгробиями — не шире сорока четырёх: ' + [b[0], b[1]]);
  const n = MD.buildW(new Mesh(), 130);
  ok(m.p.length !== n.p.length || m.p.some((v, k) => Math.abs(v - n.p[k]) > 0.2), 'каскад и пошатывание идут');
  const codes = c => m.a.filter((v, k) => k % 4 === 1 && v === c).length;
  ok(codes(C.BONE) >= 7, 'лицо — костью сплошным'); ok(codes(C.CINNABAR) > 100, 'нимб, крест, улыбка — киноварью'); ok(codes(C.CINNABAR_RASTER) > 200, 'полотнища — киноварью с растром');
  ok(codes(C.CANDLE) >= 0 && MD.buildW(new Mesh(), 16 * 7).a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'язычки нимба — свечой');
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
  for (const id of ['p3bPhase', 'p3bMode', 'p3bVol', 'p3bScene', 'p3bLook']) ok(mark.includes('id="' + id + '"'), 'нет кнопки ' + id);
});

console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
