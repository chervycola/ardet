// ═══════════════════════════════════════
// ЗВУК ИЗНАНКИ В ОБЪЁМЕ — без музыки (канон: в изнанке эфир новых треков не начинает, «под землёй эфира нет»).
// Гул и сквозняк, капель; шорох ленты на входе; выдох и долгий вдох из глубины на пороге; стук и его эхо, иногда —
// ответный стук из темноты; поезд за спиной. Всё процедурно (Web Audio), громкость — «атмосфера» в описи эфира
// (ardet_vol_amb), как у звука мира прежней игры. Контекст встаёт по первому делу странника (жест уже был — вход).
// ═══════════════════════════════════════
let ctx = null, out = null, room = null, noiseBuf = null, train = null;
const AMB_KEY = 'ardet_vol_amb';
let vol = 1;
try { const v = parseFloat(localStorage.getItem(AMB_KEY)); if (isFinite(v)) vol = Math.max(0, Math.min(1.5, v)); } catch (e) { /* без хранилища — как задумано */ }
// ползунок «атмосфера» в описи эфира зовёт window.ArdetAmb: в прежней игре его ставит audio.js, в объёме — этот модуль
if (typeof window !== 'undefined' && !window.ArdetAmb) {
  window.ArdetAmb = {
    get: () => vol,
    set: v => { vol = Math.max(0, Math.min(1.5, +v || 0)); try { localStorage.setItem(AMB_KEY, String(vol)); } catch (e) { /* не помнится */ } if (out) out.gain.value = 0.5 * vol; },
  };
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return false;
  try { ctx = new AC(); } catch (e) { return false; }
  out = ctx.createGain(); out.gain.value = 0.5 * vol; out.connect(ctx.destination);
  const len = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
const noise = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; };
const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
// огибающая: точки [секунды от t0, громкость]
function env(g, t0, pts) { g.gain.setValueAtTime(0, t0); for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t0 + dt); }
// короткий звук из шума: фильтр, огибающая, отпустить по окончании
function burst(type, f, q, pts, at = 0, dest = out) {
  const t0 = ctx.currentTime + at, n = noise(), b = filt(type, f, q), g = ctx.createGain();
  env(g, t0, pts); n.connect(b); b.connect(g); g.connect(dest);
  const end = pts[pts.length - 1][0];
  n.start(t0); n.stop(t0 + end + 0.05);
  return { n, b, g, t0 };
}
function tone(f0, f1, len, lv, at = 0, type = 'sine') {
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + len);
  env(g, t0, [[0.005, lv], [len, 0]]); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + len + 0.05);
}

// гул и сквозняк — пока странник внизу; в холодной жиле (u7) — гул кабельного коллектора: трансформатор, 50 и 100 герц
export function roomOn(on, kind = 'u5') {
  if (!on) {
    if (!room || !ctx) return;
    const r = room; room = null; const t = ctx.currentTime;
    r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value, t); r.g.gain.linearRampToValueAtTime(0, t + 1.5);
    setTimeout(() => { r.nodes.forEach(n => { try { n.stop(); } catch (e) { /* уже стоит */ } }); try { r.g.disconnect(); } catch (e) { /* уже снят */ } }, 1700);
    return;
  }
  if (room || !ensure()) return;
  const t = ctx.currentTime, g = ctx.createGain(); env(g, t, [[2.5, 0.5]]); g.connect(out);
  if (kind === 'u6') { room = { g, nodes: [] }; return; }                              // ход мха: ни гула, ни сквозняка — сердце и рост (канон)
  const nodes = [];
  const hum = kind === 'line' ? [[38, 0.035], [57.4, 0.018], [76.3, 0.008]] : kind === 'u1' ? [[36.7, 0.035], [37.1, 0.03], [73.6, 0.006]] : kind === 'u7' ? [[50, 0.045], [100, 0.03], [150.6, 0.008]] : kind === 'u2' ? [[33, 0.05], [33.4, 0.04], [66.2, 0.008]] : kind === 'u4' ? [[46, 0.04], [92, 0.022], [46.6, 0.03]] : [[41, 0.05], [41.7, 0.04], [82.5, 0.012]];   // катакомбы — ниже и глуше; убежище — сухой бетон; труба вагонетки (line) — железо обделки гудит пустым
  for (const [f, lv] of hum) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = lv; o.connect(og); og.connect(g); o.start(); nodes.push(o); }
  const n = noise(), bp = filt('bandpass', 320, 0.8), ng = ctx.createGain(); ng.gain.value = 0.045;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(ng.gain);
  n.connect(bp); bp.connect(ng); ng.connect(g); n.start(); lfo.start(); nodes.push(n, lfo);
  room = { g, nodes, ng, lg };
}
// ход мха: стук сердца — глухое «тук-тук», раз в секунду (канон audio.js playHeart)
export function heart() {
  if (!ensure()) return;
  const t0 = ctx.currentTime;
  for (const [dt, f, v] of [[0, 64, 0.05], [0.16, 54, 0.032]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f, t0 + dt); o.frequency.exponentialRampToValueAtTime(f * 0.62, t0 + dt + 0.13);
    g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(v, t0 + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.17);
    o.connect(g); g.connect(out); o.start(t0 + dt); o.stop(t0 + dt + 0.2);
  }
}
// ход мха: мох растёт — будто очень медленно рвут очень мягкую бумагу: волокна лопаются по одному (канон audio.js playMossGrow)
export function mossGrow() {
  if (!ensure()) return;
  const n = Math.floor(ctx.sampleRate * 0.5), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) { const e = Math.sin(Math.PI * i / n); if (Math.random() < 0.0016 * e) v = Math.random() * 2 - 1; v *= 0.93; d[i] = v * e; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1400; f.Q.value = 0.8; g.gain.value = 0.06;
  s.connect(f); f.connect(g); g.connect(out); s.start();
}
// капля где-то в темноте
export function drip() { if (!ensure()) return; const f = 700 + Math.random() * 500; tone(f, f * 0.6, 0.16, 0.05); tone(f * 0.7, f * 0.45, 0.22, 0.02, 0.35 + Math.random() * 0.3); }
// под ленту: шорох старой бумаги
export function tape() { if (!ensure()) return; burst('highpass', 2400, 0.7, [[0.04, 0.12], [0.25, 0.05], [0.6, 0]]); burst('bandpass', 1300, 2, [[0.3, 0], [0.34, 0.06], [0.7, 0]]); }
// подул на уголёк: короткий мягкий выдох
export function exhale() { if (!ensure()) return; burst('bandpass', 900, 0.6, [[0.06, 0.16], [0.45, 0.05], [0.7, 0]]); }
// из глубины — долгий втягивающий вдох (канон)
export function inhale() {
  if (!ensure()) return;
  const b = burst('bandpass', 260, 1.2, [[1.4, 0.18], [2.2, 0.12], [2.8, 0]]);
  b.b.frequency.setValueAtTime(220, b.t0); b.b.frequency.linearRampToValueAtTime(700, b.t0 + 2.6);
}
// стук по стене: удар и эхо (дальняя стена отвечает позже ближней)
export function knock(tail = 1) {
  if (!ensure()) return;
  tone(160, 70, 0.14, 0.32); burst('bandpass', 1800, 1.5, [[0.004, 0.22], [0.05, 0]]);
  const taps = [[0.13, 0.11], [0.31, 0.07], [0.55, 0.045], [0.86, 0.025]];
  for (let k = 1; tail > 1.5 && k <= Math.round(tail * 2); k++) taps.push([0.86 + k * 0.34, 0.025 * Math.pow(0.82, k)]);   // ствол — отвечает долго
  const g = Math.min(1, tail) ** 2;                                                                                  // сухой бетон почти не отвечает (канон: эхо убежища — четверть)
  taps.forEach(([at, lv]) => { const a = at * Math.min(1, tail) ** 0.3; tone(150, 70, 0.14, lv * g, a); burst('bandpass', 1500, 1.5, [[0.004, lv * 0.5 * g], [0.05, 0]], a); });
}
// иногда из темноты стучат в ответ: два глухих удара издалека
export function answer() { if (!ensure()) return; for (const at of [0, 0.32]) { tone(120, 55, 0.2, 0.08, at); burst('lowpass', 500, 0.7, [[0.006, 0.05], [0.12, 0]], at); } }
// поезд за спиной: гул из тоннеля растёт, стыки рельсов, проходит сзади (слева направо) и стихает; take — забирает: гул не уходит
export function trainCome(take = false, len = 4) {
  if (!ensure()) return;
  trainStop(0.05);
  const t0 = ctx.currentTime, g = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  env(g, t0, take ? [[1.5, 0.3], [len, 0.55], [len + 2.5, 0.6]] : [[1.4, 0.32], [len * 0.55, 0.6], [len, 0.08], [len + 1, 0]]);
  if (pan) { pan.pan.setValueAtTime(-0.8, t0); pan.pan.linearRampToValueAtTime(0.8, t0 + len); g.connect(pan); pan.connect(out); } else g.connect(out);
  const n = noise(), lp = filt('lowpass', 150, 0.8); n.connect(lp); lp.connect(g); n.start(t0);
  const clacks = [];
  for (let s = 1.0; s < (take ? len + 2.4 : len - 0.6); s += 0.21) clacks.push(burst('bandpass', 950, 3, [[0.005, 0.07], [0.06, 0]], s, g));
  train = { n, g, end: t0 + len + (take ? 3 : 1.2) };
  n.stop(train.end + 0.1);
}
// шевельнулся — поезда не было: гул обрывается тишиной
export function trainStop(sec = 0.6) {
  if (!train || !ctx) return;
  const T = train; train = null; const t = ctx.currentTime;
  T.g.gain.cancelScheduledValues(t); T.g.gain.setValueAtTime(T.g.gain.value, t); T.g.gain.linearRampToValueAtTime(0, t + sec);
  try { T.n.stop(t + sec + 0.05); } catch (e) { /* уже стоит */ }
}

// ── холод (U7) ──
// выдох на морозе: короткий мягкий шум, громче к холоду
export function breathOut(cold = 0.5) { if (!ensure()) return; burst('bandpass', 700, 0.5, [[0.08, 0.05 + 0.05 * cold], [0.5, 0.02], [0.75, 0]]); }
// иней пишет строку: тонкий сухой шорох, как ногтём по стеклу
export function frostPen() { if (!ensure()) return; burst('highpass', 5200, 1.2, [[0.3, 0.03], [1.6, 0.02], [2.4, 0]]); }
// кипяток в гранёный стакан: журчание
export function pour() { if (!ensure()) return; const b = burst('bandpass', 1100, 4, [[0.1, 0.06], [1.1, 0.05], [1.4, 0]]); b.b.frequency.linearRampToValueAtTime(1700, b.t0 + 1.3); }
// печка трещит — слышно рядом (level 0…1 — ближе громче)
export function crackle(level = 1) { if (!ensure()) return; burst('bandpass', 1600 + Math.random() * 1600, 2, [[0.004, 0.08 * level], [0.04, 0]]); if (Math.random() < 0.4) burst('bandpass', 900, 1.5, [[0.006, 0.05 * level], [0.07, 0]], 0.05 + Math.random() * 0.1); }
// в криосклепе слышно уголёк: тикает дважды в секунду, тише вместе с ним (канон)
export function tick(level = 1) { if (!ensure()) return; tone(2400, 2000, 0.03, 0.035 * Math.max(0.2, level)); }

// ── катакомбы и подполье (U2) ──
// тень пиона раскрылась: мягкий вдох извёстки, будто лист разворачивается
export function bloom() { if (!ensure()) return; const b = burst('bandpass', 420, 1.4, [[0.9, 0.07], [1.8, 0.04], [2.6, 0]]); b.b.frequency.linearRampToValueAtTime(820, b.t0 + 2.4); }
// снял тень со стены: сухой шорох, как сорванный лист
export function pick() { if (!ensure()) return; burst('highpass', 3200, 0.8, [[0.02, 0.09], [0.18, 0.03], [0.4, 0]]); }
// положил тень на вещь: тихий тёплый звон
export function lay() { if (!ensure()) return; tone(660, 640, 1.6, 0.05); tone(990, 960, 1.2, 0.025, 0.05); }
// шов тайника: кирпич выходит из кладки — каменный скрежет
export function brick() { if (!ensure()) return; const b = burst('lowpass', 500, 2, [[0.05, 0.14], [0.6, 0.1], [0.9, 0]]); b.b.frequency.linearRampToValueAtTime(260, b.t0 + 0.8); }
// полка отходит дверью: скрип дерева и шорох по полу
export function shelf() { if (!ensure()) return; tone(180, 230, 1.1, 0.05, 0, 'sawtooth'); burst('lowpass', 700, 1, [[0.1, 0.08], [1.2, 0.06], [1.6, 0]]); }
// копия легла на край стола: бумага
export function paper() { if (!ensure()) return; burst('highpass', 2600, 0.7, [[0.03, 0.07], [0.2, 0.02], [0.35, 0]]); }
// машинка: удар литеры (level — ближе громче; за закрытой полкой — глухо)
export function typeKey(level = 1) { if (!ensure()) return; burst('bandpass', 2200 + Math.random() * 900, 3, [[0.002, 0.16 * level], [0.03, 0]]); burst('lowpass', 260, 1, [[0.003, 0.08 * level], [0.05, 0]], 0.004); }
// конец строки: звонок и возврат каретки
export function typeDing(level = 1) { if (!ensure()) return; tone(2140, 2120, 0.9, 0.05 * level); const b = burst('bandpass', 900, 2, [[0.15, 0], [0.2, 0.08 * level], [0.55, 0]]); b.b.frequency.linearRampToValueAtTime(500, b.t0 + 0.5); }
// далёкое пение из глубины: несколько голосов на гласной, медленно, тихо
export function choir(level = 0.5) {
  if (!ensure()) return;
  const t0 = ctx.currentTime, len = 7 + Math.random() * 4, g = ctx.createGain(), lp = filt('lowpass', 900, 0.5);
  env(g, t0, [[2.5, 0.05 * level], [len - 2, 0.04 * level], [len, 0]]); lp.connect(g); g.connect(out);
  for (const f of [146.8, 220, 293.7, 349.2]) {
    const o = ctx.createOscillator(), og = ctx.createGain(), bp = filt('bandpass', 700, 3), vib = ctx.createOscillator(), vg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.006); og.gain.value = 0.25;
    vib.frequency.value = 4.6 + Math.random(); vg.gain.value = f * 0.004; vib.connect(vg); vg.connect(o.frequency);
    o.connect(bp); bp.connect(og); og.connect(lp); o.start(t0); vib.start(t0); o.stop(t0 + len + 0.1); vib.stop(t0 + len + 0.1);
  }
}
// за завалом смеются диггеры: короткие выдохи-слоги вдалеке
export function laugh(level = 0.4) { if (!ensure()) return; const n = 3 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) burst('bandpass', 600 + Math.random() * 300, 4, [[0.02, 0.05 * level], [0.12, 0]], k * (0.16 + Math.random() * 0.05)); }

// ── убежище и дно (U4) ──
// репродуктор прочищает горло: шипение тарелки (sec — сколько), с треском
export function speakerHiss(sec = 2.5) { if (!ensure()) return; burst('bandpass', 3200, 0.6, [[0.1, 0.05], [sec - 0.2, 0.04], [sec, 0]]); for (let k = 0; k < 6; k++) burst('highpass', 4000, 1, [[0.003, 0.05], [0.02, 0]], Math.random() * sec); }
// голос тарелки — с расстановкой, без слов (слова — на бумажке): девять слогов в узкой полосе, как из старого громкоговорителя
export function speakerVoice() {
  if (!ensure()) return;
  const syl = [0, 0.32, 1.1, 1.36, 1.6, 1.84, 2.6, 2.86, 3.1];
  syl.forEach((at, k) => {
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), b1 = filt('bandpass', 700 + (k % 3) * 220, 6), b2 = filt('bandpass', 1500, 4);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(128 - k * 1.5, t0); env(g, t0, [[0.03, 0.05], [0.18, 0.035], [0.24, 0]]);
    o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.3);
  });
}
// расписался: перо по бумаге
export function sign() { if (!ensure()) return; for (let k = 0; k < 5; k++) burst('highpass', 3600, 1.4, [[0.02, 0.04], [0.09, 0]], k * 0.11); }
// гермодверь открывается без скрипа: только тяжёлый мягкий ход полотна
export function hermo() { if (!ensure()) return; const b = burst('lowpass', 220, 0.8, [[0.4, 0.08], [1.4, 0.05], [1.8, 0]], 0.6); b.b.frequency.linearRampToValueAtTime(140, b.t0 + 1.6); }
// второе дно: снизу, из ствола, — гул и что-то похожее на голоса, далеко (канон байки «звуки»: её никто не подтвердил)
export function deep() {
  if (!ensure()) return;
  tone(38, 32, 6, 0.06); tone(57, 49, 5, 0.025, 0.6);
  for (let k = 0; k < 5; k++) { const b = burst('bandpass', 380 + Math.random() * 260, 7, [[0.5, 0.025], [1.2, 0.018], [1.8, 0]], 1 + k * 0.9 + Math.random() * 0.5); b.b.frequency.linearRampToValueAtTime(260 + Math.random() * 200, b.t0 + 1.6); }
}
// канарейка: короткая трель (level — ближе громче)
export function canary(level = 1) { if (!ensure()) return; const n = 3 + Math.floor(Math.random() * 4), f = 3200 + Math.random() * 900; for (let k = 0; k < n; k++) tone(f + (k % 2) * 600, f * 1.08, 0.06, 0.03 * level, k * 0.075); }
// кайло по углю
export function pickaxe(level = 1) { if (!ensure()) return; tone(210, 90, 0.08, 0.12 * level); burst('bandpass', 1300, 1.2, [[0.003, 0.09 * level], [0.09, 0]]); }
// шахтёр говорит с забоем — неразборчиво, низко
export function murmur(level = 1) { if (!ensure()) return; for (let k = 0; k < 4; k++) { const b = burst('bandpass', 260 + Math.random() * 160, 5, [[0.05, 0.05 * level], [0.22, 0]], k * (0.24 + Math.random() * 0.1)); } }
// крепь скрипит
export function creak() { if (!ensure()) return; const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), b = filt('bandpass', 420, 8); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.linearRampToValueAtTime(95, t0 + 0.9); env(g, t0, [[0.2, 0.03], [0.8, 0.02], [1, 0]]); o.connect(b); b.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 1.05); }
// перо Писца-автомата: сухой штрих
export function pen(level = 1) { if (!ensure()) return; burst('highpass', 5200, 1.6, [[0.01, 0.03 * level], [0.07, 0]]); }
// Онкало: ладонь по выбитой плите — шорох камня, долгий и мягкий
export function rub() { if (!ensure()) return; const b = burst('bandpass', 640, 1.1, [[0.18, 0.05], [0.9, 0.04], [1.3, 0]]); b.b.frequency.linearRampToValueAtTime(420, b.t0 + 1.3); burst('highpass', 3000, 0.8, [[0.1, 0.012], [1.1, 0.008], [1.3, 0]]); }
// Онкало: кожух подняли — лёгкий скрежет; поставили рядом — глухой стук и звон тонкой жести
export function clank() { if (!ensure()) return; burst('bandpass', 2400, 3, [[0.03, 0.04], [0.25, 0.02], [0.35, 0]]);
  tone(523, 515, 0.9, 0.035, 0.55, 'triangle'); tone(1371, 1355, 0.6, 0.02, 0.55, 'triangle'); burst('lowpass', 260, 0.9, [[0.02, 0.09], [0.3, 0]], 0.55); }
// гул бездны: три частичных над 36,7 герца, свои на каждые сутки, медленно качаются — пока странник в местах бездны
// (зал Онкало, цистерна, подлинник пещеры); в ходе мха — нет (мох ест звук)
let humL = null;
export function hum(on, seed = 0) {
  if (!on) { if (!humL || !ctx) return; const h = humL; humL = null; const t = ctx.currentTime; h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0, t + 3);
    setTimeout(() => { h.nodes.forEach(n => { try { n.stop(); } catch (e) { /* уже стоит */ } }); try { h.g.disconnect(); } catch (e) { /* уже снят */ } }, 3200); return; }
  if (humL || !ensure()) return;
  const t = ctx.currentTime, g = ctx.createGain(); env(g, t, [[4, 1]]); g.connect(out);
  const r = k => { const s = Math.sin((seed + 1) * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.011; lg.gain.value = 0.006;
  const nodes = [lfo];
  for (let k = 0; k < 3; k++) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 36.7 * (1 + k + 0.06 * (r(k) - 0.5)); og.gain.value = 0.02 / (1 + k); lfo.connect(lg); lg.connect(og.gain); o.connect(og); og.connect(g); o.start(); nodes.push(o); }
  lfo.start(); humL = { g, nodes };
}
// полог: тяжёлая ткань — долгий шорох, внизу глухо
export function cloth() { if (!ensure()) return; const b = burst('bandpass', 380, 0.9, [[0.3, 0.06], [1.8, 0.05], [2.3, 0]]); b.b.frequency.linearRampToValueAtTime(520, b.t0 + 2.2); burst('lowpass', 180, 0.7, [[0.2, 0.05], [2.0, 0.03], [2.3, 0]]); }
// экскурсия в копии: голос за стеной — слоги без слов, мягче репродуктора, с шипением плёнки
export function guide() { if (!ensure()) return; burst('bandpass', 3000, 0.6, [[0.2, 0.012], [3.6, 0.01], [3.9, 0]]);
  const n = 7 + Math.floor(Math.random() * 5); let at = 0.3;
  for (let k = 0; k < n; k++) { const f = 170 + Math.random() * 60, len = 0.12 + Math.random() * 0.16; tone(f, f * (0.9 + Math.random() * 0.2), len, 0.018, at, 'triangle'); burst('bandpass', 900 + Math.random() * 700, 3, [[0.03, 0.012], [len, 0]], at); at += len + 0.05 + (Math.random() < 0.25 ? 0.3 : 0); } }
// река под дном цистерны: низкий шум (до 260 герц), медленно качается; только в цистерне
let riverL = null;
export function river(on) {
  if (!on) { if (!riverL || !ctx) return; const r = riverL; riverL = null; const t = ctx.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value, t); r.g.gain.linearRampToValueAtTime(0, t + 2);
    setTimeout(() => { r.nodes.forEach(n => { try { n.stop(); } catch (e) { /* уже стоит */ } }); try { r.g.disconnect(); } catch (e) { /* уже снят */ } }, 2200); return; }
  if (riverL || !ensure()) return;
  const t = ctx.currentTime, g = ctx.createGain(); env(g, t, [[3, 1]]); g.connect(out);
  const n = noise(), lp = filt('lowpass', 260, 0.6), ng = ctx.createGain(); ng.gain.value = 0.025;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 0.01; lfo.connect(lg); lg.connect(ng.gain);
  n.connect(lp); lp.connect(ng); ng.connect(g); n.start(); lfo.start(); riverL = { g, nodes: [n, lfo] };
}
// сквозняк в гуле места: в бездне его нет (зал Онкало, песчаник хода крипты, цистерна, подлинник) — гасится и возвращается
export function roomDraft(on) {
  if (!room || !room.ng || !ctx) return;
  const t = ctx.currentTime, v = on ? 0.045 : 0, lv = on ? 0.03 : 0;
  room.ng.gain.cancelScheduledValues(t); room.ng.gain.setValueAtTime(room.ng.gain.value, t); room.ng.gain.linearRampToValueAtTime(v, t + 1.5);
  room.lg.gain.cancelScheduledValues(t); room.lg.gain.setValueAtTime(room.lg.gain.value, t); room.lg.gain.linearRampToValueAtTime(lv, t + 1.5);
}
// театральный звонок из-за угла — у афишной тумбы на шве к веку катастроф (ringthings.js liveTumba): наверху,
// но тем же синтезом и той же «атмосферой». Электрический, дребезжит; n звонков подряд (первый, второй, третий),
// далёкий: глухо и тихо. Тон — не свеча, не песня: металл и пружина
export function bell(n = 1) {
  if (!ensure()) return;
  for (let k = 0; k < n; k++) {
    const t0 = ctx.currentTime + 0.4 + k * 1.9, len = 1.15;
    const g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), b = filt('bandpass', 1800, 1.4), lp = filt('lowpass', 2400);
    env(g, t0, [[0.03, 0.055], [len - 0.2, 0.05], [len, 0]]);
    am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 23; depth.gain.value = 0.5; lfo.connect(depth); depth.connect(am.gain);   // молоточек: 23 удара в секунду
    for (const [f, lv] of [[1480, 1], [2215, 0.5], [3320, 0.22]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004); og.gain.value = lv; o.connect(og); og.connect(am); o.start(t0); o.stop(t0 + len + 0.05); }
    am.connect(b); b.connect(lp); lp.connect(g); g.connect(out);
    lfo.start(t0); lfo.stop(t0 + len + 0.05);
  }
}
// бирка становища стукнулась о столб: дерево о дерево, коротко и сухо (ringthings.js liveStanovishche)
export function tock(level = 1) { if (!ensure()) return; burst('bandpass', 1150, 3, [[0.002, 0.11 * level], [0.05, 0]]); tone(430, 310, 0.05, 0.035 * level); }

// ── дела у мест наверху (deeds.js): вещь отвечает звуком, слов не прибавляя ──
// ровный писк — сигнал, а не удар: огибающая с полкой
function beep(f, len, lv, at = 0, type = 'sine') {
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; env(g, t0, [[0.004, lv], [len - 0.006, lv], [len, 0]]); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + len + 0.03);
}
// камень в озеро: короткий плеск, вода сходится над ним
export function plop(level = 1) { if (!ensure()) return; tone(520, 140, 0.12, 0.09 * level, 0.42); burst('lowpass', 900, 1, [[0.005, 0.12 * level], [0.18, 0.03], [0.4, 0]], 0.42); tone(900, 300, 0.08, 0.03 * level, 0.47); }
// монета о сухое дно: звякнула, крутится на ребре всё чаще и тише, легла (deeds.js COIN: падает 0,45 с, крутится 1,5 с)
export function coin(level = 1) {
  if (!ensure()) return;
  const ping = (at, lv) => { tone(3150, 3050, 0.22, 0.05 * lv * level, at); tone(4720, 4650, 0.14, 0.025 * lv * level, at); burst('highpass', 5200, 1.2, [[0.002, 0.03 * lv * level], [0.03, 0]], at); };
  ping(0.45, 1);
  for (let at = 0.62, gap = 0.13; at < 1.92; at += gap, gap = Math.max(0.018, gap * 0.86)) ping(at, 0.32 * (1 - (at - 0.62) / 1.5));
  burst('bandpass', 2600, 2, [[0.004, 0.02 * level], [0.06, 0]], 1.96);
}
// провод: шесть коротких сигналов точного времени, потом телеграммы — морзянкой, издалека, и обрываются
export function pips(level = 1) {
  if (!ensure()) return;
  for (let k = 0; k < 6; k++) beep(1000, 0.1, 0.045 * level, 0.5 + k);
  const M = '...- .. .--  --.. -.. --- .-. --- .--  .--. --- -.. .-. --- -... -. --- ... - .. -..-  .--. .. ... -..- -- --- --';   // «ЖИВ ЗДОРОВ ПОДРОБНОСТИ ПИСЬМОМ» — канон целиком; письма так и не было
  let at = 6.9;
  for (const ch of M) { if (ch === ' ') { at += 0.2; continue; } const len = ch === '.' ? 0.06 : 0.17; beep(760, len, 0.014 * level, at, 'square'); at += len + 0.06; }
}
// ворон: «Потом говорит» — хриплое карканье, раз
export function croak(level = 1, at = 0) {
  if (!ensure()) return;
  // хрип — отдельной ступенью (1 ± 0,5), громкость — огибающей после неё: хрип не перекрывает огибающую и не щёлкает в конце
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), am = ctx.createOscillator(), amg = ctx.createGain(), rasp = ctx.createGain(), g = ctx.createGain(), b = filt('bandpass', 640, 1.8);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(270, t0); o.frequency.linearRampToValueAtTime(205, t0 + 0.42);
  rasp.gain.value = 1; am.frequency.value = 38; amg.gain.value = 0.5; am.connect(amg); amg.connect(rasp.gain);
  env(g, t0, [[0.03, 0.08 * level], [0.3, 0.06 * level], [0.42, 0]]); o.connect(b); b.connect(rasp); rasp.connect(g); g.connect(out);
  o.start(t0); am.start(t0); o.stop(t0 + 0.47); am.stop(t0 + 0.47);
  burst('bandpass', 1100, 1.4, [[0.03, 0.04 * level], [0.36, 0]], at);
}
// плечом в крест: глухо — не шатается
export function thud(level = 1) { if (!ensure()) return; tone(95, 55, 0.22, 0.16 * level); burst('lowpass', 380, 1, [[0.006, 0.1 * level], [0.16, 0]]); }
// вентиль прикипел: железо тянет и не идёт, в конце — сухой щелчок
export function strain(level = 1) {
  if (!ensure()) return;
  const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), b = filt('bandpass', 300, 6);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(58, t0); o.frequency.linearRampToValueAtTime(64, t0 + 0.9);
  env(g, t0, [[0.15, 0.05 * level], [0.8, 0.06 * level], [0.95, 0]]); o.connect(b); b.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 1);
  burst('bandpass', 2400, 3, [[0.003, 0.05 * level], [0.08, 0]], 0.95);
}
// стоп-кран: «Под полом тихо щёлкает: стрелка в чугуне переходит в другое положение»
export function switchClick(level = 1, at = 0.9) { if (!ensure()) return; tone(210, 120, 0.06, 0.09 * level, at); burst('bandpass', 1400, 2.5, [[0.003, 0.07 * level], [0.04, 0]], at); burst('lowpass', 300, 1, [[0.01, 0.06 * level], [0.25, 0]], at + 0.02); }
// кубик в ящике военной игры: стукнул, покатился, встал
export function dice(level = 1) { if (!ensure()) return; for (const [at, lv] of [[0.05, 1], [0.21, 0.7], [0.33, 0.5], [0.41, 0.35], [0.47, 0.2]]) { tone(1900, 1500, 0.03, 0.04 * lv * level, at); burst('bandpass', 2300, 3, [[0.002, 0.07 * lv * level], [0.03, 0]], at); } }
// дверь: раз — и потом два (подвал: «Ты стучишь один раз. Потом два»)
export function knocks(n = 1, at = 0, level = 1) { if (!ensure()) return; for (let k = 0; k < n; k++) { const a = at + k * 0.34; tone(160, 70, 0.14, 0.3 * level, a); burst('bandpass', 1800, 1.5, [[0.004, 0.2 * level], [0.05, 0]], a); } }
// тяжёлый винтовой самолёт низко над домом (тюльпан на кухне, tulip.js): четыре мотора — гул с биением винтов; пока
// летит к тебе — чуть выше, улетает — ниже; в самый близкий миг стёкла кухни дребезжат. len секунд, ближе всего — на peak-й
export function planeOver(level = 1, len = 14, peak = 6.5) {
  if (!ensure()) return;
  const t0 = ctx.currentTime, g = ctx.createGain(), beat = ctx.createGain(), lp = filt('lowpass', 420, 0.8);
  env(g, t0, [[1.5, 0.02 * level], [peak - 1.5, 0.1 * level], [peak, 0.15 * level], [peak + 2.5, 0.07 * level], [len, 0]]);
  beat.gain.value = 1; lp.connect(beat); beat.connect(g); g.connect(out);
  for (const [f, type, lv] of [[78, 'sawtooth', 1], [81.4, 'sawtooth', 0.8], [117, 'triangle', 0.35], [156, 'square', 0.18]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; og.gain.value = lv;
    o.frequency.setValueAtTime(f * 1.06, t0); o.frequency.linearRampToValueAtTime(f * 1.03, t0 + peak - 1); o.frequency.linearRampToValueAtTime(f * 0.95, t0 + peak + 1.5); o.frequency.linearRampToValueAtTime(f * 0.93, t0 + len);
    o.connect(og); og.connect(lp); o.start(t0); o.stop(t0 + len + 0.1);
  }
  const am = ctx.createOscillator(), amg = ctx.createGain(); am.frequency.value = 21; amg.gain.value = 0.3; am.connect(amg); amg.connect(beat.gain); am.start(t0); am.stop(t0 + len + 0.1);   // биение винтов
  burst('lowpass', 150, 0.7, [[2, 0.04 * level], [peak, 0.1 * level], [len, 0]]);                                       // гул в земле
  const rat = ctx.createGain(), ram = ctx.createOscillator(), ramg = ctx.createGain(); rat.gain.value = 1; rat.connect(out);
  ram.frequency.value = 31; ramg.gain.value = 0.8; ram.connect(ramg); ramg.connect(rat.gain); ram.start(t0); ram.stop(t0 + len + 0.1);
  burst('bandpass', 3600, 4, [[peak - 2.5, 0], [peak - 0.4, 0.018 * level], [peak + 1.6, 0.022 * level], [peak + 3.6, 0]], 0, rat);   // стёкла кухни
}

// ── вагонетка (план weave/UNDERGROUND_CART_2026-12-19.md §8; этап 0 — карта ?cart=1). Эфира и музыки на карте нет, как во всей
// изнанке. Колея — совет плана к вопросу 5: стыки стучат каждые 180 ед. ──
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
// качение: ровный шум 60–110 герц и полоса 300–600 герц; громкость и высота — от хода (v — доля предела рычага, 0…1). Стоит — молчит
let rollL = null;
export function roll(v) {
  const k = cl(+v || 0, 0, 1);
  if (!rollL && k <= 0) return;
  if (!ensure()) return;
  if (!rollL) {
    const g = ctx.createGain(); g.gain.value = 1; g.connect(out);
    const n = noise(), lo = filt('lowpass', 60, 0.7), g1 = ctx.createGain(), bp = filt('bandpass', 300, 1.4), g2 = ctx.createGain();
    g1.gain.value = 0; g2.gain.value = 0; n.connect(lo); lo.connect(g1); g1.connect(g); n.connect(bp); bp.connect(g2); g2.connect(g); n.start();
    rollL = { g, n, lo, bp, g1, g2 };
  }
  const t = ctx.currentTime;
  rollL.lo.frequency.setTargetAtTime(60 + 50 * k, t, 0.15); rollL.bp.frequency.setTargetAtTime(300 + 300 * k, t, 0.15);
  rollL.g1.gain.setTargetAtTime(0.09 * k, t, 0.12); rollL.g2.gain.setTargetAtTime(0.03 * k * k, t, 0.12);
}
// стык колеи: колесо перекатилось через шов рельса — «та-тан» (как стыки поезда метро, тише и суше); v — доля хода
export function clack(v = 1) {
  if (!ensure()) return;
  const lv = 0.02 + 0.06 * cl(v, 0, 1);
  burst('bandpass', 950, 3, [[0.005, lv], [0.06, 0]]); burst('bandpass', 880, 3, [[0.005, lv * 0.7], [0.05, 0]], 0.09);
  burst('lowpass', 240, 1, [[0.006, lv * 0.6], [0.08, 0]]);
}
// крестовина стрелки (вторая редакция, решение сборки §2.6): тот же стык, но громче, и второй удар ниже — колесо перекатилось через
// сердечник; v — доля хода
export function frog(v = 1) {
  if (!ensure()) return;
  const lv = 0.035 + 0.07 * cl(v, 0, 1);
  burst('bandpass', 950, 3, [[0.005, lv], [0.06, 0]]); burst('bandpass', 620, 3, [[0.005, lv * 0.9], [0.07, 0]], 0.11);
  burst('lowpass', 200, 1, [[0.006, lv * 0.7], [0.1, 0]], 0.11);
}
// рычаг: скрип на размахе (железо тянет), лязг на переломе (коромысло дошло и пошло назад)
export function leverCreak(level = 1) {
  if (!ensure()) return;
  const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), b = filt('bandpass', 380, 7);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(66, t0); o.frequency.linearRampToValueAtTime(74, t0 + 0.3);
  env(g, t0, [[0.06, 0.02 * level], [0.24, 0.016 * level], [0.32, 0]]); o.connect(b); b.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.36);
}
export function leverClank(level = 1) { if (!ensure()) return; burst('bandpass', 2400, 3, [[0.003, 0.035 * level], [0.09, 0]]); tone(780, 760, 0.18, 0.012 * level, 0, 'triangle'); burst('lowpass', 300, 1, [[0.006, 0.03 * level], [0.1, 0]]); }
// тормоз: визг колодки, растёт к концу (level — 0 нет, 1 — у самой остановки); держится, пока тормозят
let brakeL = null;
export function brake(level) {
  const k = cl(+level || 0, 0, 1);
  if (!brakeL && k <= 0) return;
  if (!ensure()) return;
  if (!brakeL) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(out);
    const o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), n = noise(), bp = filt('bandpass', 3200, 6), ng = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 2900; vib.frequency.value = 7; vg.gain.value = 40; vib.connect(vg); vg.connect(o.frequency);
    const og = ctx.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(g); ng.gain.value = 0.8; n.connect(bp); bp.connect(ng); ng.connect(g);
    o.start(); vib.start(); n.start(); brakeL = { g, o, nodes: [o, vib, n] };
  }
  const t = ctx.currentTime;
  brakeL.g.gain.setTargetAtTime(0.016 * k * k, t, k > 0 ? 0.05 : 0.08);
  brakeL.o.frequency.setTargetAtTime(2700 + 700 * k, t, 0.1);
}
// петля (пасхалка B): тихий визг колеса на кривой — синтез тормоза, ниже и тише; level — доля хода (0 — смолк, на выходе из петли)
let curveL = null;
export function curve(level) {
  const k = cl(+level || 0, 0, 1);
  if (!curveL && k <= 0) return;
  if (!ensure()) return;
  if (!curveL) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(out);
    const o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), n = noise(), bp = filt('bandpass', 2300, 7), ng = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 2100; vib.frequency.value = 5; vg.gain.value = 25; vib.connect(vg); vg.connect(o.frequency);
    const og = ctx.createGain(); og.gain.value = 0.4; o.connect(og); og.connect(g); ng.gain.value = 0.7; n.connect(bp); bp.connect(ng); ng.connect(g);
    o.start(); vib.start(); n.start(); curveL = { g, o };
  }
  const t = ctx.currentTime;
  curveL.g.gain.setTargetAtTime(0.006 * k, t, k > 0 ? 0.2 : 0.06);
  curveL.o.frequency.setTargetAtTime(1900 + 400 * k, t, 0.2);
}
// хвост трубы: стук отзывается обделкой — металл, ≈1,2 с (у среза — хвост материала старого хода: этап 1)
export function tubeTail(len = 1.2) {
  if (!ensure()) return;
  burst('bandpass', 1100, 9, [[0.02, 0.03], [len * 0.4, 0.012], [len, 0]], 0.04);
  for (const [f, lv] of [[523, 0.012], [1187, 0.007], [1931, 0.004]]) tone(f, f * 0.995, len, lv, 0.04, 'triangle');
}
// ── пасхалки вагонетки (proto3d/carteggs.js): звуки — по образцу соседних, новых слов нет ──
// звон по кольцу (K): стук отдаётся металлом обделки — хвост трубы, но уходит в сторону pan (+1 — вправо) и стихает; aged — тот же
// звон, обошедший кольцо: приходит с другой стороны и тянется к середине, тише, тоньше (верх срезан — постарел) и чуть ниже. Панорама —
// как у поезда (trainCome, StereoPanner)
export function ringPass(pan = 1, aged = false) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + 0.04, len = aged ? 1.6 : 1.9, lv = aged ? 0.42 : 1, f = aged ? 0.94 : 1;
  const g = ctx.createGain(), lp = filt('lowpass', aged ? 1250 : 5200, 0.7), sp = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  env(g, t0, aged ? [[0.4, lv], [len, 0]] : [[0.02, lv], [len * 0.45, lv * 0.4], [len, 0]]);
  lp.connect(g);
  if (sp) { sp.pan.setValueAtTime(aged ? pan : 0, t0); sp.pan.linearRampToValueAtTime(aged ? pan * 0.3 : pan, t0 + len); g.connect(sp); sp.connect(out); } else g.connect(out);
  for (const [fq, l] of [[523, 0.013], [1187, 0.008], [1931, 0.005], [2711, 0.003]]) {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(fq * f, t0); o.frequency.exponentialRampToValueAtTime(fq * f * 0.995, t0 + len); og.gain.value = l;
    o.connect(og); og.connect(lp); o.start(t0); o.stop(t0 + len + 0.05);
  }
  burst('bandpass', 1100 * f, 9, [[0.02, 0.028], [len * 0.4, 0.011], [len, 0]], 0.04, lp);
}
// из-за воды (C): тот же стук, что у двери подвала (knocks), но глухо — через низкий фильтр; gap — между ударами, с
export function knocksDull(n = 1, at = 0, level = 1, gap = 0.34) {
  if (!ensure()) return;
  const lp = filt('lowpass', 380, 0.8), g = ctx.createGain(); g.gain.value = level; lp.connect(g); g.connect(out);
  for (let k = 0; k < n; k++) {
    const a = at + k * gap, t0 = ctx.currentTime + a, o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(58, t0 + 0.2); env(og, t0, [[0.006, 0.34], [0.22, 0]]);
    o.connect(og); og.connect(lp); o.start(t0); o.stop(t0 + 0.27);
    burst('bandpass', 900, 1.2, [[0.004, 0.16], [0.07, 0]], a, lp);
  }
}
// мёртвый телефон в нише (H): электрический звонок, как bell(), но глухо, из трубы — через низкий фильтр; один звонок len с.
// phoneCut — обрыв на полузвонке (затормозил, встал)
let phoneL = null;
export function phone(len = 1, level = 1) {
  if (!ensure()) return;
  phoneCut(0.01);
  const t0 = ctx.currentTime + 0.02, g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), b = filt('bandpass', 1500, 1.2), lp = filt('lowpass', 640, 0.7);
  env(g, t0, [[0.03, 0.07 * level], [len - 0.1, 0.06 * level], [len, 0]]);
  am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 21; depth.gain.value = 0.5; lfo.connect(depth); depth.connect(am.gain);   // молоточек
  const nodes = [lfo];
  for (const [f, lv] of [[1240, 1], [1860, 0.5], [2790, 0.2]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004); og.gain.value = lv; o.connect(og); og.connect(am); o.start(t0); o.stop(t0 + len + 0.05); nodes.push(o); }
  am.connect(b); b.connect(lp); lp.connect(g); g.connect(out); lfo.start(t0); lfo.stop(t0 + len + 0.05);
  phoneL = { g, nodes, end: t0 + len };
}
export function phoneCut(sec = 0.03) {
  if (!phoneL || !ctx) return;
  const P = phoneL, t = ctx.currentTime; phoneL = null;
  if (t >= P.end) return;
  P.g.gain.cancelScheduledValues(t); P.g.gain.setValueAtTime(P.g.gain.value, t); P.g.gain.linearRampToValueAtTime(0, t + sec);
  P.nodes.forEach(n => { try { n.stop(t + sec + 0.02); } catch (e) { /* уже стоит */ } });
}
// эхо тупика: стук вернулся от торца — один тихий отзвук, суше и выше самого стука (отражение, не ответ); at — через столько с
export function knockEcho(level = 1, at = 0) { if (!ensure()) return; tone(175, 85, 0.1, 0.075 * level, at); burst('bandpass', 1900, 2, [[0.004, 0.05 * level], [0.04, 0]], at); }
// вагонетка стоит и звук ей не нужен (карта закрыта)
export function cartQuiet() { roll(0); brake(0); curve(0); phoneCut(); }
// ЗАГЛУШКА (часть Д собирается отдельно)
export function fireWall() {}
export function gateFall() {}
export function edgeCall() {}
export function fallHush() {}
export function sinkSand() {}
