// ═══════════════════════════════════════
// РЕПЕТИЦИЯ — ?play=burns | cues | tag (и light, round, out — на мелодию «Ещё горит»; weave/THEATER_2027-01-01.md §3; слово автора 01.01.2027: «c тебя текст, я попробую музыкальную зарисовку»). Можно сидеть перед экраном и играть поверх.
//   гость сразу на своём месте; два такта счёта — и первая строка. Слова проступают у того, кто поёт: бледной строкой наперёд, а в свою долю — слог за слогом костью; ударный ложится в удар. Фонарь сам идёт к поющему: у музыканта руки заняты
//   Доли — те же, что в направляющей для музыкантов (playtime.js, tools/playmidi.mjs): сыгранное по ней ляжет на сцену само.
//   вместо музыки — счёт (два такта вступления громче, дальше вдвое тише) и два щелчка полена на «го-рит»; зазвучал файл — молчат, кончился — вернулись. &click=0 — счёт только во вступлении, &click=1 — и при музыке; &bpm=52.
//   Пробел — с начала, стрелки влево и вправо — темп (он — в заголовке вкладки, тут же — число для программы: на экране цифр нет), вверх и вниз — к частям песни.
//   F у гардероба — взять пальто: оно решает конец «Номерка», но и в других вечерах на плечах то самое. «Ремарки»: конец решают ноги — досидел, пошёл к сцене, ушёл.
// Положит автор файл или бросит его в окно — он и звучит, на своей доле; чего нет, то показывает репетиция. Имена и откуда считать — BEATS ниже и assets/music/README.md.
// Без ключа отсюда не работает ничего: ни слова, ни звука.
// ═══════════════════════════════════════
import { PLAYS, BPM, CAST, READ, SOLO, makePlay, stepPlay, backTo, nowOf, voiceAt, soundsIn, voicesOf, linesOf, kindOf, meterOf, secOf, songOf, wordsFrom, bpmFrom, inProgram } from './play.js';
import { songFrame, markOf } from './playact.js';
import { K, TH, SEAT, HERE, COAT } from './theater.js';
import { Mesh, C } from './mesh.js';
import { hh, TAU, T, NIGHT, SOOT, CANDLE, FLAME } from './inks.js';
import { ctx, out, ready, snap, tone, burst } from './undersound.js';

// ── ФАЙЛЫ АВТОРА ── assets/music/play_<имя>.mp3 — музыка без голоса; play_<имя>_<кто>_<номер>.mp3 — голос по частям (какие бывают — keysOf ниже, расклад — play.js voicesOf).
// bpm — темп файла (у вальса — половина: четверть 104 — это 52), at — на какой секунде файла первая сильная доля первой строки; не записано — файл начинается двумя тактами вступления, как направляющая. То же можно сказать адресом: &bpm=54&at=9.3.
// Голос начинается за такт до своей первой строки: с того пустого такта, где берут дыхание
export const BEATS = { burns: { bpm: 52, at: null }, light: { bpm: 52, at: null }, round: { bpm: 52, at: null }, out: { bpm: 52, at: null }, cues: { bpm: 52, at: null }, tag: { bpm: 52, at: null } };
const HEAD = { TURN: 0.052, STARE: 6 }, AHEAD = 0.25, EARLY = 0.25, BASES = ['assets/music/', '../assets/music/', '../../assets/music/'];      // AHEAD — на сколько секунд вперёд ставятся звуки; EARLY — на сколько долей раньше такта решается выбор: голосу успеть вступить. HEAD — голова гостя: с какого поворота фонарь ведёт он (три градуса) и через сколько секунд покоя — снова поющий

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
export const playOn = Q => own(PLAYS, Q.get('play') || '');
// репетиция стоит ночью, в целом городке и при ясном небе: красный полдень и дождь подождут
export function playFlags(Q) { if (!playOn(Q)) return; for (const [k, v] of [['scene', 'at:theater'], ['phase', '0.75'], ['clock', '0'], ['ui', '0'], ...(Q.get('stage') === '1' ? [['click', '0']] : [['hear', '0']]), ['fov', '58'], ['rain', 'off'], ['noon', 'off'], ['town', 'whole']]) if (!Q.has(k)) Q.set(k, v); }
// какие части голоса бывают у песни
export function keysOf(song, id) {
  const S = songOf(song, id), V = [], run = (who, n) => { for (let i = 1; i <= n; i++) V.push(`${who}_${i}`); }; if (!S) return V;
  if (kindOf(id) === 'burns') { for (const w of SOLO[id] ? [SOLO[id][0]] : CAST.slice(0, 3)) run(w, S.verses.length); if (id === 'burns') run('verse', S.verses.length); run('refrain', S.refrains.length); run('bridge', id === 'burns' ? 2 : 1); } else if (id === 'cues') { for (const w of CAST) V.push(w + '_1'); run('pause', S.parts.length); run('last', 2); V.push('again_1'); } else run('coat', S.parts.length + 1); run('end', S.ends.length); return V;
}
// у кого проступают слова; у суфлёра — от его будки, с той стороны, где она стоит
const CUE = [88, 13, 6], MOUTH = id => (id === 'cue' ? CUE : markOf(id));
// девять огней: по одному на кольцо, от ближнего к дальнему; [угол от взгляда гостя, даль]. Стоят в просветах между людьми на сцене: со скамьи видны все. У каждого кто-то сидит
export const FAR_FIRES = [[0.079, 215], [-0.643, 240], [0.327, 262], [-0.527, 296], [0.010, 322], [0.630, 338], [-0.584, 372], [0.143, 404], [-0.697, 430]];

const CSS = `#p3sing{position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:'Literata',Georgia,'Times New Roman',serif}
#p3sing .ln{position:absolute;white-space:nowrap;padding:.3em 1.3em .34em;background:radial-gradient(ellipse at center,rgba(13,11,10,.86) 0%,rgba(13,11,10,.7) 46%,rgba(13,11,10,0) 71%);font-weight:600;font-size:clamp(min(22px,4.7vw),min(4.3vw,7.4vh),76px);line-height:1.1;color:#D9CFB8;transition:opacity .35s;text-shadow:0 0 2px #0D0B0A,0 0 2px #0D0B0A,0 0 3px #0D0B0A,0 0 4px #0D0B0A,0 0 5px #0D0B0A,0 0 7px #0D0B0A,0 0 9px #0D0B0A,0 0 12px #0D0B0A,0 0 16px #0D0B0A}
#p3sing .ln.out{opacity:0}
#p3sing .ln span{position:relative;opacity:.4;transition:opacity .07s linear}
#p3sing .ln.now span{opacity:.6}
#p3sing .ln.now span.on{opacity:.9}
#p3sing .ln.now span.on.hit{opacity:1}
#p3sing .ln .dbl{position:absolute;left:1.3em;top:.3em;opacity:.16;text-shadow:none;transition:none}
#p3sing .ln i{font-style:normal;display:inline-block}
#p3sing .ln i.go{transform:translate(.1em,2.1em) rotate(52deg);opacity:0;transition:transform 1.1s cubic-bezier(.55,0,.9,.5),opacity .35s .75s}
#p3sing.calm .ln i.go{transform:none;transition:opacity .6s}
#p3 #ardetRadioWrap,#ardetRadioWrap,#p3bOpis,#liaisonBtn{display:none!important}`;

export function makeRehearsal(h) {
  const id = h.Q.get('play'), data = (typeof window !== 'undefined' && window.ARDET_PLAY) || {}, song = data.song || null; if (!song || !songOf(song, id)) { console.warn('репетиция: слов песни в странице нет (build.js ARDET_PLAY)'); return null; }
  const A = typeof window !== 'undefined' ? window.ArdetAudio : null; if (A) { try { A.halt(); A.setQuiet(true); } catch (e) { /* и так молчит */ } for (const k of ['playOnce', 'setLocation', 'open', 'seam', 'seamEnd', 'setQuiet']) A[k] = () => {}; }       // эфир мира на репетиции молчит: место тихое, и первое нажатие трека не заводит
  // stands — гость стоит у гардероба («Номерок» и «Вышла. Буду»), в прочих сидит на скамье; asis — «Ещё горит», как напечатана (или своя сборка из атласа): взгляд в ней не решает ничего
  const BAR = meterOf(id).bar, LEAD = 2 * BAR, count = h.Q.get('click'), stands = id === 'tag' || id === 'out', asis = id === 'burns' && wordsFrom(h.Q.get('words'), song), R = { id, stands, on: false, P: null, beat: 0, bpm: bpmFrom(id, h.Q.get('bpm'), BEATS[id].bpm || BPM.AIM), took: null, nudge: null, music: null, file: '', voices: new Map(), runs: 0, heard: [] };
  let st = 'wait', was = null, sent = 0, live = [], waits = [], load = null, holdN = 0, host = null, lines = new Map(), fires = null, fMesh = new Mesh(), cMesh = new Mesh(), lag = 0, clock = null, head = { yaw: 0, pitch: 0, was: [0, 0], still: 0 }, bad = '';
  const spb = () => secOf(id, R.bpm), title = () => { if (typeof document !== 'undefined') document.title = `${PLAYS[id]} · ${R.bpm} (в программе ${inProgram(id, R.bpm)}) · ${bad ? bad + ' — не звук' : !R.music ? 'файл — в окно' : clock === null ? R.file + ' — нажми пробел' : R.file}`; };

  // ── файлы ── нет файла — тишина, и это не ошибка
  let base = null; const fetchOne = async name => { for (const b of base ? [base] : BASES) { try { const r = await fetch(b + name); if (r.ok) { const t = r.headers.get('content-type') || ''; if (/text\/html/.test(t)) continue; base = b; return await r.arrayBuffer(); } } catch (e) { /* нет сети или файл открыт с диска */ } } return null; };          // где нашёлся первый, там же и прочие
  // разбирает файл отдельный контекст: он не ждёт нажатия, как ждёт его звук страницы
  const decode = async ab => { const AC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext); if (!ab || !AC) return null; try { return await new AC(1, 1, 44100).decodeAudioData(ab); } catch (e) { console.warn('репетиция: файл не разобрать —', e && e.message); return null; } };
  // какие лежат — знает сборка (ARDET_PLAY.files); положили после сборки — спросим музыку по имени
  async function loadAll() { const have = new Set(data.files || []); const m = await decode(await fetchOne(`play_${id}.mp3`)); if (m && !R.file) { R.music = m; R.file = `play_${id}.mp3`; } const V = keysOf(song, id).map(k => [k, `play_${id}_${k}.mp3`]).filter(([, f]) => have.has(f) || R.music || h.Q.get('voices') === '1'); await Promise.all(V.map(async ([k, f]) => { const b = await decode(await fetchOne(f)); if (b) R.voices.set(k, b); })); }
  // бросили файл в окно (mp3, wav, m4a, ogg) — он и звучит, с первой доли, как лежащий в папке: странице с диска соседних файлов не прочесть, а брошенный — её. Что звучит, сказано в заголовке вкладки
  R.got = (b, name) => { bad = b ? '' : name; if (b) Object.assign(R, { music: b, file: name }); if (b && R.on) begin(); else title(); }; R.drop = async (name, bytes) => R.got(await decode(await bytes), name);
  if (typeof window !== 'undefined' && window.addEventListener && !window.ARDET_AUTO) { window.addEventListener('dragover', e => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; }); window.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) R.drop(f.name, f.arrayBuffer()); }); }

  // ── звук ── всё ставится по часам звука: clock — миг, когда доля была R.beat; кадр длится, и к делу часы ушли вперёд. b0 — доля
  const due = b => (clock ?? ctx.currentTime) + (b - R.beat) * spb(), when = b => Math.max(ctx.currentTime, due(b));
  const stopAll = (sec = 0.05) => { for (const s of live) { try { const t = ctx.currentTime; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, sec / 3); s.n.stop(t + sec * 2); } catch (e) { /* уже кончилось */ } } live = []; };
  const playBuf = (buf, b0, from, kind) => { const t = when(b0), late = Math.max(0, t - due(b0)); if (from + late >= buf.duration) return null; const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buf; n.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.012); n.start(t, from + late); const s = { n, g, kind, b0, from }; live.push(s); n.onended = () => { live = live.filter(q => q !== s); }; return s; };
  const click = q => { const at = when(q.b) - ctx.currentTime; if (q.k === 'crack') { snap(ctx.currentTime + at, 0.16 + 0.2 * q.v, 1.25 - 0.4 * q.v, out); tone(170, 92, 0.07, 0.05 * q.v, at); } else { const v = q.v * (q.g || 1), hi = q.v > 0.9; tone(hi ? 1180 : 880, hi ? 1120 : 840, 0.035, 0.1 * v, at); burst('bandpass', 2100, 3, [[0.002, 0.09 * v], [0.03, 0]], at); } };
  const first = h.Q.get('at') !== null && h.Q.get('at') !== '' && Number.isFinite(+h.Q.get('at')) ? +h.Q.get('at') : BEATS[id].at, fileAt = b => (first ?? LEAD * spb()) + (b - LEAD) * spb();            // секунда файла на доле b
  // то же с тактами, что прождали молчащего; звучит ли музыка на этой доле — набросок короче песни, и начаться может не с первой доли
  const inFile = b => fileAt(b - BAR * waits.filter(w => w < b + 1e-6).length), playing = b => { const f = R.music ? inFile(b) : -1; return f > -0.02 && f < R.music.duration - 0.05; };
  const cue = b => { const f = R.music ? inFile(b) : 0; R.start = !R.music || f >= R.music.duration ? null : { b0: f < 0 ? b - f / spb() : b, from: Math.max(0, f) }; };
  function sounds() {
    const to = R.beat + AHEAD / spb(), from = sent; sent = Math.max(sent, to); const list = soundsIn(R.P, from, to, count !== '0').filter(q => !playing(q.b) || (count === '1' && q.k === 'tick')).map(q => (q.k === 'tick' && q.b >= LEAD && !playing(q.b) ? { ...q, g: 0.5 } : q)); for (const q of list) R.heard.push([+q.b.toFixed(3), q.k, q.v * (q.g || 1)]); if (!ready() || !ctx || ctx.state !== 'running') return; for (const q of list) click(q);
    // голос: часть выбрана — её файл встаёт на такт раньше первой строки
    for (const v of voicesOf(R.P)) { const key = v.key + '@' + v.at; if (R.sung.has(key) || !R.voices.has(v.key) || R.beat < v.at - BAR - AHEAD / spb() - EARLY) continue; R.sung.set(key, { from: v.at - BAR, till: v.at - BAR + R.voices.get(v.key).duration / spb() }); playBuf(R.voices.get(v.key), v.at - BAR, 0, 'voice'); }
    // молчащий молчит — музыка ждёт вместе с ним: последний пустой такт идёт по кругу
    for (; holdN < waits.length; holdN++) { const at = waits[holdN]; if (!R.music) continue; const old = live.filter(s => s.kind === 'music' && !s.cut); for (const s of old) { const t = when(at); s.cut = true; s.g.gain.setValueAtTime(0.9, Math.max(ctx.currentTime, t - 0.006)); s.g.gain.linearRampToValueAtTime(0, t + 0.006); s.n.stop(t + 0.02); } playBuf(R.music, at, inFile(at), 'music'); }
  }
  const voiced = q => { for (const v of (R.sung || new Map()).values()) if (q.at + 0.5 > v.from && q.at + 1 < v.till) return true; return false; };

  // ── начало ──
  function seat() { const S = h.S(), o = h.at(); if (!o) return; if (stands) { S.seated = false; S.wake = null; S.x = o.x + HERE.x; S.y = o.y2(HERE.z); S.yaw = HERE.yaw; S.pitch = HERE.pitch; S.vx = S.vz = 0; S.camY = h.foot(S.x, S.y) + 21; } else { h.sit({ x: o.x + SEAT.at[0], y: o.y2(SEAT.at[1]), yaw: SEAT.yaw, pitch: SEAT.PITCH }); S.camY = h.foot(S.x, S.y) + 17; } head = { yaw: S.yaw, pitch: S.pitch, was: [S.yaw, S.pitch], still: 0 }; }
  const wipe = () => { for (const e of lines.values()) e.el.remove(); lines.clear(); }, tickNow = () => (ctx && ctx.state === 'running' ? ctx.currentTime : null);
  function begin() {
    if (ctx) stopAll(); R.P = makePlay(song, id, { asis }); R.beat = -1.5 * meterOf(id).rate; R.took = R.nudge = null; R.sung = new Map(); R.heard = []; waits = []; holdN = 0; sent = -10; R.on = true; R.runs++; st = 'run'; was = null; bad = ''; wipe(); seat(); cue(0); clock = tickNow(); title();
    // вступление длиннее двух тактов — целиком: файл идёт с нуля, сцена ждёт своей доли
    if (R.music && inFile(0) > 0.02) { R.start = { b0: -inFile(0) / spb(), from: 0 }; R.beat = Math.min(R.beat, R.start.b0 - 0.3 / spb()); }
  }
  // к части песни: за такт до неё. Вверх — к началу той, что поётся (нажал, пока она не началась, — предыдущей), вниз — следующей. Что решалось позже, решится заново; музыка — туда же в файле
  function part(d) {
    const L = R.P.parts.filter(s => s.n), q = d < 0 ? L.filter(s => s.at <= R.beat).pop() : L.find(s => s.at - BAR > R.beat + 0.01); if (!q) { if (d < 0) begin(); return; }
    const b = q.at - BAR; if (ctx) stopAll(); if (b < R.beat) { backTo(R.P, b); if (R.took !== null) R.took = id === 'tag' && !R.P.parts.find(s => s.pick === 'deed').set ? null : Math.min(R.took, b - 9); }          /* вернулся раньше, чем снял, — пальто на крючке */ R.nudge = null; waits = waits.filter(w => w < b); holdN = waits.length; for (const [k, v] of R.sung) if (v.till > b) R.sung.delete(k); R.beat = sent = b; was = null; wipe(); cue(b); clock = tickNow();
  }
  function tempo(d) { if (R.music) return; R.bpm = cl(R.bpm + d, BPM.MIN, BPM.MAX); sent = Math.max(sent, R.beat); title(); try { const u = new URL(location.href); u.searchParams.set('bpm', R.bpm); history.replaceState(history.state, '', u.href); } catch (e) { /* адрес не меняется — темп всё равно новый */ } }
  // клавиши: раньше мира — стрелки поворачивали бы взгляд
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('keydown', e => { if (!R.on || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (c === 'Space') { if (!e.repeat) begin(); } else if (c === 'ArrowUp' || c === 'ArrowDown') { if (!e.repeat) part(c === 'ArrowUp' ? -1 : 1); } else if (c === 'ArrowLeft') tempo(-1); else if (c === 'ArrowRight') tempo(1); else if (c === 'KeyF' && take()) { /* снял или качнул номерок */ } else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
  // на телефоне клавиш нет: два касания подряд — с начала, одно у гардероба — то же, что F
  let tap = null; if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, n: tap && e.timeStamp - tap.t < 380 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 60 ? tap.n + 1 : 1 }; }, true);
    window.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || !tap || tap.id !== e.pointerId || !R.on || e.timeStamp - tap.t > 380 || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 14) return; if (tap.n === 2) begin(); else if (stands) take(); }, true); }
  // взять пальто: рядом с прилавком и пока песня о нём не договорена. «Номерок» отдаёт его, когда спел «Оно подождёт» и ждёт; раньше и позже F только качает номерок: можно, но не сейчас
  function take() {
    const S = h.S(), o = h.at(); if (R.took !== null || !o || R.beat > R.P.over || Math.hypot(S.x - o.x - COAT.x, (S.y - o.y2(COAT.z)) * h.ZS) > 46) return false;
    if (id === 'tag') { const end = R.P.parts.find(s => s.pick === 'deed'), q = linesOf(R.P).filter(z => R.P.parts[z.part].at < end.at).pop(); if (end.set || R.beat < q.at + q.syl[q.syl.length - 1].b) { R.nudge = R.beat; return true; } } R.took = R.beat; return true;
  }
  // что гость сделал: сидит, пошёл к сцене, ушёл. Шагнул назад от скамьи — уходит; встал и стоит у неё — решает, куда повёрнут. У гардероба — отошёл от него, значит, ушёл
  const deedNow = e => { const S = h.S(); if (id === 'tag') return R.took !== null ? 'took' : ''; if (stands) return Math.hypot(e[0] - HERE.x, e[2] - HERE.z) > 24 ? 'left' : 'sat'; if (S.seated) return 'sat'; const d = Math.hypot(e[0], e[2] - TH.Z), back = e[0] * Math.cos(SEAT.A) - (e[2] - TH.Z) * Math.sin(SEAT.A) - SEAT.R; if (d < SEAT.R - 3) return 'came'; if (back > 1 || d > SEAT.R + 16 || e[2] > TH.Z + 40) return 'left'; return -Math.sin(S.yaw) * (0 - e[0]) + Math.cos(S.yaw) * (TH.Z - e[2]) > 0 ? 'came' : 'left'; };

  // ── ход ── e — глаз в осях театра
  R.step = (dt, e) => {
    const S = h.S(); if (S.held || S.busy) return; if (st === 'wait') { st = 'load'; load = loadAll(); load.then(() => { st = 'go'; }, () => { st = 'go'; }); seat(); return; } if (st === 'load') return; if (st === 'go') { begin(); return; }
    // часы: звук ведёт, пока идёт; без него — шаг мира. Картинке — поправка на то, что звук слышен не сразу
    const a = ready() && ctx && ctx.state === 'running' ? ctx.currentTime : null; if (a === null && was !== null && live.length) return;      // вкладку спрятали, звук уснул посреди файла — ждём его: слова без него ушли бы вперёд или отстали
    const d = a !== null && was !== null ? a - was : Math.min(dt, 2), silent = clock === null; was = clock = a; if (silent && a !== null && R.file) title(); lag = a !== null ? (ctx.outputLatency || ctx.baseLatency || 0) : 0; R.beat += Math.max(0, d) / spb(); if (d > 1) sent = Math.max(sent, R.beat - 0.1);
    if (R.start && a !== null && R.beat > R.start.b0 - AHEAD / spb()) { playBuf(R.music, R.start.b0, R.start.from, 'music'); R.start = null; }
    head.still = S.yaw === head.was[0] && S.pitch === head.was[1] ? head.still + dt : 0; head.was = [S.yaw, S.pitch]; if (head.still > HEAD.STARE) Object.assign(head, { yaw: S.yaw, pitch: S.pitch });
    const L = h.now.look, n = R.P.log.length; stepPlay(R.P, R.beat + EARLY * meterOf(id).rate, { id: L.id, side: L.side, near: L.near, deed: deedNow(e), coat: R.took !== null }); for (const q of R.P.log.slice(n)) if (q[0] === 'ждёт') waits.push(q[2]);
    sounds();
  };
  const seen = () => R.beat - lag / spb();
  // гость повернул голову — фонарь у того, на кого он смотрит; не трогает мышь — у того, кто поёт (у музыканта руки на инструменте). В «Ещё горит», как она напечатана, — всегда у поющего: строки там от разных голосов
  R.led = () => !asis && Math.hypot(Math.atan2(Math.sin(head.was[0] - head.yaw), Math.cos(head.was[0] - head.yaw)), head.was[1] - head.pitch) > HEAD.TURN;
  // у кого слово — или будет через миг: рука с фонарём приходит раньше голоса. Суфлёр поёт о другом — свет на том, о ком; на «Паузе» остаётся, где был
  R.singer = () => { const q = R.P && voiceAt(R.P, seen(), spb()); if (!q) return null; if (q.who !== 'cue') return q.who; if (id === 'tag') return 'coat'; if (q.k === 'end' && R.Q && R.Q.seek) return R.Q.seek; const about = linesOf(R.P).filter(z => (z.k === 'part' || z.k === 'again') && z.at <= q.at).pop(); return about ? CAST[about.i] : null; };
  R.frame = tk => {
    const b = seen(), F = songFrame(R.P, Math.min(b, R.P.len), tk); F.sings = R.singer(); if (kindOf(id) === 'burns' && b > R.P.over) F.dim = Math.max(F.dim || 0, 0.9 * sm((b - R.P.over - 2.5) / 5));                                // песня кончилась: шторка закрывается не спеша
    if (R.took !== null) { const S = h.S(), o = h.at(), u = (b - R.took) * spb() / 1.5; F.coat.gone = cl(u); if (o) F.coat.fly = [S.x - o.x, S.camY - o.y - 6, (S.y - o.z) * h.ZS]; F.coat.tag += 0.9 * Math.sin(u * 7) * Math.exp(-Math.max(0, u) * 0.9); F.acts.push('coat'); if (u > 0.9) F.worn = sm((u - 0.9) / 0.7); }
    if (R.nudge !== null) { const u = (b - R.nudge) * spb(); if (u > 0 && u < 3) { F.coat.tag += 0.75 * Math.sin(u * 7) * Math.exp(-u * 1.4); F.acts.push('coat'); } }
    R.Q = F; return F;
  };

  // ── СЛОВА ── строка — над тем, кто поёт, выше всех голов: лиц и рук не закрывает, держится в кадре целиком и не отстаёт от поворота. Рядов два, оба стоят на месте (play.js seats): поётся светлая, бледная — следующая. Под словами — ночь: за сценой дома, и на их линиях буква терялась бы
  const spot = (p, F) => { const o = h.at3(), d = [p[0] + o[0] - F.eye[0], p[1] + o[1] - F.eye[1], p[2] + o[2] - F.eye[2]], dot = a => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], z = dot(F.fwd), x = dot(F.right); return z < 4 ? (x < 0 ? -9 : 9) : x / z / F.tanX; };
  const tremble = (seed, t) => { if (h.calm) return [0, 0]; const k = Math.floor(t * 7), r = hh(k, seed, 3); return r < 0.66 ? [0, 0] : [hh(k, seed, 5) < 0.5 ? -1 : 1, hh(k, seed, 7) < 0.5 ? -1 : 0]; };
  // припев «Номерка» во второй раз: в первом слове было на две буквы больше — они и отпадают, выходит просьба
  const lost = q => { if (id !== 'tag' || !q.far || q.line) return null; const was1 = R.P.parts.find(s => s.far); if (!was1 || was1 === R.P.parts[q.part]) return null; const a = linesOf(R.P).find(z => z.part === R.P.parts.indexOf(was1) && z.line === q.line), w = L => L.syl.map(s => s.t).join('').split(' ')[0], x = w(a), y = w(q); return x !== y && x.startsWith(y) ? { rest: x.slice(y.length), at: y.length } : null; };
  function lineEl(q, P0) {
    const el = document.createElement('div'); el.className = 'ln'; const dbl = document.createElement('div'); dbl.className = 'dbl'; const off = lost(q); let n = 0, fall = null;
    const S = q.syl.map(s => { const i = document.createElement('span'); if (s.hit) i.className = 'hit'; if (off && n < off.at && n + s.t.length >= off.at) { const cut = off.at - n, a = document.createElement('b'), c = document.createElement('b'); a.textContent = s.t.slice(0, cut); c.textContent = s.t.slice(cut); a.style.fontWeight = c.style.fontWeight = 'inherit'; fall = document.createElement('i'); fall.textContent = off.rest; i.append(a, fall, c); } else i.textContent = s.t; n += s.t.length; return i; });
    dbl.textContent = off ? '' : q.syl.map(s => s.t).join(''); el.append(dbl, ...S); host.append(el); return { el, S, dbl, q, fall, x: null, seed: q.part * 31 + q.line * 7 + 3, w: el.offsetWidth / P0.clientWidth, h: el.offsetHeight / P0.clientHeight };
  }
  function words(F) {
    const P0 = document.getElementById('p3'); if (!host) { host = document.createElement('div'); host.id = 'p3sing'; if (h.calm) host.className = 'calm'; host.setAttribute('aria-hidden', 'true'); const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); P0.append(host); try { document.fonts.load('600 40px Literata', 'Слово'); } catch (e) { /* подождём как есть */ } }
    const b = seen(), N = nowOf(R.P, b), keep = new Set();
    for (const q of N.lines) { if (voiced(q)) continue; keep.add(q.key); let E = lines.get(q.key);
      if (!E && [...lines.values()].some(z => z.q.row === q.row && z.gone !== undefined && (b - z.gone) * spb() < READ.FADE)) continue;          // на этом ряду ещё гаснет прежняя
      if (!E || E.q.text !== q.text || E.gone !== undefined) { const E0 = E; E = lineEl(q, P0); if (E0) { E0.el.remove(); E.x = E0.x === null ? null : E0.x - E0.w / 2 + E.w / 2; } lines.set(q.key, E); } else E.q = q;
      { const now = b >= q.at + q.syl[0].b - 0.3 / spb(); if (now !== !!E.now) { E.now = now; E.el.classList.toggle('now', now); } }
      q.syl.forEach((s, i) => { const on = b >= q.at + s.b - 0.02; if (on !== !!E.S[i].on) { E.S[i].on = on; E.S[i].classList.toggle('on', on); } }); if (E.fall) { const go = b > q.at + q.syl[1].b + 2.5; if (go !== !!E.fall.on) { E.fall.on = go; E.fall.classList.toggle('go', go); } }
      if ((E.n = (E.n || 0) + 1) % 8 === 0) { E.w = E.el.offsetWidth / P0.clientWidth; E.h = E.el.offsetHeight / P0.clientHeight; }          // гарнитура догрузилась, окно растянули — ширина другая
      const sx = spot(MOUTH(q.who), F), hw = E.w / 2, X = hw > 0.5 ? 0.5 : cl(0.5 + sx * 0.5, hw, 1 - hw), Y = (stands ? 0.1 : 0.15) + q.row * E.h * 0.86; if (E.x === null) E.x = X; E.x += (X - E.x) * 0.25;
      E.el.style.transform = `translate(${((E.x - hw) * P0.clientWidth).toFixed(1)}px, ${((Y - E.h / 2) * P0.clientHeight).toFixed(1)}px)`; const [jx, jy] = tremble(E.seed, b); E.dbl.style.transform = `translate(${2 + jx}px, ${-1 + jy}px)`; }
    for (const [key, E] of lines) if (!keep.has(key)) { if (E.gone === undefined) { E.gone = b; E.el.classList.add('out'); } else if (b - E.gone > 1 || b < E.gone) { E.el.remove(); lines.delete(key); } }
  }

  // ── ДЕВЯТЬ ОГНЕЙ ── дальше сцены, дугой: у каждого кто-то сидит один, спиной или боком — как застали. Разгорается по одному на такт
  const fireAt = i => { const [a, d] = FAR_FIRES[i], y = SEAT.yaw + a, o = h.at(), x = SEAT.at[0] - Math.sin(y) * d, z = SEAT.at[1] + Math.cos(y) * d; return [x, h.foot(o.x + x, o.y2(z)) - o.y, z]; };
  function farFires(tk, n) {
    const m = fMesh.clear(), o = h.at3(); if (!fires) fires = FAR_FIRES.map((_, i) => fireAt(i)); m.move(o[0], o[1], o[2]);
    for (let i = 0; i < 9; i++) { const k = sm(n - i); if (k <= 0.02) continue; const [x, y, z] = fires[i], d = FAR_FIRES[i][1], big = 0.85 + d * 0.0016, t = tk * 0.05 + i * 2.3, side = i % 3 === 0 ? -1 : 1; m.push().move(x, y, z).rotY(SEAT.yaw + FAR_FIRES[i][0] + Math.PI + 0.5 * (hh(i, 3, 3) - 0.5)).scale(big);
      const r = 15 * k, id0 = m.id(); m.poly(Array.from({ length: 12 }, (_, q) => { const a = -q / 12 * TAU, e = 0.8 + 0.4 * hh(q, i, 7); return [Math.cos(a) * r * e, 0.25, Math.sin(a) * r * e]; }), { tone: 0, code: C.GROUND, emis: 0.3 * k, id: 0 }); m.box(-2.6, 0, -0.5, 2.6, 0.9, 0.5, { ...SOOT, id: id0 });
      for (const [dx, H, w, ink] of [[-0.9, 5.4, 1.1, FLAME], [0.8, 6.6, 1.3, FLAME], [0, 7.4, 1.5, CANDLE], [-0.3, 4.2, 1.2, CANDLE]]) { const hgt = H * k * (0.86 + 0.14 * Math.sin(t + dx * 3)); m.push().move(dx + 0.3 * Math.sin(t * 0.7 + dx), 0, 0).lathe([[w * 0.5, 0.6], [w, 0.6 + hgt * 0.28], [w * 0.55, 0.6 + hgt * 0.62], [0.05, 0.6 + hgt]], 6, { ...ink, emis: 2, smooth: true }).pop(); }
      // сидит: плечи, спина, голова к огню
      m.push().move(side * 9.5, 0, 2.5).rotY(-side * 1.35); const c = { tone: 0.16, code: 0, emis: 0, hatch: 'along' }; m.loft([[0.2, 3.9, 4.6, 1.2], [3.4, 3.6, 3.6, 0.9], [7.0, 3.1, 2.3, 0.2], [10.2, 2.9, 1.9, 0.9], [11.8, 1.4, 1.2, 1.5]].map(([hy, rx, rz, z0]) => Array.from({ length: 9 }, (_, q) => { const a = q / 9 * TAU; return [Math.sin(a) * rx, hy, z0 + Math.cos(a) * rz]; })), c); m.push().move(0, 13.2, 2.2).lathe([[0, -1.9], [1.5, -1.0], [1.75, 0.2], [1.2, 1.5], [0, 1.9]], 8, { smooth: true, ...NIGHT }).pop(); m.pop(); m.pop(); }
    h.R().setModel('play-fires', m.out(), { dynamic: true, shadow: false });
  }
  // пальто на плечах: края ворота — у самого глаза, внизу кадра
  function worn(F, k) {
    const m = cMesh.clear(), D = 3, X = F.tanX * D, Y = F.tanY * D; if (k > 0.01) { m.move(...F.eye).mul([...F.right, ...F.up, -F.fwd[0], -F.fwd[1], -F.fwd[2]]); const up = -(1 - k) * 0.9 * Y; for (const s of [-1, 1]) { const id1 = m.id(), at = (x, y, z = 0) => [s * X * x, up + Y * y, -D + z]; const A = [at(1.06, -1.05), at(0.72, -1.05), at(0.66, -0.72, 0.1), at(0.8, -0.52, 0.05), at(1.06, -0.36)], B = [at(0.72, -1.05, 0.06), at(0.5, -1.05, 0.06), at(0.56, -0.86, 0.12), at(0.66, -0.72, 0.16)]; m.poly(s > 0 ? A.reverse() : A, T(0.14, { id: id1 })); m.poly(s > 0 ? B.reverse() : B, T(0.1, { id: m.id() })); } } h.R().setModel('play-coat', m.out(), { dynamic: true, shadow: false });
  }
  R.draw = F => { if (!R.on || !R.Q) return; const M = h.R().models, here = !!h.at() && h.now.near < 900; if (here) words(F); else wipe(); const tk = h.tk() ?? h.S().t * 60; if (here && R.Q.fires > 0) farFires(tk, R.Q.fires); { const f = M.get('play-fires'); if (f) f.on = here && R.Q.fires > 0; } if (R.Q.worn > 0 || M.get('play-coat')) worn(F, R.Q.worn || 0); };
  R.info = () => ({ id, st, bpm: R.bpm, beat: +R.beat.toFixed(3), len: R.P && R.P.len, over: R.P && R.P.over, log: R.P && R.P.log, heard: R.heard, music: !!R.music, file: R.file, voices: [...R.voices.keys()], took: R.took, shown: [...lines.values()].filter(E => E.gone === undefined).map(E => [E.q.who, E.q.syl.map(s => s.t).join(''), E.S.filter(s => s.on).length]), live: live.map(s => [s.kind, s.b0, +s.from.toFixed(3)]) }); R.begin = begin; R.part = part; R.tempo = tempo; R.take = take; R.skip = b => { R.beat = b; sent = b; }; R.now = () => (clock !== null && ctx ? R.beat + (ctx.currentTime - clock) / spb() : R.beat);
  if (typeof window !== 'undefined') window.__play = R;     // стендам и проверкам: __play.info(), __play.skip(доля)
  return R;
}
export { K };
