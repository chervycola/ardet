#!/usr/bin/env node
// ЛИСТ РИСУНКОВ — вещи игры рядом, по линии земли, с фигурой для масштаба.
//   node hunt/sheet/sheet.mjs finds               находки поля: рисунок и он же «в земле» (с износом своего кольца)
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

if (set === 'finds' || set === 'fragments') {
  const { thing, wearOf } = await imp('render/things.js');
  // вещь в земле своего кольца и стороны: тот же путь, что в игре (render/things.js), на пятне земли кольца
  const inGround = (K, ring, side, seed) => {
    const cv = makeCanvas(Math.max(40, K.w + 28), K.h + 26), c = cv.getContext('2d'), x = cv.width >> 1, gy = K.h + 14;
    c.fillStyle = SEGMENTS[ring - 1].palette.ground; c.fillRect(0, 0, cv.width, cv.height);
    setCtx(c);
    thing({ x, gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'tissue', float: !!K.flat, wear: wearOf({ ring, side, d: D.ringD(ring, 100), seed }) }).draw(c);   // середина кольца (ringD — прежней мерой, 0…200)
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
    const { FINDS, ODD, ruts } = await imp('sprites/finds.js');
    const { findThing } = await imp('render/findProps.js');
    // в земле — тем же путём, что в игре (render/findProps.js), в кольце и на стороне, где вещь стоит в мире
    const placed = (id, K, ring, side, seed) => {
      const cv = makeCanvas(Math.max(40, K.w + 28), K.h + 26), c = cv.getContext('2d'), x = cv.width >> 1, gy = K.h + 14;
      c.fillStyle = SEGMENTS[ring - 1].palette.ground; c.fillRect(0, 0, cv.width, cv.height);
      setCtx(c);
      findThing(id, K, { x, gy, ring, side, d: D.ringD(ring, 100), seed }).draw(c);
      return { name: K.name, sub: `кольцо ${ring} · ${SIDE_RU[side]}`, cv, gx: x, gy };
    };
    const pair = (id, ring, side, seed) => { const K = FINDS[id]; cells.push(raw(K)); cells.push(placed(id, K, ring, side, seed)); };
    cells.push({ title: 'следы жизни — рисунок и он же в земле' });
    pair('fireRing', 3, 'east', 3); pair('fishRack', 3, 'north', 4); pair('stumpAxe', 5, 'west', 5);
    for (const [ux, uy] of [[1, 0], [0.7, -0.7]]) { const K = ruts(ux, uy, 58, 3); cells.push(raw(K, 'по ходу ' + ux + ', ' + uy)); cells.push(placed('ruts', K, 3, 'north', 6)); }
    cells.push({ title: 'вещи эпох — рисунок и он же в земле своего кольца' });
    pair('capital', 2, 'south', 7); pair('minaretStub', 4, 'south', 8); pair('headlessBust', 5, 'west', 9); pair('ventShaft', 8, 'east', 10); pair('serverRack', 9, 'north', 11);
    cells.push({ title: 'нечаянности — по одной на мир: рисунок и он же в земле своего кольца (1 … 7)' });
    const ODD_SIDE = ['north', 'north', 'south', 'south', 'south', 'north', 'west'];          // где стоят сейчас (world/finds.js ищет самое пустое место кольца)
    ODD.forEach((id, i) => pair(id, i + 1, ODD_SIDE[i], 20 + i));
    save(cells, 'finds.png', { scale, maxw: 1700, title: 'находки (sprites/finds.js)' });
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
  console.error('sheet.mjs finds | fragments | arch <кольцо> [сторона] | places [часть id]');
  process.exit(1);
}
