// ═══════════════════════════════════════
// ЗАПИСКИ — 132 листка и вещи архива, который ветер разнёс из сгоревшей библиотеки по городку (тексты — src/content/lore.js, слово в слово). Замысел — weave/NOTES_3D_2026-12-30.md.
//   Каждую что-то держит: камень, гвоздь, лёд, кот. Слово автора 30.12: «Записки не сжигать» — огонь съедает то, что держало, а записка остаётся лежать на пепле целой.
//   Записку не забирают: прочёл — на ней бирка с номером, а в описи — строка (opisform.js). Опись мира ведёт сам странник (weave/MOTIFS.md, П1); мир этого не говорит.
// Здесь — память и слова; ход и рисунок — scrapgame.js, сами вещи — scraps_a … scraps_f.js, общее для них — scrapkit.js.
//   Поля вещи K: build(m, q) — вся вещь, кроме главного листа; paper — главный лист: { look: {…sheet}, words: {…write}, held: поза или q => поза, ash: поза на пепле, draw(m, on, q) — что ещё на листе };
//   нет paper — вещь рисует всё сама; before — секунд на ответ вещи до бумаги; flees — живое: уходит раньше огня (scrapgame.js); view — с какой дали собирать каждый кадр (130); reach — с какой дали видно «осмотреть» (58);
//   eye: [x, y, z] или q => […] — куда смотреть; r, size — размах для взгляда; feet: [[x, z, r]] — упоры; tag: { p, yaw, lies } и tagAsh — где бирка; hit: 'glass' … — чем отзывается (soundgrain.js BODY);
//   loop: { every, body, soft, lv, R, rate } — свой тихий звук рядом; rest — через сколько секунд после E вещь снова в покое (4)
// ═══════════════════════════════════════
import { loreItems } from '../src/content/lore.js';
import { SCRAP_AT, OWN_FIRE } from './scraptable.js';
import { THINGS as A } from './scraps_a.js';
import { THINGS as B } from './scraps_b.js';
import { THINGS as C } from './scraps_c.js';
import { THINGS as D } from './scraps_d.js';
import { THINGS as E } from './scraps_e.js';
import { THINGS as F } from './scraps_f.js';

export const SCRAPS = { ...A, ...B, ...C, ...D, ...E, ...F };
for (const id of OWN_FIRE) if (SCRAPS[id]) SCRAPS[id].fire = true;
// заняты сами собой (пластинка, лента, таймер, пар, стрелка, палец): при «меньше движения» стоят, отвечают — как все
export const BUSY = ['l13', 'l17', 'l23', 'l35', 'l80', 'l102', 'eg_Л6']; for (const id of BUSY) if (SCRAPS[id]) SCRAPS[id].busy = true;
export { SCRAP_AT };
const TEXT = new Map(loreItems.map(q => [q.id, q.text]));
export const TOTAL = loreItems.length, textOf = id => TEXT.get(id) || '';
// на карточке абзацы — одним листом: пустая строка между ними, а не перелистывание
export const cardOf = id => textOf(id).replace(/\n\n+/g, '\n\u00a0\n');

// ── ПАМЯТЬ ── что внесено, по порядку: место в списке и есть номер
export const NOTES_KEY = 'ardet3d_notes', noteMem = { got: [] };
const clean = L => (Array.isArray(L) ? [...new Set(L)].filter(id => TEXT.has(id)) : []);
export function loadNotes(d) { noteMem.got = clean(d && d.got); }
// sham — список подставной (?notes=12): смотрят, а не находят; в память не пишется
export function saveNotes() { if (noteMem.sham) return; let was = []; try { was = clean((JSON.parse(localStorage.getItem(NOTES_KEY) || 'null') || {}).got); } catch (e) { /* испорчена — считается пустой: иначе не запомнилось бы больше ничего */ } try { for (const id of was) if (!noteMem.got.includes(id)) noteMem.got.push(id); localStorage.setItem(NOTES_KEY, JSON.stringify({ got: noteMem.got })); } catch (e) { /* не помнится */ } }
try { loadNotes(JSON.parse(localStorage.getItem(NOTES_KEY) || 'null')); } catch (e) { /* заново */ }
export const noteNo = id => noteMem.got.indexOf(id) + 1;
export function noteGot(id) { if (!TEXT.has(id) || noteNo(id)) return false; noteMem.got.push(id); saveNotes(); return true; }
export function _resetNotes(got = []) { noteMem.got = clean(got); }
