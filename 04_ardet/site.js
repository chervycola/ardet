#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════
// Папка сайта: build/*.html + assets/** → site/ — ровно то, что лежит
// в корне хостинга ardet.art (weave/DEPLOY.md). Сначала node build.js.
// Картины, музыку и значки игра ищет по путям от страницы: assets/…
//
//   node site.js       — сайт прежней игры: index.html, mobile.html
//   node site.js --3d  — сайт игры в объёме (слово автора 12.12: «переходим
//                        полностью на 3д версию»): под именами index.html
//                        и mobile.html лежит она (build/ardet3d-site.html,
//                        одна страница на оба имени: палец она узнаёт сама),
//                        прежняя игра — рядом, 2d.html. Сначала node build.js
//                        и node build.js --ardet3d (npm run site:3d).
// ═══════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const OUT = 'site';
const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp3|ogg|m4a|wav)$/i;
// страницы корня: [файл в build/, имя на сайте]
const pagesOf = in3d => (in3d
  ? [['ardet3d-site.html', 'index.html'], ['ardet3d-site.html', 'mobile.html'], ['index.html', '2d.html']]
  : [['index.html', 'index.html'], ['mobile.html', 'mobile.html']]);

function run(in3d) {
  const PAGES = pagesOf(in3d);
  for (const [src] of PAGES) {
    if (!fs.existsSync(path.join('build', src))) {
      console.error(`нет build/${src} — сначала ${/^ardet3d/.test(src) ? 'node build.js --ardet3d' : 'node build.js'}`); process.exit(1);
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
  for (const [src, name] of PAGES) put(path.join('build', src), path.join(OUT, name));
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
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const s = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(s);
      else if (MEDIA.test(ent.name)) put(s, path.join(OUT, s));
    }
  })('assets');

  const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + ' МБ';
  for (const [f, n] of list) console.log(`  ${f.padEnd(36)} ${mb(n)}`);
  console.log(`✓ ${OUT}/: ${list.length} файлов, ${mb(bytes)} — ${in3d ? 'игра в объёме (index.html, mobile.html), прежняя — 2d.html; ' : ''}залить содержимое в корень сайта`);
}

module.exports = { pagesOf };
if (require.main === module) run(process.argv.includes('--3d'));
