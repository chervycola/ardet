// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ (proto3d/) — чистые части: сборка мира дословно как в main.js, таблица растра,
// раскладка листа рисунков, сетка земли по высоте игры, объём из рисунка; и сборка листа:
// без своих <html>/<head>/<body>, без чужих адресов. Сам кадр (WebGL) проверяется снимком:
// node proto3d/shot.mjs. Run: node build.js --proto3d && node test/proto3d.mjs
// ═══════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs';
import { blueNoise, bayer } from '../proto3d/noise.js';
import { shelfPack, tightBox } from '../proto3d/atlas.js';
import { ZS, makeLevel, levelHeight } from '../proto3d/terrain.js';
import { extrude } from '../proto3d/solid.js';
import { M4, shadowMatrices } from '../proto3d/render.js';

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
});

console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
