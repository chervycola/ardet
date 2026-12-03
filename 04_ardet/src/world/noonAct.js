// ═══════════════════════════════════════
// АКТ ЗАДНИМ ЧИСЛОМ — пропущенное доходит бумагой (разбор KRZ, weave/KRZ_2026-11-21.md:
// «Пропущенное — пересказом»; слово автора 3.12).
// В красный полдень канцелярия слепнет (content/world_cells.js · red-noon): таблички нечитаемы,
// мир на минуту перестаёт быть текстом. Минута прошла — на доске объявлений у стены канцелярии
// висит акт: событие состоялось, длилось минуту, канцелярия его не видела. Час своей слепоты
// она оформляет так же, как всё остальное.
// Акт один и тот же для видевшего и для пропустившего (в доме и под землёй полдня не видно —
// world/redNoon.js muteRedNoon; минута идёт и там) и странника не называет: свидетели — прочерк.
// Новый акт вешают поверх прежних; прежние бледнеют и не снимаются — «Выцветшее считается
// вывешенным» (доска объявлений городка, content/eggs_transfer.js). Видно три: верхний и два края
// из-под него; что старше — под ними (world/redNoon.js ACTS_MAX).
// На доске — листки без слов (sprites/locations/canon.js officeActs), слова — в осмотре
// канцелярии, при любом его тексте (world/potemkin.js lookText).
// Вешают не на глазах: пока доска в кадре, нового листа на ней нет — он появится, когда странник
// отойдёт (или пока он в доме, на сцене, под землёй). Так же возвращается стая (world/ravens.js)
// и приходит поезд (world/underside.js). К началу захода всё записанное уже висит.
// ═══════════════════════════════════════
import { noonActs, noonActsRev } from './redNoon.js';

export const ACT_AT = 'office';                // у чьей стены доска
export const BOARD = { dx: 55, dy: 23, w: 14, h: 9 };   // доска в рисунке канцелярии — от угла её места

// что уже висит: сутки актов (null — заход только начался: висит всё записанное); hungRev — с каким счётом списка сверено
let hung = null, hungRev = -1;
// шаг мира: seen — доска сейчас в кадре (main.js). Новый акт вешают, когда её не видно.
// Зовётся каждый шаг: пока список актов не менялся — одно сравнение чисел
export function stepActs(seen) {
  const rev = noonActsRev();
  if (rev === hungRev || (seen && hung !== null)) return;
  hung = noonActs(); hungRev = rev;
}
export function _resetActs() { hung = null; hungRev = -1; }

// сутки — как в шапке протокола беседы (ui/ui.js protocolWhen): до десятых — словом, дальше — номером
const ORD = ['первые', 'вторые', 'третьи', 'четвёртые', 'пятые', 'шестые', 'седьмые', 'восьмые', 'девятые', 'десятые'];
export function dayName(day) {
  const n = day + 1;
  return n >= 1 && n <= ORD.length ? `сутки ${ORD[n - 1]}` : `сутки № ${n}`;
}
// текст акта о полдне суток day
export const actOf = day => `Полдень красный, ${dayName(day)}. Состоялся. Продолжительность — минута. Канцелярия в час события не видела. Свидетели: прочерк.`;

// что на доске: fresh — сутки верхнего акта (null — актов нет), old — сутки прежних, от недавнего к давнему.
// Рисунок спрашивает каждый кадр: ответ собирается заново, только когда доска переменилась
let board = null, boardOf = null, boardRev = -1;
export function actsOnBoard() {
  const rev = noonActsRev();
  if (board === null || boardOf !== hung || (hung === null && boardRev !== rev)) {
    const a = hung || noonActs();
    board = { fresh: a.length ? a[a.length - 1] : null, old: a.slice(0, -1).reverse() };
    boardOf = hung; boardRev = rev;
  }
  return board;
}
// абзац осмотра: верхний акт — словами, прежние — счётом; актов нет — null
export function actText() {
  const { fresh, old } = actsOnBoard();
  if (fresh === null) return null;
  const under = old.length ? ` Под ним — ${old.length > 1 ? 'такие же' : 'такой же'}, бледнее: ${old.map(dayName).join(', ')}.` : '';
  return `На доске у стены — акт: «${actOf(fresh)}»${under}`;
}
