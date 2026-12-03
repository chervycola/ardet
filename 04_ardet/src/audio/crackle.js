// ═══════════════════════════════════════
// ТРЕСК КОСТРА — слышен вблизи: щелчок полена (audio.js playCrackle); чем ближе — тем
// слышнее, дальше CRACKLE_R — тишина. Редко и не по часам: раз в одну–четыре секунды,
// изредка — два подряд. За бумагой мир стоит — молчит и костёр (main.js stepFx).
// ═══════════════════════════════════════
export const CRACKLE_R = 230;                 // точек мира: дальше костра не слышно

// громкость щелчка 0…0.9 по расстоянию до костра
export const crackleVol = d => (d >= CRACKLE_R ? 0 : 0.9 * (1 - Math.max(0, d) / CRACKLE_R) ** 2);

let next = 0;
// пора ли щёлкнуть в мгновение t (шаги мира); сам назначает следующий срок
export function crackleDue(t, rnd = Math.random) {
  if (next - t > 300) next = t;               // время мира начато заново — срок не ждёт прежнего
  if (t < next) return false;
  next = t + (rnd() < 0.22 ? 5 + Math.floor(rnd() * 7) : 50 + Math.floor(rnd() * 190));
  return true;
}
export const _crackleReset = () => { next = 0; };
