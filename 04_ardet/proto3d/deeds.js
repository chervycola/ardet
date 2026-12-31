// ═══════════════════════════════════════
// ДЕЛА У МЕСТ В ОБЪЁМЕ. У прежней игры у места есть своё дело («✦ ИСПОЛЬЗОВАТЬ» или своё слово: «╫ ПОДЕРЖАТЬ
// ЛЕСТНИЦУ», «§ ПОДШИВКА») — сцена из world/useActions.js. Здесь — то же дело той же сценой: слова канона дословно,
// фигура, которая ещё не представилась, в сцене без имени (names.js byName). У жителя, у которого есть и разговор,
// F — дело, разговор — за осмотром (как у прежней игры: подсказка F зовёт дело раньше разговора, ui.js nextWord).
// Вещь отвечает делу без слов — тем, что в её сцене уже сказано: огонь оседает, как весы под гирей, и выпрямляется;
// круги идут к бросившему; монета звякает о сухое дно и ложится к остальным; ворон клюёт воздух; машинист смотрит
// на ручку. Сколько раз дело сделано, помнится (своя память объёма): монеты лежат, корка на ветке остаётся.
// Седьмое приношение — у того, кто был у мохового алтаря, говорит костёр (clauses.js fireSpeaks).
// Бумаги «Последнего пункта» (world/clauses.js): из шести в объёме берут одну — купон «Дейли-Портик», кольцо 8, юг. Его третий пункт погода умеет исполнить буквально: «Подписчику не отображается то, что
// не в его власти: дождь, песок, молнии. Идти они при этом продолжают» (content/clauses.js:105). Оторвал — корешок в кармане, капель и молний не видно (weather.js skyMem.sub → AIR.hide), а всплески, круги,
// лужи и звук — на месте. Отказ — «сожжением корешка в огне городка» (там же :107): дело у костра то же самое — «бросаешь в огонь то, что нашлось в кармане», а в кармане корешок. Он и идёт в счёт приношений.
// ═══════════════════════════════════════
import { useTexts } from '../src/world/useActions.js';
import { byName } from '../src/world/names.js';
import { fireSpeaks, useClause, burnCopy, burnLabel, isOn, saveClauses, loadClauses } from '../src/world/clauses.js';
import { skyMem, saveSky } from './weather.js';
import { DICE, diceText } from '../src/content/aftermath.js';
import { saveResidents, loadResidents } from '../src/world/folkResidents.js';

// дела, у которых свой ход в объёме или его пока нет: сесть, лечь, дом, лодка, номерок «до востребования»,
// просьба у огня Шута, врата (их строка — тому, кто вышел ногами), прочие бумаги «Последнего пункта»
// и возраст на вывеске страхования (его называют в строке ответа — её в объёме нет)
const SKIP = new Set(['pithos_lie', 'pithos_sleep', 'sit_log', 'house_exit', 'house_enter', 'gates_pass', 'boat_ride', 'mail_1889', 'fire_ask', 'fire_yield', 'age_ask']);
// спуски прежней игры, чьей изнанки в объёме ещё нет (src/world/underside.js DESCENTS без DOWN объёма): у прежней игры
// первое дело — сцена, второе — вниз; здесь сцена встаёт один раз за заход, вниз — когда изнанка будет
export const ONCE = new Set(['greenpit', 'basement_door', 'crypt_descend', 'church_candle', 'pizzeria_enter', 'gas_grate_down', 'factory_hatch_down', 'sazan_down']);
export const DEED_LABEL = '✦ использовать';

// ── КУПОН «ДЕЙЛИ-ПОРТИК» ── подписи, слова и счёт — прежней игры; память бумаг — своя, рядом с памятью погоды: одно без другого не живёт
const COUPON = 'portik', PAPER_KEY = 'ardet3d_clauses';
try { loadClauses(JSON.parse(localStorage.getItem(PAPER_KEY) || 'null')); } catch (e) { /* не помнится */ }
export const stubHeld = () => isOn(COUPON);                // корешок при страннике
skyMem.sub = stubHeld();
// дело бумаги: оторвать купон либо бросить корешок в огонь; у прочих дел — null. fresh — случилось: держишь корешок — второй раз не рвут, отвечает только бумага («Купон оторван. Корешок при тебе»)
export function paperDo(key) {
  const had = stubHeld(), r = key === 'lc_' + COUPON ? useClause(COUPON) : key === 'campfire_throw' && had ? burnCopy(COUPON) : null; if (!r) return null;
  const fresh = stubHeld() !== had;
  if (fresh) { skyMem.sub = stubHeld(); saveSky(); try { localStorage.setItem(PAPER_KEY, JSON.stringify(saveClauses())); } catch (e) { /* не помнится */ } }
  return { name: r.title, look: r.text, fresh };
}

// подпись дела, как у прежней игры, строчными: «<i>╫</i>ПОДЕРЖАТЬ ЛЕСТНИЦУ» → «╫ подержать лестницу». У костра с корешком в кармане — «✕ в огонь: корешок»
export function labelOf(l) {
  const s = l && l.useAction === 'campfire_throw' && stubHeld() ? burnLabel() : l && l.useLabel;
  if (!s) return DEED_LABEL;
  const m = /<i>(.*?)<\/i>\s*(.*)$/.exec(s);
  return (m ? m[1] + ' ' + m[2].toLowerCase() : String(s).toLowerCase()).trim();
}
// дело места: ключ и подпись; нет своего дела или оно идёт своим ходом — null
export function deedOf(l) {
  if (!l) return null;
  const key = l.useAction;
  if (key === 'lc_' + COUPON) return { key, once: false };
  if (!key || typeof key !== 'string' || SKIP.has(key) || key.startsWith('lc_') || /_(flip|around)$/.test(key) || !useTexts[key]) return null;
  return { key, once: ONCE.has(key) };
}
// сцена дела: заголовок и слова (текст у жителя бывает живым — читается один раз)
export function sceneOf(key) {
  const e = byName(useTexts[key]);
  return e ? { name: e.title || '', look: String(e.text || '') } : null;
}

// ── память ──
// day — сутки объёма, прожитые за всё время (у жителей обжиг ждёт следующих суток); дела жителей помнятся своей памятью
const KEY = 'ardet3d_deeds', RES_KEY = 'ardet3d_residents';
export const deedMem = { n: {}, day: 0 };
// разбор сохранённого: дела, сутки и сутки пролёта над кухней (tulip.js) — всё, что пишет save()
export function loadDeeds(d) {
  deedMem.n = d && d.n && typeof d.n === 'object' ? d.n : {}; deedMem.day = d && Number.isFinite(d.day) ? d.day : 0;
  if (d && Number.isFinite(d.plane)) deedMem.plane = d.plane; else delete deedMem.plane;
}
try { loadDeeds(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* не помнится */ }
try { loadResidents(JSON.parse(localStorage.getItem(RES_KEY) || 'null')); } catch (e) { /* не помнится */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(deedMem)); } catch (e) { /* не помнится */ } };
export const saveRes = () => { try { localStorage.setItem(RES_KEY, JSON.stringify(saveResidents())); } catch (e) { /* не помнится */ } };
export function nextDay() { deedMem.day++; save(); }
// самолёт над кухней с тюльпаном (tulip.js): в какие сутки уже прошёл — раз за ночь, и после перезагрузки тоже
export const planeDay = () => (Number.isFinite(deedMem.plane) ? deedMem.plane : -1);
export function notePlane(day) { deedMem.plane = day; save(); }
export const deedCount = key => deedMem.n[key] || 0;
export function noteDeed(key) { deedMem.n[key] = deedCount(key) + 1; save(); return deedMem.n[key]; }
export function _resetDeeds() { deedMem.n = {}; deedMem.day = 0; delete deedMem.plane; }

// что показать по делу: у костра с седьмого приношения — речь огня тому, кто был у алтаря; кубик в ящике военной
// игры выпадает настоящий (у прежней игры — так же, main.js; без случая там единица)
export function deedScene(key, n, altar, rand = Math.random) {
  if (key === 'campfire_throw' && fireSpeaks(n, altar, false)) return { ...sceneOf('campfire_sermon'), sermon: true };   // ничего не брошено: огонь не оседает
  if (key === 'dice_roll') return { name: DICE.title, look: diceText(1 + Math.floor(rand() * 6)) };
  return sceneOf(key);
}

// отклики без слов — в deedfx.js (без зависимостей: его берут и формы)
export * from './deedfx.js';
