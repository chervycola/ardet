// ═══════════════════════════════════════
// УХО — слышит музыку загодя (слово автора 28.12: «сможешь ли ты синхронизировать визуальные эффекты со звуковыми?»)
// Треки идут кусками, и разобранный звук лежит у игры за сорок секунд до того, как прозвучит (src/audio/ardet-tracks.js onpart). Поэтому слушаем
// не то, что играет сейчас, а то, что сыграет: каждый кусок — понемногу, по паре миллисекунд в кадр — проходит через слух (hear.js) ровным шагом,
// шестьдесят раз в секунду трека, и ложится в таблицу. Кадр читает её по секунде, которая звучит в этот миг, с задержкой наушников:
// удар и вспышка пламени сходятся сами, при любой частоте кадров, и видно не то, что «только что было», а то, что звучит.
// Экрана и часов модуль не знает; сколько прошло на разбор — спрашивает у clock.
// ═══════════════════════════════════════
import { makeHear, hearStep, HEAR } from './hear.js';
import { NOTE, thinOf, thinAt, makeNote, noteOf, noteHeard, noteStep } from './deepnote.js';

const N = 2048, HALF = N / 2, LEN = 4096;                 // окно; сколько шагов помнит таблица: чуть больше минуты
// ШАГИ МУЗЫКИ (слово автора 29.12: «делай, чтобы картинка слышала треки, но не всегда»). Мир прислушивается не всё время, а когда сама музыка сделала шаг: вошла или вернулась
// бочка, пришла громкая часть, поднялся бас. Слушаем загодя, поэтому шаг известен за полминуты. Два признака: удар после тишины в QUIET секунд, за которым в BEAT секунд
// пришло ещё не меньше NEXT, — или громкость и бас вместе за AFTER секунд выше, чем за прежние BEFORE, хотя бы на RISE. Прислушался — на SPELL секунд; потом не меньше REST глух
export const SPELL = { QUIET: 8, BEAT: 8, NEXT: 3, BEFORE: 8, AFTER: 6, RISE: 0.29, LEAST: 0.13, EASE: 0.0015, LEN: 34, REST: 30, BIG: 0.5, SOON: 12, LONG: 20, PRE: 1.4, NEAR: 3 };
// ступень в BIG и выше (и бочка после тишины в LONG) — главное место трека: её мир не пропустит, если отдохнул хотя бы SOON. Чем дольше глух, тем меньшая ступень его окликнет: на EASE в секунду, но не ниже LEAST
export const EAR = { STEP: 1 / 60, LATE: 0.030, NOTE: 0.4 };         // шаг слуха, с; настолько слух узнаёт удар позже самого удара (окно и порог) — на столько и читаем вперёд; одну ноту (deepnote.js) — позже на четыре десятых

const win = new Float64Array(N), cos = new Float64Array(HALF), sin = new Float64Array(HALF), rev = new Uint16Array(N), re = new Float64Array(N), im = new Float64Array(N), dbA = new Float32Array(HALF), dbB = new Float32Array(HALF);
for (let i = 0; i < N; i++) { win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N); let r = 0; for (let b = 0; b < 11; b++) if (i >> b & 1) r |= 1 << 10 - b; rev[i] = r; }
for (let i = 0; i < HALF; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
// два кадра разом: один — действительной частью, другой — мнимой. На выходе — децибелы, как у AnalyserNode (окно Блэкмана, без сглаживания)
function spectrum() {
  for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, d = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += d) { const a = i + j, b = a + h, x = re[b] * cos[k] - im[b] * sin[k], y = re[b] * sin[k] + im[b] * cos[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  const q = 1 / (4 * N * N), lg = 10 / Math.LN10;
  for (let k = 0; k < HALF; k++) { const m = (N - k) & (N - 1), a = re[k] + re[m], b = im[k] - im[m], c = im[k] + im[m], e = re[m] - re[k]; dbA[k] = lg * Math.log((a * a + b * b) * q + 1e-30); dbB[k] = lg * Math.log((c * c + e * e) * q + 1e-30); }
}

export const makeEar = () => ({ id: null, bpm: 0, H: null, n: -1, parts: [], T: new Float32Array(LEN * 4), beat: new Float32Array(LEN), hits: [], count: 0, sum: new Float64Array(LEN), wait: [], best: null, steps: [], from: -1, D: makeNote(), deep: new Float32Array(LEN), low: new Float32Array(2048), ln: 0 });
function fresh(E, id, bpm) { E.D = makeNote(); E.ln = 0; E.id = id; E.bpm = bpm; E.H = makeHear(); E.n = -1; E.count = 0; E.parts.length = 0; E.hits.length = 0; E.sum.fill(0); E.wait.length = 0; E.best = null; E.steps.length = 0; E.from = -1; }
// шаг музыки: по одному на место (NEAR) и по порядку; up — какой высоты
function stepAdd(E, t, up = 0) { const S = E.steps, q = S.find(q => Math.abs(q.t - t) < SPELL.NEAR * 2); if (q) { q.up = Math.max(q.up, up); return; } let i = S.length; while (i && S[i - 1].t > t) i--; S.splice(i, 0, { t, up }); if (S.length > 64) S.shift(); }
// после каждого шага слуха: копится сумма громкости и баса, и по ней — ступени; удары после долгой тишины ждут, подтвердит ли их следующий ряд
function stepLook(E, o, hit) {
  if (E.from < 0) E.from = E.n; const n = E.n, s = n * EAR.STEP, F = q => Math.round(q / EAR.STEP), at = i => E.sum[((i % LEN) + LEN) % LEN]; E.sum[n % LEN] = (n > E.from ? at(n - 1) : 0) + o.level + o.bass;
  if (hit) { const L = E.hits, q = s - (L.length > 1 ? L[L.length - 2] : E.from * EAR.STEP); if (q >= SPELL.QUIET) E.wait.push([s, q >= SPELL.LONG ? SPELL.BIG : SPELL.RISE]); }
  while (E.wait.length && s >= E.wait[0][0] + SPELL.BEAT) { const [h, up] = E.wait.shift(); let c = 0; for (const q of E.hits) if (q > h && q <= h + SPELL.BEAT) c++; if (c >= SPELL.NEXT) stepAdd(E, h, up); }
  if (n % 15) return; const m = n - F(SPELL.AFTER), a = m - F(SPELL.BEFORE); if (a < E.from + F(1.5)) return;                    // первые полторы секунды слух только привыкает
  const up = (at(n) - at(m)) / F(SPELL.AFTER) - (at(m) - at(a)) / F(SPELL.BEFORE); if (up >= SPELL.LEAST && (!E.best || up > E.best.up)) E.best = { up, t: m * EAR.STEP };
  if (E.best && m * EAR.STEP - E.best.t >= SPELL.NEAR) { const { t, up: u } = E.best, h = E.hits.find(q => q > t - 1.5 && q < t + SPELL.NEAR); E.best = null; stepAdd(E, h === undefined ? t : h, u); }
}
// прислушался ли мир к секунде трека t: 0…1. Подъём кончается к самому шагу — первый удар застаёт мир уже слушающим; сходит за шесть секунд. own — шаги, отмеченные рукой: секунды трека
export function spellAt(E, t, own = null) {
  let end = own ? -1e9 : 0; for (const q of own || E.steps) { const s = own ? q : q.t, deaf = s - end; if (own ? deaf < 0 : q.up < SPELL.BIG ? deaf < SPELL.REST && end > 0 || q.up < Math.max(SPELL.LEAST, SPELL.RISE - SPELL.EASE * deaf) : deaf < SPELL.SOON && end > 0) continue; if (t < s - SPELL.PRE) return 0; end = s + SPELL.LEN; if (t < end + 6) return Math.min(1, (t - s + SPELL.PRE) / SPELL.PRE, (end + 6 - t) / 6); }
  return 0;
}
// новый кусок трека: B — разобранный звук, t — секунда трека у его начала, from — откуда он пошёл в дело
export function earPart(E, { id, bpm = 0, B, t, from }) {
  if (id !== E.id || t + from < E.n * EAR.STEP - 1) fresh(E, id, bpm);          // другой трек — или тот же, но сначала
  if (E.n < 0 && !E.parts.length) E.n = Math.max(-1, Math.floor((t + from) / EAR.STEP) - 1);       // застали с середины — оттуда и слушаем
  E.parts.push({ x: B.getChannelData(0), y: B.numberOfChannels > 1 ? B.getChannelData(1) : null, rate: B.sampleRate, t, from: t + from, to: t + B.length / B.sampleRate });
}
// окно, что кончается в секунду s: оба уха вместе
function take(p, s, out) { const e = Math.round((s - p.t) * p.rate) - N; for (let i = 0; i < N; i++) { const k = e + i, v = k < 0 || k >= p.x.length ? 0 : p.y ? (p.x[k] + p.y[k]) / 2 : p.x[k]; out[rev[i]] = v * win[i]; } }
// спектр одного окна, что кончается в секунду s, — для проверок
export const _spec = (x, rate, s) => { take({ x, y: null, rate, t: 0 }, s, re); im.fill(0); spectrum(); return dbA; };
// одна нота (слово о вещи «Пятьдесят два герца»; deepnote.js): низ прорежён и копится шаг за шагом, через стыки кусков; шесть раз из шестидесяти по последним двум третям секунды проходит Гёрцель
function noteAhead(E, p) {
  const by = thinOf(p.rate), rate = p.rate / by, n = Math.round(NOTE.SPAN * rate), s = E.n * EAR.STEP, { x, y } = p, at = i => (i < 0 || i >= x.length ? 0 : y ? (x[i] + y[i]) / 2 : x[i]);
  for (let j = Math.floor((s - EAR.STEP) * rate + 1e-6) + 1, end = Math.floor(s * rate + 1e-6); j <= end; j++) { if (E.ln === E.low.length) { E.low.copyWithin(0, E.ln - n); E.ln = n; } E.low[E.ln++] = thinAt(at, Math.round((j / rate - p.t) * p.rate), by); }
  if (E.n % 6 === 0 && E.ln >= n) noteHeard(E.D, noteOf(E.low.subarray(E.ln - n, E.ln), n, rate)); return noteStep(E.D, EAR.STEP);
}
// поработать не дольше ms: отдаёт, есть ли ещё что слушать
export function earWork(E, ms, clock = () => performance.now()) {
  const t0 = clock();
  while (E.parts.length) {
    const s = (E.n + 1) * EAR.STEP; while (E.parts.length > 1 && E.parts[1].from <= s) E.parts.shift(); const p = E.parts[0]; if (s + EAR.STEP > p.to) { if (E.parts.length < 2) { E.parts.length = 0; return false; } E.parts.shift(); continue; }
    take(p, s, re); take(p, s + EAR.STEP, im); spectrum();
    for (const f of [dbA, dbB]) { const o = hearStep(E.H, f, { rate: p.rate, fft: N, dt: EAR.STEP, bpm: E.bpm }), k = ++E.n % LEN; E.T.set([o.level, o.bass, o.mid, o.high], k * 4); E.beat[k] = o.beat === null ? -1 : o.beat; E.deep[k] = noteAhead(E, p); const hit = o.hits > E.count; if (hit) { E.count = o.hits; E.hits.push(E.n * EAR.STEP); if (E.hits.length > 160) E.hits.shift(); } stepLook(E, o, hit); }
    if (clock() - t0 >= ms) return true;
  }
  return false;
}
// на сколько секунд ухо впереди того, что звучит (id, t); трек ещё не его — будто далеко впереди
export const earAhead = (E, id, t) => (id === E.id ? E.n * EAR.STEP - t : 99);
// что слышно в секунду трека t; o — куда писать. Ещё не разобрано или уже забыто — тишина
export const silence = () => ({ level: 0, bass: 0, mid: 0, high: 0, hit: 0, hits: 0, beat: null, deep: 0, soon: Infinity });
export function earLook(E, id, t, o) {
  const s = t + EAR.LATE, x = s / EAR.STEP, k = Math.floor(x), f = x - k; if (id !== E.id || k < 0 || k + 1 > E.n || k <= E.n - LEN) { o.level = o.bass = o.mid = o.high = o.hit = o.deep = 0; o.beat = null; o.soon = Infinity; return o; }
  const a = k % LEN * 4, b = (k + 1) % LEN * 4, T = E.T, mix = i => T[a + i] + (T[b + i] - T[a + i]) * f; o.level = mix(0); o.bass = mix(1); o.mid = mix(2); o.high = mix(3); const q = E.beat[k % LEN]; o.beat = q < 0 ? null : (q + f * EAR.STEP * E.bpm / 60) % 1; o.deep = E.deep[Math.min(E.n, k + Math.round(EAR.NOTE / EAR.STEP)) % LEN];
  let i = E.hits.length - 1; while (i >= 0 && E.hits[i] > s) i--; o.soon = i + 1 < E.hits.length ? E.hits[i + 1] - s : Infinity; const left = i < 0 ? 0 : Math.max(0, 1 - (s - E.hits[i]) / HEAR.LIFE); o.hit = left * left; o.hits = i < 0 ? 0 : Math.round(E.hits[i] * 1000); return o;
}
