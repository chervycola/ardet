// ═══════════════════════════════════════
// ПОКОЙ НАВЕРХУ — что мир отвечает тому, кто остановился (правила — weave/REST_SOUND_2026-12-28.md §1; таблица прежней игры —
// .claude/skills/ardet-scene-accept §4). Главное дело странника — остановиться: полторы секунды — место шепчет; две с половиной неподвижного
// взгляда — кадр сходится на вещи под рукой; с седьмой по тридцатую на стекле растёт мох; тридцатая — строка под ногами; шестидесятая —
// дальний звук. Дальше — ничего: тишина. Шаг отпускает всё.
// Здесь — счёт и мера: сколько стоит, чему пришёл срок, сколько мха, насколько сошёлся кадр, какое место под рукой и где на экране его слова.
// Экрана, часов и случая модуль не знает: время и состояние мира приходят доводами. Проводка — main.js («покой»), рост мха — glassmoss.js.
// ═══════════════════════════════════════

export const REST = {
  SPEED: 2,                                               // единиц в секунду: не быстрее — стоит
  WHISPER: 1.5, NEAR: 70, LIGHT: 260, GAP: 360,          // шёпот места: на какой секунде; до скольких единиц от рамки место «под рукой»; как близко ночью должен гореть свет; сколько секунд от конца прошлого
  STILL: 2.5, IN: 2.5, OUT: 0.8, FOV: 5,                  // кадр у вещи: сколько стоит взгляд; за сколько сходится и расходится; на сколько градусов
  MOSS: 7, SEEN: 21, GROWN: 30, BACK: 2,                  // мох: с какой секунды растёт, когда проявлен, когда вырос; за сколько отступает
  LINE: 30, LIFE: 4,                                      // строка под ногами: когда приходит, сколько живёт
  FAR: 60,                                                // дальний звук — последнее, что мир отвечает
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// счёт покоя. t — с какой секунды (?rest= — для снимков): чему срок до неё вышел, того уже не будет, а строка под ногами встаёт в своём возрасте
export const makeRest = (t = 0) => ({ t, moss: mossAt(t), whispered: false, said: t >= REST.LINE + REST.LIFE, called: t > REST.FAR, line: null, from: t });
// шаг: off — счёта нет (сон, падение, шов, изнанка), still — стоит, wait — читает или говорит: счёт ждёт, не идёт и не сбрасывается.
// Отдаёт, чему пришёл срок: { whisper, line, far }; null — сейчас мир не отвечает. За стояние место шепчет раз, и после шестидесятой секунды не начинает
export function restStep(st, dt, { off = false, still = true, wait = false } = {}) {
  if (off) st.line = null; else if (st.line && !wait && (st.line.age += dt) >= REST.LIFE) st.line = null;      // строку и ушедший дочитывает
  if (off || !still) { st.t = 0; st.from = 0; st.whispered = st.said = st.called = false; return null; }
  if (wait) return null;
  st.t += dt;
  return { whisper: !st.whispered && st.t >= REST.WHISPER && st.t < REST.FAR, line: !st.said && st.t >= REST.LINE && st.t < REST.FAR, far: !st.called && st.t >= REST.FAR };
}
// строка сказана: живёт четыре секунды; счёт начат посреди её срока (?rest=32) — она уже прожила сколько-то
export function restSay(st, text) { st.said = true; st.line = text ? { text, age: Math.max(0, st.from - REST.LINE) } : null; }
// проступает за полсекунды, гаснет за секунду с небольшим
export const lineAlpha = age => clamp(Math.min(age / 0.6, (REST.LIFE - age) / 1.3), 0, 1);

// слово ленты сбоит раз в несколько секунд (src/render/digital.js), а живёт четыре: с какого шага пустить его дрожь, чтобы первый сбой пришёлся
// на AT-й шаг. kind(шаг) — что со строкой; «меньше движения» — сбоев нет вовсе
export function jitterFrom(kind, AT = 80) { for (let s = AT; s < AT + 6000; s += 10) if (kind(s) !== 'still') return s - AT; return 0; }

// сколько мха на стекле, 0…1: к двадцать первой секунде проявлен (две трети), к тридцатой — весь; дальше не прибавляется.
// calm («меньше движения») — встаёт весь на двадцать первой: ничего не шевелится
export const mossAt = (t, calm = false) => (calm ? (t >= REST.SEEN ? 1 : 0) : smooth((t - REST.MOSS) / (REST.GROWN - REST.MOSS)));
// на шаге: растёт за счётом, отступает своим ходом — весь за две секунды; остановился снова — уходит, пока до него не дойдёт новый срок
export function mossStep(st, dt, calm = false) { const want = mossAt(st.t, calm); return (st.moss = calm || want >= st.moss ? want : Math.max(want, st.moss - dt / REST.BACK)); }

// кадр у вещи: hold — сколько секунд взгляд стоит на том, что под рукой, k — насколько кадр сошёлся
export const makeGaze = () => ({ k: 0, hold: 0 });
// still — взгляд неподвижен, thing — вещь под рукой есть. За бумагой (wait) кадр замер, где был: ничего не едет за словами, которые читают
export function gazeStep(g, dt, { still, thing, wait = false }) {
  if (wait && thing) return g.k;
  g.hold = still && thing ? g.hold + dt : 0;
  g.k = clamp(g.k + (g.hold >= REST.STILL ? dt / REST.IN : -dt / REST.OUT), 0, 1);
  return g.k;
}
// на сколько радиан уже поле зрения: сходится и расходится плавно
export const fovCut = k => REST.FOV * Math.PI / 180 * smooth(k);

// ── шёпот места ──
// до рамки места l ({ x, y, w, h }) от ног; внутри рамки — ноль
export const frameGap = (l, x, y) => Math.hypot(Math.max(l.x - x, 0, x - l.x - l.w), Math.max(l.y - y, 0, y - l.y - l.h));
// какое место под рукой: то, что откроет E (focus — его имя), иначе ближнее, до рамки которого меньше NEAR; may — может ли оно сейчас шептать
export function placeAtHand(list, x, y, focus = null, may = () => true) {
  let best = null, bd = REST.NEAR;
  for (const l of list) { const d = l.id === focus ? -1 : frameGap(l, x, y); if (d < bd && may(l)) { bd = d; best = l; } }
  return best;
}
// где на экране слова вещи: d — от глаза до неё, F — кадр (right, up, fwd, tanX, tanY). В кадре — { x, y } в долях сотни; за спиной и за краем — { side }: с её стороны
// lim — где кончается кадр: 1 — ровно у кромки
export function whisperSpot(d, F, lim = 1) {
  const on = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = on(F.fwd), a = on(F.right), x = a / z / F.tanX;
  return z > 1 && Math.abs(x) <= lim ? { x: 50 + 50 * x, y: 50 - 50 * on(F.up) / z / F.tanY } : { side: a < 0 ? -1 : 1 };
}
// то же на следующем кадре: слова стоят у вещи, а не на стекле, — повернулся или пошёл, и они остались при ней. was — где были: на самой кромке кадра и ровно
// за спиной не мечутся
export function whisperStay(d, F, was) {
  const s = whisperSpot(d, F, was.side ? 0.9 : 1.05); if (!s.side || !was.side || s.side === was.side) return s;
  return Math.abs(d[0] * F.right[0] + d[1] * F.right[1] + d[2] * F.right[2]) > 0.25 * Math.hypot(d[0], d[1], d[2]) ? s : was;
}
// чужое лицо строка не пересекает: head — голова на экране { x, y, hw, hh } (доли кадра). Лёг на неё — поднимается над короной, а нет там места — опускается на грудь
export function clearOf([x, y], w, h, head) {
  if (!head || Math.abs(x - head.x) >= w / 2 + head.hw || Math.abs(y - head.y) >= h / 2 + head.hh) return [x, y];
  const up = head.y - head.hh - h / 2; return [x, up - h / 2 >= WORDS.EDGE / 2 ? up : Math.min(head.y + head.hh + h / 2, WORDS.FOOT - h / 2)];
}
// строка w × h (доли кадра) с серединой в x, y — не ближе EDGE к краю; снизу — не ниже FOOT: там подпись вещи и кнопки
export const WORDS = { EDGE: 14, FOOT: 66, SIDE: 5 };      // SIDE — поля у слов сбоку: они прижаты к своему краю, а не к середине кадра
export function whisperBox(x, y, w = 0, h = 0) {
  const at = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi));
  return [at(x, WORDS.EDGE + w / 2, 100 - WORDS.EDGE - w / 2), at(y, WORDS.EDGE + h / 2, WORDS.FOOT - h / 2)];
}
