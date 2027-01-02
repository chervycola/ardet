// ═══════════════════════════════════════
// ЗВУК ИЗНАНКИ В ОБЪЁМЕ — без музыки (канон: в изнанке эфир новых треков не начинает, «под землёй эфира нет»).
// Гул и сквозняк, капель; шорох ленты на входе; выдох и долгий вдох из глубины на пороге; стук и его эхо, иногда —
// ответный стук из темноты; поезд за спиной. Всё процедурно (Web Audio), громкость — «атмосфера» в описи эфира
// (ardet_vol_amb), как у звука мира прежней игры. Контекст один на весь мир: здесь он встаёт, просыпается и замолкает, отсюда же берут
// приёмы голоса верха (oversound.js) и дела (deedsound.js) — всё, что в конце строки export.
// ═══════════════════════════════════════
let ctx = null, out = null, room = null, noiseBuf = null, train = null;
export const lateOf = () => (ctx ? ctx.outputLatency || ctx.baseLatency || 0 : 0);      // на сколько секунд звук доходит до уха позже, чем его пустили: кто стучит в такт треку, пускает раньше (way3_vitus.js)
const AMB_KEY = 'ardet_vol_amb';
// общая громкость. На телефоне — на 3,5 дБ больше: его динамик не отдаёт низа, а на нём стоят и шаг, и колокол, и дальний поезд (в запас это уже проверено: столько же даёт ползунок на полутора)
const PHONE = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches ? 1.5 : 1;
let hushK = 0;                                            // красный полдень: мир без голоса (duck)
const full = () => 0.5 * vol * PHONE, loud = () => full() * (1 - 0.92 * hushK);
let vol = 1;
try { const v = parseFloat(localStorage.getItem(AMB_KEY)); if (isFinite(v)) vol = Math.max(0, Math.min(1.5, v)); } catch (e) { /* без хранилища — как задумано */ }
// ползунок «атмосфера» в описи эфира зовёт window.ArdetAmb: в прежней игре его ставит audio.js, в объёме — этот модуль. Лист объёма несёт и audio.js (с делами мест),
// и тот встаёт раньше: пока здесь было «ставлю, если ещё нет», ползунок двигал один прежний звук, а мир слышал его только после перезагрузки. Теперь — оба
let slider = null;
function ownSlider() {
  if (typeof window === 'undefined' || (slider && window.ArdetAmb === slider)) return;
  const old = window.ArdetAmb;
  window.ArdetAmb = slider = {
    get: () => vol,
    set: v => { if (old && old.set) old.set(v); vol = Math.max(0, Math.min(1.5, +v || 0)); try { localStorage.setItem(AMB_KEY, String(vol)); } catch (e) { /* не помнится */ } if (out) out.gain.value = loud(); if (bare) bare.gain.value = out.gain.value; if (aside) aside.gain.value = full(); },
  };
}
ownSlider();
// приглушить весь мир — ветер, шаги, огонь, — k: 0 — как есть, 1 — почти тишина. Музыки это не касается: она играет сама
export function duck(k) { k = Math.max(0, Math.min(1, +k || 0)); if (Math.abs(k - hushK) < 0.02 && k !== 0 && k !== 1 || k === hushK) return; hushK = k; if (ctx && out && !hidden()) for (const o of [out, bare]) if (o) o.gain.setTargetAtTime(loud(), ctx.currentTime, 0.2); }

// выход мимо этой тишины: сердце и голос красного полудня (noonsound.js) звучат, когда мир уже смолк. Встаёт, когда понадобился
let aside = null;
function apart() { if (!aside) { aside = ctx.createGain(); aside.gain.value = full(); aside.connect(ctx.destination); } return aside; }
const hidden = () => typeof document !== 'undefined' && !!document.hidden;
// Готов ли звук. Спит или прерван (звонок) — не ставится ни одного узла: иначе всё, что кадр назвал за минуту тишины, — треск кромки, сердце мха, капель — грянет
// разом, когда палец коснётся экрана. Исключение — миг сразу после нажатия (PRESS): контекст уже будят, и звук самого дела встанет вовремя
const PRESS = 1500; let pressed = -1e9, seenT = -1, seenAt = 0, nap = 0;
const awake = () => ctx.state === 'running' || Date.now() - pressed < PRESS;
function ensure() {
  if (ctx) { if (ctx.state !== 'running' && !hidden()) ctx.resume().catch(() => {}); return awake(); }   // не только 'suspended': после звонка айфон держит звук в 'interrupted'
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return false;
  try { setUp(new AC()); } catch (e) { return false; }
  return awake();
}
function setUp(c) {
  ownSlider(); ctx = c; seenT = -1; nap = 0; out = ctx.createGain(); out.gain.value = loud(); out.connect(ctx.destination);
  const len = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}
// жест: завести звук и разбудить. Айфон отдаёт его только в самом нажатии, а касание считает нажатием, когда палец отпущен, — поэтому слушаем
// и то и другое, и всё время: звук засыпает и потом (звонок, чужая музыка), а разбудить его с кадра нельзя. Вход зовёт сам (shell.js go)
export function unlock() {
  pressed = Date.now(); if (ctx && pressed < nap) return;                                             // усыпили нарочно: касание приходит тремя событиями подряд, и второе будило бы сразу
  if (!ctx || ctx.state !== 'running') { ensure(); return; }
  // айфон после звонка или блокировки бывает и «running», а часы звука стоят: два нажатия подряд застали тот же миг — усыпить и разбудить (так же — у музыки, ardet-tracks.js poke)
  const t = ctx.currentTime; if (t !== seenT) { seenT = t; seenAt = pressed; } else if (pressed - seenAt > 800) { seenAt = pressed; nap = pressed + 240; const c = ctx; c.suspend().then(() => setTimeout(() => { if (!hidden()) c.resume().catch(() => {}); }, 250), () => {}); }
}
if (typeof window !== 'undefined' && window.addEventListener) for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, true);
// лист спрятан — молчит и мир, на полуслове: контекст стоит, пока не вернёшься, и под землёй, и в вагонетке. Громкость сходит раньше — без щелчка
let hideT = 0;
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => {
  if (!ctx) return; clearTimeout(hideT); const t = ctx.currentTime, g = out.gain; g.cancelScheduledValues(t); if (aside) { aside.gain.cancelScheduledValues(t); aside.gain.setTargetAtTime(hidden() ? 0 : full(), t, hidden() ? 0.015 : 0.06); }
  if (hidden()) { g.setTargetAtTime(0, t, 0.015); hideT = setTimeout(() => { if (hidden()) ctx.suspend().catch(() => {}); }, 90); }
  else { ensure(); g.setTargetAtTime(loud(), t, 0.06); }
});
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
function tone(f0, f1, len, lv, at = 0, type = 'sine', dest = out) {
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + len);
  env(g, t0, [[0.005, lv], [len, 0]]); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + len + 0.05);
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
export function crackle(level = 1) { if (!ensure()) return; const to = lid ? past() : out; burst('bandpass', 1600 + Math.random() * 1600, 2, [[0.004, 0.08 * level], [0.04, 0]], 0, to); if (Math.random() < 0.4) burst('bandpass', 900, 1.5, [[0.006, 0.05 * level], [0.07, 0]], 0.05 + Math.random() * 0.1, to); }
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
export function speakerVoice(after = 0) {
  if (!ensure()) return;
  const syl = [0, 0.32, 1.1, 1.36, 1.6, 1.84, 2.6, 2.86, 3.1];
  syl.forEach((at, k) => {
    const t0 = ctx.currentTime + after + at, o = ctx.createOscillator(), g = ctx.createGain(), b1 = filt('bandpass', 700 + (k % 3) * 220, 6), b2 = filt('bandpass', 1500, 4);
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
export function thud(level = 1, at = 0) { if (!ensure()) return; tone(95, 55, 0.22, 0.16 * level, at); burst('lowpass', 380, 1, [[0.006, 0.1 * level], [0.16, 0]], at); }
// вентиль прикипел: железо тянет и не идёт, в конце — сухой щелчок
// спуск и подъём вагонетки (carttrip.js): по шагу на ступень. stairs — подошва по камню, rungs — ладонь и подошва по железу, hatch — как ступени, но дощатые и гулкие, lift — клеть идёт на канатах: гул лебёдки, скрип, удар
// посадки. Вниз каждый шаг глуше и ниже — наверх светлее; весь ряд ставится сразу, часами звука: пока собирается место, кадры стоят
export function climb(n, how = 'stairs', up = false, gap = 0.3) {
  if (!ensure()) return;
  if (how === 'lift') {
    const T = n * gap, b = burst('lowpass', up ? 110 : 150, 3, [[0.25, 0.1], [Math.max(0.4, T - 0.3), 0.09], [T, 0]]); b.b.frequency.linearRampToValueAtTime(up ? 160 : 90, b.t0 + T);
    tone(up ? 48 : 58, up ? 62 : 44, T, 0.05, 0.05, 'triangle'); for (let t = 0.35; t < T - 0.2; t += 0.62) burst('bandpass', 500 + Math.random() * 240, 9, [[0.05, 0.03], [0.22, 0]], t + Math.random() * 0.12);
    tone(95, 52, 0.26, 0.14, T); burst('lowpass', 420, 1, [[0.006, 0.09], [0.2, 0]], T); return;
  }
  for (let i = 0; i < n; i++) {
    const at = 0.06 + i * gap + (Math.random() - 0.5) * 0.04, k = up ? (i + 1) / n : 1 - i / n, lv = 0.4 + 0.6 * k, r = 0.92 + Math.random() * 0.16;
    if (how === 'rungs') { tone(620 * r * (0.8 + 0.2 * k), 560 * r, 0.22, 0.035 * lv, at, 'triangle'); burst('bandpass', (1500 + 700 * k) * r, 5, [[0.003, 0.05 * lv], [0.07, 0]], at); if (i % 2) burst('lowpass', 300, 1, [[0.01, 0.04 * lv], [0.09, 0]], at + 0.05); }
    else { const w = how === 'hatch' ? 0.8 : 1; tone(120 * r * w, 70 * w, 0.11, 0.085 * lv, at); burst('lowpass', (520 + 900 * k) * r * w, 0.9, [[0.005, 0.085 * lv], [0.1, 0]], at); burst('highpass', 2600, 0.7, [[0.03, 0.012 * lv], [0.1, 0]], at + 0.05); }
  }
}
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
// ── край (weave/EDGE_FALL_2026-12-23.md §5): стена огня, проход, зов, падение, песок ──
// Стену и зов main.js зовёт каждый кадр: узлы ставятся раз, дальше меняется только громкость и тон, разгоном. Позвали нулём или
// перестали звать (вкладка скрыта, вошёл в дом, спустился) — слой за секунду-две сходит сам и отдаёт узлы.
// Контекста нет, он спит или жеста ещё не было — молчат. Всё, кроме песка, идёт через один выход: падение обрывает его разом. Через него же — весь звук
// верха (oversound.js): и ветер, и шаги, и костёр кончаются в тот же миг.
let edgeB = null, edgeWoke = -1e9;
function edgeReady() {
  if (!ctx || ctx.state !== 'running') {
    const ua = typeof navigator !== 'undefined' && navigator.userActivation, n = Date.now();
    if ((ua && !ua.hasBeenActive) || n - edgeWoke < 1000) return false;      // до жеста звука не дают; спящий контекст будим раз в секунду
    edgeWoke = n; if (!ensure()) return false;
  }
  return ctx.state === 'running';
}
function edgeOut() { if (!edgeB) { edgeB = ctx.createGain(); edgeB.connect(out); } return edgeB; }
const amp = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };
const panner = v => { if (!ctx.createStereoPanner) return amp(1); const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
const bend = f => { const s = ctx.createWaveShaper(), c = new Float32Array(129); for (let i = 0; i < 129; i++) c[i] = f(i / 64 - 1); s.curve = c; return s; };
// случайная волна — дыхание огня, дрожь голоса, ветер: сто шестьдесят случайных точек по кругу, perSec точек в секунду. Буфер редкий,
// 8 кГц: считается мигом, и такую скорость понимает любой браузер (белый шум на стотысячных долях скорости — не любой)
let slowBuf = null;
function wave(perSec) {
  if (!slowBuf) {
    const v = Array.from({ length: 160 }, () => Math.random() * 2 - 1), d = (slowBuf = ctx.createBuffer(1, 64000, 8000)).getChannelData(0);
    for (let i = 0; i < 64000; i++) { const k = Math.floor(i / 400), a = v[k]; d[i] = a + (v[(k + 1) % 160] - a) * (i % 400) / 400; }
  }
  const s = ctx.createBufferSource(); s.buffer = slowBuf; s.loop = true; s.playbackRate.value = perSec / 20; return s;
}
// слой: g — его громкость, src — источники, drop — забыть его: снят. Автоматику ставим не чаще двенадцати раз в секунду
const layers = new Set();
function layer() { const g = amp(0), L = { g, src: [], at: -1, on: null, tm: 0, drop: null }; g.connect(edgeOut()); layers.add(L); return L; }
const run = (L, n, at) => { if (at === undefined) n.start(); else n.start(ctx.currentTime, at); L.src.push(n); return n; };
function ride(L, v, tau, drop) {
  const t = ctx.currentTime, on = v > 0; L.drop = drop;
  if (on === L.on && (!on || t - L.at < 0.08)) return false;                 // ноль зовут каждый кадр: срок снятия отсчитан с первого
  L.at = t; L.on = on;
  L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(v, t, tau);
  if (on) L.g.gain.setTargetAtTime(0, t + 1, 0.35);                       // кадры кончились — сойдёт сам
  clearTimeout(L.tm); L.tm = setTimeout(() => { quit(L); drop(); }, on ? 3200 : 2200);
  return on;
}
function quit(L) { layers.delete(L); clearTimeout(L.tm); for (const n of L.src) try { n.stop(); } catch (e) { /* уже стоит */ } try { L.g.disconnect(); } catch (e) { /* уже снят */ } }

// ── КРЫШКА ── мир глохнет, как под водой: так слышит тот, кто съел хлеб со спорыньёй (eatsound.js; замысел — weave/SPORYNYA_2026-12-31.md). Не съел — её нет: out идёт прямо в динамик, и звук прежний
// бит в бит. Этот прямой путь не рвём и под крышкой: рядом встаёт он же наизнанку (anti) и гасит его начисто, а вместо него — глухой: два среза подряд, у второго — горбик, как у залитого уха. Меняются
// они наплывом, поэтому щелчку взяться неоткуда; сняли крышку — осталось ровно то, что было. Под водой сторон нет: чем глуше, тем больше оба уха слышат одно (one).
// Мимо крышки — выход past: туда переходит открытый огонь, там поют нити, щёлкает шаг и кричит петух. Громкость у него общая с out: ползунок, полдень, спрятанная вкладка и падение ему закон.
// Огонь узнаём по сухому входу для треска (dry): он есть у костра (oversound.js hearth) и у стены огня; у зова края dry тоже есть, но рядом с ним эхо (wet)
export const LID = { OPEN: 20000, SWAP: 0.03, Q: [-5.3, 3.4], LATE: 1.5 };                      // крышка раскрыта, Гц; наплыв, с; горб срезов, дБ; столько секунд не зовут — снимется сама
let lid = null, bare = null; const alike = loud;                                               // громкость мимо крышки — та же, что у общего выхода
function past() { if (!lid) return edgeOut(); if (!bare) { bare = ctx.createGain(); bare.gain.value = hidden() ? 0 : alike(); bare.connect(ctx.destination); } return bare; }      // крышки нет — он и есть общий
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (!ctx || !bare) return; const t = ctx.currentTime, g = bare.gain; g.cancelScheduledValues(t); g.setTargetAtTime(hidden() ? 0 : alike(), t, hidden() ? 0.015 : 0.06); });
// огонь — мимо крышки или обратно: сперва встаёт на новый выход, потом сходит с прежнего
const move = on => { for (const L of layers) if (L.dry && !L.wet && !!L.past !== on) { const [to, from] = on ? [past(), edgeOut()] : [edgeOut(), bare]; L.past = on; L.g.connect(to); try { L.g.disconnect(from); } catch (e) { /* выход сменили */ } } };
// top — докуда слышно, Гц; lv — насколько громко то, что слышно; one — насколько оба уха слышат одно; tau — как скоро. Зовут каждый кадр; звук спит — ничего не встаёт
export function lidTo(top, lv = 1, one = 0, tau = 0.25) {
  if (!edgeReady()) return false; const t = ctx.currentTime; let L = lid;
  if (!L) {
    L = lid = { a: filt('lowpass', top, LID.Q[0]), b: filt('lowpass', top, LID.Q[1]), anti: amp(0), two: amp(0), one: amp(0), at: -1, off: false, tm: 0 }; L.one.channelCount = 1; L.one.channelCountMode = 'explicit';
    chain(out, L.a, L.b, L.two, ctx.destination); chain(L.b, L.one, ctx.destination); chain(out, L.anti, ctx.destination); L.off = true;
  }
  if (L.off) { L.off = false; L.at = -1; for (const g of [L.anti, L.two, L.one]) g.gain.cancelScheduledValues(t); for (const p of [L.a, L.b]) p.frequency.cancelScheduledValues(t); L.anti.gain.setTargetAtTime(-1, t, LID.SWAP); L.fade = t + 5 * LID.SWAP; }
  clearTimeout(L.tm); L.tm = setTimeout(lidOff, LID.LATE * 1000); move(true);
  if (t - L.at < 0.08) return true; L.at = t; const on = t < L.fade ? LID.SWAP : tau;
  for (const p of [L.a, L.b]) p.frequency.setTargetAtTime(Math.min(top, LID.OPEN), t, tau); L.two.gain.setTargetAtTime(lv * (1 - one), t, on); L.one.gain.setTargetAtTime(lv * one, t, on); return true;
}
// снять: сперва открыть, потом вернуть прямой путь, потом убрать узлы. fast — падение: на это у него меньше десятой доли секунды
export function lidOff(fast = false) {
  const L = lid, now = fast === true; if (!L) return; clearTimeout(L.tm); if (ctx.state !== 'running' && !now) { L.tm = setTimeout(lidOff, LID.LATE * 1000); return; }      // звонок, спрятанный лист: часы звука стоят — подождём
  const t = ctx.currentTime, tau = now ? 0.015 : 0.22, u = t + 5 * tau, end = u + 11 * LID.SWAP; L.off = true; for (const g of [L.anti, L.two, L.one]) g.gain.cancelScheduledValues(t);
  for (const p of [L.a, L.b]) { p.frequency.cancelScheduledValues(t); p.frequency.setTargetAtTime(LID.OPEN, t, tau); } L.one.gain.setTargetAtTime(0, t, tau); L.two.gain.setTargetAtTime(1, t, tau); L.two.gain.setTargetAtTime(0, u, LID.SWAP); L.anti.gain.setTargetAtTime(-1, t, LID.SWAP); L.anti.gain.setTargetAtTime(0, u, LID.SWAP);
  if (bare) move(false);
  L.tm = setTimeout(() => {
    if (lid !== L) return; lid = null; try { out.disconnect(L.a); out.disconnect(L.anti); } catch (e) { /* выход сменили */ } for (const n of [L.a, L.b, L.anti, L.two, L.one]) try { n.disconnect(); } catch (e) { /* уже снят */ }
    const b = bare; bare = null; if (b) { b.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => { try { b.disconnect(); } catch (e) { /* уже снят */ } }, 400); }
  }, (end - t) * 1000 + 60);
}

// сухие щелчки гари: шесть крупинок — удар, короткий звон, осыпь мелочи следом; лепятся по одной, по мере надобности
const snaps = [];
function snap(at, lv, rate, dest, pan = 0) {
  if (snaps.length < 6) {
    const sr = ctx.sampleRate, n = Math.floor(sr * 0.08), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), hits = [[0, 1]];
    for (let k = Math.floor(Math.random() * 4); k > 0; k--) hits.push([Math.floor(sr * (0.006 + Math.random() * 0.055)), 0.1 + 0.35 * Math.random()]);
    for (const [i0, a] of hits) {
      const f = 6.2832 * (900 + 2300 * Math.random()) / sr, ring = sr * (0.0012 + 0.003 * Math.random()), dry = sr * (0.0003 + 0.0009 * Math.random()), len = Math.min(n - i0, Math.floor(ring * 5));
      for (let u = 0; u < len; u++) d[i0 + u] += a * Math.min(1, u / (sr * 0.0002)) * (0.6 * (Math.random() * 2 - 1) * Math.exp(-u / dry) + 0.4 * Math.sin(f * u) * Math.exp(-u / ring));
    }
    snaps.push(b);
  }
  const s = ctx.createBufferSource(); s.buffer = snaps[Math.floor(Math.random() * snaps.length)]; s.playbackRate.value = rate;
  chain(s, amp(lv), panner(pan), dest); s.start(at);
}

// стена огня: низкий гул, рёв, который рвётся хлопками пламени, и редкий сухой треск. level 0…1 — близость: издали слышен один низ,
// вблизи — и пламя, и треск. Не ветер (высота не гуляет) и не море (нет наката): громкость дёргается часто и неровно
let wallL = null;
export function fireWall(level) {
  const k = cl(+level || 0, 0, 1);
  if ((!wallL && k <= 0) || !edgeReady()) return;
  const t = ctx.currentTime;
  if (!wallL) {
    const L = wallL = layer(); L.air = filt('lowpass', 240, 0.3); L.air.connect(L.g); L.sag = []; L.born = t; L.crack = t + 0.4 + Math.random(); L.dry = amp(0); L.dry.connect(L.air);
    const slow = run(L, wave(0.9), Math.random() * 8), swell = amp(0.68), drift = amp(0.07); chain(slow, amp(0.27), swell.gain); slow.connect(drift); swell.connect(L.air);
    for (const side of [-1, 1]) {                                             // две половины стены: у каждой свой шум и свои хлопки
      const n = run(L, noise(), Math.random() * 2), p = panner(0.6 * side); n.playbackRate.value = side < 0 ? 0.83 : 1.07; drift.connect(n.playbackRate); p.connect(swell);   // скорость шума плавает: петля не слышна
      const low = filt('lowpass', 78, 1.1), body = filt('bandpass', 135, 0.7), top = filt('lowpass', 520, 0.5), lick = filt('bandpass', 820, 0.45), puff = amp(0.035), tip = amp(0.024), deep = amp(1.5);
      chain(n, low, deep, p); chain(n, body, amp(9), bend(x => Math.tanh(1.6 * x + 0.35) - 0.336), top, puff, p); chain(n, lick, tip, p);
      const flap = run(L, wave(side < 0 ? 16 : 18.5), Math.random() * 8), lift = bend(x => Math.max(0, x + 0.25) ** 1.7); flap.connect(lift); chain(lift, amp(0.16), puff.gain); chain(lift, amp(0.04), tip.gain); chain(lift, amp(0.9), deep.gain);
      L.sag.push(low, body, top, lick);
    }
  }
  const L = wallL;
  if (ride(L, 0.95 * k ** 1.3, k > 0 ? 0.35 : 0.4, () => { if (wallL === L) wallL = null; })) { L.air.frequency.setTargetAtTime(240 * 20 ** (k ** 0.85), t, 0.35); L.dry.gain.setTargetAtTime(k, t, 0.3); if (!spare && !callL && t > L.born + 2) spare = dunes(); }
  if (k > 0.05 && t > L.crack - 0.25) {                                        // треск — по часам, а не по кадрам: редко, гроздьями
    let at = Math.max(t + 0.01, L.crack);
    for (let n = Math.random() < 0.4 ? 2 + Math.floor(Math.random() * 3) : 1; n > 0; n--) { snap(at, 0.17 + 0.4 * Math.random() ** 2, 0.7 + 0.7 * Math.random(), L.dry, Math.random() * 1.7 - 0.85); at += 0.03 + 0.12 * Math.random(); }
    L.crack = at + 0.25 - Math.log(1 - Math.random()) * 1.1;
  }
}
// огонь в проходе лёг: гул стены оседает, следом — осадка сверху вниз, выдох и угли. Раз: пока звучит, второй раз не начинается
let gateTill = -1;
export function gateFall() {
  if (!edgeReady()) return;
  const t = ctx.currentTime, o = edgeOut();
  if (t < gateTill) return;
  gateTill = t + 6;
  if (wallL) for (const b of wallL.sag) { b.detune.cancelScheduledValues(t); b.detune.setTargetAtTime(-1100, t, 0.8); b.detune.setTargetAtTime(0, t + 3.2, 2.2); }
  const sink = (f0, f1, q, at, len, pts) => {                                 // шум сквозь узкую полосу, что едет вниз; крышка над ней — чтобы не шипело
    const lid = filt('lowpass', f0 * 1.7, 0.7), b = burst('bandpass', f0, q, pts, at, lid); lid.connect(o);
    for (const [p, k] of [[b.b.frequency, 1], [lid.frequency, 1.7]]) { p.setValueAtTime(f0 * k, t + at); p.exponentialRampToValueAtTime(f1 * k, t + at + len); }
  };
  sink(300, 54, 6, 0, 2.5, [[0.3, 0.75], [1.5, 1.05], [2.1, 0.7], [2.5, 0]]); sink(720, 150, 5, 0, 2.5, [[0.25, 0.2], [1.4, 0.28], [2.5, 0]]);
  sink(900, 380, 0.7, 2, 1.7, [[0.45, 0.09], [0.85, 0.055], [1.7, 0]]);
  for (let k = 0, at = 2.7; k < 6; k++) { snap(t + at, 0.09 * 0.75 ** k, 1.7 + 0.5 * Math.random(), o, Math.random() - 0.5); at += 0.14 + 0.15 * k + 0.2 * Math.random(); }
}

// ── зов края: песня сирен у каждого своя, поэтому слов в ней нет ни на каком языке — одна интонация ──
// План фразы: дорожки точек [секунда, значение] — f высота (полутоны от голоса), a громкость, n придыхание, m рот [F1, F2].
// Интонаций три: ask — вопрос (последний ударный слог взлетает), vow — обещание (высоко взято и сходит ступенями, не договорив),
// near — «сейчас скажу» (вдох, два-четыре слога вверх — и рот закрылся). Гласные — между настоящими, рот всё время в движении,
// согласные — смычка, гудение в нос, скольжение и придыхание, без взрывов: слову сложиться не из чего
const MOUTHS = [[480, 1250], [570, 1480], [420, 1690], [400, 960], [630, 1190], [370, 1880], [540, 1020], [460, 1450]];
const ONSETS = [['glide', 0.34, 0.26, [[320, 1950], [350, 790]]], ['hum', 0.3, 0.15, [[270, 1150], [280, 1420]]], ['hush', 0.18, 0.05, [[390, 1650]]], ['stop', 0.18, 0.02, [[260, 1500], [270, 900]]]];
export function callPhrase(kind, rnd = Math.random) {
  const R = (a, b) => a + (b - a) * rnd(), P = { kind, len: 0, syl: [], f: [], a: [], n: [], m: [] };
  const N = kind === 'near' ? 2 + Math.floor(rnd() * 3) : kind === 'ask' ? 4 + Math.floor(rnd() * 4) : 5 + Math.floor(rnd() * 4);
  const top = kind === 'ask' ? (rnd() < 0.65 ? N - 1 : N - 2) : kind === 'vow' ? N - 2 : N - 1, peak = R(6.5, 9), beat = Math.floor(rnd() * 2);
  let t = 0, at = null, e = null;
  if (kind === 'near') { P.n.push([0, 0], [0.24, 0.3], [0.36, 0.06]); P.m.push([0, 420, 1300], [0.34, 540, 1650]); t = 0.42; }   // вдох
  const far = (v, by) => { const q = MOUTHS.filter(w => !v || Math.abs(Math.log(v[0] / w[0])) + Math.abs(Math.log(v[1] / w[1])) >= by); return q[Math.floor(rnd() * q.length)]; };
  for (let i = 0; i < N; i++) {
    const last = i === N - 1, hit = i === top || (i < top && i % 2 === beat);              // ударные длиннее, громче и выше
    const d = (kind === 'ask' ? (i === top ? R(0.3, 0.38) : hit ? R(0.2, 0.26) : R(0.11, 0.16)) : kind === 'vow' ? (last ? R(0.34, 0.44) : hit ? R(0.24, 0.31) : R(0.13, 0.19)) : last ? R(0.28, 0.36) : R(0.15, 0.2));
    let r = rnd(), c = ONSETS[0]; for (const q of ONSETS) { if (r < q[1]) { c = q; break; } r -= q[1]; }
    const k = N > 1 ? i / (N - 1) : 0; let p;                                             // высота слога: начало, середина, конец
    const b = kind === 'ask' ? 1.2 - 2.4 * k : (i || hit ? 4 : 1.5) - 2.8 * k;                 // линия фразы: по ней идут безударные, ударный приподнят
    if (kind === 'near') p = [2.1 * i - 0.4, 2.1 * i + 0.9, 2.1 * i + (last ? 1.5 : 1.1)];
    else if (i < top) p = hit ? [e === null ? b : e, b + (kind === 'ask' ? 2.2 : 1.4), b + 0.3] : [e === null ? b : e, b, b - 0.3];
    else if (kind === 'ask') p = i === top ? [-1.6, 1.4, peak] : [peak - 2, 1, -2.4];
    else p = i === top ? [2.4, 1.6, -0.7] : [-0.9, -1.7, rnd() < 0.4 ? 0.6 : -2.2];
    e = p[2];
    const loud = (hit ? 1 : R(0.4, 0.62)) * (kind === 'vow' ? 1 - 0.28 * k : 1), gap = last ? 0 : R(0.025, 0.06);
    const v = far(at, 0.3), w = far(v, 0.22);                                              // следующий гласный далеко от прежнего, и к концу слога рот уже идёт дальше
    const s = R(0.95, 1.05), on = c[3][Math.floor(rnd() * c[3].length)], q = last ? 0.85 : d > 0.25 ? 0.55 : 0.3; at = w;
    P.syl.push({ t, d, hit, c: c[0] });
    P.f.push([t, p[0]], [t + d * 0.45, p[1]], [t + d, p[2]]);
    const cut = kind === 'near' && last, hold = cut ? d - 0.045 : d * (kind === 'ask' && i === top ? 0.82 : 0.7);     // «сейчас скажу» обрывается, а не затихает
    P.a.push([t, i ? c[2] * loud : 0], [t + Math.min(0.07, d * 0.4), loud], [t + hold, loud * (cut ? 1.05 : 0.82)], [t + d, last ? 0 : loud * 0.3]);
    P.m.push([t, on[0] * s, on[1] * s], [t + d * 0.38, v[0] * s, v[1] * s], [t + d, (v[0] + (w[0] - v[0]) * q) * s, (v[1] + (w[1] - v[1]) * q) * s]);
    if (!i && kind !== 'near') P.n.push([0, 0]);                                              // придыхание — тоже с тишины
    P.n.push([t + 0.015, c[0] === 'hush' ? 0.6 : 0.14], [t + 0.06, 0.15 * loud], [t + d * 0.8, kind === 'vow' && last ? 0.3 : 0.15 * loud], [t + d, kind === 'vow' && last ? 0.16 : 0.12]);
    t += d + gap;
  }
  if (kind === 'near') P.m[P.m.length - 1] = [t, 280, 1100]; else if (kind === 'vow') P.m.push([t + 0.34, 350, 1130]);   // рот закрылся на полуслове; на вздохе — закрывается
  P.n.push([t + (kind === 'vow' ? 0.35 : 0.08), 0]); P.len = t + (kind === 'vow' ? 0.36 : 0.1);   // обещание кончается вздохом
  return P;
}
// эхо пустыни: рассеянный хвост, без стен — голоса сливаются и отступают вдаль. Считается одним каналом, по сторонам — задержкой.
// Поставить его — самое долгое во всём зове (кадр заметил бы), поэтому стена, пока гудит, готовит эхо заранее
let duneIR = null, spare = null;
function dunes() {
  if (!duneIR) {
    const sr = ctx.sampleRate, n = Math.floor(sr * 0.8), d = (duneIR = ctx.createBuffer(1, n, sr)).getChannelData(0), w = noiseBuf.getChannelData(0), q = Math.exp(-5.5 / n); let lp = 0, e = 1;
    for (let i = 0; i < n; i++) { const u = i / n; lp += (0.5 - 0.4 * u) * (w[i] - lp); e *= q; d[i] = lp * e * Math.min(1, i / (sr * 0.03), (1 - u) * 10); }
  }
  const v = ctx.createConvolver(); v.channelCount = 1; v.channelCountMode = 'explicit'; v.buffer = duneIR; return v;
}
const block = par => { try { par.automationRate = 'k-rate'; } catch (e) { /* считается по отсчётам — дороже, но так же */ } };   // тон ведём блоками по 128 отсчётов
// голос: пила (связки) и шум (придыхание) — сквозь рот: три форманты ходят; грудь — низом мимо рта
function voiceUp(L, f0, size, pan) {
  const V = { f0, till: 0, o: ctx.createOscillator(), voc: amp(0), asp: amp(0), b1: filt('bandpass', 480, 5), b2: filt('bandpass', 1300, 8), b3: filt('bandpass', 2650, 9) }, chest = filt('lowpass', 210, 0.7), p = panner(pan);
  V.o.type = 'sawtooth'; V.o.frequency.value = f0; for (const b of [V.b1, V.b2, V.b3]) { b.detune.value = 1200 * Math.log2(size); block(b.frequency); }
  block(V.o.frequency); block(V.o.detune);
  chain(run(L, wave(24), L.rnd() * 8), amp(22), V.o.detune); chain(run(L, V.o), V.voc); chain(L.hiss, V.asp);
  for (const [b, lv] of [[V.b1, 1], [V.b2, -0.55], [V.b3, 0.24]]) { V.voc.connect(b); V.asp.connect(b); chain(b, amp(lv), p); }
  chain(V.voc, chest, amp(0.3), p); p.connect(L.mix);
  return V;
}
// фраза — голосу: t0 — когда, lv — громкость, slow — насколько растянул, wide — насколько широко интонирует
function utter(V, P, t0, lv, slow = 1, wide = 1, breath = 0.6) {
  const go = (par, pts, f) => pts.forEach((q, i) => (i ? par.linearRampToValueAtTime(f(q), t0 + q[0] * slow) : par.setValueAtTime(f(q), t0 + q[0] * slow)));
  const hz = q => V.f0 * 2 ** (q[1] * wide / 12), o = V.o.frequency; o.setValueAtTime(hz(P.f[0]), t0);          // высота — не углами: к каждой точке подходит с разбега
  P.f.forEach((q, i) => { if (i) { const a = P.f[i - 1][0] * slow; o.setTargetAtTime(hz(q), t0 + a, Math.max(0.012, (q[0] * slow - a) / 2.2)); } });
  go(V.voc.gain, P.a, q => q[1] * lv); go(V.asp.gain, P.n, q => q[1] * lv * breath);
  go(V.b1.frequency, P.m, q => q[1]); go(V.b2.frequency, P.m, q => q[2]); go(V.b3.frequency, P.m, q => 2200 + 0.33 * q[2]);
  V.till = t0 + P.len * slow + 0.05;
}
// порядок фраз: спросили — пообещали — «сейчас скажу», и всё сначала: сказать так и не скажут. У самой кромки уже и не спрашивают
export const callSong = (k, rnd = Math.random) => [...(k > 0.7 && rnd() < 0.5 ? [] : ['ask']), ...(rnd() < 0.35 ? ['ask'] : []), 'vow', ...(rnd() < 0.3 ? ['vow'] : []), 'near'];
let callL = null;
function callUp() {
  const L = layer(); let z = (Math.random() * 4294967296) | 0;                          // зерно захода: чьи голоса, как высоко, кто заводит
  L.rnd = () => { z = (z + 0x6D2B79F5) | 0; let q = Math.imul(z ^ (z >>> 15), 1 | z); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * L.rnd();
  L.mix = amp(1); L.dry = amp(0.6); L.air = filt('lowpass', 900, 0.4); L.far = amp(0.95); L.gust = amp(0.5); L.hiss = run(L, noise(), L.rnd() * 2);
  chain(L.mix, L.dry, L.air); L.wet = amp(0.8); const late = ctx.createDelay(0.05); late.delayTime.value = 0.019;
  chain(L.mix, spare || dunes(), L.wet, panner(-0.6), L.air); chain(L.wet, late, panner(0.6), L.air); spare = null; chain(L.air, L.far, amp(0.19), L.g);
  chain(run(L, wave(1.4), L.rnd() * 8), L.gust, L.far.gain);                                // доносит ветром: издали звук то ближе, то дальше
  const low = R(94, 106), mid = R(136, 150), high = R(188, 206);
  L.cast = [[mid, 1, -0.2], [high, 1.13, 0.3], [low, 0.95, 0.05], [low * R(1.18, 1.24), 0.99, -0.7], [high * R(1.14, 1.22), 1.17, 0.72]]; if (L.rnd() < 0.5) L.cast.unshift(L.cast.splice(1, 1)[0]); L.voices = [];
  // низ: чем глубже, тем он ниже — от 55 герц к 36,7, к гулу бездны (hum); обертоны — до полутысячи герц, их слышно и в телефоне
  const re = new Float32Array(17), im = new Float32Array(17); for (let h = 1; h < 17; h++) { const a = (h < 3 ? 1 : 1.6 / h ** 0.8) * (h % 2 ? 0.8 : 1), ph = 6.2832 * L.rnd(); re[h] = a * Math.cos(ph); im[h] = a * Math.sin(ph); }
  L.bass = ctx.createOscillator(); L.bass.setPeriodicWave(ctx.createPeriodicWave(re, im)); L.bass.frequency.value = 55; L.low = amp(0.01);
  const lp = filt('lowpass', 430, 0.5), sway = amp(0.7);
  chain(run(L, wave(5), L.rnd() * 8), amp(9), L.bass.detune); const slow = run(L, wave(0.8), L.rnd() * 8); chain(slow, amp(0.6), sway.gain); chain(slow, amp(170), lp.frequency); chain(run(L, L.bass), lp, sway, L.low, L.g);
  L.next = ctx.currentTime + 0.5; L.song = []; L.who = 0; L.pace = R(0.92, 1.1);
  return L;
}
// зов края: level 0…1 — распад. Издали — один голос сквозь марево, у кромки — все пятеро говорят одно и то же вразнобой, ближе и
// яснее; после «сейчас скажу» — тишина. Постоял — отходят, и низ поднимается
export function edgeCall(level) {
  const k = cl(+level || 0, 0, 1);
  if ((!callL && k <= 0) || !edgeReady()) return;
  const t = ctx.currentTime, L = callL || (callL = callUp()), R = L.rnd;
  if (ride(L, 0.95 * k ** 0.45, k > 0 ? 0.6 : 0.35, () => { if (callL === L) callL = null; })) {
    for (const [par, v] of [[L.air.frequency, 850 * 4 ** k], [L.dry.gain, 0.6 + 0.8 * k], [L.wet.gain, 0.8 - 0.4 * k], [L.far.gain, 0.95 - 0.05 * k], [L.gust.gain, 0.5 - 0.35 * k], [L.low.gain, 0.015 + 0.021 * k]]) par.setTargetAtTime(v, t, 0.5);
    L.bass.frequency.setTargetAtTime(55 * (36.7 / 55) ** k, t, 0.9);
  }
  if (L.voices.length < Math.min(5, 2 + Math.floor(3.6 * k))) L.voices.push(voiceUp(L, ...L.cast[L.voices.length]));   // издали голосов двое, у кромки — пятеро; по одному за кадр
  if (k < 0.015 || L.next > t + 0.5) return;
  const t0 = Math.max(t + 0.06, L.next), free = L.voices.filter(v => v.till < t0);
  if (!free.length) { L.next = t0 + 0.3; return; }
  if (!L.song.length) { L.song = callSong(k, R); L.who = Math.floor(R() * Math.min(L.voices.length, 4)); }
  const kind = L.song.shift(), P = callPhrase(kind, R), one = L.voices[L.who], own = kind !== 'ask' && free.includes(one);      // обещает и «сейчас скажет» один и тот же, спрашивает — другой
  const rest = free.filter(v => v !== one), lead = own ? one : rest.length ? rest[Math.floor(R() * Math.min(rest.length, 3))] : free[0], len = P.len * L.pace;
  utter(lead, P, t0, 1, L.pace);
  free.filter(v => v !== lead).slice(0, Math.round(4.4 * k - 0.6 * R())).forEach((v, i) => utter(v, P, t0 + (0.03 + 0.12 * R()) * (1.4 - k), 0.7 - 0.08 * i, L.pace * (0.97 + 0.07 * R()), 0.75 + 0.45 * R(), kind === 'near' ? 0.4 : 0.15));   // остальные подхватывают; перед «сейчас скажу» вдыхают все
  L.next = t0 + (kind === 'near' ? len + (1 + 0.9 * R()) * (1.35 - 0.45 * k) : L.song[0] !== 'near' && k > 0.5 && R() < 0.35 ? len * 0.75 : len + (0.12 + 1.1 * (1 - k)) * (0.7 + 0.6 * R()));
}
// миг падения: стена, зов и огонь прохода обрываются за 75 мс — без щелчка; дальше тихо, пока не позовут снова
export function fallHush() {
  if (!ctx || !(edgeB || bare)) return;
  const t = ctx.currentTime + 0.01, B = [edgeB, bare].filter(Boolean), L = [...layers]; if (bare) bare.gain.cancelScheduledValues(ctx.currentTime); edgeB = bare = null; gateTill = -1; for (const l of L) if (l.drop) l.drop();
  for (const b of B) { b.gain.setValueAtTime(b.gain.value, t); b.gain.linearRampToValueAtTime(0, t + 0.065); } lidOff(true);
  setTimeout(() => { L.forEach(quit); for (const b of B) try { b.disconnect(); } catch (e) { /* уже снят */ } }, 200);
}
// песок сыплется и смыкается над головой: сухой шелест глохнет, к концу — только низ; последняя песчинка — ровно на sec
let sandTill = -1;
export function sinkSand(sec = 2.2) {
  if (!edgeReady()) return;
  const t = ctx.currentTime, len = cl(+sec || 0, 0.6, 12), end = len * 0.9;
  if (t < sandTill) return;
  sandTill = t + len;
  const sr = ctx.sampleRate, b = ctx.createBuffer(1, Math.floor(sr * 1.7), sr), d = b.getChannelData(0);                  // крупа: каждая песчинка — отдельный удар
  for (let i = 0; i < 1500; i++) d[Math.floor(Math.random() * d.length)] = (Math.random() < 0.5 ? -1 : 1) * (0.12 + 0.88 * Math.random() ** 4);
  const L = { src: [] }, lid = filt('lowpass', 9000, 0.5), g = amp(0), wavy = amp(0.7), grit = ctx.createBufferSource(); grit.buffer = b; grit.loop = true;
  chain(run(L, grit), filt('bandpass', 3400, 0.6), amp(1.5), wavy); chain(run(L, noise(), Math.random() * 2), filt('bandpass', 4200, 0.5), amp(0.045), wavy); chain(run(L, noise(), Math.random() * 2), filt('lowpass', 170, 0.7), amp(0.3), wavy);
  chain(run(L, wave(19), Math.random() * 8), amp(0.5), wavy.gain); chain(wavy, lid, g, out);
  env(g, t, [[0.18, 0.3], [end * 0.55, 0.34], [end * 0.86, 0.16], [end, 0]]);
  lid.frequency.setValueAtTime(9000, t); lid.frequency.exponentialRampToValueAtTime(3800, t + end * 0.5); lid.frequency.exponentialRampToValueAtTime(240, t + end);
  for (const n of L.src) n.stop(t + end + 0.05);
  tone(4300, 3500, 0.02, 0.03, len);
}
// чужой контекст вместо своего — проверкам и стенду (OfflineAudioContext): всё, что помнил прежний, забыто; null — свой, по первому делу. Приёмы, что
// лепят звук загодя, забывают своё сами: anew
const anew = [];
export function _useCtx(c) {
  for (const L of layers) clearTimeout(L.tm); layers.clear(); clearTimeout(hideT); if (lid) clearTimeout(lid.tm); lid = bare = null; snaps.length = 0; for (const f of anew) f();
  room = train = humL = riverL = rollL = brakeL = curveL = phoneL = edgeB = slowBuf = wallL = callL = duneIR = spare = noiseBuf = null; edgeWoke = -1e9; gateTill = sandTill = -1; ctx = out = aside = null;
  if (c) setUp(c);
}
export { ctx, out, noise, filt, env, burst, tone, amp, chain, panner, bend, wave, layer, run, ride, quit, snap, dunes, edgeOut as stage, apart, past, edgeReady as ready, anew };
