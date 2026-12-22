// ═══════════════════════════════════════
// ВВОД И БУМАГА В ОБЪЁМЕ — чистые правила (быстрые правки по прогонам UX 21.12: weave/UX_GAMEDEV_2026-12-21.md, У1, У2,
// У7, У8, У9, У10). Слов не прибавляют — только решают, кому достаётся взгляд, касание и клавиша:
//   · фокус — у той вещи, на которую смотрят: угол от середины кадра до вещи, делённый на её угловой радиус (мера на глаз
//     к расстоянию); конус — не шире кадра. В доме у вещи с делом вблизи — только угол по горизонтали (дверь ниже глаза);
//   · касание кадра при открытой бумаге листает только коротким касанием; протяжка — взгляд, стик — ход;
//   · клавиша — миру, если её не пометили раньше (заглавная), она без Ctrl, Meta и Alt и не Enter, пробел или стрелка
//     у кнопки или поля (те — им; WASD — всегда миру, иначе странник залипнет);
//   · строка клавиш гаснет, когда сделаны шаг, осмотр и дело; Esc при закрытой бумаге — снова; с первым спуском — снова
//     (с «Q — стук»), до первого стука. По бездействию не возвращается: игра награждает неподвижность;
//   · длинная бумага сперва прокручивается на высоту окна, потом листается.
// Без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════

// фокус: досягаемость (150 + r) и ближе 4 — как было; конус — прежние ±25,8° (cos 0,9), но не шире 0,85 полукадра по
// горизонтали; вблизи (ближе NEAR_DEED) вещь с делом в доме берётся по углу по горизонтали; DIST — ближнее чуть вернее
// (как у прежнего фокуса, d/400): фонарь под самым взглядом не уступает дому за ним, у которого середина ближе к взгляду
export const FOCUS = { REACH: 150, MIN: 4, CONE: Math.acos(0.9), FRAME: 0.85, NEAR_DEED: 20, DIST: 400 };
// полуугол конуса фокуса; tanX — тот же, что у кадра (tan(FOV_Y / 2) · ширина / высота)
export const focusCone = tanX => Math.min(FOCUS.CONE, FOCUS.FRAME * Math.atan(Math.max(0, tanX)));
// оценка вещи T для глаза eye { x, z, y, yaw, pitch } (оси сцены, как в main.js focus): угол до неё / её угловой радиус
// (+ d/DIST) — чем меньше, тем вернее «на неё смотрят»; null — вне досягаемости или конуса. Мера на глаз — T.size (у карточки —
// по её ширине, без нижней планки досягаемости 30), иначе T.r (у W — 34: ~26° на 70 ед.). Угловой радиус не шире конуса:
// большое не забирает весь кадр. Соседка ближе к глазу, но сбоку (бирка у W) не перебивает фигуру, на которую смотрят
export function focusScore(T, eye, cone) {
  const dx = T.X - eye.x, dz = T.Z - eye.z, d = Math.hypot(dx, dz);
  if (d > FOCUS.REACH + T.r || d < FOCUS.MIN) return null;
  const h = -Math.sin(eye.yaw) * dx + Math.cos(eye.yaw) * dz;
  let c = h / d, dist = d;
  // в комнате вещи тесно: смотрят и по высоте (журнал под окном); но вещь с делом вблизи — по горизонтали: дверь на 7 ниже
  // глаза, и в шаге от неё конус по высоте её терял — подпись и «⌂ выйти» пропадали ровно там, где их жмут
  if (T.room && !(T.use && d < FOCUS.NEAR_DEED)) {
    const dy = T.Y - eye.y, d3 = Math.hypot(d, dy);
    c = (h * Math.cos(eye.pitch) + Math.sin(eye.pitch) * dy) / d3; dist = d3;
  }
  const a = Math.acos(Math.max(-1, Math.min(1, c)));
  if (a > cone) return null;
  const rho = Math.min(cone, Math.atan2(T.size ?? T.r, dist));
  return a / Math.max(rho, 1e-3) + dist / FOCUS.DIST;
}

// касание кадра при открытой бумаге: листает только короткое — палец почти не сдвинулся и не задержался
export const TAP = { PX: 10, MS: 350 };
export const isTap = (moved, ms) => moved < TAP.PX && ms < TAP.MS;

// клавиша — миру? e: { code, defaultPrevented, ctrlKey, metaKey, altKey, target }
const OWN = /^(Enter|NumpadEnter|Space|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/;
const CONTROL = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);
export function keyForWorld(e) {
  if (!e || e.defaultPrevented) return false;                          // заглавная своё нажатие уже пометила (src/ui/title.js)
  if (e.ctrlKey || e.metaKey || e.altKey) return false;                // Ctrl+F — поиск браузера, а не дверь; Ctrl+E — не осмотр
  const t = e.target;
  if (t && (CONTROL.has(t.tagName) || t.isContentEditable) && OWN.test(e.code)) return false;   // Enter на ♫ — ему, стрелка на ползунке — ему
  return true;
}

// строка клавиш: { on, need — что ещё не сделано, down — был ли спуск за заход }
export const keysLine = () => ({ on: true, need: new Set(['step', 'look', 'use']), down: false });
// событие: step | look | use | knock — сделано; esc — Esc при закрытой бумаге (вернуть строку до следующего шага; видимую
// не прятать: Esc жмут и чтобы отпустить мышь, а новичок спрятал бы подсказку раньше времени);
// down — спуск (первый за заход показывает строку со стуком); up — поднялся (стука наверху нет). Отдаёт, видна ли строка
export function keysLineOn(st, ev) {
  if (ev === 'esc') { if (!st.on) { st.on = true; st.need = new Set(['step']); } }
  else if (ev === 'down') { if (!st.down) { st.down = true; st.on = true; st.need.add('knock'); } }
  else if (ev === 'up') { if (st.need.delete('knock') && !st.need.size) st.on = false; }
  else if (st.need.delete(ev) && !st.need.size) st.on = false;
  return st.on;
}

// бумага: внизу есть непрочитанное — куда прокрутить (на высоту окна без строки — строка остаётся для глаза); null — дочитано
export function paperScroll(top, view, full, line = 24) {
  if (!(full - view > 2) || top + view >= full - 2) return null;
  return Math.min(full - view, top + Math.max(line, view - line));
}
