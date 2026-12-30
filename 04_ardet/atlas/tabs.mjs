// все вкладки атласа живьём, на столе и в размере телефона: node atlas/tabs.mjs — перед каждой выкладкой атласа.
// Сборка (build.mjs) страницу не открывает: 30.12 вкладка «Письма» собиралась без ошибок и падала при первом нажатии
import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/x.js')('playwright'); }
const page = 'file://' + join(dirname(fileURLToPath(import.meta.url)), 'index.html'), br = await pw.chromium.launch(), bad = [];
for (const [name, width, height] of [['стол', 1280, 900], ['телефон', 390, 844]]) {
  const p = await br.newPage({ viewport: { width, height } }); p.on('pageerror', e => bad.push(`${name}: ${e.message}`)); await p.goto(page); await p.waitForTimeout(900);
  for (const id of await p.$$eval('[role=tab]', L => L.map(b => b.id))) {
    await p.evaluate(i => document.getElementById(i).click(), id); await p.waitForTimeout(250);
    const r = await p.evaluate(() => ({ words: document.body.innerText.length, wide: document.documentElement.scrollWidth > innerWidth + 1, img: [...document.images].filter(i => i.complete && !i.naturalWidth && i.src).map(i => i.src.split('/').slice(-2).join('/')) }));
    if (r.words < 400) bad.push(`${name}, ${id}: пусто`); if (r.wide) bad.push(`${name}, ${id}: шире окна`); if (r.img.length) bad.push(`${name}, ${id}: нет картинок ${r.img.slice(0, 3)}`);
  }
  await p.close();
}
await br.close(); console.log(bad.length ? '✗ ' + bad.join('\n✗ ') : '✓ все вкладки открываются'); process.exit(bad.length ? 1 : 0);
