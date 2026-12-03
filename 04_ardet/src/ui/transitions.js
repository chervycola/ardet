// ═══════════════════════════════════════
// ХОД ОКОН — один на все листы (этап «подача кадра», 3.12).
// Лист ложится: проявляется и оседает на несколько точек — без отскока и без раздувания
// (прежде осмотр открывался с перелётом за размер, меню выезжало, разговор всплывал — три
// разных хода, а закрывалось всё разом). Снимается лист тем же ходом вспять.
//   settleIn(el)  — после classList.add('on')
//   settleOut(el) — после classList.remove('on'): на время хода лист держит класс «out»
//                   (style.css показывает .out так же, как .on, но клики сквозь него проходят);
//                   логика и харнесс по-прежнему читают «on» — он снят сразу
// Сдвиг — свойством translate, а не transform: у листов transform занят своим (меню на
// телефоне ставится по центру через translateX(−50%), вклейка наклонена) — прежний ход его
// перебивал, и меню на телефоне уезжало вправо на полширины.
// «Меньше движения» (настройки быта, система) — без хода: как было, разом.
// ═══════════════════════════════════════
import { reducedMotion } from '../core/prefs.js';

const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';       // к месту — замедляясь, без перелёта
export const IN_MS = 220, OUT_MS = 160, DROP = 6;
const pending = new WeakMap();

function clear(el) {
  const id = pending.get(el);
  if (id !== undefined) { clearTimeout(id); pending.delete(el); }
}
function rest(el) {
  el.style.transition = ''; el.style.opacity = ''; el.style.translate = '';
}

// лист ложится; drop — на сколько точек оседает (0 — только проявляется: карта)
export function settleIn(el, ms = IN_MS, drop = DROP) {
  if (!el || !el.style) return;
  clear(el);
  if (el.classList) el.classList.remove('out');
  if (reducedMotion()) { rest(el); return; }
  el.style.transition = 'none';
  el.style.opacity = '0';
  el.style.translate = drop ? `0 ${drop}px` : '';
  void el.offsetHeight;                               // начало хода — отдельным кадром
  el.style.transition = `opacity ${ms}ms ease-out, translate ${ms}ms ${EASE}`;
  el.style.opacity = '1';
  el.style.translate = drop ? '0 0' : '';
  pending.set(el, setTimeout(() => { pending.delete(el); rest(el); }, ms + 40));
}

// лист снимается; done — когда ушёл (спрятать то, что держится не классом)
export function settleOut(el, ms = OUT_MS, drop = DROP, done) {
  if (!el || !el.style) { if (done) done(); return; }
  clear(el);
  if (reducedMotion()) { if (el.classList) el.classList.remove('out'); rest(el); if (done) done(); return; }
  if (el.classList) el.classList.add('out');
  el.style.transition = `opacity ${ms}ms ease-in, translate ${ms}ms ease-in`;
  el.style.opacity = '0';
  el.style.translate = drop ? `0 ${drop}px` : '';
  pending.set(el, setTimeout(() => {
    pending.delete(el);
    if (el.classList) el.classList.remove('out');
    rest(el);
    if (done) done();
  }, ms));
}
