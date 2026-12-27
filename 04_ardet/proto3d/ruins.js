// ═══════════════════════════════════════
// ГОРОДОК НА ПЕПЕЛИЩЕ — что стоит на месте сгоревшего (weave/BURN_2026-12-27.md, прежде — weave/TOWN_RUINS_2026-12-24.md). Слово автора 9.07:
// «сделав полный цикл и вернувшись в провинциальный город, игрок увидит, что остался лишь костёр и шут на фоне постиндустриальных развалин»;
// 27.12: «костёр пусть пока остаётся после любых приключений, но идея с пропажей объектов актуальная», «оставить вещи». Место сгорает само по
// себе, когда до него дошёл огонь (burn.js), и больше не возвращается; костёр и W — остаются всегда.
//   Остановись — и вернётся. В груде каждого места скрыта одна целая вещь — та, о которой говорил осмотр. Осматривал место до огня
//   (канон 16.11: «осмотренное остаётся») — она стоит сразу. Не смотрел — проступает точками под неподвижным взглядом, как у подделок
//   проступает шов (main.js potStill), только наоборот: подделка под взглядом редеет, вещь — собирается. Бумага у неё — один уцелевший
//   абзац прежних слов, дословно. Счёта и подсказок нет.
// Новых слов нет. Для снимков: ?town=ruins|whole (или ?burn=, burn.js), ?seen=all|none|id,id — память браузера они не меняют.
// ═══════════════════════════════════════
import { burnMem } from './burn.js';
import { locations } from '../src/world/locations.js';
import { RUIN_HOME } from './ruin_home.js';
import { RUIN_BLOCK } from './ruin_block.js';
import { RUIN_NEAR } from './ruin_near.js';
import { RUIN_WEST } from './ruin_west.js';
import { RUIN_ROAD } from './ruin_road.js';
import { RUIN_EAST } from './ruin_east.js';

// остаётся как было, со своими словами и делами: огонь и W — слово автора; земля не разваливается (ямы, русло, озеро, спуски, равнина); пифос —
// «бочка показывает, что можно жить без здания» (философия §8); мох помнит; врата вросли и открыты всегда — на них городок стоит (DRAMATURGY);
// крест с тёплым камнем; колодец — та же земля; Sol не съезжает и не горит: огонь дошёл до него — и он восходит (solrise.js, слово автора 27.12); автобус и стена афиш — память о погибших: её не ломают и печатей на неё не ставят
export const RUIN_KEEP = new Set(['campfire', 'jester_home', 'luna_tag', 'firelog', 'pithos', 'crater', 'riverbed', 'lake', 'pit', 'basement', 'crypt', 'nocturnal', 'sol_home', 'altar', 'lc_gate', 'gates', 'cross', 'town_well', 'bus', 'posterwall']);
// дела, которым нужен тот, кого больше нет: рука Лунного над равниной
export const RUIN_NO_DEED = new Map([['nocturnal', 'nocturnal_home']]);
// строки развалин — как в TOWN_BUILDS: [место, сборщик, мера, сдвиг, упоры, поляна, что нужно]; груда собирается всегда. В последнем — своё:
//   whole { at: [x, y, z], r, size, build(m, g), live(m, tk, g), words: [начала абзацев осмотра] или words(место), stamp } — целая вещь отдельной формой (меры строки, пересекаться с
//   грудой не должна), где на неё смотреть, что остаётся на бумаге; live — её живое, пока она стоит (мигает курсор); feet — её упоры, пока она стоит; forAll — стоит сразу у всех;
//   things [{ id, at, r, words(место по id) }] — что нашёл сам: без печати; clears — ещё поляны, если одной мало; ledge — с краёв не шагнуть
export const RUIN_ROWS = [...RUIN_HOME, ...RUIN_BLOCK, ...RUIN_NEAR, ...RUIN_WEST, ...RUIN_ROAD, ...RUIN_EAST];
export const RUIN_IDS = new Set(RUIN_ROWS.map(r => r[0]));
// печати канона (NEUROSTYLE_ROTAPRINT, «Печати»): каждая — только там, где говорит своё
export const STAMPS = { quenched: 'ПОГАШЕНО', archive: 'ХРАНИТЬ ВЕЧНО.\nВЫДАЧЕ НЕ ПОДЛЕЖИТ', returned: 'ВЕРНУТЬ ПОДАТЕЛЮ.\nПОДАТЕЛЬ ВЫБЫЛ', once: 'ПОВТОРНО\nНЕ ВЫДАЁТСЯ' };

// стоит ли целая вещь сразу: у всех — forAll; у того, кто осматривал место до огня или уже поднял её из груды, — burn.js kept
let seenQ = null;
export function ruinFlags(Q) { const s = Q.get('seen'); seenQ = s === null ? null : s === 'all' || s === 'none' ? s : new Set(s.split(',')); }
export const wholeStands = (id, o) => !!o.forAll || (seenQ === 'all' ? true : seenQ === 'none' ? false : seenQ ? seenQ.has(id) : burnMem.kept.has(id));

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

// строка развалины места городка: чего в таблице нет — от того не остаётся ничего (маленькой копией место не вернётся)
export const ruinRowOf = id => RUIN_ROWS.find(r => r[0] === id) || null;
// горит ли вещь мира: место городка — если оно не из тех, что остаются; за городком — burnrings.js. T — вещь world.js thingsIn, inT — в городке ли точка.
// Озеро, следы на земле — земля
export function thingBurns(T, inT) {
  if (T.kind === 'место' && inT(T.ax, T.gy)) return !RUIN_KEEP.has(T.id);
  return !['озеро', 'след'].includes(T.kind);
}
// тёплое карточек в развалинах не светит: огонь в городке один. R — и за кромкой тоже: табличка с девятью огнями на южной тропе видна из него
export const DARK_R = 420;
export const ruinDark = (T, B) => T.id !== 'campfire' && T.ax > B.x0 - DARK_R && T.ax < B.x1 + DARK_R && T.gy > B.y0 - DARK_R && T.gy < B.y1 + DARK_R;
// абзацы осмотра дословно: по началу абзаца; слова места — живые (правка канцелярии меняет их на ходу). Правка сменила и начало — абзац берётся по
// своему месту: nums — номера этих абзацев в исходных словах (PARA)
const parts = look => String(look || '').split('\n\n').map(s => s.trim()).filter(Boolean);
export function paragraphs(look, starts, nums = []) {
  // { say } — не абзац целиком, а кусок его, дословно (многоточие — где оборвано); правка канцелярии убрала эти слова — абзац как он теперь есть
  const all = parts(look), has = b => (typeof b === 'object' ? (String(look || '').includes(b.say.replace(/^…|…$/g, '')) ? b.say : null) : all.find(s => s.startsWith(b)));
  return starts.map((b, i) => has(b) || all[nums[i]]).filter(Boolean).join('\n\n');
}
export const PARA = new Map(RUIN_ROWS.filter(r => Array.isArray(((r[6] || {}).whole || {}).words)).map(r => { const l = locations.find(q => q.id === r[0]), all = parts(l && l.look); return [r[0], r[6].whole.words.map(b => all.findIndex(s => (typeof b === 'object' ? s.includes(b.say.replace(/^…|…$/g, '')) : s.startsWith(b))))]; }));
// окно дома ночью: крыши нет — и лунный свет лежит везде, а не «на полу квадратом»; слова прежние, до этого места
export const roofless = look => { const i = String(look || '').indexOf(';'); return i < 0 ? look : look.slice(0, i) + '.'; };
// цели развалины: целая вещь и найденное. l — место, find — место по id, at — точка формы → мир; high — видно только с её высоты (лестница)
export function ruinTargets(row, l, find, at) {
  const o = row[6] || {}, k = row[2], out = [], put = (q, p) => { const [X, Y, Z] = at(p); out.push(Object.defineProperties({ ruin: true, X, Y, Z, name: '', stamp: '', act: '' }, Object.getOwnPropertyDescriptors(q))); }, w = o.whole, say = () => (!w || !w.words ? '' : typeof w.words === 'function' ? w.words(l) : paragraphs(l.look, w.words, PARA.get(l.id)));   // слова — геттером, а не копией
  if (say()) put({ id: l.id, get look() { return say(); }, get name() { return l.name || ''; }, act: STAMPS[w.stamp] || '', r: Math.max(22, (w.r || 8) * k), size: (w.size || w.r || 6) * k, whole: true }, w.at);
  for (const h of o.things || []) if (h.words(find)) put({ id: h.id, get look() { return h.words(find); }, r: Math.max(18, h.r * k), size: h.r * k }, h.at);
  return out;
}
