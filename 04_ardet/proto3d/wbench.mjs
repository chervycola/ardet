#!/usr/bin/env node
// Стенд W: фигура одна, настоящим рисовальщиком игры, на ровной земле у огня — лист видов за секунды, без сборки мира.
//   node proto3d/wbench.mjs <файл.png> [набор | JSON-список клеток] [ширина клетки, 320]
// Наборы: krug (вокруг, ночь и день), pozy (занятия), lico, nogi, beg (двенадцать фаз), dal (издали). Клетка — { pose, tk, az, d, h,
// pitch, phase, ph, k, far }: поза (каскад | нож | сидит | бег | спиной | встал), шаг мира, с какой стороны (градусы; 0 — лицом),
// расстояние, высота глаза, наклон взгляда, час (0,25 — день, 0,75 — ночь), фаза и сила бега, издали ли считать.
// Модули берутся прямо из папки (свой сервер на этой машине): правка в jester.js видна сразу.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [out, spec = 'krug', cw = '320'] = process.argv.slice(2);
if (!out) { console.error('куда снимать?'); process.exit(2); }
const BASE = { pose: 'каскад', tk: 600, az: 0, d: 74, h: 21, pitch: 0.06, phase: 0.75 }, SIDES = [0, 42, 90, 135, 180, 270], DAY = { phase: 0.25 };
const SETS = {
  krug: [...SIDES.map(az => ({ az })), ...SIDES.map(az => ({ az, ...DAY }))],
  pozy: [['каскад', 600], ['нож', 5200], ['сидит', 5200], ['бег', 600], ['спиной', 600], ['встал', 600]].flatMap(([pose, tk]) => [{ pose, tk, az: 20 }, { pose, tk, az: 95 }]),
  lico: [0, 45, 90].flatMap(az => [{ az, d: 25, h: 36, pitch: 0.08 }, { az, d: 25, h: 36, pitch: 0.08, ...DAY }]),
  nogi: [0, 45, 90, 180].map(az => ({ az, d: 32, h: 10, pitch: -0.05 })),
  beg: Array.from({ length: 12 }, (_, i) => ({ pose: 'бег', ph: i / 12 * Math.PI * 2, az: 90 })),
  dal: [120, 200, 340].flatMap(d => [{ d, az: 15 }, { d, az: 15, ...DAY }]),
};
const cells = (SETS[spec] || JSON.parse(spec)).map(c => ({ ...BASE, ...c }));
const ENTRY = `
import { createRenderer, shadowMatrices, V3, lowKey } from '/proto3d/render.js';
import { Mesh, C } from '/proto3d/mesh.js';
import * as MD from '/proto3d/models.js';
import { blueNoise } from '/proto3d/noise.js';
import { mediumOf, patternOf } from '/proto3d/seam.js';
import { inkTone, INK_STRIDE } from '/proto3d/inktone.js';
import { plateOf } from '/proto3d/plate.js';
import { skyAt, shadowAt } from '/src/world/sky.js';
import { lampGain } from '/proto3d/life.js';
window.__run = (cells, cw) => {
  const W = Math.max(640, cw * 2), H = Math.round(W * 1.12), ch = Math.round(cw * 1.12), cols = cells.length % 6 === 0 ? 6 : cells.length % 4 === 0 ? 4 : Math.min(6, cells.length), rows = Math.ceil(cells.length / cols);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const sheet = document.createElement('canvas'); sheet.width = cols * (cw + 4); sheet.height = rows * (ch + 18); const g2 = sheet.getContext('2d'); g2.fillStyle = '#0D0B0A'; g2.fillRect(0, 0, sheet.width, sheet.height); g2.font = '11px sans-serif';
  const R = createRenderer(cv), noiseTex = R.noiseTexture(blueNoise(64), 64); R.resize(W, H);
  const g = new Mesh(); for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) g.quad([i * 60, 0, j * 60 + 60], [i * 60 + 60, 0, j * 60 + 60], [i * 60 + 60, 0, j * 60], [i * 60, 0, j * 60], { tone: 0.42, code: C.GROUND, id: 251 }); R.setModel('ground', g.out());
  const fire = [-34, 0, 14], fm = new Mesh(); fm.push().move(fire[0], 0, fire[2]); MD.buildSmallFire(fm, 600); fm.pop(); R.setModel('fire', fm.out());
  const med = new Float32Array(16), pat = new Float32Array(8), ink = new Float32Array(2 * INK_STRIDE); med.set(mediumOf(0), 0); med.set(mediumOf(0), 8); { const p = patternOf(0, true); if (p) { pat.set(p, 0); pat.set(p, 4); } }
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, modes = { 'нож': 'балансирует нож', 'сидит': 'сидит у огня' }, tris = [];
  cells.forEach((c, n) => {
    const sim = MD.makeWSim(), m = new Mesh(); sim.jug.fire = [fire[0], 0, fire[2]]; sim.far = !!c.far || c.d > MD.FAR_W;
    if (modes[c.pose]) { const T0 = c.tk - (c.pose === 'нож' ? 330 : 700); MD.jugDrive(sim.jug, {}, t => (t < T0 ? 'каскад' : modes[c.pose]), c.tk); }
    if (c.pose === 'бег') sim.run = { k: c.k ?? 1, ph: c.ph ?? 0.6, stop: 0 };
    if (c.pose === 'спиной') { sim.run = { k: c.k ?? 0.4, ph: c.ph ?? 0.6, stop: 0 }; sim.way = -1; }
    if (c.pose === 'встал') sim.run = { k: 0, ph: 0, stop: 1 };
    MD.stepWSim(sim, c.tk, c.head || 0); MD.buildW(m, c.tk, c.head || 0, sim); tris.push(m.count); R.setModel('w', m.out(), { dynamic: true });
    const sk = skyAt(c.phase), sh = shadowAt(c.phase), dir = V3.norm([-sh.dx, 1, -sh.dy]), q = sk.sun ? ease(sk.sun.elev / 0.12) : sk.moon;
    const L = sk.sun ? { sun: 0.75 * q, amb: 0.3, moon: 0, haze: 0.12 * (1 - q), fogLum: 0.55 * (1 - q) + 0.03 * q, fogD: 2200 + 2800 * q, stars: 0, disc: Math.cos(0.035) } : { sun: 0.24 * q, amb: 0.3 - 0.19 * q, moon: q, haze: 0.12 * q, fogLum: 0.03, fogD: 2200 - 800 * q, stars: 0.16 * ease((q - 0.4) / 0.6), disc: Math.cos(0.03) };
    const a = c.az * Math.PI / 180, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), tanY = Math.tan(28 * Math.PI / 180), sm = shadowMatrices(dir, [0, 0, 0], 900, 7000), lights = new Float32Array(32), lk = new Float32Array(8); lights.set([fire[0], 9, fire[2], 215], 0); lk[0] = 1.25 * lampGain(L.sun, L.moon);
    const low = lowKey({ amb: L.amb, sun: L.sun }); inkTone(med, 0, pat, 0, low, ink, 0); inkTone(med, 8, pat, 4, low, ink, INK_STRIDE);
    R.frame({ eye: [Math.sin(a) * c.d, c.h, Math.cos(a) * c.d], right: [Math.cos(a), 0, -Math.sin(a)], up: [Math.sin(a) * sp, cp, Math.cos(a) * sp], fwd: [-Math.sin(a) * cp, sp, -Math.cos(a) * cp], tanX: tanY * W / H, tanY, near: 0.5, far: 9000,
      sunDir: dir, amb: L.amb, sun: L.sun, night: L.moon > 0.5, shadows: L.sun > 0.03, shadowMat: sm.mat, shadowVP: sm.VP, lights, lightsS: lights, lightK: lk, contourStep: 3.6, lines: true, noiseTex, mode: 1, edges: true, hatch: true,
      haze: L.haze, fogD: L.fogD, fogLum: L.fogLum, disc: L.disc, stars: L.stars, moonPhase: 0, moonInk: 0.8, moonCut: 1, fireZ: 1e9, rim: null, wake: [0, 0, 0, 0], plate: plateOf(0, 1), mis: [0, 0], scr: null, dry: [0, 0, 0, 0], tick: c.tk, glitch: 0, gclock: 0, seam: null, med, medLine: 1, dark: null, frost: 0,
      wind: [1, 0, 0.2, c.tk], gust: [0, 0, 0, 0], revealN: 0, reveal: new Float32Array(16), medP: pat, ink, flames: null, heat: 0, rot: null, sink: null });
    const x = (n % cols) * (cw + 4), y = Math.floor(n / cols) * (ch + 18); g2.imageSmoothingQuality = 'high'; g2.drawImage(cv, x, y + 16, cw, ch);
    g2.fillStyle = '#D9CFB8'; g2.fillText(c.pose + ' · ' + c.az + '° · ' + c.d + (c.phase === 0.25 ? ' · день' : c.phase === 0.75 ? ' · ночь' : ' · ' + c.phase), x + 3, y + 12);
  });
  return { png: sheet.toDataURL('image/png'), tris, gl: R.gl.getError() };
};
window.__ready = true;`;
const srv = createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]), js = { 'content-type': 'text/javascript; charset=utf-8' };
  if (u === '/') { a.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return a.end('<!doctype html><meta charset=utf-8><script type="module" src="/__стенд.mjs"></script>'); }
  if (u === '/__стенд.mjs') { a.writeHead(200, js); return a.end(ENTRY); }
  const f = resolve(ROOT, '.' + u); if (!f.startsWith(ROOT + '/') || !/\.m?js$/.test(f) || !existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, js); a.end(readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const t0 = Date.now(), b = await chromium.launch(), p = await b.newPage(), errs = [];
p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 400)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
let r = null; try { await p.waitForFunction(() => window.__ready, null, { timeout: 20000 }); r = await p.evaluate(([c, w]) => window.__run(c, w), [cells, +cw]); } catch (e) { errs.push(String(e.message).slice(0, 600)); }
await b.close(); srv.close();
if (r) writeFileSync(resolve(out), Buffer.from(r.png.slice(r.png.indexOf(',') + 1), 'base64'));
console.log(JSON.stringify({ с: (Date.now() - t0) / 1000, видов: cells.length, граней: r && [Math.min(...r.tris), Math.max(...r.tris)], gl: r && r.gl, errs }));
process.exit(r && !errs.length ? 0 : 1);
