// ═══════════════════════════════════════
// ПОСТАНОВКА: ВРЕМЯ И ВЫБОР (weave/THEATER_2027-01-01.md §2–4). Поёт тот, на кого смотришь: меню нет, отвечают поступком (KRZ_2026-11-21.md «меню строк против „отвечают поступком“»).
// Слова — atlas/song.json: сборка кладёт их в страницу (build.js ARDET_PLAY), здесь их не переписывают. Где какой слог — партитура музыкантов (playtime.js): репетиция и направляющая MIDI идут по одному счёту.
// Мера — доля: у «Ещё горит» и «Ремарок» — пунктирная четверть шести восьмых, в такте две; у «Номерка» — четверть вальса, в такте три. Темп один на всех, 52: у вальса на один его удар — две четверти.
//   «Ещё горит» (burns; на ту же мелодию light — «Ещё светло», round — «Ещё кружок», out — «Вышла. Буду») — строка в два такта, третий пустой: вдох. Как напечатана — поют разные голоса, строка за строкой; с &words=look куплет поёт тот, на кого
//                  гость смотрит в последнем пустом такте, а смотрит на молчащего — тот молчит, и музыка ждёт вместе с ним, такт за тактом. У трёх соседних песен голоса свои (SOLO): взгляд их не выбирает и никого не ждёт.
//                  Под каждым «горит» с первого припева — два щелчка; последнее «горит» не поётся: остаются только они.
//   «Ремарки» (cues) — строка в два такта, на втором тень делает то, что спели. О ком из троих петь — взгляд; молчащий всегда последний: слово, которое он забыл, и есть «Пауза» после него. Она всё короче:
//                  четыре такта, три, два, один. Последняя строфа — о госте, и ждёт она до слова «Место». Потом тишина — и новый круг, короче прежнего: по первой строке от каждого.
//   «Номерок» (tag) — строка в два такта вальса, в припеве — в четыре: «хранить» тянется. После «Оно подождёт» музыка ждёт гостя. Взял пальто — суфлёр поёт на ноты «Паузы» другое слово.
// Чистый модуль: ни холста, ни страницы, ни часов — доля приходит снаружи (playreh.js). Проверка — test/play.mjs.
// ═══════════════════════════════════════
import { FOOT as SCORE, unsung } from './playtime.js';

export const PLAYS = { burns: 'Ещё горит', light: 'Ещё светло', round: 'Ещё кружок', out: 'Вышла. Буду', cues: 'Ремарки', tag: 'Номерок' };
const SAME = new Set(['light', 'round', 'out']);           // на ту же мелодию: song.near, каждая со своим id
export const kindOf = id => (SAME.has(id) ? 'burns' : id);
export const BPM = { AIM: 52, MIN: 30, MAX: 90 };
// bar — долей в такте, per — делений партитуры в доле, rate — долей на удар темпа, out — сколько долей стоит сцена после последнего слова; prog — во сколько раз больше то же число в программе музыканта: она считает четвертями
export const METER = { burns: { bar: 2, per: 3, rate: 1, out: 8, prog: 1.5 }, cues: { bar: 2, per: 3, rate: 1, out: 8, prog: 1.5 }, tag: { bar: 3, per: 1, rate: 2, out: 6, prog: 2 } }, meterOf = id => METER[kindOf(id)];
// 52 здесь — 78 в программе, у вальса — 104. В адресе у «Номерка» число больше 90 — из программы
export const inProgram = (id, bpm) => String(Math.round(bpm * meterOf(id).prog * 10) / 10).replace('.', ','), bpmFrom = (id, v, was) => { const n = +v || was; return Math.max(BPM.MIN, Math.min(BPM.MAX, id === 'tag' && n > BPM.MAX ? n / meterOf(id).prog : n)); };
export const secOf = (id, bpm) => 60 / bpm / meterOf(id).rate;           // секунд в доле
export const CAST = ['sit', 'burn', 'laugh', 'mute'];          // кто остался, кто ушёл, кто ведёт учёт — голоса song.json по порядку; четвёртый молчит
// кто поёт куплеты трёх соседних песен: [как зовётся файл голоса, чей голос]. «Ещё светло» — человек с фонарём; «Ещё кружок» — все, строка за строкой, начиная с того, кто остаётся; «Вышла. Буду» — кто ушёл
export const SOLO = { light: ['lamp', 0], round: ['verse', 0], out: ['burn', 1] };
const VOWEL = /[аеёиоуыэюяАЕЁИОУЫЭЮЯ]/, HIT = '\u0301';
export const bare = s => s.replace(/\u0301/g, '');

// ── СЛОГИ ── строка — на куски по слогу: { t — буквы без знака, hit — ударный }. Склеенные подряд куски дают ту же строку. «й», «ь», «ъ» — к прежнему слогу, последняя согласная — к следующему
export function syllables(line) {
  const ch = Array.from(line), at = []; ch.forEach((c, i) => { if (VOWEL.test(c)) at.push(i); }); const out = []; let from = 0;
  at.forEach((v, k) => {
    let to; const hit = ch[v + 1] === HIT; if (k === at.length - 1) to = ch.length; else {
      const a = v + (hit ? 2 : 1), b = at[k + 1], mid = ch.slice(a, b), gap = mid.map((c, i) => (/[^а-яё]/i.test(c) ? i : -1)).filter(i => i >= 0); let cut;
      if (gap.length) cut = gap[gap.length - 1] + 1; else { const soft = mid.map((c, i) => (/[йьъ]/.test(c) ? i : -1)).filter(i => i >= 0); cut = soft.length ? soft[soft.length - 1] + 1 : mid.length > 1 ? mid.length - 1 : 0; }
      to = a + cut; }
    out.push({ t: bare(ch.slice(from, to).join('')), hit }); from = to; });
  return out;
}
// ── ДОЛИ СТРОКИ ── по партитуре: на какой доле от начала строки каждый слог. far — припев вальса; bars — слово из трёх слогов на столько тактов. Поправили строку, и слогов не столько, сколько мест, — лягут поровну
export function timesOf(id, n, { far = false, bars = 0 } = {}) {
  const { bar, per } = meterOf(id), F = SCORE[kindOf(id)], at = bars ? (bars > 1 ? [0, bar / 2, bar] : [0, bar / 3, bar * 2 / 3]).map(v => v * per) : far && F.far ? F.far() : F.at(n);
  const fit = at.length === n ? at : Array.from({ length: n }, (_, i) => at[0] + (at[at.length - 1] - at[0]) * i / Math.max(1, n - 1)); return fit.map(v => v / per);
}
export const lenOf = (id, { far = false, bars = 0 } = {}) => { const { bar, per } = meterOf(id), F = SCORE[kindOf(id)]; return bars ? bars * bar : (far && F.farLen ? F.farLen : F.len) / per; };

// ── ПЛАН ── части по порядку. n — строк, len — долей в строке, beats — долей всего; pick — что решает взгляд или дело, lead — за сколько долей до начала части (меньше нуля — уже внутри неё; у «Номерка» — перед самым затактом: ждут до последнего)
const last1 = S => S.verses.length - 1;
export const songOf = (song, id) => (SAME.has(id) ? (song.near || []).find(z => z.id === id) : kindOf(id) === 'burns' ? song : (song.more || []).find(z => z.n === PLAYS[id])) || null;
export function planOf(song, id) {
  const S = songOf(song, id), { bar, out } = meterOf(id), L = lenOf(id), P = [{ k: 'intro', beats: 2 * bar }], put = o => P.push({ len: L, ...o }); if (!S) return [];
  if (kindOf(id) === 'burns') { S.verses.forEach((q, v) => { if (v === last1(S)) put({ k: 'bridge', n: S.bridge.length }); put({ k: 'verse', v, n: (q.lines || q).length, ...(SOLO[id] ? { who: SOLO[id][1] } : { pick: 'voice', lead: bar }) }); put({ k: 'refrain', v, n: S.refrains[v].length }); }); put({ k: 'end', n: 1, pick: id === 'burns' ? 'end' : 'feet', lead: bar }); }
  else if (id === 'cues') { S.parts.forEach((z, i) => { const mute = i === S.parts.length - 1, bars = S.parts.length - i; put(mute ? { k: 'part', i, n: z[1].length, part: i } : { k: 'part', i, n: z[1].length, pick: 'part', lead: bar }); put({ k: 'pause', i, n: 1, bars, len: lenOf(id, { bars }), text: S.between }); });
    put({ k: 'last', n: S.last[1].length, pick: 'swap', lead: bar }); put({ k: 'end', n: 2, pick: 'deed', lead: -0.6 }); }
  else { S.parts.forEach((z, i) => { const far = z[0] === 'Припев'; put({ k: 'part', i, n: z[1].length, far, len: lenOf(id, { far }) }); }); put({ k: 'end', n: 2, half: 0 }); P.push({ k: 'wait', beats: 2 * bar }); put({ k: 'end', n: 2, half: 1, pick: 'deed', lead: 0.6 }); put({ k: 'word', n: 1, bars: 4, len: lenOf(id, { bars: 4 }) }); }
  P.push({ k: 'out', beats: out }); if (id === 'cues') { put({ k: 'again', n: S.parts.length }); P.push({ k: 'out', again: true, beats: 6 }); }
  return P.map(s => ({ ...s, beats: s.beats ?? s.n * s.len }));
}
// слово в кавычках у названия конца: «взял пальто — и суфлёр … поёт на ноты «Паузы»: «…»» — последнее и поётся
const wordIn = s => { const m = [...bare(s).matchAll(/«([^»]+)»/g)]; return m.length ? m[m.length - 1][1] : ''; };
// строка из запаса, помеченная «если гость забрал пальто из гардероба»: конец перехода — о нём
const ownCoat = song => { const q = (song.spare || []).find(z => /если гость забрал пальто/.test(z[1] || '')); return q ? q[0] : null; };
// слова части, как она выбрана: строки и кто поёт каждую
function wordsOf(P, s) {
  // «Ещё светло» поёт человек с фонарём; «Ещё кружок» — все, по строке, а припев пополам: «ещё» — кто остаётся, «пора» — кто уводит; в «Вышла. Буду» припев — из окошка гардероба
  const { song, id } = P, S = songOf(song, id), who = s.who, by = (j = 0) => (id === 'light' ? 'lamp' : CAST[id === 'round' ? (who + j) % 3 : who]), desk = j => (id === 'out' ? 'coat' : by(j));
  if (s.k === 'verse') return s.mix ? S.verses[s.v].lines.map((L, j) => [L[s.mix[j]], CAST[s.mix[j]]]) : id === 'burns' ? S.verses[s.v].lines.map(L => [L[who], CAST[who]]) : S.verses[s.v].map((t, j) => [t, by(j)]);
  if (s.k === 'refrain') return S.refrains[s.v].map((t, j) => [t, desk(j)]); if (s.k === 'bridge') return S.bridge.map((t, j) => [id === 'burns' && s.coat && j === S.bridge.length - 1 && ownCoat(song) || t, by(j)]);
  if (kindOf(id) === 'burns' && s.k === 'end') return [[S.ends[s.end], id === 'burns' && s.end === 2 ? 'laugh' : id === 'round' ? 'sit' : desk(3)]];
  const T = id === 'tag' ? 'coat' : 'cue', say = L => L.map(t => [t, T]); if (s.k === 'part') return say(S.parts[id === 'cues' ? s.part : s.i][1]); if (s.k === 'pause') return [[s.text, 'cue']]; if (s.k === 'again') return S.parts.map(z => [z[1][0], 'cue']);
  if (s.k === 'last') return say(s.end === 3 ? S.ends[3][1].slice(0, 2) : S.last[1]); if (s.k === 'word') return [[wordIn(S.ends[s.end ?? 1][0]), 'cue']];
  if (s.k === 'end') return say(id === 'tag' ? S.ends[s.end ?? 0][1].slice(s.half * 2, s.half * 2 + 2) : s.end === 3 ? S.ends[3][1].slice(2) : S.ends[s.end][1]); return [];
}

// ── ХОД ── часть за частью. at — доля, с которой часть началась (её сдвигает ожидание молчащего), set — выбрана ли; ver растёт, когда что-то решилось
// asis — «Ещё горит» так, как напечатана в атласе (song.first, song.end): строки куплета идут от разных голосов и друг другу не отвечают. На этот текст пишут музыку; без asis куплет поёт тот, на кого смотришь.
// Собрал в атласе свою — asis: { v: три четвёрки голосов, e: конец }, в адресе — words=0212-2110-2220-0 (wordsCode, там же)
export const wordsCode = (v, e = 0) => [...v.map(L => L.join('')), e].join('-');
export function wordsFrom(s, song) { if (s === 'look') return false; const q = /^([0-9]{4})-?([0-9]{4})-?([0-9]{4})(?:-?([0-9]))?$/.exec(s || ''); if (!q) return true; const v = q.slice(1, 4).map(L => [...L].map(Number)), e = q[4] === undefined ? song.end || 0 : +q[4]; return v.every((L, i) => L.every((k, j) => song.verses[i] && song.verses[i].lines[j][k] !== undefined)) && song.ends[e] !== undefined ? { v, e } : true; }
export function makePlay(song, id, { asis = false } = {}) {
  const P = { id, song, bar: meterOf(id).bar, out: meterOf(id).out, parts: planOf(song, id).map(s => ({ ...s, at: null, set: !s.pick })), waits: 0, done: new Set([CAST.length - 1]), voice: 0, log: [], ver: 0, was: null, away: false, took: false }; let at = 0;
  for (const s of P.parts) { s.at = at; at += s.beats; } P.len = at; P.over = P.parts.find(s => s.k === 'out').at;
  if (asis && id === 'burns' && song.first) { const own = asis === true ? { v: song.first, e: song.end || 0 } : asis; let who = 0; for (const s of P.parts) { if (s.k === 'verse') { s.mix = own.v[s.v]; who = s.mix[s.mix.length - 1]; Object.assign(s, { who, set: true, fixed: true }); } else if (s.k === 'end') Object.assign(s, { who, set: true, fixed: true, end: own.e }); } }
  return P;
}
const shift = (P, i, d) => { P.ver++; for (let j = i; j < P.parts.length; j++) P.parts[j].at += d; P.len += d; P.over += d; };
// look: { id — на кого смотрит (или null), side — в чьей стороне голова (из поющих), deed — дело гостя: 'sat' | 'came' | 'left' | 'took' | '', coat — на нём ли то самое пальто }
export function stepPlay(P, beat, look) {
  if (P.id === 'tag' && P.took !== (look.deed === 'took')) { P.took = !P.took; P.ver++; }
  for (let i = 0; i < P.parts.length; i++) {
    const s = P.parts[i]; if (s.at - (s.lead ?? P.bar) > beat) break;                 // до решения ещё не дошло
    if (s.set) { carry(P, s, look); continue; }
    if (s.pick === 'voice') {
      if (look.id === 'mute') { P.log.push(['ждёт', s.v, s.at]); shift(P, i, P.bar); P.waits++; i--; continue; }      // он молчит, и музыка ждёт вместе с ним
      const who = CAST.indexOf(look.id) >= 0 && look.id !== 'mute' ? CAST.indexOf(look.id) : Math.max(0, CAST.indexOf(look.side)); s.who = Math.min(2, who); P.log.push(['куплет', s.v, CAST[s.who]]);
    } else if (s.pick === 'end') { s.end = look.id === 'mute' ? 0 : look.id === 'laugh' ? 2 : 1; s.who = look.id === 'sit' || look.id === 'burn' ? CAST.indexOf(look.id) : P.voice; P.log.push(['конец', s.end]); }
    else if (s.pick === 'feet') { const left = look.deed === 'left'; s.end = left ? (P.id === 'light' && P.away ? 2 : 1) : P.id !== 'light' && look.coat ? 2 : 0; s.who = P.voice; P.log.push(['конец', s.end]); }
    else if (s.pick === 'part') { const left = CAST.map((_, k) => k).filter(k => !P.done.has(k)), want = [look.id, look.side, ...(look.near || [])].map(q => CAST.indexOf(q)).find(k => left.includes(k)); s.part = want ?? left[0]; P.done.add(s.part); P.log.push(['строфа', s.part]); }
    else if (s.pick === 'swap') { const all = look.deed === 'sat' && look.coat && songOf(P.song, P.id).ends.length > 3; if (all) { s.end = 3; Object.assign(P.parts[i + 1], { end: 3, set: true }); P.log.push(['конец', 3]); } }
    else if (s.pick === 'deed') { s.end = P.id === 'tag' ? (look.deed === 'took' ? 0 : 1) : look.deed === 'came' ? 1 : look.deed === 'left' ? 2 : 0; P.log.push(['конец', s.end]); const w = P.parts[i + 1]; if (w && w.k === 'word') w.end = s.end; }
    s.set = true; P.ver++; carry(P, s, look);
  }
  return P;
}
function carry(P, s, look) { if (s.k === 'verse') P.voice = s.who; else if (s.who === undefined && (s.k === 'refrain' || s.k === 'bridge')) { s.who = P.voice; if (s.k === 'bridge') { s.coat = !!look.coat; P.away = look.deed === 'left'; } P.ver++; } }
// вернулись к доле b: что решалось позже неё, решится заново
export function backTo(P, b) {
  P.done = new Set([CAST.length - 1]); P.voice = 0; P.ver++;
  P.parts.forEach((s, i) => { const later = s.at - (s.lead ?? P.bar) > b && !s.fixed, w = P.parts[i + 1]; if (later && s.pick) { s.set = false; for (const k of ['who', 'end', 'part']) delete s[k]; if (w && w.k === 'word') delete w.end; } else if (later && (s.k === 'refrain' || s.k === 'bridge')) { delete s.who; delete s.coat; }
    if (s.k === 'verse' && s.who !== undefined) P.voice = s.who; if (s.pick === 'part' && s.set) P.done.add(s.part); });
}

// ── ЧТО СЕЙЧАС ── строка, у кого она, слоги с долями. Поющий читает наперёд: следующая строка ждёт бледной — AHEAD секунд до первого слога; спетая держится STAY секунд и гаснет за FADE
// Рядов два, и они стоят на месте; строки садятся по очереди — верхний, нижний, верхний. Поётся светлая, бледная — следующая. У строки на два голоса первая половина сверху, вторая снизу. Ряд ещё не освободился — новая строка ждёт: друг на друга не ложатся никогда
export const READ = { AHEAD: 2.6, STAY: 1.05, FADE: 0.35 };
const cutLast = L => { let k = L.length - 1; while (k > 0 && !/\s$/.test(L[k - 1].t)) k--; return L.slice(0, k).map((q, i, M) => (i === M.length - 1 ? { ...q, t: q.t.trimEnd() } : q)); };                    // без последнего слова: «горит» в конце не поют
// «Ремарки», последняя строфа: гость ещё не решил — стоит одно слово, общее всем концам
const openOf = (P, s) => { if (s.k !== 'end' || P.id !== 'cues') return null; const E = songOf(P.song, P.id).ends.slice(0, 3).map(z => z[1][0]), w = /^[^.]+\./.exec(E[0]); return w && E.every(t => t.startsWith(w[0])) ? w[0] : null; };
// строка на два голоса: в конце «Ещё горит» — от двери, отвечает тот, кто пел; в «Вышла. Буду» спрашивает гость, отвечает окошко; в «Ещё кружок» — кто остаётся и кто уводит
function splitOf(id, s, text, who) {
  const ask = /^(— [^—]+\?)\s*(—.+)$/.exec(text); if (id === 'burns') return ask && s.k === 'end' ? { two: ask, a: 'mute', b: who } : null; if (id === 'light') return null;
  if (id === 'out') return ask && s.k === 'refrain' ? { two: ask, a: CAST[s.who], b: 'coat' } : null; if (ask && s.k === 'end') return { two: ask, a: 'burn', b: 'sit' }; const half = s.k === 'refrain' && /^([^.]+\.)\s*(.+)$/.exec(text); return half ? { two: half, a: 'sit', b: 'burn' } : null;
}
// ход не менялся (ver) — строки те же: их спрашивают по нескольку раз за кадр
export function linesOf(P) {
  if (P.was && P.was.ver === P.ver) return P.was.out; const out = [], K = kindOf(P.id); let turn = 0;          // turn — чей черёд садиться: чётный — верхний ряд
  P.parts.forEach((s, i) => { const key = j => i + ':' + j;
    if (P.id === 'tag' && s.pick && !s.set) s = { ...s, set: true, end: P.took ? 0 : 1 };                          // «Номерок»: пока ждут, бледной стоит та строка, которую споют, если всё останется как есть
    if (!s.n) return; if (!s.set) { const t = openOf(P, s); if (t) { const S = syllables(t), T = timesOf(P.id, 6); out.push({ key: key(0), at: s.at, len: s.len, text: t, who: 'cue', part: i, k: s.k, line: 0, row: turn % 2, open: true, cracks: null, next: s.at + s.len, syl: S.map((q, k) => ({ ...q, b: T[k] })) }); } turn += s.n; return; }
    if (K === 'burns' && s.who === undefined) { turn += s.n; return; } const W = wordsOf(P, s);
    W.forEach(([text, who], j) => { const pair = splitOf(P.id, s, text, who), at = s.at + j * s.len, all = syllables(text), n = all.length; if (s.bars && !all.some(q => q.hit)) all[0].hit = true; const T = timesOf(P.id, n, s), two = pair && pair.two;
      const cracks = P.id === 'light' ? ((s.k === 'refrain' && j % 2) || s.k === 'end' ? [[4, 1]] : null) : P.id === 'burns' && (s.k === 'refrain' || s.k === 'end') ? [[T[n - 2], 0.5], [T[n - 1], 1]] : null, timed = (L, from) => L.map((q, k) => ({ ...q, b: T[from + k] })), cut = s.k === 'end' && unsung(P.id, text), last = L => (cut ? cutLast(L) : L);
      const q = { key: key(j), at, len: s.len, text, who, part: i, k: s.k, v: s.v, i: s.k === 'again' ? j : s.part ?? s.i, half: s.half, bars: s.bars, far: s.far, line: j, cracks, next: at + s.len, end: s.end };
      if (!two) { out.push({ ...q, row: turn++ % 2, syl: last(timed(all, 0)) }); return; }
      const A = syllables(two[1]), B = syllables(two[2]); turn += 2 + turn % 2; out.push({ ...q, key: q.key + ':2', row: 0, who: pair.a, syl: timed(A, 0), cracks: null, second: true }, { ...q, row: 1, who: pair.b, syl: last(timed(B, A.length)) });
    }); });
  seats(P, out); P.was = { ver: P.ver, out }; return out;
}
// с какой доли по какую строка на экране. Прежняя на этом ряду ещё не сошла — новая садится, как только он пуст (гаснут секундами, а доли бегут: запас — на самый скорый темп)
function seats(P, out) {
  const r = meterOf(P.id).rate, s = r * BPM.AIM / 60, fade = READ.FADE * r * BPM.MAX / 60, free = [-Infinity, -Infinity];
  for (const q of out) { if (!q.syl.length) continue; q.from = Math.max(q.at + q.syl[0].b - READ.AHEAD * s, free[q.row]); q.till = q.at + q.syl[q.syl.length - 1].b + READ.STAY * s; free[q.row] = q.till + fade; }
}
export function nowOf(P, beat) {
  const s = P.parts.find(q => beat < q.at + q.beats) || P.parts[P.parts.length - 1], L = linesOf(P); return { part: s, lines: L.filter(q => beat >= q.from && beat < q.till), over: beat >= P.len, all: L };
}
// к кому идти фонарю: к тому, чья строка следующая, — за LEAD секунд до первого её слога: рука доходит за секунду и приходит чуть раньше голоса. Но не раньше, чем допел прежний. spb — секунд в доле
export const LEAD = 1.2;
export function voiceAt(P, beat, spb) { let v = null, sung = -Infinity; for (const q of linesOf(P)) { if (!q.syl.length) continue; if (v && Math.max(q.at + q.syl[0].b - LEAD / spb, sung + 0.15 / spb) > beat) break; v = q; sung = q.at + q.syl[q.syl.length - 1].b; } return v; }
// щелчки и счёт между долями a и b: crack — полено (v — слабый, сильный), tick — счёт: доли такта, во втором такте вступления — и восьмые (у вальса доля и так четверть)
export function soundsIn(P, a, b, count = false) {
  const out = [], { bar, per } = meterOf(P.id), put = (t, k, v) => { if (t >= a && t < b) out.push({ b: t, k, v }); }; for (const q of linesOf(P)) if (q.cracks) q.cracks.forEach(([c, v]) => put(q.at + c, 'crack', v));
  for (let t = Math.max(0, Math.ceil(a - 1e-9)); t < b; t++) { const intro = t < 2 * bar; if (t >= P.over || !(count || intro)) continue; put(t, 'tick', t % bar === 0 ? 1 : 0.6); } if (per > 1 && a < 2 * bar) for (let t = bar * per; t < 2 * bar * per; t++) if (t % per) put(t / per, 'tick', 0.28);
  return out.sort((p, q) => p.b - q.b);
}
// где встаёт голос автора: файл на часть — play_<имя>_<кто>_<номер>.mp3. У «Ещё горит» — куплет, припев, переход, конец; у «Ремарок» — строфа о каждом, «Пауза» каждой длины, строфа о госте, конец, новый круг; у «Номерка» — четверостишия пальто и концы (вместе со словом суфлёра)
export function voicesOf(P) {
  const out = []; P.parts.forEach(s => { if (!s.set || !s.n) return; const put = (who, no) => out.push({ key: `${who}_${no}`, at: s.at, beats: s.beats, k: s.k });
    if (kindOf(P.id) === 'burns') { if (s.who === undefined) return; if (s.k === 'verse') put(s.mix ? 'verse' : SOLO[P.id] ? SOLO[P.id][0] : CAST[s.who], s.v + 1); else if (s.k === 'bridge') put('bridge', s.coat && P.id === 'burns' ? 2 : 1); else if (s.k === 'end') put('end', s.end + 1); else put('refrain', s.v + 1); return; }
    if (s.k === 'part') put(P.id === 'cues' ? CAST[s.part] : 'coat', P.id === 'cues' ? 1 : s.i + 1); else if (s.k === 'pause') put('pause', s.i + 1); else if (s.k === 'last') put('last', s.end === 3 ? 2 : 1); else if (s.k === 'again') put('again', 1); else if (s.k === 'end') { if (s.half === 0) put('coat', P.parts.filter(q => q.k === 'part').length + 1); else put('end', s.end + 1); } });
  return out;
}

// ── ВЗГЛЯД ── на кого смотрит гость: угол от середины кадра, делённый на угловую полуширину фигуры. marks — { id: [x, y, z] } — где грудь; ни на кого — id null, side — кто ближе к линии взгляда
export const GAZE = { WIDE: 4.6, TALL: 13, PAD: 0.045 };
export function gazeAt(eye, yaw, pitch, marks) {
  let best = null, bs = 1, near = []; for (const id of Object.keys(marks)) { const p = marks[id], dx = p[0] - eye[0], dy = p[1] - eye[1], dz = p[2] - eye[2], d = Math.hypot(dx, dz) || 1, a = Math.atan2(-dx, dz) - yaw, da = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), de = Math.abs(Math.atan2(dy, d) - pitch), s = Math.hypot(da / (GAZE.WIDE / d + GAZE.PAD), Math.max(0, de - GAZE.TALL / d) / 0.16); near.push([da, id]); if (s < bs) { bs = s; best = id; } }
  near.sort((a, b) => a[0] - b[0]); near = near.map(q => q[1]); return { id: best, side: near.find(q => q !== 'mute' && CAST.includes(q)) || null, near };
}
// рука с фонарём: идёт к цели тремя одинаковыми звеньями — трогается плавно, останавливается без рывка и не проскакивает
export const HAND = { RATE: 7.5 };
export function handTo(h, to, dt, rate = HAND.RATE) { const k = 1 - Math.exp(-rate * Math.max(0, dt)); if (!h.a) { h.a = to.slice(); h.b = to.slice(); h.p = to.slice(); } to.forEach((v, i) => { h.a[i] += (v - h.a[i]) * k; h.b[i] += (h.a[i] - h.b[i]) * k; h.p[i] += (h.b[i] - h.p[i]) * k; }); return h.p; }
export { wordsOf };
