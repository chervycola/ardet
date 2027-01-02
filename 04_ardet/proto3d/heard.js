// ═══════════════════════════════════════
// МИР СЛЫШИТ МУЗЫКУ (слова автора 28.12: «сможешь ли ты синхронизировать визуальные эффекты со звуковыми?», 29.12: «делай, чтобы картинка слышала треки, но не всегда»). Записка — weave/MUSIC_2026-12-28.md
// Не всегда — значит по двум поводам. Музыка сделала шаг (вошла бочка, пришла громкая часть) — мир прислушался на полминуты и отпустил (ear.js SPELL, spellAt). Странник остановился или сел к огню — мир слушает
// вместе с ним, пока тот не пошёл. В остальное время всё дышит само. Один огонёк слышит всегда — на радиовышке: эфир идёт с неё. ?hear=1 — слышит без перерыва (для съёмки), ?hear=0 — не слышит совсем
// Музыка ведёт только то, что и без неё дышит само: пламя, круг света на земле, искры, звёзды, бросок W, огонь на вышке, сердце Сола, распад за краем.
// Нового в кадре не появляется. Удар двигает форму и часы вещей, а не яркость: стены домов печатаются штрихом по порогу, и на каждый удар стена
// мигала бы целиком. Стенам — только громкость фразы, медленно. Меры замерены 28.12: чаще двух раз в секунду в кадре не мигает ничего.
// Всё — нули, пока нет флага, музыки или звука: x·(1 + k·0) = x, x + 0 = x — кадр прежний точка в точку. «Меньше движения» снимает всё.
// Сигналы — от уха (ear.js). Чистый счёт: ни экрана, ни часов.
// ═══════════════════════════════════════

// on — звучит ли трек (0…1, за две секунды); bass, mid, high, level — громкость полос и целого; hit — удар; slow — громкость фразы (полторы секунды);
// tear — удар брейнрота: кадр у него и так рвётся, пусть рвётся в такт (съезжает тёплая краска); hush — мир затаил дыхание (сцена трека); w, spark, rot, fire — на сколько шагов сдвинуты свои часы вещей: бросок W, круг искр, сбои распада, языки пламени;
// att — насколько мир сейчас слушает (0…1): им умножено всё остальное; airAt — миг последнего удара для вышки, она слышит всегда
// hitAt — миг последнего удара по часам мира, с; bursts — горсти искр: [миг, сила, зерно]
// live — звучит вход, а не трек: сцена (?stage=1). flame — во сколько раз пламя отзывчивее: 1 — как задумано, на сцене — больше: смотрят издалека
// deep — звучит ли сейчас одна нота, соль-диез контроктавы, 51,9 Гц (0…1; deepnote.js). Её ждёт одна вещь, и слышит её всегда, как вышка — удар: прислушался мир или нет, ей всё равно
export const HEAR = { att: 0, airAt: undefined, on: 0, bass: 0, mid: 0, high: 0, hit: 0, tear: 0, level: 0, slow: 0, hush: 0, w: 0, spark: 0, rot: 0, fire: 0, deep: 0, live: false, flame: 1, hitAt: undefined, bursts: [] };
// play — играет ли что-нибудь (1 или 0), pos — где музыка, в долях (не узнана — null), bpm — её темп, loud — громкость: как есть, на att не умножены. По ним ступают башмаки на помосте (way3_vitus.js): слышат всегда, как огонёк на вышке
Object.assign(HEAR, { play: 0, pos: null, bpm: 0, loud: 0 });
// сцены по отметкам: место в треке известно до мига, и мир успевает затаиться вместе с ним. [с какой секунды, по какую]
// заставка: восемь басовых нот подряд, провал — и первый большой удар. Кто сел у костра в первую ночь, застаёт его у огня
export const CUES = { title: [[142.1, 149.1]] };
// шаги трека, отмеченные рукой, секунды: { title: [142.1, 316.9] }. Есть отметки — мир прислушивается по ним, нет — находит сам
export const STEPS = {};
const BURST = 1.7, LIFE = 1.7;                            // с: искры с ударом — не чаще; сколько живёт горсть (deedfx.js CRACK_LIFE)
// НА СЦЕНЕ бьют как угодно часто, а в кадре ничто не должно дёргаться чаще двух раз в секунду. Поэтому картина берёт удар — и до следующего ждёт GAP; удары между ними проходят мимо: горсть искр, подскок пламени и круг по земле (stagewave.js) выходят
// вместе, от одного и того же. Низ между взятыми ударами лежит ровно, на доле REST, верх ходит медленно: тарелочки по шестнадцатым звёзд не дёргают. FLAME — пламя вдвое выше; AIR — с какой громкости вышка в эфире
const HALL = { GAP: 0.52, REST: 0.55, KEEP: 0.1, FADE: 0.22, SLOW: 0.5, FLAME: 2.2, AIR: 0.1 }, hall = { seen: 0, n: 0, at: -99, on: false, low: 0, high: 0 };
function pace(r, t, dt) {
  const H = hall, V = HALL, q = 1 - Math.exp(-dt / V.SLOW); if (r.hits !== H.seen) { H.seen = r.hits; H.on = t - H.at >= V.GAP || t < H.at; if (H.on) { H.at = t; H.n++; } }
  H.low += (r.bass - H.low) * q; H.high += (r.high - H.high) * q; const a = t - H.at - V.KEEP; return { ...r, hits: H.n, hit: H.on ? r.hit : 0, bass: Math.max(V.REST * H.low, r.bass * (a > 0 ? Math.exp(-a / V.FADE) : 1)), high: H.high };
}

const ease = (k, v, at, rel, dt) => { const q = v > HEAR[k] ? at : rel; HEAR[k] += (v - HEAR[k]) * (1 - Math.exp(-dt / q)); if (!v && HEAR[k] < 1e-3) HEAR[k] = 0; };
// свои часы вещи ложатся в долю: STEP шагов мира вещи — PER долей трека. Идут чуть быстрее или медленнее, не дальше LIM от нужного, рывка нет. pos — где трек, в долях
const lock = (k, step, per, pos, bpm, tk, dt, g = 1, LIM = 0.04) => { const w = (tk + HEAR[k]) / step, b = pos / per; let e = (b - Math.floor(b)) - (w - Math.floor(w)); e -= Math.round(e); const base = step / (per * 3600 / bpm); HEAR[k] += (base + Math.max(-LIM, Math.min(LIM, e * 1.2 * step / 60)) - 1) * 60 * dt * g; };
let seen = 0;
let airWas = 0, fresh = false;                            // fresh — мир только что прислушался: первый услышанный удар встречает полной горстью искр
// на сцене (raw.live — звучит вход, liveear.js) мир слушает всё время, без «прислушался»: когда молчать, решает сам музыкант
// raw — что слышно сейчас: { id, t, bpm, pos, level, bass, mid, high, hit, hits, spell } или null (spell — прислушался ли мир к этому месту трека, 0…1); tk — шаг мира; still — мир стоит (падение);
// with — слушает ли странник сам: остановился, сел к огню (0…1)
export function heardStep(dt, raw, tk, still = false, wth = 1) {
  const live = HEAR.live = !!(raw && raw.live), R0 = raw && !still ? (live ? pace(raw, tk / 60, dt) : raw) : null, want = R0 ? (live ? 1 : Math.max(R0.spell || 0, wth)) : 0; HEAR.flame = live ? HALL.FLAME : 1; HEAR.att += (want - HEAR.att) * (1 - Math.exp(-dt / (want > HEAR.att ? 0.45 : 1.6))); if (HEAR.att < 1e-3 && !want) HEAR.att = 0; if (HEAR.att < 0.05) fresh = true;
  HEAR.play = R0 && (live ? R0.state !== 'quiet' : (R0.state || 'song') === 'song') ? 1 : 0; HEAR.pos = HEAR.play && R0.bpm ? R0.pos ?? null : null; HEAR.bpm = HEAR.play ? R0.bpm || 0 : 0; HEAR.loud = HEAR.play ? R0.level : 0;
  if (R0 && airWas < 0.5 && R0.hit >= 0.5) HEAR.airAt = tk / 60; airWas = R0 ? R0.hit : 0; if (!R0 && !HEAR.on) HEAR.airAt = undefined; ease('deep', R0 ? R0.deep || 0 : 0, 0.05, 0.3, dt);
  const g = HEAR.att, R = R0 && g > 0 ? { ...R0, bass: R0.bass * g, mid: R0.mid * g, high: R0.high * g, level: R0.level * g, hit: R0.hit * g } : null, was = HEAR.hit;
  ease('on', R ? 1 : 0, 2, 2, dt); ease('bass', R ? R.bass : 0, 0.05, 0.25, dt); ease('mid', R ? R.mid : 0, 0.05, 0.25, dt); ease('high', R ? R.high : 0, 0.02, 0.15, dt); ease('level', R ? R.level : 0, 0.1, 0.5, dt); ease('slow', R ? R.level : 0, 1.5, 2, dt);
  HEAR.hit = R ? R.hit : Math.max(0, was - dt * 3);        // удар уже найден и сходит сам: сглаживать — значит опоздать
  HEAR.tear = !R ? Math.min(HEAR.tear, HEAR.hit) : R.id === 'brainrot' ? HEAR.hit : 0;
  if (R && was < 0.5 && HEAR.hit >= 0.5) HEAR.hitAt = tk / 60; if (!HEAR.on) HEAR.hitAt = undefined;
  const cue = !!R && (CUES[R.id] || []).some(([a, b]) => R.t >= a && R.t < b); ease('hush', cue ? 1 : 0, 1.1, 0.07, dt);
  if (HEAR.bursts.length && tk / 60 - HEAR.bursts[0][0] > LIFE) HEAR.bursts.shift();
  if (!R) return;
  HEAR.fire += 24 * dt * HEAR.bass;                        // на басу пламя живёт быстрее: ведём время, а не яркость
  if (R.hits !== seen) { seen = R.hits; const l = HEAR.bursts[HEAR.bursts.length - 1]; if (R.hit > 0.5 && !cue && (!l || tk / 60 - l[0] >= (live ? HALL.GAP : BURST))) { HEAR.bursts.push([tk / 60, HEAR.hush > 0.3 || (fresh && g > 0.5) ? 1 : 0.3 + 0.3 * R.level, R.hits % 9973]); if (g > 0.5) fresh = false; } }
  if (R.pos !== null && R.bpm) { lock('w', 25, R.bpm < 120 ? 2 / 3 : 1, R.pos, R.bpm, tk, dt, g); lock('spark', 140, R.bpm < 120 ? 4 : 5, R.pos, R.bpm, tk, dt, g); lock('rot', 7.5, 0.25, R.pos, R.bpm, tk, dt, g); }
}
// огонь на вышке: она и передаёт эфир — горит в удар. Давно ударов нет (тихая часть трека) — мигает сама, как всегда. Отдаёт шаг для radioLight (town.js): 0 — горит, 60 — нет
// на сцене красное не мигает: пока музыканты играют, вышка в эфире — горит ровно, как лампа «в эфире» над дверью студии
export const radioTk = tk => { if (HEAR.live) return HEAR.level > HALL.AIR ? 0 : tk; const a = HEAR.airAt === undefined ? 1e9 : tk / 60 - HEAR.airAt; return a > 5 ? tk : a < 0.3 ? 0 : 60; };
export const _resetHear = (att = 0) => { airWas = 0; fresh = false; Object.assign(HEAR, { att, airAt: undefined, on: 0, bass: 0, mid: 0, high: 0, hit: 0, tear: 0, level: 0, slow: 0, hush: 0, w: 0, spark: 0, rot: 0, fire: 0, deep: 0, live: false, flame: 1, hitAt: undefined, play: 0, pos: null, bpm: 0, loud: 0 }); HEAR.bursts.length = 0; seen = 0; Object.assign(hall, { seen: 0, n: 0, at: -99, on: false, low: 0, high: 0 }); };
