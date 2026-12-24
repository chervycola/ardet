#!/usr/bin/env node
// Стенд форм: любая постройка или обломок настоящим рисовальщиком игры, на ровной земле, рядом странник для меры (24 ед.) — лист видов
// за секунды, без сборки проб. Модули берутся прямо из папки: правка видна сразу.
//   node proto3d/formbench.mjs <файл.png> <модуль.js>#<имя> [виды] [ширина клетки, 480] [доводы сборщика JSON]
//   <имя> — экспорт-сборщик (m, g, opt) либо id строки таблицы, которую вывозит модуль (строка [id, сборщик, мера, …]: мера берётся из неё)
// Целая вещь строки (o.whole.build) — вместе с грудой: { "whole": true } в виде или в доводах. Виды: krug (четыре стороны ночью и две днём, по умолчанию), noch, den или JSON-список { az, d, h, pitch, phase, x, z, opt }: с какой стороны
// (градусы; 0 — лицом, с юга), расстояние, высота глаза, наклон, час (0,25 — день, 0,75 — ночь), куда смотреть (x, z — в единицах мира), opt —
// свои доводы сборщика (например, { "whole": true } — целая вещь на месте). Доводы по умолчанию — пятым.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [out, what, spec = 'krug', cw = '480', optJson = '{}'] = process.argv.slice(2);
if (!out || !what || !what.includes('#')) { console.error('node proto3d/formbench.mjs <файл.png> <модуль.js>#<имя> [виды] [ширина] [доводы]'); process.exit(2); }
const [mod, name] = what.split('#'), D = { phase: 0.25 };
const SETS = { krug: [{ az: 20 }, { az: 110 }, { az: 200 }, { az: 290 }, { az: 20, ...D }, { az: 200, ...D }], noch: [0, 60, 120, 180, 240, 300].map(az => ({ az })), den: [0, 60, 120, 180, 240, 300].map(az => ({ az, ...D })) };
const cells = SETS[spec] || JSON.parse(spec);
const ENTRY = `
import { createRenderer, shadowMatrices, V3, lowKey } from '/proto3d/render.js';
import { Mesh, C } from '/proto3d/mesh.js';
import * as MOD from '/proto3d/${mod}';
import { blueNoise } from '/proto3d/noise.js';
import { mediumOf, patternOf } from '/proto3d/seam.js';
import { inkTone, INK_STRIDE } from '/proto3d/inktone.js';
import { plateOf } from '/proto3d/plate.js';
import { skyAt, shadowAt } from '/src/world/sky.js';
const NAME = ${JSON.stringify(name)}, OPT = ${optJson};
const rowOf = () => { for (const v of Object.values(MOD)) if (Array.isArray(v)) for (const r of v) if (Array.isArray(r) && r[0] === NAME && typeof r[1] === 'function') return r; return null; };
window.__run = (cells, cw) => {
  const row = rowOf(), fn = row ? row[1] : MOD[NAME], K = row ? row[2] : 1; if (typeof fn !== 'function') throw new Error('нет сборщика ' + NAME);
  const W = Math.max(960, cw * 2), H = Math.round(W * 0.5625), ch = Math.round(cw * 0.5625), cols = Math.min(cells.length, 2), rows = Math.ceil(cells.length / cols);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const sheet = document.createElement('canvas'); sheet.width = cols * (cw + 4); sheet.height = rows * (ch + 18); const g2 = sheet.getContext('2d'); g2.fillStyle = '#222'; g2.fillRect(0, 0, sheet.width, sheet.height); g2.font = '12px sans-serif';
  const R = createRenderer(cv), noiseTex = R.noiseTexture(blueNoise(64), 64); R.resize(W, H);
  const g = new Mesh(); for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) g.quad([i * 90, 0, j * 90 + 90], [i * 90 + 90, 0, j * 90 + 90], [i * 90 + 90, 0, j * 90], [i * 90, 0, j * 90], { tone: 0.42, code: C.GROUND, id: 251 }); R.setModel('ground', g.out());
  const med = new Float32Array(16), pat = new Float32Array(8), ink = new Float32Array(2 * INK_STRIDE); med.set(mediumOf(0), 0); med.set(mediumOf(0), 8); { const p = patternOf(0, true); if (p) { pat.set(p, 0); pat.set(p, 4); } }
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, tris = [], bad = []; let box = null;
  cells.forEach((c0, n) => {
    const m = new Mesh(), ground = Object.assign(() => 0, { tone: 0.42 }), o = { ...OPT, ...(c0.opt || {}) }; m.scale(K); fn(m, ground, o); if ((c0.whole ?? OPT.whole) && row && row[6] && row[6].whole && row[6].whole.build) { row[6].whole.build(m, ground); if (row[6].whole.live) row[6].whole.live(m, c0.tk ?? 600, ground); } tris.push(m.count);
    const P = m.p, b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; let nan = 0; for (let i = 0; i < P.length; i++) { if (!Number.isFinite(P[i])) nan++; const k = i % 3 * 2; b[k] = Math.min(b[k], P[i]); b[k + 1] = Math.max(b[k + 1], P[i]); } box = b.map(v => +v.toFixed(1)); if (nan) bad.push('NaN × ' + nan);
    for (let i = 3; i < m.a.length; i += 4) if (m.a[i - 3] < 0 || m.a[i - 3] > 1.01) { bad.push('тон вне 0…1: ' + m.a[i - 3].toFixed(2)); break; }
    const size = Math.max(b[1] - b[0], (b[3] - Math.max(0, b[2])) * 1.5, b[5] - b[4]), c = { az: 0, d: Math.max(60, size * 1.15), h: 21, phase: 0.75, x: (b[0] + b[1]) / 2, z: (b[4] + b[5]) / 2, ...c0 };
    if (c.pitch === undefined) c.pitch = Math.atan2(Math.max(0, b[3] * 0.42 - c.h), c.d);
    // странник — столбиком: туловище и голова, 24 единицы
    const a = c.az * Math.PI / 180, right = [Math.cos(a), 0, -Math.sin(a)], man = new Mesh(), mx = c.x + right[0] * size * 0.42 + Math.sin(a) * size * 0.4, mz = c.z + right[2] * size * 0.42 + Math.cos(a) * size * 0.4;
    if (c.man !== false) { man.push().move(mx, 0, mz); man.taper(-3, -2, 3, 2, 0, -2.4, -1.6, 2.4, 1.6, 18.5, { tone: 0.3 }); man.box(-1.8, 18.8, -1.8, 1.8, 24, 1.8, { tone: 0.8 }); man.pop(); } else man.tri([0, -50, 0], [0, -50, 0.1], [0.1, -50, 0], { tone: 0 });
    R.setModel('form', m.out(), { dynamic: true }); R.setModel('man', man.out(), { dynamic: true });
    const sk = skyAt(c.phase), sh = shadowAt(c.phase), dir = V3.norm([-sh.dx, 1, -sh.dy]), q = sk.sun ? ease(sk.sun.elev / 0.12) : sk.moon;
    const L = sk.sun ? { sun: 0.75 * q, amb: 0.3, moon: 0, haze: 0.12 * (1 - q), fogLum: 0.55 * (1 - q) + 0.03 * q, fogD: 2200 + 2800 * q, stars: 0, disc: Math.cos(0.035) } : { sun: 0.24 * q, amb: 0.3 - 0.19 * q, moon: q, haze: 0.12 * q, fogLum: 0.03, fogD: 2200 - 800 * q, stars: 0.16 * ease((q - 0.4) / 0.6), disc: Math.cos(0.03) };
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), tanY = Math.tan(29 * Math.PI / 180), sm = shadowMatrices(dir, [c.x, 0, c.z], 900, 7000), lights = new Float32Array(32), lk = new Float32Array(8);
    if (c.fire) { lights.set([c.fire[0], 9, c.fire[1], 215], 0); lk[0] = 1.25; }
    const low = lowKey({ amb: L.amb, sun: L.sun }); inkTone(med, 0, pat, 0, low, ink, 0); inkTone(med, 8, pat, 4, low, ink, INK_STRIDE);
    R.frame({ eye: [c.x + Math.sin(a) * c.d, c.h, c.z + Math.cos(a) * c.d], right: [Math.cos(a), 0, -Math.sin(a)], up: [Math.sin(a) * sp, cp, Math.cos(a) * sp], fwd: [-Math.sin(a) * cp, sp, -Math.cos(a) * cp], tanX: tanY * W / H, tanY, near: 1, far: 20000,
      sunDir: dir, amb: L.amb, sun: L.sun, night: L.moon > 0.5, shadows: L.sun > 0.03, shadowMat: sm.mat, shadowVP: sm.VP, lights, lightsS: lights, lightK: lk, contourStep: 3.6, lines: true, noiseTex, mode: 1, edges: true, hatch: true,
      haze: L.haze, fogD: L.fogD, fogLum: L.fogLum, disc: L.disc, stars: L.stars, moonPhase: 0, moonInk: 0.8, moonCut: 1, fireZ: 1e9, rim: null, wake: [0, 0, 0, 0], plate: plateOf(0, 1), mis: [0, 0], scr: null, dry: [0, 0, 0, 0], tick: 600, glitch: 0, gclock: 0, seam: null, med, medLine: 1, dark: null, frost: 0,
      wind: [1, 0, 0.2, 600], gust: [0, 0, 0, 0], revealN: 0, reveal: new Float32Array(16), medP: pat, ink, flames: null, heat: 0, rot: null, sink: null });
    const x = (n % cols) * (cw + 4), y = Math.floor(n / cols) * (ch + 18); g2.imageSmoothingQuality = 'high'; g2.drawImage(cv, x, y + 16, cw, ch);
    g2.fillStyle = '#D9CFB8'; g2.fillText(NAME + ' · ' + c.az + '° · ' + Math.round(c.d) + ' ед.' + (c.phase === 0.25 ? ' · день' : c.phase === 0.75 ? ' · ночь' : ' · ' + c.phase) + (c0.opt ? ' · ' + JSON.stringify(c0.opt) : ''), x + 3, y + 12);
  });
  return { png: sheet.toDataURL('image/png'), tris, box, bad: [...new Set(bad)], gl: R.gl.getError() };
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
console.log(JSON.stringify({ с: (Date.now() - t0) / 1000, видов: cells.length, граней: r && [Math.min(...r.tris), Math.max(...r.tris)], рамка: r && { x: [r.box[0], r.box[1]], y: [r.box[2], r.box[3]], z: [r.box[4], r.box[5]] }, плохо: r && r.bad, gl: r && r.gl, errs }));
process.exit(r && !errs.length && !r.bad.length ? 0 : 1);
