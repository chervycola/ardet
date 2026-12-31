// ═══════════════════════════════════════
// ЗВУК КРАСНОГО ПОЛДНЯ — сердце и голос (расписание — noonplan.js; правила — как у всего верха, oversound.js: контекста нет или он спит — ни узла).
//   Мир уходит по одному: листва, ветер, костёр, последним — свой шаг; возвращается в обратном порядке: первым шаг, за ним огонь.
//   Сердце: на каждый толчок красного — двойной глухой удар, сперва еле слышный. Голос: одна нота «а» сквозь зубы; за всё время она вползает на терцию, дрожит чаще и шире, и каждый удар её
//   подталкивает. Очередного удара нет — и голос ломается: щелчок в октаву и тишина. Последний вдох — без звука: слышно только, что не слышно ничего.
//   Тишина полудня (duck) этих двоих не касается: они идут мимо неё (undersound.js apart). Музыки — тоже: она играет сама.
// ═══════════════════════════════════════
import { ctx, filt, amp, chain, bend, wave, layer, run, ride, quit, ready, anew, noise, env, apart } from './undersound.js';
import { NOON, beatAt } from './noonplan.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, ramp = (t, a, b) => sm((t - a) / (b - a));

// ── СКОЛЬКО МИРА СЛЫШНО ── Z — полдень здесь (skygame.js noonHere): листва и костёр — доля их громкости; all — насколько приглушено всё прочее, и шаг (0 — как есть, 1 — почти тишина). Ветер садится
// сам (noonplan.js noonWind)
export function worldEar({ t, flow, w = 1 }) {
  const u = t - NOON.LEAVE, E = t >= 0 ? { leaf: 1 - ramp(t, 1, 6) + ramp(u, 12, 18), fire: 1 - ramp(t, 9, 14) + ramp(u, 2.5, 8), all: ramp(t, 11, 17) - ramp(u, 1, 4) } : { leaf: 1 - cl(flow * 4), fire: 1 - cl(flow * 2), all: flow };      // без часов (?noon=доля) — по доле
  return { leaf: 1 - (1 - E.leaf) * w, fire: 1 - (1 - E.fire) * w, all: E.all * w };
}

// ── СЕРДЦЕ ── k — какой удар, 0…1 (первый … последний); lv — громкость. Два глухих толчка; к концу они теснее. Низ — самому телу, верх потише — тем, чей динамик низа не отдаёт
export const HEART = { F: [52, 45], LV: [0.06, 0.26], GAP: [0.3, 0.19] };
export function heartbeat(k, lv = 1) {
  if (!(lv > 0) || !ready()) return; const t0 = ctx.currentTime + 0.012, v0 = lv * HEART.LV[0] * (HEART.LV[1] / HEART.LV[0]) ** k, gap = mix(HEART.GAP[0], HEART.GAP[1], k), lid = filt('lowpass', 420, 0.5); lid.connect(apart());
  for (const [at, f, v] of [[0, HEART.F[0], v0], [gap, HEART.F[1], v0 * 0.74]]) for (const [r, a, tau] of [[1, 1, 0.075], [2.04, 0.34, 0.045], [3.1, 0.2, 0.028]]) {
    const o = ctx.createOscillator(), g = amp(0), t = t0 + at; o.frequency.setValueAtTime(f * r * 1.75, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.011); g.gain.setTargetAtTime(0, t + 0.03, tau); chain(o, g, lid); o.start(t); o.stop(t + 0.03 + tau * 8);
  }
  { const n = noise(), b = filt('lowpass', 130, 0.8), g = amp(0); env(g, t0, [[0.008, v0 * 0.9], [0.06, v0 * 0.2], [gap, 0], [gap + 0.008, v0 * 0.6], [gap + 0.09, 0]]); chain(n, b, g, lid); n.start(t0, Math.random()); n.stop(t0 + gap + 0.12); }
}

// ── ГОЛОС ── F0 — откуда, RISE — на сколько вползает (малая терция, 6 : 5); FROM — с какой секунды; формант две, как у «а», но рот полуоткрыт: зубы. LV — вершина у самого срыва
export const VOICE = { F0: 174.6, RISE: 1.2, FROM: 8, LV: 0.44, TREM: [4.1, 7.4], WIDE: [7, 62] };
// какой он в секунду t: высота, громкость (доля LV), частота и размах дрожи, центов; хрип
export function voiceAt(t) {
  if (!(t > VOICE.FROM) || t >= NOON.MISS) return null; const p = (t - VOICE.FROM) / (NOON.MISS - VOICE.FROM), i = beatAt(t), u = i < 0 ? 9 : t - NOON.T[i], push = i < 0 ? 0 : Math.exp(-u / 0.22) * Math.min(1, u / 0.04) * (0.35 + 0.65 * i / (NOON.BEATS - 1));
  return { f: VOICE.F0 * VOICE.RISE ** (p ** 1.4) * 2 ** (push * 45 / 1200), lv: 0.02 * 50 ** (p ** 0.8) * (1 + 0.5 * push) * sm(p * 9), rate: mix(...VOICE.TREM, p * p), wide: mix(...VOICE.WIDE, p ** 1.8), hoarse: ramp(p, 0.55, 1), open: 0.35 * p + 0.35 * push };
}
let voice = null; anew.push(() => { voice = null; });
function throat() {
  const L = voice = layer(); L.g.disconnect(); L.g.connect(apart());
  const sum = amp(0.5), tone = f => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; return run(L, o); };
  L.o = [tone(VOICE.F0), tone(VOICE.F0)]; L.low = tone(VOICE.F0 / 2); L.lowG = amp(0); L.o[1].detune.value = 5; chain(L.o[0], sum); chain(L.o[1], amp(0.6), sum); chain(L.low, L.lowG, sum);                     // нижняя пила, октавой ниже, — хрип: связки срываются через раз
  // дрожь: ровная волна и случайная поверх; она же качает и громкость
  L.lfo = ctx.createOscillator(); L.lfo.frequency.value = VOICE.TREM[0]; run(L, L.lfo); L.vib = amp(0); L.jit = amp(0); chain(L.lfo, L.vib); chain(run(L, wave(11), Math.random() * 8), L.jit); for (const o of [...L.o, L.low]) { L.vib.connect(o.detune); L.jit.connect(o.detune); }
  L.sway = amp(0.8); L.swayG = amp(0); chain(L.lfo, L.swayG, L.sway.gain);
  // рот: две форманты и третья, железная, — как смычок по листу; зубы: шипение в такт связкам
  const mouth = amp(1); L.f1 = filt('bandpass', 520, 7); L.f2 = filt('bandpass', 1240, 9); L.f3 = filt('bandpass', 2630, 22); chain(sum, L.f1, amp(1.5), mouth); chain(sum, L.f2, amp(1.1), mouth); chain(sum, L.f3, amp(0.7), mouth);
  L.air = amp(0); const buzz = amp(0); chain(L.o[0], bend(x => Math.max(0, x) ** 3), buzz.gain); chain(run(L, noise(), Math.random() * 2), filt('bandpass', 4300, 0.9), buzz, L.air, mouth);
  chain(mouth, filt('highpass', 150, 0.7), bend(x => Math.tanh(x * 1.8) / 1.8), L.sway, L.g); return L;
}
const DONE = { i: -1, t: -1 }; anew.push(() => { DONE.i = -1; DONE.t = -1; });
// зовут каждый кадр: Z — полдень здесь; t — его секунды (−1 — его нет), q — насколько странник под небом; у места памяти (still) — ни сердца, ни голоса
export function noonVoice({ t, w: q = 1, still = 0 }) {
  const w = q * (1 - still);
  const go = t >= 0 && t < NOON.LEN && w > 0, i = go ? beatAt(t) : -1, was = DONE.i, fresh = go && t > DONE.t && t - DONE.t < 1.5; DONE.i = i; const past = DONE.t; DONE.t = go ? t : -1;
  if (fresh && i > was) heartbeat(i / (NOON.BEATS - 1), w);
  if (fresh && past < NOON.MISS && t >= NOON.MISS) { crackVoice(); return; }
  const V = go ? voiceAt(t) : null; if ((!voice && !V) || !ready()) return; const L = voice || throat(), c = ctx.currentTime;
  if (!ride(L, V ? VOICE.LV * V.lv * w : 0, V ? 0.09 : 0.25, () => { if (voice === L) voice = null; }) || !V) return;
  for (const o of L.o) o.frequency.setTargetAtTime(V.f, c, 0.05); L.low.frequency.setTargetAtTime(V.f / 2, c, 0.05); L.lowG.gain.setTargetAtTime(0.75 * V.hoarse, c, 0.2);
  L.lfo.frequency.setTargetAtTime(V.rate, c, 0.3); L.vib.gain.setTargetAtTime(V.wide, c, 0.2); L.jit.gain.setTargetAtTime(6 + V.wide * 0.55, c, 0.2); L.swayG.gain.setTargetAtTime(0.05 + 0.24 * V.hoarse, c, 0.3); L.air.gain.setTargetAtTime(0.5 + 0.8 * V.hoarse, c, 0.3);
  L.f1.frequency.setTargetAtTime(mix(480, 760, V.open), c, 0.08); L.f2.frequency.setTargetAtTime(mix(1220, 1460, V.open), c, 0.08);
}
// голос сломался: сухой щелчок, рывок в октаву — и ничего
function crackVoice() {
  const L = voice; voice = null; if (!L || !ready()) return; const t = ctx.currentTime + 0.005, g = L.g.gain, lv = Math.max(0.02, g.value); clearTimeout(L.tm); g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(lv, t); g.linearRampToValueAtTime(lv * 1.25, t + 0.03); g.setValueAtTime(lv * 0.9, t + 0.1); g.linearRampToValueAtTime(0, t + 0.135);
  for (const [o, r] of [[L.o[0], 2], [L.o[1], 2.012], [L.low, 1]]) { const f = o.frequency.value; o.frequency.cancelScheduledValues(ctx.currentTime); o.frequency.setValueAtTime(f, t + 0.012); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.04); }
  { const n = noise(), b = filt('bandpass', 2100, 1.2), c = amp(0); env(c, t, [[0.0015, lv * 1.1], [0.012, lv * 0.3], [0.03, 0]]); chain(n, b, c, apart()); n.start(t, Math.random()); n.stop(t + 0.05); }
  setTimeout(() => quit(L), 400);
}
