#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════
// Папка сайта: site/ — ровно то, что лежит в корне хостинга ardet.art
// (weave/DEPLOY.md). В git идёт целиком (слово автора 12.12: «клади всё
// на гитхаб»): её берут с GitHub и заливают как есть.
//
//   корень — игра в объёме: index.html и mobile.html (одна страница
//            на оба имени: палец она узнаёт сама);
//   2d/    — прежняя игра в своей папке (слово автора 12.12: «оставь
//            старую версию в отдельной папке»): index.html, mobile.html.
//            Рядом с ней лежит только то, что её шапка ищет от себя
//            (значки, заглавная); музыку и портреты она берёт из общей
//            assets/ уровнем выше;
//   assets/, walk/, 404.html, .htaccess, robots.txt — общие. В assets/ — и шрифты
//            (assets/fonts/: woff2 и тексты их лицензий OFL; страницы зовут их
//            от себя, прежняя игра — уровнем выше), и картинка карточки ссылки
//            (assets/scenes/entry-card.jpg — её адрес стоит в шапке страниц).
//
// Сначала обе сборки: node build.js --ardet3d && node build.js
// (всё разом — npm run site). Картины, музыку и значки страницы ищут
// по путям от себя: assets/…, затем ../assets/…
// ═══════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const OUT = 'site';
const OLD = '2d';
const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp3|ogg|m4a|wav|mid|woff2)$/i;         // mid — направляющие песен (assets/music/guide): их открывают музыканты
// рядом со шрифтами едут тексты их лицензий (OFL велит держать лицензию при файлах); прочий текст из assets/ на сайт не идёт
const LICENSE = /^assets[\\/]fonts[\\/]OFL-[^\\/]+\.txt$/;
// что из assets/ идёт на сайт: медиа, шрифты и лицензии шрифтов — пути от папки игры (где лежит этот файл)
function assetFiles(root = 'assets') {
  const out = [];
  (function walk(dir) {
    for (const ent of fs.readdirSync(path.join(__dirname, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const s = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(s);
      else if (MEDIA.test(ent.name) || LICENSE.test(s)) out.push(s);
    }
  })(root);
  return out;
}
// страницы: путь в build/ — он же путь на сайте
const PAGES = ['index.html', 'mobile.html', `${OLD}/index.html`, `${OLD}/mobile.html`];
// двери (build.js AUTO_DOOR, STAGE_DOOR): не страницы игры, а переходы на неё — в автобегалку (?auto=1) и на сцену (?stage=1)
const DOORS = ['auto.html', 'stage.html'];
// что шапка страницы ищет от себя (значки, предзагрузка заглавной): пути вида assets/… из её <head>
function headAssets(html) {
  const head = html.slice(0, html.indexOf('</head>') + 1 || 4000);
  return [...new Set([...head.matchAll(/href="(assets\/[^"]+)"/g)].map(m => m[1]))];
}

function run() {
  for (const p of PAGES) {
    if (!fs.existsSync(path.join('build', p))) {
      console.error(`нет build/${p} — сначала ${p.startsWith(OLD + '/') ? 'node build.js' : 'node build.js --ardet3d'} (всё разом — npm run site)`); process.exit(1);
    }
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.chmodSync(OUT, 0o755);                      // папки — 755: при umask 077 вышли бы 700, и сервер ответит 403

  let bytes = 0;
  const list = [];
  const put = (src, dst) => {
    if (fs.mkdirSync(path.dirname(dst), { recursive: true }))
      for (let d = path.dirname(dst); d !== OUT && d.startsWith(OUT); d = path.dirname(d)) fs.chmodSync(d, 0o755);
    fs.copyFileSync(src, dst);
    fs.chmodSync(dst, 0o644);                    // хостинг отдаёт только читаемое всеми
    const n = fs.statSync(dst).size;
    bytes += n; list.push([path.relative(OUT, dst), n]);
  };
  for (const p of PAGES) put(path.join('build', p), path.join(OUT, p));
  for (const p of DOORS) if (fs.existsSync(path.join('build', p))) put(path.join('build', p), path.join(OUT, p));
  // прежней игре — её значки и заглавная рядом: шапка страницы зовёт их от себя
  for (const a of headAssets(fs.readFileSync(path.join('build', OLD, 'index.html'), 'utf8'))) if (fs.existsSync(a)) put(a, path.join(OUT, OLD, a));
  // мир текстом — для читающих без глаз (prototype/walk, дверь из <noscript> заглавной)
  const WALK = path.join('prototype', 'walk', 'town');
  if (fs.existsSync(WALK)) for (const f of fs.readdirSync(WALK)) if (/\.html$/.test(f)) put(path.join(WALK, f), path.join(OUT, 'walk', f));
  // 404 с телом мира — в корень: хостинг отдаёт её на любой адрес, которого нет (Apache — .htaccess;
  // иначе страницу 404 назначают в панели: weave/DEPLOY.md)
  if (fs.existsSync(path.join(WALK, '404.html'))) {
    put(path.join(WALK, '404.html'), path.join(OUT, '404.html'));
    fs.writeFileSync(path.join(OUT, '.htaccess'), 'ErrorDocument 404 /404.html\n');
    fs.chmodSync(path.join(OUT, '.htaccess'), 0o644); list.push(['.htaccess', fs.statSync(path.join(OUT, '.htaccess')).size]);
  }
  // роботам ворота открыты по-настоящему; табличка — из терминала
  fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n# ворота открыты. табличка висит.\n');
  fs.chmodSync(path.join(OUT, 'robots.txt'), 0o644); list.push(['robots.txt', fs.statSync(path.join(OUT, 'robots.txt')).size]);
  for (const s of assetFiles()) put(s, path.join(OUT, s));

  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' МБ';
  for (const [f, n] of list) if (!f.startsWith('walk' + path.sep)) console.log(`  ${f.padEnd(40)} ${mb(n)}`);
  console.log(`  walk/                                    ${list.filter(([f]) => f.startsWith('walk' + path.sep)).length} страниц`);
  console.log(`✓ ${OUT}/: ${list.length} файлов, ${mb(bytes)} — корень: игра в объёме; ${OLD}/: прежняя игра. Залить содержимое в корень сайта`);
}

module.exports = { PAGES, OLD, headAssets, assetFiles };
if (require.main === module) run();
