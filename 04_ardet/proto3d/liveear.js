// ═══════════════════════════════════════
// УХО ЗАЛА — слышит живой вход: пульт, гитару, микрофон (слово автора 01.01.2027: «Слушать пульт»; weave/STAGE_2027-01-01.md). Слух треков (hear.js) здесь не годится: у файла громкость одна, и мерка оседает
// минутами, а на сцене ручку крутят; трек известен загодя, а здесь всё только что прозвучало.
//   На входе — децибелы двух анализаторов одного звука, оба без сглаживания: freq — длинное окно, сорок миллисекунд: что звучит; quick — короткое, двадцать: когда ударило. peak — самый высокий отсчёт.
//   На выходе — L.out, один и тот же объект, имена те же, что у слуха треков: level, bass, mid, high, hit — от 0 до 1; hits — сколько было ударов; bpm, beat, pos — темп, место в доле, сколько долей прошло, и только
//   когда ухо уверено, иначе null (livebeat.js); deep — одна нота (deepnote.js, livein.js); live — звучит вход, а не трек; state — словом: 'quiet', 'hear', 'loud' — пульт перегружен.
//   МЕРКА (ref) — насколько громко играют здесь и сейчас. Вверх идёт за треть секунды. Вниз — только под живое: гул и шипение ровны, музыка нет, поэтому в тишине мерка стоит и шум не раздувается.
//     Стало тише, а низа в звуке столько же — убавили пульт: мерка идёт следом, сорок децибел за девять секунд. Низ ушёл — это тихое место самой песни, и мерка почти стоит: тихое остаётся тихим.
//   УДАР — низ вырос разом и в этот миг главный в звуке. Слог в микрофон так не делает; хлопок губ на «п» делает, но гаснет за пятидесятую секунды, а у голоса ниже восьмидесяти герц пусто, — поэтому первым ударам ухо
//     не верит на слово: ждёт шесть сотых и смотрит, держится ли низ. Подтвердились два — дальше верит сразу; обманулось дважды — снова ждёт. Сплошной низ, в котором отдельной бочки не слышно (рок, метал), — бьёт весь состав.
//     Не чаще трёх раз в секунду (HEAR.GAP): чаще — уже мигание.
// Чистый модуль: dt — сколько прошло секунд звука; ни экрана, ни часов, ни браузера (test/stage.mjs). Вход — livein.js.
// ═══════════════════════════════════════
import { HEAR } from './hear.js';
import { makeTempo, tempoStep } from './livebeat.js';

export const LIVE = {
  ALL: [24, 12000], LOW: [24, 120], MID: [250, 2500], HIGH: [2500, 12000],   // полосы, Гц: всё; низ — от суббаса до бочки; середина; верх
  SUB: [24, 64], THROAT: [88, 150],                          // ниже любого голоса — и место, где голос начинается
  BEAT: [24, 200], CREW: [[150, 600], [600, 2500], [2500, 10000]],           // где ищут бочку в первый миг: она съезжает сверху, с двухсот герц; три полосы всего состава
  // громкость и мерка
  REF: -30, LEAST: -82, RANGE: 26, AVG: 0.4,                // мерка до первого звука, дБ анализатора; ниже не опускается; размах громкости, дБ; средняя громкость — за столько секунд
  UP: 0.33, NEAR: 6, WAIT: 2, FALL: 5, FIRST: 14, REST: 0.2, // подъём мерки, с; ближе стольких дБ к ней — играют в полную силу; дальше — ждёт столько секунд и опускается, дБ/с: убавили пульт, самое начало, тихое место
  ALIVE: 3.5, SLOT: 0.25, SLOTS: 7,                         // размах быстрой громкости за последние семь четвертей секунды, дБ: меньше — гул или шипение
  SHARE: 0.5, TELL: 4,                                      // низа осталось не меньше этой доли от прежней — та же музыка, только тише; за сколько секунд узнаёт, сколько его было
  LEVEL: 0.3, SOFT: 0.6, ON: 0.12, OFF: 1.5,                // ход громкости, с; за сколько прислушивается, включившись; с какой громкости «слышу»; сколько молчать, чтобы стало «тишина»
  PART: [0.45, 0.28, 0.07], LOSE: 1.2,                      // единица полосы — её же вершина, но не меньше этой доли мерки; вершины оседают, дБ/с
  CLIP: 0.985, OVER: 3,                                     // отсчёт у потолка — перегрузка; сколько секунд о ней помнит
  // удар
  PAST: [0.026, 0.1], RISE: 0.35, JUMP: 0.4, LESS: 0.5,     // против самого громкого за эти секунды назад: вырос на столько прежней вершины и на столько мерки; сам — не меньше половины прежних
  KICK: 0.25, LEAD: 0.38,                                   // самого низа в скачке — не меньше такой доли; его мощность — не меньше такой доли всего звука
  PROOF: 0.06, HOLD: 0.34, DEEP: 0.1, TRUST: 2, FORGET: 9,  // проверка: через столько секунд низ держит столько своего пика, а прибавилось его ниже голоса; сколько подтверждений — доверие; сколько секунд оно живёт без новых
  DENSE: 1.5, BODY: 0.45, DIG: 0.115, KEEP: 0.7, CRASH: 0.85,                // столько секунд нет отдельной бочки, а низ держит такую долю звука и сам ниже голоса (за последние KEEP секунд) — бьёт весь состав: сумма скачков трёх полос
};
const DB = Math.LN10 / 10, cl = v => (v < 0 ? 0 : v > 1 ? 1 : v), dbOf = p => 10 * Math.log10(p + 1e-20), up = dB => Math.pow(10, dB / 20), PASTS = 64, SN = LIVE.SLOTS, FEW = LIVE.PART[1] * 0.3;
// мощность полосы: сумма всех частот, что в неё попали; k — сколько их на герц
function band(f, [a, b], k) { let p = 0; for (let i = Math.max(1, Math.round(a * k)), end = Math.min(f.length, Math.round(b * k)); i < end; i++) p += Math.exp(f[i] * DB); return p; }

export const makeLive = () => ({
  out: { live: true, id: null, t: 0, spell: 1, level: 0, bass: 0, mid: 0, high: 0, hit: 0, hits: 0, beat: null, bpm: null, pos: null, deep: 0, db: -120, state: 'quiet' },
  t: 0, age: 0, avg: 0, ref: LIVE.REF, known: false, low: 0, usual: 0, heard: -99, over: -99,                                         // known — музыка уже была; low — сколько секунд тихо; usual — сколько низа в ней обычно
  slot: -1, slotT: 0, fast: new Float64Array(3), hi: new Float64Array(3 * SN), lo: new Float64Array(3 * SN), sh: new Float64Array(SN), alive: 0, share: 0,      // быстрая громкость и доля низа — по четвертям секунды
  env: new Float64Array(3), top: new Float64Array(3),                                                                                // полосы: огибающая и вершина
  n: 0, when: new Float64Array(PASTS), was: new Float64Array(PASTS * 5), now: new Float64Array(5), past: new Float64Array(5), peak: new Float64Array(5), long: new Float64Array(4),      // прошлые кадры короткого окна: низ, он же пошире и три полосы состава
  at: -9, drum: -9, doubt: null, trust: 0, trustAt: -99, T: makeTempo(),                                                             // когда был удар; когда — бочка; что проверяет; сколько доверия
});

export function liveStep(L, freq, { rate = 48000, fft = 2048, quick = null, qfft = 1024, peak = 0, dt }) {
  const o = L.out, V = LIVE; if (!(dt > 0)) return o; L.t += dt; o.t = L.t;
  // входа нет: всё сходит само; вернётся — прислушается заново, а мерку помнит
  if (!freq) { o.level *= Math.exp(-dt / V.LEVEL); L.env.forEach((v, b) => { L.env[b] = v * Math.exp(-dt / HEAR.FALL[b]); }); [o.bass, o.mid, o.high] = L.env; o.bpm = o.beat = o.pos = null; L.T.bpm = null; L.age = 0; L.slot = -1; o.db = -120; o.state = 'quiet'; fade(L); return o; }
  L.age += dt; const k = fft / rate, lo = band(freq, V.LOW, k), mi = band(freq, V.MID, k), hg = band(freq, V.HIGH, k), all = band(freq, V.ALL, k);
  L.avg += (all - L.avg) * Math.max(1 - Math.exp(-dt / V.AVG), dt / L.age); const db = o.db = dbOf(L.avg); pulse(L, [all, mi, hg], lo / Math.max(all, 1e-20), dt);
  measure(L, db, dt); const g = up(-L.ref), soft = L.known || L.alive > V.ALIVE ? cl(L.age / V.SOFT) : 0;                             // до первой музыки ровный звук — гул
  o.level += (soft * cl(1 + (db - L.ref) / V.RANGE) - o.level) * (1 - Math.exp(-dt / V.LEVEL)); if (o.level < 1e-3) o.level = 0;
  [lo, mi, hg].forEach((p, b) => { const a = Math.sqrt(p) * g; L.top[b] = Math.max(a, L.top[b] * up(-V.LOSE * dt)); L.env[b] = Math.max(soft * cl(a / Math.max(L.top[b], V.PART[b])), L.env[b] * Math.exp(-dt / HEAR.FALL[b])); if (L.env[b] < 1e-3) L.env[b] = 0; }); [o.bass, o.mid, o.high] = L.env;
  strike(L, quick || freq, quick ? qfft / rate : k, band(freq, V.SUB, k), band(freq, V.THROAT, k), g, dt); fade(L);
  if (peak >= V.CLIP) L.over = L.t; if (o.level > V.ON) L.heard = L.t; o.state = L.t - L.over < V.OVER ? 'loud' : L.t - L.heard < V.OFF ? 'hear' : 'quiet'; return o;
}
// мерка: вверх — сразу, вниз — по одной из трёх причин
function measure(L, db, dt) {
  const V = LIVE, was = L.ref;
  if (db > L.ref) { L.ref += (db - L.ref) * (1 - Math.exp(-dt / V.UP)); L.low = 0; } else if (db > L.ref - V.NEAR) { L.low = 0; if (L.alive > V.ALIVE) L.ref = Math.max(db, L.ref - V.REST * dt); }
  else if (L.alive > V.ALIVE && db > V.LEAST) { L.low += dt; L.ref = Math.max(L.ref - dt * (!L.known ? V.FIRST : L.low < V.WAIT ? 0 : L.share >= V.SHARE * L.usual ? V.FALL : V.REST), db + V.NEAR, V.LEAST); }
  if (db > L.ref - V.NEAR - 1) { L.known = true; L.usual += (L.share - L.usual) * (1 - Math.exp(-dt / V.TELL)); }
  if (L.ref > was) { const q = up(was - L.ref); for (const T of [L.top, L.peak]) for (let i = 0; i < T.length; i++) T[i] *= q; }      // мерка выросла — вершины остаются, какими были; упала — садятся вместе с ней
}
// живо ли звучит: размах быстрой громкости — всей, середины и верха (у низа мало частот, он скачет и на ровном шуме), — и наибольшая доля низа, за то же время
function pulse(L, P, share, dt) {
  const V = LIVE; if (L.age <= 0.3) { P.forEach((p, i) => { L.fast[i] = p; }); L.alive = L.share = 0; return; } const turn = L.slot < 0 || (L.slotT += dt) >= V.SLOT;
  if (turn) { if (L.slot < 0) { L.hi.fill(-200); L.lo.fill(200); L.sh.fill(0); } L.slot = (L.slot + 1) % SN; L.slotT = 0; L.sh[L.slot] = 0; }
  P.forEach((p, i) => { L.fast[i] += (p - L.fast[i]) * (1 - Math.exp(-dt / 0.05)); const e = dbOf(L.fast[i]), j = L.slot * 3 + i; L.hi[j] = turn ? e : Math.max(L.hi[j], e); L.lo[j] = turn ? e : Math.min(L.lo[j], e); });
  L.sh[L.slot] = Math.max(L.sh[L.slot], share); L.share = Math.max(...L.sh); L.alive = 0; for (let i = 0; i < 3; i++) { let a = -200, b = 200; for (let j = i; j < SN * 3; j += 3) { a = Math.max(a, L.hi[j]); b = Math.min(b, L.lo[j]); } L.alive = Math.max(L.alive, a - b); }
}
// удар. f — короткое окно; sub и throat — мощность ниже голоса и там, где он начинается (длинное окно); g — мерка. now и past — низ, он же до двухсот герц и три полосы состава: сейчас и самое громкое незадолго до
function strike(L, f, k, sub, throat, g, dt) {
  const V = LIVE, o = L.out, t = L.t, now = L.now, past = L.past.fill(0), all = band(f, V.ALL, k), P = [band(f, V.LOW, k), band(f, V.BEAT, k), ...V.CREW.map(q => band(f, q, k))]; let n = 0;
  for (let i = L.n - 1; i >= Math.max(0, L.n - PASTS); i--) { const ago = t - L.when[i % PASTS]; if (ago > V.PAST[1] && n) break; if (ago >= V.PAST[0]) { n++; for (let b = 0; b < 5; b++) past[b] = Math.max(past[b], L.was[(i % PASTS) * 5 + b] * g); } }
  L.when[L.n % PASTS] = t; for (let b = 0; b < 5; b++) { const a = Math.sqrt(P[b]); L.was[(L.n % PASTS) * 5 + b] = a; now[b] = a * g; L.peak[b] = Math.max(now[b], L.peak[b] * up(-V.LOSE * dt)); } L.n++;
  const q = 1 - Math.exp(-dt / V.KEEP), a = now[0] / g, j = now[1] - past[1], ready = n > 0 && L.age > 0.5, free = ready && !L.doubt && t - L.at >= HEAR.GAP; [P[0], all, sub, throat].forEach((v, i) => { L.long[i] += (v - L.long[i]) * q; }); if (t - L.trustAt > V.FORGET) L.trust = 0;
  // бочка. Ударила слишком скоро после прошлого удара — картина промолчит, но ухо проверит: может, это и есть главный удар, а прошлый был не он
  if (ready && !L.doubt && j >= Math.max(V.RISE * L.peak[1], V.JUMP) && now[1] >= V.LESS * L.peak[1] && now[0] - past[0] >= V.KICK * j && P[1] >= V.LEAD * all) { const sure = L.trust >= V.TRUST || !free; L.drum = t; L.doubt = { t, top: a, sub, throat, sure }; if (sure && free) land(L); }
  if (L.doubt) { const d = L.doubt; d.top = Math.max(d.top, a); if (t - d.t >= V.PROOF - 1e-6) { L.doubt = null; if (a >= V.HOLD * d.top && sub > V.DEEP / 2 * throat && sub - d.sub > V.DEEP * Math.max(0, throat - d.throat)) { L.trust = Math.min(4, L.trust + 1); L.trustAt = t; if (!d.sure) land(L); } else L.trust = Math.max(0, L.trust - 2); } }
  // весь состав
  let crew = 0; for (let b = 2; b < 5; b++) crew += Math.max(0, now[b] - past[b]) / Math.max(L.peak[b], FEW);
  if (free && !L.doubt && crew >= V.CRASH && (L.trust < V.TRUST || t - L.drum > V.DENSE) && L.long[0] > V.BODY * L.long[1] && L.long[2] > V.DIG * L.long[3]) land(L);
  // темпу — всё, что ударило; низ весит больше
  const v = 1.5 * Math.max(0, j) / Math.max(L.peak[1], V.JUMP) + 0.5 * crew, T = tempoStep(L.T, t, ready && o.level > 0.1 && v >= 0.35 ? v : 0, dt); o.bpm = T.bpm; o.beat = T.beat; o.pos = T.pos;
}
const land = L => { L.at = L.t; L.out.hits++; }, fade = L => { const left = cl(1 - (L.t - L.at) / HEAR.LIFE); L.out.hit = left * left; };
