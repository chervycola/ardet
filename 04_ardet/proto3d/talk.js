// ═══════════════════════════════════════
// РАЗГОВОРЫ В ОБЪЁМЕ — те же реплики и тот же порядок, что у прежней игры (content/dialogues.js, ui/protocol.js):
// первый разговор; дочитан — второй; знакомство по имени (world/names.js: до «W.» в шапке пустая строка, после —
// имя). Окно — бумага осмотра (main.js), шапкой «Протокол беседы · …», репликой целиком, «Продолжить...» и «Уйти»,
// пометкой на полях. Слов своих нет. Чистое — без DOM: main.js рисует, проверки (test/proto3d.mjs) зовут прямо.
// Своя память в этом браузере (ключ ardet3d_talk), отдельно от сохранения прежней игры: та пишет своё целиком
// раз в полминуты, и общий ключ гонялся бы с ней. Упал за краем и проснулся дома — W в городке встречает «после возвращения»
// (слово автора 23.12: «Край и падение»): в первый раз — весь разговор, после следующих падений — его первая реплика; дальше — как шло.
// Дочитанное помнится по месту, а не по фигуре: у прежней игры W у костра городка и W у огня края — одна запись
// ('jester'), и дочитанный у огня разговор открывал в городке «Опять ты.» без первой встречи
// ═══════════════════════════════════════
import { pickTalk, protocolWhen } from '../src/ui/protocol.js';
import { hearLine, nameOf, blankName, personOf, saveNames, loadNames } from '../src/world/names.js';

const KEY = 'ardet3d_talk';
// back — упал и ещё не виделся с W: 'full' — впереди весь разговор «после возвращения», 'again' — его первая реплика
const BACK = ['full', 'again'], HOME = 'jester_home';
function load() {
  try {
    const d = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || '{}') || {};
    const arr = a => (Array.isArray(a) ? a.filter(x => typeof x === 'string') : []);
    return { talkedTo: arr(d.talkedTo), names: arr(d.names), read: arr(d.read), back: BACK.includes(d.back) ? d.back : null };
  } catch (e) { return { talkedTo: [], names: [], read: [], back: null }; }
}
export const talkMem = load();
loadNames(talkMem.names, talkMem.talkedTo);
// сутки в шапке — этого захода, как у прежней игры (её t идёт с нуля при каждой загрузке): не помнятся
let day = 1;
export const saveTalk = () => { talkMem.names = saveNames(); try { localStorage.setItem(KEY, JSON.stringify(talkMem)); } catch (e) { /* не помнится */ } };

// есть ли у места разговор
// Лунный молчит (решено автором 22.11: STYLE §10 п.11, TROUPE §5 п.3 «не пишет и не говорит») — разговора с ним нет;
// его строки у прежней игры ждут переноса в ремарку и карточку whois (решение автора)
const SILENT = new Set(['nocturnal']);
export const hasTalk = loc => !!(loc && !SILENT.has(loc.npc) && Array.isArray(loc.talkLines) && loc.talkLines.length);
// реплики этого разговора и какой это набор: первый; дочитан первый — второй; дочитан и второй — дальше только его первая
// реплика («Опять ты. / Зато целый.»), как молчит маячник: «Одну. Больше не держу» на повторе звучала бы сбоем.
// Знакомство — по withIntro. lines — подмена (нилометр мерит своё, Дежурный — своё)
// ruin — городок в развалинах (ruins.js): первой встречи там быть не может — в ней «Тут живут. / Метут, чинят, считают», а некому. Не говорил с W до
// того — он отвечает первой репликой второго разговора, и встреча остаётся за целым городком
export function talkPick(loc, lines, ruin = false) {
  if (lines) return { lines, set: 'own' };
  if (talkMem.back && Array.isArray(loc.talkLinesReturn) && loc.talkLinesReturn.length) {
    const all = pickTalk(loc, true, true);                                      // не представился до падения — реплика знакомства встаёт второй (withIntro)
    return { lines: talkMem.back === 'again' ? all.slice(0, 1) : all, set: 'back' };
  }
  const second = Array.isArray(loc.talkLinesSecond) && loc.talkLinesSecond.length > 0;
  if (second && ((ruin && loc.id === HOME && !talkMem.read.includes(HOME)) || talkMem.read.includes(loc.id + ':second'))) return { lines: [loc.talkLinesSecond[0]], set: 'after' };
  const read = talkMem.read.includes(loc.id);
  return { lines: pickTalk(loc, false, read), set: second && read ? 'second' : 'first' };
}
export const talkLinesOf = (loc, lines) => talkPick(loc, lines).lines;
// открыл разговор — поговорил (как прежняя игра: talkedTo — на открытии, ui.js menuAction)
export function talkStart(loc) {
  const who = loc.npc || loc.id;
  if (!talkMem.talkedTo.includes(who)) { talkMem.talkedTo.push(who); saveTalk(); }
}
// прозвучала реплика: представилась — имя записывается сейчас же (true — записано только что)
export function talkHear(loc, line) {
  if (!hearLine(loc.npc, line)) return false;
  saveTalk();
  return true;
}
// закрыл разговор: на последней реплике — дочитан (второй разговор встанет в следующий раз; дочитан второй — дальше
// только его первая реплика)
export function talkEnd(loc, atEnd, set = 'first') {
  if (!atEnd) return;
  if (set === 'back') { talkMem.back = null; if (!talkMem.read.includes(loc.id + ':back')) talkMem.read.push(loc.id + ':back'); saveTalk(); return; }
  const key = set === 'second' ? loc.id + ':second' : set === 'first' ? loc.id : null;
  if (!key || talkMem.read.includes(key)) return;
  talkMem.read.push(key); saveTalk();
}
// вернулся из-за огня — упал (main.js fallStep) или вышел пешком, замкнув круг: W в городке встретит как вернувшегося
export function talkFell() { talkMem.back = talkMem.read.includes(HOME + ':back') ? 'again' : 'full'; saveTalk(); }
// сутки этого захода — для «когда» в шапке: счёт оборотов часов объёма (main.js зовёт, когда сутки перевалили)
export function talkNextDay() { day++; }
// шапка протокола: «Протокол беседы · имя» (+ пустая строка под имя, пока фигура не представилась) и «когда»
export function talkHead(loc, phaseName, name) {
  const who = name !== undefined ? name : personOf(loc) ? nameOf(loc) : (loc.talkName || nameOf(loc));
  return { who: 'Протокол беседы · ' + who, blank: name === undefined && blankName(loc), when: protocolWhen(phaseName, day) };
}
// пометка на полях — та же, что у прежней игры (ui.js typeLine): подпись свидетеля или «уклонился»
export const MARGIN_SIGNED = 'подпись свидетеля:', MARGIN_NONE = 'пометка на полях: свидетель от подписи уклонился';
export const NEXT = 'Продолжить...', LEAVE = 'Уйти';
// под отладку и проверки
export function _resetTalk() { talkMem.talkedTo = []; talkMem.names = []; talkMem.read = []; talkMem.back = null; day = 1; loadNames([], []); }
