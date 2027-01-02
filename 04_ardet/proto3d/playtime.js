// ═══════════════════════════════════════
// ПАРТИТУРА — когда петь каждый слог песен Театра Теней (atlas/song.json; weave/THEATER_2027-01-01.md, §4 «Советы певца»).
//   Один счёт на всех: по нему идёт репетиция в игре и пишется направляющая для музыкантов (tools/playmidi.mjs). Музыка, сыгранная по направляющей, ляжет на сцену сама.
//   Последнее «горит» «Ещё горит» не поётся (unsung): на своём месте стоит, но молча — под ним два щелчка.
//   Время — в долях: у «Ещё горит» и «Ремарок» доля — восьмая (6/8, пунктирная четверть 52), у «Номерка» — четверть (3/4, 104). Ноль — первая сильная доля первого такта песни; до неё вступление.
//   Чистый модуль: ни экрана, ни часов.
// ═══════════════════════════════════════
const V = /[аеёиоуыэюя]/i, MARK = '\u0301';
export const bare = s => s.replace(/\u0301/g, '');
// строка → слоги: { t — что поётся, hit — удар, end — последний в слове }. Согласные тянутся к следующей гласной, как и поются; «в», «к», «с» липнут к соседу
export function syllables(line) {
  const out = []; let lead = '';
  for (const w of line.split(' ')) {
    if (!V.test(w)) { if (/[а-яё]/i.test(w)) lead += w + ' '; else if (out.length) out.at(-1).t += ' ' + w; else lead += w + ' '; continue; }
    const c = []; for (const ch of w) { if (ch === MARK) c.at(-1).hit = true; else c.push({ ch, hit: false }); }
    const at = c.map((q, i) => (V.test(q.ch) ? i : -1)).filter(i => i >= 0); let from = 0;
    at.forEach((v, k) => { let to = c.length; if (k < at.length - 1) { const next = at[k + 1]; to = v + 1; if (next - to > 1 && /[йрлмн]/i.test(c[to].ch)) to++; while (to < next && /[ьъ]/i.test(c[to].ch)) to++; if (/[ьъ]/i.test(c[to + 1]?.ch || '') && next - to > 2) to += 2; }
      out.push({ t: (k ? '' : lead) + c.slice(from, to).map(q => q.ch).join(''), hit: c[v].hit, end: k === at.length - 1 }); from = to; }); lead = ''; }
  if (lead && out.length) out.at(-1).t += ' ' + lead.trim();
  return out;
}
export const unsung = (name, line) => name === 'burns' && /гори\u0301т$/i.test(line);
// стопа: где стоит каждый слог строки и сколько строка занимает. Ямб «Ещё горит»: чётные слоги — на сильные доли; третий такт пустой, вдох
const iamb = n => Array.from({ length: n }, (_, i) => (i % 2 ? (i - 1) / 2 * 3 : i === 8 ? 11 : i / 2 * 3 - 1));
export const FOOT = {
  burns: { sig: [6, 8], bar: 6, step: 60 / 52 / 3, at: iamb, len: 18, hold: 3 },
  cues: { sig: [6, 8], bar: 6, step: 60 / 52 / 3, at: () => [0, 1, 2, 3, 5, 6], len: 12, hold: 4 },             // точка в строке — после четвёртого слога, там и воздух; на втором такте тень делает то, что спели
  tag: { sig: [3, 4], bar: 3, step: 60 / 104, at: () => [-1, 0, 1, 2, 3], len: 6, hold: 2, far: () => [-1, 0, 7, 8, 9], farLen: 12 },   // far — припев: «хранить» тянется, иначе его не отличить от куплета
};
// три слога одного слова — «Пауза» и, когда пальто взяли, «Занавес»: bars тактов
const word = (w, bars, bar) => ({ line: w, at: bars > 1 ? [0, bar / 2, bar] : [0, bar / 3, bar * 2 / 3], len: bars * bar, hold: bar / 2 });
FOOT.light = FOOT.round = FOOT.out = FOOT.burns;           // «Ещё светло», «Ещё кружок», «Вышла. Буду» — на ту же мелодию
// песня целиком: { step, bar, sig, notes: [{ at, len, t, hit, end, line, part, hush — слово не поётся }], marks: [{ at, n }], lines: [{ at, len, line, part }], total } — в долях. pick — как собран «Ещё горит» ([[…4],[…4],[…4]], концовка), end — какой конец у двух других
export function scoreOf(song, name, { pick = null, end = 0, intro = 2 } = {}) {
  const F = FOOT[name], out = { name, ...F, notes: [], marks: [], lines: [], total: 0, intro: intro * F.bar }; let T = 0;
  const put = (line, at, len, hold, part) => { const S = syllables(line); if (S.length !== at.length) throw new Error(`партитура: «${bare(line)}» — ${S.length} слогов, а мест ${at.length}`); out.lines.push({ at: T, len, line: bare(line), part });
    S.forEach((q, i) => out.notes.push({ at: T + at[i], len: i < S.length - 1 ? Math.min(at[i + 1] - at[i], 6) : hold, ...q, line: bare(line), part })); T += len; };
  const mark = n => out.marks.push({ at: T, n }), stanza = (n, L, far = false) => { mark(n); for (const s of L) put(s, far ? F.far() : F.at(syllables(s).length), far ? F.farLen : F.len, far ? 2 * F.hold : F.hold, n); }, say = (w, bars) => { mark(`${bare(w)}, ${bars} ${bars === 1 ? 'такт' : 'такта'}`); const q = word(w, bars, F.bar); put(q.line, q.at, q.len, q.hold, bare(w)); };
  if (F === FOOT.burns) { const s = name === 'burns' ? song : song.near.find(q => q.id === name), v = pick ? pick.v : song.first, e = name === 'burns' ? (pick ? pick.e : song.end) : end;
    s.verses.forEach((q, i) => { const last = i === s.verses.length - 1; if (last) stanza('Переход', s.bridge); stanza(q.n || `Куплет ${i + 1}`, name === 'burns' ? q.lines.map((L, k) => L[v[i][k]]) : q); stanza(last ? 'Последний припев' : 'Припев', last ? [...s.refrains[i], s.ends[e]] : s.refrains[i]); }); if (unsung(name, s.ends[e])) { const N = out.notes; let k = N.length - 1; do N[k--].hush = true; while (!N[k].end); } }
  else { const q = song.more[name === 'cues' ? 0 : 1];
    if (name === 'cues') { q.parts.forEach(([n, L], i) => { stanza(n, L); say('Па́уза', 4 - i); }); const E = q.ends[end]; stanza('Зритель: ' + E[0].split(':')[0], E[1].length > 2 ? E[1] : [...q.last[1], ...E[1]]); mark('Тишина'); T += 4 * F.bar; }
    else { let k = 0; for (const [n, L] of q.parts) stanza(n || `Куплет ${++k}`, L, n === 'Припев'); const E = q.ends[end], took = end === 0; mark('Последняя строфа'); E[1].forEach((s, i) => { put(s, F.at(5), F.len, F.hold, 'Последняя строфа'); if (i === 1) { mark('Ждём гостя'); T += 2 * F.bar; } }); say(took ? 'За́навес' : 'Па́уза', 4); } }
  out.notes.forEach((n, i) => { const q = out.notes[i + 1]; if (q) n.len = Math.min(n.len, q.at - n.at); }); out.total = T; return out;          // последний слог строки не налезает на затакт следующей
}
// с начала песни прошло t секунд (вступление позади): кто и какую строку поёт, сколько слогов уже спето
export function singing(score, t) { const b = t / score.step; let L = null; for (const q of score.lines) if (b >= q.at - 1 && b < q.at + q.len) L = q; if (!L) return null; const N = score.notes.filter(n => n.line === L.line && n.at >= L.at - 1 && n.at < L.at + L.len); return { ...L, sung: N.filter(n => n.at <= b).length, of: N.length, text: N.map(n => n.t + (n.end ? ' ' : '')).join('').trim() }; }
