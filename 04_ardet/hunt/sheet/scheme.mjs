#!/usr/bin/env node
// СХЕМА ДИСКА — быстрый план: кольца, швы сторон, дороги, река, дуги, озеро, горы, каньоны, места,
// постройки, приметы, деревья. Без рисунков вещей: считается за секунды при любой ширине колец.
//   node hunt/sheet/scheme.mjs [--scale 20] [--out файл] [--rings 3] [--no-trees]
// --rings — множитель ширины колец (ARDET_RINGS), чтобы сравнить варианты на одном листе размера.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
if (arg('--rings', '')) process.env.ARDET_RINGS = arg('--rings', '');
const { makeCanvas, savePNG } = await import('./raster.mjs');
const { drawText, textWidth } = await import('./font.mjs');
const { imp } = await import('./env.mjs');
const W = await import('./world.mjs');
const { D, A, R, F, LM, FD, locations, landmarks } = W;
const LK = await imp('world/lake.js'), LF = await imp('world/landforms.js');
const here = dirname(fileURLToPath(import.meta.url));
const k = +arg('--scale', Math.max(6, Math.round(D.WORLD_W / 1280)));
const out = makeCanvas(Math.ceil(D.WORLD_W / k), Math.ceil(D.WORLD_H / k)), g = out.getContext('2d');
const t0 = Date.now();
const px = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x / k), Math.round(y / k), w, h); };
// земля: кольца двумя тонами, огонь, пустыня за ним, городок; горы светлее по высоте; вода
const BAND = ['#1d1b17', '#262319'], FIRE = '#5a2218', EDGE = '#141210', TOWN = '#34302a', WATER = '#3f5560', ISLE = '#4a4636';
for (let j = 0; j < out.height; j++) for (let i = 0; i < out.width; i++) {
  const x = (i + 0.5) * k, y = (j + 0.5) * k, n = D.ringAt(x, y);
  let col = n === 0 ? TOWN : n <= D.RINGS ? BAND[n % 2] : n === D.RINGS + 1 ? FIRE : EDGE;
  if (n >= 1 && n <= D.RINGS) {
    let h = 0; for (const m of LF.MASSIFS) if (Math.abs(x - m.cx) < m.rx * 1.15 && Math.abs(y - m.cy) < m.ry * 1.15) h = Math.max(h, LF.massifH(m, x, y));
    if (h > 4) { const t = Math.min(1, h / 150), v = Math.round(52 + 90 * t); col = `rgb(${v},${v - 6},${v - 18})`; }
    const wv = LK.waterAt(x, y);
    if (wv === 1 || wv === 2) col = WATER; else if (wv === 3) col = ISLE;
    for (const c of LF.CANYONS) if (x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && LF.canyonC(c, x, y) > 0) col = '#000000';
  }
  g.fillStyle = col; g.fillRect(i, j, 1, 1);
}
// швы сторон: точка — где сторона меняется
for (let j = 0; j < out.height; j += 1) for (let i = 0; i < out.width; i += 1) {
  const x = (i + 0.5) * k, y = (j + 0.5) * k, n = D.ringAt(x, y);
  if (n < 1 || n > D.RINGS || (i + j) % 3) continue;
  if (R.sideAt(x, y) !== R.sideAt(x + k, y) || R.sideAt(x, y) !== R.sideAt(x, y + k)) { g.fillStyle = '#6b6658'; g.fillRect(i, j, 1, 1); }
}
if (!argv.includes('--no-trees')) for (const t of F.flora) px(t.x, t.gy, t.town ? '#3a3a30' : '#3D6A3A');
for (const f of FD.fields || []) px(f.x0 ?? f.x ?? 0, f.y0 ?? f.y ?? 0, '#6a5a2a', 2, 1);
// линии: дорога — кость, дуга — пепел, река — вода, линия неба — не рисую (идёт вдоль дороги)
const LCOL = { road: '#D9CFB8', arc: '#8A8D8F', river: '#6fa0b8', way: '#7a6a4a' };
for (const L of A.lines) {
  const col = L.town ? '#7a7466' : LCOL[L.kind];
  if (!col) continue;
  for (let i = 0; i < L.pts.length - 1; i++) {
    const a = L.pts[i], b = L.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / k));
    if (!a.st) continue;
    for (let s = 0; s <= n; s++) px(a.x + (b.x - a.x) * s / n, a.y + (b.y - a.y) * s / n, col, L.kind === 'road' && !L.town ? 2 : 1, L.kind === 'road' && !L.town ? 2 : 1);
  }
}
for (const B of LK.BROOKS) for (const p of B.line) px(p.x, p.y, '#6fa0b8');
for (const b of A.bridges) px(b.x, b.y, '#ffffff', 2, 2);
for (const l of landmarks) px(l.x, l.gy, '#8A8D8F', 2, 2);
const builds = locations.filter(l => l.archDraw), places = locations.filter(l => !l.archDraw && Number.isFinite(l.x));
for (const l of places) px(l.x + l.w / 2, l.y + l.h, '#D9CFB8', 2, 2);
for (const l of builds) { g.fillStyle = '#C23B2B'; g.fillRect(Math.round((l.archX - l.w / 2) / k), Math.round((l.archGy - l.h) / k), Math.max(3, Math.round(l.w / k)), Math.max(3, Math.round(l.h / k))); }
// подписи
const tag = (s, x, y, col = '#D9CFB8', q = 1) => { g.fillStyle = 'rgba(13,11,10,0.78)'; g.fillRect(x - 2, y - 2, textWidth(s, q) + 4, 7 * q + 4); drawText(g, s, x, y, col, q); };
for (let n = 1; n <= D.RINGS; n++) { const p = D.trailPoint('south', D.ringD(n, 100)); tag(String(n), Math.round(p.x / k) + 6, Math.round(p.y / k) - 3, '#D9CFB8', 2); }
const FW = 640, FH = 360;
g.fillStyle = '#D9CFB8'; g.fillRect(10, 10, Math.round(FW / k), 1); g.fillRect(10, 10 + Math.round(FH / k), Math.round(FW / k), 1); g.fillRect(10, 10, 1, Math.round(FH / k)); g.fillRect(10 + Math.round(FW / k), 10, 1, Math.round(FH / k) + 1);
tag('кадр 640×360', 10, 16 + Math.round(FH / k));
const walk = Math.round(D.RINGS_D / 102);
tag(`кольца ×${D.RING_K}: ${D.RING_WS.join(' ')} · от городка до огня ${D.RINGS_D} точек, ${walk} с шагом · мир ${D.WORLD_W}×${D.WORLD_H} · 1:${k}`, 10, out.height - 26);
tag(`мест ${places.length} · построек ${builds.length} · примет ${landmarks.length} · деревьев ${F.flora.length} · красное — постройка, светлая точка — место, серая — примета, зелёное — дерево`, 10, out.height - 13);
const f = resolve(arg('--out', resolve(here, '../../hunt-runs/sheet', `scheme_k${D.RING_K}.png`)));
mkdirSync(dirname(f), { recursive: true });
savePNG(out, f, 1, [13, 11, 10]);
console.log(f, `${out.width}×${out.height} · ${((Date.now() - t0) / 1000).toFixed(1)} с`);
