// ═══════════════════════════════════════
// ОПИСЬ НАДПИСЕЙ ЭПОХ · node atlas/walls.mjs — из atlas/walls.json собрать weave/WRITING_2026-12-29.md
// walls.json — массив построек { id, key, ring, side, name, silent, logic, second, visible, marks: [{ n, text, ru, status, place, who, when, source, sure }] }.
// n — номер нового слова («Н12»): по нему автор снимает любую надпись. Сама надпись — в proto3d/ink_r<кольцо>.js по ключу key
// ═══════════════════════════════════════
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const at = f => fileURLToPath(new URL(f, import.meta.url)), B = JSON.parse(readFileSync(at('./walls.json'), 'utf8')), flat = s => String(s || '').replace(/\s*\n\s*/g, ' / ').replace(/\s*\|\s*/g, ' · ').replace(/\s+/g, ' ').trim(), name = b => b.name.replace(/#(\d+)$/, ' № $1');
const RING = ['', 'три огня', 'имперские огни', 'сад света', 'два очага', 'просвещение', 'пар и тени', 'катастрофы', 'неон', 'наши дни'], SIDE = { south: 'юг', east: 'восток', west: 'запад', north: 'север', plain: 'равнина' };
const fresh = B.flatMap(b => b.marks.filter(m => m.n).map(m => ({ ...m, b }))), words = fresh.filter(m => m.status !== 'рисунок'), own = B.flatMap(b => b.marks.filter(m => m.status === 'выдумка').map(m => ({ ...m, b })));
const row = m => `| ${m.n} | ${flat(m.text)} | ${flat(m.ru)} | ${name(m.b)} (${m.b.id}), ${flat(m.place)} | ${flat(m.who)}, ${flat(m.when)} | ${flat(m.source)}${m.sure && m.sure !== 'твёрдо' ? ` — ${m.sure}` : ''} |`;
const L = ['# Надписи и рисунки на постройках колец — опись, 29.12.2026', '',
  'Правила, по которым это сделано, — `STYLE_2026-12-29.md`. Здесь — кто, когда и зачем писал на каждой стене, перевод и источник.', '',
  '**Как снять надпись:** назови номер. Утверждённые строки («Здесь был Вася» и прочие твои) номеров не имеют: слова прежние, сменилась только рука.', '',
  '## 1. Новые слова — на твоё решение', '', `Всего ${words.length}. Все подлинные, на своём языке; в осмотрах и разговорах их нет, они только на стенах.`, '', '| № | На стене | По-русски | Где | Кто и когда | Источник |', '|---|---|---|---|---|---|', ...words.map(row), ''];
if (own.length) L.push('**Среди них придумано** (не засвидетельствовано): ' + own.map(m => `${m.n || flat(m.text)} — ${flat(m.text)}`).join('; ') + '.', '');
const draw = fresh.filter(m => m.status === 'рисунок'); if (draw.length) L.push('## 2. Рисунки без слов', '', '| № | Что нарисовано | Где | Кто и когда | Источник |', '|---|---|---|---|---|', ...draw.map(m => `| ${m.n} | ${flat(m.text)}${m.ru && flat(m.ru) !== flat(m.text) ? ` — ${flat(m.ru)}` : ''} | ${name(m.b)} (${m.b.id}), ${flat(m.place)} | ${flat(m.who)}, ${flat(m.when)} | ${flat(m.source)}${m.sure && m.sure !== 'твёрдо' ? ` — ${m.sure}` : ''} |`), '');
L.push('## 3. По постройкам', ''); for (let r = 1; r <= 9; r++) { const G = B.filter(b => b.ring === r); if (!G.length) continue; L.push(`### Кольцо ${r}: ${RING[r]}`, ''); for (const b of G) { L.push(`**${name(b)}** (\`${b.id}\`, ${SIDE[b.side] || b.side})${b.silent ? ' — молчит' : ''}. ${flat(b.logic)}${b.second ? ' ' + flat(b.second) : ''}`, ''); for (const m of b.marks) L.push(`- «${flat(m.text)}»${m.ru && flat(m.ru) !== flat(m.text) ? ` — ${flat(m.ru)}` : ''} · ${m.n || 'утверждённое'} · ${flat(m.place)}`); L.push(''); } }
writeFileSync(at('../weave/WRITING_2026-12-29.md'), L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n'); console.log('построек', B.length, 'новых слов', words.length, 'рисунков', draw.length, 'выдуманного', own.length);
