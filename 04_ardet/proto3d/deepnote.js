// ═══════════════════════════════════════
// ОДНА НОТА — звучит ли сейчас соль-диез контроктавы, 51,9 Гц (HEAR.deep, heard.js). Нужна одной вещи — «Пятьдесят два герца»: она ждёт именно эту ноту и других не слышит.
//   Соседние ноты — в трёх герцах: соль 49,0 и ля 55,0; между ними ещё и гул сети, 50. Отличить их за одно короткое окно нельзя: чтобы узнать высоту на полутон так низко, надо послушать хотя бы треть секунды.
//   Поэтому окно длинное, две трети секунды. Звук сперва прорежён до девятисот с лишним отсчётов в секунду (thin), а потом по нему проходит Гёрцель — от 44 до 61 герца через полгерца: где вершина, там и нота; между шагами — по трём точкам.
//   Нота — это когда вершина узкая (не рокот и не бочка), стоит на своём месте и держит заметную долю низа. Услышал дважды подряд — верит; одна нота, чистая, — верит сразу.
// Живой вход отдаёт окно целиком (livein.js), треки — по шагу загодя (ear.js). Чистый модуль, без часов: test/stage.mjs.
// ═══════════════════════════════════════
export const NOTE = {
  HZ: 55 / Math.pow(2, 1 / 12), NEAR: 1, EDGE: 1.35,        // соль-диез от ля 55: 51,91; ближе герца — она, дальше 1,35 — уже не она (гул сети — в 1,91)
  FROM: 44, TO: 61, STEP: 0.5, THIN: 950, SPAN: 0.68,       // где искать, Гц; прореживание, отсчётов в секунду (около); окно, с
  PART: [0.1, 0.24], CLEAR: [2.4, 4], PURE: 9, QUIET: 2e-4, // доля в низе и чистота вершины: меньше первого — нет, больше второго — да; такой чистой верит с первого раза; тише — тишина
  EACH: 1 / 15, RISE: 0.08, FALL: 0.4,                      // как часто слушает, с; за сколько проступает и сходит, с
};
const TAU = 2 * Math.PI, ramp = (v, [a, b]) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, GRID = Math.round((NOTE.TO - NOTE.FROM) / NOTE.STEP) + 1, amp = new Float64Array(GRID), wins = new Map();
const winOf = n => { let w = wins.get(n); if (!w) { w = new Float64Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(TAU * (i + 0.5) / n); wins.set(n, w); } return w; };
// во сколько раз прореживать и что выйдет
export const thinOf = rate => Math.max(1, Math.round(rate / NOTE.THIN));
// прорежённый отсчёт, что кончается на x[e]: два окна шириной by подряд — высокое, ложась на низ, слабеет в тысячу раз. at(i) — отсчёт i
export function thinAt(at, e, by) { let s = 0; for (let i = 1 - by; i < by; i++) s += at(e - by + 1 + i) * (by - Math.abs(i)); return s / (by * by); }
// окно x (последние отсчёты входа) → прорежённое, концом к концу. Отдаёт { n, rate }
export function thin(x, rate, out) { const by = thinOf(rate), n = Math.min(out.length, Math.floor((x.length - 2 * by) / by)); for (let k = 0; k < n; k++) { const e = x.length - 1 - (n - 1 - k) * by; let s = 0; for (let i = 1 - by; i < by; i++) s += x[e - by + 1 + i] * (by - (i < 0 ? -i : i)); out[k] = s / (by * by); } return { n, rate: rate / by }; }
// что за нота в окне: hz — где вершина, part — какую долю низа она держит (чистый тон — единица), clear — во сколько раз она выше того, что в стороне
export function noteOf(x, n, rate) {
  const w = winOf(n), V = NOTE; let e = 0, sw = 0; for (let i = 0; i < n; i++) { e += x[i] * x[i] * w[i]; sw += w[i]; } const rms = Math.sqrt(2 * e / sw); if (!(rms > V.QUIET)) return { hz: 0, part: 0, clear: 0 };
  let b = 0; for (let g = 0; g < GRID; g++) { const c = 2 * Math.cos(TAU * (V.FROM + g * V.STEP) / rate); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const s = x[i] * w[i] + c * s1 - s2; s2 = s1; s1 = s; } amp[g] = 2 * Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) / sw; if (amp[g] > amp[b]) b = g; }
  if (b === 0 || b === GRID - 1) return { hz: 0, part: 0, clear: 0 };                                       // вершина — за краем: нота не отсюда
  const l = q => Math.log(Math.max(amp[q], 1e-12)), y0 = l(b - 1), y1 = l(b), y2 = l(b + 1), hz = V.FROM + (b + 0.5 * (y0 - y2) / Math.min(-1e-9, y0 - 2 * y1 + y2)) * V.STEP; let far = 0, k = 0; for (let g = 0; g < GRID; g++) if (Math.abs(g - b) * V.STEP >= 3) { far += amp[g]; k++; }
  return { hz, part: amp[b] / rms, clear: amp[b] / Math.max(1e-9, far / k) };
}
// насколько это она: 0…1
export const isIt = q => (q.hz ? (1 - ramp(Math.abs(q.hz - NOTE.HZ), [NOTE.NEAR, NOTE.EDGE])) * ramp(q.part, NOTE.PART) * ramp(q.clear, NOTE.CLEAR) : 0);
// слушает раз в EACH
export const makeNote = () => ({ v: 0, was: 0, want: 0, q: { hz: 0, part: 0, clear: 0 } });
export function noteHeard(D, q) { const s = isIt(q); D.q = q; D.want = q.clear > NOTE.PURE ? s : Math.min(s, D.was); D.was = s; return D.want; }
export function noteStep(D, dt) { D.v += (D.want - D.v) * (1 - Math.exp(-dt / (D.want > D.v ? NOTE.RISE : NOTE.FALL))); if (D.v < 1e-3) D.v = 0; return D.v; }
