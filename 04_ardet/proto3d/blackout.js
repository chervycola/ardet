// ═══════════════════════════════════════
// КАРТИНА ПРОПАЛА — что делать, когда браузер отобрал у страницы видеокарту (webglcontextlost): мало памяти, страницу свернули, кадр не успел. Холст
// тогда чёрный насовсем, а буквы листа живут: «чёрный экран вылетает на se2020, однако текст видно» (слово автора 28.12). Игра этого не ловила.
//   Отдали обратно — мир собирается заново там же, где странник стоит (main.js glassBack). Не отдают WAIT секунд — страница обновляется сама и ставит его
//   туда же, в тот же час, без заглавной и без пробуждения (shell.js). Обновилась дважды подряд, и опять черно — говорим причину: крутиться молча нельзя.
//   Картину отобрали не за то, что страницу свернули, — дальше кадр бережнее (thrift): точка кадра на ступень крупнее; помнится, пока вкладка жива.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
export const BLACK = { WAIT: 6, HID: 4, FRESH: 180, TRIES: 2, KEY: 'ardet3d_black' };
export const makeBlack = () => ({ lost: false, back: false, t: 0, n: 0, thrift: 0, tries: 0 });

// B — память картины; seen — страница на глазах, busy — мир ещё собирается (на пустую видеокарту — дособерётся вхолостую), dt — секунды.
// Время ждать идёт, только пока на страницу смотрят: свёрнутой браузер видеокарту и не отдаёт. Отдаёт: null — ждём, 'build' — собирать, 'load' — обновить
// страницу, 'tell' — сказать причину
export function blackStep(B, dt, { seen = true, busy = false } = {}) {
  if (!B.lost) return null;
  if (B.back && !busy) { B.lost = false; B.back = false; B.t = 0; return 'build'; }
  if (seen && !B.back) B.t += dt;
  if (B.t < BLACK.WAIT) return null;
  B.t = -1e9; return B.tries < BLACK.TRIES ? 'load' : 'tell';
}
// картину отобрали. hid — сколько секунд назад страницу прятали (Infinity — не прятали): свернули — не за что её беречь
export function blackLost(B, hid = Infinity) { if (B.lost) return false; B.lost = true; B.back = false; B.t = 0; B.n++; if (hid > BLACK.HID) B.thrift = Math.min(2, B.thrift + 1); return true; }

// ── через обновление страницы ── место, час, взгляд; сколько раз уже обновлялись. at — секунды эпохи
export const blackNote = (B, at, { x, y, yaw, phase }) => JSON.stringify({ at, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, yaw: Math.round(yaw * 1000) / 1000, phase: Math.round(phase * 1000) / 1000, tries: B.tries + 1, thrift: B.thrift });
// прочесть записку: место — пока свежая; бережность — пока вкладка жива; давно не чернело — счёт обновлений с нуля
export function blackRead(B, raw, at) {
  let d = null; try { d = JSON.parse(raw || 'null'); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') return null;
  B.thrift = Number.isInteger(d.thrift) ? Math.max(0, Math.min(2, d.thrift)) : 0;
  const age = at - d.at; if (!(age >= 0 && age < BLACK.FRESH)) return null;
  B.tries = Number.isInteger(d.tries) && d.tries > 0 ? d.tries : 0;
  return [d.x, d.y].every(Number.isFinite) ? { x: d.x, y: d.y, yaw: Number.isFinite(d.yaw) ? d.yaw : null, phase: Number.isFinite(d.phase) ? d.phase : null } : null;
}

// ── точка кадра ── сколько точек экрана в одной точке кадра: целое, чтобы растр не мялся; кадр — около 960×540 (fine) или 640×360. Телефону с плотным экраном —
// не мельче двух: у SE 2020 (750×1334) мера округлялась до одной, и кадр выходил вчетверо тяжелее, чем у айфона 11. thrift — на сколько ступеней крупнее после
// того, как картину отбирали; крупнее полутора точек листа не бывает (шаг же вверх есть всегда)
export function dotOf(w, h, dpr = 1, { fine = true, touch = false, thrift = 0 } = {}) {
  const base = Math.max(touch && dpr >= 2 ? 2 : 1, Math.round(Math.sqrt(w * h / (fine ? 960 * 540 : 640 * 360))));
  return Math.min(base + thrift, Math.max(base + (thrift ? 1 : 0), Math.round(1.5 * dpr)));
}
