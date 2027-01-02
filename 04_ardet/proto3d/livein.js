// ═══════════════════════════════════════
// ВХОД — звук с пульта через звуковую карту (слово автора 01.01.2027: «Слушать пульт»; weave/STAGE_2027-01-01.md). Только слушает: к выходу здесь не подключено ничего, ни один узел, — завыть нечему.
//   КАНАЛЫ. Анализатор браузера складывает каналы сам, но не всякое их число: два — пополам, а из восьми или восемнадцати слышит один первый, у шести теряет четвёртый (Web Audio API, AnalyserNode: сведение в моно по
//     раскладкам колонок, прочие раскладки — лишнее отбросить; замерено в Chromium 159). Поэтому каналы сперва разведены (ChannelSplitter), и нечётные собраны в один ряд, чётные — в другой; складываются уже их мощности. Так ещё и потому,
//     что симметричный кабель, воткнутый в стереовход, приносит левый и правый канал в противофазе: в сумме они дали бы тишину.
//   ОБРАБОТКИ НЕТ: эхоподавление, шумодав и автогромкость выключены — они сделаны для разговора и музыку съедают.
//   ПАМЯТЬ. Выбранный вход помнится между концертами — по номеру устройства, а сменился номер — по имени.
//   ПРОПАЛ ВХОД — мир идёт дальше, а мы каждые две секунды смотрим, не вернулся ли: воткнули — слышно снова, без нажатий. Другой карты вместо выбранной не берём: микрофон ноутбука — не пульт.
//     Браузер не всегда говорит сам, что карту выдернули: на Linux с PulseAudio дорожка остаётся «живой» и отдаёт нули, пока не спросишь о картах (замерено). Поэтому спрашиваем сами, раз в три секунды. А передёрнули быстро, и карта на месте, — выдают нули:
//     у живой карты всегда есть хоть какой-то шум. Ровный нуль пять секунд — открываем вход заново; не помогло — реже. Цифровой пульт в паузе тоже шлёт нули — ему это не мешает.
//   БЕЗ НАЖАТИЯ. После обновления страницы браузер не даёт звуку начаться, пока не нажмут, — но странице, которая уже слушает микрофон, разрешает. Поэтому сперва вход, и лишь потом звуковые часы (AudioContext).
//   ЗВУК ЭТОГО КОМПЬЮТЕРА — когда музыка играет на нём же: через «поделиться экраном» (getDisplayMedia); картинку экрана выключаем сразу. Умеют Chrome и Edge. Каждый раз спрашивает, поэтому сам после обновления не вернётся.
// Браузер приходит снаружи (env) — проверки подставляют свой (test/stage.mjs). Часы — самого звука (ctx.currentTime): кадр опоздал — ухо об этом знает.
// ═══════════════════════════════════════
import { makeLive, liveStep } from './liveear.js';
import { NOTE, thin, noteOf, makeNote, noteHeard, noteStep } from './deepnote.js';
import { spectrum } from './livespec.js';

export const INPUT = { WAYS: 32, QUICK: 1024, LONG: 2048, DEEP: 32768, TRY: 2, SETTLE: 0.4, LOOK: 3, ZERO: [5, 30], STUCK: 1.5, KEY: 'ardet_stage_in' };      // каналов — не больше; окна; как часто искать пропавший, с; сколько дать системе на новую карту; как часто проверять, на месте ли; сколько терпеть нули — и самое большее; сколько — вставшие часы
const PLAIN = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, voiceIsolation: false };
const browser = () => { const w = typeof window === 'undefined' ? {} : window, n = typeof navigator === 'undefined' ? {} : navigator; return { md: n.mediaDevices, Ctx: w.AudioContext || w.webkitAudioContext, Stream: w.MediaStream, ask: () => n.permissions.query({ name: 'microphone' }), store: w.localStorage }; };
// имя карты без служебного хвоста: «Default - Scarlett 2i2 USB (1235:8210)» → «Scarlett 2i2 USB»
export const tidy = s => String(s || '').replace(/^(default|по умолчанию|communications)\s*[-–—]\s*/i, '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').trim();
// две полки децибел — в одну: складываются мощности
export function pour(a, b, out) { const K = Math.LN10 / 10; for (let i = 0; i < out.length; i++) { const x = a[i], y = b[i]; out[i] = y < x - 40 || !(y > -200) ? x : x < y - 40 || !(x > -200) ? y : Math.log(Math.exp(x * K) + Math.exp(y * K)) / K; } return out; }

// состояния: off — ещё не просили; asking — браузер спрашивает; on — слышит; lost — пропал, ждём; denied — не разрешили; none — карт нет; deaf — браузер входа не даёт вовсе (страница не по https)
export function makeInput({ changed = () => {}, env = browser() } = {}) {
  const { md, Ctx, store } = env; let ctx = null, N = null, stream = null, track = null, turn = 0, due = 0, look = INPUT.LOOK, zero = 0, wait = INPUT.ZERO[0], stuck = 0, at = -1, tried = false, blind = false, own = null;      // N — узлы; turn — чья очередь: новый вызов отменяет прежний; blind — браузер скрывает имена карт; own — карта, к которой вернуться после звука компьютера
  let want = null; try { const q = JSON.parse(store.getItem(INPUT.KEY) || 'null'); if (q && typeof q.id === 'string') want = { id: q.id, name: String(q.name || '') }; } catch (e) { /* не помнится */ }
  const keep = () => { try { store.setItem(INPUT.KEY, JSON.stringify(want)); } catch (e) { /* не помнится */ } }, say = (state, note = '') => { I.state = state; I.note = note; changed(I); };
  const I = { state: md ? 'off' : 'deaf', note: '', name: want ? want.name : '', kind: 'card', cards: [], ways: 0, rate: 0, get want() { return want; }, get ctx() { return ctx; },
    can: { system: !!(md && md.getDisplayMedia && md.getSupportedConstraints && md.getSupportedConstraints().suppressLocalAudioPlayback) },      // звук экрана знают только те браузеры, что знают и эту настройку
    // разрешён ли микрофон уже: тогда вход открывается сам, не дожидаясь нажатия
    async allowed() { try { return (await env.ask()).state === 'granted'; } catch (e) { return false; } },
    async list() { let L = []; try { L = (await md.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch (e) { return I.cards; /* не говорит */ } const real = L.filter(d => !/^(default|communications)$/.test(d.deviceId)); blind = L.some(d => !d.label); I.cards = (real.length ? real : L).filter(d => d.label).map(d => ({ id: d.deviceId, name: tidy(d.label) })); return I.cards; },
    // открыть: pick — выбранная рукой карта { id, name }; без неё — та, что помнится, или вход по умолчанию
    async open(pick = null) {
      if (!md || !md.getUserMedia) { say('deaf'); return false; } const mine = ++turn, goal = pick || want; if (I.state !== 'on' && I.state !== 'lost') say('asking'); tried = true;
      const get = id => md.getUserMedia({ audio: { ...PLAIN, ...(id ? { deviceId: { exact: id } } : {}), latency: 0, channelCount: INPUT.WAYS } }); let s = null, err = null, id = goal ? goal.id : '';
      try { s = await get(id); } catch (e) { err = e; }
      if (!s && goal && goal.name && /^(OverconstrainedError|NotFoundError)$/.test(err.name)) { const q = (await I.list()).find(d => d.name === goal.name && d.id !== id); if (q) try { id = q.id; s = await get(id); err = null; } catch (e) { err = e; } }      // карту воткнули в другое гнездо — номер другой, имя то же
      if (mine !== turn) { hush(s); return false; }
      // busy — карту держит другая программа: студийный редактор берёт её себе целиком
      if (!s) { shut(); say(err.name === 'NotAllowedError' || err.name === 'SecurityError' ? 'denied' : goal ? 'lost' : err.name === 'NotFoundError' ? 'none' : 'lost', err.name === 'NotReadableError' ? 'busy' : ''); if (goal) I.name = goal.name; due = INPUT.TRY; return false; }
      const t = s.getAudioTracks()[0], name = tidy(t.label), q = (await I.list()).find(d => (goal && d.id === id) || d.name === name); if (mine !== turn) { hush(s); return false; }
      want = q ? { id: q.id, name: q.name } : goal || { id: '', name }; keep(); own = null; take(s, t, 'card', want.name || name); return I.state === 'on';
    },
    // звук этого компьютера. Только по нажатию: браузер покажет своё окно
    async system() {
      if (!I.can.system) return false; const mine = ++turn; let s = null; try { s = await md.getDisplayMedia({ video: true, audio: { ...PLAIN, suppressLocalAudioPlayback: false, restrictOwnAudio: true }, systemAudio: 'include', windowAudio: 'system', selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude', monitorTypeSurfaces: 'include' }); } catch (e) { changed(I); return false; }
      if (mine !== turn) { hush(s); return false; } const t = s.getAudioTracks()[0]; if (!t) { hush(s); I.note = 'mute'; changed(I); return false; }
      for (const v of s.getVideoTracks()) v.stop(); own = want; take(new env.Stream([t]), t, 'system', tidy(t.label)); return I.state === 'on';
    },
    close() { turn++; shut(); say('off'); },
    // раз в кадр: пропал — поискать; одни нули или часы встали — открыть заново
    tick(dt) {
      if (I.state === 'lost' || (I.state === 'none' && tried)) { if ((due -= dt) <= 0) { due = INPUT.TRY; seek(); } return; } if (I.state !== 'on' || !N) return;
      if (ctx.state !== 'running' && ctx.state !== 'closed') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } const now = ctx.currentTime; stuck = now > at ? 0 : stuck + dt; at = now;
      if (stuck > INPUT.STUCK) { stuck = 0; wire(true); } if (I.kind !== 'card') return; if ((look -= dt) <= 0) { look = INPUT.LOOK; watch(); } if ((zero += dt) > wait) { zero = 0; wait = Math.min(INPUT.ZERO[1], wait * 2); anew(); }
    },
    // часы звука, с; null — входа нет
    time: () => (I.state === 'on' && N && stuck < 0.3 ? ctx.currentTime : null),
    read() { if (I.state !== 'on' || !N) return null; for (const q of [N.long, N.quick]) { q.an[0].getFloatFrequencyData(q.a); q.an[1].getFloatFrequencyData(q.b); pour(q.a, q.b, q.out); } for (let i = 1; i < 256; i++) if (N.long.out[i] > -300) { zero = 0; wait = INPUT.ZERO[0]; break; } let peak = 0; if (I.ways <= 2) for (const an of N.quick.an) { an.getFloatTimeDomainData(N.wave); for (let i = 0; i < N.wave.length; i++) { const v = Math.abs(N.wave[i]); if (v > peak) peak = v; } } return { freq: N.long.out, fft: N.long.an[0].fftSize, quick: N.quick.out, qfft: N.quick.an[0].fftSize, rate: ctx.sampleRate, peak }; },
    // последние две трети секунды как есть, оба ряда: опоздавшему кадру — пройти пропущенное
    past() { if (I.state !== 'on' || !N) return null; N.deep.forEach((an, b) => an.getFloatTimeDomainData(N.slow[b])); return { a: N.slow[0], b: N.slow[1], rate: ctx.sampleRate }; },
    // они же для одной ноты — тот ряд, что громче
    deep() { const p = I.past(); if (!p) return null; const e = x => { let s = 0; for (let i = x.length - 8192; i < x.length; i += 8) s += x[i] * x[i]; return s; }; return { x: e(p.b) > e(p.a) ? p.b : p.a, rate: p.rate }; } };
  const hush = s => { if (s) for (const t of s.getTracks()) { t.onended = null; t.stop(); } };
  function unwire() { if (N) for (const q of N.all) try { q.disconnect(); } catch (e) { /* уже */ } N = null; }
  function shut() { unwire(); hush(stream); stream = track = null; I.ways = 0; }
  function take(s, t, kind, name) {
    shut(); stream = s; track = t; I.kind = kind; I.name = name; zero = stuck = 0; look = INPUT.LOOK; const set = t.getSettings ? t.getSettings() : {}; I.ways = set.channelCount || 2; t.onended = () => { if (track !== t) return; if (kind === 'card') { gone(); return; } shut(); if (own) { want = own; I.name = own.name; say('lost'); due = 0; } else say('off'); };      // остановили показ экрана — назад к карте
    try { wire(); say('on'); } catch (e) { shut(); say('lost'); due = INPUT.TRY; }
  }
  // узлы: источник → каналы врозь → два ряда → три окна у каждого. Часы — те же, пока живы
  function wire(fresh = false) {
    unwire(); if (ctx && (fresh || ctx.state === 'closed')) { try { ctx.close(); } catch (e) { /* уже */ } ctx = null; }
    let src = null; if (!ctx) { ctx = new Ctx({ latencyHint: 0 }); if (ctx.sampleRate > 50000) { const c = new Ctx({ latencyHint: 0, sampleRate: 48000 }); try { src = c.createMediaStreamSource(stream); ctx.close(); ctx = c; } catch (e) { src = null; c.close(); } } }      // карта на 96 кГц: самое длинное окно вышло бы вдвое короче, и ноты не отличить. Не даёт браузер другой частоты — останется как есть
    if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } src ||= ctx.createMediaStreamSource(stream); I.rate = ctx.sampleRate; at = -1;
    const split = ctx.createChannelSplitter(INPUT.WAYS), rows = [0, 1].map(() => { const g = ctx.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; return g; }), all = [src, split, ...rows], big = ctx.sampleRate > 50000 ? 2 : 1;
    const eye = size => rows.map(g => { const an = ctx.createAnalyser(); an.fftSize = size; an.smoothingTimeConstant = 0; g.connect(an); all.push(an); return an; }), bank = size => { const an = eye(size), n = an[0].frequencyBinCount; return { an, a: new Float32Array(n), b: new Float32Array(n), out: new Float32Array(n) }; };
    src.connect(split); for (let k = 0; k < INPUT.WAYS; k++) split.connect(rows[k % 2], k); N = { all, long: bank(INPUT.LONG * big), quick: bank(INPUT.QUICK * big), deep: eye(INPUT.DEEP), slow: [0, 1].map(() => new Float32Array(INPUT.DEEP)), wave: new Float32Array(INPUT.QUICK * big) };
  }
  const gone = () => { shut(); say('lost'); due = INPUT.SETTLE; };
  // на месте ли карта, которую слышим
  async function watch() { const t = track, L = await I.list(); if (t === track && I.state === 'on' && !blind && want && want.id && !L.some(d => d.id === want.id)) gone(); }
  // открыть заново ту же: сперва закрыть — иначе браузер отдаст прежнюю, неживую. Только если спрашивать он не станет
  async function anew() { const t = track; if (!(await I.allowed()) || t !== track || I.state !== 'on') return; shut(); I.open(); }
  // вернулась ли наша карта. Имён, пока вход закрыт, иной браузер не говорит — тогда просто пробуем открыть именно её
  async function seek() { const mine = turn, L = await I.list(); if (mine !== turn || (I.state !== 'lost' && I.state !== 'none')) return; if (blind || (want ? L.some(d => d.id === want.id || d.name === want.name) : L.length)) I.open(); }
  if (md && md.addEventListener) md.addEventListener('devicechange', () => { I.list().then(() => changed(I)); if (I.state === 'lost' || I.state === 'none') due = Math.min(due, INPUT.SETTLE); });
  return I;
}

// ── ЗАЛ ── вход и ухо вместе. step — раз в кадр, и пока мир собирается: музыка его не ждёт. Ухо ходит своим шагом, в шестидесятую секунды: кадр опоздал — оно пройдёт и те шаги, что прошли без него (livespec.js)
export const LATE = { STEP: 1 / 60, LONG: 1 / 40, MOST: 24 };      // шаг уха, с; длиннее не бывает; больше стольких за кадр не догоняет — шесть десятых секунды: дальше звука в памяти нет
export function makeHall({ input = makeInput() } = {}) {
  const L = makeLive(), D = makeNote(), slow = new Float32Array(1024), shelf = [], room = (i, n) => (shelf[i] && shelf[i].length === n ? shelf[i] : (shelf[i] = new Float32Array(n))); let was = null, due = 0;
  return { input, L, D, out: L.out,
    step(dt) {
      input.tick(dt); const now = input.time(), q = now === null ? null : input.read(), d = now === null || was === null ? dt : now - was; was = now; if (q && !(d > 0)) return L.out;                                   // нового звука с прошлого кадра не пришло
      const n = q ? Math.min(LATE.MOST, Math.round(d / LATE.STEP)) : 1, p = n > 1 ? input.past() : null, h = p ? Math.min(d / n, LATE.LONG, (p.a.length - q.fft) / p.rate / (n - 1)) : Math.min(d, 2);
      if (p) for (let i = n - 1; i; i--) { const end = p.a.length - Math.round(i * h * p.rate); liveStep(L, spectrum(q.fft)(p.a, p.b, end, room(0, q.fft / 2)), { ...q, quick: spectrum(q.qfft)(p.a, p.b, end, room(1, q.qfft / 2)), peak: 0, dt: i === n - 1 ? Math.min(d, 2) - h * (n - 1) : h }); }
      liveStep(L, q && q.freq, { ...q, dt: h }); if (!q) D.want = D.was = 0; else if ((due -= d) <= 0) { due = NOTE.EACH; const w = input.deep(), t = thin(w.x, w.rate, slow); noteHeard(D, noteOf(slow, t.n, t.rate)); }
      L.out.deep = noteStep(D, Math.min(d, 2)); return L.out;
    } };
}
