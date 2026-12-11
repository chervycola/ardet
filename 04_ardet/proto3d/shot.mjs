#!/usr/bin/env node
// Снимок пробы в объёме: открывает build/proto3d-preview.html в Chromium без окна, ждёт первого кадра, снимает.
//   node proto3d/shot.mjs <файл.png> ["x=12705&y=12700&yaw=0&phase=0.40&mode=0"] [1280x720] [dpr]
// Адресные флаги — в proto3d/main.js. Игру и её харнесс не трогает. Объёмная графика здесь программная
// (без видеокарты): кадр тот же, скорость — нет; о плавности по этому снимку судить нельзя.
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const [out, query = '', size = '1280x720', dpr = '1'] = process.argv.slice(2);
if (!out) { console.error('куда снимать?'); process.exit(2); }
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +dpr });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(String(e.message || e)));
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
const t0 = Date.now();
await p.goto(pathToFileURL(resolve(here, '../build/proto3d-preview.html')).href + (query ? '?' + query : ''));
let state = null;
for (let i = 0; i < 240; i++) {
  state = await p.evaluate(() => window.__p3 ? { ready: !!window.__p3.ready, error: window.__p3.error || null, cards: window.__p3.cards, things: window.__p3.things, atlas: window.__p3.atlasSize, failed: (window.__p3.failed || []).length, load: (document.getElementById('p3load') || {}).textContent } : null);
  if (state && (state.ready || state.error)) break;
  await p.waitForTimeout(500);
}
const ms = Date.now() - t0;
if (state && state.ready) { await p.waitForTimeout(600); await p.screenshot({ path: resolve(out) }); }
console.log(JSON.stringify({ ms, ...state, errs: errs.slice(0, 8) }));
await b.close();
process.exit(state && state.ready ? 0 : 1);
