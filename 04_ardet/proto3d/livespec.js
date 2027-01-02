// ═══════════════════════════════════════
// СПЕКТР ПО ПАМЯТИ — то же, что отдаёт анализатор браузера (Web Audio API, AnalyserNode: окно Блэкмана, децибелы, без сглаживания), но для окна, которое кончилось раньше. Анализатор говорит только о последнем миге; кадр опоздал — и удар между
//   кадрами пропал бы. А звук за последние полсекунды лежит у анализатора целиком (getFloatTimeDomainData), и ухо сцены проходит по нему пропущенными шагами: слышит одинаково и на шестидесяти кадрах в секунду, и на двадцати (livein.js makeHall).
//   Два ряда каналов — за один проход: один ряд — действительной частью, другой — мнимой; сумма их мощностей выходит сама: |A|² + |B|² = (|Z(k)|² + |Z(n−k)|²) / 2.
// Чистый модуль: test/stage.mjs сверяет его с отдельно написанным анализатором.
// ═══════════════════════════════════════
const made = new Map();
// n — длина окна, степень двойки. Отдаёт (a, b, end, out): окно обоих рядов, что кончается на отсчёте end, — в децибелы out (n / 2 частот)
export function spectrum(n) {
  const old = made.get(n); if (old) return old;
  const half = n >> 1, bits = Math.log2(n), win = new Float64Array(n), cos = new Float64Array(half), sin = new Float64Array(half), rev = new Uint32Array(n), re = new Float64Array(n), im = new Float64Array(n), T = 2 * Math.PI / n, lg = 10 / Math.LN10;
  for (let i = 0; i < n; i++) { win[i] = 0.42 - 0.5 * Math.cos(T * i) + 0.08 * Math.cos(2 * T * i); let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; } for (let i = 0; i < half; i++) { cos[i] = Math.cos(T * i); sin[i] = -Math.sin(T * i); }
  const run = (a, b, end, out) => {
    for (let i = 0, k = end - n; i < n; i++, k++) { const r = rev[i], w = k < 0 ? 0 : win[i]; re[r] = w && a[k] * w; im[r] = w && b[k] * w; }
    for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, d = n / s; for (let i = 0; i < n; i += s) for (let j = i, k = 0, e = i + h; j < e; j++, k += d) { const q = j + h, x = re[q] * cos[k] - im[q] * sin[k], y = re[q] * sin[k] + im[q] * cos[k]; re[q] = re[j] - x; im[q] = im[j] - y; re[j] += x; im[j] += y; } }
    for (let k = 0; k < half; k++) { const m = (n - k) & (n - 1); out[k] = lg * Math.log((re[k] * re[k] + im[k] * im[k] + re[m] * re[m] + im[m] * im[m]) / (2 * n * n) + 1e-30); } return out;
  };
  made.set(n, run); return run;
}
