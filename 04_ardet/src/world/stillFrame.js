// ═══════════════════════════════════════
// КАДР ПОДБИРАЕТСЯ У ВЕЩИ (слово автора 3.12; разбор KRZ, weave/KRZ_2026-11-21.md: «Сел — кадр встал»).
// Постоял у места 2,5 с — тот же срок, что у шва подделки (world/potemkin.js STILL_DELAY) и у надписи
// стены (world/inscriptions.js SHOW_AT), — и кадр за 2–3 с встаёт так, чтобы в нём были и фигура,
// и вещь, и стоит, пока стоишь. Шаг — отпускает: камера возвращается к фигуре так же плавно
// (render/camera.js hold / release).
// У места может быть свой, поставленный кадр (FRAMES); по умолчанию — середина между фигурой и вещью.
// Кадр подбирается, а не уезжает: сдвиг — не больше доли кадра, фигура остаётся в кадре с полями.
// У доминанты и высокой постройки кадр уже поднимает взгляд (camera.lookUp) — там этот ответ молчит.
// За бумагой (разговор, осмотр, меню, карта) счёт ждёт: шаг считает main.js только в игре.
// Сидящему кадр ставит main.js seatFrame — он старше.
// ═══════════════════════════════════════
export const STILL_AT = 150;                 // 2,5 с покоя
export const MAX_X = 0.11, MAX_Y = 0.13;     // сдвиг кадра — не больше этих долей ширины и высоты кадра
const DRIFT = 12;                            // снесло дальше (лента за огнём) — кадр отпускает

// поставленные кадры: dx, dy — куда смотреть от середины вещи; k — доля пути от фигуры к этой точке (0,5 — середина)
export const FRAMES = {
  campfire: { dx: 16, dy: -22, k: 0.6 },     // огонь, фигура рядом с ним и череп на копье; странник — ниже середины
  office:   { dx: -13, dy: 18, k: 0.6 },     // окно №3 и его луч на земле
  gates:    { dy: -8, k: 0.6 },              // створка и арка над ней
  church:   { dy: -12, k: 0.6 },             // портал и окно над ним
  lake:     { k: 0.7 },                      // вода, а не берег
};

const clamp = (v, m) => Math.max(-m, Math.min(m, v));
// точка, на которую встаёт кадр у вещи loc для фигуры в (px, py); null — у этой вещи кадр не подбирается
export function frameFor(loc, px, py, vw, vh) {
  if (!loc || loc.note) return null;
  if (loc.archDraw && (loc.archLandmark || loc.h > 150)) return null;
  const F = FRAMES[loc.id] || {};
  const cx = (loc.archDraw ? loc.archX : loc.x + loc.w / 2) + (F.dx || 0);
  const cy = (loc.archDraw ? loc.archGy - loc.h / 2 : loc.y + loc.h / 2) + (F.dy || 0);
  const k = F.k ?? 0.5;
  return { x: px + clamp((cx - px) * k, MAX_X * vw), y: py + clamp((cy - py) * k, MAX_Y * vh), id: loc.id || null };
}

let n = 0, held = null, at = null;
export function resetStill() { n = 0; held = null; at = null; }
// шаг покоя: moving — идёт ли; (px, py) — фигура; pick() — вещь под рукой или null (зовётся один раз,
// на пороге покоя); skip — мир сейчас не отвечает (лодка, пифос, красный полдень). Вернёт точку кадра или null
export function stepStill(moving, px, py, vw, vh, pick, skip = false) {
  if (moving || skip) { resetStill(); return null; }
  if (at && Math.hypot(px - at.x, py - at.y) > DRIFT) { resetStill(); return null; }
  if (!at) at = { x: px, y: py };
  if (n < STILL_AT) { n++; if (n === STILL_AT) held = frameFor(pick(), px, py, vw, vh); }
  return held;
}
export const _stillState = () => ({ n, held });
