#!/usr/bin/env node
// ЛИСТ РИСУНКОВ — вещи игры рядом, по линии земли, с фигурой для масштаба.
//   node hunt/sheet/sheet.mjs finds               находки поля: рисунок и он же «в земле» (с износом своего кольца)
//   node hunt/sheet/sheet.mjs fragments           обломки эпох: то же
//   node hunt/sheet/sheet.mjs park                следы ансамбля у доминанты (sprites/ensembles.js): рисунок и он же в земле кольца башни
//   node hunt/sheet/sheet.mjs after               что осталось после четырёх (sprites/aftermath.js): линия болезни сквозь кольца — рисунок и он же в земле своего кольца
//   node hunt/sheet/sheet.mjs arch axial [south]  постройки кольца (id или номер) по сторонам
//   node hunt/sheet/sheet.mjs places [часть id]   места городка и колец со своим рисунком
//   node hunt/sheet/sheet.mjs hand [часть id]     рука: четыре инструмента на трёх поверхностях и места городка с проступившими надписями
//   node hunt/sheet/sheet.mjs walk [крой]         походка: кадры шага в четыре стороны при трёх силах манеры (world/wade.js); --speed 1.7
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

if (set === 'after') {
  const { AFTER, queueRing, roadBalls } = await imp('sprites/aftermath.js');
  const { thing, wearOf } = await imp('render/things.js');
  const placed = (K, ring, side, seed, under) => {
    const cv = makeCanvas(Math.max(40, K.w + 28), K.h + 26 + (under ? 22 : 0)), c = cv.getContext('2d'), x = cv.width >> 1, gy = K.h + 14;
    c.fillStyle = SEGMENTS[ring - 1].palette.ground; c.fillRect(0, 0, cv.width, cv.height);
    setCtx(c);
    if (under) under(c, x, gy);
    thing({ x, gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'find', fine: true, wear: wearOf({ ring, side, d: D.ringD(ring, 100), seed, yard: true }) }).draw(c);
    return { name: K.name, sub: `кольцо ${ring} · ${SEGMENTS[ring - 1].name}`, cv, gx: x, gy };
  };
  const cells = [], scale = +arg('--scale', 4);
  const pair = (id, ring, side, under) => { cells.push(raw(AFTER[id])); cells.push(placed(AFTER[id], ring, side, ring * 7, under)); };
  cells.push({ title: 'болезнь сквозь кольца: задобрить — заговорить — отмолить' });
  pair('am_votive', 1, 'west'); pair('am_abra', 2, 'west'); pair('am_squint', 3, 'west');
  cells.push({ title: 'сосчитать — рассчитать (починить: колонка без рычага уже стоит у башни) — учесть' });
  pair('am_door', 4, 'west'); pair('am_list', 5, 'west'); pair('am_dish', 7, 'west');
  cells.push({ title: 'показать — пролистать' });
  pair('am_quilt', 8, 'west'); pair('am_board', 9, 'west', (c, x, gy) => { for (const dy of [5, 12, 19]) queueRing(c, x, gy + dy); });
  cells.push({ title: 'отдельной нитью: возбудители, у которых есть автор' });
  pair('am_floppy', 8, 'east'); pair('am_parcel', 9, 'north');
  save(cells, 'after.png', { scale, maxw: 1700, title: 'что осталось после четырёх · болезнь (sprites/aftermath.js)' });
  // вторая линия — война, южной дорогой
  cells.length = 0;
  cells.push({ title: 'война сквозь кольца: задобрить — заговорить — отмолить' });
  pair('am_trophy', 1, 'south'); pair('am_sling', 2, 'south'); pair('am_truce', 3, 'south');
  cells.push({ title: 'сосчитать — рассчитать — починить' });
  pair('am_oblivion', 4, 'south'); pair('am_wargame', 5, 'south'); pair('am_balls', 6, 'south', (c, x, gy) => roadBalls(c, x, gy + 20));
  cells.push({ title: 'учесть — показать (знак убежища молчит; пролистать: блокпост девятого кольца уже стоит)' });
  pair('am_stencil', 7, 'south'); pair('am_shelter', 8, 'south');
  save(cells, 'after_war.png', { scale, maxw: 1700, title: 'что осталось после четырёх · война (sprites/aftermath.js)' });
  // третья линия — смерть, северной дорогой
  cells.length = 0;
  cells.push({ title: 'смерть сквозь кольца (задобрить: каменная ладья первого кольца уже стоит): заговорить — отмолить — сосчитать' });
  pair('am_epitaph', 2, 'north'); pair('am_transi', 3, 'north'); pair('am_arcadia', 4, 'north');
  cells.push({ title: 'рассчитать — починить (молчит) — учесть' });
  pair('am_policy', 5, 'north'); pair('am_bell', 6, 'north'); pair('am_unknown', 7, 'north');
  cells.push({ title: 'показать — пролистать' });
  pair('am_record', 8, 'north'); pair('am_phone', 9, 'north');
  save(cells, 'after_death.png', { scale, maxw: 1700, title: 'что осталось после четырёх · смерть (sprites/aftermath.js)' });
  // четвёртая линия — голод, дорогой равнины
  cells.length = 0;
  cells.push({ title: 'голод сквозь кольца: задобрить (молчит) — узаконить — отмолить (молчит)' });
  pair('am_beard', 1, 'plain'); pair('am_prices', 2, 'plain'); pair('am_tithe', 3, 'plain');
  cells.push({ title: 'сосчитать — рассчитать — починить' });
  pair('am_hunger', 4, 'plain'); pair('am_potato', 5, 'plain'); pair('am_word', 6, 'plain');
  cells.push({ title: 'учесть — запасти — пролистать' });
  pair('am_ears', 7, 'plain'); pair('am_net', 8, 'plain'); pair('am_bin', 9, 'plain');
  save(cells, 'after_famine.png', { scale, maxw: 1700, title: 'что осталось после четырёх · голод (sprites/aftermath.js)' });
} else if (set === 'park') {
  const { PARK, walk, parterre } = await imp('sprites/ensembles.js');
  const { thing, wearOf } = await imp('render/things.js');
  const RING = 6, SIDE = 'west';                       // у башни: «пар и тени», запад
  const placed = (K, seed) => {
    const cv = makeCanvas(Math.max(40, K.w + 28), K.h + 26), c = cv.getContext('2d'), x = cv.width >> 1, gy = K.h + 14;
    c.fillStyle = SEGMENTS[RING - 1].palette.ground; c.fillRect(0, 0, cv.width, cv.height);
    setCtx(c);
    thing({ x, gy, w: K.w, h: K.h, draw: K.draw, name: K.name, kind: 'find', float: !!K.flat, wear: wearOf({ ring: RING, side: SIDE, d: D.ringD(RING, 100), seed, yard: !!K.flat }) }).draw(c);
    return { name: K.name, sub: `в земле · кольцо ${RING}`, cv, gx: x, gy };
  };
  const cells = [], scale = +arg('--scale', 4);
  const pair = (K, seed) => { cells.push(raw(K)); cells.push(placed(K, seed)); };
  cells.push({ title: 'аллеи: спилы на равном шаге, один с порослью, одно дерево держит стрижку' });
  pair(PARK.stump, 3); pair(PARK.stumpShoots, 4); pair(PARK.topiary, 5);
  cells.push({ title: 'у оси: фонари без стёкол, статуи в зимних коробах' });
  pair(PARK.lamp, 6); pair(PARK.lampDown, 7); pair(PARK.statueBox, 8); pair(PARK.statueBoxOpen, 9);
  cells.push({ title: 'терраса и ворота: балюстрада кусками, тумба с вазой, столб, створка' });
  pair(PARK.balustrade, 11); pair(PARK.balustradeEnd, 12); pair(PARK.urn, 13); pair(PARK.pier, 14); pair(PARK.gateLeaf, 15);
  cells.push({ title: 'в земле: чаша фонтана, ступени, дорожка, партер' });
  pair(PARK.basin, 16); pair(PARK.steps, 17); pair(walk(22, 48, 3), 18); pair(parterre(56, 44, 5), 19);
  save(cells, 'park.png', { scale, maxw: 1700, title: 'следы ансамбля: парк у башни (sprites/ensembles.js)' });
} else if (set === 'finds' || set === 'fragments') {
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
} else if (set === 'hand') {
  // рука (render/hand.js): чем пишут на стенах — образцы и то, как надписи городка легли на свои вещи
  const H = await imp('render/hand.js');
  const IN = await imp('world/inscriptions.js');
  const { locations } = await imp('world/locations.js');
  const LS = await imp('sprites/locations/index.js');
  const cells = [];
  if (!a1) {
    const SURF = [['тёмное дерево', '#241c14'], ['камень', '#4a4844'], ['штукатурка', '#8a8478'], ['бумага', '#c8b89a']];
    for (const A of [1, 0.45]) for (const tool of Object.keys(H.TOOLS)) {
      cells.push({ title: `${H.TOOLS[tool].name} — ${A === 1 ? 'в полную силу' : 'как проступает надпись (сила 0,45)'}` });
      for (const [sname, col] of SURF) {
        const cv = makeCanvas(78, 44), c = cv.getContext('2d');
        c.fillStyle = col; c.fillRect(0, 0, 78, 44);
        H.handWrite(c, 'мох помнит → было', 4, 9, 3, 70, tool, A);
        H.handWrite(c, 'ЗАКРЫТО НЕ БУДЕТ', 4, 16, 9, 70, tool, A);
        H.handWrite(c, 'о чём, ████████', 4, 23, 5, 70, tool, A);
        H.handLine(c, 5, 28, 34, 38, 2, tool, A); H.handLine(c, 5, 38, 20, 28, 6, tool, A);       // две черты накрест
        H.handRing(c, 50, 33, 8, 5, 4, tool, A);
        H.handPath(c, [62, 39, 66, 28, 70, 39, 74, 28], 8, tool, A);                                // ломаная
        cells.push({ name: sname, sub: '', cv, gx: 0, gy: 44 });
      }
    }
  }
  cells.push({ title: 'места городка — надпись проступила (как в игре)' });
  for (const l of locations) {
    if (l.archDraw || !IN.hiddenInscriptions[l.id] || (a1 && !l.id.includes(a1))) continue;
    const fn = LS['draw_' + l.id], PAD = 10, cv = makeCanvas(l.w + 2 * PAD, l.h + 2 * PAD + 10), c = cv.getContext('2d');
    c.fillStyle = '#2e2a24'; c.fillRect(0, 0, cv.width, cv.height);
    setCtx(c);
    c.translate(PAD - l.x, PAD + 10 - l.y);
    try { if (fn) fn(l.x, l.y); else if (l.drawSelf) l.drawSelf(c, l, 0); } catch (e) { console.log('  не нарисовано:', l.id, '—', e.message); }
    IN._hideAll(); IN._revealNow(l.id); IN.draw({ x: l.x - 100, y: l.y - 60 }, locations);   // только своя надпись: соседние места стоят рядом
    c.translate(-(PAD - l.x), -(PAD + 10 - l.y));
    cells.push({ name: l.id, sub: IN.TOWN[l.id] ? IN.TOWN[l.id].on.toLowerCase() : '', cv, gx: 0, gy: cv.height });
  }
  save(cells, a1 ? `hand_${a1}.png` : 'hand.png', { scale: +arg('--scale', 4), maxw: 2000, man: false, title: 'рука: мел, уголь, царапина, трафарет' });
} else if (set === 'walk') {
  // походка (world/gait.js, sprites/player.js): кадр через четыре тика, в четыре стороны; сила манеры — 0 (прежняя), 1, 2.
  // Красная риска под фигурой — её точка земли: ноги стоят на ней, манера — выше
  const { tick } = await imp('core/time.js');
  const GT = await imp('world/gait.js'), PL = await imp('sprites/player.js'), WD = await imp('world/wade.js');
  const cut = a1 || 'duster', speed = +arg('--speed', 1.7), FR = 12, EVERY = 4, CW = 34, CH = 44;
  const cells = [];
  for (const wade of [0, 1, 2]) for (const [name, dx, dy, face] of [['вправо', 1, 0, 'S'], ['влево', -1, 0, 'S'], ['к нам', 0, 1, 'S'], ['от нас', 0, -1, 'N']]) {
    WD._setWade(wade);
    const p = { x: 1000, y: 1000, vx: 0, vy: 0, face, dir: dx || 1, still: true, sit: 0, cut };
    for (let i = 0; i < 5; i++) { tick(); GT.stepGait(p, {}); }
    const step = () => { p.vx = dx * speed; p.vy = dy * speed; p.x += p.vx; p.y += p.vy; p.still = false; tick(); GT.stepGait(p, { stepping: true, surf: 'ground' }); };
    for (let i = 0; i < 40; i++) step();
    cells.push({ title: `${wade === 0 ? 'было (wade=0)' : wade === 1 ? 'стало (wade=1)' : 'сильнее (wade=2)'} — ${name}` });
    for (let f = 0; f < FR; f++) {
      for (let i = 0; i < EVERY; i++) step();
      const cv = makeCanvas(CW, CH), c = cv.getContext('2d');
      c.fillStyle = '#3a342c'; c.fillRect(0, 0, CW, CH);
      c.fillStyle = '#4a4338'; c.fillRect(0, 37, CW, 1);
      setCtx(c);
      PL.drawPlayer({ ...p, fx: undefined, fy: undefined, x: 10, y: 13, gait: p.gait });
      c.fillStyle = 'rgba(194,59,43,0.6)'; c.fillRect(17, 38, 1, 3);
      cells.push({ name: '', sub: '', cv, gx: 0, gy: CH });
    }
  }
  WD._setWade(1);
  save(cells, `walk_${cut}.png`, { scale: +arg('--scale', 4), maxw: 1900, man: false, title: `походка: кадр через ${EVERY} тика, крой ${cut}, ход ${speed} точки за тик` });
} else {
  console.error('sheet.mjs finds | fragments | park | after | arch <кольцо> [сторона] | places [часть id] | hand [часть id] | walk [крой]');
  process.exit(1);
}
