// ═══════════════════════════════════════
// ТЕМП ЖИВОГО ВХОДА — сколько ударов в минуту и где сейчас доля (liveear.js; weave/STAGE_2027-01-01.md). У треков темп написан в таблице (src/audio/ardet-tracks.js), здесь его никто не говорил: ухо находит само.
//   Каждый кадр приносит, сильно ли сейчас ударило. Десять последних секунд лежат полкой по сотым долям, и дважды в секунду полка сверяется сама с собой: через какой шаг удары повторяются — раз, два, три, четыре подряд.
//   Доля обязана делить такт нацело (такт — самый сильный повтор): иначе это рисунок бочки, а не темп. Бочка раз в такт — темп виден по одному такту.
//   Уверено — шаг явный, держится две секунды с лишним, и слушает ухо уже не меньше семи: по первым ударам песни легко принять рисунок бочки за долю. Не уверено — null: вещи мира живут своим ходом, как без музыки; обманывать их незачем. Потерял — ещё четыре секунды ведёт по памяти: сбивка и пауза — не новый темп.
//   Доля (beat) и счёт долей (pos) идут ровно и только подтягиваются к найденному месту, не быстрее и не медленнее своего хода на пятую, — рывка нет. Где в такте первая доля, ухо не говорит: картине это всё равно.
// Сверка — полмиллиона умножений; она разложена по кадрам, чтобы ни один из них не запнулся. Чистый модуль: часы приходят снаружи (test/stage.mjs).
// ═══════════════════════════════════════
export const TEMPO = {
  BIN: 0.01, LEN: 1024, LAGS: 480, EACH: 0.5,               // полка: шаг, с; длина; до какого повтора сверяет; как часто, с
  FROM: 0.335, TO: 0.87, MID: 0.5, WIDE: 0.85,              // шаг доли — от 180 до 69 в минуту; медленнее — услышит вдвое: шестьдесят в минуту бывает и у речи; охотнее — около 120, в октавах
  BAR: [110, 420], SURE: 0.24, LOST: 0.13, SAME: 0.03,      // где искать такт, шагов полки; явный ли шаг; ниже — потерян; тот же шаг — ближе трёх процентов
  NEED: 5, AGE: 7, REST: 4, HOLD: 4, OVER: 1.3, PULL: 0.3, TURN: 0.2,        // столько сверок подряд; столько секунд слушает, прежде чем сказать; после стольких без ударов слушает заново; столько секунд по памяти; другой шаг сильнее на треть — переходит; подтяжка доли за сверку; ход — не быстрее и не медленнее на пятую
};
const wrap = v => v - Math.round(v), read = (R, x) => { const i = Math.floor(x), f = x - i; return i + 1 < R.length ? R[i] + (R[i + 1] - R[i]) * f : 0; };
// per — шаг доли, с; n — сколько долей прошло, aim — сколько должно было; cand и runs — какой шаг примеряет и сколько сверок он держится; lag — докуда дошла сверка
export const makeTempo = () => ({ bpm: null, beat: null, pos: null, per: 0, n: 0, aim: 0, good: -99, since: 0, last: -99, cand: 0, runs: 0, sure: 0, t: 0, from: 0, lag: 0, power: 0, at: -1, shelf: new Float32Array(TEMPO.LEN), o: new Float32Array(TEMPO.LEN), R: new Float32Array(TEMPO.LAGS) });

// каждый кадр: t — часы уха, с; v — сильно ли ударило, 0…; dt — сколько прошло
export function tempoStep(T, t, v, dt) {
  const V = TEMPO, i = Math.floor(t / V.BIN); if (T.at < 0 || i - T.at > V.LEN) { T.shelf.fill(0); T.at = i; } while (T.at < i) T.shelf[++T.at % V.LEN] = 0; { const j = i % V.LEN; T.shelf[j] = Math.max(T.shelf[j], v); } T.t = t; if (v > 0) { if (t - T.last > V.REST) T.since = t; T.last = t; }
  compare(T, Math.ceil(V.LAGS * dt / V.EACH * 1.1));
  if (T.bpm) { const step = dt / T.per, lim = V.TURN * step; T.aim += step; T.n += step + Math.max(-lim, Math.min(lim, T.aim - T.n - step)); T.pos = T.n; T.beat = T.n - Math.floor(T.n); if (t - T.good > V.HOLD) { T.bpm = T.beat = T.pos = null; T.runs = 0; } }
  return T;
}
// полка против самой себя, по many повторов за кадр. Начало круга — снимок полки: сглажен на две сотых в обе стороны, среднее вычтено
function compare(T, many) {
  const V = TEMPO, { shelf, o, R } = T, N = V.LEN;
  if (!T.lag) { const a = q => shelf[((T.at - N + 1 + q) % N + N) % N]; let mean = 0; for (let k = 0; k < N; k++) { o[k] = k < 2 || k > N - 3 ? 0 : a(k - 2) + 2 * a(k - 1) + 3 * a(k) + 2 * a(k + 1) + a(k + 2); mean += o[k]; } mean /= N; T.power = 0; for (let k = 0; k < N; k++) { o[k] -= mean; T.power += o[k] * o[k]; } T.from = T.t; T.lag = 30; return; }
  for (const end = Math.min(V.LAGS, T.lag + many); T.lag < end; T.lag++) { const d = T.lag; let s = 0; for (let k = d; k < N; k++) s += o[k] * o[k - d]; R[d] = T.power > 1e-6 ? s / T.power * N / (N - d * 0.6) : 0; }
  if (T.lag >= V.LAGS) { T.lag = 0; decide(T); }
}
function decide(T) {
  const V = TEMPO, { R } = T, like = p => Math.exp(-0.5 * (Math.log2(p / V.MID) / V.WIDE) ** 2); let bar = 0, top = 0;
  for (let d = V.BAR[0]; d < V.BAR[1]; d++) if (R[d] > top * (d < bar + 12 ? 1 : 1.12) && R[d] >= R[d - 1] && R[d] >= R[d + 1]) { top = R[d]; bar = d; }      // из равных — короткий
  // насколько шаг p похож на долю: повторы через один, два, три, четыре шага против повторов посередине; или — такт в четыре таких шага
  const score = p => { const d = p / V.BIN, k = Math.round(bar / d), whole = top > V.SURE && (k < 2 || k > 8 || k === 5 || k === 7 || Math.abs(bar / d - k) > 0.03 * k) ? 0.4 : 1,
    each = (read(R, d) + 0.9 * read(R, 2 * d) + 0.8 * read(R, 3 * d) + 0.7 * read(R, 4 * d)) / 3.4 - 0.25 * Math.max(0, read(R, 1.5 * d), read(R, 2.5 * d)), once = k === 4 ? 0.48 * read(R, 4 * d) + 0.32 * read(R, 8 * d) : 0; return Math.max(each, once) * whole; };
  let best = V.FROM, bs = -1; for (let p = V.FROM; p <= V.TO; p *= 1.008) { const s = score(p) * like(p); if (s > bs) { bs = s; best = p; } } for (const q of [0.996, 0.998, 1.002, 1.004]) { const s = score(best * q) * like(best * q); if (s > bs) { bs = s; best *= q; } }
  const sure = T.sure = score(best), near = (a, b) => b > 0 && Math.abs(Math.log(a / b)) < V.SAME;
  if (T.bpm) {                                              // ведёт: тот же шаг — чуть поправить; другой — только если явно сильнее прежнего и держится
    const was = score(T.per); if (was > V.LOST) T.good = T.t; if (near(best, T.per)) { T.per += (best - T.per) * 0.4; T.runs = 0; }
    else if (sure > V.SURE && sure > was * V.OVER) { T.runs = near(best, T.cand) ? T.runs + 1 : 1; T.cand = best; if (T.runs > V.NEED + 1) { T.per = best; T.runs = 0; } } else T.runs = 0;
  } else { T.runs = sure > V.SURE ? (near(best, T.cand) ? T.runs + 1 : 1) : 0; T.cand = best; if (T.runs >= V.NEED && T.t - T.since >= V.AGE) { T.per = best; T.good = T.t; T.runs = 0; T.n = T.aim = Math.ceil(T.n) + phase(T); } else return; }
  T.bpm = 60 / T.per; T.aim += wrap(phase(T) - T.aim) * V.PULL;
}
// где доля сейчас: ноль — ровно на ударе. Гребёнка с шагом доли по снимку полки, свежее весит больше; с самого снимка прошло t − from
function phase(T) {
  const p = T.per / TEMPO.BIN, N = TEMPO.LEN, M = Math.max(12, Math.round(p / 2)); let best = 0, bs = -1e9;
  for (let m = 0; m < M; m++) { let s = 0, w = 1; for (let k = N - 3 - m / M * p; k > 2; k -= p) { s += w * read(T.o, k); w *= 0.9; } if (s > bs) { bs = s; best = m / M; } } return best + (T.t - T.from + 0.03) / T.per;
}
