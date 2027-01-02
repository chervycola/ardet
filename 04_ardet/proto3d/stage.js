// ═══════════════════════════════════════
// СЦЕНА (?stage=1, дверь stage.html) — автор с коллегой играют концерт, на экране за ними — игра: странник ходит сам (autorun.js), картина слышит пульт (livein.js, liveear.js). Слово автора 01.01.2027: «Слушать пульт».
//   Мир не ждёт музыки и не замирает никогда — слово автора того же дня: «по поводу идеи с музыкой затихает - не надо. т.к. трек ограничен, а гостю ещё играть до нового трека». Песен, пауз и программы концерта картина не угадывает.
//   Лента. У автобегалки место длится столько, сколько его трек. На сцене треков нет: странник уходит, когда насмотрелся, но не раньше чем через полторы минуты и не позже чем через четыре. Или по клавише — тогда сразу, швом.
//   Круг — как в автобегалке: городок, девять колец, край, падение — и снова городок, другой стороной. Конца нет.
// Здесь лента, руки и точка кадра; опись и клавиши — stageui.js, круг по земле от удара — stagewave.js. Без ключа модуль не зовётся (main.js: STAGE — null). Чистый, кроме входа: test/stage.mjs.
// ═══════════════════════════════════════
import { PLACES, SIDES } from './autotracks.js';
import { makeHall } from './livein.js';
import { makeWaves, weave } from './stagewave.js';
import { HEAR } from './heard.js';

export const stageOn = Q => Q.get('stage') === '1' || (typeof window !== 'undefined' && window.ARDET_STAGE === 1);
// LEAST, MOST — сколько длится место, с; LEAVE — насмотрелся: столько ещё стоит, прежде чем уйти; DOTS — на сколько ступеней точка кадра мельче и крупнее обычной
export const STAGE = { LEAST: 90, MOST: 240, LEAVE: 6, DOTS: [-2, 4] };

// лента автобегалки (autorun.js makeTape), только без треков: сколько прошло на месте и сколько осталось
export function makeStageTape() {
  const T = { id: null, t: 0, st: 'none', len: null, at: 0, pace: 1, none: STAGE.MOST, end: STAGE.MOST, more: false };
  T.enter = id => { Object.assign(T, { id, t: 0, end: STAGE.MOST, warm: false }); }; T.step = dt => { T.t += dt; }; T.next = () => {}; T.encore = () => false;
  T.seen = () => { T.end = Math.min(T.end, Math.max(STAGE.LEAST, T.t + STAGE.LEAVE)); };                       // всё осмотрено (autorun.js) — засиживаться незачем
  Object.defineProperty(T, 'left', { get: () => Math.max(0, T.end - T.t) }); Object.defineProperty(T, 'whole', { get: () => T.end }); return T;
}
// круг мест: заставки на сцене нет. Отдаёт { id, side } — куда по нему дальше (+1) или назад (−1) от места id; сторона меняется, когда круг замкнулся
const ROUND = PLACES.filter(p => p.id !== 'title').map(p => p.id);
export function onRound(id, side, way) { const i = Math.max(0, ROUND.indexOf(id)), k = i + way, s = SIDES.findIndex(q => q[0] === side), n = ROUND.length, turn = k < 0 ? -1 : k >= n ? 1 : 0; return { id: ROUND[(k + n) % n], side: SIDES[(Math.max(0, s) + turn + SIDES.length) % SIDES.length][0] }; }

// auto() — автобегалка: её делают позже, с этой же лентой
export function makeStage({ hall = makeHall(), auto }) {
  const go = way => { const A = auto(); if (!A) return null; const q = onRound(A.spot || 'townlet', A.me.jump ? A.me.jump.side : A.side, way); A.goTo(q.id, q.side); return q.id; };
  const W = makeWaves(), R = { hall, tape: makeStageTape(), waves: W, dot: 0, get out() { return hall.out; },
    weave(s) { try { return weave(s); } catch (e) { console.warn('[сцена] круг в шейдер не лёг: ' + e.message); return s; } },      // текст шейдера поменяли, и врезке не за что зацепиться: концерт идёт без круга, а не без картины; ловит это проверка (test/stage.mjs)
    hear: dt => hall.step(dt),                             // раз в кадр — и на изнанке, и пока мир собирается
    beat: S => W.step(S.t, HEAR, hall.out.hits, S.x, S.y),  // картина уже услышала (heard.js) — круг от ног
    // кадру F: круг, нажим пера; стене огня и палу — роста втрое: множитель там — рост языков, 0,2 на полный бас (main.js)
    paint(F, t, cx, cy, eye) { F.wave = W.row(t, cx, cy, eye); F.waveE = W.eyes; F.press = W.press; const more = 0.2 * HEAR.bass * (HEAR.flame - 1); if (F.flames && F.flames.grow !== undefined) F.flames.grow += more; if (F.pal) F.pal.grow += more; },
    next: () => go(1), back: () => go(-1), go: id => { const A = auto(); if (A) A.goTo(id); }, stand: () => { const A = auto(); if (A) A.stand(); return !!A && A.standing; },
    size: way => { R.dot = Math.max(STAGE.DOTS[0], Math.min(STAGE.DOTS[1], R.dot + way)); return R.dot; } };      // крупнее (+1) и мельче (−1) точка кадра: дальние ряды мелкой не разберут
  return R;
}
