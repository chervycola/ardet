// Какие буквы нужны набору: собирает все места городка и колец с их надписями и пишет need.json — гарнитура → знаки, что стоят в мире. Дальше — bake.py.
//   node tools/type/need.mjs          — собрать need.json
//   node tools/type/need.mjs --check  — только проверить: чего не хватает в typefaces.js и в прописях
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collectWriting } from './collect.mjs';
const here = p => fileURLToPath(new URL(p, import.meta.url)), W = await collectWriting(), need = {};
for (const q of W.said) if (q.face) (need[q.face] ||= new Set()), [...q.text].forEach(c => c !== ' ' && need[q.face].add(c));
const out = Object.fromEntries(Object.entries(need).map(([f, s]) => [f, [...s].sort().join('')]));
if (process.argv.includes('--check')) console.log('не хватает:', W.missing.length ? W.missing.map(q => `${q.face || q.pen}: ${q.ch} («${q.text}»)`).join('; ') : 'ничего');
else { writeFileSync(here('./need.json'), JSON.stringify(out, null, 1) + '\n'); for (const [f, s] of Object.entries(out)) console.log(f.padEnd(8), [...s].length, s); }
