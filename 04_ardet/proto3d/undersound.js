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
  const nodes = [];
  const hum = kind === 'u7' ? [[50, 0.045], [100, 0.03], [150.6, 0.008]] : kind === 'u2' ? [[33, 0.05], [33.4, 0.04], [66.2, 0.008]] : [[41, 0.05], [41.7, 0.04], [82.5, 0.012]];   // катакомбы — ниже и глуше
  for (const [f, lv] of hum) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = lv; o.connect(og); og.connect(g); o.start(); nodes.push(o); }
  const n = noise(), bp = filt('bandpass', 320, 0.8), ng = ctx.createGain(); ng.gain.value = 0.045;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(ng.gain);
  n.connect(bp); bp.connect(ng); ng.connect(g); n.start(); lfo.start(); nodes.push(n, lfo);
  room = { g, nodes };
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
export function knock() {
  if (!ensure()) return;
  tone(160, 70, 0.14, 0.32); burst('bandpass', 1800, 1.5, [[0.004, 0.22], [0.05, 0]]);
  [[0.13, 0.11], [0.31, 0.07], [0.55, 0.045], [0.86, 0.025]].forEach(([at, lv]) => { tone(150, 70, 0.14, lv, at); burst('bandpass', 1500, 1.5, [[0.004, lv * 0.5], [0.05, 0]], at); });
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
