// ═══════════════════════════════════════
// ДЕЛА У МЕСТ В ОБЪЁМЕ. У прежней игры у места есть своё дело («✦ ИСПОЛЬЗОВАТЬ» или своё слово: «╫ ПОДЕРЖАТЬ
// ЛЕСТНИЦУ», «§ ПОДШИВКА») — сцена из world/useActions.js. Здесь — то же дело той же сценой: слова канона дословно,
// фигура, которая ещё не представилась, в сцене без имени (names.js byName). У жителя, у которого есть и разговор,
// F — дело, разговор — за осмотром (как у прежней игры: подсказка F зовёт дело раньше разговора, ui.js nextWord).
// Вещь отвечает делу без слов — тем, что в её сцене уже сказано: огонь оседает, как весы под гирей, и выпрямляется;
// круги идут к бросившему; монета звякает о сухое дно и ложится к остальным; ворон клюёт воздух; машинист смотрит
// на ручку. Сколько раз дело сделано, помнится (своя память объёма): монеты лежат, корка на ветке остаётся.
// Седьмое приношение — у того, кто был у мохового алтаря, говорит костёр (clauses.js fireSpeaks; бумаг «Последнего
// пункта» в объёме ещё не берут — карманы пусты).
// ═══════════════════════════════════════
import { useTexts } from '../src/world/useActions.js';
import { byName } from '../src/world/names.js';
import { fireSpeaks } from '../src/world/clauses.js';
import { DICE, diceText } from '../src/content/aftermath.js';

// дела, у которых свой ход в объёме или его пока нет: сесть, лечь, дом, лодка, номерок «до востребования»,
// просьба у огня Шута, врата (их строка — тому, кто вышел ногами), бумаги «Последнего пункта»
const SKIP = new Set(['pithos_lie', 'pithos_sleep', 'sit_log', 'house_exit', 'house_enter', 'gates_pass', 'boat_ride', 'mail_1889', 'fire_ask', 'fire_yield']);
export const DEED_LABEL = '✦ использовать';

// подпись дела, как у прежней игры, строчными: «<i>╫</i>ПОДЕРЖАТЬ ЛЕСТНИЦУ» → «╫ подержать лестницу»
export function labelOf(l) {
  const s = l && l.useLabel;
  if (!s) return DEED_LABEL;
  const m = /<i>(.*?)<\/i>\s*(.*)$/.exec(s);
  return (m ? m[1] + ' ' + m[2].toLowerCase() : String(s).toLowerCase()).trim();
}
// дело места: ключ и подпись; нет своего дела или оно идёт своим ходом — null
export function deedOf(l) {
  if (!l) return null;
  const key = l.useAction;
  if (!key || typeof key !== 'string' || SKIP.has(key) || key.startsWith('lc_') || /_(flip|around)$/.test(key) || !useTexts[key]) return null;
  return { key };
}
// сцена дела: заголовок и слова (текст у жителя бывает живым — читается один раз)
export function sceneOf(key) {
  const e = byName(useTexts[key]);
  return e ? { name: e.title || '', look: String(e.text || '') } : null;
}

// ── память ──
const KEY = 'ardet3d_deeds';
export const deedMem = { n: {} };
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.n && typeof d.n === 'object') deedMem.n = d.n; } catch (e) { /* не помнится */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(deedMem)); } catch (e) { /* не помнится */ } };
export const deedCount = key => deedMem.n[key] || 0;
export function noteDeed(key) { deedMem.n[key] = deedCount(key) + 1; save(); return deedMem.n[key]; }
export function _resetDeeds() { deedMem.n = {}; }

// что показать по делу: у костра с седьмого приношения — речь огня тому, кто был у алтаря; кубик в ящике военной
// игры выпадает настоящий (у прежней игры — так же, main.js; без случая там единица)
export function deedScene(key, n, altar, rand = Math.random) {
  if (key === 'campfire_throw' && fireSpeaks(n, altar, false)) return sceneOf('campfire_sermon');
  if (key === 'dice_roll') return { name: DICE.title, look: diceText(1 + Math.floor(rand() * 6)) };
  return sceneOf(key);
}

// отклики без слов — в deedfx.js (без зависимостей: его берут и формы)
export * from './deedfx.js';
