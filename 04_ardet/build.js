#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════
// Сборка ardet. С 12.12 игра — в объёме (слова автора: «теперь будем переходить полностью на 3д версию игры»,
// «клади всё на гитхаб», «оставь старую версию в отдельной папке»): имена index.html и mobile.html — она,
// прежняя игра лежит в своей папке build/2d/. Эти страницы идут в git; из них site.js собирает папку сайта.
// Бандлер: esbuild, если установлен; иначе tsc (--module system)
// + вшитый SystemJS-загрузчик из src/vendor (11 КБ).
//   node build.js           — прежняя игра (src/main.js): build/2d/index.html, build/2d/mobile.html (то же с флагом
//   телефона), build/2d/ardet.html (историческое имя). В git идут.
//   node build.js --ardet3d — игра в объёме: мир пробы (proto3d/main.js) с оболочкой игры (proto3d/shell.js) —
//   заглавная, музыка. build/index.html и build/mobile.html — страница для сайта (одна на оба имени: палец она
//   узнаёт сама): полный документ с шапкой игры, без строки записок. В git идут. Заодно — лист для площадки:
//   build/ardet3d.html (со связью с канцелярией) и build/ardet3d-preview.html (он же в обёртке площадки
//   с подставными проводами). В git не идут.
//   node build.js --liaison — прежняя игра и рабочая версия для автора (src/ui/liaison.js): build/liaison.html —
//   лист для площадки рядом с разговором (без своих <html>/<head>/<body>: площадка заворачивает сама),
//   build/liaison-preview.html — тот же лист в обёртке площадки с подставными проводами
//   (hunt/liaison-mock.js) для проверки харнессом. В git не идут.
//   node build.js --proto3d — только проба в объёме (proto3d/main.js): build/proto3d.html — лист для площадки,
//   build/proto3d-preview.html — он же в обёртке площадки, для проверки. В git не идут.
//   Всё для сайта разом: npm run site (обе игры и папка site/ — weave/DEPLOY.md).
// ═══════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const TEMPLATE = fs.readFileSync('src/template.html', 'utf8');
const PROD = process.argv.includes('--prod');
const LIAISON = process.argv.includes('--liaison');
const PROTO3D = process.argv.includes('--proto3d');
const ARDET3D = process.argv.includes('--ardet3d');

// Copy src/assets/** → build/assets/** recursively (media only).
function copyAssets(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  let copied = 0;
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) {
      fs.mkdirSync(d, { recursive: true });
      copied += copyAssets(s, d);
    } else if (/\.(png|jpe?g|webp|gif|svg|wav|mp3|ogg)$/i.test(ent.name)) {
      fs.mkdirSync(dstDir, { recursive: true });
      fs.copyFileSync(s, d);
      copied++;
    }
  }
  return copied;
}

async function bundleWithEsbuild(entry = 'src/main.js') {
  const esbuild = require('esbuild');
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    minify: PROD,
    format: 'iife',
    target: 'es2020',
    write: false,
    loader: { '.css': 'text' },
  });
  return result.outputFiles[0].text;
}

// entry — вход; name — имя входного модуля в бандле (путь от общего корня файлов, без .js);
// start — чем запустить (по умолчанию сразу)
function bundleWithTsc(entry = 'src/main.js', name = 'main', start = n => `System.import("${n}");`) {
  const out = path.join(os.tmpdir(), `ardet-system-bundle-${name.replace(/\W/g, '_')}.js`);
  const args = [
    '--allowJs', '--checkJs', 'false',
    '--module', 'system', '--target', 'es2020',
    '--moduleResolution', 'node', '--skipLibCheck',
    '--outFile', out, entry,
  ];
  const candidates = [
    path.join(__dirname, 'node_modules', 'typescript', 'bin', 'tsc'),
    '/opt/node22/lib/node_modules/typescript/bin/tsc',
  ];
  const tsc = candidates.find(fs.existsSync);
  if (!tsc) throw new Error('нет ни esbuild, ни typescript');
  try {
    execFileSync(process.execPath, [tsc, ...args], { stdio: 'pipe' });
  } catch (e) {
    // tsc может выйти с ненулевым кодом из-за deprecation-ворнингов,
    // при этом файл собран; настоящая ошибка — если файла нет/пустой.
    if (!fs.existsSync(out) || fs.statSync(out).size === 0) {
      console.error(String(e.stdout || e.message));
      throw e;
    }
  }
  const sys = fs.readFileSync('src/vendor/systemjs.min.js', 'utf8');
  const named = fs.readFileSync('src/vendor/named-register.min.js', 'utf8');
  const bundle = fs.readFileSync(out, 'utf8');
  fs.unlinkSync(out);
  return `${sys}\n${named}\n${bundle}\n${start(name)}`;
}

function buildStamp() {
  try {
    const h = require('child_process').execSync('git rev-parse --short HEAD').toString().trim();
    const d = new Date().toISOString().slice(0, 10);
    return `${h} · ${d}`;
  } catch (e) { return 'без оттиска'; }
}

// размеры картин в байтах — сверка на хостинге: дошёл ли файл целым (заглавная пишет к оттиску)
function assetSizes() {
  const out = {};
  (function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(png|jpe?g|webp)$/i.test(ent.name)) out[p.split(path.sep).join('/')] = fs.statSync(p).size;
    }
  })('assets');
  return out;
}

function renderHtml(js, flags) {
  const stamp = buildStamp();
  flags = `window.ARDET_BUILD='${stamp}';console.log('[оттиск]', '${stamp}');\n// порог. вход со стороны холста. освещение не предусмотрено.\nwindow.ARDET_SIZES=${JSON.stringify(assetSizes())};` + flags;
  const css = fs.readFileSync('src/style.css', 'utf8');
  const audio = fs.readFileSync('src/audio/ardet-tracks.js', 'utf8')
    .replace(/<\/script>/gi, '<\\/script>');
  const html = TEMPLATE
    .replace('/* __CSS__ */', () => css)
    .replace('/* __FLAGS__ */', () => flags)
    .replace('/* __AUDIO__ */', () => audio)
    .replace('/* __JS__ */', () => js);
  return withOpis(html);
}

// ── рабочая версия для автора: лист площадки ──
// Площадка заворачивает лист в свой <html><head><body>, адресных флагов не пропускает (вместо них — window.ARDET_*),
// чужих адресов, кроме шрифтов, не пускает (сеть странников выключена), файлы рядом берёт из assets/.
function renderLiaison(js) {
  const stamp = buildStamp();
  const flags = `window.ARDET_BUILD='${stamp}';window.ARDET_SIZES=${JSON.stringify(assetSizes())};`
    + `window.ARDET_LIAISON=1;window.ARDET_NET='off';window.ARDET_BUILT_AT=${Date.now()};`;
  const css = fs.readFileSync('src/style.css', 'utf8');
  const audio = fs.readFileSync('src/audio/ardet-tracks.js', 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const font = (TEMPLATE.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/) || [''])[0];
  const body = TEMPLATE.slice(TEMPLATE.indexOf('<body>') + 6, TEMPLATE.indexOf('</body>'))
    .replace(/<noscript>[\s\S]*?<\/noscript>\s*/, '');
  return `<title>Ardet интерактивная версия</title>\n${font}\n<style>/* __CSS__ */\n:root{color-scheme:dark}</style>\n${body}`
    .replace('/* __CSS__ */', () => css)
    .replace('/* __FLAGS__ */', () => flags)
    .replace('/* __AUDIO__ */', () => audio)
    .replace('/* __JS__ */', () => js);
}
// обёртка площадки для проверки: её скелет и подставные провода (window.claude) перед листом
function liaisonPreview(page) {
  const mock = fs.readFileSync('hunt/liaison-mock.js', 'utf8').replace(/<\/script>/gi, '<\\/script>');
  return '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
    + 'img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
    + `<script>${mock}</script>${page}</body></html>`;
}

// ── проба в объёме: отдельный лист (proto3d/page.html), игра в него не входит — только её мир ──
// Сборка мира идёт несколько секунд без передышки: запуск — после первого кадра, чтобы строка «собираю» успела показаться.
const skeleton = page => '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
  + 'img{max-width:100%}[hidden]{display:none!important}</style></head><body>' + page + '</body></html>';
async function bundleProto3d() {
  let js, bundler;
  const later = body => `requestAnimationFrame(function(){setTimeout(function(){${body}},30);});`;
  try { js = later(await bundleWithEsbuild('proto3d/main.js')); bundler = 'esbuild'; }
  catch (e) { js = bundleWithTsc('proto3d/main.js', 'proto3d/main', n => later(`System.import("${n}");`)); bundler = 'tsc+systemjs'; }
  const lb = js.match(/.{0,40}\(\?<[=!].{0,20}/);
  if (lb) { console.error('✗ в бандле пробы lookbehind: …' + lb[0] + '…'); process.exit(1); }
  return { js: js.replace(/<\/script>/gi, '<\\/script>'), bundler };
}
// лист пробы: места оболочки игры пусты
const bareProto = page => page.replace('/* __SHELL_CSS__ */', '').replace(/\s*<!-- __SHELL_IN__ -->/, '').replace(/<!-- __SHELL_BODY__ -->\n/, '').replace(/<!-- __SHELL_SCRIPTS__ -->\n/, '');
async function buildProto3d() {
  const { js, bundler } = await bundleProto3d();
  const page = bareProto(fs.readFileSync('proto3d/page.html', 'utf8')).replace('/* __JS__ */', () => js);
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync('build/proto3d.html', page);
  fs.writeFileSync('build/proto3d-preview.html', skeleton(page));
  console.log(`✓ build/proto3d.html (${Math.round(Buffer.byteLength(page) / 1024)} KB, ${bundler}) + proto3d-preview.html — проба в объёме`);
}

// ── игра в объёме: лист пробы с оболочкой игры (proto3d/shell.js) ──
// Заглавная — разметкой и стилями игры (src/template.html, src/style.css): берутся оттуда, не переписываются.
// Музыка — тем же модулем, что у игры, отдельным тегом до бандла. Связь — флагом ARDET_LIAISON (ui/liaison.js).
function titleCss() {
  const css = fs.readFileSync('src/style.css', 'utf8');
  const end = '@media (prefers-reduced-motion: reduce) { #entry-canvas, #entry-glitch, #entry-btn { transition: none; } }';
  const a = css.indexOf('\n#entry {'), b = css.indexOf(end, a), stamp = css.match(/#build-stamp\{[^}]*\}/);
  if (a < 0 || b < 0 || !stamp) throw new Error('в src/style.css не найдены стили заглавной');
  return ":root{--font-pixel:'Press Start 2P',monospace}\n" + css.slice(a + 1, b + end.length) + '\n' + stamp[0]
    + '\n#entry{touch-action:manipulation}\n@keyframes dispatchCaret{50%{opacity:0}}';
}
// ранний FALL IN (У5 прогонов 21.12): кнопку видно с первого кадра, а слушает её заглавная (ui/title.js) лишь когда встанет бандл —
// через 3–8 с; нажатие в этом окне терялось. Этот скрипт стоит сразу за разметкой заглавной: помнит нажатие (window.__fallIn),
// держит кнопку нажатой (.on), жест отдаёт звуку и полному экрану, как вход (proto3d/shell.js go); initShell его снимает и входит
const EARLY_GO = "(function(){var b=document.getElementById('entry-btn');if(!b)return;"
  + "function go(){if(window.__fallIn)return;window.__fallIn=true;b.classList.add('on');"
  + "try{if(window.ArdetAudio)window.ArdetAudio.unlock();if(window.ArdetFS&&('ontouchstart' in window||(navigator.maxTouchPoints||0)>0))window.ArdetFS.enter();}catch(e){}}"
  + "function key(e){var k=(e.key||'').toLowerCase();if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||(k!=='enter'&&k!==' '&&k!=='e'&&k!=='\u0443'))return;e.preventDefault();go();}"
  + "b.addEventListener('click',go);document.addEventListener('keydown',key);"
  + "window.__fallInOff=function(){b.removeEventListener('click',go);document.removeEventListener('keydown',key);};})();";
function renderArdet3d(js, site = false) {
  const stamp = buildStamp();
  const entry = (TEMPLATE.match(/<div id="entry">[\s\S]*?<div id="build-stamp"><\/div><\/div>/) || [''])[0];
  const font = (TEMPLATE.match(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/) || [''])[0];
  if (!entry || !font) throw new Error('в src/template.html не найдена заглавная или шрифты');
  // лист площадки: связь с канцелярией и музыка строго рядом с листом. Сайт: проводов площадки нет — строки записок нет;
  // музыку и картины страница ищет как игра (assets/ рядом, затем ../assets/); кнопки пробы — по ?dev (ARDET_SITE)
  // ярлык ♫ — с полями выреза экрана (прогоны UX 21.12, У9: лёжа он вставал под вырез); ARDET_RADIO_* читает src/audio/ardet-tracks.js
  const flags = `window.ARDET_BUILD='${stamp}';window.ARDET_SIZES=${JSON.stringify(assetSizes())};window.ARDET_3D=1;`
    + (site ? `window.ARDET_SITE=1;console.log('[оттиск]', '${stamp}');`
      : `window.ARDET_LIAISON=1;window.ARDET_BUILT_AT=${Date.now()};window.ARDET_MUSIC_BASE='assets/music/';`)
    + `window.ARDET_RADIO_TOP='calc(12px + env(safe-area-inset-top, 0px))';window.ARDET_RADIO_RIGHT='calc(12px + env(safe-area-inset-right, 0px))';`;
  const audio = fs.readFileSync('src/audio/ardet-tracks.js', 'utf8').replace(/<\/script>/gi, '<\\/script>');
  let page = fs.readFileSync('proto3d/page.html', 'utf8');
  const swap = (re, to) => { if (!re.test(page)) throw new Error('в proto3d/page.html нет места: ' + re); page = page.replace(re, () => to); };
  swap(/<title>[^<]*<\/title>/, '<title>Ardet 3D</title>');
  swap(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Игра ardet в объёме: заглавная с картиной и кнопкой FALL IN, пробуждение в доме, прогулка от первого лица по городку и кольцам эпох. Картинка в две краски с растром, тёплые огни сплошным пятном. Музыка — ярлык ♫. Клавиша Ё — записка в канцелярию с местом и кадром.">');
  swap(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, font);
  swap(/\/\* __SHELL_CSS__ \*\//, titleCss());
  swap(/<!-- __SHELL_IN__ -->/, '<button id="p3bMore" type="button" title="Кнопки пробы — клавиша 0" aria-label="кнопки пробы">⋯</button><div id="p3live" aria-live="polite"></div>');
  swap(/<!-- __SHELL_BODY__ -->/, entry);
  swap(/<!-- __SHELL_SCRIPTS__ -->/, `<script>${flags}</script>\n<script>${EARLY_GO}</script>\n<script>${audio}</script>`);
  if (!site) return page.replace('/* __JS__ */', () => js);
  // сайт: лист — полным документом. Шапка — шаблона игры (название, опись-описание, значки, предзагрузка заглавной, шрифты),
  // дверь <noscript> в /walk/ — её же; сброс стилей, который листу даёт площадка, страница несёт сама
  const headEnd = TEMPLATE.indexOf('<style>/* __CSS__ */</style>');
  const noscript = (TEMPLATE.match(/<noscript>[\s\S]*?<\/noscript>/) || [''])[0];
  const a = page.indexOf('<style>'), b = page.indexOf('</style>') + '</style>'.length;
  if (headEnd < 0 || !noscript || a < 0 || b < a) throw new Error('страница для сайта: не найдены шапка шаблона, <noscript> или стили листа');
  const reset = '<style>:root{padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
    + 'img{max-width:100%}[hidden]{display:none!important}</style>';
  const doc = `${TEMPLATE.slice(0, headEnd)}${reset}\n${page.slice(a, b)}\n</head>\n<body>\n${noscript}${page.slice(b)}</body>\n</html>\n`;
  return withOpis(doc.replace('/* __JS__ */', () => js));
}
async function buildArdet3d() {
  const { js, bundler } = await bundleProto3d();
  const page = renderArdet3d(js);
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync('build/ardet3d.html', page);
  fs.writeFileSync('build/ardet3d-preview.html', liaisonPreview(page));
  console.log(`✓ build/ardet3d.html (${Math.round(Buffer.byteLength(page) / 1024)} KB, ${bundler}) + ardet3d-preview.html — игра в объёме`);
  // она же для сайта — под главными именами (одна страница на оба: палец она узнаёт сама); в корень сайта их кладёт site.js
  const sitePage = renderArdet3d(js, true);
  fs.writeFileSync('build/index.html', sitePage);
  fs.writeFileSync('build/mobile.html', sitePage);
  console.log(`✓ build/index.html + mobile.html (${Math.round(Buffer.byteLength(sitePage) / 1024)} KB) — игра в объёме для сайта: без строки записок, с шапкой игры`);
}

// опись листа — в <head>, комментарием и описанием: знаков всего и видимых (вне <script>,
// <style>, тегов и комментариев). Числа считает сборка, не рука: рука соврёт на следующей
// сборке. Опись входит в лист и меняет его длину, поэтому подбирается до совпадения.
const cp = s => { let n = 0; for (const _ of s) n++; return n; };
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function visibleText(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
function withOpis(html) {
  const opis = (n, m) => `опись листа. знаков: ${fmt(n)}. из них видимых: ${fmt(m)}. остальное отдано холсту. то же место текстом: /walk/`;
  let n = cp(html), m = cp(visibleText(html)), out = '';
  for (let k = 0; k < 5; k++) {
    out = html.split('/* __OPIS__ */').join(opis(n, m));
    const n2 = cp(out), m2 = cp(visibleText(out));
    if (n2 === n && m2 === m) return out;
    n = n2; m = m2;
  }
  return out;
}

(async () => {
  if (PROTO3D || ARDET3D) { if (PROTO3D) await buildProto3d(); if (ARDET3D) await buildArdet3d(); return; }
  let js, bundler;
  try {
    js = await bundleWithEsbuild();
    bundler = 'esbuild';
  } catch (e) {
    js = bundleWithTsc();
    bundler = 'tsc+systemjs';
  }
  // проверку назад (lookbehind) Safari и iOS до 16.4 не знают: весь бандл падает при загрузке,
  // и на телефоне — пустая заглавная. Такой сборки не выпускать
  const lb = js.match(/.{0,40}\(\?<[=!].{0,20}/);
  if (lb) { console.error('✗ в бандле lookbehind (старые Safari/iOS не загрузят игру): …' + lb[0] + '…'); process.exit(1); }
  // прежняя игра — в своей папке (слово автора 12.12: «оставь старую версию в отдельной папке»)
  fs.mkdirSync('build/2d', { recursive: true });
  const desktop = renderHtml(js, '');
  const mobile = renderHtml(js, 'window.ARDET_MOBILE=1;');
  fs.writeFileSync('build/2d/index.html', desktop);
  fs.writeFileSync('build/2d/ardet.html', desktop); // историческое имя
  fs.writeFileSync('build/2d/mobile.html', mobile);
  const kb = Math.round(Buffer.byteLength(desktop) / 1024);
  const assetCount = copyAssets('src/assets', 'build/assets');
  const tail = assetCount ? ` · ${assetCount} asset${assetCount === 1 ? '' : 's'}` : '';
  console.log(`✓ build/2d/index.html + mobile.html (${kb} KB, ${bundler})${tail} — прежняя игра`);
  if (LIAISON) {
    const page = renderLiaison(js);
    fs.writeFileSync('build/liaison.html', page);
    fs.writeFileSync('build/liaison-preview.html', liaisonPreview(page));
    console.log(`✓ build/liaison.html (${Math.round(Buffer.byteLength(page) / 1024)} KB) + liaison-preview.html — рабочая версия для автора`);
  }
})().catch(e => { console.error(e.message || e); process.exit(1); });
