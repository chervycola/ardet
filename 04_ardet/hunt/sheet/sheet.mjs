#!/usr/bin/env node
// ЛИСТ РИСУНКОВ — вещи игры рядом, по линии земли, с фигурой для масштаба.
//   node hunt/sheet/sheet.mjs corner              угловые находки: рисунок и он же «в земле» (с износом своего кольца)
//   node hunt/sheet/sheet.mjs fragments           обломки эпох: то же
//   node hunt/sheet/sheet.mjs arch axial [south]  постройки кольца (id или номер) по сторонам
//   node hunt/sheet/sheet.mjs places [часть id]   места городка и колец со своим рисунком
// Общее: --scale 4, --out <файл>. Пишет в hunt-runs/sheet/ (в git не идёт).
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imp } from './env.mjs';
import { makeCanvas, savePNG } from './raster.mjs';
import { shoot, composeSheet } from './compose.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), set = argv[0], a1 = argv[1] && !argv[1].startsWith('--') ? argv[1] : '', a2 = argv[2] && !argv[2].startsWith('--') ? argv[2] : '';
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const outOf = name => { const f = resolve(arg('--out', resolve(here, '../../hunt-runs/sheet', name))); mkdirSync(dirname(f), { recursive: true }); return f; };
const SIDES = ['south', 'east', 'west', 'north', 'plain'], SIDE_RU = { north: 'север', plain: 'равнина', east: 'восток', south: 'юг', west: 'запад' };

const { setCtx } = await imp('render/context.js');
const { SEGMENTS } = await imp('content/ulitsa_db.js');
const D = await imp('world/disc.js');
const ringNo = s => /^\d+$/.test(s) ? +s : SEGMENTS.findIndex(x => x.id === s) + 1;
const save = (cells, name, opt) => { const sh = composeSheet(cells, opt); const f = outOf(name); savePNG(sh, f, 1, [46, 42, 36]); console.log(f, `${sh.width}×${sh.height}`); };
const raw = (K, sub = '') => { try { return shoot(K.name, (c, x, g) => { setCtx(c); K.draw(c, x, g, 0); }, 200, 200, 100, 150, sub || `${K.w}×${K.h}`); } catch (e) { console.log('  не нарисовано:', K.name, '—', e.message); return null; } };

if (set === 'corner' || set === 'fragments') {
  const { thing, wearOf } = await imp('render/things.js');
  // вещь в земле своего кольца и стороны: тот же путь, что в игре (render/things.js), на пятне земли кольца
  const inGround = (K, ring, side, seed) => {
    const cv = makeCanvas(Math.max(40, K.w + 28), K.h + 26), c = cv.getContext('2d'), x = cv.width >> 1, gy = K.h + 14;
    c.fillStyle = SEGMENTS[ring - 1].palette.ground; c.fillRect(0, 0, cv.width, cv.height);
    setCtx(c);
    thing({ x, gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'tissue', wear: wearOf({ ring, side, d: D.ringD(ring, 100), seed }) }).draw(c);   // середина кольца (ringD — прежней мерой, 0…200)
    return { name: K.name, sub: `кольцо ${ring} · ${SIDE_RU[side]}`, cv, gx: x, gy };
  };
  const cells = [], scale = +arg('--scale', 4);
  if (set === 'fragments') {
    const { FRAGMENTS } = await imp('sprites/fragments.js');
    FRAGMENTS.forEach((list, i) => {
      cells.push({ title: `кольцо ${i + 1} · ${SEGMENTS[i].name} — рисунок и он же в земле (запад)` });
      for (const K of list) { cells.push(raw(K)); cells.push(inGround(K, i + 1, 'west', 7 + i)); }
    });
    save(cells, 'fragments.png', { scale, maxw: 1700, title: 'обломки эпох' });
  } else {
    const { EPOCH_STONES, SIDE_PIECES, ODDITIES } = await imp('sprites/cornerPieces.js');
    cells.push({ title: 'вехи эпох — рисунок' }); EPOCH_STONES.forEach(K => cells.push(raw(K)));
    cells.push({ title: 'вехи эпох — в земле своего кольца (запад)' }); EPOCH_STONES.forEach((K, i) => cells.push(inGround(K, i + 1, 'west', 11 + i)));
    for (const [side, list] of Object.entries(SIDE_PIECES)) {
      cells.push({ title: `следы жизни · ${SIDE_RU[side]} — рисунок, затем в земле колец 2 и 7` });
      for (const K of list) { cells.push(raw(K)); cells.push(inGround(K, 2, side, 5)); cells.push(inGround(K, 7, side, 9)); }
    }
    cells.push({ title: 'нечаянные находки — рисунок' }); ODDITIES.forEach(K => cells.push(raw(K)));
    cells.push({ title: 'нечаянные находки — в земле (кольцо 3, равнина)' }); ODDITIES.forEach((K, i) => cells.push(inGround(K, 3, 'plain', 21 + i)));
    save(cells, 'corner.png', { scale, maxw: 1700, title: 'угловые находки (sprites/cornerPieces.js)' });
  }
} else if (set === 'arch') {
  const A = await imp('sprites/arch/index.js');
  const n = ringNo(a1), seg = SEGMENTS[n - 1];
  if (!seg) { console.error('arch: кольцо — id или номер, например axial или 1'); process.exit(1); }
  const mod = A.ARCH_BY_RING[seg.id], cells = [];
  const big = (K, sub) => { try { return shoot(K.name, (c, x, g) => { setCtx(c); K.draw(c, x, g, 0); }, 1100, 760, 450, 700, sub); } catch (e) { console.log('  не нарисовано:', K.name, '—', e.message); return null; } };
  const lm = [].concat(mod.landmark || [], mod.landmarks || []).filter(Boolean);
  if (lm.length && !a2) { cells.push({ title: 'доминанты' }); lm.forEach(K => cells.push(big(K, `${K.w}×${K.h}` + (K.side ? ' · ' + SIDE_RU[K.side] : '')))); }
  for (const side of SIDES) {
    if (a2 && a2 !== side) continue;
    const arr = mod[side] || [];
    if (!arr.length) continue;
    cells.push({ title: SIDE_RU[side] }); arr.forEach(K => cells.push(big(K, `${K.w}×${K.h}`)));
    const props = (mod.props && mod.props[side]) || [];
    if (props.length) { cells.push({ title: SIDE_RU[side] + ' — утварь дворов' }); props.forEach(K => cells.push(raw(K, `${K.w}×${K.h}` + (K.unique ? ' · примета эпохи' : '') + (K.live ? ' · живое' : '')))); }
  }
  save(cells, `arch_${seg.id}${a2 ? '_' + a2 : ''}.png`, { scale: +arg('--scale', 2), maxw: 2000, title: `кольцо ${n} · ${seg.name}` });
} else if (set === 'places') {
  const { locations } = await imp('world/locations.js');
  const LS = await imp('sprites/locations/index.js');
  const cells = [];
  for (const loc of locations) {
    const fn = LS['draw_' + loc.id];
    if (!fn || (a1 && !loc.id.includes(a1))) continue;
    try { cells.push(shoot(loc.id, (c, x, g) => { setCtx(c); fn(x, g - loc.h); }, 900, 700, 300, 450, `${loc.w}×${loc.h}`)); } catch (e) { console.log('  не нарисовано:', loc.id, '—', e.message); }
  }
  save(cells, 'places.png', { scale: +arg('--scale', 2), maxw: 2000, title: 'места со своим рисунком' });
} else {
  console.error('sheet.mjs corner | fragments | arch <кольцо> [сторона] | places [часть id]');
  process.exit(1);
}
