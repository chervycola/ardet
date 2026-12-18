// ═══════════════════════════════════════
// ПРОТОКОЛ БЕСЕДЫ — чистые части разговора, общие у обеих игр: плоская (ui/ui.js startDialogue, typeLine)
// и объём (proto3d/talk.js). Без DOM: какой набор реплик звучит и как записано «когда» в шапке.
// ═══════════════════════════════════════
import { withIntro } from '../world/names.js';

// Какой набор реплик звучит у места: после падения — встреча после возвращения; дочитан первый разговор —
// второй; иначе первый. С кем ещё не знакомы, тот представится и во втором разговоре (names.js withIntro).
// returned и read — что помнит игра (у плоской: sessionMemory.hasReturned, thread.readThrough; у объёма — своё)
export function pickTalk(loc, returned, read) {
  if (!loc || !Array.isArray(loc.talkLines) || !loc.talkLines.length) return [];
  const lines = (loc.talkLinesReturn && returned) ? loc.talkLinesReturn
    : (loc.talkLinesSecond && read) ? loc.talkLinesSecond : loc.talkLines;
  return withIntro(loc.npc, lines, loc.talkLines);
}

// шапка протокола (ART_BIBLE §06: «Протокол беседы · Шут · вечер третий · у костра»):
// с кем — и когда: час суток и какие по счёту сутки этого захода
const ORD = {
  m: ['первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой', 'девятый', 'десятый'],
  f: ['первая', 'вторая', 'третья', 'четвёртая', 'пятая', 'шестая', 'седьмая', 'восьмая', 'девятая', 'десятая'],
  p: ['первые', 'вторые', 'третьи', 'четвёртые', 'пятые', 'шестые', 'седьмые', 'восьмые', 'девятые', 'десятые'],
};
const GEN = { 'день': 'm', 'рассвет': 'm', 'ночь': 'f', 'сумерки': 'p' };
export function protocolWhen(phase, day) {
  const ord = ORD[GEN[phase] || 'm'];
  return day >= 1 && day <= ord.length ? `${phase} ${ord[day - 1]}` : `${phase} № ${day}`;
}
