// ═══════════════════════════════════════
// СВЯЗЬ С КАНЦЕЛЯРИЕЙ (src/ui/liaison.js) — чистые части рабочей версии для автора: чистка знаков,
// записка в мерку площадки (4 КиБ), приём ответа и правок, разбор строки; и сборка листа:
// без своих <html>/<head>/<body>, с флагами вместо адреса. Run: node test/liaison.mjs
// ═══════════════════════════════════════
import { readFileSync, existsSync } from 'node:fs';
import { clean, bytes, payload, accept, parseLine, noteId, liaisonOn, initLiaison, SEND_MAX, NOTE_MAX } from '../src/ui/liaison.js';

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + '\n    ' + (e && e.message || e)); }
}
const ok = (c, m) => { if (!c) throw new Error(m || 'не выполнено'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m || ''} ждали ${JSON.stringify(b)}, вышло ${JSON.stringify(a)}`); };

console.log('── СВЯЗЬ С КАНЦЕЛЯРИЕЙ ──');

test('чистка: невидимые и управляющие знаки уходят, перенос строки и табуляция остаются', () => {
  const zw = String.fromCharCode(0x200b), shy = String.fromCharCode(0xad), bom = String.fromCharCode(0xfeff), ls = String.fromCharCode(0x2028), pua = String.fromCharCode(0xe001);
  eq(clean(`за${shy}го${zw}вор${bom}\r\nстро${ls}ка\tдва${pua}\u0007`), 'заговор\nстрока\tдва');
  eq(clean('«АБРАКАДАБРА» — ё, №, …'), '«АБРАКАДАБРА» — ё, №, …', 'обычные знаки целы:');
  eq(clean('абвгд', 3), 'абв');
  eq(clean(null), '');
});

test('байты считаются как в UTF-8', () => {
  for (const s of ['abc', 'кириллица', '«ё» № 7 — …', '😀 и текст']) eq(bytes(s), Buffer.byteLength(s, 'utf8'), s);
});

const here = { where: 'street', x: 6104, y: 11746, ring: 4, side: 'west', near: { id: 'am_door', name: 'Заколоченная дверь', d: 12 } };
const paper = { kind: 'look', id: 'am_door', title: 'Заколоченная дверь', page: '1/1', keys: ['look:am_door'], text: 'Дверь заколочена снаружи. Крест красный, длиной в фут — по предписанию.' };

test('записка: слова автора, место, открытая бумага и её ключ — одним предметом', () => {
  const p = payload({ n: 7, id: noteId(7, 'ab12'), text: 'убери последнюю фразу', here, paper, build: '5d60018 · 2026-12-04' });
  eq(p.kind, 'ardet-note'); eq(p.id, 'n0007-ab12'); eq(p.n, 7);
  eq(p.text, 'убери последнюю фразу');
  eq([p.where, p.x, p.y, p.ring, p.side], ['street', 6104, 11746, 4, 'west']);
  eq(p.near, { id: 'am_door', name: 'Заколоченная дверь', d: 12 });
  eq(p.open.keys, ['look:am_door']); ok(p.open.text.startsWith('Дверь заколочена'));
  ok(/вх\. № 7/.test(p.label) && /Заколоченная дверь/.test(p.label), 'подпись для автора: номер и место');
  ok(!p.cut, 'короткая записка не режется');
});

test('записка: ключи предмета — простые имена, глубина и число полей в мерке площадки', () => {
  const p = payload({ n: 1, id: noteId(1), text: 'т', here: { ...here, thing: 'am_quilt', ens: 'park' }, paper, key: 'look:am_door' });
  const walk = (o, depth) => {
    ok(depth <= 8, 'глубже восьми');
    if (Array.isArray(o)) { ok(o.length <= 64); o.forEach(v => v && typeof v === 'object' && walk(v, depth + 1)); return; }
    const ks = Object.keys(o); ok(ks.length <= 64, 'полей больше 64');
    for (const k of ks) { ok(/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test(k), 'ключ не имя: ' + k); if (o[k] && typeof o[k] === 'object') walk(o[k], depth + 1); }
  };
  walk(p, 1);
  eq(p.thing, 'am_quilt'); eq(p.ens, 'park');
});

test('записка влезает в мерку: сперва режется текст бумаги, потом слова; помета «целиком в db»', () => {
  const long = 'Строка осмотра, которая повторяется, пока не станет длинной. '.repeat(40);
  const a = payload({ n: 2, id: noteId(2), text: 'замечание', here, paper: { ...paper, text: long } });
  ok(bytes(JSON.stringify(a)) <= SEND_MAX, 'длинная бумага: ' + bytes(JSON.stringify(a)));
  eq(a.text, 'замечание', 'слова автора целы, пока есть что резать у бумаги:');
  const b = payload({ n: 3, id: noteId(3), text: 'очень длинная записка автора. '.repeat(120), here, paper: { ...paper, text: long } });
  ok(bytes(JSON.stringify(b)) <= SEND_MAX, 'длинная записка: ' + bytes(JSON.stringify(b)));
  eq(b.cut, 1, 'обрезанное помечено:');
  ok(Array.from(b.text).length <= NOTE_MAX);
  const c = payload({ n: 4, id: noteId(4), kind: 'ardet-edit', key: 'look:am_door', text: 'Новый текст осмотра. '.repeat(200), here });
  ok(bytes(JSON.stringify(c)) <= SEND_MAX && c.cut === 1 && c.key === 'look:am_door' && c.kind === 'ardet-edit', 'правка рукой длиннее мерки — помечена');
});

test('записка без места и без бумаги — тоже записка (дом, изнанка)', () => {
  const p = payload({ n: 5, id: noteId(5), text: 'в доме темно', here: { where: 'house', x: 55, y: 67 }, paper: null });
  eq(p.where, 'house'); ok(!('open' in p) && !('near' in p) && !('ring' in p));
  ok(/вх\. № 5/.test(p.label));
});

test('ответ: новый показывается, показанный — нет; поправленный ответ (rev) показывается снова', () => {
  const r = { to: 'n0001', text: 'вх. № 1. исправлено.', ts: 2000 };
  ok(accept('r1', r, {}, 0).show);
  ok(!accept('r1', r, { r1: 2000 }, 0).show);
  ok(accept('r1', { ...r, rev: 2500 }, { r1: 2000 }, 0).show);
  ok(!accept('r1', { ...r, text: '  ' }, {}, 0).show, 'пустой ответ не показывается');
  ok(!accept('r1', null, {}, 0).show && !accept('r1', 'текст', {}, 0).show, 'не предмет — не ответ');
});

test('правки из ответа: ставятся, пока лист собран раньше ответа; после пересборки — уже в сборке', () => {
  const r = { text: 'исправлено', ts: 5000, patches: [{ key: 'look:am_door', text: 'Новый текст.' }, { key: 5 }, null, { key: 'term:made' }] };
  eq(accept('r2', r, {}, 4000).patches, [{ key: 'look:am_door', text: 'Новый текст.' }], 'годные правки:');
  eq(accept('r2', r, {}, 6000).patches, [], 'лист новее ответа:');
  eq(accept('r2', r, { r2: 5000 }, 4000).patches.length, 1, 'уже показанный ответ: правка ставится при каждой загрузке листа');
  ok(!accept('r2', r, { r2: 5000 }, 4000).show);
});

test('перенос из ответа — только вместе с показом', () => {
  eq(accept('r3', { text: 'перенос', ts: 10, goto: 'am_door' }, {}, 0).goto, 'am_door');
  eq(accept('r3', { text: 'перенос', ts: 10, goto: 'am_door' }, { r3: 10 }, 0).goto, null);
});

test('строка автора: дела листа — через косую, прочее — записка', () => {
  eq(parseLine('  '), { cmd: 'empty' });
  eq(parseLine('/к am_door'), { cmd: 'goto', arg: 'am_door' });
  eq(parseLine('/at 6104, 11746'), { cmd: 'goto', arg: '6104, 11746' });
  eq(parseLine('/где'), { cmd: 'where' });
  eq(parseLine('/правка'), { cmd: 'edit' });
  eq(parseLine('/?'), { cmd: 'help' });
  eq(parseLine('убери «Графы заполнены все»'), { cmd: 'note', text: 'убери «Графы заполнены все»' });
  eq(parseLine('/непонятное слово'), { cmd: 'note', text: '/непонятное слово' }, 'незнакомое дело — записка:');
});

test('вне листа модуль спит: без ARDET_LIAISON ни строки, ни кнопки', () => {
  ok(!liaisonOn());
  eq(initLiaison({}), false);
});

test('исходник модуля: невидимых знаков нет (класс чистки собран из номеров)', () => {
  const src = readFileSync(new URL('../src/ui/liaison.js', import.meta.url), 'utf8');
  for (const ch of src) { const c = ch.codePointAt(0); ok(!(c === 0xad || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || c === 0xfeff || (c >= 0xe000 && c <= 0xf8ff)), 'знак U+' + c.toString(16)); }
});

test('сборка листа: без своих <html>/<head>/<body>, флаги вместо адреса, чужих адресов в разметке нет', () => {
  const f = new URL('../build/liaison.html', import.meta.url);
  if (!existsSync(f)) { console.log('    (build/liaison.html нет — node build.js --liaison; проверка пропущена)'); return; }
  const h = readFileSync(f, 'utf8'), head = h.slice(0, 4000), mark = h.slice(0, h.indexOf('<script>'));
  ok(/^<title>[^<]{3,40}<\/title>/.test(h), 'лист начинается с названия');
  ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(mark), 'своих <html>/<head>/<body> нет');
  ok(/window\.ARDET_LIAISON=1;window\.ARDET_NET='off';window\.ARDET_BUILT_AT=\d{13}/.test(h), 'флаги листа');
  ok(/color-scheme:dark/.test(h), 'тёмная схема названа');
  // шрифты — свои (критика 22.12, И6: были листом Google Fonts — единственным чужим адресом): latin и cyrillic — в самом листе,
  // прочие наборы — рядом, в assets/fonts/; чужих адресов нет вовсе
  const links = [...mark.matchAll(/(?:href|src)="(https?:[^"]+)"/g)].map(m => m[1]);
  ok(links.length === 0 && !/fonts\.g(?:oogleapis|static)\.com/.test(h), 'чужие адреса в разметке: ' + links.join(' '));
  ok(Buffer.byteLength(h) < 16 * 1024 * 1024, 'лист тяжелее 16 МБ');
  ok(head.includes("<style>@font-face{font-family:'Literata';") && /@font-face\{font-family:'Montserrat';[^}]*src:url\(data:font\/woff2;base64,[^)]+\) format\('woff2'\),url\(assets\/fonts\/montserrat-cyrillic\.woff2\)/.test(mark) && /@font-face\{font-family:'VT323';/.test(mark), 'шрифты — не свои, или строка записок осталась без VT323');
});

console.log(`${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
