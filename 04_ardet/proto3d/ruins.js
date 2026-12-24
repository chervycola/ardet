// ═══════════════════════════════════════
// ГОРОДОК В РАЗВАЛИНАХ — после полного круга (weave/TOWN_RUINS_2026-12-24.md). Слово автора 9.07: «сделав полный цикл и
// вернувшись в провинциальный город, игрок увидит, что остался лишь костёр и шут на фоне постиндустриальных развалин. без
// изначального тиражирования». Полный круг — путь, который в объёме уже есть: городок → кольца → партия с W → огонь → падение → дом;
// упал хоть раз (edge.js edgeMem.falls) — дома просыпаешься уже в развалинах.
// Здесь — что от городка остаётся как было, что убрано, чем подменены формы и чью бумагу ещё можно открыть.
//   Осмотренное остаётся (канон, слово автора 16.11): в развалине цела одна вещь — если странник это место осматривал
//   (src/world/relook.js lookCount). Её бумага — прежние слова дословно, с печатью канона. Не смотрел — ни вещи, ни имени, ни бумаги.
// Новых слов в развалинах нет. Для снимков: ?town=ruins|whole, ?seen=all|none|id,id — память браузера они не меняют.
// ═══════════════════════════════════════
import { lookCount } from '../src/world/relook.js';
import { RUIN_HOME } from './ruin_home.js';
import { RUIN_BLOCK } from './ruin_block.js';
import { RUIN_NEAR } from './ruin_near.js';
import { RUIN_WEST } from './ruin_west.js';
import { RUIN_EAST } from './ruin_east.js';

// остаётся как было, со своими словами и делами: огонь и W — слово автора; земля не разваливается (ямы, русло, озеро, спуски, равнина);
// пифос — «бочка показывает, что можно жить без здания» (философия §8); мох помнит; табличка дороги переживает дорогу
export const RUIN_KEEP = new Set(['campfire', 'jester_home', 'luna_tag', 'firelog', 'pithos', 'crater', 'riverbed', 'lake', 'pit', 'basement', 'crypt', 'nocturnal', 'altar', 'lc_gate']);
// кого больше нет: фигуры городка. Их след, если с ними говорили или смотрели на них, — у развалин (o.traces строки)
export const RUIN_GONE = new Set(['sol_home', 'elder_home', 'nocturnal_home', 'folk_prompter', 'folk_lostfound']);
// строки развалин — как в TOWN_BUILDS: [место, сборщик, мера, сдвиг, упоры, поляна, что нужно]; сборщику третьим доводом —
// { live, face, whole, seen(id) }. Своё в последнем: whole { at: [x, y, z], r, size } — где стоит целая вещь (меры формы),
// stamp — печать на бумаге, traces [{ id, at, r }] — следы людей, things [{ id, at, r, words(место по id) }] — что нашёл сам: без печати, вещь на месте
export const RUIN_ROWS = [...RUIN_HOME, ...RUIN_BLOCK, ...RUIN_NEAR, ...RUIN_WEST, ...RUIN_EAST];
export const RUIN_IDS = new Set(RUIN_ROWS.map(r => r[0]));

// печати канона (NEUROSTYLE_ROTAPRINT): «документы края: мир горит по акту, огонь оформлен»; «гасят марки, долги и огонь»
export const ACT = 'ПОДЛИННИК УНИЧТОЖЕН\nПО АКТУ', QUENCHED = 'ПОГАШЕНО';

let townQ = null, seenQ = null;
export function ruinFlags(Q) { const t = Q.get('town'), s = Q.get('seen'); townQ = t === 'ruins' || t === 'whole' ? t : null; seenQ = s === null ? null : s === 'all' || s === 'none' ? s : new Set(s.split(',')); }
// упал за краем хоть раз — городка больше нет
export const townGone = falls => (townQ ? townQ === 'ruins' : falls > 0);
// осматривал ли странник это место до того, как его не стало
export const ruinSeen = id => (seenQ === 'all' ? true : seenQ === 'none' ? false : seenQ ? seenQ.has(id) : lookCount(id) > 0);

// таблица форм городка сейчас: rows — прежние строки; ruin — городка нет. Места, которым развалина ещё не собрана, пропадают совсем —
// и не печатаются снова прежними
export function townRows(rows, ruin, inTown) {
  if (!ruin) return rows;
  return [...RUIN_ROWS, ...rows.filter(r => !RUIN_IDS.has(r[0]) && (RUIN_KEEP.has(r[0]) || !inTown(r[0])))];
}
// вещь мира в развалинах: стоит ли её рисунок. Прочь — жители и их вещи, карточки мест с развалиной, квартал, линия неба и мост городка;
// деревья, следы и всё, что за городком, — как было. T — вещь world.js thingsIn, inT — в городке ли точка
export function ruinThing(T, inT) {
  if (!inT(T.ax, T.gy)) return true;
  if (T.kind === 'место') return RUIN_KEEP.has(T.id);
  if (T.kind === 'вещь жителя' || T.kind === 'квартал' || T.kind === 'линия неба' || T.kind === 'мост') return false;
  return true;
}
// цели развалины: целая вещь и следы людей. row — строка, l — место, find — место по id, at — точка формы [x, y, z] → мир
export function ruinTargets(row, l, find, at) {
  const o = row[6] || {}, k = row[2], out = [];
  const paper = (L, w, name) => ({ id: L.id, ruin: true, X: 0, Y: 0, Z: 0, name, get look() { return L.look || ''; }, stamp: '', act: o.stamp || ACT, r: Math.max(22, (w.r || 8) * k), size: (w.size || w.r || 6) * k, at: at(w.at) });
  if (o.whole && l.look && ruinSeen(l.id)) out.push(paper(l, o.whole, l.name || ''));
  for (const t of o.traces || []) { const L = find(t.id); if (L && L.look && ruinSeen(t.id)) out.push(paper(L, t, L.npc && !String(L.npc).startsWith('folk_') ? '' : L.name || '')); }
  for (const h of o.things || []) { const look = h.words(find); if (look) out.push({ id: h.id, ruin: true, X: 0, Y: 0, Z: 0, name: '', look, stamp: '', act: '', r: Math.max(18, h.r * k), size: h.r * k, at: at(h.at) }); }
  for (const q of out) { [q.X, q.Y, q.Z] = q.at; delete q.at; }
  return out;
}
