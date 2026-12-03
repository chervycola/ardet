#!/usr/bin/env node
// ПЛАН МИРА — расстановка, как она стоит в игре: диск целиком, клетка крупно, проход вдоль дороги.
//   node hunt/sheet/plan.mjs disc [--scale 6] [--marks]        весь диск, уменьшенный
//   node hunt/sheet/plan.mjs cell axial:south [--scale 2] [--names]   клетка «кольцо:сторона» (кольцо — id или номер)
//   node hunt/sheet/plan.mjs walk south [--scale 2]            кадры 640×360 вдоль дороги стороны, от городка к огню
//   node hunt/sheet/plan.mjs finds [--zoom 2]                  находки на своих местах — кусок мира вокруг каждой
//   node hunt/sheet/plan.mjs at 7571,6901 [960x540]            кусок мира вокруг точки
// Общее: --phase 0.62 (доля суток для света земли), --out <файл>. Пишет в hunt-runs/sheet/ (в git не идёт).
// --pilot 1:south:1 — клетка по партитуре пилота расстановки (src/world/pilot.js): 1 — «собрано», 2 — «собрано и гуще».
// Рисуется неподвижное (см. world.mjs): без света, теней, погоды и печати.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imp } from './env.mjs';
import { makeCanvas, savePNG } from './raster.mjs';
import { drawText, textWidth } from './font.mjs';
import { shrinkInto } from './compose.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), mode = argv[0], what = argv[1] && !argv[1].startsWith('--') ? argv[1] : '';
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = k => argv.includes(k);
const phase = +arg('--phase', 0.62);
const outOf = name => { const f = resolve(arg('--out', resolve(here, '../../hunt-runs/sheet', name))); mkdirSync(dirname(f), { recursive: true }); return f; };
const NIGHT = '#0D0B0A', BONE = '#D9CFB8', ASH = '#8A8D8F', CIN = '#C23B2B';
const FW = 640, FH = 360;
const SIDE_RU = { north: 'север', plain: 'равнина', east: 'восток', south: 'юг', west: 'запад' };

// пилот расстановки читает флаг при сборке мира — ставлю до неё; в имя листа — пометка
const pilot = arg('--pilot', '');
if (pilot) process.env.ARDET_PILOT = pilot;
const PT = pilot ? '_p' + (pilot.match(/\d$/) || ['1'])[0] : '', PILOT_RU = pilot ? (/:2$/.test(pilot) ? ' · пилот: собрано и гуще' : ' · пилот: собрано') : '';
const W = await import('./world.mjs');
const { SEGMENTS } = await imp('content/ulitsa_db.js');
const { D, locations, landmarks } = W;
const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0) + ' с';

// подпись на плашке
function tag(ctx, str, x, y, col = BONE, k = 1) {
  ctx.fillStyle = 'rgba(13,11,10,0.78)'; ctx.fillRect(x - 2, y - 2, textWidth(str, k) + 4, 7 * k + 4);
  drawText(ctx, str, x, y, col, k);
}
function box(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); }
const footOf = l => ({ x: l.archDraw ? l.archX : l.x + (l.w || 0) / 2, y: l.archDraw ? l.archGy : l.y + (l.h || 0) });
const builds = locations.filter(l => l.archDraw), places = locations.filter(l => !l.archDraw && Number.isFinite(l.x));
function report() { for (const [k, v] of W.errors) console.log('  не нарисовано:', k, '—', v); }

if (mode === 'disc') {
  const k = +arg('--scale', 6), TW = k * Math.round(1296 / k), TH = k * Math.round(720 / k);
  const out = makeCanvas(Math.ceil(W.WORLD_W / k), Math.ceil(W.WORLD_H / k)), g = out.getContext('2d');
  g.fillStyle = NIGHT; g.fillRect(0, 0, out.width, out.height);
  const nx = Math.ceil(W.WORLD_W / TW), ny = Math.ceil(W.WORLD_H / TH);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) { const cv = makeCanvas(TW, TH); W.drawWorld(cv, i * TW, j * TH, { phase }); shrinkInto(out, cv, i * TW / k, j * TH / k, k); }
    console.log(`  ряд ${j + 1} из ${ny} · ${sec()}`);
  }
  // подписи: номера колец — у южной дороги, стороны — у края, рамка кадра — для масштаба
  const labels = marks => {
    for (let n = 1; n <= W.RINGS; n++) {
      const p = D.trailPoint('south', D.ringD(n, 100));       // середина кольца: ringD меряет прежней мерой, 0…200
      tag(g, String(n), Math.round(p.x / k) + 8, Math.round(p.y / k) - 3, BONE, 2);
    }
    const T = D.TOWN, cx = (T.x0 + T.x1) / 2, cy = (T.y0 + T.y1) / 2, far = D.RINGS_D + 60;
    for (const [s, x, y] of [['north', cx, T.y0 - far], ['south', cx, T.y1 + far + 20], ['west', T.x0 - far - 120, cy], ['east', T.x1 + far, cy], ['plain', T.x1 + far * 0.72, T.y0 - far * 0.72]])
      tag(g, SIDE_RU[s], Math.round(x / k) - textWidth(SIDE_RU[s], 2) / 2, Math.round(y / k), ASH, 2);
    box(g, 10, 10, Math.round(FW / k), Math.round(FH / k), BONE); tag(g, 'кадр 640×360', 10, 16 + Math.round(FH / k));
    tag(g, `план диска · 1:${k} · неподвижное, без света и теней` + (marks ? ' · рамка — постройка, точка — место, серая — примета' : ''), 10, out.height - 14);
  };
  const bare = out.data.slice();
  labels(false);
  let f = outOf('disc.png'); savePNG(out, f, 1, [13, 11, 10]); console.log(f, `${out.width}×${out.height} · ${sec()}`);
  if (has('--marks')) {                                      // тот же лист с разметкой: что где стоит
    out.data.set(bare);
    for (const l of builds) box(g, Math.round((l.archX - l.w / 2) / k), Math.round((l.archGy - l.h) / k), Math.max(3, Math.round(l.w / k)), Math.max(3, Math.round(l.h / k)), CIN);
    for (const l of places) { const p = footOf(l); g.fillStyle = BONE; g.fillRect(Math.round(p.x / k), Math.round(p.y / k) - 1, 2, 2); }
    for (const l of landmarks) { g.fillStyle = ASH; g.fillRect(Math.round(l.x / k) - 1, Math.round(l.gy / k) - 1, 2, 2); }
    labels(true);
    f = outOf('disc_marks.png'); savePNG(out, f, 1, [13, 11, 10]); console.log(f);
  }
  report();
} else if (mode === 'cell') {
  const [rs, side] = what.split(':'), n = /^\d+$/.test(rs) ? +rs : SEGMENTS.findIndex(s => s.id === rs) + 1;
  if (!(n >= 1 && n <= W.RINGS) || !SIDE_RU[side]) { console.error('клетка: «кольцо:сторона», например axial:south или 1:south'); process.exit(1); }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y < W.WORLD_H; y += 24) for (let x = 0; x < W.WORLD_W; x += 24) if (W.ringAt(x, y) === n && W.sideAt(x, y) === side) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = +arg('--scale', 2), M = 96;
  x0 = Math.floor((x0 - M) / k) * k; y0 = Math.floor((y0 - M - 120) / k) * k;
  const w = Math.ceil((x1 + M - x0) / k) * k, h = Math.ceil((y1 + M - y0) / k) * k;
  console.log(`  клетка ${SEGMENTS[n - 1].id}:${side} — ${w}×${h} точек (${(w / FW).toFixed(1)}×${(h / FH).toFixed(1)} кадра)`);
  const cv = makeCanvas(w, h); W.drawWorld(cv, x0, y0, { phase });
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {           // чужое — притушить
    if (W.ringAt(x0 + x + 4, y0 + y + 4) === n && W.sideAt(x0 + x + 4, y0 + y + 4) === side) continue;
    for (let j = 0; j < 8 && y + j < h; j++) for (let i = 0; i < 8 && x + i < w; i++) { const o = ((y + j) * w + x + i) * 4; cv.data[o] *= 0.5; cv.data[o + 1] *= 0.5; cv.data[o + 2] *= 0.5; }
  }
  const out = k > 1 ? makeCanvas(w / k, h / k) : cv; if (k > 1) shrinkInto(out, cv, 0, 0, k);
  const g = out.getContext('2d');
  if (has('--names')) {
    for (const l of builds) if (W.ringAt(l.archX, l.archGy) === n && W.sideAt(l.archX, l.archGy) === side) tag(g, l.name || l.id, Math.round((l.archX - x0) / k) - 20, Math.round((l.archGy - y0) / k) + 4, l.archLandmark ? CIN : BONE);
    for (const l of landmarks) if (l.ring === n && l.side === side) tag(g, l.kind, Math.round((l.x - x0) / k) - 10, Math.round((l.gy - y0) / k) + 4, ASH);
  }
  box(g, 8, 26, Math.round(FW / k), Math.round(FH / k), BONE); tag(g, 'кадр', 12, 30);
  tag(g, `${SEGMENTS[n - 1].name} · ${SIDE_RU[side]} — кольцо ${n} · 1:${k}${PILOT_RU || (has('--asis') ? ' · как есть' : '')}`, 8, 8, BONE, 2);
  const f = outOf(`cell_${SEGMENTS[n - 1].id}_${side}${PT}.png`); savePNG(out, f, 1, [13, 11, 10]); console.log(f, `${out.width}×${out.height} · ${sec()}`); report();
} else if (mode === 'walk') {
  const side = what;
  if (!['south', 'north', 'east', 'west'].includes(side)) { console.error('проход: south | north | east | west'); process.exit(1); }
  const k = +arg('--scale', 2), step = side === 'south' || side === 'north' ? FH : FW, end = D.RINGS_D + D.FIRE_W, frames = [];
  for (let d = step / 2; d < end; d += step) { const p = D.trailPoint(side, d); frames.push({ d, x: Math.round(p.x - FW / 2), y: Math.round(p.y - FH / 2), ring: W.ringAt(p.x, p.y) }); }
  const cols = 5, rows = Math.ceil(frames.length / cols), cw = FW / k + 6, ch = FH / k + 18;
  const out = makeCanvas(cols * cw + 6, rows * ch + 24), g = out.getContext('2d');
  g.fillStyle = '#1c1915'; g.fillRect(0, 0, out.width, out.height);
  frames.forEach((fr, i) => {
    const cv = makeCanvas(FW, FH); W.drawWorld(cv, fr.x, fr.y, { phase });
    const px = 6 + (i % cols) * cw, py = 22 + Math.floor(i / cols) * ch;
    if (k > 1) shrinkInto(out, cv, px, py, k); else g.drawImage(cv, px, py);
    const rn = fr.ring >= 1 && fr.ring <= W.RINGS ? `кольцо ${fr.ring} · ${SEGMENTS[fr.ring - 1].name}` : fr.ring < 1 ? 'городок' : 'огонь';
    drawText(g, `${i + 1} · ${rn} · ${Math.round(fr.d)} от городка`, px, py + FH / k + 4, ASH);
  });
  drawText(g, `проход: дорога стороны «${SIDE_RU[side]}», кадр за кадром от городка к огню · 1:${k} · неподвижное`, 6, 6, BONE);
  const f = outOf(`walk_${side}.png`); savePNG(out, f, 1, [13, 11, 10]); console.log(f, `${out.width}×${out.height}, кадров ${frames.length} · ${sec()}`); report();
} else if (mode === 'finds') {
  // находки на своих местах: кусок мира вокруг каждой (world/finds.js)
  const { FINDS } = await imp('sprites/finds.js');
  const list = W.FI.finds, cw = 320, chh = 200, cols = 4, rows = Math.ceil(list.length / cols), zoom = Math.max(1, +arg('--zoom', 2) | 0);
  const out = makeCanvas(cols * (cw + 6) + 6, rows * (chh + 22) + 22), g = out.getContext('2d');
  g.fillStyle = '#1c1915'; g.fillRect(0, 0, out.width, out.height);
  list.forEach((f, i) => {
    const cv = makeCanvas(cw, chh); W.drawWorld(cv, Math.round(f.x - cw / 2), Math.round(f.gy - chh * 0.62), { phase });
    const px = 6 + (i % cols) * (cw + 6), py = 20 + Math.floor(i / cols) * (chh + 22);
    g.drawImage(cv, px, py);
    drawText(g, `${f.kind === 'ruts' ? 'колея' : FINDS[f.kind].name} · ${f.ring} ${SIDE_RU[f.side]} · ${f.why}`, px, py + chh + 4, ASH);
  });
  drawText(g, `находки на своих местах · ${list.length} на диск · ${zoom}:1 · неподвижное`, 6, 6, BONE);
  const f = outOf('finds_places.png'); savePNG(out, f, zoom, [13, 11, 10]); console.log(f, `${out.width * zoom}×${out.height * zoom} · ${sec()}`); report();
} else if (mode === 'at') {
  const [x, y] = what.split(',').map(Number), [w, h] = (argv[2] && /^\d+x\d+$/.test(argv[2]) ? argv[2] : '960x540').split('x').map(Number);
  const cv = makeCanvas(w, h); W.drawWorld(cv, Math.round(x - w / 2), Math.round(y - h / 2), { phase });
  const f = outOf(`at_${Math.round(x)}_${Math.round(y)}${PT}.png`); savePNG(cv, f, 1, [13, 11, 10]); console.log(f, sec()); report();
} else {
  console.error('plan.mjs disc | cell <кольцо:сторона> | walk <сторона> | finds | at <x,y> [ШxВ]');
  process.exit(1);
}
