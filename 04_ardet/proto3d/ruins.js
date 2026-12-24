// ═══════════════════════════════════════
// ГОРОДОК В РАЗВАЛИНАХ — после полного круга (weave/TOWN_RUINS_2026-12-24.md). Слово автора 9.07: «сделав полный цикл и
// вернувшись в провинциальный город, игрок увидит, что остался лишь костёр и шут на фоне постиндустриальных развалин. без
// изначального тиражирования». Круг — от костра до костра: был у костра городка, прошёл за огонь края и вернулся — упал (дома просыпаешься
// уже в развалинах) или вышел назад пешком. Кто у костра не был, того падение возвращает в целый городок: терять ему нечего.
//   Остановись — и вернётся. В груде каждого места скрыта одна целая вещь — та, о которой говорил осмотр. Осматривал место до того, как
//   его не стало (канон 16.11: «осмотренное остаётся»), — она стоит сразу. Не смотрел — проступает точками под неподвижным взглядом, как
//   у подделок проступает шов (main.js potStill), только наоборот: подделка под взглядом редеет, вещь — собирается. Бумага у неё — один
//   уцелевший абзац прежних слов, дословно. Счёта и подсказок нет.
//   Не насовсем: развалины живут, пока открыта страница. Со следующим входом городок цел — но у вещей, чью гибель странник видел,
//   на бумаге печать канона «ВЗАМЕН УТРАЧЕННОГО» («вещь оказывается дубликатом, выданным взамен утраченного»).
// Новых слов нет. Для снимков: ?town=ruins|whole, ?seen=all|none|id,id — память браузера они не меняют.
// ═══════════════════════════════════════
import { lookCount } from '../src/world/relook.js';
import { locations } from '../src/world/locations.js';
import { RUIN_HOME } from './ruin_home.js';
import { RUIN_BLOCK } from './ruin_block.js';
import { RUIN_NEAR } from './ruin_near.js';
import { RUIN_WEST } from './ruin_west.js';
import { RUIN_ROAD } from './ruin_road.js';
import { RUIN_EAST } from './ruin_east.js';

// остаётся как было, со своими словами и делами: огонь и W — слово автора; земля не разваливается (ямы, русло, озеро, спуски, равнина); пифос —
// «бочка показывает, что можно жить без здания» (философия §8); мох помнит; врата вросли и открыты всегда — на них городок стоит (DRAMATURGY);
// крест с тёплым камнем; колодец — та же земля; автобус и стена афиш — память о погибших: её не ломают и печатей на неё не ставят
export const RUIN_KEEP = new Set(['campfire', 'jester_home', 'luna_tag', 'firelog', 'pithos', 'crater', 'riverbed', 'lake', 'pit', 'basement', 'crypt', 'nocturnal', 'altar', 'lc_gate', 'gates', 'cross', 'town_well', 'bus', 'posterwall']);
// дела, которым нужен тот, кого больше нет: рука Лунного над равниной
export const RUIN_NO_DEED = new Set(['nocturnal']);
// строки развалин — как в TOWN_BUILDS: [место, сборщик, мера, сдвиг, упоры, поляна, что нужно]; груда собирается всегда. В последнем — своё:
//   whole { at: [x, y, z], r, size, build(m, g), live(m, tk, g), words: [начала абзацев осмотра] или words(место), stamp } — целая вещь отдельной формой (меры строки, пересекаться с
//   грудой не должна), где на неё смотреть, что остаётся на бумаге; live — её живое, пока она стоит (мигает курсор); feet — её упоры, пока она стоит; forAll — стоит сразу у всех;
//   things [{ id, at, r, words(место по id) }] — что нашёл сам: без печати; clears — ещё поляны, если одной мало; ledge — с краёв не шагнуть
export const RUIN_ROWS = [...RUIN_HOME, ...RUIN_BLOCK, ...RUIN_NEAR, ...RUIN_WEST, ...RUIN_ROAD, ...RUIN_EAST];
export const RUIN_IDS = new Set(RUIN_ROWS.map(r => r[0]));
// печати канона (NEUROSTYLE_ROTAPRINT, «Печати»): каждая — только там, где говорит своё
export const STAMPS = { quenched: 'ПОГАШЕНО', archive: 'ХРАНИТЬ ВЕЧНО.\nВЫДАЧЕ НЕ ПОДЛЕЖИТ', returned: 'ВЕРНУТЬ ПОДАТЕЛЮ.\nПОДАТЕЛЬ ВЫБЫЛ', once: 'ПОВТОРНО\nНЕ ВЫДАЁТСЯ', replaced: 'ВЗАМЕН\nУТРАЧЕННОГО' };

// ── что помнится. mem — в браузере: был ли у костра городка; lost — чью гибель видел. run — пока открыта страница ──
const KEY = 'ardet3d_town';
export const townMem = { fire: false, lost: [] };
export const townRun = { gone: false, seen: new Set(), found: new Set() };
export function loadTown(d) { townMem.fire = !!(d && d.fire); townMem.lost = d && Array.isArray(d.lost) ? [...new Set(d.lost.filter(id => typeof id === 'string' && RUIN_IDS.has(id)))] : []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(townMem)); } catch (e) { /* не помнится */ } };
try { loadTown(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* не помнится */ }
let townQ = null, seenQ = null;
export function ruinFlags(Q) { const t = Q.get('town'), s = Q.get('seen'); townQ = t === 'ruins' || t === 'whole' ? t : null; seenQ = s === null ? null : s === 'all' || s === 'none' ? s : new Set(s.split(',')); }

export const townGone = () => (townQ ? townQ === 'ruins' : townRun.gone);
// постоял у костра городка — круг начат
export const FIRE_NEAR = 130;
export function noteFire() { if (townQ || townMem.fire) return; townMem.fire = true; save(); }
// вернулся из-за огня: круг замкнут — если начинался у костра (следующий начнётся у него же). Осмотренное до этой минуты остаётся стоять; осмотр самих развалин ничего к нему не прибавит
export function circleDone() {
  if (townQ) return townGone();                               // снимок: памяти не трогаем
  if (!townMem.fire || townRun.gone) return townRun.gone;
  townRun.gone = true; townMem.fire = false; townRun.seen = new Set(RUIN_ROWS.filter(r => lookCount(r[0]) > 0 || ((r[6] || {}).whole || {}).forAll).map(r => r[0]));       // что стоит у всех, то все и видели: дом, ящик у него, мусорка
  for (const id of townRun.seen) if (!townMem.lost.includes(id)) townMem.lost.push(id);
  save(); return true;
}
// лист обновился под рукой (канцелярия, shell.js resume): странник стоит где стоял — и развалины вокруг него те же
export const runSnap = () => (townRun.gone ? { seen: [...townRun.seen], found: [...townRun.found] } : null);
export function runBack(d) { if (!d) return; const ids = a => new Set((Array.isArray(a) ? a : []).filter(id => RUIN_IDS.has(id))); townRun.gone = true; townRun.seen = ids(d.seen); townRun.found = ids(d.found); }
const seenNow = id => (seenQ === 'all' ? true : seenQ === 'none' ? false : seenQ ? seenQ.has(id) : townQ === 'ruins' ? lookCount(id) > 0 : townRun.seen.has(id));
export const wholeStands = (id, o) => !!o.forAll || seenNow(id) || townRun.found.has(id);
export function noteFound(id) { townRun.found.add(id); if (townQ || !RUIN_IDS.has(id) || townMem.lost.includes(id)) return; townMem.lost.push(id); save(); }
// цел ли городок, а вещь — уже дубликат: её прежнюю странник видел в развалинах
export const isCopy = id => !townGone() && townMem.lost.includes(id);

// вещь проступает: странник рядом и взгляд стоит на ней дольше срока покоя (still — секунд покоя, need — срок); отвернулся раньше — уходит обратно
// в груду. q — { X, Y, Z, R, k, kept }; отдаёт true в миг, когда встала вся: дальше она стоит сама. kept — странник открыл её бумагу, не дождавшись:
// прочитанное остаётся («осмотренное остаётся»), и вещь досбирается, куда бы он потом ни смотрел
export const WHOLE = { R: 84, FAR: 3.6, RISE: 1.8, FALL: 1.2, DY: 60, AT: 12 };                       // R — с какого расстояния (у большой вещи — дальше: её мера × FAR), DY — и с какой высоты
export function wholeStep(q, { eye, fwd, still, need, cone, dt }) {
  if (q.k >= 1 || dt <= 0) return false;
  if (q.kept) { q.k = Math.min(1, q.k + dt / WHOLE.RISE); return q.k >= 1; }
  const dx = q.X - eye[0], dz = q.Z - eye[2], d = Math.hypot(dx, dz), seen = d < WHOLE.AT || (fwd[0] * dx + fwd[2] * dz) / (d * Math.hypot(fwd[0], fwd[2]) || 1) > cone;
  q.k = d < q.R && seen && still > need && Math.abs(q.Y - eye[1]) < WHOLE.DY ? Math.min(1, q.k + dt / WHOLE.RISE) : Math.max(0, q.k - dt / WHOLE.FALL);
  return q.k >= 1;
}

// таблица форм сейчас: rows — прежние строки (у одного места их бывает две — берётся первая). В развалинах место городка — либо строка развалины,
// либо прежняя, если остаётся; нет ни того ни другого — нет и места: старой маленькой копией оно не вернётся
export function townRows(rows, ruin, inTown) {
  if (!ruin) return rows;
  return [...RUIN_ROWS, ...rows.filter(r => !RUIN_IDS.has(r[0]) && (RUIN_KEEP.has(r[0]) || !inTown(r[0])))];
}
// вещь мира в развалинах: стоит ли её рисунок. Прочь — жители и их вещи, карточки мест с развалиной, квартал, линия неба и мост городка;
// деревья, следы и всё, что за городком, — как было. T — вещь world.js thingsIn, inT — в городке ли точка
export function ruinThing(T, inT) {
  if (!inT(T.ax, T.gy)) return true;
  if (T.kind === 'место') return RUIN_KEEP.has(T.id);
  return !['вещь жителя', 'квартал', 'линия неба', 'мост'].includes(T.kind);
}
// тёплое карточек в развалинах не светит: огонь в городке один. R — и за кромкой тоже: табличка с девятью огнями на южной тропе видна из него
export const DARK_R = 420;
export const ruinDark = (T, B) => T.id !== 'campfire' && T.ax > B.x0 - DARK_R && T.ax < B.x1 + DARK_R && T.gy > B.y0 - DARK_R && T.gy < B.y1 + DARK_R;
// абзацы осмотра дословно: по началу абзаца; слова места — живые (правка канцелярии меняет их на ходу). Правка сменила и начало — абзац берётся по
// своему месту: nums — номера этих абзацев в исходных словах (PARA)
const parts = look => String(look || '').split('\n\n').map(s => s.trim()).filter(Boolean);
export function paragraphs(look, starts, nums = []) {
  const all = parts(look);
  return starts.map((b, i) => all.find(s => s.startsWith(b)) || all[nums[i]]).filter(Boolean).join('\n\n');
}
export const PARA = new Map(RUIN_ROWS.filter(r => Array.isArray(((r[6] || {}).whole || {}).words)).map(r => { const l = locations.find(q => q.id === r[0]), all = parts(l && l.look); return [r[0], r[6].whole.words.map(b => all.findIndex(s => s.startsWith(b)))]; }));
// окно дома ночью: крыши нет — и лунный свет лежит везде, а не «на полу квадратом»; слова прежние, до этого места
export const roofless = look => { const i = String(look || '').indexOf(';'); return i < 0 ? look : look.slice(0, i) + '.'; };
// цели развалины: целая вещь и найденное. l — место, find — место по id, at — точка формы → мир; high — видно только с её высоты (лестница)
export function ruinTargets(row, l, find, at) {
  const o = row[6] || {}, k = row[2], out = [], put = (q, p) => { const [X, Y, Z] = at(p); out.push(Object.defineProperties({ ruin: true, X, Y, Z, name: '', stamp: '', act: '' }, Object.getOwnPropertyDescriptors(q))); }, w = o.whole, say = () => (!w || !w.words ? '' : typeof w.words === 'function' ? w.words(l) : paragraphs(l.look, w.words, PARA.get(l.id)));   // слова — геттером, а не копией
  if (say()) put({ id: l.id, get look() { return say(); }, get name() { return l.name || ''; }, act: STAMPS[w.stamp] || '', r: Math.max(22, (w.r || 8) * k), size: (w.size || w.r || 6) * k, whole: true }, w.at);
  for (const h of o.things || []) if (h.words(find)) put({ id: h.id, get look() { return h.words(find); }, r: Math.max(18, h.r * k), size: h.r * k }, h.at);
  return out;
}
