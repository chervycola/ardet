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

const TEMPLATE = fs.readFileSync(path.join(__dirname, 'src/template.html'), 'utf8');
// адрес сайта — карточке ссылки (П2 критики 22.12; шапка шаблона сразу за описью: разборщики ссылок читают только начало листа).
// __SITE__ — корень (картинка карточки одна на обе игры: assets/scenes/entry-card.jpg — кадр 1200×630 из картины заглавной,
// только обрезка: во всю ширину, строки 12–1062 из 1100, уменьшено в 0,6); __URL__ — сама страница: игра в объёме — корень
// (index и mobile — одна страница), прежняя — её папка
const SITE_URL = 'https://ardet.art/';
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

// отступы — прочь: строка с кириллицей лежит в памяти по два байта на знак, и на телефоне одни пробелы занимали четыре с половиной мегабайта. Текст в обратных
// кавычках не трогаем: шейдеры врезаются друг в друга по строкам вместе с отступом (render.js, looks.js once) — срезанный вслепую, мир собирается только до первого кольца
function unindent(text, ts) {
  const sf = ts.createSourceFile('bundle.js', text, ts.ScriptTarget.ES2020, false, ts.ScriptKind.JS), K = ts.SyntaxKind, T = new Set([K.NoSubstitutionTemplateLiteral, K.TemplateHead, K.TemplateMiddle, K.TemplateTail]), keep = [];
  const walk = n => { if (T.has(n.kind)) { const a = n.getStart(sf), b = n.end; if (text.slice(a, b).includes('\n')) keep.push([a, b]); } ts.forEachChild(n, walk); }; walk(sf); keep.sort((p, q) => p[0] - q[0]);
  let out = '', at = 0; for (const [a, b] of [...keep, [text.length, text.length]]) { const gap = text.slice(at, a); if (/\\\n/.test(gap)) return text; out += gap.replace(/\n[ \t]+/g, '\n') + text.slice(a, b); at = b; } return out;      // строка, перенесённая обратной чертой, — отступ в ней уже текст: тогда не режем вовсе
}

// entry — вход; name — имя входного модуля в бандле (путь от общего корня файлов, без .js);
// start — чем запустить (по умолчанию сразу)
function bundleWithTsc(entry = 'src/main.js', name = 'main', start = n => `System.import("${n}");`, bare = false) {
  const out = path.join(os.tmpdir(), `ardet-system-bundle-${name.replace(/\W/g, '_')}.js`);
  const args = [
    '--allowJs', '--checkJs', 'false',
    '--module', 'system', '--target', 'es2020',
    '--moduleResolution', 'node', '--skipLibCheck',
    '--outFile', out, ...(bare ? ['--removeComments'] : []), entry,   // bare — без комментариев: в странице игры их было два мегабайта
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
  const raw = fs.readFileSync(out, 'utf8'), bundle = bare ? unindent(raw, require(path.join(path.dirname(fs.realpathSync(tsc)), '..', 'lib', 'typescript.js'))) : raw;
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

// ── шрифты рядом со страницей (И6 критики 22.12) ──
// Были листом Google Fonts обычной ссылкой в шапке: сервер молчит — первая отрисовка ждёт его 20 с. Теперь файлы лежат
// в assets/fonts/ (woff2 — те самые, что отдавал Google для этих гарнитур; лицензии OFL — рядом), а @font-face пишет сборка.
// Наборы знаков — как у Google, по unicode-range: браузер качает только тот файл, чей знак есть на экране. Кроме latin и cyrillic
// лежат greek, latin-ext и cyrillic-ext: ими набраны слова мира (ΓΝΩΘΙ ΣΑΥΤΟΝ, YŌSAI, «не поѣхалъ») — без них эти знаки выпали бы
// в запасной шрифт. Веса — отдельными правилами на один переменный файл, как было у Google (жирнее 600 и 500 браузер по-прежнему
// досинтезирует сам: вес печатей — вопрос автору, здесь не меняется). Press Start 2P — font-display: block: кнопка FALL IN
// не встаёт запасным моноширинным. Но и пустая рамка кнопки, пока едет файл, на треть уже (133 → 177 px: замер на 2 Мбит/с —
// 0,35 с после первой отрисовки) — поэтому латинский набор Press Start 2P (12,5 КБ) ещё и вписан в лист (data:): он есть
// с первого кадра, кнопка не раздвигается; файл рядом — запасным источником (если площадка data:-шрифты не пускает)
const FONT_RANGES = {
  'cyrillic-ext': 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
  greek: 'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
const FONT_ALL = ['cyrillic-ext', 'cyrillic', 'greek', 'latin-ext', 'latin'];   // порядок — как у Google: latin последним (при общих знаках берётся он)
// гарнитура, имя файла без набора, начертание, веса, font-display, наборы знаков — и какие из них вписаны в каждый лист
const FONT_FACES = [
  ['Literata', 'literata-italic', 'italic', [400], 'swap', FONT_ALL, []],
  ['Literata', 'literata', 'normal', [400, 600], 'swap', FONT_ALL, []],
  ['Montserrat', 'montserrat', 'normal', [300, 500], 'swap', ['cyrillic', 'latin'], []],
  ['Press Start 2P', 'press-start-2p', 'normal', [400], 'block', FONT_ALL, ['latin']],
  ['VT323', 'vt323', 'normal', [400], 'swap', ['latin'], []],
];
const FONT_DIR = 'assets/fonts/';
// bases — где страница ищет папку шрифтов, по порядку (первый не ответил — браузер берёт следующий источник из src): на сайте
// в корне — рядом, из /2d/ — уровнем выше; при локальном запуске из build/ — уровнем или двумя выше (как музыка и картины).
// vt323 — только там, где им набрано: прежняя игра и строка записок (ui/liaison.js); на странице игры в объёме для сайта его нет.
// embed — наборы, вписанные в лист (data:) у каждой гарнитуры: листам площадки — latin и cyrillic (FONT_SHEET). Лист площадки —
// один файл: рядом площадка отдаёт только то, что выложено вместе с ним, а сервер Google лист больше не зовёт — без вписанных
// наборов он встал бы запасными шрифтами, пока шрифты не выложат рядом. Страницам сайта вписывать незачем: файлы лежат рядом
function fontsCss({ bases = [FONT_DIR, '../' + FONT_DIR], vt323 = false, embed = [] } = {}) {
  const out = [];
  for (const [family, stem, style, weights, display, subsets, inline] of FONT_FACES) {
    if (family === 'VT323' && !vt323) continue;
    for (const w of weights) for (const sub of subsets) {
      const file = `${stem}-${sub}.woff2`;
      const at = path.join(__dirname, FONT_DIR, file);
      if (!fs.existsSync(at)) throw new Error('нет файла шрифта: ' + FONT_DIR + file);
      const srcs = bases.map(b => `url(${b}${file}) format('woff2')`);
      if (inline.includes(sub) || embed.includes(sub)) srcs.unshift(`url(data:font/woff2;base64,${fs.readFileSync(at).toString('base64')}) format('woff2')`);
      out.push(`@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:${display};src:${srcs.join(',')};unicode-range:${FONT_RANGES[sub]}}`);
    }
  }
  return out.join('\n');
}
const FONTS_ROOT = [FONT_DIR, '../' + FONT_DIR], FONTS_SUB = ['../' + FONT_DIR, '../../' + FONT_DIR];   // страница в корне — и в своей папке (2d/)
const FONT_SHEET = ['cyrillic', 'latin'];                 // что лист площадки несёт в себе
// что сборка подставляет в шапку шаблона, кроме описи: свои шрифты и адреса карточки ссылки. Шапка у игры в объёме и у прежней игры
// общая, подстановка — своя: игра в объёме лежит в корне сайта, прежняя — в своей папке (шрифты ищет уровнем выше, адрес — её)
const HEAD_SITE = { bases: FONTS_ROOT, vt323: false, url: SITE_URL }, HEAD_OLD = { bases: FONTS_SUB, vt323: true, url: SITE_URL + '2d/' };
const fillHead = (html, { bases, vt323, url }) => html.replace('/* __FONTS__ */', () => fontsCss({ bases, vt323 })).split('/* __URL__ */').join(url).replace('/* __SITE__ */', SITE_URL);

function renderHtml(js, flags) {
  const stamp = buildStamp();
  flags = `window.ARDET_BUILD='${stamp}';console.log('[оттиск]', '${stamp}');\n// порог. вход со стороны холста. освещение не предусмотрено.\nwindow.ARDET_SIZES=${JSON.stringify(assetSizes())};` + flags;
  const css = fs.readFileSync('src/style.css', 'utf8');
  const audio = fs.readFileSync('src/audio/ardet-tracks.js', 'utf8')
    .replace(/<\/script>/gi, '<\\/script>');
  // прежняя игра живёт в своей папке: шрифты — уровнем выше, из общей assets/; адрес карточки ссылки — её папка
  const html = fillHead(TEMPLATE, HEAD_OLD)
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
  const font = `<style>${fontsCss({ bases: FONTS_ROOT, vt323: true, embed: FONT_SHEET })}</style>`;   // шрифты — свои: latin и cyrillic в самом листе, прочие наборы — рядом (assets/fonts/)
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
// репетиция в Театре Теней (?play=; proto3d/playreh.js): слова — из атласа, какими их застала сборка; files — что автор уже положил в assets/music
const PLAY_SONG = `if(/[?&]play=(burns|light|round|out|cues|tag)(&|$)/.test(location.search))window.ARDET_PLAY=${JSON.stringify({ song: (({ verses, refrains, bridge, ends, first, end, spare, near, more }) => ({ verses, refrains, bridge, ends, first, end, spare, near, more }))(JSON.parse(fs.readFileSync(path.join(__dirname, 'atlas/song.json'), 'utf8'))), files: fs.existsSync(path.join(__dirname, 'assets/music')) ? fs.readdirSync(path.join(__dirname, 'assets/music')).filter(f => /^play_/.test(f)).sort() : [] }).replace(/</g, '\\u003c')};\n`;
async function bundleProto3d() {
  let js, bundler;
  const later = body => `requestAnimationFrame(function(){setTimeout(function(){${body}},30);});`;
  try { js = later(await bundleWithEsbuild('proto3d/main.js')); bundler = 'esbuild'; }
  catch (e) { js = bundleWithTsc('proto3d/main.js', 'proto3d/main', n => later(`System.import("${n}");`), true); bundler = 'tsc+systemjs'; }
  const lb = js.match(/.{0,40}\(\?<[=!].{0,20}/);
  if (lb) { console.error('✗ в бандле пробы lookbehind: …' + lb[0] + '…'); process.exit(1); }
  js = PLAY_SONG + js;                                     // слова трёх песен — репетиции в театре (proto3d/playreh.js); без ?play= их не читает никто
  return { js: js.replace(/<\/script>/gi, '<\\/script>'), bundler };
}
// лист пробы: места оболочки игры пусты
const bareProto = page => page.replace('/* __FONTS__ */', () => fontsCss({ bases: FONTS_ROOT, embed: FONT_SHEET })).replace('/* __SHELL_CSS__ */', '').replace(/\s*<!-- __SHELL_IN__ -->/, '').replace(/<!-- __SHELL_BODY__ -->\n/, '').replace(/<!-- __SHELL_SCRIPTS__ -->\n/, '');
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
  // оттиск сборки — одной гарнитурой, которая на странице есть (И6 критики 22.12): у прежней игры он просит PT Mono (его нет),
  // затем VT323 (без кириллицы) — слово «оттиск» выходило одним шрифтом, номер и дата другим. Вид оттиска прежней игры не тронут
  return ":root{--font-pixel:'Press Start 2P',monospace}\n" + css.slice(a + 1, b + end.length) + '\n' + stamp[0]
    + "\n#build-stamp{font:500 11px/1.3 Montserrat,'Helvetica Neue',Arial,sans-serif}"
    + '\n#entry{touch-action:manipulation}\n@keyframes dispatchCaret{50%{opacity:0}}';
}
// ранний FALL IN (У5 прогонов 21.12): кнопку видно с первого кадра, а слушает её заглавная (ui/title.js) лишь когда встанет бандл —
// через 3–8 с; нажатие в этом окне терялось. Этот скрипт стоит сразу за разметкой заглавной: помнит нажатие (window.__fallIn),
// держит кнопку нажатой (.on), жест отдаёт звуку и полному экрану, как вход (proto3d/shell.js go); initShell его снимает и входит.
// Заставка начинается тут же, пока мир собирается: она идёт потоком (28.12), а вне нажатия айфон её не пустит. Мир не соберётся — fail её снимет.
// Строку ожидания ставит он же, сразу за нажатой кнопкой (П6 критики 22.12: её ставила оболочка из бандла — на 2 Мбит/с нажатая
// кнопка стояла без слова 26–29 с): слова — оболочки (shell.js WAIT_SAY), вид — стиля заглавной (#entry-wait); оболочка, встав,
// подбирает готовую строку. Кнопку и рамку картины скрипт берёт сразу: позже getElementById подменит бандл (proto3d/shim.js).
// Мир не соберётся (proto3d/main.js fail) — строки нет: обещать «несколько секунд» нечего.
// Полный экран и поворот — телефону, по условию его вёрстки (В7 критики 22.12), как в shell.js go
const WAIT_SAY = (fs.readFileSync(path.join(__dirname, 'proto3d/shell.js'), 'utf8').match(/\nexport const WAIT_SAY = '([^'\n]+)';/) || [])[1];
if (!WAIT_SAY) throw new Error('в proto3d/shell.js не найдены слова строки ожидания (WAIT_SAY)');
// автобегалка (?auto=1): её самое раннее — первым в теге треков, раньше их самих и бандла (proto3d/autoearly.js — что и зачем); какие треки уже лежат в assets/music, знает сборка
const MUSIC = fs.existsSync(path.join(__dirname, 'assets/music')) ? fs.readdirSync(path.join(__dirname, 'assets/music')).filter(f => /\.mp3$/.test(f)).sort() : [];
const EARLY_AUTO = fs.readFileSync(path.join(__dirname, 'proto3d/autoearly.js'), 'utf8').replace(/^\s*\/\/[^\n]*\n/gm, '').replace('/* __MUSIC__ */', () => MUSIC.map(f => JSON.stringify(f)).join(',')).trim();
const EARLY_GO = "(function(){var b=document.getElementById('entry-btn'),a=document.getElementById('entry-art'),w=null;if(!b)return;"
  + "function go(){if(window.__fallIn||(window.__p3&&window.__p3.error))return;window.__fallIn=true;b.classList.add('on');"
  + "if(a&&!w){w=document.createElement('div');w.id='entry-wait';w.setAttribute('role','status');w.textContent=" + JSON.stringify(WAIT_SAY) + ";a.appendChild(w);}"
  + "try{var A=window.ArdetAudio;if(A){A.unlock();if(A.playOnce)A.playOnce('title',true);}if(window.ArdetFS&&window.matchMedia&&window.matchMedia('(hover: none) and (pointer: coarse)').matches)window.ArdetFS.enter();}catch(e){}}"
  + "function key(e){var k=(e.key||'').toLowerCase();if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||(k!=='enter'&&k!==' '&&k!=='e'&&k!=='\u0443'))return;e.preventDefault();go();}"
  + "b.addEventListener('click',go);document.addEventListener('keydown',key);"
  + "window.__fallInOff=function(){b.removeEventListener('click',go);document.removeEventListener('keydown',key);};})();";
// дверь в автобегалку: маленькая страница рядом с index и mobile — ведёт на index.html?auto=1, свои ключи адреса (ui=0) несёт с собой
const AUTO_DOOR = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>ARDET · автобегалка</title>'
  + '<script>(function(){var q=new URLSearchParams(location.search);q.set("auto","1");location.replace("index.html?"+q);})();</script>'
  + '<noscript><meta http-equiv="refresh" content="0;url=index.html?auto=1"></noscript></head><body style="background:#0D0B0A;color:#D9CFB8;font:16px Georgia,serif;padding:24px"><a style="color:inherit" href="index.html?auto=1">автобегалка</a></body></html>\n';
// дверь на сцену (proto3d/stage.js, weave/STAGE_2027-01-01.md): та же, ведёт на index.html?stage=1
const STAGE_DOOR = AUTO_DOOR.split('автобегалка').join('сцена').replace('"auto","1"', '"stage","1"').split('?auto=1').join('?stage=1');
function renderArdet3d(js, site = false) {
  const stamp = buildStamp();
  const entry = (TEMPLATE.match(/<div id="entry">[\s\S]*?<div id="build-stamp"><\/div><\/div>/) || [''])[0];
  if (!entry) throw new Error('в src/template.html не найдена заглавная');
  // лист площадки: связь с канцелярией и музыка строго рядом с листом. Сайт: проводов площадки нет — строки записок нет;
  // музыку и картины страница ищет как игра (assets/ рядом, затем ../assets/); кнопки пробы — по ?dev (ARDET_SITE)
  // ярлык ♫ — с полями выреза экрана (прогоны UX 21.12, У9: лёжа он вставал под вырез) и без системной подсказки (И4 критики 22.12); ARDET_RADIO_* читает src/audio/ardet-tracks.js
  const flags = `window.ARDET_BUILD='${stamp}';window.ARDET_SIZES=${JSON.stringify(assetSizes())};window.ARDET_3D=1;`
    + (site ? `window.ARDET_SITE=1;console.log('[оттиск]', '${stamp}');`
      : `window.ARDET_LIAISON=1;window.ARDET_BUILT_AT=${Date.now()};window.ARDET_MUSIC_BASE='assets/music/';`)
    + `window.ARDET_RADIO_TOP='calc(12px + env(safe-area-inset-top, 0px))';window.ARDET_RADIO_RIGHT='calc(12px + env(safe-area-inset-right, 0px))';window.ARDET_RADIO_NOTIP=1;`;
  const audio = EARLY_AUTO + '\n' + fs.readFileSync('src/audio/ardet-tracks.js', 'utf8').replace(/<\/script>/gi, '<\\/script>');
  let page = fs.readFileSync('proto3d/page.html', 'utf8');
  const swap = (re, to) => { if (!re.test(page)) throw new Error('в proto3d/page.html нет места: ' + re); page = page.replace(re, () => to); };
  swap(/<title>[^<]*<\/title>/, '<title>Ardet 3D</title>');
  swap(/<meta name="claude:search" content="[^"]*">/, '<meta name="claude:search" content="Игра ardet в объёме: заглавная с картиной и кнопкой FALL IN, пробуждение в доме, прогулка от первого лица по городку и кольцам эпох. Картинка в две краски с растром, тёплые огни сплошным пятном. Музыка — ярлык ♫. Клавиша Ё — записка в канцелярию с местом и кадром.">');
  // шрифты — свои. Лист площадки несёт их в себе (latin и cyrillic) и строку записок (ui/liaison.js набирает её VT323); на странице
  // сайта строки записок нет — и VT323 нет; стили шрифтов страница сайта берёт из шапки шаблона (ниже), блок листа туда не идёт
  swap(/\/\* __FONTS__ \*\//, site ? '' : fontsCss({ bases: FONTS_ROOT, vt323: true, embed: FONT_SHEET }));
  swap(/\/\* __SHELL_CSS__ \*\//, titleCss());
  swap(/<!-- __SHELL_IN__ -->/, '<button id="p3bMore" type="button" aria-label="кнопки пробы">⋯</button><div id="p3live" aria-live="polite"></div>');
  swap(/<!-- __SHELL_BODY__ -->/, entry);
  swap(/<!-- __SHELL_SCRIPTS__ -->/, `<script>${flags}</script>\n<script>${EARLY_GO}</script>\n<script>${audio}</script>`);
  if (!site) return page.replace('/* __JS__ */', () => js);
  // сайт: лист — полным документом. Шапка — шаблона игры (название, опись-описание, значки, предзагрузка заглавной, шрифты),
  // дверь <noscript> в /walk/ — её же; сброс стилей, который листу даёт площадка, страница несёт сама
  const headEnd = TEMPLATE.indexOf('<style>/* __CSS__ */</style>');
  const noscript = (TEMPLATE.match(/<noscript>[\s\S]*?<\/noscript>/) || [''])[0];
  const a = page.indexOf('<style>\n'), b = page.indexOf('</style>', a) + '</style>'.length;   // стили листа (блок шрифтов листа — <style id="p3fonts"> — стоит раньше и в страницу не идёт)
  if (headEnd < 0 || !noscript || a < 0 || b < a) throw new Error('страница для сайта: не найдены шапка шаблона, <noscript> или стили листа');
  const reset = '<style>:root{padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
    + 'img{max-width:100%}[hidden]{display:none!important}</style>';
  const head = fillHead(TEMPLATE.slice(0, headEnd), HEAD_SITE);
  const doc = `${head}${reset}\n${page.slice(a, b)}\n</head>\n<body>\n${noscript}${page.slice(b)}</body>\n</html>\n`;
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
  fs.writeFileSync('build/auto.html', AUTO_DOOR);
  fs.writeFileSync('build/stage.html', STAGE_DOOR);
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

// чистые части — проверкам (test/proto3d.mjs): шапку прежней игры они сверяют по сборке, а не по её странице в git — та
// пересобирается не каждой сборкой (node build.js --proto3d --ardet3d её не трогает)
module.exports = { SITE_URL, fontsCss, fillHead, HEAD_SITE, HEAD_OLD, FONT_SHEET, EARLY_GO, EARLY_AUTO, AUTO_DOOR, STAGE_DOOR };
module.exports.PLAY_SONG = PLAY_SONG;                         // слова репетиции — проверке test/play.mjs

if (require.main === module) (async () => {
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
