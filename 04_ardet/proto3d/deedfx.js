// ═══════════════════════════════════════
// ОТКЛИКИ ВЕЩЕЙ НА ДЕЛА (deeds.js) — без слов, тем, что в сцене дела уже сказано. Чистые часы движения: t — секунд
// с дела. Без зависимостей: их берут формы (town.js, townfar.js, wrecks.js) и main.js
// ═══════════════════════════════════════
// костёр: «Пламя оседает, как весы под гирей, и выпрямляется» — чаша весов: вниз, чуть выше меры, на место.
// t — секунд с приношения; доля, на которую языки ниже (меньше нуля — чуть выше)
export function fireSink(t) {
  if (!(t >= 0) || t > 3.2) return 0;
  return 0.42 * Math.exp(-t / 0.9) * Math.sin(Math.PI * t / 0.7);
}
// озеро: «Круги расходятся — но не симметрично. Они идут только в одну сторону: к тебе». Круги — дугами от места,
// куда упал камень, в сторону бросившего; i — номер круга, t — секунд с броска. Радиус и сила; круга нет — null
// AT — камень летит из руки до воды (звук всплеска — тогда же, undersound.js plop)
export const RIPPLE = { N: 4, AT: 0.42, GAP: 0.5, SPEED: 6.5, LIFE: 6.5, SPAN: 1.1 };
export function rippleAt(i, t) {
  const u = t - RIPPLE.AT - i * RIPPLE.GAP;
  if (!(u > 0) || u > RIPPLE.LIFE) return null;
  return { r: 0.8 + u * RIPPLE.SPEED, a: 0.8 * (1 - u / RIPPLE.LIFE) };
}
// ворон: «Ворон клюёт — но не корку. Клюёт воздух рядом с ней. Три раза. Четыре. Пять». Наклон головы 0…1
export const PECKS = { N: 5, AT: 0.7, EVERY: 0.55, LEN: 0.3 };
export function peckAt(t) {
  if (!(t >= PECKS.AT)) return 0;
  const k = Math.floor((t - PECKS.AT) / PECKS.EVERY), u = (t - PECKS.AT - k * PECKS.EVERY) / PECKS.LEN;
  return k < PECKS.N && u < 1 ? Math.sin(Math.PI * u) : 0;
}
export const croakAt = () => PECKS.AT + PECKS.N * PECKS.EVERY + 0.5;   // «Потом говорит» — после пятого клевка
// монета: летит, звякает о сухое дно, крутится на ребре и ложится. t — секунд с броска: где она и как стоит
export const COIN = { FALL: 0.45, SPIN: 1.5 };
export function coinAt(t) {
  if (!(t >= 0)) return null;
  if (t < COIN.FALL) { const u = t / COIN.FALL; return { fly: true, u, tilt: Math.PI / 2, spin: t * 30 }; }
  const v = Math.min(1, (t - COIN.FALL) / COIN.SPIN);
  return { fly: false, u: 1, tilt: (1 - v) * (1 - v) * 1.25, spin: (t - COIN.FALL) * (9 + 20 * v * v) };   // крутится быстрее, ложась
}
// где может лечь n-я брошенная монета: на сухом дне фонтана, у края, где сухо (fountain: дно на высоте 2, сухо — с 13 до 16,5);
// salt — следующая проба, если место занято (town.js отводит монеты от лежащих)
export function coinSpot(n, salt = 0) {
  const h = (a, b) => { let x = (Math.imul(n + 1, 2654435761) ^ Math.imul(a + salt * 977, 40503) ^ b) >>> 0; x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
  const a = h(7, 11) * Math.PI * 2, r = 13.2 + h(5, 3) * 3;
  return [Math.sin(a) * r, Math.cos(a) * r - 16, h(9, 1) * Math.PI];
}
export const COINS_SHOWN = 40;
// сколько вещь отвечает на дело (секунд): пока отвечает, повтор дела её не перебивает
export const DEED_BUSY = { campfire_throw: 3.2, lake_stone: 9, fountain_coin: 2, raven_feed: 4.5, train_brake: 9, powerline_touch: 12, basement_door: 2.4, door_knock: 1.4, dice_roll: 0.8, cross_push: 0.6, pipeline_valve: 1.2 };
export const deedBusy = key => DEED_BUSY[key] || 0.6;
// машинист: «чуть поворачивает голову — не к тебе, к ручке. Смотрит на неё, как на вещь, про которую знал давно».
// Поворот и наклон головы 0…1 по секундам с рывка ручки
export function brakeLook(t) {
  if (!(t >= 0) || t > 9) return 0;
  const inn = Math.min(1, t / 0.9), out = t > 7 ? Math.max(0, 1 - (t - 7) / 2) : 1, e = x => x * x * (3 - 2 * x);
  return e(inn) * e(out);
}
