// ═══════════════════════════════════════
// СЛУХ — что мир слышит в музыке, которая играет (слово автора 28.12: «сможешь ли ты синхронизировать визуальные эффекты со звуковыми?»; задумано —
// weave/REST_SOUND_2026-12-28.md §7 «на слух»): насколько громко, где бас, когда удар, какая сейчас доля. Любой трек, без подготовки.
// Мера: мир слышит музыку, а не мигает под неё. Поэтому всё здесь — относительно самого трека и с памятью о нём: тихая часть остаётся тихой, шум
// басом не становится, удар — не чаще трёх раз в секунду (чаще — уже мигание, от него бывает плохо), первые полторы секунды мир только прислушивается.
//   На входе — децибелы, какие отдаёт AnalyserNode.getFloatFrequencyData (fftSize 2048, smoothingTimeConstant 0); ничего не играет — null.
//   На выходе — H.out, один и тот же объект: level — громкость, около секунды; bass, mid, high — огибающие полос; hit — удар низа: единица и к нулю за
//   треть секунды; hits — сколько их было; beat — где мы внутри доли (четверти): 0 — сама доля; часы с ударами не сошлись — null. Всё — от 0 до 1.
//   Не чаще трёх раз в секунду обещано только ударам, полосы бывают и быстрее: они — для мелкого (пламя, звёзды, лампы), а свет всего кадра — только от level.
// Экрана, часов и случая модуль не знает: dt — сколько прошло музыки, в секундах. Другой bpm — другой трек: слушает заново. Кадры — любые, хоть рваные.
// ═══════════════════════════════════════

export const HEAR = {
  EDGE: [40, 230, 2500, 12000],                           // границы полос, Гц: низ — от баса до стука бочки, середина, верх
  SILENT: 1e-4, FLOOR: 2e-3,                              // тише — тишина; мерка громкости ниже не опускается: шипение плёнки — не музыка
  START: 1.5, FORGET: 1,                                  // сколько прислушивается; через сколько секунд после конца забывает трек
  LEVEL: 0.5, GLIDE: 0.4, RANGE: 24,                      // громкость: средняя за столько, ход за столько; размах — 24 дБ
  HEAD: 6, EASE: 0.06, KEEP: 8,                           // её мерка: начало — ещё не весь трек, берёт 6 дБ запаса; оседает на 0,06 дБ/с, но не дальше 8 дБ от самого громкого
  FALL: [0.25, 0.18, 0.12],                               // полосы спадают: низ тяжелее, верх легче, с
  SHARE: [1.6, 0.4, 0.15], REST: 0.3, HOLD: 0.4,          // единица полосы — её же вершина (оседает на 0,3 дБ/с, не ниже 0,4 сильнейшей), но не меньше этой доли от мерки громкости: нет в треке баса — нет его и здесь
  RISE: 0.37, LOUD: 0.85, FAR: 0.115,                     // удар — низ вырос на 0,37 своей вершины и на 0,85 громкости трека против самого громкого за последние 115 мс
  SLOW: 0.05, OLD: 4,                                     // прошлый кадр старше 50 мс — спрос строже: за десятую секунды высоко поднимется и мягкая волна баса
  GAP: 1 / 3 + 0.005, LIFE: 0.34,                         // не чаще трёх в секунду; сколько удар живёт
  GATE: 0.12, NEED: 4, TIGHT: 0.045, MOST: 0.85, MANY: 7, // часы сошлись: четыре удара легли в одну точку доли, кучно, и почти все последние — в неё или в «и»; перейти в другую точку — семь из восьми
  PULL: 0.25, TURN: 0.2, WAIT: 8,                         // подстройка — на четверть ошибки, ходом быстрее или медленнее на пятую; без подтверждения идут восемь секунд
};
const DB = Math.LN10 / 10, PAST = 64, LAST = 8;           // сколько прошлых кадров помнит низ (хватит и на 240 в секунду) и сколько ударов — часы
const up = dB => Math.pow(10, dB / 20), cl = v => (v < 0 ? 0 : v > 1 ? 1 : v), wrap = v => v - Math.round(v);

export const makeHear = () => ({
  out: { level: 0, bass: 0, mid: 0, high: 0, hit: 0, hits: 0, beat: null },
  t: 0, age: 0, off: 0, at: -9,                           // часы слуха; сколько слушает трек; сколько тихо; когда был удар
  avg: 0, mean: 0, top: HEAR.FLOOR, best: 0,              // громкость сейчас, средняя за начало, мерка, самое громкое
  amp: new Float64Array(3), env: new Float64Array(3), ref: new Float64Array(3), big: new Float64Array(3),       // полосы: сейчас, огибающая, вершина, сильнейшая
  n: 0, was: new Float64Array(PAST), when: new Float64Array(PAST),                                              // прошлые кадры низа
  bpm: 0, raw: 0, zero: 0, aim: 0, lock: false, held: 0, hn: 0, ph: new Float64Array(LAST),                     // часы: сколько долей прошло, где у них ноль и где он должен быть, сошлись ли, сколько без подтверждения; чужие удары
});
// трек кончился: следующий слушает с чистого листа. Счётчик ударов не сбрасывается — по нему узнают новый удар
function forget(H) { H.age = H.avg = H.mean = H.best = H.n = H.hn = H.held = 0; H.top = HEAR.FLOOR; H.lock = false; H.ref.fill(0); H.big.fill(0); }

export function hearStep(H, freq, { rate, fft, dt, bpm = 0 }) {
  const o = H.out, { amp, env, ref, big } = H; if (!(dt > 0)) return o;
  if (bpm !== H.bpm) { if (H.bpm) forget(H); H.bpm = bpm; }
  // полосы: мощность всех частот, что в неё попали. Пусто — это −∞ децибел, мощность ноль
  let all = 0;
  for (let b = 0; b < 3; b++) {
    let p = 0; if (freq) { const k = fft / rate, end = Math.min(freq.length, Math.round(HEAR.EDGE[b + 1] * k)); for (let i = Math.max(1, Math.round(HEAR.EDGE[b] * k)); i < end; i++) p += Math.exp(freq[i] * DB); }
    amp[b] = Math.sqrt(p); all += p;
  }
  all = Math.sqrt(all); const on = all > HEAR.SILENT, before = H.avg; H.t += dt;
  if (on) { H.off = 0; H.age += dt; } else { all = 0; if ((H.off += dt) > (freq ? HEAR.WAIT : HEAR.FORGET) && H.age) forget(H); }

  // громкость. first — в самом начале средняя берётся честной средней, а не ползёт от нуля
  const first = on ? dt / H.age : 0, q = cl(H.age / HEAR.START), soft = q * q * (3 - 2 * q);
  H.avg += (all - H.avg) * Math.max(1 - Math.exp(-dt / HEAR.LEVEL), first);
  if (on && H.age <= HEAR.START) { H.mean += (all - H.mean) * first; H.top = Math.max(HEAR.FLOOR, H.mean * up(HEAR.HEAD)); }
  else if (on) { H.best = Math.max(H.best, H.avg); H.top = Math.max(HEAR.FLOOR, H.top * up(-HEAR.EASE * dt), H.avg, H.best * up(-HEAR.KEEP)); }
  o.level += (soft * cl(1 + 20 * Math.log10(H.avg / H.top) / HEAR.RANGE) - o.level) * (1 - Math.exp(-dt / HEAR.GLIDE)); if (o.level < 1e-3) o.level = 0;

  // огибающие: вверх — сразу (окно анализатора и так сглаживает кадр-другой), вниз — своим спадом
  for (let b = 0; b < 3; b++) {
    if (on) { big[b] = Math.max(big[b], amp[b]); ref[b] = Math.max(amp[b], ref[b] * up(-HEAR.REST * dt), big[b] * HEAR.HOLD); }
    env[b] = Math.max(on ? soft * cl(amp[b] / Math.max(ref[b], HEAR.SHARE[b] * H.top)) : 0, env[b] * Math.exp(-dt / HEAR.FALL[b])); if (env[b] < 1e-3) env[b] = 0;
  }
  o.bass = env[0]; o.mid = env[1]; o.high = env[2];

  // удар — не громкий низ, а крутой: от прошлых кадров к этому. От старых к новым: past — самое громкое с тех пор, иначе удар — и всякая дрожь внутри гула
  let past = 0, steep = false;
  for (let i = Math.max(0, H.n - PAST); i < H.n; i++) {
    const ago = H.t - H.when[i % PAST]; if (ago > HEAR.FAR) continue;
    past = Math.max(past, H.was[i % PAST]); if (amp[0] - past >= Math.max(HEAR.LOUD * before, (HEAR.RISE + HEAR.OLD * Math.max(0, ago - HEAR.SLOW)) * ref[0])) steep = true;
  }
  H.was[H.n % PAST] = amp[0]; H.when[H.n++ % PAST] = H.t;
  const hit = on && steep && H.age > HEAR.START && H.t - H.at >= HEAR.GAP; if (hit) { H.at = H.t; o.hits++; }
  const left = cl(1 - (H.t - H.at) / HEAR.LIFE); o.hit = left * left;

  // часы: идут сами — темп известен, удары только поправляют
  o.beat = null; if (!(bpm > 0) || !freq) return o;
  const adv = dt * bpm / 60, turn = HEAR.TURN * adv; H.raw += adv; H.held += dt; H.zero += Math.max(-turn, Math.min(turn, wrap(H.aim - H.zero)));
  if (hit) tick(H);
  if (H.lock && H.held < HEAR.WAIT) { const b = H.raw - H.zero; o.beat = b - Math.floor(b); }
  return o;
}

// удар для часов. Попал в долю — подтвердил и чуть поправил ход. Мимо — запомнили, но с места не сошли: бочка то и дело играет в слабую долю, в «и», и это не повод
// перескакивать. Перейдут, только если их давно никто не подтверждал и почти все удары легли в другую точку. Отпущенные часы свою долю помнят: первый же удар в неё их возвращает
function tick(H) {
  const e = wrap(H.raw - H.aim), shown = H.lock && H.held < HEAR.WAIT;
  if (H.lock && Math.abs(e) <= HEAR.GATE) { if (!shown) H.zero = H.aim; H.aim += e * HEAR.PULL; H.held = H.hn = 0; return; }
  H.ph[H.hn++ % LAST] = H.raw; if (shown) return;
  const n = Math.min(H.hn, LAST); let best = 0, half = 0, mean = 0, wide = 0;
  for (let i = 0; i < n; i++) {
    let c = 0, h = 0, s = 0, s2 = 0; for (let j = 0; j < n; j++) { const d = wrap(H.ph[j] - H.ph[i]), a = Math.abs(d); if (a <= HEAR.GATE) { c++; s += d; s2 += d * d; } else if (a >= 0.5 - HEAR.GATE) h++; }
    if (c > best) { best = c; half = h; mean = H.ph[i] + s / c; wide = s2 / c - (s / c) ** 2; }
  }
  if (best < (H.lock ? HEAR.MANY : HEAR.NEED) || best + half < HEAR.MOST * n || wide > HEAR.TIGHT ** 2) return;
  H.zero = H.aim = mean; H.lock = true; H.held = H.hn = 0;
}
